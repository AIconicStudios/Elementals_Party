'use strict';
// Batch 10:
//  • (Shadow Run moved to shadowrun.js)
//  • PRANK HOUSE (4 players) — sneak around a grumpy neighbour's house setting up pranks before he catches you.
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };

  // ====================================================================== PRANK HOUSE
  const HX0 = 150, HX1 = 1150, RW = (HX1 - HX0) / 3, FLOORS = [652, 452, 252], YARDX = 75;
  const STAIRS = [{ f: 0, x: 1085 }, { f: 1, x: 215 }]; // stairs from floor f up to f+1, standing spot x
  const ROOMS = [['Kitchen', 'Living Room', 'Hall'], ['Bathroom', 'Study', 'Laundry'], ['Bedroom', 'Gym', 'Attic']];
  const WALLCOL = [['#f4e0b0', '#c8e0c0', '#e8d0c8'], ['#c0e0f0', '#e0d0f0', '#d8e8d0'], ['#f0d0e0', '#d0d8f0', '#e8dcc0']];
  const ITEMS = { pepper: '🌶️', cushion: '💨', scissors: '✂️', dye: '🧪', glue: '🧴', itch: '🐜', marbles: '🔮', sock: '🧦' };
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
  const STASH = [{ f: 0, x: 360 }, { f: 0, x: 980 }, { f: 1, x: 470 }, { f: 1, x: 1040 }, { f: 2, x: 500 }, { f: 2, x: 980 }, { f: 2, x: 820 }];
  const HIDES = [{ f: 0, x: 430, k: '🪴' }, { f: 0, x: 900, k: '🧥' }, { f: 1, x: 560, k: '🚪' }, { f: 1, x: 860, k: '🪴' }, { f: 2, x: 420, k: '🚪' }, { f: 2, x: 1060, k: '📦' }];
  const roomOf = x => clamp(Math.floor((x - HX0) / RW), 0, 2);

  MG.def({
    id: 'prankhouse', name: 'Prank House', type: 'Stealth', controls: 'Walk · UP/DOWN stairs · A grab / set prank · B hide', dur: 100,
    rows: [['stick', 'Walk · UP / DOWN at the stairs'], ['a', 'Grab an item · HOLD at a prank spot to set the prank'], ['b', 'Hide at a plant, closet or box — no attacking or stealing between players']],
    how: 'Sneak around your grumpy neighbour\'s house! Grab a prank item (A) and carry it to the spot it belongs to — the spot shows the item it needs — then HOLD A to set the prank (+1). When the neighbour next uses that spot, the prank goes off: +3 for whoever set it! But if he SEES you in the same room, he chases you — get caught and you\'re thrown out into the yard (−1). Hide behind plants, closets and boxes with B. No fighting here: you can\'t attack rivals or take what they carry — it\'s a race of sneaky wits. Most points wins.',
    wins: 'Most points after 100 seconds.',
    init(m, S) {
      S.nb = { f: 0, x: 700, face: -1, goal: null, task: 0, react: 0, chase: -1, chaseT: 0, path: null, said: '', saidT: 0, climb: null, rage: 0 };
      S.set = {}; S.items = []; S.fx = []; S.itemT = 0;
      S.p = [0, 1, 2, 3].map(i => ({ f: 0, x: YARDX - 30 + i * 0, y: 0, face: 1, item: null, hide: false, setT: 0, stun: 0, pts: 0, climb: null, cd: 0, run: 0, out: 0, wait: i * 0.8 }));
      for (let q = 0; q < 4; q++) this.spawnItem(S);
      this.pickGoal(S);
    },
    spawnItem(S) {
      const need = SPOTS.filter(s => !S.set[s.id] && !S.items.some(it => it.k === s.item) && !S.p.some(P => P.item === s.item)).map(s => s.item);
      const free = STASH.filter(st => !S.items.some(it => it.f === st.f && it.x === st.x));
      if (!need.length || !free.length) return; const st = R.pick(free); S.items.push({ k: R.pick(need), f: st.f, x: st.x });
    },
    pickGoal(S) { const N = S.nb, opts = SPOTS.filter(s => !(N.goal && s.id === N.goal.id)); const pr = opts.filter(s => S.set[s.id]); N.goal = (pr.length && Math.random() < 0.45) ? R.pick(pr) : R.pick(opts); N.task = 0; },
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
      else if (N.goal) { const G = N.goal; if (this.stepTo(N, G.f, G.x, 95, dt)) { N.task += dt; N.face = N.face || 1;
          if (N.task > 0.5 && S.set[G.id] !== undefined) { const who = S.set[G.id]; delete S.set[G.id]; S.p[who].pts += 3; N.react = 3.4; N.prank = { id: G.id, t: 0, x: G.x, c: m.players[who].color }; N.rage++; N.said = G.react; N.saidT = 2.4; S.fx.push({ k: 'boom', x: N.x, f: N.f, t: 0, c: m.players[who].color, txt: '+3' }); MGH.shake && MGH.shake(5); Sfx.boom(); }
          else if (N.task > 4.5) this.pickGoal(S); } }
      // sees anyone?
      if (N.react <= 0 && N.chase < 0) { const seen = S.p.findIndex(P => this.canSee(S, P)); if (seen >= 0) { N.chase = seen; N.chaseT = 2; N.said = 'HEY! YOU!'; N.saidT = 1.4; N.task = 0; if (!m.bot(seen)) Sfx.whistle ? Sfx.whistle() : Sfx.bad(); } }
      // ---------------- players
      S.p.forEach((P, i) => {
        P.cd -= dt; if (P.wait > 0) { P.wait -= dt; return; }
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
          if (m.pressed(i, 'a')) { const it = S.items.find(it => it.f === P.f && Math.abs(it.x - P.x) < 30); if (it) { const old = P.item; P.item = it.k; S.items.splice(S.items.indexOf(it), 1); if (old) S.items.push({ k: old, f: it.f, x: it.x }); if (!m.bot(i)) Sfx.pop(); } } }
        // B: hide (no attacking rivals, and nobody can take what another player carries)
        if (m.pressed(i, 'b') && P.cd <= 0) { const H = HIDES.find(h => h.f === P.f && Math.abs(h.x - P.x) < 30 && !S.p.some(Q => Q !== P && Q.hide && Q.f === h.f && Math.abs(Q.x - h.x) < 30));
          if (H) { P.hide = true; P.x = H.x; P.setT = 0; } }
      });
    },
    dropItem(S, Q) { const free = STASH.filter(st => !S.items.some(it => it.f === st.f && it.x === st.x)); const st = free.find(s => s.f === Q.f) || R.pick(free.length ? free : STASH); S.items.push({ k: Q.item, f: st.f, x: st.x }); Q.item = null; },
    throwOut(m, S, i) { const P = S.p[i], N = S.nb; P.pts = Math.max(0, P.pts - 1); if (P.item) this.dropItem(S, P); P.out = 2.6; P.setT = 0; P.hide = false; P.climb = null; N.chase = -1; N.said = 'AND STAY OUT!'; N.saidT = 1.6; N.react = 1.2;
      S.fx.push({ k: 'out', x: P.x, f: P.f, t: 0, c: m.players[i].color, txt: '-1' }); if (!m.bot(i)) Sfx.bad(); MGH.shake && MGH.shake(4); },
    bot(m, S, i) {
      const v = m.vin[i], P = S.p[i], N = S.nb; v.a = false; v.b = false; v.ax = 0; v.ay = 0; if (P.out > 0 || P.stun > 0 || P.climb || P.wait > 0) return;
      P.think = (P.think || 0) - 1 / 60;
      const sameRoom = (f, x) => N.f === f && !N.climb && roomOf(N.x) === roomOf(x) && x >= HX0;
      const danger = (f, x) => sameRoom(f, x) && (Math.sign(x - N.x) === N.face || Math.abs(x - N.x) < 60) && N.react <= 0;
      // being chased: run to the nearest hiding place on this floor (or keep running)
      if (N.chase === i || (P.hide && (sameRoom(P.f, P.x) || N.chase === i))) { if (P.hide) return; const H = HIDES.filter(h => h.f === P.f).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0];
        if (H && Math.abs(H.x - P.x) < 28) { v.b = !m.prev[i].b; return; } if (H) { v.ax = Math.sign(H.x - P.x); return; } v.ax = Math.sign(P.x - N.x) || 1; return; }
      if (P.hide) { if (!sameRoom(P.f, P.x) && N.chase !== i) v.ax = 1; return; }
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
    draw(m, S, g) {
      const t = m.t, N = S.nb;
      // sky + yard
      g.fillStyle = MGH.grad(g, 40, 720, ['#7ac8f0', '#c8ecff', '#e8f8e0']); g.fillRect(0, 40, 1280, 680);
      g.fillStyle = '#6ac04a'; g.fillRect(0, 652, 1280, 68); g.fillStyle = '#5aa83a'; for (let x = 0; x < 1280; x += 14) g.fillRect(x, 652, 7, 5);
      g.fillStyle = '#d8b088'; g.fillRect(0, 610, 140, 6); for (let x = 6; x < 140; x += 22) g.fillRect(x, 596, 6, 56); // fence
      // roof
      g.fillStyle = '#a84a3a'; g.beginPath(); g.moveTo(HX0 - 40, 252 - 200 + 40); g.lineTo(640, 50); g.lineTo(HX1 + 40, 252 - 200 + 40); g.closePath(); g.fill(); g.fillStyle = '#8a3a2a'; for (let y = 70; y < 92; y += 10) g.fillRect(640 - (y - 50) * 12, y, (y - 50) * 24, 3);
      g.fillStyle = '#7a5a4a'; g.fillRect(980, 60, 40, 50);
      // rooms
      for (let f = 0; f < 3; f++) for (let r = 0; r < 3; r++) { const x = HX0 + r * RW, y = FLOORS[f] - 200; g.fillStyle = WALLCOL[f][r]; g.fillRect(x, y, RW, 200);
        g.fillStyle = 'rgba(0,0,0,0.05)'; for (let q = x + 10; q < x + RW; q += 26) g.fillRect(q, y, 10, 200);
        g.fillStyle = '#9a6a3a'; g.fillRect(x, FLOORS[f] - 8, RW, 8); g.fillStyle = '#b8884a'; for (let q = x; q < x + RW; q += 40) g.fillRect(q, FLOORS[f] - 8, 38, 3);
        MGH.text(g, ROOMS[f][r], x + RW / 2, y + 20, 13, 'rgba(60,40,30,0.55)', 'center', 'bold');
        if (r > 0) { g.fillStyle = '#7a5a3a'; g.fillRect(x - 4, y, 8, 60); } }
      g.strokeStyle = '#5a3a2a'; g.lineWidth = 8; g.strokeRect(HX0, FLOORS[2] - 200, HX1 - HX0, 600);
      FLOORS.forEach(y => { g.fillStyle = '#6a4a2a'; g.fillRect(HX0, y - 4, HX1 - HX0, 8); });
      // windows
      [[HX0 + RW * 0.5, 0], [HX0 + RW * 2.5, 1], [HX0 + RW * 1.5, 2]].forEach(([x, f]) => { const y = FLOORS[f] - 160; g.fillStyle = '#9ad8ff'; g.fillRect(x - 30, y, 60, 50); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(x - 30, y, 60, 50); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 50); g.stroke(); });
      // stairs
      STAIRS.forEach(s => { const x0 = s.x, x1 = this.stairTopX(s), y0 = FLOORS[s.f], y1 = FLOORS[s.f + 1]; g.strokeStyle = '#7a5030'; g.lineWidth = 4; for (let q = 0; q <= 8; q++) { const x = x0 + (x1 - x0) * q / 8, y = y0 + (y1 - y0) * q / 8; g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x + 12, y); g.stroke(); } g.strokeStyle = '#5a3a20'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0 - 30); g.lineTo(x1, y1 - 30); g.stroke(); });
      // front door
      g.fillStyle = '#7a4a2a'; g.fillRect(HX0 - 4, FLOORS[0] - 110, 14, 104);
      // furniture / prank spots
      SPOTS.forEach(s => { const y = FLOORS[s.f] - 8, x = s.x, who = S.set[s.id];
        g.save();
        if (s.id === 'fridge') { g.fillStyle = '#e8eef4'; g.fillRect(x - 24, y - 110, 48, 110); g.fillStyle = '#c8d0d8'; g.fillRect(x - 24, y - 72, 48, 3); g.fillRect(x + 14, y - 100, 4, 20); }
        if (s.id === 'tv') { g.fillStyle = '#5a3a2a'; g.fillRect(x - 34, y - 34, 68, 34); g.fillStyle = '#222'; g.fillRect(x - 32, y - 84, 64, 46); g.fillStyle = N.goal === s && N.task > 0 && N.react <= 0 ? `hsl(${(t * 80) % 360},60%,60%)` : '#3a4a5a'; g.fillRect(x - 28, y - 80, 56, 38); }
        if (s.id === 'chair') { g.fillStyle = '#a84a4a'; g.fillRect(x - 28, y - 34, 56, 26); g.fillRect(x - 28, y - 64, 12, 56); g.fillRect(x + 16, y - 64, 12, 56); g.fillStyle = '#c86a6a'; g.fillRect(x - 16, y - 70, 32, 40); }
        if (s.id === 'shower') { g.fillStyle = 'rgba(200,230,255,0.6)'; g.fillRect(x - 30, y - 150, 60, 150); g.strokeStyle = '#8aa'; g.lineWidth = 3; g.strokeRect(x - 30, y - 150, 60, 150); g.fillStyle = '#aab'; g.fillRect(x - 6, y - 150, 12, 10); }
        if (s.id === 'desk') { g.fillStyle = '#8a6a4a'; g.fillRect(x - 40, y - 46, 80, 8); g.fillRect(x - 36, y - 38, 6, 38); g.fillRect(x + 30, y - 38, 6, 38); g.fillStyle = '#333'; g.fillRect(x - 18, y - 84, 36, 28); g.fillStyle = '#4af'; g.fillRect(x - 15, y - 81, 30, 22); }
        if (s.id === 'washer') { g.fillStyle = '#f0f0f0'; g.fillRect(x - 28, y - 60, 56, 60); g.fillStyle = '#9ac8e8'; g.beginPath(); g.arc(x, y - 28, 17, 0, 7); g.fill(); g.strokeStyle = '#888'; g.lineWidth = 3; g.stroke(); }
        if (s.id === 'bed') { g.fillStyle = '#7a5a8a'; g.fillRect(x - 60, y - 34, 120, 26); g.fillStyle = '#fff'; g.fillRect(x - 58, y - 46, 30, 14); g.fillStyle = '#9a7aaa'; g.fillRect(x - 24, y - 44, 84, 14); g.fillStyle = '#5a3a2a'; g.fillRect(x - 64, y - 60, 8, 60); }
        if (s.id === 'bike') { g.strokeStyle = '#333'; g.lineWidth = 4; g.beginPath(); g.arc(x - 22, y - 14, 14, 0, 7); g.moveTo(x + 22 + 14, y - 14); g.arc(x + 22, y - 14, 14, 0, 7); g.moveTo(x - 22, y - 14); g.lineTo(x, y - 40); g.lineTo(x + 22, y - 14); g.stroke(); g.fillStyle = '#e84a4a'; g.fillRect(x - 6, y - 46, 14, 6); }
        g.restore();
        // the item it needs / who set it
        if (who !== undefined) { MGH.glow(g, x, y - 120, 22, m.players[who].color + '88'); MGH.text(g, '😈', x, y - 112, 20, '#fff', 'center'); }
        else { g.globalAlpha = 0.85; g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x, y - 120, 15, 0, 7); g.fill(); g.font = '18px serif'; g.textAlign = 'center'; g.fillText(ITEMS[s.item], x, y - 113); g.globalAlpha = 1; } });
      HIDES.forEach(h => { const y = FLOORS[h.f] - 8; g.font = '46px serif'; g.textAlign = 'center'; g.fillText(h.k, h.x, y - 2); });
      S.items.forEach(it => { const y = FLOORS[it.f] - 8; MGH.glow(g, it.x, y - 22, 24, 'rgba(255,240,120,0.7)'); g.fillStyle = '#c89a5a'; g.fillRect(it.x - 16, y - 16, 32, 16); g.font = '22px serif'; g.textAlign = 'center'; g.fillText(ITEMS[it.k], it.x, y - 22 + Math.sin(t * 4 + it.x) * 3); });
      // players
      S.p.forEach((P, i) => { if (P.out > 0) { const x = 50 + i * 22; hero(g, m, i, x, 700, 15, 'dizzy', { noShadow: true }); MGH.text(g, '💫', x, 640, 16, '#fff', 'center'); return; }
        const y = this.actorY(P), col = m.players[i].color;
        if (P.hide) { MGH.text(g, '👀', P.x, y - 50, 16, '#fff', 'center'); g.fillStyle = col; g.beginPath(); g.arc(P.x, y - 74, 5, 0, 7); g.fill(); return; }
        hero(g, m, i, P.x, y, 18, P.stun > 0 ? 'dizzy' : N.chase === i ? 'scared' : 'mischief', { look: { x: P.face, y: 0 }, noShadow: true, walk: P.climb || Math.abs(m.axis(i).x) > 0.3 ? 1 : 0, t: P.run / 40 + (P.climb ? P.climb.t * 4 : 0) });
        if (P.item) { g.font = '20px serif'; g.textAlign = 'center'; g.fillText(ITEMS[P.item], P.x + P.face * 18, y - 30); }
        if (P.setT > 0) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(P.x - 24, y - 88, 48, 8); g.fillStyle = col; g.fillRect(P.x - 24, y - 88, 48 * P.setT / 1.2, 8); }
        MGH.text(g, m.players[i].name, P.x, y - 92 - (P.setT > 0 ? 10 : 0), 12, col, 'center', 'bold'); });
      // the neighbour
      { let y = this.actorY(N); const x = N.x, ang = N.chase >= 0, sh = N.react > 0 ? Math.sin(t * 40) * 3 : 0, bob = Math.abs(Math.sin(t * (ang ? 14 : 8))) * 3;
        const NR = 19.5, walking = N.climb || N.wait <= 0 && N.task <= 0, blue = N.react > 0 && N.said && N.said.includes('BLUE'), PR = N.prank, pt = PR ? PR.t : 0;
        if (PR) this.prankBack(g, PR, x, y, t);
        const ps = PR ? this.prankPose(PR, t) : null;
        g.save(); if (ps) { g.translate(x + (ps.dx || 0), y + (ps.dy || 0)); g.rotate(ps.rot || 0); g.translate(-x, -y); }
        Char.npc(g, x + sh, y - NR * 1.15, NR, 'grump', { mood: N.react > 0 ? (blue ? 'sad' : 'shock') : ang ? 'angry' : 'grim', t: t * (ang ? 1.6 : 1), walk: walking ? 1 : 0, look: { x: N.face, y: 0 },
          hands: ps && ps.hands ? ps.hands : ang ? { n: { x: -1.35, y: -0.9 + Math.sin(t * 16) * 0.2, d: 175, o: false, m: false }, f: { x: 0.9, y: -0.6 - Math.sin(t * 16) * 0.2, d: 170, o: false, m: false } } : undefined });
        g.restore();
        if (PR) this.prankFront(g, PR, x, y, t, ps);
        if (blue) { g.fillStyle = 'rgba(60,120,230,0.55)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + Math.sin(k * 2.1) * 18, y - 62 + Math.cos(k * 1.7) * 14, 7 + (k % 3) * 2, 0, 7); g.fill(); } }
        y += 82;
        if (N.saidT > 0 && N.said) { g.font = 'bold 16px Arial'; const w = g.measureText(N.said).width + 20; g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - 168, w, 28, 10) : g.rect(x - w / 2, y - 168, w, 28); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 2; g.stroke(); MGH.text(g, N.said, x, y - 148, 16, ang ? '#c82020' : '#333', 'center', 'bold'); }
        else if (N.goal && N.task > 0 && N.react <= 0 && N.chase < 0) MGH.text(g, `…${N.goal.act}`, x, y - 140, 13, '#555', 'center', 'bold'); }
      S.fx.forEach(f => { const y = FLOORS[f.f] - 130 - f.t * 40; g.globalAlpha = Math.max(0, 1 - f.t / 1.4); MGH.text(g, f.txt, f.x, y, 26, f.c, 'center', 'bold'); if (f.k === 'boom') MGH.text(g, '💥', f.x + 30, y + 10, 30, '#fff', 'center'); g.globalAlpha = 1; });
    },
  });
})();
