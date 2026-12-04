'use strict';
// ======================================================================== RETRO PACK 3 — GERM BUSTER (falling-capsule duel) + MUNCH MAZE (4-player maze muncher)
(() => {
  // ====================================================================== GERM BUSTER
  const GW = 8, GH = 16, GC = 34, GY = 130, GX = [190, 818], NV = 6;
  const GCOL = ['#ff5a6a', '#ffd23a', '#4aa8ff'], GDARK = ['#a01828', '#a07a00', '#1a5aa8'];
  MG.def({
    id: 'germduel', name: 'Germ Buster', type: 'Duel', mode: 'duel', controls: 'Move + A/B turn', dur: 240,
    rows: [['pad', '← → move · ↓ drop faster'], ['a', 'Turn the capsule one way'], ['b', 'Turn it the other way']],
    how: 'Your jar is full of germs! Drop the two-coloured capsules so that 4 of the same colour line up — across or down — and they vanish. Line up a germ with 3 capsule halves of its colour to bust it. Clear every germ in your jar to win the round. Clear 2 or more lines from one capsule and you drop junk into your rival\'s jar! If your jar fills to the top, you lose the round. First to win 2 rounds wins!',
    wins: 'First to win 2 rounds (clear all your germs first).',
    init(m, S) { S.on = DU.pair(m); S.wins = [0, 0]; S.round = 0; this.newRound(S); },
    newRound(S) {
      S.b = [0, 1].map(() => ({ g: this.germs(NV + S.round * 2), cap: null, next: this.rndCap(), fall: 0, mv: 0, mvD: 0, phase: 'play', pt: 0, chain: 0, junk: 0, plan: null, think: 0.3 }));
      const seed = S.b[0].g.map(r => r.map(c => c && Object.assign({}, c))); S.b[1].g = seed; S.b[1].next = Object.assign({}, S.b[0].next);
      S.b.forEach(B => this.spawn(B)); S.wait = 1.4; S.over = 0; S.rw = -1;
    },
    germs(nv) {
      const g = Array.from({ length: GH }, () => Array(GW).fill(null)); let n = 0, tries = 0;
      while (n < nv && tries++ < 500) {
        const c = R.int(0, GW - 1), r = R.int(6, GH - 1), col = R.int(0, 2); if (g[r][c]) continue;
        g[r][c] = { col, v: true }; if (this.runAt(g, c, r) >= 3) { g[r][c] = null; continue; } n++;
      }
      return g;
    },
    runAt(g, c, r) { const col = g[r][c].col; let best = 1; for (const [dx, dy] of [[1, 0], [0, 1]]) { let n = 1; for (const s of [1, -1]) { let k = 1; while (g[r + dy * k * s] && g[r + dy * k * s][c + dx * k * s] && g[r + dy * k * s][c + dx * k * s].col === col) { n++; k++; } } best = Math.max(best, n); } return best; },
    rndCap() { return { a: R.int(0, 2), b: R.int(0, 2) }; },
    cells(cap) { const { c, r, rot, a, b } = cap; if (rot === 0) return [[c, r, a], [c + 1, r, b]]; if (rot === 1) return [[c, r, a], [c, r - 1, b]]; if (rot === 2) return [[c, r, b], [c + 1, r, a]]; return [[c, r, b], [c, r - 1, a]]; },
    fits(g, cap) { return this.cells(cap).every(([c, r]) => c >= 0 && c < GW && r < GH && (r < 0 || !g[r][c])); },
    spawn(B) { B.cap = Object.assign({ c: 3, r: 0, rot: 0 }, B.next); B.next = this.rndCap(); B.fall = 0; B.plan = null; B.think = R.range(0.15, 0.35); if (!this.fits(B.g, B.cap)) { B.phase = 'dead'; } },
    lock(B) {
      const cells = this.cells(B.cap); cells.forEach(([c, r, col], k) => { if (r >= 0) B.g[r][c] = { col, v: false, link: null }; });
      const [p, q] = cells; if (p[1] >= 0 && q[1] >= 0) { if (p[1] === q[1]) { B.g[p[1]][p[0]].link = [q[0] - p[0], 0]; B.g[q[1]][q[0]].link = [p[0] - q[0], 0]; } else { B.g[p[1]][p[0]].link = [0, q[1] - p[1]]; B.g[q[1]][q[0]].link = [0, p[1] - q[1]]; } }
      B.cap = null; B.chain = 0; B.phase = 'clear'; B.pt = 0; Sfx.tone(260, 0.04, 'square', 0.03);
    },
    matches(g) {
      const hit = new Set();
      for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) {
        const x = g[r][c]; if (!x) continue;
        for (const [dx, dy] of [[1, 0], [0, 1]]) { let n = 1; while (g[r + dy * n] && g[r + dy * n][c + dx * n] && g[r + dy * n][c + dx * n].col === x.col) n++; if (n >= 4) for (let k = 0; k < n; k++) hit.add((c + dx * k) + ',' + (r + dy * k)); }
      }
      return hit;
    },
    // one step of gravity: loose capsule halves fall one row; returns true if anything moved
    gravity(g) {
      let moved = false;
      for (let r = GH - 2; r >= 0; r--) for (let c = 0; c < GW; c++) {
        const x = g[r][c]; if (!x || x.v || x.done) continue;
        if (x.link && x.link[1] === 0) { const c2 = c + x.link[0], y = g[r][c2]; if (c2 < c) continue; if (!g[r + 1][c] && !g[r + 1][c2]) { g[r + 1][c] = x; g[r + 1][c2] = y; g[r][c] = null; g[r][c2] = null; moved = true; } }
        else if (x.link && x.link[1] === -1) { if (!g[r + 1][c]) { const y = g[r - 1] && g[r - 1][c]; g[r + 1][c] = x; g[r][c] = y || null; if (y && r - 1 >= 0) g[r - 1][c] = null; moved = true; } }
        else if (x.link && x.link[1] === 1) continue;
        else if (!g[r + 1][c]) { g[r + 1][c] = x; g[r][c] = null; moved = true; }
      }
      return moved;
    },
    unlink(g, c, r) { const x = g[r][c]; if (x && x.link) { const o = g[r + x.link[1]] && g[r + x.link[1]][c + x.link[0]]; if (o) o.link = null; } },
    germsLeft(B) { let n = 0; B.g.forEach(row => row.forEach(x => { if (x && x.v) n++; })); return n; },
    update(m, S, dt) {
      if (S.wait > 0) { S.wait -= dt; return; }
      if (S.over > 0) { S.over -= dt; if (S.over <= 0) { if (Math.max(...S.wins) >= 2) m.finish(this.score(m, S)); else { S.round++; this.newRound(S); } } return; }
      for (let k = 0; k < 2; k++) {
        const B = S.b[k], i = S.on[k];
        if (B.phase === 'play' && B.cap) {
          const a = m.axis(i), cap = B.cap;
          const h = Math.abs(a.x) > 0.5 ? Math.sign(a.x) : 0;
          if (h !== B.mvD) { B.mvD = h; B.mv = 0; }
          if (h) { B.mv -= dt; if (B.mv <= 0) { const t = Object.assign({}, cap, { c: cap.c + h }); if (this.fits(B.g, t)) { cap.c += h; Sfx.tone(500, 0.02, 'square', 0.015); } B.mv = B.mv < -1 ? 0.07 : (B.mvFirst ? 0.07 : 0.2); B.mvFirst = true; } } else B.mvFirst = false;
          for (const [btn, d] of [['a', 1], ['b', 3]]) if (m.pressed(i, btn)) {
            for (const kick of [0, -1, 1]) { const t = Object.assign({}, cap, { rot: (cap.rot + d) % 4, c: cap.c + kick }); if (this.fits(B.g, t)) { Object.assign(cap, t); Sfx.tone(700, 0.03, 'triangle', 0.025); break; } }
          }
          const spd = a.y > 0.5 ? 0.04 : Math.max(0.22, 0.6 - S.round * 0.08);
          B.fall += dt; if (B.fall >= spd) { B.fall = 0; const t = Object.assign({}, cap, { r: cap.r + 1 }); if (this.fits(B.g, t)) cap.r++; else this.lock(B); }
        } else if (B.phase === 'clear') {
          B.pt -= dt; if (B.pt > 0) continue;
          // remove popped cells from last step
          let any = false; for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) if (B.g[r][c] && B.g[r][c].done) { B.g[r][c] = null; any = true; }
          if (this.gravity(B.g)) { B.pt = 0.07; continue; }
          const hit = this.matches(B.g);
          if (hit.size) {
            B.chain++; let germ = 0;
            for (const s of hit) { const [c, r] = s.split(',').map(Number), x = B.g[r][c]; if (x.v) germ++; this.unlink(B.g, c, r); x.done = true; x.link = null; MGH.burst(GX[k] + c * GC + GC / 2, GY + r * GC + GC / 2, GCOL[x.col], 5); }
            Sfx.tone(600 + B.chain * 120, 0.1, 'triangle', 0.05); if (germ) Sfx.coin();
            if (B.chain >= 2) MGH.pop(`${B.chain} COMBO!`, GX[k] + GW * GC / 2, GY + 200, '#fff', 30);
            B.pt = 0.28; continue;
          }
          // settled: send junk, check the round, next capsule
          if (B.chain >= 2) { S.b[1 - k].junk += Math.min(4, B.chain); MGH.pop('JUNK →', GX[k] + GW * GC / 2, GY + 260, '#ffb04a', 26); }
          if (this.germsLeft(B) === 0) { S.rw = k; S.wins[k]++; S.over = 2.8; Sfx.win(); return; }
          if (B.junk > 0) { const cols = [...Array(GW).keys()].sort(() => Math.random() - 0.5).slice(0, B.junk); cols.forEach(c => { if (!B.g[0][c]) B.g[0][c] = { col: R.int(0, 2), v: false, link: null }; }); B.junk = 0; B.pt = 0.07; Sfx.thud(); continue; }
          B.phase = 'play'; this.spawn(B);
        }
        if (B.phase === 'dead') { S.rw = 1 - k; S.wins[1 - k]++; S.over = 2.8; Sfx.bad(); return; }
      }
    },
    // ---- bot: try every column + turn, score the resulting board
    evalPlace(B, cap) {
      let t = Object.assign({}, cap); if (!this.fits(B.g, t)) return -1e9;
      while (this.fits(B.g, Object.assign({}, t, { r: t.r + 1 }))) t.r++;
      const g = B.g.map(r => r.slice()); const cells = this.cells(t); let sc = 0;
      for (const [c, r, col] of cells) { if (r < 0) return -1e9; g[r][c] = { col, v: false }; }
      for (const [c, r, col] of cells) {
        // matching neighbours, germs count double, a cell under the same colour is good
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1]]) { const n = g[r + dy] && g[r + dy][c + dx]; if (!n) continue; if (cells.some(([cc, rr]) => cc === c + dx && rr === r + dy)) continue; sc += n.col === col ? (n.v ? 7 : 4) : (dy === 1 ? -5 : -1); }
        let run = 1, rr = r + 1; while (g[rr] && g[rr][c] && g[rr][c].col === col) { run++; rr++; } if (run >= 4) sc += 40; else if (run === 3) sc += 10;
        sc -= (GH - r) * 0.5;
      }
      const hit = this.matches(g); for (const k of hit) { const [c, r] = k.split(',').map(Number); sc += g[r][c].v ? 45 : 12; }
      if (cells[0][1] === cells[1][1]) { if (cells[0][2] !== cells[1][2]) sc -= 2; } else if (cells[0][2] === cells[1][2]) sc += 3;
      return sc + Math.random() * 1.5;
    },
    bot(m, S, i, dt) {
      const v = m.vin[i]; v.a = v.b = false; v.ax = 0; v.ay = 0; const k = S.on.indexOf(i); if (k < 0 || S.wait > 0 || S.over > 0) return;
      const B = S.b[k]; if (B.phase !== 'play' || !B.cap) return;
      B.think -= dt; if (B.think > 0) return;
      if (!B.plan) { let best = null, bs = -1e10; for (let rot = 0; rot < 4; rot++) for (let c = -1; c < GW; c++) { const s = this.evalPlace(B, Object.assign({}, B.cap, { c, rot, r: Math.max(B.cap.r, 1) })); if (s > bs) { bs = s; best = { c, rot }; } } B.plan = best || { c: B.cap.c, rot: B.cap.rot }; B.tick = 0; }
      const cap = B.cap; B.tick = (B.tick || 0) + 1;
      if (cap.rot !== B.plan.rot) { if (B.tick % 8 === 0) v.a = true; return; }
      if (cap.c !== B.plan.c) { v.ax = Math.sign(B.plan.c - cap.c); return; }
      v.ay = 1;
    },
    score(m, S) { return DU.scores(m, S.wins[0] * 10 - this.germsLeft(S.b[0]) * 0.1, S.wins[1] * 10 - this.germsLeft(S.b[1]) * 0.1); },
    hud(m, S, i) { const k = S.on.indexOf(i); return DU.hud(m, i, k < 0 ? '' : `${'★'.repeat(S.wins[k])} germs ${this.germsLeft(S.b[k])}`); },
    piece(g, x, y, col, half, t) {
      // half: null = round, or [dx,dy] toward the partner
      g.fillStyle = GCOL[col]; g.strokeStyle = GDARK[col]; g.lineWidth = 2;
      const s = GC - 4, x0 = x + 2, y0 = y + 2;
      if (!half) { MGH.rr(g, x0, y0, s, s, s / 2); g.fill(); g.stroke(); }
      else { const r = s / 2, L = half[0] < 0, Rt = half[0] > 0, U = half[1] < 0, D = half[1] > 0; g.beginPath(); g.moveTo(x0 + (L || U ? 0 : r), y0); g.lineTo(x0 + s - (Rt || U ? 0 : r), y0); g.arcTo(x0 + s, y0, x0 + s, y0 + r, Rt || U ? 0 : r); g.lineTo(x0 + s, y0 + s - (Rt || D ? 0 : r)); g.arcTo(x0 + s, y0 + s, x0 + s - r, y0 + s, Rt || D ? 0 : r); g.lineTo(x0 + (L || D ? 0 : r), y0 + s); g.arcTo(x0, y0 + s, x0, y0 + s - r, L || D ? 0 : r); g.lineTo(x0, y0 + (L || U ? 0 : r)); g.arcTo(x0, y0, x0 + r, y0, L || U ? 0 : r); g.closePath(); g.fill(); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(x0 + s * 0.35, y0 + s * 0.3, s * 0.18, s * 0.1, -0.5, 0, 7); g.fill();
    },
    germ(g, x, y, col, t, seed) {
      const cx = x + GC / 2, cy = y + GC / 2 + Math.sin(t * 4 + seed) * 1.5, r = GC * 0.38;
      g.fillStyle = GCOL[col]; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, rr = r * (k % 2 ? 0.82 : 1.05) + Math.sin(t * 6 + k + seed) * 1; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); g.strokeStyle = GDARK[col]; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - 4, cy - 2, 3.4, 0, 7); g.arc(cx + 4, cy - 2, 3.4, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(cx - 3.4, cy - 1.5, 1.6, 0, 7); g.arc(cx + 4.6, cy - 1.5, 1.6, 0, 7); g.fill();
      g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy + 5, 3.5, 0.2, Math.PI - 0.2); g.stroke();
    },
    draw(m, S, g) {
      g.fillStyle = MGH.grad(g, 40, 720, ['#1a2a5a', '#3a1a5a']); g.fillRect(0, 40, 1280, 680);
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(255,255,255,${0.04 + (k % 3) * 0.02})`; g.beginPath(); g.arc((k * 197 + m.t * 10) % 1300, 100 + (k * 113) % 600, 20 + (k % 4) * 14, 0, 7); g.fill(); }
      for (let k = 0; k < 2; k++) {
        const B = S.b[k], i = S.on[k], x0 = GX[k], pl = m.players[i];
        // the jar
        g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, x0 - 14, GY - 30, GW * GC + 28, GH * GC + 44, 22); g.fill();
        g.strokeStyle = pl.color; g.lineWidth = 5; g.stroke();
        g.fillStyle = 'rgba(180,220,255,0.1)'; g.fillRect(x0, GY, GW * GC, GH * GC);
        g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; for (let c = 1; c < GW; c++) { g.beginPath(); g.moveTo(x0 + c * GC, GY); g.lineTo(x0 + c * GC, GY + GH * GC); g.stroke(); }
        for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) {
          const x = B.g[r][c]; if (!x) continue; const px = x0 + c * GC, py = GY + r * GC;
          if (x.done) { g.globalAlpha = 0.5 + 0.5 * Math.sin(m.t * 40); }
          if (x.v) this.germ(g, px, py, x.col, m.t, c * 3 + r); else this.piece(g, px, py, x.col, x.link, m.t);
          g.globalAlpha = 1;
        }
        if (B.cap) { const cl = this.cells(B.cap); cl.forEach(([c, r, col], j) => { if (r < 0) return; const o = cl[1 - j]; this.piece(g, x0 + c * GC, GY + r * GC, col, [o[0] - c, o[1] - r], m.t); }); }
        // next capsule + face
        const nx = k ? x0 - 130 : x0 + GW * GC + 44, ny = GY + 10;
        g.fillStyle = 'rgba(0,0,0,0.45)'; MGH.rr(g, nx, ny, 96, 60, 12); g.fill(); MGH.text(g, 'NEXT', nx + 48, ny - 6, 14, '#fff', 'center', 'bold');
        this.piece(g, nx + 14, ny + 13, B.next.a, [1, 0], m.t); this.piece(g, nx + 14 + GC, ny + 13, B.next.b, [-1, 0], m.t);
        Char.draw(g, nx + 48, ny + 170, 36, pl.el.id, pl.color, { mood: S.over > 0 ? (S.rw === k ? 'cheer' : 'sad') : B.phase === 'dead' ? 'out' : 'focused', seed: k });
        MGH.text(g, pl.name, nx + 48, ny + 240, 18, pl.color, 'center', 'bold');
        MGH.text(g, '★'.repeat(S.wins[k]) + '☆'.repeat(2 - S.wins[k]), nx + 48, ny + 272, 24, '#ffe680', 'center', 'bold');
        MGH.text(g, `🦠 ${this.germsLeft(B)}`, nx + 48, ny + 312, 22, '#fff', 'center', 'bold');
        if (B.junk) MGH.text(g, `junk ×${B.junk}`, nx + 48, ny + 346, 16, '#ffb04a', 'center', 'bold');
      }
      MGH.text(g, `GERM BUSTER  ·  Round ${S.round + 1}`, 640, 80, 22, '#fff', 'center', 'bold');
      MGH.text(g, 'Line up 4 of a colour!', 640, 106, 15, '#cde', 'center');
      if (S.wait > 0) MGH.text(g, `ROUND ${S.round + 1}`, 640, 400, 56, '#ffe680', 'center', 'bold');
      if (S.over > 0) MGH.text(g, `${m.players[S.on[S.rw]].name} wins the round!`, 640, 400, 40, m.players[S.on[S.rw]].color, 'center', 'bold');
    },
  });

  // ====================================================================== MUNCH MAZE
  const MW = 25, MH = 15, MT = 40, MX = 140, MY = 92, TUN = 7, MSPD = 5.2;
  const CORN = [[1, 1], [23, 1], [1, 13], [23, 13]], POWS = [[1, 7], [23, 7], [12, 1], [12, 13]];
  MG.def({
    id: 'munchmaze', name: 'Munch Maze', type: 'Arena', controls: 'Move', dur: 75,
    rows: [['pad', 'Steer through the maze (you keep moving)']],
    how: 'Munch the dots! Each dot is 1 point. Eat a big glowing orb and you POWER UP for a few seconds: the ghosts turn blue and run, and you can chomp them — or chomp a rival who isn\'t powered — for 5 points! Without power, a ghost catch costs you 3 points. The side tunnels wrap around. Clear the maze and a fresh wave of dots appears. Most points when time\'s up wins!',
    wins: 'Most points.',
    init(m, S) {
      S.w = this.maze(); S.dots = {}; S.wave = 1; this.fill(S);
      S.p = [0, 1, 2, 3].map(i => ({ x: CORN[i][0], y: CORN[i][1], dir: null, want: null, pts: 0, pow: 0, dead: 0, mouth: 0, bT: 0, face: [1, 0] }));
      S.gh = [0, 1, 2].map(k => ({ x: 12, y: 7, dir: [k - 1 || 1, 0], want: null, home: k * 2.5 + 1.5, eaten: 0, col: ['#ff6a8a', '#6affd0', '#ffb04a'][k] }));
      S.powT = 0; S.end = 0;
    },
    fill(S) {
      for (let r = 0; r < MH; r++) for (let c = 0; c < MW; c++) if (!S.w[r][c] && !CORN.some(([a, b]) => a === c && b === r) && !(c === 12 && r === 7) && c > 0 && c < MW - 1) S.dots[c + ',' + r] = 1;
      POWS.forEach(([c, r]) => { S.dots[c + ',' + r] = 2; }); S.left = Object.keys(S.dots).length;
    },
    maze() {
      for (let tries = 0; tries < 40; tries++) {
        const w = Array.from({ length: MH }, (_, r) => Array.from({ length: MW }, (_, c) => (r === 0 || c === 0 || r === MH - 1 || c === MW - 1 || (c % 2 === 0 && r % 2 === 0)) ? 1 : 0));
        w[TUN][0] = 0; w[TUN][MW - 1] = 0;
        const cand = []; for (let r = 1; r < MH - 1; r++) for (let c = 1; c < MW - 1; c++) if ((c % 2) !== (r % 2) && c <= 12 && r <= 7) cand.push([c, r]);
        cand.sort(() => Math.random() - 0.5);
        const keep = (c, r) => (c === 12 && r === 7) || CORN.some(([a, b]) => a === c && b === r) || POWS.some(([a, b]) => a === c && b === r) || r === TUN;
        for (const [c, r] of cand.slice(0, 26)) {
          const set = [[c, r], [MW - 1 - c, r], [c, MH - 1 - r], [MW - 1 - c, MH - 1 - r]];
          if (set.some(([a, b]) => keep(a, b))) continue;
          set.forEach(([a, b]) => { w[b][a] = 1; });
          if (!this.okMaze(w)) set.forEach(([a, b]) => { w[b][a] = 0; });
        }
        if (this.okMaze(w)) return w;
      }
      return Array.from({ length: MH }, (_, r) => Array.from({ length: MW }, (_, c) => (r === 0 || c === 0 || r === MH - 1 || c === MW - 1 || (c % 2 === 0 && r % 2 === 0)) ? 1 : 0));
    },
    okMaze(w) {
      let open = 0, start = null;
      for (let r = 1; r < MH - 1; r++) for (let c = 1; c < MW - 1; c++) if (!w[r][c]) { open++; start = start || [c, r]; let n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!w[r + dy][c + dx]) n++; if (n < 2) return false; }
      const seen = new Set([start.join()]), q = [start];
      while (q.length) { const [c, r] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (c + dx) + ',' + (r + dy); if (c + dx > 0 && c + dx < MW - 1 && !w[r + dy][c + dx] && !seen.has(k)) { seen.add(k); q.push([c + dx, r + dy]); } } }
      return seen.size === open;
    },
    open(S, c, r) { c = (c + MW) % MW; return r >= 0 && r < MH && !S.w[r][c]; },
    move(S, e, sp) {
      let rem = sp, guard = 0;
      while (rem > 1e-6 && guard++ < 6) {
        if (e.want && e.dir && e.want[0] === -e.dir[0] && e.want[1] === -e.dir[1]) e.dir = e.want;
        const cx = Math.round(e.x), cy = Math.round(e.y), atC = Math.abs(e.x - cx) < 1e-6 && Math.abs(e.y - cy) < 1e-6;
        if (atC) {
          e.x = cx; e.y = cy;
          if (e.want && this.open(S, cx + e.want[0], cy + e.want[1])) e.dir = e.want;
          if (!e.dir || !this.open(S, cx + e.dir[0], cy + e.dir[1])) { e.dir = null; return; }
        }
        const tx = e.dir[0] > 0 ? Math.floor(e.x + 1e-6) + 1 : e.dir[0] < 0 ? Math.ceil(e.x - 1e-6) - 1 : e.x;
        const ty = e.dir[1] > 0 ? Math.floor(e.y + 1e-6) + 1 : e.dir[1] < 0 ? Math.ceil(e.y - 1e-6) - 1 : e.y;
        const d = Math.abs(tx - e.x) + Math.abs(ty - e.y), st = Math.min(rem, d);
        e.x += e.dir[0] * st; e.y += e.dir[1] * st; rem -= st;
        if (st >= d - 1e-6) { e.x = tx; e.y = ty; if (e.x < 0) e.x += MW; if (e.x >= MW) e.x -= MW; }
      }
    },
    bfs(S, c0, r0, goal, avoid, maxD = 60) {
      const prev = new Map([[c0 + ',' + r0, null]]), q = [[c0, r0, 0]];
      for (let h = 0; h < q.length; h++) {
        const [c, r, d] = q[h];
        if (h && goal(c, r)) { let cur = c + ',' + r, p; while ((p = prev.get(cur)) && p !== c0 + ',' + r0) cur = p; const [nc, nr] = cur.split(',').map(Number); let dx = nc - c0, dy = nr - r0; if (Math.abs(dx) > 1) dx = -Math.sign(dx); return { dir: [dx, dy], d }; }
        if (d >= maxD) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = (c + dx + MW) % MW, nr = r + dy, k = nc + ',' + nr; if (prev.has(k) || !this.open(S, nc, nr) || (avoid && avoid(nc, nr, d + 1))) continue; prev.set(k, c + ',' + r); q.push([nc, nr, d + 1]); }
      }
      return null;
    },
    near(a, b) { let dx = Math.abs(a.x - b.x); dx = Math.min(dx, MW - dx); return dx + Math.abs(a.y - b.y) < 0.7; },
    respawn(S, i) { const P = S.p[i]; P.x = CORN[i][0]; P.y = CORN[i][1]; P.dir = null; P.want = null; P.dead = 1.6; P.pow = 0; },
    update(m, S, dt) {
      if (S.end > 0) { S.end -= dt; if (S.end <= 0) m.finish(this.score(m, S)); return; }
      for (let i = 0; i < 4; i++) {
        const P = S.p[i]; P.mouth += dt * 12;
        if (P.dead > 0) { P.dead -= dt; continue; }
        P.pow = Math.max(0, P.pow - dt);
        const a = m.axis(i); if (Math.abs(a.x) > 0.4 || Math.abs(a.y) > 0.4) P.want = Math.abs(a.x) >= Math.abs(a.y) ? [Math.sign(a.x), 0] : [0, Math.sign(a.y)];
        this.move(S, P, MSPD * (P.pow > 0 ? 1.12 : 1) * dt);
        if (P.dir) P.face = P.dir;
        const k = Math.round(P.x) % MW + ',' + Math.round(P.y), d = S.dots[k];
        if (d && Math.abs(P.x - Math.round(P.x)) + Math.abs(P.y - Math.round(P.y)) < 0.35) {
          delete S.dots[k]; S.left--;
          if (d === 2) { P.pow = 7; Sfx.star(); MGH.pop('POWER!', MX + P.x * MT + MT / 2, MY + P.y * MT, m.players[i].color, 26); S.gh.forEach(G => { if (!G.eaten && G.dir) G.dir = [-G.dir[0], -G.dir[1]]; }); }
          else { P.pts++; if (P.pts % 2) Sfx.tone(700, 0.03, 'square', 0.02); }
        }
      }
      // rivals: a powered player chomps an unpowered one
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const A = S.p[i], B = S.p[j]; if (i === j || A.dead > 0 || B.dead > 0) continue; if (A.pow > 0 && !(B.pow > 0) && this.near(A, B)) { A.pts += 5; B.pts = Math.max(0, B.pts - 3); this.respawn(S, j); Sfx.punch(); MGH.burst(MX + B.x * MT, MY + B.y * MT, m.players[j].color, 20); MGH.pop(`+5 ${m.players[i].name} chomped ${m.players[j].name}!`, 640, 70 + 0, m.players[i].color, 22); } }
      const scared = S.p.some(P => P.pow > 0 && !(P.dead > 0));
      for (const G of S.gh) {
        if (G.home > 0) { G.home -= dt; continue; }
        if (G.eaten > 0) { G.eaten -= dt; if (G.eaten <= 0) { G.x = 12; G.y = 7; G.dir = [R.pick([-1, 1]), 0]; } continue; }
        const atC = Math.abs(G.x - Math.round(G.x)) < 1e-6 && Math.abs(G.y - Math.round(G.y)) < 1e-6;
        if (atC) {
          const c = Math.round(G.x), r = Math.round(G.y);
          const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => this.open(S, c + d[0], r + d[1]) && !(G.dir && d[0] === -G.dir[0] && d[1] === -G.dir[1]));
          const tgt = S.p.filter(P => !(P.dead > 0)).sort((A, B) => (Math.abs(A.x - c) + Math.abs(A.y - r)) - (Math.abs(B.x - c) + Math.abs(B.y - r)))[0];
          if (opts.length) {
            if (tgt && Math.random() < 0.7) { opts.sort((d1, d2) => ((Math.abs(c + d1[0] - tgt.x) + Math.abs(r + d1[1] - tgt.y)) - (Math.abs(c + d2[0] - tgt.x) + Math.abs(r + d2[1] - tgt.y))) * (scared ? -1 : 1)); G.want = opts[0]; }
            else G.want = R.pick(opts);
          } else G.want = G.dir ? [-G.dir[0], -G.dir[1]] : null;
          G.dir = G.want;
        }
        this.move(S, G, (scared ? 2.6 : 4.1) * dt);
        for (let i = 0; i < 4; i++) {
          const P = S.p[i]; if (P.dead > 0 || !this.near(P, G)) continue;
          if (P.pow > 0) { G.eaten = 3; P.pts += 5; Sfx.coin(); MGH.pop('+5', MX + G.x * MT + MT / 2, MY + G.y * MT, '#fff', 30); break; }
          else if (!scared) { P.pts = Math.max(0, P.pts - 3); this.respawn(S, i); Sfx.bad(); MGH.pop('-3', MX + P.x * MT + MT / 2, MY + P.y * MT, '#ff6b6b', 30); }
        }
      }
      if (S.left <= 0) { this.fill(S); S.wave++; MGH.pop('A NEW WAVE OF DOTS!', 640, 380, '#ffe680', 44); Sfx.win(); }
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.ax = 0; v.ay = 0; if (P.dead > 0) return;
      P.bT -= dt;
      if (P.bT <= 0 || !P.plan) {
        P.bT = R.range(0.12, 0.25);
        const c = Math.round(P.x) % MW, r = Math.round(P.y), scared = S.p.some(Q => Q.pow > 0);
        const threats = []; if (!scared) S.gh.forEach(G => { if (!(G.home > 0) && !(G.eaten > 0)) threats.push(G); });
        S.p.forEach((Q, j) => { if (j !== i && Q.pow > 0 && !(P.pow > 0) && !(Q.dead > 0)) threats.push(Q); });
        const avoid = (cc, rr, d) => threats.some(T => Math.abs(T.x - cc) + Math.abs(T.y - rr) <= Math.max(1, 3 - d));
        let res = null;
        if (P.pow > 1.2) res = this.bfs(S, c, r, (cc, rr) => S.gh.some(G => !(G.eaten > 0) && !(G.home > 0) && Math.round(G.x) === cc && Math.round(G.y) === rr) || S.p.some((Q, j) => j !== i && !(Q.pow > 0) && !(Q.dead > 0) && Math.round(Q.x) === cc && Math.round(Q.y) === rr), null, 8);
        if (!res) res = this.bfs(S, c, r, (cc, rr) => S.dots[cc + ',' + rr], avoid) || this.bfs(S, c, r, (cc, rr) => S.dots[cc + ',' + rr]);
        P.plan = res;
      }
      if (P.plan) { v.ax = P.plan.dir[0]; v.ay = P.plan.dir[1]; }
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { return `${S.p[i].pts} pts${S.p[i].pow > 0 ? ' ⚡' : ''}`; },
    draw(m, S, g) {
      g.fillStyle = '#0a0a24'; g.fillRect(0, 40, 1280, 680);
      g.save(); g.beginPath(); g.rect(MX, MY, MW * MT, MH * MT); g.clip();
      for (let r = 0; r < MH; r++) for (let c = 0; c < MW; c++) {
        if (!S.w[r][c]) continue; const x = MX + c * MT, y = MY + r * MT;
        g.fillStyle = '#1a2a8a'; g.fillRect(x, y, MT, MT);
        g.strokeStyle = '#5a8aff'; g.lineWidth = 3; g.beginPath();
        if (!this.open(S, c, r - 1) === false) { g.moveTo(x, y + 2); g.lineTo(x + MT, y + 2); }
        if (r + 1 < MH && this.open(S, c, r + 1)) { g.moveTo(x, y + MT - 2); g.lineTo(x + MT, y + MT - 2); }
        if (c > 0 && this.open(S, c - 1, r)) { g.moveTo(x + 2, y); g.lineTo(x + 2, y + MT); }
        if (c < MW - 1 && this.open(S, c + 1, r)) { g.moveTo(x + MT - 2, y); g.lineTo(x + MT - 2, y + MT); }
        g.stroke();
      }
      for (const k in S.dots) { const [c, r] = k.split(',').map(Number), x = MX + c * MT + MT / 2, y = MY + r * MT + MT / 2; if (S.dots[k] === 2) { MGH.glow(g, x, y, 22, 'rgba(255,240,150,0.6)'); g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(x, y, 9 + Math.sin(m.t * 6) * 2, 0, 7); g.fill(); } else { g.fillStyle = '#ffd8a0'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } }
      const scared = S.p.some(P => P.pow > 0 && !(P.dead > 0)), blink = S.p.reduce((a, P) => Math.max(a, P.pow), 0) < 2 && Math.sin(m.t * 20) > 0;
      for (const G of S.gh) {
        if (G.home > 0) continue; const x = MX + G.x * MT + MT / 2, y = MY + G.y * MT + MT / 2;
        if (G.eaten > 0) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 6, y - 4, 5, 0, 7); g.arc(x + 6, y - 4, 5, 0, 7); g.fill(); continue; }
        g.fillStyle = scared ? (blink ? '#fff' : '#3a4aff') : G.col; g.beginPath(); g.arc(x, y - 3, 16, Math.PI, 0); g.lineTo(x + 16, y + 15);
        for (let k = 0; k < 4; k++) g.lineTo(x + 16 - (k + 0.5) * 8, y + 15 - ((k + Math.floor(m.t * 8)) % 2 ? 6 : 0)); g.lineTo(x - 16, y + 15); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 6, y - 4, 5, 0, 7); g.arc(x + 6, y - 4, 5, 0, 7); g.fill();
        g.fillStyle = scared ? '#fff' : '#22a'; const dd = G.dir || [0, 0]; g.beginPath(); g.arc(x - 6 + dd[0] * 2, y - 4 + dd[1] * 2, 2.4, 0, 7); g.arc(x + 6 + dd[0] * 2, y - 4 + dd[1] * 2, 2.4, 0, 7); g.fill();
      }
      for (let i = 0; i < 4; i++) {
        const P = S.p[i], pl = m.players[i]; if (P.dead > 0 && Math.sin(m.t * 25) > 0) continue;
        const x = MX + P.x * MT + MT / 2, y = MY + P.y * MT + MT / 2;
        if (P.pow > 0) MGH.glow(g, x, y, 30, pl.color);
        // chomping mouth disc in the player colour, with the hero's face riding on top
        const ang = Math.atan2(P.face[1], P.face[0]), op = 0.15 + Math.abs(Math.sin(P.mouth)) * 0.5;
        g.fillStyle = pl.color; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 17, ang + op, ang + Math.PI * 2 - op); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 2; g.stroke();
        Char.draw(g, x - P.face[0] * 3, y - 16, 11, pl.el.id, pl.color, { mood: P.pow > 0 ? 'cheer' : 'happy', seed: i, noIdle: true, look: { x: P.face[0], y: P.face[1] } });
      }
      g.restore();
      [0, 1, 2, 3].forEach(i => { const x = i < 2 ? 70 : 1210, y = 200 + (i % 2) * 260, pl = m.players[i]; Char.draw(g, x, y, 26, pl.el.id, pl.color, { mood: S.p[i].pow > 0 ? 'cheer' : 'happy', seed: i }); MGH.text(g, pl.name, x, y + 52, 15, pl.color, 'center', 'bold'); MGH.text(g, String(S.p[i].pts), x, y + 84, 28, '#fff', 'center', 'bold'); });
      MGH.text(g, `Wave ${S.wave}  ·  ${S.left} dots left`, 640, 76, 16, '#cde', 'center', 'bold');
    },
  });
})();
