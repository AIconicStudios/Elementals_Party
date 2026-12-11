'use strict';
// ======================================================================== RETRO PACK 6 — GIRDER DASH, ELEVATOR AGENT, BLOCK DROP DUEL, WRECKING SQUAD, BOUNCE HEIST
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };
  const pulse = (m, i, k) => !m.prev[i][k]; // bots: a fresh press every other frame
  const nearestBy = (arr, f) => arr.reduce((b, o) => (b === null || f(o) < f(b) ? o : b), null);

  // ====================================================================== GIRDER DASH — race up the sloped girders, jump the rolling barrels
  const gBase = k => 684 - k * 84, gSlope = k => (k % 2 === 0 ? -1 : 1) * 0.022;
  const yAt = (k, x) => (k >= 7 ? gBase(6) - 84 : gBase(k) + gSlope(k) * (x - 640));
  const GLAD = [[1080], [200], [1100, 700], [180, 560], [1080], [200], [640]];
  MG.def({
    id: 'girderdash', name: 'Girder Dash', type: 'Race', controls: 'Move + UP/DOWN ladders + A jump', dur: 100,
    rows: [['stick', 'Run, and UP / DOWN on a ladder to climb'], ['a', 'Jump (over barrels!)']],
    how: 'Race up a tower of sloping girders. The Barrel Bot at the top rolls barrels down — they roll downhill, drop off the ends and sometimes tumble down ladders. Jump them with A. Get hit and you\'re knocked dizzy — or knocked off the ladder if you were climbing. Climb ladders with UP. First to ring the bell on the very top wins!',
    wins: 'First to ring the bell.',
    init(m, S) { S.p = [0, 1, 2, 3].map(i => ({ lv: 0, x: 120 + i * 40, y: yAt(0, 120 + i * 40), mode: 'walk', vy: 0, vx: 0, face: 1, stun: 0, inv: 0, fin: 0, lad: null, stuckT: 0 })); S.b = []; S.spawn = 0.4; S.nfin = 0; S.fx = []; },
    update(m, S, dt) {
      S.fx.forEach(f => f.t += dt); S.fx = S.fx.filter(f => f.t < 0.6);
      S.spawn -= dt; if (S.spawn <= 0) { S.spawn = Math.max(1.7, 3 - m.t * 0.012) * R.range(0.8, 1.2); S.b.push({ lv: 6, x: 1180, y: yAt(6, 1180) - 14, dir: -1, vy: 0, mode: 'roll', sp: R.range(180, 230) + m.t * 0.8, rot: 0, last: null }); }
      for (let i = 0; i < 4; i++) { const P = S.p[i]; if (P.fin) continue; const a = m.axis(i);
        P.stun = Math.max(0, P.stun - dt); P.inv = Math.max(0, P.inv - dt);
        if (P.mode === 'fall') { P.vy += 1400 * dt; P.y += P.vy * dt; const gy = yAt(P.lv, P.x); if (P.y >= gy) { P.y = gy; P.mode = 'walk'; P.vy = 0; } continue; }
        if (P.stun > 0) continue;
        if (P.mode === 'walk' || P.mode === 'air') { const ax = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0; if (ax) P.face = ax; P.vx = ax * 210; P.x = clamp(P.x + P.vx * dt, P.lv === 7 ? 572 : 40, P.lv === 7 ? 708 : 1240); }
        if (P.mode === 'walk') { P.y = yAt(P.lv, P.x);
          if (a.y < -0.5 && P.lv < 7) { const L = (GLAD[P.lv] || []).find(lx => Math.abs(lx - P.x) < 18); if (L !== undefined) { P.mode = 'climb'; P.lad = { k: P.lv, x: L }; P.x = L; } }
          else if (a.y > 0.5 && P.lv > 0) { const L = (GLAD[P.lv - 1] || []).find(lx => Math.abs(lx - P.x) < 18); if (L !== undefined) { P.mode = 'climb'; P.lad = { k: P.lv - 1, x: L }; P.x = L; P.y += 2; } }
          if (P.mode === 'walk' && m.pressed(i, 'a')) { P.mode = 'air'; P.vy = -430; if (!m.bot(i)) Sfx.tone(520, 0.05, 'square', 0.03, 760); } }
        else if (P.mode === 'air') { P.vy += 1400 * dt; P.y += P.vy * dt; const gy = yAt(P.lv, P.x); if (P.vy > 0 && P.y >= gy) { P.y = gy; P.mode = 'walk'; } }
        else if (P.mode === 'climb') { const L = P.lad, top = yAt(L.k + 1, L.x), bot = yAt(L.k, L.x);
          if (a.y < -0.3) P.y -= 140 * dt; else if (a.y > 0.3) P.y += 140 * dt;
          if (P.y <= top) { P.y = top; P.lv = L.k + 1; P.mode = 'walk'; if (P.lv === 7) { P.fin = ++S.nfin; Sfx.star(); MGH.pop(`🔔 ${['1st', '2nd', '3rd', '4th'][P.fin - 1]}!`, P.x, P.y - 70, m.players[i].color, 26); } }
          else if (P.y >= bot) { P.y = bot; P.lv = L.k; P.mode = 'walk'; } }
      }
      S.b.forEach(B => { B.rot += B.dir * dt * 8;
        if (B.mode === 'roll') { B.x += B.dir * B.sp * dt; B.y = yAt(B.lv, B.x) - 14;
          if (B.lv > 0) { const L = GLAD[B.lv - 1].find(lx => Math.abs(lx - B.x) < 6); if (L !== undefined && B.last !== `${B.lv}:${L}`) { B.last = `${B.lv}:${L}`; if (Math.random() < 0.28) { B.mode = 'ladder'; B.x = L; } } }
          if (B.x < 40 || B.x > 1240) { if (B.lv === 0) B.dead = true; else { B.mode = 'drop'; B.vy = 0; } } }
        else if (B.mode === 'drop' || B.mode === 'ladder') { if (B.mode === 'drop') { B.vy += 1200 * dt; B.y += B.vy * dt; } else B.y += 170 * dt;
          const gy = yAt(B.lv - 1, B.x) - 14; if (B.y >= gy) { B.lv--; B.y = gy; B.mode = 'roll'; B.dir = gSlope(B.lv) > 0 ? 1 : -1; B.x = clamp(B.x, 42, 1238); } }
        S.p.forEach((P, i) => { if (P.fin || P.inv > 0 || P.mode === 'fall') return;
          if (Math.abs(P.x - B.x) < 22 && P.y > B.y - 12 && P.y - 48 < B.y + 12) { P.inv = 2; P.stun = 0.7; S.fx.push({ x: B.x, y: B.y, t: 0 }); if (!m.bot(i)) Sfx.bad();
            if (P.mode === 'climb' && P.lad) { P.lv = P.lad.k; P.mode = 'fall'; P.vy = -100; } else if (P.mode === 'climb') { P.mode = 'walk'; P.y = yAt(P.lv, P.x); } else { P.mode = 'walk'; P.stun = 1.2; P.x = clamp(P.x + B.dir * 30, 40, 1240); } MGH.pop('BONK!', P.x, P.y - 60, '#ffb070', 18); } }); });
      S.b = S.b.filter(B => !B.dead);
      if (S.nfin >= 1) S.after = (S.after || 0) + dt;
      if (S.nfin >= 4 || S.after > 15) m.finish(this.score(m, S));
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = v.ay = 0; v.a = false; if (P.fin || P.stun > 0) return;
      if (P.mode === 'climb') { v.ay = P.lad.k >= P.lv - 1 && P.y > yAt(P.lad.k + 1, P.lad.x) - 1 ? -1 : -1; return; }
      if (P.mode !== 'walk') return;
      const threat = S.b.find(B => B.lv === P.lv && B.mode === 'roll' && Math.sign(P.x - B.x) === B.dir && Math.abs(P.x - B.x) < 80 + ((i * 17) % 20));
      if (threat) { v.a = pulse(m, i, 'a'); return; }
      const lads = GLAD[P.lv] || [], tx = nearestBy(lads, lx => Math.abs(lx - P.x) + (S.b.some(B => B.lv === P.lv && Math.abs(B.x - lx) < 120) ? 260 : 0));
      if (tx === null) return;
      if (Math.abs(tx - P.x) < 10) v.ay = -1; else v.ax = Math.sign(tx - P.x);
    },
    score(m, S) { return S.p.map(P => (P.fin ? 1000 - P.fin * 100 : P.lv * 20 + (P.mode === 'climb' ? 10 : 0))); },
    hud(m, S, i) { const P = S.p[i]; return P.fin ? `🔔 ${['1st', '2nd', '3rd', '4th'][P.fin - 1]}` : `Girder ${Math.min(7, P.lv + 1)}/7`; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = '#0a0a24'; g.fillRect(0, 40, 1280, 680);
      for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect((k * 331) % 1280, 50 + (k * 173) % 640, 2, 2); }
      // ladders
      GLAD.forEach((xs, k) => xs.forEach(lx => { const top = yAt(k + 1, lx), bot = yAt(k, lx); g.strokeStyle = '#4ae8e8'; g.lineWidth = 3; g.beginPath(); g.moveTo(lx - 10, top); g.lineTo(lx - 10, bot); g.moveTo(lx + 10, top); g.lineTo(lx + 10, bot); g.stroke(); for (let y = top + 8; y < bot; y += 12) { g.beginPath(); g.moveTo(lx - 10, y); g.lineTo(lx + 10, y); g.stroke(); } }));
      // girders
      for (let k = 0; k <= 7; k++) { const x0 = k === 7 ? 560 : 30, x1 = k === 7 ? 720 : 1250; g.fillStyle = '#e8364a'; g.beginPath(); g.moveTo(x0, yAt(k, x0)); g.lineTo(x1, yAt(k, x1)); g.lineTo(x1, yAt(k, x1) + 14); g.lineTo(x0, yAt(k, x0) + 14); g.closePath(); g.fill();
        g.fillStyle = '#7a0a1a'; for (let x = x0 + 8; x < x1 - 8; x += 22) { const y = yAt(k, x); g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x + 10, y + 7); g.lineTo(x, y + 12); g.closePath(); g.fill(); } }
      // the bell and the barrel bot
      { const by = yAt(7, 640); g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(626, by - 30); g.quadraticCurveTo(640, by - 62, 654, by - 30); g.lineTo(660, by - 22); g.lineTo(620, by - 22); g.closePath(); g.fill(); g.fillStyle = '#a07a10'; g.beginPath(); g.arc(640, by - 18, 5 + Math.sin(t * 6), 0, 7); g.fill(); MGH.glow(g, 640, by - 40, 50, 'rgba(255,220,80,0.25)'); }
      { const bx = 1200, by = yAt(6, 1200); g.fillStyle = '#5a5a7a'; g.fillRect(bx - 34, by - 74, 68, 60); g.fillStyle = '#8a8aaa'; g.fillRect(bx - 28, by - 68, 56, 22); g.fillStyle = S.spawn < 0.4 ? '#ff4a4a' : '#ffe04a'; g.fillRect(bx - 20, by - 62, 10, 10); g.fillRect(bx + 10, by - 62, 10, 10); g.fillStyle = '#2a2a3a'; g.fillRect(bx - 40, by - 30, 26, 16); }
      S.b.forEach(B => { g.save(); g.translate(B.x, B.y); g.rotate(B.rot); g.fillStyle = '#a8642a'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); g.strokeStyle = '#4a2a10'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, -5); g.lineTo(14, -5); g.moveTo(-14, 5); g.lineTo(14, 5); g.stroke(); g.restore(); });
      S.fx.forEach(f => MGH.star(g, f.x, f.y - f.t * 40, 10 * (1 - f.t), '#ffe070', f.t * 6, false));
      S.p.forEach((P, i) => { if (P.inv > 0 && P.stun <= 0 && Math.sin(t * 30 + i) > 0.4) return; hero(g, m, i, P.x, P.y, 15, P.stun > 0 ? 'dizzy' : P.fin ? 'cheer' : 'determined', { look: { x: P.face, y: 0 }, walk: P.mode === 'walk' && Math.abs(P.vx) > 20 ? 1 : 0, climb: P.mode === 'climb' ? 1 : 0 }); });
    },
  });

  // ====================================================================== ELEVATOR AGENT — your own building: ride the lift, grab the secret files, zap the guards
  const EFY = k => 664 - k * 100, EBW = 320;
  MG.def({
    id: 'elevatoragent', name: 'Elevator Agent', type: 'Stealth', controls: 'Move + UP/DOWN ride the lift + A grab + B zap', dur: 75,
    rows: [['stick', 'Walk; stand in the lift and hold UP / DOWN to ride'], ['a', 'Duck into the glowing red door to grab the file'], ['b', 'Stun-zap a guard in front of you']],
    how: 'Each agent has their own building. One red door glows somewhere: walk in front of it and press A to grab the secret file (+1), then a new door lights up. Ride the lift in the middle by standing in it and holding UP or DOWN. Guards patrol the floors — touch one and you lose a file and get dizzy. Press B to zap a guard in front of you (short recharge). More guards arrive as time runs. Most files wins!',
    wins: 'Most files.',
    init(m, S) { S.p = [0, 1, 2, 3].map(i => { const x0 = i * EBW; return { x0, x: x0 + 60, fl: 0, mode: 'walk', car: 0, carT: 0, ride: 0, face: 1, stun: 0, inv: 0, cd: 0, files: 0, inT: 0, zap: 0, door: null, guards: [] }; }); S.p.forEach(P => { this.newDoor(P); this.addGuard(P); }); },
    newDoor(P) { let d; do { d = { fl: R.int(0, 5), side: R.int(0, 1) }; } while (P.door && d.fl === P.door.fl); P.door = d; },
    addGuard(P) { P.guards.push({ fl: R.int(1, 5), x: P.x0 + R.range(40, 280), dir: R.pick([-1, 1]), stun: 0, reloc: R.range(6, 10), fade: 0 }); },
    doorX(P, side) { return P.x0 + (side ? 268 : 52); },
    update(m, S, dt) {
      S.p.forEach((P, i) => { const a = m.axis(i), shaft = P.x0 + 160;
        P.stun = Math.max(0, P.stun - dt); P.inv = Math.max(0, P.inv - dt); P.cd = Math.max(0, P.cd - dt); P.zap = Math.max(0, P.zap - dt);
        const want = 1 + (m.t > 25 ? 1 : 0) + (m.t > 50 ? 1 : 0); while (P.guards.length < want) this.addGuard(P);
        P.guards.forEach(G => { if (G.stun > 0) { G.stun -= dt; return; } G.reloc -= dt; if (G.fade > 0) { G.fade -= dt; if (G.fade <= 0.25 && !G.moved) { G.moved = true; G.fl = R.int(0, 5); if (G.fl === P.fl) G.x = Math.abs(P.x0 + 40 - P.x) > 120 ? P.x0 + 40 : P.x0 + 280; } return; }
          if (G.reloc <= 0) { G.reloc = R.range(6, 11); G.fade = 0.5; G.moved = false; return; }
          G.x += G.dir * (60 + m.t * 0.6) * dt; if (G.x < P.x0 + 24 || G.x > P.x0 + 296) { G.dir = -G.dir; G.x = clamp(G.x, P.x0 + 24, P.x0 + 296); }
          if (P.mode === 'walk' && P.inv <= 0 && G.fl === P.fl && Math.abs(G.x - P.x) < 22) { P.stun = 1.3; P.inv = 2.4; if (P.files > 0) { P.files--; MGH.pop('−1 file', P.x, EFY(P.fl) - 70, '#ff8a8a', 18); } if (!m.bot(i)) Sfx.bad(); } });
        if (P.mode === 'inside') { P.inT -= dt; if (P.inT <= 0) { P.mode = 'walk'; P.files++; Sfx.coin(); MGH.pop('+1 📁', P.x, EFY(P.fl) - 70, m.players[i].color, 22); this.newDoor(P); } return; }
        // the lift car moves to its target floor
        if (P.mode === 'ride') { P.car += P.ride * 2.6 * dt;
          if ((P.ride > 0 && P.car >= P.tgtF) || (P.ride < 0 && P.car <= P.tgtF)) { const go = (P.ride > 0 ? a.y < -0.4 : a.y > 0.4) && P.tgtF + P.ride >= 0 && P.tgtF + P.ride <= 5;
            if (go) P.tgtF += P.ride; else { P.car = P.tgtF; P.carT = P.tgtF; P.fl = P.tgtF; P.mode = 'walk'; } } return; }
        if (P.carT !== P.car && P.mode === 'walk') { const d = P.carT - P.car; P.car += Math.sign(d) * Math.min(Math.abs(d), 3 * dt); }
        if (P.stun > 0) return;
        const ax = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0; if (ax) P.face = ax; P.x = clamp(P.x + ax * 170 * dt, P.x0 + 22, P.x0 + 298);
        if (Math.abs(P.x - shaft) < 16 && Math.abs(a.y) > 0.5) { const dir = a.y < 0 ? 1 : -1;
          if (Math.abs(P.car - P.fl) < 0.01) { if (P.fl + dir >= 0 && P.fl + dir <= 5) { P.mode = 'ride'; P.ride = dir; P.x = shaft; P.car = P.fl; P.tgtF = P.fl + dir; } } else P.carT = P.fl; }
        if (m.pressed(i, 'a') && P.door.fl === P.fl && Math.abs(this.doorX(P, P.door.side) - P.x) < 20) { P.mode = 'inside'; P.inT = 0.5; P.x = this.doorX(P, P.door.side); }
        if (m.pressed(i, 'b') && P.cd <= 0) { P.cd = 1.6; P.zap = 0.25; if (!m.bot(i)) Sfx.tone(1200, 0.08, 'sawtooth', 0.03, 400);
          P.guards.forEach(G => { if (G.fl === P.fl && G.fade <= 0 && Math.sign(G.x - P.x) === P.face && Math.abs(G.x - P.x) < 150) { G.stun = 2.6; MGH.pop('ZAP!', G.x, EFY(G.fl) - 60, '#7ae8ff', 18); } }); }
      });
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = v.ay = 0; v.a = v.b = false; if (P.stun > 0 || P.mode === 'inside') return;
      const shaft = P.x0 + 160, D = P.door;
      if (P.mode === 'ride') { v.ay = P.car < D.fl - 0.5 ? -1 : P.car > D.fl + 0.5 ? 1 : 0; return; }
      const G = P.guards.find(q => q.fl === P.fl && q.stun <= 0 && q.fade <= 0 && Math.abs(q.x - P.x) < 140);
      if (G) { if (Math.sign(G.x - P.x) !== P.face) { v.ax = Math.sign(G.x - P.x) * 0.5; return; } if (P.cd <= 0) { v.b = pulse(m, i, 'b'); return; } if (Math.abs(G.x - P.x) < 70 && G.dir === Math.sign(P.x - G.x)) { v.ax = -Math.sign(G.x - P.x); return; } }
      if (D.fl !== P.fl) { if (Math.abs(P.x - shaft) > 8) v.ax = Math.sign(shaft - P.x); else v.ay = D.fl > P.fl ? -1 : 1; return; }
      const dx = this.doorX(P, D.side) - P.x; if (Math.abs(dx) > 10) v.ax = Math.sign(dx); else v.a = pulse(m, i, 'a');
    },
    score(m, S) { return S.p.map(P => P.files); },
    hud(m, S, i) { return `📁 ${S.p[i].files}`; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = '#10142e'; g.fillRect(0, 40, 1280, 680);
      S.p.forEach((P, i) => { const x0 = P.x0, shaft = x0 + 160;
        g.fillStyle = i % 2 ? '#2a2a4a' : '#262646'; g.fillRect(x0 + 8, 54, 304, 640);
        for (let k = 0; k < 6; k++) { const fy = EFY(k);
          for (let w = 0; w < 5; w++) { const wx = x0 + 26 + w * 58; if (Math.abs(wx + 14 - shaft) < 40) continue; g.fillStyle = (k * 5 + w + i) % 3 ? '#3a4a7a' : '#6a7ab0'; g.fillRect(wx, fy - 80, 28, 34); }
          g.fillStyle = '#8a8aa8'; g.fillRect(x0 + 8, fy, 304, 8);
          [0, 1].forEach(side => { const dx = this.doorX(P, side), on = P.door.fl === k && P.door.side === side; if (on) MGH.glow(g, dx, fy - 30, 50, 'rgba(255,60,60,0.35)'); g.fillStyle = on ? '#e8303a' : '#4a4a62'; g.fillRect(dx - 14, fy - 52, 28, 52); g.fillStyle = on ? '#ffd84a' : '#8a8aa0'; g.fillRect(dx + 7, fy - 28, 4, 4); if (on) TGx.emo(g, '📁', dx, fy - 64 + Math.sin(t * 5) * 3, 16); }); }
        g.fillStyle = '#14142a'; g.fillRect(shaft - 22, 54, 44, 618); g.strokeStyle = '#5a5a7a'; g.lineWidth = 2; g.beginPath(); g.moveTo(shaft, 54); g.lineTo(shaft, EFY(P.car) - 66); g.stroke();
        const cy = EFY(P.car); g.fillStyle = '#c8b070'; g.fillRect(shaft - 20, cy - 66, 40, 66); g.fillStyle = '#7a6a3a'; g.fillRect(shaft - 16, cy - 62, 32, 58);
        P.guards.forEach(G => { if (G.fade > 0) g.globalAlpha = Math.abs(G.fade - 0.25) * 4; const fy = EFY(G.fl);
          if (G.stun <= 0) { g.fillStyle = 'rgba(255,255,160,0.18)'; g.beginPath(); g.moveTo(G.x + G.dir * 20, fy - 14); g.lineTo(G.x + G.dir * 90, fy - 50); g.lineTo(G.x + G.dir * 90, fy - 6); g.closePath(); g.fill(); }
          Char.npc(g, G.x, fy - 14 * 1.15, 14, 'security', { mood: G.stun > 0 ? 'dizzy' : 'determined', t: t + G.x * 0.01, walk: G.stun > 0 ? 0 : 1, look: { x: G.dir, y: 0 }, noShadow: true, hands: G.stun > 0 ? undefined : { n: { x: -1.3, y: -0.4, d: 180, o: false, m: false }, f: { x: 0.8, y: 0.2, d: 80, o: false, m: false } }, hold: G.stun > 0 ? undefined : (q, h) => { q.fillStyle = '#3a3e48'; q.fillRect(-h * 0.7, -h * 0.16, h * 0.9, h * 0.32); q.fillStyle = '#fff8c0'; q.fillRect(-h * 0.9, -h * 0.22, h * 0.22, h * 0.44); } });
          if (G.stun > 0) for (let q = 0; q < 3; q++) MGH.star(g, G.x + Math.cos(t * 6 + q * 2) * 12, fy - 40, 4, '#ffe060', t, false);
          g.globalAlpha = 1; });
        if (P.mode !== 'inside' && !(P.inv > 0 && P.stun <= 0 && Math.sin(t * 30) > 0.4)) { const fy = P.mode === 'ride' ? EFY(P.car) : EFY(P.fl); hero(g, m, i, P.x, fy, 14, P.stun > 0 ? 'dizzy' : 'determined', { look: { x: P.face, y: 0 } }); }
        if (P.zap > 0) { const fy = EFY(P.fl) - 30; g.strokeStyle = '#7ae8ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(P.x + P.face * 14, fy); for (let q = 1; q <= 6; q++) g.lineTo(P.x + P.face * (14 + q * 23), fy + (q % 2 ? -6 : 6)); g.stroke(); }
        MGH.text(g, `${m.players[i].name}: 📁 ${P.files}`, x0 + 160, 708, 18, m.players[i].color, 'center', 'bold');
      });
    },
  });
  const TGx = { emo: (g, s, x, y, size) => { g.font = `${size}px "Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(s, x, y); g.textBaseline = 'alphabetic'; } };

  // ====================================================================== BLOCK DROP DUEL — four wells; clear 2+ lines at once to send junk rows to a rival
  const BCOLS2 = 10, BROWS = 20, CS = 25;
  const SHAPES = { I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[0, 1], [1, 1], [2, 1], [1, 0]], L: [[0, 1], [1, 1], [2, 1], [2, 0]], J: [[0, 1], [1, 1], [2, 1], [0, 0]], S: [[0, 1], [1, 1], [1, 0], [2, 0]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]] };
  const SCOL = { I: '#4ae8f0', O: '#ffe04a', T: '#c06aff', L: '#ffa04a', J: '#4a7aff', S: '#6ae86a', Z: '#ff5a6a', X: '#7a7a8a' };
  const rot = (cells, type) => { if (type === 'O') return cells; const c = type === 'I' ? 1.5 : 1; return cells.map(([x, y]) => [Math.round(c - (y - c) - (type === 'I' ? 0 : 0)), Math.round(c + (x - c))]); };
  MG.def({
    id: 'blockdrop', name: 'Block Drop Duel', type: 'Survival', controls: 'Move + UP/A turn + DOWN drop faster + B slam', dur: 150,
    rows: [['stick', 'Slide left / right (hold to keep sliding); hold DOWN to drop faster'], ['a', 'Turn the piece (UP works too)'], ['b', 'Slam it straight down']],
    how: 'Four wells, falling blocks. Fill a whole row to clear it. Clear 2 rows at once and a junk row lands at the bottom of a rival\'s well; 3 rows send 2, 4 rows send 4! If the blocks reach the top of your well you\'re out. Pieces fall faster and faster. Last well standing wins.',
    wins: 'Last well standing.',
    init(m, S) { S.f = [0, 1, 2, 3].map(() => ({ grid: Array.from({ length: BROWS }, () => Array(BCOLS2).fill(0)), cur: null, next: this.bag(), fall: 0, lock: 0, lines: 0, alive: true, out: 0, pend: 0, rep: 0, plan: null, bT: 0, flash: 0 })); S.f.forEach(F => this.spawn(F)); S.nout = 0; },
    bag() { return R.pick(Object.keys(SHAPES)); },
    spawn(F) { const type = F.next; F.next = this.bag(); F.cur = { type, cells: SHAPES[type].map(c => c.slice()), x: 3, y: 0, rots: 0 }; F.plan = null; if (this.hit(F, F.cur.cells, F.cur.x, F.cur.y)) { F.alive = false; } },
    hit(F, cells, x, y) { return cells.some(([cx, cy]) => { const gx = x + cx, gy = y + cy; return gx < 0 || gx >= BCOLS2 || gy >= BROWS || (gy >= 0 && F.grid[gy][gx]); }); },
    tryRot(F) { const nc = rot(F.cur.cells, F.cur.type); for (const k of [0, -1, 1, -2, 2]) if (!this.hit(F, nc, F.cur.x + k, F.cur.y)) { F.cur.cells = nc; F.cur.x += k; F.cur.rots = (F.cur.rots + 1) % 4; return true; } return false; },
    place(m, S, F, i) {
      F.cur.cells.forEach(([cx, cy]) => { const gy = F.cur.y + cy; if (gy >= 0) F.grid[gy][F.cur.x + cx] = F.cur.type; });
      let n = 0; for (let r = BROWS - 1; r >= 0; r--) if (F.grid[r].every(c => c)) { F.grid.splice(r, 1); F.grid.unshift(Array(BCOLS2).fill(0)); n++; r++; }
      if (n) { F.lines += n; F.flash = 0.25; if (!m.bot(i)) Sfx.tone(600 + n * 120, 0.1, 'square', 0.04, 900); }
      const send = n >= 4 ? 4 : n >= 2 ? n - 1 : 0;
      if (send) { const tg = S.f.map((Q, j) => j).filter(j => j !== i && S.f[j].alive); if (tg.length) { const j = R.pick(tg); S.f[j].pend += send; MGH.pop(`+${send} junk → ${m.players[j].name}`, i * 320 + 165, 140, m.players[i].color, 18); } }
      if (F.pend) { for (let q = 0; q < F.pend; q++) { F.grid.shift(); const hole = R.int(0, BCOLS2 - 1); F.grid.push(Array.from({ length: BCOLS2 }, (_, c) => (c === hole ? 0 : 'X'))); } F.pend = 0; }
      this.spawn(F); if (!F.alive) { F.out = ++S.nout; if (!m.bot(i)) Sfx.bad(); MGH.pop('TOPPED OUT!', i * 320 + 165, 360, '#ff8a8a', 24); }
    },
    update(m, S, dt) {
      S.f.forEach((F, i) => { if (!F.alive) return; F.flash = Math.max(0, F.flash - dt);
        const a = m.axis(i), sp = Math.max(0.1, 0.75 - m.t * 0.0045);
        const dir = Math.abs(a.x) > 0.5 ? Math.sign(a.x) : 0;
        const mv = () => { if (!this.hit(F, F.cur.cells, F.cur.x + dir, F.cur.y)) F.cur.x += dir; };
        if (dir) { if (F.held !== dir) { mv(); F.held = dir; F.rep = 0.17; } else { F.rep -= dt; if (F.rep <= 0) { mv(); F.rep = 0.055; } } } else F.held = 0;
        if (m.pressed(i, 'a') || (a.y < -0.6 && !(m.prev[i].ay < -0.6))) this.tryRot(F);
        if (m.pressed(i, 'b')) { while (!this.hit(F, F.cur.cells, F.cur.x, F.cur.y + 1)) F.cur.y++; this.place(m, S, F, i); return; }
        F.fall += dt; const g = a.y > 0.5 ? Math.min(sp, 0.04) : sp;
        if (F.fall >= g) { F.fall = 0; if (!this.hit(F, F.cur.cells, F.cur.x, F.cur.y + 1)) { F.cur.y++; F.lock = 0; } else { F.lock += g; if (F.lock >= 0.3 || a.y > 0.5) this.place(m, S, F, i); } } });
      if (S.f.filter(F => F.alive).length <= 1) m.finish(this.score(m, S));
    },
    evalGrid(grid) { let agg = 0, holes = 0, bump = 0, prev = -1; for (let c = 0; c < BCOLS2; c++) { let h = 0, seen = false; for (let r = 0; r < BROWS; r++) { if (grid[r][c]) { if (!seen) { h = BROWS - r; seen = true; } } else if (seen) holes++; } agg += h; if (prev >= 0) bump += Math.abs(h - prev); prev = h; } return { agg, holes, bump }; },
    planFor(F) {
      let best = null; let cells = F.cur.cells.map(c => c.slice());
      for (let r = 0; r < 4; r++) { const minx = Math.min(...cells.map(c => c[0])), maxx = Math.max(...cells.map(c => c[0]));
        for (let x = -minx; x < BCOLS2 - maxx; x++) { let y = F.cur.y; if (this.hit(F, cells, x, y)) continue; while (!this.hit(F, cells, x, y + 1)) y++;
          const grid = F.grid.map(row => row.slice()); cells.forEach(([cx, cy]) => { if (y + cy >= 0) grid[y + cy][x + cx] = 1; }); let lines = 0; for (let rr = 0; rr < BROWS; rr++) if (grid[rr].every(c => c)) lines++;
          const e = this.evalGrid(grid), s = -0.51 * e.agg + 0.76 * lines * 1.3 - 0.36 * e.holes * 2 - 0.18 * e.bump + Math.random() * 0.3;
          if (!best || s > best.s) best = { s, r, minx: x + minx }; }
        cells = rot(cells, F.cur.type); }
      return best;
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], F = S.f[i]; v.ax = v.ay = 0; v.a = v.b = false; if (!F.alive) return;
      if (!F.plan) { F.plan = this.planFor(F) || { r: 0, minx: F.cur.x }; F.plan.done = 0; F.bT = 0.25; }
      F.bT -= dt; if (F.bT > 0) return; F.bT = Math.max(0.05, 0.11 - m.t * 0.0004) + (i * 0.013);
      const P = F.plan; if (P.done < P.r) { v.a = true; P.done++; return; }
      const minx = F.cur.x + Math.min(...F.cur.cells.map(c => c[0]));
      if (minx < P.minx) v.ax = 1; else if (minx > P.minx) v.ax = -1; else v.b = true;
    },
    score(m, S) { return S.f.map(F => (F.alive ? 1000 + F.lines : F.out * 100 + F.lines)); },
    hud(m, S, i) { const F = S.f[i]; return F.alive ? `${F.lines} lines` : 'OUT'; },
    draw(m, S, g) {
      MGH.arcadeRoom(g, 40, m.t);
      S.f.forEach((F, i) => { const x0 = i * 320 + 35, y0 = 150, col = m.players[i].color;
        MGH.cabinet(g, x0 - 4, y0 - 4, BCOLS2 * CS + 8, BROWS * CS + 8, col);
        g.fillStyle = '#05050f'; g.fillRect(x0 - 4, y0 - 4, BCOLS2 * CS + 8, BROWS * CS + 8); g.strokeStyle = col; g.lineWidth = 3; g.strokeRect(x0 - 4, y0 - 4, BCOLS2 * CS + 8, BROWS * CS + 8);
        const cell = (c, r, type, alpha = 1) => { if (r < 0) return; g.globalAlpha = alpha; g.fillStyle = SCOL[type]; g.fillRect(x0 + c * CS + 1, y0 + r * CS + 1, CS - 2, CS - 2); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x0 + c * CS + 1, y0 + r * CS + 1, CS - 2, 4); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x0 + c * CS + 1, y0 + r * CS + CS - 5, CS - 2, 4); g.globalAlpha = 1; };
        F.grid.forEach((row, r) => row.forEach((c, k) => { if (c) cell(k, r, c); }));
        if (F.alive && F.cur) { let gy = F.cur.y; while (!this.hit(F, F.cur.cells, F.cur.x, gy + 1)) gy++; F.cur.cells.forEach(([cx, cy]) => cell(F.cur.x + cx, gy + cy, F.cur.type, 0.22)); F.cur.cells.forEach(([cx, cy]) => cell(F.cur.x + cx, F.cur.y + cy, F.cur.type)); }
        if (F.flash > 0) { g.fillStyle = `rgba(255,255,255,${F.flash * 2})`; g.fillRect(x0, y0, BCOLS2 * CS, BROWS * CS); }
        for (let q = 0; q < F.pend; q++) { g.fillStyle = '#ff4a4a'; g.fillRect(x0 + BCOLS2 * CS + 8, y0 + BROWS * CS - 12 - q * 14, 8, 10); }
        g.fillStyle = '#05050f'; g.fillRect(x0 + 190, 64, 64, 64); SHAPES[F.next].forEach(([cx, cy]) => { g.fillStyle = SCOL[F.next]; g.fillRect(x0 + 196 + cx * 13, 82 + cy * 13, 12, 12); });
        try { hero(g, m, i, x0 + 40, 128, 18, F.alive ? 'determined' : 'sad', { headOnly: true }); } catch (e) { /* ignore */ }
        MGH.text(g, m.players[i].name, x0 + 100, 92, 18, col, 'left', 'bold'); MGH.text(g, F.alive ? `${F.lines} lines` : `OUT (${['', '4th', '3rd', '2nd'][F.out] || ''})`, x0 + 100, 116, 15, F.alive ? '#fff' : '#ff8a8a', 'left', 'bold');
        if (!F.alive) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x0, y0, BCOLS2 * CS, BROWS * CS); MGH.text(g, 'OUT', x0 + 125, y0 + 260, 40, '#ff8a8a', 'center', 'bold'); } });
    },
  });

})();
