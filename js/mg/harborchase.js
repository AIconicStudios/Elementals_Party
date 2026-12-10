'use strict';
// ======================================================================== HARBOR CHASE — 1v1: the Runner grabs falling tokens on a 4-level dock, the Brute hunts them
//  Runner: walk + climb ladders, A punch (smashes bottles, pulls trap cranks; while powered, knocks the Brute into the sea).
//  Brute: walk + climb (a little slower), A punch — hold UP/DOWN while punching to reach THROUGH the floor above/below,
//         B throws a bottle along the floor, DOWN + B drops straight through to the floor below.
//  Traps: a crank drops a sandbag down its column — a Brute underneath is knocked silly. Spinach can: the Runner can't be caught and
//  touching the Brute sends it into the sea. Two halves — the roles swap at half time.
(() => {
  const FY = [650, 500, 350, 200], TOPY = 108, XL = 40, XR = 1240;
  const LADS = [{ x: 110, f: 0 }, { x: 1170, f: 0 }, { x: 640, f: 0 }, { x: 110, f: 1 }, { x: 1170, f: 1 }, { x: 420, f: 1 }, { x: 110, f: 2 }, { x: 1170, f: 2 }, { x: 860, f: 2 }];
  const CRANKS = [{ x: 300, f: 3 }, { x: 980, f: 1 }];
  const DRINK_SPOTS = [{ x: 640, f: 3 }, { x: 250, f: 1 }, { x: 1030, f: 2 }, { x: 640, f: 0 }];
  const HALF = 60;
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };
  const pulse = (m, i, k) => !m.prev[i][k];
  const ent = (x, f) => ({ x, f, y: FY[f], lad: null, face: 1, stun: 0, wind: 0, windK: '', cd: 0, inv: 0, drop: false, vy: 0, bcd: 0 });

  MG.def({
    id: 'harborchase', name: 'Harbor Chase', type: 'Duel', mode: 'duel', controls: 'Move/climb + A punch + B bottle (Brute)', dur: 0,
    rows: [['stick', 'Walk · UP / DOWN on ladders · LEFT / RIGHT near a floor steps off'], ['a', 'Punch — Runner: smash bottles, pull cranks · Brute: hold UP/DOWN to punch through the floor'], ['b', 'Brute only: throw a bottle · DOWN + B drops through the floor']],
    how: 'One of you is the RUNNER, the other the BRUTE — and you swap at half time. RUNNER: catch the stars the lighthouse keeper tosses down before they sink into the sea (+1 each). Punch a crank (⚙️) to drop a sandbag down its column and flatten a Brute underneath. Grab the 🥬 spinach can: for a few seconds the Brute can\'t catch you — PUNCH it (A) to send it flying off the pier into the sea (+5). BRUTE: catch the Runner (+3) by touching them, punching, or punching THROUGH the floor (hold UP or DOWN + A) when they\'re right above or below you. Throw bottles (B) along the floor and drop straight down a level (DOWN + B). Every star that sinks is +1 for you. Highest total after both halves wins!',
    wins: 'Most points after both halves.',
    init(m, S) { S.on = DU.pair(m); S.role = Math.random() < 0.5 ? 0 : 1; S.pts = [0, 0]; S.half = 0; S.wait = 2.6; S.ht = HALF; this.reset(S); },
    reset(S) { S.R = ent(160, 3); S.R.inv = 2; S.B = ent(1100, 0); S.B.face = -1; S.tok = []; S.bot = []; S.drink = null; S.dT = 14; S.power = 0; S.keeper = { x: 640, d: 1, t: 1.5 }; S.cr = CRANKS.map(c => ({ ready: 0, bag: -1, by: 0 })); S.msg = null; },
    // indices into S.on: which side plays which role
    rk(S) { return S.role; }, bk(S) { return 1 - S.role; },
    ladAt(e, dir) { return LADS.find(L => Math.abs(L.x - e.x) < 16 && (dir < 0 ? L.f === e.f : L.f === e.f - 1)); },
    move(m, S, e, i, sp, cs, dt, lock) {
      const a = m.axis(i), ax = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0, ay = Math.abs(a.y) > 0.5 ? Math.sign(a.y) : 0;
      e.moving = false; // walking legs follow real movement (set below), not the frame-to-frame position
      if (e.drop) { e.vy += 1600 * dt; e.y += e.vy * dt; if (e.y >= FY[e.f]) { e.y = FY[e.f]; e.drop = false; e.vy = 0; } return; }
      if (lock) return;
      if (e.lad) { const L = e.lad, yTop = FY[L.f + 1], yBot = FY[L.f];
        // step off sideways: push LEFT / RIGHT (more than up/down) near a floor and you hop onto it — no pixel-perfect stops
        if (ax && Math.abs(a.x) >= Math.abs(a.y) * 0.8) { const nf = e.y - yTop < yBot - e.y ? L.f + 1 : L.f;
          if (Math.abs(e.y - FY[nf]) < 44) { e.y = FY[nf]; e.f = nf; e.lad = null; e.face = ax; e.x = clamp(e.x + ax * sp * dt, XL, XR); return; } }
        e.y += ay * cs * dt;
        if (e.y <= yTop) { e.y = yTop; e.f = L.f + 1; e.lad = null; } else if (e.y >= yBot) { e.y = yBot; e.f = L.f; e.lad = null; } return; }
      if (ay) { const L = this.ladAt(e, ay); if (L) { e.lad = L; e.x = L.x; e.y += ay * 2; return; } }
      if (ax) { e.face = ax; const x0 = e.x; e.x = clamp(e.x + ax * sp * dt, XL, XR); e.moving = e.x !== x0; }
    },
    same(a, b, r = 34) { if (a.lad || b.lad || a.drop || b.drop) return Math.abs(a.x - b.x) < 26 && Math.abs(a.y - b.y) < 40; return a.f === b.f && Math.abs(a.x - b.x) < r; },
    caught(m, S, why) { const bi = S.on[this.bk(S)]; S.pts[this.bk(S)] += 3; MGH.pop(`CAUGHT! +3 ${why || ''}`, S.R.x, S.R.y - 90, m.players[bi].color, 24); Sfx.boom(); MGH.shake && MGH.shake(6);
      S.R = ent(S.R.f >= 2 ? 1170 : 110, 3); S.R.inv = 2.2; S.B.cd = 1; },
    update(m, S, dt) {
      if (S.wait > 0) { S.wait -= dt; return; }
      if (S.halfEnd) { S.halfEnd -= dt; if (S.halfEnd <= 0) { S.halfEnd = 0; if (S.half >= 2) { m.finish(this.score(m, S)); return; } S.role = 1 - S.role; S.ht = HALF; this.reset(S); S.wait = 2.6; } return; }
      S.ht -= dt; if (S.ht <= 0) { S.half++; S.halfEnd = 2.5; Sfx.star(); return; }
      const Rn = S.R, Br = S.B, ri = S.on[this.rk(S)], bi = S.on[this.bk(S)];
      [Rn, Br].forEach(e => { e.stun = Math.max(0, e.stun - dt); e.cd = Math.max(0, e.cd - dt); e.inv = Math.max(0, e.inv - dt); e.bcd = Math.max(0, e.bcd - dt); });
      S.power = Math.max(0, S.power - dt);
      // ---- runner
      this.move(m, S, Rn, ri, S.power > 0 ? 240 : 215, 175, dt, Rn.stun > 0);
      if (m.pressed(ri, 'a') && Rn.cd <= 0 && !Rn.lad) { Rn.cd = 0.35; Rn.punch = 0.15; if (!m.bot(ri)) Sfx.tone(300, 0.05, 'square', 0.03);
        if (S.power > 0 && !(Br.ko > 0) && !Br.fly && !Br.lad && Br.f === Rn.f && (Br.x - Rn.x) * Rn.face > -12 && Math.abs(Br.x - Rn.x) < 84) {
          Br.fly = { vx: Rn.face * 720, vy: -560, r: 0 }; Br.wind = 0; Br.stun = 0; Rn.punch = 0.3; S.pts[this.rk(S)] += 5; Sfx.punch(); Sfx.boom(); MGH.shake(9);
          MGH.pop('SPINACH PUNCH! +5', Br.x, Br.y - 100, m.players[ri].color, 26); MGH.burst(Br.x, Br.y - 40, ['#fff', '#7aff6a', '#ffe04a'], 22, { speed: 320 }); }
        S.bot.forEach(b => { if (b.f === Rn.f && (b.x - Rn.x) * Rn.face > -10 && Math.abs(b.x - Rn.x) < 64) { b.dead = true; MGH.burst(b.x, FY[b.f] - 20, ['#8ad0a0', '#fff'], 8); } });
        CRANKS.forEach((c, k) => { const C = S.cr[k]; if (C.ready <= 0 && c.f === Rn.f && Math.abs(c.x - Rn.x) < 56) { C.ready = 10; C.bag = c.f; C.by = FY[c.f] - 120; Sfx.tone(200, 0.2, 'sawtooth', 0.04, 80); } }); }
      Rn.punch = Math.max(0, (Rn.punch || 0) - dt);
      // ---- brute
      if (Br.fly) { const F = Br.fly; Br.x += F.vx * dt; Br.y += F.vy * dt; F.vy += 1500 * dt; F.r += Math.sign(F.vx) * 11 * dt; Br.lad = null; Br.drop = 0;
        if (Br.x < 40 || Br.x > 1240) F.vx *= -0.3;
        if (Br.y > 700) { Br.fly = null; Br.ko = 4; Br.y = 700; MGH.burst(Br.x, 684, ['#7ac8ff', '#fff', '#bfe8ff'], 26, { speed: 260 }); Sfx.boom(); } }
      const lockB = Br.stun > 0 || Br.wind > 0 || Br.ko > 0 || !!Br.fly;
      if (Br.fly) {} else if (Br.ko > 0) { Br.ko -= dt; if (Br.ko <= 0) { Object.assign(Br, ent(Rn.x < 640 ? 1170 : 110, 0)); Br.inv = 1; } }
      else this.move(m, S, Br, bi, 190, 150, dt, lockB);
      if (!lockB && !Br.lad && !Br.drop && Br.cd <= 0) { const ay = m.axis(bi).y;
        if (m.pressed(bi, 'a')) { Br.wind = ay < -0.5 ? 0.32 : ay > 0.5 ? 0.32 : 0.16; Br.windK = ay < -0.5 ? 'up' : ay > 0.5 ? 'down' : 'fwd'; Br.cd = 0.9; }
        else if (m.pressed(bi, 'b')) { if (ay > 0.5 && Br.f > 0) { (S.holes = S.holes || []).push({ x: Br.x, f: Br.f, t: 0 }); Br.drop = true; Br.f--; Br.vy = 0; Br.cd = 0.5; if (!m.bot(bi)) Sfx.tone(400, 0.15, 'sine', 0.04, 150); }
          else if (Br.bcd <= 0) { S.bot.push({ x: Br.x + Br.face * 20, f: Br.f, v: Br.face * 380, t: 0 }); Br.bcd = 3.2; Br.cd = 0.4; Br.throwT = 0.3; } } }
      Br.throwT = Math.max(0, (Br.throwT || 0) - dt); (S.holes || []).forEach(h => { h.t += dt; }); S.holes = (S.holes || []).filter(h => h.t < 1.6); (S.chips || []).forEach(c => { c.t += dt; c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; }); S.chips = (S.chips || []).filter(c => c.t < 1.4 && c.y < 700);
      if (Br.wind > 0) { Br.wind -= dt; if (Br.wind <= 0) { Br.wind = 0; Br.swing = 0.18; if (Br.windK !== 'fwd') { const fy = FY[Br.f + (Br.windK === 'up' ? 1 : 0)] || FY[Br.f]; S.chips = S.chips || []; for (let q = 0; q < 10; q++) S.chips.push({ x: Br.x + R.range(-40, 40), y: fy + 6, vx: R.range(-140, 140), vy: Br.windK === 'up' ? R.range(-380, -120) : R.range(-160, 40), r: R.range(0, 6), vr: R.range(-12, 12), t: 0 }); }
          const hit = Br.windK === 'fwd' ? (!Rn.lad && Rn.f === Br.f && (Rn.x - Br.x) * Br.face > -6 && Math.abs(Rn.x - Br.x) < 70) : (!Rn.lad && Rn.f === Br.f + (Br.windK === 'up' ? 1 : -1) && Math.abs(Rn.x - Br.x) < 64);
          if (hit && Rn.inv <= 0 && S.power <= 0) this.caught(m, S, Br.windK !== 'fwd' ? '(through the floor!)' : ''); else if (!m.bot(bi)) Sfx.tone(160, 0.08, 'square', 0.04); } }
      Br.swing = Math.max(0, (Br.swing || 0) - dt);
      // contact
      if (Br.ko <= 0 && !Br.fly && this.same(Rn, Br)) {
        if (S.power > 0) {}
        else if (Rn.inv <= 0 && Br.stun <= 0) this.caught(m, S);
      }
      // bottles
      S.bot.forEach(b => { b.x += b.v * dt; b.t += dt; if (b.x < XL - 20 || b.x > XR + 20) b.dead = true; if (!b.dead && !Rn.lad && Rn.f === b.f && Math.abs(Rn.x - b.x) < 22 && Rn.inv <= 0 && S.power <= 0) { b.dead = true; this.caught(m, S, '(bottle!)'); } });
      S.bot = S.bot.filter(b => !b.dead);
      // sandbags
      CRANKS.forEach((c, k) => { const C = S.cr[k]; C.ready = Math.max(0, C.ready - dt); if (C.bag >= 0) { C.by += 900 * dt;
          if (Br.ko <= 0 && Br.stun <= 0 && Math.abs(Br.x - c.x) < 46 && Math.abs(Br.y - 40 - C.by) < 40 && Br.y > FY[c.f] + 10) { Br.stun = 3; Br.wind = 0; MGH.pop('BONK! 💫', Br.x, Br.y - 100, m.players[ri].color, 24); Sfx.boom(); C.bag = -1; }
          if (C.by > 700) C.bag = -1; } });
      // the power can
      if (!S.drink && S.power <= 0) { S.dT -= dt; if (S.dT <= 0) { S.drink = Object.assign({}, R.pick(DRINK_SPOTS)); } }
      if (S.drink && !Rn.lad && Rn.f === S.drink.f && Math.abs(Rn.x - S.drink.x) < 26) { S.drink = null; S.power = 7; S.dT = R.range(14, 20); MGH.pop('🥬 SPINACH! Punch the Brute into the sea!', Rn.x, Rn.y - 90, '#ffe04a', 22); Sfx.star(); }
      // the keeper tosses stars
      const K = S.keeper; K.x += K.d * 110 * dt; if (K.x < 200 || K.x > 1080) K.d *= -1; if (Math.random() < 0.004) K.d *= -1;
      K.t -= dt; if (K.t <= 0) { K.t = R.range(1.8, 2.8); S.tok.push({ x: K.x, y: TOPY + 10, f: 3, rest: 0, vy: 0, ph: Math.random() * 6 }); }
      S.tok.forEach(T => { if (T.rest > 0) { T.rest -= dt; if (T.rest <= 0) { T.f--; T.vy = 30; } return; }
        T.vy = Math.min(70, T.vy + 60 * dt); T.y += T.vy * dt; T.x = clamp(T.x + Math.sin(m.t * 2 + T.ph) * 30 * dt, XL + 10, XR - 10);
        const land = T.f >= 0 ? FY[T.f] - 20 : 720; if (T.y >= land) { if (T.f >= 0) { T.y = land; T.rest = 1.7; } else { T.dead = true; S.pts[this.bk(S)] += 1; MGH.pop('sunk · Brute +1', T.x, 660, m.players[bi].color, 14); MGH.burst(T.x, 680, ['#7ac8ff', '#fff'], 8); } } });
      S.tok.forEach(T => { if (!T.dead && Math.abs(T.x - Rn.x) < 30 && Math.abs(T.y - (Rn.y - 30)) < 40) { T.dead = true; S.pts[this.rk(S)] += 1; if (!m.bot(ri)) Sfx.coin(); MGH.pop('+1 ⭐', T.x, T.y - 30, m.players[ri].color, 18); } });
      S.tok = S.tok.filter(T => !T.dead);
    },
    // ----------------------------------------------------------------- bots
    nav(e, tf, tx) { // returns {ax, ay} heading for floor tf at x tx
      if (e.lad) return { ax: 0, ay: tf > e.lad.f ? -1 : 1 };
      if (e.f === tf) return { ax: Math.abs(tx - e.x) > 8 ? Math.sign(tx - e.x) : 0, ay: 0 };
      const up = tf > e.f, opts = LADS.filter(L => L.f === (up ? e.f : e.f - 1)), L = opts.sort((a, b) => Math.abs(a.x - e.x) + Math.abs(a.x - tx) * 0.5 - Math.abs(b.x - e.x) - Math.abs(b.x - tx) * 0.5)[0];
      if (Math.abs(L.x - e.x) > 10) return { ax: Math.sign(L.x - e.x), ay: 0 };
      return { ax: 0, ay: up ? -1 : 1 };
    },
    bot(m, S, i, dt) {
      const v = m.vin[i]; v.ax = v.ay = 0; v.a = v.b = false; const k = S.on.indexOf(i); if (k < 0 || S.wait > 0 || S.halfEnd) return;
      const Rn = S.R, Br = S.B; S.bt = S.bt || [0, 0];
      if (k === this.rk(S)) { // ---- runner bot
        if (Rn.stun > 0) return; let goal = null;
        const near = Br.ko <= 0 && Br.stun <= 0 && S.power <= 0 && ((Br.f === Rn.f && !Br.lad && Math.abs(Br.x - Rn.x) < 230) || (Math.abs(Br.f - Rn.f) === 1 && !Br.lad && Math.abs(Br.x - Rn.x) < 90) || (Br.lad && Math.abs(Br.y - Rn.y) < 120 && Math.abs(Br.x - Rn.x) < 120));
        const crank = CRANKS.findIndex((c, q) => S.cr[q].ready <= 0 && c.f === Rn.f && Math.abs(c.x - Rn.x) < 320 && Br.f < c.f && Math.abs(Br.x - c.x) < 120 && Br.stun <= 0);
        const bt = S.bot.find(b => b.f === Rn.f && Math.sign(Rn.x - b.x) === Math.sign(b.v) && Math.abs(Rn.x - b.x) < 120);
        if (bt) { if (Rn.face !== Math.sign(bt.x - Rn.x)) v.ax = Math.sign(bt.x - Rn.x) * 0.5; else if (Math.abs(bt.x - Rn.x) < 60) v.a = pulse(m, i, 'a'); return; }
        if (crank >= 0) { const c = CRANKS[crank]; if (Math.abs(c.x - Rn.x) < 40) { if (Rn.face !== Math.sign(c.x - Rn.x || 1)) v.ax = Math.sign(c.x - Rn.x || 1) * 0.5; else v.a = pulse(m, i, 'a'); return; } goal = { f: c.f, x: c.x }; }
        else if (S.power > 0 && !(Br.ko > 0) && !Br.fly) { if (!Br.lad && !Rn.lad && Br.f === Rn.f && Math.abs(Br.x - Rn.x) < 70) { if (Rn.face !== Math.sign(Br.x - Rn.x || 1)) v.ax = Math.sign(Br.x - Rn.x || 1) * 0.5; else v.a = pulse(m, i, 'a'); return; } goal = { f: Br.lad ? Br.lad.f : Br.f, x: Br.x }; }
        else if (near) { // run: change floors away from the brute, or along the floor
          const dirAway = Math.sign(Rn.x - Br.x) || 1, tf = Br.f >= Rn.f ? Math.max(0, Rn.f - 1) : Math.min(3, Rn.f + 1);
          const L = LADS.filter(L2 => L2.f === (tf > Rn.f ? Rn.f : Rn.f - 1) && Math.sign(L2.x - Br.x) === dirAway).sort((a, b) => Math.abs(a.x - Rn.x) - Math.abs(b.x - Rn.x))[0];
          goal = L && tf !== Rn.f ? { f: tf, x: L.x + dirAway * 60 } : { f: Rn.f, x: clamp(Rn.x + dirAway * 300, XL, XR) };
          if (Rn.lad) { const n = this.nav(Rn, goal.f, goal.x); v.ax = n.ax; v.ay = n.ay; return; } }
        else if (S.drink) goal = { f: S.drink.f, x: S.drink.x };
        else { const T = S.tok.slice().sort((a, b) => this.tokCost(Rn, a) - this.tokCost(Rn, b))[0]; if (T) goal = { f: T.rest > 0 ? T.f : Math.max(0, T.f), x: T.x }; }
        if (!goal) goal = { f: 2, x: 640 };
        const n = this.nav(Rn, goal.f, goal.x); v.ax = n.ax; v.ay = n.ay;
      } else { // ---- brute bot
        if (Br.stun > 0 || Br.ko > 0 || Br.wind > 0) return;
        const rf = Rn.lad ? Rn.lad.f : Rn.f;
        if (S.power > 0) { const far = Rn.x < 640 ? 1180 : 100, tf = Rn.f >= 2 ? 0 : 3; const n = this.nav(Br, tf, far); v.ax = n.ax; v.ay = n.ay; return; }
        S.bt[k] -= dt;
        if (!Rn.lad && !Br.lad && !Br.drop && Br.cd <= 0) {
          if (Math.abs(Rn.f - Br.f) === 1 && Math.abs(Rn.x - Br.x) < 52 && Math.random() < 0.5) { v.ay = Rn.f > Br.f ? -1 : 1; v.a = pulse(m, i, 'a'); return; }
          if (Rn.f === Br.f && Math.abs(Rn.x - Br.x) < 62 && Math.sign(Rn.x - Br.x) === Br.face) { v.a = pulse(m, i, 'a'); return; }
          if (Rn.f === Br.f && Br.bcd <= 0 && Math.abs(Rn.x - Br.x) > 140 && Math.abs(Rn.x - Br.x) < 520 && Math.sign(Rn.x - Br.x) === Br.face && Math.random() < 0.04) { v.b = pulse(m, i, 'b'); return; }
          if (Rn.f < Br.f && Br.f > 0 && Math.abs(Rn.x - Br.x) < 200 && !LADS.some(L => L.f === Br.f - 1 && Math.abs(L.x - Br.x) < 120) && Math.random() < 0.1) { v.ay = 1; v.b = pulse(m, i, 'b'); return; }
        }
        const n = this.nav(Br, rf, Rn.x); v.ax = n.ax; v.ay = n.ay;
        if (Br.f === rf && !Br.lad && Math.abs(Rn.x - Br.x) < 8) v.ax = Math.sign(Rn.x - Br.x) || Br.face;
      }
    },
    tokCost(e, T) { const f = T.rest > 0 ? T.f : Math.max(0, T.f); return Math.abs(f - e.f) * 260 + Math.abs(T.x - e.x) + (T.rest > 0 ? 0 : 80) - (T.f <= 0 ? 120 : 0); },
    score(m, S) { return DU.scores(m, S.pts[0], S.pts[1]); },
    hud(m, S, i) { const k = S.on.indexOf(i); return DU.hud(m, i, k < 0 ? '' : `${S.pts[k]} pts · ${k === S.role ? 'RUNNER' : 'BRUTE'}`); },
    // ----------------------------------------------------------------- drawing
    // ----------------------------------------------------------------- the static harbour (baked once)
    bake() {
      return GX.bake('harbor2', g => {
        GX.vfill(g, 0, 40, 1280, 560, ['#2a1c4a', '#7a3a6a', '#e86a5a', '#ffb070', '#ffd8a0']);
        // sun low over the sea + glow
        const sg = g.createRadialGradient(980, 560, 10, 980, 560, 360); sg.addColorStop(0, 'rgba(255,240,190,0.9)'); sg.addColorStop(0.15, 'rgba(255,200,120,0.45)'); sg.addColorStop(1, 'rgba(255,160,100,0)'); g.fillStyle = sg; g.fillRect(500, 200, 900, 420);
        g.fillStyle = '#fff2c8'; g.beginPath(); g.arc(980, 575, 46, 0, 7); g.fill();
        // long sunset clouds with lit undersides
        [[160, 140, 260], [520, 210, 320], [900, 120, 280], [1160, 250, 200], [300, 300, 240]].forEach(([x, y, w]) => { g.fillStyle = 'rgba(120,60,110,0.55)'; g.beginPath(); g.ellipse(x, y, w / 2, 12, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,170,130,0.55)'; g.beginPath(); g.ellipse(x + 10, y + 6, w / 2 - 20, 5, 0, 0, 7); g.fill(); });
        // far shore: hills, a town and a cliff lighthouse
        g.fillStyle = '#5a3a5a'; g.beginPath(); g.moveTo(0, 600); for (let x = 0; x <= 1280; x += 40) g.lineTo(x, 560 - Math.sin(x * 0.006) * 26 - Math.sin(x * 0.017) * 10); g.lineTo(1280, 600); g.fill();
        g.fillStyle = '#4a2c4a'; for (let k = 0; k < 26; k++) { const x = 40 + k * 22 + (k % 3) * 4, h = 14 + (k * 7) % 22; g.fillRect(x, 586 - h, 16, h); g.fillStyle = 'rgba(255,220,140,0.7)'; if (k % 2) g.fillRect(x + 5, 590 - h, 3, 3); g.fillStyle = '#4a2c4a'; }
        g.fillStyle = '#3a2440'; g.beginPath(); g.moveTo(1180, 600); g.lineTo(1210, 540); g.lineTo(1280, 530); g.lineTo(1280, 600); g.fill(); g.fillStyle = '#f0e8e0'; g.fillRect(1226, 500, 10, 40); g.fillStyle = '#c8384a'; g.fillRect(1226, 512, 10, 6); g.fillRect(1226, 528, 10, 6);
        // a tall ship on the horizon
        g.fillStyle = '#3a2440'; g.beginPath(); g.moveTo(640, 592); g.lineTo(720, 592); g.lineTo(708, 602); g.lineTo(650, 602); g.fill(); g.fillRect(668, 540, 2, 52); g.fillRect(692, 548, 2, 44); g.beginPath(); g.moveTo(670, 545); g.lineTo(670, 586); g.lineTo(690, 584); g.fill(); g.beginPath(); g.moveTo(694, 552); g.lineTo(694, 586); g.lineTo(710, 584); g.fill();
        // sea base
        GX.vfill(g, 0, 600, 1280, 120, ['#c86a6a', '#5a4a7a', '#24305a']);
        // lighthouse gallery (the keeper's balcony)
        GX.vfill(g, 150, TOPY - 6, 980, 18, ['#8a5a32', '#5a3a1e']); g.fillStyle = '#c8384a'; g.fillRect(150, TOPY - 44, 980, 8); g.fillStyle = '#e8e0d0'; g.fillRect(150, TOPY - 36, 980, 3);
        g.fillStyle = '#3a2a2a'; for (let x = 158; x < 1130; x += 24) g.fillRect(x, TOPY - 33, 3, 28);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(150, TOPY + 12, 980, 6);
        // timber posts with cross-bracing between the decks
        const POSTS = [80, 300, 520, 740, 960, 1180];
        FY.forEach((y, f) => { const yb = f === 0 ? 712 : FY[f - 1];
          POSTS.forEach(x => { GX.vfill(g, x - 7, y + 12, 14, yb - y - 12, ['#6a4224', '#3a2412']); g.fillStyle = 'rgba(255,200,140,0.15)'; g.fillRect(x - 7, y + 12, 3, yb - y - 12); if (f === 0) { g.fillStyle = 'rgba(20,40,40,0.5)'; g.fillRect(x - 7, 680, 14, 32); } });
          if (f > 0) for (let k = 0; k < POSTS.length - 1; k++) { const a = POSTS[k] + 7, b2 = POSTS[k + 1] - 7; g.strokeStyle = 'rgba(70,44,22,0.75)'; g.lineWidth = 5; g.beginPath(); g.moveTo(a, y + 18); g.lineTo(b2, yb - 10); g.moveTo(b2, y + 18); g.lineTo(a, yb - 10); g.stroke(); } });
        // the decks: planks with gaps, nail heads, sunlit edge and a dark underside
        FY.forEach(y => { GX.vfill(g, XL - 24, y - 2, XR - XL + 48, 18, ['#d8a060', '#a8703a', '#6a4220']);
          for (let x = XL - 24; x < XR + 24; x += 38) { g.fillStyle = 'rgba(50,25,8,0.55)'; g.fillRect(x, y - 2, 2, 18); g.fillStyle = '#4a3020'; g.beginPath(); g.arc(x + 6, y + 3, 1.3, 0, 7); g.arc(x + 6, y + 11, 1.3, 0, 7); g.fill(); }
          g.fillStyle = 'rgba(255,230,180,0.55)'; g.fillRect(XL - 24, y - 2, XR - XL + 48, 2); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(XL - 24, y + 16, XR - XL + 48, 5); });
        // props: barrels, crates, rope coils, a net, bollards, a life ring
        const barrel = (x, y) => { GX.vfill(g, x - 13, y - 34, 26, 34, ['#9a6a3a', '#6a4220']); g.fillStyle = '#3a3a44'; g.fillRect(x - 14, y - 30, 28, 3); g.fillRect(x - 14, y - 8, 28, 3); g.fillStyle = 'rgba(255,220,170,0.25)'; g.fillRect(x - 10, y - 34, 4, 34); };
        const crate = (x, y, w = 34) => { g.fillStyle = '#a07a44'; g.fillRect(x - w / 2, y - w, w, w); g.strokeStyle = '#6a4a22'; g.lineWidth = 3; g.strokeRect(x - w / 2 + 2, y - w + 2, w - 4, w - 4); g.beginPath(); g.moveTo(x - w / 2 + 3, y - w + 3); g.lineTo(x + w / 2 - 3, y - 3); g.stroke(); };
        const coil = (x, y) => { g.strokeStyle = '#d8c090'; g.lineWidth = 3; for (let q = 0; q < 3; q++) { g.beginPath(); g.ellipse(x, y - 4 - q * 3, 14 - q * 3, 4, 0, 0, 7); g.stroke(); } };
        barrel(200, FY[0]); barrel(228, FY[0]); crate(520, FY[0], 30); coil(760, FY[0]); crate(1010, FY[1]); barrel(330, FY[2]); coil(560, FY[1]); crate(700, FY[3], 28); barrel(1060, FY[3]); coil(200, FY[2]);
        [[300, 1], [960, 2]].forEach(([x, f]) => { g.strokeStyle = 'rgba(200,190,160,0.6)'; g.lineWidth = 1; for (let q = 0; q < 6; q++) { g.beginPath(); g.moveTo(x - 30 + q * 10, FY[f] + 18); g.quadraticCurveTo(x - 24 + q * 10, FY[f] + 70, x - 30 + q * 10, FY[f] + 110); g.stroke(); } for (let q = 0; q < 6; q++) { g.beginPath(); g.moveTo(x - 32, FY[f] + 26 + q * 16); g.quadraticCurveTo(x, FY[f] + 36 + q * 16, x + 32, FY[f] + 26 + q * 16); g.stroke(); } });
        g.strokeStyle = '#e8e0d0'; g.lineWidth = 6; g.beginPath(); g.arc(740, FY[1] + 60, 15, 0, 7); g.stroke(); g.strokeStyle = '#c8384a'; g.lineWidth = 6; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(740, FY[1] + 60, 15, q * 1.57, q * 1.57 + 0.5); g.stroke(); }
        // ladders: two rails with highlights and rungs
        LADS.forEach(L => { const y1 = FY[L.f + 1] - 2, y0 = FY[L.f]; [-13, 13].forEach(dx => { GX.vfill(g, L.x + dx - 3, y1, 6, y0 - y1, ['#8a5a2a', '#5a3a1a']); g.fillStyle = 'rgba(255,220,170,0.3)'; g.fillRect(L.x + dx - 3, y1, 2, y0 - y1); });
          for (let y = y1 + 14; y < y0; y += 18) { g.fillStyle = '#7a4e24'; g.fillRect(L.x - 12, y - 2, 24, 4); g.fillStyle = 'rgba(255,220,170,0.3)'; g.fillRect(L.x - 12, y - 2, 24, 1); } });
      });
    },
    draw(m, S, g) {
      const t = m.t, ri = S.on[this.rk(S)], bi = S.on[this.bk(S)];
      GX.blit(g, this.bake());
      // sea: moving swells, the sun's shimmer, foam at the posts
      for (let k = 0; k < 7; k++) { const y = 612 + k * 15, sp = 20 + k * 8; g.strokeStyle = `rgba(255,220,200,${0.12 + k * 0.03})`; g.lineWidth = 2; g.beginPath(); for (let x = -20; x <= 1300; x += 20) g.lineTo(x, y + Math.sin(x * 0.03 + t * (1 + k * 0.2) + k) * 2.5); g.stroke(); }
      for (let k = 0; k < 16; k++) { const y = 606 + k * 7, w = 70 - k * 2 + Math.sin(t * 3 + k) * 14; g.fillStyle = `rgba(255,236,190,${0.45 - k * 0.022})`; g.fillRect(980 - w / 2 + Math.sin(t * 2 + k * 1.7) * 8, y, w, 2); }
      [80, 300, 520, 740, 960, 1180].forEach(x => { g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(x, 682 + Math.sin(t * 2 + x) * 1.5, 14 + Math.sin(t * 3 + x) * 3, 3, 0, 0, 7); g.fill(); });
      // gulls
      for (let k = 0; k < 4; k++) { const x = (k * 360 + t * (30 + k * 6)) % 1400 - 60, y = 200 + k * 40 + Math.sin(t + k) * 14, f = Math.sin(t * 6 + k) * 6; g.strokeStyle = 'rgba(40,20,40,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 10, y - f); g.quadraticCurveTo(x - 4, y - 4, x, y); g.quadraticCurveTo(x + 4, y - 4, x + 10, y - f); g.stroke(); }
      // hanging lanterns under each deck
      FY.slice(1).forEach((y, k) => [190, 630, 1070].forEach((x, q) => { const fl = 0.85 + Math.sin(t * 9 + x + k) * 0.08; MGH.glow(g, x, y + 40, 46, `rgba(255,200,110,${0.35 * fl})`); g.strokeStyle = '#2a1a10'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + 18); g.lineTo(x, y + 30); g.stroke(); g.fillStyle = '#2a2a30'; g.fillRect(x - 6, y + 30, 12, 3); g.fillStyle = `rgba(255,214,130,${fl})`; g.fillRect(x - 5, y + 33, 10, 13); g.fillStyle = '#2a2a30'; g.fillRect(x - 6, y + 46, 12, 3); }));
      // the keeper: an old sailor in a captain's cap tossing stars from the gallery
      { const K = S.keeper, x = K.x, y = TOPY - 4, w = Math.sin(t * 8) * 2; g.fillStyle = '#1e2a4a'; MGH.rr(g, x - 11, y - 26, 22, 26, 6); g.fill(); g.fillStyle = '#e8c060'; g.fillRect(x - 1, y - 24, 2, 20);
        g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(x, y - 34, 10, 0, 7); g.fill(); g.fillStyle = '#f4f4f4'; g.beginPath(); g.ellipse(x + K.d * 2, y - 27, 9, 6, 0, 0, Math.PI); g.fill();
        g.fillStyle = '#1a2440'; g.fillRect(x - 12, y - 46, 24, 7); g.fillStyle = '#fff'; g.fillRect(x - 10, y - 50, 20, 5); g.fillStyle = '#1a1a2a'; g.fillRect(x - 13 + (K.d > 0 ? 8 : 0), y - 40, 18, 3);
        g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(x - 3 + K.d * 2, y - 35, 1.6, 0, 7); g.arc(x + 3 + K.d * 2, y - 35, 1.6, 0, 7); g.fill();
        g.fillStyle = '#1e2a4a'; g.save(); g.translate(x + K.d * 10, y - 20); g.rotate(-K.d * (0.6 + (K.t < 0.25 ? 1.4 : 0)) + w * 0.02); g.fillRect(-3, -14, 6, 14); g.restore(); }
      // cranks + sandbags: a geared winch post with a hanging bag (dotted line shows where it falls)
      CRANKS.forEach((c, k) => { const C = S.cr[k], y = FY[c.f], rdy = C.ready <= 0;
        g.strokeStyle = rdy ? 'rgba(255,200,80,0.55)' : 'rgba(80,60,40,0.35)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(c.x, y + 20); g.lineTo(c.x, 660); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#4a4a52'; g.fillRect(c.x - 5, y - 40, 10, 40); g.save(); g.translate(c.x, y - 38); g.rotate(C.ready > 0 ? t * 6 : 0); g.fillStyle = rdy ? '#e8a020' : '#7a7a80'; for (let q = 0; q < 8; q++) { g.rotate(Math.PI / 4); g.fillRect(-2, -14, 4, 5); } g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.fillStyle = '#2a2a30'; g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill(); g.restore();
        if (rdy) { g.fillStyle = 'rgba(232,160,32,0.9)'; MGH.rr(g, c.x - 22, y - 70, 44, 16, 8); g.fill(); MGH.text(g, 'CRANK', c.x, y - 58, 10, '#2a1a00', 'center', 'bold'); }
        const by = C.bag >= 0 ? C.by : y - 120;
        if (rdy || C.bag >= 0) { if (C.bag < 0) { g.strokeStyle = '#5a4a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(c.x, y - 150); g.lineTo(c.x, by - 20); g.stroke(); }
          const sw = C.bag < 0 ? Math.sin(t * 1.6 + k) * 0.06 : 0; g.save(); g.translate(c.x, by); g.rotate(sw); GX.vfill(g, -16, -20, 32, 40, ['#c8a070', '#8a6a3a']); g.fillStyle = '#c8a070'; g.beginPath(); g.ellipse(0, 4, 17, 17, 0, 0, 7); g.fill(); g.fillStyle = '#7a5a30'; g.fillRect(-7, -24, 14, 7); g.strokeStyle = 'rgba(90,60,30,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-8, -2); g.lineTo(8, 10); g.moveTo(8, -2); g.lineTo(-8, 10); g.stroke(); g.restore(); } });
      // broken planks where the Brute dropped through
      (S.holes || []).forEach(h => { const y = FY[h.f], a = Math.min(1, (1.6 - h.t) / 0.4); g.save(); g.globalAlpha = a; g.fillStyle = '#1a0e06'; g.beginPath(); g.moveTo(h.x - 26, y - 2); g.lineTo(h.x - 14, y + 8); g.lineTo(h.x - 4, y - 2); g.lineTo(h.x + 8, y + 10); g.lineTo(h.x + 22, y - 2); g.lineTo(h.x + 20, y + 16); g.lineTo(h.x - 24, y + 16); g.fill(); g.strokeStyle = '#d8a060'; g.lineWidth = 2; g.beginPath(); g.moveTo(h.x - 26, y - 2); g.lineTo(h.x - 32, y - 10); g.moveTo(h.x + 22, y - 2); g.lineTo(h.x + 30, y - 9); g.stroke(); g.restore(); });
      // wood chips flying from punches through the floor
      (S.chips || []).forEach(c => { g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.globalAlpha = Math.max(0, 1 - c.t / 1.4); g.fillStyle = '#c8904a'; g.fillRect(-5, -1.5, 10, 3); g.restore(); });
      // power can
      if (S.drink) { const x = S.drink.x, y = FY[S.drink.f] - 22 + Math.sin(t * 4) * 3; MGH.glow(g, x, y, 34, 'rgba(255,230,80,0.6)'); GX.vfill(g, x - 10, y - 14, 20, 28, ['#5ae87a', '#1a8a3a']); g.fillStyle = '#d8d8e0'; g.fillRect(x - 10, y - 16, 20, 4); g.fillRect(x - 10, y + 13, 20, 3); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - 7, y - 12, 3, 24); g.fillStyle = '#f4f0e0'; g.fillRect(x - 10, y - 6, 20, 12); g.fillStyle = '#3aa83a'; g.beginPath(); g.ellipse(x - 3, y, 5, 3, -0.6, 0, 7); g.ellipse(x + 3, y - 1, 5, 3, 0.6, 0, 7); g.fill(); g.strokeStyle = '#1a6a1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x, y - 3); g.stroke(); }
      // stars
      S.tok.forEach(T => { const sc = T.rest > 0 && T.rest < 0.5 ? (Math.sin(t * 30) > 0 ? 1 : 0.6) : 1; MGH.glow(g, T.x, T.y, 22, 'rgba(255,220,90,0.35)'); MGH.star(g, T.x, T.y, 13 * sc, '#ffd84a', t * 2 + T.ph, true); });
      // bottles: green glass with a cork and a glint, spinning end over end
      S.bot.forEach(b => { g.save(); g.translate(b.x, FY[b.f] - 18); g.rotate(b.t * 14); g.fillStyle = '#2a8a4a'; MGH.rr(g, -6, -8, 12, 20, 4); g.fill(); g.fillRect(-2.5, -16, 5, 9); g.fillStyle = '#c89a60'; g.fillRect(-2.5, -19, 5, 4); g.fillStyle = 'rgba(220,255,230,0.6)'; g.fillRect(-4, -6, 2, 14); g.restore(); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x - Math.sign(b.v) * 10, FY[b.f] - 18); g.lineTo(b.x - Math.sign(b.v) * 40, FY[b.f] - 18); g.stroke(); });
      // ---- characters
      const drawE = (e, i, role) => { if (e.inv > 0 && Math.sin(t * 30) > 0.3) return;
        if (e.ko > 0) { const x = e.x, y = 684 + Math.sin(t * 4) * 3, p = m.players[i]; g.save(); g.beginPath(); g.rect(0, 0, 1280, 684); g.clip(); Char.draw(g, x, y - 14, 22, p.el.id, p.color, { mood: 'shock', headOnly: true, seed: i * 1.7, look: { x: Math.sin(t * 2), y: -0.3 } }); g.restore();
          g.fillStyle = 'rgba(255,255,255,0.6)'; for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(x - 26 + q * 13, 686 + Math.sin(t * 8 + q) * 2, 4, 0, 7); g.fill(); } return; }
        const big = role === 'B' ? 27 : 21, f = e.face, B = role === 'B';
        const mood = B ? (S.power > 0 ? 'scared' : e.stun > 0 ? 'dizzy' : e.wind > 0 || e.swing > 0 ? 'angry' : 'determined') : (S.power > 0 ? 'cheer' : e.stun > 0 ? 'dizzy' : 'excited');
        if (!B && S.power > 0) MGH.glow(g, e.x, e.y - 24, 46, 'rgba(255,230,80,0.5)');
        // telegraph: the Brute's wind-up lights up exactly where the punch will land
        if (B && e.wind > 0 && e.windK !== 'fwd') { const fy = FY[e.f + (e.windK === 'up' ? 1 : -1)]; if (fy) { const a = 0.25 + 0.25 * Math.sin(t * 30); g.fillStyle = `rgba(255,60,40,${a})`; g.fillRect(e.x - 64, fy - 46, 128, 46); g.fillStyle = `rgba(255,60,40,${a + 0.3})`; g.fillRect(e.x - 64, fy - 2, 128, 4); } }
        let hands, feet, rot = 0, dy = 0;
        if (B && e.fly) { hands = { n: { x: -1.2, y: -2.4, d: 230, o: true, m: false }, f: { x: 1.2, y: -2.2, d: 310, o: true, m: false } }; g.save(); g.translate(e.x, e.y - 30); g.rotate(e.fly.r); hero(g, m, i, 0, 30, big, 'dizzy', { look: { x: f, y: 0 }, walk: 0, t, hands }); g.restore();
          g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; for (let q = 0; q < 4; q++) { const ox = -Math.sign(e.fly.vx) * (30 + q * 16); g.beginPath(); g.moveTo(e.x + ox, e.y - 50 + q * 10); g.lineTo(e.x + ox - Math.sign(e.fly.vx) * 30, e.y - 50 + q * 10 + 8); g.stroke(); } g.restore(); return; }
        if (e.lad) { // climbing: hand over hand on the rungs above, the opposite foot stepping up with each pull
          const c = Math.sin(e.y * 0.085), up = Math.max(0, c), dn = Math.max(0, -c);
          hands = { n: { x: -1.12, y: -1.2 - up * 1.4, d: -90, o: false, m: true }, f: { x: 1.12, y: -1.2 - dn * 1.4, d: -90, o: false, m: false } };
          feet = [{ x: -0.34, lift: dn * 0.6, tip: 0 }, { x: 0.36, lift: up * 0.6, tip: 0 }]; dy = -Math.abs(c) * 4; rot = c * 0.07; }
        else if (B && e.wind > 0) { const k = e.windK; hands = k === 'up' ? { n: { x: 0.6, y: 0.4, d: 120, o: false, m: false }, f: { x: 0.9, y: 0.1, d: 90, o: false, m: false } } : k === 'down' ? { n: { x: -0.4, y: -2.8, d: 260, o: false, m: false }, f: { x: 0.4, y: -2.8, d: 280, o: false, m: false } } : { n: { x: 1.1, y: -0.8, d: 30, o: false, m: false }, f: { x: -0.9, y: -0.4, d: 170, o: false, m: false } }; rot = k === 'fwd' ? -0.12 * f : 0; dy = k === 'down' ? -6 : 3; }
        else if (B && e.swing > 0) { const k = e.windK; hands = k === 'up' ? { n: { x: -0.3, y: -3.2, d: 270, o: false, m: false }, f: { x: 0.6, y: -1.2, d: 90, o: false, m: false } } : k === 'down' ? { n: { x: -0.6, y: 0.6, d: 100, o: false, m: false }, f: { x: 0.2, y: 0.6, d: 80, o: false, m: false } } : { n: { x: -2.3, y: -0.7, d: 180, o: false, m: false }, f: { x: 0.8, y: -0.3, d: 30, o: false, m: false } }; rot = k === 'fwd' ? 0.18 * f : 0; dy = k === 'down' ? 8 : 0; }
        else if (B && e.throwT > 0) { const q = e.throwT / 0.3; hands = { n: { x: -0.5 - (1 - q) * 1.5, y: -2.6 + (1 - q) * 2, d: 200, o: true, m: false }, f: { x: 0.8, y: -0.4, d: 40, o: false, m: false } }; }
        else if (!B && e.punch > 0) hands = S.power > 0 ? { n: { x: -2.7, y: -1.1, d: 180, o: false, m: true }, f: { x: 0.9, y: -0.5, d: 30, o: false, m: false } } : { n: { x: -2.2, y: -0.8, d: 180, o: false, m: false }, f: { x: 0.7, y: -0.4, d: 30, o: false, m: false } };
        else if (e.drop) hands = { n: { x: -1, y: -2.6, d: 230, o: true, m: false }, f: { x: 1, y: -2.6, d: 310, o: true, m: false } };
        else if (B) hands = { n: { x: -1.2, y: -0.9, d: 160, o: false, m: false }, f: { x: 0.9, y: -0.9, d: 20, o: false, m: false } };
        g.save(); if (rot || dy) { g.translate(e.x, e.y); g.rotate(rot); g.translate(-e.x, -e.y + dy); }
        hero(g, m, i, e.x, e.y, big, mood, { look: { x: e.lad ? 0 : f, y: e.lad ? -1 : B && e.windK === 'down' && e.wind > 0 ? 0.6 : 0 }, walk: !e.lad && !(e.wind > 0) && e.moving ? 1 : 0, t, hands, feet });
        g.restore();
        // punch impact: a sharp white flash and speed lines (no cartoon fists)
        if ((B && e.swing > 0) || (!B && e.punch > 0)) { const up = B ? (e.windK === 'up' ? -1 : e.windK === 'down' ? 1 : 0) : 0, ix = e.x + (up ? 0 : f * (B ? 58 : 44)), iy = up < 0 ? FY[e.f + 1] + 4 : up > 0 ? FY[e.f] + 10 : e.y - big * 1.4, q = 1 - (B ? e.swing / 0.18 : e.punch / 0.15);
          g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(ix, iy, 0, ix, iy, 30); gr.addColorStop(0, `rgba(255,250,230,${0.8 * (1 - q)})`); gr.addColorStop(1, 'rgba(255,250,230,0)'); g.fillStyle = gr; g.beginPath(); g.arc(ix, iy, 30, 0, 7); g.fill(); g.restore();
          g.strokeStyle = `rgba(255,255,255,${0.8 * (1 - q)})`; g.lineWidth = 2; for (let k = 0; k < 5; k++) { const an = k * 1.25 + 0.3, r1 = 10 + q * 10, r2 = 20 + q * 18; g.beginPath(); g.moveTo(ix + Math.cos(an) * r1, iy + Math.sin(an) * r1); g.lineTo(ix + Math.cos(an) * r2, iy + Math.sin(an) * r2); g.stroke(); } }
        const tag = B ? 'BRUTE' : 'RUNNER'; g.fillStyle = B ? 'rgba(160,20,20,0.85)' : 'rgba(20,90,160,0.85)'; MGH.rr(g, e.x - 30, e.y - big * 2.6 - 30, 60, 17, 8); g.fill(); MGH.text(g, tag, e.x, e.y - big * 2.6 - 17, 11, '#fff', 'center', 'bold');
        if (e.stun > 0) for (let q = 0; q < 3; q++) { const an = t * 5 + q * 2.1; MGH.star(g, e.x + Math.cos(an) * 20, e.y - big * 2.3 + Math.sin(an) * 5, 5, '#ffe680', t * 4, false); } };
      drawE(S.B, bi, 'B'); drawE(S.R, ri, 'R');
      // header
      g.fillStyle = 'rgba(20,10,30,0.65)'; MGH.rr(g, 440, 678, 400, 34, 17); g.fill();
      MGH.text(g, `Half ${Math.min(2, S.half + 1)}/2 · ⏱ ${Math.max(0, Math.ceil(S.ht))}${S.power > 0 ? `  · 🥬 ${Math.ceil(S.power)}` : ''}`, 640, 702, 18, '#fff', 'center', 'bold');
      if (S.wait > 0) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 280, 1280, 140); MGH.text(g, `${m.players[ri].name} is the RUNNER · ${m.players[bi].name} is the BRUTE`, 640, 340, 30, '#fff', 'center', 'bold'); MGH.text(g, S.half ? 'Roles swapped!' : 'Catch the stars · catch the Runner!', 640, 386, 20, '#ffe680', 'center', 'bold'); }
      if (S.halfEnd) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 280, 1280, 140); MGH.text(g, S.half >= 2 ? 'FULL TIME!' : 'HALF TIME — SWAP!', 640, 345, 40, '#ffe680', 'center', 'bold'); MGH.text(g, `${m.players[S.on[0]].name} ${S.pts[0]}  —  ${S.pts[1]} ${m.players[S.on[1]].name}`, 640, 392, 24, '#fff', 'center', 'bold'); }
    },
  });
})();
