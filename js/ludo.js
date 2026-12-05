'use strict';
// 🎲 LUDO — the classic cross-shaped board, played with the Party Print token chips.
//  • Four tokens each start at rest in your corner yard. A 6 brings one out onto your start square. All four can be out at once.
//  • Roll first, count after: every 6 rolls again (6, 6, 4 …). Then spend each roll on whichever token you like.
//    A token that KILLS with one roll is done for the turn — the rest of the rolls go to your other tokens. So a kill is only
//    allowed if your other tokens can still use every roll that's left (roll 6, 6, 1 with nothing else able to use the 1? Then
//    you can't kill with a 6 — you have to move with it).
//  • Go once round, up your coloured home column and into the middle (exact roll needed).
//  • KILL a rival token by landing on it: it goes back to rest. Only the ☆ star squares are safe — a token sitting on its
//    start square waiting to set off can be killed too.
//  • HIT BACK: a rival exactly one of your rolls BEHIND your token? Count back and kill it — your token moves onto its square.
//  • SIDEWAYS (slide): level with a rival in the other lane of an arm, middle (home column) square empty — killed, and your token
//    slides across onto its square, carrying on from there along your own route (a slide can take you onto the stretch
//    leading to your home, as if you'd gone all the way round). You can slide forward (landing level) or count back to a
//    square that's level with a rival and slide from there.
//  • BLOCKADE: two or more of your tokens on one square make a wall. Nobody can pass it — not even you — and it can't be killed.
//    Your own token may land exactly on it (and join it), then carry on as normal.
//  • Only minigame wins hand out power cards — and you can hold just ONE (win another and it's thrown away) (hold 2): Lucky Six, Turbo, Shield, Free Spawn, Bomb, Freeze.
const Ludo = (() => {
  const C = 44, BX = 310, BY = 30;
  const QCOL = ['#e8323a', '#2aa84a', '#f4c20d', '#2a6ae8'], QDARK = ['#8a1218', '#13602a', '#9a7400', '#123a8a'], QLIGHT = ['#ffb0b4', '#a8e8b8', '#fff0a0', '#b0ccff'];
  const QNAME = ['Red', 'Green', 'Yellow', 'Blue'];
  const START = [0, 13, 26, 39], STARS = [8, 21, 34, 47], SAFE = new Set(STARS), POWER = [], RECHARGE = 3, SPOT = 0.6;
  const PATH = [];
  { const seg = (c0, r0, c1, r1) => { const dc = Math.sign(c1 - c0), dr = Math.sign(r1 - r0); let c = c0, r = r0; for (;;) { PATH.push([c, r]); if (c === c1 && r === r1) break; c += dc; r += dr; } };
    seg(1, 6, 5, 6); seg(6, 5, 6, 0); PATH.push([7, 0]); seg(8, 0, 8, 5); seg(9, 6, 14, 6); PATH.push([14, 7]); seg(14, 8, 9, 8); seg(8, 9, 8, 14); PATH.push([7, 14]); seg(6, 14, 6, 9); seg(5, 8, 0, 8); PATH.push([0, 7]); PATH.push([0, 6]); }
  const HOME = [[1, 2, 3, 4, 5].map(c => [c, 7]), [1, 2, 3, 4, 5].map(r => [7, r]), [13, 12, 11, 10, 9].map(c => [c, 7]), [13, 12, 11, 10, 9].map(r => [7, r])];
  const YARD = [[0, 0], [9, 0], [9, 9], [0, 9]];
  const CARDS = {
    six: { icon: '🎲', name: 'Lucky Six', desc: 'Your first roll is a 6 (and you roll again).' },
    turbo: { icon: '⚡', name: 'Turbo', desc: 'Your first roll moves double.' },
    shield: { icon: '🛡️', name: 'Shield', desc: 'One token can\'t be killed for your next 2 turns.' },
    spawn: { icon: '🏠', name: 'Free Spawn', desc: 'Bring a token out of rest without a 6.' },
    bomb: { icon: '💣', name: 'Bomb', desc: 'Plant a bomb under one of your tokens. The next rival to land there goes back to rest.' },
    freeze: { icon: '❄️', name: 'Freeze', desc: 'A rival skips their next turn.' },
  };
  const CARD_IDS = Object.keys(CARDS);
  const px = (c, r) => ({ x: BX + c * C + C / 2, y: BY + r * C + C / 2 });
  let L = null;
  const wait = ms => TG.wait(L, ms), banner = (a, b, ms) => TG.banner(L, a, b, ms), choose = (pi, t, o, b) => TG.choose(L, pi, t, o, b), log = s => TG.log(L, s);
  const names = list => [...new Set(list.map(o => L.P[o.j].name))].join(' & ');

  // ---------------------------------------------------------------- positions
  function cellOf(pi, k) {
    const p = L.P[pi].toks[k];
    if (p < 0) return null; if (p <= 50) { const a = (START[pi] + p) % 52, [c, r] = PATH[a]; return { c, r, abs: a }; }
    if (p <= 55) { const [c, r] = HOME[pi][p - 51]; return { c, r, home: true }; }
    return null;
  }
  function spotOf(pi, k) {
    const p = L.P[pi].toks[k];
    if (p < 0) { const [ox, oy] = YARD[pi]; return { x: BX + (ox + 2 + (k % 2) * 2) * C, y: BY + (oy + 2 + Math.floor(k / 2) * 2) * C + 8 }; }
    if (p >= 56) { const cx = BX + 7.5 * C, cy = BY + 7.5 * C, d = 0.85 * C, dir = [[-1, 0], [0, -1], [1, 0], [0, 1]][pi], perp = [-dir[1], dir[0]], o = (k - 1.5) * 0.38 * C; return { x: cx + dir[0] * d + perp[0] * o, y: cy + dir[1] * d + perp[1] * o + 8 }; }
    const cl = cellOf(pi, k), base = px(cl.c, cl.r); base.y += 8;
    const here = []; L.P.forEach((Q, j) => Q.toks.forEach((q, m) => { const o = cellOf(j, m); if (o && o.c === cl.c && o.r === cl.r) here.push(j * 4 + m); }));
    const n = here.length, idx = here.indexOf(pi * 4 + k); if (n <= 1) return base;
    const a = idx / n * Math.PI * 2; return { x: base.x + Math.cos(a) * 9, y: base.y + Math.sin(a) * 6 };
  }
  const onTrack = abs => { const out = []; L.P.forEach((Q, j) => Q.toks.forEach((p, m) => { if (p >= 0 && p <= 50 && (START[j] + p) % 52 === abs) out.push({ j, m }); })); return out; };
  const occupied = (c, r) => L.P.some((Q, j) => Q.toks.some((p, m) => { const o = cellOf(j, m); return o && o.c === c && o.r === r; }));
  const absOfCell = (c, r) => PATH.findIndex(([a, b]) => a === c && b === r);
  function across(c, r) {
    if ((c === 6 || c === 8) && (r <= 5 || r >= 9)) return { o: [14 - c, r], m: [7, r] };
    if ((r === 6 || r === 8) && (c <= 5 || c >= 9)) return { o: [c, 14 - r], m: [c, 7] };
    return null;
  }
  const shielded = (j, m) => L.P[j].shield[m] > 0;
  // a sideways (slide) kill from track square `abs`: the rival level across the lane (middle square empty). Returns where your
  // token ends up on its own route (it slides onto the victim's square), or null.
  function slideFrom(pi, abs) {
    const [c, r] = PATH[abs], ac = across(c, r); if (!ac || occupied(...ac.m)) return null;
    const oa = absOfCell(...ac.o); if (oa < 0) return null; const vic = rivalsAt(pi, oa); if (!vic.length) return null;
    const to = (oa - START[pi] + 52) % 52; if (to > 50) return null; // that square isn't on your route
    return { abs: oa, to, vic };
  }
  // a blockade: 2+ tokens of one player on one track square. Returns the owner, or -1.
  const wallAt = abs => { const n = [0, 0, 0, 0]; onTrack(abs).forEach(o => n[o.j]++); return n.findIndex(c => c >= 2); };
  const rivalsAt = (pi, abs) => SAFE.has(abs) || wallAt(abs) >= 0 ? [] : onTrack(abs).filter(o => o.j !== pi && !shielded(o.j, o.m));
  // can token of player pi go from step p0 to step p1? (no passing any wall; may land only on its own wall)
  function clear(pi, p0, p1) {
    for (let p = Math.max(0, p0 + 1); p <= Math.min(50, p1); p++) { const w = wallAt((START[pi] + p) % 52); if (w < 0) continue; if (p < p1 || w !== pi) return false; }
    return true;
  }
  function addCard(pi, id) { const P = L.P[pi]; if (P.cards.length >= L.maxCards) return false; P.cards.push(id); L.stats.cards++; return true; }

  // ---------------------------------------------------------------- rules
  // the moves one roll allows (tokens in `locked` already killed this turn and can't be used again)
  function legal(pi, roll, locked) {
    const P = L.P[pi], out = [], seen = new Set(), v = roll.v, mv = roll.mv;
    P.toks.forEach((p, k) => {
      if (locked.has(k)) return;
      if (p < 0) { const w = wallAt(START[pi]); if (v === 6 && !seen.has('spawn') && (w < 0 || w === pi)) { seen.add('spawn'); out.push({ type: 'spawn', k, label: `🏠 Bring a token out` }); } return; }
      if (p >= 56) return;
      const cl = cellOf(pi, k), id = `${cl.c},${cl.r}`;
      if (p + mv <= 56 && !seen.has('m' + id) && clear(pi, p, p + mv)) { seen.add('m' + id); out.push({ type: 'move', k, to: p + mv, label: p + mv === 56 ? `🏁 Token ${k + 1} goes HOME` : `➡️ Token ${k + 1} forward ${mv}` }); }
      if (p <= 50 && p - mv >= 0 && !seen.has('b' + id)) { const t = (cl.abs - mv + 52) % 52, vic = rivalsAt(pi, t);
        if (vic.length) { seen.add('b' + id); out.push({ type: 'back', k, target: t, to: p - mv, label: `🔙 Token ${k + 1} counts back ${mv}: kill ${L.P[vic[0].j].name} and take its square` }); }
        else { const sl = slideFrom(pi, t); if (sl) { seen.add('b' + id); out.push({ type: 'backslide', k, target: sl.abs, from: t, to: sl.to, label: `↩️↔️ Token ${k + 1} counts back ${mv} and SLIDES across: kill ${L.P[sl.vic[0].j].name} and take its square` }); } } }
    });
    return out;
  }
  function sendHome(j, m, how) { const D = L.disp[j][m]; L.P[j].toks[m] = -1; L.P[j].shield[m] = 0; L.ui.boom = { x: D.x, y: D.y, t: 0, col: QCOL[j] }; Sfx.boom && Sfx.boom(); L.stats[how] = (L.stats[how] || 0) + 1; }
  // after a token arrives: returns true when it killed
  async function land(pi, k) {
    const P = L.P[pi], p = P.toks[k]; let killed = false;
    if (p === 56) { Sfx.star && Sfx.star(); await banner(`🏁 ${P.name} gets a token HOME!`, `${P.toks.filter(q => q === 56).length} of ${L.goal} needed.`, 1300); return false; }
    if (p > 50) return false;
    const cl = cellOf(pi, k), abs = cl.abs;
    if (L.bombs[abs] !== undefined && L.bombs[abs] !== pi) { const o = L.bombs[abs]; delete L.bombs[abs]; sendHome(pi, k, 'bombed'); MGH.shake && MGH.shake(8); await banner('💣 BOOM!', `${P.name} steps on ${L.P[o].name}'s bomb and is blown back to rest!`, 1700); return false; }
    const vic = rivalsAt(pi, abs);
    if (vic.length) { vic.forEach(o => sendHome(o.j, o.m, 'kills')); await banner('💥 KILL!', `${P.name} sends ${names(vic)} back to rest!`, 1500); killed = true; }
    const sl = slideFrom(pi, abs);
    if (sl) { L.ui.side = { a: px(cl.c, cl.r), b: px(...PATH[sl.abs]), t: 0 }; sl.vic.forEach(o => sendHome(o.j, o.m, 'side')); P.toks[k] = sl.to; Sfx.whoosh && Sfx.whoosh();
      await banner('↔️ SLIDE KILL!', `${P.name} slides across onto ${names(sl.vic)}'s square — back to rest they go!`, 1600); killed = true; }
    if (!killed && wallAt(abs) === pi && onTrack(abs).filter(o => o.j === pi).length === 2) { Sfx.thud && Sfx.thud(); await banner('🧱 BLOCKADE!', `${P.name} stacks two tokens — nobody can pass this square now.`, 1300); }
    if (POWER.includes(abs) && !(L.cool[abs] > L.round)) { const id = R.pick(CARD_IDS); if (addCard(pi, id)) { L.cool[abs] = L.round + RECHARGE; Sfx.pop && Sfx.pop(); await banner(`🎁 Power card: ${CARDS[id].icon} ${CARDS[id].name}`, `${P.name}: ${CARDS[id].desc}`, 1500); } }
    return killed;
  }
  async function perform(pi, o) {
    const P = L.P[pi];
    if (o.type === 'spawn') { P.toks[o.k] = 0; Sfx.whoosh && Sfx.whoosh(); log(`${P.name} brings a token out.`); await wait(300); return await land(pi, o.k); }
    if (o.type === 'back') { const vic = rivalsAt(pi, o.target), cl = cellOf(pi, o.k);
      L.ui.side = { a: px(cl.c, cl.r), b: px(...PATH[o.target]), t: 0 }; vic.forEach(q => sendHome(q.j, q.m, 'back'));
      while (P.toks[o.k] > o.to) { P.toks[o.k]--; Sfx.step && Sfx.step(); await wait(110); }
      await banner('🔙 HIT BACK!', `${P.name} counts back onto ${names(vic)}'s square and knocks them to rest!`, 1600); return true; }
    if (o.type === 'backslide') { const vic = rivalsAt(pi, o.target);
      while (P.toks[o.k] > o.to && (START[pi] + P.toks[o.k]) % 52 !== o.from) { P.toks[o.k]--; Sfx.step && Sfx.step(); await wait(110); }
      const a = cellOf(pi, o.k); L.ui.side = { a: px(a.c, a.r), b: px(...PATH[o.target]), t: 0 }; vic.forEach(q => sendHome(q.j, q.m, 'side'));
      P.toks[o.k] = o.to; Sfx.whoosh && Sfx.whoosh();
      await banner('↩️↔️ BACK-SLIDE KILL!', `${P.name} counts back, slides across onto ${names(vic)}'s square and sends them to rest!`, 1700); return true; }
    while (P.toks[o.k] < o.to) { P.toks[o.k]++; Sfx.step && Sfx.step(); await wait(140); }
    return await land(pi, o.k);
  }

  // ---------------------------------------------------------------- computer players
  function threatAt(pi, abs) { if (SAFE.has(abs)) return 0; let n = 0; L.P.forEach((Q, j) => { if (j === pi) return; Q.toks.forEach(p => { if (p < 0 || p > 50) return; const a = (START[j] + p) % 52, d = (abs - a + 52) % 52; if (d >= 1 && d <= 6) n++; }); }); return n; }
  function score(pi, o) {
    const P = L.P[pi]; if (o.type === 'back' || o.type === 'backslide') return (o.type === 'back' ? L.spot.back : L.spot.side) ? 110 + o.to / 4 : -10; // computer players don't always spot a hit-back
    if (o.type === 'spawn') return 70 + rivalsAt(pi, START[pi]).length * 60;
    const p0 = P.toks[o.k], p1 = o.to; let s = p1 / 6;
    if (p1 === 56) return 100; if (p1 > 50) return 55 + p1 / 10;
    const a1 = (START[pi] + p1) % 52, a0 = p0 <= 50 ? (START[pi] + p0) % 52 : -1;
    if (L.bombs[a1] !== undefined && L.bombs[a1] !== pi) return -200;
    if (rivalsAt(pi, a1).length) s += 110;
    if (L.spot.side) { const sl = slideFrom(pi, a1); if (sl) s += 90 + (sl.to - p1) / 3; }
    if (wallAt(a1) === pi || onTrack(a1).some(q => q.j === pi)) s += 20; if (a0 >= 0 && wallAt(a0) === pi) s -= 12;
    if (SAFE.has(a1)) s += 18; if (POWER.includes(a1) && !(L.cool[a1] > L.round) && P.cards.length < L.maxCards) s += 15;
    if (a0 >= 0 && threatAt(pi, a0) && !shielded(pi, o.k)) s += 25;
    if (!shielded(pi, o.k)) s -= threatAt(pi, a1) * 22;
    return s + Math.random() * 4;
  }
  const prog = Q => Q.toks.reduce((s, p) => s + (p < 0 ? 0 : p), 0);
  function botCard(pi) {
    const P = L.P[pi], rest = P.toks.filter(p => p < 0).length, out = P.toks.filter(p => p >= 0 && p < 56).length;
    for (const id of P.cards) {
      if ((id === 'spawn' || id === 'six') && rest && !out) return id;
      if (id === 'spawn' && rest >= 2 && Math.random() < 0.4) return id;
      if (id === 'freeze') { const lead = L.P.filter(Q => Q.i !== pi).sort((a, b) => prog(b) - prog(a))[0]; if (prog(lead) > prog(P) + 20 || Math.random() < 0.2) return id; }
      if (id === 'shield' && P.toks.some((p, k) => p >= 6 && p <= 50 && threatAt(pi, (START[pi] + p) % 52) && !shielded(pi, k))) return id;
      if (id === 'bomb' && P.toks.some(p => p >= 1 && p <= 50 && !SAFE.has((START[pi] + p) % 52) && threatAt(pi, (START[pi] + p) % 52))) return id;
      if (id === 'turbo' && out && Math.random() < 0.4) return id;
    }
    return 'roll';
  }
  function cardOff(pi, id) {
    const t = L.P[pi].toks;
    if (id === 'spawn') { const w = wallAt(START[pi]); return !t.some(p => p < 0) || (w >= 0 && w !== pi); }
    if (id === 'shield') return !t.some(p => p >= 0 && p < 56);
    if (id === 'bomb') return !t.some(p => p >= 1 && p <= 50 && !SAFE.has((START[pi] + p) % 52));
    if (id === 'turbo') return !t.some(p => p >= 0 && p < 56);
    return false;
  }

  // ---------------------------------------------------------------- power cards (one per turn, before rolling)
  async function useCard(pi, id) {
    const P = L.P[pi], C0 = CARDS[id]; P.cards.splice(P.cards.indexOf(id), 1); L.stats.used++;
    await banner(`${C0.icon} ${P.name} plays ${C0.name}!`, C0.desc, 1200);
    const mine = f => P.toks.map((p, k) => ({ p, k })).filter(f);
    if (id === 'six') return { forced: 6 };
    if (id === 'turbo') return { turbo: true };
    if (id === 'spawn') { const t = mine(o => o.p < 0)[0]; if (t) { P.toks[t.k] = 0; await wait(300); await land(pi, t.k); } return {}; }
    if (id === 'freeze') { const opts = L.P.filter(Q => Q.i !== pi).map(Q => ({ label: `❄️ Freeze ${Q.name}`, value: Q.i }));
      const v = await choose(pi, '❄️ Who skips their next turn?', opts, () => L.P.filter(Q => Q.i !== pi).sort((a, b) => prog(b) - prog(a))[0].i);
      L.P[v].frozen = true; await banner(`❄️ ${L.P[v].name} is frozen!`, 'They skip their next turn.', 1200); return {}; }
    if (id === 'shield') { const c = mine(o => o.p >= 0 && o.p < 56);
      const v = await choose(pi, '🛡️ Shield which token?', c.map(o => ({ label: `🛡️ Token ${o.k + 1} (${o.p > 50 ? 'home column' : `${o.p} steps out`})`, value: o.k, tok: o.k })), () => c.slice().sort((a, b) => b.p - a.p)[0].k);
      P.shield[v] = 2; return {}; }
    if (id === 'bomb') { const c = mine(o => o.p >= 1 && o.p <= 50 && !SAFE.has((START[pi] + o.p) % 52));
      const v = await choose(pi, '💣 Plant the bomb under which token?', c.map(o => ({ label: `💣 Under token ${o.k + 1}`, value: o.k, tok: o.k })), () => c.slice().sort((a, b) => threatAt(pi, (START[pi] + b.p) % 52) - threatAt(pi, (START[pi] + a.p) % 52))[0].k);
      L.bombs[(START[pi] + P.toks[v]) % 52] = pi; L.stats.bombs++; return {}; }
    return {};
  }

  // does this option kill? (and where does the killer end up)
  function killOf(pi, o) {
    if (o.type === 'back' || o.type === 'backslide') return { to: o.to };
    const to = o.type === 'spawn' ? 0 : o.to; if (to > 50) return null;
    const abs = (START[pi] + to) % 52; if (L.bombs[abs] !== undefined && L.bombs[abs] !== pi) return null;
    if (rivalsAt(pi, abs).length) { const sl = slideFrom(pi, abs); return { to: sl ? sl.to : to }; }
    const sl = slideFrom(pi, abs); return sl ? { to: sl.to } : null;
  }
  // can every roll in `dice` still be spent by tokens not in `locked`? (forward moves and 6-spawns, any order)
  function canSpend(toks, dice, locked) {
    if (!dice.length) return true;
    for (let d = 0; d < dice.length; d++) { if (dice.slice(0, d).some(q => q.mv === dice[d].mv && q.v === dice[d].v)) continue; const rest = dice.filter((_, q) => q !== d);
      for (let k = 0; k < 4; k++) { if (locked.has(k)) continue; const p = toks[k]; let np = null;
        if (p < 0) { if (dice[d].v === 6) np = 0; } else if (p < 56 && p + dice[d].mv <= 56) np = p + dice[d].mv;
        if (np === null) continue; const t2 = toks.slice(); t2[k] = np; if (canSpend(t2, rest, locked)) return true; } }
    return false;
  }
  // the house rule: a token that kills rests for the rest of the turn, so you may only kill if your OTHER tokens can still use
  // every roll that's left. Kill options that would waste rolls are switched off (unless there is no other way to play).
  function killRule(pi, opts) {
    const P = L.P[pi]; let bad = 0;
    opts.forEach(o => { const kd = killOf(pi, o); if (!kd) return; const left = L.pool.filter((r, ri) => !r.used && ri !== o.ri); if (!left.length) return;
      const toks = P.toks.slice(); toks[o.k] = kd.to; const lk = new Set(L.locked); lk.add(o.k);
      if (!canSpend(toks, left, lk)) { o.off = true; o.desc = `Not allowed: after this kill the token rests, and your other tokens couldn't use the ${left.map(r => r.mv).join(', ')} left.`; bad++; } });
    if (bad && bad === opts.length) opts.forEach(o => { o.off = false; o.desc = undefined; });
    for (let q = opts.length - 1; q >= 0; q--) if (opts[q].off && !P.human) opts.splice(q, 1);
  }

  // ---------------------------------------------------------------- a turn: roll everything first, then spend the rolls
  const done = pi => L.P[pi].toks.filter(p => p === 56).length >= L.goal;
  async function turn(pi) {
    const P = L.P[pi]; L.cur = pi; L.stats.turns++; L.pool = []; L.locked = new Set(); L.spot = { back: Math.random() < SPOT, side: Math.random() < SPOT };
    P.shield = P.shield.map(s => Math.max(0, s - 1));
    if (P.frozen) { P.frozen = false; await banner(`❄️ ${P.name} is frozen`, 'Turn skipped!', 1200); return; }
    let forced = 0, turbo = false;
    if (P.cards.length) {
      const opts = [{ label: '🎲 Roll the dice', value: 'roll' }].concat(P.cards.map(id => ({ label: `${CARDS[id].icon} Use ${CARDS[id].name}`, value: id, desc: CARDS[id].desc, off: cardOff(pi, id) })));
      const c = await choose(pi, `${P.name}: play a power card first?`, opts, () => { const b = botCard(pi); return opts.some(o => o.value === b && !o.off) ? b : 'roll'; });
      if (L.aborted) return;
      if (c !== 'roll') { const r = await useCard(pi, c); forced = r.forced || 0; turbo = !!r.turbo; }
      if (done(pi)) { L.over = true; L.winner = pi; return; }
    }
    // 1) roll the dice yourself: a 6 rolls again (and again). Count the rolls after.
    for (;;) {
      if (L.aborted) return;
      const v = await TG.rollDie(L, pi, forced); forced = 0;
      const roll = { v, mv: turbo ? v * 2 : v }; turbo = false; L.pool.push(roll);
      if (v === 6 && L.pool.length < 6) { log(`🎲 ${P.name} rolls a 6 — roll again!`); continue; }
      break;
    }
    log(`🎲 ${P.name} rolled ${L.pool.map(r => r.mv !== r.v ? `${r.v}⚡${r.mv}` : r.v).join(', ')}`);
    // 2) spend the rolls one by one, on any token (a token that killed is locked for the rest of the turn)
    while (L.pool.some(r => !r.used) && !L.aborted) {
      const opts = [];
      L.pool.forEach((r, ri) => { if (r.used || L.pool.slice(0, ri).some(q => !q.used && q.v === r.v && q.mv === r.mv)) return; legal(pi, r, L.locked).forEach(o => opts.push(Object.assign({}, o, { ri, label: `🎲${r.mv}  ${o.label}` }))); });
      killRule(pi, opts);
      if (!opts.length) { const left = L.pool.filter(r => !r.used).map(r => r.mv); await banner(`🎲 ${left.join(', ')}`, left.length > 1 ? 'No token can use these rolls.' : (L.P[pi].toks.every(p => p < 0 || p === 56) ? 'You need a 6 to bring a token out.' : 'No token can use this roll.'), 1000); break; }
      const o = opts.length === 1 && !P.human ? opts[0] : await choose(pi, L.pool.filter(r => !r.used).length > 1 ? 'Spend a roll — pick a die and a token' : 'Move a token', opts.map(q => ({ label: q.off ? `🚫 ${q.label}` : q.label, value: q, tok: q.k, off: !!q.off, desc: q.desc })), () => opts.filter(q => !q.off).sort((a, b) => score(pi, b) - score(pi, a))[0]);
      if (L.aborted) return;
      L.pool[o.ri].used = true;
      const killed = await perform(pi, o);
      if (killed && P.toks[o.k] >= 0) { L.locked.add(o.k); if (L.pool.some(r => !r.used)) log(`🔒 Token ${o.k + 1} made a kill — it rests for the rest of this turn.`); }
      if (done(pi)) { L.over = true; L.winner = pi; return; }
    }
    L.pool = []; L.locked = new Set();
  }

  // ---------------------------------------------------------------- the game
  async function run() {
    if (!Settings.test && L.P.some(Q => Q.human)) {
      await banner('🎲 LUDO!', `Bring ${L.goal === 4 ? 'all 4' : L.goal} of your tokens home first. A 6 brings a token out — and rolls again.`, 3000);
      await banner('🎲 Roll first, count after', 'Roll 6, 6, 4? Spend each roll on any token. A token that kills is done for that turn.', 3200);
      await banner('🧱 Blockades', 'Two of your tokens on one square make a wall nobody can pass — not even you.', 3200);
      await banner('💥 Three ways to kill', 'Land on a rival · count BACK onto a rival · SLIDE across a lane onto a rival (middle square empty). You take their square!', 3600);
    }
    if (L.mgEvery && !L.aborted) { const place = await TG.minigame(L, 'the results decide the turn order.'); if (place) await TG.setOrder(L, place); }
    while (!L.over && !L.aborted) {
      L.round++;
      for (const pi of L.turnOrder.slice()) { if (L.over || L.aborted) break; await turn(pi); }
      if (!L.over && !L.aborted && L.mgEvery && L.round % L.mgEvery === 0) {
        const place = await TG.minigame(L, 'the winner gets a power card, and the results set the turn order.');
        if (place) for (const Q of L.P) if (place[Q.i] === 1) { const c = R.pick(CARD_IDS); if (addCard(Q.i, c)) await banner(`🏆 ${Q.name} wins the minigame!`, `Power card: ${CARDS[c].icon} ${CARDS[c].name}`, 1400); else await banner(`🏆 ${Q.name} wins the minigame!`, `Already holding ${CARDS[Q.cards[0]].icon} ${CARDS[Q.cards[0]].name} — the new ${CARDS[c].icon} ${CARDS[c].name} is thrown away. Use it or lose it!`, 2000); }
        if (place) await TG.setOrder(L, place);
      }
      if (L.limit && L.round >= L.limit && !L.over) { await banner('⏰ Last round played!', 'Most tokens home wins — ties go to whoever has come furthest.', 2200); break; }
      if (L.round > 400) break;
    }
    if (L.aborted) return;
    if (L.winner < 0) L.winner = L.P.slice().sort((a, b) => b.toks.filter(p => p === 56).length - a.toks.filter(p => p === 56).length || prog(b) - prog(a))[0].i;
    L.order = L.P.map(Q => Q.i).sort((a, b) => (b === L.winner) - (a === L.winner) || L.P[b].toks.filter(p => p === 56).length - L.P[a].toks.filter(p => p === 56).length || prog(L.P[b]) - prog(L.P[a]));
    L.phase = 'end'; Sfx.star && Sfx.star(); TG.recordWin(L);
  }
  function start(players, opts = {}) {
    L = TG.make(players, opts, { goal: opts.ludoGoal || 4, limit: opts.ludoRounds || 0, bombs: {}, cool: {}, pool: [], locked: new Set(), spot: {}, stats: { turns: 0, kills: 0, back: 0, side: 0, bombed: 0, cards: 0, used: 0, bombs: 0 } });
    L.maxCards = 1; L.P.forEach(Q => { Q.toks = [-1, -1, -1, -1]; Q.shield = [0, 0, 0, 0]; Q.frozen = false; });
    L.disp = L.P.map((Q, j) => Q.toks.map((_, k) => spotOf(j, k)));
    Mod.S = L; TG.current = Mod;
    if (!Settings.test) { Shell.go('table'); Music.back = 'board'; Music.play('board'); }
    L.done = run().catch(e => { console.error('ludo', e); L.phase = 'end'; L.order = [0, 1, 2, 3]; L.winner = 0; });
    return L;
  }
  function update(dt) {
    L.P.forEach((Q, j) => Q.toks.forEach((_, k) => { const s = spotOf(j, k), D = L.disp[j][k]; D.x += (s.x - D.x) * Math.min(1, dt * 14); D.y += (s.y - D.y) * Math.min(1, dt * 14); D.lift = Math.min(14, Math.hypot(s.x - D.x, s.y - D.y) * 0.5); }));
  }

  // ---------------------------------------------------------------- drawing
  const rr = TG.rr;
  function starShape(g, x, y, R1, R2) { g.beginPath(); for (let a = 0; a < 10; a++) { const r = a % 2 ? R2 : R1, an = -Math.PI / 2 + a * Math.PI / 5; g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } g.closePath(); }
  function drawBoard(g, t) {
    TG.table(g);
    const W = C * 15;
    g.fillStyle = 'rgba(0,0,0,0.4)'; rr(g, BX - 6, BY + 4, W + 20, W + 14, 14); g.fill();
    g.fillStyle = '#fbf8f0'; rr(g, BX - 10, BY - 10, W + 20, W + 20, 14); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 4; g.stroke();
    for (let q = 0; q < 4; q++) { const [ox, oy] = YARD[q], x = BX + ox * C, y = BY + oy * C;
      g.fillStyle = QCOL[q]; g.fillRect(x, y, 6 * C, 6 * C); g.strokeStyle = '#222'; g.lineWidth = 2; g.strokeRect(x, y, 6 * C, 6 * C);
      g.fillStyle = '#fffdf6'; rr(g, x + C * 0.8, y + C * 0.8, C * 4.4, C * 4.4, 18); g.fill(); g.strokeStyle = QDARK[q]; g.lineWidth = 3; g.stroke();
      for (let k = 0; k < 4; k++) { const sx = x + (2 + (k % 2) * 2) * C, sy = y + (2 + Math.floor(k / 2) * 2) * C; g.fillStyle = QLIGHT[q]; g.beginPath(); g.arc(sx, sy, C * 0.62, 0, 7); g.fill(); g.strokeStyle = QCOL[q]; g.lineWidth = 3; g.stroke(); }
      if (L.cur === q && L.phase === 'play') { g.save(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.setLineDash([14, 10]); g.lineDashOffset = -t * 30; g.strokeRect(x + 4, y + 4, 6 * C - 8, 6 * C - 8); g.restore(); } }
    const cell = (c, r, fill) => { const x = BX + c * C, y = BY + r * C; g.fillStyle = fill; g.fillRect(x, y, C, C); g.strokeStyle = '#3a3a3a'; g.lineWidth = 1.5; g.strokeRect(x, y, C, C); };
    PATH.forEach(([c, r], a) => { const st = START.indexOf(a); cell(c, r, st >= 0 ? QCOL[st] : '#ffffff'); });
    HOME.forEach((H, q) => H.forEach(([c, r]) => cell(c, r, QCOL[q])));
    // start squares: an arrow showing the way out (not safe!)
    START.forEach((a, q) => { const [c, r] = PATH[a], p = px(c, r), d = [[1, 0], [0, 1], [-1, 0], [0, -1]][q]; g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(d[1], d[0])); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.moveTo(12, 0); g.lineTo(-6, -10); g.lineTo(-2, 0); g.lineTo(-6, 10); g.closePath(); g.fill(); g.restore(); });
    STARS.forEach(a => { const [c, r] = PATH[a], p = px(c, r); starShape(g, p.x, p.y, 15, 7); g.fillStyle = '#fff4c0'; g.fill(); g.strokeStyle = '#b08a20'; g.lineWidth = 2.5; g.stroke(); });
    POWER.forEach(a => { const [c, r] = PATH[a], p = px(c, r), on = !(L.cool[a] > L.round); g.save(); g.globalAlpha = on ? 1 : 0.3; if (on) MGH.glow(g, p.x, p.y, 30, 'rgba(200,120,255,0.5)');
      g.fillStyle = '#b05aff'; rr(g, p.x - 14, p.y - 10, 28, 24, 4); g.fill(); g.fillStyle = '#ffd84a'; g.fillRect(p.x - 3, p.y - 10, 6, 24); g.fillRect(p.x - 14, p.y - 2, 28, 5); g.fillStyle = '#d88aff'; rr(g, p.x - 16, p.y - 16, 32, 8, 3); g.fill();
      g.fillStyle = '#fff'; g.font = '900 13px Arial'; g.textAlign = 'center'; g.fillText('?', p.x, p.y + 10); g.restore(); });
    for (const [a, o] of Object.entries(L.bombs)) { const [c, r] = PATH[a], p = px(c, r); g.save(); g.fillStyle = QCOL[o]; g.globalAlpha = 0.35 + 0.2 * Math.sin(t * 6); g.beginPath(); g.arc(p.x, p.y, 20, 0, 7); g.fill(); g.restore(); TG.emo(g, '💣', p.x, p.y, 22); }
    const cx0 = BX + 6 * C, cy0 = BY + 6 * C, cc = { x: BX + 7.5 * C, y: BY + 7.5 * C }, tri = (q, a, b) => { g.fillStyle = QCOL[q]; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(cc.x, cc.y); g.closePath(); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 2; g.stroke(); };
    const tl = { x: cx0, y: cy0 }, tr = { x: cx0 + 3 * C, y: cy0 }, br = { x: cx0 + 3 * C, y: cy0 + 3 * C }, bl = { x: cx0, y: cy0 + 3 * C };
    tri(0, tl, bl); tri(1, tl, tr); tri(2, tr, br); tri(3, br, bl);
    MGH.glow(g, cc.x, cc.y, 40, 'rgba(255,255,255,0.5)'); g.fillStyle = '#ffd84a'; starShape(g, cc.x, cc.y, 14, 6); g.fill();
    if (L.ui.side) { const S = L.ui.side; S.t += 1 / 60; if (S.t > 1) L.ui.side = null; else { g.save(); g.globalAlpha = 1 - S.t; g.strokeStyle = '#ff3a3a'; g.lineWidth = 8; g.shadowColor = '#ff3a3a'; g.shadowBlur = 18; g.beginPath(); g.moveTo(S.a.x, S.a.y); g.lineTo(S.b.x, S.b.y); g.stroke(); g.restore(); } }
  }
  function drawTokens(g) {
    const ch = L.ui.choice, hiTok = new Set(); let ghost = null, victim = null;
    if (ch) { const o = ch.opts[ch.sel]; ch.opts.forEach(q => { if (q.tok !== undefined) hiTok.add(ch.pi * 4 + q.tok); });
      if (o && o.value && typeof o.value === 'object') { const v = o.value;
        if (v.type === 'move') { const p = v.to; ghost = p <= 50 ? px(...PATH[(START[ch.pi] + p) % 52]) : p <= 55 ? px(...HOME[ch.pi][p - 51]) : { x: BX + 7.5 * C, y: BY + 7.5 * C }; }
        if (v.type === 'spawn') ghost = px(...PATH[START[ch.pi]]);
        if (v.type === 'back') victim = px(...PATH[v.target]); } }
    if (ghost) { g.save(); g.strokeStyle = QCOL[ch.pi]; g.lineWidth = 4; g.setLineDash([6, 5]); g.lineDashOffset = -L.t * 20; g.beginPath(); g.arc(ghost.x, ghost.y, 19, 0, 7); g.stroke(); g.restore(); }
    for (let abs = 0; abs < 52; abs++) { const w = wallAt(abs); if (w < 0) continue; const [c, r] = PATH[abs], x = BX + c * C, y = BY + r * C;
      g.save(); g.fillStyle = QLIGHT[w]; g.globalAlpha = 0.55; g.fillRect(x + 2, y + 2, C - 4, C - 4); g.globalAlpha = 1; g.strokeStyle = QDARK[w]; g.lineWidth = 5; g.strokeRect(x + 3, y + 3, C - 6, C - 6);
      g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.strokeRect(x + 3, y + 3, C - 6, C - 6); g.restore(); }
    const list = []; L.P.forEach((Q, j) => Q.toks.forEach((_, k) => list.push({ j, k, d: L.disp[j][k] })));
    list.sort((a, b) => a.d.y - b.d.y).forEach(o => { const sel = ch && ch.opts[ch.sel] && ch.opts[ch.sel].tok === o.k && ch.pi === o.j;
      TG.chip(g, o.d.x, o.d.y, 16, L.P[o.j], QCOL[o.j], L.t, { lift: (o.d.lift || 0) + (sel ? 6 + Math.abs(Math.sin(L.t * 8)) * 6 : 0), hi: hiTok.has(o.j * 4 + o.k), shield: L.P[o.j].shield[o.k] > 0, lock: L.cur === o.j && L.locked.has(o.k) }); });
    for (let abs = 0; abs < 52; abs++) { const w = wallAt(abs); if (w < 0) continue; const p = px(...PATH[abs]), n = onTrack(abs).length; g.fillStyle = QDARK[w]; g.beginPath(); g.arc(p.x + 15, p.y - 15, 9, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.font = '900 11px Arial'; g.textAlign = 'center'; g.fillText('×' + n, p.x + 15, p.y - 11); }
    if (victim) { g.save(); g.strokeStyle = '#ff2a2a'; g.lineWidth = 4; const r = 20 + Math.sin(L.t * 10) * 3; g.beginPath(); g.arc(victim.x, victim.y, r, 0, 7); g.moveTo(victim.x - r - 6, victim.y); g.lineTo(victim.x + r + 6, victim.y); g.moveTo(victim.x, victim.y - r - 6); g.lineTo(victim.x, victim.y + r + 6); g.stroke(); g.restore(); }
    if (L.ui.boom) { const B = L.ui.boom; B.t += 1 / 60; if (B.t > 0.8) L.ui.boom = null; else { g.save(); g.globalAlpha = 1 - B.t / 0.8; MGH.glow(g, B.x, B.y, 30 + B.t * 80, 'rgba(255,200,80,0.9)'); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, d = B.t * 70; g.fillStyle = B.col; g.beginPath(); g.arc(B.x + Math.cos(a) * d, B.y + Math.sin(a) * d, 5, 0, 7); g.fill(); } g.restore(); } }
  }
  function draw(g) {
    const t = L.t;
    drawBoard(g, t); drawTokens(g);
    const pos = [[16, 14], [984, 14], [984, 586], [16, 586]];
    L.P.forEach((Q, j) => { const home = Q.toks.filter(p => p === 56).length, out = Q.toks.filter(p => p >= 0 && p < 56).length, rest = Q.toks.filter(p => p < 0).length;
      TG.card(g, L, j, pos[j][0], pos[j][1], QCOL[j], `🏁 ${home}/${L.goal} home · ${QNAME[j]}`, `🏃 ${out} out · 💤 ${rest} in the yard`, CARDS); });
    L.roundLabel = L.limit ? `Round ${L.round}/${L.limit}` : null; TG.choicePanel(g, L, 16, 148, 280, 426, j => QCOL[j], (g2, x, y) => {
      if (L.pool.length) { L.pool.forEach((r, k) => TG.die(g2, x + 36 + k * 44, y + 20, { v: r.v, used: r.used, mult: r.mv !== r.v ? 2 : 0 }, 36)); return y + 44; }
      if (L.ui.die && L.ui.die.pi === L.cur) { TG.die(g2, x + 40, y + 24, L.ui.die, 44); return y + 52; }
      return y; });
    TG.logPanel(g, L, 984, 148, 280, 426, 'Ways to kill', '💥 land on it · 🔙 count one roll back onto it · ↔️ level across a lane (middle empty). ☆ stars are safe. 🧱 2+ of your tokens together = a wall nobody passes.');
    if (L.ui.roll) { const [ox, oy] = YARD[L.ui.roll.pi]; TG.rollBlock(g, L, BX + (ox + 3) * C, BY + (oy + 3) * C - 10, false); }
    TG.overlays(g, L, j => QCOL[j], j => `🏁 ${L.P[j].toks.filter(p => p === 56).length}/${L.goal}`, `Kills: ${L.stats.kills + L.stats.back + L.stats.side} · Bombs: ${L.stats.bombed} · Cards played: ${L.stats.used}`, 'Ludo');
  }

  const Mod = { start, update, draw, S: null };
  return Object.assign(Mod, { _rules: { legal, across, killRule, slideFrom, perform, land, PATH, HOME, START, SAFE }, get L() { return L; } });
})();

(() => {
  BD.MAPS.ludo = { name: 'Ludo', icon: '🎲', blurb: 'Classic Ludo + 3 ways to kill, blockades, power cards and minigames', theme: {}, setup() {} };
  TG.mods = TG.mods || {}; TG.mods.ludo = Ludo;
})();
