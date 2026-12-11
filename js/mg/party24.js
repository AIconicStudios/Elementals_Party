'use strict';
// Lighthouse Keeper and Dice Dash

// ======================================================================== LIGHTHOUSE KEEPER (guide boats through the fog)
MG.def({
  id: 'lighthouse', name: 'Lighthouse Keeper', type: 'Skill', controls: 'Left / Right or A / B', dur: 45,
  rows: [['pad', 'Swing the beam left / right'], ['a', 'A = swing left · B = swing right']],
  how: 'Foggy night at sea! Boats drift toward the rocks and you can barely see them. Swing your lighthouse beam onto a boat and HOLD it there until its ring fills — then it is guided safely home. The royal yacht is fast but worth 2. Everyone gets the same boats, so the best keeper wins.',
  wins: 'Most boats guided home.',
  LX: 160, LY: 640, ROCK: 520, CONE: 0.085,
  init(m, S) {
    S.pts = [0, 0, 0, 0]; S.sched = []; let t = 1.2;
    while (t < 42) { const n = t < 8 ? 1 : R.int(1, t > 25 ? 3 : 2); for (let q = 0; q < n; q++) { const roy = Math.random() < 0.15; S.sched.push({ t: t + q * 0.25, x: 30 + (q + Math.random()) * (260 / n), sp: roy ? R.range(88, 104) : R.range(52, 78), dx: R.range(-12, 12), roy }); }
      t += R.range(1.8, 2.8) * (t > 25 ? 0.8 : 1); }
    S.p = [0, 1, 2, 3].map(() => ({ a: 0, boats: [], next: 0, wreck: 0, react: 0, tgt: -1 }));
  },
  update(m, S, dt) {
    for (let i = 0; i < 4; i++) {
      const P = S.p[i];
      const ax = m.axis(i).x + (m.held(i, 'b') ? 1 : 0) - (m.held(i, 'a') ? 1 : 0);
      P.a = clamp(P.a + clamp(ax, -1, 1) * 1.6 * dt, -1.25, 1.25);
      while (P.next < S.sched.length && S.sched[P.next].t <= m.t) { const s = S.sched[P.next++]; P.boats.push({ x: s.x, y: 70, sp: s.sp, dx: s.dx, roy: s.roy, lit: 0, st: 'sail', k: 0 }); }
      for (const b of P.boats) {
        if (b.st === 'sail') {
          b.y += b.sp * dt; b.x = clamp(b.x + b.dx * dt, 24, 296);
          const ang = Math.atan2(b.x - this.LX, this.LY - b.y), dist = Math.hypot(b.x - this.LX, this.LY - b.y);
          b.inBeam = Math.abs(ang - P.a) < this.CONE && dist < 560;
          if (b.inBeam) { b.lit += dt; if (b.lit >= (b.roy ? 0.7 : 0.9)) { b.st = 'saved'; S.pts[i] += b.roy ? 2 : 1; Sfx.tone(b.roy ? 1000 : 760, 0.12, 'triangle', 0.04); MGH.pop(b.roy ? '+2' : '+1', i * 320 + b.x, b.y - 30, m.players[i].color, 22); } }
          else b.lit = Math.max(0, b.lit - dt * 2);
          if (b.y >= this.ROCK) { b.st = 'wreck'; P.wreck++; Sfx.tone(120, 0.2, 'sawtooth', 0.03); }
        } else b.k += dt;
      }
      P.boats = P.boats.filter(b => b.k < 2.2);
    }
  },
  bot(m, S, i, dt) {
    const P = S.p[i], v = m.vin[i]; v.left = v.right = false; v.a = v.b = false; v.ax = 0;
    // bots are good but human: now and then they gaze out to sea for a moment, or chase the wrong boat
    if (P.doze === undefined) { P.doze = 0; P.dozeT = R.range(2, 5); }
    P.dozeT -= dt; if (P.dozeT <= 0) { P.doze = R.range(0.7, 1.8); P.dozeT = R.range(2.5, 6); if (Math.random() < 0.35) P.tgt = -1; }
    if (P.doze > 0) { P.doze -= dt; return; }
    const live = P.boats.filter(b => b.st === 'sail' && b.y > 90);
    if (!live.length) return;
    P.react -= dt; if (P.react <= 0 || !live.includes(P.boats[P.tgt])) { const best = live.reduce((a, b) => ((this.ROCK - b.y) / b.sp < (this.ROCK - a.y) / a.sp ? b : a)); P.tgt = P.boats.indexOf(best); P.react = R.range(0.3, 0.8); }
    const b = P.boats[P.tgt]; if (!b) return; const want = Math.atan2(b.x - this.LX, this.LY - b.y), d = want - P.a;
    if (Math.abs(d) > 0.05 + (i % 2) * 0.03) { v.right = d > 0; v.left = d < 0; }
  },
  score(m, S) { return S.pts.slice(); },
  fmt(s) { return `${s} boats`; },
  hud(m, S, i) { return `⛵ ${S.pts[i]}`; },
  boat(g, x, y, roy, alpha, t) {
    g.save(); g.globalAlpha = alpha; g.translate(x, y + Math.sin(t * 2.4 + x) * 2);
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(0, 10, 22, 4, 0, 0, 7); g.fill();
    g.fillStyle = roy ? '#7a2a8a' : '#8a4a22'; g.beginPath(); g.moveTo(-20, 0); g.lineTo(20, 0); g.lineTo(13, 10); g.lineTo(-13, 10); g.closePath(); g.fill();
    g.fillStyle = roy ? '#ffd34d' : '#c8a070'; g.fillRect(-20, -1, 40, 3);
    g.fillStyle = '#5a3a1a'; g.fillRect(-1.5, -30, 3, 30);
    g.fillStyle = roy ? '#fff2a0' : '#f4f0e0'; g.beginPath(); g.moveTo(2, -30); g.lineTo(18, -4); g.lineTo(2, -4); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-2, -24); g.lineTo(-14, -4); g.lineTo(-2, -4); g.closePath(); g.fill();
    if (roy) { g.fillStyle = '#e8323e'; g.beginPath(); g.moveTo(1, -30); g.lineTo(11, -34); g.lineTo(1, -37); g.fill(); }
    g.restore();
  },
  draw(m, S, g) {
    for (let i = 0; i < 4; i++) {
      const P = S.p[i], ox = i * 320, pl = m.players[i];
      g.save(); g.beginPath(); g.rect(ox, 40, 320, 680); g.clip(); g.translate(ox, 0);
      g.fillStyle = MGH.grad(g, 40, 720, ['#0a1430', '#12305a', '#0a2040']); g.fillRect(0, 40, 320, 680);
      for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(255,255,240,${0.3 + 0.5 * Math.abs(Math.sin(m.t * 1.3 + k * 1.7))})`; g.fillRect(MGH.hash(k + i * 50) * 320, 46 + MGH.hash(k + 7) * 60, 1.6, 1.6); }
      if (i === 3) { g.fillStyle = '#f4f0d8'; g.beginPath(); g.arc(250, 80, 18, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(160,200,255,0.18)'; g.lineWidth = 2; for (let k = 0; k < 16; k++) { const y = 120 + k * 30, o = (m.t * 14 + k * 37) % 60; g.beginPath(); for (let x = -60 + o; x < 340; x += 60) { g.moveTo(x, y); g.quadraticCurveTo(x + 15, y - 5, x + 30, y); } g.stroke(); }
      // the beam (drawn before the fog so boats inside it show through)
      { const a = P.a, L = 640, CW = this.CONE * 1.3, x1 = this.LX + Math.sin(a - CW) * L, y1 = this.LY - Math.cos(a - CW) * L, x2 = this.LX + Math.sin(a + CW) * L, y2 = this.LY - Math.cos(a + CW) * L;
        const bg = g.createRadialGradient(this.LX, this.LY - 110, 10, this.LX, this.LY - 110, L); bg.addColorStop(0, 'rgba(255,250,200,0.55)'); bg.addColorStop(1, 'rgba(255,250,200,0.04)'); g.fillStyle = bg; g.beginPath(); g.moveTo(this.LX, this.LY - 110); g.lineTo(x1, y1); g.lineTo(x2, y2); g.closePath(); g.fill(); }
      // fog banks drifting over the water
      for (let k = 0; k < 5; k++) { const x = ((k * 140 + m.t * (10 + k * 3)) % 520) - 100, y = 140 + k * 80; const fg = g.createRadialGradient(x, y, 10, x, y, 150); fg.addColorStop(0, 'rgba(190,205,230,0.35)'); fg.addColorStop(1, 'rgba(190,205,230,0)'); g.fillStyle = fg; g.fillRect(x - 150, y - 150, 300, 300); }
      // boats: faint ghosts in the fog unless lit
      for (const b of P.boats) {
        if (b.st === 'saved') { this.boat(g, b.x + b.k * 60 * (b.x < 160 ? -1 : 1), b.y - b.k * 30, b.roy, Math.max(0, 1 - b.k / 2), m.t); continue; }
        if (b.st === 'wreck') { g.save(); g.translate(b.x, this.ROCK); g.rotate(Math.min(1.2, b.k * 1.5)); this.boat(g, 0, 0, b.roy, Math.max(0, 1 - b.k / 2.2), 0); g.restore(); continue; }
        this.boat(g, b.x, b.y, b.roy, b.inBeam ? 1 : 0.32, m.t);
        if (b.lit > 0) { const need = b.roy ? 0.7 : 0.9; g.strokeStyle = pl.color; g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y - 10, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, b.lit / need)); g.stroke(); }
        if (b.inBeam) MGH.glow(g, b.x, b.y - 10, 36, 'rgba(255,240,170,0.35)');
      }
      // the rocks and their foam
      for (let k = 0; k < 8; k++) { const x = k * 44 + 6, h = 18 + MGH.hash(k + i) * 16; g.fillStyle = '#2a2a38'; g.beginPath(); g.moveTo(x - 26, this.ROCK + 26); g.lineTo(x - 10, this.ROCK + 4 - h); g.lineTo(x + 8, this.ROCK + 10 - h); g.lineTo(x + 26, this.ROCK + 26); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(x - 10, this.ROCK + 4 - h); g.lineTo(x + 8, this.ROCK + 10 - h); g.lineTo(x, this.ROCK + 14 - h); g.closePath(); g.fill(); }
      g.fillStyle = `rgba(255,255,255,${0.35 + 0.2 * Math.sin(m.t * 3 + i)})`; for (let x = 0; x < 320; x += 26) { g.beginPath(); g.arc(x + Math.sin(m.t * 2 + x) * 3, this.ROCK + 26, 9, Math.PI, 0); g.fill(); }
      // the rocky point and the lighthouse
      g.fillStyle = '#3a3a48'; g.beginPath(); g.moveTo(60, 720); g.quadraticCurveTo(80, 650, 160, 645); g.quadraticCurveTo(240, 650, 260, 720); g.fill();
      { const x = this.LX, base = 676; for (let k = 0; k < 5; k++) { const y0 = base - k * 22, w0 = 28 - k * 2.4; g.fillStyle = k % 2 ? '#f4f0e8' : '#d8323e'; g.beginPath(); g.moveTo(x - w0, y0); g.lineTo(x + w0, y0); g.lineTo(x + w0 - 2.4, y0 - 22); g.lineTo(x - w0 + 2.4, y0 - 22); g.closePath(); g.fill(); }
        g.fillStyle = '#2a2a38'; g.fillRect(x - 20, base - 114, 40, 6); g.fillStyle = 'rgba(255,240,170,0.95)'; g.fillRect(x - 14, base - 134, 28, 20); MGH.glow(g, x, base - 124, 50, 'rgba(255,240,170,0.7)');
        g.fillStyle = '#d8323e'; g.beginPath(); g.moveTo(x - 18, base - 134); g.lineTo(x, base - 152); g.lineTo(x + 18, base - 134); g.fill(); }
      Char.draw(g, 220, 676, 18, pl.el.id, pl.color, { mood: MGH.persona(P.boats.some(b => b.st === 'wreck' && b.k < 1) ? 'hurt' : 'determined', pl.el.id), seed: i * 1.7, look: { x: -0.5, y: -1 } });
      MGH.text(g, `${pl.name}  ⛵${S.pts[i]}`, 160, 712, 16, pl.color, 'center', 'bold');
      g.restore();
      if (i) { g.fillStyle = '#060a18'; g.fillRect(i * 320 - 2, 40, 4, 680); }
    }
  },
});

// ======================================================================== DICE DASH (run to the number the big die lands on)
MG.def({
  id: 'dicedash', name: 'Dice Dash', type: 'Reaction', controls: 'Move', dur: 0,
  rows: [['pad', 'Run to the right tile']],
  how: 'A giant die tumbles across the hall. When it lands, race onto the floor tile with that many pips before the other tiles drop away! Everyone on the right tile scores, and the first one there gets a bonus. Later rounds are quicker — and sometimes the tiles shuffle before the roll.',
  wins: 'Most points after ten rolls.',
  TW: 300, TH: 190, X0: 190, Y0: 230,
  tileXY(k) { return { x: this.X0 + (k % 3) * (this.TW + 20) + this.TW / 2, y: this.Y0 + Math.floor(k / 3) * (this.TH + 20) + this.TH / 2 }; },
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(330 + i * 210, 440, 24), { fall: 0 }));
    S.pts = [0, 0, 0, 0]; S.round = 0; S.nums = [1, 2, 3, 4, 5, 6]; S.react = [0, 0, 0, 0];
    this.next(m, S);
  },
  next(m, S) {
    S.round++; S.ph = 'roll'; S.pt = 0; S.face = R.int(1, 6); S.res = null; S.first = -1; S.drop = 0;
    S.window = Math.max(0.85, 1.6 - S.round * 0.08); S.shuffle = S.round > 3 && Math.random() < 0.45;
    if (S.shuffle) { for (let k = 5; k > 0; k--) { const j = R.int(0, k); [S.nums[k], S.nums[j]] = [S.nums[j], S.nums[k]]; } }
    S.target = R.int(1, 6); S.react = [0, 1, 2, 3].map(() => R.range(0.15, 0.45));
    S.b.forEach(b => { if (b.fall > 0) { b.fall = 0; b.x = 640 + R.range(-80, 80); b.y = 440 + R.range(-40, 40); b.vx = b.vy = 0; } });
  },
  tileAt(x, y) { for (let k = 0; k < 6; k++) { const t = this.tileXY(k); if (Math.abs(x - t.x) < this.TW / 2 && Math.abs(y - t.y) < this.TH / 2) return k; } return -1; },
  update(m, S, dt) {
    S.pt += dt;
    S.b.forEach((b, i) => { if (b.fall > 0) { b.fall += dt; return; } const ax = m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2100, 360); MGH.integrate(b, dt, 170, 200, 1110, 670); });
    MGH.collide(S.b.filter(b => !b.fall), 0.9);
    if (S.ph === 'roll') { if (Math.random() < dt * 12) S.face = R.int(1, 6); if (S.pt > 1.6) { S.face = S.target; S.ph = 'run'; S.pt = 0; Sfx.tone(660, 0.12, 'square', 0.04); } return; }
    if (S.ph === 'run') {
      const tk = S.nums.indexOf(S.target);
      S.b.forEach((b, i) => { if (S.first < 0 && this.tileAt(b.x, b.y) === tk) S.first = i; });
      if (S.pt > S.window) { S.ph = 'drop'; S.pt = 0; Sfx.boom && Sfx.boom();
        S.res = S.b.map((b, i) => { const ok = this.tileAt(b.x, b.y) === tk; if (ok) S.pts[i] += 1 + (S.first === i ? 1 : 0); else b.fall = 0.001; return ok; });
        S.res.forEach((ok, i) => MGH.pop(ok ? (S.first === i ? '+2 FIRST!' : '+1') : 'whoops!', S.b[i].x, S.b[i].y - 80, ok ? m.players[i].color : '#ff8a8a', 22)); }
      return;
    }
    if (S.ph === 'drop' && S.pt > 1.8) { if (S.round >= 10) m.finish(S.pts.slice()); else this.next(m, S); }
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.ax = v.ay = 0; if (b.fall) return;
    let tx = 640, ty = 440;
    if (S.ph === 'run' && S.pt > S.react[i]) { const t = this.tileXY(S.nums.indexOf(S.target)); tx = t.x + (i - 1.5) * 30; ty = t.y + ((i % 2) - 0.5) * 30; }
    const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy); if (d > 18) { v.ax = dx / d; v.ay = dy / d; }
  },
  score(m, S) { return S.pts.slice(); },
  fmt(s) { return `${s} pts`; },
  hud(m, S, i) { return `🎲 ${S.pts[i]}`; },
  pips(g, x, y, n, s, col) {
    const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n];
    g.fillStyle = col; P.forEach(([a, b]) => { g.beginPath(); g.arc(x + a * s, y + b * s, s * 0.32, 0, 7); g.fill(); });
  },
  draw(m, S, g) {
    // a grand game hall: velvet walls with gold trim, a pit below the tiles, spotlights
    g.fillStyle = MGH.grad(g, 40, 720, ['#3a1450', '#22103a', '#100820']); g.fillRect(0, 40, 1280, 680);
    for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)'; g.fillRect(k * 80, 40, 80, 170); }
    g.fillStyle = '#c8a040'; g.fillRect(0, 206, 1280, 6);
    for (let k = 0; k < 9; k++) { const x = 70 + k * 142; MGH.glow(g, x, 70, 40, `rgba(255,220,140,${0.4 + 0.2 * Math.sin(m.t * 3 + k)})`); g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(x, 70, 6, 0, 7); g.fill(); }
    g.fillStyle = '#05030a'; g.fillRect(150, 214, 980, 450); const pg = g.createRadialGradient(640, 440, 50, 640, 440, 520); pg.addColorStop(0, 'rgba(90,40,140,0.4)'); pg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = pg; g.fillRect(150, 214, 980, 450);
    const tk = S.nums.indexOf(S.target), cols = ['#ff6a6a', '#ffb84a', '#ffe14d', '#6ad86a', '#5ab8ff', '#b88aff'];
    for (let k = 0; k < 6; k++) {
      const t = this.tileXY(k), n = S.nums[k], dropping = S.ph === 'drop' && k !== tk, dy = dropping ? Math.pow(S.pt, 2) * 500 : 0, sc = dropping ? Math.max(0, 1 - S.pt * 0.5) : 1;
      if (sc <= 0) continue; g.save(); g.translate(t.x, t.y + dy); g.scale(sc, sc);
      g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, -this.TW / 2 + 6, -this.TH / 2 + 12, this.TW, this.TH, 18); g.fill();
      g.fillStyle = Char.shade(cols[n - 1], -0.35); MGH.rr(g, -this.TW / 2, -this.TH / 2 + 8, this.TW, this.TH, 18); g.fill();
      const tg = g.createLinearGradient(0, -this.TH / 2, 0, this.TH / 2); tg.addColorStop(0, Char.shade(cols[n - 1], 0.25)); tg.addColorStop(1, cols[n - 1]); g.fillStyle = tg; MGH.rr(g, -this.TW / 2, -this.TH / 2, this.TW, this.TH, 18); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)'; MGH.rr(g, -this.TW / 2 + 8, -this.TH / 2 + 6, this.TW - 16, 12, 6); g.fill();
      const hot = S.ph !== 'roll' && k === tk; if (hot) { g.strokeStyle = '#fff'; g.lineWidth = 6; MGH.rr(g, -this.TW / 2, -this.TH / 2, this.TW, this.TH, 18); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.88)'; MGH.rr(g, -46, -46, 92, 92, 16); g.fill(); this.pips(g, 0, 0, n, 26, '#2a1a3a');
      g.restore();
    }
    if (S.shuffle && S.ph === 'roll' && S.pt < 0.9) MGH.label(g, '🔀 The tiles shuffled!', 640, 690, 22, '#ffe680');
    // players (fallers shrink into the pit)
    const ents = S.b.map((b, i) => ({ y: b.y, f: () => { if (b.fall > 0) { const k = Math.max(0, 1 - b.fall * 1.2); if (k <= 0) return; g.save(); g.translate(b.x, b.y + (1 - k) * 80); g.scale(k, k); g.translate(-b.x, -b.y); MGH.drawBody(g, b, m.players[i], '', 'scared'); g.restore(); return; }
      MGH.drawBody(g, b, m.players[i], '', S.res && S.res[i] ? 'cheer' : S.ph === 'run' ? 'determined' : 'happy'); } }));
    ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
    // the giant die, tumbling across the top
    { const rolling = S.ph === 'roll', x = rolling ? 200 + S.pt / 1.6 * 880 : 1080, y = 130 - (rolling ? Math.abs(Math.sin(S.pt * 7)) * 30 : 0), rot = rolling ? S.pt * 9 : 0;
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x, 186, 44, 9, 0, 0, 7); g.fill();
      g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#c8c0d8'; MGH.rr(g, -40, -36, 80, 80, 14); g.fill(); g.fillStyle = '#fff'; MGH.rr(g, -42, -42, 80, 80, 14); g.fill(); g.strokeStyle = '#2a1a3a'; g.lineWidth = 3; g.stroke();
      this.pips(g, -2, -2, S.face, 22, rolling ? '#2a1a3a' : '#e8323e'); g.restore();
      if (!rolling) MGH.glow(g, x, y, 80, 'rgba(255,240,170,0.35)'); }
    MGH.label(g, `Roll ${S.round} of 10` + (S.ph === 'run' ? `  —  run to ${S.target}!` : ''), 640, 70, 22, S.ph === 'run' ? '#ffe680' : '#fff');
    if (S.ph === 'run') { const left = Math.max(0, 1 - S.pt / S.window); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(440, 92, 400, 10); g.fillStyle = left > 0.35 ? '#6ad86a' : '#ff6a5a'; g.fillRect(440, 92, 400 * left, 10); }
    m.players.forEach((p, i) => MGH.text(g, `${p.name} ${S.pts[i]}`, 230 + i * 273, 706, 17, p.color, 'center', 'bold'));
  },
});
