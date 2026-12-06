'use strict';
// New games (part 3): Tray Waiter, Pumpkin Patch, Gravity Flip, Domino Run.
(function () {
  const H = MGH;
  const TAU = Math.PI * 2;
  const seeded = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

  // ====================================================================== TRAY WAITER — glide drinks to the tables without sloshing
  const TW = { x0: 60, y0: 150, x1: 1220, y1: 640, cx: 640, cy: 168 };
  const TABLES = [[230, 300], [520, 300], [760, 300], [1050, 300], [230, 520], [520, 520], [760, 520], [1050, 520]].map(([x, y], k) => ({ x, y, k }));
  const DRINKC = ['#ff7a5a', '#7ad8ff', '#a8f07a', '#ffd34d', '#d08aff'];
  const glass = (g, x, y, col, tilt, s = 1) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(220,240,255,0.35)'; g.beginPath(); g.moveTo(-8, -22); g.lineTo(8, -22); g.lineTo(6, 0); g.lineTo(-6, 0); g.closePath(); g.fill();
    g.save(); g.beginPath(); g.moveTo(-8, -22); g.lineTo(8, -22); g.lineTo(6, 0); g.lineTo(-6, 0); g.closePath(); g.clip();
    g.fillStyle = col; g.beginPath(); g.moveTo(-10, 2); g.lineTo(10, 2); g.lineTo(10, -14 + tilt * 6); g.lineTo(-10, -14 - tilt * 6); g.closePath(); g.fill(); g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-8, -22); g.lineTo(-6, 0); g.lineTo(6, 0); g.lineTo(8, -22); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(-6, -20, 2, 14); g.restore();
  };
  MG.def({
    id: 'traywaiter', name: 'Tray Waiter', type: 'Skill', controls: 'Move', dur: 60,
    rows: [['pad', 'Walk — smoothly! Start, stop and turn gently']],
    how: 'Grab drinks at the bar and bring them to waving guests. Sudden starts, stops and bumps slosh your tray — the top drink spills! Gold guests tip +2.',
    wins: 'Most drinks served.',
    init(m, S) {
      S.p = [0, 1, 2, 3].map(i => ({ x: 400 + i * 160, y: 230, vx: 0, vy: 0, tray: [], sl: 0, tilt: { x: 0, y: 0 }, pts: 0, slip: 0, face: 1 }));
      S.tb = TABLES.map(T => ({ T, want: 0, wait: R.range(0.5, 4), gold: false, happy: 0 }));
      S.pud = [];
    },
    update(m, S, dt) {
      S.tb.forEach(Q => { Q.happy = Math.max(0, Q.happy - dt); if (Q.want <= 0) { Q.wait -= dt; if (Q.wait <= 0) { Q.want = R.pick([1, 1, 2]); Q.gold = Math.random() < 0.22; } } });
      S.pud.forEach(p => { p.l -= dt; }); S.pud = S.pud.filter(p => p.l > 0);
      S.p.forEach((P, i) => {
        const a = m.axis(i), wet = S.pud.some(q => dist(q.x, q.y, P.x, P.y) < q.r);
        const tvx = a.x * 250, tvy = a.y * 250, k = wet ? 1.2 : 7, ovx = P.vx, ovy = P.vy;
        P.vx += (tvx - P.vx) * Math.min(1, dt * k); P.vy += (tvy - P.vy) * Math.min(1, dt * k);
        const ax = (P.vx - ovx) / dt, ay = (P.vy - ovy) / dt, acc = Math.hypot(ax, ay);
        P.x = clamp(P.x + P.vx * dt, TW.x0 + 24, TW.x1 - 24); P.y = clamp(P.y + P.vy * dt, TW.y0 + 66, TW.y1 - 10);
        if (Math.abs(P.vx) > 20) P.face = Math.sign(P.vx);
        TABLES.forEach(T => { const d = dist(P.x, P.y, T.x, T.y); if (d < 70 && d > 0) { P.x = T.x + (P.x - T.x) / d * 70; P.y = T.y + (P.y - T.y) / d * 70; } });
        // tray slosh: hard acceleration builds it, more glasses make it touchier
        const n = P.tray.length, sens = 0.55 + n * 0.3;
        if (n) { P.sl += Math.max(0, acc / 1000 - 0.55) * sens * dt * 2.2; P.sl = Math.max(0, P.sl - dt * 0.35); } else P.sl = 0;
        P.tilt.x += (-ax / 2400 - P.tilt.x) * Math.min(1, dt * 8); P.tilt.y += (-ay / 2400 - P.tilt.y) * Math.min(1, dt * 8);
        if (P.sl >= 1) { const c = P.tray.pop(); P.sl = 0.35; S.pud.push({ x: P.x + R.range(-20, 20), y: P.y + R.range(0, 20), r: 34, l: 9, c }); Sfx.bad(); H.burst(P.x, P.y - 70, [c, '#ffffff'], 14, { speed: 160 }); H.pop('SPILL!', P.x, P.y - 110, '#ff8a6a', 22); }
        // bar: top up to 3 glasses
        if (P.y < TW.cy + 100 && Math.abs(P.x - TW.cx) < 260 && P.tray.length < 3) { P.barT = (P.barT || 0) + dt; if (P.barT > 0.35) { P.barT = 0; P.tray.push(R.pick(DRINKC)); if (!m.bot(i)) Sfx.tone(900 + P.tray.length * 120, 0.06, 'triangle', 0.04); } } else P.barT = 0;
        // serve
        S.tb.forEach(Q => { if (Q.want > 0 && P.tray.length && dist(P.x, P.y, Q.T.x, Q.T.y) < 96) { P.tray.pop(); Q.want--; const v = Q.gold ? 3 : 1; P.pts += v; H.pop(`+${v}`, Q.T.x, Q.T.y - 80, m.players[i].color, 26); Sfx.coin(); Q.happy = 1.2; if (Q.want <= 0) { Q.wait = R.range(2, 5); } } });
      });
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const A = S.p[a], B = S.p[b], d = dist(A.x, A.y, B.x, B.y); if (d < 44 && d > 0) { const nx = (B.x - A.x) / d, ny = (B.y - A.y) / d, o = (44 - d) / 2; A.x -= nx * o; A.y -= ny * o; B.x += nx * o; B.y += ny * o;
        const rv = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny; if (rv > 60) { [A, B].forEach(P => { if (P.tray.length) P.sl += rv / 500; }); Sfx.thud(); } } }
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i];
      let T;
      if (P.tray.length === 0 || (P.tray.length < 3 && P.y < TW.cy + 150 && Math.abs(P.x - TW.cx) < 300)) T = { x: TW.cx + (i - 1.5) * 90, y: TW.cy + 80 };
      else { const Q = S.tb.filter(q => q.want > 0).sort((a, b) => (dist(a.T.x, a.T.y, P.x, P.y) - (a.gold ? 200 : 0)) - (dist(b.T.x, b.T.y, P.x, P.y) - (b.gold ? 200 : 0)))[0]; T = Q ? { x: Q.T.x + (P.x < Q.T.x ? -84 : 84), y: Q.T.y } : { x: P.x, y: P.y }; }
      const d = dist(P.x, P.y, T.x, T.y), want = d < 12 ? 0 : Math.min(1, d / 140) * (0.75 + i * 0.05);
      const tx = d > 0 ? (T.x - P.x) / d * want : 0, ty = d > 0 ? (T.y - P.y) / d * want : 0;
      // ease the stick toward the target direction so the tray does not slosh much
      const ease = P.sl > 0.5 ? 2 : 4.5; v.ax = (v.ax || 0) + (tx - (v.ax || 0)) * Math.min(1, dt * ease); v.ay = (v.ay || 0) + (ty - (v.ay || 0)) * Math.min(1, dt * ease);
    },
    score(m, S) { return S.p.map(P => P.pts); },
    fmt(s) { return `${s} served`; },
    hud(m, S, i) { return `🍹 ${S.p[i].pts}`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('tray_bg', b => {
        GX.vfill(b, 0, 40, 1280, 680, ['#3a2a30', '#2a1e24']);
        // checkered café floor
        for (let y = TW.y0; y < TW.y1; y += 40) for (let x = TW.x0; x < TW.x1; x += 40) { b.fillStyle = ((x - TW.x0) / 40 + (y - TW.y0) / 40) % 2 ? '#f2e8d8' : '#c85a4a'; b.fillRect(x, y, 40, 40); }
        b.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = TW.y0; y < TW.y1; y += 40) b.fillRect(TW.x0, y, TW.x1 - TW.x0, 2);
        b.strokeStyle = '#5a3a2a'; b.lineWidth = 10; b.strokeRect(TW.x0 - 5, TW.y0 - 5, TW.x1 - TW.x0 + 10, TW.y1 - TW.y0 + 10);
        // back wall with shelves of bottles
        GX.vfill(b, TW.x0, 40, TW.x1 - TW.x0, 110, ['#6a3a2a', '#4a2a1e']);
        for (let x = TW.x0 + 20; x < TW.x1 - 20; x += 26) { const c = ['#4a9a6a', '#a84a3a', '#d8a840', '#5a6ab8'][Math.floor(H.hash(x) * 4)]; b.fillStyle = c; H.rr(b, x, 70, 14, 34, 4); b.fill(); b.fillRect(x + 4, 60, 6, 12); }
        b.fillStyle = '#3a2418'; b.fillRect(TW.x0, 104, TW.x1 - TW.x0, 8);
        // bar counter
        const gr = b.createLinearGradient(0, 138, 0, 200); gr.addColorStop(0, '#a86a3a'); gr.addColorStop(1, '#6a3e22'); b.fillStyle = gr; H.rr(b, TW.cx - 250, 138, 500, 56, 14); b.fill(); b.fillStyle = '#c8885a'; H.rr(b, TW.cx - 254, 132, 508, 16, 8); b.fill();
        // tables
        TABLES.forEach(T => { b.fillStyle = 'rgba(0,0,0,0.25)'; b.beginPath(); b.ellipse(T.x + 6, T.y + 10, 58, 50, 0, 0, TAU); b.fill(); b.fillStyle = '#fff'; b.beginPath(); b.arc(T.x, T.y, 54, 0, TAU); b.fill(); b.strokeStyle = '#e0d4c4'; b.lineWidth = 3; b.stroke(); b.fillStyle = '#e85a5a'; b.beginPath(); b.arc(T.x, T.y, 20, 0, TAU); b.fill(); b.fillStyle = '#fff'; b.fillRect(T.x - 2, T.y - 20, 4, 40); b.fillRect(T.x - 20, T.y - 2, 40, 4); });
        // plants
        [[TW.x0 + 30, TW.y1 - 30], [TW.x1 - 30, TW.y1 - 30]].forEach(([x, y]) => { b.fillStyle = '#8a4a2a'; H.rr(b, x - 18, y - 10, 36, 30, 6); b.fill(); for (let k = 0; k < 7; k++) { b.fillStyle = k % 2 ? '#3a9a4a' : '#5ab85a'; b.beginPath(); b.ellipse(x + Math.cos(k) * 14, y - 22 - Math.sin(k * 2) * 6, 10, 20, k, 0, TAU); b.fill(); } });
      }));
      // drinks waiting on the bar
      for (let k = 0; k < 7; k++) glass(g, TW.cx - 200 + k * 66, 160, DRINKC[k % 5], Math.sin(t * 2 + k) * 0.1, 0.9);
      H.text(g, 'BAR', TW.cx, 128, 14, '#ffe0b0', 'center', 'bold');
      S.pud.forEach(p => { g.fillStyle = p.c; g.globalAlpha = Math.min(0.5, p.l / 4); g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * 0.6, 0, 0, TAU); g.fill(); g.globalAlpha = 1; });
      // guests
      S.tb.forEach((Q, k) => { const T = Q.T, wave = Q.want > 0, x = T.x + (k % 2 ? 44 : -44), y = T.y - 10;
        Char.npc(g, x, y + 30, 20, ['host', 'chef', 'sensei', 'grump'][k % 4], { mood: Q.happy > 0 ? 'cheer' : wave ? 'happy' : 'sleepy', t });
        if (wave) { const bob = Math.sin(t * 6 + k) * 3; g.fillStyle = Q.gold ? '#ffd34d' : '#fff'; H.rr(g, x - 26, y - 92 + bob, 52, 34, 12); g.fill(); g.beginPath(); g.moveTo(x - 6, y - 59 + bob); g.lineTo(x, y - 50 + bob); g.lineTo(x + 6, y - 59 + bob); g.fill();
          H.text(g, `🍹${Q.want > 1 ? '×2' : ''}${Q.gold ? '⭐' : ''}`, x, y - 68 + bob, 16, '#3a2a2a', 'center', 'bold'); } });
      // waiters, back to front
      [0, 1, 2, 3].sort((a, b) => S.p[a].y - S.p[b].y).forEach(i => { const P = S.p[i], walk = Math.hypot(P.vx, P.vy) > 30 ? 1 : 0;
        H.av(g, m, i, P.x, P.y, 22, P.sl > 0.6 ? 'nervous' : 'happy', { walk, look: { x: P.face, y: 0 } });
        // tray held high, tipping with the slosh
        const tx = P.x + P.face * 22, ty = P.y - 60, ang = clamp(P.tilt.x * 0.5, -0.4, 0.4) + Math.sin(t * 18) * P.sl * 0.12;
        g.save(); g.translate(tx, ty); g.rotate(ang); g.fillStyle = '#b8c0c8'; g.beginPath(); g.ellipse(0, 0, 26, 7, 0, 0, TAU); g.fill(); g.strokeStyle = '#8a929a'; g.lineWidth = 2; g.stroke();
        P.tray.forEach((c, k) => glass(g, -14 + k * 14, -2, c, ang * 3 + P.tilt.y * 0.3, 0.8)); g.restore();
        // slosh meter
        if (P.tray.length) { g.fillStyle = 'rgba(0,0,0,0.55)'; H.rr(g, P.x - 24, P.y + 8, 48, 8, 4); g.fill(); g.fillStyle = P.sl > 0.7 ? '#ff6a5a' : P.sl > 0.4 ? '#ffd34d' : '#7ae07a'; H.rr(g, P.x - 23, P.y + 9, 46 * Math.min(1, P.sl), 6, 3); g.fill(); } });
      // scores
      S.p.forEach((P, i) => { const x = 160 + i * 320; g.fillStyle = 'rgba(20,10,14,0.8)'; H.rr(g, x - 110, 662, 220, 40, 14); g.fill(); g.strokeStyle = m.players[i].color; g.lineWidth = 2; g.stroke(); H.text(g, `${m.players[i].name}  🍹${P.pts}`, x, 689, 19, m.players[i].color, 'center', 'bold'); });
      g.fillStyle = 'rgba(20,10,14,0.8)'; H.rr(g, 1130, 52, 120, 40, 14); g.fill(); H.text(g, `⏱ ${Math.ceil(Math.max(0, 60 - t))}`, 1190, 80, 20, '#fff', 'center', 'bold');
    },
  });

  // ====================================================================== PUMPKIN PATCH — water, wait, and pick them at their ripest
  const PC = 6, PR = 3, PW = 170, PH = 128, PX0 = 215, PY0 = 230;
  const plotXY = k => ({ x: PX0 + (k % PC) * PW, y: PY0 + Math.floor(k / PC) * PH });
  const WELL = { x: 640, y: 640 };
  const pumpkin = (g, x, y, s, col, rot, t, gold) => {
    if (s <= 0.02) return;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(0, 4, 34 * s, 9 * s, 0, 0, TAU); g.fill();
    const r = 30 * s; const base = gold ? '#ffd030' : col;
    for (let k = -2; k <= 2; k++) { const gr = g.createRadialGradient(k * r * 0.3 - r * 0.2, -r * 0.9, 2, k * r * 0.3, -r * 0.6, r); gr.addColorStop(0, Char.shade(base, 0.3)); gr.addColorStop(1, Char.shade(base, -0.25)); g.fillStyle = gr; g.beginPath(); g.ellipse(k * r * 0.32, -r * 0.7, r * (0.52 - Math.abs(k) * 0.06), r * 0.72, 0, 0, TAU); g.fill(); }
    if (rot > 0) { g.fillStyle = `rgba(70,60,40,${rot * 0.7})`; g.beginPath(); g.ellipse(-r * 0.2, -r * 0.6, r * 0.7, r * 0.5, 0.3, 0, TAU); g.fill(); }
    g.fillStyle = '#5a7a2a'; H.rr(g, -3 * s, -r * 1.45 - 10 * s, 7 * s, 14 * s, 2); g.fill();
    g.strokeStyle = '#4a9a3a'; g.lineWidth = 2.5 * s; g.beginPath(); g.moveTo(2 * s, -r * 1.4); g.quadraticCurveTo(16 * s, -r * 1.7, 14 * s, -r * 1.2); g.stroke();
    if (gold) { const sp = (t * 2) % 1; g.fillStyle = `rgba(255,255,220,${1 - sp})`; H.star(g, r * 0.6, -r * 1.2 - sp * 10, 5, '#fff8c0'); }
    g.restore();
  };
  MG.def({
    id: 'pumpkinpatch', name: 'Pumpkin Patch', type: 'Arena', controls: 'Move + A & B', dur: 60,
    rows: [['pad', 'Walk the patch'], ['a', 'Pick the pumpkin you stand on'], ['b', 'Water it (grows faster) — refill at the well']],
    how: 'Pick pumpkins (A) when big and ORANGE: 3 pts. Too early = 1, rotten = 0. B waters a plant to speed it up. Shoo crows away! Golden = 8.',
    wins: 'Most pumpkin points.',
    init(m, S) {
      S.pl = [...Array(PC * PR)].map((_, k) => ({ k, g: R.range(0, 0.7), wet: 0, gold: false, crow: null, peck: 0 }));
      S.p = [0, 1, 2, 3].map(i => ({ x: 260 + i * 250, y: 600, vx: 0, vy: 0, can: 1, pts: 0, face: 1, act: 0, hold: null, holdT: 0 }));
      S.crowT = 4; S.crows = [];
    },
    update(m, S, dt) {
      S.pl.forEach(Pl => { const rate = Pl.wet > 0 ? 0.16 : 0.055; Pl.wet = Math.max(0, Pl.wet - dt); Pl.g += dt * rate * (Pl.g > 1 ? 0.6 : 1); });
      S.crowT -= dt; if (S.crowT <= 0) { S.crowT = R.range(3.5, 6); const ripe = S.pl.filter(Pl => Pl.g > 0.7 && Pl.g < 1.4 && !Pl.crow); if (ripe.length) { const Pl = R.pick(ripe), q = plotXY(Pl.k), sx = R.pick([-60, 1340]); const C = { Pl, x: sx, y: q.y - 200, st: 'in', t: 0 }; Pl.crow = C; S.crows.push(C); } }
      S.crows.forEach(C => { const q = plotXY(C.Pl.k); C.t += dt;
        if (C.st === 'in') { const d = dist(C.x, C.y, q.x + 26, q.y - 40); if (d < 8) C.st = 'peck'; else { C.x += (q.x + 26 - C.x) / d * 260 * dt; C.y += (q.y - 40 - C.y) / d * 260 * dt; } }
        else if (C.st === 'peck') { C.Pl.peck = Math.min(1, C.Pl.peck + dt / 6); }
        else { C.y -= 300 * dt; C.x += C.dir * 260 * dt; }
        if (C.st !== 'out' && S.p.some(P => dist(P.x, P.y, q.x, q.y) < 90)) { C.st = 'out'; C.dir = C.x < 640 ? -1 : 1; C.Pl.crow = null; Sfx.tone(700, 0.08, 'square', 0.03, -200); } });
      S.crows = S.crows.filter(C => C.y > -100);
      S.p.forEach((P, i) => {
        const a = m.axis(i); P.vx += (a.x * 270 - P.vx) * Math.min(1, dt * 10); P.vy += (a.y * 270 - P.vy) * Math.min(1, dt * 10);
        P.x = clamp(P.x + P.vx * dt, 70, 1210); P.y = clamp(P.y + P.vy * dt, 170, 690); if (Math.abs(P.vx) > 20) P.face = Math.sign(P.vx);
        P.act = Math.max(0, P.act - dt);
        if (dist(P.x, P.y, WELL.x, WELL.y) < 80 && P.can < 1) { P.can = Math.min(1, P.can + dt * 0.8); }
        const k = S.pl.findIndex(Pl => { const q = plotXY(Pl.k); return Math.abs(P.x - q.x) < PW / 2 - 6 && Math.abs(P.y - q.y) < PH / 2 - 4; }), Pl = S.pl[k];
        P.on = Pl || null;
        if (Pl && m.pressed(i, 'a') && Pl.g > 0.25) { const q = plotXY(Pl.k), ripe = Pl.g >= 0.85 && Pl.g < 1.35, rotten = Pl.g >= 1.6;
          let v = rotten ? 0 : ripe ? (Pl.gold ? 8 : 3) : 1; if (Pl.peck > 0.5 && v > 1) v -= 1; P.pts += v; P.act = 0.3; P.wat = false;
          H.pop(v ? `+${v}` : 'rotten!', q.x, q.y - 60, v >= 3 ? '#ffb040' : '#c8c0a0', v >= 3 ? 30 : 20); if (v >= 3) Sfx.coin(); else Sfx.click();
          H.burst(q.x, q.y - 20, ['#ff9a30', '#ffd080', '#6a9a3a'], 12, { speed: 140 });
          if (Pl.crow) { Pl.crow.st = 'out'; Pl.crow.dir = 1; } Object.assign(Pl, { g: 0, wet: 0, gold: Math.random() < 0.1, crow: null, peck: 0 }); }
        if (Pl && m.pressed(i, 'b') && P.can >= 0.2 && Pl.g < 1) { P.can -= 0.2; Pl.wet = 6; P.act = 0.5; P.wat = true; if (!m.bot(i)) Sfx.tone(400, 0.15, 'sine', 0.04, 200); }
      });
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = v.b = false; v.ax = v.ay = 0;
      P.think = (P.think || 0) - dt;
      if (P.think <= 0 || !P.tgt) { P.think = R.range(0.5, 1);
        const others = S.p.filter((Q, j) => j !== i && Q.tgt).map(Q => Q.tgt);
        const val = Pl => { const q = plotXY(Pl.k), d = dist(q.x, q.y, P.x, P.y) / 260; const eta = Math.max(0, 0.9 - Pl.g) / (Pl.wet > 0 ? 0.16 : 0.055); return (Pl.gold ? 6 : 3) - d - eta * 0.8 - (others.includes(Pl) ? 2 : 0) - (Pl.g >= 1.35 ? 4 : 0); };
        P.tgt = S.pl.slice().sort((a, b) => val(b) - val(a))[0]; P.mode = P.can < 0.2 && Math.random() < 0.5 ? 'well' : 'go'; }
      const T = P.mode === 'well' ? WELL : plotXY(P.tgt.k), d = dist(P.x, P.y, T.x, T.y + 10);
      if (d > 14) { v.ax = (T.x - P.x) / d; v.ay = (T.y + 10 - P.y) / d; }
      if (P.mode === 'well' && P.can >= 0.99) P.think = 0;
      if (P.on && P.on === P.tgt) { const Pl = P.on; if (Pl.g >= 0.88 && Pl.g < 1.3) { v.a = !m.prev[i].a; P.think = 0; } else if (Pl.g < 0.75 && Pl.wet <= 0 && P.can >= 0.2) v.b = !m.prev[i].b; }
    },
    score(m, S) { return S.p.map(P => P.pts); },
    fmt(s) { return `${s} pts`; },
    hud(m, S, i) { const P = S.p[i]; return `🎃 ${P.pts} · 💧${Math.floor(P.can * 5)}`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('pumpkin_bg', b => {
        GX.vfill(b, 0, 40, 1280, 120, ['#f0a060', '#f8c888']);
        b.fillStyle = '#d07a4a'; b.beginPath(); b.moveTo(0, 160); for (let x = 0; x <= 1280; x += 40) b.lineTo(x, 130 - Math.sin(x / 140) * 20 - H.hash(x) * 10); b.lineTo(1280, 160); b.fill();
        b.fillStyle = '#fff4d0'; b.beginPath(); b.arc(1080, 90, 30, 0, TAU); b.fill();
        GX.vfill(b, 0, 150, 1280, 570, ['#8ab84a', '#6a9a3a']);
        for (let k = 0; k < 1400; k++) { b.fillStyle = k % 2 ? 'rgba(40,80,20,0.18)' : 'rgba(200,230,120,0.2)'; b.fillRect(H.hash(k * 3) * 1280, 150 + H.hash(k * 7) * 570, 2, 5); }
        // tilled plots
        for (let k = 0; k < PC * PR; k++) { const q = plotXY(k); b.fillStyle = '#6a4228'; H.rr(b, q.x - PW / 2 + 8, q.y - PH / 2 + 8, PW - 16, PH - 16, 18); b.fill(); for (let r = 0; r < 4; r++) { b.fillStyle = 'rgba(40,20,10,0.35)'; b.fillRect(q.x - PW / 2 + 18, q.y - PH / 2 + 22 + r * 24, PW - 36, 5); } }
        // fence
        b.fillStyle = '#c8a06a'; for (let x = 10; x < 1280; x += 46) { H.rr(b, x, 150, 12, 46, 3); b.fill(); } b.fillRect(0, 160, 1280, 8); b.fillRect(0, 182, 1280, 8);
        // well
        b.fillStyle = '#8a8a96'; b.beginPath(); b.ellipse(WELL.x, WELL.y, 56, 26, 0, 0, TAU); b.fill(); b.fillStyle = '#2a4a8a'; b.beginPath(); b.ellipse(WELL.x, WELL.y - 4, 40, 16, 0, 0, TAU); b.fill();
        b.fillStyle = '#6a4a2a'; b.fillRect(WELL.x - 50, WELL.y - 80, 8, 76); b.fillRect(WELL.x + 42, WELL.y - 80, 8, 76); b.fillStyle = '#a84a3a'; b.beginPath(); b.moveTo(WELL.x - 66, WELL.y - 76); b.lineTo(WELL.x, WELL.y - 110); b.lineTo(WELL.x + 66, WELL.y - 76); b.fill();
        // scarecrow corner
        b.fillStyle = '#6a4a2a'; b.fillRect(60, 250, 6, 160); b.fillRect(30, 290, 66, 6); b.fillStyle = '#e8c860'; b.beginPath(); b.arc(63, 262, 18, 0, TAU); b.fill(); b.fillStyle = '#4a6ab0'; b.fillRect(44, 282, 38, 44);
      }));
      // vines + pumpkins
      S.pl.forEach(Pl => { const q = plotXY(Pl.k), gr = Math.min(1, Pl.g), ripe = Pl.g >= 0.85 && Pl.g < 1.35, rot = clamp((Pl.g - 1.35) / 0.3, 0, 1);
        if (Pl.wet > 0) { g.fillStyle = 'rgba(40,30,60,0.35)'; H.rr(g, q.x - PW / 2 + 10, q.y - PH / 2 + 10, PW - 20, PH - 20, 16); g.fill(); }
        g.strokeStyle = '#4a8a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(q.x - 60, q.y + 20); g.quadraticCurveTo(q.x - 20, q.y - 10, q.x, q.y + 30); g.quadraticCurveTo(q.x + 30, q.y + 50, q.x + 62, q.y + 18); g.stroke();
        for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#5aa83a' : '#4a9a2a'; g.beginPath(); g.ellipse(q.x - 50 + k * 34, q.y + 22 + (k % 2) * 10, 13, 9, k, 0, TAU); g.fill(); }
        const col = gr < 0.6 ? '#8ac84a' : gr < 0.85 ? '#e8c040' : '#ff8a1a';
        pumpkin(g, q.x, q.y + 30, 0.35 + gr * 0.75, col, rot, t, Pl.gold && ripe);
        if (ripe && !Pl.gold) { const s = 0.5 + 0.5 * Math.sin(t * 5 + Pl.k); g.fillStyle = `rgba(255,240,180,${0.5 * s})`; H.star(g, q.x + 30, q.y - 30, 5, '#fff4c0'); }
        if (Pl.wet > 0) for (let k = 0; k < 3; k++) { const ph = (t * 1.5 + k / 3) % 1; g.fillStyle = `rgba(120,190,255,${1 - ph})`; g.beginPath(); g.arc(q.x - 40 + k * 40, q.y - 30 + ph * 40, 3, 0, TAU); g.fill(); }
        // ripeness gauge
        const w = 90; g.fillStyle = 'rgba(0,0,0,0.45)'; H.rr(g, q.x - w / 2, q.y + PH / 2 - 20, w, 8, 4); g.fill(); g.fillStyle = 'rgba(120,255,120,0.55)'; g.fillRect(q.x - w / 2 + w * 0.85 / 1.6, q.y + PH / 2 - 19, w * 0.5 / 1.6, 6);
        g.fillStyle = Pl.g >= 1.35 ? '#8a7a5a' : ripe ? '#ff9a30' : '#e8e8a0'; g.fillRect(q.x - w / 2 + 1, q.y + PH / 2 - 19, Math.min(w - 2, w * Pl.g / 1.6), 6); });
      // crows
      S.crows.forEach(C => { const flap = C.st === 'peck' ? 0 : Math.sin(t * 22) * 0.8, s = C.st === 'out' ? -1 : 1, fx = C.x < plotXY(C.Pl.k).x ? 1 : -1;
        g.save(); g.translate(C.x, C.y + (C.st === 'peck' ? Math.abs(Math.sin(t * 9)) * 6 : 0)); g.scale(fx, 1);
        g.fillStyle = '#2a2a36'; g.beginPath(); g.ellipse(0, 0, 20, 13, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(14, -10, 10, 0, TAU); g.fill();
        g.fillStyle = '#3a3a48'; g.beginPath(); g.moveTo(-4, -4); g.lineTo(-26, -10 - flap * 18); g.lineTo(-6, 6); g.fill();
        g.fillStyle = '#ffb030'; g.beginPath(); g.moveTo(22, -12); g.lineTo(32, -8); g.lineTo(22, -5); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(17, -13, 3.5, 0, TAU); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(18, -13, 2, 0, TAU); g.fill();
        g.restore(); });
      // farmers
      [0, 1, 2, 3].sort((a, b) => S.p[a].y - S.p[b].y).forEach(i => { const P = S.p[i], walk = Math.hypot(P.vx, P.vy) > 30 ? 1 : 0;
        if (P.on) { const q = plotXY(P.on.k); g.strokeStyle = m.players[i].color; g.lineWidth = 3; g.setLineDash([8, 6]); H.rr(g, q.x - PW / 2 + 6, q.y - PH / 2 + 6, PW - 12, PH - 12, 18); g.stroke(); g.setLineDash([]); }
        // the watering can hangs from the near glove; it tips forward to pour while watering
        const pour = P.act > 0.2 && P.wat;
        H.av(g, m, i, P.x, P.y, 22, P.act > 0 ? 'cheer' : 'happy', { walk, look: { x: P.face, y: 0.2 }, holdPose: pour ? 'carry' : 'side', hold: (q, h) => {
          q.rotate(pour ? -0.75 : 0);
          const s = h / 22; q.scale(s, s);
          // handle arching over the glove, body hanging below it, spout reaching forward (-x)
          q.strokeStyle = '#3a6aa8'; q.lineWidth = 3.5; q.beginPath(); q.arc(0, 4, 9, Math.PI * 1.05, Math.PI * 1.95); q.stroke();
          const bg = q.createLinearGradient(-12, 0, 14, 0); bg.addColorStop(0, '#8ac4f4'); bg.addColorStop(0.5, '#5a9ad8'); bg.addColorStop(1, '#3a6aa8');
          q.fillStyle = bg; H.rr(q, -12, 4, 24, 22, 5); q.fill(); q.fillStyle = 'rgba(255,255,255,0.35)'; q.fillRect(-9, 7, 4, 15);
          q.strokeStyle = '#4a82c0'; q.lineWidth = 4; q.lineCap = 'round'; q.beginPath(); q.moveTo(-11, 20); q.lineTo(-26, 6); q.stroke();
          q.fillStyle = '#3a6aa8'; q.beginPath(); q.ellipse(-27, 5, 3.5, 5, -0.8, 0, TAU); q.fill();
          q.fillStyle = 'rgba(120,200,255,0.9)'; q.fillRect(-11, 4 + 22 * (1 - P.can), 22, 2);
        } });
        if (pour) { const hd = 22 * 1.6 * 0.7, sx = P.x + P.face * hd * 1.9, sy = P.y - hd * 0.35; for (let k = 0; k < 5; k++) { const ph = (t * 3 + k / 5) % 1; g.fillStyle = `rgba(120,190,255,${0.9 - ph * 0.7})`; g.beginPath(); g.arc(sx + P.face * ph * 10 + (k - 2) * 2, sy + ph * 46, 2.4, 0, TAU); g.fill(); } }
        g.fillStyle = 'rgba(0,0,0,0.5)'; H.rr(g, P.x - 20, P.y + 8, 40, 7, 3); g.fill(); g.fillStyle = '#6ac0ff'; H.rr(g, P.x - 19, P.y + 9, 38 * P.can, 5, 2); g.fill(); });
      S.p.forEach((P, i) => { const x = 140 + i * 160 + (i >= 2 ? 360 : 0); g.fillStyle = 'rgba(40,24,10,0.75)'; H.rr(g, x - 70, 52, 140, 36, 12); g.fill(); g.strokeStyle = m.players[i].color; g.lineWidth = 2; g.stroke(); H.text(g, `${m.players[i].name.slice(0, 7)} ${P.pts}`, x, 77, 17, m.players[i].color, 'center', 'bold'); });
      g.fillStyle = 'rgba(40,24,10,0.75)'; H.rr(g, 590, 52, 100, 36, 12); g.fill(); H.text(g, `⏱ ${Math.ceil(Math.max(0, 60 - t))}`, 640, 77, 19, '#fff', 'center', 'bold');
    },
  });

  // ====================================================================== GRAVITY FLIP — run on the floor or the ceiling, dodge the spikes
  const GF = { len: 9200, lane: 160, inner: 118, top: 60, px: 320, spd: 330, gr: 2700, r: 15 };
  const makeCourse = rnd => { const H2 = []; let x = 700; let lastSide = 0;
    while (x < GF.len - 500) { const kind = rnd(); const side = rnd() < 0.5 ? 0 : 1, w = 70 + Math.floor(rnd() * 3) * 40;
      if (kind < 0.55) H2.push({ x, w, side, t: 'spike' }); else if (kind < 0.85) H2.push({ x, w: w + 30, side, t: 'gap' }); else { H2.push({ x, w: 60, side, t: 'spike' }); H2.push({ x: x + 240, w: 60, side: 1 - side, t: 'spike' }); x += 240; }
      lastSide = side; x += 300 + Math.floor(rnd() * 4) * 70; }
    const boosts = []; for (let bx = 1000; bx < GF.len - 600; bx += 900 + Math.floor(rnd() * 3) * 200) boosts.push({ x: bx, side: rnd() < 0.5 ? 0 : 1 });
    return { hz: H2, boosts }; };
  MG.def({
    id: 'gravityflip', name: 'Gravity Flip', type: 'Race', controls: '1 button', dur: 0,
    rows: [['a', 'Flip gravity: run on the floor or the ceiling']],
    how: 'You run on your own. A flips gravity: run on the ceiling or back down. Dodge spikes and holes, grab arrows for speed. First to the flag!',
    wins: 'First to the finish flag.',
    init(m, S) {
      S.c = makeCourse(seeded(Math.floor(Math.random() * 1e9)));
      S.p = [0, 1, 2, 3].map(i => ({ x: 120, y: 0, vy: 0, side: 0, ground: true, spd: GF.spd, stun: 0, fin: 0, boost: 0, flipT: 0, used: {} }));
      S.nfin = 0;
    },
    surfAt(S, x, side) { return !S.c.hz.some(h => h.t === 'gap' && h.side === side && x > h.x && x < h.x + h.w); },
    update(m, S, dt) {
      S.p.forEach((P, i) => {
        if (P.fin) { P.x += 120 * dt; return; }
        P.stun = Math.max(0, P.stun - dt); P.boost = Math.max(0, P.boost - dt); P.flipT = Math.max(0, P.flipT - dt);
        const target = P.stun > 0 ? 60 : GF.spd * (P.boost > 0 ? 1.4 : 1); P.spd += (target - P.spd) * Math.min(1, dt * 3);
        P.x += P.spd * dt;
        if (m.pressed(i, 'a') && P.ground && P.stun <= 0) { P.side = 1 - P.side; P.ground = false; P.flipT = 0.3; if (!m.bot(i)) Sfx.tone(P.side ? 760 : 520, 0.08, 'sine', 0.05, P.side ? 300 : -300); }
        // y measured from the floor (0) up to the ceiling (inner - 2r)
        const top = GF.inner - GF.r * 2, dir = P.side ? 1 : -1;
        P.vy += dir * GF.gr * dt; P.y += P.vy * dt;
        const land = P.side ? P.y >= top : P.y <= 0;
        if (land && this.surfAt(S, P.x, P.side)) { P.y = P.side ? top : 0; P.vy = 0; if (!P.ground) { P.ground = true; } }
        else P.ground = false;
        if ((P.side === 0 && P.y < -70) || (P.side === 1 && P.y > top + 70)) { // fell through a hole
          const back = Math.max(120, P.x - 320); P.x = back; P.y = P.side ? top : 0; P.vy = 0; P.stun = 0.6; P.spd = 60; P.ground = true;
          if (!this.surfAt(S, P.x, P.side)) P.side = 1 - P.side, P.y = P.side ? top : 0; if (!m.bot(i)) Sfx.bad(); }
        S.c.hz.forEach((h, k) => { if (h.t !== 'spike' || P.used['s' + k]) return; const onSide = h.side ? P.y > top - 26 : P.y < 26; if (onSide && P.x + GF.r > h.x && P.x - GF.r < h.x + h.w) { P.used['s' + k] = true; P.stun = 0.9; P.spd = 40; Sfx.thud(); H.shake(3); } });
        S.c.boosts.forEach((b, k) => { if (P.used['b' + k]) return; const onSide = b.side ? P.y > top - 30 : P.y < 30; if (onSide && Math.abs(P.x - b.x) < 24) { P.used['b' + k] = true; P.boost = 1.6; if (!m.bot(i)) Sfx.whoosh(false); } });
        if (P.x >= GF.len) { P.fin = ++S.nfin; Sfx.crowd('cheer'); }
      });
      if (S.nfin >= 4 || (S.nfin >= 1 && m.t > 80)) m.finish(this.score(m, S));
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = false; if (P.fin || !P.ground || P.stun > 0) return;
      P.react = (P.react || 0) - dt; if (P.react > 0) return;
      const look = 90 + i * 12 + P.spd * 0.08, ahead = x => S.c.hz.filter(h => h.x + h.w > P.x - 10 && h.x < x);
      const danger = ahead(P.x + look).some(h => h.side === P.side);
      if (danger) { const land = P.x + 80, other = 1 - P.side; const safe = !S.c.hz.some(h => h.side === other && land + 40 > h.x && land - 40 < h.x + h.w);
        if (safe && Math.random() < 0.94) v.a = true; P.react = R.range(0.08, 0.2); }
      else { const b = S.c.boosts.find((bb, k) => !P.used['b' + k] && bb.x > P.x + 70 && bb.x < P.x + 140 && bb.side !== P.side); if (b && !ahead(P.x + 300).some(h => h.side !== P.side)) { v.a = true; P.react = 0.3; } }
    },
    score(m, S) { return S.p.map(P => P.fin ? 10000 - P.fin * 100 : Math.min(9000, P.x) / 10); },
    fmt(s) { return s > 9000 ? ['', '1st', '2nd', '3rd', '4th'][Math.round((10000 - s) / 100)] : `${Math.round(s / (GF.len / 1000))}%`; },
    hud(m, S, i) { const P = S.p[i]; return P.fin ? `🏁 ${['', '1st', '2nd', '3rd', '4th'][P.fin]}` : `🔄 ${Math.floor(P.x / GF.len * 100)}%`; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = '#0a0818'; g.fillRect(0, 40, 1280, 680);
      S.p.forEach((P, i) => {
        const y0 = GF.top + i * GF.lane + 20, col = m.players[i].color, cam = P.x - GF.px, fl = y0 + 8, ce = y0 + 8 + GF.inner, top = GF.inner - GF.r * 2;
        // lane frame: ceiling at fl, floor at ce
        g.save(); g.beginPath(); g.rect(0, y0, 1280, GF.lane - 10); g.clip();
        const gr = g.createLinearGradient(0, y0, 0, y0 + GF.lane); gr.addColorStop(0, '#1a1438'); gr.addColorStop(0.5, '#2a1e50'); gr.addColorStop(1, '#1a1438'); g.fillStyle = gr; g.fillRect(0, y0, 1280, GF.lane - 10);
        // parallax stars and pillars
        for (let k = 0; k < 40; k++) { const x = ((H.hash(k + i * 50) * 2000 - cam * 0.3) % 1280 + 1280) % 1280; g.fillStyle = 'rgba(200,200,255,0.4)'; g.fillRect(x, fl + 10 + H.hash(k * 3) * (GF.inner - 20), 2, 2); }
        for (let k = 0; k < 8; k++) { const x = ((k * 260 - cam * 0.6) % 2080 + 2080) % 2080 - 200; g.fillStyle = 'rgba(120,90,200,0.12)'; g.fillRect(x, fl, 40, GF.inner); }
        // surfaces with gaps
        const seg = (side, yy) => { let x = Math.floor(cam / 40) * 40; for (; x < cam + 1320; x += 40) { if (!this.surfAt(S, x + 20, side)) continue; const sx = x - cam; g.fillStyle = side ? '#5a4aa8' : '#5a4aa8'; g.fillRect(sx, side ? yy - 10 : yy, 40, 10); g.fillStyle = col; g.globalAlpha = 0.6; g.fillRect(sx, side ? yy - 2 : yy, 40, 2); g.globalAlpha = 1; } };
        seg(1, fl + 2); seg(0, ce - 2);
        // hazards
        S.c.hz.forEach(h => { const sx = h.x - cam; if (sx > 1300 || sx + h.w < -20) return;
          if (h.t === 'spike') { const yy = h.side ? fl : ce; g.fillStyle = '#e8e8f8'; for (let x = sx; x < sx + h.w - 2; x += 14) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 7, yy + (h.side ? 22 : -22)); g.lineTo(x + 14, yy); g.fill(); } g.fillStyle = 'rgba(255,80,120,0.6)'; g.fillRect(sx, h.side ? yy : yy - 3, h.w, 3); }
          else { const yy = h.side ? fl : ce; g.fillStyle = '#05030c'; g.fillRect(sx, h.side ? yy - 12 : yy - 2, h.w, 14); g.strokeStyle = 'rgba(255,80,120,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, h.side ? yy + 2 : yy - 2); g.lineTo(sx + h.w, h.side ? yy + 2 : yy - 2); g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); } });
        S.c.boosts.forEach((b, k) => { const sx = b.x - cam; if (sx < -30 || sx > 1310 || P.used['b' + k]) return; const yy = b.side ? fl + 22 : ce - 22; H.glow(g, sx, yy, 22, 'rgba(120,255,200,0.5)'); g.fillStyle = '#9affd8'; g.beginPath(); g.moveTo(sx + 12, yy); g.lineTo(sx - 6, yy - 10); g.lineTo(sx - 6, yy + 10); g.fill(); });
        // finish flag
        const fx = GF.len - cam; if (fx < 1320) { for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) { g.fillStyle = (r + c) % 2 ? '#111' : '#fff'; g.fillRect(fx + c * 10, fl + r * (GF.inner / 6), 10, GF.inner / 6); } }
        // the runner (upside down on the ceiling)
        const flipA = P.flipT > 0 ? (P.side ? 1 - P.flipT / 0.3 : P.flipT / 0.3) : P.side, py = ce - 25 - P.y * (68 / (GF.inner - GF.r * 2));
        // the flip is a somersault around the body centre: the runner turns over, never squashes
        g.save(); g.translate(GF.px, py); g.rotate(Math.PI * flipA); if (flipA > 0.5) g.scale(-1, 1);
        if (P.boost > 0) { g.fillStyle = 'rgba(120,255,200,0.35)'; for (let k = 1; k < 5; k++) { g.beginPath(); g.arc((flipA > 0.5 ? 1 : -1) * -k * 12, 0, 12 - k * 2, 0, TAU); g.fill(); } }
        H.av(g, m, i, 0, 0, 15, P.stun > 0 ? 'hurt' : P.fin ? 'cheer' : 'determined', { walk: P.ground ? 1 : 0, look: { x: 1, y: 0 } });
        g.restore();
        if (P.stun > 0) { for (let k = 0; k < 3; k++) { const a = t * 8 + k * 2.1; H.star(g, GF.px + Math.cos(a) * 18, py - 26 * (P.side ? -1 : 1) + Math.sin(a) * 5, 5, '#ffe680'); } }
        g.restore();
        // progress + name strip
        g.fillStyle = 'rgba(0,0,0,0.55)'; H.rr(g, 10, y0 + 4, 150, 24, 10); g.fill(); H.text(g, m.players[i].name.slice(0, 9), 20, y0 + 22, 15, col, 'left', 'bold');
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(180, y0 + GF.lane - 16, 1080, 4); S.p.forEach((Q, j) => { g.fillStyle = m.players[j].color; g.globalAlpha = j === i ? 1 : 0.35; g.beginPath(); g.arc(180 + 1080 * Math.min(1, Q.x / GF.len), y0 + GF.lane - 14, j === i ? 6 : 4, 0, TAU); g.fill(); g.globalAlpha = 1; });
        if (P.fin) H.text(g, ['', '1st!', '2nd', '3rd', '4th'][P.fin], 640, y0 + 80, 40, '#ffe680', 'center', 'bold');
      });
    },
  });

  // ====================================================================== DOMINO RUN — build your chain to the bell, then knock it over when YOU choose
  // a domino only knocks the next one if the gap is shorter than its own height (38); on the thick rugs it must be much closer.
  // Nobody tells you when a gap is too wide — judge it by eye, then push (Y). The first chains to ring the bell earn the most.
  const DR = { x0: 150, x1: 1150, lane: 150, top: 80, min: 14, max: 36, rugMax: 22, supply: 42, build: 45, bell: [10, 6, 3, 1] };
  MG.def({
    id: 'dominorun', name: 'Domino Run', type: 'Skill', controls: 'Left/Right + A, B, Y', dur: 0,
    rows: [['lr', 'Walk along your bench'], ['a', 'Place a domino (the outline shows where)'], ['b', 'Pick the nearest domino back up'], ['y', 'PUSH: knock your chain over now']],
    how: 'Line dominoes up to the bell. Each must stand closer than its own height to the next — much closer on rugs. No warnings! Push (Y) when ready: first bells score most.',
    wins: 'Dominoes toppled + bell bonus (10, 6, 3, 1 in the order the bells ring).',
    init(m, S) {
      const rnd = seeded(Math.floor(Math.random() * 1e9));
      S.rugs = [0, 1].map(k => { const x = 300 + k * 430 + rnd() * 140; return { x, w: 120 + rnd() * 70 }; });
      S.p = [0, 1, 2, 3].map(() => ({ x: DR.x0 + 10, vx: 0, d: [], face: 1, cd: 0, st: 'build', fi: 0, ft: 0, res: 0 }));
      S.pt = 0; S.ph = 'build'; S.rang = 0;
    },
    maxGap(S, x) { return S.rugs.some(r => x > r.x && x < r.x + r.w) ? DR.rugMax : DR.max; },
    // walk the chain from the start block; it stops at the first gap that is too wide
    chain(S, P) { const d = P.d.slice().sort((a, b) => a.x - b.x); let n = 0, last = DR.x0 - 12; for (const q of d) { if (q.x - last > this.maxGap(S, q.x)) break; n++; last = q.x; } return { n, d, bell: n > 0 && DR.x1 + 8 - last <= DR.max }; },
    push(S, P) { const c = this.chain(S, P); P.st = 'fall'; P.res = c.n; P.sorted = c.d; P.reach = c.bell; P.fi = 0; P.ft = 0.3; Sfx.whoosh && Sfx.whoosh(false); },
    update(m, S, dt) {
      S.pt += dt;
      if (S.ph === 'end') { if (S.pt > 2.6) m.finish(this.score(m, S)); return; }
      const timeUp = S.pt >= DR.build;
      S.p.forEach((P, i) => {
        if (P.st === 'build') { P.cd -= dt;
          const a = m.axis(i); P.vx += (a.x * 170 - P.vx) * Math.min(1, dt * 9); P.x = clamp(P.x + P.vx * dt, DR.x0 - 30, DR.x1 + 20); if (Math.abs(P.vx) > 10) P.face = Math.sign(P.vx);
          const hx = P.x + P.face * 14;
          if (m.pressed(i, 'a') && P.cd <= 0 && hx > DR.x0 - 10 && hx < DR.x1 + 6) {
            if (P.d.length >= DR.supply || P.d.some(q => Math.abs(q.x - hx) < DR.min)) { if (!m.bot(i)) Sfx.tone(200, 0.05, 'square', 0.03); }
            else { P.d.push({ x: hx, a: 0 }); P.cd = 0.12; if (!m.bot(i)) Sfx.tone(1200 + R.range(-60, 60), 0.03, 'triangle', 0.04); } }
          if (m.pressed(i, 'b') && P.d.length) { let k = -1, bd = 22; P.d.forEach((q, j) => { const dd = Math.abs(q.x - hx); if (dd < bd) { bd = dd; k = j; } }); if (k >= 0) { P.d.splice(k, 1); if (!m.bot(i)) Sfx.tone(700, 0.04, 'triangle', 0.04, -300); } }
          if ((m.pressed(i, 'y') && P.d.length) || timeUp) this.push(S, P);
        } else if (P.st === 'fall') { const D = P.sorted; P.ft -= dt;
          while (P.fi < P.res && P.ft <= 0) { P.ft += 0.07; D[P.fi].a = 0.01; P.fi++; if (!m.bot(i) || P.fi % 3 === 0) Sfx.tone(900 + (P.fi % 5) * 60, 0.025, 'square', 0.02); }
          if (P.fi >= P.res && P.ft <= -0.3) { P.st = 'done';
            if (P.reach) { P.bonus = DR.bell[S.rang] || 0; P.place = ++S.rang; Sfx.tone(1568, 0.4, 'sine', 0.06); Sfx.tone(2093, 0.5, 'sine', 0.04); H.pop(`🔔 +${P.bonus}`, DR.x1 + 24, DR.top + i * DR.lane + 50, '#ffd040', 30); }
            else if (P.res < D.length) { D[P.res].broke = true; Sfx.bad && Sfx.bad(); } } }
        if (P.sorted) P.sorted.forEach(q => { if (q.a > 0 && q.a < 1.25) q.a = Math.min(1.25, q.a + dt * 9); });
      });
      if (S.p.every(P => P.st === 'done')) { S.ph = 'end'; S.pt = 0; Sfx.crowd('cheer'); }
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = v.b = v.y = false; v.ax = 0; if (P.st !== 'build') return;
      const last = P.d.length ? Math.max(...P.d.map(q => q.x)) : DR.x0 - 12, hx = P.x + P.face * 14;
      // bots eyeball the spacing: mostly safe, sometimes a little greedy
      if (P.nzFor !== P.d.length) { P.nzFor = P.d.length; P.nz = R.range(0.8, i === 3 ? 1.02 : 0.97); }
      const want = Math.min(last + this.maxGap(S, last + DR.max * P.nz) * P.nz, last + this.maxGap(S, last + 4) * P.nz);
      if (DR.x1 + 8 - last <= DR.max * 0.9 || P.d.length >= DR.supply) { P.waitY = (P.waitY || 0) + dt; if (P.waitY > 0.3 + i * 0.25) v.y = true; return; }
      if (P.face < 0) { v.ax = 0.3; return; } // turn back to face the bell
      v.ax = hx < want - 4 ? (want - hx > 30 ? 0.6 + i * 0.07 : 0.25) : hx > want + 3 ? -0.05 : 0; // creep back slowly so you keep facing forward
      if (Math.abs(hx - want) < 4 && P.cd <= 0 && Math.random() < 0.6) v.a = true;
    },
    score(m, S) { return S.p.map(P => (P.st === 'build' ? this.chain(S, P).n : P.res) + (P.bonus || 0)); },
    fmt(s) { return `${s} pts`; },
    hud(m, S, i) { const P = S.p[i]; return `🁢 ${DR.supply - P.d.length} left`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('domino_bg2', b => {
        // a warm games room: wallpaper stripes, wainscot, plank floor
        GX.vfill(b, 0, 40, 1280, 680, ['#f4e2c4', '#e6caa0']);
        for (let x = 0; x < 1280; x += 40) { b.fillStyle = 'rgba(180,120,70,0.08)'; b.fillRect(x, 40, 18, 680); }
        for (let k = 0; k < 4; k++) { const y = DR.top + k * DR.lane, gy = y + 108;
          b.fillStyle = 'rgba(90,50,20,0.12)'; b.fillRect(0, gy + 28, 1280, 14);
          // the bench: top board (where dominoes stand), front apron, legs
          b.fillStyle = 'rgba(0,0,0,0.18)'; b.fillRect(DR.x0 - 40, gy + 30, DR.x1 - DR.x0 + 96, 8);
          b.fillStyle = '#7a4a26'; [DR.x0 - 30, (DR.x0 + DR.x1) / 2, DR.x1 + 40].forEach(x => b.fillRect(x, gy + 20, 10, 20)); }
      }));
      S.p.forEach((P, i) => {
        const y = DR.top + i * DR.lane, gy = y + 108, col = m.players[i].color;
        // the builder stands BEHIND the bench: drawn first, the bench top and apron hide their legs
        const bx = P.st === 'build' ? P.x : clamp(P.sorted && P.fi < P.res ? P.sorted[Math.max(0, P.fi - 1)].x : P.x, DR.x0, DR.x1);
        H.av(g, m, i, bx, gy - 16, 23, P.st === 'build' ? 'determined' : P.st === 'fall' ? 'nervous' : P.reach ? 'cheer' : 'sad', { walk: P.st === 'build' && Math.abs(P.vx) > 15 ? 1 : 0, look: { x: P.face * 0.6, y: 0.7 }, noShadow: true });
        const tg = g.createLinearGradient(0, gy, 0, gy + 22); tg.addColorStop(0, '#d89a5e'); tg.addColorStop(0.25, '#b8763e'); tg.addColorStop(1, '#8a5428');
        g.fillStyle = tg; g.fillRect(DR.x0 - 44, gy, DR.x1 - DR.x0 + 104, 22); g.fillStyle = 'rgba(255,230,190,0.5)'; g.fillRect(DR.x0 - 44, gy, DR.x1 - DR.x0 + 104, 2);
        g.strokeStyle = 'rgba(80,40,15,0.25)'; g.lineWidth = 1; for (let x = DR.x0 - 20; x < DR.x1 + 60; x += 160) { g.beginPath(); g.moveTo(x, gy + 6); g.bezierCurveTo(x + 40, gy + 4, x + 90, gy + 9, x + 150, gy + 6); g.stroke(); }
        // rugs laid on the bench top
        S.rugs.forEach(r => { g.fillStyle = '#6a3a9a'; g.fillRect(r.x, gy - 4, r.w, 6); g.fillStyle = 'rgba(255,220,120,0.7)'; for (let x = r.x + 4; x < r.x + r.w - 4; x += 10) g.fillRect(x, gy - 3, 5, 2); g.fillStyle = '#4a2a7a'; for (let x = r.x; x < r.x + r.w; x += 4) g.fillRect(x, gy + 2, 2, 4); });
        // start block + bell
        g.fillStyle = '#5a3a2a'; H.rr(g, DR.x0 - 40, gy - 34, 26, 34, 4); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(DR.x0 - 27, gy - 40, 7, 0, TAU); g.fill();
        const ring = P.st === 'done' && P.reach ? Math.sin(t * 30) * 0.3 * Math.max(0, 1 - (S.pt % 3)) : 0;
        g.fillStyle = '#6a4a2a'; g.fillRect(DR.x1 + 22, gy - 70, 4, 70); g.save(); g.translate(DR.x1 + 24, gy - 66); g.rotate(ring);
        const bg = g.createLinearGradient(-16, 0, 16, 0); bg.addColorStop(0, '#f8d860'); bg.addColorStop(1, '#b8881a'); g.fillStyle = bg;
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(16, 0, 16, 26); g.lineTo(-16, 26); g.quadraticCurveTo(-16, 0, 0, 0); g.fill(); g.fillStyle = '#7a5a10'; g.beginPath(); g.arc(0, 28, 4, 0, TAU); g.fill(); g.restore();
        // dominoes
        const D = P.st === 'build' ? P.d : P.sorted;
        D.forEach(q => { g.save(); g.translate(q.x, gy); g.rotate(Math.min(1.25, q.a)); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(-4, -36, 12, 36);
          const dg = g.createLinearGradient(-5, 0, 5, 0); dg.addColorStop(0, q.broke ? '#ff9a8a' : '#ffffff'); dg.addColorStop(1, q.broke ? '#e86a5a' : '#e6e0d0'); g.fillStyle = dg; g.strokeStyle = '#3a2a2a'; g.lineWidth = 1.6; H.rr(g, -5, -38, 10, 38, 2); g.fill(); g.stroke();
          g.fillStyle = col; g.fillRect(-4, -20, 8, 2); g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(0, -29, 1.7, 0, TAU); g.arc(0, -10, 1.7, 0, TAU); g.fill(); g.restore(); });
        // the ghost outline of the next domino (no hints about gaps — that's for you to judge)
        if (P.st === 'build' && P.d.length < DR.supply) { const hx = P.x + P.face * 14, bad = P.d.some(q => Math.abs(q.x - hx) < DR.min); g.save(); g.globalAlpha = 0.5 + 0.2 * Math.sin(t * 6); g.strokeStyle = bad ? '#c83a3a' : col; g.lineWidth = 2; g.setLineDash([4, 3]); H.rr(g, hx - 5, gy - 38, 10, 38, 2); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(hx - 5, gy - 2, 10, 2); g.restore(); }
        if (P.st === 'done' && !P.reach && P.res < (P.sorted || []).length) { const q = P.sorted[P.res]; H.text(g, 'stopped!', q.x, gy - 48, 15, '#c83a3a', 'center', 'bold'); }
        // info
        g.fillStyle = 'rgba(60,30,10,0.75)'; H.rr(g, 14, y + 12, 120, 26, 10); g.fill(); H.text(g, m.players[i].name.slice(0, 9), 74, y + 30, 14, col, 'center', 'bold');
        const info = P.st === 'build' ? `🁢 ${DR.supply - P.d.length} left` : P.st === 'fall' ? `${P.fi} falling…` : `${P.res} toppled${P.reach ? ` · 🔔 ${['', '1st', '2nd', '3rd', '4th'][P.place]} +${P.bonus}` : ''}`;
        g.fillStyle = 'rgba(255,248,235,0.85)'; H.rr(g, 142, y + 12, 250, 26, 10); g.fill(); H.text(g, info, 154, y + 30, 15, '#5a3a2a', 'left', 'bold');
      });
      g.fillStyle = 'rgba(60,30,10,0.85)'; H.rr(g, 560, 44, 160, 30, 12); g.fill();
      H.text(g, S.ph === 'build' ? `⏱ ${Math.ceil(Math.max(0, DR.build - S.pt))}` : 'TIMBER!', 640, 66, 18, S.ph === 'build' ? '#fff' : '#ffe680', 'center', 'bold');
    },
  });
})();
