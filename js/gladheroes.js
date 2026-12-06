'use strict';
// Gladiators built on the hero body (round head, small torso, floating gloves & boots).
// Head frame: circle r at origin, face LEFT, eye (-0.42r,-0.11r). Torso frame: ellipse rx .68r, ry .6r.
(() => {
  const lin = (g, x0, y0, x1, y1, st) => { const gr = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, k) => gr.addColorStop(k / (st.length - 1), c)); return gr; };
  const LW = r => Math.max(1, r * 0.04);
  const ink = (g, fill, col, lw) => { g.fillStyle = fill; g.fill(); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); };
  const G = [
    { id: 50, name: 'Maximus', main: '#d8343a', metal: ['#fff0b0', '#e0a830', '#8a5a10'], skirt: '#d8343a', pad: '#e8443a', iris: '#5a3a1a' },
    { id: 51, name: 'Bolt', main: '#2f86ff', metal: ['#f4f8ff', '#a8b4c8', '#5a6478'], skirt: '#2f6ad8', pad: '#3a8aff', iris: '#2f6ad8' },
    { id: 52, name: 'Valkyra', main: '#a24ad8', metal: ['#fff4c0', '#f0c040', '#a07010'], skirt: '#8a3ac8', pad: '#c05ae8', iris: '#3aa868', girl: true },
    { id: 53, name: 'Ironclad', main: '#5a6a7a', metal: ['#ffffff', '#b8c4d0', '#6a7888'], skirt: '#3a4a5a', pad: '#8a9aaa', iris: '#4a6a8a' },
    { id: 54, name: 'Viper', main: '#3aa84a', metal: ['#e8ffd8', '#8ac870', '#3a6a2a'], skirt: '#2a8a3a', pad: '#4ac85a', iris: '#2a8a3a' },
    { id: 55, name: 'Blaze', main: '#ff7a1a', metal: ['#fff0b0', '#f0a030', '#8a4a10'], skirt: '#e85a1a', pad: '#ff8a2a', iris: '#c8501a' },
  ];
  const BY = {}; G.forEach(s => { BY[s.id] = s;
    CLAN[s.id] = { wrap: s.main, wrap2: s.metal[1], hem: s.main, pattern: 'none', orn: null, glove: '#8a5a32', cuff: s.main, shoe: '#7a4a24', sole: '#3a2210', lace: s.metal[1], boot: true };
    Char.OUTFIT[s.id] = { style: 0, top: '#ffc07a', trim: s.main, bottoms: s.skirt, custom: true };
    Char.IRIS[s.id] = s.iris; PERSONA[s.id] = 2; delete FACEACC[s.id];
    if (typeof EL_BASE !== 'undefined') EL_BASE[s.id] = 2; });

  // ---------------------------------------------------------------- heads (no beards, all cute)
  const crestBrush = (g, r, col, x0, x1, top) => { // a tidy rounded brush crest
    g.fillStyle = lin(g, 0, -r * top, 0, -r * 0.9, [Char.shade(col, 0.35), col, Char.shade(col, -0.35)]);
    g.beginPath(); g.moveTo(r * x0, -r * 0.92); g.bezierCurveTo(r * (x0 - 0.1), -r * top, r * (x1 + 0.1), -r * top, r * x1, -r * 0.6); g.closePath(); g.fill();
    g.strokeStyle = Char.shade(col, -0.5); g.lineWidth = LW(r); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = Math.max(0.6, r * 0.025); for (let k = 1; k < 8; k++) { const f = k / 8, x = r * (x0 + (x1 - x0) * f); g.beginPath(); g.moveTo(x, -r * (0.95 - f * 0.25)); g.lineTo(x + r * 0.05, -r * (top - 0.1 - Math.abs(f - 0.45) * 0.5)); g.stroke(); }
  };
  const helmetCap = (g, r, M, brim = true) => { // open-face dome: covers the crown and the back, leaves the face clear
    g.beginPath(); g.moveTo(-r * 0.98, -r * 0.36); g.bezierCurveTo(-r * 1.0, -r * 1.2, r * 0.9, -r * 1.3, r * 1.08, -r * 0.2); g.lineTo(r * 1.04, r * 0.32); g.quadraticCurveTo(r * 0.6, r * 0.44, r * 0.34, r * 0.22); g.lineTo(r * 0.3, -r * 0.3); g.quadraticCurveTo(-r * 0.3, -r * 0.48, -r * 0.98, -r * 0.36); g.closePath();
    ink(g, lin(g, -r, -r * 1.2, r, r * 0.2, M), Char.shade(M[2], -0.4), LW(r));
    g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(-r * 0.3, -r * 0.82, r * 0.42, r * 0.12, -0.2, 0, 7); g.fill(); g.restore();
    if (brim) { g.fillStyle = lin(g, 0, -r * 0.5, 0, -r * 0.3, [M[0], M[2]]); g.beginPath(); g.moveTo(-r * 1.12, -r * 0.42); g.quadraticCurveTo(-r * 0.3, -r * 0.6, r * 0.32, -r * 0.34); g.lineTo(r * 0.3, -r * 0.24); g.quadraticCurveTo(-r * 0.3, -r * 0.46, -r * 1.06, -r * 0.3); g.closePath(); ink(g, g.fillStyle, Char.shade(M[2], -0.4), LW(r) * 0.8); }
    for (const [x, y] of [[0.5, -0.05], [0.72, 0.12], [0.86, -0.3]]) { g.fillStyle = M[0]; g.beginPath(); g.arc(r * x, r * y, r * 0.04, 0, 7); g.fill(); }
  };
  const hairCap = (g, r, col, front = -0.92) => {
    g.beginPath(); g.moveTo(r * front, -r * 0.34); g.bezierCurveTo(-r * 1.0, -r * 1.25, r * 1.0, -r * 1.3, r * 1.04, -r * 0.1); g.quadraticCurveTo(r * 0.9, r * 0.35, r * 0.6, r * 0.3); g.quadraticCurveTo(r * 0.45, -r * 0.2, r * 0.1, -r * 0.4);
    g.quadraticCurveTo(-r * 0.2, -r * 0.3, -r * 0.4, -r * 0.5); g.quadraticCurveTo(-r * 0.6, -r * 0.32, r * front, -r * 0.34); g.closePath();
    ink(g, lin(g, -r, -r * 1.2, r, r * 0.3, [Char.shade(col, 0.3), col, Char.shade(col, -0.35)]), Char.shade(col, -0.55), LW(r));
    g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = r * 0.06; g.beginPath(); g.arc(-r * 0.1, -r * 0.3, r * 0.75, -2.6, -1.7); g.stroke(); g.restore();
  };
  const lashes = (g, r) => { const ex = -r * 0.42, ey = -r * 0.11; g.strokeStyle = '#2a1410'; g.lineWidth = Math.max(0.8, r * 0.035); g.lineCap = 'round';
    for (let q = 0; q < 3; q++) { const a = -Math.PI / 2 - 0.55 + q * 0.32; g.beginPath(); g.moveTo(ex + Math.cos(a) * r * 0.16, ey + Math.sin(a) * r * 0.2); g.lineTo(ex + Math.cos(a) * r * 0.27, ey + Math.sin(a) * r * 0.3); g.stroke(); } };
  const HEAD = {
    50(g, r, t, s) { crestBrush(g, r, '#e0303a', -0.55, 0.85, 1.75); helmetCap(g, r, s.metal); // bronze galea + red crest + cheek guard behind the eye
      g.beginPath(); g.moveTo(-r * 0.12, -r * 0.3); g.quadraticCurveTo(-r * 0.2, r * 0.25, r * 0.05, r * 0.5); g.quadraticCurveTo(r * 0.3, r * 0.3, r * 0.3, -r * 0.25); g.closePath(); ink(g, lin(g, 0, -r * 0.3, 0, r * 0.5, s.metal), Char.shade(s.metal[2], -0.4), LW(r)); },
    51(g, r, t, s) { helmetCap(g, r, s.metal); // silver helmet with a blue fin and a lightning stripe
      g.beginPath(); g.moveTo(-r * 0.5, -r * 0.95); g.quadraticCurveTo(r * 0.0, -r * 1.75, r * 0.9, -r * 1.5); g.quadraticCurveTo(r * 0.6, -r * 1.1, r * 0.75, -r * 0.62); g.closePath(); ink(g, lin(g, 0, -r * 1.7, 0, -r * 0.7, ['#9fd0ff', '#2f86ff', '#1a4aa8']), '#10306a', LW(r));
      g.fillStyle = '#ffe03a'; g.beginPath(); g.moveTo(r * 0.55, -r * 0.6); g.lineTo(r * 0.35, -r * 0.2); g.lineTo(r * 0.52, -r * 0.2); g.lineTo(r * 0.38, r * 0.15); g.lineTo(r * 0.72, -r * 0.3); g.lineTo(r * 0.55, -r * 0.3); g.closePath(); g.fill(); },
    52(g, r, t, s) { // Valkyra: long golden ponytail, side bangs, winged gold circlet, lashes
      const sw = Math.sin(t * 3) * 0.08; g.save(); g.translate(r * 0.85, -r * 0.55); g.rotate(sw);
      g.beginPath(); g.moveTo(0, -r * 0.18); g.bezierCurveTo(r * 0.75, -r * 0.2, r * 0.9, r * 0.6, r * 0.55, r * 1.25); g.quadraticCurveTo(r * 0.45, r * 0.7, r * 0.0, r * 0.25); g.closePath(); ink(g, lin(g, 0, -r * 0.2, r, r * 1.2, ['#fff2a0', '#f0c040', '#b07818']), '#7a4a08', LW(r));
      g.fillStyle = '#c05ae8'; g.beginPath(); g.ellipse(r * 0.02, 0, r * 0.12, r * 0.2, 0.3, 0, 7); g.fill(); g.restore();
      hairCap(g, r, '#f0c040', -0.95);
      g.beginPath(); g.moveTo(-r * 0.95, -r * 0.4); g.quadraticCurveTo(-r * 0.75, -r * 0.62, -r * 0.35, -r * 0.6); g.quadraticCurveTo(-r * 0.62, -r * 0.4, -r * 0.7, -r * 0.2); g.closePath(); ink(g, '#f6d050', '#7a4a08', LW(r) * 0.8);
      g.beginPath(); g.moveTo(-r * 0.92, -r * 0.6); g.quadraticCurveTo(0, -r * 0.92, r * 0.85, -r * 0.55); g.lineWidth = r * 0.12; g.strokeStyle = lin(g, 0, -r * 0.9, 0, -r * 0.5, s.metal); g.stroke();
      g.fillStyle = '#ff4a8a'; g.beginPath(); g.arc(-r * 0.15, -r * 0.8, r * 0.07, 0, 7); g.fill();
      for (const k of [0, 1]) { g.save(); g.translate(r * 0.62, -r * 0.62); g.rotate(-0.5 + k * 0.25); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 0.25, -r * 0.45, r * 0.6, -r * 0.5); g.quadraticCurveTo(r * 0.35, -r * 0.2, r * 0.42, -r * 0.05); g.quadraticCurveTo(r * 0.2, -r * 0.05, 0, 0); g.closePath(); ink(g, '#ffffff', '#a0a8b8', LW(r) * 0.7); g.restore(); }
      lashes(g, r); g.fillStyle = 'rgba(255,110,140,0.35)'; g.beginPath(); g.ellipse(-r * 0.5, r * 0.18, r * 0.13, r * 0.07, 0, 0, 7); g.fill(); },
    53(g, r, t, s) { crestBrush(g, r, '#ffd23a', -0.3, 0.7, 1.55); helmetCap(g, r, s.metal); // steel helmet, gold fin crest, wide brim
      g.fillStyle = lin(g, 0, -r * 0.4, 0, -r * 0.2, s.metal); g.beginPath(); g.ellipse(-r * 0.15, -r * 0.36, r * 1.15, r * 0.12, -0.08, 0, 7); ink(g, g.fillStyle, '#3a4656', LW(r) * 0.8); },
    54(g, r, t, s) { hairCap(g, r, '#3a2418', -0.85); // short dark hair + green headband with flying tails
      g.beginPath(); g.moveTo(-r * 0.97, -r * 0.42); g.quadraticCurveTo(0, -r * 0.82, r * 1.0, -r * 0.3); g.lineTo(r * 1.0, -r * 0.12); g.quadraticCurveTo(0, -r * 0.62, -r * 0.98, -r * 0.24); g.closePath(); ink(g, lin(g, 0, -r * 0.8, 0, -r * 0.2, ['#7ae86a', '#3aa84a', '#1a6a2a']), '#0a3a14', LW(r));
      const w = Math.sin(t * 5); for (const k of [0, 1]) { g.beginPath(); g.moveTo(r * 0.95, -r * 0.24); g.quadraticCurveTo(r * 1.4, -r * (0.2 - k * 0.3) + w * r * 0.08, r * 1.75, -r * (0.05 - k * 0.45) + w * r * 0.15); g.lineTo(r * 1.65, r * (0.1 + k * 0.4)); g.quadraticCurveTo(r * 1.3, r * (0.0 + k * 0.2), r * 0.95, -r * 0.12); g.closePath(); ink(g, '#3aa84a', '#0a3a14', LW(r) * 0.8); } },
    55(g, r, t, s) { // Blaze: flame-shaped orange hair swept up into a topknot with a gold band
      const fl = Math.sin(t * 6) * r * 0.04;
      g.beginPath(); g.moveTo(-r * 0.3, -r * 0.95); g.quadraticCurveTo(-r * 0.25, -r * 1.55, r * 0.1, -r * 1.7 + fl); g.quadraticCurveTo(r * 0.05, -r * 1.35, r * 0.3, -r * 1.25); g.quadraticCurveTo(r * 0.45, -r * 1.65, r * 0.75, -r * 1.55 - fl); g.quadraticCurveTo(r * 0.55, -r * 1.2, r * 0.6, -r * 0.85); g.closePath();
      ink(g, lin(g, 0, -r * 1.7, 0, -r * 0.9, ['#ffe060', '#ff8a1a', '#d8401a']), '#7a1e08', LW(r));
      hairCap(g, r, '#ff7a1a', -0.9);
      g.fillStyle = lin(g, 0, -r * 1.05, 0, -r * 0.88, s.metal); g.beginPath(); g.ellipse(r * 0.15, -r * 0.98, r * 0.42, r * 0.09, -0.05, 0, 7); ink(g, g.fillStyle, '#8a4a10', LW(r) * 0.7);
      g.strokeStyle = '#ff5a3a'; g.lineWidth = r * 0.05; g.lineCap = 'round'; for (const y of [0.12, 0.22]) { g.beginPath(); g.moveTo(-r * 0.3, r * y); g.lineTo(-r * 0.12, r * y); g.stroke(); } },
  };
  const face0 = Char.faceAcc.bind(Char);
  Char.faceAcc = function (g, r, el, mood, t, seed) {
    if (!BY[el] || r < 4) return face0(g, r, el, mood, t, seed);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; HEAD[el](g, r, t || 0, BY[el]); g.restore();
  };

  // ---------------------------------------------------------------- torso: toned chest + abs, strap, pauldron, belt, strip skirt
  const out0 = Char.outfit.bind(Char);
  Char.outfit = function (g, r, el) {
    const s = BY[el]; if (!s) return out0(g, r, el);
    g.save(); g.translate(0, -r * 0.06); g.scale(1.2, 1.2); this._gladOut(g, r, s); g.restore();
  };
  Char._gladOut = function (g, r, s) {
    const rx = r * 0.68, ry = r * 0.6, lw = Math.max(0.7, r * 0.028), line = 'rgba(160,70,30,0.55)';
    g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.clip();
    g.fillStyle = lin(g, -rx, -ry, rx, ry, ['#ffe0b8', '#ffc07a', '#e88a4a']); g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
    // ash-grey tank top: skin only at the shoulders, fabric hugs the chest and the six-pack
    g.fillStyle = lin(g, -rx, -ry, rx, ry, ['#d6d6d2', '#a9a9a4', '#76766f']);
    g.beginPath(); g.moveTo(-rx * 0.82, -ry * 1.05); g.quadraticCurveTo(-rx * 0.62, -ry * 0.55, -rx * 0.22, -ry * 0.62); g.quadraticCurveTo(rx * 0.05, -ry * 0.68, rx * 0.22, -ry * 1.05);
    g.lineTo(rx * 0.42, -ry * 1.05); g.quadraticCurveTo(rx * 0.5, -ry * 0.55, rx * 1.2, -ry * 0.35); g.lineTo(rx * 1.2, ry * 1.2); g.lineTo(-rx * 1.2, ry * 1.2); g.lineTo(-rx * 1.2, -ry * 0.4); g.quadraticCurveTo(-rx * 1.0, -ry * 0.6, -rx * 0.82, -ry * 1.05); g.closePath(); g.fill();
    g.strokeStyle = s.main; g.lineWidth = lw * 2.2; g.beginPath(); g.moveTo(-rx * 0.82, -ry * 1.05); g.quadraticCurveTo(-rx * 0.62, -ry * 0.55, -rx * 0.22, -ry * 0.62); g.quadraticCurveTo(rx * 0.05, -ry * 0.68, rx * 0.22, -ry * 1.05); g.stroke();
    g.beginPath(); g.moveTo(rx * 0.42, -ry * 1.05); g.quadraticCurveTo(rx * 0.5, -ry * 0.55, rx * 1.2, -ry * 0.35); g.stroke();
    // muscle shape showing through the fabric
    g.strokeStyle = 'rgba(70,70,64,0.5)'; g.lineWidth = lw * 1.1; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-rx * 0.98, -ry * 0.12); g.quadraticCurveTo(-rx * 0.6, ry * 0.08, -rx * 0.2, -ry * 0.18); g.stroke();
    g.beginPath(); g.moveTo(-rx * 0.18, -ry * 0.2); g.quadraticCurveTo(rx * 0.12, ry * 0.05, rx * 0.4, -ry * 0.2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(-rx * 0.58, -ry * 0.28, rx * 0.24, ry * 0.1, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(rx * 0.1, -ry * 0.3, rx * 0.18, ry * 0.08, 0, 0, 7); g.fill();
    for (const [x, y] of [[-0.5, 0.06], [-0.24, 0.06], [-0.5, 0.22], [-0.24, 0.22]]) { g.strokeStyle = 'rgba(70,70,64,0.38)'; g.lineWidth = lw * 0.8; g.beginPath(); g.ellipse(rx * x, ry * y, rx * 0.11, ry * 0.065, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill(); }
    g.strokeStyle = 'rgba(70,70,64,0.35)'; g.beginPath(); g.moveTo(-rx * 0.37, -ry * 0.02); g.lineTo(-rx * 0.37, ry * 0.32); g.stroke();
    // belt + buckle
    g.fillStyle = lin(g, 0, ry * 0.38, 0, ry * 0.58, ['#a8703a', '#5a3214']); g.fillRect(-rx * 1.2, ry * 0.38, rx * 2.4, ry * 0.2);
    g.fillStyle = lin(g, 0, ry * 0.34, 0, ry * 0.62, s.metal); g.beginPath(); g.roundRect ? g.roundRect(-rx * 0.62, ry * 0.33, rx * 0.34, ry * 0.3, r * 0.04) : g.rect(-rx * 0.62, ry * 0.33, rx * 0.34, ry * 0.3); g.fill();
    // strip skirt
    for (let k = 0; k < 7; k++) { const x = -rx + k * rx * 0.3; g.fillStyle = k % 2 ? s.skirt : Char.shade(s.skirt, -0.2); g.fillRect(x, ry * 0.58, rx * 0.27, ry * 0.6); g.fillStyle = s.metal[1]; g.fillRect(x, ry * 0.9, rx * 0.27, ry * 0.06); }
    const sg = g.createRadialGradient(-rx * 0.4, -ry * 0.5, r * 0.05, 0, 0, rx * 1.1); sg.addColorStop(0, 'rgba(255,255,255,0.18)'); sg.addColorStop(0.6, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.2)'); g.fillStyle = sg; g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
    g.restore();
    g.strokeStyle = 'rgba(120,50,20,0.7)'; g.lineWidth = Math.max(0.8, r * 0.035); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.stroke();
    // shoulder pauldron on the back shoulder (layered plates)
    for (let k = 2; k >= 0; k--) { g.save(); g.translate(rx * 0.55, -ry * 0.55 + k * ry * 0.18); g.rotate(0.3); g.beginPath(); g.ellipse(0, 0, rx * (0.42 - k * 0.04), ry * 0.24, 0, Math.PI, 0); g.closePath(); ink(g, lin(g, 0, -ry * 0.24, 0, 0, s.metal), Char.shade(s.metal[2], -0.4), lw); g.restore(); }
  };

  // ---------------------------------------------------------------- the pugil paddle held in BOTH gloves
  // Hand poses in head radii from the torso centre (x<0 = forward). Paddle passes through both gloves.
  const S = (x, y, d, op) => ({ x, y, d, o: !!op, m: false });
  const POSE = {
    idle: { n: S(-1.12, 0.32, 175), f: S(-0.86, -0.38, 175), mood: 'determined' },
    guard: { n: S(-1.25, 0.05, 172), f: S(-0.5, -0.32, 172), mood: 'determined' },
    strike: { n: S(-1.75, -0.2, 180), f: S(-1.15, -0.28, 180), mood: 'determined', lean: -0.12 },
    charge: { n: S(0.15, -2.0, -95), f: S(0.95, -1.45, -80), mood: 'effort', glow: 1 },
    parry: { n: S(-1.45, 0.35, 180), f: S(-1.4, -0.75, 180), mood: 'determined' },
    hurt: { n: S(-0.7, 0.5, 120), f: S(0.4, 0.3, 80), mood: 'hurt', lean: 0.25 },
    climb: { n: S(-0.9, -1.7, -100), f: S(0.7, -1.2, -80), mood: 'effort' },
    cheer: { n: S(-1.4, -1.6, -100), f: S(1.0, -1.7, -70), mood: 'cheer', bare: 1 },
    run: { mood: 'determined', bare: 1, walk: 1 },
    crouch: { n: S(-1.0, 0.45, 160), f: S(-0.6, 0.4, 165), mood: 'angry', bare: 1, sq: 1 },
    pounce: { n: S(-1.6, -0.6, 180, 1), f: S(-1.3, -0.9, 180, 1), mood: 'angry', bare: 1, lean: -0.35 },
    smug: { mood: 'smug', bare: 1 },
  };
  function paddle(g, x, y, r, s, P, t) {
    const h = r * 0.7, ty = -r * 0.32 + h * 1.3 + r * 0.0, hx = k => x + r * 0.01 + P[k].x * h, hy = k => y + ty + P[k].y * h;
    const ax = hx('n'), ay = hy('n'), bx = hx('f'), by = hy('f'), dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, ext = r * 0.95;
    const p0 = [ax - ux * ext, ay - uy * ext], p1 = [bx + ux * ext, by + uy * ext];
    g.save(); g.lineCap = 'round';
    g.strokeStyle = '#3a2210'; g.lineWidth = r * 0.17; g.beginPath(); g.moveTo(...p0); g.lineTo(...p1); g.stroke();
    g.strokeStyle = lin(g, p0[0], p0[1] - r * 0.05, p0[0], p0[1] + r * 0.05, ['#d8a060', '#a0682e']); g.lineWidth = r * 0.11; g.stroke();
    for (const [px, py, k] of [[...p0, 0], [...p1, 1]]) { // padded ends
      const glow = P.glow && k === 1;
      if (glow) { const gl = g.createRadialGradient(px, py, 0, px, py, r * 0.9); gl.addColorStop(0, 'rgba(255,240,140,0.85)'); gl.addColorStop(1, 'rgba(255,200,60,0)'); g.fillStyle = gl; g.beginPath(); g.arc(px, py, r * 0.9 + Math.sin(t * 12) * r * 0.06, 0, 7); g.fill(); }
      g.save(); g.translate(px, py); g.rotate(Math.atan2(uy, ux));
      g.beginPath(); g.ellipse(0, 0, r * 0.36, r * 0.26, 0, 0, 7); ink(g, lin(g, 0, -r * 0.26, 0, r * 0.26, [Char.shade(s.pad, 0.45), s.pad, Char.shade(s.pad, -0.35)]), Char.shade(s.pad, -0.6), LW(r));
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(-r * 0.06, -r * 0.12, r * 0.18, r * 0.06, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = LW(r); g.beginPath(); g.moveTo(r * 0.1, -r * 0.24); g.lineTo(r * 0.1, r * 0.24); g.stroke(); g.restore(); }
    g.restore();
  }
  // draw a gladiator: pose name, facing (-1 left / 1 right)
  function draw(g, x, y, r, id, pose = 'idle', o = {}) {
    const s = BY[id], P = POSE[pose] || POSE.idle, face = o.face || -1, t = o.t !== undefined ? o.t : Char.T();
    g.save(); g.translate(x, y); if (P.lean) g.rotate(P.lean * -face); g.scale(-face, 1); if (P.sq) g.translate(0, r * 0.25); // a crouch: the body dips, the knees bend (feet stay planted) — never squashed // world-space mirror so the paddle follows
    if (!P.bare && !o.noPaddle) paddle(g, 0, 0, r, s, P, t);
    Char.draw(g, 0, 0, r, id, '#fff', { t, mood: o.mood || P.mood, hands: P.n ? { n: P.n, f: P.f } : undefined, walk: o.walk !== undefined ? o.walk : (P.walk || 0), noShadow: o.noShadow, seed: id, feet: P.sq ? [{ x: -0.62, lift: 0.36, tip: 0 }, { x: 0.62, lift: 0.36, tip: 0 }] : undefined });
    g.restore();
  }
  // a hero holding a pugil paddle (same poses as the gladiators)
  function hero(g, x, y, r, el, color, pose = 'idle', o = {}) {
    const P = POSE[pose] || POSE.idle, face = o.face || 1, t = o.t !== undefined ? o.t : Char.T();
    g.save(); g.translate(x, y); if (P.lean) g.rotate(P.lean * -face); g.scale(-face, 1); if (P.sq) g.translate(0, r * 0.25); // a crouch: the body dips, the knees bend (feet stay planted) — never squashed
    if (!P.bare) paddle(g, 0, 0, r, { pad: o.pad || color }, P, t);
    Char.draw(g, 0, 0, r, el, color, { t, mood: o.mood || P.mood, hands: P.n ? { n: P.n, f: P.f } : undefined, noShadow: o.noShadow, seed: o.seed || 0, feet: P.sq ? [{ x: -0.62, lift: 0.36, tip: 0 }, { x: 0.62, lift: 0.36, tip: 0 }] : undefined });
    g.restore();
  }
  window.GladHero = { ROSTER: G, IDS: G.map(s => s.id), POSE, draw, hero, paddle };
})();
