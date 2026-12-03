'use strict';
// Each extra Party Print board has its OWN layout, its own space set and its own items on top of the shared ones:
//   🎡 Carnival — a round fairground loop; the inner paths dip down to the carousel like U-shaped rides.
//   🌋 Volcano  — a wavy mountain road; the inner paths are zig-zag switchbacks climbing past the crater.
//   🏴‍☠️ Pirate  — four islands, each a ring of spaces, joined by long rope bridges; jungle trails cut across each island.
//   🕰️ Clock    — a twelve-sided clock-face ring; the inner paths are gear-toothed stairs.
// The loop always keeps 40 spaces with the Gates at 0/10/20/30 and the banks at 5/15/25/35, so every shared rule still works.
(() => {
  const CX = 1400, CY = 825, A0 = -Math.PI * 3 / 4, TAU = Math.PI * 2;
  const E = (a, rx, ry, k = 1) => ({ x: CX + Math.cos(a) * rx * k, y: CY + Math.sin(a) * ry * k });
  const loopA = i => A0 + i * TAU / 40;
  // snapshot the classic geometry so it can be put back for the next game
  const SNAP = { sp: BD.spaces.map(s => ({ x: s.x, y: s.y })), holds: BD.HOLDS.map(h => ({ x: h.x, y: h.y })), ctrl: BD.BRANCHES.map(B => B.ctrl && { x: B.ctrl.x, y: B.ctrl.y }) };
  const NX = BD.spaces.map(s => s.nx.slice());
  const restore = () => { BD.spaces.forEach((s, k) => { s.x = SNAP.sp[k].x; s.y = SNAP.sp[k].y; s.nx = NX[k].slice(); s.hidden = false; }); BD.BRANCHES.forEach(B => { B.off = false; }); BD.HOLDS.forEach((h, k) => { h.x = SNAP.holds[k].x; h.y = SNAP.holds[k].y; }); BD.BRANCHES.forEach((B, k) => { if (SNAP.ctrl[k]) B.ctrl = { x: SNAP.ctrl[k].x, y: SNAP.ctrl[k].y }; }); BoardArt._g = null; BoardArt._props = null; BoardArt._d = null; };
  const place = (id, p) => { BD.spaces[id].x = p.x; BD.spaces[id].y = p.y; };

  const GEOM = {
    carnival() { const rx = 1080, ry = 620;
      for (let i = 0; i < 40; i++) place(i, E(loopA(i), rx, ry));
      BD.BRANCHES.forEach((B, k) => { const a1 = loopA(k * 10 + 2), a2 = loopA(k * 10 + 8); B.ids.forEach((id, q) => { const f = (q + 1) / 6; place(id, E(a1 + (a2 - a1) * f, rx, ry, 1 - 0.5 * Math.sin(Math.PI * f))); }); });
      BD.HOLDS.forEach((h, k) => { const p = E(loopA(k * 10), rx + 330, ry + 300); h.x = p.x; h.y = p.y; }); },
    volcano() { const rx = 1100, ry = 640, wav = a => 1 + 0.07 * Math.sin(8 * (a - A0));
      for (let i = 0; i < 40; i++) { const a = loopA(i); place(i, E(a, rx, ry, wav(a))); }
      BD.BRANCHES.forEach((B, k) => { const a1 = loopA(k * 10 + 2), a2 = loopA(k * 10 + 8); B.ids.forEach((id, q) => { const f = (q + 1) / 6; place(id, E(a1 + (a2 - a1) * f + (q % 2 ? 0.11 : -0.11), rx, ry, 1 - 0.5 * Math.sin(Math.PI * f))); }); });
      BD.HOLDS.forEach((h, k) => { const p = E(loopA(k * 10), rx + 330, ry + 300); h.x = p.x; h.y = p.y; }); },
    clock() { const rx = 1080, ry = 640, V = m => E(A0 + m * TAU / 12, rx, ry);
      for (let i = 0; i < 40; i++) { const side = Math.floor(i / 10), tt = (i % 10) / 10 * 3, e = Math.floor(tt), fr = tt - e, a = V(side * 3 + e), b = V(side * 3 + e + 1); place(i, { x: a.x + (b.x - a.x) * fr, y: a.y + (b.y - a.y) * fr }); }
      BD.BRANCHES.forEach((B, k) => { const a1 = loopA(k * 10 + 2), a2 = loopA(k * 10 + 8); B.ids.forEach((id, q) => { const f = (q + 1) / 6; place(id, E(a1 + (a2 - a1) * f, rx, ry, 0.66 - 0.12 * Math.sin(Math.PI * f) + (q % 2 ? 0.07 : -0.07))); }); });
      BD.HOLDS.forEach((h, k) => { const p = E(A0 + k * TAU / 4, rx + 320, ry + 290); h.x = p.x; h.y = p.y; }); },
    pirate() { const IS = [{ x: 660, y: 450 }, { x: 2140, y: 450 }, { x: 2140, y: 1200 }, { x: 660, y: 1200 }], R0 = 280;
      IS.forEach((C, k) => { const prev = IS[(k + 3) % 4], next = IS[(k + 1) % 4], e = Math.atan2(prev.y - C.y, prev.x - C.x); let x = Math.atan2(next.y - C.y, next.x - C.x); while (x <= e) x += TAU; if (x - e < Math.PI) x += TAU; const sw = x - e;
        for (let i = 0; i < 10; i++) { const a = e + i / 9 * sw; place(k * 10 + i, { x: C.x + Math.cos(a) * R0, y: C.y + Math.sin(a) * R0 * 0.92 }); }
        const B = BD.BRANCHES[k], A = BD.spaces[k * 10 + 2], Z = BD.spaces[k * 10 + 8]; B.ids.forEach((id, q) => { const f = (q + 1) / 6, u = 1 - f; place(id, { x: u * u * A.x + 2 * u * f * C.x + f * f * Z.x, y: u * u * A.y + 2 * u * f * C.y + f * f * Z.y }); }); });
      [{ x: 280, y: 825 }, { x: 1400, y: 170 }, { x: 2520, y: 825 }, { x: 1400, y: 1480 }].forEach((p, k) => { BD.HOLDS[k].x = p.x; BD.HOLDS[k].y = p.y; }); BD.islands = IS; },
  };
  const MIX = {
    carnival: { loop: { blue: 12, red: 6, item: 3, ankarS: 1, ticket: 2, prize: 2, dunk: 2, ringtoss: 2, mirror: 1, candy: 1 }, branch: { candy: 4, ringtoss: 3, red: 3, prize: 2, mirror: 2, blue: 3, dunk: 3 } },
    volcano: { loop: { blue: 12, red: 7, item: 3, ankarS: 1, spring: 2, obsidian: 2, lavarun: 2, ash: 2, ember: 1 }, branch: { geyser: 4, red: 4, spring: 2, lavarun: 3, obsidian: 2, ember: 2, ash: 3 } },
    pirate: { loop: { blue: 12, red: 6, item: 3, ankarS: 1, dig: 2, parrot: 2, kraken: 2, bottle: 2, plank: 2 }, branch: { dig: 3, bottle: 3, kraken: 3, parrot: 3, red: 3, blue: 3, plank: 2 } },
    clock: { loop: { blue: 12, red: 6, item: 3, ankarS: 1, gear: 2, rewind: 2, cuckoo: 2, pendulum: 2, hourglass: 2 }, branch: { gear: 3, pendulum: 4, hourglass: 3, rewind: 3, cuckoo: 2, red: 3, blue: 2 } },
  };
  const bag = o => R.shuffle(Object.entries(o).flatMap(([k, n]) => Array(n).fill(k)));
  function assign(map) {
    const M = MIX[map], slots = BD.spaces.filter(s => s.i < 40 && s.type !== 'gate' && s.type !== 'bank'), loop = bag(M.loop), ev = t => !['blue', 'red'].includes(t);
    for (let tries = 0; tries < 60; tries++) { let ok = true; for (let k = 0; k < slots.length - 1 && ok; k++) if (ev(loop[k]) && ev(loop[k + 1]) && slots[k + 1].i === slots[k].i + 1) ok = false; if (ok) break; R.shuffle(loop); }
    slots.forEach((s, k) => { s.type = loop[k] || 'blue'; });
    const br = bag(M.branch); BD.BRANCHES.forEach((B, k) => B.ids.forEach((id, q) => { BD.spaces[id].type = br[k * 5 + q] || 'blue'; }));
  }

  // ---- the new spaces
  Object.assign(BD.SPACE, {
    dunk: { name: 'Dunk Tank', col: '#3aa8ff', dark: '#0a4a8a', icon: '🎯', desc: 'Carnival: pick a rival to dunk — they drop 5 coins to you.' },
    ringtoss: { name: 'Ring Toss', col: '#ff9a3a', dark: '#8a3a0a', icon: '⭕', desc: 'Carnival: press Ⓐ as the ring closes — a ringer wins 10 coins.' },
    mirror: { name: 'Funhouse Mirror', col: '#c88aff', dark: '#4a1a8a', icon: '🪞', desc: 'Carnival: you swap places with a random rival.' },
    candy: { name: 'Cotton Candy', col: '#ff8ad8', dark: '#8a1a6a', icon: '🍭', desc: 'Carnival: +4 coins and +2 on your next roll.' },
    obsidian: { name: 'Obsidian Thief', col: '#3a2a4a', dark: '#14081e', icon: '🖤', desc: 'Volcano: snatch 4 coins from the richest rival.' },
    lavarun: { name: 'Lava Slide', col: '#ff6a1a', dark: '#8a1a0a', icon: '🛝', desc: 'Volcano: slide 4 spaces further along.' },
    ash: { name: 'Ash Cloud', col: '#8a8a94', dark: '#3a3a44', icon: '🌫️', desc: 'Volcano: choking ash — your next roll is only 1–3.' },
    ember: { name: 'Ember Forge', col: '#ffb02a', dark: '#8a4a0a', icon: '⚒️', desc: 'Volcano: pay 3 coins to forge a random item.' },
    parrot: { name: 'Pirate Parrot', col: '#3ac84a', dark: '#0a5a1a', icon: '🦜', desc: 'Pirate Cove: the parrot nicks 3 coins for the buried treasure.' },
    kraken: { name: 'Kraken', col: '#8a3aa8', dark: '#3a0a4a', icon: '🐙', desc: 'Pirate Cove: a tentacle grabs an item (or 5 coins if you have none).' },
    bottle: { name: 'Message in a Bottle', col: '#8ae0ff', dark: '#1a6a8a', icon: '🍾', desc: 'Pirate Cove: a free item washes ashore.' },
    plank: { name: 'Walk the Plank', col: '#a8702a', dark: '#5a3410', icon: '🪵', desc: 'Pirate Cove: lose 3 coins and wash back 3 spaces.' },
    rewind: { name: 'Rewind', col: '#5a8aff', dark: '#1a2a8a', icon: '⏪', desc: 'Clocktower: time rewinds — back to where your turn began.' },
    cuckoo: { name: 'Cuckoo Clock', col: '#ffd34d', dark: '#8a6a0a', icon: '🐦', desc: 'Clocktower: CUCKOO! every rival gives you 2 coins.' },
    pendulum: { name: 'Pendulum', col: '#c8a060', dark: '#5a4020', icon: '🕰️', desc: 'Clocktower: swing 4 spaces forward… or back.' },
    hourglass: { name: 'Hourglass', col: '#f0d890', dark: '#8a6a2a', icon: '⏳', desc: 'Clocktower: extra time — roll a 1–6 and move again.' },
  });
  // board-only items (shops sell them only on their own board)
  Object.assign(BD.ITEMS, {
    goldticket: { name: 'Golden Ticket', icon: '🎫', price: 10, kind: 'play', map: 'carnival', desc: 'Carnival: warp to the space right before the star bank.' },
    fireboots: { name: 'Fire Boots', icon: '🥾', price: 6, kind: 'play', map: 'volcano', desc: 'Volcano: lava and ash can\'t hurt you for 3 rounds.' },
    tmap: { name: 'Treasure Map', icon: '🗺️', price: 8, kind: 'play', map: 'pirate', desc: 'Pirate Cove: dig up the buried treasure from anywhere.' },
    stopwatch: { name: 'Stopwatch', icon: '⏱️', price: 6, kind: 'play', map: 'clock', desc: 'Clocktower: roll two dice this turn.' },
  });

  const back = pos => { const s = BD.spaces[pos]; if (s.backTo !== undefined) return s.backTo; if (s.branch !== undefined) { const B = BD.BRANCHES[s.branch], k = B.ids.indexOf(pos); return k > 0 ? B.ids[k - 1] : B.a; } return (pos + 39) % 40; };
  async function hops(G, i, n, dir) { const p = G.P(i); for (let k = 0; k < n; k++) { p.pos = dir > 0 ? BD.spaces[p.pos].nx[0] : back(p.pos); await Board.hop(i); } }
  const say = (t, s, ms = 1800) => Board.banner(t, s, ms);
  const H = {
    async dunk(G, i) { const p = G.P(i), rv = G.players.filter(q => q.i !== i); const o = await Board.ask(i, '🎯 Dunk Tank — who gets soaked?', rv.map(q => ({ label: `${q.name} (${q.coins}🪙)`, value: q.i })), () => rv.sort((a, b) => b.coins - a.coins)[0].i); const q = G.P(o), n = Math.min(5, q.coins); q.coins -= n; p.coins += n; Sfx.tone(300, 0.3, 'sine', 0.06, -200); Board.burst && Board.burst(Board.tok[o].x, Board.tok[o].y - 60, '#8ad8ff', 22, 260); await say('💦 SPLASH!', `${q.name} drops ${n} coins — ${p.name} pockets them.`); },
    async ringtoss(G, i) { const p = G.P(i); await say('⭕ Ring Toss!', p.human ? 'Press Ⓐ just as the ring lands on the peg!' : '', 900); const ok = await Board.qte(i, 'TOSS!'); G.gain(i, ok ? 10 : 2); await say(ok ? '🎉 RINGER!' : 'So close…', ok ? `${p.name} wins 10 coins!` : `${p.name} gets a 2-coin consolation prize.`, 1500); },
    async mirror(G, i) { const p = G.P(i), o = R.pick(G.players.filter(q => q.i !== i)); const t = p.pos; p.pos = o.pos; o.pos = t; Board.snap(i); Board.snap(o.i); Sfx.whoosh(true); await say('🪞 Funhouse Mirror!', `${p.name} and ${o.name} swap places!`); },
    async candy(G, i) { const p = G.P(i); G.gain(i, 4); p.mush = (p.mush || 0) + 2; await say('🍭 Cotton candy!', `+4 coins and a sugar rush: next roll +2.`, 1500); },
    async obsidian(G, i) { const p = G.P(i), o = G.players.filter(q => q.i !== i).sort((a, b) => b.coins - a.coins)[0], n = Math.min(4, o.coins); o.coins -= n; p.coins += n; Sfx.coin(); await say('🖤 Obsidian thief!', `${p.name} snatches ${n} coins from ${o.name}.`); },
    async lavarun(G, i) { await say('🛝 Lava slide!', 'Wheee — 4 spaces further!', 1200); await hops(G, i, 4, 1); },
    async ash(G, i) { const p = G.P(i); if ((p.fireproof || 0) >= G.round) { await say('🥾 Fire Boots!', 'The ash can\'t touch you.', 1200); return; } p.curse = true; await say('🌫️ Ash cloud!', `${p.name} coughs — next roll is only 1–3.`); },
    async ember(G, i) { const p = G.P(i); if (G.wallet(i) < 3 || p.items.length >= BD.BAG) { await say('⚒️ The forge is hot…', 'You need 3 coins and a free bag slot.', 1200); return; } const v = await Board.ask(i, '⚒️ Ember Forge — pay 3 coins for a random item?', [{ label: 'Forge it! (3🪙)', value: 1 }, { label: 'No thanks', value: 0 }], () => 1); if (!v) return; G.pay(i, 3); G.giveItem(i, G.randItem(0.1)); await say('⚒️ Clang clang!', `${p.name} forges a new item.`, 1400); },
    async parrot(G, i) { const p = G.P(i), n = Math.min(3, p.coins); p.coins -= n; if (G.pirate) G.pirate.pot += n; await say('🦜 SQUAWK!', `The parrot nicks ${n} coins and buries them in the treasure.`); },
    async kraken(G, i) { const p = G.P(i); MGH.shake && MGH.shake(8); if (p.items.length) { const k = R.int(0, p.items.length - 1), id = p.items.splice(k, 1)[0]; await say('🐙 KRAKEN!', `A tentacle snatches ${p.name}'s ${BD.ITEMS[id].icon} ${BD.ITEMS[id].name}!`); } else { G.gain(i, -5); await say('🐙 KRAKEN!', `No items to grab — it squeezes out 5 coins.`); } },
    async bottle(G, i) { const p = G.P(i); G.giveItem(i, G.randItem(0.12)); await say('🍾 Message in a bottle!', `${p.name} finds an item washed ashore.`, 1500); },
    async plank(G, i) { const p = G.P(i); G.gain(i, -3); await say('🪵 Walk the plank!', `${p.name} loses 3 coins and washes back 3 spaces.`); await hops(G, i, 3, -1); },
    async rewind(G, i) { const p = G.P(i); if (p.turnStart === undefined || p.turnStart === p.pos) return; p.pos = p.turnStart; Board.snap(i); Sfx.tone(600, 0.4, 'sine', 0.05, -400); await say('⏪ REWIND!', `${p.name} is pulled back to where the turn began.`); },
    async cuckoo(G, i) { const p = G.P(i); let tot = 0; for (const q of G.players) if (q.i !== i) { const n = Math.min(2, q.coins); q.coins -= n; tot += n; } p.coins += tot; Sfx.tone(880, 0.15, 'sine', 0.05); Sfx.tone(660, 0.2, 'sine', 0.05, 0, 0.2); await say('🐦 CUCKOO! CUCKOO!', `Every rival gives ${p.name} 2 coins (${tot} total).`); },
    async pendulum(G, i) { const fwd = Math.random() < 0.55; await say('🕰️ The pendulum swings…', fwd ? '…forward 4 spaces!' : '…back 4 spaces!', 1300); await hops(G, i, 4, fwd ? 1 : -1); },
    async hourglass(G, i) { const n = R.int(1, 6); await say('⏳ Extra time!', `${G.P(i).name} moves ${n} more spaces.`, 1300); await G.move(i, n); },
  };
  const MAPS = BD.MAPS;
  // where landmark stickers sit on each board
  const PROPS = {
    carnival: [['🎪', 'Big Top', 1400, 160], ['🎡', 'Ferris Wheel', 560, 825], ['🍿', 'Snacks', 2240, 825], ['🤡', 'Clown Alley', 1400, 1490]],
    volcano: [['🦖', 'Dino Nest', 1400, 150], ['🔥', 'Fire Pit', 520, 825], ['💎', 'Crystal Cave', 2280, 825], ['♨️', 'Hot Springs', 1400, 1500]],
    pirate: [['🏝️', 'Skull Isle', 660, 450], ['⚓', 'Anchor Bay', 2140, 450], ['🦀', 'Crab Cove', 2140, 1200], ['🗿', 'Tiki Isle', 660, 1200]],
    clock: [['🔔', 'Bell Tower', 1400, 140], ['🌙', 'Moon Gate', 500, 825], ['⭐', 'Star Gate', 2300, 825], ['🦉', 'Owl Roost', 1400, 1510]],
  };
  // ---- each board's own structure: how many inner paths, how many guardians, how many banks (the 4 Holds always stay)
  const STRUCT = {
    carnival: { forks: [0, 1, 2, 3], kinds: ['collector', 'competitor'], banks: [0, 1, 2, 3], sub: 'prize', desc: '4 ride paths · 2 guardians (Collector & Competitor) · the star visits all 4 banks.' },
    volcano: { forks: [0, 2], kinds: ['competitor'], banks: [0, 2], sub: 'spring', desc: 'Only 2 switchback trails (by Dino Nest & Hot Springs) · 1 guardian · just 2 banks — the star swaps between them.' },
    pirate: { forks: [0, 1, 3], kinds: ['gate', 'alternator'], banks: [0, 2, 3], sub: 'dig', desc: '3 island trails · 2 guardians (Locked Gate & Alternator) · 3 island banks.' },
    clock: { forks: [0, 1, 2, 3], kinds: [], banks: [0, 1, 2, 3], sub: 'gear', desc: '4 gear stairs with NO guardians · the star follows the clock hand to a new bank every round.' },
  };
  BD.STRUCT = STRUCT;
  function structure(G, k) {
    const S = STRUCT[k];
    BD.BRANCHES.forEach((B, f) => { const on = S.forks.includes(f); B.off = !on; B.ids.forEach(id => { BD.spaces[id].hidden = !on; }); BD.spaces[B.a].nx = on ? NX[B.a].slice() : [NX[B.a][0]]; });
    [0, 1, 2, 3].forEach(b => { if (!S.banks.includes(b)) BD.spaces[b * 10 + 5].type = S.sub; });
    G.banks = S.banks.slice(); G.starBank = R.pick(G.banks); G.nextBank = G.starBank;
    const forks = R.shuffle(S.forks.slice()); G.guard = [null, null, null, null]; S.kinds.forEach((kd, n) => { if (forks[n] !== undefined) G.guard[forks[n]] = kd; });
  }
  const gp0 = Board.guidePages;
  Board.guidePages = G => { const P = gp0(G), S = G && STRUCT[G.map]; if (S) P.splice(1, 0, ['🧭', 'Paths, guardians & banks', S.desc]); return P; };
  // Clocktower: the star rides the clock hand
  const crEnd = MAPS.clock.roundEnd;
  MAPS.clock.roundEnd = async function (G) { await crEnd.call(this, G); const s = G.clock && G.clock.side; if (s !== undefined && G.banks.includes(s) && s !== G.starBank) { G.starBank = s; G.nextBank = s; Board.ui.starHop = { t: 0 }; Sfx.whoosh(); await Board.banner('⭐ The star follows the clock hand!', `It moves to the ${BD.BANK_NAMES[s]}.`, 1800); Board.ui.starHop = null; } };
  const guardSpot = f => { const B = BD.BRANCHES[f], A = BD.spaces[B.a], Z = BD.spaces[B.ids[0]], dx = A.x - CX, dy = A.y - CY, l = Math.hypot(dx, dy) || 1, mx = (A.x + Z.x) / 2, my = (A.y + Z.y) / 2; return { x: mx - dx / l * 40 + (Z.y - A.y) * 0.6, y: my - dy / l * 40 - (Z.x - A.x) * 0.6 }; };
  for (const k of Object.keys(MIX)) {
    const M = MAPS[k], setup0 = M.setup, pre0 = M.preLand;
    M.setup = function (G) { GEOM[k](); assign(k); structure(G, k); BoardArt._props = null; setup0.call(this, G); };
    M.preLand = async function (G, i, s) { if (H[s.type]) await H[s.type](G, i); if (pre0) await pre0.call(this, G, i, s); };
    M.props = PROPS[k]; M.guardSpot = guardSpot;
  }
  // pirate: plank bridges between the islands; volcano boots protect from lava
  const pUnder = MAPS.pirate.under;
  MAPS.pirate.under = function (g, G, t) {
    for (let k = 0; k < 4; k++) { const a = BD.spaces[k * 10 + 9], b = BD.spaces[((k + 1) % 4) * 10], n = Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 38), ang = Math.atan2(b.y - a.y, b.x - a.x);
      g.strokeStyle = '#5a3410'; g.lineWidth = 5; for (const off of [-30, 30]) { g.beginPath(); g.moveTo(a.x - Math.sin(ang) * off, a.y + Math.cos(ang) * off); g.lineTo(b.x - Math.sin(ang) * off, b.y + Math.cos(ang) * off); g.stroke(); }
      for (let q = 1; q < n; q++) { const x = a.x + (b.x - a.x) * q / n, y = a.y + (b.y - a.y) * q / n + Math.sin(t * 2 + q) * 2; g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = q % 2 ? '#c8904a' : '#a8703a'; g.fillRect(-12, -32, 24, 64); g.strokeStyle = '#5a3410'; g.lineWidth = 2; g.strokeRect(-12, -32, 24, 64); g.restore(); } }
    // sandy islands under each ring of spaces
    (BD.islands || []).forEach(C => { g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(C.x + 8, C.y + 14, 360, 335, 0, 0, 7); g.fill(); g.fillStyle = '#f4dc9a'; g.beginPath(); g.ellipse(C.x, C.y, 355, 330, 0, 0, 7); g.fill(); g.strokeStyle = '#d8b060'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#7ac85a'; g.beginPath(); g.ellipse(C.x, C.y, 170, 150, 0, 0, 7); g.fill(); });
    if (pUnder) pUnder.call(this, g, G, t);
  };
  const vPre = MAPS.volcano.preLand;
  MAPS.volcano.preLand = async function (G, i, s) { const p = G.P(i), V = G.volc, protect = (p.fireproof || 0) >= G.round; if (protect && V.lava && s.i < 40 && s.side === V.lava.side) { if (H[s.type]) await H[s.type](G, i); await say('🥾 Fire Boots!', 'You stroll through the lava unharmed.', 1200); return; } return vPre.call(this, G, i, s); };
  const vHop = MAPS.volcano.onHop; MAPS.volcano.onHop = function (G, i) { if ((G.P(i).fireproof || 0) >= G.round) return; return vHop.call(this, G, i); };

  // remember where each turn began (for Rewind) and handle the board-only items
  const P2 = BoardGame.prototype, turn0 = P2.turn, use0 = P2.useItem;
  P2.turn = async function (i) { this.P(i).turnStart = this.P(i).pos; return turn0.call(this, i); };
  P2.useItem = async function (i, id) {
    const p = this.P(i), take = () => { const k = p.items.indexOf(id); if (k >= 0) p.items.splice(k, 1); };
    if (id === 'goldticket') { take(); p.pos = this.starBank * 10 + 4; Board.snap(i); Sfx.whoosh(true); await say('🎫 Golden Ticket!', `${p.name} is whisked right up to the star!`); return; }
    if (id === 'fireboots') { take(); p.fireproof = this.round + 2; await say('🥾 Fire Boots on!', 'Lava and ash can\'t hurt you for 3 rounds.'); return; }
    if (id === 'tmap') { take(); const n = Math.max(5, this.pirate ? this.pirate.pot : 5); if (this.pirate) this.pirate.pot = 5; this.gain(i, n); await say('🗺️ X marks the spot!', `${p.name} digs up ${n} coins of treasure!`); return; }
    if (id === 'stopwatch') { take(); p.mods.dice2 = true; await say('⏱️ Stopwatch!', `${p.name} rolls two dice this turn.`); return; }
    return use0.call(this, i, id);
  };
  // the board's own item is always on the shelf at its banks
  const shop0 = P2.shop;
  P2.shop = function (i, title, pool) { if (!pool && this.map) { const own = Object.keys(BD.ITEMS).filter(id => BD.ITEMS[id].map === this.map); if (own.length) { const rest = R.shuffle(Object.keys(BD.ITEMS).filter(id => !BD.ITEMS[id].zoo && !BD.ITEMS[id].map && !BD.ITEMS[id].rare)).slice(0, 3); pool = own.concat(rest); } } return shop0.call(this, i, title, pool); };
  // computer players use the new items sensibly
  const tp0 = BoardAI.turnPick.bind(BoardAI);
  BoardAI.turnPick = function (G, i) { const p = G.P(i), has = id => p.items.includes(id), d = BoardAI.distTo(G, i, G.starBank * 10 + 5);
    if (has('goldticket') && G.wallet(i) >= G.starPrice() && d > 6) return 'goldticket'; if (has('tmap') && G.pirate && G.pirate.pot >= 10) return 'tmap'; if (has('stopwatch') && d > 6) return 'stopwatch'; if (has('fireboots') && G.volc && G.volc.lava) return 'fireboots';
    return tp0(G, i); };

  // put the classic layout back before every game, then the board's own layout goes in on top
  const start0 = Board.start;
  Board.start = function (players, opts = {}) { restore(); start0.call(this, players, opts); const G = this.game; if (G && G.map) { G.players.forEach(p => { const s = BD.spaces[p.pos]; p.pos = s.i; }); this.tok.forEach((T, i) => Board.snap(i)); } };
})();
