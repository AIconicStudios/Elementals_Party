'use strict';
(() => {
// Neon (hero 28), new look: sleek black undercut with a glowing cyan streak, and a futuristic nose-and-mouth respirator
// with animated LED bars and a magenta filter. Head frame: radius r, face to the LEFT, eye (-0.42r,-0.11r), nose (-0.97r,0).
const NEON_HEAD = function (g, r, t) {
  const gl = 0.6 + 0.4 * Math.sin(t * 4), LW = Math.max(1, r * 0.04);
  const lin = (y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, k) => gr.addColorStop(k / (stops.length - 1), c)); return gr; };
  // --- hair: shaved sides, a swept-back top, one neon streak
  g.beginPath(); g.moveTo(-r * 0.94, -r * 0.46);
  g.bezierCurveTo(-r * 1.02, -r * 0.95, -r * 0.4, -r * 1.22, r * 0.3, -r * 1.12);
  g.bezierCurveTo(r * 0.9, -r * 1.0, r * 1.1, -r * 0.55, r * 0.98, -r * 0.2);
  g.quadraticCurveTo(r * 0.6, -r * 0.42, r * 0.2, -r * 0.46); g.quadraticCurveTo(-r * 0.4, -r * 0.5, -r * 0.94, -r * 0.46); g.closePath();
  g.fillStyle = lin(-r * 1.2, -r * 0.4, ['#3a3848', '#16141c', '#08070c']); g.strokeStyle = '#000'; g.lineWidth = LW; g.fill(); g.stroke();
  g.save(); g.clip(); g.strokeStyle = 'rgba(160,170,200,0.4)'; g.lineWidth = Math.max(0.7, r * 0.03);
  for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-r * (0.8 - k * 0.15), -r * (0.6 + k * 0.08)); g.quadraticCurveTo(r * (0.0 + k * 0.1), -r * (1.15 - k * 0.04), r * (0.85 - k * 0.05), -r * (0.35 + k * 0.05)); g.stroke(); }
  g.shadowColor = '#3affe8'; g.shadowBlur = r * 0.3 * gl; g.strokeStyle = `rgba(58,255,232,${0.8 + 0.2 * gl})`; g.lineWidth = Math.max(1.5, r * 0.09);
  g.beginPath(); g.moveTo(-r * 0.7, -r * 0.62); g.quadraticCurveTo(r * 0.0, -r * 1.12, r * 0.85, -r * 0.42); g.stroke(); g.restore();
  // shaved side (fade) with two etched lines
  g.save(); g.beginPath(); g.arc(0, 0, r * 1.01, 0, 7); g.clip();   g.strokeStyle = 'rgba(58,255,232,0.7)'; g.lineWidth = Math.max(0.8, r * 0.025); for (const dy of [0, 0.09]) { g.beginPath(); g.moveTo(r * 0.3, -r * (0.32 - dy)); g.lineTo(r * 0.75, -r * (0.42 - dy)); g.stroke(); } g.restore();
  // --- respirator: strap first (behind), then the plate over nose and mouth
  g.strokeStyle = '#1a1820'; g.lineWidth = Math.max(1.5, r * 0.08); g.beginPath(); g.moveTo(-r * 0.25, r * 0.42); g.quadraticCurveTo(r * 0.0, r * 0.3, r * 0.18, r * 0.12); g.stroke();
  g.strokeStyle = `rgba(255,58,216,${0.6 + 0.3 * gl})`; g.lineWidth = Math.max(0.7, r * 0.02); g.stroke();
  g.fillStyle = '#1a1820'; g.beginPath(); g.ellipse(r * 0.2, r * 0.06, r * 0.1, r * 0.13, 0, 0, 7); g.fill(); g.fillStyle = `rgba(58,255,232,${0.7 + 0.3 * gl})`; g.beginPath(); g.arc(r * 0.2, r * 0.06, r * 0.04, 0, 7); g.fill();
  // plate (extends past the head outline to cover the nose)
  g.beginPath(); g.moveTo(-r * 0.62, -r * 0.08);
  g.quadraticCurveTo(-r * 1.0, -r * 0.16, -r * 1.22, r * 0.05);
  g.quadraticCurveTo(-r * 1.28, r * 0.3, -r * 1.02, r * 0.55);
  g.quadraticCurveTo(-r * 0.7, r * 0.72, -r * 0.3, r * 0.56);
  g.quadraticCurveTo(-r * 0.18, r * 0.25, -r * 0.62, -r * 0.08); g.closePath();
  g.fillStyle = lin(-r * 0.15, r * 0.7, ['#4a4858', '#22202c', '#0e0d14']); g.strokeStyle = '#000'; g.lineWidth = LW; g.fill(); g.stroke();
  g.save(); g.clip();
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(-r * 0.95, r * 0.02, r * 0.22, r * 0.07, -0.3, 0, 7); g.fill(); // gloss
  g.strokeStyle = 'rgba(120,120,150,0.5)'; g.lineWidth = Math.max(0.7, r * 0.02); g.beginPath(); g.moveTo(-r * 1.2, r * 0.22); g.quadraticCurveTo(-r * 0.7, r * 0.16, -r * 0.36, r * 0.3); g.stroke(); // panel seam
  // LED bars that pulse like a voice meter
  g.shadowColor = '#3affe8'; g.shadowBlur = r * 0.25;
  for (let k = 0; k < 5; k++) { const h = r * (0.05 + 0.09 * Math.abs(Math.sin(t * 6 + k * 1.3))), x = -r * (1.06 - k * 0.11), y = r * 0.38;
    g.fillStyle = `rgba(58,255,232,${0.75 + 0.25 * gl})`; g.fillRect(x - r * 0.025, y - h / 2, r * 0.05, h); }
  g.restore();
  // filter canister on the cheek with a glowing magenta ring
  g.beginPath(); g.arc(-r * 0.36, r * 0.36, r * 0.17, 0, 7); g.fillStyle = lin(r * 0.2, r * 0.52, ['#5a5868', '#1a1820']); g.fill(); g.strokeStyle = '#000'; g.lineWidth = LW * 0.8; g.stroke();
  g.save(); g.shadowColor = '#ff3ad8'; g.shadowBlur = r * 0.3 * gl; g.strokeStyle = `rgba(255,58,216,${0.75 + 0.25 * gl})`; g.lineWidth = Math.max(1, r * 0.045); g.beginPath(); g.arc(-r * 0.36, r * 0.36, r * 0.11, 0, 7); g.stroke(); g.restore();
  g.fillStyle = '#0a0a10'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(-r * 0.36 + Math.cos(k * 2.1 + t) * r * 0.05, r * 0.36 + Math.sin(k * 2.1 + t) * r * 0.05, r * 0.018, 0, 7); g.fill(); }
  // a thin neon line under the eye, like a HUD readout
  g.save(); g.shadowColor = '#3affe8'; g.shadowBlur = r * 0.2; g.strokeStyle = `rgba(58,255,232,${0.6 + 0.3 * gl})`; g.lineWidth = Math.max(0.8, r * 0.025);
  g.beginPath(); g.moveTo(-r * 0.2, -r * 0.02); g.lineTo(-r * 0.08, -r * 0.1); g.lineTo(r * 0.02, -r * 0.1); g.stroke(); g.restore();
};
{ const f0 = Char.faceAcc.bind(Char);
  Char.faceAcc = function (g, r, el, mood, t, seed) { if (el === 28 && r >= 4) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; NEON_HEAD(g, r, t || 0); g.restore(); return; } return f0(g, r, el, mood, t, seed); };
}
})();
