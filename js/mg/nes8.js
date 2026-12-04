'use strict';
// ======================================================================== RETRO PACK 8 — POCKET SNAKE ROYALE, ROCKET POGO, LANTERN LABYRINTH, SKY COURIER, PIXEL PAINTER RACE
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };
  const pulse = (m, i, k) => !m.prev[i][k];
  const ORD = ['1st', '2nd', '3rd', '4th'];
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const stickDir = a => (Math.abs(a.x) < 0.4 && Math.abs(a.y) < 0.4 ? -1 : Math.abs(a.x) > Math.abs(a.y) ? (a.x > 0 ? 0 : 2) : (a.y > 0 ? 1 : 3));

  // ====================================================================== POCKET SNAKE ROYALE — grow by eating, cut rivals by biting their bodies
  const SW = 32, SH = 17, SC = 40, SOY = 40;
  MG.def({
    id: 'snakeroyale', name: 'Pocket Snake Royale', type: 'Arena', controls: 'Steer + B dash', dur: 60,
    rows: [['stick', 'Steer your snake'], ['b', 'Dash (costs 1 segment)']],
    how: 'Four snakes, one garden. Eat apples to grow (+1) and golden apples (+3). Bite into another snake\'s body and you CUT it there — the cut-off tail turns into apples for anyone to eat. Run head-first into another head and you both lose half. Bite your own body and you cut yourself! The edges wrap around. Hold B to dash at double speed (it costs a segment now and then). Longest snake at the end wins!',
    wins: 'Longest snake at the end.',
    init(m, S) {
      const starts = [[5, 4, 0], [26, 12, 2], [5, 12, 0], [26, 4, 2]];
      S.s = starts.map(([x, y, d]) => ({ body: [0, 1, 2, 3].map(k => [x - DIRS[d][0] * k, y - DIRS[d][1] * k]), dir: d, want: d, t: 0, grow: 0, dashT: 0, flash: 0, best: 4 }));
      S.food = []; for (let k = 0; k < 8; k++) this.addFood(S, false);
    },
    occupied(S, x, y) { return S.s.some(s => s.body.some(b => b[0] === x && b[1] === y)) || S.food.some(f => f.x === x && f.y === y); },
    addFood(S, gold, x, y) { let tries = 0; if (x === undefined) do { x = R.int(0, SW - 1); y = R.int(0, SH - 1); } while (this.occupied(S, x, y) && ++tries < 200); S.food.push({ x, y, gold: gold === undefined ? Math.random() < 0.12 : gold, t: 0 }); },
    update(m, S, dt) {
      S.food.forEach(f => f.t += dt); if (S.food.filter(f => !f.drop).length < 8) this.addFood(S);
      S.s.forEach((s, i) => { const d = stickDir(m.axis(i)); if (d >= 0 && (d + 2) % 4 !== s.dir) s.want = d; s.flash = Math.max(0, s.flash - dt);
        const dash = m.held(i, 'b') && s.body.length > 3; s.t += dt * (dash ? 2 : 1); if (dash) { s.dashT += dt; if (s.dashT > 1.2) { s.dashT = 0; s.body.pop(); } } });
      for (let step = 0; step < 3; step++) { const movers = S.s.filter(s => s.t >= 0.14); if (!movers.length) break;
        movers.forEach(s => { s.t -= 0.14; s.dir = s.want; const h = s.body[0]; s.next = [(h[0] + DIRS[s.dir][0] + SW) % SW, (h[1] + DIRS[s.dir][1] + SH) % SH]; });
        // head-on
        movers.forEach(s => S.s.forEach(o => { if (o === s || !s.next) return; const oh = o.next || o.body[0]; if (oh[0] === s.next[0] && oh[1] === s.next[1] && !s.bonk) { [s, o].forEach(q => { q.bonk = true; const keep = Math.max(3, Math.ceil(q.body.length / 2)); q.body.splice(keep).forEach((b, k) => { if (k % 2 === 0) { this.addFood(S, false, b[0], b[1]); S.food[S.food.length - 1].drop = true; } }); q.flash = 0.6; }); Sfx.bad(); } }));
        movers.forEach(s => { if (s.bonk) return; const nx = s.next[0], ny = s.next[1];
          S.s.forEach((o, j) => { const k = o.body.findIndex((b, bi) => b[0] === nx && b[1] === ny && !(o === s && bi === o.body.length - 1 && !s.grow)); if (k > 0) { const cut = o.body.splice(Math.max(k, 3)); cut.forEach(b => this.addFood(S, false, b[0], b[1])); S.food.slice(-cut.length).forEach(f => f.drop = true); o.flash = 0.6; const si = S.s.indexOf(s); MGH.pop(o === s ? 'OOPS!' : 'CUT!', nx * SC + 20, SOY + ny * SC, m.players[si].color, 18); if (!m.bot(j) || !m.bot(si)) Sfx.boom(); } });
          s.body.unshift([nx, ny]); const fi = S.food.findIndex(f => f.x === nx && f.y === ny); if (fi >= 0) { const f = S.food.splice(fi, 1)[0]; s.grow += f.gold ? 3 : 1; if (!m.bot(S.s.indexOf(s))) Sfx.coin(); }
          if (s.grow > 0) s.grow--; else s.body.pop(); s.best = Math.max(s.best, s.body.length); });
        S.s.forEach(s => { s.bonk = false; s.next = null; }); }
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], s = S.s[i]; v.b = false; const h = s.body[0];
      const blocked = (x, y) => S.s.some((o, j) => o.body.some((b, k) => b[0] === x && b[1] === y && (j === i || k < 3 || o.body.length - k < 2)));
      const wd = (a, b, n) => { const d = Math.abs(a - b); return Math.min(d, n - d); };
      let best = s.dir, bs = -1e9;
      for (let d = 0; d < 4; d++) { if ((d + 2) % 4 === s.dir) continue; const x = (h[0] + DIRS[d][0] + SW) % SW, y = (h[1] + DIRS[d][1] + SH) % SH; let sc = 0;
        if (blocked(x, y)) sc -= 1000;
        // free space look-ahead
        let free = 0; for (let k = 1; k < 5; k++) { const xx = (x + DIRS[d][0] * k + SW) % SW, yy = (y + DIRS[d][1] * k + SH) % SH; if (blocked(xx, yy)) break; free++; } sc += free * 3;
        const targ = S.food.reduce((b, f) => { const dd = wd(f.x, x, SW) + wd(f.y, y, SH) - (f.gold ? 4 : 0); return dd < b ? dd : b; }, 99); sc -= targ * 5;
        S.s.forEach((o, j) => { if (j === i) return; o.body.forEach((b, k) => { if (k >= 3 && b[0] === x && b[1] === y) sc += 25 + (o.body.length - k) * 4; }); });
        sc += (i * 7 + d * 3 + Math.floor(m.t * 2)) % 5 * 0.5;
        if (sc > bs) { bs = sc; best = d; } }
      v.ax = DIRS[best][0]; v.ay = DIRS[best][1];
      if (s.body.length > 8 && bs > 20 && Math.random() < 0.5) v.b = true;
    },
    score(m, S) { return S.s.map(s => s.body.length); },
    hud(m, S, i) { return `🐍 ${S.s[i].body.length}`; },
    draw(m, S, g) {
      const t = m.t;
      for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { g.fillStyle = (x + y) % 2 ? '#8ad06a' : '#7ac45a'; g.fillRect(x * SC, SOY + y * SC, SC, SC); }
      S.food.forEach(f => { const x = f.x * SC + 20, y = SOY + f.y * SC + 20, b = Math.sin(t * 5 + f.x) * 2; if (f.gold) MGH.glow(g, x, y, 24, 'rgba(255,220,80,0.5)'); g.fillStyle = f.gold ? '#ffd030' : '#e83a3a'; g.beginPath(); g.arc(x, y + b, 11, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(x - 4, y - 4 + b, 3, 0, 7); g.fill(); g.fillStyle = '#3a8a2a'; g.fillRect(x, y - 15 + b, 4, 6); });
      S.s.forEach((s, i) => { const col = m.players[i].color; if (s.flash > 0 && Math.sin(t * 40) > 0) return;
        for (let k = s.body.length - 1; k >= 0; k--) { const [bx, by] = s.body[k], x = bx * SC + 20, y = SOY + by * SC + 20, r = k === 0 ? 21 : 19 - Math.min(5, k * 0.15);
          g.fillStyle = k % 2 ? col : Char.shade(col, -0.15); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
        const [hx, hy] = s.body[0]; hero(g, m, i, hx * SC + 20, SOY + hy * SC + 38, 15, s.flash > 0 ? 'dizzy' : 'determined', { headOnly: true, look: { x: DIRS[s.dir][0], y: DIRS[s.dir][1] } }); });
    },
  });

  // ====================================================================== ROCKET POGO — hold to charge, release to launch; last one bouncing wins
  MG.def({
    id: 'rocketpogo', name: 'Rocket Pogo', type: 'Survival', controls: 'Hold A charge · release launch · steer', dur: 90,
    rows: [['a', 'Hold to charge, release to rocket up'], ['stick', 'Steer in the air']],
    how: 'You\'re on a rocket pogo stick and you never stop bouncing! Hold A as you land to stop and charge, release to blast off — the longer the charge, the higher you fly. Not holding A? You just keep doing little hops. Steer in the air and land on platforms. Cracked platforms crumble after you land, sliding ones move, springs fling you high. Land on a rival\'s head to bonk them down. As time passes, more platforms crumble. Fall off the bottom and you\'re out — last one bouncing wins!',
    wins: 'Last one bouncing.',
    init(m, S) {
      S.pl = []; const rows = [640, 540, 440, 340, 240, 150];
      rows.forEach((y, r) => { const n = r === 0 ? 4 : 3 + (r % 2); for (let k = 0; k < n; k++) { const w = R.range(110, 160), x = (k + 0.5) * (1280 / n) + R.range(-50, 50); const kind = r === 0 ? 'solid' : Math.random() < 0.18 ? 'move' : Math.random() < 0.22 ? 'crack' : Math.random() < 0.1 ? 'spring' : 'solid'; S.pl.push({ x, y, w, kind, x0: x, ph: Math.random() * 6, hits: 0, fall: -1, vy: 0 }); } });
      S.p = [0, 1, 2, 3].map(i => { const P = S.pl[i]; return { x: P.x, y: P.y, vx: 0, vy: -380, ch: 0, out: 0, on: null, sq: 0 }; }); S.outN = 0; S.crumbleT = 12;
    },
    update(m, S, dt) {
      S.pl.forEach(P => { if (P.kind === 'move') { const nx = P.x0 + Math.sin(m.t * 0.9 + P.ph) * 120; P.dx = nx - P.x; P.x = nx; } else P.dx = 0;
        if (P.fall >= 0) { P.fall += dt; if (P.fall > 0.6) { P.vy += 1500 * dt; P.y += P.vy * dt; } } });
      S.pl = S.pl.filter(P => P.y < 800);
      if (m.t > S.crumbleT) { S.crumbleT += Math.max(2, 5.5 - m.t * 0.05); const c = S.pl.filter(P => P.fall < 0); if (c.length > 2) { const occ = c.filter(Q => S.p.some(P => !P.out && Math.abs(P.x - Q.x) < Q.w / 2 + 10 && P.y <= Q.y + 2 && P.y > Q.y - 260)), P = occ.length && Math.random() < 0.6 ? R.pick(occ) : R.pick(c); P.kind = 'crack'; P.fall = 0; } }
      const alive = S.p.filter(P => !P.out);
      if (alive.length <= 1) { if ((S.endT = (S.endT || 0) + dt) > 1.2) m.finish(this.score(m, S)); }
      S.p.forEach((P, i) => { if (P.out) return; const a = m.axis(i); P.sq = Math.max(0, P.sq - dt * 4);
        if (m.held(i, 'a') && P.on) P.ch = Math.min(1, P.ch + dt / 0.8);
        P.dz = Math.max(0, (P.dz || 0) - dt); if (P.dz <= 0) P.vx += ((Math.abs(a.x) > 0.2 ? a.x : 0) * 320 - P.vx) * Math.min(1, dt * (P.on ? 8 : 3));
        if (P.on) { P.x += P.on.dx; if (P.on.fall > 0.6 || !S.pl.includes(P.on)) P.on = null; }
        if (P.on && !m.held(i, 'a')) { // bounce off
          const pl = P.on; P.on = null; const v = pl.kind === 'spring' ? 1150 : P.ch > 0.05 ? 520 + P.ch * 700 : 380; P.vy = -v; P.ch = 0; P.sq = 1; if (!m.bot(i)) Sfx.tone(v > 600 ? 300 : 500, 0.08, 'sine', 0.04, v > 600 ? 900 : 700);
          if (pl.kind === 'crack') { pl.hits++; if (pl.hits >= 2 && pl.fall < 0) pl.fall = 0; } }
        if (!P.on) { const py = P.y; P.vy += 1500 * dt; P.x += P.vx * dt; P.y += P.vy * dt; if (P.x < -20) P.x = 1300; if (P.x > 1300) P.x = -20; if (P.y < 130) { P.y = 130; P.vy = Math.max(P.vy, 0); }
          if (P.vy > 0) { const L = S.pl.find(Q => Q.fall <= 0.6 && Math.abs(P.x - Q.x) < Q.w / 2 + 6 && py <= Q.y + 1 && P.y >= Q.y); if (L) { P.y = L.y; P.vy = 0; P.on = L; if (L.kind === 'crack' && L.hits >= 1 && L.fall < 0) L.fall = 0; } }
          S.p.forEach((Q, j) => { if (j === i || Q.out) return; if (P.vy > 200 && Math.abs(P.x - Q.x) < 30 && P.y > Q.y - 70 && P.y < Q.y - 40) { P.vy = -620; Q.on = null; Q.vy = 300; Q.y += 4; Q.ch = 0; Q.vx = (Q.x >= P.x ? 1 : -1) * 420; Q.dz = 0.45; MGH.pop('BONK!', Q.x, Q.y - 80, m.players[i].color, 18); Sfx.boom(); } });
          if (P.y > 760) { P.out = ++S.outN; MGH.pop('OUT!', clamp(P.x, 60, 1220), 680, '#ff8a8a', 26); Sfx.bad(); } } });
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = 0; v.a = false; if (P.out) return;
      const ok = Q => Q && S.pl.includes(Q) && Q.fall < 0;
      const needFor = Q => { const h = P.y - Q.y, dx = Math.abs(Q.x - P.x); for (let c = 0; c <= 1.001; c += 0.05) { const vv = 520 + c * 700; if (vv * vv < 2 * 1500 * (h + 40)) continue; const tf = (vv + Math.sqrt(vv * vv - 2 * 1500 * h)) / 1500; if (tf * 260 >= dx) return c; } return -1; };
      if (P.on) { P.last = P.on; P.aim = null;
        if (!P.goal || P.goal === P.on && !ok(P.on) || P.goal !== P.on && !ok(P.goal)) {
          const stay = ok(P.on) && P.on.kind !== 'crack' && Math.random() < 0.5;
          const opts = S.pl.filter(Q => Q !== P.on && ok(Q) && needFor(Q) >= 0).sort((a, b) => (a.kind === 'crack' ? 1 : 0) - (b.kind === 'crack' ? 1 : 0) + (Math.abs(a.x - P.x) - Math.abs(b.x - P.x)) * 0.002);
          P.goal = stay || !opts.length ? P.on : R.pick(opts.slice(0, 3)); P.need = P.goal === P.on ? 0 : clamp(needFor(P.goal) + (Math.random() < 0.06 + i * 0.02 ? -0.25 : R.range(0, 0.06 + i * 0.03)), 0, 1); }
        if (P.ch < P.need) v.a = true; else { P.aim = P.goal; P.goal = null; }
        return; }
      const T = ok(P.aim) ? P.aim : ok(P.last) ? P.last : S.pl.filter(ok).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0];
      if (T && Math.abs(T.x - P.x) > 10) v.ax = Math.sign(T.x - P.x) * (Math.abs(T.x - P.x) > 40 ? 1 : 0.4);
      if (P.vy > 0) v.a = true;
    },
    score(m, S) { return S.p.map(P => (P.out ? P.out : 10)); },
    hud(m, S, i) { const P = S.p[i]; return P.out ? 'OUT' : '🚀 bouncing'; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = MGH.grad(g, 40, 720, ['#1a1a4a', '#5a3a8a', '#e87a5a']); g.fillRect(0, 40, 1280, 680);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,255,255,${0.3 + (k % 3) * 0.2})`; g.fillRect((k * 173) % 1280, 50 + (k * 97) % 300, 2, 2); }
      g.fillStyle = '#2a1a3a'; for (let x = 0; x < 1280; x += 90) { g.beginPath(); g.moveTo(x, 720); g.lineTo(x + 45, 660 + (x % 7) * 6); g.lineTo(x + 90, 720); g.fill(); }
      S.pl.forEach(P => { const sh = P.fall >= 0 && P.fall < 0.6 ? Math.sin(t * 60) * 3 : 0, x = P.x - P.w / 2 + sh;
        g.fillStyle = P.kind === 'spring' ? '#ff5a8a' : P.kind === 'move' ? '#5ab0ff' : P.kind === 'crack' ? '#c8a07a' : '#8a7aa8'; g.fillRect(x, P.y, P.w, 16); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, P.y, P.w, 4);
        if (P.kind === 'crack') { g.strokeStyle = '#5a3a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + P.w * 0.3, P.y); g.lineTo(x + P.w * 0.4, P.y + 8); g.lineTo(x + P.w * 0.32, P.y + 16); g.moveTo(x + P.w * 0.7, P.y); g.lineTo(x + P.w * 0.62, P.y + 10); g.stroke(); }
        if (P.kind === 'spring') { g.strokeStyle = '#ddd'; g.lineWidth = 3; g.beginPath(); for (let q = 0; q < 4; q++) { g.moveTo(P.x - 14, P.y - 2 - q * 4); g.lineTo(P.x + 14, P.y - 4 - q * 4); } g.stroke(); }
        if (P.kind === 'move') { g.fillStyle = '#fff'; MGH.text(g, '⇆', P.x, P.y + 14, 14, '#fff', 'center', 'bold'); } });
      S.p.forEach((P, i) => { if (P.out) return; const col = m.players[i].color, sq = P.on ? 1 - P.ch * 0.35 : 1 + P.sq * 0.1;
        g.strokeStyle = '#444'; g.lineWidth = 4; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(P.x, P.y - 36 * sq); g.stroke(); g.fillStyle = '#888'; g.fillRect(P.x - 12, P.y - 30 * sq, 24, 5);
        if (P.ch > 0) { g.fillStyle = `rgba(255,${200 - P.ch * 150},60,0.9)`; g.beginPath(); g.moveTo(P.x - 6, P.y); g.lineTo(P.x, P.y + 10 + P.ch * 20 + Math.sin(t * 50) * 3); g.lineTo(P.x + 6, P.y); g.fill(); }
        hero(g, m, i, P.x, P.y - 32 * sq, 17, P.ch > 0.7 ? 'excited' : P.vy > 400 ? 'nervous' : 'happy', {});
        if (P.ch > 0) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(P.x - 22, P.y - 100, 44, 6); g.fillStyle = col; g.fillRect(P.x - 22, P.y - 100, 44 * P.ch, 6); } });
    },
  });

  // ====================================================================== LANTERN LABYRINTH — dark maze, keys, a ghost that only shows in light
  const LW = 25, LH = 13, LC = 48, LOX = 40, LOY = 64;
  const lmaze = () => { const W = Array.from({ length: LH }, () => Array.from({ length: LW }, () => [1, 1, 1, 1])), seen = Array.from({ length: LH }, () => Array(LW).fill(false));
    const st = [[0, 0]]; seen[0][0] = true; while (st.length) { const [x, y] = st[st.length - 1], n = R.shuffle([0, 1, 2, 3]).filter(d => { const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; return nx >= 0 && ny >= 0 && nx < LW && ny < LH && !seen[ny][nx]; });
      if (!n.length) { st.pop(); continue; } const d = n[0], nx = x + DIRS[d][0], ny = y + DIRS[d][1]; W[y][x][d] = 0; W[ny][nx][(d + 2) % 4] = 0; seen[ny][nx] = true; st.push([nx, ny]); }
    for (let k = 0; k < 70; k++) { const x = R.int(0, LW - 2), y = R.int(0, LH - 2), d = R.pick([0, 1]); W[y][x][d] = 0; W[y + DIRS[d][1]][x + DIRS[d][0]][(d + 2) % 4] = 0; }
    return W; };
  MG.def({
    id: 'lanternmaze', name: 'Lantern Labyrinth', type: 'Search', controls: 'Move + B flare', dur: 75,
    rows: [['stick', 'Walk the maze'], ['b', 'Flare: big light for a moment, stuns ghosts nearby']],
    how: 'The labyrinth is pitch dark — only your lantern lights the way. Find the glowing keys (+1 each). A ghost drifts through the walls and can only be seen in lantern light: if it touches you, you drop a key and get spooked back to your corner. Press B to fire a flare: it lights up a big area and stuns any ghost close by. After a while, a second ghost joins in. Most keys wins!',
    wins: 'Most keys.',
    init(m, S) { S.W = lmaze(); S.p = [[0, 0], [LW - 1, 0], [0, LH - 1], [LW - 1, LH - 1]].map(([x, y]) => ({ cx: x, cy: y, hx: x, hy: y, x, y, tx: x, ty: y, keys: 0, flare: 0, fcd: 0, spook: 0, inv: 0 }));
      S.keys = []; for (let k = 0; k < 4; k++) this.addKey(S); S.gh = [{ x: 12, y: 6, tx: 12, ty: 6, stun: 0 }]; },
    addKey(S) { let x, y, tries = 0; do { x = R.int(2, LW - 3); y = R.int(1, LH - 2); } while ((S.keys.some(k => k.x === x && k.y === y) || S.p.some(P => Math.abs(P.x - x) + Math.abs(P.y - y) < 5)) && ++tries < 100); S.keys.push({ x, y }); },
    open(S, x, y, d) { return !S.W[y][x][d]; },
    update(m, S, dt) {
      if (m.t > 30 && S.gh.length < 2) S.gh.push({ x: 12, y: 6, tx: 12, ty: 6, stun: 0 });
      S.p.forEach((P, i) => { P.flare = Math.max(0, P.flare - dt); P.fcd = Math.max(0, P.fcd - dt); P.inv = Math.max(0, P.inv - dt);
        if (P.spook > 0) { P.spook -= dt; if (P.spook <= 0) { P.x = P.tx = P.hx; P.y = P.ty = P.hy; P.inv = 2; } return; }
        if (m.pressed(i, 'b') && P.fcd <= 0) { P.flare = 2; P.fcd = 8; S.gh.forEach(G => { if (Math.hypot(G.x - P.x, G.y - P.y) < 4.5) G.stun = 3; }); if (!m.bot(i)) Sfx.star(); }
        const spd = 4.2 * dt, dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
        if (d > spd) { P.x += dx / d * spd; P.y += dy / d * spd; } else { P.x = P.tx; P.y = P.ty; const dir = stickDir(m.axis(i)); if (dir >= 0 && this.open(S, P.tx, P.ty, dir)) { P.tx += DIRS[dir][0]; P.ty += DIRS[dir][1]; } }
        const kk = S.keys.findIndex(k => Math.abs(k.x - P.x) < 0.4 && Math.abs(k.y - P.y) < 0.4); if (kk >= 0) { S.keys.splice(kk, 1); P.keys++; this.addKey(S); if (!m.bot(i)) Sfx.coin(); MGH.pop('+1 🔑', LOX + P.x * LC + 24, LOY + P.y * LC, m.players[i].color, 18); } });
      S.gh.forEach((G, gi) => { if (G.stun > 0) { G.stun -= dt; return; }
        const live = S.p.filter(P => P.spook <= 0 && P.inv <= 0), T = live.sort((a, b) => Math.hypot(a.x - G.x, a.y - G.y) - Math.hypot(b.x - G.x, b.y - G.y))[0];
        const spd = (1.5 + m.t * 0.012) * dt; if (Math.hypot(G.tx - G.x, G.ty - G.y) < 0.05) { if (T && Math.hypot(T.x - G.x, T.y - G.y) < 7) { G.tx = clamp(G.x + Math.sign(T.x - G.x) * 1.2, 0, LW - 1); G.ty = clamp(G.y + Math.sign(T.y - G.y) * 1.2, 0, LH - 1); } else { G.tx = clamp(G.x + R.range(-3, 3), 0, LW - 1); G.ty = clamp(G.y + R.range(-2, 2), 0, LH - 1); } }
        const dx = G.tx - G.x, dy = G.ty - G.y, d = Math.hypot(dx, dy) || 1; G.x += dx / d * Math.min(spd, d); G.y += dy / d * Math.min(spd, d);
        S.p.forEach((P, i) => { if (P.spook > 0 || P.inv > 0) return; if (Math.hypot(P.x - G.x, P.y - G.y) < 0.6) { P.spook = 1.2; if (P.keys > 0) { P.keys--; S.keys.push({ x: Math.round(P.x), y: Math.round(P.y) }); } MGH.pop('BOO!', LOX + P.x * LC + 24, LOY + P.y * LC, '#c8d8ff', 24); if (!m.bot(i)) Sfx.bad(); } }); });
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = v.ay = 0; v.b = false; if (P.spook > 0) return;
      const ghostNear = S.gh.find(G => G.stun <= 0 && Math.hypot(G.x - P.x, G.y - P.y) < 2.2);
      if (ghostNear && P.fcd <= 0 && Math.random() < 0.08) v.b = pulse(m, i, 'b');
      if (P.x !== P.tx || P.y !== P.ty) return;
      // BFS to nearest key, avoiding cells next to visible ghosts
      const prev = new Map(), key = (x, y) => y * LW + x, q = [[P.tx, P.ty]]; prev.set(key(P.tx, P.ty), -1); let goal = null;
      const bad = (x, y) => S.gh.some(G => G.stun <= 0 && Math.hypot(G.x - x, G.y - y) < 1.4);
      while (q.length) { const [x, y] = q.shift(); if (S.keys.some(k => k.x === x && k.y === y)) { goal = [x, y]; break; }
        for (let d = 0; d < 4; d++) { if (!this.open(S, x, y, d)) continue; const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; if (prev.has(key(nx, ny)) || bad(nx, ny)) continue; prev.set(key(nx, ny), [x, y, d]); q.push([nx, ny]); } }
      if (!goal) return; let c = goal, d = -1; while (true) { const pv = prev.get(key(c[0], c[1])); if (pv === -1) break; d = pv[2]; if (pv[0] === P.tx && pv[1] === P.ty) break; c = [pv[0], pv[1]]; }
      if (d >= 0 && Math.random() > 0.05 * i) { v.ax = DIRS[d][0]; v.ay = DIRS[d][1]; }
    },
    score(m, S) { return S.p.map(P => P.keys); },
    hud(m, S, i) { return `🔑 ${S.p[i].keys}`; },
    draw(m, S, g) {
      const t = m.t, cx = x => LOX + x * LC + LC / 2, cy = y => LOY + y * LC + LC / 2;
      g.fillStyle = '#3a3448'; g.fillRect(0, 40, 1280, 680);
      g.fillStyle = '#5a5068'; g.fillRect(LOX, LOY, LW * LC, LH * LC);
      g.strokeStyle = '#1a1424'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
      for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const w = S.W[y][x], X = LOX + x * LC, Y = LOY + y * LC; if (w[3]) { g.moveTo(X, Y); g.lineTo(X + LC, Y); } if (w[2]) { g.moveTo(X, Y); g.lineTo(X, Y + LC); } if (x === LW - 1 && w[0]) { g.moveTo(X + LC, Y); g.lineTo(X + LC, Y + LC); } if (y === LH - 1 && w[1]) { g.moveTo(X, Y + LC); g.lineTo(X + LC, Y + LC); } }
      g.stroke(); g.lineCap = 'butt';
      S.keys.forEach(k => { const x = cx(k.x), y = cy(k.y) + Math.sin(t * 4 + k.x) * 2; g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(x - 6, y, 7, 0, 7); g.fill(); g.fillRect(x - 2, y - 2, 16, 4); g.fillRect(x + 8, y, 3, 7); g.fillStyle = '#5a5068'; g.beginPath(); g.arc(x - 6, y, 3, 0, 7); g.fill(); });
      S.gh.forEach(G => { const x = cx(G.x), y = cy(G.y) + Math.sin(t * 3) * 4; g.globalAlpha = G.stun > 0 ? 0.5 : 0.9; g.fillStyle = '#e8f0ff'; g.beginPath(); g.arc(x, y - 6, 18, Math.PI, 0); g.lineTo(x + 18, y + 16); for (let q = 0; q < 4; q++) g.lineTo(x + 18 - (q + 0.5) * 9, y + 16 - (q % 2 ? 0 : 7)); g.lineTo(x - 18, y + 16); g.closePath(); g.fill(); g.fillStyle = '#1a1a3a'; g.beginPath(); g.arc(x - 7, y - 6, 4, 0, 7); g.arc(x + 7, y - 6, 4, 0, 7); g.fill(); g.globalAlpha = 1; if (G.stun > 0) MGH.text(g, '✦', x, y - 30, 16, '#ffe680', 'center', 'bold'); });
      S.p.forEach((P, i) => { if (P.spook > 0 && Math.sin(t * 30) > 0) return; if (P.inv > 0 && Math.sin(t * 20) > 0.5) return; const x = cx(P.x), y = cy(P.y); hero(g, m, i, x, y + 18, 13, P.spook > 0 ? 'scared' : 'nervous', {}); g.fillStyle = '#ffd86a'; g.beginPath(); g.arc(x + 12, y - 4, 5, 0, 7); g.fill(); });
      // darkness with lantern holes
      const D = S.dark || (S.dark = document.createElement('canvas')); D.width = 1280; D.height = 720; const d = D.getContext('2d');
      d.fillStyle = 'rgba(4,2,12,0.97)'; d.fillRect(0, 40, 1280, 680); d.globalCompositeOperation = 'destination-out';
      S.p.forEach((P, i) => { const r = P.flare > 0 ? 250 : 92 + Math.sin(t * 9 + i) * 3, x = cx(P.x), y = cy(P.y), gr = d.createRadialGradient(x, y, r * 0.35, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill(); });
      S.keys.forEach(k => { const x = cx(k.x), y = cy(k.y), gr = d.createRadialGradient(x, y, 2, x, y, 22); gr.addColorStop(0, 'rgba(0,0,0,0.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, 22, 0, 7); d.fill(); });
      d.globalCompositeOperation = 'source-over'; g.drawImage(D, 0, 0);
      S.p.forEach((P, i) => { const x = cx(P.x), y = cy(P.y); MGH.glow(g, x + 12, y - 4, 26, 'rgba(255,210,100,0.25)'); g.strokeStyle = m.players[i].color; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 22, 0, 7); g.stroke(); });
      // home corners
      S.p.forEach((P, i) => { g.fillStyle = m.players[i].color; g.globalAlpha = 0.5; g.fillRect(LOX + P.hx * LC + 4, LOY + P.hy * LC + 4, 10, 10); g.globalAlpha = 1; });
    },
  });

  // ====================================================================== SKY COURIER — fly parcels to rooftop pads; gentle landings score more
  const QW = 640, QH = 340, QG = 326;
  const bAt = (() => { const cache = new Map(); return k => { if (!cache.has(k)) { const s = Math.sin(k * 127.1) * 43758.5453, r = s - Math.floor(s), s2 = Math.sin(k * 311.7) * 43758.5453, r2 = s2 - Math.floor(s2); cache.set(k, { x: k * 170, w: 130 + r2 * 30, h: 70 + r * 150, col: ['#6a7a9a', '#8a6a7a', '#7a8a6a', '#9a8a6a', '#5a6a8a'][Math.floor(r2 * 5)] }); } return cache.get(k); }; })();
  const roofY = b => QG - b.h;
  MG.def({
    id: 'skycourier', name: 'Sky Courier', type: 'Skill', controls: 'Up/down climb · hold A throttle · B slow down', dur: 75,
    rows: [['stick', 'Up / down to climb and dive'], ['a', 'Hold for throttle'], ['b', 'Air brake / flaps to slow down']],
    how: 'Fly your biplane over the rooftops and deliver parcels to the glowing landing pad. Touch down gently for big points: SLOW and LEVEL is a PERFECT landing (+3), a bit fast is +2, a bumpy one +1. Come in too fast or too steep and you crash! Bumping into other buildings bounces you and wastes time. After each delivery you take off for the next pad. Most points wins!',
    wins: 'Most delivery points.',
    init(m, S) { S.p = [0, 1, 2, 3].map(() => ({ x: 80, y: 120, vx: 220, vy: 0, pts: 0, n: 0, pad: 5, stun: 0, sit: 0, msg: '', msgT: 0, tilt: 0 })); S.p.forEach(P => this.nextPad(P, 0)); },
    nextPad(P, from) { let k = Math.floor(from / 170) + 5 + R.int(0, 3); for (let n = 0; n < 8 && bAt(k - 1).h > bAt(k).h + 10; n++) k++; P.pad = k; },
    update(m, S, dt) {
      S.p.forEach((P, i) => { const a = m.axis(i); P.msgT = Math.max(0, P.msgT - dt); P.stun = Math.max(0, P.stun - dt);
        if (P.sit > 0) { P.sit -= dt; if (P.sit <= 0) { P.vy = -160; P.vx = 200; P.y -= 6; } return; }
        if (P.stun > 0) { P.vy += 600 * dt; P.y = Math.min(P.y + P.vy * dt, 300); if (P.stun <= dt) { P.y = 80; P.vy = 0; P.vx = 220; } return; }
        const tgt = m.held(i, 'a') ? 360 : m.held(i, 'b') ? 110 : 220; P.vx += (tgt - P.vx) * Math.min(1, dt * 1.4);
        const sink = P.vx < 170 ? (170 - P.vx) * 1.1 : 0, wantVy = (Math.abs(a.y) > 0.2 ? a.y : 0) * 210 + sink; P.vy += (wantVy - P.vy) * Math.min(1, dt * 3);
        P.x += P.vx * dt; P.y = Math.max(30, P.y + P.vy * dt); P.tilt = Math.atan2(P.vy, P.vx);
        // buildings
        const k0 = Math.floor((P.x - 60) / 170); for (let k = k0; k <= k0 + 1; k++) { const b = bAt(k), ry = roofY(b); if (P.x + 30 < b.x || P.x - 30 > b.x + b.w) continue;
          if (P.y + 12 >= ry) { const prevY = P.y - P.vy * dt + 12;
            if (prevY <= ry + 6) { // touched the roof from above
              if (k === P.pad && P.vy > -10) { const perfect = P.vx < 190 && Math.abs(P.vy) < 90, good = P.vx < 260 && Math.abs(P.vy) < 160, ok = P.vx < 320 && Math.abs(P.vy) < 220;
                if (ok) { const v = perfect ? 3 : good ? 2 : 1; P.pts += v; P.n++; P.msg = perfect ? 'PERFECT +3' : good ? 'NICE +2' : 'BUMPY +1'; P.msgT = 1.4; P.sit = 0.8; P.y = ry - 12; P.vy = 0; P.vx = 0; this.nextPad(P, P.x); if (!m.bot(i)) (perfect ? Sfx.star : Sfx.coin)(); continue; }
                P.msg = 'TOO FAST! CRASH'; P.msgT = 1.4; P.stun = 1.4; P.vy = 0; if (!m.bot(i)) Sfx.boom(); continue; }
              P.y = ry - 14; P.vy = -200; P.vx = Math.max(140, P.vx * 0.8); P.msg = 'wrong roof!'; P.msgT = 0.8; }
            else { P.msg = 'BONK!'; P.msgT = 1; P.stun = 1.2; P.vy = 0; if (!m.bot(i)) Sfx.bad(); } } }
        { const pb = bAt(P.pad); if (P.x > pb.x + pb.w + 160) { this.nextPad(P, P.x); P.msg = 'missed the pad!'; P.msgT = 1.2; } }
        if (P.y > QG - 12) { P.msg = 'CRASH!'; P.msgT = 1; P.stun = 1.2; P.vy = 0; } });
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ay = 0; v.a = v.b = false; if (P.sit > 0 || P.stun > 0) return;
      const pb = bAt(P.pad), ry = roofY(pb), padC = pb.x + pb.w * 0.45, dist = padC - P.x, over = P.x > pb.x + 4 && P.x < pb.x + pb.w - 8;
      let top = QG; for (let k = Math.floor((P.x - 40) / 170); k <= Math.floor((P.x + 420) / 170) + 1; k++) { const b = bAt(k); if (k === P.pad) break; if (b.x + b.w > P.x - 40) top = Math.min(top, roofY(b)); }
      const clearY = top - 34 - i * 4, sl = 0.28 + i * 0.05;
      let ty;
      if (dist > 420) { v.a = true; ty = Math.min(clearY, ry - 60); }
      else { v.b = P.vx > 172 + i * 6; ty = over ? ry : Math.min(clearY, ry - 14 - Math.max(0, pb.x - P.x) * sl); }
      const e = ty - P.y; v.ay = over ? (e > 30 ? 0.5 : 0.2) : clamp(e / 40, -1, 0.8);
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { return `📦 ${S.p[i].pts}`; },
    draw(m, S, g) {
      const t = m.t;
      S.p.forEach((P, i) => { const ox = (i % 2) * QW, oy = 40 + Math.floor(i / 2) * QH, cam = P.x - 200, col = m.players[i].color;
        g.save(); g.beginPath(); g.rect(ox, oy, QW, QH); g.clip(); g.translate(ox, oy);
        g.fillStyle = MGH.grad(g, 0, QH, ['#6ab8ff', '#cfeaff']); g.fillRect(0, 0, QW, QH);
        for (let k = 0; k < 5; k++) { const x = ((k * 230 - cam * 0.3) % 1150 + 1150) % 1150 - 150; g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(x, 50 + (k % 3) * 28, 20, 0, 7); g.arc(x + 22, 44 + (k % 3) * 28, 26, 0, 7); g.arc(x + 46, 50 + (k % 3) * 28, 18, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(80,100,140,0.35)'; for (let x = -((cam * 0.5) % 90); x < QW; x += 90) g.fillRect(x, QG - 60 - ((x + Math.floor(cam * 0.5 / 90) * 90) % 5) * 10, 70, 100);
        for (let k = Math.floor(cam / 170) - 1; k <= Math.floor((cam + QW) / 170) + 1; k++) { const b = bAt(k), x = b.x - cam, ry = roofY(b);
          g.fillStyle = b.col; g.fillRect(x, ry, b.w, b.h + 20); g.fillStyle = Char.shade(b.col, -0.25); g.fillRect(x, ry, b.w, 6);
          for (let wy = ry + 16; wy < QG - 14; wy += 26) for (let wx = x + 12; wx < x + b.w - 16; wx += 24) { g.fillStyle = (wx + wy + k) % 3 ? '#ffe9a8' : '#3a4a6a'; g.fillRect(wx, wy, 12, 14); }
          if (k === P.pad) { MGH.glow(g, x + b.w / 2, ry, 60, 'rgba(255,230,80,0.45)'); g.fillStyle = '#3a3a3a'; g.fillRect(x + 8, ry - 4, b.w - 16, 6); g.fillStyle = '#ffe04a'; for (let q = x + 12; q < x + b.w - 16; q += 18) g.fillRect(q, ry - 4, 9, 6); MGH.text(g, '📦', x + b.w / 2, ry - 18 + Math.sin(t * 5) * 4, 20, '#fff', 'center', 'bold'); } }
        g.fillStyle = '#4a4a52'; g.fillRect(0, QG, QW, QH - QG);
        // pad arrow when off-screen
        const pb = bAt(P.pad), px = pb.x + pb.w / 2 - cam; if (px > QW - 10) { MGH.text(g, `▶ ${Math.round((pb.x - P.x) / 10)}m`, QW - 60, 60, 16, '#ffe04a', 'center', 'bold'); }
        // plane
        const x = P.x - cam, y = P.y; g.save(); g.translate(x, y); g.rotate(P.stun > 0 ? t * 8 : P.tilt * 0.8);
        g.fillStyle = col; g.fillRect(-28, -6, 50, 14); g.fillStyle = Char.shade(col, -0.3); g.fillRect(-10, -18, 26, 5); g.fillRect(-10, 10, 26, 5); g.fillRect(-30, -14, 8, 10); g.strokeStyle = '#444'; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -14); g.lineTo(-4, 10); g.moveTo(12, -14); g.lineTo(12, 10); g.stroke();
        g.fillStyle = '#ccc'; g.fillRect(22, -12 + Math.sin(t * 60) * 10, 4, 24); g.restore();
        hero(g, m, i, x + 4, y - 2, 9, P.stun > 0 ? 'dizzy' : 'determined', { headOnly: true });
        if (P.msgT > 0) MGH.text(g, P.msg, x, y - 34, 16, P.msg.includes('CRASH') || P.msg.includes('BONK') ? '#ff6a6a' : '#ffe680', 'center', 'bold');
        // speed / landing gauge
        const good = P.vx < 190 && Math.abs(P.vy) < 90; g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(QW - 130, QH - 30, 120, 20); MGH.text(g, `${good ? '🟢' : P.vx < 260 ? '🟡' : '🔴'} speed ${Math.round(P.vx)}`, QW - 70, QH - 15, 13, '#fff', 'center', 'bold');
        g.restore();
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(ox, oy, QW, 26); MGH.text(g, `${m.players[i].name}  📦 ${P.pts} pts  (${P.n} delivered)`, ox + 12, oy + 19, 16, col, 'left', 'bold');
        g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(ox, oy, QW, QH); });
    },
  });

  // ====================================================================== PIXEL PAINTER RACE — copy the picture tile by tile; splat rivals
  const PN = 8, PCOLS = ['#ffffff', '#e84a4a', '#ffd84a', '#4a8ae8', '#3a3a3a', '#5ac85a'];
  const PICS = [
    ['00011000', '00111100', '01111110', '11411411', '11111111', '01122110', '00111100', '00011000'],
    ['00000000', '03300330', '33333333', '33333333', '03333330', '00333300', '00033000', '00000000'].map(r => r.replace(/3/g, '1')),
    ['00055000', '00555500', '05555550', '55555555', '00044000', '00044000', '00044000', '00000000'],
    ['22000022', '22200222', '02222220', '00244200', '00244200', '02222220', '22200222', '22000022'],
    ['33333333', '30000003', '30222203', '30200203', '30200203', '30222203', '30000003', '33333333'],
    ['00444400', '04222240', '42422424', '42222224', '42122124', '42211224', '04222240', '00444400'],
  ];
  MG.def({
    id: 'pixelpainter', name: 'Pixel Painter Race', type: 'Arcade', controls: 'Move cursor + A paint + B next colour', dur: 90,
    rows: [['stick', 'Move your brush'], ['a', 'Paint the tile'], ['b', 'Switch to the next colour']],
    how: 'Copy the picture onto your own canvas! Move your brush, pick the colour with B and paint with A. Every tile that matches scores. Grab the paint pots that pop up on your canvas: a 🪣 bucket instantly fixes a whole row, and a 💥 splat pot flings a messy splash of paint onto a rival\'s canvas! First to finish the picture wins — otherwise most matching tiles when time runs out.',
    wins: 'First to finish, or most matching tiles.',
    init(m, S) { S.pic = R.pick(PICS).map(r => r.split('').map(Number)); S.cols = [...new Set(S.pic.flat())].sort((a, b) => a - b);
      S.p = [0, 1, 2, 3].map(() => ({ c: Array.from({ length: PN }, () => Array(PN).fill(-1)), x: 0, y: 0, brush: 0, rep: 0, item: null, itT: R.range(5, 9), done: 0, flash: 0 })); S.nd = 0; },
    correct(S, P) { let n = 0; for (let y = 0; y < PN; y++) for (let x = 0; x < PN; x++) if (P.c[y][x] === S.pic[y][x]) n++; return n; },
    update(m, S, dt) {
      if (S.nd >= 1 && (S.after = (S.after || 0) + dt) > 1.5) { m.finish(this.score(m, S)); return; }
      S.p.forEach((P, i) => { if (P.done) return; P.flash = Math.max(0, P.flash - dt); const a = m.axis(i), d = stickDir(a);
        if (d >= 0) { P.rep -= dt; if (P.rep <= 0 || P.lastD !== d) { P.x = clamp(P.x + DIRS[d][0], 0, PN - 1); P.y = clamp(P.y + DIRS[d][1], 0, PN - 1); P.rep = P.lastD === d ? 0.11 : 0.24; } } else P.rep = 0; P.lastD = d;
        if (m.pressed(i, 'b')) { P.brush = (P.brush + 1) % S.cols.length; if (!m.bot(i)) Sfx.tone(600 + P.brush * 80, 0.04, 'sine', 0.03); }
        P.itT -= dt; if (!P.item && P.itT <= 0) { P.item = { x: R.int(0, PN - 1), y: R.int(0, PN - 1), k: Math.random() < 0.5 ? 'bucket' : 'splat', t: 6 }; } if (P.item) { P.item.t -= dt; if (P.item.t <= 0) { P.item = null; P.itT = R.range(4, 8); } }
        if (m.pressed(i, 'a')) {
          if (P.item && P.item.x === P.x && P.item.y === P.y) { const it = P.item; P.item = null; P.itT = R.range(6, 10);
            if (it.k === 'bucket') { for (let x = 0; x < PN; x++) P.c[P.y][x] = S.pic[P.y][x]; MGH.pop('ROW FIXED!', 0, 0, '#fff', 1); if (!m.bot(i)) Sfx.star(); }
            else { const rivals = S.p.map((Q, j) => j).filter(j => j !== i && !S.p[j].done), j = rivals.sort((a2, b2) => this.correct(S, S.p[b2]) - this.correct(S, S.p[a2]))[0]; if (j !== undefined) { const Q = S.p[j], cx = R.int(1, PN - 2), cy = R.int(1, PN - 2), col = R.pick(S.cols); for (let yy = cy - 1; yy <= cy + 1; yy++) for (let xx = cx - 1; xx <= cx + 1; xx++) if (Math.random() < 0.8) Q.c[yy][xx] = col; Q.flash = 0.8; Sfx.boom(); } } }
          else { P.c[P.y][P.x] = S.cols[P.brush]; if (!m.bot(i)) Sfx.tone(300 + S.cols[P.brush] * 60, 0.05, 'triangle', 0.04); } }
        if (this.correct(S, P) === PN * PN) { P.done = ++S.nd; Sfx.star(); } });
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = v.ay = 0; v.a = v.b = false; if (P.done) return;
      P.think = (P.think || 0) - dt; if (P.think > 0) return; P.think = 0.16 + i * 0.03 + Math.random() * 0.12;
      let T = null; if (P.item && Math.abs(P.item.x - P.x) + Math.abs(P.item.y - P.y) < 6) T = { x: P.item.x, y: P.item.y, item: true };
      if (!T) { let bd = 1e9; for (let y = 0; y < PN; y++) for (let x = 0; x < PN; x++) if (P.c[y][x] !== S.pic[y][x]) { const d = Math.abs(x - P.x) + Math.abs(y - P.y) + (S.pic[y][x] === S.cols[P.brush] ? 0 : 1.5); if (d < bd) { bd = d; T = { x, y }; } } }
      if (!T) return;
      if (T.x !== P.x) { v.ax = Math.sign(T.x - P.x); P.rep = 0; P.lastD = -1; return; } if (T.y !== P.y) { v.ay = Math.sign(T.y - P.y); P.rep = 0; P.lastD = -1; return; }
      if (!T.item && S.cols[P.brush] !== S.pic[T.y][T.x]) { v.b = pulse(m, i, 'b'); return; }
      v.a = pulse(m, i, 'a');
    },
    score(m, S) { return S.p.map(P => (P.done ? 1000 - P.done * 10 : this.correct(S, P))); },
    hud(m, S, i) { const P = S.p[i]; return P.done ? `🏁 ${ORD[P.done - 1]}` : `🎨 ${Math.round(this.correct(S, P) / 64 * 100)}%`; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = '#f0e6d2'; g.fillRect(0, 40, 1280, 680);
      // the model picture in the middle
      const MS = 16, mx = 640 - PN * MS / 2, my = 380 - PN * MS / 2 - 8; g.fillStyle = '#5a3a1a'; g.fillRect(mx - 10, my - 30, PN * MS + 20, PN * MS + 40); MGH.text(g, 'COPY THIS', 640, my - 12, 13, '#ffe680', 'center', 'bold');
      for (let y = 0; y < PN; y++) for (let x = 0; x < PN; x++) { g.fillStyle = PCOLS[S.pic[y][x]]; g.fillRect(mx + x * MS, my + y * MS, MS, MS); }
      S.p.forEach((P, i) => { const C = 36, ox = i % 2 ? 1280 - 40 - PN * C : 40, oy = 40 + 26 + Math.floor(i / 2) * 340 + 14, col = m.players[i].color, sh = P.flash > 0 ? Math.sin(t * 60) * 4 : 0;
        g.fillStyle = col; g.fillRect(ox - 8 + sh, oy - 8, PN * C + 16, PN * C + 16);
        for (let y = 0; y < PN; y++) for (let x = 0; x < PN; x++) { const c = P.c[y][x]; g.fillStyle = c < 0 ? ((x + y) % 2 ? '#ddd' : '#e8e8e8') : PCOLS[c]; g.fillRect(ox + x * C + sh, oy + y * C, C, C); if (c >= 0 && c !== S.pic[y][x]) { g.strokeStyle = 'rgba(255,0,0,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(ox + x * C + 6 + sh, oy + y * C + 6); g.lineTo(ox + x * C + C - 6 + sh, oy + y * C + C - 6); g.stroke(); } }
        g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; for (let k = 0; k <= PN; k++) { g.beginPath(); g.moveTo(ox + k * C + sh, oy); g.lineTo(ox + k * C + sh, oy + PN * C); g.moveTo(ox + sh, oy + k * C); g.lineTo(ox + PN * C + sh, oy + k * C); g.stroke(); }
        if (P.item) MGH.text(g, P.item.k === 'bucket' ? '🪣' : '💥', ox + P.item.x * C + C / 2 + sh, oy + P.item.y * C + C * 0.72, 24, '#fff', 'center', 'bold');
        g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(ox + P.x * C + 2 + sh, oy + P.y * C + 2, C - 4, C - 4); g.strokeStyle = PCOLS[S.cols[P.brush]]; g.lineWidth = 2; g.strokeRect(ox + P.x * C + 5 + sh, oy + P.y * C + 5, C - 10, C - 10);
        // name + palette
        const lx = i % 2 ? ox - 170 : ox + PN * C + 24; hero(g, m, i, lx + 70, oy + 110, 26, P.done ? 'cheer' : P.flash > 0 ? 'angry' : 'determined', {});
        MGH.text(g, m.players[i].name, lx + 70, oy + 136, 16, col, 'center', 'bold'); MGH.text(g, P.done ? `🏁 ${ORD[P.done - 1]}` : `${Math.round(this.correct(S, P) / 64 * 100)}%`, lx + 70, oy + 158, 18, '#3a2a1a', 'center', 'bold');
        S.cols.forEach((c, k) => { const px = lx + 70 - S.cols.length * 13 + k * 26 + 13, py = oy + 186; g.fillStyle = PCOLS[c]; g.beginPath(); g.arc(px, py, 10, 0, 7); g.fill(); g.strokeStyle = k === P.brush ? '#111' : 'rgba(0,0,0,0.25)'; g.lineWidth = k === P.brush ? 4 : 1; g.stroke(); }); });
    },
  });
})();
