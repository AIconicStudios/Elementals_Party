'use strict';
// 🎨 ART KIT — shared scenery used to dress up the flatter minigames: parallax hills, mown lawns with flowers,
// an arcade room, a battlefield floor and a space-station wall. Pure drawing helpers (no game state).
Object.assign(MGH, {
  // two layers of rolling hills inside a band [top, top+h], scrolling with the camera (cam)
  hills(g, top, h, cam, cols = ['rgba(120,170,220,0.55)', 'rgba(90,160,110,0.65)'], seed = 0) {
    const layer = (par, amp, base, col, f) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, top + h);
      for (let x = 0; x <= 1280; x += 16) { const wx = x + cam * par + seed * 300; g.lineTo(x, top + base - amp * (0.55 + 0.45 * Math.sin(wx * f) * Math.cos(wx * f * 0.37 + 1.3))); }
      g.lineTo(1280, top + h); g.closePath(); g.fill(); };
    layer(0.12, h * 0.32, h * 0.82, cols[0], 0.006); layer(0.25, h * 0.22, h * 0.95, cols[1], 0.011);
  },
  // a mown lawn: light/dark stripes, little grass tufts, flowers and a few stones
  lawn(g, x0, y0, w, h, t = 0, stripe = 64, flowers = true) {
    g.fillStyle = 'rgba(255,255,255,0.07)'; for (let x = x0; x < x0 + w; x += stripe * 2) g.fillRect(x, y0, stripe, h);
    g.strokeStyle = 'rgba(40,100,30,0.45)'; g.lineWidth = 2;
    for (let k = 0; k < 140; k++) { const gx = x0 + (k * 137.3) % w, gy = y0 + (k * 71.7) % h; g.beginPath(); g.moveTo(gx, gy + 7); g.lineTo(gx - 3, gy); g.moveTo(gx, gy + 7); g.lineTo(gx + 1, gy - 2); g.moveTo(gx, gy + 7); g.lineTo(gx + 4, gy + 1); g.stroke(); }
    if (flowers) for (let k = 0; k < 36; k++) { const fx = x0 + (k * 211.9 + 40) % w, fy = y0 + (k * 97.1 + 20) % h, sw = Math.sin(t * 2 + k) * 1.5;
      g.fillStyle = ['#ffffff', '#ffe14d', '#ff8ab8', '#b88aff'][k % 4]; for (let p = 0; p < 5; p++) { const a = p * 1.2566; g.beginPath(); g.arc(fx + sw + Math.cos(a) * 3, fy + Math.sin(a) * 3, 2.4, 0, 7); g.fill(); }
      g.fillStyle = '#ffcf3a'; g.beginPath(); g.arc(fx + sw, fy, 1.8, 0, 7); g.fill(); }
    for (let k = 0; k < 8; k++) { const sx = x0 + (k * 331 + 90) % w, sy = y0 + (k * 173 + 60) % h; g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(sx + 2, sy + 4, 9, 4, 0, 0, 7); g.fill(); g.fillStyle = '#a8a8a0'; g.beginPath(); g.ellipse(sx, sy, 8, 5, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(sx - 2, sy - 2, 3, 1.5, 0, 0, 7); g.fill(); }
  },
  // a dark arcade hall: neon perspective floor grid, wall glow, flickering marquee lights
  arcadeRoom(g, y0, t) {
    const bg = g.createLinearGradient(0, y0, 0, 720); bg.addColorStop(0, '#1a0a38'); bg.addColorStop(0.6, '#0c0624'); bg.addColorStop(1, '#05030f'); g.fillStyle = bg; g.fillRect(0, y0, 1280, 720 - y0);
    g.save(); g.strokeStyle = 'rgba(255,58,240,0.35)'; g.lineWidth = 2; const hz = 560;
    for (let k = -12; k <= 12; k++) { g.beginPath(); g.moveTo(640 + k * 30, hz); g.lineTo(640 + k * 160, 720); g.stroke(); }
    for (let k = 0; k < 8; k++) { const y = hz + Math.pow((k + (t * 0.6) % 1) / 8, 2) * 160; g.beginPath(); g.moveTo(0, y); g.lineTo(1280, y); g.stroke(); }
    g.restore();
    for (let k = 0; k < 32; k++) { g.fillStyle = `hsla(${k * 40 + t * 60},100%,65%,${0.35 + 0.35 * Math.sin(t * 5 + k)})`; g.beginPath(); g.arc(20 + k * 40, y0 + 18, 4, 0, 7); g.fill(); }
  },
  // a cabinet bezel around a play well (x,y,w,h inner)
  cabinet(g, x, y, w, h, col) {
    g.save(); g.shadowColor = col; g.shadowBlur = 18; const cg = g.createLinearGradient(x - 18, 0, x + w + 18, 0); cg.addColorStop(0, '#2a2240'); cg.addColorStop(0.5, '#3a3060'); cg.addColorStop(1, '#2a2240');
    g.fillStyle = cg; MGH.rr(g, x - 16, y - 16, w + 32, h + 32, 14); g.fill(); g.restore();
    g.strokeStyle = col; g.lineWidth = 3; MGH.rr(g, x - 16, y - 16, w + 32, h + 32, 14); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.08)'; MGH.rr(g, x - 12, y - 12, w + 24, 8, 4); g.fill();
  },
  // a churned battlefield floor (for tank games): olive dirt, tread tracks and scorch marks
  battlefield(g, x0, y0, w, h) {
    const bg = g.createLinearGradient(0, y0, 0, y0 + h); bg.addColorStop(0, '#4a4430'); bg.addColorStop(1, '#3a3424'); g.fillStyle = bg; g.fillRect(x0, y0, w, h);
    for (let k = 0; k < 220; k++) { g.fillStyle = k % 3 ? 'rgba(0,0,0,0.12)' : 'rgba(255,240,200,0.08)'; g.fillRect(x0 + (k * 97.3) % w, y0 + (k * 53.9) % h, 3 + k % 4, 2 + k % 3); }
    g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 5; g.setLineDash([6, 6]);
    for (let k = 0; k < 6; k++) { const yy = y0 + 60 + k * (h / 6); g.beginPath(); g.moveTo(x0, yy); g.bezierCurveTo(x0 + w * 0.3, yy - 40, x0 + w * 0.6, yy + 50, x0 + w, yy - 10); g.stroke(); g.beginPath(); g.moveTo(x0, yy + 14); g.bezierCurveTo(x0 + w * 0.3, yy - 26, x0 + w * 0.6, yy + 64, x0 + w, yy + 4); g.stroke(); }
    g.setLineDash([]);
    for (let k = 0; k < 7; k++) { const sx = x0 + (k * 271 + 120) % w, sy = y0 + (k * 157 + 80) % h, rg = g.createRadialGradient(sx, sy, 2, sx, sy, 34); rg.addColorStop(0, 'rgba(0,0,0,0.4)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.beginPath(); g.arc(sx, sy, 34, 0, 7); g.fill(); }
  },
  // a sci-fi station wall: dark panels, rivets, conduit lights and a starfield window strip
  stationWall(g, y0, h, t, cam = 0) {
    const bg = g.createLinearGradient(0, y0, 0, y0 + h); bg.addColorStop(0, '#141030'); bg.addColorStop(1, '#0a0818'); g.fillStyle = bg; g.fillRect(0, y0, 1280, h);
    const off = -((cam * 0.2) % 160);
    for (let x = off - 160; x < 1280; x += 160) { g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(x + 4, y0, 152, h); g.strokeStyle = 'rgba(140,120,255,0.12)'; g.lineWidth = 2; g.strokeRect(x + 4, y0 + 4, 152, h - 8);
      g.fillStyle = 'rgba(180,170,255,0.25)'; for (let yy = y0 + 14; yy < y0 + h; yy += 60) { g.beginPath(); g.arc(x + 12, yy, 2, 0, 7); g.arc(x + 148, yy, 2, 0, 7); g.fill(); }
      g.fillStyle = `rgba(80,240,255,${0.25 + 0.25 * Math.sin(t * 3 + x * 0.05)})`; g.fillRect(x + 60, y0 + 6, 40, 3); }
  },
});
Object.assign(MGH, {
  // a little snowy pine (x, y = base of the trunk)
  pine(g, x, y, s = 1, snow = true) {
    g.fillStyle = 'rgba(60,90,140,0.18)'; g.beginPath(); g.ellipse(x + 6 * s, y + 2, 20 * s, 6 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#5a3a20'; g.fillRect(x - 3 * s, y - 10 * s, 6 * s, 10 * s);
    for (let l = 0; l < 3; l++) { const w = (24 - l * 5) * s, top = y - (30 + l * 14) * s, bot = y - (6 + l * 13) * s;
      g.fillStyle = ['#24603a', '#2e7444', '#3a8a50'][l]; g.beginPath(); g.moveTo(x, top); g.lineTo(x - w, bot); g.lineTo(x + w, bot); g.closePath(); g.fill();
      if (snow) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.moveTo(x, top); g.lineTo(x - w * 0.45, top + (bot - top) * 0.45); g.quadraticCurveTo(x, top + (bot - top) * 0.6, x + w * 0.45, top + (bot - top) * 0.45); g.closePath(); g.fill(); } }
  },
  // a scrolling snowy verge down both sides of a vertical lane [ox, ox+w], scroll = distance travelled
  snowVerge(g, ox, w, top, bot, scroll, t) {
    for (const side of [0, 1]) { const x0 = side ? ox + w - 26 : ox; const sg = g.createLinearGradient(x0, 0, x0 + 26, 0); sg.addColorStop(side ? 1 : 0, 'rgba(170,200,235,0.75)'); sg.addColorStop(side ? 0 : 1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(x0, top, 26, bot - top); }
    for (let k = 0; k < 10; k++) { const y = top + ((k * 97 + scroll) % (bot - top + 120)) - 60, side = k % 2, x = side ? ox + w - 14 + (k % 3) * 3 : ox + 14 - (k % 3) * 3; MGH.pine(g, x, y, 0.62 + (k % 3) * 0.08); }
    for (let k = 0; k < 26; k++) { const y = top + ((k * 53 + scroll) % (bot - top)), x = ox + 30 + MGH.hash(k * 7) * (w - 60), a = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + k)); g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x - 1, y - 3, 2, 6); g.fillRect(x - 3, y - 1, 6, 2); }
  },
  // patchwork farmland seen from high above (for sky games): fields, hedges, a road, a pond, tiny trees
  farmland(g, x0, y0, w, h, seed = 0) {
    g.fillStyle = '#6ab84a'; g.fillRect(x0, y0, w, h);
    const cols = ['#8ac85a', '#c8b85a', '#5aa84a', '#a8d06a', '#d8c070', '#6a9a3a'];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const fw = w / 4, fh = 40; const x = x0 + c * fw - (r % 2) * fw / 2, y = y0 + r * fh; g.fillStyle = cols[Math.floor(MGH.hash(seed + r * 9 + c) * cols.length)]; g.fillRect(x + 2, y + 2, fw - 4, fh - 4);
      g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 1; for (let q = 6; q < fh - 4; q += 6) { g.beginPath(); g.moveTo(x + 4, y + q); g.lineTo(x + fw - 4, y + q); g.stroke(); } }
    g.fillStyle = '#c8b898'; g.fillRect(x0 + w * 0.68, y0, 6, h);
    g.fillStyle = '#4a8ad8'; g.beginPath(); g.ellipse(x0 + w * 0.2, y0 + 64, 22, 10, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(x0 + w * 0.18, y0 + 61, 8, 3, 0, 0, 7); g.fill();
    for (let k = 0; k < 9; k++) { g.fillStyle = '#2e6a2a'; g.beginPath(); g.arc(x0 + MGH.hash(seed + k * 3) * w, y0 + 10 + MGH.hash(seed + k * 5) * Math.min(h, 200), 5, 0, 7); g.fill(); }
  },
});
Object.assign(MGH, {
  // sand detail over an area: wind ripples, pebbles, footprints and (beach=true) shells, starfish and driftwood
  sandDeco(g, x0, y0, w, h, t = 0, beach = false, seed = 0) {
    const H = n => MGH.hash(n + seed * 101);
    g.strokeStyle = 'rgba(150,110,50,0.18)'; g.lineWidth = 3; for (let k = 0; k < 40; k++) { const x = x0 + H(k) * w, y = y0 + H(k + 50) * h, L = 40 + H(k + 9) * 70; g.beginPath(); g.moveTo(x - L, y); g.quadraticCurveTo(x, y - 10, x + L, y); g.stroke(); }
    for (let k = 0; k < 30; k++) { const x = x0 + H(k + 200) * w, y = y0 + H(k + 300) * h; g.fillStyle = 'rgba(120,90,50,0.35)'; g.beginPath(); g.ellipse(x, y, 3 + H(k) * 3, 2 + H(k + 1) * 2, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.arc(x - 1, y - 1, 1, 0, 7); g.fill(); }
    for (let tr = 0; tr < 3; tr++) { const sx = x0 + H(tr + 400) * w, sy = y0 + H(tr + 410) * h, a = H(tr + 420) * 6.28; for (let k = 0; k < 7; k++) { const px = sx + Math.cos(a) * k * 26 + Math.sin(a) * (k % 2 ? 7 : -7), py = sy + Math.sin(a) * k * 26 * 0.6 - Math.cos(a) * (k % 2 ? 7 : -7); g.fillStyle = 'rgba(140,100,50,0.22)'; g.beginPath(); g.ellipse(px, py, 6, 3.5, a, 0, 7); g.fill(); } }
    if (!beach) return;
    for (let k = 0; k < 10; k++) { const x = x0 + H(k + 500) * w, y = y0 + H(k + 510) * h, r = 7 + H(k) * 4; g.save(); g.translate(x, y); g.rotate(H(k + 3) * 6);
      if (k % 3 === 0) { g.fillStyle = '#ff8a6a'; g.beginPath(); for (let q = 0; q < 10; q++) { const rr = q % 2 ? r * 0.45 : r, an = q * Math.PI / 5; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(0, 0, 1.5, 0, 7); g.fill(); }
      else { g.fillStyle = k % 3 === 1 ? '#fff0e0' : '#ffc8d8'; g.beginPath(); g.moveTo(0, r * 0.6); for (let q = 0; q <= 6; q++) { const an = Math.PI + q / 6 * Math.PI; g.lineTo(Math.cos(an) * r, Math.sin(an) * r * 0.9); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(160,100,80,0.45)'; g.lineWidth = 1; for (let q = 1; q < 6; q++) { const an = Math.PI + q / 6 * Math.PI; g.beginPath(); g.moveTo(0, r * 0.6); g.lineTo(Math.cos(an) * r * 0.9, Math.sin(an) * r * 0.8); g.stroke(); } }
      g.restore(); }
    for (let k = 0; k < 2; k++) { const x = x0 + H(k + 600) * w, y = y0 + H(k + 610) * h; g.save(); g.translate(x, y); g.rotate(H(k + 620) - 0.5); g.fillStyle = 'rgba(0,0,0,0.12)'; MGH.rr(g, -40, 4, 84, 10, 5); g.fill(); g.fillStyle = '#b8a080'; MGH.rr(g, -42, -6, 84, 12, 6); g.fill(); g.strokeStyle = 'rgba(90,70,50,0.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-34, -2); g.lineTo(30, -1); g.moveTo(-30, 2); g.lineTo(24, 3); g.stroke(); g.restore(); }
  },
});
