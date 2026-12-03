'use strict';
// 🌋 Volcano scenery: a smoky ember sky with distant peaks behind the board, and a living volcanic floor under the
// roads — glowing lava rivers flowing out of the crater, cracked basalt with burning fissures, boulders, steam vents,
// scorched trees and drifting embers.
(() => {
  const M = BD.MAPS.volcano; if (!M) return;
  const rng = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---------------------------------------------------------------- screen backdrop (baked once)
  M.theme.paint = function (g) {
    const r = rng(11), W = 1280, H = 720;
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#2a1018'); sky.addColorStop(0.4, '#6a2218'); sky.addColorStop(0.75, '#c2481a'); sky.addColorStop(1, '#ff8a2a'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // smoke banks
    for (let k = 0; k < 40; k++) { const x = r() * W, y = r() * 300, rr = 60 + r() * 140, c = g.createRadialGradient(x, y, 4, x, y, rr); c.addColorStop(0, 'rgba(40,24,30,0.45)'); c.addColorStop(1, 'rgba(40,24,30,0)'); g.fillStyle = c; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
    // distant peaks, two layers
    for (const [base, col, amp] of [[470, '#3a1a1e', 150], [560, '#22101a', 110]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); let x = 0; g.lineTo(0, base); while (x < W) { const w = 80 + r() * 160; g.lineTo(x + w / 2, base - amp * (0.4 + r() * 0.6)); x += w; g.lineTo(x, base - r() * 30); } g.lineTo(W, H); g.fill(); }
    // glow on the horizon and a few lava streaks on the far slopes
    const hz = g.createLinearGradient(0, 520, 0, H); hz.addColorStop(0, 'rgba(255,120,30,0)'); hz.addColorStop(1, 'rgba(255,120,30,0.5)'); g.fillStyle = hz; g.fillRect(0, 520, W, 200);
    g.strokeStyle = 'rgba(255,150,40,0.7)'; g.lineWidth = 3; for (let k = 0; k < 6; k++) { let x = r() * W, y = 420 + r() * 80; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (r() - 0.5) * 30; y += 18; g.lineTo(x, y); } g.stroke(); }
    // embers
    for (let k = 0; k < 160; k++) { const x = r() * W, y = r() * H, s = 1 + r() * 2.5; g.fillStyle = `rgba(255,${150 + Math.floor(r() * 100)},60,${0.4 + r() * 0.5})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
    // basalt rocks framing the edges
    for (let k = 0; k < 90; k++) { const side = k % 4, f = r(), x = side === 0 ? f * W : side === 1 ? W - r() * 50 : side === 2 ? f * W : r() * 50, y = side === 0 ? r() * 40 : side === 1 ? f * H : side === 2 ? H - r() * 45 : f * H, rr = 26 + r() * 46;
      const c = g.createLinearGradient(x, y - rr, x, y + rr); c.addColorStop(0, '#4a3a3e'); c.addColorStop(1, '#140c10'); g.fillStyle = c; g.beginPath(); for (let q = 0; q < 7; q++) { const a = q / 7 * Math.PI * 2, rq = rr * (0.75 + r() * 0.35); g.lineTo(x + Math.cos(a) * rq, y + Math.sin(a) * rq * 0.8); } g.closePath(); g.fill(); }
    const v = g.createRadialGradient(640, 360, 300, 640, 360, 800); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,0,0,0.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  };

  // ---------------------------------------------------------------- the volcanic floor
  let cache = null;
  const build = () => {
    const r = rng(77), near = (x, y, d) => BD.spaces.some(s => !s.hidden && Math.hypot(s.x - x, s.y - y) < d) || BD.HOLDS.some(h => Math.hypot(h.x - x, h.y - y) < 150);
    const out = { patch: [], crack: [], rock: [], vent: [], tree: [] };
    for (let k = 0; k < 55; k++) out.patch.push([r() * 3200 - 200, r() * 2000 - 180, 140 + r() * 260, r() < 0.5]);
    let n = 0; while (n++ < 1200 && (out.rock.length < 46 || out.crack.length < 26 || out.vent.length < 10 || out.tree.length < 16)) {
      const x = -100 + r() * 3000, y = -60 + r() * 1800; if (Math.hypot((x - 1400) / 1.5, y - 860) < 330) continue; if (near(x, y, 110)) continue;
      const t = r(); if (t < 0.4 && out.rock.length < 46) out.rock.push([x, y, 20 + r() * 34, r()]); else if (t < 0.66 && out.crack.length < 26) { const pts = [[x, y]]; let a = r() * 6.28; for (let q = 0; q < 5; q++) { a += (r() - 0.5) * 1.2; const L = pts[pts.length - 1]; pts.push([L[0] + Math.cos(a) * 34, L[1] + Math.sin(a) * 26]); } out.crack.push(pts); }
      else if (t < 0.8 && out.vent.length < 10) out.vent.push([x, y, r()]); else if (out.tree.length < 16) out.tree.push([x, y, 0.7 + r() * 0.5, r()]); }
    // lava rivers: from the crater out past the road to the edges
    out.rivers = [[[1400, 900], [1100, 1100], [800, 1250], [300, 1700]], [[1430, 900], [1800, 1080], [2200, 1200], [3000, 1600]], [[1380, 760], [900, 560], [500, 300], [-200, 120]]];
    return out;
  };
  M.theme.ground = function (g, G, t) {
    if (!cache || cache.map !== G) { cache = build(); cache.map = G; }
    const C = cache;
    for (const [x, y, rr, warm] of C.patch) { const gr = g.createRadialGradient(x, y, 10, x, y, rr); gr.addColorStop(0, warm ? 'rgba(120,40,20,0.25)' : 'rgba(20,10,14,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
    // lava rivers with a moving crust
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const R of C.rivers) { const path = () => { g.beginPath(); g.moveTo(R[0][0], R[0][1]); g.bezierCurveTo(R[1][0], R[1][1], R[2][0], R[2][1], R[3][0], R[3][1]); };
      path(); g.strokeStyle = 'rgba(30,10,8,0.8)'; g.lineWidth = 110; g.stroke();
      path(); g.strokeStyle = `rgba(255,${70 + Math.floor(20 * Math.sin(t * 2))},10,0.95)`; g.lineWidth = 74; g.stroke();
      path(); g.strokeStyle = '#ffc040'; g.lineWidth = 30; g.stroke();
      g.setLineDash([26, 60]); g.lineDashOffset = -t * 40; path(); g.strokeStyle = 'rgba(60,20,10,0.75)'; g.lineWidth = 50; g.stroke(); g.setLineDash([]); }
    g.restore();
    // glowing cracks
    for (const pts of C.crack) { g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(30,10,8,0.9)'; g.lineWidth = 10; g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.strokeStyle = `rgba(255,${120 + Math.floor(60 * Math.sin(t * 3 + pts[0][0]))},40,0.9)`; g.lineWidth = 4; g.stroke(); g.restore(); }
    // boulders
    for (const [x, y, rr, s] of C.rock) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 8, y + rr * 0.55, rr * 1.15, rr * 0.35, 0, 0, 7); g.fill();
      const gr = g.createLinearGradient(x - rr, y - rr, x + rr, y + rr); gr.addColorStop(0, '#6a5a5e'); gr.addColorStop(0.5, '#3a2e32'); gr.addColorStop(1, '#1a1216'); g.fillStyle = gr; g.beginPath();
      for (let q = 0; q < 8; q++) { const a = q / 8 * Math.PI * 2, rq = rr * (0.8 + ((s * 13 + q * 7) % 1) * 0.3); g.lineTo(x + Math.cos(a) * rq, y + Math.sin(a) * rq * 0.75); } g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,140,60,0.35)'; g.beginPath(); g.ellipse(x - rr * 0.1, y + rr * 0.45, rr * 0.6, rr * 0.12, 0, 0, 7); g.fill(); }
    // scorched trees
    for (const [x, y, sc] of C.tree) { g.save(); g.translate(x, y); g.scale(sc, sc); g.strokeStyle = '#1a1012'; g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -80); g.stroke(); g.lineWidth = 5;
      for (const [a, l] of [[-0.8, 40], [0.7, 46], [-0.3, 30], [0.4, 28]]) { g.beginPath(); g.moveTo(0, -40 - l * 0.4); g.lineTo(Math.sin(a) * l, -40 - l * 0.4 - Math.cos(a) * l); g.stroke(); } g.restore(); }
    // steam vents
    for (const [x, y, s] of C.vent) { g.fillStyle = '#1a1012'; g.beginPath(); g.ellipse(x, y, 26, 10, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,120,40,0.7)'; g.beginPath(); g.ellipse(x, y, 14, 5, 0, 0, 7); g.fill();
      for (let q = 0; q < 4; q++) { const k = (t * 0.5 + q / 4 + s) % 1; g.fillStyle = `rgba(220,210,210,${0.35 * (1 - k)})`; g.beginPath(); g.arc(x + Math.sin(k * 5 + s * 9) * 14, y - k * 150, 14 + k * 34, 0, 7); g.fill(); } }
    // embers floating up
    for (let k = 0; k < 40; k++) { const x = (k * 337) % 2800, y = 1650 - ((t * 60 + k * 97) % 1800), a = 0.5 + 0.5 * Math.sin(t * 5 + k); g.fillStyle = `rgba(255,${160 + (k % 5) * 18},60,${a})`; g.beginPath(); g.arc(x + Math.sin(t + k) * 20, y, 3 + (k % 3), 0, 7); g.fill(); }
  };
})();
