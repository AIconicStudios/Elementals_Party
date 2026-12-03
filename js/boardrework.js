'use strict';
// Board rework: every board plays differently.
//  🌋 Volcano — no more "a whole side floods" (that's the pirate cannon's thing). The fuse burns; when it erupts,
//     LAVA BOMBS land on six scattered spaces (circled in red while the fuse burns) and leave lava pools for 2 rounds.
//  🕰️ Clock — the clock face tells you exactly what's happening: which area pays ×3 and how long until midnight.
//  🎪 Fun House Fair — trampolines bounce you on, the clown cannon fires you to another area, and a balloon
//     parade floats over the fair: land under a balloon to pop it for prizes.
(() => {
  const M = BD.MAPS, say = (t, s, ms = 2000) => Board.banner(t, s, ms);
  const ol = (g, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); };
  // the classic look is retired: every game uses the Party Print boards
  const st0 = Board.start; Board.start = function (players, opts = {}) { opts.style = 'print'; if (opts.map === 'star') opts.map = null; return st0.call(this, players, opts); };

  // ---------------------------------------------------------------- 🌋 VOLCANO: scattered lava bombs
  const V0 = M.volcano;
  const pickTargets = G => R.shuffle(BD.spaces.filter(s => s.i < 40 && !s.hidden && !['gate', 'bank', 'ankarS'].includes(s.type)).map(s => s.i)).slice(0, 6);
  const vSetup = V0.setup; V0.setup = function (G) { vSetup.call(this, G); G.volc.targets = pickTargets(G); G.volc.pools = []; };
  V0.blurb = 'The volcano\'s fuse burns down — when it erupts, lava bombs land on the circled spaces and leave lava pools behind!';
  V0.roundEnd = async function (G) {
    const V = G.volc; V.pools = V.pools.filter(p => p.until > G.round); V.lava = null;
    V.heat++; Board.cam.target = { x: 1400, y: 825 };
    if (V.heat < 3) { MGH.shake && MGH.shake(4); Sfx.tone(60, 0.5, 'sawtooth', 0.05); await say(`🌋 Rumble… (${V.heat}/3)`, V.heat === 2 ? 'It ERUPTS next round — stay off the red-circled spaces!' : 'The fuse is burning. Lava bombs will land on the circled spaces.', 1800); Board.cam.target = null; return; }
    V.heat = 0; V.blast = 1.6; MGH.shake && MGH.shake(14); Sfx.boom(); Sfx.boom();
    const hit = G.players.filter(p => V.targets.includes(p.pos));
    await say('🌋 ERUPTION!', `Lava bombs crash down on the circled spaces${hit.length ? ` — ${hit.map(p => p.name).join(', ')} get${hit.length > 1 ? '' : 's'} scorched (−5)!` : '!'} They stay as lava pools for 2 rounds.`, 2600);
    for (const p of hit) if (!((p.fireproof || 0) >= G.round)) G.gain(p.i, -5);
    V.pools = V.targets.map(id => ({ id, until: G.round + 2 })); V.targets = pickTargets(G).filter(id => !V.pools.some(p => p.id === id)).slice(0, 6);
    Board.cam.target = null;
  };
  const vPre = V0.preLand; V0.preLand = async function (G, i, s) { const V = G.volc, p = G.P(i); if (V.pools.some(q => q.id === s.i)) { if ((p.fireproof || 0) >= G.round) await say('🥾 Fire Boots!', 'You stand in the lava unharmed.', 1100); else { G.gain(i, -4); await say('🔥 Lava pool!', `${p.name} lands in the lava — 4 coins burned.`, 1400); } } return vPre.call(this, G, i, s); };
  V0.onHop = function (G, i) { const V = G.volc, p = G.P(i), s = BD.spaces[p.pos]; if (V.pools.some(q => q.id === s.i) && p.coins > 0 && !((p.fireproof || 0) >= G.round)) { p.coins--; Board.float && Board.float(i, '🔥 −1', '#ff8a3a'); } };
  V0.under = function (g, G, t) { for (const q of G.volc.pools) { const s = BD.spaces[q.id]; if (!s) continue; const w = 70 + Math.sin(t * 3 + q.id) * 5, gr = g.createRadialGradient(s.x, s.y + 6, 10, s.x, s.y + 6, w + 30); gr.addColorStop(0, '#ffe080'); gr.addColorStop(0.45, '#ff7a1a'); gr.addColorStop(1, 'rgba(160,30,10,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(s.x, s.y + 6, w + 30, w * 0.7 + 18, 0, 0, 7); g.fill(); } };
  V0.top = function (g, G, t) { for (const q of G.volc.pools) { const s = BD.spaces[q.id]; if (!s) continue; for (let k = 0; k < 3; k++) { const ph = (t * 0.6 + k / 3 + q.id * 0.1) % 1; g.fillStyle = `rgba(120,110,110,${0.5 * (1 - ph)})`; g.beginPath(); g.arc(s.x - 20 + k * 20, s.y - 40 - ph * 70, 10 + ph * 16, 0, 7); g.fill(); } } };
  // a beautiful volcano: layered rock, glowing lava channels, a crater glow, a drifting plume, palms and a lava lake
  V0.centre = function (g, G, t, cx, cy) {
    const V = G.volc; V.blast = Math.max(0, (V.blast || 0) - 1 / 60); const heat = V.heat || 0, boom = V.blast;
    g.save(); g.translate(cx, cy + 200);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(20, 24, 470, 70, 0, 0, 7); g.fill();
    // lava lake at the foot
    const ll = g.createRadialGradient(0, 10, 20, 0, 10, 430); ll.addColorStop(0, '#ffd060'); ll.addColorStop(0.5, '#ff6a1a'); ll.addColorStop(1, '#8a1a0a'); g.fillStyle = ll; g.beginPath(); g.ellipse(0, 10, 430, 60, 0, 0, 7); g.fill();
    // back ridge, main cone, front shoulders
    const rock = (pts, c0, c1) => { const gr = g.createLinearGradient(-300, -460, 300, 0); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    rock([[-420, 0], [-250, -230], [-160, -200], [-60, -300], [80, -260], [200, -330], [420, 0]], '#7a5a6a', '#3a2a3a');
    rock([[-330, 0], [-120, -400], [-60, -440], [60, -440], [120, -400], [330, 0]], '#8a5a4a', '#3a2228');
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 3; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-80 + k * 30, -430); g.lineTo(-250 + k * 100, -10); g.stroke(); }
    rock([[-360, 0], [-230, -120], [-130, -60], [-40, 0]], '#6a4a3a', '#2a1a1a'); rock([[40, 0], [150, -90], [260, -140], [360, 0]], '#6a4a3a', '#2a1a1a');
    // lava channels down the cone
    const glow = 0.7 + 0.3 * Math.sin(t * 3); g.save(); g.shadowColor = '#ff6a1a'; g.shadowBlur = 18; g.strokeStyle = `rgba(255,${130 + heat * 30},40,${glow})`; g.lineWidth = 9; g.lineCap = 'round';
    for (const [x0, path] of [[-30, [[-50, -330], [-90, -220], [-70, -120], [-120, -20]]], [20, [[30, -320], [70, -200], [50, -100], [110, -10]]], [0, [[0, -400], [-10, -300]]]]) { g.beginPath(); g.moveTo(x0, -430); path.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); }
    g.restore();
    // crater rim and glow
    MGH.glow(g, 0, -440, 120 + heat * 30 + boom * 120, `rgba(255,${150 - heat * 20},60,${0.5 + heat * 0.12})`);
    g.fillStyle = '#2a1a1a'; g.beginPath(); g.ellipse(0, -440, 64, 16, 0, 0, 7); g.fill(); g.fillStyle = `rgba(255,${170 + Math.sin(t * 5) * 30},60,0.95)`; g.beginPath(); g.ellipse(0, -438, 52, 11, 0, 0, 7); g.fill();
    // smoke plume (fatter as the fuse burns), bombs flying out on eruption
    for (let k = 0; k < 9; k++) { const q = (t * 0.12 + k / 9) % 1, x = q * 160 + Math.sin(q * 7 + k) * 20, y = -460 - q * 330, r = 24 + q * 60 + heat * 8; g.fillStyle = `rgba(${90 + q * 80},${80 + q * 80},${90 + q * 80},${0.55 * (1 - q)})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    if (boom > 0) for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k - 4.5) * 0.25, d = (1.6 - boom) * 500; g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(Math.cos(a) * d, -440 + Math.sin(a) * d + (1.6 - boom) * (1.6 - boom) * 200, 12, 0, 7); g.fill(); }
    // palms at the base
    for (const [x, s] of [[-400, 0.9], [-300, 0.7], [380, 0.85]]) { g.save(); g.translate(x, 0); g.scale(s, s); g.strokeStyle = '#6a4220'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(14, -70, 0, -140); g.stroke(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55; g.fillStyle = k % 2 ? '#3a8a3a' : '#2a6a2a'; g.beginPath(); g.moveTo(0, -140); g.quadraticCurveTo(Math.cos(a) * 60, -140 + Math.sin(a) * 60 - 20, Math.cos(a) * 95, -140 + Math.sin(a) * 95 + 24); g.quadraticCurveTo(Math.cos(a) * 40, -140 + Math.sin(a) * 40, 0, -140); g.fill(); } g.restore(); }
    // fuse meter
    g.fillStyle = 'rgba(20,10,10,0.75)'; MGH.rr(g, -130, 60, 260, 40, 20); g.fill(); MGH.text(g, '🔥', -104, 89, 22, '#fff', 'center');
    for (let k = 0; k < 3; k++) { g.fillStyle = k < heat ? '#ff6a1a' : 'rgba(255,255,255,0.15)'; MGH.rr(g, -80 + k * 64, 70, 56, 20, 8); g.fill(); }
    g.restore();
  };

  // ---------------------------------------------------------------- 🕰️ CLOCK: a clock face that explains itself
  const C0 = M.clock, cCentre = C0.centre;
  C0.centre = function (g, G, t, cx, cy) {
    cCentre.call(this, g, G, t, cx, cy);
    const C = G.clock, till = (4 - ((G.round + 1) % 4)) % 4, A = Board.area ? Board.area(C.side) : '';
    g.save(); g.fillStyle = 'rgba(20,16,60,0.85)'; MGH.rr(g, cx - 250, cy + 390, 500, 92, 20); g.fill(); g.strokeStyle = '#d8a020'; g.lineWidth = 4; MGH.rr(g, cx - 250, cy + 390, 500, 92, 20); g.stroke();
    MGH.text(g, C.flip ? '🔔 MIDNIGHT: blue costs, red pays!' : `👉 ${A}: blue pays ×3`, cx, cy + 426, 26, C.flip ? '#ff8ab0' : '#ffe680', 'center', 'bold');
    MGH.text(g, till === 0 ? '🔔 Midnight chime at the end of this round!' : `🔔 Midnight in ${till + 1} round${till ? 's' : ''}`, cx, cy + 462, 20, '#c8c0ff', 'center', 'bold');
    g.restore();
  };

  // ---------------------------------------------------------------- 🎪 FUN HOUSE FAIR
  const F0 = M.carnival; F0.name = 'Fun House Fair'; F0.icon = '🎪';
  F0.blurb = 'Ride the carousel, bounce on trampolines, get fired from the clown cannon and pop balloons in the parade!';
  if (F0.theme) { F0.theme.title = 'FUN HOUSE FAIR'; }
  Object.assign(BD.SPACE, {
    tramp: { name: 'Trampoline', col: '#3ac8ff', dark: '#1a5a8a', icon: '🤸', desc: 'Fun House: BOING! bounce 4 spaces on.' },
    clown: { name: 'Clown Cannon', col: '#ff5a5a', dark: '#8a1a1a', icon: '🤡', desc: 'Fun House: KA-BOOM! fired to the gate of another area.' },
  });
  const fSetup = F0.setup;
  F0.setup = function (G) {
    fSetup.call(this, G);
    const blues = R.shuffle(BD.spaces.filter(s => s.i < 40 && s.type === 'blue')); blues.slice(0, 3).forEach(s => { s.type = 'tramp'; }); blues.slice(3, 5).forEach(s => { s.type = 'clown'; });
    G.fun = { balloons: [] }; F0.newBalloons(G);
  };
  F0.newBalloons = function (G) { const ok = BD.spaces.filter(s => !s.hidden && s.type !== 'gate' && s.type !== 'bank' && !G.fun.balloons.includes(s.i)).map(s => s.i); G.fun.balloons = R.shuffle(ok).slice(0, 3); };
  const fEnd = F0.roundEnd;
  F0.roundEnd = async function (G) { await fEnd.call(this, G); if (G.fun.balloons.length < 2) { F0.newBalloons(G); await say('🎈 The balloon parade floats in!', 'Land on a space with a balloon to pop it for a prize.', 1600); } };
  const fPre = F0.preLand;
  F0.preLand = async function (G, i, s) {
    const p = G.P(i);
    if (G.fun.balloons.includes(s.i)) { G.fun.balloons = G.fun.balloons.filter(q => q !== s.i); Sfx.pop(); Board.confetti && Board.confetti(s.x, s.y - 80, 40);
      const r = Math.random(); if (r < 0.6) { G.gain(i, 8); await say('🎈 POP!', `${p.name} wins 8 coins!`, 1300); } else { const id = G.randItem(0.15); G.giveItem(i, id); await say('🎈 POP!', `A prize falls out: ${BD.ITEMS[id].icon} ${BD.ITEMS[id].name}!`, 1400); } }
    if (s.type === 'tramp') { Sfx.tone(300, 0.25, 'sine', 0.06, 600); await say('🤸 BOING!', `${p.name} bounces 4 spaces on!`, 1100); for (let k = 0; k < 4; k++) { p.pos = BD.spaces[p.pos].nx[0]; await Board.hop(i); } }
    if (s.type === 'clown') { const k = R.pick([0, 1, 2, 3].filter(q => q !== Math.floor(s.i / 10))); Sfx.boom(); MGH.shake && MGH.shake(6); await say('🤡 KA-BOOM!', `The clown cannon fires ${p.name} to ${Board.area ? Board.area(k) : 'another area'}!`, 1500); p.pos = k * 10 + 1; Board.snap(i); }
    return fPre.call(this, G, i, s);
  };
  const fTop = F0.top;
  F0.top = function (g, G, t) { if (fTop) fTop.call(this, g, G, t); for (const id of G.fun.balloons) { const s = BD.spaces[id]; if (!s) continue; const bob = Math.sin(t * 2 + id) * 8, x = s.x + 30, y = s.y - 110 + bob, c = ['#ff5a8a', '#5ac8ff', '#ffd34d', '#7ce86a'][id % 4];
      g.strokeStyle = 'rgba(80,60,80,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 34); g.quadraticCurveTo(x - 8, y + 60, s.x + 10, s.y - 20); g.stroke();
      const gr = g.createRadialGradient(x - 10, y - 12, 4, x, y, 36); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, c); gr.addColorStop(1, Char.shade(c, -0.3)); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 28, 34, 0, 0, 7); g.fill(); g.fillStyle = Char.shade(c, -0.3); g.beginPath(); g.moveTo(x - 5, y + 34); g.lineTo(x + 5, y + 34); g.lineTo(x, y + 40); g.fill(); } };
  // bunting strung across the top of the fair
  const fUnder = F0.under;
  F0.under = function (g, G, t) { if (fUnder) fUnder.call(this, g, G, t); g.save(); { const f = BD.SPREAD || 1; g.translate(1400, 825); g.scale(f, f * 1.08); g.translate(-1400, -825); } for (const [x0, y0, x1, y1] of [[200, 120, 1400, 260], [1400, 260, 2600, 120], [200, 1530, 1400, 1400], [1400, 1400, 2600, 1530]]) { g.strokeStyle = 'rgba(120,60,120,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 80, x1, y1); g.stroke();
    for (let k = 1; k < 14; k++) { const q = k / 14, x = (1 - q) * (1 - q) * x0 + 2 * (1 - q) * q * (x0 + x1) / 2 + q * q * x1, y = (1 - q) * (1 - q) * y0 + 2 * (1 - q) * q * (Math.max(y0, y1) + 80) + q * q * y1; g.fillStyle = ['#ff5a8a', '#ffd34d', '#5ac8ff', '#7ce86a', '#c88aff'][k % 5]; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.lineTo(x, y + 30 + Math.sin(t * 3 + k) * 3); g.closePath(); g.fill(); } } g.restore(); };
  // forecasts mention the new things
  const fc0 = Board.forecast; if (fc0) Board.forecast = G => { const f = fc0(G); if (G && G.volc) { const k = f.findIndex(x => x.startsWith('🌋')); const msg = G.volc.heat >= 2 ? '🌋 ERUPTION at round end — lava bombs hit the red-circled spaces!' : G.volc.heat >= 1 ? `🌋 Fuse ${G.volc.heat}/3 — lava bombs will land on the circled spaces` : '🌋 The volcano is quiet… for now'; if (k >= 0) f[k] = msg; else f.unshift(msg); }
    if (G && G.fun && G.fun.balloons.length) f.push(`🎈 ${G.fun.balloons.length} balloon${G.fun.balloons.length > 1 ? 's' : ''} in the parade — land under one to pop it`); return f; };
})();
