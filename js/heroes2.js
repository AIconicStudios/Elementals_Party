'use strict';
// Heroes 15-29: dyed hair, bold hairstyles and little tattoos (no beards).
// Everything is drawn in the head's own frame: a circle of radius r at the origin, face to the left,
// eye at (-0.42r, -0.11r), mouth at (-0.8r, 0.3r). The hairline stays above the brows (y < -0.45r).
(() => {
  const lin = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, k) => gr.addColorStop(k / (stops.length - 1), c)); return gr; };
  const LW = r => Math.max(1, r * 0.04);
  // the base hair cap: covers the crown from a front hairline to the back of the head
  //   vol = how far it stands off the scalp, back = how low it reaches at the back (in r), front = how far the fringe pokes forward
  // the base hair: crown + fringe locks across the forehead + a sideburn + a nape at the back, so it reads
  // as hair (not a helmet). vol = puffiness above the scalp, back = how far it falls at the nape,
  // locks = fringe locks (0 = a straight cut), sweep = the fringe sweeps forward
  function cap(g, r, fill, ink, o = {}) {
    const v = (o.vol ?? 0.08) * r, back = (o.back ?? 0) * r, n = o.locks ?? 4, sw = (o.sweep ?? 0) * r;
    g.beginPath(); g.moveTo(-r * 0.94 - sw, -r * 0.5);
    g.bezierCurveTo(-r * 1.0 - sw * 0.6, -r * 0.88 - v * 0.6, -r * 0.5, -r * 1.02 - v, r * 0.05, -r * 1.01 - v);
    g.bezierCurveTo(r * 0.72, -r * 0.98 - v, r * 1.04 + v * 0.6, -r * 0.5, r * 1.02 + v * 0.4, -r * 0.05);
    g.quadraticCurveTo(r * 1.0, r * 0.3 + back, r * 0.8, r * 0.44 + back);            // nape
    g.quadraticCurveTo(r * 0.6, r * 0.3, r * 0.42, r * 0.16);                          // behind the ear
    g.quadraticCurveTo(r * 0.3, -r * 0.02, r * 0.16, r * 0.04);                        // around the ear
    g.lineTo(r * 0.05, r * 0.06); g.quadraticCurveTo(r * 0.0, -r * 0.2, -r * 0.08, -r * 0.44); // sideburn up to the temple
    if (n > 0) { const x0 = -r * 0.08, x1 = -r * 0.94 - sw; for (let k = 0; k < n; k++) { const xa = x0 + (x1 - x0) * k / n, xb = x0 + (x1 - x0) * (k + 1) / n, tip = -r * (0.36 + (k % 2) * 0.05) - (k === n - 1 ? 0 : 0); g.quadraticCurveTo(xa + (xb - xa) * 0.2, -r * 0.47, (xa + xb) / 2 - r * 0.03 - sw * 0.15, tip); g.quadraticCurveTo(xb + (xa - xb) * 0.25, -r * 0.46, xb, -r * 0.5); } }
    else g.quadraticCurveTo(-r * 0.5, -r * 0.47, -r * 0.94 - sw, -r * 0.5);
    g.closePath(); g.fillStyle = fill; g.strokeStyle = ink; g.lineWidth = LW(r); g.lineJoin = 'round'; g.fill(); g.stroke();
    // texture: strands flowing from the crown to the nape, and a soft shine band
    g.save(); g.clip(); g.strokeStyle = o.strand || 'rgba(0,0,0,0.18)'; g.lineWidth = Math.max(0.6, r * 0.02);
    for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-r * (0.75 - k * 0.12), -r * (0.55 + k * 0.08)); g.quadraticCurveTo(r * (0.15 + k * 0.08), -r * (1.05 - k * 0.04), r * (0.9 - k * 0.06), r * (0.25 - k * 0.12)); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = Math.max(1, r * 0.07); g.beginPath(); g.arc(r * 0.05, -r * 0.1, r * 0.82, Math.PI * 1.2, Math.PI * 1.5); g.stroke();
    g.restore();
  }
  // a row of fringe locks over the forehead (for the long styles)
  const fringe = (g, r, fill, ink, c1) => { // one soft side-swept bang across the forehead
    g.beginPath(); g.moveTo(r * 0.25, -r * 0.98); g.bezierCurveTo(-r * 0.3, -r * 1.06, -r * 0.92, -r * 0.9, -r * 1.02, -r * 0.44); g.quadraticCurveTo(-r * 0.76, -r * 0.58, -r * 0.45, -r * 0.6); g.quadraticCurveTo(-r * 0.05, -r * 0.7, r * 0.25, -r * 0.98); g.closePath();
    g.fillStyle = c1 ? lin(g, -r * 1.05, -r * 0.4, [c1, fill]) : fill; g.strokeStyle = ink; g.lineWidth = LW(r); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = Math.max(0.6, r * 0.02); for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(r * (0.15 - k * 0.08), -r * (0.95 - k * 0.04)); g.quadraticCurveTo(-r * (0.5 + k * 0.05), -r * (0.92 - k * 0.08), -r * (0.95 - k * 0.1), -r * (0.5 + k * 0.03)); g.stroke(); } };
  const shine = (g, r, x = -0.3, y = -0.98, w = 0.3) => { g.fillStyle = 'rgba(255,255,255,0.32)'; g.beginPath(); g.ellipse(r * x, r * y, r * w, r * 0.065, -0.2, 0, 7); g.fill(); };
  const strands = (g, r, col, n = 4) => { g.strokeStyle = col; g.lineWidth = Math.max(0.6, r * 0.022); for (let k = 0; k < n; k++) { g.beginPath(); g.moveTo(-r * (0.7 - k * 0.22), -r * (0.62 + k * 0.08)); g.quadraticCurveTo(r * (0.1 + k * 0.1), -r * (1.0 - k * 0.02), r * (0.85 - k * 0.05), -r * (0.35 - k * 0.12)); g.stroke(); } };
  const spikes = (g, r, fill, ink, a0, a1, n, len, base = 0.9) => {
    g.beginPath(); let p = [Math.cos(a0) * r * base, Math.sin(a0) * r * base]; g.moveTo(p[0], p[1]);
    for (let k = 0; k < n; k++) { const am = a0 + (a1 - a0) * (k + 0.5) / n, ab = a0 + (a1 - a0) * (k + 1) / n, L = r * (1.0 + len * (0.75 + 0.25 * Math.sin(k * 2.1 + 1))); g.lineTo(Math.cos(am - 0.06) * L, Math.sin(am - 0.06) * L); g.lineTo(Math.cos(ab) * r * 1.02, Math.sin(ab) * r * 1.02); }
    g.lineTo(Math.cos(a1) * r * base, Math.sin(a1) * r * base); g.arc(0, 0, r * base, a1, a0, true); g.closePath(); g.fillStyle = fill; g.strokeStyle = ink; g.lineWidth = LW(r); g.lineJoin = 'round'; g.fill(); g.stroke();
  };
  const blob = (g, x, y, rr, fill, ink, lw) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fillStyle = fill; g.fill(); if (ink) { g.strokeStyle = ink; g.lineWidth = lw; g.stroke(); } };

  const HAIR = {
    15(g, r) { // Gravo: a backwards skater cap over short violet hair
      cap(g, r, lin(g, -r, r * 0.4, ['#a87aff', '#5a2ab8']), '#2a1060', { vol: 0.02, locks: 4, back: 0.05 });
      // the cap crown hugs the head, the brim sticks out the BACK
      g.beginPath(); g.moveTo(-r * 0.86, -r * 0.5); g.bezierCurveTo(-r * 0.92, -r * 0.98, -r * 0.4, -r * 1.12, r * 0.12, -r * 1.1); g.bezierCurveTo(r * 0.7, -r * 1.06, r * 0.98, -r * 0.7, r * 0.98, -r * 0.42); g.quadraticCurveTo(r * 0.1, -r * 0.62, -r * 0.86, -r * 0.5); g.closePath();
      g.fillStyle = lin(g, -r * 1.1, -r * 0.4, ['#3a3a48', '#1a1a24']); g.strokeStyle = '#000'; g.lineWidth = LW(r); g.fill(); g.stroke();
      g.fillStyle = '#1a1a24'; g.beginPath(); g.moveTo(r * 0.7, -r * 0.62); g.quadraticCurveTo(r * 1.35, -r * 0.6, r * 1.45, -r * 0.4); g.quadraticCurveTo(r * 1.2, -r * 0.34, r * 0.92, -r * 0.4); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#9a6aff'; g.lineWidth = Math.max(1, r * 0.06); g.beginPath(); g.moveTo(-r * 0.84, -r * 0.54); g.quadraticCurveTo(r * 0.1, -r * 0.66, r * 0.96, -r * 0.46); g.stroke(); // band
      g.fillStyle = '#9a6aff'; g.beginPath(); g.arc(r * 0.6, -r * 0.6, r * 0.07, 0, 7); g.fill(); // snapback
      g.fillStyle = '#ffd34d'; g.font = `bold ${Math.round(r * 0.28)}px Arial`; g.textAlign = 'center'; g.fillText('G', -r * 0.2, -r * 0.72);
      g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.ellipse(-r * 0.25, -r * 0.92, r * 0.25, r * 0.06, -0.2, 0, 7); g.fill();
    },
    16(g, r) { // Echo: a big round puff of lavender curls with a pink headband
      cap(g, r, '#a870e0', '#6a3a9a', { vol: 0.22, back: 0.05, locks: 0 });
      for (let k = 0; k < 15; k++) { const a = -2.75 + k * 0.245, R = r * 1.12; blob(g, Math.cos(a) * R + r * 0.02, Math.sin(a) * R - r * 0.05, r * 0.26, k % 2 ? '#c89aff' : '#b07ae8', '#6a3a9a', LW(r) * 0.8); }
      for (let k = 0; k < 9; k++) { const a = -2.6 + k * 0.33, R = r * 0.78; blob(g, Math.cos(a) * R, Math.sin(a) * R - r * 0.1, r * 0.2, k % 2 ? '#d8b0ff' : '#c89aff', null); }
      for (let k = 0; k < 5; k++) blob(g, -r * (0.86 - k * 0.15), -r * (0.5 + (k % 2) * 0.05), r * 0.12, '#c89aff', '#6a3a9a', LW(r) * 0.6);
    },
    17(g, r) { // Venom: lime anime spikes with darker roots
      cap(g, r, '#5aaa1a', '#1a4a0a', { vol: 0.06 });
      spikes(g, r, lin(g, -r * 1.6, -r * 0.5, ['#e8ff8a', '#9aff3a', '#4a9a10']), '#1a4a0a', -2.7, -0.15, 7, 0.55, 0.88);
      shine(g, r, -0.2, -1.05, 0.25);
    },
    18(g, r) { // Mags: a big round afro, dyed red fading into electric blue
      const gr = g.createLinearGradient(-r * 1.2, 0, r * 1.4, 0); gr.addColorStop(0, '#ff5a6a'); gr.addColorStop(0.5, '#c8326a'); gr.addColorStop(1, '#3a6aff');
      cap(g, r, gr, '#2a0a3a', { vol: 0.25, back: 0.2, locks: 0 });
      const cx = r * 0.12, cy = -r * 0.62, R = r * 0.98;
      for (let k = 0; k < 18; k++) { const a = -Math.PI * 1.05 + k * (Math.PI * 1.35) / 17; blob(g, cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.85, r * 0.26, gr, '#2a0a3a', LW(r) * 0.7); }
      blob(g, cx, cy, R * 0.98, gr);
      for (let k = 0; k < 22; k++) { g.fillStyle = 'rgba(40,0,40,0.22)'; g.beginPath(); g.arc(cx + Math.cos(k * 2.4) * R * 0.75, cy + Math.sin(k * 1.7) * R * 0.6, r * 0.05, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(cx - R * 0.35, cy - R * 0.5, R * 0.35, R * 0.12, -0.4, 0, 7); g.fill();
      for (let k = 0; k < 4; k++) blob(g, -r * (0.84 - k * 0.16), -r * (0.52 + (k % 2) * 0.05), r * 0.13, '#ff5a6a', '#2a0a3a', LW(r) * 0.6);
    },
    19(g, r, t) { // Boo: white dreadlocks tied back, ghost-blue tips
      cap(g, r, lin(g, -r, r * 0.3, ['#ffffff', '#d8e8f8']), '#5a7aa0', { vol: 0.06, locks: 0, back: 0.05, strand: 'rgba(90,120,160,0.25)' });
      const sw = Math.sin(t * 2) * 0.06;
      for (let k = 0; k < 7; k++) { const a = -1.75 + k * 0.3, sx = Math.cos(a) * r * 0.92, sy = Math.sin(a) * r * 0.92, len = r * (0.85 + (k % 3) * 0.14), ang = 1.15 + k * 0.06 + sw;
        g.save(); g.translate(sx, sy); g.rotate(ang); const lg = g.createLinearGradient(0, 0, len, 0); lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.75, '#e0ecf8'); lg.addColorStop(1, '#7ab8ff'); g.fillStyle = lg; g.strokeStyle = '#5a7aa0'; g.lineWidth = LW(r) * 0.7; MGH.rr(g, 0, -r * 0.075, len, r * 0.15, r * 0.075); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(90,120,160,0.45)'; for (let q = 1; q < 5; q++) { g.beginPath(); g.moveTo(len * q / 5, -r * 0.07); g.lineTo(len * q / 5 - r * 0.04, r * 0.07); g.stroke(); } g.restore(); }
      g.fillStyle = '#5a7aa0'; g.beginPath(); g.ellipse(r * 0.82, -r * 0.42, r * 0.1, r * 0.13, 0.3, 0, 7); g.fill(); // hair tie
      g.fillStyle = '#ffffff'; g.strokeStyle = '#5a7aa0'; g.lineWidth = LW(r); g.beginPath(); g.moveTo(-r * 0.9, -r * 0.48); for (let k = 0; k < 4; k++) g.lineTo(-r * (0.8 - k * 0.2), -r * (k % 2 ? 0.52 : 0.4)); g.lineTo(-r * 0.05, -r * 0.6); g.lineTo(-r * 0.4, -r * 0.8); g.closePath(); g.fill();
    },
    20(g, r) { // Tick: a teal quiff swept up from the forehead, with a gold streak
      cap(g, r, lin(g, -r * 1.1, r * 0.4, ['#7af0e0', '#2ab8a8', '#0a6a6a']), '#0a3a3a', { vol: 0.08, locks: 0 });
      g.beginPath(); g.moveTo(-r * 0.94, -r * 0.5); g.bezierCurveTo(-r * 1.22, -r * 0.85, -r * 0.85, -r * 1.36, -r * 0.2, -r * 1.24); g.quadraticCurveTo(r * 0.25, -r * 1.16, r * 0.45, -r * 0.95); g.quadraticCurveTo(-r * 0.25, -r * 1.0, -r * 0.6, -r * 0.62); g.closePath();
      g.fillStyle = lin(g, -r * 1.35, -r * 0.5, ['#c8fff4', '#3ad8c8']); g.strokeStyle = '#0a3a3a'; g.lineWidth = LW(r); g.fill(); g.stroke();
      g.strokeStyle = '#ffd34d'; g.lineWidth = Math.max(1, r * 0.055); g.beginPath(); g.moveTo(-r * 0.8, -r * 0.6); g.bezierCurveTo(-r * 0.98, -r * 0.95, -r * 0.62, -r * 1.22, -r * 0.1, -r * 1.14); g.stroke();
    },
    21(g, r) { // Inky: shaggy black hair dripping into blue at the tips
      cap(g, r, lin(g, -r * 1.2, r * 0.3, ['#1a1a2a', '#14143a', '#3a4aff']), '#05051a', { vol: 0.16, back: 0.25 });
      g.fillStyle = '#14143a'; g.beginPath(); g.moveTo(-r * 0.92, -r * 0.5); for (let k = 0; k < 6; k++) { g.lineTo(-r * (0.8 - k * 0.14), -r * (k % 2 ? 0.52 : 0.38)); } g.lineTo(r * 0.0, -r * 0.6); g.closePath(); g.fill();
      for (let k = 0; k < 3; k++) { g.fillStyle = '#3a4aff'; g.beginPath(); g.ellipse(r * (0.92 - k * 0.05), r * (0.2 + k * 0.1), r * 0.05, r * 0.08, 0, 0, 7); g.fill(); }
      shine(g, r, -0.3, -1.05, 0.25);
    },
    22(g, r) { // Bubbles: pink hair in two space buns
      cap(g, r, lin(g, -r * 1.1, 0, ['#ffd0ec', '#ff9ad8']), '#a83a8a', { vol: 0.08 });
      for (const a of [-2.15, -0.95]) { const x = Math.cos(a) * r * 1.02, y = Math.sin(a) * r * 1.02; blob(g, x, y, r * 0.34, lin(g, y - r * 0.34, y + r * 0.34, ['#ffe0f4', '#ff8ad0']), '#a83a8a', LW(r)); g.strokeStyle = 'rgba(168,58,138,0.5)'; g.lineWidth = LW(r) * 0.7; g.beginPath(); g.arc(x, y, r * 0.2, 0.5, 3.5); g.stroke(); g.fillStyle = '#8ad8ff'; g.beginPath(); g.ellipse(x, y + r * 0.3, r * 0.14, r * 0.06, 0, 0, 7); g.fill(); }
      shine(g, r, -0.25, -0.95, 0.22);
    },
    23(g, r, t) { // Nova: long galaxy hair swept to one side, sprinkled with stars
      g.beginPath(); g.moveTo(-r * 0.9, -r * 0.46); g.bezierCurveTo(-r * 1.05, -r * 1.0, -r * 0.4, -r * 1.18, r * 0.15, -r * 1.12); g.bezierCurveTo(r * 0.85, -r * 1.02, r * 1.18, -r * 0.4, r * 1.15, r * 0.35); g.bezierCurveTo(r * 1.15, r * 0.8, r * 1.0, r * 1.15, r * 0.82, r * 1.4); g.lineTo(r * 0.6, r * 1.2); g.bezierCurveTo(r * 0.7, r * 0.7, r * 0.68, r * 0.2, r * 0.55, -r * 0.05); g.bezierCurveTo(r * 0.35, -r * 0.4, -r * 0.1, -r * 0.55, -r * 0.45, -r * 0.54); g.quadraticCurveTo(-r * 0.72, -r * 0.52, -r * 0.9, -r * 0.46); g.closePath();
      g.fillStyle = lin(g, -r * 1.1, r * 1.4, ['#c88aff', '#6a3aff', '#1a2a9a', '#0a0a3a']); g.strokeStyle = '#0a0a2a'; g.lineWidth = LW(r); g.fill(); g.stroke();
      for (let k = 0; k < 9; k++) { const x = r * (-0.3 + (k * 0.37) % 1.3), y = r * (-0.9 + (k * 0.53) % 2.1), a = 0.5 + 0.5 * Math.sin(t * 3 + k); if (y > -r * 0.5 && x < r * 0.55) continue; g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, y, r * 0.03, 0, 7); g.fill(); } fringe(g, r, '#7a4aff', '#0a0a2a', '#d0a8ff');
    },
    24(g, r, t) { // Candi: rainbow pigtails tied with bows
      const rb = lin(g, -r * 1.1, r * 1.2, ['#ff5a7a', '#ffb04a', '#fff05a', '#6ae07a', '#5ab8ff', '#b07aff']);
      cap(g, r, rb, '#a82a5a', { vol: 0.08 });
      const sw = Math.sin(t * 2.4) * 0.12;
      g.save(); g.translate(r * 0.8, -r * 0.55); g.rotate(0.35 + sw); g.beginPath(); g.moveTo(-r * 0.12, 0); g.bezierCurveTo(r * 0.35, r * 0.2, r * 0.25, r * 0.8, r * 0.05, r * 1.15); g.bezierCurveTo(-r * 0.15, r * 0.8, -r * 0.3, r * 0.3, -r * 0.12, 0); g.fillStyle = rb; g.strokeStyle = '#a82a5a'; g.lineWidth = LW(r); g.fill(); g.stroke(); g.restore();
      g.fillStyle = '#ff3a7a'; for (const [x, y] of [[r * 0.82, -r * 0.6]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - r * 0.2, y - r * 0.15); g.lineTo(x - r * 0.2, y + r * 0.15); g.closePath(); g.moveTo(x, y); g.lineTo(x + r * 0.2, y - r * 0.15); g.lineTo(x + r * 0.2, y + r * 0.15); g.closePath(); g.fill(); g.beginPath(); g.arc(x, y, r * 0.06, 0, 7); g.fill(); }
      shine(g, r);
    },
    25(g, r, t) { // Briar: dark green hair in a long braid with a rose
      cap(g, r, lin(g, -r * 1.1, 0, ['#4a8a3a', '#1e4a1a']), '#0a2a0a', { vol: 0.08, back: 0.1 });
      const sw = Math.sin(t * 1.8) * r * 0.04; for (let k = 0; k < 6; k++) blob(g, r * (0.85 + (k % 2) * 0.06) + sw * k / 5, r * (0.15 + k * 0.2), r * (0.17 - k * 0.012), k % 2 ? '#2a5a2a' : '#3a7a3a', '#0a2a0a', LW(r) * 0.8);
      g.fillStyle = '#e8324a'; g.beginPath(); g.arc(-r * 0.4, -r * 0.82, r * 0.14, 0, 7); g.fill(); g.strokeStyle = '#8a0a1a'; g.lineWidth = LW(r) * 0.6; g.beginPath(); g.arc(-r * 0.4, -r * 0.82, r * 0.07, 0, 5); g.stroke();
      strands(g, r, 'rgba(10,40,10,0.4)', 3);
    },
    26(g, r) { // Piston: a mop of copper curls
      cap(g, r, '#b8602a', '#5a2a10', { vol: 0.12, back: 0.1 });
      for (let k = 0; k < 13; k++) { const a = -2.75 + k * 0.21, R = r * 1.02; blob(g, Math.cos(a) * R, Math.sin(a) * R, r * 0.17, k % 2 ? '#e0884a' : '#c8703a', '#5a2a10', LW(r) * 0.7); }
      for (let k = 0; k < 4; k++) blob(g, -r * (0.82 - k * 0.12), -r * (0.5 + (k % 2) * 0.05), r * 0.1, '#e0884a', '#5a2a10', LW(r) * 0.6);
      shine(g, r, -0.25, -1.08, 0.25);
    },
    27(g, r) { // Origa: a shaved monk's head with a gold crane mark and a faint stubble shadow
      g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); g.fillStyle = 'rgba(80,50,30,0.12)'; g.beginPath(); g.arc(0, 0, r, Math.PI * 1.08, Math.PI * 1.95); g.lineTo(r * 0.3, r * 0.1); g.lineTo(-r * 0.1, -r * 0.45); g.closePath(); g.fill(); g.restore();
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(-r * 0.15, -r * 0.82, r * 0.3, r * 0.1, -0.2, 0, 7); g.fill(); // head shine
      // a gold folded-crane mark on the crown with three small dots
      g.save(); g.translate(r * 0.05, -r * 0.72); g.fillStyle = '#ffc83a'; g.strokeStyle = '#a87800'; g.lineWidth = Math.max(0.8, r * 0.025); g.beginPath(); g.moveTo(-r * 0.22, 0); g.lineTo(0, -r * 0.14); g.lineTo(r * 0.22, 0); g.lineTo(0, r * 0.06); g.closePath(); g.fill(); g.stroke(); g.restore();
      g.fillStyle = '#ffc83a'; for (const x of [-0.25, 0.05, 0.35]) { g.beginPath(); g.arc(r * x, -r * 0.5, r * 0.035, 0, 7); g.fill(); }
    },
    28(g, r, t) { // Neon: a sleek black cat-hero mask over the whole head — pointed ears, neon trim, eye openings
      const gl = 0.6 + 0.4 * Math.sin(t * 4), ex = -r * 0.42, ey = -r * 0.11;
      // ears first so the mask overlaps their base
      for (const [a, w] of [[-1.9, 0.17], [-1.1, 0.17]]) { const tx = Math.cos(a) * r * 1.3, ty = Math.sin(a) * r * 1.3;
        g.beginPath(); g.moveTo(Math.cos(a - w) * r * 0.92, Math.sin(a - w) * r * 0.92); g.lineTo(tx, ty); g.lineTo(Math.cos(a + w) * r * 0.92, Math.sin(a + w) * r * 0.92); g.closePath(); g.fillStyle = '#16141c'; g.strokeStyle = '#000'; g.lineWidth = LW(r); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(Math.cos(a - w * 0.5) * r * 0.98, Math.sin(a - w * 0.5) * r * 0.98); g.lineTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2); g.lineTo(Math.cos(a + w * 0.5) * r * 0.98, Math.sin(a + w * 0.5) * r * 0.98); g.strokeStyle = 'rgba(58,255,232,0.85)'; g.lineWidth = Math.max(0.8, r * 0.03); g.stroke(); }
      // the mask: covers the head except the eye opening and the lower face (mouth stays visible)
      g.save(); g.beginPath(); g.arc(0, 0, r * 1.01, 0, 7); g.clip();
      g.beginPath(); g.rect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      g.moveTo(-r * 1.2, r * 0.12); g.quadraticCurveTo(-r * 0.6, r * 0.02, -r * 0.25, r * 0.18); g.quadraticCurveTo(r * 0.0, r * 0.5, -r * 0.1, r * 1.2); g.lineTo(-r * 1.2, r * 1.2); g.closePath(); // lower face open
      g.moveTo(ex - r * 0.3, ey); g.quadraticCurveTo(ex, ey - r * 0.32, ex + r * 0.3, ey - r * 0.06); g.quadraticCurveTo(ex, ey + r * 0.24, ex - r * 0.3, ey); g.closePath(); // eye opening
      const mg = g.createLinearGradient(0, -r, 0, r); mg.addColorStop(0, '#2a2834'); mg.addColorStop(1, '#0c0b10'); g.fillStyle = mg; g.fill('evenodd');
      // silver tribal-style lines and a shine
      g.strokeStyle = 'rgba(200,200,220,0.55)'; g.lineWidth = Math.max(0.8, r * 0.03);
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-r * (0.05 - k * 0.18), -r * 0.95); g.lineTo(r * (0.1 + k * 0.18), -r * 0.55); g.lineTo(r * (0.05 + k * 0.2), -r * 0.2); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(-r * 0.2, -r * 0.82, r * 0.35, r * 0.1, -0.2, 0, 7); g.fill();
      g.restore();
      // glowing neon rim around the eye and along the mask edge
      g.save(); g.shadowColor = '#3affe8'; g.shadowBlur = r * 0.3 * gl; g.strokeStyle = `rgba(58,255,232,${0.75 + 0.25 * gl})`; g.lineWidth = Math.max(1, r * 0.045);
      g.beginPath(); g.moveTo(ex - r * 0.3, ey); g.quadraticCurveTo(ex, ey - r * 0.32, ex + r * 0.3, ey - r * 0.06); g.quadraticCurveTo(ex, ey + r * 0.24, ex - r * 0.3, ey); g.stroke();
      g.strokeStyle = `rgba(255,58,216,${0.7 + 0.3 * gl})`; g.shadowColor = '#ff3ad8'; g.beginPath(); g.moveTo(-r * 0.98, r * 0.12); g.quadraticCurveTo(-r * 0.6, r * 0.02, -r * 0.25, r * 0.18); g.quadraticCurveTo(r * 0.0, r * 0.5, r * 0.0, r * 0.95); g.stroke(); g.restore();
    },
    29(g, r, t) { // Buzz: short spiky hair in honey-yellow with black stripes, and two little antennae
      cap(g, r, lin(g, -r * 1.1, r * 0.4, ['#ffe86a', '#ffd02a', '#c89a10']), '#3a2a0a', { vol: 0.06, locks: 4 });
      spikes(g, r, lin(g, -r * 1.5, -r * 0.6, ['#fff08a', '#ffd02a', '#e0a810']), '#3a2a0a', -2.65, -0.25, 6, 0.32, 0.9);
      g.save(); g.beginPath(); g.arc(0, 0, r * 1.45, 0, 7); g.clip(); g.strokeStyle = 'rgba(42,42,26,0.9)'; g.lineWidth = Math.max(1, r * 0.09);
      for (const a of [-1.85, -1.15]) { g.beginPath(); g.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); g.lineTo(Math.cos(a - 0.08) * r * 1.3, Math.sin(a - 0.08) * r * 1.3); g.stroke(); } g.restore();
      const bob = Math.sin(t * 6) * r * 0.04; g.strokeStyle = '#2a2a1a'; g.lineWidth = Math.max(1, r * 0.04);
      for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(r * (-0.15 + sd * 0.12), -r * 1.12); g.quadraticCurveTo(r * (-0.25 + sd * 0.3), -r * 1.55, r * (-0.35 + sd * 0.35), -r * 1.62 + bob); g.stroke(); blob(g, r * (-0.35 + sd * 0.35), -r * 1.62 + bob, r * 0.08, '#2a2a1a'); }
    },
  };
  // tattoos and small face details: cheek (-0.55r, 0.25r) and temple (0.05r, -0.3r) stay clear of the eye and mouth
  const TAT = {
    15(g, r) { g.strokeStyle = 'rgba(122,74,255,0.8)'; g.lineWidth = Math.max(0.8, r * 0.03); g.beginPath(); g.ellipse(-r * 0.45, r * 0.28, r * 0.12, r * 0.05, -0.3, 0, 7); g.stroke(); g.fillStyle = 'rgba(122,74,255,0.9)'; g.beginPath(); g.arc(-r * 0.45, r * 0.28, r * 0.035, 0, 7); g.fill(); },
    16(g, r) { g.strokeStyle = 'rgba(216,58,168,0.8)'; g.lineWidth = Math.max(0.8, r * 0.028); g.beginPath(); for (let k = 0; k <= 8; k++) { const x = -r * 0.62 + k * r * 0.045, y = r * 0.28 + Math.sin(k * 1.3) * r * (0.03 + (k % 3) * 0.02); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); },
    17(g, r) { g.fillStyle = 'rgba(90,170,26,0.85)'; for (const dx of [0, 0.1]) { g.beginPath(); g.moveTo(-r * (0.48 - dx), r * 0.12); g.quadraticCurveTo(-r * (0.52 - dx), r * 0.28, -r * (0.48 - dx), r * 0.32); g.quadraticCurveTo(-r * (0.44 - dx), r * 0.28, -r * (0.48 - dx), r * 0.12); g.fill(); } },
    18(g, r) { g.strokeStyle = 'rgba(232,50,62,0.85)'; g.lineWidth = Math.max(0.8, r * 0.035); g.beginPath(); g.moveTo(-r * 0.6, r * 0.27); g.lineTo(-r * 0.48, r * 0.27); g.moveTo(-r * 0.54, r * 0.21); g.lineTo(-r * 0.54, r * 0.33); g.stroke(); g.strokeStyle = 'rgba(58,106,255,0.85)'; g.beginPath(); g.moveTo(-r * 0.4, r * 0.27); g.lineTo(-r * 0.28, r * 0.27); g.stroke(); },
    19(g, r) { g.strokeStyle = 'rgba(106,138,176,0.8)'; g.lineWidth = Math.max(0.8, r * 0.028); g.beginPath(); for (let a = 0; a < 9; a += 0.3) { const rr = r * 0.012 * a; g.lineTo(-r * 0.48 + Math.cos(a) * rr, r * 0.27 + Math.sin(a) * rr); } g.stroke(); },
    20(g, r) { g.strokeStyle = 'rgba(10,90,90,0.75)'; g.lineWidth = Math.max(0.8, r * 0.028); g.beginPath(); g.arc(r * 0.08, -r * 0.3, r * 0.1, 0, 7); g.moveTo(r * 0.08, -r * 0.3); g.lineTo(r * 0.08, -r * 0.37); g.moveTo(r * 0.08, -r * 0.3); g.lineTo(r * 0.13, -r * 0.28); g.stroke(); },
    21(g, r) { g.fillStyle = 'rgba(30,40,180,0.75)'; for (const [x, y, s] of [[-0.48, 0.26, 0.06], [-0.38, 0.2, 0.03], [-0.56, 0.36, 0.025], [-0.42, 0.34, 0.02]]) { g.beginPath(); g.arc(r * x, r * y, r * s, 0, 7); g.fill(); } },
    22(g, r) { g.strokeStyle = 'rgba(90,170,230,0.85)'; g.lineWidth = Math.max(0.7, r * 0.025); for (const [x, y, s] of [[-0.5, 0.26, 0.05], [-0.4, 0.2, 0.03], [-0.42, 0.33, 0.025]]) { g.beginPath(); g.arc(r * x, r * y, r * s, 0, 7); g.stroke(); } },
    23(g, r) { g.fillStyle = 'rgba(255,211,77,0.95)'; const pts = [[-0.62, 0.2], [-0.5, 0.3], [-0.4, 0.22], [-0.32, 0.32]]; g.strokeStyle = 'rgba(255,211,77,0.6)'; g.lineWidth = Math.max(0.6, r * 0.015); g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(r * x, r * y) : g.moveTo(r * x, r * y)); g.stroke(); pts.forEach(([x, y]) => { g.beginPath(); g.arc(r * x, r * y, r * 0.025, 0, 7); g.fill(); }); },
    24(g, r) { g.fillStyle = 'rgba(255,58,122,0.85)'; const x = -r * 0.48, y = r * 0.27, s = r * 0.05; g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 1.6, y - s * 0.4, x - s * 0.5, y - s * 1.4, x, y - s * 0.4); g.bezierCurveTo(x + s * 0.5, y - s * 1.4, x + s * 1.6, y - s * 0.4, x, y + s); g.fill(); },
    25(g, r) { g.strokeStyle = 'rgba(26,90,26,0.8)'; g.lineWidth = Math.max(0.7, r * 0.025); g.beginPath(); g.moveTo(-r * 0.62, r * 0.36); g.bezierCurveTo(-r * 0.5, r * 0.2, -r * 0.4, r * 0.38, -r * 0.3, r * 0.2); g.stroke(); g.fillStyle = 'rgba(232,50,74,0.9)'; g.beginPath(); g.arc(-r * 0.3, r * 0.2, r * 0.035, 0, 7); g.fill(); },
    26(g, r) { g.strokeStyle = 'rgba(90,58,42,0.8)'; g.lineWidth = Math.max(0.7, r * 0.03); g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(-r * 0.48 + Math.cos(a) * r * 0.05, r * 0.27 + Math.sin(a) * r * 0.05); g.lineTo(-r * 0.48 + Math.cos(a) * r * 0.08, r * 0.27 + Math.sin(a) * r * 0.08); } g.stroke(); g.beginPath(); g.arc(-r * 0.48, r * 0.27, r * 0.05, 0, 7); g.stroke(); },
    27(g, r) { g.strokeStyle = 'rgba(232,50,74,0.85)'; g.lineWidth = Math.max(0.7, r * 0.025); g.beginPath(); g.moveTo(-r * 0.6, r * 0.3); g.lineTo(-r * 0.48, r * 0.22); g.lineTo(-r * 0.36, r * 0.3); g.lineTo(-r * 0.48, r * 0.27); g.closePath(); g.moveTo(-r * 0.48, r * 0.22); g.lineTo(-r * 0.44, r * 0.14); g.stroke(); },
    29(g, r) { g.strokeStyle = 'rgba(200,154,16,0.9)'; g.lineWidth = Math.max(0.7, r * 0.025); for (const [cx, cy] of [[-0.5, 0.25], [-0.42, 0.3], [-0.42, 0.2]]) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(r * cx + Math.cos(a) * r * 0.04, r * cy + Math.sin(a) * r * 0.04); } g.closePath(); g.stroke(); } },
  };

  const face0 = Char.faceAcc.bind(Char);
  Char.faceAcc = function (g, r, el, mood, t, seed) {
    if (el < 15 || el > 29 || r < 4) return face0(g, r, el, mood, t, seed);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (r > 9 && TAT[el]) TAT[el](g, r, t);
    if (HAIR[el]) HAIR[el](g, r, t);

    g.restore();
  };

  // outfits with extra flair: Neon's suit glows, Tick wears a sharp agent suit with a tie, Origa a monk's sash
  const out0 = Char.outfit.bind(Char);
  Char.outfit = function (g, r, el) {
    out0(g, r, el); if (r < 6) return; const rx = r * 0.68, ry = r * 0.6, t = Char.T();
    g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.clip();
    if (el === 28) { const gl = 0.6 + 0.4 * Math.sin(t * 4);
      g.strokeStyle = 'rgba(200,200,220,0.6)'; g.lineWidth = Math.max(1, r * 0.035); for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-rx * 0.8, ry * (0.05 + k * 0.25)); g.lineTo(0, ry * (0.3 + k * 0.25)); g.lineTo(rx * 0.8, ry * (0.05 + k * 0.25)); g.stroke(); }
      g.shadowColor = '#3affe8'; g.shadowBlur = r * 0.35 * gl; g.strokeStyle = `rgba(58,255,232,${0.75 + 0.25 * gl})`; g.lineWidth = Math.max(1, r * 0.06); g.beginPath(); g.moveTo(-rx * 0.6, -ry * 0.85); g.quadraticCurveTo(0, -ry * 0.45, rx * 0.6, -ry * 0.85); g.stroke();
      g.fillStyle = `rgba(255,58,216,${0.8 + 0.2 * gl})`; g.shadowColor = '#ff3ad8'; g.beginPath(); g.moveTo(0, -ry * 0.45); g.lineTo(r * 0.09, -ry * 0.2); g.lineTo(0, ry * 0.02); g.lineTo(-r * 0.09, -ry * 0.2); g.closePath(); g.fill(); }
    if (el === 27) { g.strokeStyle = '#c8302a'; g.lineWidth = r * 0.22; g.beginPath(); g.moveTo(-rx, -ry * 0.6); g.lineTo(rx, ry * 0.7); g.stroke(); g.fillStyle = '#8a4a1a'; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(-rx * 0.8 + k * rx * 0.22, -ry * 0.75 + k * ry * 0.12 + Math.sin(k) * 2, r * 0.05, 0, 7); g.fill(); } }
    g.restore();
  };
})();