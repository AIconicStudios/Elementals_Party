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
  };
  const BASE_O = {}, BASE_C = {};
  for (const el in A) { BASE_O[el] = Char.OUTFIT[el]; BASE_C[el] = CLAN[el]; }
  Object.assign(Char, {
    ATTIRE: A,
    attire: {},
    // number of outfits for a hero (1 = no alternates)
    attireCount(el) { return A[el] ? A[el].length + 1 : 1; },
    attireName(el, i = this.attire[el] || 0) { if (!A[el]) return ''; return i ? A[el][i - 1].name : (this.ATTIRE_DEF[el] || 'Classic'); },
    ATTIRE_DEF: { 0: 'Sky Scout', 1: 'Sailor Suit', 2: 'Varsity', 3: 'Gardener', 4: 'Smoky Hoodie', 5: 'Raincoat', 6: 'Miner', 7: 'Flower Smock', 8: 'Puffy Parka', 9: 'Purple Varsity', 11: 'Lava Hoodie', 12: 'Gold Sailor', 13: 'Starry Cloak', 14: 'Mechanic', 16: 'Classic', 18: 'Classic', 22: 'Classic', 29: 'Classic' },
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
