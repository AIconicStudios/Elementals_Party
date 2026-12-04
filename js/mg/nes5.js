'use strict';
// ======================================================================== RETRO PACK 5 — ROAD HOPPER, SKY SHOT, NEON TRAILS (all 4-player)
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };
  const dirOf = a => Math.abs(a.x) < 0.5 && Math.abs(a.y) < 0.5 ? -1 : Math.abs(a.x) > Math.abs(a.y) ? (a.x > 0 ? 1 : 3) : (a.y > 0 ? 2 : 0);
  const DV = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  // ====================================================================== ROAD HOPPER — hop across the traffic and the river, reach a lily nook
  const CS = 48, COLS = 26, OX = (1280 - COLS * CS) / 2, OY = 72, ROWS = 13; // row 0 = goal bank, 1-5 river, 6 median, 7-11 road, 12 start
  const rowY = r => OY + r * CS + CS / 2, colX = c => OX + c * CS + CS / 2;
  const NOOKS = [2, 7, 12.5, 18, 23].map(c => Math.round(c));
  const LANES = [ // row, kind, dir, speed (px/s), item length (cells), gap (cells)
    [1, 'log', 1, 70, 4, 4], [2, 'turtle', -1, 90, 3, 4], [3, 'log', 1, 120, 3, 5], [4, 'log', -1, 60, 5, 4], [5, 'turtle', 1, 80, 2, 4],
    [7, 'truck', -1, 80, 3, 7], [8, 'car', 1, 150, 1, 5], [9, 'car', -1, 110, 1, 4], [10, 'car', 1, 190, 1, 7], [11, 'car', -1, 95, 2, 5]];
  const WRAP = COLS * CS + 12 * CS;
  MG.def({
    id: 'roadhop', name: 'Road Hopper', type: 'Race', controls: 'Stick hop', dur: 90,
    rows: [['stick', 'Hop one square (hold to keep hopping)']],
    how: 'Hop from the bottom pavement across five lanes of traffic, rest on the middle verge, then cross the river by riding the floating logs and turtles (the water itself is deadly, and the turtles sometimes dive!). Hop into one of the lily nooks at the top for +1 point — a nook with a golden firefly is worth +3. Then you start again at the bottom. Get hit or fall in and you just restart at the bottom. Traffic speeds up over time. Most points wins!',
    wins: 'Most crossings (points).',
    init(m, S) {
      S.lanes = LANES.map(([r, k, d, sp, len, gap]) => { const items = [], n = Math.ceil(WRAP / ((len + gap) * CS)); for (let q = 0; q < n; q++) items.push({ x: q * (len + gap) * CS + R.range(0, gap * CS * 0.5), len, dive: k === 'turtle' && q % 3 === 1 ? R.range(0, 6) : -1, col: R.pick(['#e84a4a', '#4a9ae8', '#f0c040', '#9a5ae8', '#4ac87a']) }); return { r, k, d, sp, items }; });
      S.p = [0, 1, 2, 3].map(i => this.fresh(i, 0)); S.fly = { n: R.int(0, 4), t: 6 }; S.fx = [];
    },
    fresh(i, pts) { const c = [9, 11, 14, 16][i]; return { x: colX(c), r: 12, hop: 0, hx: 0, hr: 0, fx: 0, fr: 0, face: 0, dead: 0, pts, rep: 0, inv: 1, bT: 0 }; },
    speedK(m) { return 1 + Math.min(0.6, m.t / 150); },
    laneAt(S, r) { return S.lanes.find(L => L.r === r); },
    itemX(L, it) { return ((it.x % WRAP) + WRAP) % WRAP + OX - 6 * CS; },
    submerged(it, t) { return it.dive >= 0 && ((t + it.dive) % 7) > 5.2; },
    // what is under x on row r at time-offset dt? returns 'safe' | 'dead' | vx (riding speed)
    under(m, S, r, x, ahead = 0) {
      const L = this.laneAt(S, r); if (!L) return r === 0 ? (NOOKS.some(c => Math.abs(colX(c) - x) < CS * 0.6) ? 'safe' : 'dead') : 'safe';
      const v = L.d * L.sp * this.speedK(m);
      for (const it of L.items) { let x0 = this.itemX(L, it) + v * ahead; x0 = ((x0 - OX + 6 * CS) % WRAP + WRAP) % WRAP + OX - 6 * CS; const x1 = x0 + it.len * CS;
        const inside = L.k === 'log' || L.k === 'turtle' ? x > x0 + 8 && x < x1 - 8 : x > x0 - 14 && x < x1 + 14;
        if (inside) { if (L.k === 'log') return v; if (L.k === 'turtle') return this.submerged(it, m.t + ahead) ? 'dead' : v; return 'dead'; } }
      return L.k === 'log' || L.k === 'turtle' ? 'dead' : 'safe';
    },
    update(m, S, dt) {
      const K = this.speedK(m);
      S.lanes.forEach(L => L.items.forEach(it => { it.x += L.d * L.sp * K * dt; }));
      S.fly.t -= dt; if (S.fly.t <= 0) { S.fly = { n: R.int(0, 4), t: R.range(5, 8) }; }
      S.fx.forEach(f => f.t += dt); S.fx = S.fx.filter(f => f.t < 0.8);
      for (let i = 0; i < 4; i++) {
        const P = S.p[i];
        if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) S.p[i] = this.fresh(i, P.pts); continue; }
        P.inv = Math.max(0, P.inv - dt); P.rep = Math.max(0, P.rep - dt);
        if (P.hop > 0) { P.hop -= dt; const k = 1 - Math.max(0, P.hop) / 0.14; P.x = P.fx + (P.hx - P.fx) * k; if (P.hop <= 0) { P.x = P.hx; P.r = P.hr; this.land(m, S, i); } continue; }
        // ride whatever we're standing on
        const u = this.under(m, S, P.r, P.x);
        if (typeof u === 'number') { P.x += u * dt; if (P.x < OX - 10 || P.x > OX + COLS * CS + 10) { this.die(m, S, i, 'splash'); continue; } }
        else if (u === 'dead' && P.inv <= 0) { this.die(m, S, i, this.laneAt(S, P.r) && (this.laneAt(S, P.r).k === 'car' || this.laneAt(S, P.r).k === 'truck') ? 'squash' : 'splash'); continue; }
        const d = dirOf(m.axis(i));
        if (d >= 0 && P.rep <= 0) {
          const [dx, dy] = DV[d], nr = P.r + dy; let nx = P.x + dx * CS;
          if (nr < 0 || nr > 12 || nx < OX + CS * 0.4 || nx > OX + COLS * CS - CS * 0.4) { P.rep = 0.12; continue; }
          if (nr === 0 && !NOOKS.some(c => Math.abs(colX(c) - nx) < CS * 0.75)) { P.rep = 0.12; continue; } // hedge
          if (!this.laneAt(S, nr) || this.laneAt(S, nr).k === 'car' || this.laneAt(S, nr).k === 'truck') nx = colX(clamp(Math.round((nx - OX - CS / 2) / CS), 0, COLS - 1)); // land on the grid
          if (nr === 0) nx = colX(NOOKS.reduce((b, c) => Math.abs(colX(c) - nx) < Math.abs(colX(b) - nx) ? c : b, NOOKS[0]));
          P.fx = P.x; P.hx = nx; P.hr = nr; P.hop = 0.14; P.rep = 0.2; P.face = d; if (!m.bot(i)) Sfx.tone(600 + (12 - nr) * 30, 0.04, 'square', 0.03);
        }
      }
    },
    land(m, S, i) {
      const P = S.p[i];
      if (P.r === 0) { const n = NOOKS.findIndex(c => Math.abs(colX(c) - P.x) < CS * 0.6); const bonus = n === S.fly.n ? 3 : 1; P.pts += bonus; Sfx.coin(); MGH.burst(P.x, rowY(0), ['#ffe680', m.players[i].color], 18, { speed: 200 }); MGH.pop(bonus > 1 ? '+3 FIREFLY!' : '+1', P.x, rowY(0) - 20, m.players[i].color, 24);
        if (bonus > 1) S.fly = { n: -1, t: 3 }; S.fx.push({ k: 'home', x: P.x, y: rowY(0), t: 0, c: m.players[i].color }); S.p[i] = this.fresh(i, P.pts); }
    },
    die(m, S, i, how) { const P = S.p[i]; P.dead = 1; S.fx.push({ k: how, x: P.x, y: rowY(P.r), t: 0 }); if (!m.bot(i)) how === 'squash' ? Sfx.thud() : Sfx.noise(0.25, 900, 0.07, 'lowpass'); },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = v.ay = 0; if (P.dead > 0 || P.hop > 0) return;
      P.bT -= dt; if (P.bT > 0) return; P.bT = R.range(0.02, 0.12);
      const safeAt = (r, x, t) => { const u = this.under(m, S, r, x, t); return u !== 'dead'; };
      const landX = (r, x) => (!this.laneAt(S, r) || this.laneAt(S, r).k === 'car' || this.laneAt(S, r).k === 'truck') ? colX(clamp(Math.round((x - OX - CS / 2) / CS), 0, COLS - 1)) : x;
      const ok = (r, x) => r >= 0 && r <= 12 && x > OX + CS * 0.4 && x < OX + COLS * CS - CS * 0.4 && safeAt(r, x, 0.16) && safeAt(r, x, 0.45) && (r !== 0 || NOOKS.some(c => Math.abs(colX(c) - x) < CS * 0.75));
      const here = safeAt(P.r, P.x, 0.3) && safeAt(P.r, P.x, 0.6) && P.x > OX + CS && P.x < OX + COLS * CS - CS;
      // aim for the nearest nook (the firefly one if close)
      const goalX = P.r <= 2 ? colX(NOOKS.reduce((b, c) => Math.abs(colX(c) - P.x) + (S.fly.n === NOOKS.indexOf(c) ? -150 : 0) < Math.abs(colX(b) - P.x) ? c : b, NOOKS[0])) : P.x;
      if (ok(P.r - 1, landX(P.r - 1, P.x)) && Math.random() < 0.9) { v.ay = -1; return; }
      const side = Math.sign(goalX - P.x);
      if (P.r <= 2 && Math.abs(goalX - P.x) > 20 && ok(P.r, P.x + side * CS)) { v.ax = side; return; }
      if (here) return;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1]]) { const nx = landX(P.r + dy, P.x + dx * CS); if (ok(P.r + dy, nx)) { v.ax = dx; v.ay = dy; return; } }
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { return `${S.p[i].pts} pts`; },
    draw(m, S, g) {
      const t = m.t;
      // banks, river, verge, road, pavement
      g.fillStyle = '#123a1a'; g.fillRect(0, 40, 1280, 680);
      g.fillStyle = '#2a6aa8'; g.fillRect(0, OY + CS, 1280, CS * 5);
      for (let k = 0; k < 50; k++) { const x = (k * 137 + t * (k % 2 ? 20 : -16)) % 1300 - 10, y = OY + CS + 8 + (k * 53) % (CS * 5 - 16); g.fillStyle = 'rgba(160,220,255,0.35)'; g.fillRect(x, y, 14, 2); }
      g.fillStyle = '#3a8a3a'; g.fillRect(0, OY, 1280, CS); g.fillStyle = '#2a6a2a'; for (let x = 0; x < 1280; x += 16) g.fillRect(x, OY + CS - 8, 10, 8);
      NOOKS.forEach((c, n) => { const x = colX(c), y = rowY(0); g.fillStyle = '#1a4a7a'; MGH.rr(g, x - 26, y - 22, 52, 44, 10); g.fill(); g.fillStyle = '#4ab84a'; g.beginPath(); g.ellipse(x, y + 6, 20, 12, 0, -1.2, Math.PI * 2 - 1.5); g.lineTo(x, y + 6); g.fill(); g.strokeStyle = '#2a8a3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x - 14, y + 10); g.moveTo(x, y + 6); g.lineTo(x + 12, y + 12); g.stroke(); g.fillStyle = '#ff9ac8'; for (let q = 0; q < 5; q++) { const a2 = q / 5 * 6.28; g.beginPath(); g.ellipse(x - 8 + Math.cos(a2) * 4, y + 2 + Math.sin(a2) * 3, 3.5, 2.2, a2, 0, 7); g.fill(); } g.fillStyle = '#ffe680'; g.beginPath(); g.arc(x - 8, y + 2, 2, 0, 7); g.fill();
        if (n === S.fly.n) { const fy = y - 6 + Math.sin(t * 6) * 4; MGH.glow(g, x, fy, 24, `rgba(255,240,120,${0.5 + 0.3 * Math.sin(t * 10)})`); g.fillStyle = '#ffe680'; g.beginPath(); g.arc(x, fy, 5, 0, 7); g.fill(); } });
      g.fillStyle = '#6a8a4a'; g.fillRect(0, OY + CS * 6, 1280, CS); g.fillStyle = '#7a9a5a'; for (let x = 0; x < 1280; x += 24) g.fillRect(x, OY + CS * 6 + 4, 12, 4);
      g.fillStyle = '#2a2a32'; g.fillRect(0, OY + CS * 7, 1280, CS * 5);
      g.fillStyle = '#e8e8a0'; for (let r = 8; r <= 11; r++) for (let x = 0; x < 1280; x += 64) g.fillRect(x + 10, OY + r * CS - 2, 32, 4);
      g.fillStyle = '#8a8a96'; g.fillRect(0, OY + CS * 12, 1280, CS); g.fillStyle = '#a0a0ac'; for (let x = 0; x < 1280; x += 48) g.fillRect(x + 1, OY + CS * 12 + 1, 46, CS - 2);
      // lane items
      S.lanes.forEach(L => L.items.forEach(it => {
        const x0 = this.itemX(L, it), w = it.len * CS, y = rowY(L.r); if (x0 > 1300 || x0 + w < -20) return;
        if (L.k === 'log') { g.fillStyle = '#7a4a1a'; MGH.rr(g, x0 + 2, y - 16, w - 4, 32, 14); g.fill(); g.fillStyle = '#9a6a2a'; g.fillRect(x0 + 10, y - 10, w - 20, 4); g.fillStyle = '#c89a5a'; g.beginPath(); g.ellipse(x0 + w - 10, y, 8, 14, 0, 0, 7); g.fill(); g.strokeStyle = '#7a4a1a'; g.lineWidth = 2; g.beginPath(); g.ellipse(x0 + w - 10, y, 4, 8, 0, 0, 7); g.stroke(); }
        else if (L.k === 'turtle') { const sub = this.submerged(it, t), warn = it.dive >= 0 && ((t + it.dive) % 7) > 4.4;
          for (let q = 0; q < it.len; q++) { const cx = x0 + q * CS + CS / 2; if (sub) { g.strokeStyle = 'rgba(200,240,255,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, y, 12, 0, 7); g.stroke(); continue; }
            g.globalAlpha = warn ? 0.55 + 0.45 * Math.sin(t * 20) : 1; g.fillStyle = '#5ab84a'; g.beginPath(); g.ellipse(cx + L.d * 16, y, 7, 6, 0, 0, 7); g.fill(); g.fillStyle = '#2a7a3a'; g.beginPath(); g.ellipse(cx, y, 18, 15, 0, 0, 7); g.fill(); g.fillStyle = '#4a9a4a'; g.beginPath(); g.ellipse(cx, y - 2, 11, 9, 0, 0, 7); g.fill(); CUTE.eye(g, cx + L.d * 18, y - 2, 2.4, L.d); g.globalAlpha = 1; } }
        else { const truck = L.k === 'truck'; g.fillStyle = 'rgba(0,0,0,0.3)'; MGH.rr(g, x0 + 4, y - 12, w - 8, 30, 6); g.fill(); g.fillStyle = truck ? '#d8d8e0' : it.col; MGH.rr(g, x0 + 4, y - 16, w - 8, 30, 8); g.fill();
          if (truck) { g.fillStyle = it.col; const cx = L.d > 0 ? x0 + w - 40 : x0 + 4; MGH.rr(g, cx, y - 16, 36, 30, 6); g.fill(); g.fillStyle = '#9ad8ff'; g.fillRect(L.d > 0 ? x0 + w - 16 : x0 + 8, y - 12, 8, 22); }
          else { g.fillStyle = '#9ad8ff'; g.fillRect(x0 + w / 2 - 12 + L.d * 6, y - 12, 10, 22); g.fillStyle = '#fff8a0'; g.fillRect(L.d > 0 ? x0 + w - 8 : x0 + 4, y - 12, 4, 6); g.fillRect(L.d > 0 ? x0 + w - 8 : x0 + 4, y + 6, 4, 6); }
          g.fillStyle = '#111'; [x0 + 12, x0 + w - 18].forEach(wx => { g.fillRect(wx, y - 19, 8, 4); g.fillRect(wx, y + 14, 8, 4); }); }
      }));
      // players
      S.p.forEach((P, i) => { if (P.dead > 0) return; if (P.inv > 0 && Math.sin(t * 30) > 0.4) return; const k = P.hop > 0 ? Math.sin((1 - P.hop / 0.14) * Math.PI) : 0, y = (P.hop > 0 ? rowY(P.r) + (rowY(P.hr) - rowY(P.r)) * (1 - P.hop / 0.14) : rowY(P.r)) + 14;
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(P.x, y, 12, 4, 0, 0, 7); g.fill();
        hero(g, m, i, P.x, y - k * 16, 13, 'determined', { look: { x: P.face === 1 ? 1 : P.face === 3 ? -1 : 0, y: P.face === 0 ? -1 : P.face === 2 ? 1 : 0 } }); });
      S.fx.forEach(f => { const a = 1 - f.t / 0.8; if (f.k === 'splash') { g.strokeStyle = `rgba(200,240,255,${a})`; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, 8 + f.t * 40, 0, 7); g.stroke(); } else if (f.k === 'squash') { MGH.text(g, '💥', f.x, f.y + 10 - f.t * 20, 30, `rgba(255,255,255,${a})`, 'center'); } else { g.strokeStyle = f.c; g.globalAlpha = a; g.lineWidth = 4; g.beginPath(); g.arc(f.x, f.y, 10 + f.t * 50, 0, 7); g.stroke(); g.globalAlpha = 1; } });
    },
  });

  // ====================================================================== SKY SHOT — four crosshairs, one sky full of puffbirds
  const GROUND = 600;
  MG.def({
    id: 'skyshot', name: 'Sky Shot', type: 'Arena', controls: 'Stick aim + A shoot', dur: 60,
    rows: [['stick', 'Move your crosshair'], ['a', 'Shoot (a short reload between shots)']],
    how: 'Puffbirds and balloons pop up from the meadow and fly away into the sky. Move your crosshair over one and press A to shoot it: puffbird +1, balloon +1, the shiny golden puffbird +3. Do NOT shoot the grumpy storm clouds (−2). Each shot needs a short reload, so aim before you fire. Most points wins!',
    wins: 'Most points.',
    init(m, S) { S.c = [0, 1, 2, 3].map(i => ({ x: 340 + i * 200, y: 380, vx: 0, vy: 0, cd: 0, pts: 0, flash: 0, bT: 0, tgt: null, aimT: 0 })); S.tg = []; S.spawn = 0.5; S.fx = []; S.id = 0; },
    update(m, S, dt) {
      S.spawn -= dt; if (S.spawn <= 0) { S.spawn = R.range(0.45, 0.85) * (m.t > 40 ? 0.8 : 1); const r = Math.random(), kind = r < 0.08 ? 'gold' : r < 0.2 ? 'storm' : r < 0.42 ? 'balloon' : 'bird';
        const x = R.range(120, 1160); S.tg.push({ id: S.id++, kind, x, y: kind === 'storm' ? R.range(140, 260) : GROUND + 10, vx: (kind === 'storm' ? R.pick([-1, 1]) * R.range(60, 110) : R.range(-160, 160)) * (kind === 'gold' ? 1.6 : 1), vy: kind === 'storm' ? 0 : kind === 'balloon' ? -R.range(70, 110) : -R.range(150, 230) * (kind === 'gold' ? 1.3 : 1), t: 0, ph: R.range(0, 6), dead: 0, who: -1 }); }
      S.tg.forEach(T => { T.t += dt; if (T.dead > 0) { T.dead -= dt; T.y += 260 * dt; return; }
        if (T.kind === 'bird' || T.kind === 'gold') { T.vx += Math.sin(T.t * 2 + T.ph) * 220 * dt; if (Math.random() < dt * 0.8) T.vx = -T.vx; if (T.x < 60 || T.x > 1220) T.vx = -Math.sign(T.x - 640) * Math.abs(T.vx); }
        if (T.kind === 'storm' && (T.x < 80 || T.x > 1200)) T.vx = -T.vx;
        T.x += T.vx * dt; T.y += T.vy * dt + (T.kind === 'balloon' ? Math.sin(T.t * 3 + T.ph) * 0.4 : 0); });
      S.fx.forEach(f => f.t += dt); S.fx = S.fx.filter(f => f.t < 0.7);
      for (let i = 0; i < 4; i++) { const C = S.c[i], a = m.axis(i); C.cd = Math.max(0, C.cd - dt); C.flash = Math.max(0, C.flash - dt);
        C.vx += (a.x * 720 - C.vx) * Math.min(1, dt * 12); C.vy += (a.y * 720 - C.vy) * Math.min(1, dt * 12); C.x = clamp(C.x + C.vx * dt, 20, 1260); C.y = clamp(C.y + C.vy * dt, 60, 700);
        if (m.pressed(i, 'a') && C.cd <= 0) { C.cd = 0.38; C.flash = 0.1; if (!m.bot(i)) Sfx.tone(140, 0.06, 'square', 0.05, 60);
          const T = S.tg.filter(q => q.dead <= 0 && q.who < 0 && Math.hypot(q.x - C.x, q.y - C.y) < (q.kind === 'storm' ? 40 : 28)).sort((p, q) => Math.hypot(p.x - C.x, p.y - C.y) - Math.hypot(q.x - C.x, q.y - C.y))[0];
          S.fx.push({ k: 'shot', x: C.x, y: C.y, t: 0, c: m.players[i].color });
          if (T) { const v = T.kind === 'gold' ? 3 : T.kind === 'storm' ? -2 : 1; C.pts = Math.max(0, C.pts + v); T.dead = 0.8; T.who = i; T.vx = 0; T.vy = 0;
            if (v > 0) { Sfx.pop(); MGH.burst(T.x, T.y, T.kind === 'gold' ? ['#ffe680', '#fff'] : T.kind === 'balloon' ? [T.ph > 3 ? '#ff6a8a' : '#6ac8ff', '#fff'] : ['#fff', '#ffd0e0'], 14, { speed: 200 }); MGH.pop(`+${v}`, T.x, T.y - 30, m.players[i].color, 24); }
            else { Sfx.bad(); MGH.burst(T.x, T.y, ['#8a8aa8', '#fff7a0'], 14, { speed: 200 }); MGH.pop('−2 storm!', T.x, T.y - 30, '#ff8a8a', 22); } } }
      }
      // shot ones tumble for a moment, then go; the rest leave off the top (storms drift off after a while)
      S.tg = S.tg.filter(T => T.who >= 0 ? T.dead > 0 : T.y > -40 && !(T.kind === 'storm' && T.t > 9));
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], C = S.c[i]; v.ax = v.ay = 0; v.a = false;
      C.bT -= dt; if (C.bT <= 0 || !C.tgt || !S.tg.includes(C.tgt) || C.tgt.dead > 0) { C.bT = R.range(0.6, 1.2); C.aimT = R.range(0.1, 0.35);
        C.tgt = S.tg.filter(T => T.dead <= 0 && T.who < 0 && T.kind !== 'storm' && T.y > 70 && T.y < GROUND + 5).sort((p, q) => (Math.hypot(p.x - C.x, p.y - C.y) - (p.kind === 'gold' ? 200 : 0)) - (Math.hypot(q.x - C.x, q.y - C.y) - (q.kind === 'gold' ? 200 : 0)))[0] || null; }
      const T = C.tgt; if (!T) return;
      const lx = T.x + T.vx * 0.12 + Math.sin(m.t * 3 + i) * 10, ly = T.y + T.vy * 0.12 + Math.cos(m.t * 2.5 + i) * 10, dx = lx - C.x, dy = ly - C.y, d = Math.hypot(dx, dy);
      v.ax = clamp(dx / 60, -1, 1); v.ay = clamp(dy / 60, -1, 1);
      if (d < 22) { C.aimT -= dt; if (C.aimT <= 0 && C.cd <= 0) v.a = !m.prev[i].a; }
    },
    score(m, S) { return S.c.map(C => C.pts); },
    hud(m, S, i) { return `${S.c[i].pts} pts`; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = MGH.grad(g, 40, GROUND, ['#5ab0f0', '#bfe6ff']); g.fillRect(0, 40, 1280, GROUND);
      MGH.cloud(g, (t * 12) % 1500 - 200, 130, 1.1); MGH.cloud(g, (t * 8 + 700) % 1500 - 200, 220, 0.8);
      g.fillStyle = '#7ab85a'; g.beginPath(); g.moveTo(0, GROUND - 40); for (let x = 0; x <= 1280; x += 80) g.lineTo(x, GROUND - 60 - Math.abs(Math.sin(x * 0.01)) * 60); g.lineTo(1280, 720); g.lineTo(0, 720); g.fill();
      // targets (behind the front grass)
      S.tg.forEach(T => { g.save(); g.translate(T.x, T.y); if (T.dead > 0 && T.kind !== 'balloon') g.rotate(T.t * 12);
        if (T.kind === 'balloon') { if (T.dead > 0) { g.restore(); return; } const col = T.ph > 3 ? '#ff6a8a' : '#6ac8ff'; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 22); g.quadraticCurveTo(6, 36, 0, 50); g.stroke(); const gr = g.createRadialGradient(-6, -8, 2, 0, 0, 24); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, col); gr.addColorStop(1, Char.shade ? Char.shade(col, -0.3) : col); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 18, 22, 0, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(-4, 22); g.lineTo(4, 22); g.lineTo(0, 27); g.fill(); }
        else if (T.kind === 'storm') { const a = T.dead > 0 ? T.dead / 0.8 : 1; g.globalAlpha = a; g.fillStyle = '#5a5a78'; g.beginPath(); g.arc(-16, 4, 18, 0, 7); g.arc(4, -6, 22, 0, 7); g.arc(22, 6, 16, 0, 7); g.fill(); g.strokeStyle = '#2a2a3a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-8, -6); g.lineTo(-1, -2); g.moveTo(14, -6); g.lineTo(7, -2); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-3, 2, 3, 0, 7); g.arc(9, 2, 3, 0, 7); g.fill(); if (Math.sin(t * 7 + T.ph) > 0.5) { g.strokeStyle = '#fff7a0'; g.lineWidth = 3; g.beginPath(); g.moveTo(2, 20); g.lineTo(-4, 32); g.lineTo(4, 32); g.lineTo(-2, 46); g.stroke(); } g.globalAlpha = 1; }
        else { const gold = T.kind === 'gold', f = Math.sin(t * 18 + T.ph); g.scale(T.vx < 0 ? -1 : 1, 1); if (gold) MGH.glow(g, 0, 0, 34, 'rgba(255,230,120,0.45)');
          g.fillStyle = gold ? '#f0c030' : '#f4f0ff'; g.beginPath(); g.ellipse(-6, -4 - f * 10, 12, 6 + f * 4, -0.6 - f * 0.5, 0, 7); g.fill();
          const bg = g.createRadialGradient(-4, -6, 2, 0, 0, 18); bg.addColorStop(0, gold ? '#fff4b0' : '#ffffff'); bg.addColorStop(1, gold ? '#e0a020' : '#ffb0c8'); g.fillStyle = bg; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill();
          g.fillStyle = '#ffa030'; g.beginPath(); g.moveTo(14, -2); g.lineTo(22, 1); g.lineTo(14, 4); g.fill();
          if (T.dead > 0) { g.strokeStyle = '#333'; g.lineWidth = 2; [[6, -4]].forEach(([ex, ey]) => { g.beginPath(); g.moveTo(ex - 3, ey - 3); g.lineTo(ex + 3, ey + 3); g.moveTo(ex + 3, ey - 3); g.lineTo(ex - 3, ey + 3); g.stroke(); }); }
          else CUTE.eye(g, 6, -4, 4, 1);
          CUTE.blush(g, 3, 5, 3); g.fillStyle = gold ? '#f0c030' : '#f4f0ff'; g.beginPath(); g.ellipse(-4, 2 + f * 6, 10, 5, 0.6 + f * 0.4, 0, 7); g.fill(); }
        g.restore(); });
      // front grass and bushes
      g.fillStyle = '#4a9a3a'; g.fillRect(0, GROUND, 1280, 120); for (let x = 0; x < 1280; x += 10) { g.fillStyle = x % 20 ? '#5aaa4a' : '#3a8a2a'; g.beginPath(); g.moveTo(x, GROUND + 4); g.lineTo(x + 5, GROUND - 14 - (x * 7) % 12); g.lineTo(x + 10, GROUND + 4); g.fill(); }
      [[160, 0.9], [520, 1.2], [880, 1], [1170, 0.8]].forEach(([x, s]) => { g.fillStyle = '#2e7a2e'; g.beginPath(); g.arc(x - 30 * s, GROUND + 10, 34 * s, 0, 7); g.arc(x, GROUND - 6, 42 * s, 0, 7); g.arc(x + 34 * s, GROUND + 10, 32 * s, 0, 7); g.fill(); });
      S.fx.forEach(f => { const a = 1 - f.t / 0.7; g.strokeStyle = f.c; g.globalAlpha = a; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, 6 + f.t * 40, 0, 7); g.stroke(); g.globalAlpha = 1; });
      // crosshairs
      S.c.forEach((C, i) => { const col = m.players[i].color, r = 20 + (C.flash > 0 ? 6 : 0); g.strokeStyle = '#000'; g.lineWidth = 6; g.beginPath(); g.arc(C.x, C.y, r, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(C.x, C.y, r, 0, 7); g.stroke();
        for (const [dx, dy] of DV) { g.strokeStyle = '#000'; g.lineWidth = 5; g.beginPath(); g.moveTo(C.x + dx * (r - 8), C.y + dy * (r - 8)); g.lineTo(C.x + dx * (r + 8), C.y + dy * (r + 8)); g.stroke(); g.strokeStyle = col; g.lineWidth = 2.5; g.stroke(); }
        if (C.cd > 0) { g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.beginPath(); g.arc(C.x, C.y, r + 10, -Math.PI / 2, -Math.PI / 2 + (1 - C.cd / 0.38) * Math.PI * 2); g.stroke(); }
        MGH.text(g, m.players[i].name, C.x, C.y + r + 22, 14, col, 'center', 'bold'); });
      S.c.forEach((C, i) => MGH.text(g, `${m.players[i].name}: ${C.pts}`, 170 + i * 310, 690, 24, m.players[i].color, 'center', 'bold'));
    },
  });

  // ====================================================================== NEON TRAILS — light trails in a dark arena
  const NC2 = 12, NW = 100, NH = 50, NX = (1280 - NW * NC2) / 2, NY = 64;
  const NSTART = [[12, 10, 1], [NW - 13, NH - 11, 3], [NW - 13, 10, 2], [12, NH - 11, 0]];
  MG.def({
    id: 'neontrail', name: 'Neon Trails', type: 'Arena', controls: 'Stick turn + hold B boost', dur: 120,
    rows: [['stick', 'Turn (up / down / left / right)'], ['b', 'HOLD to boost (the meter refills)']],
    how: 'Each rider leaves a glowing wall behind them. Turn with the stick and do not crash into any wall — yours, a rival\'s or the arena edge. Every time a rival crashes while you are still riding you get +1, and the last rider standing gets +2 more. Hold B for a short speed boost to cut rivals off. The longer a round lasts, the faster everyone rides. Then a new round starts. Most points wins!',
    wins: 'Most points.',
    init(m, S) { S.pts = [0, 0, 0, 0]; S.round = 0; this.newRound(m, S); },
    newRound(m, S) { S.grid = new Uint8Array(NW * NH); S.ph = 'ready'; S.pt = 0; S.boom = [];
      const order = R.shuffle([0, 1, 2, 3]);
      S.p = [0, 1, 2, 3].map(i => { const [x, y, d] = NSTART[order[i]]; return { x, y, d, want: d, alive: true, acc: 0, boost: 1, trail: [[x, y]], bT: 0 }; });
      S.p.forEach((P, i) => { S.grid[P.y * NW + P.x] = i + 1; }); },
    update(m, S, dt) {
      S.pt += dt; S.boom.forEach(b => b.t += dt); S.boom = S.boom.filter(b => b.t < 1);
      if (S.ph === 'ready') { if (S.pt > 1.6) { S.ph = 'go'; S.pt = 0; } return; }
      if (S.ph === 'end') { if (S.pt > 2.2) { S.round++; this.newRound(m, S); } return; }
      S.spd = 1 + Math.max(0, S.pt - 8) * 0.09; // long rounds speed up until someone slips
      for (let i = 0; i < 4; i++) { const P = S.p[i]; if (!P.alive) continue; const d = dirOf(m.axis(i)); if (d >= 0 && d !== (P.d + 2) % 4) P.want = d;
        const boosting = m.held(i, 'b') && P.boost > 0.02; P.boost = clamp(P.boost + (boosting ? -0.9 : 0.25) * dt, 0, 1);
        P.acc += dt * (boosting ? 24 : 14) * S.spd; }
      // step riders one cell at a time, all together, so head-on crashes are fair
      for (let guard = 0; guard < 6; guard++) {
        const mv = S.p.map((P, i) => P.alive && P.acc >= 1 ? i : -1).filter(i => i >= 0); if (!mv.length) break;
        const next = {}; mv.forEach(i => { const P = S.p[i]; P.acc -= 1; if (P.want !== (P.d + 2) % 4) P.d = P.want; const [dx, dy] = DV[P.d]; next[i] = [P.x + dx, P.y + dy]; });
        const crash = new Set();
        mv.forEach(i => { const [x, y] = next[i]; if (x < 0 || y < 0 || x >= NW || y >= NH || S.grid[y * NW + x]) crash.add(i); mv.forEach(j => { if (j !== i && next[j][0] === x && next[j][1] === y) crash.add(i); }); });
        mv.forEach(i => { const P = S.p[i]; if (crash.has(i)) return; [P.x, P.y] = next[i]; S.grid[P.y * NW + P.x] = i + 1; P.trail.push([P.x, P.y]); });
        crash.forEach(i => this.crash(m, S, i));
      }
      const alive = S.p.filter(P => P.alive);
      if (alive.length <= 1 && S.ph === 'go') { S.ph = 'end'; S.pt = 0; const w = S.p.findIndex(P => P.alive); S.winner = w; if (w >= 0) { S.pts[w] += 2; Sfx.win(); MGH.pop(`${m.players[w].name} rides last! +2`, 640, 300, m.players[w].color, 30); } }
    },
    crash(m, S, i) { const P = S.p[i]; P.alive = false; P.deadT = m.t; S.boom.push({ x: NX + P.x * NC2, y: NY + P.y * NC2, t: 0, c: m.players[i].color }); Sfx.boom ? Sfx.boom() : Sfx.thud(); MG.shakeAmt = 5;
      MGH.burst(NX + P.x * NC2, NY + P.y * NC2, [m.players[i].color, '#fff'], 22, { speed: 300 });
      S.p.forEach((Q, j) => { if (j !== i && Q.alive) S.pts[j] += 1; });
      // the wreck's trail fades out of the way
      for (let k = 0; k < S.grid.length; k++) if (S.grid[k] === i + 1) S.grid[k] = 0; P.fade = 1; },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = v.ay = 0; v.b = false; if (!P.alive || S.ph !== 'go') return;
      const free = (x, y) => x >= 0 && y >= 0 && x < NW && y < NH && !S.grid[y * NW + x];
      const room = (sx, sy) => { if (!free(sx, sy)) return 0; const seen = new Set([sy * NW + sx]), q = [[sx, sy]]; let n = 0; while (q.length && n < 500) { const [x, y] = q.shift(); n++; for (const [dx, dy] of DV) { const nx = x + dx, ny = y + dy, k = ny * NW + nx; if (free(nx, ny) && !seen.has(k)) { seen.add(k); q.push([nx, ny]); } } } return n; };
      const run = (d) => { const [dx, dy] = DV[d]; let n = 0; while (n < 30 && free(P.x + dx * (n + 1), P.y + dy * (n + 1))) n++; return n; };
      P.bT -= dt; const [fx, fy] = DV[P.d];
      const danger = run(P.d) < 4;
      if (P.bT > 0 && !danger) return; P.bT = R.range(0.25, 0.7);
      let best = P.d, bs = -1;
      for (const d of [P.d, (P.d + 1) % 4, (P.d + 3) % 4]) { const [dx, dy] = DV[d], sc = room(P.x + dx, P.y + dy) * 10 + run(d) + (d === P.d ? 3 : 0) + Math.random() * 4; if (sc > bs) { bs = sc; best = d; } }
      const [bx, by] = DV[best]; v.ax = bx; v.ay = by;
      if (run(best) > 12 && Math.random() < 0.15) v.b = true;
    },
    score(m, S) { return S.pts.slice(); },
    hud(m, S, i) { return `${S.pts[i]} pts`; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = '#05060f'; g.fillRect(0, 40, 1280, 680);
      g.strokeStyle = 'rgba(80,120,255,0.12)'; g.lineWidth = 1; for (let x = 0; x <= NW; x += 5) { g.beginPath(); g.moveTo(NX + x * NC2, NY); g.lineTo(NX + x * NC2, NY + NH * NC2); g.stroke(); } for (let y = 0; y <= NH; y += 5) { g.beginPath(); g.moveTo(NX, NY + y * NC2); g.lineTo(NX + NW * NC2, NY + y * NC2); g.stroke(); }
      g.strokeStyle = '#7ab0ff'; g.lineWidth = 3; g.shadowColor = '#7ab0ff'; g.shadowBlur = 12; g.strokeRect(NX - 2, NY - 2, NW * NC2 + 4, NH * NC2 + 4); g.shadowBlur = 0;
      S.p.forEach((P, i) => { const col = m.players[i].color;  const a = P.alive ? 1 : Math.max(0, 1 - (m.t - P.deadT) * 1.5); if (a <= 0) return;
        g.globalAlpha = a; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = col; g.shadowBlur = 14; g.lineWidth = 6;
        g.beginPath(); P.trail.forEach(([x, y], k) => { const px = NX + x * NC2 + NC2 / 2, py = NY + y * NC2 + NC2 / 2; k ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
        g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1;
        if (P.alive) { const px = NX + P.x * NC2 + NC2 / 2, py = NY + P.y * NC2 + NC2 / 2; MGH.glow(g, px, py, 26, col); g.save(); g.translate(px, py); g.rotate([-Math.PI / 2, 0, Math.PI / 2, Math.PI][P.d]); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(12, 0); g.lineTo(-8, -8); g.lineTo(-4, 0); g.lineTo(-8, 8); g.closePath(); g.fill(); g.restore();
          if (S.ph === 'ready') { hero(g, m, i, px, py - 14, 13, 'determined', { look: { x: DV[P.d][0], y: DV[P.d][1] } }); MGH.text(g, m.players[i].name, px, py + 26, 14, col, 'center', 'bold'); }
          g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(px - 14, py + 12, 28, 4); g.fillStyle = col; g.fillRect(px - 14, py + 12, 28 * P.boost, 4); } });
      S.boom.forEach(b => { const a = 1 - b.t; g.strokeStyle = b.c; g.globalAlpha = a; g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y, 10 + b.t * 70, 0, 7); g.stroke(); g.globalAlpha = 1; });
      S.pts.forEach((p, i) => MGH.text(g, `${m.players[i].name}: ${p}`, 170 + i * 310, 700, 22, m.players[i].color, 'center', 'bold'));
      if (S.ph === 'ready') MGH.label(g, `Round ${S.round + 1} — get ready!`, 640, 360, 34, '#fff');
      if (S.ph === 'end') MGH.label(g, S.winner >= 0 ? `${m.players[S.winner].name} wins the round!` : 'Everyone crashed!', 640, 360, 34, S.winner >= 0 ? m.players[S.winner].color : '#fff');
    },
  });
})();
