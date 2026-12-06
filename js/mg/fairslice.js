'use strict';
// ===================================================================== FAIR SHARES (2 vs 2)
// Each team gets the same lumpy treat on its own cutting board, and one long knife. Each teammate holds ONE end
// of the knife: the first player slides the top end, the second slides the bottom end. Ten seconds to line up the
// cut — then CHOP! The team whose two pieces come closest to an exact 50 : 50 split wins the round. No numbers
// while you aim: you have to judge it by eye. Three rounds: Layer Cake, Swiss Cheese (the holes don't count!), and
// a Party Pizza that's been nibbled. Press A when you're happy; when both teammates are ready the knife locks early.
(() => {
  const AIM = 10, YT = 190, YB = 650, XMIN = 50, XMAX = 590, CX = 320, CY = 420;
  const FOODS = [
    { k: 'cake', name: 'Layer Cake', icon: '🎂' },
    { k: 'cheese', name: 'Swiss Cheese', icon: '🧀' },
    { k: 'pizza', name: 'Party Pizza', icon: '🍕' },
    { k: 'donut', name: 'Giant Donut', icon: '🍩' },
    { k: 'cookie', name: 'Choc-Chip Cookie', icon: '🍪' },
    { k: 'pie', name: 'Cherry Pie', icon: '🥧' },
    { k: 'melon', name: 'Watermelon', icon: '🍉' },
    { k: 'pancake', name: 'Pancake Stack', icon: '🥞' },
    { k: 'toast', name: 'Jam Toast', icon: '🍞' },
  ];
  const ROUNDS = 3;
  // a lumpy blob: smooth random bumps around an ellipse, with a stretch and a tilt so the middle is never obvious
  const blob = (rng, kind) => {
    const n = 72, pts = [], R = kind === 'pizza' ? 170 : 160, ax = 1 + rng() * 0.35, ay = 1.05 + rng() * 0.3, rot = rng() * Math.PI;
    const h = [2, 3, 4, 5].map(k => ({ k, a: (0.05 + rng() * 0.11) / (k * 0.5), p: rng() * 7 }));
    // a big lopsided lobe on one side
    const lobeA = rng() * Math.PI * 2, lobe = 0.18 + rng() * 0.2;
    for (let j = 0; j < n; j++) {
      const a = j / n * Math.PI * 2; let r = 1; h.forEach(q => r += q.a * Math.sin(q.k * a + q.p));
      r += lobe * Math.exp(-Math.pow(Math.atan2(Math.sin(a - lobeA), Math.cos(a - lobeA)) / 0.7, 2));
      let x = Math.cos(a) * R * r * ax, y = Math.sin(a) * R * r * 0.9 * ay; const c = Math.cos(rot), s = Math.sin(rot);
      pts.push([x * c - y * s, x * s + y * c]);
    }
    // keep it inside the board
    const mx = Math.max(...pts.map(p => Math.abs(p[0]))), my = Math.max(...pts.map(p => Math.abs(p[1]))), sc = Math.min(1, 250 / mx, 205 / my);
    // shift the shape off-centre a little so "cut down the middle of the board" doesn't work
    const ox = (rng() - 0.5) * 60, oy = (rng() - 0.5) * 30;
    return pts.map(p => [CX + p[0] * sc + ox, CY + p[1] * sc + oy]);
  };
  const inPoly = (P, x, y) => { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [xa, ya] = P[a], [xb, yb] = P[b]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) c = !c; } return c; };
  const mkRng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const build = (round, seed) => {
    const rng = mkRng(seed), F = FOODS[round], poly = blob(rng, F.k), holes = [], deco = [];
    const bx0 = Math.min(...poly.map(p => p[0])), bx1 = Math.max(...poly.map(p => p[0])), by0 = Math.min(...poly.map(p => p[1])), by1 = Math.max(...poly.map(p => p[1]));
    const inside = (x, y, pad) => inPoly(poly, x, y) && [[pad, 0], [-pad, 0], [0, pad], [0, -pad]].every(([a, b]) => inPoly(poly, x + a, y + b));
    if (F.k === 'cheese') for (let k = 0; k < 60 && holes.length < 9; k++) { const r = 14 + rng() * 26, x = bx0 + rng() * (bx1 - bx0), y = by0 + rng() * (by1 - by0);
      if (inside(x, y, r + 10) && holes.every(h => Math.hypot(h.x - x, h.y - y) > h.r + r + 10)) holes.push({ x, y, r }); }
    if (F.k === 'donut') { const cx = (bx0 + bx1) / 2 + (rng() - 0.5) * 50, cy = (by0 + by1) / 2 + (rng() - 0.5) * 40; holes.push({ x: cx, y: cy, r: 42 + rng() * 14 }); }
    if (F.k === 'cookie' || F.k === 'toast') for (let k = 0; k < 2; k++) { const p = poly[Math.floor(rng() * poly.length)]; holes.push({ x: p[0], y: p[1], r: 24 + rng() * 12, bite: true }); }
    if (F.k === 'pizza') { // nibbles out of the edge (bite marks = holes that cross the rim)
      for (let k = 0; k < 3; k++) { const p = poly[Math.floor(rng() * poly.length)]; holes.push({ x: p[0], y: p[1], r: 26 + rng() * 14, bite: true }); } }
    const nd = { cake: 70, pizza: 16, donut: 90, cookie: 18, melon: 30, pie: 10, pancake: 6, toast: 8 }[F.k] || 0;
    for (let k = 0; k < 400 && deco.length < nd; k++) { const x = bx0 + rng() * (bx1 - bx0), y = by0 + rng() * (by1 - by0); if (inside(x, y, F.k === 'pizza' ? 30 : F.k === 'melon' ? 40 : 12) && !holes.some(h => Math.hypot(h.x - x, h.y - y) < h.r + 14)) deco.push({ x, y, a: rng() * 7, c: Math.floor(rng() * 6) }); }
    // sample the area on a fine grid once
    const pts = []; for (let y = by0; y <= by1; y += 3) for (let x = bx0; x <= bx1; x += 3) if (inPoly(poly, x, y) && !holes.some(h => Math.hypot(h.x - x, h.y - y) < h.r)) pts.push(x, y);
    return { F, poly, holes, deco, pts };
  };
  // the share of the treat on the LEFT side of the line from (tx, YT) to (bx, YB)
  const share = (food, tx, bx) => { const p = food.pts, dx = bx - tx, dy = YB - YT; let l = 0; for (let k = 0; k < p.length; k += 2) if (dx * (p[k + 1] - YT) - dy * (p[k] - tx) > 0) l++; return l / (p.length / 2); };

  MG.def({
    id: 'fairslice', name: 'Fair Shares', type: 'Team', mode: '2v2', controls: 'Left/Right · A ready', dur: 0, thumbT: 4,
    rows: [['lr', 'Slide YOUR end of the knife (first player: top end · second player: bottom end)'], ['a', 'Ready — when both of you are ready the knife locks early']],
    how: 'Two teams, one lumpy treat each — cut it into two EQUAL halves! You and your teammate each hold one end of a long knife: the first player slides the TOP end, the second slides the BOTTOM end, so together you can make a straight or a slanted cut. No numbers while you aim — judge it by eye and talk it over. After 10 seconds (or when you\'re both ready with A) the knife CHOPS. The team closest to 50 : 50 wins the round. Three rounds: Layer Cake, Swiss Cheese (holes don\'t count as cheese!) and a nibbled Party Pizza.',
    wins: 'The team that wins the most rounds.',
    init(m, S) {
      S.round = 0; S.wins = [0, 0]; S.hist = []; S.order = R.shuffle(FOODS.map((f, k) => k)).slice(0, ROUNDS);
      S.team = [0, 1].map(t => [0, 1, 2, 3].filter(i => m.teamOf(i) === t));
      this.newRound(m, S);
    },
    newRound(m, S) {
      const seed = 1 + Math.floor(Math.random() * 2e9);
      S.food = build(S.order[S.round], seed); S.ph = 'intro'; S.pt = 0;
      S.k = [0, 1].map(() => ({ tx: 120 + Math.random() * 60, bx: 460 + Math.random() * 60, ready: [false, false], lock: false, res: null }));
      if (Math.random() < 0.5) S.k.forEach(K => { const a = K.tx; K.tx = K.bx; K.bx = a; });
      S.k[1].tx = S.k[0].tx; S.k[1].bx = S.k[0].bx; // both teams start from the same knife
      S.bot = {};
    },
    update(m, S, dt) {
      S.pt += dt;
      if (S.ph === 'intro') { if (S.pt > 1.8) { S.ph = 'aim'; S.pt = 0; Sfx.whistle && Sfx.whistle(); } return; }
      if (S.ph === 'aim') {
        [0, 1].forEach(t => { const K = S.k[t]; if (K.lock) return;
          S.team[t].forEach((i, e) => { const ax = m.axis(i).x, key = e ? 'bx' : 'tx';
            if (Math.abs(ax) > 0.15 && !K.ready[e]) K[key] = clamp(K[key] + Math.sign(ax) * Math.pow(Math.min(1, Math.abs(ax)), 1.6) * 300 * dt, XMIN, XMAX);
            if (m.pressed(i, 'a')) { K.ready[e] = !K.ready[e]; if (!m.bot(i)) Sfx.tone(K.ready[e] ? 880 : 440, 0.07, 'triangle', 0.05); } });
          if (K.ready[0] && K.ready[1]) { K.lock = true; if (S.team[t].some(i => !m.bot(i))) Sfx.tone(1200, 0.1, 'triangle', 0.05); } });
        if (S.pt >= AIM || (S.k[0].lock && S.k[1].lock)) { S.ph = 'chop'; S.pt = 0; S.k.forEach(K => { K.lock = true; K.res = share(S.food, K.tx, K.bx); }); Sfx.whoosh && Sfx.whoosh(false); }
        else if (S.pt > AIM - 3 && Math.floor(S.pt * 2) !== Math.floor((S.pt - dt) * 2)) Sfx.tone(660, 0.05, 'square', 0.03);
        return; }
      if (S.ph === 'chop') { if (S.pt > 0.55 && !S.chopped) { S.chopped = true; Sfx.punch && Sfx.punch(); MGH.shake && MGH.shake(4); } if (S.pt > 1.1) { S.ph = 'reveal'; S.pt = 0; S.chopped = false;
          const d = S.k.map(K => Math.abs(K.res - 0.5)); const w = Math.abs(d[0] - d[1]) < 0.0005 ? -1 : d[0] < d[1] ? 0 : 1;
          if (w < 0) { S.wins[0]++; S.wins[1]++; } else S.wins[w]++; S.hist.push({ w, d }); S.lastW = w; Sfx.crowd && Sfx.crowd('cheer'); } return; }
      if (S.ph === 'reveal') { if (S.pt > 3.6) { S.round++; if (S.round >= ROUNDS) { S.ph = 'over'; m.finish(this.score(m, S)); } else this.newRound(m, S); } }
    },
    bot(m, S, i, dt) {
      const v = m.vin[i]; v.a = false; v.ax = 0; if (S.ph !== 'aim') return;
      const t = m.teamOf(i), e = S.team[t].indexOf(i), K = S.k[t]; if (e < 0 || K.lock || K.ready[e]) return;
      const B = S.bot[i] = S.bot[i] || { err: (Math.random() - 0.5) * (30 + Math.random() * 60), think: 0, goal: null, wait: 0.6 + Math.random() * 1.2 };
      B.wait -= dt; if (B.wait > 0) return;
      B.think -= dt;
      if (B.think <= 0) { B.think = 0.35; const other = e ? K.tx : K.bx; let best = null, bd = 9;
        for (let x = XMIN; x <= XMAX; x += 12) { const r = e ? share(S.food, other, x) : share(S.food, x, other), d = Math.abs(r - 0.5); if (d < bd) { bd = d; best = x; } }
        B.goal = best + B.err * Math.max(0.45, 1 - S.pt / AIM); }
      const cur = e ? K.bx : K.tx, d = B.goal - cur;
      if (Math.abs(d) > 4) v.ax = clamp(d / 60, -1, 1); else if (S.pt > 5 + Math.random() * 3 && Math.random() < 0.05) v.a = !m.prev[i].a;
    },
    score(m, S) { return [0, 1, 2, 3].map(i => S.wins[m.teamOf(i)] || 0); },
    fmt(s) { return `${s} round${s === 1 ? '' : 's'}`; },
    hud(m, S, i) { return `${MG.TEAMN[m.teamOf(i)]} team · ${S.wins[m.teamOf(i)]} won`; },
    // ---------------------------------------------------------------- drawing
    back() { return GX.bake('fairslice-bg', (g) => {
      g.fillStyle = '#f4ead8'; g.fillRect(0, 40, 1280, 680);
      for (let y = 40; y < 720; y += 40) for (let x = 0; x < 1280; x += 40) { g.fillStyle = ((x + y) / 40) % 2 ? '#efe2cc' : '#f7efe0'; g.fillRect(x, y, 40, 40); }
      g.fillStyle = 'rgba(120,90,60,0.25)'; for (let y = 40; y < 720; y += 40) g.fillRect(0, y, 1280, 2); for (let x = 0; x < 1280; x += 40) g.fillRect(x, 40, 2, 680);
      [0, 1].forEach(t => { const x0 = t * 640;
        g.fillStyle = 'rgba(0,0,0,0.18)'; MGH.rr(g, x0 + 26, 168, 600, 524, 30); g.fill();
        const wg = g.createLinearGradient(0, 160, 0, 690); wg.addColorStop(0, '#d9a066'); wg.addColorStop(1, '#b07a44'); g.fillStyle = wg; MGH.rr(g, x0 + 20, 160, 600, 524, 30); g.fill();
        g.strokeStyle = 'rgba(120,70,30,0.25)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(x0 + 40, 190 + k * 36); g.bezierCurveTo(x0 + 220, 180 + k * 36 + (k % 3) * 8, x0 + 420, 200 + k * 36, x0 + 600, 186 + k * 36); g.stroke(); }
        g.strokeStyle = '#8a5a2e'; g.lineWidth = 4; MGH.rr(g, x0 + 20, 160, 600, 524, 30); g.stroke();
        g.fillStyle = '#8a5a2e'; g.beginPath(); g.arc(x0 + 590, 190, 12, 0, 7); g.fill(); g.fillStyle = '#f4ead8'; g.beginPath(); g.arc(x0 + 590, 190, 7, 0, 7); g.fill(); });
      g.fillStyle = '#6a4a2a'; g.fillRect(636, 150, 8, 570);
    }); },
    path(g, poly) { g.beginPath(); poly.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); },
    food(g, S, F) {
      const poly = F.poly, k = F.F.k;
      g.save(); this.path(g, poly);
      g.save(); g.shadowColor = 'rgba(60,30,10,0.4)'; g.shadowBlur = 16; g.shadowOffsetY = 8;
      if (k === 'cake') { const gr = g.createRadialGradient(CX - 60, CY - 80, 20, CX, CY, 280); gr.addColorStop(0, '#fff0f6'); gr.addColorStop(1, '#f7a8c8'); g.fillStyle = gr; }
      if (k === 'cheese') { const gr = g.createRadialGradient(CX - 60, CY - 80, 20, CX, CY, 280); gr.addColorStop(0, '#fff3a8'); gr.addColorStop(1, '#f5c430'); g.fillStyle = gr; }
      if (k === 'pizza') g.fillStyle = '#d99a4e';
      const rg = (a, b) => { const gr = g.createRadialGradient(CX - 60, CY - 80, 20, CX, CY, 280); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
      if (k === 'donut') g.fillStyle = rg('#f0b070', '#b8702e');
      if (k === 'cookie') g.fillStyle = rg('#f2c888', '#c8883e');
      if (k === 'pie') g.fillStyle = '#e0a860';
      if (k === 'melon') g.fillStyle = '#2f8a3a';
      if (k === 'pancake') g.fillStyle = rg('#f7cf7a', '#c98a32');
      if (k === 'toast') g.fillStyle = '#a8642a';
      g.fill(); g.restore();
      g.clip();
      if (k === 'cake') { g.strokeStyle = '#ffffff'; g.lineWidth = 16; g.globalAlpha = 0.7; this.path(g, poly); g.stroke(); g.globalAlpha = 1; g.strokeStyle = '#e8709c'; g.lineWidth = 3; g.setLineDash([10, 8]); this.path(g, poly); g.stroke(); g.setLineDash([]);
        F.deco.forEach(d => { if (d.c === 0) { g.fillStyle = '#d0102c'; g.beginPath(); g.arc(d.x, d.y, 9, 0, 7); g.fill(); g.fillStyle = '#ff9aa8'; g.beginPath(); g.arc(d.x - 3, d.y - 3, 3, 0, 7); g.fill(); g.strokeStyle = '#3a6a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(d.x, d.y - 8); g.quadraticCurveTo(d.x + 6, d.y - 18, d.x + 10, d.y - 20); g.stroke(); }
          else { g.save(); g.translate(d.x, d.y); g.rotate(d.a); g.fillStyle = ['', '#5ac8ff', '#ffd34d', '#7cd65a', '#b07aff', '#ff8a3d'][d.c]; MGH.rr(g, -6, -2, 12, 4, 2); g.fill(); g.restore(); } }); }
      if (k === 'cheese') { g.strokeStyle = '#e0a810'; g.lineWidth = 10; g.globalAlpha = 0.6; this.path(g, poly); g.stroke(); g.globalAlpha = 1;
        F.holes.forEach(h => { const hg = g.createRadialGradient(h.x + h.r * 0.3, h.y + h.r * 0.3, 2, h.x, h.y, h.r); hg.addColorStop(0, '#b07a44'); hg.addColorStop(0.8, '#c48a50'); hg.addColorStop(1, '#a86a20'); g.fillStyle = hg; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.fill(); g.strokeStyle = 'rgba(160,100,10,0.7)'; g.lineWidth = 3; g.beginPath(); g.arc(h.x, h.y, h.r, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }); }
      if (k === 'pizza') { g.save(); g.strokeStyle = '#b8742e'; g.lineWidth = 34; this.path(g, poly); g.stroke(); g.restore();
        g.save(); g.beginPath(); poly.forEach((p, n) => { const x = CX + (p[0] - CX) * 0.86, y = CY + (p[1] - CY) * 0.86; n ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fillStyle = '#d8402a'; g.fill(); g.fillStyle = '#ffe08a'; g.globalAlpha = 0.6;
        for (let q = 0; q < 26; q++) { const p = poly[(q * 7) % poly.length]; g.beginPath(); g.arc(CX + (p[0] - CX) * (0.2 + (q % 5) * 0.13), CY + (p[1] - CY) * (0.2 + (q % 5) * 0.13), 17, 0, 7); g.fill(); } g.restore();
        F.deco.forEach(d => { if (F.holes.some(h => Math.hypot(h.x - d.x, h.y - d.y) < h.r + 12)) return; g.fillStyle = '#a82020'; g.beginPath(); g.arc(d.x, d.y, 16, 0, 7); g.fill(); g.fillStyle = '#c83a2a'; g.beginPath(); g.arc(d.x - 3, d.y - 3, 11, 0, 7); g.fill(); g.fillStyle = '#7a1010'; [[4, 3], [-5, 5], [2, -6]].forEach(([a, b]) => { g.beginPath(); g.arc(d.x + a, d.y + b, 2, 0, 7); g.fill(); }); }); }
      const inner = (sc) => { g.beginPath(); poly.forEach((p, n) => { const x = CX + (p[0] - CX) * sc, y = CY + (p[1] - CY) * sc; n ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); };
      if (k === 'donut') { inner(0.9); g.fillStyle = '#ff8ac0'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 6; inner(0.8); g.stroke();
        F.deco.forEach(d => { g.save(); g.translate(d.x, d.y); g.rotate(d.a); g.fillStyle = ['#fff', '#5ac8ff', '#ffd34d', '#7cd65a', '#b07aff', '#ff5a5a'][d.c]; MGH.rr(g, -6, -2, 12, 4, 2); g.fill(); g.restore(); });
        F.holes.forEach(h => { g.fillStyle = '#b8702e'; g.beginPath(); g.arc(h.x, h.y, h.r + 12, 0, 7); g.fill(); g.fillStyle = '#c99358'; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.fill(); g.strokeStyle = 'rgba(80,40,10,0.35)'; g.lineWidth = 4; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.stroke(); }); }
      if (k === 'cookie') { g.strokeStyle = 'rgba(150,90,30,0.5)'; g.lineWidth = 12; this.path(g, poly); g.stroke();
        for (let q = 0; q < 30; q++) { const p = poly[(q * 11) % poly.length], f = 0.15 + (q % 6) * 0.13; g.fillStyle = 'rgba(160,100,40,0.25)'; g.beginPath(); g.arc(CX + (p[0] - CX) * f, CY + (p[1] - CY) * f, 6, 0, 7); g.fill(); }
        F.deco.forEach(d => { g.fillStyle = '#4a2410'; g.beginPath(); g.ellipse(d.x, d.y, 11, 9, d.a, 0, 7); g.fill(); g.fillStyle = '#7a4420'; g.beginPath(); g.arc(d.x - 3, d.y - 3, 4, 0, 7); g.fill(); }); }
      if (k === 'pie') { g.strokeStyle = '#c0803a'; g.lineWidth = 30; this.path(g, poly); g.stroke(); g.strokeStyle = '#f0c080'; g.lineWidth = 6; g.setLineDash([14, 10]); inner(0.97); g.stroke(); g.setLineDash([]);
        inner(0.86); g.fillStyle = '#a8102a'; g.fill(); g.save(); inner(0.86); g.clip(); g.fillStyle = 'rgba(255,90,110,0.5)'; F.deco.forEach(d => { g.beginPath(); g.arc(d.x, d.y, 10, 0, 7); g.fill(); });
          g.fillStyle = '#e8b070'; g.strokeStyle = '#b8742e'; g.lineWidth = 2; for (let q = -6; q <= 6; q++) { g.save(); g.translate(CX + q * 46, CY); g.rotate(0.5); g.fillRect(-9, -400, 18, 800); g.strokeRect(-9, -400, 18, 800); g.restore(); g.save(); g.translate(CX + q * 46, CY); g.rotate(-0.5); g.fillRect(-9, -400, 18, 800); g.strokeRect(-9, -400, 18, 800); g.restore(); } g.restore(); }
      if (k === 'melon') { inner(0.93); g.fillStyle = '#e8f8d0'; g.fill(); inner(0.88); const gr = g.createRadialGradient(CX, CY, 20, CX, CY, 260); gr.addColorStop(0, '#ff4a5a'); gr.addColorStop(1, '#e02a3a'); g.fillStyle = gr; g.fill();
        g.strokeStyle = '#1f6a2a'; g.lineWidth = 5; for (let q = 0; q < 10; q++) { g.beginPath(); poly.forEach((p, n) => { const x = CX + (p[0] - CX) * 0.97, y = CY + (p[1] - CY) * 0.97; if (n % 10 === q) g.moveTo(x, y); }); }
        F.deco.forEach(d => { g.save(); g.translate(d.x, d.y); g.rotate(d.a); g.fillStyle = '#1a1010'; g.beginPath(); g.ellipse(0, 0, 4, 7, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(-1, -3, 1.5, 0, 7); g.fill(); g.restore(); }); }
      if (k === 'pancake') { for (let q = 0; q < 3; q++) { g.strokeStyle = 'rgba(140,80,20,0.35)'; g.lineWidth = 3; inner(0.92 - q * 0.08); g.stroke(); }
        g.fillStyle = 'rgba(150,70,10,0.55)'; inner(0.62); g.fill(); g.fillStyle = 'rgba(190,100,20,0.35)'; F.deco.forEach((d, q) => { g.beginPath(); g.ellipse(d.x, d.y, 30 + q * 3, 14, d.a, 0, 7); g.fill(); });
        g.fillStyle = '#fff6b0'; g.save(); g.translate(CX + 10, CY - 10); g.rotate(0.3); MGH.rr(g, -26, -20, 52, 40, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; MGH.rr(g, -22, -18, 20, 10, 4); g.fill(); g.restore(); }
      if (k === 'toast') { g.strokeStyle = '#6a3a14'; g.lineWidth = 26; this.path(g, poly); g.stroke(); inner(0.9); g.fillStyle = '#f0d098'; g.fill();
        for (let q = 0; q < 60; q++) { const p = poly[(q * 13) % poly.length], f = 0.1 + (q % 8) * 0.1; g.fillStyle = 'rgba(200,150,80,0.4)'; g.beginPath(); g.arc(CX + (p[0] - CX) * f, CY + (p[1] - CY) * f, 3, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(190,20,60,0.85)'; inner(0.62); g.fill(); F.deco.forEach(d => { g.fillStyle = 'rgba(255,120,150,0.5)'; g.beginPath(); g.ellipse(d.x, d.y, 10, 6, d.a, 0, 7); g.fill(); }); }
      // bites: the board shows through
      F.holes.filter(h => h.bite).forEach(h => { g.fillStyle = '#c99358'; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.fill(); });
      g.restore();
    },
    // draw one team's treat, split into two pieces that slide apart by `sep` px
    split(g, S, K, sep) {
      const nx = YB - YT, ny = -(K.bx - K.tx), nl = Math.hypot(nx, ny), ux = nx / nl, uy = ny / nl; // normal pointing to the "left" side of the line
      [1, -1].forEach(sd => { g.save(); g.translate(ux * sep * sd, uy * sep * sd);
        g.beginPath(); const far = 2000, dx = K.bx - K.tx, dy = YB - YT, dl = Math.hypot(dx, dy), ex = dx / dl, ey = dy / dl;
        const ax = K.tx - ex * far, ay = YT - ey * far, bx = K.bx + ex * far, by = YB + ey * far;
        g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx + ux * far * sd, by + uy * far * sd); g.lineTo(ax + ux * far * sd, ay + uy * far * sd); g.closePath(); g.clip();
        this.food(g, S, S.food); g.restore(); });
    },
    draw(m, S, g) {
      GX.blit(g, this.back());
      const t = S.pt || 0;
      [0, 1].forEach(tm => {
        const K = S.k[tm], x0 = tm * 640, tc = MG.TEAMC[tm];
        g.save(); g.translate(x0, 0);
        const sep = S.ph === 'reveal' ? Math.min(1, t / 0.4) * 26 : S.ph === 'chop' && t > 0.55 ? (t - 0.55) / 0.55 * 26 : 0;
        if (sep > 0) this.split(g, S, K, sep); else this.food(g, S, S.food);
        // the knife: a long blade between the two ends, held by the two teammates
        const kt = S.ph === 'chop' ? Math.min(1, t / 0.55) : S.ph === 'reveal' ? 1 : 0;
        const lift = (1 - kt) * 1;
        if (S.ph !== 'reveal') {
          g.save(); g.globalAlpha = S.ph === 'aim' || S.ph === 'chop' ? 1 : 0.5;
          g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 12; g.beginPath(); g.moveTo(K.tx + 8 * lift, YT + 10 * lift); g.lineTo(K.bx + 8 * lift, YB + 10 * lift); g.stroke();
          g.strokeStyle = '#d8e0ea'; g.lineWidth = 8; g.beginPath(); g.moveTo(K.tx, YT); g.lineTo(K.bx, YB); g.stroke();
          g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(K.tx - 2, YT); g.lineTo(K.bx - 2, YB); g.stroke();
          if (S.ph === 'aim') { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.setLineDash([6, 10]); g.lineWidth = 2; g.beginPath(); g.moveTo(K.tx + (K.tx - K.bx) * 0.2, YT - (YB - YT) * 0.2); g.lineTo(K.bx - (K.tx - K.bx) * 0.2, YB + (YB - YT) * 0.2); g.stroke(); g.setLineDash([]); }
          g.restore();
          // handles + the heroes holding them
          [[K.tx, YT, 0], [K.bx, YB, 1]].forEach(([x, y, e]) => { const i = S.team[tm][e]; if (i === undefined) return; const p = m.players[i], up = e === 0 ? -1 : 1;
            g.fillStyle = '#5a3418'; MGH.rr(g, x - 9, y + (up < 0 ? -40 : 4), 18, 36, 6); g.fill(); g.fillStyle = '#c8a050'; g.fillRect(x - 9, y + (up < 0 ? -8 : 2), 18, 6);
            const hx = x + (x > 320 ? -42 : 42), hy = y + up * 22; Char.draw(g, hx, hy, 25, p.el.id, p.color, { mood: K.ready[e] ? 'happy' : 'determined', headOnly: true, seed: i });
            const tx = hx + (x > 320 ? -30 : 30), al = x > 320 ? 'right' : 'left'; g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 14px sans-serif'; const w = g.measureText(p.name).width + 12; MGH.rr(g, al === 'left' ? tx - 4 : tx - w + 4, hy - 11, w, 22, 8); g.fill();
            MGH.text(g, p.name, tx + (al === 'left' ? 2 : -2), hy + 5, 14, Char.shade(p.color, -0.35), al, 'bold');
            if (K.ready[e]) MGH.text(g, '✔ READY', tx + (al === 'left' ? 2 : -2), hy + (up < 0 ? 26 : -16), 13, '#2a8a2a', al, 'bold'); });
        }
        // result card
        if (S.ph === 'reveal') { const l = Math.round(K.res * 1000) / 10, r = Math.round((100 - l) * 10) / 10, d = Math.abs(K.res - 0.5) * 100, win = S.lastW === tm || S.lastW === -1;
          const k = Math.min(1, t / 0.3); g.save(); g.globalAlpha = k;
          g.fillStyle = 'rgba(20,12,30,0.82)'; MGH.rr(g, 160, 560, 320, 112, 20); g.fill(); g.strokeStyle = win ? '#ffd34d' : 'rgba(255,255,255,0.3)'; g.lineWidth = 4; g.stroke();
          MGH.text(g, `${l} : ${r}`, 320, 606, 38, '#fff', 'center', 'bold');
          MGH.text(g, d < 0.5 ? 'PERFECT SPLIT!' : d < 2 ? 'Super fair!' : d < 5 ? 'Pretty close' : d < 10 ? 'A bit lopsided' : 'Totally unfair!', 320, 634, 18, d < 2 ? '#7cf06a' : d < 5 ? '#ffe680' : '#ff9a8a', 'center', 'bold');
          if (win && t > 0.5) MGH.text(g, S.lastW === -1 ? '🤝 DRAW' : '🏆 ROUND WIN', 320, 660, 18, '#ffd34d', 'center', 'bold');
          g.restore(); }
        g.restore();
      });
      // HUD
      g.fillStyle = 'rgba(30,20,40,0.88)'; g.fillRect(0, 40, 1280, 70);
      [0, 1].forEach(tm => { const x = tm ? 1260 : 20; MGH.text(g, `${MG.TEAMN[tm].toUpperCase()} TEAM`, x, 72, 22, MG.TEAMC[tm], tm ? 'right' : 'left', 'bold');
        MGH.text(g, S.team[tm].map(i => m.players[i].name).join(' & '), x, 96, 15, '#ddd', tm ? 'right' : 'left');
        for (let q = 0; q < ROUNDS; q++) { const h = S.hist[q], won = h && (h.w === tm || h.w === -1); g.fillStyle = won ? '#ffd34d' : h ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(tm ? x - 260 + q * 30 : x + 220 + q * 30, 78, 10, 0, 7); g.fill(); } });
      const F = S.food.F; MGH.text(g, `${F.icon} ROUND ${S.round + 1} / ${ROUNDS} · ${F.name.toUpperCase()}`, 640, 72, 20, '#fff', 'center', 'bold');
      if (S.ph === 'aim') { const left = Math.max(0, AIM - t); g.fillStyle = 'rgba(255,255,255,0.2)'; MGH.rr(g, 490, 86, 300, 14, 7); g.fill(); g.fillStyle = left < 3 ? '#ff6a5a' : '#7cf06a'; MGH.rr(g, 490, 86, 300 * left / AIM, 14, 7); g.fill(); MGH.text(g, `${Math.ceil(left)}`, 640, 140, 40, left < 3 ? '#ff4a3a' : '#5a3418', 'center', 'bold'); }
      if (S.ph === 'intro') { g.fillStyle = 'rgba(20,12,30,0.6)'; g.fillRect(0, 110, 1280, 610); MGH.text(g, `${F.icon}  ${F.name}`, 640, 380, 60, '#fff', 'center', 'bold');
        MGH.text(g, F.k === 'cheese' ? 'The holes are empty — only real cheese counts!' : F.k === 'pizza' ? 'Somebody took bites out of it…' : 'Cut it into two equal halves!', 640, 430, 24, '#ffe680', 'center', 'bold'); }
      if (S.ph === 'chop' && t > 0.5 && t < 0.8) MGH.text(g, 'CHOP!', 640, 400, 80, '#fff', 'center', 'bold');
    },
  });
})();
