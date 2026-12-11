'use strict';
// SHOWDOWN GAMES: arena minigames that run in three escalating acts (the last act scores double),
// inside a stadium with a cheering crowd, sweeping spotlights and act banners: Crown Clash and Bumper Derby.

const FIN = {
  DUR: 66, AT: [0, 22, 44],
  // advance the acts; returns the act index (0, 1, 2). Act changes pop a banner and some fanfare.
  acts(m, S, dt, list) {
    S.actList = list; const k = m.t >= this.AT[2] ? 2 : m.t >= this.AT[1] ? 1 : 0;
    if (S.act !== k) { S.act = k; S.actT = 0; S.ban = { t: 0, k }; if (k > 0) { Sfx.tone(523, 0.18, 'triangle', 0.07); Sfx.tone(659, 0.18, 'triangle', 0.07, 0, 0.12); Sfx.tone(784, 0.3, 'triangle', 0.08, 0, 0.24); MGH.shake(6); for (let q = 0; q < 3; q++) MGH.burst(320 + q * 320, 140, ['#ffd34d', '#ff6a8a', '#6ad0ff', '#8af06a'], 18); } }
    S.actT += dt; if (S.ban) S.ban.t += dt; return k;
  },
  mult(S) { return S.act === 2 ? 2 : 1; },
  // the stadium: a dark rim, a crowd along the top that cheers harder in later acts, spotlights
  stadium(g, m, S, floor) {
    g.fillStyle = '#120a26'; g.fillRect(0, 40, 1280, 680);
    if (floor) floor();
    // crowd stands
    const hype = 1 + (S.act || 0) * 0.6, t = m.t;
    g.fillStyle = MGH.grad(g, 40, 100, ['#2a1650', '#1a0e36']); g.fillRect(0, 40, 1280, 60);
    for (let k = 0; k < 64; k++) { const x = 10 + k * 20, row = k % 2, y = 92 - row * 16 - Math.abs(Math.sin(t * (3 + MGH.hash(k) * 3) * hype + k)) * 5 * hype; const col = ['#ff6a8a', '#ffd34d', '#6ad0ff', '#8af06a', '#c88aff', '#ffa04a'][k % 6];
      g.fillStyle = Char.shade(col, -0.25); g.beginPath(); g.ellipse(x, y + 10, 8, 7, 0, 0, 7); g.fill(); g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill();
      if ((k * 7 + Math.floor(t * 2)) % 11 === 0) { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 4, y + 6); g.lineTo(x + 9, y - 8); g.stroke(); } }
    for (let k = 0; k < 6; k++) if (MGH.hash(k + Math.floor(t * 6)) > 0.8) MGH.glow(g, 40 + MGH.hash(k * 3 + Math.floor(t * 6)) * 1200, 70, 18, 'rgba(255,255,255,0.9)');
    g.fillStyle = '#ffd34d'; g.fillRect(0, 99, 1280, 3);
  },
  lights(g, m, S) { // additive spotlights sweeping over the floor
    g.save(); g.globalCompositeOperation = 'lighter';
    [[120, 1], [1160, -1]].forEach(([x, s], k) => { const a = Math.PI / 2 + s * (0.35 + Math.sin(m.t * 0.6 + k * 2) * 0.32), L = 760;
      const gr = g.createLinearGradient(x, 100, x + Math.cos(a) * L, 100 + Math.sin(a) * L); gr.addColorStop(0, 'rgba(255,240,200,0.16)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x, 100); g.lineTo(x + Math.cos(a - 0.12) * L, 100 + Math.sin(a - 0.12) * L); g.lineTo(x + Math.cos(a + 0.12) * L, 100 + Math.sin(a + 0.12) * L); g.closePath(); g.fill(); });
    g.restore();
  },
  // the act banner slides in, holds, slides out
  banner(g, m, S) {
    const B = S.ban; if (!B || B.t > 2.8 || !S.actList) return; const A = S.actList[B.k], k = B.t < 0.35 ? B.t / 0.35 : B.t > 2.4 ? 1 - (B.t - 2.4) / 0.4 : 1, e = 1 - Math.pow(1 - k, 3);
    g.save(); g.globalAlpha = Math.max(0, Math.min(1, k * 1.2)); g.translate((1 - e) * -700, 0);
    g.fillStyle = 'rgba(20,10,50,0.86)'; MGH.rr(g, 300, 300, 680, 120, 24); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 4; g.stroke();
    MGH.text(g, `ACT ${B.k + 1} / 3${B.k === 2 ? ' · POINTS ×2!' : ''}`, 640, 334, 20, B.k === 2 ? '#ff8a6a' : '#ffd34d', 'center', 'bold');
    MGH.text(g, A.n, 640, 374, 38, '#ffffff', 'center', 'bold'); MGH.text(g, A.tip, 640, 404, 17, '#d8ccff', 'center');
    g.restore();
  },
  // final seconds: a pulsing countdown
  countdown(g, m) { const left = FIN.DUR - m.t; if (left > 0 && left < 5.5) { const s = Math.ceil(left), f = left % 1; g.save(); g.globalAlpha = 0.35 + f * 0.5; MGH.text(g, String(s), 640, 420, 120 + (1 - f) * 40, '#ffffff', 'center', 'bold'); g.restore(); } },
  crown(g, x, y, t) { g.save(); g.translate(x, y + Math.sin(t * 4) * 2); MGH.glow(g, 0, 0, 22, 'rgba(255,220,90,0.6)'); g.fillStyle = '#ffd34d'; g.strokeStyle = '#a8790a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, 6); g.lineTo(-16, -8); g.lineTo(-7, -1); g.lineTo(0, -12); g.lineTo(7, -1); g.lineTo(16, -8); g.lineTo(14, 6); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff4a6a'; g.beginPath(); g.arc(0, 1, 2.5, 0, 7); g.fill(); g.restore(); },
  leader(S) { const top = Math.max(...S.pts); if (top <= 0) return -1; const w = S.pts.map((p, i) => (p === top ? i : -1)).filter(i => i >= 0); return w.length === 1 ? w[0] : -1; },
  // shared player drawing with the leader's crown
  body(g, m, S, i, b, extra, mood) { MGH.shadow(g, b.x, b.y + 28, 18); MGH.drawBody(g, b, m.players[i], extra, mood); if (FIN.leader(S) === i && !S.noLead) FIN.crown(g, b.x, b.y - 82, m.t); },
  to: (v, b, x, y) => P27.to(v, b, x, y),
  hud(S, i, extra = '') { return `🏆 ${S.pts[i]}${extra}`; },
  fmt: s => `${s} pts`,
  // the common rest of a finale definition
  def(spec) { MG.def(Object.assign({ type: 'Arena', dur: FIN.DUR, score: (m, S) => S.pts.slice(), fmt: FIN.fmt }, spec)); },
};

// ======================================================================== 1. CROWN CLASH
FIN.def({
  id: 'fin_crown', name: 'Crown Clash', controls: 'Move + A to dash',
  rows: [['stick', 'Run'], ['a', 'Dash shove (steals the crown)']],
  how: 'Three acts! ACT 1 Gem Rush: grab the gems. ACT 2 Star Catch: stars fall from the sky — stand on a landing shadow to catch them (gold = 3). ACT 3 The Big Crown: wear the crown to score fast — dash into whoever has it to steal it. Act 3 scores double!',
  wins: 'Most points after three acts.',
  ACTS: [{ n: '💎 Gem Rush', tip: 'Grab the gems — gold ones are worth 3' }, { n: '🌠 Star Catch', tip: 'Stand on a shadow to catch the falling star' }, { n: '👑 The Big Crown', tip: 'Wear the crown! Dash into the wearer to steal it' }],
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(260 + i * 250, 420, 22), { cd: 0, dash: 0, stun: 0 }));
    S.pts = [0, 0, 0, 0]; S.gems = []; for (let k = 0; k < 10; k++) this.gem(S);
    S.stars = []; S.sp = 0; S.tick = 0; S.crown = { who: -1, x: 640, y: 410, lock: 0 };
  },
  gem(S) { S.gems.push({ x: R.range(90, 1190), y: R.range(150, 680), gold: Math.random() < 0.15, t: R.range(0, 6) }); },
  update(m, S, dt) {
    const act = FIN.acts(m, S, dt, this.ACTS), mul = FIN.mult(S); S.noLead = act === 2;
    S.b.forEach((b, i) => {
      b.cd -= dt; b.dash -= dt; b.stun -= dt;
      const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2200, b.dash > 0 ? 640 : (S.crown.who === i ? 290 : 330), b.dash > 0 ? 2 : 6);
      if (b.stun <= 0 && m.pressed(i, 'a') && b.cd <= 0) { b.cd = 1.1; b.dash = 0.22; b.vx += b.face.x * 520; b.vy += b.face.y * 520; Sfx.whoosh(); }
      MGH.integrate(b, dt, 30, 110, 1250, 710);
    });
    // dash hits shove (and steal the crown)
    S.b.forEach((A, i) => { if (A.dash <= 0) return; S.b.forEach((B, j) => { if (i === j || B.stun > 0) return; const d = Math.hypot(B.x - A.x, B.y - A.y); if (d < 50) { const nx = (B.x - A.x) / (d || 1), ny = (B.y - A.y) / (d || 1); B.vx += nx * 520; B.vy += ny * 520; B.stun = 0.6; A.dash = 0; Sfx.punch(); MGH.shake(4); if (S.crown.who === j && S.crown.lock <= 0) { S.crown.who = i; S.crown.lock = 0.8; MGH.pop('👑 stolen!', A.x, A.y - 70, m.players[i].color, 24); } } }); });
    MGH.collide(S.b, 0.8);
    if (act === 0) {
      S.gems = S.gems.filter(gm => { gm.t += dt; for (let i = 0; i < 4; i++) { const b = S.b[i]; if (Math.hypot(gm.x - b.x, gm.y - b.y) < 34) { const v = gm.gold ? 3 : 1; S.pts[i] += v; Sfx.coin(); MGH.pop(`+${v}`, gm.x, gm.y - 20, m.players[i].color, 22); return false; } } return true; });
      while (S.gems.length < 10) this.gem(S);
    } else if (act === 1) {
      S.sp -= dt; if (S.sp <= 0) { S.sp = R.range(0.3, 0.55); S.stars.push({ x: R.range(110, 1170), y: R.range(170, 660), t: 0, T: R.range(1.2, 1.7), gold: Math.random() < 0.18 }); }
      S.stars = S.stars.filter(st => { st.t += dt; if (st.t < st.T) return true;
        let w = -1, wd = 48; S.b.forEach((b, i) => { const d = Math.hypot(b.x - st.x, b.y - st.y); if (d < wd) { wd = d; w = i; } });
        if (w >= 0) { const v = st.gold ? 3 : 1; S.pts[w] += v; Sfx.coin(); MGH.pop(`+${v}`, st.x, st.y - 40, m.players[w].color, 22); } else MGH.burst && MGH.burst(st.x, st.y, '#ffe680', 8);
        return false; });
    } else {
      const C = S.crown; C.lock -= dt;
      if (C.who < 0) { S.b.forEach((b, i) => { if (C.who < 0 && Math.hypot(b.x - C.x, b.y - C.y) < 40) { C.who = i; C.lock = 0.8; Sfx.star && Sfx.star(); } }); }
      else { const b = S.b[C.who]; C.x = b.x; C.y = b.y; S.tick += dt; if (S.tick >= 0.5) { S.tick = 0; S.pts[C.who] += 1 * mul; MGH.pop(`+${mul}`, b.x + 26, b.y - 76, m.players[C.who].color, 18); } }
    }
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.stun > 0) return;
    if (S.act === 0) { let best = null, bs = -1e9; S.gems.forEach(gm => { const s = (gm.gold ? 260 : 100) - Math.hypot(gm.x - b.x, gm.y - b.y) - S.b.some((o, j) => j !== i && Math.hypot(o.x - gm.x, o.y - gm.y) < Math.hypot(b.x - gm.x, b.y - gm.y) * 0.6) * 120; if (s > bs) { bs = s; best = gm; } }); if (best) FIN.to(v, b, best.x, best.y); }
    else if (S.act === 1) { let best = null, bs = -1e9; S.stars.forEach(st => { const d = Math.hypot(st.x - b.x, st.y - b.y), left = st.T - st.t; if (d / 330 > left + 0.15) return; const s2 = (st.gold ? 3 : 1) * 100 - d * 0.35 - left * 30 + (i * 37 % 20); if (s2 > bs) { bs = s2; best = st; } }); if (best) FIN.to(v, b, best.x, best.y); }
    else { const C = S.crown; if (C.who === i) { const o = MGH.nearest(b, S.b); if (o) { const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1; let tx = b.x + dx / d * 200, ty = b.y + dy / d * 200; tx += (640 - tx) * 0.25; ty += (410 - ty) * 0.25; FIN.to(v, b, tx, ty); } }
      else { const tx = C.who < 0 ? C.x : S.b[C.who].x, ty = C.who < 0 ? C.y : S.b[C.who].y; FIN.to(v, b, tx, ty); const d = Math.hypot(tx - b.x, ty - b.y); if (C.who >= 0 && d < 140 && b.cd <= 0 && Math.random() < 0.15) { b.face = { x: (tx - b.x) / d, y: (ty - b.y) / d }; v.a = true; } } }
  },
  hud(m, S, i) { return FIN.hud(S, i, S.crown.who === i ? ' 👑' : ''); },
  draw(m, S, g) {
    FIN.stadium(g, m, S, () => {
      // a royal arena floor: purple carpet with gold rings
      g.fillStyle = MGH.grad(g, 100, 720, ['#4a1a6a', '#2a0e48']); g.fillRect(0, 102, 1280, 618);
      g.strokeStyle = 'rgba(255,211,77,0.18)'; g.lineWidth = 3; for (let r = 80; r < 700; r += 80) { g.beginPath(); g.ellipse(640, 410, r * 1.5, r, 0, 0, 7); g.stroke(); }
      for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? '#c8402e' : '#ffd34d'; g.beginPath(); g.moveTo(k * 92, 102); g.lineTo(k * 92 + 92, 102); g.lineTo(k * 92 + 46, 128); g.fill(); }
    });
    FIN.lights(g, m, S);
    if (S.act === 0) S.gems.forEach(gm => MGH.gem(g, gm.x, gm.y, gm.gold ? 15 : 11, gm.gold ? '#ffd34d' : ['#5fd8ff', '#ff6ab8', '#7cf06a'][Math.floor(gm.t) % 3 === 0 ? 0 : 1], gm.t));
    if (S.act === 1) S.stars.forEach(st => { const k = st.t / st.T, r = 18 + k * 28; g.fillStyle = `rgba(0,0,0,${0.15 + k * 0.3})`; g.beginPath(); g.ellipse(st.x, st.y, r * 1.3, r * 0.5, 0, 0, 7); g.fill(); g.strokeStyle = st.gold ? '#ffd34d' : 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.ellipse(st.x, st.y, 60, 23, 0, 0, 7); g.stroke(); g.setLineDash([]);
      const sy = st.y - (1 - k) * 520; MGH.glow(g, st.x, sy, st.gold ? 46 : 32, st.gold ? 'rgba(255,220,90,0.7)' : 'rgba(170,220,255,0.6)'); MGH.star(g, st.x, sy, st.gold ? 18 : 13, st.gold ? '#ffd34d' : '#e8f4ff'); });
    const ents = S.b.map((b, i) => ({ y: b.y, f: () => { if (b.dash > 0) MGH.glow(g, b.x, b.y, 44, m.players[i].color); FIN.body(g, m, S, i, b); if (S.crown.who === i) { MGH.glow(g, b.x, b.y - 84, 30, 'rgba(255,220,90,0.7)'); FIN.crown(g, b.x, b.y - 86, m.t); } } }));
    if (S.act === 2 && S.crown.who < 0) ents.push({ y: S.crown.y, f: () => { MGH.glow(g, S.crown.x, S.crown.y, 60, 'rgba(255,220,90,0.7)'); g.save(); g.translate(S.crown.x, S.crown.y); g.scale(1.8, 1.8); FIN.crown(g, 0, 0, m.t); g.restore(); } });
    P27.sortDraw(ents);
    FIN.banner(g, m, S); FIN.countdown(g, m);
  },
});


// ======================================================================== 4. BUMPER DERBY
FIN.def({
  id: 'fin_derby', name: 'Bumper Derby', controls: 'Steer + A to boost',
  rows: [['stick', 'Steer your bumper car'], ['a', 'Turbo boost']],
  how: 'Bumper cars! Steer with the stick — your car turns and drives where you point. Ram rivals hard to score bump points (the faster the hit, the more), and grab coins. ACT 2: oil slicks spin you out. ACT 3: the arena shrinks to a ring over the lava — get knocked off and you lose 3!',
  wins: 'Most points after three acts.',
  ACTS: [{ n: '🚗 Warm-up Bumps', tip: 'Ram rivals and grab coins' }, { n: '🛢️ Oil Spill', tip: 'Oil slicks spin you out' }, { n: '🌋 Ring of Fire', tip: 'The floor shrinks — don\'t get knocked off!' }],
  CX: 640, CY: 410,
  init(m, S) {
    S.c = m.players.map((p, i) => ({ x: this.CX + Math.cos(i * 1.57 + 0.78) * 260, y: this.CY + Math.sin(i * 1.57 + 0.78) * 170, a: i * 1.57 + 0.78 + Math.PI, vx: 0, vy: 0, cd: 0, boost: 0, spin: 0, fall: 0, hitCd: 0, r: 30 }));
    S.pts = [0, 0, 0, 0]; S.coins = []; for (let k = 0; k < 6; k++) this.coin(S); S.oil = []; S.ring = 1;
  },
  coin(S) { const a = R.range(0, 7), r = R.range(0, 260 * (S.ring || 1)); S.coins.push({ x: this.CX + Math.cos(a) * r * 1.6, y: this.CY + Math.sin(a) * r, t: 0 }); },
  rx() { return 560; }, ry() { return 285; },
  inside(S, x, y) { const k = S.act === 2 ? S.ring : 1; return Math.pow((x - this.CX) / (560 * k), 2) + Math.pow((y - this.CY) / (285 * k), 2) < 1; },
  update(m, S, dt) {
    const act = FIN.acts(m, S, dt, this.ACTS), mul = FIN.mult(S);
    if (act === 1 && S.oil.length < 5 && Math.random() < dt * 0.8) S.oil.push({ x: this.CX + R.range(-420, 420), y: this.CY + R.range(-200, 200), r: R.range(40, 60), t: 0 });
    if (act === 2) { S.oil = []; S.ring = Math.max(0.55, 1 - S.actT / 22 * 0.45); }
    S.c.forEach((c, i) => {
      c.cd -= dt; c.boost -= dt; c.spin -= dt; c.hitCd -= dt;
      if (c.fall > 0) { c.fall += dt; if (c.fall > 1.4) { c.fall = 0; c.x = this.CX + R.range(-60, 60); c.y = this.CY + R.range(-40, 40); c.vx = c.vy = 0; } return; }
      const ax = m.axis(i), l = Math.hypot(ax.x, ax.y);
      if (c.spin > 0) c.a += 12 * dt;
      else if (l > 0.2) { const ta = Math.atan2(ax.y, ax.x); let d = ta - c.a; d = Math.atan2(Math.sin(d), Math.cos(d)); c.a += clamp(d, -5 * dt, 5 * dt); const thr = Math.min(1, l) * (Math.abs(d) < 1.6 ? 1 : 0.3); c.vx += Math.cos(c.a) * 900 * thr * dt; c.vy += Math.sin(c.a) * 900 * thr * dt; }
      if (m.pressed(i, 'a') && c.cd <= 0 && c.spin <= 0) { c.cd = 2; c.boost = 0.5; c.vx += Math.cos(c.a) * 520; c.vy += Math.sin(c.a) * 520; Sfx.whoosh(); }
      // grip: sideways sliding fades fast, forward speed slowly (less grip on oil)
      const fx = Math.cos(c.a), fy = Math.sin(c.a), fwd = c.vx * fx + c.vy * fy, side = -c.vx * fy + c.vy * fx, grip = c.spin > 0 ? 0.6 : 5;
      const nf = fwd * (1 - 0.9 * dt), ns = side * (1 - Math.min(1, grip * dt)); c.vx = fx * nf - fy * ns; c.vy = fy * nf + fx * ns;
      const sp = Math.hypot(c.vx, c.vy), mx = c.boost > 0 ? 720 : 380; if (sp > mx) { c.vx *= mx / sp; c.vy *= mx / sp; }
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (act < 2) { // bouncy walls
        const ex = (c.x - this.CX) / (560 - c.r), ey = (c.y - this.CY) / (285 - c.r), e = Math.hypot(ex, ey); if (e > 1) { const nx = ex / e, ny = ey / e * (560 / 285), nl = Math.hypot(nx, ny), ux = nx / nl, uy = ny / nl; c.x = this.CX + ex / e * (560 - c.r); c.y = this.CY + ey / e * (285 - c.r); const vn = c.vx * ux + c.vy * uy; if (vn > 0) { c.vx -= 1.7 * vn * ux; c.vy -= 1.7 * vn * uy; } } }
      else if (!this.inside(S, c.x, c.y)) { c.fall = 0.001; const l3 = Math.min(3, S.pts[i]); S.pts[i] -= l3; MGH.pop(l3 ? `−${l3}` : 'whoa!', c.x, c.y - 50, '#ff9a6a', 26); Sfx.whoosh(false); MGH.shake(5); if (c.lastHit !== undefined && c.lastHit !== i && m.t - c.lastHitT < 2) { S.pts[c.lastHit] += 2; MGH.pop('+2 knock-off!', S.c[c.lastHit].x, S.c[c.lastHit].y - 60, m.players[c.lastHit].color, 20); } }
      S.oil.forEach(o => { if (c.spin <= 0 && Math.hypot(c.x - o.x, c.y - o.y) < o.r && Math.hypot(c.vx, c.vy) > 120) { c.spin = 0.9; Sfx.tone(500, 0.3, 'sine', 0.04, 200); } });
      S.coins = S.coins.filter(co => { if (Math.hypot(co.x - c.x, co.y - c.y) < 40) { S.pts[i] += mul; Sfx.coin(); MGH.pop(`+${mul}`, co.x, co.y - 20, m.players[i].color, 20); return false; } return true; });
    });
    // car-on-car bumps: the faster car scores
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const A = S.c[a], B = S.c[b]; if (A.fall || B.fall) continue; const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1; if (d < A.r + B.r) { const nx = dx / d, ny = dy / d, o = (A.r + B.r - d) / 2; A.x -= nx * o; A.y -= ny * o; B.x += nx * o; B.y += ny * o;
      const va = A.vx * nx + A.vy * ny, vb = B.vx * nx + B.vy * ny, rel = va - vb; if (rel > 0) { const j = rel * 1.05; A.vx -= nx * j; A.vy -= ny * j; B.vx += nx * j; B.vy += ny * j; Sfx.punch(); MGH.burst((A.x + B.x) / 2, (A.y + B.y) / 2, ['#fff', '#ffd34d'], 8);
        if (rel > 260) { const hitter = va > -vb ? a : b, vic = hitter === a ? b : a, H = S.c[hitter]; if (H.hitCd <= 0) { H.hitCd = 0.6; const v = (rel > 520 ? 2 : 1) * mul; S.pts[hitter] += v; MGH.pop(`💥 +${v}`, H.x, H.y - 50, m.players[hitter].color, 22); MGH.shake(rel > 520 ? 6 : 3); } S.c[vic].lastHit = hitter; S.c[vic].lastHitT = m.t; } } } }
    while (S.coins.length < 5) this.coin(S);
    if (act === 2) S.coins = S.coins.filter(co => this.inside(S, co.x, co.y));
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], c = S.c[i]; v.a = false; v.ax = v.ay = 0; if (c.fall) return;
    let tx = this.CX, ty = this.CY;
    const lead = FIN.leader(S), tgts = S.c.map((o, j) => ({ o, j })).filter(q => q.j !== i && !q.o.fall);
    let best = null, bs = -1e9; tgts.forEach(({ o, j }) => { const s = -Math.hypot(o.x - c.x, o.y - c.y) + (j === lead ? 150 : 0) + (S.act === 2 ? -Math.hypot(o.x - this.CX, (o.y - this.CY) * 2) * -0.4 : 0); if (s > bs) { bs = s; best = o; } });
    const co = S.coins.reduce((a, q) => (!a || Math.hypot(q.x - c.x, q.y - c.y) < Math.hypot(a.x - c.x, a.y - c.y) ? q : a), null);
    if (co && (Math.hypot(co.x - c.x, co.y - c.y) < 200 || !best)) { tx = co.x; ty = co.y; } else if (best) { tx = best.x + best.vx * 0.25; ty = best.y + best.vy * 0.25; }
    if (S.act === 2) { const k = S.ring, e = Math.hypot((c.x - this.CX) / (560 * k), (c.y - this.CY) / (285 * k)); if (e > 0.72) { tx = this.CX; ty = this.CY; } }
    S.oil.forEach(o => { if (Math.hypot(o.x - c.x, o.y - c.y) < o.r + 70) { tx = c.x + (c.x - o.x); ty = c.y + (c.y - o.y); } });
    const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1; v.ax = dx / d; v.ay = dy / d;
    if (best && c.cd <= 0 && Math.hypot(best.x - c.x, best.y - c.y) < 220 && Math.abs(Math.atan2(Math.sin(Math.atan2(best.y - c.y, best.x - c.x) - c.a), Math.cos(Math.atan2(best.y - c.y, best.x - c.x) - c.a))) < 0.3 && Math.random() < 0.1) v.a = true;
  },
  hud(m, S, i) { return FIN.hud(S, i, S.c[i].cd > 0 ? '' : ' · ⚡'); },
  draw(m, S, g) {
    const k = S.act === 2 ? S.ring : 1;
    FIN.stadium(g, m, S, () => {
      g.fillStyle = MGH.grad(g, 100, 720, ['#3a1a10', '#5a1a08']); g.fillRect(0, 102, 1280, 618);
      if (S.act === 2) { for (let q = 0; q < 30; q++) { const x = MGH.hash(q) * 1280, y = 110 + MGH.hash(q + 3) * 600, r = 20 + MGH.hash(q + 5) * 40; MGH.glow(g, x, y, r * 2, `rgba(255,${120 + Math.sin(m.t * 3 + q) * 40},40,0.4)`); } }
      // the arena floor: checkered rink, chevron edge
      g.save(); g.beginPath(); g.ellipse(this.CX, this.CY, 560 * k, 285 * k, 0, 0, 7); g.clip();
      g.fillStyle = '#d8dcea'; g.fillRect(0, 100, 1280, 620); for (let x = 0; x < 1280; x += 60) for (let y = 100; y < 720; y += 60) if (((x + y) / 60) % 2) { g.fillStyle = '#c4c8da'; g.fillRect(x, y, 60, 60); }
      g.restore();
      g.lineWidth = 16; for (let q = 0; q < 48; q++) { g.strokeStyle = q % 2 ? '#e8302a' : '#ffffff'; g.beginPath(); g.ellipse(this.CX, this.CY, 560 * k, 285 * k, 0, q / 48 * 6.283, (q + 1) / 48 * 6.283); g.stroke(); }
    });
    S.oil.forEach(o => { g.fillStyle = 'rgba(20,10,30,0.85)'; g.beginPath(); g.ellipse(o.x, o.y, o.r, o.r * 0.7, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(160,120,255,0.3)'; g.beginPath(); g.ellipse(o.x - o.r * 0.3, o.y - o.r * 0.2, o.r * 0.3, o.r * 0.15, 0, 0, 7); g.fill(); });
    S.coins.forEach(co => MGH.coin(g, co.x, co.y, 11, m.t + co.x));
    const ents = S.c.map((c, i) => ({ y: c.y, f: () => this.car(g, m, S, c, i) }));
    P27.sortDraw(ents);
    FIN.lights(g, m, S); FIN.banner(g, m, S); FIN.countdown(g, m);
  },
  car(g, m, S, c, i) {
    const p = m.players[i]; let s = 1; if (c.fall > 0) { s = Math.max(0, 1 - c.fall / 1.1); if (s <= 0) return; }
    g.save(); g.translate(c.x, c.y + (c.fall > 0 ? c.fall * 60 : 0)); g.scale(s, s);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(4, 10, 40, 24, 0, 0, 7); g.fill();
    if (c.boost > 0) { for (let q = 0; q < 4; q++) MGH.glow(g, -Math.cos(c.a) * (40 + q * 14), -Math.sin(c.a) * (24 + q * 8), 18 - q * 3, 'rgba(255,170,60,0.7)'); }
    g.save(); g.scale(1, 0.62); g.rotate(c.a);
    g.fillStyle = '#222'; g.beginPath(); MGH.rr(g, -42, -32, 84, 64, 26); g.fill();
    g.fillStyle = p.color; g.beginPath(); MGH.rr(g, -38, -28, 76, 56, 22); g.fill(); g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); MGH.rr(g, -30, -24, 40, 14, 7); g.fill();
    g.fillStyle = '#ffe680'; g.beginPath(); g.arc(34, -14, 5, 0, 7); g.arc(34, 14, 5, 0, 7); g.fill();
    g.restore();
    // the pole and spark
    g.strokeStyle = '#888'; g.lineWidth = 3; g.beginPath(); g.moveTo(-Math.cos(c.a) * 18, -Math.sin(c.a) * 10 - 10); g.lineTo(-Math.cos(c.a) * 18, -Math.sin(c.a) * 10 - 90); g.stroke(); if (Math.random() < 0.3) MGH.glow(g, -Math.cos(c.a) * 18, -Math.sin(c.a) * 10 - 92, 10, 'rgba(160,220,255,0.9)');
    Char.draw(g, 0, -26, 24, p.el.id, p.color, { mood: c.spin > 0 ? 'dizzy' : c.boost > 0 ? 'determined' : 'happy', look: { x: Math.cos(c.a), y: 0 }, noFeet: true, seed: i * 1.7, t: m.t });
    if (FIN.leader(S) === i) FIN.crown(g, 0, -76, m.t);
    g.restore();
  },
});

