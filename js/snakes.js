'use strict';
// 🐍 SNAKES & LADDERS — race from square 1 to square 100 on a fresh layout every game.
//  • Roll and move; a 6 rolls again (up to 3 in a row).
//  • Stop at the foot of a ladder and CHOOSE: climb or stay put. Cracked ladders can snap halfway and drop you down.
//  • Stop on a snake's head and slide down to its tail.
//  • Exact roll to reach 100; too much and you bounce back from the top.
//  • A few power cards (hold 2) from gift squares and minigame wins: Pick a Number, Double Dice, Snake Charm, Banana Peel.
const Snakes = (() => {
  const C = 64, BX = 320, BY = 40, GIFTS = 5;
  const CARDS = {
    pick: { icon: '🎯', name: 'Pick a Number', desc: 'Choose your roll, 1 to 6.' },
    double: { icon: '🎲', name: 'Double Dice', desc: 'Roll two dice and move the total.' },
    charm: { icon: '🪈', name: 'Snake Charm', desc: 'Kept until needed: the next snake you land on can\'t bite you.' },
    banana: { icon: '🍌', name: 'Banana Peel', desc: 'Drop it on your square. The next rival to stop there slips back 4.' },
  };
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
  function layout() {
    for (let tries = 0; tries < 4000; tries++) {
      const used = new Set([1, 100]), snakes = [], ladders = [], ok = n => n > 1 && n < 100 && !used.has(n), take = n => used.add(n);
      let fail = false;
      const heads = [R.int(95, 99), R.int(84, 92), R.int(66, 78), R.int(52, 62), R.int(34, 46), R.int(18, 30), R.int(70, 82)];
      for (const h of heads) { let done = false; for (let q = 0; q < 40 && !done; q++) { const len = R.int(9, Math.min(34, h - 2)), tl = h - len; if (ok(h) && ok(tl) && rowOf(tl) < rowOf(h)) { take(h); take(tl); snakes.push({ head: h, tail: tl }); done = true; } } if (!done) fail = true; }
      const feet = [R.int(2, 9), R.int(12, 22), R.int(26, 36), R.int(40, 50), R.int(56, 66), R.int(70, 80)];
      for (const f of feet) { let done = false; for (let q = 0; q < 40 && !done; q++) { const len = R.int(9, Math.min(30, 98 - f)), tp = f + len; if (ok(f) && ok(tp) && rowOf(tp) > rowOf(f)) { take(f); take(tp); ladders.push({ foot: f, top: tp, cracked: false }); done = true; } } if (!done) fail = true; }
      if (fail) continue;
      // keep the board readable: no snake crosses another snake, no ladder crosses another ladder, and few snake/ladder crossings
      const seg = (a, b) => [cellXY(a), cellXY(b)], cross = (A, B) => { const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); return o(A[0], A[1], B[0]) !== o(A[0], A[1], B[1]) && o(B[0], B[1], A[0]) !== o(B[0], B[1], A[1]); };
      const SS = snakes.map(q => seg(q.head, q.tail)), LS = ladders.map(q => seg(q.foot, q.top)); let bad = 0, mixed = 0;
      for (let a = 0; a < SS.length; a++) for (let b = a + 1; b < SS.length; b++) if (cross(SS[a], SS[b])) bad++;
      for (let a = 0; a < LS.length; a++) for (let b = a + 1; b < LS.length; b++) if (cross(LS[a], LS[b])) bad++;
      SS.forEach(A => LS.forEach(B => { if (cross(A, B)) mixed++; }));
      if (bad || mixed > 2) continue;
      R.shuffle(ladders).slice(0, 2).forEach(l => { l.cracked = true; });
      const gifts = []; while (gifts.length < GIFTS) { const n = R.int(5, 95); if (ok(n)) { take(n); gifts.push(n); } }
      snakes.forEach((s, k) => { s.col = SNAKE_COL[k % SNAKE_COL.length]; s.pts = snakePath(s); });
      return { snakes, ladders, gifts };
    }
    throw new Error('no layout');
  }
  function snakePath(s) {
    const a = cellXY(s.head), b = cellXY(s.tail), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, pts = [], waves = Math.max(1.5, len / 140), amp = Math.min(30, 10 + len * 0.06), ph = Math.random() * 6;
    for (let k = 0; k <= 40; k++) { const u = k / 40, w = Math.sin(u * Math.PI * 2 * waves + ph) * amp * Math.sin(u * Math.PI); pts.push({ x: a.x + dx * u + nx * w, y: a.y + dy * u + ny * w }); }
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
    if (L.bananas[n] !== undefined && L.bananas[n] !== pi) { const o = L.bananas[n]; delete L.bananas[n]; L.stats.slips++; Sfx.bad && Sfx.bad(); await banner('🍌 Slip!', `${P.name} slips on ${L.P[o].name}'s banana peel — back 4!`, 1300); await stepTo(pi, Math.max(1, n - 4)); if (depth < 2) return landOn(pi, depth + 1); return; }
    const sn = snakeAt(n);
    if (sn) {
      if (P.cards.includes('charm')) { P.cards.splice(P.cards.indexOf('charm'), 1); L.stats.charmed++; Sfx.star && Sfx.star(); await banner('🪈 Snake charmed!', `The snake sways to ${P.name}'s tune and doesn't bite.`, 1400); }
      else { Sfx.bad && Sfx.bad(); L.stats.bites++; await banner('🐍 Hissss!', `${P.name} slides down from ${n} to ${sn.tail}.`, 900); await ride(pi, sn.pts, sn.tail, 0.9 + (n - sn.tail) / 60); return; }
    }
    const ld = ladderAt(n);
    if (ld) {
      const gain = ld.top - ld.foot;
      const opts = [{ label: `🪜 Climb to ${ld.top} (+${gain})${ld.cracked ? ' — cracked, may snap!' : ''}`, value: true }, { label: `✋ Stay on ${ld.foot}`, value: false }];
      const climb = await choose(pi, `🪜 A ${ld.cracked ? 'CRACKED ' : ''}ladder! Climb it?`, opts, () => { const s = gain * (ld.cracked ? 0.65 : 1) - (ld.cracked ? 3 : 0) - danger(ld.top) * 4 + danger(ld.foot) * 4; return s > 0; });
      if (L.aborted) return;
      if (!climb) { L.stats.stayed++; log(`✋ ${P.name} stays at the foot of the ladder.`); }
      else {
        const a = cellXY(ld.foot), b = cellXY(ld.top);
        if (ld.cracked && Math.random() < 0.35) { const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, fall = Math.max(1, ld.foot - 5);
          await ride(pi, [a, mid], ld.foot, 0.5); L.stats.snapped++; Sfx.boom && Sfx.boom(); MGH.shake && MGH.shake(6); await banner('💥 CRACK!', `The ladder snaps under ${P.name} — down to ${fall}!`, 1400); await stepTo(pi, fall); return; }
        Sfx.whoosh && Sfx.whoosh(); L.stats.climbs++; await ride(pi, [a, b], ld.top, 0.5 + gain / 80); await banner('🪜 Up!', `${P.name} climbs from ${ld.foot} to ${ld.top}.`, 900);
        if (depth < 2) return landOn(pi, depth + 1);
      }
    }
    if (L.map.gifts.includes(n) && !(L.cool[n] > L.round)) { const id = R.pick(CARD_IDS); if (P.cards.length < L.maxCards) { P.cards.push(id); L.stats.cards++; L.cool[n] = L.round + 3; Sfx.pop && Sfx.pop(); await banner(`🎁 Power card: ${CARDS[id].icon} ${CARDS[id].name}`, `${P.name}: ${CARDS[id].desc}`, 1400); } }
  }

  // ---------------------------------------------------------------- a turn
  function botCard(pi) {
    const P = L.P[pi];
    if (P.cards.includes('pick')) { const best = bestPick(pi); if (best.s >= 8) return 'pick'; }
    if (P.cards.includes('banana') && L.P.some(Q => Q.i !== pi && P.pos - Q.pos >= 1 && P.pos - Q.pos <= 6) && !L.bananas[P.pos] && !snakeAt(P.pos) && !ladderAt(P.pos)) return 'banana';
    if (P.cards.includes('double') && P.pos < 88 && Math.random() < 0.5) return 'double';
    return 'roll';
  }
  function bestPick(pi) {
    const P = L.P[pi]; let best = { n: 6, s: -99 };
    for (let n = 1; n <= 6; n++) { let to = P.pos + n; if (to > 100) to = 200 - to; let s = to - P.pos; const sn = snakeAt(to), ld = ladderAt(to); if (sn && !P.cards.includes('charm')) s -= sn.head - sn.tail; if (ld && !ld.cracked) s += ld.top - ld.foot; if (to === 100) s += 50; if (s > best.s) best = { n, s }; }
    return best;
  }
  async function turn(pi) {
    const P = L.P[pi]; L.cur = pi; L.stats.turns++;
    let forced = 0, dbl = false;
    const usable = P.cards.filter(c => c !== 'charm');
    if (usable.length) {
      const opts = [{ label: '🎲 Roll the die', value: 'roll' }].concat(usable.map(id => ({ label: `${CARDS[id].icon} Use ${CARDS[id].name}`, value: id, desc: CARDS[id].desc, off: id === 'banana' && (!!L.bananas[P.pos] || P.pos < 1 || !!snakeAt(P.pos) || !!ladderAt(P.pos)) })));
      const c = await choose(pi, `${P.name}: play a power card first?`, opts, () => { const b = botCard(pi); return opts.some(o => o.value === b && !o.off) ? b : 'roll'; });
      if (L.aborted) return;
      if (c !== 'roll') { P.cards.splice(P.cards.indexOf(c), 1); L.stats.used++; await banner(`${CARDS[c].icon} ${P.name} plays ${CARDS[c].name}!`, CARDS[c].desc, 1100);
        if (c === 'pick') { const b = bestPick(pi); forced = await choose(pi, '🎯 Pick your number', [1, 2, 3, 4, 5, 6].map(n => ({ label: `🎲 ${n}  → square ${Math.min(100, P.pos + n)}`, value: n })), () => b.n); }
        if (c === 'double') dbl = true;
        if (c === 'banana') { L.bananas[P.pos] = pi; L.stats.bananas++; } }
    }
    for (let sixes = 0; ;) {
      if (L.aborted) return;
      let v = await TG.rollDie(L, pi, forced), total = v; forced = 0;
      if (dbl) { const v2 = await TG.rollDie(L, pi); total = v + v2; dbl = false; L.ui.dice2 = [v, v2]; log(`🎲 ${P.name} rolls ${v} + ${v2} = ${total}`); } else L.ui.dice2 = null;
      await move(pi, total);
      if (P.pos === 100) { L.over = true; L.winner = pi; return; }
      if (v === 6 && total === 6 && ++sixes < 3) { log(`🎲 ${P.name} rolled a 6 — roll again!`); await wait(300); continue; }
      return;
    }
  }

  // ---------------------------------------------------------------- the game
  async function run() {
    if (!Settings.test && L.P.some(Q => Q.human)) {
      await banner('🐍 SNAKES & LADDERS!', 'First to square 100 wins. A 6 rolls again.', 2600);
      await banner('🪜 Climb or stay?', 'At the foot of a ladder you choose. Cracked ladders can snap! Snakes always bite.', 3000);
    }
    while (!L.over && !L.aborted) {
      L.round++;
      for (let pi = 0; pi < 4 && !L.over && !L.aborted; pi++) await turn(pi);
      if (!L.over && !L.aborted && L.mgEvery && L.round % L.mgEvery === 0) {
        const place = await TG.minigame(L, 'the winner gets a power card.');
        if (place) for (const Q of L.P) if (place[Q.i] === 1) { const c = R.pick(CARD_IDS); if (Q.cards.length < L.maxCards) { Q.cards.push(c); L.stats.cards++; await banner(`🏆 ${Q.name} wins the minigame!`, `Power card: ${CARDS[c].icon} ${CARDS[c].name}`, 1400); } else await banner(`🏆 ${Q.name} wins the minigame!`, 'Hands full (2 cards) — no new card.', 1200); }
      }
      if (L.round > 300) break;
    }
    if (L.aborted) return;
    if (L.winner < 0) L.winner = L.P.slice().sort((a, b) => b.pos - a.pos)[0].i;
    L.order = L.P.map(Q => Q.i).sort((a, b) => (b === L.winner) - (a === L.winner) || L.P[b].pos - L.P[a].pos);
    L.phase = 'end'; Sfx.star && Sfx.star(); TG.recordWin(L);
  }
  function start(players, opts = {}) {
    L = TG.make(players, opts, { map: layout(), bananas: {}, cool: {}, stats: { turns: 0, bites: 0, climbs: 0, stayed: 0, snapped: 0, charmed: 0, slips: 0, bananas: 0, cards: 0, used: 0 } });
    L.P.forEach(Q => { Q.pos = 0; });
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
  const TILE = ['#fff3c8', '#ffd8a8', '#d8f0c0', '#c8e4ff', '#f4d0f0'];
  function drawBoard(g, t) {
    TG.table(g);
    const W = C * 10;
    g.fillStyle = 'rgba(0,0,0,0.4)'; rr(g, BX - 6, BY + 6, W + 20, W + 14, 14); g.fill();
    g.fillStyle = '#5a3418'; rr(g, BX - 12, BY - 12, W + 24, W + 24, 16); g.fill(); g.strokeStyle = '#2a1608'; g.lineWidth = 4; g.stroke();
    for (let n = 1; n <= 100; n++) { const p = cellXY(n), x = p.x - C / 2, y = p.y - C / 2, row = rowOf(n), col = Math.round((x - BX) / C);
      g.fillStyle = TILE[(row + col) % 5]; if ((row + col) % 2) g.fillStyle = Char.shade(g.fillStyle, -0.06); g.fillRect(x, y, C, C);
      g.strokeStyle = 'rgba(90,52,24,0.35)'; g.lineWidth = 1; g.strokeRect(x, y, C, C);
      TG.T(g, String(n), x + 5, y + 15, 12, 'rgba(60,30,10,0.75)'); }
    { const p = cellXY(100); g.fillStyle = 'rgba(255,215,60,0.85)'; g.fillRect(p.x - C / 2, p.y - C / 2, C, C); TG.emo(g, '🏆', p.x, p.y + 4, 30); TG.T(g, '100', p.x - C / 2 + 5, p.y - C / 2 + 15, 12, '#5a3a00'); }
    { const p = cellXY(1); TG.T(g, 'START', p.x, p.y + 26, 11, '#5a3418', 'center', '900'); }
    // gifts and bananas
    L.map.gifts.forEach(n => { const p = cellXY(n), on = !(L.cool[n] > L.round); g.save(); g.globalAlpha = on ? 1 : 0.3; if (on) MGH.glow(g, p.x, p.y + 4, 26, 'rgba(200,120,255,0.5)');
      g.fillStyle = '#b05aff'; rr(g, p.x - 14, p.y - 6, 28, 22, 4); g.fill(); g.fillStyle = '#ffd84a'; g.fillRect(p.x - 3, p.y - 6, 6, 22); g.fillStyle = '#d88aff'; rr(g, p.x - 16, p.y - 12, 32, 8, 3); g.fill(); g.restore(); });
    for (const [n, o] of Object.entries(L.bananas)) { const p = cellXY(+n); g.save(); g.fillStyle = L.P[o].color; g.globalAlpha = 0.3; g.beginPath(); g.arc(p.x, p.y + 4, 22, 0, 7); g.fill(); g.restore(); TG.emo(g, '🍌', p.x + 14, p.y + 16, 20); }
    // ladders
    L.map.ladders.forEach(ld => { const a = cellXY(ld.foot), b = cellXY(ld.top), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = -dy / len * 11, ny = dx / len * 11;
      const wood = ld.cracked ? '#8a6a4a' : '#c8843a', dark = ld.cracked ? '#4a3420' : '#6a3a14';
      g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 9; [1, -1].forEach(s => { g.beginPath(); g.moveTo(a.x + nx * s + 4, a.y + ny * s + 5); g.lineTo(b.x + nx * s + 4, b.y + ny * s + 5); g.stroke(); });
      const rungs = Math.max(3, Math.round(len / 26)); for (let k = 1; k < rungs; k++) { const u = k / rungs, x = a.x + dx * u, y = a.y + dy * u; g.strokeStyle = dark; g.lineWidth = 7; g.beginPath(); g.moveTo(x - nx, y - ny); g.lineTo(x + nx, y + ny); g.stroke(); g.strokeStyle = wood; g.lineWidth = 4; g.stroke(); }
      [1, -1].forEach(s => { g.strokeStyle = dark; g.lineWidth = 9; g.beginPath(); g.moveTo(a.x + nx * s, a.y + ny * s); g.lineTo(b.x + nx * s, b.y + ny * s); g.stroke(); g.strokeStyle = wood; g.lineWidth = 5; g.stroke(); });
      if (ld.cracked) { const mx = a.x + dx * 0.5, my = a.y + dy * 0.5; g.strokeStyle = '#1a0a00'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(mx + nx - 6, my + ny - 6); g.lineTo(mx + nx + 2, my + ny); g.lineTo(mx + nx - 3, my + ny + 5); g.lineTo(mx + nx + 5, my + ny + 10); g.stroke(); TG.emo(g, '⚠️', mx + nx * 2.2, my + ny * 2.2, 16); }
      g.restore(); });
    // snakes
    L.map.snakes.forEach((s, si) => { const P = s.pts, n = P.length, [c1, c2] = s.col;
      for (let k = n - 1; k >= 0; k--) { const u = k / (n - 1), r = 11 - u * 6.5, sw = Math.sin(t * 3 + k * 0.4 + si) * 0.8; g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.arc(P[k].x + 3, P[k].y + 4 + sw, r, 0, 7); g.fill(); }
      for (let k = n - 1; k >= 0; k--) { const u = k / (n - 1), r = 11 - u * 6.5, sw = Math.sin(t * 3 + k * 0.4 + si) * 0.8; g.fillStyle = Math.floor(k / 3) % 2 ? c2 : c1; g.beginPath(); g.arc(P[k].x, P[k].y + sw, r, 0, 7); g.fill(); }
      const h = P[0], h2 = P[2], an = Math.atan2(h.y - h2.y, h.x - h2.x);
      g.save(); g.translate(h.x, h.y); g.rotate(an);
      if (Math.sin(t * 4 + si * 2) > 0.2) { g.strokeStyle = '#e82a3a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(14, 0); g.lineTo(24, 0); g.lineTo(28, -4); g.moveTo(24, 0); g.lineTo(28, 4); g.stroke(); }
      g.fillStyle = c1; g.beginPath(); g.ellipse(4, 0, 17, 14, 0, 0, 7); g.fill(); g.strokeStyle = Char.shade(c1, -0.4); g.lineWidth = 2; g.stroke();
      [-6, 6].forEach(ey => { g.fillStyle = '#fff'; g.beginPath(); g.arc(7, ey, 4.5, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.ellipse(8, ey, 1.6, 3.4, 0, 0, 7); g.fill(); });
      g.restore(); });
  }
  function draw(g) {
    const t = L.t;
    drawBoard(g, t);
    // where the current choice / roll lands
    const ch = L.ui.choice;
    const list = L.P.map((Q, j) => ({ j, d: L.disp[j] })).sort((a, b) => a.d.y - b.d.y);
    list.forEach(o => TG.chip(g, o.d.x, o.d.y, 20, L.P[o.j], L.P[o.j].color, t, { lift: o.d.lift || 0, cur: L.cur === o.j && L.phase === 'play', arrow: L.cur === o.j && L.phase === 'play' }));
    const pos = [[16, 14], [984, 14], [984, 586], [16, 586]];
    L.P.forEach((Q, j) => TG.card(g, L, j, pos[j][0], pos[j][1], Q.color, Q.pos > 0 ? `📍 Square ${Q.pos}` : '📍 Waiting to start', `${Q.pos > 0 ? `${100 - Q.pos} to go` : ''}${Q.cards.includes('charm') ? ' · 🪈 charmed' : ''}`, CARDS));
    TG.choicePanel(g, L, 16, 148, 280, 426, j => L.P[j].color, (g2, x, y) => {
      if (L.ui.dice2) { TG.die(g2, x + 40, y + 24, { v: L.ui.dice2[0] }, 40); TG.die(g2, x + 90, y + 24, { v: L.ui.dice2[1] }, 40); return y + 52; }
      if (L.ui.die && L.ui.die.pi === L.cur) { TG.die(g2, x + 40, y + 24, L.ui.die, 44); return y + 52; }
      return y; });
    TG.logPanel(g, L, 984, 148, 280, 426, 'How it works', '🪜 climb or stay at a ladder (⚠️ cracked ones can snap) · 🐍 snake heads slide you down · 🎁 gifts give cards · exact roll to 100.');
    if (ch) { /* nothing extra: the panel lists the choice */ }
    TG.overlays(g, L, j => L.P[j].color, j => `📍 ${L.P[j].pos}`, `Snake bites: ${L.stats.bites} · Ladders climbed: ${L.stats.climbs} · Snapped: ${L.stats.snapped}`, 'Snakes & Ladders');
  }

  const Mod = { start, update, draw, S: null };
  return Object.assign(Mod, { get L() { return L; }, cellXY });
})();

(() => {
  BD.MAPS.snakes = { name: 'Snakes & Ladders', icon: '🐍', blurb: 'Climb or stay, dodge the snakes — a new layout every game', theme: {}, setup() {} };
  TG.mods = TG.mods || {}; TG.mods.snakes = Snakes;
})();
