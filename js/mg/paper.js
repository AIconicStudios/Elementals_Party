'use strict';
// ===================================================================== PAPER KINGDOMS
// A papercraft arena on one big sheet of paper. Collect folded paper stars and stack them onto your paper castle.
// Stand on one of the four fold tabs and press A to FOLD that half of the sheet over the other: everyone and
// everything on that half is flipped across — and anyone standing on the crease gets squished home, dropping their stars.
MG.def({
  id: 'paperkingdoms', name: 'Paper Kingdoms', type: 'Arena', controls: 'Move + A', dur: 60,
  rows: [['stick', 'Run'], ['a', 'On a fold tab: FOLD the sheet · elsewhere: quick dash']],
  how: 'Everything is made of paper! Grab the folded paper STARS (carry up to 3) and bring them home to stack levels onto your castle. Stand on a FOLD TAB at the edge of the sheet and press A to fold that half over: everyone and every star on it flips to the other side — and anyone caught on the crease is squished back home and drops their stars. Tallest castle wins!',
  wins: 'Tallest paper castle.',
  SX0: 120, SX1: 1160, SY0: 150, SY1: 690, MX: 640, MY: 420,
  CASTLE: [[205, 235], [1075, 235], [205, 605], [1075, 605]],
  TABS: [{ k: 'top', x: 640, y: 150 }, { k: 'bottom', x: 640, y: 690 }, { k: 'left', x: 120, y: 420 }, { k: 'right', x: 1160, y: 420 }],
  PAPER: ['#ff8a8a', '#8ad0ff', '#9ae87a', '#ffd36a', '#c8a0ff', '#ffb0d8'],
  init(m, S) {
    S.b = [0, 1, 2, 3].map(i => Object.assign(MGH.body(this.CASTLE[i][0] + (i % 2 ? -70 : 70), this.CASTLE[i][1], 22), { carry: 0, cd: 0, dash: 0, stun: 0, h: 0, foldCd: 0 }));
    S.stars = []; S.sp = 0.5; S.fold = null; S.foldCd = 2; S.creases = []; S.bits = []; S.lv = [[], [], [], []];
    for (let k = 0; k < 5; k++) this.spawn(S);
  },
  inSheet(x, y) { return x > this.SX0 + 30 && x < this.SX1 - 30 && y > this.SY0 + 30 && y < this.SY1 - 30; },
  spawn(S) {
    for (let n = 0; n < 30; n++) { const x = R.range(this.SX0 + 60, this.SX1 - 60), y = R.range(this.SY0 + 60, this.SY1 - 50);
      if (this.CASTLE.some(([cx, cy]) => Math.hypot(cx - x, cy - y) < 130)) continue; if (Math.abs(x - this.MX) < 40 || Math.abs(y - this.MY) < 40) continue;
      S.stars.push({ x, y, ph: Math.random() * 6, col: R.pick(this.PAPER), fresh: 0.5 }); return; }
  },
  half(t, x, y) { return t === 'top' ? y < this.MY : t === 'bottom' ? y > this.MY : t === 'left' ? x < this.MX : x > this.MX; },
  mirror(t, o) { if (t === 'top' || t === 'bottom') o.y = 2 * this.MY - o.y; else o.x = 2 * this.MX - o.x; },
  onCrease(t, o) { return t === 'top' || t === 'bottom' ? Math.abs(o.y - this.MY) < 34 : Math.abs(o.x - this.MX) < 34; },
  startFold(m, S, i, tab) {
    S.fold = { t: 0, tab: tab.k, by: i }; S.foldCd = 3.5; S.folds = (S.folds || 0) + 1; S.b[i].foldCd = 6; Sfx.whoosh(true); Sfx.tone(260, 0.4, 'triangle', 0.05, 180);
    MGH.pop('FOLD!', tab.x, tab.y - 40, m.players[i].color, 34);
  },
  finishFold(m, S) {
    const t = S.fold.tab;
    // squish anyone on the crease first: home they go, stars scatter
    S.b.forEach((b, i) => { if (this.onCrease(t, b)) { for (let k = 0; k < b.carry; k++) S.stars.push({ x: Math.min(this.SX1 - 60, Math.max(this.SX0 + 60, b.x + R.range(-90, 90))), y: Math.min(this.SY1 - 60, Math.max(this.SY0 + 60, b.y + R.range(-90, 90))), ph: 0, col: R.pick(this.PAPER), fresh: 0.6 });
      b.carry = 0; b.stun = 1.1; b.x = this.CASTLE[i][0] + (i % 2 ? -70 : 70); b.y = this.CASTLE[i][1]; b.vx = b.vy = 0; MGH.pop('SQUISHED!', b.x, b.y - 60, '#ff5a6a', 26); Sfx.bad && Sfx.bad(); }
      else if (this.half(t, b.x, b.y)) { this.mirror(t, b); b.vx *= -0.3; b.vy *= -0.3; b.flip = 0.4; } });
    S.stars.forEach(s => { if (this.half(t, s.x, s.y)) { this.mirror(t, s); s.fresh = 0.3; } });
    S.creases.push({ t, a: 1 }); if (S.creases.length > 4) S.creases.shift();
    for (let k = 0; k < 26; k++) S.bits.push({ x: t === 'left' || t === 'right' ? this.MX : R.range(this.SX0, this.SX1), y: t === 'left' || t === 'right' ? R.range(this.SY0, this.SY1) : this.MY, vx: R.range(-160, 160), vy: R.range(-260, -60), r: R.range(0, 6), col: R.pick(this.PAPER), t: 0 });
    Sfx.thud(); S.fold = null;
  },
  update(m, S, dt) {
    S.sp -= dt; if (S.sp <= 0 && S.stars.length < 8) { this.spawn(S); S.sp = R.range(0.8, 1.4); }
    S.foldCd -= dt; S.stars.forEach(s => { s.ph += dt; s.fresh = Math.max(0, s.fresh - dt); });
    S.bits.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.r += dt * 6; }); S.bits = S.bits.filter(p => p.t < 1.4);
    S.creases.forEach(c => { c.a = Math.max(0.25, c.a - dt * 0.2); });
    if (S.fold) { S.fold.t += dt; if (S.fold.t >= 0.55) this.finishFold(m, S); }
    S.b.forEach((b, i) => {
      b.cd -= dt; b.dash -= dt; b.stun -= dt; b.foldCd -= dt; b.flip = Math.max(0, (b.flip || 0) - dt);
      const tab = this.TABS.find(t => Math.hypot(t.x - b.x, t.y - b.y) < 56);
      if (m.pressed(i, 'a') && b.stun <= 0) {
        if (tab && !S.fold && S.foldCd <= 0 && b.foldCd <= 0) this.startFold(m, S, i, tab);
        else if (b.cd <= 0) { b.cd = 1; b.dash = 0.22; Sfx.whoosh(false); }
      }
      const a = b.stun > 0 || S.fold ? { x: 0, y: 0 } : m.axis(i);
      MGH.steer(b, a.x, a.y, dt, b.dash > 0 ? 5200 : 2400, (b.dash > 0 ? 560 : 300) - b.carry * 22, 7); MGH.integrate(b, dt, this.SX0 - 20, this.SY0 - 10, this.SX1 + 20, this.SY1 + 16);
      if (S.fold) return;
      // pick up stars
      S.stars = S.stars.filter(s => { if (b.carry >= 3 || s.fresh > 0 || Math.hypot(s.x - b.x, s.y - b.y) > 34) return true; b.carry++; Sfx.pop(); return false; });
      // bank them at home
      const [cx, cy] = this.CASTLE[i]; if (b.carry && Math.hypot(cx - b.x, cy - b.y) < 78) { for (let k = 0; k < b.carry; k++) S.lv[i].push(R.pick(this.PAPER)); b.h += b.carry; MGH.pop(`+${b.carry} 🏰`, cx, cy - 80 - b.h * 9, m.players[i].color, 26); MGH.burst(cx, cy - 40, this.PAPER, 14, { speed: 220 }); Sfx.coin(); b.carry = 0; }
    });
    MGH.collide(S.b, 0.7);
  },
  bot(m, S, i) {
    const b = S.b[i], v = m.vin[i]; v.a = false; if (S.fold) return;
    const [cx, cy] = this.CASTLE[i];
    // fold trick: on a tab next to a half full of rivals carrying stars (and we're not on it)
    const tab = this.TABS.find(t => Math.hypot(t.x - b.x, t.y - b.y) < 56);
    if (tab && S.foldCd <= 0 && b.foldCd <= 0) { const rivals = S.b.filter((o, j) => j !== i && (this.onCrease(tab.k, o) && o.carry > 0 || this.half(tab.k, o.x, o.y) && o.carry >= 2)); if ((rivals.length && Math.random() < 0.3) || (b.plan === 'fold' && Math.random() < 0.03)) { v.a = true; b.plan = 'stars'; return; } }
    if (b.carry >= 3 || (b.carry > 0 && (m.t > 52 || Math.hypot(cx - b.x, cy - b.y) < 200))) { MGH.aim(m, i, cx, cy, b, 20); return; }
    // sometimes go hunting for a fold
    b.plan = b.plan && Math.random() > 0.004 ? b.plan : (Math.random() < 0.18 ? 'fold' : 'stars');
    if (b.plan === 'fold' && S.foldCd < 1.5 && b.foldCd <= 0) { const t = this.TABS.slice().sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]; MGH.aim(m, i, t.x, t.y, b, 20); return; }
    const s = S.stars.filter(s => s.fresh <= 0).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
    if (s) MGH.aim(m, i, s.x, s.y, b, 8); else MGH.aim(m, i, cx, cy, b, 20);
  },
  score(m, S) { return S.b.map(b => b.h); },
  fmt(s) { return `${s} level${s === 1 ? '' : 's'}`; },
  hud(m, S, i) { return `🏰 ${S.b[i].h}` + (S.b[i].carry ? `  ⭐${S.b[i].carry}` : ''); },

  // ------------------------------------------------------------------ drawing: everything is paper
  pstar(g, x, y, r, col, rot = 0) { // a folded paper star: five creased facets
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = 'rgba(60,40,20,0.18)'; g.beginPath(); g.ellipse(4, r * 0.95, r * 0.9, r * 0.25, 0, 0, 7); g.fill();
    const pts = []; for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * 0.45 : r, a = -Math.PI / 2 + k * Math.PI / 5; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    for (let k = 0; k < 10; k++) { const [x1, y1] = pts[k], [x2, y2] = pts[(k + 1) % 10]; g.fillStyle = k % 2 ? Char.shade(col, -0.18) : Char.shade(col, 0.12); g.beginPath(); g.moveTo(0, 0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.closePath(); g.fill(); }
    g.strokeStyle = Char.shade(col, -0.45); g.lineWidth = 1.5; g.beginPath(); pts.forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.stroke();
    g.restore();
  },
  castle(g, m, S, i, t) {
    const [cx, cy] = this.CASTLE[i], p = m.players[i], L = S.lv[i], base = cy + 40, W = 92;
    g.fillStyle = 'rgba(60,40,20,0.2)'; g.beginPath(); g.ellipse(cx + 8, base + 6, 70, 16, 0, 0, 7); g.fill();
    // the keep: a folded paper box in the player's colour
    const top = base - 60; g.fillStyle = Char.shade(p.color, 0.1); g.fillRect(cx - W / 2, top, W, 60); g.fillStyle = Char.shade(p.color, -0.2); g.fillRect(cx + W / 2 - 16, top, 16, 60);
    g.fillStyle = '#3a2a1a'; g.beginPath(); g.moveTo(cx - 14, base); g.lineTo(cx - 14, base - 26); g.arc(cx, base - 26, 14, Math.PI, 0); g.lineTo(cx + 14, base); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,20,10,0.55)'; g.lineWidth = 2; g.strokeRect(cx - W / 2, top, W, 60);
    // stacked paper levels
    let y = top; const lw = W - 10;
    const lh = Math.min(13, 150 / Math.max(1, L.length));
    L.forEach((c, k) => { const h = lh, w = lw - Math.min(30, k * 0.8), wob = Math.sin(t * 2 + k * 0.7) * Math.min(3, k * 0.15); y -= h;
      g.fillStyle = c; g.fillRect(cx - w / 2 + wob, y, w, h); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(cx + w / 2 - 10 + wob, y, 10, h); g.strokeStyle = 'rgba(40,20,10,0.4)'; g.lineWidth = 1; g.strokeRect(cx - w / 2 + wob, y, w, h); });
    // crenellations and a little flag
    const tw = lw - Math.min(30, L.length * 0.8); g.fillStyle = Char.shade(p.color, 0.25); for (let k = 0; k < 4; k++) g.fillRect(cx - tw / 2 + k * tw / 3.5, y - 12, tw / 6, 12);
    g.strokeStyle = '#5a3a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, y - 12); g.lineTo(cx, y - 52); g.stroke();
    const wv = Math.sin(t * 5 + i) * 5; g.fillStyle = p.color; g.beginPath(); g.moveTo(cx, y - 52); g.quadraticCurveTo(cx + 22, y - 48 + wv, cx + 40, y - 44); g.lineTo(cx, y - 32); g.closePath(); g.fill(); g.strokeStyle = Char.shade(p.color, -0.4); g.lineWidth = 1.5; g.stroke();
    MGH.text(g, String(S.b[i].h), cx, base + 30, 20, Char.shade(p.color, -0.45), 'center', 'bold');
  },
  draw(m, S, g) {
    const t = m.t, X0 = this.SX0, X1 = this.SX1, Y0 = this.SY0, Y1 = this.SY1;
    // the desk
    g.fillStyle = MGH.grad(g, 0, 720, ['#8a5a32', '#a8703e', '#7a4a26']); g.fillRect(0, 0, 1280, 720);
    g.strokeStyle = 'rgba(60,30,10,0.18)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(0, k * 56 + 10); g.bezierCurveTo(400, k * 56 + 30, 900, k * 56 - 10, 1280, k * 56 + 16); g.stroke(); }
    // pencils and scissors lying around
    g.save(); g.translate(1215, 300); g.rotate(1.3); g.fillStyle = '#ffcf3a'; g.fillRect(-90, -9, 160, 18); g.fillStyle = '#ffb0b0'; g.fillRect(-110, -9, 20, 18); g.fillStyle = '#f0d0a0'; g.beginPath(); g.moveTo(70, -9); g.lineTo(98, 0); g.lineTo(70, 9); g.closePath(); g.fill(); g.fillStyle = '#333'; g.beginPath(); g.moveTo(90, -3); g.lineTo(98, 0); g.lineTo(90, 3); g.fill(); g.restore();
    g.save(); g.translate(60, 560); g.rotate(-0.4); g.strokeStyle = '#e8323e'; g.lineWidth = 9; g.beginPath(); g.arc(-14, 18, 14, 0, 7); g.stroke(); g.beginPath(); g.arc(14, 18, 14, 0, 7); g.stroke(); g.fillStyle = '#c8ccd4'; g.beginPath(); g.moveTo(-6, 6); g.lineTo(6, -80); g.lineTo(10, -78); g.lineTo(2, 6); g.fill(); g.beginPath(); g.moveTo(6, 6); g.lineTo(-6, -80); g.lineTo(-10, -78); g.lineTo(-2, 6); g.fill(); g.restore();
    // the sheet (its shadow, then the paper with fibres and old creases)
    g.fillStyle = 'rgba(40,20,5,0.35)'; g.fillRect(X0 + 10, Y0 + 14, X1 - X0, Y1 - Y0);
    g.fillStyle = MGH.grad(g, Y0, Y1, ['#fffaf0', '#f6efde', '#efe6d0']); g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    g.strokeStyle = 'rgba(160,140,100,0.12)'; g.lineWidth = 1; for (let k = 0; k < 40; k++) { const x = X0 + MGH.hash(k) * (X1 - X0), y = Y0 + MGH.hash(k + 50) * (Y1 - Y0); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 * MGH.hash(k + 9) - 15, y + 12 * MGH.hash(k + 3)); g.stroke(); }
    g.strokeStyle = 'rgba(120,100,70,0.18)'; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(this.MX, Y0); g.lineTo(this.MX, Y1); g.moveTo(X0, this.MY); g.lineTo(X1, this.MY); g.stroke(); g.setLineDash([]);
    // pencil doodles and cut-out paper trees that make the sheet feel hand-made
    g.save(); g.strokeStyle = 'rgba(90,90,110,0.35)'; g.lineWidth = 2; g.lineCap = 'round';
    [[420, 205], [860, 640], [470, 600], [820, 215]].forEach(([x, y], k) => { if (k % 2) { g.beginPath(); for (let a = 0; a < 6.4; a += 0.4) g.lineTo(x + Math.cos(a) * (18 + 6 * Math.sin(a * 3)), y + Math.sin(a) * 10); g.stroke(); } else { g.beginPath(); g.moveTo(x - 20, y); g.quadraticCurveTo(x - 10, y - 16, x, y); g.quadraticCurveTo(x + 10, y - 16, x + 20, y); g.stroke(); } });
    g.restore();
    [[330, 175], [950, 175], [330, 668], [950, 668], [560, 175], [720, 668]].forEach(([x, y], k) => { const s2 = 0.8 + (k % 3) * 0.15;
      g.save(); g.translate(x, y); g.scale(s2, s2); g.fillStyle = 'rgba(60,40,20,0.18)'; g.beginPath(); g.ellipse(5, 6, 20, 5, 0, 0, 7); g.fill();
      g.fillStyle = '#a8703a'; g.fillRect(-3, -8, 6, 12); [['#4aa84a', 0], ['#5ac85a', -14], ['#7ae07a', -26]].forEach(([c, dy]) => { g.fillStyle = c; g.beginPath(); g.moveTo(-18 + dy * -0.25, -6 + dy); g.lineTo(0, -30 + dy); g.lineTo(18 - dy * -0.25, -6 + dy); g.closePath(); g.fill(); g.strokeStyle = 'rgba(30,70,30,0.5)'; g.lineWidth = 1; g.stroke(); });
      g.restore(); });
    S.creases.forEach(c => { g.strokeStyle = `rgba(90,70,40,${0.45 * c.a})`; g.lineWidth = 3; g.beginPath(); if (c.t === 'left' || c.t === 'right') { g.moveTo(this.MX, Y0); g.lineTo(this.MX, Y1); } else { g.moveTo(X0, this.MY); g.lineTo(X1, this.MY); } g.stroke(); });
    // fold tabs: little paper flaps at the middle of each edge
    this.TABS.forEach(tb => { const ready = S.foldCd <= 0 && !S.fold, near = S.b.some(b => Math.hypot(tb.x - b.x, tb.y - b.y) < 56);
      g.save(); g.translate(tb.x, tb.y); g.rotate({ top: 0, bottom: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[tb.k]);
      if (ready && near) MGH.glow(g, 0, 10, 70, 'rgba(255,230,120,0.7)');
      g.fillStyle = ready ? '#ffe08a' : '#d8ceb8'; g.beginPath(); g.moveTo(-48, 0); g.lineTo(-30, 34); g.lineTo(30, 34); g.lineTo(48, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(90,70,40,0.6)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.moveTo(-30, 34); g.lineTo(30, 34); g.lineTo(24, 26); g.lineTo(-24, 26); g.closePath(); g.fill();
      MGH.text(g, '⤵', 0, 26, 22, ready ? '#8a5a10' : '#9a907a', 'center', 'bold'); g.restore(); });
    // the half that is folding over: a flap rotating across the crease
    if (S.fold) { const q = Math.min(1, S.fold.t / 0.55), k = Math.cos(q * Math.PI), tb = S.fold.tab, vert = tb === 'top' || tb === 'bottom';
      g.save(); g.fillStyle = 'rgba(60,40,20,0.25)';
      if (vert) { const h = (this.MY - Y0) * k * (tb === 'top' ? 1 : -1); g.fillRect(X0, this.MY - h, X1 - X0, h); g.fillStyle = MGH.grad(g, this.MY - h, this.MY, k > 0 ? ['#f6efde', '#e8dcc0'] : ['#e0d2b0', '#fff6e0']); g.fillRect(X0, this.MY - h - 4, X1 - X0, h); }
      else { const w = (this.MX - X0) * k * (tb === 'left' ? 1 : -1); g.fillStyle = k > 0 ? '#efe4c8' : '#fff4dc'; g.fillRect(this.MX - w, Y0, w, Y1 - Y0); }
      g.strokeStyle = 'rgba(90,70,40,0.7)'; g.lineWidth = 3; if (vert) { g.beginPath(); g.moveTo(X0, this.MY); g.lineTo(X1, this.MY); g.stroke(); } else { g.beginPath(); g.moveTo(this.MX, Y0); g.lineTo(this.MX, Y1); g.stroke(); }
      g.restore(); }
    // castles, stars and players, sorted by depth
    const ents = [];
    for (let i = 0; i < 4; i++) ents.push({ y: this.CASTLE[i][1] + 40, f: () => this.castle(g, m, S, i, t) });
    S.stars.forEach(s => ents.push({ y: s.y, f: () => { const hide = S.fold && this.half(S.fold.tab, s.x, s.y); if (hide) return; if (s.fresh > 0) g.globalAlpha = 1 - s.fresh; this.pstar(g, s.x, s.y - 10 - Math.sin(s.ph * 3) * 4, 18, s.col, Math.sin(s.ph) * 0.2); g.globalAlpha = 1; } }));
    S.b.forEach((b, i) => ents.push({ y: b.y, f: () => {
      if (S.fold && this.half(S.fold.tab, b.x, b.y) && !this.onCrease(S.fold.tab, b)) return;
      const p = m.players[i]; g.save(); if (b.flip > 0) { const q = b.flip / 0.4; g.translate(b.x, b.y - Math.sin(q * Math.PI) * 26); g.rotate(q * Math.PI * 2); g.translate(-b.x, -b.y); }
      if (b.stun > 0) g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 20);
      MGH.drawBody(g, b, p, '', b.stun > 0 ? 'dizzy' : b.carry >= 3 ? 'proud' : b.dash > 0 ? 'determined' : 'happy'); g.restore();
      for (let k = 0; k < b.carry; k++) this.pstar(g, b.x - 16 + k * 16, b.y - 96 - k * 4, 11, this.PAPER[(i + k) % this.PAPER.length], 0.2);
      if (this.TABS.some(tb => Math.hypot(tb.x - b.x, tb.y - b.y) < 56) && S.foldCd <= 0 && b.foldCd <= 0 && p.human) MGH.text(g, 'Ⓐ FOLD!', b.x, b.y - 120, 16, '#8a5a10', 'center', 'bold');
    } }));
    ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
    // torn-paper confetti from folds
    S.bits.forEach(p => { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - p.t / 1.4); g.fillStyle = p.col; g.beginPath(); g.moveTo(-6, -4); g.lineTo(5, -6); g.lineTo(7, 3); g.lineTo(-3, 6); g.closePath(); g.fill(); g.restore(); });
    if (S.foldCd > 0 && !S.fold) MGH.text(g, `next fold in ${S.foldCd.toFixed(1)}s`, 640, Y1 + 22, 16, 'rgba(255,240,210,0.85)', 'center', 'bold');
  },
});
