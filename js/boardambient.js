'use strict';
// Living-board ambience for the party (print) boards: each theme gets its own drifting particles and
// light (petals, confetti, embers, gulls, fireflies, sand, radar), plus a soft bloom and vignette.
// Drawn in screen space over the board and under the HUD.
(() => {
  const H = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  let vig = null;
  const vignette = () => { if (vig) return vig; vig = document.createElement('canvas'); vig.width = 1280; vig.height = 720; const g = vig.getContext('2d'); const gr = g.createRadialGradient(640, 360, 300, 640, 360, 820); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(10,5,30,0.42)'); g.fillStyle = gr; g.fillRect(0, 0, 1280, 720); return vig; };
  // n particles drifting with wind (vx, vy px/s), wrapped round the screen
  const drift = (t, n, vx, vy, seed, f) => { for (let k = 0; k < n; k++) { const s = seed + k * 3.7, sp = 0.6 + H(s) * 0.8; let x = (H(s + 1) * 1400 + t * vx * sp) % 1400, y = (H(s + 2) * 820 + t * vy * sp) % 820; if (x < 0) x += 1400; if (y < 0) y += 820; f(x - 60, y - 50, k, s); } };
  const glowDot = (g, x, y, r, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const sunRays = (g, t, col, x = 1180, y = -60) => { g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 5; k++) { const a = 1.9 + k * 0.17 + Math.sin(t * 0.3 + k) * 0.03, w = 0.035 + H(k) * 0.03; g.fillStyle = col; g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.5 + k * 1.3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a - w) * 1600, y + Math.sin(a - w) * 1600); g.lineTo(x + Math.cos(a + w) * 1600, y + Math.sin(a + w) * 1600); g.closePath(); g.fill(); } g.restore(); };
  const FX = {
    crossing(g, t) { // spring meadow: cherry petals and sparkles in the sunshine
      sunRays(g, t, 'rgba(255,250,200,0.06)');
      drift(t, 26, 40, 34, 1, (x, y, k) => { g.save(); g.translate(x + Math.sin(t * 1.5 + k) * 20, y); g.rotate(t * 1.4 + k); g.fillStyle = k % 3 ? 'rgba(255,170,200,0.85)' : 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(0, 0, 6, 3.5, 0, 0, 7); g.fill(); g.restore(); });
      drift(t, 14, 0, -12, 9, (x, y, k) => { const a = Math.max(0, Math.sin(t * 3 + k * 2)); if (a > 0.6) { g.fillStyle = `rgba(255,255,220,${a})`; g.save(); g.translate(x, y); g.rotate(t); g.fillRect(-1, -7 * a, 2, 14 * a); g.fillRect(-7 * a, -1, 14 * a, 2); g.restore(); } });
    },
    carnival(g, t) { // confetti and balloons floating up
      const C = ['#ff3a8a', '#ffd34d', '#3ad0ff', '#8af06a', '#c88aff', '#ff8a3a'];
      drift(t, 40, 18, 60, 3, (x, y, k) => { g.save(); g.translate(x + Math.sin(t * 2 + k) * 16, y); g.rotate(t * 3 + k); g.scale(1, Math.sin(t * 5 + k)); g.fillStyle = C[k % 6]; g.fillRect(-5, -3, 10, 6); g.restore(); });
      drift(t, 5, 8, -40, 21, (x, y, k) => { const c = C[(k * 2) % 6]; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + 26); g.quadraticCurveTo(x + 6 * Math.sin(t * 2 + k), y + 46, x, y + 66); g.stroke(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 18, 23, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(x - 6, y - 8, 5, 8, -0.4, 0, 7); g.fill(); });
      for (let k = 0; k < 3; k++) { const a = Math.sin(t * 0.7 + k * 2.1) * 0.5; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = ['rgba(255,80,160,0.07)', 'rgba(80,200,255,0.07)', 'rgba(255,220,80,0.07)'][k]; g.beginPath(); g.moveTo(200 + k * 440, 720); g.lineTo(200 + k * 440 + Math.sin(a) * 900 - 120, -40); g.lineTo(200 + k * 440 + Math.sin(a) * 900 + 120, -40); g.closePath(); g.fill(); g.restore(); }
    },
    volcano(g, t) { // embers rising, ash falling, a pulsing heat glow from below
      const pu = 0.5 + 0.5 * Math.sin(t * 1.3); const gr = g.createLinearGradient(0, 720, 0, 360); gr.addColorStop(0, `rgba(255,80,20,${0.18 + pu * 0.1})`); gr.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = gr; g.fillRect(0, 360, 1280, 360);
      g.save(); g.globalCompositeOperation = 'lighter'; drift(t, 36, 10, -70, 5, (x, y, k) => { const fl = 0.5 + 0.5 * Math.sin(t * 9 + k); glowDot(g, x + Math.sin(t * 2 + k) * 14, y, 6 + fl * 4, `rgba(255,${120 + fl * 100},40,0.8)`); }); g.restore();
      drift(t, 30, -14, 26, 13, (x, y) => { g.fillStyle = 'rgba(70,60,60,0.45)'; g.fillRect(x, y, 3, 3); });
    },
    pirate(g, t) { // sea sparkles, gulls gliding past, a breezy haze
      g.save(); g.globalCompositeOperation = 'lighter'; drift(t, 30, 6, 0, 7, (x, y, k) => { const a = Math.max(0, Math.sin(t * 2.5 + k * 1.7)); if (a > 0.5) { g.fillStyle = `rgba(255,255,255,${(a - 0.5) * 1.6})`; g.fillRect(x - 6 * a, y, 12 * a, 2); g.fillRect(x - 1, y - 4 * a, 2, 8 * a); } }); g.restore();
      for (let k = 0; k < 3; k++) { const x = ((t * (50 + k * 14) + k * 500) % 1600) - 160, y = 90 + k * 70 + Math.sin(t * 0.8 + k) * 20, w = Math.sin(t * 6 + k * 2) * 9; g.strokeStyle = 'rgba(40,40,60,0.75)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 16, y - w); g.quadraticCurveTo(x - 8, y - 6, x, y); g.quadraticCurveTo(x + 8, y - 6, x + 16, y - w); g.stroke(); }
    },
    clock(g, t) { // night: twinkling stars, fireflies, drifting stardust
      for (let k = 0; k < 50; k++) { const a = 0.3 + 0.7 * Math.abs(Math.sin(t * (0.6 + H(k)) + k)); g.fillStyle = `rgba(255,255,230,${a * 0.75})`; g.fillRect(H(k + 3) * 1280, H(k + 5) * 260, 2, 2); }
      g.save(); g.globalCompositeOperation = 'lighter'; drift(t, 18, 12, -8, 17, (x, y, k) => { const a = Math.max(0, Math.sin(t * 2 + k * 1.3)); glowDot(g, x + Math.sin(t + k) * 30, y + Math.cos(t * 0.8 + k) * 20, 12, `rgba(220,255,120,${0.65 * a})`); });
      drift(t, 24, 30, 8, 29, (x, y) => { g.fillStyle = 'rgba(200,190,255,0.5)'; g.fillRect(x, y, 2, 2); }); g.restore();
    },
    star(g, t) { this.clock(g, t); const k = Math.floor(t / 4), ph = (t % 4) / 0.8; if (ph < 1) { const x = 200 + H(k) * 900, y = 40 + H(k + 1) * 160; g.strokeStyle = `rgba(255,255,255,${1 - ph})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + ph * 300, y + ph * 120); g.lineTo(x + ph * 300 - 90, y + ph * 120 - 36); g.stroke(); } },
    jungle(g, t) { // falling leaves, fireflies, low mist, light shafts through the canopy
      sunRays(g, t, 'rgba(230,255,180,0.07)', 300, -80);
      const gr = g.createLinearGradient(0, 520, 0, 720); gr.addColorStop(0, 'rgba(220,255,230,0)'); gr.addColorStop(1, 'rgba(220,255,230,0.16)'); g.fillStyle = gr; g.fillRect(0, 520, 1280, 200);
      for (let k = 0; k < 4; k++) { const x = ((t * 18 + k * 400) % 1700) - 200; glowDot(g, x, 660 - k * 20, 260, 'rgba(235,255,240,0.1)'); }
      drift(t, 16, 26, 44, 31, (x, y, k) => { g.save(); g.translate(x + Math.sin(t * 1.3 + k) * 26, y); g.rotate(Math.sin(t * 2 + k) * 0.9); g.fillStyle = ['#4aa83a', '#8ac83a', '#c8a03a'][k % 3]; g.beginPath(); g.ellipse(0, 0, 9, 4.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,60,0,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.stroke(); g.restore(); });
      g.save(); g.globalCompositeOperation = 'lighter'; drift(t, 14, 8, -6, 41, (x, y, k) => { const a = Math.max(0, Math.sin(t * 1.7 + k * 2.3)); glowDot(g, x, y, 10, `rgba(200,255,120,${0.6 * a})`); }); g.restore();
    },
    desert(g, t) { // heat shimmer bands, blowing sand streaks, a blazing sun glare
      glowDot(g, 1180, 40, 340, 'rgba(255,230,150,0.28)');
      g.strokeStyle = 'rgba(255,230,180,0.35)'; g.lineWidth = 1.5; drift(t, 30, 260, 10, 43, (x, y, k) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + H(k) * 40, y + 2); g.stroke(); });
      for (let k = 0; k < 5; k++) { const y = 420 + k * 60 + Math.sin(t * 2 + k) * 6; g.fillStyle = `rgba(255,240,210,${0.035 + 0.02 * Math.sin(t * 3 + k)})`; g.fillRect(0, y, 1280, 14); }
    },
    spy(g, t) { // scanlines, a sweeping radar beam and drifting data specks
      g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = (t * 30) % 4; y < 720; y += 4) g.fillRect(0, y, 1280, 1);
      const a = t * 0.9; g.save(); g.globalCompositeOperation = 'lighter'; g.translate(640, 360); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 900); gr.addColorStop(0, 'rgba(60,255,160,0.10)'); gr.addColorStop(1, 'rgba(60,255,160,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 900, a - 0.4, a); g.closePath(); g.fill(); g.restore();
      g.font = 'bold 12px monospace'; g.fillStyle = 'rgba(90,255,170,0.45)'; drift(t, 22, 0, 30, 47, (x, y, k) => g.fillText(((k * 7 + Math.floor(t * 3)) % 2) ? '1' : '0', x, y));
      const blink = Math.floor(t * 2) % 2; g.fillStyle = blink ? 'rgba(255,40,40,0.9)' : 'rgba(255,40,40,0.25)'; g.beginPath(); g.arc(1240, 680, 6, 0, 7); g.fill();
    },
  };
  Board.printFx = function (g, key, t) {
    if (typeof Settings !== 'undefined' && Settings.test) return;
    const f = FX[key] || FX.crossing; g.save(); try { f.call(FX, g, t); } catch (e) { } g.restore();
    g.drawImage(vignette(), 0, 0);
  };
})();
