'use strict';
// 🎨 Board scenery: themed props scattered in the empty space between the roads of the emptier Party Print boards
// (Clocktower Night, Fun House Fair, Desert, Shadow Compound). Positions are picked once per layout, kept clear of
// spaces, roads and Holds, and drawn on the world layer just under the roads.
(() => {
  const h = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const segD = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1, f = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L)); return Math.hypot(p.x - a.x - f * dx, p.y - a.y - f * dy); };
  let cache = null;
  function spots(key) {
    const sig = key + ':' + BD.spaces.length + ':' + BD.spaces.reduce((a, s) => a + (s.hidden ? 0 : s.x * 3 + s.y), 0).toFixed(0);
    if (cache && cache.sig === sig) return cache.list;
    const segs = []; BD.spaces.forEach(s => { if (s.hidden) return; s.nx.forEach(n => { const b = BD.spaces[n]; if (b && !b.hidden) segs.push([s, b]); }); });
    BD.HOLDS.forEach((H, k) => { if (BD.spaces[k * 10]) segs.push([BD.spaces[k * 10], H]); });
    const list = [];
    for (let k = 0; k < 900 && list.length < 70; k++) {
      const p = { x: -250 + h(k) * 3300, y: -150 + h(k + 0.5) * 1950 };
      if (Math.hypot(p.x - 1400, (p.y - 825) * 1.3) < 330) continue; // keep the centrepiece clear
      if (BD.spaces.some(s => !s.hidden && Math.hypot(s.x - p.x, s.y - p.y) < 120)) continue;
      if (BD.HOLDS.some(H => Math.hypot(H.x - p.x, H.y - p.y) < 210)) continue;
      if (segs.some(([a, b]) => segD(p, a, b) < 80)) continue;
      if (list.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 130)) continue;
      list.push({ x: p.x, y: p.y, v: k, s: 0.75 + h(k + 0.25) * 0.6 });
    }
    list.sort((a, b) => a.y - b.y);
    cache = { sig, list }; return list;
  }
  const shadow = (g, x, y, w) => { g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(x, y, w, w * 0.3, 0, 0, 7); g.fill(); };
  function gear(g, x, y, r, a, c1, c2) {
    g.save(); g.translate(x, y); g.rotate(a); const n = Math.max(8, Math.round(r / 5));
    g.beginPath(); for (let k = 0; k < n * 2; k++) { const an = k / (n * 2) * Math.PI * 2, rr = k % 2 ? r : r * 0.82; g.lineTo(Math.cos(an - 0.12) * rr, Math.sin(an - 0.12) * rr); g.lineTo(Math.cos(an + 0.12) * rr, Math.sin(an + 0.12) * rr); } g.closePath();
    const gr = g.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(60,40,10,0.7)'; g.lineWidth = 3; g.stroke();
    g.fillStyle = 'rgba(40,24,60,0.85)'; g.beginPath(); g.arc(0, 0, r * 0.3, 0, 7); g.fill();
    for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.fillStyle = 'rgba(40,24,60,0.4)'; g.beginPath(); g.ellipse(r * 0.55, 0, r * 0.13, r * 0.09, 0, 0, 7); g.fill(); }
    g.restore();
  }
  const DRAW = {
    clock(g, d, t) { const { x, y, s, v } = d, kind = v % 4;
      if (kind <= 1) { shadow(g, x + 6, y + 40 * s, 36 * s); gear(g, x, y, 38 * s, t * (v % 2 ? 0.4 : -0.5), '#ffe7a0', '#b8862a'); if (v % 3 === 0) gear(g, x + 50 * s, y - 26 * s, 20 * s, -t * 0.9, '#f0d8a8', '#9a7030'); return; }
      if (kind === 2) { // pocket watch on a chain
        g.strokeStyle = '#d8b040'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k < 8; k++) g.arc(x - 30 * s + k * 7 * s, y - 34 * s + Math.sin(k) * 4, 3, 0, 7); g.stroke();
        shadow(g, x + 4, y + 30 * s, 28 * s); g.fillStyle = '#c89a30'; g.beginPath(); g.arc(x, y, 28 * s, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(x, y, 22 * s, 0, 7); g.fill();
        g.strokeStyle = '#2a1a40'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 0.5 + v) * 15 * s, y + Math.sin(t * 0.5 + v) * 15 * s); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 0.04 + v) * 10 * s, y + Math.sin(t * 0.04 + v) * 10 * s); g.stroke();
        for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2; g.fillStyle = '#5a4a6a'; g.fillRect(x + Math.cos(an) * 18 * s - 1, y + Math.sin(an) * 18 * s - 1, 2, 2); } return; }
      // twinkling star sparkle + crescent
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + v); g.save(); g.globalAlpha = 0.5 + tw * 0.5; g.fillStyle = '#fff6c0'; g.beginPath(); for (let a = 0; a < 8; a++) { const rr = a % 2 ? 5 * s : 22 * s * (0.7 + tw * 0.3), an = a * Math.PI / 4; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.fill(); g.restore();
      if (v % 8 === 3) { g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(x + 40 * s, y - 30 * s, 22 * s, 0, 7); g.fill(); g.fillStyle = 'rgba(90,70,190,1)'; g.beginPath(); g.arc(x + 50 * s, y - 36 * s, 20 * s, 0, 7); g.fill(); } },
    carnival(g, d, t) { const { x, y, s, v } = d, kind = v % 4;
      if (kind === 0) { // balloon bunch
        for (let k = 0; k < 3; k++) { const bx = x + (k - 1) * 20 * s, by = y - 70 * s - (k % 2) * 16 * s + Math.sin(t * 1.6 + v + k) * 5, col = ['#ff4a8a', '#4ab8ff', '#ffd84a', '#7cf06a', '#b88aff'][(v + k) % 5];
          g.strokeStyle = 'rgba(80,40,90,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (k - 1) * 8, y - 30 * s, bx, by + 22 * s); g.stroke();
          const bg = g.createRadialGradient(bx - 7 * s, by - 8 * s, 2, bx, by, 24 * s); bg.addColorStop(0, '#fff'); bg.addColorStop(0.3, col); bg.addColorStop(1, Char.shade(col, -0.3)); g.fillStyle = bg; g.beginPath(); g.ellipse(bx, by, 18 * s, 22 * s, 0, 0, 7); g.fill(); }
        shadow(g, x, y + 4, 14 * s); return; }
      if (kind === 1) { // mini striped tent
        shadow(g, x, y + 6, 46 * s); for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#ff3a6a' : '#fff4f8'; g.beginPath(); g.moveTo(x, y - 70 * s); g.lineTo(x - 40 * s + k * 13.3 * s, y); g.lineTo(x - 40 * s + (k + 1) * 13.3 * s, y); g.closePath(); g.fill(); }
        g.strokeStyle = '#7a1a5a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y - 70 * s); g.lineTo(x - 40 * s, y); g.lineTo(x + 40 * s, y); g.closePath(); g.stroke();
        g.fillStyle = '#5a1a4a'; g.beginPath(); g.moveTo(x - 9 * s, y); g.lineTo(x, y - 24 * s); g.lineTo(x + 9 * s, y); g.fill();
        g.strokeStyle = '#7a1a5a'; g.beginPath(); g.moveTo(x, y - 70 * s); g.lineTo(x, y - 86 * s); g.stroke(); g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(x, y - 86 * s); g.lineTo(x + 16 * s, y - 80 * s + Math.sin(t * 4 + v) * 2); g.lineTo(x, y - 74 * s); g.fill(); return; }
      if (kind === 2) { // giant lollipop
        shadow(g, x, y + 4, 14 * s); g.fillStyle = '#f4f0e8'; g.fillRect(x - 3 * s, y - 60 * s, 6 * s, 62 * s);
        g.save(); g.translate(x, y - 70 * s); g.rotate(t * 0.6 + v); for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#ff5ab8' : '#fff'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 24 * s, k * Math.PI / 4, (k + 1) * Math.PI / 4); g.fill(); } g.restore();
        g.strokeStyle = '#a02a7a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 70 * s, 24 * s, 0, 7); g.stroke(); return; }
      // confetti sprinkle
      for (let k = 0; k < 7; k++) { g.save(); g.translate(x + (h(v + k) - 0.5) * 80 * s, y + (h(v + k + 9) - 0.5) * 50 * s); g.rotate(v + k + Math.sin(t + k) * 0.3); g.fillStyle = ['#ff4a8a', '#4ab8ff', '#ffd84a', '#7cf06a'][k % 4]; g.fillRect(-6, -3, 12, 6); g.restore(); } },
    desert(g, d, t) { const { x, y, s, v } = d, kind = v % 5;
      if (kind <= 1) { // saguaro
        shadow(g, x + 10, y + 4, 26 * s); const cg = g.createLinearGradient(x - 12 * s, 0, x + 12 * s, 0); cg.addColorStop(0, '#5aa04a'); cg.addColorStop(0.5, '#3a8a3a'); cg.addColorStop(1, '#2a6a2a'); g.fillStyle = cg;
        MGH.rr(g, x - 11 * s, y - 90 * s, 22 * s, 92 * s, 11 * s); g.fill(); MGH.rr(g, x - 34 * s, y - 62 * s, 12 * s, 34 * s, 6 * s); g.fill(); g.fillRect(x - 30 * s, y - 34 * s, 22 * s, 10 * s); MGH.rr(g, x + 22 * s, y - 74 * s, 12 * s, 38 * s, 6 * s); g.fill(); g.fillRect(x + 8 * s, y - 42 * s, 22 * s, 10 * s);
        g.strokeStyle = 'rgba(20,60,20,0.5)'; g.lineWidth = 1.5; for (let q = -1; q <= 1; q++) { g.beginPath(); g.moveTo(x + q * 5 * s, y - 86 * s); g.lineTo(x + q * 5 * s, y); g.stroke(); }
        if (v % 3 === 0) { g.fillStyle = '#ff6a9a'; g.beginPath(); g.arc(x, y - 92 * s, 5 * s, 0, 7); g.fill(); } return; }
      if (kind === 2) { // rocks
        shadow(g, x + 6, y + 4, 34 * s); [[0, 0, 26, 18], [22, 6, 15, 11], [-20, 7, 12, 9]].forEach(([dx, dy, rx, ry]) => { const rg = g.createLinearGradient(0, y + dy - ry * s, 0, y + dy + ry * s); rg.addColorStop(0, '#d89a6a'); rg.addColorStop(1, '#8a5a3a'); g.fillStyle = rg; g.beginPath(); g.ellipse(x + dx * s, y + dy * s - ry * s * 0.5, rx * s, ry * s, 0, 0, 7); g.fill(); }); return; }
      if (kind === 3) { // tumbleweed rolling on the spot
        const rx = x + Math.sin(t * 0.7 + v) * 30 * s; shadow(g, rx, y + 16 * s, 18 * s); g.save(); g.translate(rx, y); g.rotate(t * 1.5 + v); g.strokeStyle = '#a07a40'; g.lineWidth = 1.6;
        for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(0, 0, 18 * s, 9 * s, k * 0.7, 0, 7); g.stroke(); } g.restore(); return; }
      // sand ripples + a little skull
      g.strokeStyle = 'rgba(160,110,50,0.35)'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x - 60 * s, y + k * 12 * s); g.quadraticCurveTo(x, y - 10 * s + k * 12 * s, x + 60 * s, y + k * 12 * s); g.stroke(); }
      if (v % 2) { g.fillStyle = '#f4ecd8'; g.beginPath(); g.ellipse(x + 30 * s, y - 6 * s, 12 * s, 9 * s, 0, 0, 7); g.fill(); g.fillStyle = '#5a4030'; g.beginPath(); g.arc(x + 26 * s, y - 7 * s, 2.5 * s, 0, 7); g.arc(x + 34 * s, y - 7 * s, 2.5 * s, 0, 7); g.fill(); } },
    spy(g, d, t) { const { x, y, s, v } = d, kind = v % 4;
      if (kind === 0) { // crate stack
        shadow(g, x + 8, y + 4, 44 * s); const crate = (cx, cy, w) => { g.fillStyle = '#6a5a3a'; g.fillRect(cx - w / 2, cy - w, w, w); g.strokeStyle = '#3a301c'; g.lineWidth = 3; g.strokeRect(cx - w / 2, cy - w, w, w); g.beginPath(); g.moveTo(cx - w / 2, cy - w); g.lineTo(cx + w / 2, cy); g.moveTo(cx + w / 2, cy - w); g.lineTo(cx - w / 2, cy); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(cx - w / 2, cy - w, w, 5); };
        crate(x - 22 * s, y, 44 * s); crate(x + 24 * s, y, 40 * s); if (v % 3) crate(x, y - 44 * s, 38 * s); return; }
      if (kind === 1) { // barrels with hazard bands
        for (let k = 0; k < 2; k++) { const bx = x + (k - 0.5) * 34 * s; shadow(g, bx + 4, y + 2, 18 * s); const bg = g.createLinearGradient(bx - 15 * s, 0, bx + 15 * s, 0); bg.addColorStop(0, '#2a3a4a'); bg.addColorStop(0.5, '#4a6a7a'); bg.addColorStop(1, '#1a2a3a'); g.fillStyle = bg; g.fillRect(bx - 15 * s, y - 46 * s, 30 * s, 46 * s);
          g.fillStyle = '#ffcf2a'; g.fillRect(bx - 15 * s, y - 32 * s, 30 * s, 8 * s); g.fillStyle = '#1a1a1a'; for (let q = 0; q < 4; q++) g.fillRect(bx - 15 * s + q * 8 * s, y - 32 * s, 4 * s, 8 * s); g.fillStyle = '#5a7a8a'; g.beginPath(); g.ellipse(bx, y - 46 * s, 15 * s, 5 * s, 0, 0, 7); g.fill(); } return; }
      if (kind === 2) { // security camera on a post, sweeping a red cone
        const a = Math.sin(t * 0.8 + v) * 0.7 + Math.PI / 2; g.save(); g.globalAlpha = 0.18 + 0.06 * Math.sin(t * 6); g.fillStyle = '#ff3a3a'; g.beginPath(); g.moveTo(x, y - 60 * s); g.arc(x, y - 60 * s, 130 * s, a - 0.3, a + 0.3); g.closePath(); g.fill(); g.restore();
        shadow(g, x, y + 2, 12 * s); g.fillStyle = '#3a4050'; g.fillRect(x - 3 * s, y - 60 * s, 6 * s, 60 * s); g.save(); g.translate(x, y - 62 * s); g.rotate(a - Math.PI / 2); g.fillStyle = '#c8ccd8'; MGH.rr(g, -10 * s, -6 * s, 30 * s, 14 * s, 4); g.fill(); g.fillStyle = Math.sin(t * 5 + v) > 0 ? '#ff3a3a' : '#5a1a1a'; g.beginPath(); g.arc(18 * s, 1, 3 * s, 0, 7); g.fill(); g.restore(); return; }
      // hazard floor plate with a puddle
      g.save(); g.translate(x, y); g.fillStyle = 'rgba(40,46,60,0.9)'; g.fillRect(-50 * s, -26 * s, 100 * s, 52 * s); g.beginPath(); g.rect(-50 * s, -26 * s, 100 * s, 52 * s); g.clip();
      for (let k = -6; k < 8; k++) { g.fillStyle = k % 2 ? 'rgba(255,207,42,0.55)' : 'rgba(20,20,20,0.5)'; g.beginPath(); g.moveTo(k * 14 * s, -26 * s); g.lineTo(k * 14 * s + 14 * s, -26 * s); g.lineTo(k * 14 * s - 12 * s, 26 * s); g.lineTo(k * 14 * s - 26 * s, 26 * s); g.fill(); }
      g.fillStyle = 'rgba(30,34,46,0.95)'; g.fillRect(-42 * s, -18 * s, 84 * s, 36 * s); g.restore();
      g.fillStyle = 'rgba(120,160,220,0.25)'; g.beginPath(); g.ellipse(x, y, 30 * s, 9 * s, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(x - 8 * s, y - 2 * s, 9 * s, 2 * s, 0, 0, 7); g.fill(); },
  };
  // painted screen-space backdrops (baked once) in place of the plain sunburst wallpaper
  const PAINT = {
    pirate(g) { // open turquoise sea: depth gradient, light caustics, rows of scalloped wave crests and glints
      const W = 1280, H = 720, sea = g.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, '#1a6aa8'); sea.addColorStop(0.5, '#2a9ac8'); sea.addColorStop(1, '#1a5a98'); g.fillStyle = sea; g.fillRect(0, 0, W, H);
      const lg = g.createRadialGradient(640, 330, 40, 640, 360, 700); lg.addColorStop(0, 'rgba(140,240,255,0.45)'); lg.addColorStop(1, 'rgba(140,240,255,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(200,250,255,0.10)'; g.lineWidth = 3; for (let k = 0; k < 90; k++) { const x = h(k) * W, y = h(k + 0.3) * H, r = 18 + h(k + 0.6) * 30; g.beginPath(); for (let a = 0; a <= 6; a++) { const an = a / 6 * Math.PI * 2; g.lineTo(x + Math.cos(an) * r * (0.7 + h(k + a) * 0.5), y + Math.sin(an) * r * 0.6); } g.stroke(); }
      for (let row = 0; row < 16; row++) { const y = 20 + row * 46, off = (row % 2) * 40; for (let x = -40 + off; x < W + 40; x += 80) { if (h(row * 31 + x) < 0.35) continue; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y + 8, 14, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); g.strokeStyle = 'rgba(10,60,110,0.25)'; g.beginPath(); g.arc(x, y + 12, 14, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } }
      for (let k = 0; k < 60; k++) { const x = h(k + 7) * W, y = h(k + 9) * H; g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x - 4, y, 8, 1.5); g.fillRect(x - 0.75, y - 3, 1.5, 7.5); }
      const v = g.createRadialGradient(640, 360, 320, 640, 360, 820); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,20,60,0.4)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    },
    clock(g) { // a deep starry night over a sea of moonlit clouds, with a huge pale moon
      const W = 1280, H = 720, sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0c0a30'); sky.addColorStop(0.55, '#2a2070'); sky.addColorStop(1, '#5a3a9a'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      const neb = (x, y, r, c) => { const n = g.createRadialGradient(x, y, 10, x, y, r); n.addColorStop(0, c); n.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = n; g.fillRect(x - r, y - r, r * 2, r * 2); };
      neb(300, 200, 360, 'rgba(160,90,255,0.25)'); neb(1000, 300, 320, 'rgba(90,140,255,0.2)');
      for (let k = 0; k < 260; k++) { const x = h(k) * W, y = h(k + 0.4) * H * 0.85, r = h(k + 0.8) < 0.9 ? 1 + h(k + 2) : 2.5; g.fillStyle = `rgba(255,250,230,${0.4 + h(k + 3) * 0.6})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      for (let k = 0; k < 10; k++) { const x = h(k + 50) * W, y = h(k + 60) * H * 0.7; g.fillStyle = 'rgba(255,250,220,0.9)'; g.fillRect(x - 7, y - 0.75, 14, 1.5); g.fillRect(x - 0.75, y - 7, 1.5, 14); }
      g.save(); g.shadowColor = 'rgba(255,250,210,0.8)'; g.shadowBlur = 80; g.fillStyle = '#fff8dc'; g.beginPath(); g.arc(1060, 150, 80, 0, 7); g.fill(); g.restore();
      g.fillStyle = 'rgba(200,190,160,0.35)'; for (const [dx, dy, r] of [[-20, -18, 16], [24, 10, 12], [-6, 30, 9], [30, -30, 7]]) { g.beginPath(); g.arc(1060 + dx, 150 + dy, r, 0, 7); g.fill(); }
      for (let L = 0; L < 3; L++) { const y = 520 + L * 70; g.fillStyle = ['rgba(150,130,220,0.55)', 'rgba(180,160,240,0.6)', 'rgba(210,195,255,0.7)'][L]; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 60; x += 60) { const r = 40 + h(L * 40 + x) * 34; g.arc(x, y + h(L + x) * 20, r, Math.PI, 0); } g.lineTo(W, H); g.closePath(); g.fill(); }
    },
    carnival(g) { // a pink-and-lilac harlequin fairground floor under strings of party lights, with soft spotlights
      const W = 1280, H = 720, bg = g.createRadialGradient(640, 360, 60, 640, 360, 800); bg.addColorStop(0, '#fff0fa'); bg.addColorStop(0.5, '#ffc0e8'); bg.addColorStop(1, '#b06ae8'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      for (let r = -1; r < 10; r++) for (let c = -1; c < 18; c++) { const x = c * 80 + (r % 2) * 40, y = r * 80; g.fillStyle = (r + c) % 2 ? 'rgba(255,255,255,0.18)' : 'rgba(200,90,220,0.10)'; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x + 40, y); g.lineTo(x, y + 40); g.lineTo(x - 40, y); g.closePath(); g.fill(); }
      for (const [x, c] of [[260, 'rgba(255,255,200,0.22)'], [1020, 'rgba(200,240,255,0.22)']]) { const sg = g.createLinearGradient(x, 0, x, H); sg.addColorStop(0, c); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.beginPath(); g.moveTo(x - 30, 0); g.lineTo(x + 30, 0); g.lineTo(x + 220, H); g.lineTo(x - 220, H); g.closePath(); g.fill(); }
      for (let k = 0; k < 220; k++) { const x = h(k) * W, y = h(k + 0.5) * H; g.save(); g.translate(x, y); g.rotate(h(k + 1) * 3); g.fillStyle = ['#ffd84a', '#5ad8ff', '#ff6aa8', '#8aff9a', '#ffffff', '#c86aff'][k % 6]; g.globalAlpha = 0.55; g.fillRect(-4, -2, 8, 4); g.restore(); }
      for (let s = 0; s < 3; s++) { const y0 = 30 + s * 330, sag = 50; g.strokeStyle = 'rgba(90,30,110,0.5)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, y0 + Math.sin((x % 320) / 320 * Math.PI) * sag); g.stroke();
        for (let x = 20; x < W; x += 40) { const y = y0 + Math.sin((x % 320) / 320 * Math.PI) * sag + 8, c = ['#ffe14d', '#ff5a8a', '#5ad8ff', '#8aff7a'][(x / 40 + s) % 4]; g.save(); g.shadowColor = c; g.shadowBlur = 14; g.fillStyle = c; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.restore(); } }
      const v = g.createRadialGradient(640, 360, 360, 640, 360, 820); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(90,20,120,0.3)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    },
  };
  const pt0 = Board.printTheme;
  Board.printTheme = function (G) {
    const TH0 = pt0.call(this, G); if (TH0 && G && PAINT[G.map] && !TH0.paint) TH0.paint = PAINT[G.map];
    if (TH0 && G && G.map === 'pirate') { if (!TH0.ground) TH0.ground = () => {}; // (no pink confetti stars on the open sea)
      const top0 = TH0.top; TH0.top = (g, G2, t) => { if (top0) top0(g, G2, t); try { for (let k = 0; k < 5; k++) { const a = t * (0.12 + k * 0.015) + k * 1.3, R = 700 + k * 90, x = 1400 + Math.cos(a) * R * 1.3, y = 825 + Math.sin(a) * R * 0.75, f = Math.sin(t * 7 + k * 2) * 10, dir = -Math.sin(a) >= 0 ? 1 : -1;
          g.fillStyle = 'rgba(0,30,60,0.12)'; g.beginPath(); g.ellipse(x + 30, y + 90, 16, 5, 0, 0, 7); g.fill();
          g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 26, y - f); g.quadraticCurveTo(x - 12, y - 12 - f * 0.5, x, y); g.quadraticCurveTo(x + 12, y - 12 - f * 0.5, x + 26, y - f); g.stroke();
          g.strokeStyle = 'rgba(40,50,70,0.8)'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#ffb02a'; g.beginPath(); g.arc(x + dir * 4, y + 1, 2.5, 0, 7); g.fill(); } } catch (e) { /* never break the board */ } }; }
    const TH = TH0; if (!TH || !G || !DRAW[G.map]) return TH;
    const g0 = TH.ground, fn = DRAW[G.map], key = G.map;
    TH.ground = (g, G2, t) => { if (g0) g0(g, G2, t); try { for (const d of spots(key)) fn(g, d, t); } catch (e) { /* scenery never breaks the board */ } };
    return TH;
  };
})();
