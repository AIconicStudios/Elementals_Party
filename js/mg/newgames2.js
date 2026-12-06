'use strict';
// New games (part 2): Fire Crew (2 vs 2), Ghost Snapshot, Windy Regatta, Mirror Lasers.
(function () {
  const H = MGH;
  const TAU = Math.PI * 2;
  const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  // ====================================================================== FIRE CREW (2 vs 2) — hose down your building; every fire you beat leaps to theirs
  const FC = { cols: 4, rows: 3, ww: 82, wh: 72 };
  const winPos = (tm, k) => { const c = k % FC.cols, r = Math.floor(k / FC.cols); return { x: (tm ? 640 : 0) + 125 + c * 130, y: 200 + r * 122 }; };
  const sprayPt = P => ({ x: P.x, y: P.ry });
  MG.def({
    id: 'firecrew', name: 'Fire Crew', type: 'Team', mode: '2v2', controls: 'Move + A', dur: 60,
    rows: [['lr', 'Walk the street'], ['ud', 'Aim the hose higher or lower'], ['a', 'Hold to spray (let go to refill)']],
    how: '2v2. Hold A to hose the fires in YOUR building; up/down aims. Each fire you put out leaps over to the other team\'s building! Most fires out wins.',
    wins: 'The team that puts out the most fires.',
    init(m, S) {
      S.sc = [0, 0]; S.sp = [];
      S.w = [0, 1].map(tm => [...Array(FC.cols * FC.rows)].map((_, k) => ({ f: 0, hot: 0, tm, k })));
      S.p = [0, 1, 2, 3].map(i => { const tm = m.teamOf(i), mates = [0, 1, 2, 3].filter(j => m.teamOf(j) === tm), n = mates.indexOf(i);
        return { tm, x: (tm ? 640 : 0) + 190 + n * 260, ry: 330, dir: n ? -1 : 1, lean: 0, tank: 1, on: false, dry: 0, walk: 0 }; });
      S.ign = [1.2, 1.2]; [0, 1].forEach(tm => { [1, 6].forEach(k => { S.w[tm][k].f = 0.45; }); });
    },
    light(S, tm, f) { const free = S.w[tm].filter(W => W.f <= 0); if (!free.length) return null; const W = R.pick(free); W.f = f; return W; },
    update(m, S, dt) {
      // new fires break out at a steady pace in both buildings
      [0, 1].forEach(tm => { S.ign[tm] -= dt; if (S.ign[tm] <= 0) { S.ign[tm] = R.range(4.2, 5.6); this.light(S, tm, 0.3); } });
      S.w.forEach(B => B.forEach(W => { if (W.f <= 0) return; W.f = Math.min(1, W.f + dt * 0.045);
        if (W.f >= 1) { W.hot += dt; if (W.hot > 7) { W.hot = 0; const c = W.k % FC.cols, r = Math.floor(W.k / FC.cols), nb = [[c - 1, r], [c + 1, r], [c, r - 1]].filter(([a, b]) => a >= 0 && a < FC.cols && b >= 0).map(([a, b]) => B[b * FC.cols + a]).filter(N => N.f <= 0); if (nb.length) R.pick(nb).f = 0.3; } } else W.hot = 0; }));
      S.p.forEach((P, i) => {
        const a = m.axis(i), x0 = (P.tm ? 640 : 0) + 70, x1 = (P.tm ? 640 : 0) + 570;
        P.x = clamp(P.x + a.x * 300 * dt, x0, x1); if (Math.abs(a.x) > 0.3) P.dir = Math.sign(a.x); P.walk = Math.abs(a.x) > 0.2 ? 1 : 0;
        P.ry = clamp(P.ry + a.y * 320 * dt, 170, 470);
        P.on = m.held(i, 'a') && P.tank > 0.02 && P.dry <= 0;
        if (P.on) { P.tank = Math.max(0, P.tank - dt / 3); if (P.tank <= 0.02) { P.dry = 1.1; if (!m.bot(i)) Sfx.bad(); } }
        else { P.dry = Math.max(0, P.dry - dt); P.tank = Math.min(1, P.tank + dt / 2.2); }
        if (P.on) { const T = sprayPt(P);
          S.w[P.tm].forEach(W => { if (W.f <= 0) return; const q = winPos(P.tm, W.k); if (Math.abs(T.x - q.x) < FC.ww / 2 + 8 && Math.abs(T.y - q.y) < FC.wh / 2 + 8) {
            const was = W.f; W.f -= dt * 0.38; if (Math.random() < dt * 8) H.burst(T.x, T.y, ['#bfe8ff', '#ffffff'], 2, { speed: 80 });
            if (W.f <= 0) { W.f = 0; W.hot = 0; S.sc[P.tm]++; Sfx.coin(); H.pop('+1', q.x, q.y - 30, MG.TEAMC[P.tm], 26); H.burst(q.x, q.y, ['#cfd8e0', '#ffffff', '#8a96a6'], 14, { speed: 140 });
              const burn = tm => S.w[tm].filter(N => N.f > 0).length; if (burn(1 - P.tm) <= burn(P.tm) + 2) { const tg = S.w[1 - P.tm].filter(N => N.f <= 0); if (tg.length) { const N = R.pick(tg), q2 = winPos(1 - P.tm, N.k); S.sp.push({ x0: q.x, y0: q.y, x1: q2.x, y1: q2.y, t: 0, N }); Sfx.whoosh(false); } } } } });
        }
      });
      S.sp.forEach(s => { s.t += dt / 1.1; if (s.t >= 1 && !s.done) { s.done = true; if (s.N.f <= 0) s.N.f = 0.55; H.burst(s.x1, s.y1, ['#ffb030', '#ff6020', '#ffe080'], 12, { speed: 160 }); } });
      S.sp = S.sp.filter(s => !s.done);
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = false; v.ax = v.ay = 0;
      const mate = S.p.find((Q, j) => j !== i && Q.tm === P.tm);
      if (!P.tg || P.tg.f <= 0 || (P.re = (P.re || 0) - dt) <= 0) { P.re = R.range(0.8, 1.4);
        P.tg = S.w[P.tm].filter(W => W.f > 0 && W !== mate.tg).sort((a, b) => (b.f * 2 - Math.abs(winPos(P.tm, b.k).x - P.x) / 200) - (a.f * 2 - Math.abs(winPos(P.tm, a.k).x - P.x) / 200))[0] || S.w[P.tm].find(W => W.f > 0); }
      if (!P.tg) return; const q = winPos(P.tm, P.tg.k), T = sprayPt(P);
      if (Math.abs(T.x - q.x) > 14) v.ax = clamp((q.x - T.x) / 40, -1, 1);
      if (Math.abs(q.y - P.ry) > 10) v.ay = clamp((q.y - P.ry) / 40, -1, 1);
      if (P.botDry) { if (P.tank > 0.85) P.botDry = false; return; } if (P.tank < 0.08) { P.botDry = true; return; }
      v.a = Math.abs(T.x - q.x) < 40 && Math.abs(T.y - q.y) < 36;
    },
    score(m, S) { return [0, 1, 2, 3].map(i => S.sc[m.teamOf(i)]); },
    fmt(s) { return `${s} fire${s === 1 ? '' : 's'}`; },
    hud(m, S, i) { return `🧯 ${S.sc[m.teamOf(i)]} – ${S.sc[1 - m.teamOf(i)]}`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('firecrew_bg', b => {
        GX.vfill(b, 0, 40, 1280, 680, ['#1a1838', '#3a2848', '#6a3a40']);
        for (let k = 0; k < 90; k++) { b.fillStyle = `rgba(255,255,255,${0.3 + H.hash(k) * 0.5})`; b.fillRect(H.hash(k * 3) * 1280, 50 + H.hash(k * 5) * 90, 2, 2); }
        // distant skyline
        for (let x = 0; x < 1280; x += 46) { const h = 60 + H.hash(x) * 120; b.fillStyle = '#241c34'; b.fillRect(x, 560 - h, 44, h); b.fillStyle = 'rgba(255,220,140,0.25)'; for (let y = 570 - h; y < 550; y += 18) if (H.hash(x + y) > 0.6) b.fillRect(x + 8 + H.hash(y) * 24, y, 6, 8); }
        [0, 1].forEach(tm => { const ox = tm * 640;
          // brick building
          b.fillStyle = tm ? '#8a4a3a' : '#9a5040'; b.fillRect(ox + 50, 130, 540, 460);
          for (let y = 134; y < 590; y += 14) for (let x = ox + 50 + ((y / 14) % 2) * 15; x < ox + 590; x += 30) { b.fillStyle = H.hash(x * 7 + y) > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,200,170,0.08)'; b.fillRect(x, y, 28, 12); }
          b.fillStyle = MG.TEAMC[tm]; b.fillRect(ox + 40, 112, 560, 22); b.fillStyle = Char.shade(MG.TEAMC[tm], -0.35); b.fillRect(ox + 40, 130, 560, 6);
          for (let k = 0; k < FC.cols * FC.rows; k++) { const q = winPos(tm, k); b.fillStyle = '#d8c8b0'; b.fillRect(q.x - FC.ww / 2 - 6, q.y - FC.wh / 2 - 6, FC.ww + 12, FC.wh + 12); b.fillStyle = '#2a2438'; b.fillRect(q.x - FC.ww / 2, q.y - FC.wh / 2, FC.ww, FC.wh); b.fillStyle = '#b8a890'; b.fillRect(q.x - FC.ww / 2 - 8, q.y + FC.wh / 2 + 4, FC.ww + 16, 6); }
          // door
          b.fillStyle = '#4a2a1a'; H.rr(b, ox + 290, 520, 60, 70, 6); b.fill();
        });
        // street
        GX.vfill(b, 0, 590, 1280, 130, ['#4a4a58', '#2a2a34']); b.fillStyle = '#6a6a78'; b.fillRect(0, 590, 1280, 12);
        b.fillStyle = 'rgba(255,230,120,0.6)'; for (let x = 20; x < 1280; x += 90) b.fillRect(x, 680, 50, 5);
        b.fillStyle = '#2a2a34'; b.fillRect(632, 120, 16, 480);
      }));
      // windows: curtain glow and flames
      S.w.forEach((B, tm) => B.forEach(W => { const q = winPos(tm, W.k);
        if (W.f > 0) { const f = Math.min(1, W.f), fx = q.x, fy = q.y + FC.wh / 2;
          g.fillStyle = `rgba(255,120,40,${0.35 + f * 0.4})`; g.fillRect(q.x - FC.ww / 2, q.y - FC.wh / 2, FC.ww, FC.wh);
          H.glow(g, fx, q.y, 50 + f * 50, `rgba(255,140,40,${0.25 + f * 0.25})`);
          g.save(); g.globalCompositeOperation = 'lighter';
          for (let k = 0; k < 5; k++) { const ph = t * 6 + k * 1.7 + W.k, hgt = (24 + f * 70) * (0.75 + 0.25 * Math.sin(ph)), x = fx - 28 + k * 14 + Math.sin(ph * 1.3) * 4;
            [['rgba(255,80,20,0.55)', 1], ['rgba(255,170,40,0.6)', 0.7], ['rgba(255,240,170,0.7)', 0.38]].forEach(([c, s]) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - 11 * s, fy); g.quadraticCurveTo(x - 12 * s, fy - hgt * s * 0.6, x + Math.sin(ph) * 5, fy - hgt * s); g.quadraticCurveTo(x + 12 * s, fy - hgt * s * 0.6, x + 11 * s, fy); g.closePath(); g.fill(); }); }
          g.restore();
          for (let k = 0; k < 3; k++) { const ph = (t * 0.6 + k / 3 + W.k * 0.13) % 1; g.fillStyle = `rgba(60,50,60,${0.35 * (1 - ph) * f})`; g.beginPath(); g.arc(q.x + Math.sin(ph * 5 + k) * 12, q.y - FC.wh / 2 - ph * 80, 12 + ph * 22, 0, TAU); g.fill(); }
          if (W.f >= 1) { g.strokeStyle = `rgba(255,60,40,${0.5 + 0.5 * Math.sin(t * 10)})`; g.lineWidth = 3; g.strokeRect(q.x - FC.ww / 2 - 6, q.y - FC.wh / 2 - 6, FC.ww + 12, FC.wh + 12); }
        } else { g.fillStyle = 'rgba(255,230,160,0.16)'; g.fillRect(q.x - FC.ww / 2, q.y - FC.wh / 2, FC.ww, FC.wh); g.fillStyle = '#5a7ab0'; g.fillRect(q.x - FC.ww / 2, q.y - FC.wh / 2, 18, FC.wh); g.fillRect(q.x + FC.ww / 2 - 18, q.y - FC.wh / 2, 18, FC.wh); }
        g.strokeStyle = '#d8c8b0'; g.lineWidth = 4; g.beginPath(); g.moveTo(q.x, q.y - FC.wh / 2); g.lineTo(q.x, q.y + FC.wh / 2); g.moveTo(q.x - FC.ww / 2, q.y); g.lineTo(q.x + FC.ww / 2, q.y); g.stroke(); }));
      // sparks leaping across
      S.sp.forEach(s => { const x = s.x0 + (s.x1 - s.x0) * s.t, y = s.y0 + (s.y1 - s.y0) * s.t - Math.sin(s.t * Math.PI) * 160; H.glow(g, x, y, 26, 'rgba(255,160,40,0.7)'); g.fillStyle = '#fff0b0'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill();
        for (let k = 1; k < 6; k++) { const tt = Math.max(0, s.t - k * 0.03), xx = s.x0 + (s.x1 - s.x0) * tt, yy = s.y0 + (s.y1 - s.y0) * tt - Math.sin(tt * Math.PI) * 160; g.fillStyle = `rgba(255,140,40,${0.5 - k * 0.08})`; g.beginPath(); g.arc(xx, yy, 5 - k * 0.6, 0, TAU); g.fill(); } });
      // fire trucks
      [0, 1].forEach(tm => { const x = tm ? 1150 : 30, y = 640, c = MG.TEAMC[tm]; g.save(); g.translate(x, y); if (tm) g.scale(-1, 1);
        g.fillStyle = c; H.rr(g, 0, -40, 110, 44, 6); g.fill(); g.fillStyle = Char.shade(c, -0.3); g.fillRect(0, -6, 110, 10); g.fillStyle = '#bfe0ff'; H.rr(g, 78, -34, 26, 18, 4); g.fill();
        g.fillStyle = '#d8d8e0'; g.fillRect(6, -50, 70, 6); for (let k = 0; k < 6; k++) g.fillRect(10 + k * 12, -54, 3, 10);
        g.fillStyle = '#1a1a22'; [24, 88].forEach(wx => { g.beginPath(); g.arc(wx, 6, 12, 0, TAU); g.fill(); }); g.fillStyle = '#aaa'; [24, 88].forEach(wx => { g.beginPath(); g.arc(wx, 6, 5, 0, TAU); g.fill(); });
        g.fillStyle = Math.sin(t * 8) > 0 ? '#ff4040' : '#4070ff'; g.beginPath(); g.arc(90, -44, 5, 0, TAU); g.fill(); g.restore(); });
      // fire fighters, hoses and water
      S.p.forEach((P, i) => { const col = m.players[i].color, hx = P.x + P.dir * 14, hy = 618, T = sprayPt(P);
        const tx = P.tm ? 1150 : 140; g.strokeStyle = '#c8a040'; g.lineWidth = 5; g.beginPath(); g.moveTo(tx, 640); g.quadraticCurveTo((tx + P.x) / 2, 700, P.x, 640); g.stroke();
        H.av(g, m, i, P.x, 660, 22, P.on ? 'determined' : P.dry > 0 ? 'nervous' : 'happy', { look: { x: P.dir, y: -0.8 }, walk: P.walk });
        g.fillStyle = '#ffcc30'; g.beginPath(); g.ellipse(P.x, 612, 20, 6, 0, 0, TAU); g.fill(); g.fillRect(P.x - 12, 600, 24, 12);
        // stream arc (control point well above the target so the water lobs up)
        const cx = (hx + T.x) / 2, cy = Math.min(hy, T.y) - 90;
        if (P.on) { g.save(); g.lineCap = 'round'; [[12, 'rgba(120,190,255,0.25)'], [6, 'rgba(180,225,255,0.7)'], [2, '#ffffff']].forEach(([w, c]) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(cx, cy, T.x, T.y); g.stroke(); }); g.restore();
          for (let k = 0; k < 5; k++) { const a = t * 9 + k * 1.3; g.fillStyle = 'rgba(220,240,255,0.8)'; g.beginPath(); g.arc(T.x + Math.cos(a) * 14, T.y + Math.sin(a * 1.3) * 10, 3, 0, TAU); g.fill(); } }
        else { g.strokeStyle = `${col}`; g.globalAlpha = 0.55; g.lineWidth = 2; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(cx, cy, T.x, T.y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
        g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(T.x, T.y, 14, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(T.x - 20, T.y); g.lineTo(T.x - 8, T.y); g.moveTo(T.x + 8, T.y); g.lineTo(T.x + 20, T.y); g.stroke();
        // water tank gauge
        g.fillStyle = 'rgba(0,0,0,0.6)'; H.rr(g, P.x - 30, 694, 60, 12, 6); g.fill(); g.fillStyle = P.dry > 0 ? '#ff6a5a' : '#5ab8ff'; H.rr(g, P.x - 28, 696, 56 * P.tank, 8, 4); g.fill();
      });
      // score banner
      g.fillStyle = 'rgba(10,8,20,0.82)'; H.rr(g, 520, 52, 240, 50, 18); g.fill();
      H.text(g, String(S.sc[0]), 580, 89, 32, MG.TEAMC[0], 'center', 'bold'); H.text(g, String(S.sc[1]), 700, 89, 32, MG.TEAMC[1], 'center', 'bold'); H.text(g, `⏱${Math.ceil(Math.max(0, 60 - t))}`, 640, 86, 18, '#fff', 'center', 'bold');
    },
  });
  // ====================================================================== GHOST SNAPSHOT — photograph the ghosts when they show themselves
  const FW = 200, FH2 = 150, FILM = 10;
  const ghostArt = (g, x, y, s, vis, boo, t, seed, gold) => {
    if (vis < 0.03) return;
    g.save(); g.globalAlpha = vis; g.translate(x, y + Math.sin(t * 2 + seed) * 6); g.scale(s, s);
    if (vis > 0.5) H.glow(g, 0, 0, 70, gold ? 'rgba(255,220,90,0.5)' : 'rgba(200,220,255,0.35)');
    const col = gold ? ['#fff6c0', '#ffd84a'] : ['#ffffff', '#d8e0f8'];
    const gr = g.createLinearGradient(0, -50, 0, 50); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr;
    g.beginPath(); g.moveTo(-38, 30); g.bezierCurveTo(-42, -70, 42, -70, 38, 30);
    for (let k = 0; k < 4; k++) { const x0 = 38 - k * 19, w = Math.sin(t * 6 + k + seed) * 5; g.quadraticCurveTo(x0 - 5, 48 + w, x0 - 9.5, 34); g.quadraticCurveTo(x0 - 14, 46 - w, x0 - 19, 30); }
    g.closePath(); g.fill(); g.strokeStyle = gold ? 'rgba(160,110,20,0.5)' : 'rgba(120,140,200,0.4)'; g.lineWidth = 2; g.stroke();
    // arms
    const up = boo ? -22 : 0; g.fillStyle = col[1]; g.beginPath(); g.ellipse(-40, 4 + up, 10, 7, boo ? -0.8 : 0.4, 0, TAU); g.ellipse(40, 4 + up, 10, 7, boo ? 0.8 : -0.4, 0, TAU); g.fill();
    // face
    g.fillStyle = '#2a2040'; g.beginPath(); g.ellipse(-13, -14, 6, boo ? 9 : 7, 0, 0, TAU); g.ellipse(13, -14, 6, boo ? 9 : 7, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-11, -17, 2.2, 0, TAU); g.arc(15, -17, 2.2, 0, TAU); g.fill();
    if (boo) { g.fillStyle = '#5a2040'; g.beginPath(); g.ellipse(0, 6, 11, 13, 0, 0, TAU); g.fill(); g.fillStyle = '#ff7a9a'; g.beginPath(); g.ellipse(0, 12, 7, 5, 0, 0, TAU); g.fill(); }
    else { g.strokeStyle = '#2a2040'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 6, 0.2, Math.PI - 0.2); g.stroke(); }
    g.fillStyle = 'rgba(255,140,170,0.55)'; g.beginPath(); g.arc(-24, -2, 6, 0, TAU); g.arc(24, -2, 6, 0, TAU); g.fill();
    if (gold) { g.fillStyle = '#ffd030'; g.beginPath(); g.moveTo(-16, -48); g.lineTo(-10, -62); g.lineTo(-3, -50); g.lineTo(3, -64); g.lineTo(9, -50); g.lineTo(15, -62); g.lineTo(18, -46); g.closePath(); g.fill(); }
    g.restore();
  };
  MG.def({
    id: 'ghostphoto', name: 'Ghost Snapshot', type: 'Aim', controls: 'Move + A', dur: 50,
    rows: [['pad', 'Move your camera frame'], ['a', 'Snap a photo (10 shots)']],
    how: 'Ghosts only show themselves when they BOO! Frame them and press A: a clear ghost = 3, a faint one = 1, the golden ghost = 6. Only 10 shots!',
    wins: 'Most photo points.',
    init(m, S) {
      S.gh = [...Array(7)].map((_, k) => this.ghost(k, false));
      S.p = [0, 1, 2, 3].map(i => ({ x: 260 + i * 250, y: 380, film: FILM, cd: 0, pts: 0, flash: 0, last: null, shy: {} }));
      S.goldT = R.range(12, 20);
    },
    ghost(k, gold) { return { k, gold, x: R.range(150, 1130), y: R.range(170, 560), ph: R.range(0, TAU), sp: R.range(0.25, 0.5), ax: R.range(120, 320), ay: R.range(40, 120), boo: 0, booT: R.range(1, 5), vis: 0.08, life: gold ? 6 : 1e9, s: gold ? 0.8 : R.range(0.75, 1.05) }; },
    update(m, S, dt) {
      S.goldT -= dt; if (S.goldT <= 0) { S.goldT = R.range(14, 20); S.gh.push(this.ghost(99, true)); }
      S.gh.forEach(G => {
        G.ph += dt * G.sp; G.cx = G.x + Math.sin(G.ph) * G.ax; G.cy = G.y + Math.sin(G.ph * 1.7) * G.ay;
        G.cx = clamp(G.cx, 90, 1190); G.cy = clamp(G.cy, 150, 600);
        G.booT -= dt; if (G.booT <= 0 && G.boo <= 0) { G.boo = G.gold ? 1.6 : R.range(1.1, 1.6); G.booT = R.range(3.5, 7); if (Math.random() < 0.3) Sfx.tone(260, 0.3, 'sine', 0.025, -80); }
        G.boo = Math.max(0, G.boo - dt); const tv = G.boo > 0 ? 1 : 0.1; G.vis += (tv - G.vis) * Math.min(1, dt * 7);
        G.life -= dt;
      });
      S.gh = S.gh.filter(G => G.life > 0);
      S.p.forEach((P, i) => {
        P.cd -= dt; P.flash = Math.max(0, P.flash - dt);
        const a = m.axis(i); P.x = clamp(P.x + a.x * 560 * dt, FW / 2 + 10, 1270 - FW / 2); P.y = clamp(P.y + a.y * 560 * dt, 60 + FH2 / 2, 610 - FH2 / 2);
        if (m.pressed(i, 'a') && P.cd <= 0 && P.film > 0) {
          P.film--; P.cd = 0.7; P.flash = 0.25; let pts = 0; const shots = [];
          S.gh.forEach(G => { const dx = Math.abs(G.cx - P.x), dy = Math.abs(G.cy - P.y); if (dx > FW / 2 || dy > FH2 / 2) return; const id = G.gold ? 'g' + G.life.toFixed(0) : G.k; if ((P.shy[id] || 0) > m.t) return;
            let v = G.gold ? (G.vis > 0.5 ? 6 : 2) : G.vis > 0.6 ? 3 : G.vis > 0.22 ? 1 : 0; if (v && G.vis > 0.6 && dx < FW / 4 && dy < FH2 / 4) v += 1; if (v) { pts += v; P.shy[id] = m.t + 3; shots.push(G.gold ? '👑' : '👻'); } });
          P.pts += pts; P.last = { pts, shots, t: m.t }; Sfx.tone(1600, 0.05, 'square', 0.04); if (pts) { H.pop(`+${pts}`, P.x, P.y - FH2 / 2 - 20, m.players[i].color, 28); if (pts >= 4) Sfx.coin(); }
        }
      });
      if (S.p.every(P => P.film <= 0) && S.p.every(P => P.cd <= -0.8)) m.finish(this.score(m, S));
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = false;
      P.think = (P.think || 0) - dt;
      if (P.think <= 0 || !P.tg || !S.gh.includes(P.tg)) { P.think = R.range(0.4, 0.8);
        const taken = S.p.filter((Q, j) => j !== i && Q.tg).map(Q => Q.tg); P.tg = S.gh.filter(G => (P.shy[G.gold ? 'g' + G.life.toFixed(0) : G.k] || 0) < m.t && (G.gold || !taken.includes(G))).sort((a, b) => ((b.gold ? 3 : 0) + (b.boo > 0 ? 2 : b.booT < 1 ? 1.5 : 0) - dist(b.cx, b.cy, P.x, P.y) / 400) - ((a.gold ? 3 : 0) + (a.boo > 0 ? 2 : a.booT < 1 ? 1.5 : 0) - dist(a.cx, a.cy, P.x, P.y) / 400))[0]; }
      if (!P.tg) return; const G = P.tg, d = dist(G.cx, G.cy, P.x, P.y);
      if (d > 12) { v.ax = (G.cx - P.x) / d * Math.min(1, d / 80); v.ay = (G.cy - P.y) / d * Math.min(1, d / 80); } else v.ax = v.ay = 0;
      if (G.vis > 0.7 && d < 40 && P.cd <= 0 && m.t > (P.ns || 0)) { v.a = true; P.ns = m.t + R.range(2.6, 4.2); }
      if (m.t > 44 && P.film > 0 && G.vis > 0.3 && d < 60) v.a = true;
    },
    score(m, S) { return S.p.map(P => P.pts); },
    fmt(s) { return `${s} pts`; },
    hud(m, S, i) { return `📷 ${S.p[i].pts} · 🎞️${S.p[i].film}`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('ghostphoto_bg', b => {
        GX.vfill(b, 0, 40, 1280, 500, ['#2a1840', '#3a2050']);
        // damask wallpaper
        for (let y = 60; y < 540; y += 60) for (let x = (y / 60) % 2 * 30; x < 1280; x += 60) { b.fillStyle = 'rgba(160,110,200,0.12)'; b.beginPath(); b.moveTo(x, y - 14); b.quadraticCurveTo(x + 12, y, x, y + 14); b.quadraticCurveTo(x - 12, y, x, y - 14); b.fill(); }
        // tall moonlit windows
        [[200, 110], [1080, 110]].forEach(([x, y]) => { b.fillStyle = '#1a1030'; H.rr(b, x - 70, y, 140, 250, 70); b.fill(); const gr = b.createLinearGradient(0, y, 0, y + 250); gr.addColorStop(0, '#3a5a9a'); gr.addColorStop(1, '#1a2a5a'); b.fillStyle = gr; H.rr(b, x - 60, y + 10, 120, 232, 60); b.fill();
          b.fillStyle = '#eef2ff'; b.beginPath(); b.arc(x + 20, y + 60, 18, 0, TAU); b.fill(); b.strokeStyle = '#4a3a2a'; b.lineWidth = 6; b.beginPath(); b.moveTo(x, y + 10); b.lineTo(x, y + 242); b.moveTo(x - 60, y + 120); b.lineTo(x + 60, y + 120); b.stroke();
          b.fillStyle = '#5a1a2a'; b.fillRect(x - 86, y - 10, 26, 280); b.fillRect(x + 60, y - 10, 26, 280); });
        // portraits
        [[470, 150], [810, 150]].forEach(([x, y], k) => { b.fillStyle = '#b08a3a'; b.fillRect(x - 56, y - 66, 112, 140); b.fillStyle = '#3a2a3a'; b.fillRect(x - 44, y - 54, 88, 116); b.fillStyle = k ? '#8a6a5a' : '#7a7a5a'; b.beginPath(); b.arc(x, y - 10, 24, 0, TAU); b.fill(); b.fillRect(x - 30, y + 14, 60, 48); });
        // wainscot + floorboards
        b.fillStyle = '#3a2418'; b.fillRect(0, 440, 1280, 100); for (let x = 0; x < 1280; x += 120) { b.strokeStyle = 'rgba(0,0,0,0.35)'; b.lineWidth = 3; b.strokeRect(x + 10, 452, 100, 76); }
        GX.vfill(b, 0, 540, 1280, 180, ['#4a2c1a', '#2a180e']); for (let y = 550; y < 720; y += 24) { b.fillStyle = 'rgba(0,0,0,0.25)'; b.fillRect(0, y, 1280, 2); }
        // cobwebs
        [[0, 40, 1], [1280, 40, -1]].forEach(([x, y, s]) => { b.strokeStyle = 'rgba(220,220,240,0.35)'; b.lineWidth = 1; for (let k = 0; k < 6; k++) { b.beginPath(); b.moveTo(x, y); b.lineTo(x + s * Math.cos(k * 0.3) * 120, y + Math.sin(k * 0.3) * 120); b.stroke(); } for (let r = 30; r < 120; r += 25) { b.beginPath(); b.arc(x, y, r, s > 0 ? 0 : Math.PI / 2 + 0.05, s > 0 ? Math.PI / 2 - 0.05 : Math.PI); b.stroke(); } });
      }));
      // candelabras with flickering light
      [[340, 440], [940, 440], [640, 440]].forEach(([x, y], k) => { g.fillStyle = '#c8a040'; g.fillRect(x - 3, y - 70, 6, 70); g.fillRect(x - 30, y - 70, 60, 5); for (const dx of [-26, 0, 26]) { g.fillStyle = '#fff4dc'; g.fillRect(x + dx - 4, y - 92, 8, 22); const fl = 1 + 0.2 * Math.sin(t * 17 + dx + k); H.glow(g, x + dx, y - 98, 30 * fl, 'rgba(255,190,90,0.35)'); g.fillStyle = '#ffd060'; g.beginPath(); g.ellipse(x + dx, y - 98, 4, 7 * fl, 0, 0, TAU); g.fill(); } });
      S.gh.forEach(G => ghostArt(g, G.cx, G.cy, G.s, G.vis, G.boo > 0, t, G.k, G.gold));
      // viewfinders
      S.p.forEach((P, i) => { const col = m.players[i].color, x0 = P.x - FW / 2, y0 = P.y - FH2 / 2, L = 26;
        if (P.flash > 0) { g.fillStyle = `rgba(255,255,255,${P.flash * 3})`; g.fillRect(x0, y0, FW, FH2); }
        g.strokeStyle = col; g.lineWidth = 4; g.lineCap = 'round';
        [[x0, y0, 1, 1], [x0 + FW, y0, -1, 1], [x0, y0 + FH2, 1, -1], [x0 + FW, y0 + FH2, -1, -1]].forEach(([x, y, sx, sy]) => { g.beginPath(); g.moveTo(x + sx * L, y); g.lineTo(x, y); g.lineTo(x, y + sy * L); g.stroke(); });
        g.lineWidth = 1.5; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(P.x - 8, P.y); g.lineTo(P.x + 8, P.y); g.moveTo(P.x, P.y - 8); g.lineTo(P.x, P.y + 8); g.stroke(); g.globalAlpha = 1;
        const tx = i % 2 ? x0 + FW - 4 : x0 + 4, ty = i < 2 ? y0 - 8 : y0 + FH2 + 20; g.fillStyle = 'rgba(10,6,20,0.7)'; const tw = 96; H.rr(g, i % 2 ? tx - tw : tx, ty - 15, tw, 20, 8); g.fill();
        H.text(g, `${m.players[i].name.slice(0, 8)} ${P.film}🎞️`, i % 2 ? tx - 6 : tx + 6, ty, 13, col, i % 2 ? 'right' : 'left', 'bold'); });
      // the four photographers at the front with their scores and last snapshot
      S.p.forEach((P, i) => { const x = 160 + i * 320, col = m.players[i].color;
        g.fillStyle = 'rgba(16,10,28,0.82)'; H.rr(g, x - 140, 626, 280, 84, 14); g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
        H.av(g, m, i, x - 100, 700, 22, P.last && P.last.pts >= 3 && t - P.last.t < 1.5 ? 'cheer' : 'happy', { look: { x: (P.x - x) / 600, y: -0.8 } });
        H.text(g, `${m.players[i].name}`, x - 6, 654, 16, col, 'center', 'bold'); H.text(g, `${P.pts} pts`, x - 6, 682, 20, '#ffe680', 'center', 'bold');
        // polaroid of the last shot
        g.save(); g.translate(x + 92, 668); g.rotate(-0.08); g.fillStyle = '#f4f0e6'; g.fillRect(-36, -34, 72, 68); g.fillStyle = '#2a1a3a'; g.fillRect(-30, -28, 60, 46);
        if (P.last) { H.text(g, P.last.shots.length ? P.last.shots.join('') : '…', 0, -2, P.last.shots.length > 2 ? 12 : 18, '#fff', 'center'); H.text(g, `+${P.last.pts}`, 0, 30, 12, '#3a2a2a', 'center', 'bold'); }
        g.restore(); });
      H.text(g, `⏱ ${Math.ceil(Math.max(0, 50 - t))}`, 640, 76, 22, '#e8d8ff', 'center', 'bold');
    },
  });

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
