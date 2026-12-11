'use strict';
// Board extras:
//  • Team minigames rotate partners (2v2) and the solo player (1v3), so it's never the same split twice in a row.
//  • New items: 🔃 Reverse Shroom (send yourself or a rival BACK by a dice roll) and 🖐️ Sticky Hand (steal a rival's item).
(() => {
  // ---------------------------------------------------------------- the 3 newest heroes: bios and their own dice
  if (typeof BIO !== 'undefined' && BIO.length < 33) BIO.push('Elite commando. Calm under fire, silent on the move, never misses a mission.', 'A charming night-owl vampire. Elegant cape, sharp fangs, and a weakness for shiny coins.', 'A cheerful spirit of the sky. Throws lightning for fun and never loses those laurels.');
  if (BD.CDICE.length < 33) { const n0 = BD.CDICE.length; BD.CDICE.push(
      { name: 'Orbit', faces: [1, 2, 9, 9, 10, 10], desc: 'Gravity: sinks low or slingshots far' },                       // Gravo
      { name: 'Echo', faces: [3, 3, 5, 5, '🔁', '🔁'], desc: 'Echo: a short beat, or roll again on the regular dice' },   // Echo
      { name: 'Venom', faces: [3, 6, 9, '🧲2', '🧲5', '🪙−1'], desc: 'Toxic: sting the leader for coins, but it can backfire' }, // Venom
      { name: 'Magnet', faces: [2, 4, 6, '🧲3', '🧲3', '🧲3'], desc: 'Magnet: half the time, pull 3 coins from the leader' }, // Mags
      { name: 'Haunt', faces: [0, 6, 6, 6, 6, 9], desc: 'Spirit: mostly sixes, but sometimes you vanish' },               // Boo
      { name: 'Clockwork', faces: [3, 6, 9, 12, 0, 0], desc: 'Time: 3-6-9-12, or stuck in time' },                         // Tick
      { name: 'Splat', faces: [1, 5, 5, 5, 9, '🎁'], desc: 'Ink: mostly fives, with a surprise item' },                    // Inky
      { name: 'Pop', faces: [2, 3, 4, 5, 6, '🪙+6'], desc: 'Bubbly: short floats, or a bubble of 6 coins' },              // Bubbles
      { name: 'Big Bang', faces: [1, 1, 1, 11, 12, 12], desc: 'Cosmic: a tiny drift or a giant leap' },                    // Nova
      { name: 'Sugar', faces: [4, 5, 6, '🪙+2', '🪙+2', '🎁'], desc: 'Sweet tooth: steady steps, candy coins or a treat' }, // Candi
      { name: 'Bramble', faces: [5, 6, 7, 7, 8, 1], desc: 'Thorny: strong steps, but one prickly 1' },                     // Briar
      { name: 'Pressure', faces: [0, 4, 8, 8, 8, '🔁'], desc: 'Steam: eights, a fizzle, or a re-roll' },                  // Piston
      { name: 'Fold', faces: [1, 2, 4, 8, 8, '🪙+3'], desc: 'Paper: doubles with every fold — 1, 2, 4, 8' },              // Origa
      { name: 'Flicker', faces: [6, 7, 8, 9, 0, 0], desc: 'Neon: bright highs, or the lights go out' },                    // Neon
      { name: 'Hive', faces: [2, 3, 5, 8, '🪙+3', '🎁'], desc: 'Busy bee: hops, honey coins or a gift' });                // Buzz
    while (BD.CDICE.length < 30) BD.CDICE.push(BD.CDICE[BD.CDICE.length % n0]);
    BD.CDICE.push({ name: 'Recon', faces: [3, 4, 5, 6, 7, '🎁'], desc: 'Spec Ops: steady moves, or pick up gear' },
      { name: 'Bloodmoon', faces: [3, 5, 7, 9, '🧲4', '🪙+3'], desc: 'Vampire: glide far, or drain 4 coins from the leader' },
      { name: 'Thunder', faces: [4, 6, 8, 10, '🪙+5', '🧲4'], desc: 'Sky Deity: big strides, or strike a rival for 4 coins' }); }
  // the agent and the punk rocker
  if (typeof BIO !== 'undefined' && BIO.length < 35) BIO.push('A smooth secret agent in a grey fedora. Sees every clue and leaves none behind.', 'A loud, proud punk rocker. Red mohawk, ripped jeans, and a guitar that goes to eleven.');
  if (BD.CDICE.length < 35) BD.CDICE.push({ name: 'Intel', faces: [2, 4, 6, 8, '🎁', '🧲2'], desc: 'Agent: sneaky steps, a gadget, or lift 2 coins from the leader' },
    { name: 'Encore', faces: [1, 1, 10, 10, '🔁', '🪙+4'], desc: 'Punk: all or nothing — 1s, 10s, an encore re-roll or tip-jar coins' });
  // the pharaoh
  if (typeof BIO !== 'undefined' && BIO.length < 36) BIO.push('A sleepy little pharaoh of the sands. Rules from a comfy throne and naps between royal decrees.');
  if (BD.CDICE.length < 36) BD.CDICE.push({ name: 'Dynasty', faces: [5, 5, 5, '🪙+5', '🪙+5', '🔁'], desc: 'Pharaoh: steady royal fives, gold from the treasury, or roll again' });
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

// ---------------------------------------------------------------- 🔁 'roll again' dice faces + every hero's dice block has its own look
(() => {
  const P0 = BoardGame.prototype, face0 = P0.face;
  P0.face = async function (i, f) {
    if (f === '🔁') { await Board.banner(`🔁 ${this.P(i).name} rolls again!`, 'Regular dice this time.', 800, true); return await this.face(i, await Board.dice(i, BD.REG)); }
    return face0.call(this, i, f);
  };
  const draw0 = Board.drawDie;
  const lite = (c, q) => { const n = parseInt(c.slice(1, 7), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255, f = v => Math.round(v + (255 - v) * q); return `rgb(${f(r)},${f(gg)},${f(b)})`; };
  const shapePath = (g, k, R) => { g.beginPath(); const n = [0, 6, 8, 5][k];
    if (!n) { Shell.rr(g, -R, -R, R * 2, R * 2, 18); return; }
    for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2 + (n === 5 ? -Math.PI / 2 : Math.PI / n); const r = n === 5 ? R * 1.18 : R * 1.12; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
  Board.drawDie = function (g, D, t) {
    const p = this.game.P(D.i), cd = BD.cdie(p);
    if (!cd || D.faces !== cd.faces) return draw0.call(this, g, D, t);
    const E = p.el, id = E.id, T = this.toScreen(this.tok[D.i].x, this.tok[D.i].y), x = T.x;
    const y = Math.max(140, T.y - 170 * this.camZ) - (D.state === 'land' ? Math.sin(Math.min(1, D.t / 0.3) * Math.PI) * 20 : D.state === 'tumble' ? Math.sin(D.t * 14) * 10 : Math.sin(t * 8) * 6);
    const rot = D.state === 'spin' ? Math.sin(t * 20) * 0.15 : D.state === 'tumble' ? D.t * 18 : 0, k = id % 4, R = 42;
    g.save(); g.translate(x, y);
    // a soft glow in the hero colour
    const gl = g.createRadialGradient(0, 0, 20, 0, 0, 90); gl.addColorStop(0, E.color + '88'); gl.addColorStop(1, E.color + '00'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 90, 0, 7); g.fill();
    g.rotate(rot);
    g.save(); g.translate(2, 7); shapePath(g, k, R); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fill(); g.restore();
    shapePath(g, k, R); const dg = g.createLinearGradient(-R, -R, R, R); dg.addColorStop(0, '#ffffff'); dg.addColorStop(0.45, lite(E.color, 0.65)); dg.addColorStop(1, E.color); g.fillStyle = dg; g.fill();
    g.save(); shapePath(g, k, R); g.clip(); g.globalAlpha = 0.22; g.font = '26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [gx, gy] of [[-26, -24], [26, -24], [-26, 26], [26, 26]]) g.fillText(E.glyph || '★', gx, gy); g.globalAlpha = 1;
    const hl = g.createLinearGradient(0, -R, 0, 0); hl.addColorStop(0, 'rgba(255,255,255,0.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 1.1); g.restore();
    shapePath(g, k, R); g.strokeStyle = E.dark || p.color; g.lineWidth = 5; g.stroke(); shapePath(g, k, R - 6); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.stroke();
    const str = typeof D.face === 'string';
    Shell.text(g, String(D.face), 0, str ? 10 : 18, str ? 26 : 52, E.dark || '#2a1a4a', 'center', 'bold', null);
    g.restore();
    // the dice's name on a ribbon, and its faces underneath
    g.save(); g.fillStyle = E.dark || '#2a1a4a'; Shell.rr(g, x - 64, y - 76, 128, 24, 12); g.fill(); g.strokeStyle = E.color; g.lineWidth = 2; Shell.rr(g, x - 64, y - 76, 128, 24, 12); g.stroke(); g.restore();
    Shell.text(g, `${E.glyph || ''} ${cd.name}`, x, y - 58, 15, '#fff');
    if (D.prev) Shell.text(g, `${D.prev} +`, x - 80, y + 14, 30, '#fff');
    if (D.state === 'spin') { Shell.text(g, cd.faces.join('  ·  '), x, y + 66, 14, '#ffe9a8'); Shell.text(g, p.human ? 'Press Ⓐ to hit the dice block!' : `${p.name} rolls…`, x, y + 88, 17, '#fff'); }
  };
})();
