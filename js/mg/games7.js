'use strict';
// 61 ---------------------------------------------------------------- Fourfold Clash: the ultimate brawl
// A platform fighter on a floating sky arena. Move, A = jump (tap for a short hop, double jump in the air),
// B = your clan power: tap for a strike, hold and release for a charged shot, up+B to recover, down+B for a slam.
// Six lives each. Damage % makes you fly further; leave the arena and you lose a life.
(() => {
  // Fourfold Clash's own arena; other arenas (games12.js) pass their own layout to defArena
  const CLASH = {
    id: 'brawl', name: 'Fourfold Clash',
    stage: { x0: 300, x1: 1300, y: 640, th: 130 },
    soft: [{ x0: 420, x1: 680, y: 470 }, { x0: 920, x1: 1180, y: 470 }, { x0: 670, x1: 930, y: 315 }],
    blast: { x0: -280, x1: 1880, y0: -560, y1: 1260 },
    spawn: [{ x: 470, y: 470 }, { x: 1130, y: 470 }, { x: 600, y: 640 }, { x: 1000, y: 640 }],
  };
  const GRAV = 2500, R0 = 34; // R0 = character draw radius
  // movement and weight per clan (lighter = flies further, faster; heavier = sturdier, slower)
  const CLS = [
    { run: 455, air: 410, jump: 960, dj: 870, jumps: 3, w: 0.9, fall: 1050 }, // Zephi: light, three jumps
    { run: 410, air: 365, jump: 985, dj: 905, jumps: 2, w: 1.0, fall: 1150 },  // Drip: all-rounder
    { run: 425, air: 375, jump: 995, dj: 905, jumps: 2, w: 0.97, fall: 1180 }, // Pyra: aggressive
    { run: 372, air: 345, jump: 955, dj: 880, jumps: 2, w: 1.22, fall: 1230 }, // Pebble: heavy hitter
  ];
  const H = (dmg, base, grow, ang) => ({ dmg, base, grow, ang });
  // the strike (tap B) of each clan: hitbox in front (fx forward, fy up from the feet), timings and lunge
  const JAB = [
    { st: 0.04, act: 0.1, end: 0.14, fx: 52, fy: 46, w: 86, h: 52, hit: H(8.5, 290, 9.6, 42), lunge: 210, name: 'Gust Palm' },
    { st: 0.07, act: 0.1, end: 0.18, fx: 54, fy: 46, w: 92, h: 50, hit: H(8, 285, 9.6, 40), lunge: 70, name: 'Splash Jab' },
    { st: 0.1, act: 0.12, end: 0.24, fx: 52, fy: 46, w: 86, h: 52, hit: H(9.2, 300, 10.4, 36), lunge: 300, name: 'Blaze Punch' },
    { st: 0.14, act: 0.12, end: 0.28, fx: 56, fy: 46, w: 98, h: 58, hit: H(12.5, 320, 12.2, 35), lunge: 90, name: 'Rock Fist', armor: true },
  ];
  const REACH = JAB.map(j => j.fx + j.w / 2 + 16);
  const NAMES = [['Gust Palm', 'Cyclone', 'Updraft', 'Downburst'], ['Splash Jab', 'Tidal Wave', 'Geyser', 'Bubble Guard'], ['Blaze Punch', 'Fireball', 'Rocket Jump', 'Flame Pillar'], ['Rock Fist', 'Boulder Toss', 'Stone Pillar', 'Quake Slam']];
  const PCOL = ['#dff4ff', '#5fb8ff', '#ff8a2a', '#b08a5a'];
  // every newer hero has a signature B shot of their own (the four originals keep their clan shots)
  // item drops (arenas with items: true): crates fall from the sky, touch one to grab its buff
  const ITEMS = [{ k: 'heal', icon: '❤️', label: 'HEAL!', col: '#ff6b8a' }, { k: 'power', icon: '💪', label: 'POWER UP!', col: '#ff8a3d' }, { k: 'speed', icon: '👟', label: 'SPEED UP!', col: '#7cf06a' }, { k: 'shield', icon: '🛡️', label: 'BUBBLE!', col: '#9fe0ff' }, { k: 'star', icon: '⭐', label: 'INVINCIBLE!', col: '#ffe680' }];
  const SIGN = { 4: 'Smoke Bomb', 5: 'Rain Cloud', 6: 'Shard Spread', 7: 'Vine Lash', 8: 'Icicle Lance', 9: 'Chain Bolt', 10: 'Sand Twister', 11: 'Lava Lob', 12: 'Seeker Star', 13: 'Moon Boomerang', 14: 'Saw Cog' };
  const SIGC = { 4: ['#cfd3dc', '#8a8e98'], 5: ['#9fd0ff', '#ffffff'], 6: ['#c8bca4', '#7a705c'], 7: ['#7ccf4a', '#ff8ab8'], 8: ['#e8f8ff', '#8fd8ff'], 9: ['#fff6a0', '#b07aff'], 10: ['#e8d09a', '#b0905a'], 11: ['#ffb13d', '#ff4a1a'], 12: ['#fff6c8', '#ffd34d'], 13: ['#cfc4ff', '#6a5ae8'], 14: ['#d8dee8', '#6a7686'] };
  Object.assign(SIGN, { 30: 'Flash Grenade', 31: 'Bat Swarm', 32: 'Thunderbolt', 33: 'Magnifier Ray', 34: 'Amp Blast', 35: 'Mummy Wrap' }); Object.assign(SIGC, { 30: ['#ffffff', '#8a9a3e'], 31: ['#2a1a3a', '#d0243e'], 32: ['#fff6a0', '#ffd34d'], 33: ['#fff6c8', '#ffb13d'], 34: ['#ff2a3a', '#1a1a1e'], 35: ['#f4ecd8', '#f4c430'] });
  Object.assign(SIGN, { 15: 'Gravity Well', 16: 'Sonic Boom', 17: 'Toxic Bomb', 18: 'Magnet Yank', 19: 'Phantom Dash', 20: 'Time Bubble', 21: 'Ink Splat', 22: 'Bubble Trap', 23: 'Meteor Call', 24: 'Candy Bomb', 25: 'Thorn Row', 26: 'Steam Rocket', 27: 'Paper Storm', 28: 'Neon Laser', 29: 'Bee Swarm' });
  Object.assign(SIGC, { 15: ['#c8a8ff', '#6a3aff'], 16: ['#ff9ae8', '#ffffff'], 17: ['#c8ff6a', '#5aaa1a'], 18: ['#ff6a7a', '#6a9aff'], 19: ['#e8f8ff', '#9ad8ff'], 20: ['#a8fff0', '#ffd34d'], 21: ['#5a6aff', '#14143a'], 22: ['#ffd0f0', '#8ad8ff'], 23: ['#ffd34d', '#ff7a3a'], 24: ['#ff7aa8', '#fff05a'], 25: ['#5adf4a', '#e8324a'], 26: ['#ffffff', '#e0884a'], 27: ['#ffffff', '#e8324a'], 28: ['#ff3ad8', '#3affe8'], 29: ['#ffd02a', '#2a2a1a'] });
  // Brawlhalla-style weapons: a drop gives every hero their OWN weapon — swing it with B, hold B for its special
  const WCLS = {
    sword:    { st: 0.05, act: 0.11, end: 0.15, fx: 64, fy: 50, w: 118, h: 64, dmg: 10, base: 300, grow: 10, ang: 38, lunge: 200, len: 70 },
    hammer:   { st: 0.14, act: 0.12, end: 0.24, fx: 60, fy: 56, w: 120, h: 86, dmg: 14, base: 330, grow: 12, ang: 42, lunge: 60, len: 62, armor: true },
    spear:    { st: 0.08, act: 0.12, end: 0.18, fx: 92, fy: 46, w: 150, h: 40, dmg: 10, base: 305, grow: 10, ang: 30, lunge: 280, len: 96 },
    scythe:   { st: 0.08, act: 0.14, end: 0.2, fx: 34, fy: 56, w: 170, h: 96, dmg: 11, base: 310, grow: 10.5, ang: 55, lunge: 90, len: 80 },
    gauntlet: { st: 0.03, act: 0.09, end: 0.11, fx: 52, fy: 46, w: 92, h: 56, dmg: 8, base: 280, grow: 9, ang: 36, lunge: 320, len: 0 },
    axe:      { st: 0.1, act: 0.12, end: 0.2, fx: 60, fy: 52, w: 116, h: 74, dmg: 12.5, base: 320, grow: 11, ang: 45, lunge: 120, len: 66 },
    staff:    { st: 0.06, act: 0.12, end: 0.16, fx: 70, fy: 50, w: 140, h: 52, dmg: 9, base: 295, grow: 9.5, ang: 40, lunge: 150, len: 86 },
  };
  const WEAP = [
    ['Gale Blade', 'sword', 'crescent', '#dff4ff', '#8fd8ff'], ['Tide Trident', 'spear', 'lunge', '#5fb8ff', '#ffffff'], ['Flame Gauntlets', 'gauntlet', 'barrage', '#ff6a3d', '#ffd34d'],
    ['Boulder Hammer', 'hammer', 'quake', '#a87a48', '#6fae3c'], ['Smoke Scythe', 'scythe', 'reap', '#a7acb8', '#4a4e58'], ['Rainbow Staff', 'staff', 'volley', '#ffd23a', '#9fd0ff'],
    ['Flint Axe', 'axe', 'boomer', '#b0a690', '#ffcc40'], ['Thorn Staff', 'staff', 'pillar', '#7ccf4a', '#ff8ab8'], ['Icicle Spear', 'spear', 'lunge', '#bfe8ff', '#ffffff'],
    ['Thunder Hammer', 'hammer', 'quake', '#ffe03a', '#b07aff'], ['Desert Scimitar', 'sword', 'crescent', '#e0c48a', '#b08a4a'], ['Magma Axe', 'axe', 'boomer', '#ff8a3a', '#5a2a1a'],
    ['Star Staff', 'staff', 'volley', '#fff3b0', '#ffcf3a'], ['Moon Scythe', 'scythe', 'reap', '#c8b8ff', '#2a2f6a'], ['Wrench Hammer', 'hammer', 'quake', '#9aa6b4', '#ffb03a'],
    ['Graviton Maul', 'hammer', 'pillar', '#9a6aff', '#2a1060'], ['Bass Axe', 'axe', 'crescent', '#ff6ad8', '#2a1a2a'], ['Toxic Blaster', 'staff', 'volley', '#9aff3a', '#2a4a1a'],
    ['Magnet Gauntlets', 'gauntlet', 'barrage', '#ff4a5a', '#3a6aff'], ['Spirit Scythe', 'scythe', 'reap', '#e8f8ff', '#8ac8ff'], ['Clockhand Blade', 'sword', 'crescent', '#3ad8c8', '#ffd34d'],
    ['Giant Brush', 'staff', 'pillar', '#3a4aff', '#14143a'], ['Bubble Wand', 'staff', 'volley', '#ff9ad8', '#8ad8ff'], ['Comet Spear', 'spear', 'lunge', '#7a5aff', '#ffd34d'],
    ['Lollipop Mace', 'hammer', 'quake', '#ff7aa8', '#fff05a'], ['Rose Rapier', 'sword', 'lunge', '#e8324a', '#3aa84a'], ['Piston Fists', 'gauntlet', 'barrage', '#c8a050', '#5a3a2a'],
    ['Paper Fans', 'axe', 'boomer', '#f4f0e8', '#e8324a'], ['Neon Katana', 'sword', 'crescent', '#ff3ad8', '#3affe8'], ['Stinger Lance', 'spear', 'lunge', '#ffd02a', '#2a2a1a'],
  ].map(([name, cls, sp, c0, c1]) => ({ name, cls, sp, c0, c1, ...WCLS[cls] }));
  // guns: a drop sometimes hands you a real firearm instead of your hero's own weapon
  const GUNS = [
    { name: 'Machine Gun', cls: 'mgun', sp: 'spray', c0: '#2c3138', c1: '#d8b050', gun: true, uses: 14, len: 0 },
    { name: 'Rocket Launcher', cls: 'rocket', sp: 'bigrocket', c0: '#56662e', c1: '#e8c030', gun: true, uses: 5, len: 0 },
  ];
  // every hero has ONE weapon of their own — nobody shares: Rook carries the machine gun, Rivet the rocket launcher
  const XWEAP = { 31: { name: 'Crimson Scythe', cls: 'scythe', sp: 'reap', c0: '#e8324a', c1: '#2a1a3a', ...WCLS.scythe }, 32: { name: 'Solar Lance', cls: 'spear', sp: 'lunge', c0: '#ffd34d', c1: '#fff6c8', ...WCLS.spear } };
  const HERO_WEAPON = h => (window.BRAWLX && BRAWLX.weapon(h, WCLS)) || (h === 30 ? Object.assign({}, GUNS[0], { name: 'Assault Rifle', spx: 'grenade', spname: 'FRAG GRENADE!' }) : h === 14 ? GUNS[1] : XWEAP[h] || WEAP[h % WEAP.length]);
  // ...and ONE signature power-up of their own (drops are mystery orbs that become yours when you grab one)
  const PUP = [
    ['Tailwind', 'speed', '#9fe8ff'], ['Healing Spring', 'heal', '#5fb8ff'], ['Inferno Rage', 'power', '#ff6a3d'], ['Stone Giant', 'giant', '#c8a06a'],
    ['Smoke Veil', 'ghost', '#c8ccd6'], ['Mist Wings', 'feather', '#bfe6ff'], ['Spark Armor', 'thorns', '#ffcc40'], ['Bloom Shield', 'shield', '#ff9ac8'],
    ['Deep Freeze', 'frost', '#bfeaff'], ['Overcharge', 'power', '#fff06a'], ['Sandstorm Stride', 'speed', '#e8d09a'], ['Ember Thorns', 'thorns', '#ff8a3a'],
    ['Radiant Star', 'star', '#fff6c8'], ['Night Fang', 'vamp', '#8a6aff'], ['Iron Plating', 'giant', '#a8b4c4'], ['Zero-G', 'feather', '#c8a8ff'],
    ['Sonic Rush', 'speed', '#ff9ae8'], ['Venom Bite', 'vamp', '#9aff3a'], ['Mag Field', 'shield', '#ff6a7a'], ['Phantom Form', 'ghost', '#e8f8ff'],
    ['Time Freeze', 'frost', '#3ad8c8'], ['Ink Cloak', 'ghost', '#5a6aff'], ['Bubble Fortress', 'shield', '#8ad8ff'], ['Supernova', 'star', '#ffd34d'],
    ['Sugar Rush', 'speed', '#ff7aa8'], ['Thorn Coat', 'thorns', '#5adf4a'], ['Steam Titan', 'giant', '#e0884a'], ['Paper Wings', 'feather', '#f4f0e8'],
    ['Neon Overdrive', 'power', '#ff3ad8'], ['Royal Jelly', 'heal', '#ffd02a'], ['Combat Medkit', 'heal', '#8a9a3e'], ['Blood Moon', 'vamp', '#d0243e'], ['Golden Aegis', 'star', '#ffe680'],
  ].map(([name, k, col]) => ({ name, k, col }));
  const PUPDESC = { speed: 'run faster', heal: 'heal 30%', power: 'hit 40% harder', giant: 'grow huge — hit harder, fly less', ghost: 'half of all hits pass through you', feather: 'float + endless jumps', thorns: 'attackers get hurt too', shield: 'counter bubble', frost: 'your hits freeze', star: 'invincible', vamp: 'your hits heal you' };
  // weapon art, shared by the held weapon and a thrown one: x runs from the hand (0) out along the weapon
  const WDRAW = (g, W, t) => {
    if (W.art && window.BRAWLX && BRAWLX.ART[W.art]) { g.lineCap = 'round'; g.lineJoin = 'round'; BRAWLX.ART[W.art](g, W, t); return; }
    const L = W.len || 0, c0 = W.c0, c1 = W.c1, OUT = 'rgba(14,10,22,0.92)';
    g.lineCap = 'round'; g.lineJoin = 'round';
    const lg = (x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, k) => gr.addColorStop(k / (stops.length - 1), c)); return gr; };
    const shape = (fill, path, lw = 2.2) => { g.beginPath(); path(); g.fillStyle = fill; g.fill(); if (lw) { g.strokeStyle = OUT; g.lineWidth = lw; g.stroke(); } };
    const STEEL = y0 => lg(0, -y0, 0, y0, ['#ffffff', '#dfe6ee', '#9aa6b4', '#5c6674', '#c8d0da']);
    const DARK = (y0, y1) => lg(0, y0, 0, y1, ['#5a616c', '#3a4048', '#1e2228', '#2e333a']);
    const grip = (x0, x1, w, col = '#3a2414') => { // leather-wrapped grip
      shape(lg(0, -w / 2, 0, w / 2, [Char.shade(col, 0.35), col, Char.shade(col, -0.4)]), () => MGH.rr(g, x0, -w / 2, x1 - x0, w, w * 0.35), 1.8);
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.4; for (let x = x0 + 3; x < x1 - 1; x += 4) { g.beginPath(); g.moveTo(x, -w / 2 + 1); g.lineTo(x + 3, w / 2 - 1); g.stroke(); } };
    const pommel = (x, r) => { shape(lg(x - r, -r, x + r, r, ['#fff3c0', c1, Char.shade(c1, -0.45)]), () => g.arc(x, 0, r, 0, 7), 1.8); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(x - r * 0.3, -r * 0.35, r * 0.3, 0, 7); g.fill(); };
    const gem = (x, y, r) => { shape(lg(x - r, y - r, x + r, y + r, ['#ffffff', c0, Char.shade(c0, -0.5)]), () => { g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); }, 1.5); g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, 7); g.fill(); };
    const pole = (x0, x1, w = 6) => { shape(lg(0, -w / 2, 0, w / 2, ['#d8a868', '#9a6430', '#5a3414']), () => MGH.rr(g, x0, -w / 2, x1 - x0, w, w / 2), 1.8);
      g.strokeStyle = 'rgba(60,30,10,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + 4, -w * 0.15); g.lineTo(x1 - 4, -w * 0.1); g.stroke(); };
    const band = (x, w, h) => { shape(lg(0, -h, 0, h, ['#fff', c1, Char.shade(c1, -0.4)]), () => MGH.rr(g, x, -h, w, h * 2, 2), 1.5); };
    const shine = (x0, y0, x1, y1, a = 0.9) => { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    const glint = (x, y) => { const k = (Math.sin(t * 2.3 + x) + 1) / 2; if (k > 0.85) { g.fillStyle = `rgba(255,255,255,${(k - 0.85) * 6})`; g.beginPath(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, rr = q % 2 ? 1.5 : 7; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } };

    if (W.cls === 'mgun') { // a belt-style light machine gun: stock, receiver, grip, curved magazine, perforated shroud, barrel and muzzle brake
      shape(DARK(-6, 8), () => { g.moveTo(-10, -8); g.lineTo(-38, -6); g.lineTo(-42, 7); g.lineTo(-30, 8); g.lineTo(-10, 2); g.closePath(); });
      shape('#15181c', () => MGH.rr(g, -43, -7, 5, 15, 2), 1.2); // butt pad
      shape(DARK(-12, 4), () => MGH.rr(g, -12, -12, 50, 15, 3)); // receiver
      g.fillStyle = '#0c0e10'; g.fillRect(6, -9, 14, 5); g.fillStyle = '#c8a040'; g.fillRect(8, -8, 4, 3); // ejection port + brass
      shape(lg(0, -17, 0, -12, ['#6a717c', '#2a2e34']), () => g.rect(-6, -16, 42, 4), 1.2); // top rail
      g.fillStyle = '#121418'; for (let x = -4; x < 34; x += 4) g.fillRect(x, -16, 2, 2);
      shape(DARK(-22, -16), () => { g.moveTo(-2, -16); g.lineTo(0, -22); g.lineTo(4, -22); g.lineTo(6, -16); g.closePath(); }, 1.2); // rear sight
      shape(DARK(0, 16), () => { g.moveTo(-4, 2); g.lineTo(4, 2); g.lineTo(2, 16); g.lineTo(-7, 15); g.closePath(); }); // pistol grip
      g.strokeStyle = '#1a1d22'; g.lineWidth = 2; g.beginPath(); g.moveTo(6, 3); g.quadraticCurveTo(10, 10, 4, 10); g.stroke(); // trigger guard
      shape(lg(12, 0, 26, 0, ['#4a4f58', '#2a2e34', '#1a1d22']), () => { g.moveTo(13, 3); g.lineTo(23, 3); g.quadraticCurveTo(26, 14, 30, 24); g.lineTo(20, 26); g.quadraticCurveTo(16, 15, 13, 3); g.closePath(); }); // curved magazine
      g.strokeStyle = 'rgba(255,255,255,0.15)'; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(15 + k * 1.5, 7 + k * 6); g.lineTo(24 + k * 1.8, 7 + k * 6); g.stroke(); }
      shape(lg(0, -11, 0, 3, ['#4e545e', '#2c3036', '#1c1f24']), () => MGH.rr(g, 37, -10, 30, 12, 4)); // handguard / cooling shroud
      g.fillStyle = '#0a0b0d'; for (let x = 40; x < 64; x += 5) { g.beginPath(); g.ellipse(x, -6, 1.4, 2.2, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 2.5, -1, 1.4, 2.2, 0, 0, 7); g.fill(); }
      shape(lg(0, -6, 0, -1, ['#7a828e', '#3a3f46']), () => g.rect(67, -6, 22, 4.5), 1.2); // barrel
      shape(DARK(-8, 1), () => MGH.rr(g, 87, -8, 9, 8, 1.5), 1.2); g.fillStyle = '#060708'; g.fillRect(89, -7, 1.5, 6); g.fillRect(92, -7, 1.5, 6); // muzzle brake
      shape(DARK(-14, -8), () => { g.moveTo(80, -8); g.lineTo(81, -14); g.lineTo(84, -14); g.lineTo(85, -8); g.closePath(); }, 1.2); // front sight
      g.strokeStyle = '#2a2e34'; g.lineWidth = 2; g.beginPath(); g.moveTo(66, 2); g.lineTo(62, 12); g.moveTo(68, 2); g.lineTo(72, 12); g.stroke(); // folded bipod
      shine(-8, -10, 34, -10, 0.35); shine(39, -8, 64, -8, 0.3); glint(70, -5); return;
    }
    if (W.cls === 'rocket') { // a shoulder rocket launcher: olive tube, flared ends, optic, grip and a loaded warhead
      shape(lg(0, -11, 0, 11, ['#8a9a5a', c0, '#2e3818']), () => MGH.rr(g, -40, -10, 104, 18, 6));
      shape(lg(0, -13, 0, 13, ['#6a7a3a', '#3a4620', '#1e260e']), () => { g.moveTo(-40, -10); g.lineTo(-52, -14); g.lineTo(-52, 12); g.lineTo(-40, 8); g.closePath(); }); // rear venturi
      g.fillStyle = '#0a0c06'; g.beginPath(); g.ellipse(-52, -1, 3, 12, 0, 0, 7); g.fill();
      shape(lg(0, -12, 0, 12, ['#7a8a4a', '#3e4a22']), () => MGH.rr(g, 60, -12, 10, 22, 3)); // muzzle collar
      shape(lg(70, 0, 92, 0, ['#d83a2a', '#ff7a5a', '#8a1a10']), () => { g.moveTo(70, -8); g.quadraticCurveTo(84, -8, 94, -1); g.quadraticCurveTo(84, 6, 70, 6); g.closePath(); }); // warhead
      g.fillStyle = '#e8c030'; g.fillRect(-10, -10, 6, 18); g.fillRect(30, -10, 6, 18); g.fillStyle = '#1a1a10'; for (let k = 0; k < 3; k++) { g.save(); g.beginPath(); g.rect(-10, -10, 6, 18); g.clip(); g.fillRect(-12, -10 + k * 7, 10, 3); g.restore(); }
      shape(DARK(-24, -12), () => MGH.rr(g, 2, -24, 22, 11, 3)); g.fillStyle = 'rgba(120,200,255,0.8)'; g.beginPath(); g.arc(22, -18.5, 3.5, 0, 7); g.fill(); // optic + lens
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(21, -19.5, 1.2, 0, 7); g.fill();
      shape(DARK(6, 20), () => { g.moveTo(-6, 7); g.lineTo(3, 7); g.lineTo(1, 20); g.lineTo(-8, 19); g.closePath(); }); // grip
      shape(DARK(6, 16), () => MGH.rr(g, 26, 7, 7, 10, 2), 1.4); // front grip
      shine(-36, -6, 58, -6, 0.35); glint(84, -3); return;
    }
    if (W.cls === 'gauntlet') { // armoured gauntlets: steel plates, coloured trim, studded knuckles
      for (const yy of [-8, 8]) {
        shape(STEEL(11), () => { g.save(); g.translate(0, yy); MGH.rr(g, -8, -10, 34, 20, 8); g.restore(); });
        g.save(); g.translate(0, yy); g.fillStyle = c0; g.fillRect(-8, -3, 12, 6); g.strokeStyle = OUT; g.lineWidth = 1.4; g.strokeRect(-8, -3, 12, 6);
        for (let k = 0; k < 3; k++) { g.fillStyle = lg(16, -8 + k * 6, 22, -4 + k * 6, ['#fff', '#8a96a4']); g.beginPath(); g.arc(21, -6 + k * 6, 2.6, 0, 7); g.fill(); }
        shine(-4, -7, 18, -7, 0.8); g.restore(); }
      gem(2, 0, 5); return;
    }
    if (W.cls === 'sword') { // steel blade with a fuller, gilded crossguard, wrapped grip and pommel
      grip(-12, 8, 8); pommel(-15, 5);
      shape(lg(0, -16, 0, 16, ['#fff3c0', c1, Char.shade(c1, -0.5)]), () => { g.moveTo(8, -3); g.quadraticCurveTo(10, -16, 6, -18); g.lineTo(14, -16); g.quadraticCurveTo(15, -6, 15, 0); g.quadraticCurveTo(15, 6, 14, 16); g.lineTo(6, 18); g.quadraticCurveTo(10, 16, 8, 3); g.closePath(); });
      gem(11.5, 0, 3.2);
      shape(STEEL(7), () => { g.moveTo(15, -6); g.lineTo(16 + L, -5.5); g.quadraticCurveTo(26 + L, -3, 34 + L, 0); g.quadraticCurveTo(26 + L, 3, 16 + L, 5.5); g.lineTo(15, 6); g.closePath(); });
      g.strokeStyle = 'rgba(70,80,96,0.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(18, 0); g.lineTo(L * 0.8 + 14, 0); g.stroke(); // fuller groove
      shine(18, -4, 18 + L, -3.6); g.strokeStyle = c0; g.globalAlpha = 0.5; g.lineWidth = 1.2; g.beginPath(); g.moveTo(18, 4.2); g.lineTo(16 + L, 3.8); g.stroke(); g.globalAlpha = 1;
      glint(26 + L * 0.7, -3); return;
    }
    if (W.cls === 'spear') { // ash pole, bound collars, a tassel and a leaf-shaped steel head
      pole(-14, L + 2, 6.5); band(L * 0.3, 5, 4.5); band(L * 0.62, 5, 4.5); band(L - 4, 7, 5);
      const fl = Math.sin(t * 9) * 3; g.fillStyle = c0; g.strokeStyle = OUT; g.lineWidth = 1.2; g.beginPath(); g.moveTo(L - 2, 3); g.quadraticCurveTo(L - 12, 14 + fl, L - 22, 18 + fl); g.lineTo(L - 16, 12 + fl * 0.5); g.quadraticCurveTo(L - 8, 9, L - 2, 5); g.closePath(); g.fill(); g.stroke();
      shape(STEEL(10), () => { g.moveTo(L + 2, -4); g.quadraticCurveTo(L + 14, -12, L + 40, 0); g.quadraticCurveTo(L + 14, 12, L + 2, 4); g.closePath(); });
      g.strokeStyle = 'rgba(70,80,96,0.6)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(L + 4, 0); g.lineTo(L + 36, 0); g.stroke(); shine(L + 6, -2.5, L + 30, -1.5); glint(L + 28, -2); return;
    }
    if (W.cls === 'hammer') { // war hammer: wooden haft, forged steel head with coloured bands and a spike
      pole(-12, L * 0.5 + 6, 8); grip(-12, 10, 9);
      const hx = L * 0.45;
      shape(STEEL(26), () => MGH.rr(g, hx, -25, 40, 50, 6));
      shape(lg(0, -30, 0, 30, ['#c8d0da', '#5c6674']), () => { g.moveTo(hx - 2, -25); g.lineTo(hx + 42, -25); g.lineTo(hx + 38, -30); g.lineTo(hx + 2, -30); g.closePath(); g.moveTo(hx - 2, 25); g.lineTo(hx + 42, 25); g.lineTo(hx + 38, 30); g.lineTo(hx + 2, 30); g.closePath(); }, 1.6);
      for (const bx of [hx + 4, hx + 30]) { shape(lg(0, -25, 0, 25, ['#fff', c0, Char.shade(c0, -0.45)]), () => g.rect(bx, -25, 6, 50), 1.5); }
      shape(STEEL(6), () => { g.moveTo(hx + 18, -30); g.lineTo(hx + 20, -44); g.lineTo(hx + 22, -30); g.closePath(); }, 1.5);
      gem(hx + 20, 0, 6); shine(hx + 12, -20, hx + 12, 20, 0.7); glint(hx + 36, -18); return;
    }
    if (W.cls === 'scythe') { // long snath with a curved steel blade and a coloured ferrule
      pole(-14, L + 6, 6); grip(-14, 6, 7.5); band(L - 8, 12, 5);
      shape(lg(L, -56, L - 30, -2, ['#ffffff', '#cfd6de', '#7a8492', '#3a4250']), () => { g.moveTo(L + 4, -3); g.quadraticCurveTo(L + 18, -48, L - 48, -56); g.quadraticCurveTo(L - 6, -36, L - 4, -3); g.closePath(); });
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(L - 42, -53); g.quadraticCurveTo(L + 10, -44, L + 2, -10); g.stroke();
      g.strokeStyle = c0; g.globalAlpha = 0.55; g.lineWidth = 2; g.beginPath(); g.moveTo(L - 30, -46); g.quadraticCurveTo(L - 4, -34, L - 2, -8); g.stroke(); g.globalAlpha = 1; glint(L - 30, -50); return;
    }
    if (W.cls === 'axe') { // bearded battle axe: wrapped haft, forged head with a bright bevelled edge
      pole(-12, L * 0.75, 7.5); grip(-12, 8, 8.5); const h = L * 0.55;
      shape(STEEL(36), () => { g.moveTo(h - 4, -9); g.quadraticCurveTo(h + 18, -40, h + 42, -30); g.quadraticCurveTo(h + 54, 0, h + 42, 30); g.quadraticCurveTo(h + 18, 40, h - 4, 9); g.closePath(); });
      shape(lg(h + 30, 0, h + 52, 0, ['rgba(255,255,255,0)', '#ffffff']), () => { g.moveTo(h + 38, -28); g.quadraticCurveTo(h + 50, 0, h + 38, 28); g.quadraticCurveTo(h + 52, 0, h + 42, -30); g.closePath(); }, 0);
      shape(lg(0, -8, 0, 8, ['#fff', c0, Char.shade(c0, -0.45)]), () => MGH.rr(g, h - 6, -9, 14, 18, 3), 1.6);
      shape(STEEL(6), () => { g.moveTo(h - 6, -5); g.lineTo(h - 22, 0); g.lineTo(h - 6, 5); g.closePath(); }, 1.6);
      gem(h + 1, 0, 3.5); glint(h + 44, -18); return;
    }
    if (W.cls === 'staff') { // carved staff with metal caps and a glowing crystal orb in a claw setting
      const pulse = 0.55 + Math.sin(t * 6) * 0.15;
      pole(-14, L, 6.5); band(-14, 6, 4.5); band(L * 0.45, 5, 4);
      g.strokeStyle = c0; g.globalAlpha = 0.7; g.lineWidth = 1.8; g.beginPath(); for (let x = 0; x < L * 0.42; x += 2) g.lineTo(x, Math.sin(x * 0.4) * 3); g.stroke(); g.globalAlpha = 1;
      shape(lg(0, -14, 0, 14, ['#fff3c0', c1, Char.shade(c1, -0.5)]), () => { g.moveTo(L - 4, -4); g.quadraticCurveTo(L + 2, -16, L + 12, -14); g.lineTo(L + 8, -9); g.quadraticCurveTo(L + 4, -9, L + 2, 0); g.quadraticCurveTo(L + 4, 9, L + 8, 9); g.lineTo(L + 12, 14); g.quadraticCurveTo(L + 2, 16, L - 4, 4); g.closePath(); }, 1.6);
      MGH.glow(g, L + 11, 0, 30, c0 + 'cc', pulse + 0.2);
      const og = g.createRadialGradient(L + 7, -4, 1, L + 11, 0, 11); og.addColorStop(0, '#ffffff'); og.addColorStop(0.45, c0); og.addColorStop(1, Char.shade(c0, -0.5)); shape(og, () => g.arc(L + 11, 0, 10.5, 0, 7), 1.8);
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(L + 7.5, -4.5, 3.4, 2.2, -0.6, 0, 7); g.fill();
      for (let k = 0; k < 3; k++) { const a = t * 4 + k * 2.1; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(L + 11 + Math.cos(a) * 18, Math.sin(a) * 18, 1.8, 0, 7); g.fill(); }
    }
  };
  // power-up icons, drawn (no emoji): heart, flame, winged boot, shield, star, crossed blades
  const ICON = (g, k, x, y, s, t) => {
    const lg = (x0, y0, x1, y1, st) => { const gr = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => gr.addColorStop(i / (st.length - 1), c)); return gr; };
    const ink = (fill, lw = 2) => { g.fillStyle = fill; g.fill(); g.strokeStyle = 'rgba(20,10,30,0.85)'; g.lineWidth = lw; g.stroke(); };
    g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
    if (k === 'heal') { const b = 1 + Math.sin(t * 6) * 0.06; g.scale(b, b); g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-22, -2, -14, -20, 0, -9); g.bezierCurveTo(14, -20, 22, -2, 0, 12); ink(lg(0, -16, 0, 12, ['#ff9ab0', '#ff3a5a', '#b0102e']));
      g.fillStyle = '#fff'; g.fillRect(-2.5, -7, 5, 12); g.fillRect(-6, -3.5, 12, 5); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-8, -8, 4, 2.5, -0.6, 0, 7); g.fill(); }
    else if (k === 'power') { for (let q = 0; q < 3; q++) { const f = Math.sin(t * 14 + q * 2) * 2; g.beginPath(); g.moveTo(-10 + q * 2, 12); g.quadraticCurveTo(-16 + q * 3, -2, -4 + q * 4 + f, -16 + q * 5); g.quadraticCurveTo(0 + q * 2, -4, 4 - q, -10 + q * 4); g.quadraticCurveTo(14 - q * 2, 0, 10 - q * 2, 12); g.closePath();
        ink(q === 0 ? lg(0, -16, 0, 12, ['#ffe680', '#ff8a2a', '#e8321a']) : q === 1 ? lg(0, -10, 0, 12, ['#fff6c0', '#ffc040']) : '#fffbe8', q === 0 ? 2 : 0); } }
    else if (k === 'speed') { g.beginPath(); g.moveTo(-8, -12); g.lineTo(4, -12); g.lineTo(4, 2); g.quadraticCurveTo(16, 2, 16, 9); g.lineTo(16, 12); g.lineTo(-10, 12); g.lineTo(-10, 6); g.closePath(); ink(lg(0, -12, 0, 12, ['#b0ff9a', '#4ad83a', '#1e8a1a']));
      g.fillStyle = '#ffffff'; g.fillRect(-10, 8, 26, 2.5); g.beginPath(); g.moveTo(-8, -8); g.quadraticCurveTo(-22, -16, -20, -2); g.quadraticCurveTo(-14, -6, -8, -2); g.closePath(); ink('#ffffff', 1.5);
      for (let q = 0; q < 3; q++) { g.strokeStyle = `rgba(255,255,255,${0.9 - q * 0.25})`; g.lineWidth = 2; const o = (t * 40 + q * 6) % 18; g.beginPath(); g.moveTo(-14 - o, -2 + q * 5); g.lineTo(-24 - o, -2 + q * 5); g.stroke(); } }
    else if (k === 'shield') { g.beginPath(); g.moveTo(0, -15); g.quadraticCurveTo(10, -10, 14, -11); g.quadraticCurveTo(14, 6, 0, 15); g.quadraticCurveTo(-14, 6, -14, -11); g.quadraticCurveTo(-10, -10, 0, -15); g.closePath(); ink(lg(-14, -15, 14, 15, ['#e8f8ff', '#5ab8ff', '#1a5ab0']));
      g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(6, -7, 9, -8); g.quadraticCurveTo(9, 4, 0, 10); g.closePath(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -13); g.lineTo(0, 13); g.stroke(); }
    else if (k === 'star') { g.rotate(Math.sin(t * 3) * 0.15); g.beginPath(); for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * Math.PI / 5, r = q % 2 ? 7 : 16; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); ink(lg(0, -16, 0, 14, ['#fffbe0', '#ffd34d', '#e8961a']));
      g.fillStyle = '#5a3a10'; g.beginPath(); g.ellipse(-3.5, -1, 1.4, 2.4, 0, 0, 7); g.ellipse(3.5, -1, 1.4, 2.4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(-5, -7, 3, 1.6, -0.5, 0, 7); g.fill(); }
    else if (k === 'giant') { g.beginPath(); g.moveTo(0, -16); g.lineTo(12, -2); g.lineTo(5, -2); g.lineTo(5, 14); g.lineTo(-5, 14); g.lineTo(-5, -2); g.lineTo(-12, -2); g.closePath(); ink(lg(0, -16, 0, 14, ['#ffe8c0', '#d8a060', '#8a5a2a'])); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-3, 0, 2, 12); }
    else if (k === 'ghost') { const w = Math.sin(t * 6) * 1.5; g.beginPath(); g.moveTo(-12, 13); g.lineTo(-12, -3); g.quadraticCurveTo(-12, -16, 0, -16); g.quadraticCurveTo(12, -16, 12, -3); g.lineTo(12, 13); for (let q = 0; q < 4; q++) g.quadraticCurveTo(9 - q * 6, 8 + w, 6 - q * 6, 13); g.closePath(); ink(lg(0, -16, 0, 13, ['#ffffff', '#dfe8f4', '#a8b8cc']));
      g.fillStyle = '#2a2a3a'; g.beginPath(); g.ellipse(-4.5, -4, 2.2, 3.2, 0, 0, 7); g.ellipse(4.5, -4, 2.2, 3.2, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 3, 2.5, 1.8, 0, 0, 7); g.fill(); }
    else if (k === 'feather') { g.rotate(-0.6); g.beginPath(); g.moveTo(0, -17); g.quadraticCurveTo(10, -6, 4, 12); g.lineTo(-4, 12); g.quadraticCurveTo(-10, -6, 0, -17); g.closePath(); ink(lg(-8, 0, 8, 0, ['#ffffff', '#e8f0ff', '#b8c8e8']));
      g.strokeStyle = '#8a9ab8'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -14); g.lineTo(0, 17); g.stroke(); for (let q = 0; q < 4; q++) { g.beginPath(); g.moveTo(0, -8 + q * 5); g.lineTo(5, -11 + q * 5); g.moveTo(0, -8 + q * 5); g.lineTo(-5, -11 + q * 5); g.stroke(); } }
    else if (k === 'thorns') { g.beginPath(); for (let q = 0; q < 16; q++) { const a = q * Math.PI / 8 + t * 0.5, r = q % 2 ? 9 : 16; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); ink(lg(0, -16, 0, 16, ['#c8ff9a', '#4ab83a', '#1e6a1a'])); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(-3, -3, 3, 0, 7); g.fill(); }
    else if (k === 'frost') { g.strokeStyle = '#ffffff'; g.lineWidth = 4.5; for (let q = 0; q < 3; q++) { g.save(); g.rotate(q * Math.PI / 3 + t * 0.4); g.beginPath(); g.moveTo(0, -16); g.lineTo(0, 16); g.moveTo(-5, -11); g.lineTo(0, -7); g.lineTo(5, -11); g.moveTo(-5, 11); g.lineTo(0, 7); g.lineTo(5, 11); g.stroke(); g.restore(); }
      g.strokeStyle = '#5ab8ff'; g.lineWidth = 2; for (let q = 0; q < 3; q++) { g.save(); g.rotate(q * Math.PI / 3 + t * 0.4); g.beginPath(); g.moveTo(0, -16); g.lineTo(0, 16); g.stroke(); g.restore(); } }
    else if (k === 'vamp') { g.beginPath(); g.moveTo(0, -16); g.quadraticCurveTo(12, 0, 10, 6); g.quadraticCurveTo(8, 15, 0, 15); g.quadraticCurveTo(-8, 15, -10, 6); g.quadraticCurveTo(-12, 0, 0, -16); g.closePath(); ink(lg(0, -16, 0, 15, ['#ff8a9a', '#d0243e', '#6a0a1e']));
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-6, -1); g.lineTo(-3, 9); g.lineTo(-1, -1); g.closePath(); g.moveTo(6, -1); g.lineTo(3, 9); g.lineTo(1, -1); g.closePath(); g.fill(); }
    else if (k === 'mystery') { g.rotate(Math.sin(t * 2) * 0.15); g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = 'rgba(40,10,60,0.9)'; g.strokeText('?', 0, 1); g.fillStyle = `hsl(${(t * 140) % 360},90%,75%)`; g.fillText('?', 0, 1); }
    else if (k === 'weapon') { for (const sd of [-1, 1]) { g.save(); g.rotate(sd * 0.75); g.beginPath(); g.moveTo(-2.5, -18); g.lineTo(0, -21); g.lineTo(2.5, -18); g.lineTo(2.5, 6); g.lineTo(-2.5, 6); g.closePath(); ink(lg(-3, 0, 3, 0, ['#ffffff', '#b8c4d0', '#6a7684']), 1.5);
        g.fillStyle = '#ffd34d'; g.fillRect(-7, 6, 14, 3); g.strokeStyle = 'rgba(20,10,30,0.85)'; g.lineWidth = 1.2; g.strokeRect(-7, 6, 14, 3); g.fillStyle = '#6a3a1a'; g.fillRect(-1.8, 9, 3.6, 8); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(0, 18.5, 2.4, 0, 7); g.fill(); g.restore(); } }
    g.restore();
  };
  // a glossy floating power-up orb around an icon
  const ORB = (g, k, x, y, col, t, r = 24) => {
    MGH.glow(g, x, y, r * 2.4, col + '66');
    g.save(); g.translate(x, y);
    g.strokeStyle = col; g.globalAlpha = 0.7; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 0, r * 1.35, r * 0.45, Math.sin(t * 1.3) * 0.3, t * 3, t * 3 + 4.4); g.stroke(); g.globalAlpha = 1;
    const gr = g.createRadialGradient(-r * 0.35, -r * 0.4, 2, 0, 0, r); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.35, col + 'cc'); gr.addColorStop(1, Char.shade(col, -0.45));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.arc(0, 0, r * 0.78, 0, 7); g.fill();
    g.restore();
    ICON(g, k, x, y, r / 24 * 0.95, t);
    g.save(); g.translate(x, y); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(-r * 0.42, -r * 0.5, r * 0.28, r * 0.14, -0.6, 0, 7); g.fill(); g.restore();
    for (let q = 0; q < 3; q++) { const a = t * 2 + q * 2.1, rr = r * 1.25; const sx = x + Math.cos(a) * rr, sy = y + Math.sin(a) * rr * 0.4; const sz = 2 + Math.sin(t * 8 + q) * 1.2; g.fillStyle = '#ffffff'; g.beginPath(); for (let j = 0; j < 8; j++) { const b = j * Math.PI / 4, l = j % 2 ? sz * 0.35 : sz * 1.6; g.lineTo(sx + Math.cos(b) * l, sy + Math.sin(b) * l); } g.fill(); }
  };
  const SPNAME = { crescent: 'Crescent Slash', lunge: 'Piercing Lunge', barrage: 'Fist Barrage', quake: 'Quake Smash', reap: 'Reaper Spin', volley: 'Triple Volley', boomer: 'Boomerang Throw', pillar: 'Eruption', spray: 'FULL AUTO!', bigrocket: 'MEGA ROCKET!' };
  const HAZ_ALL = ['meteor', 'lightning', 'gale', 'crystal'];
  const HAZNAME = { meteor: '☄️ METEOR SHOWER', lightning: '⚡ LIGHTNING STORM', gale: '🌪️ SKY GALE', crystal: '💎 CRYSTAL RAIN' };
  const S_ = (x, y, d, op, mi) => ({ x, y, d, o: !!op, m: !!mi });
  // each hero's signature shot gets a body animation that fits it: wind-up pose → release pose
  const SIGSTYLE = { 0: 'push', 1: 'push', 2: 'push', 3: 'throw', 4: 'throw', 5: 'summon', 6: 'throw', 7: 'slam', 8: 'point', 9: 'point', 10: 'push', 11: 'throw', 12: 'point', 13: 'throw', 14: 'throw',
    15: 'push', 16: 'push', 17: 'throw', 18: 'push', 19: 'dash', 20: 'push', 21: 'throw', 22: 'push', 23: 'summon', 24: 'throw', 25: 'slam', 26: 'dash', 27: 'push', 28: 'point', 29: 'point', 30: 'throw', 31: 'point', 32: 'summon', 33: 'point', 34: 'throw', 35: 'push' };
  const STYLE = {
    throw:  { w: [S_(0.95, -1.95, -60), S_(-1.0, -0.45, 180)], r: [S_(-1.85, -0.55, 170, 1), S_(0.65, 0.1, 150)], mw: 'effort', mr: 'angry' },
    push:   { w: [S_(-0.25, -0.35, 175), S_(-0.15, -0.6, 175)], r: [S_(-1.95, -0.4, 180, 1, 1), S_(-1.8, -0.8, 180, 1, 1)], mw: 'effort', mr: 'determined' },
    point:  { w: [S_(0.55, -0.95, -120), S_(-0.6, -0.2, 180)], r: [S_(-2.05, -0.6, 180, 1), S_(0.6, 0.05, 150)], mw: 'determined', mr: 'smug' },
    summon: { w: [S_(-0.6, -1.5, -100, 1, 1), S_(0.6, -1.5, -80, 1, 1)], r: [S_(-1.15, -2.65, -100, 1, 1), S_(1.0, -2.65, -80, 1, 1)], mw: 'effort', mr: 'cheer' },
    slam:   { w: [S_(-0.7, -2.3, -95), S_(0.55, -2.3, -85)], r: [S_(-1.3, 0.75, 110, 1), S_(-0.5, 0.8, 100, 1)], mw: 'effort', mr: 'angry' },
    dash:   { w: [S_(-0.4, -0.3, 175), S_(0.8, -0.2, 40)], r: [S_(-2.0, -0.35, 180, 1), S_(1.1, -0.25, 20, 1)], mw: 'determined', mr: 'angry' },
  };
  // weapon swings: heavy weapons chop overhead, polearms thrust, blades slash
  const WSWING = {
    heavy:  { w: [S_(0.45, -1.85, -70), S_(0.2, -1.75, -70)], r: [S_(-1.65, 0.15, 170), S_(-1.3, 0.05, 170)] },
    thrust: { w: [S_(0.55, -0.3, 180), S_(-0.2, -0.3, 180)], r: [S_(-2.05, -0.3, 180), S_(-1.25, -0.3, 180)] },
    blade:  { w: [S_(0.2, -0.2, 175), S_(-0.9, -0.15, 180)], r: [S_(-1.75, -0.28, 180), S_(0.7, 0.0, 160)] },
  };
  const WSTY = { hammer: 'heavy', axe: 'heavy', scythe: 'heavy', spear: 'thrust', staff: 'thrust', sword: 'blade', gauntlet: 'blade' };
  // every hero's own unarmed strike (tap B): a body move archetype + a hero-specific effect
  const ARCH = {
    punch:    { st: 0.06, act: 0.1, end: 0.16, fx: 54, fy: 46, w: 90, h: 52, dmg: 8.5, base: 290, grow: 9.6, ang: 40, lunge: 180, pw: [S_(0.2, -0.2, 175), S_(-0.9, -0.15, 180)], pr: [S_(-1.9, -0.3, 180), S_(0.7, 0, 160)], arc: [-0.35, 0.35] },
    uppercut: { st: 0.08, act: 0.1, end: 0.2, fx: 40, fy: 70, w: 80, h: 92, dmg: 8, base: 300, grow: 9.2, ang: 82, lunge: 90, pw: [S_(-0.5, 0.6, 110), S_(0.7, 0, 160)], pr: [S_(-1.05, -2.35, -80), S_(0.7, 0.1, 150)], arc: [0.9, -1.6], feetR: [{ x: 0.3, lift: 0, tip: 0 }, { x: -0.4, lift: 0.3, tip: 0.35 }] },
    hook:     { st: 0.09, act: 0.11, end: 0.18, fx: 50, fy: 50, w: 100, h: 60, dmg: 9.5, base: 285, grow: 10, ang: 35, lunge: 120, pw: [S_(1.0, -0.6, 140), S_(-0.6, -0.1, 180)], pr: [S_(-1.7, -0.7, -160), S_(0.6, 0, 160)], arc: [-2.3, 0.2] },
    palm:     { st: 0.07, act: 0.09, end: 0.2, fx: 50, fy: 46, w: 84, h: 66, dmg: 6, base: 380, grow: 8.5, ang: 28, lunge: 100, pw: [S_(0.1, -0.45, 175, 1, 1), S_(0.4, -0.3, 175, 1, 1)], pr: [S_(-1.95, -0.55, 180, 1, 1), S_(-1.75, -0.2, 180, 1, 1)], arc: [-0.6, 0.6] },
    kick:     { st: 0.08, act: 0.11, end: 0.2, fx: 64, fy: 24, w: 108, h: 46, dmg: 9, base: 295, grow: 9.8, ang: 48, lunge: 140, pw: [S_(-0.6, -0.7, -130, 1, 1), S_(0.85, -0.55, -50, 1, 1)], pr: [S_(-0.2, -1.0, -130, 1, 1), S_(1.2, -0.8, -40, 1, 1)], arc: [0.1, 1.2], feetW: [{ x: 0.3, lift: 0, tip: 0 }, { x: -0.35, lift: 0.5, tip: 0.6 }], feetR: [{ x: 0.4, lift: 0, tip: -0.1 }, { x: -1.3, lift: 0.95, tip: 1.25 }] },
    spin:     { st: 0.07, act: 0.16, end: 0.2, fx: 0, fy: 46, w: 180, h: 72, dmg: 7.5, base: 280, grow: 9, ang: 45, lunge: 60, both: true, pw: [S_(0.6, -0.4, 170), S_(-0.6, -0.4, 170)], pr: [S_(-2.0, -0.5, 180, 1), S_(1.9, -0.5, 0, 1)], arc: [-3.1, 3.1] },
    elbow:    { st: 0.03, act: 0.08, end: 0.12, fx: 40, fy: 50, w: 72, h: 52, dmg: 6.5, base: 260, grow: 8.5, ang: 50, lunge: 220, pw: [S_(-0.2, -0.6, -150), S_(0.6, 0, 160)], pr: [S_(-1.25, -0.85, -170), S_(0.75, 0, 160)], arc: [-0.6, 0.2] },
    smash:    { st: 0.14, act: 0.1, end: 0.26, fx: 50, fy: 40, w: 98, h: 82, dmg: 12, base: 320, grow: 11.5, ang: 60, lunge: 60, pw: [S_(-0.4, -2.45, -95, 1, 1), S_(0.4, -2.45, -85, 1, 1)], pr: [S_(-1.55, 0.45, 120, 1, 1), S_(-1.1, 0.55, 110, 1, 1)], arc: [-1.6, 1.0] },
    claw:     { st: 0.06, act: 0.16, end: 0.18, fx: 52, fy: 46, w: 96, h: 68, dmg: 4.5, base: 230, grow: 7, ang: 38, lunge: 160, multi: true, pw: [S_(0.5, -1.35, -120, 1), S_(-0.2, -1.05, -100, 1)], pr: [S_(-1.75, 0.45, 140, 1), S_(-1.25, 0.55, 130, 1)], arc: [-1.5, 1.0] },
    headbutt: { st: 0.1, act: 0.08, end: 0.22, fx: 34, fy: 60, w: 72, h: 52, dmg: 9, base: 270, grow: 9, ang: 40, lunge: 260, lean: true, pw: [S_(0.6, 0.2, 170), S_(1.0, 0.1, 160)], pr: [S_(0.95, 0.35, 170), S_(1.25, 0.25, 160)], arc: [-0.4, 0.3] },
    chop:     { st: 0.09, act: 0.1, end: 0.2, fx: 50, fy: 56, w: 88, h: 72, dmg: 9, base: 280, grow: 9.5, ang: -35, lunge: 100, pw: [S_(0.1, -2.05, -80), S_(0.7, 0, 160)], pr: [S_(-1.65, 0.3, 140), S_(0.7, 0.1, 150)], arc: [-1.5, 0.7] },
    tackle:   { st: 0.1, act: 0.14, end: 0.22, fx: 40, fy: 46, w: 82, h: 72, dmg: 9, base: 310, grow: 10, ang: 35, lunge: 620, lean: true, pw: [S_(-0.3, -0.4, -150, 1, 1), S_(0.5, -0.3, -30, 1, 1)], pr: [S_(-0.95, -0.7, -160, 1, 1), S_(-0.55, -0.4, -170, 1, 1)], arc: [-0.4, 0.4] },
  };
  const HSTRIKE = [
    ['Gust Palm', 'palm', 'gust'], ['Splash Jab', 'punch', 'wet'], ['Blaze Punch', 'punch', 'burn'], ['Rock Fist', 'smash', 'heavy'], ['Smoke Swirl', 'spin', 'stun'],
    ['Drizzle Chop', 'chop', 'wet'], ['Flint Headbutt', 'headbutt', 'heavy'], ['Petal Kick', 'kick', 'petal'], ['Frost Palm', 'palm', 'freeze'], ['Shock Jab', 'punch', 'shock'],
    ['Sand Sweep', 'kick', 'stun'], ['Magma Hammerfist', 'smash', 'burn'], ['Flash Uppercut', 'uppercut', 'stun'], ['Shadow Claw', 'claw', 'drain'], ['Iron Elbow', 'elbow', 'heavy'],
    ['Gravity Grab', 'palm', 'pull'], ['Sonic Clap', 'palm', 'stun'], ['Venom Claw', 'claw', 'poison'], ['Magnet Hook', 'hook', 'pull'], ['Spook Swipe', 'claw', 'freeze'],
    ['Tick-Tock Kick', 'kick', 'freeze'], ['Ink Slap', 'hook', 'stun'], ['Bubble Bop', 'headbutt', 'gust'], ['Comet Uppercut', 'uppercut', 'heavy'], ['Sugar Rush', 'tackle', 'petal'],
    ['Thorn Lash', 'chop', 'poison'], ['Piston Punch', 'punch', 'heavy'], ['Paper Twirl', 'spin', 'wet'], ['Neon Kick', 'kick', 'shock'], ['Stinger Jab', 'elbow', 'poison'],
    ['Takedown Tackle', 'tackle', 'stun'], ['Vampire Bite', 'headbutt', 'drain'], ['Divine Smite', 'smash', 'shock'],
    ['Trench Chop', 'chop', 'stun'], ['Mosh Headbutt', 'headbutt', 'heavy'], ['Scepter Smack', 'smash', 'stun'],
  ];
  const STRIKE = h => { const [name, a, fx] = HSTRIKE[h] || HSTRIKE[0], B = ARCH[a]; let dmg = B.dmg, base = B.base, ang = B.ang;
    if (fx === 'heavy') { dmg += 1.5; base += 30; } if (fx === 'gust') base += 50; if (fx === 'wet' || fx === 'petal') dmg += 0.8;
    return Object.assign({}, B, { name, arch: a, eff: fx, hit: H(dmg, base, B.grow, ang), armor: a === 'smash' && fx === 'heavy' }); };
  const FXCOL = { burn: ['#ffe680', '#ff8a3d', '#ff3d1f'], freeze: ['#e8f8ff', '#8fd8ff', '#ffffff'], shock: ['#fff6a0', '#ffe03a', '#ffffff'], poison: ['#c8ff6a', '#5aaa1a', '#2a5a10'], drain: ['#ff4a6a', '#8a1030', '#ffffff'], pull: ['#c8a8ff', '#ff6a7a', '#6a9aff'], stun: ['#ffffff', '#fff1a8', '#c8c8ff'], gust: ['#ffffff', '#dff4ff'], heavy: ['#d9c7a8', '#a88a6a', '#ffffff'], wet: ['#bfe6ff', '#5fb8ff', '#ffffff'], petal: ['#ff9ac8', '#ffe0f0', '#7ccf4a'] };
  // every newer hero's own recovery (up + B) and down move (down + B); the four originals keep their clan moves
  const UPA = { cyclone: { st: 0.05, act: 0.32, end: 0.18 }, burstjump: { st: 0.08, act: 0.26, end: 0.18 }, column: { st: 0.06, act: 0.34, end: 0.18 }, dash: { st: 0.07, act: 0.24, end: 0.2 },
    flap: { st: 0.04, act: 0.46, end: 0.16 }, rise: { st: 0.05, act: 0.3, end: 0.2 }, blink: { st: 0.16, act: 0.08, end: 0.22 }, rocket: { st: 0.08, act: 0.44, end: 0.18 }, spring: { st: 0.13, act: 0.24, end: 0.18 }, hook: { st: 0.08, act: 0.3, end: 0.18 } };
  const DNA = { meteor: { st: 0.08, act: 0.7, end: 0.16, cd: 0.8 }, shield: { st: 0.03, act: 0.55, end: 0.25, cd: 2.2 }, eruption: { st: 0.16, act: 0.12, end: 0.24, cd: 1.0 }, quake: { st: 0.16, act: 0.14, end: 0.3, cd: 1.0 },
    trap: { st: 0.12, act: 0.06, end: 0.22, cd: 2.4 }, spikes: { st: 0.12, act: 0.3, end: 0.2, cd: 1.1 }, stomp: { st: 0.06, act: 0.7, end: 0.16, cd: 0.9 }, cloud: { st: 0.12, act: 0.06, end: 0.24, cd: 2.6 },
    ring: { st: 0.14, act: 0.12, end: 0.26, cd: 1.1 }, counter: { st: 0.02, act: 0.5, end: 0.25, cd: 2.0 }, drill: { st: 0.08, act: 0.5, end: 0.18, cd: 0.9 } };
  const HMOVES = { 4: ['blink', 'Smoke Step', 'cloud', 'Smog Cloud'], 5: ['column', 'Rain Spout', 'ring', 'Downpour'], 6: ['spring', 'Rock Spring', 'quake', 'Rockslide'], 7: ['flap', 'Petal Flutter', 'spikes', 'Bramble Bloom'],
    8: ['rise', 'Ice Uppercut', 'trap', 'Frost Mine'], 9: ['blink', 'Bolt Blink', 'meteor', 'Thunder Drop'], 10: ['cyclone', 'Dust Devil', 'quake', 'Sandslide'], 11: ['burstjump', 'Magma Leap', 'eruption', 'Lava Geyser'],
    12: ['dash', 'Light Dash', 'ring', 'Flash Nova'], 13: ['blink', 'Shadow Warp', 'counter', 'Night Parry'], 14: ['rocket', 'Jet Pack', 'drill', 'Drill Dive'], 15: ['spring', 'Anti-Grav Hop', 'meteor', 'Gravity Slam'],
    16: ['rise', 'Sonic Rise', 'ring', 'Bass Drop'], 17: ['dash', 'Venom Leap', 'cloud', 'Poison Puddle'], 18: ['hook', 'Magnet Pull', 'stomp', 'Polarity Stomp'], 19: ['flap', 'Ghost Float', 'counter', 'Spooky Swap'],
    20: ['spring', 'Mainspring', 'trap', 'Time Bomb'], 21: ['column', 'Ink Spout', 'spikes', 'Ink Splash'], 22: ['flap', 'Bubble Float', 'shield', 'Bubble Guard'], 23: ['rocket', 'Comet Rise', 'meteor', 'Meteor Strike'],
    24: ['spring', 'Gumdrop Bounce', 'stomp', 'Sugar Stomp'], 25: ['hook', 'Vine Swing', 'spikes', 'Thorn Patch'], 26: ['rocket', 'Steam Jet', 'quake', 'Piston Pound'], 27: ['cyclone', 'Paper Whirl', 'shield', 'Fold Shield'],
    28: ['dash', 'Neon Streak', 'drill', 'Laser Dive'], 29: ['flap', 'Bee Buzz', 'drill', 'Stinger Dive'], 30: ['hook', 'Grapple Hook', 'trap', 'Land Mine'], 31: ['blink', 'Bat Form', 'drill', 'Fang Dive'], 32: ['rise', 'Sky Ascent', 'eruption', 'Thunder Pillar'],
    33: ['dash', 'Shadow Slip', 'cloud', 'Smoke Screen'], 34: ['burstjump', 'Crowd Surf', 'stomp', 'Stage Dive'], 35: ['flap', 'Falcon Glide', 'quake', 'Pyramid Stomp'] };
  const ease = q => q * q * (3 - 2 * q);
  const LH = (A, B, q) => ({ n: { x: A[0].x + (B[0].x - A[0].x) * q, y: A[0].y + (B[0].y - A[0].y) * q, d: A[0].d + (B[0].d - A[0].d) * q, o: q > 0.5 ? B[0].o : A[0].o, m: q > 0.5 ? B[0].m : A[0].m },
    f: { x: A[1].x + (B[1].x - A[1].x) * q, y: A[1].y + (B[1].y - A[1].y) * q, d: A[1].d + (B[1].d - A[1].d) * q, o: q > 0.5 ? B[1].o : A[1].o, m: q > 0.5 ? B[1].m : A[1].m } });
  const REST = [S_(-1.0, 0.3, 175), S_(0.85, 0.25, 150)];
  // wind-up (0 → st) eases into the wind-up pose, snaps to the release pose, then settles back
  const PH = (mv, T, Wp, Rp) => { const st = Math.max(0.01, mv.st), act = Math.max(0.01, mv.act), end = Math.max(0.01, mv.end || 0.2);
    if (T < st) return LH(REST, Wp, ease(T / st)); if (T < st + act) return LH(Wp, Rp, ease((T - st) / act)); return LH(Rp, REST, ease(clamp((T - st - act) / end, 0, 1)) * 0.6); };

  function defArena(A) {
  const W = A.w || 1600, STAGE = A.stage, SOFT = A.soft, BLAST = A.blast, SPAWN = A.spawn, HAZ = A.id === 'brawl' ? (A.haz || HAZ_ALL) : [];
  const game = {
    id: A.id, name: A.name, type: 'Brawl', controls: 'Move + A & B buttons', dur: 210, finale: true, A,
    how: (A.how ? '⚔️ WEAPONS drop in — touch one to grab YOUR hero\'s own weapon: B swings it, hold B for its special, Y throws it away. Every hero has their OWN strike, special, up move, down move and unique weapon (Rook packs a machine gun, Rivet a rocket launcher) and their OWN power-up: grab a ? orb to unleash yours! ' + A.how : '') || '⚔️ WEAPONS drop in — touch one to grab YOUR hero\'s own weapon: B swings it, hold B for its special, Y throws it away. Every hero has their OWN unique weapon (Rook packs a machine gun, Rivet a rocket launcher) and their OWN power-up: grab a ? orb to unleash yours! The ultimate brawl! Move, A = jump (tap for a short hop, jump again in the air). B = your clan power: TAP for a strike, HOLD and release for a charged shot, UP+B to fly back to the arena, DOWN+B for a slam. Hold DOWN on the main stage to brace. Damage % makes you fly further — get knocked out of the arena and you lose one of your 6 lives. Watch out for meteors, lightning, gales and crystal rain!',
    wins: 'Last fighter standing (or most lives when time runs out).',
    init(m, S) {
      S.f = m.players.map((p, i) => this.spawn({ i, el: EL_BASE[p.el.id], hero: p.el.id, lives: A.lives || 6, pct: 0, place: 0, kos: 0 }, i, true));
      SOFT.forEach(p => { p.offT = 0; }); S.sw = (A.switches || []).map(w => Object.assign({ cd: 2, glow: 0, pull: 0 }, w)); S.traps = [];
      S.proj = []; S.areas = []; S.pillars = []; S.parts = []; S.warn = []; S.texts = [];
      S.cam = { x: 800, y: 470, z: 0.95 }; S.shake = 0; S.flash = 0; S.slow = 0; S.endT = -1;
      S.haz = null; S.hazNext = 24; S.hazLast = ''; S.banner = null; S.elimOrder = 0; S.wind = 0; S.hitstopG = 0;
    },
    spawn(f, i, first) {
      const sp = first ? SPAWN[i] : { x: (A.mid || 800) + (i - 1.5) * 95, y: A.respawnY || 190 };
      Object.assign(f, {
        x: sp.x, y: sp.y, vx: 0, vy: 0, face: sp.x < 800 ? 1 : -1, ground: first ? 'stage' : 'respawn', jumps: CLS[f.el].jumps, upUsed: false, helpless: false,
        state: 'idle', st: 0, mv: null, mvT: 0, hits: new Set(), wpn: null, lunge: 0, reap: 0, barr: 0, charge: 0, bHeld: false, inv: first ? 0 : 2.2, hs: 0, hitstun: 0, kb: 0,
        shield: 0, cdProj: 0, cdDown: 0, brace: 0, braceCd: 0, drop: 0, pct: first ? 0 : 0, moodT: 0, mood: null, hurtFlash: 0, lastBy: -1, lastByT: 0,
        respawnPlat: first ? 0 : 3, shortHop: 0, dead: 0, spin: 0, trail: 0,
      });
      return f;
    },
    // ------------------------------------------------------------ helpers
    alive(S) { return S.f.filter(f => f.lives > 0); },
    plats(S) { return SOFT.filter(p => !(p.offT > 0)).concat(S.pillars.filter(p => p.solid)); },
    pushPart(S, x, y, n, o) {
      if (Settings.test) return;
      for (let k = 0; k < n; k++) {
        const a = o.a !== undefined ? o.a + R.range(-o.spread || 0, o.spread || 0) : Math.random() * Math.PI * 2, v = (o.v || 200) * R.range(0.35, 1);
        S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), t: 0, life: (o.life || 0.6) * R.range(0.6, 1.1), size: o.size || R.range(3, 7), col: Array.isArray(o.col) ? R.pick(o.col) : o.col, kind: o.kind || 'dot', grav: o.grav || 0, drag: o.drag || 2 });
      }
      if (S.parts.length > 1400) S.parts.splice(0, S.parts.length - 1400);
    },
    say(S, text, x, y, col, size = 34) { if (!Settings.test) S.texts.push({ text, x, y, col, size, t: 0 }); },
    hurtbox(f) { return { x0: f.x - 26, x1: f.x + 26, y0: f.y - 80, y1: f.y }; },
    overlap(a, b) { return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0; },
    rect(cx, cy, w, h) { return { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 }; },

    // ------------------------------------------------------------ hits
    applyHit(m, S, ai, ti, hit, dir, scale = 1, opts = {}) {
      const a = ai >= 0 ? S.f[ai] : null, t = S.f[ti];
      if (t.lives <= 0 || t.state === 'dead' || t.inv > 0) return false;
      if (t.parry > 0 && a && !opts.hazard && !opts.counter) { const sd = Math.sign(a.x - t.x) || 1; t.parry = 0; t.x = a.x + sd * 70; t.y = Math.min(t.y, a.y); t.face = -sd; t.inv = Math.max(t.inv, 0.3); t.state = 'idle'; t.mv = null; this.pushPart(S, t.x, t.y - 40, 16, { col: (SIGC[t.hero] || ['#fff', '#ccc']).concat(['#ffffff']), v: 300, life: 0.4 });
        this.say(S, 'COUNTER!', t.x, t.y - 110, (SIGC[t.hero] || ['#fff'])[0], 30); Sfx.tone(1300, 0.1, 'square', 0.06, 500); this.applyHit(m, S, ti, ai, H(10, 360, 10.5, 40), -sd, 1, { counter: true, strike: (HSTRIKE[t.hero] || [])[2] }); return 'shield'; }
      if (t.shield > 0 && !opts.hazard) { // Drip's bubble: bounce it right back
        if (a && !opts.proj) this.applyHit(m, S, ti, ai, H(hit.dmg * 1.15 + 2, 380, 10.5, 45), Math.sign(a.x - t.x) || 1, 1, { counter: true });
        this.pushPart(S, t.x, t.y - 40, 18, { col: ['#bfe6ff', '#ffffff', '#5fb8ff'], v: 320, life: 0.5 });
        this.say(S, 'COUNTER!', t.x, t.y - 110, '#9fe0ff', 30); Sfx.tone(1200, 0.12, 'sine', 0.08, 600); t.shield = 0.12;
        return 'shield';
      }
      const bf = (f, k) => f && f.buffT > 0 && (f.buff === k || BRAWLX.has(f, k));
      if (!BRAWLX.hitPre.call(this, m, S, a, t, opts)) return false;
      if (bf(t, 'ghost') && !opts.hazard && Math.random() < 0.5) { this.say(S, 'PHASED!', t.x, t.y - 110, '#e8f8ff', 20); this.pushPart(S, t.x, t.y - 40, 6, { col: ['rgba(255,255,255,0.7)'], v: 120, life: 0.3 }); return false; }
      let dmg = hit.dmg * scale, kbScale = scale;
      if (bf(a, 'power')) { dmg *= 1.4; kbScale *= 1.15; }
      if (bf(a, 'giant')) { dmg *= 1.3; kbScale *= 1.1; }
      if (bf(t, 'giant')) kbScale *= 0.65;
      { const cm = { dmg: 1, kb: 1 }; BRAWLX.hitMod(a, t, cm); dmg *= cm.dmg; kbScale *= cm.kb; }
      if (bf(a, 'vamp')) { a.pct = Math.max(0, a.pct - dmg * 0.45); this.pushPart(S, a.x, a.y - 40, 5, { col: [a.buffCol || '#d0243e', '#ffffff'], v: 90, life: 0.4, a: -Math.PI / 2, spread: 1 }); }
      if (bf(t, 'thorns') && a && !opts.proj && !opts.counter && !opts.thorn) { a.pct = Math.min(999, a.pct + dmg * 0.5); a.hurtFlash = 0.2; this.say(S, 'THORNS!', a.x, a.y - 110, t.buffCol || '#5adf4a', 18); }
      const braced = t.state === 'brace';
      if (braced) { dmg *= 0.5; kbScale *= 0.45; }
      if (A.taken) dmg *= A.taken[t.el]; // per-arena clan balance (HP arenas)
      t.pct = Math.min(999, t.pct + dmg);
      const kb = (hit.base + t.pct * hit.grow * 1.36) * kbScale / CLS[t.el].w;
      // Pebble's armour: a light hit during his wind-up does damage but doesn't stop him
      const armored = t.state === 'atk' && t.mv && t.mv.armor && t.mvT < t.mv.st && dmg <= 9;
      const hs = Math.min(0.2, 0.045 + dmg * 0.0065 + (kb > 1300 ? 0.05 : 0));
      if (a) { a.hs = hs; }
      t.hs = hs; t.hurtFlash = 0.25; t.lastBy = ai; t.lastByT = 4;
      if (!armored) {
        let ang = hit.ang * Math.PI / 180;
        if (t.ground && hit.ang > 0 && hit.ang < 18) ang = 18 * Math.PI / 180;
        if (hit.ang < 0 && t.ground) ang = 40 * Math.PI / 180; // a spike on the ground just pops them up
        t.vx = Math.cos(ang) * kb * dir; t.vy = -Math.sin(ang) * kb;
        t.lunge = 0; t.reap = 0; t.barr = 0; t.state = 'hit'; t.hitstun = 0.1 + kb * 0.00042; t.kb = kb; t.ground = null; t.mv = null; t.charge = 0; t.bHeld = false;
        t.upUsed = false; t.helpless = false; t.jumps = Math.max(t.jumps, 1); t.spin = kb > 1100 ? 1 : 0; t.trail = kb > 900 ? t.hitstun : 0;
        if (bf(a, 'frost')) { t.frozen = 0.55; t.hitstun += 0.25; }
        const sk = opts.strike;
        if (sk === 'freeze') { t.frozen = 0.4; t.hitstun += 0.18; }
        if (sk === 'stun') { t.hitstun += 0.28; t.dazed = 0.8; }
        if (sk === 'shock') { t.hitstun += 0.16; t.shockT = 0.45; }
        if (sk === 'burn') t.dot = { t: 1.4, r: 2.4, col: FXCOL.burn };
        if (sk === 'poison') t.dot = { t: 2.4, r: 1.7, col: FXCOL.poison };
        if (sk === 'drain' && a) a.pct = Math.max(0, a.pct - dmg * 0.5);
        if (a) BRAWLX.hitPost.call(this, m, S, a, t, dmg, dir, opts);
      } else { this.say(S, 'ARMOR', t.x, t.y - 100, '#e8c890', 22); }
      t.mood = 'hurt'; t.moodT = 0.6;
      if (a) { a.mood = kb > 1300 ? 'cheer' : 'determined'; a.moodT = 0.5; }
      // feel: sparks, shake, flash, sounds
      const hx = t.x - dir * 8, hy = t.y - 42, col = a ? PCOL[a.el] : '#ffe680';
      this.pushPart(S, hx, hy, 8 + Math.min(18, kb / 90), { col: ['#ffffff', '#fff1a8', col], v: 260 + kb * 0.35, life: 0.35, kind: 'spark', size: 3, a: dir > 0 ? 0 : Math.PI, spread: 1.4 });
      this.pushPart(S, hx, hy, 1, { col: '#ffffff', v: 0, life: 0.16, kind: 'flash', size: 26 + Math.min(60, kb / 30) });
      S.shake = Math.max(S.shake, Math.min(22, kb / 130));
      if (kb > 1350) { S.flash = 0.12; S.punch = { x: t.x, y: t.y - 40, t: 0.35 }; this.say(S, 'SMASH!', t.x, t.y - 120, '#ffe680', 40); Sfx.boom(); Sfx.crowd('ooh'); }
      else if (dmg >= 9) Sfx.punch(); else { Sfx.punch(); }
      this.say(S, A.stamina ? '-' + Math.round(dmg) : Math.round(dmg) + '%', t.x + R.range(-12, 12), t.y - 90, '#fff', 20);
      return true;
    },
    // a hitbox owned by fighter ai hitting everyone in it once (tracked by the set)
    hitRect(m, S, ai, box, hit, set, dirFn, scale = 1, opts = {}) {
      let any = false;
      for (const t of S.f) {
        if (t.i === ai || set.has(t.i) || t.lives <= 0 || t.state === 'dead') continue;
        if (!this.overlap(box, this.hurtbox(t))) continue;
        set.add(t.i);
        const dir = dirFn ? dirFn(t) : (Math.sign(t.x - (box.x0 + box.x1) / 2) || 1);
        if (this.applyHit(m, S, ai, t.i, hit, dir, scale, opts)) any = true;
      }
      if (ai >= 0 && !opts.hazard && !opts.trap) this.hitSwitch(m, S, ai, box);
      return any;
    },

    // ------------------------------------------------------------ powers
    startMove(m, S, f, kind, charge = 0) {
      const el = f.el;
      f.state = 'atk'; f.mvT = 0; f.hits = new Set(); f.multiDone = false; f.mvKind = kind; f.charge = 0; f.wpnUsed = false;
      if (kind === 'jab' && f.wpn && f.wpn.d.gun) { this.gunFire(m, S, f, false); f.mv = { st: 0.02, act: 0.01, end: f.wpn && f.wpn.d.cls === 'rocket' ? 0.34 : 0.16, fx: 99999, fy: 0, w: 1, h: 1, lunge: 0, hit: H(0, 0, 0, 0) }; f.swingT = 0; return; }
      if (kind === 'jab') { if (f.wpn) { const W = f.wpn.d; f.mv = Object.assign({}, W, { hit: H(W.dmg, W.base, W.grow, W.ang), weapon: true }); f.swingT = 0.001; Sfx.whoosh(W.cls === 'hammer' || W.cls === 'axe'); return; } f.mv = STRIKE(f.hero); f.swingT = 0.001; Sfx.whoosh(f.mv.arch === 'smash' || f.mv.arch === 'tackle'); return; }
      if (kind === 'proj') {
        f.mv = { st: 0.14, act: 0.06, end: 0.24, proj: true }; f.cdProj = 0.6; f.pCharge = charge;
        return;
      }
      if (kind === 'up' && HMOVES[f.hero]) { const [a, nm] = HMOVES[f.hero]; f.upUsed = true; f.mv = Object.assign({ gen: true, ua: a, name: nm, flaps: 0 }, UPA[a]); this.say(S, nm, f.x, f.y - 130, (SIGC[f.hero] || ['#fff'])[0], 16); return; }
      if (kind === 'down' && HMOVES[f.hero]) { const [, , a, nm] = HMOVES[f.hero], D = DNA[a]; f.cdDown = D.cd; f.mvAir = !f.ground; f.mv = Object.assign({ gen: true, da: a, name: nm, shield: a === 'shield' }, D, a === 'meteor' || a === 'stomp' ? (f.ground ? (a === 'stomp' ? { hop: true } : {}) : { dive: a === 'stomp' ? 1750 : 1600 }) : {}); this.say(S, nm, f.x, f.y - 130, (SIGC[f.hero] || ['#fff'])[0], 16); return; }
      if (kind === 'up') {
        f.upUsed = true;
        f.mv = [{ st: 0.06, act: 0.32, end: 0.18 }, { st: 0.08, act: 0.36, end: 0.18 }, { st: 0.08, act: 0.26, end: 0.18 }, { st: 0.1, act: 0.36, end: 0.2 }][el];
        return;
      }
      if (kind === 'down') {
        f.cdDown = el === 1 ? 2.2 : 0.75;
        const air = !f.ground;
        f.mvAir = air;
        f.mv = [
          air ? { st: 0.08, act: 0.7, end: 0.14, dive: 1550 } : { st: 0.12, act: 0.1, end: 0.22 },
          { st: 0.03, act: 0.55, end: 0.25, shield: true },
          air ? { st: 0.1, act: 0.7, end: 0.16, dive: 1650 } : { st: 0.16, act: 0.18, end: 0.24 },
          air ? { st: 0.1, act: 0.7, end: 0.2, dive: 1750 } : { st: 0.2, act: 0.14, end: 0.3 },
        ][el];
      }
    },
    // runs every frame while a move is in progress
    tickMove(m, S, f, dt) {
      const mv = f.mv, el = f.el, k = f.mvKind;
      const prevT = f.mvT; f.mvT += dt;
      const enter = prevT < mv.st && f.mvT >= mv.st, active = f.mvT >= mv.st && f.mvT < mv.st + mv.act;
      const cls = CLS[el];
      if (k === 'jab') {
        if (active) {
          if (f.ground) f.vx = f.face * mv.lunge * (1 - (f.mvT - mv.st) / mv.act);
          const box = this.rect(f.x + f.face * mv.fx, f.y - mv.fy, mv.w, mv.h);
          if (mv.multi && !f.multiDone && f.mvT >= mv.st + mv.act * 0.5) { f.multiDone = true; f.hits = new Set(); }
          const dirF = mv.both ? t => Math.sign(t.x - f.x) || f.face : () => f.face;
          if (this.hitRect(m, S, f.i, box, mv.eff === 'pull' ? H(mv.hit.dmg, mv.hit.base * 0.7, mv.hit.grow * 0.6, 20) : mv.hit, f.hits, mv.eff === 'pull' ? () => -f.face : dirF, 1, mv.weapon ? {} : { strike: mv.eff }) && mv.weapon && f.wpn && !f.wpnUsed) { f.wpnUsed = true; f.wpn.uses--; }
          if (enter) {
            const pc = mv.weapon && f.wpn ? [f.wpn.d.c0, f.wpn.d.c1, '#ffffff'] : FXCOL[mv.eff] || ['#ffffff', PCOL[el]];
            this.pushPart(S, f.x + f.face * (mv.both ? 0 : mv.fx + 10), f.y - mv.fy, mv.both ? 18 : 10, { col: pc, v: 300, life: 0.3, a: mv.both ? 0 : f.face > 0 ? 0 : Math.PI, spread: mv.both ? 3.2 : 0.6 });
            if (mv.arch === 'smash' || mv.arch === 'headbutt' || mv.eff === 'heavy') Sfx.thud(); else if (mv.eff === 'burn') Sfx.noise(0.2, 1400, 0.07, 'bandpass', 0, -600); else if (mv.eff === 'shock') Sfx.noise(0.12, 3000, 0.06, 'highpass'); else if (mv.eff === 'freeze') Sfx.tone(1600, 0.08, 'sine', 0.04, 800);
          }
        } else if (f.ground) f.vx *= Math.pow(0.0005, dt);
      }
      if (k === 'proj' && enter) this.fireProj(m, S, f, f.pCharge || 0);
      if (k === 'up' && mv.gen) { this.genUp(m, S, f, dt, enter, active); if (f.mvT >= mv.st + mv.act + mv.end) { f.state = 'idle'; f.mv = null; f.ghost = 0; if (!f.ground) f.helpless = true; } return; }
      if (k === 'down' && mv.gen && !mv.shield) { this.genDown(m, S, f, dt, enter, active); if (f.mv && f.mvT >= mv.st + mv.act + mv.end) { f.state = 'idle'; f.mv = null; } return; }
      if (k === 'up') {
        if (enter) {
          if (el === 0) { f.vy = -1380; f.vx = m.axis(f.i).x * 260; Sfx.whoosh(true); }
          if (el === 1) { f.vy = -1300; f.vx = m.axis(f.i).x * 230; S.areas.push({ own: f.i, kind: 'geyser', x: f.x, y: f.y - 110, w: 74, h: 230, t: 0, life: 0.45, hit: H(7, 320, 9, 88), set: new Set(), vy: -120 }); Sfx.noise(0.5, 700, 0.1, 'lowpass', 0, 900); }
          if (el === 2) { f.vy = -1250; f.vx = f.face * 380 + m.axis(f.i).x * 150; S.areas.push({ own: f.i, kind: 'blast', x: f.x, y: f.y - 20, w: 140, h: 90, t: 0, life: 0.16, hit: H(8, 330, 10, 80), set: new Set() }); Sfx.boom(); S.shake = Math.max(S.shake, 6); }
          if (el === 3) {
            const top = f.y, x = f.x;
            S.pillars.push({ x0: x - 46, x1: x + 46, base: top + 30, y: top + 30, target: top - 310, t: 0, life: 2.0, own: f.i, solid: true, set: new Set(), rising: true });
            f.vy = 0; Sfx.thud(); S.shake = Math.max(S.shake, 5);
          }
          f.ground = null;
        }
        if (active) {
          if (el === 0) { const box = this.rect(f.x, f.y - 46, 96, 110); this.hitRect(m, S, f.i, box, H(5, 300, 8, 88), f.hits, t => Math.sign(t.x - f.x) || 1); if (Math.random() < 0.6) this.pushPart(S, f.x + R.range(-30, 30), f.y - R.range(0, 80), 1, { col: '#ffffff', v: 120, life: 0.4, a: -Math.PI / 2, spread: 0.6 }); }
          if (el === 2 && Math.random() < 0.8) this.pushPart(S, f.x, f.y, 2, { col: ['#ffe680', '#ff8a3d', '#ff3d1f'], v: 180, life: 0.4, a: Math.PI / 2, spread: 0.5 });
        }
        if (f.mvT >= mv.st + mv.act + mv.end) { f.state = 'idle'; f.mv = null; if (!f.ground && f.mvKind === 'up') f.helpless = true; return; }
        return;
      }
      if (k === 'down') {
        if (mv.shield) { if (enter) { f.shield = mv.act; Sfx.tone(700, 0.2, 'sine', 0.07, 400); } if (f.ground) f.vx *= Math.pow(0.001, dt); }
        else if (mv.dive) {
          if (enter) { f.vy = mv.dive; f.vx *= 0.3; Sfx.whoosh(false); }
          if (active) {
            f.vy = Math.max(f.vy, mv.dive * 0.8);
            const box = this.rect(f.x, f.y - 10, 76, 56);
            this.hitRect(m, S, f.i, box, el === 2 ? H(9, 300, 9, -70) : el === 0 ? H(7, 280, 8, -60) : H(10, 310, 9, -65), f.hits, t => Math.sign(t.x - f.x) || 1);
            if (Math.random() < 0.7) this.pushPart(S, f.x, f.y - 40, 2, { col: el === 2 ? ['#ffe680', '#ff8a3d'] : el === 0 ? ['#ffffff', '#dff4ff'] : ['#c9a36b', '#8a6a4a'], v: 160, life: 0.35, a: -Math.PI / 2, spread: 0.4 });
            if (f.ground) { this.groundSlam(m, S, f); f.mvT = mv.st + mv.act; }
          }
        } else if (enter) this.groundSlam(m, S, f);
        else if (f.ground) f.vx *= Math.pow(0.001, dt);
      }
      if (f.mvT >= mv.st + mv.act + mv.end) { f.state = 'idle'; f.mv = null; }
    },
    // ---- the newer heroes' own up and down moves
    genUp(m, S, f, dt, enter, active) {
      const mv = f.mv, a = mv.ua, d = f.face, ax = m.axis(f.i).x, C = SIGC[f.hero] || [PCOL[f.el], '#ffffff'], eff = (HSTRIKE[f.hero] || [])[2];
      const part = (n, ang = Math.PI / 2, v = 180) => this.pushPart(S, f.x + R.range(-14, 14), f.y - R.range(0, 30), n, { col: C.concat(['#ffffff']), v, life: 0.4, a: ang, spread: 0.6 });
      const area = o => S.areas.push(Object.assign({ own: f.i, kind: 'burst', col: C, t: 0, set: new Set(), eff }, o));
      if (enter) { f.ground = null;
        if (a === 'cyclone') { f.vy = -1350; f.vx = ax * 260; Sfx.whoosh(true); }
        if (a === 'burstjump') { f.vy = -1290; f.vx = d * 340 + ax * 150; area({ x: f.x, y: f.y - 20, w: 140, h: 90, life: 0.18, hit: H(8, 330, 10, 80) }); Sfx.boom(); S.shake = Math.max(S.shake, 6); }
        if (a === 'column') { f.vy = -1320; f.vx = ax * 230; area({ x: f.x, y: f.y - 100, w: 74, h: 220, life: 0.42, vy: -120, hit: H(7, 320, 9, 88) }); Sfx.noise(0.5, 700, 0.1, 'lowpass', 0, 900); }
        if (a === 'dash') { const dx = (Math.abs(ax) > 0.3 ? Math.sign(ax) : d) * 0.62, n = Math.hypot(dx, 0.9); mv.dvx = dx / n * 1150; mv.dvy = -0.9 / n * 1150; if (dx) f.face = Math.sign(dx); Sfx.whoosh(true); }
        if (a === 'flap') { f.vy = -800; f.vx = ax * 240; mv.flaps = 1; area({ x: f.x, y: f.y + 6, w: 90, h: 40, life: 0.12, hit: H(4, 220, 6, 80) }); Sfx.whoosh(false); }
        if (a === 'rise') { f.vy = -1420; f.vx = ax * 180; Sfx.whoosh(true); }
        if (a === 'blink') { area({ x: f.x, y: f.y - 40, w: 70, h: 70, life: 0.25, hit: H(0, 0, 0, 0), harmless: true }); part(14, 0, 260); const tx = clamp(f.x + (Math.abs(ax) > 0.3 ? Math.sign(ax) : d * 0.35) * 230, (A.cage ? A.cage.x0 + 30 : -9999), (A.cage ? A.cage.x1 - 30 : 9999)); f.x = tx; f.y -= 300; f.vy = -260; f.vx = ax * 200; f.inv = Math.max(f.inv, 0.2); f.ghost = 0;
          area({ x: f.x, y: f.y - 40, w: 110, h: 100, life: 0.2, hit: H(6, 300, 8, 70) }); Sfx.tone(1400, 0.12, 'sine', 0.05, -900); }
        if (a === 'rocket') { f.vy = -600; Sfx.noise(0.6, 600, 0.1, 'lowpass', 0, 600); }
        if (a === 'spring') { f.vy = -1530; f.vx = ax * 200; area({ x: f.x, y: f.y - 6, w: 130, h: 50, life: 0.16, hit: H(7, 340, 9, 80) }); Sfx.tone(300, 0.18, 'sine', 0.06, 900); }
        if (a === 'hook') { mv.tx = f.x + d * 260 + ax * 90; mv.ty = f.y - 330; Sfx.tone(900, 0.08, 'square', 0.04, -300); }
      }
      if (f.mvT < mv.st && a === 'blink') f.ghost = 0.3;
      if (!active) return;
      if (a === 'cyclone') { this.hitRect(m, S, f.i, this.rect(f.x, f.y - 46, 100, 110), H(5, 300, 8, 88), f.hits, t => Math.sign(t.x - f.x) || 1, 1, { strike: eff }); if (Math.random() < 0.6) part(1, -Math.PI / 2, 120); }
      if (a === 'column' || a === 'burstjump' || a === 'spring') { if (Math.random() < 0.6) part(1); }
      if (a === 'dash') { f.vx = mv.dvx; f.vy = mv.dvy; this.hitRect(m, S, f.i, this.rect(f.x + f.face * 20, f.y - 44, 90, 80), H(7, 300, 8.5, 60), f.hits, () => f.face, 1, { strike: eff }); if (Math.random() < 0.9) part(1, Math.atan2(-mv.dvy, -mv.dvx), 80); }
      if (a === 'flap') { const nxt = mv.st + mv.flaps * 0.15; if (mv.flaps < 3 && f.mvT >= nxt) { mv.flaps++; f.vy = Math.min(f.vy, -720); f.vx = ax * 240; f.hits = new Set(); S.areas.push({ own: f.i, kind: 'burst', col: C, x: f.x, y: f.y + 6, w: 90, h: 40, t: 0, life: 0.12, hit: H(4, 220, 6, 80), set: new Set(), eff }); Sfx.whoosh(false); } }
      if (a === 'rise') { this.hitRect(m, S, f.i, this.rect(f.x + d * 18, f.y - 90, 84, 90), H(6.5, 310, 9, 85), f.hits, () => d, 1, { strike: eff }); if (Math.random() < 0.7) part(1, Math.PI / 2, 140); }
      if (a === 'rocket') { f.vy = Math.max(f.vy - 2600 * dt, -1000); f.vx = ax * 320; f.rk = (f.rk || 0) - dt; if (f.rk <= 0) { f.rk = 0.12; f.hits = new Set(); } this.hitRect(m, S, f.i, this.rect(f.x, f.y + 20, 60, 60), H(3, 160, 3, -70), f.hits, () => d, 1, { strike: eff });
        this.pushPart(S, f.x, f.y + 4, 2, { col: C.concat(['#ffffff', 'rgba(200,200,200,0.6)']), v: 260, life: 0.4, a: Math.PI / 2, spread: 0.35 }); }
      if (a === 'hook') { const dx = mv.tx - f.x, dy = mv.ty - (f.y - 40), dd = Math.hypot(dx, dy); if (dd > 30) { f.vx = dx / dd * 1250; f.vy = dy / dd * 1250; } else { f.vx *= 0.5; f.vy = Math.min(f.vy, -200); }
        this.hitRect(m, S, f.i, this.rect(f.x, f.y - 44, 80, 80), H(6, 290, 8, 70), f.hits, () => Math.sign(f.vx) || d, 1, { strike: eff }); }
    },
    genDown(m, S, f, dt, enter, active) {
      const mv = f.mv, a = mv.da, d = f.face, C = SIGC[f.hero] || [PCOL[f.el], '#ffffff'], eff = (HSTRIKE[f.hero] || [])[2];
      const area = o => S.areas.push(Object.assign({ own: f.i, kind: 'burst', col: C, t: 0, set: new Set(), eff }, o));
      const gy = () => f.ground ? f.y : this.groundBelow(S, f.x, f.y);
      const land = () => { // what happens when a dive touches down
        if (a === 'meteor') { area({ x: f.x, y: f.y - 26, w: 240, h: 80, life: 0.22, hit: H(8, 345, 9.5, 70) }); S.shake = Math.max(S.shake, 8); Sfx.boom(); }
        if (a === 'stomp') { area({ x: f.x, y: f.y - 20, w: 170, h: 60, life: 0.16, hit: H(7, 330, 9, 75) }); f.vy = -720; f.ground = null; S.shake = Math.max(S.shake, 5); Sfx.thud(); }
        if (a === 'quake' || a === 'spikes') this.genGround(m, S, f, a, C, eff);
        if (a === 'drill') { area({ x: f.x, y: f.y - 24, w: 150, h: 60, life: 0.16, hit: H(8, 330, 9.5, 60) }); Sfx.thud(); }
        this.pushPart(S, f.x, f.y, 14, { col: C.concat(['#ffffff']), v: 260, life: 0.45, a: -Math.PI / 2, spread: 1.3, grav: 700 }); };
      if (enter) {
        if (a === 'meteor' || a === 'stomp') { if (mv.dive) { f.vy = mv.dive; f.vx *= 0.3; Sfx.whoosh(false); } else if (mv.hop) { f.vy = -620; f.ground = null; mv.dive = 1750; mv.hopT = 0.16; } else { land(); f.mvT = mv.st + mv.act; } }
        if (a === 'eruption') { const ex = f.x + d * 130; area({ x: ex, y: this.groundBelow(S, ex, f.y - 40) - 100, w: 110, h: 210, life: 0.32, vy: -60, hit: H(10, 340, 10.5, 85) }); S.shake = Math.max(S.shake, 6); Sfx.boom(); }
        if (a === 'quake' || a === 'spikes') { if (f.ground) { if (a === 'quake') this.genGround(m, S, f, a, C, eff); else mv.sp = 0; } else { mv.dive = 1600; f.vy = 1600; f.vx *= 0.3; } }
        if (a === 'trap') { S.proj = S.proj.filter(p => !(p.mine && p.own === f.i)); S.proj.push({ own: f.i, kind: 'sig', s: 'mine', x: f.x + d * 30, y: f.y - 20, vx: d * 120, vy: -200, grav: 1500, r: 14, life: 8, t: 0, set: new Set(), tick: {}, cs: 1, harmless: true, mine: true, col: C, eff }); Sfx.tone(500, 0.08, 'square', 0.04, 200); }
        if (a === 'cloud') { S.proj.push({ own: f.i, kind: 'sig', s: 'cloud', x: f.x + d * 40, y: gy() - 34, vx: 0, vy: 0, r: 62, life: 2.6, t: 0, set: new Set(), tick: {}, cs: 1, pierce: true, every: 0.45, hit: H(2.5, 140, 2, 80), col: C, eff, still: true }); Sfx.noise(0.6, 500, 0.07, 'lowpass'); }
        if (a === 'ring') { area({ x: f.x, y: f.y - 44, w: 240, h: 150, life: 0.24, hit: H(9, 350, 10, 60) }); f.inv = Math.max(f.inv, 0.12); if (!f.ground) f.vy = Math.min(f.vy, -150); S.shake = Math.max(S.shake, 6); Sfx.boom(); }
        if (a === 'counter') { f.parry = mv.act; Sfx.tone(900, 0.15, 'triangle', 0.05, 300); }
        if (a === 'drill') { if (f.ground) { mv.gdrill = true; } else { f.vx = d * 700; f.vy = 1300; } Sfx.noise(0.5, 2000, 0.06, 'bandpass'); }
      }
      if (mv.hopT > 0) { mv.hopT -= dt; if (mv.hopT <= 0) { f.vy = mv.dive; } }
      if (!active) { if (f.ground && !mv.dive) f.vx *= Math.pow(0.001, dt); return; }
      if (a === 'spikes' && f.ground && mv.sp !== undefined) { const nx = Math.floor((f.mvT - mv.st) / 0.08); while (mv.sp < 4 && mv.sp <= nx) { const ex = f.x + d * (70 + mv.sp * 70); area({ x: ex, y: this.groundBelow(S, ex, f.y - 30) - 40, w: 66, h: 90, life: 0.22, hit: H(6.5, 300, 8.5, 80) }); this.pushPart(S, ex, f.y, 6, { col: C, v: 220, life: 0.35, a: -Math.PI / 2, spread: 0.5 }); Sfx.tone(700 + mv.sp * 90, 0.05, 'square', 0.03); mv.sp++; } }
      if (a === 'drill') { f.dr = (f.dr || 0) - dt; if (f.dr <= 0) { f.dr = 0.1; f.hits = new Set(); }
        if (mv.gdrill) { f.vx = d * 900 * (1 - (f.mvT - mv.st) / mv.act); this.hitRect(m, S, f.i, this.rect(f.x + d * 30, f.y - 30, 90, 56), H(2.6, 120, 2, 30), f.hits, () => d, 1, { strike: eff }); }
        else { f.vy = Math.max(f.vy, 1100); this.hitRect(m, S, f.i, this.rect(f.x + d * 20, f.y - 20, 80, 70), H(2.6, 110, 2, -40), f.hits, () => d, 1, { strike: eff }); if (f.ground) { land(); f.mvT = mv.st + mv.act; } }
        if (Math.random() < 0.8) this.pushPart(S, f.x, f.y - 30, 1, { col: C, v: 200, life: 0.3, spread: 3 }); }
      if (mv.dive && (a === 'meteor' || a === 'stomp' || a === 'quake' || a === 'spikes') && !(mv.hopT > 0)) { f.vy = Math.max(f.vy, mv.dive * 0.8); this.hitRect(m, S, f.i, this.rect(f.x, f.y - 10, 76, 56), H(8, 300, 9, -62), f.hits, t => Math.sign(t.x - f.x) || 1, 1, { strike: eff });
        if (Math.random() < 0.7) this.pushPart(S, f.x, f.y - 40, 2, { col: C, v: 160, life: 0.35, a: -Math.PI / 2, spread: 0.4 }); if (f.ground) { land(); f.mvT = mv.st + mv.act; if (a === 'spikes') { mv.sp = 0; mv.dive = 0; f.mvT = mv.st; } } }
      if (a === 'counter' && f.ground) f.vx *= Math.pow(0.001, dt);
    },
    genGround(m, S, f, a, C, eff) {
      const gy = f.y;
      if (a === 'quake') { S.areas.push({ own: f.i, kind: 'burst', col: C, x: f.x, y: gy - 25, w: 130, h: 60, t: 0, life: 0.14, hit: H(10, 340, 10, 82), set: new Set(), eff });
        for (const dd of [-1, 1]) S.areas.push({ own: f.i, kind: 'quake', x: f.x + dd * 40, y: gy - 22, w: 60, h: 48, vx: dd * 470, t: 0, life: 0.5, hit: H(8.5, 330, 9.6, 80), set: new Set(), groundY: gy, eff });
        Sfx.thud(); Sfx.boom(); S.shake = Math.max(S.shake, 9); }
    },
    groundSlam(m, S, f) {
      const el = f.el, gy = f.y;
      if (el === 0) { S.areas.push({ own: f.i, kind: 'windring', x: f.x, y: gy - 30, w: 270, h: 90, t: 0, life: 0.18, hit: H(5, 360, 8.6, 30), set: new Set() }); Sfx.whoosh(true); }
      if (el === 2) { S.areas.push({ own: f.i, kind: 'pillar', x: f.x, y: gy - 85, w: 200, h: 175, t: 0, life: 0.22, hit: H(9, 350, 10.4, 78), set: new Set() }); Sfx.boom(); S.shake = Math.max(S.shake, 7); }
      if (el === 3) {
        S.areas.push({ own: f.i, kind: 'quakeC', x: f.x, y: gy - 25, w: 130, h: 60, t: 0, life: 0.14, hit: H(10, 340, 10, 82), set: new Set() });
        for (const d of [-1, 1]) S.areas.push({ own: f.i, kind: 'quake', x: f.x + d * 40, y: gy - 22, w: 60, h: 48, vx: d * 460, t: 0, life: 0.5, hit: H(9, 330, 9.6, 80), set: new Set(), groundY: gy });
        Sfx.thud(); Sfx.boom(); S.shake = Math.max(S.shake, 10);
      }
      if (el === 1) return;
      this.pushPart(S, f.x, gy, 16, { col: ['#d9c7a8', '#a88a6a', '#ffffff'], v: 260, life: 0.5, a: -Math.PI / 2, spread: 1.4, grav: 600 });
    },
    fireProj(m, S, f, c) {
      const el = f.el, cs = 1 + 0.6 * c, x = f.x + f.face * 40, y = f.y - 44;
      if (f.wpn) { this.weaponSpecial(m, S, f, c, cs, x, y); return; }
      if (f.hero >= 4 && SIGN[f.hero]) { this.fireSig(m, S, f, c, cs, x, y); return; }
      if (el === 0) { S.proj.push({ own: f.i, kind: 'cyclone', x, y: f.y - 46, vx: f.face * (500 + 120 * c), vy: 0, r: 34 + 10 * c, life: 1.1 + 0.3 * c, t: 0, multi: 0.12, tick: {}, count: {}, cs }); Sfx.whoosh(true); }
      if (el === 1) {
        if (f.ground && f.ground !== 'respawn') { const pl = f.ground; S.proj.push({ own: f.i, kind: 'wave', x, y: f.y, vx: f.face * (540 + 100 * c), vy: 0, r: 34 + 10 * c, life: 1.0 + 0.4 * c, t: 0, set: new Set(), cs, plat: pl }); }
        else S.proj.push({ own: f.i, kind: 'orb', x, y, vx: f.face * 620, vy: -120, grav: 900, r: 16 + 6 * c, life: 1.4, t: 0, set: new Set(), cs });
        Sfx.noise(0.4, 900, 0.1, 'lowpass', 0, 800);
      }
      if (el === 2) { S.proj.push({ own: f.i, kind: 'fire', x, y, vx: f.face * (700 + 120 * c), vy: 0, grav: 0, r: 15 + 9 * c, life: 1.1, t: 0, set: new Set(), cs }); Sfx.noise(0.3, 1500, 0.08, 'bandpass', 0, -900); }
      if (el === 3) { S.proj.push({ own: f.i, kind: 'boulder', x, y: f.y - 60, vx: f.face * (420 + 170 * c), vy: -540, grav: 1500, r: 22 + 6 * c, life: 2.2, t: 0, set: new Set(), cs, rot: 0 }); Sfx.thud(); }
    },
    // a weapon's special (hold B while armed): every hero's weapon has its own flavour
    weaponSpecial(m, S, f, c, cs, x, y) {
      const W = f.wpn.d, d = f.face, col = [W.c0, W.c1], base = { own: f.i, kind: 'sig', x, y, vx: 0, vy: 0, t: 0, set: new Set(), tick: {}, cs, col: W.c0, col2: W.c1 };
      const P = o => S.proj.push(Object.assign({}, base, { set: new Set(), tick: {} }, o));
      f.wpn.uses -= 2; this.say(S, W.spname || SPNAME[W.sp], f.x, f.y - 120, W.gun ? '#ffe14d' : W.c0, 22);
      if (W.spx && BRAWLX.SPECIAL[W.spx]) { BRAWLX.SPECIAL[W.spx].call(this, m, S, f, c, cs, x, y, W, { H }); return; }
      if (W.sp === 'spray') { f.gunQ = 16; f.gunT = 0; f.spray = true; return; }
      if (W.sp === 'bigrocket') { this.rocket(m, S, f, true); return; }
      if (W.sp === 'crescent') { P({ s: 'crescent', vx: d * (950 + 150 * c), r: 34 + 10 * c, life: 0.55, pierce: true, every: 99, hit: H(10 * cs, 300, 10 * cs, 38) }); Sfx.whoosh(true); }
      if (W.sp === 'volley') { for (const a of [-0.18, 0, 0.18]) P({ s: 'wbolt', vx: d * Math.cos(a) * 980, vy: Math.sin(a) * 980, r: 11 + 3 * c, life: 0.7, hit: H(5.5 * cs, 260, 7 * cs, 35) }); Sfx.tone(1100, 0.08, 'triangle', 0.05, 500); }
      if (W.sp === 'boomer') { P({ s: 'wthrow', vx: d * (1000 + 120 * c), r: 26, life: 1.4, boom: d, pierce: true, every: 0.45, hit: H(8 * cs, 290, 9 * cs, 42), spin: 0 }); Sfx.whoosh(true); }
      if (W.sp === 'pillar') { const gx = f.x + d * 220, gy = this.groundBelow(S, gx, f.y - 10); S.areas.push({ own: f.i, kind: 'burst', col, x: gx, y: Math.min(gy, f.y + 40) - 80, w: 110, h: 180, t: 0, life: 0.4, hit: H(11 * cs, 330, 11 * cs, 82), set: new Set() }); Sfx.boom(); S.shake = Math.max(S.shake, 6); }
      if (W.sp === 'quake') { const gy = f.ground ? f.y : this.groundBelow(S, f.x, f.y); S.areas.push({ own: f.i, kind: 'burst', col, x: f.x, y: gy - 30, w: 150, h: 70, t: 0, life: 0.2, hit: H(12 * cs, 340, 11 * cs, 75), set: new Set() }); for (const dd of [-1, 1]) S.areas.push({ own: f.i, kind: 'quake', x: f.x + dd * 50, y: gy - 22, w: 60, h: 48, vx: dd * 520, t: 0, life: 0.5, hit: H(8 * cs, 320, 9 * cs, 78), set: new Set(), groundY: gy }); Sfx.boom(); S.shake = Math.max(S.shake, 11); }
      if (W.sp === 'lunge') { f.lunge = 0.26; f.lungeSet = new Set(); f.lungeHit = H(11 * cs, 320, 10.5 * cs, 32); f.lungeCol = col; Sfx.whoosh(true); }
      if (W.sp === 'reap') { f.reap = 0.55; f.reapT = 0; f.reapCol = col; Sfx.whoosh(true); }
      if (W.sp === 'barrage') { f.barr = 0.6; f.barrT = 0; f.barrCol = col; }
    },
    // ---- guns: tap B = a 3-round burst (machine gun) or one rocket; hold B = full auto / a mega rocket
    gunFire(m, S, f, big) {
      const W = f.wpn.d; f.wpn.uses--;
      if (W.fire && BRAWLX.FIRE[W.fire]) { BRAWLX.FIRE[W.fire].call(this, m, S, f, big, { H }, W); return; }
      if (W.cls === 'mgun') { f.gunQ = 3; f.gunT = 0; f.spray = false; }
      else this.rocket(m, S, f, big);
    },
    rocket(m, S, f, big) {
      const d = f.face; S.proj.push({ own: f.i, kind: 'sig', s: 'rocket', x: f.x + d * 76, y: f.y - 34, vx: d * (big ? 640 : 860), vy: 0, r: big ? 15 : 11, life: 1.8, t: 0, set: new Set(), tick: {}, cs: 1, harmless: true, big, ax: d * (big ? 900 : 1100) });
      f.vx -= d * (big ? 420 : 260); f.recoil = 1; f.flash = 0.1; S.shake = Math.max(S.shake, big ? 6 : 3);
      this.pushPart(S, f.x - d * 26, f.y - 34, 10, { col: ['rgba(220,220,220,0.8)', 'rgba(160,160,160,0.7)', '#ffb030'], v: 220, life: 0.6, a: d > 0 ? Math.PI : 0, spread: 0.6, size: 8, kind: 'smoke' });
      Sfx.noise(0.35, 700, 0.1, 'lowpass', 0, -300); Sfx.tone(160, 0.2, 'sawtooth', 0.05, -80);
    },
    bullet(m, S, f) {
      const d = f.face; S.proj.push({ own: f.i, kind: 'sig', s: 'bullet', x: f.x + d * 76, y: f.y - 28 + R.range(-1.5, 1.5), vx: d * 2300, vy: R.range(-1, 1) * (f.spray ? 110 : 40), r: 6, life: 0.42, t: 0, set: new Set(), tick: {}, cs: 1, hit: H(2.6, 95, 1.7, 10) });
      f.flash = 0.05; f.recoil = 1; f.vx -= d * 30;
      this.pushPart(S, f.x + d * 24, f.y - 34, 1, { col: ['#e8c050', '#c89a30'], v: 200, life: 0.7, a: -Math.PI / 2 - d * 0.7, spread: 0.4, grav: 1500, size: 3 });
      Sfx.noise(0.05, 2600, 0.07, 'bandpass'); Sfx.tone(120, 0.04, 'square', 0.03, -60);
    },
    // per-frame dashes and spins started by specials and signatures
    tickSpecials(m, S, f, dt) {
      f.recoil = Math.max(0, (f.recoil || 0) - dt * 9); f.flash = Math.max(0, (f.flash || 0) - dt);
      if (f.gunQ > 0 && f.wpn && f.wpn.d.cls === 'mgun' && f.state !== 'hit') { f.gunT -= dt; if (f.gunT <= 0) { f.gunT = 0.07; f.gunQ--; this.bullet(m, S, f); } } else if (!f.wpn) f.gunQ = 0;
      const d = f.face;
      if (f.lunge > 0) { f.lunge -= dt; f.vx = d * 1250; f.vy = Math.min(f.vy, 40); this.hitRect(m, S, f.i, this.rect(f.x + d * 40, f.y - 44, 110, 70), f.lungeHit, f.lungeSet, () => d); if (Math.random() < 0.9) this.pushPart(S, f.x - d * 20, f.y - 44 + R.range(-20, 20), 1, { col: f.lungeCol, v: 80, life: 0.35, a: d > 0 ? Math.PI : 0, spread: 0.4 }); if (f.lunge <= 0) f.vx *= 0.25; }
      if (f.reap > 0) { f.reap -= dt; f.reapT -= dt; if (f.reapT <= 0) { f.reapT = 0.12; f.reapSet = new Set(); } this.hitRect(m, S, f.i, this.rect(f.x, f.y - 50, 210, 110), H(4.5, 220, 5, 70), f.reapSet, t => Math.sign(t.x - f.x) || 1); if (!f.ground) f.vy = Math.min(f.vy, 120); if (f.reap <= 0) this.hitRect(m, S, f.i, this.rect(f.x, f.y - 50, 220, 120), H(8, 330, 10, 50), new Set(), t => Math.sign(t.x - f.x) || 1); }
      if (f.barr > 0) { f.barr -= dt; f.barrT -= dt; f.vx = d * 160; if (f.barrT <= 0) { f.barrT = 0.1; const last = f.barr <= 0.1; this.hitRect(m, S, f.i, this.rect(f.x + d * 56, f.y - 46, 96, 60), last ? H(10, 340, 11, 36) : H(3, 120, 2, 20), new Set(), () => d); this.pushPart(S, f.x + d * 70, f.y - 46 + R.range(-16, 16), 4, { col: f.barrCol, v: 220, life: 0.2, a: d > 0 ? 0 : Math.PI, spread: 0.6 }); Sfx.punch(); } }
      if (f.petals > 0) { f.petals -= dt; this.pushPart(S, f.x, f.y - 44, 2, { col: ['#ffb8c8', '#ffffff', '#ff6a9a'], v: 220, life: 0.6, spread: 3 }); }
      if (f.neonDash) { f.neonDash.t -= dt; if (Math.random() < 0.8) this.pushPart(S, f.x - d * R.range(0, 60), f.y - 44 + R.range(-16, 16), 1, { col: ['#3affe8', '#ff3ad8', '#ffffff'], v: 40, life: 0.4 }); if (f.neonDash.t <= 0) f.neonDash = null; }
      if (f.wpn) { f.wpn.t -= dt; if (f.wpn.t <= 0 || f.wpn.uses <= 0) { this.pushPart(S, f.x + d * 30, f.y - 50, 18, { col: [f.wpn.d.c0, f.wpn.d.c1, '#ffffff'], v: 260, life: 0.5 }); this.say(S, 'BROKEN!', f.x, f.y - 110, '#ffb0a0', 20); Sfx.tone(300, 0.15, 'square', 0.04, -200); f.wpn = null; } }
      // a short afterimage trail while moving fast
      f.hist = f.hist || []; if (Math.abs(f.vx) > 700 || Math.abs(f.vy) > 1300 || f.lunge > 0) { f.hist.push({ x: f.x, y: f.y, t: 0.18 }); } f.hist.forEach(h => h.t -= dt); f.hist = f.hist.filter(h => h.t > 0).slice(-6);
    },
    fireSig(m, S, f, c, cs, x, y) {
      const h = f.hero, d = f.face, base = { own: f.i, kind: 'sig', s: h, x, y, vx: 0, vy: 0, t: 0, set: new Set(), cs, tick: {}, life: 1.2 };
      const P = o => S.proj.push(Object.assign({}, base, { set: new Set(), tick: {} }, o));
      if (h === 4) { P({ vx: d * (420 + 80 * c), r: 26 + 10 * c, drag: 2.2, grow: 30, pierce: true, every: 0.35, life: 1.8, hit: H(3 * cs, 160, 3, 50), stun: 0.15 }); Sfx.noise(0.4, 500, 0.08, 'lowpass'); }
      if (h === 5) { P({ vx: d * 260, vy: -380, r: 30 + 6 * c, drag: 2.6, hover: true, rain: 0.12, life: 1.5 + 0.4 * c, pierce: true, every: 99, hit: H(0, 0, 0, 0), harmless: true }); Sfx.noise(0.6, 900, 0.06, 'lowpass', 0, 400); }
      if (h === 6) { for (const a of [-0.22, 0, 0.22]) P({ vx: d * Math.cos(a) * (820 + 100 * c), vy: Math.sin(a) * 820, r: 10 + 3 * c, life: 0.6, hit: H(4 * cs, 250, 6 * cs, 35), spin: 0 }); Sfx.tone(1400, 0.05, 'square', 0.04, 600); }
      if (h === 7) { if (f.ground && f.ground !== 'respawn') P({ x: f.x + d * 30, y: f.y, vx: d * (560 + 120 * c), r: 22 + 6 * c, life: 0.7, ground: true, hit: H(6 * cs, 220, 6, 70), stun: 0.45 }); else P({ vx: d * 700, r: 16, life: 0.5, hit: H(6 * cs, 220, 6, 50), stun: 0.3 }); Sfx.whoosh(false); }
      if (h === 8) { P({ vx: d * (900 + 160 * c), r: 14 + 5 * c, life: 1, hit: H(7 * cs, 260, 8 * cs, 30), stun: 0.35 + 0.25 * c, freeze: true }); Sfx.tone(1800, 0.12, 'sine', 0.05, 2400); }
      if (h === 9) { P({ vx: d * 1500, r: 14 + 4 * c, life: 0.5, pierce: true, every: 99, hit: H(6.5 * cs, 270, 8 * cs, 40), stun: 0.15 }); Sfx.thunder ? Sfx.thunder() : Sfx.boom(); }
      if (h === 10) { S.proj.push({ own: f.i, kind: 'cyclone', sand: true, x, y: f.y - 46, vx: d * (420 + 100 * c), vy: 0, r: 30 + 10 * c, life: 1.3 + 0.3 * c, t: 0, multi: 0.14, tick: {}, count: {}, cs }); Sfx.noise(0.4, 1200, 0.07, 'bandpass'); }
      if (h === 30) { P({ y: f.y - 60, vx: d * (420 + 140 * c), vy: -560, grav: 1500, r: 11 + 3 * c, life: 2, hit: H(5 * cs, 230, 6, 50), meteor: true, spin: 0 }); Sfx.tone(300, 0.08, 'square', 0.04, 200); }
      if (h === 31) { for (let k = 0; k < 3; k++) P({ y: y - 30 + k * 30, vx: d * (620 + 90 * c + k * 60), vy: (k - 1) * 40, r: 13 + 3 * c, life: 0.9, hit: H(4 * cs, 220, 5 * cs, 40), flap: k }); Sfx.tone(1500, 0.06, 'square', 0.03, -400); Sfx.tone(1700, 0.06, 'square', 0.03, -500, 0.08); }
      if (h === 32) { P({ x: f.x + d * (230 + 110 * c), y: f.y - 620, vx: 0, vy: 2600, r: 18 + 4 * c, life: 0.6, hit: H(10 * cs, 320, 10 * cs, 70), meteor: true }); Sfx.thunder ? Sfx.thunder() : Sfx.boom(); }
      if (h === 33) { P({ art: 'lensray', vx: d * (1300 + 150 * c), r: 11 + 3 * c, life: 0.55, pierce: true, every: 99, hit: H(6 * cs, 250, 7 * cs, 30), eff: 'burn', stun: 0.15 }); Sfx.tone(2400, 0.14, 'sine', 0.04, -900); }
      if (h === 34) { P({ art: 'amp', y: f.y - 60, vx: d * (380 + 120 * c), vy: -480, grav: 1500, r: 16, life: 3, hit: H(4 * cs, 200, 4, 50), tickx: 'amp' }); Sfx.tone(110, 0.15, 'sawtooth', 0.05); }
      if (h === 35) { P({ art: 'wrap', vx: d * (1150 + 150 * c), r: 16 + 3 * c, life: 1.3, harmless: true, out: 0.3 + 0.05 * c, tickx: 'wrap', pierce: true, every: 99, hit: H(5.5 * cs, 280, 6 * cs, 30), stun: 0.5 }); Sfx.whoosh(true); }
      if (h === 11) { P({ y: f.y - 60, vx: d * (380 + 140 * c), vy: -620, grav: 1500, r: 16 + 5 * c, life: 2, hit: H(8 * cs, 290, 9 * cs, 50), lob: true }); Sfx.noise(0.3, 400, 0.08, 'lowpass'); }
      if (h === 12) { P({ vx: d * 520, r: 14 + 4 * c, life: 1.6 + 0.3 * c, home: true, hit: H(6 * cs, 260, 7.5 * cs, 45) }); Sfx.star(); }
      if (h === 13) { P({ vx: d * (980 + 120 * c), r: 22 + 5 * c, life: 1.4, boom: d, pierce: true, every: 0.5, hit: H(6 * cs, 260, 7.5 * cs, 40) }); Sfx.whoosh(true); }
      if (h === 14) { P({ vx: d * (520 + 140 * c), vy: -200, grav: 1600, r: 18 + 5 * c, life: 2.2, bounce: 3, spin: 0, hit: H(7 * cs, 280, 8 * cs, 45) }); Sfx.tone(300, 0.1, 'sawtooth', 0.04, 600); }
      if (h === 15) { P({ vx: d * 300, r: 26 + 6 * c, drag: 1.4, pull: true, pierce: true, every: 0.4, life: 1.7 + 0.3 * c, hit: H(3 * cs, 120, 2, 90) }); Sfx.tone(120, 0.5, 'sine', 0.06, -60); }
      if (h === 16) { P({ vx: d * (720 + 120 * c), r: 20, grow: 110, pierce: true, every: 99, life: 0.7, hit: H(7 * cs, 310, 8.5 * cs, 32) }); Sfx.tone(180, 0.25, 'sawtooth', 0.05, 400); }
      if (h === 17) { P({ y: f.y - 60, vx: d * (380 + 140 * c), vy: -620, grav: 1500, r: 15 + 4 * c, life: 2, hit: H(7 * cs, 270, 8 * cs, 50), lob: true }); Sfx.noise(0.3, 700, 0.08, 'bandpass'); }
      if (h === 18) { // yank every foe in front of you toward you
        let any = false; for (const o of S.f) { if (o.i === f.i || o.lives <= 0 || o.state === 'dead') continue; const dx = (o.x - f.x) * d; if (dx > 10 && dx < 470 + 80 * c && Math.abs(o.y - f.y) < 110) { any = true; this.applyHit(m, S, f.i, o.i, H(4 * cs, 0, 0, 0), -d, 1, { proj: true }); o.vx = -d * (680 + dx * 0.6); o.vy = -180; o.hitstun = 0.3; } }
        P({ vx: 0, r: 8, life: 0.25, harmless: true, beam: 470 + 80 * c }); this.say(S, any ? 'YANK!' : 'MISS', f.x + d * 90, f.y - 110, '#ff6a7a', 22); Sfx.tone(260, 0.2, 'square', 0.05, -120); }
      if (h === 19) { f.lunge = 0.3; f.lungeSet = new Set(); f.lungeHit = H(8 * cs, 290, 9 * cs, 35); f.lungeCol = SIGC[19]; f.inv = Math.max(f.inv, 0.32); f.ghost = 0.4; Sfx.whoosh(true); }
      if (h === 20) { P({ vx: d * 380, r: 44 + 8 * c, drag: 3.2, hover: true, pierce: true, every: 99, life: 1.4, hit: H(2, 30, 0, 90), stun: 0.9 + 0.4 * c, freeze: true }); Sfx.tone(900, 0.4, 'sine', 0.05, -500); }
      if (h === 21) { for (const k of [-1, 0, 1]) P({ y: f.y - 60, vx: d * (360 + k * 110 + 80 * c), vy: -560, grav: 1500, r: 11, life: 2, hit: H(4.5 * cs, 230, 6 * cs, 50), lob: true, stun: 0.25 }); Sfx.noise(0.25, 500, 0.07, 'lowpass'); }
      if (h === 22) { P({ vx: d * 320, vy: -40, r: 24 + 4 * c, drag: 0.9, life: 2.2, hit: H(3, 60, 1, 90), stun: 1.1, freeze: true, bubble: true }); Sfx.tone(700, 0.15, 'sine', 0.05, 300); }
      if (h === 23) { P({ x: f.x + d * (240 + 120 * c), y: f.y - 640, vx: d * 90, vy: 1050, grav: 300, r: 24 + 5 * c, life: 1.6, hit: H(10 * cs, 320, 10 * cs, -40), meteor: true }); Sfx.tone(600, 0.6, 'sawtooth', 0.04, -500); }
      if (h === 24) { P({ vx: d * (480 + 120 * c), vy: -260, grav: 1500, r: 16 + 4 * c, life: 2.4, bounce: 3, spin: 0, hit: H(5 * cs, 240, 6 * cs, 45), candy: true }); Sfx.tone(800, 0.08, 'triangle', 0.05, 300); }
      if (h === 25) { if (f.ground && f.ground !== 'respawn') P({ x: f.x + d * 30, y: f.y, vx: d * (520 + 120 * c), r: 24 + 4 * c, life: 0.75, ground: true, pierce: true, every: 99, hit: H(8 * cs, 310, 9 * cs, 80) }); else P({ vx: d * 720, vy: 380, r: 16, life: 0.6, hit: H(7 * cs, 260, 7 * cs, -30) }); Sfx.noise(0.2, 1500, 0.06, 'bandpass'); }
      if (h === 26) { f.lunge = 0.34; f.lungeSet = new Set(); f.lungeHit = H(10 * cs, 320, 10.5 * cs, 40); f.lungeCol = SIGC[26]; f.vy = Math.min(f.vy, -120); Sfx.noise(0.5, 2500, 0.07, 'highpass'); }
      if (h === 27) { for (const a of [-0.36, -0.18, 0, 0.18, 0.36]) P({ vx: d * Math.cos(a) * (860 + 100 * c), vy: Math.sin(a) * 860, r: 9 + 2 * c, life: 0.55, hit: H(3.5 * cs, 220, 5 * cs, 35), spin: 0 }); Sfx.tone(1600, 0.05, 'square', 0.03, 400); }
      if (h === 28) { const len = 680 + 120 * c; this.hitRect(m, S, f.i, { x0: d > 0 ? f.x : f.x - len, x1: d > 0 ? f.x + len : f.x, y0: f.y - 62, y1: f.y - 30 }, H(9 * cs, 300, 9.5 * cs, 25), new Set(), () => d, 1, { proj: true }); P({ vx: 0, r: 8, life: 0.28, harmless: true, beam: len }); Sfx.tone(1800, 0.25, 'sawtooth', 0.04, -900); S.shake = Math.max(S.shake, 4); }
      if (h === 29) { for (let k = 0; k < 3; k++) P({ y: y - 20 + k * 20, vx: d * (420 + k * 60), vy: (k - 1) * 120, r: 9, life: 2.3, home: true, hit: H(3.5 * cs, 200, 4.5 * cs, 45) }); Sfx.tone(240, 0.4, 'sawtooth', 0.03, 60); }
    },
    // per-frame behaviour of signature shots (moved by the shared projectile loop)
    sigTick(m, S, p, dt) {
      if (p.tickx && BRAWLX.TICK[p.tickx] && BRAWLX.TICK[p.tickx].call(this, m, S, p, dt) === 'skip') return;
      if (p.mine) { if (!p.landed) { const gy = this.groundBelow(S, p.x, p.y - 10); if (p.y >= gy - 2 && p.vy >= 0) { p.landed = true; p.y = gy - 2; p.vx = 0; p.vy = 0; p.grav = 0; } }
        else if (p.t > 0.6) { const foe = S.f.find(o => o.i !== p.own && o.lives > 0 && o.state !== 'dead' && Math.abs(o.x - p.x) < 44 && Math.abs(o.y - p.y) < 50); if (foe || p.t >= p.life - 0.05) { p.dead = true; S.areas.push({ own: p.own, kind: 'burst', col: p.col, x: p.x, y: p.y - 30, w: 170, h: 120, t: 0, life: 0.25, hit: H(10, 340, 10.5, 72), set: new Set(), eff: p.eff }); this.pushPart(S, p.x, p.y - 10, 18, { col: p.col.concat(['#ffffff', '#3a3a3a']), v: 360, life: 0.5, a: -Math.PI / 2, spread: 1.5, grav: 900 }); Sfx.boom(); S.shake = Math.max(S.shake, 7); } }
        return; }
      if (p.still) { p.vx = 0; p.vy = 0; if (Math.random() < 0.3) this.pushPart(S, p.x + R.range(-p.r, p.r), p.y + R.range(-20, 20), 1, { col: p.col, v: 30, life: 0.6, a: -Math.PI / 2, spread: 1 }); return; }
      if (p.s === 'wtoss') { p.spinA += p.spinV * dt; }
      if (p.s === 'bullet') { if (A.cage && (p.x < A.cage.x0 || p.x > A.cage.x1)) { p.dead = true; this.pushPart(S, clamp(p.x, A.cage.x0, A.cage.x1), p.y, 3, { col: '#ffe680', v: 160, life: 0.2, kind: 'spark', size: 2 }); } return; }
      if (p.s === 'rocket') {
        p.vx += p.ax * dt; p.vx = clamp(p.vx, -1700, 1700);
        if (Math.random() < 0.9) this.pushPart(S, p.x - Math.sign(p.vx) * 22, p.y + R.range(-2, 2), 1, { col: ['rgba(230,230,230,0.7)', 'rgba(180,180,180,0.6)'], v: 40, life: 0.7, size: 7 + Math.random() * 5, kind: 'smoke' });
        const foe = S.f.some(o => o.i !== p.own && o.lives > 0 && o.state !== 'dead' && Math.abs(o.x - p.x) < 40 && Math.abs(o.y - 44 - p.y) < 52);
        const wall = A.cage && (p.x < A.cage.x0 + 6 || p.x > A.cage.x1 - 6), gnd = p.y >= this.groundBelow(S, p.x, p.y - 30) - 4;
        if (foe || wall || gnd || p.t >= p.life - 0.03) { p.dead = true; const big = p.big;
          S.areas.push({ own: p.own, kind: 'burst', col: ['#fff3a0', '#ff7a2a'], x: p.x, y: p.y, w: big ? 230 : 170, h: big ? 190 : 140, t: 0, life: 0.25, hit: H(big ? 17 : 12, 360, big ? 13 : 11, 55), set: new Set() });
          this.pushPart(S, p.x, p.y, big ? 30 : 20, { col: ['#fffbe0', '#ffd34d', '#ff8a2a', '#e8321a'], v: big ? 520 : 400, life: 0.5, size: 5 });
          this.pushPart(S, p.x, p.y, 12, { col: ['rgba(80,70,70,0.75)', 'rgba(130,120,120,0.6)'], v: 160, life: 1.0, size: 16, kind: 'smoke', a: -Math.PI / 2, spread: 2.5 });
          Sfx.boom(); S.shake = Math.max(S.shake, big ? 12 : 8); }
        return; }
      if (p.beam) { const o = S.f[p.own]; if (o) { p.x = o.x + o.face * 40; p.y = o.y - 46; p.dir = o.face; } }
      if (p.pull) for (const o of S.f) { if (o.i === p.own || o.lives <= 0 || o.state === 'dead') continue; const dx = p.x - o.x, dy = p.y - (o.y - 44), dd = Math.hypot(dx, dy); if (dd < 240 && dd > 10) { o.vx += dx / dd * 1500 * dt; if (!o.ground) o.vy += dy / dd * 900 * dt; } }
      if (p.meteor && p.y > this.groundBelow(S, p.x, p.y - 40) - 10) { p.dead = true; S.areas.push({ own: p.own, kind: 'burst', col: p.s === 30 ? ['#ffffff', '#e0e8ff'] : p.s === 32 ? ['#fff6a0', '#ffd34d'] : SIGC[23], x: p.x, y: p.y - 30, w: 170, h: 110, t: 0, life: 0.3, hit: H(9 * (p.cs || 1), 330, 10 * (p.cs || 1), 70), set: new Set() }); Sfx.boom(); S.shake = Math.max(S.shake, 9); return; }
      if (p.candy && p.bounce === 1 && !p.popped) { p.popped = true; }
      if (p.drag) { p.vx *= Math.exp(-p.drag * dt); if (p.vy && !p.grav) p.vy *= Math.exp(-p.drag * dt); }
      if (p.grow) p.r += p.grow * dt;
      if (p.spin !== undefined) p.spin += dt * 18 * Math.sign(p.vx || 1);
      if (p.hover && p.rain) { p.rt = (p.rt || 0) - dt; if (p.rt <= 0 && p.t > 0.25) { p.rt = p.rain; S.proj.push({ own: p.own, kind: 'sig', s: 'drop', x: p.x + R.range(-p.r, p.r), y: p.y + 12, vx: 0, vy: 700, r: 6, life: 0.8, t: 0, set: new Set(), tick: {}, cs: p.cs, hit: H(1.6 * p.cs, 120, 2, -60) }); } }
      if (p.home) { const tg = S.f.filter(o => o.i !== p.own && o.lives > 0 && o.state !== 'dead').sort((a, b) => dist(a.x, a.y - 40, p.x, p.y) - dist(b.x, b.y - 40, p.x, p.y))[0]; if (tg && p.t > 0.15) { const a = Math.atan2(tg.y - 44 - p.y, tg.x - p.x), sp = Math.hypot(p.vx, p.vy) + 260 * dt; let cur = Math.atan2(p.vy, p.vx), dA = ((a - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI; cur += clamp(dA, -3.2 * dt, 3.2 * dt); p.vx = Math.cos(cur) * Math.min(760, sp); p.vy = Math.sin(cur) * Math.min(760, sp); } }
      if (p.boom) { p.vx -= p.boom * 2300 * dt; const o = S.f[p.own]; if (p.t > 0.4 && o && Math.abs(o.x - p.x) < 40 && Math.abs(o.y - 44 - p.y) < 60) p.dead = true; if (p.t > 0.3) p.y += ((o ? o.y - 44 : p.y) - p.y) * Math.min(1, dt * 3); }
      if (p.ground && p.t > 0.02) { const gy = this.groundBelow(S, p.x, p.y - 4); if (gy - p.y > 30) p.t = p.life; else p.y = gy; if (Math.random() < 0.5) this.pushPart(S, p.x, p.y - 10, 1, { col: SIGC[7], v: 120, life: 0.35, a: -Math.PI / 2, spread: 0.8 }); }
      if ((p.grav || p.s === 'drop') && p.vy >= 0) {
        const gy = this.groundBelow(S, p.x, p.y - p.vy * dt - 1);
        if (p.y + p.r * 0.6 >= gy) {
          if (p.bounce && !(p.candy && p.bounce <= 1)) { p.bounce--; p.y = gy - p.r * 0.6; p.vy = -520; Sfx.tone(500, 0.04, 'square', 0.03); if (p.bounce <= 0) p.dead = true; }
          else if (p.candy) { p.dead = true; S.areas.push({ own: p.own, kind: 'burst', col: SIGC[24], x: p.x, y: gy - 40, w: 150, h: 100, t: 0, life: 0.3, hit: H(9 * (p.cs || 1), 320, 10 * (p.cs || 1), 60), set: new Set() }); Sfx.boom(); }
          else if (p.lob && (p.s === 17 || p.s === 21)) { p.dead = true; S.proj.push({ own: p.own, kind: 'sig', s: p.s === 17 ? 'toxic' : 'inkp', x: p.x, y: gy - 8, vx: 0, vy: 0, r: p.s === 17 ? 52 : 34, life: p.s === 17 ? 2.2 : 1.4, t: 0, set: new Set(), tick: {}, cs: 1, pierce: true, every: 0.45, hit: H(2.5, 150, 2, 80), stun: p.s === 21 ? 0.2 : 0 }); Sfx.noise(0.3, 600, 0.08, 'lowpass'); }
          else if (p.lob) { p.dead = true; S.proj.push({ own: p.own, kind: 'sig', s: 'lava', x: p.x, y: gy - 8, vx: 0, vy: 0, r: 46, life: 1.6, t: 0, set: new Set(), tick: {}, cs: 1, pierce: true, every: 0.4, hit: H(3, 200, 3, 80) }); Sfx.noise(0.3, 600, 0.08, 'lowpass'); }
          else p.dead = true;
        }
      }
      if (!p.art && p.s !== 'drop' && p.s !== 'lava' && p.s !== 'bullet' && p.s !== 'rocket' && Math.random() < 0.6) this.pushPart(S, p.x - (p.vx || 0) * 0.02, p.y, 1, { col: SIGC[p.s] || ['#fff'], v: 60, life: 0.35, spread: 3 });
    },
    drawSig(g, p, t) {
      const C = SIGC[p.s] || ['#9fd0ff', '#ffffff'];
      g.save(); g.translate(p.x, p.y);
      if (p.art && BRAWLX.PROJ[p.art]) { try { BRAWLX.PROJ[p.art].call(this, g, p, t); } finally { g.restore(); } return; }
      switch (p.s) {
        case 'mine': { const armed = p.landed && p.t > 0.6, bl = armed ? (Math.sin(p.t * 18) > 0) : (Math.sin(p.t * 6) > 0.6);
          g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(2, 4, 18, 5, 0, 0, 7); g.fill();
          const mg = g.createLinearGradient(-16, 0, 16, 0); mg.addColorStop(0, '#2a2a30'); mg.addColorStop(0.35, '#8a8a96'); mg.addColorStop(1, '#1a1a1e'); g.fillStyle = mg; g.beginPath(); g.ellipse(0, 0, 16, 6, 0, 0, Math.PI); g.lineTo(-16, -4); g.ellipse(0, -4, 16, 6, 0, Math.PI, 0, true); g.closePath(); g.fill();
          g.fillStyle = '#5a5a64'; g.beginPath(); g.ellipse(0, -4, 16, 6, 0, 0, 7); g.fill(); g.fillStyle = p.col[0]; g.beginPath(); g.ellipse(0, -5, 9, 3.4, 0, 0, 7); g.fill();
          if (bl) { g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, 0, -8, 14, armed ? 'rgba(255,60,40,0.8)' : p.col[0] + 'aa'); g.restore(); } g.fillStyle = bl ? (armed ? '#ff3a2a' : '#ffffff') : '#5a1a1a'; g.beginPath(); g.arc(0, -8, 3, 0, 7); g.fill(); break; }
        case 'cloud': { const fade = Math.min(1, p.t * 4, (p.life - p.t) * 2); g.globalAlpha = fade * 0.85;
          for (let k = 0; k < 9; k++) { const a = k * 0.7 + p.t * 0.6, rr = p.r * (0.38 + (k % 3) * 0.09), px = Math.cos(a) * p.r * 0.55, py = Math.sin(a * 1.3) * p.r * 0.22; const cg = g.createRadialGradient(px - rr * 0.3, py - rr * 0.3, 0, px, py, rr); cg.addColorStop(0, p.col[0]); cg.addColorStop(1, p.col[1] + '00'); g.fillStyle = cg; g.beginPath(); g.arc(px, py, rr, 0, 7); g.fill(); }
          g.globalAlpha = 1; break; }
        case 4: for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(${k % 2 ? '200,205,215' : '150,155,165'},${0.55 * (1 - p.t / p.life)})`; g.beginPath(); g.arc(Math.cos(k * 1.7 + t * 2) * p.r * 0.5, Math.sin(k * 2.3 + t * 2) * p.r * 0.4, p.r * 0.6, 0, 7); g.fill(); } break;
        case 5: for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#8a9ab0' : '#a8b8cc'; g.beginPath(); g.arc((k - 1.5) * p.r * 0.5, Math.sin(k * 2) * 6, p.r * 0.55, 0, 7); g.fill(); } break;
        case 30: g.rotate(p.t * 12); g.fillStyle = '#4a5626'; g.strokeStyle = '#1a1e10'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#8a9a3e'; g.fillRect(-p.r * 0.9, -2, p.r * 1.8, 4); g.fillStyle = '#c8c8c8'; g.fillRect(-3, -p.r - 6, 6, 7); g.strokeStyle = '#c8c8c8'; g.beginPath(); g.arc(5, -p.r - 4, 4, 0, 7); g.stroke(); if (Math.floor(p.t * 12) % 2) { g.fillStyle = '#ffe680'; g.beginPath(); g.arc(0, -p.r - 8, 3, 0, 7); g.fill(); } break;
        case 31: { const fl = Math.sin(p.t * 30 + (p.flap || 0) * 2) * 0.6; g.scale(Math.sign(p.vx) || 1, 1); g.fillStyle = '#1a1020'; g.strokeStyle = '#d0243e'; g.lineWidth = 1.5; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-p.r * 0.6, sd * p.r * (1.1 + fl), -p.r * 1.3, sd * p.r * (0.9 + fl)); g.quadraticCurveTo(-p.r * 0.9, sd * p.r * 0.4, -p.r * 1.2, sd * p.r * 0.2); g.quadraticCurveTo(-p.r * 0.5, sd * p.r * 0.2, 0, 0); g.fill(); g.stroke(); } g.beginPath(); g.ellipse(0, 0, p.r * 0.45, p.r * 0.35, 0, 0, 7); g.fill(); g.fillStyle = '#ff3a4a'; g.beginPath(); g.arc(p.r * 0.2, -p.r * 0.08, 2, 0, 7); g.fill(); break; }
        case 32: { g.shadowColor = '#fff3a0'; g.shadowBlur = 20; g.strokeStyle = '#fffbe0'; g.lineWidth = 6; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(0, -260); for (let q = 1; q <= 6; q++) g.lineTo((q % 2 ? 1 : -1) * 16, -260 + q * 44); g.lineTo(0, 10); g.stroke(); g.strokeStyle = '#ffd34d'; g.lineWidth = 2.5; g.stroke(); g.shadowBlur = 0; break; }
        case 'bullet': { const d = Math.sign(p.vx) || 1; g.rotate(Math.atan2(p.vy, p.vx)); const tr = g.createLinearGradient(-70, 0, 0, 0); tr.addColorStop(0, 'rgba(255,220,120,0)'); tr.addColorStop(1, 'rgba(255,240,180,0.85)'); g.strokeStyle = tr; g.lineWidth = 3; g.beginPath(); g.moveTo(-70, 0); g.lineTo(0, 0); g.stroke();
          g.fillStyle = '#c89a3a'; MGH.rr(g, -7, -2.6, 9, 5.2, 1.5); g.fill(); g.fillStyle = '#e8d0a0'; g.beginPath(); g.moveTo(2, -2.6); g.quadraticCurveTo(8, 0, 2, 2.6); g.closePath(); g.fill(); MGH.glow(g, 0, 0, 10, 'rgba(255,230,140,0.6)'); void d; break; }
        case 'rocket': { const d = Math.sign(p.vx) || 1, sc = p.big ? 1.35 : 1; g.scale(d * sc, sc);
          const fl = 0.7 + Math.random() * 0.5; const fg = g.createLinearGradient(-58 * fl, 0, -20, 0); fg.addColorStop(0, 'rgba(255,120,30,0)'); fg.addColorStop(0.5, 'rgba(255,170,40,0.9)'); fg.addColorStop(1, '#fffbe0'); g.fillStyle = fg; g.beginPath(); g.moveTo(-20, -5); g.quadraticCurveTo(-40, -8, -58 * fl, 0); g.quadraticCurveTo(-40, 8, -20, 5); g.closePath(); g.fill();
          g.fillStyle = '#3a4620'; g.strokeStyle = 'rgba(14,10,22,0.9)'; g.lineWidth = 1.5; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(-14, 0); g.lineTo(-22, sd * 11); g.lineTo(-10, sd * 5); g.closePath(); g.fill(); g.stroke(); }
          const bg = g.createLinearGradient(0, -6, 0, 6); bg.addColorStop(0, '#9aaa6a'); bg.addColorStop(0.5, '#56662e'); bg.addColorStop(1, '#2a3414'); g.fillStyle = bg; MGH.rr(g, -20, -5.5, 30, 11, 3); g.fill(); g.stroke();
          g.fillStyle = '#e8c030'; g.fillRect(-4, -5.5, 4, 11); const hg = g.createLinearGradient(0, -6, 0, 6); hg.addColorStop(0, '#ff8a6a'); hg.addColorStop(1, '#8a1a10'); g.fillStyle = hg; g.beginPath(); g.moveTo(10, -5.5); g.quadraticCurveTo(22, -4, 26, 0); g.quadraticCurveTo(22, 4, 10, 5.5); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-18, -4, 26, 1.6); break; }
        case 'wtoss': g.rotate(p.spinA || 0); g.translate(-(p.W.len || 20) * 0.5, 0); WDRAW(g, p.W, t); break;
        case 'drop': g.fillStyle = '#7ac0ff'; g.beginPath(); g.ellipse(0, 0, 3, 8, 0, 0, 7); g.fill(); break;
        case 6: g.rotate(p.spin || 0); g.fillStyle = C[0]; g.beginPath(); g.moveTo(p.r * 1.4, 0); g.lineTo(-p.r * 0.6, -p.r * 0.7); g.lineTo(-p.r * 0.9, p.r * 0.5); g.closePath(); g.fill(); g.strokeStyle = C[1]; g.lineWidth = 2; g.stroke(); break;
        case 7: g.strokeStyle = '#3a8a2a'; g.lineWidth = 6; g.beginPath(); for (let k = 0; k <= 8; k++) { const xx = -Math.sign(p.vx) * k * 8; g.lineTo(xx, -10 - Math.sin(k + t * 12) * 6 - k); } g.stroke(); g.fillStyle = '#ff8ab8'; g.beginPath(); g.arc(0, -14, 8, 0, 7); g.fill(); g.fillStyle = '#ffe680'; g.beginPath(); g.arc(0, -14, 3, 0, 7); g.fill(); break;
        case 8: MGH.glow(g, 0, 0, p.r * 2.5, 'rgba(180,230,255,0.6)'); g.scale(Math.sign(p.vx) || 1, 1); g.fillStyle = '#e8f8ff'; g.beginPath(); g.moveTo(p.r * 2.4, 0); g.lineTo(-p.r, -p.r * 0.6); g.lineTo(-p.r * 0.6, 0); g.lineTo(-p.r, p.r * 0.6); g.closePath(); g.fill(); g.strokeStyle = '#8fd8ff'; g.lineWidth = 2; g.stroke(); break;
        case 9: MGH.glow(g, 0, 0, p.r * 3, 'rgba(255,240,140,0.7)'); g.strokeStyle = '#fff6a0'; g.lineWidth = 4; g.beginPath(); for (let k = 0; k < 7; k++) g.lineTo(-Math.sign(p.vx) * k * 14, (k % 2 ? -1 : 1) * R.range(4, 12)); g.stroke(); g.strokeStyle = '#b07aff'; g.lineWidth = 1.5; g.stroke(); break;
        case 11: case 'lava':
          if (p.s === 'lava') { const k = 1 - p.t / p.life; g.fillStyle = `rgba(255,90,20,${0.8 * k})`; g.beginPath(); g.ellipse(0, 4, p.r, 10, 0, 0, 7); g.fill(); g.fillStyle = `rgba(255,200,60,${0.8 * k})`; g.beginPath(); g.ellipse(0, 2, p.r * 0.6, 5, 0, 0, 7); g.fill(); if (Math.random() < 0.3) MGH.spark(g, R.range(-p.r, p.r), -R.range(4, 20), 2, '#ffb13d'); }
          else { MGH.glow(g, 0, 0, p.r * 2.6, 'rgba(255,120,40,0.6)'); g.fillStyle = '#5a2a1a'; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.fillStyle = '#ff7a2a'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(Math.cos(k * 2 + t * 3) * p.r * 0.4, Math.sin(k * 2 + t * 3) * p.r * 0.4, p.r * 0.32, 0, 7); g.fill(); } }
          break;
        case 12: MGH.glow(g, 0, 0, p.r * 3, 'rgba(255,240,170,0.8)'); MGH.star(g, 0, 0, p.r * 1.2, '#fff6c8', t * 6, false); break;
        case 13: MGH.glow(g, 0, 0, p.r * 2, 'rgba(150,130,255,0.5)'); g.rotate(t * 16); g.fillStyle = '#e8e2ff'; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.fillStyle = 'rgba(40,30,90,1)'; g.beginPath(); g.arc(p.r * 0.45, -p.r * 0.1, p.r * 0.85, 0, 7); g.fill(); break;
        case 'crescent': { g.scale(Math.sign(p.vx) || 1, 1); MGH.glow(g, 0, 0, p.r * 2, p.col + '99'); g.fillStyle = p.col; g.beginPath(); g.arc(-p.r * 0.4, 0, p.r * 1.2, -1.1, 1.1); g.arc(-p.r * 0.9, 0, p.r * 1.0, 1.0, -1.0, true); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(-p.r * 0.4, 0, p.r * 1.1, -0.8, 0.8); g.arc(-p.r * 0.7, 0, p.r * 1.0, 0.7, -0.7, true); g.closePath(); g.fill(); break; }
        case 'wbolt': MGH.glow(g, 0, 0, p.r * 2.5, p.col + 'aa'); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, p.r * 0.6, 0, 7); g.fill(); g.fillStyle = p.col; g.beginPath(); g.arc(0, 0, p.r * 0.4, 0, 7); g.fill(); break;
        case 'wthrow': g.rotate(t * 20); g.fillStyle = p.col; g.strokeStyle = p.col2 || '#000'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -p.r); g.quadraticCurveTo(p.r, -p.r * 0.2, p.r * 0.2, p.r * 0.2); g.lineTo(0, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#7a4a1a'; g.fillRect(-3, -2, 6, p.r); break;
        case 'toxic': case 'inkp': { const k = 1 - p.t / p.life, c = p.s === 'toxic' ? '140,255,60' : '30,40,160'; g.fillStyle = `rgba(${c},${0.7 * k})`; g.beginPath(); g.ellipse(0, 4, p.r, 10, 0, 0, 7); g.fill(); for (let q = 0; q < 3; q++) { g.fillStyle = `rgba(${c},${0.6 * k})`; g.beginPath(); g.arc(Math.sin(t * 3 + q * 2) * p.r * 0.6, -6 - ((t * 30 + q * 10) % 26), 4, 0, 7); g.fill(); } break; }
        case 15: MGH.glow(g, 0, 0, p.r * 3.2, 'rgba(150,100,255,0.45)'); g.rotate(t * 5); for (let q = 0; q < 3; q++) { g.strokeStyle = `rgba(200,170,255,${0.8 - q * 0.2})`; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, p.r * (0.6 + q * 0.4), q, q + 4); g.stroke(); } g.fillStyle = '#1a0a3a'; g.beginPath(); g.arc(0, 0, p.r * 0.45, 0, 7); g.fill(); break;
        case 16: g.scale(Math.sign(p.vx) || 1, 1); for (let q = 0; q < 3; q++) { g.strokeStyle = `rgba(255,${150 + q * 40},232,${0.9 - q * 0.25})`; g.lineWidth = 5 - q; g.beginPath(); g.arc(-q * 14, 0, p.r - q * 6, -1.0, 1.0); g.stroke(); } break;
        case 17: case 21: MGH.glow(g, 0, 0, p.r * 2.4, p.s === 17 ? 'rgba(160,255,80,0.6)' : 'rgba(60,70,255,0.5)'); g.fillStyle = p.s === 17 ? '#7adf3a' : '#14143a'; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.fillStyle = p.s === 17 ? '#e8ff8a' : '#5a6aff'; g.beginPath(); g.arc(-p.r * 0.3, -p.r * 0.3, p.r * 0.3, 0, 7); g.fill(); break;
        case 20: { const k = Math.min(1, p.t * 4); g.globalAlpha *= 0.85; const gr = g.createRadialGradient(0, 0, 4, 0, 0, p.r * k); gr.addColorStop(0, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(120,255,230,0.55)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, p.r * k, 0, 7); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, p.r * k, 0, 7); g.stroke(); g.rotate(t * 2); g.strokeStyle = '#ffd34d'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -p.r * 0.6 * k); g.moveTo(0, 0); g.rotate(t * 6); g.lineTo(0, -p.r * 0.4 * k); g.stroke(); break; }
        case 22: { const gr = g.createRadialGradient(-p.r * 0.3, -p.r * 0.3, 2, 0, 0, p.r); gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.6, 'rgba(255,200,240,0.25)'); gr.addColorStop(1, 'rgba(140,220,255,0.7)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2; g.stroke(); break; }
        case 23: MGH.glow(g, 0, 0, p.r * 3, 'rgba(255,170,60,0.7)'); g.fillStyle = '#5a3a2a'; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.fillStyle = '#ffb03a'; g.beginPath(); g.arc(-p.r * 0.3, -p.r * 0.3, p.r * 0.4, 0, 7); g.fill(); for (let q = 0; q < 4; q++) { g.fillStyle = `rgba(255,${150 + q * 20},60,${0.7 - q * 0.15})`; g.beginPath(); g.arc(-p.vx * 0.02 * q, -p.vy * 0.03 * q - q * 6, p.r * (0.8 - q * 0.15), 0, 7); g.fill(); } break;
        case 24: g.rotate(p.spin || 0); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.strokeStyle = '#ff5a8a'; g.lineWidth = 4; g.beginPath(); for (let a = 0; a < 7; a += 0.2) g.lineTo(Math.cos(a) * a * p.r / 7, Math.sin(a) * a * p.r / 7); g.stroke(); g.fillStyle = '#7ad8ff'; g.fillRect(-2, p.r * 0.8, 4, p.r * 0.9); break;
        case 25: g.fillStyle = '#2a6a2a'; for (let q = -2; q <= 2; q++) { g.beginPath(); g.moveTo(q * 10 - 6, 0); g.lineTo(q * 10, -p.r * 1.4 - Math.abs(Math.sin(t * 10 + q)) * 10); g.lineTo(q * 10 + 6, 0); g.fill(); } g.fillStyle = '#e8324a'; g.beginPath(); g.arc(0, -p.r * 1.2, 6, 0, 7); g.fill(); break;
        case 27: g.rotate(p.spin || 0); g.fillStyle = '#fff'; g.strokeStyle = '#e8324a'; g.lineWidth = 1.5; for (let q = 0; q < 4; q++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(p.r * 1.4, -p.r * 0.4); g.lineTo(p.r * 0.5, p.r * 0.2); g.closePath(); g.fill(); g.stroke(); } break;
        case 18: case 28: { const L = p.beam || 400, d2 = p.dir || 1, k = 1 - p.t / p.life, c0 = p.s === 28 ? '#ff3ad8' : '#ff6a7a', c1 = p.s === 28 ? '#3affe8' : '#6a9aff'; g.scale(d2, 1); g.globalAlpha *= k; g.fillStyle = c0; g.fillRect(0, -14 * k, L, 28 * k); g.fillStyle = c1; g.fillRect(0, -6 * k, L, 12 * k); g.fillStyle = '#fff'; g.fillRect(0, -2, L, 4); break; }
        case 29: { g.scale(Math.sign(p.vx) || 1, 1); g.fillStyle = '#ffd02a'; g.beginPath(); g.ellipse(0, 0, 10, 7, 0, 0, 7); g.fill(); g.fillStyle = '#2a2a1a'; g.fillRect(-3, -7, 3, 14); g.fillRect(3, -7, 2, 14); g.fillStyle = 'rgba(255,255,255,0.8)'; const w = Math.sin(t * 50) * 4; g.beginPath(); g.ellipse(-2, -9 - w * 0.3, 6, 3 + Math.abs(w) * 0.4, -0.4, 0, 7); g.fill(); break; }
        case 14: g.rotate(p.spin || 0); g.fillStyle = '#9aa6b4'; for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * Math.PI / 4); g.fillRect(-4, -p.r - 5, 8, 8); g.restore(); } g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.fillStyle = '#4a5666'; g.beginPath(); g.arc(0, 0, p.r * 0.35, 0, 7); g.fill(); break;
      }
      g.restore();
    },
    projHit(p) {
      const cs = p.cs || 1;
      if (p.kind === 'sig') return p.hit;
      return { cyclone: H(5.5 * cs, 370, 11 * cs, 66), wave: H(8 * cs, 330, 10 * cs, 55), orb: H(7 * cs, 300, 9 * cs, 45), fire: H(7.5 * cs, 295, 9.2 * cs, 40), boulder: H(10.5 * cs, 350, 10.5 * cs, 45) }[p.kind];
    },

    // ------------------------------------------------------------ hazards
    startHazard(m, S) {
      if (!HAZ.length) { S.hazNext = 1e9; return; }
      let kind = R.pick(HAZ.filter(k => k !== S.hazLast)); S.hazLast = kind;
      S.haz = { kind, t: 0, dur: kind === 'gale' ? 5.5 : kind === 'lightning' ? 5 : 4.5, next: 0.6, dir: R.pick([-1, 1]) };
      S.banner = { text: HAZNAME[kind] + (kind === 'gale' ? (S.haz.dir > 0 ? ' →' : ' ←') : ''), t: 0 };
      if (kind === 'lightning') Sfx.thunder(); else Sfx.tone(300, 0.4, 'sawtooth', 0.04, -100);
    },
    tickHazard(m, S, dt) {
      const h = S.haz; h.t += dt; h.next -= dt;
      if (h.kind === 'gale') { S.wind = h.dir * Math.min(1, h.t, h.dur - h.t) * 1; if (Math.random() < 0.5) this.pushPart(S, h.dir > 0 ? S.cam.x - 800 : S.cam.x + 800, R.range(100, 900), 1, { col: 'rgba(255,255,255,0.6)', v: 900, a: h.dir > 0 ? 0 : Math.PI, spread: 0.05, life: 1.6, kind: 'streak', drag: 0 }); }
      if (h.next <= 0 && h.t < h.dur - 0.6) {
        if (h.kind === 'meteor') { h.next = 0.34; const x = R.range(STAGE.x0 - 80, STAGE.x1 + 80); S.warn.push({ kind: 'meteor', x, y: this.groundBelow(S, x, 0), t: 0, warn: 0.95 }); }
        if (h.kind === 'crystal') { h.next = 0.16; const x = R.range(STAGE.x0 - 100, STAGE.x1 + 100); S.warn.push({ kind: 'crystal', x, y: this.groundBelow(S, x, 0), t: 0, warn: 0.6 }); }
        if (h.kind === 'lightning') { h.next = 0.9; const alive = S.f.filter(f => f.lives > 0 && f.state !== 'dead'); const x = alive.length && Math.random() < 0.7 ? R.pick(alive).x + R.range(-60, 60) : R.range(STAGE.x0, STAGE.x1); S.warn.push({ kind: 'bolt', x, y: 0, t: 0, warn: 1.0 }); }
      }
      if (h.t >= h.dur) { S.haz = null; S.wind = 0; S.hazNext = R.range(22, 30); }
    },
    groundBelow(S, x, y) {
      let best = 1300;
      for (const p of this.plats(S)) if (x >= p.x0 && x <= p.x1 && p.y > y && p.y < best) best = p.y;
      if (x >= STAGE.x0 && x <= STAGE.x1 && STAGE.y > y && STAGE.y < best) best = STAGE.y;
      return best;
    },
    tickWarn(m, S, dt) {
      for (const w of S.warn) {
        w.t += dt;
        if (!w.fired && w.t >= w.warn) {
          w.fired = true;
          if (w.kind === 'meteor') { S.areas.push({ own: -1, kind: 'boom', x: w.x, y: w.y - 40, w: 150, h: 110, t: 0, life: 0.16, hit: H(11, 360, 9, 70), set: new Set(), hazard: true }); this.pushPart(S, w.x, w.y - 10, 26, { col: ['#ffe680', '#ff8a3d', '#ff3d1f', '#5a3a2a'], v: 420, life: 0.7, up: 120, grav: 900 }); S.shake = Math.max(S.shake, 8); Sfx.boom(); }
          if (w.kind === 'crystal') { S.areas.push({ own: -1, kind: 'shard', x: w.x, y: w.y - 30, w: 60, h: 70, t: 0, life: 0.1, hit: H(6, 260, 6.5, 80), set: new Set(), hazard: true }); this.pushPart(S, w.x, w.y - 8, 10, { col: ['#bff4ff', '#8fd8ff', '#ffffff'], v: 260, life: 0.5, up: 100, grav: 900, kind: 'spark', size: 2.5 }); Sfx.tone(1800 + Math.random() * 800, 0.08, 'triangle', 0.04); }
          if (w.kind === 'bolt') { S.areas.push({ own: -1, kind: 'bolt', x: w.x, y: 500, w: 80, h: 1400, t: 0, life: 0.18, hit: H(13, 400, 9.5, 90), set: new Set(), hazard: true }); S.flash = 0.15; S.shake = Math.max(S.shake, 12); Sfx.thunder(); }
        }
      }
      S.warn = S.warn.filter(w => w.t < w.warn + 0.35);
    },

    // ------------------------------------------------------------ main loop
    update(m, S, dt) {
      // slow motion for the final blow
      if (S.endT >= 0) { S.endT += dt; dt *= 0.3; if (S.endT > 1.6) { m.finish(this.score(m, S)); return; } }
      S.hitstopG = Math.max(0, S.hitstopG - dt);
      S.shake = Math.max(0, S.shake - dt * 40); S.flash = Math.max(0, S.flash - dt);
      if (S.banner) { S.banner.t += dt; if (S.banner.t > 2.4) S.banner = null; }
      if (!S.haz) { S.hazNext -= dt; if (S.hazNext <= 0 && m.t > 10) this.startHazard(m, S); } else this.tickHazard(m, S, dt);
      this.tickWarn(m, S, dt);
      this.tickTraps(m, S, dt);
      for (const f of S.f) this.tickFighter(m, S, f, dt);
      // pillars (Pebble's up+B) rise, carry, crumble
      for (const p of S.pillars) {
        p.t += dt;
        if (p.rising) {
          const ny = Math.max(p.target, p.y - 1100 * dt), dy = ny - p.y; p.y = ny;
          for (const f of S.f) if (f.ground === p || (f.i === p.own && f.state !== 'hit' && Math.abs(f.x - (p.x0 + p.x1) / 2) < 50 && f.y >= p.y - 4 && f.y <= p.base + 20)) { f.y = p.y; f.vy = 0; f.ground = p; }
          const box = { x0: p.x0, x1: p.x1, y0: p.y - 10, y1: p.y + 60 }; this.hitRectPillar(m, S, p, box);
          if (ny <= p.target || dy === 0) p.rising = false;
        }
        if (p.t > p.life - 0.3) p.solid = p.t < p.life;
      }
      for (const p of S.pillars) if (p.t >= p.life) { this.pushPart(S, (p.x0 + p.x1) / 2, p.y + 40, 14, { col: ['#a88a6a', '#7a5a3a'], v: 200, life: 0.6, grav: 900 }); for (const f of S.f) if (f.ground === p) f.ground = null; }
      S.pillars = S.pillars.filter(p => p.t < p.life);
      // areas
      for (const a of S.areas) {
        a.t += dt; if (a.vx) a.x += a.vx * dt; if (a.vy) a.y += a.vy * dt;
        if (a.groundY !== undefined && (a.x < STAGE.x0 - 10 || a.x > STAGE.x1 + 10)) a.t = a.life; // quakes only travel along the ground
        const box = this.rect(a.x, a.y, a.w, a.h);
        this.hitRect(m, S, a.own, box, a.hit, a.set, t => a.kind === 'bolt' ? (Math.sign(t.x - a.x) || 1) : a.vx ? Math.sign(a.vx) : (Math.sign(t.x - a.x) || 1), 1, { hazard: a.hazard, strike: a.eff });
        if (a.kind === 'quake' && Math.random() < 0.6) this.pushPart(S, a.x, a.groundY, 2, { col: ['#a88a6a', '#7a5a3a'], v: 150, life: 0.4, a: -Math.PI / 2, spread: 0.6, grav: 800 });
      }
      S.areas = S.areas.filter(a => a.t < a.life);
      // projectiles
      for (const p of S.proj) {
        p.t += dt;
        if (p.grav) p.vy += p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind === 'boulder') p.rot += p.vx * dt * 0.02;
        if (p.kind === 'sig') { this.sigTick(m, S, p, dt); if (p.harmless) continue; }
        if (p.kind === 'wave') { // rides along its platform and falls off the end
          const pl = p.plat, x0 = pl === 'stage' ? STAGE.x0 : pl.x0, x1 = pl === 'stage' ? STAGE.x1 : pl.x1;
          if (p.x < x0 - 10 || p.x > x1 + 10) p.t = p.life;
          if (Math.random() < 0.7) this.pushPart(S, p.x, p.y - 20, 1, { col: ['#bfe6ff', '#ffffff'], v: 140, life: 0.4, a: -Math.PI / 2, spread: 0.8, grav: 600 });
        }
        const box = p.kind === 'wave' ? this.rect(p.x, p.y - 30, p.r * 1.6, 64) : this.rect(p.x, p.y, p.r * 1.7, p.r * 1.7);
        if (p.own >= 0) this.hitSwitch(m, S, p.own, box);
        for (const t of S.f) {
          if (t.i === p.own || t.lives <= 0 || t.state === 'dead' || p.dead) continue;
          if (!this.overlap(box, this.hurtbox(t))) continue;
          if (p.kind === 'cyclone') {
            // multi-hit: draws the target in, then the last gust launches
            if ((p.tick[t.i] || 0) > 0) continue;
            p.count[t.i] = (p.count[t.i] || 0) + 1; p.tick[t.i] = p.multi;
            if (p.count[t.i] < 4) { if (t.inv <= 0 && t.shield <= 0) { t.pct = Math.min(999, t.pct + 2.2 * p.cs); t.vx = p.vx * 0.9; t.vy = -140; t.state = 'hit'; t.hitstun = 0.16; t.ground = null; t.hurtFlash = 0.15; this.pushPart(S, t.x, t.y - 40, 4, { col: '#ffffff', v: 150, life: 0.3, kind: 'spark', size: 2 }); Sfx.tone(900, 0.04, 'triangle', 0.03); } else if (t.shield > 0) { p.own = t.i; p.vx = -p.vx; } }
            else { this.applyHit(m, S, p.own, t.i, this.projHit(p), Math.sign(p.vx) || 1, 1, { proj: true, strike: p.eff }); p.dead = true; }
            continue;
          }
          if (p.pierce) { if ((p.tick[t.i] || 0) > 0) continue; p.tick[t.i] = p.every; }
          else { if (p.set.has(t.i)) continue; p.set.add(t.i); }
          const r = this.applyHit(m, S, p.own, t.i, this.projHit(p), Math.sign(p.vx) || 1, 1, { proj: true, strike: p.eff });
          if (r && r !== 'shield' && p.stun) { t.hitstun += p.stun; if (p.freeze) { t.frozen = p.stun + 0.2; this.say(S, 'FROZEN!', t.x, t.y - 110, '#bfe8ff', 22); } }
          if (r === 'shield' && p.pierce) { p.own = t.i; p.vx = -p.vx; continue; }
          if (r === 'shield') { p.own = t.i; p.vx = -p.vx * 1.1; p.set = new Set([t.i]); continue; }
          if (p.kind !== 'wave' && !p.pierce) p.dead = true;
        }
        if (p.tick) for (const k in p.tick) p.tick[k] -= dt;
        // fireballs and boulders hit the ground
        if ((p.kind === 'boulder' || p.kind === 'orb' || p.kind === 'fire') && p.vy >= 0) {
          const gy = this.groundBelow(S, p.x, p.y - p.vy * dt - 1);
          if (p.y + (p.kind === 'fire' ? 0 : p.r * 0.6) >= gy) {
            p.dead = true;
            if (p.kind === 'boulder') { S.areas.push({ own: p.own, kind: 'quakeC', x: p.x, y: gy - 25, w: 110, h: 50, t: 0, life: 0.1, hit: H(6, 280, 7, 75), set: new Set(p.set) }); Sfx.thud(); S.shake = Math.max(S.shake, 5); }
          }
        }
        if (p.dead) this.pushPart(S, p.x, p.y, 14, { col: p.kind === 'fire' ? ['#ffe680', '#ff8a3d', '#ff3d1f'] : p.kind === 'boulder' ? ['#a88a6a', '#7a5a3a', '#c9a36b'] : ['#bfe6ff', '#5fb8ff', '#ffffff'], v: 280, life: 0.5, grav: 700 });
      }
      S.proj = S.proj.filter(p => !p.dead && p.t < p.life && p.x > BLAST.x0 && p.x < BLAST.x1 && p.y < BLAST.y1);
      // particles and floating text
      for (const p of S.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav || 0) * dt; p.vx *= 1 - Math.min(1, (p.drag || 0) * dt); p.vy *= 1 - Math.min(1, (p.drag || 0) * dt * 0.5); }
      S.parts = S.parts.filter(p => p.t < p.life);
      for (const t of S.texts) t.t += dt;
      S.texts = S.texts.filter(t => t.t < 0.9);
      this.camera(S, dt);
      // the end: one fighter left
      const alive = this.alive(S);
      if (alive.length <= 1 && S.endT < 0) { S.endT = 0; S.banner = { text: alive.length ? `🏆 ${m.players[alive[0].i].name} WINS!` : 'DRAW!', t: 0 }; Sfx.crowd('cheer'); }
    },
    hitRectPillar(m, S, p, box) { this.hitRect(m, S, p.own, box, H(9, 320, 9, 88), p.set, t => Math.sign(t.x - (p.x0 + p.x1) / 2) || 1); },

    tickFighter(m, S, f, dt) {
      if (f.lives <= 0) return;
      const cls = CLS[f.el], i = f.i;
      if (f.state === 'dead') {
        f.dead -= dt;
        if (f.dead <= 0) { this.spawn(f, i, false); f.mood = 'determined'; f.moodT = 1; }
        return;
      }
      f.inv = Math.max(0, f.inv - dt); f.hurtFlash = Math.max(0, f.hurtFlash - dt); f.frozen = Math.max(0, (f.frozen || 0) - dt); f.dazed = Math.max(0, (f.dazed || 0) - dt); f.shockT = Math.max(0, (f.shockT || 0) - dt); if (f.dot) { f.dot.t -= dt; f.pct = Math.min(999, f.pct + f.dot.r * dt); if (Math.random() < 0.35) this.pushPart(S, f.x + R.range(-18, 18), f.y - R.range(20, 70), 1, { col: f.dot.col, v: 60, life: 0.45, a: -Math.PI / 2, spread: 0.6 }); if (f.dot.t <= 0) f.dot = null; } BRAWLX.tickF.call(this, m, S, f, dt); if (f.buffT > 0) { f.buffT -= dt; if (f.buffT <= 0) { f.buff = null; f.pup = null; } } f.moodT -= dt; f.lastByT -= dt;
      f.cdProj -= dt; f.cdDown -= dt; f.parry = Math.max(0, (f.parry || 0) - dt); f.shield = Math.max(0, f.shield - dt); f.braceCd -= dt; f.drop -= dt; f.trail -= dt;
      if (f.hs > 0) { f.hs -= dt; return; } // hitstop: frozen for a beat on impact
      this.tickSpecials(m, S, f, dt); if (f.swingT > 0) f.swingT += dt; if (f.ghost > 0) f.ghost -= dt;
      const ax = m.axis(i).x, ay = m.axis(i).y;
      const canAct = f.state === 'idle' || f.state === 'brace';
      // ---- Y: throw your weapon away (it spins across the arena) — then you're back to your normal clan power
      if (f.wpn && f.state !== 'hit' && m.pressed(i, 'y')) {
        const W = f.wpn.d; S.proj.push({ own: f.i, kind: 'sig', s: 'wtoss', W, x: f.x + f.face * 30, y: f.y - 54, vx: f.face * 1150, vy: -120, grav: 380, r: 30, life: 1.1, t: 0, pierce: false, set: new Set(), tick: {}, cs: 1, col: W.c0, col2: W.c1, hit: H(11, 320, 10.5, 40), spinA: 0, spinV: f.face * 22 });
        f.wpn = null; this.say(S, 'THROW!', f.x, f.y - 120, W.c0, 22); Sfx.whoosh(true); if (f.state === 'atk' && f.mv && f.mv.weapon) { f.state = 'idle'; f.mv = null; }
      }
      // ---- B: tap = strike, hold = charged shot, up = recover, down = slam
      if (f.state !== 'hit') {
        if (m.pressed(i, 'b') && canAct && !f.helpless) {
          if (ay < -0.5 && !f.upUsed) { f.state = 'idle'; this.startMove(m, S, f, 'up'); }
          else if (ay > 0.5 && f.cdDown <= 0) { f.state = 'idle'; this.startMove(m, S, f, 'down'); }
          else if (ay <= 0.5 && ay >= -0.5) { f.bHeld = true; f.charge = 0; f.state = 'idle'; }
        }
        if (f.bHeld) {
          if (m.held(i, 'b')) { f.charge += dt; if (f.charge > 0.2 && Math.random() < 0.5) this.pushPart(S, f.x - f.face * 18 + R.range(-14, 14), f.y - 46 + R.range(-14, 14), 1, { col: PCOL[f.el], v: 60, life: 0.4, a: -Math.PI / 2, spread: 1 }); }
          else {
            f.bHeld = false;
            if (f.state === 'idle') {
              if (f.charge < 0.2) this.startMove(m, S, f, 'jab');
              else if (f.cdProj <= 0) this.startMove(m, S, f, 'proj', clamp((f.charge - 0.2) / 0.8, 0, 1));
            }
            f.charge = 0;
          }
        }
      }
      // ---- state
      if (f.state === 'hit') {
        f.hitstun -= dt;
        f.vx *= Math.exp(-1.25 * dt); f.vx += ax * 220 * dt; // a little drift
        if (f.trail > 0 && Math.random() < 0.8) this.pushPart(S, f.x, f.y - 40, 1, { col: f.kb > 1500 ? '#ffe680' : 'rgba(230,230,240,0.8)', v: 20, life: 0.6, size: R.range(6, 12), kind: 'smoke' });
        if (f.hitstun <= 0) { f.state = 'idle'; f.spin = 0; }
      } else if (f.state === 'atk') this.tickMove(m, S, f, dt);
      // brace: hold down on the main stage
      if (f.state === 'idle' && f.ground === 'stage' && ay > 0.6 && !f.bHeld && f.braceCd <= 0 && Math.abs(ax) < 0.3) { f.state = 'brace'; f.brace = 0; }
      if (f.state === 'brace') { f.brace += dt; f.vx *= Math.pow(0.0001, dt); if (ay <= 0.6 || f.brace > 1.6 || f.ground !== 'stage') { f.state = 'idle'; f.braceCd = 0.9; } }
      // ---- movement
      const moving = f.state === 'idle';
      const chargeSlow = f.bHeld && f.charge > 0.2 ? 0.45 : 1;
      if (moving) {
        if (ax) f.face = ax > 0 ? 1 : -1;
        if (f.ground) {
          const tv = ax * cls.run * chargeSlow * BRAWLX.spd(f);
          const acc = ax ? 3600 : 3000;
          f.vx += clamp(tv - f.vx, -acc * dt, acc * dt);
        } else {
          f.vx += ax * 1900 * dt * chargeSlow;
          const cap = cls.air * (f.helpless ? 0.7 : 1) * (f.slowT > 0 ? 0.6 : 1);
          if (Math.abs(f.vx) > cap) f.vx -= Math.sign(f.vx) * Math.min(Math.abs(f.vx) - cap, 2400 * dt);
          if (!ax) f.vx *= Math.pow(0.35, dt);
        }
        // jump
        if (m.pressed(i, 'a') && !f.helpless) {
          if (f.ground) { f.vy = -cls.jump; f.ground = null; f.jumps = cls.jumps - 1; f.shortHop = 0.13; this.pushPart(S, f.x, f.y, 8, { col: ['#e8dcc4', '#c9b48a'], v: 140, life: 0.4, a: -Math.PI / 2, spread: 1.4 }); Sfx.tone(380, 0.06, 'triangle', 0.04, 260); }
          else if (f.jumps > 0) { f.vy = -cls.dj; f.jumps--; f.spinJ = 0.35; this.pushPart(S, f.x, f.y - 10, 10, { col: PCOL[f.el], v: 160, life: 0.4, a: Math.PI / 2, spread: 1.2 }); Sfx.tone(520, 0.07, 'triangle', 0.04, 300); }
        }
        // short hop: let go of A early
        if (f.shortHop > 0) { f.shortHop -= dt; if (!m.held(i, 'a') && f.vy < -400) { f.vy *= 0.55; f.shortHop = 0; } }
        // drop through a floating platform
        if (f.ground && f.ground !== 'stage' && f.ground !== 'respawn' && ay > 0.6 && (f.pay || 0) <= 0.6) { f.dropFrom = f.ground; f.drop = 0.28; f.ground = null; f.vy = 120; }
      }
      f.pay = ay;
      // gale pushes everyone
      if (S.wind) f.vx += S.wind * (f.ground ? 520 : 760) * dt;
      // respawn platform: stand on it until you move or it fades
      if (f.ground === 'respawn') { f.respawnPlat -= dt; f.vy = 0; if (Math.abs(ax) > 0.2 || m.pressed(i, 'a') || f.respawnPlat <= 0 || f.state === 'atk') { f.ground = null; f.respawnPlat = 0; } }
      // gravity
      if (!f.ground) {
        const fast = moving && ay > 0.6 && f.vy > 0 ? 1.45 : 1;
        if (!(f.state === 'atk' && f.mvKind === 'up' && f.mvT < f.mv.st + f.mv.act && (f.mv.gen ? f.mv.ua !== 'blink' && f.mvT >= f.mv.st * 0.5 : f.el !== 3))) f.vy += GRAV * dt * (BRAWLX.has(f, 'feather') && f.vy > 0 ? 0.45 : 1); if (BRAWLX.has(f, 'feather') && !f.ground && f.jumps < 1) f.jumps = 1;
        if (f.state === 'atk' && f.mvKind === 'up' && ((f.el === 3 && !f.mv.gen) || f.mv.gen) && f.mvT < f.mv.st) f.vy = Math.min(f.vy, f.mv.gen ? 120 : 0);
        const cap = f.state === 'hit' ? 2600 : cls.fall * fast;
        if (f.vy > cap) f.vy = f.state === 'hit' ? f.vy : cap;
        if (fast > 1 && f.vy < cap) f.vy = Math.max(f.vy, cls.fall * 0.9);
      }
      this.collide(m, S, f, dt);
      if (A.cage) {
        // a closed arena: walls and ceiling bounce you back in; you're out when your HP runs out
        const c = A.cage, hard = f.state === 'hit';
        if (f.x < c.x0 + 26) { f.x = c.x0 + 26; if (f.vx < 0) { if (hard && f.vx < -500) this.wallHit(S, f, 'x'); f.vx = hard ? -f.vx * 0.45 : 0; } }
        if (f.x > c.x1 - 26) { f.x = c.x1 - 26; if (f.vx > 0) { if (hard && f.vx > 500) this.wallHit(S, f, 'x'); f.vx = hard ? -f.vx * 0.45 : 0; } }
        if (f.y - 84 < c.y0) { f.y = c.y0 + 84; if (f.vy < 0) { if (hard && f.vy < -500) this.wallHit(S, f, 'y'); f.vy = hard ? -f.vy * 0.4 : 0; } }
        if (f.pct >= A.stamina && f.hs <= 0) this.ko(m, S, f);
      } else if (f.x < BLAST.x0 || f.x > BLAST.x1 || f.y > BLAST.y1 || f.y < (BLAST.y0 > -1000 ? -380 : BLAST.y0)) this.ko(m, S, f); // KO: out of the arena — flying (or powering) off the top of the sky counts too
    },
    collide(m, S, f, dt) {
      const px = f.x, py = f.y;
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.ground === 'respawn') { f.x = px; f.y = py; return; }
      const wasGround = f.ground;
      // still standing?
      if (f.ground) {
        const g = f.ground === 'stage' ? STAGE : f.ground;
        if (f.x < g.x0 - 4 || f.x > g.x1 + 4 || (g !== STAGE && !S.pillars.includes(g) && !SOFT.includes(g)) || (g.solid === false) || g.offT > 0) f.ground = null;
        else { f.y = g.y; f.vy = 0; }
      }
      if (!f.ground && f.vy >= 0) {
        // land on the main stage
        if (py <= STAGE.y + 1 && f.y >= STAGE.y && f.x >= STAGE.x0 - 4 && f.x <= STAGE.x1 + 4) this.land(m, S, f, 'stage', STAGE.y);
        else for (const p of this.plats(S)) {
          if (f.drop > 0 && f.dropFrom === p) continue;
          if (py <= p.y + 1 && f.y >= p.y && f.x >= p.x0 - 4 && f.x <= p.x1 + 4) { this.land(m, S, f, p, p.y); break; }
        }
      }
      // the main stage is a solid block: sides and underside push you out
      if (f.ground !== 'stage' && f.y > STAGE.y + 2 && f.y - 70 < STAGE.y + STAGE.th && f.x > STAGE.x0 - 22 && f.x < STAGE.x1 + 22) {
        if (py - 70 >= STAGE.y + STAGE.th - 2 && f.vy < 0) { f.y = STAGE.y + STAGE.th + 70; f.vy = 0; } // bonk the underside
        else if (px <= STAGE.x0 - 20) { f.x = STAGE.x0 - 22; f.vx = Math.min(0, f.vx) * (f.state === 'hit' ? -0.4 : 1); }
        else if (px >= STAGE.x1 + 20) { f.x = STAGE.x1 + 22; f.vx = Math.max(0, f.vx) * (f.state === 'hit' ? -0.4 : 1); }
      }
      // ledge snap: just below the lip and heading for the stage? climb up
      if (!f.ground && f.state !== 'hit' && f.vy > -300 && f.y > STAGE.y && f.y < STAGE.y + 80) {
        const ax = m.axis(f.i).x;
        if (f.x < STAGE.x0 && f.x > STAGE.x0 - 60 && ax >= 0) { f.x = STAGE.x0 + 12; this.land(m, S, f, 'stage', STAGE.y); f.inv = Math.max(f.inv, 0.25); }
        else if (f.x > STAGE.x1 && f.x < STAGE.x1 + 60 && ax <= 0) { f.x = STAGE.x1 - 12; this.land(m, S, f, 'stage', STAGE.y); f.inv = Math.max(f.inv, 0.25); }
      }
      if (!wasGround && f.ground && f.state === 'atk' && f.mvKind === 'jab') { /* keep going */ }
    },
    land(m, S, f, g, y) {
      const hard = f.vy > 900;
      f.ground = g; f.y = y; f.vy = 0; f.jumps = CLS[f.el].jumps; f.upUsed = false; f.helpless = false;
      if (f.state === 'hit') { if (f.kb > 1000 && f.hitstun > 0.15) { f.vy = -f.kb * 0.25; f.ground = null; f.hitstun *= 0.6; f.kb *= 0.5; this.pushPart(S, f.x, y, 12, { col: ['#e8dcc4', '#ffffff'], v: 240, life: 0.4, a: -Math.PI / 2, spread: 1.4 }); return; } f.state = 'idle'; f.spin = 0; }
      f.landT = 0.12;
      if (hard) { this.pushPart(S, f.x, y, 10, { col: ['#e8dcc4', '#c9b48a'], v: 200, life: 0.45, a: -Math.PI / 2, spread: 1.5 }); Sfx.thud(); }
    },
    // ------------------------------------------------------------ arena switches and traps
    wallHit(S, f, ax) { S.shake = Math.max(S.shake, 6); Sfx.thud(); this.pushPart(S, f.x, f.y - 40, 10, { col: ['#e8dcc4', '#ffffff', '#a8a0b8'], v: 220, life: 0.4 }); f.pct = Math.min(999, f.pct + 2); },
    hitSwitch(m, S, i, box) {
      for (const w of S.sw) {
        if (w.cd > 0) continue;
        if (!this.overlap(box, { x0: w.x - 30, x1: w.x + 30, y0: w.y - 80, y1: w.y })) continue;
        w.cd = w.cdMax || 9; w.pull = 0.5; w.by = i;
        this.say(S, w.label || 'TRAP!', w.x, w.y - 110, m.players[i].color, 26); Sfx.tone(700, 0.08, 'square', 0.05); Sfx.tone(1050, 0.12, 'square', 0.05, 0, 0.08);
        A.fire(this, m, S, w, i);
      }
    },
    trap(S, o) { S.traps.push(Object.assign({ t: 0, warn: 0.7, life: 0.5, set: new Set(), own: -1 }, o)); },
    tickItems(m, S, dt) {
      S.items = S.items || []; S.itemT = (S.itemT === undefined ? 7 : S.itemT) - dt; if (S.pupCD > 0) S.pupCD -= dt;
      if (S.itemT <= 0 && S.items.length < 2) {
        S.itemT = R.range(8, 12);
        const spots = [{ x0: STAGE.x0 + 60, x1: STAGE.x1 - 60 }].concat(SOFT.map(p => ({ x0: p.x0 + 30, x1: p.x1 - 30 })));
        S.pupCD = S.pupCD === undefined ? 30 : S.pupCD; const sp = R.pick(spots), wpn = !A.items || S.pupCD > 0 || Math.random() > 0.2; if (!wpn) S.pupCD = R.range(38, 50); S.items.push({ it: wpn ? { k: 'weapon', col: '#ffe680', label: 'WEAPON!' } : { k: 'mystery', col: '#c88aff', label: 'POWER-UP!' }, x: R.range(sp.x0, sp.x1), y: (A.cage ? A.cage.y0 : STAGE.y - 700) + 20, vy: 0, t: 0, land: false });
      }
      for (const it of S.items) {
        it.t += dt;
        if (!it.land) { it.vy += 1100 * dt; const gy = this.groundBelow(S, it.x, it.y - 2); it.y += it.vy * dt; if (it.y >= gy - 20) { it.y = gy - 20; it.land = true; Sfx.thud(); } }
        for (const f of S.f) {
          if (it.dead || f.lives <= 0 || f.state === 'dead' || Math.abs(f.x - it.x) > 46 || Math.abs(f.y - 36 - it.y) > 60) continue;
          const k = it.it.k; if (k === 'weapon' && f.wpn) continue;
          it.dead = true;
          (S.pfx = S.pfx || []).push({ x: it.x, y: it.y, t0: m.t, k, col: k === 'weapon' ? '#ffd34d' : it.it.col });
          if (k === 'weapon') { const W = HERO_WEAPON(f.hero); f.wpn = { d: W, uses: W.uses || 12, t: 22 }; this.say(S, W.name.toUpperCase() + '!', f.x, f.y - 120, W.c0, 26); Sfx.tone(880, 0.1, 'triangle', 0.07); Sfx.tone(1320, 0.14, 'triangle', 0.06, 0, 0.08); this.pushPart(S, it.x, it.y, 20, { col: [W.c0, W.c1, '#ffffff'], v: 300, life: 0.5 }); continue; }
          const U = BRAWLX.grab.call(this, m, S, f, { H }), uk = U.icon; S.pfx[S.pfx.length - 1].k = uk; S.pfx[S.pfx.length - 1].col = U.col;
          this.say(S, U.name.toUpperCase() + '!', f.x, f.y - 130, U.col, 26); this.say(S, U.desc, f.x, f.y - 100, '#ffffff', 15); Sfx.coin(); this.pushPart(S, it.x, it.y, 18, { col: [U.col, '#ffffff'], v: 260, life: 0.5 }); continue;
          this.say(S, it.it.label, f.x, f.y - 120, it.it.col, 26); Sfx.coin(); this.pushPart(S, it.x, it.y, 16, { col: [it.it.col, '#ffffff'], v: 260, life: 0.5 });
        }
      }
      S.items = S.items.filter(it => !it.dead && it.t < 16);
    },
    drawItems(g, S, t) {
      for (const it of S.items || []) {
        if (it.t > 14 && Math.floor(t * 10) % 2) continue;
        const k = it.it.k, col = k === 'weapon' ? '#ffd34d' : it.it.col, bob = it.land ? Math.sin(t * 4 + it.x) * 5 : 0, y = it.y - 8 + bob;
        if (!it.land) { // a little striped parachute
          g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(it.x - 20, y - 14); g.lineTo(it.x - 30, y - 62); g.moveTo(it.x + 20, y - 14); g.lineTo(it.x + 30, y - 62); g.moveTo(it.x, y - 22); g.lineTo(it.x, y - 70); g.stroke();
          for (let q = 0; q < 4; q++) { g.fillStyle = q % 2 ? '#ffffff' : col; g.beginPath(); g.moveTo(it.x, y - 92); g.arc(it.x, y - 62, 34, Math.PI + q * Math.PI / 4, Math.PI + (q + 1) * Math.PI / 4); g.closePath(); g.fill(); }
          g.strokeStyle = 'rgba(20,10,30,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(it.x, y - 62, 34, Math.PI, 0); g.stroke(); }
        else { // a soft light beam marks a landed pick-up
          const bg = g.createLinearGradient(0, it.y - 160, 0, it.y + 16); bg.addColorStop(0, col + '00'); bg.addColorStop(1, col + '55'); g.fillStyle = bg; g.beginPath(); g.moveTo(it.x - 14, it.y - 160); g.lineTo(it.x + 14, it.y - 160); g.lineTo(it.x + 30, it.y + 16); g.lineTo(it.x - 30, it.y + 16); g.closePath(); g.fill();
          g.fillStyle = col + '66'; g.beginPath(); g.ellipse(it.x, it.y + 18, 30 + Math.sin(t * 4) * 3, 7, 0, 0, 7); g.fill(); }
        ORB(g, k, it.x, y, col, t + it.x * 0.01, 22);
      }
      // pick-up flourish: a shockwave ring and the icon floating up
      S.pfx = (S.pfx || []).filter(fx => t - fx.t0 < 0.7 && t >= fx.t0);
      for (const fx of S.pfx) { const a = (t - fx.t0) / 0.7;
        g.save(); g.globalAlpha = 1 - a; g.strokeStyle = fx.col; g.lineWidth = 6 * (1 - a) + 1; g.beginPath(); g.arc(fx.x, fx.y, 20 + a * 120, 0, 7); g.stroke();
        g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(fx.x, fx.y, 10 + a * 80, 0, 7); g.stroke();
        ICON(g, fx.k, fx.x, fx.y - 20 - a * 90, 1 + a * 0.8, t); g.restore(); }
    },
    trapBox(q, t) { const x = q.vx ? q.x + q.vx * Math.max(0, t - q.warn) : q.x; return this.rect(x, q.y, q.w, q.h); },
    tickTraps(m, S, dt) {
      this.tickItems(m, S, dt);
      for (const p of SOFT) if (p.offT > 0) p.offT -= dt;
      for (const w of S.sw) { w.cd -= dt; w.pull = Math.max(0, w.pull - dt); }
      for (const q of S.traps) {
        q.t += dt;
        if (q.t >= q.warn && q.t - dt < q.warn) { if (q.kind === 'flame' || q.kind === 'geyser') Sfx.noise(0.5, 900, 0.08, 'bandpass', 0, 600); else if (q.kind === 'shock') Sfx.tone(120, 0.5, 'sawtooth', 0.06, 40); else if (q.kind === 'spikes') { Sfx.tone(900, 0.06, 'square', 0.05); S.shake = Math.max(S.shake, 4); } else Sfx.boom(); }
        if (q.t >= q.warn && q.t < q.warn + q.life) {
          const box = this.trapBox(q, q.t);
          this.hitRect(m, S, q.own, box, q.hit, q.set, t => q.vx ? Math.sign(q.vx) : q.dir || (Math.sign(t.x - (box.x0 + box.x1) / 2) || 1), 1, { hazard: q.own < 0, trap: true, proj: true });
          if (q.kind === 'ball' || q.kind === 'cannon') if (Math.random() < 0.6) this.pushPart(S, (box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, 1, { col: q.kind === 'cannon' ? 'rgba(80,80,90,0.7)' : '#ffe680', v: 40, life: 0.5, size: 10, kind: 'smoke' });
        }
      }
      S.traps = S.traps.filter(q => q.t < q.warn + q.life + 0.2);
    },
    drawSwitches(g, m, S, t) {
      for (const w of S.sw) {
        const ready = w.cd <= 0, x = w.x, y = w.y;
        if (ready) MGH.glow(g, x, y - 40, 70, 'rgba(255,220,90,0.45)');
        g.fillStyle = '#3a3040'; MGH.rr(g, x - 22, y - 14, 44, 14, 4); g.fill();
        if (w.look === 'gong') { g.strokeStyle = '#6a4a2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 30, y - 14); g.lineTo(x - 30, y - 96); g.lineTo(x + 30, y - 96); g.lineTo(x + 30, y - 14); g.stroke(); g.fillStyle = ready ? '#ffcf4d' : '#a08a4a'; g.beginPath(); g.arc(x + (w.pull > 0 ? Math.sin(t * 50) * 3 : 0), y - 56, 24, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 56, 14, 0, 7); g.stroke(); }
        else if (w.look === 'button') { g.fillStyle = '#5a5a6a'; g.fillRect(x - 8, y - 50, 16, 40); g.fillStyle = ready ? '#ff4d4d' : '#7a3a3a'; g.beginPath(); g.ellipse(x, y - 52 + (w.pull > 0 ? 6 : 0), 20, 9, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(x - 5, y - 55, 7, 3, 0, 0, 7); g.fill(); }
        else { const a = w.pull > 0 ? 0.7 : -0.7; g.strokeStyle = '#8a8a96'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + Math.sin(a) * 56, y - 14 - Math.cos(a) * 56); g.stroke(); g.fillStyle = ready ? '#ff6a3d' : '#7a5a4a'; g.beginPath(); g.arc(x + Math.sin(a) * 56, y - 14 - Math.cos(a) * 56, 11, 0, 7); g.fill(); }
        if (!ready) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y - 120, 13, -Math.PI / 2, -Math.PI / 2 + (1 - w.cd / (w.cdMax || 9)) * Math.PI * 2); g.stroke(); }
        else this.outlined(g, w.icon || '⚙️', x, y - 112 + Math.sin(t * 4) * 4, 22, '#ffe680');
      }
    },
    drawTraps(g, S, t) {
      for (const q of S.traps) {
        const pre = q.t < q.warn, k = pre ? q.t / q.warn : (q.t - q.warn) / q.life, b = this.trapBox(q, q.t);
        const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
        g.save();
        if (pre) {
          // warning: a pulsing outline where it will strike (in the colour of whoever set it off)
          const col = q.col || 'rgba(255,90,60,1)';
          g.globalAlpha = 0.12 + 0.2 * Math.abs(Math.sin(q.t * 14)); g.fillStyle = col; const wb = q.vx ? this.rect(q.x + q.vx * 0.0, q.y, q.w, q.h) : b;
          if (q.vx) { g.fillRect(Math.min(q.x, q.x + q.vx * q.life) - q.w / 2, q.y - q.h / 2, Math.abs(q.vx * q.life) + q.w, q.h); } else g.fillRect(wb.x0, wb.y0, wb.x1 - wb.x0, wb.y1 - wb.y0);
          g.restore(); continue;
        }
        if (q.kind === 'spikes') { g.fillStyle = '#d8dce8'; g.strokeStyle = '#6a6a7a'; g.lineWidth = 2; const up = Math.min(1, k * 6) * (k > 0.85 ? (1 - k) / 0.15 : 1); for (let x = b.x0; x < b.x1; x += 26) { g.beginPath(); g.moveTo(x, b.y1); g.lineTo(x + 13, b.y1 - 60 * up); g.lineTo(x + 26, b.y1); g.closePath(); g.fill(); g.stroke(); } }
        else if (q.kind === 'flame') { const hh = (b.y1 - b.y0) * Math.min(1, k * 5) * (k > 0.85 ? (1 - k) / 0.15 : 1); for (let n = -1; n <= 1; n++) MGH.flame(g, cx + n * 18, b.y1, hh / 52 * (n ? 0.75 : 1), t * 1.6, n * 3 + cx); }
        else if (q.kind === 'geyser') { const sand = q.kind === 'geyser', gr = g.createLinearGradient(0, b.y1, 0, b.y0); gr.addColorStop(0, sand ? 'rgba(200,160,90,0.95)' : 'rgba(255,90,30,0.95)'); gr.addColorStop(0.6, sand ? 'rgba(240,210,150,0.8)' : 'rgba(255,190,70,0.85)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; const hh = (b.y1 - b.y0) * Math.min(1, k * 5); for (let s = -1; s <= 1; s++) { g.beginPath(); g.moveTo(cx + s * 16 - 22, b.y1); g.quadraticCurveTo(cx + s * 12 + Math.sin(t * 24 + s) * 10, b.y1 - hh - 20, cx + s * 16 + 22, b.y1); g.fill(); } }
        else if (q.kind === 'shock') { g.strokeStyle = '#9ff0ff'; g.lineWidth = 3; g.shadowColor = '#5fd8ff'; g.shadowBlur = 14; for (let n = 0; n < 4; n++) { g.beginPath(); let x = b.x0, y = b.y1 - 8; g.moveTo(x, y); while (x < b.x1) { x += 30; y = b.y1 - 8 - R.range(0, b.y1 - b.y0 - 10); g.lineTo(x, y); } g.stroke(); } g.shadowBlur = 0; g.fillStyle = 'rgba(120,230,255,0.18)'; g.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); }
        else if (q.kind === 'ball') { g.strokeStyle = '#6a6a7a'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, q.anchor || 80); g.lineTo(cx, cy); g.stroke(); MGH.rock(g, cx, cy, 44, 7, '#4a4a58', t * 6 * Math.sign(q.vx)); g.fillStyle = '#c8ccd8'; for (let s = 0; s < 8; s++) { const a = s * Math.PI / 4 + t * 6 * Math.sign(q.vx); g.beginPath(); g.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40); g.lineTo(cx + Math.cos(a + 0.12) * 60, cy + Math.sin(a + 0.12) * 60); g.lineTo(cx + Math.cos(a + 0.24) * 40, cy + Math.sin(a + 0.24) * 40); g.fill(); } }
        else if (q.kind === 'cannon') { MGH.glow(g, cx, cy, 50, 'rgba(255,140,60,0.4)'); g.fillStyle = '#2a2a34'; g.beginPath(); g.arc(cx, cy, 26, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(cx - 8, cy - 8, 8, 0, 7); g.fill(); }
        g.restore();
      }
    },
    ko(m, S, f) {
      f.lives--; f.state = 'dead'; f.dead = 1.6; f.mv = null; f.bHeld = false;
      const by = f.lastByT > 0 && f.lastBy >= 0 ? f.lastBy : -1;
      if (by >= 0) { S.f[by].kos++; S.f[by].mood = 'cheer'; S.f[by].moodT = 1.2; }
      // a blast of colour from the edge of the screen where they flew out
      const ex = clamp(f.x, S.cam.x - 640 / S.cam.z + 40, S.cam.x + 640 / S.cam.z - 40), ey = clamp(f.y, S.cam.y - 340 / S.cam.z + 40, S.cam.y + 340 / S.cam.z - 40);
      const ang = Math.atan2(S.cam.y - ey, S.cam.x - ex);
      S.areas.push({ own: -1, kind: 'kofx', x: ex, y: ey, w: 1, h: 1, t: 0, life: 0.9, hit: H(0, 0, 0, 0), set: new Set(S.f.map(o => o.i)), col: m.players[f.i].color, ang });
      this.pushPart(S, ex, ey, 40, { col: [m.players[f.i].color, '#ffe680'], v: 600, life: 0.8, a: ang, spread: 0.9, kind: 'spark', size: 4 });
      S.shake = 14; S.flash = 0.14; Sfx.boom(); Sfx.boom(); Sfx.crowd(f.lives > 0 ? 'ooh' : 'cheer');
      if (f.lives <= 0) { f.place = 4 - S.elimOrder; S.elimOrder++; f.elimT = m.t; S.banner = { text: `${m.players[f.i].name} is OUT!`, t: 0 }; }
      else S.banner = { text: f.lives === 1 ? `⚠ ${m.players[f.i].name}: LAST LIFE!` : by >= 0 ? `${m.players[by].name} KOs ${m.players[f.i].name}!` : `${m.players[f.i].name} fell!`, t: 0 };
    },
    camera(S, dt) {
      const pts = S.f.filter(f => f.lives > 0 && f.state !== 'dead');
      let x0 = STAGE.x0 + 120, x1 = STAGE.x1 - 120, y0 = 300, y1 = STAGE.y + 60;
      for (const f of pts) { x0 = Math.min(x0, f.x - 200); x1 = Math.max(x1, f.x + 200); y0 = Math.min(y0, f.y - 260); y1 = Math.max(y1, f.y + 140); }
      const z = clamp(Math.min(1280 / (x1 - x0), 560 / (y1 - y0)), 0.5, 1.15);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + 20;
      const k = 1 - Math.exp(-4 * dt);
      S.cam.x += (cx - S.cam.x) * k; S.cam.y += (cy - S.cam.y) * k; S.cam.z += (z - S.cam.z) * k;
      if (A.cage) { const c = A.cage, hw = 640 / S.cam.z, hh = 345 / S.cam.z; S.cam.z = Math.max(S.cam.z, Math.min(1280 / (c.x1 - c.x0 + 120), 1)); S.cam.x = clamp(S.cam.x, c.x0 - 60 + hw, Math.max(c.x0 - 60 + hw, c.x1 + 60 - hw)); S.cam.y = clamp(S.cam.y, c.y0 - 40 + hh, Math.max(c.y0 - 40 + hh, STAGE.y + 140 - hh)); }
      // a quick zoom toward a smash
      if (S.punch && S.punch.t > 0) { S.punch.t -= dt; const q = Math.sin(S.punch.t / 0.35 * Math.PI) * 0.12; S.cam.x += (S.punch.x - S.cam.x) * q * 0.5; S.cam.y += (S.punch.y - S.cam.y) * q * 0.5; S.cam.z *= 1 + q * 0.5; }
    },
    score(m, S) {
      return S.f.map(f => f.lives > 0 ? 100000 + f.lives * 1000 + (999 - Math.min(999, Math.round(f.pct))) : (f.elimT || 0));
    },
    fmt(s) { if (s >= 100000) { const l = Math.floor((s - 100000) / 1000), p = 999 - (s - 100000) % 1000; return A.stamina ? `${l} ${l === 1 ? 'life' : 'lives'} left · ${Math.max(0, A.stamina - (999 - p))} HP` : `${l} ${l === 1 ? 'life' : 'lives'} left · ${p}%`; } return `out at ${Math.round(s)}s`; },
    hud(m, S, i) { const f = S.f[i]; return f.lives > 0 ? `${'♥'.repeat(f.lives)}` : 'OUT'; },

    // ------------------------------------------------------------ bots
    dangerAt(S, x, y) {
      for (const q of S.traps) { if (q.t > q.warn + q.life) continue; const bx = this.trapBox(q, q.t < q.warn ? q.warn : q.t); if (x > bx.x0 - 50 && x < bx.x1 + 50 && y > bx.y0 - 20 && y < bx.y1 + 90) return Math.sign(x - (bx.x0 + bx.x1) / 2) || 1; }
      for (const w of S.warn) { if (w.fired) continue; const r = w.kind === 'bolt' ? 80 : w.kind === 'meteor' ? 110 : 60; if (Math.abs(w.x - x) < r && (w.kind === 'bolt' || Math.abs(w.y - y) < 140)) return Math.sign(x - w.x) || 1; }
      return 0;
    },
    bot(m, S, i, dt) {
      const f = S.f[i], v = m.vin[i];
      const B = f.ai || (f.ai = { hold: 0, cd: 0, jcd: 0, think: 0, react: R.range(0.1, 0.24), wait: 0, edge: 0 });
      v.left = v.right = v.up = v.down = false; v.ax = 0; v.ay = 0; v.a = false;
      const press = k => { v[k] = !m.prev[i][k]; };
      if (f.lives <= 0 || f.state === 'dead') { v.b = false; B.hold = 0; return; }
      B.cd -= dt; B.jcd -= dt; B.wait -= dt;
      if (B.hold > 0) { B.hold -= dt; v.b = B.hold > 0; if (f.state === 'hit') { B.hold = 0; v.b = false; } v.ax = B.face || 0; return; }
      v.b = false; v.y = false;
      if (f.ground === 'respawn') { v.ax = R.pick([-1, 1]); return; }
      const Cx = (STAGE.x0 + STAGE.x1) / 2;
      // 1) get back to the arena
      const offX = f.x < STAGE.x0 - 4 || f.x > STAGE.x1 + 4, low = f.y > STAGE.y + 4;
      if (!f.ground && (offX || low)) {
        const dir = Math.sign(Cx - f.x); v.ax = dir;
        if (f.state !== 'hit' && !f.helpless && f.state !== 'atk') {
          if (f.vy > -200 && f.jumps > 0 && B.jcd <= 0 && f.y > STAGE.y - 170) { press('a'); B.jcd = 0.28; }
          else if (f.jumps === 0 && !f.upUsed && f.vy > -50 && (f.y > STAGE.y - 80 || Math.abs(f.x - Cx) > 620)) { v.ay = -1; press('b'); }
        }
        return;
      }
      // grab a weapon lying nearby when unarmed
      if (!f.wpn && f.ground && f.state === 'idle') { const it = (S.items || []).filter(q => q.land && q.it.k === 'weapon' && Math.abs(q.x - f.x) < 360 && Math.abs(q.y - 20 - f.y) < 60)[0]; if (it) { v.ax = Math.sign(it.x - f.x); f.face = v.ax || f.face; return; } }
      // 2) dodge hazards
      const dz = this.dangerAt(S, f.x, f.y);
      if (dz) { v.ax = dz; if (f.ground === 'stage' && (f.x + dz * 80 < STAGE.x0 + 30 || f.x + dz * 80 > STAGE.x1 - 30)) v.ax = -dz; if (B.jcd <= 0 && Math.random() < 0.05) { press('a'); B.jcd = 0.5; } return; }
      if (S.wind && f.ground === 'stage') { const edgeD = S.wind > 0 ? STAGE.x1 - f.x : f.x - STAGE.x0; if (edgeD < 260) { v.ax = -Math.sign(S.wind); } }
      // 2b) a switch within reach that would catch a rival: hit it
      for (const w of S.sw) if (w.cd <= 0 && Math.abs(w.x - f.x) < 70 && Math.abs(w.y - f.y) < 60 && A.useful && A.useful(this, S, w, f) && Math.random() < 0.2) { v.ax = (Math.sign(w.x - f.x) || f.face) * 0.3; press('b'); return; }
      if (A.botGoal) { const goal = A.botGoal(this, S, f); if (goal && Math.random() < 0.6) { v.ax = Math.sign(goal.x - f.x); if (goal.y < f.y - 90 && f.ground && B.jcd <= 0) { press('a'); B.jcd = 0.45; } return; } }
      // 2c) a crate close by: go and grab it
      const crate = (S.items || []).find(it => it.land && Math.abs(it.x - f.x) < 320 && Math.abs(it.y - f.y) < 140);
      if (crate && Math.random() < 0.7) { v.ax = Math.sign(crate.x - f.x); if (crate.y < f.y - 80 && f.ground && B.jcd <= 0) { press('a'); B.jcd = 0.45; } return; }
      // 3) pick a target: close and hurt is juicy
      let t = null, best = 1e9;
      for (const o of S.f) { if (o === f || o.lives <= 0 || o.state === 'dead' || o.inv > 0.5) continue; const d = Math.hypot(o.x - f.x, (o.y - f.y) * 1.4) - o.pct * 1.2; if (d < best) { best = d; t = o; } }
      if (!t) return;
      const dx = t.x - f.x, dy = t.y - f.y, adx = Math.abs(dx), reach = (f => { const s = STRIKE(f.hero); return s.fx + s.w / 2 + 16; })(f);
      const faceT = Math.sign(dx) || f.face;
      // brace when someone is winding up right next to us
      if (f.ground === 'stage' && f.braceCd <= 0 && t.state === 'atk' && t.mvT < (t.mv ? t.mv.st : 0) + 0.02 && adx < 130 && Math.abs(dy) < 60 && Math.random() < 0.35) { v.ay = 1; return; }
      // edge-guard: they're off stage and we're near the lip -> shoot
      const tOff = t.x < STAGE.x0 - 20 || t.x > STAGE.x1 + 20;
      if (f.ground && tOff && B.cd <= 0 && f.cdProj <= 0 && Math.abs(dy) < 260) { B.face = faceT; v.ax = faceT * 0.01; B.hold = 0.25 + Math.random() * 0.5; v.b = true; B.cd = 0.8; return; }
      if (B.cd <= 0 && adx < reach && Math.abs(dy) < 62) {
        if (B.wait <= 0) { B.wait = B.react; }
        if (B.wait <= 0.02) {
          v.ax = faceT * 0.3; // face them
          const near2 = S.f.filter(o => o !== f && o.lives > 0 && o.state !== 'dead' && Math.abs(o.x - f.x) < 150 && Math.abs(o.y - f.y) < 70).length;
          if ((near2 >= 2 || Math.random() < 0.15) && f.cdDown <= 0 && f.ground) { v.ay = 1; press('b'); }
          else if (dy < -40 && !f.upUsed && Math.random() < 0.25) { v.ay = -1; press('b'); }
          else press('b');
          B.cd = 0.3 + Math.random() * 0.3 + (f.el === 3 ? 0.1 : 0); B.wait = 0;
        }
        return;
      }
      // a nearly worn-out weapon: throw it at a rival in front
      if (f.wpn && f.wpn.uses <= 4 && adx > 180 && adx < 700 && Math.abs(dy) < 90 && Math.random() < 0.04) { B.face = faceT; v.ax = faceT * 0.01; v.y = true; return; }
      // armed with a gun: shoot when a rival is level and in range
      if (f.wpn && f.wpn.d.gun && B.cd <= 0 && adx > 90 && adx < 900 && Math.abs(dy) < 70) { B.face = faceT; v.ax = faceT * 0.01; if (f.face === faceT) { press('b'); B.cd = f.wpn.d.cls === 'rocket' ? 1.1 : 0.45; } return; }
      // ranged poke from mid range
      if (B.cd <= 0 && f.cdProj <= 0 && adx > 260 && adx < 760 && Math.abs(dy) < 80 && Math.random() < 0.025) { B.face = faceT; B.hold = 0.24 + Math.random() * 0.7; v.b = true; B.cd = 0.9; return; }
      // move in
      let mv = adx > reach * 0.7 ? faceT : 0;
      // don't run off the stage
      if (f.ground === 'stage' && ((mv < 0 && f.x < STAGE.x0 + 40) || (mv > 0 && f.x > STAGE.x1 - 40))) mv = 0;
      v.ax = mv;
      // follow them up and down between platforms
      if (dy < -90 && adx < 260 && f.ground && B.jcd <= 0) { press('a'); B.jcd = 0.45; }
      else if (dy > 90 && f.ground && f.ground !== 'stage' && adx < 240) { v.ay = 1; v.down = true; }
      else if (!f.ground && dy < -60 && f.jumps > 0 && f.vy > 0 && B.jcd <= 0 && adx < 200) { press('a'); B.jcd = 0.4; }
    },

    // ------------------------------------------------------------ drawing
    draw(m, S, g) {
      const cam = S.cam, z = cam.z, t = m.t;
      (A.drawBack || this.drawBack).call(this, g, S, t);
      g.save();
      const sh = S.shake;
      g.translate(640 + (sh ? R.range(-sh, sh) : 0), 345 + (sh ? R.range(-sh, sh) : 0)); g.scale(z, z); g.translate(-cam.x, -cam.y);
      (A.drawStage || this.drawStage).call(this, g, S, t);
      this.drawSwitches(g, m, S, t); this.drawTraps(g, S, t); this.drawItems(g, S, t);
      // hazard warnings
      for (const w of S.warn) {
        const k = w.t / w.warn;
        if (w.kind === 'bolt') {
          if (!w.fired) { g.fillStyle = `rgba(255,255,160,${0.08 + 0.18 * (Math.sin(w.t * 30) * 0.5 + 0.5) * k})`; g.fillRect(w.x - 40, -400, 80, 1700); g.strokeStyle = 'rgba(255,255,200,0.6)'; g.setLineDash([12, 10]); g.lineWidth = 3; g.strokeRect(w.x - 40, -400, 80, 1700); g.setLineDash([]); }
          else { const q = (w.t - w.warn) / 0.35; g.save(); g.globalAlpha = 1 - q; g.strokeStyle = '#fffbe0'; g.lineWidth = 10; g.shadowColor = '#ffe680'; g.shadowBlur = 30; g.beginPath(); let x = w.x, y = -400; g.moveTo(x, y); while (y < 1100) { y += 60; x = w.x + R.range(-26, 26); g.lineTo(x, y); } g.stroke(); g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.stroke(); g.restore(); }
        } else {
          if (!w.fired) {
            g.strokeStyle = w.kind === 'meteor' ? `rgba(255,90,40,${0.4 + 0.5 * k})` : `rgba(160,230,255,${0.4 + 0.5 * k})`; g.lineWidth = 3;
            const rr = (w.kind === 'meteor' ? 60 : 28) * (1.4 - k * 0.4);
            g.beginPath(); g.ellipse(w.x, w.y, rr, rr * 0.3, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(w.x, w.y, rr * 0.5, rr * 0.15, 0, 0, 7); g.stroke();
            // the falling thing itself
            const fy = w.y - (1 - k) * 900;
            if (w.kind === 'meteor') { MGH.glow(g, w.x, fy, 70, 'rgba(255,120,40,0.5)'); g.strokeStyle = 'rgba(255,160,60,0.5)'; g.lineWidth = 16; g.beginPath(); g.moveTo(w.x + 60, fy - 160); g.lineTo(w.x, fy); g.stroke(); MGH.rock(g, w.x, fy, 26, w.x, '#5a3a2a', t * 4); MGH.fireball(g, w.x, fy, 30, t, -0.3, 1); }
            else { g.save(); g.translate(w.x, fy); g.fillStyle = '#bff4ff'; g.strokeStyle = '#5fb8ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 22); g.lineTo(-9, -6); g.lineTo(0, -26); g.lineTo(9, -6); g.closePath(); g.fill(); g.stroke(); g.restore(); }
          }
        }
      }
      // pillars
      for (const p of S.pillars) {
        const cx = (p.x0 + p.x1) / 2, w = p.x1 - p.x0, hgt = p.base + 140 - p.y, fade = p.t > p.life - 0.4 ? (p.life - p.t) / 0.4 : 1;
        g.save(); g.globalAlpha = fade;
        g.fillStyle = MGH.grad(g, p.y, p.y + hgt, ['#b8a080', '#7a6248', '#4a3a2a']); g.fillRect(p.x0, p.y, w, hgt);
        g.fillStyle = '#c9b48a'; g.fillRect(p.x0 - 6, p.y - 4, w + 12, 16); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = p.y + 30; y < p.y + hgt; y += 34) g.fillRect(p.x0, y, w, 3);
        g.strokeStyle = 'rgba(124,207,74,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 10, p.y + 24); g.lineTo(cx, p.y + 44); g.lineTo(cx + 10, p.y + 24); g.stroke();
        g.restore();
      }
      // areas (attack effects)
      for (const a of S.areas) this.drawArea(g, S, a, t);
      // fighters
      S.f.forEach(f => this.drawFighter(g, m, S, f, t));
      // projectiles
      for (const p of S.proj) this.drawProj(g, p, t, m);
      // particles
      for (const p of S.parts) {
        const k = 1 - p.t / p.life; g.globalAlpha = Math.max(0, Math.min(1, k * 1.6));
        if (p.kind === 'spark') { g.strokeStyle = p.col; g.lineWidth = p.size * k + 0.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); g.stroke(); }
        else if (p.kind === 'flash') { const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * (1.5 - k * 0.5)); gr.addColorStop(0, 'rgba(255,246,214,0.6)'); gr.addColorStop(0.4, 'rgba(255,220,150,0.35)'); gr.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.size * 1.5, 0, 7); g.fill(); }
        else if (p.kind === 'smoke') { g.fillStyle = p.col; g.globalAlpha *= 0.6; g.beginPath(); g.arc(p.x, p.y, p.size * (1.6 - k * 0.6), 0, 7); g.fill(); }
        else if (p.kind === 'streak') { g.strokeStyle = p.col; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.08, p.y); g.stroke(); }
        else { g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, Math.max(0.5, p.size * (0.4 + 0.6 * k)), 0, 7); g.fill(); }
      }
      g.globalAlpha = 1;
      for (const tx of S.texts) { const k = tx.t / 0.9; g.globalAlpha = 1 - k * k; this.outlined(g, tx.text, tx.x, tx.y - k * 40, tx.size * (k < 0.15 ? 1 + (0.15 - k) * 3 : 1), tx.col); }
      g.globalAlpha = 1;
      g.restore();
      if (window.BRAWLX && BRAWLX.atmos) BRAWLX.atmos(g, S, t, A.id);
      // screen flash & gale tint
      if (S.flash > 0) MGH.softFlash(g, S.flash * 5, S.flashCol || '255,200,110');
      this.drawHud(g, m, S, t);
    },
    outlined(g, s, x, y, size, col) {
      g.font = `bold ${Math.round(size)}px Georgia`; g.textAlign = 'center'; g.lineJoin = 'round';
      g.lineWidth = Math.max(3, size * 0.18); g.strokeStyle = 'rgba(20,10,40,0.85)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
    },
    drawBack(g, S, t) {
      const cam = S.cam;
      const sky = g.createLinearGradient(0, 0, 0, 720); sky.addColorStop(0, '#2a1a5a'); sky.addColorStop(0.45, '#8a4a8a'); sky.addColorStop(0.75, '#ff9a5a'); sky.addColorStop(1, '#ffd08a');
      g.fillStyle = sky; g.fillRect(0, 0, 1280, 720);
      MGH.stars(g, t, 70, 300, 0.6);
      // a huge setting sun and drifting cloud bands
      const px = (k) => -(cam.x - 800) * k, py = (k) => -(cam.y - 470) * k;
      MGH.glow(g, 900 + px(0.04), 470 + py(0.04), 380, 'rgba(255,200,120,0.55)');
      g.fillStyle = '#ffe2a8'; g.beginPath(); g.arc(900 + px(0.04), 470 + py(0.04), 90, 0, 7); g.fill();
      for (let k = 0; k < 6; k++) MGH.cloud(g, ((k * 260 + t * (8 + k * 2)) % 1700) - 200 + px(0.08), 120 + k * 46 + py(0.08), 0.9 + (k % 3) * 0.3, 'rgba(255,220,230,0.35)');
      // far mountains, then floating isles with waterfalls
      g.save(); g.translate(px(0.12), py(0.12));
      MGH.ridge(g, 560, 80, 'rgba(80,40,90,0.75)', 3, 0, 0, 60);
      MGH.ridge(g, 610, 60, 'rgba(60,30,70,0.85)', 7, 0, 0, 50);
      g.restore();
      g.save(); g.translate(px(0.3), py(0.3));
      for (const [x, y, s] of [[120, 330, 1], [1130, 260, 0.8], [640, 170, 0.55]]) {
        g.fillStyle = 'rgba(70,50,90,0.9)'; g.beginPath(); g.moveTo(x - 110 * s, y); g.quadraticCurveTo(x, y - 34 * s, x + 110 * s, y); g.lineTo(x + 40 * s, y + 90 * s); g.lineTo(x, y + 150 * s); g.lineTo(x - 50 * s, y + 80 * s); g.closePath(); g.fill();
        g.fillStyle = 'rgba(90,150,90,0.9)'; g.beginPath(); g.ellipse(x, y, 110 * s, 16 * s, 0, Math.PI, 0); g.fill();
        g.fillStyle = 'rgba(200,230,255,0.35)'; g.fillRect(x + 30 * s, y, 8 * s, 200 * s);
        for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(40,80,50,0.9)'; g.beginPath(); g.arc(x - 60 * s + k * 50 * s, y - 18 * s, 18 * s, 0, 7); g.fill(); }
      }
      g.restore();
      // abyss glow far below
      const ab = g.createLinearGradient(0, 520, 0, 720); ab.addColorStop(0, 'rgba(255,140,80,0)'); ab.addColorStop(1, 'rgba(255,110,60,0.35)'); g.fillStyle = ab; g.fillRect(0, 520, 1280, 200);
      // gale tint
      if (S.wind) { g.fillStyle = `rgba(220,240,255,${Math.abs(S.wind) * 0.12})`; g.fillRect(0, 0, 1280, 720); }
      if (S.haz && S.haz.kind === 'lightning') { g.fillStyle = 'rgba(20,10,50,0.35)'; g.fillRect(0, 0, 1280, 720); }
    },
    drawStage(g, S, t) {
      const { x0, x1, y, th } = STAGE, w = x1 - x0;
      // the floating island's rocky underside
      g.fillStyle = MGH.grad(g, y, y + 420, ['#6a5a6a', '#3a2a40', '#1a1020']);
      g.beginPath(); g.moveTo(x0 - 10, y); g.lineTo(x1 + 10, y); g.lineTo(x1 - 40, y + th); g.quadraticCurveTo(x1 - 120, y + 260, x0 + w * 0.62, y + 420); g.lineTo(x0 + w * 0.5, y + 470); g.lineTo(x0 + w * 0.4, y + 400); g.quadraticCurveTo(x0 + 110, y + 260, x0 + 40, y + th); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.06)'; for (let k = 0; k < 7; k++) g.fillRect(x0 + 60 + k * 130, y + 30 + (k % 3) * 40, 70, 6);
      // glowing clan runes along the cliff face
      ['#8fe0ff', '#4f8dff', '#ff6a3d', '#7ccf4a'].forEach((c, k) => { const rx = x0 + 160 + k * 230, ry = y + 70; MGH.glow(g, rx, ry, 46, c.replace(')', ',0.5)').replace('#', '#'), 0.6); g.save(); g.globalAlpha = 0.7 + 0.3 * Math.sin(t * 2 + k); g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.arc(rx, ry, 18, 0, 7); g.stroke(); g.beginPath(); g.moveTo(rx, ry - 26); g.lineTo(rx, ry + 26); g.moveTo(rx - 22, ry); g.lineTo(rx + 22, ry); g.stroke(); g.restore(); });
      // hanging vines and crystals
      for (let k = 0; k < 9; k++) { const vx = x0 + 40 + k * 115; g.strokeStyle = '#3f7a2c'; g.lineWidth = 4; g.beginPath(); g.moveTo(vx, y + 10); g.quadraticCurveTo(vx + Math.sin(t + k) * 8, y + 50, vx + 4, y + 70 + (k % 3) * 24); g.stroke(); }
      // top surface: grass over carved stone
      g.fillStyle = MGH.grad(g, y - 6, y + 40, ['#c9b48a', '#9a8460', '#6a5a40']); g.fillRect(x0 - 10, y, w + 20, 40);
      g.fillStyle = '#5fbf4a'; g.beginPath(); g.moveTo(x0 - 14, y + 8); for (let x = x0 - 14; x <= x1 + 14; x += 18) g.lineTo(x, y - 6 + (x % 36 ? 0 : 3)); g.lineTo(x1 + 14, y + 8); g.closePath(); g.fill();
      g.fillStyle = '#8fe06a'; g.fillRect(x0 - 10, y - 4, w + 20, 4);
      // broken pillars and torches at both ends
      for (const [px, s] of [[x0 + 50, 1], [x1 - 50, -1]]) {
        g.fillStyle = MGH.grad(g, y - 170, y, ['#e8dcc4', '#b8a888']); g.fillRect(px - 22, y - 150, 44, 150);
        g.fillStyle = 'rgba(0,0,0,0.18)'; for (let k = 0; k < 4; k++) g.fillRect(px - 16 + k * 10, y - 150, 3, 150);
        g.fillStyle = '#d8ccb0'; g.beginPath(); g.moveTo(px - 30, y - 150); g.lineTo(px + 30, y - 150); g.lineTo(px + 22 * s, y - 175); g.lineTo(px - 18 * s, y - 165); g.closePath(); g.fill();
        g.fillStyle = '#5a4030'; g.fillRect(px - 9, y - 186, 18, 12); MGH.flame(g, px, y - 186, 0.9, t, px);
      }
      // floating platforms: stone slabs with crystals beneath
      for (const p of SOFT) {
        const pw = p.x1 - p.x0;
        MGH.glow(g, (p.x0 + p.x1) / 2, p.y + 30, pw * 0.5, 'rgba(160,220,255,0.25)');
        g.fillStyle = MGH.grad(g, p.y, p.y + 28, ['#d8ccb0', '#9a8a70']); MGH.rr(g, p.x0, p.y, pw, 20, 8); g.fill();
        g.fillStyle = '#6fcf55'; g.fillRect(p.x0 + 4, p.y - 3, pw - 8, 5);
        g.fillStyle = '#7a6a54'; g.beginPath(); g.moveTo(p.x0 + 20, p.y + 18); g.lineTo(p.x1 - 20, p.y + 18); g.lineTo((p.x0 + p.x1) / 2, p.y + 60); g.closePath(); g.fill();
        for (let k = 0; k < 3; k++) { const cx = p.x0 + pw * (0.3 + k * 0.2), cy = p.y + 30 + (k === 1 ? 14 : 0); g.fillStyle = 'rgba(170,235,255,0.85)'; g.beginPath(); g.moveTo(cx, cy + 18); g.lineTo(cx - 7, cy); g.lineTo(cx, cy - 10); g.lineTo(cx + 7, cy); g.closePath(); g.fill(); }
      }
      // respawn platforms
      for (const f of S.f) if (f.ground === 'respawn' && f.state !== 'dead') {
        const k = Math.min(1, f.respawnPlat / 0.6);
        g.globalAlpha = k; MGH.glow(g, f.x, f.y + 6, 60, `${PCOL[f.el]}`); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(f.x, f.y + 4, 50, 10, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      }
    },
    drawArea(g, S, a, t) {
      const k = a.t / a.life;
      g.save(); g.globalAlpha = 1 - k * 0.8;
      if (a.kind === 'geyser') { const gr = g.createLinearGradient(0, a.y - a.h / 2, 0, a.y + a.h / 2); gr.addColorStop(0, 'rgba(220,245,255,0.95)'); gr.addColorStop(1, 'rgba(60,150,255,0.8)'); g.fillStyle = gr; g.beginPath(); g.moveTo(a.x - a.w * 0.3, a.y - a.h / 2); g.quadraticCurveTo(a.x, a.y - a.h / 2 - 30, a.x + a.w * 0.3, a.y - a.h / 2); g.lineTo(a.x + a.w / 2, a.y + a.h / 2); g.lineTo(a.x - a.w / 2, a.y + a.h / 2); g.closePath(); g.fill(); }
      if (a.kind === 'blast' || a.kind === 'boom') { const r = (a.kind === 'boom' ? 90 : 70) * (0.6 + k); MGH.glow(g, a.x, a.y, r * 1.6, 'rgba(255,150,60,0.8)'); g.fillStyle = 'rgba(255,214,150,0.55)'; g.beginPath(); g.arc(a.x, a.y, r * 0.6, 0, 7); g.fill(); }
      if (a.kind === 'windring') { g.strokeStyle = 'rgba(240,250,255,0.9)'; g.lineWidth = 6; for (let s = 0; s < 3; s++) { g.beginPath(); g.ellipse(a.x, a.y + 10, 40 + k * 120 + s * 20, 14 + k * 20, 0, 0, 7); g.stroke(); } }
      if (a.kind === 'pillar') { for (let n = -2; n <= 2; n++) MGH.flame(g, a.x + n * 30, a.y + a.h / 2, a.h / 52 * (1 - Math.abs(n) * 0.18) * Math.min(1, 0.4 + k * 3), t * 1.5, n + a.x); }
      if (a.kind === 'pillarOld') { const gr = g.createLinearGradient(0, a.y + a.h / 2, 0, a.y - a.h / 2); gr.addColorStop(0, 'rgba(255,90,30,0.95)'); gr.addColorStop(0.5, 'rgba(255,170,60,0.9)'); gr.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = gr; for (let s = -2; s <= 2; s++) { g.beginPath(); g.moveTo(a.x + s * 36 - 26, a.y + a.h / 2); g.quadraticCurveTo(a.x + s * 30 + Math.sin(t * 20 + s) * 10, a.y - a.h / 2 - 20 * (1 - Math.abs(s) * 0.3), a.x + s * 36 + 26, a.y + a.h / 2); g.fill(); } }
      if (a.kind === 'quake' || a.kind === 'quakeC') { for (let s = 0; s < 3; s++) MGH.rock(g, a.x + (s - 1) * 22, a.y + 10 - Math.sin(k * Math.PI) * 30 - s * 6, 12 - s * 2, s + a.x, '#8a7a66', s); }
      if (a.kind === 'burst') { const c = a.col || ['#ffe680', '#ffffff']; MGH.glow(g, a.x, a.y, Math.max(a.w, a.h) * (0.6 + k * 0.6), c[0] + 'cc'); g.strokeStyle = c[1]; g.lineWidth = 8 * (1 - k) + 2; g.beginPath(); g.ellipse(a.x, a.y, a.w * (0.4 + k * 0.6), a.h * (0.4 + k * 0.5), 0, 0, 7); g.stroke(); for (let q = 0; q < 8; q++) { const an = q / 8 * 6.28 + k; g.fillStyle = q % 2 ? c[0] : c[1]; g.beginPath(); g.arc(a.x + Math.cos(an) * a.w * 0.6 * (0.3 + k), a.y + Math.sin(an) * a.h * 0.6 * (0.3 + k), 6 * (1 - k) + 2, 0, 7); g.fill(); } }
      if (a.kind === 'shard') { g.fillStyle = 'rgba(200,245,255,0.8)'; g.beginPath(); g.arc(a.x, a.y + 20, 30 * (0.5 + k), 0, 7); g.fill(); }
      if (a.kind === 'kofx') {
        // a soft streak in the faller's colour (no bright white burst)
        g.globalAlpha = (1 - k) * 0.45; g.translate(a.x, a.y); g.rotate(a.ang);
        const gr = g.createLinearGradient(0, 0, 700, 0); gr.addColorStop(0, a.col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(700, -110 * (1 - k * 0.5)); g.lineTo(700, 110 * (1 - k * 0.5)); g.closePath(); g.fill();
        g.fillStyle = a.col; g.beginPath(); g.arc(0, 0, 50 * (1 - k), 0, 7); g.fill();
      }
      g.restore();
    },
    drawProj(g, p, t, m) {
      if (p.kind === 'sig') { this.drawSig(g, p, t); return; }
      if (p.kind === 'cyclone' && p.sand) {
        g.save(); g.translate(p.x, p.y);
        for (let s = 0; s < 5; s++) { g.strokeStyle = `rgba(232,208,154,${0.9 - s * 0.14})`; g.lineWidth = 6 - s * 0.6; g.beginPath(); g.ellipse(Math.sin(t * 14 + s) * 6, -p.r + s * p.r * 0.45, p.r * (0.35 + s * 0.15), p.r * 0.14, 0, t * 12 + s, t * 12 + s + 4.5); g.stroke(); }
        g.restore(); return;
      }
      if (p.kind === 'cyclone') {
        g.save(); g.translate(p.x, p.y);
        for (let s = 0; s < 5; s++) { g.strokeStyle = `rgba(240,250,255,${0.9 - s * 0.14})`; g.lineWidth = 5 - s * 0.6; g.beginPath(); g.ellipse(Math.sin(t * 14 + s) * 6, -p.r + s * p.r * 0.45, p.r * (0.35 + s * 0.15), p.r * 0.14, 0, t * 12 + s, t * 12 + s + 4.5); g.stroke(); }
        g.restore(); return;
      }
      if (p.kind === 'wave') {
        g.save(); const gr = g.createLinearGradient(0, p.y - 70, 0, p.y); gr.addColorStop(0, 'rgba(230,248,255,0.95)'); gr.addColorStop(1, 'rgba(40,130,240,0.9)'); g.fillStyle = gr;
        const d = Math.sign(p.vx), w = p.r * 1.6;
        g.beginPath(); g.moveTo(p.x - d * w, p.y); g.quadraticCurveTo(p.x - d * w * 0.3, p.y - 66, p.x + d * w * 0.5, p.y - 50); g.quadraticCurveTo(p.x + d * w * 0.2, p.y - 36, p.x + d * w * 0.4, p.y - 22); g.lineTo(p.x + d * w * 0.6, p.y); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(p.x + d * w * 0.45, p.y - 50, 6, 0, 7); g.fill(); g.restore(); return;
      }
      if (p.kind === 'orb') { MGH.glow(g, p.x, p.y, p.r * 2.4, 'rgba(90,180,255,0.6)'); const gr = g.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.3, 1, p.x, p.y, p.r); gr.addColorStop(0, '#f0fbff'); gr.addColorStop(1, '#3f8fe8'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); return; }
      if (p.kind === 'fire') { MGH.glow(g, p.x, p.y, p.r * 3, 'rgba(255,130,50,0.6)'); MGH.fireball(g, p.x, p.y, p.r, t, p.vx, 0); return; }
      if (p.kind === 'boulder') { MGH.shadow(g, p.x, p.y + p.r + 8, p.r * 0.8, 0.2); MGH.rock(g, p.x, p.y, p.r, 7, '#9a8466', p.rot); }
    },
    // poses for the floating hands and feet (head radii around the body; see Char.handPose)
    pose(f, t) {
      const mv = f.mv, k = f.mvKind;
      const air = !f.ground;
      const airFeet = [{ x: -0.18, lift: 0.18, tip: 0.5 }, { x: 0.24, lift: 0.32, tip: 0.7 }];
      if (f.state === 'hit') return { hands: { n: S_(-1.3, -0.95, -120, 1, 1), f: S_(1.1, -1.05, -60, 1, 1) }, feet: [{ x: -0.3, lift: 0.1, tip: 0.6 }, { x: 0.3, lift: 0.25, tip: -0.4 }], mood: 'hurt' };
      if (f.state === 'brace') return { hands: { n: S_(-0.82, -0.38, -112, 1, 1), f: S_(-0.66, -0.3, -104, 1, 1) }, mood: 'effort' };
      if (f.wpn && f.wpn.d.gun && f.state !== 'hit') return { hands: { n: S_(-0.62, -0.05, 180), f: S_(-1.55, -0.2, 180) }, feet: air ? airFeet : undefined, mood: f.flash > 0 ? 'angry' : 'determined' };
      if (f.lunge > 0) return { hands: { n: STYLE.dash.r[0], f: STYLE.dash.r[1] }, feet: [{ x: -0.4, lift: 0.05, tip: 0.3 }, { x: 0.45, lift: 0.3, tip: -0.3 }], mood: 'angry' };
      if (f.reap > 0) return { hands: { n: S_(-1.6, -0.9, -150), f: S_(-1.2, -0.95, -150) }, feet: airFeet, mood: 'angry' };
      if (f.barr > 0) { const a = Math.sin(f.barr * 60) > 0; return { hands: a ? { n: S_(-2.0, -0.35, 180), f: S_(0.1, -0.4, 175) } : { n: S_(0.1, -0.3, 175), f: S_(-1.95, -0.55, 180) }, mood: 'angry' }; }
      if (f.state === 'atk' && mv) {
        const ph = f.mvT < mv.st ? 'st' : f.mvT < mv.st + mv.act ? 'act' : 'end';
        if (k === 'jab' && f.wpn && !f.wpn.d.gun) { const Wd = WSWING[WSTY[f.wpn.d.cls] || 'blade']; return { hands: PH(mv, f.mvT, Wd.w, Wd.r), mood: ph === 'st' ? 'effort' : 'angry' }; }
        if (k === 'proj') { const Sy = STYLE[SIGSTYLE[f.hero] || 'push']; return { hands: PH(mv, f.mvT, Sy.w, Sy.r), feet: air ? airFeet : null, mood: ph === 'st' ? Sy.mw : Sy.mr, cast: Sy }; }
        if (k === 'jab' && mv.pw) { const hd = PH(mv, f.mvT, mv.pw, mv.pr), fr = mv.feetR ? (ph === 'st' ? (mv.feetW || null) : ph === 'act' ? mv.feetR : null) : (air ? airFeet : null); return { hands: hd, feet: fr || (air ? airFeet : null), mood: ph === 'st' ? 'effort' : mv.arch === 'headbutt' || mv.arch === 'smash' ? 'angry' : ph === 'act' ? 'angry' : 'determined', lean: mv.lean && ph !== 'end' ? 1 : 0, spinA: mv.arch === 'spin' && ph === 'act' ? (f.mvT - mv.st) / mv.act : 0 }; }
        if (k === 'jab') return ph === 'st' ? { hands: { n: S_(0.2, -0.2, 175), f: S_(-0.9, -0.15, 180) }, mood: 'effort' } : ph === 'act' ? { hands: { n: S_(-1.75, -0.28, 180), f: S_(0.7, 0.0, 160) }, mood: 'angry' } : { hands: { n: S_(-1.25, -0.2, 176), f: S_(0.72, 0.05, 160) }, mood: 'determined' };
        if (k === 'up' && mv.gen) { const a = mv.ua;
          if (a === 'cyclone') return { hands: { n: S_(-1.05, -2.45, -95), f: S_(0.85, -2.5, -82) }, feet: airFeet, mood: 'cheer', spinA: ph === 'act' ? ((f.mvT - mv.st) / 0.16) % 1 : 0 };
          if (a === 'flap') { const up = Math.sin(f.mvT * 30) > 0; return { hands: up ? { n: S_(-1.4, -1.6, -130, 1, 1), f: S_(1.3, -1.6, -50, 1, 1) } : { n: S_(-1.5, -0.1, 160, 1, 1), f: S_(1.4, -0.1, 20, 1, 1) }, feet: airFeet, mood: 'effort' }; }
          if (a === 'rocket') return { hands: { n: S_(-0.9, 0.4, 120, 1, 1), f: S_(0.9, 0.4, 60, 1, 1) }, feet: [{ x: -0.15, lift: 0.1, tip: 0.3 }, { x: 0.15, lift: 0.1, tip: -0.3 }], mood: 'determined' };
          if (a === 'rise') return { hands: { n: S_(-0.6, -2.6, -90), f: S_(0.7, 0, 160) }, feet: airFeet, mood: 'angry' };
          if (a === 'dash' || a === 'hook') return { hands: { n: S_(-2.0, -0.9, -160, 1), f: S_(1.0, -0.2, 20, 1) }, feet: airFeet, mood: 'determined', lean: 1 };
          if (a === 'spring' && ph === 'st') return { hands: { n: S_(-0.8, 0.5, 120, 1, 1), f: S_(0.8, 0.5, 60, 1, 1) }, mood: 'effort' };
          if (a === 'blink' && ph === 'st') return { hands: { n: S_(-0.4, -0.5, -120, 1, 1), f: S_(0.4, -0.5, -60, 1, 1) }, mood: 'smug' };
        }
        if (k === 'down' && mv.gen) { const a = mv.da;
          if (a === 'counter') return { hands: { n: S_(-1.3, -0.9, -130, 1, 1), f: S_(-0.9, -0.4, -150, 1, 1) }, mood: 'smug' };
          if (a === 'ring') return ph === 'st' ? { hands: { n: S_(-0.3, -0.4, 170, 1, 1), f: S_(0.3, -0.4, 10, 1, 1) }, mood: 'effort' } : { hands: { n: S_(-2.0, -1.0, -150, 1, 1), f: S_(1.9, -1.0, -30, 1, 1) }, mood: 'angry' };
          if (a === 'trap' || a === 'cloud' || a === 'eruption' || (a === 'spikes' && f.ground)) return { hands: ph === 'st' ? { n: S_(-0.5, -1.6, -100, 1, 1), f: S_(0.5, -1.6, -80, 1, 1) } : { n: S_(-1.3, 0.8, 110, 1), f: S_(-0.7, 0.85, 100, 1) }, mood: ph === 'st' ? 'effort' : 'determined' };
          if (a === 'drill') return { hands: { n: S_(-1.8, 0.3, 150, 1, 1), f: S_(-1.5, 0.6, 140, 1, 1) }, feet: airFeet, mood: 'angry', spinA: (f.mvT * 8) % 1 };
        }
        if (k === 'up') return { hands: { n: S_(-1.05, -2.45, -95), f: S_(0.85, -2.5, -82) }, feet: airFeet, mood: 'cheer' };
        if (k === 'down') { if (mv.shield) return { hands: { n: S_(-0.8, -0.6, -110, 1, 1), f: S_(0.7, -0.62, -70, 1, 1) }, mood: 'smug' }; return { hands: { n: S_(-0.75, 0.55, 90), f: S_(0.68, 0.55, 90) }, feet: air ? airFeet : null, mood: 'angry' }; }
      }
      if (f.bHeld && f.charge > 0.2) return { hands: { n: S_(0.55, -0.35, 160), f: S_(-0.9, -0.12, 180) }, mood: 'effort', glow: true };
      if (air) return { hands: { n: S_(-1.12, -0.5, -140, 1, 1), f: S_(0.98, -0.42, -40, 1, 1) }, feet: airFeet, mood: f.vy < 0 ? 'cheer' : 'determined' };
      return null;
    },
    // the hero's weapon in hand, and a smooth swing arc for every strike
    drawWeapon(g, f, t) {
      const mv = f.mv, jab = f.state === 'atk' && f.mvKind === 'jab' && mv, q = jab ? clamp((f.mvT - mv.st) / Math.max(0.01, mv.act), -0.4, 1.4) : -1;
      const W = f.wpn ? f.wpn.d : null, d = f.face;
      if (f.state === 'atk' && f.mvKind === 'up' && f.mv && f.mv.ua === 'hook' && f.mv.tx !== undefined && f.mvT >= f.mv.st && f.mvT < f.mv.st + f.mv.act) { const hx = f.mv.tx - f.x, hy = f.mv.ty - (f.y - R0 * 1.25), C = SIGC[f.hero] || ['#c8c8c8', '#888'];
        g.save(); g.strokeStyle = '#3a2a1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(d * R0 * 0.6, 0); g.lineTo(hx, hy); g.stroke(); g.strokeStyle = C[0]; g.lineWidth = 2; g.beginPath(); g.moveTo(d * R0 * 0.6, 0); g.lineTo(hx, hy); g.stroke();
        g.translate(hx, hy); g.rotate(Math.atan2(hy, hx - d * R0 * 0.6)); g.strokeStyle = '#d8d8e0'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.moveTo(8, 0); g.quadraticCurveTo(14, -8, 6, -12); g.moveTo(8, 0); g.quadraticCurveTo(14, 8, 6, 12); g.stroke(); g.restore(); }
      if (W && W.gun) { // a firearm: held level in both hands, kicks back when it fires, flashes at the muzzle
        const rc = f.recoil || 0, rk = W.cls === 'rocket';
        g.save(); g.scale(d, 1); g.translate(R0 * 0.4 - rc * 5, R0 * (rk ? 0.25 : 0.5)); g.rotate(-rc * (rk ? 0.18 : 0.08)); g.scale(0.62, 0.62); WDRAW(g, W, t);
        if (f.flash > 0 && !W.noFlash) { const mx = W.mx || (rk ? 96 : 98), my = W.my !== undefined ? W.my : rk ? -1 : -4, k = 0.7 + Math.random() * 0.6; MGH.glow(g, mx, my, 34 * k, 'rgba(255,220,120,0.9)'); g.fillStyle = '#fff8d0'; g.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5, l = (j % 2 ? 5 : 18) * k * (Math.abs(Math.cos(a)) * 0.8 + 0.4); g.lineTo(mx + 4 + Math.cos(a) * l, my + Math.sin(a) * l * 0.7); } g.closePath(); g.fill(); g.fillStyle = '#ffb030'; g.beginPath(); g.arc(mx + 3, my, 5 * k, 0, 7); g.fill(); }
        g.restore(); return; }
      if (jab && q >= 0 && q <= 1.3) { // the swing arc: a fading crescent in the weapon (or clan) colour
        const c0 = W ? W.c0 : (FXCOL[mv.eff] || [PCOL[f.el]])[mv.eff === 'stun' || mv.eff === 'gust' ? 2 : 1] || PCOL[f.el], R = W ? 40 + W.len * 0.9 : mv.arch === 'spin' ? 70 : mv.arch === 'kick' ? 62 : 52, a0 = W ? (W.cls === 'spear' ? -0.15 : -1.3) : mv.arc ? mv.arc[0] : -1.3, a1 = W ? (W.cls === 'spear' ? 0.15 : 0.9) : mv.arc ? mv.arc[1] : 0.9, cur = a0 + (a1 - a0) * Math.min(1, q), lo = Math.min(a0, cur), hi = Math.max(a0, cur), oy = !W && mv.arch === 'kick' ? 22 : !W && mv.arch === 'uppercut' ? -6 : 4;
        g.save(); g.scale(d, 1); g.globalAlpha = Math.max(0, 1 - q * 0.75) * 0.75; const gr = g.createRadialGradient(0, oy, R * 0.4, 0, oy, R); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.7, c0); gr.addColorStop(1, '#ffffff');
        g.fillStyle = gr; g.beginPath(); g.arc(0, oy, R, lo, hi); g.arc(0, oy, R * 0.55, hi, lo, true); g.closePath(); g.fill(); g.restore(); }
      if (!W) return;
      // weapon held in the front hand; it swings with the strike
      const ang = jab ? (W.cls === 'spear' || W.cls === 'staff' && q < 0 ? 0 : -1.4 + 2.4 * clamp(q, 0, 1)) : f.state === 'atk' && f.mvKind === 'proj' ? -0.4 : -0.9 + Math.sin(t * 3) * 0.06;
      const reach = jab && W.cls === 'spear' ? clamp(q, 0, 1) * 30 : 0;
      g.save(); g.scale(d, 1); g.translate(R0 * 0.72 + reach, R0 * 0.25); g.rotate(ang); const L = W.len || 0;
      WDRAW(g, W, t);
      g.restore();
    },
    drawFighter(g, m, S, f, t) {
      if (f.lives <= 0 || f.state === 'dead') return;
      const p = m.players[f.i];
      // ground shadow on whatever is below
      const gy = this.groundBelow(S, f.x, f.y - 2);
      if (gy < 1300) { const d = gy - f.y; MGH.shadow(g, f.x, gy + 2, 26 * Math.max(0.35, 1 - d / 500), 0.32 * Math.max(0.2, 1 - d / 600)); }
      (f.hist || []).forEach(h => { g.save(); g.globalAlpha = h.t / 0.18 * 0.28; Char.draw(g, h.x, h.y - R0 * 1.25, R0, p.el.id, p.color, { mood: 'determined', seed: f.i * 1.7, look: { x: f.face * 0.8, y: 0 }, noShadow: true, noIdle: true, simple: true, t }); g.restore(); });
      const P = this.pose(f, t) || {};
      const run = f.ground && Math.abs(f.vx) > 40 && f.state === 'idle';
      let mood = P.mood || (f.moodT > 0 && f.mood ? f.mood : (f.pct > 120 ? 'nervous' : 'determined'));
      g.save();
      g.translate(f.x, f.y - R0 * 1.25);
      if (f.spin) g.rotate(t * 16 * Math.sign(f.vx || 1));
      else if (f.spinJ > 0) { f.spinJ -= m.dt; g.rotate((0.35 - f.spinJ) / 0.35 * Math.PI * 2 * f.face); }
      // smooth motion: an eased squash on landing, a lean into the run, a stretch through jumps and falls
      // landing: a small dip (no squashing — heads keep their shape)
      if (f.landT > 0) { f.landT -= m.dt; const q = Math.sin(Math.max(0, f.landT) / 0.12 * Math.PI / 2) * 0.12; g.translate(0, R0 * q * 0.6); }
      if (!f.spin && f.state !== 'hit') { f.lean = (f.lean || 0) + (clamp(f.vx / 6000, -0.08, 0.08) - (f.lean || 0)) * Math.min(1, m.dt * 6); g.rotate(f.lean); }
      if (f.state === 'brace') g.translate(0, R0 * 0.18);
      if (P.lean) { g.translate(0, R0 * 1.25); g.rotate(-f.face * 0.3); g.translate(0, -R0 * 1.25); }
      if (P.spinA) g.scale(Math.cos(P.spinA * Math.PI * 2), 1);
      if (BRAWLX.has(f, 'giant')) { const gs = 1 + 0.32 * Math.min(1, ((f.buffMax || 8) - f.buffT) * 4, f.buffT * 4); g.translate(0, R0 * 1.25); g.scale(gs, gs); g.translate(0, -R0 * 1.25); }
      const blink = f.inv > 0 && Math.floor(t * 16) % 2 === 0;
      if (P.glow || f.charge > 0.2) MGH.glow(g, -f.face * 10, -6, 40 + Math.min(1, f.charge) * 30, PCOL[f.el], 0.8);
      if (f.shield > 0) { g.save(); g.strokeStyle = `rgba(200,240,255,${0.35 + Math.sin(t * 8) * 0.15})`; g.lineWidth = 1; for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3 + t * 0.8; g.beginPath(); g.moveTo(Math.cos(a) * 20, 4 + Math.sin(a) * 20); g.lineTo(Math.cos(a) * 56, 4 + Math.sin(a) * 56); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 4, 54, -2.6, -1.6); g.stroke(); g.restore(); g.save(); const gr = g.createRadialGradient(-6, -14, 4, 0, 0, 60); gr.addColorStop(0, 'rgba(255,255,255,0.15)'); gr.addColorStop(0.8, 'rgba(120,200,255,0.35)'); gr.addColorStop(1, 'rgba(200,240,255,0.85)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 4, 58, 0, 7); g.fill(); g.restore(); }
      if (f.reap > 0) g.scale(Math.cos(t * 30), 1);
      Char.draw(g, 0, 0, R0, p.el.id, p.color, { mood: MGH.persona(mood, p.el.id), seed: f.i * 1.7, look: { x: f.face * 0.8, y: 0 }, walk: run ? 1 : 0, alpha: blink || f.ghost > 0 ? 0.45 : BRAWLX.alpha(f) !== null ? BRAWLX.alpha(f) : BRAWLX.has(f, 'ghost') ? 0.42 + Math.sin(t * 7) * 0.12 : 1, hands: P.hands, feet: P.feet, noShadow: true, noIdle: true, t });
      this.drawWeapon(g, f, t);
      if (f.state === 'atk' && f.mvKind === 'proj' && f.mv && !f.wpn) { const mv = f.mv, C = SIGC[f.hero] || [PCOL[f.el], '#ffffff'], hx = f.face * R0 * 1.2, hy = -R0 * 0.25, sty = SIGSTYLE[f.hero] || 'push';
        const sx = sty === 'summon' ? 0 : sty === 'slam' ? f.face * R0 * 0.6 : sty === 'throw' && f.mvT < mv.st ? -f.face * R0 * 0.5 : hx, sy = sty === 'summon' ? -R0 * 1.9 : sty === 'slam' ? R0 * 1.0 : sty === 'throw' && f.mvT < mv.st ? -R0 * 1.4 : hy;
        if (f.mvT < mv.st) { const q = f.mvT / mv.st; g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, sx, sy, 10 + q * 26, C[0] + 'cc'); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(sx, sy, 2 + q * 5, 0, 7); g.fill();
          for (let j = 0; j < 4; j++) { const a = t * 9 + j * Math.PI / 2, rr = 26 * (1 - q) + 6; g.fillStyle = C[1] || '#fff'; g.beginPath(); g.arc(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr, 2, 0, 7); g.fill(); } g.restore(); }
        else if (f.mvT < mv.st + mv.act + 0.14) { const q = (f.mvT - mv.st) / (mv.act + 0.14); g.save(); g.globalAlpha = 1 - q; g.strokeStyle = C[0]; g.lineWidth = 5 * (1 - q) + 1; g.beginPath(); g.arc(sx, sy, 8 + q * 34, 0, 7); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, 4 + q * 22, 0, 7); g.stroke(); g.restore(); } }
      if (f.hurtFlash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = f.hurtFlash * 2; g.fillStyle = '#ff6040'; g.beginPath(); g.arc(0, 0, R0 * 1.1, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      if (f.buffT > 0) { const B = { col: f.buffCol || '#ffffff' }; if (B) {
        MGH.glow(g, 0, 0, R0 * 1.9, B.col + '44');
        if (f.buff === 'power') { g.save(); g.globalCompositeOperation = 'lighter'; for (let q = 0; q < 9; q++) { const a = q / 9 * Math.PI * 2 + t * 1.5, rr = R0 * 1.05, fx = Math.cos(a) * rr, fy = Math.sin(a) * rr * 1.1 + 4, h = 14 + Math.sin(t * 16 + q * 1.7) * 6;
            const fg = g.createLinearGradient(fx, fy, fx, fy - h); fg.addColorStop(0, 'rgba(255,90,20,0.55)'); fg.addColorStop(1, 'rgba(255,220,80,0)'); g.fillStyle = fg; g.beginPath(); g.moveTo(fx - 6, fy); g.quadraticCurveTo(fx - 4, fy - h * 0.6, fx, fy - h); g.quadraticCurveTo(fx + 4, fy - h * 0.6, fx + 6, fy); g.closePath(); g.fill(); } g.restore(); }
        if (f.buff === 'frost') { for (let q = 0; q < 5; q++) { const a = t * 2 + q * 1.26; ICON(g, 'frost', Math.cos(a) * R0 * 1.15, Math.sin(a) * R0 * 0.9, 0.28, t); } }
        if (f.buff === 'feather' && Math.random() < 0.15) MGH.spark(g, R.range(-R0, R0), R0 * 0.8, 2, '#ffffff');
        if (f.buff === 'thorns') { g.save(); g.fillStyle = B.col; g.strokeStyle = 'rgba(20,10,30,0.7)'; g.lineWidth = 1.2; for (let q = 0; q < 10; q++) { const a = q / 10 * Math.PI * 2 + t * 0.6, r1 = R0 * 1.0, r2 = R0 * 1.25; g.beginPath(); g.moveTo(Math.cos(a - 0.12) * r1, Math.sin(a - 0.12) * r1); g.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); g.lineTo(Math.cos(a + 0.12) * r1, Math.sin(a + 0.12) * r1); g.closePath(); g.fill(); g.stroke(); } g.restore(); }
        if (f.buff === 'vamp') { g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, 0, 0, R0 * 1.6, 'rgba(200,20,60,0.35)'); g.restore(); }
        if (f.buff === 'speed') { g.save(); g.strokeStyle = 'rgba(140,255,120,0.75)'; g.lineCap = 'round'; for (let q = 0; q < 4; q++) { const o = (t * 260 + q * 37) % 60, y = -R0 * 0.6 + q * R0 * 0.45; g.lineWidth = 3 - q * 0.4; g.beginPath(); g.moveTo(-f.face * (R0 * 0.9 + o), y); g.lineTo(-f.face * (R0 * 0.9 + o + 26), y); g.stroke(); } g.restore(); }
        const UP = BRAWLX.aura.call(this, g, f, t); if (UP && UP.traits && UP.traits.includes('speed')) { g.save(); g.strokeStyle = 'rgba(140,255,120,0.75)'; g.lineCap = 'round'; for (let q = 0; q < 4; q++) { const o = (t * 260 + q * 37) % 60, y = -R0 * 0.6 + q * R0 * 0.45; g.lineWidth = 3 - q * 0.4; g.beginPath(); g.moveTo(-f.face * (R0 * 0.9 + o), y); g.lineTo(-f.face * (R0 * 0.9 + o + 26), y); g.stroke(); } g.restore(); }
        ICON(g, UP ? UP.icon : f.buff, 0, -R0 * 3.4 + Math.sin(t * 5) * 3, 0.62, t);
        const fr = clamp(f.buffT / (f.buffMax || 8), 0, 1); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 4; g.beginPath(); g.arc(0, -R0 * 3.4, 15, 0, 7); g.stroke(); g.strokeStyle = B.col; g.lineWidth = 3; g.beginPath(); g.arc(0, -R0 * 3.4, 15, -Math.PI / 2, -Math.PI / 2 + fr * Math.PI * 2); g.stroke(); } }
      if (f.starT > 0) { f.starT -= m.dt; g.save(); g.globalCompositeOperation = 'lighter'; MGH.glow(g, 0, 0, R0 * 2, `hsla(${(t * 360) % 360},100%,60%,0.45)`); for (let q = 0; q < 6; q++) { const a = t * 4 + q * Math.PI / 3, sx = Math.cos(a) * R0 * 1.3, sy = Math.sin(a) * R0 * 1.3; g.fillStyle = `hsl(${(t * 360 + q * 60) % 360},100%,70%)`; g.beginPath(); for (let j = 0; j < 8; j++) { const b = j * Math.PI / 4, l = j % 2 ? 2 : 7; g.lineTo(sx + Math.cos(b) * l, sy + Math.sin(b) * l); } g.fill(); } g.restore(); }
      if (f.frozen > 0) { g.save(); g.globalAlpha = Math.min(0.75, f.frozen * 1.5); g.fillStyle = 'rgba(190,235,255,0.8)'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, rr = R0 * (k % 2 ? 1.05 : 1.3); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr - 6); } g.closePath(); g.fill(); g.stroke(); g.restore(); }
      if (f.parry > 0) { const C = SIGC[f.hero] || ['#ffffff', '#cccccc']; g.save(); g.globalAlpha = 0.5 + Math.sin(t * 30) * 0.25; g.strokeStyle = C[0]; g.lineWidth = 3; g.beginPath(); g.arc(f.face * R0 * 0.9, 0, R0 * 0.9, -1.2, 1.2); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); g.arc(f.face * R0 * 0.9, 0, R0 * 0.75, -1.0, 1.0); g.stroke(); g.restore(); }
      if (f.dazed > 0) for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; ICON(g, 'star', Math.cos(a) * R0 * 0.9, -R0 * 1.55 + Math.sin(a) * R0 * 0.25, 0.32, t); }
      if (f.shockT > 0) { g.save(); g.strokeStyle = '#fff6a0'; g.lineWidth = 2.5; g.shadowColor = '#ffe03a'; g.shadowBlur = 8; for (let k = 0; k < 3; k++) { let a = Math.random() * 6.28, x = Math.cos(a) * R0 * 0.6, y = Math.sin(a) * R0 * 0.8 - 6; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 3; q++) { x += Math.cos(a) * 9 + R.range(-7, 7); y += Math.sin(a) * 9 + R.range(-7, 7); g.lineTo(x, y); } g.stroke(); } g.restore(); }
      if (f.state === 'brace') { g.strokeStyle = 'rgba(255,240,200,0.8)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 4, 50, Math.PI * 0.9, Math.PI * 2.1); g.stroke(); }
      g.restore();
      // name tag arrow over each fighter
      g.fillStyle = p.color; g.beginPath(); g.moveTo(f.x - 8, f.y - 102); g.lineTo(f.x + 8, f.y - 102); g.lineTo(f.x, f.y - 92); g.closePath(); g.fill();
      this.outlined(g, `P${f.i + 1}`, f.x, f.y - 108, 16, p.color);
      if (f.wpn) { const k = Math.max(0, Math.min(f.wpn.t / 22, f.wpn.uses / 12)); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(f.x - 22, f.y - 128, 44, 5); g.fillStyle = f.wpn.d.c0; g.fillRect(f.x - 22, f.y - 128, 44 * k, 5); }
    },
    drawHud(g, m, S, t) {
      // off-screen bubbles for fighters out of view
      S.f.forEach(f => {
        if (f.lives <= 0 || f.state === 'dead') return;
        const sx = (f.x - S.cam.x) * S.cam.z + 640, sy = (f.y - 40 - S.cam.y) * S.cam.z + 345;
        if (sx > 20 && sx < 1260 && sy > 50 && sy < 620) return;
        const bx = clamp(sx, 50, 1230), by = clamp(sy, 90, 570), p = m.players[f.i];
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(bx, by, 32, 0, 7); g.fill(); g.strokeStyle = p.color; g.lineWidth = 3; g.stroke();
        Char.draw(g, bx, by + 4, 20, p.el.id, p.color, { headOnly: true, noArms: true, noFeet: true, mood: 'scared', seed: f.i, noShadow: true });
        const a = Math.atan2(sy - by, sx - bx); g.fillStyle = p.color; g.beginPath(); g.moveTo(bx + Math.cos(a) * 44, by + Math.sin(a) * 44); g.lineTo(bx + Math.cos(a + 0.4) * 32, by + Math.sin(a + 0.4) * 32); g.lineTo(bx + Math.cos(a - 0.4) * 32, by + Math.sin(a - 0.4) * 32); g.closePath(); g.fill();
      });
      // bottom panels: portrait, damage %, lives
      const vis = S.f.filter(o => !o.watch);
      S.f.forEach((f, i) => {
        if (f.watch) return;
        const p = m.players[i], x = vis.length === 2 ? 320 + vis.indexOf(f) * 640 : 160 + i * 320, y = 668;
        const out = f.lives <= 0;
        g.save(); g.globalAlpha = out ? 0.5 : 1;
        g.fillStyle = 'rgba(12,8,30,0.72)'; MGH.rr(g, x - 140, y - 38, 280, 76, 18); g.fill();
        g.strokeStyle = p.color; g.lineWidth = 3; g.stroke();
        Char.draw(g, x - 104, y + 2, 26, p.el.id, p.color, { headOnly: true, noArms: true, noFeet: true, mood: out ? 'out' : f.state === 'hit' ? 'hurt' : f.pct > 120 ? 'nervous' : 'determined', seed: i, noShadow: true, look: { x: 0.6, y: 0 } });
        MGH.text(g, p.name, x - 66, y - 14, 15, p.color, 'left', 'bold');
        // damage %: white -> yellow -> red, shaking when freshly hit
        const pc = Math.round(f.pct), heat = clamp(f.pct / 160, 0, 1);
        const col = heat < 0.5 ? `rgb(255,${255},${Math.round(255 - heat * 2 * 200)})` : `rgb(255,${Math.round(255 - (heat - 0.5) * 2 * 210)},${Math.round(55 - (heat - 0.5) * 2 * 40)})`;
        const jig = f.hurtFlash > 0 ? R.range(-4, 4) : 0;
        if (A.stamina && !out) { const hp = Math.max(0, Math.ceil(A.stamina - f.pct)), q = hp / A.stamina; g.fillStyle = 'rgba(255,255,255,0.15)'; MGH.rr(g, x - 66, y + 8, 150, 14, 7); g.fill(); g.fillStyle = q > 0.5 ? '#7cf06a' : q > 0.25 ? '#ffd34d' : '#ff6b6b'; MGH.rr(g, x - 66, y + 8, 150 * q, 14, 7); g.fill(); this.outlined(g, `${hp}`, x + 110 + jig, y + 26 + jig, 26, '#fff'); }
        else this.outlined(g, out ? 'OUT' : `${pc}%`, x + 20 + jig, y + 26 + jig, 38, out ? '#999' : col);
        // lives
        for (let k = 0; k < (A.lives || 6); k++) { const lx = x - 60 + k * 15, ly = y - 2; g.fillStyle = k < f.lives ? p.color : 'rgba(255,255,255,0.15)'; g.beginPath(); g.arc(lx, ly, 5.5, 0, 7); g.fill(); if (k < f.lives) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(lx - 1.5, ly - 1.5, 1.8, 0, 7); g.fill(); } }
        // power name + cooldown ring
        MGH.text(g, (f.bHeld && f.charge > 0.2 ? '' : STRIKE(f.hero).name + ' · ') + (SIGN[f.hero] || NAMES[f.el][1]), x + 120, y - 14, 10, '#cfc6ee', 'right');
        if (f.cdProj > 0) { g.strokeStyle = PCOL[f.el]; g.lineWidth = 3; g.beginPath(); g.arc(x + 112, y + 12, 8, -Math.PI / 2, -Math.PI / 2 + (1 - f.cdProj / 0.55) * Math.PI * 2); g.stroke(); }
        if (f.kos) MGH.text(g, `KO×${f.kos}`, x + 120, y + 30, 12, '#ffe680', 'right', 'bold');
        g.restore();
      });
      // banner
      if (S.banner) {
        const b = S.banner, k = b.t, pop = k < 0.15 ? 1.4 - k / 0.15 * 0.4 : 1, a = k > 2 ? 1 - (k - 2) / 0.4 : 1;
        g.save(); g.globalAlpha = Math.max(0, a); g.translate(640, 110); g.scale(pop, pop);
        g.fillStyle = 'rgba(10,6,30,0.7)'; MGH.rr(g, -300, -34, 600, 54, 16); g.fill();
        this.outlined(g, b.text, 0, 6, 30, '#ffe680'); g.restore();
      }
      if (S.endT >= 0) { const k = S.endT; g.save(); g.globalAlpha = Math.min(1, k * 3); g.translate(640, 330); const sc = k < 0.25 ? 2.2 - k / 0.25 * 1.2 : 1; g.scale(sc, sc); this.outlined(g, 'GAME!', 0, 0, 110, '#ffe680'); g.restore(); }
      // the clock gets dramatic at the end
      if (m.game.dur) { const left = m.game.dur - m.t; if (left < 30 && left > 0) this.outlined(g, `${Math.ceil(left)}`, 640, 168, 40 + (left < 10 ? 10 * (1 - (left % 1)) : 0), left < 10 ? '#ff6b6b' : '#ffe680'); }
    },
  };
  if (A.over) Object.assign(game, A.over);
  game._W = { HMOVES, UPA, DNA, STRIKE, HSTRIKE, ARCH, WEAP, GUNS, ITEMS, WDRAW, ORB, ICON, HERO_WEAPON, PUP }; MG.def(game);
  }
  defArena(CLASH);
  window.BrawlArena = defArena; // the other arenas live in games12.js
})();
