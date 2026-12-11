'use strict';
// Fourfold Clash, part 5: Sahu the pharaoh (hero 35) — Royal Flail, Rising Pyramid, Mummy Wrap shot art, Ankh of Life.
(function () {
  const X = window.BRAWLX, { lg, sh, glint } = X;
  const OUT = 'rgba(20,14,30,0.85)';
  const GOLD = ['#fff0a0', '#f4c430', '#a87a10'];
  const P = (S, f, W, cs, o) => { const p = Object.assign({ own: f.i, kind: 'sig', x: f.x + f.face * 40, y: f.y - 44, vx: 0, vy: 0, t: 0, set: new Set(), tick: {}, cs, col: W.c0, col2: W.c1, life: 1 }, o); S.proj.push(p); return p; };
  const live = (S, f) => S.f.filter(o => o.i !== f.i && o.lives > 0 && o.state !== 'dead');

  X.ARMS[35] = { name: 'Royal Flail', art: 'flail', cls: 'hammer', c0: '#f4c430', c1: '#2a5ab8', spx: 'pyramid', spname: 'Rising Pyramid', dmg: 12.5, base: 330, len: 84 };
  X.ART.flail = function (g, W, t) { // a striped gold-and-blue handle and three beaded strands that swing with the blow
    sh(g, lg(g, 0, -4, 0, 4, GOLD), () => MGH.rr(g, -14, -4, 58, 8, 4), 1.6);
    g.save(); g.beginPath(); MGH.rr(g, -14, -4, 58, 8, 4); g.clip(); g.fillStyle = '#2a5ab8'; for (let x = -10; x < 44; x += 9) g.fillRect(x, -4, 4, 8); g.restore();
    sh(g, lg(g, 40, -7, 52, 7, GOLD), () => g.ellipse(46, 0, 6, 7, 0, 0, 7), 1.4);
    for (let k = 0; k < 3; k++) { const a = (k - 1) * 0.28 + Math.sin(t * 9 + k) * 0.12; g.save(); g.translate(50, 0); g.rotate(a);
      for (let q = 0; q < 6; q++) { g.fillStyle = q % 2 ? '#2a5ab8' : '#f4c430'; g.strokeStyle = OUT; g.lineWidth = 1; g.beginPath(); g.ellipse(4 + q * 6, 0, 3.4, 2.8, 0, 0, 7); g.fill(); g.stroke(); }
      sh(g, lg(g, 38, -4, 48, 4, GOLD), () => { g.moveTo(38, -4); g.lineTo(50, 0); g.lineTo(38, 4); g.closePath(); }, 1.2); g.restore(); }
    glint(g, 96, -6, t); };

  X.SPECIAL.pyramid = function (m, S, f, c, cs, x, y, W, K) { const d = f.face;
    const tg = live(S, f).filter(o => (o.x - f.x) * d > 0 && Math.abs(o.x - f.x) < 520 && Math.abs(o.y - f.y) < 260).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
    const px = tg ? tg.x : f.x + d * 220, gy = this.groundBelow(S, px, (tg ? tg.y : f.y) - 60); if (gy >= 1300) { Sfx.tone(200, 0.1, 'triangle', 0.04); return; }
    S.areas.push({ own: f.i, kind: 'burst', col: ['#fff0a0', '#e8c070'], x: px, y: gy - 85, w: 170, h: 170, t: 0, life: 0.3, hit: K.H(12 * cs, 360, 11 * cs, 82), set: new Set() });
    P(S, f, W, cs, { art: 'pyramid', x: px, y: gy, still: true, harmless: true, r: 10, life: 1.0 });
    this.pushPart(S, px, gy - 10, 16, { col: ['#e8d09a', '#c8a060'], v: 300, life: 0.6, a: -Math.PI / 2, spread: 1.6, grav: 900 }); S.shake = Math.max(S.shake, 8); Sfx.boom(); };

  Object.assign(X.PROJ, {
    pyramid(g, p, t) { const up = Math.min(1, p.t / 0.14), down = Math.max(0, (p.t - 0.7) / 0.3), h = 150 * up * (1 - down), w = 95; if (h < 2) return;
      g.fillStyle = lg(g, -w, -h, w, 0, ['#f4dca0', '#d8b070', '#a87a40']); g.strokeStyle = '#5a3a14'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(-w, 0); g.lineTo(0, -h); g.lineTo(w, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(90,58,20,0.25)'; g.beginPath(); g.moveTo(0, -h); g.lineTo(w, 0); g.lineTo(w * 0.25, 0); g.closePath(); g.fill(); // shaded face
      g.strokeStyle = 'rgba(90,58,20,0.45)'; g.lineWidth = 1.2; for (let k = 1; k < 6; k++) { const yy = -h * k / 6, hw = w * (1 - k / 6); g.beginPath(); g.moveTo(-hw, yy); g.lineTo(hw, yy); g.stroke(); }
      const ch = h * 0.18; g.fillStyle = lg(g, -w * 0.18, -h, w * 0.18, -h + ch, GOLD); g.beginPath(); g.moveTo(-w * 0.18, -h + ch); g.lineTo(0, -h); g.lineTo(w * 0.18, -h + ch); g.closePath(); g.fill(); // gold capstone
      g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, 0, -h, 40, 'rgba(255,220,120,0.6)'); g.restore(); },
    wrap(g, p, t) { // a linen bandage lashing out from the hand, with a wrapped knot at its end
      const ox = (p.ox !== undefined ? p.ox : p.x) - p.x, oy = (p.oy !== undefined ? p.oy : p.y) - p.y, n = 14;
      g.lineCap = 'round';
      for (const [col, w] of [['#5a4a2a', 13], ['#f4ecd8', 10]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath();
        for (let k = 0; k <= n; k++) { const f = k / n, x = ox * (1 - f), y = oy * (1 - f) + Math.sin(f * 9 - t * 18) * 6 * Math.sin(f * Math.PI); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
      g.strokeStyle = 'rgba(160,140,100,0.7)'; g.lineWidth = 1.2; for (let k = 1; k < n; k += 2) { const f = k / n, x = ox * (1 - f), y = oy * (1 - f) + Math.sin(f * 9 - t * 18) * 6 * Math.sin(f * Math.PI); g.beginPath(); g.moveTo(x - 3, y - 5); g.lineTo(x + 3, y + 5); g.stroke(); }
      g.fillStyle = '#f4ecd8'; g.strokeStyle = '#5a4a2a'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, p.r * 0.8, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(140,120,80,0.8)'; g.lineWidth = 1.5; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(-p.r * 0.7, k * p.r * 0.35 - 3); g.lineTo(p.r * 0.7, k * p.r * 0.35 + 3); g.stroke(); }
      g.fillStyle = '#f4c430'; g.beginPath(); g.arc(0, 0, p.r * 0.22, 0, 7); g.fill(); },
  });
  X.TICK.wrap = function (m, S, p, dt) { // out, then snap back: on the way back it hits, so it yanks foes toward the pharaoh
    const o = S.f[p.own]; if (!o || o.lives <= 0 || o.state === 'dead') { p.dead = true; return 'skip'; }
    p.ox = o.x + o.face * 30; p.oy = o.y - 48;
    if (!p.back && p.t >= p.out) { p.back = true; p.harmless = false; p.vx = -p.vx * 1.15; Sfx.whoosh(false); }
    if (p.back) { p.y += (p.oy - p.y) * Math.min(1, dt * 5); if ((p.vx > 0 && p.x >= p.ox) || (p.vx < 0 && p.x <= p.ox)) p.dead = true; }
    return 'skip'; };

  X.PUPS[35] = { name: 'Ankh of Life', icon: 'heal', col: '#f4c430', desc: 'a golden ankh slowly heals your damage while you fight',
    tick(m, S, f, dt) { if (f.pct > 0) f.pct = Math.max(0, f.pct - 5 * dt); f.pupT = (f.pupT || 0) - dt;
      if (f.pupT <= 0) { f.pupT = 0.25; this.pushPart(S, f.x + R.range(-26, 26), f.y - R.range(10, 70), 1, { col: ['#fff0a0', '#f4c430'], v: 50, life: 0.7, a: -Math.PI / 2, spread: 0.5 }); } },
    aura(g, f, t) { g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, 0, -10, 75, 'rgba(255,210,90,0.3)'); g.restore();
      g.save(); g.translate(0, -112 + Math.sin(t * 3) * 4); g.scale(Math.cos(t * 2), 1); g.strokeStyle = '#a87a10'; g.lineWidth = 7; g.lineCap = 'round';
      const ankh = () => { g.beginPath(); g.ellipse(0, -10, 7, 10, 0, 0, 7); g.moveTo(0, 0); g.lineTo(0, 24); g.moveTo(-12, 4); g.lineTo(12, 4); g.stroke(); };
      ankh(); g.strokeStyle = '#ffd34d'; g.lineWidth = 4; ankh(); g.restore(); } };
})();
