'use strict';
// Hero 35: Sahu, a sleepy little pharaoh.
// Striped nemes headdress with a gold cobra on the brow, blue-and-kohl eye make-up, a braided ceremonial beard,
// bronze skin, a broad bead collar over a bare chest, a gold belt and a white pleated kilt, leather sandals.
// Same frames as heroes3.js: head radius r, face LEFT, eye (-0.42r,-0.11r); torso ellipse rx .68r, ry .6r.
(() => {
  const K = 35;
  window.HERO35 = { id: K, key: 'pharaoh', mascot: 'Sahu', name: 'Pharaoh', color: '#f4c430', dark: '#2a4a9a', glyph: '🏺' };
  if (!ELEMENTS.some(e => e.id === K)) ELEMENTS.push(window.HERO35);
  CLAN[K] = { wrap: '#f4c430', wrap2: '#2a5ab8', hem: '#2a5ab8', pattern: 'none', orn: null, glove: '#b8743e', cuff: '#f4c430', shoe: '#8a5a2a', sole: '#5a3a1a', lace: '#5a3a1a' };
  PERSONA[K] = 1; Char.IRIS[K] = '#3a2a1a'; EL_BASE[K] = 2; delete FACEACC[K];
  Char.OUTFIT[K] = { style: 0, top: '#ffffff', trim: '#ffffff', bottoms: '#ffffff', custom: true };

  const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, k) => gr.addColorStop(k / (stops.length - 1), c)); return gr; };
  const LW = r => Math.max(1, r * 0.04);
  const GOLD = ['#fff0a0', '#f4c430', '#a87a10'], BLUE = ['#5a8ae8', '#2a5ab8', '#14306a'];
  const stripes = (g, x0, y0, x1, y1, h, vertical) => { // gold/blue bands (or an attire's own pair) across whatever is clipped
    const NM = (Char.OUTFIT[K] || {}).nemes, C0 = NM ? NM[0] : GOLD, C1 = NM ? NM[1] : BLUE;
    for (let k = 0, p = vertical ? x0 : y0; p < (vertical ? x1 : y1); p += h, k++) { g.fillStyle = k % 2 ? lin(g, 0, p, 0, p + h, C1) : lin(g, 0, p, 0, p + h, C0);
      if (vertical) g.fillRect(p, y0, h + 0.5, y1 - y0); else g.fillRect(x0, p, x1 - x0, h + 0.5); } };

  // ---------------------------------------------------------------- skin: warm bronze with a rounder, darker nose
  const wrap0 = Char.wrap.bind(Char);
  Char.wrap = function (g, r, C, el, t, seed) {
    if (el !== K || r <= 4) return wrap0(g, r, C, el, t, seed);
    g.save(); g.beginPath(); g.arc(0, 0, r * 1.01, 0, 7); g.clip();
    const sg = g.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r * 1.05); sg.addColorStop(0, 'rgba(200,134,84,0.45)'); sg.addColorStop(1, 'rgba(130,74,38,0.6)'); g.fillStyle = sg; g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4); g.restore();
    const nx = -r * 0.97, ny = -r * 0.02, nr = r * 0.19, ng = g.createRadialGradient(nx - nr * 0.35, ny - nr * 0.45, nr * 0.05, nx, ny, nr * 1.05);
    ng.addColorStop(0, '#e8a880'); ng.addColorStop(0.55, '#c07a50'); ng.addColorStop(1, '#8a4a28'); g.fillStyle = ng; g.beginPath(); g.arc(nx, ny, nr, 0, 7); g.fill();
    g.strokeStyle = '#5a2a14'; g.lineWidth = Math.max(0.6, r * 0.03); g.beginPath(); g.arc(nx, ny, nr, 1.66, 4.62); g.stroke();
    g.fillStyle = 'rgba(255,240,230,0.75)'; g.beginPath(); g.ellipse(nx - nr * 0.2, ny - nr * 0.35, nr * 0.38, nr * 0.22, -0.3, 0, 7); g.fill();
  };

  // ---------------------------------------------------------------- head (drawn after the face)
  const HEAD = (g, r, t) => {
    const ink = '#3a2a08', lw = LW(r);
    // sleepy eye make-up, fitted to the face's eye (centre ex,ey; half-size ew x eh): a heavy blue lid that also hides
    // the default lashes, a kohl line along the lid edge with a tapered wing toward the ear, a thin lower liner, three lashes
    const ex = -r * 0.42, ey = -r * 0.11, ew = r * 0.185, eh = r * 0.245, lidY = ey - eh * 0.12;
    g.beginPath(); g.moveTo(ex - ew * 1.12, lidY + eh * 0.04); g.bezierCurveTo(ex - ew * 1.2, ey - eh * 1.5, ex + ew * 1.25, ey - eh * 1.55, ex + ew * 1.2, lidY - eh * 0.04);
    g.quadraticCurveTo(ex, lidY + eh * 0.16, ex - ew * 1.12, lidY + eh * 0.04); g.closePath();
    g.fillStyle = lin(g, 0, ey - eh * 1.4, 0, lidY, ['#9ac0ff', '#3a6ad0', '#22489a']); g.fill();
    g.fillStyle = 'rgba(255,230,120,0.55)'; g.beginPath(); g.ellipse(ex - ew * 0.1, ey - eh * 0.85, ew * 0.55, eh * 0.14, -0.1, 0, 7); g.fill(); // gold shimmer
    const ink2 = '#14100c';
    g.fillStyle = ink2; g.beginPath(); g.moveTo(ex - ew * 1.12, lidY + eh * 0.02); g.quadraticCurveTo(ex, lidY + eh * 0.2, ex + ew * 1.15, lidY - eh * 0.02);
    g.lineTo(ex + ew * 2.0, ey - eh * 0.5); g.lineTo(ex + ew * 1.12, lidY + eh * 0.16); g.quadraticCurveTo(ex, lidY + eh * 0.34, ex - ew * 1.12, lidY + eh * 0.12); g.closePath(); g.fill(); // liner + wing
    g.strokeStyle = ink2; g.lineWidth = Math.max(0.8, r * 0.028);
    g.beginPath(); g.ellipse(ex, ey, ew * 1.04, eh * 1.04, 0, 0.35, Math.PI - 0.25); g.stroke(); // lower liner hugging the eye
    g.beginPath(); g.moveTo(ex + ew * 0.98, ey + eh * 0.32); g.quadraticCurveTo(ex + ew * 1.35, ey + eh * 0.1, ex + ew * 1.7, ey - eh * 0.3); g.stroke(); // ...meeting the wing
    g.lineWidth = Math.max(0.8, r * 0.022); for (const [f, len] of [[0.2, 0.32], [0.55, 0.4], [0.88, 0.45]]) { const x = ex + ew * (f * 2.2 - 1.1), y = lidY + eh * (0.16 - f * 0.12) - eh * 0.04;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + ew * 0.15, y - eh * len * 0.7, x + ew * 0.32, y - eh * len); g.stroke(); }
    // the nemes: a striped cloth over the crown that flares out behind the head
    const cloth = () => { g.beginPath(); g.moveTo(-r * 0.96, -r * 0.38); g.bezierCurveTo(-r * 1.02, -r * 1.14, r * 0.5, -r * 1.3, r * 0.94, -r * 0.6);
      g.quadraticCurveTo(r * 1.26, r * 0.1, r * 1.42, r * 0.95); g.lineTo(r * 0.72, r * 1.0); g.quadraticCurveTo(r * 0.62, r * 0.2, r * 0.42, -r * 0.1); g.quadraticCurveTo(r * 0.1, -r * 0.5, -r * 0.4, -r * 0.5); g.quadraticCurveTo(-r * 0.75, -r * 0.48, -r * 0.96, -r * 0.38); g.closePath(); };
    cloth(); g.save(); g.clip(); stripes(g, -r * 1.2, -r * 1.35, r * 1.5, r * 1.1, r * 0.12, false); g.restore();
    g.strokeStyle = ink; g.lineWidth = lw; cloth(); g.stroke();
    g.save(); cloth(); g.clip(); const sh = g.createRadialGradient(-r * 0.3, -r * 0.9, r * 0.1, r * 0.3, -r * 0.2, r * 1.5); sh.addColorStop(0, 'rgba(255,255,255,0.25)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,30,0.3)'); g.fillStyle = sh; g.fillRect(-r * 1.2, -r * 1.4, r * 2.8, r * 2.6); g.restore();
    // the lappet hanging down in front of the ear onto the chest
    const lap = () => { g.beginPath(); g.moveTo(r * 0.1, -r * 0.3); g.quadraticCurveTo(r * 0.0, r * 0.4, r * 0.02, r * 1.2); g.lineTo(r * 0.5, r * 1.2); g.quadraticCurveTo(r * 0.5, r * 0.3, r * 0.46, -r * 0.2); g.closePath(); };
    lap(); g.save(); g.clip(); stripes(g, -r * 0.1, -r * 0.4, r * 0.6, r * 1.3, r * 0.12, false); g.fillStyle = 'rgba(0,0,30,0.12)'; g.fillRect(r * 0.3, -r * 0.4, r * 0.3, r * 1.7); g.restore();
    g.strokeStyle = ink; g.lineWidth = lw; lap(); g.stroke();
    g.fillStyle = lin(g, 0, r * 1.12, 0, r * 1.26, GOLD); g.beginPath(); g.rect(r * 0.02, r * 1.12, r * 0.48, r * 0.1); g.fill(); g.stroke();
    // gold brow band
    g.beginPath(); g.moveTo(-r * 0.97, -r * 0.34); g.quadraticCurveTo(-r * 0.4, -r * 0.6, r * 0.2, -r * 0.42); g.lineTo(r * 0.2, -r * 0.3); g.quadraticCurveTo(-r * 0.4, -r * 0.48, -r * 0.96, -r * 0.22); g.closePath();
    g.fillStyle = lin(g, 0, -r * 0.55, 0, -r * 0.25, GOLD); g.fill(); g.strokeStyle = ink; g.lineWidth = lw * 0.8; g.stroke();
    // a little gold cobra rearing up on the brow, with a red gem
    g.save(); g.translate(-r * 0.78, -r * 0.48);
    g.beginPath(); g.moveTo(-r * 0.05, r * 0.05); g.quadraticCurveTo(-r * 0.12, -r * 0.12, -r * 0.02, -r * 0.24); g.quadraticCurveTo(r * 0.1, -r * 0.32, r * 0.12, -r * 0.2); g.quadraticCurveTo(r * 0.14, -r * 0.08, r * 0.06, r * 0.05); g.closePath();
    g.fillStyle = lin(g, -r * 0.1, -r * 0.3, r * 0.1, r * 0.05, GOLD); g.fill(); g.stroke();
    g.fillStyle = '#d8203a'; g.beginPath(); g.arc(r * 0.03, -r * 0.1, r * 0.04, 0, 7); g.fill(); g.fillStyle = '#14100c'; g.beginPath(); g.arc(-r * 0.03, -r * 0.24, Math.max(0.6, r * 0.018), 0, 7); g.fill(); g.restore();
    // the braided ceremonial beard under the chin
    const bd = () => { g.beginPath(); g.moveTo(-r * 0.68, r * 0.62); g.lineTo(-r * 0.46, r * 0.66); g.lineTo(-r * 0.5, r * 1.12); g.quadraticCurveTo(-r * 0.62, r * 1.2, -r * 0.7, r * 1.1); g.closePath(); };
    bd(); g.save(); g.clip(); stripes(g, -r * 0.8, r * 0.6, -r * 0.4, r * 1.25, r * 0.09, false); g.restore(); g.strokeStyle = ink; g.lineWidth = lw * 0.8; bd(); g.stroke();
    g.strokeStyle = 'rgba(58,42,8,0.8)'; g.lineWidth = Math.max(0.6, r * 0.02); g.beginPath(); g.moveTo(-r * 0.66, r * 0.62); g.quadraticCurveTo(-r * 0.6, r * 0.5, -r * 0.5, r * 0.5); g.stroke(); // strap
  };
  const face0 = Char.faceAcc.bind(Char);
  Char.faceAcc = function (g, r, el, mood, t, seed) {
    if (el !== K || r < 4) return face0(g, r, el, mood, t, seed);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; HEAD(g, r, t || 0); g.restore();
  };

  // ---------------------------------------------------------------- body: bare bronze chest, bead collar, belt, white kilt
  const out0 = Char.outfit.bind(Char);
  Char.outfit = function (g, r, el) {
    if (el !== K || !Char.OUTFIT[el].custom) return out0(g, r, el);
    const rx = r * 0.68, ry = r * 0.6, t = Char.T ? Char.T() : 0, ink = '#3a2a08', lw = Math.max(0.8, r * 0.035);
    // the kilt's pleated front panel hangs a little below the torso
    if (r > 5) { g.beginPath(); g.moveTo(-rx * 0.62, ry * 0.5); g.lineTo(-rx * 0.66, ry * 1.32); g.lineTo(rx * 0.1, ry * 1.32); g.lineTo(rx * 0.06, ry * 0.5); g.closePath();
      g.fillStyle = lin(g, 0, ry * 0.5, 0, ry * 1.3, ['#ffffff', '#ece6d6']); g.fill(); g.strokeStyle = ink; g.lineWidth = lw; g.stroke();
      g.strokeStyle = 'rgba(150,130,90,0.5)'; g.lineWidth = Math.max(0.5, r * 0.015); for (let k = 1; k < 5; k++) { const x = -rx * 0.62 + k * rx * 0.14; g.beginPath(); g.moveTo(x, ry * 0.55); g.lineTo(x - rx * 0.01, ry * 1.28); g.stroke(); }
      g.fillStyle = lin(g, 0, ry * 1.22, 0, ry * 1.34, GOLD); g.fillRect(-rx * 0.66, ry * 1.22, rx * 0.76, ry * 0.1); }
    g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.clip();
    g.fillStyle = lin(g, -rx, -ry, rx, ry, ['#d8925a', '#b8743e', '#7a4420']); g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4); // bare chest
    g.fillStyle = 'rgba(90,40,20,0.55)'; g.beginPath(); g.ellipse(-rx * 0.28, ry * 0.18, r * 0.03, r * 0.04, 0, 0, 7); g.fill(); // belly button
    g.fillStyle = 'rgba(120,60,30,0.35)'; for (const x of [-0.62, 0.12]) { g.beginPath(); g.arc(rx * x, -ry * 0.2, r * 0.04, 0, 7); g.fill(); }
    // white kilt + gold belt with a front buckle
    g.fillStyle = lin(g, 0, ry * 0.4, 0, ry * 1.1, ['#ffffff', '#f2eee2', '#d8d0bc']); g.fillRect(-rx * 1.2, ry * 0.4, rx * 2.4, ry);
    g.fillStyle = lin(g, 0, ry * 0.3, 0, ry * 0.5, GOLD); g.fillRect(-rx * 1.2, ry * 0.3, rx * 2.4, ry * 0.17);
    g.fillStyle = BLUE[1]; for (let x = -rx; x < rx; x += rx * 0.28) g.fillRect(x, ry * 0.35, rx * 0.1, ry * 0.07);
    // broad usekh collar: rows of gold, blue and turquoise beads
    const rows = [[GOLD, 0.0], [BLUE, 0.13], ['#3ac8b8', 0.24], [GOLD, 0.34]];
    rows.reverse().forEach(([c, d]) => { g.fillStyle = Array.isArray(c) ? lin(g, 0, -ry, 0, -ry * 0.2, c) : c; g.beginPath(); g.ellipse(-rx * 0.15, -ry * 1.05, rx * (0.95 - d * 0.3) + rx * 0.0, ry * (0.82 - d), 0, 0, Math.PI); g.fill(); });
    g.strokeStyle = ink; g.lineWidth = lw * 0.6; g.beginPath(); g.ellipse(-rx * 0.15, -ry * 1.05, rx * 0.95, ry * 0.82, 0, 0, Math.PI); g.stroke();
    g.fillStyle = '#fff6c8'; for (let k = 0; k < 9; k++) { const a = 0.2 + k * 0.34; g.beginPath(); g.arc(-rx * 0.15 + Math.cos(a) * rx * 0.88, -ry * 1.05 + Math.sin(a) * ry * 0.74, r * 0.025, 0, 7); g.fill(); }
    const sg = g.createRadialGradient(-rx * 0.4, -ry * 0.5, r * 0.05, 0, 0, rx * 1.1); sg.addColorStop(0, 'rgba(255,255,255,0.22)'); sg.addColorStop(0.6, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = sg; g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
    g.restore();
    g.strokeStyle = 'rgba(20,14,30,0.75)'; g.lineWidth = lw; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.stroke();
  };
})();
