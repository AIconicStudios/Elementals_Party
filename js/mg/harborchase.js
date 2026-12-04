'use strict';
// ======================================================================== HARBOR CHASE — 1v1: the Runner grabs falling tokens on a 4-level dock, the Brute hunts them
//  Runner: walk + climb ladders, A punch (smashes bottles, pulls trap cranks; while powered, knocks the Brute into the sea).
//  Brute: walk + climb (a little slower), A punch — hold UP/DOWN while punching to reach THROUGH the floor above/below,
//         B throws a bottle along the floor, DOWN + B drops straight through to the floor below.
//  Traps: a crank drops a sandbag down its column — a Brute underneath is knocked silly. Power Can: the Runner can't be caught and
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
    rows: [['stick', 'Walk, UP / DOWN on ladders'], ['a', 'Punch — Runner: smash bottles, pull cranks · Brute: hold UP/DOWN to punch through the floor'], ['b', 'Brute only: throw a bottle · DOWN + B drops through the floor']],
    how: 'One of you is the RUNNER, the other the BRUTE — and you swap at half time. RUNNER: catch the stars the lighthouse keeper tosses down before they sink into the sea (+1 each). Punch a crank (⚙️) to drop a sandbag down its column and flatten a Brute underneath. Grab the ⚡ Power Can: for a few seconds the Brute can\'t catch you, and touching the Brute knocks it into the sea (+5). BRUTE: catch the Runner (+3) by touching them, punching, or punching THROUGH the floor (hold UP or DOWN + A) when they\'re right above or below you. Throw bottles (B) along the floor and drop straight down a level (DOWN + B). Every star that sinks is +1 for you. Highest total after both halves wins!',
    wins: 'Most points after both halves.',
    init(m, S) { S.on = DU.pair(m); S.role = Math.random() < 0.5 ? 0 : 1; S.pts = [0, 0]; S.half = 0; S.wait = 2.6; S.ht = HALF; this.reset(S); },
    reset(S) { S.R = ent(160, 3); S.R.inv = 2; S.B = ent(1100, 0); S.B.face = -1; S.tok = []; S.bot = []; S.drink = null; S.dT = 14; S.power = 0; S.keeper = { x: 640, d: 1, t: 1.5 }; S.cr = CRANKS.map(c => ({ ready: 0, bag: -1, by: 0 })); S.msg = null; },
    // indices into S.on: which side plays which role
    rk(S) { return S.role; }, bk(S) { return 1 - S.role; },
    ladAt(e, dir) { return LADS.find(L => Math.abs(L.x - e.x) < 16 && (dir < 0 ? L.f === e.f : L.f === e.f - 1)); },
    move(m, S, e, i, sp, cs, dt, lock) {
      const a = m.axis(i), ax = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0, ay = Math.abs(a.y) > 0.5 ? Math.sign(a.y) : 0;
      if (e.drop) { e.vy += 1600 * dt; e.y += e.vy * dt; if (e.y >= FY[e.f]) { e.y = FY[e.f]; e.drop = false; e.vy = 0; } return; }
      if (lock) return;
      if (e.lad) { const L = e.lad, yTop = FY[L.f + 1], yBot = FY[L.f]; e.y += ay * cs * dt;
        if (e.y <= yTop) { e.y = yTop; e.f = L.f + 1; e.lad = null; } else if (e.y >= yBot) { e.y = yBot; e.f = L.f; e.lad = null; } return; }
      if (ay) { const L = this.ladAt(e, ay); if (L) { e.lad = L; e.x = L.x; e.y += ay * 2; return; } }
      if (ax) { e.face = ax; e.x = clamp(e.x + ax * sp * dt, XL, XR); }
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
        S.bot.forEach(b => { if (b.f === Rn.f && (b.x - Rn.x) * Rn.face > -10 && Math.abs(b.x - Rn.x) < 64) { b.dead = true; MGH.burst(b.x, FY[b.f] - 20, ['#8ad0a0', '#fff'], 8); } });
        CRANKS.forEach((c, k) => { const C = S.cr[k]; if (C.ready <= 0 && c.f === Rn.f && Math.abs(c.x - Rn.x) < 56) { C.ready = 10; C.bag = c.f; C.by = FY[c.f] - 120; Sfx.tone(200, 0.2, 'sawtooth', 0.04, 80); } }); }
      Rn.punch = Math.max(0, (Rn.punch || 0) - dt);
      // ---- brute
      const lockB = Br.stun > 0 || Br.wind > 0 || Br.ko > 0;
      if (Br.ko > 0) { Br.ko -= dt; if (Br.ko <= 0) { Object.assign(Br, ent(Rn.x < 640 ? 1170 : 110, 0)); Br.inv = 1; } }
      else this.move(m, S, Br, bi, 190, 150, dt, lockB);
      if (!lockB && !Br.lad && !Br.drop && Br.cd <= 0) { const ay = m.axis(bi).y;
        if (m.pressed(bi, 'a')) { Br.wind = ay < -0.5 ? 0.32 : ay > 0.5 ? 0.32 : 0.16; Br.windK = ay < -0.5 ? 'up' : ay > 0.5 ? 'down' : 'fwd'; Br.cd = 0.9; }
        else if (m.pressed(bi, 'b')) { if (ay > 0.5 && Br.f > 0) { Br.drop = true; Br.f--; Br.vy = 0; Br.cd = 0.5; if (!m.bot(bi)) Sfx.tone(400, 0.15, 'sine', 0.04, 150); }
          else if (Br.bcd <= 0) { S.bot.push({ x: Br.x + Br.face * 20, f: Br.f, v: Br.face * 380, t: 0 }); Br.bcd = 3.2; Br.cd = 0.4; } } }
      if (Br.wind > 0) { Br.wind -= dt; if (Br.wind <= 0) { Br.swing = 0.18;
          const hit = Br.windK === 'fwd' ? (!Rn.lad && Rn.f === Br.f && (Rn.x - Br.x) * Br.face > -6 && Math.abs(Rn.x - Br.x) < 70) : (!Rn.lad && Rn.f === Br.f + (Br.windK === 'up' ? 1 : -1) && Math.abs(Rn.x - Br.x) < 64);
          if (hit && Rn.inv <= 0 && S.power <= 0) this.caught(m, S, Br.windK !== 'fwd' ? '(through the floor!)' : ''); else if (!m.bot(bi)) Sfx.tone(160, 0.08, 'square', 0.04); } }
      Br.swing = Math.max(0, (Br.swing || 0) - dt);
      // contact
      if (Br.ko <= 0 && this.same(Rn, Br)) {
        if (S.power > 0) { Br.ko = 4; Br.stun = 0; S.pts[this.rk(S)] += 5; MGH.pop('KNOCKED INTO THE SEA! +5', Br.x, Br.y - 90, m.players[ri].color, 22); Sfx.boom(); MGH.burst(Br.x, 680, ['#7ac8ff', '#fff'], 20); }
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
      if (S.drink && !Rn.lad && Rn.f === S.drink.f && Math.abs(Rn.x - S.drink.x) < 26) { S.drink = null; S.power = 7; S.dT = R.range(14, 20); MGH.pop('⚡ POWER! Get the Brute!', Rn.x, Rn.y - 90, '#ffe04a', 22); Sfx.star(); }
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
        else if (S.power > 0 && Br.ko <= 0) goal = { f: Br.lad ? Br.lad.f : Br.f, x: Br.x };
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
    draw(m, S, g) {
      const t = m.t, ri = S.on[this.rk(S)], bi = S.on[this.bk(S)];
      g.fillStyle = MGH.grad(g, 40, 660, ['#ff9a6a', '#ffd6a0', '#a8e0ff']); g.fillRect(0, 40, 1280, 680);
      // lighthouse + balcony
      g.fillStyle = '#e8e0d0'; g.fillRect(0, 40, 1280, 4); g.fillStyle = '#c8384a'; g.fillRect(150, TOPY - 40, 980, 12); g.fillStyle = '#7a4a2a'; g.fillRect(150, TOPY + 2, 980, 10); for (let x = 160; x < 1130; x += 30) g.fillRect(x, TOPY - 28, 4, 30);
      { const K = S.keeper; g.fillStyle = '#2a4a7a'; g.fillRect(K.x - 10, TOPY - 24, 20, 26); g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(K.x, TOPY - 32, 10, 0, 7); g.fill(); g.fillStyle = '#1a2a4a'; g.fillRect(K.x - 12, TOPY - 44, 24, 6); g.fillStyle = '#fff'; g.beginPath(); g.arc(K.x - 3, TOPY - 33, 2, 0, 7); g.arc(K.x + 3, TOPY - 33, 2, 0, 7); g.fill(); }
      // sea
      g.fillStyle = '#2a7ac8'; g.fillRect(0, 664, 1280, 56); g.fillStyle = 'rgba(255,255,255,0.35)'; for (let x = -40; x < 1320; x += 60) { g.beginPath(); g.arc(x + (t * 30) % 60, 668, 14, Math.PI, 0); g.fill(); }
      // docks
      FY.forEach((y, f) => { g.fillStyle = '#5a3a1e'; for (let x = 80; x < 1240; x += 220) g.fillRect(x, y + 12, 12, f === 0 ? 40 : 136); g.fillStyle = '#a8703a'; g.fillRect(XL - 20, y, XR - XL + 40, 14); g.fillStyle = '#c8904a'; g.fillRect(XL - 20, y, XR - XL + 40, 4); g.strokeStyle = 'rgba(60,30,10,0.4)'; g.lineWidth = 1; for (let x = XL; x < XR; x += 48) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 14); g.stroke(); } });
      LADS.forEach(L => { const y1 = FY[L.f + 1], y0 = FY[L.f]; g.strokeStyle = '#6a4a22'; g.lineWidth = 5; g.beginPath(); g.moveTo(L.x - 13, y1); g.lineTo(L.x - 13, y0); g.moveTo(L.x + 13, y1); g.lineTo(L.x + 13, y0); g.stroke(); g.lineWidth = 3; for (let y = y1 + 14; y < y0; y += 18) { g.beginPath(); g.moveTo(L.x - 13, y); g.lineTo(L.x + 13, y); g.stroke(); } });
      // cranks + sandbags
      CRANKS.forEach((c, k) => { const C = S.cr[k], y = FY[c.f]; g.fillStyle = C.ready > 0 ? '#6a6a6a' : '#e8a020'; g.fillRect(c.x - 12, y - 30, 24, 30); MGH.text(g, '⚙️', c.x, y - 8, 16, '#fff', 'center', 'bold');
        g.strokeStyle = 'rgba(80,60,40,0.5)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(c.x, y + 14); g.lineTo(c.x, 660); g.stroke(); g.setLineDash([]);
        const by = C.bag >= 0 ? C.by : y - 120; if (C.ready <= 0 || C.bag >= 0) { if (C.bag < 0) { g.strokeStyle = '#5a4a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(c.x, y - 150); g.lineTo(c.x, by - 18); g.stroke(); } g.fillStyle = '#b89060'; g.beginPath(); g.ellipse(c.x, by, 16, 20, 0, 0, 7); g.fill(); g.fillStyle = '#7a5a30'; g.fillRect(c.x - 6, by - 22, 12, 6); } });
      // power can
      if (S.drink) { const x = S.drink.x, y = FY[S.drink.f] - 22 + Math.sin(t * 4) * 3; MGH.glow(g, x, y, 30, 'rgba(255,230,80,0.6)'); g.fillStyle = '#3ac85a'; g.fillRect(x - 10, y - 14, 20, 28); g.fillStyle = '#ccc'; g.fillRect(x - 10, y - 16, 20, 4); MGH.text(g, '⚡', x, y + 6, 14, '#ffe04a', 'center', 'bold'); }
      // stars
      S.tok.forEach(T => { const sc = T.rest > 0 && T.rest < 0.5 ? (Math.sin(t * 30) > 0 ? 1 : 0.6) : 1; MGH.star(g, T.x, T.y, 13 * sc, '#ffd84a', t * 2 + T.ph, true); });
      // bottles
      S.bot.forEach(b => { g.save(); g.translate(b.x, FY[b.f] - 18); g.rotate(b.t * 14); g.fillStyle = '#3a9a5a'; g.fillRect(-5, -11, 10, 22); g.fillRect(-2, -16, 4, 6); g.restore(); });
      // characters
      const drawE = (e, i, role) => { if (e.inv > 0 && Math.sin(t * 30) > 0.3) return; if (e.ko > 0) { MGH.text(g, '💦', e.x, 670, 26, '#fff', 'center', 'bold'); return; }
        const big = role === 'B' ? 27 : 21, mood = role === 'B' ? (S.power > 0 ? 'scared' : e.stun > 0 ? 'dizzy' : 'angry') : (S.power > 0 ? 'cheer' : e.stun > 0 ? 'dizzy' : 'excited');
        if (role === 'R' && S.power > 0) MGH.glow(g, e.x, e.y - 24, 40, 'rgba(255,230,80,0.5)');
        hero(g, m, i, e.x, e.y, big, mood, { look: { x: e.face, y: 0 } });
        const tag = role === 'B' ? 'BRUTE' : 'RUNNER'; g.fillStyle = role === 'B' ? 'rgba(160,20,20,0.85)' : 'rgba(20,90,160,0.85)'; MGH.rr(g, e.x - 30, e.y - big * 2.6 - 30, 60, 17, 8); g.fill(); MGH.text(g, tag, e.x, e.y - big * 2.6 - 17, 11, '#fff', 'center', 'bold');
        if (e.stun > 0) MGH.text(g, '💫', e.x, e.y - big * 2.6 - 34, 18, '#fff', 'center', 'bold');
        if (role === 'B' && e.wind > 0) { const up = e.windK === 'up' ? -1 : e.windK === 'down' ? 1 : 0; MGH.text(g, up < 0 ? '⬆👊' : up > 0 ? '⬇👊' : '👊', e.x + (up ? 0 : e.face * 26), e.y - 30 + up * 50, 22, '#fff', 'center', 'bold'); }
        if ((role === 'B' && e.swing > 0) || (role === 'R' && e.punch > 0)) { const up = role === 'B' ? (e.windK === 'up' ? -1 : e.windK === 'down' ? 1 : 0) : 0; g.fillStyle = m.players[i].color; g.beginPath(); g.arc(e.x + (up ? 0 : e.face * 40), e.y - 28 + up * 80, up ? 16 : 11, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); } };
      drawE(S.B, bi, 'B'); drawE(S.R, ri, 'R');
      // header
      g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, 440, 678, 400, 34, 17); g.fill();
      MGH.text(g, `Half ${Math.min(2, S.half + 1)}/2 · ⏱ ${Math.max(0, Math.ceil(S.ht))}${S.power > 0 ? `  · ⚡ ${Math.ceil(S.power)}` : ''}`, 640, 702, 18, '#fff', 'center', 'bold');
      if (S.wait > 0) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 280, 1280, 140); MGH.text(g, `${m.players[ri].name} is the RUNNER · ${m.players[bi].name} is the BRUTE`, 640, 340, 30, '#fff', 'center', 'bold'); MGH.text(g, S.half ? 'Roles swapped!' : 'Catch the stars · catch the Runner!', 640, 386, 20, '#ffe680', 'center', 'bold'); }
      if (S.halfEnd) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 280, 1280, 140); MGH.text(g, S.half >= 2 ? 'FULL TIME!' : 'HALF TIME — SWAP!', 640, 345, 40, '#ffe680', 'center', 'bold'); MGH.text(g, `${m.players[S.on[0]].name} ${S.pts[0]}  —  ${S.pts[1]} ${m.players[S.on[1]].name}`, 640, 392, 24, '#fff', 'center', 'bold'); }
    },
  });
})();
