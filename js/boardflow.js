'use strict';
// Board flow rework:
//  • Minigames: usually a ROULETTE picks the game at random; now and then (1 in 4) last place picks from two.
//    No minigame is ever played twice in one full game (finale included).
//  • Comeback gifts only come with the Final Frenzy announcement (coins + an item for last place).
//  • Items stay fresh: shops and rewards avoid what was just seen; star-making items are RARE.
//  • Banks sell items as you PASS (no need to land). Bags hold 3 items.
//  • At night the bank shops close — except one Night Shop (🏮) that opens somewhere each night.
//  • Time of day and weather can be changed: Sundial and Weather Jar items, and new Lucky Wheel slots.
//    Weather also changes what the shops feature (and it comes along by itself now and then).
(() => {
  const P2 = BoardGame.prototype;

  // ---------------------------------------------------------------- time of day can be shifted
  const TOD5 = ['day', 'day', 'golden', 'night', 'night'];
  BD.todOf = (round) => { const G = Board.game, s = (G && G.todShift) || 0; return TOD5[(((round - 1 + s) % 5) + 5) % 5]; };
  P2.shiftTime = async function (why) {
    const r = Math.max(1, this.round), now = this.tod; let s = this.todShift || 0, k = 0;
    while (k++ < 5) { s++; this.todShift = s; if (BD.todOf(r) !== now) break; }
    const T = BD.TOD[this.tod]; Sfx.whoosh && Sfx.whoosh();
    await Board.banner(`${T.icon} Time jumps to ${T.name}!`, `${why}${this.tod === 'night' ? ' Bank shops close — find the 🏮 Night Shop.' : this.tod === 'golden' ? ' Stars are cheaper, thieves rob harder.' : ' Shops are open.'}`, 1900, false, { all: true });
    if (this.tod === 'night') this.pickNightShop();
  };
  P2.pickNightShop = function () { const banks = BD.spaces.filter(s => s.type === 'bank' && !s.hidden); this.nightShop = banks.length ? R.pick(banks).i : -1; };

  // ---------------------------------------------------------------- new items: time and weather
  Object.assign(BD.ITEMS, {
    sundial: { name: 'Sundial', icon: '🌗', price: 5, kind: 'play', desc: 'Jump time forward: day → golden hour → night → day. Changes prices, thieves and which shops are open.' },
    wjar: { name: 'Weather Jar', icon: '🫙', price: 5, kind: 'play', desc: 'Open it to choose the weather RIGHT NOW (rain, wind, fog or sunshine) for the rest of this round.' },
  });
  const use0 = P2.useItem;
  P2.useItem = async function (i, id) {
    const p = this.P(i), take = () => { const k = p.items.indexOf(id); if (k >= 0) p.items.splice(k, 1); };
    if (id === 'sundial') { take(); this.n.items++; await this.shiftTime(`${p.name} turns the Sundial.`); return; }
    if (id === 'wjar') {
      const opts = Object.entries(BD.WEATHER).map(([k, W]) => ({ label: `${W.icon} ${W.name}`, value: k, desc: W.desc }));
      const v = await Board.ask(i, '🫙 Weather Jar — what weather do you let out?', opts.concat([{ label: 'Keep the lid on', value: null }]), () => BoardAI.vanePick ? BoardAI.vanePick(this, i) : 'rain');
      if (!v) return; take(); this.n.items++; this.weather = { kind: v, round: this.round }; Board.ui.gust = 1.2; Sfx.breeze && Sfx.breeze();
      await Board.banner(`${BD.WEATHER[v].icon} ${BD.WEATHER[v].name} — right now!`, BD.WEATHER[v].desc, 1700, false, { who: i }); return;
    }
    return use0.call(this, i, id);
  };

  // ---------------------------------------------------------------- fresh, fair items
  const STARISH = new Set(['compass', 'bundle', 'coupon', 'midas', 'goldticket', 'snareS', 'telescope']);
  const okItem = (G, id) => { const it = BD.ITEMS[id]; return it && !it.zoo && (!it.map || it.map === G.map); };
  // weighted pick: items seen recently are much less likely; star items appear rarely
  P2.freshItems = function (n, rare = 0.04, pool = null) {
    const log = this.itemLog || (this.itemLog = []), recent = log.slice(-10);
    let ids = (pool || Object.keys(BD.ITEMS)).filter(id => okItem(this, id) && (!BD.ITEMS[id].rare || Math.random() < rare));
    const out = [];
    while (out.length < n && ids.length) {
      const w = ids.map(id => (recent.includes(id) ? 0.08 / (1 + recent.filter(x => x === id).length) : 1) * (STARISH.has(id) ? (out.some(o => STARISH.has(o)) ? 0 : 0.12) : 1) + 1e-6);
      let r = Math.random() * w.reduce((a, b) => a + b, 0), k = 0; while (r > w[k] && k < w.length - 1) { r -= w[k]; k++; }
      out.push(ids[k]); ids.splice(k, 1);
    }
    out.forEach(id => log.push(id)); if (log.length > 40) log.splice(0, log.length - 40);
    return out;
  };
  P2.randItem = function (rare = 0.04) { return this.freshItems(1, rare)[0] || 'dice2'; };

  // weather features an item in the shops at a discount
  const WFEAT = { rain: ['magnet', 'charm', 'wjar'], wind: ['dice2', 'stopwatch', 'reverse', 'sundial'], fog: ['grab', 'decoy', 'trap', 'curse', 'swap'], sun: ['sundial', 'padlock', 'dice2'] };
  P2.featured = function () { const w = this.weatherNow; if (!w || !WFEAT[w]) return null; const L = WFEAT[w].filter(id => okItem(this, id)); if (!L.length) return null; return L[(this.round * 7 + w.length) % L.length]; };
  const price0 = P2.price;
  P2.price = function (id) { const v = price0.call(this, id); return id === this.featured() ? Math.max(1, v - 2) : v; };

  // ---------------------------------------------------------------- shops: night closing, fresh stock, featured item
  const shop0 = P2.shop;
  P2.shop = async function (i, title = '🏦 Bank shop', pool = null) {
    const p = this.P(i), here = p.pos, bankShop = !pool && /Bank shop/.test(title);
    if (bankShop) {
      const key = `${this.round}:${this.turnNo || 0}:${i}:${here}`; if (this._bankKey === key) return; this._bankKey = key;
      if (this.tod === 'night' && here !== this.nightShop) { if (p.human && p.items.length < BD.BAG) await Board.banner('🌙 The bank shop is closed for the night', 'Look for the 🏮 Night Shop at another bank.', 1200, true); return; }
      if (this.tod === 'night') { title = '🏮 Night Shop'; pool = this.freshItems(4, 0.06, ['lantern', 'whistle', 'charm', 'trap', 'decoy', 'padlock', 'grab', 'curse', 'sundial', 'wjar', 'key', 'coupon', 'compass']); }
      else { pool = this.freshItems(4); const own = Object.keys(BD.ITEMS).find(id => BD.ITEMS[id].map && BD.ITEMS[id].map === this.map); if (own && !pool.includes(own)) pool[2] = own; const f = this.featured(); if (f && !pool.includes(f)) pool[3] = f; if (f) title = `${title} · ${BD.WEATHER[this.weatherNow].icon} special: ${BD.ITEMS[f].icon} −2`; }
    }
    return shop0.call(this, i, title, pool);
  };
  const nm0 = P2.nightMarket;
  if (nm0) P2.nightMarket = async function (i) { if (this.tod !== 'night') return; const extra = this.freshItems(3, 0.04, ['bundle', 'coupon', 'key', 'snareC', 'dice2', 'compass', 'sundial', 'wjar', 'lantern']); await shop0.call(this, i, '🏮 The Night Market', (Math.random() < 0.08 ? ['midas'] : []).concat(extra)); };

  // ---------------------------------------------------------------- moving: banks sell as you pass
  // where can this roll end? (every path through the forks)
  const ends = (pos, n) => { let cur = new Set([pos]); for (let k = 0; k < n; k++) { const nx = new Set(); cur.forEach(q => (BD.spaces[q].nx || []).forEach(r => { if (BD.spaces[r]) nx.add(r); })); cur = nx; if (!cur.size) break; } return [...cur]; };
  const spaceTip = id => { const s = BD.spaces[id], T = BD.SPACE[s.type] || { name: s.type, icon: '•', desc: '' }, look = Board.spaceLook && Board.spaceLook(s);
    let d = T.desc || ''; if (look) d = look.ty === 'blue' ? `Get ${look.txt.slice(1)} coins.` : `Lose ${look.txt.slice(1)} coins.`;
    const G = Board.game; if (s.type === 'bank') d = (G && s.bank === G.starBank ? 'The STAR is here! ' : '') + (G && G.tod === 'night' && G.nightShop !== s.i ? 'Shop closed at night.' : 'Buy an item.');
    return { icon: T.icon, name: T.name, desc: d }; };
  P2.previewLanding = function (i, steps) {
    const ids = ends(this.P(i).pos, steps).slice(0, 4);
    Board.ui.landPrev = ids.length ? { i, ids, tips: ids.map(spaceTip), t: 0 } : null;
  };
  P2.move = async function (i, steps) {
    const p = this.P(i);
    if (steps > 0) this.previewLanding(i, steps);
    for (let s = 0; s < steps; s++) {
      this.chk();
      const left = steps - s - 1, from = p.pos, nx = BD.spaces[p.pos].nx;
      p.pos = nx.length > 1 ? await this.pickPath(i, p.pos, left + 1) : nx[0]; p.st.moved++;
      Board.ui.steps = { i, left }; await Board.hop(i); Sfx.step();
      const sp = BD.spaces[p.pos];
      if (sp.type === 'bridge') { const broke = await this.bridgeCross(i, from); if (broke) { Board.ui.steps = null; Board.ui.landPrev = null; return; } }
      if (this.midas) { const q = this.players.find(q2 => q2.i !== i && q2.pos === p.pos && q2.stars > 0); if (q) { this.midas = false; q.stars--; p.stars++; q.st.bad += 2; Sfx.star(); await Board.banner(`👑 ${p.name}'s golden touch!`, `${q.name} hands over a star!`, 1800); } }
      if (left === 0) break;
      if (sp.type === 'bank') { await this.payDebt(i); if (sp.bank === this.starBank && !this.noBankStar) await this.starOffer(i); await this.shop(i); }
      if (sp.type === 'gate') { if (sp.owner === i) await this.holdVisit(i); else await this.raidOffer(i, sp.owner); }
      if (sp.type === 'zoo') await this.zooPass(i);
    }
    Board.ui.steps = null; Board.ui.landPrev = null; this.midas = false;
    const sp = BD.spaces[p.pos];
    if (sp.type === 'bank') { await this.payDebt(i); if (sp.bank === this.starBank && !this.noBankStar) await this.starOffer(i); }
    if (sp.type === 'gate') { if (sp.owner === i) await this.holdVisit(i); else await this.raidOffer(i, sp.owner); }
    await this.land(i);
  };

  // ---------------------------------------------------------------- round start: night shop, natural weather, no mid-game gift
  const rs0 = P2.roundStart;
  P2.roundStart = async function () {
    this.giftGiven = true; // the only comeback gift is the Final Frenzy one
    if (!(this.weather && this.weather.round === this.round) && this.round > 1 && Math.random() < 0.3) this.weather = { kind: R.pick(Object.keys(BD.WEATHER)), round: this.round, natural: true };
    if (this.tod === 'night') this.pickNightShop(); else this.nightShop = -1;
    await rs0.call(this);
  };

  // ---------------------------------------------------------------- lucky wheel: time & weather slots
  const lw0 = P2.luckyWheel;
  P2.luckyWheel = async function (i) {
    const w0 = Board.wheel; let got = null;
    Board.wheel = async function (j, title, slots) { slots = slots.slice(0, 6).concat([{ label: '🌗 Time jump', col: '#c8a0ff', v: 'tod' }, { label: '🌦️ Weather', col: '#9ad0ff', v: 'wx' }]); const r = await w0.call(this, j, title, slots); got = r; return (r.v === 'tod' || r.v === 'wx') ? { v: 'none', label: r.label } : r; };
    try { await lw0.call(this, i); } finally { Board.wheel = w0; }
    if (got && got.v === 'tod') await this.shiftTime('Alin\'s wheel spins the clock!');
    if (got && got.v === 'wx') { const k = R.pick(Object.keys(BD.WEATHER).filter(q => q !== this.weatherNow)); this.weather = { kind: k, round: this.round }; Board.ui.gust = 1.2; await Board.banner(`${BD.WEATHER[k].icon} ${BD.WEATHER[k].name} rolls in!`, BD.WEATHER[k].desc, 1600, false, { all: true }); }
  };

  // ---------------------------------------------------------------- minigame: roulette (mostly) or last place picks (sometimes); never twice
  P2.minigame = async function () {
    Board.focus = null; Board.cam.z = BD.ZFAR || 0.4; Board.current = -1;
    const played = this.played || (this.played = []), finale = this.round === this.rounds && !this.brawlUsed;
    let id;
    if (finale) {
      const ok = g => g.mode !== 'duel' && !g.noBoard && MG.byId[g.id] && !played.includes(g.id);
      const mara = MG.list.filter(g => ok(g) && g.type === 'Marathon').map(g => g.id), years = MG.byId.yearspassed && !played.includes('yearspassed') ? ['yearspassed'] : [], arenas = MG.list.filter(g => ok(g) && Shell.isBrawl(g)).map(g => g.id);
      const kinds = [].concat(mara.length ? ['mara', 'mara', 'mara'] : [], years.length ? ['years', 'years'] : [], arenas.length ? ['brawl'] : []);
      const k = kinds.length ? R.pick(kinds) : 'mara'; id = R.pick(k === 'mara' ? mara : k === 'years' ? years : arenas) || 'yearspassed'; this.brawlUsed = true;
      await Board.banner('🔥 Grand Finale! 🔥', `The last minigame is ${k === 'mara' ? 'a marathon' : k === 'brawl' ? 'a brawl' : 'the big race'}: ${MG.byId[id].name}!`, 2600);
    } else {
      const elig = g => g.mode !== 'duel' && !Shell.isBrawl(g) && !g.long && g.type !== 'Marathon' && !g.noBoard;
      let pool = MG.list.filter(g => elig(g) && !played.includes(g.id)).map(g => g.id);
      if (pool.length < 2) pool = MG.list.filter(elig).map(g => g.id);
      const last = this.standings()[3];
      if (Math.random() < 0.25) {
        const two = R.shuffle(pool).slice(0, 2);
        await Board.banner(`🎮 ${this.P(last).name} gets to pick!`, 'Last place chooses this round\'s minigame.', 1300, false, { who: last });
        id = await Board.ask(last, `🎮 ${this.P(last).name} (last place) picks the minigame`, two.map(g => ({ label: `${MG.byId[g].name}`, value: g, desc: `${MG.byId[g].type} · ${MG.byId[g].controls || ''}` })), () => R.pick(two));
      } else {
        const six = R.shuffle(pool).slice(0, 6), COL = ['#ff6a8a', '#ffd34d', '#6ad0ff', '#8af06a', '#c88aff', '#ffa04a'];
        const slots = six.map((g, k) => { const n = MG.byId[g].name; return { label: n.length > 16 ? n.slice(0, 15) + '…' : n, col: COL[k], v: g }; });
        const r = await Board.wheel(last, '🎰 Minigame Roulette!', slots); id = r && r.v || six[0];
      }
    }
    played.push(id);
    const res = await Board.runMG(id, {});
    if (!res || res.quit || !res.scores) { await Board.banner('Minigame skipped', 'No prizes this round.', 1500); return; }
    const sc = res.scores, game = MG.byId[id];
    const place = this.players.map(p => 1 + this.players.filter(q => sc[q.i] > sc[p.i] + 1e-9).length);
    const prize = { 1: 10, 2: 5, 3: 2 }, coinGame = game.coinGame || (game.bonusCoins && res.coins), lines = [];
    this.players.forEach(p => {
      let n = coinGame ? clamp(Math.round((res.coins ? res.coins[p.i] : sc[p.i]) || 0), 0, 20) : prize[place[p.i]] || 0;
      if (game.bonusCoins && res.coins && !game.coinGame) n = clamp(Math.round(res.coins[p.i] || 0), 0, 20) + (prize[place[p.i]] || 0);
      if (game.coinCap) n = clamp(Math.round((res.coins || [])[p.i] || 0), 0, game.coinCap) + (place[p.i] === 1 ? game.winBonus || 0 : 0);
      if (place[p.i] === 1) p.st.mgWins++;
      if (n) p.coins += n; lines.push(`${p.name} +${n}`);
    });
    Sfx.coin();
    await Board.banner(`🏆 ${this.players.filter(p => place[p.i] === 1).map(p => p.name).join(' & ')} won ${game.name}!`, lines.join('   ·   '), 2800);
    const prev = this.order.slice(); this.order = prev.slice().sort((a, b) => place[a] - place[b] || prev.indexOf(a) - prev.indexOf(b));
  };

  // ---------------------------------------------------------------- landing preview: gold rings + a tip card
  const draw0 = Board.draw;
  Board.draw = function (g, dt) {
    draw0.call(this, g, dt);
    const L = this.ui && this.ui.landPrev, G = this.game; if (!L || !G || this.mapView || this.help) return;
    L.t += dt; const a = Math.min(1, L.t * 3), multi = L.tips.length > 1;
    g.save(); g.globalAlpha = a; const h = multi ? 30 + L.tips.length * 24 : 58, y0 = 720 - h - 112;
    g.fillStyle = 'rgba(20,14,50,0.88)'; Shell.rr(g, 16, y0, 470, h, 14); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 2; Shell.rr(g, 16, y0, 470, h, 14); g.stroke();
    if (multi) { Shell.text(g, '📍 You could land on:', 30, y0 + 22, 15, '#ffe680', 'left', 'bold'); L.tips.forEach((T, k) => { const s = `${T.icon} ${T.name} — ${T.desc}`; Shell.text(g, s.length > 62 ? s.slice(0, 61) + '…' : s, 30, y0 + 46 + k * 24, 13, '#fff', 'left'); }); }
    else { const T = L.tips[0]; Shell.text(g, `📍 Landing on: ${T.icon} ${T.name}`, 30, y0 + 24, 16, '#ffe680', 'left', 'bold'); const d = T.desc.length > 66 ? T.desc.slice(0, 65) + '…' : T.desc; Shell.text(g, d, 30, y0 + 46, 13, '#fff', 'left'); }
    g.restore();
  };
  // ---------------------------------------------------------------- the 🏮 night shop marker over its bank
  const da0 = Board.drawAreas;
  Board.drawAreas = function (g, G, t) {
    if (da0) da0.call(this, g, G, t);
    if (!G) return;
    const L = this.ui && this.ui.landPrev; if (L && Board.markSpaces) Board.markSpaces(g, L.ids, t, '#ffd34d');
    if (G.tod === 'night' && G.nightShop >= 0) { const s = BD.spaces[G.nightShop]; if (s) { const y = s.y - 120 + Math.sin(t * 2) * 6; g.save(); const gr = g.createRadialGradient(s.x, y, 4, s.x, y, 70); gr.addColorStop(0, 'rgba(255,190,90,0.6)'); gr.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = gr; g.beginPath(); g.arc(s.x, y, 70, 0, 7); g.fill(); g.font = '52px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🏮', s.x, y); g.font = '900 20px Arial'; g.fillStyle = '#fff3c8'; g.strokeStyle = '#3a1a08'; g.lineWidth = 5; g.strokeText('NIGHT SHOP', s.x, y + 44); g.fillText('NIGHT SHOP', s.x, y + 44); g.restore(); } }
  };

  // ---------------------------------------------------------------- forecast + help mention the new rules
  const fc0 = Board.forecast;
  Board.forecast = function (G) { const f = fc0.call(this, G); if (G && G.tod === 'night') f.unshift('🌙 Night: bank shops are closed — the 🏮 Night Shop is open'); if (G && G.weatherNow && G.featured()) f.push(`${BD.WEATHER[G.weatherNow].icon} ${BD.WEATHER[G.weatherNow].name}: ${BD.ITEMS[G.featured()].icon} ${BD.ITEMS[G.featured()].name} is 2 coins cheaper in shops`); return f; };
  const gp0 = Board.guidePages;
  Board.guidePages = G => gp0(G).concat([
    ['🎰', 'Minigames', 'Usually a roulette picks the minigame; sometimes last place gets to choose. No minigame repeats in a game.'],
    ['🏦', 'Bank shops', 'Banks sell items as you walk past — no need to land. You can carry 3 items. At night the banks close except the 🏮 Night Shop.'],
    ['🌗', 'Time & weather', 'The Sundial jumps time ahead, the Weather Jar sets the weather now, and Alin\'s Lucky Wheel can do both. Weather puts one item on special in the shops.']]);
})();
