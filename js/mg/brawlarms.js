'use strict';
// Fourfold Clash: every hero's OWN weapon and OWN power-up. Nothing is shared: each weapon has its own art,
// swing, firing style and special; each power-up has its own effect and look. games7.js calls in through BRAWLX.
(function () {
  const OUT = 'rgba(14,10,22,0.92)';
  const lg = (g, x0, y0, x1, y1, st) => { const gr = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, k) => gr.addColorStop(k / (st.length - 1), c)); return gr; };
  const sh = (g, fill, path, lw = 2) => { g.beginPath(); path(); g.fillStyle = fill; g.fill(); if (lw) { g.strokeStyle = OUT; g.lineWidth = lw; g.stroke(); } };
  const steel = (g, h) => lg(g, 0, -h, 0, h, ['#ffffff', '#dfe6ee', '#9aa6b4', '#5c6674', '#c8d0da']);
  const dark = (g, y0, y1) => lg(g, 0, y0, 0, y1, ['#5a616c', '#3a4048', '#1e2228', '#2e333a']);
  const wood = (g, x0, x1, w, c = '#9a6430') => { sh(g, lg(g, 0, -w / 2, 0, w / 2, [Char.shade(c, 0.4), c, Char.shade(c, -0.45)]), () => MGH.rr(g, x0, -w / 2, x1 - x0, w, w / 2), 1.8);
    g.strokeStyle = 'rgba(60,30,10,0.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + 4, -w * 0.15); g.lineTo(x1 - 4, -w * 0.1); g.stroke(); };
  const wrap = (g, x0, x1, w, col) => { sh(g, lg(g, 0, -w / 2, 0, w / 2, [Char.shade(col, 0.35), col, Char.shade(col, -0.4)]), () => MGH.rr(g, x0, -w / 2, x1 - x0, w, w * 0.35), 1.6);
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1.2; for (let x = x0 + 3; x < x1 - 1; x += 4) { g.beginPath(); g.moveTo(x, -w / 2 + 1); g.lineTo(x + 3, w / 2 - 1); g.stroke(); } };
  const shine = (g, x0, y0, x1, y1, a = 0.85) => { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const glint = (g, x, y, t) => { const k = (Math.sin(t * 2.3 + x) + 1) / 2; if (k > 0.85) { g.fillStyle = `rgba(255,255,255,${(k - 0.85) * 6})`; g.beginPath(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, rr = q % 2 ? 1.5 : 7; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } };
  const flame = (g, x, y, h, w, t, k = 0) => { const f = Math.sin(t * 18 + k * 2.1) * 0.25 + 1, hh = h * f; const fg = g.createLinearGradient(x, y, x, y - hh); fg.addColorStop(0, 'rgba(255,80,20,0.9)'); fg.addColorStop(0.5, 'rgba(255,180,40,0.85)'); fg.addColorStop(1, 'rgba(255,250,200,0)');
    g.fillStyle = fg; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.6, y - hh * 0.6, x + Math.sin(t * 9 + k) * w * 0.4, y - hh); g.quadraticCurveTo(x + w * 0.6, y - hh * 0.6, x + w, y); g.closePath(); g.fill(); };
  const zig = (g, x0, y0, x1, y1, n, amp, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); for (let k = 1; k < n; k++) { const q = k / n; g.lineTo(x0 + (x1 - x0) * q + R.range(-amp, amp), y0 + (y1 - y0) * q + R.range(-amp, amp)); } g.lineTo(x1, y1); g.stroke(); };

  // ======================================================================= weapon art (x runs out from the hand)
  const ART = {
    boomerang(g, W, t) { // carved hardwood boomerang with painted bands
      const path = () => { g.moveTo(-6, -4); g.quadraticCurveTo(26, -10, 58, -34); g.quadraticCurveTo(66, -36, 66, -28); g.quadraticCurveTo(40, -2, 6, 7); g.quadraticCurveTo(-8, 8, -6, -4); g.closePath(); };
      sh(g, lg(g, 0, -34, 20, 8, ['#f0c890', '#b0743a', '#6a3a14']), path);
      g.save(); g.beginPath(); path(); g.clip(); for (const [x, c] of [[18, '#ffffff'], [30, '#5ac8f0'], [44, '#ffffff']]) { g.fillStyle = c; g.save(); g.translate(x, -10 - (x - 18) * 0.6); g.rotate(-0.7); g.fillRect(-3, -14, 5, 28); g.restore(); } g.restore();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(2, -4); g.quadraticCurveTo(30, -10, 56, -30); g.lineTo(58, -27); g.quadraticCurveTo(30, -6, 4, -1); g.closePath(); g.fill(); glint(g, 56, -30, t); },
    bat(g, W, t) { // a varsity baseball bat with taped grip, ringed in live flame
      for (let k = 0; k < 6; k++) flame(g, 36 + k * 9, -6, 18 + (k % 2) * 6, 6, t, k);
      sh(g, lg(g, 0, -10, 0, 10, ['#fbe2b6', '#d09a58', '#7a4a1a']), () => { g.moveTo(-12, -3.6); g.lineTo(18, -4); g.quadraticCurveTo(50, -9.5, 80, -9.5); g.quadraticCurveTo(89, -9.5, 89, 0); g.quadraticCurveTo(89, 9.5, 80, 9.5); g.quadraticCurveTo(50, 9.5, 18, 4); g.lineTo(-12, 3.6); g.closePath(); });
      sh(g, '#2a2a30', () => g.ellipse(-14, 0, 3.4, 6.5, 0, 0, 7), 1.5);
      wrap(g, -12, 14, 7.6, '#2a2a34'); g.fillStyle = '#d8362a'; g.fillRect(44, -8.4, 5, 16.8); g.fillStyle = '#ffc23a'; g.fillRect(50, -8.6, 2.5, 17.2);
      g.fillStyle = 'rgba(40,20,10,0.55)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(62 + k * 6, 3, 2.2, 1.2, 0, 0, 7); g.fill(); } // ball scuffs
      shine(g, 20, -3, 84, -7); glint(g, 80, -6, t); },
    pickaxe(g, W, t) { // ash haft and a forged double pick
      wood(g, -12, 70, 8, '#a8743a'); wrap(g, -12, 8, 9, '#5a3a24');
      sh(g, steel(g, 8), () => { g.moveTo(58, -8); g.quadraticCurveTo(60, -30, 88, -46); g.quadraticCurveTo(70, -22, 70, -6); g.lineTo(70, 6); g.quadraticCurveTo(70, 22, 88, 46); g.quadraticCurveTo(60, 30, 58, 8); g.closePath(); });
      sh(g, dark(g, -9, 9), () => MGH.rr(g, 56, -9, 16, 18, 3), 1.6); g.fillStyle = '#c8c8d0'; g.beginPath(); g.arc(64, 0, 2.4, 0, 7); g.fill();
      shine(g, 62, -10, 84, -40); glint(g, 86, -44, t); },
    brush(g, W, t) { // a chimney sweep's brush: long sooty pole and a round head of bristles
      wood(g, -14, 74, 6, '#5a4a3a'); wrap(g, -14, 4, 7, '#2a2a30');
      sh(g, dark(g, -6, 6), () => MGH.rr(g, 72, -5, 10, 10, 2), 1.4);
      for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2, r = 24 + Math.sin(k * 7) * 3; g.strokeStyle = k % 3 ? '#2a2a2e' : '#5a5a62'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(92, 0); g.lineTo(92 + Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
      g.fillStyle = '#18181c'; g.beginPath(); g.arc(92, 0, 7, 0, 7); g.fill(); if (Math.random() < 0.2) { g.fillStyle = 'rgba(40,40,44,0.4)'; g.beginPath(); g.arc(92 + R.range(-20, 20), R.range(-20, 20), 4, 0, 7); g.fill(); } },
    umbrella(g, W, t) { // a furled umbrella with a J handle and a rainbow canopy
      g.strokeStyle = '#3a2414'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-2, 0); g.lineTo(-12, 0); g.arc(-12, 9, 9, -Math.PI / 2, Math.PI / 2, true); g.stroke();
      g.strokeStyle = '#7a5a3a'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-2, 0); g.lineTo(-12, 0); g.arc(-12, 9, 9, -Math.PI / 2, Math.PI / 2, true); g.stroke();
      sh(g, steel(g, 2), () => g.rect(-2, -1.6, 96, 3.2), 1);
      const cols = ['#ff6a8a', '#ffd34d', '#6ad86a', '#5ab8ff']; for (let k = 0; k < 4; k++) sh(g, cols[k], () => { g.moveTo(14, -1); g.quadraticCurveTo(40, -9 + k * 2.5, 80, -1.5 + k * 0.6); g.lineTo(80, 1.5); g.quadraticCurveTo(40, -2 + k * 3.6, 14, 1); g.closePath(); }, 1);
      sh(g, '#e8c040', () => g.arc(96, 0, 3, 0, 7), 1); },
    sledge(g, W, t) { // a long sledgehammer with a blocky iron head
      wood(g, -12, 72, 8, '#c8904a'); wrap(g, -12, 10, 9.4, '#3a2a1a');
      sh(g, dark(g, -24, 24), () => MGH.rr(g, 62, -24, 34, 48, 4)); sh(g, lg(g, 0, -24, 0, 24, ['#8a929e', '#4a525e']), () => g.rect(62, -24, 34, 8), 1.2);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(66, -14, 4, 34); g.fillStyle = 'rgba(0,0,0,0.25)'; for (const [x, y] of [[84, 10], [78, -6], [90, 0]]) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
      sh(g, '#b0a690', () => MGH.rr(g, 58, -6, 8, 12, 2), 1.2); glint(g, 92, -18, t); },
    shears(g, W, t) { // garden shears that snip open and closed
      const o = 0.12 + Math.max(0, Math.sin(t * 5)) * 0.18;
      for (const s of [-1, 1]) { g.save(); g.rotate(s * o); sh(g, steel(g, 6), () => { g.moveTo(18, -2 * s); g.quadraticCurveTo(50, -8 * s, 82, -1 * s); g.lineTo(18, 3 * s); g.closePath(); }, 1.6); g.restore(); }
      for (const s of [-1, 1]) { g.save(); g.rotate(-s * o * 0.6); wrap(g, -14, 14, 7, '#4f8a2c'); g.restore(); }
      sh(g, '#d0d4dc', () => g.arc(16, 0, 4.5, 0, 7), 1.4); g.fillStyle = '#ff8ab8'; g.beginPath(); g.arc(16, 0, 2, 0, 7); g.fill(); glint(g, 70, -4, t); },
    hockey(g, W, t) { // a composite hockey stick with a taped blade
      sh(g, lg(g, 0, -4, 0, 4, ['#ffffff', '#e8324a', '#8a1a2a']), () => g.rect(-14, -3.5, 86, 7), 1.6);
      wrap(g, -14, 6, 8, '#1a1a20'); g.fillStyle = '#ffffff'; g.font = 'bold 6px sans-serif'; g.fillText('FROST', 20, 2.5);
      sh(g, lg(g, 0, 0, 0, 22, ['#f4f4f8', '#c8ccd6']), () => { g.moveTo(68, -3.5); g.lineTo(74, -3.5); g.quadraticCurveTo(80, 14, 100, 18); g.lineTo(100, 26); g.quadraticCurveTo(72, 24, 66, 4); g.closePath(); }, 1.6);
      g.strokeStyle = '#2a3a6a'; g.lineWidth = 1.4; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(78 + k * 5, 12 + k * 2.5); g.lineTo(76 + k * 5, 24); g.stroke(); } },
    guitar(g, W, t) { // an electric guitar swung by the neck
      sh(g, lg(g, 0, -4, 0, 4, ['#d8a868', '#9a6430']), () => g.rect(-14, -3.5, 66, 7), 1.4);
      g.strokeStyle = '#d8d8e0'; g.lineWidth = 0.8; for (let x = -4; x < 50; x += 7) { g.beginPath(); g.moveTo(x, -3.5); g.lineTo(x, 3.5); g.stroke(); }
      sh(g, '#2a2a30', () => MGH.rr(g, -24, -5, 12, 10, 3), 1.2); g.fillStyle = '#c8c8d0'; for (const y of [-5.5, 5.5]) for (const x of [-21, -16]) { g.beginPath(); g.arc(x, y, 1.4, 0, 7); g.fill(); }
      sh(g, lg(g, 50, -26, 100, 26, ['#fff6a0', '#ffd93a', '#7a3cc8']), () => { g.moveTo(50, -8); g.quadraticCurveTo(54, -24, 70, -22); g.quadraticCurveTo(78, -14, 84, -22); g.quadraticCurveTo(104, -24, 104, 0); g.quadraticCurveTo(104, 26, 80, 24); g.quadraticCurveTo(56, 26, 52, 10); g.closePath(); });
      sh(g, '#1a1a20', () => MGH.rr(g, 64, -8, 5, 16, 1), 1); sh(g, '#1a1a20', () => MGH.rr(g, 76, -8, 5, 16, 1), 1); sh(g, '#c8c8d0', () => MGH.rr(g, 88, -6, 6, 12, 1), 1);
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.6; for (const y of [-2, 0, 2]) { g.beginPath(); g.moveTo(-12, y); g.lineTo(92, y); g.stroke(); }
      zig(g, 54, -6, 100, -16, 5, 3, 'rgba(255,250,160,' + (0.4 + Math.random() * 0.4) + ')', 1.4); },
    whip(g, W, t) { // a braided leather bullwhip
      wrap(g, -12, 14, 8, '#6a4020'); sh(g, '#c8a050', () => g.arc(-13, 0, 4, 0, 7), 1.2);
      g.strokeStyle = '#4a2a12'; g.lineWidth = 5; g.lineCap = 'round'; const pts = []; for (let k = 0; k <= 20; k++) { const q = k / 20; pts.push([14 + q * 100, Math.sin(q * 5 - t * 7) * 10 * q + q * 6]); }
      g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.strokeStyle = '#8a5a2a'; g.lineWidth = 2.6; g.stroke();
      g.strokeStyle = 'rgba(255,220,160,0.6)'; g.lineWidth = 1; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]);
      const e = pts[20]; g.strokeStyle = '#e8d0a0'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(e[0], e[1]); g.lineTo(e[0] + 8, e[1] - 3); g.stroke(); },
    moonscythe(g, W, t) { // a night-black snath with a crescent-moon blade and drifting stars
      wood(g, -14, 80, 6, '#2a2f6a'); for (let k = 0; k < 5; k++) { g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(4 + k * 15, Math.sin(k * 2) * 1.5, 1.2, 0, 7); g.fill(); }
      MGH.glow(g, 66, -30, 40, 'rgba(200,190,255,0.35)');
      sh(g, lg(g, 40, -60, 90, 0, ['#ffffff', '#fff3b0', '#c8b8ff']), () => { g.moveTo(84, -2); g.quadraticCurveTo(100, -50, 30, -62); g.quadraticCurveTo(80, -40, 74, -2); g.closePath(); });
      g.fillStyle = 'rgba(120,110,200,0.4)'; for (const [x, y, r] of [[78, -30, 3], [60, -48, 2.2], [84, -14, 1.8]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      for (let k = 0; k < 3; k++) { const a = t * 2 + k * 2.1; MGH.star(g, 66 + Math.cos(a) * 30, -30 + Math.sin(a) * 22, 3, '#fff6c8', t * 3, false); } },
    micstand(g, W, t) { // a chrome mic stand with a ball grille and a cable loop
      sh(g, steel(g, 2.6), () => g.rect(-14, -2.6, 84, 5.2), 1.2); sh(g, '#1a1a20', () => MGH.rr(g, 34, -4, 10, 8, 2), 1);
      sh(g, '#2a2a30', () => MGH.rr(g, 66, -5, 16, 10, 3), 1.2);
      const gg = g.createRadialGradient(90, -4, 1, 92, 0, 12); gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.5, '#b8bcc8'); gg.addColorStop(1, '#4a4e58'); sh(g, gg, () => g.arc(92, 0, 11, 0, 7), 1.6);
      g.strokeStyle = 'rgba(30,30,40,0.5)'; g.lineWidth = 0.8; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(82, k * 4); g.lineTo(102, k * 4); g.stroke(); g.beginPath(); g.moveTo(92 + k * 4, -10); g.lineTo(92 + k * 4, 10); g.stroke(); }
      g.strokeStyle = '#ff6ad8'; g.lineWidth = 2; g.beginPath(); g.moveTo(74, 5); g.bezierCurveTo(60, 30, 20, 10, 6, 22); g.stroke();
      for (let k = 0; k < 2; k++) { const q = (t * 1.5 + k * 0.5) % 1; g.strokeStyle = `rgba(255,106,216,${1 - q})`; g.lineWidth = 2; g.beginPath(); g.arc(92, 0, 14 + q * 18, -0.8, 0.8); g.stroke(); } },
    magnet(g, W, t) { // a giant horseshoe magnet with steel pole tips
      wrap(g, -12, 22, 10, '#3a3a44');
      sh(g, lg(g, 22, -30, 22, 30, ['#ff8a8a', '#e8323e', '#8a1a20']), () => { g.moveTo(22, -8); g.lineTo(52, -8); g.arc(52, -26, 18, Math.PI / 2, -Math.PI / 2, true); g.lineTo(90, -44); g.lineTo(90, -30); g.lineTo(52, -30); g.arc(52, -26, 4, -Math.PI / 2, Math.PI / 2); g.lineTo(22, -22); g.closePath(); }, 1.8);
      g.save(); g.scale(1, -1); g.translate(0, 0); g.restore();
      sh(g, lg(g, 22, 8, 22, 44, ['#8aa0ff', '#3a6aff', '#1a2a8a']), () => { g.moveTo(22, 8); g.lineTo(52, 8); g.arc(52, 26, 18, -Math.PI / 2, Math.PI / 2); g.lineTo(90, 44); g.lineTo(90, 30); g.lineTo(52, 30); g.arc(52, 26, 4, Math.PI / 2, -Math.PI / 2, true); g.lineTo(22, 22); g.closePath(); }, 1.8);
      sh(g, steel(g, 8), () => g.rect(90, -44, 12, 14), 1.4); sh(g, steel(g, 8), () => g.rect(90, 30, 12, 14), 1.4); sh(g, dark(g, -24, 24), () => MGH.rr(g, 18, -24, 8, 48, 3), 1.4);
      for (let k = 0; k < 3; k++) { const q = (t * 1.2 + k / 3) % 1; g.strokeStyle = `rgba(200,220,255,${0.6 * (1 - q)})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(104, -37); g.bezierCurveTo(118 + q * 30, -30, 118 + q * 30, 30, 104, 37); g.stroke(); } },
    lantern(g, W, t) { // a spirit lantern swinging from a crook
      wood(g, -14, 60, 6, '#4a3a5a'); g.strokeStyle = '#4a3a5a'; g.lineWidth = 6; g.beginPath(); g.arc(60, -12, 12, Math.PI / 2, -0.2, true); g.stroke();
      const sw = Math.sin(t * 3) * 0.3; g.save(); g.translate(72, -14); g.rotate(sw);
      g.strokeStyle = '#8a8a96'; g.lineWidth = 1.6; g.beginPath(); for (let k = 0; k < 4; k++) g.arc(0, 4 + k * 5, 2, 0, 7); g.stroke();
      g.translate(0, 26); MGH.glow(g, 0, 8, 40, 'rgba(140,220,255,0.5)');
      sh(g, dark(g, -3, 3), () => MGH.rr(g, -12, -4, 24, 6, 2), 1.2);
      sh(g, 'rgba(180,240,255,0.35)', () => MGH.rr(g, -10, 2, 20, 24, 3), 1.4);
      flame(g, 0, 20, 16 + Math.sin(t * 9) * 3, 5, t); g.fillStyle = '#e8fcff'; g.beginPath(); g.ellipse(0, 14, 3, 5, 0, 0, 7); g.fill();
      g.strokeStyle = OUT; g.lineWidth = 1.2; for (const x of [-10, 10]) { g.beginPath(); g.moveTo(x, 2); g.lineTo(x, 26); g.stroke(); } sh(g, dark(g, 24, 30), () => MGH.rr(g, -12, 25, 24, 5, 2), 1.2); g.restore(); },
    hourglass(g, W, t) { // a brass-framed hourglass hammer, sand still falling
      wood(g, -12, 56, 7, '#6a3a2a'); wrap(g, -12, 8, 8, '#2a1a14');
      g.save(); g.translate(76, 0); g.rotate(Math.PI / 2);
      sh(g, lg(g, -24, 0, 24, 0, ['#fff3a0', '#ffd34d', '#8a6a1a']), () => { MGH.rr(g, -22, -30, 44, 7, 2); MGH.rr(g, -22, 23, 44, 7, 2); }, 1.4);
      sh(g, 'rgba(220,250,255,0.35)', () => { g.moveTo(-17, -23); g.lineTo(17, -23); g.quadraticCurveTo(14, -4, 3, 0); g.quadraticCurveTo(14, 4, 17, 23); g.lineTo(-17, 23); g.quadraticCurveTo(-14, 4, -3, 0); g.quadraticCurveTo(-14, -4, -17, -23); g.closePath(); }, 1.4);
      const q = (t * 0.25) % 1; g.fillStyle = '#e8c070'; g.beginPath(); g.moveTo(-14 + q * 9, -23 + q * 18); g.lineTo(14 - q * 9, -23 + q * 18); g.lineTo(2, -1); g.lineTo(-2, -1); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-16, 23); g.lineTo(16, 23); g.lineTo(6 - q * 2, 23 - q * 14 - 3); g.lineTo(-6 + q * 2, 23 - q * 14 - 3); g.closePath(); g.fill(); g.fillRect(-0.7, -1, 1.4, 23 - q * 14);
      for (const x of [-20, 20]) sh(g, lg(g, 0, -24, 0, 24, ['#fff3a0', '#c8902a']), () => g.rect(x - 1.5, -23, 3, 46), 1); g.restore(); glint(g, 96, -20, t); },
    quill(g, W, t) { // a giant feather quill with a steel nib dripping ink
      sh(g, lg(g, 0, -14, 0, 14, ['#ffffff', '#e8e4f0', '#a8a4c0']), () => { g.moveTo(-14, 0); g.quadraticCurveTo(10, -18, 60, -8); g.lineTo(66, 0); g.lineTo(60, 6); g.quadraticCurveTo(10, 14, -14, 0); g.closePath(); }, 1.6);
      g.strokeStyle = 'rgba(80,70,110,0.5)'; g.lineWidth = 0.9; for (let x = -6; x < 58; x += 4) { g.beginPath(); g.moveTo(x, -0.5); g.lineTo(x + 6, -9 + Math.abs(x - 26) * 0.08); g.moveTo(x, 0.5); g.lineTo(x + 6, 7 - Math.abs(x - 26) * 0.06); g.stroke(); }
      g.strokeStyle = '#6a6488'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-14, 0); g.lineTo(68, 0); g.stroke();
      sh(g, lg(g, 0, -6, 0, 6, ['#ffffff', '#c8ccd6', '#5c6674']), () => { g.moveTo(64, -5); g.lineTo(96, 0); g.lineTo(64, 5); g.closePath(); }, 1.5); g.strokeStyle = '#14143a'; g.lineWidth = 1; g.beginPath(); g.moveTo(72, 0); g.lineTo(94, 0); g.stroke();
      g.fillStyle = '#14143a'; g.beginPath(); g.arc(78, 0, 1.6, 0, 7); g.fill(); const dq = (t * 1.4) % 1; g.beginPath(); g.ellipse(94, 2 + dq * 18, 2.4, 3.4, 0, 0, 7); g.fill(); },
    lollipop(g, W, t) { // a giant swirl lollipop on a striped stick
      sh(g, '#fffaf0', () => MGH.rr(g, -14, -3.5, 70, 7, 3), 1.4); g.save(); g.beginPath(); g.rect(-14, -3.5, 70, 7); g.clip(); g.fillStyle = '#ff7aa8'; for (let x = -14; x < 56; x += 8) { g.beginPath(); g.moveTo(x, -4); g.lineTo(x + 4, -4); g.lineTo(x + 8, 4); g.lineTo(x + 4, 4); g.closePath(); g.fill(); } g.restore();
      g.save(); g.translate(80, 0); g.rotate(t * 1.5); sh(g, '#ffffff', () => g.arc(0, 0, 26, 0, 7), 2);
      const cs = ['#ff5a8a', '#ffd34d', '#5ad8c8', '#a87aff']; for (let k = 0; k < 4; k++) { g.strokeStyle = cs[k]; g.lineWidth = 5; g.beginPath(); for (let a = 0; a < 9.4; a += 0.2) { const r = a * 2.6; g.lineTo(Math.cos(a + k * Math.PI / 2) * r, Math.sin(a + k * Math.PI / 2) * r); } g.stroke(); }
      g.restore(); g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(70, -12, 8, 4, -0.6, 0, 7); g.fill(); g.strokeStyle = '#ff7aa8'; g.lineWidth = 2; g.beginPath(); g.moveTo(54, -4); g.quadraticCurveTo(50, -14, 58, -14); g.quadraticCurveTo(62, -8, 54, -4); g.stroke(); },
    rapier(g, W, t) { // a slender rapier with a swept basket hilt and a rose on the guard
      wrap(g, -12, 6, 6, '#2a5a2a'); sh(g, '#c8a050', () => g.arc(-14, 0, 3.6, 0, 7), 1.2);
      g.strokeStyle = '#c8a050'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(8, 0, 6, 14, 0, -Math.PI / 2, Math.PI / 2); g.stroke(); g.beginPath(); g.moveTo(6, -12); g.quadraticCurveTo(-8, -10, -10, 0); g.stroke();
      sh(g, steel(g, 2.5), () => { g.moveTo(10, -2.2); g.lineTo(112, -0.6); g.lineTo(118, 0); g.lineTo(112, 0.6); g.lineTo(10, 2.2); g.closePath(); }, 1.2); shine(g, 14, -1, 108, -0.4, 0.9);
      g.fillStyle = '#e8324a'; for (let k = 0; k < 5; k++) { const a = k * 1.26 + t; g.beginPath(); g.ellipse(9 + Math.cos(a) * 3, Math.sin(a) * 3, 4, 2.6, a, 0, 7); g.fill(); } g.fillStyle = '#8a1a2a'; g.beginPath(); g.arc(9, 0, 2, 0, 7); g.fill(); glint(g, 100, -1, t); },
    wrench(g, W, t) { // a heavy pipe wrench venting steam
      sh(g, lg(g, 0, -6, 0, 6, ['#e8a060', '#c8783a', '#6a3a1a']), () => MGH.rr(g, -14, -5.5, 70, 11, 4), 1.6);
      sh(g, steel(g, 16), () => { g.moveTo(54, -10); g.lineTo(90, -16); g.lineTo(94, -6); g.lineTo(70, -4); g.lineTo(70, 4); g.lineTo(54, 8); g.closePath(); }, 1.8);
      sh(g, steel(g, 10), () => { g.moveTo(66, 8); g.lineTo(96, 4); g.lineTo(98, 14); g.lineTo(66, 18); g.closePath(); }, 1.6);
      g.fillStyle = '#5c6674'; for (let x = 72; x < 92; x += 4) { g.fillRect(x, -7, 2, 3); g.fillRect(x, 4.5, 2, 3); }
      sh(g, lg(g, 0, -4, 0, 4, ['#c8d0da', '#5c6674']), () => g.rect(58, 10, 10, 14), 1.2);
      for (let k = 0; k < 3; k++) { const q = (t * 0.8 + k / 3) % 1; g.fillStyle = `rgba(240,240,250,${0.5 * (1 - q)})`; g.beginPath(); g.arc(92 + q * 10, -18 - q * 30, 4 + q * 10, 0, 7); g.fill(); } },
    warfan(g, W, t) { // an iron-ribbed war fan, opened, with a red sun
      g.save(); g.translate(0, 0); for (let k = 0; k <= 8; k++) { const a = -1.0 + k * 0.25; g.strokeStyle = '#2a2a2a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 74, Math.sin(a) * 74); g.stroke(); }
      sh(g, lg(g, 0, -60, 0, 60, ['#ffffff', '#f4ecd8', '#d8ccb0']), () => { g.arc(0, 0, 76, -1.0, 1.0); g.arc(0, 0, 26, 1.0, -1.0, true); g.closePath(); }, 1.6);
      g.save(); g.beginPath(); g.arc(0, 0, 76, -1.0, 1.0); g.arc(0, 0, 26, 1.0, -1.0, true); g.closePath(); g.clip(); g.fillStyle = '#c8302a'; g.beginPath(); g.arc(50, 0, 16, 0, 7); g.fill();
      g.strokeStyle = 'rgba(80,60,40,0.35)'; g.lineWidth = 1; for (let k = 0; k <= 8; k++) { const a = -1.0 + k * 0.25; g.beginPath(); g.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); g.lineTo(Math.cos(a) * 76, Math.sin(a) * 76); g.stroke(); } g.restore();
      sh(g, '#c8a050', () => g.arc(0, 0, 4, 0, 7), 1.2); g.restore(); },
    katana(g, W, t) { // a neon katana: dark tsuka, square tsuba, glowing pink-and-cyan blade
      wrap(g, -16, 12, 7, '#16141c'); g.fillStyle = '#3affe8'; for (let x = -12; x < 10; x += 6) { g.beginPath(); g.moveTo(x, -3.5); g.lineTo(x + 3, 0); g.lineTo(x, 3.5); g.lineTo(x - 3, 0); g.closePath(); g.fill(); }
      sh(g, '#2a2a34', () => MGH.rr(g, 11, -9, 5, 18, 1.5), 1.4);
      g.save(); g.globalCompositeOperation = 'lighter'; g.shadowColor = '#ff3ad8'; g.shadowBlur = 16;
      sh(g, lg(g, 0, -4, 0, 4, ['#ffffff', '#ff8ae8', '#ff3ad8']), () => { g.moveTo(16, -3); g.quadraticCurveTo(60, -7, 108, -10); g.quadraticCurveTo(110, -6, 104, -5); g.quadraticCurveTo(60, 0, 16, 3); g.closePath(); }, 0);
      g.strokeStyle = '#3affe8'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(16, -3); g.quadraticCurveTo(60, -7, 108, -10); g.stroke(); g.restore(); },
    stinger(g, W, t) { // a bee-striped lance ending in a stinger, honey dripping
      wrap(g, -14, 8, 8, '#2a2a1a');
      sh(g, '#ffd02a', () => { g.moveTo(8, -6); g.lineTo(80, -3); g.lineTo(112, 0); g.lineTo(80, 3); g.lineTo(8, 6); g.closePath(); }, 1.6);
      g.save(); g.beginPath(); g.moveTo(8, -6); g.lineTo(80, -3); g.lineTo(112, 0); g.lineTo(80, 3); g.lineTo(8, 6); g.closePath(); g.clip(); g.fillStyle = '#2a2a1a'; for (let x = 14; x < 80; x += 14) g.fillRect(x, -8, 6, 16); g.restore();
      sh(g, lg(g, 80, 0, 116, 0, ['#4a3a1a', '#1a1a10']), () => { g.moveTo(82, -2.6); g.lineTo(118, 0); g.lineTo(82, 2.6); g.closePath(); }, 1);
      const q = (t * 0.9) % 1; g.fillStyle = 'rgba(255,190,40,0.9)'; g.beginPath(); g.ellipse(46, 6 + q * 12, 2.4, 3.6 + q * 2, 0, 0, 7); g.fill();
      for (const s of [-1, 1]) { g.fillStyle = 'rgba(220,240,255,0.55)'; g.beginPath(); g.ellipse(14, s * 10, 9, 4, s * 0.5 + Math.sin(t * 40) * 0.3, 0, 7); g.fill(); } },
    halberd(g, W, t) { // a crimson halberd: axe blade, back hook and a spike
      wood(g, -14, 98, 6, '#2a1a24'); for (let k = 0; k < 3; k++) sh(g, '#c8a050', () => g.rect(14 + k * 26, -4, 4, 8), 1);
      sh(g, lg(g, 70, -40, 100, 0, ['#ffffff', '#c8ccd6', '#5c6674']), () => { g.moveTo(76, -3); g.quadraticCurveTo(70, -24, 80, -40); g.quadraticCurveTo(98, -32, 100, -3); g.closePath(); }, 1.6);
      g.fillStyle = '#d0243e'; g.beginPath(); g.moveTo(78, -6); g.quadraticCurveTo(74, -22, 81, -34); g.lineTo(84, -32); g.quadraticCurveTo(78, -20, 82, -6); g.closePath(); g.fill();
      sh(g, steel(g, 6), () => { g.moveTo(84, 3); g.quadraticCurveTo(92, 14, 86, 24); g.lineTo(90, 6); g.closePath(); }, 1.4);
      sh(g, steel(g, 4), () => { g.moveTo(98, -3.5); g.lineTo(128, 0); g.lineTo(98, 3.5); g.closePath(); }, 1.4); sh(g, '#d0243e', () => g.arc(92, 0, 3.5, 0, 7), 1.2); glint(g, 96, -30, t); },
    javelin(g, W, t) { // Aurelion's golden thunderbolt javelin
      sh(g, lg(g, 0, -4, 0, 4, ['#fff6c8', '#ffd34d', '#8a6a1a']), () => MGH.rr(g, -14, -3, 104, 6, 3), 1.4);
      for (const x of [10, 40, 70]) sh(g, '#fffbe0', () => g.rect(x, -4.5, 4, 9), 1);
      g.save(); g.shadowColor = '#fff3a0'; g.shadowBlur = 14;
      sh(g, lg(g, 90, -10, 130, 10, ['#ffffff', '#fff3a0', '#ffd34d']), () => { g.moveTo(90, -5); g.lineTo(108, -10); g.lineTo(104, -2); g.lineTo(130, 0); g.lineTo(104, 4); g.lineTo(110, 10); g.lineTo(90, 5); g.closePath(); }, 1.4); g.restore();
      if (Math.random() < 0.6) zig(g, 20 + Math.random() * 60, 0, 40 + Math.random() * 80, R.range(-14, 14), 4, 4, 'rgba(255,250,200,0.8)', 1.2); },
    // ---------------- guns (drawn level; muzzle near x ≈ 95)
    soaker(g, W, t) { // a pump-action water blaster with a sloshing tank
      sh(g, lg(g, 0, -10, 0, 10, ['#8ac8ff', '#3a8ae8', '#1a4a9a']), () => { g.moveTo(-34, -6); g.lineTo(60, -8); g.lineTo(60, 6); g.lineTo(-30, 8); g.quadraticCurveTo(-40, 6, -34, -6); g.closePath(); });
      sh(g, '#ffd34d', () => { g.moveTo(-6, 6); g.lineTo(6, 6); g.lineTo(2, 20); g.lineTo(-10, 18); g.closePath(); }); sh(g, '#ffd34d', () => MGH.rr(g, 24, 6, 22, 9, 4));
      sh(g, 'rgba(200,235,255,0.45)', () => MGH.rr(g, -16, -26, 46, 18, 8), 1.6); const s = Math.sin(t * 5) * 2; g.fillStyle = 'rgba(70,150,255,0.75)'; g.beginPath(); g.moveTo(-13, -14 + s); g.quadraticCurveTo(8, -18 - s, 27, -14 + s); g.lineTo(27, -10); g.lineTo(-13, -10); g.closePath(); g.fill();
      sh(g, '#ff6a8a', () => MGH.rr(g, 2, -30, 8, 6, 2), 1.2); sh(g, lg(g, 0, -5, 0, 5, ['#ffe680', '#ff9a3a']), () => MGH.rr(g, 60, -5, 30, 9, 3)); sh(g, '#ff6a3a', () => MGH.rr(g, 88, -4, 6, 7, 2), 1.2);
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-28, -5, 80, 2); },
    flamer(g, W, t) { // a fuel-tank flamethrower with a heat-shielded barrel and a pilot light
      sh(g, lg(g, 0, 4, 0, 24, ['#ff8a5a', '#c8302a', '#6a1a10']), () => MGH.rr(g, -30, 6, 50, 17, 8)); g.fillStyle = '#ffd34d'; g.fillRect(-20, 8, 4, 13); g.fillRect(6, 8, 4, 13);
      sh(g, dark(g, -10, 6), () => MGH.rr(g, -36, -10, 62, 16, 4)); sh(g, dark(g, 6, 18), () => { g.moveTo(-4, 6); g.lineTo(4, 6); g.lineTo(0, 18); g.lineTo(-8, 17); g.closePath(); });
      sh(g, lg(g, 0, -8, 0, 4, ['#8a929e', '#3a4048']), () => MGH.rr(g, 24, -8, 60, 12, 3)); g.fillStyle = '#121418'; for (let x = 30; x < 80; x += 6) g.fillRect(x, -6, 2.5, 8);
      sh(g, dark(g, -6, 6), () => MGH.rr(g, 82, -6, 12, 10, 2), 1.2); MGH.glow(g, 98, -1, 14, 'rgba(120,180,255,0.7)'); g.fillStyle = '#9ad0ff'; g.beginPath(); g.ellipse(99, -1, 4, 2.5, 0, 0, 7); g.fill(); flame(g, 99, 2, 9, 3, t); },
    crossbow(g, W, t) { // a light crossbow: walnut stock, white-gold prod and a loaded star bolt
      sh(g, lg(g, 0, -6, 0, 10, ['#c8904a', '#8a5a2a', '#4a2a10']), () => { g.moveTo(-40, -2); g.lineTo(70, -4); g.lineTo(70, 4); g.lineTo(-10, 6); g.lineTo(-40, 12); g.closePath(); });
      sh(g, dark(g, 4, 16), () => { g.moveTo(0, 4); g.lineTo(8, 4); g.lineTo(4, 16); g.lineTo(-4, 15); g.closePath(); });
      sh(g, lg(g, 60, -40, 60, 40, ['#fffaf0', '#ffcf3a', '#fffaf0']), () => { g.moveTo(58, -2); g.quadraticCurveTo(70, -24, 62, -42); g.lineTo(66, -42); g.quadraticCurveTo(76, -22, 64, 0); g.quadraticCurveTo(76, 22, 66, 42); g.lineTo(62, 42); g.quadraticCurveTo(70, 24, 58, 2); g.closePath(); }, 1.5);
      g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(63, -41); g.lineTo(30, 0); g.lineTo(63, 41); g.stroke();
      sh(g, steel(g, 2), () => g.rect(30, -5.5, 64, 3), 1); MGH.star(g, 96, -4, 5, '#fff6c8', t * 4, false); },
    gravgun(g, W, t) { // a graviton projector with three claws around a swirling core
      sh(g, lg(g, 0, -14, 0, 14, ['#c8a8ff', '#6a3ac8', '#2a1060']), () => MGH.rr(g, -36, -12, 80, 24, 8)); sh(g, dark(g, 8, 22), () => { g.moveTo(-6, 10); g.lineTo(4, 10); g.lineTo(0, 22); g.lineTo(-10, 21); g.closePath(); });
      g.fillStyle = '#1a0a3a'; for (let x = -26; x < 36; x += 10) g.fillRect(x, -10, 5, 20);
      const cx = 74; MGH.glow(g, cx, 0, 34, 'rgba(160,100,255,0.6)'); g.save(); g.translate(cx, 0); g.rotate(t * 6); for (let k = 0; k < 3; k++) { g.rotate(Math.PI * 2 / 3); g.strokeStyle = `rgba(220,200,255,0.8)`; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 9, 0, 2.2); g.stroke(); } g.restore();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, 0, 3.5, 0, 7); g.fill();
      for (const a of [-1.0, 0, 1.0]) { g.save(); g.translate(48, 0); g.rotate(a); sh(g, steel(g, 4), () => { g.moveTo(0, -3); g.quadraticCurveTo(26, -6, 44, 0); g.lineTo(40, 3); g.quadraticCurveTo(22, 2, 0, 3); g.closePath(); }, 1.4); g.restore(); } },
    blowgun(g, W, t) { // a long cane blowgun with a carved mouthpiece and a poison dart quiver
      sh(g, lg(g, 0, -4, 0, 4, ['#d8e8a0', '#8aa04a', '#3a4a1a']), () => MGH.rr(g, -44, -3.2, 158, 6.4, 3), 1.4);
      for (let x = -30; x < 110; x += 22) sh(g, '#5a3a1a', () => g.rect(x, -3.8, 3, 7.6), 0.8);
      sh(g, '#9aff3a', () => MGH.rr(g, -50, -5, 10, 10, 3), 1.2); sh(g, '#5a3a1a', () => MGH.rr(g, -16, 4, 14, 18, 4), 1.2);
      for (let k = 0; k < 3; k++) { g.strokeStyle = '#2a2a1a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-12 + k * 4, 4); g.lineTo(-12 + k * 4, -4); g.stroke(); g.fillStyle = '#9aff3a'; g.beginPath(); g.arc(-12 + k * 4, -5, 1.8, 0, 7); g.fill(); }
      if (Math.random() < 0.3) { g.fillStyle = 'rgba(154,255,58,0.8)'; g.beginPath(); g.arc(114, R.range(-2, 2), 1.6, 0, 7); g.fill(); } },
    bubblegun(g, W, t) { // a toy bubble blaster: soap bottle, trigger and a wand ring
      sh(g, lg(g, 0, -12, 0, 12, ['#ffd0ec', '#ff7ab8', '#a83a78']), () => { g.moveTo(-30, -8); g.quadraticCurveTo(10, -14, 50, -6); g.lineTo(50, 6); g.quadraticCurveTo(10, 12, -30, 8); g.closePath(); });
      sh(g, '#8ad8ff', () => { g.moveTo(-4, 8); g.lineTo(6, 8); g.lineTo(2, 22); g.lineTo(-8, 21); g.closePath(); });
      sh(g, 'rgba(200,240,255,0.5)', () => MGH.rr(g, 6, -28, 18, 20, 6), 1.4); g.fillStyle = 'rgba(140,210,255,0.7)'; g.fillRect(8, -20, 14, 10); sh(g, '#ffffff', () => MGH.rr(g, 10, -32, 10, 5, 2), 1);
      sh(g, '#8ad8ff', () => g.rect(50, -2.5, 28, 5), 1.2); g.strokeStyle = '#8ad8ff'; g.lineWidth = 4; g.beginPath(); g.ellipse(86, 0, 6, 12, 0, 0, 7); g.stroke(); g.strokeStyle = OUT; g.lineWidth = 1; g.stroke();
      g.fillStyle = `rgba(255,255,255,${0.25 + Math.sin(t * 4) * 0.1})`; g.beginPath(); g.ellipse(86, 0, 4, 10, 0, 0, 7); g.fill();
      for (let k = 0; k < 2; k++) { const q = (t * 0.7 + k * 0.5) % 1; g.strokeStyle = `rgba(200,240,255,${1 - q})`; g.lineWidth = 1.2; g.beginPath(); g.arc(96 + q * 20, -q * 26, 3 + q * 5, 0, 7); g.stroke(); } },
    laser(g, W, t) { // a white sci-fi rifle with glowing cyan coils and a holo sight
      sh(g, lg(g, 0, -10, 0, 10, ['#ffffff', '#e0e6f0', '#9aa4b8']), () => { g.moveTo(-44, -2); g.lineTo(-20, -10); g.lineTo(70, -8); g.lineTo(90, -3); g.lineTo(90, 3); g.lineTo(70, 6); g.lineTo(-10, 6); g.lineTo(-44, 10); g.closePath(); });
      sh(g, dark(g, 4, 18), () => { g.moveTo(-6, 5); g.lineTo(4, 5); g.lineTo(0, 18); g.lineTo(-10, 17); g.closePath(); });
      const p = 0.6 + Math.sin(t * 8) * 0.3; g.fillStyle = `rgba(90,230,255,${p})`; for (let x = 10; x < 64; x += 9) g.fillRect(x, -6, 5, 10); MGH.glow(g, 92, 0, 16, `rgba(90,230,255,${p * 0.8})`);
      sh(g, dark(g, -20, -10), () => MGH.rr(g, 0, -20, 30, 9, 3), 1.2); g.fillStyle = 'rgba(90,230,255,0.6)'; g.beginPath(); g.moveTo(30, -16); g.lineTo(42, -22); g.lineTo(42, -10); g.closePath(); g.fill();
      sh(g, '#5ad8ff', () => g.rect(88, -1.5, 8, 3), 1); },
  };

  // ======================================================================= the roster's weapons
  // cls picks the swing motion and hit shape; the numbers after it override that class for this weapon alone.
  const ARMS = {
    0: { name: 'Gale Boomerang', art: 'boomerang', cls: 'sword', c0: '#dff4ff', c1: '#5ac8f0', spx: 'boomerang', spname: 'Homing Boomerang', dmg: 8.5, base: 290, st: 0.04, act: 0.1, end: 0.12, len: 50 },
    1: { name: 'Super Soaker', art: 'soaker', cls: 'soaker', gun: true, fire: 'water', c0: '#5fb8ff', c1: '#ffd34d', spx: 'hydrojet', spname: 'Hydro Jet', uses: 20, mx: 96, my: -1, noFlash: true },
    2: { name: 'Blazing Bat', art: 'bat', cls: 'sword', c0: '#ff6a3d', c1: '#ffd34d', spx: 'homerun', spname: 'Home Run Fireball', dmg: 12, base: 345, grow: 11, ang: 40, st: 0.09, act: 0.12, end: 0.2, len: 72, w: 130 },
    3: { name: 'Granite Pickaxe', art: 'pickaxe', cls: 'axe', c0: '#a87a48', c1: '#6fae3c', spx: 'rockline', spname: 'Rock Spikes', dmg: 13, ang: 60, len: 70 },
    4: { name: 'Sweep Brush', art: 'brush', cls: 'spear', c0: '#a7acb8', c1: '#2a2a30', spx: 'soot', spname: 'Soot Cloud', dmg: 8, base: 330, lunge: 220, len: 90 },
    5: { name: 'Rainbow Brolly', art: 'umbrella', cls: 'sword', c0: '#ffd23a', c1: '#5ab8ff', spx: 'brolly', spname: 'Brolly Guard', dmg: 9, base: 300, len: 80 },
    6: { name: 'Quarry Sledge', art: 'sledge', cls: 'hammer', c0: '#b0a690', c1: '#ffcc40', spx: 'pound', spname: 'Ground Pound', dmg: 15, base: 350, grow: 12.5, st: 0.18, len: 74 },
    7: { name: 'Garden Shears', art: 'shears', cls: 'sword', c0: '#7ccf4a', c1: '#ff8ab8', spx: 'snip', spname: 'Snip Snip Snip', dmg: 7, base: 260, st: 0.03, act: 0.08, end: 0.09, len: 66 },
    8: { name: 'Glacier Stick', art: 'hockey', cls: 'axe', c0: '#bfe8ff', c1: '#e8324a', spx: 'slapshot', spname: 'Slap Shot', dmg: 10, ang: 30, base: 320, len: 80 },
    9: { name: 'Thunder Guitar', art: 'guitar', cls: 'hammer', c0: '#ffe03a', c1: '#7a3cc8', spx: 'chord', spname: 'Power Chord', dmg: 13, base: 335, len: 80 },
    10: { name: 'Dune Bullwhip', art: 'whip', cls: 'spear', c0: '#e0c48a', c1: '#6a4020', spx: 'crack', spname: 'Whip Crack Yank', dmg: 8, base: 280, w: 190, fx: 120, len: 110, lunge: 80 },
    11: { name: 'Magma Flamethrower', art: 'flamer', cls: 'flamer', gun: true, fire: 'flame', c0: '#ff7a2a', c1: '#5a2a1a', spx: 'firewall', spname: 'Wall of Fire', uses: 26, mx: 98, my: -1, noFlash: true },
    12: { name: 'Dawn Crossbow', art: 'crossbow', cls: 'crossbow', gun: true, fire: 'lbolt', c0: '#fff3b0', c1: '#ffcf3a', spx: 'lightvolley', spname: 'Radiant Volley', uses: 12, mx: 96, my: -4 },
    13: { name: 'Crescent Moon Scythe', art: 'moonscythe', cls: 'scythe', c0: '#c8b8ff', c1: '#2a2f6a', spx: 'eclipse', spname: 'Eclipse Spin', len: 80 },
    14: null, // Rivet: the rocket launcher (built in)
    15: { name: 'Graviton Gun', art: 'gravgun', cls: 'gravgun', gun: true, fire: 'gorb', c0: '#9a6aff', c1: '#2a1060', spx: 'blackhole', spname: 'Black Hole', uses: 10, mx: 80, my: 0 },
    16: { name: 'Feedback Mic', art: 'micstand', cls: 'staff', c0: '#ff6ad8', c1: '#2a1a2a', spx: 'speaker', spname: 'Speaker Drop', dmg: 9, len: 92 },
    17: { name: 'Viper Blowgun', art: 'blowgun', cls: 'blowgun', gun: true, fire: 'dart', c0: '#9aff3a', c1: '#2a4a1a', spx: 'toxgrenade', spname: 'Toxic Grenade', uses: 14, mx: 114, my: 0, noFlash: true },
    18: { name: 'Horseshoe Magnet', art: 'magnet', cls: 'hammer', c0: '#ff4a5a', c1: '#3a6aff', spx: 'magpull', spname: 'Magnetic Pull', dmg: 12, len: 90 },
    19: { name: 'Spirit Lantern', art: 'lantern', cls: 'staff', c0: '#e8f8ff', c1: '#8ac8ff', spx: 'wisps', spname: 'Ghost Flames', dmg: 9, len: 76 },
    20: { name: 'Hourglass Hammer', art: 'hourglass', cls: 'hammer', c0: '#3ad8c8', c1: '#ffd34d', spx: 'timestop', spname: 'Time Stop', dmg: 13, len: 80 },
    21: { name: 'Grand Quill', art: 'quill', cls: 'spear', c0: '#5a6aff', c1: '#14143a', spx: 'inkblots', spname: 'Ink Blots', dmg: 9.5, len: 92 },
    22: { name: 'Bubble Blaster', art: 'bubblegun', cls: 'bubblegun', gun: true, fire: 'bubble', c0: '#ff9ad8', c1: '#8ad8ff', spx: 'megabubble', spname: 'Mega Bubble', uses: 14, mx: 92, my: 0, noFlash: true },
    23: { name: 'Nova Laser Rifle', art: 'laser', cls: 'laser', gun: true, fire: 'laserbolt', c0: '#5ad8ff', c1: '#ffffff', spx: 'beam', spname: 'Hyper Beam', uses: 14, mx: 96, my: 0 },
    24: { name: 'Giant Lollipop', art: 'lollipop', cls: 'hammer', c0: '#ff7aa8', c1: '#fff05a', spx: 'jawbreaker', spname: 'Jawbreaker', dmg: 12.5, len: 84 },
    25: { name: 'Rose Rapier', art: 'rapier', cls: 'spear', c0: '#e8324a', c1: '#3aa84a', spx: 'flurry', spname: 'Petal Flurry', dmg: 9, st: 0.04, act: 0.09, end: 0.12, lunge: 340, len: 110 },
    26: { name: 'Steam Pipe Wrench', art: 'wrench', cls: 'axe', c0: '#c8783a', c1: '#5a3a2a', spx: 'steam', spname: 'Steam Blast', dmg: 13.5, len: 84 },
    27: { name: 'Origami War Fan', art: 'warfan', cls: 'sword', c0: '#f4f0e8', c1: '#c8302a', spx: 'shuriken', spname: 'Paper Shuriken', dmg: 9, w: 120, h: 100, len: 64 },
    28: { name: 'Neon Katana', art: 'katana', cls: 'sword', c0: '#ff3ad8', c1: '#3affe8', spx: 'dashslash', spname: 'Neon Dash', dmg: 11, base: 310, len: 96 },
    29: { name: 'Stinger Lance', art: 'stinger', cls: 'spear', c0: '#ffd02a', c1: '#2a2a1a', spx: 'swarm', spname: 'Bee Swarm', len: 108 },
    30: null, // Rook: the assault rifle (built in)
    31: { name: 'Blood Halberd', art: 'halberd', cls: 'scythe', c0: '#d0243e', c1: '#2a1a24', spx: 'bats', spname: 'Bat Swarm', dmg: 12, len: 110 },
    32: { name: 'Thunderbolt Javelin', art: 'javelin', cls: 'spear', c0: '#ffd34d', c1: '#fff6c8', spx: 'zeus', spname: 'Wrath of Zeus', dmg: 11.5, base: 330, len: 120 },
  };

  window.BRAWLX = { ART, ARMS, lg, sh, flame, zig, glint };
})();
