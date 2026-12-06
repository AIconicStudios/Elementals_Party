'use strict';
// New games (part 2): Windy Regatta, Mirror Lasers.
(function () {
  const H = MGH;
  const TAU = Math.PI * 2;
  const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  // ====================================================================== WINDY REGATTA — tack your sailboat round the buoys
  const MARKS = [{ x: 640, y: 150 }, { x: 1110, y: 420 }, { x: 170, y: 420 }], FIN = { x0: 470, x1: 810, y: 640 };
  const polar = a => { const P = [[0, 0.1], [0.72, 0.18], [0.85, 0.55], [1.25, 0.92], [1.75, 1], [2.4, 0.92], [Math.PI, 0.74]]; for (let k = 1; k < P.length; k++) if (a <= P[k][0]) { const [a0, v0] = P[k - 1], [a1, v1] = P[k]; return v0 + (v1 - v0) * (a - a0) / (a1 - a0); } return 0.74; };
  MG.def({
    id: 'regatta', name: 'Windy Regatta', type: 'Race', controls: 'Left/Right', dur: 0,
    rows: [['lr', 'Steer your boat']],
    how: 'Sail round buoys 1 → 2 → 3, then cross the finish. You can\'t sail straight into the wind — zig-zag! Fastest across the wind; dark gusts speed you up.',
    wins: 'First across the finish line.',
    init(m, S) {
      S.wind = Math.PI / 2; S.windT = 0; S.windTarget = S.wind; S.windSh = 12; // wind blows toward +y (from the top)
      S.b = [0, 1, 2, 3].map(i => ({ x: 520 + i * 80, y: 600, h: -Math.PI / 2 + (i - 1.5) * 0.3, v: 30, mk: 0, fin: 0, wake: [], spin: 0 }));
      S.gust = [...Array(5)].map(() => ({ x: R.range(100, 1180), y: R.range(120, 620), r: R.range(70, 110) }));
      S.nfin = 0;
    },
    update(m, S, dt) {
      S.windSh -= dt; if (S.windSh <= 0) { S.windSh = R.range(10, 14); S.windTarget = Math.PI / 2 + R.range(-0.35, 0.35); }
      S.wind += angDiff(S.windTarget, S.wind) * Math.min(1, dt * 0.6);
      S.gust.forEach(G => { G.x += Math.cos(S.wind) * 22 * dt; G.y += Math.sin(S.wind) * 22 * dt; if (G.y > 760) { G.y = 60; G.x = R.range(100, 1180); } if (G.x < -120) G.x = 1380; if (G.x > 1400) G.x = -100; });
      const from = S.wind + Math.PI;
      S.b.forEach((B, i) => {
        if (B.fin) { B.v *= Math.pow(0.3, dt); B.x += Math.cos(B.h) * B.v * dt; B.y += Math.sin(B.h) * B.v * dt; return; }
        const a = m.axis(i); B.h += clamp(a.x, -1, 1) * 1.9 * dt;
        const rel = Math.abs(angDiff(B.h, from)), gust = S.gust.some(G => dist(G.x, G.y, B.x, B.y) < G.r) ? 1.35 : 1;
        const target = 175 * polar(rel) * gust;
        B.v += (target - B.v) * Math.min(1, dt * (target > B.v ? 0.9 : 1.6));
        B.x += Math.cos(B.h) * B.v * dt; B.y += Math.sin(B.h) * B.v * dt; B.x = clamp(B.x, 30, 1250); B.y = clamp(B.y, 100, 700);
        if (Math.random() < dt * 20 && B.v > 40) B.wake.push({ x: B.x - Math.cos(B.h) * 30, y: B.y - Math.sin(B.h) * 30, l: 1 });
        B.wake.forEach(w => { w.l -= dt * 0.8; }); B.wake = B.wake.filter(w => w.l > 0);
        if (B.mk < 3 && dist(B.x, B.y, MARKS[B.mk].x, MARKS[B.mk].y) < 70) { B.mk++; if (!m.bot(i)) Sfx.tone(800 + B.mk * 120, 0.08, 'triangle', 0.05); H.ring(MARKS[B.mk - 1].x, MARKS[B.mk - 1].y, m.players[i].color, 20, 90, 0.5); }
        if (B.mk === 3 && B.y > FIN.y - 10 && B.x > FIN.x0 && B.x < FIN.x1) { B.fin = ++S.nfin; Sfx.crowd('cheer'); H.burst(B.x, B.y, ['#ffe680', '#fff', m.players[i].color], 24, { speed: 240 }); }
      });
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const A = S.b[a], B = S.b[b], d = dist(A.x, A.y, B.x, B.y); if (d < 46 && d > 0) { const nx = (B.x - A.x) / d, ny = (B.y - A.y) / d, o = (46 - d) / 2; A.x -= nx * o; A.y -= ny * o; B.x += nx * o; B.y += ny * o; A.v *= 0.9; B.v *= 0.9; } }
      if (S.nfin >= 4 || m.t > 150) m.finish(this.score(m, S));
    },
    bot(m, S, i, dt) {
      const B = S.b[i], v = m.vin[i]; v.left = v.right = false; v.ax = 0; if (B.fin) return;
      const T = B.mk < 3 ? MARKS[B.mk] : { x: (FIN.x0 + FIN.x1) / 2, y: FIN.y + 30 };
      const from = S.wind + Math.PI, brg = Math.atan2(T.y - B.y, T.x - B.x), rel = angDiff(brg, from);
      let want = brg;
      if (Math.abs(rel) < 0.95) { // upwind: hold a close-hauled tack, switch when the mark is well over the other side
        if (!B.tack) B.tack = Math.sign(rel) || 1;
        if (rel * B.tack < -0.3) B.tack = -B.tack;
        want = from + B.tack * 0.95;
      } else B.tack = 0;
      const d = angDiff(want, B.h); v.ax = Math.abs(d) < 0.05 ? 0 : clamp(d * 3, -1, 1) * (0.85 + i * 0.05);
    },
    score(m, S) { return S.b.map(B => B.fin ? 1000 - B.fin * 10 : B.mk * 100 - (B.mk < 3 ? dist(B.x, B.y, MARKS[B.mk].x, MARKS[B.mk].y) : dist(B.x, B.y, 640, FIN.y)) / 10); },
    fmt(s) { return s > 900 ? ['', '1st', '2nd', '3rd', '4th'][Math.round((1000 - s) / 10)] || 'finished' : `buoy ${Math.max(0, Math.floor(s / 100))}/3`; },
    hud(m, S, i) { const B = S.b[i]; return B.fin ? `🏁 ${['', '1st', '2nd', '3rd', '4th'][B.fin]}` : `⛵ buoy ${B.mk}/3`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('regatta_bg', b => {
        GX.vfill(b, 0, 40, 1280, 680, ['#3ac8e0', '#1a9ad0', '#1a7ac0']);
        for (let k = 0; k < 900; k++) { b.fillStyle = k % 3 ? 'rgba(255,255,255,0.06)' : 'rgba(0,40,90,0.08)'; b.fillRect(H.hash(k * 3) * 1280, 40 + H.hash(k * 7) * 680, 10 + H.hash(k) * 30, 2); }
        // sandy islets at the corners
        [[40, 700, 160], [1270, 90, 130], [20, 80, 90]].forEach(([x, y, r]) => { b.fillStyle = 'rgba(140,230,230,0.6)'; b.beginPath(); b.ellipse(x, y, r + 30, r * 0.7 + 20, 0, 0, TAU); b.fill(); b.fillStyle = '#f2dca0'; b.beginPath(); b.ellipse(x, y, r, r * 0.7, 0, 0, TAU); b.fill(); b.fillStyle = '#5ab84a'; b.beginPath(); b.ellipse(x, y, r * 0.55, r * 0.38, 0, 0, TAU); b.fill(); });
      }));
      // drifting wind ripples
      for (let k = 0; k < 60; k++) { const ph = (t * 0.15 + H.hash(k)) % 1, x = (H.hash(k + 3) * 1400 + Math.cos(S.wind) * ph * 300) % 1300, y = 60 + ((H.hash(k + 9) * 660 + Math.sin(S.wind) * ph * 300) % 660); g.strokeStyle = `rgba(255,255,255,${0.25 * Math.sin(ph * Math.PI)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(S.wind) * 18, y + Math.sin(S.wind) * 18); g.stroke(); }
      S.gust.forEach(G => { const gr = g.createRadialGradient(G.x, G.y, 10, G.x, G.y, G.r); gr.addColorStop(0, 'rgba(10,40,100,0.3)'); gr.addColorStop(1, 'rgba(10,40,100,0)'); g.fillStyle = gr; g.beginPath(); g.arc(G.x, G.y, G.r, 0, TAU); g.fill(); });
      // finish line between two committee boats
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(FIN.x0, FIN.y); g.lineTo(FIN.x1, FIN.y); g.stroke(); g.setLineDash([]);
      [FIN.x0, FIN.x1].forEach(x => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, FIN.y, 26, 12, 0, 0, TAU); g.fill(); g.fillStyle = '#5a3a1a'; g.fillRect(x - 2, FIN.y - 40, 4, 40); for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { g.fillStyle = (r + c) % 2 ? '#111' : '#fff'; g.fillRect(x + 2 + c * 7, FIN.y - 40 + r * 7, 7, 7); } });
      MARKS.forEach((M, k) => { const bob = Math.sin(t * 2 + k) * 3; g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.ellipse(M.x, M.y + 10, 30 + Math.sin(t * 3 + k) * 3, 9, 0, 0, TAU); g.stroke();
        g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(M.x - 18, M.y + 8 + bob); g.lineTo(M.x - 10, M.y - 26 + bob); g.lineTo(M.x + 10, M.y - 26 + bob); g.lineTo(M.x + 18, M.y + 8 + bob); g.fill(); g.fillStyle = '#fff'; g.fillRect(M.x - 13, M.y - 12 + bob, 26, 7);
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.arc(M.x, M.y - 44 + bob, 14, 0, TAU); g.fill(); H.text(g, String(k + 1), M.x, M.y - 38 + bob, 16, '#fff', 'center', 'bold'); });
      // boats
      [0, 1, 2, 3].sort((a, b) => S.b[a].y - S.b[b].y).forEach(i => { const B = S.b[i], col = m.players[i].color;
        B.wake.forEach(w => { g.fillStyle = `rgba(255,255,255,${w.l * 0.35})`; g.beginPath(); g.arc(w.x, w.y, 4 + (1 - w.l) * 10, 0, TAU); g.fill(); });
        g.save(); g.translate(B.x, B.y); g.rotate(B.h);
        g.fillStyle = 'rgba(0,30,60,0.25)'; g.beginPath(); g.ellipse(4, 6, 34, 14, 0, 0, TAU); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(36, 0); g.quadraticCurveTo(12, -16, -28, -13); g.lineTo(-30, 13); g.quadraticCurveTo(12, 16, 36, 0); g.fill();
        g.fillStyle = col; g.beginPath(); g.moveTo(36, 0); g.quadraticCurveTo(12, -16, -28, -13); g.lineTo(-28, -9); g.quadraticCurveTo(12, -11, 32, 0); g.quadraticCurveTo(12, 11, -28, 9); g.lineTo(-30, 13); g.quadraticCurveTo(12, 16, 36, 0); g.fill();
        g.fillStyle = '#c8a070'; g.fillRect(-20, -8, 30, 16);
        // sail: the boom swings to the side away from the wind
        const from = S.wind + Math.PI, rel = angDiff(from, B.h), side = rel > 0 ? -1 : 1, open = clamp(Math.abs(rel) / Math.PI, 0.1, 0.95), boom = side * open * 1.3, luff = Math.abs(rel) < 0.8;
        g.save(); g.translate(8, 0); g.rotate(boom); g.strokeStyle = '#6a4a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(-44, 0); g.stroke();
        g.fillStyle = luff ? 'rgba(255,255,255,0.75)' : '#fffdf4'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-22, side * (luff ? 4 + Math.sin(t * 30) * 4 : 16), -44, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.5; g.stroke(); g.restore();
        g.fillStyle = '#6a4a2a'; g.beginPath(); g.arc(8, 0, 3.5, 0, TAU); g.fill();
        g.restore();
        H.av(g, m, i, B.x - Math.cos(B.h) * 18, B.y - Math.sin(B.h) * 18 + 4, 13, B.fin ? 'cheer' : 'determined', { noFeet: true, look: { x: Math.cos(B.h), y: Math.sin(B.h) * 0.6 } });
        if (!B.fin && B.mk < 3) { const M = MARKS[B.mk]; } });
      // wind indicator + standings
      g.fillStyle = 'rgba(0,30,60,0.6)'; H.rr(g, 20, 54, 150, 60, 14); g.fill(); g.save(); g.translate(62, 84); g.rotate(S.wind); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(22, 0); g.lineTo(-10, -12); g.lineTo(-4, 0); g.lineTo(-10, 12); g.closePath(); g.fill(); g.restore(); H.text(g, 'WIND', 124, 90, 16, '#fff', 'center', 'bold');
      const sc = this.score(m, S), ord = [0, 1, 2, 3].sort((a, b) => sc[b] - sc[a]);
      g.fillStyle = 'rgba(0,30,60,0.6)'; H.rr(g, 1060, 54, 200, 118, 14); g.fill();
      ord.forEach((i, k) => { const B = S.b[i]; H.text(g, `${k + 1}. ${m.players[i].name}`, 1074, 80 + k * 26, 16, m.players[i].color, 'left', 'bold'); H.text(g, B.fin ? '🏁' : `${B.mk}/3`, 1248, 80 + k * 26, 14, '#fff', 'right', 'bold'); });
    },
  });

  // ====================================================================== MIRROR LASERS — turn the mirrors so the laser reaches the crystal
  const GC = 7, GR = 4, CELL = 64;
  const DIRS = [[1, 0], [0, -1], [-1, 0], [0, 1]]; // right, up, left, down
  const bounce = (d, mir) => mir === 1 ? [1, 0, 3, 2][d] : [3, 2, 1, 0][d]; // 1 = '/', 2 = '\'
  const seeded = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  const makePuzzle = (rnd, turns) => {
    for (let tries = 0; tries < 400; tries++) {
      const grid = [...Array(GR)].map(() => Array(GC).fill(0)), sol = []; const r0 = Math.floor(rnd() * GR);
      let c = 0, r = r0, d = 0, used = new Set(), ok = true, nt = 0;
      while (true) {
        if (c >= GC) break; if (c < 0 || r < 0 || r >= GR || used.has(r * GC + c)) { ok = false; break; }
        used.add(r * GC + c);
        const wantTurn = nt < turns && (rnd() < 0.45 || (d === 0 && c >= GC - 1 - Math.max(0, turns - nt - 1) && nt < turns));
        if (wantTurn) {
          let nd; if (d === 0) nd = rnd() < 0.5 ? 1 : 3; else nd = 0;
          if (d !== 0 && rnd() < 0.15 && c > 1) nd = 2;
          const mir = [1, 2].find(mm => bounce(d, mm) === nd); if (!mir) { ok = false; break; }
          grid[r][c] = mir; sol.push([r, c, mir]); d = nd; nt++;
        }
        c += DIRS[d][0]; r += DIRS[d][1];
        if (used.size > 30) { ok = false; break; }
      }
      if (!ok || nt < Math.max(2, turns - 1) || d !== 0) continue;
      const exitR = r;
      // decoys and blocks off the path
      const free = []; for (let rr = 0; rr < GR; rr++) for (let cc = 0; cc < GC; cc++) if (!used.has(rr * GC + cc)) free.push([rr, cc]);
      for (let k = free.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [free[k], free[j]] = [free[j], free[k]]; }
      const nDec = 2 + Math.floor(rnd() * 3), nBlk = 1 + Math.floor(rnd() * 2);
      free.slice(0, nDec).forEach(([rr, cc]) => { grid[rr][cc] = 1 + Math.floor(rnd() * 2); });
      free.slice(nDec, nDec + nBlk).forEach(([rr, cc]) => { grid[rr][cc] = 9; });
      // scramble: flip at least two of the path mirrors
      const start = grid.map(row => row.slice()); let flips = 0; sol.forEach(([rr, cc, mm]) => { if (rnd() < 0.6) { start[rr][cc] = 3 - mm; flips++; } }); if (flips < 2) sol.slice(0, 2).forEach(([rr, cc, mm]) => { if (start[rr][cc] === mm) start[rr][cc] = 3 - mm; });
      free.slice(0, nDec).forEach(([rr, cc]) => { if (rnd() < 0.5) start[rr][cc] = 3 - start[rr][cc]; });
      return { r0, exitR, grid: start, sol };
    }
    return null;
  };
  const trace = (P) => { let c = -1, r = P.r0, d = 0; const path = [[c, r]]; for (let k = 0; k < 80; k++) { c += DIRS[d][0]; r += DIRS[d][1]; path.push([c, r]); if (c >= GC) return { path, hit: r === P.exitR }; if (c < 0 || r < 0 || r >= GR) return { path, hit: false }; const v = P.grid[r][c]; if (v === 9) return { path, hit: false, blocked: true }; if (v === 1 || v === 2) d = bounce(d, v); } return { path, hit: false }; };
  MG.def({
    id: 'mirrorlasers', name: 'Mirror Lasers', type: 'Puzzle', controls: 'Move + A', dur: 70,
    rows: [['pad', 'Move the cursor'], ['a', 'Turn a mirror']],
    how: 'Turn the mirrors (A) so the laser bounces into the crystal on the right. Everyone gets the same puzzles — solve the most!',
    wins: 'Most puzzles solved.',
    init(m, S) {
      const seed = Math.floor(Math.random() * 1e9), rnd = seeded(seed);
      S.puz = [...Array(30)].map((_, k) => { let P = null; for (let tn = Math.min(6, 2 + Math.floor(k / 2)); !P && tn >= 2; tn--) P = makePuzzle(rnd, tn); return P; }).filter(Boolean);
      S.p = [0, 1, 2, 3].map(() => ({ k: 0, P: null, cx: 0, cy: 0, rep: 0, solved: 0, win: 0, flashT: 0 }));
      S.p.forEach(Q => this.load(S, Q));
    },
    load(S, Q) { const src = S.puz[Math.min(Q.k, S.puz.length - 1)]; Q.P = { r0: src.r0, exitR: src.exitR, grid: src.grid.map(r => r.slice()), sol: src.sol }; Q.win = 0; Q.tr = trace(Q.P); },
    update(m, S, dt) {
      S.p.forEach((Q, i) => {
        Q.flashT = Math.max(0, Q.flashT - dt);
        if (Q.win > 0) { Q.win -= dt; if (Q.win <= 0) { Q.k++; this.load(S, Q); } return; }
        const a = m.axis(i); Q.rep -= dt;
        const mx = Math.abs(a.x) > 0.5 ? Math.sign(a.x) : 0, my = Math.abs(a.y) > 0.5 ? Math.sign(a.y) : 0;
        if ((mx || my) && Q.rep <= 0) { Q.cx = clamp(Q.cx + mx, 0, GC - 1); Q.cy = clamp(Q.cy + my, 0, GR - 1); Q.rep = Q.moved ? 0.11 : 0.22; Q.moved = true; if (!m.bot(i)) Sfx.tone(520, 0.02, 'triangle', 0.02); }
        if (!mx && !my) { Q.rep = 0; Q.moved = false; }
        if (m.pressed(i, 'a')) { const v = Q.P.grid[Q.cy][Q.cx]; if (v === 1 || v === 2) { Q.P.grid[Q.cy][Q.cx] = 3 - v; Q.tr = trace(Q.P); if (!m.bot(i)) Sfx.tone(900, 0.04, 'square', 0.03, 300); if (Q.tr.hit) { Q.solved++; Q.win = 0.9; Q.flashT = 0.9; Sfx.coin(); } } else if (!m.bot(i)) Sfx.tone(180, 0.05, 'square', 0.02); }
      });
    },
    bot(m, S, i, dt) {
      const Q = S.p[i], v = m.vin[i]; v.a = false; v.ax = v.ay = 0; if (Q.win > 0) return;
      Q.bt = (Q.bt || 0) - dt; if (Q.bt > 0) return;
      if (!Q.goal || Q.P.grid[Q.goal[0]][Q.goal[1]] === Q.goal[2]) {
        const wrong = Q.P.sol.filter(([r, c, mm]) => Q.P.grid[r][c] !== mm);
        const decoys = []; Q.P.grid.forEach((row, r) => row.forEach((x, c) => { if ((x === 1 || x === 2) && !Q.P.sol.some(s => s[0] === r && s[1] === c)) decoys.push([r, c, 3 - x]); }));
        Q.goal = Math.random() < 0.12 && decoys.length ? R.pick(decoys) : wrong[0] || null; if (!Q.goal) return;
      }
      const [r, c] = Q.goal;
      if (Q.cx !== c) v.ax = Math.sign(c - Q.cx); else if (Q.cy !== r) v.ay = Math.sign(r - Q.cy);
      else { v.a = true; Q.goal = null; Q.bt = R.range(0.35, 0.8); return; }
      Q.bt = R.range(0.14, 0.26) * (1 + i * 0.12);
    },
    score(m, S) { return S.p.map(Q => Q.solved); },
    fmt(s) { return `${s} solved`; },
    hud(m, S, i) { return `💎 ${S.p[i].solved}`; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = '#0c1020'; g.fillRect(0, 40, 1280, 680);
      S.p.forEach((Q, i) => {
        const ox = (i % 2) * 640, oy = 40 + Math.floor(i / 2) * 340, gx = ox + 90, gy = oy + 50, col = m.players[i].color;
        g.save(); g.beginPath(); g.rect(ox, oy, 640, 340); g.clip();
        GX.blit(g, GX.bake('mirror_tile', b => { GX.vfill(b, 0, 0, 640, 340, ['#1a2238', '#121828']); for (let y = 0; y < 340; y += 32) for (let x = 0; x < 640; x += 32) { b.fillStyle = (x + y) / 32 % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.08)'; b.fillRect(x, y, 32, 32); } }), ox, oy, 640, 340, 0, 0, 640, 340);
        // header
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(ox, oy, 640, 38); H.av(g, m, i, ox + 26, oy + 34, 13, Q.win > 0 ? 'cheer' : 'determined', {});
        H.text(g, m.players[i].name, ox + 50, oy + 26, 17, col, 'left', 'bold'); H.text(g, `💎 ${Q.solved}`, ox + 620, oy + 26, 18, '#bff4ff', 'right', 'bold');
        // grid
        for (let r = 0; r < GR; r++) for (let c = 0; c < GC; c++) { const x = gx + c * CELL, y = gy + r * CELL, v = Q.P.grid[r][c];
          g.fillStyle = 'rgba(80,110,170,0.12)'; g.fillRect(x + 2, y + 2, CELL - 4, CELL - 4); g.strokeStyle = 'rgba(120,160,230,0.18)'; g.lineWidth = 1; g.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
          if (v === 9) { const gr = g.createLinearGradient(x, y, x, y + CELL); gr.addColorStop(0, '#6a7088'); gr.addColorStop(1, '#3a3e50'); g.fillStyle = gr; H.rr(g, x + 6, y + 6, CELL - 12, CELL - 12, 6); g.fill(); g.strokeStyle = '#2a2e3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 14, y + 14); g.lineTo(x + CELL - 14, y + CELL - 14); g.moveTo(x + CELL - 14, y + 14); g.lineTo(x + 14, y + CELL - 14); g.stroke(); }
          else if (v === 1 || v === 2) { g.save(); g.translate(x + CELL / 2, y + CELL / 2); g.rotate(v === 1 ? -Math.PI / 4 : Math.PI / 4);
            g.fillStyle = '#2a2e3a'; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill();
            const gr = g.createLinearGradient(0, -5, 0, 5); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#b8d8f0'); gr.addColorStop(1, '#5a7898'); g.fillStyle = gr; H.rr(g, -27, -5, 54, 10, 4); g.fill(); g.strokeStyle = '#c8a040'; g.lineWidth = 2; g.stroke(); g.restore(); } }
        // emitter + target crystal
        const ey = gy + Q.P.r0 * CELL + CELL / 2, ty = gy + Q.P.exitR * CELL + CELL / 2, tx = gx + GC * CELL + 34;
        g.fillStyle = '#3a3e50'; H.rr(g, gx - 62, ey - 18, 50, 36, 8); g.fill(); g.fillStyle = '#ff4a6a'; g.beginPath(); g.arc(gx - 14, ey, 7, 0, TAU); g.fill(); H.glow(g, gx - 14, ey, 18, 'rgba(255,80,120,0.6)');
        const lit = Q.tr.hit, pulse = 1 + 0.08 * Math.sin(t * 6);
        H.glow(g, tx, ty, lit ? 60 : 28, lit ? 'rgba(140,255,240,0.7)' : 'rgba(120,200,255,0.25)');
        g.save(); g.translate(tx, ty); g.scale(pulse, pulse); const cg = g.createLinearGradient(-14, -22, 14, 22); cg.addColorStop(0, '#e8ffff'); cg.addColorStop(0.5, lit ? '#6affd8' : '#6ab0e0'); cg.addColorStop(1, '#2a6aa8'); g.fillStyle = cg; g.beginPath(); g.moveTo(0, -24); g.lineTo(14, -6); g.lineTo(8, 20); g.lineTo(-8, 20); g.lineTo(-14, -6); g.closePath(); g.fill(); g.restore();
        // the laser
        const pts = Q.tr.path.map(([c, r]) => [gx + c * CELL + CELL / 2, gy + r * CELL + CELL / 2]); pts[0] = [gx - 14, ey];
        const last = pts[pts.length - 1]; if (Q.tr.path[Q.tr.path.length - 1][0] >= GC) last[0] = lit ? tx - 10 : gx + GC * CELL + 60;
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
        [[12, 'rgba(255,60,100,0.18)'], [6, 'rgba(255,90,130,0.5)'], [2.5, '#fff0f4']].forEach(([w, c]) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); });
        g.restore();
        // cursor
        const cx = gx + Q.cx * CELL, cy = gy + Q.cy * CELL; g.strokeStyle = col; g.lineWidth = 4; H.rr(g, cx + 1, cy + 1, CELL - 2, CELL - 2, 8); g.stroke();
        if (Q.flashT > 0) { g.fillStyle = `rgba(160,255,230,${Q.flashT * 0.35})`; g.fillRect(ox, oy, 640, 340); H.text(g, 'SOLVED!', ox + 320, oy + 190, 40, '#bfffe8', 'center', 'bold'); }
        g.restore();
        g.strokeStyle = '#05070c'; g.lineWidth = 4; g.strokeRect(ox, oy, 640, 340);
      });
    },
  });
})();
