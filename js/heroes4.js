'use strict';
// Heroes 33-34: Cipher (a fedora-and-trench-coat secret agent) and Riff (a red-mohawk punk rocker).
// Same frames as heroes3.js. Head: circle of radius r at the origin, face to the LEFT, eye at (-0.42r,-0.11r).
// Torso (outfit): ellipse rx = 0.68r, ry = 0.6r at the origin; the head sits ~2.17 ry above the torso centre.
(() => {
  const HEROES4 = [
    { id: 33, key: 'agent', mascot: 'Cipher', name: 'Secret Agent', color: '#9aa0aa', dark: '#3a3e46', glyph: '🕵️' },
    { id: 34, key: 'punk', mascot: 'Riff', name: 'Punk Rock', color: '#ff2a4a', dark: '#1a1a1e', glyph: '🎸' },
  ];
  window.HEROES4 = HEROES4;
  CLAN[33] = { wrap: '#8a8f98', wrap2: '#2a2e3a', hem: '#2a2e3a', pattern: 'none', orn: null, glove: '#2a2420', cuff: '#8a8f98', shoe: '#5a3a22', sole: '#1a120a', lace: '#1a120a' };
  CLAN[34] = { wrap: '#1c1c22', wrap2: '#e8202e', hem: '#e8202e', pattern: 'none', orn: null, glove: '#1a1a1e', cuff: '#e8202e', shoe: '#16161a', sole: '#3a3a40', lace: '#e8202e', boot: true };
  PERSONA[33] = 3; PERSONA[34] = 2;
  Object.assign(Char.IRIS, { 33: '#4a5a6a', 34: '#3aa84a' });
  EL_BASE[33] = 0; EL_BASE[34] = 2;
  HEROES4.forEach(h => { if (!ELEMENTS.some(e => e.id === h.id)) ELEMENTS.push(h); });
  [33, 34].forEach(k => { Char.OUTFIT[k] = { style: 0, top: '#ffffff', trim: '#ffffff', bottoms: '#ffffff', custom: true }; delete FACEACC[k]; });

  const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, k) => gr.addColorStop(k / (stops.length - 1), c)); return gr; };
  const LW = r => Math.max(1, r * 0.04);
  const fillInk = (g, fill, ink, lw) => { g.fillStyle = fill; g.fill(); if (ink) { g.strokeStyle = ink; g.lineWidth = lw; g.stroke(); } };
  const headClip = (g, r, k = 1.01) => { g.beginPath(); g.arc(0, 0, r * k, 0, 7); g.clip(); };

  // ---------------------------------------------------------------- heads
  const HEAD = {
    33(g, r, t) { // Cipher: a grey felt fedora tipped low over the eyes, black band, short dark hair at the nape
      const O = Char.OUTFIT[33] || {}, HC = O.hatCol || ['#c4c8ce', '#8a8f98', '#4e535c'], ink = '#22252c', lw = LW(r);
      // short hair showing under the hat at the back, and a sideburn
      g.save(); headClip(g, r); g.fillStyle = lin(g, 0, -r * 0.6, 0, r * 0.2, ['#3a2e26', '#1e1814']);
      g.beginPath(); g.moveTo(r * 0.3, -r * 0.6); g.quadraticCurveTo(r * 0.95, -r * 0.62, r * 1.05, -r * 0.1); g.quadraticCurveTo(r * 0.95, r * 0.2, r * 0.7, r * 0.24); g.quadraticCurveTo(r * 0.62, -r * 0.1, r * 0.3, -r * 0.3); g.closePath(); g.fill();
      // the brim throws a soft shadow over the brow
      const sg = g.createLinearGradient(0, -r * 0.62, 0, -r * 0.02); sg.addColorStop(0, 'rgba(20,22,30,0.55)'); sg.addColorStop(1, 'rgba(20,22,30,0)'); g.fillStyle = sg; g.fillRect(-r * 1.2, -r * 0.62, r * 2.4, r * 0.6); g.restore();
      // brim (whole, tipped down at the front)
      const brim = () => { g.beginPath(); g.ellipse(-r * 0.04, -r * 0.55, r * 1.24, r * 0.2, -0.1, 0, 7); };
      brim(); fillInk(g, lin(g, 0, -r * 0.75, 0, -r * 0.35, [HC[0], HC[1], HC[2]]), ink, lw);
      // crown with a centre dent and a front pinch
      g.beginPath(); g.moveTo(-r * 0.76, -r * 0.5); g.bezierCurveTo(-r * 0.82, -r * 0.95, -r * 0.72, -r * 1.22, -r * 0.42, -r * 1.24);
      g.quadraticCurveTo(-r * 0.05, -r * 1.12, r * 0.3, -r * 1.3); g.bezierCurveTo(r * 0.7, -r * 1.3, r * 0.84, -r * 0.95, r * 0.8, -r * 0.62); g.quadraticCurveTo(r * 0.0, -r * 0.5, -r * 0.76, -r * 0.5); g.closePath();
      fillInk(g, lin(g, -r * 0.8, -r * 1.3, r * 0.8, -r * 0.5, [HC[0], HC[1], HC[2]]), ink, lw);
      g.save(); g.clip();
      g.strokeStyle = 'rgba(30,32,40,0.45)'; g.lineWidth = Math.max(0.8, r * 0.035); g.beginPath(); g.moveTo(-r * 0.48, -r * 1.18); g.quadraticCurveTo(-r * 0.05, -r * 1.02, r * 0.42, -r * 1.24); g.stroke(); // top crease
      g.fillStyle = 'rgba(30,32,40,0.3)'; for (const y of [-0.98, -0.8]) { g.beginPath(); g.ellipse(-r * 0.66, r * y, r * 0.08, r * 0.12, 0.2, 0, 7); g.fill(); } // pinch dimples
      g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.ellipse(-r * 0.25, -r * 1.12, r * 0.32, r * 0.06, -0.15, 0, 7); g.fill();
      // band + a little bow at the side
      g.fillStyle = lin(g, 0, -r * 0.74, 0, -r * 0.52, ['#3a3a44', '#14141a']); g.beginPath(); g.moveTo(-r * 0.9, -r * 0.54); g.quadraticCurveTo(0, -r * 0.82, r * 0.9, -r * 0.72); g.lineTo(r * 0.9, -r * 0.56); g.quadraticCurveTo(0, -r * 0.64, -r * 0.9, -r * 0.4); g.closePath(); g.fill();
      g.restore();
      g.fillStyle = '#14141a'; g.strokeStyle = ink; g.lineWidth = lw * 0.6; g.beginPath(); g.moveTo(r * 0.5, -r * 0.66); g.lineTo(r * 0.68, -r * 0.78); g.lineTo(r * 0.7, -r * 0.56); g.closePath(); g.fill(); g.stroke();
      // the front lip of the brim, over the crown's base
      g.save(); brim(); g.clip(); g.beginPath(); g.rect(-r * 1.4, -r * 0.56, r * 2.8, r * 0.4); g.clip(); brim(); g.fillStyle = lin(g, 0, -r * 0.56, 0, -r * 0.34, [HC[1], HC[2]]); g.fill(); g.restore();
      g.strokeStyle = ink; g.lineWidth = lw; brim(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = Math.max(0.6, r * 0.025); g.beginPath(); g.ellipse(-r * 0.04, -r * 0.56, r * 1.12, r * 0.13, -0.1, Math.PI * 1.1, Math.PI * 1.55); g.stroke();
      // a sly sideways glance: a sharp little brow under the brim
      g.strokeStyle = '#2a2018'; g.lineWidth = Math.max(1, r * 0.05); g.beginPath(); g.moveTo(-r * 0.6, -r * 0.3); g.quadraticCurveTo(-r * 0.42, -r * 0.36, -r * 0.26, -r * 0.28); g.stroke();
    },
    34(g, r, t) { // Riff: shaved sides, a tall red liberty-spike mohawk, hoop earrings, a brow bar and a nose ring
      const O = Char.OUTFIT[34] || {}, HC = O.hairCol || ['#ff8a7a', '#e8202e', '#8a0a14'], ink = O.hairInk || '#4a0610', lw = LW(r);
      // buzzed sides: a faint stubble shade over the crown
      g.save(); headClip(g, r); const st = g.createRadialGradient(r * 0.1, -r * 0.6, r * 0.1, r * 0.1, -r * 0.6, r * 0.9); st.addColorStop(0, 'rgba(60,30,30,0.32)'); st.addColorStop(1, 'rgba(60,30,30,0)');
      g.fillStyle = st; g.fillRect(-r * 0.8, -r * 1.2, r * 2, r * 1.1);
      g.fillStyle = 'rgba(40,20,20,0.35)'; for (let k = 0; k < 40; k++) { const a = -2.6 + (k * 0.618 % 1) * 2.2, d = r * (0.55 + ((k * 0.37) % 1) * 0.4); g.fillRect(Math.cos(a) * d + r * 0.1, Math.sin(a) * d - r * 0.05, Math.max(0.6, r * 0.018), Math.max(0.6, r * 0.018)); }
      // dark eyeliner smudge
      g.fillStyle = 'rgba(20,10,20,0.35)'; g.beginPath(); g.ellipse(-r * 0.42, -r * 0.02, r * 0.17, r * 0.05, 0.1, 0, 7); g.fill(); g.restore();
      // the spikes, back to front, fanning out of the crown
      const N = 7, sway = Math.sin(t * 3) * 0.03;
      for (let k = N - 1; k >= 0; k--) { const f = k / (N - 1), a = -2.25 + f * 1.75 + sway, len = r * (0.62 + Math.sin(f * Math.PI) * 0.3 + (k === 0 ? -0.06 : 0)), b = r * 0.17;
        const bx = Math.cos(a) * r * 0.86, by = Math.sin(a) * r * 0.86, tx = Math.cos(a - 0.12) * (r * 0.86 + len), ty = Math.sin(a - 0.12) * (r * 0.86 + len), px = -Math.sin(a), py = Math.cos(a);
        g.beginPath(); g.moveTo(bx - px * b, by - py * b); g.quadraticCurveTo((bx + tx) / 2 - px * b * 0.6, (by + ty) / 2 - py * b * 0.6, tx, ty); g.quadraticCurveTo((bx + tx) / 2 + px * b * 0.5, (by + ty) / 2 + py * b * 0.5, bx + px * b, by + py * b); g.closePath();
        fillInk(g, lin(g, tx, ty, bx, by, [HC[0], HC[1], HC[2]]), ink, lw);
        g.strokeStyle = 'rgba(255,220,210,0.5)'; g.lineWidth = Math.max(0.6, r * 0.022); g.beginPath(); g.moveTo(bx - px * b * 0.3, by - py * b * 0.3); g.lineTo((bx + tx * 2) / 3, (by + ty * 2) / 3); g.stroke(); }
      // the strip the spikes grow from
      g.strokeStyle = HC[2]; g.lineCap = 'round'; g.lineWidth = r * 0.09; g.beginPath(); g.arc(0, 0, r * 0.97, -2.28, -0.48); g.stroke();
      // hoop earrings + a stud on the ear
      g.strokeStyle = '#d8dce4'; g.lineWidth = Math.max(0.8, r * 0.035); g.beginPath(); g.arc(r * 0.16, r * 0.3, r * 0.09, -0.6, Math.PI * 1.5); g.stroke();
      g.strokeStyle = '#ffd34d'; g.lineWidth = Math.max(0.7, r * 0.028); g.beginPath(); g.arc(r * 0.24, r * 0.24, r * 0.06, -0.3, Math.PI * 1.6); g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(r * 0.2, r * 0.08, Math.max(0.8, r * 0.03), 0, 7); g.fill();
      // eyebrow bar and nose ring
      g.fillStyle = '#c8ccd4'; for (const [x, y] of [[-0.26, -0.4], [-0.2, -0.28]]) { g.beginPath(); g.arc(r * x, r * y, Math.max(0.8, r * 0.03), 0, 7); g.fill(); }
      g.strokeStyle = '#c8ccd4'; g.lineWidth = Math.max(0.7, r * 0.03); g.beginPath(); g.arc(-r * 0.93, r * 0.14, r * 0.06, 0.3, Math.PI * 1.1); g.stroke();
    },
  };
  const face0 = Char.faceAcc.bind(Char);
  Char.faceAcc = function (g, r, el, mood, t, seed) {
    if ((el !== 33 && el !== 34) || r < 4) return face0(g, r, el, mood, t, seed);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; HEAD[el](g, r, t || 0); g.restore();
  };

  // ---------------------------------------------------------------- bodies
  const COAT = ['#b8bcc4', '#8a8f98', '#5a5f68'];
  const BODY = {
    33(g, r, rx, ry, t) { // belted, double-breasted trench coat over a white shirt and dark tie
      g.fillStyle = lin(g, -rx, -ry, rx, ry, COAT); g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
      const ink = '#3a3e46', lw = Math.max(0.7, r * 0.025);
      g.fillStyle = '#ece8de'; g.beginPath(); g.moveTo(-rx * 0.62, -ry * 1.05); g.lineTo(-rx * 0.3, -ry * 0.2); g.lineTo(rx * 0.02, -ry * 1.05); g.closePath(); g.fill(); // shirt
      g.fillStyle = lin(g, 0, -ry, 0, -ry * 0.2, ['#4a4e5e', '#22252e']); g.beginPath(); g.moveTo(-rx * 0.37, -ry * 0.95); g.lineTo(-rx * 0.23, -ry * 0.95); g.lineTo(-rx * 0.25, -ry * 0.3); g.lineTo(-rx * 0.3, -ry * 0.22); g.lineTo(-rx * 0.35, -ry * 0.3); g.closePath(); g.fill(); // tie
      g.strokeStyle = ink; g.lineWidth = lw; g.lineJoin = 'round';
      g.fillStyle = lin(g, -rx, -ry, 0, 0, ['#c8ccd4', '#9aa0aa']); // lapels
      g.beginPath(); g.moveTo(-rx * 0.82, -ry * 1.05); g.lineTo(-rx * 0.62, -ry * 1.05); g.lineTo(-rx * 0.3, -ry * 0.18); g.lineTo(-rx * 0.46, -ry * 0.08); g.lineTo(-rx * 0.66, -ry * 0.5); g.lineTo(-rx * 0.56, -ry * 0.6); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(rx * 0.02, -ry * 1.05); g.lineTo(rx * 0.25, -ry * 1.05); g.lineTo(rx * 0.06, -ry * 0.55); g.lineTo(rx * 0.14, -ry * 0.48); g.lineTo(-rx * 0.12, -ry * 0.08); g.lineTo(-rx * 0.3, -ry * 0.18); g.closePath(); g.fill(); g.stroke();
      // storm flap + epaulette
      g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.moveTo(rx * 0.3, -ry * 0.95); g.lineTo(rx * 0.95, -ry * 0.6); g.lineTo(rx * 0.95, -ry * 0.25); g.lineTo(rx * 0.3, -ry * 0.55); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = COAT[2]; g.beginPath(); g.moveTo(rx * 0.45, -ry * 0.98); g.lineTo(rx * 0.95, -ry * 0.78); g.lineTo(rx * 0.92, -ry * 0.66); g.lineTo(rx * 0.42, -ry * 0.86); g.closePath(); g.fill(); g.stroke();
      // double row of buttons
      for (const x of [-0.56, -0.04]) for (const y of [-0.02, 0.2]) { g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(rx * x, ry * y, r * 0.045, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(rx * x - r * 0.012, ry * y - r * 0.012, r * 0.015, 0, 7); g.fill(); }
      // belt and buckle
      g.fillStyle = lin(g, 0, ry * 0.32, 0, ry * 0.5, [COAT[1], COAT[2]]); g.fillRect(-rx * 1.2, ry * 0.32, rx * 2.4, ry * 0.17); g.strokeRect(-rx * 1.2, ry * 0.32, rx * 2.4, ry * 0.17);
      g.strokeStyle = '#2a2018'; g.lineWidth = Math.max(1, r * 0.035); g.strokeRect(-rx * 0.42, ry * 0.3, rx * 0.2, ry * 0.21); g.beginPath(); g.moveTo(-rx * 0.32, ry * 0.3); g.lineTo(-rx * 0.32, ry * 0.51); g.stroke();
      // pocket flap
      g.strokeStyle = ink; g.lineWidth = lw; g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.moveTo(rx * 0.2, ry * 0.62); g.lineTo(rx * 0.62, ry * 0.58); g.lineTo(rx * 0.6, ry * 0.72); g.lineTo(rx * 0.22, ry * 0.76); g.closePath(); g.fill(); g.stroke();
    },
    34(g, r, rx, ry, t) { // black band tee with a print, studded belt and ripped blue jeans
      g.fillStyle = lin(g, -rx, -ry, rx, ry, ['#3a3a42', '#1c1c22', '#0c0c10']); g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
      // ribbed crew neck
      g.strokeStyle = '#2e2e36'; g.lineWidth = r * 0.07; g.beginPath(); g.ellipse(-rx * 0.28, -ry * 1.02, rx * 0.36, ry * 0.2, 0, 0.1, Math.PI - 0.1); g.stroke();
      // the print: a cracked white star with a red lightning bolt through it
      g.save(); g.translate(-rx * 0.26, -ry * 0.38); const s = r * 0.2;
      g.fillStyle = '#f4f2ee'; g.beginPath(); for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * Math.PI / 5, d = q % 2 ? s * 0.45 : s; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill();
      g.fillStyle = '#e8202e'; g.beginPath(); g.moveTo(s * 0.15, -s * 1.05); g.lineTo(-s * 0.35, s * 0.1); g.lineTo(-s * 0.02, s * 0.08); g.lineTo(-s * 0.2, s * 1.05); g.lineTo(s * 0.38, -s * 0.15); g.lineTo(s * 0.05, -s * 0.12); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(28,28,34,0.8)'; g.lineWidth = Math.max(0.5, r * 0.012); g.beginPath(); g.moveTo(-s * 0.7, -s * 0.2); g.lineTo(-s * 0.4, -s * 0.05); g.lineTo(-s * 0.5, s * 0.3); g.stroke(); g.restore();
      // jeans
      g.fillStyle = lin(g, 0, ry * 0.4, 0, ry * 1.1, ['#7aa8e0', '#3a6ab0', '#1e3a6a']); g.fillRect(-rx * 1.2, ry * 0.4, rx * 2.4, ry);
      g.strokeStyle = 'rgba(230,200,120,0.7)'; g.lineWidth = Math.max(0.5, r * 0.012); g.setLineDash([r * 0.03, r * 0.025]); g.beginPath(); g.moveTo(-rx * 0.28, ry * 0.5); g.lineTo(-rx * 0.28, ry * 1.1); g.moveTo(rx * 0.3, ry * 0.52); g.quadraticCurveTo(rx * 0.5, ry * 0.72, rx * 0.75, ry * 0.6); g.stroke(); g.setLineDash([]);
      for (const [x, y, w] of [[-0.62, 0.74, 0.26], [0.1, 0.86, 0.22]]) { // rips: frayed white threads over a slit of skin
        g.fillStyle = '#e8b48a'; g.beginPath(); g.ellipse(rx * x, ry * y, rx * w * 0.5, ry * 0.045, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(245,245,250,0.95)'; g.lineWidth = Math.max(0.5, r * 0.014); for (let q = 0; q < 4; q++) { const xx = rx * (x - w * 0.4 + q * w * 0.27); g.beginPath(); g.moveTo(xx, ry * (y - 0.06)); g.lineTo(xx + r * 0.01, ry * (y + 0.06)); g.stroke(); } }
      // studded belt
      g.fillStyle = '#121216'; g.fillRect(-rx * 1.2, ry * 0.3, rx * 2.4, ry * 0.14);
      for (let x = -rx * 1.05; x < rx * 1.1; x += rx * 0.17) { g.fillStyle = lin(g, x - r * 0.03, ry * 0.31, x + r * 0.03, ry * 0.43, ['#ffffff', '#9aa0aa']); g.beginPath(); g.moveTo(x, ry * 0.31); g.lineTo(x + r * 0.035, ry * 0.37); g.lineTo(x, ry * 0.43); g.lineTo(x - r * 0.035, ry * 0.37); g.closePath(); g.fill(); }
      // a wallet chain swinging off the belt
      g.strokeStyle = '#c8ccd4'; g.lineWidth = Math.max(0.6, r * 0.02); g.setLineDash([r * 0.03, r * 0.015]); g.beginPath(); g.moveTo(rx * 0.25, ry * 0.44); g.quadraticCurveTo(rx * 0.5, ry * (0.8 + Math.sin(t * 4) * 0.05), rx * 0.82, ry * 0.5); g.stroke(); g.setLineDash([]);
    },
  };
  const out0 = Char.outfit.bind(Char);
  Char.outfit = function (g, r, el) {
    if (el !== 33 && el !== 34) return out0(g, r, el);
    const O = Char.OUTFIT[el];
    if (!O.custom) return out0(g, r, el); // an alternate attire: a standard outfit style
    const rx = r * 0.68, ry = r * 0.6, t = Char.T ? Char.T() : 0, ink = el === 33 ? '#3a3e46' : '#0a0a0e', lw = Math.max(0.8, r * 0.035);
    if (el === 33 && r > 5) { // behind the torso: the long coat skirt (with a split) and the turned-up collar either side of the chin
      const sw = Math.sin(t * 2.2) * rx * 0.04;
      g.beginPath(); g.moveTo(-rx * 0.95, ry * 0.2); g.quadraticCurveTo(-rx * 1.12, ry * 0.9, -rx * 1.18 + sw, ry * 1.5); g.quadraticCurveTo(0, ry * 1.62, rx * 1.1 + sw, ry * 1.46); g.quadraticCurveTo(rx * 1.06, ry * 0.9, rx * 0.95, ry * 0.2); g.closePath();
      fillInk(g, lin(g, 0, ry * 0.2, 0, ry * 1.6, [COAT[1], COAT[2]]), ink, lw);
      g.fillStyle = '#2a2c34'; g.beginPath(); g.moveTo(-rx * 0.3, ry * 0.7); g.lineTo(-rx * 0.42 + sw, ry * 1.56); g.lineTo(-rx * 0.12 + sw, ry * 1.57); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(40,44,52,0.6)'; g.lineWidth = Math.max(0.6, r * 0.02); g.beginPath(); g.moveTo(rx * 0.5, ry * 0.7); g.lineTo(rx * 0.6 + sw, ry * 1.45); g.stroke();
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * rx * 0.55, -ry * 0.75); g.lineTo(s * rx * (s < 0 ? 1.5 : 1.45), -ry * 1.4); g.quadraticCurveTo(s * rx * 1.2, -ry * 1.05, s * rx * 1.0, -ry * 0.6); g.closePath();
        fillInk(g, lin(g, 0, -ry * 1.4, 0, -ry * 0.6, [COAT[0], COAT[2]]), ink, lw); }
    }
    g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.clip(); BODY[el].call(this, g, r, rx, ry, t);
    const sg = g.createRadialGradient(-rx * 0.4, -ry * 0.5, r * 0.05, 0, 0, rx * 1.1); sg.addColorStop(0, 'rgba(255,255,255,0.22)'); sg.addColorStop(0.6, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = sg; g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
    g.restore();
    g.strokeStyle = 'rgba(20,14,30,0.75)'; g.lineWidth = lw; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.stroke();
  };
  window.HEROES4_READY = true;
})();
