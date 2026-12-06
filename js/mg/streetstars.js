'use strict';
// ===================================================================== BLOCK PARTY BRAWL (8-bit street-sports marathon)
// A scrappy neighbourhood sports day drawn in chunky 8-bit pixels. You can throw punches in every event.
//  1) Rooftop Dash    — race across the rooftops: jump the gaps and crates, punch rivals over.
//  2) Hammer Spin     — hold A to spin the hammer up, press B to let go as it passes the green mark.
//  3) Canal Swim      — steady A/B strokes (keep the beat, don't mash) — two lengths of the canal.
//  4) Rooftop Rumble  — a free-for-all on one roof: punch rivals off the edge for knockouts.
(() => {
  const SC = 4, G = 1700, RUN = 300, JUMP = -650, HW = 11, HH = 54;
  // ---------------------------------------------------------------- pixel sprites (12 wide, facing right)
  // c = player colour, p = pants, s = skin, k = black/hair, w = white
  const HEAD = ['....kkkkk...', '...kkkkkkk..', '...ccccccc..', '...sssksks..', '...sssssss..', '....ssss....'];
  const SPR = {
    stand: HEAD.concat(['...cccccc...', '..scccccccs.', '..scccccccs.', '...cccccc...', '...pppppp...', '...pp..pp...', '...pp..pp...', '..kkk..kkk..']),
    run1: HEAD.concat(['...cccccc...', '.sccccccc...', '.s.cccccccs.', '...cccccc.s.', '...pppppp...', '..pp....pp..', '.pp......pp.', 'kk.......kk.']),
    run2: HEAD.concat(['...cccccc...', '...cccccc...', '..scccccs...', '..scccccs...', '...ppppp....', '....pp.pp...', '....pp.pp...', '...kkk.kkk..']),
    jump: ['.s..kkkkk.s.', '.s.kkkkkkks.', '.sscccccccs.', '...sssksks..', '...sssssss..', '....ssss....', '...cccccc...', '...cccccc...', '...cccccc...', '...cccccc...', '..pppppppp..', '.pp......pp.', '.pp.......kk', 'kk..........'],
    punch: HEAD.concat(['...cccccc...', '..sccccccsss', '..scccccc.ss', '...cccccc...', '...pppppp...', '..pp...pp...', '.pp.....pp..', 'kk......kk..']),
    kick: HEAD.concat(['...cccccc...', '..scccccccs.', '..scccccccs.', '...cccccc...', '...pppppppkk', '...pp...ppkk', '...pp.......', '..kkk.......']),
    down: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '..kk.........k..', 'kkkkcccccccsssk.', 'pppcccccccsskskk', 'pppcccccccssssk.', 'kk..s....s......'],
    swimA: ['....................', '.............kkkk...', '............kkkkkk..', 'ss..ccccccccssskss..', '.spppccccccccssssss.', 'ss.pp.cccccc.ss.....'],
    swimB: ['........ss..........', '........ss...kkkk...', '.........ss.kkkkkk..', 'ss..ccccccccssskss..', '.spppcccccccccsss...', 'ss.pp.cccccc.ss.....'],
  };
  const pal = (col) => ({ c: col, p: '#24306a', s: '#fcbc94', k: '#1a1010', w: '#fcfcfc' });
  const px = (g, rows, x, y, col, flip, sc = SC) => {
    const map = pal(col);
    for (let r = 0; r < rows.length; r++) { const row = rows[r], n = row.length; for (let c = 0; c < n; c++) { const ch = row[flip ? n - 1 - c : c]; if (ch === '.') continue; g.fillStyle = map[ch]; g.fillRect(x + c * sc, y + r * sc, sc, sc); } }
  };
  const ptxt = (g, s, x, y, size, col, align = 'center') => { g.font = `bold ${size}px monospace`; g.textAlign = align; g.fillStyle = '#000'; g.fillText(s, x + 2, y + 2); g.fillStyle = col; g.fillText(s, x, y); };
  // a fighter drawn with its feet at (x, y)
  const fighter = (g, m, P, i, t) => {
    if (P.inv > 0 && Math.sin(t * 40) > 0) return;
    const col = m.players[i].color;
    let k = 'stand';
    if (P.stun > 0) k = P.on ? 'down' : 'jump';
    else if (P.pT > 0) k = P.on ? 'punch' : 'kick';
    else if (!P.on) k = 'jump';
    else if (Math.abs(P.vx) > 40) k = Math.floor((P.run || 0) / 34) % 2 ? 'run1' : 'run2';
    const rows = SPR[k], w = rows[0].length * SC, h = rows.length * SC;
    px(g, rows, Math.round(P.x - w / 2), Math.round(P.y - h), col, P.face < 0);
    if (P.pT > 0) { const fx = P.x + P.face * 40, fy = P.y - (P.on ? 32 : 20); g.fillStyle = '#fcfcfc'; [[-6, -6], [6, -6], [-6, 6], [6, 6], [0, -9], [0, 9], [9, 0]].forEach(([a, b]) => g.fillRect(fx + a * P.face - 2, fy + b - 2, 4, 4)); }
    if (P.stun > 0 && P.on) for (let s = 0; s < 3; s++) { const a = t * 6 + s * 2.1; g.fillStyle = '#fce040'; g.fillRect(P.x + Math.cos(a) * 18 - 3, P.y - 50 + Math.sin(a) * 5, 6, 6); }
  };
  const nameTag = (g, m, P, i) => { ptxt(g, m.players[i].name.toUpperCase().slice(0, 8), P.x, P.y - 66, 13, m.players[i].color); };
  const body = (x, y) => ({ x, y, vx: 0, vy: 0, on: false, face: 1, stun: 0, pT: 0, cd: 0, inv: 0, run: 0 });
  const tap = (m, i, k) => { m.vin[i][k] = !m.prev[i][k]; };
  // ---------------------------------------------------------------- platform physics (solid boxes + one-way ledges)
  const overlap = (P, s) => P.x + HW > s.x && P.x - HW < s.x + s.w && P.y > s.y + 0.01 && P.y - HH < s.y + s.h;
  const move = (m, i, P, solids, plats, dt, ctl = true) => {
    P.cd -= dt; P.pT -= dt; P.inv -= dt;
    const a = m.axis(i), sx = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0, live = ctl && P.stun <= 0;
    if (P.stun > 0) P.stun -= dt;
    if (live) { if (sx) P.face = sx; const acc = P.on ? 3000 : 1400; if (sx) P.vx += clamp(sx * RUN - P.vx, -acc * dt, acc * dt); else if (P.on) P.vx *= Math.max(0, 1 - 14 * dt);
      if (P.on && m.pressed(i, 'a')) { P.vy = JUMP; P.on = false; if (!m.bot(i)) Sfx.tone(392, 0.07, 'square', 0.04, 500); }
      if (!P.on && !m.held(i, 'a') && P.vy < -260) P.vy += G * 0.9 * dt;
    } else if (P.on) P.vx *= Math.max(0, 1 - 6 * dt);
    P.vy = Math.min(1000, P.vy + G * dt);
    P.x += P.vx * dt; const near = solids.filter(s => s.x < P.x + 60 && s.x + s.w > P.x - 60);
    near.forEach(s => { if (overlap(P, s)) { if (P.vx > 0) P.x = s.x - HW; else if (P.vx < 0) P.x = s.x + s.w + HW; P.vx = 0; } });
    const py = P.y; P.y += P.vy * dt; const wasOn = P.on; P.on = false;
    near.forEach(s => { if (overlap(P, s)) { if (P.vy >= 0) { P.y = s.y; P.on = true; } else P.y = s.y + s.h + HH; P.vy = 0; } });
    if (P.vy >= 0 && plats) plats.forEach(p => { if (P.x > p.x && P.x < p.x + p.w && py <= p.y + 0.01 && P.y >= p.y && !(m.axis(i).y > 0.6 && live)) { P.y = p.y; P.vy = 0; P.on = true; } });
    if (P.on && !wasOn && !m.bot(i)) Sfx.tone(140, 0.04, 'square', 0.03);
    if (P.on) P.run += Math.abs(P.vx) * dt;
  };
  // B = punch (on the ground) or flying kick (in the air). Calls hit(O, j) for every rival struck.
  const punch = (m, i, P, list, hit) => {
    if (!m.pressed(i, 'b') || P.cd > 0 || P.stun > 0) return;
    P.pT = 0.2; P.cd = 0.42; let any = false;
    list.forEach((O, j) => { if (j === i || !O || O.out || O.stun > 0 || O.inv > 0) return; const dx = (O.x - P.x) * P.face, dy = O.y - P.y;
      if (dx > -8 && dx < (P.on ? 58 : 64) && Math.abs(dy) < (P.on ? 40 : 56)) { hit(O, j); any = true; } });
    if (!m.bot(i) || any) Sfx.tone(any ? 110 : 600, any ? 0.12 : 0.04, any ? 'square' : 'triangle', any ? 0.06 : 0.025, any ? -40 : 200);
  };
  // ---------------------------------------------------------------- shared 8-bit backdrops
  const city = () => GX.bake('bpb-city', (g) => {
    const bands = ['#200838', '#3c1058', '#6c1c64', '#a83c58', '#e0704c', '#f8b860'];
    bands.forEach((c, k) => { g.fillStyle = c; g.fillRect(0, 40 + k * 56, 1280, 56); });
    g.fillStyle = '#fcfcc0'; g.fillRect(980, 90, 48, 48); g.fillStyle = '#f8e080'; g.fillRect(988, 98, 12, 12);
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    [['#341c4c', 0.5, 260], ['#1c0c30', 0.85, 330]].forEach(([c, sc, base]) => { let x = -20;
      while (x < 1300) { const w = 60 + Math.floor(rnd() * 6) * 16, h = 120 + Math.floor(rnd() * 10) * 24 * sc; g.fillStyle = c; g.fillRect(x, base + 260 - h, w, h + 300);
        for (let wy = base + 260 - h + 16; wy < 700; wy += 24) for (let wx = x + 10; wx < x + w - 14; wx += 18) if (rnd() < 0.35) { g.fillStyle = rnd() < 0.8 ? '#f8d878' : '#78d8f8'; g.fillRect(wx, wy, 8, 10); }
        if (rnd() < 0.4) { g.fillStyle = c; g.fillRect(x + w / 2 - 2, base + 260 - h - 30, 4, 30); g.fillStyle = '#f83800'; g.fillRect(x + w / 2 - 3, base + 260 - h - 34, 6, 6); }
        x += w + 4; } });
  });
  // ================================================================ EVENT 1 — ROOFTOP DASH
  const LEN = 6400;
  const dash = {
    name: 'Rooftop Dash', icon: '🏃',
    how: 'Race across the rooftops to the flag! Move with the stick, A jumps (hold for higher), B punches — knock rivals flat as you pass. Jump the gaps and crates; fall and you lose time. Don\'t fall behind the left edge of the screen!',
    init(m, S, T) {
      T.solids = []; T.roofs = []; let x = -300, top = 600;
      while (x < LEN + 900) {
        const w = x < 0 ? 1000 : x > LEN - 300 ? 1400 : 420 + Math.floor(Math.random() * 6) * 80;
        const r = { x, y: top, w, h: 720 - top + 300, roof: true }; T.solids.push(r); T.roofs.push(r);
        if (x > 400 && x < LEN - 300) { const n = Math.floor(w / 330); for (let k = 0; k < n; k++) { const cx = x + 110 + k * 300 + Math.random() * 90; if (cx < x + w - 110) T.solids.push({ x: cx, y: top - 36, w: 34, h: 36, crate: true }); } }
        x += w; const gap = x < 300 || x > LEN - 300 ? 0 : Math.random() < 0.7 ? 90 + Math.floor(Math.random() * 4) * 20 : 0; x += gap;
        top = clamp(top + R.pick([-80, -40, 0, 40, 80]), 500, 640);
      }
      T.P = [0, 1, 2, 3].map(i => Object.assign(body(60 + i * 40, 600), { fin: 0, falls: 0 }));
      T.cam = 0; T.order = 0;
    },
    update(m, S, T, dt, t) {
      const lead = Math.max(...T.P.map(P => P.x));
      T.cam = clamp(Math.max(T.cam, lead - 760), 0, LEN - 900);
      T.P.forEach((P, i) => {
        if (P.fin) { P.vx = 120; P.face = 1; P.x += P.vx * dt; P.run += 120 * dt; return; }
        if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) { const rx = T.cam + 140, rf = T.roofs.find(r => r.x + r.w > rx + 20) || T.roofs[0]; P.x = Math.max(rx, rf.x + 30); P.y = rf.y - 140; P.vx = P.vy = 0; P.inv = 1.2; } return; }
        move(m, i, P, T.solids, null, dt);
        punch(m, i, P, T.P, (O) => { O.stun = 0.75; O.vx = P.face * 200; O.vy = -260; O.on = false; });
        if (P.x < T.cam + 16) { P.x = T.cam + 16; if (P.vx < 0) P.vx = 0; }
        if (P.y > 820) { P.dead = 0.9; P.falls++; if (!m.bot(i)) Sfx.bad(); }
        if (P.x >= LEN) { P.fin = t; T.order++; if (!m.bot(i)) Sfx.coin(); }
      });
    },
    done(m, S, T, t) { const f = T.P.filter(P => P.fin); return f.length === 4 || t > 80 || (f.length && t > Math.min(...f.map(P => P.fin)) + 14); },
    result(m, S, T) { return T.P.map(P => P.fin ? 10000 - P.fin * 10 : P.x / 10); },
    fmt: v => v > 5000 ? `${((10000 - v) / 10).toFixed(1)} s` : `${Math.round(v / 5)} m`,
    bot(m, S, T, i, dt) {
      const P = T.P[i], v = m.vin[i]; v.a = v.b = false; v.ax = 1; v.ay = 0; if (P.fin || P.dead > 0 || P.stun > 0) return;
      P.bh = P.bh || R.range(0.82, 1); v.ax = P.bh;
      const roof = T.roofs.find(r => P.x >= r.x - 4 && P.x <= r.x + r.w + 4), nxt = T.roofs.find(r => r.x > P.x + 4);
      const block = T.solids.some(s => s.x > P.x && s.x - P.x < 54 && s.y < P.y - 6 && s.y > P.y - 140);
      const edge = roof && roof.x + roof.w - P.x < 46 && nxt && (nxt.x > roof.x + roof.w + 4 || nxt.y < P.y - 6);
      if (P.on && (block || edge) && Math.random() < 0.9) tap(m, i, 'a');
      if (!P.on && P.vy < 0) v.a = true;
      if (T.P.some((O, j) => j !== i && !O.fin && O.stun <= 0 && O.x - P.x > 0 && O.x - P.x < 50 && Math.abs(O.y - P.y) < 30) && Math.random() < 0.06) tap(m, i, 'b');
    },
    draw(m, S, T, g) {
      const t = S.stageT || 0, cam = T.cam || 0, bg = city(), off = -((cam * 0.25) % 1280);
      g.drawImage(bg, off, 0, 1280, 720); g.drawImage(bg, off + 1280, 0, 1280, 720);
      g.fillStyle = '#100818'; g.fillRect(0, 690, 1280, 30);
      g.save(); g.translate(-Math.round(cam), 0);
      T.solids.forEach(s => { if (s.x > cam + 1300 || s.x + s.w < cam - 20) return;
        if (s.roof) { g.fillStyle = '#7c2c1c'; g.fillRect(s.x, s.y, s.w, 760 - s.y); g.fillStyle = '#5c1c10';
          for (let yy = s.y + 16, row = 0; yy < 720; yy += 16, row++) { g.fillRect(s.x, yy, s.w, 3); for (let xx = s.x + (row % 2 ? 0 : 16); xx < s.x + s.w; xx += 32) g.fillRect(xx, yy - 13, 3, 13); }
          for (let wy = s.y + 46; wy < 700; wy += 70) for (let wx = s.x + 40; wx < s.x + s.w - 50; wx += 90) { g.fillStyle = '#1c1028'; g.fillRect(wx, wy, 36, 40); g.fillStyle = (wx + wy) % 3 ? '#f8d878' : '#3c2850'; g.fillRect(wx + 4, wy + 4, 28, 32); }
          g.fillStyle = '#bcbcbc'; g.fillRect(s.x - 4, s.y, s.w + 8, 10); g.fillStyle = '#7c7c7c'; g.fillRect(s.x - 4, s.y + 10, s.w + 8, 4); }
        else { g.fillStyle = '#ac7c00'; g.fillRect(s.x, s.y, s.w, s.h); g.fillStyle = '#503000'; g.fillRect(s.x, s.y, s.w, 4); g.fillRect(s.x, s.y + s.h - 4, s.w, 4); g.fillRect(s.x, s.y, 4, s.h); g.fillRect(s.x + s.w - 4, s.y, 4, s.h);
          for (let k = 0; k < 7; k++) { g.fillRect(s.x + 4 + k * 4, s.y + 4 + k * 4, 4, 4); g.fillRect(s.x + s.w - 8 - k * 4, s.y + 4 + k * 4, 4, 4); } } });
      // the finish flag
      const fr = T.roofs.find(r => r.x <= LEN && r.x + r.w > LEN) || { y: 600 };
      g.fillStyle = '#fcfcfc'; g.fillRect(LEN - 3, fr.y - 200, 6, 200);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { g.fillStyle = (r + c) % 2 ? '#000' : '#fcfcfc'; g.fillRect(LEN + 3 + c * 12, fr.y - 200 + r * 12 + Math.round(Math.sin(t * 6 + c) * 2), 12, 12); }
      T.P.forEach((P, i) => { if (P.dead > 0) return; fighter(g, m, P, i, t); nameTag(g, m, P, i); if (P.fin) ptxt(g, ['1ST!', '2ND!', '3RD!', '4TH'][T.P.filter(O => O.fin && O.fin < P.fin).length] || '', P.x, P.y - 86, 18, '#fce040'); });
      g.restore();
      // progress bar
      g.fillStyle = '#000'; g.fillRect(200, 82, 880, 22); g.fillStyle = '#7c7c7c'; g.fillRect(210, 91, 860, 4);
      T.P.forEach((P, i) => { const x = 210 + clamp(P.x / LEN, 0, 1) * 860; g.fillStyle = m.players[i].color; g.fillRect(x - 5, 85 + i * 4, 10, 8); });
      ptxt(g, 'GOAL', 1100, 99, 14, '#fce040', 'left');
    },
  };
  // ================================================================ EVENT 2 — HAMMER SPIN
  const LT = 110, LH = 152, AIM = -Math.PI / 2, TRIES = 3;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const hammer = {
    name: 'Hammer Spin', icon: '🔨',
    how: 'HOLD A to spin the hammer faster and faster (the bar fills). Press B to let go as the hammer passes the GREEN mark at the top — perfect timing and full speed throw farthest. Spin too long at full speed and you get dizzy! Three throws; your best counts.',
    init(m, S, T) { T.P = [0, 1, 2, 3].map(() => ({ ang: Math.PI / 2, spd: 0, full: 0, tries: 0, best: 0, fly: null, marks: [], msg: '', msgT: 0, dizzy: 0 })); },
    update(m, S, T, dt) {
      T.P.forEach((P, i) => {
        P.msgT -= dt;
        if (P.fly) { P.fly.t += dt; if (P.fly.t >= 1.2) { P.marks.push(P.fly.d); P.best = Math.max(P.best, P.fly.d); P.msg = P.fly.d > 0 ? `${P.fly.d.toFixed(1)} M` : 'FOUL!'; P.msgT = 1.4; P.fly = null; P.tries++; } return; }
        if (P.tries >= TRIES) { P.spd = Math.max(0, P.spd - dt); P.ang += (1 + P.spd * 8) * dt; return; }
        if (P.dizzy > 0) { P.dizzy -= dt; P.spd = Math.max(0, P.spd - dt * 0.8); P.ang += (1 + P.spd * 8) * dt; return; }
        if (m.held(i, 'a')) { P.spd = Math.min(1, P.spd + dt * 0.5); if (P.spd >= 1) { P.full += dt; if (P.full > 1.6) { P.dizzy = 1.2; P.full = 0; P.msg = 'DIZZY!'; P.msgT = 1.2; if (!m.bot(i)) Sfx.bad(); } } }
        else { P.spd = Math.max(0, P.spd - dt * 0.7); P.full = 0; }
        P.ang += (1.2 + P.spd * 8) * dt;
        if (m.pressed(i, 'b') && P.spd > 0.15) {
          const diff = Math.abs(wrap(P.ang - AIM)), q = Math.max(0, 1 - Math.pow(diff / 0.85, 2));
          const d = q > 0.05 ? Math.round(78 * Math.pow(P.spd, 1.25) * (0.3 + 0.7 * q) * 10) / 10 : 0;
          P.fly = { t: 0, d }; P.spd = 0; P.full = 0; if (!m.bot(i)) Sfx.tone(d > 0 ? 660 : 200, 0.12, 'square', 0.05, d > 0 ? 400 : -60);
        }
      });
    },
    done(m, S, T, t) { return T.P.every(P => P.tries >= TRIES) || t > 60; },
    result(m, S, T) { return T.P.map(P => P.best); },
    fmt: v => `${v.toFixed(1)} m`,
    bot(m, S, T, i, dt) {
      const P = T.P[i], v = m.vin[i]; v.b = false; v.ax = v.ay = 0; if (P.fly || P.tries >= TRIES || P.dizzy > 0) { v.a = false; return; }
      if (P.bGo === undefined) { P.bGo = R.range(0.7, 1); P.bTol = R.range(0.05, 0.6); }
      v.a = true;
      if (P.spd >= P.bGo) { const d = wrap(P.ang - AIM); if (d > -P.bTol - 0.12 && d < P.bTol - 0.12) { tap(m, i, 'b'); P.bGo = undefined; } }
    },
    draw(m, S, T, g) {
      const t = S.stageT || 0;
      g.drawImage(GX.bake('bpb-field', (b) => { b.fillStyle = '#200838'; b.fillRect(0, 40, 1280, 70);
        for (let k = 0; k < 64; k++) { b.fillStyle = ['#f83800', '#fce040', '#3cbcfc', '#fcfcfc', '#00a800'][k % 5]; b.fillRect(k * 20 + 4, 70 + (k % 3) * 8, 10, 12); }
        for (let i = 0; i < 4; i++) { const y = LT + i * LH; b.fillStyle = i % 2 ? '#00a844' : '#00b850'; b.fillRect(0, y, 1280, LH);
          for (let mm = 10; mm <= 80; mm += 10) { const x = 170 + mm * 13.5; b.fillStyle = '#fcfcfc'; b.fillRect(x, y + 6, 4, LH - 12); b.font = 'bold 12px monospace'; b.fillText(`${mm}`, x + 6, y + 18); }
          b.fillStyle = '#000'; b.fillRect(0, y, 1280, 3); } }), 0, 0, 1280, 720);
      T.P.forEach((P, i) => {
        const y0 = LT + i * LH, cx = 100, cy = y0 + LH / 2 + 18, col = m.players[i].color;
        // the throwing circle and cage
        g.fillStyle = '#7c7c7c'; g.fillRect(cx - 52, cy - 10, 104, 22); g.fillStyle = '#bcbcbc'; g.fillRect(cx - 46, cy - 6, 92, 14);
        g.fillStyle = '#3c3c3c'; for (let k = 0; k < 7; k++) g.fillRect(cx - 66 + k * 4, y0 + 14 + k * 3, 3, LH - 30);
        // the green release mark (the top of the swing)
        const ax = cx + Math.cos(AIM) * 64, ay = cy - 30 + Math.sin(AIM) * 28;
        g.fillStyle = '#00f800'; g.fillRect(ax - 14, ay - 14, 28, 6); g.fillRect(ax - 3, ay - 22, 6, 8);
        // hammer orbiting (squashed circle = seen from the side-top)
        const hx = cx + Math.cos(P.ang) * 64, hy = cy - 30 + Math.sin(P.ang) * 28, back = Math.sin(P.ang) < 0;
        const drawHammer = () => { if (P.fly) return; g.fillStyle = '#bcbcbc'; const n = 8; for (let k = 1; k < n; k++) g.fillRect(cx + (hx - cx) * k / n - 2, cy - 30 + (hy - cy + 30) * k / n - 2, 4, 4); g.fillStyle = '#000'; g.fillRect(hx - 11, hy - 11, 22, 22); g.fillStyle = '#5c5c5c'; g.fillRect(hx - 9, hy - 9, 18, 18); g.fillStyle = '#bcbcbc'; g.fillRect(hx - 6, hy - 6, 6, 6); };
        if (back) drawHammer();
        const Pp = { x: cx, y: cy, vx: 0, on: true, face: Math.cos(P.ang) >= 0 ? 1 : -1, stun: P.dizzy > 0 ? 1 : 0, pT: 0, inv: 0 };
        if (P.dizzy > 0) { Pp.stun = 0; fighter(g, m, Pp, i, t); for (let s = 0; s < 3; s++) { const a = t * 7 + s * 2.1; g.fillStyle = '#fce040'; g.fillRect(cx + Math.cos(a) * 18 - 3, cy - 64 + Math.sin(a) * 5, 6, 6); } } else fighter(g, m, Pp, i, t);
        if (!back) drawHammer();
        // the flying hammer
        if (P.fly) { const k = Math.min(1, P.fly.t / 1), d = P.fly.d || 6, fx = cx + 50 + (170 - cx - 50 + d * 13.5) * k, fy = cy - 30 - Math.sin(k * Math.PI) * (40 + d * 0.8) + k * 30;
          g.fillStyle = '#000'; g.fillRect(fx - 11, fy - 11, 22, 22); g.fillStyle = '#5c5c5c'; g.fillRect(fx - 9, fy - 9, 18, 18); g.fillStyle = '#fcfcfc'; g.fillRect(fx - 10 - 6 * Math.cos(t * 20), fy - 1, 6, 3); }
        // marks and the best flag
        P.marks.forEach(d => { if (d > 0) { g.fillStyle = '#503000'; g.fillRect(170 + d * 13.5 - 6, cy - 2, 12, 6); } });
        if (P.best > 0) { const bx = 170 + P.best * 13.5; g.fillStyle = '#fcfcfc'; g.fillRect(bx, cy - 50, 3, 50); g.fillStyle = col; g.fillRect(bx + 3, cy - 50, 20, 12); }
        // speed bar + info
        g.fillStyle = '#000'; g.fillRect(170, y0 + 22, 206, 18); const sp = P.spd; g.fillStyle = sp >= 1 ? (Math.sin(t * 20) > 0 ? '#f83800' : '#fce040') : sp > 0.75 ? '#fce040' : '#00f800'; g.fillRect(173, y0 + 25, 200 * sp, 12);
        ptxt(g, `${m.players[i].name.toUpperCase().slice(0, 8)}  THROW ${Math.min(TRIES, P.tries + 1)}/${TRIES}  BEST ${P.best.toFixed(1)}M`, 390, y0 + 37, 15, col, 'left');
        if (P.msgT > 0) ptxt(g, P.msg, 640, cy - 4, 30, P.msg === 'FOUL!' || P.msg === 'DIZZY!' ? '#f83800' : '#fce040');
      });
    },
  };
  // ================================================================ EVENT 3 — CANAL SWIM
  const SL = 1080, SX0 = 100;
  const swim = {
    name: 'Canal Swim', icon: '🏊',
    how: 'Swim two lengths of the canal! Press A, B, A, B like left and right arms — a STEADY beat is fastest (about three strokes a second). Pressing the same button twice makes you splutter. No mashing — keep the rhythm. The turn at the far wall is automatic.',
    init(m, S, T) { T.P = [0, 1, 2, 3].map(() => ({ d: 0, fin: 0, rq: 0 })); },
    update(m, S, T, dt, t) {
      T.P.forEach((P, i) => { const q = MGM.cadence(m, i, P, dt); if (P.fin) return; P.d += (30 + q * 175) * dt; if (P.d >= SL * 2) { P.d = SL * 2; P.fin = t; if (!m.bot(i)) Sfx.coin(); } });
    },
    done(m, S, T, t) { const f = T.P.filter(P => P.fin); return f.length === 4 || t > 60 || (f.length && t > Math.min(...f.map(P => P.fin)) + 10); },
    result(m, S, T) { return T.P.map(P => P.fin ? 10000 - P.fin * 10 : P.d / 10); },
    fmt: v => v > 5000 ? `${((10000 - v) / 10).toFixed(1)} s` : `${Math.round(v / 4.3)} m`,
    bot(m, S, T, i, dt) { MGM.botCadence(m, i, T.P[i], dt); },
    draw(m, S, T, g) {
      const t = S.stageT || 0;
      g.drawImage(city(), 0, -250, 1280, 720); g.fillStyle = '#5c5c5c'; g.fillRect(0, 96, 1280, 14);
      for (let i = 0; i < 4; i++) { const y0 = LT + i * LH;
        g.fillStyle = '#0058f8'; g.fillRect(0, y0, 1280, LH); g.fillStyle = '#3cbcfc';
        for (let x = 0; x < 1280; x += 32) { const wy = y0 + 30 + ((x / 32 + i) % 3) * 36 + Math.round(Math.sin(t * 2 + x) * 2) * 2; g.fillRect((x + Math.floor(t * 30)) % 1280, wy, 16, 4); }
        for (let x = 0; x < 1280; x += 20) { g.fillStyle = (x / 20) % 2 ? '#f83800' : '#fcfcfc'; g.fillRect(x, y0 - 3, 12, 6); }
        g.fillStyle = '#7c7c7c'; g.fillRect(0, y0, SX0 - 30, LH); g.fillRect(SX0 + SL + 30, y0, 1280, LH); g.fillStyle = '#bcbcbc'; g.fillRect(SX0 - 34, y0, 4, LH); g.fillRect(SX0 + SL + 30, y0, 4, LH); }
      T.P.forEach((P, i) => {
        const y0 = LT + i * LH, back = P.d > SL, x = SX0 + (back ? SL * 2 - P.d : P.d), y = y0 + LH / 2 + 22, col = m.players[i].color;
        const bob = Math.round(Math.sin(t * 8 + i) * 1.5) * 2, arm = Math.floor(t * 5 * (0.4 + (P.rq || 0))) % 2, rows = P.fin ? SPR.swimA : arm ? SPR.swimA : SPR.swimB, W6 = 6, w = rows[0].length * W6;
        if (!P.fin) for (let k = 0; k < 4; k++) { const ph = (t * 2 + k * 0.25) % 1; g.fillStyle = `rgba(252,252,252,${1 - ph})`; g.fillRect(x - (back ? -1 : 1) * (w / 2 + ph * 60) - 4, y - 10 + Math.sin(k * 3) * 8, 8, 4); }
        px(g, rows, Math.round(x - w / 2), Math.round(y - rows.length * W6 + bob + 8), col, back, W6);
        g.fillStyle = 'rgba(60,188,252,0.85)'; for (let k = 0; k < 8; k++) g.fillRect(Math.round(x - w / 2 + k * 15), y + 2 + bob + ((k + Math.floor(t * 6)) % 2) * 3, 10, 4);
        ptxt(g, m.players[i].name.toUpperCase().slice(0, 8), 20, y0 + 26, 15, col, 'left');
        if (P.fin) ptxt(g, `${P.fin.toFixed(1)}S`, x, y - 40, 18, '#fce040'); else MGM.drawCadence(g, x, y0 + 26, P, 110);
      });
    },
  };
  // ================================================================ EVENT 4 — ROOFTOP RUMBLE
  const RUMBLE = 50;
  const rumble = {
    name: 'Rooftop Rumble', icon: '🥊',
    how: 'A free-for-all on the roof! Move, A jumps, B punches (or flying-kicks in the air). Every hit makes a rival fly farther — knock them off the edge for a KO! Hold DOWN to drop through the billboards. Most KOs wins; falling off costs you.',
    init(m, S, T) {
      T.solids = [{ x: 150, y: 580, w: 980, h: 300, roof: true }, { x: 330, y: 540, w: 70, h: 40, vent: true }, { x: 880, y: 540, w: 70, h: 40, vent: true }];
      T.plats = [{ x: 220, y: 420, w: 220 }, { x: 840, y: 420, w: 220 }, { x: 520, y: 290, w: 240 }];
      T.P = [0, 1, 2, 3].map(i => Object.assign(body(260 + i * 250, 580), { dmg: 0, ko: 0, falls: 0, last: -1, lastT: -9, face: i < 2 ? 1 : -1 }));
      T.fx = [];
    },
    update(m, S, T, dt, t) {
      T.fx.forEach(f => { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 900 * dt; }); T.fx = T.fx.filter(f => f.t < 0.6);
      T.P.forEach((P, i) => {
        if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) { P.x = 640 + (i - 1.5) * 120; P.y = 120; P.vx = P.vy = 0; P.dmg = 0; P.inv = 1.6; P.stun = 0; } return; }
        move(m, i, P, T.solids, T.plats, dt);
        punch(m, i, P, T.P, (O, j) => { O.dmg += 10; const kb = 170 + O.dmg * 7; O.vx = P.face * kb; O.vy = -200 - O.dmg * 2.6; O.on = false; O.stun = 0.3 + O.dmg * 0.005; O.last = i; O.lastT = t;
          for (let k = 0; k < 8; k++) T.fx.push({ x: O.x, y: O.y - 30, vx: R.range(-200, 200), vy: R.range(-300, -50), t: 0 }); MGH.shake && MGH.shake(3); });
        P.x = Math.max(-80, Math.min(1360, P.x));
        if (P.y > 800) { P.dead = 1.3; P.falls++; if (P.last >= 0 && t - P.lastT < 5) { T.P[P.last].ko++; } P.last = -1; if (!m.bot(i)) Sfx.bad(); else Sfx.tone(180, 0.2, 'square', 0.04, -80); }
      });
    },
    done(m, S, T, t) { return t >= RUMBLE; },
    result(m, S, T) { return T.P.map(P => P.ko * 3 - P.falls * 2 + 20); },
    fmt: v => `${v - 20 >= 0 ? '+' : ''}${v - 20} pts`,
    bot(m, S, T, i, dt) {
      const P = T.P[i], v = m.vin[i]; v.a = v.b = false; v.ax = v.ay = 0; if (P.dead > 0) return;
      if (P.stun > 0) { v.ax = P.x < 640 ? 1 : -1; return; }
      if (P.x < 190 || P.x > 1090) { v.ax = P.x < 640 ? 1 : -1; if (!P.on && P.vy > 0) tap(m, i, 'a'); return; }
      let tg = null, bd = 1e9; T.P.forEach((O, j) => { if (j === i || O.dead > 0 || O.inv > 0) return; const d = Math.abs(O.x - P.x) + Math.abs(O.y - P.y) * 1.5; if (d < bd) { bd = d; tg = O; } });
      if (!tg) { v.ax = Math.sign(640 - P.x) * 0.5; return; }
      const dx = tg.x - P.x, dy = tg.y - P.y;
      if (Math.abs(dx) > 40) v.ax = Math.sign(dx); else P.face = Math.sign(dx) || P.face;
      if (dy < -60 && P.on && Math.random() < 0.06) tap(m, i, 'a');
      if (dy > 60 && P.on) v.ay = 1;
      P.stuck = P.on && v.ax && Math.abs(P.vx) < 30 ? (P.stuck || 0) + dt : 0; if (P.stuck > 0.15) { tap(m, i, 'a'); P.stuck = 0; }
      if (!P.on && P.vy < 0) v.a = true;
      if (Math.abs(dx) < 54 && Math.abs(dy) < 36 && P.cd <= 0 && Math.random() < 0.18) { P.face = Math.sign(dx) || P.face; tap(m, i, 'b'); }
    },
    draw(m, S, T, g) {
      const t = S.stageT || 0;
      g.drawImage(city(), 0, 0, 1280, 720);
      g.fillStyle = '#100818'; g.fillRect(0, 660, 1280, 60); for (let x = 0; x < 1280; x += 80) { g.fillStyle = '#fce040'; g.fillRect(x + (Math.floor(t * 120) % 80), 690, 40, 6); }
      T.solids.forEach(s => { if (s.roof) { g.fillStyle = '#7c2c1c'; g.fillRect(s.x, s.y, s.w, 200); g.fillStyle = '#5c1c10'; for (let yy = s.y + 16, r = 0; yy < 720; yy += 16, r++) { g.fillRect(s.x, yy, s.w, 3); for (let xx = s.x + (r % 2 ? 0 : 16); xx < s.x + s.w; xx += 32) g.fillRect(xx, yy - 13, 3, 13); }
        g.fillStyle = '#bcbcbc'; g.fillRect(s.x - 6, s.y, s.w + 12, 10); g.fillStyle = '#7c7c7c'; g.fillRect(s.x - 6, s.y + 10, s.w + 12, 4); }
        else { g.fillStyle = '#7c7c7c'; g.fillRect(s.x, s.y, s.w, s.h); g.fillStyle = '#bcbcbc'; g.fillRect(s.x, s.y, s.w, 6); g.fillStyle = '#3c3c3c'; for (let k = 0; k < 4; k++) g.fillRect(s.x + 10 + k * 14, s.y + 14, 8, 18); } });
      T.plats.forEach((p, k) => { g.fillStyle = '#3c3c3c'; g.fillRect(p.x + 20, p.y, 6, 580 - p.y); g.fillRect(p.x + p.w - 26, p.y, 6, 580 - p.y);
        g.fillStyle = ['#f83800', '#0058f8', '#00a800'][k]; g.fillRect(p.x, p.y - 64, p.w, 64); g.fillStyle = '#fcfcfc'; g.fillRect(p.x, p.y - 4, p.w, 6); g.fillRect(p.x, p.y - 64, p.w, 4);
        g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillStyle = Math.sin(t * 4 + k) > -0.6 ? '#fce040' : '#fcfcfc'; g.fillText(['BURGERS', 'ARCADE', 'GYM 24H'][k], p.x + p.w / 2, p.y - 24); });
      T.fx.forEach(f => { g.fillStyle = '#fcfcfc'; g.fillRect(f.x - 3, f.y - 3, 6, 6); });
      T.P.forEach((P, i) => { if (P.dead > 0) return; fighter(g, m, P, i, t); nameTag(g, m, P, i); ptxt(g, `${P.dmg}%`, P.x, P.y + 24, 13, P.dmg > 60 ? '#f83800' : '#fcfcfc'); });
      g.fillStyle = '#000'; g.fillRect(0, 76, 1280, 30);
      T.P.forEach((P, i) => ptxt(g, `${m.players[i].name.toUpperCase().slice(0, 8)} KO ${P.ko}  FALL ${P.falls}`, 20 + i * 300, 98, 15, m.players[i].color, 'left'));
      ptxt(g, `${Math.max(0, Math.ceil(RUMBLE - t))}`, 1250, 98, 18, '#fcfcfc', 'right');
    },
  };
  MGM.def({ id: 'blockparty', name: 'Block Party Brawl', controls: 'Move · A jump · B punch', how: 'A rowdy 8-bit neighbourhood sports day — four events, and you can throw punches in most of them!', stages: [dash, hammer, swim, rumble] });
})();
