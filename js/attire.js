// Alternate attire: some heroes have extra outfits the player can switch to on the avatar select screen (Y / X).
// Each alternate is a full outfit (same fields as Char.OUTFIT) plus optional clan colour overrides for gloves and shoes.
(function () {
  const A = {
    0: [{ name: 'Storm Chaser', o: { style: 5, top: '#5a6a8a', trim: '#ffffff', bottoms: '#2a3448', paint: 'bolt', paintCol: ['#ffe03a', '#2a3448'] }, c: { glove: '#ffffff', cuff: '#5a6a8a', shoe: '#2a3448', sole: '#ffffff' } },
        { name: 'Kite Pilot', o: { style: 2, top: '#ff7ab8', trim: '#ffffff', bottoms: '#3a4a7a', stripe: '#ffffff', paint: 'hearts', paintCol: ['#ff7ab8'] }, c: { glove: '#ffffff', cuff: '#ff7ab8', shoe: '#ff7ab8', sole: '#ffffff' } }],
    1: [{ name: 'Beach Day', o: { style: 9, top: '#ffe07a', trim: '#ff8a5a', bottoms: '#3fb8c8', dots: '#ff8a5a' }, c: { glove: '#ffe07a', cuff: '#ff8a5a', shoe: '#ff8a5a', sole: '#ffffff', boot: false } },
        { name: 'Deep Diver', o: { style: 6, top: '#1f3f7a', trim: '#ffd34d', bottoms: '#0f1f40', mask: 'goggles', maskCol: ['rgba(120,220,255,0.45)', '#ffd34d'] }, c: { glove: '#ffd34d', cuff: '#1f3f7a', shoe: '#1f3f7a', sole: '#ffd34d' } }],
    2: [{ name: 'Fire Crew', o: { style: 8, top: '#2a2a30', trim: '#ffd34d', bottoms: '#3a2a20', stripe: '#e8ff3a', paint: 'warstripes', paintCol: ['#2a2a30'] }, c: { glove: '#3a3a40', cuff: '#ffd34d', shoe: '#2a2a30', sole: '#ffd34d', boot: true } },
        { name: 'Sunset Hoodie', o: { style: 4, top: '#ff9a3a', trim: '#fff1c8', bottoms: '#5a2a3a', paint: 'sparkles', paintCol: ['#ffd34d'] }, c: { glove: '#fff1c8', cuff: '#ff9a3a', shoe: '#5a2a3a' } }],
    3: [{ name: 'Rock Star', o: { style: 2, top: '#2a2a30', trim: '#6cb83c', bottoms: '#2a2a30', stripe: '#6cb83c', paint: 'stareye', paintCol: ['#2a2a30', '#6cb83c'] }, c: { glove: '#2a2a30', cuff: '#6cb83c', shoe: '#2a2a30', sole: '#6cb83c', boot: false } },
        { name: 'Camper', o: { style: 6, top: '#c87a3a', trim: '#fff1c8', bottoms: '#4a5a3a' }, c: { glove: '#c87a3a', cuff: '#fff1c8' } }],
    4: [{ name: 'Chimney Sweep', o: { style: 8, top: '#3a3a40', trim: '#c8ccd6', bottoms: '#2a2a30', stripe: '#c8ccd6', mask: 'bandana', maskCol: ['#5a5e6a', '#c8ccd6'] }, c: { glove: '#2a2a30', shoe: '#2a2a30' } }],
    5: [{ name: 'Rainbow Coat', o: { style: 5, top: '#ff6a8a', trim: '#ffd34d', bottoms: '#3f5a7a', paint: 'tearline', paintCol: ['#5ab8ff'] }, c: { glove: '#ff6a8a', shoe: '#ff6a8a', lace: '#ffd34d' } }],
    6: [{ name: 'Gem Cutter', o: { style: 3, top: '#8a5ac8', trim: '#ffcc40', bottoms: '#3a2a5a', patch: 'gear', mask: 'goggles', maskCol: ['rgba(255,220,120,0.45)', '#5a4a3a'] }, c: { glove: '#ffcc40', cuff: '#8a5ac8' } }],
    7: [{ name: 'Autumn Smock', o: { style: 9, top: '#ffb04a', trim: '#ffffff', bottoms: '#a8502a', dots: '#ff6a3a' }, c: { glove: '#ffe0b0', cuff: '#a8502a', shoe: '#a8502a', sole: '#ffb04a' } }],
    8: [{ name: 'Ski Racer', o: { style: 2, top: '#e8324a', trim: '#ffffff', bottoms: '#2a3a6a', stripe: '#ffffff', mask: 'goggles', maskCol: ['rgba(255,160,60,0.55)', '#2a3a6a'] }, c: { glove: '#e8324a', cuff: '#ffffff', shoe: '#2a3a6a', sole: '#ffffff' } }],
    9: [{ name: 'Gold Rush', o: { style: 2, top: '#ffd02a', trim: '#7a3cc8', bottoms: '#2b2b38', stripe: '#7a3cc8', patch: 'bolt', paint: 'bolt', paintCol: ['#7a3cc8', '#ffd02a'] }, c: { glove: '#7a3cc8', cuff: '#ffd02a', shoe: '#ffd02a', sole: '#7a3cc8' } }],
    11: [{ name: 'Cool Ash', o: { style: 4, top: '#c8ccd6', trim: '#ff7a2a', bottoms: '#3a3036', paint: 'tearline', paintCol: ['#ff7a2a'] }, c: { glove: '#c8ccd6', shoe: '#c8ccd6', sole: '#ff7a2a' } }],
    12: [{ name: 'Night Shift', o: { style: 7, top: '#2a2440', trim: '#ffcf3a', bottoms: '#1a1430', paint: 'stareye', paintCol: ['#ffcf3a', '#2a2440'] }, c: { glove: '#2a2440', shoe: '#2a2440' } }],
    13: [{ name: 'Daybreak', o: { style: 7, top: '#ffb8d8', trim: '#fff3b0', bottoms: '#6a5ab0', paint: 'sparkles', paintCol: ['#fff3b0'] }, c: { glove: '#ffb8d8', cuff: '#fff3b0', shoe: '#6a5ab0' } }],
    14: [{ name: 'Chrome', o: { style: 3, top: '#c8d0dc', trim: '#2a2e36', bottoms: '#2a2e36', patch: 'gear', paint: 'circuit', paintCol: ['#ffb03a'] }, c: { glove: '#2a2e36', cuff: '#c8d0dc' } }],
    16: [{ name: 'Unplugged', o: { style: 4, top: '#ffffff', trim: '#ff6ad8', bottoms: '#1a1a24', paint: 'warstripes', paintCol: ['#ff6ad8'] }, c: { glove: '#ffffff', cuff: '#ff6ad8', shoe: '#ffffff' } }],
    18: [{ name: 'Flipped Poles', o: { style: 0, top: '#3a6aff', trim: '#e8323e', bottoms: '#2a3a6a', badge: '#c8c8d0', mask: 'domino', maskCol: ['#3a6aff', '#e8324a'] }, c: { glove: '#e8323e', cuff: '#3a6aff', shoe: '#3a6aff', sole: '#e8323e' } }],
    22: [{ name: 'Mint Fizz', o: { style: 9, top: '#c8ffe8', trim: '#3ac8a8', bottoms: '#3ac8a8', dots: '#ffffff', paint: 'whiskers', paintCol: ['#3ac8a8'] }, c: { glove: '#c8ffe8', cuff: '#3ac8a8', shoe: '#3ac8a8' } }],
    29: [{ name: 'Night Bee', o: { style: 2, top: '#2a2a1a', trim: '#ffd02a', bottoms: '#ffd02a', stripe: '#ffd02a', paint: 'warstripes', paintCol: ['#ffd02a'] }, c: { glove: '#2a2a1a', cuff: '#ffd02a', shoe: '#2a2a1a', sole: '#ffd02a' } }],
    10: [{ name: 'Oasis Robe', o: { style: 7, top: '#3ab8a8', trim: '#ffd34d', bottoms: '#8a6a3a' }, c: { glove: '#3ab8a8', cuff: '#ffd34d' } },
         { name: 'Sand Surfer', o: { style: 2, top: '#ff8a3a', trim: '#fff1c8', bottoms: '#3a6a9a', stripe: '#fff1c8', paint: 'warstripes', paintCol: ['#ffffff'] }, c: { glove: '#fff1c8', cuff: '#ff8a3a', shoe: '#ff8a3a', sole: '#fff1c8', boot: false } }],
    15: [{ name: 'Moonwalker', o: { style: 6, top: '#e8e8f0', trim: '#9a6aff', bottoms: '#5a5a70', mask: 'goggles', maskCol: ['rgba(200,170,255,0.5)', '#9a6aff'] }, c: { glove: '#e8e8f0', cuff: '#9a6aff', shoe: '#e8e8f0', sole: '#5a5a70' } },
         { name: 'Black Hole', o: { style: 7, top: '#0a0a14', trim: '#ff9a3a', bottoms: '#0a0a14', paint: 'stareye', paintCol: ['#0a0a14', '#ff9a3a'] }, c: { glove: '#1a1a24', cuff: '#ff9a3a', shoe: '#0a0a14', sole: '#ff9a3a' } }],
    17: [{ name: 'Hazmat', o: { style: 5, top: '#ffd02a', trim: '#2a2a1a', bottoms: '#2a4a1a', mask: 'goggles', maskCol: ['rgba(154,255,58,0.45)', '#2a2a1a'] }, c: { glove: '#2a2a1a', cuff: '#ffd02a', shoe: '#2a2a1a', sole: '#ffd02a' } },
         { name: 'Swamp Hoodie', o: { style: 4, top: '#5a3a7a', trim: '#9aff3a', bottoms: '#1a2a10', paint: 'swirl', paintCol: ['#2a5a0a'] }, c: { glove: '#9aff3a', cuff: '#5a3a7a' } }],
    19: [{ name: 'Haunted Tux', o: { style: 11, top: '#2a2a3a', trim: '#e8f4ff', bottoms: '#2a2a3a', paint: 'sugarskull', paintCol: ['#2a2a3a', '#2a2a3a'] }, c: { glove: '#ffffff', cuff: '#2a2a3a', shoe: '#2a2a3a', sole: '#8ac8ff' } },
         { name: 'Pumpkin Patch', o: { style: 3, top: '#ff8a2a', trim: '#3a6a2a', bottoms: '#3a2a4a', patch: 'gear', mask: 'hockey', maskCol: ['#f4f2ea', '#ff8a2a'] }, c: { glove: '#ff8a2a', cuff: '#3a6a2a', shoe: '#3a2a4a' } }],
    20: [{ name: 'Clock Tower', o: { style: 0, top: '#6a3a2a', trim: '#ffd34d', bottoms: '#2a1a14', badge: '#ffd34d' }, c: { glove: '#ffd34d', cuff: '#6a3a2a', shoe: '#2a1a14', sole: '#ffd34d' } },
         { name: 'Future Suit', o: { style: 6, top: '#f0f4ff', trim: '#3ad8c8', bottoms: '#2a3a5a', paint: 'circuit', paintCol: ['#3ad8c8'] }, c: { glove: '#3ad8c8', cuff: '#f0f4ff', shoe: '#f0f4ff', sole: '#3ad8c8' } }],
    21: [{ name: 'Calligrapher', o: { style: 7, top: '#f4ecd8', trim: '#14143a', bottoms: '#14143a', paint: 'ink', paintCol: ['#14143a'] }, c: { glove: '#f4ecd8', cuff: '#14143a' } },
         { name: 'Squid Splash', o: { style: 9, top: '#ff7ab8', trim: '#14143a', bottoms: '#14143a', dots: '#14143a', paint: 'diamonds', paintCol: ['#14143a', '#ff7ab8'] }, c: { glove: '#ff7ab8', cuff: '#14143a', shoe: '#ff7ab8' } }],
    23: [{ name: 'Astronaut', o: { style: 6, top: '#f4f4f8', trim: '#e8324a', bottoms: '#c8c8d0' }, c: { glove: '#f4f4f8', cuff: '#e8324a', shoe: '#f4f4f8', sole: '#5a5a70', boot: true } },
         { name: 'Nebula', o: { style: 4, top: '#c83a9a', trim: '#5ad8ff', bottoms: '#2a1a6a', paint: 'sparkles', paintCol: ['#5ad8ff'] }, c: { glove: '#5ad8ff', cuff: '#c83a9a' } }],
    24: [{ name: 'Gum Drop', o: { style: 2, top: '#8a3ae8', trim: '#ffe03a', bottoms: '#ff7ab8', stripe: '#ffe03a', paint: 'hearts', paintCol: ['#8a3ae8'] }, c: { glove: '#ffe03a', cuff: '#8a3ae8', shoe: '#8a3ae8', sole: '#ffe03a' } },
         { name: 'Choco Coat', o: { style: 5, top: '#7a4a2a', trim: '#ffe0ec', bottoms: '#4a2a1a' }, c: { glove: '#ffe0ec', cuff: '#7a4a2a', shoe: '#7a4a2a', sole: '#ffe0ec' } }],
    25: [{ name: 'Rose Gardener', o: { style: 3, top: '#e8324a', trim: '#2a5a2a', bottoms: '#2a5a2a', patch: 'gear' }, c: { glove: '#2a5a2a', cuff: '#e8324a' } },
         { name: 'Bramble Cloak', o: { style: 7, top: '#3a2a1a', trim: '#e8324a', bottoms: '#1a1410', paint: 'swirl', paintCol: ['#2a5a2a'] }, c: { glove: '#3a2a1a', shoe: '#3a2a1a' } }],
    26: [{ name: 'Train Driver', o: { style: 0, top: '#2a3a6a', trim: '#c8783a', bottoms: '#1a2440', badge: '#ffd34d' }, c: { glove: '#2a2a30', cuff: '#c8783a', shoe: '#2a2a30' } },
         { name: 'Brass Diver', o: { style: 6, top: '#d8a040', trim: '#5a3a2a', bottoms: '#5a3a2a', mask: 'goggles', maskCol: ['rgba(120,200,190,0.5)', '#5a3a2a'] }, c: { glove: '#d8a040', cuff: '#5a3a2a', shoe: '#5a3a2a', boot: true } }],
    27: [{ name: 'Newsprint', o: { style: 8, top: '#e8e8e0', trim: '#2a2a2a', bottoms: '#4a4a4a', stripe: '#2a2a2a' }, c: { glove: '#e8e8e0', cuff: '#2a2a2a', shoe: '#2a2a2a', sole: '#e8e8e0' } },
         { name: 'Crane Kimono', o: { style: 7, top: '#ffffff', trim: '#c8302a', bottoms: '#2a2a40', paint: 'tearline', paintCol: ['#c8302a'] }, c: { glove: '#ffffff', cuff: '#c8302a' } }],
    28: [{ name: 'Retro Wave', o: { style: 2, top: '#ff3ab8', trim: '#3affe8', bottoms: '#2a1a4a', stripe: '#3affe8', paint: 'circuit', paintCol: ['#ff3ab8'] }, c: { glove: '#3affe8', cuff: '#ff3ab8', shoe: '#ff3ab8', sole: '#3affe8' } },
         { name: 'Glow Raincoat', o: { style: 5, top: '#c8ff3a', trim: '#16141c', bottoms: '#16141c' }, c: { glove: '#c8ff3a', cuff: '#16141c', shoe: '#16141c', sole: '#c8ff3a' } }],
    // the three custom heroes: an alternate uses a standard outfit style (their capes stay on)
    30: [{ name: 'Dress Uniform', o: { style: 0, top: '#2a3a24', trim: '#ffd34d', bottoms: '#1a2414', badge: '#ffd34d' }, c: { glove: '#f4f2ea', cuff: '#2a3a24' } },
         { name: 'Snow Ops', o: { style: 6, top: '#f0f2f4', trim: '#8a9aa8', bottoms: '#c8ccd6', paint: 'camo', paintCol: ['#8a9aa8', '#c8ccd6'] }, c: { glove: '#f0f2f4', cuff: '#8a9aa8', shoe: '#c8ccd6' } }],
    31: [{ name: 'Opera Night', o: { style: 11, top: '#1a1a2a', trim: '#ffffff', bottoms: '#1a1a2a', mask: 'domino', maskCol: ['#1a1a2a', '#ffd34d'] }, c: { glove: '#ffffff', cuff: '#1a1a2a' } },
         { name: 'Crimson Hoodie', o: { style: 4, top: '#7a0a1e', trim: '#1a1220', bottoms: '#1a1220', paint: 'tearline', paintCol: ['#7a0a1e'] }, c: { glove: '#1a1220', cuff: '#7a0a1e' } }],
    32: [{ name: 'Storm Robe', o: { style: 7, top: '#3a2a7a', trim: '#ffd34d', bottoms: '#2a1a5a', paint: 'bolt', paintCol: ['#ffd34d', '#3a2a7a'] }, c: { glove: '#ffd34d', cuff: '#3a2a7a' } },
         { name: 'Golden Armour', o: { style: 3, top: '#e8b830', trim: '#7a5210', bottoms: '#7a4ad8', patch: 'gear' }, c: { glove: '#e8b830', cuff: '#7a4ad8' } }],
    33: [{ name: 'Black Tie', o: { style: 11, top: '#16161e', trim: '#f4f4f4', bottoms: '#16161e', mask: 'domino', maskCol: ['#16161e', '#c8ccd4'] }, c: { glove: '#f4f4f4', cuff: '#16161e', shoe: '#0e0e12' } },
         { name: 'Desert Op', o: { style: 5, top: '#d8c49a', trim: '#6a5a3a', bottoms: '#5a4a32' }, c: { glove: '#6a5a3a', cuff: '#d8c49a', shoe: '#6a4a2a' } }],
    35: [{ name: 'Night Pharaoh', o: { style: 7, top: '#1a1a4a', trim: '#f4c430', bottoms: '#f4f0e0', nemes: [['#9ab0ff', '#3a4ab8', '#14185a'], ['#2a2a3a', '#14141e', '#0a0a10']] }, c: { glove: '#b8743e', cuff: '#f4c430', shoe: '#2a2a3a' } },
         { name: 'Sun Robe', o: { style: 7, top: '#ffffff', trim: '#3ac8b8', bottoms: '#f4c430', nemes: [['#fffbe0', '#ffffff', '#d8d0bc'], ['#7affe8', '#3ac8b8', '#1a7a6a']] }, c: { glove: '#b8743e', cuff: '#3ac8b8', shoe: '#c8a060' } }],
    34: [{ name: 'Tartan Punk', o: { style: 3, top: '#c8202e', trim: '#1a1a1e', bottoms: '#1a1a1e', patch: 'star' }, c: { glove: '#1a1a1e', cuff: '#c8202e' } },
         { name: 'Neon Mosh', o: { style: 4, top: '#ff3ad8', trim: '#1a1a1e', bottoms: '#2a2a3a', paint: 'bolt', paintCol: ['#3affe8', '#1a1a1e'] }, c: { glove: '#3affe8', cuff: '#ff3ad8', shoe: '#1a1a1e', sole: '#3affe8' } }],
  };
  const BASE_O = {}, BASE_C = {};
  for (const el in A) { BASE_O[el] = Char.OUTFIT[el]; BASE_C[el] = CLAN[el]; }
  Object.assign(Char, {
    ATTIRE: A,
    attire: {},
    // number of outfits for a hero (1 = no alternates)
    attireCount(el) { return A[el] ? A[el].length + 1 : 1; },
    attireName(el, i = this.attire[el] || 0) { if (!A[el]) return ''; return i ? A[el][i - 1].name + (A[el][i - 1].o.paint || A[el][i - 1].o.mask ? ' 🎭' : '') : (this.ATTIRE_DEF[el] || 'Classic'); },
    ATTIRE_DEF: { 0: 'Sky Scout', 1: 'Sailor Suit', 2: 'Varsity', 3: 'Gardener', 4: 'Smoky Hoodie', 5: 'Raincoat', 6: 'Miner', 7: 'Flower Smock', 8: 'Puffy Parka', 9: 'Purple Varsity', 11: 'Lava Hoodie', 12: 'Gold Sailor', 13: 'Starry Cloak', 14: 'Mechanic', 16: 'Punk Jacket', 18: 'Magnet Jacket', 22: 'Bubble Smock', 29: 'Bee Varsity', 10: 'Explorer', 15: 'Gravity Hoodie', 17: 'Toxic Vest', 19: 'Ghostly Cloak', 20: 'Time Parka', 21: 'Ink Hoodie', 23: 'Cosmic Cloak', 24: 'Candy Smock', 25: 'Thorn Vest', 26: 'Steam Overalls', 27: 'Paper Cloak', 28: 'Neon Parka', 30: 'Plate Carrier', 31: 'Tailcoat', 32: 'Chiton', 33: 'Trench Coat', 34: 'Ripped Jeans', 35: 'Royal Kilt' },
    setAttire(el, i, noSave) {
      if (!A[el]) return;
      const n = A[el].length + 1; i = ((i % n) + n) % n; this.attire[el] = i;
      if (i === 0) { this.OUTFIT[el] = BASE_O[el]; CLAN[el] = BASE_C[el]; }
      else { const alt = A[el][i - 1]; this.OUTFIT[el] = Object.assign({}, alt.o); CLAN[el] = Object.assign({}, BASE_C[el], alt.c || {}); }
      if (!noSave) { try { localStorage.setItem('ff_attire', JSON.stringify(this.attire)); } catch (e) { /* nothing persists */ } }
    },
    cycleAttire(el, d) { if (A[el]) this.setAttire(el, (this.attire[el] || 0) + d); return !!A[el]; },
  });
  try { const s = JSON.parse(localStorage.getItem('ff_attire') || 'null'); if (s) for (const el in s) Char.setAttire(+el, +s[el] || 0, true); } catch (e) { /* ignore */ }
})();

// ---------------------------------------------------------------- face paint, tattoos and masks that come with some alternates
// Head frame (side view, facing left): radius r, eye at (-0.42r, -0.11r), mouth at (-0.8r, 0.3r), nose at (-0.97r, 0).
(function () {
  const EX = -0.42, EY = -0.11;
  const star = (g, x, y, R, ri, n = 5, rot = -Math.PI / 2) => { g.beginPath(); for (let k = 0; k < n * 2; k++) { const a = rot + k * Math.PI / n, rr = k % 2 ? ri : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); };
  const heart = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.3, y, x - s * 0.7, y - s * 1.0, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.7, y - s * 1.0, x + s * 1.3, y, x, y + s * 0.9); g.closePath(); };
  // skin layer: drawn under the eyes, mouth and hair
  const PAINT = {
    warstripes(g, r, c) { g.fillStyle = c[0]; for (const y of [0.06, 0.2]) { g.beginPath(); g.moveTo(r * -0.5, r * (y + 0.02)); g.lineTo(r * -0.08, r * (y - 0.06)); g.lineTo(r * -0.06, r * (y - 0.01)); g.lineTo(r * -0.48, r * (y + 0.07)); g.closePath(); g.fill(); } },
    bolt(g, r, c) { g.fillStyle = c[0]; g.strokeStyle = c[1] || 'rgba(0,0,0,0.35)'; g.lineWidth = Math.max(0.6, r * 0.02); g.beginPath(); const P = [[-0.12, -0.46], [0.08, -0.46], [-0.02, -0.12], [0.14, -0.12], [-0.16, 0.4], [-0.08, 0.04], [-0.24, 0.04]]; P.forEach(([x, y], k) => k ? g.lineTo(r * x, r * y) : g.moveTo(r * x, r * y)); g.closePath(); g.fill(); g.stroke(); },
    stareye(g, r, c) { g.fillStyle = c[0]; star(g, r * EX, r * EY, r * 0.4, r * 0.19); g.fill(); g.strokeStyle = c[1] || 'rgba(255,255,255,0.6)'; g.lineWidth = Math.max(0.6, r * 0.025); g.stroke(); },
    diamonds(g, r, c) { g.fillStyle = c[0]; for (const [y, s] of [[-0.42, 1], [0.2, 1.25]]) { const x = r * EX, yy = r * y, w = r * 0.06, h = r * 0.11 * s; g.beginPath(); g.moveTo(x, yy - h); g.lineTo(x + w, yy); g.lineTo(x, yy + h); g.lineTo(x - w, yy); g.closePath(); g.fill(); } g.fillStyle = c[1] || '#ff4a6a'; g.beginPath(); g.arc(r * -0.97, 0, r * 0.12, 0, 7); g.fill(); },
    swirl(g, r, c) { g.strokeStyle = c[0]; g.lineWidth = Math.max(0.8, r * 0.04); g.lineCap = 'round'; const x = r * -0.12, y = r * 0.22; g.beginPath(); for (let a = 0; a < 9.5; a += 0.2) { const rr = r * 0.025 * a; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.stroke(); g.beginPath(); g.moveTo(x + r * 0.22, y - r * 0.1); g.quadraticCurveTo(x + r * 0.36, y - r * 0.35, x + r * 0.2, y - r * 0.5); g.stroke(); },
    whiskers(g, r, c) { g.strokeStyle = c[0]; g.lineWidth = Math.max(0.7, r * 0.03); g.lineCap = 'round'; for (const d of [-0.07, 0, 0.07]) { g.beginPath(); g.moveTo(r * -0.68, r * (0.12 + d * 0.6)); g.quadraticCurveTo(r * -0.5, r * (0.12 + d * 1.4), r * -0.3, r * (0.12 + d * 2.6)); g.stroke(); } g.fillStyle = c[0]; heart(g, r * -0.99, r * -0.02, r * 0.07); g.fill(); },
    hearts(g, r, c) { g.fillStyle = c[0]; for (const [x, y, s] of [[-0.32, 0.2, 0.06], [-0.18, 0.12, 0.045], [-0.2, 0.28, 0.035]]) { heart(g, r * x, r * y, r * s); g.fill(); } },
    sugarskull(g, r, c) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(r * -0.55, r * 0.05, r * 0.45, r * 0.5, 0, 0, 7); g.fill(); g.fillStyle = c[0]; g.beginPath(); g.arc(r * EX, r * EY, r * 0.24, 0, 7); g.fill(); g.fillStyle = c[1] || '#2a1a2a'; g.beginPath(); g.moveTo(r * -0.97, r * -0.06); g.lineTo(r * -0.9, r * 0.1); g.lineTo(r * -1.04, r * 0.1); g.closePath(); g.fill();
      g.strokeStyle = c[1] || '#2a1a2a'; g.lineWidth = Math.max(0.6, r * 0.02); for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(r * (-0.8 + k * 0.06), r * 0.36); g.lineTo(r * (-0.8 + k * 0.06), r * 0.46); g.stroke(); } g.fillStyle = c[0]; for (const a of [0, 1.2, 2.4, 3.6, 4.8]) { g.beginPath(); g.arc(r * EX + Math.cos(a) * r * 0.31, r * EY + Math.sin(a) * r * 0.31, r * 0.03, 0, 7); g.fill(); } },
    camo(g, r, c) { g.fillStyle = c[0]; for (const [x, y, w, h, a] of [[-0.62, 0.12, 0.16, 0.06, -0.3], [-0.3, 0.08, 0.14, 0.05, 0.2], [-0.15, 0.3, 0.12, 0.05, -0.2], [-0.68, -0.32, 0.1, 0.04, 0.1]]) { g.beginPath(); g.ellipse(r * x, r * y, r * w, r * h, a, 0, 7); g.fill(); } g.fillStyle = c[1] || c[0]; g.fillRect(r * -0.75, r * 0.02, r * 0.55, r * 0.05); },
    circuit(g, r, c) { g.strokeStyle = c[0]; g.fillStyle = c[0]; g.lineWidth = Math.max(0.6, r * 0.025); g.shadowColor = c[0]; g.shadowBlur = r * 0.15; const L = [[[-0.62, 0.12], [-0.4, 0.12], [-0.3, 0.24], [-0.06, 0.24]], [[-0.5, 0.22], [-0.42, 0.34], [-0.2, 0.34]], [[-0.18, -0.08], [-0.08, 0.04], [0.1, 0.04]]];
      for (const P of L) { g.beginPath(); P.forEach(([x, y], k) => k ? g.lineTo(r * x, r * y) : g.moveTo(r * x, r * y)); g.stroke(); const e = P[P.length - 1]; g.beginPath(); g.arc(r * e[0], r * e[1], r * 0.035, 0, 7); g.fill(); } g.shadowBlur = 0; },
    sparkles(g, r, c) { g.fillStyle = c[0]; for (const [x, y, s] of [[-0.3, 0.18, 0.08], [-0.15, 0.06, 0.05], [-0.6, -0.42, 0.05], [-0.18, 0.32, 0.04]]) { star(g, r * x, r * y, r * s, r * s * 0.35, 4); g.fill(); } },
    ink(g, r, c) { g.fillStyle = c[0]; g.beginPath(); g.moveTo(r * -0.5, r * 0.1); g.quadraticCurveTo(r * -0.2, r * 0.0, r * -0.06, r * 0.16); g.quadraticCurveTo(r * -0.12, r * 0.12, r * -0.24, r * 0.16); g.quadraticCurveTo(r * -0.38, r * 0.2, r * -0.5, r * 0.1); g.fill(); g.beginPath(); g.moveTo(r * -0.16, r * 0.24); g.quadraticCurveTo(r * -0.05, r * 0.32, r * -0.14, r * 0.46); g.quadraticCurveTo(r * -0.2, r * 0.34, r * -0.16, r * 0.24); g.fill(); for (const [x, y, q] of [[-0.3, 0.3, 0.035], [-0.04, 0.42, 0.025], [-0.24, 0.42, 0.02]]) { g.beginPath(); g.arc(r * x, r * y, r * q, 0, 7); g.fill(); } },
    tearline(g, r, c) { g.fillStyle = c[0]; g.beginPath(); g.moveTo(r * -0.44, r * 0.14); g.quadraticCurveTo(r * -0.36, r * 0.28, r * -0.42, r * 0.33); g.quadraticCurveTo(r * -0.5, r * 0.28, r * -0.44, r * 0.14); g.fill(); g.strokeStyle = c[0]; g.lineWidth = Math.max(0.6, r * 0.025); g.beginPath(); g.arc(r * EX, r * EY, r * 0.32, 1.3, 3.0); g.stroke(); },
  };
  // over the face: masks, goggles, bandanas
  const MASK = {
    domino(g, r, c) { g.save(); g.fillStyle = c[0]; g.strokeStyle = c[1] || 'rgba(0,0,0,0.45)'; g.lineWidth = Math.max(0.6, r * 0.025);
      g.beginPath(); g.moveTo(r * -1.0, r * -0.2); g.quadraticCurveTo(r * -0.7, r * -0.46, r * -0.2, r * -0.34); g.quadraticCurveTo(r * 0.1, r * -0.28, r * 0.25, r * -0.2); g.lineTo(r * 0.25, r * 0.0); g.quadraticCurveTo(r * -0.1, r * 0.02, r * -0.3, r * 0.14); g.quadraticCurveTo(r * -0.7, r * 0.22, r * -0.98, r * 0.04); g.closePath();
      g.ellipse(r * EX, r * EY, r * 0.2, r * 0.25, 0, 0, Math.PI * 2, true); g.fill('evenodd'); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(r * -0.72, r * -0.26, r * 0.12, r * 0.03, -0.3, 0, 7); g.fill();
      g.strokeStyle = c[0]; g.lineWidth = Math.max(1, r * 0.08); g.beginPath(); g.moveTo(r * 0.25, r * -0.1); g.lineTo(r * 0.98, r * -0.12); g.stroke(); // band round the head
      g.restore(); },
    goggles(g, r, c) { g.save(); g.strokeStyle = c[1] || '#3a3a44'; g.lineWidth = Math.max(1.2, r * 0.1); g.beginPath(); g.moveTo(r * -0.2, r * -0.2); g.lineTo(r * 1.0, r * -0.24); g.stroke();
      const x = r * EX, y = r * EY; g.fillStyle = c[0]; g.beginPath(); g.arc(x, y, r * 0.3, 0, 7); g.fill(); g.strokeStyle = c[1] || '#3a3a44'; g.lineWidth = Math.max(0.8, r * 0.06); g.stroke();
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(x - r * 0.1, y - r * 0.12, r * 0.09, r * 0.05, -0.6, 0, 7); g.fill(); g.restore(); },
    bandana(g, r, c) { g.save(); g.beginPath(); g.arc(0, 0, r * 1.02, 0, 7); g.moveTo(r * -0.79, 0); g.arc(r * -0.97, 0, r * 0.2, 0, 7); g.clip();
      const bg = g.createLinearGradient(0, 0, 0, r); bg.addColorStop(0, c[0]); bg.addColorStop(1, Char.shade(c[0], -0.3)); g.fillStyle = bg;
      g.beginPath(); g.moveTo(r * -1.3, r * 0.04); g.quadraticCurveTo(r * -0.3, r * 0.02, r * 1.1, r * 0.26); g.lineTo(r * 1.1, r * 1.2); g.lineTo(r * -1.3, r * 1.2); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = Math.max(0.6, r * 0.03); g.beginPath(); g.moveTo(r * -0.95, r * 0.3); g.quadraticCurveTo(r * -0.55, r * 0.4, r * -0.25, r * 0.7); g.stroke();
      g.fillStyle = c[1] || 'rgba(255,255,255,0.6)'; for (const [x, y] of [[-0.8, 0.3], [-0.5, 0.45], [-0.3, 0.25], [-0.65, 0.65], [-0.15, 0.55]]) { g.beginPath(); g.arc(r * x, r * y, r * 0.035, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = Math.max(0.6, r * 0.025); g.beginPath(); g.moveTo(r * -1.3, r * 0.04); g.quadraticCurveTo(r * -0.3, r * 0.02, r * 1.1, r * 0.26); g.stroke(); g.restore();
      g.fillStyle = c[0]; g.beginPath(); g.moveTo(r * 0.88, r * 0.22); g.lineTo(r * 1.25, r * 0.12 + Math.sin((Char.T ? Char.T() : 0) * 4) * r * 0.04); g.lineTo(r * 1.2, r * 0.42); g.closePath(); g.fill(); }, // knot tails at the back
    hockey(g, r, c) { g.save(); g.beginPath(); g.arc(0, 0, r * 1.02, 0, 7); g.moveTo(r * -0.79, 0); g.arc(r * -0.97, 0, r * 0.2, 0, 7); g.clip();
      g.fillStyle = c[0]; g.beginPath(); g.ellipse(r * -0.6, r * 0.02, r * 0.5, r * 0.75, 0, 0, 7); g.fill();
      g.fillStyle = '#1a1a20'; g.beginPath(); g.ellipse(r * EX, r * EY, r * 0.16, r * 0.12, 0, 0, 7); g.fill(); for (const [x, y] of [[-0.75, 0.35], [-0.6, 0.45], [-0.45, 0.35], [-0.6, 0.27], [-0.25, 0.2]]) { g.beginPath(); g.arc(r * x, r * y, r * 0.03, 0, 7); g.fill(); }
      g.strokeStyle = c[1] || '#e8324a'; g.lineWidth = Math.max(0.8, r * 0.05); for (const a of [-1, 1]) { g.beginPath(); g.moveTo(r * (-0.62 + a * 0.06), r * -0.55); g.lineTo(r * (-0.68 + a * 0.06), r * -0.3); g.stroke(); } g.restore(); },
  };
  const wrapPrev = Char.wrap.bind(Char), accPrev = Char.faceAcc.bind(Char);
  Char.wrap = function (g, r, C, el, t, seed) {
    const res = wrapPrev(g, r, C, el, t, seed), O = Char.OUTFIT[el];
    if (O && O.paint && PAINT[O.paint] && r >= 5) { g.save(); g.beginPath(); g.arc(0, 0, r * 1.01, 0, 7); g.moveTo(r * -0.79, 0); g.arc(r * -0.97, 0, r * 0.18, 0, 7); g.clip(); PAINT[O.paint](g, r, O.paintCol || ['#e8324a']); g.restore(); }
    return res;
  };
  Char.faceAcc = function (g, r, el, mood, t, seed) {
    const res = accPrev(g, r, el, mood, t, seed), O = Char.OUTFIT[el];
    if (O && O.mask && MASK[O.mask] && r >= 5) MASK[O.mask](g, r, O.maskCol || ['#2a2a30']);
    return res;
  };
  Char.PAINTS = Object.keys(PAINT); Char.MASKS = Object.keys(MASK);
})();
