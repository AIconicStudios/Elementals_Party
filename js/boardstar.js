'use strict';
// 🔭 STARFALL OBSERVATORY — the sixth Party Print board, a night-sky compass rose.
//  • The loop is a four-pointed star (the Holds sit on its tips). Four spoke paths run in toward the observatory.
//  • THE SKY TURNS: each spoke ends in a glowing star-bridge, and after every round the bridges swing round one notch,
//    so the same spoke can drop you on a different side of the board.
//  • CONSTELLATIONS: light star spaces in your colour; own all three stars of a constellation and it pays you every round
//    (until a rival lands on one of them and relights it).
//  • MOON PHASES: new moon hides the event spaces, full moon doubles blue/red and makes the Ankar hungrier.
//  • THE FALLING STAR: no star bank here — the star falls onto a random space; reach it first (passing counts) to buy it.
//  • COMET: every third round a comet sweeps one side; anyone there may ride it right next to the falling star.
(() => {
  const CX = 1400, CY = 825, A0 = -Math.PI * 3 / 4, TAU = Math.PI * 2;
  const say = (t, s, ms = 2200) => Board.banner(t, s, ms);
  const ol = (g, w, c = '#0a0828') => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); };
  const SIDES = ['north', 'east', 'south', 'west'];
  const visible = s => !s.hidden;

  // ---------------------------------------------------------------- spaces and item
  Object.assign(BD.SPACE, {
    cstar: { name: 'Star Point', col: '#fff6a0', dark: '#8a7a1a', icon: '✴️', desc: 'Starfall: light this star in your colour. Own all 3 stars of a constellation and it pays you every round.' },
    nebula: { name: 'Nebula', col: '#c88aff', dark: '#4a1a8a', icon: '🌌', desc: 'Starfall: the nebula swirls you away to a random space.' },
    meteor: { name: 'Meteor Shower', col: '#ff8a4a', dark: '#8a3a10', icon: '☄️', desc: 'Starfall: dodge the meteors (press Ⓐ) — or lose 4 coins.' },
    moonwell: { name: 'Moon Well', col: '#bcd4ff', dark: '#2a4a8a', icon: '🌙', desc: 'Starfall: pays more the fuller the moon (new 2 · half 5 · full 11).' },
    satellite: { name: 'Satellite Drop', col: '#d8dee8', dark: '#5a6478', icon: '🛰️', desc: 'Starfall: a supply pod lands — a free item.' },
  });
  BD.ITEMS.telescope = { name: 'Telescope', icon: '🔭', price: 10, kind: 'play', map: 'star', desc: 'Starfall: pull the falling star down onto a space 3–8 ahead of you.' };

  // ---------------------------------------------------------------- layout
  const loopA = i => A0 + (i - 2) * TAU / 40;   // the star's tips sit on the forks (k*10+2), so the spokes run straight down the diagonals
  const starR = a => 0.64 + 0.36 * Math.pow(Math.abs(Math.cos(2 * (a - A0))), 1.5);
  const P = (a, k) => ({ x: CX + Math.cos(a) * 1180 * k, y: CY + Math.sin(a) * 700 * k });
  function geometry() {
    for (let i = 0; i < 40; i++) { const a = loopA(i), p = P(a, starR(a)); BD.spaces[i].x = p.x; BD.spaces[i].y = p.y; }
    BD.BRANCHES.forEach((B, k) => { const a = A0 + k * Math.PI / 2;
      B.ids.forEach((id, q) => { const f = 0.83 - q * 0.072, p = P(a + (q % 2 ? 0.035 : -0.035), f); BD.spaces[id].x = p.x; BD.spaces[id].y = p.y; });
      const m = BD.spaces[B.ids[2]]; B.ctrl = { x: m.x, y: m.y }; BD.spaces[B.ids[4]].bridge = true; });
    BD.HOLDS.forEach((h, k) => { const p = P(loopA(k * 10) - 0.05, 1.3); h.x = Math.max(170, Math.min(2630, p.x)); h.y = Math.max(150, Math.min(1500, p.y)); });
  }
  const bag = o => R.shuffle(Object.entries(o).flatMap(([k, n]) => Array(n).fill(k)));
  function types() {
    const slots = BD.spaces.filter(s => s.i < 40 && s.type !== 'gate' && s.type !== 'bank'), loop = bag({ blue: 10, red: 5, item: 2, ankarS: 1, cstar: 8, nebula: 2, meteor: 2, moonwell: 2 }), ev = t => !['blue', 'red'].includes(t);
    for (let n = 0; n < 60; n++) { let ok = true; for (let k = 0; k < slots.length - 1 && ok; k++) if (ev(loop[k]) && ev(loop[k + 1]) && loop[k] === loop[k + 1]) ok = false; if (ok) break; R.shuffle(loop); }
    slots.forEach((s, k) => { s.type = loop[k] || 'blue'; });
    const br = bag({ cstar: 4, satellite: 4, moonwell: 3, nebula: 2, meteor: 3, blue: 2, red: 2 }); BD.BRANCHES.forEach((B, k) => B.ids.forEach((id, q) => { BD.spaces[id].type = br[k * 5 + q] || 'blue'; }));
  }
  const NAMES = ['The Lantern', 'The Fox', 'The Crown', 'The Whale'];
  function constellations(G) {
    // each constellation is a star plus its two nearest unclaimed neighbours, so the shapes stay small and readable
    const left = BD.spaces.filter(s => s.type === 'cstar').map(s => s.i), d = (a, b) => Math.hypot(BD.spaces[a].x - BD.spaces[b].x, BD.spaces[a].y - BD.spaces[b].y), groups = [];
    while (left.length >= 3 && groups.length < 4) { left.sort((a, b) => BD.spaces[a].x + BD.spaces[a].y - BD.spaces[b].x - BD.spaces[b].y); const s0 = left.shift(); left.sort((a, b) => d(s0, a) - d(s0, b)); groups.push({ name: NAMES[groups.length], ids: [s0, left.shift(), left.shift()] }); }
    G.cst = { owner: {}, groups };
  }
  const exits = G => BD.BRANCHES.forEach((B, k) => { BD.spaces[B.ids[4]].nx = [((k + G.sky.rot) % 4) * 10 + 8]; });
  function dropStar(G, avoid) {
    const ok = BD.spaces.filter(s => visible(s) && s.type !== 'gate' && s.type !== 'bank' && s.type !== 'ankarS' && s.i !== avoid && !G.players.some(p => p.pos === s.i) && (avoid === undefined || BD.dist(avoid, s.i) > 8 || BD.dist(s.i, avoid) > 8));
    const s = R.pick(ok.length ? ok : BD.spaces.filter(q => q.i < 40 && q.type !== 'gate')); G.fall = s.i; G.starBank = s.branch !== undefined ? s.branch : Math.floor(s.i / 10); G.nextBank = G.starBank;
  }
  const back = pos => { const s = BD.spaces[pos]; if (s.branch !== undefined) { const B = BD.BRANCHES[s.branch], k = B.ids.indexOf(pos); return k > 0 ? B.ids[k - 1] : B.a; } return (pos + 39) % 40; };
  const owns = (G, gr) => { const o = G.cst.owner[gr.ids[0]]; return o !== undefined && gr.ids.every(id => G.cst.owner[id] === o) ? o : -1; };

  // ---------------------------------------------------------------- buying the falling star
  async function starBuy(G, i) {
    const p = G.P(i), price = G.starPrice ? G.starPrice() : BD.STAR;
    if (G.wallet(i) < price) { if (p.human) await say('⭐ The falling star!', `It costs ${price} coins — you can't afford it yet.`, 1300); return; }
    const k = await Board.ask(i, `⭐ The falling star — ${price} coins`, [{ label: `⭐ Catch it! (${price}🪙)`, value: 1 }, { label: 'Not now', value: 0 }], () => 1);
    if (!k) return;
    G.pay(i, price); p.stars++; p.st.spent += price; G.n.stars++; Sfx.star(); Board.ui.starGet = { i, t: 0 };
    if (Board.flyStar) { const s = BD.spaces[G.fall]; Board.flyStar({ x: s.x, y: s.y - 120 }, { x: Board.tok[i].x, y: Board.tok[i].y - 70 }); Board.confetti(Board.tok[i].x, Board.tok[i].y - 80, 50); Board.emote(i, '🤩'); }
    await say(`⭐ ${p.name} caught the falling star! ⭐`, '', 2000); Board.ui.starGet = null;
    const from = G.fall; dropStar(G, from); Board.ui.starHop = { t: 0 }; Sfx.whoosh();
    await say('🌠 Another star falls…', `…somewhere around ${Board.area(G.starBank)}!`, 1800); Board.ui.starHop = null;
  }

  // ---------------------------------------------------------------- the map
  const PROPS = [['🪐', 'Ringed Moon', 1400, 150], ['☄️', 'Comet Tail', 300, 825], ['🌌', 'Nebula Deep', 2500, 825], ['🛰️', 'Old Satellite', 1400, 1505]];
  const MAP = {
    name: 'Starfall Observatory', icon: '🔭', blurb: 'The sky turns every round, constellations pay their owners, the moon waxes and wanes — and the star falls anywhere!',
    theme: { key: 'star', title: 'STARFALL OBSERVATORY', ring: '#14143a', inner: '#8a7aff', bg: ['#dcd4ff', '#5a4ab8', '#0a0828'], ray: ['rgba(255,255,255,0.10)', 'rgba(180,160,255,0.08)'], bub: ['#fff6a0', '#a8a0ff', '#ffffff', '#8ad8ff', '#ffc8f0'], star: '#fff6a0', logo: '#ffe680' },
    props: PROPS,
    guardSpot(f) { const B = BD.BRANCHES[f], A = BD.spaces[B.a], Z = BD.spaces[B.ids[0]]; return { x: (A.x + Z.x) / 2 + (Z.y - A.y) * 0.7, y: (A.y + Z.y) / 2 - (Z.x - A.x) * 0.7 }; },
    setup(G) {
      geometry(); types(); constellations(G);
      G.sky = { rot: 0, comet: null, turnT: 0, cometNext: R.int(0, 3) }; G.moon = 1; G.noBankStar = true; G.banks = [0, 1, 2, 3];
      exits(G); dropStar(G);
      G.guard = [null, null, null, null]; G.guard[R.int(0, 3)] = 'collector';
      BoardArt._props = null;
    },
    async roundEnd(G) {
      // the sky turns
      G.sky.rot = (G.sky.rot + 1) % 4; exits(G); G.sky.turnT = 1; Sfx.tone(300, 0.6, 'sine', 0.05, 300);
      await say('🌌 The sky turns!', `The star-bridges swing round — each spoke now leads ${G.sky.rot === 0 ? 'back to its own side' : G.sky.rot === 2 ? 'across to the opposite side' : `${G.sky.rot === 1 ? 'one side clockwise' : 'one side anticlockwise'}`}.`, 2000);
      // the moon
      G.moon = (G.moon + 1) % 4; const MN = ['🌑 New moon', '🌓 Half moon', '🌕 FULL MOON', '🌗 Half moon'][G.moon];
      await say(MN, G.moon === 0 ? 'Darkness: the event spaces are hidden this round.' : G.moon === 2 ? 'Blue and red spaces count DOUBLE — and the Ankar gets hungrier!' : 'A calm night.', 1800);
      if (G.moon === 2 && G.ankar && G.ankar.out) G.ankar.anger = Math.min(1, G.ankar.anger + 0.3);
      // constellations pay their owners
      for (const gr of G.cst.groups) { const o = owns(G, gr); if (o >= 0) { G.gain(o, 4); await say(`✨ ${gr.name} shines for ${G.P(o).name}`, '+4 coins from the constellation.', 1300); } }
      // every third round a comet sweeps a side
      if ((G.round + 1) % 3 === 0) {
        const k = G.sky.cometNext !== undefined ? G.sky.cometNext : R.int(0, 3), riders = G.players.filter(p => { const s = BD.spaces[p.pos]; return (s.i < 40 && Math.floor(s.i / 10) === k) || s.branch === k; });
        G.sky.comet = { side: k, t: 0 }; Sfx.whoosh(true);
        await say('☄️ A COMET!', `It streaks across ${Board.area(k)}${riders.length ? ' — anyone there can hop on!' : '… nobody is there to catch it.'}`, 2000);
        for (const p of riders) {
          const go = await Board.ask(p.i, `☄️ ${p.name}: ride the comet to the falling star?`, [{ label: '☄️ Hop on!', value: 1 }, { label: 'Stay here', value: 0 }], () => BD.dist(p.pos, G.fall) > 6 ? 1 : 0);
          if (go) { p.pos = back(G.fall); Board.snap(p.i); Sfx.whoosh(true); await say(`☄️ Wheee! ${p.name} rides the comet`, 'right up beside the falling star!', 1600); }
        }
        G.sky.comet = null; G.sky.cometNext = R.int(0, 3);
      }
    },
    remap() { return null; },
    async preLand(G, i, s) {
      const p = G.P(i);
      if (s.type === 'cstar') {
        const was = G.cst.owner[s.i]; if (was === i) { await say('✴️ Your own star', 'It twinkles at you.', 900); return; }
        G.cst.owner[s.i] = i; Sfx.tone(1200, 0.2, 'sine', 0.05, 400);
        const gr = G.cst.groups.find(q => q.ids.includes(s.i));
        await say(`✴️ ${p.name} lights a star${gr ? ' of ' + gr.name : ''}!`, was !== undefined ? `It was ${G.P(was).name}'s — not any more.` : '', 1400);
        if (gr && owns(G, gr) === i) { G.gain(i, 5); Board.confetti && Board.confetti(Board.tok[i].x, Board.tok[i].y - 80, 30); await say(`🌟 ${gr.name} is complete!`, `${p.name} gets 5 coins now and 4 every round it stays theirs.`, 2000); }
      }
      if (s.type === 'nebula') { const opts = BD.spaces.filter(q => visible(q) && q.type !== 'gate' && q.i !== s.i); p.pos = R.pick(opts).i; Board.snap(i); Sfx.whoosh(true); await say('🌌 The nebula swirls…', `${p.name} pops out somewhere else!`, 1400); }
      if (s.type === 'meteor') { await say('☄️ Meteor shower!', p.human ? 'Press Ⓐ to dodge!' : '', 900); const ok = await Board.qte(i, 'DODGE!'); const n = ok ? 2 : 4; G.gain(i, -n); await say(ok ? 'Nice dodge!' : '💥 Bonk!', `${p.name} loses ${n} coins.`, 1200); }
      if (s.type === 'moonwell') { const n = [2, 5, 11, 5][G.moon]; G.gain(i, n); await say(`🌙 Moon Well (${['new', 'half', 'full', 'half'][G.moon]} moon)`, `${p.name} draws ${n} coins of moonlight.`, 1400); }
      if (s.type === 'satellite') { const id = G.randItem(0.1); G.giveItem(i, id); await say('🛰️ Supply pod!', `${p.name} gets ${BD.ITEMS[id].icon} ${BD.ITEMS[id].name}.`, 1400); }
    },
    async postLand(G, i, s) { if (G.moon === 2 && s.i !== undefined) { if (s.type === 'blue') { G.gain(i, 3); Board.float(i, '🌕 ×2', '#fff6a0'); } if (s.type === 'red') G.gain(i, -3); } },
    onHop(G, i) { const p = G.P(i); if (p.pos === G.fall) return starBuy(G, i); },
    centre(g, G, t, cx, cy) {
      g.save(); g.translate(cx, cy + 40);
      // the moon in its phase
      const mx = 0, my = -340, mr = 92; MGH.glow(g, mx, my, 200, 'rgba(220,230,255,0.45)');
      g.fillStyle = '#f4f2e8'; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
      g.fillStyle = 'rgba(180,176,160,0.6)'; for (const [x, y, r] of [[-30, -20, 18], [25, 15, 12], [-10, 40, 10], [40, -35, 8]]) { g.beginPath(); g.arc(mx + x, my + y, r, 0, 7); g.fill(); }
      if (G.moon !== 2) { g.save(); g.beginPath(); g.arc(mx, my, mr + 1, 0, 7); g.clip(); g.fillStyle = 'rgba(16,12,48,0.92)'; g.beginPath(); g.arc(mx + (G.moon === 0 ? 0 : G.moon === 1 ? -mr * 1.05 : mr * 1.05), my, mr * (G.moon === 0 ? 1.05 : 1.0), 0, 7); g.fill(); g.restore(); }
      g.beginPath(); g.arc(mx, my, mr, 0, 7); ol(g, 6, '#2a2a5a');
      // observatory: stone drum, silver dome with the slit open and a big brass telescope
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(10, 170, 250, 44, 0, 0, 7); g.fill();
      const drum = g.createLinearGradient(-200, 0, 200, 0); drum.addColorStop(0, '#5a5288'); drum.addColorStop(0.5, '#8a82c0'); drum.addColorStop(1, '#3a3468'); g.fillStyle = drum;
      g.beginPath(); g.rect(-200, -10, 400, 170); g.fill(); ol(g, 6);
      g.strokeStyle = 'rgba(20,16,50,0.35)'; g.lineWidth = 3; for (let y = 30; y < 160; y += 40) { g.beginPath(); g.moveTo(-200, y); g.lineTo(200, y); g.stroke(); } for (let k = 0; k < 8; k++) { const x = -175 + k * 50 + (Math.floor((k) / 1) % 2) * 0; g.beginPath(); g.moveTo(x, -10); g.lineTo(x, 30); g.stroke(); }
      g.fillStyle = '#ffe9a0'; for (const x of [-120, 0, 120]) { g.beginPath(); g.moveTo(x - 22, 140); g.lineTo(x - 22, 80); g.arc(x, 80, 22, Math.PI, 0); g.lineTo(x + 22, 140); g.closePath(); g.fill(); g.strokeStyle = '#2a2450'; g.lineWidth = 4; g.stroke(); }
      const dome = g.createRadialGradient(-60, -150, 10, 0, -40, 230); dome.addColorStop(0, '#ffffff'); dome.addColorStop(0.4, '#c8d0f0'); dome.addColorStop(1, '#6a72a8'); g.fillStyle = dome;
      g.beginPath(); g.arc(0, -10, 210, Math.PI, 0); g.closePath(); g.fill(); ol(g, 6);
      g.strokeStyle = 'rgba(60,60,110,0.35)'; g.lineWidth = 3; for (const a of [-2.6, -2.2, -1.0, -0.6]) { g.beginPath(); g.moveTo(0, -10); g.lineTo(Math.cos(a) * 210, -10 + Math.sin(a) * 210); g.stroke(); }
      // the open slit and telescope, which slowly tracks the sky
      const ang = -1.2 + Math.sin(t * 0.25) * 0.25;
      g.save(); g.translate(0, -10); g.rotate(ang + Math.PI / 2); g.fillStyle = '#140f30'; g.fillRect(-34, -214, 68, 200); g.restore();
      g.save(); g.translate(0, -60); g.rotate(ang); const tg = g.createLinearGradient(0, -26, 0, 26); tg.addColorStop(0, '#ffe08a'); tg.addColorStop(0.5, '#c8901a'); tg.addColorStop(1, '#7a5210'); g.fillStyle = tg;
      g.beginPath(); g.moveTo(0, -22); g.lineTo(230, -34); g.lineTo(230, 34); g.lineTo(0, 22); g.closePath(); g.fill(); ol(g, 5); g.fillStyle = '#2a2450'; g.fillRect(222, -38, 22, 76); g.fillStyle = '#9ad8ff'; g.beginPath(); g.ellipse(244, 0, 6, 32, 0, 0, 7); g.fill(); g.restore();
      g.restore();
      // twinkles
      for (let k = 0; k < 14; k++) { const a = k * 2.4, d = 330 + (k % 4) * 40, x = cx + Math.cos(a) * d * 1.3, y = cy + Math.sin(a) * d * 0.6, s = 6 + 5 * Math.sin(t * 2 + k); g.fillStyle = 'rgba(255,250,210,0.85)'; g.beginPath(); for (let q = 0; q < 8; q++) { const rr = q % 2 ? s * 0.3 : s; g.lineTo(x + Math.cos(q * Math.PI / 4) * rr, y + Math.sin(q * Math.PI / 4) * rr); } g.closePath(); g.fill(); }
    },
    under(g, G, t) {
      // star-bridges: glowing arcs from each spoke's end to wherever the sky has swung them
      BD.BRANCHES.forEach((B, k) => { const A = BD.spaces[B.ids[4]], Z = BD.spaces[A.nx[0]], mx = (A.x + Z.x) / 2, my = (A.y + Z.y) / 2, dx = mx - CX, dy = my - CY, l = Math.hypot(dx, dy) || 1, bend = 260 + (Math.hypot(Z.x - A.x, Z.y - A.y) > 1200 ? 360 : 0);
        const qx = mx + dx / l * bend, qy = my + dy / l * bend;
        g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(160,140,255,0.35)'; g.lineWidth = 46; g.beginPath(); g.moveTo(A.x, A.y); g.quadraticCurveTo(qx, qy, Z.x, Z.y); g.stroke();
        g.strokeStyle = '#ffffff'; g.setLineDash([4, 26]); g.lineDashOffset = -t * 60; g.lineWidth = 10; g.stroke(); g.setLineDash([]);
        g.strokeStyle = 'rgba(255,246,160,0.8)'; g.lineWidth = 4; g.stroke(); g.restore(); });
      // constellation lines between their stars; a finished one glows in its owner's colour
      for (const gr of G.cst.groups) { const o = owns(G, gr), pts = gr.ids.map(id => BD.spaces[id]);
        g.save(); g.strokeStyle = o >= 0 ? G.P(o).color : 'rgba(255,255,255,0.35)'; g.lineWidth = o >= 0 ? 10 : 5; if (o < 0) g.setLineDash([14, 16]); if (o >= 0) { g.shadowColor = G.P(o).color; g.shadowBlur = 24; }
        g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); g.stroke(); g.restore(); }
      // lit stars: a ring in the owner's colour
      for (const [id, o] of Object.entries(G.cst.owner)) { const s = BD.spaces[id]; g.save(); g.strokeStyle = G.P(o).color; g.lineWidth = 12; g.shadowColor = G.P(o).color; g.shadowBlur = 18; g.beginPath(); g.arc(s.x, s.y, 66 + Math.sin(t * 3 + +id) * 3, 0, 7); g.stroke(); g.restore(); }
    },
    top(g, G, t) {
      const C = G.sky.comet; if (C) { C.t += 1 / 60; const k = C.side, S = BD.spaces[k * 10 + 5], q = Math.min(1, C.t / 1.4), x = S.x - 900 + q * 1800, y = S.y - 500 + q * 500;
        g.save(); const gr = g.createLinearGradient(x - 420, y - 120, x, y); gr.addColorStop(0, 'rgba(160,220,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.95)'); g.strokeStyle = gr; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 420, y - 120); g.lineTo(x, y); g.stroke();
        MGH.glow(g, x, y, 90, 'rgba(200,240,255,0.9)'); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.restore(); }
      if (G.sky.turnT > 0) { G.sky.turnT = Math.max(0, G.sky.turnT - 1 / 90); g.save(); g.globalAlpha = G.sky.turnT; g.strokeStyle = '#fff6a0'; g.lineWidth = 14; g.beginPath(); g.arc(CX, CY + 40, 420, -0.6, 0.9); g.stroke(); g.restore(); }
    },
  };
  BD.MAPS.star = MAP;

  // ---------------------------------------------------------------- engine hooks for this board
  // new moon hides the event spaces
  Board.hideSpace = s => { const G = Board.game; return !!(G && G.map === 'star' && G.moon === 0 && s.type !== 'blue' && s.type !== 'red' && s.type !== 'gate' && s.type !== 'bank'); };
  // computer players head for the falling star (they think in terms of the "star bank" space)
  const dist0 = BoardAI.distTo.bind(BoardAI);
  BoardAI.distTo = function (G, i, pos) { if (G.map === 'star' && pos === G.starBank * 10 + 5 && G.fall !== undefined) pos = G.fall; return dist0(G, i, pos); };
  // the Star Compass warps you next to the falling star; the Telescope pulls the star toward you
  const P2 = BoardGame.prototype, use0 = P2.useItem;
  P2.useItem = async function (i, id) {
    const p = this.P(i);
    if (this.map === 'star' && id === 'compass') { const k = p.items.indexOf(id); if (k < 0) return; p.items.splice(k, 1); p.pos = back(this.fall); Board.snap(i); Sfx.whoosh(); await say('🧭 Star Compass!', `${p.name} warps right beside the falling star!`, 1500); return; }
    if (id === 'telescope') { const k = p.items.indexOf(id); if (k < 0) return; p.items.splice(k, 1); let pos = p.pos; const n = R.int(3, 8); for (let q = 0; q < n; q++) pos = BD.spaces[pos].nx[0];
      while (['gate', 'bank'].includes(BD.spaces[pos].type)) pos = BD.spaces[pos].nx[0]; this.fall = pos; const s = BD.spaces[pos]; this.starBank = s.branch !== undefined ? s.branch : Math.floor(pos / 10); Board.ui.starHop = { t: 0 }; Sfx.star();
      await say('🔭 Telescope!', `${p.name} pulls the falling star down ${n} spaces ahead!`, 1700); Board.ui.starHop = null; return; }
    return use0.call(this, i, id);
  };
  const tp0 = BoardAI.turnPick.bind(BoardAI);
  BoardAI.turnPick = function (G, i) { const p = G.P(i); if (G.map === 'star' && p.items.includes('telescope') && BD.dist(p.pos, G.fall) > 9 && G.wallet(i) >= G.starPrice()) return 'telescope'; return tp0(G, i); };
  // clear this board's bridge flags before any other board starts
  const start0 = Board.start;
  Board.start = function (players, opts = {}) { BD.spaces.forEach(s => { delete s.bridge; }); return start0.call(this, players, opts); };
  // the guide pages for this board
  const gp0 = Board.guidePages;
  Board.guidePages = G => { const base = gp0(G); if (!G || G.map !== 'star') return base; return [
    ['🔭', 'Starfall Observatory', 'A night-sky compass rose. Your Holds sit on the four star tips; four spoke paths run in toward the observatory.'],
    ['🌌', 'The sky turns', 'Each spoke ends in a glowing star-bridge. After every round the bridges swing round one notch — the same spoke can drop you on a different side!'],
    ['✴️', 'Constellations', 'Land on a Star Point to light it in your colour. Own all 3 stars of a constellation: +5 now and +4 every round — until a rival relights one.'],
    ['🌙', 'Moon phases', 'New moon hides the event spaces. Full moon makes blue and red count double and the Ankar hungrier. Moon Wells pay more the fuller the moon.'],
    ['⭐', 'The falling star', 'There is no star bank here: the star falls onto a random space. Reach it first — passing it counts — to buy it. Then another falls somewhere else.'],
    ['☄️', 'Comets', 'Every third round a comet sweeps one side. Anyone standing there may ride it right beside the falling star.'],
    ['🔭', 'Board item: Telescope', 'Only sold here — pull the falling star down onto a space 3–8 ahead of you.'],
  ].concat(base.slice(2)); };
})();
