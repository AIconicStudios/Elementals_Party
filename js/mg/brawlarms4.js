'use strict';
// Fourfold Clash, part 4: Cipher (33, secret agent) and Riff (34, punk rocker) — their weapons, specials, signature
// shot art, and power-ups. Built on the same hooks as brawlarms.js / brawlarms2.js / brawlarms3.js.
(function () {
  const X = window.BRAWLX, { lg, sh, flame, zig, glint } = X;
  const OUT = 'rgba(20,14,30,0.85)';
  const P = (S, f, W, cs, o) => { const p = Object.assign({ own: f.i, kind: 'sig', x: f.x + f.face * 40, y: f.y - 44, vx: 0, vy: 0, t: 0, set: new Set(), tick: {}, cs, col: W.c0, col2: W.c1, life: 1 }, o); S.proj.push(p); return p; };
  const H = (dmg, base, grow, ang) => ({ dmg, base, grow, ang });
  const live = (S, f) => S.f.filter(o => o.i !== f.i && o.lives > 0 && o.state !== 'dead');

  // ======================================================================= weapons
  Object.assign(X.ARMS, {
    33: { name: 'Silenced Pistol', art: 'spypistol', cls: 'pistol', gun: true, fire: 'silent', c0: '#3a3e46', c1: '#c8ccd4', spx: 'pen', spname: 'Exploding Pen', uses: 12, mx: 72, my: -6, noFlash: true },
    34: { name: 'Axe-Guitar', art: 'axeguitar', cls: 'axe', c0: '#e8202e', c1: '#1a1a1e', spx: 'pyro', spname: 'Pyro Riff', dmg: 13, base: 330, len: 104 },
  });
  Object.assign(X.ART, {
    spypistol(g, W, t) { // a compact black pistol with a long screw-on silencer and a laser dot
      sh(g, lg(g, 0, 0, 0, 16, ['#4a4e56', '#22252a', '#14161a']), () => { g.moveTo(-4, -2); g.lineTo(7, -2); g.lineTo(4, 16); g.quadraticCurveTo(-2, 18, -8, 15); g.closePath(); });
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 0.8; for (let y = 3; y < 14; y += 3) { g.beginPath(); g.moveTo(-5, y); g.lineTo(4, y); g.stroke(); } // grip texture
      g.strokeStyle = OUT; g.lineWidth = 1.8; g.beginPath(); g.moveTo(7, -1); g.quadraticCurveTo(14, 8, 6, 9); g.stroke(); // trigger guard
      sh(g, lg(g, 0, -12, 0, -1, ['#8a909a', '#4a4e56', '#22252a']), () => MGH.rr(g, -9, -12, 46, 11, 2.5));
      g.fillStyle = 'rgba(0,0,0,0.35)'; for (let x = -6; x < 6; x += 2.5) g.fillRect(x, -11, 1, 9); // slide serrations
      sh(g, lg(g, 0, -11, 0, -2, ['#6a6e76', '#2a2c32', '#121418']), () => MGH.rr(g, 36, -11, 34, 9, 3.5));
      g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 0.8; for (let x = 42; x < 68; x += 4) { g.beginPath(); g.moveTo(x, -10.5); g.lineTo(x, -2.5); g.stroke(); }
      g.fillStyle = '#ff2a3a'; g.beginPath(); g.arc(20, -1, 1.6, 0, 7); g.fill(); // laser sight
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-6, -10.5); g.lineTo(34, -10.5); g.stroke(); glint(g, 66, -9, t); },
    axeguitar(g, W, t) { // a red V-body guitar whose wings end in two steel axe blades; swung by the neck
      sh(g, lg(g, 0, -4, 0, 4, ['#3a2a20', '#1a120c']), () => g.rect(-14, -3.5, 66, 7), 1.4); // ebony neck
      g.fillStyle = '#ffffff'; for (const x of [6, 18, 30, 42]) { g.beginPath(); g.arc(x, 0, 1, 0, 7); g.fill(); } // inlays
      g.strokeStyle = '#c8c8d0'; g.lineWidth = 0.7; for (let x = -4; x < 52; x += 6) { g.beginPath(); g.moveTo(x, -3.5); g.lineTo(x, 3.5); g.stroke(); }
      sh(g, '#16161a', () => { g.moveTo(-12, -5); g.lineTo(-30, -11); g.lineTo(-26, -2); g.lineTo(-32, 6); g.lineTo(-12, 5); g.closePath(); }, 1.2); // spiky headstock
      g.fillStyle = '#c8c8d0'; for (const [x, y] of [[-18, -8], [-24, -9], [-18, 7], [-25, 6]]) { g.beginPath(); g.arc(x, y, 1.4, 0, 7); g.fill(); }
      // the V body
      const body = () => { g.moveTo(48, -7); g.lineTo(104, -40); g.lineTo(112, -30); g.lineTo(76, -2); g.lineTo(76, 2); g.lineTo(112, 30); g.lineTo(104, 40); g.lineTo(48, 7); g.quadraticCurveTo(44, 0, 48, -7); g.closePath(); };
      sh(g, lg(g, 48, -40, 110, 40, ['#ff6a5a', '#e8202e', '#8a0a14']), body);
      g.save(); g.beginPath(); body(); g.clip(); g.fillStyle = '#16161a'; g.beginPath(); g.moveTo(54, -6); g.lineTo(84, -22); g.lineTo(86, -16); g.lineTo(66, 0); g.lineTo(86, 16); g.lineTo(84, 22); g.lineTo(54, 6); g.closePath(); g.fill(); g.restore(); // pickguard
      // steel axe edges on both wing tips
      for (const s of [-1, 1]) sh(g, lg(g, 100, s * 26, 120, s * 48, ['#ffffff', '#c8d0da', '#6a7684']), () => { g.moveTo(100, s * 38); g.quadraticCurveTo(112, s * 50, 124, s * 40); g.quadraticCurveTo(122, s * 28, 112, s * 24); g.closePath(); }, 1.6);
      sh(g, '#d8d8e0', () => MGH.rr(g, 58, -5, 6, 10, 1), 1); sh(g, '#d8d8e0', () => MGH.rr(g, 68, -5, 6, 10, 1), 1);
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.6; for (const y of [-2, 0, 2]) { g.beginPath(); g.moveTo(-12, y); g.lineTo(74, y); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(52, -7); g.lineTo(102, -37); g.stroke(); glint(g, 122, -40, t); },
  });

  // ======================================================================= weapon specials + gun fire
  Object.assign(X.SPECIAL, {
    pen(m, S, f, c, cs, x, y, W, K) { P(S, f, W, cs, { art: 'pen', y: f.y - 60, vx: f.face * (520 + 130 * c), vy: -480, grav: 1500, r: 9, life: 2.6, hit: K.H(3, 180, 3, 50), tickx: 'landBoom', boomH: K.H(12 * cs, 350, 11.5 * cs, 60), spinA: 0 }); Sfx.tone(1200, 0.05, 'square', 0.03); Sfx.tone(1600, 0.05, 'square', 0.03, 0, 0.1); },
    pyro(m, S, f, c, cs, x, y, W, K) { const d = f.face;
      for (let k = 0; k < 3; k++) { const px = f.x + d * (110 + k * 120), gy = this.groundBelow(S, px, f.y - 60); if (gy >= 1300) continue;
        S.areas.push({ own: f.i, kind: 'burst', col: ['#ffe680', '#ff5a1a'], x: px, y: gy - 90, w: 90, h: 190, t: 0, life: 0.3, hit: K.H((6 + k) * cs, 300, (7 + k) * cs, 80), set: new Set(), eff: 'burn' });
        P(S, f, W, cs, { art: 'pyrocol', x: px, y: gy, still: true, harmless: true, r: 10, life: 0.7, delay: k * 0.08 }); }
      S.shake = Math.max(S.shake, 7); Sfx.boom(); Sfx.noise(0.5, 500, 0.1, 'lowpass', 0, 400); },
  });
  Object.assign(X.FIRE, {
    silent(m, S, f, big, K, W) { P(S, f, W, 1, { art: 'spyslug', x: f.x + f.face * 76, y: f.y - 40, vx: f.face * 2100, r: 6, life: 0.5, hit: K.H(4.5, 210, 4.5, 18), stun: 0.12 }); f.recoil = 0.5; Sfx.noise(0.04, 3200, 0.05, 'highpass'); },
  });

  // ======================================================================= shot art (origin = the shot, already translated)
  Object.assign(X.PROJ, {
    spyslug(g, p, t) { const d = Math.sign(p.vx) || 1; g.scale(d, 1);
      const tr = g.createLinearGradient(-60, 0, 0, 0); tr.addColorStop(0, 'rgba(200,210,230,0)'); tr.addColorStop(1, 'rgba(230,236,250,0.7)'); g.fillStyle = tr; g.fillRect(-60, -1.2, 60, 2.4);
      g.fillStyle = '#d8a040'; g.beginPath(); g.moveTo(-6, -2.4); g.lineTo(2, -2.4); g.quadraticCurveTo(7, 0, 2, 2.4); g.lineTo(-6, 2.4); g.closePath(); g.fill(); },
    pen(g, p, t) { g.rotate(p.spinA || 0); // a fountain pen with a gold clip and a blinking red light
      g.fillStyle = '#16161a'; g.strokeStyle = OUT; g.lineWidth = 1.2; g.beginPath(); MGH.rr(g, -14, -3, 22, 6, 3); g.fill(); g.stroke();
      g.fillStyle = '#ffd34d'; g.fillRect(-10, -4.5, 9, 1.6); g.fillRect(-4, -3, 1.6, 6);
      g.fillStyle = '#d8d8e0'; g.beginPath(); g.moveTo(8, -2.5); g.lineTo(15, 0); g.lineTo(8, 2.5); g.closePath(); g.fill();
      if (Math.sin(p.t * 20) > 0) { g.fillStyle = '#ff2a3a'; g.beginPath(); g.arc(-12, 0, 2, 0, 7); g.fill(); MGH.glow(g, -12, 0, 10, 'rgba(255,40,60,0.6)'); } },
    pyrocol(g, p, t) { const k = Math.max(0, p.t - (p.delay || 0)), a = Math.min(1, k * 8) * Math.max(0, 1 - k / (p.life - (p.delay || 0))); if (a <= 0) return;
      g.globalAlpha *= a; const hgt = 200 * Math.min(1, k * 6);
      const cg = g.createLinearGradient(0, 0, 0, -hgt); cg.addColorStop(0, 'rgba(255,240,180,0.95)'); cg.addColorStop(0.3, 'rgba(255,150,40,0.9)'); cg.addColorStop(0.8, 'rgba(230,40,20,0.6)'); cg.addColorStop(1, 'rgba(80,20,20,0)');
      g.fillStyle = cg; g.beginPath(); g.moveTo(-24, 0); g.quadraticCurveTo(-34, -hgt * 0.5, -8 + Math.sin(t * 30) * 6, -hgt); g.quadraticCurveTo(10, -hgt * 0.8, 14 + Math.sin(t * 25) * 5, -hgt * 0.95); g.quadraticCurveTo(34, -hgt * 0.5, 24, 0); g.closePath(); g.fill();
      for (let q = 0; q < 4; q++) flame(g, -16 + q * 11, 0, 50 + (q % 2) * 26, 9, t, q);
      g.fillStyle = '#2a2a30'; g.strokeStyle = OUT; g.lineWidth = 1.5; g.beginPath(); MGH.rr(g, -18, -8, 36, 10, 2); g.fill(); g.stroke(); // the stage pyro launcher
      g.fillStyle = '#ffd34d'; g.fillRect(-14, -5, 6, 3); g.fillRect(8, -5, 6, 3); },
    lensray(g, p, t) { const d = Math.sign(p.vx) || 1; g.scale(d, 1); g.save(); g.globalCompositeOperation = 'lighter';
      const tr = g.createLinearGradient(-150, 0, 0, 0); tr.addColorStop(0, 'rgba(255,200,80,0)'); tr.addColorStop(1, 'rgba(255,230,140,0.85)');
      g.fillStyle = tr; g.beginPath(); g.moveTo(-150, -p.r * 1.5); g.lineTo(0, -p.r * 0.5); g.lineTo(0, p.r * 0.5); g.lineTo(-150, p.r * 1.5); g.closePath(); g.fill();
      MGH.glow(g, 0, 0, p.r * 3, 'rgba(255,200,80,0.6)'); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, p.r * 0.6, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.4; for (let q = 0; q < 4; q++) { const a = t * 9 + q * Math.PI / 2; g.beginPath(); g.moveTo(Math.cos(a) * p.r * 0.8, Math.sin(a) * p.r * 0.8); g.lineTo(Math.cos(a) * p.r * 1.8, Math.sin(a) * p.r * 1.8); g.stroke(); }
      g.restore();
      if (p.t < 0.12) { g.globalAlpha *= 1 - p.t / 0.12; g.strokeStyle = '#3a2a1a'; g.lineWidth = 4; g.fillStyle = 'rgba(200,240,255,0.5)'; const lx = -Math.abs(p.vx) * p.t - 4; // the magnifier it was focused through
        g.beginPath(); g.arc(lx, 0, 16, 0, 7); g.fill(); g.strokeStyle = '#c8a050'; g.stroke(); g.strokeStyle = '#3a2a1a'; g.beginPath(); g.moveTo(lx - 12, 12); g.lineTo(lx - 26, 26); g.stroke(); } },
    amp(g, p, t) { // a little practice amp: black tolex, grille cloth, a red logo and two knobs; pulses when it plays
      if (p.landed && p.pt !== undefined) { const ph = 1 - Math.max(0, p.pt) / 0.45; g.save(); g.globalAlpha *= (1 - ph) * 0.8; g.strokeStyle = '#ff2a3a'; g.lineWidth = 5;
        for (const s of [-1, 1]) { g.beginPath(); g.arc(0, -16, 20 + ph * 110, s > 0 ? -0.7 : Math.PI - 0.7, s > 0 ? 0.7 : Math.PI + 0.7); g.stroke(); } g.restore(); }
      const sq = p.landed ? 1 + Math.max(0, (p.pt || 0) - 0.33) * 1.2 : 1; g.save(); g.scale(1 / sq, sq); g.rotate(p.landed ? 0 : (p.t * 8));
      g.fillStyle = '#16161a'; g.strokeStyle = OUT; g.lineWidth = 2; g.beginPath(); MGH.rr(g, -18, -30, 36, 30, 4); g.fill(); g.stroke();
      g.fillStyle = '#4a3a2a'; g.beginPath(); MGH.rr(g, -14, -22, 28, 18, 2); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.8; for (let x = -12; x < 14; x += 3) { g.beginPath(); g.moveTo(x, -22); g.lineTo(x + 2, -4); g.stroke(); }
      g.fillStyle = '#e8202e'; g.fillRect(-8, -15, 16, 4); g.fillStyle = '#c8c8d0'; for (const x of [-11, -5, 5, 11]) { g.beginPath(); g.arc(x, -26, 1.6, 0, 7); g.fill(); }
      g.restore(); },
  });
  Object.assign(X.TICK, {
    amp(m, S, p, dt) {
      if (!p.landed) { const gy = this.groundBelow(S, p.x, p.y - 20); if (p.vy > 0 && p.y + p.r >= gy) { p.landed = true; p.y = gy; p.vx = 0; p.vy = 0; p.grav = 0; p.harmless = true; p.pt = 0.15; p.pulses = 0; } return; }
      p.vx = 0; p.vy = 0; p.pt -= dt;
      if (p.pt <= 0) { p.pt = 0.45; p.pulses++;
        S.areas.push({ own: p.own, kind: 'burst', col: ['#ff2a3a', '#ffffff'], x: p.x, y: p.y - 40, w: 260, h: 110, t: 0, life: 0.2, hit: H(5 * (p.cs || 1), 300, 6 * (p.cs || 1), 50), set: new Set(), eff: 'stun' });
        this.pushPart(S, p.x, p.y - 30, 8, { col: ['#ff2a3a', '#ffffff', '#16161a'], v: 300, life: 0.35 }); Sfx.tone(82 + p.pulses * 27, 0.22, 'sawtooth', 0.06); S.shake = Math.max(S.shake, 4);
        if (p.pulses >= 3) p.dead = true; }
      return 'skip'; },
  });

  // ======================================================================= power-ups
  Object.assign(X.PUPS, {
    33: { name: 'Cloak & Dagger', icon: 'speed', col: '#9aa0aa', desc: 'turn invisible — your first strike from the shadows hits double', traits: ['speed'],
      grab(m, S, f) { f.cloak = true; this.pushPart(S, f.x, f.y - 40, 18, { col: ['rgba(80,84,96,0.8)', 'rgba(160,166,180,0.7)'], v: 160, life: 0.8, size: 14, kind: 'smoke' }); Sfx.noise(0.4, 600, 0.08, 'lowpass'); },
      alpha: f => f.cloak ? 0.18 : 1,
      mod(a, t, c, role) { if (role === 'deal' && a.cloak) { c.dmg *= 2; c.kb *= 1.3; a.cloak = false; a.uncloak = 0.3; } },
      tick(m, S, f, dt) { if (!f.cloak && f.uncloak > 0) { f.uncloak -= dt; if (f.uncloak <= 0) this.say(S, 'GOTCHA!', f.x, f.y - 130, '#c8ccd4', 22); }
        if (f.cloak && Math.random() < 0.15) this.pushPart(S, f.x + R.range(-24, 24), f.y - R.range(10, 80), 1, { col: ['rgba(120,126,140,0.35)'], v: 20, life: 0.6, size: 10, kind: 'smoke' }); },
      aura(g, f, t) { if (f.cloak) return; g.strokeStyle = 'rgba(200,204,212,0.8)'; g.lineWidth = 2; g.setLineDash([6, 6]); g.lineDashOffset = -t * 30; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.stroke(); g.setLineDash([]); } },
    34: { name: 'Headbanger', icon: 'power', col: '#ff2a4a', desc: 'your hits knock foes 60% farther and you barely budge',
      mod(a, t, c, role) { if (role === 'deal') c.kb *= 1.6; else c.kb *= 0.35; },
      tick(m, S, f, dt) { f.pupT = (f.pupT || 0) - dt; if (f.pupT <= 0) { f.pupT = 0.5; this.pushPart(S, f.x + R.range(-30, 30), f.y - 100, 1, { col: ['#ff2a4a', '#ffffff'], v: 60, life: 0.8, a: -Math.PI / 2, spread: 0.6 }); } },
      aura(g, f, t) { g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, 0, 0, 70, 'rgba(255,40,70,0.3)'); g.restore();
        g.strokeStyle = 'rgba(255,60,80,0.75)'; g.lineWidth = 3; for (let q = 0; q < 3; q++) { const k = (t * 1.5 + q / 3) % 1; g.globalAlpha = 1 - k; g.beginPath(); g.arc(0, -10, 40 + k * 40, -0.6, 0.6); g.stroke(); g.beginPath(); g.arc(0, -10, 40 + k * 40, Math.PI - 0.6, Math.PI + 0.6); g.stroke(); } g.globalAlpha = 1;
        g.fillStyle = '#ffffff'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; for (let q = 0; q < 2; q++) { const k = (t * 0.8 + q * 0.5) % 1; g.globalAlpha = 1 - k; g.fillText(q ? '♫' : '♪', (q ? 30 : -30) + Math.sin(t * 3 + q) * 6, -70 - k * 40); } g.globalAlpha = 1; } },
  });
  // a power-up's alpha may depend on the fighter (Cipher's cloak)
  const alpha0 = X.alpha; X.alpha = function (f) { const U = f && f.buffT > 0 ? f.pup : null; if (U && typeof U.alpha === 'function') return U.alpha(f); return alpha0.call(this, f); };
  const grab0 = X.grab; X.grab = function (m, S, f, K) { f.cloak = false; return grab0.call(this, m, S, f, K); };
})();
