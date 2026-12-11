'use strict';
// Factory Floor, Portal Panic and Twin Trouble: movement games

// ======================================================================== FACTORY FLOOR
MG.def({
  id: 'factory', name: 'Factory Floor', type: 'Race', controls: 'Move', dur: 70,
  rows: [['stick', 'Run over the conveyor belts']],
  how: 'The whole factory floor is conveyor belts! Each player has their own glowing checkpoint — reach it for a point and a new one lights up somewhere else. Ride the belts that go your way and fight the ones that don\'t. The belts switch direction (they flash first), and the big presses squash anyone underneath!',
  wins: 'Most checkpoints reached.',
  X0: 40, Y0: 104, T: 100, C: 12, RW: 6, SP: 150,
  init(m, S) {
    S.d = []; S.rowDir = []; for (let r = 0; r < this.RW; r++) S.rowDir.push(r % 2 ? 2 : 0);
    S.cols = R.shuffle([1, 3, 5, 6, 8, 10]).slice(0, 3).map(c => ({ c, dir: R.pick([1, 3]) }));
    S.static = new Set(); for (let k = 0; k < 7; k++) S.static.add(R.int(0, this.C * this.RW - 1));
    S.flip = null; S.flipT = 0;
    S.b = m.players.map((p, i) => Object.assign(MGH.body(140 + i * 330, 404, 21), { stun: 0 }));
    S.tg = [0, 1, 2, 3].map(i => this.newTarget(S, i));
    S.pts = [0, 0, 0, 0];
    S.press = [0, 1, 2].map(k => ({ k: R.int(0, this.C * this.RW - 1), t: R.range(0, 3) }));
  },
  dirAt(S, c, r) { if (c < 0 || r < 0 || c >= this.C || r >= this.RW || S.static.has(r * this.C + c)) return -1; const col = S.cols.find(o => o.c === c); return col ? col.dir : S.rowDir[r]; },
  cell(x, y) { return { c: Math.floor((x - this.X0) / this.T), r: Math.floor((y - this.Y0) / this.T) }; },
  ctr(k) { return { x: this.X0 + (k % this.C) * this.T + this.T / 2, y: this.Y0 + Math.floor(k / this.C) * this.T + this.T / 2 }; },
  newTarget(S, i) { const b = S.b[i]; for (let t = 0; t < 40; t++) { const k = R.int(0, this.C * this.RW - 1), p = this.ctr(k); if (Math.hypot(p.x - b.x, p.y - b.y) > 420 && !(S.tg || []).some((q, j) => j !== i && q === k)) return k; } return R.int(0, this.C * this.RW - 1); },
  update(m, S, dt) {
    S.flipT += dt;
    if (!S.flip && S.flipT > 6) { S.flip = Math.random() < 0.5 ? { row: R.int(0, this.RW - 1), t: 0 } : { col: R.int(0, S.cols.length - 1), t: 0 }; }
    if (S.flip) { S.flip.t += dt; if (S.flip.t > 1.3) { if (S.flip.row !== undefined) S.rowDir[S.flip.row] = 2 - S.rowDir[S.flip.row]; else S.cols[S.flip.col].dir = 4 - S.cols[S.flip.col].dir; S.flip = null; S.flipT = 0; Sfx.tone(300, 0.15, 'square', 0.05, 200); } }
    S.press.forEach(P => { P.t += dt; if (P.t > 3.2) { P.t = 0; if (Math.random() < 0.35) P.k = R.int(0, this.C * this.RW - 1); }
      if (P.t > 2.2 && P.t - dt <= 2.2) { const c = this.ctr(P.k); Sfx.thud(); MGH.shake(3); S.b.forEach((b, i) => { if (Math.abs(b.x - c.x) < 52 && Math.abs(b.y - c.y) < 52 && b.stun <= 0) { b.stun = 1.3; MGH.pop('squish!', b.x, b.y - 60, '#fff', 22); } }); } });
    S.b.forEach((b, i) => {
      if (b.stun > 0) b.stun -= dt;
      const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2100, 300);
      const q = this.cell(b.x, b.y), d = this.dirAt(S, q.c, q.r), V = [[1, 0], [0, 1], [-1, 0], [0, -1]][d];
      if (V) { b.x += V[0] * this.SP * dt; b.y += V[1] * this.SP * dt; }
      MGH.integrate(b, dt, this.X0, this.Y0, this.X0 + this.C * this.T, this.Y0 + this.RW * this.T);
      const tc = this.ctr(S.tg[i]); if (Math.hypot(b.x - tc.x, b.y - tc.y) < 40) { S.pts[i]++; Sfx.coin(); MGH.pop('+1', tc.x, tc.y - 40, m.players[i].color, 26); MGH.burst(tc.x, tc.y, [m.players[i].color, '#fff'], 12); S.tg[i] = this.newTarget(S, i); }
    });
    MGH.collide(S.b, 0.8);
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.stun > 0) return;
    const tc = this.ctr(S.tg[i]); let dx = tc.x - b.x, dy = tc.y - b.y; const d = Math.hypot(dx, dy) || 1; dx = dx / d * 300; dy = dy / d * 300;
    const q = this.cell(b.x, b.y), V = [[1, 0], [0, 1], [-1, 0], [0, -1]][this.dirAt(S, q.c, q.r)]; if (V) { dx -= V[0] * this.SP * 0.9; dy -= V[1] * this.SP * 0.9; }
    S.press.forEach(P => { if (P.t > 1.4 && P.t < 2.5) { const c = this.ctr(P.k), ex = b.x - c.x, ey = b.y - c.y, e = Math.hypot(ex, ey); if (e < 110) { dx += ex / (e || 1) * 400; dy += ey / (e || 1) * 400; } } });
    const l = Math.hypot(dx, dy) || 1; v.ax = dx / l; v.ay = dy / l;
  },
  score(m, S) { return S.pts.slice(); },
  fmt(s) { return `${s} checkpoints`; },
  hud(m, S, i) { return `🏁 ${S.pts[i]}`; },
  draw(m, S, g) {
    g.fillStyle = '#2a2e38'; g.fillRect(0, 40, 1280, 680);
    // pipes along the top
    g.fillStyle = '#5a6070'; g.fillRect(0, 54, 1280, 14); g.fillRect(0, 78, 1280, 10); for (let x = 30; x < 1280; x += 150) { g.fillStyle = '#7a8090'; g.fillRect(x, 50, 18, 22); g.fillRect(x + 60, 74, 14, 18); const ph = (m.t * 0.6 + x * 0.01) % 1; g.fillStyle = `rgba(230,230,240,${0.3 * (1 - ph)})`; g.beginPath(); g.arc(x + 9, 46 - ph * 20, 6 + ph * 10, 0, 7); g.fill(); }
    const flashRow = S.flip && S.flip.row !== undefined && Math.floor(m.t * 8) % 2 ? S.flip.row : -1, flashCol = S.flip && S.flip.col !== undefined && Math.floor(m.t * 8) % 2 ? S.cols[S.flip.col].c : -1;
    for (let r = 0; r < this.RW; r++) for (let c = 0; c < this.C; c++) {
      const x = this.X0 + c * this.T, y = this.Y0 + r * this.T, d = this.dirAt(S, c, r);
      if (d < 0) { g.fillStyle = '#4a4e5a'; g.fillRect(x + 2, y + 2, this.T - 4, this.T - 4); g.fillStyle = '#5a5e6a'; for (let k = 0; k < 4; k++) g.fillRect(x + 14 + k * 20, y + 14, 8, this.T - 28); continue; }
      g.fillStyle = (r === flashRow || c === flashCol) ? '#5a3a2a' : '#1a1c22'; g.fillRect(x + 2, y + 2, this.T - 4, this.T - 4);
      g.save(); g.beginPath(); g.rect(x + 4, y + 4, this.T - 8, this.T - 8); g.clip(); g.translate(x + this.T / 2, y + this.T / 2); g.rotate(d * Math.PI / 2);
      const off = (m.t * this.SP) % 34; for (let k = -3; k < 4; k++) { const cx = k * 34 + off - 17; g.strokeStyle = (r === flashRow || c === flashCol) ? '#ffb040' : 'rgba(255,210,80,0.55)'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 10, -24); g.lineTo(cx + 4, 0); g.lineTo(cx - 10, 24); g.stroke(); }
      g.restore();
      g.fillStyle = '#6a6e7a'; if (d % 2 === 0) { g.fillRect(x + 2, y + 2, this.T - 4, 4); g.fillRect(x + 2, y + this.T - 6, this.T - 4, 4); } else { g.fillRect(x + 2, y + 2, 4, this.T - 4); g.fillRect(x + this.T - 6, y + 2, 4, this.T - 4); }
    }
    // checkpoints
    S.tg.forEach((k, i) => { const c = this.ctr(k), col = m.players[i].color, pul = 0.5 + 0.5 * Math.sin(m.t * 5 + i); MGH.glow(g, c.x, c.y, 60, col, 0.5 + 0.3 * pul); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(c.x, c.y, 34 + pul * 4, 0, 7); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.arc(c.x, c.y, 24, 0, 7); g.fill(); Char.draw(g, c.x, c.y + 4, 15, m.players[i].el.id, col, { mood: 'happy', seed: i, noFeet: true }); });
    const ents = S.b.map((b, i) => ({ y: b.y, f: () => { MGH.shadow(g, b.x, b.y + 28, 18); if (b.stun > 0) { g.save(); g.translate(b.x, b.y + 28); g.scale(1.3, 0.55); g.translate(-b.x, -b.y - 28); MGH.drawBody(g, b, m.players[i], '', 'dizzy'); g.restore(); } else MGH.drawBody(g, b, m.players[i]); } }));
    P27.sortDraw(ents);
    // presses (drawn on top): warning stripes, then the slam
    S.press.forEach(P => { const c = this.ctr(P.k), warn = P.t > 1.2 && P.t < 2.2, slam = P.t >= 2.2 && P.t < 2.6, h = slam ? 0 : warn ? 60 - (P.t - 1.2) * 40 : 70;
      if (warn) { g.fillStyle = `rgba(255,60,40,${0.25 + 0.2 * Math.sin(m.t * 20)})`; g.fillRect(c.x - 50, c.y - 50, 100, 100); }
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(c.x - 44 + h * 0.2, c.y - 40 + h * 0.4, 88 - h * 0.4, 88 - h * 0.4);
      g.fillStyle = '#8a8e9a'; g.fillRect(c.x - 8, c.y - 90 - h, 16, 60); g.fillStyle = slam ? '#c8ccd8' : '#a0a4b0'; g.fillRect(c.x - 46, c.y - 46 - h, 92, 92); g.fillStyle = '#ffcc22'; for (let k = 0; k < 6; k++) g.fillRect(c.x - 46 + k * 16, c.y - 46 - h, 8, 10); g.strokeStyle = '#5a5e6a'; g.lineWidth = 3; g.strokeRect(c.x - 46, c.y - 46 - h, 92, 92); });
  },
});

// ======================================================================== PORTAL PANIC
MG.def({
  id: 'portals', name: 'Portal Panic', type: 'Arena', controls: 'Move + button', dur: 60,
  rows: [['stick', 'Run · step into a portal to warp'], ['a', 'Shove dash']],
  how: 'Four sealed rooms and no doors — only portals! Step into a portal and you pop out of its twin (same colour and symbol) in another room. Grab gems (the crown is worth 3). The portals jump to new places every so often, so keep your eyes open. A = dash to shove a rival out of the way.',
  wins: 'Most gems after 60 seconds.',
  X0: 40, X1: 1240, Y0: 100, Y1: 700, MX: 640, MY: 400, WT: 14,
  PC: ['#ff5a8a', '#5ab8ff', '#8af06a', '#ffb030'], PS: ['✦', '◆', '●', '▲'],
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(this.room(i).x0 + 120 + (i % 2) * 300, this.room(i).y0 + 150, 21), { pcd: 0, cd: 0, dash: 0, stun: 0 }));
    S.pts = [0, 0, 0, 0]; S.gems = []; S.crownT = 6; S.shufT = 0; S.warn = 0; this.layout(S);
    for (let k = 0; k < 5; k++) this.spawn(S, false);
  },
  room(k) { const L = k % 2 === 0, T = k < 2; return { x0: L ? this.X0 : this.MX + this.WT / 2, x1: L ? this.MX - this.WT / 2 : this.X1, y0: T ? this.Y0 : this.MY + this.WT / 2, y1: T ? this.MY - this.WT / 2 : this.Y1 }; },
  roomOf(x, y) { return (x < this.MX ? 0 : 1) + (y < this.MY ? 0 : 2); },
  layout(S) {
    for (let tries = 0; tries < 50; tries++) {
      const slots = []; [0, 1, 2, 3].forEach(r => { const R0 = this.room(r); for (let n = 0; n < 2; n++) for (let t = 0; t < 30; t++) { const p = { x: R.range(R0.x0 + 60, R0.x1 - 60), y: R.range(R0.y0 + 60, R0.y1 - 60), room: r }; if (slots.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 150)) { slots.push(p); break; } } });
      if (slots.length < 8) continue;
      const sh = R.shuffle(slots), pairs = []; for (let k = 0; k < 8; k += 2) pairs.push([sh[k], sh[k + 1]]);
      if (pairs.some(([a, b]) => a.room === b.room)) continue;
      // every room must reach every other
      const adj = [0, 1, 2, 3].map(() => new Set()); pairs.forEach(([a, b]) => { adj[a.room].add(b.room); adj[b.room].add(a.room); }); const seen = new Set([0]), q = [0]; while (q.length) { const r = q.shift(); adj[r].forEach(n => { if (!seen.has(n)) { seen.add(n); q.push(n); } }); }
      if (seen.size < 4) continue;
      S.portals = []; pairs.forEach(([a, b], k) => { const A = { x: a.x, y: a.y, room: a.room, k }, B = { x: b.x, y: b.y, room: b.room, k }; A.to = B; B.to = A; S.portals.push(A, B); }); return;
    }
  },
  spawn(S, crown) { const r = R.int(0, 3), R0 = this.room(r); S.gems.push({ x: R.range(R0.x0 + 40, R0.x1 - 40), y: R.range(R0.y0 + 40, R0.y1 - 40), crown, t: 0, col: R.pick(['#ff5a8a', '#5ab8ff', '#8af06a', '#ffe14d', '#c88aff']) }); },
  update(m, S, dt) {
    S.shufT += dt; if (S.shufT > 13) { S.warn += dt; if (S.warn > 1.5) { this.layout(S); S.shufT = 0; S.warn = 0; Sfx.whoosh(); } }
    S.crownT -= dt; if (S.crownT <= 0 && !S.gems.some(g => g.crown)) { this.spawn(S, true); S.crownT = 14; }
    S.b.forEach((b, i) => {
      b.pcd -= dt; b.cd -= dt; b.dash -= dt; if (b.stun > 0) b.stun -= dt;
      const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2100, b.dash > 0 ? 620 : 320, b.dash > 0 ? 2 : 6);
      if (m.pressed(i, 'a') && b.cd <= 0 && b.stun <= 0) { b.cd = 1.2; b.dash = 0.2; b.vx += b.face.x * 560; b.vy += b.face.y * 560; Sfx.whoosh(); }
      const R0 = this.room(this.roomOf(b.x, b.y)); MGH.integrate(b, dt, R0.x0, R0.y0, R0.x1, R0.y1);
      if (b.pcd <= 0) for (const P of S.portals) if (Math.hypot(P.x - b.x, P.y - b.y) < 24) { const sp = Math.hypot(b.vx, b.vy) || 1; b.x = P.to.x + b.vx / sp * 34; b.y = P.to.y + b.vy / sp * 34; b.pcd = 0.6; Sfx.tone(500, 0.18, 'sine', 0.06, 900); MGH.burst(P.to.x, P.to.y, [this.PC[P.k], '#fff'], 10); const R1 = this.room(P.to.room); b.x = clamp(b.x, R1.x0 + b.r, R1.x1 - b.r); b.y = clamp(b.y, R1.y0 + b.r, R1.y1 - b.r); break; }
      S.gems = S.gems.filter(gm => { if (Math.hypot(gm.x - b.x, gm.y - b.y) < 30) { const v = gm.crown ? 3 : 1; S.pts[i] += v; Sfx.coin(); MGH.pop(`+${v}`, gm.x, gm.y - 20, m.players[i].color, 22); return false; } return true; });
    });
    for (let a = 0; a < 4; a++) for (let q = a + 1; q < 4; q++) { const A = S.b[a], B = S.b[q], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1; if (d < A.r + B.r) { const nx = dx / d, ny = dy / d, o = (A.r + B.r - d) / 2; A.x -= nx * o; A.y -= ny * o; B.x += nx * o; B.y += ny * o; if (A.dash > 0 && B.stun <= 0) { B.stun = 0.6; B.vx += nx * 420; B.vy += ny * 420; Sfx.punch(); } if (B.dash > 0 && A.stun <= 0) { A.stun = 0.6; A.vx -= nx * 420; A.vy -= ny * 420; Sfx.punch(); } } }
    S.gems.forEach(gm => { gm.t += dt; }); while (S.gems.filter(g => !g.crown).length < 5) this.spawn(S, false);
  },
  // cheapest way to (x, y): straight in the same room, else via one or two portals
  route(S, b, x, y) {
    const r0 = this.roomOf(b.x, b.y), r1 = this.roomOf(x, y), D = (a, c) => Math.hypot(a.x - c.x, a.y - c.y);
    if (r0 === r1) return { c: D(b, { x, y }), go: { x, y } };
    let best = { c: 1e9, go: { x, y } };
    S.portals.filter(P => P.room === r0).forEach(P => { const c1 = D(b, P); if (P.to.room === r1) { const c = c1 + D(P.to, { x, y }); if (c < best.c) best = { c, go: P }; } else S.portals.filter(Q => Q.room === P.to.room && Q !== P.to).forEach(Q => { if (Q.to.room === r1) { const c = c1 + D(P.to, Q) + D(Q.to, { x, y }) + 60; if (c < best.c) best = { c, go: P }; } }); });
    return best;
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.stun > 0) return;
    let best = null; S.gems.forEach(gm => { const r = this.route(S, b, gm.x, gm.y); r.c -= gm.crown ? 400 : 0; if (!best || r.c < best.c) best = r; });
    if (best) P27.to(v, b, best.go.x, best.go.y);
    if (b.cd <= 0) S.b.forEach((o, j) => { if (j !== i && o.stun <= 0 && Math.hypot(o.x - b.x, o.y - b.y) < 70 && Math.random() < 0.05) { const d = Math.hypot(o.x - b.x, o.y - b.y) || 1; b.face = { x: (o.x - b.x) / d, y: (o.y - b.y) / d }; v.ax = b.face.x; v.ay = b.face.y; v.a = true; } });
  },
  score(m, S) { return S.pts.slice(); },
  fmt(s) { return `${s} gems`; },
  hud(m, S, i) { return `💎 ${S.pts[i]}`; },
  draw(m, S, g) {
    g.fillStyle = '#0c0a1a'; g.fillRect(0, 40, 1280, 680);
    const tint = ['#2a3a6a', '#4a2a5a', '#2a4a4a', '#4a3a2a'];
    [0, 1, 2, 3].forEach(r => { const R0 = this.room(r); g.fillStyle = tint[r]; g.fillRect(R0.x0, R0.y0, R0.x1 - R0.x0, R0.y1 - R0.y0);
      for (let x = R0.x0; x < R0.x1; x += 50) for (let y = R0.y0; y < R0.y1; y += 50) { g.fillStyle = ((x + y) / 50) % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)'; g.fillRect(x, y, 50, 50); }
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.font = 'bold 90px Georgia'; g.textAlign = 'center'; g.fillText(['A', 'B', 'C', 'D'][r], (R0.x0 + R0.x1) / 2, (R0.y0 + R0.y1) / 2 + 32); });
    // energy walls
    const wc = `rgba(140,220,255,${0.7 + 0.3 * Math.sin(m.t * 6)})`; g.fillStyle = '#1a2a4a'; g.fillRect(this.MX - this.WT / 2, this.Y0, this.WT, this.Y1 - this.Y0); g.fillRect(this.X0, this.MY - this.WT / 2, this.X1 - this.X0, this.WT);
    g.strokeStyle = wc; g.lineWidth = 3; g.shadowColor = '#8adcff'; g.shadowBlur = 12; g.strokeRect(this.X0, this.Y0, this.X1 - this.X0, this.Y1 - this.Y0); g.beginPath(); g.moveTo(this.MX, this.Y0); g.lineTo(this.MX, this.Y1); g.moveTo(this.X0, this.MY); g.lineTo(this.X1, this.MY); g.stroke(); g.shadowBlur = 0;
    if (S.warn > 0) MGH.label(g, '🌀 Portals moving!', 640, 82, 22, '#ffe680');
    S.portals.forEach(P => { const col = this.PC[P.k], fl = S.warn > 0 && Math.floor(m.t * 10) % 2; if (fl) g.globalAlpha = 0.4;
      MGH.glow(g, P.x, P.y, 52, col, 0.7); g.fillStyle = '#05030c'; g.beginPath(); g.ellipse(P.x, P.y, 26, 30, 0, 0, 7); g.fill();
      for (let k = 0; k < 3; k++) { g.strokeStyle = col; g.lineWidth = 4 - k; g.beginPath(); g.ellipse(P.x, P.y, 26 - k * 6, 30 - k * 7, 0, m.t * (3 + k) + k, m.t * (3 + k) + k + 4.5); g.stroke(); }
      MGH.text(g, this.PS[P.k], P.x, P.y + 7, 18, '#fff', 'center', 'bold'); g.globalAlpha = 1; });
    S.gems.forEach(gm => { const y = gm.y + Math.sin(gm.t * 3) * 3; if (gm.crown) { MGH.glow(g, gm.x, y, 36, 'rgba(255,220,80,0.6)'); g.font = '30px "Segoe UI Emoji", Georgia'; g.textAlign = 'center'; g.fillText('👑', gm.x, y + 10); } else P27.gem(g, gm.x, y, 12, gm.col); });
    P27.sortDraw(S.b.map((b, i) => ({ y: b.y, f: () => { MGH.shadow(g, b.x, b.y + 28, 18); if (b.pcd > 0.3) { g.globalAlpha = 0.5; } if (b.dash > 0) MGH.glow(g, b.x, b.y, 40, m.players[i].color); MGH.drawBody(g, b, m.players[i], '', b.stun > 0 ? 'dizzy' : null); g.globalAlpha = 1; } })));
  },
});

// ======================================================================== TWIN TROUBLE
MG.def({
  id: 'twins', name: 'Twin Trouble', type: 'Skill', controls: 'Move', dur: 60,
  rows: [['stick', 'Move BOTH twins — the bottom one is a mirror image']],
  how: 'You control two twins at once! The top twin moves with your stick and the bottom twin copies you in the mirror (up is down for them). Grab stars in either world. Twin stars appear in pairs — grab both halves within 3 seconds for +4. Spiky balls roll in both worlds: if either twin gets hit, you lose a star!',
  wins: 'Most stars after 60 seconds.',
  X0: 40, X1: 1240, Y0: 100, YM: 400, Y1: 700,
  my(y) { return 2 * this.YM - y; },
  init(m, S) {
    S.b = m.players.map((p, i) => Object.assign(MGH.body(220 + i * 280, 250, 20), { stun: 0, safe: 0, half: null, halfT: 0 }));
    S.pts = [0, 0, 0, 0]; S.stars = []; for (let k = 0; k < 6; k++) this.spawn(S, k % 2);
    S.spikes = []; for (let k = 0; k < 6; k++) { const bot = k % 2, a = R.range(0, 7), sp = R.range(130, 190); S.spikes.push({ x: R.range(150, 1130), y: bot ? R.range(460, 650) : R.range(150, 340), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, bot, r: 20, rot: 0 }); }
    S.pair = null; S.pairT = 4;
  },
  spawn(S, bot) { S.stars.push({ x: R.range(90, 1190), y: bot ? R.range(440, 670) : R.range(130, 360), bot, t: R.range(0, 6) }); },
  update(m, S, dt) {
    S.b.forEach((b, i) => {
      b.safe -= dt; if (b.stun > 0) b.stun -= dt; b.halfT -= dt; if (b.halfT <= 0) b.half = null;
      const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 2100, 320); MGH.integrate(b, dt, this.X0, this.Y0, this.X1, this.YM - 6);
    });
    MGH.collide(S.b, 0.8);
    S.spikes.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.rot += dt * 4; const y0 = s.bot ? this.YM + 6 : this.Y0, y1 = s.bot ? this.Y1 : this.YM - 6; if (s.x < this.X0 + s.r || s.x > this.X1 - s.r) { s.vx *= -1; s.x = clamp(s.x, this.X0 + s.r, this.X1 - s.r); } if (s.y < y0 + s.r || s.y > y1 - s.r) { s.vy *= -1; s.y = clamp(s.y, y0 + s.r, y1 - s.r); } });
    S.pairT -= dt; if (!S.pair && S.pairT <= 0) { S.pair = { top: { x: R.range(120, 1160), y: R.range(140, 350) }, bot: { x: R.range(120, 1160), y: R.range(450, 660) }, t: 9 }; }
    if (S.pair) { S.pair.t -= dt; if (S.pair.t <= 0) { S.pair = null; S.pairT = 5; } }
    S.b.forEach((b, i) => {
      const tw = [{ x: b.x, y: b.y, bot: 0 }, { x: b.x, y: this.my(b.y), bot: 1 }];
      if (b.stun <= 0) tw.forEach(T => { S.stars = S.stars.filter(st => { if (st.bot === T.bot && Math.hypot(st.x - T.x, st.y - T.y) < 30) { S.pts[i]++; Sfx.coin(); MGH.pop('+1', st.x, st.y - 20, m.players[i].color, 20); return false; } return true; }); });
      if (S.pair && b.stun <= 0) tw.forEach(T => { if (!S.pair) return; const P = T.bot ? S.pair.bot : S.pair.top, key = T.bot ? 'bot' : 'top'; if (Math.hypot(P.x - T.x, P.y - T.y) < 34) { if (b.half && b.half !== key && b.halfT > 0) { S.pts[i] += 4; MGH.pop('TWIN STARS +4!', T.x, T.y - 40, '#ffe680', 26); Sfx.star(); MGH.burst(S.pair.top.x, S.pair.top.y, ['#ffe680', '#fff'], 16); MGH.burst(S.pair.bot.x, S.pair.bot.y, ['#ffe680', '#fff'], 16); S.pair = null; S.pairT = 6; b.half = null; } else if (!b.half) { b.half = key; b.halfT = 3; Sfx.tone(880, 0.08, 'triangle', 0.05); MGH.pop('½!', T.x, T.y - 40, '#ffe680', 22); } } });
      if (b.safe <= 0) for (const s of S.spikes) { const T = tw[s.bot]; if (Math.hypot(s.x - T.x, s.y - T.y) < s.r + 16) { b.stun = 0.9; b.safe = 2; if (S.pts[i] > 0) S.pts[i]--; MGH.pop('ouch −1', T.x, T.y - 50, '#ff9a9a', 20); Sfx.thud(); break; } }
    });
    while (S.stars.filter(s => !s.bot).length < 3) this.spawn(S, 0); while (S.stars.filter(s => s.bot).length < 3) this.spawn(S, 1);
    S.stars.forEach(s => { s.t += dt; });
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.stun > 0) return;
    // everything as seen from the top twin: bottom things are mirrored up
    const tgts = S.stars.map(s => ({ x: s.x, y: s.bot ? this.my(s.y) : s.y, v: 1 }));
    if (S.pair) { if (b.half !== 'top') tgts.push({ x: S.pair.top.x, y: S.pair.top.y, v: b.half ? 6 : 3 }); if (b.half !== 'bot') tgts.push({ x: S.pair.bot.x, y: this.my(S.pair.bot.y), v: b.half ? 6 : 3 }); }
    let best = null, bs = -1e9; tgts.forEach(T => { const s = T.v * 200 - Math.hypot(T.x - b.x, T.y - b.y); if (s > bs) { bs = s; best = T; } });
    let fx = 0, fy = 0; if (best) { const dx = best.x - b.x, dy = best.y - b.y, d = Math.hypot(dx, dy) || 1; fx = dx / d; fy = dy / d; }
    S.spikes.forEach(s => { const sx = s.x + s.vx * 0.2, sy = (s.bot ? this.my(s.y + s.vy * 0.2) : s.y + s.vy * 0.2), dx = b.x - sx, dy = b.y - sy, d = Math.hypot(dx, dy); if (d < 95) { const k = (95 - d) / 95 * 2.4; fx += dx / (d || 1) * k; fy += dy / (d || 1) * k; } });
    const l = Math.hypot(fx, fy) || 1; v.ax = fx / l; v.ay = fy / l;
  },
  score(m, S) { return S.pts.slice(); },
  fmt(s) { return `${s} ★`; },
  hud(m, S, i) { return `★ ${S.pts[i]}`; },
  spike(g, s) { g.save(); g.translate(s.x, s.y); g.rotate(s.rot); g.fillStyle = s.bot ? '#6a3a9a' : '#5a5a6a'; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = k % 2 ? s.r * 0.7 : s.r * 1.25; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.fillStyle = s.bot ? '#9a6ac8' : '#8a8a9a'; g.beginPath(); g.arc(0, 0, s.r * 0.7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(-5, -5, 5, 0, 7); g.fill(); g.restore(); },
  draw(m, S, g) {
    // the sunny world on top, the mirror world below
    g.fillStyle = MGH.grad(g, 40, this.YM, ['#9ad8ff', '#bfe8a0', '#7cc860']); g.fillRect(0, 40, 1280, this.YM - 40);
    for (let k = 0; k < 60; k++) { g.fillStyle = k % 4 ? 'rgba(40,110,40,0.3)' : '#ffffff'; const x = MGH.hash(k) * 1280, y = 130 + MGH.hash(k + 20) * 250; if (k % 4) { g.fillRect(x, y, 2, 7); g.fillRect(x + 4, y + 2, 2, 5); } else { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } }
    g.fillStyle = MGH.grad(g, this.YM, 720, ['#4a2a7a', '#2a1a5a', '#1a1040']); g.fillRect(0, this.YM, 1280, 720 - this.YM);
    for (let k = 0; k < 14; k++) { const y = this.YM + 30 + k * 22, a = 0.06 + 0.04 * Math.sin(m.t * 2 + k); g.strokeStyle = `rgba(180,160,255,${a})`; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 1280; x += 40) g.lineTo(x, y + Math.sin(x * 0.02 + m.t * 2 + k) * 3); g.stroke(); }
    g.fillStyle = MGH.grad(g, this.YM - 6, this.YM + 6, ['#ffffff', '#c8e8ff', '#9a8aff']); g.fillRect(0, this.YM - 4, 1280, 8); g.fillStyle = `rgba(255,255,255,${0.4 + 0.3 * Math.sin(m.t * 3)})`; g.fillRect(((m.t * 300) % 1500) - 200, this.YM - 4, 160, 8);
    S.stars.forEach(s => { if (s.bot) MGH.glow(g, s.x, s.y, 24, 'rgba(200,160,255,0.5)'); P27.star(g, s.x, s.y + Math.sin(s.t * 3) * 3, 13, s.bot ? '#e0c8ff' : '#fff2a0', s.t * 0.5); });
    if (S.pair) [S.pair.top, S.pair.bot].forEach((P, k) => { MGH.glow(g, P.x, P.y, 40, 'rgba(255,220,80,0.7)'); g.save(); g.translate(P.x, P.y); g.scale(1, k ? -1 : 1); P27.star(g, 0, 0, 20, '#ffcc22', m.t); g.fillStyle = '#7a4a00'; g.font = 'bold 12px Georgia'; g.textAlign = 'center'; g.fillText('½', 0, 5); g.restore(); if (S.pair.t < 2 && Math.floor(m.t * 8) % 2) return; });
    S.spikes.forEach(s => this.spike(g, s));
    // top twins
    P27.sortDraw(S.b.map((b, i) => ({ y: b.y, f: () => { MGH.shadow(g, b.x, b.y + 26, 18); if (b.safe > 0 && Math.floor(m.t * 10) % 2) g.globalAlpha = 0.55; MGH.drawBody(g, b, m.players[i], '', b.stun > 0 ? 'hurt' : b.half ? 'determined' : null); g.globalAlpha = 1; if (b.half) MGH.text(g, '½', b.x + 24, b.y - 46, 18, '#ffe680', 'center', 'bold'); } })));
    // mirror twins: drawn as reflections, upside-down
    g.save(); g.translate(0, 2 * this.YM); g.scale(1, -1);
    S.b.slice().sort((a, c) => c.y - a.y).forEach(b => { const i = S.b.indexOf(b); g.globalAlpha = b.safe > 0 && Math.floor(m.t * 10) % 2 ? 0.45 : 0.85; MGH.drawBody(g, b, m.players[i], '', b.stun > 0 ? 'hurt' : null); });
    g.restore(); g.globalAlpha = 1;
    S.b.forEach((b, i) => { g.strokeStyle = m.players[i].color; g.globalAlpha = 0.35; g.lineWidth = 2; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(b.x, b.y + 20); g.lineTo(b.x, this.my(b.y) - 20); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; });
  },
});
