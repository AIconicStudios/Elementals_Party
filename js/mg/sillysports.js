'use strict';
// ======================================================================== SILLY SPORTS FAIR — a six-event marathon of goofy county-fair sports
// Sack Hop (hold & release hops), Boot Toss (spin & release at the right angle), Pogo Hurdles (bounce timing),
// Plank Push (shove rivals off a rocking raft), Pizza Tower (catch & balance a stack) and River Vault (plant + push off).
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

  // ---------------------------------------------------------------- 1) SACK HOP: hold A to crouch, release in the green for a long hop
  const SACK = 40, SPX = 24;
  const sack = {
    name: 'Sack Hop', icon: '🥔', how: 'HOLD A to crouch down in your sack, then LET GO to hop. Let go while the bar is in the GREEN for a big hop. Hold too long and you topple over! First across the line wins.',
    init(m, S, T) { T.p = [0, 1, 2, 3].map(() => ({ x: 0, ch: 0, hold: false, air: 0, hopD: 0, hx0: 0, fall: 0, fin: 0, bR: R.range(0.68, 0.92) })); },
    update(m, S, T, dt, t) {
      tickMsgs(T, dt);
      T.p.forEach((P, i) => {
        if (P.fin) return;
        if (P.fall > 0) { P.fall -= dt; P.hold = false; P.ch = 0; return; }
        if (P.air > 0) { P.air -= dt; P.x = P.hx0 + P.hopD * (1 - Math.max(0, P.air) / 0.45); if (P.air <= 0) { P.x = P.hx0 + P.hopD; Sfx.thud(); } }
        else {
          if (m.held(i, 'a')) { P.hold = true; P.ch += dt / 0.85; if (P.ch > 1) { P.fall = 1.1; P.hold = false; P.ch = 0; say(T, i, 'TOPPLED!', '#ff6b6b'); Sfx.bad(); } }
          else if (P.hold) {
            P.hold = false; const c = P.ch; P.ch = 0;
            const d = c >= 0.68 && c <= 0.95 ? 4.4 : c >= 0.4 ? 2.6 : 1.1;
            if (d > 4) say(T, i, 'BIG HOP!', '#7cf06a');
            P.air = 0.45; P.hopD = d; P.hx0 = P.x; Sfx.tone(d > 4 ? 760 : 520, 0.06, 'triangle', 0.04, 200);
          }
        }
        if (P.x >= SACK) { P.fin = t; say(T, i, 'FINISH!', '#ffe680'); Sfx.ok(); }
      });
    },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i];
      if (P.fin || P.fall > 0 || P.air > 0) { v.a = false; return; }
      if (P.ch < P.bR) v.a = true; else { v.a = false; P.bR = Math.random() < 0.12 ? R.range(0.3, 0.6) : R.range(0.7, 0.93); }
    },
    done(m, S, T, t) { return T.p.every(P => P.fin) || t > 32; },
    result(m, S, T) { return T.p.map(P => P.fin ? 200 - P.fin : P.x); },
    fmt: v => v > 100 ? `${(200 - v).toFixed(1)} s` : `${v.toFixed(1)} m`,
    draw(m, S, T, g) {
      fair(g, m.t);
      for (let i = 0; i < 4; i++) {
        const P = T.p[i], L = ln(i); grassLane(g, i, m);
        const X = x => 90 + x * SPX;
        g.fillStyle = 'rgba(255,255,255,0.35)'; for (let k = 10; k < SACK; k += 10) { g.fillRect(X(k), L.y0 + 6, 3, L.h - 12); MGH.text(g, `${k}m`, X(k), L.y0 + 22, 12, 'rgba(255,255,255,0.8)'); }
        for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#fff' : '#222'; g.fillRect(X(SACK), L.y0 + k * (L.h / 8), 12, L.h / 8); }
        const hop = P.air > 0 ? Math.sin((1 - P.air / 0.45) * Math.PI) * 46 : 0, x = X(P.x), y = L.y0 + 96 - hop;
        MGH.shadow(g, x, L.y0 + 128, 26, 0.3);
        g.save(); if (P.fall > 0) { g.translate(x, L.y0 + 118); g.rotate(1.3); g.translate(-x, -(L.y0 + 118)); }
        const sq = P.hold ? 1 - P.ch * 0.25 : 1;
        g.save(); g.translate(x, L.y0 + 128); g.scale(1, sq); g.translate(-x, -(L.y0 + 128));
        hero(g, m, i, x, y, 30, P.fall > 0 ? 'dizzy' : P.fin ? 'cheer' : 'determined', { look: { x: 1, y: 0 }, noIdle: true });
        // the potato sack
        g.fillStyle = '#b08850'; g.beginPath(); g.moveTo(x - 26, y + 2); g.quadraticCurveTo(x - 32, y + 34, x - 22, y + 34); g.lineTo(x + 22, y + 34); g.quadraticCurveTo(x + 32, y + 34, x + 26, y + 2); g.closePath(); g.fill();
        g.strokeStyle = '#7a5a2a'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(x - 26, y + 4); for (let k = 0; k <= 8; k++) g.lineTo(x - 26 + k * 6.5, y + 4 + (k % 2) * 4); g.stroke();
        g.fillStyle = 'rgba(90,60,20,0.5)'; MGH.text(g, 'No.' + (i + 1), x, y + 26, 11, 'rgba(90,60,20,0.8)', 'center', 'bold');
        g.restore(); g.restore();
        // the hop meter
        if (P.hold) { const w = 70, bx = x - w / 2, by = y - 60; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(bx - 2, by - 2, w + 4, 14); g.fillStyle = 'rgba(120,230,120,0.8)'; g.fillRect(bx + w * 0.68, by, w * 0.27, 10); g.fillStyle = '#ff6b6b'; g.fillRect(bx + w * 0.95, by, w * 0.05, 10); g.fillStyle = '#fff'; g.fillRect(bx + w * P.ch - 2, by - 3, 4, 16); }
        msgAt(g, T, i, x, y - 70);
      }
    },
  };

  // ---------------------------------------------------------------- 2) BOOT TOSS: the boot whirls round faster and faster — let go at the right angle
  const BPX = 11;
  const boot = {
    name: 'Boot Toss', icon: '🥾', how: 'You whirl an old boot round and round — it speeds up. Press A to LET GO. Let go when the boot is heading UP and FORWARD (the yellow arrow) for the longest throw. Let go facing backwards and it\'s a foul! Best of 3 throws.',
    init(m, S, T) { T.p = [0, 1, 2, 3].map(() => ({ n: 0, ph: 'spin', ang: Math.PI / 2, w: 2.5, st: 0, bx: 0, by: 0, vx: 0, vy: 0, best: 0, last: null, wait: 0, bA: null })); },
    update(m, S, T, dt) {
      tickMsgs(T, dt);
      T.p.forEach((P, i) => {
        if (P.ph === 'done') return;
        if (P.ph === 'spin') {
          P.st += dt; P.w = Math.min(12, 2.5 + P.st * 1.9); P.ang -= P.w * dt;
          const throwIt = m.pressed(i, 'a') || P.st > 6;
          if (throwIt) {
            // the boot moves along the circle's tangent (counter-clockwise on screen = forward over the top)
            // the boot leaves along the circle's tangent: for a decreasing angle that is (sin a, -cos a)
            const a = P.ang, sp = 4 + P.w * 2.15;
            P.vx = Math.sin(a) * sp; P.vy = -Math.cos(a) * sp;
            P.bx = Math.cos(a) * 1.1; P.by = Math.sin(a) * 1.1; P.ph = 'fly'; Sfx.whoosh ? Sfx.whoosh() : Sfx.tone(300, 0.1, 'sawtooth', 0.04, 600);
            if (P.st > 6) say(T, i, 'DIZZY!', '#ffb13d');
          }
        } else if (P.ph === 'fly') {
          // physics in metres, screen y is down so "up" is negative
          P.bx += P.vx * dt; P.by += P.vy * dt; P.vy += 9.8 * dt; P.spin = (P.spin || 0) + dt * 12;
          if (P.by >= 1.4) {
            const d = P.bx > 0 ? P.bx : 0; P.last = d; P.ph = 'land'; P.wait = 1.1; P.n++;
            if (d <= 0) say(T, i, 'FOUL!', '#ff6b6b'); else { say(T, i, `${d.toFixed(1)} m`, d > P.best ? '#7cf06a' : '#fff'); if (d > P.best) P.best = d; }
            Sfx.thud();
          }
        } else if (P.ph === 'land') {
          P.wait -= dt; if (P.wait <= 0) { if (P.n >= 3) P.ph = 'done'; else { P.ph = 'spin'; P.st = 0; P.w = 2.5; P.ang = Math.PI / 2; P.bA = null; } }
        }
      });
    },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i]; v.a = false;
      if (P.ph !== 'spin') return;
      if (P.bA === null) P.bA = { w: R.range(6, 11.5), err: R.range(-0.35, 0.35) * (Math.random() < 0.15 ? 2.5 : 1) };
      // best release: velocity pointing 45° up-forward → angle where (sin a, -cos a) points up-right: a ≡ -3π/4 … approximate by checking velocity direction
      const a = P.ang, vx = Math.sin(a), vy = -Math.cos(a), el = Math.atan2(-vy, vx);
      if (P.w >= P.bA.w && vx > 0 && Math.abs(el - (Math.PI / 4 + P.bA.err)) < 0.2 && Math.random() < 0.55) v.a = !m.prev[i].a;
    },
    done(m, S, T) { return T.p.every(P => P.ph === 'done'); },
    result(m, S, T) { return T.p.map(P => P.best); },
    fmt: v => `${v.toFixed(1)} m`,
    draw(m, S, T, g) {
      fair(g, m.t);
      for (let i = 0; i < 4; i++) {
        const P = T.p[i], L = ln(i); grassLane(g, i, m);
        const ox = 120, gy = L.y0 + 128, X = d => ox + d * BPX;
        for (let k = 10; k <= 100; k += 10) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(X(k), L.y0 + 30, 2, L.h - 34); MGH.text(g, `${k}`, X(k), L.y0 + 26, 12, 'rgba(255,255,255,0.85)'); }
        if (P.best > 0) { g.fillStyle = '#ffe680'; g.fillRect(X(P.best) - 1, L.y0 + 40, 3, L.h - 44); g.beginPath(); g.moveTo(X(P.best) + 2, L.y0 + 40); g.lineTo(X(P.best) + 18, L.y0 + 47); g.lineTo(X(P.best) + 2, L.y0 + 54); g.fill(); }
        g.fillStyle = '#d8c8a0'; g.fillRect(ox - 40, gy - 4, 80, 6);
        const hx = ox, hy = gy - 36;
        MGH.shadow(g, hx, gy, 24, 0.3);
        hero(g, m, i, hx, hy, 28, P.st > 4.5 && P.ph === 'spin' ? 'dizzy' : 'determined', { look: { x: 1, y: 0 }, noIdle: true });
        const R0 = 1.1 * 38;
        if (P.ph === 'spin') {
          const bx = hx + Math.cos(P.ang) * R0, by = hy - 8 + Math.sin(P.ang) * R0;
          g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy - 8, R0, 0, 7); g.stroke();
          // ideal release arc (where the boot heads up & forward)
          g.strokeStyle = 'rgba(255,230,80,0.7)'; g.lineWidth = 5; g.beginPath(); g.arc(hx, hy - 8, R0, Math.PI * 0.12, Math.PI * 0.38); g.stroke();
          g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx, hy - 8); g.lineTo(bx, by); g.stroke();
          this.bootArt(g, bx, by, P.ang + Math.PI / 2);
          // the arrow showing where the boot would fly now
          const vx = Math.sin(P.ang), vy = -Math.cos(P.ang);
          g.strokeStyle = vx > 0 && vy < 0 ? '#ffe680' : 'rgba(255,255,255,0.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + vx * 30, by + vy * 30); g.stroke();
          for (let k = 1; k <= 3; k++) { g.globalAlpha = 0.2; this.bootArt(g, hx + Math.cos(P.ang + k * 0.25) * R0, hy - 8 + Math.sin(P.ang + k * 0.25) * R0, P.ang + k * 0.25 + Math.PI / 2); } g.globalAlpha = 1;
        } else if (P.ph === 'fly' || P.ph === 'land') {
          const bx = X(P.bx), by = gy - 8 + (P.by - 1.4) * 4.5;
          this.bootArt(g, bx, Math.min(gy - 6, by), P.spin || 0);
        }
        MGH.text(g, `throw ${Math.min(3, P.n + (P.ph === 'spin' ? 1 : 0))}/3   best ${P.best.toFixed(1)} m`, 1260, L.y1 - 10, 15, '#fff', 'right', 'bold');
        msgAt(g, T, i, 300, L.y0 + 70);
      }
    },
    bootArt(g, x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#6a3a1a'; g.beginPath(); g.moveTo(-5, -12); g.lineTo(5, -12); g.lineTo(5, 4); g.lineTo(14, 6); g.quadraticCurveTo(16, 12, 10, 12); g.lineTo(-6, 12); g.closePath(); g.fill(); g.fillStyle = '#3a1a08'; g.fillRect(-6, 10, 20, 3); g.strokeStyle = '#e8d8a0'; g.lineWidth = 1; g.beginPath(); g.moveTo(-3, -8); g.lineTo(3, -5); g.moveTo(-3, -4); g.lineTo(3, -1); g.stroke(); g.restore(); },
  };

  // ---------------------------------------------------------------- 3) POGO HURDLES: press A just as the pogo lands for a power bounce
  const PG = 1600, VS = 420, VB = 790, RUN = 230, PDUR = 30;
  const pogo = {
    name: 'Pogo Hurdles', icon: '🦘', how: 'You bounce along on a pogo stick by yourself. Press A JUST as the stick lands to do a POWER BOUNCE — a big jump. Use power bounces to clear the hurdles (tall red ones need a well-timed one). Crash into one and you lose time. Go as far as you can!',
    init(m, S, T) {
      T.h = []; let x = 700; while (x < RUN * PDUR + 800) { x += R.range(330, 560); T.h.push({ x, tall: Math.random() < 0.4 }); }
      T.p = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, vy: VS, buf: 0, stun: 0, hits: 0, pb: 0, big: false, bP: false, lastH: -1 }));
    },
    update(m, S, T, dt, t) {
      tickMsgs(T, dt);
      if (t > PDUR) return;
      T.p.forEach((P, i) => {
        P.pb = Math.max(0, P.pb - dt);
        if (P.stun > 0) { P.stun -= dt; P.y = 0; return; }
        if (m.pressed(i, 'a')) P.buf = 0.16;
        P.buf = Math.max(0, P.buf - dt);
        P.x += RUN * dt; P.vy -= PG * dt; P.y += P.vy * dt;
        if (P.y <= 0) {
          P.y = 0; P.big = P.buf > 0; P.vy = P.big ? VB : VS; P.buf = 0;
          if (P.big) { P.pb = 0.3; Sfx.tone(880, 0.08, 'triangle', 0.04, 300); } else Sfx.tone(420, 0.04, 'triangle', 0.025);
        }
        // hurdles: you must be above the bar as you pass it
        for (let k = 0; k < T.h.length; k++) {
          const h = T.h[k]; if (k <= P.lastH) continue; if (h.x > P.x + 12) break;
          P.lastH = k;
          const need = h.tall ? 140 : 66;
          if (P.y < need) { P.stun = 1.0; P.hits++; P.vy = VS; say(T, i, 'CRASH!', '#ff6b6b'); Sfx.bad(); }
          else say(T, i, h.tall ? 'CLEARED!' : 'hop!', '#7cf06a');
        }
      });
    },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i]; v.a = false;
      if (P.stun > 0 || P.vy > 0) { P.bP = false; return; }
      const tl = (P.vy + Math.sqrt(P.vy * P.vy + 2 * PG * P.y)) / PG;
      if (tl > 0.09 || P.bP) return;
      P.bP = true;
      const nh = T.h.find((h, k) => k > P.lastH && h.x > P.x);
      const d = nh ? nh.x - P.x : 999;
      // a power bounce now clears the next hurdle if it is between ~60 and ~165 px ahead (tall) or 25–200 (low)
      const lo = nh && nh.tall ? 70 : 30, hi = nh && nh.tall ? 160 : 195;
      let go = d > lo && d < hi;
      if (Math.random() < 0.08) go = !go;
      if (go) v.a = true;
    },
    done(m, S, T, t) { return t > PDUR + 0.8; },
    result(m, S, T) { return T.p.map(P => P.x / 40); },
    fmt: v => `${v.toFixed(1)} m`,
    draw(m, S, T, g) {
      fair(g, m.t);
      for (let i = 0; i < 4; i++) {
        const P = T.p[i], L = ln(i); grassLane(g, i, m, '#8ad06a', '#78c058');
        const gy = L.y0 + 136, cam = P.x - 260, X = x => x - cam;
        g.save(); g.beginPath(); g.rect(0, L.y0, 1280, L.h); g.clip();
        g.fillStyle = '#c8a86a'; g.fillRect(0, gy, 1280, 12);
        for (let k = Math.floor(cam / 200) * 200; k < cam + 1300; k += 200) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(X(k), L.y0 + 30, 2, 100); MGH.text(g, `${Math.round(k / 40)}m`, X(k) + 4, L.y0 + 42, 11, 'rgba(255,255,255,0.7)', 'left'); }
        for (const h of T.h) {
          const x = X(h.x); if (x < -30 || x > 1310) continue; const hh = h.tall ? 128 : 58;
          g.fillStyle = '#ddd'; g.fillRect(x - 12, gy - hh, 3, hh); g.fillRect(x + 9, gy - hh, 3, hh);
          for (let s = 0; s < 4; s++) { g.fillStyle = s % 2 ? '#fff' : (h.tall ? '#e8432a' : '#3f8ee8'); g.fillRect(x - 12 + s * 6, gy - hh - 4, 6, 9); }
        }
        const x = X(P.x), y = gy - P.y;
        MGH.shadow(g, x, gy + 2, 18 * (1 - Math.min(0.6, P.y / 300)), 0.3);
        g.save(); if (P.stun > 0) { g.translate(x, gy); g.rotate(-1.2); g.translate(-x, -gy); }
        const comp = P.y < 14 ? (14 - P.y) / 14 * 8 : 0, peg = y - 24 + comp;
        // the pogo: rubber tip, spring, foot pegs, shaft and handlebar
        g.fillStyle = '#222'; g.beginPath(); g.arc(x, y - 3, 4, 0, 7); g.fill();
        g.strokeStyle = '#555'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x, y - 10); g.stroke();
        g.strokeStyle = '#c0c0c8'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(x + (k % 2 ? 5 : -5), y - 10 - k * (peg - (y - 10)) / -6); g.stroke();
        g.strokeStyle = '#e8432a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, peg); g.lineTo(x, peg - 66); g.stroke();
        g.fillStyle = '#333'; g.fillRect(x - 13, peg - 2, 26, 5);
        hero(g, m, i, x - 2, peg - 30, 25, P.stun > 0 ? 'dizzy' : P.big && P.vy > 0 ? 'cheer' : 'determined', { look: { x: 1, y: 0 }, noIdle: true, hands: { n: { x: 0.25, y: -0.75, d: 0, o: false, m: true }, f: { x: 0.55, y: -0.75, d: 0, o: false, m: false } } });
        g.strokeStyle = '#222'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 12, peg - 64); g.lineTo(x + 12, peg - 64); g.stroke(); g.lineCap = 'butt';
        if (P.pb > 0) { g.globalAlpha = P.pb / 0.3; MGH.glow(g, x, gy, 50, 'rgba(255,230,100,0.8)'); g.globalAlpha = 1; }
        g.restore(); g.restore();
        MGH.text(g, `${(P.x / 40).toFixed(0)} m`, 1260, L.y0 + 26, 18, '#fff', 'right', 'bold');
        msgAt(g, T, i, x + 60, y - 70);
      }
      const left = Math.max(0, PDUR - (S.stageT || 0)); MGH.text(g, `⏱ ${left.toFixed(0)}`, 640, 118, 22, '#1a0f3a', 'center', 'bold');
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

  // ---------------------------------------------------------------- 6) RIVER VAULT: plant the pole near the bank, then push off at the top
  const EDGE = 520, VPX = 40, WID = [5, 6.5, 8];
  const vault = {
    name: 'River Vault', icon: '🌊', how: 'You run at the river with a long pole. Press A to PLANT the pole — the closer to the water\'s edge, the farther you fly (too late and you run into the river!). Then press A again as the pole stands STRAIGHT UP to push off for extra distance. The river gets wider each round. Three rounds; total distance of good jumps counts.',
    init(m, S, T) { T.r = 0; T.wait = 0; this.round(T); T.p.forEach(P => { P.tot = 0; }); },
    round(T) { const keep = T.p ? T.p.map(P => P.tot) : [0, 0, 0, 0]; T.p = [0, 1, 2, 3].map(i => ({ ph: 'run', x: 80, q: 0, px: 0, f: 0, push: 1, pushed: false, d: 0, land: 0, ok: false, tot: keep[i], bP: R.range(8, 55), bQ: R.range(-0.08, 0.08) })); T.wait = 0; },
    update(m, S, T, dt) {
      tickMsgs(T, dt);
      if (T.r >= 3) return;
      const W = WID[T.r] * VPX;
      T.p.forEach((P, i) => {
        if (P.ph === 'run') {
          P.x += 300 * dt;
          if (m.pressed(i, 'a')) { const dd = EDGE - P.x; P.q = clamp(1 - dd / 220, 0, 1); P.px = P.x; P.ph = 'vault'; P.f = 0; Sfx.tone(500, 0.06, 'triangle', 0.04); if (P.q > 0.9) say(T, i, 'GREAT PLANT!', '#7cf06a'); }
          else if (P.x > EDGE + 8) { P.ph = 'splash'; P.d = 0; P.land = 0; say(T, i, 'SPLASH!', '#8fe0ff'); Sfx.tone(180, 0.3, 'sine', 0.06, 60); MGH.burst(P.x, ln(i).y0 + 120, '#bfe8ff', 18); }
        } else if (P.ph === 'vault') {
          P.f += dt / 1.0;
          if (m.pressed(i, 'a') && !P.pushed) { P.pushed = true; const e = Math.abs(P.f - 0.5); P.push = e < 0.06 ? 1.3 : e < 0.14 ? 1.15 : 0.95; say(T, i, P.push > 1.2 ? 'PERFECT PUSH!' : P.push > 1 ? 'good push' : 'mistimed', P.push > 1.2 ? '#ffe680' : P.push > 1 ? '#9fffa0' : '#ffb13d'); }
          if (P.f >= 1) { P.d = (2.6 + 5.4 * P.q) * (P.pushed ? P.push : 0.9); P.land = P.px + P.d * VPX; P.ok = P.land >= EDGE + W + 10; P.ph = 'fly'; P.ft = 0; const tp = this.tip(P); P.fx0 = tp.x; P.fy0 = tp.y; }
        } else if (P.ph === 'fly') {
          P.ft += dt / 0.55;
          if (P.ft >= 1) { P.ph = P.ok ? 'landed' : 'splash'; if (P.ok) { P.tot += P.d; say(T, i, `${P.d.toFixed(1)} m!`, '#7cf06a'); Sfx.ok(); } else { say(T, i, 'SPLASH!', '#8fe0ff'); Sfx.tone(180, 0.3, 'sine', 0.06, 60); MGH.burst(P.land, ln(i).y0 + 120, '#bfe8ff', 18); } }
        }
      });
      if (T.p.every(P => P.ph === 'landed' || P.ph === 'splash')) { T.wait += dt; if (T.wait > 1.6) { T.r++; if (T.r < 3) this.round(T); } }
    },
    tip(P) { const ang = -Math.PI * 0.85 + Math.min(1, P.f) * Math.PI * 0.7, bx = Math.min(P.px + 30, EDGE - 4); return { bx, x: bx + Math.cos(ang) * 84, y: Math.sin(ang) * 74 }; },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i]; v.a = false;
      if (P.ph === 'run' && EDGE - P.x < P.bP) v.a = true;
      if (P.ph === 'vault' && !P.pushed && P.f >= 0.47 + P.bQ) v.a = true;
    },
    done(m, S, T) { return T.r >= 3; },
    result(m, S, T) { return T.p.map(P => P.tot); },
    fmt: v => `${v.toFixed(1)} m`,
    draw(m, S, T, g) {
      fair(g, m.t);
      const W = WID[Math.min(2, T.r)] * VPX;
      MGH.text(g, `Round ${Math.min(3, T.r + 1)}/3 — river ${WID[Math.min(2, T.r)]} m wide`, 640, 120, 18, '#1a0f3a', 'center', 'bold');
      for (let i = 0; i < 4; i++) {
        const P = T.p[i], L = ln(i), gy = L.y0 + 118;
        grassLane(g, i, m);
        // the river
        g.fillStyle = MGH.grad(g, gy - 6, L.y1, ['#5ab8f0', '#2a78c0']); g.fillRect(EDGE, gy - 4, W, L.y1 - gy + 4);
        for (let k = 0; k < 3; k++) { g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2; g.beginPath(); for (let x = EDGE; x <= EDGE + W; x += 10) g.lineTo(x, gy + 6 + k * 8 + Math.sin(x * 0.05 + m.t * 3 + k) * 2); g.stroke(); }
        g.fillStyle = '#8a6a3a'; g.fillRect(EDGE - 6, gy - 4, 6, 30); g.fillRect(EDGE + W, gy - 4, 6, 30);
        let hx = P.x, hy = gy - 30, pole = null;
        if (P.ph === 'vault') {
          // the pole swings from behind to in front; the hero rides its top
          const tp = this.tip(P);
          pole = [tp.bx, gy, tp.x, gy + tp.y]; hx = tp.x; hy = gy + tp.y - 10;
        } else if (P.ph === 'fly') {
          const k = P.ft, ex = P.land, ey = P.ok ? gy - 30 : gy + 12;
          hx = P.fx0 + (ex - P.fx0) * k; hy = (gy + P.fy0 - 10) + (ey - (gy + P.fy0 - 10)) * k - Math.sin(k * Math.PI) * 26;
          const tp = this.tip({ px: P.px, f: 1 }); pole = [tp.bx, gy, tp.bx + (tp.x - tp.bx) * (1 - k * 0.3), gy + tp.y * (1 - k * 0.6)];
        } else if (P.ph === 'landed') { hx = P.land; hy = gy - 30; }
        else if (P.ph === 'splash') { hx = P.land || P.x; hy = gy + 12; }
        if (pole) { g.strokeStyle = '#d8c070'; g.lineWidth = 4; g.beginPath(); g.moveTo(pole[0], pole[1]); g.lineTo(pole[2], pole[3]); g.stroke(); }
        else if (P.ph === 'run') { g.strokeStyle = '#d8c070'; g.lineWidth = 4; g.beginPath(); g.moveTo(hx - 50, hy - 4); g.lineTo(hx + 80, hy + 6); g.stroke(); }
        if (P.ph !== 'splash') MGH.shadow(g, hx, gy, 20, 0.25);
        hero(g, m, i, hx, hy, 26, P.ph === 'splash' ? 'dizzy' : P.ph === 'landed' ? 'cheer' : 'determined', { look: { x: 1, y: 0 }, walk: P.ph === 'run' ? 1 : 0, noIdle: true });
        if (P.ph === 'splash') { g.fillStyle = 'rgba(80,170,230,0.85)'; g.fillRect(hx - 30, gy + 14, 60, 20); }
        if (P.ph === 'vault' && !P.pushed) { const bxm = 1100, w = 120; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(bxm - 2, L.y0 + 50, w + 4, 14); g.fillStyle = 'rgba(255,230,100,0.8)'; g.fillRect(bxm + w * 0.44, L.y0 + 52, w * 0.12, 10); g.fillStyle = '#fff'; g.fillRect(bxm + w * P.f - 2, L.y0 + 48, 4, 18); MGH.text(g, 'push off!', bxm + w / 2, L.y0 + 44, 12, '#fff', 'center', 'bold'); }
        MGH.text(g, `total ${P.tot.toFixed(1)} m`, 1260, L.y0 + 24, 15, '#fff', 'right', 'bold');
        msgAt(g, T, i, Math.min(1100, hx), hy - 50);
      }
    },
  };

  MGM.def({ id: 'sillyfair', name: 'Silly Sports Fair', how: 'A goofy county-fair sports day — six silly events, one after another.', stages: [sack, boot, pogo, plank, pizza, vault] });
})();
