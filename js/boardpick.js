'use strict';
// Board picker: a carousel of every board with a real preview picture (img/boards), then the options page.
// Left/Right browse, Up/Down or LB/RB jump between groups, A picks, B goes back.
const BoardPick = {
  list: [
    { k: null, img: 'crossing', cat: 0, col: '#ffb02a', name: 'The Crossing', icon: '🎲', blurb: 'The original party board: guardians, banks, Holds and raids — buy stars, guard your Hold, raid your rivals.' },
    { k: 'pirate', cat: 0, col: '#2a9ad8' }, { k: 'volcano', cat: 0, col: '#e8542a' }, { k: 'clock', cat: 0, col: '#6a5ae8' },
    { k: 'jungle', cat: 0, col: '#2aa84a' }, { k: 'carnival', cat: 0, col: '#ff5ab8' }, { k: 'desert', cat: 0, col: '#e0a040' }, { k: 'spy', cat: 0, col: '#4a7aa8' },
    { k: 'ludo', cat: 1, col: '#e8443a' }, { k: 'ludox', cat: 1, col: '#a24ae8' }, { k: 'snakes', cat: 1, col: '#3ab84a' },
    { k: 'wildwood', cat: 2, col: '#3a9a4a' },
    { k: 'lifelane', cat: 3, col: '#3ab0e8' }, { k: 'lifecity', cat: 3, col: '#c83ae8' },
  ],
  CATS: [
    { n: 'Party boards', i: '⭐', d: 'Stars, coins, items and a minigame every round' },
    { n: 'Classics', i: '🎲', d: 'Table-game favourites with a party twist' },
    { n: 'Adventure', i: '🗺️', d: 'One trail from start to finish — first to the end wins' },
    { n: 'Life sim', i: '🏡', d: 'Jobs, shops and money — the richest life wins' },
  ],
  info(k) {
    const e = this.list.find(b => b.k === (k || null)) || this.list[0], M = e.k && typeof BD !== 'undefined' && BD.MAPS[e.k];
    return Object.assign({}, e, { name: M ? M.name : e.name, icon: M ? M.icon : e.icon, blurb: M ? M.blurb : e.blurb });
  },
  rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; },
  index(k) { return Math.max(0, this.list.findIndex(b => b.k === (k || null))); },
  imgs: {},
  img(e) {
    const key = e.img || e.k;
    if (!this.imgs[key]) { const im = new Image(); im.src = 'img/boards/' + key + '.jpg'; this.imgs[key] = im; }
    const im = this.imgs[key]; return im.complete && im.naturalWidth ? im : null;
  },
  // a board card: the preview picture with a name banner (on = the selected one)
  card(g, e, cx, cy, w, h, on, t) {
    const S = Shell, I = this.info(e.k), x = cx - w / 2, y = cy - h / 2, r = Math.max(10, w * 0.04);
    g.save(); g.shadowColor = on ? e.col : 'rgba(0,0,0,0.55)'; g.shadowBlur = on ? 40 : 16; g.shadowOffsetY = on ? 0 : 8;
    g.fillStyle = '#140a34'; S.rr(g, x, y, w, h, r); g.fill(); g.restore();
    g.save(); S.rr(g, x, y, w, h, r); g.clip();
    const im = this.img(e);
    if (im) g.drawImage(im, x, y, w, h);
    else { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, Char.shade(e.col, 0.3)); gr.addColorStop(1, Char.shade(e.col, -0.5)); g.fillStyle = gr; g.fillRect(x, y, w, h); S.text(g, I.icon, cx, cy + w * 0.06, w * 0.18, '#fff', 'center', 'bold', null); }
    if (on) { // a soft light sweeps across the picture
      const sx = x + ((t * 0.35) % 1.6 - 0.3) * w; const sh = g.createLinearGradient(sx - 80, 0, sx + 80, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.16)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(x, y, w, h);
    }
    const bh = Math.max(34, h * 0.2), bg = g.createLinearGradient(0, y + h - bh * 1.6, 0, y + h); bg.addColorStop(0, 'rgba(10,5,30,0)'); bg.addColorStop(0.45, 'rgba(10,5,30,0.78)'); bg.addColorStop(1, 'rgba(10,5,30,0.95)');
    g.fillStyle = bg; g.fillRect(x, y + h - bh * 1.6, w, bh * 1.6);
    const ns = Math.round(Math.min(34, h * 0.1)); S.text(g, `${I.icon} ${I.name}`, x + w * 0.05, y + h - bh * 0.36, S.fitSize(g, `${I.icon} ${I.name}`, ns, w * 0.9), '#fff', 'left', 'bold', 'rgba(10,5,30,0.9)');
    // group chip
    const C = this.CATS[e.cat], cs = Math.round(Math.max(11, h * 0.042)); g.font = `bold ${cs}px Georgia`; const cw = g.measureText(C.i + ' ' + C.n).width + cs * 1.6;
    g.fillStyle = e.col; S.rr(g, x + w * 0.04, y + h * 0.05, cw, cs * 1.9, cs * 0.95); g.fill(); S.text(g, C.i + ' ' + C.n, x + w * 0.04 + cw / 2, y + h * 0.05 + cs * 1.35, cs, '#fff', 'center', 'bold', 'rgba(0,0,0,0.35)');
    g.restore();
    g.strokeStyle = on ? '#fff' : 'rgba(255,255,255,0.25)'; g.lineWidth = on ? 5 : 2; S.rr(g, x, y, w, h, r); g.stroke();
    if (on) { g.strokeStyle = e.col; g.lineWidth = 3; S.rr(g, x - 6, y - 6, w + 12, h + 12, r + 5); g.stroke(); }
  },
  // the rules summary for the options page
  rules(O) {
    const LU = O.map === 'ludo' || O.map === 'ludox', LL = O.map === 'lifelane' || O.map === 'lifecity', LD = LU || LL || O.map === 'snakes' || O.map === 'wildwood';
    const lines = O.map === 'ludox' ? ['🌀 All the Ludo rules — kills, count-backs, slides, blockades — but gone WILD.', '❓ Mystery boxes on the track: rocket boots, banana peels, lightning zaps, shields, free tokens, wild cards…', '☄️ From round 2 every round opens with a CHAOS event: meteor shower, tornado, bomb rain, jailbreak, swap meet…', '🃏 Wild cards 🚀 Rocket · 🔄 Swap · 🌋 Quake join the deck — and you can hold 2.']
      : O.map === 'lifecity' ? ['🌃 Life Lane in the big city: buy shops, upgrade, collect rent, pick a job, get insured.', '🚇 Metro stations zip you across town (and past PAYDAY). 🦹 Heists: rob a rival — 1–2 and you\'re BUSTED.', '🪙 Crypto kiosks: most rolls crash to zero… but a 6 goes TO THE MOON (×5)!', '🔥 Every year one district is HOT: its rents are doubled. 🏙️ City cards: UFOs, money rain, block parties…']
      : O.map === 'wildwood' ? ['🌴 Race one winding trail through six lands, from the Jungle Gate to the Sun Temple.', '🥁 Omen drums: draw a creature and PLACE it in a rival\'s path — stampedes, shadow cats, thieving monkeys, webs, vines, crocs…', '🌉 Road hazards: rickety bridges, quicksand, whirlpools, lava vents, boulder traps. 🌿 Vine swings & 🗝️ secret passages help!', '🎒 Gear: 🧭 +3 · 🔥 scare creatures · 🗡️ cut webs · 🪢 escape traps. ⛺ Camps are safe. ⚔️ Catch a rival to duel.']
      : LL ? ['🎲 Roll two dice and go round. Pass 💰 PAYDAY to earn your job\'s salary.', '🏷️ Buy shops you land on; land on your own to upgrade (🏠 → 🏨). Rivals pay you rent.', '⚔️ Rent too high? HAGGLE with a VS duel: win = free, lose = double. Land on a rival: STREET BRAWL for 15 coins.', '⚠️ Accidents happen! 🛡️ Insurance (from Payday or the office) covers them all for 3 years.', '💼 Jobs have perks: the Doctor gets hospital bills, the Police get bail, the Agent gets premiums…', '🚔 Prison: pay bail or roll 5–6. 🎮 Minigames pay 20/10/5. Richest life wins!'] : LU ? ['🎲 Hit the dice. A 6 brings a token out and rolls again — or press Ⓑ after a 6 to stop and keep your rolls.', '💥 Kill by landing on a rival, counting BACK onto it (from anywhere, rolls can be added) or SLIDING across a lane. Going back is ONLY allowed to kill. You take their square — and keep your progress: 2+ squares behind your start leads home, the one square just behind it goes round again.', '🏠 Home columns aren\'t safe: count into a rival\'s column to kill. Kill a rival in YOUR column and you\'re in your home.', '➡️ One kill per landing; slide kills are optional. Forward kills happen on your final square — pass a rival and keep counting if you like. A token that went forward can\'t count back that turn. Every roll must be used, or none are.', '🧱 Two of your tokens on one square make a wall nobody can pass — in your home column too. ☆ stars are safe. 💣 Bombs, like kills, only hit a token\'s final square — 🛡️ a shield blocks them. You never have to kill.', (O.starChaser ? '🌟 STAR CHASER: all 4 tokens on the 4 different ☆ stars = TOTAL TELEPORT home! 🏆 First home picks: play on or end.' : '🏆 First home chooses: the rest play on for places, or the game ends. 🎮 Minigame winners get a card.')] : LD ? ['🐍 Race from square 1 to square 100. A 6 rolls again.', '🪜 Land at the foot of a ladder and climb up.', '🐍 Land on a snake\'s head and slide down to its tail.', '🍀 The golden LUCKY ladder climbs 20 → 81. 💀 The GIANT snake drops 91 → 11!', '🎁 Gifts & minigame wins give cards (hold 2): Double Dice, Snake Charm, and TRAPS to plant: 🍌 back 4, 💣 back 10, ❄️ lose a turn.', '⚔️ Land on the same square as a rival: you MAY duel them. Win = they go back to the START; lose = nothing happens.', '🏁 Exact roll to reach 100 — too much and you bounce back.'] : ['⭐ Buy stars at the bank where the star is — it moves after every sale.', '🏰 Stash coins and stars in your Hold (your Gate space) to keep them safe…', '🏴‍☠️ …but rivals can RAID it! Day: mostly nothing. Night: rich pickings. Golden hour: best for stars.', '🐕 Guard dogs, traps and padlocks protect Holds.', '🔥 The last 5 rounds: double spaces and DUELS when you land on a rival.', '🏡 A Hold can\'t be raided while its owner is within 5 spaces of home.'];
    return lines;
  },
};

Object.assign(Shell, {
  // ------------------------------------------------------------------ BOARD PICKER (carousel)
  scr_boardpick(g) {
    const BP = BoardPick, L = BP.list, N = L.length, O = this.boardOpts;
    if (!this._bp || this._bp.scr !== this.st0) { const i = BP.index(O.map); this._bp = { i, pos: i, scr: this.st0 }; L.forEach(e => BP.img(e)); }
    const P = this._bp, i0 = P.i;
    if (this.any('left')) P.i = (P.i + N - 1) % N;
    if (this.any('right')) P.i = (P.i + 1) % N;
    const jump = d => { const c = (L[P.i].cat + d + BP.CATS.length) % BP.CATS.length; P.i = L.findIndex(e => e.cat === c); };
    if (this.any('lb') || this.any('x') || this.any('up')) jump(-1);
    if (this.any('rb') || this.any('y') || this.any('down')) jump(1);
    if (P.i !== i0) { Sfx.tone(L[P.i].cat !== L[i0].cat ? 660 : 880, 0.04, 'triangle', 0.04); P.at = this.t; }
    // glide the carousel the short way round
    let d = P.i - P.pos; d -= Math.round(d / N) * N; if (Math.abs(d) > 1.6) { P.pos += d - Math.sign(d) * 1.6; d = Math.sign(d) * 1.6; } P.pos += d * 0.2; if (Math.abs(d) < 0.002) P.pos = P.i; P.pos = (P.pos + N) % N;
    const e = L[P.i], I = BP.info(e.k), C = BP.CATS[e.cat];
    // a wash of the board's colour behind everything
    g.save(); const wash = g.createRadialGradient(640, 330, 60, 640, 330, 700); wash.addColorStop(0, BP.rgba(e.col, 0.42)); wash.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = wash; g.fillRect(0, 0, 1280, 720); g.restore();
    this.text(g, 'Choose a board', 640, 54, 40, '#ffe680');
    // group chips
    let cw = 0; const ws = BP.CATS.map((c, k) => { g.font = 'bold 16px Georgia'; const n = L.filter(b => b.cat === k).length, w = g.measureText(`${c.i} ${c.n} ${n}`).width + 30; cw += w + 10; return w; });
    let cx = 640 - (cw - 10) / 2;
    BP.CATS.forEach((c, k) => {
      const on = k === e.cat, w = ws[k], n = L.filter(b => b.cat === k).length;
      g.fillStyle = on ? e.col : 'rgba(255,255,255,0.12)'; this.rr(g, cx, 74, w, 32, 16); g.fill(); if (on) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
      this.text(g, `${c.i} ${c.n} ${n}`, cx + w / 2, 96, 16, '#fff', 'center', 'bold', on ? 'rgba(0,0,0,0.35)' : null);
      const cx0 = cx; this.hit(cx0, 74, w, 32, () => { P.i = L.findIndex(b => b.cat === k); P.at = this.t; });
      cx += w + 10;
    });
    // the carousel: far cards first, the chosen one on top
    const CW = 540, CH = 338, CY = 300, cards = [];
    for (let k = 0; k < N; k++) { let o = k - P.pos; o -= Math.round(o / N) * N; if (Math.abs(o) < 2.7) cards.push({ k, o }); }
    cards.sort((a, b) => Math.abs(b.o) - Math.abs(a.o));
    cards.forEach(({ k, o }) => {
      const u = Math.abs(o), sg = Math.sign(o), x = 640 + sg * (u <= 1 ? 410 * u : 410 + (u - 1) * 190), sc = 1 - 0.42 * Math.min(1, u) - 0.16 * Math.max(0, u - 1);
      const on = k === P.i && u < 0.5, pop = on && P.at ? Math.max(0, 1 - (this.t - P.at) * 5) : 0;
      g.save(); g.globalAlpha = Math.max(0, Math.min(1, 1 - Math.max(0, u - 1.2) * 0.9)); if (u > 0.5) { g.filter = 'saturate(0.75) brightness(0.8)'; }
      BP.card(g, L[k], x, CY + u * 18, CW * sc * (1 + pop * 0.03), CH * sc * (1 + pop * 0.03), on, this.t);
      g.restore();
      this.hit(x - CW * sc / 2, CY + u * 18 - CH * sc / 2, CW * sc, CH * sc, () => { if (k === P.i) this.pickBoard(); else { P.i = k; P.at = this.t; } });
    });
    // arrows either side
    const ab = Math.sin(this.t * 5) * 4;
    [[-1, 46], [1, 1234]].forEach(([s, x]) => { g.fillStyle = 'rgba(20,10,50,0.7)'; g.beginPath(); g.arc(x, CY, 26, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2; g.stroke(); this.text(g, s < 0 ? '◀' : '▶', x + s * ab * 0.5, CY + 9, 26, '#ffe680', 'center', 'bold', null); this.hit(x - 30, CY - 30, 60, 60, () => { P.i = (P.i + N + s) % N; P.at = this.t; }); });
    // about the chosen board
    this.panel(g, 170, 500, 940, 120, 'rgba(20,10,50,0.72)', e.col);
    this.text(g, `${I.icon} ${I.name}`, 640, 538, 28, '#ffe680');
    MGH.wrapBox(g, I.blurb, 640, 566, 880, 22, '#f0ecff', 17, 46, 'bpick:' + (e.k || 'x'), 'center');
    // dots
    L.forEach((b, k) => { const x = 640 + (k - (N - 1) / 2) * 22 + (b.cat - (BP.CATS.length - 1) / 2) * 10; g.fillStyle = k === P.i ? '#fff' : b.cat === e.cat ? Char.shade(e.col, 0.2) : 'rgba(255,255,255,0.25)'; g.beginPath(); g.arc(x, 642, k === P.i ? 6 : 4, 0, 7); g.fill(); });
    this.hints(g, [['◀▶', 'Browse'], ['LB', '▲▼ Groups'], ['A', 'Choose'], ['B', 'Back']]);
    if (this.any('a') || this.any('start')) { this.pickBoard(); return; }
    if (this.any('b')) this.go('menu');
  },
  pickBoard() {
    const e = BoardPick.list[this._bp.i]; this.boardOpts.map = e.k;
    Sfx.tone(660, 0.1, 'triangle', 0.07); Sfx.tone(990, 0.14, 'triangle', 0.06, 0, 0.07);
    this.go('boardsetup'); this.sel = 99; // land on "Start" so A, A gets going straight away
  },

  // ------------------------------------------------------------------ BOARD OPTIONS
  scr_boardsetup(g) {
    const O = this.boardOpts, R_ = [10, 12, 15, 20];
    O.style = 'print'; if (O.map === 'star') O.map = null;
    const LU = O.map === 'ludo' || O.map === 'ludox', LL = O.map === 'lifelane' || O.map === 'lifecity', LD = LU || LL || O.map === 'snakes' || O.map === 'wildwood', LY = [8, 12, 16, 20], G_ = [1, 2, 3, 4], MGE = [1, 2, 3, 5, 10, 0], LR = [0, 15, 20, 30, 40];
    if (O.ludoRounds === undefined) O.ludoRounds = 0; if (!O.ludoGoal) O.ludoGoal = 4; if (O.mgEvery === undefined) O.mgEvery = 1; if (!O.lifeYears) O.lifeYears = 12;
    const cyc = (arr, v, d) => arr[(arr.indexOf(v) + d + arr.length) % arr.length], onoff = b => (b ? 'On' : 'Off');
    const mgLab = n => (n === 0 ? 'Off' : n === 1 ? 'Every round' : `Every ${n} rounds`);
    const BP = BoardPick, I = BP.info(O.map), BL = BP.list;
    let items = [
      { ludoOnly: 1, onlyLudo: 1, label: '🏠 Tokens to win', val: O.ludoGoal, sub: O.ludoGoal === 4 ? 'Classic: bring all 4 tokens home' : `Quick game: first to get ${O.ludoGoal} token${O.ludoGoal > 1 ? 's' : ''} home`, lr: d => { O.ludoGoal = cyc(G_, O.ludoGoal, d); }, col: '#8fd8ff' },
      { ludoOnly: 1, onlyLudo: 1, label: '⏱️ Round limit', val: O.ludoRounds ? `${O.ludoRounds} rounds` : 'Off', sub: O.ludoRounds ? 'When rounds run out, most tokens home wins' : 'Play until someone gets their tokens home', lr: d => { O.ludoRounds = cyc(LR, O.ludoRounds, d); }, col: '#8fd8ff' },
      { ludoOnly: 1, onlyLudo: 1, label: '🌟 Star Chaser', val: onoff(O.starChaser), sub: O.starChaser ? 'All 4 tokens on the 4 ☆ stars = instant win!' : 'The rare star win is switched off', lr: () => { O.starChaser = !O.starChaser; }, col: '#ffe680' },
      { ludoOnly: 1, onlyLudo: 1, label: '🎨 Rotate colours', val: onoff(O.rotateColors), sub: O.rotateColors ? 'Corners are dealt at random each game' : 'P1 Red · P2 Green · P3 Yellow · P4 Blue', lr: () => { O.rotateColors = !O.rotateColors; }, col: '#ff9ab0' },
      { ludoOnly: 1, onlyLife: 1, label: '📅 Years', val: O.lifeYears, sub: `${O.lifeYears} rounds · the last 3 are BOOM TIME (rents and salaries ×2)`, lr: d => { O.lifeYears = cyc(LY, O.lifeYears, d); }, col: '#8fd8ff' },
      { ludoOnly: 1, label: '🎮 Minigames', val: mgLab(O.mgEvery), sub: O.mgEvery ? (LL ? 'Prize money 20 / 10 / 5' : O.map === 'wildwood' ? 'Winner gets a piece of gear' : 'Winner gets a power card') : 'No minigames: just the board game', lr: d => { O.mgEvery = cyc(MGE, O.mgEvery, d); }, col: '#ffcc33' },
      { ludoHide: 1, label: '🔁 Rounds', val: O.rounds, sub: 'Final Frenzy in the last 5 rounds', lr: d => { O.rounds = cyc(R_, O.rounds, d); }, col: '#8fd8ff' },
      { ludoHide: 1, label: '⭐ Bonus stars', val: onoff(O.bonus), sub: O.bonus ? `A secret 1–${O.rounds <= 12 ? 2 : 3} extra stars at the end` : 'No bonus stars', lr: () => { O.bonus = !O.bonus; }, col: '#ffcc33' },
      { ludoHide: 1, label: '🔍 Board info', val: onoff(O.info), sub: O.info ? 'Shows where the star goes next and more' : 'Hidden — keep everyone guessing', lr: () => { O.info = !O.info; }, col: '#c8a0ff' },
      { label: '🗺️ Board', val: I.name, sub: 'A: see all boards · ◀ ▶ switch', lr: d => { O.map = BL[(BP.index(O.map) + d + BL.length) % BL.length].k; }, fn: () => this.go('boardpick'), col: I.col },
      { label: '▶ Start the party!', sub: LD ? (LU ? `First to ${O.ludoGoal} home${O.ludoRounds ? ` or most after ${O.ludoRounds} rounds` : ''}` : LL ? `${O.lifeYears} years · richest life wins` : O.map === 'wildwood' ? 'First to the Sun Temple wins' : 'First to square 100 wins') + ` · minigames: ${mgLab(O.mgEvery).toLowerCase()}` : `${O.rounds} rounds · most stars wins`, fn: () => Board.start(this.players(), Object.assign({}, O)), col: '#7cf06a' },
    ];
    items = items.filter(it => (LD ? !it.ludoHide && (LU || !it.onlyLudo) && (LL || !it.onlyLife) : !it.ludoOnly));
    // header
    g.save(); const wash = g.createRadialGradient(920, 300, 60, 920, 300, 700); wash.addColorStop(0, BP.rgba(I.col, 0.34)); wash.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = wash; g.fillRect(0, 0, 1280, 720); g.restore();
    this.text(g, `${I.icon} ${I.name}`, 640, 52, this.fitSize(g, `${I.icon} ${I.name}`, 40, 1100), '#ffe680');
    this.text(g, 'Game options', 640, 80, 17, '#d8ccff', 'center', 'bold', null);
    const n = items.length, gap = n > 6 ? 76 : 84, h = n > 6 ? 62 : 68, y0 = 112;
    this.menuList(g, items, 80, y0, 480, h, gap);
    if (y0 + n * gap < 500) { // room left: who's playing
      const ly = y0 + n * gap + 24; this.panel(g, 80, ly, 480, 640 - ly, 'rgba(20,10,50,0.55)');
      this.text(g, 'Players', 320, ly + 30, 17, '#ffe680', 'center', 'bold', null);
      const r = Math.min(30, (640 - ly - 90) / 2.6); this.lineup(g, 155, ly + 44 + r * 1.1, 110, r);
    }
    // board picture + rules
    const px = 610, py = 100, pw = 620, ph = 560;
    this.panel(g, px, py, pw, ph, 'rgba(20,10,50,0.78)', I.col);
    g.save(); this.rr(g, px + 12, py + 12, pw - 24, 230, 16); g.clip();
    const im = BP.img(I); if (im) { const sw = im.naturalWidth, sh = im.naturalWidth * 230 / (pw - 24), sy = Math.max(0, (im.naturalHeight - sh) / 2); g.drawImage(im, 0, sy, sw, Math.min(sh, im.naturalHeight), px + 12, py + 12, pw - 24, 230); }
    else { g.fillStyle = I.col; g.fillRect(px, py, pw, 250); }
    const fg = g.createLinearGradient(0, py + 160, 0, py + 242); fg.addColorStop(0, 'rgba(10,5,30,0)'); fg.addColorStop(1, 'rgba(10,5,30,0.9)'); g.fillStyle = fg; g.fillRect(px, py + 150, pw, 100);
    this.text(g, BP.CATS[I.cat].i + ' ' + BP.CATS[I.cat].n + ' · ' + BP.CATS[I.cat].d, px + 26, py + 230, 15, '#fff', 'left', 'bold', 'rgba(10,5,30,0.9)');
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2; this.rr(g, px + 12, py + 12, pw - 24, 230, 16); g.stroke();
    this.text(g, '📖 How it plays', px + 26, py + 278, 19, '#ffe680', 'left', 'bold', null);
    const lines = BP.rules(O), maxW = pw - 52, top = py + 304, avail = py + ph - 18 - top;
    let fs = 16; for (; fs > 11; fs--) { g.font = `${fs}px Georgia, serif`; let tot = 0; lines.forEach(l => { tot += this.lineCount(g, l, maxW) * (fs + 5) + 8; }); if (tot <= avail) break; }
    let yy = top; lines.forEach(l => { yy = this.wrap(g, l, px + 26, yy, maxW, fs + 5, fs, '#f0ecff') + fs + 13; });
    this.hints(g, [['A', 'Choose'], ['◀▶', 'Change'], ['B', 'Boards']]);
    if (this.any('b')) this.go('boardpick');
  },
  lineCount(g, s, maxW) { const words = String(s || '').split(' '); let line = '', n = 1; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { n++; line = w; } else line = t; } return n; },
});
// every visit to the picker starts on the current board
(function () { const go0 = Shell.go; Shell.go = function (screen, st) { const r = go0.call(this, screen, st); this.st0 = (this.st0 || 0) + 1; return r; }; })();
Shell.KEYCAP['◀▶'] = '← →';
