'use strict';
// Top-down ground for arena games seen from above (no sky, no horizon): players walk ON the ground, never in the sky.
// The look still varies per game (meadow, forest floor, desert, snow, autumn, blossom, beach) via MG.vShift.
(() => {
  const LOOKS = {
    meadow: { base: ['#7ccf5a', '#5ab048'], dark: 'rgba(40,110,40,0.35)', lite: 'rgba(200,255,160,0.35)', dots: ['#ffffff', '#ffe66a', '#ff8ab8'], stones: '#9aa0a8' },
    forest: { base: ['#4a9a4a', '#2f7a3a'], dark: 'rgba(20,60,20,0.4)', lite: 'rgba(150,220,120,0.3)', dots: ['#c8a050', '#8a5a2a', '#ff6a5a'], stones: '#7a7a6a' },
    desert: { base: ['#f0d08a', '#dcb468'], dark: 'rgba(160,110,40,0.3)', lite: 'rgba(255,240,200,0.4)', dots: ['#7ab85a', '#c8902a', '#ffffff'], stones: '#b0905a' },
    snow: { base: ['#f4f8ff', '#d8e6f4'], dark: 'rgba(120,150,200,0.25)', lite: 'rgba(255,255,255,0.8)', dots: ['#8ac8ff', '#ffffff', '#c8d8f0'], stones: '#9aa8b8' },
    autumn: { base: ['#c8a050', '#a8803a'], dark: 'rgba(120,70,20,0.3)', lite: 'rgba(255,220,150,0.35)', dots: ['#e8742a', '#d8502a', '#f0a030'], stones: '#8a7a6a' },
    blossom: { base: ['#9ad87a', '#7ac060'], dark: 'rgba(60,120,60,0.3)', lite: 'rgba(255,220,240,0.4)', dots: ['#ffc8e0', '#ff9ac8', '#ffffff'], stones: '#a0a0b0' },
    beach: { base: ['#f6e0a8', '#ecd090'], dark: 'rgba(180,140,70,0.25)', lite: 'rgba(255,255,230,0.5)', dots: ['#ffffff', '#ffb0a0', '#8ad8ff'], stones: '#c8b090' },
  };
  const ORDER = Object.keys(LOOKS);
  const h = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  MGH.ground = function (g, theme = 'meadow', t = 0) {
    const k0 = Math.max(0, ORDER.indexOf(theme)), key = MG.vShift ? ORDER[(k0 + MG.vShift) % ORDER.length] : ORDER[k0], L = LOOKS[key];
    GX.blit(g, GX.bake('ground_' + key, b => {
      const gr = b.createRadialGradient(640, 380, 100, 640, 380, 820); gr.addColorStop(0, L.base[0]); gr.addColorStop(1, L.base[1]); b.fillStyle = gr; b.fillRect(0, 0, 1280, 720);
      // big soft patches, then texture strokes
      for (let k = 0; k < 26; k++) { b.fillStyle = k % 2 ? L.dark : L.lite; b.globalAlpha = 0.5; b.beginPath(); b.ellipse(h(k) * 1280, h(k + 9) * 720, 60 + h(k + 3) * 140, 30 + h(k + 5) * 70, h(k + 7) * 3, 0, 7); b.fill(); }
      b.globalAlpha = 1; b.lineWidth = 2; b.lineCap = 'round';
      for (let k = 0; k < 520; k++) { const x = h(k * 1.3) * 1280, y = h(k * 2.7) * 720; b.strokeStyle = k % 3 ? L.dark : L.lite; b.beginPath(); b.moveTo(x, y); b.lineTo(x + (h(k) - 0.5) * 6, y - 6 - h(k + 1) * 6); b.stroke(); }
      for (let k = 0; k < 70; k++) { const x = h(k * 4.1) * 1280, y = h(k * 6.3) * 720; b.fillStyle = L.dots[k % L.dots.length]; b.beginPath(); b.arc(x, y, 2.5 + h(k) * 2.5, 0, 7); b.fill(); }
      for (let k = 0; k < 14; k++) { const x = h(k * 8.7) * 1280, y = h(k * 9.9) * 720; b.fillStyle = 'rgba(0,0,0,0.15)'; b.beginPath(); b.ellipse(x + 3, y + 4, 12, 7, 0, 0, 7); b.fill(); b.fillStyle = L.stones; b.beginPath(); b.ellipse(x, y, 11, 7, h(k) * 2, 0, 7); b.fill(); }
      const v = b.createRadialGradient(640, 380, 360, 640, 380, 860); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.28)'); b.fillStyle = v; b.fillRect(0, 0, 1280, 720);
    }));
    if (key === 'snow' || key === 'blossom' || key === 'autumn') for (let k = 0; k < 24; k++) { const x = (h(k) * 1280 + t * 20) % 1300 - 10, y = (h(k + 4) * 720 + t * 35) % 740 - 10; g.fillStyle = L.dots[k % 3]; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(x, y, 3, 2, t + k, 0, 7); g.fill(); g.globalAlpha = 1; }
  };
})();
