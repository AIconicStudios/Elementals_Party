'use strict';
// Cute critter art shared by the retro games: big shiny eyes, blush, soft shading, a little waddle.
var CUTE = (() => {
  const eye = (g, x, y, r, look = 0, blink = false) => {
    if (blink) { g.strokeStyle = '#2a1a10'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r * 0.8, 0.2, Math.PI - 0.2); g.stroke(); return; }
    g.fillStyle = '#1c1420'; g.beginPath(); g.ellipse(x, y, r * 0.82, r, 0, 0, 7); g.fill();
    g.fillStyle = '#5a3a8a'; g.beginPath(); g.ellipse(x + look * r * 0.15, y + r * 0.3, r * 0.55, r * 0.5, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * 0.28 + look * r * 0.1, y - r * 0.38, r * 0.36, 0, 7); g.fill();
    g.beginPath(); g.arc(x + r * 0.3, y + r * 0.35, r * 0.16, 0, 7); g.fill();
  };
  const blush = (g, x, y, r) => { g.fillStyle = 'rgba(255,120,150,0.55)'; g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, 7); g.fill(); };
  const smile = (g, x, y, w, open) => { g.strokeStyle = '#3a1a10'; g.lineWidth = 1.4; g.lineCap = 'round'; if (open) { g.fillStyle = '#c0304a'; g.beginPath(); g.arc(x, y, w, 0, Math.PI); g.fill(); g.stroke(); } else { g.beginPath(); g.arc(x, y - w * 0.4, w, 0.35, Math.PI - 0.35); g.stroke(); } };
  const blinkAt = (t, seed) => ((t + seed * 1.37) % 3.4) < 0.12;
  // a round little acorn with a crunchy cap — feet at (0,0), facing +x (scale -1 to flip)
  const acorn = (g, x, y, face, t, seed = 0, angry = false) => {
    const w = Math.sin(t * 12 + seed), hop = Math.abs(w) * 2;
    g.save(); g.translate(x, y); g.scale((face || 1) * 1.2, 1.2);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(0, 0, 13, 3.5, 0, 0, 7); g.fill();
    g.fillStyle = '#6a3a14'; g.beginPath(); g.ellipse(-6 + w * 2, -2, 5, 3, 0, 0, 7); g.ellipse(6 - w * 2, -2, 5, 3, 0, 0, 7); g.fill();
    g.translate(0, -hop);
    const bg = g.createRadialGradient(-5, -18, 2, 0, -13, 17); bg.addColorStop(0, '#f8c888'); bg.addColorStop(0.6, '#d8904a'); bg.addColorStop(1, '#a05e24');
    g.fillStyle = bg; g.beginPath(); g.moveTo(-14, -20); g.bezierCurveTo(-16, -4, -6, 0, 0, 0); g.bezierCurveTo(6, 0, 16, -4, 14, -20); g.closePath(); g.fill();
    // cap
    const cg = g.createLinearGradient(0, -30, 0, -16); cg.addColorStop(0, '#8a5a2a'); cg.addColorStop(1, '#5a3410'); g.fillStyle = cg;
    g.beginPath(); g.ellipse(0, -21, 16, 8, 0, Math.PI, 0); g.lineTo(16, -19); g.quadraticCurveTo(0, -15, -16, -19); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,220,170,0.35)'; g.lineWidth = 1; for (let k = -12; k <= 12; k += 6) { g.beginPath(); g.moveTo(k - 3, -28 + Math.abs(k) * 0.3); g.lineTo(k + 3, -20); g.stroke(); }
    g.strokeStyle = '#5a3410'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(1, -29); g.quadraticCurveTo(3, -35, 7, -35); g.stroke();
    g.fillStyle = '#7ac84a'; g.beginPath(); g.ellipse(9, -35, 4, 2, -0.4, 0, 7); g.fill();
    eye(g, -1, -10, 4.4, 1, blinkAt(t, seed)); eye(g, 9, -10, 4.4, 1, blinkAt(t, seed));
    blush(g, -6, -4, 3); blush(g, 13, -4, 2.6);
    if (angry) { g.strokeStyle = '#3a1a10'; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, -17); g.lineTo(3, -15); g.moveTo(11, -17); g.lineTo(5, -15); g.stroke(); }
    smile(g, 4, -3, 2.2, false);
    g.restore();
  };
  // a fluffy snow puff with tiny ears — feet at (0,0), facing +x
  const puff = (g, x, y, face, t, seed = 0) => {
    const w = Math.sin(t * 10 + seed), sq = 1 + Math.abs(w) * 0.06;
    g.save(); g.translate(x, y); g.scale(face || 1, 1);
    g.fillStyle = 'rgba(0,30,60,0.18)'; g.beginPath(); g.ellipse(0, 0, 14, 3.5, 0, 0, 7); g.fill();
    g.fillStyle = '#c8d8f0'; g.beginPath(); g.ellipse(-6 + w * 2.5, -2, 4.5, 3, 0, 0, 7); g.ellipse(6 - w * 2.5, -2, 4.5, 3, 0, 0, 7); g.fill();
    g.scale(1 / sq, sq);
    // ears
    g.fillStyle = '#f4f8ff'; g.beginPath(); g.ellipse(-7, -24, 4, 7, -0.3, 0, 7); g.ellipse(6, -25, 4, 7, 0.3, 0, 7); g.fill();
    g.fillStyle = '#ffb8cc'; g.beginPath(); g.ellipse(-7, -24, 2, 4, -0.3, 0, 7); g.ellipse(6, -25, 2, 4, 0.3, 0, 7); g.fill();
    // fluffy body: a ring of soft bumps
    const bg = g.createRadialGradient(-4, -16, 2, 0, -11, 16); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.7, '#eef4ff'); bg.addColorStop(1, '#b8c8e8');
    g.fillStyle = bg; g.beginPath(); for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI * 2, rr = 13 + (k % 2) * 1.6; g.lineTo(Math.cos(a) * rr * 1.05, -11 + Math.sin(a) * rr * 0.9); } g.closePath(); g.fill();
    eye(g, 1, -13, 3.6, 1, blinkAt(t, seed)); eye(g, 9, -13, 3.6, 1, blinkAt(t, seed));
    blush(g, -3, -7, 3); blush(g, 13, -7, 2.4);
    g.fillStyle = '#ff9ab0'; g.beginPath(); g.ellipse(5.5, -8.5, 1.6, 1.2, 0, 0, 7); g.fill();
    smile(g, 5.5, -7, 2, false);
    g.restore();
  };
  return { eye, blush, smile, acorn, puff };
})();
