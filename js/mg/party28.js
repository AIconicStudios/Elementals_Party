'use strict';
// Carousel Chaos, Factory Floor, Portal Panic, Tilt Table and Twin Trouble: five more movement games

// ======================================================================== CAROUSEL CHAOS
MG.def({
  id: 'carousel', name: 'Carousel Chaos', type: 'Arena', controls: 'Move + button', dur: 60,
  rows: [['stick', 'Run on the spinning carousel'], ['a', 'Shove dash']],
  how: 'A giant carousel spinning faster and faster! The spin flings you outwards, so lean in as you run. Grab the stars riding on the floor (gold = 3). Press A to dash and shove rivals — anyone flung off the edge loses 2 stars. It changes direction now and then — watch for the warning!',
  wins: 'Most stars after 60 seconds.',
  CX: 640, CY: 412, R: 290, HUB: 46,
  init(m, S) {
    S.th = 0; S.w = 0.5; S.dir = 1; S.flipT = 0; S.warn = 0;
    S.b = m.players.map((p, i) => { const a = i * Math.PI / 2 + 0.6; return Object.assign(MGH.body(this.CX + Math.cos(a) * 140, this.CY + Math.sin(a) * 140, 21), { fall: 0, cd: 0, dash: 0, fx: 0, fy: 0 }); });
    S.pts = [0, 0, 0, 0]; S.stars = []; S.respawn = 0; S.falls = 0; for (let k = 0; k < 4; k++) this.spawn(S);
    S.poles = [0, 1, 2, 3, 4, 5].map(k => ({ x: this.CX + Math.cos(k * Math.PI / 3) * 175, y: this.CY + Math.sin(k * Math.PI / 3) * 175, k }));
  },
  spawn(S) { for (let t = 0; t < 20; t++) { const a = R.range(0, 7), r = R.range(80, 268), s = { x: this.CX + Math.cos(a) * r, y: this.CY + Math.sin(a) * r, gold: Math.random() < 0.15, t: R.range(0, 6) }; if (S.poles ? S.poles.every(p => Math.hypot(p.x - s.x, p.y - s.y) > 40) : true) { S.stars.push(s); return; } } },
  W(S, x, y) { const c = Math.cos(S.th), s = Math.sin(S.th), dx = x - this.CX, dy = y - this.CY; return { x: this.CX + dx * c - dy * s, y: this.CY + dx * s + dy * c }; },
  update(m, S, dt) {
    S.w = Math.min(1.45, 0.5 + m.t / 60 * 1.05); S.flipT += dt;
    if (S.flipT > 11) { S.warn += dt; if (S.warn > 1.5) { S.dir *= -1; S.flipT = 0; S.warn = 0; Sfx.whoosh(); } }
    const w = S.w * S.dir * (S.warn > 0 ? Math.max(0.15, 1 - S.warn / 1.5) : 1); S.th += w * dt;
    const c = Math.cos(-S.th), s = Math.sin(-S.th);
    S.b.forEach((b, i) => {
      b.cd -= dt; b.dash -= dt;
      if (b.fall > 0) { b.fall += dt; b.fx += b.fvx * dt; b.fy += b.fvy * dt; if (b.fall > 1.6) { const a = R.range(0, 7); b.fall = 0; b.x = this.CX + Math.cos(a) * 90; b.y = this.CY + Math.sin(a) * 90; b.vx = b.vy = 0; } return; }
      const ax = m.axis(i), ix = ax.x * c - ax.y * s, iy = ax.x * s + ax.y * c; // stick in the carousel's turning frame
      MGH.steer(b, ix, iy, dt, 2000, b.dash > 0 ? 620 : 320, b.dash > 0 ? 2 : 6);
      const px = b.x - this.CX, py = b.y - this.CY;
      b.vx += (w * w * px + 0.8 * w * b.vy) * dt; b.vy += (w * w * py - 0.8 * w * b.vx) * dt; // fling outwards + a little sideways drift
      if (m.pressed(i, 'a') && b.cd <= 0) { b.cd = 1.3; b.dash = 0.22; b.vx += b.face.x * 560; b.vy += b.face.y * 560; Sfx.whoosh(); }
      b.x += b.vx * dt; b.y += b.vy * dt;
      const d = Math.hypot(b.x - this.CX, b.y - this.CY);
      if (d < this.HUB + b.r) { const nx = (b.x - this.CX) / (d || 1), ny = (b.y - this.CY) / (d || 1); b.x = this.CX + nx * (this.HUB + b.r); b.y = this.CY + ny * (this.HUB + b.r); }
      S.poles.forEach(p => { const dx = b.x - p.x, dy = b.y - p.y, dd = Math.hypot(dx, dy) || 1; if (dd < b.r + 13) { b.x = p.x + dx / dd * (b.r + 13); b.y = p.y + dy / dd * (b.r + 13); } });
      if (d > this.R + 6) { // flung off!
        const P = this.W(S, b.x, b.y), tv = { x: -(b.y - this.CY) * w, y: (b.x - this.CX) * w }, cc = Math.cos(S.th), ss = Math.sin(S.th), vx = b.vx + tv.x, vy = b.vy + tv.y;
        b.fall = 0.001; S.falls++; b.fx = P.x; b.fy = P.y; b.fvx = vx * cc - vy * ss; b.fvy = vx * ss + vy * cc; const lost = Math.min(2, S.pts[i]); S.pts[i] -= lost; Sfx.whoosh(false); MGH.pop(lost ? `−${lost}` : 'whoa!', P.x, P.y - 60, '#ff9a9a', 24); MGH.shake(4);
      }
      S.stars = S.stars.filter(st => { if (Math.hypot(st.x - b.x, st.y - b.y) < 32) { const v = st.gold ? 3 : 1; S.pts[i] += v; Sfx.coin(); const P = this.W(S, st.x, st.y); MGH.pop(`+${v}`, P.x, P.y - 20, m.players[i].color, 22); return false; } return true; });
    });
    const live = S.b.filter(b => !b.fall);
    // dashing into someone really knocks them
    for (let a = 0; a < live.length; a++) for (let q = a + 1; q < live.length; q++) { const A = live[a], B = live[q], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1; if (d < A.r + B.r) { const k = (A.dash > 0 || B.dash > 0) ? 1.9 : 0.9, nx = dx / d, ny = dy / d, rel = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny, o = (A.r + B.r - d) / 2; A.x -= nx * o; A.y -= ny * o; B.x += nx * o; B.y += ny * o; if (rel < 0) { const j = -rel * k; A.vx -= nx * j; A.vy -= ny * j; B.vx += nx * j; B.vy += ny * j; if (k > 1) Sfx.punch(); } } }
    S.stars.forEach(st => { st.t += dt; });
    if (S.stars.length < 4) { S.respawn += dt; if (S.respawn > 0.8) { S.respawn = 0; this.spawn(S); } }
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i]; v.a = false; v.ax = v.ay = 0; if (b.fall) return;
    const w = S.w * S.dir, px = b.x - this.CX, py = b.y - this.CY, r = Math.hypot(px, py) || 1;
    let best = null, bs = -1e9; S.stars.forEach(st => { const sr = Math.hypot(st.x - this.CX, st.y - this.CY), s = (st.gold ? 300 : 120) - Math.hypot(st.x - b.x, st.y - b.y) - Math.max(0, sr - 220) * 2; if (s > bs) { bs = s; best = st; } });
    let fx = 0, fy = 0; if (best) { const dx = best.x - b.x, dy = best.y - b.y, d = Math.hypot(dx, dy) || 1; fx = dx / d; fy = dy / d; }
    const inward = clamp((w * w * r) / 1100 + (r > this.R * 0.75 ? (r - this.R * 0.75) / 40 : 0), 0, 2.4); fx -= px / r * inward; fy -= py / r * inward;
    const l = Math.hypot(fx, fy) || 1; fx /= l; fy /= l;
    // world-frame stick from the turning-frame wish
    const c = Math.cos(S.th), s = Math.sin(S.th); v.ax = fx * c - fy * s; v.ay = fx * s + fy * c;
    if (b.cd <= 0) S.b.forEach((o, j) => { if (j === i || o.fall) return; const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy), orr = Math.hypot(o.x - this.CX, o.y - this.CY); if (d < 90 && orr > 170 && (dx * (o.x - this.CX) + dy * (o.y - this.CY)) / (d * orr) > 0.5 && Math.random() < 0.08) { const ux = dx / d, uy = dy / d; b.face = { x: ux, y: uy }; v.ax = ux * c - uy * s; v.ay = ux * s + uy * c; v.a = true; } });
  },
  score(m, S) { return S.pts.slice(); },
  fmt(s) { return `${s} ★`; },
  hud(m, S, i) { return `★ ${S.pts[i]}${S.b[i].cd > 0 ? '' : ' · A ready'}`; },
  draw(m, S, g) {
    // night fairground
    g.fillStyle = MGH.grad(g, 40, 720, ['#1a1040', '#3a1a5a', '#2a1030']); g.fillRect(0, 40, 1280, 680);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(m.t * 2 + k)})`; g.fillRect(MGH.hash(k) * 1280, 50 + MGH.hash(k + 7) * 120, 2, 2); }
    for (let k = 0; k < 2; k++) { g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 1.5; g.beginPath(); for (let x = 0; x <= 1280; x += 20) g.lineTo(x, 70 + k * 40 + Math.sin(x / 1280 * Math.PI * 4) * 14); g.stroke(); for (let x = 10; x < 1280; x += 40) { const y = 70 + k * 40 + Math.sin(x / 1280 * Math.PI * 4) * 14, col = ['#ff5a5a', '#ffe14d', '#5ab8ff', '#8af06a'][(x / 40 + k) % 4 | 0]; MGH.glow(g, x, y + 4, 10, col, 0.6 + 0.4 * Math.sin(m.t * 5 + x)); g.fillStyle = col; g.beginPath(); g.arc(x, y + 4, 3, 0, 7); g.fill(); } }
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(this.CX, this.CY + 22, this.R + 20, this.R + 10, 0, 0, 7); g.fill();
    // the turning floor
    g.save(); g.translate(this.CX, this.CY); g.rotate(S.th);
    g.fillStyle = '#7a3a2a'; g.beginPath(); g.arc(0, 8, this.R + 8, 0, 7); g.fill();
    for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? '#ffe6c8' : '#ff8a6a'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, this.R, k * Math.PI / 8, (k + 1) * Math.PI / 8); g.closePath(); g.fill(); }
    g.strokeStyle = '#c8a040'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, this.R, 0, 7); g.stroke();
    for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; g.fillStyle = (k + Math.floor(m.t * 6)) % 2 ? '#fff6c0' : '#ffb030'; g.beginPath(); g.arc(Math.cos(a) * this.R, Math.sin(a) * this.R, 4, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 175, 0, 7); g.stroke();
    g.restore();
    if (S.warn > 0 && Math.floor(m.t * 8) % 2) MGH.label(g, '⚠ Changing direction!', 640, 92, 24, '#ffe680');
    const ents = [];
    S.stars.forEach(st => { const P = this.W(S, st.x, st.y); ents.push({ y: P.y - 30, f: () => { if (st.gold) MGH.glow(g, P.x, P.y, 30, 'rgba(255,220,80,0.6)'); P27.star(g, P.x, P.y + Math.sin(st.t * 3) * 3, st.gold ? 16 : 13, st.gold ? '#ffcc22' : '#fff6b0', st.t); } }); });
    S.poles.forEach(p => { const P = this.W(S, p.x, p.y), bob = Math.sin(m.t * 2 + p.k * 1.3) * 10; ents.push({ y: P.y, f: () => {
      g.fillStyle = '#e8d8a0'; g.fillRect(P.x - 4, P.y - 150, 8, 150); for (let y = 0; y < 150; y += 16) { g.fillStyle = '#e8402e'; g.fillRect(P.x - 4, P.y - 150 + y, 8, 7); }
      // a carousel pony (simple, rounded, original)
      const col = ['#ffffff', '#ffd0e8', '#d0e8ff', '#fff0c0', '#e0d0ff', '#d0ffe0'][p.k], y0 = P.y - 70 + bob; g.fillStyle = col; g.beginPath(); g.ellipse(P.x, y0, 28, 15, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(P.x + 24, y0 - 16, 9, 15, 0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(P.x + 32, y0 - 26, 11, 7, 0.2, 0, 7); g.fill();
      g.strokeStyle = col; g.lineWidth = 5; [[-16, 1], [-8, -1], [10, 1], [18, -1]].forEach(([dx, s]) => { g.beginPath(); g.moveTo(P.x + dx, y0 + 8); g.lineTo(P.x + dx + s * 4, y0 + 26); g.stroke(); });
      g.fillStyle = ['#ff5a8a', '#5ab8ff', '#ffb030', '#8af06a', '#b88aff', '#ff7a5a'][p.k]; g.fillRect(P.x - 10, y0 - 15, 20, 8); g.beginPath(); g.moveTo(P.x + 22, y0 - 30); g.quadraticCurveTo(P.x + 10, y0 - 20, P.x + 14, y0 - 4); g.lineTo(P.x + 20, y0 - 8); g.fill(); g.fillStyle = '#2a1a3a'; g.beginPath(); g.arc(P.x + 34, y0 - 28, 2, 0, 7); g.fill(); } }); });
    S.b.forEach((b, i) => { if (b.fall > 0) { const k = Math.max(0, 1 - b.fall / 1.2); if (k > 0) ents.push({ y: 999, f: () => { g.save(); g.globalAlpha = k; g.translate(b.fx, b.fy); g.rotate(b.fall * 8); g.scale(k, k); Char.draw(g, 0, 0, 22, m.players[i].el.id, m.players[i].color, { mood: 'shock', seed: i }); g.restore(); } }); return; }
      const P = this.W(S, b.x, b.y), cc = Math.cos(S.th), ss = Math.sin(S.th); ents.push({ y: P.y, f: () => { const o = { x: P.x, y: P.y, vx: b.vx * cc - b.vy * ss, vy: b.vx * ss + b.vy * cc, r: b.r, alive: true, face: { x: b.face.x * cc - b.face.y * ss, y: b.face.x * ss + b.face.y * cc }, _lean: b._lean, _psp: b._psp, _sq: b._sq }; MGH.shadow(g, P.x, P.y + 28, 18); if (b.dash > 0) MGH.glow(g, P.x, P.y, 40, m.players[i].color); MGH.drawBody(g, o, m.players[i], '', b.dash > 0 ? 'determined' : null); b._lean = o._lean; b._psp = o._psp; b._sq = o._sq; } }); });
    P27.sortDraw(ents);
    // the hub canopy on top
    g.fillStyle = '#c8402e'; g.beginPath(); g.arc(this.CX, this.CY - 20, this.HUB + 8, 0, 7); g.fill(); for (let k = 0; k < 8; k++) { const a = S.th + k * Math.PI / 4; g.fillStyle = k % 2 ? '#fff0d0' : '#e85a3a'; g.beginPath(); g.moveTo(this.CX, this.CY - 20); g.arc(this.CX, this.CY - 20, this.HUB + 8, a, a + Math.PI / 4); g.closePath(); g.fill(); }
    g.fillStyle = '#ffd040'; g.beginPath(); g.arc(this.CX, this.CY - 20, 10, 0, 7); g.fill();
  },
});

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

// ======================================================================== TILT TABLE
MG.def({
  id: 'tilttable', name: 'Tilt Table', type: 'Team', mode: '2v2', controls: 'Move', dur: 70,
  rows: [['stick', 'Walk — where you stand tips the table']],
  how: 'Everyone stands on one giant balancing table. Your weight tips it: stand on one side and the table leans that way, and the marbles roll downhill! Get marbles into the OTHER team\'s pockets (Red\'s pockets are on the left, Blue\'s on the right). You can also kick marbles by running into them. Gold marbles are worth 3.',
  wins: 'The team that sinks more marbles.',
  X0: 150, X1: 1130, Y0: 150, Y1: 680, PR: 44,
  init(m, S) {
    const k = [0, 0];
    S.b = m.players.map((p, i) => { const t = m.teamOf(i), j = k[t]++; return MGH.body(t ? 820 : 460, 300 + j * 230, 22); });
    S.tilt = { x: 0, y: 0 }; S.goals = [0, 0]; S.balls = []; for (let n = 0; n < 4; n++) this.ball(S, n * 0.3);
    S.pk = [0, 1].map(t => [250, 415, 580].map(y => ({ x: t ? this.X1 : this.X0, y, t })));
  },
  ball(S, wait = 1) { S.balls.push({ x: 640 + R.range(-40, 40), y: 415 + R.range(-120, 120), vx: R.range(-30, 30), vy: R.range(-30, 30), r: 17, gold: Math.random() < 0.15, wait, sink: 0 }); },
  update(m, S, dt) {
    const cx = (this.X0 + this.X1) / 2, cy = (this.Y0 + this.Y1) / 2, hw = (this.X1 - this.X0) / 2, hh = (this.Y1 - this.Y0) / 2;
    let tx = 0, ty = 0; S.b.forEach(b => { tx += (b.x - cx) / hw * 0.3; ty += (b.y - cy) / hh * 0.3; });
    S.tilt.x += (tx - S.tilt.x) * Math.min(1, 2.2 * dt); S.tilt.y += (ty - S.tilt.y) * Math.min(1, 2.2 * dt);
    S.b.forEach((b, i) => { const ax = m.axis(i); MGH.steer(b, ax.x, ax.y, dt, 1900, 300); b.vx += S.tilt.x * 40 * dt; b.vy += S.tilt.y * 40 * dt; MGH.integrate(b, dt, this.X0 + 10, this.Y0 + 10, this.X1 - 10, this.Y1 - 10); });
    MGH.collide(S.b, 0.6);
    S.balls.forEach(B => {
      if (B.sink > 0) { B.sink += dt; return; }
      if (B.wait > 0) { B.wait -= dt; return; }
      B.vx += S.tilt.x * 560 * dt; B.vy += S.tilt.y * 560 * dt; const f = Math.exp(-0.5 * dt); B.vx *= f; B.vy *= f;
      const sp = Math.hypot(B.vx, B.vy); if (sp > 620) { B.vx *= 620 / sp; B.vy *= 620 / sp; }
      B.x += B.vx * dt; B.y += B.vy * dt;
      // pockets
      for (const t of [0, 1]) for (const P of S.pk[t]) if (Math.hypot(B.x - P.x, B.y - P.y) < this.PR) { B.sink = 0.001; B.px = P.x; B.py = P.y; const v = B.gold ? 3 : 1, sc = 1 - t; S.goals[sc] += v; MGH.pop(`${MG.TEAMN[sc]} +${v}`, P.x + (t ? -60 : 60), P.y - 30, MG.TEAMC[sc], 26); Sfx.tone(t ? 520 : 660, 0.2, 'triangle', 0.07, -200); MGH.burst(P.x, P.y, ['#fff', MG.TEAMC[sc]], 12); }
      if (B.sink) return;
      if (B.x < this.X0 + B.r) { B.x = this.X0 + B.r; B.vx = Math.abs(B.vx) * 0.6; } if (B.x > this.X1 - B.r) { B.x = this.X1 - B.r; B.vx = -Math.abs(B.vx) * 0.6; }
      if (B.y < this.Y0 + B.r) { B.y = this.Y0 + B.r; B.vy = Math.abs(B.vy) * 0.6; } if (B.y > this.Y1 - B.r) { B.y = this.Y1 - B.r; B.vy = -Math.abs(B.vy) * 0.6; }
      // players kick marbles (marbles are light)
      S.b.forEach(b => { const dx = B.x - b.x, dy = B.y - b.y, d = Math.hypot(dx, dy) || 1, min = B.r + b.r; if (d < min) { const nx = dx / d, ny = dy / d; B.x = b.x + nx * min; B.y = b.y + ny * min; const rel = (B.vx - b.vx) * nx + (B.vy - b.vy) * ny; if (rel < 0) { B.vx -= nx * rel * 1.9; B.vy -= ny * rel * 1.9; } B.vx += nx * 140; B.vy += ny * 140; if (rel < -150) Sfx.tone(900, 0.04, 'sine', 0.04); } });
    });
    for (let a = 0; a < S.balls.length; a++) for (let q = a + 1; q < S.balls.length; q++) { const A = S.balls[a], B = S.balls[q]; if (A.sink || B.sink || A.wait > 0 || B.wait > 0) continue; const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1; if (d < A.r + B.r) { const nx = dx / d, ny = dy / d, o = (A.r + B.r - d) / 2, rel = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny; A.x -= nx * o; A.y -= ny * o; B.x += nx * o; B.y += ny * o; if (rel < 0) { A.vx += nx * rel; A.vy += ny * rel; B.vx -= nx * rel; B.vy -= ny * rel; } } }
    const n0 = S.balls.length; S.balls = S.balls.filter(B => !(B.sink > 0.6)); for (let k = S.balls.length; k < n0; k++) this.ball(S, 1);
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], b = S.b[i], t = m.teamOf(i), dir = t === 0 ? 1 : -1, mate = m.mates(i)[0]; v.a = false;
    const myX = t === 0 ? this.X0 : this.X1, foeX = t === 0 ? this.X1 : this.X0, live = S.balls.filter(B => !B.sink && B.wait <= 0);
    // danger: a marble heading for our own pockets
    const danger = live.filter(B => Math.abs(B.x - myX) < 330 && (B.vx * -dir) > -40).sort((a, c) => Math.abs(a.x - myX) - Math.abs(c.x - myX))[0];
    const anchor = mate !== undefined && i > mate;
    if (danger && (!anchor || Math.abs(danger.x - myX) < 180)) { P27.to(v, b, danger.x - dir * 30, danger.y); return; }
    if (anchor) { const avgY = live.length ? live.reduce((s, B) => s + B.y, 0) / live.length : 415; P27.to(v, b, foeX - dir * 120, clamp(avgY, 220, 610), 30); return; }
    // striker: get behind the marble nearest the rival pockets and kick it
    const B = live.sort((a, c) => Math.abs(a.x - foeX) - Math.abs(c.x - foeX))[0]; if (!B) { P27.to(v, b, 640, 415); return; }
    const pk = S.pk[1 - t].slice().sort((a, c) => Math.hypot(a.x - B.x, a.y - B.y) - Math.hypot(c.x - B.x, c.y - B.y))[0], dx = pk.x - B.x, dy = pk.y - B.y, dl = Math.hypot(dx, dy) || 1;
    const px = B.x - dx / dl * 40, py = B.y - dy / dl * 40; if (Math.hypot(px - b.x, py - b.y) > 26 && ((b.x - B.x) * dx + (b.y - B.y) * dy) > 0) P27.to(v, b, B.x - dx / dl * 40 + dy / dl * 60, B.y - dy / dl * 40 - dx / dl * 60); else if (Math.hypot(px - b.x, py - b.y) > 26) P27.to(v, b, px, py); else P27.to(v, b, B.x + dx / dl * 50, B.y + dy / dl * 50);
  },
  score(m, S) { return [0, 1, 2, 3].map(i => S.goals[m.teamOf(i)]); },
  fmt(s) { return `${s} marbles`; },
  hud(m, S, i) { return `🔴 ${S.goals[0]} : ${S.goals[1]} 🔵`; },
  draw(m, S, g) {
    // a games room: rug and wallpaper
    g.fillStyle = '#3a2440'; g.fillRect(0, 40, 1280, 680); for (let x = 0; x < 1280; x += 40) { g.fillStyle = (x / 40) % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)'; g.fillRect(x, 40, 40, 680); }
    const tx = S.tilt.x, ty = S.tilt.y, X0 = this.X0, Y0 = this.Y0, W = this.X1 - X0, H = this.Y1 - Y0;
    // pivot shadow shifts with the tilt
    g.fillStyle = 'rgba(0,0,0,0.45)'; MGH.rr(g, X0 - 26 + tx * 20, Y0 - 16 + ty * 20 + 16, W + 52, H + 40, 30); g.fill();
    g.fillStyle = '#6a3a1a'; MGH.rr(g, X0 - 26, Y0 - 26, W + 52, H + 52, 30); g.fill(); g.fillStyle = '#8a5028'; MGH.rr(g, X0 - 20, Y0 - 20, W + 40, H + 40, 26); g.fill();
    const tg = g.createLinearGradient(640 - tx * 500, 415 - ty * 280, 640 + tx * 500, 415 + ty * 280); tg.addColorStop(0, '#d8a868'); tg.addColorStop(1, '#a87038'); g.fillStyle = tg; g.fillRect(X0, Y0, W, H);
    for (let y = Y0 + 20; y < this.Y1; y += 44) { g.strokeStyle = 'rgba(90,50,20,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X0, y); for (let x = X0; x <= this.X1; x += 40) g.lineTo(x, y + Math.sin(x * 0.02 + y) * 4); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(640, Y0); g.lineTo(640, this.Y1); g.stroke(); g.setLineDash([]);
    g.fillStyle = MG.TEAMC[0]; g.globalAlpha = 0.12; g.fillRect(X0, Y0, 160, H); g.fillStyle = MG.TEAMC[1]; g.fillRect(this.X1 - 160, Y0, 160, H); g.globalAlpha = 1;
    [0, 1].forEach(t => S.pk[t].forEach(P => { g.fillStyle = '#100808'; g.beginPath(); g.arc(P.x, P.y, this.PR, 0, 7); g.fill(); g.strokeStyle = MG.TEAMC[t]; g.lineWidth = 6; g.beginPath(); g.arc(P.x, P.y, this.PR + 3, 0, 7); g.stroke(); }));
    // level bubble
    g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, 560, 58, 160, 64, 14); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(640, 90, 24, 0, 7); g.stroke(); g.beginPath(); g.moveTo(616, 90); g.lineTo(664, 90); g.moveTo(640, 66); g.lineTo(640, 114); g.stroke();
    g.fillStyle = '#9af06a'; g.beginPath(); g.arc(640 - clamp(tx, -1, 1) * 20, 90 - clamp(ty, -1, 1) * 20, 7, 0, 7); g.fill();
    MGH.label(g, `${MG.TEAMN[0]} ${S.goals[0]}`, 300, 90, 26, MG.TEAMC[0]); MGH.label(g, `${MG.TEAMN[1]} ${S.goals[1]}`, 980, 90, 26, MG.TEAMC[1]);
    const ents = [];
    S.balls.forEach(B => { if (B.wait > 0 && Math.floor(m.t * 8) % 2) return; const k = B.sink > 0 ? Math.max(0, 1 - B.sink / 0.4) : 1; if (k <= 0) return; const x = B.sink ? B.px + (B.x - B.px) * k : B.x, y = B.sink ? B.py + (B.y - B.py) * k : B.y;
      ents.push({ y, f: () => { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 4, y + B.r * 0.7, B.r * k, B.r * 0.4 * k, 0, 0, 7); g.fill(); const gr = g.createRadialGradient(x - 5, y - 6, 2, x, y, B.r * k); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, B.gold ? '#ffe070' : '#8ad0ff'); gr.addColorStop(1, B.gold ? '#a07010' : '#2a5ab0'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, B.r * k, 0, 7); g.fill(); if (B.gold) MGH.glow(g, x, y, 34, 'rgba(255,220,80,0.4)'); } }); });
    S.b.forEach((b, i) => ents.push({ y: b.y + 10, f: () => { MGH.shadow(g, b.x, b.y + 30, 20); MGH.drawBody(g, b, m.players[i]); } }));
    P27.sortDraw(ents);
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
