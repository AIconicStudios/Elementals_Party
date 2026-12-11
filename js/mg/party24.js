'use strict';
// Four new games: Ghost Snapshot, Lighthouse Keeper, Acorn Rush, Dice Dash

// ======================================================================== GHOST SNAPSHOT (aim a camera, snap the ghosts)
MG.def({
  id: 'snapshot', name: 'Ghost Snapshot', type: 'Skill', controls: 'Move + button', dur: 40, cursor: true,
  rows: [['pad', 'Aim your camera'], ['a', 'Snap a photo']],
  how: 'The old manor is haunted! Ghosts fade in and drift about — aim your camera frame and press A to snap them while they are clearly visible. A ghost dead-centre in the frame is a PERFECT shot (+2). The golden ghost is worth 3. Careful: catch a bat in your photo and it ruins the shot (−1). The flash needs a moment to recharge.',
  wins: 'Most photo points.',
  FW: 150, FH: 110,
  init(m, S) {
    S.pts = [0, 0, 0, 0]; S.cd = [0, 0, 0, 0]; S.fl = [0, 0, 0, 0]; S.last = [null, null, null, null]; S.gh = []; S.spawn = 0.4;
    S.bot = [0, 1, 2, 3].map(() => ({ sp: R.range(430, 600), wait: 0 }));
    m.cur.forEach((c, i) => { c.x = 220 + i * 280; c.y = 420; });
  },
  spawnOne(S, t) {
    const r = Math.random(), kind = r < 0.1 ? 'gold' : r < 0.32 ? 'bat' : 'ghost';
    const x = R.range(140, 1140), y = R.range(170, 560), sp = kind === 'bat' ? R.range(170, 240) : kind === 'gold' ? R.range(90, 130) : R.range(35, 80), a = R.range(0, Math.PI * 2);
    S.gh.push({ kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, age: 0, life: kind === 'bat' ? R.range(3, 5) : kind === 'gold' ? R.range(1.8, 2.4) : R.range(2.6, 3.8), ph: R.range(0, 6), r: kind === 'bat' ? 20 : 30 });
  },
  vis(o) { const fin = 0.45, fout = 0.5; return o.kind === 'bat' ? 1 : Math.max(0, Math.min(1, o.age / fin, (o.life - o.age) / fout)); },
  update(m, S, dt) {
    S.spawn -= dt; if (S.spawn <= 0 && S.gh.length < 7) { this.spawnOne(S, m.t); S.spawn = R.range(0.45, 0.9); }
    for (const o of S.gh) { o.age += dt; o.x += o.vx * dt; o.y += o.vy * dt + Math.sin(m.t * 2 + o.ph) * 12 * dt; if (o.x < 80 || o.x > 1200) o.vx *= -1; if (o.y < 140 || o.y > 600) o.vy *= -1; o.x = clamp(o.x, 80, 1200); o.y = clamp(o.y, 140, 600); }
    S.gh = S.gh.filter(o => o.age < o.life && !o.got);
    for (let i = 0; i < 4; i++) {
      S.cd[i] = Math.max(0, S.cd[i] - dt); S.fl[i] = Math.max(0, S.fl[i] - dt);
      if (S.cd[i] > 0 || !m.pressed(i, 'a')) continue;
      const c = m.cur[i], inF = o => Math.abs(o.x - c.x) < this.FW / 2 && Math.abs(o.y - c.y) < this.FH / 2;
      let sc = 0, perfect = false, n = 0; const bats = S.gh.filter(o => o.kind === 'bat' && inF(o));
      for (const o of S.gh) { if (o.kind === 'bat' || o.got || this.vis(o) < 0.5 || !inF(o)) continue; o.got = true; n++;
        const ctr = Math.hypot(o.x - c.x, o.y - c.y) < 26; if (ctr) perfect = true; sc += o.kind === 'gold' ? 3 : ctr ? 2 : 1; MGH.burst(o.x, o.y, o.kind === 'gold' ? '#ffd34d' : '#e8f0ff', 12); }
      if (bats.length) { sc -= 1; bats.forEach(b => { b.vx *= -1.4; }); }
      S.pts[i] = Math.max(0, S.pts[i] + sc); S.cd[i] = 0.6; S.fl[i] = 0.25;
      S.last[i] = { n, sc, perfect, bat: bats.length > 0, t: 1.4 };
      Sfx.tone(1400, 0.05, 'square', 0.04); Sfx.tone(700, 0.12, 'triangle', 0.03);
      MGH.pop(bats.length && sc <= 0 ? 'BAT! −1' : sc > 0 ? (perfect ? `PERFECT +${sc}` : `+${sc}`) : 'missed', c.x, c.y - 70, sc > 0 ? m.players[i].color : '#ff8a8a', 22);
    }
    S.last.forEach(l => { if (l) l.t -= dt; });
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], B = S.bot[i], c = m.cur[i]; v.a = false;
    const goods = S.gh.filter(o => o.kind !== 'bat' && !o.got && this.vis(o) > 0.25 && o.age < o.life - 0.4);
    if (!goods.length) { m.botCursor(i, 640 + Math.sin(m.t + i) * 300, 380, 200); return; }
    const tgt = goods.reduce((a, o) => ((o.kind === 'gold' ? 0.5 : 1) * Math.hypot(o.x - c.x, o.y - c.y) < (a.kind === 'gold' ? 0.5 : 1) * Math.hypot(a.x - c.x, a.y - c.y) ? o : a));
    const there = m.botCursor(i, tgt.x + tgt.vx * 0.12, tgt.y + tgt.vy * 0.12, B.sp);
    const batIn = S.gh.some(o => o.kind === 'bat' && Math.abs(o.x - c.x) < 80 && Math.abs(o.y - c.y) < 60);
    if (there && S.cd[i] <= 0 && this.vis(tgt) > 0.55 && !batIn) { B.wait += dt; if (B.wait > R.range(0.05, 0.3)) { v.a = true; B.wait = 0; } }
  },
  score(m, S) { return S.pts.slice(); },
  fmt(s) { return `${s} pts`; },
  hud(m, S, i) { return `📷 ${S.pts[i]}`; },
  draw(m, S, g) {
    // the haunted gallery: damask wallpaper, portraits, a chandelier, a long rug and creaky boards
    g.fillStyle = MGH.grad(g, 40, 620, ['#2a1840', '#3a2050', '#24143a']); g.fillRect(0, 40, 1280, 580);
    for (let r = 0; r < 9; r++) for (let c = 0; c < 17; c++) { const x = c * 80 + (r % 2) * 40, y = 60 + r * 64; g.fillStyle = 'rgba(200,160,255,0.06)'; g.beginPath(); g.moveTo(x, y - 18); g.quadraticCurveTo(x + 14, y, x, y + 18); g.quadraticCurveTo(x - 14, y, x, y - 18); g.fill(); }
    const frame = (x, y, w, h, k) => { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 6, y + 8, w, h); g.fillStyle = '#8a6a2a'; g.fillRect(x - 8, y - 8, w + 16, h + 16); g.fillStyle = '#c8a050'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = ['#3a3050', '#2a3a40', '#40302a', '#2a2a3a'][k % 4]; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(230,210,180,0.55)'; g.beginPath(); g.ellipse(x + w / 2, y + h * 0.42, w * 0.18, h * 0.2, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(40,20,30,0.7)'; g.beginPath(); g.moveTo(x + w * 0.2, y + h); g.quadraticCurveTo(x + w / 2, y + h * 0.5, x + w * 0.8, y + h); g.fill();
      const eye = Math.sin(m.t * 0.8 + k * 2) * 2; g.fillStyle = '#1a0a10'; g.beginPath(); g.arc(x + w / 2 - 6 + eye, y + h * 0.4, 2, 0, 7); g.arc(x + w / 2 + 6 + eye, y + h * 0.4, 2, 0, 7); g.fill(); };
    [[90, 120, 90, 120], [330, 100, 80, 100], [880, 100, 80, 100], [1100, 120, 90, 120]].forEach(([x, y, w, h], k) => frame(x, y, w, h, k));
    { const cx = 640, cy = 100, sw = Math.sin(m.t * 0.7) * 0.05; g.save(); g.translate(cx, 40); g.rotate(sw); g.strokeStyle = '#6a5a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 50); g.stroke(); g.fillStyle = '#b8903a'; g.beginPath(); g.ellipse(0, 60, 90, 14, 0, 0, 7); g.fill();
      for (let k = -3; k <= 3; k++) { g.fillStyle = '#f4ead0'; g.fillRect(k * 26 - 3, 36, 6, 18); MGH.glow(g, k * 26, 30, 26, 'rgba(255,200,110,0.45)'); MGH.flame(g, k * 26, 36, 0.3, m.t, k + 5); } g.restore(); void cy; }
    g.fillStyle = MGH.grad(g, 600, 720, ['#4a3020', '#2a1a10']); g.fillRect(0, 600, 1280, 120);
    for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 604 + k * 13, 1280, 2); }
    g.fillStyle = '#7a1a2a'; g.beginPath(); g.moveTo(420, 720); g.lineTo(560, 600); g.lineTo(720, 600); g.lineTo(860, 720); g.fill(); g.strokeStyle = '#d8a040'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#1a0e24'; g.fillRect(0, 590, 1280, 14);
    for (let k = 0; k < 3; k++) { const x = ((k * 520 + m.t * 18) % 1700) - 200; const fg = g.createRadialGradient(x, 600, 10, x, 600, 260); fg.addColorStop(0, 'rgba(200,190,255,0.12)'); fg.addColorStop(1, 'rgba(200,190,255,0)'); g.fillStyle = fg; g.fillRect(x - 260, 470, 520, 250); }
    // ghosts, golden ghosts and bats
    for (const o of S.gh) {
      const a = this.vis(o), bob = Math.sin(m.t * 3 + o.ph) * 5;
      if (o.kind === 'bat') { const f = Math.sin(m.t * 22 + o.ph) * 0.9; g.save(); g.translate(o.x, o.y + bob); g.fillStyle = '#140a1a';
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 16, -14 * f - 6, s * 30, -4 * f); g.quadraticCurveTo(s * 22, 2, s * 16, 6); g.quadraticCurveTo(s * 10, 2, 0, 6); g.fill(); }
        g.beginPath(); g.ellipse(0, 2, 8, 9, 0, 0, 7); g.fill(); g.fillStyle = '#ff4a4a'; g.beginPath(); g.arc(-3, 0, 1.6, 0, 7); g.arc(3, 0, 1.6, 0, 7); g.fill(); g.restore(); continue; }
      const gold = o.kind === 'gold'; g.save(); g.globalAlpha = a * (gold ? 1 : 0.88); g.translate(o.x, o.y + bob);
      MGH.glow(g, 0, 0, 60, gold ? 'rgba(255,220,90,0.5)' : 'rgba(200,220,255,0.35)');
      const bg = g.createLinearGradient(0, -34, 0, 34); bg.addColorStop(0, gold ? '#fff6c0' : '#ffffff'); bg.addColorStop(1, gold ? '#e8b82a' : '#c8d0f0'); g.fillStyle = bg;
      g.beginPath(); g.moveTo(-26, 26); g.bezierCurveTo(-30, -10, -18, -36, 0, -36); g.bezierCurveTo(18, -36, 30, -10, 26, 26);
      for (let k = 0; k < 4; k++) { const x1 = 26 - (k + 0.5) * 13, w = Math.sin(m.t * 6 + k + o.ph) * 3; g.quadraticCurveTo(x1, 36 + w, 26 - (k + 1) * 13, 26); } g.closePath(); g.fill();
      g.fillStyle = '#2a1a3a'; g.beginPath(); g.ellipse(-9, -12, 5, 7, 0, 0, 7); g.ellipse(9, -12, 5, 7, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 4, 6, 7 + Math.sin(m.t * 4 + o.ph) * 2, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(-7, -14, 1.8, 0, 7); g.arc(11, -14, 1.8, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,140,180,0.45)'; g.beginPath(); g.ellipse(-16, -2, 4, 2.5, 0, 0, 7); g.ellipse(16, -2, 4, 2.5, 0, 0, 7); g.fill();
      if (gold) { g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(-12, -38); g.lineTo(-8, -50); g.lineTo(-2, -42); g.lineTo(0, -54); g.lineTo(2, -42); g.lineTo(8, -50); g.lineTo(12, -38); g.closePath(); g.fill(); }
      g.restore();
    }
    // the four photographers at the front, each holding a camera
    m.players.forEach((p, i) => { const x = 220 + i * 280, y = 690; MGH.shadow(g, x, y + 4, 26, 0.35); Char.draw(g, x, y - 34, 24, p.el.id, p.color, { mood: MGH.persona(S.last[i] && S.last[i].t > 0 ? (S.last[i].sc > 0 ? 'cheer' : 'hurt') : 'determined', p.el.id), seed: i * 1.7, look: { x: (m.cur[i].x - x) / 600, y: -1 } });
      g.fillStyle = '#2a2a30'; MGH.rr(g, x + 14, y - 60, 26, 18, 4); g.fill(); g.fillStyle = '#8ab8e8'; g.beginPath(); g.arc(x + 27, y - 51, 5, 0, 7); g.fill(); if (S.fl[i] > 0) MGH.glow(g, x + 27, y - 60, 50, 'rgba(255,255,255,0.9)');
      MGH.text(g, `${p.name} ${S.pts[i]}`, x, 716, 15, p.color, 'center', 'bold'); });
    // camera frames
    m.players.forEach((p, i) => { const c = m.cur[i], w = this.FW, h = this.FH, x0 = c.x - w / 2, y0 = c.y - h / 2, L = 22, ready = S.cd[i] <= 0;
      if (S.fl[i] > 0) { g.fillStyle = `rgba(255,255,255,${S.fl[i] * 2.4})`; g.fillRect(x0, y0, w, h); }
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 7; const corners = () => { g.beginPath(); g.moveTo(x0, y0 + L); g.lineTo(x0, y0); g.lineTo(x0 + L, y0); g.moveTo(x0 + w - L, y0); g.lineTo(x0 + w, y0); g.lineTo(x0 + w, y0 + L); g.moveTo(x0 + w, y0 + h - L); g.lineTo(x0 + w, y0 + h); g.lineTo(x0 + w - L, y0 + h); g.moveTo(x0 + L, y0 + h); g.lineTo(x0, y0 + h); g.lineTo(x0, y0 + h - L); g.stroke(); };
      corners(); g.strokeStyle = ready ? p.color : 'rgba(200,200,200,0.6)'; g.lineWidth = 4; corners();
      g.strokeStyle = ready ? p.color : 'rgba(200,200,200,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(c.x, c.y, 10, 0, 7); g.moveTo(c.x - 16, c.y); g.lineTo(c.x - 6, c.y); g.moveTo(c.x + 6, c.y); g.lineTo(c.x + 16, c.y); g.stroke();
      MGH.text(g, p.name, x0 + 4, y0 - 6, 12, p.color, 'left', 'bold'); if (!ready) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x0, y0 + h + 4, w, 5); g.fillStyle = '#fff'; g.fillRect(x0, y0 + h + 4, w * (1 - S.cd[i] / 0.6), 5); } });
  },
});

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

// ======================================================================== ACORN RUSH (dive into leaf piles for hidden acorns)
MG.def({
  id: 'acornrush', name: 'Acorn Rush', type: 'Arena', controls: 'Move + button', dur: 45,
  rows: [['pad', 'Run around the park'], ['a', 'Dive into a leaf pile']],
  how: 'Autumn in the park! Acorns are hidden in the leaf piles — run to a pile and press A to dive in and dig them out. Big piles hold more, but some are just leaves. A golden acorn is worth 3. Watch out for the cheeky squirrel: if it catches you it pinches an acorn! Gusts of wind push everyone around.',
  wins: 'Most acorns.',
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(260 + i * 250, 600, 24), { dive: 0, stun: 0, n: 0, msg: '', msgT: 0 }));
    S.piles = []; for (let k = 0; k < 9; k++) S.piles.push(this.newPile(S, k));
    S.sq = { x: 640, y: 380, vx: 0, vy: 0, tgt: -1, cd: 2, carry: 0, t: 0 }; S.wind = { t: R.range(8, 12), on: 0, dir: 1 }; S.leaves = [];
    S.botT = [0, 1, 2, 3].map(() => ({ pile: -1, t: 0 }));
  },
  newPile(S, k) {
    let x, y, tries = 0; do { x = R.range(110, 1170); y = R.range(200, 660); tries++; } while (tries < 40 && S.piles && S.piles.some(p => p && !p.gone && Math.hypot(p.x - x, p.y - y) < 150));
    const big = Math.random() < 0.35, r = Math.random(); const acorns = r < 0.18 ? 0 : big ? R.int(2, 4) : R.int(1, 2);
    return { x, y, big, acorns, gold: Math.random() < 0.12, gone: 0, grow: 0, seed: k * 7 + Math.random() * 100 };
  },
  update(m, S, dt) {
    const W = S.wind; W.t -= dt; if (W.t <= 0 && !W.on) { W.on = 2.2; W.dir = Math.random() < 0.5 ? -1 : 1; W.t = R.range(8, 12); }
    if (W.on) { W.on = Math.max(0, W.on - dt); if (Math.random() < dt * 30) S.leaves.push({ x: W.dir > 0 ? -20 : 1300, y: R.range(80, 700), vx: W.dir * R.range(300, 500), vy: R.range(-30, 30), r: R.range(0, 6), c: ['#e8642a', '#f4a830', '#c8402a', '#e8c83a'][R.int(0, 3)] }); }
    S.leaves.forEach(l => { l.x += l.vx * dt; l.y += l.vy * dt + Math.sin(m.t * 4 + l.r) * 20 * dt; l.r += dt * 4; }); S.leaves = S.leaves.filter(l => l.x > -40 && l.x < 1320);
    S.piles.forEach((p, k) => { if (p.gone) { p.gone -= dt; if (p.gone <= 0) S.piles[k] = Object.assign(this.newPile(S, k), { grow: 0 }); } else p.grow = Math.min(1, p.grow + dt * 2); });
    S.b.forEach((b, i) => {
      b.msgT = Math.max(0, b.msgT - dt); b.stun = Math.max(0, b.stun - dt);
      if (b.dive > 0) { b.dive -= dt; b.vx *= 0.8; b.vy *= 0.8; if (b.dive <= 0) this.dig(m, S, i); MGH.integrate(b, dt, 30, 150, 1250, 715); return; }
      const ax = m.axis(i); MGH.steer(b, b.stun > 0 ? 0 : ax.x, b.stun > 0 ? 0 : ax.y, dt, 1900, 330);
      if (W.on) b.vx += W.dir * 420 * dt;
      MGH.integrate(b, dt, 30, 150, 1250, 715);
      if (m.pressed(i, 'a') && b.stun <= 0) { const p = S.piles.find(q => !q.gone && q.grow > 0.6 && Math.hypot(q.x - b.x, q.y - b.y) < 70); if (p) { b.dive = 0.55; b.pile = S.piles.indexOf(p); b.vx = (p.x - b.x) * 3; b.vy = (p.y - b.y) * 3; Sfx.tone(300, 0.1, 'triangle', 0.03); } }
    });
    MGH.collide(S.b, 0.8);
    // the squirrel: picks the leader-ish player, scampers over, pinches an acorn, then runs off
    const Q = S.sq; Q.t += dt; Q.cd -= dt;
    if (Q.carry > 0) { Q.carry -= dt; } else if (Q.cd <= 0) { if (Q.tgt < 0 || !S.b[Q.tgt]) { const cand = [0, 1, 2, 3].filter(i => S.b[i].n > 0); Q.tgt = cand.length ? cand[R.int(0, cand.length - 1)] : R.int(0, 3); }
      const T = S.b[Q.tgt], dx = T.x - Q.x, dy = T.y - Q.y, d = Math.hypot(dx, dy) || 1; Q.vx += (dx / d * 300 - Q.vx) * dt * 3; Q.vy += (dy / d * 300 - Q.vy) * dt * 3;
      if (d < 36 && T.dive <= 0) { if (T.n > 0) { T.n--; T.msg = '🐿️ pinched!'; T.msgT = 1.2; MGH.pop('−1', T.x, T.y - 70, '#ff8a8a', 22); } T.stun = 0.5; Q.carry = 1.6; Q.cd = R.range(3.5, 5.5); Q.tgt = -1; const a = Math.random() * 6.28; Q.vx = Math.cos(a) * 380; Q.vy = Math.sin(a) * 380; Sfx.tone(1200, 0.06, 'square', 0.03); } }
    else { Q.vx *= 1 - dt * 1.5; Q.vy *= 1 - dt * 1.5; }
    Q.x = clamp(Q.x + Q.vx * dt, 40, 1240); Q.y = clamp(Q.y + Q.vy * dt, 160, 700); if (Q.x <= 40 || Q.x >= 1240) Q.vx *= -1; if (Q.y <= 160 || Q.y >= 700) Q.vy *= -1;
  },
  dig(m, S, i) {
    const b = S.b[i], p = S.piles[b.pile]; if (!p || p.gone) return;
    const got = p.acorns + (p.gold ? 3 : 0); b.n += got; b.msg = got ? (p.gold ? '✨ golden!' : `+${got}`) : 'just leaves!'; b.msgT = 1.2;
    MGH.pop(got ? `+${got}` : 'leaves…', p.x, p.y - 60, got ? m.players[i].color : '#d8c8a8', got > 2 ? 30 : 22); MGH.burst(p.x, p.y, '#e8842a', 18); Sfx.tone(got ? 880 : 220, 0.12, 'triangle', 0.04);
    p.gone = R.range(2.5, 4);
  },
  bot(m, S, i, dt) {
    const b = S.b[i], v = m.vin[i], B = S.botT[i]; v.a = false; v.ax = v.ay = 0; if (b.dive > 0) return;
    const Q = S.sq; if (Q.carry <= 0 && Q.tgt === i && Math.hypot(Q.x - b.x, Q.y - b.y) < 160) { const d = Math.hypot(b.x - Q.x, b.y - Q.y) || 1; v.ax = (b.x - Q.x) / d; v.ay = (b.y - Q.y) / d; return; }
    B.t -= dt; const live = S.piles.map((p, k) => k).filter(k => !S.piles[k].gone && S.piles[k].grow > 0.5);
    if (!live.length) return; if (B.pile < 0 || S.piles[B.pile].gone || B.t <= 0) { B.pile = live.reduce((a, k) => { const p = S.piles[k], q = S.piles[a]; return Math.hypot(p.x - b.x, p.y - b.y) / (p.big ? 1.4 : 1) < Math.hypot(q.x - b.x, q.y - b.y) / (q.big ? 1.4 : 1) ? k : a; }); B.t = R.range(1.5, 3); }
    const p = S.piles[B.pile], dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
    if (d > 50) { v.ax = dx / d; v.ay = dy / d; } else if (Math.random() < dt * 6) v.a = true;
  },
  score(m, S) { return S.b.map(b => b.n); },
  fmt(s) { return `${s} acorns`; },
  hud(m, S, i) { return `🌰 ${S.b[i].n}`; },
  acorn(g, x, y, s, gold) {
    g.fillStyle = gold ? '#ffd34d' : '#a8642a'; g.beginPath(); g.ellipse(x, y + 3 * s, 7 * s, 8 * s, 0, 0, 7); g.fill();
    g.fillStyle = gold ? '#c8901a' : '#6a3a1a'; g.beginPath(); g.ellipse(x, y - 3 * s, 8 * s, 4.5 * s, 0, 0, 7); g.fill(); g.fillRect(x - 1 * s, y - 10 * s, 2 * s, 5 * s);
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(x - 2.5 * s, y + 2 * s, 2 * s, 3 * s, 0, 0, 7); g.fill();
  },
  draw(m, S, g) {
    // autumn park: amber sky, a row of fiery trees, a lawn strewn with leaves, a winding path and a bench
    g.fillStyle = MGH.grad(g, 40, 170, ['#f8c890', '#fde6c0']); g.fillRect(0, 40, 1280, 130);
    MGH.hills(g, 90, 80, 0, ['rgba(200,140,90,0.45)', 'rgba(170,140,70,0.55)'], 4);
    g.fillStyle = '#8aaa4a'; g.fillRect(0, 150, 1280, 570); MGH.lawn(g, 0, 150, 1280, 570, m.t, 80, false);
    g.fillStyle = 'rgba(200,120,40,0.12)'; g.fillRect(0, 150, 1280, 570);
    g.strokeStyle = '#d8c09a'; g.lineWidth = 46; g.lineCap = 'round'; g.beginPath(); g.moveTo(-40, 700); g.bezierCurveTo(300, 560, 500, 720, 760, 520); g.bezierCurveTo(940, 380, 1100, 470, 1320, 300); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 4; g.stroke();
    for (let k = 0; k < 160; k++) { const x = MGH.hash(k) * 1280, y = 160 + MGH.hash(k + 40) * 560; g.save(); g.translate(x, y); g.rotate(MGH.hash(k + 9) * 6); g.fillStyle = ['#e8642a', '#f4a830', '#c8402a', '#e8c83a', '#a8542a'][k % 5]; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(0, 0, 6, 3, 0, 0, 7); g.fill(); g.restore(); }
    for (let k = 0; k < 7; k++) { const x = 70 + k * 190, y = 170, sw = Math.sin(m.t * 1.2 + k) * 3; g.fillStyle = '#6a4224'; g.fillRect(x - 7, y - 50, 14, 56); for (const [dx, dy, r, c] of [[-26, -70, 34, '#c8502a'], [24, -74, 32, '#e8842a'], [0, -98, 38, '#f4a830'], [-4, -64, 30, '#d8642a']]) { g.fillStyle = c; g.beginPath(); g.arc(x + dx + sw, y + dy, r, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.15)'; g.beginPath(); g.arc(x - 10 + sw, y - 108, 14, 0, 7); g.fill(); }
    { const bx = 1160, by = 640; g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(bx - 46, by + 4, 96, 8); g.fillStyle = '#7a4a22'; g.fillRect(bx - 50, by - 24, 100, 8); g.fillRect(bx - 50, by - 8, 100, 8); g.fillStyle = '#3a3a40'; g.fillRect(bx - 44, by - 24, 5, 30); g.fillRect(bx + 40, by - 24, 5, 30); }
    // leaf piles
    const ents = [];
    S.piles.forEach(p => { if (p.gone) return; ents.push({ y: p.y, f: () => { const s = (p.big ? 1.35 : 1) * (0.3 + 0.7 * p.grow); g.fillStyle = 'rgba(80,40,10,0.22)'; g.beginPath(); g.ellipse(p.x, p.y + 8, 56 * s, 16 * s, 0, 0, 7); g.fill();
      for (let k = 0; k < 26; k++) { const a = MGH.hash(p.seed + k) * Math.PI, rr = MGH.hash(p.seed + k + 30), lx = p.x + Math.cos(a) * 46 * s * rr * (MGH.hash(k + p.seed) < 0.5 ? -1 : 1), ly = p.y - Math.sin(a) * 30 * s * rr; g.save(); g.translate(lx, ly); g.rotate(MGH.hash(p.seed + k * 3) * 6); g.fillStyle = ['#e8642a', '#f4a830', '#c8402a', '#e8c83a', '#b8542a'][k % 5]; g.beginPath(); g.ellipse(0, 0, 10 * s, 5 * s, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,40,10,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-8 * s, 0); g.lineTo(8 * s, 0); g.stroke(); g.restore(); }
      if (p.gold && Math.sin(m.t * 5 + p.seed) > 0.6) { g.fillStyle = '#fff6a0'; g.fillRect(p.x - 1, p.y - 30 * s - 5, 2, 10); g.fillRect(p.x - 5, p.y - 30 * s - 1, 10, 2); } } }); });
    S.b.forEach((b, i) => ents.push({ y: b.y, f: () => {
      if (b.dive > 0) { const k = b.dive / 0.55; g.save(); g.globalAlpha = 0.4 + 0.6 * k; MGH.drawBody(g, Object.assign({}, b, { y: b.y + (1 - k) * 16 }), m.players[i], '', 'effort'); g.restore(); for (let q = 0; q < 5; q++) { const a = m.t * 9 + q * 1.3; g.fillStyle = ['#e8642a', '#f4a830', '#c8402a'][q % 3]; g.beginPath(); g.ellipse(b.x + Math.cos(a) * 30, b.y - 20 + Math.sin(a) * 18, 7, 3.5, a, 0, 7); g.fill(); } }
      else MGH.drawBody(g, b, m.players[i], '', b.stun > 0 ? 'hurt' : b.msgT > 0 && b.msg.startsWith('+') ? 'cheer' : null);
      if (b.n > 0) { this.acorn(g, b.x - 14, b.y - 84, 1.1, false); MGH.text(g, `${b.n}`, b.x + 6, b.y - 78, 16, '#fff', 'left', 'bold'); }
      if (b.msgT > 0) MGH.text(g, b.msg, b.x, b.y - 104, 15, m.players[i].color, 'center', 'bold'); } }));
    { const Q = S.sq; ents.push({ y: Q.y, f: () => { const f = Q.vx >= 0 ? 1 : -1, hop = Math.abs(Math.sin(Q.t * 14)) * 5; g.save(); g.translate(Q.x, Q.y); g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(0, 4, 16, 5, 0, 0, 7); g.fill(); g.translate(0, -hop); g.scale(f, 1);
      g.fillStyle = '#a8642a'; g.beginPath(); g.moveTo(-8, -6); g.bezierCurveTo(-34, -10, -34, -46, -14, -44); g.bezierCurveTo(-24, -34, -18, -20, -6, -14); g.fill();
      g.fillStyle = '#b8743a'; g.beginPath(); g.ellipse(0, -8, 12, 9, 0, 0, 7); g.fill(); g.beginPath(); g.arc(10, -18, 8, 0, 7); g.fill(); g.fillStyle = '#f4d8b0'; g.beginPath(); g.ellipse(3, -6, 6, 5, 0, 0, 7); g.fill();
      g.fillStyle = '#8a4a1a'; g.beginPath(); g.moveTo(8, -24); g.lineTo(10, -32); g.lineTo(13, -24); g.fill(); g.fillStyle = '#1a0a05'; g.beginPath(); g.arc(13, -19, 1.8, 0, 7); g.arc(18, -16, 1.4, 0, 7); g.fill();
      if (Q.carry > 0) this.acorn(g, 18, -10, 0.8, false); g.restore(); } }); }
    ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
    S.leaves.forEach(l => { g.save(); g.translate(l.x, l.y); g.rotate(l.r); g.fillStyle = l.c; g.beginPath(); g.ellipse(0, 0, 8, 4, 0, 0, 7); g.fill(); g.restore(); });
    if (S.wind.on) MGH.label(g, S.wind.dir > 0 ? '🍂 GUST →' : '← GUST 🍂', 640, 120, 24, '#fff6e0', 'rgba(120,60,20,0.55)');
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
