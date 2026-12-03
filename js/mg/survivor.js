'use strict';
// SURVIVOR ISLAND — a tribal marathon on a tropical island.
//  1) Tiki Toss: an aim marker sweeps across your stand — press A to throw a coconut and knock the tiki heads off.
//  2) Torch Relay: run around the beach, grab tribe tokens and bring them to your torch (A dashes into rivals to steal).
//  3) Puzzle Dig: stand on an X and HOLD A to dig — puzzle bags give you a head start in the final (watch for crabs!).
//  4) Spell It Out: unscramble the letters to spell YUPPIES. Pick a tile with A, move, A again to swap. First to solve wins!
(() => {
  const TRIBE = ['#e8742a', '#2ab8b0', '#c83ad8', '#e8c82a'];
  const say = (T, i, text, col = '#ffe680') => { T.msg = T.msg || []; T.msg[i] = { text, col, t: 0 }; };
  const tick = (T, dt) => (T.msg || []).forEach(q => { if (q) q.t += dt; });
  const msgAt = (g, T, i, x, y) => { const q = (T.msg || [])[i]; if (!q || q.t > 1.1) return; g.globalAlpha = 1 - q.t / 1.1; MGH.text(g, q.text, x, y - q.t * 16, 22, q.col, 'center', 'bold'); g.globalAlpha = 1; };
  // tropical backdrop: sky, sea, distant island, sand
  const island = (g, t, sandY = 420) => {
    g.fillStyle = MGH.grad(g, 40, sandY - 60, ['#5ac8f0', '#a8e4f8']); g.fillRect(0, 40, 1280, sandY - 100);
    MGH.glow(g, 1080, 120, 120, 'rgba(255,240,170,0.7)'); g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(1080, 120, 36, 0, 7); g.fill();
    g.fillStyle = '#3a9a5a'; g.beginPath(); g.ellipse(260, sandY - 92, 220, 40, 0, Math.PI, 0); g.fill(); g.fillStyle = '#2a7a4a'; g.beginPath(); g.ellipse(300, sandY - 92, 120, 64, 0, Math.PI, 0); g.fill();
    g.fillStyle = MGH.grad(g, sandY - 100, sandY, ['#2a9ad8', '#1a78b8']); g.fillRect(0, sandY - 100, 1280, 100);
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { const x = (k * 110 + t * 25) % 1360 - 40; g.beginPath(); g.arc(x, sandY - 50 + (k % 3) * 16, 12, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.fillStyle = MGH.grad(g, sandY, 720, ['#f8e0a0', '#ecc880']); g.fillRect(0, sandY, 1280, 720 - sandY);
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.moveTo(0, sandY); for (let x = 0; x <= 1280; x += 20) g.lineTo(x, sandY + 4 + Math.sin(x * 0.04 + t * 2) * 3); g.lineTo(1280, sandY - 4); g.lineTo(0, sandY - 4); g.fill();
  };
  const palm = (g, x, y, s = 1, t = 0) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#8a5a2a'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(10, -60, 0, -120); g.stroke();
    for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55 + Math.sin(t + k) * 0.05; g.fillStyle = k % 2 ? '#3aa84a' : '#2a8a3a'; g.beginPath(); g.moveTo(0, -120); g.quadraticCurveTo(Math.cos(a) * 50, -120 + Math.sin(a) * 50 - 20, Math.cos(a) * 85, -120 + Math.sin(a) * 85 + 20); g.quadraticCurveTo(Math.cos(a) * 40, -120 + Math.sin(a) * 40, 0, -120); g.fill(); } g.restore(); };
  const torch = (g, x, y, col, t, lit = 1) => { g.fillStyle = '#6a4220'; g.fillRect(x - 5, y - 70, 10, 70); g.fillStyle = col; g.fillRect(x - 9, y - 76, 18, 10); if (lit) { MGH.glow(g, x, y - 92, 40, 'rgba(255,170,60,0.6)'); for (let k = 0; k < 3; k++) { g.fillStyle = ['#ffd34d', '#ff8a2a', '#ff4a1a'][k]; g.beginPath(); g.ellipse(x + Math.sin(t * 9 + k) * 3, y - 88 - k * 5, 10 - k * 3, 16 - k * 4, 0, 0, 7); g.fill(); } } };

  // ------------------------------------------------------------------ 1) Tiki Toss
  const toss = {
    name: 'Tiki Toss', icon: '🥥', how: 'Knock the 5 tiki heads off your stand! The aim marker sweeps left and right — press A to throw a coconut where it is. Hit all five first (they start sliding once you are halfway).',
    init(m, S, T) { T.p = [0, 1, 2, 3].map(() => ({ ph: R.range(0, 6), cd: 0, hits: 0, time: 0, shots: [], tik: [0, 1, 2, 3, 4].map(k => ({ x: 46 + k * 57, up: true, fall: 0 })), slide: 0 })); },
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
      island(g, m.t, 470);
      for (let i = 0; i < 4; i++) { const P = T.p[i], p = m.players[i], ox = i * 320, off = Math.sin(P.slide * 1.6) * 30 * Math.min(1, P.slide);
        if (i) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(ox - 1, 40, 2, 680); }
        // the stand
        g.fillStyle = '#8a5a2a'; g.fillRect(ox + 20, 300, 280, 16); g.fillRect(ox + 34, 316, 10, 120); g.fillRect(ox + 276, 316, 10, 120);
        P.tik.forEach(q => { const x = ox + q.x + off + 20, y = q.up ? 300 : 300 + q.fall * q.fall * 900; if (y > 760) return; g.save(); g.translate(x, y); if (!q.up) g.rotate(q.fall * 6);
          g.fillStyle = '#a8703a'; MGH.rr(g, -18, -54, 36, 54, 8); g.fill(); g.strokeStyle = '#5a3418'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#3a2410'; g.fillRect(-12, -42, 9, 6); g.fillRect(3, -42, 9, 6); g.fillRect(-10, -24, 20, 8); g.fillStyle = TRIBE[i]; g.fillRect(-18, -58, 36, 6); g.restore(); });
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
    name: 'Torch Relay', icon: '🔥', how: 'Grab the tribe tokens on the beach and run them to YOUR torch (one at a time). Press A to dash — dash into a rival carrying a token to steal it. Rolling coconuts knock you over!',
    init(m, S, T) { T.b = [0, 1, 2, 3].map(i => Object.assign(MGH.body(HOME[i][0] + (i % 2 ? -60 : 60), HOME[i][1], 22), { carry: 0, pts: 0, cd: 0, dash: 0, stun: 0 })); T.tok = []; T.sp = 0; T.roll = []; T.rsp = 3; },
    update(m, S, T, dt, t) {
      tick(T, dt); T.sp -= dt; if (T.sp <= 0 && T.tok.length < 6) { T.tok.push({ x: R.range(250, 1030), y: R.range(220, 620), ph: 0 }); T.sp = R.range(0.8, 1.4); }
      T.rsp -= dt; if (T.rsp <= 0) { const y = R.range(220, 640), d = R.pick([-1, 1]); T.roll.push({ x: d > 0 ? -30 : 1310, y, vx: d * R.range(260, 380), r: 18 }); T.rsp = R.range(1.6, 2.6); }
      T.roll.forEach(c => { c.x += c.vx * dt; }); T.roll = T.roll.filter(c => c.x > -60 && c.x < 1340);
      T.tok.forEach(q => q.ph += dt);
      T.b.forEach((b, i) => {
        b.cd -= dt; b.dash -= dt; b.stun -= dt;
        if (m.pressed(i, 'a') && b.cd <= 0 && b.stun <= 0) { b.cd = 1.1; b.dash = 0.25; Sfx.whoosh(false); }
        const a = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, a.x, a.y, dt, b.dash > 0 ? 5200 : 2400, b.dash > 0 ? 560 : 300 - b.carry * 30, 7); MGH.integrate(b, dt, 60, 120, 1220, 690);
        if (!b.carry) T.tok = T.tok.filter(q => { if (dist(q.x, q.y, b.x, b.y) < 34) { b.carry = 1; Sfx.pop(); return false; } return true; });
        if (b.carry && dist(HOME[i][0], HOME[i][1], b.x, b.y) < 70) { b.carry = 0; b.pts++; say(T, i, '+1 🔥', '#ffe680'); Sfx.coin(); }
        T.roll.forEach(c => { if (b.stun <= 0 && dist(c.x, c.y, b.x, b.y) < c.r + 22) { b.stun = 0.9; if (b.carry) { b.carry = 0; T.tok.push({ x: b.x, y: b.y + 30, ph: 0 }); } say(T, i, 'BONK!', '#ff9a6b'); Sfx.thud(); } });
        if (b.dash > 0) T.b.forEach((o, j) => { if (j !== i && o.carry && o.stun <= 0 && dist(o.x, o.y, b.x, b.y) < 50) { o.carry = 0; b.carry = 1; o.stun = 0.6; say(T, i, 'STOLEN!', '#7cf06a'); Sfx.pop(); } });
      });
      MGH.collide(T.b, 0.6);
    },
    bot(m, S, T, i) { const b = T.b[i], v = m.vin[i]; v.a = false; let tx, ty;
      if (b.carry) { [tx, ty] = HOME[i]; } else { const thief = T.b.find((o, j) => j !== i && o.carry && dist(o.x, o.y, b.x, b.y) < 160); const q = T.tok.slice().sort((p, q2) => dist(p.x, p.y, b.x, b.y) - dist(q2.x, q2.y, b.x, b.y))[0];
        if (thief && (!q || dist(thief.x, thief.y, b.x, b.y) < dist(q.x, q.y, b.x, b.y))) { tx = thief.x; ty = thief.y; if (dist(tx, ty, b.x, b.y) < 110 && b.cd <= 0) v.a = true; } else if (q) { tx = q.x; ty = q.y; } else { [tx, ty] = HOME[i]; } }
      const c = T.roll.find(c => Math.abs(c.y - b.y) < 50 && (c.vx > 0 ? c.x < b.x && b.x - c.x < 260 : c.x > b.x && c.x - b.x < 260)); if (c) ty = b.y + (b.y > c.y ? 120 : -120);
      MGH.aim(m, i, tx, ty, b, 12); },
    done(m, S, T, t) { return t > 40; },
    result(m, S, T) { return T.b.map(b => b.pts); },
    fmt: v => `${v} tokens`,
    draw(m, S, T, g) {
      MGH.ground(g, 'beach', m.t);
      g.fillStyle = MGH.grad(g, 40, 110, ['#2a9ad8', '#1a78b8']); g.fillRect(0, 40, 1280, 70); g.fillStyle = 'rgba(255,255,255,0.6)'; for (let x = 0; x < 1280; x += 40) { g.beginPath(); g.arc(x + (m.t * 30) % 40, 110, 14, Math.PI, 0); g.fill(); }
      [[340, 690], [940, 690], [640, 130]].forEach(([x, y], k) => palm(g, x, y, 0.8, m.t + k));
      HOME.forEach(([x, y], i) => { g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(x, y + 4, 70, 26, 0, 0, 7); g.fill(); g.strokeStyle = TRIBE[i]; g.lineWidth = 4; g.setLineDash([8, 6]); g.beginPath(); g.ellipse(x, y, 70, 26, 0, 0, 7); g.stroke(); g.setLineDash([]); torch(g, x, y, m.players[i].color, m.t); MGH.text(g, String(T.b[i].pts), x, y + 46, 22, m.players[i].color, 'center', 'bold'); });
      T.tok.forEach(q => { const y = q.y - 8 - Math.sin(q.ph * 4) * 4; g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(q.x, q.y + 6, 14, 5, 0, 0, 7); g.fill(); g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(q.x, y - 16); g.lineTo(q.x + 12, y); g.lineTo(q.x, y + 14); g.lineTo(q.x - 12, y); g.closePath(); g.fill(); g.strokeStyle = '#8a5a10'; g.lineWidth = 2; g.stroke(); });
      T.roll.forEach(c => { g.save(); g.translate(c.x, c.y); g.rotate(c.x * 0.05); g.fillStyle = '#6a4220'; g.beginPath(); g.arc(0, 0, c.r, 0, 7); g.fill(); g.fillStyle = '#3a2410'; for (const [dx, dy] of [[-5, -4], [5, -4], [0, 5]]) { g.beginPath(); g.arc(dx, dy, 3, 0, 7); g.fill(); } g.restore(); });
      const ents = T.b.map((b, i) => ({ y: b.y, f: () => { MGH.drawBody(g, b, m.players[i], '', b.stun > 0 ? 'dizzy' : b.carry ? 'proud' : 'happy'); if (b.carry) { g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(b.x, b.y - 92); g.lineTo(b.x + 10, b.y - 80); g.lineTo(b.x, b.y - 68); g.lineTo(b.x - 10, b.y - 80); g.closePath(); g.fill(); } msgAt(g, T, i, b.x, b.y - 110); } }));
      ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
    },
  };

  // ------------------------------------------------------------------ 3) Puzzle Dig
  const dig = {
    name: 'Puzzle Dig', icon: '🧩', how: 'X marks the spot! Stand on an X and HOLD A to dig. Puzzle bags give you a head start in the final puzzle (up to 3) — but some holes hide grumpy crabs.',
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
      MGH.ground(g, 'beach', m.t);
      [[200, 140], [1080, 140]].forEach(([x, y], k) => palm(g, x, y, 0.7, m.t + k));
      T.x.forEach(q => { g.strokeStyle = '#c8302a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x - 18, q.y - 12); g.lineTo(q.x + 18, q.y + 12); g.moveTo(q.x + 18, q.y - 12); g.lineTo(q.x - 18, q.y + 12); g.stroke(); });
      const ents = T.b.map((b, i) => ({ y: b.y, f: () => { MGH.drawBody(g, b, m.players[i], '', b.stun > 0 ? 'hurt' : b.dig > 0 ? 'effort' : 'happy');
        if (b.dig > 0) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(b.x - 24, b.y - 100, 48, 7); g.fillStyle = '#ffe680'; g.fillRect(b.x - 24, b.y - 100, 48 * b.dig, 7); for (let k = 0; k < 3; k++) { const ph = (m.t * 3 + k / 3) % 1; g.fillStyle = `rgba(220,180,110,${1 - ph})`; g.beginPath(); g.arc(b.x + (k - 1) * 14, b.y + 20 - ph * 30, 4, 0, 7); g.fill(); } }
        for (let k = 0; k < b.bags; k++) MGH.text(g, '🧩', b.x - 16 + k * 16, b.y - 112, 14, '#fff', 'center'); msgAt(g, T, i, b.x, b.y - 130); } }));
      ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
    },
  };

  // ------------------------------------------------------------------ 4) Spell It Out (final puzzle)
  const WORD = 'YUPPIES';
  const spell = {
    name: 'Spell It Out', icon: '🔤', how: 'The final puzzle! Unscramble the tiles to spell Y-U-P-P-I-E-S. ◀ ▶ moves the cursor, A picks up a tile, move it, A again swaps. Puzzle bags from the dig lock letters in place for you. First to spell it wins!',
    init(m, S, T) {
      const base = WORD.split(''), scr = R.shuffle(base.slice()); while (scr.join('') === WORD) R.shuffle(scr);
      T.p = [0, 1, 2, 3].map(i => { const tiles = scr.slice(), lock = new Set(), k = (S.bags || [0, 0, 0, 0])[i] || 0;
        for (let n = 0; n < k; n++) { const j = [...Array(7).keys()].find(q => !lock.has(q) && tiles[q] !== WORD[q]); if (j === undefined) break; const from = tiles.findIndex((c, q) => c === WORD[j] && !lock.has(q) && tiles[q] !== WORD[q] && q !== j); if (from >= 0) [tiles[j], tiles[from]] = [tiles[from], tiles[j]]; lock.add(j); }
        for (let q = 0; q < 7; q++) if (tiles[q] === WORD[q]) lock.add(q);
        return { tiles, lock, cur: 0, held: -1, time: 0, moves: 0, flash: 0, bt: R.range(0.6, 1.2) }; });
    },
    update(m, S, T, dt, t) {
      tick(T, dt);
      T.p.forEach((P, i) => {
        if (P.time) return; P.flash = Math.max(0, P.flash - dt);
        if (m.pressed(i, 'left')) { P.cur = (P.cur + 6) % 7; Sfx.tone(600, 0.03, 'triangle', 0.03); }
        if (m.pressed(i, 'right')) { P.cur = (P.cur + 1) % 7; Sfx.tone(600, 0.03, 'triangle', 0.03); }
        if (m.pressed(i, 'a')) {
          if (P.lock.has(P.cur)) { say(T, i, 'locked ✔', '#7cf06a'); }
          else if (P.held < 0) { P.held = P.cur; Sfx.pop(); }
          else { if (P.held !== P.cur) { [P.tiles[P.held], P.tiles[P.cur]] = [P.tiles[P.cur], P.tiles[P.held]]; P.moves++; Sfx.tone(800, 0.05, 'triangle', 0.04); [P.held, P.cur].forEach(q => { if (P.tiles[q] === WORD[q]) { P.lock.add(q); P.flash = 0.4; } }); } P.held = -1; }
        }
        if (P.tiles.join('') === WORD) { P.time = t; say(T, i, 'YUPPIES!', '#ffe680'); Sfx.crowd ? Sfx.crowd('cheer') : Sfx.coin(); }
      });
    },
    bot(m, S, T, i, dt) { const P = T.p[i], v = m.vin[i]; v.a = v.left = v.right = false; if (P.time) return; P.bt -= dt; if (P.bt > 0) return; P.bt = R.range(0.25, 0.5);
      // plan: hold a wrong tile, then walk to the slot where its letter belongs
      if (P.held < 0) { const j = [...Array(7).keys()].find(q => !P.lock.has(q) && P.tiles[q] !== WORD[q]); if (j === undefined) return; if (P.cur !== j) { v[P.cur < j ? 'right' : 'left'] = true; } else v.a = true; }
      else { const c = P.tiles[P.held], dest = [...Array(7).keys()].find(q => !P.lock.has(q) && WORD[q] === c && P.tiles[q] !== c); if (dest === undefined) { v.a = true; return; } if (P.cur !== dest) v[P.cur < dest ? 'right' : 'left'] = true; else v.a = true; } },
    done(m, S, T, t) { return T.p.every(P => P.time) || t > 70; },
    result(m, S, T) { return T.p.map(P => P.time ? 100 + (70 - P.time) : P.lock.size * 10); },
    fmt: v => v >= 100 ? `solved in ${(170 - v).toFixed(1)}s` : `${Math.round(v / 10)}/7 letters`,
    draw(m, S, T, g) {
      island(g, m.t, 300); palm(g, 90, 700, 1.1, m.t); palm(g, 1190, 700, 1.1, m.t + 2);
      MGH.text(g, '🔥 FINAL PUZZLE: spell the word 🔥', 640, 110, 30, '#fff6c0', 'center', 'bold');
      for (let i = 0; i < 4; i++) { const P = T.p[i], p = m.players[i], y = 300 + i * 100, x0 = 300;
        g.fillStyle = 'rgba(60,30,10,0.55)'; MGH.rr(g, 150, y - 40, 980, 84, 16); g.fill(); g.strokeStyle = p.color; g.lineWidth = 3; g.stroke();
        Char.draw(g, 210, y + 10, 24, p.el.id, p.color, { headOnly: true, noArms: true, noFeet: true, mood: P.time ? 'cheer' : 'determined', seed: i, t: m.t });
        P.tiles.forEach((c, k) => { const x = x0 + k * 96, lift = P.held === k ? -14 : 0, lk = P.lock.has(k);
          g.fillStyle = 'rgba(0,0,0,0.3)'; MGH.rr(g, x + 4, y - 28 + 6, 76, 64, 10); g.fill();
          g.fillStyle = lk ? '#7cd06a' : P.held === k ? '#ffe680' : '#f4e0b0'; MGH.rr(g, x, y - 28 + lift, 76, 64, 10); g.fill(); g.strokeStyle = '#5a3418'; g.lineWidth = 3; g.stroke();
          MGH.text(g, c, x + 38, y + 18 + lift, 40, '#3a2410', 'center', 'bold');
          if (P.cur === k && !P.time) { g.strokeStyle = '#ffffff'; g.lineWidth = 4; MGH.rr(g, x - 6, y - 34 + lift, 88, 76, 12); g.stroke(); } });
        if (P.time) MGH.text(g, `✔ ${P.time.toFixed(1)}s`, 1080, y + 12, 22, '#ffe680', 'center', 'bold');
        msgAt(g, T, i, 1060, y - 10);
      }
    },
  };

  MGM.def({ id: 'survivor', name: 'Survivor Island', how: 'A tribal marathon on a tropical island: Tiki Toss, Torch Relay, Puzzle Dig — and the final puzzle where you spell YUPPIES. Puzzle bags from the dig give you a head start!', stages: [toss, relay, dig, spell] });
})();
