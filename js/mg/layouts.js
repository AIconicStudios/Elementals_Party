'use strict';
// Arena layouts that change how a game PLAYS, not just how it looks. Arena games built on the shared top-down
// physics (MGH.steer / MGH.integrate) sometimes (1 game in 5 — the plain arena is the usual one) pick a layout: stone pillars to dodge around,
// springy bumpers or sliding blocks.
// Everything that moves in the arena — players, balls, ghosts, sheep — feels the terrain.
(() => {
  const GAMES = ['chase', 'hill', 'ember', 'dodgeball', 'pillow', 'glowbugs', 'magnets', 'fetch', 'mice', 'conga', 'beach', 'shade', 'gauntlet', 'sheep', 'puddles', 'fireball', 'masquerade', 'paintwars'];
  // only solid pieces that sit in the arena like real props (no floor patches drawn over the ground)
  const KINDS = {
    pillars: { name: 'STONE PILLARS', icon: '🗿', parts: ['pillar', 'pillar', 'pillar', 'pillar', 'pillar'] },
    bumpers: { name: 'BUMPER PARK', icon: '🔴', parts: ['bumper', 'bumper', 'bumper', 'bumper'] },
    sliders: { name: 'SLIDING BLOCKS', icon: '🧱', parts: ['slider', 'slider', 'slider'] },
    mixed: { name: 'OBSTACLE MIX', icon: '🎲', parts: ['pillar', 'pillar', 'bumper', 'bumper', 'slider'] },
  };
  const L = MG.layout = { kind: null, terrain: null, box: null, calls: 0, seen: [], t: 0, show: 0 };
  MG.setLayout = k => { L.kind = k; L.terrain = null; L.box = null; L.calls = 0; L.seen = []; L.show = k ? 3 : 0; };
  const run0 = MG.run.bind(MG);
  MG.run = function (id, players, order, opts = {}) { L.game = id; MG.setLayout(GAMES.includes(id) && Math.random() < 0.2 ? R.pick(Object.keys(KINDS)) : null); return run0(id, players, order, opts); };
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
  // ---- themed obstacle art: every game family has its own props (they still behave as pillar / bumper / slider)
  const THEME = { sheep: 'farm', hill: 'farm', haystack: 'farm', beach: 'beach', shade: 'beach', puddles: 'city', mice: 'kitchen', chase: 'night', glowbugs: 'night', conga: 'disco', dodgeball: 'gym', pillow: 'gym', fireball: 'dungeon', gauntlet: 'dungeon', ember: 'dungeon', masquerade: 'ballroom', paintwars: 'paint', magnets: 'park', fetch: 'park' };
  const sh = (g, o, w = 1) => { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(o.x + 4, o.y + 8, (o.r || o.w / 2) * w, (o.r || o.w / 2) * 0.42 * w, 0, 0, 7); g.fill(); };
  const rg = (g, x, y, r, c0, c1) => { const q = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r); q.addColorStop(0, c0); q.addColorStop(1, c1); return q; };
  const ol = (g, c = 'rgba(30,20,10,0.6)', w = 3) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const P = { // static obstacles (radius o.r, centre o.x,o.y)
    stump(g, o) { sh(g, o); g.fillStyle = '#7a4a22'; g.beginPath(); g.ellipse(o.x, o.y, o.r, o.r * 0.55, 0, 0, Math.PI); g.lineTo(o.x - o.r, o.y - o.r * 0.6); g.ellipse(o.x, o.y - o.r * 0.6, o.r, o.r * 0.55, 0, Math.PI, 0, true); g.closePath(); g.fill(); ol(g); g.fillStyle = '#d8a868'; g.beginPath(); g.ellipse(o.x, o.y - o.r * 0.6, o.r, o.r * 0.55, 0, 0, 7); g.fill(); ol(g); g.strokeStyle = '#a8784a'; g.lineWidth = 2; for (const k of [0.65, 0.35]) { g.beginPath(); g.ellipse(o.x, o.y - o.r * 0.6, o.r * k, o.r * 0.55 * k, 0, 0, 7); g.stroke(); } },
    hay(g, o) { sh(g, o); g.fillStyle = rg(g, o.x, o.y - 8, o.r * 1.1, '#ffe08a', '#c8962a'); MGH.rr(g, o.x - o.r, o.y - o.r * 1.1, o.r * 2, o.r * 1.4, 8); g.fill(); ol(g); g.strokeStyle = '#8a5a1a'; g.lineWidth = 3; for (const dx of [-0.4, 0.4]) { g.beginPath(); g.moveTo(o.x + o.r * dx, o.y - o.r * 1.1); g.lineTo(o.x + o.r * dx, o.y + o.r * 0.3); g.stroke(); } g.strokeStyle = 'rgba(140,90,20,0.5)'; g.lineWidth = 1.5; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(o.x - o.r + 4, o.y - o.r + k * o.r * 0.22); g.lineTo(o.x + o.r - 4, o.y - o.r + k * o.r * 0.22 + 3); g.stroke(); } },
    sandcastle(g, o) { sh(g, o); g.fillStyle = '#e8c87a'; g.fillRect(o.x - o.r, o.y - o.r, o.r * 2, o.r * 1.3); ol(g); for (const dx of [-0.75, 0, 0.75]) { g.fillStyle = '#f0d690'; g.fillRect(o.x + o.r * dx - o.r * 0.25, o.y - o.r * 1.5, o.r * 0.5, o.r * 0.6); ol(g, 'rgba(120,90,40,0.6)', 2); } g.fillStyle = '#8a6a3a'; g.beginPath(); g.arc(o.x, o.y + o.r * 0.3, o.r * 0.28, Math.PI, 0); g.fill(); g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.moveTo(o.x, o.y - o.r * 1.5); g.lineTo(o.x, o.y - o.r * 2.1); g.stroke(); g.fillStyle = '#e8323e'; g.beginPath(); g.moveTo(o.x, o.y - o.r * 2.1); g.lineTo(o.x + 14, o.y - o.r * 1.95); g.lineTo(o.x, o.y - o.r * 1.8); g.fill(); },
    hydrant(g, o) { sh(g, o, 0.7); g.fillStyle = rg(g, o.x, o.y - o.r * 0.6, o.r, '#ff7a6a', '#b81a1a'); MGH.rr(g, o.x - o.r * 0.55, o.y - o.r * 1.3, o.r * 1.1, o.r * 1.5, 8); g.fill(); ol(g); g.beginPath(); g.arc(o.x, o.y - o.r * 1.3, o.r * 0.55, Math.PI, 0); g.fill(); ol(g); g.fillStyle = '#d8d8d8'; g.fillRect(o.x - o.r * 0.9, o.y - o.r * 0.8, o.r * 1.8, o.r * 0.3); ol(g, '#555', 2); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(o.x, o.y - o.r * 1.7, 4, 0, 7); g.fill(); },
    jar(g, o) { sh(g, o, 0.85); g.fillStyle = 'rgba(200,230,255,0.55)'; MGH.rr(g, o.x - o.r * 0.8, o.y - o.r * 1.5, o.r * 1.6, o.r * 1.9, 10); g.fill(); ol(g, 'rgba(80,110,140,0.8)'); g.fillStyle = '#ff9a3a'; MGH.rr(g, o.x - o.r * 0.7, o.y - o.r * 0.6, o.r * 1.4, o.r * 0.9, 6); g.fill(); g.fillStyle = '#c8302a'; MGH.rr(g, o.x - o.r * 0.9, o.y - o.r * 1.75, o.r * 1.8, o.r * 0.35, 4); g.fill(); ol(g); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(o.x - o.r * 0.55, o.y - o.r * 1.3, 5, o.r * 1.2); },
    lantern(g, o) { sh(g, o, 0.6); g.fillStyle = '#2a2a34'; g.fillRect(o.x - 4, o.y - o.r * 2.2, 8, o.r * 2.2); g.fillRect(o.x - o.r * 0.5, o.y - 6, o.r, 8); MGH.glow(g, o.x, o.y - o.r * 2.3, o.r * 1.6, 'rgba(255,210,120,0.55)'); g.fillStyle = '#ffd88a'; MGH.rr(g, o.x - 10, o.y - o.r * 2.6, 20, 24, 4); g.fill(); ol(g, '#2a2a34', 3); },
    tomb(g, o) { sh(g, o); g.fillStyle = rg(g, o.x, o.y - o.r, o.r * 1.2, '#b8b8c8', '#6a6a7a'); g.beginPath(); g.moveTo(o.x - o.r * 0.8, o.y); g.lineTo(o.x - o.r * 0.8, o.y - o.r * 1.2); g.arc(o.x, o.y - o.r * 1.2, o.r * 0.8, Math.PI, 0); g.lineTo(o.x + o.r * 0.8, o.y); g.closePath(); g.fill(); ol(g); g.fillStyle = '#4a4a5a'; g.fillRect(o.x - 3, o.y - o.r * 1.5, 6, o.r * 0.8); g.fillRect(o.x - o.r * 0.3, o.y - o.r * 1.25, o.r * 0.6, 6); g.fillStyle = '#3a7a3a'; g.beginPath(); g.ellipse(o.x, o.y + 2, o.r, 6, 0, 0, 7); g.fill(); },
    speaker(g, o) { sh(g, o); g.fillStyle = '#1a1a24'; MGH.rr(g, o.x - o.r * 0.85, o.y - o.r * 2, o.r * 1.7, o.r * 2.2, 6); g.fill(); ol(g, '#000'); const pu = 1 + Math.sin(L.t * 12) * 0.06; for (const [dy, rr] of [[-1.45, 0.38], [-0.55, 0.55]]) { g.fillStyle = '#3a3a48'; g.beginPath(); g.arc(o.x, o.y + o.r * dy, o.r * rr * pu, 0, 7); g.fill(); g.strokeStyle = `hsl(${(L.t * 120) % 360},90%,60%)`; g.lineWidth = 3; g.stroke(); } },
    cone(g, o) { sh(g, o, 0.8); g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(o.x - o.r * 0.75, o.y); g.lineTo(o.x, o.y - o.r * 2); g.lineTo(o.x + o.r * 0.75, o.y); g.closePath(); g.fill(); ol(g); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(o.x - o.r * 0.48, o.y - o.r * 0.7); g.lineTo(o.x - o.r * 0.28, o.y - o.r * 1.25); g.lineTo(o.x + o.r * 0.28, o.y - o.r * 1.25); g.lineTo(o.x + o.r * 0.48, o.y - o.r * 0.7); g.closePath(); g.fill(); g.fillStyle = '#e8601a'; MGH.rr(g, o.x - o.r, o.y - 6, o.r * 2, 10, 3); g.fill(); },
    brazier(g, o) { sh(g, o); g.fillStyle = rg(g, o.x, o.y - o.r, o.r * 1.2, '#8a8a9a', '#4a4a5a'); MGH.rr(g, o.x - o.r * 0.6, o.y - o.r * 1.6, o.r * 1.2, o.r * 1.7, 4); g.fill(); ol(g); g.fillStyle = '#3a3a48'; MGH.rr(g, o.x - o.r * 0.9, o.y - o.r * 1.9, o.r * 1.8, o.r * 0.4, 4); g.fill(); MGH.glow(g, o.x, o.y - o.r * 2.1, o.r * 1.3, 'rgba(255,140,40,0.5)'); for (let k = 0; k < 3; k++) { g.fillStyle = ['#ffd34d', '#ff8a2a', '#ff3a1a'][k]; g.beginPath(); g.ellipse(o.x + Math.sin(L.t * 8 + k) * 4, o.y - o.r * 2.1 - k * 6, o.r * (0.5 - k * 0.12), o.r * (0.7 - k * 0.15), 0, 0, 7); g.fill(); } },
    statue(g, o) { sh(g, o); g.fillStyle = '#f0ece4'; MGH.rr(g, o.x - o.r * 0.8, o.y - o.r * 0.9, o.r * 1.6, o.r, 4); g.fill(); ol(g, '#8a8070'); g.fillStyle = rg(g, o.x, o.y - o.r * 1.6, o.r, '#ffffff', '#c8c0b0'); g.beginPath(); g.arc(o.x, o.y - o.r * 1.6, o.r * 0.55, 0, 7); g.fill(); ol(g, '#8a8070'); g.fillStyle = '#d8a020'; g.fillRect(o.x - o.r * 0.8, o.y - o.r * 0.95, o.r * 1.6, 4); },
    bucket(g, o) { sh(g, o, 0.9); const c = ['#e8323e', '#3a8aff', '#ffd02a', '#3ac85a'][Math.floor(o.x) % 4]; g.fillStyle = '#c8ccd4'; g.beginPath(); g.moveTo(o.x - o.r * 0.8, o.y - o.r * 1.4); g.lineTo(o.x + o.r * 0.8, o.y - o.r * 1.4); g.lineTo(o.x + o.r * 0.65, o.y); g.lineTo(o.x - o.r * 0.65, o.y); g.closePath(); g.fill(); ol(g, '#5a5e68'); g.fillStyle = c; g.beginPath(); g.ellipse(o.x, o.y - o.r * 1.4, o.r * 0.8, o.r * 0.25, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(o.x + o.r * 0.3, o.y - o.r * 1.4); g.quadraticCurveTo(o.x + o.r * 0.5, o.y - o.r * 0.6, o.x + o.r * 0.35, o.y - o.r * 0.3); g.lineWidth = 7; g.strokeStyle = c; g.stroke(); },
    tree(g, o) { sh(g, o, 1.1); g.fillStyle = '#7a4a22'; g.fillRect(o.x - 6, o.y - o.r, 12, o.r); for (const [dx, dy, rr, c] of [[-0.5, -1.4, 0.75, '#3a8a3a'], [0.5, -1.4, 0.75, '#3a8a3a'], [0, -1.9, 0.85, '#4aa84a'], [0, -1.3, 0.7, '#5ab85a']]) { g.fillStyle = c; g.beginPath(); g.arc(o.x + dx * o.r, o.y + dy * o.r, rr * o.r, 0, 7); g.fill(); } },
  };
  const B = { // bouncy obstacles (k = squash on hit)
    pumpkin(g, o, k) { sh(g, o); g.fillStyle = rg(g, o.x, o.y - 6, o.r * k, '#ffb050', '#d8601a'); for (const dx of [-0.45, 0.45, 0]) { g.beginPath(); g.ellipse(o.x + dx * o.r * k, o.y - 6, o.r * 0.6 * k, o.r * 0.85 * k, 0, 0, 7); g.fill(); } g.fillStyle = '#3a7a2a'; g.fillRect(o.x - 3, o.y - 6 - o.r * k - 8, 6, 12); },
    beachball(g, o, k) { sh(g, o); const r = o.r * k; for (let q = 0; q < 6; q++) { g.fillStyle = ['#e8323e', '#ffffff', '#3a8aff', '#ffffff', '#ffd02a', '#ffffff'][q]; g.beginPath(); g.moveTo(o.x, o.y - 6); g.arc(o.x, o.y - 6, r, q * Math.PI / 3 + L.t, (q + 1) * Math.PI / 3 + L.t); g.closePath(); g.fill(); } g.beginPath(); g.arc(o.x, o.y - 6, r, 0, 7); ol(g, 'rgba(0,0,0,0.3)', 2); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(o.x - r * 0.35, o.y - 6 - r * 0.35, r * 0.25, 0, 7); g.fill(); },
    barrel(g, o, k) { sh(g, o); const r = o.r * k; g.fillStyle = '#ff7a1a'; MGH.rr(g, o.x - r * 0.8, o.y - r * 1.6, r * 1.6, r * 1.7, 8); g.fill(); ol(g); g.fillStyle = '#fff'; for (const dy of [-1.25, -0.6]) g.fillRect(o.x - r * 0.8, o.y + r * dy, r * 1.6, r * 0.22); },
    jelly(g, o, k) { sh(g, o); const r = o.r * k, w = 1 + Math.sin(L.t * 9) * 0.05; g.fillStyle = 'rgba(255,90,140,0.85)'; g.beginPath(); g.moveTo(o.x - r * w, o.y); g.quadraticCurveTo(o.x - r * w, o.y - r * 1.6, o.x, o.y - r * 1.5); g.quadraticCurveTo(o.x + r * w, o.y - r * 1.6, o.x + r * w, o.y); g.closePath(); g.fill(); ol(g, '#a8204a'); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(o.x - r * 0.4, o.y - r * 1.0, r * 0.15, r * 0.3, 0, 0, 7); g.fill(); g.fillStyle = '#e8323e'; g.beginPath(); g.arc(o.x, o.y - r * 1.55, 6, 0, 7); g.fill(); },
    mushroom(g, o, k) { sh(g, o); const r = o.r * k; g.fillStyle = '#f4ead8'; MGH.rr(g, o.x - r * 0.35, o.y - r, r * 0.7, r, 6); g.fill(); MGH.glow(g, o.x, o.y - r * 1.1, r * 1.5, 'rgba(120,220,255,0.4)'); g.fillStyle = rg(g, o.x, o.y - r * 1.1, r, '#9ae8ff', '#3a7ad8'); g.beginPath(); g.ellipse(o.x, o.y - r * 1.05, r, r * 0.6, 0, Math.PI, 0); g.closePath(); g.fill(); ol(g, '#1a3a7a'); g.fillStyle = '#fff'; for (const dx of [-0.5, 0, 0.5]) { g.beginPath(); g.arc(o.x + dx * r, o.y - r * 1.3 + Math.abs(dx) * r * 0.2, r * 0.12, 0, 7); g.fill(); } },
    discopad(g, o, k) { sh(g, o); const r = o.r * k; g.fillStyle = `hsl(${(L.t * 160 + o.x) % 360},90%,60%)`; g.beginPath(); g.arc(o.x, o.y - 4, r, 0, 7); g.fill(); ol(g, '#fff', 4); g.fillStyle = 'rgba(255,255,255,0.8)'; for (let q = 0; q < 6; q++) { const a = q * 1.05 + L.t * 3; g.beginPath(); g.arc(o.x + Math.cos(a) * r * 0.55, o.y - 4 + Math.sin(a) * r * 0.55, 3, 0, 7); g.fill(); } },
    gymball(g, o, k) { sh(g, o); const r = o.r * k; g.fillStyle = rg(g, o.x, o.y - 6, r, '#8ac8ff', '#2a5ad8'); g.beginPath(); g.arc(o.x, o.y - 6, r, 0, 7); g.fill(); ol(g, '#1a2a6a'); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; g.beginPath(); g.arc(o.x, o.y - 6, r * 0.75, 3.6, 4.6); g.stroke(); },
    slime(g, o, k) { sh(g, o); const r = o.r * k, w = 1 + Math.sin(L.t * 6 + o.x) * 0.07; g.fillStyle = 'rgba(120,230,90,0.9)'; g.beginPath(); g.ellipse(o.x, o.y - r * 0.5, r * w, r * 0.8 / w, 0, 0, 7); g.fill(); ol(g, '#2a7a1a'); g.fillStyle = '#1a2a1a'; for (const dx of [-0.3, 0.3]) { g.beginPath(); g.arc(o.x + dx * r, o.y - r * 0.65, 4, 0, 7); g.fill(); } },
    drum(g, o, k) { sh(g, o); const r = o.r * k; g.fillStyle = '#c8302a'; g.fillRect(o.x - r, o.y - r * 1.2, r * 2, r * 1.1); ol(g); g.fillStyle = '#f4ead8'; g.beginPath(); g.ellipse(o.x, o.y - r * 1.2, r, r * 0.4, 0, 0, 7); g.fill(); ol(g); g.strokeStyle = '#ffd34d'; g.lineWidth = 2; for (let q = 0; q < 5; q++) { g.beginPath(); g.moveTo(o.x - r + q * r * 0.5, o.y - r * 1.15); g.lineTo(o.x - r + q * r * 0.5 + r * 0.25, o.y - r * 0.15); g.stroke(); } },
    sponge(g, o, k) { sh(g, o); const r = o.r * k; g.fillStyle = '#ffe04a'; MGH.rr(g, o.x - r, o.y - r * 1.2, r * 2, r * 1.2, 8); g.fill(); ol(g, '#a8901a'); g.fillStyle = '#3ac85a'; MGH.rr(g, o.x - r, o.y - r * 1.35, r * 2, r * 0.35, 6); g.fill(); g.fillStyle = 'rgba(160,130,20,0.5)'; for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(o.x - r * 0.6 + (q % 3) * r * 0.6, o.y - r * 0.8 + Math.floor(q / 3) * r * 0.35, 3, 0, 7); g.fill(); } },
  };
  const S2 = { // sliding obstacles (w × h)
    cart(g, o, c0 = '#a8743a', c1 = '#6a4422') { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(o.x - o.w / 2 + 4, o.y - o.h / 2 + 8, o.w, o.h); g.fillStyle = c0; MGH.rr(g, o.x - o.w / 2, o.y - o.h / 2 - 6, o.w, o.h, 6); g.fill(); g.strokeStyle = c1; g.lineWidth = 3; g.stroke(); g.fillStyle = '#2a2a2a'; for (const dx of [-0.3, 0.3]) { g.beginPath(); g.arc(o.x + dx * o.w, o.y + o.h / 2 - 4, 7, 0, 7); g.fill(); } },
    board(g, o) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(o.x + 4, o.y + 6, o.w / 2, o.h / 2.4, 0, 0, 7); g.fill(); g.fillStyle = '#ff6a8a'; g.beginPath(); g.ellipse(o.x, o.y - 4, o.w / 2, o.h / 2.4, 0, 0, 7); g.fill(); ol(g, '#a8204a'); g.fillStyle = '#fff'; g.fillRect(o.x - 3, o.y - o.h / 2.4, 6, o.h / 1.2); },
    bench(g, o) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(o.x - o.w / 2 + 4, o.y - o.h / 2 + 8, o.w, o.h); g.fillStyle = '#3a6a3a'; g.fillRect(o.x - o.w / 2, o.y - o.h / 2 - 6, o.w, o.h * 0.4); g.fillStyle = '#a8743a'; for (let q = 0; q < 3; q++) g.fillRect(o.x - o.w / 2, o.y - o.h / 2 + q * o.h * 0.22, o.w, o.h * 0.16); },
    bread(g, o) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(o.x - o.w / 2 + 4, o.y - o.h / 2 + 8, o.w, o.h); g.fillStyle = '#d8902a'; MGH.rr(g, o.x - o.w / 2, o.y - o.h / 2 - 6, o.w, o.h, 16); g.fill(); ol(g, '#8a5418'); g.strokeStyle = '#f0c070'; g.lineWidth = 3; for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(o.x - o.w * 0.3 + q * o.w * 0.25, o.y - o.h / 2); g.lineTo(o.x - o.w * 0.2 + q * o.w * 0.25, o.y + o.h / 2 - 12); g.stroke(); } },
    log(g, o) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(o.x - o.w / 2 + 4, o.y - o.h / 2 + 8, o.w, o.h); g.fillStyle = '#7a4a22'; MGH.rr(g, o.x - o.w / 2, o.y - o.h / 2 - 6, o.w, o.h, o.h / 2); g.fill(); ol(g); g.fillStyle = '#d8a868'; g.beginPath(); g.ellipse(o.x + o.w / 2 - 6, o.y - 6, 7, o.h / 2 - 2, 0, 0, 7); g.fill(); },
    crate(g, o, c = '#c8783a') { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(o.x - o.w / 2 + 4, o.y - o.h / 2 + 8, o.w, o.h); g.fillStyle = c; MGH.rr(g, o.x - o.w / 2, o.y - o.h / 2 - 6, o.w, o.h, 4); g.fill(); ol(g, '#5a3418'); g.strokeStyle = 'rgba(90,52,24,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(o.x - o.w / 2 + 4, o.y - o.h / 2 - 2); g.lineTo(o.x + o.w / 2 - 4, o.y + o.h / 2 - 10); g.moveTo(o.x + o.w / 2 - 4, o.y - o.h / 2 - 2); g.lineTo(o.x - o.w / 2 + 4, o.y + o.h / 2 - 10); g.stroke(); },
    mat(g, o) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(o.x - o.w / 2 + 4, o.y - o.h / 2 + 8, o.w, o.h); g.fillStyle = '#3a6ad8'; MGH.rr(g, o.x - o.w / 2, o.y - o.h / 2 - 6, o.w, o.h, 8); g.fill(); ol(g, '#1a2a6a'); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(o.x, o.y - o.h / 2 - 4); g.lineTo(o.x, o.y + o.h / 2 - 8); g.stroke(); },
    minecart(g, o) { this.cart(g, o, '#6a6a7a', '#3a3a48'); g.fillStyle = '#ffd34d'; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(o.x - 12 + q * 12, o.y - o.h / 2 - 6, 6, 0, 7); g.fill(); } },
    ottoman(g, o) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(o.x - o.w / 2 + 4, o.y - o.h / 2 + 8, o.w, o.h); g.fillStyle = '#8a1a4a'; MGH.rr(g, o.x - o.w / 2, o.y - o.h / 2 - 6, o.w, o.h, 14); g.fill(); ol(g, '#d8a020'); g.fillStyle = '#d8a020'; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(o.x - o.w * 0.3 + q * o.w * 0.3, o.y - 6, 3, 0, 7); g.fill(); } },
    roller(g, o) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(o.x - o.w / 2 + 4, o.y - o.h / 2 + 8, o.w, o.h); g.fillStyle = '#3ac8a8'; MGH.rr(g, o.x - o.w / 2, o.y - o.h / 2 - 6, o.w, o.h * 0.7, o.h * 0.35); g.fill(); ol(g, '#1a6a5a'); g.fillStyle = '#5a5e68'; g.fillRect(o.x - 3, o.y + o.h * 0.1 - 6, 6, o.h * 0.5); },
  };
  const ART = {
    farm: { pillar: ['stump', 'hay'], bumper: 'pumpkin', slider: 'cart' }, beach: { pillar: ['sandcastle'], bumper: 'beachball', slider: 'board' },
    city: { pillar: ['hydrant'], bumper: 'barrel', slider: 'bench' }, kitchen: { pillar: ['jar'], bumper: 'jelly', slider: 'bread' },
    night: { pillar: ['lantern', 'tomb'], bumper: 'mushroom', slider: 'log' }, disco: { pillar: ['speaker'], bumper: 'discopad', slider: 'crate' },
    gym: { pillar: ['cone'], bumper: 'gymball', slider: 'mat' }, dungeon: { pillar: ['brazier'], bumper: 'slime', slider: 'minecart' },
    ballroom: { pillar: ['statue'], bumper: 'drum', slider: 'ottoman' }, paint: { pillar: ['bucket'], bumper: 'sponge', slider: 'roller' },
    park: { pillar: ['tree', 'stump'], bumper: 'mushroom', slider: 'crate' },
  };
  const NAMES = { farm: ['🌾 HAY BALES & STUMPS', '🎃 BOUNCY PUMPKINS', '🛒 ROLLING CARTS', '🚜 FARMYARD MIX'], beach: ['🏰 SANDCASTLES', '🏐 BEACH BALLS', '🏄 DRIFTING SURFBOARDS', '🌴 BEACH PARTY'], city: ['🚒 FIRE HYDRANTS', '🚧 TRAFFIC BARRELS', '🪑 SLIDING BENCHES', '🏙️ BUSY STREET'],
    kitchen: ['🫙 JAM JARS', '🍮 WOBBLY JELLIES', '🍞 SLIDING LOAVES', '🍽️ KITCHEN CHAOS'], night: ['🏮 LANTERNS & TOMBS', '🍄 GLOW MUSHROOMS', '🪵 ROLLING LOGS', '🌙 SPOOKY PARK'], disco: ['🔊 SPEAKER STACKS', '🪩 DISCO PADS', '📦 DJ CRATES', '🕺 DANCE-FLOOR MIX'],
    gym: ['🚧 TRAINING CONES', '⚪ GYM BALLS', '🟦 SLIDING MATS', '🏋️ GYM CLASS'], dungeon: ['🔥 BRAZIERS', '🟢 BOUNCY SLIMES', '⛏️ MINECARTS', '🏰 DUNGEON MIX'], ballroom: ['🗿 STATUES', '🥁 DRUMS', '🛋️ VELVET OTTOMANS', '💃 BALLROOM MIX'],
    paint: ['🪣 PAINT BUCKETS', '🧽 SPONGES', '🖌️ PAINT ROLLERS', '🎨 STUDIO MIX'], park: ['🌳 TREES & STUMPS', '🍄 GLOW MUSHROOMS', '📦 SLIDING CRATES', '🌲 PARK MIX'] };
  const LABEL = kind => (NAMES[THEME[L.game] || 'park'] || NAMES.park)[{ pillars: 0, bumpers: 1, sliders: 2, mixed: 3 }[kind] || 0];
  function solids(g) {
    const T = L.terrain; if (!T) return; const A = ART[THEME[L.game] || 'park'];
    for (const o of T) {
      if (o.kind === 'pillar') { const list = A.pillar, nm = list[Math.floor(Math.abs(o.x * 7 + o.y * 3)) % list.length]; P[nm](g, o); }
      if (o.kind === 'bumper') B[A.bumper](g, o, 1 + (o.hit || 0) * 0.8);
      if (o.kind === 'slider') S2[A.slider](g, o);
    }
  }
  const dg0 = MG.drawGame.bind(MG);
  MG.drawGame = function (g, game, m, S, dt, frozen) {
    if (!L.kind || !GAMES.includes(game.id)) return dg0(g, game, m, S, dt, frozen);
    const d0 = game.draw, cd0 = Char.draw; L.zonesDone = true;
    Char.draw = function (g2, x, y, s, id, col, o) { if (!L.zonesDone && !(o && o.headOnly)) drawZones(g2); return cd0.apply(this, arguments); };
    game.draw = function (m2, S2, g2) { L.baseT = g2.getTransform(); L.zonesDone = false; d0.call(this, m2, S2, g2); draw(g2); };
    try { dg0(g, game, m, S, dt, frozen); } finally { game.draw = d0; Char.draw = cd0; }
    if (L.show > 0 && L.terrain) { const K = KINDS[L.kind], a = Math.min(1, L.show); g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(20,12,44,0.8)'; MGH.rr(g, 440, 64, 400, 46, 23); g.fill(); MGH.text(g, LABEL(L.kind), 640, 96, 22, '#ffe680', 'center', 'bold'); g.restore(); }
  };
  MG.layoutArt = { P, B, S2 };
})();
