'use strict';
// Titan Trials, simplified and roomier:
//  • Stage 1 "Titan Clash": the Titan winds up a HIGH swing (press B to DUCK) or a LOW sweep (press A to JUMP).
//    Dodge it and you counter-strike; four counters topple the Titan, three hits and you fall.
//  • Final "The Eliminator": a side-scrolling course (each lane has its own camera, so nothing is cramped):
//    SPRINT (hold A) → BALANCE BEAM (LB / RB) → BUTTON GATE (press the button shown: A, B or X) →
//    AUTO-RUN (jump hurdles and swinging logs with A) → TIRE HOP (A) → TREADMILL (tap A on the beat).
(() => {
  const G = MG.byId.gladiators; if (!G || !G.stages) return;
  const titanDraw = (g, x, y, r, mood, o = {}) => Char.npc(g, x, y, r, 'guard', Object.assign({ hat: 'helmet', mood, seed: 9 }, o));
  const say = (T, i, text, col = '#ffe680') => { T.msg = T.msg || []; T.msg[i] = { text, col, t: 0 }; };
  const tick = (T, dt) => (T.msg || []).forEach(q => { if (q) q.t += dt; });
  const msgAt = (g, T, i, x, y) => { const q = (T.msg || [])[i]; if (!q || q.t > 1.1) return; g.globalAlpha = 1 - q.t / 1.1; MGH.text(g, q.text, x, y - q.t * 16, 24, q.col, 'center', 'bold'); g.globalAlpha = 1; };
  const btn = (g, x, y, k, r = 22, glow = 0) => { const C = { a: '#2ac04a', b: '#e8323e', x: '#2a7aff', y: '#ffc02a' }[k]; if (glow) MGH.glow(g, x, y, r * 2.4, C + 'aa'); g.fillStyle = C; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); MGH.text(g, k.toUpperCase(), x, y + r * 0.36, r * 1.05, '#fff', 'center', 'bold'); };
  const arena = (g, t) => { g.fillStyle = MGH.grad(g, 40, 720, ['#1a0e34', '#2a1648', '#160c2c']); g.fillRect(0, 40, 1280, 680); MGH.crowd(g, t, 120, 40, ['#4a2a6a', '#2a3a6a', '#6a2a4a', '#2a5a5a']); };

  // ------------------------------------------------------------------ stage 1: Titan Clash (A / B reactions)
  const clash = {
    name: 'Titan Clash', icon: '🥊', how: 'Your Titan swings HIGH or sweeps LOW. HIGH swing → press B to DUCK. LOW sweep → press A to JUMP. Dodge and you counter-strike! 4 counters topple the Titan — 3 hits and you\'re out.',
    init(m, S, T) { T.p = [0, 1, 2, 3].map(() => ({ hp: 3, th: 4, st: 'idle', tt: R.range(0.8, 1.4), side: 'high', done: false, won: false, time: 0, fx: 0, fxk: '', react: R.range(0.22, 0.42), err: Math.random() < 0.1 })); },
    update(m, S, T, dt, t) {
      tick(T, dt);
      T.p.forEach((P, i) => {
        if (P.done) return; P.fx = Math.max(0, P.fx - dt); P.tt -= dt;
        const pressA = m.pressed(i, 'a'), pressB = m.pressed(i, 'b');
        if (P.st === 'idle') { if (pressA || pressB) { P.st = 'stagger'; P.tt = 0.5; say(T, i, 'too early!', '#ff9a6b'); } else if (P.tt <= 0) { P.st = 'wind'; P.side = R.pick(['high', 'low']); P.tt = Math.max(0.55, 0.95 - (4 - P.th) * 0.1); P.win = P.tt; } }
        else if (P.st === 'wind') {
          const right = P.side === 'high' ? pressB : pressA, wrong = P.side === 'high' ? pressA : pressB;
          if (right) { P.th--; P.st = 'counter'; P.tt = 0.6; P.fx = 0.5; P.fxk = P.side === 'high' ? 'duck' : 'jump'; say(T, i, 'COUNTER!', '#7cf06a'); Sfx.tone(700, 0.08, 'square', 0.05); Sfx.thud(); }
          else if (wrong || P.tt <= 0) { P.hp--; P.st = 'hit'; P.tt = 0.7; P.fx = 0.5; P.fxk = 'hit'; say(T, i, wrong ? 'wrong move!' : 'too slow!', '#ff6b6b'); Sfx.bad(); MGH.shake && MGH.shake(3); }
        } else if (P.tt <= 0) { P.st = 'idle'; P.tt = R.range(0.6, 1.3); }
        if (P.th <= 0) { P.done = true; P.won = true; P.time = t; say(T, i, 'TITAN TOPPLED!', '#ffe680'); Sfx.coin(); }
        else if (P.hp <= 0) { P.done = true; P.time = t; say(T, i, 'KNOCKED DOWN', '#ff6b6b'); }
      });
    },
    bot(m, S, T, i) { const P = T.p[i], v = m.vin[i]; v.a = v.b = false; if (P.done || P.st !== 'wind') return; if (P.win - P.tt > P.react) { const k = P.side === 'high' ? 'b' : 'a'; v[Math.random() < 0.08 ? (k === 'a' ? 'b' : 'a') : k] = true; P.react = R.range(0.22, 0.5); } },
    done(m, S, T, t) { return T.p.every(P => P.done) || t > 45; },
    result(m, S, T) { return T.p.map(P => P.won ? 100 + (45 - P.time) : (4 - P.th) * 10 + P.hp); },
    fmt: v => v >= 100 ? `toppled in ${(145 - v).toFixed(1)}s` : `${Math.floor(v / 10)} counters`,
    draw(m, S, T, g) {
      arena(g, m.t);
      for (let i = 0; i < 4; i++) {
        const P = T.p[i], p = m.players[i], cx = 160 + i * 320, fy = 560;
        g.fillStyle = 'rgba(255,255,255,0.06)'; if (i) g.fillRect(i * 320 - 1, 140, 2, 580);
        g.fillStyle = '#6a4a8a'; MGH.rr(g, cx - 130, fy, 260, 30, 10); g.fill(); g.fillStyle = '#8a6aaa'; g.fillRect(cx - 130, fy, 260, 6);
        // titan (right) and hero (left)
        const sw = P.st === 'wind' ? Math.min(1, (P.win - P.tt) / P.win) : 0, hit = P.st === 'counter' ? 1 : 0;
        g.save(); g.translate(cx + 60 + hit * 12, fy - 60); if (hit) g.rotate(0.25); titanDraw(g, 0, 0, 40, P.st === 'counter' ? 'hurt' : 'angry', { look: { x: -1, y: 0 } }); g.restore();
        // the club: raised high or swung low
        if (P.st === 'wind' || P.st === 'hit') { const high = P.side === 'high', ang = high ? -2.2 + sw * 1.2 : 0.9 + sw * 0.5; g.save(); g.translate(cx + 40, fy - 70); g.rotate(ang); g.fillStyle = '#7a4a22'; MGH.rr(g, -6, -4, 90, 14, 6); g.fill(); g.fillStyle = '#5a3418'; g.beginPath(); g.arc(88, 3, 16, 0, 7); g.fill(); g.restore(); }
        const hy = P.fxk === 'jump' && P.fx > 0 ? -Math.sin(P.fx / 0.5 * Math.PI) * 60 : 0, duck = P.fxk === 'duck' && P.fx > 0 ? 18 : 0;
        Char.draw(g, cx - 60, fy - 40 + hy + duck, 30, p.el.id, p.color, { mood: P.done ? (P.won ? 'cheer' : 'hurt') : P.fxk === 'hit' && P.fx > 0 ? 'hurt' : 'determined', seed: i, look: { x: 1, y: 0 }, t: m.t });
        // big prompt: which button
        if (P.st === 'wind') { const k = P.side === 'high' ? 'b' : 'a'; MGH.text(g, P.side === 'high' ? 'HIGH SWING — DUCK!' : 'LOW SWEEP — JUMP!', cx, 230, 18, '#fff', 'center', 'bold'); btn(g, cx, 290, k, 30, 1);
          g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(cx - 60, 330, 120, 8); g.fillStyle = '#ffe680'; g.fillRect(cx - 60, 330, 120 * (P.tt / P.win), 8); }
        else if (!P.done) MGH.text(g, 'watch the Titan…', cx, 260, 16, '#c8b8ff', 'center', 'bold');
        // health
        MGH.text(g, p.name, cx, 170, 18, p.color, 'center', 'bold');
        for (let k = 0; k < 3; k++) MGH.text(g, k < P.hp ? '❤️' : '🖤', cx - 110 + k * 26, 205, 18, '#fff', 'center');
        for (let k = 0; k < 4; k++) MGH.text(g, k < P.th ? '🛡️' : '💥', cx + 34 + k * 26, 205, 18, '#fff', 'center');
        msgAt(g, T, i, cx, 420);
      }
    },
  };

  // ------------------------------------------------------------------ final: The Eliminator (side-scrolling lanes)
  const SEC = [{ to: 14, k: 'sprint', name: 'SPRINT — hold A' }, { to: 36, k: 'beam', name: 'BALANCE — LB / RB' }, { to: 46, k: 'net', name: 'CARGO NET — stick to climb' }, { to: 70, k: 'run', name: 'JUMP THE OBSTACLES — A' }, { to: 82, k: 'tires', name: 'TIRE HOP — A' }, { to: 100, k: 'tread', name: 'TREADMILL — tap A on the beat' }];
  const OBS = [{ x: 49, k: 'hurdle' }, { x: 53, k: 'log' }, { x: 57, k: 'hurdle' }, { x: 61, k: 'log' }, { x: 64.5, k: 'hurdle' }, { x: 67.5, k: 'log' }];
  const TIRES = [72, 74.5, 77, 79.5], PX = 46, KEYS = ['a', 'b', 'x'];
  const elim = {
    name: 'The Eliminator', icon: '🏁', how: 'The final side-scrolling course — the points leader starts first! SPRINT: hold A. BEAM: LB / RB to stay centred as gusts push you. CARGO NET: use the stick to climb freely — UP, DOWN, LEFT and RIGHT across the net, steering around the holes (some ropes snap as you get close!). OBSTACLES: you run by yourself — press A to jump hurdles and swinging logs. TIRES: A to hop each tire. TREADMILL: tap A on the beat to the finish!',
    init(m, S, T) { const lead = Math.max(...S.pts); T.p = [0, 1, 2, 3].map(i => ({ x: 0, v: 0, delay: (lead - S.pts[i]) * 0.5, bal: 0, bv: 0, gust: 0, gT: R.range(1.2, 2.2), gw: 0, fall: 0, jump: 0, fin: 0, msgK: '', need: null, slip: 0, react: 0, hits: new Set(), cam: 0, row: 1, rt: 1, nf: 0, back: 0, holes: this.holes() })); },
    holes() { const H = []; for (let x = 37.2; x < 45.5; x += R.range(1.05, 1.4)) { const r = R.int(0, 2); H.push({ x, row: r, snap: Math.random() < 0.35, fr: 0, open: false }); if (Math.random() < 0.3) H.push({ x: x + 0.1, row: (r + R.int(1, 2)) % 3, snap: Math.random() < 0.5, fr: 0, open: false }); } H.forEach(h => { h.open = !h.snap; }); return H; },
    sec(P) { return SEC.find(s => P.x < s.to) || SEC[SEC.length - 1]; },
    update(m, S, T, dt, t) {
      tick(T, dt);
      T.p.forEach((P, i) => {
        P.cam += (P.x * PX - 320 - P.cam) * Math.min(1, dt * 6);
        if (P.fin || t < P.delay) return;
        if (P.fall > 0) { P.fall -= dt; return; }
        const s = this.sec(P); if (s.k !== P.msgK) { P.msgK = s.k; say(T, i, s.name, '#9fe0ff'); P.need = null; }
        P.jump = Math.max(0, P.jump - dt);
        if (s.k === 'sprint') { if (m.held(i, 'a')) P.v = Math.min(8.5, P.v + 9 * dt); else P.v *= Math.exp(-3 * dt); P.x += P.v * dt; }
        if (s.k === 'beam') {
          P.gT -= dt; if (P.gT <= 0) { P.gust = R.pick([-1, 1]) * R.range(2.2, 3.4); P.gT = R.range(1.5, 2.6); P.gw = 0.6; }
          P.gw = Math.max(0, P.gw - dt); const push = P.gw > 0 ? 0 : P.gust; P.gust *= Math.exp(-1.6 * dt);
          const inp = (m.held(i, 'rb') ? 1 : 0) - (m.held(i, 'lb') ? 1 : 0);
          P.bv += (R.range(-1, 1) * 2.2 + P.bal * 2.4 + push) * dt + inp * 6.5 * dt; P.bal += P.bv * dt; P.bv *= Math.exp(-1.8 * dt);
          P.x += (1.5 + 1.8 * (1 - Math.min(1, Math.abs(P.bal)))) * dt;
          if (Math.abs(P.bal) > 1) { P.fall = 1.1; P.x = Math.max(15, P.x - 4); P.bal = P.bv = P.gust = 0; say(T, i, 'SPLASH! back 4 m', '#ff6b6b'); Sfx.noise(0.4, 800, 0.1, 'lowpass'); }
        }
        if (s.k === 'net') {
          if (P.nf > 0) { P.nf -= dt; if (P.nf <= 0) { P.x = Math.max(36.2, P.fx0 - 1.6); P.back = 0.55; } return; }
          P.back = Math.max(0, P.back - dt);
          const ax = m.axis(i); if (P.back <= 0) {
            // free 2-D climbing: stick moves you up / down / left / right across the net
            const mx = Math.abs(ax.x) > 0.25 ? ax.x : 0, my = Math.abs(ax.y) > 0.25 ? ax.y : 0, k = mx && my ? 0.75 : 1;
            P.row = clamp(P.row + my * 2.2 * k * dt, 0, 2);
            if (mx) P.x = Math.max(36, P.x + mx * (mx > 0 ? 2.0 : 1.3) * k * dt);
            P.mv = Math.hypot(mx, my) > 0.25;
          }
          P.climb = (P.climb || 0) + (P.mv && P.back <= 0 ? dt : 0);
          for (const h of P.holes) { if (h.snap && !h.open) { if (h.fr > 0) { h.fr += dt; if (h.fr > 0.75) { h.open = true; Sfx.tone(160, 0.12, 'sawtooth', 0.04); } } else if (h.x - P.x < 2.0 && h.x > P.x) h.fr = 0.001; }
            if (h.open && Math.abs(P.x - h.x) < 0.32 && Math.abs(P.row - h.row) < 0.45 && P.back <= 0) { P.nf = 1.0; P.fx0 = P.x; P.fy0 = P.row; say(T, i, 'FELL THROUGH!', '#ff6b6b'); Sfx.noise(0.3, 600, 0.08, 'lowpass'); break; } }
        }
        if (s.k === 'run') {
          P.x += 5.4 * dt; if (m.pressed(i, 'a') && P.jump <= 0) { P.jump = 0.62; Sfx.tone(520, 0.06, 'triangle', 0.04, 300); }
          for (const o of OBS) if (!P.hits.has(o.x) && Math.abs(P.x - o.x) < 0.45) { P.hits.add(o.x); const air = P.jump > 0.12 && P.jump < 0.55; if (!air) { P.fall = 0.8; P.x = o.x - 1.4; P.hits.delete(o.x); say(T, i, o.k === 'log' ? 'BONK!' : 'TRIP!', '#ff9a6b'); Sfx.thud(); } }
        }
        if (s.k === 'tires') {
          P.x += 4.4 * dt; if (m.pressed(i, 'a') && P.jump <= 0) P.jump = 0.5;
          for (const tx of TIRES) if (!P.hits.has(tx) && Math.abs(P.x - tx) < 0.35) { P.hits.add(tx); if (!(P.jump > 0.08)) { P.fall = 0.5; P.x = tx - 1; P.hits.delete(tx); say(T, i, 'TRIP!', '#ff9a6b'); Sfx.thud(); } }
        }
        if (s.k === 'tread') { const q = MGM.cadence(m, i, P, dt); P.v += (9 * q - P.v) * 2 * dt; P.x += Math.max(0.4, P.v - 2.6) * dt; }
        if (P.x >= 100) { P.x = 100; P.fin = t; say(T, i, `FINISH ${t.toFixed(1)}s`, '#ffe680'); Sfx.coin(); }
      });
    },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i]; v.a = v.b = v.x = false; v.lb = v.rb = false; v.ax = v.ay = 0; if (P.fin || S.stageT < P.delay || P.fall > 0) return;
      const s = this.sec(P);
      if (s.k === 'sprint') v.a = true;
      if (s.k === 'beam') { const want = clamp(P.bal * 1.5 + P.bv * 0.55 + (P.gw > 0 ? P.gust * 0.12 : 0) + R.range(-0.3, 0.3), -1, 1); if (want > 0.15) v.lb = true; else if (want < -0.15) v.rb = true; }
      if (s.k === 'net') { // tiny grid path-finder: columns of 0.1 m, rows 0..2; a cell is blocked when a hole is near
        const hs = P.holes.filter(h => h.open || h.fr > 0), x0 = Math.round(P.x * 10) / 10, cr = Math.round(P.row);
        P.oops = Math.max(0, (P.oops || 0) - dt); if (!P.oops && Math.random() < dt * 0.06) P.oops = 0.7; // careless moment — may step into a hole
        const bad = (c, r) => !P.oops && hs.some(h => h.row === r && Math.abs(h.x - (x0 + c * 0.1)) < 0.38);
        if (P.hes > 0) { P.hes -= dt; return; } if (Math.random() < dt * 0.12) P.hes = R.range(0.2, 0.5); // the odd hesitation
        {  const W = 36, seen = new Map(), q = [[0, cr]]; seen.set('0,' + cr, null); let goal = null, bc = 0;
          while (q.length) { const [c, r] = q.shift(); if (c > bc) { bc = c; goal = c + ',' + r; } if (c >= W - 1) break;
            for (const [dc, dr] of [[1, 0], [0, -1], [0, 1], [-1, 0]]) { const nc = c + dc, nr = r + dr, k = nc + ',' + nr; if (nr < 0 || nr > 2 || nc < -12 || nc >= W || seen.has(k) || bad(nc, nr)) continue; seen.set(k, c + ',' + r); q.push([nc, nr]); } }
          P.pr = cr; P.pd = 1; if (goal) { let k = goal, prev = seen.get(k); while (prev && prev !== '0,' + cr) { k = prev; prev = seen.get(k); } const [nc, nr] = k.split(',').map(Number); P.pr = nr; P.pd = nr !== cr ? 0 : Math.sign(nc) || 1; } else P.pd = -1; }
        v.ax = 0; v.ay = 0;
        if (Math.abs(P.row - P.pr) > 0.08) v.ay = Math.sign(P.pr - P.row); else v.ax = P.pd > 0 ? 1 : P.pd < 0 ? -0.7 : 0; }
      if (s.k === 'run') { const o = OBS.find(q => q.x > P.x && !P.hits.has(q.x)); if (o && o.x - P.x < 5.4 * (0.3 + R.range(-0.04, 0.06)) && P.jump <= 0) v.a = true; }
      if (s.k === 'tires') { const tx = TIRES.find(q => q > P.x && !P.hits.has(q)); if (tx !== undefined && tx - P.x < 4.4 * 0.25 && P.jump <= 0) v.a = true; }
      if (s.k === 'tread') MGM.botCadence(m, i, P, dt);
    },
    done(m, S, T, t) { return T.p.every(P => P.fin) || t > 150; },
    result(m, S, T) { return T.p.map(P => P.fin ? -P.fin : -(200 - P.x)); },
    fmt: v => v > -100 ? `${(-v).toFixed(1)}s` : 'DNF',
    draw(m, S, T, g) {
      arena(g, m.t);
      for (let i = 0; i < 4; i++) {
        const L = MGM.lane(i, 66, 163), P = T.p[i], p = m.players[i], floor = L.y1 - 22, X = x => x * PX - P.cam;
        g.save(); g.beginPath(); g.rect(0, L.y0, 1280, L.h); g.clip();
        // parallax arena wall + lights
        g.fillStyle = MGH.grad(g, L.y0, L.y1, i % 2 ? ['#2a1a4a', '#1c1036'] : ['#24163f', '#160c2c']); g.fillRect(0, L.y0, 1280, L.h);
        for (let k = -1; k < 12; k++) { const x = k * 140 - (P.cam * 0.3) % 140; g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, L.y0 + 10, 70, floor - L.y0 - 40); MGH.glow(g, x + 35, L.y0 + 14, 30, 'rgba(255,230,150,0.25)'); }
        // floor by section
        const seg = (a, b, col) => { const x0 = X(a), x1 = X(b); if (x1 < -50 || x0 > 1330) return; g.fillStyle = col; g.fillRect(x0, floor, x1 - x0, L.y1 - floor); };
        seg(0, 14, '#b8503a'); seg(36, 46, '#5a4a6a'); seg(46, 70, '#3a7a4a'); seg(70, 82, '#5a4a6a'); seg(82, 100, '#2a2a3a'); seg(100, 120, '#3a7a4a');
        { const x0 = X(14), x1 = X(36); g.fillStyle = MGH.grad(g, floor - 4, L.y1, ['#3fb0ee', '#1a6ab8']); g.fillRect(x0, floor - 4, x1 - x0, L.y1 - floor + 4); g.fillStyle = '#8a5a2a'; g.fillRect(x0, floor - 30, x1 - x0, 9); g.fillStyle = '#b07a40'; g.fillRect(x0, floor - 30, x1 - x0, 3); }
        // section signs
        SEC.forEach((s2, k) => { const a = k ? SEC[k - 1].to : 0, x = X(a) + 10; if (x > -200 && x < 1300) { g.fillStyle = 'rgba(0,0,0,0.45)'; MGH.rr(g, x, L.y0 + 8, 200, 24, 12); g.fill(); MGH.text(g, s2.name, x + 100, L.y0 + 25, 14, '#ffe680', 'center', 'bold'); } });
        // button gate frame
        const nTop = L.y0 + 34, nBot = floor - 6, rowY = r => nTop + 18 + r * (nBot - nTop - 36) / 2;
        { const x0 = X(36), x1 = X(46); if (x1 > -40 && x0 < 1320) {
          g.fillStyle = MGH.grad(g, floor - 4, L.y1, ['#3fb0ee', '#1a6ab8']); g.fillRect(x0, floor - 4, x1 - x0, L.y1 - floor + 4); // water under the net
          for (const xx of [x0, x1]) { g.fillStyle = MGH.grad(g, nTop - 12, floor, ['#a07040', '#5a3a1a']); g.fillRect(xx - 7, nTop - 12, 14, floor - nTop + 12); g.fillStyle = '#c8945a'; g.fillRect(xx - 9, nTop - 16, 18, 8); }
          g.fillStyle = '#8a5a2a'; g.fillRect(x0, nTop - 8, x1 - x0, 8);
          const cell = PX * 0.5, ch = (nBot - nTop) / 3, inHole = (cx, cy) => P.holes.some(h => h.open && Math.abs(h.x * PX - P.cam - cx) < PX * 0.36 && Math.abs(rowY(h.row) - cy) < ch * 0.5);
          g.lineCap = 'round';
          for (let cx = x0 + cell / 2; cx < x1; cx += cell) for (let r = 0; r < 3; r++) { const cy = nTop + (r + 0.5) * ch, sag = Math.sin((cx - x0) / (x1 - x0) * Math.PI) * 5;
            if (inHole(cx, cy)) continue;
            g.strokeStyle = '#5a3a18'; g.lineWidth = 5; g.strokeRect(cx - cell / 2, cy - ch / 2 + sag, cell, ch);
            g.strokeStyle = '#e0bc7a'; g.lineWidth = 3; g.strokeRect(cx - cell / 2, cy - ch / 2 + sag, cell, ch);
            g.fillStyle = '#8a6030'; g.beginPath(); g.arc(cx - cell / 2, cy - ch / 2 + sag, 3, 0, 7); g.fill(); }
          for (const h of P.holes) { const hx = h.x * PX - P.cam, hy = rowY(h.row); if (hx < x0 || hx > x1) continue;
            if (h.open) { g.strokeStyle = '#c8a060'; g.lineWidth = 2.5; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, rx = PX * 0.36, ry = ch * 0.5; g.beginPath(); g.moveTo(hx + Math.cos(a) * rx, hy + Math.sin(a) * ry); g.lineTo(hx + Math.cos(a) * rx * 0.72, hy + Math.sin(a) * ry * 0.72 + 3); g.stroke(); } }
            else if (h.fr > 0) { const on = Math.sin(m.t * 30) > 0; g.strokeStyle = on ? '#ff3a2a' : '#ffb03a'; g.lineWidth = 4; g.beginPath(); g.ellipse(hx, hy, PX * 0.34, ch * 0.45, 0, 0, 7); g.stroke(); MGH.text(g, '!', hx, hy + 7, 20, '#ff3a2a', 'center', 'bold'); } }
        } }
        // obstacles
        OBS.forEach(o => { const x = X(o.x); if (x < -60 || x > 1340) return; if (o.k === 'hurdle') { g.fillStyle = '#ffffff'; g.fillRect(x - 3, floor - 34, 6, 34); g.fillStyle = '#e8323e'; g.fillRect(x - 26, floor - 38, 52, 10); g.fillStyle = '#fff'; g.fillRect(x - 10, floor - 38, 10, 10); }
          else { const sw = Math.sin(m.t * 2.4 + o.x) * 0.5; g.strokeStyle = '#aaa'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, L.y0 + 34); g.lineTo(x + Math.sin(sw) * 70, floor - 26); g.stroke(); g.fillStyle = '#8a5a2a'; MGH.rr(g, x + Math.sin(sw) * 70 - 34, floor - 40, 68, 22, 10); g.fill(); g.fillStyle = '#c8945a'; g.beginPath(); g.ellipse(x + Math.sin(sw) * 70 + 34, floor - 29, 6, 11, 0, 0, 7); g.fill(); } });
        TIRES.forEach(tx => { const x = X(tx); if (x < -40 || x > 1320) return; g.fillStyle = '#1a1a1a'; g.beginPath(); g.ellipse(x, floor - 6, 24, 11, 0, 0, 7); g.fill(); g.strokeStyle = '#555'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#5a4a6a'; g.beginPath(); g.ellipse(x, floor - 6, 10, 4, 0, 0, 7); g.fill(); });
        { const x = X(100); for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? '#fff' : '#222'; g.fillRect(x, L.y0 + 10 + k * 15, 10, 15); } }
        // the runner
        const s = this.sec(P), x = X(Math.min(100, P.x)); let y = floor, rot = 0, walk = s.k === 'run' || s.k === 'tires' || P.v > 1 ? 1 : 0, mood = 'determined';
        if (s.k === 'beam') { y = floor - 30; rot = P.bal * 0.45; walk = 1; }
        if (P.jump > 0 && (s.k === 'run' || s.k === 'tires')) { const T0 = s.k === 'run' ? 0.62 : 0.5; y -= Math.sin(Math.PI * (1 - P.jump / T0)) * 70; walk = 0; }
        if (P.fin) { mood = 'cheer'; walk = 0; } if (P.fall > 0) mood = 'hurt';
        if (s.k === 'net' && !P.fin) { const S2 = (x, y, d) => ({ x, y, d, o: true, m: false }), c = (P.climb || 0) * 7, sn = Math.sin(c), cs = Math.cos(c);
          let ny = rowY(P.row), nx = x, mood2 = 'effort', al = 1;
          if (P.nf > 0) { const k = 1 - P.nf; ny = rowY(P.fy0) + k * k * 260; mood2 = 'scared'; }
          if (P.back > 0) { ny = rowY(P.row) + P.back * 80; al = 1 - P.back; }
          g.save(); g.globalAlpha = Math.max(0.2, al);
          Char.draw(g, nx, ny, 22, p.el.id, p.color, { mood: MGH.persona(mood2, p.el.id), seed: i, look: { x: 1, y: 0 }, noShadow: true, t: m.t,
            hands: P.nf > 0 ? { n: S2(-1.4, -1.6, -110), f: S2(1.2, -1.7, -70) } : { n: S2(-0.95 + 0.25 * sn, -1.45 - 0.35 * Math.max(0, sn), -100), f: S2(0.55 - 0.25 * sn, -1.35 - 0.35 * Math.max(0, -sn), -80) },
            feet: [{ x: -0.25, lift: 0.25 + 0.2 * Math.max(0, -sn), tip: 0.3 }, { x: 0.25, lift: 0.25 + 0.2 * Math.max(0, sn), tip: 0.3 }] });
          g.restore();
          if (P.nf > 0 && P.nf < 0.35) { g.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(nx + (k - 2.5) * 10, floor - 4 - Math.sin(k + m.t * 10) * 8, 4, 0, 7); g.fill(); } }
          y = ny + 30;
        } else { g.save(); g.translate(x, y - 32 * 1.25); g.rotate(rot); Char.draw(g, 0, 0, 32, p.el.id, p.color, { mood: MGH.persona(mood, p.el.id), seed: i, look: { x: 1, y: 0 }, walk, noShadow: true, t: m.t }); g.restore(); }
        const live = !P.fin && P.fall <= 0 && S.phase === 'play' && S.stageT > P.delay;
        if (s.k === 'beam' && live) { g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, x - 60, L.y0 + 38, 120, 12, 6); g.fill(); g.fillStyle = 'rgba(120,230,120,0.6)'; g.fillRect(x - 20, L.y0 + 38, 40, 12); g.fillStyle = '#fff'; g.fillRect(x + P.bal * 58 - 3, L.y0 + 35, 6, 18); MGH.text(g, 'LB', x - 80, L.y0 + 49, 14, '#fff', 'center', 'bold'); MGH.text(g, 'RB', x + 80, L.y0 + 49, 14, '#fff', 'center', 'bold');
          if (P.gw > 0) MGH.text(g, P.gust > 0 ? 'gust → !' : '! ← gust', x, L.y0 + 72, 14, '#ff9a6b', 'center', 'bold'); }
        if (s.k === 'net' && live && P.nf <= 0) MGH.text(g, '🕹️ move ▲ ▼ ◀ ▶ across the net — dodge the holes!', Math.min(1100, x + 140), L.y0 + 50, 14, '#fff', 'center', 'bold');
        if (s.k === 'tread' && live) MGM.drawCadence(g, 1150, L.y0 + 40, P, 90);
        g.fillStyle = p.color; MGH.rr(g, 8, L.y0 + 8, 30, 22, 6); g.fill(); MGH.text(g, String(i + 1), 23, L.y0 + 25, 16, '#fff', 'center', 'bold');
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(1060, L.y1 - 10, 200, 5); g.fillStyle = p.color; g.fillRect(1060, L.y1 - 10, 200 * Math.min(1, P.x / 100), 5);
        if (P.delay > 0 && S.stageT < P.delay) MGH.text(g, `starts in ${(P.delay - S.stageT).toFixed(1)}s`, 640, L.mid, 18, '#ffe680', 'center', 'bold');
        msgAt(g, T, i, Math.min(1100, x + 90), L.y0 + 60);
        g.restore();
      }
    },
  };
  G.stages[0] = clash; G.stages[G.stages.length - 1] = elim;
  if (G.how) G.how = 'Arena events against the mighty Titans: Titan Clash (A / B dodges), Power Spheres, Hoop Rush and the side-scrolling Eliminator. The overall leader even gets a head start in the final!';
})();
