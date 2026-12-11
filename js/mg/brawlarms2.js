'use strict';
// Fourfold Clash, part 2: weapon specials (hold B while armed), gun fire (tap B), and the art of every shot they make.
(function () {
  const X = window.BRAWLX, { ART, flame, zig } = X;
  const P = (S, f, W, cs, o) => { const p = Object.assign({ own: f.i, kind: 'sig', x: f.x + f.face * 40, y: f.y - 44, vx: 0, vy: 0, t: 0, set: new Set(), tick: {}, cs, col: W.c0, col2: W.c1, life: 1 }, o); S.proj.push(p); return p; };
  const AREA = (S, f, o) => { S.areas.push(Object.assign({ own: f.i, kind: 'burst', t: 0, life: 0.25, set: new Set() }, o)); };
  const foes = (S, f) => S.f.filter(o => o.i !== f.i && o.lives > 0 && o.state !== 'dead');
  const gy = (game, S, x, y) => game.groundBelow(S, x, y);

  // ======================================================================= specials: this = the brawl game
  const SPECIAL = {
    boomerang(m, S, f, c, cs, x, y, W, K) { P(S, f, W, cs, { art: 'boomer', W, vx: f.face * (1050 + 150 * c), r: 24, life: 1.7, boom: f.face, pierce: true, every: 0.4, hit: K.H(9 * cs, 300, 9.5 * cs, 42) }); Sfx.whoosh(true); },
    hydrojet(m, S, f, c, cs, x, y, W, K) { const d = f.face, len = 560 + 120 * c;
      this.hitRect(m, S, f.i, { x0: d > 0 ? f.x : f.x - len, x1: d > 0 ? f.x + len : f.x, y0: f.y - 66, y1: f.y - 24 }, K.H(6 * cs, 440, 8 * cs, 18), new Set(), () => d, 1, { proj: true });
      P(S, f, W, cs, { art: 'jet', beam: len, harmless: true, life: 0.4 }); f.vx -= d * 280; f.recoil = 1; Sfx.noise(0.5, 1200, 0.1, 'bandpass', 0, -400); },
    homerun(m, S, f, c, cs, x, y, W, K) { P(S, f, W, cs, { art: 'baseball', vx: f.face * (1350 + 200 * c), vy: -80, grav: 260, r: 13, life: 1.3, hit: K.H(12 * cs, 360, 12 * cs, 35), eff: 'burn', spinA: 0 });
      Sfx.tone(1500, 0.05, 'square', 0.06, -600); Sfx.boom(); this.say(S, 'CRACK!', f.x + f.face * 60, f.y - 90, '#ffd34d', 26); S.shake = Math.max(S.shake, 5); },
    rockline(m, S, f, c, cs, x, y, W, K) { const q = []; for (let k = 0; k < 4 + Math.round(c); k++) q.push({ at: 0.05 + k * 0.08, x: f.x + f.face * (90 + k * 85) });
      P(S, f, W, cs, { art: 'none', harmless: true, life: 1.2, tickx: 'spikes', q, H: K.H(9 * cs, 330, 9 * cs, 80) }); Sfx.thud(); },
    soot(m, S, f, c, cs, x, y, W, K) { P(S, f, W, cs, { art: 'soot', vx: f.face * (380 + 80 * c), r: 34 + 10 * c, drag: 1.8, grow: 28, pierce: true, every: 0.4, life: 2, hit: K.H(2.5 * cs, 150, 2, 50), stun: 0.35, eff: 'stun' }); Sfx.noise(0.5, 400, 0.08, 'lowpass'); },
    brolly(m, S, f, c, cs, x, y, W, K) { f.shield = 1.3 + 0.4 * c; P(S, f, W, cs, { art: 'brolly', harmless: true, life: f.shield, tickx: 'follow' }); if (!f.ground) f.vy = Math.min(f.vy, -260); Sfx.tone(700, 0.12, 'sine', 0.05, 300); },
    pound(m, S, f, c, cs, x, y, W, K) { const g0 = f.ground ? f.y : gy(this, S, f.x, f.y); if (!f.ground) { f.vy = 1900; }
      AREA(S, f, { x: f.x, y: g0 - 40, w: 220, h: 90, life: 0.22, hit: K.H(13 * cs, 360, 12 * cs, 78), col: ['#c8bca8', '#ffcc40'] });
      for (const dd of [-1, 1]) S.areas.push({ own: f.i, kind: 'quake', x: f.x + dd * 60, y: g0 - 22, w: 70, h: 50, vx: dd * 620, t: 0, life: 0.55, hit: K.H(8 * cs, 320, 9 * cs, 78), set: new Set(), groundY: g0 });
      P(S, f, W, cs, { art: 'dustring', harmless: true, x: f.x, y: g0, life: 0.6 }); this.pushPart(S, f.x, g0 - 10, 26, { col: ['#a88a6a', '#7a5a3a', '#c9a36b'], v: 420, life: 0.8, a: -Math.PI / 2, spread: 1.2, grav: 1400, size: 6 }); Sfx.boom(); S.shake = Math.max(S.shake, 13); },
    snip(m, S, f, c, cs, x, y, W, K) { f.barr = 0.7 + 0.2 * c; f.barrT = 0; f.barrCol = [W.c0, W.c1, '#ffffff']; Sfx.tone(2200, 0.03, 'square', 0.04); },
    slapshot(m, S, f, c, cs, x, y, W, K) { const g0 = f.ground ? f.y : gy(this, S, f.x, f.y); P(S, f, W, cs, { art: 'puck', x: f.x + f.face * 50, y: Math.min(g0, f.y + 400) - 8, vx: f.face * (1500 + 200 * c), r: 11, life: 1.5, tickx: 'slide', hit: K.H(10 * cs, 340, 10 * cs, 25) });
      Sfx.tone(260, 0.06, 'square', 0.06); Sfx.noise(0.08, 3000, 0.08, 'highpass'); },
    chord(m, S, f, c, cs, x, y, W, K) { for (let k = 0; k < 3; k++) P(S, f, W, cs, { art: 'ring', vx: f.face * (480 + k * 120), r: 20 + k * 4, grow: 80, pierce: true, every: 99, life: 0.8, hit: K.H(5 * cs, 290, 6 * cs, 40), eff: 'shock' });
      Sfx.tone(110, 0.5, 'sawtooth', 0.06, 0); Sfx.tone(165, 0.5, 'sawtooth', 0.05, 0); Sfx.tone(220, 0.5, 'square', 0.04, 0); S.shake = Math.max(S.shake, 6); },
    crack(m, S, f, c, cs, x, y, W, K) { const d = f.face, len = 440 + 80 * c; let any = false;
      for (const o of foes(S, f)) { const dx = (o.x - f.x) * d; if (dx > 10 && dx < len && Math.abs(o.y - f.y) < 110) { any = true; this.applyHit(m, S, f.i, o.i, K.H(6 * cs, 0, 0, 0), -d, 1, { proj: true }); o.vx = -d * (700 + dx * 0.7); o.vy = -220; o.hitstun = 0.35; } }
      P(S, f, W, cs, { art: 'whipline', beam: len, harmless: true, life: 0.25 }); this.say(S, any ? 'CRACK!' : 'SNAP!', f.x + d * 120, f.y - 110, '#e0c48a', 24); Sfx.noise(0.06, 4000, 0.12, 'highpass'); },
    firewall(m, S, f, c, cs, x, y, W, K) { const fx = f.x + f.face * 140, g0 = gy(this, S, fx, f.y - 10); P(S, f, W, cs, { art: 'firewall', still: true, x: fx, y: Math.min(g0, f.y + 60) - 60, r: 42, pierce: true, every: 0.3, life: 2.2 + 0.6 * c, hit: K.H(3.5 * cs, 260, 3, 78), eff: 'burn' }); Sfx.noise(0.6, 900, 0.1, 'bandpass', 0, 600); },
    lightvolley(m, S, f, c, cs, x, y, W, K) { for (const a of [-0.14, 0, 0.14]) P(S, f, W, cs, { art: 'lbolt', vx: f.face * Math.cos(a) * 1150, vy: Math.sin(a) * 1150, r: 9, life: 1.2, home: true, hit: K.H(6 * cs, 260, 7 * cs, 30) }); Sfx.star(); },
    eclipse(m, S, f, c, cs, x, y, W, K) { f.reap = 0.6 + 0.2 * c; f.reapT = 0; f.reapCol = [W.c0, W.c1]; P(S, f, W, cs, { art: 'vortex', r: 60, pull: true, pierce: true, every: 0.3, life: f.reap, hit: K.H(1.5, 80, 1, 90), tickx: 'center' }); Sfx.whoosh(true); },
    blackhole(m, S, f, c, cs, x, y, W, K) { P(S, f, W, cs, { art: 'gorb', big: true, vx: f.face * 260, r: 34, drag: 1.2, pull: true, pierce: true, every: 0.35, life: 2.2, hit: K.H(2.5 * cs, 90, 1, 90), tickx: 'implode', boomH: K.H(12 * cs, 360, 11 * cs, 70) }); Sfx.tone(80, 0.9, 'sine', 0.07, -40); },
    speaker(m, S, f, c, cs, x, y, W, K) { const sx = f.x + f.face * 70, g0 = gy(this, S, sx, f.y - 10); P(S, f, W, cs, { art: 'speaker', still: true, harmless: true, x: sx, y: Math.min(g0, f.y + 60) - 26, r: 22, life: 2.1, tickx: 'pulses', pulse: 0.2, H: K.H(4.5 * cs, 330, 5 * cs, 35) }); Sfx.thud(); },
    toxgrenade(m, S, f, c, cs, x, y, W, K) { P(S, f, W, cs, { art: 'grenade', tox: true, y: f.y - 60, vx: f.face * (430 + 120 * c), vy: -560, grav: 1500, r: 11, life: 2.6, hit: K.H(4, 200, 4, 50), tickx: 'landTox', spinA: 0 }); Sfx.whoosh(false); },
    magpull(m, S, f, c, cs, x, y, W, K) { const R0 = 520 + 80 * c; let any = 0;
      for (const o of foes(S, f)) { const dx = o.x - f.x, dy = o.y - f.y; if (Math.hypot(dx, dy) < R0) { any++; this.applyHit(m, S, f.i, o.i, K.H(5 * cs, 0, 0, 0), -Math.sign(dx) || 1, 1, { proj: true, strike: 'shock' }); o.vx = -Math.sign(dx) * (600 + Math.abs(dx) * 0.8); o.vy = -200 - Math.max(0, dy) * 0.8; o.hitstun = 0.4; } }
      P(S, f, W, cs, { art: 'magfield', still: true, harmless: true, x: f.x, y: f.y - 44, r: R0, life: 0.5 }); this.say(S, any ? 'ATTRACT!' : 'NOTHING STUCK', f.x, f.y - 120, '#ff6a7a', 22); Sfx.tone(240, 0.3, 'square', 0.05, -120); },
    wisps(m, S, f, c, cs, x, y, W, K) { for (let k = 0; k < 3 + Math.round(c); k++) P(S, f, W, cs, { art: 'wisp', vx: f.face * (380 + k * 60), vy: (k - 1) * 160, r: 12, home: true, life: 2.4, hit: K.H(5 * cs, 230, 6 * cs, 45), ph: k }); Sfx.tone(600, 0.4, 'sine', 0.04, 300); },
    timestop(m, S, f, c, cs, x, y, W, K) { const R0 = 280 + 60 * c; let n = 0;
      for (const o of foes(S, f)) if (Math.hypot(o.x - f.x, o.y - f.y) < R0 && o.inv <= 0) { n++; o.frozen = 1.2 + 0.4 * c; o.hitstun = Math.max(o.hitstun || 0, o.frozen); o.state = 'hit'; o.vx = 0; o.vy = 0; o.mv = null; o.timeT = o.frozen; }
      P(S, f, W, cs, { art: 'clockbubble', still: true, harmless: true, x: f.x, y: f.y - 44, r: R0, life: 0.9 }); this.say(S, n ? 'TIME STOP!' : 'TICK TOCK', f.x, f.y - 130, '#3ad8c8', 28); Sfx.tone(1200, 0.5, 'sine', 0.06, -900); },
    inkblots(m, S, f, c, cs, x, y, W, K) { for (let k = 0; k < 5; k++) P(S, f, W, cs, { art: 'inkdrop', y: f.y - 60, vx: f.face * (220 + k * 110), vy: -620 + k * 50, grav: 1500, r: 9, life: 2.6, hit: K.H(3, 180, 3, 50), tickx: 'landInk' }); Sfx.noise(0.3, 500, 0.07, 'lowpass'); },
    megabubble(m, S, f, c, cs, x, y, W, K) { P(S, f, W, cs, { art: 'bubble', big: true, vx: f.face * 280, vy: -30, r: 40 + 8 * c, drag: 0.6, life: 3, pierce: true, every: 99, hit: K.H(3, 40, 0, 90), stun: 1.6 }); Sfx.tone(500, 0.3, 'sine', 0.06, 400); },
    beam(m, S, f, c, cs, x, y, W, K) { const d = f.face, len = 820 + 140 * c;
      this.hitRect(m, S, f.i, { x0: d > 0 ? f.x : f.x - len, x1: d > 0 ? f.x + len : f.x, y0: f.y - 60, y1: f.y - 26 }, K.H(10 * cs, 330, 10 * cs, 22), new Set(), () => d, 1, { proj: true });
      P(S, f, W, cs, { art: 'beam', beam: len, harmless: true, life: 0.4 }); f.vx -= d * 360; f.recoil = 1; S.shake = Math.max(S.shake, 7); Sfx.tone(2000, 0.4, 'sawtooth', 0.05, -1600); },
    jawbreaker(m, S, f, c, cs, x, y, W, K) { P(S, f, W, cs, { art: 'jaw', vx: f.face * (560 + 120 * c), vy: -300, grav: 1500, r: 18 + 3 * c, bounce: 4, spin: 0, life: 3, hit: K.H(7 * cs, 280, 8 * cs, 45) }); Sfx.tone(800, 0.08, 'triangle', 0.05, 300); },
    flurry(m, S, f, c, cs, x, y, W, K) { f.lunge = 0.3 + 0.08 * c; f.lungeSet = new Set(); f.lungeHit = K.H(10 * cs, 320, 10 * cs, 30); f.lungeCol = [W.c0, '#ffb8c8', '#ffffff']; f.petals = f.lunge; Sfx.whoosh(true); },
    steam(m, S, f, c, cs, x, y, W, K) { AREA(S, f, { x: f.x + f.face * 90, y: f.y - 70, w: 190 + 40 * c, h: 160, life: 0.3, hit: K.H(9 * cs, 340, 9 * cs, 80), col: ['#ffffff', '#c8ccd6'], eff: 'stun' });
      P(S, f, W, cs, { art: 'steamcloud', still: true, harmless: true, x: f.x + f.face * 90, y: f.y - 70, r: 90, life: 0.9 }); Sfx.noise(0.6, 3000, 0.1, 'highpass', 0, -1500); },
    shuriken(m, S, f, c, cs, x, y, W, K) { for (const a of [-0.36, -0.18, 0, 0.18, 0.36]) P(S, f, W, cs, { art: 'shuriken', vx: f.face * Math.cos(a) * (880 + 100 * c), vy: Math.sin(a) * 880, r: 10, life: 0.65, spin: 0, hit: K.H(3.6 * cs, 220, 5 * cs, 35) }); Sfx.tone(1700, 0.05, 'square', 0.03, 400); },
    dashslash(m, S, f, c, cs, x, y, W, K) { f.lunge = 0.22 + 0.06 * c; f.lungeSet = new Set(); f.lungeHit = K.H(12 * cs, 345, 11 * cs, 30); f.lungeCol = [W.c0, W.c1, '#ffffff']; f.inv = Math.max(f.inv, f.lunge); f.neonDash = { x: f.x, t: 0.45 }; Sfx.tone(1800, 0.2, 'sawtooth', 0.04, -1200); },
    swarm(m, S, f, c, cs, x, y, W, K) { for (let k = 0; k < 5 + Math.round(c * 2); k++) P(S, f, W, cs, { art: 'bee', x: f.x + f.face * 30, y: f.y - 50 + R.range(-20, 20), vx: f.face * R.range(300, 520), vy: R.range(-200, 200), r: 8, home: true, life: 2.6, hit: K.H(3 * cs, 170, 3.5 * cs, 45), ph: k }); Sfx.tone(240, 0.5, 'sawtooth', 0.03, 40); },
    bats(m, S, f, c, cs, x, y, W, K) { for (let k = 0; k < 4; k++) P(S, f, W, cs, { art: 'bat', y: f.y - 70 + k * 18, vx: f.face * (560 + k * 70), vy: 0, r: 13, life: 1.2, tickx: 'flap', ph: k, hit: K.H(4 * cs, 220, 5 * cs, 40), eff: 'drain' }); Sfx.tone(1500, 0.06, 'square', 0.03, -400); },
    zeus(m, S, f, c, cs, x, y, W, K) { P(S, f, W, cs, { art: 'jav', vx: f.face * (1150 + 150 * c), vy: -260, grav: 900, r: 12, life: 2, hit: K.H(9 * cs, 300, 9 * cs, 40), tickx: 'landZeus', boomH: K.H(13 * cs, 360, 12 * cs, 82) }); Sfx.whoosh(true); },
    grenade(m, S, f, c, cs, x, y, W, K) { P(S, f, W, cs, { art: 'grenade', y: f.y - 60, vx: f.face * (480 + 120 * c), vy: -520, grav: 1500, r: 10, life: 2.6, hit: K.H(4, 200, 4, 50), tickx: 'landBoom', boomH: K.H(13 * cs, 360, 12 * cs, 60), spinA: 0 }); Sfx.tone(300, 0.05, 'square', 0.04); },
  };

  // ======================================================================= guns: one tap of B
  const FIRE = {
    water(m, S, f, big, K, W) { const d = f.face; for (let k = 0; k < 3; k++) P(S, f, W, 1, { art: 'glob', x: f.x + d * (76 + k * 14), y: f.y - 36, vx: d * (1200 + k * 120), vy: R.range(-30, 30), grav: 600, r: 9, life: 0.6, hit: K.H(2, 250, 3, 22) }); f.recoil = 0.6; Sfx.noise(0.12, 1500, 0.06, 'bandpass'); },
    flame(m, S, f, big, K, W) { const d = f.face; for (let k = 0; k < 5; k++) P(S, f, W, 1, { art: 'flamelet', x: f.x + d * 80, y: f.y - 36, vx: d * R.range(700, 920), vy: R.range(-90, 40), r: 12, grow: 40, drag: 2.5, life: 0.4, pierce: true, every: 0.2, hit: K.H(2.2, 120, 1.5, 30), eff: 'burn' }); Sfx.noise(0.2, 800, 0.08, 'bandpass', 0, 400); },
    lbolt(m, S, f, big, K, W) { P(S, f, W, 1, { art: 'lbolt', x: f.x + f.face * 76, y: f.y - 38, vx: f.face * 1700, r: 8, life: 0.8, hit: K.H(7, 280, 7, 25) }); f.recoil = 1; Sfx.tone(900, 0.06, 'triangle', 0.05, -300); },
    gorb(m, S, f, big, K, W) { P(S, f, W, 1, { art: 'gorb', x: f.x + f.face * 66, y: f.y - 36, vx: f.face * 700, r: 14, pull: true, life: 0.9, hit: K.H(5, 220, 6, 40) }); f.recoil = 1; Sfx.tone(160, 0.2, 'sine', 0.05, 200); },
    dart(m, S, f, big, K, W) { P(S, f, W, 1, { art: 'dart', x: f.x + f.face * 80, y: f.y - 36, vx: f.face * 1900, vy: -20, grav: 200, r: 6, life: 0.7, hit: K.H(3, 150, 3, 20), eff: 'poison' }); Sfx.noise(0.05, 2000, 0.05, 'highpass'); },
    bubble(m, S, f, big, K, W) { P(S, f, W, 1, { art: 'bubble', x: f.x + f.face * 76, y: f.y - 38, vx: f.face * 520, vy: -40, r: 16, drag: 0.9, life: 2.2, hit: K.H(2, 60, 1, 90), stun: 0.9 }); Sfx.tone(900, 0.08, 'sine', 0.04, 300); },
    laserbolt(m, S, f, big, K, W) { P(S, f, W, 1, { art: 'laserbolt', x: f.x + f.face * 80, y: f.y - 36, vx: f.face * 2200, r: 7, life: 0.5, hit: K.H(5, 230, 5, 18) }); f.recoil = 1; f.flash = 0.05; Sfx.tone(1600, 0.07, 'square', 0.04, -1000); },
  };

  // ======================================================================= per-frame behaviour of these shots (this = game)
  const TICK = {
    spikes(m, S, p, dt) { for (const q of p.q) if (!q.done && p.t >= q.at) { q.done = true; const g0 = this.groundBelow(S, q.x, p.y + 60); if (g0 > 2000) continue;
      S.proj.push({ own: p.own, kind: 'sig', art: 'rockspike', still: true, x: q.x, y: g0 - 30, vx: 0, vy: 0, r: 30, t: 0, life: 0.55, set: new Set(), tick: {}, pierce: true, every: 99, hit: p.H, col: p.col, col2: p.col2 });
      this.pushPart(S, q.x, g0 - 4, 8, { col: ['#a88a6a', '#7a5a3a'], v: 260, life: 0.5, a: -Math.PI / 2, spread: 0.8, grav: 1200 }); Sfx.thud(); } },
    follow(m, S, p, dt) { const o = S.f[p.own]; if (!o || o.shield <= 0) { p.dead = true; return; } p.x = o.x + o.face * 26; p.y = o.y - 96; },
    center(m, S, p, dt) { const o = S.f[p.own]; if (!o) return; p.x = o.x; p.y = o.y - 44; },
    slide(m, S, p, dt) { const g0 = this.groundBelow(S, p.x, p.y - 4); if (g0 - p.y > 40) { p.vy += 1800 * dt; } else { p.y = g0 - 8; p.vy = 0; } p.spinA = (p.spinA || 0) + dt * 20;
      if (Math.random() < 0.5) this.pushPart(S, p.x, p.y + 6, 1, { col: ['#e8f8ff', '#ffffff'], v: 80, life: 0.3, a: -Math.PI / 2, spread: 1 }); },
    implode(m, S, p, dt) { if (p.t >= p.life - 0.04 && !p.popped) { p.popped = true; S.areas.push({ own: p.own, kind: 'burst', col: ['#c8a8ff', '#ffffff'], x: p.x, y: p.y, w: 270, h: 230, t: 0, life: 0.3, hit: p.boomH, set: new Set() }); Sfx.boom(); S.shake = Math.max(S.shake, 10); } },
    pulses(m, S, p, dt) { p.pulse -= dt; if (p.pulse <= 0 && p.t < p.life - 0.2) { p.pulse = 0.5; p.pt = p.t; S.areas.push({ own: p.own, kind: 'burst', col: ['#ff6ad8', '#ffffff'], x: p.x, y: p.y - 10, w: 320, h: 150, t: 0, life: 0.18, hit: p.H, set: new Set() }); Sfx.tone(90, 0.15, 'square', 0.06, -30); S.shake = Math.max(S.shake, 3); } },
    landTox(m, S, p, dt) { p.spinA += dt * 10; if (p.vy > 0 && p.y >= this.groundBelow(S, p.x, p.y - 20) - 8) { p.dead = true; const g0 = this.groundBelow(S, p.x, p.y - 20);
      S.proj.push({ own: p.own, kind: 'sig', art: 'toxpool', still: true, x: p.x, y: g0 - 10, vx: 0, vy: 0, r: 62, t: 0, life: 3, set: new Set(), tick: {}, pierce: true, every: 0.5, hit: { dmg: 2, base: 60, grow: 1, ang: 90 }, eff: 'poison', col: '#9aff3a' });
      this.pushPart(S, p.x, g0 - 10, 18, { col: ['#c8ff6a', '#5aaa1a'], v: 260, life: 0.6, a: -Math.PI / 2, spread: 1.4, grav: 900 }); Sfx.noise(0.3, 700, 0.08, 'bandpass'); return 'skip'; } },
    landInk(m, S, p, dt) { if (p.vy > 0 && p.y >= this.groundBelow(S, p.x, p.y - 20) - 6) { p.dead = true; const g0 = this.groundBelow(S, p.x, p.y - 20);
      S.proj.push({ own: p.own, kind: 'sig', art: 'inkpool', still: true, harmless: true, x: p.x, y: g0 - 4, vx: 0, vy: 0, r: 40, t: 0, life: 3.2, set: new Set(), tick: {}, tickx: 'slowpool', col: '#14143a' }); return 'skip'; } },
    slowpool(m, S, p, dt) { for (const o of S.f) if (o.i !== p.own && o.lives > 0 && o.state !== 'dead' && o.ground && Math.abs(o.x - p.x) < p.r && Math.abs(o.y - p.y) < 30) { o.slowT = 0.3; if (Math.random() < 0.1) this.pushPart(S, o.x, o.y - 6, 1, { col: '#14143a', v: 60, life: 0.4, a: -Math.PI / 2, spread: 0.8 }); } },
    landZeus(m, S, p, dt) { if (p.vy > 0 && p.y >= this.groundBelow(S, p.x, p.y - 20) - 6 || p.t >= p.life - 0.03) { p.dead = true; const g0 = Math.min(this.groundBelow(S, p.x, p.y - 20), p.y + 200);
      S.areas.push({ own: p.own, kind: 'burst', col: ['#fff6a0', '#ffffff'], x: p.x, y: g0 - 200, w: 130, h: 420, t: 0, life: 0.25, hit: p.boomH, set: new Set(), eff: 'shock' });
      S.proj.push({ own: p.own, kind: 'sig', art: 'zeusbolt', still: true, harmless: true, x: p.x, y: g0, vx: 0, vy: 0, r: 10, t: 0, life: 0.45, set: new Set(), tick: {} }); S.flash = 0.12; S.shake = Math.max(S.shake, 12); Sfx.thunder ? Sfx.thunder() : Sfx.boom(); return 'skip'; } },
    landBoom(m, S, p, dt) { p.spinA += dt * 12; if (p.vy > 0 && p.y >= this.groundBelow(S, p.x, p.y - 20) - 8 || p.t >= p.life - 0.03) { p.dead = true;
      S.areas.push({ own: p.own, kind: 'burst', col: ['#fff3a0', '#ff7a2a'], x: p.x, y: p.y - 30, w: 200, h: 160, t: 0, life: 0.25, hit: p.boomH, set: new Set() });
      this.pushPart(S, p.x, p.y, 22, { col: ['#fffbe0', '#ffd34d', '#ff8a2a', '#e8321a'], v: 440, life: 0.5, size: 5 }); this.pushPart(S, p.x, p.y, 10, { col: ['rgba(80,70,70,0.75)', 'rgba(130,120,120,0.6)'], v: 150, life: 1.0, size: 16, kind: 'smoke', a: -Math.PI / 2, spread: 2.5 }); Sfx.boom(); S.shake = Math.max(S.shake, 9); return 'skip'; } },
    flap(m, S, p, dt) { p.vy = Math.sin(p.t * 14 + p.ph) * 160; },
  };

  // ======================================================================= shot art (drawn at the shot's position)
  const PROJ = {
    none() {},
    boomer(g, p, t) { g.rotate(p.t * 22 * (Math.sign(p.vx) || 1)); g.translate(-26, 12); ART.boomerang(g, p.W, t); },
    jet(g, p, t) { const L = p.beam || 500, d = p.dir || 1, k = 1 - p.t / p.life; g.scale(d, 1); g.globalAlpha *= Math.min(1, k * 1.6);
      const jg = g.createLinearGradient(0, -18, 0, 18); jg.addColorStop(0, 'rgba(160,220,255,0.2)'); jg.addColorStop(0.5, 'rgba(230,248,255,0.95)'); jg.addColorStop(1, 'rgba(90,170,255,0.3)'); g.fillStyle = jg;
      g.beginPath(); g.moveTo(0, -8); for (let x = 0; x <= L; x += 20) g.lineTo(x, -8 - x / L * 10 + Math.sin(x * 0.08 + t * 30) * 3); for (let x = L; x >= 0; x -= 20) g.lineTo(x, 8 + x / L * 10 + Math.sin(x * 0.07 - t * 30) * 3); g.closePath(); g.fill();
      for (let k2 = 0; k2 < 8; k2++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(L - Math.random() * 60, R.range(-18, 18), R.range(2, 5), 0, 7); g.fill(); } },
    baseball(g, p, t) { const d = Math.sign(p.vx) || 1; for (let k = 0; k < 4; k++) flame(g, -d * (10 + k * 12), 6, 20 - k * 3, 9 - k, t, k); g.save(); g.rotate(-d * Math.PI / 2); for (let k = 0; k < 4; k++) flame(g, 0, 0, 0, 0, t, k); g.restore();
      MGH.glow(g, 0, 0, 30, 'rgba(255,150,40,0.6)'); g.rotate(p.t * 20); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.strokeStyle = '#d8362a'; g.lineWidth = 1.6; g.beginPath(); g.arc(-p.r * 1.4, 0, p.r, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(p.r * 1.4, 0, p.r, Math.PI - 0.8, Math.PI + 0.8); g.stroke(); },
    rockspike(g, p, t) { const k = Math.min(1, p.t * 8), fade = Math.min(1, (p.life - p.t) * 4); g.globalAlpha *= fade; g.translate(0, 30);
      for (const [dx, h, w] of [[-14, 46, 12], [0, 70, 16], [14, 40, 11]]) { const gr = g.createLinearGradient(0, 0, 0, -h); gr.addColorStop(0, '#5a4a3a'); gr.addColorStop(0.6, '#a88a6a'); gr.addColorStop(1, '#e8d8c0'); g.fillStyle = gr; g.strokeStyle = 'rgba(30,20,10,0.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(dx - w, 0); g.lineTo(dx + R.range(-1, 1), -h * k); g.lineTo(dx + w, 0); g.closePath(); g.fill(); g.stroke(); } },
    soot(g, p, t) { const fade = Math.min(1, p.t * 4, (p.life - p.t) * 2); for (let k = 0; k < 8; k++) { const a = k * 0.8 + p.t * 1.5, rr = p.r * (0.4 + (k % 3) * 0.12); g.fillStyle = `rgba(${40 + k * 6},${40 + k * 6},${46 + k * 6},${0.6 * fade})`; g.beginPath(); g.arc(Math.cos(a) * p.r * 0.5, Math.sin(a * 1.2) * p.r * 0.3, rr, 0, 7); g.fill(); }
      g.fillStyle = `rgba(255,200,80,${0.5 * fade})`; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(Math.cos(t * 3 + k * 2) * p.r * 0.4, Math.sin(t * 4 + k) * p.r * 0.3, 2, 0, 7); g.fill(); } },
    brolly(g, p, t) { const o = Math.min(1, p.t * 6); g.scale(1, o); const cols = ['#ff6a8a', '#ffd34d', '#6ad86a', '#5ab8ff', '#a87aff', '#ff9a3a']; for (let k = 0; k < 6; k++) { const a0 = Math.PI + k * Math.PI / 6, a1 = a0 + Math.PI / 6; g.fillStyle = cols[k]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 58, a0, a1); g.closePath(); g.fill(); g.strokeStyle = 'rgba(20,10,30,0.6)'; g.lineWidth = 1.4; g.stroke(); }
      for (let k = 0; k <= 6; k++) { const a = Math.PI + k * Math.PI / 6; g.fillStyle = '#fff'; g.beginPath(); g.arc(Math.cos(a) * 58, Math.sin(a) * 58, 2, 0, 7); g.fill(); }
      g.strokeStyle = '#d8d8e0'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -60); g.lineTo(0, 46); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(0, 0, 58, Math.PI * 1.1, Math.PI * 1.35); g.arc(0, 0, 40, Math.PI * 1.35, Math.PI * 1.1, true); g.fill(); },
    dustring(g, p, t) { const k = p.t / p.life; g.globalAlpha *= 1 - k; g.strokeStyle = '#c8bca8'; g.lineWidth = 10 * (1 - k) + 2; g.beginPath(); g.ellipse(0, 0, 40 + k * 240, 10 + k * 24, 0, 0, 7); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 30 + k * 200, 8 + k * 18, 0, 0, 7); g.stroke(); },
    puck(g, p, t) { const d = Math.sign(p.vx) || 1; g.strokeStyle = 'rgba(220,240,255,0.6)'; g.lineWidth = 3; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(-d * (12 + k * 14), -4 + k * 2); g.lineTo(-d * (26 + k * 14), -4 + k * 2); g.stroke(); }
      g.fillStyle = '#16161c'; g.beginPath(); g.ellipse(0, 3, 12, 5, 0, 0, Math.PI); g.lineTo(-12, -2); g.ellipse(0, -2, 12, 5, 0, Math.PI, 0, true); g.closePath(); g.fill(); g.fillStyle = '#3a3a44'; g.beginPath(); g.ellipse(0, -2, 12, 5, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(-3, -3, 6, 2, 0, 0, 7); g.fill(); },
    ring(g, p, t) { const d = Math.sign(p.vx) || 1, k = 1 - p.t / p.life; g.scale(d, 1); g.globalAlpha *= k; g.shadowColor = '#ffe03a'; g.shadowBlur = 12;
      for (let q = 0; q < 2; q++) { g.strokeStyle = q ? '#b07aff' : '#fff6a0'; g.lineWidth = 6 - q * 3; g.beginPath(); g.arc(-p.r * 0.3, 0, p.r - q * 6, -1.1, 1.1); g.stroke(); }
      g.fillStyle = '#fff6a0'; g.font = 'bold 18px sans-serif'; g.fillText('♪', -p.r * 0.5, -p.r * 0.6 + Math.sin(t * 10) * 4); g.shadowBlur = 0; },
    whipline(g, p, t) { const L = p.beam || 400, d = p.dir || 1, k = 1 - p.t / p.life; g.scale(d, 1); g.globalAlpha *= k; g.strokeStyle = '#6a4020'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= L; x += 10) g.lineTo(x, Math.sin(x * 0.03 + p.t * 40) * 10 * (x / L)); g.stroke();
      g.fillStyle = '#fff6c0'; g.beginPath(); for (let q = 0; q < 10; q++) { const a = q * Math.PI / 5, r = q % 2 ? 6 : 18; g.lineTo(L + Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); },
    firewall(g, p, t) { const fade = Math.min(1, p.t * 5, (p.life - p.t) * 2); g.globalAlpha *= fade; MGH.glow(g, 0, 20, 90, 'rgba(255,120,30,0.5)'); g.translate(0, 60);
      for (let k = -4; k <= 4; k++) flame(g, k * 11, 0, 90 + Math.sin(t * 7 + k) * 20 - Math.abs(k) * 8, 12, t, k);
      g.fillStyle = 'rgba(40,20,10,0.5)'; g.beginPath(); g.ellipse(0, 2, 56, 6, 0, 0, 7); g.fill(); },
    lbolt(g, p, t) { g.rotate(Math.atan2(p.vy, p.vx)); MGH.glow(g, 0, 0, 22, 'rgba(255,240,170,0.7)'); g.strokeStyle = 'rgba(255,240,180,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-40, 0); g.lineTo(0, 0); g.stroke();
      g.fillStyle = '#c8904a'; g.fillRect(-22, -1.5, 22, 3); g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(-22, 0); g.lineTo(-28, -5); g.lineTo(-18, 0); g.lineTo(-28, 5); g.closePath(); g.fill(); MGH.star(g, 4, 0, 7, '#fff6c8', t * 8, false); },
    vortex(g, p, t) { const k = Math.min(1, p.t * 5, (p.life - p.t) * 4); g.globalAlpha *= k; g.rotate(-t * 8); for (let q = 0; q < 4; q++) { g.strokeStyle = q % 2 ? 'rgba(200,184,255,0.7)' : 'rgba(40,40,110,0.7)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, p.r * (0.4 + q * 0.18), q, q + 3.4); g.stroke(); }
      g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); g.fillStyle = '#2a2f6a'; g.beginPath(); g.arc(3, -2, 7, 0, 7); g.fill(); },
    gorb(g, p, t) { const R0 = p.r; MGH.glow(g, 0, 0, R0 * 3, 'rgba(150,100,255,0.45)'); const gr = g.createRadialGradient(0, 0, 2, 0, 0, R0); gr.addColorStop(0, '#000000'); gr.addColorStop(0.7, '#1a0a3a'); gr.addColorStop(1, 'rgba(160,110,255,0.9)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R0, 0, 7); g.fill();
      g.rotate(t * 7); for (let q = 0; q < 3; q++) { g.strokeStyle = `rgba(220,200,255,${0.8 - q * 0.2})`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 0, R0 * (1.3 + q * 0.3), R0 * (0.45 + q * 0.1), q * 1.1, 0, 4.5); g.stroke(); }
      if (p.big) for (let q = 0; q < 6; q++) { const a = t * 3 + q, rr = R0 * 2.4 * (1 - ((t * 0.8 + q / 6) % 1)); g.fillStyle = '#c8a8ff'; g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr, 2, 0, 7); g.fill(); } },
    speaker(g, p, t) { const s = 1 + (p.pt !== undefined && p.t - p.pt < 0.15 ? (0.15 - (p.t - p.pt)) * 1.2 : 0); g.scale(s, s);
      X.sh(g, X.lg(g, -22, -26, 22, 26, ['#4a4a54', '#2a2a30', '#141418']), () => MGH.rr(g, -22, -26, 44, 52, 6), 2);
      for (const [y, r] of [[-12, 9], [12, 13]]) { const cg = g.createRadialGradient(0, y, 1, 0, y, r); cg.addColorStop(0, '#8a8a96'); cg.addColorStop(0.5, '#2a2a30'); cg.addColorStop(1, '#5a5a64'); g.fillStyle = cg; g.beginPath(); g.arc(0, y, r, 0, 7); g.fill(); g.fillStyle = '#ff6ad8'; g.beginPath(); g.arc(0, y, 2.5, 0, 7); g.fill(); }
      if (p.pt !== undefined) { const q = (p.t - p.pt) / 0.5; if (q < 1) { g.strokeStyle = `rgba(255,106,216,${1 - q})`; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 30 + q * 140, 0, 7); g.stroke(); } } },
    grenade(g, p, t) { g.rotate(p.spinA || 0); g.fillStyle = p.tox ? '#5aaa1a' : '#4a5626'; g.strokeStyle = 'rgba(14,10,22,0.9)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 0, p.r, p.r * 1.2, 0, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; for (const y of [-4, 0, 4]) { g.beginPath(); g.moveTo(-p.r, y); g.lineTo(p.r, y); g.stroke(); } g.fillStyle = '#8a8a96'; g.fillRect(-3, -p.r * 1.2 - 5, 6, 6); g.strokeStyle = '#c8c8d0'; g.beginPath(); g.arc(5, -p.r * 1.2 - 2, 4, 0, 7); g.stroke();
      if (p.tox) { g.fillStyle = '#e8ff8a'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('☣', 0, 3); } },
    toxpool(g, p, t) { const k = Math.min(1, p.t * 4, (p.life - p.t) * 2); g.globalAlpha *= k; g.fillStyle = 'rgba(120,220,40,0.55)'; g.beginPath(); g.ellipse(0, 6, p.r, 11, 0, 0, 7); g.fill();
      for (let q = 0; q < 5; q++) { const ph = (t * 0.8 + q / 5) % 1; g.fillStyle = `rgba(170,255,90,${0.6 * (1 - ph)})`; g.beginPath(); g.arc(-p.r * 0.7 + q * p.r * 0.35, 4 - ph * 70, 6 + ph * 14, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(200,255,120,0.8)'; g.lineWidth = 2; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(-p.r * 0.4 + q * p.r * 0.4, 5, 4 + Math.sin(t * 6 + q) * 2, Math.PI, 0); g.stroke(); } },
    magfield(g, p, t) { const k = p.t / p.life; g.globalAlpha *= 1 - k; for (let q = 0; q < 3; q++) { g.strokeStyle = q % 2 ? '#3a6aff' : '#ff4a5a'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, p.r * (1 - k) * (0.5 + q * 0.25), 0, 7); g.stroke(); } },
    wisp(g, p, t) { const d = Math.sign(p.vx) || 1; MGH.glow(g, 0, 0, 30, 'rgba(160,230,255,0.6)'); g.scale(d, 1);
      g.fillStyle = 'rgba(230,250,255,0.9)'; g.beginPath(); g.moveTo(12, 0); g.quadraticCurveTo(10, -12, 0, -12); g.quadraticCurveTo(-14, -10, -26, -4 + Math.sin(t * 16 + p.ph) * 4); g.quadraticCurveTo(-14, 2, -22, 8 + Math.sin(t * 14) * 3); g.quadraticCurveTo(-4, 14, 12, 0); g.fill();
      g.fillStyle = '#2a3a5a'; g.beginPath(); g.ellipse(4, -3, 1.8, 2.8, 0, 0, 7); g.ellipse(-2, -3, 1.8, 2.8, 0, 0, 7); g.fill(); },
    clockbubble(g, p, t) { const k = p.t / p.life, rr = p.r * Math.min(1, p.t * 6); g.globalAlpha *= 1 - k * 0.8; g.fillStyle = 'rgba(58,216,200,0.15)'; g.beginPath(); g.arc(0, 0, rr, 0, 7); g.fill(); g.strokeStyle = '#3ad8c8'; g.lineWidth = 4; g.stroke();
      g.strokeStyle = '#ffd34d'; g.lineWidth = 3; for (let q = 0; q < 12; q++) { const a = q * Math.PI / 6; g.beginPath(); g.moveTo(Math.cos(a) * rr * 0.86, Math.sin(a) * rr * 0.86); g.lineTo(Math.cos(a) * rr * 0.95, Math.sin(a) * rr * 0.95); g.stroke(); }
      g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(-Math.PI / 2 - k * 6) * rr * 0.6, Math.sin(-Math.PI / 2 - k * 6) * rr * 0.6); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(rr * 0.4, 0); g.stroke(); },
    inkdrop(g, p, t) { g.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 2); g.fillStyle = '#14143a'; g.beginPath(); g.moveTo(0, 12); g.quadraticCurveTo(9, 0, 0, -8); g.quadraticCurveTo(-9, 0, 0, 12); g.fill(); g.fillStyle = 'rgba(120,140,255,0.6)'; g.beginPath(); g.arc(-2, -1, 2, 0, 7); g.fill(); },
    inkpool(g, p, t) { const k = Math.min(1, p.t * 4, (p.life - p.t) * 2); g.globalAlpha *= k; g.fillStyle = '#14143a'; g.beginPath(); for (let q = 0; q < 14; q++) { const a = q / 14 * Math.PI * 2, rr = (q % 2 ? 0.8 : 1) * p.r; g.lineTo(Math.cos(a) * rr, 4 + Math.sin(a) * rr * 0.22); } g.closePath(); g.fill();
      g.fillStyle = 'rgba(90,106,255,0.5)'; g.beginPath(); g.ellipse(-p.r * 0.3, 2, p.r * 0.3, 2.5, 0, 0, 7); g.fill(); },
    bubble(g, p, t) { const R0 = p.r * (1 + Math.sin(t * 6) * 0.04); const gr = g.createRadialGradient(-R0 * 0.3, -R0 * 0.3, 2, 0, 0, R0); gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.6, 'rgba(255,200,240,0.18)'); gr.addColorStop(1, 'rgba(140,220,255,0.7)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R0, 0, 7); g.fill();
      g.strokeStyle = `hsla(${(t * 120) % 360},90%,75%,0.8)`; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(-R0 * 0.4, -R0 * 0.45, R0 * 0.22, R0 * 0.12, -0.6, 0, 7); g.fill(); },
    beam(g, p, t) { const L = p.beam || 800, d = p.dir || 1, k = 1 - p.t / p.life; g.scale(d, 1); g.globalAlpha *= k; g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(90,220,255,0.55)'; g.fillRect(0, -20 * k, L, 40 * k); g.fillStyle = '#e8fcff'; g.fillRect(0, -7 * k, L, 14 * k); MGH.glow(g, 0, 0, 50, 'rgba(90,220,255,0.9)');
      for (let q = 0; q < 6; q++) { const x = Math.random() * L; g.fillStyle = '#ffffff'; g.fillRect(x, -24 * k + Math.random() * 48 * k, 14, 2); } },
    jaw(g, p, t) { g.rotate(p.spin || 0); const gr = g.createRadialGradient(-p.r * 0.3, -p.r * 0.3, 2, 0, 0, p.r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#ff7aa8'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.strokeStyle = 'rgba(14,10,22,0.8)'; g.lineWidth = 1.6; g.stroke();
      const cs = ['#ffd34d', '#5ad8c8', '#a87aff']; for (let q = 0; q < 3; q++) { g.strokeStyle = cs[q]; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, p.r * (0.35 + q * 0.2), q, q + 2.4); g.stroke(); } },
    steamcloud(g, p, t) { const k = p.t / p.life; g.globalAlpha *= (1 - k) * 0.9; for (let q = 0; q < 8; q++) { const a = q * 0.8, rr = p.r * (0.3 + k * 0.5); g.fillStyle = q % 2 ? 'rgba(255,255,255,0.8)' : 'rgba(210,214,224,0.8)'; g.beginPath(); g.arc(Math.cos(a) * rr * 0.8, Math.sin(a) * rr * 0.6 - k * 30, rr * 0.55, 0, 7); g.fill(); } },
    shuriken(g, p, t) { g.rotate(p.spin || 0); for (let q = 0; q < 4; q++) { g.rotate(Math.PI / 2); g.fillStyle = q % 2 ? '#ffffff' : '#f4ecd8'; g.strokeStyle = '#c8302a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(p.r * 1.5, -p.r * 0.4); g.lineTo(p.r * 0.5, p.r * 0.25); g.closePath(); g.fill(); g.stroke(); } g.fillStyle = '#c8302a'; g.beginPath(); g.arc(0, 0, 2.4, 0, 7); g.fill(); },
    bee(g, p, t) { const d = Math.sign(p.vx) || 1; g.scale(d, 1); g.fillStyle = '#ffd02a'; g.beginPath(); g.ellipse(0, 0, 9, 6.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(14,10,22,0.8)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#2a2a1a'; g.fillRect(-3, -6, 2.6, 12); g.fillRect(2, -6, 2.6, 12);
      g.beginPath(); g.moveTo(-9, 0); g.lineTo(-14, 0); g.lineTo(-9, 2); g.fill(); const w = Math.sin(t * 60 + p.ph) * 0.5; g.fillStyle = 'rgba(220,240,255,0.75)'; g.beginPath(); g.ellipse(-1, -7, 6, 3, -0.5 + w, 0, 7); g.ellipse(3, -7, 5, 2.6, 0.4 - w, 0, 7); g.fill(); g.fillStyle = '#14141a'; g.beginPath(); g.arc(7, -1.5, 1.4, 0, 7); g.fill(); },
    bat(g, p, t) { const d = Math.sign(p.vx) || 1, fl = Math.sin(t * 30 + p.ph * 2); g.scale(d, 1); g.fillStyle = '#1a1020'; g.strokeStyle = '#d0243e'; g.lineWidth = 1.2;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-6, s * (6 + fl * 6) - 8 * fl, -18, s * (10 + fl * 8) - 4); g.lineTo(-12, s * 4); g.lineTo(-16, s * 2); g.closePath(); g.fill(); g.stroke(); }
      g.beginPath(); g.ellipse(2, 0, 7, 5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(6, -4); g.lineTo(8, -9); g.lineTo(9, -3); g.fill(); g.fillStyle = '#ff3a4a'; g.beginPath(); g.arc(6, -1, 1.3, 0, 7); g.fill(); },
    jav(g, p, t) { g.rotate(Math.atan2(p.vy, p.vx)); g.translate(-60, 0); ART.javelin(g, { c0: '#ffd34d', c1: '#fff6c8' }, t); },
    zeusbolt(g, p, t) { const k = 1 - p.t / p.life; g.globalAlpha *= k; g.shadowColor = '#fff3a0'; g.shadowBlur = 24; zig(g, 0, -700, 0, 0, 12, 26, '#fffbe0', 9 * k + 2); zig(g, 0, -700, 0, 0, 12, 20, '#ffd34d', 3);
      g.shadowBlur = 0; MGH.glow(g, 0, -10, 120, 'rgba(255,240,160,0.7)'); g.strokeStyle = '#fff6a0'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 60 + (1 - k) * 120, 12, 0, 0, 7); g.stroke(); },
    glob(g, p, t) { g.rotate(Math.atan2(p.vy, p.vx)); g.fillStyle = 'rgba(120,200,255,0.85)'; g.beginPath(); g.ellipse(0, 0, p.r * 1.6, p.r * 0.8, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(2, -2, p.r * 0.6, p.r * 0.25, 0, 0, 7); g.fill(); },
    flamelet(g, p, t) { const k = p.t / p.life; g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(0, 0, 1, 0, 0, p.r); gr.addColorStop(0, `rgba(255,250,200,${1 - k})`); gr.addColorStop(0.4, `rgba(255,170,40,${0.9 - k * 0.6})`); gr.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); },
    dart(g, p, t) { g.rotate(Math.atan2(p.vy, p.vx)); g.fillStyle = '#5a3a1a'; g.fillRect(-14, -1, 16, 2); g.fillStyle = '#9aff3a'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-20, -4); g.lineTo(-18, 0); g.lineTo(-20, 4); g.closePath(); g.fill(); g.fillStyle = '#d8d8e0'; g.beginPath(); g.moveTo(2, -1.5); g.lineTo(8, 0); g.lineTo(2, 1.5); g.fill(); g.fillStyle = 'rgba(154,255,58,0.8)'; g.beginPath(); g.arc(6, 0, 1.6, 0, 7); g.fill(); },
    laserbolt(g, p, t) { g.globalCompositeOperation = 'lighter'; const d = Math.sign(p.vx) || 1; g.scale(d, 1); MGH.glow(g, 0, 0, 18, 'rgba(90,220,255,0.8)'); g.fillStyle = 'rgba(90,220,255,0.8)'; g.fillRect(-46, -3.5, 50, 7); g.fillStyle = '#ffffff'; g.fillRect(-40, -1.5, 44, 3); },
  };

  Object.assign(X, { SPECIAL, FIRE, TICK, PROJ });
})();
