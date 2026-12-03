'use strict';
// 🌿 Lost Jungle scenery: a real rainforest backdrop (layered canopy, light shafts, mist, a leafy frame)
// and a living jungle floor under the roads (a winding river, moss, bushes, ferns, rocks and flowers).
(() => {
  const M = BD.MAPS.jungle; if (!M) return;
  const rng = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const leaf = (g, x, y, len, w, ang, col, rib) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -w, len, 0); g.quadraticCurveTo(len * 0.5, w, 0, 0); g.fill();
    if (rib) { g.strokeStyle = rib; g.lineWidth = Math.max(1, w * 0.12); g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.92, 0); g.stroke(); } g.restore(); };

  // ---------------------------------------------------------------- screen-space backdrop (baked once)
  M.theme.paint = function (g) {
    const r = rng(7), W = 1280, H = 720;
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#2e6a34'); sky.addColorStop(0.45, '#1c5428'); sky.addColorStop(1, '#0b2a14'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // far trunks fading into the haze
    for (let k = 0; k < 26; k++) { const x = r() * W, w = 10 + r() * 26, a = 0.18 + r() * 0.25; g.fillStyle = `rgba(14,40,20,${a})`; g.beginPath(); g.moveTo(x - w, H); g.lineTo(x - w * 0.6, 0); g.lineTo(x + w * 0.6, 0); g.lineTo(x + w, H); g.fill(); }
    // canopy clumps
    for (let k = 0; k < 70; k++) { const x = r() * W, y = r() * 200 - 40, rr = 40 + r() * 90; const c = g.createRadialGradient(x - rr * 0.3, y - rr * 0.3, 4, x, y, rr); c.addColorStop(0, 'rgba(110,170,80,0.55)'); c.addColorStop(1, 'rgba(20,70,30,0)'); g.fillStyle = c; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
    // god rays through the leaves
    g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 7; k++) { const x = 120 + k * 170 + r() * 60, w = 40 + r() * 70, gr = g.createLinearGradient(x, 0, x + 260, H); gr.addColorStop(0, 'rgba(255,250,200,0.16)'); gr.addColorStop(1, 'rgba(255,250,200,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w + 300, H); g.lineTo(x + 300, H); g.fill(); } g.restore();
    // low mist
    for (let k = 0; k < 3; k++) { const y = 420 + k * 90, m = g.createLinearGradient(0, y - 60, 0, y + 60); m.addColorStop(0, 'rgba(220,255,230,0)'); m.addColorStop(0.5, 'rgba(220,255,230,0.08)'); m.addColorStop(1, 'rgba(220,255,230,0)'); g.fillStyle = m; g.fillRect(0, y - 60, W, 120); }
    // a leafy frame around the edges
    const COLS = ['#1f6a2a', '#2f8a3a', '#3fa048', '#175a22', '#4ab850', '#2a7a30'];
    for (let k = 0; k < 230; k++) { const side = k % 4, f = r(); let x = side === 0 ? f * W : side === 1 ? W - r() * 70 : side === 2 ? f * W : r() * 70, y = side === 0 ? r() * 60 : side === 1 ? f * H : side === 2 ? H - r() * 60 : f * H;
      const toC = Math.atan2(360 - y, 640 - x) + (r() - 0.5) * 1.6; leaf(g, x, y, 50 + r() * 70, 12 + r() * 16, toC, COLS[k % COLS.length], 'rgba(200,255,180,0.35)'); }
    // big monstera-style leaves in the corners
    for (const [x, y, a] of [[0, 0, 0.7], [W, 0, 2.4], [0, H, -0.7], [W, H, -2.4]]) for (let q = 0; q < 5; q++) leaf(g, x, y, 170 + q * 14, 46, a + (q - 2) * 0.28, q % 2 ? '#1c6426' : '#2a8434', 'rgba(220,255,200,0.4)');
    const v = g.createRadialGradient(640, 360, 300, 640, 360, 800); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,20,0,0.45)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  };

  // ---------------------------------------------------------------- world-space jungle floor
  let cache = null;
  const build = () => {
    const r = rng(42), near = (x, y, d) => BD.spaces.some(s => !s.hidden && Math.hypot(s.x - x, s.y - y) < d) || BD.HOLDS.some(h => Math.hypot(h.x - x, h.y - y) < 150);
    const out = { moss: [], bush: [], fern: [], rock: [], flower: [] };
    for (let k = 0; k < 60; k++) out.moss.push([r() * 2800, r() * 1650, 120 + r() * 220, r() < 0.5]);
    let n = 0; while (n < 900 && (out.bush.length < 70 || out.fern.length < 60 || out.rock.length < 24 || out.flower.length < 90)) { n++;
      const x = 60 + r() * 2680, y = 60 + r() * 1530; if (Math.hypot((x - 1400) / 1.4, y - 860) < 330) continue; if (near(x, y, 105)) continue;
      const t = r(); if (t < 0.32 && out.bush.length < 70) out.bush.push([x, y, 30 + r() * 30, r()]); else if (t < 0.6 && out.fern.length < 60) out.fern.push([x, y, 40 + r() * 30, r()]); else if (t < 0.7 && out.rock.length < 24) out.rock.push([x, y, 22 + r() * 22]); else if (out.flower.length < 90) out.flower.push([x, y, ['#ff5a8a', '#ffd34d', '#ff8a3a', '#e85aff', '#ffffff'][Math.floor(r() * 5)]]); }
    return out;
  };
  M.theme.ground = function (g, G, t) {
    if (!cache || cache.map !== G) { cache = build(); cache.map = G; }
    const C = cache;
    // mossy earth tones
    for (const [x, y, rr, light] of C.moss) { const gr = g.createRadialGradient(x, y, 10, x, y, rr); gr.addColorStop(0, light ? 'rgba(150,210,90,0.22)' : 'rgba(20,60,20,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
    // the river winds from the top-right down to the temple pool and out to the bottom-left
    const riv = () => { g.beginPath(); g.moveTo(2850, 140); g.bezierCurveTo(2300, 260, 2200, 700, 1760, 980); g.bezierCurveTo(1560, 1100, 1240, 1080, 1000, 1180); g.bezierCurveTo(700, 1300, 420, 1380, -60, 1560); };
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    riv(); g.strokeStyle = 'rgba(70,50,20,0.55)'; g.lineWidth = 150; g.stroke();
    riv(); g.strokeStyle = '#1e7aa0'; g.lineWidth = 120; g.stroke();
    riv(); g.strokeStyle = '#3aa8c8'; g.lineWidth = 80; g.stroke();
    g.setLineDash([40, 70]); g.lineDashOffset = -t * 60; riv(); g.strokeStyle = 'rgba(220,250,255,0.5)'; g.lineWidth = 6; g.stroke(); g.lineDashOffset = -t * 60 + 50; g.translate(0, 22); riv(); g.stroke(); g.setLineDash([]);
    g.restore();
    // rocks, ferns, bushes, flowers
    for (const [x, y, rr] of C.rock) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(x + 6, y + rr * 0.5, rr * 1.1, rr * 0.35, 0, 0, 7); g.fill(); const gr = g.createLinearGradient(x, y - rr, x, y + rr); gr.addColorStop(0, '#b4b0a0'); gr.addColorStop(1, '#5a584c'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rr, rr * 0.72, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(90,160,60,0.7)'; g.beginPath(); g.ellipse(x - rr * 0.2, y - rr * 0.45, rr * 0.6, rr * 0.22, 0, 0, 7); g.fill(); }
    for (const [x, y, len, s] of C.fern) { const sw = Math.sin(t * 1.4 + s * 9) * 0.05; for (let q = 0; q < 7; q++) { const a = -Math.PI / 2 + (q - 3) * 0.38 + sw; leaf(g, x, y, len * (1 - Math.abs(q - 3) * 0.1), 9, a, q % 2 ? '#2f8a3a' : '#3fa048', 'rgba(20,60,20,0.5)'); } }
    for (const [x, y, rr, s] of C.bush) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(x + 8, y + rr * 0.7, rr * 1.4, rr * 0.4, 0, 0, 7); g.fill();
      for (const [dx, dy, f, c] of [[-0.6, 0.1, 0.75, '#1e6a28'], [0.6, 0.15, 0.72, '#1e6a28'], [0, -0.2, 0.9, '#2a8434'], [-0.25, -0.45, 0.55, '#3fa048'], [0.3, -0.4, 0.5, '#4ab850']]) { g.fillStyle = c; g.beginPath(); g.arc(x + dx * rr, y + dy * rr, rr * f, 0, 7); g.fill(); }
      if (s > 0.6) { g.fillStyle = '#e83a4a'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(x + Math.cos(q * 1.7 + s * 5) * rr * 0.6, y - rr * 0.2 + Math.sin(q * 1.7) * rr * 0.4, 5, 0, 7); g.fill(); } } }
    for (const [x, y, c] of C.flower) { g.fillStyle = c; for (let q = 0; q < 5; q++) { const a = q / 5 * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5, 0, 7); g.fill(); } g.fillStyle = '#ffe680'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    // butterflies drifting over the clearing
    for (let k = 0; k < 6; k++) { const x = 400 + ((t * 40 + k * 430) % 2000), y = 300 + k * 190 + Math.sin(t * 2 + k) * 40, f = Math.abs(Math.sin(t * 12 + k)); g.fillStyle = ['#ffd34d', '#5ac8ff', '#ff8ad8'][k % 3]; g.beginPath(); g.ellipse(x - 7, y, 9 * f + 2, 7, 0, 0, 7); g.ellipse(x + 7, y, 9 * f + 2, 7, 0, 0, 7); g.fill(); }
  };
})();
