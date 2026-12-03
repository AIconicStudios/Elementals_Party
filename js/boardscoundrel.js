'use strict';
// 🐒 The Scoundrel Monkey lives just behind every Locked Gate. Pass over (or land on) his space and he offers a job:
//   • steal coins: pick a rival — he snatches a random 1–10 coins for you (free);
//   • steal a STAR: pay him 40 coins and pick a rival with a star… but 1 time in 3 he runs off with your money!
(() => {
  BD.SPACE.scoundrel = { name: 'Scoundrel Monkey', col: '#a8703a', dark: '#5a3418', icon: '🐒', desc: 'Behind Locked Gates. Pass or land here: the monkey steals 1–10 coins from a rival you pick (free), or a STAR for 40 coins — but 1 time in 3 he runs off with your money!' };
  const place = G => { if (!G || !G.guard) return; BD.BRANCHES.forEach((B, f) => { if (G.guard[f] === 'gate' && !B.off) BD.spaces[B.ids[0]].type = 'scoundrel'; }); };
  const start0 = Board.start;
  Board.start = function (players, opts = {}) { const r = start0.call(this, players, opts); place(this.game); return r; };

  async function job(G, i) {
    const p = G.P(i), rivals = G.players.filter(q => q.i !== i), starTargets = rivals.filter(q => q.stars > 0), canStar = starTargets.length && G.wallet(i) >= 40;
    Sfx.tone(900, 0.08, 'square', 0.04); Sfx.tone(1200, 0.08, 'square', 0.04, 0, 0.1);
    const pick = await Board.ask(i, '🐒 The Scoundrel Monkey grins: "Need something… borrowed?"', [
      { label: '🪙 Steal coins from a rival (free, 1–10)', value: 'coins', desc: 'Pick a rival — the monkey snatches a random 1–10 coins for you.' },
      { label: '⭐ Steal a STAR (pay 40 coins)', value: 'star', off: !canStar, desc: canStar ? '1 time in 3 the monkey runs off with your 40 coins!' : (starTargets.length ? 'You need 40 coins.' : 'No rival has a star to steal.') },
      { label: 'Walk past', value: null }], () => (canStar && G.wallet(i) >= 55 && Math.random() < 0.7) ? 'star' : 'coins');
    if (!pick) return;
    if (pick === 'coins') {
      const o = await Board.ask(i, '🐒 Whose pockets?', rivals.map(q => ({ label: `${q.name} (${q.coins}🪙)`, value: q.i })), () => rivals.slice().sort((a, b) => b.coins - a.coins)[0].i);
      const q = G.P(o), n = Math.min(q.coins, R.int(1, 10)); q.coins -= n; p.coins += n; q.st.bad++; Sfx.coin();
      if (n && Board.flyCoins && Board.tok[o] && Board.tok[i]) Board.flyCoins({ x: Board.tok[o].x, y: Board.tok[o].y - 70 }, { x: Board.tok[i].x, y: Board.tok[i].y - 70 }, n, { d: 0.6 });
      await Board.banner(n ? `🐒 Swiped! ${n} coin${n > 1 ? 's' : ''} from ${q.name}` : `🐒 ${q.name}'s pockets were empty!`, n ? `The monkey hands them to ${p.name}.` : 'The monkey shrugs.', 1700, false, { who: i });
      return;
    }
    const o = await Board.ask(i, '🐒 Whose star?', starTargets.map(q => ({ label: `${q.name} (${q.stars}⭐)`, value: q.i })), () => starTargets.slice().sort((a, b) => b.stars - a.stars)[0].i);
    G.pay(i, 40); p.st.spent += 40; const q = G.P(o);
    await Board.banner('🐒 The monkey takes your 40 coins…', `…and creeps toward ${q.name}'s star…`, 1400, false, { who: i });
    if (Math.random() < 1 / 3) { Sfx.bad(); await Board.banner('🐒💨 The scoundrel monkey ran away with your money!', `${p.name} is 40 coins poorer. Cheeky monkey!`, 2200, false, { who: i }); return; }
    q.stars--; p.stars++; q.st.bad += 2; Sfx.star();
    if (Board.flyStar && Board.tok[o] && Board.tok[i]) Board.flyStar({ x: Board.tok[o].x, y: Board.tok[o].y - 70 }, { x: Board.tok[i].x, y: Board.tok[i].y - 70 });
    await Board.banner(`🐒⭐ The monkey steals a STAR from ${q.name}!`, `${p.name} gets it.`, 2000, false, { who: i });
  }
  // passing counts as well as landing — once per turn
  const hop0 = Board.hop.bind(Board);
  Board.hop = function (i) { const pr = hop0(i), G = this.game; if (!G) return pr; return pr.then(() => { const p = G.P(i), s = BD.spaces[p.pos]; if (s && s.type === 'scoundrel' && p._scTurn !== G.turnNo) { p._scTurn = G.turnNo; return job(G, i); } }); };
  const P2 = BoardGame.prototype, turn0 = P2.turn;
  P2.turn = async function (i) { this.turnNo = (this.turnNo || 0) + 1; return turn0.call(this, i); };
  // the guide mentions him whenever he is on the board
  const gp0 = Board.guidePages;
  Board.guidePages = G => { const P = gp0(G); if (BD.spaces.some(s => s.type === 'scoundrel' && !s.hidden)) P.splice(Math.min(2, P.length), 0, ['🐒', 'The Scoundrel Monkey', 'Behind every Locked Gate (you need a Gate Key). Pass him and he steals 1–10 coins from a rival you choose for free — or a STAR for 40 coins, but 1 time in 3 he runs off with your money!']); return P; };
})();
