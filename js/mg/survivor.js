'use strict';
// SURVIVOR ISLAND — a tribal marathon on a tropical island.
//  1) Tiki Toss: an aim marker sweeps across your stand — press A to throw a coconut and knock the tiki heads off.
//  2) Torch Relay: run around the beach, grab tribe tokens and bring them to your torch (A dashes into rivals to steal).
//  3) Puzzle Dig: stand on an X and HOLD A to dig — puzzle bags give you a head start in the final (watch for crabs!).
//  4) Spell It Out: unscramble the letters to spell the secret island word. Pick a tile with A, move, A again to swap. First to solve wins!
(() => {
  const TRIBE = ['#e8742a', '#2ab8b0', '#c83ad8', '#e8c82a'];
  const say = (T, i, text, col = '#ffe680') => { T.msg = T.msg || []; T.msg[i] = { text, col, t: 0 }; };
  const tick = (T, dt) => (T.msg || []).forEach(q => { if (q) q.t += dt; });
  const msgAt = (g, T, i, x, y) => { const q = (T.msg || [])[i]; if (!q || q.t > 1.1) return; g.globalAlpha = 1 - q.t / 1.1; MGH.text(g, q.text, x, y - q.t * 16, 22, q.col, 'center', 'bold'); g.globalAlpha = 1; };
  // tropical backdrop: sky, sea, distant island, sand
  const island = (g, t, sandY = 420) => {
    // sunset sky with soft clouds and gliding birds
    const sky = g.createLinearGradient(0, 40, 0, sandY - 90); sky.addColorStop(0, '#3a6ad8'); sky.addColorStop(0.55, '#ff9a6a'); sky.addColorStop(1, '#ffd890'); g.fillStyle = sky; g.fillRect(0, 40, 1280, sandY - 100);
    MGH.glow(g, 980, sandY - 130, 220, 'rgba(255,220,140,0.7)'); g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(980, sandY - 130, 52, 0, 7); g.fill();
    for (let k = 0; k < 5; k++) { const x = ((k * 330 + t * (8 + k * 2)) % 1500) - 110, y = 80 + (k % 3) * 34; g.fillStyle = 'rgba(255,240,230,0.75)'; for (const [dx, dy, r] of [[0, 0, 26], [24, -8, 22], [48, 0, 24], [22, 8, 20]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); } }
    g.strokeStyle = 'rgba(40,30,60,0.7)'; g.lineWidth = 2.5; for (let k = 0; k < 4; k++) { const x = (k * 260 + t * 40) % 1400 - 60, y = 120 + Math.sin(t + k) * 14 + k * 12, f = Math.sin(t * 8 + k) * 5; g.beginPath(); g.moveTo(x - 10, y + f); g.quadraticCurveTo(x - 5, y - 4, x, y); g.quadraticCurveTo(x + 5, y - 4, x + 10, y + f); g.stroke(); }
    // distant volcano with a lazy plume, and jungle hills
    g.fillStyle = '#6a4a6a'; g.beginPath(); g.moveTo(80, sandY - 92); g.lineTo(250, sandY - 250); g.lineTo(300, sandY - 250); g.lineTo(470, sandY - 92); g.closePath(); g.fill(); g.fillStyle = '#ff8a3a'; g.fillRect(250, sandY - 254, 50, 6);
    for (let k = 0; k < 5; k++) { const q = (t * 0.15 + k / 5) % 1; g.fillStyle = `rgba(200,190,210,${0.5 * (1 - q)})`; g.beginPath(); g.arc(275 + q * 60 + Math.sin(q * 6) * 10, sandY - 262 - q * 110, 14 + q * 26, 0, 7); g.fill(); }
    g.fillStyle = '#2a7a4a'; g.beginPath(); g.moveTo(0, sandY - 90); for (let x = 0; x <= 1280; x += 40) g.lineTo(x, sandY - 112 - Math.abs(Math.sin(x * 0.006)) * 40 - (x > 700 && x < 1100 ? 30 : 0)); g.lineTo(1280, sandY - 90); g.fill();
    g.fillStyle = '#1e6a3e'; for (let k = 0; k < 9; k++) { const x = 60 + k * 150; g.beginPath(); g.arc(x, sandY - 100, 26 + (k % 3) * 8, Math.PI, 0); g.fill(); }
    // lagoon with sparkles and rolling waves
    g.fillStyle = MGH.grad(g, sandY - 100, sandY, ['#3ab8e8', '#1a88c8']); g.fillRect(0, sandY - 100, 1280, 100);
    for (let k = 0; k < 24; k++) { const a = Math.max(0, Math.sin(t * 3 + k * 1.7)); g.fillStyle = `rgba(255,255,255,${0.8 * a})`; g.fillRect((k * 97) % 1280, sandY - 90 + (k * 37) % 80, 6, 2); }
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { const x = (k * 110 + t * 25) % 1360 - 40; g.beginPath(); g.arc(x, sandY - 50 + (k % 3) * 16, 12, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    // sand with foam line, shells and footprints
    g.fillStyle = MGH.grad(g, sandY, 720, ['#fbe6ac', '#efcc84']); g.fillRect(0, sandY, 1280, 720 - sandY);
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.moveTo(0, sandY); for (let x = 0; x <= 1280; x += 20) g.lineTo(x, sandY + 5 + Math.sin(x * 0.04 + t * 2) * 3); g.lineTo(1280, sandY - 4); g.lineTo(0, sandY - 4); g.fill();
    for (let k = 0; k < 16; k++) { const x = (k * 173) % 1280, y = sandY + 30 + (k * 59) % (690 - sandY); g.fillStyle = k % 2 ? '#ffb0a0' : '#fff4e0'; g.beginPath(); g.ellipse(x, y, 6, 4, k, 0, 7); g.fill(); }
  };
  const hut = (g, x, y, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(0, 4, 80, 16, 0, 0, 7); g.fill(); g.fillStyle = '#a8743a'; g.fillRect(-60, -60, 120, 60); g.strokeStyle = '#6a4422'; g.lineWidth = 2; for (let k = -50; k <= 50; k += 14) { g.beginPath(); g.moveTo(k, -60); g.lineTo(k, 0); g.stroke(); }
    g.fillStyle = '#3a2410'; MGH.rr(g, -16, -40, 32, 40, 6); g.fill(); g.fillStyle = '#d8b060'; g.beginPath(); g.moveTo(-84, -56); g.lineTo(0, -120); g.lineTo(84, -56); g.closePath(); g.fill(); g.strokeStyle = '#a8803a'; g.lineWidth = 2; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(-80 + k * 22, -58); g.lineTo(-40 + k * 12, -110); g.stroke(); } g.restore(); };
  const totem = (g, x, y, s = 1, col = '#c8302a') => { g.save(); g.translate(x, y); g.scale(s, s); for (let k = 0; k < 3; k++) { const yy = -40 - k * 46; g.fillStyle = ['#a8703a', '#8a5a2a', '#b07a40'][k]; MGH.rr(g, -24, yy, 48, 46, 8); g.fill(); g.strokeStyle = '#4a2a10'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#2a1608'; g.fillRect(-14, yy + 12, 10, 8); g.fillRect(4, yy + 12, 10, 8); g.fillStyle = k === 1 ? col : '#2a1608'; g.fillRect(-12, yy + 28, 24, 8); } g.fillStyle = '#3aa84a'; for (const a of [-0.6, 0, 0.6]) { g.save(); g.translate(0, -178); g.rotate(a); g.beginPath(); g.ellipse(0, -18, 7, 20, 0, 0, 7); g.fill(); g.restore(); } g.restore(); };
  const palm = (g, x, y, s = 1, t = 0) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#8a5a2a'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(10, -60, 0, -120); g.stroke();
    for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55 + Math.sin(t + k) * 0.05; g.fillStyle = k % 2 ? '#3aa84a' : '#2a8a3a'; g.beginPath(); g.moveTo(0, -120); g.quadraticCurveTo(Math.cos(a) * 50, -120 + Math.sin(a) * 50 - 20, Math.cos(a) * 85, -120 + Math.sin(a) * 85 + 20); g.quadraticCurveTo(Math.cos(a) * 40, -120 + Math.sin(a) * 40, 0, -120); g.fill(); } g.restore(); };
  const torch = (g, x, y, col, t, lit = 1) => { g.fillStyle = '#6a4220'; g.fillRect(x - 5, y - 70, 10, 70); g.fillStyle = col; g.fillRect(x - 9, y - 76, 18, 10); if (lit) { MGH.glow(g, x, y - 92, 40, 'rgba(255,170,60,0.6)'); for (let k = 0; k < 3; k++) { g.fillStyle = ['#ffd34d', '#ff8a2a', '#ff4a1a'][k]; g.beginPath(); g.ellipse(x + Math.sin(t * 9 + k) * 3, y - 88 - k * 5, 10 - k * 3, 16 - k * 4, 0, 0, 7); g.fill(); } } };

  // ------------------------------------------------------------------ 1) Tiki Toss
  const toss = {
    name: 'Tiki Toss', icon: '🥥', how: 'Knock the 5 tiki heads off your stand! The aim marker sweeps left and right — press A to throw a coconut where it is. Hit all five first (they start sliding once you are halfway).',
    init(m, S, T) { T.p = [0, 1, 2, 3].map(i => ({ ph: R.range(0, 6), cd: 0, hits: 0, time: 0, shots: [], tik: [0, 1, 2, 3, 4].map(k => ({ x: 46 + k * 57, up: true, fall: 0, k: (k + i) % 4 })), slide: 0 })); },
    aimX(P) { return 160 + Math.sin(P.ph) * 128; },
    update(m, S, T, dt, t) {
      tick(T, dt);
      T.p.forEach((P, i) => {
        if (P.time) return; P.ph += dt * (2.6 + P.hits * 0.25); P.cd -= dt; if (P.hits >= 3) P.slide += dt;
        P.tik.forEach(q => { if (!q.up) q.fall += dt; });
        if (m.pressed(i, 'a') && P.cd <= 0) { P.cd = 0.85; P.shots.push({ x: this.aimX(P), t: 0 }); Sfx.whoosh(false); }
        P.shots.forEach(s => { s.t += dt; if (s.t >= 0.35 && !s.done) { s.done = true; const off = Math.sin(P.slide * 1.6) * 30 * Math.min(1, P.slide);
          const hit = P.tik.find(q => q.up && Math.abs((q.x + off) - (s.x - 20)) < 16); if (hit) { hit.up = false; P.hits++; say(T, i, 'BONK!', '#7cf06a'); Sfx.thud(); } else say(T, i, 'miss', '#ff9a6b'); } });
        P.shots = P.shots.filter(s => s.t < 0.6);
        if (P.hits >= 5) { P.time = t; say(T, i, 'ALL DOWN!', '#ffe680'); Sfx.coin(); }
      });
    },
    bot(m, S, T, i) { const P = T.p[i], v = m.vin[i]; v.a = false; if (P.time || P.cd > 0) return; const off = Math.sin(P.slide * 1.6) * 30 * Math.min(1, P.slide), up = P.tik.filter(q => q.up); const ax = this.aimX(P) - 20, near = up.find(q => Math.abs(q.x + off - ax) < 14 + R.range(-6, 10)); P.bw = (P.bw || 0) + 1 / 60; if ((near && P.bw > 1.3 && Math.random() < 0.25) || P.bw > 3) { v.a = true; P.bw = 0; } },
    done(m, S, T, t) { return T.p.every(P => P.time) || t > 40; },
    result(m, S, T) { return T.p.map(P => P.time ? 100 + (40 - P.time) : P.hits * 10); },
    fmt: v => v >= 100 ? `cleared in ${(140 - v).toFixed(1)}s` : `${Math.round(v / 10)} tikis`,
    draw(m, S, T, g) {
      island(g, m.t, 470); hut(g, 1150, 470, 0.8); totem(g, 70, 470, 0.7);
      for (let i = 0; i < 4; i++) { const P = T.p[i], p = m.players[i], ox = i * 320, off = Math.sin(P.slide * 1.6) * 30 * Math.min(1, P.slide);
        if (i) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(ox - 1, 40, 2, 680); }
        // the stand
        g.fillStyle = '#8a5a2a'; g.fillRect(ox + 20, 300, 280, 16); g.fillRect(ox + 34, 316, 10, 120); g.fillRect(ox + 276, 316, 10, 120);
        P.tik.forEach(q => { const x = ox + q.x + off + 20, y = q.up ? 300 : 300 + q.fall * q.fall * 900; if (y > 760) return; g.save(); g.translate(x, y); if (!q.up) g.rotate(q.fall * 6);
          PropArt.tiki(g, 0, -29, 0.34, q.k, m.t); g.restore(); });
        // aim marker
        if (!P.time) { const ax = ox + this.aimX(P); g.strokeStyle = '#ff3a4a'; g.lineWidth = 3; g.beginPath(); g.arc(ax, 270, 14, 0, 7); g.stroke(); g.beginPath(); g.moveTo(ax - 20, 270); g.lineTo(ax + 20, 270); g.moveTo(ax, 250); g.lineTo(ax, 290); g.stroke(); }
        P.shots.forEach(s => { const k = Math.min(1, s.t / 0.35), x = ox + 160 + (s.x - 160) * k, y = 600 - (330) * k - Math.sin(k * Math.PI) * 80; g.fillStyle = '#6a4220'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.fillStyle = '#8a5a2a'; g.beginPath(); g.arc(x - 3, y - 3, 4, 0, 7); g.fill(); });
        Char.draw(g, ox + 160, 610, 32, p.el.id, p.color, { mood: P.time ? 'cheer' : 'determined', seed: i, look: { x: 0, y: -1 }, t: m.t });
        MGH.text(g, `${p.name} · ${P.hits}/5`, ox + 160, 700, 18, '#5a3418', 'center', 'bold');
        msgAt(g, T, i, ox + 160, 230);
      }
    },
  };

  // ------------------------------------------------------------------ 2) Torch Relay (top-down beach)
  const HOME = [[110, 160], [1170, 160], [110, 650], [1170, 650]];
  const relay = {
    name: 'Torch Relay', icon: '🔥', how: 'Golden torch tokens are RARE — grab one and run it to YOUR torch. Carrying a token makes you slow, and everyone will charge at you: press A to DODGE out of the way. Without a token, A dashes — dash into the carrier to steal it. Rolling coconuts knock you over!',
    init(m, S, T) { T.b = [0, 1, 2, 3].map(i => Object.assign(MGH.body(HOME[i][0] + (i % 2 ? -60 : 60), HOME[i][1], 22), { carry: 0, pts: 0, cd: 0, dash: 0, stun: 0, dodge: 0, dx: 0, dy: 0 })); T.tok = []; T.sp = 2; T.roll = []; T.rsp = 3; },
    update(m, S, T, dt, t) {
      tick(T, dt); T.sp -= dt; const live = T.tok.length + T.b.filter(b => b.carry).length; if (T.sp <= 0 && live < 2) { T.tok.push({ x: R.range(300, 980), y: R.range(240, 600), ph: 0, born: 0 }); T.sp = R.range(3, 5); Sfx.tone && Sfx.tone(1200, 0.15, 'triangle', 0.05); }
      T.rsp -= dt; if (T.rsp <= 0) { const y = R.range(220, 640), d = R.pick([-1, 1]); T.roll.push({ x: d > 0 ? -30 : 1310, y, vx: d * R.range(260, 380), r: 18 }); T.rsp = R.range(1.6, 2.6); }
      T.roll.forEach(c => { c.x += c.vx * dt; }); T.roll = T.roll.filter(c => c.x > -60 && c.x < 1340);
      T.tok.forEach(q => q.ph += dt);
      T.b.forEach((b, i) => {
        b.cd -= dt; b.dash -= dt; b.stun -= dt; b.dodge -= dt;
        if (m.pressed(i, 'a') && b.cd <= 0 && b.stun <= 0) {
          if (b.carry) { // carrier: a quick side-roll that can't be stolen from
            const a0 = m.axis(i), l = Math.hypot(a0.x, a0.y); let dx = l > 0.2 ? a0.x / l : 0, dy = l > 0.2 ? a0.y / l : 0;
            if (!dx && !dy) { const o = T.b.filter((o, j) => j !== i).sort((p, q) => dist(p.x, p.y, b.x, b.y) - dist(q.x, q.y, b.x, b.y))[0]; const ox = b.x - o.x, oy = b.y - o.y, ol = Math.hypot(ox, oy) || 1; dx = -oy / ol; dy = ox / ol; }
            b.dodge = 0.32; b.dx = dx; b.dy = dy; b.cd = 1.0; say(T, i, 'DODGE!', '#9fe8ff'); Sfx.whoosh(false);
          } else { b.cd = 1.1; b.dash = 0.25; Sfx.whoosh(false); }
        }
        const a = b.stun > 0 ? { x: 0, y: 0 } : b.dodge > 0 ? { x: b.dx, y: b.dy } : m.axis(i); MGH.steer(b, a.x, a.y, dt, b.dash > 0 || b.dodge > 0 ? 6000 : 2400, b.dash > 0 ? 560 : b.dodge > 0 ? 620 : b.carry ? 175 : 300, 7); MGH.integrate(b, dt, 60, 120, 1220, 690);
        if (!b.carry) T.tok = T.tok.filter(q => { if (dist(q.x, q.y, b.x, b.y) < 34) { b.carry = 1; Sfx.pop(); return false; } return true; });
        if (b.carry && dist(HOME[i][0], HOME[i][1], b.x, b.y) < 70) { b.carry = 0; b.pts++; say(T, i, '+1 🔥', '#ffe680'); Sfx.coin(); }
        T.roll.forEach(c => { if (b.stun <= 0 && dist(c.x, c.y, b.x, b.y) < c.r + 22) { b.stun = 0.9; if (b.carry) { b.carry = 0; T.tok.push({ x: clamp(b.x, 120, 1160), y: clamp(b.y + 30, 160, 660), ph: 0 }); } say(T, i, 'BONK!', '#ff9a6b'); Sfx.thud(); } });
        if (b.dash > 0) T.b.forEach((o, j) => { if (j !== i && o.carry && o.stun <= 0 && o.dodge <= 0 && dist(o.x, o.y, b.x, b.y) < 50) { o.carry = 0; b.carry = 1; o.stun = 0.6; say(T, i, 'STOLEN!', '#7cf06a'); Sfx.pop(); } });
      });
      MGH.collide(T.b, 0.6);
    },
    bot(m, S, T, i) { const b = T.b[i], v = m.vin[i]; v.a = false; let tx, ty;
      if (b.carry) { [tx, ty] = HOME[i]; const hunter = T.b.find((o, j) => j !== i && (o.dash > 0 || (!o.carry && dist(o.x, o.y, b.x, b.y) < 90))); if (hunter && b.cd <= 0 && Math.random() < 0.08) v.a = true; } else { const thief = T.b.find((o, j) => j !== i && o.carry && dist(o.x, o.y, b.x, b.y) < 520); const q = T.tok.slice().sort((p, q2) => dist(p.x, p.y, b.x, b.y) - dist(q2.x, q2.y, b.x, b.y))[0];
        if (thief && (!q || dist(thief.x, thief.y, b.x, b.y) < dist(q.x, q.y, b.x, b.y))) { tx = thief.x; ty = thief.y; if (dist(tx, ty, b.x, b.y) < 110 && b.cd <= 0 && Math.random() < 0.3) v.a = true; } else if (q) { tx = q.x; ty = q.y; } else { [tx, ty] = HOME[i]; } }
      const c = T.roll.find(c => Math.abs(c.y - b.y) < 50 && (c.vx > 0 ? c.x < b.x && b.x - c.x < 260 : c.x > b.x && c.x - b.x < 260)); if (c) ty = b.y + (b.y > c.y ? 120 : -120);
      MGH.aim(m, i, tx, ty, b, 12); },
    done(m, S, T, t) { return t > 40; },
    result(m, S, T) { return T.b.map(b => b.pts); },
    fmt: v => `${v} tokens`,
    draw(m, S, T, g) {
      MGH.ground(g, 'beach', m.t); MGH.sandDeco(g, 0, 120, 1280, 600, m.t, true, 1);
      g.fillStyle = MGH.grad(g, 40, 110, ['#2a9ad8', '#1a78b8']); g.fillRect(0, 40, 1280, 70); g.fillStyle = 'rgba(255,255,255,0.6)'; for (let x = 0; x < 1280; x += 40) { g.beginPath(); g.arc(x + (m.t * 30) % 40, 110, 14, Math.PI, 0); g.fill(); }
      [[340, 690], [940, 690], [640, 130]].forEach(([x, y], k) => palm(g, x, y, 0.8, m.t + k)); hut(g, 470, 130, 0.5); hut(g, 820, 130, 0.5);
      HOME.forEach(([x, y], i) => { g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(x, y + 4, 70, 26, 0, 0, 7); g.fill(); g.strokeStyle = TRIBE[i]; g.lineWidth = 4; g.setLineDash([8, 6]); g.beginPath(); g.ellipse(x, y, 70, 26, 0, 0, 7); g.stroke(); g.setLineDash([]); torch(g, x, y, m.players[i].color, m.t); MGH.text(g, String(T.b[i].pts), x, y + 46, 22, m.players[i].color, 'center', 'bold'); });
      T.tok.forEach(q => { g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(q.x, q.y + 14, 20, 7, 0, 0, 7); g.fill(); const k = Math.min(1, q.ph * 3); PropArt.token(g, q.x, q.y - 14, 0.42 * (0.4 + 0.6 * k), m.t + q.x); });
      T.roll.forEach(c => { g.save(); g.translate(c.x, c.y); g.rotate(c.x * 0.05); g.fillStyle = '#6a4220'; g.beginPath(); g.arc(0, 0, c.r, 0, 7); g.fill(); g.fillStyle = '#3a2410'; for (const [dx, dy] of [[-5, -4], [5, -4], [0, 5]]) { g.beginPath(); g.arc(dx, dy, 3, 0, 7); g.fill(); } g.restore(); });
      const ents = T.b.map((b, i) => ({ y: b.y, f: () => { if (b.dodge > 0) { g.globalAlpha = 0.35; g.fillStyle = '#9fe8ff'; g.beginPath(); g.ellipse(b.x - b.dx * 30, b.y + 10 - b.dy * 30, 26, 10, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
        MGH.drawBody(g, b, m.players[i], '', b.stun > 0 ? 'dizzy' : b.carry ? 'effort' : 'happy', b.carry ? { carry: (g2, x, y, r) => PropArt.token(g2, x, y, r * 0.0085, m.t) } : {}); if (b.carry) MGH.text(g, 'SLOW', b.x, b.y - 118, 13, '#ffe680', 'center', 'bold'); msgAt(g, T, i, b.x, b.y - 110); } }));
      ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
    },
  };

  // ------------------------------------------------------------------ 3) Puzzle Dig
  const dig = {
    name: 'Puzzle Dig', icon: '🧩', how: 'X marks the spot! Stand on an X and HOLD A to dig. Puzzle bags take 3 seconds off your final-puzzle time (up to 3) — but some holes hide grumpy crabs.',
    init(m, S, T) { T.b = [0, 1, 2, 3].map(i => Object.assign(MGH.body(300 + i * 230, 420, 22), { bags: 0, dig: 0, stun: 0, spot: null })); T.x = []; for (let k = 0; k < 7; k++) this.spot(T); },
    spot(T) { for (let n = 0; n < 30; n++) { const x = R.range(140, 1140), y = R.range(180, 650); if (T.x.every(q => dist(q.x, q.y, x, y) > 140)) { T.x.push({ x, y, crab: Math.random() < 0.3, t: 0 }); return; } } },
    update(m, S, T, dt, t) {
      tick(T, dt); T.x.forEach(q => q.t += dt);
      T.b.forEach((b, i) => {
        b.stun -= dt; const spot = T.x.find(q => dist(q.x, q.y, b.x, b.y + 20) < 40);
        const digging = spot && m.held(i, 'a') && b.stun <= 0 && b.bags < 3;
        if (digging) { b.dig += dt; if (b.dig >= 1) { b.dig = 0; T.x.splice(T.x.indexOf(spot), 1); this.spot(T);
          if (spot.crab) { b.stun = 1.2; say(T, i, '🦀 PINCH!', '#ff6b6b'); Sfx.bad(); } else { b.bags++; say(T, i, '🧩 PUZZLE BAG!', '#ffe680'); Sfx.coin(); } } } else b.dig = Math.max(0, b.dig - dt * 2);
        const a = b.stun > 0 || digging ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, a.x, a.y, dt, 2400, 300, 7); MGH.integrate(b, dt, 60, 140, 1220, 690);
      });
      MGH.collide(T.b, 0.6); S.bags = T.b.map(b => b.bags);
    },
    bot(m, S, T, i) { const b = T.b[i], v = m.vin[i]; v.a = false; if (b.bags >= 3) return; const q = T.x.slice().sort((p, q2) => dist(p.x, p.y, b.x, b.y) - dist(q2.x, q2.y, b.x, b.y))[0]; if (!q) return; if (dist(q.x, q.y, b.x, b.y + 20) < 34) v.a = true; else MGH.aim(m, i, q.x, q.y - 20, b, 10); },
    done(m, S, T, t) { return T.b.every(b => b.bags >= 3) || t > 35; },
    result(m, S, T) { return T.b.map(b => b.bags); },
    fmt: v => `${v} bag${v === 1 ? '' : 's'}`,
    draw(m, S, T, g) {
      MGH.ground(g, 'beach', m.t); MGH.sandDeco(g, 0, 60, 1280, 660, m.t, true, 2);
      [[200, 140], [1080, 140]].forEach(([x, y], k) => palm(g, x, y, 0.7, m.t + k)); totem(g, 640, 160, 0.5, '#c83ad8');
      T.x.forEach(q => PropArt.xspot(g, q.x, q.y, 0.48 * Math.min(1, 0.4 + q.t * 2), m.t + q.x, 0, false));
      const ents = T.b.map((b, i) => ({ y: b.y, f: () => { MGH.drawBody(g, b, m.players[i], '', b.stun > 0 ? 'hurt' : b.dig > 0 ? 'effort' : 'happy');
        if (b.dig > 0) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(b.x - 24, b.y - 100, 48, 7); g.fillStyle = '#ffe680'; g.fillRect(b.x - 24, b.y - 100, 48 * b.dig, 7); for (let k = 0; k < 3; k++) { const ph = (m.t * 3 + k / 3) % 1; g.fillStyle = `rgba(220,180,110,${1 - ph})`; g.beginPath(); g.arc(b.x + (k - 1) * 14, b.y + 20 - ph * 30, 4, 0, 7); g.fill(); } }
        for (let k = 0; k < b.bags; k++) MGH.text(g, '🧩', b.x - 16 + k * 16, b.y - 112, 14, '#fff', 'center'); msgAt(g, T, i, b.x, b.y - 130); } }));
      ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
    },
  };

  // ------------------------------------------------------------------ 4) Spell It Out (final puzzle)
  const WORDS = ['YUPPIES', 'ISLAND', 'JUNGLE', 'PARROT', 'COCONUT', 'SUNSET', 'BANANA', 'MONKEY', 'LAGOON', 'TORCHES', 'TRIBES', 'SHELLS', 'PIRATE', 'CANOES', 'MANGO', 'TIGER', 'OCEAN', 'BEACH', 'VOLCANO', 'TURTLE'];
  const spell = {
    name: 'Spell It Out', icon: '🔤', how: 'The final puzzle! Unscramble the tiles to spell the secret island word — no clues, figure it out yourself! ◀ ▶ moves the cursor, A picks up a tile, move it, A again swaps. Nothing is filled in for you and tiles never turn green — you only know you\'re right when the whole word is spelled. Each puzzle bag from the dig takes 3 seconds off your time. First to spell it wins!',
    init(m, S, T) {
      // a proper scramble: (almost) no letter starts in its right place, and nothing is ever filled in for you
      const WORD = R.pick(WORDS); T.word = WORD; const N = WORD.length, base = WORD.split(''); let scr = base.slice(), best = null, bestN = 99;
      for (let k = 0; k < 200; k++) { scr = R.shuffle(scr.slice()); const same = scr.filter((c, q) => c === WORD[q]).length; if (same < bestN && scr.join('') !== WORD) { best = scr.slice(); bestN = same; if (!same) break; } }
      T.p = [0, 1, 2, 3].map(i => ({ tiles: best.slice(), lock: new Set(), cur: 0, held: -1, time: 0, moves: 0, flash: 0, bt: R.range(0.6, 1.2), bags: Math.min(3, (S.bags || [0, 0, 0, 0])[i] || 0) }));
    },
    update(m, S, T, dt, t) {
      tick(T, dt); const WORD = T.word, N = WORD.length;
      T.p.forEach((P, i) => {
        if (P.time) return; P.flash = Math.max(0, P.flash - dt);
        if (m.pressed(i, 'left')) { P.cur = (P.cur + N - 1) % N; Sfx.tone(600, 0.03, 'triangle', 0.03); }
        if (m.pressed(i, 'right')) { P.cur = (P.cur + 1) % N; Sfx.tone(600, 0.03, 'triangle', 0.03); }
        if (m.pressed(i, 'a')) {
          if (P.held < 0) { P.held = P.cur; Sfx.pop(); }
          else { if (P.held !== P.cur) { [P.tiles[P.held], P.tiles[P.cur]] = [P.tiles[P.cur], P.tiles[P.held]]; P.moves++; Sfx.tone(800, 0.05, 'triangle', 0.04); } P.held = -1; }
        }
        if (P.tiles.join('') === WORD) { P.time = Math.max(0.5, t - P.bags * 3); say(T, i, WORD + '!', '#ffe680'); Sfx.crowd ? Sfx.crowd('cheer') : Sfx.coin(); }
      });
    },
    bot(m, S, T, i, dt) { const P = T.p[i], v = m.vin[i], WORD = T.word, N = WORD.length; v.a = v.left = v.right = false; if (P.time) return; P.bt -= dt; if (P.bt > 0) return; P.bt = R.range(0.6, 1.2);
      // plan: hold a wrong tile, then walk to the slot where its letter belongs
      if (P.held < 0) { const j = [...Array(N).keys()].find(q => !P.lock.has(q) && P.tiles[q] !== WORD[q]); if (j === undefined) return; if (P.cur !== j) { v[P.cur < j ? 'right' : 'left'] = true; } else v.a = true; }
      else { const c = P.tiles[P.held], dest = [...Array(N).keys()].find(q => !P.lock.has(q) && WORD[q] === c && P.tiles[q] !== c); if (dest === undefined) { v.a = true; return; } if (P.cur !== dest) v[P.cur < dest ? 'right' : 'left'] = true; else v.a = true; } },
    done(m, S, T, t) { return T.p.every(P => P.time) || t > 70; },
    result(m, S, T) { return T.p.map(P => P.time ? 100 + (70 - P.time) : P.tiles.filter((c, q) => c === T.word[q]).length * 10); },
    fmt: v => v >= 100 ? `solved in ${(170 - v).toFixed(1)}s` : `${Math.round(v / 10)} letters`,
    draw(m, S, T, g) {
      island(g, m.t, 300); palm(g, 90, 700, 1.1, m.t); palm(g, 1190, 700, 1.1, m.t + 2); totem(g, 60, 300, 0.6, '#e8c82a'); totem(g, 1220, 300, 0.6, '#2ab8b0'); torch(g, 140, 300, '#c8302a', m.t); torch(g, 1140, 300, '#c8302a', m.t);
      const W2 = T.word || 'YUPPIES', N = W2.length, CLUE = { YUPPIES: 'this party\'s name!', ISLAND: 'land in the sea', JUNGLE: 'thick green forest', PARROT: 'a talking bird', COCONUT: 'hairy palm fruit', SUNSET: 'end of the day', BANANA: 'yellow and curved', MONKEY: 'swings in the trees', LAGOON: 'calm blue water', TORCHES: 'fire on sticks', TRIBES: 'teams of the island', SHELLS: 'found on the sand', PIRATE: 'arr, matey!', CANOES: 'little paddle boats', MANGO: 'sweet orange fruit', TIGER: 'big striped cat', OCEAN: 'the big blue', BEACH: 'sand by the sea', VOLCANO: 'a fiery mountain', TURTLE: 'slow, with a shell' }[W2] || '';
      g.fillStyle = 'rgba(60,30,10,0.75)'; MGH.rr(g, 340, 76, 600, 70, 20); g.fill(); g.strokeStyle = '#e8c870'; g.lineWidth = 3; g.stroke();
      MGH.text(g, `🔥 FINAL PUZZLE · ${N} letters 🔥`, 640, 104, 26, '#fff6c0', 'center', 'bold'); MGH.text(g, 'no clues — work it out!', 640, 132, 18, '#ffd890', 'center', 'bold');
      for (let i = 0; i < 4; i++) { const P = T.p[i], p = m.players[i], y = 300 + i * 100, x0 = 640 - N * 48 + 10;
        g.fillStyle = 'rgba(60,30,10,0.6)'; MGH.rr(g, 150, y - 40, 980, 84, 16); g.fill(); g.strokeStyle = '#c8a050'; g.lineWidth = 6; g.stroke(); g.strokeStyle = p.color; g.lineWidth = 2; g.stroke(); g.fillStyle = '#a8803a'; for (const xx of [150, 1130]) { g.fillRect(xx - 6, y - 46, 12, 96); }
        Char.draw(g, 210, y + 10, 24, p.el.id, p.color, { headOnly: true, noArms: true, noFeet: true, mood: P.time ? 'cheer' : 'determined', seed: i, t: m.t });
        P.tiles.forEach((c, k) => { const x = x0 + k * 96, lift = P.held === k ? -14 : 0, lk = false;
          g.fillStyle = 'rgba(0,0,0,0.3)'; MGH.rr(g, x + 4, y - 28 + 6, 76, 64, 10); g.fill();
          { const tg = g.createLinearGradient(x, y - 28 + lift, x, y + 36 + lift); tg.addColorStop(0, lk ? '#a8f08a' : P.held === k ? '#fff0a0' : '#f8e4b8'); tg.addColorStop(1, lk ? '#4aa83a' : P.held === k ? '#e8b830' : '#c8a060'); g.fillStyle = tg; } MGH.rr(g, x, y - 28 + lift, 76, 64, 10); g.fill(); g.strokeStyle = '#5a3418'; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(90,52,24,0.25)'; g.lineWidth = 1.5; for (let q = 1; q < 4; q++) { g.beginPath(); g.moveTo(x + 6, y - 28 + lift + q * 16); g.lineTo(x + 70, y - 26 + lift + q * 16); g.stroke(); }
          MGH.text(g, c, x + 38, y + 18 + lift, 40, '#3a2410', 'center', 'bold');
          if (P.cur === k && !P.time) { g.strokeStyle = '#ffffff'; g.lineWidth = 4; MGH.rr(g, x - 6, y - 34 + lift, 88, 76, 12); g.stroke(); } });
        if (P.time) MGH.text(g, `✔ ${P.time.toFixed(1)}s`, 1080, y + 12, 22, '#ffe680', 'center', 'bold');
        msgAt(g, T, i, 1060, y - 10);
      }
    },
  };

  MGM.def({ id: 'survivor', name: 'Survivor Island', how: 'A tribal marathon on a tropical island: Tiki Toss, Torch Relay, Puzzle Dig — and a final word puzzle. Puzzle bags from the dig take seconds off your final time — the word itself you must unscramble yourself!', stages: [toss, relay, dig, spell] });
})();
