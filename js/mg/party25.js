'use strict';
// The last two: Planet Hop (orbit + slingshot between planets) and Popcorn Panic (catch the popping corn)

// ======================================================================== PLANET HOP
MG.def({
  id: 'planethop', name: 'Planet Hop', type: 'Skill', controls: 'Button', dur: 45,
  rows: [['a', 'Let go of your orbit — fly straight ahead']],
  how: 'You circle a little planet. Press A to let go and you fly off in a straight line, the way you were heading. Drift close to another planet and its gravity grabs you. A star sits on one planet at a time — be the first to land there for +1 (the golden comet star is +2). Fly off into deep space and you are towed home, losing a second.',
  wins: 'Most stars.',
  PL: [[190, 210, 42, '#e07a4a'], [460, 150, 34, '#7ac0e8'], [760, 200, 46, '#9a7ae0'], [1080, 170, 38, '#6ad090'],
    [300, 470, 40, '#e8c060'], [620, 400, 30, '#e86a8a'], [930, 450, 44, '#5ab0b0'], [170, 640, 30, '#c0a0e0'], [500, 640, 36, '#e09a50'], [820, 650, 32, '#80c070'], [1120, 600, 40, '#d07ab0']],
  CAP: 52, // capture distance above the planet surface
  init(m, S) {
    S.pl = this.PL.map(([x, y, r, col], k) => ({ x, y, r, col, k, ring: k % 3 === 0, spin: R.range(0, 6) }));
    const homes = [0, 3, 7, 10];
    S.p = m.players.map((p, i) => ({ home: homes[i], on: homes[i], ang: R.range(0, 6), dir: i % 2 ? -1 : 1, x: 0, y: 0, vx: 0, vy: 0, fly: 0, lost: 0, last: -1, trail: [], n: 0 }));
    S.p.forEach(P => this.place(S, P));
    S.star = { pl: 5, gold: false, t: 0 }; S.fx = [];
    S.bot = [0, 1, 2, 3].map(() => ({ tol: R.range(0.05, 0.12), think: 0, wait: R.range(0.1, 0.5) }));
  },
  orb(S, P) { const pl = S.pl[P.on]; return pl.r + 30; },
  place(S, P) { const pl = S.pl[P.on], R0 = this.orb(S, P); P.x = pl.x + Math.cos(P.ang) * R0; P.y = pl.y + Math.sin(P.ang) * R0; },
  tangent(P) { return { x: -Math.sin(P.ang) * P.dir, y: Math.cos(P.ang) * P.dir }; },
  newStar(S) { const busy = new Set(S.p.filter(P => P.on >= 0).map(P => P.on)); let k, tries = 0; do { k = R.int(0, S.pl.length - 1); tries++; } while ((busy.has(k) || k === S.star.pl) && tries < 30); S.star = { pl: k, gold: Math.random() < 0.18, t: 0 }; },
  update(m, S, dt) {
    S.star.t += dt;
    S.pl.forEach(pl => { pl.spin += dt * 0.3; });
    S.p.forEach((P, i) => {
      if (P.lost > 0) { P.lost -= dt; if (P.lost <= 0) { P.on = P.home; P.fly = 0; P.last = -1; this.place(S, P); } return; }
      if (P.on >= 0) {
        P.ang += P.dir * dt * 2.4 * (60 / this.orb(S, P)) * 1.0; this.place(S, P);
        if (m.pressed(i, 'a')) { const t = this.tangent(P); P.vx = t.x * 430; P.vy = t.y * 430; P.last = P.on; P.on = -1; P.fly = 0; Sfx.tone(520, 0.08, 'triangle', 0.04); }
        return;
      }
      P.fly += dt; P.x += P.vx * dt; P.y += P.vy * dt;
      P.trail.push({ x: P.x, y: P.y, t: 0.5 }); if (P.trail.length > 24) P.trail.shift();
      for (const pl of S.pl) {
        if (pl.k === P.last && P.fly < 0.35) continue;
        const d = Math.hypot(P.x - pl.x, P.y - pl.y);
        if (d < pl.r + this.CAP) {
          // captured: pick the orbit direction that continues the motion
          const rx = P.x - pl.x, ry = P.y - pl.y, cr = rx * P.vy - ry * P.vx;
          P.on = pl.k; P.dir = cr >= 0 ? 1 : -1; P.ang = Math.atan2(ry, rx); this.place(S, P); P.trail = [];
          Sfx.tone(780, 0.06, 'sine', 0.04);
          if (pl.k === S.star.pl) { const v = S.star.gold ? 2 : 1; P.n += v; MGH.pop(`+${v} ★`, pl.x, pl.y - pl.r - 40, m.players[i].color, 28); MGH.burst(pl.x, pl.y - pl.r, ['#ffe680', '#fff', m.players[i].color], 18); Sfx.coin(); this.newStar(S); }
          return;
        }
      }
      if (P.x < -40 || P.x > 1320 || P.y < 20 || P.y > 760) { P.lost = 1; P.trail = []; MGH.pop('towed home…', clamp(P.x, 80, 1200), clamp(P.y, 90, 680), '#ccd', 16); }
    });
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], P = S.p[i], B = S.bot[i]; v.a = false;
    if (P.on < 0 || P.lost > 0) return;
    B.wait -= dt; if (B.wait > 0) return;
    // aim at the star planet if it is reachable in a straight line, else at a planet that is closer to it
    const tgt = S.pl[S.star.pl]; const t = this.tangent(P);
    const aimOk = (pl) => { const dx = pl.x - P.x, dy = pl.y - P.y, d = Math.hypot(dx, dy); if (pl.k === P.on) return false; const dot = (dx * t.x + dy * t.y) / d; if (dot < 0.9) return false;
      // first planet hit along the ray must be this one
      const perp = Math.abs(dx * t.y - dy * t.x); if (perp > pl.r + this.CAP - 12) return false;
      return !S.pl.some(o => { if (o.k === pl.k || o.k === P.on) return false; const ox = o.x - P.x, oy = o.y - P.y, along = ox * t.x + oy * t.y; return along > 0 && along < d && Math.abs(ox * t.y - oy * t.x) < o.r + this.CAP; }); };
    if (aimOk(tgt)) { v.a = true; B.wait = R.range(0.15, 0.5); return; }
    B.think += dt;
    if (B.think > 1.6 + B.tol * 10) { const here = Math.hypot(tgt.x - S.pl[P.on].x, tgt.y - S.pl[P.on].y);
      const step = S.pl.find(pl => pl.k !== P.on && Math.hypot(tgt.x - pl.x, tgt.y - pl.y) < here - 60 && aimOk(pl));
      if (step) { v.a = true; B.think = 0; B.wait = R.range(0.15, 0.5); } }
  },
  score(m, S) { return S.p.map(P => P.n); },
  fmt(s) { return `${s} ★`; },
  hud(m, S, i) { return `★ ${S.p[i].n}`; },
  draw(m, S, g) {
    const t = m.t;
    g.fillStyle = MGH.grad(g, 40, 720, ['#070a22', '#141a44', '#20144a']); g.fillRect(0, 40, 1280, 680);
    // nebula wisps + stars
    [[300, 300, 360, 'rgba(120,80,220,0.12)'], [980, 420, 420, 'rgba(60,160,220,0.10)'], [640, 120, 300, 'rgba(220,90,160,0.08)']].forEach(([x, y, r, c]) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); });
    for (let k = 0; k < 140; k++) { const x = MGH.hash(k * 3.1) * 1280, y = 40 + MGH.hash(k * 7.7) * 680, tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.6 + MGH.hash(k) * 2) + k)); g.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * tw * MGH.hash(k * 1.9)})`; g.fillRect(x, y, k % 9 ? 1.5 : 2.5, k % 9 ? 1.5 : 2.5); }
    // a far ringed gas giant and a comet
    g.fillStyle = MGH.grad(g, 0, 140, ['#4a3a6a', '#2a1a4a']); g.beginPath(); g.arc(1220, 70, 90, 0, 7); g.fill();
    g.strokeStyle = 'rgba(200,180,255,0.25)'; g.lineWidth = 6; g.beginPath(); g.ellipse(1220, 70, 150, 26, -0.25, 0, 7); g.stroke();
    const cx = (t * 90) % 1700 - 200, cy = 90 + ((t * 90) % 1700) * 0.08; g.strokeStyle = 'rgba(200,230,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - 90, cy - 7); g.stroke(); g.fillStyle = '#eaf6ff'; g.beginPath(); g.arc(cx, cy, 3, 0, 7); g.fill();
    // planets
    S.pl.forEach(pl => {
      const isStar = pl.k === S.star.pl;
      g.strokeStyle = isStar ? 'rgba(255,230,120,0.45)' : 'rgba(180,200,255,0.12)'; g.setLineDash([4, 8]); g.lineWidth = 2; g.beginPath(); g.arc(pl.x, pl.y, pl.r + this.CAP, 0, 7); g.stroke(); g.setLineDash([]);
      MGH.glow(g, pl.x, pl.y, pl.r * 1.8, pl.col, 0.25);
      if (pl.ring) { g.strokeStyle = Char.shade(pl.col, 0.3); g.lineWidth = 4; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(pl.x, pl.y, pl.r * 1.6, pl.r * 0.38, -0.3, Math.PI, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
      const gr = g.createRadialGradient(pl.x - pl.r * 0.4, pl.y - pl.r * 0.4, pl.r * 0.1, pl.x, pl.y, pl.r); gr.addColorStop(0, Char.shade(pl.col, 0.45)); gr.addColorStop(0.7, pl.col); gr.addColorStop(1, Char.shade(pl.col, -0.45));
      g.fillStyle = gr; g.beginPath(); g.arc(pl.x, pl.y, pl.r, 0, 7); g.fill();
      g.save(); g.beginPath(); g.arc(pl.x, pl.y, pl.r, 0, 7); g.clip();
      for (let q = 0; q < 4; q++) { const a = pl.spin + q * 1.7, ox = Math.cos(a) * pl.r * 0.55; if (Math.sin(a) < -0.2) continue; g.fillStyle = 'rgba(0,0,0,0.16)'; g.beginPath(); g.ellipse(pl.x + ox, pl.y + (q - 1.5) * pl.r * 0.35, pl.r * 0.2, pl.r * 0.12, 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(pl.x - pl.r, pl.y - pl.r * 0.15, pl.r * 2, pl.r * 0.12); g.restore();
      if (pl.ring) { g.strokeStyle = Char.shade(pl.col, 0.3); g.lineWidth = 4; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(pl.x, pl.y, pl.r * 1.6, pl.r * 0.38, -0.3, 0, Math.PI); g.stroke(); g.globalAlpha = 1; }
      if (isStar) { const by = pl.y - pl.r - 6 + Math.sin(t * 4) * 3, col = S.star.gold ? '#ffd34d' : '#fff6c0';
        g.strokeStyle = '#ddd'; g.lineWidth = 2; g.beginPath(); g.moveTo(pl.x, pl.y - pl.r + 2); g.lineTo(pl.x, by - 14); g.stroke();
        MGH.glow(g, pl.x, by - 22, 40, col, 0.5); g.save(); g.translate(pl.x, by - 22); g.rotate(t); g.fillStyle = col; g.beginPath(); for (let q = 0; q < 10; q++) { const rr = q % 2 ? 7 : 16, a = q * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.strokeStyle = '#b08a20'; g.lineWidth = 1.5; g.stroke(); g.restore();
        if (S.star.gold) MGH.text(g, '×2', pl.x + 26, by - 30, 15, '#ffd34d', 'center', 'bold'); }
    });
    // players
    S.p.forEach((P, i) => {
      const p = m.players[i];
      P.trail.forEach((q, k) => { g.globalAlpha = k / P.trail.length * 0.5; g.fillStyle = p.color; g.beginPath(); g.arc(q.x, q.y, 3 + k * 0.25, 0, 7); g.fill(); }); g.globalAlpha = 1;
      if (P.lost > 0) { g.globalAlpha = 0.5; const pl = S.pl[P.home]; MGH.text(g, '⟲', pl.x, pl.y + 8, 26, p.color, 'center', 'bold'); g.globalAlpha = 1; return; }
      if (P.on >= 0) { // aim guide
        const tg = this.tangent(P); g.strokeStyle = p.color; g.globalAlpha = 0.35; g.setLineDash([6, 8]); g.lineWidth = 2; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(P.x + tg.x * 120, P.y + tg.y * 120); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      else { const sp = Math.hypot(P.vx, P.vy) || 1, ux = -P.vx / sp, uy = -P.vy / sp; for (let q = 0; q < 3; q++) { const d = 26 + q * 9 + Math.sin(t * 30 + q) * 2; g.fillStyle = ['#fff3b0', '#ffb040', '#ff6a2a'][q]; g.globalAlpha = 0.85 - q * 0.2; g.beginPath(); g.arc(P.x + ux * d, P.y + uy * d, 7 - q * 1.5, 0, 7); g.fill(); } g.globalAlpha = 1; }
      g.save(); g.translate(P.x, P.y);
      // little glass helmet bubble
      g.fillStyle = 'rgba(200,230,255,0.18)'; g.beginPath(); g.arc(0, 0, 25, 0, 7); g.fill(); g.strokeStyle = 'rgba(220,240,255,0.6)'; g.lineWidth = 2; g.stroke();
      g.restore();
      Char.draw(g, P.x, P.y, 19, p.el.id, p.color, { mood: P.on < 0 ? 'excited' : null, seed: i, look: P.on >= 0 ? this.tangent(P) : { x: P.vx / 430, y: P.vy / 430 } });
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(P.x - 9, P.y - 12, 6, 3, -0.6, 0, 7); g.fill();
    });
  }
});

// ======================================================================== POPCORN PANIC
MG.def({
  id: 'popcorn', name: 'Popcorn Panic', type: 'Coins', controls: 'Move + button', dur: 40,
  rows: [['pad', 'Run left and right'], ['a', 'Quick dash']],
  how: 'The giant popcorn machine has gone wild! Kernels fly out of the kettle and rain down on the cinema lobby. Run under them and catch them in your bucket (+1). Golden butter puffs are worth 3. Dodge the burnt black kernels — they cost you 2. Bump into a rival and you both stumble.',
  wins: 'Most popcorn in the bucket.',
  FLOOR: 640, LIP: 532,
  init(m, S) {
    S.p = m.players.map((p, i) => ({ x: 200 + i * 290, vx: 0, dash: 0, cd: 0, stun: 0, n: 0, face: 1, wob: 0 }));
    S.k = []; S.spawn = 0.5; S.pot = 0; S.burst = 0; S.fly = [];
    S.bot = [0, 1, 2, 3].map(() => ({ err: R.range(-30, 30), react: R.range(0.15, 0.35), tick: 0, tgt: 640 }));
  },
  fire(S, n) {
    for (let q = 0; q < n; q++) { const r = Math.random(), kind = r < 0.08 ? 'gold' : r < 0.26 ? 'burnt' : 'pop';
      const vx = R.range(-360, 360); S.k.push({ kind, x: 640 + R.range(-30, 30), y: 250, vx, vy: R.range(-640, -460), rot: R.range(0, 6), vr: R.range(-6, 6), seed: Math.random() * 100 }); }
    S.burst = 0.2;
  },
  update(m, S, dt) {
    S.spawn -= dt; S.burst = Math.max(0, S.burst - dt); S.pot += dt;
    if (S.spawn <= 0) { const late = m.t > 25; this.fire(S, R.int(late ? 2 : 1, late ? 4 : 3)); S.spawn = R.range(0.45, 0.85) * (late ? 0.8 : 1); Sfx.tone(R.range(500, 900), 0.03, 'square', 0.02); }
    S.p.forEach((P, i) => {
      P.cd = Math.max(0, P.cd - dt); P.wob = Math.max(0, P.wob - dt);
      if (P.stun > 0) { P.stun -= dt; P.vx *= 0.85; }
      else if (P.dash > 0) { P.dash -= dt; }
      else { const ax = m.axis(i).x; P.vx += (ax * 520 - P.vx) * Math.min(1, dt * 10); if (Math.abs(ax) > 0.2) P.face = Math.sign(ax);
        if (m.pressed(i, 'a') && P.cd <= 0) { P.dash = 0.18; P.cd = 0.9; P.vx = P.face * 980; } }
      P.x = clamp(P.x + P.vx * dt, 50, 1230);
    });
    // bumping
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const A = S.p[a], B = S.p[b], d = B.x - A.x;
      if (Math.abs(d) < 64) { const push = (64 - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1); A.x -= push; B.x += push;
        if ((A.dash > 0 || B.dash > 0) && A.stun <= 0 && B.stun <= 0) { [A, B].forEach(P => { if (P.dash <= 0) { P.stun = 0.5; P.vx = 0; } }); MGH.burst((A.x + B.x) / 2, this.LIP + 30, ['#fff', '#ffe08a'], 8); Sfx.tone(180, 0.08, 'square', 0.04); } } }
    // kernels
    for (const k of S.k) { k.vy += 900 * dt; const py = k.y; k.x += k.vx * dt; k.y += k.vy * dt; k.rot += k.vr * dt;
      if (k.x < 20 || k.x > 1260) { k.vx *= -0.7; k.x = clamp(k.x, 20, 1260); }
      if (k.vy > 0 && py < this.LIP && k.y >= this.LIP) { const w = S.p.findIndex(P => Math.abs(P.x - k.x) < 40);
        if (w >= 0) { k.dead = true; const P = S.p[w], v = k.kind === 'gold' ? 3 : k.kind === 'burnt' ? -2 : 1; P.n = Math.max(0, P.n + v); P.wob = 0.25;
          if (v > 0) { MGH.pop(`+${v}`, P.x, this.LIP - 40, m.players[w].color, v > 1 ? 30 : 20); if (v > 1) Sfx.coin(); else Sfx.tone(900, 0.03, 'sine', 0.03); }
          else { MGH.pop('burnt! −2', P.x, this.LIP - 40, '#ff8a6a', 22); MGH.burst(P.x, this.LIP, ['#333', '#666'], 10); Sfx.tone(140, 0.12, 'sawtooth', 0.04); } } }
      if (k.y > this.FLOOR + 30) { k.dead = true; if (k.kind !== 'burnt') S.fly.push({ x: k.x, y: this.FLOOR + 34 + R.range(0, 20), seed: k.seed, t: 6 }); } }
    S.k = S.k.filter(k => !k.dead);
    S.fly.forEach(f => f.t -= dt); S.fly = S.fly.filter(f => f.t > 0).slice(-60);
  },
  land(k, lip) { // where a kernel will cross the bucket line
    const a = 450, b = k.vy, c = k.y - lip; if (k.y > lip && k.vy > 0) return null; const d = b * b - 4 * a * c; if (d < 0) return null; const tt = (-b + Math.sqrt(d)) / (2 * a); return { x: k.x + k.vx * tt, t: tt };
  },
  bot(m, S, i, dt) {
    const v = m.vin[i], P = S.p[i], B = S.bot[i]; v.a = false; B.tick -= dt;
    if (B.tick <= 0) { B.tick = B.react;
      let best = null, bs = -1e9;
      for (const k of S.k) { const L = this.land(k, this.LIP); if (!L || L.x < 40 || L.x > 1240) continue; const run = Math.abs(L.x - P.x) / 520;
        const val = k.kind === 'gold' ? 3 : k.kind === 'burnt' ? -5 : 1; if (val < 0) continue; if (run > L.t + 0.15) continue;
        const sc = val * 2 - run - Math.abs(L.x - (200 + i * 293)) / 220 - (S.p.some((o, j) => j !== i && Math.abs(o.x - L.x) < Math.abs(P.x - L.x) - 20) ? 1.2 : 0);
        if (sc > bs) { bs = sc; best = L; } }
      B.tgt = best ? best.x + B.err * 0.5 : 200 + i * 293 + Math.sin(m.t * 0.7 + i * 1.6) * 80; B.err = R.range(-30, 30);
      // avoid a burnt kernel about to land on us
      const danger = S.k.find(k => { if (k.kind !== 'burnt') return false; const L = this.land(k, this.LIP); return L && L.t < 0.5 && Math.abs(L.x - P.x) < 50; });
      if (danger) B.tgt = P.x + (danger.x < P.x ? 120 : -120); }
    const dx = B.tgt - P.x; v.ax = Math.abs(dx) < 12 ? 0 : clamp(dx / 60, -1, 1);
    if (Math.abs(dx) > 260 && P.cd <= 0 && Math.random() < 0.05) v.a = true;
  },
  score(m, S) { return S.p.map(P => P.n); },
  fmt(s) { return `${s} 🍿`; },
  hud(m, S, i) { return `🍿 ${S.p[i].n}`; },
  kernel(g, x, y, s, kind, rot, seed) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    if (kind === 'burnt') { g.fillStyle = '#2a2420'; [[0, 0, 7], [-5, -3, 5], [5, -2, 5], [0, 5, 5]].forEach(([a, b, r]) => { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }); g.fillStyle = 'rgba(255,120,60,0.6)'; g.fillRect(-1, -1, 2, 2); g.strokeStyle = 'rgba(80,80,80,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(4, -14, 0, -19); g.stroke(); }
    else { const base = kind === 'gold' ? '#ffd040' : '#fffaf0', sh = kind === 'gold' ? '#d8a020' : '#e8dcc0';
      [[0, 0, 7], [-6, -3, 6], [6, -3, 6], [-3, 5, 5.5], [4, 5, 5], [0, -7, 5]].forEach(([a, b, r], q) => { g.fillStyle = q % 2 ? sh : base; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); });
      g.fillStyle = kind === 'gold' ? '#a87010' : '#d8a060'; g.beginPath(); g.ellipse(1, 3, 3, 2, 0.4, 0, 7); g.fill(); }
    g.restore();
  },
  draw(m, S, g) {
    const t = m.t, F = this.FLOOR;
    // cinema lobby: velvet curtains, a marquee of bulbs, film posters, patterned carpet
    g.fillStyle = MGH.grad(g, 40, F, ['#3a0e18', '#5a1624', '#40101c']); g.fillRect(0, 40, 1280, F - 40);
    for (let x = 0; x < 1280; x += 40) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, 40, 14, F - 40); g.fillStyle = 'rgba(255,120,140,0.06)'; g.fillRect(x + 20, 40, 8, F - 40); }
    // posters
    [[150, 'SPACE CATS', '#2a4a8a'], [1130, 'THE BIG POP', '#7a3a1a']].forEach(([x, s, col], k) => { g.fillStyle = '#c8a050'; g.fillRect(x - 74, 120, 148, 210); g.fillStyle = col; g.fillRect(x - 66, 128, 132, 194);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(x, 210, 38, 0, 7); g.fill(); g.fillStyle = k ? '#ffe08a' : '#cfe8ff'; g.beginPath(); g.arc(x, 210, 22, 0, 7); g.fill();
      MGH.text(g, s, x, 300, 15, '#fff', 'center', 'bold');
      for (let q = 0; q < 8; q++) { const on = Math.floor(t * 4 + q) % 2; g.fillStyle = on ? '#ffe9a0' : '#8a6a30'; g.beginPath(); g.arc(x - 74 + q * 21, 114, 4, 0, 7); g.fill(); } });
    // marquee
    g.fillStyle = MGH.grad(g, 44, 96, ['#c8902a', '#8a5a18']); MGH.rr(g, 380, 48, 520, 50, 10); g.fill();
    for (let q = 0; q < 26; q++) { const on = (Math.floor(t * 6) + q) % 3 !== 0; g.fillStyle = on ? '#fff3b0' : '#6a4a18'; g.beginPath(); g.arc(392 + q * 19.6, 54, 3.5, 0, 7); g.arc(392 + q * 19.6, 92, 3.5, 0, 7); g.fill(); }
    MGH.text(g, 'NOW POPPING', 640, 82, 24, '#3a1a08', 'center', 'bold');
    // the popcorn machine
    const sh = S.burst > 0 ? Math.sin(t * 80) * 3 : 0;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(640, 470, 130, 18, 0, 0, 7); g.fill();
    g.fillStyle = '#b01c28'; MGH.rr(g, 530, 380, 220, 90, 8); g.fill(); g.fillStyle = '#d83040'; g.fillRect(530, 380, 220, 14);
    g.fillStyle = '#f2c040'; MGH.rr(g, 590, 410, 100, 36, 6); g.fill(); MGH.text(g, 'POP!', 640, 437, 20, '#b01c28', 'center', 'bold');
    g.fillStyle = 'rgba(200,230,255,0.18)'; g.fillRect(540 + sh, 200, 200, 180); g.strokeStyle = '#d83040'; g.lineWidth = 8; g.strokeRect(540 + sh, 200, 200, 180);
    // corn piled inside
    for (let q = 0; q < 40; q++) this.kernel(g, 556 + sh + MGH.hash(q * 3.3) * 168, 372 - MGH.hash(q * 5.1) * 50 * (1 - Math.abs(MGH.hash(q * 3.3) - 0.5)), 0.8, 'pop', q, q);
    // kettle
    g.strokeStyle = '#999'; g.lineWidth = 4; g.beginPath(); g.moveTo(640 + sh, 200); g.lineTo(640 + sh, 228); g.stroke();
    g.fillStyle = MGH.grad(g, 226, 270, ['#e0e0e8', '#8a8a98']); g.beginPath(); g.ellipse(640 + sh, 244, 46, 22, 0, 0, Math.PI); g.fill(); g.fillStyle = '#c0c0cc'; g.beginPath(); g.ellipse(640 + sh, 244, 46, 8, 0, 0, 7); g.fill();
    g.fillStyle = '#b01c28'; g.beginPath(); g.moveTo(520 + sh, 200); g.lineTo(640 + sh, 150); g.lineTo(760 + sh, 200); g.closePath(); g.fill(); g.fillStyle = '#f2c040'; g.beginPath(); g.arc(640 + sh, 150, 9, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(552 + sh, 210, 14, 150);
    if (S.burst > 0) MGH.glow(g, 640, 240, 90, '#fff3c0', S.burst * 3);
    // carpet floor
    g.fillStyle = MGH.grad(g, F, 720, ['#5a1a30', '#3a0e20']); g.fillRect(0, F, 1280, 80);
    for (let x = -20; x < 1300; x += 60) { g.fillStyle = 'rgba(240,190,80,0.16)'; g.beginPath(); g.moveTo(x, F + 40); g.lineTo(x + 30, F + 20); g.lineTo(x + 60, F + 40); g.lineTo(x + 30, F + 60); g.closePath(); g.fill(); }
    g.fillStyle = '#c8902a'; g.fillRect(0, F, 1280, 4);
    S.fly.forEach(f => { g.globalAlpha = Math.min(1, f.t); this.kernel(g, f.x, f.y, 0.7, 'pop', f.seed, f.seed); }); g.globalAlpha = 1;
    // landing hints for golden puffs
    S.k.forEach(k => { if (k.kind !== 'gold') return; const L = this.land(k, this.LIP); if (L && L.t < 1) { g.fillStyle = `rgba(255,210,60,${0.25 + 0.3 * (1 - L.t)})`; g.beginPath(); g.ellipse(L.x, F + 10, 30, 7, 0, 0, 7); g.fill(); } });
    // players with buckets held overhead
    S.p.forEach((P, i) => { const p = m.players[i], y = F - 20, bob = P.stun > 0 ? Math.sin(t * 30) * 3 : Math.abs(Math.sin(t * 12)) * (Math.abs(P.vx) > 40 ? 4 : 0);
      MGH.shadow(g, P.x, F + 4, 30, 0.35);
      if (P.dash > 0) for (let s = 1; s < 4; s++) { g.globalAlpha = 0.15; g.fillStyle = p.color; g.beginPath(); g.arc(P.x - P.vx * 0.02 * s, y - bob, 26, 0, 7); g.fill(); } g.globalAlpha = 1;
      Char.draw(g, P.x, y - bob, 26, p.el.id, p.color, { mood: P.stun > 0 ? 'dizzy' : P.wob > 0 ? 'cheer' : null, seed: i, look: { x: P.face, y: 0 } });
      // bucket
      const by = this.LIP + 4 - bob + (P.wob > 0 ? Math.sin(P.wob * 40) * 2 : 0);
      g.strokeStyle = Char.shade(p.color, -0.3); g.lineWidth = 4; g.beginPath(); g.moveTo(P.x - 22, by + 30); g.lineTo(P.x - 26, by + 44); g.moveTo(P.x + 22, by + 30); g.lineTo(P.x + 26, by + 44); g.stroke();
      const fill = Math.min(1, P.n / 30); for (let q = 0; q < 3 + Math.floor(fill * 8); q++) this.kernel(g, P.x - 24 + MGH.hash(q * 2.7 + i) * 48, by - 4 - MGH.hash(q * 4.1 + i) * (6 + fill * 14), 0.7, 'pop', q, q);
      g.save(); g.beginPath(); g.moveTo(P.x - 40, by); g.lineTo(P.x + 40, by); g.lineTo(P.x + 30, by + 40); g.lineTo(P.x - 30, by + 40); g.closePath(); g.clip();
      for (let s = 0; s < 8; s++) { g.fillStyle = s % 2 ? '#fff' : p.color; g.fillRect(P.x - 40 + s * 10, by, 10, 40); } g.restore();
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(P.x - 40, by); g.lineTo(P.x + 40, by); g.lineTo(P.x + 30, by + 40); g.lineTo(P.x - 30, by + 40); g.closePath(); g.stroke();
      g.fillStyle = '#fff'; g.fillRect(P.x - 41, by - 3, 82, 5);
      if (P.cd > 0 && P.dash <= 0) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(P.x - 20, F + 14, 40 * (1 - P.cd / 0.9), 4); } });
    // kernels in flight
    S.k.forEach(k => { if (k.kind === 'gold') MGH.glow(g, k.x, k.y, 26, '#ffe080', 0.5); this.kernel(g, k.x, k.y, k.kind === 'gold' ? 1.5 : 1.2, k.kind, k.rot, k.seed); });
  }
});
