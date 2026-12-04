'use strict';
// ======================================================================== RETRO PACK 7 — HIGHWAY RUSH, ALLEY BRAWL, RING BOUNCE, CIRCUS RING, MUD MOTO
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };
  const pulse = (m, i, k) => !m.prev[i][k];
  const nearestBy = (arr, f) => arr.reduce((b, o) => (b === null || f(o) < f(b) ? o : b), null);
  const ORD = ['1st', '2nd', '3rd', '4th'];

  // ====================================================================== HIGHWAY RUSH — weave through traffic on a scrolling highway
  const RL = 340, RR = 940, LANE = 120, laneX = k => RL + LANE / 2 + k * LANE;
  MG.def({
    id: 'highwayrush', name: 'Highway Rush', type: 'Race', controls: 'Steer + hold A gas + B brake', dur: 60,
    rows: [['stick', 'Steer left / right'], ['a', 'Hold for gas'], ['b', 'Brake']],
    how: 'Race up the highway! Hold A for gas and weave between the slow cars. Crash into traffic or roadworks and you spin out. Oil slicks spin you too. Grab ⚡ for a nitro boost. Bump into rivals to shove them — off the road the grass slows you right down. Fall too far behind and the screen tows you along, but towing doesn\'t count. Most distance driven wins!',
    wins: 'Most distance driven.',
    init(m, S) { S.p = [0, 1, 2, 3].map(i => ({ x: laneX(i) + (i > 1 ? 60 : -60) * 0, d: 0 - i * 0, v: 260, lx: 0, spin: 0, nitro: 0, drive: 0, tow: 0, face: 0 })); S.p.forEach((P, i) => { P.x = RL + 75 + i * 150; P.d = 0; }); S.cam = 0; S.obs = []; S.nextD = 500; S.fx = []; },
    spawnRow(S) {
      const d = S.nextD; S.nextD += R.range(170, 260);
      const r = Math.random();
      if (r < 0.12) { const k = R.int(0, 3); S.obs.push({ k: 'cones', d, x0: RL + k * LANE, x1: RL + (k + 2) * LANE }); return; }
      if (r < 0.22) { S.obs.push({ k: 'oil', d, x: laneX(R.int(0, 4)) }); return; }
      if (r < 0.3) { S.obs.push({ k: 'nitro', d, x: laneX(R.int(0, 4)) }); return; }
      const n = R.int(1, 3), lanes = R.shuffle([0, 1, 2, 3, 4]).slice(0, n); lanes.forEach(k => S.obs.push({ k: 'car', d: d + R.range(-30, 30), x: laneX(k), v: R.range(110, 210), col: R.pick(['#e84a4a', '#4a8ae8', '#e8c84a', '#8ae84a', '#e88ae8', '#ffffff']), truck: Math.random() < 0.2 }));
    },
    update(m, S, dt) {
      S.fx.forEach(f => f.t += dt); S.fx = S.fx.filter(f => f.t < 0.6);
      while (S.nextD < S.cam + 900) this.spawnRow(S);
      S.obs.forEach(o => { if (o.k === 'car') o.d += o.v * dt; }); S.obs = S.obs.filter(o => o.d > S.cam - 500 && !o.dead);
      S.p.forEach((P, i) => { const a = m.axis(i); P.spin = Math.max(0, P.spin - dt); P.nitro = Math.max(0, P.nitro - dt);
        const grass = P.x < RL + 6 || P.x > RR - 6, max = P.nitro > 0 ? 620 : grass ? 200 : 430;
        if (P.spin > 0) { P.v = Math.max(40, P.v - 600 * dt); P.face += dt * 14; }
        else { P.face *= 0.8; if (m.held(i, 'a')) P.v += (max - P.v) * Math.min(1, dt * (P.nitro > 0 ? 3 : 1.1)); else P.v += (Math.min(max, 220) - P.v) * Math.min(1, dt * 0.8); if (m.held(i, 'b')) P.v = Math.max(80, P.v - 500 * dt); if (P.v > max) P.v -= (P.v - max) * Math.min(1, dt * 3);
          P.lx += ((Math.abs(a.x) > 0.2 ? a.x : 0) * 280 - P.lx) * Math.min(1, dt * 10); }
        P.x = clamp(P.x + P.lx * dt, RL - 120, RR + 120); P.d += P.v * dt; P.drive += P.v * dt; });
      // keep everyone on screen: the leader sets the camera, stragglers get towed
      const lead = Math.max(...S.p.map(P => P.d)); S.cam = lead - 380;
      S.p.forEach(P => { if (P.d < S.cam - 60) { P.d = S.cam - 60; P.tow = 0.3; } else P.tow = Math.max(0, P.tow - dt); });
      // collisions
      S.p.forEach((P, i) => {
        S.obs.forEach(o => { if (o.dead) return; const dd = Math.abs(o.d - P.d);
          if (o.k === 'car' && P.spin <= 0 && dd < (o.truck ? 52 : 38) && Math.abs(o.x - P.x) < 42) { P.spin = 0.9; P.v = 80; P.lx = Math.sign(P.x - o.x || 1) * 160; S.fx.push({ x: P.x, d: P.d, t: 0 }); if (!m.bot(i)) Sfx.bad(); }
          if (o.k === 'cones' && P.spin <= 0 && dd < 22 && P.x > o.x0 - 14 && P.x < o.x1 + 14) { P.spin = 0.8; P.v = 60; S.fx.push({ x: P.x, d: P.d, t: 0 }); if (!m.bot(i)) Sfx.bad(); }
          if (o.k === 'oil' && P.spin <= 0 && dd < 26 && Math.abs(o.x - P.x) < 40) { P.spin = 0.6; if (!m.bot(i)) Sfx.tone(200, 0.2, 'sine', 0.04, 80); }
          if (o.k === 'nitro' && dd < 30 && Math.abs(o.x - P.x) < 40) { o.dead = true; P.nitro = 1.6; if (!m.bot(i)) Sfx.star(); MGH.pop('NITRO!', P.x, 300, m.players[i].color, 18); } });
        S.p.forEach((Q, j) => { if (j <= i) return; const dx = Q.x - P.x, dd = Q.d - P.d; if (Math.abs(dx) < 44 && Math.abs(dd) < 50) { const push = Math.sign(dx || 1) * (44 - Math.abs(dx)); P.x -= push / 2; Q.x += push / 2; const tv = (P.lx + Q.lx) / 2; P.lx = tv - Math.sign(dx || 1) * 180; Q.lx = tv + Math.sign(dx || 1) * 180; if (Math.abs(dd) > 20) { if (dd > 0) P.v *= 0.9; else Q.v *= 0.9; } } }); });
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = 0; v.a = true; v.b = false; if (P.spin > 0) return;
      const danger = x => S.obs.filter(o => (o.k === 'car' || o.k === 'cones' || o.k === 'oil') && o.d > P.d - 10 && o.d < P.d + 230 + (P.v - 200) * 0.4 && (o.k === 'cones' ? x > o.x0 - 30 && x < o.x1 + 30 : Math.abs(o.x - x) < 56)).reduce((s, o) => s + 1 / Math.max(10, o.d - P.d), 0);
      if (P.goal === undefined || Math.abs(P.x - P.goal) < 12 || Math.random() < 0.05) { let best = P.x, bs = 1e9; for (let k = 0; k < 5; k++) { const x = laneX(k), s = danger(x) * 1000 + Math.abs(x - P.x) * 0.02 - (S.obs.some(o => o.k === 'nitro' && Math.abs(o.x - x) < 30 && o.d > P.d && o.d < P.d + 300) ? 3 : 0); if (s < bs) { bs = s; best = x; } } P.goal = best; }
      if (Math.abs(P.goal - P.x) > 8) v.ax = Math.sign(P.goal - P.x);
      if (danger(P.x) > 1 / 50) { v.a = false; v.b = true; }
    },
    score(m, S) { return S.p.map(P => Math.round(P.drive / 10)); },
    hud(m, S, i) { return `${Math.round(S.p[i].drive / 10)} m`; },
    draw(m, S, g) {
      const t = m.t, sy = d => 600 - (d - S.cam);
      g.fillStyle = '#3a8a3a'; g.fillRect(0, 40, 1280, 680);
      for (let k = 0; k < 24; k++) { const yy = ((k * 97 + S.cam * 1) % 760) + 0; g.fillStyle = '#2a7a2a'; g.beginPath(); g.arc(k % 2 ? 120 + (k * 37) % 120 : 1100 + (k * 53) % 120, 760 - yy, 24 + (k % 3) * 8, 0, 7); g.fill(); }
      g.fillStyle = '#4a4a52'; g.fillRect(RL, 40, RR - RL, 680); g.fillStyle = '#f0f0f0'; g.fillRect(RL - 8, 40, 8, 680); g.fillRect(RR, 40, 8, 680);
      for (let k = 1; k < 5; k++) for (let y = -((S.cam * 1) % 80); y < 720; y += 80) { g.fillStyle = '#e8e8a0'; g.fillRect(RL + k * LANE - 3, y + 40, 6, 40); }
      S.obs.forEach(o => { const y = sy(o.d); if (y < 0 || y > 760) return;
        if (o.k === 'car') { const h = o.truck ? 90 : 60; g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(o.x - 24, y - h / 2 + 6, 52, h); g.fillStyle = o.col; g.fillRect(o.x - 26, y - h / 2, 52, h); g.fillStyle = '#20304a'; g.fillRect(o.x - 20, y - h / 2 + 10, 40, 12); g.fillRect(o.x - 20, y + h / 2 - 18, 40, 8); if (o.truck) { g.fillStyle = '#c8c8c8'; g.fillRect(o.x - 24, y - h / 2 + 26, 48, h - 32); } }
        else if (o.k === 'cones') { for (let x = o.x0 + 12; x < o.x1; x += 28) { g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 10, y + 10); g.lineTo(x - 10, y + 10); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 6, y - 2, 12, 4); } g.fillStyle = '#ffcc1a'; g.fillRect(o.x0 + 4, y + 12, o.x1 - o.x0 - 8, 6); }
        else if (o.k === 'oil') { g.fillStyle = 'rgba(10,10,20,0.85)'; g.beginPath(); g.ellipse(o.x, y, 34, 18, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(120,80,200,0.4)'; g.beginPath(); g.ellipse(o.x - 8, y - 4, 12, 5, 0, 0, 7); g.fill(); }
        else if (o.k === 'nitro') { MGH.glow(g, o.x, y, 30, 'rgba(120,220,255,0.6)'); g.fillStyle = '#7ae8ff'; g.beginPath(); g.moveTo(o.x + 4, y - 18); g.lineTo(o.x - 10, y + 2); g.lineTo(o.x, y + 2); g.lineTo(o.x - 4, y + 18); g.lineTo(o.x + 10, y - 2); g.lineTo(o.x, y - 2); g.closePath(); g.fill(); } });
      S.p.forEach((P, i) => { const y = sy(P.d), col = m.players[i].color; g.save(); g.translate(P.x, y); g.rotate(P.face * 0.3 + (P.spin > 0 ? P.face : 0) + P.lx * 0.0008);
        if (P.nitro > 0) { g.fillStyle = '#7ae8ff'; g.beginPath(); g.moveTo(-10, 34); g.lineTo(0, 60 + Math.sin(t * 40) * 8); g.lineTo(10, 34); g.fill(); }
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-20, -26, 44, 64); g.fillStyle = col; g.fillRect(-22, -30, 44, 64); g.fillStyle = Char.shade(col, -0.3); g.fillRect(-22, 20, 44, 10); g.fillStyle = '#1a1a2a'; g.fillRect(-26, -22, 6, 14); g.fillRect(20, -22, 6, 14); g.fillRect(-26, 12, 6, 14); g.fillRect(20, 12, 6, 14); g.restore();
        hero(g, m, i, P.x, y + 6, 12, P.spin > 0 ? 'dizzy' : 'determined', { headOnly: true });
        if (P.tow > 0) MGH.text(g, 'TOW', P.x, y + 52, 12, '#ffe680', 'center', 'bold'); });
      S.fx.forEach(f => { const y = sy(f.d); for (let q = 0; q < 6; q++) MGH.star(g, f.x + Math.cos(q + f.t * 8) * 30, y + Math.sin(q + f.t * 8) * 20, 6, '#ffe070', q, false); });
    },
  });

  // ====================================================================== ALLEY BRAWL — time your hits to the goons' openings; no mashing
  MG.def({
    id: 'alleybrawl', name: 'Alley Brawl', type: 'Arena', controls: 'Move + A punch + B dodge roll', dur: 75,
    rows: [['stick', 'Walk around the street'], ['a', 'Punch — only lands while a goon is flashing white'], ['b', 'Dodge roll (you can\'t be hit while rolling)']],
    how: 'Goons pour into the alley. A goon winds up (red "!") and swings: roll away with B or step back. Right after it swings — or when it stops to taunt — it flashes WHITE: that\'s your moment, punch with A for a knockout (+1). Punch a goon that isn\'t flashing and it blocks and swings right back! A knocked-out goon flies away and bowls over other goons in its path (+1 each). Get hit and you lose 1. Most knockouts wins!',
    wins: 'Most knockouts.',
    init(m, S) { S.p = [0, 1, 2, 3].map(i => ({ x: 380 + i * 170, y: 500 + (i % 2) * 90, face: i < 2 ? -1 : 1, stun: 0, inv: 0, cd: 0, punch: 0, roll: 0, rcd: 0, pts: 0 })); S.gn = []; S.fx = []; S.sp = 0; },
    addGoon(S) { const side = R.pick([-1, 1]); S.gn.push({ x: side < 0 ? -40 : 1320, y: R.range(450, 680), face: -side, st: 'walk', t: 0, tgt: [0, 1, 2, 3].sort((a, b) => S.gn.filter(q => q.tgt === a && q.st !== 'fly').length - S.gn.filter(q => q.tgt === b && q.st !== 'fly').length + Math.random() - 0.5)[0], vx: 0, z: 0, vz: 0, col: R.pick(['#8a4ae8', '#e8564a', '#4ab0e8', '#5ac85a']), taunt: R.range(2, 5), by: -1 }); },
    update(m, S, dt) {
      S.fx.forEach(f => f.t += dt); S.fx = S.fx.filter(f => f.t < 0.5);
      const want = Math.min(8, 3 + Math.floor(m.t / 12)); S.sp -= dt; if (S.gn.filter(q => q.st !== 'fly').length < want && S.sp <= 0) { this.addGoon(S); S.sp = 0.8; }
      S.p.forEach((P, i) => { const a = m.axis(i); P.stun = Math.max(0, P.stun - dt); P.inv = Math.max(0, P.inv - dt); P.cd = Math.max(0, P.cd - dt); P.punch = Math.max(0, P.punch - dt); P.rcd = Math.max(0, P.rcd - dt);
        if (P.roll > 0) { P.roll -= dt; P.x = clamp(P.x + P.face * 380 * dt, 40, 1240); return; }
        if (P.stun > 0) return;
        if (Math.abs(a.x) > 0.25) P.face = Math.sign(a.x); P.x = clamp(P.x + (Math.abs(a.x) > 0.2 ? a.x : 0) * 220 * dt, 40, 1240); P.y = clamp(P.y + (Math.abs(a.y) > 0.2 ? a.y : 0) * 160 * dt, 440, 690);
        if (m.pressed(i, 'b') && P.rcd <= 0) { P.roll = 0.32; P.rcd = 0.9; if (Math.abs(a.x) > 0.25) P.face = Math.sign(a.x); }
        if (m.pressed(i, 'a') && P.cd <= 0) { P.cd = 0.4; P.punch = 0.15;
          const G = nearestBy(S.gn.filter(q => (q.st !== 'fly') && (q.x - P.x) * P.face > -10 && Math.abs(q.x - P.x) < 80 && Math.abs(q.y - P.y) < 28), q => Math.abs(q.x - P.x));
          if (G) { if (G.st === 'open' || G.st === 'recover') { G.st = 'fly'; G.vx = P.face * 760; G.vz = 260; G.by = i; P.pts++; Sfx.boom(); MGH.pop('KO! +1', G.x, G.y - 90, m.players[i].color, 20); S.fx.push({ x: G.x, y: G.y - 40, t: 0 }); }
            else { G.st = 'wind'; G.t = 0.35; G.face = Math.sign(P.x - G.x) || 1; G.tgt = i; MGH.pop('BLOCK', G.x, G.y - 90, '#ffd0d0', 16); if (!m.bot(i)) Sfx.tone(160, 0.06, 'square', 0.04); } }
          else if (!m.bot(i)) Sfx.tone(400, 0.03, 'sine', 0.02); } });
      S.gn.forEach(G => {
        if (G.st === 'fly') { G.x += G.vx * dt; G.vz -= 900 * dt; G.z = Math.max(0, G.z + G.vz * dt); G.t += dt;
          S.gn.forEach(H => { if (H !== G && H.st !== 'fly' && Math.abs(H.x - G.x) < 42 && Math.abs(H.y - G.y) < 34) { H.st = 'fly'; H.vx = G.vx * 0.85; H.vz = 220; H.by = G.by; if (G.by >= 0) { S.p[G.by].pts++; MGH.pop('BOWLED! +1', H.x, H.y - 90, m.players[G.by].color, 18); } Sfx.boom(); } });
          if (G.x < -80 || G.x > 1360 || G.t > 1.6) G.dead = true; return; }
        const P = S.p[G.tgt]; if (!P) return; G.t -= dt;
        if (G.st === 'walk') { const dx = P.x - G.x, dy = P.y - G.y, stand = P.x - Math.sign(dx || 1) * 64; G.face = Math.sign(dx) || G.face; G.x += clamp(stand - G.x, -1, 1) * 120 * dt * (Math.abs(stand - G.x) > 4 ? 1 : 0); G.y += clamp(dy, -1, 1) * 90 * dt * (Math.abs(dy) > 4 ? 1 : 0);
          G.taunt -= dt; if (G.taunt <= 0) { G.st = 'open'; G.t = 0.7; G.taunt = R.range(3, 6); }
          else if (Math.abs(stand - G.x) < 14 && Math.abs(dy) < 16) { G.st = 'wind'; G.t = R.range(0.55, 0.8); }
          if (Math.random() < 0.0015) G.tgt = R.int(0, 3); }
        else if (G.st === 'wind' && G.t <= 0) { G.st = 'strike'; G.t = 0.14;
          S.p.forEach((Q, j) => { if (Q.roll > 0 || Q.inv > 0) return; const d = (Q.x - G.x) * G.face; if (d > 0 && d < 84 && Math.abs(Q.y - G.y) < 26) { Q.stun = 0.9; Q.inv = 1.6; if (Q.pts > 0) Q.pts--; MGH.pop('OUCH −1', Q.x, Q.y - 90, '#ff8a8a', 16); if (!m.bot(j)) Sfx.bad(); } }); }
        else if (G.st === 'strike' && G.t <= 0) { G.st = 'recover'; G.t = 0.75; }
        else if ((G.st === 'recover' || G.st === 'open') && G.t <= 0) { G.st = 'walk'; } });
      S.gn = S.gn.filter(G => !G.dead);
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = v.ay = 0; v.a = v.b = false; if (P.stun > 0 || P.roll > 0) return;
      const near = S.gn.filter(G => G.st !== 'fly');
      const danger = near.find(G => G.st === 'wind' && G.t < 0.35 && Math.abs(G.y - P.y) < 30 && (P.x - G.x) * G.face > 0 && Math.abs(P.x - G.x) < 95);
      if (danger) { if (P.rcd <= 0 && Math.random() < 0.85) { v.ax = Math.sign(P.x - danger.x) || 1; v.b = pulse(m, i, 'b'); } else v.ax = Math.sign(P.x - danger.x) || 1; return; }
      const T = nearestBy(near, G => Math.abs(G.x - P.x) + Math.abs(G.y - P.y) * 2 - (G.st === 'recover' || G.st === 'open' ? 200 : 0) - (G.tgt === i ? 160 : 0));
      if (!T) return;
      const side = Math.sign(P.x - T.x) || 1, stand = T.x + side * 62, dx = stand - P.x, dy = T.y - P.y;
      if (Math.abs(dy) > 8) v.ay = Math.sign(dy);
      if ((T.st === 'recover' || T.st === 'open') && Math.abs(P.x - T.x) < 76 && Math.abs(dy) < 24) { if (Math.sign(T.x - P.x) !== P.face) v.ax = Math.sign(T.x - P.x) * 0.4; else if (P.cd <= 0) v.a = pulse(m, i, 'a'); return; }
      if (T.st === 'wind') { if (Math.abs(P.x - T.x) < 100) v.ax = side; return; }
      if (Math.abs(dx) > 10) v.ax = Math.sign(dx); else if (Math.sign(T.x - P.x) !== P.face) v.ax = Math.sign(T.x - P.x) * 0.3;
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { return `👊 ${S.p[i].pts}`; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = '#1a1a2e'; g.fillRect(0, 40, 1280, 680);
      for (let b = 0; b < 6; b++) { const x = b * 220 - 20; g.fillStyle = ['#3a2a3a', '#2a3a4a', '#4a3a2a'][b % 3]; g.fillRect(x, 90, 210, 330); for (let w = 0; w < 6; w++) { g.fillStyle = (w + b) % 4 ? '#5a4a6a' : '#ffd88a'; g.fillRect(x + 20 + (w % 3) * 64, 120 + Math.floor(w / 3) * 90, 40, 52); } }
      g.fillStyle = '#ff4ab0'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; if (Math.sin(t * 3) > -0.6) g.fillText('ARCADE', 330, 404);
      g.fillStyle = '#2a2a34'; g.fillRect(0, 420, 1280, 300); g.fillStyle = '#3a3a46'; g.fillRect(0, 420, 1280, 16);
      for (let x = 0; x < 1280; x += 90) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, 440, 2, 280); }
      const ents = []; S.gn.forEach(G => ents.push({ y: G.y, f: () => {
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(G.x, G.y, 22, 7, 0, 0, 7); g.fill();
        const y = G.y - G.z, flash = (G.st === 'open' || G.st === 'recover') && Math.sin(t * 30) > -0.2, col = flash ? '#ffffff' : G.col;
        g.save(); g.translate(G.x, y); g.scale(G.face, 1); if (G.st === 'fly') g.rotate(G.t * 10);
        g.fillStyle = '#2a2a3a'; g.fillRect(-10, -26, 8, 26); g.fillRect(2, -26, 8, 26); g.fillStyle = col; g.fillRect(-14, -60, 28, 36); g.fillStyle = '#f0c090'; g.beginPath(); g.arc(0, -70, 12, 0, 7); g.fill(); g.fillStyle = '#1a1a1a'; g.fillRect(-12, -82, 24, 7); g.fillRect(3, -72, 6, 3);
        const arm = G.st === 'wind' ? -0.9 : G.st === 'strike' ? 0 : 0.6; g.save(); g.translate(10, -54); g.rotate(-arm); g.fillStyle = col; g.fillRect(0, -5, 26, 10); g.fillStyle = '#f0c090'; g.beginPath(); g.arc(28, 0, 7, 0, 7); g.fill(); g.restore();
        g.restore();
        if (G.st === 'wind') MGH.text(g, '!', G.x, y - 92, 28, '#ff3a3a', 'center', 'bold'); } }));
      S.p.forEach((P, i) => ents.push({ y: P.y, f: () => { if (P.inv > 0 && P.stun <= 0 && Math.sin(t * 30 + i) > 0.4) return;
        if (P.roll > 0) { g.save(); g.translate(P.x, P.y - 22); g.rotate(P.face * (0.32 - P.roll) * 20); hero(g, m, i, 0, 22, 20, 'determined', { headOnly: true }); g.restore(); return; }
        hero(g, m, i, P.x, P.y, 21, P.stun > 0 ? 'dizzy' : 'angry', { look: { x: P.face, y: 0 } });
        if (P.punch > 0) { g.fillStyle = m.players[i].color; g.beginPath(); g.arc(P.x + P.face * 44, P.y - 36, 10, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); } } }));
      ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
      S.fx.forEach(f => { for (let q = 0; q < 8; q++) { const an = q * 0.785; g.strokeStyle = '#ffe680'; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x + Math.cos(an) * 10, f.y + Math.sin(an) * 10); g.lineTo(f.x + Math.cos(an) * (16 + f.t * 60), f.y + Math.sin(an) * (16 + f.t * 60)); g.stroke(); } });
    },
  });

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

  // ====================================================================== CIRCUS RING — ride the rolling ball and jump through fire hoops
  const CSPD = 260, CPX = 250;
  MG.def({
    id: 'circusring', name: 'Circus Ring', type: 'Timing', controls: 'Tap A hop · hold A big jump', dur: 60,
    rows: [['a', 'Tap for a little hop, hold for a big jump']],
    how: 'Balance on a rolling ball under the big top. Jump through the flaming hoops: big hoops +1, small hoops +3, sky hoops (after a trampoline) +5. Low hoops need a little hop (tap A); high hoops need a big jump (hold A). Hop over the fire pots. Every clean jump in a row raises your combo (up to ×5) — clip a hoop or touch a fire pot and you tumble off and lose the combo. Best score wins!',
    wins: 'Best score.',
    init(m, S) {
      S.o = []; let x = 700; while (x < CSPD * 64 + 800) { const r = Math.random();
        if (r < 0.14) { S.o.push({ k: 'pot', x }); x += R.range(260, 340); }
        else if (r < 0.24) { S.o.push({ k: 'tramp', x }); S.o.push({ k: 'hoop', x: x + 165, h: 'sky', small: Math.random() < 0.4 }); x += R.range(420, 520); }
        else { S.o.push({ k: 'hoop', x, h: Math.random() < 0.45 ? 'high' : 'low', small: Math.random() < 0.3 }); x += R.range(280, 380); } }
      S.p = [0, 1, 2, 3].map(() => ({ y: 0, vy: 0, hold: 0, air: false, pts: 0, combo: 0, stun: 0, idx: 0, best: 0, pend: null })); S.fx = [];
    },
    hoopY(o) { return o.h === 'low' ? 106 : o.h === 'high' ? 196 : 318; },
    update(m, S, dt) {
      S.fx.forEach(f => f.t += dt); S.fx = S.fx.filter(f => f.t < 0.8);
      const wx = m.t * CSPD + CPX;
      S.p.forEach((P, i) => { P.stun = Math.max(0, P.stun - dt);
        if (P.stun <= 0) { if (!P.air && m.pressed(i, 'a')) { P.air = true; P.vy = 540; P.hold = 0; if (!m.bot(i)) Sfx.tone(500, 0.05, 'sine', 0.04, 800); }
          if (P.air && m.held(i, 'a') && P.hold < 0.2 && P.vy > 0) { P.hold += dt; P.vy += 1300 * dt; } }
        if (P.air) { P.vy -= 1500 * dt; P.y += P.vy * dt; if (P.y <= 0) { P.y = 0; P.air = false; P.vy = 0; } }
        while (P.idx < S.o.length && S.o[P.idx].x < wx - 1) { const o = S.o[P.idx++]; if (P.stun > 0) continue; const cy = P.y + 30, lane = i;
          if (o.k === 'pot') { if (P.y < 34) { this.bump(m, S, P, i, 'burnt!'); } }
          else if (o.k === 'tramp') { if (P.y < 10) { P.air = true; P.vy = 950; P.hold = 1; if (!m.bot(i)) Sfx.tone(300, 0.15, 'sine', 0.05, 900); } }
          else { const hy = this.hoopY(o), rad = o.small ? 22 : 36;
            if (Math.abs(cy - hy) < rad - 6) { P.combo = Math.min(5, P.combo + 1); const v = (o.h === 'sky' ? 5 : o.small ? 3 : 1) * P.combo; P.pts += v; P.best = Math.max(P.best, P.combo); S.fx.push({ lane, x: CPX, y: hy, t: 0, txt: `+${v}${P.combo > 1 ? ` ×${P.combo}` : ''}` }); if (!m.bot(i)) Sfx.coin(); }
            else this.bump(m, S, P, i, cy < hy ? 'too low!' : 'too high!'); } } });
    },
    bump(m, S, P, i, txt) { P.stun = 1; P.combo = 0; P.air = false; P.y = 0; S.fx.push({ lane: i, x: CPX, y: 60, t: 0, txt, bad: true }); if (!m.bot(i)) Sfx.bad(); },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.a = false; if (P.stun > 0) return; const wx = m.t * CSPD + CPX;
      if (!P.plan || P.plan.idx !== P.idx) { const o = S.o[P.idx]; P.plan = { idx: P.idx, o, err: R.range(-30, 30) * (1 + i * 0.25), holdT: 0 }; }
      const o = P.plan.o; if (!o) return; const dx = o.x - wx;
      if (P.air) { if (P.plan.big && P.hold < 0.2) v.a = true; return; }
      if (o.k === 'tramp' || (o.k === 'hoop' && o.h === 'sky')) return;
      const lead = o.k === 'pot' ? 80 : o.h === 'high' ? 138 : 94;
      if (P.plan.miss === undefined) P.plan.miss = Math.random() < 0.08 + i * 0.03;
      if (!P.plan.miss && dx < lead + P.plan.err && dx > 0) { v.a = true; P.plan.big = o.k === 'hoop' && o.h === 'high'; }
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { const P = S.p[i]; return `${P.pts} pts${P.combo > 1 ? ` ×${P.combo}` : ''}`; },
    draw(m, S, g) {
      const t = m.t, wx = m.t * CSPD + CPX;
      S.p.forEach((P, i) => { const ox = (i % 2) * 640, oy = 40 + Math.floor(i / 2) * 340, y0 = 0, gy = 398, col = m.players[i].color;
        g.save(); g.beginPath(); g.rect(ox, oy, 640, 340); g.clip(); g.translate(ox, oy); g.scale(0.8, 0.8); g.fillStyle = '#f0e8d8'; g.fillRect(0, 0, 800, 425);
        for (let k = 0; k < 20; k++) { const x = ((k * 80 - wx * 0.4) % 1600 + 1600) % 1600 - 160; if (x > 800) continue; g.fillStyle = k % 2 ? '#c8283a' : '#f0e8d8'; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 80, y0); g.lineTo(x + 40, gy); g.closePath(); g.fill(); }
        g.fillStyle = 'rgba(30,10,40,0.3)'; g.fillRect(0, 0, 800, 425);
        g.fillStyle = '#c8943a'; g.fillRect(0, gy, 800, 30); g.fillStyle = '#8a5a1a'; for (let x = -((wx) % 60); x < 800; x += 60) g.fillRect(x, gy, 4, 30);
        S.o.forEach(o => { const x = CPX + (o.x - wx); if (x < -60 || x > 860) return;
          if (o.k === 'pot') { g.fillStyle = '#7a3a2a'; g.fillRect(x - 16, gy - 22, 32, 22); for (let q = 0; q < 3; q++) { g.fillStyle = ['#ff3a1a', '#ff9a1a', '#ffe04a'][q]; g.beginPath(); g.ellipse(x, gy - 30 - q * 4 + Math.sin(t * 20 + q) * 3, 12 - q * 3, 14 - q * 3, 0, 0, 7); g.fill(); } }
          else if (o.k === 'tramp') { g.fillStyle = '#3a3a5a'; g.fillRect(x - 30, gy - 10, 6, 10); g.fillRect(x + 24, gy - 10, 6, 10); g.fillStyle = '#4ab0ff'; g.fillRect(x - 32, gy - 14, 64, 6); }
          else { const hy = gy - this.hoopY(o) - 2, rad = o.small ? 22 : 36; if (o.h !== 'sky' && hy + rad < gy) { g.fillStyle = '#5a4a3a'; g.fillRect(x - 3, hy + rad, 6, gy - hy - rad); }
            g.strokeStyle = '#ff8a1a'; g.lineWidth = 7; g.beginPath(); g.ellipse(x, hy, rad * 0.45, rad, 0, 0, 7); g.stroke(); for (let q = 0; q < 6; q++) { const an = q / 6 * 6.283 + t * 2; g.fillStyle = q % 2 ? '#ffe04a' : '#ff4a1a'; g.beginPath(); g.arc(x + Math.cos(an) * rad * 0.45, hy + Math.sin(an) * rad, 5 + Math.sin(t * 15 + q) * 2, 0, 7); g.fill(); }
            if (o.small) MGH.text(g, '+3', x, hy - rad - 6, 12, '#ffe680', 'center', 'bold'); } });
        // rider on the ball
        const by = gy - P.y, roll = wx / 22;
        if (P.stun > 0) { g.fillStyle = '#3a6ae8'; g.beginPath(); g.arc(CPX + (1 - P.stun) * 120, gy - 20, 20, 0, 7); g.fill(); hero(g, m, i, CPX - 30, gy, 18, 'dizzy', {}); }
        else { g.save(); g.translate(CPX, by - 20); g.rotate(roll); g.fillStyle = '#3a6ae8'; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); g.fillStyle = '#ffe04a'; g.beginPath(); g.moveTo(0, -20); g.lineTo(6, 0); g.lineTo(0, 20); g.lineTo(-6, 0); g.closePath(); g.fill(); g.restore(); hero(g, m, i, CPX, by - 40, 18, P.combo >= 3 ? 'cheer' : 'excited', {}); }
        S.fx.filter(f => f.lane === i).forEach(f => MGH.text(g, f.txt, f.x + 30, gy - f.y - f.t * 40, 18, f.bad ? '#ff8a8a' : '#ffe680', 'left', 'bold'));
        g.restore();
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(ox, oy, 640, 26); MGH.text(g, `${m.players[i].name}  ${P.pts}${P.combo > 1 ? `  ×${P.combo}` : ''}`, ox + 12, oy + 19, 16, col, 'left', 'bold');
        g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(ox, oy, 640, 340); });
    },
  });

  // ====================================================================== MUD MOTO — hill-climb trial on muddy slopes: throttle, balance, don't flip
  const MLEN = 7400, MCP = 700;
  const mudZones = [[700, 900], [1500, 1650], [2300, 2520], [3100, 3250], [4300, 4520], [5200, 5450], [6300, 6520]];
  const inMud = x => mudZones.some(([a, b]) => x > a && x < b);
  const mGround = x => { if (x < 200) return 132; const u = x - 200, k = 1 + clamp((u - 3400) / 3000, 0, 0.5); return clamp(128 - k * 32 * Math.sin(u / 170) - k * 16 * Math.sin(u / 61 + 1.3) * Math.min(1, u / 600) - 6 * Math.sin(u / 29 + 0.4) * Math.min(1, u / 1500), 50, 162); };
  const mSlope = x => (mGround(x + 2) - mGround(x - 2)) / 4;
  MG.def({
    id: 'mudmoto', name: 'Mud Moto', type: 'Race', controls: 'Hold A throttle + B brake + lean left/right', dur: 0,
    rows: [['a', 'Hold to throttle'], ['b', 'Brake'], ['stick', 'Lean back (left) / forward (right) — balance the bike on the hills']],
    how: 'A muddy hill-climb trial! Hold A to throttle, B to brake, and lean with left / right to keep your bike level on the steep bumps and jumps. Too much throttle up a hill and you\'ll wheelie over backwards; land nose-first and you crash. Mud patches are slippery: ease off. Crash and you restart from the last flag. First to the finish line wins!',
    wins: 'First to the finish.',
    init(m, S) { S.p = [0, 1, 2, 3].map(() => this.bike(120)); S.nfin = 0; },
    bike(x) { return { R: { x, y: mGround(x) - 11, vx: 0, vy: 0, c: false }, F: { x: x + 46, y: mGround(x + 46) - 11, vx: 0, vy: 0, c: false }, crash: 0, cp: x, fin: 0, best: x }; },
    update(m, S, dt) {
      if (m.t > 150 || S.nfin >= 4 || (S.nfin && (S.after = (S.after || 0) + dt) > 15)) { m.finish(this.score(m, S)); return; }
      S.p.forEach((B, i) => { if (B.fin) return;
        if (B.crash > 0) { B.crash -= dt; if (B.crash <= 0) { const nb = this.bike(B.cp); nb.cp = B.cp; nb.best = B.best; S.p[i] = nb; } return; }
        const a = m.axis(i), thr = m.held(i, 'a'), brk = m.held(i, 'b'), lean = Math.abs(a.x) > 0.25 ? Math.sign(a.x) : 0, n = 4, h = dt / n;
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
      v.a = B.hes <= 0 && !(err < -0.45) && !(inMud(mx) && err < -0.3);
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
        { const x = MLEN - cam; if (x < 1300) for (let q = 0; q < 8; q++) for (let r = 0; r < 2; r++) { g.fillStyle = (q + r) % 2 ? '#111' : '#fff'; g.fillRect(x + r * 10, Y(mGround(MLEN)) - 90 + q * 10, 10, 10); } }
        if (B.crash > 0) { MGH.text(g, 'CRASH!', B.R.x - cam + 20, Y(mGround(B.R.x)) - 50, 22, '#ff5a5a', 'center', 'bold'); }
        else { const rx = B.R.x - cam, ry = Y(B.R.y), fx = B.F.x - cam, fy = Y(B.F.y), dx = fx - rx, dy = fy - ry, d = Math.hypot(dx, dy) || 1, ux = dy / d, uy = -dx / d;
          [[rx, ry], [fx, fy]].forEach(([x, y]) => { g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.fillStyle = '#8a8a8a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); });
          g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.moveTo(rx + ux * 8, ry + uy * 8); g.lineTo(fx + ux * 12 - dx * 0.1, fy + uy * 12 - dy * 0.1); g.stroke(); g.strokeStyle = '#3a3a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + ux * 22 - dx * 0.15, fy + uy * 22 - dy * 0.15); g.stroke();
          const mx = (rx + fx) / 2 + ux * 20, my = (ry + fy) / 2 + uy * 20; hero(g, m, i, mx, my + 14, 11, inMud(B.R.x) ? 'nervous' : 'determined', {}); if (m.held(i, 'a') && B.R.c) { g.fillStyle = 'rgba(90,60,30,0.6)'; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(rx - 14 - q * 8 - Math.random() * 6, ry + 4 - q * 4, 3 + q, 0, 7); g.fill(); } } }
        g.restore();
        MGH.text(g, `${m.players[i].name}${B.fin ? `  🏁 ${ORD[B.fin - 1]}` : ''}`, 14, y0 + 22, 17, col, 'left', 'bold');
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(1080, y0 + 10, 180, 8); g.fillStyle = col; g.fillRect(1080, y0 + 10, 180 * Math.min(1, B.best / MLEN), 8);
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, y0 + 168, 1280, 2); });
    },
  });
})();
