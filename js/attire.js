// Alternate attire: some heroes have extra outfits the player can switch to on the avatar select screen (Y / X).
// Each alternate is a full outfit (same fields as Char.OUTFIT) plus optional clan colour overrides for gloves and shoes.
(function () {
  const A = {
    0: [{ name: 'Storm Chaser', o: { style: 5, top: '#5a6a8a', trim: '#ffffff', bottoms: '#2a3448' }, c: { glove: '#ffffff', cuff: '#5a6a8a', shoe: '#2a3448', sole: '#ffffff' } },
        { name: 'Kite Pilot', o: { style: 2, top: '#ff7ab8', trim: '#ffffff', bottoms: '#3a4a7a', stripe: '#ffffff' }, c: { glove: '#ffffff', cuff: '#ff7ab8', shoe: '#ff7ab8', sole: '#ffffff' } }],
    1: [{ name: 'Beach Day', o: { style: 9, top: '#ffe07a', trim: '#ff8a5a', bottoms: '#3fb8c8', dots: '#ff8a5a' }, c: { glove: '#ffe07a', cuff: '#ff8a5a', shoe: '#ff8a5a', sole: '#ffffff', boot: false } },
        { name: 'Deep Diver', o: { style: 6, top: '#1f3f7a', trim: '#ffd34d', bottoms: '#0f1f40' }, c: { glove: '#ffd34d', cuff: '#1f3f7a', shoe: '#1f3f7a', sole: '#ffd34d' } }],
    2: [{ name: 'Fire Crew', o: { style: 8, top: '#2a2a30', trim: '#ffd34d', bottoms: '#3a2a20', stripe: '#e8ff3a' }, c: { glove: '#3a3a40', cuff: '#ffd34d', shoe: '#2a2a30', sole: '#ffd34d', boot: true } },
        { name: 'Sunset Hoodie', o: { style: 4, top: '#ff9a3a', trim: '#fff1c8', bottoms: '#5a2a3a' }, c: { glove: '#fff1c8', cuff: '#ff9a3a', shoe: '#5a2a3a' } }],
    3: [{ name: 'Rock Star', o: { style: 2, top: '#2a2a30', trim: '#6cb83c', bottoms: '#2a2a30', stripe: '#6cb83c' }, c: { glove: '#2a2a30', cuff: '#6cb83c', shoe: '#2a2a30', sole: '#6cb83c', boot: false } },
        { name: 'Camper', o: { style: 6, top: '#c87a3a', trim: '#fff1c8', bottoms: '#4a5a3a' }, c: { glove: '#c87a3a', cuff: '#fff1c8' } }],
    4: [{ name: 'Chimney Sweep', o: { style: 8, top: '#3a3a40', trim: '#c8ccd6', bottoms: '#2a2a30', stripe: '#c8ccd6' }, c: { glove: '#2a2a30', shoe: '#2a2a30' } }],
    5: [{ name: 'Rainbow Coat', o: { style: 5, top: '#ff6a8a', trim: '#ffd34d', bottoms: '#3f5a7a' }, c: { glove: '#ff6a8a', shoe: '#ff6a8a', lace: '#ffd34d' } }],
    6: [{ name: 'Gem Cutter', o: { style: 3, top: '#8a5ac8', trim: '#ffcc40', bottoms: '#3a2a5a', patch: 'gear' }, c: { glove: '#ffcc40', cuff: '#8a5ac8' } }],
    7: [{ name: 'Autumn Smock', o: { style: 9, top: '#ffb04a', trim: '#ffffff', bottoms: '#a8502a', dots: '#ff6a3a' }, c: { glove: '#ffe0b0', cuff: '#a8502a', shoe: '#a8502a', sole: '#ffb04a' } }],
    8: [{ name: 'Ski Racer', o: { style: 2, top: '#e8324a', trim: '#ffffff', bottoms: '#2a3a6a', stripe: '#ffffff' }, c: { glove: '#e8324a', cuff: '#ffffff', shoe: '#2a3a6a', sole: '#ffffff' } }],
    9: [{ name: 'Gold Rush', o: { style: 2, top: '#ffd02a', trim: '#7a3cc8', bottoms: '#2b2b38', stripe: '#7a3cc8', patch: 'bolt' }, c: { glove: '#7a3cc8', cuff: '#ffd02a', shoe: '#ffd02a', sole: '#7a3cc8' } }],
    11: [{ name: 'Cool Ash', o: { style: 4, top: '#c8ccd6', trim: '#ff7a2a', bottoms: '#3a3036' }, c: { glove: '#c8ccd6', shoe: '#c8ccd6', sole: '#ff7a2a' } }],
    12: [{ name: 'Night Shift', o: { style: 7, top: '#2a2440', trim: '#ffcf3a', bottoms: '#1a1430' }, c: { glove: '#2a2440', shoe: '#2a2440' } }],
    13: [{ name: 'Daybreak', o: { style: 7, top: '#ffb8d8', trim: '#fff3b0', bottoms: '#6a5ab0' }, c: { glove: '#ffb8d8', cuff: '#fff3b0', shoe: '#6a5ab0' } }],
    14: [{ name: 'Chrome', o: { style: 3, top: '#c8d0dc', trim: '#2a2e36', bottoms: '#2a2e36', patch: 'gear' }, c: { glove: '#2a2e36', cuff: '#c8d0dc' } }],
    16: [{ name: 'Unplugged', o: { style: 4, top: '#ffffff', trim: '#ff6ad8', bottoms: '#1a1a24' }, c: { glove: '#ffffff', cuff: '#ff6ad8', shoe: '#ffffff' } }],
    18: [{ name: 'Flipped Poles', o: { style: 0, top: '#3a6aff', trim: '#e8323e', bottoms: '#2a3a6a', badge: '#c8c8d0' }, c: { glove: '#e8323e', cuff: '#3a6aff', shoe: '#3a6aff', sole: '#e8323e' } }],
    22: [{ name: 'Mint Fizz', o: { style: 9, top: '#c8ffe8', trim: '#3ac8a8', bottoms: '#3ac8a8', dots: '#ffffff' }, c: { glove: '#c8ffe8', cuff: '#3ac8a8', shoe: '#3ac8a8' } }],
    29: [{ name: 'Night Bee', o: { style: 2, top: '#2a2a1a', trim: '#ffd02a', bottoms: '#ffd02a', stripe: '#ffd02a' }, c: { glove: '#2a2a1a', cuff: '#ffd02a', shoe: '#2a2a1a', sole: '#ffd02a' } }],
    10: [{ name: 'Oasis Robe', o: { style: 7, top: '#3ab8a8', trim: '#ffd34d', bottoms: '#8a6a3a' }, c: { glove: '#3ab8a8', cuff: '#ffd34d' } },
         { name: 'Sand Surfer', o: { style: 2, top: '#ff8a3a', trim: '#fff1c8', bottoms: '#3a6a9a', stripe: '#fff1c8' }, c: { glove: '#fff1c8', cuff: '#ff8a3a', shoe: '#ff8a3a', sole: '#fff1c8', boot: false } }],
    15: [{ name: 'Moonwalker', o: { style: 6, top: '#e8e8f0', trim: '#9a6aff', bottoms: '#5a5a70' }, c: { glove: '#e8e8f0', cuff: '#9a6aff', shoe: '#e8e8f0', sole: '#5a5a70' } },
         { name: 'Black Hole', o: { style: 7, top: '#0a0a14', trim: '#ff9a3a', bottoms: '#0a0a14' }, c: { glove: '#1a1a24', cuff: '#ff9a3a', shoe: '#0a0a14', sole: '#ff9a3a' } }],
    17: [{ name: 'Hazmat', o: { style: 5, top: '#ffd02a', trim: '#2a2a1a', bottoms: '#2a4a1a' }, c: { glove: '#2a2a1a', cuff: '#ffd02a', shoe: '#2a2a1a', sole: '#ffd02a' } },
         { name: 'Swamp Hoodie', o: { style: 4, top: '#5a3a7a', trim: '#9aff3a', bottoms: '#1a2a10' }, c: { glove: '#9aff3a', cuff: '#5a3a7a' } }],
    19: [{ name: 'Haunted Tux', o: { style: 11, top: '#2a2a3a', trim: '#e8f4ff', bottoms: '#2a2a3a' }, c: { glove: '#ffffff', cuff: '#2a2a3a', shoe: '#2a2a3a', sole: '#8ac8ff' } },
         { name: 'Pumpkin Patch', o: { style: 3, top: '#ff8a2a', trim: '#3a6a2a', bottoms: '#3a2a4a', patch: 'gear' }, c: { glove: '#ff8a2a', cuff: '#3a6a2a', shoe: '#3a2a4a' } }],
    20: [{ name: 'Clock Tower', o: { style: 0, top: '#6a3a2a', trim: '#ffd34d', bottoms: '#2a1a14', badge: '#ffd34d' }, c: { glove: '#ffd34d', cuff: '#6a3a2a', shoe: '#2a1a14', sole: '#ffd34d' } },
         { name: 'Future Suit', o: { style: 6, top: '#f0f4ff', trim: '#3ad8c8', bottoms: '#2a3a5a' }, c: { glove: '#3ad8c8', cuff: '#f0f4ff', shoe: '#f0f4ff', sole: '#3ad8c8' } }],
    21: [{ name: 'Calligrapher', o: { style: 7, top: '#f4ecd8', trim: '#14143a', bottoms: '#14143a' }, c: { glove: '#f4ecd8', cuff: '#14143a' } },
         { name: 'Squid Splash', o: { style: 9, top: '#ff7ab8', trim: '#14143a', bottoms: '#14143a', dots: '#14143a' }, c: { glove: '#ff7ab8', cuff: '#14143a', shoe: '#ff7ab8' } }],
    23: [{ name: 'Astronaut', o: { style: 6, top: '#f4f4f8', trim: '#e8324a', bottoms: '#c8c8d0' }, c: { glove: '#f4f4f8', cuff: '#e8324a', shoe: '#f4f4f8', sole: '#5a5a70', boot: true } },
         { name: 'Nebula', o: { style: 4, top: '#c83a9a', trim: '#5ad8ff', bottoms: '#2a1a6a' }, c: { glove: '#5ad8ff', cuff: '#c83a9a' } }],
    24: [{ name: 'Gum Drop', o: { style: 2, top: '#8a3ae8', trim: '#ffe03a', bottoms: '#ff7ab8', stripe: '#ffe03a' }, c: { glove: '#ffe03a', cuff: '#8a3ae8', shoe: '#8a3ae8', sole: '#ffe03a' } },
         { name: 'Choco Coat', o: { style: 5, top: '#7a4a2a', trim: '#ffe0ec', bottoms: '#4a2a1a' }, c: { glove: '#ffe0ec', cuff: '#7a4a2a', shoe: '#7a4a2a', sole: '#ffe0ec' } }],
    25: [{ name: 'Rose Gardener', o: { style: 3, top: '#e8324a', trim: '#2a5a2a', bottoms: '#2a5a2a', patch: 'gear' }, c: { glove: '#2a5a2a', cuff: '#e8324a' } },
         { name: 'Bramble Cloak', o: { style: 7, top: '#3a2a1a', trim: '#e8324a', bottoms: '#1a1410' }, c: { glove: '#3a2a1a', shoe: '#3a2a1a' } }],
    26: [{ name: 'Train Driver', o: { style: 0, top: '#2a3a6a', trim: '#c8783a', bottoms: '#1a2440', badge: '#ffd34d' }, c: { glove: '#2a2a30', cuff: '#c8783a', shoe: '#2a2a30' } },
         { name: 'Brass Diver', o: { style: 6, top: '#d8a040', trim: '#5a3a2a', bottoms: '#5a3a2a' }, c: { glove: '#d8a040', cuff: '#5a3a2a', shoe: '#5a3a2a', boot: true } }],
    27: [{ name: 'Newsprint', o: { style: 8, top: '#e8e8e0', trim: '#2a2a2a', bottoms: '#4a4a4a', stripe: '#2a2a2a' }, c: { glove: '#e8e8e0', cuff: '#2a2a2a', shoe: '#2a2a2a', sole: '#e8e8e0' } },
         { name: 'Crane Kimono', o: { style: 7, top: '#ffffff', trim: '#c8302a', bottoms: '#2a2a40' }, c: { glove: '#ffffff', cuff: '#c8302a' } }],
    28: [{ name: 'Retro Wave', o: { style: 2, top: '#ff3ab8', trim: '#3affe8', bottoms: '#2a1a4a', stripe: '#3affe8' }, c: { glove: '#3affe8', cuff: '#ff3ab8', shoe: '#ff3ab8', sole: '#3affe8' } },
         { name: 'Glow Raincoat', o: { style: 5, top: '#c8ff3a', trim: '#16141c', bottoms: '#16141c' }, c: { glove: '#c8ff3a', cuff: '#16141c', shoe: '#16141c', sole: '#c8ff3a' } }],
    // the three custom heroes: an alternate uses a standard outfit style (their capes stay on)
    30: [{ name: 'Dress Uniform', o: { style: 0, top: '#2a3a24', trim: '#ffd34d', bottoms: '#1a2414', badge: '#ffd34d' }, c: { glove: '#f4f2ea', cuff: '#2a3a24' } },
         { name: 'Snow Ops', o: { style: 6, top: '#f0f2f4', trim: '#8a9aa8', bottoms: '#c8ccd6' }, c: { glove: '#f0f2f4', cuff: '#8a9aa8', shoe: '#c8ccd6' } }],
    31: [{ name: 'Opera Night', o: { style: 11, top: '#1a1a2a', trim: '#ffffff', bottoms: '#1a1a2a' }, c: { glove: '#ffffff', cuff: '#1a1a2a' } },
         { name: 'Crimson Hoodie', o: { style: 4, top: '#7a0a1e', trim: '#1a1220', bottoms: '#1a1220' }, c: { glove: '#1a1220', cuff: '#7a0a1e' } }],
    32: [{ name: 'Storm Robe', o: { style: 7, top: '#3a2a7a', trim: '#ffd34d', bottoms: '#2a1a5a' }, c: { glove: '#ffd34d', cuff: '#3a2a7a' } },
         { name: 'Golden Armour', o: { style: 3, top: '#e8b830', trim: '#7a5210', bottoms: '#7a4ad8', patch: 'gear' }, c: { glove: '#e8b830', cuff: '#7a4ad8' } }],
  };
  const BASE_O = {}, BASE_C = {};
  for (const el in A) { BASE_O[el] = Char.OUTFIT[el]; BASE_C[el] = CLAN[el]; }
  Object.assign(Char, {
    ATTIRE: A,
    attire: {},
    // number of outfits for a hero (1 = no alternates)
    attireCount(el) { return A[el] ? A[el].length + 1 : 1; },
    attireName(el, i = this.attire[el] || 0) { if (!A[el]) return ''; return i ? A[el][i - 1].name : (this.ATTIRE_DEF[el] || 'Classic'); },
    ATTIRE_DEF: { 0: 'Sky Scout', 1: 'Sailor Suit', 2: 'Varsity', 3: 'Gardener', 4: 'Smoky Hoodie', 5: 'Raincoat', 6: 'Miner', 7: 'Flower Smock', 8: 'Puffy Parka', 9: 'Purple Varsity', 11: 'Lava Hoodie', 12: 'Gold Sailor', 13: 'Starry Cloak', 14: 'Mechanic', 16: 'Punk Jacket', 18: 'Magnet Jacket', 22: 'Bubble Smock', 29: 'Bee Varsity', 10: 'Explorer', 15: 'Gravity Hoodie', 17: 'Toxic Vest', 19: 'Ghostly Cloak', 20: 'Time Parka', 21: 'Ink Hoodie', 23: 'Cosmic Cloak', 24: 'Candy Smock', 25: 'Thorn Vest', 26: 'Steam Overalls', 27: 'Paper Cloak', 28: 'Neon Parka', 30: 'Plate Carrier', 31: 'Tailcoat', 32: 'Chiton' },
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
