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
      setup(G) { G.carousel = { ang: 0, to: 0 }; },
      async roundEnd(G) {
        G.carousel.to += Math.PI / 2; Sfx.tone(523, 0.2, 'triangle', 0.06); Sfx.tone(659, 0.2, 'triangle', 0.06, 0, 0.15); Sfx.tone(784, 0.3, 'triangle', 0.06, 0, 0.3);
        const riders = G.players.filter(p => BD.spaces[p.pos].branch !== undefined);
        Board.cam.target = { x: 1400, y: 825 }; await say('🎡 The carousel turns!', riders.length ? `All aboard: ${riders.map(p => p.name).join(', ')} ride round to the next path!` : 'Nobody on the inner paths this time.', 2200);
        for (const p of riders) { const s = BD.spaces[p.pos], B = BD.BRANCHES[s.branch], k = B.ids.indexOf(s.i), nb = BD.BRANCHES[(s.branch + 1) % 4]; p.pos = nb.ids[Math.max(0, k)]; Board.snap(p.i); Board.burst && Board.burst(BD.spaces[p.pos].x, BD.spaces[p.pos].y - 40, '#ff8ad8', 16, 240); }
        Board.cam.target = null;
      },
      async preLand(G, i, s) {
        const p = G.P(i);
        if (s.type === 'ticket') { const opts = BD.BRANCHES.map((B, f) => ({ label: `${B.icon} Ride to ${B.name}`, value: f })).filter(o => !BD.BRANCHES[o.value].off).concat([{ label: 'Keep walking', value: -1 }]);
          const v = await Board.ask(i, '🎟️ Ticket Booth — which ride?', opts, () => (G.starBank + 3) % 4);
          if (v >= 0) { p.pos = BD.BRANCHES[v].ids[0]; Sfx.whoosh(true); Board.snap(i); Board.confetti && Board.confetti(BD.spaces[p.pos].x, BD.spaces[p.pos].y - 60, 30); await say(`🎟️ ${p.name} hops on the ${BD.BRANCHES[v].name} ride!`, '', 1300); } }
        if (s.type === 'prize') { const slots = [{ label: '+15🪙', col: '#ffd34d', v: 'j' }, { label: '🎁 Item', col: '#8ad8ff', v: 'i' }, { label: '💨 −8🪙', col: '#ff8a8a', v: 'w' }, { label: 'Rivals pay 3', col: '#9aff8a', v: 'r' }, { label: '+5🪙', col: '#ffe8a0', v: 'f' }, { label: '🔄 Swap pos', col: '#d8b8ff', v: 's' }];
          const r = await Board.wheel(i, '🎡 Prize Wheel!', slots); p.st.events++;
          if (r.v === 'j') { G.gain(i, 15); await say('🎉 JACKPOT!', `${p.name} wins 15 coins!`); }
          if (r.v === 'i') { const id = G.randItem(0.1), it = BD.ITEMS[id]; G.giveItem(i, id); await say('🎁 A prize!', `${p.name} wins ${it.icon} ${it.name}!`); }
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
      setup(G) { G.volc = { heat: 0, lava: null, next: R.int(0, 3) }; },
      async roundEnd(G) {
        const V = G.volc; if (V.lava && G.round >= V.lava.until) { V.lava = null; await say('🌋 The lava cools…', 'That side of the loop is safe again.', 1600); }
        V.heat++; Board.cam.target = { x: 1400, y: 825 };
        if (V.heat < 3) { MGH.shake && MGH.shake(4); Sfx.tone(60, 0.5, 'sawtooth', 0.05); await say(`🌋 Rumble… (${V.heat}/3)`, V.heat === 2 ? `It will ERUPT next round — onto ${Board.area(V.next)}!` : `The fuse is getting shorter. Lava is heading for ${Board.area(V.next)}.`, 1700); Board.cam.target = null; return; }
        V.heat = 0; const k = V.next !== undefined ? V.next : R.int(0, 3); V.next = R.int(0, 3); V.lava = { side: k, until: G.round + 2 }; V.blast = 1.5; MGH.shake && MGH.shake(14); Sfx.boom(); Sfx.boom();
        await say('🌋 ERUPTION!', `Lava pours over ${Board.area(k)} for two rounds — walking through it singes your coins!`, 2600);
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
        g.save(); g.translate(cx, cy + 150); g.scale(0.78, 0.78); const shake = V.heat === 2 ? Math.sin(t * 40) * 3 : 0; g.translate(shake, 0);
        const INK = '#2a0e06', lw = 6;
        // ground: a dark rocky base with a glowing lava pool
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(14, 40, 340, 70, 0, 0, 7); g.fill();
        g.fillStyle = '#5a3022'; g.beginPath(); g.ellipse(0, 26, 330, 64, 0, 0, 7); g.fill(); ol(g, lw, INK);
        const pool = g.createRadialGradient(150, 30, 4, 150, 30, 90); pool.addColorStop(0, '#fff2a0'); pool.addColorStop(0.5, '#ffa02a'); pool.addColorStop(1, '#d8401a'); g.fillStyle = pool; g.beginPath(); g.ellipse(150, 32, 90, 24, 0, 0, 7); g.fill(); ol(g, 4, INK);
        for (let k = 0; k < 4; k++) { const q = (t * 0.6 + k / 4) % 1; g.fillStyle = `rgba(255,240,160,${1 - q})`; g.beginPath(); g.arc(120 + k * 20, 30 - q * 14, 4 + q * 4, 0, 7); g.fill(); }
        // the mountain: a curved cone with lit and shaded faces
        const cone = () => { g.beginPath(); g.moveTo(-290, 28); g.bezierCurveTo(-200, 10, -120, -150, -78, -268); g.quadraticCurveTo(0, -292, 78, -268); g.bezierCurveTo(120, -150, 200, 10, 290, 28); g.closePath(); };
        const cg = g.createLinearGradient(-290, 0, 290, 0); cg.addColorStop(0, '#8a5038'); cg.addColorStop(0.45, '#6a3828'); cg.addColorStop(1, '#3a1c12'); g.fillStyle = cg; cone(); g.fill();
        g.save(); cone(); g.clip();
        // rock strata and a lit left face
        g.fillStyle = 'rgba(255,200,150,0.14)'; g.beginPath(); g.moveTo(-290, 28); g.bezierCurveTo(-200, 10, -120, -150, -78, -268); g.lineTo(-30, -270); g.bezierCurveTo(-80, -150, -150, 0, -170, 30); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(40,14,6,0.35)'; g.lineWidth = 4; for (let k = 0; k < 5; k++) { const y = -220 + k * 52; g.beginPath(); g.moveTo(-300, y + 30); g.quadraticCurveTo(0, y - 10, 300, y + 30); g.stroke(); }
        // lava rivers with a hot core and bright edges
        const river = (pts, w) => { for (const [ww, col] of [[w + 10, 'rgba(255,90,20,0.35)'], [w, '#ff5a1a'], [w * 0.55, '#ffb02a'], [w * 0.2, '#fff2a0']]) { g.strokeStyle = col; g.lineWidth = ww; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0] + Math.sin(t * 2 + k) * 2, pts[k][1]); g.stroke(); } };
        river([[-20, -270], [-40, -200], [-30, -140], [-70, -80], [-60, -20], [-100, 30]], 18); river([[30, -268], [50, -190], [90, -130], [80, -70], [130, 0], [150, 30]], 15); river([[0, -272], [10, -210], [-6, -150]], 10);
        g.restore(); cone(); ol(g, lw, INK);
        // crater rim with a glowing mouth
        const glow = Math.min(1, 0.5 + 0.25 * Math.sin(t * 3) + V.heat * 0.2); MGH.glow(g, 0, -278, 140 + V.heat * 40, `rgba(255,150,40,${0.45 + glow * 0.3})`);
        g.fillStyle = '#4a2418'; g.beginPath(); g.ellipse(0, -270, 84, 22, 0, 0, 7); g.fill(); ol(g, lw, INK);
        const mouth = g.createRadialGradient(0, -272, 4, 0, -272, 70); mouth.addColorStop(0, '#fff6b0'); mouth.addColorStop(0.5, '#ffa02a'); mouth.addColorStop(1, '#e8401a'); g.fillStyle = mouth; g.beginPath(); g.ellipse(0, -272, 66, 14, 0, 0, 7); g.fill();
        for (let k = 0; k < 5; k++) { const q = (t * 1.3 + k / 5) % 1; g.fillStyle = `rgba(255,230,120,${1 - q})`; g.beginPath(); g.arc(Math.sin(k * 3) * 40, -276 - q * 40, 6 * (1 - q) + 2, 0, 7); g.fill(); }
        // smoke: soft rounded clouds drifting up
        for (let k = 0; k < 7; k++) { const q = (t * 0.25 + k / 7) % 1, x = Math.sin(k * 2.1 + t * 0.6) * 40 * q + q * 60, y = -300 - q * 260, r = 34 + q * 60; g.fillStyle = `rgba(${110 - q * 30},${95 - q * 30},${95 - q * 30},${0.75 * (1 - q)})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.arc(x + r * 0.6, y + r * 0.2, r * 0.7, 0, 7); g.arc(x - r * 0.6, y + r * 0.25, r * 0.65, 0, 7); g.fill(); }
        // eruption: lava bombs arcing out
        if (V.blast > 0) for (let k = 0; k < 16; k++) { const an = -Math.PI / 2 + (k - 7.5) * 0.14, tt = 1.5 - V.blast, d = tt * 520; g.fillStyle = k % 2 ? '#ffd34d' : '#ff5a1a'; g.beginPath(); g.arc(Math.cos(an) * d, -280 + Math.sin(an) * d + tt * tt * 240, 15, 0, 7); g.fill(); ol(g, 3, INK); }
        // boulders at the foot
        for (const [x, y, r] of [[-250, 30, 24], [-210, 44, 16], [240, 40, 20]]) { g.fillStyle = '#6a3a2a'; g.beginPath(); g.ellipse(x, y, r, r * 0.75, 0, 0, 7); g.fill(); ol(g, 4, INK); g.fillStyle = 'rgba(255,220,180,0.2)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.2, -0.3, 0, 7); g.fill(); }
        // the fuse meter with a ticking bomb, standing beside the mountain
        g.translate(330, -230); g.scale(0.85, 0.85);
        g.fillStyle = INK; MGH.rr(g, -130, 80, 260, 34, 17); g.fill(); g.fillStyle = '#3a1810'; MGH.rr(g, -122, 87, 244, 20, 10); g.fill();
        const f = V.heat / 3 + 0.02, fg = g.createLinearGradient(-122, 0, 122, 0); fg.addColorStop(0, '#ffd34d'); fg.addColorStop(1, '#ff3a1a'); g.fillStyle = fg; MGH.rr(g, -122, 87, 244 * f, 20, 10); g.fill();
        if (V.heat === 2) { MGH.glow(g, -122 + 244 * f, 97, 30, 'rgba(255,240,140,0.8)'); }
        emo(g, '💣', -160, 98, 38); g.font = '900 18px "Arial Black", Arial'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(`${V.heat}/3`, 0, 104);
        g.restore(); },
      under(g, G, t) { const V = G.volc; if (!V.lava) return; for (const s of side(V.lava.side)) { const w = 60 + Math.sin(t * 3 + s.i) * 6; g.fillStyle = 'rgba(255,90,20,0.85)'; g.beginPath(); g.ellipse(s.x, s.y + 6, w + 30, w * 0.7 + 20, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,200,60,0.7)'; g.beginPath(); g.ellipse(s.x - 10, s.y, w * 0.6, w * 0.35, 0, 0, 7); g.fill(); } },
      top(g, G, t) { const V = G.volc; if (!V.lava) return; for (const s of side(V.lava.side)) { emo(g, '🔥', s.x + 40, s.y - 50 + Math.sin(t * 6 + s.i) * 4, 38); } },
    },
    pirate: {
      name: 'Pirate Cove', icon: '🏴‍☠️', blurb: 'The pirate ship fires at a side every round, and every third round the tide floods the inner paths!',
      theme: { key: 'pirate', title: 'PIRATE COVE', ring: '#5a3a1a', inner: '#2a8ab8', bg: ['#e0fbff', '#7ad8f0', '#1a6aa8'], ray: ['rgba(255,255,255,0.16)', 'rgba(20,90,150,0.12)'], bub: ['#ffe8a0', '#ffffff', '#8ae0ff', '#f0d090', '#c8f0ff'], star: '#ffffff', logo: ['#fff6c0', '#ffb84a', '#a8501a'] },
      setup(G) { G.pirate = { pot: 5, aim: R.int(0, 3), tide: false, boom: 0 }; },
      async roundEnd(G) {
        const P = G.pirate, k = P.aim; Board.cam.target = { x: 1400, y: 825 }; P.boom = 1.2; Sfx.boom(); MGH.shake && MGH.shake(10);
        const hit = G.players.filter(p => side(k).some(s => s.i === p.pos) || BD.spaces[p.pos].i === k * 10 + 5);
        let lost = 0; for (const p of hit) { const n = Math.min(4, p.coins); p.coins -= n; lost += n; Board.float(p.i, `💥−${n}🪙`, '#ff8a8a'); } P.pot += lost;
        await say('💥 CANNON FIRE!', hit.length ? `The ship blasts ${Board.area(k)} — ${hit.map(p => p.name).join(', ')} lose${hit.length > 1 ? '' : 's'} coins into the buried treasure (now ${P.pot}🪙)!` : `A splash on the ${Board.area(k)} road — nobody hit. Treasure: ${P.pot}🪙.`, 2400);
        P.aim = R.int(0, 3); await say('🎯 The crew swings the cannon…', `Next shot: ${Board.area(P.aim)}! Look for the red crosshair.`, 1700);
        const tideNow = G.round % 3 === 2; if (tideNow !== P.tide) { P.tide = tideNow;
          if (tideNow) { for (const p of G.players) { const s = BD.spaces[p.pos]; if (s.branch !== undefined) { p.pos = BD.BRANCHES[s.branch].a; Board.snap(p.i); } } await say('🌊 HIGH TIDE!', 'The inner paths are flooded for a round — everyone must take the main road (anyone out there washes back to the fork).', 2600); }
          else await say('🏝️ The tide goes out.', 'The inner paths are dry again.', 1500); }
        Board.cam.target = null;
      },
      async preLand(G, i, s) { const P = G.pirate, p = G.P(i);
        if (s.type === 'dig') { const n = Math.max(5, P.pot); P.pot = 5; G.gain(i, n); Sfx.coin(); Board.confetti && Board.confetti(s.x, s.y - 60, 40); await say('🪣 TREASURE!', `${p.name} digs up ${n} coins!`, 2000); } },
      pathBlocked(G) { return G.pirate.tide; },
      centre(g, G, t, cx, cy) { const P = G.pirate; P.boom = Math.max(0, (P.boom || 0) - 1 / 60);
        const INK = '#2a1608';
        g.save(); g.translate(cx, cy + 90); g.scale(0.85, 0.85);
        // the cove: a lagoon ring with foam, then a sandy island
        { const wg = g.createRadialGradient(40, 40, 20, 40, 40, 340); wg.addColorStop(0, '#5ad0f0'); wg.addColorStop(1, '#1a7ab8'); g.fillStyle = wg; g.beginPath(); g.ellipse(40, 40, 330, 105, 0, 0, 7); g.fill(); g.strokeStyle = '#0e5a90'; g.lineWidth = 5; g.stroke(); }
        g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 4; for (let k = 0; k < 3; k++) { const q = (t * 0.3 + k / 3) % 1; g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(0, 40, 300 + q * 50, 96 + q * 18, 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
        const sand = g.createLinearGradient(0, 0, 0, 100); sand.addColorStop(0, '#fff0b8'); sand.addColorStop(1, '#e0b868'); g.fillStyle = sand; g.beginPath(); g.ellipse(-250, 66, 120, 46, 0, 0, 7); g.fill(); ol(g, 6, '#a8803a');
        // palms
        const palm = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#8a5a2a'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(14, -60, -6, -130); g.stroke(); g.strokeStyle = INK; g.lineWidth = 2;
          for (let k = 0; k < 6; k++) { const a = -Math.PI + k * Math.PI / 5 + Math.sin(t * 1.5 + k) * 0.05; g.fillStyle = k % 2 ? '#3ab84a' : '#2a9a3a'; g.beginPath(); g.moveTo(-6, -130); g.quadraticCurveTo(-6 + Math.cos(a) * 50, -150 + Math.sin(a) * 30, -6 + Math.cos(a) * 90, -120 + Math.sin(a) * 30 + 30); g.quadraticCurveTo(-6 + Math.cos(a) * 40, -125 + Math.sin(a) * 20, -6, -130); g.fill(); g.stroke(); }
          g.fillStyle = '#6a3a1a'; for (const [dx, dy] of [[-12, -128], [0, -124], [-4, -134]]) { g.beginPath(); g.arc(dx, dy, 7, 0, 7); g.fill(); } g.restore(); };
        palm(-300, 70, 0.8); palm(-215, 62, 0.65);
        // treasure chest on the beach shows the buried pot
        g.save(); g.translate(-250, 86); g.scale(0.85, 0.85); g.fillStyle = '#8a4a1a'; MGH.rr(g, -36, -26, 72, 44, 6); g.fill(); ol(g, 4, INK); g.fillStyle = '#a8602a'; g.beginPath(); g.moveTo(-36, -26); g.quadraticCurveTo(0, -56, 36, -26); g.closePath(); g.fill(); ol(g, 4, INK); g.fillStyle = '#ffd34d'; g.fillRect(-4, -34, 8, 20); g.fillRect(-36, -8, 72, 6);
        MGH.glow(g, 0, -30, 40, 'rgba(255,220,90,0.5)'); g.font = '900 24px "Arial Black", Arial'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = INK; g.strokeText(`${P.pot}🪙`, 0, -62); g.fillStyle = '#ffd34d'; g.fillText(`${P.pot}🪙`, 0, -62); g.restore();
        // the galleon, rocking on the water
        const bob = Math.sin(t * 1.5) * 7, rock = Math.sin(t * 1.2) * 0.035 - (P.boom > 0 ? 0.04 * P.boom : 0);
        g.save(); g.translate(90, -10 + bob); g.rotate(rock); g.scale(0.92, 0.92);
        // hull with a raised stern castle
        const hull = () => { g.beginPath(); g.moveTo(-200, -30); g.lineTo(-150, -30); g.lineTo(-150, -70); g.lineTo(-80, -70); g.lineTo(-80, -30); g.lineTo(170, -30); g.quadraticCurveTo(220, -40, 230, -70); g.quadraticCurveTo(210, 20, 150, 50); g.lineTo(-150, 50); g.quadraticCurveTo(-205, 30, -200, -30); g.closePath(); };
        const hg = g.createLinearGradient(0, -70, 0, 50); hg.addColorStop(0, '#a8682e'); hg.addColorStop(1, '#5a3014'); g.fillStyle = hg; hull(); g.fill();
        g.save(); hull(); g.clip(); g.strokeStyle = 'rgba(40,20,6,0.45)'; g.lineWidth = 3; for (let y = -60; y < 50; y += 14) { g.beginPath(); g.moveTo(-210, y); g.lineTo(240, y + 4); g.stroke(); }
        g.fillStyle = '#e8c040'; g.fillRect(-210, -36, 450, 7); g.fillStyle = '#c82a2a'; g.fillRect(-210, 8, 450, 6); g.restore();
        hull(); ol(g, 6, INK);
        // gunports with cannons poking out
        for (let k = 0; k < 4; k++) { const x = -60 + k * 55; g.fillStyle = '#2a1608'; MGH.rr(g, x - 12, -14, 24, 20, 4); g.fill(); g.fillStyle = '#3a3a44'; MGH.rr(g, x - 6, -8, 22, 9, 4); g.fill(); }
        g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(-125, -50, 7, 0, 7); g.arc(-105, -50, 7, 0, 7); g.fill(); // stern windows
        // bowsprit
        g.strokeStyle = '#6a3a14'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(215, -60); g.lineTo(290, -110); g.stroke();
        // masts, yards and billowing striped sails
        const mast = (x, h) => { g.strokeStyle = '#5a3010'; g.lineWidth = 11; g.beginPath(); g.moveTo(x, -30); g.lineTo(x, -30 - h); g.stroke(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 5, -30); g.lineTo(x - 5, -30 - h); g.stroke(); };
        const sail = (x, top, w, h) => { const puff = 18 + Math.sin(t * 2 + x) * 4; g.beginPath(); g.moveTo(x - w / 2, top); g.lineTo(x + w / 2, top); g.quadraticCurveTo(x + w / 2 + puff, top + h / 2, x + w / 2 - 4, top + h); g.lineTo(x - w / 2 + 4, top + h); g.quadraticCurveTo(x - w / 2 + puff, top + h / 2, x - w / 2, top); g.closePath();
          g.save(); g.clip(); g.fillStyle = '#fbf4e0'; g.fillRect(x - w, top - 10, w * 2, h + 20); g.fillStyle = '#e83a3a'; for (let k = 0; k < 3; k++) g.fillRect(x - w / 2 - 20 + k * w / 3 + w / 9, top - 10, w / 9, h + 20); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x + w / 6, top - 10, w, h + 20); g.restore(); ol(g, 4, INK);
          g.strokeStyle = '#5a3010'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - w / 2 - 10, top); g.lineTo(x + w / 2 + 10, top); g.stroke(); };
        // rigging
        g.strokeStyle = 'rgba(42,22,8,0.6)'; g.lineWidth = 2; for (const [x0, y0, x1, y1] of [[-140, -70, -40, -300], [190, -40, 60, -260], [-40, -300, 60, -260], [290, -110, 60, -260]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
        mast(-40, 280); mast(60, 240); sail(-40, -280, 130, 100); sail(-40, -168, 160, 110); sail(60, -236, 110, 86); sail(60, -140, 140, 96);
        // jolly roger
        const wv = Math.sin(t * 4) * 6; g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(-40, -330); g.quadraticCurveTo(0, -330 + wv, 34, -326); g.lineTo(34, -292); g.quadraticCurveTo(0, -296 + wv, -40, -296); g.closePath(); g.fill(); ol(g, 3, INK);
        g.fillStyle = '#fff'; g.beginPath(); g.arc(-4, -314, 8, 0, 7); g.fill(); g.fillRect(-9, -308, 10, 4); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(-18, -302); g.lineTo(10, -320); g.moveTo(-18, -320); g.lineTo(10, -302); g.stroke(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(-7, -315, 2, 0, 7); g.arc(-1, -315, 2, 0, 7); g.fill();
        // crow's nest
        g.fillStyle = '#7a4a1a'; MGH.rr(g, -60, -306, 40, 16, 4); g.fill(); ol(g, 3, INK);
        // the deck cannon swings toward the aimed side
        g.save(); g.translate(150, -40); g.rotate(-0.25 + Math.sin(SIDEA[P.aim]) * 0.15); g.fillStyle = '#3a3a44'; MGH.rr(g, 0, -10, 64, 20, 9); g.fill(); ol(g, 3, '#14141a'); g.fillStyle = '#5a5a66'; g.fillRect(4, -7, 50, 4); g.restore();
        g.fillStyle = '#6a3a14'; g.beginPath(); g.arc(150, -34, 12, 0, 7); g.fill(); ol(g, 3, INK);
        if (P.boom > 0) { MGH.glow(g, 225, -55, 90 * P.boom, 'rgba(255,210,100,0.85)'); for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(230,230,230,${0.7 * P.boom})`; g.beginPath(); g.arc(230 + k * 22, -60 - k * 9, 18 + k * 7, 0, 7); g.fill(); } }
        g.restore();
        // bow wave and sparkles on the water
        g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5; g.lineCap = 'round'; for (let k = 0; k < 4; k++) { const x = -60 + k * 110 + Math.sin(t * 2 + k) * 8; g.beginPath(); g.arc(x, 66 + bob * 0.3, 22, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(90, 52 + bob, 200, 14, 0, 0, 7); g.fill(); // waterline
        g.restore(); },
      under(g, G, t) { const P = G.pirate;
        if (P.tide) BD.BRANCHES.forEach(B => !B.off && B.ids.forEach(id => { const s = BD.spaces[id]; g.fillStyle = 'rgba(40,140,220,0.6)'; g.beginPath(); g.ellipse(s.x, s.y, 90, 60, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 4; g.beginPath(); g.arc(s.x + Math.sin(t * 2 + id) * 10, s.y - 10, 30, 3.6, 5.8); g.stroke(); }));
        const k = P.aim; for (const s of side(k)) { g.strokeStyle = `rgba(255,40,40,${0.5 + 0.3 * Math.sin(t * 5)})`; g.lineWidth = 6; g.setLineDash([12, 10]); g.beginPath(); g.arc(s.x, s.y, 66, 0, 7); g.stroke(); g.setLineDash([]); } },
    },
    clock: {
      name: 'Clocktower Night', icon: '🕰️', blurb: 'The clock hand lights up a new side every round (triple payouts) — and the Midnight Chime flips blue and red!',
      theme: { key: 'clock', title: 'CLOCKTOWER NIGHT', ring: '#1a1a4a', inner: '#d8a020', bg: ['#e8e0ff', '#8a7ae8', '#1a1450'], ray: ['rgba(255,255,255,0.12)', 'rgba(255,220,120,0.08)'], bub: ['#ffe8a0', '#a8a0ff', '#ffffff', '#d8c0ff', '#ffd060'], star: '#fff6c0', logo: ['#fff6c0', '#ffd060', '#c8901a'] },
      setup(G) { G.clock = { side: R.int(0, 3), ang: 0, flip: false }; G.clock.ang = SIDEA[G.clock.side]; },
      async roundEnd(G) {
        const C = G.clock; C.side = (C.side + 1) % 4; Sfx.tone(880, 0.3, 'sine', 0.05);
        const chime = (G.round + 1) % 4 === 0; C.flip = chime;
        await say(`🕰️ Tick… the hand points at ${Board.area(C.side)}!`, 'Blue spaces there pay TRIPLE next round.', 1700);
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
  Board.printTheme = function (G) { const M = G && G.map && MAPS[G.map]; return M ? Object.assign({}, Board.printDefault, M.theme, { centre: M.centre, under: M.under, over: M.over, top: M.top, props: M.props, guardSpot: M.guardSpot }) : null; };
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
