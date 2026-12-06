'use strict';
// NES-style 4-player adaptations, batch 9:
//  • JUNGLE COMMANDOS — side-scrolling run-and-gun through a jungle base, ending at a fortress gate.
//  • ISLAND DASH — four lanes of island running: your energy drains, so grab fruit, jump rocks, fires and pits.
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ORD = ['1st', '2nd', '3rd', '4th'];

  // ====================================================================== JUNGLE COMMANDOS — a 5-level marathon
  // Level 1 is the original jungle base; levels 2-5 are generated from fixed seeds (the same every game) with their own
  // theme, enemies and boss. The geometry below is "the current level" and is swapped by jSetLevel().
  let JW = 5240, CAMMAX = JW - 1280, BOSSX = 5060;
  let JGROUND = [], JPLAT = [], JTUR = [], JLV = null, JTH = null, JCUR = -1;
  const JL1 = { ground: [[0, 900, 600], [1010, 1800, 600], [1800, 2300, 545], [2300, 2900, 600], [3020, 3700, 600], [3700, 4100, 555], [4100, JW, 600]],
    plat: [[430, 640, 545], [1290, 1500, 465], [2040, 2250, 420], [2480, 2690, 545], [3280, 3490, 465], [3820, 4000, 430], [4380, 4590, 545]],
    tur: [[1220, 600, 1], [2150, 420, 0], [2620, 600, 1], [3420, 600, 0], [3900, 555, 1], [4300, 600, 0], [4760, 600, 1]], fixed: [], vents: [] };
  // a level from a seed: ground runs with jumpable pits (≤125) and steps (≤55 up), floating slabs, wall turrets,
  // 4 armoured bunkers that hold the screen, plus fixed enemies (mortars / spore pods) and fire vents
  const jGen = (seed, o) => { const r = rng(seed), G = [[0, 860, 600]], P = [], T = [], F = [], V = []; let x = 860, y = 600;
    while (x < JW - 1500) { const gap = r() < 0.5 ? 95 + Math.floor(r() * 30) : 0, len = 380 + Math.floor(r() * 380), ny = r() < 0.4 ? (y === 600 ? 548 : 600) : y;
      x += gap; G.push([x, x + len, ny]);
      if (r() < 0.65 && len > 300) { const a = x + 50 + Math.floor(r() * (len - 290)); P.push([a, a + 210, ny - 75 - Math.floor(r() * 40)]); }
      y = ny; x += len; }
    G.push([x + (r() < 0.5 ? 110 : 0), JW, 600]);
    const segAt = px => G.find(([a, b]) => px > a + 70 && px < b - 70);
    [1250, 2550, 3800, 4600].forEach(lx => { for (let d = 0; d < 600; d += 20) { const s = segAt(lx + d); if (s) { T.push([lx + d, s[2], 1]); break; } } });
    for (let k = 0; k < 6; k++) { const px = 1500 + k * 560 + Math.floor(r() * 200); if (T.some(t => Math.abs(t[0] - px) < 260)) continue; const pl = P.find(([a, b]) => px > a + 30 && px < b - 30); if (pl && r() < 0.5) { T.push([px, pl[2], 0]); continue; } const s = segAt(px); if (s) T.push([px, s[2], 0]); }
    for (let k = 0; k < (o.fixed || 0); k++) { const px = 1100 + k * Math.floor(3400 / (o.fixed || 1)) + Math.floor(r() * 200), s = segAt(px); if (s && !T.some(t => Math.abs(t[0] - px) < 200)) F.push([o.fixedKind, px, s[2]]); }
    for (let k = 0; k < (o.vents || 0); k++) { const px = 1000 + k * Math.floor(3500 / o.vents) + Math.floor(r() * 150), s = segAt(px); if (s && !T.some(t => Math.abs(t[0] - px) < 120)) V.push([px, s[2]]); }
    return { ground: G, plat: P, tur: T, fixed: F, vents: V }; };
  const JLEVELS = [
    { id: 'jungle', name: 'Jungle Base', boss: 'FORTRESS CORE', hp: 420, geo: JL1, ground: ['bot'], air: ['drone'], fire: 'spread' },
    { id: 'canyon', name: 'Waterfall Canyon', boss: 'STONE TOTEM', hp: 420, seed: 7, o: { fixed: 3, fixedKind: 'mortar' }, ground: ['bot', 'leaper', 'leaper', 'boulder'], air: ['drone'], fire: 'boulders' },
    { id: 'snow', name: 'Frostbite Outpost', boss: 'FROST REACTOR', hp: 430, seed: 19, o: { fixed: 5, fixedKind: 'mortar' }, ground: ['bot', 'bot', 'boulder', 'leaper'], air: ['drone'], fire: 'arcs' },
    { id: 'lava', name: 'Magma Foundry', boss: 'FURNACE HEART', hp: 440, seed: 31, o: { vents: 6 }, ground: ['slug', 'slug', 'bot'], air: ['drone', 'saucer'], fire: 'ring' },
    { id: 'hive', name: 'Alien Hive', boss: 'HIVE HEART', hp: 450, seed: 53, o: { fixed: 5, fixedKind: 'pod' }, ground: ['leaper', 'slug', 'leaper'], air: ['saucer'], fire: 'spores' },
  ];
  const JTHEMES = {
    jungle: { gate: ['#6a6a78', '#8a8a96', '#5a5a66'], core: ['#ffd0c0', '#ff4a3a', '#8a1010'], glow: 'rgba(255,60,60,0.65)' },
    canyon: { sky: ['#f08a5a', '#f8b878', '#fde0b0', '#fff2d8'], far: ['#d8907a', '#b8705a'], top: ['#f0c080', '#d8985a', '#b8783a'], soil: ['#c8703e', '#9a4a26', '#6a2e14'], pit: 'river', slab: ['#d8a878', '#a87448'], slabTop: '#f0d090', gate: ['#9a6040', '#b87a50', '#7a4628'], core: ['#fff0b0', '#ffaa30', '#8a4a08'], glow: 'rgba(255,170,40,0.6)' },
    snow: { sky: ['#8ac0ec', '#bcdcf6', '#e8f4fc', '#ffffff'], far: ['#f0f6fc', '#c8d8ea'], top: ['#ffffff', '#eef6fc', '#cfe2f2'], soil: ['#90a4bc', '#6a7e98', '#4a5a74'], pit: 'ice', slab: ['#d8eefc', '#9ac4e4'], slabTop: '#ffffff', gate: ['#7a8a9c', '#9aaabc', '#5a6a7c'], core: ['#f0ffff', '#4ad8ff', '#0a4a8a'], glow: 'rgba(80,220,255,0.6)' },
    lava: { sky: ['#140808', '#3a120c', '#7a2410', '#c84a18'], far: ['#2a1612', '#3e1c14'], top: ['#8a8a94', '#62626c', '#40404a'], soil: ['#3a2a28', '#2a1a18', '#140a08'], pit: 'lava', slab: ['#74747e', '#44444e'], slabTop: '#e8b020', gate: ['#3a3a44', '#55555f', '#26262e'], core: ['#fff4c0', '#ff7a10', '#8a1a00'], glow: 'rgba(255,120,20,0.7)' },
    hive: { sky: ['#120828', '#2e1458', '#5a2a7a', '#1e6a7a'], far: ['#3a1a5a', '#28104a'], top: ['#a868d8', '#8048b0', '#5a2a80'], soil: ['#4a2a6a', '#34184e', '#1a0a32'], pit: 'acid', slab: ['#8a5aaa', '#4e2a6e'], slabTop: '#5af0c8', gate: ['#4e2a70', '#6e4090', '#2e1a4a'], core: ['#e8fff0', '#5af0a0', '#0a6a4a'], glow: 'rgba(90,240,160,0.65)' },
  };
  const jGeo = k => { const L = JLEVELS[k]; if (!L.g) L.g = L.geo || jGen(L.seed, L.o); return L.g; };
  const jSetLevel = k => { if (JCUR === k) return; JCUR = k; const G = jGeo(k); JGROUND = G.ground; JPLAT = G.plat; JTUR = G.tur; JLV = JLEVELS[k]; JTH = JTHEMES[JLV.id]; };
  jSetLevel(0);
  const jGroundAt = x => { const s = JGROUND.find(([a, b]) => x >= a && x < b); return s ? s[2] : null; };
  const jGroundUnder = (x, y) => { let best = null; JGROUND.forEach(([a, b, gy]) => { if (x >= a && x < b && gy >= y - 1 && (best === null || gy < best)) best = gy; }); return best; };
  // ---------------------------------------------------------------- jungle art (cached parallax layers + live details)
  const JH = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const JART = {};
  const jLayer = (key, w, h, paint) => { if (JART[key]) return JART[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); JART[key] = c; return c; };
  const lgr = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, k) => q.addColorStop(k / (st.length - 1), c)); return q; };
  // a palm: curved trunk with rings, fronds as drooping leaves (sw = sway)
  const jPalm = (g, x, y, hgt, lean, sc, cols, sw = 0, detail = true) => {
    const tx = x + lean * hgt, ty = y - hgt;
    g.strokeStyle = cols.trunk; g.lineWidth = 14 * sc; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * hgt * 0.2, y - hgt * 0.55, tx, ty); g.stroke();
    if (detail) { g.strokeStyle = cols.ring; g.lineWidth = 2 * sc; for (let k = 1; k < 10; k++) { const q = k / 10, px = (1 - q) * (1 - q) * x + 2 * (1 - q) * q * (x + lean * hgt * 0.2) + q * q * tx, py = (1 - q) * (1 - q) * y + 2 * (1 - q) * q * (y - hgt * 0.55) + q * q * ty; g.beginPath(); g.moveTo(px - 7 * sc, py); g.lineTo(px + 7 * sc, py + 2 * sc); g.stroke(); } }
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.55 + Math.sin(sw + k) * 0.06, L = (70 + (k % 2) * 16) * sc, dir = Math.cos(a) >= 0 ? 1 : -1;
      const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.55 + L * 0.45, cx = tx + Math.cos(a) * L * 0.55, cy = ty + Math.sin(a) * L * 0.6 - 10 * sc;
      g.fillStyle = k % 2 ? cols.leaf : cols.leaf2; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(cx, cy - 12 * sc, ex, ey); g.quadraticCurveTo(cx + dir * 4 * sc, cy + 10 * sc, tx, ty + 4 * sc); g.fill();
      if (detail) { g.strokeStyle = cols.vein; g.lineWidth = 1.2 * sc; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(cx, cy - 2 * sc, ex, ey); g.stroke(); } }
    if (detail) { g.fillStyle = '#6a4a2a'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(tx - 6 * sc + k * 6 * sc, ty + 6 * sc, 5 * sc, 0, 7); g.fill(); } }
  };
  const jSky = () => jLayer('sky', 1280, 680, (g, w, h) => {
    g.fillStyle = lgr(g, 0, 0, 0, h, ['#3a8ad8', '#7cc4ec', '#cdeedd', '#f4f0c8']); g.fillRect(0, 0, w, h);
    const sg = g.createRadialGradient(980, 120, 10, 980, 120, 420); sg.addColorStop(0, 'rgba(255,250,210,0.95)'); sg.addColorStop(0.15, 'rgba(255,240,180,0.55)'); sg.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = sg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(980, 120, 34, 0, 7); g.fill(); });
  const jMountains = () => jLayer('mtn', 2560, 680, (g, w, h) => {
    const ridge = (base, amp, f1, f2, col, seed) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, base - amp * (0.6 * Math.sin((x / w) * Math.PI * 2 * f1 + seed) + 0.4 * Math.sin((x / w) * Math.PI * 2 * f2 + seed * 2))); g.lineTo(w, h); g.fill(); };
    ridge(330, 90, 3, 7, '#8fb8c8', 1); ridge(380, 70, 4, 11, '#6f9cae', 2);
    g.fillStyle = lgr(g, 0, 300, 0, 520, ['rgba(220,240,240,0)', 'rgba(220,240,240,0.55)']); g.fillRect(0, 300, w, 380);
    // misty waterfall on the far cliff
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(820, 330, 10, 140); g.fillRect(1940, 350, 8, 120); });
  const jCanopy = () => jLayer('canopy', 2400, 680, (g, w, h) => {
    g.fillStyle = '#3f7a52'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 10) g.lineTo(x, 450 - 30 * Math.sin(x / 90) - 18 * Math.sin(x / 33) - 40 * JH(Math.floor(x / 120))); g.lineTo(w, h); g.fill();
    for (let k = 0; k < 16; k++) { const x = k * 150 + JH(k) * 80; jPalm(g, x, 560, 210 + JH(k + 3) * 70, (JH(k + 7) - 0.5) * 0.25, 0.85, { trunk: '#466a46', ring: '#3a5a3a', leaf: '#4f8a58', leaf2: '#447e4e', vein: '#3a6a44' }, k, false); }
    g.fillStyle = '#356a44'; for (let k = 0; k < 60; k++) { const x = k * 40 + JH(k) * 30; g.beginPath(); g.ellipse(x, 560 - JH(k + 1) * 30, 40, 26, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(200,235,220,0.25)'; g.fillRect(0, 380, w, 300); });
  const jTile = (g, img, off, y = 40) => { const w = img.width, o = ((off % w) + w) % w; g.drawImage(img, -o, y); if (w - o < 1280) g.drawImage(img, w - o, y); };
  const jBackground = (g, cam, t) => {
    if (JLV.id !== 'jungle') return jThemeBg(g, cam, t);
    g.drawImage(jSky(), 0, 40);
    // light shafts
    g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const a = 0.05 + 0.03 * Math.sin(t * 0.5 + k); g.fillStyle = `rgba(255,250,200,${a})`; g.beginPath(); g.moveTo(980, 160); g.lineTo(700 - k * 160, 720); g.lineTo(780 - k * 160, 720); g.fill(); } g.restore();
    // drifting clouds
    for (let k = 0; k < 6; k++) { const x = ((k * 260 - cam * 0.05 - t * 10) % 1560 + 1560) % 1560 - 140, y = 90 + (k % 3) * 46; g.fillStyle = 'rgba(255,255,255,0.85)'; for (let q = 0; q < 4; q++) { g.beginPath(); g.ellipse(x + q * 26, y - (q % 2) * 12, 34, 18, 0, 0, 7); g.fill(); } }
    // birds
    g.strokeStyle = 'rgba(40,50,60,0.6)'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { const x = ((t * 40 + k * 300 - cam * 0.1) % 1500 + 1500) % 1500 - 100, y = 150 + Math.sin(t + k) * 20 + k * 18, f = Math.sin(t * 9 + k) * 5; g.beginPath(); g.moveTo(x - 8, y - f); g.quadraticCurveTo(x - 4, y - 4, x, y); g.quadraticCurveTo(x + 4, y - 4, x + 8, y - f); g.stroke(); }
    jTile(g, jMountains(), cam * 0.12); jTile(g, jCanopy(), cam * 0.35);
    // near palms (live, swaying)
    for (let k = -1; k < 8; k++) { const id = Math.floor(cam * 0.6 / 260) + k, x = id * 260 + JH(id) * 120 - cam * 0.6;
      if (x < -200 || x > 1480) continue; jPalm(g, x, 610, 260 + JH(id + 2) * 80, (JH(id + 5) - 0.5) * 0.35, 1, { trunk: '#7a5a3a', ring: '#5a3e24', leaf: '#3c9a48', leaf2: '#2f8a3c', vein: '#2a6a30' }, t * 1.3 + id, true); }
    // hanging vines from the canopy
    g.strokeStyle = '#2f7a3a'; g.lineWidth = 3; for (let k = -1; k < 9; k++) { const id = Math.floor(cam * 0.8 / 170) + k, x = id * 170 + JH(id + 9) * 90 - cam * 0.8, L = 80 + JH(id + 4) * 140; if (x < -40 || x > 1320) continue;
      const sw = Math.sin(t * 1.4 + id) * 10; g.beginPath(); g.moveTo(x, 40); g.quadraticCurveTo(x + sw, 40 + L * 0.6, x + sw * 1.4, 40 + L); g.stroke(); g.fillStyle = '#3c9a48'; for (let q = 1; q < 5; q++) { const yy = 40 + L * q / 5, xx = x + sw * 1.4 * q / 5; g.beginPath(); g.ellipse(xx + (q % 2 ? 6 : -6), yy, 7, 3.5, q % 2 ? 0.5 : -0.5, 0, 7); g.fill(); } }
    // pollen motes
    for (let k = 0; k < 14; k++) { const x = ((JH(k) * 1400 - cam * 0.9 + Math.sin(t * 0.7 + k) * 20) % 1400 + 1400) % 1400 - 60, y = 200 + JH(k + 20) * 380 + Math.sin(t + k * 2) * 15; g.fillStyle = `rgba(255,255,200,${0.4 + 0.4 * Math.sin(t * 3 + k)})`; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
  };
  // ---------------------------------------------------------------- themed scenery for levels 2-5 (cached layers + live details)
  const jThemeSky = id => jLayer('sky_' + id, 1280, 680, (g, w, h) => { const T = JTHEMES[id];
    g.fillStyle = lgr(g, 0, 0, 0, h, T.sky); g.fillRect(0, 0, w, h);
    if (id === 'canyon') { const sg = g.createRadialGradient(300, 300, 10, 300, 300, 520); sg.addColorStop(0, 'rgba(255,240,200,0.95)'); sg.addColorStop(0.12, 'rgba(255,210,150,0.6)'); sg.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = sg; g.fillRect(0, 0, w, h); g.fillStyle = '#fff4d8'; g.beginPath(); g.arc(300, 300, 46, 0, 7); g.fill(); }
    if (id === 'snow') { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(1050, 110, 30, 0, 7); g.fill(); const sg = g.createRadialGradient(1050, 110, 20, 1050, 110, 200); sg.addColorStop(0, 'rgba(255,255,255,0.5)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(0, 0, w, h); }
    if (id === 'lava') { for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(40,20,20,${0.35 + JH(k) * 0.3})`; g.beginPath(); g.ellipse(JH(k + 3) * w, 60 + JH(k + 5) * 200, 220 + JH(k) * 160, 40 + JH(k + 1) * 30, 0, 0, 7); g.fill(); } }
    if (id === 'hive') { for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(255,255,255,${0.3 + JH(k) * 0.7})`; g.fillRect(JH(k + 1) * w, JH(k + 2) * h * 0.7, 1.6, 1.6); }
      const ng = g.createRadialGradient(400, 200, 10, 400, 200, 420); ng.addColorStop(0, 'rgba(200,90,220,0.45)'); ng.addColorStop(1, 'rgba(200,90,220,0)'); g.fillStyle = ng; g.fillRect(0, 0, w, h);
      g.fillStyle = '#c8b0f0'; g.beginPath(); g.arc(1000, 140, 56, 0, 7); g.fill(); g.fillStyle = 'rgba(90,40,140,0.5)'; g.beginPath(); g.arc(1018, 128, 50, 0, 7); g.fill(); g.fillStyle = '#7af0d0'; g.beginPath(); g.arc(860, 90, 16, 0, 7); g.fill(); } });
  const jThemeFar = id => jLayer('far_' + id, 2560, 680, (g, w, h) => { const T = JTHEMES[id];
    const ridge = (base, amp, f1, f2, col, seed, flat) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) { let v = 0.6 * Math.sin((x / w) * Math.PI * 2 * f1 + seed) + 0.4 * Math.sin((x / w) * Math.PI * 2 * f2 + seed * 2); if (flat) v = Math.min(0.55, Math.round(v * 3) / 3); g.lineTo(x, base - amp * v); } g.lineTo(w, h); g.fill(); };
    if (id === 'canyon') { ridge(360, 110, 3, 7, T.far[0], 1, true); ridge(420, 80, 5, 11, T.far[1], 2, true); g.fillStyle = 'rgba(255,255,255,0.12)'; for (let y = 300; y < 520; y += 18) g.fillRect(0, y, w, 3); }
    else if (id === 'snow') { g.fillStyle = T.far[1]; g.beginPath(); g.moveTo(0, h); for (let k = 0; k <= 16; k++) { g.lineTo(k * 160, 430); g.lineTo(k * 160 + 80, 230 + JH(k) * 90); } g.lineTo(w, h); g.fill();
      g.fillStyle = '#ffffff'; for (let k = 0; k < 16; k++) { const px = k * 160 + 80, py = 230 + JH(k) * 90; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 34, py + 60); g.lineTo(px - 10, py + 48); g.lineTo(px + 6, py + 66); g.lineTo(px + 34, py + 60); g.fill(); }
      ridge(470, 50, 4, 9, T.far[0], 3); }
    else if (id === 'lava') { for (let k = 0; k < 4; k++) { const cx = 300 + k * 640, top = 220 + JH(k) * 60; g.fillStyle = T.far[0]; g.beginPath(); g.moveTo(cx - 340, h); g.lineTo(cx - 50, top); g.lineTo(cx + 50, top); g.lineTo(cx + 340, h); g.fill();
        const lg2 = g.createLinearGradient(0, top, 0, top + 200); lg2.addColorStop(0, 'rgba(255,120,20,0.9)'); lg2.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = lg2; g.beginPath(); g.moveTo(cx - 40, top); g.lineTo(cx + 40, top); g.lineTo(cx + 18 + JH(k) * 30, top + 200); g.lineTo(cx - 10, top + 200); g.fill(); }
      ridge(480, 50, 5, 9, T.far[1], 2); }
    else { for (let k = 0; k < 22; k++) { const x = k * 120 + JH(k) * 60, hh = 140 + JH(k + 9) * 200; g.fillStyle = k % 2 ? T.far[0] : T.far[1]; g.beginPath(); g.moveTo(x - 40, h); g.quadraticCurveTo(x - 30, 520 - hh * 0.5, x, 520 - hh); g.quadraticCurveTo(x + 30, 520 - hh * 0.5, x + 40, h); g.fill(); g.fillStyle = 'rgba(120,255,220,0.5)'; g.beginPath(); g.arc(x, 520 - hh + 10, 5, 0, 7); g.fill(); } }
    g.fillStyle = lgr(g, 0, 300, 0, 560, ['rgba(255,255,255,0)', id === 'lava' ? 'rgba(80,20,10,0.5)' : id === 'hive' ? 'rgba(40,10,80,0.45)' : 'rgba(255,255,255,0.35)']); g.fillRect(0, 300, w, 380); });
  const jThemeMid = id => jLayer('mid_' + id, 2400, 680, (g, w, h) => {
    if (id === 'canyon') { for (let k = 0; k < 7; k++) { const x = k * 340 + JH(k) * 80, top = 280 + JH(k + 2) * 90, wd = 160 + JH(k + 4) * 80; g.fillStyle = k % 2 ? '#b8684a' : '#a85a3e'; g.fillRect(x, top, wd, h - top); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = top + 20; y < h; y += 26) g.fillRect(x, y, wd, 4); g.fillStyle = '#c8784e'; g.fillRect(x - 6, top - 8, wd + 12, 12);
        if (k % 2 === 0) { g.fillStyle = 'rgba(230,250,255,0.85)'; g.fillRect(x + wd * 0.4, top + 4, 18, h - top); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(x + wd * 0.4 + 9, 560, 40, 14, 0, 0, 7); g.fill(); } } }
    else if (id === 'snow') { for (let k = 0; k < 40; k++) { const x = k * 60 + JH(k) * 30, hh = 110 + JH(k + 1) * 90, base = 560 - JH(k + 2) * 20; g.fillStyle = '#4a6a6a'; g.beginPath(); g.moveTo(x, base - hh); g.lineTo(x - hh * 0.32, base); g.lineTo(x + hh * 0.32, base); g.fill(); g.fillStyle = '#ffffff'; for (let q = 0; q < 3; q++) { const yy = base - hh + q * hh * 0.3; g.beginPath(); g.moveTo(x, yy); g.lineTo(x - (q + 1) * hh * 0.08, yy + hh * 0.14); g.lineTo(x + (q + 1) * hh * 0.08, yy + hh * 0.14); g.fill(); } }
      g.fillStyle = 'rgba(240,248,255,0.35)'; g.fillRect(0, 420, w, 260); }
    else if (id === 'lava') { for (let k = 0; k < 9; k++) { const x = k * 270 + JH(k) * 60, bw = 120 + JH(k + 1) * 80, bh = 140 + JH(k + 2) * 140; g.fillStyle = '#2a2224'; g.fillRect(x, 560 - bh, bw, bh + 120); g.fillStyle = '#1e181a'; g.fillRect(x + bw * 0.6, 560 - bh - 130, 22, 140); g.fillRect(x + bw * 0.2, 560 - bh - 90, 16, 100);
        g.fillStyle = 'rgba(255,150,40,0.75)'; for (let q = 0; q < 6; q++) g.fillRect(x + 12 + (q % 3) * (bw / 3.2), 560 - bh + 20 + Math.floor(q / 3) * 40, 14, 18); g.strokeStyle = '#3a3034'; g.lineWidth = 8; g.beginPath(); g.moveTo(x + bw, 560 - bh * 0.5); g.lineTo(x + 270, 560 - bh * 0.5 - 20); g.stroke(); } }
    else { for (let k = 0; k < 14; k++) { const x = k * 175 + JH(k) * 70, hh = 160 + JH(k + 3) * 160, cap = 50 + JH(k + 1) * 40; g.fillStyle = '#4a2a6a'; g.fillRect(x - 10, 560 - hh, 20, hh + 120); g.fillStyle = k % 2 ? '#7a3aa8' : '#9a4ab8'; g.beginPath(); g.ellipse(x, 560 - hh, cap, cap * 0.45, 0, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(120,255,220,0.8)'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(x - cap * 0.6 + q * cap * 0.4, 560 - hh - 6 - (q % 2) * 10, 4, 0, 7); g.fill(); } } } });
  const jThemeBg = (g, cam, t) => { const id = JLV.id;
    g.drawImage(jThemeSky(id), 0, 40);
    if (id === 'hive') for (let k = 0; k < 30; k++) { const a = 0.3 + 0.7 * Math.abs(Math.sin(t * (0.6 + JH(k) * 2) + k)); g.fillStyle = `rgba(200,255,240,${a * 0.8})`; g.fillRect(JH(k + 40) * 1280, 50 + JH(k + 41) * 300, 2.2, 2.2); }
    jTile(g, jThemeFar(id), cam * 0.12); jTile(g, jThemeMid(id), cam * 0.35);
    // near details (live)
    for (let k = -1; k < 8; k++) { const nid = Math.floor(cam * 0.6 / 260) + k, x = nid * 260 + JH(nid) * 120 - cam * 0.6; if (x < -200 || x > 1480) continue; const hh = JH(nid + 2);
      if (id === 'canyon') { g.fillStyle = '#4a8a4a'; g.fillRect(x - 9, 610 - 90 - hh * 50, 18, 90 + hh * 50); g.fillRect(x - 34, 560 - hh * 40, 12, 40); g.fillRect(x - 34, 590 - hh * 40, 30, 10); g.fillRect(x + 22, 548 - hh * 30, 12, 36); g.fillRect(x + 8, 576 - hh * 30, 26, 10); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x - 5, 610 - 86 - hh * 50, 3, 80); if (hh > 0.6) { g.fillStyle = '#ff6a9a'; g.beginPath(); g.arc(x, 610 - 92 - hh * 50, 6, 0, 7); g.fill(); } }
      else if (id === 'snow') { const H2 = 220 + hh * 80; g.fillStyle = '#2a4a44'; g.beginPath(); g.moveTo(x, 610 - H2); g.lineTo(x - H2 * 0.28, 610); g.lineTo(x + H2 * 0.28, 610); g.fill(); g.fillStyle = '#fff'; for (let q = 0; q < 4; q++) { const yy = 610 - H2 + q * H2 * 0.24; g.beginPath(); g.moveTo(x, yy); g.lineTo(x - (q + 1) * H2 * 0.06, yy + H2 * 0.1); g.lineTo(x + (q + 1) * H2 * 0.06, yy + H2 * 0.1); g.fill(); } }
      else if (id === 'lava') { g.strokeStyle = '#2e2a2e'; g.lineWidth = 14; g.beginPath(); g.moveTo(x, 40); g.lineTo(x, 610); g.stroke(); g.strokeStyle = '#4a4248'; g.lineWidth = 4; for (let y = 80; y < 600; y += 70) { g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y + 35); g.moveTo(x + 7, y); g.lineTo(x - 7, y + 35); g.stroke(); } g.fillStyle = '#e8b020'; g.fillRect(x - 10, 200 + hh * 200, 20, 6); }
      else { g.strokeStyle = '#5a2a7a'; g.lineWidth = 10; g.lineCap = 'round'; const sw = Math.sin(t * 1.2 + nid) * 20; g.beginPath(); g.moveTo(x, 620); g.bezierCurveTo(x + sw, 500, x - sw, 380, x + sw * 0.5, 260 + hh * 100); g.stroke(); g.fillStyle = 'rgba(90,240,200,0.8)'; g.beginPath(); g.arc(x + sw * 0.5, 256 + hh * 100, 9, 0, 7); g.fill(); MGH.glow(g, x + sw * 0.5, 256 + hh * 100, 26, 'rgba(90,240,200,0.4)'); } }
    // weather / particles
    if (id === 'snow') { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let k = 0; k < 70; k++) { const x = ((JH(k) * 1400 - cam * 0.7 + Math.sin(t + k) * 30 - t * 20) % 1400 + 1400) % 1400 - 60, y = ((JH(k + 7) * 700 + t * (40 + JH(k + 3) * 50)) % 680) + 40; g.beginPath(); g.arc(x, y, 1.5 + JH(k + 2) * 2, 0, 7); g.fill(); } }
    if (id === 'lava') for (let k = 0; k < 26; k++) { const x = ((JH(k) * 1400 - cam * 0.8 + Math.sin(t * 0.8 + k) * 20) % 1400 + 1400) % 1400 - 60, y = 720 - ((JH(k + 9) * 700 + t * (50 + JH(k) * 60)) % 680); g.fillStyle = `rgba(255,${140 + JH(k) * 100},40,${0.5 + 0.5 * Math.sin(t * 4 + k)})`; g.fillRect(x, y, 3, 3); }
    if (id === 'canyon') for (let k = 0; k < 12; k++) { const x = ((JH(k) * 1400 - cam * 0.9 + t * 30) % 1400 + 1400) % 1400 - 60, y = 300 + JH(k + 3) * 300 + Math.sin(t + k) * 10; g.fillStyle = 'rgba(255,230,180,0.5)'; g.fillRect(x, y, 2.5, 2.5); }
  };
  // solid ground with layered soil, rocks, roots and swaying grass
  const jGround = (g, a, b, y, cam, t) => {
    const x0 = Math.max(a, cam - 20), x1 = Math.min(b, cam + 1300);
    if (JLV.id !== 'jungle') return jGroundT(g, a, b, y, cam, t, x0, x1);
    g.fillStyle = lgr(g, 0, y, 0, 720, ['#8a5a2e', '#6a4020', '#4a2c14']); g.fillRect(a, y, b - a, 720 - y);
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(a, y + 52, b - a, 6); g.fillRect(a, y + 96, b - a, 4);
    for (let x = Math.floor(x0 / 70) * 70; x < x1; x += 70) { const h = JH(x); if (h > 0.55) { g.fillStyle = '#8a8478'; g.beginPath(); g.ellipse(x + 20, y + 40 + h * 60, 12 + h * 8, 8 + h * 4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.ellipse(x + 16, y + 36 + h * 60, 5, 3, 0, 0, 7); g.fill(); } else if (h < 0.2) { g.strokeStyle = '#5a3416'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + 16); g.quadraticCurveTo(x + 20, y + 40, x + 10, y + 70); g.stroke(); } }
    if (a > cam - 30) { g.fillStyle = '#5a3a1c'; g.fillRect(a, y, 6, 720 - y); } if (b < cam + 1310) { g.fillStyle = '#5a3a1c'; g.fillRect(b - 6, y, 6, 720 - y); }
    g.fillStyle = lgr(g, 0, y - 6, 0, y + 14, ['#6ad05a', '#3ca83c', '#2a7a2a']); g.beginPath(); g.moveTo(a, y + 14); for (let x = a; x <= b; x += 20) g.lineTo(x, y - 3 + Math.sin(x * 0.07) * 2); g.lineTo(b, y + 14); g.closePath(); g.fill();
    for (let x = Math.floor(x0 / 9) * 9; x < x1; x += 9) { const h = JH(x * 0.37), sw = Math.sin(t * 2.2 + x * 0.05) * 3, L = 8 + h * 10; g.strokeStyle = h > 0.5 ? '#4cc04a' : '#3aa83a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 2); g.quadraticCurveTo(x + sw * 0.5, y - L * 0.5, x + sw, y - L); g.stroke();
      if (h > 0.93) { g.fillStyle = ['#ff7ab8', '#ffd84a', '#ffffff'][Math.floor(h * 1000) % 3]; g.beginPath(); g.arc(x + sw, y - L - 2, 3.5, 0, 7); g.fill(); g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(x + sw, y - L - 2, 1.4, 0, 7); g.fill(); } }
    for (let x = Math.floor(x0 / 140) * 140; x < x1; x += 140) { const h = JH(x + 0.5); if (h < 0.45 || x < a + 30 || x > b - 30) continue; const sw = Math.sin(t * 1.6 + x) * 0.08; g.fillStyle = '#2f8a3c';
      for (let q = -3; q <= 3; q++) { g.save(); g.translate(x, y + 2); g.rotate(q * 0.32 + sw); g.beginPath(); g.ellipse(0, -18, 5, 18, 0, 0, 7); g.fill(); g.restore(); } }
  };
  // themed ground for levels 2-5: sandstone, snow, riveted steel, alien moss
  const jGroundT = (g, a, b, y, cam, t, x0, x1) => { const T = JTH, id = JLV.id;
    g.fillStyle = lgr(g, 0, y, 0, 720, T.soil); g.fillRect(a, y, b - a, 720 - y);
    if (id === 'canyon') { g.fillStyle = 'rgba(255,220,170,0.18)'; for (let yy = y + 18; yy < 720; yy += 22) g.fillRect(a, yy, b - a, 5); }
    if (id === 'snow') { g.fillStyle = 'rgba(255,255,255,0.12)'; for (let x = Math.floor(x0 / 60) * 60; x < x1; x += 60) { g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x + 20, y + 60 + JH(x) * 30); g.lineTo(x + 40, y + 30); g.fill(); } }
    if (id === 'lava') { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; for (let x = Math.floor(x0 / 80) * 80; x < x1; x += 80) { g.strokeRect(x + 2, y + 16, 76, 50); g.fillStyle = '#5a5a64'; [[8, 22], [70, 22], [8, 58], [70, 58]].forEach(([dx, dy]) => { g.beginPath(); g.arc(x + dx, y + dy, 2.5, 0, 7); g.fill(); }); } }
    if (id === 'hive') for (let x = Math.floor(x0 / 50) * 50; x < x1; x += 50) { const h = JH(x); if (h > 0.5) { g.fillStyle = `rgba(90,240,200,${0.3 + 0.3 * Math.sin(t * 2 + x)})`; g.beginPath(); g.arc(x + 20, y + 30 + h * 60, 4 + h * 4, 0, 7); g.fill(); } }
    if (a > cam - 30) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(a, y, 6, 720 - y); } if (b < cam + 1310) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(b - 6, y, 6, 720 - y); }
    g.fillStyle = lgr(g, 0, y - 6, 0, y + 14, T.top); g.beginPath(); g.moveTo(a, y + 14); for (let x = a; x <= b; x += 20) g.lineTo(x, y - (id === 'snow' ? 5 + Math.sin(x * 0.05) * 3 : id === 'lava' ? 2 : 3) + (id === 'lava' ? 0 : Math.sin(x * 0.07) * 2)); g.lineTo(b, y + 14); g.closePath(); g.fill();
    if (id === 'lava') { for (let x = Math.floor(x0 / 40) * 40; x < x1; x += 40) { g.fillStyle = (x / 40) % 2 ? '#e8b020' : '#2a2a2e'; g.fillRect(Math.max(a, x), y + 8, Math.min(40, b - x), 5); } }
    if (id === 'snow') { g.fillStyle = 'rgba(160,210,255,0.9)'; for (let x = Math.floor(x0 / 34) * 34; x < x1; x += 34) { if (x < a + 6 || x > b - 10) continue; const L = 8 + JH(x) * 14; g.beginPath(); g.moveTo(x, y + 12); g.lineTo(x + 4, y + 12 + L); g.lineTo(x + 8, y + 12); g.fill(); } }
    if (id === 'canyon') for (let x = Math.floor(x0 / 70) * 70; x < x1; x += 70) { const h = JH(x * 0.3); if (h < 0.6) continue; g.strokeStyle = '#a8a050'; g.lineWidth = 2; for (let q = -2; q <= 2; q++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + q * 5 + Math.sin(t * 2 + x) * 2, y - 12 - Math.abs(q) * -2); g.stroke(); } }
    if (id === 'hive') { g.strokeStyle = '#5af0c8'; g.lineWidth = 2; for (let x = Math.floor(x0 / 16) * 16; x < x1; x += 16) { const h = JH(x * 0.7), sw = Math.sin(t * 2 + x * 0.05) * 3; if (h < 0.4) continue; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + sw, y - 6, x + sw, y - 6 - h * 8); g.stroke(); } }
  };
  const jWater = (g, cam, t) => {
    if (JLV.id !== 'jungle') { const pit = JTH.pit, cols = { river: ['#4ab8d0', '#1f6a90', '#0f3a5a'], ice: ['#5a8ab0', '#2a4a70', '#142a48'], lava: ['#ffd040', '#ff6a10', '#8a1a00'], acid: ['#8aff6a', '#2ab84a', '#0a5a2a'] }[pit];
      g.fillStyle = lgr(g, 0, 640, 0, 720, cols); g.fillRect(cam, 646, 1280, 74);
      if (pit === 'lava' || pit === 'acid') { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = pit === 'lava' ? 'rgba(255,120,20,0.25)' : 'rgba(120,255,120,0.2)'; g.fillRect(cam, 600, 1280, 50); g.restore();
        for (let k = 0; k < 14; k++) { const x = cam + ((JH(k) * 1300 + t * 15) % 1300), q = (t * 0.8 + JH(k + 3)) % 1; g.fillStyle = pit === 'lava' ? `rgba(255,230,120,${1 - q})` : `rgba(200,255,180,${1 - q})`; g.beginPath(); g.arc(x, 660 - q * 20, 3 + q * 5, 0, 7); g.fill(); } }
      g.fillStyle = pit === 'lava' ? 'rgba(255,240,150,0.85)' : pit === 'acid' ? 'rgba(200,255,160,0.8)' : 'rgba(200,235,255,0.85)'; g.beginPath(); g.moveTo(cam, 720); for (let x = cam; x <= cam + 1280; x += 10) g.lineTo(x, 646 + Math.sin(x * 0.05 + t * 3) * 3); g.lineTo(cam + 1280, 652); for (let x = cam + 1280; x >= cam; x -= 10) g.lineTo(x, 652 + Math.sin(x * 0.05 + t * 3) * 3); g.closePath(); g.fill();
      if (pit === 'ice') { g.fillStyle = 'rgba(230,245,255,0.9)'; for (let k = 0; k < 8; k++) { const x = cam + ((JH(k) * 1300 + t * 8) % 1300); g.beginPath(); g.moveTo(x, 650); g.lineTo(x + 40, 648); g.lineTo(x + 52, 656); g.lineTo(x - 6, 658); g.fill(); } }
      return; }
    g.fillStyle = lgr(g, 0, 640, 0, 720, ['#4aa8e0', '#1f5aa0', '#123a70']); g.fillRect(cam, 646, 1280, 74);
    g.fillStyle = 'rgba(180,230,255,0.85)'; g.beginPath(); g.moveTo(cam, 720); for (let x = cam; x <= cam + 1280; x += 10) g.lineTo(x, 646 + Math.sin(x * 0.05 + t * 3) * 3 + Math.sin(x * 0.13 - t * 2) * 1.5); g.lineTo(cam + 1280, 652); g.lineTo(cam + 1280, 656); for (let x = cam + 1280; x >= cam; x -= 10) g.lineTo(x, 652 + Math.sin(x * 0.05 + t * 3) * 3); g.closePath(); g.fill();
    for (let k = 0; k < 16; k++) { const x = cam + ((JH(k) * 1300 + t * 20 * (k % 2 ? 1 : -1)) % 1300 + 1300) % 1300, y = 664 + JH(k + 3) * 46, a = 0.5 + 0.5 * Math.sin(t * 4 + k); g.fillStyle = `rgba(255,255,255,${0.5 * a})`; g.fillRect(x, y, 14, 2); }
  };
  const jPlatform = (g, a, b, y, t) => {
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 6; for (const px of [a + 14, b - 14]) { g.beginPath(); g.moveTo(px, y + 16); g.lineTo(px, Math.min(720, jGroundAt(px) || 720)); g.stroke(); }
    g.strokeStyle = '#a8865a'; g.lineWidth = 2; g.beginPath(); g.moveTo(a + 14, y + 30); g.lineTo(b - 14, y + 60); g.moveTo(b - 14, y + 30); g.lineTo(a + 14, y + 60); g.stroke();
    const jt = JLV.id !== 'jungle';
    for (let x = a; x < b; x += 30) { const w = Math.min(30, b - x); g.fillStyle = lgr(g, 0, y, 0, y + 18, jt ? JTH.slab : ['#a8a490', '#7a7664']); g.beginPath(); g.roundRect(x + 1, y, w - 2, 18, 3); g.fill(); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x + 4, y + 12, w - 8, 3); }
    if (jt) { g.fillStyle = JTH.slabTop; if (JLV.id === 'lava') { for (let x = a; x < b; x += 20) { g.fillStyle = (x - a) / 20 % 2 ? '#e8b020' : '#2a2a2e'; g.fillRect(x, y - 2, Math.min(20, b - x), 4); } } else { g.beginPath(); g.moveTo(a, y + 4); for (let x = a; x <= b; x += 8) g.lineTo(x, y - 2 - (JH(x) * (JLV.id === 'snow' ? 6 : 3))); g.lineTo(b, y + 4); g.closePath(); g.fill(); } return; }
    g.fillStyle = '#4ab04a'; g.beginPath(); g.moveTo(a, y + 4); for (let x = a; x <= b; x += 8) g.lineTo(x, y - 2 - (JH(x) * 3)); g.lineTo(b, y + 4); g.closePath(); g.fill();
    g.strokeStyle = '#3a9a3a'; g.lineWidth = 2; for (let x = a + 12; x < b; x += 26) { const L = 10 + JH(x + 1) * 30, sw = Math.sin(t * 1.5 + x) * 3; g.beginPath(); g.moveTo(x, y + 16); g.quadraticCurveTo(x + sw, y + 16 + L * 0.5, x + sw * 1.5, y + 16 + L); g.stroke(); }
  };
  // each level's boss gets its own look around the core
  const jBossDeco = (g, cx, cy, t, B) => { const id = JLV.id;
    if (id === 'canyon') { g.fillStyle = '#7a4a2a'; g.beginPath(); g.moveTo(cx - 70, cy - 150); g.lineTo(cx + 70, cy - 150); g.lineTo(cx + 54, cy - 60); g.lineTo(cx - 54, cy - 60); g.fill(); g.fillStyle = '#ffb030'; [-28, 28].forEach(dx => { g.beginPath(); g.moveTo(cx + dx - 14, cy - 120); g.lineTo(cx + dx + 14, cy - 120); g.lineTo(cx + dx, cy - 104); g.fill(); }); g.fillStyle = '#3a2010'; g.fillRect(cx - 30, cy - 84, 60, 10); for (let k = -2; k <= 2; k++) { g.fillStyle = '#f0e0c0'; g.beginPath(); g.moveTo(cx + k * 12 - 4, cy - 84); g.lineTo(cx + k * 12 + 4, cy - 84); g.lineTo(cx + k * 12, cy - 76); g.fill(); } }
    if (id === 'snow') for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + t * 0.6; g.fillStyle = 'rgba(200,240,255,0.85)'; g.save(); g.translate(cx + Math.cos(a) * 56, cy + Math.sin(a) * 56); g.rotate(a); g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, -16); g.lineTo(6, 0); g.lineTo(0, 16); g.fill(); g.restore(); }
    if (id === 'lava') { g.save(); g.translate(cx, cy); g.rotate(t * 1.2); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.fillStyle = '#3a3a44'; g.fillRect(30, -7, 46, 14); g.fillStyle = '#ff8a20'; g.fillRect(70, -5, 8, 10); } g.restore(); }
    if (id === 'hive') { g.strokeStyle = '#7a3aa8'; g.lineWidth = 7; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, sw = Math.sin(t * 2 + k) * 0.3; g.beginPath(); g.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); g.quadraticCurveTo(cx + Math.cos(a + sw) * 60, cy + Math.sin(a + sw) * 60, cx + Math.cos(a - sw) * 84, cy + Math.sin(a - sw) * 84); g.stroke(); } }
  };
  const jGate = (g, B, t) => {
    const X = BOSSX - 150, W = 300;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(X + W / 2, 602, W * 0.6, 12, 0, 0, 7); g.fill();
    g.fillStyle = lgr(g, X, 0, X + W, 0, JTH.gate); g.fillRect(X, 200, W, 400);
    g.strokeStyle = 'rgba(30,30,40,0.5)'; g.lineWidth = 2; for (let y = 200, r = 0; y < 600; y += 34, r++) { g.beginPath(); g.moveTo(X, y); g.lineTo(X + W, y); g.stroke(); for (let x = X + (r % 2) * 28; x < X + W; x += 56) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 34); g.stroke(); } }
    for (let k = 0; k < 6; k++) { g.fillStyle = JTH.gate[1]; g.fillRect(X + k * 50, 172, 30, 30); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X + k * 50 + 24, 172, 6, 30); }
    for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(60,120,50,0.7)'; g.beginPath(); g.ellipse(X + JH(k) * W, 200 + JH(k + 4) * 380, 10, 6, JH(k), 0, 7); g.fill(); }
    // banners
    for (const bx of [X + 30, X + W - 70]) { const sw = Math.sin(t * 2 + bx) * 4; g.fillStyle = '#b8303a'; g.beginPath(); g.moveTo(bx, 214); g.lineTo(bx + 40, 214); g.lineTo(bx + 40 + sw, 330); g.lineTo(bx + 20 + sw, 312); g.lineTo(bx + sw, 330); g.closePath(); g.fill(); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(bx + 20 + sw * 0.5, 252, 10, 0, 7); g.fill(); g.fillStyle = '#b8303a'; g.beginPath(); g.arc(bx + 20 + sw * 0.5, 252, 5, 0, 7); g.fill(); }
    // torches
    for (const tx of [X + 10, X + W - 10]) { g.fillStyle = '#4a3a2a'; g.fillRect(tx - 4, 420, 8, 30); const f = Math.sin(t * 18 + tx) * 3; MGH.glow(g, tx, 410, 40, 'rgba(255,170,60,0.5)'); g.fillStyle = '#ff9a2a'; g.beginPath(); g.moveTo(tx - 8, 420); g.quadraticCurveTo(tx - 6 + f, 398, tx + f * 0.5, 388); g.quadraticCurveTo(tx + 6 + f, 400, tx + 8, 420); g.fill(); g.fillStyle = '#ffe680'; g.beginPath(); g.ellipse(tx, 412, 3.5, 7, 0, 0, 7); g.fill(); }
    // iron door around the core
    g.fillStyle = '#2a2a34'; g.beginPath(); g.moveTo(X + 50, 600); g.lineTo(X + 50, 470); g.quadraticCurveTo(X + W / 2, 400, X + W - 50, 470); g.lineTo(X + W - 50, 600); g.fill();
    g.strokeStyle = '#4a4a58'; g.lineWidth = 5; for (let x = X + 66; x < X + W - 50; x += 24) { g.beginPath(); g.moveTo(x, 600); g.lineTo(x, 462); g.stroke(); }
    const cx = BOSSX + 20, cy = 545;
    if (!B.dead) { const dmg = 1 - B.hp / B.max;
      g.strokeStyle = 'rgba(20,20,20,0.7)'; g.lineWidth = 2; for (let k = 0; k < Math.floor(dmg * 8); k++) { const sx = X + JH(k + 30) * W, sy = 220 + JH(k + 40) * 340; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 14, sy + 20); g.lineTo(sx + 6, sy + 36); g.stroke(); }
      g.fillStyle = '#4a4a58'; g.beginPath(); g.arc(cx, cy, 38, 0, 7); g.fill(); g.fillStyle = '#2a2a32'; g.beginPath(); g.arc(cx, cy, 32, 0, 7); g.fill();
      const pulse = 0.5 + 0.5 * Math.sin(t * 5); MGH.glow(g, cx, cy, 70 + pulse * 20, B.flash > 0 ? 'rgba(255,255,255,0.9)' : JTH.glow);
      jBossDeco(g, cx, cy, t, B);
      const cg = g.createRadialGradient(cx - 8, cy - 8, 2, cx, cy, 26); cg.addColorStop(0, B.flash > 0 ? '#fff' : JTH.core[0]); cg.addColorStop(0.5, B.flash > 0 ? '#fff' : JTH.core[1]); cg.addColorStop(1, JTH.core[2]); g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, 24 + pulse * 2, 0, 7); g.fill();
      g.strokeStyle = `rgba(255,120,100,${0.6 * (1 - pulse)})`; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 30 + pulse * 18, 0, 7); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.roundRect(X, 150, W, 14, 7); g.fill(); g.fillStyle = lgr(g, X, 0, X + W, 0, ['#ff8a5a', '#ff3a3a']); g.beginPath(); g.roundRect(X, 150, W * B.hp / B.max, 14, 7); g.fill(); MGH.text(g, JLV.boss, X + W / 2, 144, 15, '#ffe6d0', 'center', 'bold'); }
    else { g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.fill(); for (let k = 0; k < 3; k++) { const q = ((t * 0.5 + k / 3) % 1); g.fillStyle = `rgba(80,80,80,${0.5 * (1 - q)})`; g.beginPath(); g.arc(cx + Math.sin(q * 6 + k) * 10, cy - 30 - q * 120, 12 + q * 22, 0, 7); g.fill(); } }
  };
  const jFx = (g, S) => { S.fx.forEach(f => { const tt = f.t - (f.delay || 0); if (tt < 0) return; const q = tt / f.life;
    if (f.k === 'boom') { const R = f.s * (0.4 + q * 0.9); g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, f.x, f.y, R * 1.6, `rgba(255,180,80,${0.8 * (1 - q)})`); g.restore();
      g.fillStyle = `rgba(255,${200 - q * 150},${80 - q * 60},${1 - q})`; for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + f.s, d = R * 0.5 * q; g.beginPath(); g.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d - q * 20, R * (0.45 - q * 0.25), 0, 7); g.fill(); }
      g.fillStyle = `rgba(70,70,70,${0.6 * q * (1 - q) * 3})`; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(f.x + (k - 1.5) * R * 0.4, f.y - q * 50 - k * 6, R * 0.35 * q + 6, 0, 7); g.fill(); } }
    else if (f.k === 'debris') { const x = f.x + f.vx * tt, y = f.y + f.vy * tt + 600 * tt * tt; g.save(); g.translate(x, y); g.rotate(tt * 10 + f.r); g.fillStyle = `rgba(60,55,50,${1 - q})`; g.fillRect(-4, -3, 8, 6); g.restore(); }
    else if (f.k === 'hit') { g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, f.x, f.y, 16 * (1 - q) + 4, f.c ? 'rgba(255,90,60,0.9)' : 'rgba(255,240,160,0.9)'); g.restore(); g.strokeStyle = `rgba(255,240,180,${1 - q})`; g.lineWidth = 2; for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; g.beginPath(); g.moveTo(f.x + Math.cos(a) * 4, f.y + Math.sin(a) * 4); g.lineTo(f.x + Math.cos(a) * (6 + q * 12), f.y + Math.sin(a) * (6 + q * 12)); g.stroke(); } } }); };
  const jDrone = (g, E, t) => { const x = E.x, y = E.y;
    g.strokeStyle = '#3a3a44'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 24, y - 8); g.lineTo(x + 24, y - 8); g.moveTo(x - 10, y + 8); g.lineTo(x - 16, y + 18); g.moveTo(x + 10, y + 8); g.lineTo(x + 16, y + 18); g.stroke();
    for (const rx of [x - 24, x + 24]) { g.fillStyle = 'rgba(40,40,50,0.35)'; g.beginPath(); g.ellipse(rx, y - 13, 18, 3 + Math.abs(Math.sin(t * 50)) * 2, 0, 0, 7); g.fill(); g.fillStyle = '#2a2a32'; g.fillRect(rx - 2, y - 14, 4, 6); }
    g.fillStyle = lgr(g, 0, y - 12, 0, y + 12, ['#b8bcc8', '#5a5e6a']); g.beginPath(); g.ellipse(x, y, 22, 12, 0, 0, 7); g.fill(); g.strokeStyle = '#3a3e48'; g.lineWidth = 1.5; g.stroke();
    MGH.glow(g, x, y + 3, 14, 'rgba(255,60,60,0.6)'); g.fillStyle = '#1a1a22'; g.beginPath(); g.arc(x, y + 3, 6, 0, 7); g.fill(); g.fillStyle = '#ff4a4a'; g.beginPath(); g.arc(x, y + 3, 3.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 1.5, y + 1.5, 1.2, 0, 7); g.fill(); };
  const jCapsule = (g, E, t) => { const x = E.x, y = E.y, f = Math.sin(t * 16) * 8;
    g.fillStyle = '#e8ecf4'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x - 4, y); g.quadraticCurveTo(x - 10, y + s * (18 + f), x - 26, y + s * (14 + f)); g.lineTo(x + 2, y + s * 4); g.fill(); }
    g.fillStyle = lgr(g, 0, y - 11, 0, y + 11, ['#ffe680', '#ff9a2a']); g.beginPath(); g.ellipse(x, y, 20, 11, 0, 0, 7); g.fill(); g.strokeStyle = '#a85a10'; g.lineWidth = 1.5; g.stroke(); MGH.text(g, 'S', x, y + 5, 13, '#a82020', 'center', 'bold'); };
  const jMedal = (g, it, t) => { const sc = Math.abs(Math.cos(t * 3)) * 0.8 + 0.2, y = it.y - 18 + Math.sin(t * 4) * 3; MGH.glow(g, it.x, y, 34, 'rgba(255,220,80,0.6)'); g.save(); g.translate(it.x, y); g.rotate(Math.sin(t * 3) * 0.15);
    g.fillStyle = lgr(g, -14, -14, 14, 14, ['#fff2a0', '#ffc020', '#c88a10']); g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.strokeStyle = '#a86a10'; g.lineWidth = 2; g.stroke(); MGH.text(g, 'S', 0, 6, 17 * (0.6 + sc * 0.4), '#a82020', 'center', 'bold'); g.restore(); };
  // ---------------------------------------------------------------- new enemies (art)
  const jLeaper = (g, E, t) => { const x = E.x, y = E.y, f = E.vx > 0 ? 1 : -1, air = E.air, hive = JLV.id === 'hive', snow = JLV.id === 'snow';
    const c1 = hive ? '#c85ad8' : snow ? '#e8f0f8' : '#4aa85a', c2 = hive ? '#7a2a8a' : snow ? '#9ab0c8' : '#2a6a3a', st = air ? 0 : Math.sin(t * 14 + x) * 4;
    g.save(); g.translate(x, y); g.scale(f, 1);
    g.fillStyle = 'rgba(0,0,0,0.2)'; if (!air) { g.beginPath(); g.ellipse(0, 0, 22, 4, 0, 0, 7); g.fill(); }
    g.strokeStyle = c2; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-12, -18); g.quadraticCurveTo(-30, -10, -36, -22 + Math.sin(t * 6) * 4); g.stroke();
    g.lineWidth = 5; [[-6, st], [8, -st]].forEach(([lx, s2]) => { g.beginPath(); g.moveTo(lx, -14); g.lineTo(lx + (air ? -8 : s2), air ? -4 : -2); g.stroke(); });
    g.fillStyle = lgr(g, 0, -34, 0, -8, [c1, c2]); g.beginPath(); g.ellipse(0, -20, 16, 12, air ? -0.4 : -0.15, 0, 7); g.fill();
    g.fillStyle = c1; g.beginPath(); g.ellipse(16, -32, 11, 9, 0, 0, 7); g.fill();
    g.fillStyle = hive ? '#5af0c8' : '#ffe040'; g.beginPath(); g.arc(19, -35, 3.6, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.ellipse(20, -35, 1.2, 2.6, 0, 0, 7); g.fill();
    g.strokeStyle = c2; g.lineWidth = 1.6; g.beginPath(); g.moveTo(20, -27); g.lineTo(27, -28); g.stroke();
    if (hive) { g.strokeStyle = '#5af0c8'; g.lineWidth = 2; g.beginPath(); g.moveTo(12, -40); g.lineTo(8, -50); g.moveTo(16, -40); g.lineTo(18, -51); g.stroke(); }
    else { g.fillStyle = snow ? '#3a6a9a' : '#c84a3a'; g.beginPath(); g.moveTo(-6, -31); g.lineTo(0, -37); g.lineTo(6, -31); g.fill(); }
    g.restore(); };
  const jBoulder = (g, E, t) => { const snow = JLV.id === 'snow', r = 22; g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(E.x, E.y, 22, 5, 0, 0, 7); g.fill();
    g.save(); g.translate(E.x, E.y - r); g.rotate(E.rot || 0); g.fillStyle = lgr(g, -r, -r, r, r, snow ? ['#ffffff', '#d8e8f8', '#a8c4e0'] : ['#b8a890', '#8a7a64', '#5a4c3c']); g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, rr = r * (0.88 + JH(k + 3) * 0.16); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill();
    g.strokeStyle = snow ? 'rgba(120,160,200,0.6)' : 'rgba(40,30,20,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, -6); g.lineTo(0, 2); g.lineTo(-4, 12); g.moveTo(8, -12); g.lineTo(12, 0); g.stroke(); g.restore();
    if (E.hp < 4) { g.fillStyle = 'rgba(255,255,255,0.5)'; for (let k = 0; k < 4 - E.hp; k++) { g.beginPath(); g.arc(E.x - 10 + k * 10, E.y - r * 2 - 4, 2, 0, 7); g.fill(); } } };
  const jMortar = (g, E, t) => { const x = E.x, y = E.y, snow = JLV.id === 'snow', an = E.ang || -2.3;
    if (snow) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(x, y, 22, 5, 0, 0, 7); g.fill(); g.save(); g.translate(x, y - 26); g.rotate(an + Math.PI / 2); g.fillStyle = '#4a5260'; g.fillRect(-6, -36, 12, 30); g.fillStyle = '#2a2e36'; g.fillRect(-7, -38, 14, 5); g.restore();
      g.fillStyle = '#1e2430'; g.beginPath(); g.ellipse(x, y - 22, 18, 22, 0, 0, 7); g.fill(); g.fillStyle = '#f4f8fc'; g.beginPath(); g.ellipse(x - 3, y - 18, 11, 16, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 9, y - 34, 4, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x - 10, y - 34, 2, 0, 7); g.fill(); g.fillStyle = '#f0a020'; g.beginPath(); g.moveTo(x - 14, y - 30); g.lineTo(x - 24, y - 27); g.lineTo(x - 14, y - 25); g.fill();
      g.fillStyle = '#f0a020'; g.fillRect(x - 12, y - 3, 9, 3); g.fillRect(x + 3, y - 3, 9, 3); g.fillStyle = 'rgba(255,60,60,' + (0.5 + 0.5 * Math.sin(t * 6)) + ')'; g.beginPath(); g.arc(x + 8, y - 40, 3, 0, 7); g.fill(); }
    else { g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(x, y, 30, 6, 0, 0, 7); g.fill(); for (let r2 = 0; r2 < 2; r2++) for (let k = -1; k <= 1; k++) { if (r2 && k === 1) continue; g.fillStyle = lgr(g, 0, y - 12 - r2 * 11, 0, y - r2 * 11, ['#d8c48a', '#a8905a']); g.beginPath(); g.ellipse(x + k * 16 + r2 * 8, y - 6 - r2 * 11, 9, 6.5, 0, 0, 7); g.fill(); }
      g.save(); g.translate(x, y - 24); g.rotate(an + Math.PI / 2); g.fillStyle = lgr(g, -8, 0, 8, 0, ['#6a6e5a', '#3a3e2e']); g.fillRect(-8, -34, 16, 34); g.fillStyle = '#26281e'; g.fillRect(-9, -36, 18, 6); g.restore();
      g.fillStyle = '#4a4e3a'; g.beginPath(); g.arc(x, y - 24, 9, 0, 7); g.fill(); }
    if (E.cd < 0.4) MGH.glow(g, x, y - 50, 18, 'rgba(255,200,80,0.6)'); };
  const jSlug = (g, E, t) => { const s = E.k === 'slugling' ? 0.55 : 1, x = E.x, y = E.y, f = E.vx > 0 ? 1 : -1, sq = 1 + Math.sin(t * 6 + x) * 0.06, hive = JLV.id === 'hive';
    g.save(); g.translate(x, y); g.scale(f * s, s); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, 0, 30, 5, 0, 0, 7); g.fill();
    g.fillStyle = hive ? lgr(g, 0, -30, 0, 0, ['#7af0b0', '#2a8a6a']) : lgr(g, 0, -30, 0, 0, ['#5a3a30', '#2a1a14']); g.beginPath(); g.moveTo(-30, 0); g.quadraticCurveTo(-28 * sq, -30, 4, -28 * sq); g.quadraticCurveTo(26, -26, 30, 0); g.closePath(); g.fill();
    g.strokeStyle = hive ? 'rgba(255,255,255,0.5)' : `rgba(255,${120 + Math.sin(t * 5) * 40},30,0.9)`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-18, -6); g.lineTo(-8, -16); g.lineTo(2, -8); g.moveTo(6, -20); g.lineTo(14, -10); g.lineTo(22, -14); g.stroke();
    g.strokeStyle = hive ? '#2a8a6a' : '#2a1a14'; g.lineWidth = 3; g.beginPath(); g.moveTo(18, -22); g.lineTo(24, -38); g.moveTo(24, -20); g.lineTo(32, -34); g.stroke();
    g.fillStyle = hive ? '#fff' : '#ffd040'; g.beginPath(); g.arc(24, -40, 4, 0, 7); g.arc(32, -36, 4, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(25, -40, 1.8, 0, 7); g.arc(33, -36, 1.8, 0, 7); g.fill();
    g.restore(); };
  const jPod = (g, E, t) => { const x = E.x, y = E.y, open = Math.max(0, 1 - E.cd / 0.6);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, y, 26, 5, 0, 0, 7); g.fill();
    g.strokeStyle = '#3a8a5a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(t * 2) * 6, y - 20, x, y - 34); g.stroke();
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * (0.45 + open * 0.25); g.fillStyle = k % 2 ? '#a83ad8' : '#c85ae8'; g.save(); g.translate(x, y - 40); g.rotate(a + Math.PI / 2); g.beginPath(); g.ellipse(0, -14 - open * 4, 9, 18, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#4a1a6a'; g.beginPath(); g.arc(x, y - 40, 12, 0, 7); g.fill(); MGH.glow(g, x, y - 40, 18 + open * 14, 'rgba(120,255,160,0.55)'); g.fillStyle = '#9aff9a'; g.beginPath(); g.arc(x, y - 40, 5 + open * 4, 0, 7); g.fill(); };
  const jSpore = (g, E, t) => { MGH.glow(g, E.x, E.y, 20, 'rgba(140,255,120,0.55)'); g.fillStyle = '#7af06a'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + t * 3, r = k % 2 ? 11 : 6; g.lineTo(E.x + Math.cos(a) * r, E.y + Math.sin(a) * r); } g.closePath(); g.fill(); g.fillStyle = '#2a6a2a'; g.beginPath(); g.arc(E.x, E.y, 3.5, 0, 7); g.fill(); };
  const jSaucer = (g, E, t) => { const x = E.x, y = E.y, hive = JLV.id === 'hive';
    if (E.cd < 0.35) { g.fillStyle = 'rgba(255,255,160,0.18)'; g.beginPath(); g.moveTo(x - 14, y + 8); g.lineTo(x + 14, y + 8); g.lineTo(x + 40, y + 200); g.lineTo(x - 40, y + 200); g.fill(); }
    g.fillStyle = hive ? 'rgba(160,255,220,0.7)' : 'rgba(200,230,255,0.7)'; g.beginPath(); g.ellipse(x, y - 8, 14, 12, 0, Math.PI, 0); g.fill();
    if (hive) { g.fillStyle = '#7af0a0'; g.beginPath(); g.arc(x, y - 10, 6, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.ellipse(x - 2, y - 11, 1.6, 2.4, 0, 0, 7); g.ellipse(x + 2.5, y - 11, 1.6, 2.4, 0, 0, 7); g.fill(); }
    g.fillStyle = lgr(g, 0, y - 6, 0, y + 8, hive ? ['#b8a0d8', '#5a3a7a'] : ['#c8ccd8', '#5a5e6a']); g.beginPath(); g.ellipse(x, y, 32, 9, 0, 0, 7); g.fill();
    for (let k = 0; k < 6; k++) { const on = Math.floor(t * 8 + k) % 3 === 0; g.fillStyle = on ? '#ffe040' : '#ff5a5a'; g.beginPath(); g.arc(x - 25 + k * 10, y + 1, 2.5, 0, 7); g.fill(); } };
  const jVent = (g, V, t) => { const x = V.x, y = V.y, ph = jVentPh(V, t);
    g.fillStyle = '#2a2a30'; g.fillRect(x - 18, y - 4, 36, 8); g.fillStyle = '#555'; for (let k = -1; k <= 1; k++) g.fillRect(x + k * 10 - 2, y - 3, 4, 6);
    if (ph === 'warn') for (let k = 0; k < 3; k++) { const q = (t * 2 + k / 3) % 1; g.fillStyle = `rgba(90,80,80,${0.6 * (1 - q)})`; g.beginPath(); g.arc(x + Math.sin(q * 6 + k) * 6, y - 10 - q * 50, 6 + q * 8, 0, 7); g.fill(); }
    if (ph === 'on') { g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, x, y - 60, 70, 'rgba(255,120,30,0.5)'); g.restore(); for (let k = 0; k < 5; k++) { const w = 16 - k * 2.5, h = 140 + Math.sin(t * 20 + k) * 12; g.fillStyle = ['#ff3a10', '#ff6a10', '#ff9a20', '#ffd040', '#fff4c0'][k]; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.6 + Math.sin(t * 15 + k) * 4, y - h * 0.6, x, y - h); g.quadraticCurveTo(x + w * 0.6 + Math.sin(t * 13 + k) * 4, y - h * 0.6, x + w, y); g.fill(); } } };
  const jVentPh = (V, t) => { const q = (t + V.off) % 3.4; return q < 1.2 ? 'on' : q > 2.7 ? 'warn' : 'off'; };
  // hit boxes [half width, half height, centre height above E.y] and points per enemy
  const JHB = { bot: [20, 30, 28], drone: [22, 16, 0], cap: [20, 16, 0], leaper: [20, 18, 22], boulder: [22, 22, 22], mortar: [22, 24, 24], slug: [28, 16, 14], slugling: [17, 10, 8], pod: [22, 28, 32], spore: [12, 12, 0], saucer: [30, 12, 0] };
  const JPTS = { bot: 1, drone: 2, leaper: 2, boulder: 2, mortar: 3, slug: 2, slugling: 1, pod: 3, spore: 0, saucer: 3 };
  const JTOUCH = new Set(['bot', 'leaper', 'boulder', 'slug', 'slugling', 'spore']);
  const jCY = E => E.y - (JHB[E.k] || [0, 0, 0])[2];
  const jBoom = (S, x, y, size, delay = 0) => { S.fx.push({ k: 'boom', x, y, s: size, t: 0, life: 0.7, delay }); for (let q = 0; q < 6; q++) S.fx.push({ k: 'debris', x, y, vx: (Math.random() - 0.5) * 420, vy: -150 - Math.random() * 300, t: 0, life: 0.9, delay, r: Math.random() * 6 }); };
  const aim8 = (ax, ay, face) => { if (Math.abs(ax) < 0.3 && Math.abs(ay) < 0.3) return { x: face, y: 0 }; const an = Math.round(Math.atan2(ay, ax) / (Math.PI / 4)) * (Math.PI / 4); return { x: Math.cos(an), y: Math.sin(an) }; };

  MG.def({
    id: 'junglecommandos', name: 'Jungle Commandos', type: 'Marathon', controls: 'Move + aim · A jump · hold B to fire', dur: 0,
    rows: [['stick', 'Run · aim in 8 directions · hold DOWN to lie flat'], ['a', 'Jump (onto ledges, over pits)'], ['b', 'Hold to fire']],
    how: 'A 5-level marathon, side by side: Jungle Base, Waterfall Canyon, Frostbite Outpost, Magma Foundry and the Alien Hive. Run right, aim with the stick (8 directions, down to lie flat) and hold B to fire. Every enemy gives points — leaping lizards, rolling boulders, mortar penguins, splitting magma slugs, spore pods and saucers. Jump the fire vents! Shoot the flying capsule for a SPREAD gun. Hit −1, pit −2. Armoured BUNKERS stop the screen until you blow them up. Each level ends at a boss gate: the final hit is +5. Most points after all 5 levels wins.',
    wins: 'Most points after the 5th boss falls.',
    init(m, S) {
      S.p = [0, 1, 2, 3].map(() => ({ pts: 0 }));
      this.load(m, S, 0);
    },
    // start level k: fresh geometry, enemies and boss; points carry over
    load(m, S, k) {
      jSetLevel(k); S.lv = k; S.lt = 0; S.trans = 2.6;
      S.cam = 0; S.b = []; S.eb = []; S.fx = []; S.items = []; S.spawnT = 2; S.droneT = 6; S.capT = 9; S.end = 0;
      S.tur = JTUR.map(([x, y, lock]) => ({ x, y, hp: lock ? 120 : 5, max: lock ? 120 : 5, lock: !!lock, cd: 1 + Math.random(), dead: false }));
      const G = jGeo(k);
      S.en = G.fixed.map(([kind, x, y]) => ({ k: kind, x, y, hp: 5, cd: R.range(1, 3), fixed: true }));
      S.vents = G.vents.map(([x, y], q) => ({ x, y, off: q * 1.3 }));
      S.boss = { hp: JLV.hp, max: JLV.hp, cd: 2.5, flash: 0, dmg: [0, 0, 0, 0], dead: false, rot: 0 };
      S.p = S.p.map((Q, i) => ({ x: 80 + i * 50, y: 600, vx: 0, vy: 0, on: true, face: 1, aim: { x: 1, y: 0 }, cd: 0, inv: 1.5, spread: 0, pts: Q.pts, prone: false, run: 0 }));
    },
    hurt(m, S, i, why) { const P = S.p[i]; if (P.inv > 0) return; P.pts = Math.max(0, P.pts - 1); P.inv = 2; P.vy = -300; P.on = false; P.vx = -160 * P.face; MGH.pop(why || '-1', P.x - S.cam, P.y - 70, '#ff6a6a', 20); if (!m.bot(i)) Sfx.bad(); },
    update(m, S, dt) {
      jSetLevel(S.lv);
      if (S.trans > 0) { S.trans -= dt; return; }
      if (S.end) { S.end -= dt; if (S.end <= 0) { if (S.lv < JLEVELS.length - 1) this.load(m, S, S.lv + 1); else m.finish(this.score(m, S)); } return; }
      S.lt += dt;
      // safety net (no visible timer): a level that somehow drags on past 4 minutes ends without the gate bonus
      if (S.lt > 240 && !S.boss.dead) { S.boss.dead = true; S.end = 2.5; S.timeUp = true; return; }
      const lead = Math.max(...S.p.map(P => P.x)), lockT = S.tur.find(T => T.lock && !T.dead); S.lockT = lockT; S.cam = clamp(Math.max(S.cam, lead - 700), 0, lockT ? Math.min(CAMMAX, lockT.x - 1000) : CAMMAX);
      // ---------------- players
      S.p.forEach((P, i) => {
        const a = m.axis(i); P.inv = Math.max(0, P.inv - dt); P.cd -= dt; P.spread = Math.max(0, P.spread - dt);
        P.prone = P.on && a.y > 0.55 && Math.abs(a.x) < 0.35;
        const tvx = P.prone ? 0 : (Math.abs(a.x) > 0.25 ? Math.sign(a.x) * 230 : 0);
        if (P.on) P.vx += (tvx - P.vx) * Math.min(1, dt * 14); else P.vx += (tvx - P.vx) * Math.min(1, dt * 4);
        if (Math.abs(a.x) > 0.25) P.face = Math.sign(a.x);
        P.aim = P.prone ? { x: P.face, y: 0 } : aim8(a.x, P.on && a.y > 0.3 ? 0 : a.y, P.face);
        if (m.pressed(i, 'a') && P.on) { P.vy = -640; P.on = false; if (!m.bot(i)) Sfx.tone(520, 0.05, 'triangle', 0.04, 300); }
        if (!m.held(i, 'a') && P.vy < -250) P.vy = -250;
        // walls: a higher ground segment blocks you until you jump onto it
        let nx = clamp(P.x + P.vx * dt, S.cam + 24, S.cam + 1256); const gyN = jGroundAt(nx + P.face * 10);
        if (gyN !== null && gyN < P.y - 4) nx = P.x;
        P.x = nx; P.run += Math.abs(P.vx) * dt;
        const py = P.y; P.vy += 1700 * dt; P.y += P.vy * dt; P.on = false;
        if (P.vy >= 0) { const gy = jGroundUnder(P.x, py); if (gy !== null && py <= gy + 1 && P.y >= gy) { P.y = gy; P.vy = 0; P.on = true; }
          if (!P.on && !(a.y > 0.55)) JPLAT.forEach(([x0, x1, y]) => { if (P.x > x0 && P.x < x1 && py <= y + 1 && P.y >= y) { P.y = y; P.vy = 0; P.on = true; } }); }
        if (P.y > 780) { P.pts = Math.max(0, P.pts - 2); MGH.pop('-2', P.x - S.cam, 640, '#ff6a6a', 20); const sx = S.cam + 140; P.x = sx; P.y = (jGroundAt(sx) || 600) - 200; P.vy = 0; P.inv = 2; }
        // fire
        if (m.held(i, 'b') && P.cd <= 0) { P.cd = 0.17; const ox = P.x + P.aim.x * 40, oy = P.prone ? P.y - 6 : P.y - 24 + P.aim.y * 38, an = Math.atan2(P.aim.y, P.aim.x);
          (P.spread > 0 ? [-0.22, 0, 0.22] : [0]).forEach(d => S.b.push({ x: ox, y: oy, vx: Math.cos(an + d) * 760, vy: Math.sin(an + d) * 760, o: i, t: 0 })); P.flash = 0.07; P.fx = ox; P.fy = oy; P.fan = an;
          if (!m.bot(i)) Sfx.tone(P.spread > 0 ? 900 : 1200, 0.03, 'square', 0.02, 700); }
      });
      // ---------------- spawns
      const nearBoss = S.cam >= CAMMAX - 40;
      S.spawnT -= dt; if (S.spawnT <= 0) { S.spawnT = nearBoss ? 3.2 : R.range(1.1, 1.9); const sx = S.cam + 1320, gy = jGroundAt(sx);
        const kind = R.pick(JLV.ground), mk = (x, y) => kind === 'leaper' ? { k: 'leaper', x, y, vx: -90, vy: 0, hp: 2, jt: R.range(0.8, 2) } : kind === 'boulder' ? { k: 'boulder', x, y, vx: -175, vy: 0, hp: 4, rot: 0 } : kind === 'slug' ? { k: 'slug', x, y, vx: -55, vy: 0, hp: 3, cd: R.range(2, 3.5) } : { k: 'bot', x, y, vx: -110, vy: 0, hp: 1, cd: R.range(1, 2.5) };
        if (gy !== null && sx < BOSSX - 40) S.en.push(mk(sx, gy));
        else if (nearBoss) S.en.push(mk(BOSSX - 30, 600)); }
      S.droneT -= dt; if (S.droneT <= 0) { const kind = R.pick(JLV.air); S.droneT = kind === 'saucer' ? R.range(6, 8) : R.range(3.5, 5.5); S.en.push(kind === 'saucer' ? { k: 'saucer', x: S.cam + 1320, y: R.range(180, 240), t: 0, hp: 3, cd: 2 } : { k: 'drone', x: S.cam + 1320, y0: R.range(230, 360), t: 0, hp: 2, cd: 1.5 }); }
      S.capT -= dt; if (S.capT <= 0) { S.capT = 16; S.en.push({ k: 'cap', x: S.cam - 30, y0: 190, t: 0, hp: 1 }); }
      const near = (x, y) => { let best = null, bd = 1e9; S.p.forEach(P => { const d = Math.hypot(P.x - x, P.y - 30 - y); if (d < bd) { bd = d; best = P; } }); return { P: best, d: bd }; };
      const shoot = (x, y, tx, ty, sp, spread = [0]) => { const an = Math.atan2(ty - y, tx - x); spread.forEach(d => S.eb.push({ x, y, vx: Math.cos(an + d) * sp, vy: Math.sin(an + d) * sp, t: 0 })); };
      S.en.forEach(E => {
        if (E.k === 'bot') { E.x += E.vx * dt; const gy = jGroundUnder(E.x, E.y); E.vy += 1700 * dt; const py = E.y; E.y += E.vy * dt; if (gy !== null && py <= gy + 1 && E.y >= gy) { E.y = gy; E.vy = 0; } if (E.y > 800) E.dead = true;
          const gN = jGroundAt(E.x - 12); if (gN !== null && gN < E.y - 4) { E.vy = -560; }
          E.cd -= dt; if (E.cd <= 0 && E.x < S.cam + 1260) { E.cd = R.range(2, 3.2); const n = near(E.x, E.y - 30); if (n.P && n.d < 800) shoot(E.x - 36, E.y - 12, n.P.x, n.P.y - 30, 300); } }
        if (E.k === 'drone') { E.t += dt; E.x -= 130 * dt; E.y = E.y0 + Math.sin(E.t * 2.2) * 50; E.cd -= dt; if (E.cd <= 0) { E.cd = 2.4; const n = near(E.x, E.y); if (n.P && n.d < 700) shoot(E.x, E.y + 10, n.P.x, n.P.y - 30, 260); } if (E.x < S.cam - 60) E.dead = true; }
        if (E.k === 'cap') { E.t += dt; E.x += 170 * dt; E.y = E.y0 + Math.sin(E.t * 3) * 30; if (E.x > S.cam + 1340) E.dead = true; }
        const onScr = E.x < S.cam + 1270 && E.x > S.cam - 20;
        // walkers that obey gravity and ground: leapers, boulders, slugs
        if (E.k === 'leaper' || E.k === 'boulder' || E.k === 'slug' || E.k === 'slugling') {
          const py = E.y; E.vy = (E.vy || 0) + 1700 * dt; E.x += E.vx * dt; E.y += E.vy * dt; const gy = jGroundUnder(E.x, py); E.air = true;
          if (gy !== null && py <= gy + 1 && E.y >= gy) { E.y = gy; E.vy = 0; E.air = false; if (E.k === 'leaper' && Math.abs(E.vx) > 100) E.vx = -90; }
          if (E.y > 800) E.dead = true;
          const gN = jGroundAt(E.x + Math.sign(E.vx || -1) * 14); if (!E.air && gN !== null && gN < E.y - 4) E.vy = E.k === 'boulder' ? -520 : -560;
          if (E.k === 'boulder') E.rot = (E.rot || 0) + E.vx * dt / 22;
          if (E.k === 'leaper' && !E.air && onScr) { E.jt -= dt; const n = near(E.x, E.y - 20); if (E.jt <= 0 && n.P && Math.abs(n.P.x - E.x) < 520) { E.jt = R.range(1.6, 2.8); E.vy = -640; E.vx = clamp((n.P.x - E.x) * 1.1, -330, 330); E.air = true; } }
          if (E.k === 'slug' && onScr) { E.cd -= dt; if (E.cd <= 0) { E.cd = R.range(2.6, 3.8); const n = near(E.x, E.y - 20); if (n.P && n.d < 700) { const T = 1.0, vx = (n.P.x - E.x) / T, vy = (n.P.y - 20 - (E.y - 20)) / T - 0.5 * 900 * T; S.eb.push({ x: E.x, y: E.y - 24, vx, vy, t: 0, g: 900, blob: true }); } } } }
        if (E.k === 'mortar' && onScr) { const n = near(E.x, E.y - 30); if (n.P) E.ang = Math.atan2(-1, (n.P.x - E.x) / 400); E.cd -= dt; if (E.cd <= 0 && n.P) { E.cd = R.range(2.4, 3.4); const T = 1.3, vx = (n.P.x - E.x) / T, vy = (n.P.y - 10 - (E.y - 50)) / T - 0.5 * 900 * T; S.eb.push({ x: E.x, y: E.y - 50, vx, vy, t: 0, g: 900, shell: true }); if (!Settings.test) Sfx.tone(160, 0.08, 'square', 0.03, 90); } }
        if (E.k === 'pod' && onScr) { E.cd -= dt; if (E.cd <= 0) { E.cd = R.range(2.8, 3.8); S.en.push({ k: 'spore', x: E.x, y: E.y - 44, hp: 1, t: 0 }); } }
        if (E.k === 'spore') { E.t += dt; const n = near(E.x, E.y); if (n.P) { const dx = n.P.x - E.x, dy = n.P.y - 30 - E.y, d = Math.hypot(dx, dy) || 1; E.x += dx / d * 95 * dt; E.y += dy / d * 95 * dt + Math.sin(E.t * 4) * 20 * dt; } if (E.t > 7) E.dead = true; }
        if (E.k === 'saucer') { E.t += dt; const n = near(E.x, E.y); if (E.t < 11 && n.P) E.x += clamp(n.P.x - E.x, -150, 150) * dt * 1.2; else E.x -= 220 * dt; E.y += Math.sin(E.t * 2) * 15 * dt; E.cd -= dt;
          if (E.cd <= 0 && n.P && Math.abs(n.P.x - E.x) < 40) { E.cd = 1.7; S.eb.push({ x: E.x, y: E.y + 10, vx: 0, vy: 330, t: 0 }); } if (E.x < S.cam - 60) E.dead = true; }
        if (E.x < S.cam - 120) E.dead = true;
      });
      S.tur.forEach(T => { if (T.dead || T.x < S.cam - 40 || T.x > S.cam + 1280) return; const n = near(T.x, T.y - 30); T.ang = Math.atan2(n.P.y - 30 - (T.y - 30), n.P.x - T.x); T.cd -= dt; if (T.cd <= 0) { T.cd = 1.8; shoot(T.x + Math.cos(T.ang) * 26, T.y - 30 + Math.sin(T.ang) * 26, n.P.x, n.P.y - 30, 320); } });
      const B = S.boss; B.flash = Math.max(0, B.flash - dt);
      if (nearBoss && !B.dead) { B.cd -= dt; B.rot += dt; if (B.cd <= 0) { const n = near(BOSSX + 40, 545), f = JLV.fire, bx = BOSSX + 20, by = 545;
        if (f === 'spread') { B.cd = 2.1; shoot(bx, by, n.P.x, n.P.y - 30, 280, [-0.25, 0, 0.25]); }
        else if (f === 'boulders') { B.cd = 2.6; S.en.push({ k: 'boulder', x: BOSSX - 60, y: 600, vx: -200, vy: -200, hp: 4, rot: 0 }); shoot(bx, by - 60, n.P.x, n.P.y - 30, 300); }
        else if (f === 'arcs') { B.cd = 2.6; [0.9, 1.2, 1.5].forEach(T => { const vx = (n.P.x - bx + (T - 1.2) * 160) / T, vy = (n.P.y - 10 - by) / T - 0.5 * 900 * T; S.eb.push({ x: bx, y: by - 40, vx, vy, t: 0, g: 900, shell: true }); }); }
        else if (f === 'ring') { B.cd = 2.3; for (let q = 0; q < 10; q++) { const a = q / 10 * Math.PI * 2 + B.rot; S.eb.push({ x: bx, y: by, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, t: 0 }); } }
        else { B.cd = 2.8; S.en.push({ k: 'spore', x: bx - 40, y: by - 60, hp: 1, t: 0 }, { k: 'spore', x: bx - 40, y: by + 20, hp: 1, t: 0 }); shoot(bx, by, n.P.x, n.P.y - 30, 280, [-0.15, 0.15]); } } }
      // fire vents burn anyone standing in the column
      S.vents.forEach(V => { if (jVentPh(V, m.t) !== 'on') return; S.p.forEach((P, i) => { if (Math.abs(P.x - V.x) < 20 && P.y > V.y - 140 && P.y <= V.y + 2) this.hurt(m, S, i, '🔥 -1'); }); });
      // ---------------- bullets
      S.b.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt;
        const award = (pts, x, y) => { S.p[b.o].pts += pts; MGH.pop(`+${pts}`, x - S.cam, y - 40, m.players[b.o].color, 18); };
        for (const E of S.en) { if (E.dead) continue; const hb = JHB[E.k] || [20, 18, 0], ey = jCY(E); if (Math.abs(b.x - E.x) < hb[0] && Math.abs(b.y - ey) < hb[1]) { b.dead = true; E.hp--; S.fx.push({ k: 'hit', x: b.x, y: b.y, t: 0, life: 0.18 }); if (E.hp <= 0) { E.dead = true; MGH.burst(E.x - S.cam, ey, ['#ffd84a', '#ff7a2a', '#fff'], 12); jBoom(S, E.x, ey, E.k === 'spore' ? 18 : E.k === 'bot' ? 30 : 36);
              if (E.k === 'cap') S.items.push({ x: E.x, y: E.y, vy: -200 }); else if (JPTS[E.k]) award(JPTS[E.k], E.x, ey);
              if (E.k === 'slug') [-1, 1].forEach(d => S.en.push({ k: 'slugling', x: E.x + d * 16, y: E.y, vx: d < 0 ? -120 : -40, vy: -300, hp: 1 }));
              if (!Settings.test) Sfx.pop(); } break; } }
        if (!b.dead) for (const T of S.tur) { if (T.dead) continue; if (Math.abs(b.x - T.x) < (T.lock ? 32 : 22) && b.y > T.y - (T.lock ? 70 : 50) && b.y < T.y) { b.dead = true; T.hp--; S.fx.push({ k: 'hit', x: b.x, y: b.y, t: 0, life: 0.18 }); if (T.hp <= 0) { T.dead = true; award(3, T.x, T.y - 30); jBoom(S, T.x, T.y - 30, T.lock ? 80 : 50); MGH.burst(T.x - S.cam, T.y - 30, ['#ffd84a', '#ff5a2a', '#888'], 16); Sfx.boom(); } break; } }
        if (!b.dead && nearBoss && !B.dead && b.x > BOSSX - 10 && b.x < BOSSX + 60 && Math.abs(b.y - 545) < 40) { b.dead = true; B.hp--; B.flash = 0.08; B.dmg[b.o]++; S.fx.push({ k: 'hit', x: b.x, y: b.y, t: 0, life: 0.18 });
          if (B.hp <= 0) { B.dead = true; S.p[b.o].pts += 5; MGH.pop('GATE DOWN! +5', BOSSX - S.cam, 400, m.players[b.o].color, 28); S.p.forEach((P, j) => { const bonus = Math.floor(B.dmg[j] / 40); if (bonus) P.pts += bonus; }); MGH.burst(BOSSX + 20 - S.cam, 545, ['#ffd84a', '#ff5a2a', '#fff'], 50, { speed: 400 }); Sfx.boom(); MGH.shake && MGH.shake(12); S.end = 2.5; for (let q = 0; q < 6; q++) jBoom(S, BOSSX + 20 + (q - 3) * 30, 545 - q * 50, 90, q * 0.18); } }
        if (b.t > 1.4 || b.y < 40 || b.y > 720) b.dead = true; });
      S.eb.forEach(b => { if (b.g) b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt;
        if (b.g && b.vy > 0) { const gy = jGroundUnder(b.x, b.y - b.vy * dt - 2); if ((gy !== null && b.y >= gy) || b.y > 700) { b.dead = true; if (b.shell) { jBoom(S, b.x, Math.min(b.y, gy || 700) - 8, 46); S.p.forEach((P, i) => { if (Math.abs(P.x - b.x) < 48 && Math.abs(P.y - (gy || 700)) < 40) this.hurt(m, S, i, '💥 -1'); }); if (!Settings.test) Sfx.thud(); } return; } }
        S.p.forEach((P, i) => { if (b.dead || P.inv > 0) return; const top = P.prone ? P.y - 20 : P.y - 52; if (Math.abs(b.x - P.x) < 14 && b.y > top && b.y < P.y) { b.dead = true; S.fx.push({ k: 'hit', x: b.x, y: b.y, t: 0, life: 0.2, c: 1 }); this.hurt(m, S, i); } });
        if (b.t > 4) b.dead = true; });
      S.en.forEach(E => { if (E.dead || !JTOUCH.has(E.k)) return; const hb = JHB[E.k], cy = jCY(E); S.p.forEach((P, i) => { if (E.dead || P.inv > 0) return; if (Math.abs(P.x - E.x) < hb[0] + 8 && Math.abs(P.y - 26 - cy) < hb[1] + 24) { this.hurt(m, S, i); if (E.k === 'spore') { E.dead = true; jBoom(S, E.x, E.y, 18); } } }); });
      S.items.forEach(it => { it.vy += 900 * dt; it.y += it.vy * dt; const gy = jGroundUnder(it.x, it.y - 10); if (gy !== null && it.y >= gy) { it.y = gy; it.vy = 0; }
        S.p.forEach((P, i) => { if (!it.dead && Math.abs(P.x - it.x) < 30 && Math.abs(P.y - it.y) < 50) { it.dead = true; P.spread = 12; MGH.pop('SPREAD GUN!', P.x - S.cam, P.y - 80, m.players[i].color, 20); Sfx.star(); } }); });
      S.p.forEach(P => { P.flash = Math.max(0, (P.flash || 0) - dt); }); S.fx.forEach(f => { f.t += dt; }); S.fx = S.fx.filter(f => f.t < f.life + (f.delay || 0));
      S.b = S.b.filter(b => !b.dead); S.eb = S.eb.filter(b => !b.dead); S.en = S.en.filter(E => !E.dead); S.items = S.items.filter(it => !it.dead && it.y < 800);
    },
    bot(m, S, i) {
      const v = m.vin[i], P = S.p[i]; v.a = false; v.b = false; v.ax = 0; v.ay = 0; if (S.end || S.trans > 0) return;
      const targets = S.en.filter(E => E.x > S.cam && E.x < S.cam + 1280).map(E => ({ x: E.x, y: jCY(E) }))
        .concat(S.tur.filter(T => !T.dead && T.x > S.cam && T.x < S.cam + 1280).map(T => ({ x: T.x, y: T.y - 30 })));
      if (S.cam >= CAMMAX - 40 && !S.boss.dead) targets.push({ x: BOSSX + 20, y: 545 });
      let tg = null, bd = 1e9; targets.forEach(T => { const d = Math.hypot(T.x - P.x, T.y - (P.y - 34)); if (d < bd) { bd = d; tg = T; } });
      // keep moving right with the pack
      const want = Math.min(S.cam + 760 + i * 40, BOSSX - 260); v.ax = P.x < want - 20 ? 1 : P.x > want + 60 ? -1 : 0;
      // hazards ahead: pits, walls, incoming bullets
      const ahead = jGroundAt(P.x + 46), here = jGroundAt(P.x);
      if (P.on && v.ax > 0 && (ahead === null || (ahead < P.y - 4))) v.a = true;
      if (P.on && S.eb.some(b => Math.abs(b.y - (P.y - 30)) < 26 && (b.x - P.x) * Math.sign(-b.vx) < 0 && Math.abs(b.x - P.x) < 110)) v.a = true;
      if (here === null && !P.on) v.ax = 1;
      if (tg && bd < 900) { const dx = tg.x - P.x, dy = tg.y - (P.y - 34);
        if (dx < -40 && v.ax >= 0 && P.on && jGroundAt(P.x - 40) !== null) v.ax = -1;
        if (dy < -Math.abs(dx) * 0.45) v.ay = -1;
        if (dy < -22 && P.on && Math.random() < 0.06) v.a = true; // target up on a step: jump-shoot
        v.b = true; }
      // hop over boulders, slugs and leapers coming at you; wait for fire vents to die down
      if (P.on && S.en.some(E => (E.k === 'boulder' || E.k === 'slugling' || E.k === 'slug') && E.x > P.x && E.x - P.x < 110 && Math.abs(E.y - P.y) < 30)) v.a = true;
      const vent = S.vents.find(V => V.x > P.x - 10 && V.x - P.x < 90 && Math.abs(V.y - P.y) < 10); if (vent && jVentPh(vent, m.t) !== 'off' && v.ax > 0) v.ax = 0;
      if (P.on && Math.random() < 0.004) v.a = true;
      if (!P.on) v.a = P.vy < 0; else if (v.a && m.prev[i].a) v.a = false;
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { return `⭐ ${S.p[i].pts} · L${(S.lv || 0) + 1}${S.p[i].spread > 0 ? ' · S' : ''}`; },
    draw(m, S, g) {
      jSetLevel(S.lv || 0);
      const t = m.t, cam = S.cam;
      jBackground(g, cam, t);
      g.save(); g.translate(-cam, 0);
      jWater(g, cam, t);
      JGROUND.forEach(([a, b, y]) => { if (b < cam - 10 || a > cam + 1290) return; jGround(g, a, b, y, cam, t); });
      JPLAT.forEach(([a, b, y]) => { if (b < cam || a > cam + 1280) return; jPlatform(g, a, b, y, t); });
      // turrets
      S.tur.forEach(T => { if (T.x < cam - 60 || T.x > cam + 1340) return; if (T.dead) { for (let k = -1; k <= 1; k++) { g.fillStyle = '#b8a070'; g.beginPath(); g.ellipse(T.x + k * 16, T.y - 6, 9, 6, 0, 0, 7); g.fill(); } g.fillStyle = '#3a3c42'; g.beginPath(); g.moveTo(T.x - 14, T.y - 10); g.lineTo(T.x - 6, T.y - 22); g.lineTo(T.x + 4, T.y - 14); g.lineTo(T.x + 14, T.y - 20); g.lineTo(T.x + 12, T.y - 10); g.fill(); for (let k = 0; k < 3; k++) { const q = ((t * 0.6 + k / 3) % 1); g.fillStyle = `rgba(90,90,90,${0.5 * (1 - q)})`; g.beginPath(); g.arc(T.x + Math.sin(q * 5 + k) * 6, T.y - 24 - q * 40, 6 + q * 10, 0, 7); g.fill(); } return; }
        const lg = (x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, k) => q.addColorStop(k / (st.length - 1), c)); return q; };
        const bags = (cx, by, w) => { for (let r = 0; r < 2; r++) for (let k = -w; k <= w; k++) { const bx = cx + k * 16 + (r ? 8 : 0); if (r && k === w) continue; g.fillStyle = lg(0, by - 12 - r * 11, 0, by - r * 11, ['#d8c48a', '#a8905a']); g.beginPath(); g.ellipse(bx, by - 6 - r * 11, 9, 6.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,70,40,0.6)'; g.lineWidth = 1; g.stroke(); } };
        if (T.lock) { // concrete bunker with a camo net and a gun slit
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(T.x, T.y, 52, 8, 0, 0, 7); g.fill();
          g.fillStyle = lg(0, T.y - 58, 0, T.y, ['#8a8f84', '#5f6458']); g.beginPath(); g.moveTo(T.x - 44, T.y); g.lineTo(T.x - 36, T.y - 52); g.quadraticCurveTo(T.x, T.y - 66, T.x + 36, T.y - 52); g.lineTo(T.x + 44, T.y); g.closePath(); g.fill();
          g.fillStyle = 'rgba(60,90,40,0.75)'; for (let q = 0; q < 7; q++) { g.beginPath(); g.ellipse(T.x - 34 + q * 11, T.y - 54 + Math.sin(q * 2.3) * 4, 9, 5, q, 0, 7); g.fill(); }
          g.fillStyle = '#1a1c18'; g.beginPath(); g.roundRect(T.x - 22, T.y - 36, 44, 9, 4); g.fill(); g.fillStyle = 'rgba(255,80,40,' + (0.4 + 0.4 * Math.sin(t * 6)) + ')'; g.fillRect(T.x - 18, T.y - 33, 36, 3);
          bags(T.x, T.y, 2);
          g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.roundRect(T.x - 32, T.y - 82, 64, 8, 4); g.fill(); g.fillStyle = '#ffb030'; g.beginPath(); g.roundRect(T.x - 32, T.y - 82, 64 * T.hp / T.max, 8, 4); g.fill(); }
        else { bags(T.x, T.y, 1); }
        // swivel turret: armoured dome on the sandbags
        const ty = T.lock ? T.y - 58 : T.y - 20;
        g.save(); g.translate(T.x, ty); g.rotate(T.ang || Math.PI); g.fillStyle = lg(0, -6, 0, 6, ['#5a5e68', '#2a2c34']); g.beginPath(); g.roundRect(4, -5, 32, 10, 3); g.fill(); g.fillStyle = '#1a1a22'; g.fillRect(32, -6, 7, 12); g.restore();
        g.fillStyle = lg(T.x - 18, ty - 18, T.x + 18, ty, ['#a8b0bc', '#5a6270']); g.beginPath(); g.arc(T.x, ty, 18, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = '#3a404a'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#3a404a'; for (let q = -2; q <= 2; q++) { g.beginPath(); g.arc(T.x + q * 7, ty - 2, 1.4, 0, 7); g.fill(); }
        MGH.glow(g, T.x, ty - 10, 10, 'rgba(255,60,60,0.6)'); g.fillStyle = '#ff3a3a'; g.beginPath(); g.arc(T.x, ty - 10, 3.5, 0, 7); g.fill(); });
      // fortress gate
      if (cam > BOSSX - 1400) jGate(g, S.boss, t);
      // enemies
      S.en.forEach(E => { if (E.k === 'bot') { const x = E.x, y = E.y, st = Math.sin(t * 12 + x) * 4;
          Char.npc(g, x, y - 20 * 1.15, 20, 'trooper', { mood: 'determined', t: t + x * 0.003, walk: Math.abs(E.vx) > 5 ? 1 : 0, look: { x: -1, y: 0 }, noShadow: true, hold: (q, h) => Char.gun(q, h, '#5a4a3a') }); }
        else if (E.k === 'drone') jDrone(g, E, t);
        else if (E.k === 'leaper') jLeaper(g, E, t);
        else if (E.k === 'boulder') jBoulder(g, E, t);
        else if (E.k === 'mortar') jMortar(g, E, t);
        else if (E.k === 'slug' || E.k === 'slugling') jSlug(g, E, t);
        else if (E.k === 'pod') jPod(g, E, t);
        else if (E.k === 'spore') jSpore(g, E, t);
        else if (E.k === 'saucer') jSaucer(g, E, t);
        else jCapsule(g, E, t); });
      S.vents.forEach(V => { if (V.x > cam - 40 && V.x < cam + 1320) jVent(g, V, t); });
      S.items.forEach(it => jMedal(g, it, t));
      // players
      S.p.forEach((P, i) => { if (P.inv > 0 && Math.sin(t * 30) > 0.3) return; const col = m.players[i].color;
        P.pst = (P.pst || 0) + ((P.prone ? 1 : 0) - (P.pst || 0)) * 0.3;
        if (P.pst > 0.05) { // going prone: the commando drops flat on the belly, elbows planted, rifle pointed ahead
          const e = P.pst, r0 = 23, gc = P.spread > 0 ? '#c8a020' : '#4a5a3a', fire = P.cd > 0.08;
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(P.x, P.y, 26 + 20 * e, 5, 0, 0, 7); g.fill();
          g.save(); g.translate(P.x, P.y); g.scale(P.face > 0 ? -1 : 1, 1); g.translate(r0 * 0.55 * e, -r0 * 0.6 * e); g.rotate(-1.48 * e);
          hero(g, m, i, 0, 0, r0, P.inv > 0 ? 'hurt' : 'determined', { look: { x: -0.3, y: -1 }, noShadow: true, t: t, hands: { n: { x: 0.3, y: -2.6 - (fire ? 0.15 : 0), d: 270, o: false, m: false }, f: { x: 0.6, y: -2.1, d: 270, o: false, m: false } },
            hold: (q, h) => Char.gun(q, h, gc, P.spread > 0), feet: [{ x: -0.2, lift: 0.05, tip: 0.5 * e }, { x: 0.3, lift: 0.05, tip: 0.5 * e }] });
          g.restore(); }
        else { const ph = Math.atan2(P.aim.y, Math.abs(P.aim.x) < 0.01 ? 0.0001 : Math.abs(P.aim.x)), c = Math.cos(ph), sn = Math.sin(ph), gc = P.spread > 0 ? '#c8a020' : '#4a5a3a';
          hero(g, m, i, P.x, P.y, 23, P.inv > 0 ? 'hurt' : 'determined', { look: { x: P.face, y: P.aim.y }, noShadow: true, walk: P.on && Math.abs(P.vx) > 30 ? 1 : 0, t: P.run / 60,
            hands: { n: { x: -1.15 * c, y: -0.69 + 1.15 * sn, d: 180, o: false, m: false }, f: { x: -0.72 * c, y: -0.52 + 0.72 * sn, d: 175, o: false, m: false } },
            hold: (q, h) => { q.rotate(-ph); Char.gun(q, h, gc, P.spread > 0); } }); } });
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      S.b.forEach(b => { const sp = Math.hypot(b.vx, b.vy), ux = b.vx / sp, uy = b.vy / sp; g.strokeStyle = m.players[b.o].color; g.globalAlpha = 0.55; g.lineWidth = 6; g.beginPath(); g.moveTo(b.x - ux * 22, b.y - uy * 22); g.lineTo(b.x, b.y); g.stroke(); g.globalAlpha = 1; g.strokeStyle = '#fffbe0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(b.x - ux * 12, b.y - uy * 12); g.lineTo(b.x, b.y); g.stroke(); });
      S.eb.forEach(b => { if (b.shell) { MGH.glow(g, b.x, b.y, 14, 'rgba(255,200,80,0.5)'); g.fillStyle = '#3a3a3a'; g.beginPath(); g.arc(b.x, b.y, 6, 0, 7); g.fill(); g.fillStyle = '#ff6a2a'; g.beginPath(); g.arc(b.x - 2, b.y - 2, 2, 0, 7); g.fill(); return; }
        if (b.blob) { MGH.glow(g, b.x, b.y, 16, JLV.id === 'hive' ? 'rgba(120,255,180,0.7)' : 'rgba(255,140,30,0.8)'); g.fillStyle = JLV.id === 'hive' ? '#9affc8' : '#ffb040'; g.beginPath(); g.arc(b.x, b.y, 5, 0, 7); g.fill(); return; }
        MGH.glow(g, b.x, b.y, 16, 'rgba(255,90,40,0.8)'); g.fillStyle = '#ffd0a0'; g.beginPath(); g.arc(b.x, b.y, 3.5, 0, 7); g.fill(); });
      S.p.forEach(P => { if (!(P.flash > 0)) return; const k = P.flash / 0.07; MGH.glow(g, P.fx, P.fy, 22 * k + 6, 'rgba(255,230,140,0.95)'); g.fillStyle = `rgba(255,250,210,${k})`; g.save(); g.translate(P.fx, P.fy); g.rotate(P.fan); g.beginPath(); g.moveTo(0, -5); g.lineTo(18 * k + 6, 0); g.lineTo(0, 5); g.fill(); g.restore(); });
      g.restore();
      jFx(g, S);
      g.restore();
      S.p.forEach((P, i) => { const x = clamp(P.x - cam, 30, 1250); MGH.text(g, m.players[i].name, x, P.y - (P.prone ? 34 : 88), 13, m.players[i].color, 'center', 'bold'); });
      if (S.lockT && S.lockT.x - cam < 1300 && S.cam >= S.lockT.x - 1010) { const a = 0.6 + 0.4 * Math.sin(t * 6); g.globalAlpha = a; MGH.text(g, '💥 DESTROY THE BUNKER TO MOVE ON!', 640, 110, 24, '#ffe680', 'center', 'bold'); g.globalAlpha = 1; }
      if (S.end) MGH.text(g, S.timeUp ? 'MOVING ON…' : `${JLV.boss} DESTROYED!`, 640, 330, 46, '#ffe680', 'center', 'bold');
      // level banner (top-left) and the level title card
      g.fillStyle = 'rgba(0,0,0,0.45)'; MGH.rr(g, 14, 50, 250, 30, 12); g.fill(); MGH.text(g, `LEVEL ${S.lv + 1}/5 · ${JLV.name}`, 26, 71, 15, '#ffe680', 'left', 'bold');
      if (S.trans > 0) { const a = Math.min(1, S.trans / 0.4, (2.6 - S.trans) / 0.3 + 0.2); g.fillStyle = `rgba(10,8,20,${0.72 * a})`; g.fillRect(0, 40, 1280, 680); g.globalAlpha = a;
        MGH.text(g, `LEVEL ${S.lv + 1}`, 640, 300, 40, '#ffe680', 'center', 'bold'); MGH.text(g, JLV.name.toUpperCase(), 640, 370, 60, '#ffffff', 'center', 'bold');
        MGH.text(g, ['Troopers, drones and wall turrets', 'Leaping lizards, rolling boulders, mortars', 'Mortar penguins, snowballs, ice drones', 'Magma slugs split in two · jump the fire vents!', 'Spore pods, saucers and alien leapers'][S.lv], 640, 420, 22, '#c8e8ff', 'center', 'bold');
        MGH.text(g, S.p.map((P, j) => `${m.players[j].name} ⭐${P.pts}`).join('   '), 640, 480, 18, '#ffd8a0', 'center', 'bold'); g.globalAlpha = 1; }
    },
  });

  // ====================================================================== ISLAND DASH
  const ILEN = 11000, IGY = 138, ICP = 800;
  const ICOURSE = (() => { const r = rng(42), c = { pits: [], rocks: [], fires: [], snails: [], birds: [], fruit: [], eggs: [] }; let x = 500;
    while (x < ILEN - 300) { const k = r();
      if (k < 0.22) c.pits.push([x, 80 + Math.floor(r() * 36)]);
      else if (k < 0.42) c.rocks.push(x);
      else if (k < 0.55) c.fires.push(x);
      else if (k < 0.7) c.snails.push(x);
      else if (k < 0.82) c.birds.push(x);
      else c.eggs.length < 6 && x > 1200 ? c.eggs.push(x) : c.rocks.push(x);
      c.fruit.push({ x: x + 110 + r() * 60, h: r() < 0.4 ? 70 : 26 });
      x += 230 + r() * 170; }
    return c; })();
  const iPit = x => ICOURSE.pits.some(([a, w]) => x > a && x < a + w);
  const FRUITS = ['🍌', '🍎', '🍉', '🍍', '🍇'];

  MG.def({
    id: 'islanddash', name: 'Island Dash', type: 'Race', controls: 'Run · A jump (hold = higher) · B throw axe', dur: 0,
    rows: [['stick', 'Run left / right'], ['a', 'Jump — hold for a higher jump'], ['b', 'Throw your stone axe at snails and birds']],
    how: 'Race across the island! Your ENERGY bar drains all the time — grab fruit to keep it up, or you collapse and restart from the last flag. Jump the rocks (tripping costs energy), campfires and pits, and throw your axe (B) at snails and birds — touching them sends you back to the flag. Grab a glowing SKATEBOARD from the ground: faster, and it takes one hit for you. First to the finish wins!',
    wins: 'First to the finish line.',
    init(m, S) { S.done = 0; S.t = 0; S.p = [0, 1, 2, 3].map(() => this.fresh()); },
    // a proper little skateboard: kicktail deck with grip tape and a painted stripe, metal trucks, spinning wheels
    skate(g, x, y, sc, spin, k = 0) {
      g.save(); g.translate(x, y); g.scale(sc, sc); const deck = ['#e8603a', '#3a9ae8', '#9a5ae8', '#3ac87a'][k % 4];
      g.fillStyle = '#9aa0aa'; g.fillRect(-15, 1, 6, 4); g.fillRect(9, 1, 6, 4);
      for (const wx of [-12, 12]) { g.fillStyle = '#f4ead0'; g.beginPath(); g.arc(wx, 7, 4.2, 0, 7); g.fill(); g.strokeStyle = '#b8a880'; g.lineWidth = 1; g.stroke(); g.save(); g.translate(wx, 7); g.rotate(spin); g.strokeStyle = '#8a7a5a'; g.beginPath(); g.moveTo(-2.5, 0); g.lineTo(2.5, 0); g.stroke(); g.restore(); }
      g.fillStyle = deck; g.beginPath(); g.moveTo(-19, -1); g.quadraticCurveTo(-24, -1, -25, -5); g.quadraticCurveTo(-20, -3, -17, -3); g.lineTo(17, -3); g.quadraticCurveTo(20, -3, 25, -5); g.quadraticCurveTo(24, -1, 19, 1.5); g.lineTo(-19, 1.5); g.closePath(); g.fill();
      g.fillStyle = '#26262e'; g.fillRect(-16, -3.6, 32, 1.6); g.fillStyle = '#fff4c0'; g.fillRect(-6, -1.4, 12, 1.6); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-17, 0, 34, 0.8);
      g.restore(); },
    fresh() { return { x: 60, y: IGY, vy: 0, on: true, vx: 0, en: 12, cp: 60, fin: 0, trip: 0, hurt: 0, down: 0, axe: null, acd: 0, board: false, best: 60, eaten: new Set(), killed: new Set(), eggs: new Set(), face: 1, run: 0 }; },
    reset(P, why) { P.err = {}; P.x = P.cp; P.y = IGY; P.vy = 0; P.vx = 0; P.on = true; P.hurt = 0.9; P.board = false; P.axe = null; if (why === 'collapse') P.en = 8; },
    update(m, S, dt) {
      S.t += dt;
      if (!S.over && (S.t > 170 || S.done >= 4 || (S.endT && S.t > S.endT))) { S.over = true; m.finish(this.score(m, S)); return; }
      if (S.over) return;
      S.p.forEach((P, i) => {
        if (P.fin) return; const a = m.axis(i);
        if (P.down > 0) { P.down -= dt; if (P.down <= 0) this.reset(P, 'collapse'); return; }
        if (P.hurt > 0) { P.hurt -= dt; return; }
        P.en -= dt / 1.7; if (P.en <= 0) { P.en = 0; P.down = 1.4; if (!m.bot(i)) Sfx.bad(); MGH.pop('OUT OF ENERGY!', 300, 40 + i * 170 + 60, '#ff5a5a', 20); return; }
        P.trip = Math.max(0, P.trip - dt); P.acd -= dt;
        const top = P.board ? 330 : 250, want = P.board ? Math.max(0.55, a.x > 0.25 ? 1 : a.x < -0.25 ? 0.55 : 0.75) * top : (Math.abs(a.x) > 0.25 ? Math.sign(a.x) * top : 0);
        P.vx += ((P.trip > 0 ? 0 : want) - P.vx) * Math.min(1, dt * (P.on ? 6 : 3));
        if (Math.abs(a.x) > 0.25) P.face = Math.sign(a.x);
        if (m.pressed(i, 'a') && P.on) { P.vy = -600; P.on = false; if (!m.bot(i)) Sfx.tone(560, 0.05, 'triangle', 0.04, 320); }
        if (!m.held(i, 'a') && P.vy < -260) P.vy = -260;
        P.x = Math.max(20, P.x + P.vx * dt); P.run += Math.abs(P.vx) * dt; P.best = Math.max(P.best, P.x);
        P.vy += 1600 * dt; const py = P.y; P.y += P.vy * dt;
        if (P.y >= IGY && py <= IGY + 2 && !iPit(P.x)) { P.y = IGY; P.vy = 0; P.on = true; } else if (P.y > IGY + 2) P.on = false;
        if (P.on && iPit(P.x)) P.on = false;
        if (P.y > IGY + 80) { if (!m.bot(i)) Sfx.bad(); this.reset(P); return; }
        // checkpoints, finish
        const cp = Math.floor(P.x / ICP) * ICP + 60; if (cp > P.cp && !iPit(cp)) P.cp = cp;
        if (P.x >= ILEN) { S.done++; P.fin = S.done; P.ft = S.t; Sfx.star(); MGH.pop(`🏁 ${ORD[P.fin - 1]}!`, 640, 40 + i * 170 + 70, m.players[i].color, 30); if (S.done === 1) S.endT = S.t + 20; return; }
        // axe
        if (m.pressed(i, 'b') && !P.axe && P.acd <= 0) { P.axe = { x: P.x + 16 * P.face, y: P.y - 30, vx: 480 * P.face + P.vx * 0.6, vy: -200, t: 0 }; P.acd = 0.35; if (!m.bot(i)) Sfx.whoosh(); }
        if (P.axe) { const A = P.axe; A.t += dt; A.x += A.vx * dt; A.vy += 900 * dt; A.y += A.vy * dt; if (A.y > IGY + 10 || A.t > 1.2) P.axe = null;
          else { ICOURSE.snails.forEach((sx, k) => { if (P.killed.has('s' + k)) return; const x = this.snailX(sx, S.t); if (Math.abs(A.x - x) < 22 && A.y > IGY - 30) { P.killed.add('s' + k); P.axe = null; if (!m.bot(i)) Sfx.pop(); } });
            if (P.axe) ICOURSE.birds.forEach((bx, k) => { if (P.killed.has('b' + k)) return; const b = this.birdPos(bx, P); if (b && Math.abs(A.x - b.x) < 24 && Math.abs(A.y - b.y) < 20) { P.killed.add('b' + k); P.axe = null; if (!m.bot(i)) Sfx.pop(); } }); } }
        // things on the course
        const hit = why => { if (P.board) { P.board = false; P.hurt = 0.4; MGH.pop('board lost!', clamp(P.x - clamp(P.x - 300, 0, ILEN + 200 - 1280), 0, 1280), 40 + i * 170 + 70, '#fff', 16); if (!m.bot(i)) Sfx.thud(); return; } if (!m.bot(i)) Sfx.bad(); this.reset(P); };
        ICOURSE.rocks.forEach((rx, k) => { if (Math.abs(P.x - rx) < 16 && P.y > IGY - 18 && P.trip <= 0 && !P.killed.has('r' + k)) { if (P.board) { P.killed.add('r' + k); hit(); return; } P.trip = 0.55; P.en = Math.max(0.1, P.en - 1.5); P.vx = 0; P.killed.add('r' + k); if (!m.bot(i)) Sfx.thud(); } });
        ICOURSE.fires.forEach(fx => { if (P.hurt <= 0 && Math.abs(P.x - fx) < 16 && P.y > IGY - 24) hit(); });
        ICOURSE.snails.forEach((sx, k) => { if (P.hurt > 0 || P.killed.has('s' + k)) return; const x = this.snailX(sx, S.t); if (Math.abs(P.x - x) < 20 && P.y > IGY - 22) { if (P.board) { P.killed.add('s' + k); } hit(); } });
        ICOURSE.birds.forEach((bx, k) => { if (P.hurt > 0 || P.killed.has('b' + k)) return; const b = this.birdPos(bx, P); if (b && Math.abs(P.x - b.x) < 22 && Math.abs(P.y - 30 - b.y) < 26) { if (P.board) P.killed.add('b' + k); hit(); } });
        ICOURSE.fruit.forEach((f, k) => { if (P.eaten.has(k)) return; if (Math.abs(P.x - f.x) < 22 && Math.abs(P.y - 30 - (IGY - f.h)) < 40) { P.eaten.add(k); P.en = Math.min(12, P.en + 2.2); if (!m.bot(i)) Sfx.coin(); } });
        ICOURSE.eggs.forEach((ex, k) => { if (P.eggs.has(k)) return; if (Math.abs(P.x - ex) < 22 && P.y > IGY - 40) { P.eggs.add(k); P.board = true; if (!m.bot(i)) Sfx.star(); } });
      });
    },
    // snails crawl back and forth over 120px (ping-pong) and turn round at each end — no teleporting
    snailPh(sx, t) { const q = ((t * 22 + (sx % 97)) % 240); return q; },
    snailX(sx, t) { const q = this.snailPh(sx, t); return sx - (q < 120 ? q : 240 - q); },
    snailDir(sx, t) { return this.snailPh(sx, t) < 120 ? -1 : 1; },
    birdPos(bx, P) { const d = bx - P.x; if (d > 700) return null; const prog = Math.max(0, 700 - d); return { x: bx - prog * 0.5, y: IGY - 34 + Math.sin(prog / 40) * 8 }; },
    bot(m, S, i) {
      const v = m.vin[i], P = S.p[i]; v.a = false; v.b = false; v.ax = 1; v.ay = 0; if (P.fin || P.down > 0 || P.hurt > 0) return;
      const sp = Math.max(120, P.vx), look = (lo, hi) => x => { const d = x - P.x; return d > lo * sp / 250 && d < hi * sp / 250; };
      // each obstacle: decide once whether this runner fumbles it (bots aren't perfect)
      P.err = P.err || {}; const ok = key => { if (P.err[key] === undefined) P.err[key] = Math.random() > 0.07; return P.err[key]; };
      const jump = ICOURSE.pits.some(([a], k) => look(10, 52)(a) && ok('p' + k)) || ICOURSE.rocks.some((r, k) => !P.killed.has('r' + k) && look(18, 50)(r) && ok('r' + k)) || ICOURSE.fires.some((f, k) => look(22, 56)(f) && ok('f' + k));
      const sn = ICOURSE.snails.map((sx, k) => ({ x: this.snailX(sx, S.t), k })).filter(o => !P.killed.has('s' + o.k));
      const br = ICOURSE.birds.map((bx, k) => ({ b: this.birdPos(bx, P), k })).filter(o => o.b && !P.killed.has('b' + o.k));
      if (sn.some(o => o.x - P.x > 40 && o.x - P.x < 260) || br.some(o => o.b.x - P.x > 30 && o.b.x - P.x < 300)) v.b = !m.prev[i].b;
      if (sn.some(o => look(16, 46)(o.x) && ok('s' + o.k))) v.a = true;
      if (jump) v.a = true;
      if (ICOURSE.fruit.some((f, k) => !P.eaten.has(k) && f.h > 50 && look(-4, 24)(f.x)) && P.en < 10) v.a = true;
      if (!P.on) v.a = m.prev[i].a && P.vy < 0; else if (v.a && m.prev[i].a) v.a = false;
    },
    score(m, S) { return S.p.map(P => P.fin ? 100000 - P.fin * 1000 : Math.round(P.best)); },
    fmt(s) { return s >= 90000 ? `🏁 ${ORD[Math.round((100000 - s) / 1000) - 1]}` : `${Math.round(s / ILEN * 100)}%`; },
    hud(m, S, i) { const P = S.p[i]; return P.fin ? `🏁 ${ORD[P.fin - 1]}` : `${Math.round(P.best / ILEN * 100)}%`; },
    draw(m, S, g) {
      const t = m.t;
      S.p.forEach((P, i) => { const y0 = 40 + i * 170, cam = clamp(P.x - 300, 0, ILEN + 200 - 1280), Y = y => y0 + y, col = m.players[i].color;
        g.save(); g.beginPath(); g.rect(0, y0, 1280, 170); g.clip();
        g.fillStyle = MGH.grad(g, y0, y0 + 170, ['#5ac8f8', '#bfeaff', '#fff4d0']); g.fillRect(0, y0, 1280, 170);
        g.fillStyle = '#2a9ad8'; g.fillRect(0, Y(104), 1280, 40); g.fillStyle = 'rgba(255,255,255,0.5)'; for (let x = 0; x < 1300; x += 60) g.fillRect((x - cam * 0.3) % 1300 + (x % 120 ? 0 : 20), Y(112 + (x % 3) * 8), 24, 2);
        for (let k = 0; k < 8; k++) { const x = ((k * 230 - cam * 0.6) % 1840 + 1840) % 1840 - 140; g.strokeStyle = '#8a5a2a'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, Y(IGY)); g.quadraticCurveTo(x + 12, Y(80), x + 4, Y(40)); g.stroke(); g.fillStyle = '#2a9a3a'; for (let q = 0; q < 5; q++) { const an = -Math.PI + q * Math.PI / 4; g.beginPath(); g.ellipse(x + 4 + Math.cos(an) * 22, Y(40) + Math.sin(an) * 8 + 6, 26, 7, an, 0, 7); g.fill(); } }
        // sand
        g.fillStyle = '#f0d08a'; g.fillRect(0, Y(IGY), 1280, 40); g.fillStyle = '#5ac04a'; g.fillRect(0, Y(IGY) - 4, 1280, 6);
        ICOURSE.pits.forEach(([a, w]) => { const x = a - cam; if (x > 1290 || x + w < -10) return; g.fillStyle = '#1a6ab8'; g.fillRect(x, Y(IGY) - 4, w, 50); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x + ((t * 40) % w), Y(IGY + 14), 14, 3); });
        for (let cx = ICP + 60; cx < ILEN; cx += ICP) { const x = cx - cam; if (x < -20 || x > 1300) continue; g.fillStyle = '#7a4a1a'; g.fillRect(x, Y(IGY) - 46, 3, 46); g.fillStyle = P.cp >= cx ? '#ffe04a' : '#ffffff'; g.beginPath(); g.moveTo(x + 3, Y(IGY) - 46); g.lineTo(x + 22, Y(IGY) - 39); g.lineTo(x + 3, Y(IGY) - 32); g.fill(); }
        { const x = ILEN - cam; if (x < 1300) for (let q = 0; q < 10; q++) for (let r = 0; r < 2; r++) { g.fillStyle = (q + r) % 2 ? '#111' : '#fff'; g.fillRect(x + r * 10, Y(IGY) - 100 + q * 10, 10, 10); } }
        ICOURSE.rocks.forEach((rx, k) => { const x = rx - cam; if (x < -30 || x > 1310) return; g.fillStyle = P.killed.has('r' + k) ? '#9a9a9a' : '#7a7a8a'; g.beginPath(); g.ellipse(x, Y(IGY) - 7, 15, 11, 0, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x - 4, Y(IGY) - 12, 5, 3, 0, 0, 7); g.fill(); });
        ICOURSE.fires.forEach(fx => { const x = fx - cam; if (x < -30 || x > 1310) return; g.fillStyle = '#6a3a1a'; g.fillRect(x - 14, Y(IGY) - 6, 28, 6); MGH.glow(g, x, Y(IGY) - 14, 26, 'rgba(255,140,40,0.6)');
          for (let q = 0; q < 3; q++) { const h = 18 + Math.sin(t * 14 + q * 2) * 5; g.fillStyle = q === 1 ? '#ffd84a' : '#ff6a2a'; g.beginPath(); g.moveTo(x - 10 + q * 10 - 6, Y(IGY) - 5); g.quadraticCurveTo(x - 10 + q * 10, Y(IGY) - 5 - h * 1.4, x - 10 + q * 10 + 6, Y(IGY) - 5); g.fill(); } });
        ICOURSE.snails.forEach((sx, k) => { if (P.killed.has('s' + k)) return; const x = this.snailX(sx, S.t) - cam; if (x < -30 || x > 1310) return; const d = this.snailDir(sx, S.t), gy = Y(IGY);
          g.save(); g.translate(x, gy); g.scale(-d, 1); // drawn facing left; flipped when crawling right
          g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(0, 1, 18, 3, 0, 0, 7); g.fill();
          g.fillStyle = '#c8a8e8'; g.beginPath(); g.ellipse(-1, -4, 16 + Math.sin(S.t * 6) * 1.2, 5, 0, 0, 7); g.fill();
          g.fillStyle = '#e86a9a'; g.beginPath(); g.arc(3, -14, 11, 0, 7); g.fill(); g.strokeStyle = '#a83a6a'; g.lineWidth = 2; g.beginPath(); g.arc(3, -14, 6, 0, 5); g.stroke();
          g.strokeStyle = '#8a6aa8'; g.beginPath(); g.moveTo(-12, -6); g.lineTo(-16, -16); g.moveTo(-10, -6); g.lineTo(-11, -15); g.stroke(); g.fillStyle = '#3a2a4a'; g.beginPath(); g.arc(-16, -16, 1.6, 0, 7); g.arc(-11, -15, 1.4, 0, 7); g.fill();
          g.restore(); });
        ICOURSE.birds.forEach((bx, k) => { if (P.killed.has('b' + k)) return; const b = this.birdPos(bx, P); if (!b) return; const x = b.x - cam, y = y0 + b.y, f = Math.sin(t * 16) * 8; g.fillStyle = '#e84a3a'; g.beginPath(); g.ellipse(x, y, 13, 8, 0, 0, 7); g.fill(); g.fillStyle = '#c82a2a'; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 6, y - 10 - f); g.lineTo(x + 10, y); g.fill(); g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(x - 13, y); g.lineTo(x - 20, y + 3); g.lineTo(x - 12, y + 4); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 6, y - 2, 3, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x - 7, y - 2, 1.5, 0, 7); g.fill(); });
        ICOURSE.fruit.forEach((f, k) => { if (P.eaten.has(k)) return; const x = f.x - cam; if (x < -20 || x > 1300) return; g.font = '22px serif'; g.textAlign = 'center'; g.fillText(FRUITS[k % FRUITS.length], x, Y(IGY - f.h) + 8 + Math.sin(t * 3 + k) * 3); });
        ICOURSE.eggs.forEach((ex, k) => { if (P.eggs.has(k)) return; const x = ex - cam; if (x < -40 || x > 1320) return; const by = Y(IGY), hov = Math.sin(t * 3 + k) * 3;
          MGH.glow && MGH.glow(g, x, by - 14, 34, 'rgba(255,230,120,0.35)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, by - 1, 26 - hov, 4, 0, 0, 7); g.fill();
          g.save(); g.translate(x, by - 14 + hov); g.rotate(-0.18 + Math.sin(t * 2 + k) * 0.06); this.skate(g, 0, 0, 1.5, t * 2, k); g.restore();
          for (let q = 0; q < 3; q++) { const an = t * 2 + q * 2.1 + k, sx = x + Math.cos(an) * 30, sy = by - 20 + Math.sin(an) * 12, sz = 2 + Math.sin(t * 6 + q) * 1.2; g.fillStyle = '#fff6c0'; g.beginPath(); g.moveTo(sx, sy - sz * 2); g.lineTo(sx + sz * 0.6, sy); g.lineTo(sx, sy + sz * 2); g.lineTo(sx - sz * 0.6, sy); g.fill(); } });
        // the runner
        const px = P.x - cam, flick = (P.hurt > 0 && Math.sin(t * 30) > 0);
        if (P.axe) { const A = P.axe; g.save(); g.translate(A.x - cam, y0 + A.y); g.rotate(A.t * 18 * Math.sign(A.vx)); g.fillStyle = '#8a5a2a'; g.fillRect(-2, -10, 4, 20); g.fillStyle = '#9a9aa8'; g.beginPath(); g.moveTo(-2, -10); g.lineTo(9, -8); g.lineTo(9, 2); g.lineTo(-2, -2); g.fill(); g.restore(); }
        if (!flick) { if (P.board) { g.save(); g.translate(px, Y(P.y) - 6); g.scale(P.face || 1, 1); g.rotate(P.on ? 0 : -0.12); this.skate(g, 0, 0, 1.2, P.run / 9, i); g.restore(); }
          if (P.down > 0) { g.save(); g.translate(px, Y(P.y)); g.rotate(Math.PI / 2); hero(g, m, i, 0, 8, 15, 'dizzy', { noShadow: true }); g.restore(); }
          else hero(g, m, i, px, Y(P.y) - (P.board ? 8 : 0), 16, P.trip > 0 ? 'hurt' : P.en < 3 ? 'nervous' : 'happy', { look: { x: P.face, y: 0 }, noShadow: true, walk: P.on && Math.abs(P.vx) > 30 && !P.board ? 1 : 0, t: P.run / 50 }); }
        g.restore();
        // panel header: name, progress, energy
        MGH.text(g, `${m.players[i].name}${P.fin ? `  🏁 ${ORD[P.fin - 1]}` : ''}`, 14, y0 + 22, 17, col, 'left', 'bold');
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(1080, y0 + 10, 180, 8); g.fillStyle = col; g.fillRect(1080, y0 + 10, 180 * Math.min(1, P.best / ILEN), 8);
        for (let q = 0; q < 12; q++) { const on = P.en > q, c = P.en < 4 ? '#ff5a3a' : '#ffcf3a'; g.fillStyle = on ? c : 'rgba(0,0,0,0.25)'; g.fillRect(1080 + q * 15, y0 + 26, 12, 12); }
        MGH.text(g, '⚡', 1072, y0 + 38, 13, '#3a2a1a', 'right', 'bold');
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, y0 + 168, 1280, 2); });
    },
  });
})();
