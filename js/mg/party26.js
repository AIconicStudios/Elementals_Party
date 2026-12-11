'use strict';
// Turbo Goal (2v2 rocket cars + a giant ball) and Block Barrage (1v3 fortress demolition)

// ======================================================================== TURBO GOAL
MG.def({
  id: 'turbogoal', name: 'Turbo Goal', type: 'Arena', mode: '2v2', controls: 'Move + buttons', dur: 90, sport: true,
  rows: [['stick', 'Drive · in the air, aim your nose'], ['a', 'Jump (press again in the air to double jump)'], ['b', 'Hold for rocket boost']],
  how: 'Two against two in little rocket cars and one GIANT ball! Drive into the ball to knock it. Press A to jump and A again in the air for a double jump. Hold B to fire your rocket — it pushes you the way your nose points, so in the air you can aim with the stick and fly up to hit the ball high. Boost refills slowly, or drive over the glowing pads. RED scores in the goal on the RIGHT, BLUE on the LEFT.',
  wins: 'The team with more goals.',
  X0: 40, X1: 1240, FLOOR: 650, CEIL: 118, GH: 190, BR: 36, CR: 30, CH: 18,
  init(m, S) {
    S.goals = [0, 0]; S.flash = null; S.pause = 0;
    S.pads = [200, 640, 1080].map(x => ({ x, t: 0 }));
    S.bot = [0, 1, 2, 3].map(() => ({ jcd: 0, think: 0, tx: 640, att: true, err: R.range(-30, 30), lazy: R.range(0.85, 1.1), wait: 0 }));
    this.kickoff(m, S); S.pause = 1.2;
  },
  kickoff(m, S) {
    const k = [0, 0];
    S.c = m.players.map((p, i) => { const tm = m.teamOf(i), j = k[tm]++, x = tm === 0 ? (j ? 170 : 360) : (j ? 1110 : 920), f = tm === 0 ? 1 : -1;
      return { x, y: this.FLOOR - this.CH, vx: 0, vy: 0, f, th: f > 0 ? 0 : Math.PI, ground: true, jumps: 0, jt: 0, spin: 0, boost: 40, bst: false, bump: 0 }; });
    S.ball = { x: 640 + R.range(-50, 50), y: this.FLOOR - 300 - R.range(0, 60), vx: R.range(-90, 90), vy: 0, rot: 0 };
  },
  update(m, S, dt) {
    if (S.flash) { S.flash.t -= dt; if (S.flash.t <= 0) S.flash = null; }
    if (S.pause > 0) { S.pause -= dt; if (S.pause <= 0 && S.reset) { S.reset = false; this.kickoff(m, S); S.pause = 1.0; } return; }
    const F = this.FLOOR, B = S.ball;
    S.pads.forEach(p => { p.t = Math.max(0, p.t - dt); });
    S.c.forEach((c, i) => {
      const a = m.axis(i); c.bump = Math.max(0, c.bump - dt);
      if (c.ground) {
        c.vx += (a.x * 480 - c.vx) * Math.min(1, dt * 4);
        if (Math.abs(a.x) > 0.2) { c.f = Math.sign(a.x); c.th = c.f > 0 ? 0 : Math.PI; }
        if (m.pressed(i, 'a')) { c.vy = -640; c.ground = false; c.jumps = 1; c.jt = 0; Sfx.tone(380, 0.06, 'triangle', 0.04); }
      } else {
        c.jt += dt; c.spin = Math.max(0, c.spin - dt * 2.5);
        if (Math.hypot(a.x, a.y) > 0.35) { const want = Math.atan2(a.y, a.x); let d = want - c.th; d = Math.atan2(Math.sin(d), Math.cos(d)); c.th += clamp(d, -7 * dt, 7 * dt); }
        c.vx += a.x * 160 * dt;
        if (m.pressed(i, 'a') && c.jumps < 2 && c.jt < 1.5) { c.vy = Math.min(c.vy, 0) - 470; c.vx += a.x * 220; c.jumps = 2; c.spin = 1; Sfx.tone(520, 0.06, 'triangle', 0.04); }
      }
      c.bst = m.held(i, 'b') && c.boost > 0;
      if (c.bst) { c.vx += Math.cos(c.th) * 1500 * dt; c.vy += Math.sin(c.th) * 1500 * dt; c.boost = Math.max(0, c.boost - 34 * dt); }
      else c.boost = Math.min(100, c.boost + 5 * dt);
      c.vy += 1500 * dt;
      const sp = Math.hypot(c.vx, c.vy), cap = c.ground ? (c.bst ? 860 : 520) : 1050; if (sp > cap && (c.ground || sp > 1050)) { c.vx *= cap / sp; if (!c.ground) c.vy *= cap / sp; }
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (c.y >= F - this.CH) { c.y = F - this.CH; if (c.vy > 0) c.vy = 0; if (!c.ground) { c.ground = true; c.jumps = 0; c.f = Math.cos(c.th) >= 0 ? (Math.abs(c.vx) > 40 ? Math.sign(c.vx) : 1) : -1; if (Math.abs(c.vx) > 40) c.f = Math.sign(c.vx); c.th = c.f > 0 ? 0 : Math.PI; } }
      else if (c.ground && c.y < F - this.CH - 2) c.ground = false;
      if (c.y < this.CEIL + this.CH) { c.y = this.CEIL + this.CH; c.vy = Math.abs(c.vy) * 0.3; }
      if (c.x < this.X0 + 32) { c.x = this.X0 + 32; c.vx = Math.abs(c.vx) * 0.3; } if (c.x > this.X1 - 32) { c.x = this.X1 - 32; c.vx = -Math.abs(c.vx) * 0.3; }
      if (c.ground) S.pads.forEach(p => { if (p.t <= 0 && Math.abs(p.x - c.x) < 40) { c.boost = Math.min(100, c.boost + 45); p.t = 5; Sfx.tone(900, 0.08, 'sine', 0.04); } });
    });
    // cars bump each other
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const A = S.c[a], C = S.c[b], d = Math.hypot(C.x - A.x, C.y - A.y);
      if (d < 58 && d > 0) { const nx = (C.x - A.x) / d, ny = (C.y - A.y) / d, push = (58 - d) / 2; A.x -= nx * push; A.y -= ny * push * 0.5; C.x += nx * push; C.y += ny * push * 0.5;
        const rel = (C.vx - A.vx) * nx + (C.vy - A.vy) * ny; if (rel < 0) { A.vx += rel * nx * 0.6; A.vy += rel * ny * 0.6; C.vx -= rel * nx * 0.6; C.vy -= rel * ny * 0.6; if (rel < -300 && !A.bump) { A.bump = C.bump = 0.4; Sfx.tone(160, 0.08, 'square', 0.04); } } } }
    // ball
    B.vy += 980 * dt; B.vx *= 1 - 0.15 * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.rot += B.vx * dt / this.BR;
    S.c.forEach((c, i) => { const dx = B.x - c.x, dy = B.y - c.y, d = Math.hypot(dx, dy), md = this.BR + this.CR;
      if (d < md && d > 0) { const nx = dx / d, ny = dy / d; B.x = c.x + nx * md; B.y = c.y + ny * md;
        const rel = (B.vx - c.vx) * nx + (B.vy - c.vy) * ny;
        if (rel < 0) { const nose = Math.cos(c.th) * nx + Math.sin(c.th) * ny, k = c.bst && nose > 0.5 ? 1.2 : 1;
          B.vx -= 1.55 * rel * nx * 0.85 * k; B.vy -= 1.55 * rel * ny * 0.85 * k; B.vx += nx * 90; B.vy += ny * 90 - 40; c.vx += rel * nx * 0.12; c.vy += rel * ny * 0.12;
          S.last = i; if (rel < -250) { Sfx.tone(240 + Math.min(400, -rel * 0.3), 0.06, 'square', 0.05); MGH.burst(B.x - nx * this.BR, B.y - ny * this.BR, ['#fff', m.players[i].color], 6, { speed: 160 }); } } } });
    const sp = Math.hypot(B.vx, B.vy); if (sp > 1500) { B.vx *= 1500 / sp; B.vy *= 1500 / sp; }
    const top = F - this.GH, mouth = B.y > top + this.BR * 0.4;
    if (B.y > F - this.BR) { B.y = F - this.BR; B.vy = -Math.abs(B.vy) * 0.72; if (Math.abs(B.vy) < 60) B.vy = 0; B.vx *= 0.995; }
    if (B.y < this.CEIL + this.BR) { B.y = this.CEIL + this.BR; B.vy = Math.abs(B.vy) * 0.78; }
    if (!mouth || (B.x > this.X0 + this.BR && B.x < this.X1 - this.BR)) {
      if (B.x < this.X0 + this.BR) { B.x = this.X0 + this.BR; B.vx = Math.abs(B.vx) * 0.78; } if (B.x > this.X1 - this.BR) { B.x = this.X1 - this.BR; B.vx = -Math.abs(B.vx) * 0.78; }
    }
    // the crossbar
    for (const gx of [this.X0, this.X1]) { const d = Math.hypot(B.x - gx, B.y - top); if (d < this.BR + 6) { const nx = (B.x - gx) / d, ny = (B.y - top) / d; B.x = gx + nx * (this.BR + 6); B.y = top + ny * (this.BR + 6); const r = B.vx * nx + B.vy * ny; if (r < 0) { B.vx -= 1.7 * r * nx; B.vy -= 1.7 * r * ny; } } }
    if (B.x < this.X0 - 4 || B.x > this.X1 + 4) { const tm = B.x > 640 ? 0 : 1; S.goals[tm]++; S.flash = { tm, t: 2.2 }; S.pause = 2.2; S.reset = true;
      Sfx.crowd('cheer'); Sfx.whistle(); MGH.shake(12); for (let k = 0; k < 3; k++) MGH.burst(B.x, B.y, [MG.TEAMC[tm], '#fff', '#ffd34d'], 30, { speed: 420, life: 1.2 }); }
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], c = S.c[i], B = S.ball, Bt = S.bot[i], tm = m.teamOf(i), dir = tm === 0 ? 1 : -1, own = tm === 0 ? this.X0 : this.X1;
    v.a = false; v.b = false; v.ax = 0; v.ay = 0; Bt.jcd -= dt;
    if (S.pause > 0) return;
    const mate = S.c.findIndex((o, j) => j !== i && m.teamOf(j) === tm), M = S.c[mate];
    // the teammate nearer to the ball (from behind) attacks, the other guards the goal
    const myD = Math.abs(c.x - (B.x - dir * 60)) + (dir * (c.x - B.x) > 0 ? 260 : 0), mtD = Math.abs(M.x - (B.x - dir * 60)) + (dir * (M.x - B.x) > 0 ? 260 : 0);
    const attack = myD <= mtD || Math.abs(B.x - own) < 320;
    // decisions refresh with a small human-like delay
    Bt.think -= dt;
    if (Bt.think <= 0) { Bt.think = R.range(0.12, 0.3); Bt.err = R.range(-40, 40);
      const behind = dir * (B.x - c.x) > 0, danger = Math.abs(B.x - own) < 420 && -dir * B.vx > 150;
      let tx;
      if (danger && !behind) tx = own + dir * 70; // race back to guard the goal
      else if (attack) { tx = behind ? B.x - dir * 20 : B.x - dir * 150; if (behind && Math.abs(B.x - c.x) < 160 && B.y > this.FLOOR - 110) tx = B.x + dir * 40; }
      else tx = lerp(own, B.x, 0.35) + Bt.err;
      Bt.tx = clamp(tx + Bt.err * 0.3, this.X0 + 40, this.X1 - 40); Bt.att = attack; Bt.danger = danger && !behind; }
    const tx = Bt.tx, dx = tx - c.x;
    if (c.ground) {
      v.ax = clamp(dx / 70, -1, 1) * Bt.lazy;
      if ((Math.abs(dx) > 340 || Bt.danger) && c.boost > 25 && Math.sign(dx) === c.f) v.b = true;
      // jump for a ball that is above and close
      const bx = B.x - c.x, by = c.y - B.y;
      if (attack && Bt.jcd <= 0 && Math.random() < 0.25 && Math.abs(bx) < 150 && by > 70 && by < 420 && B.vy > -300) { v.a = true; Bt.jcd = 0.4; }
    } else {
      // in the air: point the nose at the ball (slightly behind it) and boost
      const ax = B.x - dir * 24 - c.x, ay = B.y + 10 - c.y, l = Math.hypot(ax, ay) || 1;
      v.ax = ax / l; v.ay = ay / l;
      if (c.jumps === 1 && c.jt > 0.18 && Bt.jcd <= 0 && ay < -40) { v.a = true; Bt.jcd = 0.3; }
      const nose = Math.cos(c.th) * ax / l + Math.sin(c.th) * ay / l;
      if (attack && c.boost > 8 && nose > 0.8 && l < 420) v.b = true;
    }
  },
  score(m, S) { return [0, 1, 2, 3].map(i => S.goals[m.teamOf(i)]); },
  fmt(s) { return `${s} goals`; },
  hud(m, S, i) { return `⚡ ${Math.round(S.c[i].boost)}`; },
  car(g, c, p, t, i) {
    g.save(); g.translate(c.x, c.y); g.rotate(c.th + (c.spin > 0 ? (1 - c.spin) * Math.PI * 2 * (Math.cos(c.th) >= 0 ? 1 : -1) : 0)); if (Math.cos(c.th) < 0) g.scale(1, -1);
    // rocket flame
    if (c.bst) { for (let k = 0; k < 4; k++) { const L = 18 + k * 9 + Math.sin(t * 40 + k) * 4; g.globalAlpha = 0.9 - k * 0.18; g.fillStyle = ['#fff6c0', '#ffd34d', '#ff8a3d', '#ff4a2a'][k]; g.beginPath(); g.ellipse(-38 - L * 0.5, 0, L * 0.6, 7 - k, 0, 0, 7); g.fill(); } g.globalAlpha = 1; }
    // body
    g.fillStyle = 'rgba(0,0,0,0.25)'; MGH.rr(g, -34, -6, 70, 22, 8); g.fill();
    g.fillStyle = MGH.grad(g, -16, 14, [Char.shade(p.color, 0.35), p.color, Char.shade(p.color, -0.35)]); g.beginPath(); g.moveTo(-36, 10); g.lineTo(-34, -8); g.lineTo(-10, -12); g.lineTo(20, -12); g.lineTo(36, -2); g.lineTo(38, 10); g.closePath(); g.fill();
    g.strokeStyle = Char.shade(p.color, -0.5); g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-26, -9, 40, 3);
    g.fillStyle = '#556'; MGH.rr(g, -42, -8, 10, 14, 3); g.fill(); g.fillStyle = '#223'; g.beginPath(); g.arc(-42, -1, 4, 0, 7); g.fill();
    g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(35, 2, 3.5, 0, 7); g.fill();
    // wheels
    for (const wx of [-22, 22]) { g.fillStyle = '#1a1a22'; g.beginPath(); g.arc(wx, 12, 9, 0, 7); g.fill(); g.fillStyle = '#9aa'; g.beginPath(); g.arc(wx, 12, 4, 0, 7); g.fill(); g.strokeStyle = '#666'; g.lineWidth = 1.5; const r = c.x / 9; g.beginPath(); g.moveTo(wx + Math.cos(r) * 7, 12 + Math.sin(r) * 7); g.lineTo(wx - Math.cos(r) * 7, 12 - Math.sin(r) * 7); g.stroke(); }
    Char.draw(g, -2, -24, 15, p.el.id, p.color, { mood: c.bst ? 'excited' : c.bump > 0 ? 'dizzy' : 'determined', seed: i, look: { x: 1, y: 0 }, noFeet: true });
    g.restore();
  },
  draw(m, S, g) {
    const t = m.t, F = this.FLOOR, X0 = this.X0, X1 = this.X1, top = F - this.GH;
    // night stadium: stands, crowd, light towers
    g.fillStyle = MGH.grad(g, 40, 720, ['#0c1430', '#1a2450', '#141c3a']); g.fillRect(0, 40, 1280, 680);
    for (const lx of [120, 1160]) { g.fillStyle = '#2a3050'; g.fillRect(lx - 4, 40, 8, 70); g.fillStyle = '#e8f0ff'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(lx - 18 + q * 12, 50, 4, 0, 7); g.fill(); } MGH.glow(g, lx, 52, 120, 'rgba(220,235,255,0.35)'); }
    for (let r = 0; r < 3; r++) for (let k = 0; k < 44; k++) { const x = 20 + k * 29 + (r % 2) * 14, y = 60 + r * 18 + Math.abs(Math.sin(t * 6 + k * 1.7 + r)) * (S.flash ? 6 : 1.5); g.fillStyle = ['#ff6a6a', '#6aa8ff', '#ffd34d', '#8ae08a', '#e8e0ff', '#ff9ad0'][(k * 7 + r * 3) % 6]; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    // arena glass box
    g.fillStyle = 'rgba(160,200,255,0.06)'; g.fillRect(X0, this.CEIL, X1 - X0, F - this.CEIL);
    g.strokeStyle = 'rgba(180,220,255,0.35)'; g.lineWidth = 4; g.strokeRect(X0, this.CEIL, X1 - X0, F - this.CEIL);
    g.strokeStyle = 'rgba(180,220,255,0.10)'; g.lineWidth = 1; for (let x = X0 + 100; x < X1; x += 100) { g.beginPath(); g.moveTo(x, this.CEIL); g.lineTo(x - 40, F); g.stroke(); }
    // midfield logo + team halves
    g.fillStyle = 'rgba(255,90,90,0.07)'; g.fillRect(X0, this.CEIL, 600, F - this.CEIL); g.fillStyle = 'rgba(80,140,255,0.07)'; g.fillRect(640, this.CEIL, 600, F - this.CEIL);
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(640, this.CEIL); g.lineTo(640, F); g.stroke(); g.beginPath(); g.arc(640, (F + this.CEIL) / 2, 70, 0, 7); g.stroke();
    // goals with nets
    [[X0, -1, 0], [X1, 1, 1]].forEach(([gx, s, tm]) => { const col = MG.TEAMC[tm];
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(s < 0 ? 0 : X1, top, X0, this.GH);
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1; for (let y = top; y <= F; y += 14) { g.beginPath(); g.moveTo(gx, y); g.lineTo(gx + s * 40, y + 6); g.stroke(); } for (let k = 0; k <= 3; k++) { g.beginPath(); g.moveTo(gx + s * k * 13, top); g.lineTo(gx + s * k * 13, F); g.stroke(); }
      g.fillStyle = col; g.fillRect(gx - 4, top - 6, 8, this.GH + 6); g.fillRect(Math.min(gx, gx + s * 40), top - 6, 40, 8); MGH.glow(g, gx, top + this.GH / 2, 90, col, 0.35); });
    // turf floor
    g.fillStyle = MGH.grad(g, F, 720, ['#3a9a4a', '#226a30']); g.fillRect(0, F, 1280, 70);
    for (let x = 0; x < 1280; x += 80) { g.fillStyle = (x / 80) % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'; g.fillRect(x, F, 80, 70); }
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(0, F, 1280, 3);
    // boost pads
    S.pads.forEach(p => { const on = p.t <= 0; g.fillStyle = on ? '#ffb030' : '#5a4a30'; g.beginPath(); g.ellipse(p.x, F + 4, 30, 7, 0, 0, 7); g.fill(); if (on) { MGH.glow(g, p.x, F - 6, 40, '#ffc040', 0.5 + 0.3 * Math.sin(t * 6)); for (let q = 0; q < 3; q++) { const ph = (t * 1.5 + q / 3) % 1; g.globalAlpha = 1 - ph; g.fillStyle = '#ffe080'; g.fillRect(p.x - 2 + (q - 1) * 12, F - 6 - ph * 30, 4, 8); } g.globalAlpha = 1; } });
    // ball shadow, ball
    const B = S.ball, sh = clamp(1 - (F - B.y) / 500, 0.2, 1); MGH.shadow(g, B.x, F + 2, this.BR * sh, 0.35 * sh);
    S.c.forEach(c => MGH.shadow(g, c.x, F + 2, 30 * clamp(1 - (F - c.y) / 500, 0.3, 1), 0.3));
    MGH.glow(g, B.x, B.y, this.BR * 1.8, 'rgba(255,255,255,0.25)');
    g.save(); g.translate(B.x, B.y); g.rotate(B.rot);
    const gr = g.createRadialGradient(-12, -12, 4, 0, 0, this.BR); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#b8c4d8'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, this.BR, 0, 7); g.fill();
    g.fillStyle = '#3a4a6a'; for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.beginPath(); for (let q = 0; q < 5; q++) { const b = a + q * 1.2566; g.lineTo(Math.cos(a) * 22 + Math.cos(b) * 8, Math.sin(a) * 22 + Math.sin(b) * 8); } g.closePath(); g.fill(); }
    g.beginPath(); for (let q = 0; q < 5; q++) { const b = q * 1.2566; g.lineTo(Math.cos(b) * 9, Math.sin(b) * 9); } g.closePath(); g.fill();
    g.restore(); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2; g.beginPath(); g.arc(B.x, B.y, this.BR, 0, 7); g.stroke();
    // cars + boost bars
    S.c.forEach((c, i) => { const p = m.players[i]; this.car(g, c, p, t, i);
      g.fillStyle = 'rgba(0,0,0,0.55)'; MGH.rr(g, c.x - 26, c.y + 26, 52, 7, 3); g.fill(); g.fillStyle = c.boost > 25 ? '#ffb030' : '#ff6a4a'; MGH.rr(g, c.x - 25, c.y + 27, 50 * c.boost / 100, 5, 2); g.fill();
      g.fillStyle = MG.TEAMC[m.teamOf(i)]; g.beginPath(); g.moveTo(c.x - 6, c.y - 58); g.lineTo(c.x + 6, c.y - 58); g.lineTo(c.x, c.y - 50); g.closePath(); g.fill(); });
    // scoreboard
    g.fillStyle = 'rgba(8,12,30,0.85)'; MGH.rr(g, 540, 46, 200, 50, 12); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2; g.stroke();
    MGH.text(g, String(S.goals[0]), 590, 84, 34, MG.TEAMC[0], 'center', 'bold'); MGH.text(g, ':', 640, 82, 30, '#fff', 'center', 'bold'); MGH.text(g, String(S.goals[1]), 690, 84, 34, MG.TEAMC[1], 'center', 'bold');
    if (S.flash) { const k = S.flash.t; g.globalAlpha = Math.min(1, k); MGH.label(g, `GOAL! Team ${MG.TEAMN[S.flash.tm]}`, 640, 330, 54, MG.TEAMC[S.flash.tm]); g.globalAlpha = 1; }
    else if (S.pause > 0) MGH.label(g, 'GO!', 640, 330, 44, '#ffe680');
  }
});

// ======================================================================== BLOCK BARRAGE (1 vs 3)
MG.def({
  id: 'blockbarrage', name: 'Block Barrage', type: 'Skill', mode: '1v3', controls: 'Cursor + button', dur: 0, cursor: true,
  rows: [['cursor', 'Aim your cannon at your own fortress'], ['a', 'Hold to fire']],
  how: 'One against three! Both sides have the SAME block fortress to knock down. The SOLO player has one big heavy cannon — its blast smashes every block inside the big ring, and hits the block in the very centre extra hard. The TEAM OF THREE each have a small fast cannon that hits one block at a time, so they must spread out. Glass breaks in one hit, wood in two, stone and metal take more. TNT blows up its neighbours, and a GOLD block gives your side a power-up for a few seconds. Hold A to keep firing. Flatten your fortress first — or have the least left when time runs out.',
  wins: 'First side to flatten its fortress.',
  COLS: 10, ROWS: 9, CS: 46, BASE: 650, FX: [86, 734], LIM: 55,
  MAT: { glass: { hp: 1, c: ['#c8f0ff', '#7ac8e8'] }, wood: { hp: 4, c: ['#d8a060', '#9a6430'] }, stone: { hp: 8, c: ['#b8b8c0', '#76767e'] }, metal: { hp: 12, c: ['#9ab0c8', '#4a5a70'] }, tnt: { hp: 1, c: ['#ff5a3a', '#a02010'] }, gold: { hp: 3, c: ['#ffe070', '#c8901a'] } },
  layout() {
    // a castle: towers at both edges and in the middle, walls between, battlements on top
    const C = this.COLS, Rr = this.ROWS, h = [8, 8, 5, 5, 9, 9, 5, 5, 8, 8], L = [];
    for (let c = 0; c < C; c++) { L[c] = []; for (let r = 0; r < Rr; r++) {
      if (r >= h[c]) { L[c][r] = null; continue; }
      let k = 'wood';
      if (r === 0 || r === 1) k = 'stone';
      if ((c === 4 || c === 5) && r >= 2 && r <= 5) k = 'metal';
      if ((c === 0 || c === 1 || c === 8 || c === 9) && r >= 2 && r <= 4) k = 'stone';
      if (r === h[c] - 1) k = 'glass';
      if ((c === 2 || c === 7) && r === 2) k = 'tnt';
      if ((c === 4 || c === 5) && r === 7) k = 'tnt';
      if ((c === 0 && r === 6) || (c === 9 && r === 6)) k = 'tnt';
      if (c === 4 && r === 8) k = 'gold';
      if ((c === 1 || c === 8) && r === 5) k = 'glass';
      L[c][r] = k;
    } }
    return L;
  },
  init(m, S) {
    S.solo = [0, 1, 2, 3].find(i => m.teamOf(i) === 0); if (S.solo === undefined) S.solo = 0;
    const L = this.layout();
    S.f = [0, 1].map(side => L.map((col, c) => col.map((k, r) => k ? { k, hp: this.MAT[k].hp, max: this.MAT[k].hp, fall: 0, hit: 0 } : null)));
    S.total = S.f[0].reduce((s, col) => s + col.reduce((a, b) => a + (b ? b.max : 0), 0), 0);
    S.cd = [0, 0, 0, 0]; S.power = [0, 0]; S.fx = []; S.end = 0; S.winner = -1;
    S.bot = [0, 1, 2, 3].map(i => ({ tgt: null, think: 0, sp: R.range(430, 560) * (i === S.solo ? 1.25 : 1), jit: R.range(4, 14) }));
    m.cur.forEach((c, i) => { const side = i === S.solo ? 0 : 1; c.x = this.FX[side] + this.COLS * this.CS / 2 + (side ? (i - 2) * 60 : 0); c.y = 360; });
  },
  side(S, i) { return i === S.solo ? 0 : 1; },
  cellXY(side, c, r) { return { x: this.FX[side] + c * this.CS + this.CS / 2, y: this.BASE - r * this.CS - this.CS / 2 }; },
  left(S, side) { return S.f[side].reduce((s, col) => s + col.reduce((a, b) => a + (b ? b.hp : 0), 0), 0); },
  damage(m, S, side, c, r, d) {
    const b = S.f[side][c] && S.f[side][c][r]; if (!b) return;
    b.hp -= d; b.hit = 0.15;
    if (b.hp <= 0) {
      const p = this.cellXY(side, c, r); S.f[side][c][r] = null;
      MGH.burst(p.x, p.y, this.MAT[b.k].c.concat(['#fff']), b.k === 'glass' ? 12 : 8, { speed: 220 });
      if (b.k === 'tnt') { Sfx.tone(90, 0.25, 'sawtooth', 0.06); MGH.shake(6); S.fx.push({ x: p.x, y: p.y, t: 0.4 }); for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) if (dc || dr) { const cc = c + dc, rr = r + dr; if (cc >= 0 && cc < this.COLS && rr >= 0 && rr < this.ROWS) this.damage(m, S, side, cc, rr, 3); } }
      else if (b.k === 'gold') { S.power[side] = 5; MGH.pop('POWER UP!', p.x, p.y - 30, '#ffe070', 26); Sfx.coin(); }
      else Sfx.tone(b.k === 'glass' ? 1300 : b.k === 'metal' ? 220 : 500, 0.05, 'square', 0.03);
    }
  },
  settle(S, side) { // blocks with nothing under them drop down
    const F = S.f[side];
    for (let c = 0; c < this.COLS; c++) { const col = F[c]; let w = 0;
      for (let r = 0; r < this.ROWS; r++) if (col[r]) { if (r !== w) { col[w] = col[r]; col[r] = null; col[w].fall += (r - w) * this.CS; } w++; } }
  },
  update(m, S, dt) {
    S.fx.forEach(f => f.t -= dt); S.fx = S.fx.filter(f => f.t > 0);
    S.power = S.power.map(p => Math.max(0, p - dt));
    [0, 1].forEach(side => S.f[side].forEach(col => col.forEach(b => { if (b) { b.fall = Math.max(0, b.fall - 520 * dt); b.hit = Math.max(0, b.hit - dt); } })));
    if (S.winner >= 0) { S.end += dt; if (S.end > 2) m.finish(this.score(m, S)); return; }
    for (let i = 0; i < 4; i++) {
      const side = this.side(S, i), c = m.cur[i], x0 = this.FX[side] - 40, x1 = this.FX[side] + this.COLS * this.CS + 40;
      c.x = clamp(c.x, x0, x1); c.y = clamp(c.y, 110, this.BASE);
      S.cd[i] = Math.max(0, S.cd[i] - dt);
      if (!m.held(i, 'a') || S.cd[i] > 0) continue;
      const pw = S.power[side] > 0;
      if (side === 0) { // the big heavy cannon
        S.cd[i] = 0.6; const R0 = pw ? 100 : 76;
        for (let cc = 0; cc < this.COLS; cc++) for (let r = 0; r < this.ROWS; r++) { if (!S.f[0][cc][r]) continue; const p = this.cellXY(0, cc, r); const dd = Math.hypot(p.x - c.x, p.y - c.y); if (dd < R0) this.damage(m, S, 0, cc, r, dd < 30 ? 3 : 1); }
        S.fx.push({ x: c.x, y: c.y, t: 0.3, big: R0 }); MGH.shake(3); Sfx.tone(120, 0.12, 'triangle', 0.06);
      } else { // a small quick cannon
        S.cd[i] = 0.28; let best = null, bd = 1e9;
        for (let cc = 0; cc < this.COLS; cc++) for (let r = 0; r < this.ROWS; r++) { if (!S.f[1][cc][r]) continue; const p = this.cellXY(1, cc, r), d = Math.hypot(p.x - c.x, p.y - c.y); if (d < bd) { bd = d; best = [cc, r]; } }
        if (best && bd < 32) this.damage(m, S, 1, best[0], best[1], pw ? 2 : 1);
        S.fx.push({ x: c.x, y: c.y, t: 0.12, col: m.players[i].color }); Sfx.tone(700, 0.025, 'square', 0.02);
      }
    }
    this.settle(S, 0); this.settle(S, 1);
    const l0 = this.left(S, 0), l1 = this.left(S, 1);
    if (l0 <= 0 || l1 <= 0 || m.t >= this.LIM) { S.winner = l0 <= 0 && l1 > 0 ? 0 : l1 <= 0 && l0 > 0 ? 1 : (l0 < l1 ? 0 : l1 < l0 ? 1 : 2); S.end = 0; Sfx.crowd('cheer'); }
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], B = S.bot[i], side = this.side(S, i), F = S.f[side]; v.a = false;
    if (S.winner >= 0) return;
    B.think -= dt;
    const alive = (t) => t && F[t[0]][t[1]];
    if (B.think <= 0 || !alive(B.tgt)) { B.think = side === 0 ? 0.3 : 0.35;
      let best = null, bs = -Infinity;
      if (side === 0) { // pick the spot whose ring covers the most block health
        for (let cc = 0; cc < this.COLS; cc++) for (let r = 0; r < this.ROWS; r++) { if (!F[cc][r]) continue; const p = this.cellXY(0, cc, r); let s = 0;
          for (let c2 = Math.max(0, cc - 2); c2 <= Math.min(this.COLS - 1, cc + 2); c2++) for (let r2 = Math.max(0, r - 2); r2 <= Math.min(this.ROWS - 1, r + 2); r2++) { const b = F[c2][r2]; if (b) { const q = this.cellXY(0, c2, r2); if (Math.hypot(q.x - p.x, q.y - p.y) < 76) s += Math.min(b.hp, 2) + (b.k === 'tnt' ? 4 : b.k === 'gold' ? 3 : 0); } }
          s *= R.range(0.85, 1); if (s > bs) { bs = s; best = [cc, r]; } }
      } else { // each teammate works its own band of columns, top block first, specials first
        const mates = [0, 1, 2, 3].filter(j => this.side(S, j) === 1), k = mates.indexOf(i), lo = Math.floor(k * this.COLS / 3), hi = Math.floor((k + 1) * this.COLS / 3) - 1;
        for (let pass = 0; pass < 2 && !best; pass++) for (let cc = pass ? 0 : lo; cc <= (pass ? this.COLS - 1 : hi); cc++) for (let r = this.ROWS - 1; r >= 0; r--) { const b = F[cc][r]; if (!b) continue; const s = (b.k === 'tnt' ? 30 : b.k === 'gold' ? 20 : 0) + r * 2 - b.hp + R.range(0, 3); if (s > bs) { bs = s; best = [cc, r]; } break; }
      }
      B.tgt = best;
    }
    if (!B.tgt) return;
    const p = this.cellXY(side, B.tgt[0], B.tgt[1]), there = m.botCursor(i, p.x + Math.sin(m.t * 3 + i) * B.jit, p.y + Math.cos(m.t * 2.6 + i) * B.jit, B.sp);
    if (there || Math.hypot(m.cur[i].x - p.x, m.cur[i].y - p.y) < 24) v.a = true;
  },
  score(m, S) { const pct = [0, 1].map(s => Math.round(100 * (1 - this.left(S, s) / S.total))); const w = S.winner;
    return [0, 1, 2, 3].map(i => { const s = this.side(S, i); return pct[s] + (w === s ? 50 : 0); }); },
  fmt(s) { return s > 100 ? 'flattened!' : `${s}% down`; },
  hud(m, S, i) { const s = this.side(S, i); return `${Math.round(100 * (1 - this.left(S, s) / S.total))}% down`; },
  block(g, x, y, s, b) {
    const M = this.MAT[b.k], dmg = 1 - b.hp / b.max;
    g.fillStyle = MGH.grad(g, y, y + s, M.c); g.fillRect(x + 1, y + 1, s - 2, s - 2);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 1, y + 1, s - 2, 4); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x + 1, y + s - 5, s - 2, 4);
    if (b.k === 'wood') { g.strokeStyle = 'rgba(90,50,20,0.45)'; g.lineWidth = 1.5; for (let q = 1; q < 4; q++) { g.beginPath(); g.moveTo(x + 3, y + q * s / 4); g.lineTo(x + s - 3, y + q * s / 4); g.stroke(); } }
    if (b.k === 'stone') { g.strokeStyle = 'rgba(60,60,70,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + s / 2); g.lineTo(x + s, y + s / 2); g.moveTo(x + s / 2, y); g.lineTo(x + s / 2, y + s / 2); g.moveTo(x + s / 4, y + s / 2); g.lineTo(x + s / 4, y + s); g.stroke(); }
    if (b.k === 'metal') { g.fillStyle = '#d8e4f0'; [[6, 6], [s - 6, 6], [6, s - 6], [s - 6, s - 6]].forEach(([a, c]) => { g.beginPath(); g.arc(x + a, y + c, 2.5, 0, 7); g.fill(); }); g.strokeStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.moveTo(x + 6, y + s - 10); g.lineTo(x + s - 10, y + 6); g.stroke(); }
    if (b.k === 'glass') { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 8, y + s - 10); g.lineTo(x + s - 12, y + 8); g.stroke(); }
    if (b.k === 'tnt') { g.fillStyle = '#fff'; g.fillRect(x + 4, y + s / 2 - 7, s - 8, 14); MGH.text(g, 'TNT', x + s / 2, y + s / 2 + 5, 13, '#a02010', 'center', 'bold'); }
    if (b.k === 'gold') { MGH.text(g, '★', x + s / 2, y + s / 2 + 8, 24, '#fff6c0', 'center', 'bold'); }
    if (dmg > 0) { g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + s * 0.3, y + 3); g.lineTo(x + s * 0.45, y + s * 0.45); g.lineTo(x + s * 0.3, y + s * 0.7); if (dmg > 0.45) { g.moveTo(x + s * 0.45, y + s * 0.45); g.lineTo(x + s * 0.85, y + s * 0.35); g.moveTo(x + s * 0.45, y + s * 0.45); g.lineTo(x + s * 0.6, y + s - 3); } g.stroke(); }
    if (b.hit > 0) { g.fillStyle = `rgba(255,255,255,${b.hit * 3})`; g.fillRect(x + 1, y + 1, s - 2, s - 2); }
  },
  draw(m, S, g) {
    const t = m.t, CS = this.CS;
    // a siege field at dusk: sky, hills, two camps divided by a river
    g.fillStyle = MGH.grad(g, 40, 650, ['#f4a868', '#e87a6a', '#6a5a9a']); g.fillRect(0, 40, 1280, 610);
    MGH.glow(g, 640, 420, 260, 'rgba(255,220,150,0.5)'); g.fillStyle = '#ffd890'; g.beginPath(); g.arc(640, 420, 60, 0, 7); g.fill();
    g.fillStyle = '#7a5a8a'; g.beginPath(); g.moveTo(0, 540); for (let x = 0; x <= 1280; x += 40) g.lineTo(x, 500 - Math.abs(Math.sin(x * 0.006)) * 90); g.lineTo(1280, 650); g.lineTo(0, 650); g.fill();
    g.fillStyle = '#4a6a3a'; g.beginPath(); g.moveTo(0, 600); for (let x = 0; x <= 1280; x += 40) g.lineTo(x, 590 - Math.sin(x * 0.01) * 14); g.lineTo(1280, 650); g.lineTo(0, 650); g.fill();
    g.fillStyle = MGH.grad(g, 650, 720, ['#5a8a3a', '#3a5a24']); g.fillRect(0, 650, 1280, 70);
    g.fillStyle = MGH.grad(g, 100, 720, ['rgba(80,160,220,0.0)', 'rgba(80,160,220,0.55)']); g.fillRect(622, 100, 36, 620);
    for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(630, 200 + ((k * 90 + t * 60) % 520), 20, 2); }
    // side banners
    [[0, 'SOLO', MG.TEAMC[0]], [1, 'TEAM OF 3', MG.TEAMC[1]]].forEach(([side, s, col]) => { const cx = this.FX[side] + this.COLS * CS / 2; g.fillStyle = 'rgba(0,0,0,0.45)'; MGH.rr(g, cx - 110, 50, 220, 34, 10); g.fill(); MGH.text(g, s, cx, 74, 20, col, 'center', 'bold');
      const pct = 1 - this.left(S, side) / S.total; g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, cx - 110, 90, 220, 12, 6); g.fill(); g.fillStyle = col; MGH.rr(g, cx - 110, 90, 220 * pct, 12, 6); g.fill(); MGH.text(g, `${Math.round(pct * 100)}%`, cx + 128, 101, 14, '#fff', 'left', 'bold');
      if (S.power[side] > 0) MGH.label(g, '⚡ POWER', cx, 130, 18, '#ffe070');
      [0, 1, 2, 3].filter(j => this.side(S, j) === side).forEach((j, k, arr) => { const p = m.players[j]; Char.draw(g, cx - 140 - (arr.length - 1 - k) * 34, 70, side ? 15 : 19, p.el.id, p.color, { seed: j, mood: S.winner === side ? 'cheer' : 'determined', noFeet: true }); }); });
    // fortresses
    [0, 1].forEach(side => { const X = this.FX[side];
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(X + this.COLS * CS / 2, this.BASE + 6, this.COLS * CS / 2 + 20, 12, 0, 0, 7); g.fill();
      S.f[side].forEach((col, c) => col.forEach((b, r) => { if (!b) return; const p = this.cellXY(side, c, r); this.block(g, p.x - CS / 2, p.y - CS / 2 - b.fall, CS, b); }));
      // flag on the tallest block left
      let topR = -1, topC = 4; S.f[side].forEach((col, c) => col.forEach((b, r) => { if (b && r > topR) { topR = r; topC = c; } }));
      if (topR >= 0) { const p = this.cellXY(side, topC, topR); g.strokeStyle = '#ddd'; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x, p.y - CS / 2); g.lineTo(p.x, p.y - CS / 2 - 40); g.stroke(); g.fillStyle = MG.TEAMC[side]; g.beginPath(); g.moveTo(p.x, p.y - CS / 2 - 40); g.lineTo(p.x + 26 + Math.sin(t * 5) * 3, p.y - CS / 2 - 33); g.lineTo(p.x, p.y - CS / 2 - 26); g.fill(); } });
    // blasts
    S.fx.forEach(f => { if (f.big) { g.strokeStyle = `rgba(255,220,120,${f.t * 3})`; g.lineWidth = 8; g.beginPath(); g.arc(f.x, f.y, f.big * (1.2 - f.t), 0, 7); g.stroke(); MGH.glow(g, f.x, f.y, f.big, '#ffd890', f.t * 2); }
      else if (f.col) { MGH.glow(g, f.x, f.y, 22, f.col, f.t * 6); } else { MGH.glow(g, f.x, f.y, 90, '#ff8a3a', f.t * 2.5); } });
    // cursors
    m.cur.forEach((c, i) => { const p = m.players[i], solo = i === S.solo, side = this.side(S, i), R0 = solo ? (S.power[0] > 0 ? 100 : 76) : 20, ready = S.cd[i] <= 0;
      g.strokeStyle = p.color; g.lineWidth = solo ? 6 : 3; g.globalAlpha = ready ? 1 : 0.55; g.beginPath(); g.arc(c.x, c.y, R0, 0, 7); g.stroke();
      if (solo) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.arc(c.x, c.y, R0, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(c.x, c.y, R0 - 8, 0, 7); g.stroke(); }
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(c.x - R0 - 8, c.y); g.lineTo(c.x - R0 + 10, c.y); g.moveTo(c.x + R0 - 10, c.y); g.lineTo(c.x + R0 + 8, c.y); g.moveTo(c.x, c.y - R0 - 8); g.lineTo(c.x, c.y - R0 + 10); g.moveTo(c.x, c.y + R0 - 10); g.lineTo(c.x, c.y + R0 + 8); g.stroke();
      g.globalAlpha = 1; MGH.text(g, p.name, c.x, c.y - R0 - 14, 13, p.color, 'center', 'bold'); });
    if (S.winner >= 0) MGH.label(g, S.winner === 2 ? 'DRAW!' : S.winner === 0 ? `${m.players[S.solo].name} flattens it!` : 'The team flattens it!', 640, 360, 40, '#ffe680');
  }
});
