'use strict';
// 🐍 SNAKES & LADDERS — race from square 1 to square 100 on a classic hand-laid board.
//  • Roll and move; a 6 rolls again (up to 3 in a row).
//  • Stop at the foot of a ladder and climb up.
//  • Stop on a snake's head and slide down to its tail.
//  • Exact roll to reach 100; too much and you bounce back from the top.
//  • A few power cards (hold 2) from gift squares and minigame wins: Double Dice, Snake Charm, and TRAPS you
//    plant on your square (Banana Peel back 4, Bomb back 10, Freeze = lose a turn) that go off on the next rival to stop there.
//  • DUELS: land on the same square as a rival and you MAY challenge them to a 1-on-1 minigame. Win = they go back to the
//    start; lose = nothing happens. The challenger risks nothing, so it's always your choice.
//  • 10 ladders (one giant 🍀 lucky ladder) and 10 snakes (one giant 💀 devastating snake), laid out so nothing crosses.
const Snakes = (() => {
  const C = 64, BX = 320, BY = 40;
  const CARDS = {
    double: { icon: '🎲', name: 'Double Dice', desc: 'Roll two dice and move the total.' },
    charm: { icon: '🪈', name: 'Snake Charm', desc: 'Kept until needed: the next snake you land on can\'t bite you.' },
    banana: { icon: '🍌', name: 'Banana Peel', desc: 'TRAP: plant it on your square. The next rival to stop there slips back 4.' },
    bomb: { icon: '💣', name: 'Bomb', desc: 'TRAP: plant it on your square. The next rival to stop there is blasted back 10.' },
    freeze: { icon: '❄️', name: 'Freeze Trap', desc: 'TRAP: plant it on your square. The next rival to stop there is frozen and loses a turn.' },
  };
  const TRAPS = { banana: 4, bomb: 10, freeze: 0 };
  const CARD_IDS = Object.keys(CARDS);
  const SNAKE_COL = [['#3aa84a', '#f4d03a'], ['#d83a3a', '#2a2a2a'], ['#8a4ad8', '#f0e0ff'], ['#2a8ad8', '#ffe04a'], ['#e8862a', '#3a2a1a'], ['#d84a9a', '#ffd0e8'], ['#4ab8a0', '#1a4a40'], ['#a8c83a', '#4a2a1a']];
  let L = null;
  const wait = ms => TG.wait(L, ms), banner = (a, b, ms) => TG.banner(L, a, b, ms), choose = (pi, t, o, b) => TG.choose(L, pi, t, o, b), log = s => TG.log(L, s);

  // ---------------------------------------------------------------- the board
  function cellXY(n) {
    if (n <= 0) return { x: BX - 40, y: BY + 9 * C + C / 2 };
    const row = Math.floor((n - 1) / 10), k = (n - 1) % 10, col = row % 2 === 0 ? k : 9 - k;
    return { x: BX + col * C + C / 2, y: BY + (9 - row) * C + C / 2 };
  }
  const rowOf = n => Math.floor((n - 1) / 10);
  // one fixed, hand-made board: 10 ladders and 10 snakes, nothing crossing. The first of each is the GIANT one:
  // the lucky ladder runs up the left edge (20 → 81), the devastating snake down the right edge (91 → 11).
  const LADDERS = [[20, 81], [2, 22], [6, 26], [9, 29], [16, 36], [42, 62], [55, 75], [58, 78], [74, 94], [84, 98]];
  const SNAKES = [[91, 11], [99, 82], [96, 76], [88, 53], [69, 49], [64, 44], [47, 27], [38, 18], [33, 8], [24, 4]];
  const GIFT_SQ = [13, 35, 57, 67, 86];
  function layout() {
    const ladders = LADDERS.map(([foot, top], k) => ({ foot, top, cracked: false, giant: k === 0 }));
    const snakes = SNAKES.map(([head, tail], k) => { const sn = { head, tail, giant: k === 0, col: k === 0 ? ['#2a1a2e', '#e83a3a'] : SNAKE_COL[k % SNAKE_COL.length] }; sn.pts = snakePath(sn, k); return sn; });
    return { snakes, ladders, gifts: GIFT_SQ.slice() };
  }
  function snakePath(s, k) {
    const a = cellXY(s.head), b = cellXY(s.tail), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, pts = [], waves = len > 400 ? 3.5 : len > 200 ? 1.5 : 1, amp = s.giant ? 16 : Math.min(22, 12 + len * 0.03), dir = k % 2 ? 1 : -1;
    for (let q = 0; q <= 80; q++) { const u = q / 80, w = Math.sin(u * Math.PI * 2 * waves) * amp * dir * Math.min(1, u * 5, (1 - u) * 6); pts.push({ x: a.x + dx * u + nx * w, y: a.y + dy * u + ny * w }); }
    return pts;
  }
  const snakeAt = n => L.map.snakes.find(s => s.head === n), ladderAt = n => L.map.ladders.find(l => l.foot === n);
  const danger = n => L.map.snakes.filter(s => s.head > n && s.head <= n + 6).length;

  // ---------------------------------------------------------------- moving
  async function stepTo(pi, target) {
    const P = L.P[pi]; const dir = Math.sign(target - P.pos);
    while (P.pos !== target && !L.aborted) { P.pos += dir; Sfx.step && Sfx.step(); await wait(150); }
  }
  async function ride(pi, pts, to, dur) {
    if (!Settings.test && !L.aborted) { L.ui.ride = { pi, pts, t: 0, dur }; await wait(dur * 1000); L.ui.ride = null; }
    L.P[pi].pos = to; const s = cellXY(to); L.disp[pi].x = s.x; L.disp[pi].y = s.y;
  }
  async function move(pi, n) {
    const P = L.P[pi]; let target = P.pos + n, bounce = 0;
    if (target > 100) { bounce = target - 100; target = 100; }
    await stepTo(pi, target);
    if (bounce) { await banner('↩️ Bounce!', `${P.name} needs exactly ${n - bounce} — bounces back ${bounce}.`, 1000); await stepTo(pi, 100 - bounce); }
    if (P.pos === 100) return;
    await landOn(pi, 0);
  }
  async function landOn(pi, depth) {
    const P = L.P[pi], n = P.pos;
    const tr = L.traps[n];
    if (tr && tr.o !== pi) { delete L.traps[n]; L.stats.traps++; Sfx.bad && Sfx.bad(); const by = L.P[tr.o].name;
      if (tr.k === 'freeze') { P.frozen = true; await banner('❄️ Frozen!', `${P.name} steps on ${by}'s freeze trap — they lose their next turn!`, 1500); }
      else { const back = TRAPS[tr.k]; if (tr.k === 'bomb') { MGH.shake && MGH.shake(8); Sfx.boom && Sfx.boom(); }
        await banner(tr.k === 'bomb' ? '💣 BOOM!' : '🍌 Slip!', `${P.name} ${tr.k === 'bomb' ? `is blasted by ${by}'s bomb` : `slips on ${by}'s banana peel`} — back ${back}!`, 1400);
        await stepTo(pi, Math.max(1, n - back)); if (depth < 2) return landOn(pi, depth + 1); return; } }
    const sn = snakeAt(n);
    if (sn) {
      if (P.cards.includes('charm')) { P.cards.splice(P.cards.indexOf('charm'), 1); L.stats.charmed++; Sfx.star && Sfx.star(); await banner('🪈 Snake charmed!', `The snake sways to ${P.name}'s tune and doesn't bite.`, 1400); }
      else { Sfx.bad && Sfx.bad(); L.stats.bites++; await banner(sn.giant ? '💀 THE GIANT SNAKE!' : '🐍 Hissss!', sn.giant ? `Devastating! ${P.name} slides ALL the way down from ${n} to ${sn.tail}.` : `${P.name} slides down from ${n} to ${sn.tail}.`, sn.giant ? 1600 : 900); await ride(pi, sn.pts, sn.tail, 0.9 + (n - sn.tail) / 60); return; }
    }
    const ld = ladderAt(n);
    if (ld) {
      const gain = ld.top - ld.foot;
      {
        const a = cellXY(ld.foot), b = cellXY(ld.top);
        Sfx.whoosh && Sfx.whoosh(); L.stats.climbs++; await ride(pi, [a, b], ld.top, 0.5 + gain / 80); await banner(ld.giant ? '🍀 THE LUCKY LADDER!' : '🪜 Up!', ld.giant ? `What luck! ${P.name} climbs ALL the way from ${ld.foot} to ${ld.top}!` : `${P.name} climbs from ${ld.foot} to ${ld.top}.`, ld.giant ? 1600 : 900);
        if (depth < 2) return landOn(pi, depth + 1);
      }
    }
    if (L.map.gifts.includes(n) && !(L.cool[n] > L.round)) { const id = R.pick(CARD_IDS); if (P.cards.length < L.maxCards) { P.cards.push(id); L.stats.cards++; L.cool[n] = L.round + 3; Sfx.pop && Sfx.pop(); await banner(`🎁 Power card: ${CARDS[id].icon} ${CARDS[id].name}`, `${P.name}: ${CARDS[id].desc}`, 1400); } }
  }

  // ---------------------------------------------------------------- a turn
  function botCard(pi) {
    const P = L.P[pi];
    const trap = P.cards.find(c => TRAPS[c] !== undefined);
    if (trap && canTrap(P.pos) && L.P.some(Q => Q.i !== pi && P.pos - Q.pos >= 1 && P.pos - Q.pos <= 8)) return trap;
    if (P.cards.includes('double') && P.pos < 88 && Math.random() < 0.5) return 'double';
    return 'roll';
  }
  const canTrap = n => n >= 1 && n < 100 && !L.traps[n] && !snakeAt(n) && !ladderAt(n);
  // ---------------------------------------------------------------- duels: land on a rival square and you MAY challenge them
  async function offerDuel(pi) {
    const P = L.P[pi]; if (P.pos < 1 || L.aborted) return;
    const near = L.P.filter(Q => Q.i !== pi && Q.pos >= 1 && Q.pos < 100 && Q.pos === P.pos);
    if (!near.length) return;
    const opts = [{ label: '🤝 No duel — carry on', value: -1 }].concat(near.map(Q => ({ label: `⚔️ Duel ${Q.name} (square ${Q.pos})`, value: Q.i, desc: `Win the 1-on-1 minigame and ${Q.name} goes back to the START. Lose and nothing happens.` })));
    const bot = () => { const best = near.slice().sort((a, b) => b.pos - a.pos)[0]; return best.pos >= 12 && Math.random() < 0.75 ? best.i : -1; };
    const o = await choose(pi, `⚔️ ${P.name}, you're on the same square as ${near.map(Q => Q.name).join(' & ')}. Challenge to a duel?`, opts, bot);
    if (L.aborted || o < 0) return;
    const D = L.P[o]; L.stats.duels++;
    await banner('⚔️ DUEL! ⚔️', `${P.name} challenges ${D.name}! If ${D.name} loses, it's back to the start.`, 2000);
    const w = await TG.duel(L, pi, o);
    if (L.aborted) return;
    if (w === pi) { L.stats.duelWins++; Sfx.bad && Sfx.bad(); await banner(`🏆 ${P.name} wins the duel!`, `${D.name} is sent all the way back to the start!`, 2000);
      const s0 = cellXY(D.pos); await ride(o, [s0, cellXY(0)], 0, 1.0); }
    else if (w === o) await banner(`🛡️ ${D.name} holds on!`, `${D.name} wins and stays on square ${D.pos}.`, 1800);
    else await banner('A draw!', 'Nobody moves.', 1400);
  }
  async function turn(pi) {
    const P = L.P[pi]; L.cur = pi; L.stats.turns++;
    if (P.frozen) { P.frozen = false; await banner(`❄️ ${P.name} is frozen`, 'Turn skipped!', 1300); return; }
    let forced = 0, dbl = false;
    const usable = P.cards.filter(c => c !== 'charm');
    if (usable.length) {
      const opts = [{ label: '🎲 Roll the die', value: 'roll' }].concat(usable.map(id => ({ label: `${CARDS[id].icon} Use ${CARDS[id].name}`, value: id, desc: CARDS[id].desc, off: TRAPS[id] !== undefined && !canTrap(P.pos) })));
      const c = await choose(pi, `${P.name}: play a power card first?`, opts, () => { const b = botCard(pi); return opts.some(o => o.value === b && !o.off) ? b : 'roll'; });
      if (L.aborted) return;
      if (c !== 'roll') { P.cards.splice(P.cards.indexOf(c), 1); L.stats.used++; await banner(`${CARDS[c].icon} ${P.name} plays ${CARDS[c].name}!`, CARDS[c].desc, 1100);
        if (c === 'double') dbl = true;
        if (TRAPS[c] !== undefined) { L.traps[P.pos] = { k: c, o: pi }; L.stats.planted++; Sfx.pop && Sfx.pop(); log(`${CARDS[c].icon} ${P.name} plants a ${CARDS[c].name} on square ${P.pos}.`); } }
    }
    for (let sixes = 0; ;) {
      if (L.aborted) return;
      let v = await TG.rollDie(L, pi, forced), total = v; forced = 0;
      if (dbl) { const v2 = await TG.rollDie(L, pi); total = v + v2; dbl = false; L.ui.dice2 = [v, v2]; log(`🎲 ${P.name} rolls ${v} + ${v2} = ${total}`); } else L.ui.dice2 = null;
      await move(pi, total);
      if (P.pos === 100) { L.over = true; L.winner = pi; return; }
      await offerDuel(pi);
      if (v === 6 && total === 6 && ++sixes < 3) { log(`🎲 ${P.name} rolled a 6 — roll again!`); await wait(300); continue; }
      return;
    }
  }

  // ---------------------------------------------------------------- the game
  async function run() {
    const res = TG.resuming && TG.resuming();
    if (res) { await null; L.traps = L.traps || {}; L.P.forEach(Q => { Q.cards = (Q.cards || []).filter(c => CARDS[c]); }); if (L.map && !L.map.ladders.some(l => l.giant)) L.map = layout(); L.disp = L.P.map(Q => Object.assign({}, cellXY(Q.pos))); await banner('💾 Welcome back!', `Round ${L.round} — picking up where you left off.`, 2000); }
    else if (!Settings.test && L.P.some(Q => Q.human)) {
      await banner('🐍 SNAKES & LADDERS!', 'First to square 100 wins. A 6 rolls again.', 2600);
      await banner('🎁 Power cards & traps', 'Gift squares and minigame wins give cards — plant 🍌 💣 ❄️ traps for your rivals!', 3000);
      await banner('⚔️ Duels', 'Land on the same square as a rival and you MAY duel them: win and they go back to the start!', 3000);
    }
    let rk = res ? L.resK : -1;
    while (!L.over && !L.aborted) {
      if (rk < 0) L.round++;
      const ord = L.turnOrder.slice();
      for (let k = Math.max(0, rk); k < ord.length; k++) { const pi = ord[k]; if (L.over || L.aborted) break; TG.cp(L, k); await turn(pi); }
      if (!L.over && !L.aborted) TG.cp(L, ord.length); rk = -1;
      if (!L.over && !L.aborted && L.mgEvery && L.round % L.mgEvery === 0) {
        const place = await TG.minigame(L, 'the winner gets a power card.');
        if (place) for (const Q of L.P) if (place[Q.i] === 1) { const c = R.pick(CARD_IDS); if (Q.cards.length < L.maxCards) { Q.cards.push(c); L.stats.cards++; await banner(`🏆 ${Q.name} wins the minigame!`, `Power card: ${CARDS[c].icon} ${CARDS[c].name}`, 1400); } else { const v = await TG.choose(L, Q.i, `🏆 ${Q.name} wins ${CARDS[c].icon} ${CARDS[c].name} — hands full! Swap one out?`, [{ label: `✋ Keep my cards (throw the new ${CARDS[c].name} away)`, value: -1 }].concat(Q.cards.map((id, k) => ({ label: `🔁 Swap out ${CARDS[id].icon} ${CARDS[id].name} for ${CARDS[c].icon} ${CARDS[c].name}`, value: k, desc: CARDS[c].desc }))), () => (Math.random() < 0.5 ? -1 : 0));
            if (v >= 0) { Q.cards[v] = c; L.stats.cards++; } } }
      }
      if (L.round > 300) break;
    }
    if (L.aborted) return;
    if (L.winner < 0) L.winner = L.P.slice().sort((a, b) => b.pos - a.pos)[0].i;
    L.order = L.P.map(Q => Q.i).sort((a, b) => (b === L.winner) - (a === L.winner) || L.P[b].pos - L.P[a].pos);
    L.phase = 'end'; Sfx.star && Sfx.star(); TG.recordWin(L);
  }
  function start(players, opts = {}) {
    L = TG.make(players, opts, { map: layout(), traps: {}, cool: {}, stats: { turns: 0, bites: 0, climbs: 0, stayed: 0, snapped: 0, charmed: 0, traps: 0, planted: 0, duels: 0, duelWins: 0, cards: 0, used: 0 } });
    L.P.forEach(Q => { Q.pos = 0; Q.frozen = false; });
    L.disp = L.P.map(() => Object.assign({}, cellXY(0)));
    Mod.S = L; TG.current = Mod;
    if (!Settings.test) { Shell.go('table'); Music.back = 'board'; Music.play('board'); }
    L.done = run().catch(e => { console.error('snakes', e); L.phase = 'end'; L.order = [0, 1, 2, 3]; L.winner = 0; });
    return L;
  }
  function spot(pi) {
    const P = L.P[pi], base = cellXY(P.pos);
    if (P.pos <= 0) return { x: base.x - (pi % 2) * 46, y: base.y - 30 + Math.floor(pi / 2) * 46 };
    const same = L.P.filter(Q => Q.pos === P.pos), k = same.indexOf(P), n = same.length;
    if (n <= 1) return { x: base.x, y: base.y + 10 };
    const a = k / n * Math.PI * 2 - Math.PI / 2; return { x: base.x + Math.cos(a) * 14, y: base.y + 10 + Math.sin(a) * 10 };
  }
  function update(dt) {
    const Rd = L.ui.ride;
    if (Rd) { Rd.t += dt; const u = Math.min(1, Rd.t / Rd.dur), f = u * (Rd.pts.length - 1), k = Math.min(Rd.pts.length - 2, Math.floor(f)), w = f - k, a = Rd.pts[k], b = Rd.pts[k + 1]; const D = L.disp[Rd.pi]; D.x = a.x + (b.x - a.x) * w; D.y = a.y + (b.y - a.y) * w + 10; D.lift = 8; }
    L.P.forEach((Q, j) => { if (Rd && Rd.pi === j) return; const s = spot(j), D = L.disp[j]; D.x += (s.x - D.x) * Math.min(1, dt * 14); D.y += (s.y - D.y) * Math.min(1, dt * 14); D.lift = Math.min(14, Math.hypot(s.x - D.x, s.y - D.y) * 0.5); });
  }

  // ---------------------------------------------------------------- drawing
  const rr = TG.rr;
  const TILE = ['#f47a6a', '#ffd660', '#86d46e', '#6ab4ec'];
  function drawBoard(g, t) {
    TG.table(g);
    const W = C * 10;
    g.fillStyle = 'rgba(0,0,0,0.4)'; rr(g, BX - 6, BY + 8, W + 22, W + 16, 14); g.fill();
    { const fg = g.createLinearGradient(BX - 14, BY - 14, BX + W + 14, BY + W + 14); fg.addColorStop(0, '#9a6232'); fg.addColorStop(0.5, '#7a4a22'); fg.addColorStop(1, '#5a3214'); g.fillStyle = fg; rr(g, BX - 14, BY - 14, W + 28, W + 28, 16); g.fill(); g.strokeStyle = '#3a1e08'; g.lineWidth = 4; g.stroke();
      g.strokeStyle = 'rgba(255,220,160,0.35)'; g.lineWidth = 2; rr(g, BX - 9, BY - 9, W + 18, W + 18, 12); g.stroke();
      for (let k = 0; k < 40; k++) { g.strokeStyle = 'rgba(40,20,5,0.18)'; g.lineWidth = 1; const q = k / 40; g.beginPath(); g.moveTo(BX - 12 + q * (W + 24), BY - 12); g.lineTo(BX - 12 + q * (W + 24) + 6, BY - 6); g.stroke(); g.beginPath(); g.moveTo(BX - 12 + q * (W + 24), BY + W + 12); g.lineTo(BX - 12 + q * (W + 24) + 6, BY + W + 6); g.stroke(); }
      for (const [cx, cy] of [[BX - 6, BY - 6], [BX + W + 6, BY - 6], [BX - 6, BY + W + 6], [BX + W + 6, BY + W + 6]]) { const bg = g.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 8); bg.addColorStop(0, '#fff2b0'); bg.addColorStop(1, '#b8862a'); g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.fill(); } }
    g.fillStyle = '#fff8e8'; g.fillRect(BX - 4, BY - 4, W + 8, W + 8);
    for (let n = 1; n <= 100; n++) { const p = cellXY(n), x = p.x - C / 2, y = p.y - C / 2, row = rowOf(n), col = Math.round((x - BX) / C);
      const base = (row + col) % 2 ? '#fff8e8' : TILE[(Math.floor(col / 2) + row) % 4];
      g.fillStyle = base; g.fillRect(x, y, C, C);
      { const tg = g.createLinearGradient(x, y, x, y + C); tg.addColorStop(0, 'rgba(255,255,255,0.28)'); tg.addColorStop(0.45, 'rgba(255,255,255,0.04)'); tg.addColorStop(1, 'rgba(0,0,0,0.08)'); g.fillStyle = tg; g.fillRect(x, y, C, C); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 2, y + 2, C - 4, 2); g.fillStyle = 'rgba(90,50,20,0.12)'; g.fillRect(x + 2, y + C - 4, C - 4, 2);
      g.strokeStyle = 'rgba(120,70,30,0.35)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, C - 1, C - 1);
      TG.T(g, String(n), p.x, p.y + 8, 22, 'rgba(70,40,20,0.28)', 'center', '900'); }
    { const p = cellXY(100); g.fillStyle = '#ffd23a'; g.fillRect(p.x - C / 2, p.y - C / 2, C, C); MGH.glow(g, p.x, p.y, 34, 'rgba(255,240,150,0.6)'); TG.emo(g, '🏆', p.x, p.y + 10, 32); }
    { const p = cellXY(1); g.fillStyle = '#ffffff'; g.fillRect(p.x - C / 2, p.y - C / 2, C, C); TG.T(g, 'START', p.x, p.y + 6, 13, '#7a4a22', 'center', '900'); }
    // gifts (small, in the corner of the square) and bananas
    L.map.gifts.forEach(n => { const p = cellXY(n), on = !(L.cool[n] > L.round); g.save(); g.globalAlpha = on ? 1 : 0.3; const x = p.x + 18, y = p.y - 20;
      g.fillStyle = '#b05aff'; rr(g, x - 9, y - 4, 18, 14, 3); g.fill(); g.fillStyle = '#ffd84a'; g.fillRect(x - 2, y - 4, 4, 14); g.fillStyle = '#d88aff'; rr(g, x - 10, y - 8, 20, 5, 2); g.fill(); g.restore(); });
    // ladders
    L.map.ladders.forEach(ld => { const a = cellXY(ld.foot), b = cellXY(ld.top), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = -dy / len * 12, ny = dx / len * 12;
      const wood = ld.giant ? '#f0c030' : ld.cracked ? '#a8865e' : '#d8964a', dark = ld.giant ? '#8a5a08' : ld.cracked ? '#5a3e22' : '#7a4210', hi = ld.giant ? '#fff2a0' : ld.cracked ? '#c8a880' : '#f4c27a';
      g.save(); g.lineCap = 'round';
      if (ld.giant) { g.globalAlpha = 0.35 + 0.15 * Math.sin(t * 3); g.strokeStyle = '#fff4a0'; g.lineWidth = 30; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.globalAlpha = 1; }
      g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 8; [1, -1].forEach(sg => { g.beginPath(); g.moveTo(a.x + nx * sg + 4, a.y + ny * sg + 5); g.lineTo(b.x + nx * sg + 4, b.y + ny * sg + 5); g.stroke(); });
      const rungs = Math.max(3, Math.round(len / 22)); for (let k = 1; k < rungs; k++) { const u = k / rungs, x = a.x + dx * u, y = a.y + dy * u; g.strokeStyle = dark; g.lineWidth = 6; g.beginPath(); g.moveTo(x - nx, y - ny); g.lineTo(x + nx, y + ny); g.stroke(); g.strokeStyle = wood; g.lineWidth = 3.5; g.stroke(); }
      [1, -1].forEach(sg => { g.strokeStyle = dark; g.lineWidth = 8; g.beginPath(); g.moveTo(a.x + nx * sg, a.y + ny * sg); g.lineTo(b.x + nx * sg, b.y + ny * sg); g.stroke(); g.strokeStyle = wood; g.lineWidth = 5; g.stroke(); g.strokeStyle = hi; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a.x + nx * sg - 1, a.y + ny * sg - 1); g.lineTo(b.x + nx * sg - 1, b.y + ny * sg - 1); g.stroke(); });
      if (ld.giant) { for (let k = 0; k < 5; k++) { const u = ((t * 0.25 + k / 5) % 1), x = a.x + dx * u + Math.sin(t * 4 + k) * 10, y = a.y + dy * u; g.globalAlpha = Math.sin(u * Math.PI); TG.emo(g, k % 2 ? '✨' : '🍀', x, y + 5, 13); } g.globalAlpha = 1; }
      if (ld.cracked) { const mx = a.x + dx * 0.5 + nx, my = a.y + dy * 0.5 + ny; g.strokeStyle = '#1a0a00'; g.lineWidth = 2; g.beginPath(); g.moveTo(mx - 5, my - 5); g.lineTo(mx + 2, my); g.lineTo(mx - 2, my + 4); g.lineTo(mx + 4, my + 9); g.stroke(); }
      g.restore(); });
    // snakes: smooth tapered bodies with bands
    L.map.snakes.forEach((sn, si) => { const P = sn.pts, n = P.length, [c1, c2] = sn.col, wid = sn.giant ? (u => 28 - u * 18) : (u => 20 - u * 15);
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      const pass = (col, wf, dxo, dyo, band) => { for (let k = n - 2; k >= 0; k--) { if (band && Math.floor(k / 5) % 2) continue; const u = k / (n - 1); g.strokeStyle = col; g.lineWidth = Math.max(1, wid(u) * wf); g.beginPath(); g.moveTo(P[k].x + dxo, P[k].y + dyo); g.lineTo(P[k + 1].x + dxo, P[k + 1].y + dyo); g.stroke(); } };
      pass('rgba(0,0,0,0.25)', 1, 4, 5, false);
      pass(Char.shade(c1, -0.35), 1.12, 0, 0, false);
      pass(c1, 1, 0, 0, false);
      pass(c2, 0.62, 0, 0, true);
      pass('rgba(255,255,255,0.28)', 0.22, -2, -3, false);
      const h = P[0], h2 = P[3], an = Math.atan2(h.y - h2.y, h.x - h2.x);
      g.translate(h.x, h.y); g.rotate(an);
      if (Math.sin(t * 3 + si * 2) > 0.3) { g.strokeStyle = '#e82a3a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(14, 0); g.lineTo(23, 0); g.lineTo(27, -4); g.moveTo(23, 0); g.lineTo(27, 4); g.stroke(); }
      if (sn.giant) g.scale(1.35, 1.35);
      g.fillStyle = c1; g.beginPath(); g.ellipse(3, 0, 16, 13, 0, 0, 7); g.fill(); g.strokeStyle = Char.shade(c1, -0.35); g.lineWidth = 2.5; g.stroke();
      g.fillStyle = Char.shade(c1, -0.3); g.beginPath(); g.arc(14, -3, 1.5, 0, 7); g.arc(14, 3, 1.5, 0, 7); g.fill();
      [-6, 6].forEach(ey => { g.fillStyle = sn.giant ? '#ffd23a' : '#fff'; g.beginPath(); g.arc(5, ey, 4.5, 0, 7); g.fill(); g.fillStyle = sn.giant ? '#a80000' : '#111'; g.beginPath(); g.ellipse(6, ey, 1.6, 3.4, 0, 0, 7); g.fill(); });
      if (sn.giant) { g.fillStyle = '#f4f0e0'; [[-4, -11], [-4, 11]].forEach(([fx, fy]) => { g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + 8, fy * 0.9); g.lineTo(fx + 3, fy * 1.35); g.fill(); }); }
      g.restore(); });
    // planted traps on top, ringed in the owner's colour
    for (const [n, tr] of Object.entries(L.traps)) { const p = cellXY(+n), x = p.x - 16, y = p.y - 16, col = L.P[tr.o].color;
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
      TG.emo(g, CARDS[tr.k].icon, x, y + 6, 16); }
  }
  function draw(g) {
    const t = L.t;
    drawBoard(g, t);
    // where the current choice / roll lands
    const ch = L.ui.choice;
    const list = L.P.map((Q, j) => ({ j, d: L.disp[j] })).sort((a, b) => a.d.y - b.d.y);
    list.forEach(o => TG.chip(g, o.d.x, o.d.y, 20, L.P[o.j], L.P[o.j].color, t, { lift: o.d.lift || 0, cur: L.cur === o.j && L.phase === 'play', arrow: L.cur === o.j && L.phase === 'play' }));
    const pos = [[16, 14], [984, 14], [984, 586], [16, 586]];
    L.P.forEach((Q, j) => TG.card(g, L, j, pos[j][0], pos[j][1], Q.color, Q.pos > 0 ? `📍 Square ${Q.pos}` : '📍 Waiting to start', `${Q.pos > 0 ? `${100 - Q.pos} to go` : ''}${Q.cards.includes('charm') ? ' · 🪈 charmed' : ''}${Q.frozen ? ' · ❄️ frozen' : ''}`, CARDS));
    TG.choicePanel(g, L, 16, 148, 280, 426, j => L.P[j].color, (g2, x, y) => {
      if (L.ui.dice2) { TG.die(g2, x + 40, y + 24, { v: L.ui.dice2[0] }, 40); TG.die(g2, x + 90, y + 24, { v: L.ui.dice2[1] }, 40); return y + 52; }
      if (L.ui.die && L.ui.die.pi === L.cur) { TG.die(g2, x + 40, y + 24, L.ui.die, 44); return y + 52; }
      return y; });
    TG.logPanel(g, L, 984, 148, 280, 426, 'How it works', '🪜 ladders up · 🐍 snakes down (🍀 giant ladder, 💀 giant snake) · 🎁 gifts & 🎮 wins give cards · plant 🍌💣❄️ traps · ⚔️ land on a rival\'s square to duel: win = they go back to start · exact roll to 100.');
    if (ch) { /* nothing extra: the panel lists the choice */ }
    if (L.ui.roll) { const q = L.P[L.ui.roll.pi], c = cellXY(Math.max(1, q.pos)); TG.rollBlock(g, L, c.x, c.y); }
    TG.overlays(g, L, j => L.P[j].color, j => `📍 ${L.P[j].pos}`, `Snake bites: ${L.stats.bites} · Ladders climbed: ${L.stats.climbs} · Traps sprung: ${L.stats.traps} · Duels: ${L.stats.duels}`, 'Snakes & Ladders');
  }

  const Mod = { start, update, draw, S: null };
  return Object.assign(Mod, { get L() { return L; }, cellXY });
})();

(() => {
  BD.MAPS.snakes = { name: 'Snakes & Ladders', icon: '🐍', blurb: 'The classic race to 100 + power cards and minigames', theme: {}, setup() {} };
  TG.mods = TG.mods || {}; TG.mods.snakes = Snakes;
})();
