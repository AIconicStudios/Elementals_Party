'use strict';
// Prop art: carved tikis (Tiki Toss), the rare torch-relay token, the X-marks-the-spot dig site, board area signboards.
window.PropArt = (() => {
  const ol = (g, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const grain = (g, x, y, w, h, seed) => { g.save(); g.strokeStyle = 'rgba(40,18,6,0.28)'; g.lineWidth = 1.5; for (let k = 0; k < 9; k++) { const gx = x + (k + 0.5) * w / 9; g.beginPath(); g.moveTo(gx, y); for (let q = 0; q <= 8; q++) g.lineTo(gx + Math.sin(q * 0.9 + k * 1.3 + seed) * 4, y + q * h / 8); g.stroke(); } g.restore(); };

  // ---------------------------------------------------------------- carved tiki: 4 faces
  const TIKI = [
    { wood: ['#b07a44', '#7a4a22', '#4a2a10'], paint: '#e83a2a', face: 'angry' },
    { wood: ['#c89a5a', '#8a6030', '#5a3a14'], paint: '#2aa8e8', face: 'grin' },
    { wood: ['#8a5a32', '#5a3418', '#2e1808'], paint: '#ffd23a', face: 'shout' },
    { wood: ['#a8805a', '#6a4a2a', '#3a2410'], paint: '#3ac85a', face: 'calm' },
  ];
  function tiki(g, x, y, s, kind = 0, t = 0) {
    const T = TIKI[kind % 4], W = 110 * s, H = 170 * s;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, H * 0.52, W * 0.7, H * 0.08, 0, 0, 7); g.fill();
    // leaves crown
    for (let k = -3; k <= 3; k++) { g.save(); g.translate(0, -H * 0.5); g.rotate(k * 0.32 + Math.sin(t * 2 + k) * 0.03); g.fillStyle = k % 2 ? '#2f8a3a' : '#3fa848'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(14 * s, -40 * s, 0, -70 * s); g.quadraticCurveTo(-14 * s, -40 * s, 0, 0); g.fill(); g.strokeStyle = 'rgba(20,60,20,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -66 * s); g.stroke(); g.restore(); }
    // carved block
    const bg = g.createLinearGradient(-W / 2, 0, W / 2, 0); bg.addColorStop(0, T.wood[2]); bg.addColorStop(0.3, T.wood[0]); bg.addColorStop(0.7, T.wood[1]); bg.addColorStop(1, T.wood[2]);
    g.fillStyle = bg; rr(g, -W / 2, -H / 2, W, H, 18 * s); g.fill(); ol(g, 4 * s, '#2a1406'); grain(g, -W / 2, -H / 2, W, H, kind);
    // brow ridge
    g.fillStyle = T.wood[0]; rr(g, -W * 0.48, -H * 0.3, W * 0.96, H * 0.1, 8 * s); g.fill(); ol(g, 2.5 * s, '#2a1406');
    // deep carved eyes with paint ring
    for (const sx of [-1, 1]) { const ex = sx * W * 0.22, ey = -H * 0.12;
      g.fillStyle = T.paint; g.beginPath(); g.ellipse(ex, ey, W * 0.17, H * 0.085, 0, 0, 7); g.fill();
      const eg = g.createRadialGradient(ex, ey - 4 * s, 2, ex, ey, W * 0.13); eg.addColorStop(0, '#1a0a02'); eg.addColorStop(1, '#3a1a08'); g.fillStyle = eg; g.beginPath(); g.ellipse(ex, ey, W * 0.12, H * (T.face === 'angry' ? 0.04 : 0.06), sx * (T.face === 'angry' ? -0.25 : 0), 0, 7); g.fill();
      g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(ex, ey, 4 * s, 0, 7); g.fill(); }
    // nose
    g.fillStyle = T.wood[1]; g.beginPath(); g.moveTo(0, -H * 0.1); g.lineTo(-W * 0.13, H * 0.06); g.quadraticCurveTo(0, H * 0.11, W * 0.13, H * 0.06); g.closePath(); g.fill(); ol(g, 2.5 * s, '#2a1406');
    for (const sx of [-1, 1]) { g.fillStyle = '#1a0a02'; g.beginPath(); g.arc(sx * W * 0.06, H * 0.06, 4 * s, 0, 7); g.fill(); }
    // mouth
    const my = H * 0.24;
    g.fillStyle = '#1a0a02';
    if (T.face === 'shout') { g.beginPath(); g.ellipse(0, my, W * 0.3, H * 0.13, 0, 0, 7); g.fill(); }
    else if (T.face === 'calm') { rr(g, -W * 0.3, my - H * 0.03, W * 0.6, H * 0.07, 6 * s); g.fill(); }
    else { g.beginPath(); g.moveTo(-W * 0.36, my - H * 0.06); g.quadraticCurveTo(0, my + (T.face === 'grin' ? H * 0.22 : H * 0.12), W * 0.36, my - H * 0.06); g.quadraticCurveTo(0, my + H * 0.02, -W * 0.36, my - H * 0.06); g.fill(); }
    // teeth
    g.fillStyle = '#f4e8c8'; const tn = 0; if (T.face !== 'calm') { g.fillStyle = '#c8384a'; g.beginPath(); g.ellipse(0, my + H * (T.face === 'shout' ? 0.06 : 0.04), W * 0.14, H * 0.04, 0, 0, 7); g.fill(); } for (let k = 0; k < tn; k++) { const tx = -W * 0.25 + k * W * 0.1; g.beginPath(); g.moveTo(tx, my - H * 0.04); g.lineTo(tx + W * 0.08, my - H * 0.04); g.lineTo(tx + W * 0.04, my + H * 0.03); g.closePath(); g.fill(); }
    // painted chin stripes + carved bands
    g.fillStyle = T.paint; for (let k = 0; k < 3; k++) g.fillRect(-W * 0.35 + k * W * 0.27, H * 0.38, W * 0.16, H * 0.05);
    g.strokeStyle = '#2a1406'; g.lineWidth = 3 * s; for (const yy of [-H * 0.42, H * 0.45]) { g.beginPath(); g.moveTo(-W / 2, yy); g.lineTo(W / 2, yy); g.stroke(); }
    // highlight
    g.fillStyle = 'rgba(255,240,200,0.12)'; rr(g, -W * 0.42, -H * 0.46, W * 0.18, H * 0.9, 8 * s); g.fill();
    g.restore();
  }

  // ---------------------------------------------------------------- torch-relay token: a golden flame medallion (rare)
  function token(g, x, y, s, t = 0) {
    g.save(); g.translate(x, y + Math.sin(t * 3) * 6 * s);
    const glow = g.createRadialGradient(0, 0, 10 * s, 0, 0, 90 * s); glow.addColorStop(0, 'rgba(255,200,80,0.6)'); glow.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = glow; g.beginPath(); g.arc(0, 0, 90 * s, 0, 7); g.fill();
    for (let k = 0; k < 12; k++) { g.save(); g.rotate(k * Math.PI / 6 + t * 0.6); g.fillStyle = 'rgba(255,230,140,0.35)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-6 * s, -80 * s); g.lineTo(6 * s, -80 * s); g.fill(); g.restore(); }
    const rim = g.createLinearGradient(-40 * s, -40 * s, 40 * s, 40 * s); rim.addColorStop(0, '#fff0a0'); rim.addColorStop(0.5, '#e0a020'); rim.addColorStop(1, '#8a5a08'); g.fillStyle = rim; g.beginPath(); g.arc(0, 0, 44 * s, 0, 7); g.fill(); ol(g, 3 * s, '#5a3a04');
    g.fillStyle = '#c88a14'; g.beginPath(); g.arc(0, 0, 34 * s, 0, 7); g.fill(); g.strokeStyle = '#ffe680'; g.lineWidth = 2 * s; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 36 * s, Math.sin(a) * 36 * s); g.lineTo(Math.cos(a) * 41 * s, Math.sin(a) * 41 * s); g.stroke(); }
    // torch emblem
    g.fillStyle = '#7a4a10'; g.beginPath(); g.moveTo(-6 * s, 4 * s); g.lineTo(6 * s, 4 * s); g.lineTo(3 * s, 26 * s); g.lineTo(-3 * s, 26 * s); g.closePath(); g.fill();
    const fl = g.createLinearGradient(0, -26 * s, 0, 6 * s); fl.addColorStop(0, '#fff6c0'); fl.addColorStop(0.5, '#ffb030'); fl.addColorStop(1, '#e8501a'); g.fillStyle = fl; g.beginPath(); g.moveTo(0, -28 * s + Math.sin(t * 9) * 2 * s); g.quadraticCurveTo(14 * s, -8 * s, 8 * s, 4 * s); g.lineTo(-8 * s, 4 * s); g.quadraticCurveTo(-14 * s, -8 * s, 0, -28 * s); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(-16 * s, -18 * s, 8 * s, 14 * s, -0.6, 0, 7); g.fill();
    // sparkle
    const sp = (sx, sy, k) => { g.save(); g.translate(sx, sy); g.rotate(t * 2 + k); g.fillStyle = '#fff'; g.beginPath(); for (let q = 0; q < 8; q++) { const r = q % 2 ? 2 * s : 9 * s, a = q * Math.PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); };
    sp(34 * s, -34 * s, 0); sp(-38 * s, 26 * s, 1);
    g.restore();
  }

  // ---------------------------------------------------------------- X marks the spot (dug sand, painted X, stakes and rope)
  function xspot(g, x, y, s, t = 0, dug = 0, shovel = true) {
    g.save(); g.translate(x, y);
    // disturbed sand mound
    const sg = g.createRadialGradient(0, 0, 10 * s, 0, 0, 110 * s); sg.addColorStop(0, '#e8c888'); sg.addColorStop(0.7, '#d8b070'); sg.addColorStop(1, 'rgba(216,176,112,0)'); g.fillStyle = sg; g.beginPath(); g.ellipse(0, 0, 120 * s, 70 * s, 0, 0, 7); g.fill();
    for (let k = 0; k < 40; k++) { const a = k * 2.4, r = (20 + (k * 37) % 80) * s; g.fillStyle = k % 3 ? 'rgba(160,120,60,0.35)' : 'rgba(255,240,200,0.5)'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r * 0.55, (2 + k % 3) * s, 0, 7); g.fill(); }
    // stakes + rope square
    const P = [[-80, -42], [80, -42], [80, 42], [-80, 42]].map(([a, b]) => [a * s, b * s]);
    g.strokeStyle = '#c8a060'; g.lineWidth = 3 * s; g.beginPath(); P.forEach(([a, b], k) => { const [c, d] = P[(k + 1) % 4]; g.moveTo(a, b - 18 * s); g.quadraticCurveTo((a + c) / 2, (b + d) / 2 - 8 * s, c, d - 18 * s); }); g.stroke();
    P.forEach(([a, b]) => { g.fillStyle = '#6a4220'; g.fillRect(a - 4 * s, b - 26 * s, 8 * s, 30 * s); g.fillStyle = '#e83a2a'; g.beginPath(); g.moveTo(a + 4 * s, b - 26 * s); g.lineTo(a + 20 * s, b - 21 * s); g.lineTo(a + 4 * s, b - 16 * s); g.fill(); });
    if (!dug) {
      // painted X: two thick brush strokes with drips
      for (const [a, b, c, d] of [[-48, -28, 48, 28], [48, -28, -48, 28]]) { g.lineCap = 'round'; g.strokeStyle = '#7a1408'; g.lineWidth = 22 * s; g.beginPath(); g.moveTo(a * s, b * s + 3 * s); g.lineTo(c * s, d * s + 3 * s); g.stroke(); g.strokeStyle = '#e8321e'; g.lineWidth = 17 * s; g.beginPath(); g.moveTo(a * s, b * s); g.lineTo(c * s, d * s); g.stroke(); g.strokeStyle = 'rgba(255,160,140,0.6)'; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(a * s * 0.9, b * s * 0.9 - 3 * s); g.lineTo(c * s * 0.9, d * s * 0.9 - 3 * s); g.stroke(); }
      const pulse = 0.5 + 0.5 * Math.sin(t * 4); g.strokeStyle = `rgba(255,230,120,${0.3 + pulse * 0.4})`; g.lineWidth = 4 * s; g.beginPath(); g.ellipse(0, 0, 70 * s + pulse * 8 * s, 40 * s + pulse * 5 * s, 0, 0, 7); g.stroke();
    } else {
      // dug hole with a chest peeking out
      g.fillStyle = '#5a3a18'; g.beginPath(); g.ellipse(0, 0, 58 * s, 30 * s, 0, 0, 7); g.fill(); g.fillStyle = '#3a2410'; g.beginPath(); g.ellipse(0, 4 * s, 48 * s, 22 * s, 0, 0, 7); g.fill();
      g.fillStyle = '#8a4a1a'; rr(g, -30 * s, -14 * s, 60 * s, 30 * s, 5 * s); g.fill(); ol(g, 3 * s, '#3a1a08'); g.fillStyle = '#e0b030'; g.fillRect(-30 * s, -2 * s, 60 * s, 6 * s); g.fillRect(-5 * s, -14 * s, 10 * s, 30 * s);
      g.fillStyle = '#ffe680'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(-20 * s + k * 8 * s, -16 * s - (k % 2) * 3 * s, 4 * s, 0, 7); g.fill(); }
      g.fillStyle = '#c8a060'; g.beginPath(); g.ellipse(70 * s, 10 * s, 22 * s, 10 * s, 0, 0, 7); g.fill(); // spoil heap
    }
    // shovel stuck in the sand
    if (shovel) { g.save(); g.translate(96 * s, -10 * s); g.rotate(0.35); g.fillStyle = '#7a4a22'; g.fillRect(-3 * s, -70 * s, 6 * s, 60 * s); g.fillStyle = '#9aa4ae'; g.beginPath(); g.moveTo(-14 * s, -12 * s); g.lineTo(14 * s, -12 * s); g.lineTo(10 * s, 16 * s); g.quadraticCurveTo(0, 24 * s, -10 * s, 16 * s); g.closePath(); g.fill(); ol(g, 2 * s, '#4a525a'); g.fillStyle = '#7a4a22'; g.fillRect(-10 * s, -76 * s, 20 * s, 6 * s); g.restore(); }
    g.restore();
  }

  // ---------------------------------------------------------------- board area signboard (stands beside the road, never on spaces)
  function sign(g, x, y, text, col = '#e8501a', s = 1, t = 0) {
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.5 + x) * 0.015);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, 70 * s, 50 * s, 10 * s, 0, 0, 7); g.fill();
    for (const px of [-60, 60]) { const pg = g.createLinearGradient(px * s - 6 * s, 0, px * s + 6 * s, 0); pg.addColorStop(0, '#5a3418'); pg.addColorStop(1, '#8a5a2a'); g.fillStyle = pg; g.fillRect(px * s - 6 * s, -20 * s, 12 * s, 90 * s); }
    g.font = `900 ${26 * s}px "Arial Black", Arial`; const w = Math.max(150 * s, g.measureText(text).width + 50 * s);
    const bg = g.createLinearGradient(0, -60 * s, 0, 10 * s); bg.addColorStop(0, '#c8904a'); bg.addColorStop(1, '#8a5a28'); g.fillStyle = bg; rr(g, -w / 2, -62 * s, w, 64 * s, 10 * s); g.fill(); ol(g, 4 * s, '#3a1e08');
    grain(g, -w / 2, -62 * s, w, 64 * s, x);
    g.fillStyle = col; rr(g, -w / 2 + 8 * s, -54 * s, w - 16 * s, 48 * s, 7 * s); g.fill();
    for (const [nx, ny] of [[-w / 2 + 14 * s, -48 * s], [w / 2 - 14 * s, -48 * s], [-w / 2 + 14 * s, -12 * s], [w / 2 - 14 * s, -12 * s]]) { g.fillStyle = '#d8d8d8'; g.beginPath(); g.arc(nx, ny, 3.5 * s, 0, 7); g.fill(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(30,10,0,0.8)'; g.lineWidth = 6 * s; g.strokeText(text, 0, -29 * s); g.fillStyle = '#fff8e0'; g.fillText(text, 0, -29 * s);
    g.restore();
  }
  return { tiki, token, xspot, sign };
})();
