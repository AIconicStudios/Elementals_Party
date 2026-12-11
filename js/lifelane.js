'use strict';
// 🏡 LIFE LANE — a party life-and-property game around a ring of 28 squares. Simple rules, lots of moments:
//  • Roll two dice and go round. Passing PAYDAY pays your job's salary (and offers insurance).
//  • Land on a shop nobody owns: buy it. Land on your own: upgrade it (🏠 then 🏨). Land on a rival's: pay rent —
//    or HAGGLE with a VS duel: win and you pay nothing, lose and you pay double.
//  • Land on a rival: start a STREET BRAWL — a VS duel; the winner takes 15 coins.
//  • ⚠️ Accidents happen! An insurance policy (3 years) covers them all.  🚔 Prison: pay bail or roll 5-6 to escape.
//  • Jobs change the game: the Doctor is paid everyone's hospital bills, the Police get the bail and fines, the
//    Insurance Agent gets the premiums, the Builder upgrades at half price, the Lawyer walks out of prison and skips tax…
//  • Every year a minigame pays prize money (the turn order never changes). The last 3 years are BOOM TIME: rents and salaries ×2.
//  • After the last year, the richest life wins: cash + the value of everything you own.
const LifeLane = (() => {
  const C = 80, BX = 320, BY = 40, N = 28;
  let L = null;
  const wait = ms => TG.wait(L, ms), banner = (a, b, ms) => TG.banner(L, a, b, ms), choose = (pi, t, o, b) => TG.choose(L, pi, t, o, b), log = s => TG.log(L, s);

  // ---------------------------------------------------------------- the board
  const GROUPS_TOWN = [{ col: '#ff8a5a', name: 'Street Food' }, { col: '#5ac8f0', name: 'Fun Zone' }, { col: '#b07af0', name: 'Beach Town' }, { col: '#ffcc33', name: 'Sky High' }];
  const SQ_TOWN = [
    { k: 'pay' },
    { k: 'prop', g: 0, name: 'Lemonade Stand', icon: '🍋', price: 20 },
    { k: 'life' },
    { k: 'prop', g: 0, name: 'Taco Truck', icon: '🌮', price: 22 },
    { k: 'acc' },
    { k: 'job' },
    { k: 'prop', g: 0, name: 'Bakery', icon: '🥐', price: 26 },
    { k: 'jail' },
    { k: 'prop', g: 1, name: 'Arcade', icon: '🕹️', price: 30 },
    { k: 'ins' },
    { k: 'prop', g: 1, name: 'Cinema', icon: '🎬', price: 32 },
    { k: 'stock' },
    { k: 'prop', g: 1, name: 'Pet Spa', icon: '🐩', price: 36 },
    { k: 'acc' },
    { k: 'park' },
    { k: 'prop', g: 2, name: 'Pizza Palace', icon: '🍕', price: 40 },
    { k: 'life' },
    { k: 'prop', g: 2, name: 'Surf Shop', icon: '🏄', price: 42 },
    { k: 'tax' },
    { k: 'prop', g: 2, name: 'Toy Store', icon: '🧸', price: 46 },
    { k: 'job' },
    { k: 'gojail' },
    { k: 'prop', g: 3, name: 'Sky Hotel', icon: '🏙️', price: 50 },
    { k: 'acc' },
    { k: 'prop', g: 3, name: 'Theme Park', icon: '🎢', price: 54 },
    { k: 'life' },
    { k: 'prop', g: 3, name: 'Space Port', icon: '🚀', price: 60 },
    { k: 'stock' },
  ];
  // 🌃 NEON CITY — the big-city variant: new districts, 🚇 metro rides, 🦹 heists, 🪙 crypto, 🏙️ city cards and a 🔥 hot district every year
  const GROUPS_CITY = [{ col: '#ff4a8a', name: 'Street Eats' }, { col: '#3af0c8', name: 'Night Life' }, { col: '#ffb43a', name: 'Downtown' }, { col: '#a86aff', name: 'Skyline' }];
  const SQ_CITY = [
    { k: 'pay' },
    { k: 'prop', g: 0, name: 'Hot Dog Cart', icon: '🌭', price: 20 },
    { k: 'city' },
    { k: 'prop', g: 0, name: 'Noodle Bar', icon: '🍜', price: 22 },
    { k: 'metro' },
    { k: 'job' },
    { k: 'prop', g: 0, name: 'Sushi Spot', icon: '🍣', price: 26 },
    { k: 'jail' },
    { k: 'prop', g: 1, name: 'Boxing Gym', icon: '🥊', price: 30 },
    { k: 'heist' },
    { k: 'prop', g: 1, name: 'Comedy Club', icon: '🎭', price: 32 },
    { k: 'crypto' },
    { k: 'prop', g: 1, name: 'Disco Club', icon: '🪩', price: 36 },
    { k: 'acc' },
    { k: 'park' },
    { k: 'prop', g: 2, name: 'Mega Mall', icon: '🛍️', price: 40 },
    { k: 'city' },
    { k: 'prop', g: 2, name: 'Stadium', icon: '🏟️', price: 42 },
    { k: 'metro' },
    { k: 'prop', g: 2, name: 'Casino', icon: '🎰', price: 46 },
    { k: 'ins' },
    { k: 'gojail' },
    { k: 'prop', g: 3, name: 'Tech Tower', icon: '🏢', price: 50 },
    { k: 'job' },
    { k: 'prop', g: 3, name: 'Penthouse', icon: '🌆', price: 54 },
    { k: 'city' },
    { k: 'prop', g: 3, name: 'Rocket Lab', icon: '🛰️', price: 60 },
    { k: 'heist' },
  ];
  let SQ = SQ_TOWN, GROUPS = GROUPS_TOWN;
  const KIND = {
    city: { icon: '🏙️', name: 'City Card', col: '#ff6af0' }, metro: { icon: '🚇', name: 'Metro', col: '#4ab0ff' }, heist: { icon: '🦹', name: 'Heist', col: '#ff5a5a' }, crypto: { icon: '🪙', name: 'Crypto', col: '#ffd84a' },
    pay: { icon: '💰', name: 'PAYDAY', col: '#7cf06a' }, jail: { icon: '🚔', name: 'PRISON', col: '#8a94b0' }, park: { icon: '🌳', name: 'PARK', col: '#7cd85a' }, gojail: { icon: '👮', name: 'GO TO PRISON', col: '#ff6a6a' },
    life: { icon: '🎴', name: 'Life Card', col: '#ffd84a' }, acc: { icon: '⚠️', name: 'Accident', col: '#ff7a5a' }, job: { icon: '💼', name: 'Job Center', col: '#8fd8ff' },
    ins: { icon: '🛡️', name: 'Insurance', col: '#7ae0c8' }, stock: { icon: '📈', name: 'Stocks', col: '#a8f07a' }, tax: { icon: '🧾', name: 'Tax 10%', col: '#f0a0c0' },
  };
  const JOBS = {
    none: { icon: '🙂', name: 'No job yet', pay: 8, perk: 'Visit a 💼 Job Center to get a job.' },
    chef: { icon: '👩‍🍳', name: 'Chef', pay: 16, perk: 'The best plain salary.' },
    doctor: { icon: '🩺', name: 'Doctor', pay: 10, perk: 'Paid everyone\'s hospital bills when they get hurt.' },
    police: { icon: '👮', name: 'Police', pay: 10, perk: 'Gets the bail and the fines.' },
    agent: { icon: '🛡️', name: 'Insurance Agent', pay: 8, perk: 'Gets every premium. Your own cover is free.' },
    builder: { icon: '🔨', name: 'Builder', pay: 11, perk: 'Upgrades cost half.' },
    star: { icon: '🎤', name: 'Pop Star', pay: 0, perk: 'Salary is a gamble: 4 to 30.' },
    lawyer: { icon: '⚖️', name: 'Lawyer', pay: 12, perk: 'Walks out of prison and never pays tax.' },
  };
  const JOB_IDS = Object.keys(JOBS).filter(j => j !== 'none');
  const INS_COST = 12, INS_YEARS = 3, BAIL = 15, BRAWL = 15;
  function cellRC(k) {
    k = ((k % N) + N) % N;
    if (k <= 7) return { c: 7 - k, r: 7 };
    if (k <= 14) return { c: 0, r: 7 - (k - 7) };
    if (k <= 21) return { c: k - 14, r: 0 };
    return { c: 7, r: k - 21 };
  }
  function cellXY(k) { const { c, r } = cellRC(k); return { x: BX + c * C + C / 2, y: BY + r * C + C / 2 }; }

  // ---------------------------------------------------------------- money helpers (with floating numbers over the token)
  function pop(pi, txt, col) { const s = spot(pi); L.ui.pops.push({ x: s.x, y: s.y - 40, txt, col, t: 0 }); }
  function give(pi, n, why) { if (!n) return; L.P[pi].cash += n; pop(pi, `+${n} 🪙`, '#ffe680'); Sfx.coin && Sfx.coin(); if (why) log(`🪙 ${L.P[pi].name} +${n} (${why})`); }
  // pay n coins to someone (-1 = the Park pot, -2 = the bank). Sells property at half value when short.
  function pay(pi, n, to, why) {
    const P = L.P[pi]; if (n <= 0) return 0;
    if (P.cash < n) sellOff(pi, n - P.cash);
    const amt = Math.min(n, P.cash); P.cash -= amt; pop(pi, `-${amt} 🪙`, '#ff8a8a'); Sfx.bad && n >= 10 && Sfx.bad();
    if (to >= 0) { L.P[to].cash += amt; pop(to, `+${amt} 🪙`, '#ffe680'); } else if (to === -1) L.pot += amt;
    if (why) log(`🪙 ${P.name} pays ${amt}${to >= 0 ? ' to ' + L.P[to].name : to === -1 ? ' into the Park pot' : ''} (${why})`);
    return amt;
  }
  function sellOff(pi, need) {
    const mine = L.own.map((o, k) => o === pi ? k : -1).filter(k => k >= 0).sort((a, b) => SQ[a].price - SQ[b].price);
    for (const k of mine) { if (need <= 0) break; const v = Math.floor(value(k) / 2); L.own[k] = -1; L.lvl[k] = 0; L.P[pi].cash += v; need -= v; L.stats.sold++; log(`🏚️ ${L.P[pi].name} sells ${SQ[k].name} for ${v} to pay up`); }
  }
  const holder = job => L.P.findIndex(Q => Q.job === job);
  const upCost = (pi, k) => Math.ceil(SQ[k].price * (L.P[pi].job === 'builder' ? 0.25 : 0.5));
  const value = k => SQ[k].price + L.lvl[k] * Math.ceil(SQ[k].price * 0.5);
  const fullSet = (o, g) => SQ.every((s, k) => s.k !== 'prop' || s.g !== g || L.own[k] === o);
  const boom = () => L.round > L.years - 3;
  function rent(k) { const s = SQ[k], o = L.own[k]; if (o < 0) return 0; let r = Math.ceil(s.price * 0.25) * [1, 2.5, 5][L.lvl[k]]; if (fullSet(o, s.g)) r *= 1.5; if (boom()) r *= 2; if (L.city && L.hot === s.g) r *= 2; return Math.ceil(r); }
  const worth = pi => L.P[pi].cash + L.own.reduce((a, o, k) => a + (o === pi ? value(k) : 0), 0);

  // ---------------------------------------------------------------- the event card in the middle of the board
  async function card(icon, title, text, col, ms = 1700) { L.ui.card = { icon, title, text, col, t: 0 }; Sfx.whoosh && Sfx.whoosh(); log(`${icon} ${title} — ${text}`); await wait(ms); }

  // ---------------------------------------------------------------- moving
  async function stepTo(pi, steps) {
    const P = L.P[pi];
    for (let s = 0; s < steps && !L.aborted; s++) {
      P.pos = (P.pos + 1) % N; Sfx.step && Sfx.step(); await wait(140);
      if (P.pos === 0) await payday(pi, true);
    }
  }
  async function payday(pi, passing) {
    const P = L.P[pi], J = JOBS[P.job]; let s = J.pay;
    if (P.job === 'star') s = [4, 8, 12, 18, 24, 30][R.int(0, 5)];
    if (boom()) s *= 2;
    give(pi, s, 'salary'); L.stats.salary += s;
    await banner(`💰 Payday!`, `${P.name} earns ${s} as ${J.icon} ${J.name}${boom() ? ' (BOOM ×2)' : ''}.`, 900);
    if (P.ins <= 0) await offerIns(pi);
  }
  async function offerIns(pi) {
    const P = L.P[pi], ag = holder('agent'), cost = P.job === 'agent' ? 0 : INS_COST;
    if (P.cash < cost) return;
    const c = await choose(pi, `🛡️ ${P.name}: buy insurance? Covers ALL accidents for ${INS_YEARS} years.`, [
      { label: `🛡️ Buy cover for ${cost} 🪙`, value: 1, desc: ag >= 0 && ag !== pi ? `The premium goes to ${L.P[ag].name}, the Insurance Agent.` : 'Accidents can cost 10–40 coins and even a turn in hospital.' },
      { label: '🙅 No thanks, I feel lucky', value: 0 }], () => (P.cash - cost >= 30 || P.job === 'agent' ? 1 : 0));
    if (c) { if (cost) pay(pi, cost, ag >= 0 && ag !== pi ? ag : -2, 'insurance'); P.ins = INS_YEARS; L.stats.ins++; Sfx.star && Sfx.star(); await banner('🛡️ Insured!', `${P.name} is covered for ${INS_YEARS} years.`, 900); }
  }

  // ---------------------------------------------------------------- squares
  async function landOn(pi) {
    const P = L.P[pi], k = P.pos, s = SQ[k];
    // a rival on the same square: brawl?
    const riv = L.P.filter(Q => Q.i !== pi && Q.pos === k && !Q.jail);
    if (riv.length && k !== 7 && k !== 14) {
      const o = riv.sort((a, b) => b.cash - a.cash)[0];
      const c = await choose(pi, `⚔️ ${P.name} bumps into ${o.name}!`, [
        { label: `⚔️ STREET BRAWL — winner takes ${BRAWL} 🪙`, value: 1, desc: 'A VS duel minigame settles it.' }, { label: '👋 Just wave hello', value: 0 }],
        () => (o.cash >= 10 && Math.random() < 0.65 ? 1 : 0));
      if (c && !L.aborted) { L.stats.brawls++; await banner('⚔️ STREET BRAWL! ⚔️', `${P.name} vs ${o.name} — winner takes ${BRAWL} coins!`, 1600);
        const w = await duel(pi, o.i);
        if (w >= 0) { const l = w === pi ? o.i : pi; pay(l, BRAWL, w, 'brawl'); L.P[w].brawlW = (L.P[w].brawlW || 0) + 1; await banner(`🏆 ${L.P[w].name} wins the brawl!`, `${L.P[l].name} hands over ${BRAWL} coins.`, 1500); }
        else await banner('🤝 A draw!', 'They dust themselves off and walk away.', 1200); }
    }
    if (L.aborted) return;
    if (s.k === 'prop') return landProp(pi, k);
    if (s.k === 'acc') return accident(pi);
    if (s.k === 'life') return lifeCard(pi);
    if (s.k === 'job') return jobCenter(pi);
    if (s.k === 'ins') { if (P.ins > 0) { await banner('🛡️ Insurance office', `${P.name} is already covered (${P.ins} yr left). Free top-up: +1 year!`, 1200); P.ins++; } else await offerIns(pi); return; }
    if (s.k === 'stock') return stocks(pi);
    if (s.k === 'crypto') return crypto(pi);
    if (s.k === 'city') return cityCard(pi);
    if (s.k === 'heist') return heist(pi);
    if (s.k === 'metro') return metro(pi);
    if (s.k === 'tax') { if (P.job === 'lawyer') { await banner('⚖️ Tax loophole!', `${P.name} the Lawyer pays no tax.`, 1100); return; } const t = Math.max(2, Math.floor(P.cash * 0.1)); pay(pi, t, -1, 'tax'); await banner('🧾 Tax day', `${P.name} pays ${t} coins into the Park pot.`, 1100); return; }
    if (s.k === 'park') { const n = L.pot; L.pot = 0; if (n) { give(pi, n, 'Park pot'); L.stats.pots += n; await banner('🌳 Jackpot in the park!', `${P.name} picks up the whole pot: ${n} coins!`, 1500); } else await banner('🌳 A walk in the park', 'The pot is empty… nice weather though.', 1000); return; }
    if (s.k === 'gojail') return toJail(pi, 'Caught speeding past the police station!');
  }
  async function landProp(pi, k) {
    const P = L.P[pi], s = SQ[k], o = L.own[k];
    if (o < 0) {
      if (P.cash < s.price) { await banner(`${s.icon} ${s.name}`, `For sale at ${s.price} — ${P.name} can't afford it yet.`, 1000); return; }
      const c = await choose(pi, `${s.icon} ${s.name} is for sale!`, [
        { label: `🏷️ Buy it for ${s.price} 🪙`, value: 1, desc: `Rent ${Math.ceil(s.price * 0.25)} → ${Math.ceil(s.price * 0.25 * 2.5)} → ${Math.ceil(s.price * 0.25 * 5)} as you upgrade. Own all 3 ${GROUPS[s.g].name} shops: rent ×1.5.` },
        { label: '🚶 Not today', value: 0 }], () => (P.cash - s.price >= (L.round > L.years - 2 ? 0 : 15) ? 1 : 0));
      if (c) { pay(pi, s.price, -2); L.own[k] = pi; L.stats.bought++; Sfx.star && Sfx.star(); await banner(`🏷️ SOLD!`, `${P.name} now owns the ${s.name}${fullSet(pi, s.g) ? ` — the full ${GROUPS[s.g].name} set! Rent ×1.5` : ''}.`, 1300); }
      return;
    }
    if (o === pi) {
      if (L.lvl[k] >= 2) { await banner(`${s.icon} ${s.name}`, `${P.name}'s ${s.name} is already a 🏨 tower.`, 900); return; }
      const cost = upCost(pi, k), nx = L.lvl[k] ? '🏨 Tower' : '🏠 House';
      if (P.cash < cost) { await banner(`${s.icon} ${s.name}`, `Home sweet shop. (Upgrade costs ${cost}.)`, 900); return; }
      const c = await choose(pi, `${s.icon} ${P.name}: upgrade your ${s.name}?`, [{ label: `${nx} for ${cost} 🪙`, value: 1, desc: `Rent goes from ${rent(k)} to about ${Math.ceil(rent(k) * (L.lvl[k] ? 2 : 2.5))}.` }, { label: '🙂 Leave it', value: 0 }], () => (P.cash - cost >= 20 ? 1 : 0));
      if (c) { pay(pi, cost, -2); L.lvl[k]++; L.stats.ups++; Sfx.star && Sfx.star(); await banner(`${nx}!`, `${P.name} upgrades the ${s.name}. Rent is now ${rent(k)}.`, 1200); }
      return;
    }
    const Q = L.P[o];
    if (Q.jail) { await banner(`${s.icon} ${s.name}`, `${Q.name} is in prison — no rent today!`, 1100); return; }
    const r = rent(k);
    const c = await choose(pi, `${s.icon} ${Q.name}'s ${s.name}: rent is ${r} 🪙`, [
      { label: `🪙 Pay ${r} rent`, value: 0 }, { label: '⚔️ HAGGLE DUEL: win = pay 0, lose = pay double', value: 1, desc: `A VS minigame against ${Q.name}. Lose and you pay ${r * 2}.` }],
      () => (r >= 12 && Math.random() < 0.45 ? 1 : 0));
    if (!c) { pay(pi, r, o, 'rent'); L.stats.rent += r; await banner(`🪙 Rent paid`, `${P.name} pays ${Q.name} ${r} coins.`, 1000); return; }
    L.stats.haggles++; await banner('⚔️ HAGGLE DUEL!', `${P.name} vs ${Q.name} over the rent!`, 1500);
    const w = await duel(pi, o);
    if (w === pi) { await banner(`😎 ${P.name} talks their way out!`, 'No rent this time.', 1300); }
    else if (w === o) { pay(pi, r * 2, o, 'double rent'); L.stats.rent += r * 2; await banner(`💸 ${Q.name} wins the haggle!`, `${P.name} pays DOUBLE: ${r * 2} coins.`, 1400); }
    else { pay(pi, r, o, 'rent'); await banner('🤝 A draw', 'Normal rent it is.', 1100); }
  }
  const ACC = [
    { icon: '🚗', title: 'Fender bender!', text: 'Your car meets a lamp post. Repairs: 18 coins.', cost: 18 },
    { icon: '🍌', title: 'Banana peel!', text: 'Slip, crash, hospital! 12 coins and you miss a turn.', cost: 12, med: true, skip: true },
    { icon: '🐝', title: 'Bee sting!', text: 'Ouch! A trip to the doctor: 8 coins.', cost: 8, med: true },
    { icon: '🔥', title: 'Kitchen fire!', text: 'One of your upgrades burns down (or 15 coins of smoke damage).', fire: true, cost: 15 },
    { icon: '🌊', title: 'Burst pipe!', text: 'Flooding! 6 coins of repairs per shop you own (at least 10).', flood: true },
    { icon: '🛹', title: 'Skateboard tumble!', text: 'A cast for your arm: 14 coins and a missed turn.', cost: 14, med: true, skip: true },
  ];
  async function accident(pi) {
    const P = L.P[pi], A = R.pick(ACC); L.stats.acc++;
    await card(A.icon, `⚠️ ACCIDENT: ${A.title}`, A.text, '#ff7a5a', 1500);
    if (P.ins > 0) { L.stats.covered++; Sfx.star && Sfx.star(); await card('🛡️', 'Insurance covers it!', `${P.name} doesn't pay a thing. Smart move!`, '#7ae0c8', 1500); return; }
    const doc = holder('doctor'), to = A.med && doc >= 0 && doc !== pi ? doc : -1;
    if (A.fire) { const up = L.own.map((o, k) => o === pi && L.lvl[k] > 0 ? k : -1).filter(k => k >= 0); if (up.length) { const k = R.pick(up); L.lvl[k]--; await banner('🔥 Burnt down', `${P.name}'s ${SQ[k].name} loses an upgrade.`, 1300); return; } }
    let cost = A.cost; if (A.flood) cost = Math.max(10, 6 * L.own.filter(o => o === pi).length);
    pay(pi, cost, to, 'accident');
    if (A.skip) P.skip = 1;
    await banner(`💸 ${P.name} pays ${cost}`, to >= 0 ? `The bill goes to ${L.P[to].name} the Doctor 🩺` : A.skip ? 'And rests up next turn.' : 'Into the Park pot.', 1300);
  }
  const LIFE = [
    { icon: '🎂', title: 'Birthday!', text: 'Every rival gives you 6 coins.', f: async pi => { L.P.forEach(Q => { if (Q.i !== pi) pay(Q.i, 6, pi); }); } },
    { icon: '🎰', title: 'Lottery win!', text: '+30 coins!', f: async pi => give(pi, 30, 'lottery') },
    { icon: '📹', title: 'Your video went viral!', text: '+18 coins of fame.', f: async pi => give(pi, 18, 'viral video') },
    { icon: '🧾', title: 'Tax refund', text: '+12 coins.', f: async pi => give(pi, 12, 'refund') },
    { icon: '🚓', title: 'Speeding ticket', text: 'Pay 10 coins (to the Police).', f: async pi => { const po = holder('police'); pay(pi, 10, po >= 0 && po !== pi ? po : -1, 'ticket'); } },
    { icon: '📉', title: 'Market dip', text: 'Lose 10% of your cash into the Park pot.', f: async pi => pay(pi, Math.max(2, Math.floor(L.P[pi].cash * 0.1)), -1, 'market dip') },
    { icon: '🐶', title: 'You adopt a puppy!', text: 'Food, toys, love: 8 coins. Worth it.', f: async pi => pay(pi, 8, -1, 'puppy') },
    { icon: '🎁', title: 'Free insurance!', text: 'Your bank gifts you 2 years of cover.', f: async pi => { L.P[pi].ins += 2; } },
    { icon: '💒', title: 'Wedding bells!', text: 'Every rival gives you a gift of 8.', f: async pi => { L.P.forEach(Q => { if (Q.i !== pi) pay(Q.i, 8, pi); }); } },
    { icon: '🚕', title: 'Taxi to Payday!', text: 'Ride straight to PAYDAY and collect.', f: async pi => { const P = L.P[pi]; await stepTo(pi, (N - P.pos) % N); } },
    { icon: '🕵️', title: 'Wrongly accused!', text: 'Off to prison until it\'s sorted out.', f: async pi => toJail(pi, 'A case of mistaken identity!') },
    { icon: '💡', title: 'Great idea!', text: 'Your invention sells: +4 coins per shop you own (at least 10).', f: async pi => give(pi, Math.max(10, 4 * L.own.filter(o => o === pi).length), 'invention') },
  ];
  async function lifeCard(pi) { const c = R.pick(LIFE); L.stats.life++; await card(c.icon, c.title, c.text, '#ffd84a', 1500); await c.f(pi); await wait(400); }
  async function jobCenter(pi) {
    const P = L.P[pi], offers = R.shuffle(JOB_IDS.filter(j => j !== P.job)).slice(0, 2);
    const opts = offers.map(j => ({ label: `${JOBS[j].icon} ${JOBS[j].name} · ${j === 'star' ? '4–30' : JOBS[j].pay}/payday`, value: j, desc: JOBS[j].perk }));
    opts.push({ label: P.job === 'none' ? '🙂 Stay unemployed' : `${JOBS[P.job].icon} Keep being a ${JOBS[P.job].name}`, value: P.job });
    const score = j => (j === 'none' ? 0 : j === 'star' ? 14 : JOBS[j].pay + ({ doctor: 6, police: 5, agent: 4, builder: L.own.some(o => o === pi) ? 6 : 2, lawyer: 4 }[j] || 0));
    const c = await choose(pi, `💼 Job Center: ${P.name}, pick a job`, opts, () => offers.concat([P.job]).sort((a, b) => score(b) - score(a))[0]);
    if (c !== P.job) { const was = holder(c); P.job = c; L.stats.jobs++; Sfx.star && Sfx.star(); await banner(`${JOBS[c].icon} New job!`, `${P.name} is now a ${JOBS[c].name}. ${JOBS[c].perk}`, 1600); if (was >= 0 && was !== pi) { L.P[was].job = 'none'; await banner('📦 Replaced!', `${L.P[was].name} loses the ${JOBS[c].name} job (only one per town).`, 1300); } }
  }
  async function stocks(pi) {
    const P = L.P[pi]; const amts = [10, 20, 40].filter(a => a <= P.cash);
    if (!amts.length) { await banner('📈 Stock market', `${P.name} has nothing to invest.`, 900); return; }
    const c = await choose(pi, `📈 ${P.name}: invest in the stock market? Roll: 1 lose all · 2 half · 3 even · 4 ×1.5 · 5 ×2 · 6 ×3`, amts.map(a => ({ label: `📈 Invest ${a} 🪙`, value: a })).concat([{ label: '🙅 Keep my money', value: 0 }]),
      () => (P.cash >= 70 ? 20 : P.cash >= 35 ? 10 : 0));
    if (!c) return;
    pay(pi, c, -2); L.stats.stock++;
    const v = await TG.rollDie(L, pi); const back = Math.floor(c * [0, 0.5, 1, 1.5, 2, 3][v - 1]);
    if (back) give(pi, back, 'stocks');
    await banner(v >= 4 ? '📈 Stocks soar!' : v === 3 ? '➖ Flat market' : '📉 Stocks crash!', `${P.name} invested ${c} and gets back ${back}.`, 1300);
  }
  // ---------------------------------------------------------------- Neon City squares
  async function crypto(pi) {
    const P = L.P[pi], amts = [10, 20, 40].filter(a => a <= P.cash);
    if (!amts.length) { await banner('🪙 Crypto kiosk', `${P.name} has nothing to gamble.`, 900); return; }
    const c = await choose(pi, `🪙 ${P.name}: buy some DogeMoon coin? Roll: 1–3 it crashes to 0 · 4 you get it back · 5 ×2 · 6 TO THE MOON ×5`, amts.map(a => ({ label: `🪙 Buy ${a} worth`, value: a })).concat([{ label: '🙅 Too risky', value: 0 }]),
      () => (P.cash >= 90 ? 20 : P.cash >= 45 ? 10 : 0));
    if (!c) return;
    pay(pi, c, -2); L.stats.stock++;
    const v = await TG.rollDie(L, pi); const back = c * [0, 0, 0, 1, 2, 5][v - 1];
    if (back) give(pi, back, 'crypto');
    if (v === 6) { MGH.shake && MGH.shake(8); L.ui.fire = { t: 0 }; }
    await banner(v === 6 ? '🚀 TO THE MOON!' : v >= 4 ? '📈 Crypto holds up' : '💥 RUG PULL!', `${P.name} put in ${c} and gets back ${back}.`, 1400);
  }
  async function metro(pi) {
    const P = L.P[pi], other = SQ.findIndex((q, k) => q.k === 'metro' && k !== P.pos);
    const c = await choose(pi, `🚇 ${P.name}: hop on the metro to the other side of the city? (3 🪙 ticket)`, [{ label: '🚇 Ride the metro (3 🪙)', value: 1, off: P.cash < 3, desc: other < P.pos ? 'The line runs past 💰 PAYDAY — you collect on the way!' : 'Zoom across town.' }, { label: '🚶 Stay here', value: 0 }],
      () => (P.cash >= 3 && (other < P.pos || Math.random() < 0.5) ? 1 : 0));
    if (!c) return;
    pay(pi, 3, -1, 'metro ticket'); L.ui.train = { from: cellXY(P.pos), to: cellXY(other), t: 0 }; Sfx.whoosh && Sfx.whoosh(); await wait(700);
    const passes = other < P.pos; P.pos = other; L.stats.metro = (L.stats.metro || 0) + 1;
    if (passes) await payday(pi, true);
    await banner('🚇 Next stop!', `${P.name} rides across town.`, 900);
  }
  async function heist(pi) {
    const P = L.P[pi], vs = L.P.filter(Q => Q.i !== pi && Q.cash >= 10);
    if (!vs.length) { await banner('🦹 Heist', 'Nobody worth robbing right now. Lucky them!', 1000); return; }
    const opts = vs.map(Q => ({ label: `🦹 Rob ${Q.name} (${Q.cash} 🪙)${Q.job === 'police' ? ' 👮 risky!' : ''}`, value: Q.i, desc: Q.job === 'police' ? 'They\'re the Police: caught on 1–3.' : 'Roll: 1–2 caught → prison · 3–5 grab 12 · 6 grab 25' }));
    opts.push({ label: '😇 Stay honest', value: -1 });
    const v = await choose(pi, `🦹 ${P.name}: plan a heist?`, opts, () => (Math.random() < 0.7 ? vs.filter(Q => Q.job !== 'police').sort((a, b) => b.cash - a.cash).concat(vs)[0].i : -1));
    if (v < 0) return;
    const Q = L.P[v], d = await TG.rollDie(L, pi); L.stats.heists = (L.stats.heists || 0) + 1;
    if (d <= (Q.job === 'police' ? 3 : 2)) { await card('🚨', 'BUSTED!', `${P.name} trips the alarm at ${Q.name}'s place!`, '#ff5a5a', 1300); return toJail(pi, 'Caught red-handed!'); }
    const n = d === 6 ? 25 : 12; pay(v, n, pi, 'heist'); Sfx.coin && Sfx.coin();
    await card('💰', d === 6 ? 'THE PERFECT HEIST!' : 'Clean getaway!', `${P.name} slips away with ${n} of ${Q.name}'s coins.`, '#ffd84a', 1400);
  }
  const CITYC = [
    { icon: '🦸', title: 'Superhero rescue!', text: 'You save a cat from a tree. The mayor pays 20.', f: async pi => give(pi, 20, 'hero reward') },
    { icon: '🛸', title: 'UFO abduction!', text: 'Aliens drop you somewhere random in the city…', f: async pi => { const P = L.P[pi]; P.pos = R.pick(SQ.map((q, k) => (q.k === 'prop' ? k : -1)).filter(k => k >= 0)); L.ui.ufo = { t: 0 }; await wait(500); await landProp(pi, P.pos); } },
    { icon: '🎆', title: 'Block party!', text: 'Everyone chips in 5 for fireworks — into the Park pot.', f: async () => { L.P.forEach(Q => pay(Q.i, 5, -1, 'block party')); L.ui.fire = { t: 0 }; } },
    { icon: '🏗️', title: 'Construction boom!', text: 'One of your shops gets a FREE upgrade.', f: async pi => { const k = L.own.map((o, k) => (o === pi && L.lvl[k] < 2 ? k : -1)).filter(k => k >= 0).sort((a, b) => SQ[b].price - SQ[a].price)[0]; if (k !== undefined) { L.lvl[k]++; await banner('🏗️ Upgraded!', `${SQ[k].name} grows for free.`, 1100); } else give(pi, 10, 'builder tip'); } },
    { icon: '📸', title: 'Paparazzi!', text: 'Bad photos go viral. Pay a PR agent 10.', f: async pi => pay(pi, 10, -1, 'PR agent') },
    { icon: '🎟️', title: 'Sold-out concert!', text: 'Every rival buys a ticket from you: 6 each.', f: async pi => { L.P.forEach(Q => { if (Q.i !== pi) pay(Q.i, 6, pi); }); } },
    { icon: '🚕', title: 'Express taxi!', text: 'Zoom 5 squares forward and see what\'s there.', f: async pi => { await stepTo(pi, 5); await landOn(pi); } },
    { icon: '💸', title: 'Money rain!', text: 'A billionaire throws cash off a roof: everyone +8.', f: async () => { L.P.forEach(Q => give(Q.i, 8)); } },
    { icon: '🚧', title: 'Road works!', text: 'Stuck in traffic — miss your next turn.', f: async pi => { L.P[pi].skip = 1; } },
    { icon: '🏦', title: 'Bank error in your favour!', text: '+25 coins. Nobody noticed.', f: async pi => give(pi, 25, 'bank error') },
  ];
  async function cityCard(pi) { const c = R.pick(CITYC); L.stats.life++; await card(c.icon, c.title, c.text, '#ff6af0', 1500); await c.f(pi); await wait(400); }
  async function toJail(pi, why) {
    const P = L.P[pi]; if (P.job === 'lawyer') { await banner('⚖️ Objection!', `${P.name} the Lawyer talks their way out of prison.`, 1300); return; }
    await card('🚔', 'Off to prison!', why, '#8a94b0', 1300);
    P.pos = 7; P.jail = 1; L.stats.jailed++; const s = cellXY(7); L.disp[pi].x = s.x; L.disp[pi].y = s.y; Sfx.bad && Sfx.bad();
  }
  async function jailTurn(pi) {
    const P = L.P[pi], po = holder('police');
    const opts = [{ label: `🪙 Pay ${BAIL} bail and go`, value: 'pay', off: P.cash < BAIL, desc: po >= 0 && po !== pi ? `Bail goes to ${L.P[po].name} the Police officer.` : 'Bail goes into the Park pot.' }, { label: '🎲 Try to escape: roll 5 or 6', value: 'roll', desc: P.jail >= 3 ? 'Last try — fail and you pay bail anyway.' : 'Escape and you walk out free.' }];
    const c = await choose(pi, `🚔 ${P.name} is in prison (try ${P.jail}/3)`, opts, () => (P.cash >= 70 ? 'pay' : 'roll'));
    if (c === 'roll') { const v = await TG.rollDie(L, pi); if (v >= 5) { P.jail = 0; L.stats.escapes++; await banner('🏃 Prison break!', `${P.name} slips out!`, 1100); return true; }
      if (P.jail < 3) { P.jail++; await banner('🔒 Still locked up', `${P.name} rolled ${v}.`, 900); return false; } }
    pay(pi, BAIL, po >= 0 && po !== pi ? po : -1, 'bail'); P.jail = 0; await banner('🔓 Bail paid', `${P.name} is free.`, 900); return true;
  }

  // ---------------------------------------------------------------- VS duel minigame between two players: resolves to the winner, or -1
  async function duel(a, b) {
    const pool = MG.list.filter(g => g.mode === 'duel' && !Shell.isBrawl(g) && !g.noBoard).map(g => g.id);
    if (!pool.length) return R.pick([a, b]);
    const id = TG.nextMG(L, g => g.mode === 'duel' && !Shell.isBrawl(g) && !g.noBoard, 'duel'); L.played.push(id); const teams = [-1, -1, -1, -1]; teams[a] = 0; teams[b] = 1;
    const pl = L.P.map(Q => ({ id: Q.i, name: Q.name, color: Q.color, human: Q.human, el: Q.el }));
    let res = null;
    if (Settings.test) res = await MG.run(id, pl, [0, 1, 2, 3], { mode: 'duel', teams });
    else { await banner('🎮 VS Minigame', `${MG.byId[id].name}: ${L.P[a].name} vs ${L.P[b].name}`, 1800);
      Shell.busy = true; Shell.cv.style.visibility = 'hidden'; try { res = await MG.run(id, pl, [0, 1, 2, 3], { mode: 'duel', teams }); } catch (e) { console.error(e); }
      Shell.cv.style.visibility = 'visible'; Shell.busy = false; Shell.mute = 12; Music.back = 'board'; Music.play('board'); }
    if (!res || !res.scores) return -1;
    const sa = res.scores[a], sb = res.scores[b]; return sa > sb ? a : sb > sa ? b : -1;
  }

  // ---------------------------------------------------------------- a turn
  async function turn(pi) {
    const P = L.P[pi]; L.cur = pi; L.stats.turns++; L.ui.dice2 = null; if (L.ui.card && L.ui.card.t > 1) L.ui.card = null;
    if (P.skip) { P.skip = 0; await banner(`🛏️ ${P.name} is resting`, 'Back on their feet next turn.', 1100); return; }
    if (P.jail) { const out = await jailTurn(pi); if (!out || L.aborted) return; }
    const a = await TG.rollDie(L, pi); if (L.aborted) return; const b = await TG.rollDie(L, pi); if (L.aborted) return;
    L.ui.dice2 = [a, b]; log(`🎲 ${P.name} rolls ${a} + ${b} = ${a + b}`);
    await stepTo(pi, a + b); if (L.aborted) return;
    await landOn(pi);
  }

  // ---------------------------------------------------------------- the game
  async function yearMinigame(first) {
    const place = await TG.minigame(L, 'prize money: 🥇 20 · 🥈 10 · 🥉 5.');
    if (!place) return;
    const prize = { 1: 20, 2: 10, 3: 5 };
    L.P.forEach(Q => { const p = prize[place[Q.i]]; if (p) give(Q.i, p, 'minigame prize'); });
    const w = L.P.filter(Q => place[Q.i] === 1).map(Q => Q.name).join(' & ');
    await banner(`🏆 ${w} wins the minigame!`, 'Prize money paid: 🥇 20 · 🥈 10 · 🥉 5', 1700);
  }
  async function run() {
    const res = TG.resuming && TG.resuming();
    if (res) { await null; L.disp = L.P.map(Q => Object.assign({}, cellXY(Q.pos))); L.ui.pops = []; await banner('💾 Welcome back!', `Year ${L.round} of ${L.years} — picking up where you left off.`, 2000); }
    else if (!Settings.test && L.P.some(Q => Q.human)) {
      if (L.city) { await banner('🌃 NEON CITY!', `The big-city Life Lane: ${L.years} years to become the richest. Cash + everything you own counts.`, 2800);
        await banner('🚇 Metro · 🦹 Heists · 🪙 Crypto', 'Ride across town, rob a rival (don\'t get caught!), gamble on crypto — and each year one 🔥 district pays double rent.', 3400); }
      else await banner('🏡 LIFE LANE!', `Live your best life for ${L.years} years. The richest life wins — cash + everything you own.`, 2800);
      await banner(L.city ? '🏷️ Buy shops · ⚔️ duel rivals · 🛡️ get insured' : '🏷️ Buy shops · ⚔️ duel rivals · 🛡️ get insured', 'Accidents happen! Prison too. Pick a job at 💼 — each one changes the rules a little.', 3200);
    }
    if (!res && L.mgEvery && !L.aborted) await yearMinigame(true);
    let rk = res ? L.resK : -1;
    while (!L.aborted && (rk >= 0 || L.round < L.years)) {
      if (rk < 0) { L.round++; L.roundLabel = `Year ${L.round} of ${L.years}${boom() ? ' · 💥 BOOM' : ''}`;
        if (L.round === L.years - 2 && !Settings.test) await banner('💥 BOOM TIME!', 'The last 3 years: rents and salaries are DOUBLED!', 2400);
        if (L.city) { L.hot = R.int(0, 3); await banner(`🔥 HOT DISTRICT: ${GROUPS[L.hot].name}!`, 'Everyone wants to be there this year — its rents are DOUBLED.', 1800); } }
      const ord = L.turnOrder.slice();
      for (let k = Math.max(0, rk); k < ord.length; k++) { const pi = ord[k]; if (L.aborted) break; TG.cp(L, k); await turn(pi); }
      if (!L.aborted) TG.cp(L, ord.length); rk = -1;
      L.P.forEach(Q => { if (Q.ins > 0) Q.ins--; });
      if (!L.aborted && L.round < L.years && L.mgEvery && L.round % L.mgEvery === 0) await yearMinigame(false);
    }
    if (L.aborted) return;
    const ws = L.P.map(Q => worth(Q.i));
    L.order = L.P.map(Q => Q.i).sort((a, b) => ws[b] - ws[a]); L.winner = L.order[0];
    L.phase = 'end'; Sfx.star && Sfx.star(); TG.recordWin(L);
  }
  function start(players, opts = {}) {
    L = TG.make(players, opts, { years: opts.lifeYears || 12, own: SQ.map(() => -1), lvl: SQ.map(() => 0), pot: 0,
      stats: { turns: 0, bought: 0, ups: 0, rent: 0, haggles: 0, brawls: 0, acc: 0, covered: 0, life: 0, jailed: 0, escapes: 0, ins: 0, jobs: 0, stock: 0, salary: 0, pots: 0, sold: 0 } });
    L.ui.pops = []; L.city = !!opts.neonCity; SQ = L.city ? SQ_CITY : SQ_TOWN; GROUPS = L.city ? GROUPS_CITY : GROUPS_TOWN; L.hot = -1; L.own = SQ.map(() => -1); L.lvl = SQ.map(() => 0);
    L.P.forEach(Q => { Q.pos = 0; Q.cash = 100; Q.job = 'none'; Q.ins = 0; Q.jail = 0; Q.skip = 0; });
    L.roundLabel = `Year 1 of ${L.years}`;
    L.disp = L.P.map((Q, j) => Object.assign({}, cellXY(0)));
    Mod.S = L; TG.current = Mod;
    if (!Settings.test) { Shell.go('table'); Music.back = 'board'; Music.play('board'); }
    L.done = run().catch(e => { console.error('lifelane', e); L.phase = 'end'; L.order = [0, 1, 2, 3]; L.winner = 0; });
    return L;
  }
  function spot(pi) {
    const P = L.P[pi], base = cellXY(P.pos), same = L.P.filter(Q => Q.pos === P.pos), k = same.indexOf(P), n = same.length;
    if (P.jail) { const jl = L.P.filter(Q => Q.pos === P.pos && Q.jail), q = jl.indexOf(P); return { x: base.x - 16 + (q % 2) * 32, y: base.y + 16 + Math.floor(q / 2) * 6 }; }
    if (n <= 1) return { x: base.x, y: base.y + 14 };
    return { x: base.x + [-17, 17, -17, 17][k], y: base.y + [2, 2, 26, 26][k] };
  }
  function update(dt) {
    L.P.forEach((Q, j) => { const s = spot(j), D = L.disp[j]; D.x += (s.x - D.x) * Math.min(1, dt * 14); D.y += (s.y - D.y) * Math.min(1, dt * 14); D.lift = Math.min(16, Math.hypot(s.x - D.x, s.y - D.y) * 0.6); });
    L.ui.pops.forEach(p => { p.t += dt; }); L.ui.pops = L.ui.pops.filter(p => p.t < 1.4);
    if (L.ui.card) L.ui.card.t += dt;
  }

  // ---------------------------------------------------------------- drawing
  const rr = TG.rr, T = TG.T, emo = TG.emo;
  // the Neon City centre: a night skyline with lit windows, neon signs, a river of traffic and a moon
  function cityBack(g, t, x0, y0, W) {
    const sk = g.createLinearGradient(0, y0, 0, y0 + W); sk.addColorStop(0, '#0a0624'); sk.addColorStop(0.55, '#2a1050'); sk.addColorStop(1, '#4a1a5a'); g.fillStyle = sk; g.fillRect(x0, y0, W, W);
    for (let k = 0; k < 50; k++) { const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.5 + k * 1.7)); g.fillStyle = `rgba(255,255,255,${tw * 0.8})`; g.fillRect(x0 + (k * 89) % W, y0 + (k * 53) % (W * 0.45), 2, 2); }
    MGH.glow(g, x0 + 400, y0 + 70, 60, 'rgba(255,240,200,0.35)'); g.fillStyle = '#fff4d8'; g.beginPath(); g.arc(x0 + 400, y0 + 70, 26, 0, 7); g.fill(); g.fillStyle = 'rgba(200,180,140,0.35)'; g.beginPath(); g.arc(x0 + 392, y0 + 64, 6, 0, 7); g.arc(x0 + 408, y0 + 80, 4, 0, 7); g.fill();
    // two rows of towers: far (dim) and near (lit windows)
    const row = (base, hMin, hMax, col, win, seed) => { let x = x0 - 4; let n = seed; while (x < x0 + W) { n = (n * 9301 + 49297) % 233280; const w = 34 + n % 30, h = hMin + (n % 1000) / 1000 * (hMax - hMin);
        g.fillStyle = col; g.fillRect(x, base - h, w, h + 2); if (n % 3 === 0) { g.fillRect(x + w / 2 - 2, base - h - 16, 4, 16); g.fillStyle = Math.sin(t * 4 + n) > 0 ? '#ff3a3a' : '#5a1a1a'; g.beginPath(); g.arc(x + w / 2, base - h - 17, 3, 0, 7); g.fill(); }
        if (win) for (let wy = base - h + 8; wy < base - 10; wy += 13) for (let wx = x + 5; wx < x + w - 8; wx += 10) { const on = ((wx * 7 + wy * 13 + n) % 11) > 4; if (!on) continue; g.fillStyle = (wx + wy) % 3 ? 'rgba(255,220,120,0.85)' : 'rgba(140,220,255,0.8)'; g.fillRect(wx, wy, 5, 7); }
        x += w + 2; } };
    g.save(); g.beginPath(); g.rect(x0, y0, W, W); g.clip();
    row(y0 + 330, 90, 190, '#1e1440', false, 7); row(y0 + 400, 70, 170, '#120c2a', true, 31);
    // neon signs
    const neon = (x, y, txt, col) => { g.save(); g.shadowColor = col; g.shadowBlur = 12 + Math.sin(t * 6 + x) * 4; g.strokeStyle = col; g.lineWidth = 2.5; rr(g, x - 32, y - 12, 64, 24, 8); g.stroke(); T(g, txt, x, y + 5, 13, col, 'center', '900'); g.restore(); };
    neon(x0 + 80, y0 + 300, 'HOTEL', '#ff3af0'); neon(x0 + 300, y0 + 270, 'OPEN 24/7', '#3af0ff'); neon(x0 + 420, y0 + 320, 'BAR', '#ffe93a');
    // the street + traffic
    g.fillStyle = '#16121e'; g.fillRect(x0, y0 + 400, W, 80); g.fillStyle = '#2a2436'; g.fillRect(x0, y0 + 396, W, 6);
    g.strokeStyle = '#ffe680'; g.lineWidth = 3; g.setLineDash([18, 14]); g.lineDashOffset = -t * 60; g.beginPath(); g.moveTo(x0, y0 + 440); g.lineTo(x0 + W, y0 + 440); g.stroke(); g.setLineDash([]);
    for (let k = 0; k < 5; k++) { const dir = k % 2 ? 1 : -1, x = ((t * (70 + k * 13) * dir + k * 137) % (W + 80) + W + 80) % (W + 80) + x0 - 40, y = y0 + (dir > 0 ? 458 : 420);
      g.fillStyle = ['#ff4a6a', '#4ab0ff', '#ffd84a', '#7cf06a', '#ff8a3a'][k]; rr(g, x - 20, y - 8, 40, 14, 5); g.fill(); g.fillStyle = 'rgba(200,230,255,0.8)'; g.fillRect(x - 8, y - 6, 14, 5);
      g.fillStyle = dir > 0 ? 'rgba(255,250,200,0.9)' : 'rgba(255,60,60,0.9)'; g.fillRect(dir > 0 ? x + 18 : x - 21, y - 4, 3, 4); if (dir > 0) { g.fillStyle = 'rgba(255,236,140,0.2)'; g.beginPath(); g.moveTo(x + 20, y - 3); g.lineTo(x + 70, y - 12); g.lineTo(x + 70, y + 8); g.closePath(); g.fill(); } }
    g.restore();
  }
  function townCentre(g, t) {
    const x0 = BX + C, y0 = BY + C, W = C * 6;
    // grass, a winding road, little houses, trees, a pond
    if (L.city) cityBack(g, t, x0, y0, W); else {
    const gg = g.createLinearGradient(0, y0, 0, y0 + W); gg.addColorStop(0, '#8ad86a'); gg.addColorStop(1, '#5ab84a'); g.fillStyle = gg; g.fillRect(x0, y0, W, W);
    g.fillStyle = 'rgba(255,255,255,0.08)'; for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(x0 + (k * 97) % W, y0 + (k * 61) % W, 3, 0, 7); g.fill(); }
    g.save(); g.strokeStyle = '#6a6a78'; g.lineWidth = 30; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 + 20, y0 + 400); g.bezierCurveTo(x0 + 160, y0 + 330, x0 + 300, y0 + 470, x0 + 460, y0 + 380); g.stroke();
    g.strokeStyle = '#ffe680'; g.lineWidth = 3; g.setLineDash([14, 12]); g.stroke(); g.restore();
    g.fillStyle = '#5ab8e8'; g.beginPath(); g.ellipse(x0 + 400, y0 + 90, 52, 26, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(x0 + 386, y0 + 82, 20, 6, 0, 0, 7); g.fill();
    const house = (x, y, wc, rc) => { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x - 15, y + 2, 34, 6); g.fillStyle = wc; g.fillRect(x - 16, y - 22, 32, 24); g.fillStyle = rc; g.beginPath(); g.moveTo(x - 20, y - 20); g.lineTo(x, y - 38); g.lineTo(x + 20, y - 20); g.fill(); g.fillStyle = '#5a3a20'; g.fillRect(x - 4, y - 12, 8, 14); g.fillStyle = '#bfe8ff'; g.fillRect(x + 6, y - 16, 7, 7); g.fillRect(x - 13, y - 16, 7, 7); };
    const tree = (x, y, s) => { g.fillStyle = '#7a4a22'; g.fillRect(x - 3, y - 10 * s, 6, 12 * s); g.fillStyle = '#3a9a3a'; g.beginPath(); g.arc(x, y - 18 * s, 12 * s, 0, 7); g.fill(); g.fillStyle = '#5ac04a'; g.beginPath(); g.arc(x - 3 * s, y - 21 * s, 6 * s, 0, 7); g.fill(); };
    [[x0 + 50, y0 + 470, '#fff0d8', '#e85a4a'], [x0 + 110, y0 + 455, '#d8f0ff', '#4a7ae8'], [x0 + 380, y0 + 470, '#ffe0f0', '#c84a9a'], [x0 + 440, y0 + 455, '#fff8c8', '#3aa85a']].forEach(([x, y, a, b]) => house(x, y, a, b));
    [[x0 + 30, y0 + 70, 1], [x0 + 460, y0 + 170, 0.9], [x0 + 25, y0 + 300, 0.8], [x0 + 455, y0 + 300, 1], [x0 + 330, y0 + 60, 0.8]].forEach(([x, y, s]) => tree(x, y, s));
    }
    // title
    g.save(); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 8; g.fillStyle = 'rgba(255,255,255,0.92)'; rr(g, x0 + 110, y0 + 18, 260, 56, 18); g.fill(); g.restore();
    if (L.city) { g.save(); g.shadowColor = '#ff3af0'; g.shadowBlur = 14; T(g, '🌃 NEON CITY', x0 + 240, y0 + 56, 30, '#ff4ad8', 'center', '900'); g.restore(); }
    else T(g, '🏡 LIFE LANE', x0 + 240, y0 + 56, 30, '#e8563a', 'center', '900');
    if (L.city && L.hot >= 0) { g.fillStyle = 'rgba(14,10,36,0.78)'; rr(g, x0 + 130, y0 + 344, 220, 30, 12); g.fill(); T(g, `🔥 Hot: ${GROUPS[L.hot].name} (rent ×2)`, x0 + 240, y0 + 365, 14, GROUPS[L.hot].col, 'center'); }
    T(g, L.roundLabel || '', x0 + 240, y0 + 98, 18, boom() ? '#ff3a3a' : L.city ? '#c8c0ff' : '#1e2250', 'center');
    // the park pot
    const pot = L.pot; g.fillStyle = 'rgba(14,10,36,0.78)'; rr(g, x0 + 150, y0 + 112, 180, 40, 14); g.fill(); emo(g, '🌳', x0 + 172, y0 + 132, 22); T(g, `Park pot: ${pot} 🪙`, x0 + 192, y0 + 138, 16, '#ffe680');
    // event card
    const E = L.ui.card;
    if (E && E.t < 4.5) {
      const k = Math.min(1, E.t / 0.35), sx = Math.abs(Math.cos((1 - k) * Math.PI / 2)), fade = E.t > 4 ? 1 - (E.t - 4) / 0.5 : 1;
      g.save(); g.globalAlpha = fade; g.translate(x0 + 240, y0 + 260); g.scale(Math.max(0.05, k), 1); g.rotate(Math.sin(E.t * 2) * 0.02 * sx);
      g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 16; g.fillStyle = '#fffaf0'; rr(g, -150, -92, 300, 184, 18); g.fill(); g.shadowBlur = 0;
      g.strokeStyle = E.col; g.lineWidth = 6; rr(g, -150, -92, 300, 184, 18); g.stroke(); g.fillStyle = E.col; rr(g, -150, -92, 300, 34, 16); g.fill();
      T(g, E.title, 0, -68, 17, '#1e2250', 'center', '900');
      const bob = Math.sin(E.t * 5) * 4; emo(g, E.icon, 0, -14 + bob, 46);
      TG.wrap(g, E.text, 0, 40, 270, 18, 14, '#3a2a4a', 'center');
      g.restore();
    } else {
      // standings
      const ord = L.P.map(Q => Q.i).sort((a, b) => worth(b) - worth(a));
      g.fillStyle = 'rgba(14,10,36,0.78)'; rr(g, x0 + 110, y0 + 172, 260, 166, 16); g.fill();
      T(g, '💎 Richest lives', x0 + 240, y0 + 198, 16, '#ffe680', 'center');
      ord.forEach((j, k) => { const Q = L.P[j], y = y0 + 226 + k * 28; T(g, `${k + 1}.`, x0 + 128, y, 15, '#fff'); g.fillStyle = Q.color; g.beginPath(); g.arc(x0 + 160, y - 5, 8, 0, 7); g.fill(); T(g, Q.name, x0 + 176, y, 15, '#fff'); T(g, `${worth(j)}`, x0 + 352, y, 15, '#ffe680', 'right'); });
    }
  }
  function drawCell(g, k, t) {
    const { c, r } = cellRC(k), x = BX + c * C, y = BY + r * C, s = SQ[k], cx = x + C / 2, cy = y + C / 2;
    const corner = k % 7 === 0;
    const CT = L.city;
    if (CT) { const cg = g.createLinearGradient(0, y, 0, y + C); cg.addColorStop(0, '#2a2458'); cg.addColorStop(1, '#151232'); g.fillStyle = cg; } else g.fillStyle = s.k === 'prop' ? '#fffaf0' : Char.shade(KIND[s.k].col, 0.55);
    g.fillRect(x, y, C, C);
    if (CT && s.k !== 'prop') { g.save(); g.shadowColor = KIND[s.k].col; g.shadowBlur = 10; g.strokeStyle = KIND[s.k].col; g.lineWidth = 2.5; rr(g, x + 5, y + 5, C - 10, C - 10, 10); g.stroke(); g.restore(); }
    if (CT && s.k === 'prop' && L.hot === s.g) { g.save(); g.globalAlpha = 0.25 + 0.15 * Math.sin(t * 6 + k); g.fillStyle = '#ff6a1a'; g.fillRect(x, y, C, C); g.restore(); emo(g, '🔥', x + 12, y + C - 28, 12); }
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y, C, 5);
    if (s.k === 'prop') {
      const G = GROUPS[s.g], o = L.own[k];
      g.fillStyle = G.col; g.fillRect(x, y, C, 16); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x, y, C, 4);
      emo(g, s.icon, cx, cy + 2, 26);
      g.font = 'bold 10px Arial'; let nm = s.name; while (g.measureText(nm).width > C - 6) nm = nm.slice(0, -1);
      T(g, nm, cx, y + 12, 10, CT ? '#10102a' : '#1e2250', 'center');
      if (o >= 0) { const Q = L.P[o]; g.strokeStyle = Q.color; g.lineWidth = 5; g.strokeRect(x + 3, y + 3, C - 6, C - 6); g.fillStyle = Q.color; rr(g, x + 6, y + C - 22, C - 12, 17, 7); g.fill();
        T(g, `rent ${rent(k)}`, cx, y + C - 9, 11, '#fff', 'center');
        if (L.lvl[k]) emo(g, L.lvl[k] === 2 ? '🏨' : '🏠', x + C - 14, y + 30, 16);
        if (fullSet(o, s.g)) emo(g, '⭐', x + 13, y + 30, 13); }
      else T(g, `🪙${s.price}`, cx, y + C - 8, 13, CT ? '#ffe680' : '#3a2a4a', 'center');
    } else {
      const K = KIND[s.k];
      if (s.k === 'jail') { g.fillStyle = '#5a6478'; g.fillRect(x + 8, y + 22, C - 16, C - 30); g.strokeStyle = '#2a3040'; g.lineWidth = 4; for (let q = 0; q < 5; q++) { g.beginPath(); g.moveTo(x + 14 + q * 13, y + 22); g.lineTo(x + 14 + q * 13, y + C - 8); g.stroke(); } T(g, 'PRISON', cx, y + 16, 12, '#1e2250', 'center', '900'); return; }
      const bob = corner ? Math.sin(t * 2 + k) * 2 : 0;
      emo(g, K.icon, cx, cy - 4 + bob, corner ? 34 : 26);
      g.font = 'bold 10px Arial'; T(g, K.name, cx, y + C - 8, corner ? 12 : 10, CT ? K.col : '#1e2250', 'center', '900');
      if (s.k === 'park' && L.pot) T(g, `${L.pot}🪙`, cx, y + 16, 12, '#7a4a10', 'center');
      if (s.k === 'pay') { g.strokeStyle = '#2a8a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + C - 10, y + 12); g.lineTo(x + 14, y + 12); g.lineTo(x + 22, y + 6); g.moveTo(x + 14, y + 12); g.lineTo(x + 22, y + 18); g.stroke(); }
    }
    g.strokeStyle = CT ? 'rgba(160,120,255,0.4)' : 'rgba(30,34,80,0.35)'; g.lineWidth = 1.5; g.strokeRect(x + 0.5, y + 0.5, C - 1, C - 1);
  }
  function drawBoard(g, t) {
    if (L.city) { const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, '#0c0820'); bg.addColorStop(1, '#2a0e3a'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
      for (let k = 0; k < 24; k++) { const x = k * 56, h = 120 + (k * 73) % 200; g.fillStyle = 'rgba(80,40,140,0.35)'; g.fillRect(x, 720 - h, 50, h); for (let w = 720 - h + 10; w < 712; w += 18) if ((k * 7 + w) % 5 > 1) { g.fillStyle = 'rgba(255,210,120,0.18)'; g.fillRect(x + 8, w, 8, 8); g.fillRect(x + 30, w, 8, 8); } } }
    else TG.table(g);
    const W = C * 8;
    g.fillStyle = 'rgba(0,0,0,0.4)'; rr(g, BX - 6, BY + 8, W + 22, W + 16, 14); g.fill();
    if (L.city) { g.save(); g.shadowColor = `hsl(${(t * 50) % 360},100%,60%)`; g.shadowBlur = 26; g.fillStyle = '#100c28'; rr(g, BX - 14, BY - 14, W + 28, W + 28, 18); g.fill(); g.restore(); }
    g.fillStyle = L.city ? '#1a1440' : '#2a3a6a'; rr(g, BX - 12, BY - 12, W + 24, W + 24, 16); g.fill(); g.strokeStyle = L.city ? '#ff4ad8' : '#141a3a'; g.lineWidth = 4; g.stroke();
    townCentre(g, t);
    for (let k = 0; k < N; k++) drawCell(g, k, t);
    if (L.ui.train) { const Tn = L.ui.train; Tn.t += 1 / 60; if (Tn.t > 0.9) L.ui.train = null; else { const k2 = Tn.t / 0.9, x = Tn.from.x + (Tn.to.x - Tn.from.x) * k2, y = Tn.from.y + (Tn.to.y - Tn.from.y) * k2 - Math.sin(k2 * Math.PI) * 120;
        g.save(); g.translate(x, y); g.fillStyle = '#c8d0e0'; rr(g, -34, -14, 68, 28, 10); g.fill(); g.fillStyle = '#4ab0ff'; g.fillRect(-34, 2, 68, 6); g.fillStyle = '#1a2a4a'; for (let q = 0; q < 4; q++) g.fillRect(-28 + q * 15, -9, 11, 9); g.restore(); } }
    if (L.ui.fire) { const F = L.ui.fire; F.t += 1 / 60; if (F.t > 2) L.ui.fire = null; else for (let q = 0; q < 6; q++) { const cx = BX + C * (1.6 + q * 0.95), cy = BY + C * (2.2 + (q % 2) * 0.8), r = F.t * 90 * (0.7 + (q % 3) * 0.2); g.save(); g.globalAlpha = Math.max(0, 1 - F.t / 2); for (let a = 0; a < 14; a++) { const an = a * Math.PI / 7; g.fillStyle = `hsl(${q * 60 + a * 10},100%,65%)`; g.beginPath(); g.arc(cx + Math.cos(an) * r, cy + Math.sin(an) * r + F.t * 20, 3, 0, 7); g.fill(); } g.restore(); } }
  }
  function draw(g) {
    const t = L.t;
    drawBoard(g, t);
    const list = L.P.map((Q, j) => ({ j, d: L.disp[j] })).sort((a, b) => a.d.y - b.d.y);
    list.forEach(o => { const Q = L.P[o.j]; TG.chip(g, o.d.x, o.d.y, 17, Q, Q.color, t, { lift: o.d.lift || 0, cur: L.cur === o.j && L.phase === 'play', arrow: L.cur === o.j && L.phase === 'play', shield: Q.ins > 0, lock: !!Q.jail, mood: Q.jail ? 'sad' : 'happy' }); });
    L.ui.pops.forEach(p => { const a = Math.min(1, (1.4 - p.t) * 3); g.save(); g.globalAlpha = a; g.font = 'bold 20px Arial'; g.lineWidth = 4; g.strokeStyle = 'rgba(14,10,36,0.9)'; g.textAlign = 'center'; g.strokeText(p.txt, p.x, p.y - p.t * 36); T(g, p.txt, p.x, p.y - p.t * 36, 20, p.col, 'center'); g.restore(); });
    const pos = [[16, 14], [984, 14], [984, 586], [16, 586]];
    L.P.forEach((Q, j) => { const J = JOBS[Q.job], props = L.own.filter(o => o === j).length;
      TG.card(g, L, j, pos[j][0], pos[j][1], Q.color, `🪙 ${Q.cash}   🏠 ${props}   💎 ${worth(j)}`, `${J.icon} ${J.name}${Q.ins > 0 ? ` · 🛡️ ${Q.ins}y` : ''}${Q.jail ? ' · 🔒 prison' : ''}${Q.skip ? ' · 🛏️ resting' : ''}`, {}); });
    TG.choicePanel(g, L, 16, 148, 280, 426, j => L.P[j].color, (g2, x, y) => {
      if (L.ui.dice2) { TG.die(g2, x + 40, y + 24, { v: L.ui.dice2[0] }, 40); TG.die(g2, x + 90, y + 24, { v: L.ui.dice2[1] }, 40); T(g2, `= ${L.ui.dice2[0] + L.ui.dice2[1]}`, x + 120, y + 32, 22, '#fff'); return y + 52; }
      return y; });
    if (L.city) TG.logPanel(g, L, 984, 148, 280, 426, 'Neon City', '🏷️ buy, upgrade, collect rent · 🚇 metro jumps across town · 🦹 heists: rob a rival (1–2 = busted) · 🪙 crypto: 6 = ×5 · 🔥 hot district = rent ×2 · 🏙️ city cards');
    else TG.logPanel(g, L, 984, 148, 280, 426, 'How it works', '🏷️ buy shops, upgrade your own · ⚔️ haggle rent or brawl rivals in VS duels · ⚠️ accidents: 🛡️ insurance covers them · 💼 jobs have perks · 🎮 minigames pay prizes · richest life wins!');
    if (L.ui.roll) { const q = L.P[L.ui.roll.pi], c = cellXY(q.pos); TG.rollBlock(g, L, c.x, c.y); }
    TG.overlays(g, L, j => L.P[j].color, j => `💎 ${worth(j)}`, `Shops bought: ${L.stats.bought} · Accidents: ${L.stats.acc} (🛡️ ${L.stats.covered} covered) · Duels: ${L.stats.brawls + L.stats.haggles} · Jailed: ${L.stats.jailed}`, 'Life Lane');
  }

  const Mod = { start, update, draw, S: null };
  return Object.assign(Mod, { get L() { return L; }, cellXY, get SQ() { return SQ; }, worth: i => worth(i) });
})();

(() => {
  BD.MAPS.lifecity = { name: 'Life Lane: Neon City', icon: '🌃', blurb: 'Big-city Life Lane: metro rides, heists, crypto, city cards and a hot district every year', theme: {}, setup() {} };
  BD.MAPS.lifelane = { name: 'Life Lane', icon: '🏡', blurb: 'Buy shops, pick a job, dodge accidents (get insured!), duel rivals — the richest life wins', theme: {}, setup() {} };
  TG.mods = TG.mods || {}; TG.mods.lifelane = LifeLane;
  TG.mods.lifecity = { start: (players, opts = {}) => LifeLane.start(players, Object.assign({}, opts, { neonCity: true })) };
})();
