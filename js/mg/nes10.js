'use strict';
// Batch 10:
//  • (Shadow Run moved to shadowrun.js)
//  • PRANK HOUSE (4 players) — sneak around a grumpy neighbour's house setting up pranks before he catches you.
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };

  // ====================================================================== PRANK HOUSE
  const HX0 = 150, HX1 = 1150, RW = (HX1 - HX0) / 3, FLOORS = [652, 452, 252], YARDX = 75;
  const STAIRS = [{ f: 0, x: 1085 }, { f: 1, x: 215 }]; // stairs from floor f up to f+1, standing spot x
  // three places the game can happen in — picked at random every time
  const LOCS = [
    { id: 'house', name: "THE GRUMP'S HOUSE", who: 'neighbour', rooms: [['Kitchen', 'Living Room', 'Hall'], ['Bathroom', 'Study', 'Laundry'], ['Bedroom', 'Gym', 'Attic']],
      walls: [['#f4e0b0', '#c8e0c0', '#e8d0c8'], ['#c0e0f0', '#e0d0f0', '#d8e8d0'], ['#f0d0e0', '#d0d8f0', '#e8dcc0']], roof: ['#a84a3a', '#8a3a2a'], ground: ['#6ac04a', '#5aa83a'], hill: '#8acc7a', tree: 'oak', floor: ['#9a6a3a', '#b8884a'] },
    { id: 'hotel', name: 'THE SEASIDE HOTEL', who: 'manager', rooms: [['Minibar', 'Lounge', 'Lobby'], ['Spa', 'Front Office', 'Laundry'], ['Suite', 'Fitness', 'Penthouse']],
      walls: [['#fff0d8', '#d8f0ec', '#f8e4c8'], ['#d0f0f8', '#f0e8d0', '#e4f0e0'], ['#f8e0e8', '#d8e8f8', '#fff4d8']], roof: ['#2a7ab8', '#1a5a90'], ground: ['#f0d890', '#e0c070'], hill: '#5ac0e8', tree: 'palm', floor: ['#d8c8a8', '#f0e4c8'] },
    { id: 'lodge', name: 'THE SKI LODGE', who: 'lodge keeper', rooms: [['Kitchen', 'Fireside', 'Boot Room'], ['Sauna', 'Study', 'Drying Room'], ['Bunk Room', 'Gym', 'Loft']],
      walls: [['#d8a878', '#c8986a', '#e0b888'], ['#e8c8a0', '#c8a078', '#d8b088'], ['#d0a070', '#e0b080', '#c89868']], roof: ['#f4f8ff', '#c8d8e8'], ground: ['#f4f8ff', '#dce8f4'], hill: '#c8dcf0', tree: 'pine', floor: ['#7a4a2a', '#9a6a3a'] },
  ];
  let LOC = LOCS[0], ROOMS = LOC.rooms, WALLCOL = LOC.walls;
  const ITEMS = { pepper: '🌶️', cushion: '💨', scissors: '✂️', dye: '🧪', glue: '🧴', itch: '🐜', marbles: '🔮', sock: '🧦',
    snake: '🐍', battery: '🪫', tack: '📌', ice: '🧊', ink: '🖋️', bubbles: '🫧', alarm: '⏰', grease: '🛢️', onion: '🧅', eyes: '👀', spring: '🌀', glitter: '✨', honey: '🍯', frog: '🐸' };
  // every spot has several possible pranks — a fresh mix each game
  const PRANKS = {
    fridge: [['pepper', 'HOT! HOT! HOT!'], ['snake', 'SNAAAKE!'], ['onion', 'ONION CAKE?!']],
    tv: [['scissors', 'NO SIGNAL?!'], ['battery', 'DEAD REMOTE?!'], ['eyes', "IT'S STARING!"]],
    chair: [['cushion', 'PFFFRT!'], ['tack', 'YEOWCH!'], ['spring', 'BOI-OING!']],
    shower: [['dye', "I'M BLUE!"], ['ice', 'FREEEEZING!'], ['glitter', 'SPARKLY?!']],
    desk: [['glue', 'STUCK!'], ['ink', 'INKY FACE!'], ['honey', 'STICKY!']],
    washer: [['sock', 'ALL PINK?!'], ['bubbles', 'BUBBLE FLOOD!']],
    bed: [['itch', 'ITCHY!!'], ['alarm', 'WHAT TIME IS IT?!'], ['frog', 'RIBBIT?!']],
    bike: [['marbles', 'WHOOAA!'], ['grease', 'SLIPPERY!']],
  };
  // prank spots: where the neighbour goes, what item sets a prank there
  const SPOTS = [
    { id: 'fridge', f: 0, x: 210, item: 'pepper', act: 'snacks', react: 'HOT! HOT! HOT!' },
    { id: 'tv', f: 0, x: 520, item: 'scissors', act: 'watches TV', react: 'NO SIGNAL?!' },
    { id: 'chair', f: 0, x: 620, item: 'cushion', act: 'sits down', react: 'PFFFRT!' },
    { id: 'shower', f: 1, x: 300, item: 'dye', act: 'showers', react: "I'M BLUE!" },
    { id: 'desk', f: 1, x: 640, item: 'glue', act: 'works', react: 'STUCK!' },
    { id: 'washer', f: 1, x: 950, item: 'sock', act: 'does laundry', react: 'ALL PINK?!' },
    { id: 'bed', f: 2, x: 330, item: 'itch', act: 'naps', react: 'ITCHY!!' },
    { id: 'bike', f: 2, x: 650, item: 'marbles', act: 'exercises', react: 'WHOOAA!' },
  ];
  const STASH = [{ f: 0, x: 300 }, { f: 0, x: 980 }, { f: 1, x: 470 }, { f: 1, x: 1040 }, { f: 2, x: 500 }, { f: 2, x: 980 }, { f: 2, x: 760 }];
  // one hiding place in every room
  const HIDES = [{ f: 0, x: 400, k: 'closet' }, { f: 0, x: 760, k: 'curtain' }, { f: 0, x: 880, k: 'closet' }, { f: 1, x: 400, k: 'basket' }, { f: 1, x: 770, k: 'shelf' }, { f: 1, x: 860, k: 'box' },
    { f: 2, x: 430, k: 'closet' }, { f: 2, x: 560, k: 'locker' }, { f: 2, x: 1070, k: 'box' }];
  // his day: the same routine over and over — plan your pranks around it
  let ROUTINE = ['fridge', 'tv', 'chair', 'shower', 'desk', 'washer', 'bike', 'bed'];
  const ACTICON = { fridge: '🍔', tv: '📺', chair: '🛋️', shower: '🚿', desk: '💻', washer: '🧺', bike: '🚲', bed: '😴' };
  const ACTNAME = { fridge: 'Snack', tv: 'TV', chair: 'Armchair', shower: 'Shower', desk: 'Work', washer: 'Laundry', bike: 'Workout', bed: 'Nap' };
  const ACT_T = 5, DUR = 120;
  const roomOf = x => clamp(Math.floor((x - HX0) / RW), 0, 2);

  MG.def({
    id: 'prankhouse', name: 'Prank House', type: 'Stealth', controls: 'Walk · UP/DOWN stairs · A grab / set prank · B hide', dur: DUR,
    rows: [['stick', 'Walk · UP / DOWN at the stairs'], ['a', 'Grab an item · HOLD at a prank spot to set the prank'], ['b', 'Hide in the wardrobe, closet, curtain, locker, basket or box — every room has one']],
    how: 'Sneak around a grumpy grown-up\'s place — a house, a seaside hotel or a ski lodge, picked at random! He sticks to a daily routine (it changes every game), shown top-left, so you know where he\'s headed next. The pranks change every game too. Grab a prank item (A) and carry it to the spot it belongs to — the spot shows the item it needs — then HOLD A to set the prank (+1). When the neighbour next uses that spot, the prank goes off: +3 for whoever set it! But if he SEES you in the same room, he chases you — get caught and you\'re thrown out into the yard (−1). Every room has a hiding place (B): wardrobes, closets, a curtain, a locker, a laundry basket, boxes. If he saw you dive in he\'ll come and search — hold your breath! No fighting here: you can\'t attack rivals or take what they carry — it\'s a race of sneaky wits. Most points wins.',
    wins: 'Most points after 120 seconds.',
    init(m, S) {
      LOC = R.pick(LOCS); ROOMS = LOC.rooms; WALLCOL = LOC.walls; S.loc = LOC.id;
      SPOTS.forEach(sp => { const [k, r] = R.pick(PRANKS[sp.id]); sp.item = k; sp.react = r; });
      ROUTINE = R.shuffle(ROUTINE.slice());
      S.nb = { f: 0, x: 700, face: -1, goal: null, task: 0, react: 0, chase: -1, chaseT: 0, path: null, said: '', saidT: 0, climb: null, rage: 0, ri: R.int(0, ROUTINE.length - 1), search: null };
      S.set = {}; S.items = []; S.fx = []; S.itemT = 0;
      S.p = [0, 1, 2, 3].map(i => ({ f: 0, x: YARDX - 30 + i * 0, y: 0, face: 1, item: null, hide: false, hideT: 0, setT: 0, stun: 0, pts: 0, climb: null, cd: 0, run: 0, out: 0, toss: null, grabT: 0, wait: i * 0.8 }));
      for (let q = 0; q < 4; q++) this.spawnItem(S);
      this.pickGoal(S);
    },
    spawnItem(S) {
      const need = SPOTS.filter(s => !S.set[s.id] && !S.items.some(it => it.k === s.item) && !S.p.some(P => P.item === s.item)).map(s => s.item);
      const free = STASH.filter(st => !S.items.some(it => it.f === st.f && it.x === st.x));
      if (!need.length || !free.length) return; const st = R.pick(free); S.items.push({ k: R.pick(need), f: st.f, x: st.x });
    },
    pickGoal(S) { const N = S.nb; if (N.goal) N.ri = (N.ri + 1) % ROUTINE.length; N.goal = SPOTS.find(s => s.id === ROUTINE[N.ri]); N.task = 0; },
    // walk an actor toward (f, x) using the stairs; returns true when there
    stepTo(A, f, x, sp, dt, climbT = 0.7) {
      if (A.climb) { A.climb.t += dt / climbT; if (A.climb.t >= 1) { A.f = A.climb.to; A.x = A.climb.x1; A.climb = null; } else { A.x = A.climb.x0 + (A.climb.x1 - A.climb.x0) * A.climb.t; } return false; }
      if (A.f !== f) { const up = f > A.f, S0 = STAIRS.find(s => s.f === (up ? A.f : A.f - 1)); const target = up ? S0.x : this.stairTopX(S0);
        if (Math.abs(A.x - target) > 4) { A.face = Math.sign(target - A.x); A.x += A.face * Math.min(sp * dt, Math.abs(target - A.x)); return false; }
        A.climb = { t: 0, to: up ? A.f + 1 : A.f - 1, x0: A.x, x1: up ? this.stairTopX(S0) : S0.x, up }; return false; }
      if (Math.abs(A.x - x) > 4) { A.face = Math.sign(x - A.x); A.x += A.face * Math.min(sp * dt, Math.abs(x - A.x)); return false; }
      return true;
    },
    stairTopX(S0) { return S0.f === 0 ? 985 : 315; },
    actorY(A) { if (A.climb) { const yA = FLOORS[A.climb.up ? A.climb.to - 1 : A.climb.to + 1], yB = FLOORS[A.climb.to]; return yA + (yB - yA) * A.climb.t; } return FLOORS[A.f]; },
    canSee(S, P) { const N = S.nb; if (P.hide || P.out > 0 || P.climb || N.climb || N.react > 0 || P.f !== N.f) return false; if (roomOf(P.x) !== roomOf(N.x)) return false; if (P.x < HX0) return false;
      return Math.sign(P.x - N.x) === N.face || Math.abs(P.x - N.x) < 40; },
    update(m, S, dt) {
      const N = S.nb; N.saidT -= dt; S.fx.forEach(f => { f.t += dt; }); S.fx = S.fx.filter(f => f.t < 1.4);
      S.itemT -= dt; if (S.itemT <= 0) { S.itemT = 4; if (S.items.length < 4) this.spawnItem(S); }
      // ---------------- the neighbour
      if (N.prank) { N.prank.t += dt; if (N.react <= 0) N.prank = null; }
      if (N.react > 0) { N.react -= dt; if (N.react <= 0) this.pickGoal(S); }
      else if (N.chase >= 0) { const P = S.p[N.chase];
        if (this.canSee(S, P) || (P.f === N.f && Math.abs(P.x - N.x) < 260 && !P.hide && P.out <= 0)) N.chaseT = 2; else N.chaseT -= dt;
        if (N.chaseT <= 0 || P.out > 0) { N.chase = -1; N.say = ''; }
        else { this.stepTo(N, P.f, P.x, 175, dt, 0.55); if (!N.climb && !P.climb && N.f === P.f && Math.abs(N.x - P.x) < 26) this.throwOut(m, S, N.chase); } }
      else if (N.search) { const Q = N.search; if (this.stepTo(N, Q.f, Q.x, 120, dt)) { Q.t += dt; if (Q.t > 0.5 && Math.floor(Q.t / 0.6) !== Math.floor((Q.t - dt) / 0.6)) N.face *= -1;
          if (Q.t > 2.6) { N.search = null; N.said = R.pick(['Must\'ve been the cat…', 'Hmph. Nobody.', 'I\'m hearing things…']); N.saidT = 1.8; } } }
      else if (N.goal) { const G = N.goal; if (this.stepTo(N, G.f, G.x, 95, dt)) { N.task += dt; N.face = G.id === 'fridge' || G.id === 'bed' ? -1 : G.id === 'washer' ? 1 : N.face || 1;
          if (N.task > 0.6 && S.set[G.id] !== undefined) { const who = S.set[G.id]; delete S.set[G.id]; S.p[who].pts += 3; N.react = 3.4; N.prank = { id: G.id, t: 0, x: G.x, c: m.players[who].color }; N.rage++; N.said = G.react; N.saidT = 2.4; S.fx.push({ k: 'boom', x: N.x, f: N.f, t: 0, c: m.players[who].color, txt: '+3' }); MGH.shake && MGH.shake(5); Sfx.boom(); }
          else if (N.task > ACT_T) this.pickGoal(S); } }
      // sees anyone?
      if (N.react <= 0 && N.chase < 0 && !(N.goal && N.goal.id === 'bed' && N.task > 0.8 && !N.search)) { const seen = S.p.findIndex(P => this.canSee(S, P)); if (seen >= 0) { N.chase = seen; N.chaseT = 2; N.said = R.pick(['HEY! YOU!', 'GET OUT OF MY HOUSE!', 'WHO\'S THERE?!']); N.saidT = 1.4; N.task = 0; N.search = null; if (!m.bot(seen)) Sfx.whistle ? Sfx.whistle() : Sfx.bad(); } }
      // ---------------- players
      S.p.forEach((P, i) => {
        P.cd -= dt; if (P.wait > 0) { P.wait -= dt; return; }
        P.grabT = Math.max(0, P.grabT - dt); P.hideT = clamp(P.hideT + (P.hide ? dt : -dt) * 5, 0, 1);
        if (P.toss) { P.toss.t += dt; if (P.toss.t > 1) P.toss = null; }
        if (P.out > 0) { P.out -= dt; if (P.out <= 0) { P.f = 0; P.x = YARDX; } return; }
        if (P.stun > 0) { P.stun -= dt; return; }
        const a = m.axis(i);
        if (P.climb) { this.stepTo(P, P.climb.to, P.climb.x1, 0, dt, 0.5); return; }
        if (P.hide) { if (m.pressed(i, 'b') || Math.abs(a.x) > 0.6) P.hide = false; return; }
        // stairs
        const st = STAIRS.find(s => s.f === P.f && Math.abs(P.x - s.x) < 26), sd = STAIRS.find(s => s.f === P.f - 1 && Math.abs(P.x - this.stairTopX(s)) < 26);
        if (a.y < -0.6 && st) { P.climb = { t: 0, to: P.f + 1, x0: P.x, x1: this.stairTopX(st), up: true }; P.setT = 0; return; }
        if (a.y > 0.6 && sd) { P.climb = { t: 0, to: P.f - 1, x0: P.x, x1: sd.x, up: false }; P.setT = 0; return; }
        const sx = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0; if (sx) { P.face = sx; P.setT = 0; }
        const nx = clamp(P.x + sx * 165 * dt, P.f === 0 ? 30 : HX0 + 14, HX1 - 14); P.run += Math.abs(nx - P.x); P.x = nx;
        // A: grab, swap, or hold to set a prank
        const spot = SPOTS.find(s => s.f === P.f && Math.abs(s.x - P.x) < 34 && S.set[s.id] === undefined && P.item === s.item);
        if (spot && m.held(i, 'a')) { P.setT += dt; if (P.setT >= 1.2) { S.set[spot.id] = i; P.item = null; P.setT = 0; P.pts += 1; S.fx.push({ k: 'set', x: spot.x, f: spot.f, t: 0, c: m.players[i].color, txt: '+1' }); if (!m.bot(i)) Sfx.coin(); } }
        else { P.setT = 0;
          if (m.pressed(i, 'a')) { const it = S.items.find(it => it.f === P.f && Math.abs(it.x - P.x) < 30); if (it) { const old = P.item; P.item = it.k; P.grabT = 0.35; S.items.splice(S.items.indexOf(it), 1); if (old) S.items.push({ k: old, f: it.f, x: it.x }); if (!m.bot(i)) Sfx.pop(); } } }
        // B: hide (no attacking rivals, and nobody can take what another player carries)
        if (m.pressed(i, 'b') && P.cd <= 0) { const H = HIDES.find(h => h.f === P.f && Math.abs(h.x - P.x) < 30 && !S.p.some(Q => Q !== P && Q.hide && Q.f === h.f && Math.abs(Q.x - h.x) < 30));
          if (H) { P.hide = true; P.x = H.x; P.setT = 0; if (!m.bot(i)) Sfx.tone(220, 0.08, 'triangle', 0.04, 160);
            if (N.chase === i) { N.chase = -1; N.search = { f: H.f, x: H.x + (N.x < H.x ? -34 : 34), t: 0 }; N.said = 'Where did you go…?'; N.saidT = 1.6; } } }
      });
    },
    dropItem(S, Q) { const free = STASH.filter(st => !S.items.some(it => it.f === st.f && it.x === st.x)); const st = free.find(s => s.f === Q.f) || R.pick(free.length ? free : STASH); S.items.push({ k: Q.item, f: st.f, x: st.x }); Q.item = null; },
    throwOut(m, S, i) { const P = S.p[i], N = S.nb; P.pts = Math.max(0, P.pts - 1); if (P.item) this.dropItem(S, P); P.toss = { t: 0, x0: P.x, y0: this.actorY(P) }; P.out = 2.6; P.setT = 0; P.hide = false; P.climb = null; N.chase = -1; N.said = 'AND STAY OUT!'; N.saidT = 1.6; N.react = 1.2;
      S.fx.push({ k: 'out', x: P.x, f: P.f, t: 0, c: m.players[i].color, txt: '-1' }); if (!m.bot(i)) Sfx.bad(); MGH.shake && MGH.shake(4); },
    bot(m, S, i) {
      const v = m.vin[i], P = S.p[i], N = S.nb; v.a = false; v.b = false; v.ax = 0; v.ay = 0; if (P.out > 0 || P.stun > 0 || P.climb || P.wait > 0) return;
      P.think = (P.think || 0) - 1 / 60;
      const sameRoom = (f, x) => N.f === f && !N.climb && roomOf(N.x) === roomOf(x) && x >= HX0;
      const danger = (f, x) => sameRoom(f, x) && (Math.sign(x - N.x) === N.face || Math.abs(x - N.x) < 60) && N.react <= 0;
      // being chased: run to the nearest hiding place on this floor (or keep running)
      if (N.chase === i || (P.hide && (sameRoom(P.f, P.x) || N.chase === i))) { if (P.hide) return; const H = HIDES.filter(h => h.f === P.f).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0];
        if (H && Math.abs(H.x - P.x) < 28) { v.b = !m.prev[i].b; return; } if (H) { v.ax = Math.sign(H.x - P.x); return; } v.ax = Math.sign(P.x - N.x) || 1; return; }
      if (P.hide) { if (!sameRoom(P.f, P.x) && N.chase !== i && !(N.search && N.search.f === P.f)) v.ax = 1; return; }
      // choose a target
      let tf, tx, act = null;
      if (P.item) { const sp = SPOTS.find(s => s.item === P.item && S.set[s.id] === undefined); if (sp) { tf = sp.f; tx = sp.x; act = 'set'; } }
      if (!act) { const it = S.items.filter(it => SPOTS.some(s => s.item === it.k && S.set[s.id] === undefined)).sort((a, b) => (Math.abs(a.f - P.f) * 500 + Math.abs(a.x - P.x)) - (Math.abs(b.f - P.f) * 500 + Math.abs(b.x - P.x)))[0]; if (it) { tf = it.f; tx = it.x; act = 'grab'; } }
      if (!act) { tf = P.f; tx = P.x; }
      // don't walk into the neighbour's view
      if (danger(tf, tx) && P.f === tf && roomOf(P.x) !== roomOf(tx)) return;
      if (danger(P.f, P.x)) { const H = HIDES.filter(h => h.f === P.f && roomOf(h.x) === roomOf(P.x))[0]; if (H && Math.abs(H.x - P.x) < 28) { v.b = !m.prev[i].b; return; } v.ax = H ? Math.sign(H.x - P.x) : Math.sign(P.x - N.x) || 1; return; }
      if (P.f !== tf) { const up = tf > P.f, S0 = STAIRS.find(s => s.f === (up ? P.f : P.f - 1)), sx = up ? S0.x : this.stairTopX(S0);
        if (Math.abs(P.x - sx) > 12) { v.ax = Math.sign(sx - P.x); return; } v.ay = up ? -1 : 1; return; }
      if (Math.abs(P.x - tx) > 14) { v.ax = Math.sign(tx - P.x); return; }
      if (act === 'set') { if (sameRoom(P.f, P.x)) return; v.a = true; return; }
      if (act === 'grab') v.a = !m.prev[i].a;
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { const P = S.p[i]; return `⭐ ${P.pts}${P.item ? ' ' + ITEMS[P.item] : ''}`; },
    // ---------------- prank animations: how the neighbour's body moves while a prank goes off
    prankPose(PR, t) { const p = PR.t, H = (nx, ny, nd, fx, fy, fd) => ({ n: { x: nx, y: ny, d: nd, o: false, m: false }, f: { x: fx, y: fy, d: fd, o: false, m: false } });
      switch (PR.id) {
        case 'fridge': return { dy: -Math.abs(Math.sin(p * 9)) * 22, rot: Math.sin(p * 18) * 0.08, hands: H(-0.9, -1.4 + Math.sin(p * 20) * 0.2, 200, 0.7, -1.4 - Math.sin(p * 20) * 0.2, 160) };
        case 'tv': return { dx: Math.sin(p * 30) * 3, hands: p < 1.4 ? H(-1.4, -0.6 + Math.sin(p * 24) * 0.5, 180, 0.8, -1.5, 120) : H(-1.2, -1.6, 200, 1.0, -1.6, 160) };
        case 'chair': { const up = p < 0.35 ? 0 : p < 1.3 ? Math.sin((p - 0.35) / 0.95 * Math.PI) : 0; return { dy: (p < 0.35 ? 14 : 0) - up * 120, rot: up * Math.sin(p * 10) * 0.5, hands: H(-1.3, -1.6, 220, 1.1, -1.6, 140) }; }
        case 'shower': return { dx: Math.sin(p * 6) * 4, hands: H(-1.2, -1.2, 200, 0.9, -1.3, 150) };
        case 'desk': { const pull = Math.max(0, Math.sin(p * 5)); return { dx: pull * 26, rot: pull * 0.25, hands: H(-1.9 - pull * 0.9, -0.2, 180, -1.6 - pull * 0.8, -0.1, 170) }; }
        case 'washer': return { dy: -Math.abs(Math.sin(p * 5)) * 10, hands: H(-1.2, -1.5, 200, 1.0, -1.5, 160) };
        case 'bed': { const lay = p < 0.6, j = lay ? 0 : Math.abs(Math.sin(p * 11)); return { dy: lay ? -38 : -j * 18, rot: lay ? -Math.PI / 2 : Math.sin(p * 14) * 0.12, hands: H(-0.6 + Math.sin(p * 22) * 0.4, -0.4, 140, 0.6, 0.2 + Math.cos(p * 22) * 0.4, 100) }; }
        case 'bike': { const f = Math.min(1, Math.max(0, (p - 0.3) / 0.45)); return { dx: f * 46, dy: -Math.sin(f * Math.PI) * 50 + f * 8, rot: f * Math.PI / 2, hands: H(-1.4, -1.5, 230, 1.2, -1.5, 130) }; }
      } return null; },
    // behind him: the furniture doing its thing
    prankBack(g, PR, x, y, t) { const p = PR.t, fy = y - 8;
      if (PR.id === 'tv') { const X = PR.x; for (let k = 0; k < 40; k++) { g.fillStyle = Math.random() < 0.5 ? '#ddd' : '#555'; g.fillRect(X - 28 + Math.random() * 54, fy - 80 + Math.random() * 36, 4, 2); } MGH.text(g, 'NO SIGNAL', X, fy - 58, 9, '#fff', 'center', 'bold');
        if (Math.sin(p * 20) > 0) { g.strokeStyle = '#ffe680'; g.lineWidth = 2; g.beginPath(); g.moveTo(X + 30, fy - 10); g.lineTo(X + 40, fy - 20); g.lineTo(X + 34, fy - 22); g.lineTo(X + 46, fy - 34); g.stroke(); } }
      if (PR.id === 'washer') for (let k = 0; k < 5; k++) { const q = (p * 0.9 + k * 0.21) % 1, X = PR.x + Math.sin(k * 2.3) * 20 + q * (k % 2 ? 70 : -70), Y = fy - 30 - Math.sin(q * Math.PI) * 120; g.save(); g.translate(X, Y); g.rotate(q * 6 + k); g.fillStyle = ['#ff8ac8', '#ff6ab0', '#ffb0d8'][k % 3]; g.fillRect(-12, -9, 24, 18); g.fillRect(-18, -9, 8, 8); g.fillRect(10, -9, 8, 8); g.restore(); }
      if (PR.id === 'bike') for (let k = 0; k < 7; k++) { const X = PR.x - 20 + k * 14 + p * 60 * (k % 2 ? 1 : 0.6); g.fillStyle = ['#8ad0ff', '#ff8a8a', '#a8ff8a', '#ffe680'][k % 4]; g.beginPath(); g.arc(X, fy - 4, 4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(X - 1, fy - 5, 1.4, 0, 7); g.fill(); }
      if (PR.id === 'desk') { g.fillStyle = 'rgba(240,240,220,0.9)'; g.beginPath(); g.ellipse(PR.x - 10, fy - 48, 22, 5, 0, 0, 7); g.fill(); }
    },
    // in front: fire, farts, dye, ants, stars…
    prankFront(g, PR, x, y, t, ps) { const p = PR.t, hx = x + (ps ? ps.dx || 0 : 0), hy = y + (ps ? ps.dy || 0 : 0) - 30, a = Math.max(0, Math.min(1, (3.4 - p) / 0.5));
      g.save(); g.globalAlpha = a;
      if (PR.id === 'fridge') { for (let k = 0; k < 9; k++) { const q = (p * 2.2 + k / 9) % 1; g.fillStyle = q < 0.4 ? '#fff4a0' : q < 0.7 ? '#ff9a2a' : 'rgba(220,50,20,0.7)'; g.beginPath(); g.arc(hx - 22 - q * 90, hy + 6 + Math.sin(k * 3 + p * 20) * q * 16, 9 * (1 - q * 0.6), 0, 7); g.fill(); }
        for (const sx of [-1, 1]) { const q = (p * 1.5) % 1; g.fillStyle = `rgba(255,255,255,${0.7 * (1 - q)})`; g.beginPath(); g.arc(hx + sx * 22, hy - 26 - q * 30, 6 + q * 8, 0, 7); g.fill(); }
        g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255,90,90,0.5)'; g.beginPath(); g.arc(hx, hy - 4, 22, 0, 7); g.fill(); }
      if (PR.id === 'chair') { for (let k = 0; k < 6; k++) { const q = Math.min(1, Math.max(0, p - 0.3 - k * 0.06) * 1.2); if (q <= 0) continue; g.fillStyle = `rgba(150,200,80,${0.55 * (1 - q)})`; g.beginPath(); g.arc(PR.x + Math.sin(k * 2.4) * 30 * q, y - 30 - q * 60 - k * 4, 10 + q * 26, 0, 7); g.fill(); }
        if (p > 0.3 && p < 1.2) MGH.text(g, 'PFFFRT!', PR.x, y - 70, 22, '#6a8a2a', 'center', 'bold'); }
      if (PR.id === 'shower') { g.fillStyle = 'rgba(60,110,230,0.55)'; g.beginPath(); g.arc(hx, hy - 2, 24, 0, 7); g.fill(); for (let k = 0; k < 8; k++) { const q = (p * 1.4 + k / 8) % 1; g.fillStyle = 'rgba(50,100,230,0.8)'; g.beginPath(); g.ellipse(hx - 20 + k * 6, hy + 10 + q * 60, 2.5, 4, 0, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(60,110,230,0.45)'; g.beginPath(); g.ellipse(hx, y - 2, 30 + Math.min(p, 2) * 10, 6, 0, 0, 7); g.fill(); }
      if (PR.id === 'desk') { const pull = Math.max(0, Math.sin(p * 5)); g.strokeStyle = 'rgba(240,240,220,0.95)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(PR.x - 18 + k * 8, y - 54); g.quadraticCurveTo(PR.x + pull * 10, y - 50 + k * 3, hx - 34, hy + 34); g.stroke(); }
        g.strokeStyle = '#fff'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(hx + 26, hy - 10 + k * 10); g.lineTo(hx + 40, hy - 12 + k * 10); g.stroke(); } }
      if (PR.id === 'washer') { g.fillStyle = '#ff6ab0'; g.save(); g.translate(hx + 26, hy + 10); g.rotate(Math.sin(p * 8) * 0.3); g.fillRect(-14, -12, 28, 24); g.fillRect(-22, -12, 10, 10); g.fillRect(12, -12, 10, 10); g.restore(); }
      if (PR.id === 'bed') { for (let k = 0; k < 14; k++) { const ax = hx + Math.sin(k * 1.9 + p * 3) * 18, ay = hy + 10 + Math.cos(k * 2.7 + p * 4) * 30; g.fillStyle = '#1a1a1a'; g.beginPath(); g.ellipse(ax, ay, 2.6, 1.8, k, 0, 7); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(ax - 3, ay - 2); g.lineTo(ax + 3, ay + 2); g.moveTo(ax + 3, ay - 2); g.lineTo(ax - 3, ay + 2); g.stroke(); }
        if (p > 0.6) for (let k = 0; k < 3; k++) MGH.text(g, '~', hx + (k - 1) * 22, hy - 30 - Math.abs(Math.sin(p * 10 + k)) * 8, 18, '#c84a4a', 'center', 'bold'); }
      if (PR.id === 'bike' && p > 0.75) { for (let k = 0; k < 4; k++) { const an = p * 4 + k * Math.PI / 2; MGH.text(g, '⭐', hx + 40 + Math.cos(an) * 22, hy + 30 + Math.sin(an) * 8, 12, '#ffe680', 'center'); } }
      if (PR.id === 'tv' && p > 1.4) MGH.text(g, '😤', hx, hy - 40, 20, '#fff', 'center');
      // the prankster's colour marks who got him
      if (p < 1.2) { g.globalAlpha = a * (1 - p / 1.2); g.strokeStyle = PR.c; g.lineWidth = 4; g.beginPath(); g.arc(hx, hy, 40 + p * 40, 0, 7); g.stroke(); }
      g.restore();
    },
    // ---------------- what he's busy doing (eating, TV, reading, singing in the shower, typing, laundry, cycling, napping)
    actPose(id, p) { const H = (nx, ny, nd, fx, fy, fd) => ({ n: { x: nx, y: ny, d: nd, o: false, m: false }, f: { x: fx, y: fy, d: fd, o: false, m: false } });
      switch (id) {
        case 'fridge': { const c = (p % 1.6) / 1.6, eat = c > 0.55; return { hands: eat ? H(-0.55, -1.2 + Math.sin(p * 20) * 0.05, 200, 0.6, -0.2, 120) : H(-1.8, -0.4 - c * 1.2, 180, 0.7, -0.2, 120), mood: eat ? 'happy' : 'neutral', food: eat }; }
        case 'tv': return { hands: H(-1.7, -0.8 + Math.sin(p * 2) * 0.05, 180, 0.6, 0.1, 110), mood: Math.sin(p * 1.3) > 0.6 ? 'laugh' : 'neutral', remote: true };
        case 'chair': return { dy: -12, hands: H(-1.3, -0.6, 190, -0.7, -0.5, 170), mood: 'neutral', paper: true };
        case 'shower': return { hands: H(-0.6, -2.0 + Math.sin(p * 12) * 0.15, 230, 0.6, -2.0 - Math.sin(p * 12) * 0.15, 130), mood: 'happy', sing: true };
        case 'desk': return { hands: H(-1.55, -0.35 + (Math.sin(p * 22) > 0 ? 0.14 : 0), 180, -1.1, -0.3 + (Math.sin(p * 22) < 0 ? 0.14 : 0), 175), mood: 'grim' };
        case 'washer': return { rot: 0.32, dx: -6, hands: H(-1.5, 0.4 + Math.sin(p * 5) * 0.25, 160, -1.0, 0.5, 150), mood: 'neutral' };
        case 'bike': { const c = p * 9; return { dy: -24, hands: H(-1.5, -0.55, 180, -1.2, -0.45, 175), mood: 'effort', feet: [{ x: Math.cos(c) * 0.35, lift: 0.25 + Math.sin(c) * 0.25, tip: 0 }, { x: -Math.cos(c) * 0.35, lift: 0.25 - Math.sin(c) * 0.25, tip: 0 }] }; }
        case 'bed': return { dy: -30, dx: 6, rot: -Math.PI / 2, mood: 'sleepy', hands: H(-0.3, 0.2, 100, 0.4, 0.3, 80), zzz: true };
      } return null; },
    // ---------------- the house's walls, wallpaper, decor and stairs never change: drawn once into a picture
    houseLayer() { this._houses = this._houses || {}; if (this._houses[LOC.id]) return this._houses[LOC.id]; const cv = document.createElement('canvas'); cv.width = 2560; cv.height = 1440; const g = cv.getContext('2d'); g.scale(2, 2);
      for (let f = 0; f < 3; f++) for (let r = 0; r < 3; r++) { const x = HX0 + r * RW, y = FLOORS[f] - 200; g.fillStyle = WALLCOL[f][r]; g.fillRect(x, y, RW, 200);
        // wallpaper: stripes, dots or diamonds
        const pat = (f * 3 + r) % 3; g.fillStyle = 'rgba(0,0,0,0.045)';
        if (pat === 0) for (let q = x + 10; q < x + RW; q += 26) g.fillRect(q, y, 10, 200);
        else if (pat === 1) for (let q = x + 12; q < x + RW; q += 24) for (let w = y + 14; w < y + 190; w += 24) { g.beginPath(); g.arc(q + ((w / 24) % 2) * 12, w, 3, 0, 7); g.fill(); }
        else for (let q = x; q < x + RW; q += 30) for (let w = y + 10; w < y + 190; w += 30) { g.beginPath(); g.moveTo(q + 15, w); g.lineTo(q + 22, w + 7); g.lineTo(q + 15, w + 14); g.lineTo(q + 8, w + 7); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y + 128, RW, 4); g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(x, y + 132, RW, 60); // dado rail
        g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, y, RW, 8); // ceiling shadow
        g.fillStyle = LOC.floor[0]; g.fillRect(x, FLOORS[f] - 8, RW, 8); g.fillStyle = LOC.floor[1]; for (let q = x; q < x + RW; q += 40) g.fillRect(q, FLOORS[f] - 8, 38, 3);
        MGH.text(g, ROOMS[f][r], x + RW / 2, y + 22, 13, 'rgba(60,40,30,0.55)', 'center', 'bold');
        if (r > 0) { g.fillStyle = '#7a5a3a'; g.fillRect(x - 4, y, 8, 60); }
        // ceiling lamp + a picture frame per room
        g.fillStyle = '#5a4a3a'; g.fillRect(x + RW / 2 - 1, y, 2, 18); g.fillStyle = '#f4e6b8'; g.beginPath(); g.moveTo(x + RW / 2 - 14, y + 30); g.lineTo(x + RW / 2 + 14, y + 30); g.lineTo(x + RW / 2 + 7, y + 18); g.lineTo(x + RW / 2 - 7, y + 18); g.fill();
        const fx = x + [70, 260, 120, 230, 80, 200, 150, 90, 240][f * 3 + r], fy = y + 48; g.fillStyle = '#7a5030'; g.fillRect(fx - 22, fy - 16, 44, 34); g.fillStyle = ['#9ad0f0', '#f0c890', '#b8e0a0', '#e0b0d0'][(f + r) % 4]; g.fillRect(fx - 17, fy - 11, 34, 24);
        g.fillStyle = 'rgba(80,120,60,0.6)'; g.beginPath(); g.moveTo(fx - 17, fy + 13); g.lineTo(fx - 4, fy - 2); g.lineTo(fx + 6, fy + 6); g.lineTo(fx + 17, fy - 4); g.lineTo(fx + 17, fy + 13); g.fill();
        // a rug
        g.fillStyle = ['#c86a5a', '#5a8ac8', '#8ac85a', '#c8a85a'][(f * 2 + r) % 4] + '55'; g.beginPath(); g.ellipse(x + RW / 2, FLOORS[f] - 6, 90, 5, 0, 0, 7); g.fill(); }
      g.strokeStyle = '#5a3a2a'; g.lineWidth = 8; g.strokeRect(HX0, FLOORS[2] - 200, HX1 - HX0, 600);
      FLOORS.forEach(y => { g.fillStyle = '#6a4a2a'; g.fillRect(HX0, y - 4, HX1 - HX0, 8); });
      // stairs with banisters
      STAIRS.forEach(s2 => { const x0 = s2.x, x1 = this.stairTopX(s2), y0 = FLOORS[s2.f], y1 = FLOORS[s2.f + 1];
        g.fillStyle = 'rgba(90,58,32,0.35)'; g.beginPath(); g.moveTo(x0 - 14, y0); g.lineTo(x1 - 14, y1); g.lineTo(x1 + 14, y1); g.lineTo(x0 + 14, y0); g.fill();
        g.strokeStyle = '#7a5030'; g.lineWidth = 4; for (let q = 0; q <= 8; q++) { const x = x0 + (x1 - x0) * q / 8, y = y0 + (y1 - y0) * q / 8; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.stroke(); }
        g.strokeStyle = '#5a3a20'; g.lineWidth = 2; for (let q = 0; q <= 8; q++) { const x = x0 + (x1 - x0) * q / 8, y = y0 + (y1 - y0) * q / 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 30); g.stroke(); }
        g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0 - 30); g.lineTo(x1, y1 - 30); g.stroke(); });
      // kitchen wall clock spot, front door
      g.fillStyle = '#7a4a2a'; g.fillRect(HX0 - 4, FLOORS[0] - 110, 14, 104); g.fillStyle = '#ffcc33'; g.beginPath(); g.arc(HX0 + 6, FLOORS[0] - 58, 3, 0, 7); g.fill();
      this._houses[LOC.id] = cv; return cv; },
    // ---------------- hiding places (they shut, peek and tremble)
    drawHide(g, h, occ, t, col, search) { const x = h.x, y = FLOORS[h.f] - 8, q = occ ? occ.hideT : 0, sh = search ? Math.sin(t * 40) * 1.5 : 0;
      g.save(); g.translate(sh, 0);
      if (h.k === 'closet' || h.k === 'locker' || h.k === 'shelf') { const W = h.k === 'locker' ? 40 : 56, Hh = h.k === 'locker' ? 120 : 128;
        g.fillStyle = h.k === 'locker' ? '#6a8aa8' : h.k === 'shelf' ? '#7a5030' : '#9a6a40'; g.fillRect(x - W / 2, y - Hh, W, Hh); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x - W / 2, y - Hh, W, 6);
        if (h.k === 'shelf') { for (let k = 0; k < 4; k++) { g.fillStyle = '#5a3a20'; g.fillRect(x - W / 2 + 3, y - Hh + 8 + k * 30, W - 6, 4); for (let b = 0; b < 6; b++) { g.fillStyle = ['#c84a4a', '#4a7ac8', '#e8c84a', '#5aa85a'][(b + k) % 4]; g.fillRect(x - W / 2 + 5 + b * 8, y - Hh + 12 + k * 30 - (b % 3), 6, 22 + (b % 3)); } } }
        else { const open = occ ? 0 : 1 - q; g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(x - W / 2 + 4, y - Hh + 6, W - 8, Hh - 8);
          // the doors
          g.fillStyle = h.k === 'locker' ? '#7a9ab8' : '#b88050'; const dw = (W - 8) / 2 * (occ ? 1 : 0.92);
          g.fillRect(x - W / 2 + 4, y - Hh + 6, dw, Hh - 8); g.fillRect(x + W / 2 - 4 - dw, y - Hh + 6, dw, Hh - 8);
          if (h.k === 'locker') { g.fillStyle = 'rgba(0,0,0,0.4)'; for (let k = 0; k < 4; k++) g.fillRect(x - 12, y - Hh + 18 + k * 6, 24, 2); }
          g.fillStyle = '#ffd34d'; g.fillRect(x - 6, y - Hh / 2, 3, 10); g.fillRect(x + 3, y - Hh / 2, 3, 10); }
        if (occ) { const bl = Math.sin(t * 2.7 + x) > 0.95 ? 0.2 : 1, ey = h.k === 'shelf' ? y - 62 : y - 86; g.fillStyle = '#04040a'; g.fillRect(x - 12, ey - 6, 24, 12); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 5, ey, 2.6, 2.6 * bl, 0, 0, 7); g.ellipse(x + 5, ey, 2.6, 2.6 * bl, 0, 0, 7); g.fill(); g.fillStyle = col; g.fillRect(x - 12, ey + 7, 24, 2); } }
      else if (h.k === 'curtain') { g.fillStyle = '#8a3a4a'; g.fillRect(x - 40, y - 172, 80, 6); const bulge = occ ? 10 * q : 0;
        for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#b04a5a' : '#c85a6a'; g.beginPath(); g.moveTo(x - 36 + k * 15, y - 166); g.quadraticCurveTo(x - 30 + k * 15 + (k === 2 ? bulge : k === 1 || k === 3 ? bulge * 0.6 : 0), y - 80, x - 36 + k * 15 + Math.sin(t + k) * 1.5, y - (occ ? 14 : 4)); g.lineTo(x - 22 + k * 15, y - (occ ? 14 : 4)); g.quadraticCurveTo(x - 16 + k * 15 + (k === 2 ? bulge : 0), y - 80, x - 22 + k * 15, y - 166); g.fill(); }
        if (occ) { g.fillStyle = '#3a2a2a'; g.beginPath(); g.ellipse(x - 7, y - 4, 7, 4, 0, 0, 7); g.ellipse(x + 8, y - 4, 7, 4, 0, 0, 7); g.fill(); g.fillStyle = col; g.fillRect(x - 12, y - 10, 24, 3); } }
      else if (h.k === 'basket' || h.k === 'box') { const bw = h.k === 'box' ? 62 : 54, bh = h.k === 'box' ? 54 : 50;
        if (occ) { const pk = (Math.sin(t * 1.3 + x) + 1) / 2, ey = y - bh - 4 + (1 - pk) * 8; g.fillStyle = '#04040a'; g.fillRect(x - 14, ey - 6, 28, 10); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 6, ey - 1, 2.6, 0, 7); g.arc(x + 6, ey - 1, 2.6, 0, 7); g.fill(); }
        if (h.k === 'box') { g.fillStyle = '#c89a5a'; g.fillRect(x - bw / 2, y - bh, bw, bh); g.strokeStyle = '#9a7040'; g.lineWidth = 2; g.strokeRect(x - bw / 2, y - bh, bw, bh); g.fillStyle = '#d8b070'; g.save(); g.translate(x - bw / 2, y - bh); g.rotate(occ ? -0.35 * q : 0); g.fillRect(0, -4, bw / 2, 6); g.restore(); g.save(); g.translate(x + bw / 2, y - bh); g.rotate(occ ? 0.35 * q : 0); g.fillRect(-bw / 2, -4, bw / 2, 6); g.restore(); g.fillStyle = '#a87a40'; g.fillRect(x - 10, y - bh + 20, 20, 3); }
        else { g.fillStyle = '#c8a870'; g.beginPath(); g.moveTo(x - bw / 2, y - bh); g.lineTo(x + bw / 2, y - bh); g.lineTo(x + bw / 2 - 6, y); g.lineTo(x - bw / 2 + 6, y); g.fill(); g.strokeStyle = '#9a7a4a'; g.lineWidth = 2; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x - bw / 2 + 2, y - bh + k * 10); g.lineTo(x + bw / 2 - 2, y - bh + k * 10); g.stroke(); }
          g.fillStyle = '#ff8ac8'; g.beginPath(); g.ellipse(x - 10, y - bh - (occ ? 12 : 2), 12, 6, 0.3, 0, 7); g.fill(); g.fillStyle = '#8ad0ff'; g.beginPath(); g.ellipse(x + 10, y - bh - (occ ? 14 : 3), 12, 6, -0.3, 0, 7); g.fill(); } }
      g.restore();
      if (search) MGH.text(g, '💦', x + 22, y - 110, 14, '#fff', 'center'); },
    draw(m, S, g) {
      const t = m.t, N = S.nb, day = clamp(t / DUR, 0, 1);
      // ---- sky through the day: morning blue → golden afternoon → sunset → dusk
      const sk = day < 0.55 ? ['#7ac8f0', '#c8ecff'] : day < 0.8 ? ['#f0a070', '#ffd8a0'] : ['#4a3a7a', '#e88a7a'];
      g.fillStyle = MGH.grad(g, 40, 652, sk); g.fillRect(0, 40, 1280, 620);
      { const an = Math.PI * (0.1 + day * 0.85), sx = 640 - Math.cos(an) * 620, sy = 600 - Math.sin(an) * 520; MGH.glow(g, sx, sy, 70, day < 0.8 ? 'rgba(255,240,170,0.6)' : 'rgba(255,140,90,0.5)'); g.fillStyle = day < 0.8 ? '#fff4b0' : '#ff9a5a'; g.beginPath(); g.arc(sx, sy, 26, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 5; k++) { const cx = ((k * 330 + t * (8 + k * 3)) % 1500) - 110, cy = 70 + (k * 47) % 110; g.beginPath(); g.arc(cx, cy, 22, 0, 7); g.arc(cx + 24, cy - 8, 26, 0, 7); g.arc(cx + 50, cy, 20, 0, 7); g.fill(); }
      // distant hills and trees
      if (LOC.id === 'hotel') { g.fillStyle = day < 0.8 ? '#3aa0d8' : '#3a5a8a'; g.fillRect(0, 590, 1280, 62); g.fillStyle = 'rgba(255,255,255,0.5)'; for (let k = 0; k < 14; k++) g.fillRect(((k * 97 + t * 20) % 1300) - 20, 600 + (k * 13) % 40, 30, 2); }
      else if (LOC.id === 'lodge') { g.fillStyle = day < 0.8 ? '#b8c8e0' : '#7a7aa0'; g.beginPath(); g.moveTo(0, 652); [[0, 520], [180, 330], [330, 470], [520, 300], [700, 480], [930, 280], [1100, 450], [1280, 360], [1280, 652]].forEach(([x, y]) => g.lineTo(x, y)); g.fill(); g.fillStyle = '#fff'; [[180, 330], [520, 300], [930, 280]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x - 50, y + 60); g.lineTo(x, y); g.lineTo(x + 50, y + 60); g.lineTo(x + 20, y + 48); g.lineTo(x, y + 62); g.lineTo(x - 22, y + 48); g.fill(); }); }
      else { g.fillStyle = day < 0.8 ? LOC.hill : '#6a7a6a'; g.beginPath(); g.moveTo(0, 652); for (let x = 0; x <= 1280; x += 40) g.lineTo(x, 560 + Math.sin(x * 0.006) * 30 + Math.sin(x * 0.017) * 12); g.lineTo(1280, 652); g.fill(); }
      [40, 1200, 1250].forEach((x, k) => {
        if (LOC.tree === 'palm') { g.strokeStyle = '#8a6a3a'; g.lineWidth = 10; g.beginPath(); g.moveTo(x, 652); g.quadraticCurveTo(x + 14, 600, x + 4, 540 + k * 8); g.stroke(); g.fillStyle = '#3aa04a'; for (let a = 0; a < 6; a++) { const an = a * 1.05 + Math.sin(t + a) * 0.06; g.beginPath(); g.ellipse(x + 4 + Math.cos(an) * 26, 540 + k * 8 + Math.sin(an) * 10 + 6, 30, 7, an, 0, 7); g.fill(); } }
        else if (LOC.tree === 'pine') { g.fillStyle = '#5a3a20'; g.fillRect(x - 5, 610, 10, 42); for (let q = 0; q < 3; q++) { g.fillStyle = '#2a6a4a'; g.beginPath(); g.moveTo(x - 36 + q * 8, 620 - q * 26); g.lineTo(x, 560 - q * 30); g.lineTo(x + 36 - q * 8, 620 - q * 26); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 14 + q * 3, 580 - q * 28); g.lineTo(x, 560 - q * 30); g.lineTo(x + 14 - q * 3, 580 - q * 28); g.fill(); } }
        else { g.fillStyle = '#6a4a2a'; g.fillRect(x - 6, 560, 12, 92); g.fillStyle = day < 0.8 ? '#4aa04a' : '#3a6a4a'; g.beginPath(); g.arc(x, 548, 34 - k * 4, 0, 7); g.arc(x - 20, 568, 24, 0, 7); g.arc(x + 20, 568, 24, 0, 7); g.fill(); } });
      g.fillStyle = LOC.ground[0]; g.fillRect(0, 652, 1280, 68); g.fillStyle = LOC.ground[1]; for (let x = 0; x < 1280; x += 14) g.fillRect(x, 652, 7, 5);
      g.fillStyle = '#d8b088'; g.fillRect(0, 610, 140, 6); for (let x = 6; x < 140; x += 22) g.fillRect(x, 596, 6, 56); // fence
      // roof + chimney (smoking while he's home)
      g.fillStyle = LOC.roof[0]; g.beginPath(); g.moveTo(HX0 - 40, 92); g.lineTo(640, 50); g.lineTo(HX1 + 40, 92); g.closePath(); g.fill(); g.fillStyle = LOC.roof[1]; for (let y = 70; y < 92; y += 10) g.fillRect(640 - (y - 50) * 12, y, (y - 50) * 24, 3);
      g.fillStyle = '#7a5a4a'; g.fillRect(980, 52, 40, 50); for (let k = 0; k < 4; k++) { const q = (t * 0.4 + k * 0.25) % 1; g.fillStyle = `rgba(220,220,220,${0.5 * (1 - q)})`; g.beginPath(); g.arc(1000 + Math.sin(q * 6 + k) * 10 + q * 30, 46 - q * 60, 8 + q * 14, 0, 7); g.fill(); }
      g.drawImage(this.houseLayer(), 0, 0, 1280, 720);
      // windows show the sky outside
      [[HX0 + RW * 0.5, 0], [HX0 + RW * 2.5, 1], [HX0 + RW * 1.5, 2]].forEach(([x, f]) => { const y = FLOORS[f] - 150; g.fillStyle = MGH.grad(g, y, y + 50, sk); g.fillRect(x - 30, y, 60, 50); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(x - 30, y, 60, 50); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 50); g.moveTo(x - 30, y + 25); g.lineTo(x + 30, y + 25); g.stroke();
        g.fillStyle = '#c86a6a'; g.fillRect(x - 40, y - 8, 14, 64); g.fillRect(x + 26, y - 8, 14, 64); });
      // kitchen clock: its hands follow the day
      { const cx = HX0 + RW - 60, cy = FLOORS[0] - 160; g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 14, 0, 7); g.fill(); g.strokeStyle = '#5a3a2a'; g.lineWidth = 3; g.stroke(); const hr = (8 + day * 12) / 12 * Math.PI * 2; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(hr) * 8, cy - Math.cos(hr) * 8); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(hr * 12) * 11, cy - Math.cos(hr * 12) * 11); g.stroke(); }
      const busy = N.goal && N.task > 0 && N.react <= 0 && N.chase < 0 && !N.search && !N.climb && N.f === N.goal.f && Math.abs(N.x - N.goal.x) < 6 ? N.goal.id : null;
      // furniture / prank spots
      SPOTS.forEach(s2 => { const y = FLOORS[s2.f] - 8, x = s2.x, who = S.set[s2.id], on = busy === s2.id;
        g.save();
        if (s2.id === 'fridge') { g.fillStyle = '#e8eef4'; g.fillRect(x - 24, y - 110, 48, 110); g.fillStyle = '#c8d0d8'; g.fillRect(x - 24, y - 72, 48, 3);
          if (on) { g.fillStyle = '#fffbe0'; g.fillRect(x - 21, y - 68, 42, 64); g.fillStyle = '#c8d0d8'; g.fillRect(x - 21, y - 40, 42, 3); g.fillStyle = '#e84a4a'; g.fillRect(x - 14, y - 58, 10, 14); g.fillStyle = '#6ac04a'; g.fillRect(x + 2, y - 56, 12, 12); g.fillStyle = '#ffe680'; g.fillRect(x - 10, y - 32, 18, 10); MGH.glow(g, x, y - 36, 40, 'rgba(255,250,200,0.5)'); g.fillStyle = '#dfe6ec'; g.beginPath(); g.moveTo(x + 24, y - 70); g.lineTo(x + 46, y - 76); g.lineTo(x + 46, y + 4); g.lineTo(x + 24, y); g.fill(); }
          else { g.fillRect(x + 14, y - 60, 4, 20); } g.fillRect(x + 14, y - 100, 4, 20); }
        if (s2.id === 'tv') { g.fillStyle = '#5a3a2a'; g.fillRect(x - 34, y - 34, 68, 34); g.fillStyle = '#222'; g.fillRect(x - 32, y - 84, 64, 46); g.fillStyle = on ? `hsl(${(t * 80) % 360},60%,60%)` : '#3a4a5a'; g.fillRect(x - 28, y - 80, 56, 38); if (on) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x - 8 + Math.sin(t * 3) * 10, y - 62, 6, 0, 7); g.fill(); MGH.glow(g, x, y - 60, 60, 'rgba(160,200,255,0.25)'); } }
        if (s2.id === 'chair') { g.fillStyle = '#a84a4a'; g.fillRect(x - 28, y - 34, 56, 26); g.fillRect(x - 28, y - 64, 12, 56); g.fillRect(x + 16, y - 64, 12, 56); g.fillStyle = '#c86a6a'; g.fillRect(x - 16, y - 70, 32, 40); g.fillStyle = '#5a3a2a'; g.fillRect(x - 26, y - 8, 6, 8); g.fillRect(x + 20, y - 8, 6, 8); }
        if (s2.id === 'shower') { g.fillStyle = '#aab'; g.fillRect(x - 6, y - 150, 12, 10); g.strokeStyle = '#99a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 150); g.lineTo(x, y - 164); g.stroke(); g.fillStyle = '#e8eef4'; g.fillRect(x - 34, y - 6, 68, 6); if (!on) { g.fillStyle = 'rgba(200,230,255,0.5)'; g.fillRect(x - 30, y - 150, 60, 150); g.strokeStyle = '#8aa'; g.lineWidth = 3; g.strokeRect(x - 30, y - 150, 60, 150); } }
        if (s2.id === 'desk') { g.fillStyle = '#8a6a4a'; g.fillRect(x - 40, y - 46, 80, 8); g.fillRect(x - 36, y - 38, 6, 38); g.fillRect(x + 30, y - 38, 6, 38); g.fillStyle = '#333'; g.fillRect(x - 18, y - 84, 36, 28); g.fillStyle = on ? '#6af' : '#3a5a7a'; g.fillRect(x - 15, y - 81, 30, 22); if (on) { g.fillStyle = 'rgba(255,255,255,0.6)'; for (let k = 0; k < 4; k++) g.fillRect(x - 12, y - 78 + k * 5, 8 + ((t * 6 + k) % 3) * 6, 2); } g.fillStyle = '#ddd'; g.fillRect(x - 16, y - 50, 26, 4); }
        if (s2.id === 'washer') { g.fillStyle = '#f0f0f0'; g.fillRect(x - 28, y - 60, 56, 60); g.fillStyle = '#9ac8e8'; g.beginPath(); g.arc(x, y - 28, 17, 0, 7); g.fill(); g.strokeStyle = '#888'; g.lineWidth = 3; g.stroke(); if (on) { g.save(); g.beginPath(); g.arc(x, y - 28, 15, 0, 7); g.clip(); g.fillStyle = '#ff8ac8'; g.translate(x, y - 28); g.rotate(t * 8); g.fillRect(-10, -4, 12, 8); g.fillStyle = '#fff'; g.fillRect(2, 2, 8, 6); g.restore(); } }
        if (s2.id === 'bed') { g.fillStyle = '#5a3a2a'; g.fillRect(x - 64, y - 60, 8, 60); g.fillRect(x + 56, y - 40, 8, 40); g.fillStyle = '#7a5a8a'; g.fillRect(x - 60, y - 34, 120, 26); g.fillStyle = '#fff'; g.fillRect(x - 58, y - 46, 30, 14); }
        if (s2.id === 'bike') { g.strokeStyle = '#333'; g.lineWidth = 4; g.beginPath(); g.arc(x - 22, y - 14, 14, 0, 7); g.moveTo(x + 22 + 14, y - 14); g.arc(x + 22, y - 14, 14, 0, 7); g.moveTo(x - 22, y - 14); g.lineTo(x, y - 40); g.lineTo(x + 22, y - 14); g.moveTo(x - 4, y - 40); g.lineTo(x - 26, y - 52); g.stroke(); g.fillStyle = '#e84a4a'; g.fillRect(x - 6, y - 46, 14, 6);
          if (on) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5; for (const wx of [x - 22, x + 22]) for (let k = 0; k < 3; k++) { const an = t * 12 + k * 2.1; g.beginPath(); g.moveTo(wx, y - 14); g.lineTo(wx + Math.cos(an) * 12, y - 14 + Math.sin(an) * 12); g.stroke(); } } }
        g.restore();
        if (who !== undefined) { MGH.glow(g, x, y - 128, 22, m.players[who].color + '88'); MGH.text(g, '😈', x, y - 120, 20, '#fff', 'center'); }
        else { g.globalAlpha = 0.85; g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x, y - 128, 15, 0, 7); g.fill(); g.font = '18px serif'; g.textAlign = 'center'; g.fillText(ITEMS[s2.item], x, y - 121); g.globalAlpha = 1; } });
      // hiding places
      HIDES.forEach(h => { const k = S.p.findIndex(P => P.hide && P.f === h.f && Math.abs(P.x - h.x) < 4); const P = k >= 0 ? S.p[k] : null; this.drawHide(g, h, P, t, P ? m.players[k].color : '#fff', P && N.search && N.search.f === h.f && Math.abs(N.search.x - h.x) < 50); });
      S.items.forEach(it => { const y = FLOORS[it.f] - 8; MGH.glow(g, it.x, y - 22, 24, 'rgba(255,240,120,0.7)'); g.fillStyle = '#c89a5a'; g.fillRect(it.x - 16, y - 16, 32, 16); g.fillStyle = '#a87a40'; g.fillRect(it.x - 16, y - 16, 32, 3); g.font = '22px serif'; g.textAlign = 'center'; g.fillText(ITEMS[it.k], it.x, y - 22 + Math.sin(t * 4 + it.x) * 3); });
      // ---- the neighbour
      { let y = this.actorY(N); const x = N.x, ang = N.chase >= 0, sh = N.react > 0 ? Math.sin(t * 40) * 3 : 0;
        const NR = 19.5, walking = N.climb || (!busy && !(N.search && N.search.t > 0)), blue = N.react > 0 && N.said && N.said.includes('BLUE'), PR = N.prank;
        if (PR) this.prankBack(g, PR, x, y, t);
        const ps = PR ? this.prankPose(PR, t) : busy ? this.actPose(busy, N.task) : null;
        const behindGlass = busy === 'shower';
        g.save(); if (ps) { g.translate(x + (ps.dx || 0), y + (ps.dy || 0)); g.rotate(ps.rot || 0); g.translate(-x, -y); }
        const hold = ps && ps.paper ? (q, h) => { q.fillStyle = '#f4f0e0'; q.fillRect(-h * 1.4, -h * 0.9, h * 1.2, h * 1.1); q.fillStyle = '#8a8a8a'; for (let k = 0; k < 4; k++) q.fillRect(-h * 1.3, -h * 0.75 + k * h * 0.22, h, h * 0.06); }
          : ps && ps.remote ? (q, h) => { q.fillStyle = '#2a2a2a'; q.fillRect(-h * 0.7, -h * 0.1, h * 0.6, h * 0.2); q.fillStyle = '#e84a4a'; q.fillRect(-h * 0.68, -h * 0.05, h * 0.08, h * 0.08); }
          : ps && ps.food ? (q, h) => { q.fillStyle = '#c87a3a'; q.beginPath(); q.ellipse(-h * 0.3, 0, h * 0.35, h * 0.22, 0, 0, 7); q.fill(); q.fillStyle = '#6ac04a'; q.fillRect(-h * 0.62, -h * 0.02, h * 0.64, h * 0.07); } : undefined;
        if (N.search && N.search.t > 0 && !ang) g.translate(Math.sin(t * 3) * 2, 0);
        Char.npc(g, x + sh, y - NR * 1.15, NR, 'grump', { mood: N.react > 0 ? (blue ? 'sad' : 'shock') : ang ? 'angry' : N.search ? 'nervous' : ps && ps.mood ? ps.mood : 'grim', t: t * (ang ? 1.6 : 1), walk: walking && !ps ? 1 : 0, look: { x: N.face, y: N.search ? -0.2 : 0 },
          hands: ps && ps.hands ? ps.hands : ang ? { n: { x: -1.35, y: -0.9 + Math.sin(t * 16) * 0.2, d: 175, o: false, m: false }, f: { x: 0.9, y: -0.6 - Math.sin(t * 16) * 0.2, d: 170, o: false, m: false } } : N.search ? { n: { x: -0.9, y: -1.7, d: 200, o: true, m: false }, f: { x: 0.4, y: -0.2, d: 120, o: false, m: false } } : undefined,
          feet: ps && ps.feet ? ps.feet : undefined, hold });
        g.restore();
        if (behindGlass) { const sx = SPOTS[3].x; g.fillStyle = 'rgba(200,230,255,0.45)'; g.fillRect(sx - 30, y - 158, 60, 150); g.strokeStyle = '#8aa'; g.lineWidth = 3; g.strokeRect(sx - 30, y - 158, 60, 150);
          g.strokeStyle = 'rgba(120,180,255,0.7)'; g.lineWidth = 1.5; for (let k = 0; k < 12; k++) { const q = (t * 2.2 + k * 0.083) % 1; g.beginPath(); g.moveTo(sx - 22 + k * 4, y - 146 + q * 130); g.lineTo(sx - 22 + k * 4, y - 138 + q * 130); g.stroke(); }
          for (let k = 0; k < 4; k++) { const q = (t * 0.5 + k * 0.25) % 1; g.fillStyle = `rgba(255,255,255,${0.4 * (1 - q)})`; g.beginPath(); g.arc(sx + Math.sin(k * 2 + t) * 20, y - 150 - q * 40, 12 + q * 14, 0, 7); g.fill(); } }
        if (PR) this.prankFront(g, PR, x, y, t, ps);
        if (ps && ps.sing) MGH.text(g, ['♪', '♫'][Math.floor(t * 2) % 2], x + 26 + Math.sin(t * 3) * 6, y - 76 - (t * 20 % 20), 18, '#5a7ac8', 'center', 'bold');
        if (ps && ps.zzz) for (let k = 0; k < 3; k++) { const q = (t * 0.6 + k / 3) % 1; g.globalAlpha = 1 - q; MGH.text(g, 'z', x - 20 + q * 30, y - 60 - q * 40, 12 + q * 10, '#5a5a9a', 'center', 'bold'); g.globalAlpha = 1; }
        if (busy === 'desk') MGH.text(g, 'clack', x - 40, y - 70 - (t * 30 % 10), 10, 'rgba(60,60,60,0.6)', 'center', 'bold');
        if (ang) for (let k = 0; k < 2; k++) { const q = (t * 2 + k * 0.5) % 1; g.fillStyle = `rgba(255,255,255,${0.7 * (1 - q)})`; g.beginPath(); g.arc(x + (k ? 14 : -14), y - 62 - q * 22, 4 + q * 7, 0, 7); g.fill(); }
        if (N.search && N.search.t > 0) MGH.text(g, '?', x + Math.sin(t * 4) * 6, y - 74, 22, '#ffb030', 'center', 'bold');
        if (blue) { g.fillStyle = 'rgba(60,120,230,0.55)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + Math.sin(k * 2.1) * 18, y - 62 + Math.cos(k * 1.7) * 14, 7 + (k % 3) * 2, 0, 7); g.fill(); } }
        y += 82;
        if (N.saidT > 0 && N.said) { g.font = 'bold 16px Arial'; const w = g.measureText(N.said).width + 20; g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - 168, w, 28, 10) : g.rect(x - w / 2, y - 168, w, 28); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 2; g.stroke(); MGH.text(g, N.said, x, y - 148, 16, ang ? '#c82020' : '#333', 'center', 'bold'); }
        else if (busy) MGH.text(g, `${ACTICON[busy]} ${ACTNAME[busy]}…`, x, y - 150, 13, '#555', 'center', 'bold'); }
      // ---- players
      S.p.forEach((P, i) => { const col = m.players[i].color;
        if (P.toss) { const q = P.toss.t, x = P.toss.x0 + (YARDX - 20 + i * 18 - P.toss.x0) * q, y = P.toss.y0 + (700 - P.toss.y0) * q - Math.sin(q * Math.PI) * 220;
          g.save(); g.translate(x, y - 20); g.rotate(q * 12); g.translate(-x, -(y - 20)); hero(g, m, i, x, y, 16, 'shock', { noShadow: true, hands: { n: { x: -1, y: -1.8, d: 220, o: true, m: false }, f: { x: 1, y: -1.8, d: 140, o: true, m: false } } }); g.restore();
          if (q < 0.2) MGH.text(g, 'YEET!', P.toss.x0, P.toss.y0 - 90, 22, '#c82020', 'center', 'bold'); return; }
        if (P.out > 0) { const x = YARDX - 20 + i * 18; hero(g, m, i, x, 700, 15, 'dizzy', { noShadow: true }); for (let k = 0; k < 3; k++) MGH.text(g, '⭐', x + Math.cos(t * 5 + k * 2.1) * 16, 640 + Math.sin(t * 5 + k * 2.1) * 4, 10, '#ffe680', 'center'); return; }
        const y = this.actorY(P);
        if (P.hide && P.hideT > 0.6) return;
        const mv = P.climb || Math.abs(m.axis(i).x) > 0.3, near = N.f === P.f && roomOf(N.x) === roomOf(P.x) && N.chase !== i;
        const sneaking = near && mv && !P.climb, setting = P.setT > 0, grab = P.grabT > 0;
        g.save(); if (P.hide) { g.globalAlpha = 1 - P.hideT; }
        const hands = setting ? { n: { x: -1.5, y: 0.1 + Math.sin(t * 24) * 0.2, d: 170, o: false, m: false }, f: { x: -1.1, y: 0.3 - Math.sin(t * 24) * 0.2, d: 170, o: false, m: false } }
          : grab ? { n: { x: -1.7, y: 0.2, d: 170, o: true, m: false }, f: { x: 0.6, y: -0.2, d: 120, o: false, m: false } }
          : sneaking ? { n: { x: -0.6, y: -1.5, d: 200, o: true, m: false }, f: { x: 0.9, y: -0.9, d: 150, o: true, m: false } } : undefined;
        const yy = y + (setting ? 4 : 0);
        hero(g, m, i, P.x, yy, 18, P.stun > 0 ? 'dizzy' : N.chase === i ? 'scared' : setting ? 'evil' : 'mischief', { look: { x: P.face, y: setting ? 0.5 : 0 }, noShadow: true, walk: mv ? 1 : 0, t: P.run / (sneaking ? 60 : 40) + (P.climb ? P.climb.t * 4 : 0), hands });
        g.restore();
        if (P.item && !P.hide) { g.font = '20px serif'; g.textAlign = 'center'; g.fillText(ITEMS[P.item], P.x + P.face * 18, y - 30); }
        if (setting) { for (let k = 0; k < 3; k++) MGH.text(g, '✨', P.x + P.face * 30 + Math.sin(t * 9 + k * 2) * 14, y - 30 - ((t * 40 + k * 15) % 40), 11, '#fff', 'center'); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(P.x - 24, y - 88, 48, 8); g.fillStyle = col; g.fillRect(P.x - 24, y - 88, 48 * P.setT / 1.2, 8); }
        if (sneaking) MGH.text(g, '🤫', P.x - P.face * 16, y - 70, 12, '#fff', 'center');
        if (!P.hide) MGH.text(g, m.players[i].name, P.x, y - 92 - (setting ? 10 : 0), 12, col, 'center', 'bold'); });
      // evening: the house lights come on
      if (day > 0.75) { const a = (day - 0.75) / 0.25; g.fillStyle = `rgba(20,10,60,${0.28 * a})`; g.fillRect(0, 40, 1280, 680); for (let f = 0; f < 3; f++) for (let r = 0; r < 3; r++) MGH.glow(g, HX0 + RW * (r + 0.5), FLOORS[f] - 160, 120, `rgba(255,220,140,${0.22 * a})`); }
      // ---- his routine (top-left): plan ahead!
      { const x0 = 8, y0 = 48; g.fillStyle = 'rgba(255,250,235,0.92)'; MGH.rr(g, x0, y0, 128, 186, 10); g.fill(); g.strokeStyle = '#8a6a4a'; g.lineWidth = 2; g.stroke();
        MGH.text(g, '📋 His day', x0 + 64, y0 + 20, 14, '#5a3a2a', 'center', 'bold');
        for (let k = 0; k < 5; k++) { const id = ROUTINE[(N.ri + k) % ROUTINE.length], y = y0 + 44 + k * 28, cur = k === 0;
          if (cur) { g.fillStyle = 'rgba(255,200,80,0.5)'; MGH.rr(g, x0 + 4, y - 16, 120, 24, 6); g.fill(); }
          MGH.text(g, `${cur ? '▶' : '  '} ${ACTICON[id]} ${ACTNAME[id]}`, x0 + 10, y + 1, 13, cur ? '#5a2a10' : '#6a5a4a', 'left', 'bold');
          if (S.set[id] !== undefined) MGH.text(g, '😈', x0 + 114, y + 1, 13, '#fff', 'center'); } }
      S.fx.forEach(f => { const y = FLOORS[f.f] - 130 - f.t * 40; g.globalAlpha = Math.max(0, 1 - f.t / 1.4); MGH.text(g, f.txt, f.x, y, 26, f.c, 'center', 'bold'); if (f.k === 'boom') MGH.text(g, '💥', f.x + 30, y + 10, 30, '#fff', 'center'); g.globalAlpha = 1; });
      if (LOC.id === 'lodge') { g.fillStyle = 'rgba(255,255,255,0.85)'; for (let k = 0; k < 60; k++) { const x = (k * 137 + Math.sin(t + k) * 20 + t * 14) % 1280, y = 40 + ((k * 89 + t * (40 + k % 5 * 8)) % 680); g.beginPath(); g.arc(x, y, 1.5 + k % 3, 0, 7); g.fill(); } }
      if (LOC.id === 'hotel') { g.fillStyle = '#1a3a5a'; MGH.rr(g, 560, 56, 160, 26, 8); g.fill(); MGH.text(g, '★ HOTEL ★', 640, 75, 15, '#ffe680', 'center', 'bold'); }
      if (t < 3.5) { g.globalAlpha = Math.min(1, (3.5 - t) / 0.6); MGH.label(g, LOC.name, 640, 360, 44, '#ffe680'); MGH.text(g, `prank the grumpy ${LOC.who}!`, 640, 404, 20, '#fff', 'center', 'bold'); g.globalAlpha = 1; }
    },
  });
})();
