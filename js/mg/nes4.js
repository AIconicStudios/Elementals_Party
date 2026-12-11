'use strict';
// ======================================================================== RETRO PACK 4 — BALLOON JOUST, BRICK TANKS, RAMP RIDERS (all 4-player)
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };

  // ====================================================================== BALLOON JOUST — float, bump from above, pop!
  const WATER = 664, PLAT = [[110, 540, 230], [940, 540, 230], [500, 420, 280], [150, 290, 180], [950, 290, 180], [560, 180, 160]];
  const SPAWN = [[225, 520], [1055, 520], [240, 270], [1040, 270]];
  MG.def({
    id: 'balloonjoust', name: 'Balloon Joust', type: 'Arena', controls: 'Move + hold A to rise', dur: 90,
    rows: [['pad', 'Drift left / right (off one side, back on the other)'], ['a', 'HOLD to flap up · let go to sink']],
    how: 'Everyone floats on two balloons. HOLD A to flap upward, let go to sink. Bump into a rival from ABOVE to pop one of their balloons (+1) — pop their last one and they splash into the sea (+2 more)! Bump from below and YOU get popped. Stay in the middle of the sky: storm clouds line the top and their lightning pops a balloon if you float up into them, and the big fish snaps at anyone flying too low over the water. Splashed players come back after a moment. Most points wins!',
    wins: 'Most points.',
    init(m, S) { S.p = [0, 1, 2, 3].map(i => ({ x: SPAWN[i][0], y: SPAWN[i][1], vx: 0, vy: 0, bal: 2, ground: true, dead: 0, inv: 1.5, pts: 0, face: i % 2 ? -1 : 1, flap: 0, fall: false, bT: 0, tgt: null })); S.fish = null; S.fishCD = 3; S.splash = []; S.zaps = []; },
    spawn(S, i) { const P = S.p[i]; Object.assign(P, { x: SPAWN[i][0], y: SPAWN[i][1], vx: 0, vy: 0, bal: 2, ground: true, dead: 0, inv: 2, fall: false }); },
    update(m, S, dt) {
      S.fishCD -= dt;
      for (let i = 0; i < 4; i++) {
        const P = S.p[i];
        if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) this.spawn(S, i); continue; }
        P.inv = Math.max(0, P.inv - dt); P.flap = Math.max(0, P.flap - dt);
        const a = P.fall ? { x: 0 } : m.axis(i), up = !P.fall && m.held(i, 'a');
        if (Math.abs(a.x) > 0.2) P.face = Math.sign(a.x);
        P.vx += a.x * (P.ground ? 700 : 420) * dt; P.vx *= Math.exp(-(P.ground ? 6 : 1.2) * dt); P.vx = clamp(P.vx, -240, 240);
        const lift = P.bal === 2 ? 1000 : 820;
        P.vy += (P.fall ? 900 : 430) * dt; if (up) { P.vy -= lift * dt; P.flap = 0.15; P.ground = false; }
        P.vy = clamp(P.vy, P.fall ? -400 : -230, P.fall ? 600 : 240);
        const oy = P.y; P.x += P.vx * dt; P.y += P.vy * dt;
        if (P.x < -20) P.x += 1320; if (P.x > 1300) P.x -= 1320;
        if (P.y < 150) { P.y = 150; P.vy = Math.abs(P.vy) * 0.4; }
        // storm clouds line the sky: float your balloons up into them and the lightning pops one
        if (P.y < 162 && !P.fall && P.inv <= 0) this.zap(m, S, i);
        P.ground = false;
        if (!P.fall) for (const [px, py, pw] of PLAT) {
          if (P.x > px - 8 && P.x < px + pw + 8) {
            if (P.vy >= 0 && oy <= py + 0.5 && P.y >= py) { P.y = py; P.vy = 0; P.ground = true; }
            else if (P.vy < 0 && oy - 74 >= py + 20 && P.y - 74 < py + 20) { P.y = py + 94; P.vy = 80; }
          }
        }
        if (P.y > WATER) { this.splashDown(m, S, i, -1); continue; }
        // the fish snaps at low fliers
        if (!S.fish && S.fishCD <= 0 && !P.fall && P.y > WATER - 60) { S.fish = { x: P.x, t: 0, who: i }; S.fishCD = 4; }
      }
      if (S.fish) { const F = S.fish; F.t += dt; const P = S.p[F.who]; if (F.t > 0.6 && F.t < 0.85 && P.dead <= 0 && !P.fall && Math.abs(P.x - F.x) < 50 && P.y > WATER - 80) { this.splashDown(m, S, F.who, -1, true); } if (F.t > 1.3) S.fish = null; }
      // bumps between fliers
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        const A = S.p[i], B = S.p[j]; if (A.dead > 0 || B.dead > 0 || A.fall || B.fall) continue;
        let dx = B.x - A.x; if (dx > 640) dx -= 1320; if (dx < -640) dx += 1320; const dy = B.y - A.y;
        if (Math.abs(dx) < 38 && Math.abs(dy) < 70) {
          const hi = dy > 18 ? i : dy < -18 ? j : -1;
          if (hi >= 0) { const lo = hi === i ? j : i; if (S.p[lo].inv <= 0) this.pop(m, S, lo, hi); S.p[hi].vy = -200; }
          const s = Math.sign(dx) || 1; A.vx = -s * 220; B.vx = s * 220; if (hi < 0) { A.vy = Math.min(A.vy, -60); B.vy = Math.min(B.vy, -60); Sfx.tone(300, 0.04, 'triangle', 0.03); }
        }
      }
      S.splash.forEach(s => { s.t += dt; }); S.splash = S.splash.filter(s => s.t < 1);
      S.zaps.forEach(z => { z.t += dt; }); S.zaps = S.zaps.filter(z => z.t < 0.45);
    },
    zap(m, S, i) {
      const P = S.p[i]; P.bal--; P.inv = 1.2; P.vy = 200; P.y = Math.max(P.y, 172); S.zaps.push({ x: P.x, t: 0 });
      Sfx.zap ? Sfx.zap() : Sfx.pop(); MG.shakeAmt = 4; MGH.burst(P.x, P.y - 90, ['#fff7a0', '#9fe0ff'], 16, { speed: 240 }); MGH.pop('ZAP! Too high!', P.x, P.y - 120, '#fff7a0', 22);
      if (P.bal <= 0) { P.fall = true; P.vy = 0; }
    },
    pop(m, S, lo, hi) {
      const P = S.p[lo]; P.bal--; P.inv = 1; S.p[hi].pts += 1; Sfx.pop(); MGH.burst(P.x, P.y - 70, m.players[lo].color, 14, { speed: 220 });
      MGH.pop('+1', S.p[hi].x, S.p[hi].y - 100, m.players[hi].color, 24);
      if (P.bal <= 0) { P.fall = true; P.vy = -120; S.p[hi].pts += 2; MGH.pop(`+2 ${m.players[hi].name} pops ${m.players[lo].name}!`, 640, 120, m.players[hi].color, 24); }
    },
    splashDown(m, S, i, by, fish) {
      const P = S.p[i]; P.dead = 2.4; P.fall = false; S.splash.push({ x: P.x, t: 0 }); Sfx.thud(); MGH.burst(P.x, WATER, '#bfe8ff', 18, { speed: 260 });
      if (fish) { MGH.pop('CHOMP!', P.x, WATER - 80, '#ff8a6a', 28); P.pts = Math.max(0, P.pts - 1); }
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.ax = 0; v.a = false; if (P.dead > 0 || P.fall) return;
      const dxTo = Q => { let dx = Q.x - P.x; if (dx > 640) dx -= 1320; if (dx < -640) dx += 1320; return dx; };
      P.bT -= dt;
      if (P.bT <= 0) {
        P.bT = R.range(0.5, 1.1); P.alt = R.range(220, 520);
        // pick a rival that is LOWER than us (an easy pop), else just cruise at a random height
        let best = -1, bd = 1e9; S.p.forEach((Q, j) => { if (j === i || Q.dead > 0 || Q.fall || Q.inv > 0) return; const d = Math.abs(dxTo(Q)) + Math.max(0, P.y - Q.y + 40) * 3; if (d < bd) { bd = d; best = j; } }); P.tgt = best;
      }
      let tx = P.x + (P.face || 1) * 60, ty = P.alt || 300;
      if (P.tgt >= 0) { const Q = S.p[P.tgt], dx = dxTo(Q); if (Q.y > P.y - 10) { tx = P.x + dx; ty = Q.y - 45; } else { tx = P.x - Math.sign(dx || 1) * 120; ty = Math.max(P.alt || 300, Q.y + 140); } }
      // flee anyone hovering just above us
      S.p.forEach((Q, j) => { if (j !== i && Q.dead <= 0 && !Q.fall && Math.abs(dxTo(Q)) < 90 && Q.y < P.y - 10 && Q.y > P.y - 110) tx = P.x - Math.sign(dxTo(Q) || 1) * 150; });
      ty = clamp(ty, 230, WATER - 130);
      v.ax = clamp((tx - P.x) / 70, -1, 1);
      v.a = (P.y - ty + P.vy * 0.3) > 0 || P.y > WATER - 110;
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { const P = S.p[i]; return `${P.pts} pts ${'🎈'.repeat(P.dead > 0 || P.fall ? 0 : P.bal)}`; },
    draw(m, S, g) {
      g.fillStyle = MGH.grad(g, 40, WATER, ['#1a2a6a', '#4a6ab8', '#f0a878']); g.fillRect(0, 40, 1280, WATER - 40);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(m.t * 2 + k)})`; g.fillRect((k * 173) % 1280, 50 + (k * 61) % 180, 2, 2); }
      MGH.cloud(g, 300 + Math.sin(m.t * 0.1) * 40, 120, 1.2); MGH.cloud(g, 950, 160, 0.9);
      g.fillStyle = 'rgba(40,30,80,0.5)'; g.beginPath(); g.moveTo(0, WATER); for (let x = 0; x <= 1280; x += 80) g.lineTo(x, WATER - 60 - Math.abs(Math.sin(x * 0.013)) * 90); g.lineTo(1280, WATER); g.fill();
      for (const [px, py, pw] of PLAT) {
        g.fillStyle = '#6a4a2a'; MGH.rr(g, px, py, pw, 22, 8); g.fill(); g.fillStyle = '#5ab83a'; MGH.rr(g, px - 4, py - 4, pw + 8, 12, 6); g.fill();
        g.fillStyle = '#3a8a2a'; for (let x = px + 6; x < px + pw; x += 14) { g.beginPath(); g.moveTo(x, py - 3); g.lineTo(x + 4, py - 10); g.lineTo(x + 8, py - 3); g.fill(); }
        g.fillStyle = '#4a3218'; for (let x = px + 20; x < px + pw - 10; x += 60) { g.beginPath(); g.moveTo(x, py + 22); g.lineTo(x + 12, py + 22); g.lineTo(x + 6, py + 40); g.fill(); }
      }
      // the storm ceiling: dark clouds with crackling sparks, and lightning bolts when someone touches it
      for (let x = -30, k = 0; x < 1320; x += 70, k++) { const y = 52 + Math.sin(k * 1.7 + m.t * 0.8) * 4; g.fillStyle = k % 2 ? '#3a3a5a' : '#2a2a48'; g.beginPath(); g.arc(x, y, 34, 0, 7); g.arc(x + 36, y + 10, 26, 0, 7); g.fill(); }
      g.fillStyle = '#1e1e36'; g.fillRect(0, 40, 1280, 22);
      for (let k = 0; k < 6; k++) { const sx = (k * 233 + Math.floor(m.t * 3) * 97) % 1280; if (Math.sin(m.t * 9 + k * 2) > 0.6) { g.strokeStyle = 'rgba(255,247,160,0.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, 74); g.lineTo(sx + 6, 84); g.lineTo(sx - 2, 90); g.lineTo(sx + 5, 100); g.stroke(); } }
      S.p.forEach(P => { if (P.dead <= 0 && !P.fall && P.y < 215) { const k = (215 - P.y) / 55; g.fillStyle = `rgba(255,240,140,${0.25 * k})`; g.beginPath(); g.ellipse(P.x, 78, 60, 16, 0, 0, 7); g.fill(); } });
      (S.zaps || []).forEach(z => { const a = 1 - z.t / 0.45; g.strokeStyle = `rgba(255,250,190,${a})`; g.lineWidth = 5; g.beginPath(); g.moveTo(z.x - 10, 70); for (let q = 1; q <= 5; q++) g.lineTo(z.x + (q % 2 ? 12 : -12), 70 + q * 20); g.stroke(); g.strokeStyle = `rgba(160,220,255,${a})`; g.lineWidth = 2; g.stroke(); });
      // fish
      if (S.fish) { const F = S.fish, k = F.t < 0.7 ? F.t / 0.7 : Math.max(0, 1 - (F.t - 0.7) / 0.6), y = WATER + 30 - k * 110; g.save(); g.translate(F.x, y); g.fillStyle = '#4a7ab8'; g.beginPath(); g.ellipse(0, 0, 34, 48, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-26, -30); g.lineTo(26, -30); g.lineTo(0, -4 + (F.t > 0.6 && F.t < 0.9 ? -20 : 0)); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(-14, -14, 5, 0, 7); g.arc(14, -14, 5, 0, 7); g.fill(); g.restore(); }
      for (let i = 0; i < 4; i++) {
        const P = S.p[i], pl = m.players[i]; if (P.dead > 0) continue; if (P.inv > 0 && Math.sin(m.t * 30) > 0.3) continue;
        // balloons on strings above the hero
        if (!P.fall) for (let b = 0; b < P.bal; b++) { const bx = P.x + (P.bal === 2 ? (b ? 14 : -14) : 0) + Math.sin(m.t * 3 + b) * 2, by = P.y - 92 - b * 4; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(P.x, P.y - 46); g.lineTo(bx, by + 18); g.stroke(); const gr = g.createRadialGradient(bx - 5, by - 6, 2, bx, by, 20); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, pl.color); gr.addColorStop(1, Char.shade(pl.color, -0.4)); g.fillStyle = gr; g.beginPath(); g.ellipse(bx, by, 15, 19, 0, 0, 7); g.fill(); g.fillStyle = Char.shade(pl.color, -0.4); g.beginPath(); g.moveTo(bx - 3, by + 18); g.lineTo(bx + 3, by + 18); g.lineTo(bx, by + 23); g.fill(); }
        g.save(); if (P.fall) { g.translate(P.x, P.y - 24); g.rotate(m.t * 8); g.translate(-P.x, -(P.y - 24)); }
        hero(g, m, i, P.x, P.y, 20, P.fall ? 'scared' : 'determined', { look: { x: P.face, y: 0 }, walk: P.ground && Math.abs(P.vx) > 30 ? 1 : 0, hands: P.flap > 0 ? { n: { x: -1.2, y: -0.6 - Math.abs(Math.sin(m.t * 20)) * 0.8, d: -150, o: true, m: true }, f: { x: 1.2, y: -0.6 - Math.abs(Math.sin(m.t * 20)) * 0.8, d: -30, o: true, m: false } } : undefined });
        g.restore();
      }
      // sea
      g.fillStyle = MGH.grad(g, WATER, 720, ['#2a6ab8', '#0a2a5a']); g.fillRect(0, WATER, 1280, 720 - WATER);
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 1280; x += 10) g.lineTo(x, WATER + Math.sin(x * 0.04 + m.t * 3) * 3); g.stroke();
      S.splash.forEach(s => { g.strokeStyle = `rgba(255,255,255,${1 - s.t})`; g.lineWidth = 3; g.beginPath(); g.ellipse(s.x, WATER + 4, 20 + s.t * 60, 6 + s.t * 10, 0, 0, 7); g.stroke(); });
      for (let i = 0; i < 4; i++) { const P = S.p[i]; if (P.dead > 0) MGH.text(g, `${m.players[i].name} back in ${P.dead.toFixed(1)}`, SPAWN[i][0], SPAWN[i][1] - 40, 14, m.players[i].color, 'center', 'bold'); }
    },
  });

  // ====================================================================== BRICK TANKS — four tanks, four bases, a maze of bricks
  const TC = 23, TRW = 13, TT = 44, TX = (1280 - TC * TT) / 2, TY = 116;
  const TSP = [[2, 2], [TC - 3, 2], [2, TRW - 3], [TC - 3, TRW - 3]], TBASE = [[1, 1], [TC - 2, 1], [1, TRW - 2], [TC - 2, TRW - 2]], DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  MG.def({
    id: 'bricktanks', name: 'Brick Tanks', type: 'Arena', controls: 'Move + A fire', dur: 100,
    rows: [['pad', 'Drive your tank'], ['a', 'Fire a shell']],
    how: 'Drive your tank through the brick maze! A fires a shell: it smashes bricks (grey steel stops it). Hit a rival tank for +2. Each corner has a BASE with a flag — guard yours and blast the others: hitting a rival\'s base gives you +3 and takes 3 points from them (it rebuilds after a while). Grab the ⭐ for faster double shots. Most points wins!',
    wins: 'Most points.',
    init(m, S) {
      S.g = []; for (let r = 0; r < TRW; r++) { const row = []; for (let c = 0; c < TC; c++) row.push(r === 0 || c === 0 || r === TRW - 1 || c === TC - 1 ? 2 : 0); S.g.push(row); }
      // mirrored maze: steel posts and brick walls
      for (let r = 1; r <= (TRW - 1) / 2; r++) for (let c = 1; c <= (TC - 1) / 2; c++) {
        let t = 0; if (c % 4 === 0 && r % 4 === 0) t = 2; else if ((c % 2 === 0 && r % 2 === 0) || Math.random() < 0.2) t = 1;
        if (c <= 4 && r <= 4) t = 0;
        for (const [cc, rr] of [[c, r], [TC - 1 - c, r], [c, TRW - 1 - r], [TC - 1 - c, TRW - 1 - r]]) S.g[rr][cc] = t;
      }
      S.bases = TBASE.map(([c, r], i) => ({ c, r, alive: true, t: 0 })); S.bases.forEach((B, i) => this.wallBase(S, i));
      S.p = [0, 1, 2, 3].map(i => ({ x: TSP[i][0], y: TSP[i][1], dir: i < 2 ? 2 : 0, dead: 0, inv: 1.5, pts: 0, star: 0, cd: 0, bT: 0, plan: null }));
      S.sh = []; S.fx = []; S.star = null; S.starT = 8;
    },
    wallBase(S, i) { const B = S.bases[i]; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const c = B.c + dc, r = B.r + dr; if ((dc || dr) && S.g[r][c] !== 2 && !(c === TSP[i][0] && r === TSP[i][1])) S.g[r][c] = 1; } S.g[B.r][B.c] = 0; },
    free(S, x, y, i) { // can a tank stand with its centre at (x,y) in tile units?
      const h = 0.4; for (const [cx, cy] of [[x - h, y - h], [x + h, y - h], [x - h, y + h], [x + h, y + h]]) { const c = Math.floor(cx + 0.5), r = Math.floor(cy + 0.5); if (!S.g[r] || S.g[r][c] === undefined || S.g[r][c]) return false; if (S.bases.some(B => B.c === c && B.r === r)) return false; }
      return !S.p.some((Q, j) => j !== i && Q.dead <= 0 && Math.abs(Q.x - x) < 0.85 && Math.abs(Q.y - y) < 0.85);
    },
    update(m, S, dt) {
      S.starT -= dt; if (!S.star && S.starT <= 0) { const opts = []; for (let r = 1; r < TRW - 1; r++) for (let c = 1; c < TC - 1; c++) if (!S.g[r][c] && Math.abs(c - TC / 2) < 5) opts.push([c, r]); if (opts.length) S.star = R.pick(opts); }
      S.bases.forEach((B, i) => { if (!B.alive) { B.t -= dt; if (B.t <= 0) { B.alive = true; this.wallBase(S, i); } } });
      for (let i = 0; i < 4; i++) {
        const P = S.p[i];
        if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) { Object.assign(P, { x: TSP[i][0], y: TSP[i][1], inv: 2 }); } continue; }
        P.inv = Math.max(0, P.inv - dt); P.cd = Math.max(0, P.cd - dt); P.star = Math.max(0, P.star - dt);
        const a = m.axis(i); let d = -1;
        if (Math.abs(a.x) > 0.4 || Math.abs(a.y) > 0.4) d = Math.abs(a.x) > Math.abs(a.y) ? (a.x > 0 ? 1 : 3) : (a.y > 0 ? 2 : 0);
        P.turnT = Math.max(0, (P.turnT || 0) - dt);
        if (d >= 0) {
          // a new direction first just turns the tank on the spot (a short beat), so it never lurches somewhere you didn't push
          if (d !== P.dir) { P.dir = d; P.turnT = 0.09; }
          const [dx, dy] = DIRS[d], sp = 3.4 * dt;
          if (P.turnT <= 0) {
            const nx = P.x + dx * sp, ny = P.y + dy * sp;
            if (this.free(S, nx, ny, i)) { P.x = nx; P.y = ny; }
            else { // blocked: if you're only slightly off a lane, ease into it so corners are easy to take
              if (dx) { const off = Math.round(P.y) - P.y; if (Math.abs(off) > 0.02 && Math.abs(off) < 0.5 && this.free(S, P.x + dx * 0.3, Math.round(P.y), i)) P.y += Math.sign(off) * Math.min(Math.abs(off), sp); }
              else { const off = Math.round(P.x) - P.x; if (Math.abs(off) > 0.02 && Math.abs(off) < 0.5 && this.free(S, Math.round(P.x), P.y + dy * 0.3, i)) P.x += Math.sign(off) * Math.min(Math.abs(off), sp); }
            }
          }
        }
        if (S.star && Math.abs(P.x - S.star[0]) < 0.6 && Math.abs(P.y - S.star[1]) < 0.6) { P.star = 12; S.star = null; S.starT = 14; Sfx.star(); MGH.pop('⭐ POWER SHOTS!', TX + P.x * TT, TY + P.y * TT - 30, m.players[i].color, 22); }
        const mine = S.sh.filter(s => s.o === i).length;
        if (m.pressed(i, 'a') && P.cd <= 0 && mine < (P.star > 0 ? 2 : 1)) { const [dx, dy] = DIRS[P.dir]; S.sh.push({ x: P.x + dx * 0.55, y: P.y + dy * 0.55, dx, dy, o: i, sp: P.star > 0 ? 13 : 9 }); P.cd = 0.25; Sfx.tone(180, 0.08, 'square', 0.05, 90); }
      }
      // shells
      for (const s of S.sh) {
        const n = 3; for (let k = 0; k < n && !s.done; k++) {
          s.x += s.dx * s.sp * dt / n; s.y += s.dy * s.sp * dt / n;
          const c = Math.round(s.x), r = Math.round(s.y), t = S.g[r] && S.g[r][c];
          if (t === 1) { S.g[r][c] = 0; s.done = true; S.fx.push({ x: c, y: r, t: 0, c: '#c86a3a' }); Sfx.tone(120, 0.06, 'square', 0.04); }
          else if (t === 2 || t === undefined) { s.done = true; S.fx.push({ x: s.x, y: s.y, t: 0, c: '#ddd' }); }
          const bi = S.bases.findIndex(B => B.alive && B.c === c && B.r === r);
          if (!s.done && bi >= 0) { s.done = true; const B = S.bases[bi]; if (bi !== s.o) { B.alive = false; B.t = 9; S.p[s.o].pts += 3; S.p[bi].pts = Math.max(0, S.p[bi].pts - 3); Sfx.boom(); MG.shakeAmt = 8; MGH.burst(TX + c * TT, TY + r * TT, '#ffb04a', 30, { speed: 320 }); MGH.pop(`${m.players[s.o].name} blew up ${m.players[bi].name}'s base!`, 640, 100, m.players[s.o].color, 24); } else S.fx.push({ x: c, y: r, t: 0, c: '#fff' }); }
          if (!s.done) for (let j = 0; j < 4; j++) { const Q = S.p[j]; if (j === s.o || Q.dead > 0 || Math.abs(Q.x - s.x) > 0.45 || Math.abs(Q.y - s.y) > 0.45) continue; s.done = true; if (Q.inv > 0) { S.fx.push({ x: s.x, y: s.y, t: 0, c: '#9fe0ff' }); break; } Q.dead = 2.2; S.p[s.o].pts += 2; Sfx.boom(); MGH.burst(TX + Q.x * TT, TY + Q.y * TT, m.players[j].color, 24, { speed: 260 }); MGH.pop('+2', TX + Q.x * TT, TY + Q.y * TT - 30, m.players[s.o].color, 26); break; }
          if (!s.done) for (const o of S.sh) if (o !== s && !o.done && o.o !== s.o && Math.abs(o.x - s.x) < 0.3 && Math.abs(o.y - s.y) < 0.3) { o.done = s.done = true; S.fx.push({ x: s.x, y: s.y, t: 0, c: '#ffe680' }); }
        }
      }
      S.sh = S.sh.filter(s => !s.done); S.fx.forEach(f => { f.t += dt; }); S.fx = S.fx.filter(f => f.t < 0.35);
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.ax = v.ay = 0; v.a = false; if (P.dead > 0) return;
      const c = Math.round(P.x), r = Math.round(P.y);
      // shoot if a target sits in a clear line
      const targets = S.p.map((Q, j) => j !== i && Q.dead <= 0 && Q.inv <= 0 ? [Math.round(Q.x), Math.round(Q.y)] : null).filter(Boolean).concat(S.bases.filter((B, j) => j !== i && B.alive).map(B => [B.c, B.r]));
      for (let d = 0; d < 4; d++) { const [dx, dy] = DIRS[d]; for (let k = 1; k < 12; k++) { const cc = c + dx * k, rr = r + dy * k, t = S.g[rr] && S.g[rr][cc]; if (targets.some(([a, b]) => a === cc && b === rr)) { if (P.dir !== d) { v.ax = dx; v.ay = dy; } else v.a = Math.random() < 0.3; return; } if (t === 2 || t === undefined) break; if (t === 1 && k > 3) break; } }
      P.bT -= dt;
      if (P.bT <= 0 || !P.plan) {
        P.bT = R.range(0.3, 0.6);
        // BFS where bricks cost a shot; aim for the nearest rival or rival base, sometimes the star
        const goals = S.star ? targets.concat([S.star, S.star]) : targets, prev = new Map([[c + ',' + r, null]]), q = [[c, r]]; let end = null;
        for (let h = 0; h < q.length && h < 600; h++) { const [x, y] = q[h]; if (h && goals.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) <= 1)) { end = [x, y]; break; } for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (prev.has(k) || !S.g[ny] || S.g[ny][nx] === 2 || S.g[ny][nx] === undefined || S.bases.some(B => B.c === nx && B.r === ny)) continue; prev.set(k, x + ',' + y); q.push([nx, ny]); } }
        P.plan = null; if (end) { let cur = end.join(), p; while ((p = prev.get(cur)) && p !== c + ',' + r) cur = p; P.plan = cur.split(',').map(Number); }
      }
      if (P.plan) {
        const [nx, ny] = P.plan, dx = nx - P.x, dy = ny - P.y;
        if (S.g[ny] && S.g[ny][nx] === 1) { const d = DIRS.findIndex(([a, b]) => a === Math.sign(Math.round(dx)) && b === Math.sign(Math.round(dy))); if (d >= 0 && P.dir !== d) { v.ax = DIRS[d][0]; v.ay = DIRS[d][1]; } else v.a = true; return; }
        if (Math.abs(dx) > Math.abs(dy)) v.ax = Math.sign(dx); else if (Math.abs(dy) > 0.05) v.ay = Math.sign(dy); else P.plan = null;
      }
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { return `${S.p[i].pts} pts${S.p[i].star > 0 ? ' ⭐' : ''}`; },
    tank(g, x, y, dir, col, t, moving) {
      g.save(); g.translate(x, y); g.rotate(dir * Math.PI / 2);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-17, -15, 38, 38);
      g.fillStyle = '#333'; g.fillRect(-19, -18, 10, 36); g.fillRect(9, -18, 10, 36);
      g.fillStyle = '#666'; for (let k = 0; k < 5; k++) { const yy = -18 + ((k * 8 + (moving ? t * 40 : 0)) % 36); g.fillRect(-19, yy, 10, 3); g.fillRect(9, yy, 10, 3); }
      g.fillStyle = col; MGH.rr(g, -11, -14, 22, 30, 5); g.fill(); g.strokeStyle = Char.shade(col, -0.4); g.lineWidth = 2; g.stroke();
      g.fillStyle = Char.shade(col, -0.2); g.beginPath(); g.arc(0, 2, 8, 0, 7); g.fill(); g.fillStyle = '#444'; g.fillRect(-3, -24, 6, 22);
      g.restore();
    },
    draw(m, S, g) {
      { const bg = g.createLinearGradient(0, 40, 0, 720); bg.addColorStop(0, '#26301c'); bg.addColorStop(1, '#161c10'); g.fillStyle = bg; g.fillRect(0, 40, 1280, 680);
        for (let k = 0; k < 60; k++) { g.fillStyle = ['rgba(70,90,40,0.5)', 'rgba(40,50,24,0.5)', 'rgba(90,80,50,0.4)'][k % 3]; g.beginPath(); g.ellipse((k * 137) % 1280, 40 + (k * 89) % 680, 30 + k % 5 * 8, 14 + k % 4 * 6, k, 0, 7); g.fill(); } }
      g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 20; g.fillStyle = '#3a3424'; g.fillRect(TX - TT / 2, TY - TT / 2, TC * TT, TRW * TT); g.restore();
      MGH.battlefield(g, TX - TT / 2, TY - TT / 2, TC * TT, TRW * TT);
      for (let r = 0; r < TRW; r++) for (let c = 0; c < TC; c++) {
        const t = S.g[r][c], x = TX + c * TT - TT / 2, y = TY + r * TT - TT / 2;
        if (t === 1) { g.fillStyle = '#a84a2a'; g.fillRect(x + 1, y + 1, TT - 2, TT - 2); g.fillStyle = '#d8784a'; for (let q = 0; q < 4; q++) { const yy = y + 2 + q * 11; g.fillRect(x + 2 + (q % 2 ? 0 : 10), yy, 18, 8); g.fillRect(x + 22 + (q % 2 ? 0 : 10) - (q % 2 ? 0 : 20), yy, 18, 8); } g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 1, y + TT - 5, TT - 2, 4); }
        else if (t === 2) { g.fillStyle = '#8a8e98'; g.fillRect(x + 1, y + 1, TT - 2, TT - 2); g.fillStyle = '#c8ccd8'; g.fillRect(x + 6, y + 6, TT - 12, TT - 12); g.fillStyle = '#6a6e78'; g.fillRect(x + 12, y + 12, TT - 24, TT - 24); }
      }
      S.bases.forEach((B, i) => { const x = TX + B.c * TT, y = TY + B.r * TT, col = m.players[i].color; if (B.alive) { g.fillStyle = '#3a3a3a'; g.fillRect(x - 20, y - 20, 40, 40); g.fillStyle = '#5a3a1a'; g.fillRect(x - 2, y - 18, 4, 34); g.fillStyle = col; g.beginPath(); g.moveTo(x + 2, y - 18); g.lineTo(x + 18, y - 12 + Math.sin(m.t * 6) * 2); g.lineTo(x + 2, y - 6); g.fill(); MGH.glow(g, x, y, 30, col + '55'); } else { g.fillStyle = '#222'; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); MGH.text(g, Math.ceil(B.t) + '', x, y + 6, 16, '#888', 'center', 'bold'); } });
      if (S.star) { const x = TX + S.star[0] * TT, y = TY + S.star[1] * TT; MGH.glow(g, x, y, 28, 'rgba(255,230,100,0.6)'); MGH.star(g, x, y, 14, '#ffd34d', m.t); }
      for (let i = 0; i < 4; i++) { const P = S.p[i]; if (P.dead > 0) continue; const x = TX + P.x * TT, y = TY + P.y * TT; if (P.inv > 0) { g.strokeStyle = `rgba(160,230,255,${0.5 + 0.4 * Math.sin(m.t * 20)})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 26, 0, 7); g.stroke(); } this.tank(g, x, y, P.dir, m.players[i].color, m.t, Math.hypot(m.axis(i).x, m.axis(i).y) > 0.4); if (P.star > 0) MGH.star(g, x + 16, y - 18, 7, '#ffd34d', m.t); }
      for (const s of S.sh) { const x = TX + s.x * TT, y = TY + s.y * TT; MGH.glow(g, x, y, 10, 'rgba(255,220,120,0.8)'); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
      for (const f of S.fx) { const x = TX + f.x * TT, y = TY + f.y * TT, k = f.t / 0.35; g.fillStyle = f.c; g.globalAlpha = 1 - k; g.beginPath(); g.arc(x, y, 8 + k * 18, 0, 7); g.fill(); g.globalAlpha = 1; }
      [0, 1, 2, 3].forEach(i => { MGH.text(g, `${m.players[i].name}: ${S.p[i].pts}`, 220 + i * 280, 80, 18, m.players[i].color, 'center', 'bold'); });
    },
  });

  // ====================================================================== RAMP RIDERS — four lanes of dirt-bike racing
  const RL = 15000, LH = 170;
  MG.def({
    id: 'rampriders', name: 'Ramp Riders', type: 'Race', controls: 'Hold A go, B turbo, ← → lean', dur: 100,
    rows: [['a', 'HOLD to ride'], ['b', 'HOLD for turbo (heats the engine!)'], ['lr', 'Lean in the air — land level!']],
    how: 'A dirt-bike race over ramps! HOLD A to ride. HOLD B for turbo — faster, but it heats your engine; let it get too hot and it stalls. Ride over the blue ⬇ arrows to cool it down instantly. Mud slows you. In the air, lean with ← → so your wheels are LEVEL when you land — land crooked and you crash! First across the finish line wins.',
    wins: 'First to the finish.',
    init(m, S) {
      S.track = []; let x = 700;
      while (x < RL - 600) { const k = R.pick(['ramp', 'ramp', 'big', 'mud', 'cool', 'double']); if (k === 'ramp') S.track.push({ k, x, len: 130, h: 42 }); else if (k === 'big') S.track.push({ k: 'ramp', x, len: 200, h: 66 }); else if (k === 'double') { S.track.push({ k: 'ramp', x, len: 120, h: 45 }); S.track.push({ k: 'ramp', x: x + 320, len: 120, h: 45 }); x += 320; } else if (k === 'mud') S.track.push({ k, x, len: 220 }); else S.track.push({ k, x, len: 60 }); x += R.range(380, 620); }
      S.p = [0, 1, 2, 3].map(() => ({ x: 120, v: 0, h: 0, vy: 0, air: false, ang: 0, heat: 0, stall: 0, crash: 0, fin: 0, place: 0, bT: 0 }));
      S.places = 0; S.go = 2.2;
    },
    ground(S, x) { for (const f of S.track) if (f.k === 'ramp' && x >= f.x && x < f.x + f.len) { const u = (x - f.x) / f.len; return { h: f.h * u, slope: Math.atan2(f.h, f.len) }; } return { h: 0, slope: 0 }; },
    feat(S, x, k) { return S.track.find(f => f.k === k && x >= f.x && x < f.x + f.len); },
    update(m, S, dt) {
      if (S.go > 0) { S.go -= dt; return; }
      for (let i = 0; i < 4; i++) {
        const P = S.p[i]; if (P.fin) { P.v *= Math.exp(-2 * dt); P.x += P.v * dt; continue; }
        P.stall = Math.max(0, P.stall - dt); P.crash = Math.max(0, P.crash - dt);
        const go = m.held(i, 'a') && P.stall <= 0 && P.crash <= 0, turbo = go && m.held(i, 'b');
        const mud = this.feat(S, P.x, 'mud') && !P.air, top = (turbo ? 600 : 430) * (mud ? 0.45 : 1);
        if (!P.air) { if (go) P.v += (P.v < top ? 380 : -500) * dt; else P.v -= 260 * dt; P.v = Math.max(0, P.v); if (P.crash > 0) P.v = 0; }
        P.heat += (turbo ? 0.32 : go ? 0.02 : -0.2) * dt; P.heat = clamp(P.heat, 0, 1.2);
        if (this.feat(S, P.x, 'cool') && !P.air) { if (P.heat > 0.05) Sfx.tone(900, 0.05, 'sine', 0.02); P.heat = 0; }
        if (P.heat >= 1 && P.stall <= 0) { P.stall = 2.4; P.heat = 0.55; Sfx.bad(); MGH.pop('OVERHEAT!', 200, 40 + i * LH + 60, '#ff6b6b', 22); }
        const ox = P.x; P.x += P.v * dt;
        if (!P.air) {
          const g0 = this.ground(S, ox), g1 = this.ground(S, P.x);
          if (g0.h > 10 && g1.h < g0.h - 5) { P.air = true; P.h = g0.h; P.vy = P.v * Math.sin(g0.slope) * 0.8; P.ang = g0.slope; Sfx.tone(400, 0.1, 'triangle', 0.03, 600); }
          else { P.h = g1.h; P.ang += (g1.slope - P.ang) * Math.min(1, dt * 12); }
        } else {
          const a = m.axis(i); P.ang += (-a.x * 2.6 - 0.9) * dt; P.vy -= 1300 * dt; P.h += P.vy * dt;
          const gr = this.ground(S, P.x);
          if (P.h <= gr.h) { P.air = false; P.h = gr.h; const off = Math.abs(P.ang - gr.slope);
            if (off > 0.5) { P.crash = 1.7; P.v = 0; Sfx.thud(); MGH.burst(200, 40 + i * LH + LH - 30, '#c8a070', 16); MGH.pop('CRASH!', 200, 40 + i * LH + 50, '#ff8a6a', 24); }
            else { if (off < 0.15) { P.v += 60; MGH.pop('NICE!', 200, 40 + i * LH + 50, '#ffe680', 18); } Sfx.tone(160, 0.06, 'square', 0.03); }
            P.ang = gr.slope; }
        }
        if (P.x >= RL) { P.fin = m.t; P.place = ++S.places; Sfx.win(); MGH.pop(`${m.players[i].name} finishes #${P.place}!`, 640, 40 + i * LH + 80, m.players[i].color, 26); }
      }
      if (S.p.every(P => P.fin)) m.finish(this.score(m, S));
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = !P.fin; v.ax = 0; v.b = false;
      if (P.stall > 0 || P.crash > 0) return;
      const coolAhead = S.track.some(f => f.k === 'cool' && f.x > P.x && f.x - P.x < 700);
      P.bT -= dt; if (P.bT <= 0) { P.bT = R.range(0.5, 1.2); P.lim = coolAhead ? R.range(0.85, 0.95) : R.range(0.55, 0.8); }
      v.b = P.heat < (P.lim || 0.7) && !this.feat(S, P.x + 60, 'mud');
      if (!P.air) P.err = null; else if (P.err === null || P.err === undefined) P.err = Math.random() < 0.18 ? R.pick([-1, 1]) * R.range(0.7, 1) : 0;
      if (P.air && P.err) { v.ax = P.err; return; }
      if (P.air) { const tgt = this.ground(S, P.x + P.v * 0.15).slope; const want = tgt - P.ang; v.ax = clamp(-want * 3 - 0.35, -1, 1); }
    },
    score(m, S) { return S.p.map(P => P.fin ? 1000 - P.fin : P.x / RL * 100); },
    hud(m, S, i) { const P = S.p[i]; return P.fin ? `🏁 #${P.place}` : `${Math.round(P.x / RL * 100)}%`; },
    draw(m, S, g) {
      for (let i = 0; i < 4; i++) {
        const P = S.p[i], pl = m.players[i], y0 = 40 + i * LH, base = y0 + LH - 22, cam = P.x - 220, X = x => x - cam;
        g.save(); g.beginPath(); g.rect(0, y0, 1280, LH); g.clip();
        g.fillStyle = MGH.grad(g, y0, base, ['#7ac8f0', '#d8f0ff']); g.fillRect(0, y0, 1280, LH);
        // stands with a crowd
        const par = -cam * 0.4; g.fillStyle = '#8a8aa0'; g.fillRect(0, base - 70, 1280, 40); for (let k = 0; k < 70; k++) { const x = ((k * 23 + par) % 1300 + 1300) % 1300 - 10; g.fillStyle = ['#ff6a6a', '#6ac8ff', '#ffd34d', '#8af06a', '#c88aff'][k % 5]; g.beginPath(); g.arc(x, base - 62 + (k % 3) * 10 + Math.sin(m.t * 6 + k) * 1.5, 5, 0, 7); g.fill(); }
        g.fillStyle = '#c8a070'; g.fillRect(0, base, 1280, LH);
        g.fillStyle = '#b08a5a'; for (let k = 0; k < 30; k++) { const x = ((k * 61 - cam) % 1300 + 1300) % 1300; g.fillRect(x, base + 10 + (k % 3) * 6, 14, 3); }
        for (const f of S.track) {
          const x = X(f.x); if (x > 1300 || x + f.len < -40) continue;
          if (f.k === 'ramp') { g.fillStyle = '#a87a4a'; g.beginPath(); g.moveTo(x, base); g.lineTo(x + f.len, base - f.h); g.lineTo(x + f.len, base); g.fill(); g.strokeStyle = '#7a5a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, base); g.lineTo(x + f.len, base - f.h); g.stroke(); g.fillStyle = '#fff'; for (let k = 0; k < f.len; k += 30) { const yy = base - f.h * k / f.len; g.fillRect(x + k, yy - 2, 12, 3); } }
          else if (f.k === 'mud') { g.fillStyle = '#5a3a1a'; MGH.rr(g, x, base - 4, f.len, 12, 6); g.fill(); g.fillStyle = 'rgba(255,255,255,0.15)'; for (let k = 10; k < f.len; k += 40) g.fillRect(x + k, base - 2, 14, 2); }
          else { g.fillStyle = '#2a8ae8'; g.fillRect(x, base - 2, f.len, 8); g.fillStyle = '#fff'; for (let k = 8; k < f.len; k += 20) { g.beginPath(); g.moveTo(x + k, base - 26); g.lineTo(x + k + 12, base - 26); g.lineTo(x + k + 6, base - 14); g.fill(); } }
        }
        const fx = X(RL); if (fx < 1300) { for (let k = 0; k < 8; k++) for (let q = 0; q < 2; q++) { g.fillStyle = (k + q) % 2 ? '#111' : '#fff'; g.fillRect(fx + q * 10, base - 120 + k * 15, 10, 15); } MGH.text(g, 'FINISH', fx + 10, base - 128, 16, '#111', 'center', 'bold'); }
        // the rider
        const rx = X(P.x), ry = base - P.h;
        g.save(); g.translate(rx, ry); g.rotate(-P.ang + (P.crash > 0 ? Math.sin(m.t * 20) * 0.4 : 0));
        const spin = P.x * 0.08;
        for (const wx of [-26, 26]) { g.fillStyle = '#111'; g.beginPath(); g.arc(wx, -14, 14, 0, 7); g.fill(); g.strokeStyle = '#888'; g.lineWidth = 2; g.beginPath(); g.moveTo(wx + Math.cos(spin) * 10, -14 + Math.sin(spin) * 10); g.lineTo(wx - Math.cos(spin) * 10, -14 - Math.sin(spin) * 10); g.stroke(); }
        g.fillStyle = pl.color; g.beginPath(); g.moveTo(-28, -18); g.lineTo(20, -22); g.lineTo(30, -16); g.lineTo(4, -12); g.closePath(); g.fill(); g.fillStyle = Char.shade(pl.color, -0.3); g.fillRect(-14, -30, 30, 10);
        g.strokeStyle = '#ccc'; g.lineWidth = 3; g.beginPath(); g.moveTo(22, -20); g.lineTo(18, -40); g.stroke();
        hero(g, m, i, -2, -24, 15, P.crash > 0 ? 'dizzy' : P.stall > 0 ? 'sad' : P.fin ? 'cheer' : 'determined', { look: { x: 1, y: 0 }, hands: { n: { x: 1.3, y: -0.6, d: 0, o: false, m: true }, f: { x: 1.2, y: -0.4, d: 0, o: false, m: false } } });
        g.restore();
        if (m.held(i, 'b') && P.stall <= 0 && !P.fin) for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(200,200,200,${0.5 - k * 0.15})`; g.beginPath(); g.arc(rx - 40 - k * 14, ry - 14 - k * 2, 6 + k * 3, 0, 7); g.fill(); }
        if (P.stall > 0) for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(80,80,80,0.5)'; g.beginPath(); g.arc(rx + Math.sin(m.t * 3 + k) * 8, ry - 50 - ((m.t * 40 + k * 15) % 40), 8, 0, 7); g.fill(); }
        g.restore();
        // lane info: name, heat gauge, progress
        g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, 10, y0 + 8, 300, 34, 10); g.fill(); g.fillStyle = pl.color; g.beginPath(); g.arc(28, y0 + 25, 9, 0, 7); g.fill();
        MGH.text(g, pl.name, 44, y0 + 31, 16, pl.color, 'left', 'bold');
        g.fillStyle = '#333'; g.fillRect(150, y0 + 17, 140, 16); g.fillStyle = P.heat > 0.8 ? '#ff4a4a' : P.heat > 0.55 ? '#ffb04a' : '#5ad85a'; g.fillRect(150, y0 + 17, 140 * Math.min(1, P.heat), 16); MGH.text(g, P.stall > 0 ? 'STALLED' : 'HEAT', 220, y0 + 30, 12, '#fff', 'center', 'bold');
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(900, y0 + 20, 360, 8); g.fillStyle = pl.color; g.fillRect(900, y0 + 20, 360 * Math.min(1, P.x / RL), 8); MGH.text(g, P.fin ? `🏁 #${P.place}` : `${Math.round(P.x / RL * 100)}%`, 1260, y0 + 46, 14, '#123', 'right', 'bold');
        g.fillStyle = '#1a1a2a'; g.fillRect(0, y0 + LH - 2, 1280, 3);
      }
      if (S.go > 0) MGH.text(g, S.go > 0.6 ? 'READY…' : 'GO!', 640, 390, 70, '#ffe680', 'center', 'bold');
    },
  });
})();
