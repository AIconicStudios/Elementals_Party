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
  // a level from a seed. Every zone has its own shape: canyon = tall terraces and stacked ledges, snow = long flat ice
  // sheets, foundry = short steel decks over lava with crushers, vents and conveyor belts, hive = floating ledges under
  // a dripping ceiling. The last 1280 px are the boss arena (flat; the foundry arena has two lava pits for the serpent).
  const jGen = (seed, o) => { const r = rng(seed), G = [[0, 860, 600]], P = [], T = [], F = [], V = [], CR = [], BL = [], DR = [], IC = []; let x = 860, y = 600; const step = o.step || 55;
    while (x < JW - 1500) { const gap = r() < (o.pit ?? 0.5) ? 95 + Math.floor(r() * 30) : 0, len = (o.len || 380) + Math.floor(r() * 380), ny = r() < (o.stepP ?? 0.45) ? (y === 600 ? 600 - step : 600) : y;
      x += gap; G.push([x, x + len, ny]);
      if (r() < (o.plat ?? 0.65) && len > 300) { const a = x + 50 + Math.floor(r() * (len - 290)), py = ny - 75 - Math.floor(r() * 40); P.push([a, a + 210, py]);
        if (o.tiers && r() < 0.7 && py - 100 > 250) { const a2 = a + (r() < 0.5 ? -80 : 80); P.push([a2, a2 + 180, py - 100]); } }
      y = ny; x += len; }
    G.push([x + (r() < 0.5 ? 110 : 0), JW, 600]);
    const AX = CAMMAX - 100, G2 = []; G.forEach(s => { if (s[0] < AX) G2.push([s[0], Math.min(s[1], AX), s[2]]); }); G2.push([Math.max(AX, G2[G2.length - 1][1]), JW, 600]);
    if (o.arenaPits) { const s = G2.pop(); G2.push([s[0], CAMMAX + 330, 600], [CAMMAX + 450, CAMMAX + 870, 600], [CAMMAX + 990, JW, 600]); }
    const PL = P.filter(p => p[1] < AX - 60);
    const segAt = px => G2.find(([a, b]) => px > a + 70 && px < b - 70);
    const busy = (px, d) => T.some(t => Math.abs(t[0] - px) < d) || CR.some(c => Math.abs(c[0] - px) < d) || V.some(v => Math.abs(v[0] - px) < d) || F.some(f => Math.abs(f[1] - px) < d);
    const place = (px, d, fn) => { for (let k = 0; k < 24; k++, px += 20) { const sg = segAt(px); if (sg && !busy(px, d)) return fn(px, sg); } };
    if (o.belts) G2.forEach((sg, q) => { if (q > 0 && sg[1] < AX - 100 && sg[1] - sg[0] > 300 && r() < 0.7) BL.push([sg[0] + 30, sg[1] - 30, sg[2], r() < 0.6 ? -1 : 1]); });
    const nT = o.tur ?? 5; for (let k = 0; k < nT; k++) { const px = 1300 + k * Math.floor(2700 / nT) + Math.floor(r() * 200); if (busy(px, 260)) continue; const pl = PL.find(([a, b]) => px > a + 30 && px < b - 30); if (pl && r() < 0.5) { T.push([px, pl[2], 0]); continue; } place(px, 260, (x, sg) => T.push([x, sg[2], 0])); }
    for (let k = 0; k < (o.fixed || 0); k++) place(1100 + k * Math.floor(3000 / o.fixed) + Math.floor(r() * 200), 200, (x, sg) => F.push([o.fixedKind, x, sg[2]]));
    for (let k = 0; k < (o.vents || 0); k++) place(1000 + k * Math.floor(3000 / o.vents) + Math.floor(r() * 150), 140, (x, sg) => V.push([x, sg[2]]));
    for (let k = 0; k < (o.crushers || 0); k++) place(1150 + k * Math.floor(2900 / o.crushers) + Math.floor(r() * 150), 160, (x, sg) => CR.push([x, sg[2]]));
    for (let k = 0; k < (o.drips || 0); k++) DR.push(1100 + k * Math.floor(3000 / o.drips) + Math.floor(r() * 150));
    if (o.icicles) for (let px = 1000; px < AX - 300; px += 260 + Math.floor(r() * 160)) IC.push(px);
    return { ground: G2, plat: PL, tur: T, fixed: F, vents: V, crush: CR, belts: BL, drips: DR, icicles: IC }; };
  const JLEVELS = [
    { id: 'jungle', name: 'Jungle Base', boss: 'FORTRESS GATE', bk: 'gate', hp: 110, geo: JL1, ground: ['bot'], air: ['drone'], hz: ['fish'],
      card: 'Troopers, drones, bunkers · piranhas leap from the river!' },
    { id: 'canyon', name: 'Waterfall Canyon', boss: 'SKY BREAKER', bk: 'jet', hp: 150, seed: 7, o: { step: 82, stepP: 0.55, plat: 0.95, tiers: true, fixed: 3, fixedKind: 'mortar', pit: 0.4, tur: 3 }, ground: ['leaper', 'boulder', 'leaper', 'bot'], air: ['hawk'], hz: ['rockfall'],
      card: 'Tall terraces · diving hawks, leaping lizards, boulders · ROCKFALLS!' },
    { id: 'snow', name: 'Frostbite Outpost', boss: 'FROST TITAN', bk: 'yeti', hp: 150, seed: 19, o: { step: 40, stepP: 0.25, len: 620, plat: 0.3, pit: 0.25, fixed: 4, fixedKind: 'mortar', icicles: true, tur: 4 }, ground: ['skier', 'skier', 'boulder', 'bot'], air: ['drone'], hz: ['ice', 'icicle', 'gust'],
      card: 'Slippery ice · ski troopers · falling icicles · blizzard gusts!' },
    { id: 'lava', name: 'Magma Foundry', boss: 'MAGMA SERPENT', bk: 'worm', hp: 90, seed: 31, o: { step: 55, len: 260, plat: 0.5, pit: 0.75, vents: 5, crushers: 6, belts: true, arenaPits: true, tur: 4 }, ground: ['slug', 'bot', 'slug'], air: ['bat'], hz: ['vent', 'crusher', 'belt'],
      card: 'Lava pits · crushers, fire vents, conveyor belts · fire bats!' },
    { id: 'hive', name: 'Alien Hive', boss: 'HIVE MONARCH', bk: 'queen', hp: 170, seed: 53, grav: 0.62, o: { step: 70, plat: 1, tiers: true, fixed: 4, fixedKind: 'pod', pit: 0.55, drips: 9, tur: 0 }, ground: ['leaper', 'slug', 'leaper'], air: ['saucer'], hz: ['drip'],
      card: 'LOW GRAVITY · acid drips · spore pods, saucers, alien leapers' },
  ];
  const JTHEMES = {
    jungle: { gate: ['#6a6a78', '#8a8a96', '#5a5a66'], core: ['#ffd0c0', '#ff4a3a', '#8a1010'], glow: 'rgba(255,60,60,0.65)' },
    canyon: { sky: ['#f08a5a', '#f8b878', '#fde0b0', '#fff2d8'], far: ['#d8907a', '#b8705a'], top: ['#f0c080', '#d8985a', '#b8783a'], soil: ['#c8703e', '#9a4a26', '#6a2e14'], pit: 'river', slab: ['#d8a878', '#a87448'], slabTop: '#f0d090', gate: ['#9a6040', '#b87a50', '#7a4628'], core: ['#fff0b0', '#ffaa30', '#8a4a08'], glow: 'rgba(255,170,40,0.6)' },
    snow: { sky: ['#8ac0ec', '#bcdcf6', '#e8f4fc', '#ffffff'], far: ['#f0f6fc', '#c8d8ea'], top: ['#ffffff', '#eef6fc', '#cfe2f2'], soil: ['#90a4bc', '#6a7e98', '#4a5a74'], pit: 'ice', slab: ['#d8eefc', '#9ac4e4'], slabTop: '#ffffff', gate: ['#7a8a9c', '#9aaabc', '#5a6a7c'], core: ['#f0ffff', '#4ad8ff', '#0a4a8a'], glow: 'rgba(80,220,255,0.6)' },
    lava: { sky: ['#140808', '#3a120c', '#7a2410', '#c84a18'], far: ['#2a1612', '#3e1c14'], top: ['#8a8a94', '#62626c', '#40404a'], soil: ['#3a2a28', '#2a1a18', '#140a08'], pit: 'lava', slab: ['#74747e', '#44444e'], slabTop: '#e8b020', gate: ['#3a3a44', '#55555f', '#26262e'], core: ['#fff4c0', '#ff7a10', '#8a1a00'], glow: 'rgba(255,120,20,0.7)' },
    hive: { sky: ['#120828', '#2e1458', '#5a2a7a', '#1e6a7a'], far: ['#3a1a5a', '#28104a'], top: ['#a868d8', '#8048b0', '#5a2a80'], soil: ['#4a2a6a', '#34184e', '#1a0a32'], pit: 'acid', slab: ['#8a5aaa', '#4e2a6e'], slabTop: '#5af0c8', gate: ['#4e2a70', '#6e4090', '#2e1a4a'], core: ['#e8fff0', '#5af0a0', '#0a6a4a'], glow: 'rgba(90,240,160,0.65)' },
  };
  const jGeo = k => { const L = JLEVELS[k]; if (!L.g) { L.g = Object.assign({ crush: [], belts: [], drips: [], icicles: [] }, L.geo || jGen(L.seed, L.o)); const G = L.g.ground; L.g.pits = []; for (let q = 1; q < G.length; q++) if (G[q][0] > G[q - 1][1] + 20) L.g.pits.push([G[q - 1][1], G[q][0]]); } return L.g; };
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
    else if (f.k === 'debris') { const x = f.x + f.vx * tt, y = f.y + f.vy * tt + 600 * tt * tt; g.save(); g.translate(x, y); g.rotate(tt * 10 + f.r); g.fillStyle = f.ice ? `rgba(220,240,255,${1 - q})` : f.acid ? `rgba(150,255,120,${1 - q})` : f.lava ? `rgba(255,${160 - q * 80},40,${1 - q})` : `rgba(60,55,50,${1 - q})`; g.fillRect(-4, -3, 8, 6); g.restore(); }
    else if (f.k === 'hit') { g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, f.x, f.y, 16 * (1 - q) + 4, f.c ? 'rgba(255,90,60,0.9)' : 'rgba(255,240,160,0.9)'); g.restore(); g.strokeStyle = `rgba(255,240,180,${1 - q})`; g.lineWidth = 2; for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; g.beginPath(); g.moveTo(f.x + Math.cos(a) * 4, f.y + Math.sin(a) * 4); g.lineTo(f.x + Math.cos(a) * (6 + q * 12), f.y + Math.sin(a) * (6 + q * 12)); g.stroke(); } } }); };
  const jDrone = (g, E, t) => { const x = E.x, y = E.y;
    g.strokeStyle = '#3a3a44'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 24, y - 8); g.lineTo(x + 24, y - 8); g.moveTo(x - 10, y + 8); g.lineTo(x - 16, y + 18); g.moveTo(x + 10, y + 8); g.lineTo(x + 16, y + 18); g.stroke();
    for (const rx of [x - 24, x + 24]) { g.fillStyle = 'rgba(40,40,50,0.35)'; g.beginPath(); g.ellipse(rx, y - 13, 18, 3 + Math.abs(Math.sin(t * 50)) * 2, 0, 0, 7); g.fill(); g.fillStyle = '#2a2a32'; g.fillRect(rx - 2, y - 14, 4, 6); }
    g.fillStyle = lgr(g, 0, y - 12, 0, y + 12, ['#b8bcc8', '#5a5e6a']); g.beginPath(); g.ellipse(x, y, 22, 12, 0, 0, 7); g.fill(); g.strokeStyle = '#3a3e48'; g.lineWidth = 1.5; g.stroke();
    MGH.glow(g, x, y + 3, 14, 'rgba(255,60,60,0.6)'); g.fillStyle = '#1a1a22'; g.beginPath(); g.arc(x, y + 3, 6, 0, 7); g.fill(); g.fillStyle = '#ff4a4a'; g.beginPath(); g.arc(x, y + 3, 3.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 1.5, y + 1.5, 1.2, 0, 7); g.fill(); };
  const jCapsule = (g, E, t) => { const x = E.x, y = E.y, f = Math.sin(t * 16) * 8;
    g.fillStyle = '#e8ecf4'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x - 4, y); g.quadraticCurveTo(x - 10, y + s * (18 + f), x - 26, y + s * (14 + f)); g.lineTo(x + 2, y + s * 4); g.fill(); }
    g.fillStyle = lgr(g, 0, y - 11, 0, y + 11, ['#ffe680', '#ff9a2a']); g.beginPath(); g.ellipse(x, y, 20, 11, 0, 0, 7); g.fill(); g.strokeStyle = '#a85a10'; g.lineWidth = 1.5; g.stroke(); MGH.glow(g, x, y, 26, (JGCOL[E.gun] || '#ff9a2a') + '88'); MGH.text(g, E.gun || 'S', x, y + 5, 14, JGCOL[E.gun] ? '#2a1a3a' : '#a82020', 'center', 'bold'); };
  const jMedal = (g, it, t) => { const sc = Math.abs(Math.cos(t * 3)) * 0.8 + 0.2, y = it.y - 18 + Math.sin(t * 4) * 3; MGH.glow(g, it.x, y, 34, 'rgba(255,220,80,0.6)'); g.save(); g.translate(it.x, y); g.rotate(Math.sin(t * 3) * 0.15);
    g.fillStyle = lgr(g, -14, -14, 14, 14, ['#fff2a0', '#ffc020', '#c88a10']); g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.strokeStyle = '#a86a10'; g.lineWidth = 2; g.stroke(); MGH.text(g, it.gun || 'S', 0, 6, 17 * (0.6 + sc * 0.4), '#a82020', 'center', 'bold'); g.restore(); MGH.text(g, JGNAME[it.gun] || '', it.x, y - 24, 12, JGCOL[it.gun] || '#ffe680', 'center', 'bold'); };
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
  // ---------------------------------------------------------------- zone hazards & zone enemies (art)
  const jHawk = (g, E, t) => { const f = (E.vx || -1) > 0 ? 1 : -1, wy = Math.sin(t * (E.st === 'dive' ? 5 : 13) + E.x * 0.01) * 24;
    g.save(); g.translate(E.x, E.y); g.scale(f, 1); if (E.st === 'dive') g.rotate(0.45); else if (E.st === 'climb') g.rotate(-0.35);
    g.fillStyle = '#4a2a14'; g.beginPath(); g.moveTo(4, -4); g.quadraticCurveTo(-6, -10 - wy * 0.6, -14, -18 - wy); g.lineTo(-30, -14 - wy * 0.8); g.quadraticCurveTo(-14, -6, -6, 2); g.fill();
    g.fillStyle = '#5a3418'; g.beginPath(); g.moveTo(-16, -2); g.lineTo(-36, -8); g.lineTo(-34, 0); g.lineTo(-36, 7); g.closePath(); g.fill();
    g.fillStyle = lgr(g, 0, -10, 0, 10, ['#b8783e', '#6a3e1e']); g.beginPath(); g.ellipse(0, 0, 22, 9, 0, 0, 7); g.fill();
    g.fillStyle = '#f4ecdc'; g.beginPath(); g.arc(19, -5, 8, 0, 7); g.fill(); g.fillStyle = '#f0b020'; g.beginPath(); g.moveTo(25, -7); g.lineTo(34, -3); g.lineTo(25, 0); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(21, -7, 1.8, 0, 7); g.fill(); g.strokeStyle = '#3a2010'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(16, -11); g.lineTo(25, -9); g.stroke();
    if (E.st === 'dive') { g.strokeStyle = '#f0b020'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(4, 7); g.lineTo(9, 17); g.moveTo(-3, 7); g.lineTo(0, 17); g.stroke(); }
    g.fillStyle = '#8a5028'; g.beginPath(); g.moveTo(6, -2); g.quadraticCurveTo(-2, -8 - wy * 0.8, -10, -22 - wy * 1.2); g.lineTo(-26, -18 - wy); g.quadraticCurveTo(-12, -4, -4, 4); g.fill();
    g.restore(); };
  const jSkier = (g, E, t) => { g.save(); g.translate(E.x, E.y); if (E.air) g.rotate(-0.18);
    if (!E.air) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(0, 0, 32, 4, 0, 0, 7); g.fill(); for (let k = 0; k < 6; k++) { const q = (t * 3 + k / 6) % 1; g.fillStyle = `rgba(255,255,255,${0.8 * (1 - q)})`; g.beginPath(); g.arc(30 + q * 40, -4 - q * 18 - JH(k) * 8, 3 + q * 5, 0, 7); g.fill(); } }
    g.strokeStyle = '#d83a3a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-28, -2); g.lineTo(28, -2); g.stroke(); g.beginPath(); g.moveTo(-28, -2); g.quadraticCurveTo(-37, -2, -37, -10); g.stroke();
    g.strokeStyle = '#dfe8f2'; g.lineWidth = 7; g.beginPath(); g.moveTo(-6, -4); g.lineTo(2, -18); g.lineTo(-4, -30); g.moveTo(8, -4); g.lineTo(13, -18); g.lineTo(3, -30); g.stroke();
    g.fillStyle = lgr(g, 0, -50, 0, -24, ['#f4f8fc', '#a8bccf']); g.beginPath(); g.ellipse(-6, -37, 12, 14, -0.55, 0, 7); g.fill();
    g.fillStyle = '#8aa0b8'; [[-4, -40], [-10, -32], [2, -33]].forEach(([a, b]) => { g.beginPath(); g.arc(a, b, 3, 0, 7); g.fill(); });
    g.strokeStyle = '#5a5e6a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, -36); g.lineTo(12, -4); g.moveTo(-10, -31); g.lineTo(20, -8); g.stroke();
    g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(-17, -51, 7, 0, 7); g.fill(); g.fillStyle = '#e8eef6'; g.beginPath(); g.arc(-16, -54, 8, Math.PI, 0); g.fill();
    g.fillStyle = '#d83a3a'; g.beginPath(); g.arc(-16, -63, 3.2, 0, 7); g.fill(); g.fillStyle = '#2a8ad8'; g.beginPath(); g.roundRect(-26, -54, 11, 5, 2); g.fill();
    g.restore(); };
  const jBat = (g, E, t) => { const x = E.x, y = E.y, fl = Math.sin(t * 14 + x * 0.02);
    g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, x, y, 30, 'rgba(255,110,30,0.35)'); g.restore();
    [-1, 1].forEach(s => { g.fillStyle = '#2a1414'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * 16, y - 14 - fl * 14, x + s * 34, y - 6 - fl * 18); g.lineTo(x + s * 28, y + 2 - fl * 8); g.lineTo(x + s * 22, y - 2 - fl * 6); g.lineTo(x + s * 16, y + 6 - fl * 4); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,130,40,0.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * 16, y - 14 - fl * 14, x + s * 34, y - 6 - fl * 18); g.stroke(); });
    g.fillStyle = '#3a1a14'; g.beginPath(); g.ellipse(x, y, 9, 11, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 7, y - 6); g.lineTo(x - 5, y - 16); g.lineTo(x - 1, y - 8); g.moveTo(x + 7, y - 6); g.lineTo(x + 5, y - 16); g.lineTo(x + 1, y - 8); g.fill();
    g.fillStyle = '#ffd040'; g.beginPath(); g.arc(x - 3.5, y - 3, 2.2, 0, 7); g.arc(x + 3.5, y - 3, 2.2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 3, y + 4); g.lineTo(x - 2, y + 8); g.lineTo(x - 1, y + 4); g.moveTo(x + 1, y + 4); g.lineTo(x + 2, y + 8); g.lineTo(x + 3, y + 4); g.fill(); };
  const jFish = (g, E, t) => { g.save(); g.translate(E.x, E.y); g.rotate(E.vy < 0 ? -Math.PI / 2 : Math.PI / 2); const w = Math.sin(t * 20) * 4;
    g.fillStyle = '#2a6a5a'; g.beginPath(); g.moveTo(-16, 0); g.lineTo(-32, -12 + w); g.lineTo(-27, 0); g.lineTo(-32, 12 + w); g.closePath(); g.fill();
    g.fillStyle = lgr(g, 0, -13, 0, 13, ['#3a9a7a', '#2a6a5a']); g.beginPath(); g.ellipse(0, 0, 22, 13, 0, 0, 7); g.fill();
    g.fillStyle = '#e84a3a'; g.beginPath(); g.ellipse(4, 6, 15, 6, 0, 0, 7); g.fill(); g.fillStyle = '#2a6a5a'; g.beginPath(); g.moveTo(-6, -12); g.lineTo(4, -22); g.lineTo(8, -11); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(11, -5, 4, 0, 7); g.fill(); g.fillStyle = '#c81010'; g.beginPath(); g.arc(12, -5, 2, 0, 7); g.fill();
    g.fillStyle = '#fff'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(14 + k * 3, 2); g.lineTo(15.5 + k * 3, 6); g.lineTo(17 + k * 3, 2); g.fill(); }
    g.restore(); };
  // crushers: up 1.6 s · warning shake 0.45 s · slam 0.15 s · down 0.55 s · rise 0.45 s
  const jCrPh = (C, t) => { const q = (t + C.off) % 3.2; return q < 1.6 ? ['up', q / 1.6] : q < 2.05 ? ['warn', (q - 1.6) / 0.45] : q < 2.2 ? ['slam', (q - 2.05) / 0.15] : q < 2.75 ? ['down', (q - 2.2) / 0.55] : ['rise', (q - 2.75) / 0.45]; };
  const jCrBot = (C, t) => { const [p, f] = jCrPh(C, t), top = C.y - 250; return p === 'slam' ? top + (C.y - top) * f * f : p === 'down' ? C.y : p === 'rise' ? C.y - (C.y - top) * f : top + (p === 'warn' ? Math.sin(f * 70) * 3 : 0); };
  const jCrusher = (g, C, t) => { const bot = jCrBot(C, t), ph = jCrPh(C, t)[0], x = C.x;
    if (ph === 'warn' || ph === 'up') { g.fillStyle = ph === 'warn' ? `rgba(255,60,30,${0.35 + 0.3 * Math.sin(t * 30)})` : 'rgba(255,200,40,0.18)'; g.fillRect(x - 40, C.y - 3, 80, 6); }
    g.fillStyle = lgr(g, x - 10, 0, x + 10, 0, ['#4a4a54', '#a8a8b4', '#3a3a44']); g.fillRect(x - 10, 50, 20, Math.max(0, bot - 120));
    g.fillStyle = '#26262e'; g.fillRect(x - 32, 40, 64, 26); g.fillStyle = '#e8b020'; g.fillRect(x - 32, 60, 64, 4);
    g.fillStyle = lgr(g, 0, bot - 72, 0, bot - 10, ['#76767f', '#3a3a44']); g.fillRect(x - 40, bot - 72, 80, 62);
    g.save(); g.beginPath(); g.rect(x - 40, bot - 30, 80, 14); g.clip(); for (let k = -4; k < 10; k++) { g.fillStyle = k % 2 ? '#e8b020' : '#1a1a1e'; g.beginPath(); g.moveTo(x - 40 + k * 14, bot - 30); g.lineTo(x - 26 + k * 14, bot - 30); g.lineTo(x - 40 + k * 14, bot - 16); g.lineTo(x - 54 + k * 14, bot - 16); g.fill(); } g.restore();
    g.fillStyle = '#5a5a64'; [[-30, -60], [30, -60]].forEach(([a, b]) => { g.beginPath(); g.arc(x + a, bot + b, 3, 0, 7); g.fill(); });
    g.fillStyle = '#d0d0d8'; for (let k = 0; k < 6; k++) { const sx = x - 39 + k * 13; g.beginPath(); g.moveTo(sx, bot - 10); g.lineTo(sx + 6.5, bot); g.lineTo(sx + 13, bot - 10); g.fill(); }
    if (ph === 'down') for (let k = 0; k < 4; k++) { const q = jCrPh(C, t)[1]; g.fillStyle = `rgba(160,150,140,${0.6 * (1 - q)})`; g.beginPath(); g.arc(x + (k < 2 ? -1 : 1) * (44 + q * 40 + k % 2 * 12), C.y - 8 - q * 14, 8 + q * 10, 0, 7); g.fill(); } };
  const jBelt = (g, B, t) => { const [a, b, y, d] = B; g.fillStyle = '#1e1e24'; g.fillRect(a, y - 3, b - a, 11); g.save(); g.beginPath(); g.rect(a, y - 3, b - a, 11); g.clip();
    g.strokeStyle = '#e8b020'; g.lineWidth = 2.5; const off = ((t * 95 * d) % 24 + 24) % 24; for (let x = a - 24 + off; x < b + 24; x += 24) { g.beginPath(); g.moveTo(x - d * 4, y - 1); g.lineTo(x + d * 4, y + 2.5); g.lineTo(x - d * 4, y + 6); g.stroke(); } g.restore();
    g.fillStyle = '#5a5a64'; [a, b].forEach(px => { g.beginPath(); g.arc(px, y + 2.5, 7, 0, 7); g.fill(); g.fillStyle = '#2a2a30'; g.beginPath(); g.arc(px, y + 2.5, 2.5, 0, 7); g.fill(); g.fillStyle = '#5a5a64'; }); };
  const jIcicle = (g, I, t) => { const x = I.x; g.fillStyle = lgr(g, 0, 40, 0, 86, ['#4a5a70', '#8aa0bc']); g.beginPath(); g.moveTo(x - 72, 40); g.lineTo(x + 72, 40); g.lineTo(x + 58, 72); g.quadraticCurveTo(x, 92, x - 58, 72); g.closePath(); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(x - 72, 40, 144, 6);
    g.fillStyle = 'rgba(220,240,255,0.9)'; [-44, -26, 28, 46].forEach(d => { g.beginPath(); g.moveTo(x + d - 5, 74); g.lineTo(x + d + 5, 74); g.lineTo(x + d, 92 + JH(d) * 10); g.fill(); });
    if (I.st !== 'gone') { const sh = I.st === 'shake' ? Math.sin(t * 70) * 2.5 : 0; g.fillStyle = lgr(g, x - 13, 0, x + 13, 0, ['#bfe2ff', '#ffffff', '#8ac0ea']); g.beginPath(); g.moveTo(x - 13 + sh, 80); g.lineTo(x + 13 + sh, 80); g.lineTo(x + sh, 156); g.closePath(); g.fill(); g.strokeStyle = 'rgba(120,170,220,0.6)'; g.lineWidth = 1.5; g.stroke(); } };
  const jCeiling = (g, cam, t, drips) => {
    g.fillStyle = lgr(g, 0, 40, 0, 104, ['#1e0a34', '#4a2a6a']); g.beginPath(); g.moveTo(cam - 20, 40); for (let x = Math.floor(cam / 30) * 30 - 30; x <= cam + 1330; x += 30) g.lineTo(x, 66 + JH(x) * 24 + Math.sin(t * 1.5 + x * 0.02) * 2); g.lineTo(cam + 1330, 40); g.closePath(); g.fill();
    g.fillStyle = 'rgba(90,240,200,0.5)'; for (let x = Math.floor(cam / 70) * 70; x < cam + 1300; x += 70) { const h = JH(x + 3); if (h > 0.5) { g.beginPath(); g.arc(x + 20, 58 + h * 14, 3 + h * 2, 0, 7); g.fill(); } }
    drips.forEach(D => { if (D.x < cam - 40 || D.x > cam + 1320) return; const x = D.x; g.fillStyle = '#4a2a6a'; g.beginPath(); g.moveTo(x - 20, 72); g.quadraticCurveTo(x - 5, 112, x, 130); g.quadraticCurveTo(x + 5, 112, x + 20, 72); g.fill();
      const q = clamp((D.c - 1.8) / 0.8, 0, 1); if (q > 0) { MGH.glow(g, x, 134, 10 + q * 16, 'rgba(120,255,140,0.6)'); g.fillStyle = '#9aff7a'; g.beginPath(); g.ellipse(x, 131 + q * 5, 2 + q * 5, 3 + q * 6, 0, 0, 7); g.fill(); } }); };
  // ---------------------------------------------------------------- the four creative bosses (art)
  const jJet = (g, B, t) => { const hurt = B.flash > 0;
    if (B.hp < B.max * 0.5) for (let k = 0; k < 4; k++) { const q = (t * 1.2 + k / 4) % 1; g.fillStyle = `rgba(60,60,60,${0.45 * (1 - q)})`; g.beginPath(); g.arc(B.x - B.face * (120 + q * 140), B.y - 10 - q * 30, 10 + q * 18, 0, 7); g.fill(); }
    g.save(); g.translate(B.x, B.y); g.scale(B.face, 1); g.rotate(B.tilt || 0);
    g.save(); g.globalCompositeOperation = 'lighter'; for (const ey of [-9, 12]) { const fl = 46 + Math.sin(t * 40 + ey) * 12, fg = g.createLinearGradient(-150, 0, -150 - fl, 0); fg.addColorStop(0, 'rgba(255,240,180,0.95)'); fg.addColorStop(0.4, 'rgba(255,140,40,0.8)'); fg.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = fg; g.beginPath(); g.moveTo(-150, ey - 9); g.lineTo(-150 - fl, ey); g.lineTo(-150, ey + 9); g.fill(); } g.restore();
    g.fillStyle = '#404856'; g.beginPath(); g.moveTo(14, -8); g.lineTo(-64, -74); g.lineTo(-98, -74); g.lineTo(-62, -8); g.fill();
    g.fillStyle = '#556070'; g.beginPath(); g.moveTo(-96, -14); g.lineTo(-138, -78); g.lineTo(-116, -78); g.lineTo(-68, -14); g.fill(); g.fillStyle = '#c83030'; g.fillRect(-132, -76, 18, 6);
    g.fillStyle = hurt ? '#ffffff' : lgr(g, 0, -26, 0, 26, ['#a4aebe', '#6a7484', '#3a4250']); g.beginPath(); g.moveTo(168, 4); g.quadraticCurveTo(124, -24, 40, -27); g.lineTo(-152, -21); g.lineTo(-152, 23); g.lineTo(40, 27); g.quadraticCurveTo(124, 22, 168, 4); g.fill();
    g.fillStyle = 'rgba(70,80,55,0.35)'; [[-40, -10, 24, 8], [20, 9, 26, 9], [-110, 4, 18, 7], [70, -12, 16, 6]].forEach(([a, b, c, d]) => { g.beginPath(); g.ellipse(a, b, c, d, 0.2, 0, 7); g.fill(); });
    g.fillStyle = '#c83030'; g.beginPath(); g.moveTo(168, 4); g.quadraticCurveTo(146, -10, 124, -16); g.lineTo(124, 20); g.quadraticCurveTo(146, 15, 168, 4); g.fill();
    g.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(122 - k * 8, 10); g.lineTo(118 - k * 8, 19); g.lineTo(114 - k * 8, 10); g.fill(); }
    g.fillStyle = lgr(g, 60, -40, 100, -16, ['#e0f6ff', '#3a8ad8', '#16305a']); g.beginPath(); g.moveTo(114, -17); g.quadraticCurveTo(80, -46, 36, -25); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(76, -30, 12, 3, -0.3, 0, 7); g.fill();
    g.fillStyle = '#22262e'; g.fillRect(-22, 11, 64, 10); g.fillRect(-158, -19, 10, 17); g.fillRect(-158, 4, 10, 17);
    g.fillStyle = hurt ? '#ffffff' : lgr(g, 0, 0, 0, 86, ['#8c96a6', '#566070']); g.beginPath(); g.moveTo(34, 8); g.lineTo(-58, 88); g.lineTo(-98, 88); g.lineTo(-52, 8); g.fill();
    [[-30, 48], [-56, 70]].forEach(([mx, my]) => { g.fillStyle = '#e8e8ee'; g.fillRect(mx - 22, my, 36, 6); g.fillStyle = '#c83030'; g.fillRect(mx + 12, my, 6, 6); });
    if (Math.sin(t * 8) > 0) { MGH.glow(g, -126, -80, 12, 'rgba(255,60,60,0.9)'); }
    g.restore(); };
  const jYeti = (g, B, t) => { const x = B.x, y = B.y, f = B.face || -1, hurt = B.flash > 0, br = Math.sin(t * 3) * 3, cr = (B.crouch || 0) * 30, lift = (B.lift || 0) * 70, arm = B.arm || 0;
    const sh = B.air ? clamp(1 - (600 - y) / 400, 0.3, 1) : 1; g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, 600, 95 * sh, 14 * sh, 0, 0, 7); g.fill();
    g.save(); g.translate(x, y); g.scale(-f, 1);
    const fur = hurt ? '#ffffff' : '#eef4fa', dk = hurt ? '#ffffff' : '#b0c6dc';
    const leg = (lx, up) => { g.fillStyle = lgr(g, 0, -110, 0, 0, [fur, dk]); g.beginPath(); g.ellipse(lx, -52 - up - cr * 0.3, 30, 52, 0, 0, 7); g.fill(); g.fillStyle = '#5a7a9a'; g.beginPath(); g.ellipse(lx - 10, -8 - up, 36, 12, 0, 0, 7); g.fill(); g.fillStyle = '#e8f0f8'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(lx - 46 + k * 9, -10 - up); g.lineTo(lx - 54 + k * 9, -1 - up); g.lineTo(lx - 40 + k * 9, -3 - up); g.fill(); } };
    g.save(); g.translate(62, -200 + cr + br); g.rotate(-0.25 + Math.sin(t * 2) * 0.1); g.fillStyle = dk; g.beginPath(); g.ellipse(0, 60, 26, 70, 0, 0, 7); g.fill(); g.restore();
    leg(32, 0); leg(-28, lift);
    g.fillStyle = lgr(g, -90, -270, 90, -60, [fur, dk]); g.beginPath(); g.ellipse(0, -160 + cr + br, 96, 106, 0, 0, 7); g.fill();
    g.fillStyle = fur; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, rx = Math.cos(a) * 94, ry = -160 + cr + br + Math.sin(a) * 104; g.beginPath(); g.moveTo(rx - 8, ry); g.lineTo(rx + Math.cos(a) * 16, ry + Math.sin(a) * 16); g.lineTo(rx + 8, ry); g.fill(); }
    g.fillStyle = '#a4bed6'; g.beginPath(); g.ellipse(-24, -140 + cr + br, 52, 62, 0, 0, 7); g.fill();
    const hy = -268 + cr + br; g.fillStyle = fur; g.beginPath(); g.arc(-20, hy, 54, 0, 7); g.fill();
    g.fillStyle = '#d8c8a0'; [[-46, 1], [8, -1]].forEach(([hx, s]) => { g.beginPath(); g.moveTo(hx, hy - 34); g.quadraticCurveTo(hx - 34 * s + 0, hy - 80, hx - 8 * s, hy - 104); g.lineTo(hx + 2 * s, hy - 88); g.quadraticCurveTo(hx - 16 * s, hy - 64, hx + 14, hy - 40); g.fill(); });
    g.fillStyle = '#6a8aaa'; g.beginPath(); g.ellipse(-38, hy + 8, 36, 32, 0, 0, 7); g.fill();
    MGH.glow(g, -38, hy - 2, 30, 'rgba(80,220,255,0.55)'); g.fillStyle = '#c8f6ff'; g.beginPath(); g.arc(-52, hy - 2, 6.5, 0, 7); g.arc(-24, hy - 4, 6.5, 0, 7); g.fill(); g.fillStyle = '#0a3a6a'; g.beginPath(); g.arc(-54, hy - 2, 3, 0, 7); g.arc(-26, hy - 4, 3, 0, 7); g.fill();
    g.strokeStyle = '#2a3a5a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-64, hy - 14); g.lineTo(-44, hy - 8); g.moveTo(-14, hy - 16); g.lineTo(-32, hy - 10); g.stroke();
    const mo = B.roar ? 16 : 7; g.fillStyle = '#2a1a2a'; g.beginPath(); g.ellipse(-40, hy + 24, 19, mo, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; [[-52, 1], [-28, 1]].forEach(([fx]) => { g.beginPath(); g.moveTo(fx - 4, hy + 24 - mo + 2); g.lineTo(fx, hy + 24 - mo + 12); g.lineTo(fx + 4, hy + 24 - mo + 2); g.fill(); });
    g.save(); g.translate(-62, -205 + cr + br); g.rotate(0.3 + arm * 2.5); g.fillStyle = lgr(g, 0, 0, 0, 130, [fur, dk]); g.beginPath(); g.ellipse(0, 60, 27, 72, 0, 0, 7); g.fill(); g.fillStyle = '#5a7a9a'; g.beginPath(); g.arc(0, 128, 22, 0, 7); g.fill();
    g.fillStyle = '#fff'; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(k * 10 - 4, 146); g.lineTo(k * 10, 160); g.lineTo(k * 10 + 4, 146); g.fill(); }
    if (B.hold) { g.fillStyle = lgr(g, -28, 130, 28, 186, ['#ffffff', '#c8dcf0']); g.beginPath(); g.arc(0, 158, 30, 0, 7); g.fill(); } g.restore();
    g.restore(); };
  const jWormSeg = (g, x, y, r, t, k, hurt) => { if (y > 700) return; g.fillStyle = hurt ? '#ffffff' : lgr(g, x - r, y - r, x + r, y + r, ['#6a4232', '#2a1612']); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = `rgba(255,${130 + 60 * Math.sin(t * 5 + k)},30,0.95)`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r * 0.62, k, k + 2.3); g.stroke(); g.beginPath(); g.moveTo(x - r * 0.3, y - r * 0.2); g.lineTo(x + r * 0.2, y + r * 0.3); g.stroke();
    g.fillStyle = '#3a2420'; g.beginPath(); g.moveTo(x - 8, y - r + 4); g.lineTo(x, y - r - 12); g.lineTo(x + 8, y - r + 4); g.fill(); };
  const jWormHead = (g, x, y, ang, t, hurt, open) => { g.save(); g.translate(x, y); g.rotate(ang);
    g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, 10, 0, 70, 'rgba(255,110,20,0.35)'); g.restore();
    g.fillStyle = '#3a1e14'; g.beginPath(); g.moveTo(-6, 6); g.lineTo(54, 12 + open * 20); g.lineTo(8, 28); g.closePath(); g.fill();
    if (open > 0.1) { g.fillStyle = '#ff8a20'; g.beginPath(); g.moveTo(10, 2); g.lineTo(54, 4); g.lineTo(54, 12 + open * 20); g.closePath(); g.fill(); }
    g.fillStyle = hurt ? '#ffffff' : lgr(g, 0, -36, 0, 30, ['#8a5238', '#3a1e14']); g.beginPath(); g.ellipse(6, -4, 46, 32, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(16, -24); g.quadraticCurveTo(52, -16, 66, 2); g.lineTo(18, 6); g.fill();
    g.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(26 + k * 10, 2); g.lineTo(30 + k * 10, 10); g.lineTo(34 + k * 10, 2); g.fill(); }
    g.fillStyle = '#4a2a1e'; g.beginPath(); g.moveTo(-18, -26); g.lineTo(-56, -58); g.lineTo(-8, -34); g.fill(); g.beginPath(); g.moveTo(-28, -10); g.lineTo(-66, -26); g.lineTo(-22, -2); g.fill();
    g.strokeStyle = `rgba(255,${140 + 60 * Math.sin(t * 6)},30,0.95)`; g.lineWidth = 3; g.beginPath(); g.moveTo(-26, 4); g.lineTo(-8, -10); g.lineTo(4, 8); g.moveTo(-10, 14); g.lineTo(2, 22); g.stroke();
    MGH.glow(g, 24, -18, 16, 'rgba(255,220,60,0.9)'); g.fillStyle = '#ffe860'; g.beginPath(); g.ellipse(24, -18, 8, 6, 0.3, 0, 7); g.fill(); g.fillStyle = '#5a0a00'; g.beginPath(); g.ellipse(25, -18, 2, 5, 0.3, 0, 7); g.fill();
    g.restore(); };
  const jQueen = (g, B, t) => { const x = B.x, y = B.y, hurt = B.flash > 0, open = B.eye || 0;
    g.save(); g.globalAlpha = 0.3; g.fillStyle = '#a0f0ff'; [-1, 1].forEach(s => { g.beginPath(); g.ellipse(x + s * 120, y - 120 + Math.sin(t * 34 + s) * 8, 130, 42, s * 0.5, 0, 7); g.fill(); }); g.restore();
    g.strokeStyle = '#5a2a7a'; g.lineCap = 'round'; for (let k = 0; k < 5; k++) { const kx = x - 90 + k * 45, sw = Math.sin(t * 2 + k) * 30; g.lineWidth = 14; g.beginPath(); g.moveTo(kx, y + 100); g.quadraticCurveTo(kx - sw, y + 170, kx + sw, y + 240); g.stroke(); g.fillStyle = '#7af0c0'; g.beginPath(); g.arc(kx + sw, y + 244, 6, 0, 7); g.fill(); }
    g.fillStyle = lgr(g, x, y - 170, x, y + 140, ['#c088e8', '#7a3aa8', '#3a1a5a']); g.beginPath(); g.ellipse(x, y, 172, 142, 0, 0, 7); g.fill();
    g.fillStyle = '#5a2a80'; for (let k = 0; k < 9; k++) { const a = -Math.PI + 0.3 + k * (Math.PI - 0.6) / 8, bx = x + Math.cos(a) * 168, by = y + Math.sin(a) * 138; g.beginPath(); g.moveTo(bx + Math.cos(a + 1.4) * 14, by + Math.sin(a + 1.4) * 14); g.lineTo(bx + Math.cos(a) * 40, by + Math.sin(a) * 40); g.lineTo(bx + Math.cos(a - 1.4) * 14, by + Math.sin(a - 1.4) * 14); g.fill(); }
    g.strokeStyle = 'rgba(30,10,50,0.45)'; g.lineWidth = 4; for (let k = 1; k <= 3; k++) { g.beginPath(); g.ellipse(x, y, 172 - k * 30, 142 - k * 24, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    for (let k = 0; k < 6; k++) { const px = x + Math.cos(k * 1.1 + 0.4) * 118, py = y + Math.sin(k * 1.1 + 0.4) * 96, a = 0.5 + 0.5 * Math.sin(t * 3 + k); MGH.glow(g, px, py, 16, `rgba(120,255,200,${0.5 * a})`); g.fillStyle = '#8affd0'; g.beginPath(); g.arc(px, py, 6, 0, 7); g.fill(); }
    g.fillStyle = '#4a1a5a'; [-1, 1].forEach(s => { const sw = Math.sin(t * 4) * 0.2 * s; g.save(); g.translate(x + s * 50, y + 118); g.rotate(sw); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 30, 40, -s * 6, 70); g.lineTo(s * 4, 44); g.quadraticCurveTo(s * 10, 24, -s * 14, 8); g.fill(); g.restore(); });
    g.fillStyle = '#1a0a2a'; g.beginPath(); g.ellipse(x, y, 68, 56, 0, 0, 7); g.fill();
    g.fillStyle = lgr(g, 0, y - 52, 0, y + 52, ['#9a5ad0', '#6a2a90', '#3a1458']); g.beginPath(); g.ellipse(x, y, 62, 50, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(30,8,50,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 60, y); g.quadraticCurveTo(x, y + 6, x + 60, y); g.stroke(); g.beginPath(); g.ellipse(x, y - 16, 44, 18, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.ellipse(x, y + 16, 44, 18, 0, Math.PI * 0.1, Math.PI * 0.9); g.stroke();
    if (open > 0.05) { if (open > 0.5) MGH.glow(g, x, y, 90, 'rgba(160,255,90,0.35)'); g.fillStyle = hurt ? '#ffffff' : '#f2ffe8'; g.beginPath(); g.ellipse(x, y, 56, 46 * open, 0, 0, 7); g.fill();
      g.save(); g.beginPath(); g.ellipse(x, y, 56, 46 * open, 0, 0, 7); g.clip(); const lx = clamp((B.lookX || 0) * 18, -18, 18); g.fillStyle = lgr(g, 0, y - 26, 0, y + 26, ['#e0ff70', '#2aa84a']); g.beginPath(); g.arc(x + lx, y + 4, 26, 0, 7); g.fill(); g.fillStyle = '#0a1a0a'; g.beginPath(); g.ellipse(x + lx, y + 4, 6, 20, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x + lx - 9, y - 6, 5, 0, 7); g.fill(); g.restore(); }
  };
  const jTentacle = (g, B, t) => { if (!B.sweep) return; const sx = B.x - 130, sy = B.y + 90, tx = B.tipX, ty = 578, mx = (sx + tx) / 2, my = Math.min(sy, ty) - 60 + Math.sin(t * 6) * 10;
    for (let k = 0; k < 4; k++) { g.strokeStyle = ['#3a1450', '#5a2a7a', '#7a3aa8', '#9a5ac8'][k]; g.lineWidth = 30 - k * 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(mx, my, tx, ty); g.stroke(); }
    g.fillStyle = '#7af0c0'; for (let k = 1; k < 8; k++) { const q = k / 8, px = (1 - q) * (1 - q) * sx + 2 * (1 - q) * q * mx + q * q * tx, py = (1 - q) * (1 - q) * sy + 2 * (1 - q) * q * my + q * q * ty; g.beginPath(); g.arc(px, py + 4, 4, 0, 7); g.fill(); }
    g.fillStyle = '#d8c0f0'; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(tx - 6, ty + k * 6); g.lineTo(tx - 30, ty + k * 9 - 4); g.lineTo(tx - 6, ty + k * 6 + 4); g.fill(); }
    if (B.sweep === 'wind') { g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 20); MGH.text(g, '⚠ JUMP!', tx - 40, ty - 70, 24, '#ff6a6a', 'center', 'bold'); g.globalAlpha = 1; } };
  const jWave = (g, w, t) => { for (let k = -2; k <= 2; k++) { const h = 34 - Math.abs(k) * 8 + Math.sin(t * 30 + k) * 4; g.fillStyle = k % 2 ? '#bfe6ff' : '#ffffff'; g.beginPath(); g.moveTo(w.x + k * 9 - 7, w.y); g.lineTo(w.x + k * 9, w.y - h); g.lineTo(w.x + k * 9 + 7, w.y); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.6)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(w.x - w.dir * (14 + k * 12), w.y - 6 - k * 3, 9 - k * 2, 0, 7); g.fill(); } };
  // hit boxes [half width, half height, centre height above E.y] and points per enemy
  const JHB = { bot: [20, 30, 28], drone: [22, 16, 0], cap: [22, 18, 0], leaper: [20, 18, 22], boulder: [22, 22, 22], mortar: [22, 24, 24], slug: [28, 16, 14], slugling: [17, 10, 8], pod: [22, 28, 32], spore: [12, 12, 0], saucer: [30, 12, 0], hawk: [24, 14, 0], skier: [20, 26, 28], bat: [22, 13, 0], fish: [16, 18, 0], rocket: [16, 10, 0] };
  const JPTS = { bot: 1, drone: 2, leaper: 2, boulder: 2, mortar: 3, slug: 2, slugling: 1, pod: 3, spore: 0, saucer: 3, hawk: 2, skier: 2, bat: 2, fish: 1, rocket: 1 };
  const JTOUCH = new Set(['bot', 'leaper', 'boulder', 'slug', 'slugling', 'spore', 'hawk', 'skier', 'bat', 'fish', 'rocket']);
  const jCY = E => E.y - (JHB[E.k] || [0, 0, 0])[2];
  const jBoom = (S, x, y, size, delay = 0) => { S.fx.push({ k: 'boom', x, y, s: size, t: 0, life: 0.7, delay }); for (let q = 0; q < 6; q++) S.fx.push({ k: 'debris', x, y, vx: (Math.random() - 0.5) * 420, vy: -150 - Math.random() * 300, t: 0, life: 0.9, delay, r: Math.random() * 6 }); };
  const aim8 = (ax, ay, face) => { if (Math.abs(ax) < 0.3 && Math.abs(ay) < 0.3) return { x: face, y: 0 }; const an = Math.round(Math.atan2(ay, ax) / (Math.PI / 4)) * (Math.PI / 4); return { x: Math.cos(an), y: Math.sin(an) }; };
  // guns from the flying capsules: Spread, Laser (pierces), Flame (big, 2 dmg), Homing missiles (2 dmg)
  const JGUN = { N: { cd: 0.17, sp: 760, dmg: 1, life: 1.4 }, S: { cd: 0.2, sp: 760, dmg: 1, life: 1.2, fan: [-0.22, 0, 0.22] }, L: { cd: 0.28, sp: 1350, dmg: 2, life: 1.0, pierce: true }, F: { cd: 0.22, sp: 560, dmg: 2, life: 0.85, big: 9 }, H: { cd: 0.28, sp: 540, dmg: 2, life: 2.2, home: true } };
  const JGNAME = { S: 'SPREAD GUN', L: 'LASER', F: 'FLAME GUN', H: 'HOMING MISSILES' }, JGCOL = { S: '#ff9a2a', L: '#4ad8ff', F: '#ff4a2a', H: '#7aff5a' };
  // boss geometry: weak spots (take damage), contact zones (hurt you)
  const jBossHits = B => { if (!B.on || B.dead || B.intro > 1.2) return [];
    if (B.k === 'jet') return B.x > CAMMAX - 100 && B.x < CAMMAX + 1380 ? [{ x: B.x, y: B.y, r: 70 }, { x: B.x - B.face * 90, y: B.y, r: 40 }] : [];
    if (B.k === 'yeti') { const cr = (B.crouch || 0) * 30, f = B.face || -1; return [{ x: B.x + 20 * f, y: B.y - 268 + cr, r: 52 }, { x: B.x, y: B.y - 160 + cr, r: 92 }]; }
    if (B.k === 'worm') return B.hy < 640 ? [{ x: B.hx, y: B.hy, r: 42 }] : [];
    if (B.k === 'queen') return B.eye > 0.5 ? [{ x: B.x, y: B.y, r: 54 }] : [];
    return []; };
  const jBossTouch = B => { if (!B.on || B.dead) return [];
    if (B.k === 'jet') return [{ x: B.x, y: B.y, r: 55 }];
    if (B.k === 'yeti') { const cr = (B.crouch || 0) * 30; return [{ x: B.x, y: B.y - 150 + cr, r: 80 }, { x: B.x, y: B.y - 40, r: 50 }]; }
    if (B.k === 'worm') return (B.segs || []).filter(s => s.y < 650).map(s => ({ x: s.x, y: s.y, r: s.r - 4 })).concat(B.hy < 650 ? [{ x: B.hx, y: B.hy, r: 34 }] : []);
    if (B.k === 'queen') return [{ x: B.x, y: B.y, r: 150 }].concat(B.sweep === 'go' ? [{ x: B.tipX - 10, y: 578, r: 26 }] : []);
    return []; };
  const jBossMid = B => B.k === 'yeti' ? { x: B.x, y: B.y - 160 } : B.k === 'worm' ? { x: B.hx, y: B.hy } : { x: B.x, y: B.y };

  MG.def({
    id: 'junglecommandos', name: 'Jungle Commandos', type: 'Marathon', controls: 'Move + aim · A jump · hold B to fire', dur: 0,
    rows: [['stick', 'Run · aim in 8 directions · hold DOWN to lie flat'], ['a', 'Jump (onto ledges, over pits)'], ['b', 'Hold to fire']],
    how: 'A 5-zone marathon, side by side. Run right, aim with the stick (8 directions, down to lie flat) and hold B to fire. Shoot the flying capsules for new guns: S spread, L laser, F flame, H homing missiles. Every zone plays differently: piranha rivers and bunkers, canyon rockfalls, slippery ice with icicles and blizzards, foundry crushers, vents and conveyor belts, and a low-gravity alien hive with acid drips. Bosses: the Fortress Gate, the Sky Breaker jet, the Frost Titan, the Magma Serpent and the Hive Monarch. Hit −1, pit −2; final boss hit +5. Most points after all 5 zones wins.',
    wins: 'Most points after the 5th boss falls.',
    init(m, S) {
      S.p = [0, 1, 2, 3].map(() => ({ pts: 0 }));
      this.load(m, S, 0);
    },
    // start level k: fresh geometry, enemies, hazards and boss; points carry over
    load(m, S, k) {
      jSetLevel(k); S.lv = k; S.lt = 0; S.trans = 2.6;
      S.cam = 0; S.b = []; S.eb = []; S.fx = []; S.items = []; S.waves = []; S.spawnT = 2; S.droneT = 6; S.capT = 6; S.end = 0; S.timeUp = false;
      S.tur = JTUR.map(([x, y, lock]) => ({ x, y, hp: lock ? 30 : 2, max: lock ? 30 : 2, lock: !!lock, cd: 1 + Math.random(), dead: false }));
      const G = jGeo(k);
      S.en = G.fixed.map(([kind, x, y]) => ({ k: kind, x, y, hp: 2, cd: R.range(1, 3), fixed: true }));
      S.vents = G.vents.map(([x, y], q) => ({ x, y, off: q * 1.3 }));
      S.z = { pits: G.pits.map(([a, b]) => ({ a, b, t: R.range(0.5, 2.5) })), crush: G.crush.map(([x, y], q) => ({ x, y, off: q * 0.9 })), belts: G.belts, drips: G.drips.map((x, q) => ({ x, c: q * 0.37 % 2.6 })),
        ice: G.icicles.map(x => ({ x, st: 'hang', t: 0 })), warn: [], rockT: 3, gustT: 7, gust: 0 };
      S.boss = { k: JLV.bk, hp: JLV.hp, max: JLV.hp, cd: 2.5, flash: 0, dmg: [0, 0, 0, 0], dead: false, rot: 0, on: false };
      S.p = S.p.map((Q, i) => ({ x: 80 + i * 50, y: 600, vx: 0, vy: 0, on: true, gnd: true, face: 1, aim: { x: 1, y: 0 }, cd: 0, inv: 1.5, gun: 'N', gunT: 0, pts: Q.pts, prone: false, run: 0 }));
    },
    hurt(m, S, i, why) { const P = S.p[i]; if (P.inv > 0) return; P.pts = Math.max(0, P.pts - 1); P.inv = 2; P.vy = -300; P.on = false; P.vx = -160 * P.face; MGH.pop(why || '-1', P.x - S.cam, P.y - 70, '#ff6a6a', 20); if (!m.bot(i)) Sfx.bad(); },
    // ---------------------------------------------------------------- the creative bosses (levels 2-5)
    bossStart(m, S, B) { const A = CAMMAX; B.on = true; B.t = 0; B.intro = 2.2; B.cyc = 0; B.cd = 1;
      if (B.k === 'jet') Object.assign(B, { x: A + 1600, y: 180, face: -1, st: 'intro', stT: 2.2, pt: 0, tilt: 0 });
      if (B.k === 'yeti') Object.assign(B, { x: A + 1000, y: -420, vy: 0, face: -1, st: 'intro', stT: 9, air: true, crouch: 0, lift: 0, arm: 0 });
      if (B.k === 'worm') Object.assign(B, { pits: [A + 390, A + 930], at: 1, st: 'under', stT: 2.2, nx: { k: 'leap', from: 1, to: 0 }, hx: A + 930, hy: 760, ang: 0, segs: [], open: 0 });
      if (B.k === 'queen') Object.assign(B, { x0: A + 1070, x: A + 1070, y: 900, eye: 0, ec: 0, st: 'rise', stT: 2.2, tipX: A + 900, sweep: null });
      if (!Settings.test) Sfx.boom(); },
    bossNext(B, st, dur) { B.st = st; B.stT = dur; B.dur = dur; B.did = 0; },
    bossAI(m, S, B, dt, near, shoot) { const A = CAMMAX; B.t += dt; B.stT -= dt; B.intro = Math.max(0, B.intro - dt); const e = (B.dur || 0) - B.stT;
      const nP = (x, y) => near(x, y).P || S.p[0];
      if (B.k === 'jet') {
        if (B.st === 'intro') { B.x += (A + 950 - B.x) * Math.min(1, dt * 1.6); B.y += (190 - B.y) * Math.min(1, dt * 2); if (B.stT <= 0) this.bossNext(B, 'strafe', 5.5); }
        else if (B.st === 'strafe') { B.pt += dt; const tx = A + 640 + Math.sin(B.pt * 0.9) * 430, ty = 190 + Math.sin(B.pt * 1.8) * 55, ox = B.x; B.x += (tx - B.x) * Math.min(1, dt * 3); B.y += (ty - B.y) * Math.min(1, dt * 3);
          if (Math.abs(B.x - ox) > 0.6) B.face = B.x < ox ? -1 : 1; B.tilt = clamp((ty - B.y) * 0.004, -0.15, 0.15);
          B.cd -= dt; if (B.cd <= 0) { B.cd = 1.5; const P = nP(B.x, B.y); shoot(B.x + B.face * 150, B.y + 6, P.x, P.y - 30, 300, [-0.2, 0, 0.2]); if (!Settings.test) Sfx.tone(300, 0.06, 'square', 0.03, 200); }
          if (B.stT <= 0) this.bossNext(B, 'exit', 9); }
        else if (B.st === 'exit') { B.face = 1; B.tilt = -0.12; B.x += 760 * dt; B.y += (150 - B.y) * Math.min(1, dt * 2); if (B.x > A + 1550) { this.bossNext(B, 'run', 9); B.x = A + 1550; B.y = 330; B.face = -1; B.cd = 0; B.tilt = 0.05; } }
        else if (B.st === 'run') { B.x -= 540 * dt; B.cd -= dt;
          if (B.cd <= 0 && B.x > A + 40 && B.x < A + 1240) { B.cd = 0.3; S.eb.push({ x: B.x, y: B.y + 34, vx: -180, vy: 40, t: 0, g: 900, shell: true, bomb: true }); if (!Settings.test) Sfx.tone(200, 0.05, 'triangle', 0.03, 120); }
          if (B.x < A - 420) { this.bossNext(B, 'enter', 9); B.x = A + 1550; B.y = 220; B.face = -1; B.tilt = 0; } }
        else if (B.st === 'enter') { B.x += (A + 1000 - B.x) * Math.min(1, dt * 2.2); B.y += (230 - B.y) * Math.min(1, dt * 2); if (Math.abs(B.x - A - 1000) < 30) { if (B.cyc++ % 2) this.bossNext(B, 'strafe', 5.5); else { this.bossNext(B, 'missile', 2.8); B.cd = 0.4; } } }
        else if (B.st === 'missile') { B.y = 230 + Math.sin(B.t * 3) * 14; B.cd -= dt; if (B.cd <= 0 && e < 2) { B.cd = 0.6; S.en.push({ k: 'rocket', x: B.x - 40, y: B.y + 60, hp: 1, t: 0, vx: -60, vy: 120 }); if (!Settings.test) Sfx.tone(500, 0.08, 'sawtooth', 0.03, 200); }
          if (B.stT <= 0) this.bossNext(B, 'strafe', 5.5); }
        return; }
      if (B.k === 'yeti') {
        const land = () => { B.y = 600; B.vy = 0; B.air = false; S.waves.push({ x: B.x - 70, dir: -1, y: 600 }, { x: B.x + 70, dir: 1, y: 600 }); MGH.shake && MGH.shake(10); if (!Settings.test) Sfx.boom(); };
        const pick = () => { const opts = ['stomp', 'throw', 'leap', 'breath'].filter(s => s !== B.last); const s = R.pick(opts); B.last = s; this.bossNext(B, s, { stomp: 1.1, throw: 1.3, leap: 9, breath: 1.2 }[s]); B.crouch = 0; };
        B.lift = 0; B.roar = false;
        if (B.st === 'intro') { B.vy += 1700 * dt; B.y += B.vy * dt; if (B.y >= 600) { land(); this.bossNext(B, 'idle', 1.4); } }
        else if (B.st === 'idle') { const P = nP(B.x, B.y - 100); B.face = P.x < B.x ? -1 : 1; if (Math.abs(P.x - B.x) > 260) B.x = clamp(B.x + B.face * 60 * dt, A + 200, A + 1120); B.arm = Math.max(0, B.arm - dt * 3); if (B.stT <= 0) pick(); }
        else if (B.st === 'stomp') { B.lift = e < 0.7 ? e / 0.7 : Math.max(0, 1 - (e - 0.7) * 8); if (e >= 0.7 && !B.did) { B.did = 1; land(); } if (B.stT <= 0) this.bossNext(B, 'idle', 1.1); }
        else if (B.st === 'throw') { B.arm = e < 0.7 ? e / 0.7 : Math.max(0, 1 - (e - 0.7) * 4); B.hold = e < 0.7; const P = nP(B.x, B.y - 100); B.face = P.x < B.x ? -1 : 1;
          if (e >= 0.7 && !B.did) { B.did = 1; const sx = B.x + B.face * 60, sy = B.y - 330, T = 1.1, vx = (P.x - sx) / T, vy = (P.y - 10 - sy) / T - 0.5 * 900 * T; S.eb.push({ x: sx, y: sy, vx, vy, t: 0, g: 900, shell: true, big: true, r: 26 }); if (!Settings.test) Sfx.tone(180, 0.1, 'triangle', 0.04, 90); }
          if (B.stT <= 0) this.bossNext(B, 'idle', 1.1); }
        else if (B.st === 'breath') { B.roar = e > 0.3 && e < 0.9; const P = nP(B.x, B.y - 100); B.face = P.x < B.x ? -1 : 1;
          if (e >= 0.4 && !B.did) { B.did = 1; shoot(B.x + B.face * 40, B.y - 244, P.x, P.y - 30, 330, [-0.32, -0.16, 0, 0.16, 0.32]); S.eb.slice(-5).forEach(b => { b.shard = true; }); if (!Settings.test) Sfx.tone(900, 0.2, 'sawtooth', 0.03, 300); }
          if (B.stT <= 0) this.bossNext(B, 'idle', 1.1); }
        else if (B.st === 'leap') { if (!B.air) { B.crouch = Math.min(1, e / 0.45); if (e >= 0.45) { B.crouch = 0; B.air = true; B.tx = B.x > A + 640 ? A + 260 : A + 1030; B.vx = (B.tx - B.x) / 1.1; B.vy = -935; B.face = B.vx < 0 ? -1 : 1; } }
          else { B.vy += 1700 * dt; B.x += B.vx * dt; B.y += B.vy * dt; if (B.vy > 0 && B.y >= 600) { land(); this.bossNext(B, 'idle', 1.3); } } }
        return; }
      if (B.k === 'worm') {
        const P0 = B.pits; B.open = Math.max(0, B.open - dt * 2);
        const path = (q, a, b) => q < 0 ? { x: a, y: 700 - q * 500 } : q > 1 ? { x: b, y: 700 + (q - 1) * 500 } : { x: a + (b - a) * q, y: 700 - 4 * 480 * q * (1 - q) };
        if (B.st === 'under') { B.hy = 760; B.segs = []; if (B.stT <= 0) { const n = B.nx; if (n.k === 'leap') this.bossNext(B, 'leap', 1.9); else this.bossNext(B, 'peek', 2.9); } }
        else if (B.st === 'leap') { const n = B.nx, a = P0[n.from], b = P0[n.to], q = e / 1.9, h = path(q, a, b), h2 = path(q + 0.01, a, b);
          B.hx = h.x; B.hy = h.y; B.ang = Math.atan2(h2.y - h.y, h2.x - h.x); B.segs = []; for (let k = 1; k <= 13; k++) { const s = path(q - k * 0.045, a, b); B.segs.push({ x: s.x, y: s.y, r: 34 - k * 1.3 }); }
          if (q > 0.5 && !B.did) { B.did = 1; B.open = 1; for (let d = -2; d <= 2; d++) S.eb.push({ x: B.hx, y: B.hy + 20, vx: d * 90, vy: 120, t: 0, g: 500, blob: true, fire: true }); if (!Settings.test) Sfx.tone(140, 0.2, 'sawtooth', 0.04, 80); }
          if (Math.abs(q - 0.02) < 0.02 || Math.abs(q - 0.98) < 0.02) for (let k = 0; k < 2; k++) S.fx.push({ k: 'debris', x: h.x, y: 648, vx: R.range(-200, 200), vy: R.range(-500, -250), t: 0, life: 0.8, r: 0, lava: true });
          if (q >= 1.6) { B.at = n.to; const r = Math.random() < 0.5; B.nx = r ? { k: 'leap', from: B.at, to: 1 - B.at } : { k: 'peek', at: Math.random() < 0.5 ? 0 : 1 }; if (B.nx.k === 'leap') { B.nx.from = Math.random() < 0.5 ? 0 : 1; B.nx.to = 1 - B.nx.from; } this.bossNext(B, 'under', 0.8); } }
        else if (B.st === 'peek') { const n = B.nx, px = P0[n.at], hgt = e < 0.4 ? e / 0.4 : e > 2.5 ? Math.max(0, (2.9 - e) / 0.4) : 1, side = px < A + 640 ? 1 : -1;
          B.hx = px + Math.sin(B.t * 2) * 10; B.hy = 700 - hgt * 300 + Math.sin(B.t * 3) * 10; B.ang = -Math.PI / 2 + side * 0.9 + Math.sin(B.t * 2) * 0.15;
          B.segs = []; for (let k = 1; k <= 6; k++) B.segs.push({ x: px + Math.sin(B.t * 2 - k * 0.5) * 8, y: B.hy + 30 + k * 34, r: 32 - k });
          [0.8, 1.5, 2.2].forEach((tt, q) => { if (e >= tt && B.did <= q) { B.did = q + 1; B.open = 1; const P = nP(B.hx, B.hy), T = 1.0, vx = (P.x - B.hx) / T, vy = (P.y - 20 - B.hy) / T - 0.5 * 900 * T; S.eb.push({ x: B.hx, y: B.hy, vx, vy, t: 0, g: 900, blob: true, fire: true, r: 10 }); if (!Settings.test) Sfx.tone(160, 0.1, 'square', 0.03, 90); } });
          if (B.stT <= 0) { const r = Math.random() < 0.6; B.nx = r ? { k: 'leap', from: n.at, to: 1 - n.at } : { k: 'peek', at: 1 - n.at }; this.bossNext(B, 'under', 0.8); } }
        return; }
      if (B.k === 'queen') {
        B.ec += dt; const open = (B.ec % 5.6) < 3.4; B.eye += ((open ? 1 : 0) - B.eye) * Math.min(1, dt * 6);
        const P = nP(B.x, B.y); B.lookX = clamp((P.x - B.x) / 400, -1, 1);
        if (B.st === 'rise') { B.y += (420 - B.y) * Math.min(1, dt * 2.2); if (B.stT <= 0) this.bossNext(B, 'idle', 1); return; }
        B.x = B.x0 + Math.sin(B.t * 0.5) * 50; B.y = 420 + Math.sin(B.t * 1.1) * 28;
        if (B.st === 'idle') { B.sweep = null; if (B.stT <= 0) { const seq = ['sweep', 'laser', 'spores', 'sweep', 'larva', 'laser']; const s = seq[B.cyc++ % seq.length]; this.bossNext(B, s, { sweep: 3.1, laser: 1.8, spores: 1.4, larva: 1.2 }[s]); } }
        else if (B.st === 'sweep') { const L0 = B.x - 140, L1 = A + 30;
          if (e < 0.8) { B.sweep = 'wind'; B.tipX = L0 - 40 + Math.sin(e * 20) * 6; } else if (e < 1.9) { B.sweep = 'go'; B.tipX = L0 + (L1 - L0) * ((e - 0.8) / 1.1); } else { B.sweep = 'go'; B.tipX = L1 + (L0 - L1) * Math.min(1, (e - 1.9) / 1.2); }
          if (B.stT <= 0) { B.sweep = null; this.bossNext(B, 'idle', 0.9); } }
        else if (B.st === 'laser') { [0.3, 1.0].forEach((tt, q) => { if (e >= tt && B.did <= q) { B.did = q + 1; B.ec = Math.min(B.ec % 5.6, 2.5) + Math.floor(B.ec / 5.6) * 5.6; shoot(B.x - 40, B.y, P.x, P.y - 30, 300, [-0.24, 0, 0.24]); if (!Settings.test) Sfx.tone(1100, 0.12, 'sawtooth', 0.03, 500); } }); if (B.stT <= 0) this.bossNext(B, 'idle', 0.9); }
        else if (B.st === 'spores') { [0.2, 0.6, 1.0].forEach((tt, q) => { if (e >= tt && B.did <= q) { B.did = q + 1; const a = -2.2 + q * 0.6; S.en.push({ k: 'spore', x: B.x + Math.cos(a) * 160, y: B.y + Math.sin(a) * 130, hp: 1, t: 0 }); } }); if (B.stT <= 0) this.bossNext(B, 'idle', 0.9); }
        else if (B.st === 'larva') { if (e >= 0.4 && !B.did) { B.did = 1; [-1, 1].forEach(d => S.en.push({ k: 'leaper', x: B.x - 120 + d * 30, y: 560, vx: -90, vy: -300, hp: 1, jt: R.range(0.6, 1.4) })); } if (B.stT <= 0) this.bossNext(B, 'idle', 0.9); }
        return; }
    },
    update(m, S, dt) {
      jSetLevel(S.lv);
      if (S.trans > 0) { S.trans -= dt; return; }
      if (S.end) { S.end -= dt; if (S.end <= 0) { if (S.lv < JLEVELS.length - 1) this.load(m, S, S.lv + 1); else m.finish(this.score(m, S)); } return; }
      S.lt += dt;
      // safety net (no visible timer): a level that somehow drags on past 4 minutes ends without the boss bonus
      if (S.lt > 240 && !S.boss.dead) { S.boss.dead = true; S.end = 2.5; S.timeUp = true; return; }
      const grav = 1700 * (JLV.grav || 1), Z = S.z, hz = JLV.hz, B = S.boss, gate = B.k === 'gate';
      const lead = Math.max(...S.p.map(P => P.x)), lockT = S.tur.find(T => T.lock && !T.dead); S.lockT = lockT; S.cam = clamp(Math.max(S.cam, lead - 700), 0, lockT ? Math.min(CAMMAX, lockT.x - 1000) : CAMMAX);
      const nearBoss = S.cam >= CAMMAX - 40;
      if (nearBoss && !gate && !B.on && !B.dead) this.bossStart(m, S, B);
      const gusting = hz.includes('gust') && !nearBoss && Z.gust > 0 && Z.gust < 2.3;
      // ---------------- players
      S.p.forEach((P, i) => {
        const a = m.axis(i); P.inv = Math.max(0, P.inv - dt); P.cd -= dt; if (P.gun !== 'N') { P.gunT -= dt; if (P.gunT <= 0) P.gun = 'N'; }
        P.prone = P.on && a.y > 0.55 && Math.abs(a.x) < 0.35;
        const tvx = P.prone ? 0 : (Math.abs(a.x) > 0.25 ? Math.sign(a.x) * 230 : 0), icy = hz.includes('ice') && P.on && P.gnd;
        if (P.on) P.vx += (tvx - P.vx) * Math.min(1, dt * (icy ? 2.6 : 14)); else P.vx += (tvx - P.vx) * Math.min(1, dt * 4);
        if (Math.abs(a.x) > 0.25) P.face = Math.sign(a.x);
        P.aim = P.prone ? { x: P.face, y: 0 } : aim8(a.x, P.on && a.y > 0.3 ? 0 : a.y, P.face);
        if (m.bot(i) && P.baim && !P.prone) { P.aim = P.baim; if (Math.abs(P.baim.x) > 0.1) P.face = Math.sign(P.baim.x); }
        if (m.pressed(i, 'a') && P.on) { P.vy = -640; P.on = false; if (!m.bot(i)) Sfx.tone(520, 0.05, 'triangle', 0.04, 300); }
        if (!m.held(i, 'a') && P.vy < -250) P.vy = -250;
        let dx = P.vx * dt; if (gusting) dx -= 125 * dt;
        if (P.on && P.gnd) { const bl = Z.belts.find(b => P.x > b[0] && P.x < b[1] && Math.abs(P.y - b[2]) < 2); if (bl) dx += bl[3] * 95 * dt; }
        // walls: a higher ground segment blocks you until you jump onto it
        let nx = clamp(P.x + dx, S.cam + 24, S.cam + 1256); const gyN = jGroundAt(nx + Math.sign(dx || P.face) * 10);
        if (gyN !== null && gyN < P.y - 4) nx = P.x;
        P.x = nx; P.run += Math.abs(P.vx) * dt;
        const py = P.y; P.vy += grav * dt; P.y += P.vy * dt; P.on = false;
        if (P.vy >= 0) { const gy = jGroundUnder(P.x, py); if (gy !== null && py <= gy + 1 && P.y >= gy) { P.y = gy; P.vy = 0; P.on = true; P.gnd = true; }
          if (!P.on && !(a.y > 0.55)) JPLAT.forEach(([x0, x1, y]) => { if (P.x > x0 && P.x < x1 && py <= y + 1 && P.y >= y) { P.y = y; P.vy = 0; P.on = true; P.gnd = false; } }); }
        if (P.y > 780) { P.pts = Math.max(0, P.pts - 2); MGH.pop('-2', P.x - S.cam, 640, '#ff6a6a', 20); const sx = S.cam + 140; P.x = sx; P.y = (jGroundAt(sx) || 600) - 200; P.vy = 0; P.inv = 2; }
        // fire
        if (m.held(i, 'b') && P.cd <= 0) { const W = JGUN[P.gun]; P.cd = W.cd; const ox = P.x + P.aim.x * 40, oy = P.prone ? P.y - 6 : P.y - 24 + P.aim.y * 38, an = Math.atan2(P.aim.y, P.aim.x);
          (W.fan || [0]).forEach(d => S.b.push({ x: ox, y: oy, vx: Math.cos(an + d) * W.sp, vy: Math.sin(an + d) * W.sp, o: i, t: 0, dmg: W.dmg, life: W.life, kind: P.gun, pierce: !!W.pierce, hits: W.pierce ? [] : null, big: W.big || 0, home: !!W.home, ph: Math.random() * 6 })); P.flash = 0.07; P.fx = ox; P.fy = oy; P.fan = an;
          if (!m.bot(i)) Sfx.tone({ N: 1200, S: 900, L: 1600, F: 420, H: 700 }[P.gun], 0.03, P.gun === 'L' ? 'sine' : 'square', 0.02, 700); }
      });
      // ---------------- spawns (none while a creative boss is on stage)
      const quiet = nearBoss && !gate, endX = gate ? BOSSX - 40 : JW - 220;
      S.spawnT -= dt; if (S.spawnT <= 0 && !quiet) { S.spawnT = nearBoss ? 3.2 : R.range(1.2, 2.0); const sx = S.cam + 1320, gy = jGroundAt(sx);
        const kind = R.pick(JLV.ground), mk = (x, y) => kind === 'leaper' ? { k: 'leaper', x, y, vx: -90, vy: 0, hp: 1, jt: R.range(0.8, 2) } : kind === 'boulder' ? { k: 'boulder', x, y, vx: -175, vy: 0, hp: 2, rot: 0 } : kind === 'slug' ? { k: 'slug', x, y, vx: -55, vy: 0, hp: 2, cd: R.range(2, 3.5) } : kind === 'skier' ? { k: 'skier', x, y, vx: -290, vy: 0, hp: 1, ht: R.range(0.8, 2) } : { k: 'bot', x, y, vx: -110, vy: 0, hp: 1, cd: R.range(1, 2.5) };
        if (gy !== null && sx < endX) S.en.push(mk(sx, gy));
        else if (nearBoss && gate) S.en.push(mk(BOSSX - 30, 600)); }
      S.droneT -= dt; if (S.droneT <= 0 && !quiet) { const kind = R.pick(JLV.air); S.droneT = kind === 'saucer' ? R.range(6, 8) : R.range(3.5, 5.5);
        S.en.push(kind === 'saucer' ? { k: 'saucer', x: S.cam + 1320, y: R.range(180, 240), t: 0, hp: 2, cd: 2 } : kind === 'hawk' ? { k: 'hawk', x: S.cam + 1320, y: R.range(130, 190), vx: -170, vy: 0, st: 'cruise', t: 0, hp: 1 } : kind === 'bat' ? { k: 'bat', x: S.cam + 1320, y0: R.range(220, 380), y: 300, t: 0, hp: 1 } : { k: 'drone', x: S.cam + 1320, y0: R.range(230, 360), t: 0, hp: 1, cd: 1.5 }); }
      S.capT -= dt; if (S.capT <= 0) { S.capT = 13; S.en.push({ k: 'cap', x: S.cam - 30, y0: 190, t: 0, hp: 1, gun: R.pick(['S', 'L', 'F', 'H']) }); }
      const near = (x, y) => { let best = null, bd = 1e9; S.p.forEach(P => { const d = Math.hypot(P.x - x, P.y - 30 - y); if (d < bd) { bd = d; best = P; } }); return { P: best, d: bd }; };
      const shoot = (x, y, tx, ty, sp, spread = [0]) => { const an = Math.atan2(ty - y, tx - x); spread.forEach(d => S.eb.push({ x, y, vx: Math.cos(an + d) * sp, vy: Math.sin(an + d) * sp, t: 0 })); };
      S.en.forEach(E => {
        if (E.k === 'bot') { E.x += E.vx * dt; const gy = jGroundUnder(E.x, E.y); E.vy += grav * dt; const py = E.y; E.y += E.vy * dt; if (gy !== null && py <= gy + 1 && E.y >= gy) { E.y = gy; E.vy = 0; } if (E.y > 800) E.dead = true;
          const gN = jGroundAt(E.x - 12); if (gN !== null && gN < E.y - 4) { E.vy = -600; }
          E.cd -= dt; if (E.cd <= 0 && E.x < S.cam + 1260) { E.cd = R.range(2, 3.2); const n = near(E.x, E.y - 30); if (n.P && n.d < 800) shoot(E.x - 36, E.y - 12, n.P.x, n.P.y - 30, 300); } }
        if (E.k === 'drone') { E.t += dt; E.x -= 130 * dt; E.y = E.y0 + Math.sin(E.t * 2.2) * 50; E.cd -= dt; if (E.cd <= 0) { E.cd = 2.4; const n = near(E.x, E.y); if (n.P && n.d < 700) shoot(E.x, E.y + 10, n.P.x, n.P.y - 30, 260); } if (E.x < S.cam - 60) E.dead = true; }
        if (E.k === 'cap') { E.t += dt; E.x += 170 * dt; E.y = E.y0 + Math.sin(E.t * 3) * 30; if (E.x > S.cam + 1340) E.dead = true; }
        const onScr = E.x < S.cam + 1270 && E.x > S.cam - 20;
        // walkers that obey gravity and ground: leapers, boulders, slugs, skiers
        if (E.k === 'leaper' || E.k === 'boulder' || E.k === 'slug' || E.k === 'slugling' || E.k === 'skier') {
          const py = E.y; E.vy = (E.vy || 0) + grav * dt; E.x += E.vx * dt; E.y += E.vy * dt; const gy = jGroundUnder(E.x, py); E.air = true;
          if (gy !== null && py <= gy + 1 && E.y >= gy) { E.y = gy; E.vy = 0; E.air = false; if (E.k === 'leaper' && Math.abs(E.vx) > 100) E.vx = -90; }
          if (E.y > 800) E.dead = true;
          const gN = jGroundAt(E.x + Math.sign(E.vx || -1) * 14); if (!E.air && gN !== null && gN < E.y - 4) E.vy = E.k === 'boulder' ? -560 : -620;
          if (E.k === 'boulder') E.rot = (E.rot || 0) + E.vx * dt / 22;
          if (E.k === 'skier' && !E.air && onScr) { E.ht -= dt; if (E.ht <= 0) { E.ht = R.range(1.4, 2.6); E.vy = -420; } }
          if (E.k === 'leaper' && !E.air && onScr) { E.jt -= dt; const n = near(E.x, E.y - 20); if (E.jt <= 0 && n.P && Math.abs(n.P.x - E.x) < 520) { E.jt = R.range(1.6, 2.8); E.vy = -640; E.vx = clamp((n.P.x - E.x) * 1.1, -330, 330); E.air = true; } }
          if (E.k === 'slug' && onScr) { E.cd -= dt; if (E.cd <= 0) { E.cd = R.range(2.6, 3.8); const n = near(E.x, E.y - 20); if (n.P && n.d < 700) { const T = 1.0, vx = (n.P.x - E.x) / T, vy = (n.P.y - 20 - (E.y - 20)) / T - 0.5 * 900 * T; S.eb.push({ x: E.x, y: E.y - 24, vx, vy, t: 0, g: 900, blob: true }); } } } }
        if (E.k === 'mortar' && onScr) { const n = near(E.x, E.y - 30); if (n.P) E.ang = Math.atan2(-1, (n.P.x - E.x) / 400); E.cd -= dt; if (E.cd <= 0 && n.P) { E.cd = R.range(2.6, 3.6); const T = 1.3, vx = (n.P.x - E.x) / T, vy = (n.P.y - 10 - (E.y - 50)) / T - 0.5 * 900 * T; S.eb.push({ x: E.x, y: E.y - 50, vx, vy, t: 0, g: 900, shell: true }); if (!Settings.test) Sfx.tone(160, 0.08, 'square', 0.03, 90); } }
        if (E.k === 'pod' && onScr) { E.cd -= dt; if (E.cd <= 0) { E.cd = R.range(3, 4); S.en.push({ k: 'spore', x: E.x, y: E.y - 44, hp: 1, t: 0 }); } }
        if (E.k === 'spore' || E.k === 'rocket') { E.t += dt; const n = near(E.x, E.y), sp = E.k === 'rocket' ? 175 : 95; if (n.P) { const dx = n.P.x - E.x, dy = n.P.y - 30 - E.y, d = Math.hypot(dx, dy) || 1; E.vx = (E.vx || 0) + (dx / d * sp - (E.vx || 0)) * Math.min(1, dt * 2); E.vy = (E.vy || 0) + (dy / d * sp - (E.vy || 0)) * Math.min(1, dt * 2); E.x += E.vx * dt; E.y += E.vy * dt + (E.k === 'spore' ? Math.sin(E.t * 4) * 20 * dt : 0); } if (E.t > (E.k === 'rocket' ? 5 : 7)) { E.dead = true; jBoom(S, E.x, E.y, 18); } }
        if (E.k === 'saucer') { E.t += dt; const n = near(E.x, E.y); if (E.t < 11 && n.P) E.x += clamp(n.P.x - E.x, -150, 150) * dt * 1.2; else E.x -= 220 * dt; E.y += Math.sin(E.t * 2) * 15 * dt; E.cd -= dt;
          if (E.cd <= 0 && n.P && Math.abs(n.P.x - E.x) < 40) { E.cd = 1.7; S.eb.push({ x: E.x, y: E.y + 10, vx: 0, vy: 330, t: 0 }); } if (E.x < S.cam - 60) E.dead = true; }
        if (E.k === 'hawk') { E.t += dt;
          if (E.st === 'cruise') { E.x += E.vx * dt; E.y += Math.sin(E.t * 3) * 20 * dt; const n = near(E.x, E.y); if (n.P && n.P.x < E.x && E.x - n.P.x < 320 && E.x < S.cam + 1240) { E.st = 'dive'; const dx = n.P.x - E.x, dy = n.P.y - 30 - E.y, d = Math.hypot(dx, dy) || 1; E.vx = dx / d * 430; E.vy = dy / d * 430; E.dv = 0; if (!Settings.test) Sfx.tone(1400, 0.12, 'sine', 0.02, 700); } }
          else if (E.st === 'dive') { E.x += E.vx * dt; E.y += E.vy * dt; E.dv += dt; if (E.dv > 0.9 || E.y > 560) { E.st = 'climb'; E.vx = -240; E.vy = -330; } }
          else { E.x += E.vx * dt; E.y += E.vy * dt; E.vy += 120 * dt; }
          if (E.x < S.cam - 60 || E.y < -40) E.dead = true; }
        if (E.k === 'bat') { E.t += dt; const n = near(E.x, E.y); if (n.P) E.y0 += clamp(n.P.y - 70 - E.y0, -50, 50) * dt; E.x -= 150 * dt; E.y = E.y0 + Math.sin(E.t * 2.6) * 80; if (E.x < S.cam - 60) E.dead = true; }
        if (E.k === 'fish') { E.vy += 1200 * dt; E.y += E.vy * dt; if (E.y > 730 && E.vy > 0) E.dead = true; }
        if (E.x < S.cam - 120) E.dead = true;
      });
      S.tur.forEach(T => { if (T.dead || T.x < S.cam - 40 || T.x > S.cam + 1280) return; const n = near(T.x, T.y - 30); T.ang = Math.atan2(n.P.y - 30 - (T.y - 30), n.P.x - T.x); T.cd -= dt; if (T.cd <= 0) { T.cd = 1.9; shoot(T.x + Math.cos(T.ang) * 26, T.y - 30 + Math.sin(T.ang) * 26, n.P.x, n.P.y - 30, 320); } });
      B.flash = Math.max(0, B.flash - dt);
      if (gate && nearBoss && !B.dead) { B.cd -= dt; B.rot += dt; if (B.cd <= 0) { const n = near(BOSSX + 40, 545), bx = BOSSX + 20, by = 545; B.cd = 2.1; shoot(bx, by, n.P.x, n.P.y - 30, 280, [-0.25, 0, 0.25]); } }
      if (!gate && B.on && !B.dead) this.bossAI(m, S, B, dt, near, shoot);
      // ---------------- zone hazards
      if (hz.includes('fish')) Z.pits.forEach(pt => { const cx = (pt.a + pt.b) / 2; if (cx < S.cam - 40 || cx > S.cam + 1320) return; pt.t -= dt; if (pt.t <= 0) { pt.t = R.range(2.4, 3.8); S.en.push({ k: 'fish', x: cx + R.range(-20, 20), y: 700, vy: -820, hp: 1 }); } });
      if (hz.includes('rockfall') && !nearBoss) { Z.rockT -= dt; if (Z.rockT <= 0) { Z.rockT = R.range(1.5, 2.5); const P = R.pick(S.p), x = clamp(P.x + R.range(-140, 260), S.cam + 60, S.cam + 1240); Z.warn.push({ x, y: jGroundAt(x) ?? 690, t: 0.9 }); } }
      Z.warn.forEach(W => { W.t -= dt; if (W.t <= 0) { W.dead = true; S.eb.push({ x: W.x, y: 40, vx: 0, vy: 160, t: 0, g: 1400, rock: true, r: 20, rot: Math.random() * 6 }); } }); Z.warn = Z.warn.filter(W => !W.dead);
      Z.ice.forEach(I => { if (I.st === 'hang') { if (S.p.some(P => P.x > I.x - 230 && P.x < I.x + 20)) { I.st = 'shake'; I.t = 0.45; } } else if (I.st === 'shake') { I.t -= dt; if (I.t <= 0) { I.st = 'gone'; S.eb.push({ x: I.x, y: 118, vx: 0, vy: 0, t: 0, g: 1500, ice: true, r: 13 }); if (!Settings.test) Sfx.tone(1800, 0.06, 'triangle', 0.02, 900); } } });
      if (hz.includes('gust')) { Z.gust = Math.max(0, Z.gust - dt); Z.gustT -= dt; if (Z.gustT <= 0 && !nearBoss) { Z.gust = 2.7; Z.gustT = R.range(9, 12); } }
      Z.drips.forEach(D => { D.c += dt; if (D.c >= 2.6) { D.c = -R.range(0, 0.8); if (D.x > S.cam - 20 && D.x < S.cam + 1300) S.eb.push({ x: D.x, y: 138, vx: 0, vy: 0, t: 0, g: 900, acid: true, r: 9 }); } });
      Z.crush.forEach(C => { if (C.x < S.cam - 60 || C.x > S.cam + 1340) return; const ph = jCrPh(C, m.t)[0], bot = jCrBot(C, m.t); if (ph !== 'slam' && ph !== 'down') return;
        S.p.forEach((P, i) => { if (Math.abs(P.x - C.x) < 40 && P.y - 50 < bot && P.y > bot - 90) { this.hurt(m, S, i, '💥 -1'); } });
        S.en.forEach(E => { if (!E.fixed && !E.dead && JTOUCH.has(E.k) && E.k !== 'fish' && Math.abs(E.x - C.x) < 34 && E.y - 30 < bot && E.y > bot - 90) { E.dead = true; jBoom(S, E.x, E.y - 20, 30); } }); });
      // fire vents burn anyone standing in the column
      S.vents.forEach(V => { if (jVentPh(V, m.t) !== 'on') return; S.p.forEach((P, i) => { if (Math.abs(P.x - V.x) < 20 && P.y > V.y - 140 && P.y <= V.y + 2) this.hurt(m, S, i, '🔥 -1'); }); });
      // yeti shockwaves race along the ground
      S.waves.forEach(w => { w.x += w.dir * 430 * dt; if (w.x < CAMMAX - 60 || w.x > JW + 40) w.dead = true; S.p.forEach((P, i) => { if (Math.abs(P.x - w.x) < 24 && P.y > w.y - 8 && P.y < w.y + 4) this.hurt(m, S, i, '❄️ -1'); }); }); S.waves = S.waves.filter(w => !w.dead);
      // ---------------- bullets
      const bossHits = gate ? (nearBoss && !B.dead ? [{ x: BOSSX + 25, y: 545, r: 38 }] : []) : jBossHits(B);
      S.tg = S.en.filter(E => !E.dead && E.k !== 'cap' && E.x > S.cam - 20 && E.x < S.cam + 1300).map(E => ({ x: E.x, y: jCY(E) })).concat(S.tur.filter(T => !T.dead && T.x > S.cam && T.x < S.cam + 1280).map(T => ({ x: T.x, y: T.y - 30 }))).concat(bossHits.slice(0, 1));
      const killBoss = o => { B.dead = true; S.p[o].pts += 5; const c = gate ? { x: BOSSX + 20, y: 545 } : jBossMid(B); MGH.pop(`${JLV.boss} DOWN! +5`, c.x - S.cam, Math.max(150, c.y - 60), m.players[o].color, 28); S.p.forEach((P, j) => { const bonus = Math.floor(B.dmg[j] / 15); if (bonus) P.pts += bonus; });
        MGH.burst(c.x - S.cam, c.y, ['#ffd84a', '#ff5a2a', '#fff'], 50, { speed: 400 }); Sfx.boom(); MGH.shake && MGH.shake(12); S.end = 3; S.waves = []; S.eb = []; for (let q = 0; q < 7; q++) jBoom(S, c.x + R.range(-90, 90), c.y + R.range(-90, 90), 90, q * 0.16);
        S.en.forEach(E => { if (!E.fixed) { E.dead = true; jBoom(S, E.x, jCY(E), 30); } }); };
      S.b.forEach(b => {
        if (b.home) { let tg = null, bd = 700; S.tg.forEach(T => { const d = Math.hypot(T.x - b.x, T.y - b.y); if (d < bd) { bd = d; tg = T; } }); if (tg) { const want = Math.atan2(tg.y - b.y, tg.x - b.x); let an = Math.atan2(b.vy, b.vx); const da = ((want - an + Math.PI * 3) % (Math.PI * 2)) - Math.PI; an += clamp(da, -7 * dt, 7 * dt); b.vx = Math.cos(an) * 540; b.vy = Math.sin(an) * 540; } }
        b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt;
        const award = (pts, x, y) => { S.p[b.o].pts += pts; MGH.pop(`+${pts}`, x - S.cam, y - 40, m.players[b.o].color, 18); };
        const pad = b.big, can = o => !b.pierce || !b.hits.includes(o), hit = o => { if (b.pierce) b.hits.push(o); else b.dead = true; S.fx.push({ k: 'hit', x: b.x, y: b.y, t: 0, life: 0.18 }); };
        for (const E of S.en) { if (E.dead || !can(E)) continue; const hb = JHB[E.k] || [20, 18, 0], ey = jCY(E); if (Math.abs(b.x - E.x) < hb[0] + pad && Math.abs(b.y - ey) < hb[1] + pad) { hit(E); E.hp -= b.dmg;
            if (E.hp <= 0) { E.dead = true; MGH.burst(E.x - S.cam, ey, ['#ffd84a', '#ff7a2a', '#fff'], 12); jBoom(S, E.x, ey, E.k === 'spore' ? 18 : E.k === 'bot' ? 30 : 36);
              if (E.k === 'cap') S.items.push({ x: E.x, y: E.y, vy: -200, gun: E.gun }); else if (JPTS[E.k]) award(JPTS[E.k], E.x, ey);
              if (E.k === 'slug') [-1, 1].forEach(d => S.en.push({ k: 'slugling', x: E.x + d * 16, y: E.y, vx: d < 0 ? -120 : -40, vy: -300, hp: 1 }));
              if (!Settings.test) Sfx.pop(); }
            if (b.dead) break; } }
        if (!b.dead) for (const T of S.tur) { if (T.dead || !can(T)) continue; if (Math.abs(b.x - T.x) < (T.lock ? 32 : 22) + pad && b.y > T.y - (T.lock ? 70 : 50) - pad && b.y < T.y) { hit(T); T.hp -= b.dmg; if (T.hp <= 0) { T.dead = true; award(3, T.x, T.y - 30); jBoom(S, T.x, T.y - 30, T.lock ? 80 : 50); MGH.burst(T.x - S.cam, T.y - 30, ['#ffd84a', '#ff5a2a', '#888'], 16); Sfx.boom(); } if (b.dead) break; } }
        if (!b.dead && !B.dead && can(B) && bossHits.some(c => Math.hypot(b.x - c.x, b.y - c.y) < c.r + pad)) { hit(B); B.hp -= b.dmg; B.flash = 0.08; B.dmg[b.o] += b.dmg; if (B.hp <= 0) killBoss(b.o); }
        else if (!b.dead && !gate && B.k === 'queen' && B.on && !B.dead && B.eye <= 0.5 && Math.hypot(b.x - B.x, b.y - B.y) < 150) { b.dead = true; S.fx.push({ k: 'hit', x: b.x, y: b.y, t: 0, life: 0.18, c: 1 }); }
        if (b.t > b.life || b.y < 40 || b.y > 720) b.dead = true; });
      S.eb.forEach(b => { if (b.g) b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt; if (b.rock) b.rot += dt * 6;
        if (b.g && b.vy > 0) { const gy = jGroundUnder(b.x, b.y - b.vy * dt - 2); if ((gy !== null && b.y >= gy) || b.y > 700) { b.dead = true; const gy2 = Math.min(b.y, gy ?? 700);
            if (b.shell) { const R2 = b.big ? 64 : 48; jBoom(S, b.x, gy2 - 8, b.big ? 64 : 46); S.p.forEach((P, i) => { if (Math.abs(P.x - b.x) < R2 && Math.abs(P.y - (gy ?? 700)) < 40) this.hurt(m, S, i, '💥 -1'); }); if (!Settings.test) Sfx.thud(); }
            else for (let q = 0; q < 5; q++) S.fx.push({ k: 'debris', x: b.x, y: gy2 - 4, vx: R.range(-180, 180), vy: R.range(-260, -80), t: 0, life: 0.6, r: q, ice: b.ice || b.shard, acid: b.acid, lava: b.fire });
            return; } }
        S.p.forEach((P, i) => { if (b.dead || P.inv > 0) return; const top = P.prone ? P.y - 20 : P.y - 52, rr = b.r || 0; if (Math.abs(b.x - P.x) < 14 + rr && b.y > top - rr && b.y < P.y + rr * 0.5) { b.dead = true; S.fx.push({ k: 'hit', x: b.x, y: b.y, t: 0, life: 0.2, c: 1 }); this.hurt(m, S, i, b.rock ? '🪨 -1' : b.ice ? '🧊 -1' : b.acid ? '🧪 -1' : undefined); } });
        if (b.t > 4) b.dead = true; });
      S.en.forEach(E => { if (E.dead || !JTOUCH.has(E.k)) return; const hb = JHB[E.k], cy = jCY(E); S.p.forEach((P, i) => { if (E.dead || P.inv > 0) return; if (Math.abs(P.x - E.x) < hb[0] + 8 && Math.abs(P.y - 26 - cy) < hb[1] + 24) { this.hurt(m, S, i); if (E.k === 'spore' || E.k === 'rocket') { E.dead = true; jBoom(S, E.x, E.y, 18); } } }); });
      if (!gate) jBossTouch(B).forEach(c => S.p.forEach((P, i) => { if (P.inv <= 0 && Math.hypot(P.x - c.x, P.y - 28 - c.y) < c.r + 18) this.hurt(m, S, i); }));
      S.items.forEach(it => { it.vy += 900 * dt; it.y += it.vy * dt; const gy = jGroundUnder(it.x, it.y - 10); if (gy !== null && it.y >= gy) { it.y = gy; it.vy = 0; }
        S.p.forEach((P, i) => { if (!it.dead && Math.abs(P.x - it.x) < 30 && Math.abs(P.y - it.y) < 50) { it.dead = true; P.gun = it.gun; P.gunT = 20; MGH.pop(JGNAME[it.gun] + '!', P.x - S.cam, P.y - 80, m.players[i].color, 20); Sfx.star(); } }); });
      S.p.forEach(P => { P.flash = Math.max(0, (P.flash || 0) - dt); }); S.fx.forEach(f => { f.t += dt; }); S.fx = S.fx.filter(f => f.t < f.life + (f.delay || 0));
      S.b = S.b.filter(b => !b.dead); S.eb = S.eb.filter(b => !b.dead); S.en = S.en.filter(E => !E.dead); S.items = S.items.filter(it => !it.dead && it.y < 800);
    },
    bot(m, S, i) {
      const v = m.vin[i], P = S.p[i]; v.a = false; v.b = false; v.ax = 0; v.ay = 0; if (S.end || S.trans > 0 || !S.z) return;
      jSetLevel(S.lv);
      const B = S.boss, boss = S.cam >= CAMMAX - 40 && !B.dead, Z = S.z;
      const creative = boss && B.k !== 'gate' && B.on, bh = creative ? jBossHits(B)[0] : null;
      let tg = bh || null, bd = bh ? Math.hypot(bh.x - P.x, bh.y - P.y) : 1e9; if (!bh) (S.tg || []).forEach(T => { const d = Math.hypot(T.x - P.x, T.y - (P.y - 34)); if (d < bd) { bd = d; tg = T; } });
      // keep moving right with the pack; in a boss arena hold a spot (lined up on a diagonal or under the weak spot) and dodge
      let want = creative ? CAMMAX + [150, 240, 560, 700][i] : Math.min(S.cam + 760 + i * 40, (B.k === 'gate' ? BOSSX : JW - 160) - 260);
      if (creative && tg) { const dyv = P.y - 51 - tg.y; if (dyv > 40) { const w0 = want, seg = JGROUND.find(([a, b]) => w0 >= a && w0 < b) || [CAMMAX, JW]; want = [tg.x - dyv - 28, tg.x, tg.x + dyv + 28].map(c => c + (i - 1.5) * 8).reduce((a, c) => Math.abs(c - w0) < Math.abs(a - w0) ? c : a); want = clamp(want, Math.max(seg[0] + 60, CAMMAX + 60), Math.min(seg[1] - 60, CAMMAX + 1220)); } }
      v.ax = P.x < want - 20 ? 1 : P.x > want + 40 ? -1 : 0;
      P.baim = null;
      if (tg && bd < 1000) { const dx = tg.x - P.x, dy = tg.y - (P.y - 40), an = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
        if (dx < -40 && v.ax >= 0 && P.on && jGroundAt(P.x - 40) !== null && !boss) v.ax = -1;
        P.baim = { x: Math.round(Math.cos(an) * 1000) / 1000, y: Math.round(Math.sin(an) * 1000) / 1000 };
        if (dy < -22 && P.on && Math.random() < 0.06 && !creative) v.a = true; // target up on a step: jump-shoot
        v.b = true; }
      // dodge: falling rocks/bombs/icicles/acid, rockfall warnings, the yeti's body
      const fb = S.eb.find(b => b.g && b.y < P.y - 50 && Math.abs(b.x + b.vx * 0.35 - P.x) < 62);
      const wr = Z.warn.find(W => Math.abs(W.x - P.x) < 60) || Z.ice.find(I => I.st === 'shake' && Math.abs(I.x - P.x) < 50);
      const dz = fb || wr; if (dz) v.ax = P.x >= dz.x ? 1 : -1;
      if (B.k === 'yeti' && B.on && Math.abs(P.x - B.x) < 190) v.ax = P.x < B.x ? -1 : 1;
      if (B.k === 'yeti' && B.on && B.air && Math.abs(P.x - B.tx) < 150) v.ax = P.x < B.tx ? -1 : 1;
      // crushers: wait for one to lift, then dash under it; fire vents: wait for them to die down
      const cr = Z.crush.find(C => C.x > P.x - 50 && C.x - P.x < 140 && Math.abs(C.y - P.y) < 10);
      if (cr && v.ax > 0) { const [ph, f] = jCrPh(cr, m.t); if (Math.abs(cr.x - P.x) < 50) v.ax = 1; else if (!((ph === 'rise' && f > 0.5) || (ph === 'up' && f < 0.55))) v.ax = 0; }
      const vent = S.vents.find(V => V.x > P.x - 10 && V.x - P.x < 90 && Math.abs(V.y - P.y) < 10); if (vent && jVentPh(vent, m.t) !== 'off' && v.ax > 0) v.ax = 0;
      // hazards ahead: pits, walls, incoming bullets, shockwaves, the queen's tentacle, boulders and slugs
      const dir = v.ax || 0, ahead = dir ? jGroundAt(P.x + dir * 46) : 0, here = jGroundAt(P.x);
      if (P.on && dir && (ahead === null || (ahead < P.y - 4))) v.a = true;
      if (P.on && S.eb.some(b => !b.g && Math.abs(b.y - (P.y - 30)) < 26 && (b.x - P.x) * Math.sign(-b.vx) < 0 && Math.abs(b.x - P.x) < 110)) v.a = true;
      if (P.on && S.waves.some(w => (w.x - P.x) * w.dir < 0 && Math.abs(w.x - P.x) < 110)) v.a = true;
      if (P.on && B.sweep === 'go' && Math.abs(B.tipX - P.x) < 120) v.a = true;
      if (here === null && !P.on) v.ax = v.ax || 1;
      if (P.on && S.en.some(E => (E.k === 'boulder' || E.k === 'slugling' || E.k === 'slug' || E.k === 'skier') && E.x > P.x && E.x - P.x < (E.k === 'skier' ? 170 : 110) && Math.abs(E.y - P.y) < 30)) v.a = true;
      if (P.on && Math.random() < 0.004) v.a = true;
      if (!P.on) v.a = P.vy < 0; else if (v.a && m.prev[i].a) v.a = false;
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { const P = S.p[i]; return `⭐ ${P.pts} · L${(S.lv || 0) + 1}${P.gun && P.gun !== 'N' ? ' · ' + P.gun : ''}`; },
    draw(m, S, g) {
      jSetLevel(S.lv || 0);
      const t = m.t, cam = S.cam, B = S.boss, gate = B.k === 'gate', Z = S.z;
      jBackground(g, cam, t);
      g.save(); g.translate(-cam, 0);
      if (JLV.id === 'hive') jCeiling(g, cam, t, Z.drips);
      jWater(g, cam, t);
      // the serpent swims in the lava: draw it under the decks, clipped to above the lava surface
      if (B.k === 'worm' && B.on && !B.dead) { g.save(); g.beginPath(); g.rect(cam, 40, 1280, 612); g.clip(); for (let k = (B.segs || []).length - 1; k >= 0; k--) { const s = B.segs[k]; jWormSeg(g, s.x, s.y, s.r, t, k, B.flash > 0); } if (B.hy < 700) jWormHead(g, B.hx, B.hy, B.ang, t, B.flash > 0, B.open); g.restore();
        if (B.st === 'under') { const px = B.pits[B.nx.k === 'leap' ? B.nx.from : B.nx.at]; for (let k = 0; k < 6; k++) { const q = (t * 1.6 + k / 6) % 1; g.fillStyle = `rgba(255,${200 - q * 100},60,${1 - q})`; g.beginPath(); g.arc(px + Math.sin(k * 2.3 + t) * 40, 648 - q * 30, 4 + q * 8, 0, 7); g.fill(); } MGH.glow(g, px, 640, 70, 'rgba(255,150,40,0.5)'); } }
      JGROUND.forEach(([a, b, y]) => { if (b < cam - 10 || a > cam + 1290) return; jGround(g, a, b, y, cam, t); });
      Z.belts.forEach(bl => { if (bl[1] < cam || bl[0] > cam + 1280) return; jBelt(g, bl, t); });
      JPLAT.forEach(([a, b, y]) => { if (b < cam || a > cam + 1280) return; jPlatform(g, a, b, y, t); });
      Z.crush.forEach(C => { if (C.x > cam - 60 && C.x < cam + 1340) jCrusher(g, C, t); });
      Z.ice.forEach(I => { if (I.x > cam - 90 && I.x < cam + 1370) jIcicle(g, I, t); });
      Z.warn.forEach(W => { const a = 0.5 + 0.5 * Math.sin(t * 24); g.strokeStyle = `rgba(255,70,40,${0.5 + 0.5 * a})`; g.lineWidth = 3; g.beginPath(); g.ellipse(W.x, W.y, 24, 6, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(W.x, W.y, 22 * (1 - W.t / 0.9) + 4, 5, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(150,100,70,0.8)'; for (let k = 0; k < 3; k++) { const q = (t * 2 + k / 3) % 1; g.beginPath(); g.arc(W.x + (k - 1) * 10, 40 + q * 200, 2.5, 0, 7); g.fill(); } });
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
      // level 1's fortress gate
      if (gate && cam > BOSSX - 1400) jGate(g, B, t);
      // enemies
      S.en.forEach(E => { if (E.k === 'bot') { const x = E.x, y = E.y;
          Char.npc(g, x, y - 20 * 1.15, 20, 'trooper', { mood: 'determined', t: t + x * 0.003, walk: Math.abs(E.vx) > 5 ? 1 : 0, look: { x: -1, y: 0 }, noShadow: true, hold: (q, h) => Char.gun(q, h, '#5a4a3a') }); }
        else if (E.k === 'drone') jDrone(g, E, t);
        else if (E.k === 'leaper') jLeaper(g, E, t);
        else if (E.k === 'boulder') jBoulder(g, E, t);
        else if (E.k === 'mortar') jMortar(g, E, t);
        else if (E.k === 'slug' || E.k === 'slugling') jSlug(g, E, t);
        else if (E.k === 'pod') jPod(g, E, t);
        else if (E.k === 'spore') jSpore(g, E, t);
        else if (E.k === 'saucer') jSaucer(g, E, t);
        else if (E.k === 'hawk') jHawk(g, E, t);
        else if (E.k === 'skier') jSkier(g, E, t);
        else if (E.k === 'bat') jBat(g, E, t);
        else if (E.k === 'fish') { if (E.y < 660) jFish(g, E, t); if (E.y > 600 && E.y < 700) for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(220,240,255,0.8)'; g.beginPath(); g.arc(E.x + (k - 1.5) * 10, 646 - Math.abs(Math.sin(t * 9 + k)) * 14, 3, 0, 7); g.fill(); } }
        else if (E.k === 'rocket') { g.save(); g.translate(E.x, E.y); g.rotate(Math.atan2(E.vy || 0, E.vx || -1)); for (let k = 1; k < 5; k++) { g.fillStyle = `rgba(200,200,200,${0.5 - k * 0.1})`; g.beginPath(); g.arc(-14 - k * 8, 0, 4 + k, 0, 7); g.fill(); } g.fillStyle = '#e8e8ee'; g.fillRect(-14, -5, 26, 10); g.fillStyle = '#c83030'; g.beginPath(); g.moveTo(12, -5); g.lineTo(20, 0); g.lineTo(12, 5); g.fill(); g.fillStyle = '#ff9a2a'; g.beginPath(); g.moveTo(-14, -4); g.lineTo(-22 - Math.random() * 6, 0); g.lineTo(-14, 4); g.fill(); g.restore(); }
        else jCapsule(g, E, t); });
      S.vents.forEach(V => { if (V.x > cam - 40 && V.x < cam + 1320) jVent(g, V, t); });
      S.items.forEach(it => jMedal(g, it, t));
      // creative bosses
      if (!gate && B.on && !B.dead) { if (B.k === 'jet') jJet(g, B, t); else if (B.k === 'yeti') jYeti(g, B, t); else if (B.k === 'queen') { jQueen(g, B, t); jTentacle(g, B, t); } }
      S.waves.forEach(w => jWave(g, w, t));
      // players
      S.p.forEach((P, i) => { if (P.inv > 0 && Math.sin(t * 30) > 0.3) return;
        const sp = P.gun !== 'N', gc = sp ? JGCOL[P.gun] : '#4a5a3a';
        P.pst = (P.pst || 0) + ((P.prone ? 1 : 0) - (P.pst || 0)) * 0.3;
        if (P.pst > 0.05) { // going prone: the commando drops flat on the belly, elbows planted, rifle pointed ahead
          const e = P.pst, r0 = 23, fire = P.cd > 0.08;
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(P.x, P.y, 26 + 20 * e, 5, 0, 0, 7); g.fill();
          g.save(); g.translate(P.x, P.y); g.scale(P.face > 0 ? -1 : 1, 1); g.translate(r0 * 0.55 * e, -r0 * 0.6 * e); g.rotate(-1.48 * e);
          hero(g, m, i, 0, 0, r0, P.inv > 0 ? 'hurt' : 'determined', { look: { x: -0.3, y: -1 }, noShadow: true, t: t, hands: { n: { x: 0.3, y: -2.6 - (fire ? 0.15 : 0), d: 270, o: false, m: false }, f: { x: 0.6, y: -2.1, d: 270, o: false, m: false } },
            hold: (q, h) => Char.gun(q, h, gc, sp), feet: [{ x: -0.2, lift: 0.05, tip: 0.5 * e }, { x: 0.3, lift: 0.05, tip: 0.5 * e }] });
          g.restore(); }
        else { const ph = Math.atan2(P.aim.y, Math.abs(P.aim.x) < 0.01 ? 0.0001 : Math.abs(P.aim.x)), c = Math.cos(ph), sn = Math.sin(ph);
          hero(g, m, i, P.x, P.y, 23, P.inv > 0 ? 'hurt' : 'determined', { look: { x: P.face, y: P.aim.y }, noShadow: true, walk: P.on && Math.abs(P.vx) > 30 ? 1 : 0, t: P.run / 60,
            hands: { n: { x: -1.15 * c, y: -0.69 + 1.15 * sn, d: 180, o: false, m: false }, f: { x: -0.72 * c, y: -0.52 + 0.72 * sn, d: 175, o: false, m: false } },
            hold: (q, h) => { q.rotate(-ph); Char.gun(q, h, gc, sp); } }); } });
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      S.b.forEach(b => { const sp = Math.hypot(b.vx, b.vy), ux = b.vx / sp, uy = b.vy / sp, col = m.players[b.o].color;
        if (b.kind === 'L') { g.strokeStyle = 'rgba(80,200,255,0.55)'; g.lineWidth = 10; g.beginPath(); g.moveTo(b.x - ux * 70, b.y - uy * 70); g.lineTo(b.x, b.y); g.stroke(); g.strokeStyle = '#eaffff'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(b.x - ux * 60, b.y - uy * 60); g.lineTo(b.x, b.y); g.stroke(); g.strokeStyle = col; g.globalAlpha = 0.5; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x - ux * 64, b.y - uy * 64 + 3); g.lineTo(b.x, b.y + 3); g.stroke(); g.globalAlpha = 1; return; }
        if (b.kind === 'F') { const sw = Math.sin(b.t * 28 + b.ph) * 7, px = b.x - uy * sw, py = b.y + ux * sw; for (let k = 3; k >= 0; k--) { g.fillStyle = ['rgba(255,60,20,0.35)', 'rgba(255,120,30,0.5)', 'rgba(255,190,60,0.7)', 'rgba(255,250,200,0.95)'][k]; g.beginPath(); g.arc(px - ux * (3 - k) * 7, py - uy * (3 - k) * 7, 12 - k * 2.4, 0, 7); g.fill(); } return; }
        if (b.kind === 'H') { g.fillStyle = 'rgba(200,255,180,0.35)'; for (let k = 1; k < 5; k++) { g.beginPath(); g.arc(b.x - ux * k * 9, b.y - uy * k * 9, 3 + k, 0, 7); g.fill(); } g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(uy, ux)); g.fillStyle = '#7aff5a'; g.fillRect(-10, -3.5, 16, 7); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(6, -3.5); g.lineTo(12, 0); g.lineTo(6, 3.5); g.fill(); g.fillStyle = col; g.fillRect(-10, -3.5, 4, 7); g.restore(); return; }
        g.strokeStyle = col; g.globalAlpha = 0.55; g.lineWidth = 6; g.beginPath(); g.moveTo(b.x - ux * 22, b.y - uy * 22); g.lineTo(b.x, b.y); g.stroke(); g.globalAlpha = 1; g.strokeStyle = b.kind === 'S' ? '#ffd890' : '#fffbe0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(b.x - ux * 12, b.y - uy * 12); g.lineTo(b.x, b.y); g.stroke(); });
      g.restore();
      S.eb.forEach(b => { if (b.shell) { if (b.big) { g.fillStyle = lgr(g, b.x - 26, b.y - 26, b.x + 26, b.y + 26, ['#ffffff', '#c0d8f0']); g.beginPath(); g.arc(b.x, b.y, 26, 0, 7); g.fill(); return; } MGH.glow(g, b.x, b.y, 14, 'rgba(255,200,80,0.5)'); g.fillStyle = b.bomb ? '#2a2e26' : '#3a3a3a'; g.beginPath(); if (b.bomb) g.ellipse(b.x, b.y, 6, 11, 0, 0, 7); else g.arc(b.x, b.y, 6, 0, 7); g.fill(); g.fillStyle = '#ff6a2a'; g.beginPath(); g.arc(b.x - 2, b.y - 2, 2, 0, 7); g.fill(); return; }
        if (b.rock) { g.save(); g.translate(b.x, b.y); g.rotate(b.rot); g.fillStyle = lgr(g, -20, -20, 20, 20, ['#c89870', '#8a5a3a', '#5a3420']); g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, rr = 20 * (0.8 + JH(k + 9) * 0.25); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore(); return; }
        if (b.ice) { g.fillStyle = lgr(g, b.x - 13, 0, b.x + 13, 0, ['#bfe2ff', '#ffffff', '#8ac0ea']); g.beginPath(); g.moveTo(b.x - 13, b.y - 38); g.lineTo(b.x + 13, b.y - 38); g.lineTo(b.x, b.y + 38); g.closePath(); g.fill(); return; }
        if (b.acid) { MGH.glow(g, b.x, b.y, 16, 'rgba(120,255,120,0.6)'); g.fillStyle = '#9aff7a'; g.beginPath(); g.moveTo(b.x, b.y - 14); g.quadraticCurveTo(b.x + 9, b.y, b.x, b.y + 8); g.quadraticCurveTo(b.x - 9, b.y, b.x, b.y - 14); g.fill(); return; }
        if (b.shard) { MGH.glow(g, b.x, b.y, 14, 'rgba(120,220,255,0.7)'); g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx)); g.fillStyle = '#dff6ff'; g.beginPath(); g.moveTo(12, 0); g.lineTo(0, -5); g.lineTo(-12, 0); g.lineTo(0, 5); g.fill(); g.restore(); return; }
        if (b.blob) { const fire = b.fire || JLV.id !== 'hive'; MGH.glow(g, b.x, b.y, b.r ? 24 : 16, fire ? 'rgba(255,140,30,0.8)' : 'rgba(120,255,180,0.7)'); g.fillStyle = fire ? '#ffb040' : '#9affc8'; g.beginPath(); g.arc(b.x, b.y, b.r || 5, 0, 7); g.fill(); if (b.r) { g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(b.x - 2, b.y - 2, b.r * 0.45, 0, 7); g.fill(); } return; }
        MGH.glow(g, b.x, b.y, 16, 'rgba(255,90,40,0.8)'); g.fillStyle = '#ffd0a0'; g.beginPath(); g.arc(b.x, b.y, 3.5, 0, 7); g.fill(); });
      S.p.forEach(P => { if (!(P.flash > 0)) return; const k = P.flash / 0.07; MGH.glow(g, P.fx, P.fy, 22 * k + 6, P.gun !== 'N' ? JGCOL[P.gun] : 'rgba(255,230,140,0.95)'); g.fillStyle = `rgba(255,250,210,${k})`; g.save(); g.translate(P.fx, P.fy); g.rotate(P.fan); g.beginPath(); g.moveTo(0, -5); g.lineTo(18 * k + 6, 0); g.lineTo(0, 5); g.fill(); g.restore(); });
      jFx(g, S);
      g.restore();
      // blizzard gust overlay
      if (Z.gust > 0 && JLV.hz.includes('gust')) { const a = Math.min(1, Z.gust / 0.4, (2.7 - Z.gust) / 0.4); g.strokeStyle = `rgba(255,255,255,${0.55 * a})`; g.lineWidth = 2; for (let k = 0; k < 40; k++) { const x = ((JH(k) * 1500 - t * 900) % 1500 + 1500) % 1500 - 100, y = 60 + JH(k + 5) * 640; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 50 + JH(k + 2) * 60, y + 3); g.stroke(); }
        g.fillStyle = `rgba(230,245,255,${0.18 * a})`; g.fillRect(0, 40, 1280, 680); if (Z.gust > 2.3) { g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 20); MGH.text(g, '🌬️ BLIZZARD GUST!', 640, 150, 30, '#ffffff', 'center', 'bold'); g.globalAlpha = 1; } }
      S.p.forEach((P, i) => { const x = clamp(P.x - cam, 30, 1250); MGH.text(g, m.players[i].name, x, P.y - (P.prone ? 34 : 88), 13, m.players[i].color, 'center', 'bold'); });
      if (S.lockT && S.lockT.x - cam < 1300 && S.cam >= S.lockT.x - 1010) { const a = 0.6 + 0.4 * Math.sin(t * 6); g.globalAlpha = a; MGH.text(g, '💥 DESTROY THE BUNKER TO MOVE ON!', 640, 110, 24, '#ffe680', 'center', 'bold'); g.globalAlpha = 1; }
      // creative boss: health bar and the warning intro
      if (!gate && B.on && !B.dead) { const W = 520, X = 640 - W / 2; g.fillStyle = 'rgba(0,0,0,0.55)'; MGH.rr(g, X - 6, 92, W + 12, 22, 11); g.fill(); g.fillStyle = lgr(g, X, 0, X + W, 0, ['#ff8a5a', '#ff3a3a']); MGH.rr(g, X, 96, W * Math.max(0, B.hp) / B.max, 14, 7); g.fill(); MGH.text(g, JLV.boss, 640, 88, 18, '#ffe6d0', 'center', 'bold');
        if (B.intro > 0) { const a = Math.min(1, B.intro / 0.4) * (0.6 + 0.4 * Math.sin(t * 14)); g.globalAlpha = a; g.fillStyle = 'rgba(200,20,20,0.35)'; g.fillRect(0, 300, 1280, 110); MGH.text(g, '⚠  WARNING  ⚠', 640, 345, 36, '#ffe680', 'center', 'bold'); MGH.text(g, JLV.boss + ' APPROACHING', 640, 392, 26, '#ffffff', 'center', 'bold'); g.globalAlpha = 1; } }
      if (S.end) MGH.text(g, S.timeUp ? 'MOVING ON…' : `${JLV.boss} DESTROYED!`, 640, 330, 46, '#ffe680', 'center', 'bold');
      // level banner (top-left) and the level title card
      g.fillStyle = 'rgba(0,0,0,0.45)'; MGH.rr(g, 14, 50, 260, 30, 12); g.fill(); MGH.text(g, `LEVEL ${S.lv + 1}/5 · ${JLV.name}`, 26, 71, 15, '#ffe680', 'left', 'bold');
      if (S.trans > 0) { const a = Math.min(1, S.trans / 0.4, (2.6 - S.trans) / 0.3 + 0.2); g.fillStyle = `rgba(10,8,20,${0.72 * a})`; g.fillRect(0, 40, 1280, 680); g.globalAlpha = a;
        MGH.text(g, `LEVEL ${S.lv + 1}`, 640, 290, 40, '#ffe680', 'center', 'bold'); MGH.text(g, JLV.name.toUpperCase(), 640, 360, 60, '#ffffff', 'center', 'bold');
        MGH.text(g, JLV.card, 640, 410, 22, '#c8e8ff', 'center', 'bold'); MGH.text(g, `Boss: ${JLV.boss}`, 640, 446, 20, '#ff9a8a', 'center', 'bold');
        MGH.text(g, S.p.map((P, j) => `${m.players[j].name} ⭐${P.pts}`).join('   '), 640, 500, 18, '#ffd8a0', 'center', 'bold'); g.globalAlpha = 1; }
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
