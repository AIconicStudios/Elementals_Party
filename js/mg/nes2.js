'use strict';
// ======================================================================== RETRO PACK 2 — BLAST ARENA (4-player bombs) + SUMMIT SMASH (4-player ice-climb race)
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };

  // ====================================================================== BLAST ARENA
  const BC = 15, BR = 11, BT = 56, BOX = 220, BOY = 86, FUSE = 2.4, RWIN = 2;
  const SPOTS = [[1, 1], [13, 1], [1, 9], [13, 9]];
  const PUPS = { bomb: '💣', fire: '🔥', speed: '👟' };
  MG.def({
    id: 'blastarena', name: 'Blast Arena', type: 'Arena', controls: 'Move + A bomb', dur: 180,
    rows: [['pad', 'Walk the maze'], ['a', 'Drop a bomb']],
    how: 'Drop bombs (A) to blow up crates and your rivals! A bomb blasts in a + shape after a moment — get out of its line. Crates hide power-ups: 💣 one more bomb at a time, 🔥 a longer blast, 👟 run faster. Bombs set off other bombs. Last one standing wins the round — first to win 2 rounds wins! If a round drags on, the walls start closing in.',
    wins: 'First to win 2 rounds (last one standing).',
    init(m, S) { S.wins = [0, 0, 0, 0]; S.kills = [0, 0, 0, 0]; S.round = 0; this.newRound(S); },
    newRound(S) {
      S.g = []; for (let r = 0; r < BR; r++) { const row = []; for (let c = 0; c < BC; c++) row.push(r === 0 || c === 0 || r === BR - 1 || c === BC - 1 || (r % 2 === 0 && c % 2 === 0) ? 1 : 0); S.g.push(row); }
      S.pu = {};
      const safe = (c, r) => SPOTS.some(([a, b]) => Math.abs(a - c) + Math.abs(b - r) <= 1);
      for (let r = 1; r < BR - 1; r++) for (let c = 1; c < BC - 1; c++) if (!S.g[r][c] && !safe(c, r) && Math.random() < 0.72) { S.g[r][c] = 2; if (Math.random() < 0.32) S.pu[c + ',' + r] = { k: R.pick(['bomb', 'bomb', 'fire', 'fire', 'speed']), shown: false }; }
      S.bombs = []; S.fl = []; S.rt = 0; S.over = 0; S.winner = -1; S.close = null; S.wait = 1.4;
      S.p = [0, 1, 2, 3].map(i => ({ x: SPOTS[i][0], y: SPOTS[i][1], alive: true, max: 1, fire: 2, spd: 0, face: 1, dir: null, bT: 0, path: null, deadT: 0 }));
    },
    cell(P) { return [Math.round(P.x), Math.round(P.y)]; },
    blocked(S, c, r, i) { if (c < 0 || r < 0 || c >= BC || r >= BR || S.g[r][c]) return true; const b = S.bombs.find(b => b.c === c && b.r === r); return !!(b && !b.pass.has(i)); },
    blastCells(S, b) {
      const out = [[b.c, b.r]];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k <= b.fire; k++) { const c = b.c + dx * k, r = b.r + dy * k; if (S.g[r][c] === 1) break; out.push([c, r]); if (S.g[r][c] === 2) break; }
      return out;
    },
    explode(m, S, b) {
      b.done = true; Sfx.boom(); MG.shakeAmt = Math.max(MG.shakeAmt, 5);
      S.p[b.owner] && (S.p[b.owner].out = Math.max(0, (S.p[b.owner].out || 1) - 1));
      for (const [c, r] of this.blastCells(S, b)) {
        S.fl.push({ c, r, t: 0.55, o: b.owner, cx: b.c, cy: b.r });
        if (S.g[r][c] === 2) { S.g[r][c] = 0; MGH.burst(BOX + c * BT + BT / 2, BOY + r * BT + BT / 2, '#c8904a', 10); if (S.pu[c + ',' + r]) { S.pu[c + ',' + r].shown = true; S.pu[c + ',' + r].safe = 0.6; } }
        else if (S.pu[c + ',' + r] && S.pu[c + ',' + r].shown && !(S.pu[c + ',' + r].safe > 0)) delete S.pu[c + ',' + r];
        const o = S.bombs.find(o => !o.done && o.c === c && o.r === r); if (o) o.t = Math.min(o.t, 0.06);
      }
    },
    update(m, S, dt) {
      if (S.wait > 0) { S.wait -= dt; return; }
      if (S.over > 0) { S.over -= dt; if (S.over <= 0) { if (Math.max(...S.wins) >= RWIN) m.finish(this.score(m, S)); else { S.round++; this.newRound(S); } } return; }
      S.rt += dt;
      for (const k in S.pu) if (S.pu[k].safe > 0) S.pu[k].safe -= dt;
      for (let i = 0; i < 4; i++) {
        const P = S.p[i]; if (!P.alive) { P.deadT += dt; continue; }
        const a = m.axis(i), sp = (3.3 + P.spd * 0.55) * dt;
        let dx = 0, dy = 0; if (Math.abs(a.x) > 0.35 || Math.abs(a.y) > 0.35) { if (Math.abs(a.x) >= Math.abs(a.y)) dx = Math.sign(a.x); else dy = Math.sign(a.y); }
        if (dx) P.face = dx;
        this.move(S, P, i, dx, dy, sp);
        // bombs you stood on stop being walk-through once you step off
        for (const b of S.bombs) if (b.pass.has(i) && (Math.abs(P.x - b.c) > 0.85 || Math.abs(P.y - b.r) > 0.85)) b.pass.delete(i);
        const [c, r] = this.cell(P);
        if (m.pressed(i, 'a') && S.bombs.filter(b => !b.done && b.owner === i).length < P.max && !S.bombs.some(b => b.c === c && b.r === r) && !S.g[r][c]) {
          S.bombs.push({ c, r, t: FUSE, fire: P.fire, owner: i, pass: new Set(S.p.map((Q, j) => j).filter(j => S.p[j].alive && Math.abs(S.p[j].x - c) < 0.9 && Math.abs(S.p[j].y - r) < 0.9)) });
          Sfx.tone(200, 0.06, 'square', 0.04);
        }
        const pk = c + ',' + r, pu = S.pu[pk];
        if (pu && pu.shown) { if (pu.k === 'bomb') P.max = Math.min(6, P.max + 1); else if (pu.k === 'fire') P.fire = Math.min(8, P.fire + 1); else P.spd = Math.min(4, P.spd + 1); delete S.pu[pk]; Sfx.star(); MGH.pop(PUPS[pu.k], BOX + c * BT + BT / 2, BOY + r * BT, '#fff', 30); }
      }
      S.bombs.forEach(b => { if (!b.done) { b.t -= dt; if (b.t <= 0) this.explode(m, S, b); } });
      S.bombs = S.bombs.filter(b => !b.done);
      S.fl.forEach(f => { f.t -= dt; });
      S.fl = S.fl.filter(f => f.t > 0);
      // the walls close in when a round drags on
      if (S.rt > 42) {
        if (!S.close) { S.close = { list: this.spiral(), k: 0, t: 0 }; MGH.pop('HURRY UP!', 640, 360, '#ff6b6b', 48); Sfx.tone(300, 0.4, 'sawtooth', 0.05, 150); }
        S.close.t -= dt;
        if (S.close.t <= 0 && S.close.k < S.close.list.length) {
          S.close.t = 0.15; const [c, r] = S.close.list[S.close.k++];
          if (S.g[r][c] !== 1) { S.g[r][c] = 1; delete S.pu[c + ',' + r]; S.bombs = S.bombs.filter(b => !(b.c === c && b.r === r)); S.p.forEach((P, i) => { if (P.alive && Math.round(P.x) === c && Math.round(P.y) === r) this.die(m, S, i, -1); }); Sfx.thud(); }
        }
      }
      for (const f of S.fl) S.p.forEach((P, i) => { if (P.alive && Math.abs(P.x - f.c) < 0.6 && Math.abs(P.y - f.r) < 0.6) this.die(m, S, i, f.o); });
      const alive = S.p.filter(P => P.alive);
      if (alive.length <= 1 && S.over <= 0) {
        S.winner = alive.length ? S.p.indexOf(alive[0]) : -1; if (S.winner >= 0) S.wins[S.winner]++;
        S.over = 2.6; Sfx.win();
      }
    },
    die(m, S, i, by) { const P = S.p[i]; P.alive = false; P.deadT = 0; if (by >= 0 && by !== i) S.kills[by]++; MGH.burst(BOX + P.x * BT + BT / 2, BOY + P.y * BT + BT / 2, m.players[i].color, 26, { speed: 300 }); Sfx.bad(); },
    spiral() { const out = []; let c0 = 1, r0 = 1, c1 = BC - 2, r1 = BR - 2; while (c0 <= c1 && r0 <= r1) { for (let c = c0; c <= c1; c++) out.push([c, r0]); for (let r = r0 + 1; r <= r1; r++) out.push([c1, r]); for (let c = c1 - 1; c >= c0; c--) out.push([c, r1]); for (let r = r1 - 1; r > r0; r--) out.push([c0, r]); c0++; r0++; c1--; r1--; } return out; },
    // grid movement with corner-sliding: you glide toward the lane centre so turns are easy
    move(S, P, i, dx, dy, sp) {
      if (!dx && !dy) return;
      if (dx) {
        const ry = Math.round(P.y), off = ry - P.y;
        if (Math.abs(off) > 0.02) { if (!this.blocked(S, Math.round(P.x) + dx, ry, i) || Math.abs(P.x - Math.round(P.x)) > 0.02) { P.y += Math.sign(off) * Math.min(Math.abs(off), sp); return; } }
        P.y = ry; const nx = P.x + dx * sp, front = dx > 0 ? Math.ceil(nx) : Math.floor(nx);
        if (this.blocked(S, front, ry, i) && front !== Math.round(P.x)) P.x = dx > 0 ? Math.min(nx, front - 1) : Math.max(nx, front + 1); else P.x = nx;
      } else {
        const rx = Math.round(P.x), off = rx - P.x;
        if (Math.abs(off) > 0.02) { if (!this.blocked(S, rx, Math.round(P.y) + dy, i) || Math.abs(P.y - Math.round(P.y)) > 0.02) { P.x += Math.sign(off) * Math.min(Math.abs(off), sp); return; } }
        P.x = rx; const ny = P.y + dy * sp, front = dy > 0 ? Math.ceil(ny) : Math.floor(ny);
        if (this.blocked(S, rx, front, i) && front !== Math.round(P.y)) P.y = dy > 0 ? Math.min(ny, front - 1) : Math.max(ny, front + 1); else P.y = ny;
      }
    },
    danger(S, extra) {
      const d = {}; const all = extra ? S.bombs.concat([extra]) : S.bombs;
      for (const b of all) for (const [c, r] of this.blastCells(S, b)) d[c + ',' + r] = Math.min(d[c + ',' + r] ?? 9, b.t);
      for (const f of S.fl) d[f.c + ',' + f.r] = 0;
      return d;
    },
    bfs(S, i, c0, r0, goal, avoid, maxD = 40) {
      const prev = new Map([[c0 + ',' + r0, null]]), q = [[c0, r0, 0]];
      for (let h = 0; h < q.length; h++) {
        const [c, r, d] = q[h];
        if (h && goal(c, r, d)) { let cur = c + ',' + r, p; while ((p = prev.get(cur)) && p !== c0 + ',' + r0) cur = p; const [nc, nr] = cur.split(',').map(Number); return { c: nc, r: nr, d }; }
        if (d >= maxD) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dx, nr = r + dy, k = nc + ',' + nr; if (prev.has(k) || this.blocked(S, nc, nr, i) || (avoid && avoid(nc, nr, d + 1))) continue; prev.set(k, c + ',' + r); q.push([nc, nr, d + 1]); }
      }
      return null;
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = false; v.ax = 0; v.ay = 0;
      if (!P.alive || S.wait > 0 || S.over > 0) return;
      const [c, r] = this.cell(P), step = 1 / (3.3 + P.spd * 0.55);
      P.bT -= dt;
      if (P.bT <= 0) {
        P.bT = R.range(0.1, 0.22);
        const D = this.danger(S), unsafe = (cc, rr, d) => (D[cc + ',' + rr] !== undefined && Math.abs(D[cc + ',' + rr] - d * step) < 0.75) || D[cc + ',' + rr] === 0;
        if (D[c + ',' + r] !== undefined) P.path = this.bfs(S, i, c, r, (cc, rr) => D[cc + ',' + rr] === undefined, (cc, rr, d) => D[cc + ',' + rr] !== undefined && D[cc + ',' + rr] < d * step + 0.15);
        else {
          // a good place for a bomb?
          const mine = { c, r, t: FUSE, fire: P.fire }, cells = this.blastCells(S, mine);
          const hitsCrate = cells.some(([cc, rr]) => S.g[rr][cc] === 2), hitsFoe = S.p.some((Q, j) => j !== i && Q.alive && cells.some(([cc, rr]) => Math.round(Q.x) === cc && Math.round(Q.y) === rr));
          const have = S.bombs.filter(b => b.owner === i).length < P.max;
          if (have && (hitsFoe || (hitsCrate && Math.random() < 0.7))) {
            const D2 = this.danger(S, mine), esc = this.bfs(S, i, c, r, (cc, rr) => D2[cc + ',' + rr] === undefined, (cc, rr, d) => D2[cc + ',' + rr] !== undefined && D2[cc + ',' + rr] < d * step + 0.3, 8);
            if (esc) { v.a = true; P.path = esc; return; }
          }
          // otherwise head for power-ups, crates or rivals
          P.path = this.bfs(S, i, c, r, (cc, rr) => (S.pu[cc + ',' + rr] && S.pu[cc + ',' + rr].shown) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => S.g[rr + dy] && S.g[rr + dy][cc + dx] === 2) || S.p.some((Q, j) => j !== i && Q.alive && Math.abs(Q.x - cc) + Math.abs(Q.y - rr) <= 1.5), unsafe);
        }
      }
      if (P.path) { const dx = P.path.c - P.x, dy = P.path.r - P.y; if (Math.abs(dx) > Math.abs(dy)) v.ax = Math.sign(dx); else if (Math.abs(dy) > 0.05) v.ay = Math.sign(dy); if (Math.abs(dx) < 0.08 && Math.abs(dy) < 0.08) P.path = null; }
    },
    score(m, S) { return S.wins.map((w, i) => w * 10 + S.kills[i] * 0.1 + (S.p[i].alive ? 0.05 : 0)); },
    hud(m, S, i) { return `${'★'.repeat(S.wins[i])}${S.p[i].alive ? '' : ' 💀'}`; },
    draw(m, S, g) {
      g.fillStyle = MGH.grad(g, 40, 720, ['#2a3a5a', '#1a2438']); g.fillRect(0, 40, 1280, 680);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(BOX + 8, BOY + 10, BC * BT, BR * BT);
      for (let r = 0; r < BR; r++) for (let c = 0; c < BC; c++) {
        const x = BOX + c * BT, y = BOY + r * BT, t = S.g[r][c];
        g.fillStyle = (c + r) % 2 ? '#6ab84a' : '#78c858'; g.fillRect(x, y, BT, BT);
        if (t === 1) { g.fillStyle = '#5a6070'; g.fillRect(x, y, BT, BT); g.fillStyle = '#8a90a0'; g.fillRect(x + 3, y + 3, BT - 6, BT - 14); g.fillStyle = '#a8aebc'; g.fillRect(x + 3, y + 3, BT - 6, 6); g.fillStyle = '#3a404c'; g.fillRect(x, y + BT - 8, BT, 8); }
        else if (t === 2) { g.fillStyle = '#b07a3a'; g.fillRect(x + 3, y + 3, BT - 6, BT - 6); g.strokeStyle = '#6a4418'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, BT - 10, BT - 10); g.beginPath(); g.moveTo(x + 6, y + 6); g.lineTo(x + BT - 6, y + BT - 6); g.moveTo(x + BT - 6, y + 6); g.lineTo(x + 6, y + BT - 6); g.stroke(); g.fillStyle = 'rgba(255,230,180,0.25)'; g.fillRect(x + 5, y + 5, BT - 10, 5); }
      }
      for (const k in S.pu) { const p = S.pu[k]; if (!p.shown) continue; const [c, r] = k.split(',').map(Number), x = BOX + c * BT + BT / 2, y = BOY + r * BT + BT / 2; g.fillStyle = '#2a3a8a'; MGH.rr(g, x - 20, y - 20, 40, 40, 8); g.fill(); g.strokeStyle = '#ffe680'; g.lineWidth = 2; g.stroke(); g.font = '24px "Segoe UI Emoji","Apple Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(PUPS[p.k], x, y + 1); g.textBaseline = 'alphabetic'; }
      for (const b of S.bombs) {
        const x = BOX + b.c * BT + BT / 2, y = BOY + b.r * BT + BT / 2, pulse = 1 + Math.sin((FUSE - b.t) * (b.t < 0.8 ? 30 : 10)) * 0.08;
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 2, y + 18, 18, 6, 0, 0, 7); g.fill();
        const gr = g.createRadialGradient(x - 6, y - 6, 2, x, y, 20 * pulse); gr.addColorStop(0, '#6a6a7a'); gr.addColorStop(1, '#0a0a14'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 18 * pulse, 0, 7); g.fill();
        g.strokeStyle = '#c8a060'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 8, y - 14); g.quadraticCurveTo(x + 14, y - 24, x + 18, y - 22); g.stroke();
        MGH.glow(g, x + 18, y - 22, 12, 'rgba(255,200,60,0.9)'); g.fillStyle = m.players[b.owner].color; g.beginPath(); g.arc(x - 6, y - 6, 3, 0, 7); g.fill();
      }
      for (const f of S.fl) { const x = BOX + f.c * BT + BT / 2, y = BOY + f.r * BT + BT / 2, k = f.t / 0.55, hor = f.r === f.cy, w = BT * (0.5 + 0.4 * k); g.fillStyle = `rgba(255,120,30,${0.6 + 0.4 * k})`; g.fillRect(x - (hor || (f.c === f.cx && f.r === f.cy) ? BT / 2 : w / 2), y - (!hor || (f.c === f.cx && f.r === f.cy) ? BT / 2 : w / 2), hor || (f.c === f.cx && f.r === f.cy) ? BT : w, !hor || (f.c === f.cx && f.r === f.cy) ? BT : w); g.fillStyle = `rgba(255,240,150,${k})`; g.fillRect(x - (hor ? BT / 2 : w / 4), y - (hor ? w / 4 : BT / 2), hor ? BT : w / 2, hor ? w / 2 : BT); }
      // players, drawn top to bottom
      [0, 1, 2, 3].sort((a, b) => S.p[a].y - S.p[b].y).forEach(i => {
        const P = S.p[i], x = BOX + P.x * BT + BT / 2, y = BOY + P.y * BT + BT - 6;
        if (!P.alive) { if (P.deadT < 2) { g.globalAlpha = Math.max(0, 1 - P.deadT / 2); hero(g, m, i, x, y - P.deadT * 40, 18, 'out'); g.globalAlpha = 1; } return; }
        MGH.shadow(g, x, y, 16, 0.3);
        hero(g, m, i, x, y, 18, 'determined', { look: { x: P.face, y: 0 }, walk: 1 });
      });
      // side cards
      for (let i = 0; i < 4; i++) {
        const x = i < 2 ? 14 : 1072, y = 110 + (i % 2) * 290, P = S.p[i], pl = m.players[i];
        g.fillStyle = 'rgba(0,0,0,0.45)'; MGH.rr(g, x, y, 194, 250, 16); g.fill(); g.strokeStyle = pl.color; g.lineWidth = 3; g.stroke();
        Char.draw(g, x + 97, y + 80, 34, pl.el.id, pl.color, { mood: P.alive ? 'happy' : 'out', seed: i });
        MGH.text(g, pl.name, x + 97, y + 150, 20, pl.color, 'center', 'bold');
        MGH.text(g, '★'.repeat(S.wins[i]) + '☆'.repeat(Math.max(0, RWIN - S.wins[i])), x + 97, y + 182, 24, '#ffe680', 'center', 'bold');
        MGH.text(g, `💣${P.max}  🔥${P.fire}  👟${P.spd}`, x + 97, y + 222, 17, '#fff', 'center', 'bold');
      }
      MGH.text(g, `Round ${S.round + 1}`, 640, 72, 20, '#fff', 'center', 'bold');
      if (S.wait > 0) MGH.text(g, `ROUND ${S.round + 1}`, 640, 400, 60, '#ffe680', 'center', 'bold');
      if (S.over > 0) MGH.text(g, S.winner >= 0 ? `${m.players[S.winner].name} wins the round!` : 'Nobody survived!', 640, 400, 46, S.winner >= 0 ? m.players[S.winner].color : '#fff', 'center', 'bold');
    },
  });

  // ====================================================================== SUMMIT SMASH — a race up an icy mountain, one lane each
  const CW = 320, FH = 130, NF = 10, BW = 40, NB = 8, SG = 1700, SJ = Math.sqrt(2 * SG * 168), SDUR = 150, TOP = 140;
  MG.def({
    id: 'summit', name: 'Summit Smash', type: 'Race', controls: 'Move + A jump', dur: SDUR,
    rows: [['pad', 'Walk (off one side, back on the other)'], ['a', 'Jump — bonk the ice above to break it']],
    how: 'Race up the mountain! Each floor of ice is above your head: JUMP into it to smash a hole, then jump up through the hole. Grey rock can\'t be broken — find another way. Ride the drifting clouds, and watch out for the snow critters: they bump you off your feet. Walk off one side of the screen to come back on the other. First to the flag at the top wins!',
    wins: 'First to reach the summit (or the highest when time runs out).',
    init(m, S) {
      S.fl = [];
      for (let k = 1; k <= NF; k++) {
        const cloud = k % 4 === 3, b = [];
        for (let j = 0; j < NB; j++) b.push(cloud ? 0 : (Math.random() < 0.18 ? 2 : (k > 3 && Math.random() < 0.3 ? 4 : 1)));
        if (!cloud) { const gap = R.int(0, NB - 1); if (Math.random() < 0.55) b[gap] = 0; b[(gap + 4) % NB] = b[(gap + 4) % NB] === 2 ? 1 : b[(gap + 4) % NB]; }
        S.fl.push({ cloud, b, cx: R.range(0, CW), cv: R.pick([-1, 1]) * R.range(32, 48), critter: !cloud && k > 1 && k < NF && Math.random() < 0.55, bird: k >= 2 && k < NF && Math.random() < 0.5 });
      }
      S.p = [0, 1, 2, 3].map(i => ({ x: CW / 2, h: 0, vy: 0, ground: true, on: 0, fl: S.fl.map(f => ({ b: f.b.slice(), cx: f.cx, crit: f.critter ? { x: R.range(0, CW), dir: R.pick([-1, 1]) } : null, bird: f.bird ? { x: R.range(0, CW), dir: R.pick([-1, 1]), sp: R.range(55, 80) } : null })), fin: 0, stun: 0, face: 1, best: 0, cam: 0, bT: 0, tgt: null, bonkF: 0 }));
    },
    floorY(k) { return k * FH; },
    wrap(x) { return ((x % CW) + CW) % CW; },
    block(P, k, x) { if (k === 0) return 1; const f = P.fl[k - 1]; if (!f) return 0; if (this.cloudFl(k)) return Math.abs(this.dx(x, f.cx)) < 75 ? 3 : 0; return f.b[Math.floor(this.wrap(x) / BW)]; },
    cloudFl(k) { return k >= 1 && k <= NF && (k % 4 === 3); },
    dx(a, b) { let d = a - b; d -= Math.round(d / CW) * CW; return d; },
    update(m, S, dt, t = m.t) {
      for (let i = 0; i < 4; i++) {
        const P = S.p[i];
        P.fl.forEach((f, k) => {
          if (this.cloudFl(k + 1)) { const v = S.fl[k].cv * dt; f.cx = this.wrap(f.cx + v); if (P.ground && P.on === k + 1) P.x = this.wrap(P.x + v); }
          if (f.crit) { f.crit.x = this.wrap(f.crit.x + f.crit.dir * 45 * dt); if (Math.random() < dt * 0.15) f.crit.dir *= -1; } if (f.bird) f.bird.x = this.wrap(f.bird.x + f.bird.dir * f.bird.sp * dt);
        });
        if (P.fin) continue;
        P.stun = Math.max(0, P.stun - dt); P.bonkF = Math.max(0, P.bonkF - dt);
        const a = P.stun > 0 ? { x: 0 } : m.axis(i); if (Math.abs(a.x) > 0.3) P.face = Math.sign(a.x);
        P.x = this.wrap(P.x + clamp(a.x, -1, 1) * 165 * dt);
        if (P.ground && P.stun <= 0 && m.pressed(i, 'a')) { P.vy = SJ; P.ground = false; Sfx.tone(520, 0.05, 'triangle', 0.03, 300); }
        if (!P.ground) {
          const oh = P.h; P.vy -= SG * dt; P.h += P.vy * dt;
          const kAbove = Math.floor(oh / FH) + 1, yAbove = this.floorY(kAbove) - 22;
          if (P.vy > 0 && oh + 38 <= yAbove && P.h + 38 > yAbove && kAbove <= NF) {
            // the head hits the floor above unless there is a gap
            const xs = [P.x - 9, P.x, P.x + 9], bs = xs.map(x => this.block(P, kAbove, x));
            const hit = bs.findIndex(b => b === 1 || b === 2 || b === 4);
            if (hit >= 0) {
              const j = Math.floor(this.wrap(xs[hit]) / BW), f = P.fl[kAbove - 1];
              if (f.b[j] === 4) { f.b[j] = 1; Sfx.tone(600, 0.06, 'square', 0.04, 800); MGH.burst(i * CW + j * BW + BW / 2, 400, '#9ad0ff', 4); } else if (f.b[j] === 1) { f.b[j] = 0; Sfx.tone(900, 0.06, 'square', 0.04, 1400); MGH.burst(i * CW + j * BW + BW / 2, 400, '#bfe8ff', 8); } else Sfx.tone(140, 0.08, 'square', 0.04);
              P.h = yAbove - 38; P.vy = -60; P.bonkF = 0.15;
            }
          }
          // landing on a floor
          if (P.vy <= 0) {
            const k = Math.floor(oh / FH + 1e-6);
            for (let kk = k; kk >= Math.floor(P.h / FH); kk--) { const y = this.floorY(kk); if (oh >= y - 0.01 && P.h <= y && [P.x - 11, P.x, P.x + 11].some(x => this.block(P, kk, x))) { P.h = y; P.vy = 0; P.ground = true; P.on = kk; break; } }
            if (P.h < 0) { P.h = 0; P.vy = 0; P.ground = true; P.on = 0; }
          }
        } else if (!this.block(P, P.on, P.x)) { P.ground = false; P.vy = 0; }
        // snowbirds glide between floors: fly into one mid-jump and you tumble down
        for (let kb = 1; kb <= NF; kb++) { const fb = P.fl[kb - 1]; if (!fb || !fb.bird || P.stun > 0) continue; const by = this.floorY(kb - 1) + 74; if (Math.abs(P.h + 20 - by) < 22 && Math.abs(this.dx(fb.bird.x, P.x)) < 22 && !P.ground) { P.stun = 0.8; P.vy = Math.min(P.vy, -120); fb.bird.dir *= -1; Sfx.tone(1200, 0.08, 'sine', 0.04, -600); } }
        // snow critters bump you
        const kk = P.on, f = P.fl[kk - 1]; if (P.ground && f && f.crit && Math.abs(this.dx(f.crit.x, P.x)) < 22 && P.stun <= 0) { P.stun = 1; P.x = this.wrap(P.x + Math.sign(this.dx(P.x, f.crit.x) || 1) * 40); Sfx.bad(); }
        P.best = Math.max(P.best, P.ground ? P.on : 0);
        P.cam += (Math.max(0, P.h - 170) - P.cam) * Math.min(1, dt * 4);
        if (P.ground && P.on >= NF) { P.fin = m.t; Sfx.win(); MGH.pop(`${m.players[i].name} reached the TOP!`, i * CW + CW / 2, 300, m.players[i].color, 26); }
      }
      if (S.p.every(P => P.fin)) m.finish(this.score(m, S));
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = false; v.ax = 0;
      if (P.fin || P.stun > 0) return;
      if (!P.ground) {
        // above the next floor? drift onto the nearest solid ice to land on it
        const k1 = P.on + 1;
        if (P.h > this.floorY(k1) + 4 && k1 <= NF) { let bx = null, bd = 1e9; for (let j = 0; j < NB; j++) { const cx = j * BW + BW / 2; if (!this.block(P, k1, cx)) continue; const d = Math.abs(this.dx(cx, P.x)); if (d < bd) { bd = d; bx = cx; } } if (bx !== null) v.ax = clamp(this.dx(bx, P.x) / 12, -1, 1); return; }
        v.ax = P.tgt !== null ? clamp(this.dx(P.tgt, P.x) / 20, -1, 1) * 0.4 : 0; return;
      }
      const k = P.on + 1; if (k > NF) return;
      P.bT -= dt;
      if (P.bT <= 0 || P.tgt === null) {
        P.bT = R.range(0.3, 0.6);
        if (this.cloudFl(k)) P.tgt = P.fl[k - 1].cx;
        else {
          const b = P.fl[k - 1].b; let best = null, bd = 1e9;
          // a clear 2-block gap is best, then a single gap next to ice, then any ice block
          for (let j = 0; j < NB; j++) { const cx = j * BW + BW / 2, d = Math.abs(this.dx(cx, P.x)); const sc = b[j] === 0 && (b[(j + 1) % NB] === 0 || b[(j + NB - 1) % NB] === 0) ? d : b[j] === 0 ? d + 60 : b[j] === 1 ? d + 120 : b[j] === 4 ? d + 170 : 1e9; if (sc < bd) { bd = sc; best = b[j] === 0 && b[(j + 1) % NB] === 0 ? cx + BW / 2 : cx; } }
          P.tgt = best;
        }
      }
      const d = this.dx(P.tgt, P.x);
      { const fb = P.fl[P.on]; if (fb && fb.bird && Math.abs(this.dx(fb.bird.x, P.x)) < 75) { v.ax = 0; return; } }
      if (Math.abs(d) > 6) { v.ax = clamp(d / 30, -1, 1); if (P.on > 0 && !this.cloudFl(P.on) && !this.block(P, P.on, P.x + Math.sign(v.ax) * 16)) v.a = true; }
      else if (Math.random() < 0.3) v.a = true;
    },
    score(m, S) { return S.p.map(P => P.fin ? 1000 - P.fin : P.best * 10 + P.h / FH); },
    hud(m, S, i) { const P = S.p[i]; return P.fin ? '🏁 top!' : `floor ${P.best}/${NF}`; },
    draw(m, S, g) {
      for (let i = 0; i < 4; i++) {
        const P = S.p[i], ox = i * CW, base = 700, Y = h => base - (h - P.cam);
        g.save(); g.beginPath(); g.rect(ox, TOP, CW, 720 - TOP); g.clip(); g.translate(ox, 0);
        const sk = clamp(P.cam / (NF * FH), 0, 1);
        g.fillStyle = MGH.grad(g, TOP, 720, [`hsl(${210 - sk * 20},70%,${70 - sk * 25}%)`, '#e8f4ff']); g.fillRect(0, TOP, CW, 600);
        g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(0, 720); g.lineTo(80, 520 + P.cam * 0.05); g.lineTo(160, 640); g.lineTo(250, 480 + P.cam * 0.05); g.lineTo(CW, 600); g.lineTo(CW, 720); g.fill();
        for (let k = 0; k <= NF; k++) {
          const y = Y(this.floorY(k)); if (y < TOP - 40 || y > 760) continue;
          if (k === 0) { g.fillStyle = '#e8f4ff'; g.fillRect(0, y, CW, 40); continue; }
          const f = P.fl[k - 1];
          if (this.cloudFl(k)) { const cx = f.cx; for (const o of [-CW, 0, CW]) { MGH.cloud(g, cx + o - 75, y - 8, 0.65); g.fillStyle = 'rgba(255,255,255,0.9)'; MGH.rr(g, cx + o - 75, y - 2, 150, 18, 9); g.fill(); } }
          else for (let j = 0; j < NB; j++) {
            const x = j * BW, b = f.b[j]; if (!b) continue;
            if (b === 1) { const gr = g.createLinearGradient(0, y, 0, y + 22); gr.addColorStop(0, '#e8faff'); gr.addColorStop(1, '#7ac8f0'); g.fillStyle = gr; g.fillRect(x + 1, y, BW - 2, 22); g.strokeStyle = 'rgba(40,110,170,0.6)'; g.lineWidth = 1.5; g.strokeRect(x + 1.5, y + 0.5, BW - 3, 21); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x + 4, y + 3, 12, 3); }
            else if (b === 4) { const gr = g.createLinearGradient(0, y, 0, y + 22); gr.addColorStop(0, '#9ad8ff'); gr.addColorStop(1, '#2a7ac0'); g.fillStyle = gr; g.fillRect(x + 1, y, BW - 2, 22); g.strokeStyle = 'rgba(10,50,110,0.8)'; g.lineWidth = 2; g.strokeRect(x + 2, y + 1, BW - 4, 20); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x + 6, y + 4, 6, 3); g.fillRect(x + 24, y + 12, 8, 3); }
            else { g.fillStyle = '#7a7a86'; g.fillRect(x + 1, y, BW - 2, 22); g.fillStyle = '#9a9aa6'; g.fillRect(x + 3, y + 2, BW - 6, 5); }
          }
          if (f.crit) CUTE.puff(g, f.crit.x, y, f.crit.dir, m.t, k);
          if (f.bird) { const by = Y(this.floorY(k - 1) + 74); for (const o of [-CW, 0, CW]) { const bx = f.bird.x + o; if (bx < -30 || bx > CW + 30) continue; const fl = Math.sin(m.t * 12 + k) ; g.save(); g.translate(bx, by + Math.sin(m.t * 3 + k) * 4); g.scale(f.bird.dir, 1);
            g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(0, 18, 12, 3, 0, 0, 7); g.fill();
            g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, 0, 14, 11, 0, 0, 7); g.fill(); g.strokeStyle = '#9ab8d8'; g.lineWidth = 1.5; g.stroke();
            g.fillStyle = '#d8ecff'; g.beginPath(); g.ellipse(-2, -2 - fl * 6, 10, 5, -0.5 - fl * 0.5, 0, 7); g.fill(); g.stroke();
            g.fillStyle = '#ff9a3a'; g.beginPath(); g.moveTo(12, -2); g.lineTo(19, 1); g.lineTo(12, 4); g.fill();
            g.fillStyle = '#1a1a2a'; g.beginPath(); g.arc(6, -3, 2.2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(6.7, -3.7, 0.8, 0, 7); g.fill();
            g.fillStyle = 'rgba(255,130,150,0.6)'; g.beginPath(); g.arc(4, 2, 2.2, 0, 7); g.fill();
            g.fillStyle = '#e83a5a'; g.beginPath(); g.moveTo(-6, -9); g.lineTo(-3, -15); g.lineTo(0, -9); g.fill();
            g.restore(); } }
          if (k === NF) { g.fillStyle = '#5a3a1a'; g.fillRect(CW / 2 - 2, y - 70, 4, 70); g.fillStyle = m.players[i].color; g.beginPath(); g.moveTo(CW / 2 + 2, y - 70); g.lineTo(CW / 2 + 40, y - 58 + Math.sin(m.t * 5) * 3); g.lineTo(CW / 2 + 2, y - 46); g.fill(); }
          if (k < NF) MGH.text(g, String(k), 10, y - 6, 12, 'rgba(30,60,100,0.6)', 'left', 'bold');
        }
        const py = Y(P.h);
        for (const o of [0, -CW, CW]) { const x = P.x + o; if (x < -30 || x > CW + 30) continue; if (P.stun > 0) g.globalAlpha = 0.6 + 0.4 * Math.sin(m.t * 30); hero(g, m, i, x, py, 17, P.fin ? 'cheer' : P.stun > 0 ? 'dizzy' : 'determined', { look: { x: P.face, y: P.vy > 0 ? -0.5 : 0 }, walk: P.ground && Math.abs(m.axis(i).x) > 0.3 ? 1 : 0, hands: !P.ground && P.vy > 0 ? { n: { x: 0.2, y: -1.6, d: -90, o: true, m: true }, f: { x: 0.6, y: -1.2, d: -60, o: true, m: false } } : undefined }); g.globalAlpha = 1; }
        if (P.bonkF > 0) MGH.glow(g, P.x, py - 44, 24, 'rgba(255,255,255,0.8)');
        g.fillStyle = 'rgba(0,0,0,0.45)'; MGH.rr(g, 8, TOP + 8, CW - 16, 34, 10); g.fill(); g.fillStyle = m.players[i].color; g.beginPath(); g.arc(26, TOP + 25, 9, 0, 7); g.fill();
        MGH.text(g, m.players[i].name, 42, TOP + 31, 15, m.players[i].color, 'left', 'bold');
        MGH.text(g, P.fin ? '🏁' : `${P.best}/${NF}`, CW - 18, TOP + 31, 16, '#fff', 'right', 'bold');
        g.restore();
        if (i) { g.fillStyle = '#1a2a4a'; g.fillRect(ox - 2, TOP, 4, 720 - TOP); }
      }
      g.fillStyle = MGH.grad(g, 40, TOP, ['#3a6ab0', '#6a9ad8']); g.fillRect(0, 40, 1280, TOP - 40);
      const order = [0, 1, 2, 3].sort((a, b) => this.score(m, S)[b] - this.score(m, S)[a]);
      MGH.text(g, '⛰  SUMMIT SMASH  —  smash the ice, climb to the flag!', 640, 80, 22, '#fff', 'center', 'bold');
      order.forEach((i, k) => { MGH.text(g, `${k + 1}. ${m.players[i].name}`, 240 + k * 270, 116, 16, m.players[i].color, 'center', 'bold'); });
    },
  });
})();
