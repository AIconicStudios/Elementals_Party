'use strict';
// Batch 10:
//  • SHADOW RUN (duel) — a 2D stealth race: sneak past guards, cameras and lasers to the exit first.
//  • PRANK HOUSE (4 players) — sneak around a grumpy neighbour's house setting up pranks before he catches you.
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };

  // ====================================================================== SHADOW RUN
  const SFY = 300, SPIPE = 118, SLEN = 4800;
  const SDEF = {
    crates: [[300, 60, 56], [2600, 60, 56], [3460, 70, 56]],
    vents: [[1700, 1830], [4330, 4460]],
    lasers: [[1150, 0], [2760, 1.1], [3700, 0.5]],
    pipes: [[1960, 2440], [3860, 4250]],
    cams: [[1500, 0], [3580, 1.6]],
    guards: [[640, 980, 0], [2000, 2420, 1], [2900, 3150, 0], [3180, 3420, 1], [3880, 4260, 0]],
    lamps: [[810, 0], [2210, 1], [3160, 2], [4070, 3]], // x, zone
    zones: [[600, 1020], [1960, 2460], [2880, 3440], [3860, 4300]],
    boxes: [[540, 0], [1900, 1], [2840, 2], [3800, 3]], // fuse boxes: x, zone
    cps: [60, 560, 1080, 1300, 1880, 2560, 2820, 3500, 3780, 4480],
  };
  const LCYCLE = 2.8, LON = 1.5;
  const laserOn = (L, t) => ((t + L[1]) % LCYCLE) < LON;
  const camAng = (C, t) => Math.PI / 2 + Math.sin(t * 0.9 + C[1]) * 0.75;
  const zoneOf = x => SDEF.zones.findIndex(([a, b]) => x >= a && x <= b);
  const crateTop = x => { const c = SDEF.crates.find(([cx, w]) => x > cx - w / 2 - 8 && x < cx + w / 2 + 8); return c ? SFY - c[2] : SFY; };

  MG.def({
    id: 'shadowrun', name: 'Shadow Run', type: 'Duel', mode: 'duel', controls: 'Move · DOWN sneak · A jump / grab pipes · B takedown / switch', dur: 0,
    rows: [['stick', 'Walk · hold DOWN to crouch and sneak (slow, quiet, fits through vents)'], ['a', 'Jump onto crates · jump under a pipe to hang from it'], ['b', 'Knock out a guard from BEHIND · flip a fuse box to kill the lights']],
    how: 'A stealth race: both of you sneak through the same building — first to the exit door wins. Guards see what\'s in their light cone: crouch in the DARK and they can\'t see you (flip a fuse box with B to kill a room\'s lights). Sneak up BEHIND a guard and press B to knock him out. Hang from ceiling pipes (jump with A) to cross above guards. Cameras see everything in their red cone, and lasers blink on and off — wait for the gap. Get spotted and you\'re sent back to the last checkpoint.',
    wins: 'First to reach the exit.',
    init(m, S) { S.on = DU.pair(m); S.t = 0; S.done = 0; S.p = S.on.map(() => this.fresh()); },
    fresh() { return { x: 60, y: SFY, vy: 0, on: true, crouch: false, hang: false, face: 1, alert: 0, cp: 60, stun: 0, best: 60, fin: 0, run: 0, seenBy: null,
      guards: SDEF.guards.map(([a, b, ph]) => ({ x: a + (b - a) * (ph ? 0.75 : 0.25), dir: ph ? -1 : 1, a, b, wait: 0, ko: false })), dark: SDEF.zones.map(() => 0) }; },
    // how fast a spot fills the alert meter for this player (0 = unseen)
    vis(P, x, y, crouch, hang, t) {
      let v = 0; const cy = hang ? SPIPE + 40 : y - (crouch ? 14 : 32);
      P.guards.forEach(G => { if (G.ko || hang) return; const dx = x - G.x; if (dx * G.dir <= 0 || Math.abs(dx) > 250) return; if (Math.abs(cy - (SFY - 50)) > Math.abs(dx) * 0.38 + 26) return;
        const z = zoneOf(x), lit = z < 0 || P.dark[z] <= 0; v = Math.max(v, lit ? (crouch ? 1.1 : 2.3) : (crouch ? 0 : 0.7)); });
      SDEF.cams.forEach(C => { const an = camAng(C, t), dx = x - C[0], dy = cy - 46, d = Math.hypot(dx, dy); if (d > 262) return; let da = Math.atan2(dy, dx) - an; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < 0.2) v = Math.max(v, 2.6); });
      return v;
    },
    update(m, S, dt) {
      S.t += dt; if (S.over) return;
      S.p.forEach((P, k) => {
        const i = S.on[k];
        P.dark = P.dark.map(d => Math.max(0, d - dt));
        P.guards.forEach(G => { if (G.ko) return; if (G.wait > 0) { G.wait -= dt; if (G.wait <= 0) G.dir *= -1; return; } G.x += G.dir * 55 * dt; if ((G.dir > 0 && G.x >= G.b) || (G.dir < 0 && G.x <= G.a)) { G.x = clamp(G.x, G.a, G.b); G.wait = 1.8; } });
        if (P.fin) return;
        if (P.stun > 0) { P.stun -= dt; return; }
        const a = m.axis(i);
        P.crouch = !P.hang && P.on && a.y > 0.5;
        // walking (vents need a crouch, crates block from the side)
        if (P.hang) { const pp = SDEF.pipes.find(([x0, x1]) => P.x >= x0 - 2 && P.x <= x1 + 2); const sx = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0; P.x += sx * 95 * dt; if (sx) P.face = sx; P.run += Math.abs(sx) * 95 * dt;
          if (!pp || P.x < pp[0] || P.x > pp[1] || m.pressed(i, 'a') || a.y > 0.6) { P.hang = false; P.on = false; P.vy = 0; P.y = SPIPE + 70; } }
        else { const sx = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0, sp = P.crouch ? 72 : 150; if (sx) P.face = sx;
          let nx = clamp(P.x + sx * sp * dt, 20, SLEN + 40);
          if (!P.crouch && SDEF.vents.some(([v0, v1]) => nx > v0 - 10 && nx < v1 + 10)) nx = P.x;
          const top = crateTop(nx); if (top < P.y - 4) nx = P.x;
          if (SDEF.lasers.some(L => laserOn(L, S.t) && Math.abs(nx - L[0]) < 10)) { this.caught(m, S, k, '⚡ LASER ALARM!'); return; }
          P.run += Math.abs(nx - P.x); P.x = nx;
          if (P.on && m.pressed(i, 'a')) { const pp = SDEF.pipes.find(([x0, x1]) => P.x > x0 && P.x < x1); if (pp) { P.hang = true; P.y = SPIPE + 70; if (!m.bot(i)) Sfx.tone(600, 0.05, 'triangle', 0.03); } else { P.vy = -520; P.on = false; if (!m.bot(i)) Sfx.tone(520, 0.05, 'triangle', 0.04, 300); } }
          if (!P.hang) { const py = P.y; P.vy += 1500 * dt; P.y += P.vy * dt; const gy = crateTop(P.x); if (P.y >= gy && py <= gy + 2) { P.y = gy; P.vy = 0; P.on = true; } else if (P.y < gy - 1) P.on = false; else if (P.y > gy) { P.y = gy; P.vy = 0; P.on = true; } } }
        // B: takedown from behind, or a fuse box
        if (m.pressed(i, 'b')) { const G = P.guards.find(G => !G.ko && Math.abs(G.x - P.x) < 50 && Math.sign(G.x - P.x) === P.face && G.dir === P.face && !P.hang);
          if (G) { G.ko = true; MGH.pop('TAKEDOWN!', 300, 40 + k * 340 + 80, m.players[i].color, 22); if (!m.bot(i)) Sfx.punch && Sfx.punch(); }
          else { const B = SDEF.boxes.find(([bx]) => Math.abs(bx - P.x) < 34); if (B && P.dark[B[1]] <= 0) { P.dark[B[1]] = 10; if (!m.bot(i)) Sfx.tone(160, 0.2, 'square', 0.04, 60); } } }
        // spotted?
        const v = this.vis(P, P.x, P.y, P.crouch, P.hang, S.t);
        P.alert = v > 0 ? P.alert + v * dt * 0.75 : Math.max(0, P.alert - dt * 0.6);
        if (P.alert >= 1) { this.caught(m, S, k, '❗ SPOTTED!'); return; }
        P.best = Math.max(P.best, P.x); SDEF.cps.forEach(c => { if (P.x >= c && c > P.cp) P.cp = c; });
        if (P.x >= SLEN) { S.done++; P.fin = S.done; Sfx.star(); MGH.pop('🚪 ESCAPED!', 640, 40 + k * 340 + 120, m.players[i].color, 34); if (!S.over) { S.over = true; setTimeout0(() => m.finish(this.score(m, S))); } }
      });
      if (S.t > 240 && !S.over) { S.over = true; m.finish(this.score(m, S)); }
    },
    caught(m, S, k, why) { const P = S.p[k], i = S.on[k]; MGH.pop(why, 640, 40 + k * 340 + 120, '#ff5a5a', 30); if (!m.bot(i)) Sfx.bad(); MGH.shake && MGH.shake(4);
      Object.assign(P, { x: P.cp, y: SFY, vy: 0, on: true, hang: false, crouch: false, alert: 0, stun: 1.1 }); },
    bot(m, S, i) {
      const v = m.vin[i]; v.a = false; v.b = false; v.ax = 0; v.ay = 0; const k = S.on.indexOf(i); if (k < 0) return; const P = S.p[k]; if (P.fin || P.stun > 0) return;
      const t = S.t, ahead = 22;
      // human-ish hesitation: each bot pauses now and then for a different moment
      P.hes = (P.hes || 0) - 1 / 60; if (P.hes > 0) { v.ay = P.crouch ? 1 : 0; return; } if (P.on && Math.random() < 0.004 + k * 0.002) { P.hes = 0.3 + Math.random() * 0.6; return; }
      if (P.hang) { const pp = SDEF.pipes.find(([x0, x1]) => P.x >= x0 - 2 && P.x <= x1 + 2);
        if (pp && P.x < pp[1] - 12) { v.ax = 1; return; }
        if (this.vis(P, P.x + 10, SFY, true, false, t) > 0) return; v.ay = 1; return; }
      // takedown or lights
      const G = P.guards.find(G => !G.ko && G.x - P.x > 0 && G.x - P.x < 46 && G.dir === 1); if (G) { v.b = !m.prev[i].b; return; }
      const B = SDEF.boxes.find(([bx, z]) => Math.abs(bx - P.x) < 30 && P.dark[z] <= 0 && P.guards.some(G2 => !G2.ko && zoneOf(G2.x) === z)); if (B) { v.b = !m.prev[i].b; return; }
      const crouchNeed = SDEF.vents.some(([a, b]) => P.x + ahead > a - 12 && P.x < b + 12);
      const pipeHere = SDEF.pipes.find(([x0, x1]) => P.x > x0 + 4 && P.x < x0 + 40);
      if (pipeHere && P.on && P.guards.some(G2 => !G2.ko && G2.x > pipeHere[0] && G2.x < pipeHere[1])) { v.a = !m.prev[i].a; return; }
      // lasers: wait for the gap (and enough of it to get through)
      const L = SDEF.lasers.find(L => L[0] - P.x > 0 && L[0] - P.x < 40); if (L) { const ph = (t + L[1]) % LCYCLE; if (ph < LON + 0.05 || ph > LCYCLE - 0.45) return; }
      const crate = SDEF.crates.find(([cx, w]) => cx - w / 2 - P.x > 0 && cx - w / 2 - P.x < 26 && P.y >= SFY - 2); if (crate && P.on) { v.a = !m.prev[i].a; v.ax = 1; return; }
      const crouch = crouchNeed || this.vis(P, P.x + ahead, P.y, false, false, t) > 0;
      const nextVis = this.vis(P, P.x + ahead, P.y, crouch, false, t + 0.3), hereVis = this.vis(P, P.x, P.y, crouch, false, t + 0.3);
      if (hereVis > 0) { v.ax = -1; v.ay = crouch ? 1 : 0; if (crouchNeed) v.ax = 0; return; }
      if (nextVis > 0) { v.ay = crouch ? 1 : 0; return; }
      v.ax = 1; v.ay = crouch ? 1 : 0;
    },
    score(m, S) { return [0, 1, 2, 3].map(i => { const k = S.on.indexOf(i); if (k < 0) return -1; const P = S.p[k]; return P.fin ? 100000 - P.fin * 1000 : Math.round(P.best); }); },
    fmt(s) { return s < 0 ? 'watching' : s >= 90000 ? '🚪 escaped' : `${Math.round(s / SLEN * 100)}%`; },
    hud(m, S, i) { const k = S.on.indexOf(i); if (k < 0) return '👀 watching'; const P = S.p[k]; return P.fin ? '🚪 escaped!' : `${Math.round(P.best / SLEN * 100)}%`; },
    draw(m, S, g) {
      const t = S.t;
      S.p.forEach((P, k) => { const i = S.on[k], y0 = 40 + k * 340, cam = clamp(P.x - 420, 0, SLEN + 160 - 1280), Y = y => y0 + y, col = m.players[i].color;
        g.save(); g.beginPath(); g.rect(0, y0, 1280, 340); g.clip(); g.translate(-cam, y0);
        // walls, floor
        g.fillStyle = '#1c2234'; g.fillRect(cam, 0, 1280, 340); g.fillStyle = '#232a40'; for (let x = Math.floor(cam / 160) * 160; x < cam + 1300; x += 160) { g.fillRect(x + 6, 50, 148, 230); }
        g.fillStyle = '#2c3450'; for (let x = Math.floor(cam / 160) * 160; x < cam + 1300; x += 160) g.fillRect(x, 50, 6, 250);
        g.fillStyle = '#12151f'; g.fillRect(cam, 0, 1280, 40); g.fillStyle = '#3a4258'; g.fillRect(cam, 36, 1280, 6);
        g.fillStyle = '#3a3f50'; g.fillRect(cam, SFY, 1280, 40); g.fillStyle = '#4a5064'; for (let x = Math.floor(cam / 60) * 60; x < cam + 1300; x += 60) g.fillRect(x, SFY, 58, 4);
        // zones: darkness or lamp light
        SDEF.zones.forEach(([a, b], z) => { if (b < cam || a > cam + 1280) return; if (P.dark[z] > 0) { g.fillStyle = 'rgba(0,0,10,0.62)'; g.fillRect(a, 40, b - a, SFY - 40); MGH.text(g, `💡 off ${Math.ceil(P.dark[z])}`, (a + b) / 2, 70, 13, '#8a9ad8', 'center', 'bold'); } });
        SDEF.lamps.forEach(([x, z]) => { if (x < cam - 200 || x > cam + 1480) return; const on = P.dark[z] <= 0; g.fillStyle = '#5a5a6a'; g.fillRect(x - 3, 40, 6, 14); g.fillStyle = on ? '#ffe680' : '#444'; g.beginPath(); g.arc(x, 58, 8, 0, Math.PI); g.fill();
          if (on) { const gr = g.createLinearGradient(0, 58, 0, SFY); gr.addColorStop(0, 'rgba(255,240,170,0.28)'); gr.addColorStop(1, 'rgba(255,240,170,0.04)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 10, 60); g.lineTo(x + 10, 60); g.lineTo(x + 170, SFY); g.lineTo(x - 170, SFY); g.closePath(); g.fill(); } });
        SDEF.boxes.forEach(([x, z]) => { g.fillStyle = '#5a6a5a'; g.fillRect(x - 12, 180, 24, 32); g.fillStyle = P.dark[z] > 0 ? '#ff4a4a' : '#4aff6a'; g.fillRect(x - 4, 186, 8, 8); g.fillStyle = '#2a2a2a'; g.fillRect(x - 2, 198, 4, 10); MGH.text(g, '⚡', x, 176, 12, '#ffe680', 'center', 'bold'); });
        SDEF.pipes.forEach(([x0, x1]) => { g.fillStyle = '#6a7a8a'; g.fillRect(x0, SPIPE - 7, x1 - x0, 14); g.fillStyle = '#8a9aaa'; g.fillRect(x0, SPIPE - 7, x1 - x0, 4); g.fillStyle = '#4a5a6a'; for (let x = x0; x <= x1; x += 120) { g.fillRect(x - 3, 40, 6, SPIPE - 40); g.fillRect(x - 8, SPIPE - 9, 16, 18); } });
        SDEF.vents.forEach(([a, b]) => { g.fillStyle = '#4a5260'; g.fillRect(a, 40, b - a, SFY - 46 - 40); g.fillStyle = '#5a6272'; for (let y = 60; y < SFY - 50; y += 18) g.fillRect(a + 6, y, b - a - 12, 6); g.fillStyle = '#2a2f3a'; g.fillRect(a, SFY - 48, b - a, 6); });
        SDEF.crates.forEach(([cx, w, h]) => { g.fillStyle = '#8a6a3a'; g.fillRect(cx - w / 2, SFY - h, w, h); g.strokeStyle = '#5a4020'; g.lineWidth = 3; g.strokeRect(cx - w / 2 + 2, SFY - h + 2, w - 4, h - 4); g.beginPath(); g.moveTo(cx - w / 2 + 4, SFY - h + 4); g.lineTo(cx + w / 2 - 4, SFY - 4); g.stroke(); });
        SDEF.lasers.forEach(L => { const x = L[0], on = laserOn(L, t); g.fillStyle = '#5a5a6a'; g.fillRect(x - 8, 40, 16, 10); g.fillRect(x - 8, SFY - 10, 16, 10); if (on) { g.save(); g.shadowColor = '#ff2a2a'; g.shadowBlur = 14; g.strokeStyle = '#ff3a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 50); g.lineTo(x, SFY - 10); g.stroke(); g.restore(); } else { g.strokeStyle = 'rgba(255,80,80,0.25)'; g.setLineDash([4, 8]); g.lineWidth = 1; g.beginPath(); g.moveTo(x, 50); g.lineTo(x, SFY - 10); g.stroke(); g.setLineDash([]); } });
        SDEF.cams.forEach(C => { const an = camAng(C, t), x = C[0]; g.fillStyle = 'rgba(255,60,60,0.16)'; g.beginPath(); g.moveTo(x, 46); g.arc(x, 46, 262, an - 0.2, an + 0.2); g.closePath(); g.fill(); g.save(); g.translate(x, 46); g.rotate(an); g.fillStyle = '#7a7a8a'; g.fillRect(-6, -9, 26, 18); g.fillStyle = '#ff3a3a'; g.beginPath(); g.arc(20, 0, 4, 0, 7); g.fill(); g.restore(); g.fillStyle = '#4a4a5a'; g.fillRect(x - 3, 36, 6, 10); });
        // exit door + checkpoints
        g.fillStyle = '#2a6a3a'; g.fillRect(SLEN, SFY - 110, 70, 110); g.fillStyle = '#4aff8a'; g.fillRect(SLEN + 8, SFY - 130, 54, 16); MGH.text(g, 'EXIT', SLEN + 35, SFY - 118, 13, '#0a2a10', 'center', 'bold');
        SDEF.cps.forEach(c => { if (c < 100) return; g.fillStyle = P.cp >= c ? '#4aff8a' : '#5a6a7a'; g.fillRect(c - 2, SFY - 18, 4, 18); g.beginPath(); g.arc(c, SFY - 20, 4, 0, 7); g.fill(); });
        // guards with flashlight cones
        P.guards.forEach(G => { const x = G.x, z = zoneOf(x), lit = z < 0 || P.dark[z] <= 0, GR = 17.5, hx = x + G.dir * 22, hy = SFY - 31;
          if (!G.ko) { const cg = g.createLinearGradient(hx, 0, x + G.dir * 250, 0); cg.addColorStop(0, lit ? 'rgba(255,250,200,0.32)' : 'rgba(180,200,255,0.14)'); cg.addColorStop(1, 'rgba(255,250,200,0.02)');
            g.fillStyle = cg; g.beginPath(); g.moveTo(hx + G.dir * 10, hy); g.lineTo(x + G.dir * 250, SFY - 50 - 250 * 0.38 - 26); g.lineTo(x + G.dir * 250, SFY + 0); g.closePath(); g.fill(); }
          if (G.ko) { g.save(); g.translate(x, SFY - GR * 0.7); g.rotate(-Math.PI / 2 * G.dir); Char.npc(g, 0, 0, GR, 'security', { mood: 'dizzy', t, noShadow: true, look: { x: G.dir, y: 0 } }); g.restore(); }
          else Char.npc(g, x, SFY - GR * 1.15, GR, 'security', { mood: G.wait > 0 ? 'neutral' : 'determined', t: t + x * 0.01, walk: G.wait > 0 ? 0 : 1, look: { x: G.dir, y: 0 },
            hands: { n: { x: -1.3, y: -0.55, d: 180, o: false, m: false }, f: { x: 0.8, y: 0.2, d: 80, o: false, m: false } },
            hold: (q, h) => { q.fillStyle = '#3a3e48'; q.beginPath(); q.roundRect(-h * 0.7, -h * 0.16, h * 0.9, h * 0.32, h * 0.08); q.fill(); q.fillStyle = '#5a5e6a'; q.beginPath(); q.roundRect(-h * 0.95, -h * 0.24, h * 0.34, h * 0.48, h * 0.08); q.fill(); q.fillStyle = '#fff8c0'; q.beginPath(); q.ellipse(-h * 0.97, 0, h * 0.06, h * 0.2, 0, 0, 7); q.fill(); } });
          if (G.ko) MGH.text(g, 'z z', x - G.dir * 30, SFY - 30 - Math.sin(t * 3) * 4, 14, '#aab', 'center', 'bold');
          else if (G.wait > 0) MGH.text(g, '…', x, SFY - 62, 16, '#fff', 'center', 'bold'); });
        // the player
        const px = P.x, flick = P.stun > 0 && Math.sin(t * 30) > 0;
        if (!flick) { if (P.hang) { hero(g, m, i, px, SPIPE + 70, 17, 'nervous', { look: { x: P.face, y: -0.5 }, noShadow: true, hands: { n: { x: -0.3, y: -2.2, d: -90, o: false, m: true }, f: { x: 0.3, y: -2.2, d: -90, o: false, m: false } } }); }
          else if (P.crouch) { const sw = Math.sin(P.run / 30 * 9) * (Math.abs(m.axis(i).x) > 0.3 ? 0.18 : 0); hero(g, m, i, px, P.y + 3, 15, 'determined', { look: { x: P.face, y: 0.3 }, noShadow: true, t: P.run / 30, hands: { n: { x: -1.15, y: 0.35 + sw * 0.3, d: 150, o: false, m: false }, f: { x: -0.6, y: 0.4, d: 140, o: false, m: false } }, feet: [{ x: -0.5 + sw, lift: 0, tip: 0 }, { x: 0.55 - sw, lift: 0, tip: 0 }] }); }
          else hero(g, m, i, px, P.y, 17, P.alert > 0.4 ? 'scared' : 'determined', { look: { x: P.face, y: 0 }, noShadow: true, walk: Math.abs(m.axis(i).x) > 0.3 ? 1 : 0, t: P.run / 40 }); }
        if (P.alert > 0.02) { const ay = (P.hang ? SPIPE + 70 : P.y) - (P.crouch ? 52 : 86); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(px - 22, ay, 44, 7); g.fillStyle = P.alert > 0.6 ? '#ff3a3a' : '#ffb030'; g.fillRect(px - 22, ay, 44 * Math.min(1, P.alert), 7); MGH.text(g, '!', px, ay - 4, 16, P.alert > 0.6 ? '#ff3a3a' : '#ffb030', 'center', 'bold'); }
        g.restore();
        MGH.text(g, `${m.players[i].name}${P.fin ? '  🚪 ESCAPED!' : ''}`, 14, y0 + 24, 18, col, 'left', 'bold');
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(1060, y0 + 12, 200, 8); g.fillStyle = col; g.fillRect(1060, y0 + 12, 200 * Math.min(1, P.best / SLEN), 8);
        g.fillStyle = '#000'; g.fillRect(0, y0 + 338, 1280, 4); });
    },
  });
  function setTimeout0(fn) { fn(); }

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
    id: 'prankhouse', name: 'Prank House', type: 'Stealth', controls: 'Walk · UP/DOWN stairs · A grab / set prank · B hide / shove', dur: 100,
    rows: [['stick', 'Walk · UP / DOWN at the stairs'], ['a', 'Grab an item · HOLD at a prank spot to set the prank'], ['b', 'Hide (at a plant, closet or box) · shove a rival so they drop their item']],
    how: 'Sneak around your grumpy neighbour\'s house! Grab a prank item (A) and carry it to the spot it belongs to — the spot shows the item it needs — then HOLD A to set the prank (+1). When the neighbour next uses that spot, the prank goes off: +3 for whoever set it! But if he SEES you in the same room, he chases you — get caught and you\'re thrown out into the yard (−1). Hide behind plants, closets and boxes with B, or shove a rival with B to make them drop their item. Most points wins.',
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
      if (N.react > 0) { N.react -= dt; if (N.react <= 0) this.pickGoal(S); }
      else if (N.chase >= 0) { const P = S.p[N.chase];
        if (this.canSee(S, P) || (P.f === N.f && Math.abs(P.x - N.x) < 260 && !P.hide && P.out <= 0)) N.chaseT = 2; else N.chaseT -= dt;
        if (N.chaseT <= 0 || P.out > 0) { N.chase = -1; N.say = ''; }
        else { this.stepTo(N, P.f, P.x, 175, dt, 0.55); if (!N.climb && !P.climb && N.f === P.f && Math.abs(N.x - P.x) < 26) this.throwOut(m, S, N.chase); } }
      else if (N.goal) { const G = N.goal; if (this.stepTo(N, G.f, G.x, 95, dt)) { N.task += dt; N.face = N.face || 1;
          if (N.task > 0.5 && S.set[G.id] !== undefined) { const who = S.set[G.id]; delete S.set[G.id]; S.p[who].pts += 3; N.react = 2.6; N.rage++; N.said = G.react; N.saidT = 2.4; S.fx.push({ k: 'boom', x: N.x, f: N.f, t: 0, c: m.players[who].color, txt: '+3' }); MGH.shake && MGH.shake(5); Sfx.boom(); }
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
        // B: hide or shove
        if (m.pressed(i, 'b') && P.cd <= 0) { const H = HIDES.find(h => h.f === P.f && Math.abs(h.x - P.x) < 30 && !S.p.some(Q => Q !== P && Q.hide && Q.f === h.f && Math.abs(Q.x - h.x) < 30));
          if (H) { P.hide = true; P.x = H.x; P.setT = 0; }
          else { const Q = S.p.find((Q, j) => j !== i && Q.f === P.f && !Q.climb && !Q.hide && Q.out <= 0 && Math.abs(Q.x - P.x) < 46); P.cd = 1.2;
            if (Q) { Q.stun = 0.9; Q.setT = 0; if (Q.item) { this.dropItem(S, Q); } MGH.burst(Q.x, FLOORS[Q.f] - 40, ['#fff', m.players[i].color], 8); if (!m.bot(i)) Sfx.punch && Sfx.punch(); } } }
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
      // shove a rival carrying something, now and then
      const Q = S.p.find((Q, j) => j !== i && Q.item && Q.f === P.f && !Q.hide && Math.abs(Q.x - P.x) < 40); if (Q && P.cd <= 0 && Math.random() < 0.05) { v.b = true; return; }
      if (P.f !== tf) { const up = tf > P.f, S0 = STAIRS.find(s => s.f === (up ? P.f : P.f - 1)), sx = up ? S0.x : this.stairTopX(S0);
        if (Math.abs(P.x - sx) > 12) { v.ax = Math.sign(sx - P.x); return; } v.ay = up ? -1 : 1; return; }
      if (Math.abs(P.x - tx) > 14) { v.ax = Math.sign(tx - P.x); return; }
      if (act === 'set') { if (sameRoom(P.f, P.x)) return; v.a = true; return; }
      if (act === 'grab') v.a = !m.prev[i].a;
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { const P = S.p[i]; return `⭐ ${P.pts}${P.item ? ' ' + ITEMS[P.item] : ''}`; },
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
        const NR = 19.5, walking = N.climb || N.wait <= 0 && N.task <= 0, blue = N.react > 0 && N.said && N.said.includes('BLUE');
        Char.npc(g, x + sh, y - NR * 1.15, NR, 'grump', { mood: N.react > 0 ? (blue ? 'sad' : 'shock') : ang ? 'angry' : 'grim', t: t * (ang ? 1.6 : 1), walk: walking ? 1 : 0, look: { x: N.face, y: 0 },
          hands: ang ? { n: { x: -1.35, y: -0.9 + Math.sin(t * 16) * 0.2, d: 175, o: false, m: false }, f: { x: 0.9, y: -0.6 - Math.sin(t * 16) * 0.2, d: 170, o: false, m: false } } : undefined });
        if (blue) { g.fillStyle = 'rgba(60,120,230,0.55)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + Math.sin(k * 2.1) * 18, y - 62 + Math.cos(k * 1.7) * 14, 7 + (k % 3) * 2, 0, 7); g.fill(); } }
        y += 82;
        if (N.saidT > 0 && N.said) { g.font = 'bold 16px Arial'; const w = g.measureText(N.said).width + 20; g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - 168, w, 28, 10) : g.rect(x - w / 2, y - 168, w, 28); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 2; g.stroke(); MGH.text(g, N.said, x, y - 148, 16, ang ? '#c82020' : '#333', 'center', 'bold'); }
        else if (N.goal && N.task > 0 && N.react <= 0 && N.chase < 0) MGH.text(g, `…${N.goal.act}`, x, y - 140, 13, '#555', 'center', 'bold'); }
      S.fx.forEach(f => { const y = FLOORS[f.f] - 130 - f.t * 40; g.globalAlpha = Math.max(0, 1 - f.t / 1.4); MGH.text(g, f.txt, f.x, y, 26, f.c, 'center', 'bold'); if (f.k === 'boom') MGH.text(g, '💥', f.x + 30, y + 10, 30, '#fff', 'center'); g.globalAlpha = 1; });
    },
  });
})();
