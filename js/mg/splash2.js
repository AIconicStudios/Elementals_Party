'use strict';
// Splash Zone remake: same rules, new look — a giant inflatable splash pad floating in a sunny water-park pool.
// A close camera follows the action; water blasters are held in both hands; falling off is a big splash into the pool.
(() => {
  const G = MG.byId.splashzone; if (!G) return;
  const VIEW0 = G.view ? G.view.slice() : [310, 110, 970, 700];
  const S2 = (x, y, d) => ({ x, y, d, o: false, m: false });
  const HANDS = { n: S2(-1.05, 0.05, 178), f: S2(-0.62, -0.08, 178) };

  // ---------------------------------------------------------------- follow camera
  const init0 = G.init, upd0 = G.update;
  G.init = function (m, S) { const r = init0.call(this, m, S); S.cam = { x: this.CX, y: this.CY, w: 960 }; this.view = VIEW0.slice(); S.splash = []; return r; };
  G.update = function (m, S, dt) {
    const before = S.b.map(b => b.fall);
    upd0.call(this, m, S, dt);
    // a fresh fall: remember where they went over the edge for the splash
    S.b.forEach((b, i) => { if (b.fall > 0 && !(before[i] > 0)) { const a = Math.atan2(b.y - this.CY, b.x - this.CX); b.fx0 = this.CX + Math.cos(a) * (this.RR + 70); b.fy0 = this.CY + Math.sin(a) * (this.RR + 70); b.fa = a; } });
    S.splash = (S.splash || []).filter(s => (s.t += dt) < 1.2);
    S.b.forEach((b, i) => { if (b.fall > 0 && b.fall < 1.15 && !b.splashed) { b.splashed = true; S.splash.push({ x: b.fx0, y: b.fy0, t: 0, c: m.players[i].color }); Sfx.noise(0.5, 900, 0.08, 'lowpass'); } if (b.fall <= 0) b.splashed = false; });
    const live = S.b.filter(b => b.lives > 0 && b.fall <= 0); if (!live.length) return;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; live.forEach(b => { x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x); y0 = Math.min(y0, b.y - 60); y1 = Math.max(y1, b.y + 40); });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = Math.max(840, x1 - x0 + 360, (y1 - y0 + 280) * 1280 / 680), C = S.cam, k = Math.min(1, dt * 2.5);
    C.x += (cx - C.x) * k; C.y += (cy - C.y) * k; C.w += (Math.min(1060, w) - C.w) * k;
    const h = C.w * 680 / 1280; this.view = [C.x - C.w / 2, C.y - h / 2, C.x + C.w / 2, C.y + h / 2];
  };

  // ---------------------------------------------------------------- the blaster, held in both gloves
  function blaster(g, x, y, r, aim, col, charge) {
    const a = Math.atan2(aim.y, aim.x), L = r * 1.5;
    g.save(); g.translate(x, y); g.rotate(a); if (Math.abs(a) > Math.PI / 2) g.scale(1, -1);
    g.fillStyle = Char.shade(col, -0.35); MGH.rr(g, -L * 0.25, -r * 0.18, L * 1.05, r * 0.36, r * 0.14); g.fill(); // body
    g.fillStyle = col; MGH.rr(g, -L * 0.22, -r * 0.24, L * 0.95, r * 0.34, r * 0.14); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.45)'; MGH.rr(g, -L * 0.15, -r * 0.2, L * 0.6, r * 0.08, r * 0.04); g.fill();
    g.fillStyle = '#ffd34d'; MGH.rr(g, L * 0.7, -r * 0.12, L * 0.22, r * 0.2, r * 0.06); g.fill(); // nozzle
    g.fillStyle = 'rgba(120,210,255,0.9)'; g.beginPath(); g.ellipse(L * 0.1, -r * 0.42, r * 0.28, r * 0.2, 0, 0, 7); g.fill(); g.strokeStyle = Char.shade(col, -0.4); g.lineWidth = Math.max(1, r * 0.05); g.stroke(); // tank on top
    g.fillStyle = Char.shade(col, -0.3); g.fillRect(-L * 0.05, r * 0.08, r * 0.18, r * 0.42); // grip
    if (charge > 0) { MGH.glow(g, L * 0.85, 0, r * (0.6 + charge * 0.8), `rgba(140,220,255,${0.4 + charge * 0.4})`); }
    g.restore();
  }

  // ---------------------------------------------------------------- scene
  G.draw = function (m, S, g) {
    const { CX, CY, RR } = this, t = m.t;
    // pool water everywhere (the camera can roam)
    const pw = g.createLinearGradient(0, -300, 0, 1100); pw.addColorStop(0, '#2ad0e8'); pw.addColorStop(1, '#108ab8'); g.fillStyle = pw; g.fillRect(-500, -400, 2300, 1600);
    // tiles visible under the water + caustics
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 2; for (let x = -480; x < 1800; x += 60) { g.beginPath(); g.moveTo(x, -400); g.lineTo(x, 1200); g.stroke(); } for (let y = -400; y < 1200; y += 60) { g.beginPath(); g.moveTo(-500, y); g.lineTo(1800, y); g.stroke(); }
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(210,250,255,0.18)'; g.lineWidth = 3;
    for (let k = 0; k < 60; k++) { const x = (MGH.hash(k) * 2000 - 400) + Math.sin(t * 0.8 + k) * 14, y = MGH.hash(k + 7) * 1400 - 300 + Math.cos(t + k) * 10; g.beginPath(); g.ellipse(x, y, 30 + 8 * Math.sin(t * 2 + k), 12, MGH.hash(k + 3) * 3, 0, 5); g.stroke(); }
    g.restore();
    // lane ropes and toys bobbing in the pool
    for (const [y, c] of [[-60, '#ff4a5a'], [880, '#ffd34d']]) for (let x = -480; x < 1800; x += 26) { g.fillStyle = (x / 26) % 2 ? '#fff' : c; g.beginPath(); g.ellipse(x, y + Math.sin(t * 2 + x * 0.02) * 3, 12, 8, 0, 0, 7); g.fill(); }
    const duck = (x, y, s) => { g.save(); g.translate(x, y + Math.sin(t * 1.6 + x) * 4); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(0, 22, 48, 12, 0, 0, 7); g.fill(); g.fillStyle = '#ffd83a'; g.beginPath(); g.ellipse(0, 0, 46, 28, 0, 0, 7); g.fill(); g.beginPath(); g.arc(-28, -26, 22, 0, 7); g.fill(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.ellipse(-52, -22, 12, 6, 0, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(-34, -32, 4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(-6, -12, 22, 7, -0.3, 0, 7); g.fill(); g.restore(); };
    const ball = (x, y, s) => { g.save(); g.translate(x, y + Math.sin(t * 2 + y) * 3); g.rotate(t * 0.4 + x); ['#ff4a5a', '#fff', '#3a8aff', '#fff', '#ffd34d', '#fff'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 26 * s, k * Math.PI / 3, (k + 1) * Math.PI / 3); g.fill(); }); g.restore(); };
    duck(170, 160, 1); duck(1130, 620, 0.9); ball(1120, 170, 1); ball(150, 640, 0.9); ball(1250, 420, 0.8); duck(40, 420, 0.7);
    // inflatable rings drifting
    for (const [x, y, c] of [[240, 760, '#ff6ab8'], [1040, 40, '#3ae0a8']]) { g.lineWidth = 18; g.strokeStyle = c; g.beginPath(); g.ellipse(x, y + Math.sin(t + x) * 4, 40, 26, 0, 0, 7); g.stroke(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(x - 4, y - 6 + Math.sin(t + x) * 4, 40, 26, 0, 3.6, 5.4); g.stroke(); }
    // the splash pad: a big striped inflatable with a fat tube rim (true circle = the edge you fall from)
    const bob = Math.sin(t * 1.2) * 2;
    g.fillStyle = 'rgba(0,40,80,0.25)'; g.beginPath(); g.ellipse(CX + 10, CY + 30, RR + 40, RR + 30, 0, 0, 7); g.fill();
    for (let k = 0; k < 4; k++) { const ph = (t * 0.5 + k / 4) % 1; g.strokeStyle = `rgba(255,255,255,${0.35 * (1 - ph)})`; g.lineWidth = 3; g.beginPath(); g.arc(CX, CY + 10, RR + 30 + ph * 90, 0, 7); g.stroke(); }
    g.save(); g.translate(0, bob);
    const tube = (rr, w, c0, c1) => { const tg = g.createRadialGradient(CX, CY, rr - w, CX, CY, rr + w); tg.addColorStop(0, c1); tg.addColorStop(0.5, c0); tg.addColorStop(1, c1); g.strokeStyle = tg; g.lineWidth = w * 2; g.beginPath(); g.arc(CX, CY, rr, 0, 7); g.stroke(); };
    tube(RR + 18, 22, '#ff5a6a', '#b0283a');
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 6; g.beginPath(); g.arc(CX, CY - 4, RR + 18, Math.PI * 1.1, Math.PI * 1.75); g.stroke();
    g.save(); g.beginPath(); g.arc(CX, CY, RR, 0, 7); g.clip();
    const SEG = ['#ffffff', '#ffd34d', '#ffffff', '#3ab8ff', '#ffffff', '#7ae05a', '#ffffff', '#ff8ac8'];
    for (let k = 0; k < 16; k++) { g.fillStyle = SEG[k % 8]; g.beginPath(); g.moveTo(CX, CY); g.arc(CX, CY, RR, k / 16 * Math.PI * 2 + t * 0.05, (k + 1) / 16 * Math.PI * 2 + t * 0.05); g.fill(); }
    const shade = g.createRadialGradient(CX - 70, CY - 90, 20, CX, CY, RR); shade.addColorStop(0, 'rgba(255,255,255,0.35)'); shade.addColorStop(0.6, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(0,30,80,0.3)'); g.fillStyle = shade; g.fillRect(CX - RR, CY - RR, RR * 2, RR * 2);
    // a thin film of water on the pad, and the slippery danger zone near the rim
    g.fillStyle = 'rgba(120,220,255,0.22)'; g.fillRect(CX - RR, CY - RR, RR * 2, RR * 2);
    const edge = g.createRadialGradient(CX, CY, RR * 0.74, CX, CY, RR); edge.addColorStop(0, 'rgba(255,60,60,0)'); edge.addColorStop(1, `rgba(255,60,60,${0.28 + 0.08 * Math.sin(t * 4)})`); g.fillStyle = edge; g.fillRect(CX - RR, CY - RR, RR * 2, RR * 2);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { const a = MGH.hash(k) * 6.28, d = MGH.hash(k + 5) * RR * 0.9; g.beginPath(); g.ellipse(CX + Math.cos(a) * d, CY + Math.sin(a) * d, 14 + 6 * Math.sin(t * 3 + k), 6, a, 0, 7); g.stroke(); }
    g.restore();
    // valve and grab handles on the tube
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.2, x = CX + Math.cos(a) * (RR + 18), y = CY + Math.sin(a) * (RR + 18); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 8, a + Math.PI * 0.3, a + Math.PI * 1.7); g.stroke(); }
    // the mushroom fountain in the middle (refill spot)
    const refilling = S.b.some(b => b.fill > 0.25 && b.lives > 0 && b.fall <= 0);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.setLineDash([8, 8]); g.lineDashOffset = -t * 30; g.beginPath(); g.arc(CX, CY, 90, 0, 7); g.stroke(); g.setLineDash([]);
    MGH.glow(g, CX, CY - 20, 120, refilling ? 'rgba(160,240,255,0.6)' : 'rgba(160,240,255,0.25)');
    g.fillStyle = '#e8f4ff'; g.fillRect(CX - 10, CY - 70, 20, 70); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(CX + 2, CY - 70, 8, 70);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, f = (t * 1.6 + k * 0.13) % 1; g.fillStyle = `rgba(190,240,255,${0.8 * (1 - f)})`; g.beginPath(); g.arc(CX + Math.cos(a) * (40 + f * 50), CY - 80 + f * f * 80 + Math.sin(a) * (14 + f * 20), 4 + f * 3, 0, 7); g.fill(); }
    const cap = g.createRadialGradient(CX - 16, CY - 98, 6, CX, CY - 84, 56); cap.addColorStop(0, '#9ae8ff'); cap.addColorStop(1, '#2a8ad8'); g.fillStyle = cap; g.beginPath(); g.ellipse(CX, CY - 80, 52, 26, 0, Math.PI, 0); g.quadraticCurveTo(CX, CY - 70, CX - 52, CY - 80); g.fill();
    g.fillStyle = '#fff'; for (const [dx, dy] of [[-24, -90], [12, -96], [28, -84], [-6, -82]]) { g.beginPath(); g.arc(CX + dx, CY + dy, 5, 0, 7); g.fill(); }
    MGH.text(g, '💧 REFILL (hold B)', CX, CY + 66, 15, 'rgba(20,60,120,0.85)', 'center', 'bold');
    g.restore();
    // water shots
    S.jets.forEach(j => { const l = Math.hypot(j.vx, j.vy) || 1, ux = j.vx / l, uy = j.vy / l, w = j.big ? 16 : 7, L = j.big ? 70 : 34;
      const jg = g.createLinearGradient(j.x - ux * L, j.y - uy * L, j.x, j.y); jg.addColorStop(0, 'rgba(180,235,255,0)'); jg.addColorStop(1, 'rgba(220,250,255,0.95)'); g.strokeStyle = jg; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(j.x - ux * L, j.y - uy * L); g.lineTo(j.x, j.y); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(j.x, j.y, w * 0.7, 0, 7); g.fill(); if (j.big) for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(j.x - ux * k * 14 + Math.sin(t * 30 + k) * 6, j.y - uy * k * 14 + Math.cos(t * 30 + k) * 6, 4, 0, 7); g.fill(); } });
    // splashes where someone fell in
    (S.splash || []).forEach(s => { const k = s.t / 1.2; for (let q = 0; q < 3; q++) { g.strokeStyle = `rgba(255,255,255,${(1 - k) * (0.9 - q * 0.25)})`; g.lineWidth = 5 - q; g.beginPath(); g.ellipse(s.x, s.y, 20 + k * (80 + q * 30), 10 + k * (36 + q * 12), 0, 0, 7); g.stroke(); }
      for (let q = 0; q < 12; q++) { const a = q / 12 * Math.PI * 2, h = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 70; g.fillStyle = `rgba(230,250,255,${1 - k})`; g.beginPath(); g.arc(s.x + Math.cos(a) * k * 60, s.y - h * (0.6 + 0.4 * MGH.hash(q)) + Math.sin(a) * k * 20, 5, 0, 7); g.fill(); } });
    // players (sorted by depth)
    const ents = S.b.map((b, i) => ({ y: b.fall > 0 ? b.fy0 || b.y : b.y, f: () => {
      if (b.lives <= 0) return; const p = m.players[i];
      if (b.fall > 0) { const k = 1 - b.fall / 1.6; if (k < 0.3) { const q = k / 0.3, x = b.x + ((b.fx0 || b.x) - b.x) * q, y = b.y + ((b.fy0 || b.y) - b.y) * q - Math.sin(q * Math.PI) * 60; Char.draw(g, x, y - 20, 26, p.el.id, p.color, { mood: 'scared', seed: i, t }); }
        else if (k < 0.55) { g.save(); g.beginPath(); g.rect(b.fx0 - 60, b.fy0 - 200, 120, 200); g.clip(); Char.draw(g, b.fx0, b.fy0 - 20 + (k - 0.3) / 0.25 * 60, 26, p.el.id, p.color, { mood: 'scared', seed: i, t }); g.restore(); }
        else { MGH.text(g, '💦', b.fx0, b.fy0 - 10 - Math.sin(t * 6) * 3, 26, '#fff', 'center'); }
        return; }
      if (b.inv > 0 && Math.floor(m.t * 12) % 2) return;
      const face = b.aim.x > 0.25 ? 1 : b.aim.x < -0.25 ? -1 : (b.lastF || 1); b.lastF = face;
      const r = 26, h = r * 0.7, ty = -r * 0.32 + h * 1.3, hx = b.x + (face === -1 ? 1 : -1) * (r * 0.01 + HANDS.n.x * h), hy = b.y - 6 + ty + HANDS.n.y * h;
      MGH.shadow(g, b.x, b.y + 28, 22, 0.3);
      const charge = b.hold > 0.45 && b.water >= 3 ? Math.min(1, (b.hold - 0.45) / 0.4) : 0;
      blaster(g, hx, hy, r, b.aim, p.color, charge);
      Char.draw(g, b.x, b.y - 6, r, p.el.id, p.color, { mood: MGH.persona(b.hold > 0.45 ? 'effort' : b.fill > 0 ? 'happy' : 'determined', p.el.id), seed: i * 1.7, look: { x: face, y: 0 }, walk: Math.hypot(b.vx, b.vy) > 40 ? 1 : 0, hands: HANDS, t });
      // water tank gauge
      g.fillStyle = 'rgba(0,0,0,0.45)'; MGH.rr(g, b.x - 24, b.y + 36, 48, 8, 4); g.fill(); g.fillStyle = b.water < 2 ? '#ff7a6a' : '#5ad0ff'; MGH.rr(g, b.x - 24, b.y + 36, 48 * b.water / 10, 8, 4); g.fill();
      if (b.water < 1) MGH.text(g, 'EMPTY — refill!', b.x, b.y - 74, 13, '#fff', 'center', 'bold');
    } }));
    ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
  };
})();
