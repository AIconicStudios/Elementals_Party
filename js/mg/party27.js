'use strict';
// Lasso Loop, Tether Trip, Echo Run, Sleepwalkers and Crate Shove: five run-around movement games

// bots: steer seat i's input towards (x, y); returns the distance left
const P27 = {
  to(v, b, x, y, slow = 0) { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (d > 6) { const k = slow && d < slow ? d / slow : 1; v.ax = dx / d * k; v.ay = dy / d * k; } else { v.ax = v.ay = 0; } return d; },
  inPoly(x, y, P) { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const A = P[a], B = P[b]; if ((A.y > y) !== (B.y > y) && x < (B.x - A.x) * (y - A.y) / (B.y - A.y) + A.x) c = !c; } return c; },
  segD(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)); return { d: Math.hypot(px - ax - dx * t, py - ay - dy * t), t }; },
  star(g, x, y, r, col, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.stroke(); g.restore(); },
  gem(g, x, y, r, col) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, y + r * 0.9, r * 0.8, r * 0.25, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.8, y - r * 0.2); g.lineTo(x, y + r * 0.8); g.lineTo(x - r * 0.8, y - r * 0.2); g.closePath(); g.fillStyle = col; g.fill(); g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.35, y - r * 0.2); g.lineTo(x - r * 0.35, y - r * 0.2); g.closePath(); g.fill(); },
  sortDraw(list) { list.sort((a, b) => a.y - b.y).forEach(e => e.f()); },
};

// ======================================================================== LASSO LOOP
MG.def({
  id: 'lassoloop', name: 'Lasso Loop', type: 'Arena', controls: 'Move', dur: 60,
  rows: [['stick', 'Run — your rope trails behind you']],
  how: 'Your lasso rope trails behind you as you run. Run in a circle and cross your own rope to close the loop — every star inside is yours! Gold stars are worth 3, but a skull caught in the loop costs 2. Rivals caught inside get dizzy. If a rival runs through your rope, it snaps!',
  wins: 'Most stars after 60 seconds.',
  X0: 50, X1: 1230, Y0: 100, Y1: 700, SEG: 12, MAX: 110,
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(260 + i * 250, 400, 22), { trail: [], stun: 0, dist: 0 }));
    S.pts = [0, 0, 0, 0]; S.items = []; S.flash = [];
    S.bot = [0, 1, 2, 3].map(() => ({ cx: 640, cy: 400, a: 0, dir: R.pick([-1, 1]), rad: R.range(70, 100), t: 0 }));
    for (let k = 0; k < 16; k++) this.spawn(S);
  },
  spawn(S) { const r = Math.random(); S.items.push({ x: R.range(this.X0 + 40, this.X1 - 40), y: R.range(this.Y0 + 40, this.Y1 - 40), kind: r < 0.14 ? 'skull' : r < 0.26 ? 'gold' : 'star', vx: R.range(-14, 14), vy: R.range(-14, 14), t: 0, sp: R.range(0, 6) }); },
  update(m, S, dt) {
    S.items.forEach(it => { it.t += dt; it.x += it.vx * dt; it.y += it.vy * dt; if (it.x < this.X0 + 30 || it.x > this.X1 - 30) it.vx *= -1; if (it.y < this.Y0 + 30 || it.y > this.Y1 - 30) it.vy *= -1; });
    S.flash = S.flash.filter(f => (f.t -= dt) > 0);
    S.b.forEach((b, i) => {
      if (b.stun > 0) { b.stun -= dt; b.vx *= 0.9; b.vy *= 0.9; }
      const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2000, 330); MGH.integrate(b, dt, this.X0, this.Y0, this.X1, this.Y1);
      // lay rope every SEG pixels
      const T = b.trail, last = T[T.length - 1];
      if (!last || Math.hypot(b.x - last.x, b.y - last.y) >= this.SEG) { T.push({ x: b.x, y: b.y }); if (T.length > this.MAX) T.shift(); }
      // closed a loop? (head touches an older part of its own rope)
      for (let k = 0; k < T.length - 14; k++) if (Math.hypot(b.x - T[k].x, b.y - T[k].y) < 16) { this.close(m, S, i, T.slice(k)); b.trail = []; break; }
    });
    MGH.collide(S.b, 0.8);
    // running through a rival's rope snaps it
    S.b.forEach((b, i) => S.b.forEach((o, j) => { if (i === j || o.trail.length < 4) return; const T = o.trail; for (let k = 0; k < T.length - 3; k += 2) if (Math.hypot(b.x - T[k].x, b.y - T[k].y) < 14) { o.trail = T.slice(k + 2); MGH.pop('snap!', T[k].x, T[k].y - 20, '#ffd0d0', 20); Sfx.tone(300, 0.08, 'sawtooth', 0.04, -150); break; } }));
  },
  close(m, S, i, poly) {
    let gain = 0, caught = 0;
    S.items = S.items.filter(it => { if (!P27.inPoly(it.x, it.y, poly)) return true; const v = it.kind === 'gold' ? 3 : it.kind === 'skull' ? -2 : 1; gain += v; caught++; MGH.pop(v > 0 ? `+${v}` : `${v}`, it.x, it.y - 10, v > 0 ? m.players[i].color : '#ff7a7a', 22); MGH.burst(it.x, it.y, v > 0 ? ['#ffe680', '#fff'] : ['#888', '#444'], 8); return false; });
    S.b.forEach((o, j) => { if (j !== i && P27.inPoly(o.x, o.y, poly) && o.stun <= 0) { o.stun = 1.2; o.trail = []; MGH.pop('dizzy!', o.x, o.y - 70, '#fff', 20); } });
    if (caught) { S.pts[i] = Math.max(0, S.pts[i] + gain); S.flash.push({ poly, col: m.players[i].color, t: 0.6 }); Sfx.tone(gain >= 0 ? 880 : 220, 0.15, 'triangle', 0.06, gain >= 0 ? 400 : -100); }
    while (S.items.length < 16) this.spawn(S);
    S.bot[i].t = 0;
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i], B = S.bot[i]; v.a = false; if (b.stun > 0) { v.ax = v.ay = 0; return; }
    B.t += dt;
    // pick a new centre: a good star with no skull near it
    if (B.t < dt * 1.5 || B.t > 4) {
      let best = null, bs = -Infinity;
      S.items.forEach(it => { if (it.kind === 'skull') return; let s = (it.kind === 'gold' ? 260 : 120) - Math.hypot(it.x - b.x, it.y - b.y) * 0.4; S.items.forEach(o => { const d = Math.hypot(o.x - it.x, o.y - it.y); if (d < 110) s += o.kind === 'skull' ? -220 : o.kind === 'gold' ? 90 : 50; }); if (s > bs) { bs = s; best = it; } });
      if (best) { B.cx = best.x; B.cy = best.y; B.a = Math.atan2(b.y - best.y, b.x - best.x); B.rad = R.range(70, 100); B.t = dt * 2; b.trail = b.trail.slice(-2); }
    }
    B.a += B.dir * dt * 300 / B.rad;
    const tx = clamp(B.cx + Math.cos(B.a + B.dir * 0.6) * B.rad, this.X0 + 25, this.X1 - 25), ty = clamp(B.cy + Math.sin(B.a + B.dir * 0.6) * B.rad, this.Y0 + 25, this.Y1 - 25);
    P27.to(v, b, tx, ty);
  },
  score(m, S) { return S.pts.slice(); },
  fmt(s) { return `${s} ★`; },
  hud(m, S, i) { return `★ ${S.pts[i]}`; },
  draw(m, S, g) {
    // a summer meadow with a wooden ranch fence
    g.fillStyle = MGH.grad(g, 40, 720, ['#8fd86a', '#5fb84a', '#3f9a3a']); g.fillRect(0, 40, 1280, 680);
    for (let k = 0; k < 140; k++) { const x = MGH.hash(k) * 1280, y = 100 + MGH.hash(k + 50) * 600; g.fillStyle = k % 7 === 0 ? '#ffe680' : k % 5 === 0 ? '#ffffff' : 'rgba(30,90,30,0.35)'; if (k % 7 === 0 || k % 5 === 0) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } else { g.fillRect(x, y, 2, 7); g.fillRect(x + 4, y + 2, 2, 5); } }
    g.fillStyle = '#8a5a30'; g.fillRect(0, 72, 1280, 8); g.fillRect(0, 92, 1280, 8); for (let x = 20; x < 1280; x += 90) { g.fillStyle = '#6a4020'; g.fillRect(x, 60, 12, 46); g.fillStyle = '#9a6a3a'; g.fillRect(x, 60, 12, 4); }
    S.flash.forEach(f => { g.save(); g.globalAlpha = f.t / 0.6 * 0.5; g.fillStyle = f.col; g.beginPath(); f.poly.forEach((p, k) => k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); g.fill(); g.restore(); });
    // items
    S.items.forEach(it => { const bob = Math.sin(it.t * 3 + it.sp) * 4;
      if (it.kind === 'skull') { MGH.shadow(g, it.x, it.y + 14, 13); g.font = '30px "Segoe UI Emoji", Georgia'; g.textAlign = 'center'; g.fillText('💀', it.x, it.y + 10 + bob); }
      else { MGH.shadow(g, it.x, it.y + 16, 12); if (it.kind === 'gold') MGH.glow(g, it.x, it.y + bob, 34, 'rgba(255,220,80,0.6)'); P27.star(g, it.x, it.y + bob, it.kind === 'gold' ? 18 : 14, it.kind === 'gold' ? '#ffcc22' : '#fff6b0', Math.sin(it.t + it.sp) * 0.3); } });
    // ropes
    S.b.forEach((b, i) => { const T = b.trail; if (T.length < 2) return; const col = m.players[i].color;
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 7; g.beginPath(); T.forEach((p, k) => k ? g.lineTo(p.x, p.y + 4) : g.moveTo(p.x, p.y + 4)); g.lineTo(b.x, b.y + 4); g.stroke();
      g.strokeStyle = '#d8b878'; g.lineWidth = 6; g.beginPath(); T.forEach((p, k) => k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.lineTo(b.x, b.y); g.stroke();
      g.strokeStyle = col; g.lineWidth = 3; g.setLineDash([8, 7]); g.beginPath(); T.forEach((p, k) => k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]);
      // the rope end (where a loop closes) glows
      if (T.length > 14) MGH.glow(g, T[0].x, T[0].y, 16, 'rgba(255,255,255,0.5)'); });
    P27.sortDraw(S.b.map((b, i) => ({ y: b.y, f: () => { MGH.shadow(g, b.x, b.y + 30, 20); MGH.drawBody(g, b, m.players[i], '', b.stun > 0 ? 'dizzy' : null); } })));
  },
});

// ======================================================================== TETHER TRIP
MG.def({
  id: 'tethertrip', name: 'Tether Trip', type: 'Team', mode: '2v2', controls: 'Move', dur: 75,
  rows: [['stick', 'Run — you are roped to your teammate']],
  how: 'You and your teammate are tied together with a long rope! Run over apples to pick them up (carry up to 5), then bring them to your team\'s basket. Sweep your rope through a rival to trip them — they drop everything they carry. Work together: one runs, one swings the rope!',
  wins: 'The team with more apples in its basket.',
  X0: 40, X1: 1240, Y0: 100, Y1: 700, LEN: 250,
  init(m, S) {
    const k = [0, 0];
    S.b = m.players.map((p, i) => { const t = m.teamOf(i), j = k[t]++; return Object.assign(MGH.body(t ? 1040 : 240, 300 + j * 220, 22), { carry: 0, stun: 0, safe: 0 }); });
    S.bank = [0, 0]; S.apples = []; for (let n = 0; n < 12; n++) this.spawn(S);
    S.prev = {}; S.bot = [0, 1, 2, 3].map(() => ({ role: 0, t: 0 }));
  },
  spawn(S) { S.apples.push({ x: R.range(260, 1020), y: R.range(140, 670), gold: Math.random() < 0.12, t: 0 }); },
  basket(t) { return { x: t ? 1180 : 100, y: 400 }; },
  mate(m, i) { return m.mates(i)[0]; },
  update(m, S, dt) {
    S.b.forEach((b, i) => {
      b.safe -= dt; if (b.stun > 0) { b.stun -= dt; b.vx *= 0.88; b.vy *= 0.88; }
      const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 1900, 320 - b.carry * 12);
    });
    // the rope: a spring that only pulls when stretched past its length
    [0, 1].forEach(t => { const pr = [0, 1, 2, 3].filter(i => m.teamOf(i) === t); if (pr.length < 2) return; const A = S.b[pr[0]], B = S.b[pr[1]], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1;
      if (d > this.LEN) { const f = (d - this.LEN) * 9 * dt, nx = dx / d, ny = dy / d; A.vx += nx * f * 60; A.vy += ny * f * 60; B.vx -= nx * f * 60; B.vy -= ny * f * 60; const o = (d - this.LEN) * 0.3; A.x += nx * o; A.y += ny * o; B.x -= nx * o; B.y -= ny * o; } });
    S.b.forEach(b => MGH.integrate(b, dt, this.X0, this.Y0, this.X1, this.Y1));
    MGH.collide(S.b, 0.7);
    // pick up apples, bank them
    S.b.forEach((b, i) => {
      if (b.stun <= 0) S.apples = S.apples.filter(a => { if (b.carry < 5 && Math.hypot(a.x - b.x, a.y - b.y) < 34) { b.carry += a.gold ? 3 : 1; b.carry = Math.min(b.carry, 7); Sfx.coin(); return false; } return true; });
      const bk = this.basket(m.teamOf(i)); if (b.carry && Math.hypot(b.x - bk.x, b.y - bk.y) < 90) { S.bank[m.teamOf(i)] += b.carry; MGH.pop(`+${b.carry}`, bk.x, bk.y - 70, MG.TEAMC[m.teamOf(i)], 28); b.carry = 0; Sfx.tone(990, 0.12, 'triangle', 0.07); MGH.burst(bk.x, bk.y - 30, ['#ff5a4a', '#8ad84a'], 12); }
    });
    while (S.apples.length < 12) this.spawn(S);
    S.apples.forEach(a => { a.t += dt; });
    // trips: a rival's rope sweeping through you
    [0, 1].forEach(t => { const pr = [0, 1, 2, 3].filter(i => m.teamOf(i) === t); if (pr.length < 2) return; const A = S.b[pr[0]], B = S.b[pr[1]];
      [0, 1, 2, 3].filter(j => m.teamOf(j) !== t).forEach(j => { const o = S.b[j]; if (o.stun > 0 || o.safe > 0) return;
        const q = P27.segD(o.x, o.y, A.x, A.y, B.x, B.y); if (q.d > 20 || q.t < 0.12 || q.t > 0.88) return;
        // the rope must be moving across them
        const rvx = A.vx + (B.vx - A.vx) * q.t - o.vx, rvy = A.vy + (B.vy - A.vy) * q.t - o.vy; if (Math.hypot(rvx, rvy) < 140) return;
        o.stun = 1.4; o.safe = 3; Sfx.thud(); MGH.shake(5); MGH.pop('tripped!', o.x, o.y - 70, '#fff', 22);
        for (let n = 0; n < o.carry; n++) S.apples.push({ x: clamp(o.x + R.range(-70, 70), 120, 1160), y: clamp(o.y + R.range(-70, 70), 130, 680), gold: false, t: 0 });
        o.carry = 0; }); });
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i], t = m.teamOf(i), mi = this.mate(m, i), M = mi !== undefined ? S.b[mi] : null; v.a = false; if (b.stun > 0) { v.ax = v.ay = 0; return; }
    const bk = this.basket(t);
    if (b.carry >= 4 || (b.carry && Math.hypot(b.x - bk.x, b.y - bk.y) < 300)) { P27.to(v, b, bk.x, bk.y); return; }
    // the seat with the lower number collects; the other swings the rope at rivals carrying apples
    const swinger = M && i > mi && !M.stun;
    const foes = [0, 1, 2, 3].filter(j => m.teamOf(j) !== t && S.b[j].stun <= 0 && S.b[j].safe <= 0);
    if (swinger && foes.length) {
      const f = foes.map(j => S.b[j]).sort((a, c) => (c.carry - a.carry) * 200 + Math.hypot(a.x - M.x, a.y - M.y) - Math.hypot(c.x - M.x, c.y - M.y))[0];
      if (Math.hypot(f.x - M.x, f.y - M.y) < this.LEN * 1.4) { const dx = f.x - M.x, dy = f.y - M.y, d = Math.hypot(dx, dy) || 1; P27.to(v, b, f.x + dx / d * 120 - dy / d * 60, f.y + dy / d * 120 + dx / d * 60); return; }
    }
    let best = null, bd = 1e9; S.apples.forEach(a => { const d = Math.hypot(a.x - b.x, a.y - b.y) - (a.gold ? 160 : 0) + (M ? Math.max(0, Math.hypot(a.x - M.x, a.y - M.y) - this.LEN) : 0); if (d < bd) { bd = d; best = a; } });
    if (best) P27.to(v, b, best.x, best.y); else P27.to(v, b, 640, 400);
  },
  score(m, S) { return [0, 1, 2, 3].map(i => S.bank[m.teamOf(i)]); },
  fmt(s) { return `${s} 🍎`; },
  hud(m, S, i) { return `🍎 ${S.b[i].carry} · team ${S.bank[m.teamOf(i)]}`; },
  draw(m, S, g) {
    // an orchard: striped mown grass, trees at the top, two big baskets
    g.fillStyle = '#6cc04a'; g.fillRect(0, 40, 1280, 680);
    for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,60,0,0.06)'; g.fillRect(k * 107, 40, 107, 680); }
    for (let k = 0; k < 11; k++) { const x = 60 + k * 120; g.fillStyle = '#6a4424'; g.fillRect(x - 7, 60, 14, 40); g.fillStyle = '#3f8a34'; g.beginPath(); g.arc(x, 56, 34, 0, 7); g.fill(); g.fillStyle = '#4fa040'; g.beginPath(); g.arc(x - 10, 46, 20, 0, 7); g.fill(); [[-14, 60], [12, 50], [18, 68], [-4, 40]].forEach(([dx, dy]) => { g.fillStyle = '#e8402e'; g.beginPath(); g.arc(x + dx, dy, 5, 0, 7); g.fill(); }); }
    [0, 1].forEach(t => { const bk = this.basket(t); g.fillStyle = MG.TEAMC[t]; g.globalAlpha = 0.18; g.beginPath(); g.arc(bk.x, bk.y, 90, 0, 7); g.fill(); g.globalAlpha = 1;
      MGH.shadow(g, bk.x, bk.y + 40, 60); g.fillStyle = '#a06a30'; g.beginPath(); g.moveTo(bk.x - 56, bk.y - 20); g.lineTo(bk.x + 56, bk.y - 20); g.lineTo(bk.x + 42, bk.y + 40); g.lineTo(bk.x - 42, bk.y + 40); g.closePath(); g.fill();
      g.strokeStyle = '#7a4a1a'; g.lineWidth = 3; for (let y = -10; y < 40; y += 12) { g.beginPath(); g.moveTo(bk.x - 54 + (y + 20) * 0.22, bk.y + y); g.lineTo(bk.x + 54 - (y + 20) * 0.22, bk.y + y); g.stroke(); }
      const n = Math.min(14, S.bank[t]); for (let k = 0; k < n; k++) { g.fillStyle = k % 3 ? '#e8402e' : '#8ad84a'; g.beginPath(); g.arc(bk.x - 40 + (k % 7) * 13, bk.y - 22 - Math.floor(k / 7) * 10, 7, 0, 7); g.fill(); }
      MGH.label(g, `${MG.TEAMN[t]} ${S.bank[t]}`, bk.x, bk.y + 74, 20, MG.TEAMC[t]); });
    S.apples.forEach(a => { const y = a.y + Math.sin(a.t * 3 + a.x) * 2; MGH.shadow(g, a.x, a.y + 12, 10); g.fillStyle = a.gold ? '#ffcc22' : '#e8402e'; g.beginPath(); g.arc(a.x, y, a.gold ? 12 : 10, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(a.x - 3, y - 4, 3, 0, 7); g.fill(); g.fillStyle = '#6a4424'; g.fillRect(a.x - 1, y - 15, 2, 6); g.fillStyle = '#4fa040'; g.beginPath(); g.ellipse(a.x + 5, y - 12, 5, 2.5, 0.5, 0, 7); g.fill(); if (a.gold) MGH.glow(g, a.x, y, 26, 'rgba(255,220,80,0.5)'); });
    // ropes (sagging when slack)
    [0, 1].forEach(t => { const pr = [0, 1, 2, 3].filter(i => m.teamOf(i) === t); if (pr.length < 2) return; const A = S.b[pr[0]], B = S.b[pr[1]], d = Math.hypot(B.x - A.x, B.y - A.y), sag = Math.max(0, this.LEN - d) * 0.35;
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 + sag;
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 6; g.beginPath(); g.moveTo(A.x, A.y + 8); g.quadraticCurveTo(mx, my + 14, B.x, B.y + 8); g.stroke();
      g.strokeStyle = '#e8d098'; g.lineWidth = 5; g.beginPath(); g.moveTo(A.x, A.y); g.quadraticCurveTo(mx, my, B.x, B.y); g.stroke();
      g.strokeStyle = MG.TEAMC[t]; g.lineWidth = 2.5; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(A.x, A.y); g.quadraticCurveTo(mx, my, B.x, B.y); g.stroke(); g.setLineDash([]); });
    P27.sortDraw(S.b.map((b, i) => ({ y: b.y, f: () => { MGH.shadow(g, b.x, b.y + 30, 20); if (b.safe > 0 && b.stun <= 0 && Math.floor(m.t * 10) % 2) g.globalAlpha = 0.55; MGH.drawBody(g, b, m.players[i], '', b.stun > 0 ? 'dizzy' : null, b.carry ? { carry: (gg, x, y, r) => { for (let k = 0; k < Math.min(b.carry, 5); k++) { gg.fillStyle = '#e8402e'; gg.beginPath(); gg.arc(x - 12 + (k % 3) * 12, y + 6 - Math.floor(k / 3) * 10, 7, 0, 7); gg.fill(); } } } : {}); g.globalAlpha = 1; } })));
  },
});

// ======================================================================== ECHO RUN
MG.def({
  id: 'echorun', name: 'Echo Run', type: 'Survival', controls: 'Move', dur: 0,
  rows: [['stick', 'Run — grab coins, dodge the echoes']],
  how: 'Grab as many coins as you can in each short round. But every run is recorded! Next round, glowing echoes of EVERYONE replay their old paths — touch one and you get zapped and lose a coin. Five rounds, and the echoes keep piling up. Plan routes no one has run before!',
  wins: 'Most coins after five rounds.',
  X0: 60, X1: 1220, Y0: 110, Y1: 690, RT: 9, ROUNDS: 5, HZ: 15,
  start: [[200, 200], [1080, 200], [200, 600], [1080, 600]],
  init(m, S) {
    S.b = m.players.map(() => Object.assign(MGH.body(0, 0, 21), { zap: 0, safe: 0 }));
    S.pts = [0, 0, 0, 0]; S.echo = []; S.round = 0; this.next(m, S);
  },
  next(m, S) {
    S.round++; S.ph = 'go'; S.rt = 0; S.rec = [[], [], [], []];
    S.b.forEach((b, i) => { b.x = this.start[i][0]; b.y = this.start[i][1]; b.vx = b.vy = 0; b.zap = 0; b.safe = 1; });
    S.coins = []; for (let k = 0; k < 10; k++) this.coin(S);
  },
  coin(S) { S.coins.push({ x: R.range(this.X0 + 40, this.X1 - 40), y: R.range(this.Y0 + 40, this.Y1 - 40), big: Math.random() < 0.12, t: R.range(0, 6) }); },
  echoAt(e, t) { const f = t * this.HZ, k = Math.floor(f); if (k >= e.path.length - 1) return e.path[e.path.length - 1]; const a = e.path[k], c = e.path[k + 1], u = f - k; return { x: a.x + (c.x - a.x) * u, y: a.y + (c.y - a.y) * u }; },
  update(m, S, dt) {
    S.rt += dt;
    if (S.ph === 'rewind') { if (S.rt > 1.8) { if (S.round >= this.ROUNDS) { S.ph = 'end'; m.finish(S.pts.slice()); } else this.next(m, S); } return; }
    if (S.ph === 'end') return;
    S.b.forEach((b, i) => {
      b.safe -= dt; if (b.zap > 0) { b.zap -= dt; b.vx *= 0.85; b.vy *= 0.85; }
      const ax = b.zap > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2100, 330); MGH.integrate(b, dt, this.X0, this.Y0, this.X1, this.Y1);
      if (S.rec[i].length < S.rt * this.HZ) S.rec[i].push({ x: b.x, y: b.y });
      S.coins = S.coins.filter(c => { if (b.zap <= 0 && Math.hypot(c.x - b.x, c.y - b.y) < 32) { S.pts[i] += c.big ? 3 : 1; Sfx.coin(); MGH.pop(c.big ? '+3' : '+1', c.x, c.y - 20, m.players[i].color, 20); return false; } return true; });
      if (b.safe <= 0 && b.zap <= 0) for (const e of S.echo) { const p = this.echoAt(e, S.rt); if (Math.hypot(p.x - b.x, p.y - b.y) < 34) { b.zap = 1.1; b.safe = 2; if (S.pts[i] > 0) S.pts[i]--; MGH.pop('ZAP −1', b.x, b.y - 70, '#9af0ff', 22); Sfx.tone(180, 0.2, 'sawtooth', 0.05, 300); MGH.burst(b.x, b.y, ['#9af0ff', '#fff'], 10); break; } }
    });
    MGH.collide(S.b, 0.8);
    while (S.coins.length < 7) this.coin(S);
    if (S.rt >= this.RT) { S.rec.forEach((path, i) => S.echo.push({ i, path, round: S.round })); S.ph = 'rewind'; S.rt = 0; Sfx.whoosh(false); }
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (S.ph !== 'go' || b.zap > 0) return;
    let best = null, bs = -1e9; S.coins.forEach(c => { let s = -Math.hypot(c.x - b.x, c.y - b.y) + (c.big ? 200 : 0); S.echo.forEach(e => { for (let dt2 = 0; dt2 < 2; dt2 += 0.5) { const p = this.echoAt(e, S.rt + dt2); if (Math.hypot(p.x - c.x, p.y - c.y) < 50) s -= 80; } }); if (s > bs) { bs = s; best = c; } });
    let fx = 0, fy = 0; if (best) { const dx = best.x - b.x, dy = best.y - b.y, d = Math.hypot(dx, dy) || 1; fx = dx / d; fy = dy / d; }
    S.echo.forEach(e => { const p = this.echoAt(e, S.rt + 0.25), dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy); if (d < 120) { const k = (120 - d) / 120 * 2.6; fx += dx / (d || 1) * k; fy += dy / (d || 1) * k; } });
    const l = Math.hypot(fx, fy) || 1; v.ax = fx / l; v.ay = fy / l;
  },
  score(m, S) { return S.pts.slice(); },
  fmt(s) { return `${s} coins`; },
  hud(m, S, i) { return `🪙 ${S.pts[i]}`; },
  draw(m, S, g) {
    // a neon grid arena
    g.fillStyle = MGH.grad(g, 40, 720, ['#120a2e', '#1c0e40', '#0a0620']); g.fillRect(0, 40, 1280, 680);
    g.strokeStyle = 'rgba(120,90,255,0.22)'; g.lineWidth = 1; for (let x = this.X0; x <= this.X1; x += 58) { g.beginPath(); g.moveTo(x, this.Y0); g.lineTo(x, this.Y1); g.stroke(); } for (let y = this.Y0; y <= this.Y1; y += 58) { g.beginPath(); g.moveTo(this.X0, y); g.lineTo(this.X1, y); g.stroke(); }
    g.strokeStyle = '#ff5ad0'; g.lineWidth = 4; g.shadowColor = '#ff5ad0'; g.shadowBlur = 14; g.strokeRect(this.X0, this.Y0, this.X1 - this.X0, this.Y1 - this.Y0); g.shadowBlur = 0;
    this.start.forEach(([x, y], i) => { g.strokeStyle = m.players[i].color; g.globalAlpha = 0.6; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 34, 0, 7); g.stroke(); g.globalAlpha = 1; });
    MGH.label(g, S.ph === 'rewind' ? (S.round >= this.ROUNDS ? 'Final round done!' : `⏪ Rewinding… round ${S.round + 1} adds ${4} more echoes`) : `Round ${S.round} / ${this.ROUNDS} · ${Math.max(0, Math.ceil(this.RT - S.rt))}s`, 640, 80, 22, '#9af0ff');
    S.coins.forEach(c => { MGH.coin ? MGH.coin(g, c.x, c.y + Math.sin(m.t * 3 + c.t) * 3, c.big ? 15 : 11, m.t + c.t) : null; if (c.big) MGH.glow(g, c.x, c.y, 30, 'rgba(255,220,80,0.5)'); });
    // echoes: glowing see-through replays
    const et = S.ph === 'rewind' ? this.RT * (1 - S.rt / 1.8) : S.rt;
    S.echo.forEach(e => { const p = this.echoAt(e, Math.max(0, et)), p2 = this.echoAt(e, Math.max(0, et - 0.4)), pl = m.players[e.i];
      g.strokeStyle = pl.color; g.globalAlpha = 0.25; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(p2.x, p2.y); g.lineTo(p.x, p.y); g.stroke();
      MGH.glow(g, p.x, p.y, 44, 'rgba(140,240,255,0.35)'); g.globalAlpha = 0.45; Char.draw(g, p.x, p.y - 8, 24, pl.el.id, '#9af0ff', { mood: 'stoic', seed: e.i + e.round, look: { x: p.x - p2.x, y: p.y - p2.y } }); g.globalAlpha = 1; });
    if (S.ph === 'rewind') { g.fillStyle = 'rgba(160,240,255,0.06)'; for (let y = 40; y < 720; y += 6) g.fillRect(0, y, 1280, 2); }
    P27.sortDraw(S.b.map((b, i) => ({ y: b.y, f: () => { MGH.shadow(g, b.x, b.y + 28, 18); if (b.safe > 0 && Math.floor(m.t * 10) % 2) g.globalAlpha = 0.6; MGH.drawBody(g, b, m.players[i], '', b.zap > 0 ? 'shock' : null); g.globalAlpha = 1; } })));
  },
});

// ======================================================================== SLEEPWALKERS
MG.def({
  id: 'sleepwalk', name: 'Sleepwalkers', type: 'Arena', controls: 'Move', dur: 60,
  rows: [['stick', 'Walk — bump your sleepwalker towards a bed']],
  how: 'Your little sleepwalker (in your colour nightcap) wanders the house with its eyes shut. It turns away from anything it bumps into — including you! Nudge it into a bed for a point (the glowing bed is worth 2). Nudge rivals\' sleepwalkers down the stairs to send them back!',
  wins: 'Most sleepwalkers tucked in.',
  X0: 50, X1: 1230, Y0: 110, Y1: 700, HOLE: { x: 640, y: 405, r: 62 },
  init(m, S) {
    S.b = m.players.map((p, i) => MGH.body(300 + i * 230, 520, 22));
    S.w = m.players.map((p, i) => this.newWalker(i));
    S.beds = [{ x: 140, y: 190 }, { x: 1140, y: 190 }, { x: 140, y: 630 }, { x: 1140, y: 630 }, { x: 640, y: 160 }].map((b, k) => Object.assign(b, { gold: 0, k }));
    S.pts = [0, 0, 0, 0]; S.goldT = 0; S.gold = R.int(0, 4); S.zz = [];
  },
  newWalker(i) { const doors = [[400, 680], [880, 680], [420, 130], [860, 130]]; const d = doors[i]; return { x: d[0], y: d[1], h: d[1] > 400 ? -Math.PI / 2 + R.range(-0.5, 0.5) : Math.PI / 2 + R.range(-0.5, 0.5), sp: 92, fall: 0, r: 17, bump: 0, cheer: 0 }; },
  update(m, S, dt) {
    S.goldT += dt; if (S.goldT > 9) { S.goldT = 0; S.gold = (S.gold + R.int(1, 4)) % 5; }
    S.b.forEach((b, i) => { const ax = m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2000, 300); MGH.integrate(b, dt, this.X0, this.Y0, this.X1, this.Y1);
      const H = this.HOLE, d = Math.hypot(b.x - H.x, b.y - H.y); if (d < H.r + b.r) { const nx = (b.x - H.x) / (d || 1), ny = (b.y - H.y) / (d || 1); b.x = H.x + nx * (H.r + b.r); b.y = H.y + ny * (H.r + b.r); } });
    MGH.collide(S.b, 0.8);
    S.w.forEach((w, i) => {
      if (w.fall > 0) { w.fall += dt; if (w.fall > 1.4) S.w[i] = this.newWalker(i); return; }
      if (w.cheer > 0) { w.cheer -= dt; if (w.cheer <= 0) S.w[i] = this.newWalker(i); return; }
      w.h += Math.sin(m.t * 0.9 + i * 2) * 0.35 * dt; w.bump -= dt;
      w.x += Math.cos(w.h) * w.sp * dt; w.y += Math.sin(w.h) * w.sp * dt;
      if (w.x < this.X0 + w.r || w.x > this.X1 - w.r) { w.h = Math.PI - w.h; w.x = clamp(w.x, this.X0 + w.r, this.X1 - w.r); }
      if (w.y < this.Y0 + w.r || w.y > this.Y1 - w.r) { w.h = -w.h; w.y = clamp(w.y, this.Y0 + w.r, this.Y1 - w.r); }
      // bumping into a player (or another sleepwalker) turns it away
      S.b.forEach(b => { const dx = w.x - b.x, dy = w.y - b.y, d = Math.hypot(dx, dy); if (d < w.r + b.r + 2) { w.h = Math.atan2(dy, dx); w.x = b.x + dx / (d || 1) * (w.r + b.r + 2); w.y = b.y + dy / (d || 1) * (w.r + b.r + 2); if (w.bump <= 0) { Sfx.tone(520, 0.05, 'sine', 0.03); w.bump = 0.3; } } });
      S.w.forEach((o, j) => { if (j === i || o.fall || o.cheer) return; const dx = w.x - o.x, dy = w.y - o.y, d = Math.hypot(dx, dy); if (d < w.r * 2) { w.h = Math.atan2(dy, dx); w.x = o.x + dx / (d || 1) * w.r * 2; } });
      if (Math.hypot(w.x - this.HOLE.x, w.y - this.HOLE.y) < this.HOLE.r - 6) { w.fall = 0.001; MGH.pop('tumble!', w.x, w.y - 40, '#ffb0b0', 20); Sfx.whoosh(false); return; }
      for (const bd of S.beds) if (Math.abs(w.x - bd.x) < 58 && Math.abs(w.y - bd.y) < 40) { const v = bd.k === S.gold ? 2 : 1; S.pts[i] += v; w.cheer = 1.2; w.x = bd.x; w.y = bd.y; MGH.pop(`+${v} zzz`, bd.x, bd.y - 50, m.players[i].color, 24); Sfx.star(); MGH.burst(bd.x, bd.y, ['#fff', '#ffe680', m.players[i].color], 14); break; }
    });
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i], w = S.w[i]; v.a = false;
    if (w.fall || w.cheer) { P27.to(v, b, 640, 560); return; }
    // nearest bed (gold counts closer)
    let bed = S.beds[0], bd = 1e9; S.beds.forEach(B => { const d = Math.hypot(B.x - w.x, B.y - w.y) - (B.k === S.gold ? 200 : 0); if (d < bd) { bd = d; bed = B; } });
    let hx = bed.x - w.x, hy = bed.y - w.y; const hl = Math.hypot(hx, hy) || 1; hx /= hl; hy /= hl;
    // avoid the stairwell: bend the wanted direction round it
    const H = this.HOLE, q = P27.segD(H.x, H.y, w.x, w.y, bed.x, bed.y); if (q.d < H.r + 40) { const sx = w.x + (bed.x - w.x) * q.t - H.x, sy = w.y + (bed.y - w.y) * q.t - H.y, sl = Math.hypot(sx, sy) || 1; hx += sx / sl * 0.8; hy += sy / sl * 0.8; const l2 = Math.hypot(hx, hy); hx /= l2; hy /= l2; }
    const cur = { x: Math.cos(w.h), y: Math.sin(w.h) }, good = cur.x * hx + cur.y * hy;
    if (good > 0.93) { P27.to(v, b, w.x - hx * 120 + hy * 60 * (i % 2 ? 1 : -1), w.y - hy * 120 - hx * 60 * (i % 2 ? 1 : -1), 40); return; }
    // get behind it (relative to where it should go) and touch it; approach from the side so we don't bump it the wrong way first
    const px = w.x - hx * 36, py = w.y - hy * 36, d = Math.hypot(px - b.x, py - b.y);
    if (d > 70) { const sx = w.x - hx * 80, sy = w.y - hy * 80; P27.to(v, b, sx, sy); } else P27.to(v, b, px + cur.x * 10, py + cur.y * 10);
  },
  score(m, S) { return S.pts.slice(); },
  fmt(s) { return `${s} tucked in`; },
  hud(m, S, i) { return `🛏️ ${S.pts[i]}`; },
  draw(m, S, g) {
    // a moonlit house: wooden floor, rugs, a stairwell in the middle
    g.fillStyle = '#4a3456'; g.fillRect(0, 40, 1280, 680);
    for (let y = 100; y < 720; y += 30) { g.fillStyle = (y / 30) % 2 ? '#5a4060' : '#523a5a'; g.fillRect(0, y, 1280, 30); for (let x = (y * 7) % 160; x < 1280; x += 160) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, y, 2, 30); } }
    g.fillStyle = '#2a1a3a'; g.fillRect(0, 40, 1280, 64); for (let k = 0; k < 4; k++) { const x = 160 + k * 320; g.fillStyle = '#1a2a5a'; MGH.rr(g, x - 44, 48, 88, 52, 6); g.fill(); g.fillStyle = '#e8eaff'; g.beginPath(); g.arc(x + 18, 64, 9, 0, 7); g.fill(); MGH.glow(g, x, 140, 120, 'rgba(160,180,255,0.14)'); g.strokeStyle = '#6a4a3a'; g.lineWidth = 4; MGH.rr(g, x - 44, 48, 88, 52, 6); g.stroke(); g.beginPath(); g.moveTo(x, 48); g.lineTo(x, 100); g.stroke(); }
    [[340, 300], [940, 300], [340, 540], [940, 540]].forEach(([x, y], k) => { g.fillStyle = ['#7a3a5a', '#3a5a7a', '#5a7a3a', '#7a6a3a'][k]; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(x, y, 110, 60, 0, 0, 7); g.fill(); g.globalAlpha = 0.4; g.strokeStyle = '#ffe6a0'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 90, 46, 0, 0, 7); g.stroke(); g.globalAlpha = 1; });
    // stairwell
    { const H = this.HOLE; g.fillStyle = '#100818'; g.beginPath(); g.arc(H.x, H.y, H.r, 0, 7); g.fill(); for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(160,120,90,${0.5 - k * 0.07})`; g.lineWidth = 5; g.beginPath(); g.arc(H.x, H.y, H.r - 8 - k * 8, k * 0.9, k * 0.9 + 2.2); g.stroke(); } g.strokeStyle = '#c8a070'; g.lineWidth = 6; g.beginPath(); g.arc(H.x, H.y, H.r + 3, 0, 7); g.stroke(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.fillStyle = '#a07850'; g.fillRect(H.x + Math.cos(a) * (H.r + 3) - 2, H.y + Math.sin(a) * (H.r + 3) - 14, 4, 14); } }
    // beds
    S.beds.forEach(bd => { const gold = bd.k === S.gold; if (gold) MGH.glow(g, bd.x, bd.y, 90, `rgba(255,220,100,${0.45 + 0.15 * Math.sin(m.t * 4)})`);
      MGH.shadow(g, bd.x, bd.y + 34, 60); g.fillStyle = '#7a4a2a'; MGH.rr(g, bd.x - 60, bd.y - 38, 120, 78, 10); g.fill(); g.fillStyle = '#f4ecff'; MGH.rr(g, bd.x - 54, bd.y - 32, 108, 64, 8); g.fill();
      g.fillStyle = gold ? '#ffcc33' : ['#8a6aff', '#ff7aa0', '#6ad0ff', '#8ae07a', '#ffa04a'][bd.k]; MGH.rr(g, bd.x - 54, bd.y - 6, 108, 38, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,0.3)'; for (let k = 0; k < 4; k++) g.fillRect(bd.x - 50 + k * 28, bd.y - 2, 12, 30);
      g.fillStyle = '#fff'; MGH.rr(g, bd.x - 44, bd.y - 28, 40, 18, 8); g.fill(); MGH.rr(g, bd.x + 4, bd.y - 28, 40, 18, 8); g.fill(); g.fillStyle = '#5a3418'; g.fillRect(bd.x - 62, bd.y - 46, 8, 90); g.fillRect(bd.x + 54, bd.y - 46, 8, 90);
      if (gold) MGH.text(g, '×2', bd.x, bd.y - 52, 18, '#ffe680', 'center', 'bold'); });
    const ents = [];
    S.w.forEach((w, i) => { const pl = m.players[i]; ents.push({ y: w.y, f: () => {
      if (w.fall > 0) { const k = Math.max(0, 1 - w.fall); if (k <= 0) return; g.save(); g.translate(w.x, w.y); g.rotate(w.fall * 6); g.scale(k, k); Char.draw(g, 0, 0, 16, pl.el.id, pl.color, { mood: 'shock', seed: i + 9 }); g.restore(); return; }
      MGH.shadow(g, w.x, w.y + 20, 14); const bob = Math.sin(m.t * 5 + i) * 2;
      Char.draw(g, w.x, w.y - 6 + bob, 17, pl.el.id, pl.color, { mood: w.cheer > 0 ? 'love' : 'sleepy', seed: i + 9, look: { x: Math.cos(w.h), y: Math.sin(w.h) } });
      // nightcap in the owner's colour
      g.fillStyle = pl.color; g.beginPath(); g.moveTo(w.x - 14, w.y - 22 + bob); g.lineTo(w.x + 14, w.y - 22 + bob); g.lineTo(w.x + 22, w.y - 44 + bob); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(w.x - 15, w.y - 25 + bob, 30, 5); g.beginPath(); g.arc(w.x + 22, w.y - 44 + bob, 5, 0, 7); g.fill();
      if (!w.cheer) { const z = (m.t * 0.8 + i * 0.3) % 1; g.globalAlpha = 1 - z; MGH.text(g, 'z', w.x + 16 + z * 14, w.y - 40 - z * 26, 12 + z * 8, '#d8e0ff', 'center', 'bold'); g.globalAlpha = 1; } } }); });
    S.b.forEach((b, i) => ents.push({ y: b.y, f: () => { MGH.shadow(g, b.x, b.y + 30, 20); MGH.drawBody(g, b, m.players[i]); } }));
    P27.sortDraw(ents);
  },
});

// ======================================================================== CRATE SHOVE
MG.def({
  id: 'crateshove', name: 'Crate Shove', type: 'Arena', controls: 'Move', dur: 70,
  rows: [['stick', 'Walk into crates to shove them']],
  how: 'A warehouse full of crates! Walk into a crate to shove it, and push it into your coloured loading bay in the corner for a point. Gold crates are worth 3. The giant crate is worth 5 but it is SO heavy — it barely moves unless two players push it together. Shove crates out of rivals\' bays to steal their score!',
  wins: 'Most crates delivered.',
  X0: 40, X1: 1240, Y0: 100, Y1: 700, BW: 190, BH: 150,
  init(m, S) {
    S.b = m.players.map((p, i) => MGH.body(this.bay(i).x + (i % 2 ? -120 : 120), this.bay(i).y, 22));
    S.c = []; for (let k = 0; k < 7; k++) this.spawn(S, k === 0 ? 'gold' : 'crate'); this.spawn(S, 'giant');
    S.pts = [0, 0, 0, 0]; S.bot = [0, 1, 2, 3].map(() => ({ tgt: null, t: 0, side: R.pick([-1, 1]) }));
    S.pillars = [{ x: 400, y: 300 }, { x: 880, y: 300 }, { x: 400, y: 500 }, { x: 880, y: 500 }];
  },
  bay(i) { return [{ x: 40 + 95, y: 100 + 75 }, { x: 1240 - 95, y: 100 + 75 }, { x: 40 + 95, y: 700 - 75 }, { x: 1240 - 95, y: 700 - 75 }][i]; },
  spawn(S, kind) { const giant = kind === 'giant'; for (let tries = 0; tries < 20; tries++) { const c = { x: R.range(480, 800), y: R.range(220, 580), vx: 0, vy: 0, kind, r: giant ? 46 : 28, held: 0, owner: -1, rot: R.range(-0.1, 0.1), push: 0 }; if (S.c.every(o => Math.hypot(o.x - c.x, o.y - c.y) > o.r + c.r + 10)) { S.c.push(c); return; } } },
  inBay(c) { for (let i = 0; i < 4; i++) { const B = this.bay(i); if (Math.abs(c.x - B.x) < this.BW / 2 - c.r * 0.4 && Math.abs(c.y - B.y) < this.BH / 2 - c.r * 0.4) return i; } return -1; },
  update(m, S, dt) {
    S.b.forEach((b, i) => { const ax = m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 1900, 290); MGH.integrate(b, dt, this.X0, this.Y0, this.X1, this.Y1); });
    MGH.collide(S.b, 0.6);
    S.c.forEach(c => c.push = 0);
    // players shove crates: light crates give way, the giant needs two pushers
    S.b.forEach(b => S.c.forEach(c => { const dx = c.x - b.x, dy = c.y - b.y, d = Math.hypot(dx, dy) || 1, min = c.r + b.r; if (d >= min) return;
      const nx = dx / d, ny = dy / d, o = min - d; c.push++;
      const k = c.kind === 'giant' ? 0.12 : 0.8; c.x += nx * o * k; c.y += ny * o * k; b.x -= nx * o * (1 - k); b.y -= ny * o * (1 - k);
      const pv = b.vx * nx + b.vy * ny; if (pv > 0) { c.vx += nx * pv * k * 0.25; c.vy += ny * pv * k * 0.25; b.vx -= nx * pv * (1 - k) * 0.6; b.vy -= ny * pv * (1 - k) * 0.6; } }));
    S.c.forEach(c => { if (c.kind === 'giant' && c.push >= 2) { // two pushers together really move it
      let px = 0, py = 0; S.b.forEach(b => { const d = Math.hypot(c.x - b.x, c.y - b.y); if (d < c.r + b.r + 4) { px += (c.x - b.x) / d; py += (c.y - b.y) / d; } }); const l = Math.hypot(px, py); if (l > 0.5) { c.vx += px / l * 900 * dt; c.vy += py / l * 900 * dt; } } });
    // crates slide, then friction stops them
    S.c.forEach(c => { c.x += c.vx * dt; c.y += c.vy * dt; const f = Math.exp(-5 * dt); c.vx *= f; c.vy *= f; const sp = Math.hypot(c.vx, c.vy), mx = c.kind === 'giant' ? 130 : 260; if (sp > mx) { c.vx *= mx / sp; c.vy *= mx / sp; }
      if (c.x < this.X0 + c.r) { c.x = this.X0 + c.r; c.vx = 0; } if (c.x > this.X1 - c.r) { c.x = this.X1 - c.r; c.vx = 0; } if (c.y < this.Y0 + c.r) { c.y = this.Y0 + c.r; c.vy = 0; } if (c.y > this.Y1 - c.r) { c.y = this.Y1 - c.r; c.vy = 0; }
      S.pillars.forEach(p => { const dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy) || 1, min = c.r + 30; if (d < min) { c.x = p.x + dx / d * min; c.y = p.y + dy / d * min; c.vx *= 0.3; c.vy *= 0.3; } }); });
    S.b.forEach(b => S.pillars.forEach(p => { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1, min = b.r + 30; if (d < min) { b.x = p.x + dx / d * min; b.y = p.y + dy / d * min; } }));
    for (let a = 0; a < S.c.length; a++) for (let q = a + 1; q < S.c.length; q++) { const A = S.c[a], B = S.c[q], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, min = A.r + B.r; if (d < min) { const o = (min - d) / 2, nx = dx / d, ny = dy / d, ka = A.kind === 'giant' ? 0.3 : 1, kb = B.kind === 'giant' ? 0.3 : 1; A.x -= nx * o * ka; A.y -= ny * o * ka; B.x += nx * o * kb; B.y += ny * o * kb; } }
    // delivered: a crate resting in a bay for half a second scores
    S.c = S.c.filter(c => { const i = this.inBay(c); if (i < 0) { c.held = 0; return true; } c.held += dt; c.owner = i; if (c.held < 0.5) return true;
      const v = c.kind === 'giant' ? 5 : c.kind === 'gold' ? 3 : 1; S.pts[i] += v; MGH.pop(`+${v}`, c.x, c.y - 40, m.players[i].color, 28); Sfx.tone(880, 0.12, 'triangle', 0.07, 300); MGH.burst(c.x, c.y, ['#d8a060', '#fff', m.players[i].color], 14); return false; });
    if (S.c.filter(c => c.kind !== 'giant').length < 7) this.spawn(S, Math.random() < 0.18 ? 'gold' : 'crate');
    if (!S.c.some(c => c.kind === 'giant')) this.spawn(S, 'giant');
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i], B = S.bot[i], bay = this.bay(i); v.a = false; B.t -= dt;
    if (!B.tgt || !S.c.includes(B.tgt) || B.t <= 0 || this.inBay(B.tgt) === i) {
      let best = null, bs = -1e9; S.c.forEach(c => { const ib = this.inBay(c); if (ib === i) return; const others = S.bot.filter((o, j) => j !== i && o.tgt === c).length, val = c.kind === 'giant' ? (others === 1 ? 4 : 0.3) : (c.kind === 'gold' ? 2.2 : 1) - others * 0.9; const s = val * 300 - Math.hypot(c.x - b.x, c.y - b.y) - Math.hypot(c.x - bay.x, c.y - bay.y) * 0.6 + (ib >= 0 ? 150 : 0); if (s > bs) { bs = s; best = c; } });
      B.tgt = best; B.t = R.range(3, 6);
    }
    const c = B.tgt; if (!c) { P27.to(v, b, 640, 400); return; }
    let dx = bay.x - c.x, dy = bay.y - c.y; let dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    // the spot behind the crate; if a wall is in the way, push from where we can (it slides along the wall)
    let px = clamp(c.x - dx * (c.r + 24), this.X0 + 24, this.X1 - 24), py = clamp(c.y - dy * (c.r + 24), this.Y0 + 24, this.Y1 - 24);
    dx = c.x - px; dy = c.y - py; dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const toP = Math.hypot(px - b.x, py - b.y), bd = Math.hypot(b.x - c.x, b.y - c.y);
    // wrong side of the crate? orbit round it instead of walking through it
    const side = (b.x - c.x) * dx + (b.y - c.y) * dy;
    if (side > -c.r * 0.5 && bd < c.r + 90) {
      const ab = Math.atan2(b.y - c.y, b.x - c.x), ap = Math.atan2(py - c.y, px - c.x); let da = ap - ab; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      const a = ab + clamp(da, -0.9, 0.9), rr = c.r + 48; P27.to(v, b, c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr); return;
    }
    if (toP > 20) { P27.to(v, b, px, py); return; }
    // push, nudging to keep the crate on line
    const ex = c.x + dx * 60 - b.x, ey = c.y + dy * 60 - b.y, el = Math.hypot(ex, ey) || 1; v.ax = ex / el; v.ay = ey / el;
  },
  score(m, S) { return S.pts.slice(); },
  fmt(s) { return `${s} crates`; },
  hud(m, S, i) { return `📦 ${S.pts[i]}`; },
  crate(g, c) {
    const s = c.r * 1.55; g.save(); g.translate(c.x, c.y); g.rotate(c.rot);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-s / 2 + 5, -s / 2 + 7, s, s);
    const wood = c.kind === 'gold' ? ['#ffe070', '#d8a020', '#a87810'] : ['#d8a868', '#b88848', '#8a6030'];
    g.fillStyle = wood[1]; g.fillRect(-s / 2, -s / 2, s, s); g.fillStyle = wood[0]; for (let k = 0; k < 4; k++) g.fillRect(-s / 2 + 3, -s / 2 + 3 + k * s / 4, s - 6, s / 4 - 5);
    g.strokeStyle = wood[2]; g.lineWidth = Math.max(4, s * 0.09); g.strokeRect(-s / 2 + 2, -s / 2 + 2, s - 4, s - 4); g.beginPath(); g.moveTo(-s / 2 + 4, -s / 2 + 4); g.lineTo(s / 2 - 4, s / 2 - 4); g.stroke();
    if (c.kind === 'giant') { g.fillStyle = '#2a1a0a'; g.font = `bold ${Math.round(s * 0.22)}px Georgia`; g.textAlign = 'center'; g.fillText('HEAVY', 0, -s * 0.18); g.fillText('×5', 0, s * 0.32); }
    if (c.kind === 'gold') { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(-s / 2 + 5, -s / 2 + 5, s * 0.3, 4); }
    g.restore(); if (c.kind === 'gold') MGH.glow(g, c.x, c.y, c.r * 1.8, 'rgba(255,220,80,0.3)');
    if (c.owner >= 0 && c.held > 0) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(c.x, c.y - c.r - 18, 9, -Math.PI / 2, -Math.PI / 2 + c.held / 0.5 * Math.PI * 2); g.stroke(); }
  },
  draw(m, S, g) {
    // warehouse: concrete floor, hazard stripes, shelving at the top
    g.fillStyle = '#8a8a90'; g.fillRect(0, 40, 1280, 680);
    for (let x = 0; x < 1280; x += 160) for (let y = 100; y < 720; y += 160) { g.fillStyle = ((x + y) / 160) % 2 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.04)'; g.fillRect(x, y, 160, 160); }
    for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(40,40,50,0.12)'; g.beginPath(); g.ellipse(MGH.hash(k) * 1280, 120 + MGH.hash(k + 9) * 580, 20 + MGH.hash(k + 3) * 40, 8, 0, 0, 7); g.fill(); }
    g.fillStyle = '#3a3a48'; g.fillRect(0, 40, 1280, 60); for (let x = 10; x < 1280; x += 140) { g.fillStyle = '#e8702a'; g.fillRect(x, 46, 6, 50); g.fillRect(x + 120, 46, 6, 50); g.fillStyle = '#5a5a6a'; g.fillRect(x, 64, 126, 5); g.fillRect(x, 88, 126, 5); for (let k = 0; k < 3; k++) { g.fillStyle = ['#b88848', '#6a8ac8', '#c86a6a'][(x / 140 + k) % 3 | 0]; g.fillRect(x + 12 + k * 36, 50 + (k % 2) * 4, 28, 14 - (k % 2) * 4); g.fillRect(x + 14 + k * 36, 74, 26, 14); } }
    for (let i = 0; i < 4; i++) { const B = this.bay(i), col = m.players[i].color; g.fillStyle = col; g.globalAlpha = 0.25; g.fillRect(B.x - this.BW / 2, B.y - this.BH / 2, this.BW, this.BH); g.globalAlpha = 1;
      g.save(); g.beginPath(); g.rect(B.x - this.BW / 2, B.y - this.BH / 2, this.BW, this.BH); g.rect(B.x - this.BW / 2 + 10, B.y - this.BH / 2 + 10, this.BW - 20, this.BH - 20); g.clip('evenodd'); for (let k = -20; k < 40; k++) { g.fillStyle = k % 2 ? '#ffcc22' : '#2a2a2a'; g.beginPath(); g.moveTo(B.x - this.BW / 2 + k * 14, B.y - this.BH / 2); g.lineTo(B.x - this.BW / 2 + k * 14 + 14, B.y - this.BH / 2); g.lineTo(B.x - this.BW / 2 + k * 14 + 14 - 200, B.y + this.BH / 2 + 50); g.lineTo(B.x - this.BW / 2 + k * 14 - 200, B.y + this.BH / 2 + 50); g.fill(); } g.restore();
      Char.draw(g, B.x, B.y - 4, 20, m.players[i].el.id, col, { mood: 'happy', seed: i, noFeet: true }); g.globalAlpha = 0.85; MGH.text(g, `${S.pts[i]}`, B.x, B.y + 48, 22, '#fff', 'center', 'bold'); g.globalAlpha = 1; }
    S.pillars.forEach(p => { MGH.shadow(g, p.x, p.y + 24, 34); g.fillStyle = '#5a5a6a'; g.beginPath(); g.arc(p.x, p.y, 30, 0, 7); g.fill(); g.fillStyle = '#7a7a8a'; g.beginPath(); g.arc(p.x - 6, p.y - 6, 22, 0, 7); g.fill(); g.strokeStyle = '#ffcc22'; g.lineWidth = 5; g.setLineDash([10, 10]); g.beginPath(); g.arc(p.x, p.y, 27, 0, 7); g.stroke(); g.setLineDash([]); });
    const ents = S.c.map(c => ({ y: c.y, f: () => this.crate(g, c) }));
    S.b.forEach((b, i) => ents.push({ y: b.y, f: () => { MGH.shadow(g, b.x, b.y + 30, 20); MGH.drawBody(g, b, m.players[i], '', S.c.some(c => Math.hypot(c.x - b.x, c.y - b.y) < c.r + b.r + 3) ? 'effort' : null); } }));
    P27.sortDraw(ents);
  },
});
