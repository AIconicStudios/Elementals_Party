'use strict';
// 🎲 LUDO — the classic cross-shaped board, played with the party's characters as pawns.
//  • Four tokens each start at rest in your corner yard. Roll a 6 to bring one out onto your start square.
//    All four tokens can be out at once: every roll you choose which token to move.
//  • Go once round the board, up your coloured home column and into the middle. The exact roll is needed to finish.
//  • KILL a rival token by landing on it: it goes back to rest. Stars and start squares are safe.
//  • HIT BACK: if a rival token is exactly your roll BEHIND one of your tokens, you can kill it by counting backwards —
//    your token does not move (counting back is only for killing).
//  • SIDEWAYS KILL: each arm of the cross has two lanes with the home column in between. Land side by side with a
//    rival in the other lane and, if the middle square between you is empty, the rival is killed.
//  • A 6, a kill or a token reaching home earns another roll (three 6s in a row ends your turn).
//  • POWER SQUARES (gift boxes) give power cards; minigames every few rounds hand out more. Use one card per turn,
//    before you roll: Lucky Six, Pick a Number, Turbo, Shield, Swap, Free Spawn, Bomb, Freeze.
//  • First player with all four tokens home wins.
const Ludo = (() => {
  const C = 44, BX = 310, BY = 30, MG_EVERY = 5;
  const QCOL = ['#e8323a', '#2aa84a', '#f4c20d', '#2a6ae8'], QDARK = ['#8a1218', '#13602a', '#9a7400', '#123a8a'], QLIGHT = ['#ffb0b4', '#a8e8b8', '#fff0a0', '#b0ccff'];
  const QNAME = ['Red', 'Green', 'Yellow', 'Blue'];
  const START = [0, 13, 26, 39], SAFE = new Set([0, 13, 26, 39, 8, 21, 34, 47]), POWER = [4, 17, 30, 43];
  // the 52 track squares as [col, row] on the 15×15 grid, starting at Red's start square
  const PATH = [];
  { const seg = (c0, r0, c1, r1) => { const dc = Math.sign(c1 - c0), dr = Math.sign(r1 - r0); let c = c0, r = r0; for (;;) { PATH.push([c, r]); if (c === c1 && r === r1) break; c += dc; r += dr; } };
    seg(1, 6, 5, 6); seg(6, 5, 6, 0); PATH.push([7, 0]); seg(8, 0, 8, 5); seg(9, 6, 14, 6); PATH.push([14, 7]); seg(14, 8, 9, 8); seg(8, 9, 8, 14); PATH.push([7, 14]); seg(6, 14, 6, 9); seg(5, 8, 0, 8); PATH.push([0, 7]); PATH.push([0, 6]); }
  const HOME = [[1, 2, 3, 4, 5].map(c => [c, 7]), [1, 2, 3, 4, 5].map(r => [7, r]), [13, 12, 11, 10, 9].map(c => [c, 7]), [13, 12, 11, 10, 9].map(r => [7, r])];
  const YARD = [[0, 0], [9, 0], [9, 9], [0, 9]];
  const CARDS = {
    six: { icon: '🎲', name: 'Lucky Six', desc: 'Your roll is a 6.' },
    pick: { icon: '🎯', name: 'Pick a Number', desc: 'Choose your roll, 1 to 6.' },
    turbo: { icon: '⚡', name: 'Turbo', desc: 'Your roll moves double this turn.' },
    shield: { icon: '🛡️', name: 'Shield', desc: 'One token can\'t be killed for your next 2 turns.' },
    swap: { icon: '🔄', name: 'Swap', desc: 'One of your tokens swaps places with a rival token.' },
    spawn: { icon: '🏠', name: 'Free Spawn', desc: 'Bring a token out of rest without a 6.' },
    bomb: { icon: '💣', name: 'Bomb', desc: 'Plant a bomb under a token. The next rival to land there goes back to rest.' },
    freeze: { icon: '❄️', name: 'Freeze', desc: 'A rival skips their next turn.' },
  };
  const CARD_IDS = Object.keys(CARDS);
  const px = (c, r) => ({ x: BX + c * C + C / 2, y: BY + r * C + C / 2 });
  const key = (c, r) => c * 100 + r;
  let L = null;

  // ---------------------------------------------------------------- positions
  function cellOf(pi, k) {
    const p = L.P[pi].toks[k];
    if (p < 0) return null; if (p <= 50) { const [c, r] = PATH[(START[pi] + p) % 52]; return { c, r, abs: (START[pi] + p) % 52 }; }
    if (p <= 55) { const [c, r] = HOME[pi][p - 51]; return { c, r, home: true }; }
    return null;
  }
  function spotOf(pi, k) {
    const P = L.P[pi], p = P.toks[k];
    if (p < 0) { const [ox, oy] = YARD[pi]; return { x: BX + (ox + 2 + (k % 2) * 2) * C, y: BY + (oy + 2 + Math.floor(k / 2) * 2) * C }; }
    if (p >= 56) { const cx = BX + 7.5 * C, cy = BY + 7.5 * C, d = 0.8 * C, dir = [[-1, 0], [0, -1], [1, 0], [0, 1]][pi], perp = [-dir[1], dir[0]], o = (k - 1.5) * 0.36 * C; return { x: cx + dir[0] * d + perp[0] * o, y: cy + dir[1] * d + perp[1] * o }; }
    const cl = cellOf(pi, k), base = px(cl.c, cl.r);
    // tokens sharing a square fan out a little
    const here = []; L.P.forEach((Q, j) => Q.toks.forEach((q, m) => { const o = cellOf(j, m); if (o && o.c === cl.c && o.r === cl.r) here.push(j * 4 + m); }));
    const n = here.length, idx = here.indexOf(pi * 4 + k); if (n <= 1) return base;
    const a = idx / n * Math.PI * 2; return { x: base.x + Math.cos(a) * 9, y: base.y + Math.sin(a) * 7 };
  }
  // all tokens standing on track square `abs`
  const onTrack = abs => { const out = []; L.P.forEach((Q, j) => Q.toks.forEach((p, m) => { if (p >= 0 && p <= 50 && (START[j] + p) % 52 === abs) out.push({ j, m }); })); return out; };
  const occupied = (c, r) => L.P.some((Q, j) => Q.toks.some((p, m) => { const o = cellOf(j, m); return o && o.c === c && o.r === r; }));
  const absOfCell = (c, r) => PATH.findIndex(([a, b]) => a === c && b === r);
  // the square across the arm, and the middle square between
  function across(c, r) {
    if ((c === 6 || c === 8) && (r <= 5 || r >= 9)) return { o: [14 - c, r], m: [7, r] };
    if ((r === 6 || r === 8) && (c <= 5 || c >= 9)) return { o: [c, 14 - r], m: [c, 7] };
    return null;
  }
  const shielded = (j, m) => L.P[j].shield[m] > 0;

  // ---------------------------------------------------------------- waiting, banners, choices (all pause-aware)
  const wait = ms => new Promise(res => { if (Settings.test || L.aborted) { res(); return; } L.waits.push({ left: ms / 1000, res }); });
  function banner(title, sub = '', ms = 1500) { log(sub ? `${title} ${sub}` : title); if (Settings.test || L.aborted) return Promise.resolve(); L.ui.banner = { title, sub, t: 0 }; return new Promise(res => { L.waits.push({ left: ms / 1000, res: () => { if (L.ui.banner && L.ui.banner.title === title) L.ui.banner = null; res(); }, skip: true }); }); }
  function choose(pi, title, opts, botFn) {
    const P = L.P[pi];
    return new Promise(res => {
      if (L.aborted) { res(opts[0].value); return; }
      const v = !P.human || Settings.test ? (botFn ? botFn() : opts.find(o => !o.off).value) : undefined;
      if (Settings.test) { res(v); return; }
      L.ui.choice = { pi, title, opts, sel: Math.max(0, v !== undefined ? opts.findIndex(o => o.value === v) : opts.findIndex(o => !o.off)), human: P.human, bot: v, t: 0, res };
    });
  }
  function log(s) { if (!L) return; L.log.push(s); if (L.log.length > 9) L.log.shift(); }
  function addCard(pi, id) { const P = L.P[pi]; if (P.cards.length >= 3) return false; P.cards.push(id); L.stats.cards++; return true; }

  // ---------------------------------------------------------------- rules
  function legal(pi, v, mv) {
    const P = L.P[pi], out = [], seen = new Set();
    P.toks.forEach((p, k) => {
      if (p < 0) { if (v === 6 && !seen.has('spawn')) { seen.add('spawn'); out.push({ type: 'spawn', k, label: `🏠 Bring a token out of rest` }); } return; }
      if (p >= 56) return;
      const cl = cellOf(pi, k), id = `${cl.c},${cl.r}`;
      if (p + mv <= 56 && !seen.has('m' + id)) { seen.add('m' + id); out.push({ type: 'move', k, to: p + mv, label: p + mv === 56 ? `🏁 Move a token ${mv} — HOME!` : `➡️ Move token ${k + 1} forward ${mv}` }); }
      if (p <= 50 && !seen.has('b' + id)) { const t = (cl.abs - mv + 52) % 52, vic = onTrack(t).filter(o => o.j !== pi && !shielded(o.j, o.m));
        if (vic.length && !SAFE.has(t)) { seen.add('b' + id); out.push({ type: 'back', k, target: t, label: `🔙 Hit back ${mv}: kill ${L.P[vic[0].j].name}'s token (yours stays)` }); } }
    });
    return out;
  }
  function sendHome(j, m, how) { L.P[j].toks[m] = -1; L.P[j].shield[m] = 0; L.ui.boom = { x: L.disp[j][m].x, y: L.disp[j][m].y, t: 0, col: QCOL[j] }; Sfx.boom && Sfx.boom(); L.stats[how] = (L.stats[how] || 0) + 1; }
  async function land(pi, k) {
    const P = L.P[pi], p = P.toks[k]; let extra = false;
    if (p === 56) { Sfx.star && Sfx.star(); await banner(`🏁 ${P.name} gets a token HOME!`, `${P.toks.filter(q => q === 56).length} of 4 — roll again!`, 1500); return true; }
    if (p > 50) return false;
    const cl = cellOf(pi, k), abs = cl.abs;
    // a rival's bomb
    if (L.bombs[abs] !== undefined && L.bombs[abs] !== pi) { const o = L.bombs[abs]; delete L.bombs[abs]; sendHome(pi, k, 'bombed'); MGH.shake && MGH.shake(8); await banner('💣 BOOM!', `${P.name} steps on ${L.P[o].name}'s bomb and is blown back to rest!`, 1800); return false; }
    if (!SAFE.has(abs)) {
      const vic = onTrack(abs).filter(o => o.j !== pi && !shielded(o.j, o.m));
      if (vic.length) { vic.forEach(o => sendHome(o.j, o.m, 'kills')); await banner('💥 KILL!', `${P.name} sends ${[...new Set(vic.map(o => L.P[o.j].name))].join(' & ')} back to rest — roll again!`, 1700); extra = true; }
      const ac = across(cl.c, cl.r);
      if (ac && !occupied(...ac.m)) { const oa = absOfCell(...ac.o);
        if (oa >= 0 && !SAFE.has(oa)) { const sv = onTrack(oa).filter(o => o.j !== pi && !shielded(o.j, o.m));
          if (sv.length) { L.ui.side = { a: px(cl.c, cl.r), b: px(...ac.o), t: 0 }; sv.forEach(o => sendHome(o.j, o.m, 'side')); await banner('↔️ SIDEWAYS KILL!', `${P.name} catches ${[...new Set(sv.map(o => L.P[o.j].name))].join(' & ')} across the lane — roll again!`, 1800); extra = true; } } }
    }
    if (POWER.includes(abs) && !(L.cool[abs] > L.round)) { const id = R.pick(CARD_IDS); if (addCard(pi, id)) { L.cool[abs] = L.round + 1; Sfx.pop && Sfx.pop(); await banner(`🎁 Power card: ${CARDS[id].icon} ${CARDS[id].name}`, `${P.name}: ${CARDS[id].desc}`, 1600); } }
    return extra;
  }
  async function perform(pi, o) {
    const P = L.P[pi];
    if (o.type === 'spawn') { P.toks[o.k] = 0; Sfx.whoosh && Sfx.whoosh(); log(`${P.name} brings a token out.`); await wait(350); return await land(pi, o.k); }
    if (o.type === 'back') { const vic = onTrack(o.target).filter(q => q.j !== pi && !shielded(q.j, q.m)); const cl = cellOf(pi, o.k);
      L.ui.side = { a: px(cl.c, cl.r), b: px(...PATH[o.target]), t: 0 }; vic.forEach(q => sendHome(q.j, q.m, 'back'));
      await banner('🔙 HIT BACK!', `${P.name} counts back and knocks ${[...new Set(vic.map(q => L.P[q.j].name))].join(' & ')} to rest — roll again!`, 1800); return true; }
    while (P.toks[o.k] < o.to) { P.toks[o.k]++; Sfx.step && Sfx.step(); await wait(150); }
    return await land(pi, o.k);
  }

  // ---------------------------------------------------------------- computer players
  function threatAt(pi, abs) { if (SAFE.has(abs)) return 0; let n = 0; L.P.forEach((Q, j) => { if (j === pi) return; Q.toks.forEach((p, m) => { if (p < 0 || p > 50) return; const a = (START[j] + p) % 52, d = (abs - a + 52) % 52; if (d >= 1 && d <= 6) n++; }); }); return n; }
  function score(pi, o, mv) {
    const P = L.P[pi]; if (o.type === 'back') return 120;
    if (o.type === 'spawn') { const vic = onTrack(START[pi]).filter(q => q.j !== pi); return 70 + (vic.length ? 5 : 0); }
    const p0 = P.toks[o.k], p1 = o.to; let s = p1 / 6;
    if (p1 === 56) return 100; if (p1 > 50) return 55 + p1 / 10;
    const a1 = (START[pi] + p1) % 52, a0 = p0 <= 50 ? (START[pi] + p0) % 52 : -1;
    if (L.bombs[a1] !== undefined && L.bombs[a1] !== pi) return -200;
    if (!SAFE.has(a1) && onTrack(a1).some(q => q.j !== pi && !shielded(q.j, q.m))) s += 110;
    { const [c, r] = PATH[a1], ac = across(c, r); if (ac && !occupied(...ac.m) && !SAFE.has(absOfCell(...ac.o)) && onTrack(absOfCell(...ac.o)).some(q => q.j !== pi && !shielded(q.j, q.m))) s += 90; }
    if (SAFE.has(a1)) s += 18; if (POWER.includes(a1) && !(L.cool[a1] > L.round) && P.cards.length < 3) s += 22;
    if (a0 >= 0 && threatAt(pi, a0) && !shielded(pi, o.k)) s += 25;
    if (!shielded(pi, o.k)) s -= threatAt(pi, a1) * 22;
    return s + Math.random() * 4;
  }
  function botCard(pi) {
    const P = L.P[pi], rest = P.toks.filter(p => p < 0).length, out = P.toks.filter(p => p >= 0 && p < 56).length;
    for (const id of P.cards) {
      if ((id === 'spawn' || id === 'six') && rest && !out) return id;
      if (id === 'spawn' && rest >= 2 && Math.random() < 0.5) return id;
      if (id === 'freeze') { const lead = L.P.filter(Q => Q.i !== pi).sort((a, b) => prog(b) - prog(a))[0]; if (prog(lead) > prog(P) + 20 || Math.random() < 0.25) return id; }
      if (id === 'shield' && P.toks.some((p, k) => p >= 6 && p <= 50 && threatAt(pi, (START[pi] + p) % 52) && !shielded(pi, k))) return id;
      if (id === 'bomb' && P.toks.some((p, k) => p >= 1 && p <= 50 && !SAFE.has((START[pi] + p) % 52) && threatAt(pi, (START[pi] + p) % 52))) return id;
      if (id === 'swap' && bestSwap(pi)) return id;
      if (id === 'turbo' && out && Math.random() < 0.5) return id;
      if (id === 'pick' && out) { const b = bestPick(pi); if (b.s >= 90) return id; }
    }
    return 'roll';
  }
  function bestPick(pi) { let best = { n: 6, s: -1e9 }; for (let n = 1; n <= 6; n++) { const os = legal(pi, n, n); const s = os.length ? Math.max(...os.map(o => score(pi, o, n))) : -50; if (s > best.s) best = { n, s }; } return best; }
  function bestSwap(pi) {
    const P = L.P[pi]; let best = null;
    P.toks.forEach((p, k) => { if (p < 0 || p > 50) return; const a = (START[pi] + p) % 52;
      L.P.forEach((Q, j) => { if (j === pi) return; Q.toks.forEach((q, m) => { if (q < 0 || q > 50 || shielded(j, m)) return; const b = (START[j] + q) % 52, mine = (b - START[pi] + 52) % 52, theirs = (a - START[j] + 52) % 52;
        if (mine > 50 || theirs > 50) return; const gain = (mine - p) + (q - theirs); if (gain >= 18 && (!best || gain > best.gain)) best = { k, j, m, gain }; }); }); });
    return best;
  }
  const prog = Q => Q.toks.reduce((s, p) => s + (p < 0 ? 0 : p), 0);

  // ---------------------------------------------------------------- power cards
  async function useCard(pi, id) {
    const P = L.P[pi], C0 = CARDS[id]; P.cards.splice(P.cards.indexOf(id), 1); L.stats.used++;
    await banner(`${C0.icon} ${P.name} plays ${C0.name}!`, C0.desc, 1300);
    const mine = f => P.toks.map((p, k) => ({ p, k })).filter(f);
    if (id === 'six') return { forced: 6 };
    if (id === 'turbo') return { turbo: true };
    if (id === 'pick') { const b = bestPick(pi); const n = await choose(pi, '🎯 Pick your number', [1, 2, 3, 4, 5, 6].map(n => ({ label: `🎲 ${n}`, value: n })), () => b.n); return { forced: n }; }
    if (id === 'spawn') { const t = mine(o => o.p < 0)[0]; if (t) { P.toks[t.k] = 0; await wait(300); await land(pi, t.k); } return {}; }
    if (id === 'freeze') { const opts = L.P.filter(Q => Q.i !== pi).map(Q => ({ label: `❄️ Freeze ${Q.name}`, value: Q.i })); const v = await choose(pi, '❄️ Who skips their next turn?', opts, () => L.P.filter(Q => Q.i !== pi).sort((a, b) => prog(b) - prog(a))[0].i);
      L.P[v].frozen = true; await banner(`❄️ ${L.P[v].name} is frozen!`, 'They skip their next turn.', 1300); return {}; }
    if (id === 'shield') { const c = mine(o => o.p >= 0 && o.p < 56); const v = await choose(pi, '🛡️ Shield which token?', c.map(o => ({ label: `🛡️ Token ${o.k + 1} (${o.p > 50 ? 'home column' : `${o.p} steps out`})`, value: o.k, tok: o.k })), () => c.slice().sort((a, b) => b.p - a.p)[0].k);
      P.shield[v] = 2; return {}; }
    if (id === 'bomb') { const c = mine(o => o.p >= 1 && o.p <= 50 && !SAFE.has((START[pi] + o.p) % 52)); const v = await choose(pi, '💣 Plant the bomb under which token?', c.map(o => ({ label: `💣 Under token ${o.k + 1}`, value: o.k, tok: o.k })), () => c.slice().sort((a, b) => threatAt(pi, (START[pi] + b.p) % 52) - threatAt(pi, (START[pi] + a.p) % 52))[0].k);
      L.bombs[(START[pi] + P.toks[v]) % 52] = pi; L.stats.bombs++; return {}; }
    if (id === 'swap') { const bs = bestSwap(pi), c = mine(o => o.p >= 0 && o.p <= 50);
      const k = await choose(pi, '🔄 Swap which of your tokens?', c.map(o => ({ label: `🔄 Token ${o.k + 1}`, value: o.k, tok: o.k })), () => (bs ? bs.k : c[0].k));
      const tg = []; L.P.forEach((Q, j) => { if (j === pi) return; Q.toks.forEach((q, m) => { if (q >= 0 && q <= 50 && !shielded(j, m)) tg.push({ j, m, q }); }); });
      const pick = await choose(pi, '🔄 Swap with which rival token?', tg.map(o => ({ label: `🔄 ${L.P[o.j].name}'s token (${o.q} steps out)`, value: o.j * 4 + o.m, rival: o })), () => (bs ? bs.j * 4 + bs.m : tg[0].j * 4 + tg[0].m));
      const j = Math.floor(pick / 4), m = pick % 4, a = (START[pi] + P.toks[k]) % 52, b = (START[j] + L.P[j].toks[m]) % 52;
      const mine2 = (b - START[pi] + 52) % 52, theirs2 = (a - START[j] + 52) % 52;
      if (mine2 > 50 || theirs2 > 50) { await banner('🔄 The swap fizzles…', 'That swap would skip past a home column.', 1300); return {}; }
      P.toks[k] = mine2; L.P[j].toks[m] = theirs2; Sfx.whoosh && Sfx.whoosh(); await banner('🔄 Swapped!', `${P.name} and ${L.P[j].name} trade places.`, 1300); return {}; }
    return {};
  }
  function cardOff(pi, id) {
    const P = L.P[pi], t = P.toks;
    if (id === 'spawn') return !t.some(p => p < 0);
    if (id === 'shield') return !t.some(p => p >= 0 && p < 56);
    if (id === 'bomb') return !t.some(p => p >= 1 && p <= 50 && !SAFE.has((START[pi] + p) % 52));
    if (id === 'swap') return !t.some(p => p >= 0 && p <= 50) || !L.P.some((Q, j) => j !== pi && Q.toks.some((q, m) => q >= 0 && q <= 50 && !shielded(j, m)));
    if (id === 'turbo' || id === 'pick') return !t.some(p => p >= 0 && p < 56) && id === 'turbo';
    return false;
  }

  // ---------------------------------------------------------------- a turn
  async function rollDie(pi, forced) {
    const v = forced || R.int(1, 6);
    if (Settings.test || L.aborted) return v;
    L.ui.die = { v: R.int(1, 6), t: 0, rolling: true, pi }; Sfx.tone && Sfx.tone(300, 0.08, 'square', 0.03);
    await wait(650); L.ui.die = { v, t: 0, rolling: false, pi }; Sfx.tone && Sfx.tone(700, 0.1, 'triangle', 0.05); await wait(350);
    return v;
  }
  async function turn(pi) {
    const P = L.P[pi]; L.cur = pi; L.stats.turns++;
    P.shield = P.shield.map(s => Math.max(0, s - 1));
    if (P.frozen) { P.frozen = false; await banner(`❄️ ${P.name} is frozen`, 'Turn skipped!', 1300); return; }
    let forced = 0, turbo = false;
    const opts = [{ label: '🎲 Roll the die', value: 'roll' }].concat(P.cards.map(id => ({ label: `${CARDS[id].icon} Use ${CARDS[id].name}`, value: id, desc: CARDS[id].desc, off: cardOff(pi, id) })));
    const pickC = opts.length > 1 ? await choose(pi, `${P.name}'s turn`, opts, () => { const c = botCard(pi); return opts.some(o => o.value === c && !o.off) ? c : 'roll'; }) : 'roll';
    if (L.aborted) return;
    if (pickC !== 'roll') { const r = await useCard(pi, pickC); forced = r.forced || 0; turbo = !!r.turbo; }
    if (P.toks.filter(p => p === 56).length >= L.goal) { L.over = true; L.winner = pi; return; }
    let sixes = 0, rolls = 0, tries = 0;
    for (;;) {
      if (L.aborted) return; rolls++;
      const v = await rollDie(pi, forced); forced = 0;
      if (v === 6) sixes++; else sixes = 0;
      if (sixes === 3) { await banner('😵 Three 6s in a row!', `${P.name}'s turn is over.`, 1300); return; }
      const mv = turbo ? v * 2 : v; turbo = false;
      const os = legal(pi, v, mv);
      let extra = false;
      if (!os.length) { L.stats.stuck = (L.stats.stuck || 0) + 1; await banner(`🎲 ${v}${mv !== v ? ` ×2 = ${mv}` : ''}`, 'No token can move.', 1000); }
      else {
        const o = os.length === 1 && !P.human ? os[0] : await choose(pi, `🎲 You rolled ${v}${mv !== v ? ` ⚡ = ${mv}` : ''} — choose a move`, os.map(q => ({ label: q.label, value: q, tok: q.k })), () => os.slice().sort((a, b) => score(pi, b, mv) - score(pi, a, mv))[0]);
        if (L.aborted) return;
        extra = await perform(pi, o);
      }
      if (P.toks.filter(p => p === 56).length >= L.goal) { L.over = true; L.winner = pi; return; }
      // classic house rule: with every token at rest you get up to 3 tries to roll a 6
      if (!os.length && v !== 6 && P.toks.every(p => p < 0 || p === 56) && tries < 2) { tries++; await banner(`🎲 Try again (${tries + 1}/3)`, 'All your tokens are at rest — 3 tries to roll a 6.', 700); continue; }
      if (!(extra || v === 6) || rolls >= 6) return;
      log(`🎲 ${P.name} rolls again!`); L.ui.again = { t: 0, pi }; await wait(450);
    }
  }

  // ---------------------------------------------------------------- minigames
  async function minigame() {
    const elig = g => g.mode !== 'duel' && !Shell.isBrawl(g) && !g.long && g.type !== 'Marathon' && !g.noBoard;
    let pool = MG.list.filter(g => elig(g) && !L.played.includes(g.id)).map(g => g.id); if (!pool.length) pool = MG.list.filter(elig).map(g => g.id);
    const id = R.pick(pool); L.played.push(id);
    await banner('🎮 Minigame time!', `${MG.byId[id].name} — 1st place wins 2 power cards, 2nd wins 1.`, 2200);
    const pl = L.P.map(Q => ({ id: Q.i, name: Q.name, color: Q.color, human: Q.human, el: Q.el }));
    let res = null;
    if (Settings.test) res = await MG.run(id, pl, [0, 1, 2, 3], {});
    else { Shell.busy = true; Shell.cv.style.visibility = 'hidden'; try { res = await MG.run(id, pl, [0, 1, 2, 3], {}); } catch (e) { console.error(e); } Shell.cv.style.visibility = 'visible'; Shell.busy = false; Shell.mute = 12; Music.back = 'board'; Music.play('board'); }
    if (!res || res.quit || !res.scores) { await banner('Minigame skipped', 'No cards this time.', 1200); return; }
    const place = Shell.placesOf(res.scores);
    for (const Q of L.P) { const n = place[Q.i] === 1 ? 2 : place[Q.i] === 2 ? 1 : 0; const got = []; for (let q = 0; q < n; q++) { const c = R.pick(CARD_IDS); if (addCard(Q.i, c)) got.push(c); }
      if (got.length) await banner(`🏆 ${Q.name} ${place[Q.i] === 1 ? 'wins' : 'comes 2nd'}!`, `Power card${got.length > 1 ? 's' : ''}: ${got.map(c => `${CARDS[c].icon} ${CARDS[c].name}`).join(', ')}`, 1500); }
  }

  // ---------------------------------------------------------------- the game
  async function run() {
    if (!Settings.test && L.P.some(Q => Q.human)) {
      await banner('🎲 LUDO!', `Bring ${L.goal === 4 ? 'all 4' : L.goal} of your tokens home first.` + ' Roll a 6 to bring a token out of rest.', 3000);
      await banner('💥 Three ways to kill', 'Land on a rival · count BACK your roll onto a rival (your token stays) · land side by side across a lane with the middle square empty.', 3600);
      await banner('🎁 Power cards', 'Gift squares and minigames give power cards. Use one before you roll.', 2600);
    }
    while (!L.over && !L.aborted) {
      L.round++;
      for (let pi = 0; pi < 4 && !L.over && !L.aborted; pi++) await turn(pi);
      if (!L.over && !L.aborted && L.round % MG_EVERY === 0) await minigame();
      if (L.round > 400) break;
    }
    if (L.aborted) return;
    L.order = L.P.map(Q => Q.i).sort((a, b) => (b === L.winner) - (a === L.winner) || L.P[b].toks.filter(p => p === 56).length - L.P[a].toks.filter(p => p === 56).length || prog(L.P[b]) - prog(L.P[a]));
    L.phase = 'end'; Sfx.star && Sfx.star();
    if (!Settings.test) { const c = Shell.seats[L.winner] && Shell.seats[L.winner].char; if (c !== undefined) { Shell.rec.wins[c] = (Shell.rec.wins[c] || 0) + 1; Shell.save && Shell.save('rec'); } }
  }
  function start(players, opts = {}) {
    L = { P: players.map((p, i) => ({ i, name: p.name, color: p.color, human: !!p.human, el: p.el, toks: [-1, -1, -1, -1], cards: [], shield: [0, 0, 0, 0], frozen: false })),
      goal: opts.ludoGoal || 4, round: 0, cur: 0, over: false, winner: -1, aborted: false, paused: false, phase: 'play', bombs: {}, cool: {}, waits: [], ui: {}, log: [], played: [], t: 0,
      stats: { turns: 0, kills: 0, back: 0, side: 0, bombed: 0, cards: 0, used: 0, bombs: 0 } };
    L.disp = L.P.map((Q, j) => Q.toks.map((_, k) => spotOf(j, k)));
    L.P.forEach(Q => addCard(Q.i, R.pick(CARD_IDS))); // everyone starts with one card
    Ludo.game = L;
    if (!Settings.test) { Shell.go('ludo'); Music.back = 'board'; Music.play('board'); }
    L.done = run().catch(e => { console.error('ludo', e); L.phase = 'end'; L.order = [0, 1, 2, 3]; });
    return L;
  }

  // ---------------------------------------------------------------- per frame
  function update(dt) {
    if (!L) return; L.t += dt;
    const dev = i => (Board.devOf ? Board.devOf(i) : {});
    if (L.phase === 'end') { if (L.t > 1 && Shell.anyA()) { Ludo.game = null; L = null; Shell.go('menu'); } return; }
    if (Shell.any('start')) { L.paused = !L.paused; Sfx.click && Sfx.click(); }
    if (L.paused) { if (Shell.any('b')) { L.aborted = true; L.waits.forEach(w => w.res()); L.waits = []; if (L.ui.choice) { const c = L.ui.choice; L.ui.choice = null; c.res(c.opts[0].value); } Ludo.game = null; L = null; Shell.go('menu'); } return; }
    // timers
    const anyHumanA = L.P.some(Q => Q.human && dev(Q.i).a);
    for (const w of L.waits.slice()) { w.left -= dt; if (w.left <= 0 || (w.skip && anyHumanA && w.left < 9e9 && L.ui.banner && L.ui.banner.t > 0.35)) { L.waits.splice(L.waits.indexOf(w), 1); w.res(); } }
    if (L.ui.banner) L.ui.banner.t += dt;
    // choices
    const ch = L.ui.choice;
    if (ch) { ch.t += dt;
      const n = ch.opts.length, step = d => { for (let q = 0; q < n; q++) { ch.sel = (ch.sel + d + n) % n; if (!ch.opts[ch.sel].off) break; } };
      if (ch.human) { const e = dev(ch.pi); if (e.up || e.left) { step(-1); Sfx.click && Sfx.click(); } if (e.down || e.right) { step(1); Sfx.click && Sfx.click(); } if (e.a && ch.t > 0.25 && !ch.opts[ch.sel].off) { L.ui.choice = null; Sfx.click && Sfx.click(); ch.res(ch.opts[ch.sel].value); } }
      else if (ch.t > 0.6) { L.ui.choice = null; ch.res(ch.bot); } }
    // smooth token movement
    L.P.forEach((Q, j) => Q.toks.forEach((_, k) => { const s = spotOf(j, k), D = L.disp[j][k]; D.x += (s.x - D.x) * Math.min(1, dt * 14); D.y += (s.y - D.y) * Math.min(1, dt * 14); D.lift = Math.min(14, Math.hypot(s.x - D.x, s.y - D.y) * 0.5); }));
    if (L.ui.die) L.ui.die.t += dt;
    if (L.ui.die && L.ui.die.rolling && Math.floor(L.ui.die.t * 14) !== L.ui.die.f) { L.ui.die.f = Math.floor(L.ui.die.t * 14); L.ui.die.v = R.int(1, 6); }
  }

  // ---------------------------------------------------------------- drawing
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  function starShape(g, x, y, R1, R2) { g.beginPath(); for (let a = 0; a < 10; a++) { const r = a % 2 ? R2 : R1, an = -Math.PI / 2 + a * Math.PI / 5; g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } g.closePath(); }
  function drawBoard(g, t) {
    // wooden table
    const tb = g.createLinearGradient(0, 0, 0, 720); tb.addColorStop(0, '#7a4a28'); tb.addColorStop(1, '#4a2a14'); g.fillStyle = tb; g.fillRect(0, 0, 1280, 720);
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; for (let y = 10; y < 720; y += 26) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1280; x += 80) g.lineTo(x, y + Math.sin(x * 0.01 + y) * 4); g.stroke(); }
    const W = C * 15;
    g.fillStyle = 'rgba(0,0,0,0.4)'; rr(g, BX - 6, BY + 4, W + 20, W + 14, 14); g.fill();
    g.fillStyle = '#fbf8f0'; rr(g, BX - 10, BY - 10, W + 20, W + 20, 14); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 4; g.stroke();
    // yards
    for (let q = 0; q < 4; q++) { const [ox, oy] = YARD[q], x = BX + ox * C, y = BY + oy * C;
      g.fillStyle = QCOL[q]; g.fillRect(x, y, 6 * C, 6 * C); g.strokeStyle = '#222'; g.lineWidth = 2; g.strokeRect(x, y, 6 * C, 6 * C);
      g.fillStyle = '#fffdf6'; rr(g, x + C * 0.8, y + C * 0.8, C * 4.4, C * 4.4, 18); g.fill(); g.strokeStyle = QDARK[q]; g.lineWidth = 3; g.stroke();
      for (let k = 0; k < 4; k++) { const sx = x + (2 + (k % 2) * 2) * C, sy = y + (2 + Math.floor(k / 2) * 2) * C; g.fillStyle = QLIGHT[q]; g.beginPath(); g.arc(sx, sy, C * 0.62, 0, 7); g.fill(); g.strokeStyle = QCOL[q]; g.lineWidth = 3; g.stroke(); }
      if (L.cur === q && L.phase === 'play') { g.save(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.setLineDash([14, 10]); g.lineDashOffset = -t * 30; g.strokeRect(x + 4, y + 4, 6 * C - 8, 6 * C - 8); g.restore(); } }
    // track squares
    const cell = (c, r, fill) => { const x = BX + c * C, y = BY + r * C; g.fillStyle = fill; g.fillRect(x, y, C, C); g.strokeStyle = '#3a3a3a'; g.lineWidth = 1.5; g.strokeRect(x, y, C, C); };
    PATH.forEach(([c, r], a) => { const st = START.indexOf(a); cell(c, r, st >= 0 ? QCOL[st] : '#ffffff'); });
    HOME.forEach((H, q) => H.forEach(([c, r]) => cell(c, r, QCOL[q])));
    // the 4 home columns lead in from the edge square in the middle of each arm
    cell(7, 0, '#ffffff'); cell(14, 7, '#ffffff'); cell(7, 14, '#ffffff'); cell(0, 7, '#ffffff');
    // safe stars, start arrows
    SAFE.forEach(a => { const [c, r] = PATH[a], p = px(c, r); if (START.includes(a)) { g.fillStyle = '#fff'; starShape(g, p.x, p.y, 13, 6); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1.5; g.stroke(); } else { starShape(g, p.x, p.y, 15, 7); g.strokeStyle = '#7a7a7a'; g.lineWidth = 2.5; g.stroke(); } });
    // power squares (gift boxes); faded while recharging
    POWER.forEach(a => { const [c, r] = PATH[a], p = px(c, r), on = !(L.cool[a] > L.round); g.save(); g.globalAlpha = on ? 1 : 0.35; if (on) MGH.glow(g, p.x, p.y, 30, 'rgba(200,120,255,0.5)');
      g.fillStyle = '#b05aff'; rr(g, p.x - 14, p.y - 10, 28, 24, 4); g.fill(); g.fillStyle = '#ffd84a'; g.fillRect(p.x - 3, p.y - 10, 6, 24); g.fillRect(p.x - 14, p.y - 2, 28, 5); g.fillStyle = '#d88aff'; rr(g, p.x - 16, p.y - 16, 32, 8, 3); g.fill();
      g.fillStyle = '#fff'; g.font = '900 13px Arial'; g.textAlign = 'center'; g.fillText('?', p.x, p.y + 10); g.restore(); });
    // bombs
    for (const [a, o] of Object.entries(L.bombs)) { const [c, r] = PATH[a], p = px(c, r); g.save(); g.fillStyle = QCOL[o]; g.globalAlpha = 0.35 + 0.2 * Math.sin(t * 6); g.beginPath(); g.arc(p.x, p.y, 20, 0, 7); g.fill(); g.globalAlpha = 1; g.font = '24px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('💣', p.x, p.y); g.restore(); }
    // the centre: four triangles
    const cx0 = BX + 6 * C, cy0 = BY + 6 * C, cc = { x: BX + 7.5 * C, y: BY + 7.5 * C }, tri = (q, a, b) => { g.fillStyle = QCOL[q]; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(cc.x, cc.y); g.closePath(); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 2; g.stroke(); };
    const tl = { x: cx0, y: cy0 }, tr = { x: cx0 + 3 * C, y: cy0 }, br = { x: cx0 + 3 * C, y: cy0 + 3 * C }, bl = { x: cx0, y: cy0 + 3 * C };
    tri(0, tl, bl); tri(1, tl, tr); tri(2, tr, br); tri(3, br, bl);
    MGH.glow(g, cc.x, cc.y, 40, 'rgba(255,255,255,0.5)'); g.fillStyle = '#ffd84a'; starShape(g, cc.x, cc.y, 14, 6); g.fill();
    // a flash line for sideways / backward kills
    if (L.ui.side) { const S = L.ui.side; S.t += 1 / 60; if (S.t > 1) L.ui.side = null; else { g.save(); g.globalAlpha = 1 - S.t; g.strokeStyle = '#ff3a3a'; g.lineWidth = 8; g.shadowColor = '#ff3a3a'; g.shadowBlur = 18; g.beginPath(); g.moveTo(S.a.x, S.a.y); g.lineTo(S.b.x, S.b.y); g.stroke(); g.restore(); } }
  }
  function pawn(g, j, k, x, y, lift, hi) {
    const Q = L.P[j], col = QCOL[j], dark = QDARK[j], y2 = y - lift;
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(x + 2, y + 12, 13, 5, 0, 0, 7); g.fill();
    if (hi) { g.save(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.shadowColor = '#ffe680'; g.shadowBlur = 14; g.beginPath(); g.arc(x, y + 4, 19 + Math.sin(L.t * 8) * 2, 0, 7); g.stroke(); g.restore(); }
    const bd = g.createLinearGradient(x - 12, 0, x + 12, 0); bd.addColorStop(0, Char.shade ? Char.shade(col, 0.25) : col); bd.addColorStop(1, dark); g.fillStyle = bd;
    g.beginPath(); g.moveTo(x - 13, y2 + 12); g.quadraticCurveTo(x - 9, y2 - 2, x - 5, y2 - 6); g.lineTo(x + 5, y2 - 6); g.quadraticCurveTo(x + 9, y2 - 2, x + 13, y2 + 12); g.closePath(); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 2; g.stroke();
    g.fillStyle = dark; g.beginPath(); g.ellipse(x, y2 + 12, 13, 4, 0, 0, 7); g.fill(); g.stroke();
    try { Char.draw(g, x, y2 - 13, 10, Q.el.id, Q.color, { headOnly: true, noArms: true, noFeet: true, noShadow: true, mood: MGH.persona ? MGH.persona('happy', Q.el.id) : 'happy', seed: j * 4 + k }); } catch (e) { g.fillStyle = col; g.beginPath(); g.arc(x, y2 - 13, 9, 0, 7); g.fill(); }
    if (Q.shield[k] > 0) { g.save(); g.strokeStyle = 'rgba(120,220,255,0.9)'; g.lineWidth = 3; g.fillStyle = 'rgba(120,220,255,0.18)'; g.beginPath(); g.arc(x, y2, 22, 0, 7); g.fill(); g.stroke(); g.restore(); }
  }
  function drawTokens(g) {
    const ch = L.ui.choice, hiTok = new Set();
    let ghost = null, victim = null;
    if (ch && ch.pi !== undefined) { const o = ch.opts[ch.sel]; ch.opts.forEach(q => { if (q.tok !== undefined) hiTok.add(ch.pi * 4 + q.tok); });
      if (o && o.value && typeof o.value === 'object') { const v = o.value;
        if (v.type === 'move') { const p = v.to; ghost = p <= 50 ? px(...PATH[(START[ch.pi] + p) % 52]) : p <= 55 ? px(...HOME[ch.pi][p - 51]) : { x: BX + 7.5 * C, y: BY + 7.5 * C }; }
        if (v.type === 'spawn') ghost = px(...PATH[START[ch.pi]]);
        if (v.type === 'back') victim = px(...PATH[v.target]); }
      if (o && o.rival) { const c2 = cellOf(o.rival.j, o.rival.m); if (c2) victim = px(c2.c, c2.r); } }
    if (ghost) { g.save(); g.strokeStyle = QCOL[ch.pi]; g.lineWidth = 4; g.setLineDash([6, 5]); g.lineDashOffset = -L.t * 20; g.beginPath(); g.arc(ghost.x, ghost.y, 19, 0, 7); g.stroke(); g.restore(); }
    const list = []; L.P.forEach((Q, j) => Q.toks.forEach((_, k) => list.push({ j, k, d: L.disp[j][k] })));
    list.sort((a, b) => a.d.y - b.d.y).forEach(o => { const sel = ch && ch.opts[ch.sel] && ch.opts[ch.sel].tok === o.k && ch.pi === o.j; pawn(g, o.j, o.k, o.d.x, o.d.y, (o.d.lift || 0) + (sel ? 6 + Math.abs(Math.sin(L.t * 8)) * 6 : 0), hiTok.has(o.j * 4 + o.k)); });
    if (victim) { g.save(); g.strokeStyle = '#ff2a2a'; g.lineWidth = 4; const r = 20 + Math.sin(L.t * 10) * 3; g.beginPath(); g.arc(victim.x, victim.y, r, 0, 7); g.moveTo(victim.x - r - 6, victim.y); g.lineTo(victim.x + r + 6, victim.y); g.moveTo(victim.x, victim.y - r - 6); g.lineTo(victim.x, victim.y + r + 6); g.stroke(); g.restore(); }
    if (L.ui.boom) { const B = L.ui.boom; B.t += 1 / 60; if (B.t > 0.8) L.ui.boom = null; else { g.save(); g.globalAlpha = 1 - B.t / 0.8; MGH.glow(g, B.x, B.y, 30 + B.t * 80, 'rgba(255,200,80,0.9)'); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, d = B.t * 70; g.fillStyle = B.col; g.beginPath(); g.arc(B.x + Math.cos(a) * d, B.y + Math.sin(a) * d, 5, 0, 7); g.fill(); } g.restore(); } }
  }
  const T = (g, s, x, y, size, col, align = 'left', weight = 'bold') => { g.font = `${weight} ${size}px Arial, sans-serif`; g.textAlign = align; g.fillStyle = col; g.fillText(s, x, y); };
  function wrapT(g, s, x, y, w, lh, size, col) { g.font = `bold ${size}px Arial, sans-serif`; g.fillStyle = col; g.textAlign = 'left'; const words = String(s).split(' '); let line = '', yy = y; for (const wd of words) { const tst = line ? line + ' ' + wd : wd; if (g.measureText(tst).width > w && line) { g.fillText(line, x, yy); line = wd; yy += lh; } else line = tst; } if (line) g.fillText(line, x, yy); return yy + lh; }
  function drawCards(g) {
    const pos = [[16, 14], [984, 14], [984, 586], [16, 586]];
    L.P.forEach((Q, j) => { const [x, y] = pos[j], cur = L.cur === j && L.phase === 'play';
      g.save(); g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 12; g.fillStyle = cur ? 'rgba(40,24,80,0.92)' : 'rgba(20,12,44,0.82)'; rr(g, x, y, 280, 120, 16); g.fill(); g.restore();
      g.fillStyle = QCOL[j]; rr(g, x, y, 14, 120, 7); g.fill(); g.strokeStyle = cur ? QCOL[j] : 'rgba(255,255,255,0.2)'; g.lineWidth = cur ? 4 : 2; rr(g, x, y, 280, 120, 16); g.stroke();
      try { Char.draw(g, x + 52, y + 50, 26, Q.el.id, Q.color, { headOnly: true, noArms: true, noFeet: true, noShadow: true, mood: MGH.persona ? MGH.persona(L.phase === 'end' && L.winner === j ? 'cheer' : 'happy', Q.el.id) : 'happy', seed: j }); } catch (e) { /* ignore */ }
      T(g, Q.name, x + 92, y + 30, 19, Q.color); T(g, `${QNAME[j]}${Q.human ? '' : ' · CPU'}`, x + 268, y + 30, 13, QLIGHT[j], 'right');
      const home = Q.toks.filter(p => p === 56).length, out = Q.toks.filter(p => p >= 0 && p < 56).length, rest = Q.toks.filter(p => p < 0).length;
      T(g, `🏁 ${home}/4 home`, x + 92, y + 58, 17, '#ffe680'); T(g, `🏃 ${out} out · 💤 ${rest} at rest`, x + 92, y + 80, 13, '#d8d0ff');
      Q.cards.forEach((id, q) => { g.fillStyle = 'rgba(255,255,255,0.12)'; rr(g, x + 92 + q * 40, y + 88, 34, 26, 6); g.fill(); g.font = '18px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(CARDS[id].icon, x + 109 + q * 40, y + 108); });
      if (Q.frozen) { g.fillStyle = '#fff'; g.font = '24px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.fillText('❄️', x + 254, y + 106); } });
  }
  function drawPanels(g, t) {
    // left: the turn panel (die + choices)
    const x = 16, y = 148, w = 280, h = 426, Q = L.P[L.cur];
    g.fillStyle = 'rgba(14,10,36,0.86)'; rr(g, x, y, w, h, 16); g.fill(); g.strokeStyle = QCOL[L.cur]; g.lineWidth = 3; rr(g, x, y, w, h, 16); g.stroke();
    T(g, `Round ${L.round}`, x + 16, y + 28, 16, '#c8c0ff'); const left = MG_EVERY - (L.round % MG_EVERY || MG_EVERY); T(g, left === 0 ? '🎮 minigame after this round' : `🎮 minigame in ${left + 1} rounds`, x + w - 14, y + 28, 12, '#ffd8a0', 'right');
    T(g, `${Q.name}'s turn`, x + 16, y + 58, 22, Q.color);
    // the die
    const D = L.ui.die, dx = x + w - 62, dy = y + 64; if (D) { const rot = D.rolling ? Math.sin(D.t * 30) * 0.4 : 0; g.save(); g.translate(dx, dy); g.rotate(rot); g.fillStyle = '#fff'; rr(g, -26, -26, 52, 52, 10); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 3; g.stroke();
      const pip = (a, b) => { g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(a * 13, b * 13, 5, 0, 7); g.fill(); }; const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }; (P[D.v] || []).forEach(([a, b]) => pip(a, b)); g.restore(); }
    const ch = L.ui.choice;
    if (ch) { let yy = wrapT(g, ch.title, x + 16, y + 118, w - 32, 22, 17, '#ffe680') + 4;
      ch.opts.forEach((o, k) => { if (yy > y + h - 40) return; const on = k === ch.sel; g.fillStyle = o.off ? 'rgba(255,255,255,0.05)' : on ? QCOL[ch.pi] : 'rgba(255,255,255,0.1)'; g.font = 'bold 14px Arial'; const lines = []; { let line = ''; for (const wd of o.label.split(' ')) { const tst = line ? line + ' ' + wd : wd; if (g.measureText(tst).width > w - 52 && line) { lines.push(line); line = wd; } else line = tst; } lines.push(line); }
        const hh = 12 + lines.length * 18; rr(g, x + 12, yy, w - 24, hh, 10); g.fill(); if (on) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
        lines.forEach((ln, q) => T(g, ln, x + 24, yy + 21 + q * 18, 14, o.off ? 'rgba(255,255,255,0.35)' : '#fff')); yy += hh + 6; });
      const o = ch.opts[ch.sel]; if (o && o.desc && yy < y + h - 30) wrapT(g, o.desc, x + 16, yy + 12, w - 32, 17, 13, '#c8c0ff');
      if (ch.human) T(g, '◀ ▶ choose · Ⓐ confirm', x + w / 2, y + h - 14, 13, '#fff', 'center'); else T(g, `${L.P[ch.pi].name} is thinking…`, x + w / 2, y + h - 14, 13, '#c8c0ff', 'center'); }
    // right: event log and the rules at a glance
    const rx = 984; g.fillStyle = 'rgba(14,10,36,0.86)'; rr(g, rx, y, w, h, 16); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; rr(g, rx, y, w, h, 16); g.stroke();
    T(g, '📜 What happened', rx + 16, y + 28, 16, '#ffe680'); let ly = y + 52; L.log.slice(-6).forEach(s => { ly = wrapT(g, s, rx + 16, ly, w - 32, 16, 12, '#e8e0ff') + 4; });
    T(g, 'Ways to kill', rx + 16, y + h - 96, 14, '#ff8a8a'); wrapT(g, '💥 land on it · 🔙 count back your roll · ↔️ side by side across a lane (middle square empty). ☆ squares are safe.', rx + 16, y + h - 76, w - 32, 15, 12, '#d8d0ff');
  }
  function draw(g) {
    if (!L) return; const t = L.t;
    drawBoard(g, t); drawTokens(g); drawCards(g); drawPanels(g, t);
    const B = L.ui.banner;
    if (B) { const a = Math.min(1, B.t * 6); g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(14,10,36,0.9)'; rr(g, 340, 300, 600, 120, 20); g.fill(); g.strokeStyle = '#ffe680'; g.lineWidth = 3; rr(g, 340, 300, 600, 120, 20); g.stroke();
      T(g, B.title, 640, 342, 28, '#ffe680', 'center'); if (B.sub) wrapT2(g, B.sub, 640, 372, 560, 20, 16, '#fff'); g.restore(); }
    if (L.paused) { g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(0, 0, 1280, 720); T(g, '⏸ Paused', 640, 320, 48, '#fff', 'center'); T(g, 'Start: resume   ·   B: quit to the menu', 640, 380, 22, '#ffe680', 'center'); }
    if (L.phase === 'end') {
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, 1280, 720); g.fillStyle = 'rgba(20,12,44,0.95)'; rr(g, 360, 120, 560, 480, 24); g.fill(); g.strokeStyle = '#ffe680'; g.lineWidth = 4; rr(g, 360, 120, 560, 480, 24); g.stroke();
      T(g, `🏆 ${L.P[L.winner] ? L.P[L.winner].name : ''} wins Ludo!`, 640, 180, 34, '#ffe680', 'center');
      (L.order || []).forEach((j, k) => { const Q = L.P[j], yy = 230 + k * 80; g.fillStyle = 'rgba(255,255,255,0.08)'; rr(g, 400, yy, 480, 66, 14); g.fill(); g.fillStyle = QCOL[j]; rr(g, 400, yy, 12, 66, 6); g.fill();
        T(g, `${k + 1}`, 440, yy + 44, 30, ['#ffd34d', '#d8e0f0', '#e8a060', '#a898c8'][k], 'center');
        try { Char.draw(g, 500, yy + 34, 24, Q.el.id, Q.color, { headOnly: true, noArms: true, noFeet: true, noShadow: true, mood: MGH.persona ? MGH.persona(k === 0 ? 'cheer' : 'happy', Q.el.id) : 'happy', seed: j }); } catch (e) { /* ignore */ }
        T(g, Q.name, 540, yy + 42, 22, Q.color); T(g, `🏁 ${Q.toks.filter(p => p === 56).length}/4`, 860, yy + 42, 20, '#fff', 'right'); });
      T(g, `Kills: ${L.stats.kills + L.stats.back + L.stats.side} · Bombs: ${L.stats.bombed} · Cards played: ${L.stats.used}`, 640, 570, 15, '#c8c0ff', 'center');
      T(g, 'Ⓐ back to the menu', 640, 650, 20, '#fff', 'center'); }
  }
  function wrapT2(g, s, cx, y, w, lh, size, col) { g.font = `bold ${size}px Arial, sans-serif`; g.fillStyle = col; g.textAlign = 'center'; const words = String(s).split(' '); let line = '', yy = y; for (const wd of words) { const tst = line ? line + ' ' + wd : wd; if (g.measureText(tst).width > w && line) { g.fillText(line, cx, yy); line = wd; yy += lh; } else line = tst; } if (line) g.fillText(line, cx, yy); }

  return { start, update, draw, game: null, _rules: { legal, across, PATH, HOME, START, SAFE }, get L() { return L; } };
})();

// ---------------------------------------------------------------- hook into the board menu and the shell
(() => {
  BD.MAPS.ludo = { name: 'Ludo', icon: '🎲', blurb: 'Classic Ludo + 3 ways to kill, power cards and minigames', theme: {}, setup() {} };
  const st0 = Board.start;
  Board.start = function (players, opts = {}) { if (opts.map === 'ludo') return Ludo.start(players, opts); return st0.call(this, players, opts); };
  Shell.scr_ludo = function (g, dt) { if (!Ludo.game) { this.go('menu'); return; } Ludo.update(dt); Ludo.draw(g); };
})();
