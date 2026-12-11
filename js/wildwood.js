'use strict';
// 🌴 WILDWOOD EXPEDITION — an adventure race along one winding trail, from the Jungle Gate to the Sun Temple.
//  • Six lands in a row: Jungle → Crocodile River → Spider Ravine → Mist Swamp → Ember Volcano → Sun Temple.
//  • Roll and walk the trail. First explorer to reach the temple wins.
//  • 🥁 OMEN spaces: draw a creature card and PLACE its token on the trail in front of a rival.
//    The creatures live on the board and act at the end of every round: a stampeding herd charges back down
//    the trail, a shadow cat hunts the nearest explorer, monkeys steal your gear, webs and vines block the way…
//  • Road hazards: rickety bridges, whirlpools, quicksand, spore clouds, lava vents, boulder traps, dart walls.
//    Lucky spots too: vine swings, geysers, secret passages, supply caches.
//  • Gear (hold 2): 🧭 Compass (+3 to a roll) · 🔥 Torch (scares off a creature) · 🗡️ Machete (cuts webs & vines) · 🪢 Rope (saves you from bridges & quicksand).
//  • ⛺ Camps start every land: creatures can't touch you there.
//  • Land on a rival: you may DUEL them. Winner sends the loser back 4.
const Wildwood = (() => {
  const N = 70, ROWS = [652, 548, 444, 340, 236, 132], XL = 360, XR = 920, LANDS = ['Jungle Gate', 'Crocodile River', 'Spider Ravine', 'Mist Swamp', 'Ember Volcano', 'Sun Temple'];
  const SHORT = ['Jungle', 'River', 'Ravine', 'Swamp', 'Volcano', 'Temple'];
  const LAND_COL = [['#2f7a3a', '#4a9a44'], ['#2a6a7a', '#3a8a8a'], ['#5a4a6a', '#7a6a7a'], ['#2a5a50', '#3f7060'], ['#6a3020', '#8a4a2a'], ['#8a6a2a', '#b08a3a']];
  const STONE = ['#c8b080', '#b8c8b0', '#a8a0b0', '#a0b098', '#b89070', '#e8d098'];
  const GEAR = {
    compass: { icon: '🧭', name: 'Compass', desc: 'Play before you roll: +3 spaces.' },
    torch: { icon: '🔥', name: 'Torch', desc: 'Kept until needed: scares off the next creature that would hit you.' },
    machete: { icon: '🗡️', name: 'Machete', desc: 'Kept until needed: cuts through the next web or vines in your way.' },
    rope: { icon: '🪢', name: 'Rope', desc: 'Kept until needed: saves you from a snapping bridge or quicksand.' },
  };
  const GEAR_IDS = Object.keys(GEAR);
  const SPACE = {
    camp: { icon: '⛺', name: 'Camp', desc: 'Safe from creatures. A fresh camp gives you gear.' },
    cache: { icon: '🎒', name: 'Supply cache', desc: 'Grab a piece of gear.' },
    omen: { icon: '🥁', name: 'Omen', desc: 'Draw a creature card and place it in front of a rival!' },
    vine: { icon: '🌿', name: 'Vine swing', desc: 'Swing ahead 4 spaces.' },
    fog: { icon: '🌫️', name: 'Lost in the fog', desc: 'Wander 2 spaces back or forward.' },
    bridge: { icon: '🌉', name: 'Rickety bridge', desc: 'Roll: 1–2 the planks snap and you fall back to camp (a rope saves you).' },
    whirl: { icon: '🌀', name: 'Whirlpool', desc: 'Spun back 3 spaces.' },
    web: { icon: '🕸️', name: 'Sticky web', desc: 'Stuck: lose your next turn (a machete cuts you free).' },
    rock: { icon: '⛰️', name: 'Rockslide', desc: 'Back 3 spaces.' },
    quick: { icon: '🟤', name: 'Quicksand', desc: 'Sinking: lose your next turn (a rope pulls you out).' },
    spore: { icon: '🍄', name: 'Spore cloud', desc: 'Sleepy: your next roll is halved.' },
    lava: { icon: '🌋', name: 'Lava vent', desc: 'Scorched: back 4 spaces.' },
    geyser: { icon: '💨', name: 'Steam geyser', desc: 'Blasted ahead 4 spaces!' },
    boulder: { icon: '🪨', name: 'Boulder trap', desc: 'RUN! Back 5 spaces.' },
    darts: { icon: '🎯', name: 'Dart wall', desc: 'Drop a piece of gear (or back 2 if you have none).' },
    passage: { icon: '🗝️', name: 'Secret passage', desc: 'Slip ahead 5 spaces.' },
    path: { icon: '', name: 'Trail', desc: '' },
    finish: { icon: '🏆', name: 'Sun Temple', desc: 'The goal!' },
  };
  const LAND_SPECIALS = [['vine', 'omen', 'cache', 'fog', 'omen'], ['bridge', 'omen', 'whirl', 'cache', 'omen'], ['web', 'omen', 'rock', 'bridge', 'omen'], ['quick', 'omen', 'spore', 'vine', 'omen'], ['lava', 'omen', 'geyser', 'cache', 'omen'], ['boulder', 'omen', 'darts', 'passage', 'omen']];
  const BEAST = {
    herd: { icon: '🦬', name: 'Thunder Herd', life: 3, off: 5, desc: 'Charges 7 spaces back down the trail every round, trampling everyone it passes (back 3).' },
    cat: { icon: '🐆', name: 'Shadow Cat', life: 4, off: 6, desc: 'Prowls 4 spaces towards the nearest explorer each round. Caught = back 5.' },
    monkeys: { icon: '🐒', name: 'Monkey Gang', life: 4, off: 4, desc: 'Hop 3 towards the nearest explorer each round and steal their gear (no gear = back 2).' },
    web: { icon: '🕷️', name: 'Giant Spider', life: 5, off: 3, desc: 'Spins a web on its space: anyone walking in is stuck and loses a turn.' },
    vines: { icon: '🌱', name: 'Strangler Vines', life: 4, off: 2, desc: 'A living wall: walkers stop dead and need a 4+ to break free.' },
    swarm: { icon: '🦟', name: 'Mosquito Swarm', life: 3, off: 0, desc: 'Buzzes after the leader every round: their next roll is −2.' },
    croc: { icon: '🐊', name: 'Mud Croc', life: 5, off: 3, desc: 'Patrols back and forth. Stop on it (or get snapped) = back 4.' },
    quake: { icon: '💥', name: 'Earthquake', instant: true, desc: 'The ground shakes: every explorer outside a camp stumbles 2 spaces one way or the other.' },
    flood: { icon: '🌊', name: 'Flash Flood', instant: true, desc: 'Everyone (but you) in the leader\'s land is washed back to that land\'s camp.' },
  };
  const BEAST_IDS = Object.keys(BEAST), ANIMAL = new Set(['herd', 'cat', 'monkeys', 'croc']);
  let L = null;
  const wait = ms => TG.wait(L, ms), banner = (a, b, ms) => TG.banner(L, a, b, ms), choose = (pi, t, o, b) => TG.choose(L, pi, t, o, b), log = s => TG.log(L, s);

  // ---------------------------------------------------------------- the trail (one fixed, hand-shaped route)
  const SP = (() => {
    const pts = [];
    ROWS.forEach((y0, r) => {
      const ltr = r % 2 === 0, yw = x => y0 + Math.sin(x * 0.013 + r * 1.7) * 10;
      for (let k = 0; k <= 140; k++) { const x = ltr ? XL - 20 + k * (XR - XL + 20) / 140 : XR - k * (XR - XL) / 140; pts.push({ x, y: yw(x), r }); }
      if (r < ROWS.length - 1) { const y1 = ROWS[r + 1], cy = (yw(ltr ? XR : XL) + y1 + Math.sin((ltr ? XR : XL) * 0.013 + (r + 1) * 1.7) * 10) / 2, rad = (yw(ltr ? XR : XL) - y1) / 2, cx = ltr ? XR : XL;
        for (let k = 1; k < 30; k++) { const a = Math.PI / 2 - k / 30 * Math.PI; pts.push({ x: cx + (ltr ? 1 : -1) * Math.cos(a) * rad * 0.75, y: cy + Math.sin(a) * rad, r: k < 15 ? r : r + 1 }); } }
    });
    // the last stretch: up the temple stairs
    const e = pts[pts.length - 1]; for (let k = 1; k <= 30; k++) { const u = k / 30; pts.push({ x: e.x + (640 - e.x) * u, y: e.y - 70 * Math.sin(u * Math.PI / 2), r: 5 }); }
    const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
    const tot = cum[cum.length - 1], out = []; let j = 0;
    for (let s = 0; s < N; s++) { const d = s / (N - 1) * tot; while (j < cum.length - 2 && cum[j + 1] < d) j++; const u = (d - cum[j]) / ((cum[j + 1] - cum[j]) || 1), a = pts[j], b = pts[j + 1]; out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, land: s === N - 1 ? 5 : a.r, type: 'path' }); }
    // make the lands strictly in order along the trail
    for (let s = 1; s < N; s++) if (out[s].land < out[s - 1].land) out[s].land = out[s - 1].land;
    out[0].type = 'camp'; out[N - 1].type = 'finish';
    for (let l = 0; l < 6; l++) { const idx = out.map((p, s) => s).filter(s => out[s].land === l && s !== N - 1); if (!idx.length) continue; if (l > 0) out[idx[0]].type = 'camp';
      [2, 4, 6, 8, 10].forEach((o, q) => { const s = idx[o]; if (s !== undefined && s < N - 2 && out[s].type === 'path') out[s].type = LAND_SPECIALS[l][q]; }); }
    out.pts = pts; return out;
  })();
  const campOf = land => SP.findIndex(p => p.land === land && p.type === 'camp');
  const beastAt = s => L.beasts.filter(b => b.pos === s);

  // ---------------------------------------------------------------- gear helpers
  const has = (P, id) => P.cards.includes(id);
  const spend = (P, id) => { P.cards.splice(P.cards.indexOf(id), 1); L.stats.gearUsed++; };
  async function giveGear(pi, why) {
    const P = L.P[pi], id = R.pick(GEAR_IDS);
    if (P.cards.length >= L.maxCards) { await banner(`🎒 Bag full!`, `${P.name} finds a ${GEAR[id].icon} ${GEAR[id].name} ${why} but has no room for it.`, 1300); return; }
    P.cards.push(id); L.stats.gear++; Sfx.pop && Sfx.pop(); await banner(`${GEAR[id].icon} ${GEAR[id].name}!`, `${P.name} finds it ${why}. ${GEAR[id].desc}`, 1500);
  }
  // an animal hits explorer pi: a torch scares it off instead
  async function torched(pi, b) {
    const P = L.P[pi]; if (!has(P, 'torch')) return false; spend(P, 'torch'); Sfx.whoosh && Sfx.whoosh();
    await banner('🔥 Torch!', `${P.name} waves a torch — the ${BEAST[b.k].name} flees!`, 1400); L.beasts = L.beasts.filter(o => o !== b); return true;
  }
  const safe = s => SP[s] && (SP[s].type === 'camp' || SP[s].type === 'finish');

  // ---------------------------------------------------------------- moving
  async function walk(pi, n) { // forward, one step at a time; webs and vines stop you
    const P = L.P[pi];
    for (let k = 0; k < n && !L.aborted; k++) {
      if (P.pos >= N - 1) break;
      P.pos++; Sfx.step && Sfx.step(); await wait(130);
      const blk = L.beasts.find(b => b.pos === P.pos && (b.k === 'web' || b.k === 'vines'));
      if (blk) {
        if (has(P, 'machete')) { spend(P, 'machete'); L.beasts = L.beasts.filter(o => o !== blk); Sfx.whoosh && Sfx.whoosh(); await banner('🗡️ Chop!', `${P.name} cuts straight through the ${blk.k === 'web' ? 'web' : 'vines'}!`, 1200); continue; }
        if (blk.k === 'web') { P.skip = true; L.stats.stuck++; await banner('🕸️ Caught in the web!', `${P.name} is stuck fast — they lose their next turn.`, 1500); }
        else { P.tangled = true; L.stats.stuck++; await banner('🌱 The vines grab!', `${P.name} is tangled — next turn they need a 4+ to break free.`, 1500); }
        return 'stopped';
      }
    }
    return 'ok';
  }
  async function back(pi, n) { const P = L.P[pi]; for (let k = 0; k < n && P.pos > 0 && !L.aborted; k++) { P.pos--; await wait(70); } }
  async function jump(pi, to, ms = 600) { // slide straight there (swings, falls, floods)
    to = clamp(to, 0, N - 1); const P = L.P[pi];
    if (!Settings.test && !L.aborted) { L.ui.ride = { pi, from: P.pos, to, t: 0, dur: ms / 1000 }; await wait(ms); L.ui.ride = null; }
    P.pos = to;
  }

  // what happens where you stop
  async function landOn(pi, depth = 0) {
    const P = L.P[pi], s = P.pos; if (s >= N - 1) return;
    // creatures on this space
    for (const b of beastAt(s).slice()) {
      if (safe(s)) break;
      if (b.k === 'herd' || b.k === 'cat' || b.k === 'croc') { if (await torched(pi, b)) continue; const d = b.k === 'cat' ? 5 : b.k === 'croc' ? 4 : 3; Sfx.bad && Sfx.bad(); MGH.shake && MGH.shake(6); L.stats.hits++;
        await banner(`${BEAST[b.k].icon} ${b.k === 'herd' ? 'Trampled!' : b.k === 'cat' ? 'Pounce!' : 'SNAP!'}`, `${P.name} walked right into the ${BEAST[b.k].name} — back ${d}!`, 1400); if (b.k === 'cat') L.beasts = L.beasts.filter(o => o !== b); await back(pi, d); return landOn(pi, depth + 1); }
      if (b.k === 'monkeys') await steal(pi, b);
      if (b.k === 'swarm') { P.swarmed = true; await banner('🦟 Bzzzz!', `${P.name} walks into the swarm — next roll −2.`, 1200); }
    }
    const T = SP[s].type;
    if (T === 'camp') { if (!(L.cool[s] > L.round)) { L.cool[s] = L.round + 4; await giveGear(pi, `at ${LANDS[SP[s].land]} camp`); } return; }
    if (T === 'cache') { if (!(L.cool[s] > L.round)) { L.cool[s] = L.round + 3; await giveGear(pi, 'in a supply cache'); } return; }
    if (T === 'omen') return omen(pi);
    if (T === 'vine' || T === 'geyser' || T === 'passage') { const d = T === 'passage' ? 5 : 4; Sfx.whoosh && Sfx.whoosh(); L.stats.lucky++; await banner(`${SPACE[T].icon} ${SPACE[T].name}!`, `${P.name} ${T === 'vine' ? 'swings' : T === 'geyser' ? 'is blasted' : 'slips'} ahead ${d} spaces.`, 1300); await jump(pi, s + d, 700); if (depth < 2) return landOn(pi, depth + 1); return; }
    if (T === 'fog') { const d = R.pick([-2, -1, 1, 2]); await banner('🌫️ Lost in the fog…', `${P.name} wanders ${Math.abs(d)} ${d < 0 ? 'back' : 'ahead'}.`, 1200); await jump(pi, s + d, 500); return; }
    if (T === 'bridge') {
      await banner('🌉 Rickety bridge!', `${P.name} tiptoes across… roll 3 or more to make it!`, 1100); const v = await TG.rollDie(L, pi);
      if (v >= 3) { await banner('😅 Made it!', `The planks creak but hold.`, 900); return; }
      if (has(P, 'rope')) { spend(P, 'rope'); await banner('🪢 Rope!', `The planks snap — but ${P.name}'s rope holds them!`, 1300); return; }
      Sfx.bad && Sfx.bad(); L.stats.hazards++; const c = campOf(SP[s].land); await banner('💥 SNAP!', `The bridge breaks! ${P.name} tumbles back to camp.`, 1400); await jump(pi, c, 800); return;
    }
    if (T === 'quick' || T === 'web') { const save = T === 'quick' ? 'rope' : 'machete'; if (has(P, save)) { spend(P, save); await banner(`${GEAR[save].icon} Saved!`, `${P.name} uses a ${GEAR[save].name} to escape the ${SPACE[T].name.toLowerCase()}.`, 1300); return; }
      P.skip = true; L.stats.hazards++; Sfx.bad && Sfx.bad(); await banner(`${SPACE[T].icon} ${SPACE[T].name}!`, `${P.name} is stuck — they lose their next turn.`, 1400); return; }
    if (T === 'spore') { P.sleepy = true; L.stats.hazards++; await banner('🍄 Spore cloud!', `${P.name} yawns… next roll is halved.`, 1300); return; }
    if (T === 'whirl' || T === 'rock' || T === 'lava' || T === 'boulder') { const d = { whirl: 3, rock: 3, lava: 4, boulder: 5 }[T]; L.stats.hazards++; Sfx.bad && Sfx.bad(); if (T === 'boulder' || T === 'rock') MGH.shake && MGH.shake(7);
      await banner(`${SPACE[T].icon} ${SPACE[T].name}!`, `${P.name} is pushed back ${d} spaces.`, 1300); await back(pi, d); if (depth < 2) return landOn(pi, depth + 1); return; }
    if (T === 'darts') { L.stats.hazards++; if (P.cards.length) { const c = R.pick(P.cards); P.cards.splice(P.cards.indexOf(c), 1); await banner('🎯 Dart wall!', `${P.name} dives for cover and drops their ${GEAR[c].icon} ${GEAR[c].name}.`, 1400); } else { await banner('🎯 Dart wall!', `${P.name} has nothing to drop — back 2!`, 1300); await back(pi, 2); } }
  }
  async function steal(pi, b) {
    const P = L.P[pi]; if (safe(P.pos)) return;
    if (await torched(pi, b)) return; L.stats.hits++;
    if (P.cards.length) { const c = R.pick(P.cards); P.cards.splice(P.cards.indexOf(c), 1); Sfx.bad && Sfx.bad(); await banner('🐒 Cheeky monkeys!', `They snatch ${P.name}'s ${GEAR[c].icon} ${GEAR[c].name} and run off giggling.`, 1500); }
    else { await banner('🐒 Monkey mayhem!', `${P.name} has no gear, so the monkeys shove them back 2.`, 1400); await back(pi, 2); }
  }

  // ---------------------------------------------------------------- omens: draw a creature and place it in front of a rival
  async function omen(pi) {
    const P = L.P[pi], k = R.pick(L.deck.length ? [L.deck.pop()] : BEAST_IDS); if (!L.deck.length) L.deck = R.shuffle(BEAST_IDS.concat(['herd', 'cat', 'vines', 'croc']));
    const B = BEAST[k]; L.stats.omens++; Sfx.drum ? Sfx.drum(0) : Sfx.thud && Sfx.thud();
    L.ui.omen = { k, t: 0 };
    await banner(`🥁 OMEN: ${B.icon} ${B.name}!`, B.desc, 2200);
    L.ui.omen = null;
    const rivals = L.P.filter(Q => Q.i !== pi && Q.pos < N - 1);
    if (B.instant) {
      if (k === 'quake') { MGH.shake && MGH.shake(12); Sfx.boom && Sfx.boom(); for (const Q of L.P) { if (safe(Q.pos) || Q.pos >= N - 1) continue; const d = R.pick([-2, 2]); Q.pos = clamp(Q.pos + d, 0, N - 2); } await banner('💥 The ground shakes!', 'Everyone outside a camp stumbles 2 spaces.', 1500); }
      else { const lead = rivals.slice().sort((a, b) => b.pos - a.pos)[0]; if (!lead) return; const land = SP[lead.pos].land, c = campOf(land); const hit = rivals.filter(Q => SP[Q.pos].land === land && !safe(Q.pos));
        Sfx.whoosh && Sfx.whoosh(false); await banner('🌊 FLASH FLOOD!', hit.length ? `${hit.map(Q => Q.name).join(' & ')} ${hit.length > 1 ? 'are' : 'is'} washed back to the ${LANDS[land]} camp!` : 'The water rushes by… nobody is caught.', 1700);
        for (const Q of hit) await jump(Q.i, c, 700); }
      return;
    }
    if (!rivals.length) return;
    const spotFor = Q => { let s = clamp(Q.pos + B.off, 1, N - 2); for (let t = 0; t < 6 && (safe(s) || L.beasts.some(b => b.pos === s)); t++) s = Math.min(N - 2, s + 1); return s; };
    const opts = rivals.map(Q => ({ label: `${B.icon} In front of ${Q.name} (space ${spotFor(Q) + 1})`, value: Q.i, desc: `${Q.name} is on space ${Q.pos + 1}, in the ${LANDS[SP[Q.pos].land]}.` }));
    const bot = () => rivals.slice().sort((a, b) => b.pos - a.pos)[0].i;
    const tgt = await choose(pi, `${P.name}: where do you place the ${B.icon} ${B.name}?`, opts, bot);
    if (L.aborted) return;
    const Q = L.P[tgt], s = k === 'swarm' ? Q.pos : spotFor(Q), b = { k, pos: s, life: B.life, by: pi, dir: 1, id: ++L.bid };
    L.beasts.push(b); L.bdisp[b.id] = { x: SP[s].x, y: SP[s].y - 120, a: 0 };
    Sfx.thud && Sfx.thud(); MGH.shake && MGH.shake(4); log(`${B.icon} ${P.name} places the ${B.name} on space ${s + 1}, ahead of ${Q.name}.`);
    await banner(`${B.icon} ${B.name} placed!`, `It lurks on space ${s + 1}, right in ${Q.name}'s path.`, 1400);
    if (k === 'swarm') Q.swarmed = true;
  }

  // ---------------------------------------------------------------- the wild stirs (creatures act after every round)
  const nearest = (s, range) => { let best = null, bd = 1e9; L.P.forEach(Q => { if (Q.pos >= N - 1 || safe(Q.pos)) return; const d = Math.abs(Q.pos - s); if (d <= range && d < bd) { bd = d; best = Q; } }); return best; };
  async function wildPhase() {
    if (!L.beasts.length) return;
    await banner('🌿 The wild stirs…', `${L.beasts.length} creature${L.beasts.length > 1 ? 's' : ''} on the trail.`, 1100);
    for (const b of L.beasts.slice()) {
      if (L.aborted || !L.beasts.includes(b)) continue;
      L.ui.act = b.id;
      if (b.k === 'herd') { Sfx.boom && Sfx.boom(); MGH.shake && MGH.shake(8);
        for (let k = 0; k < 7 && b.pos > 0; k++) { b.pos--; await wait(110);
          for (const Q of L.P.filter(Q => Q.pos === b.pos && !safe(Q.pos) && Q.pos < N - 1)) { if (await torched(Q.i, b)) break; L.stats.hits++; await banner('🦬 STAMPEDE!', `The herd thunders over ${Q.name} — back 3!`, 1200); await back(Q.i, 3); }
          if (!L.beasts.includes(b)) break; } }
      else if (b.k === 'cat' || b.k === 'monkeys') { const steps = b.k === 'cat' ? 4 : 3, Q = nearest(b.pos, 12);
        if (Q) { for (let k = 0; k < steps && b.pos !== Q.pos; k++) { b.pos += Math.sign(Q.pos - b.pos); await wait(150); }
          if (b.pos === Q.pos) { if (b.k === 'cat') { if (!(await torched(Q.i, b))) { L.stats.hits++; Sfx.bad && Sfx.bad(); await banner('🐆 POUNCE!', `The Shadow Cat catches ${Q.name} — back 5!`, 1400); L.beasts = L.beasts.filter(o => o !== b); await back(Q.i, 5); } }
            else await steal(Q.i, b); } } }
      else if (b.k === 'croc') { const to = clamp(b.pos + b.dir * 2, 1, N - 2); b.dir *= -1; while (b.pos !== to) { b.pos += Math.sign(to - b.pos); await wait(150); }
        for (const Q of L.P.filter(Q => Q.pos === b.pos && !safe(Q.pos))) { if (await torched(Q.i, b)) break; L.stats.hits++; await banner('🐊 SNAP!', `The croc lunges at ${Q.name} — back 4!`, 1300); await back(Q.i, 4); } }
      else if (b.k === 'swarm') { const lead = L.P.filter(Q => Q.pos < N - 1).sort((a, c) => c.pos - a.pos)[0]; if (lead) { b.pos = lead.pos; await wait(400); lead.swarmed = true; log(`🦟 The swarm buzzes after ${lead.name}.`); } }
      if (L.beasts.includes(b) && --b.life <= 0) { L.beasts = L.beasts.filter(o => o !== b); log(`${BEAST[b.k].icon} The ${BEAST[b.k].name} wanders off into the wild.`); }
      L.ui.act = null; await wait(200);
    }
  }

  // ---------------------------------------------------------------- duels
  async function offerDuel(pi) {
    const P = L.P[pi]; if (safe(P.pos) || P.pos >= N - 1 || L.aborted) return;
    const near = L.P.filter(Q => Q.i !== pi && Q.pos === P.pos); if (!near.length) return;
    const opts = [{ label: '🤝 No duel — carry on', value: -1 }].concat(near.map(Q => ({ label: `⚔️ Duel ${Q.name}`, value: Q.i, desc: `Win the 1-on-1 minigame and ${Q.name} is knocked back 4. Lose and YOU go back 4.` })));
    const o = await choose(pi, `⚔️ ${P.name}, you've caught up with ${near.map(Q => Q.name).join(' & ')}. Duel?`, opts, () => Math.random() < 0.35 ? near[0].i : -1);
    if (L.aborted || o < 0) return;
    const D = L.P[o]; L.stats.duels++;
    await banner('⚔️ DUEL! ⚔️', `${P.name} vs ${D.name} — the loser is knocked back 4!`, 1800);
    const w = await TG.duel(L, pi, o); if (L.aborted) return;
    if (w < 0) { await banner('A draw!', 'Both explorers shake hands and walk on.', 1300); return; }
    const lose = w === pi ? o : pi; await banner(`🏆 ${L.P[w].name} wins the duel!`, `${L.P[lose].name} is knocked back 4.`, 1700); await back(lose, 4);
  }

  // ---------------------------------------------------------------- a turn
  async function turn(pi) {
    const P = L.P[pi]; L.cur = pi; L.stats.turns++;
    if (P.pos >= N - 1) return;
    if (P.skip) { P.skip = false; await banner(`⏳ ${P.name} is stuck`, 'Turn skipped!', 1200); return; }
    let bonus = 0;
    if (has(P, 'compass')) {
      const c = await choose(pi, `${P.name}: use your 🧭 Compass (+3)?`, [{ label: '🎲 Just roll', value: 'roll' }, { label: '🧭 Use Compass: +3', value: 'compass', desc: GEAR.compass.desc }], () => (N - 1 - P.pos > 8 || Math.random() < 0.5 ? 'compass' : 'roll'));
      if (L.aborted) return; if (c === 'compass') { spend(P, 'compass'); bonus = 3; await banner('🧭 Compass!', `${P.name} finds a shortcut: +3.`, 1000); }
    }
    let v = await TG.rollDie(L, pi); if (L.aborted) return;
    if (P.tangled) { if (v < 4 && !has(P, 'machete')) { await banner('🌱 Still tangled…', `${P.name} rolled ${v} — needs a 4+. Stuck!`, 1300); return; } P.tangled = false; if (v < 4) { spend(P, 'machete'); await banner('🗡️ Chop!', `${P.name} hacks free of the vines.`, 1000); } else await banner('🌱 Free!', `${P.name} tears free of the vines.`, 900); L.beasts = L.beasts.filter(b => !(b.k === 'vines' && b.pos === P.pos)); }
    let n = v + bonus;
    if (P.swarmed) { P.swarmed = false; n = Math.max(1, n - 2); log(`🦟 ${P.name} is swatting mosquitoes: −2.`); }
    if (P.sleepy) { P.sleepy = false; n = Math.max(1, Math.ceil(n / 2)); log(`🍄 ${P.name} is sleepy: half speed.`); }
    log(`🎲 ${P.name} rolls ${v}${n !== v ? ` → moves ${n}` : ''}`);
    const r = await walk(pi, n);
    if (P.pos >= N - 1) { L.over = true; L.winner = pi; return; }
    if (r !== 'stopped') await landOn(pi);
    if (P.pos >= N - 1) { L.over = true; L.winner = pi; return; }
    await offerDuel(pi);
  }

  // ---------------------------------------------------------------- the game
  async function run() {
    const res = TG.resuming && TG.resuming();
    if (res) { await null; L.beasts = L.beasts || []; L.bdisp = {}; L.beasts.forEach(b => { L.bdisp[b.id] = { x: SP[b.pos].x, y: SP[b.pos].y, a: 1 }; }); L.P.forEach(Q => { Q.cards = (Q.cards || []).filter(c => GEAR[c]); }); L.disp = L.P.map(Q => ({ x: SP[Q.pos].x, y: SP[Q.pos].y })); await banner('▶ Expedition resumed', `Round ${L.round}`, 1400); }
    else if (!Settings.test && L.P.some(Q => Q.human)) {
      await banner('🌴 WILDWOOD EXPEDITION!', 'Race along the trail from the Jungle Gate to the Sun Temple. First one there wins!', 2800);
      await banner('🥁 Omens', 'Land on a drum to draw a creature and PLACE it in a rival\'s path. Creatures move after every round!', 3000);
      await banner('🎒 Gear', '🧭 +3 to a roll · 🔥 scares off a creature · 🗡️ cuts webs & vines · 🪢 saves you from bridges & quicksand. ⛺ Camps are safe.', 3200);
    }
    let rk = res ? L.resK : -1;
    while (!L.over && !L.aborted) {
      if (rk < 0) L.round++;
      const ord = L.turnOrder.slice();
      for (let k = Math.max(0, rk); k < ord.length; k++) { const pi = ord[k]; if (L.over || L.aborted) break; TG.cp(L, k); await turn(pi); }
      if (!L.over && !L.aborted) TG.cp(L, ord.length); rk = -1;
      if (!L.over && !L.aborted) await wildPhase();
      if (!L.over && !L.aborted && L.mgEvery && L.round % L.mgEvery === 0) {
        const place = await TG.minigame(L, 'the winner gets a piece of gear.');
        if (place) for (const Q of L.P) if (place[Q.i] === 1) await giveGear(Q.i, 'as a minigame prize');
      }
      if (L.round > 80) break;
    }
    if (L.aborted) return;
    if (L.winner < 0) L.winner = L.P.slice().sort((a, b) => b.pos - a.pos)[0].i;
    L.order = L.P.map(Q => Q.i).sort((a, b) => (b === L.winner) - (a === L.winner) || L.P[b].pos - L.P[a].pos);
    L.phase = 'end'; Sfx.star && Sfx.star(); TG.recordWin(L);
  }
  function start(players, opts = {}) {
    L = TG.make(players, opts, { beasts: [], bid: 0, deck: R.shuffle(BEAST_IDS.concat(['herd', 'cat', 'vines', 'croc'])), cool: {}, bdisp: {}, stats: { turns: 0, omens: 0, hits: 0, hazards: 0, lucky: 0, stuck: 0, gear: 0, gearUsed: 0, duels: 0 } });
    L.P.forEach(Q => { Q.pos = 0; Q.skip = false; Q.tangled = false; Q.swarmed = false; Q.sleepy = false; });
    L.disp = L.P.map(() => ({ x: SP[0].x, y: SP[0].y }));
    Mod.S = L; TG.current = Mod;
    if (!Settings.test) { Shell.go('table'); Music.back = 'board'; Music.play('board'); }
    L.done = run().catch(e => { console.error('wildwood', e); L.phase = 'end'; L.order = [0, 1, 2, 3]; L.winner = 0; });
    return L;
  }
  function spot(pi) {
    const P = L.P[pi], base = SP[P.pos], same = L.P.filter(Q => Q.pos === P.pos), k = same.indexOf(P), n = same.length;
    if (n <= 1) return { x: base.x, y: base.y + 4 };
    const a = k / n * Math.PI * 2 - Math.PI / 2; return { x: base.x + Math.cos(a) * 15, y: base.y + 4 + Math.sin(a) * 11 };
  }
  function update(dt) {
    const Rd = L.ui.ride;
    L.P.forEach((Q, j) => { const D = L.disp[j]; let s = spot(j);
      if (Rd && Rd.pi === j) { Rd.t += dt; const u = Math.min(1, Rd.t / Rd.dur), a = SP[Rd.from], b = SP[Rd.to]; s = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 70 }; D.x = s.x; D.y = s.y; D.lift = 0; return; }
      D.x += (s.x - D.x) * Math.min(1, dt * 14); D.y += (s.y - D.y) * Math.min(1, dt * 14); D.lift = Math.min(14, Math.hypot(s.x - D.x, s.y - D.y) * 0.5); });
    L.beasts.forEach(b => { const D = L.bdisp[b.id] || (L.bdisp[b.id] = { x: SP[b.pos].x, y: SP[b.pos].y, a: 0 }), s = SP[b.pos], same = L.beasts.filter(o => o.pos === b.pos), k = same.indexOf(b), ox = same.length > 1 ? (k - (same.length - 1) / 2) * 26 : 0;
      D.x += (s.x + ox - D.x) * Math.min(1, dt * 10); D.y += (s.y - 6 - D.y) * Math.min(1, dt * 10); D.a = Math.min(1, D.a + dt * 3); });
    if (L.ui.omen) L.ui.omen.t += dt;
    const far = L.P.reduce((a, Q) => (Q.pos > a.pos ? Q : a), L.P[0]), land = SP[Math.min(N - 1, far.pos)].land;
    if (L.landSeen === undefined) L.landSeen = land; else if (land > L.landSeen) { L.landSeen = land; L.ui.land = { l: land, t: 0, pi: far.i }; if (!Settings.test) { Sfx.tone(523, 0.16, 'triangle', 0.06); Sfx.tone(659, 0.16, 'triangle', 0.06, 0, 0.1); Sfx.tone(784, 0.3, 'triangle', 0.07, 0, 0.2); } }
  }

  // ---------------------------------------------------------------- drawing
  const rr = TG.rr, BAND = [600, 496, 392, 288, 184], MX0 = 306, MX1 = 974, MY0 = 12, MY1 = 708;
  let bake = null;
  function tree(g, x, y, s, col) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x + 4, y + 4, 14 * s, 5 * s, 0, 0, 7); g.fill(); g.fillStyle = '#5a3a1a'; g.fillRect(x - 3 * s, y - 22 * s, 6 * s, 24 * s);
    for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55; g.strokeStyle = col; g.lineWidth = 7 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - 22 * s); g.quadraticCurveTo(x + Math.cos(a) * 14 * s, y - 34 * s + Math.sin(a) * 6 * s, x + Math.cos(a) * 26 * s, y - 18 * s + Math.sin(a) * 4 * s + 8 * s); g.stroke(); } }
  function bush(g, x, y, s, col) { g.fillStyle = col; [[-8, 0, 10], [6, -2, 12], [0, -8, 10], [14, 3, 8]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); }); g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(x - 2 * s, y - 10 * s, 5 * s, 0, 7); g.fill(); }
  function rock(g, x, y, s, col) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x + 3, y + 6 * s, 14 * s, 4 * s, 0, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(x - 14 * s, y + 6 * s); g.lineTo(x - 10 * s, y - 8 * s); g.lineTo(x + 2 * s, y - 13 * s); g.lineTo(x + 13 * s, y - 4 * s); g.lineTo(x + 14 * s, y + 6 * s); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(x - 10 * s, y - 8 * s); g.lineTo(x + 2 * s, y - 13 * s); g.lineTo(x - 2 * s, y - 2 * s); g.closePath(); g.fill(); }
  function bakeMap() {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d');
    // the deep-forest table around the map
    const bg = g.createRadialGradient(640, 360, 200, 640, 360, 800); bg.addColorStop(0, '#1e3a24'); bg.addColorStop(1, '#0a160c'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
    for (let k = 0; k < 90; k++) { const x = MGH.hash(k) * 1280, y = MGH.hash(k + 40) * 720, a = MGH.hash(k + 80) * 6.28; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgba(${40 + (k % 3) * 20},${90 + (k % 4) * 20},50,0.35)`; g.beginPath(); g.ellipse(0, 0, 26, 9, 0, 0, 7); g.fill(); g.restore(); }
    // the map: six lands, bottom to top
    g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 24; g.fillStyle = '#3a2a14'; rr(g, MX0 - 10, MY0 - 6, MX1 - MX0 + 20, MY1 - MY0 + 12, 26); g.fill(); g.restore();
    g.save(); rr(g, MX0, MY0, MX1 - MX0, MY1 - MY0, 20); g.clip();
    const edges = [MY1, ...BAND, MY0];
    for (let l = 0; l < 6; l++) { const y0 = edges[l + 1], y1 = edges[l], gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, LAND_COL[l][1]); gr.addColorStop(1, LAND_COL[l][0]); g.fillStyle = gr; g.fillRect(MX0, y0 - 14, MX1 - MX0, y1 - y0 + 28); }
    // soft wavy borders between lands
    BAND.forEach((y, l) => { g.fillStyle = LAND_COL[l + 1][0]; g.beginPath(); g.moveTo(MX0, y); for (let x = MX0; x <= MX1; x += 20) g.lineTo(x, y + Math.sin(x * 0.04 + l) * 6); g.lineTo(MX1, y - 16); g.lineTo(MX0, y - 16); g.fill(); });
    // JUNGLE: palms, ferns and flowers
    for (let k = 0; k < 16; k++) { const x = MX0 + 20 + MGH.hash(k + 3) * (MX1 - MX0 - 40), y = 612 + MGH.hash(k + 9) * 90; if (Math.abs(y - 652) < 26 && x > XL - 40 && x < XR + 30) continue; if (k % 3) bush(g, x, y, 0.9, k % 2 ? '#3f8a34' : '#2f7a2a'); else tree(g, x, y, 0.9, '#3faa3a'); }
    for (let k = 0; k < 30; k++) { g.fillStyle = ['#ff6a8a', '#ffe14d', '#ff9a3a', '#ffffff'][k % 4]; g.beginPath(); g.arc(MX0 + MGH.hash(k + 11) * (MX1 - MX0), 606 + MGH.hash(k + 17) * 100, 2.5, 0, 7); g.fill(); }
    // RIVER: a wide river under the second trail, crossed at the right turn by a bridge
    g.fillStyle = '#2a7ab0'; g.beginPath(); g.moveTo(MX0, 590); for (let x = MX0; x <= MX1; x += 16) g.lineTo(x, 584 + Math.sin(x * 0.02) * 6); for (let x = MX1; x >= MX0; x -= 16) g.lineTo(x, 614 + Math.sin(x * 0.025 + 1) * 6); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(MX0, 590, MX1 - MX0, 4);
    for (let k = 0; k < 12; k++) { const x = MX0 + 30 + k * 55, y = 520 + MGH.hash(k) * 40; g.strokeStyle = '#5a8a3a'; g.lineWidth = 2; for (let q = 0; q < 4; q++) { g.beginPath(); g.moveTo(x + q * 4, y + 14); g.quadraticCurveTo(x + q * 4 + 3, y, x + q * 6, y - 8); g.stroke(); } }
    for (let k = 0; k < 8; k++) { g.fillStyle = '#4aa84a'; const x = MX0 + 60 + k * 80, y = 600 + (k % 2) * 6; g.beginPath(); g.arc(x, y, 7, 0.3, 6); g.lineTo(x, y); g.fill(); }
    // RAVINE: grey rocks, a dark crack (crossed by a rope bridge at the left turn)
    for (let k = 0; k < 14; k++) { const x = MX0 + 20 + MGH.hash(k + 30) * (MX1 - MX0 - 40), y = 405 + MGH.hash(k + 33) * 80; if (Math.abs(y - 444) < 22 && x > XL - 30 && x < XR + 30) continue; rock(g, x, y, 0.8 + MGH.hash(k) * 0.6, k % 2 ? '#7a7088' : '#8a8098'); }
    g.fillStyle = '#1a1422'; g.beginPath(); g.moveTo(MX0, 394); for (let x = MX0; x <= MX1; x += 14) g.lineTo(x, 390 + Math.sin(x * 0.07) * 4 + (x % 28 ? 3 : -3)); for (let x = MX1; x >= MX0; x -= 14) g.lineTo(x, 400 + Math.sin(x * 0.05) * 3); g.closePath(); g.fill();
    for (let k = 0; k < 8; k++) { const x = MX0 + 40 + k * 85, y = 420 + (k % 3) * 22; g.strokeStyle = 'rgba(240,240,255,0.4)'; g.lineWidth = 1; for (let q = 0; q < 5; q++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q * 1.26) * 10, y + Math.sin(q * 1.26) * 10); g.stroke(); } g.beginPath(); g.arc(x, y, 5, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 9, 0, 7); g.stroke(); }
    // SWAMP: murky pools, lily pads, gnarled roots
    for (let k = 0; k < 9; k++) { const x = MX0 + 40 + MGH.hash(k + 50) * (MX1 - MX0 - 80), y = 300 + MGH.hash(k + 52) * 76; if (Math.abs(y - 340) < 24 && x > XL - 30 && x < XR + 30) continue; g.fillStyle = 'rgba(30,70,60,0.8)'; g.beginPath(); g.ellipse(x, y, 34, 12, 0, 0, 7); g.fill(); g.fillStyle = '#5aa04a'; g.beginPath(); g.arc(x - 10, y - 2, 5, 0.3, 6); g.lineTo(x - 10, y - 2); g.fill(); }
    for (let k = 0; k < 7; k++) { const x = MX0 + 30 + k * 100, y = 300 + (k % 2) * 60; g.strokeStyle = '#3a2a1a'; g.lineWidth = 4; for (let q = -1; q <= 1; q++) { g.beginPath(); g.moveTo(x, y - 20); g.quadraticCurveTo(x + q * 10, y - 6, x + q * 16, y + 4); g.stroke(); } g.fillStyle = '#2a5a2a'; g.beginPath(); g.arc(x, y - 26, 13, 0, 7); g.fill(); }
    // VOLCANO: dark rock, lava streams, a big cone on the right
    for (let k = 0; k < 10; k++) { const x = MX0 + 20 + MGH.hash(k + 70) * (MX1 - MX0 - 40), y = 196 + MGH.hash(k + 72) * 80; if (Math.abs(y - 236) < 24 && x > XL - 30 && x < XR + 30) continue; rock(g, x, y, 0.9, '#4a2a22'); }
    for (let k = 0; k < 4; k++) { const x0 = MX0 + 80 + k * 170; g.strokeStyle = '#ff7a20'; g.lineWidth = 4; g.shadowColor = '#ff5a00'; g.shadowBlur = 8; g.beginPath(); g.moveTo(x0, 190); for (let y = 190; y < 286; y += 12) g.lineTo(x0 + Math.sin(y * 0.1 + k) * 8, y); g.stroke(); g.shadowBlur = 0; }
    g.fillStyle = '#3a1a12'; g.beginPath(); g.moveTo(MX1 - 160, 290); g.lineTo(MX1 - 70, 180); g.lineTo(MX1 - 40, 180); g.lineTo(MX1 + 20, 290); g.fill(); g.fillStyle = '#ff6a10'; g.beginPath(); g.ellipse(MX1 - 55, 182, 16, 5, 0, 0, 7); g.fill();
    // TEMPLE: golden ruins, pillars, the step-pyramid
    for (let k = 0; k < 8; k++) { const x = MX0 + 40 + k * 88; if (Math.abs(x - 640) < 120) continue; g.fillStyle = '#c8a050'; g.fillRect(x - 8, 92 + (k % 2) * 30, 16, 50); g.fillStyle = '#e8c870'; g.fillRect(x - 11, 88 + (k % 2) * 30, 22, 7); g.fillRect(x - 11, 140 + (k % 2) * 30, 22, 6); }
    for (let s = 0; s < 5; s++) { const w = 220 - s * 36, y = 92 - s * 14; g.fillStyle = s % 2 ? '#d8b060' : '#c09040'; g.fillRect(640 - w / 2, y, w, 15); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(640 - w / 2, y, w, 3); }
    g.fillStyle = '#5a3a10'; rr(g, 626, 22, 28, 22, 6); g.fill();
    // land names on little wooden signs
    const signY = [626, 522, 418, 314, 210, 106];
    LANDS.forEach((n, l) => { const x = 640 + (l % 2 ? 150 : -150), y = signY[l]; g.font = 'bold 13px Georgia'; const w = g.measureText(n).width + 20; g.fillStyle = '#5a3a1a'; g.fillRect(x - 2, y - 2, 4, 14); g.fillStyle = '#c8965a'; rr(g, x - w / 2, y - 18, w, 20, 5); g.fill(); g.strokeStyle = '#5a3a1a'; g.lineWidth = 2; rr(g, x - w / 2, y - 18, w, 20, 5); g.stroke(); g.fillStyle = '#3a200a'; g.textAlign = 'center'; g.fillText(n, x, y - 4); });
    // the trail itself
    const P = SP.pts; g.lineCap = 'round'; g.lineJoin = 'round';
    const line = () => { g.beginPath(); P.forEach((p, k) => k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); };
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 34; g.save(); g.translate(2, 5); line(); g.restore();
    g.strokeStyle = '#7a5a30'; g.lineWidth = 32; line(); g.strokeStyle = '#c8a46a'; g.lineWidth = 26; line(); g.strokeStyle = 'rgba(255,240,200,0.25)'; g.lineWidth = 2; g.setLineDash([3, 9]); line(); g.setLineDash([]);
    // the river bridge + ravine rope bridge where the trail crosses
    const cross = (y, wood, rope) => { const ps = P.filter(p => Math.abs(p.y - y) < 14); if (!ps.length) return; const p = ps[Math.floor(ps.length / 2)]; g.save(); g.translate(p.x, y); for (let k = -3; k <= 3; k++) { g.fillStyle = k % 2 ? wood : Char.shade(wood, -0.2); g.fillRect(-20, k * 7 - 3, 40, 6); } g.strokeStyle = rope; g.lineWidth = 3; g.beginPath(); g.moveTo(-22, -26); g.lineTo(-22, 26); g.moveTo(22, -26); g.lineTo(22, 26); g.stroke(); g.restore(); };
    cross(600, '#a0703a', '#5a3a1a'); cross(394, '#8a6a4a', '#d8c090');
    g.restore();
    // frame
    g.strokeStyle = '#c8a050'; g.lineWidth = 5; rr(g, MX0 - 3, MY0 - 3, MX1 - MX0 + 6, MY1 - MY0 + 6, 22); g.stroke(); g.strokeStyle = 'rgba(255,240,180,0.35)'; g.lineWidth = 1.5; rr(g, MX0 + 4, MY0 + 4, MX1 - MX0 - 8, MY1 - MY0 - 8, 18); g.stroke();
    return c;
  }
  function stone(g, s, t) {
    const p = SP[s], T = SP[s].type, big = T === 'camp' || T === 'finish', r = big ? 21 : 16;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(p.x + 2, p.y + 5, r, r * 0.6, 0, 0, 7); g.fill();
    const col = T === 'path' ? STONE[p.land] : T === 'omen' ? '#c84a3a' : T === 'camp' ? '#4a9a5a' : T === 'finish' ? '#ffd23a' : ['vine', 'cache', 'geyser', 'passage'].includes(T) ? '#5ac87a' : '#e8a040';
    g.fillStyle = Char.shade(col, -0.3); g.beginPath(); g.ellipse(p.x, p.y + 3, r, r * 0.72, 0, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.ellipse(p.x, p.y, r, r * 0.72, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(p.x - r * 0.25, p.y - r * 0.28, r * 0.5, r * 0.22, 0, 0, 7); g.fill();
    if (T === 'omen') MGH.glow(g, p.x, p.y, 26, `rgba(255,80,60,${0.25 + 0.15 * Math.sin(t * 4 + s)})`);
    if (SPACE[T].icon) TG.emo(g, SPACE[T].icon, p.x, p.y - 1, big ? 22 : 16);
    else TG.T(g, String(s + 1), p.x, p.y + 4, 11, 'rgba(60,40,20,0.55)', 'center', '900');
  }
  function beast(g, b, t) {
    const D = L.bdisp[b.id]; if (!D) return; const B = BEAST[b.k], act = L.ui.act === b.id, bob = Math.sin(t * 3 + b.id) * 3 + (act ? Math.abs(Math.sin(t * 12)) * -8 : 0), x = D.x, y = D.y;
    g.save(); g.globalAlpha = D.a;
    if (b.k === 'web') { g.strokeStyle = 'rgba(240,240,255,0.85)'; g.lineWidth = 1.5; for (let q = 0; q < 8; q++) { g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + Math.cos(q * 0.785) * 26, y + 4 + Math.sin(q * 0.785) * 18); g.stroke(); } [9, 17, 24].forEach(r => { g.beginPath(); g.ellipse(x, y + 4, r, r * 0.7, 0, 0, 7); g.stroke(); }); }
    if (b.k === 'vines') { g.strokeStyle = '#2a8a2a'; g.lineWidth = 5; for (let q = -2; q <= 2; q++) { g.beginPath(); g.moveTo(x + q * 8, y + 12); g.quadraticCurveTo(x + q * 8 + Math.sin(t * 2 + q) * 8, y - 14, x + q * 6, y - 30); g.stroke(); } }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x, y + 12, 22, 7, 0, 0, 7); g.fill();
    const by = L.P[b.by]; g.fillStyle = by ? by.color : '#888'; g.beginPath(); g.ellipse(x, y + 8, 20, 7, 0, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    if (act) MGH.glow(g, x, y - 14, 40, 'rgba(255,90,60,0.5)');
    g.strokeStyle = by ? by.color : '#fff'; g.lineWidth = 2.5; g.setLineDash([6, 5]); g.lineDashOffset = -t * 20; g.beginPath(); g.ellipse(x, y + 8, 26, 10, 0, 0, 7); g.stroke(); g.setLineDash([]);
    { const br = 1 + Math.sin(t * 4 + b.id) * 0.06; g.save(); g.translate(x, y - 14 + bob); g.scale(1 / br, br); TG.emo(g, B.icon, 0, 0, 34 * (D.a < 1 ? 0.6 + D.a * 0.5 : 1)); g.restore(); }
    for (let q = 0; q < b.life; q++) { g.fillStyle = '#ffe680'; g.beginPath(); g.arc(x - (b.life - 1) * 4 + q * 8, y + 22, 2.6, 0, 7); g.fill(); }
    g.restore();
  }
  // ---------------------------------------------------------------- living scenery (animated over the baked map)
  const H = n => MGH.hash(n);
  function living(g, t) {
    g.save(); TG.rr(g, MX0, MY0, MX1 - MX0, MY1 - MY0, 20); g.clip();
    // JUNGLE: butterflies and swaying fronds at the edges
    for (let k = 0; k < 6; k++) { const x = MX0 + 40 + ((H(k) * 600 + t * (18 + k * 4)) % (MX1 - MX0 - 80)), y = 630 + Math.sin(t * 1.3 + k * 2) * 30 + k * 8, f = Math.abs(Math.sin(t * 14 + k)); g.fillStyle = ['#ff8ad8', '#ffe14d', '#8ad8ff'][k % 3]; g.beginPath(); g.ellipse(x - 4 * f, y, 5 * f + 1, 4, -0.5, 0, 7); g.ellipse(x + 4 * f, y, 5 * f + 1, 4, 0.5, 0, 7); g.fill(); }
    [[MX0 + 8, 700, 1], [MX1 - 8, 696, -1]].forEach(([x, y, d], k) => { const sw = Math.sin(t * 1.6 + k) * 0.12; for (let q = 0; q < 5; q++) { const a = -Math.PI / 2 + d * (0.3 + q * 0.32) + sw; g.strokeStyle = q % 2 ? '#2f8a2a' : '#3faa3a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 40, y + Math.sin(a) * 50, x + Math.cos(a + d * 0.4) * 70, y + Math.sin(a + d * 0.4) * 60 + 20); g.stroke(); } });
    // RIVER: a waterfall tumbling in from the left, flowing ripples, a lurking croc, jumping fish
    const wf = g.createLinearGradient(0, 540, 0, 600); wf.addColorStop(0, 'rgba(180,230,255,0.9)'); wf.addColorStop(1, 'rgba(120,200,255,0.6)'); g.fillStyle = wf; g.fillRect(MX0, 540, 26, 56);
    for (let k = 0; k < 6; k++) { const y = 540 + ((t * 120 + k * 10) % 56); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(MX0 + 3 + (k % 3) * 7, y, 3, 8); }
    for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(MX0 + 22 + Math.sin(t * 6 + k) * 6, 596 + (k % 2) * 4, 5 + Math.sin(t * 8 + k) * 2, 0, 7); g.fill(); }
    for (let k = 0; k < 10; k++) { const x = MX0 + ((k * 71 + t * 55) % (MX1 - MX0)), y = 604 + (k % 3) * 4 - 6; g.strokeStyle = 'rgba(200,240,255,0.45)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 6, 0.2, Math.PI - 0.2); g.stroke(); }
    { const cy = Math.floor(t / 7), ph = (t % 7) / 2.5; if (ph < 1) { const x = MX0 + 120 + H(cy) * 480, up = Math.sin(ph * Math.PI); g.fillStyle = '#3a6a2a'; g.beginPath(); g.ellipse(x, 601, 26, 5 * up + 1, 0, Math.PI, 0); g.fill(); g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(x + 14, 598 - up * 2, 2.5 * up, 0, 7); g.arc(x + 20, 598 - up * 2, 2.5 * up, 0, 7); g.fill(); } }
    { const fy = Math.floor(t / 3), ph = (t % 3) / 0.8; if (ph < 1) { const x = MX0 + 60 + H(fy + 9) * 560, y = 600 - Math.sin(ph * Math.PI) * 26; g.save(); g.translate(x + ph * 30, y); g.rotate(-1 + ph * 2); g.fillStyle = '#ff9a5a'; g.beginPath(); g.ellipse(0, 0, 7, 3.5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-6, 0); g.lineTo(-11, -4); g.lineTo(-11, 4); g.fill(); g.restore(); } }
    // RAVINE: mist rising from the crack and bats flitting
    for (let k = 0; k < 8; k++) { const ph = (t * 0.2 + k / 8) % 1, x = MX0 + 40 + k * 82 + Math.sin(t + k) * 10; g.fillStyle = `rgba(220,220,240,${0.22 * (1 - ph)})`; g.beginPath(); g.ellipse(x, 396 - ph * 40, 18 + ph * 30, 6 + ph * 6, 0, 0, 7); g.fill(); }
    for (let k = 0; k < 4; k++) { const x = MX0 + ((H(k + 20) * 700 + t * (60 + k * 15)) % (MX1 - MX0)), y = 420 + Math.sin(t * 2 + k * 3) * 30 + k * 12, f = Math.sin(t * 18 + k) * 6; g.fillStyle = '#2a1a30'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 6, y - 4 - f, x - 13, y - f); g.quadraticCurveTo(x - 7, y + 1, x, y + 3); g.quadraticCurveTo(x + 7, y + 1, x + 13, y - f); g.quadraticCurveTo(x + 6, y - 4 - f, x, y); g.fill(); }
    // SWAMP: rolling mist banks, fireflies, popping bubbles
    for (let k = 0; k < 4; k++) { const x = MX0 + ((k * 230 + t * 14) % (MX1 - MX0 + 200)) - 100; MGH.glow(g, x, 330 + k * 14, 150, 'rgba(200,240,220,0.13)'); }
    g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 12; k++) { const a = Math.max(0, Math.sin(t * 1.8 + k * 1.7)); MGH.glow(g, MX0 + 30 + H(k + 60) * (MX1 - MX0 - 60) + Math.sin(t * 0.7 + k) * 20, 300 + H(k + 61) * 80 + Math.cos(t + k) * 10, 9, `rgba(210,255,120,${0.8 * a})`); } g.restore();
    for (let k = 0; k < 5; k++) { const ph = (t * 0.6 + k * 0.37) % 1, x = MX0 + 60 + H(k + 50) * (MX1 - MX0 - 120), y = 300 + H(k + 52) * 76; if (ph < 0.25) { g.strokeStyle = `rgba(180,230,200,${1 - ph * 4})`; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 2 + ph * 20, 0, 7); g.stroke(); } }
    // VOLCANO: glowing lava streams, rising embers, an eruption every few seconds
    g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const x0 = MX0 + 80 + k * 170; for (let y = 194; y < 286; y += 16) MGH.glow(g, x0 + Math.sin(y * 0.1 + k) * 8, y, 14, `rgba(255,${110 + 60 * Math.sin(t * 3 - y * 0.08 + k)},30,0.5)`); }
    for (let k = 0; k < 16; k++) { const ph = (t * 0.35 + H(k + 70)) % 1, x = MX0 + 30 + H(k + 71) * (MX1 - MX0 - 60) + Math.sin(t * 2 + k) * 8; MGH.glow(g, x, 286 - ph * 100, 4, `rgba(255,170,60,${1 - ph})`); }
    const er = (t % 9) / 2.2; if (er < 1) { MGH.glow(g, MX1 - 55, 182, 70 * Math.sin(er * Math.PI), 'rgba(255,120,30,0.8)'); for (let q = 0; q < 7; q++) { const a = -Math.PI / 2 + (q - 3) * 0.28, v = 140 + H(q) * 60, x = MX1 - 55 + Math.cos(a) * v * er, y = 182 + Math.sin(a) * v * er + 160 * er * er; MGH.glow(g, x, y, 9, 'rgba(255,150,40,0.95)'); } } g.restore();
    // TEMPLE: sun rays from the pyramid, gold sparkles, birds circling
    g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 7; k++) { const a = Math.PI / 2 + (k - 3) * 0.32 + Math.sin(t * 0.4 + k) * 0.05; g.fillStyle = `rgba(255,230,140,${0.06 + 0.04 * Math.sin(t + k)})`; g.beginPath(); g.moveTo(640, 30); g.lineTo(640 + Math.cos(a - 0.07) * 220, 30 + Math.sin(a - 0.07) * 220); g.lineTo(640 + Math.cos(a + 0.07) * 220, 30 + Math.sin(a + 0.07) * 220); g.closePath(); g.fill(); } g.restore();
    for (let k = 0; k < 10; k++) { const a = Math.max(0, Math.sin(t * 2.5 + k * 1.9)); if (a > 0.6) { const x = MX0 + 40 + H(k + 90) * (MX1 - MX0 - 80), y = 40 + H(k + 91) * 130, r = (a - 0.6) * 18; g.fillStyle = '#fff6c0'; g.fillRect(x - r, y - 1, r * 2, 2); g.fillRect(x - 1, y - r, 2, r * 2); } }
    for (let k = 0; k < 3; k++) { const a = t * 0.6 + k * 2.1, x = 640 + Math.cos(a) * (160 + k * 30), y = 70 + Math.sin(a) * 30, w = Math.sin(t * 7 + k) * 5; g.strokeStyle = 'rgba(60,40,20,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 8, y - w); g.quadraticCurveTo(x - 4, y - 3, x, y); g.quadraticCurveTo(x + 4, y - 3, x + 8, y - w); g.stroke(); }
    g.restore();
  }
  // the temple calls: a beam of light once anyone gets close, fireworks for the winner
  function finale(g, t) {
    const best = Math.max(...L.P.map(Q => Q.pos)), near = clamp((best - (N - 12)) / 11, 0, 1), fin = SP[N - 1];
    if (near > 0 || L.over) { const k = L.over ? 1 : near; g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, 0, 0, fin.y + 20); gr.addColorStop(0, 'rgba(255,240,170,0)'); gr.addColorStop(1, `rgba(255,230,140,${0.35 * k})`); g.fillStyle = gr; const w = 26 + 10 * Math.sin(t * 3); g.fillRect(fin.x - w, 0, w * 2, fin.y + 20); MGH.glow(g, fin.x, fin.y, 60 + 30 * k, `rgba(255,220,100,${0.5 * k})`); g.restore(); }
  }
  function fireworks(g) {
    if (L.over && !Settings.test) { L.fw = L.fw || []; if (Math.random() < 0.08) L.fw.push({ x: Math.random() < 0.5 ? 60 + Math.random() * 220 : 1000 + Math.random() * 220, y: 90 + Math.random() * 420, t: 0, c: R.pick(['#ffd34d', '#ff6a8a', '#6ad0ff', '#8af06a', '#c88aff']) }); L.fw = L.fw.filter(f => (f.t += 1 / 60) < 1.4);
      L.fw.forEach(f => { const k = f.t / 1.4; g.save(); g.globalCompositeOperation = 'lighter'; for (let q = 0; q < 16; q++) { const a = q / 16 * 6.283, r = 70 * Math.sqrt(k); g.fillStyle = f.c; g.globalAlpha = 1 - k; g.beginPath(); g.arc(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r + k * k * 30, 3, 0, 7); g.fill(); } g.restore(); }); }
  }
  // a ribbon that unrolls the first time anyone reaches a new land
  function landBanner(g, t) {
    const B = L.ui.land; if (!B) return; B.t += 1 / 60; if (B.t > 2.6) { L.ui.land = null; return; }
    const k = B.t < 0.3 ? B.t / 0.3 : B.t > 2.2 ? 1 - (B.t - 2.2) / 0.4 : 1, e = 1 - Math.pow(1 - k, 3), w = 420 * e, x = 640, y = 360, col = LAND_COL[B.l][0];
    g.save(); g.globalAlpha = Math.max(0, k); g.fillStyle = Char.shade(col, -0.4); g.beginPath(); g.moveTo(x - w / 2 - 30, y - 10); g.lineTo(x - w / 2, y - 10); g.lineTo(x - w / 2, y + 40); g.lineTo(x - w / 2 - 30, y + 40); g.lineTo(x - w / 2 - 16, y + 15); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x + w / 2 + 30, y - 10); g.lineTo(x + w / 2, y - 10); g.lineTo(x + w / 2, y + 40); g.lineTo(x + w / 2 + 30, y + 40); g.lineTo(x + w / 2 + 16, y + 15); g.closePath(); g.fill();
    g.fillStyle = col; TG.rr(g, x - w / 2, y - 30, w, 64, 10); g.fill(); g.strokeStyle = '#ffe680'; g.lineWidth = 3; TG.rr(g, x - w / 2, y - 30, w, 64, 10); g.stroke();
    if (e > 0.6) { TG.T(g, `${['🌴', '🐊', '🕷️', '🌫️', '🌋', '☀️'][B.l]} ${LANDS[B.l].toUpperCase()}`, x, y + 2, 28, '#fff', 'center', '900'); TG.T(g, `${L.P[B.pi].name} leads the way!`, x, y + 26, 14, '#fff6c0', 'center'); }
    g.restore();
  }
  function draw(g) {
    const t = L.t;
    if (!bake) bake = bakeMap(); g.drawImage(bake, 0, 0);
    // living details: river shimmer, volcano smoke, temple glow
    for (let k = 0; k < 14; k++) { const x = MX0 + ((k * 53 + t * 40) % (MX1 - MX0)), y = 598 + Math.sin(k + t) * 5; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y); g.stroke(); }
    for (let k = 0; k < 5; k++) { const ph = (t * 0.25 + k / 5) % 1; g.fillStyle = `rgba(90,80,80,${0.45 * (1 - ph)})`; g.beginPath(); g.arc(MX1 - 55 + Math.sin(ph * 6 + k) * 10, 176 - ph * 120, 10 + ph * 22, 0, 7); g.fill(); }
    MGH.glow(g, 640, 40, 70, `rgba(255,220,100,${0.35 + 0.15 * Math.sin(t * 2)})`);
    living(g, t); finale(g, t);
    for (let s = 0; s < N; s++) stone(g, s, t);
    L.beasts.slice().sort((a, b) => (L.bdisp[a.id] ? L.bdisp[a.id].y : 0) - (L.bdisp[b.id] ? L.bdisp[b.id].y : 0)).forEach(b => beast(g, b, t));
    const list = L.P.map((Q, j) => ({ j, d: L.disp[j] })).sort((a, b) => a.d.y - b.d.y);
    list.forEach(o => TG.chip(g, o.d.x, o.d.y, 18, L.P[o.j], L.P[o.j].color, t, { lift: o.d.lift || 0, cur: L.cur === o.j && L.phase === 'play', arrow: L.cur === o.j && L.phase === 'play', mood: L.P[o.j].skip || L.P[o.j].tangled ? 'scared' : 'happy' }));
    landBanner(g, t);
    const pos = [[16, 14], [984, 14], [984, 586], [16, 586]];
    L.P.forEach((Q, j) => { const st = [Q.skip ? '⏳ stuck' : '', Q.tangled ? '🌱 tangled' : '', Q.swarmed ? '🦟 −2' : '', Q.sleepy ? '🍄 sleepy' : ''].filter(Boolean).join(' · ');
      TG.card(g, L, j, pos[j][0], pos[j][1], Q.color, Q.pos >= N - 1 ? '🏆 At the temple!' : `📍 ${Q.pos + 1}/${N} · ${SHORT[SP[Q.pos].land]}`, st || `${N - 1 - Q.pos} to go`, GEAR); });
    TG.choicePanel(g, L, 16, 148, 280, 426, j => L.P[j].color, (g2, x, y) => { if (L.ui.die && L.ui.die.pi === L.cur) { TG.die(g2, x + 40, y + 24, L.ui.die, 44); return y + 52; } return y; });
    TG.logPanel(g, L, 984, 148, 280, 426, 'How it works', '🥁 Omens: place a creature in a rival\'s path · creatures act every round · ⛺ camps are safe · 🎒 gear: 🧭 +3 · 🔥 scare · 🗡️ cut · 🪢 save · ⚔️ catch a rival to duel');
    // the omen card flipping up
    if (L.ui.omen) { const O = L.ui.omen, B = BEAST[O.k], k = Math.min(1, O.t * 3), sc = 0.4 + 0.6 * k; g.save(); g.translate(640, 196); g.scale(sc * Math.abs(Math.cos((1 - k) * Math.PI / 2)) + 0.01, sc); g.fillStyle = '#2a140a'; rr(g, -80, -100, 160, 180, 16); g.fill(); g.strokeStyle = '#ffcc55'; g.lineWidth = 5; rr(g, -80, -100, 160, 180, 16); g.stroke(); MGH.glow(g, 0, -20, 70, 'rgba(255,120,60,0.5)'); TG.emo(g, B.icon, 0, -24, 64); TG.T(g, B.name, 0, 56, 16, '#ffe680', 'center'); g.restore(); }
    if (L.ui.roll) { const q = L.P[L.ui.roll.pi], c = SP[q.pos]; TG.rollBlock(g, L, c.x, c.y); }
    TG.overlays(g, L, j => L.P[j].color, j => (L.P[j].pos >= N - 1 ? '🏆 temple' : `📍 ${L.P[j].pos + 1}/${N}`), `Omens: ${L.stats.omens} · Creature attacks: ${L.stats.hits} · Hazards: ${L.stats.hazards} · Duels: ${L.stats.duels}`, 'Wildwood Expedition');
    fireworks(g);
  }

  const Mod = { start, update, draw, S: null };
  return Object.assign(Mod, { get L() { return L; }, SP, N });
})();

(() => {
  BD.MAPS.wildwood = { name: 'Wildwood Expedition', icon: '🌴', blurb: 'An adventure race to the Sun Temple: place creatures in rivals\' paths, dodge road hazards', theme: {}, setup() {} };
  TG.mods = TG.mods || {}; TG.mods.wildwood = Wildwood;
})();
