'use strict';
// Fourfold Clash, part 3: one power-up per hero, each with its own effect, plus the hooks games7.js calls.
(function () {
  const X = window.BRAWLX, { flame, zig } = X;
  const live = (S, f) => S.f.filter(o => o.i !== f.i && o.lives > 0 && o.state !== 'dead');
  const near = (S, f, r) => live(S, f).filter(o => Math.hypot(o.x - f.x, o.y - f.y) < r);
  const H = (dmg, base, grow, ang) => ({ dmg, base, grow, ang });
  const chip = (game, m, S, f, o, dmg, base, ang, eff) => game.applyHit(m, S, f.i, o.i, H(dmg, base, base ? 3 : 0, ang), Math.sign(o.x - f.x) || 1, 1, { proj: true, strike: eff, pup: true });

  // icon: an existing orb icon to show on the pick-up and above the head
  // traits: effects games7.js already understands (speed, feather, giant, ghost)
  const PUPS = {
    0: { name: 'Tailwind', icon: 'speed', col: '#9fe8ff', desc: 'run fast — gusts blast foes away', traits: ['speed'],
      tick(m, S, f, dt) { f.pupT = (f.pupT || 0) - dt; if (f.pupT <= 0 && near(S, f, 180).length) { f.pupT = 1.0; for (const o of near(S, f, 180)) chip(this, m, S, f, o, 2, 400, 30); this.pushPart(S, f.x, f.y - 40, 16, { col: ['#ffffff', '#9fe8ff'], v: 420, life: 0.35 }); Sfx.whoosh(true); } },
      aura(g, f, t) { g.save(); g.strokeStyle = 'rgba(220,248,255,0.8)'; g.lineCap = 'round'; for (let q = 0; q < 3; q++) { const a = t * 6 + q * 2.1; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 44 + q * 6, a, a + 1.4); g.stroke(); } g.restore(); } },
    1: { name: 'Tsunami', icon: 'shield', col: '#5fb8ff', desc: 'two great waves roll out', dur: 1.2,
      grab(m, S, f) { for (const d of [-1, 1]) S.proj.push({ own: f.i, kind: 'sig', art: 'tsunami', x: f.x + d * 30, y: f.y - 40, vx: d * 720, vy: 0, r: 46, t: 0, life: 1.3, set: new Set(), tick: {}, tickx: 'tsunami', pierce: true, every: 99, hit: H(9, 380, 9, 35) }); Sfx.noise(0.8, 700, 0.12, 'lowpass', 0, 500); S.shake = Math.max(S.shake, 8); } },
    2: { name: 'Inferno', icon: 'power', col: '#ff6a3d', desc: 'every hit sets foes ablaze',
      post(m, S, a, t) { t.dot = { t: 2.2, r: 3, col: ['#ffe680', '#ff8a3d', '#ff3d1f'] }; },
      tick(m, S, f, dt) { if (f.ground && Math.abs(f.vx) > 200) { f.pupT = (f.pupT || 0) - dt; if (f.pupT <= 0) { f.pupT = 0.18; S.proj.push({ own: f.i, kind: 'sig', art: 'emberpatch', still: true, x: f.x - f.face * 20, y: f.y - 14, vx: 0, vy: 0, r: 18, t: 0, life: 1.2, set: new Set(), tick: {}, pierce: true, every: 0.6, hit: H(2, 120, 1, 70), eff: 'burn' }); } } },
      aura(g, f, t) { for (let q = 0; q < 7; q++) { const a = q / 7 * Math.PI * 2 + t * 1.5; flame(g, Math.cos(a) * 36, Math.sin(a) * 40 + 10, 22, 7, t, q); } } },
    3: { name: 'Stone Giant', icon: 'giant', col: '#c8a06a', desc: 'grow huge — hit harder, fly less', traits: ['giant'],
      mod(a, t, c, role) { if (role === 'deal') { c.dmg *= 1.3; c.kb *= 1.1; } else c.kb *= 0.65; },
      aura(g, f, t) { g.fillStyle = 'rgba(120,90,60,0.5)'; for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(-30 + q * 15, 50 + Math.sin(t * 8 + q) * 2, 4, 0, 7); g.fill(); } } },
    4: { name: 'Smoke Veil', icon: 'ghost', col: '#c8ccd6', desc: 'vanish — strikes from the smoke hit 30% harder',
      mod(a, t, c, role) { if (role === 'deal') c.dmg *= 1.3; },
      pre(m, S, a, t) { if (Math.random() < 0.35) { this.say(S, 'MISSED!', t.x, t.y - 110, '#c8ccd6', 20); return false; } },
      alpha: 0.16, aura(g, f, t) { for (let q = 0; q < 5; q++) { const a = t * 1.2 + q * 1.3; g.fillStyle = 'rgba(160,165,175,0.25)'; g.beginPath(); g.arc(Math.cos(a) * 26, 20 + Math.sin(a * 1.4) * 20, 16, 0, 7); g.fill(); } } },
    5: { name: 'Rainbow Shower', icon: 'heal', col: '#ffd23a', desc: 'a rain cloud heals you as you fight',
      tick(m, S, f, dt) { f.pct = Math.max(0, f.pct - 3.2 * dt); },
      aura(g, f, t) { g.save(); g.translate(0, -112); for (let q = 0; q < 4; q++) { g.fillStyle = q % 2 ? '#c8d4e4' : '#e8eef8'; g.beginPath(); g.arc(-24 + q * 16, Math.sin(q * 2) * 4, 14, 0, 7); g.fill(); }
        const cs = ['#ff6a8a', '#ffd34d', '#6ad86a', '#5ab8ff']; for (let q = 0; q < 4; q++) { g.strokeStyle = cs[q]; g.globalAlpha = 0.55; g.lineWidth = 3; g.beginPath(); g.arc(0, 30, 44 - q * 4, Math.PI, 0); g.stroke(); } g.globalAlpha = 1;
        g.fillStyle = '#7ac0ff'; for (let q = 0; q < 6; q++) { const y = ((t * 220 + q * 37) % 70) + 12; g.beginPath(); g.ellipse(-22 + q * 9, y, 1.6, 4, 0, 0, 7); g.fill(); } g.restore(); } },
    6: { name: 'Crystal Armor', icon: 'shield', col: '#ffcc40', desc: '3 crystal plates block 3 hits',
      grab(m, S, f) { f.plates = 3; },
      pre(m, S, a, t) { if (t.plates > 0) { t.plates--; this.say(S, t.plates ? 'CRACK!' : 'SHATTERED!', t.x, t.y - 110, '#ffcc40', 22); this.pushPart(S, t.x, t.y - 44, 14, { col: ['#fff6c0', '#ffcc40', '#c8bca4'], v: 300, life: 0.5, grav: 900 }); Sfx.tone(1800, 0.08, 'square', 0.05, -900); if (!t.plates) t.buffT = 0; return false; } },
      aura(g, f, t) { for (let q = 0; q < (f.plates || 0); q++) { const a = t * 1.6 + q * Math.PI * 2 / 3; g.save(); g.translate(Math.cos(a) * 44, Math.sin(a) * 36); g.rotate(a); X.sh(g, X.lg(g, -8, -12, 8, 12, ['#ffffff', '#ffe680', '#c8902a']), () => { g.moveTo(0, -14); g.lineTo(8, -2); g.lineTo(4, 12); g.lineTo(-4, 12); g.lineTo(-8, -2); g.closePath(); }, 1.2); g.restore(); } } },
    7: { name: 'Petal Storm', icon: 'thorns', col: '#ff9ac8', desc: 'a ring of petals cuts anyone close',
      tick(m, S, f, dt) { f.pupT = (f.pupT || 0) - dt; if (f.pupT <= 0) { f.pupT = 0.45; for (const o of near(S, f, 100)) chip(this, m, S, f, o, 3, 260, 50); } },
      aura(g, f, t) { for (let q = 0; q < 10; q++) { const a = t * 3 + q * Math.PI / 5, rr = 52 + Math.sin(t * 4 + q) * 6; g.save(); g.translate(Math.cos(a) * rr, Math.sin(a) * rr * 0.8 + 4); g.rotate(a * 2); g.fillStyle = q % 2 ? '#ff9ac8' : '#ffffff'; g.beginPath(); g.ellipse(0, 0, 6, 3.4, 0, 0, 7); g.fill(); g.restore(); } } },
    8: { name: 'Deep Freeze', icon: 'frost', col: '#bfeaff', desc: 'your hits freeze foes solid',
      post(m, S, a, t) { t.frozen = 0.6; t.hitstun += 0.28; },
      aura(g, f, t) { for (let q = 0; q < 6; q++) { const a = t * 1.4 + q * 1.05; g.save(); g.translate(Math.cos(a) * 46, Math.sin(a) * 40); g.rotate(t); g.strokeStyle = '#e8f8ff'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke(); } g.restore(); } } },
    9: { name: 'Overcharge', icon: 'power', col: '#fff06a', desc: 'hits arc lightning to the next foe',
      post(m, S, a, t, dmg) { if (a._arcing) return; const o = live(S, a).filter(q => q !== t && Math.hypot(q.x - t.x, q.y - t.y) < 460).sort((p, q) => Math.hypot(p.x - t.x, p.y - t.y) - Math.hypot(q.x - t.x, q.y - t.y))[0];
        if (o) { a._arcing = true; this.applyHit(m, S, a.i, o.i, H(Math.max(3, dmg * 0.5), 220, 4, 45), Math.sign(o.x - t.x) || 1, 1, { proj: true, strike: 'shock', pup: true }); a._arcing = false;
          S.proj.push({ own: a.i, kind: 'sig', art: 'arc', harmless: true, still: true, x: t.x, y: t.y - 44, x2: o.x, y2: o.y - 44, vx: 0, vy: 0, r: 4, t: 0, life: 0.25, set: new Set(), tick: {} }); Sfx.tone(1800, 0.08, 'sawtooth', 0.04, -900); } },
      aura(g, f, t) { if (Math.random() < 0.5) { const a = Math.random() * 7; zig(g, Math.cos(a) * 20, Math.sin(a) * 20, Math.cos(a) * 50, Math.sin(a) * 50, 4, 5, 'rgba(255,250,160,0.9)', 2); } } },
    10: { name: 'Sandstorm', icon: 'speed', col: '#e8d09a', desc: 'a sand twister slows and scours foes near you',
      tick(m, S, f, dt) { for (const o of near(S, f, 210)) { o.slowT = 0.25; o.pct = Math.min(999, o.pct + 1.6 * dt); } },
      aura(g, f, t) { for (let q = 0; q < 26; q++) { const a = t * 5 + q * 0.9, rr = 30 + (q % 6) * 30; g.fillStyle = `rgba(${200 + (q % 3) * 15},${170 + (q % 3) * 15},110,0.55)`; g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.4 + 10 - (q % 4) * 12, 2.6, 0, 7); g.fill(); } } },
    11: { name: 'Magma Steps', icon: 'power', col: '#ff8a3a', desc: 'leave lava footprints behind you',
      tick(m, S, f, dt) { if (f.ground && Math.abs(f.vx) > 120) { f.pupT = (f.pupT || 0) - dt; if (f.pupT <= 0) { f.pupT = 0.22; S.proj.push({ own: f.i, kind: 'sig', art: 'lavastep', still: true, x: f.x, y: f.y - 10, vx: 0, vy: 0, r: 20, t: 0, life: 2.4, set: new Set(), tick: {}, pierce: true, every: 0.5, hit: H(2.5, 200, 2, 80), eff: 'burn' }); } } },
      aura(g, f, t) { g.fillStyle = 'rgba(255,120,40,0.7)'; for (let q = 0; q < 4; q++) { const y = 40 - ((t * 60 + q * 13) % 50); g.beginPath(); g.arc(-20 + q * 13, y, 2.4, 0, 7); g.fill(); } MGH.glow(g, 0, 46, 40, 'rgba(255,100,30,0.45)'); } },
    12: { name: 'Radiant Star', icon: 'star', col: '#fff6c8', desc: 'invincible for 5 seconds', dur: 5, grab(m, S, f) { f.inv = Math.max(f.inv, 5); f.starT = 5; } },
    13: { name: 'Shadow Step', icon: 'vamp', col: '#8a6aff', desc: 'every hit warps you behind the foe',
      post(m, S, a, t, dmg, dir) { if ((a.stepCd || 0) > 0) return; a.stepCd = 0.5; this.pushPart(S, a.x, a.y - 40, 14, { col: ['#2a2f6a', '#8a6aff'], v: 200, life: 0.4 }); a.x = t.x + dir * 56; a.face = -dir; this.pushPart(S, a.x, a.y - 40, 14, { col: ['#2a2f6a', '#c8b8ff'], v: 200, life: 0.4 }); },
      tick(m, S, f, dt) { f.stepCd = (f.stepCd || 0) - dt; },
      aura(g, f, t) { g.save(); g.globalAlpha = 0.5; for (let q = 0; q < 3; q++) { g.fillStyle = '#2a2f6a'; g.beginPath(); g.ellipse(-f.face * (14 + q * 10), 20, 14, 30, 0, 0, 7); g.fill(); } g.restore(); MGH.star(g, 0, -70, 6, '#fff3b0', t * 2, false); } },
    14: { name: 'Iron Plating', icon: 'shield', col: '#a8b4c4', desc: 'take 40% less damage and barely budge',
      mod(a, t, c, role) { if (role === 'take') { c.dmg *= 0.6; c.kb *= 0.4; } },
      aura(g, f, t) { g.save(); g.strokeStyle = 'rgba(200,210,224,0.9)'; g.lineWidth = 4; for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3 + t * 0.6; g.beginPath(); g.arc(0, 4, 48, a, a + 0.8); g.stroke(); } g.fillStyle = '#5c6674'; for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3 + t * 0.6 + 0.4; g.beginPath(); g.arc(Math.cos(a) * 48, 4 + Math.sin(a) * 48, 2.4, 0, 7); g.fill(); } g.restore(); } },
    15: { name: 'Zero-G', icon: 'feather', col: '#c8a8ff', desc: 'float with endless jumps — hits launch foes into the sky', traits: ['feather'],
      post(m, S, a, t) { t.vy -= 520; },
      aura(g, f, t) { for (let q = 0; q < 3; q++) { g.strokeStyle = `rgba(200,168,255,${0.6 - q * 0.15})`; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 52, 30 + q * 10 + Math.sin(t * 4) * 3, 6 + q * 2, 0, 0, 7); g.stroke(); } } },
    16: { name: 'Sonic Pulse', icon: 'power', col: '#ff9ae8', desc: 'a sound pulse blasts out every second',
      tick(m, S, f, dt) { f.pupT = (f.pupT || 0) - dt; if (f.pupT <= 0) { f.pupT = 1.2; f.pulseT = 0.35; for (const o of near(S, f, 190)) chip(this, m, S, f, o, 3.5, 380, 40); Sfx.tone(140, 0.12, 'square', 0.05, -60); } f.pulseT = Math.max(0, (f.pulseT || 0) - dt); },
      aura(g, f, t) { if (f.pulseT > 0) { const q = 1 - f.pulseT / 0.35; g.strokeStyle = `rgba(255,154,232,${1 - q})`; g.lineWidth = 6 * (1 - q) + 1; g.beginPath(); g.arc(0, 0, 40 + q * 150, 0, 7); g.stroke(); }
        g.fillStyle = '#ff9ae8'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; for (let q = 0; q < 3; q++) { const a = t * 2 + q * 2.1; g.fillText(q % 2 ? '♪' : '♫', Math.cos(a) * 44, Math.sin(a) * 30 - 10); } } },
    17: { name: 'Toxic Touch', icon: 'vamp', col: '#9aff3a', desc: 'every hit poisons',
      post(m, S, a, t) { t.dot = { t: 3, r: 2.2, col: ['#c8ff6a', '#5aaa1a'] }; },
      aura(g, f, t) { for (let q = 0; q < 5; q++) { const y = ((t * 40 + q * 17) % 60); g.fillStyle = `rgba(154,255,58,${0.7 - y / 90})`; g.beginPath(); g.arc(-24 + q * 12, 30 + y * 0.5, 3, 0, 7); g.fill(); } MGH.glow(g, 0, 0, 60, 'rgba(120,255,60,0.25)'); } },
    18: { name: 'Repulsor Field', icon: 'shield', col: '#ff6a7a', desc: 'shots bounce off you',
      pre(m, S, a, t, opts) { if (opts.proj && !opts.pup) { this.say(S, 'DEFLECT!', t.x, t.y - 110, '#ff6a7a', 20); this.pushPart(S, t.x, t.y - 44, 10, { col: ['#ff6a7a', '#6a9aff'], v: 260, life: 0.3 }); Sfx.tone(1000, 0.06, 'square', 0.04, 400); return false; } },
      aura(g, f, t) { for (let q = 0; q < 2; q++) { g.strokeStyle = q ? 'rgba(106,154,255,0.7)' : 'rgba(255,106,122,0.7)'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 4, 52, 58, t * (q ? -1 : 1), 0, 7); g.stroke(); } } },
    19: { name: 'Phantom Form', icon: 'ghost', col: '#e8f8ff', desc: 'half of all hits pass through you', traits: ['ghost'],
      aura(g, f, t) { for (let q = 0; q < 4; q++) { const a = t * 2 + q * 1.6; g.fillStyle = 'rgba(232,248,255,0.4)'; g.beginPath(); g.arc(Math.cos(a) * 40, Math.sin(a) * 34, 6, 0, 7); g.fill(); } } },
    20: { name: 'Time Warp', icon: 'frost', col: '#3ad8c8', desc: 'every rival moves at half speed', dur: 6,
      tick(m, S, f, dt) { for (const o of live(S, f)) { o.slowT = 0.2; o.warped = 0.2; } },
      aura(g, f, t) { g.save(); g.strokeStyle = '#3ad8c8'; g.lineWidth = 3; g.beginPath(); g.arc(0, -4, 50, 0, 7); g.stroke(); g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -4); g.lineTo(Math.cos(t * 3) * 36, -4 + Math.sin(t * 3) * 36); g.stroke(); g.beginPath(); g.moveTo(0, -4); g.lineTo(Math.cos(t * 0.5) * 24, -4 + Math.sin(t * 0.5) * 24); g.stroke(); g.restore(); } },
    21: { name: 'Ink Trail', icon: 'ghost', col: '#5a6aff', desc: 'leave sticky ink that slows foes',
      tick(m, S, f, dt) { if (f.ground && Math.abs(f.vx) > 120) { f.pupT = (f.pupT || 0) - dt; if (f.pupT <= 0) { f.pupT = 0.25; S.proj.push({ own: f.i, kind: 'sig', art: 'inkpool', still: true, harmless: true, x: f.x, y: f.y - 4, vx: 0, vy: 0, r: 30, t: 0, life: 3, set: new Set(), tick: {}, tickx: 'slowpool', col: '#14143a' }); } } },
      aura(g, f, t) { g.fillStyle = 'rgba(20,20,58,0.7)'; for (let q = 0; q < 4; q++) { const y = ((t * 50 + q * 15) % 50); g.beginPath(); g.ellipse(-18 + q * 12, 20 + y * 0.6, 3, 4, 0, 0, 7); g.fill(); } } },
    22: { name: 'Bubble Fortress', icon: 'shield', col: '#8ad8ff', desc: 'a bubble counters the next hits', dur: 3, grab(m, S, f) { f.shield = 3; } },
    23: { name: 'Supernova', icon: 'star', col: '#ffd34d', desc: 'charge for 3s, then EXPLODE', dur: 3,
      tick(m, S, f, dt) { if (f.buffT <= dt * 1.5 && !f.novaDone) { f.novaDone = true; S.areas.push({ own: f.i, kind: 'burst', col: ['#fff6c8', '#ffd34d'], x: f.x, y: f.y - 44, w: 460, h: 340, t: 0, life: 0.3, hit: H(16, 380, 13, 60), set: new Set() });
        S.proj.push({ own: f.i, kind: 'sig', art: 'novaburst', still: true, harmless: true, x: f.x, y: f.y - 44, vx: 0, vy: 0, r: 10, t: 0, life: 0.6, set: new Set(), tick: {} }); S.flash = 0.2; S.shake = Math.max(S.shake, 16); Sfx.boom(); Sfx.crowd && Sfx.crowd('ooh'); } },
      grab(m, S, f) { f.novaDone = false; },
      aura(g, f, t) { const k = 1 - f.buffT / (f.buffMax || 3); g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, 0, 0, 40 + k * 120, `rgba(255,${200 - k * 80},80,${0.3 + k * 0.4})`); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4 + t * 2; g.strokeStyle = 'rgba(255,240,160,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); g.lineTo(Math.cos(a) * (40 + k * 70), Math.sin(a) * (40 + k * 70)); g.stroke(); } g.restore(); } },
    24: { name: 'Sugar Rush', icon: 'speed', col: '#ff7aa8', desc: 'hyper speed and an extra jump', traits: ['speed'],
      tick(m, S, f, dt) { f.spdX = 1.2; if (f.ground) f.sugarJ = 1; else if (f.jumps < 1 && f.sugarJ > 0 && f.vy > 0) { f.jumps = 1; f.sugarJ = 0; } },
      aura(g, f, t) { const cs = ['#ff5a8a', '#ffd34d', '#5ad8c8', '#a87aff']; for (let q = 0; q < 8; q++) { const a = t * 4 + q * 0.8; g.fillStyle = cs[q % 4]; g.beginPath(); g.arc(Math.cos(a) * 40, Math.sin(a) * 30, 3, 0, 7); g.fill(); } } },
    25: { name: 'Thorn Coat', icon: 'thorns', col: '#5adf4a', desc: 'attackers get hurt too',
      pre(m, S, a, t, opts) { if (a && !opts.proj && !opts.counter) { a.pct = Math.min(999, a.pct + 5); a.hurtFlash = 0.2; this.say(S, 'THORNS!', a.x, a.y - 110, '#5adf4a', 18); } },
      aura(g, f, t) { g.save(); g.fillStyle = '#5adf4a'; g.strokeStyle = 'rgba(20,10,30,0.7)'; g.lineWidth = 1.2; for (let q = 0; q < 12; q++) { const a = q / 12 * Math.PI * 2 + t * 0.6, r1 = 40, r2 = 52; g.beginPath(); g.moveTo(Math.cos(a - 0.12) * r1, Math.sin(a - 0.12) * r1); g.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); g.lineTo(Math.cos(a + 0.12) * r1, Math.sin(a + 0.12) * r1); g.closePath(); g.fill(); g.stroke(); } g.restore(); } },
    26: { name: 'Overpressure', icon: 'power', col: '#e0884a', desc: 'every hit bursts with steam — huge knockback',
      mod(a, t, c, role) { if (role === 'deal') { c.dmg *= 1.15; c.kb *= 1.35; } },
      post(m, S, a, t) { this.pushPart(S, t.x, t.y - 44, 14, { col: ['rgba(255,255,255,0.8)', 'rgba(210,214,224,0.7)'], v: 300, life: 0.5, size: 10, kind: 'smoke' }); Sfx.noise(0.2, 3000, 0.06, 'highpass'); },
      aura(g, f, t) { for (let q = 0; q < 3; q++) { const ph = (t * 0.9 + q / 3) % 1; g.fillStyle = `rgba(240,240,250,${0.5 * (1 - ph)})`; g.beginPath(); g.arc(-20 + q * 20, -50 - ph * 40, 6 + ph * 12, 0, 7); g.fill(); } } },
    27: { name: 'Paper Cranes', icon: 'feather', col: '#f4f0e8', desc: 'origami cranes dive at your rivals',
      tick(m, S, f, dt) { f.pupT = (f.pupT || 0) - dt; if (f.pupT <= 0 && live(S, f).length) { f.pupT = 1.1; S.proj.push({ own: f.i, kind: 'sig', art: 'crane', x: f.x, y: f.y - 90, vx: f.face * 300, vy: -100, r: 11, t: 0, life: 2.4, set: new Set(), tick: {}, home: true, hit: H(4.5, 240, 5, 45) }); Sfx.tone(1400, 0.05, 'triangle', 0.03, 300); } },
      aura(g, f, t) { for (let q = 0; q < 3; q++) { const a = t * 2 + q * 2.1; X.PROJ.crane(g, { vx: Math.cos(a + 1.6) }, t, Math.cos(a) * 46, Math.sin(a) * 26 - 50); } } },
    28: { name: 'Overdrive', icon: 'power', col: '#ff3ad8', desc: 'hit 40% harder with neon afterimages',
      mod(a, t, c, role) { if (role === 'deal') { c.dmg *= 1.4; c.kb *= 1.15; } },
      tick(m, S, f, dt) { f.hist = f.hist || []; f.hist.push({ x: f.x, y: f.y, t: 0.18 }); },
      aura(g, f, t) { g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, 0, 0, 70, 'rgba(255,58,216,0.35)'); g.strokeStyle = '#3affe8'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 50, 34, 7, 0, 0, 7); g.stroke(); g.restore(); } },
    29: { name: 'Honey Trap', icon: 'heal', col: '#ffd02a', desc: 'hits glue foes in sticky honey',
      post(m, S, a, t) { t.slowT = 2.6; t.honeyT = 2.6; },
      aura(g, f, t) { for (let q = 0; q < 3; q++) { const a = t * 6 + q * 2.1; X.PROJ.bee(g, { vx: Math.cos(a + 1.6), ph: q }, t, Math.cos(a) * 44, Math.sin(a) * 30 - 20); } } },
    30: { name: 'Air Strike', icon: 'power', col: '#8a9a3e', desc: 'bombs rain on every rival', dur: 1.5,
      grab(m, S, f) { for (const o of live(S, f)) S.proj.push({ own: f.i, kind: 'sig', art: 'bomb', x: o.x + R.range(-40, 40), y: o.y - 760, vx: 0, vy: 300, grav: 1400, r: 12, t: 0, life: 2.6, set: new Set(), tick: {}, tickx: 'landBoom', boomH: H(13, 360, 11, 60), spinA: 0, hit: H(6, 220, 6, 70) }); this.say(S, 'INCOMING!', f.x, f.y - 150, '#ffe680', 26); Sfx.tone(900, 0.6, 'sine', 0.04, -700); } },
    31: { name: 'Blood Moon', icon: 'vamp', col: '#d0243e', desc: 'your hits heal you',
      post(m, S, a, t, dmg) { a.pct = Math.max(0, a.pct - dmg * 0.5); this.pushPart(S, a.x, a.y - 40, 6, { col: ['#d0243e', '#ffffff'], v: 90, life: 0.4, a: -Math.PI / 2, spread: 1 }); },
      aura(g, f, t) { MGH.glow(g, 0, 0, 70, 'rgba(200,20,60,0.35)'); g.fillStyle = '#d0243e'; g.beginPath(); g.arc(0, -78, 12, 0, 7); g.fill(); g.fillStyle = 'rgba(40,0,10,0.5)'; g.beginPath(); g.arc(4, -80, 10, 0, 7); g.fill(); } },
    32: { name: 'Wrath of Olympus', icon: 'star', col: '#ffe680', desc: 'lightning strikes your rivals from the sky',
      tick(m, S, f, dt) { f.pupT = (f.pupT || 0) - dt; if (f.pupT <= 0) { const o = R.pick(live(S, f)); f.pupT = 1.3; if (!o) return; const g0 = this.groundBelow(S, o.x, o.y - 10);
        S.areas.push({ own: f.i, kind: 'burst', col: ['#fff6a0', '#ffffff'], x: o.x, y: Math.min(g0, o.y + 40) - 200, w: 110, h: 420, t: 0, life: 0.2, hit: H(7, 300, 7, 80), set: new Set(), eff: 'shock' });
        S.proj.push({ own: f.i, kind: 'sig', art: 'zeusbolt', still: true, harmless: true, x: o.x, y: Math.min(g0, o.y + 40), vx: 0, vy: 0, r: 10, t: 0, life: 0.4, set: new Set(), tick: {} }); S.flash = 0.08; Sfx.thunder ? Sfx.thunder() : Sfx.boom(); } },
      aura(g, f, t) { g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, 0, -10, 80, 'rgba(255,230,120,0.35)'); g.restore(); if (Math.random() < 0.4) zig(g, R.range(-40, 40), -90, R.range(-30, 30), -40, 4, 6, 'rgba(255,250,200,0.9)', 2); } },
  };

  // ======================================================================= extra shot art + ticks used by power-ups
  Object.assign(X.PROJ, {
    tsunami(g, p, t) { const d = Math.sign(p.vx) || 1, k = Math.min(1, (p.life - p.t) * 3); g.scale(d, 1); g.globalAlpha *= k; g.translate(0, 40);
      const wg = g.createLinearGradient(0, -110, 0, 0); wg.addColorStop(0, '#e8f8ff'); wg.addColorStop(0.4, '#5fb8ff'); wg.addColorStop(1, '#1f3f9a'); g.fillStyle = wg;
      g.beginPath(); g.moveTo(-90, 0); g.quadraticCurveTo(-60, -40, -10, -90); g.quadraticCurveTo(30, -120, 50, -80); g.quadraticCurveTo(30, -86, 20, -60); g.quadraticCurveTo(30, -20, 40, 0); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; for (let q = 0; q < 8; q++) { g.beginPath(); g.arc(-20 + q * 9 + Math.sin(t * 10 + q) * 3, -96 + Math.abs(q - 4) * 4, 5, 0, 7); g.fill(); } },
    emberpatch(g, p, t) { const k = Math.min(1, (p.life - p.t) * 2); g.globalAlpha *= k; for (let q = -1; q <= 1; q++) flame(g, q * 8, 14, 18 + Math.sin(t * 9 + q) * 6, 6, t, q); },
    lavastep(g, p, t) { const k = Math.min(1, (p.life - p.t) * 2); g.globalAlpha *= k; g.fillStyle = 'rgba(255,90,20,0.85)'; g.beginPath(); g.ellipse(0, 8, p.r, 6, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,210,80,0.9)'; g.beginPath(); g.ellipse(-3, 7, p.r * 0.5, 2.5, 0, 0, 7); g.fill(); if (Math.random() < 0.08) { g.fillStyle = '#ffb03a'; g.beginPath(); g.arc(R.range(-10, 10), -2, 2, 0, 7); g.fill(); } },
    arc(g, p, t) { const k = 1 - p.t / p.life; g.globalAlpha *= k; g.shadowColor = '#fff6a0'; g.shadowBlur = 12; zig(g, 0, 0, p.x2 - p.x, p.y2 - p.y, 9, 14, '#fffbe0', 4); zig(g, 0, 0, p.x2 - p.x, p.y2 - p.y, 9, 10, '#ffe03a', 2); g.shadowBlur = 0; },
    novaburst(g, p, t) { const k = p.t / p.life; g.globalCompositeOperation = 'lighter'; g.globalAlpha *= 1 - k; MGH.glow(g, 0, 0, 80 + k * 300, 'rgba(255,230,140,0.9)'); g.strokeStyle = '#fff6c8'; g.lineWidth = 12 * (1 - k) + 2; g.beginPath(); g.arc(0, 0, 40 + k * 260, 0, 7); g.stroke(); },
    crane(g, p, t, ox = 0, oy = 0) { g.save(); g.translate(ox, oy); const d = Math.sign(p.vx) || 1, fl = Math.sin(t * 14) * 0.5; g.scale(d, 1);
      g.fillStyle = '#ffffff'; g.strokeStyle = '#c8302a'; g.lineWidth = 1; g.beginPath(); g.moveTo(14, -4); g.lineTo(0, 2); g.lineTo(-14, -2); g.lineTo(0, 6); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#f4ecd8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-6, -14 - fl * 8); g.lineTo(6, -2); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(14, -4); g.lineTo(18, -10); g.lineTo(16, -3); g.fill(); g.restore(); },
    bomb(g, p, t) { g.rotate(Math.PI / 2); g.fillStyle = '#3a4626'; g.strokeStyle = 'rgba(14,10,22,0.9)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 0, 16, 9, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#e8c030'; g.fillRect(-4, -9, 3, 18);
      for (const s of [-1, 1]) { g.fillStyle = '#3a4626'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-22, s * 9); g.lineTo(-12, s * 3); g.closePath(); g.fill(); g.stroke(); } },
  });
  // honour optional offsets on the art helpers used in auras
  const bee0 = X.PROJ.bee; X.PROJ.bee = function (g, p, t, ox, oy) { if (ox === undefined) return bee0.call(this, g, p, t); g.save(); g.translate(ox, oy); bee0.call(this, g, p, t); g.restore(); };
  Object.assign(X.TICK, {
    tsunami(m, S, p, dt) { const g0 = this.groundBelow(S, p.x, p.y + 30); if (g0 < 2000) p.y = g0 - 40; if (Math.random() < 0.6) this.pushPart(S, p.x, p.y - 40, 2, { col: ['#e8f8ff', '#5fb8ff'], v: 200, life: 0.4, a: -Math.PI / 2, spread: 1, grav: 800 }); },
  });

  // ======================================================================= hooks used by games7.js
  const pupOf = f => f && f.buffT > 0 ? f.pup : null;
  Object.assign(X, {
    PUPS,
    weapon(h, WCLS) { const A = X.ARMS[h]; if (!A) return null; if (A._full) return A._full; const base = WCLS[A.cls] || { st: 0.03, act: 0.01, end: 0.16, fx: 99999, fy: 0, w: 1, h: 1, dmg: 0, base: 0, grow: 0, ang: 0, lunge: 0, len: 0 };
      A._full = Object.assign({}, base, A, { sp: 'x' }); return A._full; },
    has(f, k) { if (!f || !(f.buffT > 0)) return false; if (f.buff === k) return true; const U = f.pup; return !!(U && U.traits && U.traits.includes(k)); },
    spd(f) { let s = X.has(f, 'speed') ? 1.35 : 1; if (f.buffT > 0 && f.spdX) s *= f.spdX; if (f.slowT > 0) s *= 0.5; return s; },
    grab(m, S, f, K) { const U = PUPS[f.hero] || PUPS[f.hero % 33]; f.pup = U; f.buff = 'u'; f.buffMax = U.dur || 8; f.buffT = f.buffMax; f.buffCol = U.col; f.pupT = 0; f.spdX = 0; f.plates = 0;
      if (U.grab) U.grab.call(this, m, S, f, K); return U; },
    tickF(m, S, f, dt) { f.slowT = Math.max(0, (f.slowT || 0) - dt); f.honeyT = Math.max(0, (f.honeyT || 0) - dt); f.timeT = Math.max(0, (f.timeT || 0) - dt); f.warped = Math.max(0, (f.warped || 0) - dt);
      const U = pupOf(f); if (U && U.tick && f.state !== 'dead') U.tick.call(this, m, S, f, dt); if (!(f.buffT > 0)) { f.spdX = 0; f.plates = 0; } },
    // false cancels the hit
    hitPre(m, S, a, t, opts) { if (opts.hazard) return true; const U = pupOf(t); if (U && U.pre && U.pre.call(this, m, S, a, t, opts) === false) return false; return true; },
    hitMod(a, t, c) { const A = pupOf(a), T = pupOf(t); if (A && A.mod) A.mod(a, t, c, 'deal'); if (T && T.mod) T.mod(a, t, c, 'take'); },
    hitPost(m, S, a, t, dmg, dir, opts) { const A = pupOf(a); if (A && A.post && !opts.pup) A.post.call(this, m, S, a, t, dmg, dir); },
    alpha(f) { const U = pupOf(f); return U && U.alpha !== undefined ? U.alpha : null; },
    aura(g, f, t) { const U = pupOf(f); if (U && U.aura) { g.save(); try { U.aura.call(this, g, f, t); } finally { g.restore(); } } return U; },
  });
})();
