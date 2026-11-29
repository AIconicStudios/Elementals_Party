'use strict';
// Four extra Party Print boards, each with its own shenanigans on top of the shared rules, items and spaces:
//   🎡 Carnival Carousel — the centre carousel turns every round and carries anyone on an inner path round to the next one;
//                         Ticket Booths whisk you onto any ride, and the Prize Wheel pays out jackpots… or whoopee cushions.
//   🌋 Volcano Rumble    — the volcano's fuse grows every round; when it blows, lava pours down one side of the loop for two rounds.
//                         Walking through lava singes your coins; Hot Springs pay out.
//   🏴‍☠️ Pirate Cove       — a pirate ship fires a cannon at one side every round, blasting coins out of pockets into the buried treasure;
//                         Dig spaces dig it up. Every third round the tide floods the inner paths so everyone must take the main road.
//   🕰️ Clocktower Night   — the clock hand moves to a new side every round and that side's spaces pay triple; every fourth round
//                         the Midnight Chime flips blue and red. Gear spaces warp you to where the hand points.
(() => {
  const side = k => BD.spaces.filter(s => s.i < 40 && s.side === k && s.type !== 'gate' && s.type !== 'bank');
  const swapIn = (type, n) => { const blues = R.shuffle(BD.spaces.filter(s => s.i < 40 && s.type === 'blue')); blues.slice(0, n).forEach(s => { s.type = type; }); };
  const say = (t, s, ms = 2400) => Board.banner(t, s, ms);
  const star = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); for (let a = 0; a < 10; a++) { const rr = a % 2 ? r * 0.45 : r, an = -Math.PI / 2 + a * Math.PI / 5; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.closePath(); g.fill(); };
  const emo = (g, e, x, y, size) => { g.font = `${Math.round(size)}px "Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, x, y); g.textBaseline = 'alphabetic'; };
  const ol = (g, w, c = '#1e1e3a') => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); };
  const SIDEA = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
  Object.assign(BD.SPACE, {
    ticket: { name: 'Ticket Booth', col: '#ff5ab8', dark: '#8a1a5a', icon: '🎟️', desc: 'Carnival: hop onto any inner path you like.' },
    prize: { name: 'Prize Wheel', col: '#ffb02a', dark: '#8a4a0a', icon: '🎡', desc: 'Carnival: spin for a jackpot — or a whoopee cushion.' },
    spring: { name: 'Hot Spring', col: '#4ac8e8', dark: '#1a5a7a', icon: '♨️', desc: 'Volcano: a relaxing soak pays 6 coins.' },
    dig: { name: 'Dig Spot', col: '#c8a060', dark: '#6a4a20', icon: '🪣', desc: 'Pirate Cove: dig up the buried treasure pot.' },
    gear: { name: 'Clock Gear', col: '#d8b040', dark: '#6a5010', icon: '⚙️', desc: 'Clocktower: warp to the side the clock hand points at.' },
  });

  const MAPS = {
    carnival: {
      name: 'Carnival Carousel', icon: '🎡', blurb: 'The carousel turns each round, carrying anyone on an inner path to the next one!',
      theme: { key: 'carnival', title: 'CARNIVAL CAROUSEL', ring: '#5a1a8a', inner: '#ff3a8a', bg: ['#fff0fa', '#ffb8e8', '#c86aff'], ray: ['rgba(255,255,255,0.22)', 'rgba(255,90,200,0.14)'], bub: ['#ffd84a', '#5ad8ff', '#ff8ab8', '#8aff9a', '#ffffff'], star: '#ffffff', logo: ['#fff6a0', '#ff8ad8', '#c83aff'] },
      setup(G) { swapIn('ticket', 2); swapIn('prize', 2); G.carousel = { ang: 0, to: 0 }; },
      async roundEnd(G) {
        G.carousel.to += Math.PI / 2; Sfx.tone(523, 0.2, 'triangle', 0.06); Sfx.tone(659, 0.2, 'triangle', 0.06, 0, 0.15); Sfx.tone(784, 0.3, 'triangle', 0.06, 0, 0.3);
        const riders = G.players.filter(p => BD.spaces[p.pos].branch !== undefined);
        Board.cam.target = { x: 1400, y: 825 }; await say('🎡 The carousel turns!', riders.length ? `All aboard: ${riders.map(p => p.name).join(', ')} ride round to the next path!` : 'Nobody on the inner paths this time.', 2200);
        for (const p of riders) { const s = BD.spaces[p.pos], B = BD.BRANCHES[s.branch], k = B.ids.indexOf(s.i), nb = BD.BRANCHES[(s.branch + 1) % 4]; p.pos = nb.ids[Math.max(0, k)]; Board.snap(p.i); Board.burst && Board.burst(BD.spaces[p.pos].x, BD.spaces[p.pos].y - 40, '#ff8ad8', 16, 240); }
        Board.cam.target = null;
      },
      async preLand(G, i, s) {
        const p = G.P(i);
        if (s.type === 'ticket') { const opts = BD.BRANCHES.map((B, f) => ({ label: `${B.icon} Ride to ${B.name}`, value: f })).concat([{ label: 'Keep walking', value: -1 }]);
          const v = await Board.ask(i, '🎟️ Ticket Booth — which ride?', opts, () => (G.starBank + 3) % 4);
          if (v >= 0) { p.pos = BD.BRANCHES[v].ids[0]; Sfx.whoosh(true); Board.snap(i); Board.confetti && Board.confetti(BD.spaces[p.pos].x, BD.spaces[p.pos].y - 60, 30); await say(`🎟️ ${p.name} hops on the ${BD.BRANCHES[v].name} ride!`, '', 1300); } }
        if (s.type === 'prize') { const slots = [{ label: '+15🪙', col: '#ffd34d', v: 'j' }, { label: '🎁 Item', col: '#8ad8ff', v: 'i' }, { label: '💨 −8🪙', col: '#ff8a8a', v: 'w' }, { label: 'Rivals pay 3', col: '#9aff8a', v: 'r' }, { label: '+5🪙', col: '#ffe8a0', v: 'f' }, { label: '🔄 Swap pos', col: '#d8b8ff', v: 's' }];
          const r = await Board.wheel(i, '🎡 Prize Wheel!', slots); p.st.events++;
          if (r.v === 'j') { G.gain(i, 15); await say('🎉 JACKPOT!', `${p.name} wins 15 coins!`); }
          if (r.v === 'i') { G.giveItem(i, G.randItem(0.1)); await say('🎁 A prize!', `${p.name} wins an item.`); }
          if (r.v === 'w') { G.gain(i, -8); await say('💨 Pffbbbt!', `A whoopee cushion — ${p.name} drops 8 coins in surprise.`); }
          if (r.v === 'r') { for (const q of G.players) if (q.i !== i) { const n = Math.min(3, q.coins); q.coins -= n; p.coins += n; } Sfx.coin(); await say('🤑 Everyone pays up!', `Each rival hands ${p.name} 3 coins.`); }
          if (r.v === 'f') { G.gain(i, 5); await say('Nice!', `${p.name} wins 5 coins.`, 1200); }
          if (r.v === 's') { const o = R.pick(G.players.filter(q => q.i !== i)); const t = p.pos; p.pos = o.pos; o.pos = t; Board.snap(i); Board.snap(o.i); await say('🔄 Swap!', `${p.name} and ${o.name} trade places.`); } }
      },
      centre(g, G, t, cx, cy) { const C = G.carousel; C.ang += (C.to - C.ang) * 0.04; const a = C.ang + Math.sin(t * 0.5) * 0.02;
        g.save(); g.translate(cx, cy + 40); g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(10, 70, 260, 70, 0, 0, 7); g.fill();
        g.fillStyle = '#ffe0f4'; g.beginPath(); g.ellipse(0, 40, 250, 80, 0, 0, 7); g.fill(); ol(g, 7, '#5a1a8a'); g.fillStyle = '#ff8ad8'; g.beginPath(); g.ellipse(0, 30, 250, 80, 0, 0, 7); g.fill(); ol(g, 5, '#5a1a8a');
        for (let k = 0; k < 8; k++) { const an = a + k * Math.PI / 4, x = Math.cos(an) * 200, y = Math.sin(an) * 60 + 20, front = Math.sin(an) > 0, bob = Math.sin(t * 3 + k) * 10;
          if (!front) { g.strokeStyle = '#ffd34d'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, -170); g.stroke(); emo(g, ['🦄', '🐴', '🦒', '🐘'][k % 4], x, y - 60 + bob, 56); } }
        g.fillStyle = '#ffd34d'; g.fillRect(-16, -190, 32, 220); ol(g, 4, '#5a1a8a');
        for (let k = 0; k < 8; k++) { const an = a + k * Math.PI / 4, x = Math.cos(an) * 200, y = Math.sin(an) * 60 + 20, bob = Math.sin(t * 3 + k) * 10; if (Math.sin(an) > 0) { g.strokeStyle = '#ffd34d'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, -170); g.stroke(); emo(g, ['🦄', '🐴', '🦒', '🐘'][k % 4], x, y - 60 + bob, 56); } }
        for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? '#ff3a8a' : '#ffffff'; g.beginPath(); g.moveTo(0, -300); g.lineTo(Math.cos(k / 12 * Math.PI * 2 + a) * 270, -170 + Math.sin(k / 12 * Math.PI * 2 + a) * 40); g.lineTo(Math.cos((k + 1) / 12 * Math.PI * 2 + a) * 270, -170 + Math.sin((k + 1) / 12 * Math.PI * 2 + a) * 40); g.closePath(); g.fill(); }
        g.beginPath(); g.ellipse(0, -170, 270, 42, 0, 0, 7); ol(g, 6, '#5a1a8a'); star(g, 0, -320, 30, '#ffd34d');
        for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2; g.fillStyle = Math.sin(t * 6 + k) > 0 ? '#fff6a0' : '#ff8ad8'; g.beginPath(); g.arc(Math.cos(an) * 270, -170 + Math.sin(an) * 42, 7, 0, 7); g.fill(); }
        g.restore(); },
    },
    volcano: {
      name: 'Volcano Rumble', icon: '🌋', blurb: 'The fuse grows each round — when the volcano blows, lava floods a side of the loop!',
      theme: { key: 'volcano', title: 'VOLCANO RUMBLE', ring: '#3a1a10', inner: '#ff6a1a', bg: ['#ffe8c0', '#ff9a4a', '#a8301a'], ray: ['rgba(255,240,200,0.16)', 'rgba(140,30,10,0.14)'], bub: ['#4a2a1a', '#6a3a2a', '#ff8a3a', '#3a2a2a', '#8a4a2a'], star: '#ffd0a0', logo: ['#fff0a0', '#ff8a2a', '#c8201a'] },
      setup(G) { swapIn('spring', 2); G.volc = { heat: 0, lava: null }; },
      async roundEnd(G) {
        const V = G.volc; if (V.lava && G.round >= V.lava.until) { V.lava = null; await say('🌋 The lava cools…', 'That side of the loop is safe again.', 1600); }
        V.heat++; Board.cam.target = { x: 1400, y: 825 };
        if (V.heat < 3) { MGH.shake && MGH.shake(4); Sfx.tone(60, 0.5, 'sawtooth', 0.05); await say(`🌋 Rumble… (${V.heat}/3)`, V.heat === 2 ? 'It will ERUPT next round!' : 'The fuse is getting shorter.', 1700); Board.cam.target = null; return; }
        V.heat = 0; const k = R.int(0, 3); V.lava = { side: k, until: G.round + 2 }; V.blast = 1.5; MGH.shake && MGH.shake(14); Sfx.boom(); Sfx.boom();
        await say('🌋 ERUPTION!', `Lava pours down the ${['north', 'east', 'south', 'west'][k]} road for two rounds — walking through it singes your coins!`, 2600);
        for (const p of G.players) if (side(k).some(s => s.i === p.pos)) { G.gain(p.i, -5); await say(`🔥 ${p.name} is caught in the lava!`, 'Ouch — 5 coins burned.', 1500); }
        Board.cam.target = null;
      },
      async preLand(G, i, s) {
        const V = G.volc, p = G.P(i);
        if (s.type === 'spring') { G.gain(i, 6); Sfx.tone(700, 0.3, 'sine', 0.05); await say('♨️ Hot spring soak!', `${p.name} relaxes and finds 6 coins.`, 1500); }
        if (V.lava && s.i < 40 && s.side === V.lava.side && s.type !== 'gate' && s.type !== 'bank') { G.gain(i, -4); await say('🔥 Landed in lava!', `${p.name} loses 4 coins.`, 1500); }
      },
      onHop(G, i) { const V = G.volc, s = BD.spaces[G.P(i).pos]; if (V.lava && s.i < 40 && s.side === V.lava.side && s.type !== 'gate' && s.type !== 'bank' && G.P(i).coins > 0) { G.P(i).coins--; Board.float(i, '🔥−1', '#ff8a3a'); } },
      centre(g, G, t, cx, cy) { const V = G.volc; V.blast = Math.max(0, (V.blast || 0) - 1 / 60);
        g.save(); g.translate(cx, cy + 80); const shake = V.heat === 2 ? Math.sin(t * 40) * 3 : 0; g.translate(shake, 0);
        g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(10, 60, 300, 60, 0, 0, 7); g.fill();
        const gr = g.createLinearGradient(0, -260, 0, 60); gr.addColorStop(0, '#6a3a2a'); gr.addColorStop(1, '#3a1a10'); g.fillStyle = gr; g.beginPath(); g.moveTo(-300, 50); g.lineTo(-70, -240); g.lineTo(70, -240); g.lineTo(300, 50); g.closePath(); g.fill(); ol(g, 7, '#1e0a04');
        for (let k = -2; k <= 2; k++) { g.strokeStyle = 'rgba(255,120,40,0.7)'; g.lineWidth = 8; g.beginPath(); g.moveTo(k * 22, -236); g.quadraticCurveTo(k * 50 + Math.sin(t + k) * 10, -120, k * 90, 40); g.stroke(); }
        const glow = 0.5 + 0.5 * Math.sin(t * 3) + V.heat * 0.3; MGH.glow(g, 0, -250, 120 + V.heat * 30, `rgba(255,140,40,${Math.min(0.9, 0.4 + glow * 0.2)})`);
        g.fillStyle = '#ff8a1a'; g.beginPath(); g.ellipse(0, -240, 70, 18, 0, 0, 7); g.fill(); ol(g, 5, '#1e0a04');
        for (let k = 0; k < 6; k++) { const q = (t * 0.4 + k / 6) % 1; g.fillStyle = `rgba(90,80,80,${0.5 * (1 - q)})`; g.beginPath(); g.arc(Math.sin(k * 2 + t) * 30 * q, -270 - q * 220, 30 + q * 50, 0, 7); g.fill(); }
        if (V.blast > 0) for (let k = 0; k < 14; k++) { const an = -Math.PI / 2 + (k - 7) * 0.15, d = (1.5 - V.blast) * 500; g.fillStyle = k % 2 ? '#ffd34d' : '#ff5a1a'; g.beginPath(); g.arc(Math.cos(an) * d, -250 + Math.sin(an) * d + (1.5 - V.blast) ** 2 * 200, 16, 0, 7); g.fill(); }
        // fuse meter
        g.fillStyle = '#1e0a04'; MGH.rr(g, -110, 80, 220, 30, 15); g.fill(); g.fillStyle = V.heat === 2 ? '#ff3a1a' : '#ffb02a'; MGH.rr(g, -104, 86, 208 * (V.heat / 3 + 0.02), 18, 9); g.fill(); emo(g, '💣', -136, 96, 34);
        g.restore(); },
      under(g, G, t) { const V = G.volc; if (!V.lava) return; for (const s of side(V.lava.side)) { const w = 60 + Math.sin(t * 3 + s.i) * 6; g.fillStyle = 'rgba(255,90,20,0.85)'; g.beginPath(); g.ellipse(s.x, s.y + 6, w + 30, w * 0.7 + 20, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,200,60,0.7)'; g.beginPath(); g.ellipse(s.x - 10, s.y, w * 0.6, w * 0.35, 0, 0, 7); g.fill(); } },
      top(g, G, t) { const V = G.volc; if (!V.lava) return; for (const s of side(V.lava.side)) { emo(g, '🔥', s.x + 40, s.y - 50 + Math.sin(t * 6 + s.i) * 4, 38); } },
    },
    pirate: {
      name: 'Pirate Cove', icon: '🏴‍☠️', blurb: 'The pirate ship fires at a side every round, and every third round the tide floods the inner paths!',
      theme: { key: 'pirate', title: 'PIRATE COVE', ring: '#5a3a1a', inner: '#2a8ab8', bg: ['#e0fbff', '#7ad8f0', '#1a6aa8'], ray: ['rgba(255,255,255,0.16)', 'rgba(20,90,150,0.12)'], bub: ['#ffe8a0', '#ffffff', '#8ae0ff', '#f0d090', '#c8f0ff'], star: '#ffffff', logo: ['#fff6c0', '#ffb84a', '#a8501a'] },
      setup(G) { swapIn('dig', 2); G.pirate = { pot: 5, aim: R.int(0, 3), tide: false, boom: 0 }; },
      async roundEnd(G) {
        const P = G.pirate, k = P.aim; Board.cam.target = { x: 1400, y: 825 }; P.boom = 1.2; Sfx.boom(); MGH.shake && MGH.shake(10);
        const hit = G.players.filter(p => side(k).some(s => s.i === p.pos) || BD.spaces[p.pos].i === k * 10 + 5);
        let lost = 0; for (const p of hit) { const n = Math.min(4, p.coins); p.coins -= n; lost += n; Board.float(p.i, `💥−${n}🪙`, '#ff8a8a'); } P.pot += lost;
        await say('💥 CANNON FIRE!', hit.length ? `The ship blasts the ${['north', 'east', 'south', 'west'][k]} road — ${hit.map(p => p.name).join(', ')} lose${hit.length > 1 ? '' : 's'} coins into the buried treasure (now ${P.pot}🪙)!` : `A splash on the ${['north', 'east', 'south', 'west'][k]} road — nobody hit. Treasure: ${P.pot}🪙.`, 2400);
        P.aim = R.int(0, 3); await say('🎯 The crew aims at the next side…', `Watch out, ${['north', 'east', 'south', 'west'][P.aim]} road!`, 1500);
        const tideNow = G.round % 3 === 2; if (tideNow !== P.tide) { P.tide = tideNow;
          if (tideNow) { for (const p of G.players) { const s = BD.spaces[p.pos]; if (s.branch !== undefined) { p.pos = BD.BRANCHES[s.branch].a; Board.snap(p.i); } } await say('🌊 HIGH TIDE!', 'The inner paths are flooded for a round — everyone must take the main road (anyone out there washes back to the fork).', 2600); }
          else await say('🏝️ The tide goes out.', 'The inner paths are dry again.', 1500); }
        Board.cam.target = null;
      },
      async preLand(G, i, s) { const P = G.pirate, p = G.P(i);
        if (s.type === 'dig') { const n = Math.max(5, P.pot); P.pot = 5; G.gain(i, n); Sfx.coin(); Board.confetti && Board.confetti(s.x, s.y - 60, 40); await say('🪣 TREASURE!', `${p.name} digs up ${n} coins!`, 2000); } },
      pathBlocked(G) { return G.pirate.tide; },
      centre(g, G, t, cx, cy) { const P = G.pirate; P.boom = Math.max(0, (P.boom || 0) - 1 / 60);
        g.save(); g.translate(cx, cy + 40);
        g.fillStyle = '#f0d890'; g.beginPath(); g.ellipse(0, 70, 280, 80, 0, 0, 7); g.fill(); ol(g, 6, '#a8803a'); emo(g, '🌴', -200, 10, 90); emo(g, '🌴', 210, 30, 70);
        const bob = Math.sin(t * 1.5) * 8, rock = Math.sin(t * 1.2) * 0.04; g.save(); g.translate(0, -20 + bob); g.rotate(rock + (P.boom > 0 ? -0.05 : 0));
        g.fillStyle = '#7a4a24'; g.beginPath(); g.moveTo(-170, 0); g.lineTo(170, 0); g.lineTo(130, 70); g.lineTo(-140, 70); g.closePath(); g.fill(); ol(g, 6, '#3a2010');
        g.fillStyle = '#5a3418'; g.fillRect(-170, -10, 340, 14); for (let k = 0; k < 4; k++) { g.fillStyle = '#2a1a0a'; g.beginPath(); g.arc(-90 + k * 60, 34, 10, 0, 7); g.fill(); }
        g.strokeStyle = '#3a2010'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -230); g.stroke();
        g.fillStyle = '#f8f0e0'; g.beginPath(); g.moveTo(6, -220); g.quadraticCurveTo(110, -150, 6, -60); g.closePath(); g.fill(); ol(g, 4, '#3a2010'); g.beginPath(); g.moveTo(-6, -200); g.quadraticCurveTo(-90, -140, -6, -70); g.closePath(); g.fill(); ol(g, 4, '#3a2010');
        g.fillStyle = '#1a1a1a'; g.fillRect(4, -250, 50, 30); emo(g, '☠️', 29, -234, 22);
        // the cannon swings toward the aimed side
        g.save(); g.translate(120, 20); g.rotate(SIDEA[P.aim] * 0.3); g.fillStyle = '#2a2a2a'; MGH.rr(g, 0, -10, 70, 20, 8); g.fill(); g.restore();
        if (P.boom > 0) { MGH.glow(g, 200, 20, 80 * P.boom, 'rgba(255,200,90,0.8)'); for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(200,200,200,${0.6 * P.boom})`; g.beginPath(); g.arc(200 + k * 20, 10 - k * 8, 20 + k * 6, 0, 7); g.fill(); } }
        g.restore();
        // treasure pot display
        g.fillStyle = '#5a3418'; MGH.rr(g, -70, 100, 140, 50, 12); g.fill(); ol(g, 4, '#2a1a0a'); emo(g, '💰', -40, 126, 30); g.font = '900 26px "Arial Black", Arial'; g.textAlign = 'center'; g.fillStyle = '#ffd34d'; g.fillText(String(P.pot), 22, 136);
        g.restore(); },
      under(g, G, t) { const P = G.pirate;
        if (P.tide) BD.BRANCHES.forEach(B => B.ids.forEach(id => { const s = BD.spaces[id]; g.fillStyle = 'rgba(40,140,220,0.6)'; g.beginPath(); g.ellipse(s.x, s.y, 90, 60, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 4; g.beginPath(); g.arc(s.x + Math.sin(t * 2 + id) * 10, s.y - 10, 30, 3.6, 5.8); g.stroke(); }));
        const k = P.aim; for (const s of side(k)) { g.strokeStyle = `rgba(255,40,40,${0.5 + 0.3 * Math.sin(t * 5)})`; g.lineWidth = 6; g.setLineDash([12, 10]); g.beginPath(); g.arc(s.x, s.y, 66, 0, 7); g.stroke(); g.setLineDash([]); } },
    },
    clock: {
      name: 'Clocktower Night', icon: '🕰️', blurb: 'The clock hand lights up a new side every round (triple payouts) — and the Midnight Chime flips blue and red!',
      theme: { key: 'clock', title: 'CLOCKTOWER NIGHT', ring: '#1a1a4a', inner: '#d8a020', bg: ['#e8e0ff', '#8a7ae8', '#1a1450'], ray: ['rgba(255,255,255,0.12)', 'rgba(255,220,120,0.08)'], bub: ['#ffe8a0', '#a8a0ff', '#ffffff', '#d8c0ff', '#ffd060'], star: '#fff6c0', logo: ['#fff6c0', '#ffd060', '#c8901a'] },
      setup(G) { swapIn('gear', 2); G.clock = { side: R.int(0, 3), ang: 0, flip: false }; G.clock.ang = SIDEA[G.clock.side]; },
      async roundEnd(G) {
        const C = G.clock; C.side = (C.side + 1) % 4; Sfx.tone(880, 0.3, 'sine', 0.05);
        const chime = (G.round + 1) % 4 === 0; C.flip = chime;
        await say(`🕰️ Tick… the hand points ${['north', 'east', 'south', 'west'][C.side]}!`, 'Spaces on that side pay TRIPLE next round.', 1700);
        if (chime) { for (let k = 0; k < 3; k++) Sfx.tone(392, 0.6, 'sine', 0.06, 0, k * 0.4); await say('🔔 MIDNIGHT CHIME!', 'For one round blue spaces COST coins and red spaces GIVE coins!', 2600); }
      },
      remap(G, s) { const C = G.clock; if (C.flip && (s.type === 'blue' || s.type === 'red')) return s.type === 'blue' ? 'red' : 'blue'; return null; },
      async postLand(G, i, s) { const C = G.clock, p = G.P(i), t = C.flip ? (s.type === 'blue' ? 'red' : s.type === 'red' ? 'blue' : s.type) : s.type;
        if (s.i < 40 && s.side === C.side && t === 'blue') { G.gain(i, 6); Board.float(i, '🕰️×3', '#ffd060'); } },
      async preLand(G, i, s) { const C = G.clock, p = G.P(i);
        if (s.type === 'gear') { const to = C.side * 10 + 4; p.pos = to; Sfx.whoosh(true); Board.snap(i); await say('⚙️ Clock gear!', `${p.name} is warped to where the hand points — right by the ${BD.BANK_NAMES[C.side]}!`, 1800); } },
      centre(g, G, t, cx, cy) { const C = G.clock; C.ang += (((SIDEA[C.side] - C.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 0.05;
        g.save(); g.translate(cx, cy - 10); g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(10, 230, 220, 40, 0, 0, 7); g.fill();
        g.fillStyle = '#3a2a6a'; g.fillRect(-120, 0, 240, 230); ol(g, 6, '#1a1040'); g.fillStyle = '#2a1a5a'; g.beginPath(); g.moveTo(-140, -150); g.lineTo(0, -330); g.lineTo(140, -150); g.closePath(); g.fill(); ol(g, 6, '#1a1040');
        const R0 = 170; MGH.glow(g, 0, -40, 260, C.flip ? 'rgba(255,90,140,0.4)' : 'rgba(255,230,140,0.35)'); g.fillStyle = '#fff8e0'; g.beginPath(); g.arc(0, -40, R0, 0, 7); g.fill(); ol(g, 10, '#c8901a');
        g.font = 'bold 30px Georgia'; g.textAlign = 'center'; g.fillStyle = '#1a1040'; for (let k = 1; k <= 12; k++) { const an = -Math.PI / 2 + k * Math.PI / 6; g.fillText(['I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][k - 1], Math.cos(an) * (R0 - 32), -40 + Math.sin(an) * (R0 - 32) + 10); }
        g.save(); g.translate(0, -40); g.rotate(C.ang); g.fillStyle = '#c8901a'; g.beginPath(); g.moveTo(-10, 0); g.lineTo(R0 - 30, -8); g.lineTo(R0 - 10, 0); g.lineTo(R0 - 30, 8); g.closePath(); g.fill(); g.rotate(t * 0.6); g.fillStyle = '#1a1040'; g.fillRect(-4, -4, R0 * 0.6, 8); g.restore();
        g.fillStyle = '#1a1040'; g.beginPath(); g.arc(0, -40, 14, 0, 7); g.fill();
        if (C.flip) { g.font = '900 34px "Arial Black", Arial'; g.fillStyle = '#ff5a8a'; g.fillText('MIDNIGHT!', 0, 200); }
        g.restore(); },
      under(g, G, t) { const C = G.clock; for (const s of side(C.side)) { MGH.glow(g, s.x, s.y, 110, `rgba(255,220,100,${0.45 + 0.15 * Math.sin(t * 4)})`); } },
    },
  };
  BD.MAPS = MAPS;

  // ---- hooks into the game
  const start0 = Board.start;
  Board.start = function (players, opts = {}) {
    start0.call(this, players, opts); const G = this.game; if (!G) return;
    G.map = G.style === 'print' && MAPS[opts.map] ? opts.map : null;
    if (G.map) { MAPS[G.map].setup(G); BoardArt._props = null; }
  };
  Board.printTheme = function (G) { const M = G && G.map && MAPS[G.map]; return M ? Object.assign({}, Board.printDefault, M.theme, { centre: M.centre, under: M.under, over: M.over, top: M.top }) : null; };
  const P2 = BoardGame.prototype;
  P2.mapRoundEnd = async function () { const M = this.map && MAPS[this.map]; if (M && M.roundEnd) { this.chk(); await M.roundEnd(this); } };
  const fly0 = P2.flyover;
  P2.flyover = async function () { await fly0.call(this); const M = this.map && MAPS[this.map]; if (M && !Settings.test) { Board.cam.target = { x: 1400, y: 825 }; await Board.banner(`${M.icon} ${M.name}`, M.blurb, 3200); Board.cam.target = null; } };
  const land0 = P2.land;
  P2.land = async function (i) {
    const M = this.map && MAPS[this.map], s = BD.spaces[this.P(i).pos];
    if (M && M.preLand) await M.preLand(this, i, s);
    const cur = BD.spaces[this.P(i).pos], orig = cur.type, nt = M && M.remap ? M.remap(this, cur) : null;
    if (nt) cur.type = nt;
    try { await land0.call(this, i); } finally { cur.type = orig; }
    if (M && M.postLand) await M.postLand(this, i, cur);
  };
  const path0 = P2.pickPath;
  P2.pickPath = async function (i, pos, steps) { const M = this.map && MAPS[this.map]; if (M && M.pathBlocked && M.pathBlocked(this)) { const p = this.P(i); if (p.human && !this._tideTold) { this._tideTold = true; await Board.banner('🌊 The inner path is flooded!', 'High tide — you stay on the main road.', 1400, true); } return BD.spaces[pos].nx[0]; } return path0.call(this, i, pos, steps); };
  const hop0 = Board.hop.bind(Board);
  Board.hop = function (i) { const pr = hop0(i), G = this.game, M = G && G.map && MAPS[G.map]; if (M && M.onHop) return pr.then(() => M.onHop(G, i)); return pr; };
})();
