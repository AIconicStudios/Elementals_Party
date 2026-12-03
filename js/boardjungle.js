'use strict';
// 🌿 LOST JUNGLE — a winding jungle trail around an ancient temple; the inner paths are rivers.
//  • VINE SWING: land on a vine and swing right across the jungle to the vine on the far side.
//  • QUICKSAND: you sink — pay 5 coins to be pulled out, or your next roll is only 1–3.
//  • FRUIT TREE: shake it — a banana (+5), a coconut on the head (−3) or a golden mango (an item).
//  • SNAKE: hisss — 3 of your coins slither over to whoever is in last place.
//  • RIVER RAPIDS: the current carries you 3 spaces on. CROCODILE: snap! lose an item (or 4 coins).
//  • STAMPEDE (every 3rd round): the elephants charge through one area, marked with red circles the round before —
//    anyone standing there is trampled back to that area's Hold gate and drops 2 coins.
(() => {
  const CX = 1400, CY = 825, A0 = -Math.PI * 3 / 4, TAU = Math.PI * 2;
  const say = (t, s, ms = 2000) => Board.banner(t, s, ms);
  const ol = (g, w, c = '#10200e') => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); };
  Object.assign(BD.SPACE, {
    vine: { name: 'Vine Swing', col: '#5ac85a', dark: '#1e6a2a', icon: '🌿', desc: 'Jungle: swing right across the jungle to the vine on the far side.' },
    quick: { name: 'Quicksand', col: '#c8a060', dark: '#6a4a20', icon: '🫠', desc: 'Jungle: you sink! Pay 5 coins to get pulled out, or your next roll is only 1–3.' },
    fruit: { name: 'Fruit Tree', col: '#ffb02a', dark: '#8a5a10', icon: '🥭', desc: 'Jungle: shake the tree — banana +5, coconut on the head −3, or a golden mango (item).' },
    snake: { name: 'Snake', col: '#7ac83a', dark: '#2a5a10', icon: '🐍', desc: 'Jungle: hisss — 3 of your coins slither to the player in last place.' },
    rapids: { name: 'River Rapids', col: '#3ab8e8', dark: '#1a5a8a', icon: '🌊', desc: 'Jungle: the river current carries you 3 spaces on.' },
    croc: { name: 'Crocodile', col: '#4a8a3a', dark: '#1a3a10', icon: '🐊', desc: 'Jungle: SNAP! the croc takes an item — or 4 coins if you have none.' },
  });
  // ---------------------------------------------------------------- layout: an organic loop + curving rivers
  const loopA = i => A0 + i * TAU / 40, RAD = a => 1 + 0.07 * Math.sin(3 * a + 0.5) + 0.05 * Math.sin(5 * a);
  const Pt = (a, k) => ({ x: CX + Math.cos(a) * 1120 * k, y: CY + Math.sin(a) * 660 * k });
  function geometry() {
    for (let i = 0; i < 40; i++) { const a = loopA(i), p = Pt(a, RAD(a)); BD.spaces[i].x = p.x; BD.spaces[i].y = p.y; }
    BD.BRANCHES.forEach((B, k) => { const a1 = loopA(k * 10 + 2), a2 = loopA(k * 10 + 8); B.ids.forEach((id, q) => { const f = (q + 1) / 6, a = a1 + (a2 - a1) * f, rr = RAD(a) * (1 - 0.46 * Math.sin(Math.PI * f)) + 0.05 * Math.sin(Math.PI * f * 3); const p = Pt(a, rr); BD.spaces[id].x = p.x; BD.spaces[id].y = p.y; }); const m = BD.spaces[B.ids[2]]; B.ctrl = { x: m.x, y: m.y }; });
    BD.HOLDS.forEach((h, k) => { const a = loopA(k * 10), p = Pt(a, RAD(a) * 1.3); h.x = Math.max(170, Math.min(2630, p.x)); h.y = Math.max(150, Math.min(1500, p.y)); });
  }
  const bag = o => R.shuffle(Object.entries(o).flatMap(([k, n]) => Array(n).fill(k)));
  function types() {
    const slots = BD.spaces.filter(s => s.i < 40 && s.type !== 'gate' && s.type !== 'bank'), loop = bag({ blue: 10, red: 5, item: 2, ankarS: 1, vine: 4, quick: 3, fruit: 4, snake: 3 });
    // one vine per area so every swing has a far side to land on
    slots.forEach((s, k) => { s.type = loop[k] || 'blue'; });
    const vines = slots.filter(s => s.type === 'vine'); for (let k = 0; k < 4; k++) if (!vines.some(v => Math.floor(v.i / 10) === k)) { const cand = slots.find(s => Math.floor(s.i / 10) === k && s.type === 'blue'); const extra = vines.find(v => vines.filter(w => Math.floor(w.i / 10) === Math.floor(v.i / 10)).length > 1); if (cand && extra) { extra.type = 'blue'; cand.type = 'vine'; vines.splice(vines.indexOf(extra), 1, cand); } }
    const br = bag({ rapids: 6, fruit: 4, croc: 3, blue: 4, red: 3 }); BD.BRANCHES.forEach((B, k) => B.ids.forEach((id, q) => { BD.spaces[id].type = br[k * 5 + q] || 'blue'; }));
  }
  const areaIds = k => BD.spaces.filter(s => !s.hidden && ((s.i < 40 && Math.floor(s.i / 10) === k) || s.branch === k) && s.type !== 'gate').map(s => s.i);
  async function hops(G, i, n) { const p = G.P(i); for (let k = 0; k < n; k++) { p.pos = BD.spaces[p.pos].nx[0]; await Board.hop(i); } }

  const MAP = {
    name: 'Lost Jungle', icon: '🌿', blurb: 'Swing on vines across the jungle, ride the river rapids, dodge quicksand and crocs — and watch out for the elephant stampede!',
    theme: { key: 'jungle', title: 'LOST JUNGLE', ring: '#1e3a1e', inner: '#5ac85a', bg: ['#e0f4c8', '#6ab84a', '#1e5a2a'], ray: ['rgba(255,255,220,0.14)', 'rgba(20,80,20,0.12)'], bub: ['#3a8a3a', '#5ab85a', '#8ad86a', '#2a6a2a', '#ffe680'], star: '#ffe680', logo: '#fff6c0' },
    props: [],
    guardSpot(f) { const B = BD.BRANCHES[f], A = BD.spaces[B.a], Z = BD.spaces[B.ids[0]]; return { x: (A.x + Z.x) / 2 + (Z.y - A.y) * 0.6, y: (A.y + Z.y) / 2 - (Z.x - A.x) * 0.6 }; },
    setup(G) {
      geometry(); types(); G.jungle = { stamp: R.int(0, 3), run: 0 };
      G.guard = [null, null, null, null]; const fk = R.shuffle([0, 1, 2, 3]); G.guard[fk[0]] = 'competitor'; G.guard[fk[1]] = 'collector';
      BoardArt._props = null;
    },
    stampedeSoon(G) { return (G.round + 1) % 3 === 0; },
    async roundEnd(G) {
      const J = G.jungle;
      if (MAP.stampedeSoon(G)) {
        const k = J.stamp, ids = areaIds(k), hit = G.players.filter(p => ids.includes(p.pos)); J.run = 1.8; MGH.shake && MGH.shake(10); Sfx.boom(); Sfx.noise(1.2, 300, 0.1, 'lowpass');
        Board.cam.target = { x: BD.spaces[k * 10 + 5].x, y: BD.spaces[k * 10 + 5].y };
        await say('🐘 STAMPEDE!', hit.length ? `The herd thunders through ${Board.area(k)} — ${hit.map(p => p.name).join(', ')} ${hit.length > 1 ? 'are' : 'is'} trampled back to the gate!` : `The herd thunders through ${Board.area(k)} — nobody was in the way!`, 2400);
        for (const p of hit) { p.pos = k * 10; Board.snap(p.i); G.gain(p.i, -2); }
        J.stamp = R.pick([0, 1, 2, 3].filter(q => q !== k)); Board.cam.target = null;
        await say('👣 Fresh footprints…', `The next stampede will come through ${Board.area(J.stamp)} — look for the red circles.`, 1800);
      }
    },
    remap() { return null; },
    async preLand(G, i, s) {
      const p = G.P(i);
      if (s.type === 'vine') { const far = BD.spaces.filter(q => q.type === 'vine' && q.i !== s.i).sort((a, b) => Math.hypot(b.x - s.x, b.y - s.y) - Math.hypot(a.x - s.x, a.y - s.y))[0]; if (far) { Sfx.whoosh(true); await say('🌿 AAAH-AH-AAAH!', `${p.name} swings across the jungle!`, 1400); p.pos = far.i; Board.snap(i); } }
      if (s.type === 'quick') { const can = G.wallet(i) >= 5; const v = can ? await Board.ask(i, '🫠 Quicksand! Pay 5 coins to be pulled out?', [{ label: '🪢 Pull me out (5🪙)', value: 1 }, { label: 'Sink a bit (next roll 1–3)', value: 0 }], () => (G.wallet(i) > 15 ? 1 : 0)) : 0;
        if (v) { G.pay(i, 5); await say('🪢 Heave-ho!', `${p.name} is pulled out of the quicksand.`, 1200); } else { p.curse = true; await say('🫠 Sinking…', `${p.name}'s next roll is only 1–3.`, 1400); } }
      if (s.type === 'fruit') { Sfx.tone(500, 0.1, 'triangle', 0.05); const r = Math.random();
        if (r < 0.55) { G.gain(i, 5); await say('🍌 A bunch of bananas!', `${p.name} sells them for 5 coins.`, 1300); }
        else if (r < 0.8) { G.gain(i, -3); MGH.shake && MGH.shake(4); await say('🥥 BONK!', `A coconut lands on ${p.name}'s head — 3 coins drop out.`, 1300); }
        else { const id = G.randItem(0.1); G.giveItem(i, id); await say('🥭 A golden mango!', `${p.name} finds ${BD.ITEMS[id].icon} ${BD.ITEMS[id].name} inside.`, 1500); } }
      if (s.type === 'snake') { const last = G.standings()[3]; if (last !== i) { const n = Math.min(3, p.coins); p.coins -= n; G.P(last).coins += n; Sfx.bad(); await say('🐍 Hisssss!', `${n} of ${p.name}'s coins slither over to ${G.P(last).name}.`, 1500); } else { G.gain(i, 3); await say('🐍 A friendly snake!', `${p.name} is in last place — it brings 3 coins instead.`, 1500); } }
      if (s.type === 'rapids') { Sfx.noise(0.5, 900, 0.06, 'lowpass'); await say('🌊 Rapids!', `The current carries ${p.name} 3 spaces on.`, 1100); await hops(G, i, 3); }
      if (s.type === 'croc') { MGH.shake && MGH.shake(5); if (p.items.length) { const id = p.items.splice(R.int(0, p.items.length - 1), 1)[0]; await say('🐊 SNAP!', `The crocodile swallows ${p.name}'s ${BD.ITEMS[id].icon} ${BD.ITEMS[id].name}!`, 1500); } else { G.gain(i, -4); await say('🐊 SNAP!', `No items — the croc snatches 4 coins.`, 1400); } }
    },
    centre(g, G, t, cx, cy) {
      g.save(); g.translate(cx, cy + 40);
      // pond with the waterfall's splash
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(10, 200, 330, 70, 0, 0, 7); g.fill();
      const pg = g.createRadialGradient(0, 190, 20, 0, 190, 320); pg.addColorStop(0, '#6ad8f0'); pg.addColorStop(1, '#1a7aa8'); g.fillStyle = pg; g.beginPath(); g.ellipse(0, 190, 320, 64, 0, 0, 7); g.fill(); ol(g, 6, '#0e4a6a');
      for (let k = 0; k < 6; k++) { const q = (t * 0.6 + k / 6) % 1; g.strokeStyle = `rgba(255,255,255,${0.6 * (1 - q)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 190, 40 + q * 220, 8 + q * 40, 0, 0, 7); g.stroke(); }
      // stepped stone temple
      const lv = [[300, 70], [240, 66], [180, 62], [120, 58]]; let y = 160;
      lv.forEach(([w, h], k) => { y -= h; const gr = g.createLinearGradient(-w / 2, y, w / 2, y + h); gr.addColorStop(0, '#b8b49a'); gr.addColorStop(0.5, '#9a9678'); gr.addColorStop(1, '#6a6650'); g.fillStyle = gr; g.beginPath(); g.rect(-w / 2, y, w, h); g.fill(); ol(g, 4, '#3a382a');
        g.strokeStyle = 'rgba(40,38,28,0.35)'; g.lineWidth = 2; for (let x = -w / 2 + 30; x < w / 2; x += 30) { g.beginPath(); g.moveTo(x + (k % 2) * 15, y); g.lineTo(x + (k % 2) * 15, y + h); g.stroke(); }
        g.fillStyle = 'rgba(60,140,50,0.75)'; for (let q = 0; q < 4; q++) { g.beginPath(); g.ellipse(-w / 2 + 20 + q * w / 4, y + 4, 18, 8, 0, 0, 7); g.fill(); } });
      // shrine and golden idol
      g.fillStyle = '#5a5640'; g.fillRect(-46, y - 70, 92, 70); ol(g, 4, '#2a281a'); g.fillStyle = '#1a1810'; g.beginPath(); g.moveTo(-26, y); g.lineTo(-26, y - 40); g.arc(0, y - 40, 26, Math.PI, 0); g.lineTo(26, y); g.closePath(); g.fill();
      MGH.glow(g, 0, y - 30, 70, 'rgba(255,220,100,0.6)'); g.fillStyle = '#ffd34d'; g.beginPath(); g.ellipse(0, y - 26, 12, 16, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, y - 46, 9, 0, 7); g.fill(); g.fillStyle = '#c8901a'; g.fillRect(-4, y - 48, 3, 3); g.fillRect(2, y - 48, 3, 3);
      // the waterfall pouring off the side of the temple
      const wf = g.createLinearGradient(0, -130, 0, 190); wf.addColorStop(0, 'rgba(200,240,255,0.95)'); wf.addColorStop(1, 'rgba(120,210,255,0.7)'); g.fillStyle = wf; g.fillRect(150, -150, 60, 340);
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; for (let k = 0; k < 5; k++) { const yy = -150 + ((t * 220 + k * 70) % 340); g.beginPath(); g.moveTo(158 + k * 9, yy); g.lineTo(158 + k * 9, yy + 30); g.stroke(); }
      g.fillStyle = '#4a8a3a'; g.beginPath(); g.ellipse(180, -160, 60, 24, 0, 0, 7); g.fill();
      // hanging vines and big leaves
      for (let k = 0; k < 7; k++) { const x = -330 + k * 110, len = 80 + (k % 3) * 40, sw = Math.sin(t * 1.5 + k) * 6; g.strokeStyle = '#2a6a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, -200); g.quadraticCurveTo(x + sw, -200 + len / 2, x + sw * 1.5, -200 + len); g.stroke(); g.fillStyle = '#4aa84a'; g.beginPath(); g.ellipse(x + sw * 1.5, -196 + len, 8, 14, 0.3, 0, 7); g.fill(); }
      for (const [x, yy, r, a] of [[-360, 150, 70, -0.6], [360, 160, 64, 0.7], [-300, 210, 52, -0.2], [300, 220, 48, 0.3]]) { g.save(); g.translate(x, yy); g.rotate(a); g.fillStyle = '#2f8a3a'; g.beginPath(); g.ellipse(0, -r * 0.6, r * 0.45, r, 0, 0, 7); g.fill(); g.strokeStyle = '#1a5a22'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * 1.5); g.stroke(); g.restore(); }
      g.restore();
    },
    under(g, G, t) {
      // muddy elephant footprints + red circles where the next stampede will hit (shown the round before it comes)
      const J = G.jungle; if (J.run > 0) J.run = Math.max(0, J.run - 1 / 60);
      if (MAP.stampedeSoon(G) || (G.round + 2) % 3 === 0) Board.markSpaces && Board.markSpaces(g, areaIds(J.stamp), t, MAP.stampedeSoon(G) ? '#e8304a' : 'rgba(232,48,74,0.55)');
    },
    top(g, G, t) {
      const J = G.jungle; if (!(J.run > 0)) return; const k = 1 - J.run / 1.8, ids = areaIds(J.stamp);
      for (const id of ids) { const s = BD.spaces[id]; g.save(); g.globalAlpha = Math.sin(k * Math.PI); g.font = '72px serif'; g.textAlign = 'center'; g.fillText('🐘', s.x + Math.sin(k * 20 + id) * 20, s.y - 30); g.restore(); }
    },
  };
  BD.MAPS.jungle = MAP;
  // names for areas and rivers
  if (BD.AREAS) BD.AREAS.jungle = [['🐘', 'Elephant Grove'], ['🦜', 'Parrot Falls'], ['🐍', 'Snake Ruins'], ['🐆', 'Jaguar Rock']];
  // forecasts and guide
  const fc0 = Board.forecast; if (fc0) Board.forecast = G => { const f = fc0(G); if (G && G.map === 'jungle') { if (MAP.stampedeSoon(G)) f.unshift(`🐘 STAMPEDE at round end through ${Board.area(G.jungle.stamp)} — get out of the red circles!`); else if ((G.round + 2) % 3 === 0) f.push(`👣 A stampede is coming next round to ${Board.area(G.jungle.stamp)}`); } return f; };
  const gp0 = Board.guidePages;
  Board.guidePages = G => { const base = gp0(G); if (!G || G.map !== 'jungle') return base; return [
    ['🌿', 'Lost Jungle', 'A winding jungle trail around an ancient temple. The inner paths are rivers — ride the rapids!'],
    ['🌿', 'Vine Swings', 'Land on a vine and swing right across the jungle to the vine on the far side.'],
    ['🫠', 'Quicksand · 🥭 Fruit · 🐍 Snake', 'Quicksand: pay 5 or your next roll is only 1–3. Fruit trees: banana +5, coconut −3, golden mango = item. Snakes pass 3 of your coins to last place.'],
    ['🌊', 'Rivers', 'Rapids carry you 3 spaces on. Crocodiles snap up an item (or 4 coins).'],
    ['🐘', 'Stampede', 'Every 3rd round the elephants charge through one area — it is circled in red the round before. Anyone standing there is trampled back to the gate and drops 2 coins.'],
  ].concat(base.slice(2)); };
})();
