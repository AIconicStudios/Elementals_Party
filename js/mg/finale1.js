'use strict';
// SHOWDOWN GAMES: ten arena minigames that each run in three escalating acts (the last act scores
// double), inside a stadium with a cheering crowd, sweeping spotlights and act banners.
// Crown Clash, Dragon's Hoard, Storm Island, Bumper Derby and Starfall are here; the rest are in finale2.js.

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
  how: 'Three acts! ACT 1 Gem Rush: grab the gems. ACT 2 King of the Hill: stand in the glowing ring ALONE to score every second. ACT 3 The Big Crown: wear the crown to score fast — dash into whoever has it to steal it. Act 3 scores double!',
  wins: 'Most points after three acts.',
  ACTS: [{ n: '💎 Gem Rush', tip: 'Grab the gems — gold ones are worth 3' }, { n: '⭕ King of the Hill', tip: 'Stand in the ring alone to score' }, { n: '👑 The Big Crown', tip: 'Wear the crown! Dash into the wearer to steal it' }],
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(260 + i * 250, 420, 22), { cd: 0, dash: 0, stun: 0 }));
    S.pts = [0, 0, 0, 0]; S.gems = []; for (let k = 0; k < 10; k++) this.gem(S);
    S.ring = { x: 640, y: 410, r: 130, tx: 640, ty: 410 }; S.tick = 0; S.crown = { who: -1, x: 640, y: 410, lock: 0 };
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
      const Rg = S.ring; Rg.r = Math.max(70, 140 - S.actT * 2.2);
      if (Math.hypot(Rg.tx - Rg.x, Rg.ty - Rg.y) < 8) { Rg.tx = R.range(220, 1060); Rg.ty = R.range(220, 600); }
      const dx = Rg.tx - Rg.x, dy = Rg.ty - Rg.y, d = Math.hypot(dx, dy) || 1; Rg.x += dx / d * 55 * dt; Rg.y += dy / d * 55 * dt;
      S.tick += dt; if (S.tick >= 1) { S.tick = 0; const inn = [0, 1, 2, 3].filter(i => Math.hypot(S.b[i].x - Rg.x, S.b[i].y - Rg.y) < Rg.r); if (inn.length === 1) { S.pts[inn[0]] += 1; Sfx.coin(); MGH.pop('+1', S.b[inn[0]].x, S.b[inn[0]].y - 60, m.players[inn[0]].color, 22); } }
    } else {
      const C = S.crown; C.lock -= dt;
      if (C.who < 0) { S.b.forEach((b, i) => { if (C.who < 0 && Math.hypot(b.x - C.x, b.y - C.y) < 40) { C.who = i; C.lock = 0.8; Sfx.star && Sfx.star(); } }); }
      else { const b = S.b[C.who]; C.x = b.x; C.y = b.y; S.tick += dt; if (S.tick >= 0.5) { S.tick = 0; S.pts[C.who] += 1 * mul; MGH.pop(`+${mul}`, b.x + 26, b.y - 76, m.players[C.who].color, 18); } }
    }
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.stun > 0) return;
    if (S.act === 0) { let best = null, bs = -1e9; S.gems.forEach(gm => { const s = (gm.gold ? 260 : 100) - Math.hypot(gm.x - b.x, gm.y - b.y) - S.b.some((o, j) => j !== i && Math.hypot(o.x - gm.x, o.y - gm.y) < Math.hypot(b.x - gm.x, b.y - gm.y) * 0.6) * 120; if (s > bs) { bs = s; best = gm; } }); if (best) FIN.to(v, b, best.x, best.y); }
    else if (S.act === 1) { const Rg = S.ring; FIN.to(v, b, Rg.x + Math.cos(i * 1.6) * Rg.r * 0.4, Rg.y + Math.sin(i * 1.6) * Rg.r * 0.4); const o = MGH.nearest(b, S.b); if (o && b.cd <= 0 && Math.hypot(o.x - b.x, o.y - b.y) < 110 && Math.random() < 0.05) { b.face = { x: (o.x - b.x) / Math.hypot(o.x - b.x, o.y - b.y), y: (o.y - b.y) / Math.hypot(o.x - b.x, o.y - b.y) }; v.a = true; } }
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
    if (S.act === 1) { const Rg = S.ring, pul = Math.sin(m.t * 6) * 4; g.fillStyle = 'rgba(255,211,77,0.16)'; g.beginPath(); g.arc(Rg.x, Rg.y, Rg.r, 0, 7); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 6 + pul * 0.5; g.setLineDash([18, 12]); g.lineDashOffset = -m.t * 60; g.beginPath(); g.arc(Rg.x, Rg.y, Rg.r, 0, 7); g.stroke(); g.setLineDash([]); MGH.text(g, '⭕', Rg.x, Rg.y + 10, 26, '#fff', 'center'); }
    const ents = S.b.map((b, i) => ({ y: b.y, f: () => { if (b.dash > 0) MGH.glow(g, b.x, b.y, 44, m.players[i].color); FIN.body(g, m, S, i, b); if (S.crown.who === i) { MGH.glow(g, b.x, b.y - 84, 30, 'rgba(255,220,90,0.7)'); FIN.crown(g, b.x, b.y - 86, m.t); } } }));
    if (S.act === 2 && S.crown.who < 0) ents.push({ y: S.crown.y, f: () => { MGH.glow(g, S.crown.x, S.crown.y, 60, 'rgba(255,220,90,0.7)'); g.save(); g.translate(S.crown.x, S.crown.y); g.scale(1.8, 1.8); FIN.crown(g, 0, 0, m.t); g.restore(); } });
    P27.sortDraw(ents);
    FIN.banner(g, m, S); FIN.countdown(g, m);
  },
});

// ======================================================================== 2. DRAGON'S HOARD
FIN.def({
  id: 'fin_dragon', name: "Dragon's Hoard", controls: 'Move + A to dash',
  rows: [['stick', 'Sneak, grab coins (carry 3), bank them at your nest'], ['a', 'Dash']],
  how: 'A dragon sleeps on a mountain of gold! Grab coins (carry up to 3) and bank them at YOUR corner nest. ACT 1: when its eye opens, FREEZE — anyone moving drops their coins. ACT 2: it sweeps fire breath round the cave — dodge the flames. ACT 3: it takes to the air and hunts the leader with fireballs — banked coins count double!',
  wins: 'Most coins banked.',
  ACTS: [{ n: '😴 Tiptoe', tip: 'Eye opening? FREEZE or drop your coins' }, { n: '🔥 Fire Breath', tip: 'Dodge the sweeping flames' }, { n: '🐉 Take-off!', tip: 'Fireballs rain on the leader — banking counts ×2' }],
  NEST: [[90, 170], [1190, 170], [90, 660], [1190, 660]], DX: 640, DY: 400,
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(this.NEST[i][0] + (i % 2 ? -60 : 60), this.NEST[i][1], 22), { cd: 0, dash: 0, stun: 0, bag: 0 }));
    S.pts = [0, 0, 0, 0]; S.coins = []; for (let k = 0; k < 14; k++) this.coin(S);
    S.eye = { st: 'shut', t: R.range(3, 5) }; S.breath = { a: 0, on: 0, t: 4, dir: 1 }; S.fly = { x: this.DX, y: this.DY - 40, tgt: -1 }; S.balls = []; S.ballT = 2;
  },
  coin(S) { const a = R.range(0, 7), r = R.range(110, 300); S.coins.push({ x: this.DX + Math.cos(a) * r * 1.5, y: clamp(this.DY + Math.sin(a) * r, 140, 690), t: R.range(0, 6) }); },
  drop(m, S, i, why) { const b = S.b[i]; if (!b.bag) return; for (let k = 0; k < b.bag; k++) { const a = R.range(0, 7); S.coins.push({ x: clamp(b.x + Math.cos(a) * 50, 60, 1220), y: clamp(b.y + Math.sin(a) * 40, 130, 690), t: 0 }); } MGH.pop(why, b.x, b.y - 70, '#ff9a6a', 22); b.bag = 0; Sfx.bad && Sfx.bad(); },
  update(m, S, dt) {
    const act = FIN.acts(m, S, dt, this.ACTS), mul = FIN.mult(S);
    // the dragon's eye (all acts, but mostly act 1)
    const E = S.eye; E.t -= dt;
    if (E.st === 'shut' && E.t <= 0) { E.st = 'warn'; E.t = 1.0; Sfx.tone(220, 0.4, 'sawtooth', 0.04, 160); }
    else if (E.st === 'warn' && E.t <= 0) { E.st = 'open'; E.t = act === 0 ? 1.8 : 1.2; }
    else if (E.st === 'open') { S.b.forEach((b, i) => { if (b.bag && Math.hypot(b.vx, b.vy) > 70 && Math.hypot(b.x - this.NEST[i][0], b.y - this.NEST[i][1]) > 90) this.drop(m, S, i, 'spotted!'); }); if (E.t <= 0) { E.st = 'shut'; E.t = act === 0 ? R.range(3, 5.5) : R.range(6, 9); } }
    // fire breath (act 2)
    const B = S.breath; if (act === 1) { B.t -= dt; if (B.on <= 0 && B.t <= 0) { B.on = 3.2; B.a = R.range(0, 7); B.dir = R.pick([-1, 1]); Sfx.whoosh(); } if (B.on > 0) { B.on -= dt; B.a += B.dir * 1.15 * dt; if (B.on <= 0) B.t = R.range(1.2, 2.4);
      S.b.forEach((b, i) => { const dx = b.x - this.DX, dy = (b.y - this.DY) * 1.5, d = Math.hypot(dx, dy), da = Math.atan2(dy, dx) - B.a, w = Math.atan2(Math.sin(da), Math.cos(da)); if (b.stun <= 0 && d > 80 && d < 620 && Math.abs(w) < 0.16) { b.stun = 1; this.drop(m, S, i, '🔥 singed!'); MGH.burst(b.x, b.y, ['#ffd34d', '#ff6a2a'], 12); } }); } }
    // flying hunt (act 3)
    if (act === 2) { const lead = FIN.leader(S), tg = lead >= 0 ? S.b[lead] : S.b[Math.floor(m.t / 5) % 4]; S.fly.x += (tg.x - S.fly.x) * 0.9 * dt; S.fly.y += (tg.y - 120 - S.fly.y) * 0.9 * dt;
      S.ballT -= dt; if (S.ballT <= 0) { S.ballT = 1.1; S.balls.push({ x: tg.x + R.range(-60, 60), y: tg.y + R.range(-40, 40), t: 0 }); } }
    S.balls = S.balls.filter(f => { f.t += dt; if (f.t >= 1.2) { MGH.burst(f.x, f.y, ['#ffd34d', '#ff6a2a', '#ff3a1a'], 16); Sfx.thud(); MGH.shake(3); S.b.forEach((b, i) => { if (Math.hypot(b.x - f.x, b.y - f.y) < 60 && b.stun <= 0) { b.stun = 1; this.drop(m, S, i, 'boom!'); } }); return false; } return true; });
    S.b.forEach((b, i) => {
      b.cd -= dt; b.dash -= dt; b.stun -= dt;
      const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2300, b.dash > 0 ? 600 : 310 - b.bag * 25, b.dash > 0 ? 2 : 7);
      if (b.stun <= 0 && m.pressed(i, 'a') && b.cd <= 0) { b.cd = 1.4; b.dash = 0.2; b.vx += b.face.x * 480; b.vy += b.face.y * 480; Sfx.whoosh(); }
      MGH.integrate(b, dt, 30, 110, 1250, 710);
      // the hoard mound blocks the middle
      const dx = b.x - this.DX, dy = (b.y - this.DY) * 1.4, d = Math.hypot(dx, dy); if (d < 92) { b.x = this.DX + dx / (d || 1) * 92; b.y = this.DY + dy / (d || 1) * 92 / 1.4; }
      if (b.bag < 3) S.coins = S.coins.filter(c => { if (b.bag < 3 && Math.hypot(c.x - b.x, c.y - b.y) < 32) { b.bag++; Sfx.coin(); return false; } return true; });
      const N = this.NEST[i]; if (b.bag && Math.hypot(b.x - N[0], b.y - N[1]) < 70) { const v = b.bag * mul; S.pts[i] += v; MGH.pop(`+${v}`, N[0], N[1] - 60, m.players[i].color, 26); MGH.burst(N[0], N[1], ['#ffd34d', '#fff'], 14); b.bag = 0; Sfx.coin(); }
    });
    MGH.collide(S.b, 0.7);
    S.coins.forEach(c => { c.t += dt; }); while (S.coins.length < 12) this.coin(S);
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.stun > 0) return;
    const E = S.eye, N = this.NEST[i]; if ((E.st === 'open' || (E.st === 'warn' && E.t < 0.4)) && b.bag && Math.hypot(b.x - N[0], b.y - N[1]) > 90) return; // freeze
    let tx, ty; if (b.bag >= 3 || (b.bag && (S.act === 2 || m.t > FIN.DUR - 6))) { tx = N[0]; ty = N[1]; }
    else { let best = null, bs = -1e9; S.coins.forEach(c => { const s = -Math.hypot(c.x - b.x, c.y - b.y) - Math.hypot(c.x - N[0], c.y - N[1]) * 0.3; if (s > bs) { bs = s; best = c; } }); if (best) { tx = best.x; ty = best.y; } else { tx = N[0]; ty = N[1]; } }
    FIN.to(v, b, tx, ty);
    // dodge breath and fireballs
    const B = S.breath; if (B.on > 0) { const dx = b.x - this.DX, dy = (b.y - this.DY) * 1.5, ang = Math.atan2(dy, dx), w = Math.atan2(Math.sin(ang - B.a), Math.cos(ang - B.a)); if (Math.abs(w) < 0.6 && w * B.dir < 0) { v.ax = -Math.sin(ang) * B.dir; v.ay = Math.cos(ang) * B.dir; } }
    S.balls.forEach(f => { const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy); if (d < 90 && f.t > 0.4) { v.ax = dx / (d || 1); v.ay = dy / (d || 1); if (b.cd <= 0 && d < 60) { b.face = { x: v.ax, y: v.ay }; v.a = true; } } });
  },
  hud(m, S, i) { return FIN.hud(S, i, S.b[i].bag ? ` · 🪙${S.b[i].bag}` : ''); },
  draw(m, S, g) {
    const E = S.eye, act = S.act || 0;
    FIN.stadium(g, m, S, () => {
      // a cave lit by the gold
      g.fillStyle = MGH.grad(g, 100, 720, ['#3a2418', '#2a1810', '#1a0e08']); g.fillRect(0, 102, 1280, 618);
      for (let k = 0; k < 26; k++) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(MGH.hash(k) * 1280, 130 + MGH.hash(k + 9) * 580, 30 + MGH.hash(k + 3) * 50, 12 + MGH.hash(k + 4) * 14, 0, 0, 7); g.fill(); }
      MGH.glow(g, this.DX, this.DY, 420, 'rgba(255,190,70,0.28)');
      this.NEST.forEach(([x, y], i) => { g.fillStyle = '#6a4a22'; g.beginPath(); g.ellipse(x, y + 8, 70, 30, 0, 0, 7); g.fill(); g.strokeStyle = '#a87a3a'; g.lineWidth = 6; for (let q = 0; q < 6; q++) { g.beginPath(); g.ellipse(x, y + 4, 62 - q * 2, 24, q * 0.3, 0.2, 2.6); g.stroke(); } g.fillStyle = m.players[i].color; g.beginPath(); g.ellipse(x, y, 46, 18, 0, 0, 7); g.fill(); MGH.text(g, '🪺', x, y + 8, 26, '#fff', 'center'); MGH.text(g, String(S.pts[i]), x, y - 30, 22, '#ffe680', 'center', 'bold'); });
    });
    FIN.lights(g, m, S);
    // fire breath cone
    if (S.breath.on > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.translate(this.DX, this.DY); g.scale(1, 1 / 1.5); for (let q = 0; q < 3; q++) { const w = 0.16 + q * 0.04, gr = g.createRadialGradient(0, 0, 60, 0, 0, 620); gr.addColorStop(0, `rgba(255,${200 - q * 60},80,0.55)`); gr.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 620, S.breath.a - w + Math.sin(m.t * 30 + q) * 0.02, S.breath.a + w); g.closePath(); g.fill(); } g.restore(); }
    const ents = [];
    S.coins.forEach(c => ents.push({ y: c.y, f: () => MGH.coin(g, c.x, c.y, 10, c.t) }));
    // the hoard and the dragon (on the ground in acts 1-2)
    ents.push({ y: this.DY + 30, f: () => {
      for (let k = 0; k < 40; k++) { const a = k * 2.4, r = (k % 7) * 12; MGH.coin(g, this.DX + Math.cos(a) * r * 1.4, this.DY + 30 + Math.sin(a) * r * 0.5 - (6 - k % 7) * 5, 9, m.t + k); }
      if (act < 2) this.dragon(g, this.DX, this.DY - 10, 1, m.t, E.st, S.breath);
    } });
    S.b.forEach((b, i) => ents.push({ y: b.y, f: () => { if (b.dash > 0) MGH.glow(g, b.x, b.y, 40, m.players[i].color); FIN.body(g, m, S, i, b, '', b.stun > 0 ? 'dizzy' : (E.st === 'open' && b.bag) ? 'scared' : null); for (let k = 0; k < b.bag; k++) MGH.coin(g, b.x - 12 + k * 12, b.y - 70 - k * 3, 8, m.t); } }));
    P27.sortDraw(ents);
    S.balls.forEach(f => { const k = f.t / 1.2; g.strokeStyle = `rgba(255,80,40,${0.4 + k * 0.5})`; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, 60 * (1.2 - k * 0.4), 0, 7); g.stroke(); MGH.fireball(g, f.x + (1 - k) * 80, f.y - (1 - k) * 420, 14 + k * 6, m.t, -0.2, 1); });
    if (act === 2) { MGH.shadow(g, S.fly.x, S.fly.y + 160, 110, 0.25); this.dragon(g, S.fly.x, S.fly.y, 0.9, m.t, 'open', null, true); }
    if (E.st === 'warn') MGH.label(g, '👁️ The eye is opening…', 640, 140, 22, '#ffe680');
    if (E.st === 'open') MGH.label(g, '👁️ FREEZE!', 640, 140, 26, '#ff8a6a');
    FIN.banner(g, m, S); FIN.countdown(g, m);
  },
  dragon(g, x, y, s, t, eye, B, flying) {
    g.save(); g.translate(x, y); g.scale(s, s);
    const body = '#3aa86a', dark = '#1e6a3e', belly = '#e8d890', fl = flying ? Math.sin(t * 8) : 0;
    // wings
    [-1, 1].forEach(d => { g.fillStyle = 'rgba(30,90,60,0.92)'; g.beginPath(); g.moveTo(d * 30, -20); g.quadraticCurveTo(d * (120 + fl * 20), -120 - fl * 40, d * (190 + fl * 30), -40 - fl * 50); g.quadraticCurveTo(d * 140, -40, d * 150, 0); g.quadraticCurveTo(d * 100, -10, d * 90, 20); g.quadraticCurveTo(d * 60, 0, d * 30, 10); g.closePath(); g.fill(); g.strokeStyle = dark; g.lineWidth = 3; g.stroke(); });
    // tail
    g.strokeStyle = body; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(-30, 40); g.quadraticCurveTo(-110, 70 + Math.sin(t * 2) * 10, -150, 30); g.stroke(); g.fillStyle = dark; g.beginPath(); g.moveTo(-160, 20); g.lineTo(-140, 40); g.lineTo(-170, 46); g.fill();
    // body
    g.fillStyle = body; g.beginPath(); g.ellipse(0, 30, 80, 55, 0, 0, 7); g.fill(); g.fillStyle = belly; g.beginPath(); g.ellipse(10, 46, 50, 32, 0, 0, 7); g.fill();
    for (let k = 0; k < 5; k++) { g.fillStyle = '#e8a030'; g.beginPath(); g.moveTo(-50 + k * 22, -12); g.lineTo(-40 + k * 22, -34); g.lineTo(-30 + k * 22, -12); g.fill(); }
    // head
    const hx = 70, hy = -20 + (eye === 'shut' ? Math.sin(t * 1.5) * 3 : 0);
    g.fillStyle = body; g.beginPath(); g.ellipse(hx, hy, 46, 34, 0.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(hx + 40, hy + 12, 30, 20, 0.1, 0, 7); g.fill();
    g.fillStyle = '#f0e0a0'; g.beginPath(); g.moveTo(hx - 20, hy - 26); g.lineTo(hx - 34, hy - 58); g.lineTo(hx - 6, hy - 30); g.fill(); g.beginPath(); g.moveTo(hx + 6, hy - 30); g.lineTo(hx + 2, hy - 64); g.lineTo(hx + 20, hy - 30); g.fill();
    g.fillStyle = dark; g.beginPath(); g.arc(hx + 58, hy + 8, 3, 0, 7); g.arc(hx + 50, hy + 6, 3, 0, 7); g.fill();
    if (eye === 'shut') { g.strokeStyle = dark; g.lineWidth = 4; g.beginPath(); g.arc(hx + 6, hy - 4, 10, 0.2, Math.PI - 0.2); g.stroke(); if (!flying) for (let q = 0; q < 3; q++) { const ph = (t * 0.6 + q / 3) % 1; MGH.text(g, 'z', hx + 50 + ph * 40, hy - 40 - ph * 60, 16 + ph * 14, `rgba(255,255,255,${1 - ph})`, 'center', 'bold'); } }
    else { const w = eye === 'warn' ? 4 : 12; g.fillStyle = '#ffe14d'; g.beginPath(); g.ellipse(hx + 6, hy - 6, 13, w, 0, 0, 7); g.fill(); g.fillStyle = '#1a0a00'; g.beginPath(); g.ellipse(hx + 8, hy - 6, 3, w * 0.9, 0, 0, 7); g.fill(); if (eye === 'open') MGH.glow(g, hx + 6, hy - 6, 30, 'rgba(255,220,60,0.6)'); }
    if (B && B.on > 0) { MGH.glow(g, hx + 70, hy + 14, 50, 'rgba(255,160,40,0.8)'); }
    g.restore();
  },
});

// ======================================================================== 3. STORM ISLAND
FIN.def({
  id: 'fin_storm', name: 'Storm Island', controls: 'Move + A to dash',
  rows: [['stick', 'Run round the island'], ['a', 'Dash']],
  how: 'A storm closes in on a tiny island! Grab supply crates (golden = 3). Outside the storm ring you lose a point every second, so keep moving with the safe zone. ACT 2: lightning strikes where the warning circles glow. ACT 3: giant waves wash across the island — and rescue flares are worth 5 (double in act 3)!',
  wins: 'Most points when the storm passes.',
  ACTS: [{ n: '📦 Supply Drop', tip: 'Grab crates — stay inside the safe ring' }, { n: '⚡ Lightning', tip: 'Dodge the glowing strike circles' }, { n: '🌊 Tidal Waves', tip: 'Waves sweep across — flares are worth 5!' }],
  CX: 640, CY: 410,
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(this.CX + Math.cos(i * 1.57) * 160, this.CY + Math.sin(i * 1.57) * 110, 22), { cd: 0, dash: 0, stun: 0, out: 0 }));
    S.pts = [0, 0, 0, 0]; S.crates = []; for (let k = 0; k < 6; k++) this.crate(S);
    S.safe = { x: this.CX, y: this.CY, r: 420, tx: this.CX, ty: this.CY }; S.bolts = []; S.boltT = 2; S.waves = []; S.waveT = 3; S.rain = [];
  },
  crate(S, flare) { const Z = S.safe, a = R.range(0, 7), r = R.range(0, Math.max(60, (Z ? Z.r : 400) - 50)); S.crates.push({ x: clamp((Z ? Z.x : this.CX) + Math.cos(a) * r, 80, 1200), y: clamp((Z ? Z.y : this.CY) + Math.sin(a) * r * 0.7, 140, 690), gold: Math.random() < 0.15, flare: !!flare, t: 0 }); },
  update(m, S, dt) {
    const act = FIN.acts(m, S, dt, this.ACTS), mul = FIN.mult(S), Z = S.safe;
    Z.r = Math.max(150, 420 - m.t * 3.4); if (Math.hypot(Z.tx - Z.x, Z.ty - Z.y) < 6) { Z.tx = this.CX + R.range(-220, 220); Z.ty = this.CY + R.range(-120, 120); } const zx = Z.tx - Z.x, zy = Z.ty - Z.y, zd = Math.hypot(zx, zy) || 1; Z.x += zx / zd * 26 * dt; Z.y += zy / zd * 26 * dt;
    if (act >= 1) { S.boltT -= dt; if (S.boltT <= 0) { S.boltT = act === 2 ? 1.6 : 1.0; const tgt = R.pick(S.b); S.bolts.push({ x: tgt.x + R.range(-90, 90), y: tgt.y + R.range(-60, 60), t: 0 }); } }
    S.bolts = S.bolts.filter(B => { B.t += dt; if (B.t >= 1.1 && !B.hit) { B.hit = true; Sfx.thud(); MGH.shake(5); MGH.burst(B.x, B.y, ['#fff', '#9adfff', '#ffe680'], 18); S.b.forEach((b, i) => { if (Math.hypot(b.x - B.x, b.y - B.y) < 62 && b.stun <= 0) { b.stun = 1.2; const l = Math.min(2, S.pts[i]); S.pts[i] -= l; MGH.pop(l ? `⚡ −${l}` : '⚡', b.x, b.y - 70, '#9adfff', 24); } }); } return B.t < 1.4; });
    if (act === 2) { S.waveT -= dt; if (S.waveT <= 0) { S.waveT = 4.2; const fromL = Math.random() < 0.5; S.waves.push({ x: fromL ? -60 : 1340, dir: fromL ? 1 : -1, gap: R.range(200, 600) }); this.crate(S, true); } }
    S.waves = S.waves.filter(W => { W.x += W.dir * 260 * dt; S.b.forEach(b => { if (Math.abs(b.x - W.x) < 40 && Math.abs(b.y - W.gap) > 70) { b.vx += W.dir * 900 * dt * 4; } }); return W.x > -100 && W.x < 1380; });
    S.b.forEach((b, i) => {
      b.cd -= dt; b.dash -= dt; b.stun -= dt;
      const outside = Math.hypot(b.x - Z.x, (b.y - Z.y) / 0.7) > Z.r, ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i);
      MGH.steer(b, ax.x, ax.y, dt, 2200, b.dash > 0 ? 620 : outside ? 220 : 320, b.dash > 0 ? 2 : 6);
      if (b.stun <= 0 && m.pressed(i, 'a') && b.cd <= 0) { b.cd = 1.2; b.dash = 0.2; b.vx += b.face.x * 500; b.vy += b.face.y * 500; Sfx.whoosh(); }
      MGH.integrate(b, dt, 40, 120, 1240, 705);
      if (outside) { b.out += dt; if (b.out >= 1) { b.out = 0; if (S.pts[i] > 0) { S.pts[i]--; MGH.pop('−1 🌀', b.x, b.y - 70, '#9adfff', 20); } } } else b.out = 0;
      S.crates = S.crates.filter(c => { if (Math.hypot(c.x - b.x, c.y - b.y) < 36) { const v = (c.flare ? 5 : c.gold ? 3 : 1) * mul; S.pts[i] += v; Sfx.coin(); MGH.pop(`+${v}`, c.x, c.y - 30, m.players[i].color, 24); return false; } return true; });
    });
    MGH.collide(S.b, 0.8);
    S.crates.forEach(c => { c.t += dt; }); S.crT = (S.crT || 0) - dt; if (S.crT <= 0 && S.crates.filter(c => !c.flare).length < 5) { S.crT = 0.9; this.crate(S); }
    S.crates = S.crates.filter(c => c.flare || Math.hypot(c.x - Z.x, (c.y - Z.y) / 0.7) < Z.r + 30 || c.t < 3);
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i], Z = S.safe; v.a = false; v.ax = v.ay = 0; if (b.stun > 0) return;
    let best = null, bs = -1e9; S.crates.forEach(c => { const inside = Math.hypot(c.x - Z.x, (c.y - Z.y) / 0.7) < Z.r - 20; const s = (c.flare ? 500 : c.gold ? 220 : 100) - Math.hypot(c.x - b.x, c.y - b.y) - (inside ? 0 : 400); if (s > bs) { bs = s; best = c; } });
    if (best) FIN.to(v, b, best.x, best.y); else FIN.to(v, b, Z.x, Z.y);
    if (Math.hypot(b.x - Z.x, (b.y - Z.y) / 0.7) > Z.r - 30) FIN.to(v, b, Z.x, Z.y);
    S.bolts.forEach(B => { if (B.hit) return; const dx = b.x - B.x, dy = b.y - B.y, d = Math.hypot(dx, dy); if (d < 90) { v.ax = dx / (d || 1); v.ay = dy / (d || 1); if (B.t > 0.8 && b.cd <= 0) { b.face = { x: v.ax, y: v.ay }; v.a = true; } } });
    S.waves.forEach(W => { if (Math.abs(b.x - W.x) < 220 && (W.x - b.x) * W.dir < 0) { v.ay = Math.sign(W.gap - b.y) || 1; } });
  },
  draw(m, S, g) {
    const Z = S.safe;
    FIN.stadium(g, m, S, () => {
      g.fillStyle = MGH.grad(g, 100, 720, ['#1a4a7a', '#0e2a5a']); g.fillRect(0, 102, 1280, 618);
      for (let k = 0; k < 30; k++) { const x = (k * 97 + m.t * 40) % 1340 - 30, y = 120 + (k * 53) % 590; g.strokeStyle = 'rgba(255,255,255,0.15)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 12, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      // the island
      g.fillStyle = '#e8d090'; g.beginPath(); g.ellipse(this.CX, this.CY + 8, 560, 300, 0, 0, 7); g.fill(); g.fillStyle = '#7ac85a'; g.beginPath(); g.ellipse(this.CX, this.CY, 520, 270, 0, 0, 7); g.fill();
      for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28, x = this.CX + Math.cos(a) * 470, y = this.CY + Math.sin(a) * 240; g.fillStyle = '#5aa84a'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); }
      [[-340, -120], [360, 110], [-200, 170], [260, -150]].forEach(([dx, dy], k) => { const x = this.CX + dx, y = this.CY + dy, sw = Math.sin(m.t * 3 + k) * (0.1 + (S.act || 0) * 0.08); g.strokeStyle = '#8a5a2a'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 40, x + sw * 120, y - 80); g.stroke(); for (let q = 0; q < 5; q++) { g.strokeStyle = '#3a9a3a'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + sw * 120, y - 80); g.quadraticCurveTo(x + sw * 120 + Math.cos(q * 1.3 + sw) * 40, y - 100, x + sw * 120 + Math.cos(q * 1.3 + sw) * 60, y - 70); g.stroke(); } });
    });
    // storm outside the safe ring
    g.save(); g.beginPath(); g.rect(0, 102, 1280, 618); g.ellipse(Z.x, Z.y, Z.r, Z.r * 0.7, 0, 0, 7, true); g.clip('evenodd'); g.fillStyle = 'rgba(40,20,90,0.5)'; g.fillRect(0, 102, 1280, 618);
    g.strokeStyle = 'rgba(200,220,255,0.35)'; g.lineWidth = 1.5; for (let k = 0; k < 80; k++) { const x = (MGH.hash(k) * 1300 + m.t * 300) % 1300, y = (MGH.hash(k + 5) * 620 + m.t * 700) % 620 + 102; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8, y + 18); g.stroke(); } g.restore();
    g.strokeStyle = '#c8a0ff'; g.lineWidth = 5; g.setLineDash([16, 10]); g.lineDashOffset = m.t * 40; g.beginPath(); g.ellipse(Z.x, Z.y, Z.r, Z.r * 0.7, 0, 0, 7); g.stroke(); g.setLineDash([]);
    S.bolts.forEach(B => { if (!B.hit) { const k = B.t / 1.1; g.fillStyle = `rgba(150,220,255,${0.15 + k * 0.3})`; g.beginPath(); g.ellipse(B.x, B.y, 62, 44, 0, 0, 7); g.fill(); g.strokeStyle = '#bfe8ff'; g.lineWidth = 3; g.beginPath(); g.ellipse(B.x, B.y, 62 * k, 44 * k, 0, 0, 7); g.stroke(); } else { g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); let x = B.x, y = 100; g.moveTo(x, y); while (y < B.y) { x += R.range(-24, 24); y += 40; g.lineTo(x, Math.min(y, B.y)); } g.stroke(); MGH.glow(g, B.x, B.y, 90, 'rgba(200,240,255,0.7)'); } });
    const ents = [];
    S.crates.forEach(c => ents.push({ y: c.y, f: () => { MGH.shadow(g, c.x, c.y + 18, 20); const bob = Math.sin(c.t * 4) * 2; if (c.flare) { MGH.glow(g, c.x, c.y - 10, 40, 'rgba(255,90,60,0.7)'); MGH.text(g, '🧨', c.x, c.y + 6 + bob, 34, '#fff', 'center'); } else { g.fillStyle = c.gold ? '#ffcc33' : '#b07a3a'; g.fillRect(c.x - 18, c.y - 18 + bob, 36, 32); g.strokeStyle = c.gold ? '#a8790a' : '#6a4520'; g.lineWidth = 3; g.strokeRect(c.x - 18, c.y - 18 + bob, 36, 32); g.beginPath(); g.moveTo(c.x - 18, c.y - 18 + bob); g.lineTo(c.x + 18, c.y + 14 + bob); g.moveTo(c.x + 18, c.y - 18 + bob); g.lineTo(c.x - 18, c.y + 14 + bob); g.stroke(); } } }));
    S.b.forEach((b, i) => ents.push({ y: b.y, f: () => { if (b.dash > 0) MGH.glow(g, b.x, b.y, 40, m.players[i].color); FIN.body(g, m, S, i, b, '', b.stun > 0 ? 'dizzy' : b.out > 0 ? 'scared' : null); } }));
    P27.sortDraw(ents);
    S.waves.forEach(W => { g.fillStyle = 'rgba(120,200,255,0.75)'; g.beginPath(); for (let y = 102; y <= 720; y += 20) { const off = Math.sin(y * 0.05 + m.t * 8) * 10; if (Math.abs(y - W.gap) < 70) { g.lineTo(W.x, y); continue; } g.lineTo(W.x + W.dir * (30 + off), y); } g.lineTo(W.x - W.dir * 30, 720); g.lineTo(W.x - W.dir * 30, 102); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; for (let y = 110; y < 720; y += 26) if (Math.abs(y - W.gap) > 70) { g.beginPath(); g.arc(W.x + W.dir * 30, y, 6, 0, 7); g.fill(); } });
    FIN.lights(g, m, S); FIN.banner(g, m, S); FIN.countdown(g, m);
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

// ======================================================================== 5. STARFALL FINALE
FIN.def({
  id: 'fin_starfall', name: 'Starfall Finale', controls: 'Move + A to dash',
  rows: [['stick', 'Stand where a star\'s shadow lands'], ['a', 'Dash']],
  how: 'Stars fall from the sky — a glowing shadow shows where each one lands. Stand in it to catch it (gold = 3)! ACT 2: red comets crash down too — get hit and you drop stars. ACT 3 SUPERNOVA: every few seconds a giant star lands worth 8 — whoever is closest to its centre catches it. Act 3 scores double!',
  wins: 'Most stars caught.',
  ACTS: [{ n: '🌠 Shooting Stars', tip: 'Stand in a shadow to catch the star' }, { n: '☄️ Comet Storm', tip: 'Red shadows are comets — keep away!' }, { n: '💥 Supernova', tip: 'Giant stars worth 8 — be closest to the centre!' }],
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(260 + i * 250, 420, 22), { cd: 0, dash: 0, stun: 0 }));
    S.pts = [0, 0, 0, 0]; S.fall = []; S.spawn = 0; S.nova = 3;
  },
  drop(S, kind) { const big = kind === 'nova'; S.fall.push({ x: R.range(big ? 200 : 90, big ? 1080 : 1190), y: R.range(big ? 220 : 150, big ? 600 : 680), t: 0, T: big ? 3 : kind === 'comet' ? 1.6 : 2, kind, r: big ? 110 : kind === 'comet' ? 64 : 44 }); },
  update(m, S, dt) {
    const act = FIN.acts(m, S, dt, this.ACTS), mul = FIN.mult(S);
    S.spawn -= dt; if (S.spawn <= 0) { S.spawn = act === 0 ? 0.55 : 0.7; this.drop(S, act >= 1 && Math.random() < 0.35 ? 'comet' : Math.random() < 0.15 ? 'gold' : 'star'); }
    if (act === 2) { S.nova -= dt; if (S.nova <= 0) { S.nova = 5.5; this.drop(S, 'nova'); Sfx.tone(180, 0.6, 'sine', 0.05, 400); } }
    S.b.forEach((b, i) => {
      b.cd -= dt; b.dash -= dt; b.stun -= dt;
      const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2300, b.dash > 0 ? 640 : 330, b.dash > 0 ? 2 : 7);
      if (b.stun <= 0 && m.pressed(i, 'a') && b.cd <= 0) { b.cd = 1.2; b.dash = 0.2; b.vx += b.face.x * 520; b.vy += b.face.y * 520; Sfx.whoosh(); }
      MGH.integrate(b, dt, 30, 110, 1250, 710);
    });
    MGH.collide(S.b, 0.8);
    S.fall = S.fall.filter(f => { f.t += dt; if (f.t < f.T) return true;
      const inn = [0, 1, 2, 3].filter(i => Math.hypot(S.b[i].x - f.x, (S.b[i].y - f.y) / 0.6) < f.r);
      if (f.kind === 'comet') { MGH.burst(f.x, f.y, ['#ff6a3a', '#ffd34d'], 16); Sfx.thud(); MGH.shake(4); inn.forEach(i => { const b = S.b[i]; if (b.stun > 0) return; b.stun = 1.1; const l = Math.min(2, S.pts[i]); S.pts[i] -= l; MGH.pop(l ? `☄️ −${l}` : '☄️', b.x, b.y - 70, '#ff9a6a', 22); }); }
      else if (f.kind === 'nova') { MGH.burst(f.x, f.y, ['#ffd34d', '#fff', '#ff8ad8', '#8ad8ff'], 40); Sfx.star && Sfx.star(); MGH.shake(6); if (inn.length) { const w = inn.sort((a, c) => Math.hypot(S.b[a].x - f.x, S.b[a].y - f.y) - Math.hypot(S.b[c].x - f.x, S.b[c].y - f.y))[0]; S.pts[w] += 8 * mul; MGH.pop(`🌟 +${8 * mul}!`, f.x, f.y - 60, m.players[w].color, 34); } }
      else if (inn.length) { const v = (f.kind === 'gold' ? 3 : 1) * mul, w = inn.sort((a, c) => Math.hypot(S.b[a].x - f.x, S.b[a].y - f.y) - Math.hypot(S.b[c].x - f.x, S.b[c].y - f.y))[0]; S.pts[w] += v; Sfx.coin(); MGH.pop(`+${v}`, f.x, f.y - 40, m.players[w].color, 24); MGH.burst(f.x, f.y, ['#fff6b0', '#ffd34d'], 10); }
      return false; });
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.stun > 0) return;
    let best = null, bs = -1e9; S.fall.forEach(f => { if (f.kind === 'comet') return; const d = Math.hypot(f.x - b.x, f.y - b.y), left = f.T - f.t, reach = left * 330 + 40; const s = (f.kind === 'nova' ? 900 : f.kind === 'gold' ? 300 : 100) - d * 0.8 - (d > reach ? 2000 : 0) - S.b.filter((o, j) => j !== i && Math.hypot(o.x - f.x, o.y - f.y) < d).length * 80; if (s > bs) { bs = s; best = f; } });
    if (best) { FIN.to(v, b, best.x, best.y); if (b.cd <= 0 && Math.hypot(best.x - b.x, best.y - b.y) > (best.T - best.t) * 330 && Math.random() < 0.3) { const d = Math.hypot(best.x - b.x, best.y - b.y) || 1; b.face = { x: (best.x - b.x) / d, y: (best.y - b.y) / d }; v.a = true; } }
    S.fall.forEach(f => { if (f.kind !== 'comet') return; const dx = b.x - f.x, dy = (b.y - f.y) / 0.6, d = Math.hypot(dx, dy); if (d < f.r + 40 && f.T - f.t < 1) { v.ax = dx / (d || 1); v.ay = dy / (d || 1); } });
  },
  draw(m, S, g) {
    FIN.stadium(g, m, S, () => {
      g.fillStyle = MGH.grad(g, 100, 720, ['#0a0a30', '#1a1050', '#2a1a5a']); g.fillRect(0, 102, 1280, 618);
      MGH.stars(g, m.t, 120, 720, 0.8);
      g.strokeStyle = 'rgba(160,140,255,0.18)'; g.lineWidth = 2; for (let r = 100; r < 800; r += 100) { g.beginPath(); g.ellipse(640, 410, r * 1.4, r * 0.6, 0, 0, 7); g.stroke(); }
      // an observatory dome glow in the middle
      MGH.glow(g, 640, 410, 300, 'rgba(120,100,255,0.18)');
    });
    S.fall.forEach(f => { const k = f.t / f.T, col = f.kind === 'comet' ? '255,90,60' : f.kind === 'nova' ? '255,220,120' : f.kind === 'gold' ? '255,210,60' : '200,220,255';
      g.fillStyle = `rgba(${col},${0.12 + k * 0.25})`; g.beginPath(); g.ellipse(f.x, f.y, f.r, f.r * 0.6, 0, 0, 7); g.fill(); g.strokeStyle = `rgba(${col},0.9)`; g.lineWidth = f.kind === 'nova' ? 5 : 3; g.beginPath(); g.ellipse(f.x, f.y, f.r * (1 - k * 0.15), f.r * 0.6 * (1 - k * 0.15), 0, 0, 7); g.stroke(); });
    P27.sortDraw(S.b.map((b, i) => ({ y: b.y, f: () => { if (b.dash > 0) MGH.glow(g, b.x, b.y, 40, m.players[i].color); FIN.body(g, m, S, i, b, '', b.stun > 0 ? 'dizzy' : null); } })));
    S.fall.forEach(f => { const k = f.t / f.T, y = f.y - (1 - k) * (f.y + 80), x = f.x + (1 - k) * 180;
      if (f.kind === 'comet') MGH.fireball(g, x, y, 18, m.t, -180, f.y + 80, ['#ffe680', '#ff6a3a', '#c8201a']);
      else { for (let q = 1; q < 6; q++) MGH.glow(g, x + q * 14, y - q * 14 * (f.y + 80) / 180, (f.kind === 'nova' ? 30 : 12) - q * 2, 'rgba(255,240,180,0.5)'); MGH.star(g, x, y, f.kind === 'nova' ? 40 : f.kind === 'gold' ? 18 : 13, f.kind === 'nova' ? '#fff0a0' : f.kind === 'gold' ? '#ffcc22' : '#eef4ff', m.t * 3); } });
    FIN.lights(g, m, S); FIN.banner(g, m, S); FIN.countdown(g, m);
  },
});
