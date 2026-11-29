'use strict';
// Heroes 30-34: Nefer (pharaoh mummy), Sable (vampire), Rook (spec-ops), Orbit (astronaut), Aurelion (sky god).
// The helper NPCs that used slots 30-34 move to 40-44 (they are only ever reached through Char.NPC).
// Head frame: circle of radius r at the origin, face to the LEFT, eye at (-0.42r,-0.11r), mouth at (-0.8r,0.3r).
// Torso frame (outfit): ellipse rx = 0.68r, ry = 0.6r at the origin.
(() => {
  // ---------------------------------------------------------------- move the NPCs out of the way
  const MOVE = [30, 31, 32, 33, 34];
  MOVE.forEach(k => { CLAN[k + 10] = CLAN[k]; PERSONA[k + 10] = PERSONA[k]; Char.OUTFIT[k + 10] = Char.OUTFIT[k]; Char.IRIS[k + 10] = Char.IRIS[k]; if (FACEACC[k] !== undefined) { FACEACC[k + 10] = FACEACC[k]; delete FACEACC[k]; } });
  Char.NPC = { ref: 40, host: 41, chef: 42, guard: 43, sensei: 44 };

  // ---------------------------------------------------------------- the new heroes' data
  window.HEROES3 = [
    { id: 30, key: 'mummy', mascot: 'Nefer', name: 'Mummy', color: '#e8b830', dark: '#1f4aa8', glyph: '🏺' },
    { id: 31, key: 'vampire', mascot: 'Sable', name: 'Vampire', color: '#d0243e', dark: '#1a0a14', glyph: '🦇' },
    { id: 32, key: 'specops', mascot: 'Rook', name: 'Spec Ops', color: '#7a8a3a', dark: '#2a3018', glyph: '🎖️' },
    { id: 33, key: 'astro', mascot: 'Orbit', name: 'Astronaut', color: '#dfe8f6', dark: '#2a4a8a', glyph: '🚀' },
    { id: 34, key: 'sky', mascot: 'Aurelion', name: 'Sky God', color: '#ffd34d', dark: '#8a6a1a', glyph: '⚡' },
  ];
  CLAN[30] = { wrap: '#efe6cc', wrap2: '#c8b890', hem: '#c8b890', pattern: 'none', orn: null, glove: '#efe6cc', cuff: '#e8b830', shoe: '#e8b830', sole: '#8a6a1a', lace: '#1f4aa8' };
  CLAN[31] = { wrap: '#14101a', wrap2: '#d0243e', hem: '#d0243e', pattern: 'none', orn: null, glove: '#f4f0f8', cuff: '#d0243e', shoe: '#14101a', sole: '#3a2a3a', lace: '#d0243e', boot: true };
  CLAN[32] = { wrap: '#4a5a2a', wrap2: '#2a3018', hem: '#2a3018', pattern: 'none', orn: null, glove: '#1e1e1e', cuff: '#4a5a2a', shoe: '#8a6a40', sole: '#2a2018', lace: '#2a2018', boot: true };
  CLAN[33] = { wrap: '#ffffff', wrap2: '#c8d4e8', hem: '#c8d4e8', pattern: 'none', orn: null, glove: '#f4f6fa', cuff: '#3a6aff', shoe: '#f4f6fa', sole: '#8a94a8', lace: '#e8323e', boot: true };
  CLAN[34] = { wrap: '#ffffff', wrap2: '#ffd34d', hem: '#ffd34d', pattern: 'none', orn: null, glove: '#ffe9c0', cuff: '#ffd34d', shoe: '#a8703a', sole: '#5a3a1a', lace: '#ffd34d' };
  PERSONA[30] = 3; PERSONA[31] = 2; PERSONA[32] = 3; PERSONA[33] = 0; PERSONA[34] = 1;
  Object.assign(Char.IRIS, { 30: '#ffb020', 31: '#e0102e', 32: '#4a6a3a', 33: '#3a7aff', 34: '#ffcf2a' });
  [30, 31, 32, 33, 34].forEach(k => { Char.OUTFIT[k] = { style: 0, top: '#ffffff', trim: '#ffffff', bottoms: '#ffffff', custom: true }; });

  // ---------------------------------------------------------------- little drawing helpers
  const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, k) => gr.addColorStop(k / (stops.length - 1), c)); return gr; };
  const LW = r => Math.max(1, r * 0.04);
  const fillInk = (g, fill, ink, lw) => { g.fillStyle = fill; g.fill(); if (ink) { g.strokeStyle = ink; g.lineWidth = lw; g.stroke(); } };
  const headClip = (g, r, k = 1.01) => { g.beginPath(); g.arc(0, 0, r * k, 0, 7); g.clip(); };
  const nose = (g, r, c0, c1, c2, ink) => { const nx = -r * 0.97, ny = -r * 0.02, nr = r * 0.17, ng = g.createRadialGradient(nx - nr * 0.35, ny - nr * 0.45, nr * 0.05, nx, ny, nr * 1.05); ng.addColorStop(0, c0); ng.addColorStop(0.55, c1); ng.addColorStop(1, c2);
    g.fillStyle = ng; g.beginPath(); g.arc(nx, ny, nr, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = Math.max(0.6, r * 0.03); g.beginPath(); g.arc(nx, ny, nr, 1.66, 4.62); g.stroke(); };

  // ---------------------------------------------------------------- BEFORE the face (skin layer): bandages, pale skin
  const wrap0 = Char.wrap.bind(Char);
  Char.wrap = function (g, r, C, el, t, seed) {
    if (el === 30 && r > 4) { // mummy wrappings, layered at slight angles; the eye and mouth are drawn on top by the face pass
      g.save(); headClip(g, r);
      g.fillStyle = '#e4d8b8'; g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      const bands = [[-0.62, 0.16], [-0.3, -0.12], [0.02, 0.1], [0.34, -0.08], [0.64, 0.14], [0.92, -0.06]];
      bands.forEach(([y, a], k) => { g.save(); g.translate(0, r * y); g.rotate(a); const h = r * 0.3;
        g.fillStyle = lin(g, 0, -h / 2, 0, h / 2, k % 2 ? ['#fbf4e0', '#efe4c6', '#d8c8a0'] : ['#f6eed6', '#e8dcbc', '#cfbe94']); g.fillRect(-r * 1.3, -h / 2, r * 2.6, h);
        g.strokeStyle = 'rgba(120,96,60,0.45)'; g.lineWidth = Math.max(0.6, r * 0.02); g.beginPath(); g.moveTo(-r * 1.3, h / 2); g.lineTo(r * 1.3, h / 2); g.stroke();
        g.strokeStyle = 'rgba(150,120,80,0.25)'; for (let q = 0; q < 4; q++) { g.beginPath(); g.moveTo(-r * (1 - q * 0.55), -h * 0.2); g.lineTo(-r * (0.8 - q * 0.55), h * 0.3); g.stroke(); }
        g.restore(); });
      g.restore();
      nose(g, r, '#fbf4e0', '#e8dcbc', '#c8b48a', 'rgba(120,96,60,0.7)'); g.strokeStyle = 'rgba(120,96,60,0.45)'; g.lineWidth = Math.max(0.6, r * 0.02); g.beginPath(); g.moveTo(-r * 1.1, -r * 0.08); g.lineTo(-r * 0.86, r * 0.04); g.stroke();
      // soft dark socket so the glowing eye sits in shadow
      g.save(); headClip(g, r); const sg = g.createRadialGradient(-r * 0.42, -r * 0.11, r * 0.05, -r * 0.42, -r * 0.11, r * 0.36); sg.addColorStop(0, 'rgba(40,24,10,0.55)'); sg.addColorStop(1, 'rgba(40,24,10,0)'); g.fillStyle = sg; g.beginPath(); g.arc(-r * 0.42, -r * 0.11, r * 0.36, 0, 7); g.fill(); g.restore();
      return;
    }
    if (el === 31 && r > 4) { // vampire: moon-pale skin with a cool lilac shade
      g.save(); headClip(g, r); const pg = g.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r * 1.05); pg.addColorStop(0, 'rgba(250,246,255,0.92)'); pg.addColorStop(0.6, 'rgba(226,218,240,0.9)'); pg.addColorStop(1, 'rgba(176,160,206,0.92)'); g.fillStyle = pg; g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      g.fillStyle = 'rgba(120,80,160,0.18)'; g.beginPath(); g.ellipse(-r * 0.42, r * 0.05, r * 0.2, r * 0.07, 0, 0, 7); g.fill(); g.restore(); // under-eye shadow
      nose(g, r, '#fbf8ff', '#e2daf0', '#b0a0ce', '#6a5a8a'); return;
    }
    if (el === 34 && r > 4) { g.save(); headClip(g, r); g.fillStyle = 'rgba(255,220,140,0.18)'; g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4); g.restore(); } // a warm golden glow on the skin
    return wrap0(g, r, C, el, t, seed);
  };

  // ---------------------------------------------------------------- AFTER the face: headwear, hair, details
  const HEAD = {
    30(g, r, t) { // Nefer: striped royal headdress with a golden cobra, glowing amber eye
      const ink = '#3a2408', lw = LW(r);
      // lappet falling behind the head
      const lap = () => { g.beginPath(); g.moveTo(r * 0.1, -r * 0.6); g.bezierCurveTo(r * 0.9, -r * 0.7, r * 1.15, -r * 0.1, r * 1.12, r * 0.9); g.lineTo(r * 0.6, r * 0.95); g.quadraticCurveTo(r * 0.55, r * 0.3, r * 0.25, r * 0.1); g.closePath(); }; lap();
      g.save(); g.clip(); for (let k = -6; k < 12; k++) { g.fillStyle = k % 2 ? '#1f4aa8' : '#f0c040'; g.beginPath(); g.moveTo(r * (-0.2 + k * 0.16), -r); g.lineTo(r * (0.0 + k * 0.16), -r); g.lineTo(r * (0.0 + k * 0.16) - r * 0.6, r * 1.2); g.lineTo(r * (-0.2 + k * 0.16) - r * 0.6, r * 1.2); g.closePath(); g.fill(); } g.restore();
      lap(); g.strokeStyle = ink; g.lineWidth = lw; g.stroke();
      // the crown cloth
      const crown = () => { g.beginPath(); g.moveTo(-r * 0.98, -r * 0.42); g.bezierCurveTo(-r * 1.0, -r * 1.02, -r * 0.2, -r * 1.22, r * 0.35, -r * 1.12); g.bezierCurveTo(r * 0.9, -r * 0.98, r * 1.08, -r * 0.55, r * 1.04, -r * 0.18); g.quadraticCurveTo(r * 0.4, -r * 0.42, -r * 0.98, -r * 0.42); g.closePath(); }; crown();
      g.save(); g.clip(); for (let k = -4; k < 14; k++) { g.fillStyle = k % 2 ? '#1f4aa8' : '#f0c040'; g.beginPath(); g.moveTo(r * (-1.1 + k * 0.17), -r * 1.3); g.lineTo(r * (-0.95 + k * 0.17), -r * 1.3); g.lineTo(r * (-0.7 + k * 0.17), -r * 0.3); g.lineTo(r * (-0.85 + k * 0.17), -r * 0.3); g.closePath(); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(-r * 0.25, -r * 0.95, r * 0.45, r * 0.1, -0.15, 0, 7); g.fill(); g.restore();
      crown(); g.strokeStyle = ink; g.lineWidth = lw; g.stroke();
      // golden brow band
      g.beginPath(); g.moveTo(-r * 0.99, -r * 0.42); g.quadraticCurveTo(r * 0.0, -r * 0.6, r * 1.03, -r * 0.2); g.lineTo(r * 1.0, -r * 0.08); g.quadraticCurveTo(r * 0.0, -r * 0.48, -r * 0.97, -r * 0.3); g.closePath(); fillInk(g, lin(g, 0, -r * 0.6, 0, -r * 0.1, ['#fff0a0', '#e8b830', '#a87a10']), ink, lw * 0.8);
      // the rising cobra at the brow
      g.save(); g.translate(-r * 0.86, -r * 0.5); g.beginPath(); g.moveTo(-r * 0.04, r * 0.02); g.quadraticCurveTo(-r * 0.12, -r * 0.18, -r * 0.02, -r * 0.3); g.quadraticCurveTo(r * 0.1, -r * 0.36, r * 0.1, -r * 0.24); g.quadraticCurveTo(r * 0.12, -r * 0.1, r * 0.06, r * 0.04); g.closePath(); fillInk(g, lin(g, 0, -r * 0.36, 0, r * 0.04, ['#fff4b0', '#f0c040', '#b08010']), ink, lw * 0.8);
      g.fillStyle = '#e8323e'; g.beginPath(); g.arc(r * 0.02, -r * 0.24, r * 0.025, 0, 7); g.fill(); g.restore();
      // amber eye glow
      const gl = 0.6 + 0.4 * Math.sin(t * 3); g.save(); g.globalCompositeOperation = 'lighter'; const eg = g.createRadialGradient(-r * 0.42, -r * 0.11, 0, -r * 0.42, -r * 0.11, r * 0.32); eg.addColorStop(0, `rgba(255,190,60,${0.45 * gl})`); eg.addColorStop(1, 'rgba(255,150,30,0)'); g.fillStyle = eg; g.beginPath(); g.arc(-r * 0.42, -r * 0.11, r * 0.32, 0, 7); g.fill(); g.restore();
    },
    31(g, r, t) { // Sable: slicked-back raven hair with a sharp widow's peak, tiny fang, red glint
      const ink = '#0a0610', lw = LW(r);
      g.beginPath(); g.moveTo(-r * 0.96, -r * 0.42); g.quadraticCurveTo(-r * 0.78, -r * 0.5, -r * 0.62, -r * 0.4); g.lineTo(-r * 0.5, -r * 0.62);
      g.quadraticCurveTo(-r * 0.25, -r * 0.5, r * 0.0, -r * 0.46); g.quadraticCurveTo(r * 0.12, -r * 0.2, r * 0.12, r * 0.06); g.quadraticCurveTo(r * 0.5, r * 0.05, r * 0.82, r * 0.42);
      g.quadraticCurveTo(r * 1.08, r * 0.0, r * 1.02, -r * 0.4); g.bezierCurveTo(r * 0.9, -r * 0.98, r * 0.0, -r * 1.16, -r * 0.62, -r * 0.92); g.quadraticCurveTo(-r * 0.92, -r * 0.75, -r * 0.96, -r * 0.42); g.closePath();
      fillInk(g, lin(g, 0, -r * 1.1, 0, r * 0.4, ['#3a3448', '#16121e', '#08060c']), ink, lw);
      g.save(); g.clip(); g.strokeStyle = 'rgba(160,150,200,0.45)'; g.lineWidth = Math.max(0.8, r * 0.035); for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-r * (0.6 - k * 0.12), -r * (0.68 + k * 0.07)); g.quadraticCurveTo(r * (0.1 + k * 0.08), -r * (1.05 - k * 0.05), r * (0.95 - k * 0.05), r * (0.2 - k * 0.12)); g.stroke(); } g.restore();
      // fang peeking from the mouth corner
      g.fillStyle = '#ffffff'; g.strokeStyle = '#6a5a7a'; g.lineWidth = Math.max(0.6, r * 0.02); g.beginPath(); g.moveTo(-r * 0.7, r * 0.33); g.lineTo(-r * 0.63, r * 0.33); g.lineTo(-r * 0.665, r * 0.44); g.closePath(); g.fill(); g.stroke();
      // a red glint in the eye
      const gl = 0.5 + 0.5 * Math.sin(t * 2.2); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,40,70,${0.25 + 0.2 * gl})`; g.beginPath(); g.arc(-r * 0.42, -r * 0.11, r * 0.2, 0, 7); g.fill(); g.restore();
    },
    32(g, r, t) { // Rook: olive tactical helmet with flipped-up night-vision tubes, headset boom mic, cheek camo
      const ink = '#1a1e10', lw = LW(r);
      // camo stripes on the cheek (below the eye)
      g.save(); headClip(g, r); g.fillStyle = 'rgba(40,52,24,0.75)'; for (const [y, a] of [[0.16, -0.25], [0.34, -0.2]]) { g.save(); g.translate(-r * 0.5, r * y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, r * 0.26, r * 0.045, 0, 0, 7); g.fill(); g.restore(); } g.restore();
      // helmet shell
      g.beginPath(); g.moveTo(-r * 1.04, -r * 0.4); g.bezierCurveTo(-r * 1.08, -r * 1.12, r * 0.0, -r * 1.36, r * 0.6, -r * 1.12); g.bezierCurveTo(r * 1.06, -r * 0.92, r * 1.16, -r * 0.4, r * 1.08, r * 0.0); g.lineTo(r * 0.7, r * 0.04); g.quadraticCurveTo(r * 0.5, -r * 0.3, r * 0.2, -r * 0.34); g.quadraticCurveTo(-r * 0.4, -r * 0.48, -r * 1.04, -r * 0.4); g.closePath();
      fillInk(g, lin(g, -r, -r * 1.3, r, -r * 0.2, ['#9aa85a', '#6a7a3a', '#3e4a22']), ink, lw);
      g.save(); g.clip(); g.fillStyle = 'rgba(40,50,20,0.35)'; for (const [x, y, s] of [[-0.4, -0.9, 0.18], [0.3, -1.0, 0.14], [0.7, -0.5, 0.16], [-0.1, -0.62, 0.1]]) { g.beginPath(); g.ellipse(r * x, r * y, r * s * 1.4, r * s, 0.4, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(-r * 0.3, -r * 1.02, r * 0.4, r * 0.09, -0.2, 0, 7); g.fill(); g.restore();
      // side rail + strap
      g.fillStyle = '#2a2e1a'; g.beginPath(); g.moveTo(r * 0.1, -r * 0.62); g.quadraticCurveTo(r * 0.6, -r * 0.74, r * 0.98, -r * 0.42); g.lineTo(r * 0.96, -r * 0.32); g.quadraticCurveTo(r * 0.6, -r * 0.62, r * 0.1, -r * 0.52); g.closePath(); g.fill();
      g.strokeStyle = '#2a2e1a'; g.lineWidth = Math.max(1, r * 0.06); g.beginPath(); g.moveTo(r * 0.55, -r * 0.05); g.quadraticCurveTo(r * 0.3, r * 0.5, -r * 0.3, r * 0.72); g.stroke();
      // NVG mount + two flipped-up tubes
      g.fillStyle = '#20241a'; g.strokeStyle = ink; g.lineWidth = lw * 0.8; g.beginPath(); g.rect(-r * 0.62, -r * 0.98, r * 0.24, r * 0.16); g.fill(); g.stroke();
      for (const dx of [0, 0.2]) { g.save(); g.translate(-r * (0.72 - dx), -r * 1.12); g.rotate(-0.5); g.fillStyle = lin(g, -r * 0.08, 0, r * 0.08, 0, ['#4a4e44', '#22261e']); g.beginPath(); g.rect(-r * 0.075, -r * 0.24, r * 0.15, r * 0.3); g.fill(); g.stroke();
        g.fillStyle = '#3affb0'; g.globalAlpha = 0.7 + 0.3 * Math.sin(t * 5 + dx * 9); g.beginPath(); g.ellipse(0, -r * 0.24, r * 0.06, r * 0.025, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.restore(); }
      // headset cup + boom mic to the mouth
      g.fillStyle = '#1e1e1e'; g.beginPath(); g.ellipse(r * 0.18, r * 0.02, r * 0.16, r * 0.2, 0, 0, 7); g.fill(); g.strokeStyle = '#555'; g.lineWidth = Math.max(0.6, r * 0.02); g.stroke();
      g.strokeStyle = '#1e1e1e'; g.lineWidth = Math.max(1, r * 0.04); g.beginPath(); g.moveTo(r * 0.08, r * 0.14); g.quadraticCurveTo(-r * 0.3, r * 0.5, -r * 0.62, r * 0.42); g.stroke(); g.fillStyle = '#2a2a2a'; g.beginPath(); g.ellipse(-r * 0.64, r * 0.42, r * 0.06, r * 0.045, 0, 0, 7); g.fill();
    },
    33(g, r, t) { // Orbit: comms cap under a big glass dome helmet with a gold-tinted reflection and a blinking antenna
      const ink = '#2a3448', lw = LW(r);
      // comms cap
      g.beginPath(); g.moveTo(-r * 0.95, -r * 0.45); g.bezierCurveTo(-r * 1.0, -r * 1.0, r * 0.4, -r * 1.2, r * 0.95, -r * 0.6); g.quadraticCurveTo(r * 1.05, -r * 0.2, r * 0.9, r * 0.2); g.lineTo(r * 0.45, r * 0.1); g.quadraticCurveTo(r * 0.2, -r * 0.4, -r * 0.95, -r * 0.45); g.closePath();
      fillInk(g, lin(g, 0, -r * 1.1, 0, r * 0.2, ['#ffffff', '#e8ecf4', '#b8c0d0']), ink, lw);
      g.fillStyle = '#1e2430'; g.beginPath(); g.ellipse(r * 0.22, r * 0.0, r * 0.17, r * 0.21, 0, 0, 7); g.fill();
      // glass dome
      const R = r * 1.34, cy = -r * 0.06;
      g.save(); g.beginPath(); g.arc(0, cy, R, 0, 7); g.fillStyle = 'rgba(170,215,255,0.14)'; g.fill();
      g.clip(); g.fillStyle = 'rgba(255,200,90,0.12)'; g.beginPath(); g.ellipse(r * 0.6, cy - r * 0.2, R * 0.55, R * 0.9, 0.3, 0, 7); g.fill(); g.restore();
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = Math.max(1.2, r * 0.07); g.beginPath(); g.arc(0, cy, R, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(120,140,170,0.9)'; g.lineWidth = Math.max(0.8, r * 0.03); g.beginPath(); g.arc(0, cy, R + r * 0.035, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = Math.max(1, r * 0.07); g.lineCap = 'round'; g.beginPath(); g.arc(0, cy, R * 0.84, Math.PI * 1.08, Math.PI * 1.36); g.stroke();
      g.lineWidth = Math.max(0.8, r * 0.04); g.beginPath(); g.arc(0, cy, R * 0.84, Math.PI * 1.42, Math.PI * 1.48); g.stroke();
      // antenna with a blinking light
      g.strokeStyle = '#8a94a8'; g.lineWidth = Math.max(1, r * 0.04); g.beginPath(); g.moveTo(r * 0.55, cy - R * 0.84); g.lineTo(r * 0.72, cy - R * 1.12); g.stroke();
      const on = Math.sin(t * 5) > 0; g.fillStyle = on ? '#ff3a4a' : '#7a2a30'; g.beginPath(); g.arc(r * 0.72, cy - R * 1.12, r * 0.07, 0, 7); g.fill(); if (on) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,60,80,0.35)'; g.beginPath(); g.arc(r * 0.72, cy - R * 1.12, r * 0.18, 0, 7); g.fill(); g.restore(); }
    },
    34(g, r, t) { // Aurelion: sun-gold curls, a golden laurel wreath, shining eyes and a crackle of lightning
      const ink = '#7a5210', lw = LW(r);
      // curls: a soft cap plus a crown of round curls
      g.beginPath(); g.moveTo(-r * 0.95, -r * 0.42); g.bezierCurveTo(-r * 1.0, -r * 1.05, r * 0.6, -r * 1.18, r * 1.0, -r * 0.4); g.quadraticCurveTo(r * 1.04, r * 0.15, r * 0.78, r * 0.38); g.lineTo(r * 0.3, r * 0.1); g.quadraticCurveTo(r * 0.0, -r * 0.4, -r * 0.95, -r * 0.42); g.closePath();
      fillInk(g, lin(g, 0, -r * 1.1, 0, r * 0.4, ['#fff6c8', '#ffd860', '#d8a020']), ink, lw);
      const curls = [[-0.9, -0.5], [-0.78, -0.78], [-0.52, -0.98], [-0.2, -1.1], [0.14, -1.1], [0.46, -0.98], [0.74, -0.76], [0.94, -0.46], [0.98, -0.12], [0.86, 0.2], [0.62, 0.34]];
      curls.forEach(([x, y], k) => { g.beginPath(); g.arc(r * x, r * y, r * 0.17, 0, 7); fillInk(g, lin(g, r * x, r * (y - 0.17), r * x, r * (y + 0.17), ['#fffbe0', '#ffdc6a', '#e0a828']), ink, lw * 0.8);
        g.strokeStyle = 'rgba(160,110,20,0.55)'; g.lineWidth = Math.max(0.6, r * 0.022); g.beginPath(); g.arc(r * x + r * 0.02, r * y + r * 0.02, r * 0.08, 0.5, 4.2); g.stroke(); });
      // laurel wreath: a gold band with leaf pairs running back from the brow
      g.strokeStyle = '#b8860b'; g.lineWidth = Math.max(1, r * 0.05); g.beginPath(); g.moveTo(-r * 0.92, -r * 0.5); g.quadraticCurveTo(r * 0.0, -r * 0.82, r * 0.98, -r * 0.3); g.stroke();
      for (let k = 0; k < 9; k++) { const f = k / 8, x = -r * 0.9 + f * r * 1.86, y = -r * 0.5 - Math.sin(f * Math.PI) * r * 0.24 + f * r * 0.2, a = -0.5 + f * 1.1;
        for (const sd of [-1, 1]) { g.save(); g.translate(x, y); g.rotate(a + sd * 0.9); g.beginPath(); g.ellipse(r * 0.1, 0, r * 0.12, r * 0.045, 0, 0, 7); fillInk(g, lin(g, 0, -r * 0.05, 0, r * 0.05, ['#fff2a0', '#e8b830', '#a87a10']), '#6a4a08', Math.max(0.5, r * 0.015)); g.restore(); } }
      // shining eyes
      const gl = 0.6 + 0.4 * Math.sin(t * 2.5); g.save(); g.globalCompositeOperation = 'lighter'; const eg = g.createRadialGradient(-r * 0.42, -r * 0.11, 0, -r * 0.42, -r * 0.11, r * 0.3); eg.addColorStop(0, `rgba(255,230,120,${0.5 * gl})`); eg.addColorStop(1, 'rgba(255,200,60,0)'); g.fillStyle = eg; g.beginPath(); g.arc(-r * 0.42, -r * 0.11, r * 0.3, 0, 7); g.fill(); g.restore();
      // a little bolt crackling above the head now and then
      const ph = (t * 0.7) % 1; if (ph < 0.35 && r > 8) { g.save(); g.globalAlpha = 1 - ph / 0.35; g.shadowColor = '#fff3a0'; g.shadowBlur = r * 0.4; g.strokeStyle = '#fff8c0'; g.lineWidth = Math.max(1, r * 0.06); g.lineJoin = 'miter';
        g.beginPath(); g.moveTo(r * 0.55, -r * 1.55); g.lineTo(r * 0.38, -r * 1.3); g.lineTo(r * 0.52, -r * 1.28); g.lineTo(r * 0.3, -r * 1.02); g.stroke(); g.restore(); }
    },
  };
  const face0 = Char.faceAcc.bind(Char);
  Char.faceAcc = function (g, r, el, mood, t, seed) {
    if (el < 30 || el > 34 || r < 4) return face0(g, r, el, mood, t, seed);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; HEAD[el](g, r, t || 0); g.restore();
  };

  // ---------------------------------------------------------------- outfits (drawn whole, behind the head)
  const BODY = {
    30(g, r, rx, ry, t) { // mummy wraps + a golden beaded collar
      g.fillStyle = lin(g, -rx, -ry, rx, ry, ['#fbf3dc', '#e6d8b4', '#c8b48a']); g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
      g.strokeStyle = 'rgba(120,96,60,0.45)'; g.lineWidth = Math.max(0.6, r * 0.025); for (let k = 0; k < 7; k++) { const y = -ry + k * ry * 0.34; g.beginPath(); g.moveTo(-rx * 1.2, y + (k % 2 ? 4 : -4) * r * 0.01); g.lineTo(rx * 1.2, y + ry * 0.18 * (k % 2 ? 1 : -1)); g.stroke(); }
      const rows = ['#1f4aa8', '#f0c040', '#2ab8b0', '#f0c040', '#d8402a'];
      rows.forEach((c, k) => { g.strokeStyle = c; g.lineWidth = r * 0.075; g.beginPath(); g.ellipse(0, -ry * 1.05, rx * (0.55 + k * 0.1), ry * (0.42 + k * 0.1), 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke(); });
      g.fillStyle = '#f0c040'; for (let k = 0; k < 9; k++) { const a = Math.PI * (0.1 + k * 0.1); g.beginPath(); g.arc(Math.cos(a) * rx * 1.02, -ry * 1.05 + Math.sin(a) * ry * 0.92, r * 0.04, 0, 7); g.fill(); }
      g.fillStyle = '#1f4aa8'; g.fillRect(-rx * 1.2, ry * 0.55, rx * 2.4, ry); g.fillStyle = '#f0c040'; g.fillRect(-rx * 1.2, ry * 0.5, rx * 2.4, ry * 0.1); // royal kilt band
    },
    31(g, r, rx, ry, t) { // black tailcoat, crimson waistcoat, white cravat with a ruby pin
      g.fillStyle = lin(g, -rx, -ry, rx, ry, ['#3a2a44', '#16101e', '#08060c']); g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
      g.fillStyle = lin(g, 0, -ry, 0, ry, ['#ff4a5e', '#c01a32', '#7a0a1e']); g.beginPath(); g.moveTo(-rx * 0.55, -ry); g.lineTo(-rx * 0.05, -ry); g.lineTo(rx * 0.05, ry * 0.7); g.lineTo(-rx * 0.6, ry * 0.7); g.closePath(); g.fill();
      g.fillStyle = '#ffd34d'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(-rx * 0.3, -ry * 0.25 + k * ry * 0.28, r * 0.035, 0, 7); g.fill(); }
      g.fillStyle = '#f8f4ff'; g.beginPath(); g.moveTo(-rx * 0.5, -ry * 1.0); g.quadraticCurveTo(-rx * 0.3, -ry * 0.55, -rx * 0.42, -ry * 0.2); g.lineTo(-rx * 0.22, -ry * 0.5); g.lineTo(-rx * 0.1, -ry * 1.0); g.closePath(); g.fill();
      g.fillStyle = '#e0102e'; g.beginPath(); g.arc(-rx * 0.3, -ry * 0.62, r * 0.06, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(-rx * 0.32, -ry * 0.65, r * 0.02, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = r * 0.04; g.beginPath(); g.moveTo(-rx * 0.62, -ry * 0.9); g.lineTo(-rx * 0.66, ry * 0.8); g.stroke();
    },
    32(g, r, rx, ry, t) { // plate-carrier vest with pouches over a dark shirt
      g.fillStyle = '#2a2e24'; g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
      g.fillStyle = lin(g, -rx, -ry, rx, ry, ['#8a9a4a', '#5e6c30', '#3a4420']); g.beginPath(); g.moveTo(-rx * 0.95, -ry * 0.55); g.quadraticCurveTo(0, -ry * 0.8, rx * 0.95, -ry * 0.55); g.lineTo(rx * 1.0, ry * 0.65); g.lineTo(-rx * 1.0, ry * 0.65); g.closePath(); g.fill();
      g.strokeStyle = '#2a3018'; g.lineWidth = Math.max(0.8, r * 0.03); g.stroke();
      g.strokeStyle = 'rgba(30,36,16,0.5)'; g.lineWidth = Math.max(0.6, r * 0.02); for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-rx, -ry * 0.2 + k * ry * 0.18); g.lineTo(rx, -ry * 0.2 + k * ry * 0.18); g.stroke(); } // webbing
      for (const [x, w] of [[-0.75, 0.32], [-0.38, 0.32], [0.02, 0.32]]) { g.fillStyle = lin(g, 0, ry * 0.05, 0, ry * 0.6, ['#7a8a3e', '#4a5626']); g.beginPath(); g.rect(rx * x, ry * 0.08, rx * w, ry * 0.5); g.fill(); g.strokeStyle = '#2a3018'; g.stroke(); g.fillStyle = '#3a4420'; g.fillRect(rx * x, ry * 0.08, rx * w, ry * 0.12); }
      g.fillStyle = '#c8a050'; g.beginPath(); g.moveTo(-rx * 0.62, -ry * 0.42); g.lineTo(-rx * 0.46, -ry * 0.3); g.lineTo(-rx * 0.3, -ry * 0.42); g.lineTo(-rx * 0.3, -ry * 0.3); g.lineTo(-rx * 0.46, -ry * 0.18); g.lineTo(-rx * 0.62, -ry * 0.3); g.closePath(); g.fill(); // chevron patch
      g.fillStyle = '#2a2e24'; g.fillRect(-rx * 1.2, ry * 0.65, rx * 2.4, ry);
    },
    33(g, r, rx, ry, t) { // white suit with a chest control unit and a mission patch
      g.fillStyle = lin(g, -rx, -ry, rx, ry, ['#ffffff', '#e8ecf4', '#b8c2d4']); g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
      g.strokeStyle = 'rgba(120,130,150,0.4)'; g.lineWidth = Math.max(0.6, r * 0.025); for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(0, ry * (0.2 + k * 0.25), rx * 1.1, ry * 0.15, 0, 0, Math.PI); g.stroke(); }
      g.fillStyle = lin(g, 0, -ry * 0.5, 0, ry * 0.15, ['#e0e4ec', '#9aa4b8']); g.beginPath(); g.rect(-rx * 0.62, -ry * 0.48, rx * 0.62, ry * 0.5); g.fill(); g.strokeStyle = '#5a6478'; g.lineWidth = Math.max(0.7, r * 0.025); g.stroke();
      const lights = ['#ff3a4a', '#3aff8a', '#3a8aff', '#ffd34d']; lights.forEach((c, k) => { const on = Math.sin(t * 3 + k * 1.7) > -0.2; g.fillStyle = on ? c : '#4a4e5a'; g.beginPath(); g.arc(-rx * (0.5 - k * 0.13), -ry * 0.3, r * 0.04, 0, 7); g.fill(); });
      g.fillStyle = '#2a3448'; g.fillRect(-rx * 0.52, -ry * 0.16, rx * 0.42, ry * 0.08);
      g.fillStyle = '#1a2a6a'; g.beginPath(); g.arc(rx * 0.35, -ry * 0.25, r * 0.15, 0, 7); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(0.6, r * 0.02); g.stroke();
      g.fillStyle = '#ff8a3a'; g.beginPath(); g.arc(rx * 0.35, -ry * 0.25, r * 0.06, 0, 7); g.fill(); g.strokeStyle = '#ffd34d'; g.beginPath(); g.ellipse(rx * 0.35, -ry * 0.25, r * 0.11, r * 0.035, -0.4, 0, 7); g.stroke();
      // metal neck ring the dome locks onto
      g.fillStyle = lin(g, 0, -ry * 1.2, 0, -ry * 0.8, ['#e8ecf4', '#8a94a8']); g.beginPath(); g.ellipse(0, -ry * 1.0, rx * 0.8, ry * 0.28, 0, 0, 7); g.fill(); g.strokeStyle = '#5a6478'; g.stroke();
    },
    34(g, r, rx, ry, t) { // draped white chiton with a gold Greek-key trim across the chest and a gold belt
      g.fillStyle = lin(g, -rx, -ry, rx, ry, ['#ffffff', '#f2eee4', '#cfc6b0']); g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
      g.strokeStyle = 'rgba(150,140,110,0.35)'; g.lineWidth = Math.max(0.6, r * 0.022); for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-rx * (0.9 - k * 0.3), -ry); g.quadraticCurveTo(-rx * (0.6 - k * 0.3), 0, -rx * (0.8 - k * 0.32), ry); g.stroke(); } // folds
      g.save(); g.translate(0, 0); g.rotate(0.55); g.fillStyle = lin(g, 0, -r * 0.1, 0, r * 0.1, ['#fff0a0', '#e8b830', '#a87a10']); g.fillRect(-rx * 1.5, -r * 0.1, rx * 3, r * 0.2);
      g.strokeStyle = '#7a5210'; g.lineWidth = Math.max(0.6, r * 0.022); g.beginPath(); const s = r * 0.1; for (let x = -rx * 1.5; x < rx * 1.5; x += s * 1.6) { g.moveTo(x, s * 0.6); g.lineTo(x, -s * 0.5); g.lineTo(x + s, -s * 0.5); g.lineTo(x + s, s * 0.2); g.lineTo(x + s * 0.4, s * 0.2); } g.stroke(); g.restore();
      g.fillStyle = lin(g, 0, ry * 0.3, 0, ry * 0.45, ['#fff0a0', '#c8961a']); g.fillRect(-rx * 1.2, ry * 0.3, rx * 2.4, ry * 0.13);
      g.fillStyle = '#7a4ad8'; g.beginPath(); g.moveTo(rx * 0.55, -ry * 0.95); g.quadraticCurveTo(rx * 1.1, 0, rx * 0.8, ry * 1.1); g.lineTo(rx * 0.55, ry * 1.1); g.quadraticCurveTo(rx * 0.75, 0, rx * 0.35, -ry * 0.95); g.closePath(); g.fill(); // royal purple drape at the back
    },
  };
  const out0 = Char.outfit.bind(Char);
  Char.outfit = function (g, r, el) {
    if (el < 30 || el > 34) return out0(g, r, el);
    const rx = r * 0.68, ry = r * 0.6, t = Char.T ? Char.T() : 0;
    // behind the body: the vampire's cape and tall collar, the sky god's flowing back drape
    if (el === 31 && r > 5) { this.cape(g, r, 0, 0, t, 3, ['#1a1220', '#7a0a1e', '#0a0610']);
      g.fillStyle = lin(g, 0, -ry * 2.2, 0, -ry * 0.6, ['#d0243e', '#5a0816']); g.strokeStyle = '#0a0610'; g.lineWidth = LW(r);
      g.beginPath(); g.moveTo(-rx * 0.1, -ry * 0.8); g.lineTo(rx * 0.55, -ry * 2.9); g.quadraticCurveTo(rx * 1.2, -ry * 2.2, rx * 1.85, -ry * 2.75); g.quadraticCurveTo(rx * 1.55, -ry * 1.3, rx * 0.8, -ry * 0.55); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,120,140,0.5)'; g.lineWidth = Math.max(0.6, r * 0.02); g.beginPath(); g.moveTo(rx * 0.2, -ry * 1.0); g.lineTo(rx * 0.6, -ry * 2.6); g.moveTo(rx * 0.7, -ry * 0.9); g.lineTo(rx * 1.5, -ry * 2.4); g.stroke(); }
    if (el === 34 && r > 5) this.cape(g, r, 0, 0, t, 5, ['#9a6aff', '#4a1a9a', '#2a0a5a']);
    g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.clip(); BODY[el].call(this, g, r, rx, ry, t);
    // soft volume
    const sg = g.createRadialGradient(-rx * 0.4, -ry * 0.5, r * 0.05, 0, 0, rx * 1.1); sg.addColorStop(0, 'rgba(255,255,255,0.22)'); sg.addColorStop(0.6, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = sg; g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
    g.restore();
    g.strokeStyle = 'rgba(20,14,30,0.75)'; g.lineWidth = Math.max(0.8, r * 0.035); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.stroke();
  };
  // no generic face accessory / headwrap ornaments for the new heroes
  [30, 31, 32, 33, 34].forEach(k => { delete FACEACC[k]; });
  window.HEROES3_READY = true;
})();
