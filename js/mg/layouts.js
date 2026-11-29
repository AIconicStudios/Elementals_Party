'use strict';
// Arena layouts that change how a game PLAYS, not just how it looks. Arena games built on the shared top-down
// physics (MGH.steer / MGH.integrate) pick a layout each time they start: stone pillars to dodge around,
// slippery ice, sticky mud, springy bumpers, gusting wind lanes, sliding blocks or conveyor belts.
// Everything that moves in the arena — players, balls, ghosts, sheep — feels the terrain.
(() => {
  const GAMES = ['chase', 'hill', 'ember', 'dodgeball', 'pillow', 'ghosthunt', 'glowbugs', 'magnets', 'fetch', 'mice', 'conga', 'beach', 'shade', 'gauntlet'];
  const KINDS = {
    pillars: { name: 'STONE PILLARS', icon: '🗿', parts: ['pillar', 'pillar', 'pillar', 'pillar', 'pillar'] },
    ice: { name: 'ICE RINK', icon: '🧊', parts: ['ice', 'ice', 'pillar', 'pillar'] },
    mud: { name: 'MUD BOG', icon: '🟤', parts: ['mud', 'mud', 'mud', 'pillar'] },
    bumpers: { name: 'BUMPER PARK', icon: '🔴', parts: ['bumper', 'bumper', 'bumper', 'bumper'] },
    wind: { name: 'WINDY DAY', icon: '🌬️', parts: ['wind', 'wind', 'pillar', 'pillar'] },
    sliders: { name: 'SLIDING BLOCKS', icon: '🧱', parts: ['slider', 'slider', 'slider'] },
    belts: { name: 'CONVEYORS', icon: '⏩', parts: ['belt', 'belt', 'bumper', 'bumper'] },
    mixed: { name: 'WILD MIX', icon: '🎲', parts: ['ice', 'mud', 'bumper', 'pillar', 'wind'] },
  };
  const L = MG.layout = { kind: null, terrain: null, box: null, calls: 0, seen: [], t: 0, show: 0 };
  MG.setLayout = k => { L.kind = k; L.terrain = null; L.box = null; L.calls = 0; L.seen = []; L.show = k ? 3 : 0; };
  const run0 = MG.run.bind(MG);
  MG.run = function (id, players, order, opts = {}) { MG.setLayout(GAMES.includes(id) && Math.random() > 0.15 ? R.pick(Object.keys(KINDS)) : null); return run0(id, players, order, opts); };
  const mk0 = MG.makeCtx.bind(MG);
  MG.makeCtx = function (game, players, opts) { const m = mk0(game, players, opts); if (L.kind) { L.terrain = null; L.box = null; L.calls = 0; L.seen = []; } return m; };

  // build the layout inside the arena once the first few frames have shown its walls and where everyone stands
  function build() {
    const B = L.box, W = B.x1 - B.x0, H = B.y1 - B.y0, T = [], parts = KINDS[L.kind].parts.slice();
    const clear = (x, y, r) => L.seen.every(p => Math.hypot(p.x - x, p.y - y) > r + 70) && T.every(o => Math.hypot(o.x - x, o.y - y) > r + (o.r || 60) + 50);
    for (const kind of parts) {
      for (let tries = 0; tries < 60; tries++) {
        const r = { pillar: 34, bumper: 30, ice: 120, mud: 100, wind: 90, slider: 30, belt: 70 }[kind];
        const x = B.x0 + r + 40 + Math.random() * (W - 2 * r - 80), y = B.y0 + r + 30 + Math.random() * (H - 2 * r - 60);
        if (W < 300 || H < 200) break;
        const zone = kind === 'ice' || kind === 'mud' || kind === 'wind' || kind === 'belt';
        if (!zone && !clear(x, y, r)) continue;
        if (zone && T.some(o => o.zone && Math.hypot(o.x - x, o.y - y) < o.r + r)) continue;
        const o = { kind, x, y, r, zone };
        if (kind === 'wind' || kind === 'belt') { const a = R.pick([0, Math.PI, Math.PI / 2, -Math.PI / 2]); o.dx = Math.cos(a); o.dy = Math.sin(a); o.w = kind === 'belt' ? 220 : 260; o.h = kind === 'belt' ? 70 : 150; }
        if (kind === 'slider') { o.ax = x; o.ay = y; o.horiz = Math.random() < 0.5; o.span = Math.min(200, (o.horiz ? W : H) * 0.25); o.ph = Math.random() * 6; o.w = 70; o.h = 46; }
        T.push(o); break;
      }
    }
    L.terrain = T;
  }
  const inZone = (o, b) => o.kind === 'wind' || o.kind === 'belt' ? Math.abs(b.x - o.x) < o.w / 2 && Math.abs(b.y - o.y) < o.h / 2 : Math.hypot(b.x - o.x, (b.y - o.y) * 1.25) < o.r;
  const zoneAt = b => L.terrain ? L.terrain.filter(o => o.zone && inZone(o, b)) : [];

  // steering: ice keeps your speed and barely lets you turn; mud slows you down
  const steer0 = MGH.steer.bind(MGH);
  MGH.steer = function (b, ax, ay, dt, accel = 1800, maxV = 320, fric = 6) {
    if (L.terrain) for (const o of zoneAt(b)) { if (o.kind === 'ice') { accel *= 0.35; fric *= 0.12; maxV *= 1.25; } if (o.kind === 'mud') { maxV *= 0.5; accel *= 0.6; } }
    return steer0(b, ax, ay, dt, accel, maxV, fric);
  };
  // movement: wind and belts push; pillars, bumpers and blocks are solid
  const int0 = MGH.integrate.bind(MGH);
  MGH.integrate = function (b, dt, x0 = 0, y0 = 40, x1 = 1280, y1 = 720) {
    int0(b, dt, x0, y0, x1, y1);
    if (!L.kind || x0 === null || !(dt > 0)) return;
    if (!L.terrain) { L.box = L.box ? { x0: Math.min(L.box.x0, x0), y0: Math.min(L.box.y0, y0), x1: Math.max(L.box.x1, x1), y1: Math.max(L.box.y1, y1) } : { x0, y0, x1, y1 }; L.seen.push({ x: b.x, y: b.y }); if (++L.calls > 30) build(); return; }
    L.bodies = L.bodies || new Set(); L.bodies.add(b);
    const br = b.r || 20;
    for (const o of L.terrain) {
      if (o.kind === 'wind' && inZone(o, b)) { b.vx += o.dx * 520 * dt; b.vy += o.dy * 520 * dt; }
      if (o.kind === 'belt' && inZone(o, b)) { b.x += o.dx * 150 * dt; b.y += o.dy * 150 * dt; }
      if (o.kind === 'pillar' || o.kind === 'bumper') {
        const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 0.01, min = o.r + br;
        if (d < min) { const nx = dx / d, ny = dy / d; b.x = o.x + nx * min; b.y = o.y + ny * min; const vn = b.vx * nx + b.vy * ny;
          if (o.kind === 'bumper') { const kick = Math.max(380, -vn * 1.4); b.vx += nx * (kick - vn); b.vy += ny * (kick - vn); o.hit = 0.25; if (!Settings.test && Math.random() < 0.5) Sfx.tone(520, 0.06, 'square', 0.03, 300); }
          else if (vn < 0) { b.vx -= nx * vn; b.vy -= ny * vn; b.vx += -ny * 60 * Math.sign(b.vx * -ny + b.vy * nx || 1); b.vy += nx * 60 * Math.sign(b.vx * -ny + b.vy * nx || 1); } } // slide round it
      }
      if (o.kind === 'slider') { const hx = o.w / 2 + br, hy = o.h / 2 + br, dx = b.x - o.x, dy = b.y - o.y; if (Math.abs(dx) < hx && Math.abs(dy) < hy) { if (hx - Math.abs(dx) < hy - Math.abs(dy)) { b.x = o.x + Math.sign(dx || 1) * hx; b.vx = Math.sign(dx || 1) * Math.max(Math.abs(b.vx), 160); } else { b.y = o.y + Math.sign(dy || 1) * hy; b.vy = Math.sign(dy || 1) * Math.max(Math.abs(b.vy), 160); } } }
    }
    // stay inside the walls after being pushed
    b.x = clamp(b.x, x0 + br, x1 - br); b.y = clamp(b.y, y0 + br, y1 - br);
  };
  // the sliding blocks and bumper flashes tick with the game clock
  const tick = dt => { L.t += dt; L.show = Math.max(0, L.show - dt); if (L.terrain) for (const o of L.terrain) { if (o.kind === 'slider') { o.ph += dt * 1.1; const s = Math.sin(o.ph) * o.span; o.x = o.horiz ? o.ax + s : o.ax; o.y = o.horiz ? o.ay : o.ay + s; } if (o.hit) o.hit = Math.max(0, o.hit - dt); } };
  const step0 = MG.stepFx.bind(MG);
  MG.stepFx = function (dt) { step0(dt); if (L.kind) tick(dt); };

  // drawing: ground zones first (masked so they never paint over anyone), then the solid pieces
  function draw(g) {
    const T = L.terrain, t = L.t; if (!T) return;
    if (!L.zonesDone) { g.save(); g.globalAlpha = 0.5; drawZones(g); g.restore(); } L.zonesDone = false;
    solids(g);
  }
  // floor zones (ice, mud, wind, belts): painted under the characters — right before the first body is drawn
  function drawZones(g) {
    const T = L.terrain, t = L.t; if (!T) return; L.zonesDone = true;
    g.save(); if (L.baseT) g.setTransform(L.baseT);
    for (const o of T) {
      if (o.kind === 'ice') { g.fillStyle = 'rgba(200,240,255,0.55)'; g.beginPath(); g.ellipse(o.x, o.y, o.r, o.r / 1.25, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(o.x - o.r * 0.5 + k * 30, o.y - 20 + k * 12); g.lineTo(o.x - o.r * 0.2 + k * 30, o.y - 30 + k * 12); g.stroke(); } }
      if (o.kind === 'mud') { g.fillStyle = 'rgba(110,70,30,0.72)'; g.beginPath(); g.ellipse(o.x, o.y, o.r, o.r / 1.25, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(150,100,50,0.8)'; g.lineWidth = 4; g.stroke(); g.fillStyle = 'rgba(70,40,15,0.75)'; for (let k = 0; k < 5; k++) { const a = k * 1.3, q = (t * 0.6 + k / 5) % 1; g.beginPath(); g.arc(o.x + Math.cos(a) * o.r * 0.45, o.y + Math.sin(a) * o.r * 0.3, (4 + (k % 2) * 3) * (0.6 + q * 0.6), 0, 7); g.fill(); } }
      if (o.kind === 'wind') { g.fillStyle = 'rgba(220,240,255,0.18)'; g.fillRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3; for (let k = 0; k < 5; k++) { const ph = ((t * 1.2 + k / 5) % 1) - 0.5, px = o.x + o.dx * ph * o.w + (o.dy ? (k - 2) * 26 : 0), py = o.y + o.dy * ph * o.h + (o.dx ? (k - 2) * 26 : 0); g.beginPath(); g.moveTo(px - o.dx * 22, py - o.dy * 22); g.lineTo(px + o.dx * 22, py + o.dy * 22); g.stroke(); } }
      if (o.kind === 'belt') { g.fillStyle = 'rgba(60,60,80,0.75)'; g.fillRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h); g.strokeStyle = '#ffd34d'; g.lineWidth = 4; const n = 6; for (let k = 0; k < n; k++) { const f = ((k / n + t * 0.7) % 1) - 0.5, cx = o.x + o.dx * f * o.w, cy = o.y + o.dy * f * o.h; g.beginPath(); g.moveTo(cx - o.dx * 10 - o.dy * 18, cy - o.dy * 10 - o.dx * 18); g.lineTo(cx + o.dx * 10, cy + o.dy * 10); g.lineTo(cx - o.dx * 10 + o.dy * 18, cy - o.dy * 10 + o.dx * 18); g.stroke(); } }
    }
    g.restore();
  }
  function solids(g) {
    const T = L.terrain; if (!T) return;
    for (const o of T) {
      if (o.kind === 'pillar') { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(o.x + 4, o.y + 8, o.r, o.r * 0.45, 0, 0, 7); g.fill(); const gr = g.createRadialGradient(o.x - 10, o.y - 14, 4, o.x, o.y, o.r); gr.addColorStop(0, '#d8d4e0'); gr.addColorStop(1, '#7a7488'); g.fillStyle = gr; g.beginPath(); g.arc(o.x, o.y - 6, o.r, 0, 7); g.fill(); g.strokeStyle = '#4a4458'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(o.x - 8, o.y - 18, o.r * 0.4, o.r * 0.2, -0.4, 0, 7); g.fill(); }
      if (o.kind === 'bumper') { const k = 1 + (o.hit || 0) * 0.8; g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(o.x + 3, o.y + 7, o.r, o.r * 0.45, 0, 0, 7); g.fill(); g.fillStyle = '#e8304a'; g.beginPath(); g.arc(o.x, o.y - 4, o.r * k, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(o.x, o.y - 4, o.r * 0.45 * k, 0, 7); g.fill(); if (o.hit) MGH.glow(g, o.x, o.y, o.r * 2.4, 'rgba(255,220,90,0.6)'); }
      if (o.kind === 'slider') { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(o.x - o.w / 2 + 4, o.y - o.h / 2 + 8, o.w, o.h); g.fillStyle = '#c8783a'; MGH.rr(g, o.x - o.w / 2, o.y - o.h / 2 - 6, o.w, o.h, 6); g.fill(); g.strokeStyle = '#6a3a1a'; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(106,58,26,0.6)'; g.beginPath(); g.moveTo(o.x - o.w / 2 + 6, o.y - 6); g.lineTo(o.x + o.w / 2 - 6, o.y - 6); g.stroke(); }
    }
  }
  const dg0 = MG.drawGame.bind(MG);
  MG.drawGame = function (g, game, m, S, dt, frozen) {
    if (!L.kind || !GAMES.includes(game.id)) return dg0(g, game, m, S, dt, frozen);
    const d0 = game.draw, cd0 = Char.draw; L.zonesDone = true;
    Char.draw = function (g2, x, y, s, id, col, o) { if (!L.zonesDone && !(o && o.headOnly)) drawZones(g2); return cd0.apply(this, arguments); };
    game.draw = function (m2, S2, g2) { L.baseT = g2.getTransform(); L.zonesDone = false; d0.call(this, m2, S2, g2); draw(g2); };
    try { dg0(g, game, m, S, dt, frozen); } finally { game.draw = d0; Char.draw = cd0; }
    if (L.show > 0 && L.terrain) { const K = KINDS[L.kind], a = Math.min(1, L.show); g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(20,12,44,0.8)'; MGH.rr(g, 490, 64, 300, 46, 23); g.fill(); MGH.text(g, `${K.icon} ${K.name}`, 640, 96, 24, '#ffe680', 'center', 'bold'); g.restore(); }
  };
})();
