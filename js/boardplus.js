'use strict';
// Board quality-of-life: messages wait for the reader (Ⓐ to continue), Ⓨ opens the map and Ⓧ the item bag at any
// time, and a bigger, more random pool of bonus stars.
(() => {
  // ---- messages that wait: anything meant to be read stays up until the right player presses Ⓐ
  const banner0 = Board.banner.bind(Board);
  Board.banner = function (title, sub, ms = 2000, small = false, o = {}) {
    const humans = this.game && this.game.players.some(p => p.human), wait = humans && !Settings.test && ms >= 1000;
    const pr = banner0(title, sub, ms, small);
    if (this.ui.banner) { this.ui.banner.wait = wait; if (o.who != null) this.ui.banner.who = o.who; if (o.all) this.ui.banner.all = true; }
    return pr;
  };
  const drawB0 = Board.drawBanner;
  Board.drawBanner = function (g, B, t) {
    drawB0.call(this, g, B, t);
    if (!B.wait || B.t < 0.3) return;
    const y = (B.small ? 150 : 250) + (B.sub ? (B.small ? 46 : 70) : 44), G = this.game, who = B.whoList || [], one = who.length === 1 ? G.P(who[0]) : null, bob = Math.sin(t * 6) * 3;
    g.save(); g.fillStyle = one ? one.color : '#ffcc33'; Shell.rr(g, 560, y + bob - 4, 160, 32, 16); g.fill(); g.strokeStyle = '#1e2a6e'; g.lineWidth = 3; Shell.rr(g, 560, y + bob - 4, 160, 32, 16); g.stroke();
    g.fillStyle = '#2ac04a'; g.beginPath(); g.arc(584, y + bob + 12, 11, 0, 7); g.fill(); Shell.text(g, 'A', 584, y + bob + 18, 15, '#fff', 'center', 'bold', null);
    Shell.text(g, one ? one.name : 'continue', 652, y + bob + 18, 16, '#1e2a6e', 'center', 'bold', null); g.restore();
  };

  // ---- Ⓨ map and Ⓧ item bag, any time on the board
  const up0 = Board.update;
  Board.update = function (dt) {
    const G = this.game;
    if (G && !this.paused && !Settings.test) {
      if (this.bag) { this.bag.t += dt; if (this.bag.t > 0.2 && (Shell.any('b') || Shell.any('x') || Shell.any('start'))) this.bag = null; this.t += dt; return; }
      if (!this.help && !this.mapView) for (const p of G.players) { if (!p.human) continue; const E = this.devOf(p.i);
        if (E.y) { Sfx.tone(700, 0.06, 'triangle', 0.05); this.openOverlay('map').then(() => {}); break; }
        if (E.x) { const P = this.ui.prompt; // on your own turn menu, Ⓧ jumps straight to your first item
          if (P && P.i === p.i && P.bot === undefined) { const k = P.options.findIndex(o => o.value && BD.ITEMS[o.value]); if (k >= 0) { P.sel = k; Sfx.tone(880, 0.05, 'triangle', 0.05); break; } }
          this.bag = { i: p.i, t: 0 }; Sfx.tone(820, 0.06, 'triangle', 0.05); break; } }
      else if (this.mapView && this.mapView.t > 0.25) for (const p of G.players) if (p.human && this.devOf(p.i).y) { Shell.ev[Shell.seats[p.i].dev] && (Shell.ev[Shell.seats[p.i].dev].b = true); }
    }
    return up0.call(this, dt);
  };
  const draw0 = Board.draw;
  Board.draw = function (g, dt) {
    draw0.call(this, g, dt);
    const B = this.bag; if (!B || !this.game) return;
    const G = this.game, p = G.P(B.i), H = G.holds[B.i], k = Math.min(1, B.t / 0.15);
    g.save(); g.globalAlpha = k; g.fillStyle = 'rgba(10,6,30,0.6)'; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = 'rgba(30,18,70,0.96)'; Shell.rr(g, 340, 120, 600, 480, 26); g.fill(); g.strokeStyle = p.color; g.lineWidth = 5; Shell.rr(g, 340, 120, 600, 480, 26); g.stroke();
    Char.draw(g, 400, 180, 30, p.el.id, p.color, { headOnly: true, noArms: true, noFeet: true, noShadow: true, mood: 'happy', seed: p.i });
    Shell.text(g, `${p.name}'s bag`, 450, 190, 30, p.color, 'left', 'bold');
    Shell.text(g, `🪙 ${p.coins} on hand   🏰 ${H.coins}🪙 ${H.stars}⭐ in your Hold`, 640, 240, 18, '#ffe680');
    if (!p.items.length) Shell.text(g, 'No items yet — shops sell them at the banks.', 640, 360, 20, '#d8ccff');
    p.items.forEach((id, q) => { const it = BD.ITEMS[id], y = 280 + q * 74; g.fillStyle = 'rgba(255,255,255,0.08)'; Shell.rr(g, 370, y, 540, 64, 14); g.fill();
      MGH.emoji(g, it.icon, 410, y + 32, 34); Shell.text(g, it.name, 450, y + 26, 20, '#fff', 'left', 'bold'); Shell.wrap(g, it.desc, 450, y + 48, 440, 16, 13, '#c8b8ff', 'left'); });
    Shell.text(g, 'Use items from your turn menu · Ⓑ / Ⓧ close', 640, 580, 15, '#b8aee0');
    g.restore();
  };

  // ---- bonus stars: a wide, random mix (not always the most deserving)
  BoardBonus.criteria = function (G) {
    const P = G.players, rnd = {}; P.forEach(p => { rnd[p.i] = Math.random(); });
    return [
      { name: 'Coin Tycoon', icon: '🪙', desc: 'Most coins at the end', score: p => G.totCoins(p.i), ok: true },
      { name: 'Minigame Star', icon: '🎮', desc: 'Most minigames won', score: p => p.st.mgWins, ok: true },
      { name: 'Red Space Regular', icon: '🍂', desc: 'Landed on the most red spaces', score: p => p.st.reds, ok: true },
      { name: 'Master Thief', icon: '🏴‍☠️', desc: 'Stole the most in raids', score: p => p.st.stolen, ok: P.some(p => p.st.stolen > 0) },
      { name: 'Walking Disaster', icon: '🌧️', desc: 'Suffered the most misfortune', score: p => p.st.bad, ok: true },
      { name: 'Wanderer', icon: '🚶', desc: 'Walked the furthest', score: p => p.st.moved, ok: true },
      { name: 'Couch Potato', icon: '🛋️', desc: 'Walked the least', score: p => 1000 - p.st.moved, ok: true },
      { name: 'Big Spender', icon: '🛍️', desc: 'Spent the most coins', score: p => p.st.spent, ok: true },
      { name: 'Penny Pincher', icon: '🐷', desc: 'Spent the least', score: p => 1000 - p.st.spent, ok: true },
      { name: 'Event Magnet', icon: '🌀', desc: 'Hit the most event spaces', score: p => p.st.events, ok: true },
      { name: 'Duel Champion', icon: '⚔️', desc: 'Won the most duels', score: p => p.st.duelWins, ok: P.some(p => p.st.duelWins > 0) },
      { name: 'Punching Bag', icon: '🥊', desc: 'Got bumped the most', score: p => p.st.punched, ok: P.some(p => p.st.punched > 0) },
      { name: 'Ankar Snack', icon: '👁️', desc: 'Robbed by the Ankar the most', score: p => p.st.ankar || 0, ok: P.some(p => p.st.ankar > 0) },
      { name: 'Homebody', icon: '🏰', desc: 'Most coins kept safe in their Hold', score: p => G.holds[p.i].coins, ok: P.some(p => G.holds[p.i].coins > 0) },
      { name: 'Pack Rat', icon: '🎒', desc: 'Most items left in the bag', score: p => p.items.length, ok: P.some(p => p.items.length > 0) },
      { name: 'Underdog', icon: '🐶', desc: 'Fewest coins at the end', score: p => 1000 - G.totCoins(p.i), ok: true },
      { name: 'Lucky Draw', icon: '🎟️', desc: 'Picked completely at random', score: p => rnd[p.i], ok: true },
      { name: 'Fashion Award', icon: '👗', desc: 'Alin simply liked their style', score: p => (rnd[p.i] * 7 + p.i) % 1, ok: true },
    ];
  };
})();
