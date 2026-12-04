'use strict';
// 🕶️ SHADOW COMPOUND — a spy board. A guarded compound at night with a VAULT in the middle.
//  THE BIG GOAL: collect 3 🔑 code pieces, then reach the central Vault (passing through counts) to crack it and
//  take a FREE STAR. Code pieces come from 💾 Intel drops, 💻 hacked terminals and completed missions.
//  • SECRET MISSIONS: everyone always has a mission (land on a terminal, tail a rival, cross a laser hall safely,
//    sneak through the vault…). Complete it: +6 coins and a code piece, then a new mission arrives.
//  • FOUR CORRIDORS lead from the perimeter into the Vault; from the Vault you can leave by ANY corridor.
//    Two are LASER HALLS: exactly one of them is live at a time, and they swap after every turn. Walk into a live
//    hall and you're caught: −5 coins, the alarm rises, and the guards throw you out (your move ends).
//    Land in a hall while it's dark and you pocket 3 coins of loose cash.
//  • SECURITY CAMERAS: one camera is live each round and watches one area (shown in advance). At round end,
//    anyone in its view is spotted: −3 coins and the alarm rises.
//  • ALARM & LOCKDOWN: lasers, cameras, failed hacks and cracked vaults raise the alarm. At 5 the compound goes
//    into LOCKDOWN at round end: steel shutters close every corridor for a round and everyone loses a code piece.
//  • 💻 TERMINAL: hack it (press Ⓐ in time). Success: a code piece plus kill the lasers, loop the cameras or
//    wire-tap a rival. Fail: the alarm rises.  🚁 HELIPAD: fly to any other helipad.  🎒 GADGET LAB: free gadget.
//    🎭 DOUBLE AGENT: steal a code piece from the rival with the most.  🦈 TRAPDOOR: drop into the shark tank (−4).
//  • Board items: 🥸 Disguise (lasers and cameras ignore you for 2 rounds), 🪝 Grapple Gun (zip straight to the Vault).
(() => {
  const CX = 1400, CY = 825, A0 = -Math.PI * 3 / 4, TAU = Math.PI * 2;
  const say = (t, s, ms = 2000) => Board.banner(t, s, ms);
  const S = id => BD.spaces[id];
  const ol = (g, w, c = '#0a0e1a') => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); };
  Object.assign(BD.SPACE, {
    vault: { name: 'The Vault', col: '#c8d0e0', dark: '#3a4458', icon: '🔐', desc: 'Spy: bring 3 code pieces here (passing counts) to crack the vault and take a FREE STAR.' },
    laser: { name: 'Laser Hall', col: '#ff4a5a', dark: '#6a1020', icon: '🔴', desc: 'Spy: one laser hall is live at a time — they swap after every turn. Walk in while it\'s live and you\'re caught (−5, move ends). Land here while it\'s dark: +3 coins.' },
    intel: { name: 'Intel Drop', col: '#5ad8ff', dark: '#1a5a7a', icon: '💾', desc: 'Spy: grab a 🔑 code piece.' },
    hack: { name: 'Terminal', col: '#4aff9a', dark: '#106a3a', icon: '💻', desc: 'Spy: hack it (press Ⓐ in time). Success: a code piece and a trick. Fail: the alarm rises.' },
    heli: { name: 'Helipad', col: '#ffd84a', dark: '#7a6010', icon: '🚁', desc: 'Spy: fly to any other helipad.' },
    gadget: { name: 'Gadget Lab', col: '#c88aff', dark: '#4a1a8a', icon: '🎒', desc: 'Spy: pick up a free gadget.' },
    mole: { name: 'Double Agent', col: '#ff9a4a', dark: '#7a3a10', icon: '🎭', desc: 'Spy: steal a code piece from the rival who has the most.' },
    trapdoor: { name: 'Trapdoor', col: '#4a6aa8', dark: '#1a2a5a', icon: '🦈', desc: 'Spy: the floor opens — you drop into the shark tank (−4 coins).' },
  });
  BD.ITEMS.disguise = { name: 'Disguise', icon: '🥸', price: 8, kind: 'play', map: 'spy', desc: 'Spy: lasers and cameras ignore you for 2 rounds.' };
  BD.ITEMS.grapple = { name: 'Grapple Gun', icon: '🪝', price: 10, kind: 'play', map: 'spy', desc: 'Spy: zip straight to the Vault.' };
  const AREAS = [['📡', 'Radar Tower'], ['🧪', 'Gadget Lab'], ['🦈', 'Shark Tank'], ['🏎️', 'Motor Pool']];
  const PATHS = [['🔴', 'Laser Hall A'], ['🌀', 'Air Vent'], ['🔴', 'Laser Hall B'], ['🌀', 'Cable Duct']];
  const LASER = [0, 2];
  if (BD.AREAS) BD.AREAS.spy = AREAS;
  const hub = () => BD.BRANCHES[0].ids[2];

  // ---------------------------------------------------------------- layout: a square perimeter road, four corridors into the vault
  const loopA = i => A0 + i * TAU / 40;
  const sq = (a, n) => { const c = Math.cos(a), s = Math.sin(a); return { x: Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y: Math.sign(s) * Math.pow(Math.abs(s), 2 / n) }; };
  const P = (a, k, n = 5) => { const q = sq(a, n); return { x: CX + q.x * 1160 * k, y: CY + q.y * 660 * k }; };
  const E = (a, k) => ({ x: CX + Math.cos(a) * 1000 * k, y: CY + Math.sin(a) * 600 * k });
  function geometry() {
    for (let i = 0; i < 40; i++) { const p = P(loopA(i), 1); S(i).x = p.x; S(i).y = p.y; }
    const H = hub();
    BD.BRANCHES.forEach((B, k) => {
      const ai = loopA(k * 10 + 2), ao = loopA(k * 10 + 8);
      Object.assign(S(B.ids[0]), E(ai + 0.05, 0.72)); Object.assign(S(B.ids[1]), E(ai + 0.16, 0.47));
      Object.assign(S(B.ids[3]), E(ao - 0.16, 0.47)); Object.assign(S(B.ids[4]), E(ao - 0.05, 0.72));
      S(B.ids[0]).nx = [B.ids[1]]; S(B.ids[1]).nx = [H]; S(B.ids[3]).nx = [B.ids[4]]; S(B.ids[4]).nx = [B.b];
      if (k) { S(B.ids[2]).hidden = true; S(B.ids[2]).nx = [B.ids[3]]; }
      B.ctrl = { x: (S(B.ids[1]).x + CX) / 2, y: (S(B.ids[1]).y + CY) / 2 };
    });
    Object.assign(S(H), { x: CX, y: CY + 10 }); S(H).nx = BD.BRANCHES.map(B => B.ids[3]); S(H).junction = false;
    // the corridors stop at the vault door (drawn by this board), so the door stays visible
    S(H).noRoad = true; BD.BRANCHES.forEach(B => { S(B.ids[1]).noRoad = true; });
    BD.HOLDS.forEach((h, k) => { const p = P(loopA(k * 10), 1.26); h.x = Math.max(170, Math.min(2630, p.x)); h.y = Math.max(150, Math.min(1500, p.y)); });
  }
  const bag = o => R.shuffle(Object.entries(o).flatMap(([k, n]) => Array(n).fill(k)));
  const halls = () => LASER.flatMap(k => [0, 1, 3, 4].map(q => BD.BRANCHES[k].ids[q]));
  function types() {
    const heliAt = [7, 17, 27, 37], slots = BD.spaces.filter(s => s.i < 40 && s.type !== 'gate' && s.type !== 'bank' && !heliAt.includes(s.i));
    const loop = bag({ blue: 8, red: 4, item: 1, ankarS: 1, intel: 3, hack: 4, gadget: 2, mole: 2, trapdoor: 3 }), ev = t => !['blue', 'red'].includes(t);
    for (let n = 0; n < 60; n++) { let ok = true; for (let k = 0; k < slots.length - 1 && ok; k++) if (ev(loop[k]) && ev(loop[k + 1]) && loop[k] === loop[k + 1]) ok = false; if (ok) break; R.shuffle(loop); }
    slots.forEach((s, k) => { s.type = loop[k] || 'blue'; }); heliAt.forEach(id => { S(id).type = 'heli'; });
    halls().forEach(id => { S(id).type = 'laser'; });
    const vb = bag({ intel: 2, gadget: 1, blue: 3, hack: 1, red: 1 }); [1, 3].forEach((k, n) => [0, 1, 3, 4].forEach((q, m) => { S(BD.BRANCHES[k].ids[q]).type = vb[n * 4 + m] || 'blue'; }));
    S(hub()).type = 'vault';
  }
  const forks = G => BD.BRANCHES.forEach(B => { S(B.a).nx = G.spy.locked ? [(B.a + 1) % 40] : [(B.a + 1) % 40, B.ids[0]]; });
  const live = (G, k) => !G.spy.killed && LASER.includes(k) && (G.spy.turns + LASER.indexOf(k)) % 2 === 0;
  const hidden = (G, p) => p.disguise > 0 && p.disguise >= G.round;
  const camIds = k => BD.spaces.filter(s => s.i < 40 && Math.floor(s.i / 10) === k && s.i % 10 !== 0).map(s => s.i);
  const nm = (G, j) => G.P(j).name;
  const RIM = 205, rim = p => { const H = S(hub()), dx = p.x - H.x, dy = p.y - H.y, l = Math.hypot(dx, dy) || 1; return { x: H.x + dx / l * RIM, y: H.y + dy / l * RIM }; };

  // ---------------------------------------------------------------- code pieces, alarm and the vault
  async function addCode(G, i, why) {
    const p = G.P(i);
    if (p.codes >= 3) { G.gain(i, 4); await say(`🔑 ${why}`, `${p.name} already has all 3 code pieces — sells this one for 4 coins.`, 1300); return; }
    p.codes++; G.n.Lcode = (G.n.Lcode || 0) + 1; if (p.codes === 3) G.n.Lthree = (G.n.Lthree || 0) + 1; Sfx.tone(900, 0.15, 'square', 0.04, 300); Board.float && Board.float(i, `🔑 ${p.codes}/3`, '#5ad8ff');
    await say(`🔑 ${why}`, p.codes === 3 ? `${p.name} has ALL 3 code pieces — get to the 🔐 Vault for a free star!` : `${p.name} now has ${p.codes} of 3 code pieces.`, 1500);
  }
  function alarm(G, n) { G.spy.alarm = Math.min(5, G.spy.alarm + n); G.spy.flash = 1.2; Sfx.tone(880, 0.25, 'square', 0.05); Sfx.tone(660, 0.25, 'square', 0.05, 0, 0.25); }
  async function crack(G, i) {
    const p = G.P(i); p.codes = 0; p.stars++; p.st.events++; G.n.Lcrack = (G.n.Lcrack || 0) + 1; G.n.stars = (G.n.stars || 0) + 1; G.spy.open = 2.5; Sfx.star(); Board.ui.starGet = { i, t: 0 };
    if (Board.flyStar) { Board.flyStar({ x: CX, y: CY - 100 }, { x: Board.tok[i].x, y: Board.tok[i].y - 70 }); Board.confetti && Board.confetti(CX, CY - 60, 60); Board.emote && Board.emote(i, '🤩'); }
    await say(`💎 ${p.name} CRACKS THE VAULT!`, 'The code works — a FREE STAR! (The vault alarm blares…)', 2400); Board.ui.starGet = null;
    alarm(G, 2); if (p.sf) p.sf.vault = true;
  }

  // ---------------------------------------------------------------- missions
  const MISSIONS = [
    { id: 'hack', txt: () => 'Land on a 💻 Terminal' },
    { id: 'heli', txt: () => 'Land on a 🚁 Helipad' },
    { id: 'area', txt: (G, M) => `End a turn in ${AREAS[M.k][0]} ${AREAS[M.k][1]}` },
    { id: 'tail', txt: (G, M) => `End near ${nm(G, M.j)} (3 spaces)` },
    { id: 'vault', txt: () => 'Pass through the 🔐 Vault' },
    { id: 'laser', txt: () => 'Cross a dark 🔴 Laser Hall' },
    { id: 'rich', txt: () => 'End a turn with 25+ 🪙' },
  ];
  function newMission(G, i) {
    const p = G.P(i), old = p.mission && p.mission.id, pool = MISSIONS.filter(m => m.id !== old), m = R.pick(pool), M = { id: m.id };
    if (m.id === 'area') M.k = R.pick([0, 1, 2, 3].filter(k => !(S(p.pos).i < 40 && Math.floor(p.pos / 10) === k)));
    if (m.id === 'tail') M.j = R.pick(G.players.filter(q => q.i !== i)).i;
    M.txt = m.txt(G, M); p.mission = M;
  }
  function done(G, i) {
    const p = G.P(i), M = p.mission, f = p.sf || {}; if (!M) return false;
    if (M.id === 'hack' || M.id === 'heli' || M.id === 'vault' || M.id === 'laser') return !!f[M.id];
    if (M.id === 'area') { const s = S(p.pos); return (s.i < 40 && Math.floor(s.i / 10) === M.k && s.i % 10 !== 0) || s.branch === M.k; }
    if (M.id === 'tail') { const q = G.P(M.j); return BD.dist(p.pos, q.pos) <= 3 || BD.dist(q.pos, p.pos) <= 3; }
    if (M.id === 'rich') return p.coins >= 25;
    return false;
  }
  async function missionCheck(G, i) {
    if (!done(G, i)) return; const p = G.P(i), was = p.mission.txt;
    G.n.Lmission = (G.n.Lmission || 0) + 1; Sfx.coin(); G.gain(i, 6); Board.confetti && Board.confetti(Board.tok[i].x, Board.tok[i].y - 80, 30);
    await say('🕵️ MISSION COMPLETE!', `${p.name}: "${was}" — +6 coins and a code piece.`, 1800);
    await addCode(G, i, 'Mission reward'); newMission(G, i);
    if (p.human) await say('📁 New mission', p.mission.txt, 1500);
  }

  // ---------------------------------------------------------------- the map
  const MAP = {
    name: 'Shadow Compound', icon: '🕶️', blurb: 'Sneak, hack and complete secret missions to collect 3 code pieces — then crack the vault for a FREE STAR. Mind the lasers, cameras and the alarm!',
    theme: { key: 'spy', title: 'SHADOW COMPOUND', ring: '#1e2638', inner: '#3a4a6a', bg: ['#2a3450', '#141a2c', '#060810'], ray: ['rgba(120,160,255,0.08)', 'rgba(255,60,80,0.05)'], bub: ['#3a4a6a', '#5ad8ff', '#ff4a5a', '#2a3450', '#ffd84a'], star: '#ffe680', logo: '#e8f0ff' },
    props: [],
    guardSpot(f) { const B = BD.BRANCHES[f], A = S(B.a), Z = S(B.ids[0]); return { x: (A.x + Z.x) / 2 + (Z.y - A.y) * 0.6, y: (A.y + Z.y) / 2 - (Z.x - A.x) * 0.6 }; },
    setup(G) {
      geometry(); types();
      G.spy = { turns: 0, alarm: 0, cam: R.int(0, 3), camNext: 0, killed: false, loop: false, locked: false, lockedAt: -1, stop: false, flash: 0, open: 0, snap: 0 };
      G.spy.camNext = R.pick([0, 1, 2, 3].filter(k => k !== G.spy.cam));
      G.players.forEach(p => { p.codes = 1; p.sf = {}; p.disguise = 0; newMission(G, p.i); }); // everyone starts with one code piece
      forks(G); G.guard = [null, null, null, null];
      BoardArt._props = null;
    },
    async roundEnd(G) {
      const Y = G.spy;
      if (Y.locked && G.round > Y.lockedAt) { Y.locked = false; forks(G); await say('🔓 Lockdown lifted', 'The shutters roll up — the corridors to the Vault are open again.', 1600); }
      // the live camera takes its snapshot
      const k = Y.cam; Board.cam.target = { x: S(k * 10 + 5).x, y: S(k * 10 + 5).y }; Y.snap = 1;
      if (Y.loop) await say('📸 The camera clicks…', `…but it's playing a looped tape. Nobody in ${Board.area(k)} is spotted.`, 1600);
      else { const seen = G.players.filter(p => camIds(k).includes(p.pos) && !hidden(G, p)), dis = G.players.filter(p => camIds(k).includes(p.pos) && hidden(G, p));
        Sfx.tone(1400, 0.08, 'square', 0.05);
        await say('📸 CAMERA SNAPSHOT!', seen.length ? `${seen.map(p => p.name).join(', ')} spotted in ${Board.area(k)} — −3 coins each, the alarm rises!` : `Nobody spotted in ${Board.area(k)}${dis.length ? ` (${dis.map(p => p.name).join(', ')} wore a disguise)` : ''}.`, 2000);
        for (const p of seen) G.gain(p.i, -3); if (seen.length) alarm(G, seen.length); }
      Y.cam = Y.camNext; Y.camNext = R.pick([0, 1, 2, 3].filter(q => q !== Y.cam)); Y.loop = false; Y.killed = false;
      // too much noise: LOCKDOWN
      if (Y.alarm >= 5) {
        Y.alarm = 0; Y.locked = true; Y.lockedAt = G.round; forks(G); Y.flash = 3; MGH.shake && MGH.shake(10); Sfx.boom(); Board.cam.target = { x: CX, y: CY };
        for (const p of G.players) if (p.codes > 0) p.codes--;
        await say('🚨 LOCKDOWN! 🚨', 'Steel shutters seal every corridor to the Vault for a round — and the code changes: everyone loses a code piece!', 2800);
      }
      Board.cam.target = null;
    },
    remap() { return null; },
    async preLand(G, i, s) {
      const p = G.P(i), Y = G.spy;
      if (s.type === 'vault') { if (Y.justCracked) { Y.justCracked = false; return; } await say('🔐 The Vault', `Locked tight. ${p.name} has ${p.codes} of 3 code pieces.`, 1300); }
      if (s.type === 'laser') { if (!live(G, s.branch)) { G.gain(i, 3); await say('🔦 A dark laser hall…', `${p.name} pockets 3 coins of loose cash.`, 1300); } }
      if (s.type === 'intel') await addCode(G, i, 'Intel drop!');
      if (s.type === 'hack') {
        p.sf.hack = true; await say('💻 Terminal', p.human ? 'Press Ⓐ at the right moment to hack in!' : `${p.name} starts typing…`, 900);
        const ok = await Board.qte(i, 'HACK!');
        if (!ok) { alarm(G, 1); Sfx.bad(); await say('⛔ ACCESS DENIED', 'The alarm rises!', 1400); }
        else { await addCode(G, i, 'Hacked in!');
          const rich = G.players.filter(q => q.i !== i).sort((a, b) => b.coins - a.coins)[0];
          const v = await Board.ask(i, '💻 Hacked in! Choose a trick:', [
            { label: '🔴 Kill the lasers (until round end)', value: 'laser' },
            { label: '📸 Loop the cameras (this round)', value: 'cam' },
            { label: `💸 Wire-tap ${rich.name}: take 5 coins`, value: 'tap' },
          ], () => (p.codes >= 3 ? 'laser' : camIds(Y.cam).includes(p.pos) ? 'cam' : 'tap'));
          if (v === 'laser') { Y.killed = true; await say('🔴 Lasers OFF', 'Both laser halls are dark until the end of the round.', 1400); }
          if (v === 'cam') { Y.loop = true; await say('📸 Cameras looped', 'This round\'s snapshot will show an empty room.', 1400); }
          if (v === 'tap') { const n = Math.min(5, rich.coins); rich.coins -= n; p.coins += n; Sfx.coin(); await say('💸 Wire-tap!', `${p.name} skims ${n} coins from ${rich.name}.`, 1400); } }
      }
      if (s.type === 'heli') {
        p.sf.heli = true; const H = hub(), target = p.codes >= 3 && !Y.locked ? H : G.starBank * 10 + 5;
        const pads = BD.spaces.filter(q => q.type === 'heli' && q.i !== s.i);
        const v = await Board.ask(i, '🚁 Where to, agent?', pads.map(q => ({ label: `🚁 ${Board.area(Math.floor(q.i / 10))}`, value: q.i, desc: `${BD.dist(q.i, target)} spaces to your goal from there.` })).concat([{ label: 'Stay here', value: -1 }]),
          () => { const best = pads.slice().sort((a, b) => BD.dist(a.i, target) - BD.dist(b.i, target))[0]; return BD.dist(best.i, target) < BD.dist(s.i, target) ? best.i : -1; });
        if (v >= 0) { Sfx.whoosh(true); Y.heli = { from: { x: s.x, y: s.y }, to: { x: S(v).x, y: S(v).y }, t: 0 }; await say('🚁 Chop-chop-chop!', `${p.name} flies to ${Board.area(Math.floor(v / 10))}.`, 1400); Y.heli = null; p.pos = v; Board.snap(i); }
      }
      if (s.type === 'gadget') { const id = Math.random() < 0.6 ? R.pick(['disguise', 'grapple']) : G.randItem(0.1); G.giveItem(i, id); Sfx.pop(); await say('🎒 Gadget Lab', `${p.name} picks up ${BD.ITEMS[id].icon} ${BD.ITEMS[id].name}.`, 1400); }
      if (s.type === 'mole') { const q = G.players.filter(o => o.i !== i && o.codes > 0).sort((a, b) => b.codes - a.codes)[0];
        if (q && p.codes < 3) { q.codes--; p.codes++; Sfx.tone(300, 0.3, 'triangle', 0.05, -100); await say('🎭 Double agent!', `${p.name} lifts a code piece from ${q.name}! (${p.codes}/3)`, 1600); }
        else { const lead = G.players.filter(o => o.i !== i).sort((a, b) => b.coins - a.coins)[0], n = Math.min(3, lead.coins); lead.coins -= n; p.coins += n; await say('🎭 Double agent!', `No code to steal — ${p.name} swipes ${n} coins from ${lead.name} instead.`, 1500); } }
      if (s.type === 'trapdoor') { const n = Math.min(4, p.coins); p.coins -= n; MGH.shake && MGH.shake(5); Sfx.bad(); await say('🦈 TRAPDOOR!', `${p.name} drops into the shark tank and loses ${n} coins scrambling out!`, 1600); }
    },
    onHop(G, i) {
      const p = G.P(i), s = S(p.pos), Y = G.spy;
      if (s.type === 'laser') { if (live(G, s.branch) && !hidden(G, p)) return (async () => {
          const n = Math.min(5, p.coins); p.coins -= n; alarm(G, 1); Y.zap = { id: s.i, t: 0 }; MGH.shake && MGH.shake(6);
          await say('🚨 CAUGHT IN THE LASERS!', `${p.name} trips the alarm and loses ${n} coins — the guards throw them out of the hall!`, 2000);
          p.pos = BD.BRANCHES[s.branch][BD.BRANCHES[s.branch].ids.indexOf(s.i) < 2 ? 'a' : 'b']; Board.snap(i); Y.stop = true; })();
        if (!live(G, s.branch) || hidden(G, p)) p.sf.laser = true; }
      if (s.type === 'vault') { p.sf.vault = true; if (p.codes >= 3) { Y.justCracked = true; return crack(G, i); } }
    },
    centre(g, G, t, cx, cy) {
      const Y = G.spy; Y.open = Math.max(0, (Y.open || 0) - 1 / 60); Y.flash = Math.max(0, (Y.flash || 0) - 1 / 60);
      g.save(); g.translate(cx, cy + 10);
      // the vault room: a steel octagon floor with hazard stripes
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; g.lineTo(Math.cos(a) * 360 + 10, Math.sin(a) * 260 + 14); } g.closePath(); g.fill();
      const fl = g.createLinearGradient(0, -260, 0, 260); fl.addColorStop(0, '#4a5470'); fl.addColorStop(1, '#262c40'); g.fillStyle = fl; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; g.lineTo(Math.cos(a) * 360, Math.sin(a) * 260); } g.closePath(); g.fill(); ol(g, 6);
      g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 2; for (let x = -340; x < 340; x += 48) { g.beginPath(); g.moveTo(x, -250); g.lineTo(x, 250); g.stroke(); } for (let y = -240; y < 240; y += 48) { g.beginPath(); g.moveTo(-350, y); g.lineTo(350, y); g.stroke(); }
      // the big round vault door (it swings open when someone cracks it)
      const op = Math.min(1, Y.open / 1.2);
      MGH.glow(g, 0, 0, 230, op > 0 ? 'rgba(255,230,120,0.7)' : 'rgba(120,180,255,0.18)');
      g.fillStyle = '#1a1e2a'; g.beginPath(); g.arc(0, 0, 200, 0, 7); g.fill();
      if (op > 0) { g.fillStyle = '#ffd84a'; for (let k = 0; k < 7; k++) MGH.star && MGH.star(g, Math.cos(k * 0.9 + t) * 110, Math.sin(k * 0.9 + t) * 80, 18, '#ffe680'); }
      g.save(); g.scale(1 - op * 0.75, 1); g.translate(op * -120, 0);
      const dg = g.createRadialGradient(-50, -60, 10, 0, 0, 200); dg.addColorStop(0, '#f0f4ff'); dg.addColorStop(0.5, '#a8b4cc'); dg.addColorStop(1, '#5a6684'); g.fillStyle = dg; g.beginPath(); g.arc(0, 0, 190, 0, 7); g.fill(); ol(g, 8, '#262c40');
      g.strokeStyle = '#6a7694'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 150, 0, 7); g.stroke();
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.fillStyle = '#3a4460'; g.beginPath(); g.arc(Math.cos(a) * 170, Math.sin(a) * 170, 9, 0, 7); g.fill(); }
      // the spinning combination wheel
      g.save(); g.rotate(t * 0.4); g.strokeStyle = '#262c40'; g.lineWidth = 10; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(k * TAU / 3) * 78, Math.sin(k * TAU / 3) * 78); g.stroke(); } g.restore();
      g.restore();
      // alarm lights above the door
      MGH.text(g, 'ALARM', 0, -146, 15, '#8a1a2a', 'center', 'bold');
      for (let k = 0; k < 5; k++) { const on = k < Y.alarm, x = -76 + k * 38, y = -118, bl = on && (Y.alarm >= 4 ? Math.sin(t * 10) > 0 : true);
        if (on) MGH.glow(g, x, y, 40, `rgba(255,${60 + k * 20},60,${bl ? 0.8 : 0.3})`); g.fillStyle = on ? (bl ? '#ff3a4a' : '#8a1a2a') : '#2a3044'; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.strokeStyle = '#0a0e1a'; g.lineWidth = 3; g.stroke(); }
      MGH.text(g, Y.locked ? '🔒 LOCKDOWN' : 'THE VAULT', 0, 104, 24, Y.locked ? '#c8202a' : '#1a1e2a', 'center', 'bold');
      MGH.text(g, '3 🔑 = FREE ⭐', 0, 136, 20, '#7a4a00', 'center', 'bold');
      g.restore();
    },
    under(g, G, t) {
      const Y = G.spy;
      // the perimeter: a patrol road with a chain-link fence along its outer edge
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      const ring = (k, w, c, dash) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); for (let i = 0; i <= 40; i++) { const s = S(i % 40), dx = s.x - CX, dy = s.y - CY, l = Math.hypot(dx, dy) || 1; g.lineTo(s.x + dx / l * k, s.y + dy / l * k); } g.closePath(); g.stroke(); };
      ring(0, 84, '#2a3044'); ring(0, 70, '#3a4258'); ring(0, 3, 'rgba(255,255,255,0.5)', [24, 22]); ring(76, 6, '#8a94b0'); ring(76, 2, 'rgba(200,210,230,0.5)', [4, 6]);
      g.setLineDash([]);
      for (let i = 0; i < 40; i++) { const s = S(i), dx = s.x - CX, dy = s.y - CY, l = Math.hypot(dx, dy) || 1; g.fillStyle = '#5a6480'; g.fillRect(s.x + dx / l * 76 - 4, s.y + dy / l * 76 - 4, 8, 8); }
      // corridors: steel floors (laser halls get red edge strips)
      BD.BRANCHES.forEach((B, k) => { const segs = [[S(B.a), S(B.ids[0]), S(B.ids[1]), rim(S(B.ids[1]))], [rim(S(B.ids[3])), S(B.ids[3]), S(B.ids[4]), S(B.b)]], las = LASER.includes(k), on = live(G, k);
        for (const pts of segs) { g.strokeStyle = '#1a1e2a'; g.lineWidth = 74; g.beginPath(); pts.forEach((p, q) => (q ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
          g.strokeStyle = las ? (on ? '#5a1a2a' : '#2a2a3a') : '#34405a'; g.lineWidth = 62; g.stroke(); g.strokeStyle = las ? (on ? 'rgba(255,60,80,0.8)' : 'rgba(120,130,160,0.5)') : 'rgba(90,216,255,0.35)'; g.lineWidth = 3; g.setLineDash([12, 10]); g.stroke(); g.setLineDash([]); } });
      g.restore();
      // the live camera's view: its area flashes red; the next camera's area is outlined
      if (!Y.loop) Board.markSpaces && Board.markSpaces(g, camIds(Y.cam).filter(id => !S(id).hidden), t, '#e8304a');
      else Board.markSpaces && Board.markSpaces(g, camIds(Y.cam), t, 'rgba(120,200,255,0.5)');
    },
    over(g, G, t) {
      const Y = G.spy;
      // laser beams across the live hall (between the spaces, so you can still read them)
      LASER.forEach(k => { const B = BD.BRANCHES[k], on = live(G, k), segs = [[S(B.a), S(B.ids[0])], [S(B.ids[0]), S(B.ids[1])], [S(B.ids[1]), rim(S(B.ids[1]))], [rim(S(B.ids[3])), S(B.ids[3])], [S(B.ids[3]), S(B.ids[4])], [S(B.ids[4]), S(B.b)]];
        for (let q = 0; q < segs.length; q++) { const [a, b] = segs[q], ang = Math.atan2(b.y - a.y, b.x - a.x), nx = -Math.sin(ang), ny = Math.cos(ang);
          for (const f of [0.38, 0.62]) { const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
            g.fillStyle = '#2a3044'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(x + nx * 44 * sd, y + ny * 44 * sd, 9, 0, 7); g.fill(); }
            if (on) { const fl = 0.7 + 0.3 * Math.sin(t * 30 + q + f * 9); g.save(); g.strokeStyle = `rgba(255,40,60,${fl})`; g.shadowColor = '#ff2a3a'; g.shadowBlur = 16; g.lineWidth = 5; g.beginPath(); g.moveTo(x + nx * 44, y + ny * 44); g.lineTo(x - nx * 44, y - ny * 44); g.stroke(); g.restore(); } } }
        const m = S(B.ids[0]), dx = m.x - CX, dy = m.y - CY, l = Math.hypot(dx, dy) || 1;
        g.save(); g.font = '900 22px Arial'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#0a0e1a'; const tx = on ? '🔴 LASERS ON' : '⚫ LASERS OFF', x = m.x + dy / l * 110, y = m.y - dx / l * 70 + 90; g.strokeText(tx, x, y); g.fillStyle = on ? '#ff6a7a' : '#a8b4cc'; g.fillText(tx, x, y); g.restore(); });
      // a zap flash where someone tripped the lasers
      if (Y.zap) { Y.zap.t += 1 / 60; const s = S(Y.zap.id); g.save(); g.globalAlpha = Math.max(0, 1 - Y.zap.t); MGH.glow(g, s.x, s.y - 30, 140, 'rgba(255,60,80,0.9)'); g.restore(); if (Y.zap.t > 1) Y.zap = null; }
    },
    top(g, G, t) {
      const Y = G.spy;
      // security cameras on the fence, one per area; the live one sweeps a red cone
      for (let k = 0; k < 4; k++) { const s = S(k * 10 + 5), dx = s.x - CX, dy = s.y - CY, l = Math.hypot(dx, dy) || 1, x = s.x + dx / l * 150, y = s.y + dy / l * 110 - 40, livek = k === Y.cam && !Y.loop, nxt = k === Y.camNext;
        const ang = Math.atan2(-dy, -dx) + (livek ? Math.sin(t * 1.2) * 0.5 : 0);
        if (livek) { g.save(); const cg = g.createRadialGradient(x, y, 10, x, y, 520); cg.addColorStop(0, 'rgba(255,60,80,0.32)'); cg.addColorStop(1, 'rgba(255,60,80,0)'); g.fillStyle = cg; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 520, ang - 0.42, ang + 0.42); g.closePath(); g.fill(); g.restore(); }
        g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = '#c8d0e0'; MGH.rr(g, -16, -16, 52, 32, 6); g.fill(); g.strokeStyle = '#0a0e1a'; g.lineWidth = 3; MGH.rr(g, -16, -16, 52, 32, 6); g.stroke();
        g.fillStyle = '#0a0e1a'; g.beginPath(); g.arc(36, 0, 11, 0, 7); g.fill(); g.fillStyle = livek && Math.sin(t * 6) > 0 ? '#ff2a3a' : '#3a4460'; g.beginPath(); g.arc(-6, -8, 5, 0, 7); g.fill(); g.restore();
        g.fillStyle = '#5a6480'; g.fillRect(x - 3, y + 14, 6, 30);
        if (livek || nxt) { g.save(); g.font = '900 20px Arial'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#0a0e1a'; const tx = livek ? '📸 LIVE' : '📸 next'; g.strokeText(tx, x, y - 30); g.fillStyle = livek ? '#ff6a7a' : '#c8d0e0'; g.fillText(tx, x, y - 30); g.restore(); } }
      // camera flash at round end
      if (Y.snap > 0) { Y.snap = Math.max(0, Y.snap - 1 / 40); g.save(); g.globalAlpha = Y.snap * 0.6; g.fillStyle = '#fff'; g.fillRect(-400, -400, 3600, 2500); g.restore(); }
      // lockdown: shutters over every corridor entrance
      if (Y.locked) BD.BRANCHES.forEach(B => { const A = S(B.a), Z = S(B.ids[0]), mx = (A.x + Z.x) / 2, my = (A.y + Z.y) / 2, ang = Math.atan2(Z.y - A.y, Z.x - A.x);
        g.save(); g.translate(mx, my); g.rotate(ang + Math.PI / 2); g.fillStyle = '#8a94b0'; g.fillRect(-56, -14, 112, 28); g.fillStyle = '#ffd84a'; for (let q = 0; q < 6; q++) { g.beginPath(); g.moveTo(-56 + q * 20, -14); g.lineTo(-46 + q * 20, -14); g.lineTo(-56 + q * 20 + 20, 14); g.lineTo(-66 + q * 20 + 20, 14); g.closePath(); g.fill(); } g.strokeStyle = '#0a0e1a'; g.lineWidth = 3; g.strokeRect(-56, -14, 112, 28); g.restore(); });
      // a helicopter carrying an agent between helipads
      if (Y.heli) { Y.heli.t = Math.min(1, Y.heli.t + 1 / 80); const q = Y.heli.t, x = Y.heli.from.x + (Y.heli.to.x - Y.heli.from.x) * q, y = Y.heli.from.y + (Y.heli.to.y - Y.heli.from.y) * q - Math.sin(q * Math.PI) * 260 - 80;
        g.save(); g.translate(x, y); g.fillStyle = '#2a3044'; g.beginPath(); g.ellipse(0, 0, 60, 30, 0, 0, 7); g.fill(); g.fillRect(40, -6, 80, 10); g.fillStyle = '#9adcff'; g.beginPath(); g.ellipse(-24, -4, 22, 16, 0, 0, 7); g.fill();
        g.strokeStyle = '#c8d0e0'; g.lineWidth = 5; g.beginPath(); const a = t * 40; g.moveTo(-Math.cos(a) * 90, -36); g.lineTo(Math.cos(a) * 90, -36); g.stroke(); g.beginPath(); g.moveTo(-30, 34); g.lineTo(30, 34); g.stroke(); g.restore(); }
      // the alarm flashes the whole compound red
      if (Y.flash > 0) { g.save(); g.globalAlpha = Math.min(0.35, Y.flash * 0.3) * (0.5 + 0.5 * Math.sin(t * 14)); g.fillStyle = '#ff1a2a'; g.fillRect(-400, -400, 3600, 2500); g.restore(); }
    },
  };
  BD.MAPS.spy = MAP;

  // ---------------------------------------------------------------- scenery: a night sky over the mountains, a compound floor
  MAP.theme.paint = function (g) {
    const W = 1280, H = 720, sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0a1024'); sky.addColorStop(0.5, '#141c3a'); sky.addColorStop(1, '#060810'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 120; k++) { const x = (k * 137) % W, y = (k * 71) % 300, r = (k % 5) * 0.4 + 0.6; g.fillStyle = `rgba(255,255,255,${0.3 + (k % 3) * 0.2})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    MGH.glow(g, 1080, 110, 120, 'rgba(220,230,255,0.4)'); g.fillStyle = '#e8ecff'; g.beginPath(); g.arc(1080, 110, 44, 0, 7); g.fill();
    g.fillStyle = '#0e1428'; g.beginPath(); g.moveTo(0, 420); [[120, 300], [260, 380], [420, 250], [560, 360], [700, 280], [860, 390], [1000, 260], [1140, 350], [1280, 300]].forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    // searchlight beams in the sky
    g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, a] of [[220, -1.2], [1050, -1.9]]) { const gr = g.createLinearGradient(x, H, x + Math.cos(a) * 700, H + Math.sin(a) * 700); gr.addColorStop(0, 'rgba(200,220,255,0.18)'); gr.addColorStop(1, 'rgba(200,220,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, H); g.lineTo(x + Math.cos(a - 0.08) * 900, H + Math.sin(a - 0.08) * 900); g.lineTo(x + Math.cos(a + 0.08) * 900, H + Math.sin(a + 0.08) * 900); g.closePath(); g.fill(); } g.restore();
    const v = g.createRadialGradient(640, 360, 280, 640, 360, 820); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  };
  MAP.theme.ground = function (g, G, t) {
    // dark grass outside, concrete inside the fence
    g.fillStyle = '#16241c'; g.fillRect(-300, -300, 3400, 2300);
    g.fillStyle = '#2a3042'; g.beginPath(); for (let i = 0; i <= 40; i++) { const s = S(i % 40), dx = s.x - CX, dy = s.y - CY, l = Math.hypot(dx, dy) || 1; g.lineTo(s.x + dx / l * 70, s.y + dy / l * 70); } g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.04)'; g.lineWidth = 2; for (let x = 300; x < 2500; x += 120) { g.beginPath(); g.moveTo(x, 150); g.lineTo(x, 1500); g.stroke(); } for (let y = 160; y < 1500; y += 120) { g.beginPath(); g.moveTo(240, y); g.lineTo(2560, y); g.stroke(); }
    // landmarks inside each area
    const at = k => { const s = S(k * 10 + 5), dx = s.x - CX, dy = s.y - CY, l = Math.hypot(dx, dy) || 1; return { x: s.x - dx / l * 250, y: s.y - dy / l * 170 }; };
    { const p = at(0); g.save(); g.translate(p.x - 240, p.y); g.fillStyle = '#5a6480'; g.fillRect(-8, -10, 16, 60); g.save(); g.rotate(Math.sin(t * 0.8) * 0.6); g.fillStyle = '#c8d0e0'; g.beginPath(); g.ellipse(0, -20, 44, 22, 0, Math.PI, 0); g.fill(); g.strokeStyle = '#0a0e1a'; g.lineWidth = 3; g.stroke(); g.restore(); g.restore(); }
    { const p = at(2); g.save(); g.translate(p.x + 260, p.y - 20); g.fillStyle = '#0e3a6a'; MGH.rr(g, -110, -50, 220, 100, 20); g.fill(); g.strokeStyle = '#8a94b0'; g.lineWidth = 6; MGH.rr(g, -110, -50, 220, 100, 20); g.stroke();
      g.strokeStyle = 'rgba(120,200,255,0.4)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = -90; x <= 90; x += 10) g.lineTo(x, -20 + k * 20 + Math.sin(x * 0.08 + t * 2 + k) * 4); g.stroke(); }
      const fx = Math.sin(t * 0.7) * 70; g.fillStyle = '#5a6a80'; g.beginPath(); g.moveTo(fx - 12, 6); g.lineTo(fx + 4, -24); g.lineTo(fx + 14, 6); g.closePath(); g.fill(); g.restore(); }
    { const p = at(3); g.save(); g.translate(p.x - 20, p.y + 240); g.fillStyle = '#c8202a'; MGH.rr(g, -60, -20, 120, 36, 14); g.fill(); g.fillStyle = '#9adcff'; MGH.rr(g, -24, -36, 52, 22, 8); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(-34, 18, 12, 0, 7); g.arc(34, 18, 12, 0, 7); g.fill(); g.restore(); }
    { const p = at(1); g.save(); g.translate(p.x, p.y - 220); for (let k = 0; k < 3; k++) { const x = -60 + k * 60, c = ['#4aff9a', '#c88aff', '#5ad8ff'][k]; g.fillStyle = '#c8d0e0'; g.fillRect(x - 6, -50, 12, 20); g.fillStyle = c; g.beginPath(); g.moveTo(x - 6, -30); g.lineTo(x - 22, 20); g.lineTo(x + 22, 20); g.lineTo(x + 6, -30); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(x + Math.sin(t * 2 + k) * 6, -6 - ((t * 20 + k * 10) % 30), 4, 0, 7); g.fill(); } g.restore(); }
    // helipad circles under every helipad
    BD.spaces.forEach(s => { if (s.type !== 'heli' || s.hidden) return; g.save(); g.fillStyle = '#3a4460'; g.beginPath(); g.arc(s.x, s.y, 92, 0, 7); g.fill(); g.strokeStyle = '#ffd84a'; g.lineWidth = 6; g.beginPath(); g.arc(s.x, s.y, 84, 0, 7); g.stroke(); g.restore(); });
    // a searchlight sweeping the yard
    g.save(); const a = t * 0.5, sx = CX + Math.cos(a) * 900, sy = CY + Math.sin(a * 1.3) * 520, sl = g.createRadialGradient(sx, sy, 10, sx, sy, 200); sl.addColorStop(0, 'rgba(255,255,220,0.18)'); sl.addColorStop(1, 'rgba(255,255,220,0)'); g.fillStyle = sl; g.beginPath(); g.ellipse(sx, sy, 200, 130, 0, 0, 7); g.fill(); g.restore();
  };

  // ---------------------------------------------------------------- engine hooks
  const P2 = BoardGame.prototype;
  // a laser trip ends your move on the spot (no landing)
  const move0 = P2.move;
  P2.move = async function (i, steps) {
    if (this.map !== 'spy') return move0.call(this, i, steps);
    const p = this.P(i);
    if (steps > 0 && this.previewLanding) this.previewLanding(i, steps);
    for (let s = 0; s < steps; s++) {
      this.chk();
      const left = steps - s - 1, nx = S(p.pos).nx;
      p.pos = nx.length > 1 ? await this.pickPath(i, p.pos, left + 1) : nx[0]; p.st.moved++;
      Board.ui.steps = { i, left }; await Board.hop(i); Sfx.step();
      if (this.spy.stop) { this.spy.stop = false; Board.ui.steps = null; Board.ui.landPrev = null; this.midas = false; return; }
      const sp = S(p.pos);
      if (this.midas) { const q = this.players.find(q2 => q2.i !== i && q2.pos === p.pos && q2.stars > 0); if (q) { this.midas = false; q.stars--; p.stars++; q.st.bad += 2; Sfx.star(); await Board.banner(`👑 ${p.name}'s golden touch!`, `${q.name} hands over a star!`, 1800); } }
      if (left === 0) break;
      if (sp.type === 'bank') { await this.payDebt(i); if (sp.bank === this.starBank && !this.noBankStar) await this.starOffer(i); await this.shop(i); }
      if (sp.type === 'gate') { if (sp.owner === i) await this.holdVisit(i); else await this.raidOffer(i, sp.owner); }
    }
    Board.ui.steps = null; Board.ui.landPrev = null; this.midas = false;
    const sp = S(p.pos);
    if (sp.type === 'bank') { await this.payDebt(i); if (sp.bank === this.starBank && !this.noBankStar) await this.starOffer(i); }
    if (sp.type === 'gate') { if (sp.owner === i) await this.holdVisit(i); else await this.raidOffer(i, sp.owner); }
    await this.land(i);
  };
  // choosing a way: the perimeter or a corridor; from the vault, any corridor out. Live lasers are shown plainly.
  const pp0 = P2.pickPath;
  P2.pickPath = async function (i, pos, steps) {
    if (this.map !== 'spy') return pp0.call(this, i, pos, steps);
    const sp = S(pos), p = this.P(i), H = hub(), wantVault = p.codes >= 3 && !this.spy.locked, star = this.starBank * 10 + 5, goal = wantVault ? H : star;
    const opts = sp.nx.map(n => { const s = S(n), k = s.branch, las = k !== undefined && LASER.includes(k), on = las && live(this, k) && !hidden(this, p);
      const where = k === undefined ? '🛣️ Perimeter road' : pos === H ? `${PATHS[k][0]} ${PATHS[k][1]} → ${Board.area(k)}` : `${PATHS[k][0]} ${PATHS[k][1]} → 🔐 Vault`;
      return { label: where + (las ? (on ? ' — 🔴 LASERS ON!' : ' — ⚫ lasers off') : ''), value: n, desc: `${BD.dist(n, star) + 1} spaces to the ⭐ from here.${wantVault ? ` ${BD.dist(n, H) + 1} to the 🔐 Vault.` : ''}`, on }; });
    const bot = () => { const sc = o => BD.dist(o.value, goal) + (o.on ? 60 : 0) + (Math.random() < 0.15 ? R.int(0, 6) : 0); return opts.slice().sort((a, b) => sc(a) - sc(b))[0].value; };
    return Board.forkPick(i, pos, opts, bot, steps);
  };
  // turns: missions are checked when your turn ends, and the lasers swap
  const turn0 = P2.turn;
  P2.turn = async function (i) {
    if (this.map !== 'spy') return turn0.call(this, i);
    const p = this.P(i); p.sf = {}; this.spy.justCracked = false;
    const r = await turn0.call(this, i);
    this.spy.turns++; await missionCheck(this, i);
    return r;
  };
  // the board items
  const use0 = P2.useItem;
  P2.useItem = async function (i, id) {
    const p = this.P(i), take = () => { const k = p.items.indexOf(id); if (k >= 0) p.items.splice(k, 1); };
    if (id === 'disguise') { take(); p.disguise = this.round + 1; Sfx.pop(); await say('🥸 Disguise on!', `Lasers and cameras ignore ${p.name} for 2 rounds.`, 1600); return; }
    if (id === 'grapple') { take(); p.pos = hub(); Board.snap(i); Sfx.whoosh(true); await say('🪝 THWIP!', `${p.name} zips across the rooftops straight into the Vault!`, 1500);
      if (p.codes >= 3) await crack(this, i); else await say('🔐 The Vault', `Locked tight — ${p.name} has ${p.codes} of 3 code pieces.`, 1300); if (p.sf) p.sf.vault = true; return; }
    return use0.call(this, i, id);
  };
  const tp0 = BoardAI.turnPick.bind(BoardAI);
  BoardAI.turnPick = function (G, i) {
    const p = G.P(i);
    if (G.map === 'spy') {
      if (p.items.includes('grapple') && p.codes >= 3 && BD.dist(p.pos, hub()) > 4) return 'grapple';
      if (p.items.includes('disguise') && !hidden(G, p) && camIds(G.spy.cam).includes(p.pos)) return 'disguise';
    }
    return tp0(G, i);
  };
  // names, the scoundrel never sits in a laser hall, and clean-up for other boards
  const start0 = Board.start;
  Board.start = function (players, opts = {}) {
    const r = start0.call(this, players, opts), G = this.game;
    if (G && G.map === 'spy') {
      BD.BRANCHES.forEach((B, k) => { B.icon = PATHS[k][0]; B.name = PATHS[k][1]; }); BD.BANK_NAMES = AREAS.map(a => `${a[1]} bank`); BD.AREA_SHORT = AREAS.map(a => `${a[0]} ${a[1]}`);
      halls().forEach(id => { if (S(id).type !== 'laser') { const v = S(BD.BRANCHES[1].ids[1]); if (S(id).type === 'scoundrel' && v) v.type = 'scoundrel'; S(id).type = 'laser'; } });
      S(hub()).type = 'vault'; S(hub()).junction = false;
    }
    return r;
  };
  // the dossier strip beside every player card: code pieces and current mission
  const draw0 = Board.draw;
  Board.draw = function (g, dt) {
    draw0.call(this, g, dt);
    const G = this.game; if (!G || G.map !== 'spy' || this.help || this.mapView || Shell.screen !== 'board') return;
    const pos = [[12, 112], [1012, 112], [12, 578], [1012, 578]];
    G.players.forEach((p, i) => { const [x, y] = pos[i];
      g.save(); g.fillStyle = 'rgba(8,12,26,0.85)'; Shell.rr(g, x, y, 256, 30, 10); g.fill(); g.strokeStyle = p.codes >= 3 ? '#ffe680' : 'rgba(90,216,255,0.6)'; g.lineWidth = 2; Shell.rr(g, x, y, 256, 30, 10); g.stroke();
      g.font = 'bold 14px Arial'; g.textAlign = 'left'; g.fillStyle = p.codes >= 3 ? '#ffe680' : '#5ad8ff'; g.fillText(`🔑${p.codes}/3`, x + 8, y + 20);
      g.fillStyle = '#e8f0ff'; g.font = 'bold 12px Arial'; let tx = '🎯 ' + (p.mission ? p.mission.txt : ''); while (g.measureText(tx).width > (hidden(G, p) ? 166 : 188) && tx.length > 4) tx = tx.slice(0, -2) + '…'; g.fillText(tx, x + 60, y + 20);
      if (hidden(G, p)) { g.font = '16px Arial'; g.fillText('🥸', x + 234, y + 21); }
      g.restore(); });
  };
  // forecasts and the guide
  const fc0 = Board.forecast;
  if (fc0) Board.forecast = G => { const f = fc0(G); if (G && G.map === 'spy') { const Y = G.spy;
    f.unshift(`📸 Live camera on ${Board.area(Y.cam)} — anyone there at round end is spotted (−3)`);
    f.push(`🔴 ${PATHS[live(G, 0) ? 0 : 2][1]} is LIVE — the laser halls swap after every turn${Y.killed ? ' (both OFF this round: hacked!)' : ''}`);
    f.push(Y.locked ? '🔒 LOCKDOWN: the corridors are sealed this round' : `🚨 Alarm ${Y.alarm}/5 — at 5 the compound goes into LOCKDOWN`);
    f.push(`📸 Next round the camera turns to ${Board.area(Y.camNext)}`);
    const ready = G.players.filter(p => p.codes >= 3); if (ready.length) f.unshift(`🔐 ${ready.map(p => p.name).join(', ')} ${ready.length > 1 ? 'have' : 'has'} all 3 code pieces — heading for the Vault!`); } return f; };
  const gp0 = Board.guidePages;
  Board.guidePages = G => { const base = gp0(G); if (!G || G.map !== 'spy') return base; return [
    ['🕶️', 'Shadow Compound', 'A guarded compound at night. Your goal: collect 3 🔑 code pieces, then reach the 🔐 Vault in the middle (passing through counts) to crack it for a FREE STAR. Stars are still sold at the banks too.'],
    ['🔑', 'Code pieces', '💾 Intel drops give one. 💻 Terminals give one if you hack in. Every completed mission gives one. 🎭 Double Agents steal one. A lockdown takes one from everyone.'],
    ['🕵️', 'Secret missions', 'Your current mission is shown under your card. Complete it for +6 coins and a code piece, and a new mission arrives.'],
    ['🔴', 'Laser halls', 'Four corridors lead into the Vault and you can leave it by any of them. Two are laser halls: one is live at a time and they swap after every turn. Walk into a live one: −5 coins, the alarm rises and your move ends. Land in a dark one: +3 coins.'],
    ['📸', 'Cameras', 'One camera is live each round (shown with a red cone, and the next one is marked). Anyone in its area at round end is spotted: −3 coins and the alarm rises.'],
    ['🚨', 'Alarm & lockdown', 'Lasers, cameras, failed hacks and cracked vaults raise the alarm. At 5 the compound locks down: every corridor is sealed for a round and everyone loses a code piece.'],
    ['💻 🚁 🎒 🦈', 'Spaces', 'Terminal: hack it for a code piece plus a trick (kill the lasers, loop the cameras or wire-tap a rival). Helipad: fly to another helipad. Gadget Lab: a free gadget. Trapdoor: −4 coins.'],
    ['🥸 🪝', 'Board items', 'Disguise: lasers and cameras ignore you for 2 rounds. Grapple Gun: zip straight into the Vault.'],
  ].concat(base.slice(2)); };
})();
