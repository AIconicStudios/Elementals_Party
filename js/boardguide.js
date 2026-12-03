'use strict';
// Board guide + reading order + zoom:
//  • Every board opens by asking if anyone is new; if so it walks through that board's own mechanics.
//    The same pages live in Help under "🗺️ This board".
//  • Ⓐ to continue belongs to the right person: the player a message is about (or whose turn it is);
//    messages for everybody are continued by Player 1 (the first human seat).
//  • LB cycles the board camera: close-up (default) → medium → whole board → close-up. The choice stays until LB is pressed again.
(() => {
  // ---------------------------------------------------------------- guide pages: [icon, title, text]
  const SHARED = [
    ['⭐', 'Goal', 'Collect the most stars. The star waits at the glowing bank and flies to another bank once bought.'],
    ['🏰', 'Your Hold', 'Pass your own Gate to stash coins and stars. Stashed coins still pay for shops and stars — and the Ankar can\'t touch them.'],
    ['👁️', 'The Ankar', 'There is one Ankar\'s Altar per board. Land on it (or ring an Ankar Bell) to wake it. It then roams 1–5 spaces after every round and robs coins you carry — and a carried star once it turns red.'],
    ['🎮', 'Controls', 'Ⓨ map · Ⓧ item bag · LB zoom (close / medium / whole board) · RB emote. Messages wait for Ⓐ from the player they are about.'],
  ];
  const GUIDE = {
    classic: [['🗺️', 'The Crossing', 'A square loop with four inner shortcuts. Each shortcut has a guardian at its fork — pay, duel or sneak past.'],
      ['🌦️', 'Time & weather', 'Day, golden hour and night change prices and thieves. The Weather Vane sets the weather for a round.']],
    carnival: [['🎪', 'Fun House Fair', 'A round fairground. The four inner paths are U-shaped rides that dip toward the carousel in the middle.'],
      ['🤸', 'Trampolines & the Clown Cannon', 'Trampolines bounce you 4 spaces on. The Clown Cannon fires you to the gate of another area.'],
      ['🎈', 'Balloon parade', 'Balloons float over a few spaces — land under one to pop it for 8 coins or a prize. A new parade floats in when they run low.'],
      ['🔄', 'The carousel turns', 'After every round the carousel turns — anyone standing on an inner path rides round to the NEXT inner path.'],
      ['🎟️', 'Ticket Booth & Prize Wheel', 'Ticket Booth: hop onto any inner path you like. Prize Wheel: spin for a jackpot… or a whoopee cushion.'],
      ['🎯', 'Fairground spaces', 'Dunk Tank: soak a rival for 5 coins · Ring Toss: press Ⓐ on time for 10 · Funhouse Mirror: swap places · Cotton Candy: +4 coins and +2 next roll.'],
      ['🎫', 'Board item: Golden Ticket', 'Only sold here — warps you to the space right before the star.']],
    volcano: [['🌋', 'Volcano Rumble', 'A wavy mountain road with zig-zag switchback trails climbing past the crater.'],
      ['🔥', 'The fuse', 'The volcano rumbles every round (fuse 0–3). Six spaces are circled while it burns — when it ERUPTS, lava bombs hit them (−5 if you stand there) and leave lava pools for 2 rounds: walking through costs 1, landing in one costs 4.'],
      ['♨️', 'Hot Springs & geysers', 'Hot Spring: a soak pays 6 coins. Geysers on the trails blast you along.'],
      ['🖤', 'Mountain spaces', 'Obsidian Thief: take 4 from the richest rival · Lava Slide: slide 4 further · Ash Cloud: next roll only 1–3 · Ember Forge: pay 3 for an item.'],
      ['🥾', 'Board item: Fire Boots', 'Only sold here — lava and ash can\'t hurt you for 3 rounds.']],
    pirate: [['🏴‍☠️', 'Pirate Cove', 'Four islands, each a ring of spaces, joined by rope bridges. A jungle trail cuts across every island.'],
      ['💥', 'Cannon fire', 'The pirate ship blasts one side every round — anyone there loses coins into the buried treasure. It shows which side it aims at next.'],
      ['🌊', 'High tide', 'Every third round the tide floods the island trails — everyone must stay on the main road for that round.'],
      ['🪣', 'Treasure & pirate spaces', 'Dig Spot: dig up the whole treasure · Parrot: nicks 3 coins into it · Kraken: steals an item (or 5 coins) · Bottle: free item · Plank: −3 coins, back 3.'],
      ['🗺️', 'Board item: Treasure Map', 'Only sold here — dig up the treasure from anywhere.']],
    clock: [['🕰️', 'Clocktower Night', 'A twelve-sided clock-face ring. The inner paths step in like the teeth of a gear.'],
      ['👉', 'The clock hand', 'Every round the hand points at an area (shown under the clock) — blue spaces there pay TRIPLE and show +9. Clock Gear spaces warp you to where it points.'],
      ['🔔', 'Midnight Chime', 'Every 4th round, for one round, blue spaces COST coins and red spaces GIVE coins.'],
      ['⏳', 'Time spaces', 'Rewind: back to where your turn began · Cuckoo: every rival pays you 2 · Pendulum: 4 forward or back · Hourglass: roll 1–6 and move again.'],
      ['⏱️', 'Board item: Stopwatch', 'Only sold here — roll two dice this turn.']],
  };
  Board.guidePages = G => (GUIDE[G && G.map] || GUIDE.classic).concat(SHARED);

  // ---------------------------------------------------------------- ask at the start, walk through the pages
  const P2 = BoardGame.prototype, fly0 = P2.flyover;
  P2.flyover = async function () {
    await fly0.call(this);
    const first = this.players.find(p => p.human); if (!first || Settings.test) return;
    const M = this.map && BD.MAPS[this.map], name = M ? `${M.icon} ${M.name}` : '🗺️ The Crossing';
    const v = await Board.ask(first.i, `${name} — anyone new to this board?`, [
      { label: '📖 Show me how this board works', value: 1, desc: 'A quick tour of this board\'s own rules, spaces and item.' },
      { label: '▶ We know it — let\'s play!', value: 0, desc: 'You can read it any time: Help → 🗺️ This board.' }], () => 0);
    if (!v) return;
    const pages = Board.guidePages(this); Board.cam.target = { x: BD.W / 2, y: BD.H / 2 };
    for (let k = 0; k < pages.length; k++) { const [ic, t, d] = pages[k]; await Board.banner(`${ic} ${t}  (${k + 1}/${pages.length})`, d, 4000, false, { all: true }); }
    Board.cam.target = null;
  };

  // ---------------------------------------------------------------- who presses Ⓐ
  // A message names a player → that player continues it (if human). Otherwise whoever's turn it is.
  // Messages for everybody (or during a computer's turn) → Player 1.
  const banner0 = Board.banner;
  Board.banner = function (title, sub, ms = 2000, small = false, o = {}) {
    const pr = banner0.call(this, title, sub, ms, small, o), B = this.ui.banner, G = this.game;
    if (B && G && o.who == null) {
      const txt = `${title} ${sub || ''}`, named = G.players.filter(p => new RegExp(`(^|[^A-Za-z])${p.name.replace(/[^A-Za-z0-9]/g, '.')}([^A-Za-z]|$)`).test(txt));
      const cur = this.current >= 0 ? G.P(this.current) : null;
      if (o.all) B.who = null;
      else if (cur && named.includes(cur) && cur.human) B.who = cur.i;
      else if (named.length) { const h = named.find(p => p.human); B.who = h ? h.i : null; if (!h) B.all = true; }
      else if (cur && cur.human) B.who = cur.i;
      else B.all = true;
    }
    return pr;
  };
  // "all" now means Player 1 (the first human) rather than anyone
  const up0 = Board.update;
  Board.update = function (dt) {
    const G = this.game, B = this.ui && this.ui.banner;
    if (G && B && B.wait && (B.all || B.who == null || !G.P(B.who) || !G.P(B.who).human)) { const h = G.players.find(p => p.human); if (h) { B.who = h.i; B.all = false; } }
    // LB: close-up → medium → whole board
    if (G && !this.paused && !Settings.test && !this.help && !this.mapView && !this.bag)
      for (const p of G.players) if (p.human && this.devOf(p.i).lb) { this.zoomLvl = ((this.zoomLvl || 0) + 1) % 3; this.zoomShow = 1.6; Sfx.tone(560 + this.zoomLvl * 160, 0.06, 'triangle', 0.05); break; }
    if (this.zoomShow) this.zoomShow = Math.max(0, this.zoomShow - dt);
    const lvl = this.zoomLvl || 0, z0 = this.cam.z, f0 = this.focus;
    if (lvl && !this.cam.target && z0 > (BD.ZFAR || 0.4) + 0.05) { this.cam.z = lvl === 1 ? Math.max(0.62, z0 * 0.55) : (BD.ZFAR || 0.4); if (lvl === 2) this.focus = null; }
    const r = up0.call(this, dt); this.cam.z = z0; this.focus = f0; return r;
  };
  const draw0 = Board.draw;
  Board.draw = function (g, dt) {
    draw0.call(this, g, dt);
    if (!this.game || !this.zoomShow) return;
    const L = ['🔍 Close-up', '🔍 Medium', '🗺️ Whole board'][this.zoomLvl || 0], a = Math.min(1, this.zoomShow * 2);
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(30,18,70,0.9)'; Shell.rr(g, 540, 640, 200, 40, 20); g.fill(); g.strokeStyle = '#ffe680'; g.lineWidth = 2; Shell.rr(g, 540, 640, 200, 40, 20); g.stroke();
    Shell.text(g, `LB  ${L}`, 640, 667, 17, '#fff', 'center', 'bold'); g.restore();
  };
})();
