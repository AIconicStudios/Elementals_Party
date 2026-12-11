'use strict';
// 🎲 LUDO — the classic cross-shaped board, played with the Party Print token chips.
//  • Four tokens each start at rest in your corner yard. A 6 brings one out onto your start square. All four can be out at once.
//  • Roll first, count after: every 6 rolls again (6, 6, 4 …) — or press Ⓑ after a 6 to stop and keep what you have.
//    Then spend each roll on whichever token you like, or add rolls together.
//  • Go once round, up your coloured home column and into the middle (exact roll needed).
//  • KILL a rival by landing on it, by COUNTING BACK onto it (from anywhere — out of a home column, back past your own
//    start, using one roll or several added together) or by a SLIDE: level with it across a lane, middle square empty.
//    The killer always takes the victim's square and keeps its progress: 2+ squares behind your start is the end of your
//    route (straight into your home column next), but the ONE square just behind your start isn't on it — from there
//    the token goes round again.
//  • Home columns aren't safe: you can count into a rival's column (or deeper into it) to make a kill. Your token then sits
//    there and counts back out later. Kill a rival sitting in YOUR column and you're in your home column.
//  • Each landing kills once: land on a rival OR slide across to one — never both. A slide kill is always a choice.
//  • A forward move only kills on its final square: land on a rival with rolls still to come and you may pass by and keep
//    counting with that token. A token that moves forward can't count back in the same turn (and vice versa) — but a
//    token that has just come out is neutral, and your other tokens can still count back to kill.
//  • Every roll must be used: if no way of playing uses them all, the whole turn counts for nothing. A token that kills
//    rests for the rest of the turn, so a kill is only on offer if your other tokens can still use every roll left.
//  • A token coming out may also pass a rival on the start square and keep counting. Bombs, like kills, only go off on a
//    token's FINAL square. Counting back (or into a rival's column) is only ever to kill — and you can always decline it.
//  • Only ☆ star squares are safe. BLOCKADE: two or more of your tokens on one track square make a wall nobody can pass —
//    and two of your tokens on one square of your own home column protect each other there too.
//  • When someone gets all their tokens home, they choose: everyone else plays on for the places, or the game ends.
//  • Only minigame wins hand out power cards — hold just ONE: Lucky Six, Turbo, Shield, Free Spawn, Bomb, Freeze.
//    A shielded token can't be killed and smothers any bomb it lands on.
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
  // every new game puts the players in different corners (so you play from every seat, behind anyone): player j sits in
  // board corner QM[j]; the per-player tables below are re-dealt from the fixed board ones
  const BASE = { START: START.slice(), HOME: HOME.slice(), YARD: YARD.slice(), QCOL: QCOL.slice(), QDARK: QDARK.slice(), QLIGHT: QLIGHT.slice(), QNAME: QNAME.slice() };
  const SEATS = { START, HOME, YARD, QCOL, QDARK, QLIGHT, QNAME };
  let QM = [0, 1, 2, 3], QINV = [0, 1, 2, 3];
  function seatQ(qm) { QM = qm.slice(); QINV = [0, 1, 2, 3].map(b => QM.indexOf(b)); Object.keys(SEATS).forEach(n => { for (let j = 0; j < 4; j++) SEATS[n][j] = BASE[n][QM[j]]; }); }
  const CARDS = {
    six: { icon: '🎲', name: 'Lucky Six', desc: 'Your first roll is a 6 (and you roll again).' },
    turbo: { icon: '⚡', name: 'Turbo', desc: 'Your first roll moves double.' },
    shield: { icon: '🛡️', name: 'Shield', desc: 'One token can\'t be killed or blown up by bombs for your next 2 turns.' },
    spawn: { icon: '🏠', name: 'Free Spawn', desc: 'Bring a token out of rest without a 6.' },
    bomb: { icon: '💣', name: 'Bomb', desc: 'Plant a bomb under one of your tokens. The next rival to land there goes back to rest.' },
    freeze: { icon: '❄️', name: 'Freeze', desc: 'A rival skips their next turn.' },
  };
  const CARD_IDS = Object.keys(CARDS);
  // 🌀 UNHINGED LUDO extras: wild cards, ❓ mystery boxes on the track and a CHAOS event at the start of every round
  Object.assign(CARDS, {
    rocket: { icon: '🚀', name: 'Rocket', desc: 'One token blasts 8 squares forward (it can kill where it lands).' },
    swap: { icon: '🔄', name: 'Swap', desc: 'Swap one of your tokens with any rival token on the track.' },
    quake: { icon: '🌋', name: 'Quake', desc: 'Every rival token on the track is shaken 3 squares back.' },
  });
  const WILD_IDS = CARD_IDS.concat(['rocket', 'swap', 'quake', 'rocket', 'swap']);
  const WILD_BOX = [4, 10, 17, 23, 30, 36, 43, 49];
  const deck = () => (L && L.wild ? WILD_IDS : CARD_IDS);
  const bName = ow => (L.P[ow] ? L.P[ow].name : 'a 🌀 chaos');
  const px = (c, r) => ({ x: BX + c * C + C / 2, y: BY + r * C + C / 2 });
  let L = null;
  const wait = ms => TG.wait(L, ms), banner = (a, b, ms) => TG.banner(L, a, b, ms), choose = (pi, t, o, b) => TG.choose(L, pi, t, o, b), log = s => TG.log(L, s);
  const names = list => [...new Set(list.map(o => L.P[o.j].name))].join(' & ');

  // ---------------------------------------------------------------- positions
  // A token's position p (per player pi): -1 = resting in the yard · 0..50 = steps along its own route round the track ·
  // 51..55 = its own home column · 56 = home. Two extra places only reachable by kills:
  //   PRE (99) = the track square just behind its own start (counting back past the start lands there). It is NOT on
  //              your home route (that turns off 2 squares behind your start), so from it the token goes round again · 100 + q*5 + d = inside RIVAL q's home column, d squares in (it got there by a kill).
  const PRE = 99, colCode = (q, d) => 100 + q * 5 + d, mouth = q => (START[q] + 50) % 52;
  const absOfP = (pi, p) => (p === PRE ? (START[pi] + 51) % 52 : p >= 0 && p <= 50 ? (START[pi] + p) % 52 : -1);
  const colOfP = (pi, p) => (p >= 51 && p <= 55 ? { q: pi, d: p - 51 } : p >= 100 ? { q: Math.floor((p - 100) / 5), d: (p - 100) % 5 } : null);
  const cellP = (pi, p) => { const a = absOfP(pi, p); if (a >= 0) return PATH[a]; const cq = colOfP(pi, p); return cq ? HOME[cq.q][cq.d] : null; };
  const pFromAbs = (pi, a) => { const d = (a - START[pi] + 52) % 52; return d === 51 ? PRE : d; };
  const onBoard = p => p >= 0 && p !== 56;
  // how far along a position is (for the computer players and tie-breaks)
  const prg = (pi, p) => (p < 0 ? -6 : p === PRE ? 0 : p >= 100 ? pFromAbs(pi, mouth(Math.floor((p - 100) / 5))) : p);
  function cellOf(pi, k) {
    const p = L.P[pi].toks[k], cl = cellP(pi, p); if (!cl) return null;
    const a = absOfP(pi, p); return { c: cl[0], r: cl[1], abs: a >= 0 ? a : undefined, home: a < 0 };
  }
  function spotOf(pi, k) {
    const p = L.P[pi].toks[k];
    if (p < 0) { const [ox, oy] = YARD[pi]; return { x: BX + (ox + 2 + (k % 2) * 2) * C, y: BY + (oy + 2 + Math.floor(k / 2) * 2) * C + 8 }; }
    if (p === 56) { const cx = BX + 7.5 * C, cy = BY + 7.5 * C, d = 0.85 * C, dir = [[-1, 0], [0, -1], [1, 0], [0, 1]][pi], perp = [-dir[1], dir[0]], o = (k - 1.5) * 0.38 * C; return { x: cx + dir[0] * d + perp[0] * o, y: cy + dir[1] * d + perp[1] * o + 8 }; }
    const cl = cellOf(pi, k), base = px(cl.c, cl.r); base.y += 8;
    const here = tokensAt(cl.c, cl.r).map(o => o.j * 4 + o.m);
    const n = here.length, idx = here.indexOf(pi * 4 + k); if (n <= 1) return base;
    const a = idx / n * Math.PI * 2; return { x: base.x + Math.cos(a) * 9, y: base.y + Math.sin(a) * 6 };
  }
  const tokensAt = (c, r) => { const out = []; L.P.forEach((Q, j) => Q.toks.forEach((p, m) => { const cl = cellP(j, p); if (cl && cl[0] === c && cl[1] === r) out.push({ j, m }); })); return out; };
  const onTrack = abs => { const out = []; L.P.forEach((Q, j) => Q.toks.forEach((p, m) => { if (absOfP(j, p) === abs) out.push({ j, m }); })); return out; };
  const occupied = (c, r) => tokensAt(c, r).length > 0;
  const absOfCell = (c, r) => PATH.findIndex(([a, b]) => a === c && b === r);
  function across(c, r) {
    if ((c === 6 || c === 8) && (r <= 5 || r >= 9)) return { o: [14 - c, r], m: [7, r] };
    if ((r === 6 || r === 8) && (c <= 5 || c >= 9)) return { o: [c, 14 - r], m: [c, 7] };
    return null;
  }
  const shielded = (j, m) => L.P[j].shield[m] > 0;
  // a blockade: 2+ tokens of one player on one track square. Returns the owner, or -1.
  const wallAt = abs => { const n = [0, 0, 0, 0]; onTrack(abs).forEach(o => n[o.j]++); return n.findIndex(c => c >= 2); };
  const rivalsAt = (pi, abs) => SAFE.has(abs) || wallAt(abs) >= 0 ? [] : onTrack(abs).filter(o => o.j !== pi && !shielded(o.j, o.m));
  // a blockade in a home column: two or more of the column OWNER's tokens on one of its squares. Returns the owner, or -1.
  function colWall(c, r) {
    for (let q = 0; q < 4; q++) { const k = HOME[q].findIndex(([a, b]) => a === c && b === r); if (k < 0) continue;
      return L.P[q] && L.P[q].toks.filter(p => p === 51 + k).length >= 2 ? q : -1; }
    return -1;
  }
  // the rivals a token standing at p would kill there (track: not on a ☆ star or a wall; home columns: anywhere but a wall)
  function victimsAt(pi, p) {
    const a = absOfP(pi, p); if (a >= 0) return rivalsAt(pi, a);
    const cl = cellP(pi, p); if (!cl || p === 56) return [];
    if (colWall(cl[0], cl[1]) >= 0) return []; // a blockade in your own home column protects it
    return tokensAt(cl[0], cl[1]).filter(o => o.j !== pi && !shielded(o.j, o.m));
  }
  // a sideways (slide) kill from track square `abs`: the rival level across the lane, middle square empty. Your token slides
  // onto its square and carries on along its own route from there.
  function slideFrom(pi, abs) {
    if (abs < 0) return null;
    const [c, r] = PATH[abs], ac = across(c, r); if (!ac || occupied(...ac.m)) return null;
    const oa = absOfCell(...ac.o); if (oa < 0) return null; const vic = rivalsAt(pi, oa); if (!vic.length) return null;
    return { abs: oa, to: pFromAbs(pi, oa), vic };
  }
  // what landing at p kills: { vic (direct), slide, to (where the killer ends up) } or null
  // a rival's bomb at track square a that would go off under token k (a shielded token is safe from bombs)
  const bombAt = (pi, a, k) => a >= 0 && L.bombs[a] !== undefined && L.bombs[a] !== pi && !(k >= 0 && shielded(pi, k));
  function killInfo(pi, p, k = -1) {
    if (p === 56 || p < 0) return null;
    const a = absOfP(pi, p), bomb = bombAt(pi, a, k);
    const vic = victimsAt(pi, p), sl = a >= 0 && !vic.length ? slideFrom(pi, a) : null; // one kill per landing: a direct kill never slides too
    if (bomb && !vic.length) return null; // an empty bomb square: you just blow up
    const sb = sl && bombAt(pi, sl.abs, k);
    return vic.length || sl ? { vic, slide: sl, to: bomb || sb ? -1 : sl ? sl.to : p, bomb: bomb || sb } : null;
  }
  function addCard(pi, id) { const P = L.P[pi]; if (P.cards.length >= L.maxCards) return false; P.cards.push(id); L.stats.cards++; return true; }

  // ---------------------------------------------------------------- moving: forward and counting back
  // forward paths of n steps from p. Normally a token follows its own route; it can also turn INTO a rival's home column at
  // its mouth (or go deeper inside one it is already in) — but only when that move ends in a kill (ko = kill only).
  function fwdPaths(pi, p, n) {
    const out = [];
    const rec = (cur, mode, left, path, ko) => {
      if (!left) { out.push({ path, ko }); return; }
      const nx = [];
      if (mode === 'in') { const cq = colOfP(pi, cur); if (cq && cq.q !== pi && cq.d < 4) nx.push([colCode(cq.q, cq.d + 1), 'in', true]); }
      else if (cur === PRE) nx.push([0, 'norm', ko]);
      else if (cur >= 100) { const cq = colOfP(pi, cur); nx.push([cq.d > 0 ? colCode(cq.q, cq.d - 1) : pFromAbs(pi, mouth(cq.q)), 'norm', ko]); }
      else if (cur >= 0 && cur < 56) {
        nx.push([cur + 1, 'norm', ko]);
        const a = absOfP(pi, cur); if (a >= 0) for (let q = 0; q < 4; q++) if (q !== pi && mouth(q) === a) nx.push([colCode(q, 0), 'in', true]);
      }
      nx.forEach(([np, md, k2]) => { if (np === 56 && left > 1) return; rec(np, md, left - 1, path.concat([np]), k2); });
    };
    if (p < 0 || p === 56) return out;
    rec(p, 'norm', n, [], false);
    if (p >= 100) { const cq = colOfP(pi, p); if (cq.d < 4) rec(colCode(cq.q, cq.d + 1), 'in', n - 1, [colCode(cq.q, cq.d + 1)], true); }
    return out;
  }
  // counting back n steps from p (always kill-only): back along the track, past your own start, out of a home column, or
  // into a home column at its mouth.
  function backPaths(pi, p, n) {
    const out = [];
    const rec = (cur, mode, left, path) => {
      if (!left) { out.push({ path, ko: true }); return; }
      const nx = [];
      if (mode === 'in' || cur >= 100) { const cq = colOfP(pi, cur); if (cq && cq.d < 4) nx.push([colCode(cq.q, cq.d + 1), 'in']); }
      else if (cur === 0) nx.push([PRE, 'norm']);
      else if (cur === PRE) nx.push([50, 'norm']);
      else if (cur >= 51 && cur <= 55) nx.push([cur - 1, 'norm']);
      else if (cur >= 1 && cur <= 50) {
        nx.push([cur - 1, 'norm']);
        const a = absOfP(pi, cur); for (let q = 0; q < 4; q++) if (q !== pi && mouth(q) === a) nx.push([colCode(q, 0), 'in']);
      }
      nx.forEach(([np, md]) => rec(np, md, left - 1, path.concat([np])));
    };
    if (p < 0 || p === 56) return out;
    rec(p, 'norm', n, []);
    return out;
  }
  // no token may pass a blockade (not even its owner); you may land only on your own one
  function blocked(pi, path) {
    for (let q = 0; q < path.length; q++) { const a = absOfP(pi, path[q]);
      if (a < 0) { const cl = path[q] !== 56 && cellP(pi, path[q]); if (cl) { const w = colWall(cl[0], cl[1]); if (w >= 0 && w !== pi) return true; } continue; } // rivals can't pass or land on a home-column blockade (its owner can)
      const w = wallAt(a); if (w < 0) continue; if (q < path.length - 1 || w !== pi) return true; }
    return false;
  }

  // ---------------------------------------------------------------- the moves your rolls allow
  // pool: the rolls ({v, mv, used}); locked: tokens that already killed this turn; must: a token that passed a rival without
  // killing and has to keep counting (or -1). Single rolls, plus any 2+ rolls added together for kills.
  function genOpts(pi, pool, locked, must, dir = L.dir || {}) {
    const P = L.P[pi], out = [], seen = new Set(), free = pool.map((r, i) => i).filter(i => !pool[i].used);
    const canF = k => dir[k] !== 'b', canB = k => dir[k] !== 'f'; // a token's direction is fixed for the turn once it moves
    const tokOK = k => !locked.has(k) && (must < 0 || k === must);
    const firstAt = k => { const p = P.toks[k]; return P.toks.findIndex((q, m) => q === p && tokOK(m)) === k; };
    const add = (o, key) => { if (seen.has(key)) return; seen.add(key); out.push(o); };
    const vals = ris => ris.map(i => pool[i].mv).sort((a, b) => b - a).join('+');
    // single rolls
    free.forEach(ri => { const r = pool[ri];
      P.toks.forEach((p, k) => { if (!tokOK(k) || !firstAt(k)) return;
        if (p < 0) { const w = wallAt(START[pi]); if (r.v === 6 && must < 0 && (w < 0 || w === pi)) add({ type: 'spawn', k, to: 0, ris: [ri] }, `s|${r.v}`); return; }
        if (p === 56) return;
        if (canF(k)) fwdPaths(pi, p, r.mv).forEach(f => { if (blocked(pi, f.path)) return; const to = f.path[f.path.length - 1]; if (f.ko && !killInfo(pi, to, k)) return;
          add({ type: 'move', k, to, path: f.path, ko: f.ko, ris: [ri] }, `m|${p}|${to}|${f.ko}|${r.mv}`); });
        if (canB(k)) backPaths(pi, p, r.mv).forEach(f => { if (blocked(pi, f.path)) return; const to = f.path[f.path.length - 1]; if (!killInfo(pi, to, k)) return;
          add({ type: 'back', k, to, path: f.path, ko: true, ris: [ri] }, `b|${p}|${to}|${r.mv}`); }); }); });
    // rolls added together (2 or more) — counting back to a kill, or counting into a home column to a kill
    if (free.length >= 2) {
      const subs = []; for (let mask = 1; mask < 1 << free.length; mask++) { const ris = free.filter((_, b) => mask >> b & 1); if (ris.length >= 2) subs.push(ris); }
      const done = new Set();
      subs.forEach(ris => { const key = vals(ris); if (done.has(key)) return; done.add(key); const sum = ris.reduce((s, i) => s + pool[i].mv, 0);
        P.toks.forEach((p, k) => { if (!tokOK(k) || !firstAt(k) || p < 0 || p === 56) return;
          if (canB(k)) backPaths(pi, p, sum).forEach(f => { if (blocked(pi, f.path)) return; const to = f.path[f.path.length - 1]; if (!killInfo(pi, to, k)) return;
            add({ type: 'back', k, to, path: f.path, ko: true, ris }, `b|${p}|${to}|${key}`); });
          if (canF(k)) fwdPaths(pi, p, sum).forEach(f => { if (!f.ko || blocked(pi, f.path)) return; const to = f.path[f.path.length - 1]; if (!killInfo(pi, to, k)) return;
            add({ type: 'move', k, to, path: f.path, ko: true, ris }, `m|${p}|${to}|true|${key}`); }); }); });
    }
    return out;
  }
  function legal(pi, roll, locked) { return genOpts(pi, [Object.assign({}, roll, { used: false })], locked, -1); }

  // ---------------------------------------------------------------- the leftover-roll rule
  // Every roll must be used: if no way of playing uses them all, the whole turn counts for nothing. A token that kills rests
  // for the rest of the turn. Kills you could decline count as declinable here: a slide kill is a choice, and a forward move
  // that lands on a rival with rolls still to come can pass by and keep counting (only its final square kills).
  // The ways a move can play out: 'plain' (no kill), 'kill' (direct), 'slide', 'pass' (keep counting), 'stay' (skip the slide).
  // a forward move or a token coming out may stop on a square only for now and keep counting with the same token: a kill (or
  // a bomb) only happens on a token's FINAL square
  const passable = o => (o.type === 'move' && !o.ko) || o.type === 'spawn';
  function variants(pi, o) {
    const ki = killInfo(pi, o.to, o.k), bomb = bombAt(pi, absOfP(pi, o.to), o.k);
    if (!ki) return bomb && passable(o) && o.to !== 56 ? ['plain', 'pass'] : ['plain'];
    if (ki.vic.length) return passable(o) && o.to !== 56 ? ['kill', 'pass'] : ['kill'];
    return o.type === 'back' || o.ko ? ['slide'] : ['slide', 'stay'];
  }
  const isKill = v => v === 'kill' || v === 'slide';
  // play variant v of move o on the board (for trying things out): returns { lock, must }
  function applyV(pi, o, v) {
    const P = L.P[pi]; P.toks[o.k] = o.to; const bombHere = bombAt(pi, absOfP(pi, o.to), o.k);
    if (v === 'pass') return { lock: false, must: o.k };
    if (v === 'plain' || v === 'stay') { if (bombHere && v === 'plain') P.toks[o.k] = -1; return { lock: false, must: -1 }; }
    const ki = killInfo(pi, o.to, o.k); if (!ki) return { lock: false, must: -1 };
    if (v === 'kill') { ki.vic.forEach(w => { L.P[w.j].toks[w.m] = -1; }); if (ki.bomb) P.toks[o.k] = -1; }
    else { ki.slide.vic.forEach(w => { L.P[w.j].toks[w.m] = -1; }); P.toks[o.k] = ki.bomb ? -1 : ki.slide.to; }
    return { lock: P.toks[o.k] >= 0, must: -1 };
  }
  const nextDir = (dir, o) => { const d = Object.assign({}, dir); if (o.type === 'spawn') delete d[o.k]; else d[o.k] = o.type === 'back' ? 'b' : 'f'; return d; };
  let budget = 0;
  // can these rolls (left) all still be used, by some order of moves?
  function canSpend(pi, left, locked, dir, must = -1) {
    if (!left.length) return true; if (++budget > 2500) return true;
    const pool = left.map(r => ({ v: r.v, mv: r.mv, used: false })), opts = genOpts(pi, pool, locked, must, dir);
    for (const o of opts) for (const v of variants(pi, o)) { if (tryV(pi, o, v, pool.filter((_, i) => !o.ris.includes(i)), locked, dir)) return true; }
    return false;
  }
  // would playing move o as variant v leave the rolls `rest` usable?
  function tryV(pi, o, v, rest, locked, dir) {
    const snap = L.P.map(Q => Q.toks.slice()), r = applyV(pi, o, v), lk = new Set(locked); if (r.lock) lk.add(o.k);
    const ok = canSpend(pi, rest, lk, nextDir(dir, o), r.must); L.P.forEach((Q, j) => { Q.toks = snap[j]; }); return ok;
  }
  function spendable(pi, pool, locked) { budget = 1800; const left = pool.filter(r => !r.used).map(r => ({ v: r.v, mv: r.mv })); return canSpend(pi, left, locked, L.dir || {}); }
  const leftAfter = o => L.pool.filter((r, i) => !r.used && !o.ris.includes(i));
  const killsIf = (pi, o) => !!killInfo(pi, o.to, o.k);
  // which of the moves on offer are allowed: o.off when no variant keeps every roll usable; o.noKill ('pass' / 'stay') when
  // only the no-kill way of playing it does; o.okV lists the variants that work
  function rules(pi, opts) {
    opts.forEach(o => { const vs = variants(pi, o), left = leftAfter(o);
      o.okV = left.length ? vs.filter(v => { budget = 1200; return tryV(pi, o, v, left.map(r => ({ v: r.v, mv: r.mv })), L.locked, L.dir || {}); }) : vs;
      if (!o.okV.length) { o.off = true; o.desc = vs.some(isKill) ? `Not allowed: the killer rests, and the ${left.map(r => r.mv).join(', ')} left couldn't all be used.` : `Not allowed: every roll must be used, and the ${left.map(r => r.mv).join(', ')} left couldn't be.`; }
      else if (vs.some(isKill) && !o.okV.some(isKill)) o.noKill = o.okV[0]; });
  }
  // the kill/keep-going choice at landing time: may variant v still be played from here (token k already standing on its square)?
  function okNow(pi, k, o, v) {
    const left = L.pool.filter(r => !r.used); if (!left.length) return v !== 'pass';
    budget = 1200; return tryV(pi, { type: o ? o.type : 'spawn', k, to: L.P[pi].toks[k], ko: o && o.ko }, v, left.map(r => ({ v: r.v, mv: r.mv })), L.locked, Object.assign({}, L.dir));
  }
  function label(pi, o) {
    const P = L.P[pi], dice = `🎲${o.ris.map(i => L.pool[i].mv).join('+')}`, n = o.ris.reduce((s, i) => s + L.pool[i].mv, 0), t = `Token ${o.k + 1}`;
    const ki = killInfo(pi, o.to);
    const who = ki ? names([...(ki.vic || []), ...(ki.slide ? ki.slide.vic : [])]) : '';
    const intoCol = o.ko && o.path && o.path.some(q => q >= 100) ? ' (into their home column)' : '', sl = ki && ki.slide ? ' ↔️ slides across and' : '';
    let s;
    const can = ki && ki.slide && (o.okV || []).includes('stay') ? ' — can slide across and kill' : '';
    if (o.type === 'spawn') s = `🏠 Bring a token out${ki ? (o.noKill === 'pass' ? ` — passes ${who} (no kill: keep counting)` : o.noKill === 'stay' ? ` (no slide kill: every roll must be used)` : can ? `${can} ${who}` : ` 💥 kills ${who}`) : ''}`;
    else if (o.type === 'back') s = `🔙 ${t} counts back ${n}${intoCol}${ki && ki.slide ? ' and SLIDES across' : ''}: kill ${who}`;
    else if (o.to === 56) s = `🏁 ${t} goes HOME`;
    else s = `➡️ ${t} forward ${n}${intoCol}${ki ? (o.noKill === 'pass' ? ` — passes ${who} (no kill: keep counting)` : o.noKill === 'stay' ? ' (no slide kill: every roll must be used)' : can ? `${can} ${who}` : `${sl} 💥 kills ${who}`) : ''}`;
    return `${dice}  ${s}${ki && ki.bomb ? ' 💣 (the bomb takes you too!)' : ''}`;
  }

  // ---------------------------------------------------------------- doing a move
  function sendHome(j, m, how) { const D = L.disp[j][m]; L.P[j].toks[m] = -1; L.P[j].shield[m] = 0; L.ui.boom = { x: D.x, y: D.y, t: 0, col: QCOL[j] }; Sfx.boom && Sfx.boom(); L.stats[how] = (L.stats[how] || 0) + 1; }
  // after a token arrives: returns true when it killed
  async function land(pi, k, o) {
    const P = L.P[pi], p = P.toks[k];
    if (p === 56) { Sfx.star && Sfx.star(); await banner(`🏁 ${P.name} gets a token HOME!`, `${P.toks.filter(q => q === 56).length} of ${L.goal} needed.`, 1300); return false; }
    const a = absOfP(pi, p), bombHere = bombAt(pi, a, k), vicHere = victimsAt(pi, p), left = L.pool.filter(r => !r.used);
    // stopping here only for now? A rival (or a bomb) on a square is only hit if it's this token's FINAL square, so with rolls
    // still to come you may pass by and keep counting with this token
    if (o && passable(o) && left.length && (bombHere || vicHere.length)) {
      const sOK = okNow(pi, k, o, vicHere.length ? 'kill' : 'plain'), pOK = okNow(pi, k, o, 'pass');
      if (pOK) {
        const keep = !sOK ? 'keep' : vicHere.length
          ? await choose(pi, `${P.name}: token ${k + 1} ${o.type === 'spawn' ? 'comes out onto' : 'lands on'} ${names(vicHere)}!${bombHere ? ' (💣 a bomb is here too)' : ''}`, [
            { label: `💥 Kill — stop here (this token then rests)${bombHere ? ' 💣 the bomb takes you too' : ''}`, value: 'kill' }, { label: '➡️ Don\'t kill — keep counting with this token', value: 'keep', desc: `Rolls left: ${left.map(r => r.mv).join(', ')}` }], () => (o.noKill === 'pass' || bombHere ? 'keep' : 'kill'))
          : await choose(pi, `💣 ${P.name}: token ${k + 1} stops on a bomb square!`, [
            { label: '➡️ Keep counting with this token — only your final square sets it off', value: 'keep', desc: `Rolls left: ${left.map(r => r.mv).join(', ')}` }, { label: '💥 Stop here — the bomb goes off', value: 'stop' }], () => 'keep');
        if (keep === 'keep') { L.must = k; log(`➡️ ${P.name}'s token ${k + 1} passes by and keeps counting.`); return false; }
      }
    }
    if (bombHere && vicHere.length) { const ow = L.bombs[a], vic = victimsAt(pi, p); delete L.bombs[a];
      vic.forEach(v => sendHome(v.j, v.m, o && o.type === 'back' ? 'back' : 'kills')); sendHome(pi, k, 'bombed'); MGH.shake && MGH.shake(10);
      await banner('💥💣 KABOOM!', `${P.name} hits ${names(vic)} on ${bName(ow)}'s bomb — BOTH are blown back to rest!`, 1900); return true; }
    if (bombHere) { const ow = L.bombs[a]; delete L.bombs[a]; sendHome(pi, k, 'bombed'); MGH.shake && MGH.shake(8); await banner('💣 BOOM!', `${P.name} steps on ${bName(ow)}'s bomb and is blown back to rest!`, 1700); return false; }
    if (a >= 0 && L.bombs[a] !== undefined && L.bombs[a] !== pi && shielded(pi, k)) { const ow = L.bombs[a]; delete L.bombs[a]; Sfx.thud && Sfx.thud();
      await banner('🛡️ SHIELD!', `${P.name}'s shield smothers ${bName(ow)}'s bomb — no harm done!`, 1500); }
    const ki = killInfo(pi, p, k);
    if (ki && ki.vic.length) {
      ki.vic.forEach(v => sendHome(v.j, v.m, o && o.type === 'back' ? 'back' : 'kills'));
      await banner(o && o.type === 'back' ? '🔙 HIT BACK!' : '💥 KILL!', `${P.name} takes ${names(ki.vic)}'s square and sends them back to rest!`, 1500);
      if (colOfP(pi, P.toks[k]) && colOfP(pi, P.toks[k]).q !== pi) log(`🏠 ${P.name}'s token ${k + 1} now sits in a rival's home column.`);
      return true;
    }
    if (ki && ki.slide) {
      const here = cellP(pi, p);
      // going BACK (or counting into a home column) is only legal to kill, so that slide always happens; otherwise it's a
      // choice — unless only one of the two still lets every roll be used
      let doSlide = true;
      if (o && (o.type === 'back' || o.ko)) log(`🔙 ${P.name} went back for this kill, so the slide kill happens.`);
      else {
        const sOK = okNow(pi, k, o, 'slide'), stOK = okNow(pi, k, o, 'stay');
        if (!sOK && stOK) { doSlide = false; log(`✋ No slide kill for ${P.name}: the token would rest and the rolls left couldn't all be used.`); }
        else { const v = await choose(pi, `↔️ ${P.name}: slide across onto ${names(ki.slide.vic)}?`, [
            { label: `↔️ Slide kill — send ${names(ki.slide.vic)} back to rest`, value: 'slide' }, { label: '✋ No thanks — stay where I landed', value: 'stay', desc: stOK ? undefined : 'The rolls left can\'t all be used then — they\'re lost.' }], () => (o && o.noKill === 'stay' ? 'stay' : 'slide'));
          if (v === 'stay') { doSlide = false; log(`✋ ${P.name} skips the slide kill.`); } }
      }
      if (doSlide) { L.ui.side = { a: px(...here), b: px(...PATH[ki.slide.abs]), t: 0 }; ki.slide.vic.forEach(v => sendHome(v.j, v.m, 'side')); P.toks[k] = ki.slide.to; Sfx.whoosh && Sfx.whoosh();
        await banner('↔️ SLIDE KILL!', `${P.name} slides across onto ${names(ki.slide.vic)}'s square — back to rest they go!`, 1600);
        const sa = ki.slide.abs; if (L.bombs[sa] !== undefined && L.bombs[sa] !== pi && shielded(pi, k)) { const ow = L.bombs[sa]; delete L.bombs[sa]; await banner('🛡️ SHIELD!', `…onto ${bName(ow)}'s bomb — the shield smothers it!`, 1400); }
        else if (L.bombs[sa] !== undefined && L.bombs[sa] !== pi) { const ow = L.bombs[sa]; delete L.bombs[sa]; sendHome(pi, k, 'bombed'); MGH.shake && MGH.shake(8); await banner('💣 BOOM!', `…right onto ${bName(ow)}'s bomb! Back to rest.`, 1600); }
        if (colOfP(pi, P.toks[k]) && colOfP(pi, P.toks[k]).q !== pi) log(`🏠 ${P.name}'s token ${k + 1} now sits in a rival's home column.`);
        return true; }
    }
    if (L.wild && a >= 0 && POWER.includes(a) && !(L.cool[a] > L.round) && (L.boxDepth || 0) < 2) return await mysteryBox(pi, k, a);
    if (a >= 0 && wallAt(a) === pi && onTrack(a).filter(q => q.j === pi).length === 2) { Sfx.thud && Sfx.thud(); await banner('🧱 BLOCKADE!', `${P.name} stacks two tokens — nobody can pass this square now.`, 1300); }
    else if (p >= 51 && p <= 55 && P.toks.filter(q => q === p).length === 2) { Sfx.thud && Sfx.thud(); await banner('🧱 HOME BLOCKADE!', `${P.name} stacks two tokens in their home column — rivals can't kill them or get past.`, 1400); }
    return false;
  }
  // ❓ a mystery box: something crazy happens to the token (or its owner) that lands on it
  async function slideTo(pi, k, np) { const P = L.P[pi], st = np > P.toks[k] ? 1 : -1; while (P.toks[k] !== np) { P.toks[k] += st; Sfx.step && Sfx.step(); await wait(70); } }
  async function mysteryBox(pi, k, a) {
    const P = L.P[pi], p = P.toks[k]; L.cool[a] = L.round + 2; L.stats.boxes = (L.stats.boxes || 0) + 1;
    const D = L.disp[pi][k]; L.ui.pop = { x: D.x, y: D.y, t: 0 }; Sfx.star && Sfx.star();
    const rivals = []; L.P.forEach((Q, j) => { if (j === pi) return; Q.toks.forEach((q, m) => { if (q >= 3 && q <= 50 && !SAFE.has(absOfP(j, q)) && !shielded(j, m)) rivals.push({ j, m, q }); }); });
    const pool = ['card', 'shield', 'card'];
    if (p <= 46) pool.push('rocket', 'rocket'); if (p >= 4) pool.push('banana'); if (rivals.length) pool.push('zap', 'zap');
    if (P.toks.some(q => q < 0)) pool.push('spawn'); pool.push('gold');
    const what = R.pick(pool); L.boxDepth = (L.boxDepth || 0) + 1;
    try {
      if (what === 'rocket') { await banner('❓🚀 ROCKET BOOTS!', `${P.name}'s token blasts 4 squares forward!`, 1300); MGH.shake && MGH.shake(5); await slideTo(pi, k, Math.min(50, p + 4)); return await land(pi, k, null); }
      if (what === 'banana') { await banner('❓🍌 BANANA PEEL!', `${P.name}'s token slips 3 squares back!`, 1300); await slideTo(pi, k, p - 3); return await land(pi, k, null); }
      if (what === 'zap') { const v = rivals.sort((x, y) => y.q - x.q)[0]; const V = L.P[v.j], D2 = L.disp[v.j][v.m]; L.ui.zap = { x: D2.x, y: D2.y, t: 0 }; MGH.shake && MGH.shake(8); Sfx.boom && Sfx.boom();
        await banner('❓⚡ LIGHTNING ZAP!', `Lightning strikes ${V.name}'s front-runner — knocked 5 squares back!`, 1500); await slideTo(v.j, v.m, Math.max(0, v.q - 5)); untangle(); return false; }
      if (what === 'spawn') { const m = P.toks.findIndex(q => q < 0); await banner('❓🏃 SURPRISE PARTY!', `${P.name}'s friend joins the fun — a token comes out for free!`, 1300); P.toks[m] = 0; await wait(200); await land(pi, m, null); return false; }
      if (what === 'shield') { P.shield[k] = 3; await banner('❓🛡️ BUBBLE SHIELD!', `${P.name}'s token is untouchable for 3 turns.`, 1300); return false; }
      if (what === 'gold') { const others = L.P.filter(Q => Q.i !== pi && !Q.fin); await banner('❓🎉 CONFETTI CANNON!', `Party time! ${P.name} rolls a bonus die next turn — and everyone else gets showered in confetti.`, 1500); P.bonusDie = true; L.ui.confetti = { t: 0 }; return false; }
      const c = R.pick(WILD_IDS.slice(6));
      if (addCard(pi, c)) await banner(`❓🃏 WILD CARD!`, `${P.name} grabs ${CARDS[c].icon} ${CARDS[c].name}: ${CARDS[c].desc}`, 1600);
      else { P.shield[k] = 2; await banner('❓🛡️ Hands full!', `${P.name} can't hold another card — a shield instead.`, 1300); }
      return false;
    } finally { L.boxDepth--; }
  }
  // 🌀 every round of Unhinged Ludo opens with a chaos event
  // chaos can push tokens around without a proper landing: never leave two colours sharing a non-star square
  function untangle() {
    for (let guard = 0; guard < 40; guard++) { let moved = false;
      for (const o of trackToks()) { if (SAFE.has(o.a)) continue; if (!onTrack(o.a).some(q => q.j !== o.j)) continue;
        let np = o.q; while (np < 50 && (onTrack(absOfP(o.j, np)).some(q => q.j !== o.j) && !SAFE.has(absOfP(o.j, np)))) np++;
        if (np === o.q) np = 51; L.P[o.j].toks[o.m] = np; moved = true; break; }
      if (!moved) return; }
  }
  const trackToks = () => { const out = []; L.P.forEach((Q, j) => { if (Q.fin) return; Q.toks.forEach((q, m) => { if (q >= 0 && q <= 50) out.push({ j, m, q, a: absOfP(j, q) }); }); }); return out; };
  async function chaos() {
    await chaos0(); untangle();
  }
  async function chaos0() {
    const T0 = trackToks(), evs = ['meteor', 'tornado', 'bombs', 'gift', 'conveyor', 'conveyor', 'freeout', 'swap', 'boxes'];
    let ev = R.pick(evs); if ((ev === 'tornado' || ev === 'conveyor' || ev === 'swap') && T0.length < 2) ev = R.pick(['bombs', 'gift', 'freeout', 'boxes']);
    L.ui.chaos = { ev, t: 0 }; L.stats.chaos = (L.stats.chaos || 0) + 1; Sfx.whoosh && Sfx.whoosh(); MGH.shake && MGH.shake(6);
    if (ev === 'meteor') {
      const free = []; for (let a = 0; a < 52; a++) if (!SAFE.has(a) && !START.includes(a)) free.push(a);
      const hot = R.shuffle(free).slice(0, 3); const near = T0.filter(o => !SAFE.has(o.a) && !shielded(o.j, o.m)); if (near.length && Math.random() < 0.5) hot[0] = R.pick(near).a;
      L.ui.meteor = { cells: hot, t: 0 };
      await banner('🌀 CHAOS: METEOR SHOWER! ☄️', 'Three squares are about to get hit — anything standing there goes back to rest!', 2200);
      const hit = trackToks().filter(o => hot.includes(o.a) && !shielded(o.j, o.m));
      hit.forEach(o => sendHome(o.j, o.m, 'meteor')); L.ui.meteor.boom = 0; MGH.shake && MGH.shake(14); Sfx.boom && Sfx.boom();
      await banner('☄️ KA-BLAM!', hit.length ? `${[...new Set(hit.map(o => L.P[o.j].name))].join(' & ')} got flattened!` : 'Phew — nobody was standing there.', 1500); L.ui.meteor = null; return;
    }
    if (ev === 'tornado') { await banner('🌀 CHAOS: TORNADO! 🌪️', 'Every token on the track gets blown a few squares — mostly forwards!', 2000);
      for (const o of T0) { const d = R.pick([-2, -1, 1, 2, 3]); await slideTo(o.j, o.m, Math.max(0, Math.min(50, o.q + d))); } return; }
    if (ev === 'conveyor') { await banner('🌀 CHAOS: CONVEYOR BELT! ⏩', 'The whole track lurches — every token on it moves 3 squares forward!', 2000);
      for (const o of T0) await slideTo(o.j, o.m, Math.min(50, o.q + 3)); return; }
    if (ev === 'bombs') { const free = []; for (let a = 0; a < 52; a++) if (!SAFE.has(a) && !START.includes(a) && !onTrack(a).length && L.bombs[a] === undefined) free.push(a);
      R.shuffle(free).slice(0, 3).forEach(a => { L.bombs[a] = 9; });
      await banner('🌀 CHAOS: BOMB RAIN! 💣', 'Three wild bombs drop onto the track. They hit ANYONE who stops on them!', 2200); return; }
    if (ev === 'gift') { await banner('🌀 CHAOS: GIFT DROP! 🎁', 'Presents fall from the sky — everyone with room grabs a wild card!', 2000);
      L.P.forEach(Q => { if (!Q.fin) addCard(Q.i, R.pick(WILD_IDS)); }); return; }
    if (ev === 'freeout') { await banner('🌀 CHAOS: JAILBREAK! 🏃', 'The yards burst open — everyone with a resting token brings one out for free!', 2000);
      for (const Q of L.P) { if (Q.fin) continue; const m = Q.toks.findIndex(q => q < 0), w = wallAt(START[Q.i]); if (m < 0 || (w >= 0 && w !== Q.i)) continue; Q.toks[m] = 0; await wait(250); await land(Q.i, m, null); } return; }
    if (ev === 'boxes') { await banner('🌀 CHAOS: RESTOCK! ❓', 'Every mystery box refills — and the next one anybody opens is ready right now!', 1800); L.cool = {}; return; }
    // swap: the leader's front-runner trades places with the last player's
    const lead = T0.slice().sort((x, y) => y.q - x.q)[0], back = T0.filter(o => o.j !== lead.j).sort((x, y) => x.q - y.q)[0];
    if (!back) { await banner('🌀 CHAOS: …nothing?', 'The chaos fizzles out. Lucky!', 1200); return; }
    await banner('🌀 CHAOS: SWAP MEET! 🔄', `${L.P[lead.j].name}'s front-runner and ${L.P[back.j].name}'s back-marker trade places!`, 2200);
    L.P[lead.j].toks[lead.m] = pFromAbs(lead.j, back.a); L.P[back.j].toks[back.m] = pFromAbs(back.j, lead.a); Sfx.whoosh && Sfx.whoosh();
  }
  // ⭐ Star Chaser (setup option): all 4 of your tokens on the 4 different ☆ stars = TOTAL TELEPORT, every token goes home at once
  const starsHeld = pi => new Set(L.P[pi].toks.map(p => absOfP(pi, p)).filter(a => SAFE.has(a))).size;
  async function starCheck(pi) {
    if (!L.star) return false; const P = L.P[pi];
    if (P.toks.every(p => p >= 0 && p <= 50) && starsHeld(pi) === 4) {
      Sfx.star && Sfx.star(); MGH.shake && MGH.shake(6);
      await banner('🌟 TOTAL TELEPORT! 🌟', `${P.name} holds all four stars — every token teleports HOME!`, 2600);
      P.toks = [56, 56, 56, 56]; P.shield = [0, 0, 0, 0]; L.stats.teleports = (L.stats.teleports || 0) + 1; log(`🌟 ${P.name}: TOTAL TELEPORT — all four tokens home!`); await wait(600); return true;
    }
    if (starsHeld(pi) === 3 && P.toks.every(p => p >= 0 && p <= 50) && !P.starWarn) { P.starWarn = true; log(`⭐ ${P.name} sits on 3 stars — one more for TOTAL TELEPORT!`); }
    else if (starsHeld(pi) < 3) P.starWarn = false;
    return false;
  }
  async function perform(pi, o) {
    const P = L.P[pi];
    if (!L.dir) L.dir = {};
    if (o.type === 'spawn') delete L.dir[o.k]; else L.dir[o.k] = o.type === 'back' ? 'b' : 'f'; // spawning is neutral; any other move fixes the direction
    if (o.type === 'spawn') { P.toks[o.k] = 0; Sfx.whoosh && Sfx.whoosh(); log(`${P.name} brings a token out.`); await wait(300); return await land(pi, o.k, o); }
    for (const q of o.path) { P.toks[o.k] = q; Sfx.step && Sfx.step(); await wait(o.type === 'back' ? 110 : 140); }
    return await land(pi, o.k, o);
  }

  // ---------------------------------------------------------------- computer players
  function threatAt(pi, abs) { if (abs < 0 || SAFE.has(abs)) return 0; let n = 0; L.P.forEach((Q, j) => { if (j === pi) return; Q.toks.forEach(p => { const a = absOfP(j, p); if (a < 0) return; const d = (abs - a + 52) % 52; if (d >= 1 && d <= 6) n++; }); }); return n; }
  function score(pi, o) {
    const P = L.P[pi], p0 = P.toks[o.k];
    if (o.off) return -999;
    if (o.type === 'spawn') return 70 + victimsAt(pi, 0).length * 60;
    const ki = o.noKill ? null : killInfo(pi, o.to, o.k), end = ki ? ki.to : o.to;
    if (ki && o.type === 'back' && !(ki.slide ? L.spot.side : L.spot.back)) return -10; // computer players don't always spot these
    if (end === 56) return 100;
    let s = (prg(pi, end) - prg(pi, p0)) / 6;
    if (end >= 51 && end <= 55) s += 55;
    if (ki) s += 110 + (ki.vic.length + (ki.slide ? ki.slide.vic.length : 0)) * 10;
    if (ki && ki.bomb) { const vq = [...ki.vic, ...(ki.slide ? ki.slide.vic : [])].reduce((m, v) => Math.max(m, prg(v.j, L.P[v.j].toks[v.m])), 0); s = 40 + vq - prg(pi, p0); }
    const a1 = absOfP(pi, end), a0 = absOfP(pi, p0);
    if (bombAt(pi, a1, o.k)) return -200;
    if (a1 >= 0 && (wallAt(a1) === pi || onTrack(a1).some(q => q.j === pi && q.m !== o.k))) s += 20; if (a0 >= 0 && wallAt(a0) === pi) s -= 12;
    if (a1 >= 0 && SAFE.has(a1)) s += 18;
    if (L.wild && a1 >= 0 && POWER.includes(a1) && !(L.cool[a1] > L.round)) s += 16;
    if (a0 >= 0 && threatAt(pi, a0) && !shielded(pi, o.k)) s += 25;
    if (!shielded(pi, o.k)) s -= threatAt(pi, a1) * 22;
    if (o.ris.length > 1) s -= 6;
    if (L.star && a1 >= 0 && SAFE.has(a1) && P.toks.every(p => p >= 0 && p <= 50)) { const others = new Set(P.toks.filter((_, m) => m !== o.k).map(p => absOfP(pi, p)).filter(a => SAFE.has(a))); if (!others.has(a1)) s += others.size === 3 ? 1000 : others.size * 6; }
    return s + Math.random() * 4;
  }
  const prog = Q => Q.toks.reduce((s, p) => s + Math.max(0, prg(Q.i, p)), 0);
  function botCard(pi) {
    const P = L.P[pi], rest = P.toks.filter(p => p < 0).length, out = P.toks.filter(p => p >= 0 && p !== 56).length;
    for (const id of P.cards) {
      if ((id === 'spawn' || id === 'six') && rest && !out) return id;
      if (id === 'spawn' && rest >= 2 && Math.random() < 0.4) return id;
      if (id === 'freeze') { const lead = L.P.filter(Q => Q.i !== pi && !Q.fin).sort((a, b) => prog(b) - prog(a))[0]; if (lead && (prog(lead) > prog(P) + 20 || Math.random() < 0.2)) return id; }
      if (id === 'shield' && P.toks.some((p, k) => p >= 6 && p <= 50 && threatAt(pi, (START[pi] + p) % 52) && !shielded(pi, k))) return id;
      if (id === 'bomb' && P.toks.some(p => p >= 1 && p <= 50 && !SAFE.has((START[pi] + p) % 52) && threatAt(pi, (START[pi] + p) % 52))) return id;
      if (id === 'turbo' && out && Math.random() < 0.4) return id;
      if ((id === 'rocket' || id === 'quake') && !cardOff(pi, id) && Math.random() < 0.5) return id;
      if (id === 'swap' && !cardOff(pi, id) && trackToks().some(o => o.j !== pi && pFromAbs(pi, o.a) !== PRE && pFromAbs(pi, o.a) > Math.max(...P.toks.filter(p => p >= 0 && p <= 50)) + 10)) return id;
    }
    return 'roll';
  }
  function cardOff(pi, id) {
    const t = L.P[pi].toks;
    if (id === 'spawn') { const w = wallAt(START[pi]); return !t.some(p => p < 0) || (w >= 0 && w !== pi); }
    if (id === 'shield') return !t.some(p => p >= 0 && p !== 56);
    if (id === 'bomb') return !t.some(p => p >= 1 && p <= 50 && !SAFE.has((START[pi] + p) % 52));
    if (id === 'turbo') return !t.some(p => p >= 0 && p !== 56);
    if (id === 'freeze') return !L.P.some(Q => Q.i !== pi && !Q.fin);
    if (id === 'rocket') return !t.some(p => p >= 0 && p <= 42);
    if (id === 'swap') return !t.some(p => p >= 0 && p <= 50) || !trackToks().some(o => o.j !== pi);
    if (id === 'quake') return !trackToks().some(o => o.j !== pi && o.q > 0);
    return false;
  }

  // ---------------------------------------------------------------- power cards (one per turn, before rolling)
  async function useCard(pi, id) {
    const P = L.P[pi], C0 = CARDS[id]; P.cards.splice(P.cards.indexOf(id), 1); L.stats.used++;
    await banner(`${C0.icon} ${P.name} plays ${C0.name}!`, C0.desc, 1200);
    const mine = f => P.toks.map((p, k) => ({ p, k })).filter(f);
    if (id === 'six') return { forced: 6 };
    if (id === 'turbo') return { turbo: true };
    if (id === 'spawn') { const t = mine(o => o.p < 0)[0]; if (t) { P.toks[t.k] = 0; await wait(300); if (await land(pi, t.k)) L.locked.add(t.k); } return {}; }
    if (id === 'freeze') { const opts = L.P.filter(Q => Q.i !== pi && !Q.fin).map(Q => ({ label: `❄️ Freeze ${Q.name}`, value: Q.i }));
      const v = await choose(pi, '❄️ Who skips their next turn?', opts, () => L.P.filter(Q => Q.i !== pi && !Q.fin).sort((a, b) => prog(b) - prog(a))[0].i);
      L.P[v].frozen = true; await banner(`❄️ ${L.P[v].name} is frozen!`, 'They skip their next turn.', 1200); return {}; }
    if (id === 'shield') { const c = mine(o => o.p >= 0 && o.p !== 56);
      const v = await choose(pi, '🛡️ Shield which token?', c.map(o => ({ label: `🛡️ Token ${o.k + 1} (${o.p > 50 && o.p < 99 ? "home column" : o.p === PRE ? "just behind start" : o.p >= 100 ? "in a rival column" : `${o.p} steps out`})`, value: o.k, tok: o.k })), () => c.slice().sort((a, b) => b.p - a.p)[0].k);
      P.shield[v] = 2; return {}; }
    if (id === 'bomb') { const c = mine(o => o.p >= 1 && o.p <= 50 && !SAFE.has((START[pi] + o.p) % 52));
      const v = await choose(pi, '💣 Plant the bomb under which token?', c.map(o => ({ label: `💣 Under token ${o.k + 1}`, value: o.k, tok: o.k })), () => c.slice().sort((a, b) => threatAt(pi, (START[pi] + b.p) % 52) - threatAt(pi, (START[pi] + a.p) % 52))[0].k);
      L.bombs[(START[pi] + P.toks[v]) % 52] = pi; L.stats.bombs++; return {}; }
    if (id === 'rocket') { const c = mine(o => o.p >= 0 && o.p <= 42);
      const v = await choose(pi, '🚀 Rocket which token?', c.map(o => ({ label: `🚀 Token ${o.k + 1} → ${o.p + 8} steps out`, value: o.k, tok: o.k })), () => c.slice().sort((a, b) => b.p - a.p)[0].k);
      MGH.shake && MGH.shake(6); await slideTo(pi, v, P.toks[v] + 8); if (await land(pi, v, null)) L.locked.add(v); return {}; }
    if (id === 'swap') { const c = mine(o => o.p >= 0 && o.p <= 50), R0 = trackToks().filter(o => o.j !== pi);
      const v = await choose(pi, '🔄 Swap which of your tokens?', c.map(o => ({ label: `🔄 Token ${o.k + 1} (${o.p} steps out)`, value: o.k, tok: o.k })), () => c.slice().sort((a, b) => a.p - b.p)[0].k);
      const w = await choose(pi, '🔄 …with which rival token?', R0.map((o, n) => ({ label: `${L.P[o.j].name}'s token ${o.m + 1} (${pFromAbs(pi, o.a) === PRE ? 'just behind your start' : pFromAbs(pi, o.a) + ' steps along your route'})`, value: n })), () => R0.map((o, n) => ({ n, d: pFromAbs(pi, o.a) === PRE ? -1 : pFromAbs(pi, o.a) })).sort((a, b) => b.d - a.d)[0].n);
      const o = R0[w], mineA = absOfP(pi, P.toks[v]); P.toks[v] = pFromAbs(pi, o.a); L.P[o.j].toks[o.m] = pFromAbs(o.j, mineA); Sfx.whoosh && Sfx.whoosh(); untangle();
      await banner('🔄 SWAPPED!', `${P.name} and ${L.P[o.j].name} trade places!`, 1200); return {}; }
    if (id === 'quake') { MGH.shake && MGH.shake(12); Sfx.boom && Sfx.boom();
      for (const o of trackToks().filter(q => q.j !== pi && !shielded(q.j, q.m))) await slideTo(o.j, o.m, Math.max(0, o.q - 3)); untangle(); return {}; }
    return {};
  }

  // ---------------------------------------------------------------- a turn: roll everything first, then spend the rolls
  const done = pi => L.P[pi].toks.filter(p => p === 56).length >= L.goal;
  // would a computer player rather stop rolling and keep what it has? (yes when it already has a kill it is allowed to make)
  function botStop(pi) {
    const opts = genOpts(pi, L.pool, L.locked, -1); rules(pi, opts);
    return opts.some(o => !o.off && !o.noKill && killsIf(pi, o) && score(pi, o) > 60) && Math.random() < 0.8;
  }
  // a minigame prize: a hand holds one card, so with one already held you pick which to keep
  async function giveCard(pi, c) {
    const Q = L.P[pi];
    if (addCard(pi, c)) { await banner(`🏆 ${Q.name} wins the minigame!`, `Power card: ${CARDS[c].icon} ${CARDS[c].name}`, 1400); return; }
    const old = Q.cards[0];
    const v = await choose(pi, `🏆 ${Q.name} wins ${CARDS[c].icon} ${CARDS[c].name} — but you can only hold one card.`, [
      { label: `🆕 Keep the new ${CARDS[c].icon} ${CARDS[c].name}`, value: 'new', desc: CARDS[c].desc },
      { label: `✋ Keep your ${CARDS[old].icon} ${CARDS[old].name}`, value: 'old', desc: CARDS[old].desc }], () => (Math.random() < 0.5 ? 'new' : 'old'));
    if (v === 'new') { Q.cards = [c]; L.stats.cards++; log(`🃏 ${Q.name} swaps ${CARDS[old].name} for ${CARDS[c].name}.`); }
    else log(`🃏 ${Q.name} keeps ${CARDS[old].name}.`);
  }
  // someone just got their tokens home
  async function finished(pi) {
    const P = L.P[pi]; if (P.fin) return; P.fin = ++L.finCount; L.finOrder.push(pi);
    if (P.fin === 1) {
      L.winner = pi; Sfx.star && Sfx.star();
      await banner(`🏆 ${P.name} WINS!`, `${L.goal === 4 ? 'All 4' : L.goal} tokens home!`, 2000);
      L.over = true; return; // the first one home wins — straight to the final results
    } else await banner(`🏅 ${P.name} finishes #${P.fin}!`, 'All their tokens are home.', 1600);
    if (L.P.filter(Q => !Q.fin).length <= 1) L.over = true;
  }
  async function turn(pi) {
    const P = L.P[pi]; L.cur = pi; L.stats.turns++; L.pool = []; L.locked = new Set(); L.dir = {}; L.must = -1; L.spot = { back: Math.random() < SPOT, side: Math.random() < SPOT };
    P.shield = P.shield.map(s => Math.max(0, s - 1));
    if (P.frozen) { P.frozen = false; await banner(`❄️ ${P.name} is frozen`, 'Turn skipped!', 1200); return; }
    let forced = 0, turbo = false;
    if (P.cards.length) {
      const opts = [{ label: '🎲 Roll the dice', value: 'roll' }].concat(P.cards.map(id => ({ label: `${CARDS[id].icon} Use ${CARDS[id].name}`, value: id, desc: CARDS[id].desc, off: cardOff(pi, id) })));
      const c = await choose(pi, `${P.name}: play a power card first?`, opts, () => { const b = botCard(pi); return opts.some(o => o.value === b && !o.off) ? b : 'roll'; });
      if (L.aborted) return;
      if (c !== 'roll') { const r = await useCard(pi, c); forced = r.forced || 0; turbo = !!r.turbo; }
      if (done(pi)) { await finished(pi); return; }
    }
    // dice are truly random (crypto), but nobody should sit out a whole game: 7 turns stuck in the yard without a 6 → a lucky 6
    const stuck = P.toks.every(p => p < 0 || p === 56);
    if (stuck && !forced && (P.dry || 0) >= 7) { forced = 6; P.dry = 0; await banner(`🍀 ${P.name}'s luck turns!`, 'Seven turns without a 6 — here\'s one on the house.', 1500); }
    // 1) roll the dice yourself: a 6 rolls again (and again) — or press Ⓑ after a 6 to stop and keep what you've got
    for (;;) {
      if (L.aborted) return;
      const v = await TG.rollDie(L, pi, forced, { stop: L.pool.length > 0 }); forced = 0;
      if (!v) { log(`✋ ${P.name} stops rolling and keeps ${L.pool.map(r => r.mv).join(', ')}.`); break; }
      const roll = { v, mv: turbo ? v * 2 : v }; turbo = false; L.pool.push(roll);
      if (v === 6 && L.pool.length < 6) {
        if ((!P.human || Settings.test) && botStop(pi)) { log(`✋ ${P.name} keeps the 6 and stops rolling.`); break; }
        log(`🎲 ${P.name} rolls a 6 — roll again!`); continue; }
      break;
    }
    if (P.bonusDie && !L.aborted) { P.bonusDie = false; const v = await TG.rollDie(L, pi, 0, {}); if (v) { L.pool.push({ v, mv: v }); log(`🎉 ${P.name}'s confetti bonus die: ${v}`); } }
    if (L.pool.some(r => r.v === 6)) P.dry = 0; else if (stuck) P.dry = (P.dry || 0) + 1;
    log(`🎲 ${P.name} rolled ${L.pool.map(r => r.mv !== r.v ? `${r.v}⚡${r.mv}` : r.v).join(', ')}`);
    // 2) spend the rolls (one at a time, or several added together); a token that killed rests for the rest of the turn
    if (L.pool.length > 1 && !spendable(pi, L.pool, L.locked)) {
      const n = L.pool.map(r => r.mv).join(' + ');
      log(`🚫 ${P.name} can't use all of ${n} — no move this turn.`);
      await banner(`🚫 ${n}`, 'Every roll must be used — and these can\'t all be. No move this turn!', 1800); L.pool.forEach(r => { r.used = true; }); }
    while (L.pool.some(r => !r.used) && !L.aborted) {
      let opts = genOpts(pi, L.pool, L.locked, L.must);
      if (!opts.length && L.must >= 0) { L.must = -1; opts = genOpts(pi, L.pool, L.locked, -1); }
      if (!opts.length) { const left = L.pool.filter(r => !r.used).map(r => r.mv); await banner(`🎲 ${left.join(', ')}`, left.length > 1 ? 'No token can use these rolls.' : (L.P[pi].toks.every(p => p < 0 || p === 56) ? 'You need a 6 to bring a token out.' : 'No token can use this roll.'), 1000); break; }
      rules(pi, opts);
      if (opts.every(o => o.off)) { await banner('🚫 Stuck', 'No move uses every roll — no more moves this turn.', 1400); break; }
      opts.forEach(o => { o.label = label(pi, o); });
      opts.sort((a, b) => (a.off ? 1 : 0) - (b.off ? 1 : 0) || a.ris.length - b.ris.length);
      let live = opts.filter(q => !q.off);
      // counting back (or into a rival's home column) is only ever to kill, and a kill is never forced: if that's all that's
      // left, you may stay put instead (the rolls left go unused)
      if (live.length && live.every(q => q.type === 'back' || q.ko)) { const sk = { type: 'skip', ris: [], k: -1, label: '✋ Don\'t kill — stay where you are (the rolls left go unused)' }; opts.push(sk); live = live.concat([sk]); }
      const o = live.length === 1 && !P.human ? live[0] : await choose(pi, L.must >= 0 ? `Keep counting with token ${L.must + 1}` : L.pool.filter(r => !r.used).length > 1 ? 'Spend a roll — pick a die and a token' : 'Move a token',
        opts.map(q => ({ label: q.off ? `🚫 ${q.label}` : q.label, value: q, tok: q.k >= 0 ? q.k : undefined, off: !!q.off, desc: q.desc })), () => live.slice().sort((a, b) => (b.type === 'skip' ? 0 : score(pi, b)) - (a.type === 'skip' ? 0 : score(pi, a)))[0]);
      if (L.aborted) return;
      if (o.type === 'skip') { log(`✋ ${P.name} doesn't go for the kill — the rest of the rolls go unused.`); L.pool.forEach(r => { r.used = true; }); break; }
      o.ris.forEach(i => { L.pool[i].used = true; }); L.must = -1;
      const killed = await perform(pi, o);
      if (await starCheck(pi)) { await finished(pi); break; }
      if (killed && P.toks[o.k] >= 0) { L.locked.add(o.k); if (L.pool.some(r => !r.used)) log(`🔒 Token ${o.k + 1} made a kill — it rests for the rest of this turn.`); }
      if (done(pi)) { await finished(pi); break; }
    }
    L.pool = []; L.locked = new Set(); L.dir = {}; L.must = -1;
  }

  // ---------------------------------------------------------------- the game
  async function run() {
    const res = TG.resuming && TG.resuming();
    if (res) { await null; seatQ(L.qm || [0, 1, 2, 3]); L.disp = L.P.map((Q, j) => Q.toks.map((_, k) => spotOf(j, k))); await banner('💾 Welcome back!', `Round ${L.round} — picking up where you left off.`, 2000); }
    else if (!Settings.test && L.P.some(Q => Q.human)) {
      await banner('🎲 LUDO!', `Bring ${L.goal === 4 ? 'all 4' : L.goal} of your tokens home first. A 6 brings a token out — and rolls again.`, 3000);
      await banner('🎲 Roll first, count after', 'Roll 6, 6, 4? Spend each roll on any token, or add rolls together. After a 6, Ⓑ stops rolling. A token that kills rests for the turn.', 3400);
      await banner('🧱 Blockades', 'Two of your tokens on one square make a wall nobody can pass — not even you.', 3200);
      await banner('💥 Three ways to kill', 'Land on a rival · count BACK onto one (from anywhere, rolls can be added) · SLIDE across a lane (middle empty). Even home columns aren\'t safe. You take their square!', 3600);
    }
    if (!res && L.wild && !Settings.test && L.P.some(Q => Q.human)) { await banner('🌀 UNHINGED LUDO! 🌀', 'Same Ludo rules — but ❓ mystery boxes sit on the track, wild cards (🚀 🔄 🌋) are in the deck and you hold up to 2.', 3600);
      await banner('☄️ Chaos every round', 'From round 2, every round opens with a CHAOS event: meteors, tornadoes, bomb rain, jailbreaks, swaps…', 3400); }
    if (!res && L.star && !Settings.test && L.P.some(Q => Q.human)) await banner('🌟 Star Chaser is ON', 'Get all 4 of your tokens onto the 4 different ☆ stars at once — TOTAL TELEPORT takes them all home!', 3400);
    let rk = res ? L.resK : -1;
    while (!L.over && !L.aborted) {
      if (rk < 0) { L.round++; if (L.wild && L.round > 1) { await chaos(); if (L.aborted) break; } }
      const ord = L.turnOrder.slice();
      for (let k = Math.max(0, rk); k < ord.length; k++) { const pi = ord[k]; if (L.over || L.aborted) break; if (L.P[pi].fin) continue; TG.cp(L, k); await turn(pi); }
      if (!L.over && !L.aborted) TG.cp(L, ord.length); rk = -1;
      if (!L.over && !L.aborted && L.mgEvery && L.round % L.mgEvery === 0) {
        const place = await TG.minigame(L, 'the winner gets a power card.');
        if (place) { const best = Math.min(...L.P.filter(R0 => !R0.fin).map(R0 => place[R0.i]));
          for (const Q of L.P.filter(R0 => !R0.fin && place[R0.i] === best)) await giveCard(Q.i, R.pick(deck())); }
      }
      if (L.limit && L.round >= L.limit && !L.over) { await banner('⏰ Last round played!', 'Most tokens home wins — ties go to whoever has come furthest.', 2200); break; }
      if (L.round > 400) break;
    }
    if (L.aborted) return;
    const hm = j => L.P[j].toks.filter(p => p === 56).length, rest = L.P.map(Q => Q.i).filter(j => !L.P[j].fin).sort((a, b) => hm(b) - hm(a) || prog(L.P[b]) - prog(L.P[a]));
    L.order = L.finOrder.concat(rest); L.winner = L.order[0];
    L.phase = 'end'; Sfx.star && Sfx.star(); TG.recordWin(L);
  }
  function start(players, opts = {}) {
    L = TG.make(players, opts, { finCount: 0, finOrder: [], must: -1, goal: opts.ludoGoal || 4, star: !!opts.starChaser, limit: opts.ludoRounds || 0, bombs: {}, cool: {}, pool: [], locked: new Set(), spot: {}, stats: { turns: 0, kills: 0, back: 0, side: 0, bombed: 0, cards: 0, used: 0, bombs: 0 } });
    L.qm = opts.rotateColors ? R.shuffle([0, 1, 2, 3]) : [0, 1, 2, 3]; seatQ(L.qm);
    // turns always go clockwise round the board (red → green → yellow → blue corners); minigames never change it
    L.turnOrder = [0, 1, 2, 3].sort((a, b) => L.qm[a] - L.qm[b]);
    L.wild = !!opts.unhinged; POWER.length = 0; if (L.wild) WILD_BOX.forEach(a => POWER.push(a));
    L.maxCards = L.wild ? 2 : 1; L.P.forEach(Q => { Q.toks = [-1, -1, -1, -1]; Q.shield = [0, 0, 0, 0]; Q.frozen = false; Q.fin = 0; });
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
  function wildTable(g, t) {
    const bg = g.createRadialGradient(640, 360, 60, 640, 360, 820); bg.addColorStop(0, '#3a1466'); bg.addColorStop(0.6, '#160a32'); bg.addColorStop(1, '#06030f'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
    g.save(); g.translate(640, 360); g.rotate(t * 0.08);
    for (let k = 0; k < 12; k++) { g.rotate(Math.PI / 6); g.fillStyle = k % 2 ? 'rgba(255,58,240,0.06)' : 'rgba(58,240,255,0.05)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(900, -120); g.lineTo(900, 120); g.closePath(); g.fill(); }
    g.restore();
    for (let k = 0; k < 60; k++) { const x = (k * 211.7 + t * (8 + k % 5 * 4)) % 1300 - 10, y = (k * 97.3) % 720, tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + k)); g.fillStyle = `hsla(${k * 37 % 360},100%,75%,${tw * 0.7})`; g.fillRect(x, y, 2 + k % 3, 2 + k % 3); }
  }
  function drawBoard(g, t) {
    const WD = L.wild, W = C * 15;
    if (WD) wildTable(g, t); else TG.table(g);
    g.fillStyle = 'rgba(0,0,0,0.45)'; rr(g, BX - 4, BY + 8, W + 20, W + 14, 16); g.fill();
    if (WD) { g.save(); g.shadowColor = `hsl(${(t * 60) % 360},100%,60%)`; g.shadowBlur = 28; g.fillStyle = '#1a1232'; rr(g, BX - 14, BY - 14, W + 28, W + 28, 18); g.fill(); g.restore();
      g.lineWidth = 5; const ng = g.createLinearGradient(BX, BY, BX + W, BY + W); ng.addColorStop(0, '#ff3af0'); ng.addColorStop(0.5, '#3af0ff'); ng.addColorStop(1, '#ffe93a'); g.strokeStyle = ng; rr(g, BX - 14, BY - 14, W + 28, W + 28, 18); g.stroke(); }
    else { const fr = g.createLinearGradient(0, BY - 18, 0, BY + W + 18); fr.addColorStop(0, '#c8955a'); fr.addColorStop(0.5, '#8a5a2e'); fr.addColorStop(1, '#5e3a1a'); g.fillStyle = fr; rr(g, BX - 18, BY - 18, W + 36, W + 36, 18); g.fill();
      g.strokeStyle = 'rgba(255,230,180,0.5)'; g.lineWidth = 2; rr(g, BX - 15, BY - 15, W + 30, W + 30, 16); g.stroke(); }
    g.fillStyle = WD ? '#2a1f4a' : '#fbf8f0'; rr(g, BX - 6, BY - 6, W + 12, W + 12, 10); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 3; g.stroke();
    for (let q = 0; q < 4; q++) { const [ox, oy] = YARD[q], x = BX + ox * C, y = BY + oy * C;
      g.fillStyle = QCOL[q]; g.fillRect(x, y, 6 * C, 6 * C); g.strokeStyle = '#222'; g.lineWidth = 2; g.strokeRect(x, y, 6 * C, 6 * C);
      { const yg = g.createLinearGradient(x, y, x + 6 * C, y + 6 * C); yg.addColorStop(0, 'rgba(255,255,255,0.28)'); yg.addColorStop(0.5, 'rgba(255,255,255,0)'); yg.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = yg; g.fillRect(x, y, 6 * C, 6 * C); }
      if (WD) { g.save(); g.globalAlpha = 0.25; g.strokeStyle = '#fff'; g.lineWidth = 2; for (let d = -6; d < 6; d++) { g.beginPath(); g.moveTo(x + d * C, y + 6 * C); g.lineTo(x + (d + 6) * C, y); g.stroke(); } g.restore(); g.strokeStyle = '#222'; g.lineWidth = 2; g.strokeRect(x, y, 6 * C, 6 * C); }
      g.save(); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = WD ? '#1e1838' : '#fffdf6'; rr(g, x + C * 0.8, y + C * 0.8, C * 4.4, C * 4.4, 18); g.fill(); g.restore(); g.strokeStyle = QDARK[q]; g.lineWidth = 3; rr(g, x + C * 0.8, y + C * 0.8, C * 4.4, C * 4.4, 18); g.stroke();
      for (let k = 0; k < 4; k++) { const sx = x + (2 + (k % 2) * 2) * C, sy = y + (2 + Math.floor(k / 2) * 2) * C, cg = g.createRadialGradient(sx - 6, sy - 8, 2, sx, sy, C * 0.62); cg.addColorStop(0, '#fff'); cg.addColorStop(0.35, QLIGHT[q]); cg.addColorStop(1, QCOL[q]);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(sx + 1, sy + 3, C * 0.62, 0, 7); g.fill(); g.fillStyle = cg; g.beginPath(); g.arc(sx, sy, C * 0.62, 0, 7); g.fill(); g.strokeStyle = QDARK[q]; g.lineWidth = 2.5; g.stroke(); }
      if (L.cur === q && L.phase === 'play') { g.save(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.setLineDash([14, 10]); g.lineDashOffset = -t * 30; g.strokeRect(x + 4, y + 4, 6 * C - 8, 6 * C - 8); g.restore(); } }
    const cell = (c, r, fill) => { const x = BX + c * C, y = BY + r * C; g.fillStyle = fill; g.fillRect(x, y, C, C);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 2, y + 2, C - 4, 3); g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(x + 2, y + C - 5, C - 4, 3);
      g.strokeStyle = WD ? '#5a3a90' : '#3a3a3a'; g.lineWidth = 1.5; g.strokeRect(x, y, C, C); };
    PATH.forEach(([c, r], a) => { const st = START.indexOf(a); cell(c, r, st >= 0 ? QCOL[st] : WD ? (a % 2 ? '#efe4ff' : '#e2d4ff') : '#ffffff'); });
    HOME.forEach((H, q) => H.forEach(([c, r]) => cell(c, r, QCOL[q])));
    // start squares: an arrow showing the way out (not safe!)
    START.forEach((a, q) => { const [c, r] = PATH[a], p = px(c, r), d = [[1, 0], [0, 1], [-1, 0], [0, -1]][QM[q]]; g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(d[1], d[0])); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.moveTo(12, 0); g.lineTo(-6, -10); g.lineTo(-2, 0); g.lineTo(-6, 10); g.closePath(); g.fill(); g.restore(); });
    STARS.forEach(a => { const [c, r] = PATH[a], p = px(c, r); starShape(g, p.x, p.y, 15, 7); g.fillStyle = '#fff4c0'; g.fill(); g.strokeStyle = '#b08a20'; g.lineWidth = 2.5; g.stroke(); });
    POWER.forEach((a, n) => { const [c, r] = PATH[a], q = px(c, r), on = !(L.cool[a] > L.round), bob = on ? Math.sin(t * 3 + n) * 3 : 0, p = { x: q.x, y: q.y + bob }; g.save(); g.globalAlpha = on ? 1 : 0.3;
      if (on) { MGH.glow(g, q.x, q.y, 32, `hsla(${(t * 80 + n * 45) % 360},100%,65%,0.55)`); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(q.x, q.y + 15, 12 - bob, 4, 0, 0, 7); g.fill(); }
      const bg = g.createLinearGradient(0, p.y - 12, 0, p.y + 14); bg.addColorStop(0, '#d48aff'); bg.addColorStop(1, '#7a2ad8'); g.fillStyle = bg; rr(g, p.x - 14, p.y - 10, 28, 24, 4); g.fill(); g.strokeStyle = '#3a1070'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#ffd84a'; g.fillRect(p.x - 3, p.y - 10, 6, 24); g.fillStyle = '#e8a8ff'; rr(g, p.x - 16, p.y - 16, 32, 8, 3); g.fill(); g.strokeStyle = '#3a1070'; g.stroke(); g.fillStyle = '#ffd84a'; g.fillRect(p.x - 3, p.y - 16, 6, 8);
      g.fillStyle = '#fff'; g.strokeStyle = '#3a1070'; g.lineWidth = 3; g.font = '900 15px Arial'; g.textAlign = 'center'; g.strokeText('?', p.x, p.y + 9); g.fillText('?', p.x, p.y + 9);
      if (on) { const sp = (t * 1.3 + n * 0.37) % 1; g.fillStyle = '#fff'; g.globalAlpha = 1 - sp; starShape(g, p.x + 12, p.y - 14 - sp * 10, 4, 1.6); g.fill(); } g.restore(); });
    if (L.ui.meteor) { const M = L.ui.meteor; M.t += 1 / 60; M.cells.forEach((a, n) => { const p = px(...PATH[a]), pul = 0.5 + 0.5 * Math.sin(M.t * 12 + n);
        g.save(); g.fillStyle = `rgba(255,60,20,${0.25 + pul * 0.3})`; g.fillRect(p.x - C / 2, p.y - C / 2, C, C); g.strokeStyle = '#ff3a1a'; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 16 + pul * 4, 0, 7); g.moveTo(p.x - 24, p.y); g.lineTo(p.x + 24, p.y); g.moveTo(p.x, p.y - 24); g.lineTo(p.x, p.y + 24); g.stroke();
        const k = Math.min(1, M.t / 2), mx = p.x + 260 * (1 - k), my = p.y - 420 * (1 - k); if (k < 1 && M.boom === undefined) { const tg = g.createLinearGradient(mx, my, mx + 70, my - 110); tg.addColorStop(0, 'rgba(255,220,120,0.95)'); tg.addColorStop(1, 'rgba(255,80,20,0)'); g.strokeStyle = tg; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + 70, my - 110); g.stroke();
          g.fillStyle = '#5a3020'; g.beginPath(); g.arc(mx, my, 10, 0, 7); g.fill(); g.fillStyle = '#ffb040'; g.beginPath(); g.arc(mx - 2, my + 2, 5, 0, 7); g.fill(); }
        if (M.boom !== undefined) { M.boom += 1 / 60; g.globalAlpha = Math.max(0, 1 - M.boom); MGH.glow(g, p.x, p.y, 30 + M.boom * 60, 'rgba(255,160,40,0.9)'); }
        g.restore(); }); }
    for (const [a, o] of Object.entries(L.bombs)) { const [c, r] = PATH[a], p = px(c, r); g.save(); g.fillStyle = QCOL[o] || '#b05aff'; g.globalAlpha = 0.35 + 0.2 * Math.sin(t * 6); g.beginPath(); g.arc(p.x, p.y, 20, 0, 7); g.fill(); g.restore(); TG.emo(g, '💣', p.x, p.y, 22); }
    const cx0 = BX + 6 * C, cy0 = BY + 6 * C, cc = { x: BX + 7.5 * C, y: BY + 7.5 * C }, tri = (q, a, b) => { g.fillStyle = QCOL[q]; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(cc.x, cc.y); g.closePath(); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 2; g.stroke(); };
    const tl = { x: cx0, y: cy0 }, tr = { x: cx0 + 3 * C, y: cy0 }, br = { x: cx0 + 3 * C, y: cy0 + 3 * C }, bl = { x: cx0, y: cy0 + 3 * C };
    tri(QINV[0], tl, bl); tri(QINV[1], tl, tr); tri(QINV[2], tr, br); tri(QINV[3], br, bl);
    if (WD) { g.save(); g.translate(cc.x, cc.y); g.rotate(-t * 1.5); for (let s2 = 0; s2 < 5; s2++) { g.strokeStyle = `hsla(${s2 * 72 + t * 90},100%,70%,0.9)`; g.lineWidth = 3; g.beginPath(); for (let u = 0; u < 1; u += 0.05) { const an = s2 * 1.2566 + u * 4, rad = u * 30; g.lineTo(Math.cos(an) * rad, Math.sin(an) * rad); } g.stroke(); } g.restore(); }
    MGH.glow(g, cc.x, cc.y, 40, 'rgba(255,255,255,0.5)'); g.fillStyle = '#ffd84a'; starShape(g, cc.x, cc.y, 14, 6); g.fill(); g.strokeStyle = '#9a6a00'; g.lineWidth = 1.5; g.stroke();
    { const sh = g.createLinearGradient(BX, BY, BX + W, BY + W); sh.addColorStop(0, 'rgba(255,255,255,0.12)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.1)'); g.fillStyle = sh; g.fillRect(BX - 6, BY - 6, W + 12, W + 12); }
    if (L.ui.side) { const S = L.ui.side; S.t += 1 / 60; if (S.t > 1) L.ui.side = null; else { g.save(); g.globalAlpha = 1 - S.t; g.strokeStyle = '#ff3a3a'; g.lineWidth = 8; g.shadowColor = '#ff3a3a'; g.shadowBlur = 18; g.beginPath(); g.moveTo(S.a.x, S.a.y); g.lineTo(S.b.x, S.b.y); g.stroke(); g.restore(); } }
  }
  function drawTokens(g) {
    const ch = L.ui.choice, hiTok = new Set(); let ghost = null, victim = null;
    if (ch) { const o = ch.opts[ch.sel]; ch.opts.forEach(q => { if (q.tok !== undefined) hiTok.add(ch.pi * 4 + q.tok); });
      if (o && o.value && typeof o.value === 'object') { const v = o.value;
        if (v.type === 'move' || v.type === 'back') { const p = v.to, ki = v.noKill ? null : killInfo(ch.pi, p, v.k); ghost = p === 56 ? { x: BX + 7.5 * C, y: BY + 7.5 * C } : px(...cellP(ch.pi, ki && ki.to >= 0 ? ki.to : p));
          if (ki) victim = ki.slide ? px(...PATH[ki.slide.abs]) : px(...cellP(ch.pi, p)); }
        if (v.type === 'spawn') ghost = px(...PATH[START[ch.pi]]); } }
    if (ghost) { g.save(); g.strokeStyle = QCOL[ch.pi]; g.lineWidth = 4; g.setLineDash([6, 5]); g.lineDashOffset = -L.t * 20; g.beginPath(); g.arc(ghost.x, ghost.y, 19, 0, 7); g.stroke(); g.restore(); }
    for (let abs = 0; abs < 52; abs++) { const w = wallAt(abs); if (w < 0) continue; const [c, r] = PATH[abs], x = BX + c * C, y = BY + r * C;
      g.save(); g.fillStyle = QLIGHT[w]; g.globalAlpha = 0.55; g.fillRect(x + 2, y + 2, C - 4, C - 4); g.globalAlpha = 1; g.strokeStyle = QDARK[w]; g.lineWidth = 5; g.strokeRect(x + 3, y + 3, C - 6, C - 6);
      g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.strokeRect(x + 3, y + 3, C - 6, C - 6); g.restore(); }
    const list = []; L.P.forEach((Q, j) => Q.toks.forEach((_, k) => list.push({ j, k, d: L.disp[j][k] })));
    list.sort((a, b) => a.d.y - b.d.y).forEach(o => { const sel = ch && ch.opts[ch.sel] && ch.opts[ch.sel].tok === o.k && ch.pi === o.j;
      TG.chip(g, o.d.x, o.d.y, 16, L.P[o.j], QCOL[o.j], L.t, { lift: (o.d.lift || 0) + (sel ? 6 + Math.abs(Math.sin(L.t * 8)) * 6 : 0), hi: hiTok.has(o.j * 4 + o.k), shield: L.P[o.j].shield[o.k] > 0, lock: L.cur === o.j && L.locked.has(o.k) }); });
    for (let abs = 0; abs < 52; abs++) { const w = wallAt(abs); if (w < 0) continue; const p = px(...PATH[abs]), n = onTrack(abs).length; g.fillStyle = QDARK[w]; g.beginPath(); g.arc(p.x + 15, p.y - 15, 9, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.font = '900 11px Arial'; g.textAlign = 'center'; g.fillText('×' + n, p.x + 15, p.y - 11); }
    if (victim) { g.save(); g.strokeStyle = '#ff2a2a'; g.lineWidth = 4; const r = 20 + Math.sin(L.t * 10) * 3; g.beginPath(); g.arc(victim.x, victim.y, r, 0, 7); g.moveTo(victim.x - r - 6, victim.y); g.lineTo(victim.x + r + 6, victim.y); g.moveTo(victim.x, victim.y - r - 6); g.lineTo(victim.x, victim.y + r + 6); g.stroke(); g.restore(); }
    if (L.ui.pop) { const B = L.ui.pop; B.t += 1 / 60; if (B.t > 1) L.ui.pop = null; else { g.save(); g.globalAlpha = 1 - B.t; for (let q = 0; q < 12; q++) { const a = q * Math.PI / 6, d = 10 + B.t * 60; g.fillStyle = `hsl(${q * 30},100%,65%)`; starShape(g, B.x + Math.cos(a) * d, B.y - 10 + Math.sin(a) * d, 6, 2.5); g.fill(); } g.restore(); } }
    if (L.ui.zap) { const Z = L.ui.zap; Z.t += 1 / 60; if (Z.t > 0.7) L.ui.zap = null; else { g.save(); g.globalAlpha = 1 - Z.t / 0.7; g.strokeStyle = '#fff8a0'; g.shadowColor = '#ffe040'; g.shadowBlur = 20; g.lineWidth = 5; g.beginPath(); let x = Z.x + 30, y = 0; g.moveTo(x, y); while (y < Z.y) { y += 40; x += (Math.random() - 0.5) * 40; g.lineTo(y >= Z.y ? Z.x : x, Math.min(y, Z.y)); } g.stroke(); g.restore(); } }
    if (L.ui.confetti) { const F = L.ui.confetti; F.t += 1 / 60; if (F.t > 2.2) L.ui.confetti = null; else for (let q = 0; q < 70; q++) { const x = (q * 173) % 1280 + Math.sin(F.t * 3 + q) * 20, y = -20 + F.t * (260 + q % 7 * 40) - (q % 9) * 30; if (y < -10 || y > 730) continue; g.save(); g.translate(x, y); g.rotate(F.t * 5 + q); g.fillStyle = `hsl(${q * 47 % 360},95%,60%)`; g.fillRect(-5, -3, 10, 6); g.restore(); } }
    if (L.ui.boom) { const B = L.ui.boom; B.t += 1 / 60; if (B.t > 0.8) L.ui.boom = null; else { g.save(); g.globalAlpha = 1 - B.t / 0.8; MGH.glow(g, B.x, B.y, 30 + B.t * 80, 'rgba(255,200,80,0.9)'); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, d = B.t * 70; g.fillStyle = B.col; g.beginPath(); g.arc(B.x + Math.cos(a) * d, B.y + Math.sin(a) * d, 5, 0, 7); g.fill(); } g.restore(); } }
  }
  function draw(g) {
    const t = L.t;
    drawBoard(g, t); drawTokens(g);
    const pos = [[16, 14], [984, 14], [984, 586], [16, 586]].map((_, j, a) => a[QM[j]]);
    L.P.forEach((Q, j) => { if (Q.fin) Q.frozen = false; const home = Q.toks.filter(p => p === 56).length, out = Q.toks.filter(p => p >= 0 && p !== 56).length, rest = Q.toks.filter(p => p < 0).length;
      TG.card(g, L, j, pos[j][0], pos[j][1], QCOL[j], Q.fin ? `🏆 #${Q.fin} — relaxing 😎` : `🏁 ${home}/${L.goal} home · ${QNAME[j]}`, `🏃 ${out} out · 💤 ${rest} in the yard`, CARDS); });
    L.roundLabel = L.limit ? `Round ${L.round}/${L.limit}` : null; TG.choicePanel(g, L, 16, 148, 280, 426, j => QCOL[j], (g2, x, y) => {
      if (L.pool.length) { L.pool.forEach((r, k) => TG.die(g2, x + 36 + k * 44, y + 20, { v: r.v, used: r.used, mult: r.mv !== r.v ? 2 : 0 }, 36)); return y + 44; }
      if (L.ui.die && L.ui.die.pi === L.cur) { TG.die(g2, x + 40, y + 24, L.ui.die, 44); return y + 52; }
      return y; });
    if (L.wild) TG.logPanel(g, L, 984, 148, 280, 426, '🌀 Unhinged!', '❓ boxes = crazy surprises · ☄️ a CHAOS event opens every round · 🚀 🔄 🌋 wild cards, hold 2 · 💥 land / 🔙 count back / ↔️ slide to kill.');
    else TG.logPanel(g, L, 984, 148, 280, 426, 'Ways to kill', '💥 land on it · 🔙 count back onto it (rolls can be added) · ↔️ slide across a lane (middle empty) · home columns aren\'t safe! You take their square. ☆ stars safe · 🧱 walls block.');
    if (L.ui.roll) { const [ox, oy] = YARD[L.ui.roll.pi]; TG.rollBlock(g, L, BX + (ox + 3) * C, BY + (oy + 3) * C - 10, false); }
    TG.overlays(g, L, j => QCOL[j], j => `🏁 ${L.P[j].toks.filter(p => p === 56).length}/${L.goal}`, `Kills: ${L.stats.kills + L.stats.back + L.stats.side} · Bombs: ${L.stats.bombed} · Cards played: ${L.stats.used}` + (L.wild ? ` · Boxes: ${L.stats.boxes || 0} · Meteors: ${L.stats.meteor || 0}` : ''), L.wild ? 'Unhinged Ludo' : 'Ludo');
  }

  const Mod = { start, update, draw, S: null };
  return Object.assign(Mod, { _rules: { turn, colWall, blocked, victimsAt, spendable, rules, variants, starCheck, score, legal, genOpts, label, killInfo, fwdPaths, backPaths, PRE, colCode, across, slideFrom, perform, land, PATH, HOME, START, SAFE }, get L() { return L; } });
})();

(() => {
  BD.MAPS.ludo = { name: 'Ludo', icon: '🎲', blurb: 'Classic Ludo + 3 ways to kill, blockades, power cards and minigames', theme: {}, setup() {} };
  TG.mods = TG.mods || {}; TG.mods.ludo = Ludo;
  BD.MAPS.ludox = { name: 'Unhinged Ludo', icon: '🌀', blurb: 'Ludo gone wild: ❓ mystery boxes, wild cards and a CHAOS event every round', theme: {}, setup() {} };
  TG.mods.ludox = { start: (players, opts = {}) => Ludo.start(players, Object.assign({}, opts, { unhinged: true })) };
})();
