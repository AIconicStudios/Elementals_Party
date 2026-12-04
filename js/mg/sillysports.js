'use strict';
// ======================================================================== SILLY SPORTS FAIR — a six-event marathon of goofy county-fair sports
// Sack Hop (read the track: short or long hops past the mud), Boot in the Barrel (land the whirling boot in a barrel),
// Pogo Balloons (steer and bounce to pop balloons), Plank Push (shove rivals off a rocking raft), Pizza Tower (catch &
// balance a stack) and Lily Pad Leap (hop across drifting logs and pads).
// Every event is about timing and control — no button mashing.
(() => {
  const say = (T, i, text, col = '#ffe680') => { T.msg = T.msg || []; T.msg[i] = { text, col, t: 0 }; };
  const tickMsgs = (T, dt) => (T.msg || []).forEach(q => { if (q) q.t += dt; });
  const msgAt = (g, T, i, x, y) => { const q = (T.msg || [])[i]; if (!q || q.t > 1.1) return; g.globalAlpha = 1 - q.t / 1.1; MGH.text(g, q.text, x, y - q.t * 16, 20, q.col, 'center', 'bold'); g.globalAlpha = 1; };
  const LT = 126, LH = 148, ln = i => MGM.lane(i, LT, LH);
  const hero = (g, m, i, x, y, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, y, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7 }, o)); };
  const tag = (g, m, i, x, y) => { g.fillStyle = m.players[i].color; MGH.rr(g, x, y, 26, 20, 6); g.fill(); MGH.text(g, String(i + 1), x + 13, y + 15, 14, '#fff', 'center', 'bold'); };
  // the fairground: sky, striped tents, bunting and a big banner
  const fair = (g, t, h = 86) => {
    g.fillStyle = MGH.grad(g, 40, 40 + h, ['#7ac8ff', '#d8f0ff']); g.fillRect(0, 40, 1280, h);
    MGH.cloud(g, (t * 10) % 1500 - 150, 64, 0.6);
    for (let k = 0; k < 5; k++) {
      const x = 60 + k * 300, y = 40 + h, c = ['#e8432a', '#3f8ee8', '#e8b82e', '#3fc35a', '#b45aff'][k];
      for (let s = 0; s < 6; s++) { g.fillStyle = s % 2 ? '#fff' : c; g.beginPath(); g.moveTo(x + 60, y - 58); g.lineTo(x + s * 20, y); g.lineTo(x + s * 20 + 20, y); g.fill(); }
      g.fillStyle = c; g.beginPath(); g.moveTo(x + 60, y - 70); g.lineTo(x + 72, y - 64); g.lineTo(x + 60, y - 58); g.fill(); g.fillStyle = '#5a3a1a'; g.fillRect(x + 59, y - 70, 2, 14);
    }
    g.strokeStyle = 'rgba(80,60,40,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 48); g.quadraticCurveTo(640, 92, 1280, 48); g.stroke();
    for (let k = 0; k < 32; k++) { const x = 20 + k * 40, y = 48 + 44 * (1 - Math.pow((x - 640) / 640, 2)) * 0.5 + 2, sw = Math.sin(t * 3 + k) * 0.15; g.save(); g.translate(x, y); g.rotate(sw); g.fillStyle = ['#e8432a', '#ffd23a', '#3f8ee8', '#3fc35a'][k % 4]; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.lineTo(0, 16); g.fill(); g.restore(); }
  };
  const grassLane = (g, i, m, col1 = '#7cc85a', col2 = '#6ab84a') => {
    const L = ln(i);
    g.fillStyle = i % 2 ? col1 : col2; g.fillRect(0, L.y0, 1280, L.h);
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, L.y0, 1280, 3);
    tag(g, m, i, 8, L.y0 + 8);
  };

  // ---------------------------------------------------------------- 1) SACK HOP: read the track — short hop (A) or long hop (B) to dodge the mud
  const NT = 30, TW = 36, TX0 = 70;
  const sack = {
    name: 'Sack Hop', icon: '🥔', how: 'The track is made of squares and some are MUD. Press A for a SHORT hop (1 square) or B for a LONG hop (2 squares). Land in the mud and you get stuck! Long hops are faster, so look ahead and pick the right hop. First across the line wins.',
    init(m, S, T) {
      T.mud = [false, false]; for (let k = 2; k <= NT + 2; k++) T.mud.push(!T.mud[k - 1] && k < NT && Math.random() < 0.38);
      T.p = [0, 1, 2, 3].map(() => ({ k: 0, from: 0, to: 0, air: 0, dur: 0, stuck: 0, fin: 0, buf: null, bT: R.range(0.15, 0.3) }));
    },
    update(m, S, T, dt, t) {
      tickMsgs(T, dt);
      T.p.forEach((P, i) => {
        if (P.fin) return;
        if (m.pressed(i, 'a')) P.buf = { n: 1, t: 0.15 }; else if (m.pressed(i, 'b')) P.buf = { n: 2, t: 0.15 };
        if (P.buf) { P.buf.t -= dt; if (P.buf.t < 0) P.buf = null; }
        if (P.stuck > 0) { P.stuck -= dt; return; }
        if (P.air > 0) {
          P.air -= dt;
          if (P.air <= 0) {
            P.k = P.to; Sfx.thud();
            if (P.k >= NT) { P.fin = t; say(T, i, 'FINISH!', '#ffe680'); Sfx.ok(); }
            else if (T.mud[P.k]) { P.stuck = 1.0; say(T, i, 'SPLAT! stuck', '#c8a050'); Sfx.bad(); }
          }
          return;
        }
        if (P.buf) { const n = P.buf.n; P.buf = null; P.from = P.k; P.to = Math.min(NT, P.k + n); P.dur = n === 2 ? 0.5 : 0.32; P.air = P.dur; Sfx.tone(n === 2 ? 620 : 480, 0.05, 'triangle', 0.035, 200); }
      });
    },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i]; v.a = v.b = false;
      if (P.fin || P.air > 0 || P.stuck > 0) { P.bT = R.range(0.12, 0.32); return; }
      P.bT -= dt; if (P.bT > 0) return;
      let n = !T.mud[P.k + 2] && P.k + 2 <= NT ? 2 : !T.mud[P.k + 1] ? 1 : 2;
      if (Math.random() < 0.08) n = 3 - n;
      v[n === 2 ? 'b' : 'a'] = true; P.bT = 1;
    },
    done(m, S, T, t) { return T.p.every(P => P.fin) || t > 34; },
    result(m, S, T) { return T.p.map(P => P.fin ? 200 - P.fin : P.k); },
    fmt: v => v > 100 ? `${(200 - v).toFixed(1)} s` : `${Math.round(v)} squares`,
    draw(m, S, T, g) {
      fair(g, m.t);
      for (let i = 0; i < 4; i++) {
        const P = T.p[i], L = ln(i); grassLane(g, i, m);
        const gy = L.y0 + 118, X = k => TX0 + k * TW;
        for (let k = 0; k <= NT; k++) {
          const x = X(k);
          if (T.mud[k]) { g.fillStyle = '#6a4a22'; MGH.rr(g, x - TW / 2 + 2, gy - 5, TW - 4, 16, 7); g.fill(); g.fillStyle = 'rgba(40,25,10,0.6)'; g.beginPath(); g.ellipse(x - 5, gy + 2, 6, 3, 0, 0, 7); g.ellipse(x + 7, gy + 4, 4, 2, 0, 0, 7); g.fill(); }
          else { g.fillStyle = k % 2 ? '#e8e0c0' : '#f4ecd0'; MGH.rr(g, x - TW / 2 + 2, gy - 3, TW - 4, 12, 4); g.fill(); }
        }
        for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#fff' : '#222'; g.fillRect(X(NT) + TW / 2, L.y0 + 20 + k * 15, 10, 15); }
        let x = X(P.k), y = gy - 30;
        if (P.air > 0) { const f = 1 - P.air / P.dur; x = X(P.from) + (X(P.to) - X(P.from)) * f; y -= Math.sin(f * Math.PI) * (P.to - P.from > 1 ? 54 : 30); }
        MGH.shadow(g, x, gy + 4, 20, 0.3);
        const sink = P.stuck > 0 ? 8 : 0;
        hero(g, m, i, x, y + sink, 24, P.stuck > 0 ? 'dizzy' : P.fin ? 'cheer' : 'determined', { look: { x: 1, y: 0 }, noIdle: true });
        g.fillStyle = '#b08850'; g.beginPath(); g.moveTo(x - 21, y + sink + 2); g.quadraticCurveTo(x - 26, y + sink + 28, x - 18, y + sink + 28); g.lineTo(x + 18, y + sink + 28); g.quadraticCurveTo(x + 26, y + sink + 28, x + 21, y + sink + 2); g.closePath(); g.fill();
        g.strokeStyle = '#7a5a2a'; g.lineWidth = 2; g.stroke();
        if (P.stuck > 0) { g.fillStyle = 'rgba(90,60,25,0.85)'; g.beginPath(); g.ellipse(x, gy + 6, 26, 8, 0, 0, 7); g.fill(); }
        msgAt(g, T, i, x, y - 40);
      }
      MGH.text(g, 'A = short hop   ·   B = long hop', 640, 118, 18, '#1a0f3a', 'center', 'bold');
    },
  };

  // ---------------------------------------------------------------- 2) BOOT IN THE BARREL: whirl the boot and land it in a barrel
  const BPX = 11;
  const boot = {
    name: 'Boot in the Barrel', icon: '🥾', how: 'You whirl an old boot round and round — it speeds up and slows down, and a dotted marker slides along the field showing how far it would fly. Press A when the marker is over the BARREL — the boot flies at the next swing! Right in = 10 points, close = fewer. Three throws, each at a new barrel.',
    init(m, S, T) { T.tg = [R.range(24, 40), R.range(48, 72), R.range(34, 60)]; T.p = [0, 1, 2, 3].map(() => ({ n: 0, ph: 'spin', ang: Math.PI / 2, w: 3, st: 0, bx: 0, by: 0, vx: 0, vy: 0, pts: 0, last: null, wait: 0, bTol: null })); },
    // the boot always leaves at the best point of the swing (heading up & forward); its power is the spin speed when you pressed A
    vel(P, w = P.w, a = Math.PI / 4) { const sp = 4 + w * 2.15; return { vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp, bx: Math.cos(a) * 1.1, by: Math.sin(a) * 1.1 }; },
    pred(P) { const q = this.vel(P, P.lock || P.w), c = q.by - 1.4, t = (-q.vy + Math.sqrt(q.vy * q.vy - 4 * 4.9 * c)) / 9.8; return q.bx + q.vx * t; },
    update(m, S, T, dt) {
      tickMsgs(T, dt);
      T.p.forEach((P, i) => {
        if (P.ph === 'done') return;
        if (P.ph === 'spin') {
          P.st += dt; P.w = 7.2 + 4.2 * Math.sin(P.st * 1.4 - 1.4); const a0 = P.ang; P.ang -= P.w * dt;
          if (!P.lock && (m.pressed(i, 'a') || P.st > 9)) { P.lock = P.w; Sfx.tone(520, 0.05, 'triangle', 0.04); }
          // release as the boot sweeps through the up-and-forward point
          const k0 = Math.floor((a0 - Math.PI / 4) / (Math.PI * 2)), k1 = Math.floor((P.ang - Math.PI / 4) / (Math.PI * 2));
          if (P.lock && k1 !== k0) { P.ang = Math.PI / 4; Object.assign(P, this.vel(P, P.lock)); P.lock = 0; P.ph = 'fly'; Sfx.whoosh ? Sfx.whoosh() : Sfx.tone(300, 0.1, 'sawtooth', 0.04, 600); }
        } else if (P.ph === 'fly') {
          P.bx += P.vx * dt; P.by += P.vy * dt; P.vy += 9.8 * dt; P.spin = (P.spin || 0) + dt * 12;
          if (P.by >= 1.4) {
            const d = P.bx, off = Math.abs(d - T.tg[P.n]), pts = d <= 0 ? 0 : off < 1.6 ? 10 : Math.max(0, Math.round(8 - off / 1.5));
            P.pts += pts; P.last = d; P.ph = 'land'; P.wait = 1.2; P.n++;
            say(T, i, d <= 0 ? 'BACKWARDS!' : pts === 10 ? 'IN THE BARREL! +10' : pts ? `close! +${pts}` : 'missed', pts === 10 ? '#ffe680' : pts ? '#9fffa0' : '#ff9a9a');
            if (pts === 10) Sfx.star(); else Sfx.thud();
          }
        } else if (P.ph === 'land') {
          P.wait -= dt; if (P.wait <= 0) { if (P.n >= 3) P.ph = 'done'; else { P.ph = 'spin'; P.st = 0; P.ang = Math.PI / 2; P.bTol = null; } }
        }
      });
    },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i]; v.a = false;
      if (P.ph !== 'spin' || P.st < 0.8) return;
      if (P.lock) return;
      if (P.bTol === null) P.bTol = Math.random() < 0.2 ? R.range(3, 7) : R.range(0.5, 2.2);
      const d = this.pred(P); if (d > 0 && Math.abs(d - T.tg[P.n]) < P.bTol && Math.random() < 0.3) v.a = !m.prev[i].a;
    },
    done(m, S, T) { return T.p.every(P => P.ph === 'done'); },
    result(m, S, T) { return T.p.map(P => P.pts); },
    fmt: v => `${Math.round(v)} pts`,
    draw(m, S, T, g) {
      fair(g, m.t);
      for (let i = 0; i < 4; i++) {
        const P = T.p[i], L = ln(i); grassLane(g, i, m);
        const ox = 120, gy = L.y0 + 128, X = d => ox + d * BPX, tg = T.tg[Math.min(2, P.n - (P.ph === 'land' ? 1 : 0))];
        for (let k = 10; k <= 90; k += 10) { g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(X(k), L.y0 + 30, 2, L.h - 34); MGH.text(g, `${k}`, X(k), L.y0 + 26, 12, 'rgba(255,255,255,0.8)'); }
        // the barrel
        const bxr = X(tg); g.fillStyle = 'rgba(255,230,100,0.25)'; g.fillRect(bxr - 1.6 * BPX, gy - 40, 3.2 * BPX, 40);
        g.fillStyle = '#8a5a2a'; MGH.rr(g, bxr - 16, gy - 34, 32, 34, 6); g.fill(); g.fillStyle = '#5a3a1a'; g.fillRect(bxr - 17, gy - 26, 34, 4); g.fillRect(bxr - 17, gy - 10, 34, 4); g.fillStyle = '#2a1a0a'; g.beginPath(); g.ellipse(bxr, gy - 34, 16, 5, 0, 0, 7); g.fill();
        g.fillStyle = '#d8c8a0'; g.fillRect(ox - 40, gy - 4, 80, 6);
        const hx = ox, hy = gy - 36;
        MGH.shadow(g, hx, gy, 24, 0.3);
        hero(g, m, i, hx, hy, 28, P.ph === 'spin' && P.w > 10 ? 'dizzy' : 'determined', { look: { x: 1, y: 0 }, noIdle: true });
        const R0 = 1.1 * 38;
        if (P.ph === 'spin') {
          const bx = hx + Math.cos(P.ang) * R0, by = hy - 8 + Math.sin(P.ang) * R0;
          g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy - 8, R0, 0, 7); g.stroke();
          g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx, hy - 8); g.lineTo(bx, by); g.stroke();
          for (let k = 1; k <= 3; k++) { g.globalAlpha = 0.2; this.bootArt(g, hx + Math.cos(P.ang + k * 0.25) * R0, hy - 8 + Math.sin(P.ang + k * 0.25) * R0, P.ang + k * 0.25 + Math.PI / 2); } g.globalAlpha = 1;
          this.bootArt(g, bx, by, P.ang + Math.PI / 2);
          // where it would land right now
          const d = this.pred(P);
          if (d > 0 && d < 100) { const px = X(d), inB = Math.abs(d - tg) < 1.6; g.strokeStyle = inB ? '#ffe680' : 'rgba(255,255,255,0.7)'; g.lineWidth = 3; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(px, gy - 50); g.lineTo(px, gy); g.stroke(); g.setLineDash([]); g.fillStyle = inB ? '#ffe680' : '#fff'; g.beginPath(); g.arc(px, gy - 52, 5, 0, 7); g.fill(); }
        } else if (P.ph === 'fly' || P.ph === 'land') {
          const bx = X(P.bx), by = gy - 8 + (P.by - 1.4) * 4.5;
          this.bootArt(g, bx, Math.min(gy - 6, by), P.spin || 0);
        }
        MGH.text(g, `throw ${Math.min(3, P.n + (P.ph === 'spin' ? 1 : 0))}/3   ${P.pts} pts`, 1260, L.y1 - 10, 15, '#fff', 'right', 'bold');
        msgAt(g, T, i, 300, L.y0 + 70);
      }
    },
    bootArt(g, x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#6a3a1a'; g.beginPath(); g.moveTo(-5, -12); g.lineTo(5, -12); g.lineTo(5, 4); g.lineTo(14, 6); g.quadraticCurveTo(16, 12, 10, 12); g.lineTo(-6, 12); g.closePath(); g.fill(); g.fillStyle = '#3a1a08'; g.fillRect(-6, 10, 20, 3); g.strokeStyle = '#e8d8a0'; g.lineWidth = 1; g.beginPath(); g.moveTo(-3, -8); g.lineTo(3, -5); g.moveTo(-3, -4); g.lineTo(3, -1); g.stroke(); g.restore(); },
  };

  // ---------------------------------------------------------------- 3) POGO BALLOONS: bounce around your pen popping balloons
  const COLW = 320, PGY = 690, PGG = 1400, PDUR = 32;
  const colBox = (g, m, i, top) => { const ox = i * COLW; g.save(); g.beginPath(); g.rect(ox, top, COLW, 720 - top); g.clip(); g.translate(ox, 0); return ox; };
  const colEnd = (g, i, top) => { g.restore(); if (i) { g.fillStyle = 'rgba(40,30,20,0.55)'; g.fillRect(i * COLW - 2, top, 4, 720 - top); } };
  const pogo = {
    name: 'Pogo Balloons', icon: '🎈', how: 'You bounce on a pogo stick all by yourself. Steer LEFT and RIGHT, and HOLD A to bounce HIGH (let go for small bounces). Pop balloons with your head — gold ones are worth 3! Bumping a bee makes you dizzy. Most balloons wins.',
    init(m, S, T) {
      T.seq = []; let t = 0.3; while (t < PDUR) { T.seq.push({ t, x: R.range(30, COLW - 30), y: R.range(230, 600), gold: Math.random() < 0.12, bee: Math.random() < 0.14, dir: R.pick([-1, 1]) }); t += R.range(0.45, 0.8); }
      T.p = [0, 1, 2, 3].map(() => ({ x: COLW / 2, y: PGY, vy: 0, k: 0, pts: 0, dizzy: 0, items: [], face: 1 }));
    },
    update(m, S, T, dt, t) {
      tickMsgs(T, dt);
      if (t > PDUR) return;
      T.p.forEach((P, i) => {
        while (P.k < T.seq.length && T.seq[P.k].t <= t) { const q = T.seq[P.k++]; P.items.push(Object.assign({ age: 0, x0: q.bee ? (q.dir > 0 ? -20 : COLW + 20) : q.x }, q)); }
        P.dizzy = Math.max(0, P.dizzy - dt);
        const ax = P.dizzy > 0 ? 0 : clamp(m.axis(i).x, -1, 1); if (Math.abs(ax) > 0.2) P.face = Math.sign(ax);
        P.x = clamp(P.x + ax * 250 * dt, 22, COLW - 22);
        P.vy += PGG * dt; P.y += P.vy * dt;
        if (P.y >= PGY) { P.y = PGY; P.vy = P.dizzy > 0 ? -300 : m.held(i, 'a') ? -1080 : -720; Sfx.tone(m.held(i, 'a') ? 560 : 420, 0.03, 'triangle', 0.02); }
        const hx = P.x, hy = P.y - 92;
        for (const b of P.items) {
          b.age += dt;
          if (b.bee) { b.cx = b.x0 + b.dir * b.age * 110; b.cy = b.y + Math.sin(b.age * 6) * 12; if (b.cx < -40 || b.cx > COLW + 40) b.gone = true; }
          else { b.cx = b.x + Math.sin(b.age * 1.4) * 10; b.cy = b.y - b.age * 14; if (b.age > 7) b.gone = true; }
          if (!b.gone && Math.hypot(b.cx - hx, b.cy - hy) < 32) {
            b.gone = true;
            if (b.bee) { P.dizzy = 1.3; say(T, i, 'BZZT! dizzy', '#ffb13d'); Sfx.bad(); }
            else { P.pts += b.gold ? 3 : 1; say(T, i, b.gold ? '+3!' : '+1', b.gold ? '#ffe680' : '#fff'); Sfx.pop(); MGH.burst(i * COLW + b.cx, b.cy, b.gold ? '#ffd23a' : '#ff6a8a', 10); }
          }
        }
        P.items = P.items.filter(b => !b.gone);
      });
    },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i]; v.a = false; v.ax = 0;
      let best = null, bd = 1e9;
      for (const b of P.items) if (!b.bee && b.cx !== undefined) { const d = Math.abs(b.cx - P.x) + (b.gold ? -80 : 0); if (d < bd) { bd = d; best = b; } }
      if (best) { v.ax = clamp((best.cx - P.x) / 40, -1, 1) * (P.bNoise || 1); v.a = best.cy < 470; }
      const bee = P.items.find(b => b.bee && Math.abs(b.cx - P.x) < 70 && Math.abs(b.cy - (P.y - 92)) < 120); if (bee) v.ax = P.x > bee.cx ? 1 : -1;
      if (Math.random() < 0.02) P.bNoise = R.range(0.3, 1);
    },
    done(m, S, T, t) { return t > PDUR + 0.8; },
    result(m, S, T) { return T.p.map(P => P.pts); },
    fmt: v => `${Math.round(v)} pts`,
    draw(m, S, T, g) {
      fair(g, m.t);
      for (let i = 0; i < 4; i++) {
        const P = T.p[i]; colBox(g, m, i, 126);
        g.fillStyle = MGH.grad(g, 126, 720, ['#bfe6ff', '#e8f6ff']); g.fillRect(0, 126, COLW, 600);
        MGH.cloud(g, 60 + i * 30, 200, 0.4); g.fillStyle = '#7cc85a'; g.fillRect(0, PGY, COLW, 40); g.fillStyle = '#5aa840'; g.fillRect(0, PGY, COLW, 4);
        tag(g, m, i, 8, 134);
        for (const b of P.items) {
          if (b.cx === undefined) continue;
          if (b.bee) { g.save(); g.translate(b.cx, b.cy); g.scale(b.dir, 1); g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(0, 0, 13, 9, 0, 0, 7); g.fill(); g.fillStyle = '#222'; g.fillRect(-5, -9, 4, 18); g.fillRect(3, -9, 4, 18); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-2, -12 + Math.sin(m.t * 40) * 2, 7, 4, -0.4, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(10, -2, 2, 0, 7); g.fill(); g.restore(); }
          else { const c = b.gold ? '#ffd23a' : ['#ff5a7a', '#5aa8ff', '#7cf06a', '#c87aff'][Math.floor(b.t * 7) % 4]; g.strokeStyle = 'rgba(80,80,80,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(b.cx, b.cy + 22); g.quadraticCurveTo(b.cx + 6, b.cy + 34, b.cx, b.cy + 48); g.stroke(); const gr = g.createRadialGradient(b.cx - 6, b.cy - 8, 2, b.cx, b.cy, 22); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, c); gr.addColorStop(1, Char.shade(c, -0.3)); g.fillStyle = gr; g.beginPath(); g.ellipse(b.cx, b.cy, 18, 22, 0, 0, 7); g.fill(); if (b.gold) MGH.glow(g, b.cx, b.cy, 34, 'rgba(255,220,80,0.4)'); }
        }
        const x = P.x, y = P.y, comp = P.y >= PGY - 4 ? 6 : 0, peg = y - 24 + comp;
        MGH.shadow(g, x, PGY + 4, 16, 0.3);
        g.fillStyle = '#222'; g.beginPath(); g.arc(x, y - 3, 4, 0, 7); g.fill();
        g.strokeStyle = '#c0c0c8'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(x + (k % 2 ? 5 : -5), y - 6 - k * (y - 6 - peg) / 6); g.stroke();
        g.strokeStyle = '#e8432a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, peg); g.lineTo(x, peg - 62); g.stroke();
        g.fillStyle = '#333'; g.fillRect(x - 13, peg - 2, 26, 5);
        hero(g, m, i, x - 2 * P.face, peg - 30, 24, P.dizzy > 0 ? 'dizzy' : 'happy', { look: { x: P.face, y: -0.4 }, noIdle: true });
        g.strokeStyle = '#222'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 12, peg - 60); g.lineTo(x + 12, peg - 60); g.stroke(); g.lineCap = 'butt';
        MGH.text(g, `${P.pts} 🎈`, COLW - 12, 152, 22, '#1a3a6a', 'right', 'bold');
        msgAt(g, T, i, COLW / 2, 200);
        colEnd(g, i, 126);
      }
      MGH.text(g, `⏱ ${Math.max(0, PDUR - (S.stageT || 0)).toFixed(0)}`, 640, 118, 20, '#1a0f3a', 'center', 'bold');
    },
  };

  // ---------------------------------------------------------------- 4) PLANK PUSH: shove rivals off a rocking raft
  const RX0 = 300, RX1 = 980, PPDUR = 40;
  const plank = {
    name: 'Plank Push', icon: '🛶', how: 'Everyone stands on a rocking raft. Move left and right; press A to SHOVE in the way you face, and hold B to BRACE (you won\'t budge much, but you can\'t shove). Knock rivals into the water for points — falling in costs you one. Watch the raft tilt!',
    init(m, S, T) { T.p = [0, 1, 2, 3].map(i => ({ x: RX0 + 90 + i * 165, vx: 0, face: i < 2 ? 1 : -1, dash: 0, cd: 0, brace: false, swim: 0, ko: 0, falls: 0, last: -1, lastT: 0, bT: 0 })); T.tilt = 0; },
    update(m, S, T, dt, t) {
      tickMsgs(T, dt);
      if (t > PPDUR) return;
      T.tilt = 0.11 * Math.sin(t * 0.9) + 0.05 * Math.sin(t * 2.3 + 1);
      T.p.forEach((P, i) => {
        if (P.swim > 0) { P.swim -= dt; if (P.swim <= 0) { P.x = 640 + R.range(-60, 60); P.vx = 0; P.dash = 0; P.drop = 0.4; } return; }
        P.drop = Math.max(0, (P.drop || 0) - dt);
        const a = m.axis(i), ax = clamp(a.x, -1, 1);
        P.brace = m.held(i, 'b'); P.cd -= dt; P.dash = Math.max(0, P.dash - dt);
        if (Math.abs(ax) > 0.3 && P.dash <= 0) P.face = Math.sign(ax);
        if (!P.brace && P.dash <= 0) P.vx += ax * 1500 * dt;
        if (m.pressed(i, 'a') && !P.brace && P.cd <= 0) { P.dash = 0.22; P.cd = 0.75; P.vx = P.face * 620; Sfx.whoosh ? Sfx.whoosh() : 0; }
        P.vx += 700 * Math.sin(T.tilt) * dt * (P.brace ? 0.2 : 1);
        if (P.dash <= 0) P.vx *= Math.exp(-(P.brace ? 22 : 5) * dt);
        P.vx = clamp(P.vx, -900, 900); P.x += P.vx * dt;
      });
      // bumps: a shoving player sends the other flying
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
        const A = T.p[a], B = T.p[b]; if (A.swim > 0 || B.swim > 0) continue;
        const d = B.x - A.x; if (Math.abs(d) > 46) continue;
        const dir = Math.sign(d) || 1;
        const hit = (P, Q, qi, pi, s) => { const k = Q.brace ? 0.25 : 1; Q.vx = s * 760 * k; Q.last = pi; Q.lastT = t; P.vx *= 0.2; P.dash = 0; say(T, qi, Q.brace ? 'braced!' : 'SHOVED!', Q.brace ? '#9fffa0' : '#ffb13d'); Sfx.punch(); MGH.burst(( A.x + B.x) / 2, 560, '#fff', 8); };
        if (A.dash > 0 && Math.sign(A.vx) === dir) hit(A, B, b, a, dir);
        else if (B.dash > 0 && Math.sign(B.vx) === -dir) hit(B, A, a, b, -dir);
        else { const push = (46 - Math.abs(d)) / 2; A.x -= dir * push; B.x += dir * push; }
      }
      T.p.forEach((P, i) => {
        if (P.swim > 0 || P.x > RX0 - 10 && P.x < RX1 + 10) return;
        P.swim = 2.4; P.falls++; MGH.burst(P.x, 600, '#bfe8ff', 24, { speed: 260, grav: 600 }); Sfx.tone(200, 0.3, 'sine', 0.06, 60);
        if (P.last >= 0 && t - P.lastT < 2.5) { T.p[P.last].ko++; say(T, P.last, 'KNOCKOUT! +1', '#7cf06a'); }
        say(T, i, 'SPLASH!', '#8fe0ff');
      });
    },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i]; v.a = false; v.b = false; v.ax = 0;
      if (P.swim > 0) return;
      let tgt = null, bd = 1e9; T.p.forEach((Q, j) => { if (j !== i && Q.swim <= 0) { const d = Math.abs(Q.x - P.x); if (d < bd) { bd = d; tgt = Q; } } });
      // stay away from the edges
      const edge = Math.min(P.x - RX0, RX1 - P.x);
      if (edge < 70) { v.ax = P.x < 640 ? 1 : -1; return; }
      const threat = T.p.find((Q, j) => j !== i && Q.dash > 0 && Math.abs(Q.x - P.x) < 120 && Math.sign(P.x - Q.x) === Math.sign(Q.vx));
      if (threat && Math.random() < 0.55) { v.b = true; return; }
      if (!tgt) return;
      const dir = Math.sign(tgt.x - P.x);
      // shove toward the nearer edge: approach from the inside
      v.ax = dir;
      if (bd < 90 && P.cd <= 0 && P.face === dir && Math.random() < 0.6) v.a = true;
    },
    done(m, S, T, t) { return t > PPDUR + 0.8; },
    result(m, S, T) { return T.p.map(P => P.ko * 2 - P.falls); },
    fmt: v => `${v > 0 ? '+' : ''}${Math.round(v)}`,
    draw(m, S, T, g) {
      fair(g, m.t, 130);
      g.fillStyle = MGH.grad(g, 170, 720, ['#4aa8e0', '#1a5a9a']); g.fillRect(0, 170, 1280, 550);
      for (let k = 0; k < 12; k++) { g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 1280; x += 20) g.lineTo(x, 220 + k * 42 + Math.sin(x * 0.02 + m.t * 2 + k) * 5); g.stroke(); }
      // the raft
      g.save(); g.translate(640, 560); g.rotate(T.tilt);
      for (let k = 0; k < 4; k++) { g.fillStyle = '#4a3a2a'; g.beginPath(); g.ellipse(-300 + k * 200, 26, 60, 22, 0, 0, 7); g.fill(); }
      g.fillStyle = '#a8784a'; g.fillRect(-350, 0, 700, 24); for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? '#9a6a3a' : '#b08050'; g.fillRect(-350 + k * 50, 0, 49, 24); }
      g.strokeStyle = '#5a3a1a'; g.lineWidth = 3; g.strokeRect(-350, 0, 700, 24);
      // a little flag post
      g.fillStyle = '#5a3a1a'; g.fillRect(-4, -140, 6, 140); g.fillStyle = '#e8432a'; g.beginPath(); g.moveTo(2, -140); g.lineTo(52, -126 + Math.sin(m.t * 5) * 4); g.lineTo(2, -110); g.fill();
      for (let i = 0; i < 4; i++) {
        const P = T.p[i]; if (P.swim > 0) continue;
        const lx = P.x - 640, drop = (P.drop || 0) * 260;
        MGH.shadow(g, lx, 2, 22, 0.3);
        hero(g, m, i, lx, -34 - drop, 30, P.dash > 0 ? 'angry' : P.brace ? 'determined' : 'happy', { look: { x: P.face, y: 0 }, walk: Math.abs(P.vx) > 80 ? 1 : 0, noIdle: true, hands: P.dash > 0 ? { n: { x: 1.2 * P.face, y: -0.2, d: 0, o: true, m: true }, f: { x: 1.1 * P.face, y: 0.2, d: 0, o: true, m: false } } : undefined });
        if (P.brace) { g.strokeStyle = 'rgba(150,255,150,0.7)'; g.lineWidth = 3; g.beginPath(); g.arc(lx, -34, 40, 0, 7); g.stroke(); }
      }
      g.restore();
      for (let i = 0; i < 4; i++) {
        const P = T.p[i];
        if (P.swim > 0) { const sx = P.x < 640 ? 200 : 1080, k = 1 - P.swim / 2.4, x = sx + (640 - sx) * k * 0.4; hero(g, m, i, x, 640 + Math.sin(m.t * 6 + i) * 4, 22, 'dizzy', { noIdle: true }); g.fillStyle = 'rgba(74,168,224,0.8)'; g.fillRect(x - 30, 648, 60, 30); }
        const bx = 40 + i * 310; g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, bx, 180, 290, 40, 12); g.fill(); tag(g, m, i, bx + 8, 190);
        MGH.text(g, `${m.players[i].name}   KO ${P.ko}  ·  fell ${P.falls}`, bx + 44, 206, 15, '#fff', 'left', 'bold');
        const sx = clamp(P.x, 40, 1240); msgAt(g, T, i, P.swim > 0 ? (P.x < 640 ? 200 : 1080) : sx, 470);
      }
      MGH.text(g, `⏱ ${Math.max(0, PPDUR - (S.stageT || 0)).toFixed(0)}`, 640, 160, 22, '#1a0f3a', 'center', 'bold');
    },
  };

  // ---------------------------------------------------------------- 5) PIZZA TOWER: catch pizza boxes and keep the wobbly stack upright
  const PZDUR = 36, CW = 320;
  const pizza = {
    name: 'Pizza Tower', icon: '🍕', how: 'Pizza boxes fall from above — move left and right to catch them on your stack. The taller the stack, the more it WOBBLES: quick, jerky moves make it lean, and if it leans too far the top half topples off! Move smoothly. Don\'t catch the burnt, smoking boxes. Tallest stack wins.',
    init(m, S, T) {
      T.seq = []; let t = 0.6; while (t < PZDUR) { T.seq.push({ t, x: R.range(40, CW - 40), burnt: t > 4 && Math.random() < 0.16, sp: R.range(210, 300) }); t += R.range(0.8, 1.25); }
      T.p = [0, 1, 2, 3].map(() => ({ x: CW / 2, v: 0, acc: 0, a: 0, w: 0, n: 0, best: 0, fall: [], drops: [], k: 0, topple: 0 }));
    },
    update(m, S, T, dt, t) {
      tickMsgs(T, dt);
      if (t > PZDUR) return;
      T.p.forEach((P, i) => {
        while (P.k < T.seq.length && T.seq[P.k].t <= t) { const q = T.seq[P.k++]; P.drops.push({ x: q.x, y: 150, sp: q.sp, burnt: q.burnt }); }
        const ax = clamp(m.axis(i).x, -1, 1), want = ax * 420;
        const dv = clamp(want - P.v, -1500 * dt, 1500 * dt); P.v += dv; P.acc = dv / dt;
        P.x += P.v * dt; if (P.x < 30 || P.x > CW - 30) { P.x = clamp(P.x, 30, CW - 30); P.acc += -P.v / dt * 0.3; P.v = 0; }
        // the stack leans against your acceleration and springs back; it gets touchier as it grows
        const tall = 1 + P.n * 0.09;
        P.w += (-13 * P.a - 2.4 * P.w - P.acc * 0.0016 * tall + Math.sin(t * 2.1 + i) * 0.06 * P.n * 0.1) * dt; P.a += P.w * dt;
        P.topple = Math.max(0, P.topple - dt);
        const lim = Math.max(0.3, 0.62 - P.n * 0.014);
        if (P.n >= 3 && Math.abs(P.a) > lim) {
          const lose = Math.ceil(P.n / 2); P.n -= lose; P.a *= 0.2; P.w = 0; P.topple = 0.8;
          for (let k = 0; k < lose; k++) P.fall.push({ x: P.x, y: 0, h: P.n + k, vx: Math.sign(P.a || 1) * R.range(80, 200) + Math.sign(P.w) * 40, vy: -R.range(60, 200), r: 0 });
          say(T, i, `TOPPLED! −${lose}`, '#ff6b6b'); Sfx.bad();
        }
        const topY = 640 - P.n * 16;
        for (const d of P.drops) {
          d.y += d.sp * dt;
          if (!d.got && d.y >= topY - 8 && d.y < topY + 14 && Math.abs(d.x - (P.x + Math.sin(P.a) * P.n * 16)) < 46) {
            d.got = true;
            if (d.burnt) { const lose = Math.min(2, P.n); P.n -= lose; say(T, i, lose ? `BURNT! −${lose}` : 'BURNT!', '#ff9a4a'); Sfx.bad(); }
            else { P.n++; P.best = Math.max(P.best, P.n); P.w += (d.x - P.x) * 0.01; Sfx.tone(600 + P.n * 30, 0.05, 'triangle', 0.04); }
          }
        }
        P.drops = P.drops.filter(d => !d.got && d.y < 720);
        P.fall.forEach(f => { f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vx * 0.02 * dt; });
        P.fall = P.fall.filter(f => f.y < 500);
      });
    },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i];
      const good = P.drops.filter(d => !d.burnt && d.y < 600).sort((a, b) => b.y - a.y)[0];
      const bad = P.drops.find(d => d.burnt && d.y > 450 && Math.abs(d.x - P.x) < 60);
      if (good && good !== P.bTg) { P.bTg = good; P.bOff = Math.random() < 0.2 ? R.range(-80, 80) : R.range(-20, 20); }
      let tx = good ? good.x + (P.bOff || 0) : CW / 2; if (bad) tx = bad.x > P.x ? P.x - 80 : P.x + 80;
      let ax = clamp((tx - P.x) / 120, -1, 1);
      // a careful stacker eases off when the stack leans
      if (Math.abs(P.a) > 0.18) ax = clamp(Math.sign(P.a) * 0.5, -1, 1) * 0.6;
      v.ax = ax * (P.n > 8 ? 0.7 : 1);
    },
    done(m, S, T, t) { return t > PZDUR + 0.8; },
    result(m, S, T) { return T.p.map(P => P.n + P.best * 0.001); },
    fmt: v => `${Math.floor(v)} boxes`,
    draw(m, S, T, g) {
      fair(g, m.t, 100);
      for (let i = 0; i < 4; i++) {
        const P = T.p[i], ox = i * CW;
        g.save(); g.beginPath(); g.rect(ox, 140, CW, 580); g.clip(); g.translate(ox, 0);
        g.fillStyle = MGH.grad(g, 140, 720, ['#f8e8c8', '#e8c898']); g.fillRect(0, 140, CW, 580);
        for (let k = 0; k < 10; k++) for (let j = 0; j < 4; j++) { g.fillStyle = (k + j) % 2 ? 'rgba(200,60,40,0.18)' : 'rgba(255,255,255,0.2)'; g.fillRect(j * 80, 650 + k * 0, 80, 70); }
        g.fillStyle = 'rgba(120,80,40,0.25)'; g.fillRect(0, 140, CW, 6);
        tag(g, m, i, 8, 150);
        for (const d of P.drops) this.box(g, d.x, d.y, 0, d.burnt, m.t);
        const x = P.x, by = 640;
        hero(g, m, i, x, by + 26, 30, P.topple > 0 ? 'sad' : 'determined', { look: { x: P.v > 30 ? 1 : P.v < -30 ? -1 : 0, y: -0.6 }, walk: Math.abs(P.v) > 40 ? 1 : 0, noIdle: true, hands: { n: { x: -0.6, y: -1.1, d: -90, o: true, m: true }, f: { x: 0.6, y: -1.1, d: -90, o: true, m: false } } });
        g.save(); g.translate(x, by - 4); g.rotate(P.a);
        for (let k = 0; k < P.n; k++) this.box(g, Math.sin(k * 1.7) * 2, -k * 16, 0, false, m.t, true);
        g.restore();
        for (const f of P.fall) { g.save(); g.translate(f.x, by - 4 - f.h * 16 + f.y); g.rotate(f.r); this.box(g, 0, 0, 0, false, m.t, true); g.restore(); }
        // lean gauge
        const lim = Math.max(0.3, 0.62 - P.n * 0.014), k = clamp(Math.abs(P.a) / lim, 0, 1);
        g.fillStyle = 'rgba(0,0,0,0.45)'; MGH.rr(g, CW / 2 - 60, 180, 120, 12, 6); g.fill();
        g.fillStyle = k > 0.75 ? '#ff6b6b' : k > 0.45 ? '#ffb13d' : '#7cf06a'; g.fillRect(CW / 2 + (P.a > 0 ? 0 : -60 * k), 182, 60 * k, 8);
        g.fillStyle = '#fff'; g.fillRect(CW / 2 - 1, 178, 2, 16);
        MGH.text(g, `${P.n} 🍕`, CW - 12, 168, 22, '#5a2a10', 'right', 'bold');
        msgAt(g, T, i, CW / 2, 240);
        g.restore();
        if (i) { g.fillStyle = 'rgba(90,50,20,0.5)'; g.fillRect(ox - 2, 140, 4, 580); }
      }
      MGH.text(g, `⏱ ${Math.max(0, PZDUR - (S.stageT || 0)).toFixed(0)}`, 640, 132, 22, '#1a0f3a', 'center', 'bold');
    },
    box(g, x, y, a, burnt, t, stacked) {
      g.save(); g.translate(x, y);
      g.fillStyle = burnt ? '#3a3028' : '#e8d4a8'; MGH.rr(g, -30, -7, 60, 14, 3); g.fill();
      g.strokeStyle = burnt ? '#1a120a' : '#a88858'; g.lineWidth = 1.5; g.stroke();
      if (!burnt) { g.fillStyle = '#d8432a'; g.beginPath(); g.ellipse(0, -1, 9, 3, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 7px sans-serif'; g.textAlign = 'center'; g.fillText('PIZZA', 0, 1.5); }
      else { for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(90,90,90,${0.5 - ((t * 0.8 + k * 0.33) % 1) * 0.5})`; g.beginPath(); g.arc(-10 + k * 10 + Math.sin(t * 3 + k) * 3, -12 - ((t * 0.8 + k * 0.33) % 1) * 30, 6, 0, 7); g.fill(); } }
      g.restore();
    },
  };

  // ---------------------------------------------------------------- 6) LILY PAD LEAP: hop across the river on drifting logs and lily pads
  const RTOP = 150, RROWS = 6, RH = 76, RB = RTOP + 50 + RROWS * RH, RDUR = 40;
  const rowY = r => r === 0 ? RB + 28 : r > RROWS ? RTOP + 25 : RB - (r - 0.5) * RH;
  const ROWS = [];
  const river = {
    name: 'Lily Pad Leap', icon: '🐸', how: 'Cross the river by hopping onto drifting logs and lily pads. Press A (or UP) to hop forward a row, DOWN to hop back, and LEFT / RIGHT to walk along. Miss and you splash back to the start! Don\'t ride off the edge. Most crossings wins.',
    init(m, S, T) {
      ROWS.length = 0;
      for (let r = 1; r <= RROWS; r++) { const n = R.int(2, 3), log = r % 2 === 0, sp = R.range(45, 95) * (r % 2 ? 1 : -1), pads = []; for (let k = 0; k < n; k++) pads.push({ o: k * (440 / n) + R.range(0, 40), w: log ? R.range(90, 120) : R.range(56, 70) }); ROWS.push({ sp, pads, log }); }
      T.p = [0, 1, 2, 3].map(() => ({ r: 0, x: COLW / 2, hop: 0, from: 0, splash: 0, cross: 0, best: 0, bT: 0 }));
    },
    padX(r, k, t) { const R0 = ROWS[r - 1], p = R0.pads[k]; return ((p.o + R0.sp * t) % 440 + 440) % 440 - 60; },
    on(r, x, t) { if (r === 0 || r > RROWS) return true; const R0 = ROWS[r - 1]; return R0.pads.some((p, k) => Math.abs(this.padX(r, k, t) - x) < p.w / 2 - 6); },
    update(m, S, T, dt, t) {
      tickMsgs(T, dt);
      if (t > RDUR) return;
      T.p.forEach((P, i) => {
        if (P.splash > 0) { P.splash -= dt; if (P.splash <= 0) { P.r = 0; P.x = COLW / 2; } return; }
        if (P.hop > 0) { P.hop -= dt; if (P.hop <= 0) {
          if (!this.on(P.r, P.x, t)) { P.splash = 0.9; say(T, i, 'SPLASH!', '#8fe0ff'); Sfx.tone(200, 0.25, 'sine', 0.05, 70); MGH.burst(i * COLW + P.x, rowY(P.r), '#bfe8ff', 14); return; }
          if (P.r > RROWS) { P.cross++; say(T, i, 'ACROSS! +1', '#ffe680'); Sfx.ok(); P.r = 0; P.x = COLW / 2; P.best = 0; }
          else if (P.r > P.best) P.best = P.r;
        } return; }
        if (P.r >= 1 && P.r <= RROWS) { P.x += ROWS[P.r - 1].sp * dt; if (P.x < 8 || P.x > COLW - 8) { P.splash = 0.9; say(T, i, 'SWEPT AWAY!', '#8fe0ff'); Sfx.tone(200, 0.25, 'sine', 0.05, 70); return; } }
        const a = m.axis(i); P.x = clamp(P.x + clamp(a.x, -1, 1) * 150 * dt, 14, COLW - 14);
        const fwd = m.pressed(i, 'a') || m.pressed(i, 'up'), back = m.pressed(i, 'down');
        if (fwd || (back && P.r > 0)) { P.from = P.r; P.r += fwd ? 1 : -1; P.hop = 0.24; Sfx.tone(700, 0.04, 'triangle', 0.03, 200); }
      });
    },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i]; v.a = false; v.ax = 0; v.down = false;
      if (P.hop > 0 || P.splash > 0) return;
      const t = S.stageT;
      if (Math.random() < 0.004) { v.a = !m.prev[i].a; return; }
      if (this.on(P.r + 1, P.x, t + 0.24) && this.on(P.r + 1, P.x, t + 0.5)) { P.bT -= dt; if (P.bT <= 0) { v.a = !m.prev[i].a; P.bT = R.range(0.05, 0.3); } return; }
      // walk toward a spot the next row will reach, and away from the edges
      let best = null, bd = 1e9;
      if (P.r + 1 <= RROWS) ROWS[P.r].pads.forEach((p, k) => { const px = this.padX(P.r + 1, k, t + 0.5); if (px > 30 && px < COLW - 30) { const d = Math.abs(px - P.x); if (d < bd) { bd = d; best = px; } } });
      if (best !== null) v.ax = clamp((best - P.x) / 30, -1, 1);
      if (P.r >= 1 && (P.x < 40 || P.x > COLW - 40)) v.ax = P.x < 160 ? 1 : -1;
    },
    done(m, S, T, t) { return t > RDUR + 0.8; },
    result(m, S, T) { return T.p.map(P => P.cross + P.best * 0.1); },
    fmt: v => `${Math.floor(v + 1e-6)} crossings`,
    draw(m, S, T, g) {
      fair(g, m.t, 110);
      const t = S.stageT || 0;
      for (let i = 0; i < 4; i++) {
        const P = T.p[i]; colBox(g, m, i, RTOP);
        g.fillStyle = '#7cc85a'; g.fillRect(0, RTOP, COLW, 50); g.fillRect(0, RB, COLW, 720 - RB);
        g.fillStyle = MGH.grad(g, RTOP + 50, RB, ['#3a8ad0', '#5ab0e8']); g.fillRect(0, RTOP + 50, COLW, RB - RTOP - 50);
        for (let r = 1; r <= RROWS; r++) {
          const y = rowY(r), R0 = ROWS[r - 1];
          g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= COLW; x += 12) g.lineTo(x, y + 26 + Math.sin(x * 0.06 + t * 3 * Math.sign(R0.sp) + r) * 2); g.stroke();
          R0.pads.forEach((p, k) => {
            const x = this.padX(r, k, t);
            if (R0.log) { g.fillStyle = '#8a5a2a'; MGH.rr(g, x - p.w / 2, y - 14, p.w, 28, 14); g.fill(); g.strokeStyle = '#5a3a1a'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#c8a070'; g.beginPath(); g.ellipse(x + p.w / 2 - 6, y, 6, 12, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,60,30,0.5)'; g.beginPath(); g.moveTo(x - p.w / 2 + 10, y - 5); g.lineTo(x + p.w / 2 - 20, y - 5); g.moveTo(x - p.w / 2 + 16, y + 6); g.lineTo(x + p.w / 2 - 14, y + 6); g.stroke(); }
            else { g.fillStyle = '#3fa040'; g.beginPath(); g.ellipse(x, y, p.w / 2, 18, 0, 0.35, Math.PI * 2); g.lineTo(x, y); g.fill(); g.strokeStyle = '#2a7a2a'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#ff9ad0'; g.beginPath(); g.arc(x - p.w / 5, y - 4, 4, 0, 7); g.fill(); }
          });
        }
        tag(g, m, i, 8, RTOP + 8);
        let x = P.x, y = rowY(P.r) - 22;
        if (P.hop > 0) { const f = 1 - P.hop / 0.24; y = rowY(P.from) + (rowY(P.r) - rowY(P.from)) * f - 22 - Math.sin(f * Math.PI) * 26; }
        if (P.splash > 0) { g.fillStyle = 'rgba(200,235,255,0.8)'; g.beginPath(); g.ellipse(x, rowY(P.r) + 6, 26 * (1 - P.splash / 0.9) + 8, 8, 0, 0, 7); g.fill(); }
        else hero(g, m, i, x, y, 20, 'determined', { look: { x: 0, y: -1 }, noIdle: true });
        MGH.text(g, `${P.cross} 🐸`, COLW - 12, RTOP + 30, 22, '#1a3a1a', 'right', 'bold');
        msgAt(g, T, i, COLW / 2, RTOP + 80);
        colEnd(g, i, RTOP);
      }
      MGH.text(g, `⏱ ${Math.max(0, RDUR - t).toFixed(0)}`, 640, 140, 20, '#1a0f3a', 'center', 'bold');
    },
  };
  MGM.def({ id: 'sillyfair', name: 'Silly Sports Fair', how: 'A goofy county-fair sports day — six silly events, one after another.', stages: [sack, boot, pogo, plank, pizza, river] });
})();
