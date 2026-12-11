'use strict';
// Fourfold Clash arenas: an atmosphere layer drawn over every arena: drifting particles, light shafts, haze, colour grade and vignette.
// Stateless: everything is worked out from the time and the camera, so it costs nothing to keep.
(function () {
  const TAU = Math.PI * 2;
  const fr = x => x - Math.floor(x);
  const hash = k => fr(Math.sin(k * 127.1 + 311.7) * 43758.5453);
  // per arena: particle kind and colours, light shafts (colour, from the left/right), a top-to-bottom grade and the vignette strength
  const THEME = {
    brawl: { p: 'mote', n: 34, col: ['255,226,160', '255,200,120'], rays: '255,214,150', grade: ['255,170,90,0.10', '60,30,90,0.16'], vig: 0.42 },
    brawlTemple: { p: 'firefly', n: 26, col: ['200,255,140', '255,240,140'], rays: '200,255,190', mist: '120,170,120', grade: ['80,140,80,0.06', '10,30,20,0.22'], vig: 0.5 },
    brawlCage: { p: 'spark', n: 16, col: ['255,210,120', '255,150,60'], haze: '90,90,100', grade: ['40,40,60,0.08', '10,10,20,0.25'], vig: 0.55 },
    brawlColosseum: { p: 'sand', n: 46, col: ['235,200,140', '210,170,110'], rays: '255,226,170', grade: ['255,190,110,0.10', '120,60,20,0.14'], vig: 0.45 },
    brawlKitchen: { p: 'sprinkle', n: 30, col: ['255,120,180', '120,220,255', '255,230,90', '160,255,160'], steam: true, grade: ['255,200,230,0.06', '120,40,80,0.12'], vig: 0.38 },
    brawlDojo: { p: 'petal', n: 26, col: ['255,190,214', '255,230,240'], rays: '190,210,255', grade: ['60,70,140,0.10', '10,10,40,0.25'], vig: 0.55 },
    brawlReef: { p: 'bubble', n: 30, col: ['200,240,255'], rays: '170,240,255', caustic: true, grade: ['60,190,220,0.10', '0,40,90,0.25'], vig: 0.5 },
    brawlGarden: { p: 'petal', n: 22, col: ['255,240,250', '255,220,120', '255,170,200'], rays: '255,250,210', grade: ['255,240,200,0.06', '60,100,60,0.12'], vig: 0.38 },
    brawlClock: { p: 'mote', n: 30, col: ['255,220,160'], rays: '255,210,150', grade: ['255,180,100,0.08', '50,25,10,0.22'], vig: 0.5 },
    brawlArcade: { p: 'pixel', n: 28, col: ['255,58,216', '58,255,232', '255,230,90'], scan: true, grade: ['120,40,200,0.08', '10,0,30,0.22'], vig: 0.55 },
    brawlCavern: { p: 'spore', n: 32, col: ['170,140,255', '120,230,255'], mist: '90,70,160', grade: ['90,60,200,0.08', '10,5,30,0.28'], vig: 0.6 },
    brawlGalleon: { p: 'spray', n: 26, col: ['230,245,255'], mist: '170,190,210', rays: '255,230,180', grade: ['255,200,140,0.06', '20,40,70,0.2'], vig: 0.48 },
    brawlForge: { p: 'ember', n: 40, col: ['255,190,90', '255,120,40', '255,230,150'], heat: true, grade: ['255,120,40,0.10', '40,10,0,0.25'], vig: 0.55 },
    brawlGlobe: { p: 'snow', n: 60, col: ['255,255,255', '230,240,255'], rays: '220,235,255', grade: ['200,220,255,0.08', '40,60,110,0.18'], vig: 0.45 },
  };
  const DEF = { p: 'mote', n: 24, col: ['255,240,210'], grade: ['255,220,180,0.05', '20,10,40,0.18'], vig: 0.45 };

  function particles(g, T, t, ox, oy) {
    const N = T.n;
    for (let k = 0; k < N; k++) {
      const h1 = hash(k), h2 = hash(k + 91), h3 = hash(k + 37), col = T.col[k % T.col.length];
      let x, y, a = 1;
      switch (T.p) {
        case 'snow': { const sp = 40 + h2 * 50; y = fr(h1 + t * sp / 760) * 780 - 30; x = fr(h3 - ox * 0.0004) * 1360 - 40 + Math.sin(t * 1.3 + k) * 18; const s = 1.5 + h2 * 3; g.fillStyle = `rgba(${col},${0.55 + h2 * 0.4})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); continue; }
        case 'ember': case 'spark': { const sp = 60 + h2 * 90; y = 760 - fr(h1 + t * sp / 800) * 820; x = fr(h3 - ox * 0.0004) * 1320 - 20 + Math.sin(t * 2 + k * 1.7) * 26; a = Math.min(1, (y - -40) / 200) * (0.5 + 0.5 * Math.sin(t * 9 + k));
          g.fillStyle = `rgba(${col},${a})`; g.beginPath(); g.arc(x, y, 1.2 + h2 * 2, 0, TAU); g.fill(); g.fillStyle = `rgba(${col},${a * 0.25})`; g.beginPath(); g.arc(x, y, 5 + h2 * 4, 0, TAU); g.fill(); continue; }
        case 'bubble': { const sp = 40 + h2 * 60; y = 760 - fr(h1 + t * sp / 800) * 820; x = fr(h3 - ox * 0.0004) * 1320 - 20 + Math.sin(t * 1.6 + k) * 12; const s = 2 + h2 * 6; g.strokeStyle = `rgba(${col},0.55)`; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, s, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(x - s * 0.35, y - s * 0.35, s * 0.25, 0, TAU); g.fill(); continue; }
        case 'petal': case 'sprinkle': { const sp = 30 + h2 * 40; y = fr(h1 + t * sp / 760) * 780 - 30; x = fr(h3 + t * 0.02 - ox * 0.0004) * 1360 - 40 + Math.sin(t * 1.1 + k) * 40; g.save(); g.translate(x, y); g.rotate(t * (1 + h2) + k); g.fillStyle = `rgba(${col},0.75)`;
          if (T.p === 'petal') { g.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + k))); g.beginPath(); g.ellipse(0, 0, 5, 3, 0, 0, TAU); g.fill(); } else { g.fillRect(-4, -1.2, 8, 2.4); } g.restore(); continue; }
        case 'firefly': case 'spore': { x = fr(h1 - ox * 0.0003) * 1300 - 10 + Math.sin(t * 0.7 + k * 2.1) * 40; y = 100 + h3 * 520 + Math.cos(t * 0.9 + k) * 30; a = 0.35 + 0.65 * Math.max(0, Math.sin(t * (1.5 + h2) + k * 3));
          g.fillStyle = `rgba(${col},${a * 0.25})`; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.fillStyle = `rgba(${col},${a})`; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); continue; }
        case 'sand': case 'spray': { const sp = 160 + h2 * 200; x = fr(h1 + t * sp / 1400 - ox * 0.0004) * 1400 - 60; y = 120 + h3 * 560 + Math.sin(t * 2 + k) * 10; a = T.p === 'spray' ? 0.35 : 0.45; g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = 1.5 + h2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10 - h2 * 16, y + 1); g.stroke(); continue; }
        case 'pixel': { x = fr(h1 - ox * 0.0004) * 1300; y = fr(h3 - t * (0.03 + h2 * 0.05)) * 720; a = 0.3 + 0.5 * Math.max(0, Math.sin(t * 4 + k * 2)); g.fillStyle = `rgba(${col},${a})`; g.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, 4, 4); continue; }
        default: { x = fr(h1 - ox * 0.0003) * 1300 - 10 + Math.sin(t * 0.4 + k * 2.1) * 30; y = fr(h3 - t * (0.006 + h2 * 0.01)) * 720; a = 0.25 + 0.45 * Math.abs(Math.sin(t * 0.8 + k)); g.fillStyle = `rgba(${col},${a})`; g.beginPath(); g.arc(x, y, 1 + h2 * 1.8, 0, TAU); g.fill(); }
      }
    }
  }

  function atmos(g, S, t, id) {
    const T = THEME[id] || DEF, cam = S.cam || { x: 640, y: 345 }, ox = cam.x || 0, oy = cam.y || 0;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    // light shafts slanting in from above
    if (T.rays) { g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const x0 = 160 + k * 300 - ((ox * 0.15) % 300) + Math.sin(t * 0.25 + k) * 40, w = 70 + (k % 2) * 50, al = 0.05 + 0.03 * Math.sin(t * 0.6 + k * 1.7);
        const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, `rgba(${T.rays},${al * 1.6})`); gr.addColorStop(1, `rgba(${T.rays},0)`); g.fillStyle = gr; g.beginPath(); g.moveTo(x0, -10); g.lineTo(x0 + w, -10); g.lineTo(x0 + w + 260, 730); g.lineTo(x0 + 140, 730); g.closePath(); g.fill(); } g.globalCompositeOperation = 'source-over'; }
    // underwater caustics: wavering bright bands
    if (T.caustic) { g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(180,250,255,0.06)'; g.lineWidth = 10; for (let k = 0; k < 7; k++) { g.beginPath(); for (let x = -20; x <= 1300; x += 40) { const y = 60 + k * 95 + Math.sin(x * 0.012 + t * 1.4 + k) * 18 + Math.sin(x * 0.03 - t * 0.9) * 8; x === -20 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } g.globalCompositeOperation = 'source-over'; }
    // low mist banks or factory haze drifting across the bottom
    if (T.mist || T.haze) { const c = T.mist || T.haze; for (let k = 0; k < 6; k++) { const x = fr(k * 0.23 + t * 0.012 - ox * 0.0002) * 1700 - 200, y = 560 + (k % 3) * 50, R = 220 + (k % 2) * 80; const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${c},0.16)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); } }
    if (T.steam) for (let k = 0; k < 5; k++) { const ph = fr(t * 0.08 + k / 5), x = 120 + k * 260 + Math.sin(t + k) * 30, y = 720 - ph * 600, R = 50 + ph * 90; const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(255,255,255,${0.1 * (1 - ph)})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
    // heat shimmer: faint wavering orange bands rising
    if (T.heat) { g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const y = 720 - fr(t * 0.1 + k / 4) * 760; const gr = g.createLinearGradient(0, y - 40, 0, y + 40); gr.addColorStop(0, 'rgba(255,120,40,0)'); gr.addColorStop(0.5, 'rgba(255,120,40,0.05)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, y - 40, 1280, 80); } g.globalCompositeOperation = 'source-over'; }
    particles(g, T, t, ox, oy);
    // colour grade: warm or cool from the top, deeper shade at the bottom
    const gd = g.createLinearGradient(0, 0, 0, 720); gd.addColorStop(0, `rgba(${T.grade[0]})`); gd.addColorStop(0.5, 'rgba(0,0,0,0)'); gd.addColorStop(1, `rgba(${T.grade[1]})`); g.fillStyle = gd; g.fillRect(0, 0, 1280, 720);
    if (T.scan) { g.fillStyle = 'rgba(0,0,0,0.07)'; for (let y = (t * 30) % 4; y < 720; y += 4) g.fillRect(0, y, 1280, 1.5); }
    // vignette
    const vg = g.createRadialGradient(640, 360, 300, 640, 360, 820); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(8,4,20,${T.vig})`); g.fillStyle = vg; g.fillRect(0, 0, 1280, 720);
    g.restore();
  }
  window.BRAWLX = window.BRAWLX || {};
  window.BRAWLX.atmos = atmos; window.BRAWLX.THEME = THEME;
})();

// ------------------------------------------------------------------ ground textures for side-on events (grass, dirt, sand): built once, laid as a pattern
(function () {
  const C = {};
  const rnd = k => { const a = Math.sin(k * 12.9898 + 4.1) * 43758.5453; return a - Math.floor(a); };
  function build(kind, base) {
    const c = document.createElement('canvas'); c.width = 160; c.height = 160; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 160, 160);
    if (kind === 'grass') { for (let k = 0; k < 520; k++) { const px = rnd(k) * 160, py = rnd(k + 999) * 160, h = 3 + rnd(k + 7) * 6, l = rnd(k + 3); x.strokeStyle = l > 0.6 ? 'rgba(255,255,200,0.18)' : l > 0.25 ? 'rgba(0,60,0,0.16)' : 'rgba(40,90,20,0.22)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd(k + 5) - 0.5) * 3, py - h); x.stroke(); }
      for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? 'rgba(255,255,255,0.75)' : 'rgba(255,230,90,0.8)'; x.beginPath(); x.arc(rnd(k + 300) * 160, rnd(k + 400) * 160, 1.6, 0, 7); x.fill(); } }
    else { for (let k = 0; k < 800; k++) { const px = rnd(k) * 160, py = rnd(k + 999) * 160, l = rnd(k + 3); x.fillStyle = l > 0.66 ? 'rgba(255,255,255,0.12)' : l > 0.33 ? 'rgba(0,0,0,0.12)' : 'rgba(120,80,40,0.12)'; x.fillRect(px, py, 1.6, 1.6); }
      for (let k = 0; k < 9; k++) { const px = rnd(k + 50) * 160, py = rnd(k + 60) * 160, s = 1.5 + rnd(k + 70) * 3; x.fillStyle = 'rgba(90,70,50,0.45)'; x.beginPath(); x.ellipse(px, py, s * 1.3, s, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.ellipse(px - s * 0.3, py - s * 0.3, s * 0.5, s * 0.35, 0, 0, 7); x.fill(); } }
    return c;
  }
  window.TEX = {
    // fill a rect with a textured ground; light from above, darker towards the bottom
    fill(g, kind, base, x, y, w, h, stripes) {
      const key = kind + base; if (!C[key]) C[key] = build(kind, base); g.save(); g.fillStyle = g.createPattern(C[key], 'repeat'); g.fillRect(x, y, w, h);
      if (stripes) { g.fillStyle = 'rgba(255,255,255,0.06)'; for (let sx = x; sx < x + w; sx += 120) g.fillRect(sx, y, 60, h); }
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.restore(); },
  };
})();
