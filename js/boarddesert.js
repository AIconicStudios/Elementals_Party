'use strict';
// 🏜️ MIRAGE HIGHWAY — a desert board built around one long highway loop, with dune trails cutting inside it.
//  • THE HIGHWAY: a real road (asphalt, yellow centre line). 👍 Hitchhike spaces: pay 3 coins and the road train
//    carries you along the highway to the next Hitchhike space.
//  • ⛽ GAS STATION: fill up — your next roll gets +3.
//  • 🌴 OASIS: every round each oasis is secretly real (+8 coins) or a MIRAGE (it shimmers away and your next roll is 1–3).
//    They look the same until you land.
//  • 🗿 SPHINX: answer the Sphinx's riddle — right +10, wrong −3.
//  • 🦂 SCORPION: a sting makes you drop 4 coins, which stay buried in the sand there. Anyone who walks over the
//    spot digs them up.
//  • SHIFTING DUNES: every round the wind buries one dune trail (its entrance is closed) and uncovers the last one.
//  • 🌪️ SANDSTORM (every 3rd round): announced a round ahead with the wind's direction. Everyone is blown 3 spaces
//    with the wind, and the storm uncovers 3 piles of buried coins.
//  • Board item: 🫗 Canteen — mirages and sandstorms can't touch you for 3 rounds.
(() => {
  const CX = 1400, CY = 825, A0 = -Math.PI * 3 / 4, TAU = Math.PI * 2;
  const say = (t, s, ms = 2000) => Board.banner(t, s, ms);
  const S = id => BD.spaces[id];
  const ol = (g, w, c = '#3a2210') => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); };
  Object.assign(BD.SPACE, {
    hitch: { name: 'Hitchhike', col: '#ffcf3a', dark: '#8a6a10', icon: '👍', desc: 'Desert: pay 3 coins and the road train carries you to the next Hitchhike space.' },
    gas: { name: 'Gas Station', col: '#ff6a4a', dark: '#8a2a1a', icon: '⛽', desc: 'Desert: fill up — your next roll gets +3.' },
    oasis: { name: 'Oasis?', col: '#3ad0c0', dark: '#1a6a64', icon: '🌴', desc: 'Desert: a real oasis pays 8 coins… but some are MIRAGES (next roll only 1–3). They change every round.' },
    sphinx: { name: 'Sphinx Riddle', col: '#e8c070', dark: '#7a5a20', icon: '🗿', desc: 'Desert: answer the Sphinx\'s riddle — right +10, wrong −3.' },
    scorp: { name: 'Scorpion', col: '#c85a3a', dark: '#5a2010', icon: '🦂', desc: 'Desert: a sting! You drop 4 coins into the sand here — anyone walking over the spot digs them up.' },
  });
  BD.ITEMS.canteen = { name: 'Canteen', icon: '🫗', price: 8, kind: 'play', map: 'desert', desc: 'Desert: mirages and sandstorms can\'t touch you for 3 rounds.' };
  const AREAS = [['🐪', 'Camel Camp'], ['🌵', 'Cactus Canyon'], ['⛽', 'Dusty Diner'], ['🦂', 'Scorpion Pass']];
  const PATHS = [['🏜️', 'Red Dune'], ['🏜️', 'Golden Dune'], ['🏜️', 'Wind Dune'], ['🏜️', 'Bone Dune']];
  if (BD.AREAS) BD.AREAS.desert = AREAS;

  // ---------------------------------------------------------------- layout: a squarish highway loop with long straights
  const loopA = i => A0 + i * TAU / 40;
  const sq = (a, n) => { const c = Math.cos(a), s = Math.sin(a); return { x: Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y: Math.sign(s) * Math.pow(Math.abs(s), 2 / n) }; };
  const P = (a, k, n = 3.2) => { const q = sq(a, n); return { x: CX + q.x * 1150 * k, y: CY + q.y * 650 * k }; };
  function geometry() {
    for (let i = 0; i < 40; i++) { const a = loopA(i), p = P(a, 1 + 0.025 * Math.sin(a * 6)); S(i).x = p.x; S(i).y = p.y; }
    BD.BRANCHES.forEach((B, k) => { const a1 = loopA(k * 10 + 2), a2 = loopA(k * 10 + 8);
      B.ids.forEach((id, q) => { const f = (q + 1) / 6, a = a1 + (a2 - a1) * f + (q % 2 ? 0.045 : -0.045), p = P(a, 1 - 0.4 * Math.sin(Math.PI * f), 2.4); S(id).x = p.x; S(id).y = p.y; });
      const m = S(B.ids[2]); B.ctrl = { x: m.x, y: m.y }; });
    BD.HOLDS.forEach((h, k) => { const p = P(loopA(k * 10), 1.28); h.x = Math.max(170, Math.min(2630, p.x)); h.y = Math.max(150, Math.min(1500, p.y)); });
  }
  const bag = o => R.shuffle(Object.entries(o).flatMap(([k, n]) => Array(n).fill(k)));
  function types() {
    const slots = BD.spaces.filter(s => s.i < 40 && s.type !== 'gate' && s.type !== 'bank');
    // one Hitchhike space on every side of the highway, the rest shuffled in
    const hitchAt = [7, 17, 27, 37], rest = slots.filter(s => !hitchAt.includes(s.i)), loop = bag({ blue: 9, red: 5, item: 2, ankarS: 1, gas: 3, oasis: 3, sphinx: 2, scorp: 3 });
    const ev = t => !['blue', 'red'].includes(t);
    for (let n = 0; n < 60; n++) { let ok = true; for (let k = 0; k < rest.length - 1 && ok; k++) if (ev(loop[k]) && ev(loop[k + 1]) && loop[k] === loop[k + 1]) ok = false; if (ok) break; R.shuffle(loop); }
    rest.forEach((s, k) => { s.type = loop[k] || 'blue'; }); hitchAt.forEach(id => { S(id).type = 'hitch'; });
    const br = bag({ oasis: 5, scorp: 3, sphinx: 3, blue: 6, red: 3 }); BD.BRANCHES.forEach((B, k) => B.ids.forEach((id, q) => { S(id).type = br[k * 5 + q] || 'blue'; }));
  }
  // the buried dune trail: its entrance at the fork is closed
  const dunes = G => BD.BRANCHES.forEach((B, k) => { S(B.a).nx = k === G.desert.buried ? [(B.a + 1) % 40] : [(B.a + 1) % 40, B.ids[0]]; });
  const back = pos => { const s = S(pos); if (s.branch !== undefined) { const B = BD.BRANCHES[s.branch], k = B.ids.indexOf(pos); return k > 0 ? B.ids[k - 1] : B.a; } return (pos + 39) % 40; };
  const safe = (G, p) => p.canteen > 0 && p.canteen >= G.round;
  function oases(G) { G.desert.real = {}; BD.spaces.forEach(s => { if (s.type === 'oasis') G.desert.real[s.i] = Math.random() < 0.55; }); }
  const stormSoon = G => (G.round + 1) % 3 === 0;

  // ---------------------------------------------------------------- the Sphinx's riddles
  const WORD = [
    ['What gets wetter the more it dries?', 'A towel', ['A sponge', 'The sun']],
    ['What has keys but opens no locks?', 'A piano', ['A jailer', 'A map']],
    ['What can you catch but never throw?', 'A cold', ['A ball', 'A fish']],
    ['What has an eye but cannot see?', 'A needle', ['A storm', 'A potato']],
    ['The more you take, the more you leave behind. What are they?', 'Footsteps', ['Coins', 'Photos']],
    ['What has hands but cannot clap?', 'A clock', ['A glove', 'A statue']],
    ['What goes up but never comes down?', 'Your age', ['A balloon', 'Smoke']],
    ['What has a neck but no head?', 'A bottle', ['A snake', 'A scarf']],
    ['What runs but never walks?', 'A river', ['A clock', 'A camel']],
    ['What is full of holes but still holds water?', 'A sponge', ['A net', 'A sieve']],
  ];
  function riddle() {
    const r = Math.random();
    if (r < 0.5) { const [q, a, w] = R.pick(WORD); return { q, ans: a, opts: R.shuffle([a, ...w]) }; }
    let q, a;
    if (r < 0.65) { const s = R.int(1, 6), d = R.int(2, 7); q = `${s}, ${s + d}, ${s + 2 * d}, ${s + 3 * d}, … what comes next?`; a = s + 4 * d; }
    else if (r < 0.8) { const s = R.int(1, 4); q = `${s}, ${s * 2}, ${s * 4}, ${s * 8}, … what comes next?`; a = s * 16; }
    else { const c = R.int(3, 7), j = R.int(2, 6); q = `${c} camels each carry ${j} water jars. How many jars in all?`; a = c * j; }
    const w = new Set(); while (w.size < 2) { const x = a + R.pick([-3, -2, -1, 1, 2, 4, 5]); if (x > 0 && x !== a) w.add(x); }
    return { q, ans: String(a), opts: R.shuffle([String(a), ...[...w].map(String)]) };
  }

  // ---------------------------------------------------------------- the map
  const MAP = {
    name: 'Mirage Highway', icon: '🏜️', blurb: 'Hitch rides on the road train, find a REAL oasis, answer the Sphinx — and brace for the sandstorm!',
    theme: { key: 'desert', title: 'MIRAGE HIGHWAY', ring: '#3c3a40', inner: '#d8a860', bg: ['#fff0c8', '#f0b060', '#b85a2a'], ray: ['rgba(255,250,220,0.18)', 'rgba(180,90,30,0.12)'], bub: ['#e8c070', '#d89a50', '#ffe0a0', '#c87a3a', '#fff6c0'], star: '#fff6a0', logo: '#ffe8a0' },
    props: [],
    guardSpot(f) { const B = BD.BRANCHES[f], A = S(B.a), Z = S(B.ids[0]); return { x: (A.x + Z.x) / 2 + (Z.y - A.y) * 0.6, y: (A.y + Z.y) / 2 - (Z.x - A.x) * 0.6 }; },
    setup(G) {
      geometry(); types();
      G.desert = { buried: R.int(0, 3), wind: R.pick([1, -1]), piles: {}, real: {}, storm: 0, ride: -1, gust: 0 };
      oases(G); dunes(G);
      G.guard = [null, null, null, null]; G.guard[R.int(0, 3)] = 'collector';
      BoardArt._props = null;
    },
    async roundEnd(G) {
      const D = G.desert;
      if (stormSoon(G)) {
        D.storm = 2.4; MGH.shake && MGH.shake(8); Sfx.noise(1.6, 500, 0.12, 'bandpass'); Board.cam.target = { x: CX, y: CY };
        const hit = G.players.filter(p => !safe(G, p)), dir = D.wind;
        await say('🌪️ SANDSTORM!', `The wind howls ${dir > 0 ? 'FORWARD' : 'BACKWARD'} — everyone is blown 3 spaces${G.players.some(p => safe(G, p)) ? ' (canteens keep their owners steady)' : ''}!`, 2400);
        for (const p of hit) { for (let k = 0; k < 3; k++) p.pos = dir > 0 ? S(p.pos).nx[0] : back(p.pos); Board.snap(p.i); }
        const spots = R.shuffle(BD.spaces.filter(s => !s.hidden && !['gate', 'bank'].includes(s.type) && !G.players.some(p => p.pos === s.i)).map(s => s.i)).slice(0, 3);
        spots.forEach(id => { D.piles[id] = (D.piles[id] || 0) + 3; });
        await say('✨ The storm blows the sand away…', 'Three piles of buried coins are uncovered — walk over one to dig it up!', 1800);
        D.wind = R.pick([1, -1]); Board.cam.target = null;
      }
      // the dunes shift: a new trail is buried, the old one opens again
      const was = D.buried; D.buried = (D.buried + 1 + R.int(0, 2)) % 4; if (D.buried === was) D.buried = (was + 1) % 4; dunes(G); D.gust = 1.4; Sfx.whoosh();
      await say('🏜️ The dunes shift!', `${PATHS[D.buried][1]} is buried in sand · ${PATHS[was][1]} is open again.`, 1800);
      oases(G);
    },
    remap() { return null; },
    async preLand(G, i, s) {
      const p = G.P(i), D = G.desert;
      if (s.type === 'hitch') {
        let to = s.i, path = []; for (let k = 0; k < 40; k++) { to = S(to).nx[0]; path.push(to); if (S(to).type === 'hitch' && to < 40) break; }
        const target = G.starBank * 10 + 5, good = BD.dist(to, target) < BD.dist(s.i, target);
        if (G.wallet(i) < 3) { if (p.human) await say('👍 Hitchhike', 'You need 3 coins for a ride.', 1100); return; }
        const v = await Board.ask(i, `👍 Hitch a ride on the road train? (${path.length} spaces, 3🪙)`, [{ label: `🚚 Ride ${path.length} spaces (3🪙)`, value: 1 }, { label: 'Stay here', value: 0 }], () => (good ? 1 : 0));
        if (!v) return;
        G.pay(i, 3); Sfx.tone(180, 0.4, 'sawtooth', 0.05); D.ride = i; await say('🚚 HONK HONK!', `The road train picks up ${p.name}!`, 900);
        for (const id of path) { p.pos = id; await Board.hop(i); }
        D.ride = -1; return;
      }
      if (s.type === 'gas') { p.fuel = 3; Sfx.tone(400, 0.2, 'square', 0.04, 200); await say('⛽ Filled up!', `${p.name}'s next roll gets +3.`, 1300); }
      if (s.type === 'oasis') {
        if (D.real[s.i]) { G.gain(i, 8); Sfx.coin(); Board.confetti && Board.confetti(s.x, s.y - 60, 24); await say('🌴 A REAL oasis!', `Cool water and shade — ${p.name} finds 8 coins.`, 1500); }
        else if (safe(G, p)) await say('🫗 A mirage…', `…but ${p.name}'s canteen keeps them going.`, 1300);
        else { p.curse = true; Sfx.bad(); await say('🌫️ It was a MIRAGE!', `It shimmers away. ${p.name} is parched — next roll only 1–3.`, 1600); }
      }
      if (s.type === 'sphinx') {
        const R0 = riddle();
        const v = await Board.ask(i, `🗿 The Sphinx asks: ${R0.q}`, R0.opts.map(o => ({ label: o, value: o })), () => (Math.random() < 0.6 ? R0.ans : R.pick(R0.opts)));
        if (v === R0.ans) { G.gain(i, 10); Sfx.star(); await say('🗿 "Correct."', `The Sphinx rewards ${p.name} with 10 coins.`, 1500); }
        else { G.gain(i, -3); Sfx.bad(); await say('🗿 "Wrong."', `The answer was ${R0.ans}. The Sphinx keeps 3 of ${p.name}'s coins.`, 1700); }
      }
      if (s.type === 'scorp') { const n = Math.min(4, p.coins); p.coins -= n; if (n) D.piles[s.i] = (D.piles[s.i] || 0) + n; MGH.shake && MGH.shake(4); Sfx.bad(); await say('🦂 OUCH! A sting!', n ? `${p.name} drops ${n} coins into the sand here…` : `${p.name} has no coins to drop.`, 1500); }
    },
    onHop(G, i) { const D = G.desert, p = G.P(i), n = D.piles[p.pos]; if (n) { delete D.piles[p.pos]; G.gain(i, n); Board.float && Board.float(i, `⛏️ +${n}`, '#ffe680'); Sfx.coin(); } },
    centre(g, G, t, cx, cy) {
      g.save(); g.translate(cx, cy + 60);
      // heat haze sun behind the pyramids
      MGH.glow(g, 120, -300, 260, 'rgba(255,230,150,0.55)'); g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(120, -300, 80, 0, 7); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(20, 140, 380, 60, 0, 0, 7); g.fill();
      // three pyramids, lit from the right
      const pyr = (x, base, h) => { g.fillStyle = '#e8b868'; g.beginPath(); g.moveTo(x - base, 120); g.lineTo(x, 120 - h); g.lineTo(x + base * 0.25, 120); g.closePath(); g.fill();
        g.fillStyle = '#b8803a'; g.beginPath(); g.moveTo(x + base * 0.25, 120); g.lineTo(x, 120 - h); g.lineTo(x + base, 120); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(90,50,20,0.25)'; g.lineWidth = 2; for (let k = 1; k < 8; k++) { const y = 120 - h * k / 8, w = base * (1 - k / 8); g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.stroke(); }
        g.beginPath(); g.moveTo(x - base, 120); g.lineTo(x, 120 - h); g.lineTo(x + base, 120); ol(g, 5); g.fillStyle = '#ffe080'; g.beginPath(); g.moveTo(x - 14, 134 - h); g.lineTo(x, 120 - h); g.lineTo(x + 14, 134 - h); g.fill(); };
      pyr(-190, 150, 230); pyr(170, 130, 190); pyr(-10, 230, 340);
      // the Sphinx resting in front
      g.save(); g.translate(-40, 120);
      g.fillStyle = '#d8a858'; g.beginPath(); g.moveTo(-170, 0); g.lineTo(-160, -50); g.quadraticCurveTo(-60, -70, 30, -60); g.lineTo(40, 0); g.closePath(); g.fill(); ol(g, 4);
      g.fillStyle = '#c89848'; g.fillRect(30, -24, 90, 24); g.beginPath(); g.rect(30, -24, 90, 24); ol(g, 3);
      g.fillStyle = '#e0b060'; g.beginPath(); g.moveTo(10, -60); g.lineTo(70, -60); g.lineTo(80, -130); g.lineTo(40, -150); g.lineTo(0, -130); g.closePath(); g.fill(); ol(g, 4);
      g.fillStyle = '#3a6ab8'; for (let k = 0; k < 4; k++) { g.fillRect(4 + k * 2, -128 + k * 16, 8, 8); g.fillRect(68 - k * 2, -128 + k * 16, 8, 8); }
      g.fillStyle = '#e8c070'; g.beginPath(); g.ellipse(40, -112, 22, 28, 0, 0, 7); g.fill(); ol(g, 3);
      g.fillStyle = '#3a2210'; g.fillRect(30, -118, 6, 4); g.fillRect(44, -118, 6, 4); g.fillRect(36, -98, 10, 3);
      g.restore();
      // dunes in front, palms of a small oasis to the right
      g.fillStyle = '#f0c878'; g.beginPath(); g.moveTo(-380, 160); g.quadraticCurveTo(-200, 90, 0, 150); g.quadraticCurveTo(200, 100, 380, 160); g.lineTo(380, 190); g.lineTo(-380, 190); g.closePath(); g.fill();
      const ow = g.createRadialGradient(300, 150, 4, 300, 150, 70); ow.addColorStop(0, '#8af0ff'); ow.addColorStop(1, '#2aa8c8'); g.fillStyle = ow; g.beginPath(); g.ellipse(300, 150, 70, 18, 0, 0, 7); g.fill();
      for (const [x, s] of [[270, 0.8], [330, 1]]) { g.save(); g.translate(x, 146); g.scale(s, s); g.strokeStyle = '#7a4a20'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(14, -60, 4, -120); g.stroke(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55; g.fillStyle = k % 2 ? '#3a9a3a' : '#2a7a2a'; g.beginPath(); g.moveTo(4, -120); g.quadraticCurveTo(4 + Math.cos(a) * 50, -120 + Math.sin(a) * 50 - 14, 4 + Math.cos(a) * 80, -120 + Math.sin(a) * 80 + 20); g.quadraticCurveTo(4 + Math.cos(a) * 40, -120 + Math.sin(a) * 40, 4, -120); g.fill(); } g.restore(); }
      // shimmering heat lines
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3; for (let k = 0; k < 5; k++) { const y = -40 - k * 50; g.beginPath(); for (let x = -300; x <= 300; x += 20) g.lineTo(x, y + Math.sin(x * 0.03 + t * 3 + k) * 5); g.stroke(); }
      g.restore();
    },
    under(g, G, t) {
      const D = G.desert;
      // the highway: asphalt, white edges and a dashed yellow centre line
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      const road = (w, c, dash) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.moveTo(S(0).x, S(0).y); for (let i = 1; i <= 40; i++) g.lineTo(S(i % 40).x, S(i % 40).y); g.closePath(); g.stroke(); };
      road(96, '#2a2a30'); road(86, '#4a4a52'); road(78, '#3c3c44'); g.lineDashOffset = 0; road(4, '#ffd23a', [30, 26]); g.setLineDash([]);
      // the dune trails: soft sand with footprints
      BD.BRANCHES.forEach((B, k) => { const pts = [S(B.a), ...B.ids.map(S), S(B.b)], buried = k === D.buried;
        g.strokeStyle = buried ? '#e8c890' : '#e8c080'; g.lineWidth = 58; g.beginPath(); pts.forEach((p, q) => (q ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
        g.strokeStyle = buried ? '#f4dca8' : '#f4d498'; g.lineWidth = 40; g.stroke();
        g.fillStyle = 'rgba(140,90,40,0.35)'; for (let q = 0; q < pts.length - 1; q++) { const a = pts[q], b = pts[q + 1], n = 4, ang = Math.atan2(b.y - a.y, b.x - a.x); for (let m = 1; m < n; m++) { const x = a.x + (b.x - a.x) * m / n, y = a.y + (b.y - a.y) * m / n, o = m % 2 ? 7 : -7; g.save(); g.translate(x - Math.sin(ang) * o, y + Math.cos(ang) * o); g.rotate(ang); g.beginPath(); g.ellipse(0, 0, 6, 3.5, 0, 0, 7); g.fill(); g.restore(); } } });
      g.restore();
      // buried coin piles glitter in the sand
      for (const [id, n] of Object.entries(D.piles)) { const s = S(id); if (!s) continue; g.save(); MGH.glow(g, s.x, s.y + 10, 80, 'rgba(255,220,80,0.45)'); g.fillStyle = '#d8a850'; g.beginPath(); g.ellipse(s.x, s.y + 38, 54, 16, 0, 0, 7); g.fill(); g.restore(); }
      // the sandstorm warning: wind arrows sweep the whole board the round before
      if (stormSoon(G)) { const d = D.wind; g.save(); g.globalAlpha = 0.55 + 0.25 * Math.sin(t * 4); g.fillStyle = '#ffffff'; g.strokeStyle = '#8a4a1a'; g.lineWidth = 4;
        for (let i = 0; i < 40; i += 3) { const a = S(i), b = S((i + (d > 0 ? 1 : 39)) % 40), ang = Math.atan2(b.y - a.y, b.x - a.x), dx = a.x - CX, dy = a.y - CY, l = Math.hypot(dx, dy) || 1; g.save(); g.translate(a.x + dx / l * 92, a.y + dy / l * 92); g.rotate(ang); g.beginPath(); g.moveTo(-22, -14); g.lineTo(18, 0); g.lineTo(-22, 14); g.lineTo(-12, 0); g.closePath(); g.fill(); g.stroke(); g.restore(); }
        g.restore(); }
    },
    over(g, G, t) {
      const D = G.desert;
      // oases all shimmer the same, so you can't tell which are mirages
      BD.spaces.forEach(s => { if (s.type !== 'oasis' || s.hidden) return; g.save(); g.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3 + s.i); g.strokeStyle = '#bff8ff'; g.lineWidth = 3; for (let k = 0; k < 2; k++) { g.beginPath(); for (let x = -40; x <= 40; x += 8) g.lineTo(s.x + x, s.y - 66 - k * 10 + Math.sin(x * 0.2 + t * 5 + k) * 3); g.stroke(); } g.restore(); });
      // buried coin sparkles
      for (const [id, n] of Object.entries(D.piles)) { const s = S(id); if (!s) continue; for (let k = 0; k < 3; k++) { const a = t * 2 + k * 2.1, x = s.x + Math.cos(a) * 44, y = s.y + 30 + Math.sin(a) * 12; MGH.star && MGH.star(g, x, y, 8 + 3 * Math.sin(t * 6 + k), '#fff6a0'); } g.save(); g.font = '900 22px Arial'; g.textAlign = 'center'; g.fillStyle = '#5a3a10'; g.fillText(`⛏️ ${n}🪙`, s.x, s.y + 78); g.restore(); }
    },
    top(g, G, t) {
      const D = G.desert;
      // the buried trail: sand heaped over its entrance with a sign
      const B = BD.BRANCHES[D.buried], A = S(B.a), Z = S(B.ids[0]), mx = (A.x + Z.x) / 2, my = (A.y + Z.y) / 2;
      g.save(); g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(mx + 6, my + 20, 96, 28, 0, 0, 7); g.fill();
      const dg = g.createLinearGradient(mx, my - 60, mx, my + 20); dg.addColorStop(0, '#fbe2a8'); dg.addColorStop(1, '#d8a860'); g.fillStyle = dg; g.beginPath(); g.moveTo(mx - 100, my + 18); g.quadraticCurveTo(mx - 40, my - 70, mx + 10, my - 40); g.quadraticCurveTo(mx + 60, my - 70, mx + 100, my + 18); g.closePath(); g.fill(); ol(g, 4, '#9a6a2a');
      g.fillStyle = '#7a4a20'; g.fillRect(mx - 4, my - 120, 8, 70); g.fillStyle = '#ffcf3a'; MGH.rr(g, mx - 80, my - 150, 160, 40, 8); g.fill(); g.strokeStyle = '#3a2210'; g.lineWidth = 3; MGH.rr(g, mx - 80, my - 150, 160, 40, 8); g.stroke();
      g.font = '900 20px Arial'; g.textAlign = 'center'; g.fillStyle = '#3a2210'; g.fillText('🚧 BURIED', mx, my - 122); g.restore();
      // the road train carrying a hitchhiker
      if (D.ride >= 0 && Board.tok[D.ride]) { const T = Board.tok[D.ride]; g.save(); g.translate(T.x, T.y + 6);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, 30, 120, 16, 0, 0, 7); g.fill();
        g.fillStyle = '#c8302a'; MGH.rr(g, 20, -50, 80, 70, 10); g.fill(); g.fillStyle = '#9adcff'; MGH.rr(g, 54, -40, 38, 26, 5); g.fill();
        g.fillStyle = '#e8e8f0'; MGH.rr(g, -110, -60, 128, 80, 6); g.fill(); g.strokeStyle = '#3a3a44'; g.lineWidth = 4; MGH.rr(g, -110, -60, 128, 80, 6); g.stroke(); MGH.rr(g, 20, -50, 80, 70, 10); g.stroke();
        g.fillStyle = '#222'; for (const x of [-86, -40, 44, 82]) { g.beginPath(); g.arc(x, 24, 14, 0, 7); g.fill(); }
        g.fillStyle = '#ffe680'; g.beginPath(); g.arc(98, 6, 7, 0, 7); g.fill(); g.restore(); }
      // gusts of sand when the dunes shift, a storm when it blows
      if (D.gust > 0) { D.gust = Math.max(0, D.gust - 1 / 60); g.save(); g.globalAlpha = Math.min(1, D.gust); g.strokeStyle = 'rgba(240,210,150,0.8)'; g.lineWidth = 8; g.lineCap = 'round'; for (let k = 0; k < 14; k++) { const y = 200 + k * 100, x = ((t * 900 + k * 330) % 3400) - 300; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 120, y - 30, x + 260, y); g.stroke(); } g.restore(); }
      if (D.storm > 0) { D.storm = Math.max(0, D.storm - 1 / 60); g.save(); g.globalAlpha = Math.min(0.75, D.storm * 0.4); g.fillStyle = '#d8a060'; g.fillRect(-400, -400, 3600, 2500); g.globalAlpha = Math.min(1, D.storm); g.strokeStyle = 'rgba(255,230,180,0.8)'; g.lineWidth = 6;
        for (let k = 0; k < 40; k++) { const y = (k * 61) % 1700, x = ((t * 1400 * D.wind + k * 271) % 3400 + 3400) % 3400 - 300; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 160 * D.wind, y + 10); g.stroke(); } g.restore(); }
    },
  };
  BD.MAPS.desert = MAP;

  // ---------------------------------------------------------------- scenery: a sunset sky, mesas and a sandy floor
  MAP.theme.paint = function (g) {
    const W = 1280, H = 720, sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#ff9a5a'); sky.addColorStop(0.35, '#ffc878'); sky.addColorStop(0.6, '#f4d8a0'); sky.addColorStop(1, '#e0a860'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    MGH.glow(g, 980, 150, 260, 'rgba(255,240,180,0.6)'); g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(980, 150, 70, 0, 7); g.fill();
    const mesa = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    mesa([[0, 330], [60, 330], [80, 250], [230, 250], [250, 330], [420, 330], [440, 280], [520, 280], [540, 330], [W, 330], [W, H], [0, H]], 'rgba(170,80,50,0.55)');
    mesa([[0, 400], [150, 400], [170, 340], [330, 340], [350, 400], [760, 400], [790, 320], [980, 320], [1010, 400], [W, 400], [W, H], [0, H]], 'rgba(150,70,40,0.6)');
    for (let k = 0; k < 4; k++) { const y = 430 + k * 70; g.fillStyle = ['#e8b070', '#f0c080', '#e8b878', '#f4cc90'][k]; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 40) g.lineTo(x, y + Math.sin(x * 0.006 + k * 1.7) * 26); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill(); }
    const v = g.createRadialGradient(640, 360, 300, 640, 360, 820); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(90,30,0,0.35)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  };
  const rng = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let cache = null;
  const build = () => { const r = rng(11), near = (x, y, d) => BD.spaces.some(s => !s.hidden && Math.hypot(s.x - x, s.y - y) < d) || BD.HOLDS.some(h => Math.hypot(h.x - x, h.y - y) < 150);
    const out = { ripple: [], cactus: [], rock: [], skull: [] }; for (let k = 0; k < 70; k++) out.ripple.push([r() * 2800, r() * 1650, 80 + r() * 160]);
    let n = 0; while (n < 900 && (out.cactus.length < 34 || out.rock.length < 26 || out.skull.length < 6)) { n++; const x = 60 + r() * 2680, y = 60 + r() * 1530; if (Math.hypot((x - CX) / 1.3, y - CY - 40) < 380) continue; if (near(x, y, 110)) continue;
      const q = r(); if (q < 0.45 && out.cactus.length < 34) out.cactus.push([x, y, 0.7 + r() * 0.6, r()]); else if (q < 0.85 && out.rock.length < 26) out.rock.push([x, y, 18 + r() * 26]); else if (out.skull.length < 6) out.skull.push([x, y]); }
    return out; };
  MAP.theme.ground = function (g, G, t) {
    if (!cache || cache.map !== G) { cache = build(); cache.map = G; }
    g.fillStyle = '#f0cc8a'; g.fillRect(-300, -300, 3400, 2300);
    g.strokeStyle = 'rgba(180,120,60,0.22)'; g.lineWidth = 4; for (const [x, y, w] of cache.ripple) { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - 16, x + w, y); g.stroke(); }
    for (const [x, y, rr] of cache.rock) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(x + 6, y + rr * 0.5, rr * 1.1, rr * 0.35, 0, 0, 7); g.fill(); const gr = g.createLinearGradient(x, y - rr, x, y + rr); gr.addColorStop(0, '#d0805a'); gr.addColorStop(1, '#7a3a20'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rr, rr * 0.7, 0, 0, 7); g.fill(); }
    for (const [x, y] of cache.skull) { g.fillStyle = '#fff8e8'; g.beginPath(); g.ellipse(x, y, 20, 16, 0, 0, 7); g.fill(); g.fillStyle = '#5a3a20'; g.beginPath(); g.arc(x - 7, y - 2, 4, 0, 7); g.arc(x + 7, y - 2, 4, 0, 7); g.fill(); g.strokeStyle = '#fff8e8'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 14, y - 10); g.quadraticCurveTo(x - 34, y - 26, x - 30, y - 40); g.moveTo(x + 14, y - 10); g.quadraticCurveTo(x + 34, y - 26, x + 30, y - 40); g.stroke(); }
    for (const [x, y, s, v] of cache.cactus) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(8, 4, 34, 9, 0, 0, 7); g.fill();
      g.fillStyle = '#4a9a4a'; g.strokeStyle = '#2a5a2a'; g.lineWidth = 3; const arm = (x0, y0, dir) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dir * 26, y0); g.lineTo(x0 + dir * 26, y0 - 34); g.lineWidth = 14; g.strokeStyle = '#4a9a4a'; g.lineCap = 'round'; g.stroke(); };
      g.fillStyle = '#4a9a4a'; MGH.rr(g, -12, -90, 24, 92, 12); g.fill(); g.strokeStyle = '#2a5a2a'; g.lineWidth = 3; MGH.rr(g, -12, -90, 24, 92, 12); g.stroke(); arm(10, -40, 1); if (v > 0.4) arm(-10, -56, -1);
      if (v > 0.75) { g.fillStyle = '#ff6aa8'; g.beginPath(); g.arc(0, -92, 6, 0, 7); g.fill(); } g.restore(); }
    // tumbleweeds rolling across the sand
    for (let k = 0; k < 4; k++) { const x = ((t * 120 + k * 900) % 3200) - 200, y = 300 + k * 330 + Math.abs(Math.sin(t * 3 + k)) * -18, a = t * 4 + k; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#a8783a'; g.lineWidth = 3; for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(0, 0, 18 + q * 2, q, q + 2.4); g.stroke(); } g.restore(); }
  };

  // ---------------------------------------------------------------- engine hooks
  // gas: +3 on the next roll
  const P2 = BoardGame.prototype, roll0 = P2.roll;
  P2.roll = async function (i) { let v = await roll0.call(this, i); const p = this.P(i); if (v && p.fuel) { v += p.fuel; Board.float && Board.float(i, `⛽ +${p.fuel}`, '#ffb08a'); p.fuel = 0; } return v; };
  // the canteen
  const use0 = P2.useItem;
  P2.useItem = async function (i, id) { if (id === 'canteen') { const p = this.P(i), k = p.items.indexOf(id); if (k < 0) return; p.items.splice(k, 1); p.canteen = this.round + 2; Sfx.pop(); await say('🫗 Canteen full!', `${p.name} is safe from mirages and sandstorms for 3 rounds.`, 1600); return; } return use0.call(this, i, id); };
  const tp0 = BoardAI.turnPick.bind(BoardAI);
  BoardAI.turnPick = function (G, i) { const p = G.P(i); if (G.map === 'desert' && p.items.includes('canteen') && !safe(G, p) && stormSoon(G)) return 'canteen'; return tp0(G, i); };
  // area names, trail names and clean-up when another board starts
  const start0 = Board.start;
  Board.start = function (players, opts = {}) { BD.spaces.forEach(s => { delete s.fuel; }); const r = start0.call(this, players, opts); const G = this.game;
    if (G) G.players.forEach(p => { p.fuel = 0; p.canteen = 0; });
    if (G && G.map === 'desert') { BD.BRANCHES.forEach((B, k) => { B.icon = PATHS[k][0]; B.name = PATHS[k][1]; }); BD.BANK_NAMES = AREAS.map(a => `${a[1]} bank`); BD.AREA_SHORT = AREAS.map(a => `${a[0]} ${a[1]}`); }
    return r; };
  // forecasts and the guide
  const fc0 = Board.forecast;
  if (fc0) Board.forecast = G => { const f = fc0(G); if (G && G.map === 'desert') { const D = G.desert; if (stormSoon(G)) f.unshift(`🌪️ SANDSTORM at round end — everyone is blown 3 spaces ${D.wind > 0 ? 'FORWARD' : 'BACKWARD'}`); else if ((G.round + 2) % 3 === 0) f.push('🌪️ A sandstorm is brewing — it hits at the end of next round'); f.push(`🏜️ ${PATHS[D.buried][1]} is buried — the dunes shift again at round end`); const piles = Object.keys(D.piles).length; if (piles) f.push(`⛏️ ${piles} pile${piles > 1 ? 's' : ''} of buried coins — walk over one to dig it up`); } return f; };
  const gp0 = Board.guidePages;
  Board.guidePages = G => { const base = gp0(G); if (!G || G.map !== 'desert') return base; return [
    ['🏜️', 'Mirage Highway', 'A long desert highway loops round the pyramids. Four dune trails cut inside it.'],
    ['👍', 'Hitchhike', 'Land on a Hitchhike space and pay 3 coins: the road train carries you along the highway to the next Hitchhike space.'],
    ['🌴', 'Oasis or mirage?', 'Each round every oasis is secretly real (+8 coins) or a mirage (next roll only 1–3). They look the same until you land!'],
    ['⛽ 🗿 🦂', 'Gas, Sphinx, Scorpion', 'Gas Station: next roll +3. Sphinx: answer a riddle, +10 if right, −3 if wrong. Scorpion: you drop 4 coins in the sand — anyone walking over the spot digs them up.'],
    ['🏜️', 'Shifting dunes', 'Every round the wind buries one dune trail (its entrance is closed) and the last buried one opens again.'],
    ['🌪️', 'Sandstorm', 'Every 3rd round. Announced a round ahead with the wind\'s direction: everyone is blown 3 spaces forward or back, and 3 piles of buried coins are uncovered.'],
    ['🫗', 'Board item: Canteen', 'Only sold here — mirages and sandstorms can\'t touch you for 3 rounds.'],
  ].concat(base.slice(2)); };
})();
