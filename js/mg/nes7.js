'use strict';
// ======================================================================== RETRO PACK 7 — HIGHWAY RUSH, ALLEY BRAWL, RING BOUNCE, CIRCUS RING, MUD MOTO
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };
  const pulse = (m, i, k) => !m.prev[i][k];
  const nearestBy = (arr, f) => arr.reduce((b, o) => (b === null || f(o) < f(b) ? o : b), null);
  const ORD = ['1st', '2nd', '3rd', '4th'];

  // ====================================================================== RING BOUNCE — a rubber ball, rings to light, an exit to reach (split screen)
  const RT = 40, RCOLS = 163;
  const RLVL = (() => {
    const g = Array.from({ length: 8 }, (_, r) => Array.from({ length: RCOLS }, (_, c) => (r === 7 || c === 0 || c === RCOLS - 1 ? '#' : '.')));
    const put = (c, r, ch) => { g[r][c] = ch; };
    put(2, 6, 'C'); put(5, 5, 'O'); put(8, 6, '^'); put(12, 5, '#'); put(12, 6, '#'); put(13, 5, '#'); put(13, 6, '#'); put(16, 3, 'O');
    put(19, 6, 'S'); put(21, 1, 'O'); put(24, 6, 'C'); put(26, 6, 'B');
    for (let c = 28; c <= 35; c++) { put(c, 5, '~'); put(c, 6, '~'); } put(31, 4, 'O');
    put(37, 6, 'b'); for (let c = 40; c <= 49; c++) for (let r = 0; r <= 5; r++) put(c, r, '#'); put(45, 5, '#'); put(45, 6, '.'); g[5][45] = '#';
    put(44, 6, '.'); // the tunnel: only the bottom row is open
    g.ringTunnel = [46, 6];
    put(51, 6, 'C'); put(54, 6, '^'); put(55, 6, '^'); put(58, 3, 'O');
    put(61, 5, '#'); put(61, 6, '#'); for (let c = 62; c <= 65; c++) for (let r = 4; r <= 6; r++) put(c, r, '#'); put(64, 2, 'O');
    put(69, 6, 'S'); put(71, 1, 'O'); put(73, 6, '^'); put(74, 6, '^'); put(77, 6, 'C'); put(82, 5, 'O');
    put(85, 6, 'B'); for (let c = 87; c <= 91; c++) { put(c, 5, '~'); put(c, 6, '~'); } put(89, 4, 'O'); put(93, 6, 'b');
    put(97, 6, 'C'); put(100, 6, '^'); put(103, 6, '#'); put(104, 6, '#'); for (let c = 105; c <= 106; c++) { put(c, 5, '#'); put(c, 6, '#'); } for (let c = 107; c <= 108; c++) for (let r = 4; r <= 6; r++) put(c, r, '#'); put(108, 2, 'O');
    put(111, 5, 'O'); put(115, 6, '^'); put(116, 6, '^'); put(118, 6, 'C'); put(119, 6, 'S'); put(121, 1, 'O');
    for (let c = 125; c <= 131; c++) for (let r = 0; r <= 5; r++) put(c, r, '#');
    put(133, 6, 'C'); put(135, 6, 'B'); for (let c = 137; c <= 143; c++) { put(c, 5, '~'); put(c, 6, '~'); } put(140, 4, 'O'); put(145, 6, 'b'); put(146, 6, 'b');
    put(150, 5, 'O'); put(152, 6, '#'); put(153, 6, '#'); put(154, 3, 'O'); put(157, 6, 'C'); put(160, 5, 'E'); put(160, 6, 'E');
    return g;
  })();
  const RRINGS = []; RLVL.forEach((row, r) => row.forEach((ch, c) => { if (ch === 'O') RRINGS.push({ c, r, x: c * RT + RT / 2, y: (r + 1) * RT }); }));
  RRINGS.push({ c: 46, r: 5, x: 46 * RT + RT / 2, y: 6 * RT + 6, tunnel: true }, { c: 128, r: 5, x: 128 * RT + RT / 2, y: 6 * RT + 6, tunnel: true }); RRINGS.sort((a, b) => a.x - b.x);
  const rTile = (c, r) => (r < 0 ? (c >= 0 && c < RCOLS && RLVL[0][c] === '#' ? '#' : '.') : r > 7 || c < 0 || c >= RCOLS ? '#' : RLVL[r][c]);
  const solid = ch => ch === '#';
  MG.def({
    id: 'ringbounce', name: 'Ring Bounce', type: 'Race', controls: 'Roll + A bounce', dur: 0,
    rows: [['stick', 'Roll left / right'], ['a', 'Bounce up (from the ground)']],
    how: 'Roll your rubber ball through your own copy of the level. Pass through every hoop to light it up — when all are lit, the exit at the end opens. Spikes pop you back to the last flag. Springs launch you high. A pump (⬆) blows you up BIG: big balls float to the top of water. A pin (📌) shrinks you back small so you can squeeze through low tunnels. First ball out of the exit wins!',
    wins: 'First through the exit.',
    init(m, S) { S.p = [0, 1, 2, 3].map(() => ({ x: 2 * RT + 20, y: 6 * RT, vx: 0, vy: 0, big: false, lit: RRINGS.map(() => false), cp: 2 * RT + 20, pop: 0, fin: 0, ground: false, stuckT: 0, lastX: 0, dir: 1 })); S.nfin = 0; },
    radius(P) { return P.big ? 24 : 14; },
    update(m, S, dt) {
      if (m.t > 150 || S.nfin >= 4 || (S.nfin && (S.after = (S.after || 0) + dt) > 15)) { m.finish(this.score(m, S)); return; }
      S.p.forEach((P, i) => { if (P.fin) return; const a = m.axis(i), r = this.radius(P);
        if (P.pop > 0) { P.pop -= dt; if (P.pop <= 0) { P.x = P.cp; P.y = 6 * RT; P.vx = P.vy = 0; P.big = false; } return; }
        const cIn = Math.floor(P.x / RT), rIn = Math.floor(P.y / RT), inWater = rTile(cIn, rIn) === '~';
        const ax = Math.abs(a.x) > 0.2 ? a.x : 0, max = P.big ? 260 : 330;
        P.vx += ax * (P.ground ? 1500 : 800) * dt; if (!ax && P.ground) P.vx *= Math.exp(-4 * dt); P.vx = clamp(P.vx, -max, max);
        if (inWater) { if (P.big) P.vy += (-1700) * dt; else P.vy += 500 * dt; P.vy *= Math.exp(-3 * dt); P.vx *= Math.exp(-1.5 * dt); }
        else P.vy += 1400 * dt;
        if (m.pressed(i, 'a') && (P.ground || inWater)) { P.vy = inWater ? -380 : P.big ? -560 : -620; if (!m.bot(i)) Sfx.tone(440, 0.06, 'sine', 0.04, 700); }
        // move + collide with solid tiles (axis by axis)
        const collide = axis => { const c0 = Math.floor((P.x - r) / RT), c1 = Math.floor((P.x + r) / RT), r0 = Math.floor((P.y - r) / RT), r1 = Math.floor((P.y + r) / RT);
          for (let c = c0; c <= c1; c++) for (let rr = r0; rr <= r1; rr++) { if (!solid(rTile(c, rr))) continue; const L = c * RT, T = rr * RT;
            const nx = clamp(P.x, L, L + RT), ny = clamp(P.y, T, T + RT), dx = P.x - nx, dy = P.y - ny, d = Math.hypot(dx, dy); if (d >= r || d === 0 && axis === 'none') continue;
            if (axis === 'x') { P.x = P.vx > 0 ? L - r - 0.01 : L + RT + r + 0.01; if (Math.abs(ny - P.y) < r * 0.6) P.vx = 0; else { P.y += (P.y < T ? -1 : 1) * 0.5; } return true; }
            else { if (P.vy > 0) { P.y = T - r - 0.01; P.ground = true; P.vy = P.vy > 300 ? -P.vy * 0.32 : 0; } else { P.y = T + RT + r + 0.01; P.vy = Math.abs(P.vy) * 0.2; } return true; } } return false; };
        P.x += P.vx * dt; collide('x'); P.ground = false; P.y += P.vy * dt; collide('y');
        if (!P.ground) { const below = rTile(Math.floor(P.x / RT), Math.floor((P.y + r + 2) / RT)); if (solid(below) && Math.abs(P.vy) < 40) P.ground = true; }
        // tiles touched
        const cc = Math.floor(P.x / RT), rc = Math.floor(P.y / RT), here = rTile(cc, rc), foot = rTile(cc, Math.floor((P.y + r - 2) / RT));
        if (here === '^' || foot === '^') { P.pop = 1; MGH.burst((i % 2) * 640 + 320, 60 + Math.floor(i / 2) * 340 + 160, ['#fff', '#ff6a6a'], 12, { speed: 200 }); if (!m.bot(i)) Sfx.bad(); return; }
        if (foot === 'S' && P.vy >= 0) { P.vy = -900; if (!m.bot(i)) Sfx.tone(300, 0.12, 'sine', 0.05, 900); }
        if (here === 'B' || foot === 'B') { if (!P.big) { P.big = true; P.y -= 10; if (!m.bot(i)) Sfx.tone(300, 0.15, 'triangle', 0.05, 500); } }
        if (here === 'b' || foot === 'b') { if (P.big) { P.big = false; if (!m.bot(i)) Sfx.tone(700, 0.12, 'triangle', 0.05, 300); } }
        if (here === 'C' || foot === 'C') P.cp = cc * RT + 20;
        RRINGS.forEach((Rg, k) => { if (!P.lit[k] && Math.abs(P.x - Rg.x) < 16 && Math.abs(P.y - Rg.y) < 30) { P.lit[k] = true; if (!m.bot(i)) Sfx.star(); else Sfx.tone(900, 0.04, 'sine', 0.02); } });
        if ((here === 'E' || foot === 'E') && P.lit.every(Boolean)) { P.fin = ++S.nfin; Sfx.star(); MGH.pop(`${ORD[P.fin - 1]}!`, (i % 2) * 640 + 320, 60 + Math.floor(i / 2) * 340 + 120, m.players[i].color, 30); }
        if (P.y > 8 * RT + 60) { P.pop = 0.5; } });
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = 0; v.a = false; if (P.fin || P.pop > 0) return;
      const k = P.lit.findIndex(l => !l), T = k >= 0 ? RRINGS[k] : { x: 160 * RT + 20, y: 6 * RT };
      const r = this.radius(P);
      let gx = T.x; if (k >= 0 && T.y < 150 && !(P.vy < -200)) { for (let c = T.c; c > T.c - 5; c--) if (rTile(c, 6) === 'S') { gx = c * RT + 20; break; } }
      let dir = gx < P.x - 14 ? -1 : 1; v.ax = Math.abs(gx - P.x) < 14 ? 0 : dir * (0.85 + i * 0.05);
      // hold back to stop under a ring that needs a jump
      if (k >= 0 && gx === T.x && T.y < P.y - 40 && Math.abs(T.x - P.x) < 90) { if (Math.abs(T.x - P.x) < 46 && P.ground) v.a = pulse(m, i, 'a'); if (Math.abs(T.x - P.x) < 30) v.ax = Math.sign(T.x - P.x) * 0.4; }
      const ahead = (dx) => { const c = Math.floor((P.x + dir * dx) / RT), rr = Math.floor((P.y + r - 4) / RT); return [rTile(c, rr), rTile(c, rr - 1)]; };
      const [f1] = ahead(r + 30), [f2] = ahead(r + 70);
      if (P.ground && (solid(f1) || f1 === '^' || f2 === '^')) v.a = pulse(m, i, 'a');
      if (rTile(Math.floor(P.x / RT), Math.floor(P.y / RT)) === '~') { v.a = P.big ? false : pulse(m, i, 'a'); }
      if (Math.abs(P.x - P.lastX) < 2) P.stuckT += dt; else P.stuckT = 0; P.lastX = P.x;
      if (P.stuckT > 0.8 && P.ground) v.a = pulse(m, i, 'a'); if (P.stuckT > 2.5) { v.ax = -dir; if (P.stuckT > 3.2) P.stuckT = 0; }
    },
    score(m, S) { return S.p.map(P => (P.fin ? 1000 - P.fin * 100 : P.lit.filter(Boolean).length * 30 + P.x / 100)); },
    hud(m, S, i) { const P = S.p[i]; return P.fin ? `🏁 ${ORD[P.fin - 1]}` : `⭕ ${P.lit.filter(Boolean).length}/${RRINGS.length}`; },
    draw(m, S, g) {
      const t = m.t;
      S.p.forEach((P, i) => { const ox = (i % 2) * 640, oy = 40 + Math.floor(i / 2) * 340, cam = clamp(P.x - 260, 0, RCOLS * RT - 640), Y = oy + 10;
        g.save(); g.beginPath(); g.rect(ox, oy, 640, 340); g.clip();
        g.fillStyle = MGH.grad(g, oy, oy + 340, ['#7ad0ff', '#c8f0ff']); g.fillRect(ox, oy, 640, 340);
        for (let k = 0; k < 6; k++) { const cx = ox + ((k * 260 - cam * 0.3) % 1600 + 1600) % 1600 - 200; g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(cx, Y + 40 + (k % 3) * 30, 22, 0, 7); g.arc(cx + 24, Y + 34 + (k % 3) * 30, 28, 0, 7); g.arc(cx + 50, Y + 40 + (k % 3) * 30, 20, 0, 7); g.fill(); }
        const c0 = Math.floor(cam / RT), all = P.lit.every(Boolean);
        for (let c = c0; c < c0 + 18; c++) for (let r = 0; r < 8; r++) { const ch = rTile(c, r), x = ox + c * RT - cam, y = Y + r * RT;
          if (ch === '#') { g.fillStyle = r === 7 || rTile(c, r - 1) === '#' ? '#c8642a' : '#4ab04a'; g.fillRect(x, y, RT, RT); g.fillStyle = '#a04a1a'; g.fillRect(x, y + (rTile(c, r - 1) === '#' || r === 7 && rTile(c, 6) === '#' ? 0 : 10), RT, 2); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.strokeRect(x, y, RT, RT); if (rTile(c, r - 1) !== '#') { g.fillStyle = '#5ad05a'; g.fillRect(x, y, RT, 10); } }
          else if (ch === '~') { g.fillStyle = 'rgba(40,110,230,0.6)'; g.fillRect(x, y + (rTile(c, r - 1) === '~' ? 0 : 6 + Math.sin(t * 3 + c) * 2), RT, RT); }
          else if (ch === '^') { g.fillStyle = '#c8c8d8'; for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(x + q * 13 + 1, y + RT); g.lineTo(x + q * 13 + 7, y + RT - 26); g.lineTo(x + q * 13 + 13, y + RT); g.closePath(); g.fill(); } }
          else if (ch === 'S') { g.fillStyle = '#ff5a5a'; g.fillRect(x + 4, y + RT - 10, RT - 8, 10); g.strokeStyle = '#888'; g.lineWidth = 3; g.beginPath(); for (let q = 0; q < 4; q++) { g.moveTo(x + 8, y + RT - 12 - q * 5); g.lineTo(x + RT - 8, y + RT - 14 - q * 5); } g.stroke(); g.fillStyle = '#ffd84a'; g.fillRect(x + 2, y + RT - 34, RT - 4, 8); }
          else if (ch === 'B' || ch === 'b') { g.fillStyle = ch === 'B' ? '#7a5ae8' : '#e85a9a'; g.fillRect(x + 10, y + 6, 20, 34); MGH.text(g, ch === 'B' ? '⬆' : '📌', x + 20, y + 28, 16, '#fff', 'center', 'bold'); }
          else if (ch === 'C') { g.fillStyle = '#6a4a2a'; g.fillRect(x + 18, y - 10, 4, 50); g.fillStyle = P.cp === c * RT + 20 ? '#ffe04a' : '#e8e8e8'; g.beginPath(); g.moveTo(x + 22, y - 10); g.lineTo(x + 40, y - 2); g.lineTo(x + 22, y + 6); g.fill(); }
          else if (ch === 'E' && r === 5) { g.fillStyle = all ? '#ffe04a' : '#5a5a6a'; g.fillRect(x + 2, y, RT - 4, RT * 2); g.fillStyle = all ? '#1a1a1a' : '#3a3a4a'; g.fillRect(x + 8, y + 8, RT - 16, RT * 2 - 8); if (!all) MGH.text(g, '🔒', x + 20, y + 46, 16, '#fff', 'center', 'bold'); } }
        RRINGS.forEach((Rg, k) => { const x = ox + Rg.x - cam, y = Y + Rg.y; if (x < ox - 40 || x > ox + 680) return; g.strokeStyle = P.lit[k] ? '#ffe04a' : '#d84a4a'; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, 9, Rg.tunnel ? 18 : 30, 0, 0, 7); g.stroke(); if (P.lit[k]) MGH.glow(g, x, y, 24, 'rgba(255,230,80,0.35)'); });
        if (P.pop <= 0 && !P.fin) { const rr = this.radius(P), x = ox + P.x - cam, y = Y + P.y, col = m.players[i].color; const bg = g.createRadialGradient(x - rr * 0.4, y - rr * 0.4, 2, x, y, rr); bg.addColorStop(0, '#fff'); bg.addColorStop(0.3, col); bg.addColorStop(1, Char.shade(col, -0.4)); g.fillStyle = bg; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 2; g.stroke();
          g.save(); g.beginPath(); g.arc(x, y, rr - 2, 0, 7); g.clip(); hero(g, m, i, x, y + rr * 0.9, rr * 0.55, 'excited', { headOnly: true }); g.restore(); }
        else if (P.pop > 0) MGH.text(g, 'POP!', ox + P.x - cam, Y + P.y, 22, '#fff', 'center', 'bold');
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(ox, oy, 640, 26); MGH.text(g, `${m.players[i].name}  ⭕ ${P.lit.filter(Boolean).length}/${RRINGS.length}${P.fin ? `   🏁 ${ORD[P.fin - 1]}` : ''}`, ox + 12, oy + 19, 16, m.players[i].color, 'left', 'bold');
        g.restore(); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(ox, oy, 640, 340); });
    },
  });

  // ====================================================================== MUD MOTO — hill-climb trial on muddy slopes: throttle, balance, don't flip
  const MLEN = 10400, MCP = 700;
  const mudZones = [[700, 900], [1500, 1650], [2300, 2520], [3100, 3250], [4300, 4520], [5200, 5450], [6300, 6520], [7900, 8080], [8950, 9150], [9850, 10000]];
  const inMud = x => mudZones.some(([a, b]) => x > a && x < b);
  // big climbs: [peak x, climb length, descent length, height] — you need a cool engine to make it over the top
  const HILLS = [[1250, 250, 180, 62], [2050, 280, 200, 68], [2900, 300, 210, 74], [3800, 320, 220, 78], [4750, 330, 230, 82], [5650, 330, 230, 82], [6600, 350, 240, 86], [7500, 360, 240, 88], [8450, 370, 250, 90], [9400, 380, 250, 92]];
  const hillAt = x => { for (const [c, up, dn, h] of HILLS) { if (x > c - up && x <= c) return { h: h * (0.5 - 0.5 * Math.cos(Math.PI * (x - c + up) / up)), up: true, c }; if (x > c && x < c + dn) return { h: h * (0.5 + 0.5 * Math.cos(Math.PI * (x - c) / dn)), up: false, c }; } return null; };
  const hillW = x => { let w = 0; for (const [c, up, dn] of HILLS) { const a = c - up - 120, b = c + dn + 120; if (x > a && x < b) { const q = clamp(Math.min(x - a, b - x) / 120, 0, 1); w = Math.max(w, q * q * (3 - 2 * q)); } } return w; };
  const mGroundRaw = x => { if (x < 200) return 132; const u = x - 200, k = 1 + clamp((u - 3400) / 3000, 0, 0.25), hl = hillAt(x), hw = hillW(x);
    const base = 128 - (k * 32 * Math.sin(u / 170) + k * 16 * Math.sin(u / 61 + 1.3) * Math.min(1, u / 600)) * (1 - hw) - 6 * Math.sin(u / 29 + 0.4) * Math.min(1, u / 1500) * (1 - hw);
    return clamp(base + 12 * hw - (hl ? hl.h : 0), 26, 162); };
  // smooth the raw profile (two box blurs) so no bump is steeper than a bike can climb
  let GT = null; const GS = 2, GN = Math.ceil((MLEN + 1600) / GS);
  const buildG = () => { let a = new Float32Array(GN); for (let k = 0; k < GN; k++) a[k] = mGroundRaw(k * GS - 200); for (let pass = 0; pass < 2; pass++) { const b = new Float32Array(GN), R0 = 24; let sum = 0; for (let k = -R0; k <= R0; k++) sum += a[clamp(k, 0, GN - 1)]; for (let k = 0; k < GN; k++) { b[k] = sum / (2 * R0 + 1); sum += a[Math.min(GN - 1, k + R0 + 1)] - a[Math.max(0, k - R0)]; } a = b; } GT = a; };
  const mGround = x => { if (!GT) buildG(); const f = (x + 200) / GS, k = clamp(Math.floor(f), 0, GN - 2), q = clamp(f - k, 0, 1); return GT[k] * (1 - q) + GT[k + 1] * q; };
  const COOL = []; // no coolant pickups: manage the heat yourself (ease off, coast downhill)
  const mSlope = x => (mGround(x + 2) - mGround(x - 2)) / 4;
  MG.def({
    id: 'mudmoto', name: 'Mud Moto', type: 'Race', controls: 'Hold A throttle + B brake + lean left/right', dur: 0,
    rows: [['a', 'Hold to throttle (heats the engine)'], ['b', 'Brake'], ['stick', 'Lean back / forward to stay level']],
    how: 'A muddy hill-climb trial! Hold A to throttle, B to brake, and lean with left / right to keep your bike level on the steep bumps and jumps. Too much throttle up a hill and you\'ll wheelie over backwards; land nose-first and you crash. Mud patches are slippery: ease off. Hold the throttle too long and the engine OVERHEATS (watch the 🌡️ bar) — it cuts out for a few seconds, so let go now and then to cool it down. Crash and you restart from the last flag. First to the finish line wins!',
    wins: 'First to the finish.',
    init(m, S) { S.p = [0, 1, 2, 3].map(() => this.bike(120)); S.nfin = 0; },
    bike(x) { return { R: { x, y: mGround(x) - 11, vx: 0, vy: 0, c: false }, F: { x: x + 46, y: mGround(x + 46) - 11, vx: 0, vy: 0, c: false }, crash: 0, cp: x, fin: 0, best: x }; },
    update(m, S, dt) {
      if (m.t > 150 || S.nfin >= 4 || (S.nfin && (S.after = (S.after || 0) + dt) > 15)) { m.finish(this.score(m, S)); return; }
      S.p.forEach((B, i) => { if (B.fin) return;
        if (B.crash > 0) { B.crash -= dt; if (B.crash <= 0) { const nb = this.bike(B.cp); nb.cp = B.cp; nb.best = B.best; nb.heat = B.heat; nb.cool = B.cool; nb.got = B.got; S.p[i] = nb; } return; }
        B.heat = B.heat || 0; B.cool = Math.max(0, (B.cool || 0) - dt);
        // engine heat: climbing a hill on full throttle heats it 2-3x faster; coasting downhill cools it fast
        const slp = B.ang === undefined ? 0 : -Math.sin(B.ang), climb = clamp(slp / 0.45, 0, 1), down = clamp(-slp / 0.3, 0, 1);
        if (m.held(i, 'a') && B.cool <= 0) { B.heat += dt / 4.6 * (1 + climb * 1.05); if (B.heat >= 1) { B.heat = 1; B.cool = 2.6; B.stall = 2.6; if (!m.bot(i)) Sfx.bad(); } } else B.heat = Math.max(0, B.heat - dt / (B.cool > 0 ? 3 : 2.4) * (1 + down * 1.5));
        B.stall = Math.max(0, (B.stall || 0) - dt);
        COOL.forEach((cx, k) => { B.got = B.got || []; if (!B.got[k] && Math.abs(B.R.x - cx) < 26) { B.got[k] = true; B.heat = 0; if (!m.bot(i)) Sfx.tone(900, 0.12, 'sine', 0.05, 500); } });
        const a = m.axis(i), thr = m.held(i, 'a') && B.cool <= 0, brk = m.held(i, 'b'), lean = Math.abs(a.x) > 0.25 ? Math.sign(a.x) : 0, n = 4, h = dt / n;
        for (let s = 0; s < n; s++) {
          [B.R, B.F].forEach(W => { W.vy += 1300 * h; W.x += W.vx * h; W.y += W.vy * h; });
          // keep the wheels 46px apart
          let dx = B.F.x - B.R.x, dy = B.F.y - B.R.y, d = Math.hypot(dx, dy) || 1; const nx = dx / d, ny = dy / d, corr = (d - 46) / 2;
          B.R.x += nx * corr; B.R.y += ny * corr; B.F.x -= nx * corr; B.F.y -= ny * corr;
          const rv = (B.F.vx - B.R.vx) * nx + (B.F.vy - B.R.vy) * ny; B.R.vx += nx * rv / 2; B.R.vy += ny * rv / 2; B.F.vx -= nx * rv / 2; B.F.vy -= ny * rv / 2;
          // lean: twist the bike
          const px = -ny, py = nx, air = !(B.R.c || B.F.c), k = (air ? 900 : 380) * lean * h;
          B.F.vx += px * k; B.F.vy += py * k; B.R.vx -= px * k; B.R.vy -= py * k;
          [B.R, B.F].forEach((W, wi) => { const gy = mGround(W.x); W.c = false; if (W.y > gy - 11) { W.y = gy - 11; W.c = true; const sl = mSlope(W.x), L = Math.hypot(1, sl), tx = 1 / L, ty = sl / L, Nx = sl / L, Ny = -1 / L;
              const vn = W.vx * Nx + W.vy * Ny; let vt = W.vx * tx + W.vy * ty; const trac = inMud(W.x) ? 0.62 : 1;
              vt *= 1 - 0.25 * h; if (wi === 0 && thr) vt += 1150 * trac * h; if (brk) vt *= 1 - 4 * h; vt = clamp(vt, -200, 360);
              const vno = Math.max(0, vn) * 0.1; W.vx = tx * vt + Nx * vno; W.vy = ty * vt + Ny * vno; } }); }
        const dx = B.F.x - B.R.x, dy = B.F.y - B.R.y, d = Math.hypot(dx, dy) || 1, ux = dy / d, uy = -dx / d, mx = (B.R.x + B.F.x) / 2, my = (B.R.y + B.F.y) / 2;
        const hx = mx + ux * 26, hy = my + uy * 26; B.ang = Math.atan2(dy, dx);
        if (hy > mGround(hx) - 3 || uy > 0.35) { B.crash = 1.2; MGH.pop('CRASH!', 0, 0, '#fff', 1); if (!m.bot(i)) Sfx.bad(); }
        B.best = Math.max(B.best, B.R.x); const cp = Math.floor(B.R.x / MCP) * MCP + 120; if (cp > B.cp && B.R.c) B.cp = Math.min(cp, MLEN - 200);
        if (B.R.x > MLEN) { B.fin = ++S.nfin; Sfx.star(); } });
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], B = S.p[i]; v.ax = 0; v.a = v.b = false; if (B.fin || B.crash > 0 || B.ang === undefined) return;
      const mx = (B.R.x + B.F.x) / 2, want = Math.atan(mSlope(mx + 20)), err = B.ang - want, air = !(B.R.c || B.F.c);
      B.hes = (B.hes || 0) - dt; if (B.hes < -R.range(2, 6)) B.hes = R.range(0.1, 0.25) * (i + 1) * 0.6;
      if (B.heat > 0.74 - i * 0.03) B.letOff = R.range(0.6, 1.2); B.letOff = Math.max(0, (B.letOff || 0) - dt);
      { const nh = HILLS.find(([c, up]) => c - up > mx && c - up - mx < 650); if (nh && B.heat > 0.35 + i * 0.04 && !hillAt(mx)) B.coolIt = true; if (B.coolIt && (B.heat < 0.04 || hillAt(mx))) B.coolIt = false; if (B.coolIt) B.letOff = Math.max(B.letOff, 0.1); }
      v.a = B.letOff <= 0 && B.hes <= 0 && !(err < -0.45) && !(inMud(mx) && err < -0.3);
      if (err < -0.18) v.ax = 1; else if (err > 0.18) v.ax = -1;
      if (air && Math.abs(err) < 0.12) v.ax = 0;
    },
    score(m, S) { return S.p.map(B => (B.fin ? 10000 - B.fin * 100 : B.best)); },
    hud(m, S, i) { const B = S.p[i]; return B.fin ? `🏁 ${ORD[B.fin - 1]}` : `${Math.round(Math.min(100, B.best / MLEN * 100))}%`; },
    draw(m, S, g) {
      const t = m.t;
      S.p.forEach((B, i) => { const y0 = 40 + i * 170, cam = clamp(B.R.x - 260, 0, MLEN + 200 - 1280), col = m.players[i].color, Y = y => y0 + y;
        g.save(); g.beginPath(); g.rect(0, y0, 1280, 170); g.clip();
        g.fillStyle = MGH.grad(g, y0, y0 + 170, ['#ffb070', '#ffe0b0']); g.fillRect(0, y0, 1280, 170);
        g.fillStyle = 'rgba(120,80,60,0.35)'; g.beginPath(); g.moveTo(0, y0 + 170); for (let x = 0; x <= 1280; x += 40) g.lineTo(x, Y(70 + 25 * Math.sin((x + cam * 0.3) / 120))); g.lineTo(1280, y0 + 170); g.fill();
        g.fillStyle = '#6a4a2a'; g.beginPath(); g.moveTo(0, y0 + 170); for (let x = 0; x <= 1280; x += 8) g.lineTo(x, Y(mGround(x + cam))); g.lineTo(1280, y0 + 170); g.fill();
        g.strokeStyle = '#4ab04a'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= 1280; x += 8) { const wx = x + cam; if (inMud(wx)) { g.stroke(); g.beginPath(); continue; } g.lineTo(x, Y(mGround(wx))); } g.stroke();
        mudZones.forEach(([a, b]) => { if (b < cam || a > cam + 1280) return; g.strokeStyle = '#3a2410'; g.lineWidth = 8; g.beginPath(); for (let wx = a; wx <= b; wx += 8) g.lineTo(wx - cam, Y(mGround(wx)) + 1); g.stroke(); for (let wx = a + 10; wx < b; wx += 30) { g.fillStyle = '#3a2410'; g.beginPath(); g.arc(wx - cam, Y(mGround(wx)) - 2, 4, 0, 7); g.fill(); } });
        for (let cx = MCP + 120; cx < MLEN; cx += MCP) { const x = cx - cam; if (x < -20 || x > 1300) continue; g.fillStyle = '#5a3a1a'; g.fillRect(x, Y(mGround(cx)) - 40, 3, 40); g.fillStyle = B.cp >= cx ? '#ffe04a' : '#e8e8e8'; g.beginPath(); g.moveTo(x + 3, Y(mGround(cx)) - 40); g.lineTo(x + 20, Y(mGround(cx)) - 33); g.lineTo(x + 3, Y(mGround(cx)) - 26); g.fill(); }
        HILLS.forEach(([c, up, dn, h]) => { const sx = c - up - 40 - cam; if (sx > -40 && sx < 1320) { const gy = Y(mGround(c - up - 40)); g.fillStyle = '#5a3a1a'; g.fillRect(sx - 2, gy - 34, 4, 34); g.fillStyle = '#ffd030'; g.beginPath(); g.moveTo(sx, gy - 56); g.lineTo(sx + 16, gy - 36); g.lineTo(sx - 16, gy - 36); g.closePath(); g.fill(); g.strokeStyle = '#3a2a1a'; g.lineWidth = 2; g.stroke(); MGH.text(g, '⛰', sx, gy - 39, 12, '#3a2a1a', 'center', 'bold'); }
          const px = c - cam; if (px > -20 && px < 1300) { const gy = Y(mGround(c)); g.fillStyle = '#e8e8e8'; g.fillRect(px - 1, gy - 26, 2, 26); g.fillStyle = '#ff5a5a'; g.beginPath(); g.moveTo(px + 1, gy - 26); g.lineTo(px + 14, gy - 21); g.lineTo(px + 1, gy - 16); g.fill(); } });
        COOL.forEach((cx, k) => { if ((B.got || [])[k]) return; const x = cx - cam; if (x < -20 || x > 1300) return; const gy = Y(mGround(cx)) - 16 + Math.sin(t * 4 + k) * 3; MGH.glow(g, x, gy, 20, 'rgba(120,220,255,0.45)'); g.fillStyle = '#3ab8ff'; MGH.rr(g, x - 8, gy - 11, 16, 22, 4); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 8, gy - 3, 16, 6); g.fillStyle = '#1a5a9a'; g.fillRect(x - 3, gy - 15, 6, 4); });
        { const x = MLEN - cam; if (x < 1300) for (let q = 0; q < 8; q++) for (let r = 0; r < 2; r++) { g.fillStyle = (q + r) % 2 ? '#111' : '#fff'; g.fillRect(x + r * 10, Y(mGround(MLEN)) - 90 + q * 10, 10, 10); } }
        if (B.crash <= 0 && !B.fin && (B.heat || 0) > 0.7) { const sx = (B.R.x + B.F.x) / 2 - cam, sy = Y((B.R.y + B.F.y) / 2) - 20; for (let q = 0; q < 3; q++) { const ph = (t * 1.5 + q / 3) % 1; g.fillStyle = (B.cool || 0) > 0 ? `rgba(60,60,60,${0.6 * (1 - ph)})` : `rgba(220,220,220,${0.5 * (1 - ph)})`; g.beginPath(); g.arc(sx - 6 + q * 5 - ph * 14, sy - ph * 34, 4 + ph * 9, 0, 7); g.fill(); } }
        if (B.crash <= 0 && (B.stall || 0) > 0) MGH.text(g, 'STALLED! cool down…', B.R.x - cam + 20, Y(Math.min(B.R.y, B.F.y)) - 56, 16, '#ff6a3a', 'center', 'bold');
        if (B.crash > 0) { MGH.text(g, 'CRASH!', B.R.x - cam + 20, Y(mGround(B.R.x)) - 50, 22, '#ff5a5a', 'center', 'bold'); }
        else { const rx = B.R.x - cam, ry = Y(B.R.y), fx = B.F.x - cam, fy = Y(B.F.y), dx = fx - rx, dy = fy - ry, d = Math.hypot(dx, dy) || 1, ux = dy / d, uy = -dx / d;
          const ang = Math.atan2(dy, dx), spin = B.R.x / 11, dk = Char.shade ? Char.shade(col, -0.35) : '#333';
          g.save(); g.translate(rx, ry); g.rotate(ang);
          // wheels: knobby tyres, silver rims, turning spokes
          [0, d].forEach(wx => { g.fillStyle = '#151515'; g.beginPath(); g.arc(wx, 0, 12, 0, 7); g.fill();
            g.fillStyle = '#2a2a2a'; for (let q = 0; q < 12; q++) { const an = spin + q * Math.PI / 6; g.beginPath(); g.arc(wx + Math.cos(an) * 12, Math.sin(an) * 12, 2, 0, 7); g.fill(); }
            g.strokeStyle = '#c8c8c8'; g.lineWidth = 2; g.beginPath(); g.arc(wx, 0, 7, 0, 7); g.stroke();
            g.lineWidth = 1.2; for (let q = 0; q < 4; q++) { const an = spin + q * Math.PI / 4; g.beginPath(); g.moveTo(wx - Math.cos(an) * 7, -Math.sin(an) * 7); g.lineTo(wx + Math.cos(an) * 7, Math.sin(an) * 7); g.stroke(); }
            g.fillStyle = '#e8e8e8'; g.beginPath(); g.arc(wx, 0, 2.5, 0, 7); g.fill(); });
          // swingarm, engine, exhaust
          g.strokeStyle = '#444'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(d * 0.42, -12); g.stroke();
          g.fillStyle = '#3a3a3a'; g.beginPath(); g.roundRect ? g.roundRect(d * 0.36, -20, d * 0.28, 15, 4) : g.rect(d * 0.36, -20, d * 0.28, 15); g.fill();
          g.strokeStyle = '#b8b8b8'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(d * 0.42, -10); g.quadraticCurveTo(d * 0.2, -6, -4, -18); g.stroke(); g.fillStyle = '#8a8a8a'; g.fillRect(-10, -22, 9, 7);
          // fork + handlebars
          g.strokeStyle = '#d8d8d8'; g.lineWidth = 4; g.beginPath(); g.moveTo(d, 0); g.lineTo(d - 9, -36); g.stroke();
          g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(d - 9, -36); g.lineTo(d - 18, -42); g.stroke();
          // body: rear fender, seat, tank, front fender + number plate, all in the player's colour
          g.fillStyle = col; g.beginPath(); g.moveTo(-14, -20); g.lineTo(d * 0.3, -24); g.lineTo(d * 0.72, -34); g.lineTo(d - 10, -32); g.lineTo(d * 0.68, -20); g.lineTo(d * 0.3, -16); g.closePath(); g.fill(); g.strokeStyle = dk; g.lineWidth = 2; g.stroke();
          g.fillStyle = '#1e1e1e'; g.beginPath(); g.moveTo(d * 0.05, -24); g.lineTo(d * 0.5, -28); g.lineTo(d * 0.52, -24); g.lineTo(d * 0.08, -20); g.closePath(); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.moveTo(d * 0.56, -30); g.lineTo(d * 0.74, -33); g.lineTo(d * 0.72, -30); g.closePath(); g.fill();
          g.fillStyle = col; g.beginPath(); g.moveTo(d - 18, -16); g.quadraticCurveTo(d, -22, d + 16, -12); g.lineTo(d + 12, -10); g.quadraticCurveTo(d, -17, d - 16, -12); g.closePath(); g.fill();
          g.fillStyle = '#fff'; g.beginPath(); g.ellipse(d - 8, -30, 6, 7, 0.3, 0, 7); g.fill(); MGH.text(g, String(i + 1), d - 8, -26, 10, '#111', 'center', 'bold');
          // the rider, sitting on the seat, facing forward, hands on the bars, feet on the pegs
          const lean = (Math.abs(m.axis(i).x) > 0.25 ? Math.sign(m.axis(i).x) : 0) * 0.12; g.save(); g.translate(d * 0.34, -30); g.rotate(lean);
          hero(g, m, i, 0, 4, 14, inMud(B.R.x) ? 'nervous' : 'determined', { look: { x: 1, y: 0 }, noShadow: true, hands: { n: { x: 1.25, y: -0.55, d: 0, o: false, m: true }, f: { x: 1.1, y: -0.45, d: 0, o: false, m: false } }, feet: [{ x: 0.55, lift: 0.05, tip: 0.6 }, { x: 0.75, lift: 0.0, tip: 0.6 }] });
          g.restore(); g.restore();
          if (m.held(i, 'a') && B.R.c) { g.fillStyle = 'rgba(90,60,30,0.6)'; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(rx - 14 - q * 8 - Math.random() * 6, ry + 4 - q * 4, 3 + q, 0, 7); g.fill(); } } }
        g.restore();
        MGH.text(g, `${m.players[i].name}${B.fin ? `  🏁 ${ORD[B.fin - 1]}` : ''}`, 14, y0 + 22, 17, col, 'left', 'bold');
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(1080, y0 + 10, 180, 8); g.fillStyle = col; g.fillRect(1080, y0 + 10, 180 * Math.min(1, B.best / MLEN), 8);
        { const ht = B.heat || 0, hot = (B.cool || 0) > 0; MGH.text(g, hot ? '🔥 OVERHEATED' : '🌡️', 1074, y0 + 40, 14, hot ? '#ff4a2a' : '#3a2a1a', 'right', 'bold'); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(1080, y0 + 28, 180, 12); g.fillStyle = hot ? (Math.sin(t * 20) > 0 ? '#ff2a1a' : '#ffaa3a') : ht > 0.75 ? '#ff5a2a' : ht > 0.45 ? '#ffb030' : '#5ac85a'; g.fillRect(1080, y0 + 28, 180 * ht, 12); }
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, y0 + 168, 1280, 2); });
    },
  });
})();
