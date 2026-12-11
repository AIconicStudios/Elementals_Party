'use strict';
// SHOWDOWN GAMES part 2: Titan Stomp, Grand Prix, Sinking Vault, Haunted Lights and Ice Rink Rumble.

// a common running body for on-foot finales
const FIN2 = {
  move(m, S, i, dt, o = {}) {
    const b = S.b[i]; b.cd -= dt; b.dash -= dt; b.stun -= dt;
    const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i);
    MGH.steer(b, ax.x, ax.y, dt, o.acc || 2300, b.dash > 0 ? (o.dashV || 620) : (o.maxV || 330), b.dash > 0 ? 2 : (o.fric || 7));
    if (b.stun <= 0 && m.pressed(i, 'a') && b.cd <= 0 && !o.noDash) { b.cd = o.cd || 1.2; b.dash = 0.22; b.vx += b.face.x * 500; b.vy += b.face.y * 500; Sfx.whoosh(); return true; }
    return false;
  },
  bodies(m, n = 4) { return m.players.map((p, i) => Object.assign(MGH.body(260 + i * 250, 430, 22), { cd: 0, dash: 0, stun: 0 })); },
  away(v, b, x, y, r) { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy); if (d < r) { v.ax = dx / (d || 1); v.ay = dy / (d || 1); return true; } return false; },
};

// ======================================================================== 6. TITAN STOMP
FIN.def({
  id: 'fin_titan', name: 'Titan Stomp', controls: 'Move + A to hop',
  rows: [['stick', 'Run, grab gems'], ['a', 'Hop (jump over the sweeping hand)']],
  how: 'A stone titan wakes and tries to squash you! Grab gems while dodging its giant feet — a shadow shows where each one lands. ACT 2: its hand sweeps across the floor — press A to HOP over it. ACT 3: it gets angry and stomps after the leader while rocks rain down. Gems count double in act 3!',
  wins: 'Most gems collected.',
  ACTS: [{ n: '🦶 Big Feet', tip: 'Shadows show where the feet land' }, { n: '✋ Sweeping Hand', tip: 'Press A to HOP over the hand' }, { n: '😡 Titan Rage', tip: 'It hunts the leader — rocks fall too!' }],
  init(m, S) {
    S.b = FIN2.bodies(m); S.b.forEach(b => { b.z = 0; b.vz = 0; });
    S.pts = [0, 0, 0, 0]; S.gems = []; for (let k = 0; k < 8; k++) this.gem(S); S.feet = []; S.footT = 1.5; S.hand = null; S.handT = 4; S.rocks = []; S.rockT = 1; S.waves = [];
  },
  gem(S) { S.gems.push({ x: R.range(90, 1190), y: R.range(160, 690), gold: Math.random() < 0.15, t: R.range(0, 6) }); },
  update(m, S, dt) {
    const act = FIN.acts(m, S, dt, this.ACTS), mul = FIN.mult(S);
    S.footT -= dt; if (S.footT <= 0) { S.footT = act === 2 ? 1.1 : 1.5; const lead = FIN.leader(S), tg = act === 2 && lead >= 0 && Math.random() < 0.7 ? S.b[lead] : R.pick(S.b); S.feet.push({ x: clamp(tg.x + R.range(-70, 70), 120, 1160), y: clamp(tg.y + R.range(-50, 50), 170, 670), t: 0, T: act === 2 ? 1.1 : 1.4 }); }
    S.feet = S.feet.filter(F => { F.t += dt; if (F.t >= F.T && !F.hit) { F.hit = true; Sfx.thud(); MGH.shake(8); S.waves.push({ x: F.x, y: F.y, r: 30 }); MGH.burst(F.x, F.y, ['#a89070', '#d8c8a8'], 18); S.b.forEach((b, i) => { if (b.z < 8 && Math.hypot(b.x - F.x, (b.y - F.y) / 0.6) < 90 && b.stun <= 0) { b.stun = 1.3; const l = Math.min(2, S.pts[i]); S.pts[i] -= l; MGH.pop(l ? `💥 −${l}` : '💥', b.x, b.y - 80, '#ffb08a', 24); } }); } return F.t < F.T + 0.9; });
    S.waves = S.waves.filter(W => { W.r += 420 * dt; S.b.forEach(b => { const d = Math.hypot(b.x - W.x, (b.y - W.y) / 0.6); if (b.z < 6 && Math.abs(d - W.r) < 16 && b.stun <= 0) { b.vx += (b.x - W.x) / (d || 1) * 300; b.vy += (b.y - W.y) / (d || 1) * 200; } }); return W.r < 260; });
    if (act >= 1) { S.handT -= dt; if (!S.hand && S.handT <= 0) { const fromL = Math.random() < 0.5; S.hand = { x: fromL ? -120 : 1400, dir: fromL ? 1 : -1, warn: 1 }; Sfx.tone(120, 0.8, 'sawtooth', 0.04, 60); } }
    if (S.hand) { const H = S.hand; if (H.warn > 0) H.warn -= dt; else { H.x += H.dir * 620 * dt; S.b.forEach((b, i) => { if (Math.abs(b.x - H.x) < 50 && b.z < 18 && b.stun <= 0) { b.stun = 1; b.vx += H.dir * 700; const l = Math.min(2, S.pts[i]); S.pts[i] -= l; MGH.pop(l ? `✋ −${l}` : '✋', b.x, b.y - 80, '#ffb08a', 24); Sfx.punch(); } }); if (H.x < -200 || H.x > 1480) { S.hand = null; S.handT = act === 2 ? 4 : 3; } } }
    if (act === 2) { S.rockT -= dt; if (S.rockT <= 0) { S.rockT = 0.7; S.rocks.push({ x: R.range(100, 1180), y: R.range(170, 680), t: 0 }); } }
    S.rocks = S.rocks.filter(r => { r.t += dt; if (r.t >= 1.2) { MGH.burst(r.x, r.y, ['#8a7a6a', '#c8b8a0'], 10); S.b.forEach((b, i) => { if (Math.hypot(b.x - r.x, b.y - r.y) < 44 && b.stun <= 0) { b.stun = 0.9; if (S.pts[i]) { S.pts[i]--; MGH.pop('−1', b.x, b.y - 80, '#ffb08a', 20); } } }); return false; } return true; });
    S.b.forEach((b, i) => {
      b.cd -= dt; b.stun -= dt; const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2300, 330, b.z > 0 ? 2 : 7);
      if (b.stun <= 0 && b.z <= 0 && m.pressed(i, 'a')) { b.vz = 560; Sfx.tone(520, 0.1, 'square', 0.04, 300); }
      b.vz -= 1700 * dt; b.z = Math.max(0, b.z + b.vz * dt); if (b.z === 0) b.vz = 0;
      MGH.integrate(b, dt, 30, 120, 1250, 710);
      S.gems = S.gems.filter(gm => { if (b.z < 30 && Math.hypot(gm.x - b.x, gm.y - b.y) < 34) { const v = (gm.gold ? 3 : 1) * mul; S.pts[i] += v; Sfx.coin(); MGH.pop(`+${v}`, gm.x, gm.y - 20, m.players[i].color, 22); return false; } return true; });
    });
    MGH.collide(S.b, 0.7);
    S.gems.forEach(gm => gm.t += dt); while (S.gems.length < 8) this.gem(S);
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.stun > 0) return;
    let best = null, bs = -1e9; S.gems.forEach(gm => { const s = (gm.gold ? 200 : 80) - Math.hypot(gm.x - b.x, gm.y - b.y) - S.feet.some(F => !F.hit && Math.hypot(F.x - gm.x, F.y - gm.y) < 110) * 300; if (s > bs) { bs = s; best = gm; } });
    if (best) FIN.to(v, b, best.x, best.y);
    S.feet.forEach(F => { if (!F.hit) FIN2.away(v, b, F.x, F.y, 120); }); S.rocks.forEach(r => { if (r.t > 0.5) FIN2.away(v, b, r.x, r.y, 60); });
    const H = S.hand; if (H && H.warn <= 0 && (H.x - b.x) * H.dir < 0 && Math.abs(H.x - b.x) < 90 + Math.random() * 30 && b.z <= 0) v.a = true;
  },
  draw(m, S, g) {
    FIN.stadium(g, m, S, () => {
      g.fillStyle = MGH.grad(g, 100, 720, ['#8a7a5a', '#6a5a3e']); g.fillRect(0, 102, 1280, 618);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(60,40,20,${0.1 + MGH.hash(k) * 0.15})`; g.beginPath(); g.ellipse(MGH.hash(k + 1) * 1280, 120 + MGH.hash(k + 2) * 600, 20 + MGH.hash(k + 3) * 40, 8 + MGH.hash(k + 4) * 10, 0, 0, 7); g.fill(); }
      // carved runes ring
      g.strokeStyle = 'rgba(255,200,120,0.18)'; g.lineWidth = 4; g.beginPath(); g.ellipse(640, 420, 460, 230, 0, 0, 7); g.stroke();
      for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; MGH.text(g, 'ᚱᚦᛟᚨ'[k % 4], 640 + Math.cos(a) * 460, 428 + Math.sin(a) * 230, 22, `rgba(255,200,120,${0.3 + 0.3 * Math.sin(m.t * 2 + k)})`, 'center', 'bold'); }
    });
    // the titan's torso looms at the back (between crowd and floor)
    const rage = S.act === 2, tx = 640 + Math.sin(m.t * 0.5) * 40;
    g.fillStyle = '#5a5048'; g.beginPath(); g.ellipse(tx, 120, 260, 70, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#6a6058'; g.beginPath(); g.ellipse(tx, 92, 90, 60, 0, Math.PI, 0); g.fill();
    [-34, 34].forEach(dx => { MGH.glow(g, tx + dx, 70, 26, rage ? 'rgba(255,60,30,0.9)' : 'rgba(120,220,255,0.8)'); g.fillStyle = rage ? '#ff6a3a' : '#bff0ff'; g.beginPath(); g.arc(tx + dx, 70, 8, 0, 7); g.fill(); });
    S.waves.forEach(W => { g.strokeStyle = `rgba(255,230,200,${1 - W.r / 260})`; g.lineWidth = 5; g.beginPath(); g.ellipse(W.x, W.y, W.r, W.r * 0.6, 0, 0, 7); g.stroke(); });
    S.feet.forEach(F => { const k = Math.min(1, F.t / F.T); if (!F.hit) { g.fillStyle = `rgba(0,0,0,${0.15 + k * 0.35})`; g.beginPath(); g.ellipse(F.x, F.y, 90 * (0.5 + k * 0.5), 54 * (0.5 + k * 0.5), 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,90,60,0.8)'; g.lineWidth = 3; g.beginPath(); g.ellipse(F.x, F.y, 90, 54, 0, 0, 7); g.stroke(); } else { g.fillStyle = 'rgba(40,30,20,0.35)'; g.beginPath(); g.ellipse(F.x, F.y, 86, 50, 0, 0, 7); g.fill(); for (let q = 0; q < 6; q++) { const a = q; g.strokeStyle = 'rgba(40,30,20,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(F.x + Math.cos(a) * 50, F.y + Math.sin(a) * 30); g.lineTo(F.x + Math.cos(a) * 90, F.y + Math.sin(a) * 54); g.stroke(); } } });
    const ents = [];
    S.gems.forEach(gm => ents.push({ y: gm.y, f: () => MGH.gem(g, gm.x, gm.y - 6 + Math.sin(gm.t * 3) * 3, gm.gold ? 15 : 11, gm.gold ? '#ffd34d' : '#5fd8ff', gm.t) }));
    S.b.forEach((b, i) => ents.push({ y: b.y, f: () => { MGH.shadow(g, b.x, b.y + 28, 18 * (1 - b.z / 300)); const yy = b.y; b.y -= b.z; MGH.drawBody(g, b, m.players[i], '', b.stun > 0 ? 'dizzy' : b.z > 0 ? 'cheer' : null); if (FIN.leader(S) === i) FIN.crown(g, b.x, b.y - 82, m.t); b.y = yy; } }));
    S.rocks.forEach(r => ents.push({ y: r.y, f: () => { const k = r.t / 1.2; g.fillStyle = `rgba(0,0,0,${0.2 + k * 0.3})`; g.beginPath(); g.ellipse(r.x, r.y, 30 * k + 8, 14 * k + 4, 0, 0, 7); g.fill(); } }));
    P27.sortDraw(ents);
    // falling feet and rocks over everything
    S.feet.forEach(F => { const k = F.t / F.T; if (F.hit && F.t > F.T + 0.45) return; const lift = F.hit ? (F.t - F.T) / 0.45 * 300 : (1 - k) * 420; this.foot(g, F.x, F.y - lift, rage); });
    S.rocks.forEach(r => { const k = r.t / 1.2; g.fillStyle = '#7a6a5a'; g.strokeStyle = '#4a3a2a'; g.lineWidth = 3; g.beginPath(); g.arc(r.x, r.y - (1 - k) * 500, 18, 0, 7); g.fill(); g.stroke(); });
    if (S.hand) { const H = S.hand; if (H.warn > 0) { g.fillStyle = `rgba(255,90,60,${0.3 + 0.3 * Math.sin(m.t * 20)})`; g.fillRect(H.dir > 0 ? 0 : 1240, 102, 40, 618); MGH.label(g, '✋ HOP! (A)', 640, 150, 26, '#ffe680'); } else this.hand(g, H.x, H.dir); }
    FIN.lights(g, m, S); FIN.banner(g, m, S); FIN.countdown(g, m);
  },
  foot(g, x, y, rage) { g.fillStyle = rage ? '#6a4a40' : '#6a6058'; g.strokeStyle = '#3a3028'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 50, y - 300); g.lineTo(x - 54, y - 30); g.quadraticCurveTo(x - 90, y, x - 60, y + 10); g.lineTo(x + 70, y + 10); g.quadraticCurveTo(x + 96, y - 10, x + 60, y - 40); g.lineTo(x + 50, y - 300); g.closePath(); g.fill(); g.stroke(); for (let k = 0; k < 4; k++) { g.fillStyle = '#4a4038'; g.beginPath(); g.ellipse(x - 30 + k * 26, y + 8, 12, 8, 0, 0, 7); g.fill(); } g.strokeStyle = 'rgba(120,220,255,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 20, y - 160); g.lineTo(x, y - 120); g.lineTo(x + 20, y - 160); g.stroke(); },
  hand(g, x, dir) { g.save(); g.translate(x, 0); g.scale(dir, 1); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-60, 102, 100, 618); g.fillStyle = '#6a6058'; g.strokeStyle = '#3a3028'; g.lineWidth = 4; for (let k = 0; k < 4; k++) { g.beginPath(); MGH.rr(g, 0, 130 + k * 150, 70, 110, 30); g.fill(); g.stroke(); } g.beginPath(); MGH.rr(g, -70, 110, 90, 600, 30); g.fill(); g.stroke(); g.restore(); },
});

// ======================================================================== 7. GRAND PRIX
FIN.def({
  id: 'fin_prix', name: 'Grand Prix', type: 'Race', controls: 'Steer + A to boost',
  rows: [['stick', 'Run the track (follow the arrows)'], ['a', 'Boost (recharges)']],
  how: 'A foot race round the stadium! Run through the glowing checkpoints in order. Every lap you finish scores by position for that lap (5/3/2/1). Boost pads launch you forward; grab coins on the way. ACT 2: oil puddles slide you about. ACT 3: rolling boulders cross the track — everything scores double!',
  wins: 'Most points after three acts.',
  ACTS: [{ n: '🏁 Green Flag', tip: 'Follow the checkpoints — first round a lap scores most' }, { n: '🛢️ Oil Slick', tip: 'Oil slides you about' }, { n: '🪨 Boulder Run', tip: 'Dodge boulders — points ×2!' }],
  CX: 640, CY: 420, RX: 470, RY: 220, NCP: 8,
  cp(k) { const a = -Math.PI / 2 + k / this.NCP * Math.PI * 2; return { x: this.CX + Math.cos(a) * this.RX, y: this.CY + Math.sin(a) * this.RY, a }; },
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(this.CX - 40 - i * 46, this.CY - this.RY + (i % 2 ? -26 : 26), 20), { cd: 0, boost: 0, stun: 0, next: 1, laps: 0, slip: 0 }));
    S.pts = [0, 0, 0, 0]; S.lapOrder = []; S.coins = []; for (let k = 0; k < 10; k++) this.coin(S); S.oil = []; S.rocks = []; S.rockT = 2;
    S.pads = [1.5, 3.5, 5.5, 7.5].map(k => this.cp(k));
  },
  coin(S) { const k = R.range(0, this.NCP), c = this.cp(k), off = R.range(-50, 50); S.coins.push({ x: c.x + Math.cos(c.a) * off, y: c.y + Math.sin(c.a) * off * 0.6, t: 0 }); },
  onTrack(x, y) { const e = Math.hypot((x - this.CX) / this.RX, (y - this.CY) / this.RY); return Math.abs(e - 1) < 0.24; },
  update(m, S, dt) {
    const act = FIN.acts(m, S, dt, this.ACTS), mul = FIN.mult(S);
    if (act === 1 && S.oil.length < 4 && Math.random() < dt) { const c = this.cp(R.range(0, this.NCP)); S.oil.push({ x: c.x, y: c.y, r: 46 }); }
    if (act === 2) { S.oil = []; S.rockT -= dt; if (S.rockT <= 0) { S.rockT = 1.6; const k = R.range(0, this.NCP), c = this.cp(k), out = Math.random() < 0.5 ? 1 : -1; S.rocks.push({ x: c.x - Math.cos(c.a) * 160 * out, y: c.y - Math.sin(c.a) * 100 * out, vx: Math.cos(c.a) * 200 * out, vy: Math.sin(c.a) * 120 * out, t: 0 }); } }
    S.rocks = S.rocks.filter(r => { r.t += dt; r.x += r.vx * dt; r.y += r.vy * dt; S.b.forEach((b, i) => { if (b.stun <= 0 && Math.hypot(b.x - r.x, b.y - r.y) < 46) { b.stun = 1; b.vx += r.vx * 2; b.vy += r.vy * 2; Sfx.punch(); MGH.pop('🪨 ouch!', b.x, b.y - 70, '#ffb08a', 20); } }); return r.t < 2.4; });
    S.b.forEach((b, i) => {
      b.cd -= dt; b.boost -= dt; b.stun -= dt; b.slip -= dt;
      const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i), on = this.onTrack(b.x, b.y);
      MGH.steer(b, ax.x, ax.y, dt, b.slip > 0 ? 500 : 2300, b.boost > 0 ? 560 : on ? 340 : 200, b.slip > 0 ? 0.6 : 6);
      if (b.stun <= 0 && m.pressed(i, 'a') && b.cd <= 0) { b.cd = 3; b.boost = 0.7; b.vx += b.face.x * 300; b.vy += b.face.y * 300; Sfx.whoosh(); }
      MGH.integrate(b, dt, 30, 120, 1250, 710);
      // the infield is blocked: a grass island in the middle
      const e = Math.hypot((b.x - this.CX) / (this.RX - 110), (b.y - this.CY) / (this.RY - 80)); if (e < 1) { b.x = this.CX + (b.x - this.CX) / e; b.y = this.CY + (b.y - this.CY) / e; }
      S.pads.forEach(P => { if (Math.hypot(b.x - P.x, b.y - P.y) < 40 && b.boost < 0.2) { b.boost = 0.6; const tx = -Math.sin(P.a) * this.RX, ty = Math.cos(P.a) * this.RY, tl = Math.hypot(tx, ty); b.vx += tx / tl * 260; b.vy += ty / tl * 260; Sfx.tone(880, 0.12, 'square', 0.04, 600); } });
      S.oil.forEach(o => { if (Math.hypot(b.x - o.x, b.y - o.y) < o.r && b.slip <= 0) b.slip = 1.1; });
      // checkpoints
      const C = this.cp(b.next % this.NCP); if (Math.hypot(b.x - C.x, b.y - C.y) < 90) { if (b.next % this.NCP === 0) { const L = b.laps; b.laps++; const pl = (S.lapOrder[L] = S.lapOrder[L] || []).push(i), v = [5, 3, 2, 1][pl - 1] * mul; S.pts[i] += v; MGH.pop(`🏁 Lap ${b.laps} · +${v}`, b.x, b.y - 80, m.players[i].color, 24); Sfx.star(); MGH.burst(b.x, b.y, ['#fff', '#ffd34d', m.players[i].color], 20); } b.next++; Sfx.tone(660, 0.08, 'triangle', 0.04); }
      S.coins = S.coins.filter(c => { if (Math.hypot(c.x - b.x, c.y - b.y) < 32) { S.pts[i] += mul; Sfx.coin(); MGH.pop(`+${mul}`, c.x, c.y - 20, m.players[i].color, 18); return false; } return true; });
    });
    MGH.collide(S.b, 0.6);
    while (S.coins.length < 10) this.coin(S);
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.stun > 0) return;
    const C = this.cp(b.next % this.NCP), N = this.cp((b.next + 1) % this.NCP), d = Math.hypot(C.x - b.x, C.y - b.y), k = d < 140 ? 0.5 : 0;
    FIN.to(v, b, C.x + (N.x - C.x) * k, C.y + (N.y - C.y) * k);
    S.oil.forEach(o => { const dd = Math.hypot(b.x - o.x, b.y - o.y); if (dd < o.r + 40) { v.ax += (b.x - o.x) / dd * 0.8; v.ay += (b.y - o.y) / dd * 0.8; } });
    S.rocks.forEach(r => FIN2.away(v, b, r.x + r.vx * 0.3, r.y + r.vy * 0.3, 80));
    if (b.cd <= 0 && d > 200 && Math.random() < 0.05) v.a = true;
  },
  hud(m, S, i) { return FIN.hud(S, i, ` · lap ${S.b[i].laps + 1}`); },
  draw(m, S, g) {
    FIN.stadium(g, m, S, () => {
      g.fillStyle = '#3a8a3a'; g.fillRect(0, 102, 1280, 618); for (let x = 0; x < 1280; x += 80) { g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(x, 102, 40, 618); }
      // track: kerbs + tarmac
      g.lineWidth = this.RY * 0.48 + 18; for (let q = 0; q < 64; q++) { g.strokeStyle = q % 2 ? '#e8302a' : '#fff'; g.beginPath(); g.ellipse(this.CX, this.CY, this.RX, this.RY, 0, q / 64 * 6.283, (q + 1.02) / 64 * 6.283); g.stroke(); }
      g.lineWidth = this.RY * 0.48; g.strokeStyle = '#4a4a56'; g.beginPath(); g.ellipse(this.CX, this.CY, this.RX, this.RY, 0, 0, 7); g.stroke();
      g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.5)'; g.setLineDash([24, 20]); g.beginPath(); g.ellipse(this.CX, this.CY, this.RX, this.RY, 0, 0, 7); g.stroke(); g.setLineDash([]);
      // infield
      g.fillStyle = '#4aa04a'; g.beginPath(); g.ellipse(this.CX, this.CY, this.RX - 110, this.RY - 80, 0, 0, 7); g.fill(); MGH.text(g, '🏆', this.CX, this.CY + 20, 60, '#fff', 'center');
      // start line
      const s = this.cp(0); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { g.fillStyle = (r + c) % 2 ? '#111' : '#fff'; g.fillRect(s.x - 8 + c * 8, s.y - 52 + r * 26, 8, 26); }
    });
    S.pads.forEach(P => { g.save(); g.translate(P.x, P.y); g.rotate(P.a + Math.PI / 2); g.fillStyle = 'rgba(80,220,255,0.35)'; MGH.rr(g, -26, -20, 52, 40, 10); g.fill(); for (let q = 0; q < 2; q++) { const o = ((m.t * 2 + q * 0.5) % 1) * 20 - 10; g.strokeStyle = '#bff4ff'; g.lineWidth = 4; g.beginPath(); g.moveTo(-12, 8 + o); g.lineTo(0, -4 + o); g.lineTo(12, 8 + o); g.stroke(); } g.restore(); });
    S.oil.forEach(o => { g.fillStyle = 'rgba(15,10,25,0.85)'; g.beginPath(); g.ellipse(o.x, o.y, o.r, o.r * 0.6, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(150,120,255,0.3)'; g.beginPath(); g.ellipse(o.x - 10, o.y - 6, 12, 5, 0, 0, 7); g.fill(); });
    S.coins.forEach(c => MGH.coin(g, c.x, c.y, 10, m.t + c.x));
    // each human's next checkpoint as a ring in their colour
    S.b.forEach((b, i) => { const C = this.cp(b.next % this.NCP); g.strokeStyle = m.players[i].color; g.globalAlpha = 0.6; g.lineWidth = 3; g.beginPath(); g.ellipse(C.x, C.y, 30 + i * 6, 18 + i * 4, 0, 0, 7); g.stroke(); g.globalAlpha = 1; });
    const ents = S.b.map((b, i) => ({ y: b.y, f: () => { if (b.boost > 0) MGH.glow(g, b.x, b.y, 44, 'rgba(120,220,255,0.7)'); FIN.body(g, m, S, i, b, '', b.stun > 0 ? 'dizzy' : b.slip > 0 ? 'scared' : 'determined'); } }));
    S.rocks.forEach(r => ents.push({ y: r.y, f: () => { MGH.shadow(g, r.x, r.y + 24, 30); g.save(); g.translate(r.x, r.y); g.rotate(r.t * 6 * Math.sign(r.vx || 1)); g.fillStyle = '#8a7a6a'; g.strokeStyle = '#4a3a2a'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 32, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-14, -8); g.lineTo(10, 4); g.stroke(); g.restore(); } }));
    P27.sortDraw(ents);
    FIN.lights(g, m, S); FIN.banner(g, m, S); FIN.countdown(g, m);
  },
});

// ======================================================================== 8. SINKING VAULT
FIN.def({
  id: 'fin_vault', name: 'Sinking Vault', controls: 'Move + A to hop',
  rows: [['stick', 'Run across the tiles'], ['a', 'Hop (clears a one-tile gap)']],
  how: 'A treasure vault over a lava lake! Tiles crack (they shake and glow) and sink, then rise again. Grab the gems on the tiles — hop (A) over gaps. Fall in and you lose 2 and respawn. Each act the sinking patterns get wilder — rows, rings, then a chasing crack. Gems count double in act 3!',
  wins: 'Most gems.',
  ACTS: [{ n: '🟫 Crumbling Tiles', tip: 'Shaking tiles sink — keep moving' }, { n: '🌀 Patterns', tip: 'Whole rows and rings sink — read the cracks' }, { n: '🔥 Meltdown', tip: 'Cracks chase you — gems ×2!' }],
  C: 12, Rw: 7, X0: 136, Y0: 116, T: 84,
  init(m, S) {
    S.tiles = []; for (let r = 0; r < this.Rw; r++) for (let c = 0; c < this.C; c++) S.tiles.push({ c, r, st: 0, t: 0 }); // st 0 solid, 1 cracking, 2 sunk, 3 rising
    S.b = m.players.map((p, i) => Object.assign(MGH.body(this.X0 + (2 + i * 2.5) * this.T, this.Y0 + 3.5 * this.T, 20), { cd: 0, stun: 0, z: 0, vz: 0, fall: 0 }));
    S.pts = [0, 0, 0, 0]; S.gems = []; S.patT = 1.5; S.pat = 0;
  },
  tile(S, x, y) { const c = Math.floor((x - this.X0) / this.T), r = Math.floor((y - this.Y0) / this.T); return c >= 0 && r >= 0 && c < this.C && r < this.Rw ? S.tiles[r * this.C + c] : null; },
  crack(t, d = 1.1) { if (t && t.st === 0) { t.st = 1; t.t = d; } },
  update(m, S, dt) {
    const act = FIN.acts(m, S, dt, this.ACTS), mul = FIN.mult(S);
    S.patT -= dt; if (S.patT <= 0) {
      const solid = S.tiles.filter(t => t.st === 0);
      if (act === 0) { S.patT = 0.5; for (let k = 0; k < 3; k++) this.crack(R.pick(solid)); }
      else if (act === 1) { S.patT = 2.6; const kind = S.pat++ % 3; if (kind === 0) { const r = R.int ? R.int(0, this.Rw - 1) : Math.floor(Math.random() * this.Rw); S.tiles.forEach(t => { if (t.r === r) this.crack(t, 1.4); }); } else if (kind === 1) { const c = Math.floor(Math.random() * this.C); S.tiles.forEach(t => { if (t.c === c || t.c === (c + 6) % this.C) this.crack(t, 1.4); }); } else { const ring = Math.floor(Math.random() * 3); S.tiles.forEach(t => { const d = Math.max(Math.abs(t.c - 5.5), Math.abs(t.r - 3) * 1.6); if (Math.floor(d) === ring * 2 || Math.floor(d) === ring * 2 + 1) this.crack(t, 1.4); }); } }
      else { S.patT = 0.35; S.b.forEach(b => { const t = this.tile(S, b.x + R.range(-90, 90), b.y + R.range(-90, 90)); this.crack(t, 1.0); }); this.crack(R.pick(solid)); }
    }
    S.tiles.forEach(t => { if (t.st === 1) { t.t -= dt; if (t.t <= 0) { t.st = 2; t.t = act === 2 ? 2.4 : 3; S.gems = S.gems.filter(gm => this.tile(S, gm.x, gm.y) !== t); } } else if (t.st === 2) { t.t -= dt; if (t.t <= 0) { t.st = 3; t.t = 0.6; } } else if (t.st === 3) { t.t -= dt; if (t.t <= 0) t.st = 0; } });
    while (S.gems.length < 7) { const t = R.pick(S.tiles.filter(q => q.st === 0)); if (!t) break; S.gems.push({ x: this.X0 + (t.c + 0.5) * this.T, y: this.Y0 + (t.r + 0.5) * this.T, gold: Math.random() < 0.15, t: 0 }); }
    S.b.forEach((b, i) => {
      b.cd -= dt; b.stun -= dt;
      if (b.fall > 0) { b.fall += dt; if (b.fall > 1.2) { const t = R.pick(S.tiles.filter(q => q.st === 0)) || S.tiles[40]; b.x = this.X0 + (t.c + 0.5) * this.T; b.y = this.Y0 + (t.r + 0.5) * this.T; b.fall = 0; b.vx = b.vy = 0; b.stun = 0.3; } return; }
      const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2300, b.z > 0 ? 380 : 300, b.z > 0 ? 1 : 7);
      if (b.stun <= 0 && b.z <= 0 && m.pressed(i, 'a') && b.cd <= 0) { b.vz = 520; b.cd = 0.5; const l = Math.hypot(b.vx, b.vy); if (l > 40) { b.vx = b.vx / l * 380; b.vy = b.vy / l * 380; } Sfx.tone(520, 0.1, 'square', 0.04, 300); }
      b.vz -= 1600 * dt; b.z = Math.max(0, b.z + b.vz * dt); if (b.z === 0) b.vz = 0;
      MGH.integrate(b, dt, this.X0 + 10, this.Y0 + 10, this.X0 + this.C * this.T - 10, this.Y0 + this.Rw * this.T - 10);
      const t = this.tile(S, b.x, b.y); if (b.z <= 0 && t && t.st === 2) { b.fall = 0.001; const l = Math.min(2, S.pts[i]); S.pts[i] -= l; MGH.pop(l ? `🔥 −${l}` : '🔥', b.x, b.y - 60, '#ff9a6a', 24); MGH.burst(b.x, b.y, ['#ff6a2a', '#ffd34d'], 14); Sfx.whoosh(false); }
      S.gems = S.gems.filter(gm => { if (b.z < 30 && Math.hypot(gm.x - b.x, gm.y - b.y) < 34) { const v = (gm.gold ? 3 : 1) * mul; S.pts[i] += v; Sfx.coin(); MGH.pop(`+${v}`, gm.x, gm.y - 20, m.players[i].color, 22); return false; } return true; });
    });
    MGH.collide(S.b.filter(b => !b.fall), 0.6);
    S.gems.forEach(gm => gm.t += dt);
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.fall || b.stun > 0) return;
    const safe = (x, y) => { const t = this.tile(S, x, y); return t && t.st === 0; };
    let best = null, bs = -1e9; S.gems.forEach(gm => { const t = this.tile(S, gm.x, gm.y); const s = (gm.gold ? 200 : 80) - Math.hypot(gm.x - b.x, gm.y - b.y) - (t.st !== 0 ? 400 : 0); if (s > bs) { bs = s; best = gm; } });
    if (best) FIN.to(v, b, best.x, best.y);
    const here = this.tile(S, b.x, b.y);
    if (here && here.st !== 0) { let tg = null, td = 1e9; S.tiles.forEach(t => { if (t.st !== 0) return; const x = this.X0 + (t.c + 0.5) * this.T, y = this.Y0 + (t.r + 0.5) * this.T, d = Math.hypot(x - b.x, y - b.y); if (d < td) { td = d; tg = { x, y }; } }); if (tg) FIN.to(v, b, tg.x, tg.y); }
    // hop when the next step is not solid
    const nx = b.x + v.ax * 50, ny = b.y + v.ay * 50; if (!safe(nx, ny) && b.z <= 0 && b.cd <= 0 && safe(b.x + v.ax * 130, b.y + v.ay * 130)) v.a = true;
    else if (!safe(nx, ny) && here && here.st === 0) { v.ax *= -0.2; v.ay *= -0.2; }
  },
  draw(m, S, g) {
    FIN.stadium(g, m, S, () => {
      // lava lake
      g.fillStyle = MGH.grad(g, 100, 720, ['#6a1a08', '#c83a0a', '#8a2006']); g.fillRect(0, 102, 1280, 618);
      for (let k = 0; k < 24; k++) { const x = MGH.hash(k) * 1280, y = 110 + MGH.hash(k + 4) * 610, r = 20 + 20 * Math.sin(m.t * 1.5 + k); MGH.glow(g, x, y, Math.abs(r) + 20, 'rgba(255,200,60,0.4)'); }
    });
    S.tiles.forEach(t => {
      const x = this.X0 + t.c * this.T, y = this.Y0 + t.r * this.T; if (t.st === 2) { g.fillStyle = 'rgba(255,140,40,0.25)'; g.fillRect(x + 6, y + 6, this.T - 12, this.T - 12); return; }
      let s = 1, ox = 0; if (t.st === 1) ox = Math.sin(m.t * 50 + t.c) * 2.5; if (t.st === 3) s = 1 - t.t / 0.6 * 0.3;
      const pad = 4 + (1 - s) * 30, w = this.T - pad * 2;
      g.fillStyle = '#4a3a2e'; g.fillRect(x + pad + ox, y + pad + 8, w, w);
      const dark = (t.c + t.r) % 2; g.fillStyle = t.st === 1 ? `rgb(${170 + Math.sin(m.t * 20) * 40},110,70)` : dark ? '#c8b088' : '#d8c09a'; g.fillRect(x + pad + ox, y + pad, w, w);
      g.strokeStyle = 'rgba(80,60,40,0.5)'; g.lineWidth = 2; g.strokeRect(x + pad + ox + 6, y + pad + 6, w - 12, w - 12);
      if (t.st === 1) { g.strokeStyle = '#ff6a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 20, y + 14); g.lineTo(x + 44, y + 40); g.lineTo(x + 34, y + 60); g.moveTo(x + 44, y + 40); g.lineTo(x + 70, y + 46); g.stroke(); MGH.glow(g, x + this.T / 2, y + this.T / 2, 40, 'rgba(255,90,30,0.35)'); }
    });
    const ents = [];
    S.gems.forEach(gm => ents.push({ y: gm.y, f: () => MGH.gem(g, gm.x, gm.y - 8 + Math.sin(gm.t * 3) * 3, gm.gold ? 15 : 11, gm.gold ? '#ffd34d' : '#7cf06a', gm.t) }));
    S.b.forEach((b, i) => ents.push({ y: b.y, f: () => { if (b.fall > 0) { const k = Math.min(1, b.fall / 0.6); g.save(); g.globalAlpha = 1 - k; g.translate(b.x, b.y); g.scale(1 - k * 0.6, 1 - k * 0.6); g.translate(-b.x, -b.y); MGH.drawBody(g, b, m.players[i], '', 'scared'); g.restore(); return; } MGH.shadow(g, b.x, b.y + 26, 18 * (1 - b.z / 300)); const yy = b.y; b.y -= b.z; MGH.drawBody(g, b, m.players[i], '', b.z > 0 ? 'cheer' : null); if (FIN.leader(S) === i) FIN.crown(g, b.x, b.y - 80, m.t); b.y = yy; } }));
    P27.sortDraw(ents);
    MGH.motes(g, m.t, 'rgba(255,170,60,0.8)', 30, 60, 2.5);
    FIN.lights(g, m, S); FIN.banner(g, m, S); FIN.countdown(g, m);
  },
});

// ======================================================================== 9. HAUNTED LIGHTS
FIN.def({
  id: 'fin_haunt', name: 'Haunted Lights', controls: 'Move + A to flash',
  rows: [['stick', 'Explore with your lantern'], ['a', 'Lantern FLASH (scares ghosts, stuns rivals)']],
  how: 'Lights out in the haunted hall! You only see what your lantern lights. Collect soul orbs (golden candles = 3). Ghosts drift about — touch one and you lose 2. Press A to FLASH: it scares ghosts away and dazzles nearby rivals (it takes a few seconds to recharge). ACT 3: a giant ghost hunts the leader — orbs count double!',
  wins: 'Most orbs.',
  ACTS: [{ n: '🕯️ Lights Out', tip: 'Find the glowing orbs in the dark' }, { n: '👻 Ghost Party', tip: 'More ghosts — FLASH (A) scares them' }, { n: '💀 The Big Boo', tip: 'A giant ghost hunts the leader — orbs ×2!' }],
  init(m, S) {
    S.b = FIN2.bodies(m); S.b.forEach(b => { b.flash = 0; });
    S.pts = [0, 0, 0, 0]; S.orbs = []; for (let k = 0; k < 9; k++) this.orb(S); S.ghosts = []; for (let k = 0; k < 3; k++) this.ghost(S); S.big = null; S.flashes = [];
    S.dark = document.createElement('canvas'); S.dark.width = 640; S.dark.height = 360;
  },
  orb(S) { S.orbs.push({ x: R.range(80, 1200), y: R.range(150, 690), gold: Math.random() < 0.15, t: R.range(0, 6) }); },
  ghost(S) { S.ghosts.push({ x: R.range(100, 1180), y: R.range(160, 680), vx: R.range(-60, 60), vy: R.range(-40, 40), scare: 0, t: R.range(0, 6) }); },
  update(m, S, dt) {
    const act = FIN.acts(m, S, dt, this.ACTS), mul = FIN.mult(S);
    while (S.ghosts.length < [3, 5, 4][act]) this.ghost(S);
    if (act === 2 && !S.big) S.big = { x: 640, y: 120, t: 0 };
    S.b.forEach((b, i) => {
      b.flash -= dt; if (FIN2.move(m, S, i, dt, { noDash: true, maxV: 300 }));
      if (b.stun <= 0 && m.pressed(i, 'a') && b.flash <= 0) { b.flash = 4; S.flashes.push({ x: b.x, y: b.y, t: 0, i }); Sfx.tone(1200, 0.2, 'sine', 0.05, -600); S.ghosts.forEach(G => { const d = Math.hypot(G.x - b.x, G.y - b.y); if (d < 260) { G.scare = 2.5; G.vx = (G.x - b.x) / (d || 1) * 300; G.vy = (G.y - b.y) / (d || 1) * 300; } }); if (S.big && Math.hypot(S.big.x - b.x, S.big.y - b.y) < 300) S.big.stun = 1.5; S.b.forEach((o, j) => { if (j !== i && Math.hypot(o.x - b.x, o.y - b.y) < 200 && o.stun <= 0) { o.stun = 1; MGH.pop('dazzled!', o.x, o.y - 70, '#fff6b0', 18); } }); }
      MGH.integrate(b, dt, 30, 120, 1250, 710);
      S.orbs = S.orbs.filter(o => { if (Math.hypot(o.x - b.x, o.y - b.y) < 34) { const v = (o.gold ? 3 : 1) * mul; S.pts[i] += v; Sfx.coin(); MGH.pop(`+${v}`, o.x, o.y - 20, m.players[i].color, 22); return false; } return true; });
    });
    MGH.collide(S.b, 0.6);
    S.ghosts.forEach(G => { G.t += dt; G.scare -= dt; if (G.scare <= 0) { const tg = MGH.nearest(G, S.b); if (tg) { const d = Math.hypot(tg.x - G.x, tg.y - G.y) || 1; G.vx += (tg.x - G.x) / d * 60 * dt; G.vy += (tg.y - G.y) / d * 60 * dt; } const sp = Math.hypot(G.vx, G.vy), mx = 90 + (S.act || 0) * 20; if (sp > mx) { G.vx *= mx / sp; G.vy *= mx / sp; } } else { G.vx *= 1 - dt; G.vy *= 1 - dt; }
      G.x = clamp(G.x + G.vx * dt, 40, 1240); G.y = clamp(G.y + G.vy * dt, 130, 700);
      if (G.scare <= 0) S.b.forEach((b, i) => { if (b.stun <= 0 && Math.hypot(b.x - G.x, b.y - G.y) < 44) { b.stun = 1; const l = Math.min(2, S.pts[i]); S.pts[i] -= l; MGH.pop(l ? `👻 −${l}` : '👻 boo!', b.x, b.y - 70, '#c8e0ff', 22); G.scare = 1.5; G.vx = -G.vx * 3; G.vy = -G.vy * 3; Sfx.tone(300, 0.4, 'sine', 0.05, -200); } }); });
    if (S.big) { const B = S.big; B.t += dt; B.stun = (B.stun || 0) - dt; const lead = FIN.leader(S), tg = lead >= 0 ? S.b[lead] : S.b[Math.floor(m.t / 6) % 4]; if (B.stun <= 0) { const d = Math.hypot(tg.x - B.x, tg.y - B.y) || 1; B.x += (tg.x - B.x) / d * 95 * dt; B.y += (tg.y - B.y) / d * 95 * dt; }
      S.b.forEach((b, i) => { if (B.stun <= 0 && b.stun <= 0 && Math.hypot(b.x - B.x, b.y - B.y) < 80) { b.stun = 1.2; const l = Math.min(3, S.pts[i]); S.pts[i] -= l; MGH.pop(l ? `💀 −${l}` : '💀', b.x, b.y - 70, '#c8e0ff', 26); B.stun = 1; MGH.shake(5); } }); }
    S.flashes = S.flashes.filter(f => (f.t += dt) < 0.5);
    S.orbs.forEach(o => o.t += dt); S.orbT = (S.orbT || 0) - dt; if (S.orbT <= 0 && S.orbs.length < 8) { S.orbT = 0.7; this.orb(S); }
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.stun > 0) return;
    let best = null, bs = -1e9; S.orbs.forEach(o => { const s = (o.gold ? 200 : 80) - Math.hypot(o.x - b.x, o.y - b.y) - S.ghosts.some(G => G.scare <= 0 && Math.hypot(G.x - o.x, G.y - o.y) < 80) * 200; if (s > bs) { bs = s; best = o; } });
    if (best) FIN.to(v, b, best.x, best.y);
    let threat = false; S.ghosts.forEach(G => { if (G.scare <= 0 && FIN2.away(v, b, G.x, G.y, 110)) threat = true; }); if (S.big && S.big.stun <= 0 && FIN2.away(v, b, S.big.x, S.big.y, 200)) threat = true;
    if (threat && b.flash <= 0 && Math.random() < 0.2) v.a = true;
  },
  hud(m, S, i) { return FIN.hud(S, i, S.b[i].flash <= 0 ? ' · 💡' : ''); },
  draw(m, S, g) {
    FIN.stadium(g, m, S, () => {
      // haunted hall: checkered marble, carpet, portraits
      for (let x = 0; x < 1280; x += 80) for (let y = 102; y < 720; y += 80) { g.fillStyle = ((x + y) / 80) % 2 ? '#3a3050' : '#4a4060'; g.fillRect(x, y, 80, 80); }
      g.fillStyle = '#7a1a2a'; g.fillRect(560, 102, 160, 618); g.fillStyle = '#c8a040'; g.fillRect(560, 102, 6, 618); g.fillRect(714, 102, 6, 618);
      [[120, 180], [1160, 180], [120, 560], [1160, 560]].forEach(([x, y]) => { g.fillStyle = '#c8a040'; g.fillRect(x - 40, y - 50, 80, 100); g.fillStyle = '#2a2040'; g.fillRect(x - 32, y - 42, 64, 84); MGH.text(g, '🖼️', x, y + 12, 34, '#fff', 'center'); });
    });
    const ents = [];
    S.orbs.forEach(o => ents.push({ y: o.y, f: () => { if (o.gold) { MGH.glow(g, o.x, o.y - 14, 30, 'rgba(255,200,90,0.8)'); g.fillStyle = '#f0e8d0'; g.fillRect(o.x - 6, o.y - 16, 12, 22); g.fillStyle = '#ffd34d'; g.beginPath(); g.ellipse(o.x, o.y - 22 + Math.sin(o.t * 12), 4, 8, 0, 0, 7); g.fill(); } else { MGH.glow(g, o.x, o.y - 10 + Math.sin(o.t * 3) * 4, 22, 'rgba(140,240,255,0.9)'); g.fillStyle = '#e8ffff'; g.beginPath(); g.arc(o.x, o.y - 10 + Math.sin(o.t * 3) * 4, 6, 0, 7); g.fill(); } } }));
    S.b.forEach((b, i) => ents.push({ y: b.y, f: () => { FIN.body(g, m, S, i, b, '', b.stun > 0 ? 'scared' : 'nervous'); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(b.x + 22, b.y - 18, 6, 0, 7); g.fill(); } }));
    S.ghosts.forEach(G => ents.push({ y: G.y + 20, f: () => this.ghostArt(g, G.x, G.y, 1, G.t, G.scare > 0) }));
    P27.sortDraw(ents);
    if (S.big) this.ghostArt(g, S.big.x, S.big.y, 2.4, S.big.t, S.big.stun > 0, true);
    // darkness with each lantern cut out (rendered at half size and scaled up)
    const D = S.dark, d = D.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 640, 360); d.fillStyle = `rgba(4,2,16,${0.93})`; d.fillRect(0, 51, 640, 309);
    d.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a = 1) => { const gr = d.createRadialGradient(x / 2, y / 2, 0, x / 2, y / 2, r / 2); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.6, `rgba(0,0,0,${a * 0.85})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x / 2, y / 2, r / 2, 0, 7); d.fill(); };
    S.b.forEach(b => hole(b.x, b.y - 20, 170 + Math.sin(m.t * 9 + b.x) * 6));
    S.orbs.forEach(o => hole(o.x, o.y, 60, 0.6));
    S.flashes.forEach(f => hole(f.x, f.y, 300 + f.t * 600, 1 - f.t * 2));
    if (Math.sin(m.t * 0.7) > 0.985) hole(640, 400, 1600, 0.8); // lightning flicker through the windows
    g.drawImage(D, 0, 0, 1280, 720);
    // ghosts glow faintly through the dark
    S.ghosts.forEach(G => MGH.glow(g, G.x, G.y, 40, 'rgba(180,220,255,0.25)'));
    S.flashes.forEach(f => MGH.glow(g, f.x, f.y, 260 * (1 - f.t * 2), 'rgba(255,250,210,0.6)'));
    FIN.banner(g, m, S); FIN.countdown(g, m);
  },
  ghostArt(g, x, y, s, t, scared, big) {
    g.save(); g.translate(x, y + Math.sin(t * 3) * 6); g.scale(s, s); g.globalAlpha = scared ? 0.45 : 0.85;
    g.fillStyle = big ? '#d8d0ff' : '#eef4ff'; g.beginPath(); g.arc(0, -10, 22, Math.PI, 0); g.lineTo(22, 18); for (let k = 0; k < 4; k++) g.quadraticCurveTo(16 - k * 11, 26 + Math.sin(t * 8 + k) * 4, 11 - k * 11, 18); g.closePath(); g.fill();
    g.fillStyle = '#1a1030'; if (scared) { g.beginPath(); g.arc(-8, -12, 3, 0, 7); g.arc(8, -12, 3, 0, 7); g.fill(); g.strokeStyle = '#1a1030'; g.lineWidth = 2; g.beginPath(); g.moveTo(-8, 2); for (let k = 0; k < 4; k++) g.lineTo(-8 + k * 5 + 2.5, k % 2 ? 2 : 6); g.stroke(); }
    else { g.beginPath(); g.ellipse(-8, -12, 4, 6, 0, 0, 7); g.ellipse(8, -12, 4, 6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 4, 5, 7, 0, 0, 7); g.fill(); }
    if (big) { g.fillStyle = '#ff4a6a'; g.beginPath(); g.arc(-8, -12, 1.6, 0, 7); g.arc(8, -12, 1.6, 0, 7); g.fill(); }
    g.restore();
  },
});

// ======================================================================== 10. ICE RINK RUMBLE
FIN.def({
  id: 'fin_ice', name: 'Ice Rink Rumble', controls: 'Skate + A to belly-slide',
  rows: [['stick', 'Skate (it\'s slippery!)'], ['a', 'Belly-slide shove']],
  how: 'Slippery ice! Skate around catching fish (golden fish = 3). Belly-slide (A) into rivals to knock them flying. Holes in the ice cost 2 if you fall in. ACT 2: cracks spread and new holes open. ACT 3: the rink shrinks from the edges — and fish count double!',
  wins: 'Most fish.',
  ACTS: [{ n: '🐟 Fishing Time', tip: 'Catch the fish — the ice is slippery!' }, { n: '🧊 Cracking Up', tip: 'Cracks become holes — watch your step' }, { n: '❄️ Shrinking Rink', tip: 'The rink shrinks — fish ×2!' }],
  CX: 640, CY: 415,
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(this.CX + Math.cos(i * 1.57 + 0.78) * 260, this.CY + Math.sin(i * 1.57 + 0.78) * 170, 22), { cd: 0, slide: 0, stun: 0, fall: 0 }));
    S.pts = [0, 0, 0, 0]; S.fish = []; for (let k = 0; k < 7; k++) this.fishy(S); S.holes = [{ x: 380, y: 300, r: 46 }, { x: 900, y: 540, r: 46 }]; S.cracks = []; S.crT = 2; S.k = 1;
  },
  rx(S) { return 560 * S.k; }, ry(S) { return 280 * S.k; },
  inRink(S, x, y, pad = 0) { return Math.pow((x - this.CX) / (this.rx(S) - pad), 2) + Math.pow((y - this.CY) / (this.ry(S) - pad), 2) < 1; },
  fishy(S) { for (let q = 0; q < 20; q++) { const a = R.range(0, 7), r = Math.sqrt(Math.random()) * 0.85, x = this.CX + Math.cos(a) * r * this.rx(S), y = this.CY + Math.sin(a) * r * this.ry(S); if (!S.holes || S.holes.every(h => Math.hypot(h.x - x, h.y - y) > h.r + 30)) { S.fish.push({ x, y, gold: Math.random() < 0.15, t: R.range(0, 6) }); return; } } },
  update(m, S, dt) {
    const act = FIN.acts(m, S, dt, this.ACTS), mul = FIN.mult(S);
    if (act >= 1) { S.crT -= dt; if (S.crT <= 0 && S.holes.length + S.cracks.length < 7) { S.crT = act === 2 ? 3.5 : 2.6; const a = R.range(0, 7), r = Math.sqrt(Math.random()) * 0.8; S.cracks.push({ x: this.CX + Math.cos(a) * r * this.rx(S), y: this.CY + Math.sin(a) * r * this.ry(S), t: 0 }); } }
    S.cracks = S.cracks.filter(c => { c.t += dt; if (c.t >= 2.2) { S.holes.push({ x: c.x, y: c.y, r: 0, grow: 44 }); Sfx.tone(300, 0.3, 'triangle', 0.05, -150); return false; } return true; });
    S.holes.forEach(h => { if (h.grow && h.r < h.grow) h.r = Math.min(h.grow, h.r + 90 * dt); });
    if (act === 2) S.k = Math.max(0.6, 1 - S.actT / 22 * 0.4);
    S.fish = S.fish.filter(f => this.inRink(S, f.x, f.y, 20) && S.holes.every(h => Math.hypot(h.x - f.x, h.y - f.y) > h.r));
    S.b.forEach((b, i) => {
      b.cd -= dt; b.slide -= dt; b.stun -= dt;
      if (b.fall > 0) { b.fall += dt; if (b.fall > 1.3) { b.fall = 0; b.x = this.CX + R.range(-80, 80); b.y = this.CY + R.range(-40, 40); b.vx = b.vy = 0; b.stun = 0.3; } return; }
      const ax = b.stun > 0 || b.slide > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 700, b.slide > 0 ? 700 : 360, 0.5);
      if (b.stun <= 0 && b.slide <= 0 && m.pressed(i, 'a') && b.cd <= 0) { b.cd = 1.5; b.slide = 0.6; b.vx = b.face.x * 560; b.vy = b.face.y * 560; Sfx.whoosh(); }
      b.x += b.vx * dt; b.y += b.vy * dt;
      const inHole = S.holes.some(h => Math.hypot(h.x - b.x, h.y - b.y) < h.r - 8);
      if (!this.inRink(S, b.x, b.y) || inHole) { b.fall = 0.001; const l = Math.min(2, S.pts[i]); S.pts[i] -= l; MGH.pop(l ? `💦 −${l}` : '💦', b.x, b.y - 60, '#8ad8ff', 24); Sfx.whoosh(false); MGH.burst(b.x, b.y, ['#bff4ff', '#fff'], 16); if (b.lastHit !== undefined && m.t - b.lastHitT < 2 && b.lastHit !== i) { S.pts[b.lastHit] += 2 * mul; MGH.pop(`+${2 * mul} splash!`, S.b[b.lastHit].x, S.b[b.lastHit].y - 70, m.players[b.lastHit].color, 20); } }
      S.fish = S.fish.filter(f => { if (Math.hypot(f.x - b.x, f.y - b.y) < 34) { const v = (f.gold ? 3 : 1) * mul; S.pts[i] += v; Sfx.coin(); MGH.pop(`+${v}`, f.x, f.y - 20, m.players[i].color, 22); return false; } return true; });
    });
    // shoves: a sliding body knocks others flying
    S.b.forEach((A, i) => { if (A.slide <= 0 || A.fall) return; S.b.forEach((B, j) => { if (i === j || B.fall || B.stun > 0) return; const d = Math.hypot(B.x - A.x, B.y - A.y); if (d < 50) { const nx = (B.x - A.x) / (d || 1), ny = (B.y - A.y) / (d || 1); B.vx += nx * 520; B.vy += ny * 520; B.stun = 0.5; B.lastHit = i; B.lastHitT = m.t; A.slide = 0; A.vx *= 0.3; A.vy *= 0.3; Sfx.punch(); MGH.shake(4); } }); });
    MGH.collide(S.b.filter(b => !b.fall), 1.1);
    S.fish.forEach(f => f.t += dt); while (S.fish.length < 7) this.fishy(S);
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.fall || b.stun > 0 || b.slide > 0) return;
    let best = null, bs = -1e9; S.fish.forEach(f => { const s = (f.gold ? 200 : 80) - Math.hypot(f.x - b.x, f.y - b.y); if (s > bs) { bs = s; best = f; } });
    // aim with momentum: steer toward (target - velocity * lookahead)
    if (best) { const tx = best.x - b.vx * 0.5, ty = best.y - b.vy * 0.5; FIN.to(v, b, tx, ty); }
    S.holes.forEach(h => { const px = b.x + b.vx * 0.5, py = b.y + b.vy * 0.5, d = Math.hypot(px - h.x, py - h.y); if (d < h.r + 50) { v.ax = (px - h.x) / (d || 1); v.ay = (py - h.y) / (d || 1); } });
    if (!this.inRink(S, b.x + b.vx * 0.6, b.y + b.vy * 0.6, 40)) FIN.to(v, b, this.CX, this.CY);
    const o = S.b.find((q, j) => j !== i && !q.fall && Math.hypot(q.x - b.x, q.y - b.y) < 150 && !this.inRink(S, q.x + (q.x - b.x), q.y + (q.y - b.y), 0));
    if (o && b.cd <= 0) { const d = Math.hypot(o.x - b.x, o.y - b.y) || 1; b.face = { x: (o.x - b.x) / d, y: (o.y - b.y) / d }; v.a = true; }
  },
  draw(m, S, g) {
    FIN.stadium(g, m, S, () => {
      g.fillStyle = MGH.grad(g, 100, 720, ['#0a3a6a', '#062a52']); g.fillRect(0, 102, 1280, 618);
      for (let k = 0; k < 30; k++) { const x = (k * 97 + m.t * 20) % 1300 - 10, y = 120 + (k * 61) % 590; g.strokeStyle = 'rgba(160,220,255,0.15)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      const rx = this.rx(S), ry = this.ry(S);
      g.fillStyle = '#d8f0ff'; g.beginPath(); g.ellipse(this.CX, this.CY + 10, rx + 6, ry + 8, 0, 0, 7); g.fill();
      const gr = g.createRadialGradient(this.CX - 120, this.CY - 80, 40, this.CX, this.CY, rx); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#b8e4ff'); g.fillStyle = gr; g.beginPath(); g.ellipse(this.CX, this.CY, rx, ry, 0, 0, 7); g.fill();
      g.save(); g.beginPath(); g.ellipse(this.CX, this.CY, rx, ry, 0, 0, 7); g.clip();
      g.strokeStyle = 'rgba(120,180,230,0.35)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(this.CX + MGH.hash(k) * 800 - 400, this.CY + MGH.hash(k + 3) * 400 - 200, 40 + MGH.hash(k + 6) * 80, MGH.hash(k + 8) * 6, MGH.hash(k + 8) * 6 + 2); g.stroke(); }
      g.strokeStyle = 'rgba(232,60,60,0.5)'; g.lineWidth = 4; g.beginPath(); g.moveTo(this.CX, this.CY - ry); g.lineTo(this.CX, this.CY + ry); g.stroke(); g.beginPath(); g.arc(this.CX, this.CY, 60, 0, 7); g.stroke();
      g.restore();
    });
    S.cracks.forEach(c => { const k = c.t / 2.2; g.strokeStyle = `rgba(60,120,180,${0.4 + k * 0.5})`; g.lineWidth = 2 + k * 2; for (let q = 0; q < 6; q++) { const a = q * 1.05 + MGH.hash(c.x) * 2, L = 20 + k * 40; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x + Math.cos(a) * L * 0.5 + 6, c.y + Math.sin(a) * L * 0.3); g.lineTo(c.x + Math.cos(a) * L, c.y + Math.sin(a) * L * 0.6); g.stroke(); } });
    S.holes.forEach(h => { g.fillStyle = '#0a3a6a'; g.beginPath(); g.ellipse(h.x, h.y, h.r, h.r * 0.62, 0, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.fillStyle = 'rgba(120,200,255,0.4)'; g.beginPath(); g.ellipse(h.x + Math.sin(m.t * 2) * 6, h.y, h.r * 0.5, h.r * 0.2, 0, 0, 7); g.fill(); });
    const ents = [];
    S.fish.forEach(f => ents.push({ y: f.y, f: () => { const fl = Math.sin(f.t * 10) * 0.3; g.save(); g.translate(f.x, f.y); g.rotate(fl); g.fillStyle = f.gold ? '#ffd34d' : '#ff8a5a'; g.beginPath(); g.ellipse(0, 0, 16, 9, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-14, 0); g.lineTo(-26, -8); g.lineTo(-26, 8); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(8, -2, 2, 0, 7); g.fill(); if (f.gold) MGH.glow(g, 0, 0, 26, 'rgba(255,220,90,0.6)'); g.restore(); } }));
    S.b.forEach((b, i) => ents.push({ y: b.y, f: () => { if (b.fall > 0) { const k = Math.min(1, b.fall / 0.5); g.save(); g.globalAlpha = 1 - k; g.translate(b.x, b.y + k * 20); g.scale(1 - k * 0.5, 1 - k * 0.5); g.translate(-b.x, -b.y); MGH.drawBody(g, b, m.players[i], '', 'shock'); g.restore(); return; } if (b.slide > 0) { MGH.shadow(g, b.x, b.y + 10, 30); g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2); Char.draw(g, 0, 0, 26, m.players[i].el.id, m.players[i].color, { mood: 'determined', noFeet: true, seed: i * 1.7 }); g.restore(); return; } FIN.body(g, m, S, i, b, '', b.stun > 0 ? 'dizzy' : null); } }));
    P27.sortDraw(ents);
    MGH.falling(g, m.t, 30, (x, y) => { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }, 40, 30);
    FIN.lights(g, m, S); FIN.banner(g, m, S); FIN.countdown(g, m);
  },
});
