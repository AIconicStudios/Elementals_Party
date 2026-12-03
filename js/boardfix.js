'use strict';
// Board extras:
//  • Team minigames rotate partners (2v2) and the solo player (1v3), so it's never the same split twice in a row.
//  • New items: 🔃 Reverse Shroom (send yourself or a rival BACK by a dice roll) and 🖐️ Sticky Hand (steal a rival's item).
(() => {
  // ---------------------------------------------------------------- the 3 newest heroes: bios and their own dice
  if (typeof BIO !== 'undefined' && BIO.length < 33) BIO.push('Elite commando. Calm under fire, silent on the move, never misses a mission.', 'A charming night-owl vampire. Elegant cape, sharp fangs, and a weakness for shiny coins.', 'A cheerful god of the sky. Throws lightning for fun and never loses his laurels.');
  if (BD.CDICE.length < 33) { const n0 = BD.CDICE.length; while (BD.CDICE.length < 30) BD.CDICE.push(BD.CDICE[BD.CDICE.length % n0]);
    BD.CDICE.push({ name: 'Recon', faces: [3, 4, 5, 6, 7, '🎁'], desc: 'Spec Ops: steady moves, or pick up gear' },
      { name: 'Bloodmoon', faces: [3, 5, 7, 9, '🧲4', '🪙+3'], desc: 'Vampire: glide far, or drain 4 coins from the leader' },
      { name: 'Thunder', faces: [4, 6, 8, 10, '🪙+5', '🧲4'], desc: 'Sky God: big strides, or strike a rival for 4 coins' }); }
  // ---------------------------------------------------------------- an Ankar summoned with the Bell works for whoever rang it
  {
    const P0 = BoardGame.prototype, use1 = P0.useItem, spawn0 = P0.ankarSpawn, hit0 = P0.ankarHit;
    P0.useItem = async function (i, id) { if (id === 'ankarbell') this._bellBy = i; try { return await use1.call(this, i, id); } finally { this._bellBy = undefined; } };
    P0.ankarSpawn = async function (pos, by) { this.ankar.master = this._bellBy !== undefined ? this._bellBy : null; await spawn0.call(this, pos, by);
      if (this.ankar.master !== null && this.ankar.master !== undefined) await Board.banner(`🔔 The Ankar now hunts for ${this.P(this.ankar.master).name}!`, 'Whatever it snatches from rivals goes straight to them.', 1800, false, { who: this.ankar.master }); };
    P0.ankarHit = async function (i) { const A = this.ankar, q = this.P(i), c0 = q.coins, s0 = q.stars; await hit0.call(this, i);
      const m = A.master; if (m === null || m === undefined || m === i) return; const dc = c0 - q.coins, ds = s0 - q.stars; if (dc <= 0 && ds <= 0) return;
      const P = this.P(m); P.coins += Math.max(0, dc); P.stars += Math.max(0, ds); Sfx.coin();
      await Board.banner(`🔔 The Ankar brings the loot to ${P.name}`, `${dc > 0 ? '+' + dc + ' coins' : ''}${dc > 0 && ds > 0 ? ' and ' : ''}${ds > 0 ? '+' + ds + ' star' : ''} from ${q.name}.`, 1600, false, { who: m }); };
  }
  // ---------------------------------------------------------------- team rotation
  const PAIRS = [[0, 0, 1, 1], [0, 1, 0, 1], [0, 1, 1, 0]];
  const run0 = Board.runMG;
  Board.runMG = function (id, opts = {}) {
    const game = MG.byId[id], G = this.game;
    if (game && G && !opts.teams && (game.mode === '2v2' || game.mode === '1v3')) {
      G.teamRot = G.teamRot || { pair: R.int(0, 2), solo: R.shuffle([0, 1, 2, 3]), k: 0 };
      if (game.mode === '2v2') { G.teamRot.pair = (G.teamRot.pair + 1) % 3; opts = Object.assign({}, opts, { mode: '2v2', teams: PAIRS[G.teamRot.pair].slice() }); }
      else { const solo = G.teamRot.solo[G.teamRot.k++ % 4]; opts = Object.assign({}, opts, { mode: '1v3', teams: [0, 1, 2, 3].map(j => (j === solo ? 0 : 1)) }); }
    }
    return run0.call(this, id, opts);
  };

  // ---------------------------------------------------------------- new items
  Object.assign(BD.ITEMS, {
    reverse: { name: 'Reverse Shroom', icon: '🔃', price: 6, kind: 'play', desc: 'Pick yourself or a rival: roll a dice — the target is sent BACK that many spaces.' },
    grab: { name: 'Sticky Hand', icon: '🖐️', price: 7, kind: 'play', desc: 'Steal a random item from a rival of your choice.' },
  });
  const back = pos => { const s = BD.spaces[pos]; if (s.backTo !== undefined) return s.backTo; if (s.branch !== undefined) { const B = BD.BRANCHES[s.branch], k = B.ids.indexOf(pos); return k > 0 ? B.ids[k - 1] : B.a; } return (pos + 39) % 40; };
  const P2 = BoardGame.prototype, use0 = P2.useItem;
  P2.useItem = async function (i, id) {
    const p = this.P(i), take = () => { const k = p.items.indexOf(id); if (k >= 0) p.items.splice(k, 1); };
    if (id === 'reverse') {
      const opts = this.players.map(q => ({ label: q.i === i ? `🙋 Myself (${p.name})` : `${q.name} (${this.totStars(q.i)}⭐ ${q.coins}🪙)`, value: q.i, desc: q.i === i ? 'Back up toward a bank or a space you missed.' : 'Push a rival away from where they want to go.' })).concat([{ label: '← Back', value: -1 }]);
      const t = await Board.ask(i, '🔃 Reverse Shroom — who goes backwards?', opts, () => BoardAI.reversePick(this, i));
      if (t === null || t < 0) return; take(); this.n.items++;
      const q = this.P(t); await Board.banner('🔃 Reverse Shroom!', `${p.name} rolls to send ${t === i ? 'themself' : q.name} backwards…`, 1200, false, { who: i });
      const n = await Board.dice(i, BD.REG); Board.focus = t;
      for (let k = 0; k < n; k++) { q.pos = back(q.pos); await Board.hop(t); }
      await Board.banner(`⏪ ${q.name} goes back ${n} space${n > 1 ? 's' : ''}!`, '', 1300, true);
      await this.land(t); Board.focus = i; return;
    }
    if (id === 'grab') {
      const rv = this.players.filter(q => q.i !== i), opts = rv.map(q => ({ label: `${q.name} — ${q.items.length ? q.items.map(x => BD.ITEMS[x].icon).join(' ') : 'no items'}`, value: q.i, off: !q.items.length })).concat([{ label: '← Back', value: -1 }]);
      if (!rv.some(q => q.items.length)) { if (p.human) await Board.banner('🖐️ Nobody has an item to steal!', '', 1200, true); return; }
      const t = await Board.ask(i, '🖐️ Sticky Hand — whose bag?', opts, () => rv.filter(q => q.items.length).sort((a, b) => b.items.length - a.items.length)[0].i);
      if (t === null || t < 0) return; const q = this.P(t); if (!q.items.length) return;
      take(); this.n.items++; const k = R.int(0, q.items.length - 1), got = q.items.splice(k, 1)[0]; p.items.push(got); q.st.bad++; Sfx.pop();
      Board.float && Board.float(i, `+${BD.ITEMS[got].icon}`, '#9fffa0');
      await Board.banner(`🖐️ THWACK! ${p.name} steals ${q.name}'s ${BD.ITEMS[got].icon} ${BD.ITEMS[got].name}!`, '', 1700); return;
    }
    return use0.call(this, i, id);
  };
  // computer players
  BoardAI.reversePick = function (G, i) {
    const sb = G.starBank * 10 + 5, rivals = G.players.filter(q => q.i !== i).sort((a, b) => BoardAI.distTo(G, a.i, sb) - BoardAI.distTo(G, b.i, sb));
    return rivals[0].i;
  };
  const tp0 = BoardAI.turnPick.bind(BoardAI);
  BoardAI.turnPick = function (G, i) {
    const p = G.P(i), has = id => p.items.includes(id), sb = G.starBank * 10 + 5;
    if (has('grab') && p.items.length < BD.BAG && G.players.some(q => q.i !== i && q.items.length)) return 'grab';
    if (has('reverse')) { const r = G.P(BoardAI.reversePick(G, i)); if (BoardAI.distTo(G, r.i, sb) <= 8 && G.wallet(r.i) >= G.starPrice()) return 'reverse'; }
    return tp0(G, i);
  };
})();
