'use strict';
// Planet Hop: orbit a planet and slingshot between planets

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
