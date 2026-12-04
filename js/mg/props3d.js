'use strict';
// Realistic obstacle props for the arena layouts: shaded cylinders and boxes, textures, real flames.
// Each prop keeps the same footprint as before (pillars: circle r at x,y; bumpers: r, squash k; sliders: w × h).
(() => {
  if (!MG.layoutArt) return;
  const A = MG.layoutArt, L = MG.layout, T = () => L.t || 0;
  const H = (g, x0, x1, st) => { const q = g.createLinearGradient(x0, 0, x1, 0); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const V = (g, y0, y1, st) => { const q = g.createLinearGradient(0, y0, 0, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const RG = (g, x, y, r0, r1, st, ox = 0, oy = 0) => { const q = g.createRadialGradient(x + ox, y + oy, r0, x, y, r1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const shade = (dk, md, lt) => [[0, dk], [0.22, md], [0.38, lt], [0.6, md], [1, dk]];
  // soft contact shadow, slightly offset to the lower right (light from upper left)
  const shadow = (g, x, y, rx, ry = rx * 0.38, a = 0.35) => { g.save(); g.fillStyle = RG(g, x + rx * 0.18, y + ry * 0.35, 0, rx * 1.15, [[0, `rgba(0,0,0,${a})`], [0.6, `rgba(0,0,0,${a * 0.55})`], [1, 'rgba(0,0,0,0)']]); g.beginPath(); g.ellipse(x + rx * 0.18, y + ry * 0.35, rx * 1.15, ry * 1.15, 0, 0, 7); g.fill(); g.restore(); };
  // a vertical cylinder standing on (x, yb): radius rw, height h, ellipse squash e
  const cyl = (g, x, yb, rw, h, [dk, md, lt], top, e = 0.32) => { const yt = yb - h;
    g.fillStyle = H(g, x - rw, x + rw, shade(dk, md, lt)); g.beginPath(); g.moveTo(x - rw, yt); g.lineTo(x - rw, yb); g.ellipse(x, yb, rw, rw * e, 0, Math.PI, 0, true); g.lineTo(x + rw, yt); g.closePath(); g.fill();
    if (top) { g.fillStyle = top; g.beginPath(); g.ellipse(x, yt, rw, rw * e, 0, 0, 7); g.fill(); } };
  const ring = (g, x, y, rw, e, col, w = 2) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, rw, rw * e, 0, 0, Math.PI); g.stroke(); };
  // a box in 3/4 view: front face (w × h) + a lighter top face of depth d
  const box = (g, x, yb, w, h, d, front, topc, edge = 'rgba(0,0,0,0.35)') => { const x0 = x - w / 2, yt = yb - h;
    g.fillStyle = topc; g.beginPath(); g.moveTo(x0, yt); g.lineTo(x0 + d * 0.35, yt - d); g.lineTo(x0 + w + d * 0.35, yt - d); g.lineTo(x0 + w, yt); g.closePath(); g.fill();
    g.fillStyle = front; g.fillRect(x0, yt, w, h); g.strokeStyle = edge; g.lineWidth = 1.5; g.strokeRect(x0, yt, w, h);
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.moveTo(x0 + w, yt); g.lineTo(x0 + w + d * 0.35, yt - d); g.lineTo(x0 + w + d * 0.35, yb - d); g.lineTo(x0 + w, yb); g.closePath(); g.fill(); };
  const spec = (g, x, y, rx, ry, a = 0.55, rot = -0.5) => { g.fillStyle = RG(g, x, y, 0, Math.max(rx, ry), [[0, `rgba(255,255,255,${a})`], [1, 'rgba(255,255,255,0)']]); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
  const hash = (x, y, k) => { const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
  // ---- a living flame: layered tongues, a hot core, glow, rising embers and a light pool on the ground
  const flame = (g, x, y, s, t, seed = 0, pool = null) => {
    if (pool) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = RG(g, pool.x, pool.y, 0, s * 4.2, [[0, 'rgba(255,150,60,0.28)'], [0.5, 'rgba(255,110,30,0.1)'], [1, 'rgba(255,90,20,0)']]); g.beginPath(); g.ellipse(pool.x, pool.y, s * 4.2, s * 1.8, 0, 0, 7); g.fill(); g.restore(); }
    g.save(); g.globalCompositeOperation = 'lighter';
    const fl = 0.85 + 0.15 * Math.sin(t * 13 + seed) + 0.08 * Math.sin(t * 29 + seed * 2);
    g.fillStyle = RG(g, x, y - s * 0.9, 0, s * 2.6 * fl, [[0, 'rgba(255,200,90,0.55)'], [0.4, 'rgba(255,120,30,0.22)'], [1, 'rgba(255,60,10,0)']]); g.beginPath(); g.arc(x, y - s * 0.9, s * 2.6 * fl, 0, 7); g.fill();
    const tongue = (dx, hgt, wid, ph, cols) => { const sw = Math.sin(t * 9 + ph) * wid * 0.35, tip = y - hgt * (0.9 + 0.12 * Math.sin(t * 11 + ph * 1.7));
      g.fillStyle = V(g, tip, y, cols); g.beginPath(); g.moveTo(x + dx - wid, y); g.bezierCurveTo(x + dx - wid * 1.1, y - hgt * 0.45, x + dx + sw - wid * 0.35, y - hgt * 0.7, x + dx + sw * 1.6, tip);
      g.bezierCurveTo(x + dx + sw + wid * 0.35, y - hgt * 0.7, x + dx + wid * 1.1, y - hgt * 0.45, x + dx + wid, y); g.closePath(); g.fill(); };
    const outer = [[0, 'rgba(255,60,10,0)'], [0.25, 'rgba(255,70,15,0.75)'], [0.7, 'rgba(255,120,20,0.9)'], [1, 'rgba(200,40,10,0.6)']];
    const mid = [[0, 'rgba(255,140,30,0)'], [0.3, 'rgba(255,160,40,0.9)'], [1, 'rgba(255,110,20,0.9)']];
    const core = [[0, 'rgba(255,240,180,0)'], [0.35, 'rgba(255,245,200,0.95)'], [1, 'rgba(255,220,120,0.95)']];
    tongue(-s * 0.45, s * 1.5 * fl, s * 0.45, seed + 1, outer); tongue(s * 0.45, s * 1.6 * fl, s * 0.45, seed + 2.3, outer);
    tongue(0, s * 2.3 * fl, s * 0.7, seed, outer); tongue(0, s * 1.75 * fl, s * 0.5, seed + 0.7, mid); tongue(0, s * 1.05 * fl, s * 0.3, seed + 1.4, core);
    for (let k = 0; k < 6; k++) { const life = (t * 0.9 + k / 6 + seed * 0.13) % 1, ex = x + Math.sin(k * 2.3 + t * 2 + seed) * s * 0.9 * life, ey = y - s * 1.2 - life * s * 4.2;
      g.fillStyle = `rgba(255,${180 - life * 100 | 0},60,${(1 - life) * 0.9})`; g.beginPath(); g.arc(ex, ey, Math.max(0.6, 2.2 * (1 - life)), 0, 7); g.fill(); }
    g.restore();
    g.save(); g.globalAlpha = 0.18; g.fillStyle = 'rgba(60,50,50,1)'; for (let k = 0; k < 3; k++) { const life = (t * 0.35 + k / 3 + seed * 0.2) % 1; g.globalAlpha = 0.16 * (1 - life); g.beginPath(); g.arc(x + Math.sin(t + k * 2) * s * 0.6, y - s * 2.6 - life * s * 4, s * (0.5 + life * 1.1), 0, 7); g.fill(); } g.restore();
  };
  // ================================================================ PILLARS (static)
  Object.assign(A.P, {
    brazier(g, o) { const { x, y } = o, r = o.r, t = T(), sd = (x * 0.37 + y * 0.11) % 6;
      shadow(g, x, y, r * 0.95);
      // plinth, fluted stone column, capital
      box(g, x, y, r * 1.5, r * 0.32, r * 0.22, V(g, y - r * 0.32, y, [[0, '#b8b0a0'], [1, '#6e665a']]), '#cfc7b6');
      cyl(g, x, y - r * 0.32, r * 0.52, r * 1.45, ['#4e483f', '#9a9284', '#d6cfbf'], null, 0.3);
      g.save(); g.beginPath(); g.rect(x - r * 0.52, y - r * 1.77, r * 1.04, r * 1.45); g.clip();
      for (let k = -2; k <= 2; k++) { const fx = x + k * r * 0.19; g.strokeStyle = 'rgba(40,35,30,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(fx, y - r * 1.77); g.lineTo(fx, y - r * 0.32); g.stroke(); g.strokeStyle = 'rgba(255,250,235,0.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(fx + 2, y - r * 1.77); g.lineTo(fx + 2, y - r * 0.32); g.stroke(); }
      for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(40,30,20,${0.08 + hash(x, y, k) * 0.12})`; g.beginPath(); g.arc(x + (hash(x, y, k + 9) - 0.5) * r * 0.9, y - r * (0.5 + hash(y, x, k) * 1.2), 1 + hash(x, k, y) * 2.5, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(70,110,50,0.35)'; g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.4, r * 0.3, r * 0.12, 0.2, 0, 7); g.fill(); g.restore();
      box(g, x, y - r * 1.77, r * 1.25, r * 0.22, r * 0.2, V(g, y - r * 2, y - r * 1.77, [[0, '#ddd5c4'], [1, '#8a8274']]), '#e8e0cf');
      // iron fire bowl with a glowing rim of coals
      const by = y - r * 2.15; g.fillStyle = H(g, x - r * 0.75, x + r * 0.75, shade('#1a1816', '#3a3632', '#6a645c')); g.beginPath(); g.moveTo(x - r * 0.78, by); g.quadraticCurveTo(x - r * 0.7, by + r * 0.45, x, by + r * 0.42); g.quadraticCurveTo(x + r * 0.7, by + r * 0.45, x + r * 0.78, by); g.closePath(); g.fill();
      for (const dx of [-0.45, 0, 0.45]) { g.fillStyle = '#8a8070'; g.beginPath(); g.arc(x + dx * r, by + r * 0.2, 1.8, 0, 7); g.fill(); }
      g.fillStyle = RG(g, x, by, 0, r * 0.8, [[0, '#fff0a0'], [0.35, '#ff9a2a'], [0.75, '#a8300a'], [1, '#3a1008']]); g.beginPath(); g.ellipse(x, by, r * 0.76, r * 0.2, 0, 0, 7); g.fill();
      g.strokeStyle = '#7a7268'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, by, r * 0.78, r * 0.21, 0, 0, 7); g.stroke();
      flame(g, x, by + 1, r * 0.6, t, sd, { x, y: y + 4 });
      // warm firelight on the column's left
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = V(g, by, y, [[0, 'rgba(255,140,50,0.22)'], [1, 'rgba(255,140,50,0)']]); g.fillRect(x - r * 0.52, by, r * 1.04, y - by - r * 0.3); g.restore(); },
    stump(g, o) { const { x, y } = o, r = o.r; shadow(g, x, y, r);
      for (const [a, l] of [[2.6, 1.15], [0.5, 1.1], [1.6, 0.9]]) { g.fillStyle = H(g, x - r, x + r, shade('#3a2414', '#6a4426', '#8a5c34')); g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.12, r * 0.32 * l, r * 0.14, a * 0.3, 0, 7); g.fill(); }
      cyl(g, x, y, r * 0.85, r * 0.75, ['#2e1c10', '#6a4426', '#94683e'], null, 0.42);
      g.save(); g.beginPath(); g.rect(x - r * 0.85, y - r * 0.75, r * 1.7, r * 0.75 + r * 0.36); g.clip(); g.strokeStyle = 'rgba(25,14,6,0.55)'; g.lineWidth = 1.6; for (let k = 0; k < 9; k++) { const bx = x - r * 0.78 + k * r * 0.195 + hash(x, k, 1) * 4; g.beginPath(); g.moveTo(bx, y - r * 0.75); g.bezierCurveTo(bx + 3, y - r * 0.5, bx - 3, y - r * 0.2, bx + 1, y + r * 0.3); g.stroke(); } g.restore();
      g.fillStyle = RG(g, x, y - r * 0.75, 0, r * 0.85, [[0, '#e8c690'], [0.7, '#c8985a'], [1, '#8a5c30']]); g.beginPath(); g.ellipse(x, y - r * 0.75, r * 0.85, r * 0.36, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(120,70,30,0.55)'; g.lineWidth = 1.2; for (let k = 1; k <= 4; k++) { g.beginPath(); g.ellipse(x + 2, y - r * 0.75, r * 0.19 * k, r * 0.08 * k, 0, 0, 7); g.stroke(); }
      g.strokeStyle = 'rgba(60,30,10,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 2, y - r * 0.75); g.lineTo(x + r * 0.55, y - r * 0.85); g.stroke();
      g.strokeStyle = '#3a2414'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - r * 0.75, r * 0.85, r * 0.36, 0, 0, 7); g.stroke(); },
    hay(g, o) { const { x, y } = o, r = o.r; shadow(g, x, y, r * 1.1);
      // a round bale lying on its side
      const R = r * 0.78, cx = x, cy = y - R; g.fillStyle = V(g, cy - R, cy + R, [[0, '#f4d98a'], [0.45, '#d8b052'], [1, '#8a6a22']]); g.beginPath(); g.moveTo(cx - r * 0.9, cy - R); g.lineTo(cx + r * 0.55, cy - R); g.lineTo(cx + r * 0.55, cy + R); g.lineTo(cx - r * 0.9, cy + R); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(120,85,20,0.45)'; g.lineWidth = 1; for (let k = 0; k < 26; k++) { const yy = cy - R + hash(x, k, 2) * R * 2, xx = cx - r * 0.9 + hash(y, k, 3) * r * 1.4; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 9, yy + (hash(k, x, y) - 0.5) * 3); g.stroke(); }
      for (const dx of [-0.45, 0.1]) { g.fillStyle = 'rgba(200,60,40,0.85)'; g.fillRect(cx + dx * r, cy - R, 3, R * 2); }
      g.fillStyle = RG(g, cx + r * 0.55, cy, 0, R, [[0, '#c89a40'], [0.5, '#e8c46a'], [1, '#a07a2a']]); g.beginPath(); g.ellipse(cx + r * 0.55, cy, R * 0.42, R, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(110,75,20,0.5)'; g.lineWidth = 1.2; for (let k = 1; k <= 4; k++) { g.beginPath(); g.ellipse(cx + r * 0.55, cy, R * 0.1 * k, R * 0.24 * k, 0, 0, 7); g.stroke(); }
      for (let k = 0; k < 8; k++) { g.strokeStyle = 'rgba(240,210,120,0.8)'; g.lineWidth = 1; const a = k * 0.8; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.6, cy - R + 2); g.lineTo(cx + Math.cos(a) * r * 0.6 + 4, cy - R - 5); g.stroke(); } },
    sandcastle(g, o) { const { x, y } = o, r = o.r; shadow(g, x, y, r * 1.1);
      const sand = (g2, y0, y1) => V(g2, y0, y1, [[0, '#f4dca0'], [1, '#b8955a']]);
      box(g, x, y, r * 1.9, r * 0.9, r * 0.35, sand(g, y - r * 0.9, y), '#f8e6b4');
      for (const dx of [-0.72, 0.72]) { cyl(g, x + dx * r, y - r * 0.2, r * 0.3, r * 1.25, ['#a8854a', '#e0c486', '#f8e6b8'], '#f4dca4', 0.35); for (let k = -1; k <= 1; k++) { g.fillStyle = '#e8cc90'; g.fillRect(x + dx * r + k * r * 0.18 - 3, y - r * 1.55, 6, 7); } }
      cyl(g, x, y - r * 0.5, r * 0.38, r * 1.35, ['#a8854a', '#e0c486', '#f8e6b8'], '#f4dca4', 0.35);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(120,90,40,${0.25 + hash(x, k, 5) * 0.3})`; g.fillRect(x - r * 0.95 + hash(k, y, 6) * r * 1.9, y - r * 1.8 + hash(y, k, 7) * r * 1.8, 1.4, 1.4); }
      g.fillStyle = '#5a4020'; g.beginPath(); g.arc(x, y - r * 0.18, r * 0.2, Math.PI, 0); g.lineTo(x + r * 0.2, y); g.lineTo(x - r * 0.2, y); g.fill();
      g.strokeStyle = '#6a6a6a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y - r * 1.85); g.lineTo(x, y - r * 2.5); g.stroke();
      const wv = Math.sin(T() * 5 + x) * 3; g.fillStyle = V(g, y - r * 2.5, y - r * 2.2, [[0, '#ff5a4a'], [1, '#c81a1a']]); g.beginPath(); g.moveTo(x, y - r * 2.5); g.quadraticCurveTo(x + 9, y - r * 2.45 + wv, x + 17, y - r * 2.38); g.lineTo(x, y - r * 2.22); g.fill();
      g.fillStyle = 'rgba(250,250,250,0.9)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x - r * 0.9 + k * r * 0.8, y + 2, 3, 1.6, 0, 0, 7); g.fill(); } },
    hydrant(g, o) { const { x, y } = o, r = o.r; shadow(g, x, y, r * 0.75);
      const red = ['#6a0a0a', '#c81e1e', '#ff7a6a'];
      cyl(g, x, y, r * 0.55, r * 0.18, ['#5a0808', '#a81818', '#e85a4a'], '#c82020', 0.35);
      cyl(g, x, y - r * 0.18, r * 0.42, r * 1.05, red, null, 0.35);
      cyl(g, x, y - r * 1.2, r * 0.5, r * 0.14, ['#5a0808', '#b01a1a', '#ff8a7a'], null, 0.35);
      g.fillStyle = RG(g, x, y - r * 1.34, 0, r * 0.48, [[0, '#ff9a8a'], [0.5, '#c81e1e'], [1, '#5a0808']], -r * 0.15, -r * 0.2); g.beginPath(); g.ellipse(x, y - r * 1.34, r * 0.46, r * 0.42, 0, Math.PI, 0); g.closePath(); g.fill();
      cyl(g, x, y - r * 1.62, r * 0.12, r * 0.14, ['#6a6a6a', '#b8b8b8', '#ffffff'], '#d8d8d8', 0.4);
      for (const d of [-1, 1]) { g.fillStyle = H(g, x + d * r * 0.42, x + d * r * 0.75, [[0, '#8a1010'], [0.5, '#e84a3a'], [1, '#6a0a0a']]); g.fillRect(Math.min(x + d * r * 0.4, x + d * r * 0.72), y - r * 0.9, r * 0.32, r * 0.3); g.fillStyle = H(g, x + d * r * 0.7, x + d * r * 0.8, [[0, '#b8b8b8'], [1, '#6a6a6a']]); g.beginPath(); g.ellipse(x + d * r * 0.74, y - r * 0.75, r * 0.07, r * 0.17, 0, 0, 7); g.fill(); }
      g.fillStyle = H(g, x - r * 0.2, x + r * 0.2, [[0, '#8a1010'], [0.5, '#f05a4a'], [1, '#6a0a0a']]); g.beginPath(); g.ellipse(x, y - r * 0.7, r * 0.2, r * 0.2, 0, 0, 7); g.fill(); g.fillStyle = '#b8b8b8'; g.beginPath(); g.arc(x, y - r * 0.7, r * 0.09, 0, 7); g.fill();
      for (const a of [0.6, 1.6, 2.5]) { g.fillStyle = '#e8d8c8'; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.45, y - r * 0.12 + Math.sin(a) * r * 0.08, 1.8, 0, 7); g.fill(); }
      spec(g, x - r * 0.16, y - r * 0.8, r * 0.07, r * 0.4, 0.5, 0); },
    jar(g, o) { const { x, y } = o, r = o.r; shadow(g, x, y, r * 0.85, r * 0.3, 0.25);
      const rw = r * 0.7, h = r * 1.55;
      g.fillStyle = H(g, x - rw, x + rw, [[0, 'rgba(120,10,30,0.95)'], [0.3, 'rgba(220,40,70,0.95)'], [0.55, 'rgba(180,20,50,0.95)'], [1, 'rgba(90,5,20,0.95)']]); g.beginPath(); g.moveTo(x - rw + 2, y - h * 0.72); g.lineTo(x - rw + 2, y); g.ellipse(x, y, rw - 2, (rw - 2) * 0.32, 0, Math.PI, 0, true); g.lineTo(x + rw - 2, y - h * 0.72); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,120,150,0.6)'; g.beginPath(); g.ellipse(x, y - h * 0.72, rw - 2, (rw - 2) * 0.32, 0, 0, 7); g.fill();
      for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,200,210,0.5)'; g.beginPath(); g.arc(x - rw * 0.5 + hash(x, k, 1) * rw, y - h * (0.1 + hash(k, y, 2) * 0.55), 1.5 + hash(y, k, 3) * 2, 0, 7); g.fill(); }
      g.fillStyle = H(g, x - rw, x + rw, [[0, 'rgba(200,230,255,0.35)'], [0.25, 'rgba(255,255,255,0.12)'], [0.75, 'rgba(255,255,255,0.05)'], [1, 'rgba(200,230,255,0.4)']]); g.beginPath(); g.moveTo(x - rw, y - h); g.lineTo(x - rw, y); g.ellipse(x, y, rw, rw * 0.32, 0, Math.PI, 0, true); g.lineTo(x + rw, y - h); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(230,245,255,0.75)'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x - rw * 0.7, y - h * 0.92, rw * 0.13, h * 0.8); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + rw * 0.45, y - h * 0.85, rw * 0.08, h * 0.6);
      g.fillStyle = V(g, y - h * 0.55, y - h * 0.25, [[0, '#fff8e0'], [1, '#e8dcc0']]); g.fillRect(x - rw * 0.55, y - h * 0.55, rw * 1.1, h * 0.3); g.fillStyle = '#a8202e'; g.font = `bold ${Math.round(r * 0.28)}px serif`; g.textAlign = 'center'; g.fillText('JAM', x, y - h * 0.34);
      cyl(g, x, y - h, rw * 1.05, r * 0.3, ['#6a6a72', '#c8c8d0', '#ffffff'], RG(g, x, y - h - r * 0.3, 0, rw, [[0, '#ffffff'], [1, '#9a9aa4']], -rw * 0.3, -2), 0.32);
      g.strokeStyle = 'rgba(60,60,70,0.4)'; g.lineWidth = 1; for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(x + k * rw * 0.16, y - h - r * 0.28); g.lineTo(x + k * rw * 0.16, y - h + 2); g.stroke(); } },
    lantern(g, o) { const { x, y } = o, r = o.r, t = T();
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = RG(g, x, y, 0, r * 2.4, [[0, 'rgba(255,210,130,0.28)'], [1, 'rgba(255,200,120,0)']]); g.beginPath(); g.ellipse(x, y, r * 2.4, r * 0.95, 0, 0, 7); g.fill(); g.restore();
      shadow(g, x, y, r * 0.55);
      cyl(g, x, y, r * 0.42, r * 0.22, ['#141418', '#3a3a44', '#6a6a78'], '#2a2a32', 0.35);
      cyl(g, x, y - r * 0.22, r * 0.11, r * 1.95, ['#101014', '#3a3a44', '#7a7a88'], null, 0.35);
      const ly = y - r * 2.6, fl = 0.92 + Math.sin(t * 17 + x) * 0.05 + Math.sin(t * 7) * 0.03;
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = RG(g, x, ly, 0, r * 1.9 * fl, [[0, 'rgba(255,220,140,0.6)'], [0.4, 'rgba(255,190,90,0.22)'], [1, 'rgba(255,170,60,0)']]); g.beginPath(); g.arc(x, ly, r * 1.9 * fl, 0, 7); g.fill(); g.restore();
      g.fillStyle = RG(g, x, ly, 0, r * 0.5, [[0, '#fffbe0'], [0.5, '#ffd88a'], [1, '#e8902a']]); g.beginPath(); g.moveTo(x - r * 0.32, ly - r * 0.45); g.lineTo(x + r * 0.32, ly - r * 0.45); g.lineTo(x + r * 0.4, ly + r * 0.38); g.lineTo(x - r * 0.4, ly + r * 0.38); g.closePath(); g.fill();
      g.strokeStyle = '#1a1a20'; g.lineWidth = 2.2; g.stroke(); g.beginPath(); g.moveTo(x, ly - r * 0.45); g.lineTo(x, ly + r * 0.38); g.stroke();
      g.fillStyle = V(g, ly - r * 0.8, ly - r * 0.45, [[0, '#4a4a56'], [1, '#141418']]); g.beginPath(); g.moveTo(x - r * 0.5, ly - r * 0.45); g.lineTo(x, ly - r * 0.85); g.lineTo(x + r * 0.5, ly - r * 0.45); g.closePath(); g.fill();
      g.fillStyle = '#1a1a20'; g.fillRect(x - r * 0.45, ly + r * 0.36, r * 0.9, r * 0.12); g.beginPath(); g.arc(x, ly - r * 0.9, r * 0.08, 0, 7); g.fill();
      for (let k = 0; k < 3; k++) { const a = t * (1.5 + k * 0.4) + k * 2, rr = r * (0.7 + k * 0.15); g.fillStyle = 'rgba(255,240,180,0.7)'; g.beginPath(); g.arc(x + Math.cos(a) * rr, ly + Math.sin(a * 1.3) * rr * 0.5, 1.4, 0, 7); g.fill(); } },
    tomb(g, o) { const { x, y } = o, r = o.r; shadow(g, x, y, r * 0.95);
      g.fillStyle = V(g, y - r * 0.2, y + r * 0.1, [[0, '#6a8a3a'], [1, '#3a5a1a']]); g.beginPath(); g.ellipse(x, y, r * 0.95, r * 0.28, 0, 0, 7); g.fill();
      const w = r * 1.25, h = r * 1.6, x0 = x - w / 2, yt = y - h;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(x0 + w, y); g.lineTo(x0 + w + 6, y - 5); g.lineTo(x0 + w + 6, yt + w / 2 - 4); g.lineTo(x0 + w, yt + w / 2); g.fill();
      g.fillStyle = H(g, x0, x0 + w, [[0, '#5a5a62'], [0.3, '#b8b8c0'], [0.7, '#8a8a92'], [1, '#4a4a52']]); g.beginPath(); g.moveTo(x0, y); g.lineTo(x0, yt + w / 2); g.arc(x, yt + w / 2, w / 2, Math.PI, 0); g.lineTo(x0 + w, y); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(30,30,36,0.6)'; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle = 'rgba(40,40,46,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, yt + h * 0.18); g.lineTo(x, yt + h * 0.62); g.moveTo(x - w * 0.22, yt + h * 0.32); g.lineTo(x + w * 0.22, yt + h * 0.32); g.stroke();
      g.strokeStyle = 'rgba(230,230,240,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 1.5, yt + h * 0.18); g.lineTo(x + 1.5, yt + h * 0.62); g.stroke();
      g.strokeStyle = 'rgba(30,30,36,0.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0 + w * 0.75, yt + h * 0.2); g.lineTo(x0 + w * 0.68, yt + h * 0.42); g.lineTo(x0 + w * 0.8, yt + h * 0.55); g.stroke();
      for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(80,120,50,${0.5 + hash(x, k, 2) * 0.4})`; g.beginPath(); g.arc(x0 + hash(k, x, 3) * w, y - hash(y, k, 4) * h * 0.25, 2 + hash(x, y, k) * 3, 0, 7); g.fill(); }
      for (let k = 0; k < 6; k++) { g.strokeStyle = '#4a7a2a'; g.lineWidth = 1.5; const gx = x0 - 4 + k * w * 0.25; g.beginPath(); g.moveTo(gx, y + 2); g.lineTo(gx - 2, y - 7); g.moveTo(gx + 3, y + 2); g.lineTo(gx + 5, y - 6); g.stroke(); } },
    speaker(g, o) { const { x, y } = o, r = o.r, t = T(), beat = Math.max(0, Math.sin(t * 12)) ** 4;
      shadow(g, x, y, r * 0.95);
      box(g, x, y, r * 1.6, r * 2.1, r * 0.35, V(g, y - r * 2.1, y, [[0, '#2a2a32'], [1, '#121216']]), '#3a3a44');
      g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1; g.strokeRect(x - r * 0.72, y - r * 2.02, r * 1.44, r * 1.94);
      const cone = (cy, cr) => { const k = 1 + beat * 0.06; g.fillStyle = '#0a0a0c'; g.beginPath(); g.arc(x, cy, cr * 1.08, 0, 7); g.fill(); g.fillStyle = RG(g, x, cy, 0, cr * k, [[0, '#5a5a66'], [0.35, '#1a1a20'], [0.8, '#2e2e36'], [1, '#0e0e12']], -cr * 0.2, -cr * 0.25); g.beginPath(); g.arc(x, cy, cr * k, 0, 7); g.fill(); g.fillStyle = RG(g, x, cy, 0, cr * 0.3, [[0, '#8a8a96'], [1, '#26262c']], -cr * 0.08, -cr * 0.1); g.beginPath(); g.arc(x, cy, cr * 0.3, 0, 7); g.fill(); g.strokeStyle = 'rgba(160,160,180,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, cy, cr * 1.04, 0, 7); g.stroke(); };
      cone(y - r * 1.55, r * 0.3); cone(y - r * 0.68, r * 0.55);
      g.fillStyle = `rgba(80,255,200,${0.5 + beat * 0.5})`; g.beginPath(); g.arc(x + r * 0.58, y - r * 1.95, 2.2, 0, 7); g.fill(); },
    cone(g, o) { const { x, y } = o, r = o.r; shadow(g, x, y, r * 0.85);
      g.fillStyle = V(g, y - r * 0.18, y, [[0, '#ff8a3a'], [1, '#b8400a']]); g.beginPath(); g.moveTo(x - r * 0.85, y - r * 0.12); g.lineTo(x + r * 0.85, y - r * 0.12); g.lineTo(x + r * 0.95, y); g.lineTo(x - r * 0.95, y); g.closePath(); g.fill(); g.fillStyle = '#ff9a4a'; g.beginPath(); g.ellipse(x, y - r * 0.14, r * 0.85, r * 0.22, 0, 0, 7); g.fill();
      const tip = y - r * 2.05, bw = r * 0.62;
      g.fillStyle = H(g, x - bw, x + bw, shade('#a8380a', '#ff6a1a', '#ffb070')); g.beginPath(); g.moveTo(x - bw, y - r * 0.15); g.ellipse(x, y - r * 0.15, bw, bw * 0.3, 0, Math.PI, 0, true); g.lineTo(x + r * 0.08, tip); g.lineTo(x - r * 0.08, tip); g.closePath(); g.fill();
      for (const [q0, q1] of [[0.35, 0.5], [0.62, 0.74]]) { const ya = y - r * 0.15 - (tip - y + r * 0.15) * -q0, yb2 = y - r * 0.15 - (tip - y + r * 0.15) * -q1, wa = bw * (1 - q0) + r * 0.08 * q0, wb = bw * (1 - q1) + r * 0.08 * q1;
        g.fillStyle = H(g, x - wa, x + wa, shade('#9a9aa0', '#e8e8ee', '#ffffff')); g.beginPath(); g.moveTo(x - wa, ya); g.ellipse(x, ya, wa, wa * 0.3, 0, Math.PI, 0, true); g.lineTo(x + wb, yb2); g.ellipse(x, yb2, wb, wb * 0.3, 0, 0, Math.PI); g.closePath(); g.fill(); }
      g.fillStyle = '#7a2a08'; g.beginPath(); g.ellipse(x, tip, r * 0.08, r * 0.03, 0, 0, 7); g.fill(); spec(g, x - bw * 0.35, y - r * 1.0, r * 0.06, r * 0.5, 0.35, 0.15); },
    statue(g, o) { const { x, y } = o, r = o.r; shadow(g, x, y, r);
      const marble = (y0, y1) => V(g, y0, y1, [[0, '#ffffff'], [1, '#b8b0a8']]);
      box(g, x, y, r * 1.7, r * 0.3, r * 0.28, marble(y - r * 0.3, y), '#f4f0ea');
      box(g, x, y - r * 0.3, r * 1.3, r * 0.75, r * 0.24, H(g, x - r * 0.65, x + r * 0.65, [[0, '#a8a098'], [0.35, '#f8f4ee'], [1, '#8a8278']]), '#ffffff');
      g.strokeStyle = 'rgba(140,130,120,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - r * 0.4, y - r * 1.0); g.bezierCurveTo(x - r * 0.1, y - r * 0.8, x + r * 0.1, y - r * 0.6, x + r * 0.45, y - r * 0.45); g.stroke();
      box(g, x, y - r * 1.05, r * 1.5, r * 0.18, r * 0.26, marble(y - r * 1.23, y - r * 1.05), '#ffffff');
      g.fillStyle = H(g, x - r * 0.4, x + r * 0.4, [[0, '#9a9288'], [0.35, '#fffcf6'], [1, '#8a8278']]); g.beginPath(); g.moveTo(x - r * 0.42, y - r * 1.25); g.quadraticCurveTo(x - r * 0.45, y - r * 1.6, x - r * 0.15, y - r * 1.7); g.lineTo(x + r * 0.15, y - r * 1.7); g.quadraticCurveTo(x + r * 0.45, y - r * 1.6, x + r * 0.42, y - r * 1.25); g.closePath(); g.fill();
      g.fillStyle = RG(g, x, y - r * 2.0, 0, r * 0.36, [[0, '#ffffff'], [0.6, '#e8e2da'], [1, '#9a9288']], -r * 0.12, -r * 0.14); g.beginPath(); g.arc(x, y - r * 2.0, r * 0.34, 0, 7); g.fill();
      g.fillStyle = 'rgba(120,110,100,0.45)'; g.beginPath(); g.ellipse(x + r * 0.12, y - r * 2.0, r * 0.06, r * 0.1, 0, 0, 7); g.fill(); },
    bucket(g, o) { const { x, y } = o, r = o.r, c = [['#7a0a14', '#e8323e', '#ff8a90'], ['#0a2a7a', '#3a8aff', '#9ac8ff'], ['#7a5a00', '#ffd02a', '#fff09a'], ['#0a5a1a', '#3ac85a', '#9af0aa']][Math.floor(Math.abs(o.x)) % 4];
      shadow(g, x, y, r * 0.8);
      g.fillStyle = RG(g, x + r * 0.5, y + 2, 0, r * 0.6, [[0, c[1]], [1, c[1] + '00']]); g.beginPath(); g.ellipse(x + r * 0.55, y + 2, r * 0.55, r * 0.18, 0, 0, 7); g.fill();
      const tw = r * 0.78, bw = r * 0.62, h = r * 1.35;
      g.fillStyle = H(g, x - tw, x + tw, shade('#5a5e68', '#b8bcc6', '#ffffff')); g.beginPath(); g.moveTo(x - tw, y - h); g.lineTo(x - bw, y); g.ellipse(x, y, bw, bw * 0.3, 0, Math.PI, 0, true); g.lineTo(x + tw, y - h); g.closePath(); g.fill();
      for (const q of [0.15, 0.85]) { g.strokeStyle = 'rgba(70,74,84,0.5)'; g.lineWidth = 1.5; g.beginPath(); const w = tw - (tw - bw) * q; g.ellipse(x, y - h + h * q, w, w * 0.3, 0, 0, Math.PI); g.stroke(); }
      g.fillStyle = '#4a4e58'; g.beginPath(); g.ellipse(x, y - h, tw, tw * 0.3, 0, 0, 7); g.fill(); g.fillStyle = RG(g, x, y - h, 0, tw * 0.95, [[0, c[2]], [0.6, c[1]], [1, c[0]]], -tw * 0.3, -2); g.beginPath(); g.ellipse(x, y - h + 1, tw * 0.9, tw * 0.25, 0, 0, 7); g.fill();
      g.fillStyle = H(g, x + r * 0.15, x + r * 0.55, [[0, c[0]], [0.5, c[1]], [1, c[0]]]); g.beginPath(); g.moveTo(x + r * 0.15, y - h + 4); g.quadraticCurveTo(x + r * 0.2, y - h * 0.5, x + r * 0.3, y - h * 0.35); g.arc(x + r * 0.38, y - h * 0.35, r * 0.08, Math.PI, 0, true); g.quadraticCurveTo(x + r * 0.5, y - h * 0.6, x + r * 0.55, y - h + 5); g.closePath(); g.fill();
      g.strokeStyle = '#8a8e98'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - h - 2, tw * 0.95, r * 0.55, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); },
    tree(g, o) { const { x, y } = o, r = o.r; shadow(g, x + r * 0.2, y, r * 1.25, r * 0.45, 0.3);
      g.fillStyle = H(g, x - 8, x + 8, shade('#2a1808', '#6a4422', '#9a6a3a')); g.beginPath(); g.moveTo(x - 9, y + 2); g.quadraticCurveTo(x - 6, y - r * 0.5, x - 5, y - r * 1.2); g.lineTo(x + 5, y - r * 1.2); g.quadraticCurveTo(x + 6, y - r * 0.5, x + 9, y + 2); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(30,15,5,0.5)'; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x - 4 + k * 3, y); g.lineTo(x - 3 + k * 2.5, y - r * 1.1); g.stroke(); }
      const sw = Math.sin(T() * 1.6 + x) * 1.5, blobs = [[-0.55, -1.45, 0.6], [0.55, -1.45, 0.6], [0, -1.25, 0.62], [-0.3, -1.95, 0.6], [0.35, -1.95, 0.58], [0, -2.35, 0.48]];
      for (const [dx, dy, rr] of blobs) { const bx = x + dx * r + sw * (-dy * 0.4), byy = y + dy * r; g.fillStyle = RG(g, bx, byy, 0, rr * r, [[0, '#7ad05a'], [0.55, '#3a9a3a'], [1, '#1a5a22']], -rr * r * 0.35, -rr * r * 0.4); g.beginPath(); g.arc(bx, byy, rr * r, 0, 7); g.fill(); }
      for (let k = 0; k < 22; k++) { const a = hash(x, k, 1) * 6.28, d = Math.sqrt(hash(k, y, 2)) * r * 0.95, lx = x + Math.cos(a) * d + sw, ly = y - r * 1.75 + Math.sin(a) * d * 0.8; g.fillStyle = hash(k, x, 3) > 0.5 ? 'rgba(160,230,110,0.55)' : 'rgba(20,70,25,0.4)'; g.beginPath(); g.ellipse(lx, ly, 3, 1.8, a, 0, 7); g.fill(); } },
  });
  // ================================================================ BUMPERS (bouncy; k = squash)
  const ball = (g, x, y, r) => { g.save(); g.globalCompositeOperation = 'source-atop'; g.restore(); g.fillStyle = RG(g, x, y, r * 0.2, r * 1.05, [[0, 'rgba(0,0,0,0)'], [0.7, 'rgba(0,0,0,0.08)'], [1, 'rgba(0,0,0,0.38)']], -r * 0.3, -r * 0.35); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); spec(g, x - r * 0.38, y - r * 0.42, r * 0.28, r * 0.17, 0.75); };
  Object.assign(A.B, {
    pumpkin(g, o, k) { const { x, y } = o, r = o.r * k, cy = y - r * 0.8; shadow(g, x, y, r);
      for (const [dx, w, l] of [[-0.55, 0.5, 0.75], [0.55, 0.5, 0.75], [-0.25, 0.48, 0.92], [0.25, 0.48, 0.92], [0, 0.45, 1]]) { g.fillStyle = RG(g, x + dx * r, cy, 0, r * 0.85, [[0, '#ffc070'], [0.5, '#f07a1a'], [1, '#a03a06']], -r * 0.2 * l, -r * 0.3); g.beginPath(); g.ellipse(x + dx * r, cy, r * w, r * 0.78, 0, 0, 7); g.fill(); }
      spec(g, x - r * 0.3, cy - r * 0.4, r * 0.18, r * 0.1, 0.5);
      g.fillStyle = H(g, x - 5, x + 5, [[0, '#2a3a10'], [0.5, '#6a7a2a'], [1, '#2a3a10']]); g.beginPath(); g.moveTo(x - 4, cy - r * 0.7); g.quadraticCurveTo(x - 2, cy - r * 1.05, x + 6, cy - r * 1.15); g.lineTo(x + 7, cy - r * 1.02); g.quadraticCurveTo(x + 3, cy - r * 0.9, x + 4, cy - r * 0.7); g.closePath(); g.fill();
      g.strokeStyle = '#4a7a1a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 2, cy - r * 0.85); g.bezierCurveTo(x + r * 0.4, cy - r * 1.1, x + r * 0.5, cy - r * 0.7, x + r * 0.3, cy - r * 0.75); g.stroke(); },
    beachball(g, o, k) { const { x, y } = o, r = o.r * k, cy = y - r * 0.95; shadow(g, x, y, r * 0.9);
      for (let q = 0; q < 6; q++) { g.fillStyle = ['#e8323e', '#f8f8f8', '#2a7aff', '#f8f8f8', '#ffd02a', '#f8f8f8'][q]; g.beginPath(); g.moveTo(x, cy); g.ellipse(x, cy, r, r, 0, q * Math.PI / 3 + L.t * 0.6, (q + 1) * Math.PI / 3 + L.t * 0.6); g.closePath(); g.fill(); }
      g.fillStyle = '#f8f8f8'; g.beginPath(); g.arc(x, cy, r * 0.14, 0, 7); g.fill(); ball(g, x, cy, r); },
    barrel(g, o, k) { const { x, y } = o, r = o.r * k; shadow(g, x, y, r * 0.85);
      cyl(g, x, y, r * 0.75, r * 1.6, ['#5a1a04', '#d8501a', '#ff9a5a'], RG(g, x, y - r * 1.6, 0, r * 0.75, [[0, '#9a9aa4'], [1, '#4a4a54']]), 0.32);
      for (const q of [0.25, 0.75]) { g.fillStyle = H(g, x - r * 0.76, x + r * 0.76, shade('#3a3a40', '#8a8a94', '#e0e0e8')); g.fillRect(x - r * 0.76, y - r * 1.6 * q - 3, r * 1.52, 6); }
      g.fillStyle = '#ffd02a'; g.save(); g.beginPath(); g.rect(x - r * 0.4, y - r * 1.15, r * 0.8, r * 0.55); g.clip(); for (let s = -3; s < 4; s++) { g.fillStyle = s % 2 ? '#1a1a1a' : '#ffd02a'; g.beginPath(); g.moveTo(x + s * 8, y - r * 1.15); g.lineTo(x + s * 8 + 8, y - r * 1.15); g.lineTo(x + s * 8 - 8, y - r * 0.6); g.lineTo(x + s * 8 - 16, y - r * 0.6); g.fill(); } g.restore();
      g.strokeStyle = '#3a3a40'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - r * 1.6, r * 0.75, r * 0.24, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x + r * 0.3, y - r * 1.6, 3, 0, 7); g.stroke(); },
    jelly(g, o, k) { const { x, y } = o, r = o.r * k, w = 1 + Math.sin(L.t * 9) * 0.05; shadow(g, x, y, r * 0.95, r * 0.3, 0.25);
      g.fillStyle = 'rgba(255,60,110,0.25)'; g.beginPath(); g.ellipse(x, y, r * w * 1.05, r * 0.28, 0, 0, 7); g.fill();
      g.fillStyle = V(g, y - r * 1.55, y, [[0, 'rgba(255,150,180,0.88)'], [0.6, 'rgba(230,40,90,0.85)'], [1, 'rgba(160,10,50,0.9)']]); g.beginPath(); g.moveTo(x - r * w, y); g.bezierCurveTo(x - r * w * 1.05, y - r * 0.9, x - r * 0.7 / w, y - r * 1.55, x, y - r * 1.5); g.bezierCurveTo(x + r * 0.7 / w, y - r * 1.55, x + r * w * 1.05, y - r * 0.9, x + r * w, y); g.closePath(); g.fill();
      for (let q = 0; q < 4; q++) { g.strokeStyle = 'rgba(140,0,40,0.25)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - r * 0.6 + q * r * 0.4, y - r * 0.05); g.quadraticCurveTo(x - r * 0.55 + q * r * 0.37, y - r * 0.8, x - r * 0.3 + q * r * 0.2, y - r * 1.35); g.stroke(); }
      spec(g, x - r * 0.4, y - r * 1.0, r * 0.12, r * 0.35, 0.75, 0.2); spec(g, x + r * 0.45, y - r * 0.5, r * 0.06, r * 0.18, 0.4, 0.2);
      g.fillStyle = RG(g, x, y - r * 1.62, 0, 7, [[0, '#ff8a8a'], [1, '#a80a1a']], -2, -2); g.beginPath(); g.arc(x, y - r * 1.6, 6.5, 0, 7); g.fill(); g.strokeStyle = '#3a6a1a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - r * 1.68); g.quadraticCurveTo(x + 4, y - r * 1.9, x + 7, y - r * 1.95); g.stroke(); },
    mushroom(g, o, k) { const { x, y } = o, r = o.r * k; shadow(g, x, y, r * 0.95);
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = RG(g, x, y - r, 0, r * 1.8, [[0, 'rgba(120,210,255,0.3)'], [1, 'rgba(120,210,255,0)']]); g.beginPath(); g.arc(x, y - r, r * 1.8, 0, 7); g.fill(); g.restore();
      g.fillStyle = H(g, x - r * 0.35, x + r * 0.35, shade('#a8a090', '#efe6d4', '#ffffff')); g.beginPath(); g.moveTo(x - r * 0.3, y - r); g.quadraticCurveTo(x - r * 0.4, y - r * 0.3, x - r * 0.38, y); g.lineTo(x + r * 0.38, y); g.quadraticCurveTo(x + r * 0.4, y - r * 0.3, x + r * 0.3, y - r); g.closePath(); g.fill();
      g.fillStyle = '#c8b8a0'; g.beginPath(); g.ellipse(x, y - r * 1.02, r * 0.95, r * 0.22, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(120,100,80,0.5)'; g.lineWidth = 1; for (let q = -6; q <= 6; q++) { g.beginPath(); g.moveTo(x, y - r * 1.02); g.lineTo(x + q * r * 0.15, y - r * 1.02 + r * 0.18 * (1 - Math.abs(q) / 7)); g.stroke(); }
      g.fillStyle = RG(g, x, y - r * 1.15, 0, r * 1.05, [[0, '#c8f4ff'], [0.4, '#5ab8f0'], [1, '#1a4a9a']], -r * 0.3, -r * 0.4); g.beginPath(); g.ellipse(x, y - r * 1.05, r, r * 0.75, 0, Math.PI, 0); g.quadraticCurveTo(x, y - r * 0.92, x - r, y - r * 1.05); g.fill();
      for (const [dx, dy, s] of [[-0.5, -1.35, 0.13], [0.05, -1.62, 0.15], [0.55, -1.32, 0.12], [-0.15, -1.25, 0.08]]) { g.fillStyle = RG(g, x + dx * r, y + dy * r, 0, s * r, [[0, '#ffffff'], [1, '#d8eaf4']], -1, -1); g.beginPath(); g.ellipse(x + dx * r, y + dy * r, s * r, s * r * 0.75, 0, 0, 7); g.fill(); }
      spec(g, x - r * 0.45, y - r * 1.5, r * 0.25, r * 0.1, 0.45, -0.3); },
    discopad(g, o, k) { const { x, y } = o, r = o.r * k, t = L.t, hue = (t * 160 + o.x) % 360; shadow(g, x, y, r * 0.95);
      cyl(g, x, y, r, r * 0.3, ['#1a1a22', '#6a6a78', '#c8c8d4'], null, 0.38);
      g.fillStyle = RG(g, x, y - r * 0.3, 0, r, [[0, `hsl(${hue},100%,85%)`], [0.6, `hsl(${hue},95%,58%)`], [1, `hsl(${(hue + 40) % 360},90%,38%)`]]); g.beginPath(); g.ellipse(x, y - r * 0.3, r * 0.92, r * 0.35, 0, 0, 7); g.fill();
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `hsla(${hue},100%,70%,0.3)`; g.beginPath(); g.ellipse(x, y - r * 0.3, r * 1.4, r * 0.55, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4 + t; g.beginPath(); g.moveTo(x, y - r * 0.3); g.lineTo(x + Math.cos(a) * r * 0.9, y - r * 0.3 + Math.sin(a) * r * 0.33); g.stroke(); } },
    gymball(g, o, k) { const { x, y } = o, r = o.r * k, cy = y - r * 0.95; shadow(g, x, y, r * 0.95);
      g.fillStyle = RG(g, x, cy, 0, r, [[0, '#9ad0ff'], [0.55, '#2a6ae0'], [1, '#0a2a7a']], -r * 0.3, -r * 0.35); g.beginPath(); g.ellipse(x, cy, r, r * (2 - k) * 0.98, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(10,30,90,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, cy, r * 0.35, r * 0.98, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(x, cy, r * 0.98, r * 0.3, 0, 0, 7); g.stroke();
      ball(g, x, cy, r); },
    slime(g, o, k) { const { x, y } = o, r = o.r * k, w = 1 + Math.sin(L.t * 6 + o.x) * 0.07; shadow(g, x, y, r, r * 0.3, 0.25);
      g.fillStyle = 'rgba(90,200,60,0.3)'; g.beginPath(); g.ellipse(x, y + 1, r * w * 1.15, r * 0.26, 0, 0, 7); g.fill();
      g.fillStyle = RG(g, x, y - r * 0.55, 0, r * 1.1, [[0, 'rgba(200,255,160,0.92)'], [0.55, 'rgba(90,210,60,0.9)'], [1, 'rgba(30,110,20,0.95)']], -r * 0.3, -r * 0.3); g.beginPath(); g.moveTo(x - r * w, y); g.bezierCurveTo(x - r * w, y - r * 1.05 / w, x + r * w, y - r * 1.05 / w, x + r * w, y); g.closePath(); g.fill();
      for (let q = 0; q < 4; q++) { g.fillStyle = 'rgba(230,255,200,0.45)'; g.beginPath(); g.arc(x - r * 0.4 + q * r * 0.28, y - r * (0.2 + hash(o.x, q, 1) * 0.35), 1.5 + q % 2, 0, 7); g.fill(); }
      for (const dx of [-0.28, 0.28]) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x + dx * r, y - r * 0.55, 5, 6, 0, 0, 7); g.fill(); g.fillStyle = '#0a1a0a'; g.beginPath(); g.arc(x + dx * r + 1, y - r * 0.53, 3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + dx * r + 2, y - r * 0.56, 1, 0, 7); g.fill(); }
      spec(g, x - r * 0.45, y - r * 0.7, r * 0.22, r * 0.1, 0.7, -0.4); },
    drum(g, o, k) { const { x, y } = o, r = o.r * k; shadow(g, x, y, r);
      cyl(g, x, y, r * 0.95, r * 1.05, ['#5a0a0a', '#c8302a', '#ff8a70'], RG(g, x, y - r * 1.05, 0, r, [[0, '#ffffff'], [0.8, '#f0e6d4'], [1, '#c8b89a']], -r * 0.3, -3), 0.36);
      g.strokeStyle = '#e8c050'; g.lineWidth = 1.6; for (let q = 0; q < 5; q++) { const a = x - r * 0.95 + q * r * 0.38; g.beginPath(); g.moveTo(a, y - r * 1.0); g.lineTo(a + r * 0.19, y - r * 0.08); g.lineTo(a + r * 0.38, y - r * 1.0); g.stroke(); }
      for (const yy of [y - r * 1.05, y]) { g.strokeStyle = H(g, x - r, x + r, shade('#7a5a10', '#e8c050', '#fff0a0')); g.lineWidth = 3.5; g.beginPath(); g.ellipse(x, yy, r * 0.96, r * 0.34, 0, 0, Math.PI); g.stroke(); }
      g.strokeStyle = '#a89070'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - r * 1.05, r * 0.95, r * 0.34, 0, 0, 7); g.stroke(); },
    sponge(g, o, k) { const { x, y } = o, r = o.r * k; shadow(g, x, y, r * 1.05);
      box(g, x, y, r * 1.9, r * 0.9, r * 0.45, V(g, y - r * 0.9, y, [[0, '#ffe860'], [1, '#c8a01a']]), '#fff08a');
      g.fillStyle = V(g, y - r * 1.25, y - r * 0.9, [[0, '#4ad86a'], [1, '#1a8a3a']]); g.fillRect(x - r * 0.95, y - r * 1.2, r * 1.9, r * 0.3); g.fillStyle = '#6ae88a'; g.beginPath(); g.moveTo(x - r * 0.95, y - r * 1.2); g.lineTo(x - r * 0.95 + r * 0.16, y - r * 1.65); g.lineTo(x + r * 0.95 + r * 0.16, y - r * 1.65); g.lineTo(x + r * 0.95, y - r * 1.2); g.fill();
      for (let q = 0; q < 16; q++) { g.fillStyle = 'rgba(150,110,10,0.45)'; g.beginPath(); g.ellipse(x - r * 0.85 + hash(o.x, q, 1) * r * 1.7, y - r * 0.8 + hash(q, o.y, 2) * r * 0.7, 1.5 + hash(q, q, 3) * 2.5, 1 + hash(q, 1, 4) * 2, 0, 0, 7); g.fill(); }
      for (let q = 0; q < 3; q++) { g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(x + r * (0.3 + q * 0.2), y - r * (1.75 + q * 0.18) - (L.t * 10 + q * 5) % 6, 2.5 + q, 0, 7); g.fill(); } },
  });
  // ================================================================ SLIDERS (w × h, moving)
  const wheel = (g, x, y, r) => { g.fillStyle = RG(g, x, y, 0, r, [[0, '#5a5a62'], [0.7, '#222226'], [1, '#0a0a0c']], -r * 0.3, -r * 0.3); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#9a9aa4'; g.beginPath(); g.arc(x, y, r * 0.35, 0, 7); g.fill(); };
  const sshadow = o => (g) => { g.fillStyle = 'rgba(0,0,0,0.28)'; MGH.rr(g, o.x - o.w / 2 + 3, o.y - o.h / 2 + 8, o.w + 6, o.h, 10); g.fill(); };
  Object.assign(A.S2, {
    cart(g, o, c0 = '#a8743a', c1 = '#5a3a1a') { sshadow(o)(g); const yb = o.y + o.h / 2 - 6;
      box(g, o.x, yb, o.w, o.h * 0.75, o.h * 0.4, V(g, yb - o.h * 0.75, yb, [[0, c0], [1, c1]]), '#c8945a');
      g.strokeStyle = 'rgba(40,20,5,0.5)'; g.lineWidth = 1.2; for (let q = 1; q < 3; q++) { g.beginPath(); g.moveTo(o.x - o.w / 2, yb - o.h * 0.25 * q); g.lineTo(o.x + o.w / 2, yb - o.h * 0.25 * q); g.stroke(); }
      for (const d of [-1, 1]) wheel(g, o.x + d * o.w * 0.32, yb + 2, o.h * 0.22); },
    board(g, o) { sshadow(o)(g); g.fillStyle = H(g, o.x - o.w / 2, o.x + o.w / 2, [[0, '#c83a5a'], [0.5, '#ff7a9a'], [1, '#a82a4a']]); g.beginPath(); g.ellipse(o.x, o.y - 4, o.w / 2, o.h / 2.4, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(o.x - 3, o.y - 4 - o.h / 2.6, 6, o.h / 1.3); spec(g, o.x - o.w * 0.2, o.y - 10, o.w * 0.18, 4, 0.5, 0); g.strokeStyle = 'rgba(80,10,30,0.5)'; g.lineWidth = 2; g.beginPath(); g.ellipse(o.x, o.y - 4, o.w / 2, o.h / 2.4, 0, 0, 7); g.stroke(); },
    bench(g, o) { sshadow(o)(g); const yb = o.y + o.h / 2 - 4; for (const d of [-1, 1]) { g.fillStyle = H(g, o.x + d * o.w * 0.4 - 3, o.x + d * o.w * 0.4 + 3, shade('#1a1a1a', '#5a5a5a', '#9a9a9a')); g.fillRect(o.x + d * o.w * 0.4 - 3, yb - o.h * 0.55, 6, o.h * 0.55); }
      for (let q = 0; q < 3; q++) { const yy = yb - o.h * 0.55 - q * 7; g.fillStyle = V(g, yy - 5, yy, [[0, '#9a6a3a'], [1, '#5a3a1a']]); MGH.rr(g, o.x - o.w / 2, yy - 5, o.w, 5, 2); g.fill(); } },
    bread(g, o) { sshadow(o)(g); const cy = o.y - 2; g.fillStyle = RG(g, o.x, cy - o.h * 0.25, 0, o.w * 0.6, [[0, '#f4c070'], [0.6, '#d8862a'], [1, '#8a4a10']], -o.w * 0.15, -o.h * 0.2); g.beginPath(); g.ellipse(o.x, cy, o.w / 2, o.h / 2, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,230,180,0.85)'; g.lineWidth = 3; for (let q = -1; q <= 1; q++) { g.beginPath(); g.moveTo(o.x + q * o.w * 0.25 - 6, cy - o.h * 0.3); g.quadraticCurveTo(o.x + q * o.w * 0.25, cy - o.h * 0.38, o.x + q * o.w * 0.25 + 6, cy - o.h * 0.15); g.stroke(); }
      for (let q = 0; q < 8; q++) { g.fillStyle = '#f8f0e0'; g.beginPath(); g.ellipse(o.x - o.w * 0.35 + hash(o.x, q, 1) * o.w * 0.7, cy - hash(q, o.y, 2) * o.h * 0.35, 1.6, 0.9, q, 0, 7); g.fill(); } },
    log(g, o) { sshadow(o)(g); const cy = o.y - 4, R = o.h / 2.2; g.fillStyle = V(g, cy - R, cy + R, shade('#2a1808', '#7a4a22', '#a8743e')); g.fillRect(o.x - o.w / 2, cy - R, o.w - R * 0.4, R * 2);
      g.strokeStyle = 'rgba(30,15,5,0.5)'; g.lineWidth = 1.3; for (let q = 0; q < 4; q++) { g.beginPath(); g.moveTo(o.x - o.w / 2, cy - R * 0.6 + q * R * 0.4); g.bezierCurveTo(o.x - o.w * 0.1, cy - R * 0.5 + q * R * 0.4, o.x + o.w * 0.1, cy - R * 0.7 + q * R * 0.4, o.x + o.w / 2 - R * 0.4, cy - R * 0.6 + q * R * 0.4); g.stroke(); }
      g.fillStyle = RG(g, o.x + o.w / 2 - R * 0.4, cy, 0, R, [[0, '#e8c690'], [0.75, '#c8985a'], [1, '#6a4422']]); g.beginPath(); g.ellipse(o.x + o.w / 2 - R * 0.4, cy, R * 0.45, R, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(110,65,25,0.6)'; g.lineWidth = 1; for (let q = 1; q <= 3; q++) { g.beginPath(); g.ellipse(o.x + o.w / 2 - R * 0.4, cy, R * 0.12 * q, R * 0.27 * q, 0, 0, 7); g.stroke(); }
      g.fillStyle = '#3a6a2a'; g.beginPath(); g.ellipse(o.x - o.w * 0.15, cy - R * 0.9, 6, 2.5, 0.3, 0, 7); g.fill(); },
    crate(g, o, c = '#c8783a') { sshadow(o)(g); const yb = o.y + o.h / 2 - 4, h = o.h * 0.95, w = o.w * 0.9;
      box(g, o.x, yb, w, h * 0.8, h * 0.35, V(g, yb - h * 0.8, yb, [[0, '#d8a060'], [1, '#8a5a2a']]), '#e8b878');
      g.strokeStyle = 'rgba(70,40,15,0.55)'; g.lineWidth = 1.2; for (let q = 1; q < 4; q++) { g.beginPath(); g.moveTo(o.x - w / 2, yb - h * 0.2 * q); g.lineTo(o.x + w / 2, yb - h * 0.2 * q); g.stroke(); }
      g.strokeStyle = '#6a3e18'; g.lineWidth = 4; g.strokeRect(o.x - w / 2 + 2, yb - h * 0.8 + 2, w - 4, h * 0.8 - 4); g.beginPath(); g.moveTo(o.x - w / 2 + 4, yb - 4); g.lineTo(o.x + w / 2 - 4, yb - h * 0.8 + 4); g.stroke();
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillStyle = '#b8b8c0'; g.beginPath(); g.arc(o.x + dx * (w / 2 - 5), yb - h * 0.4 + dy * (h * 0.4 - 5), 1.6, 0, 7); g.fill(); } },
    mat(g, o) { sshadow(o)(g); const yb = o.y + o.h / 2 - 6; box(g, o.x, yb, o.w, o.h * 0.35, o.h * 0.6, V(g, yb - o.h * 0.35, yb, [[0, '#3a6ad8'], [1, '#1a3a8a']]), V(g, yb - o.h, yb - o.h * 0.35, [[0, '#5a8af0'], [1, '#3a6ad8']]));
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5; g.setLineDash([4, 3]); g.strokeRect(o.x - o.w / 2 + 4, yb - o.h * 0.3, o.w - 8, o.h * 0.22); g.setLineDash([]); },
    minecart(g, o) { sshadow(o)(g); const yb = o.y + o.h / 2 - 6;
      g.fillStyle = H(g, o.x - o.w / 2, o.x + o.w / 2, shade('#2a2a30', '#6a6a76', '#a8a8b4')); g.beginPath(); g.moveTo(o.x - o.w / 2, yb - o.h * 0.75); g.lineTo(o.x + o.w / 2, yb - o.h * 0.75); g.lineTo(o.x + o.w * 0.4, yb); g.lineTo(o.x - o.w * 0.4, yb); g.closePath(); g.fill();
      g.strokeStyle = '#1a1a1e'; g.lineWidth = 2; g.stroke(); for (const d of [-0.3, 0, 0.3]) { g.fillStyle = '#9a9aa4'; g.beginPath(); g.arc(o.x + d * o.w, yb - o.h * 0.65, 1.8, 0, 7); g.fill(); }
      for (let q = 0; q < 6; q++) { const gx = o.x - o.w * 0.35 + q * o.w * 0.14, gy = yb - o.h * 0.8 - (q % 2) * 4; g.fillStyle = RG(g, gx, gy, 0, 6, [[0, '#fff6b0'], [0.6, '#ffc820'], [1, '#a87a00']], -2, -2); g.beginPath(); g.moveTo(gx - 5, gy + 3); g.lineTo(gx - 2, gy - 5); g.lineTo(gx + 5, gy - 2); g.lineTo(gx + 4, gy + 4); g.closePath(); g.fill(); }
      for (const d of [-1, 1]) wheel(g, o.x + d * o.w * 0.28, yb + 2, o.h * 0.2); },
    ottoman(g, o) { sshadow(o)(g); const yb = o.y + o.h / 2 - 4; g.fillStyle = V(g, yb - o.h * 0.7, yb, [[0, '#b02a6a'], [1, '#5a0a2a']]); MGH.rr(g, o.x - o.w / 2, yb - o.h * 0.7, o.w, o.h * 0.7, 10); g.fill();
      g.fillStyle = RG(g, o.x, yb - o.h * 0.7, 0, o.w * 0.55, [[0, '#d84a8a'], [1, '#8a1a4a']], -o.w * 0.15, -4); g.beginPath(); g.ellipse(o.x, yb - o.h * 0.7, o.w / 2, o.h * 0.25, 0, 0, 7); g.fill();
      for (let q = -1; q <= 1; q++) { g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(o.x + q * o.w * 0.25, yb - o.h * 0.7, 2.2, 0, 7); g.fill(); } g.fillStyle = H(g, o.x - o.w / 2, o.x + o.w / 2, shade('#7a5a10', '#e8c050', '#fff0a0')); g.fillRect(o.x - o.w / 2, yb - 5, o.w, 3); },
    roller(g, o) { sshadow(o)(g); const cy = o.y - 6, R = o.h * 0.32; g.fillStyle = V(g, cy - R, cy + R, shade('#0a6a5a', '#3ac8a8', '#9af0dc')); MGH.rr(g, o.x - o.w / 2, cy - R, o.w, R * 2, R); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.15)'; for (let q = 0; q < 10; q++) g.fillRect(o.x - o.w / 2 + 4 + q * (o.w - 8) / 10, cy - R + 2, 2, R * 2 - 4);
      g.strokeStyle = H(g, o.x - 3, o.x + 3, shade('#4a4a52', '#a8a8b4', '#ffffff')); g.lineWidth = 3; g.beginPath(); g.moveTo(o.x + o.w / 2 - 4, cy); g.lineTo(o.x + o.w / 2 + 6, cy); g.lineTo(o.x + o.w / 2 + 6, cy + o.h * 0.6); g.stroke();
      g.fillStyle = V(g, cy + o.h * 0.5, cy + o.h * 0.9, [[0, '#3a3a40'], [1, '#141418']]); MGH.rr(g, o.x + o.w / 2 + 2, cy + o.h * 0.5, 8, o.h * 0.4, 3); g.fill(); },
  });
})();
