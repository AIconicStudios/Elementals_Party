'use strict';
// ======================================================================== RETRO PACK 1 — a shared tile engine + FRUIT DASH (duel race) + GOLD DIGGERS (4-player dig & trap)
// Tiles: '#' brick (diggable), '=' stone, 'H' ladder, '-' hand rope, 'T' spring, 'o' an open dug hole, ' ' air.
const TR = {
  TS: 40,
  build(w, h, spec) {
    const t = []; for (let r = 0; r < h; r++) t.push(Array(w).fill(' '));
    const set = (c, r, ch) => { if (c >= 0 && c < w && r >= 0 && r < h) t[r][c] = ch; };
    for (let c = 0; c < w; c++) set(c, h - 1, '=');
    Object.entries(spec.floors || {}).forEach(([r, segs]) => segs.forEach(([a, b]) => { for (let c = a; c <= b; c++) set(c, +r, '#'); }));
    (spec.stones || []).forEach(([r, a, b]) => { for (let c = a; c <= b; c++) set(c, r, '='); });
    (spec.ladders || []).forEach(([c, a, b]) => { for (let r = a; r < b; r++) set(c, r, 'H'); });
    (spec.ropes || []).forEach(([r, a, b]) => { for (let c = a; c <= b; c++) set(c, r, '-'); });
    (spec.springs || []).forEach(([c, r]) => set(c, r, 'T'));
    return { w, h, t, holes: {} };
  },
  at(M, c, r) { if (c < 0 || c >= M.w || r >= M.h) return '='; if (r < 0) return ' '; return M.t[r][c]; },
  solid(M, c, r) { const ch = this.at(M, c, r); return ch === '#' || ch === '=' || ch === 'T' || (ch === 'o' && M.holes[c + ',' + r] && M.holes[c + ',' + r].occ); },
  lad(M, c, r) { return this.at(M, c, r) === 'H'; },
  rope(M, c, r) { return this.at(M, c, r) === '-'; },
  ladTop(M, c, r) { return this.lad(M, c, r) && !this.lad(M, c, r - 1); },
  // one physics step for an entity {x, y (feet), w, h, vx, vy}; inp {x, y, jump}
  step(M, e, inp, dt, o = {}) {
    const TS = this.TS, sp = o.speed || 170, cs = o.climb || 140, G = 1500;
    e.ropeCD = Math.max(0, (e.ropeCD || 0) - dt);
    const c = Math.floor(e.x / TS), rb = Math.floor((e.y - 2) / TS), rm = Math.floor((e.y - e.h / 2) / TS);
    const lad = this.lad(M, c, rb) || this.lad(M, c, rm), under = this.lad(M, c, Math.floor((e.y + 2) / TS));
    if (!e.climb && ((inp.y < -0.5 && lad) || (inp.y > 0.5 && under && e.ground))) { e.climb = true; e.rope = false; }
    if (e.climb && !lad && !under) e.climb = false;
    e.ground = false;
    if (e.climb) {
      e.x += clamp(c * TS + TS / 2 - e.x, -320 * dt, 320 * dt);
      e.vy = Math.abs(inp.y) > 0.3 ? Math.sign(inp.y) * cs : 0;
      e.vx = Math.abs(inp.y) < 0.3 && Math.abs(inp.x) > 0.5 ? Math.sign(inp.x) * sp * 0.8 : 0;
      let ny = e.y + e.vy * dt;
      // the top of the ladder: step off and stand on it
      if (e.vy < 0 && !this.lad(M, c, Math.floor((ny - 2) / TS)) && this.lad(M, c, Math.floor((ny + 2) / TS))) { ny = Math.floor((ny + 2) / TS) * TS; e.climb = false; e.ground = true; e.vy = 0; }
      if (e.vy > 0 && this.solid(M, c, Math.floor(ny / TS))) { ny = Math.floor(ny / TS) * TS; e.climb = false; e.ground = true; e.vy = 0; }
      e.y = ny;
      if (e.vx) { const nx = e.x + e.vx * dt; if (!this.hitX(M, e, nx)) { e.x = nx; e.climb = false; } }
      return;
    }
    // hand ropes
    const rr = Math.floor((e.y - e.h + 6) / TS);
    if (!e.rope && e.ropeCD <= 0 && e.vy >= 0 && this.rope(M, c, rr) && !(inp.y > 0.5)) { e.rope = true; e.y = rr * TS + e.h - 2; e.vy = 0; }
    if (e.rope) {
      if (inp.y > 0.5) { e.rope = false; e.ropeCD = 0.35; }
      else {
        e.vx = clamp(inp.x, -1, 1) * sp; const nx = e.x + e.vx * dt;
        if (!this.hitX(M, e, nx)) e.x = nx;
        if (!this.rope(M, Math.floor(e.x / TS), rr)) e.rope = false;
        e.vy = 0; return;
      }
    }
    e.vx = clamp(inp.x, -1, 1) * sp;
    const nx = e.x + e.vx * dt; if (!this.hitX(M, e, nx)) e.x = nx;
    if (inp.jump && e.wasGround && o.jump) { e.vy = -o.jump; Sfx.tone(520, 0.05, 'triangle', 0.03, 300); }
    e.vy = Math.min(e.vy + G * dt, 900);
    let ny = e.y + e.vy * dt;
    const xs = [e.x - e.w / 2 + 2, e.x + e.w / 2 - 2];
    if (e.vy >= 0) {
      const r = Math.floor(ny / TS);
      if (r * TS >= e.y - 0.5) for (const x of xs) {
        const cc = Math.floor(x / TS);
        if (this.solid(M, cc, r) || (this.ladTop(M, cc, r) && !(inp.y > 0.5))) {
          ny = r * TS; e.ground = true;
          if (this.at(M, cc, r) === 'T' && o.spring) { e.vy = -o.spring; e.ground = false; e.boing = 0.3; Sfx.tone(300, 0.15, 'sine', 0.05, 900); } else e.vy = 0;
          break;
        }
      }
    } else {
      const r = Math.floor((ny - e.h) / TS);
      for (const x of xs) { const cc = Math.floor(x / TS); if (this.solid(M, cc, r)) { ny = (r + 1) * TS + e.h; e.vy = 0; e.bonk = { c: cc, r }; break; } }
    }
    e.y = ny; e.wasGround = e.ground;
  },
  hitX(M, e, nx) {
    const TS = this.TS, edge = nx + Math.sign(nx - e.x) * e.w / 2, cc = Math.floor(edge / TS);
    for (let y = e.y - e.h + 3; y <= e.y - 3; y += TS / 2) if (this.solid(M, cc, Math.floor(y / TS))) return true;
    return this.solid(M, cc, Math.floor((e.y - 3) / TS));
  },
  // ---- path finding over "places you can be"
  stand(M, c, r) { if (this.solid(M, c, r)) return false; return this.solid(M, c, r + 1) || this.lad(M, c, r + 1) || this.lad(M, c, r) || this.rope(M, c, r) || this.at(M, c, r + 1) === 'T'; },
  land(M, c, r) { let rr = r; while (rr < M.h - 1 && !this.stand(M, c, rr)) rr++; return rr; },
  nbrs(M, c, r) {
    const out = [];
    for (const d of [-1, 1]) { const nc = c + d; if (nc < 0 || nc >= M.w || this.solid(M, nc, r)) continue; out.push([nc, this.stand(M, nc, r) ? r : this.land(M, nc, r)]); }
    if (this.lad(M, c, r) && !this.solid(M, c, r - 1)) out.push([c, r - 1]);
    if (this.lad(M, c, r + 1)) out.push([c, r + 1]);
    if (this.rope(M, c, r) && !this.solid(M, c, r + 1)) out.push([c, this.land(M, c, r + 1)]);
    return out;
  },
  // first step toward the nearest cell where goal(c, r) is true; returns {c, r, dist} or null
  path(M, c0, r0, goal, block) {
    const key = (c, r) => r * M.w + c, prev = new Map([[key(c0, r0), null]]), q = [[c0, r0, 0]];
    for (let h = 0; h < q.length; h++) {
      const [c, r, d] = q[h];
      if ((c !== c0 || r !== r0) && goal(c, r)) { let cur = [c, r]; while (true) { const p = prev.get(key(cur[0], cur[1])); if (!p || (p[0] === c0 && p[1] === r0)) return { c: cur[0], r: cur[1], dist: d + 1, goal: [c, r] }; cur = p; } }
      for (const [nc, nr] of this.nbrs(M, c, r)) { const k = key(nc, nr); if (prev.has(k) || (block && block(nc, nr))) continue; prev.set(k, [c, r]); q.push([nc, nr, d + 1]); }
    }
    return null;
  },
  cell(e) { return [Math.floor(e.x / this.TS), Math.floor((e.y - 2) / this.TS)]; },
  // turn a path step into stick input
  steer(e, st) {
    const TS = this.TS, [c, r] = this.cell(e), cx = c * TS + TS / 2, inp = { x: 0, y: 0 };
    if (!st) return inp;
    if (st.r < r && st.c === c) { inp.y = -1; inp.x = clamp((cx - e.x) / 8, -1, 1) * 0.3; }
    else if (st.r > r && st.c === c) { inp.y = 1; if (Math.abs(cx - e.x) > 4) inp.x = clamp((cx - e.x) / 8, -1, 1); }
    else inp.x = Math.sign(st.c - c) || clamp((cx - e.x) / 8, -1, 1);
    return inp;
  },
  // ---- art
  drawTiles(g, M, ox, oy, th, t) {
    const TS = this.TS;
    for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) {
      const ch = M.t[r][c], x = ox + c * TS, y = oy + r * TS;
      if (ch === '#') { g.fillStyle = th.brick; g.fillRect(x, y, TS, TS); g.fillStyle = th.brickL; g.fillRect(x, y, TS, 4); g.strokeStyle = th.mortar; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, TS - 2, TS - 2); g.beginPath(); g.moveTo(x, y + TS / 2); g.lineTo(x + TS, y + TS / 2); g.moveTo(x + TS / 2, y + 1); g.lineTo(x + TS / 2, y + TS / 2); g.moveTo(x + TS / 4, y + TS / 2); g.lineTo(x + TS / 4, y + TS - 1); g.moveTo(x + TS * 0.75, y + TS / 2); g.lineTo(x + TS * 0.75, y + TS - 1); g.stroke(); }
      else if (ch === '=') { g.fillStyle = th.stone; g.fillRect(x, y, TS, TS); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 3, y + 3, TS - 6, 5); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, TS - 2, TS - 2); }
      else if (ch === 'T') { g.fillStyle = th.stone; g.fillRect(x, y + 14, TS, TS - 14); g.strokeStyle = '#c0c0c8'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(x + 8 + (k % 2) * 24, y + 14 - k * 2); g.stroke(); g.fillStyle = '#e8432a'; MGH.rr(g, x + 4, y + 0, TS - 8, 6, 3); g.fill(); }
      else if (ch === 'H') { g.strokeStyle = th.ladder; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 9, y); g.lineTo(x + 9, y + TS); g.moveTo(x + TS - 9, y); g.lineTo(x + TS - 9, y + TS); g.stroke(); g.lineWidth = 3; g.beginPath(); for (let k = 0; k < 3; k++) { g.moveTo(x + 9, y + 7 + k * 13); g.lineTo(x + TS - 9, y + 7 + k * 13); } g.stroke(); }
      else if (ch === '-') { g.strokeStyle = th.rope; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + 5); g.lineTo(x + TS, y + 5); g.stroke(); }
      else if (ch === 'o') { const hl = M.holes[c + ',' + r]; if (hl && hl.t < 0.6) { const k = 1 - hl.t / 0.6; g.fillStyle = th.brick; g.fillRect(x, y + TS * (1 - k), TS, TS * k); } if (hl && hl.t > 4.6) { const k = (hl.t - 4.6) / 0.4; g.fillStyle = th.brick; g.fillRect(x, y + TS * (1 - k), TS, TS * k); g.fillStyle = 'rgba(255,200,120,0.8)'; for (let q = 0; q < 4; q++) g.fillRect(x + 6 + q * 8, y + TS * (1 - k) - 4 - ((q * 7 + hl.t * 60) % 10), 4, 4); } g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y, TS, 3); }
    }
  },
};

(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };
  const look = e => ({ x: e.vx > 5 ? 1 : e.vx < -5 ? -1 : (e.face || 1), y: e.climb ? -1 : 0 });
  const walkK = e => (e.ground && Math.abs(e.vx) > 5) || (e.climb && e.vy) ? 1 : 0;

  // ====================================================================== FRUIT DASH — a one-on-one race: pick every fruit, then run home
  const FW = 16, FH = 14, FY = 110, TH1 = { brick: '#c8885a', brickL: '#e8b080', mortar: 'rgba(90,50,20,0.45)', stone: '#7a8a9a', ladder: '#8a5a2a', rope: '#e8d8a0' };
  const FLAYOUTS = [
    { floors: { 10: [[0, 5], [8, 15]], 7: [[0, 10], [13, 15]], 4: [[2, 13]] }, ladders: [[3, 10, 13], [12, 10, 13], [6, 7, 10], [14, 7, 10], [9, 4, 7], [4, 4, 7]], springs: [[7, 13]], ropes: [[6, 11, 12]],
      fruit: [[1, 12], [14, 12], [1, 9], [15, 6], [7, 6], [3, 3]], house: [12, 3], start: [1, 12], nut: [8, 3] },
    { floors: { 10: [[0, 6], [9, 15]], 7: [[3, 12]], 4: [[0, 4], [7, 15]] }, ladders: [[1, 10, 13], [14, 10, 13], [5, 7, 10], [10, 7, 10], [8, 4, 7], [3, 4, 7]], springs: [[8, 13]], ropes: [[3, 5, 6]],
      fruit: [[15, 12], [0, 9], [15, 9], [4, 6], [11, 6], [14, 3]], house: [1, 3], start: [14, 12], nut: [8, 6] },
    { floors: { 10: [[2, 13]], 7: [[0, 4], [7, 8], [11, 15]], 4: [[1, 7], [10, 14]] }, ladders: [[2, 10, 13], [13, 10, 13], [3, 7, 10], [12, 7, 10], [7, 7, 10], [5, 4, 7], [12, 4, 7]], springs: [[0, 13], [15, 13]], ropes: [[6, 5, 6], [6, 9, 10], [3, 8, 9]],
      fruit: [[8, 12], [2, 9], [13, 9], [0, 6], [15, 6], [7, 3]], house: [13, 3], start: [8, 12], nut: [3, 3] },
  ];
  const FRUITS = ['🍎', '🍌', '🍇', '🍓', '🍒', '🍑'];
  MG.def({
    id: 'fruitdash', name: 'Fruit Dash', type: 'Duel', mode: 'duel', controls: 'Move + A jump', dur: 150,
    rows: [['pad', 'Run · climb ladders'], ['a', 'Jump (over the grump!)']],
    how: 'A race, one on one! You each have the same level. Grab every piece of fruit, then run into your little house to win the round. Climb ladders, hang from ropes, and land on a SPRING to fly up high. A grumpy nut chases you — jump over it, or it knocks you back to the start. First to win 2 rounds wins!',
    wins: 'First to win 2 rounds.',
    init(m, S) { S.on = DU.pair(m); S.wins = [0, 0]; S.round = 0; this.newRound(S); },
    newRound(S) {
      const L = FLAYOUTS[S.round % FLAYOUTS.length]; S.L = L; S.wait = 1.2; S.roundWin = -1;
      S.side = [0, 1].map(() => {
        const M = TR.build(FW, FH, L);
        return { M, fruit: L.fruit.map(([c, r], k) => ({ c, r, got: false, ic: FRUITS[k % 6] })), p: this.ent(L.start), nut: Object.assign(this.ent(L.nut), { w: 26, h: 26 }), bonk: 0, nutT: 0, nst: null, bst: null, bT: 0 };
      });
    },
    ent([c, r]) { return { x: c * 40 + 20, y: (r + 1) * 40, w: 24, h: 32, vx: 0, vy: 0, face: 1 }; },
    update(m, S, dt) {
      if (S.wait > 0) { S.wait -= dt; return; }
      if (S.roundWin >= 0) { S.after -= dt; if (S.after <= 0) { if (Math.max(...S.wins) >= 2) m.finish(this.score(m, S)); else { S.round++; this.newRound(S); } } return; }
      for (let k = 0; k < 2; k++) {
        const i = S.on[k], D = S.side[k], P = D.p, M = D.M;
        if (D.bonk > 0) { D.bonk -= dt; if (D.bonk <= 0) { Object.assign(P, this.ent(S.L.start)); } continue; }
        const a = m.axis(i); if (Math.abs(a.x) > 0.3) P.face = Math.sign(a.x);
        TR.step(M, P, { x: a.x, y: a.y, jump: m.pressed(i, 'a') }, dt, { speed: 175, jump: 520, spring: 960 });
        P.boing = Math.max(0, (P.boing || 0) - dt);
        // fruit and the house
        for (const f of D.fruit) if (!f.got && Math.abs(P.x - (f.c * 40 + 20)) < 24 && Math.abs(P.y - 16 - (f.r * 40 + 20)) < 28) { f.got = true; Sfx.coin(); MGH.burst(k * 640 + f.c * 40 + 20, FY + f.r * 40 + 20, '#ffe680', 10); }
        const open = D.fruit.every(f => f.got), hx = S.L.house[0] * 40 + 20, hy = (S.L.house[1] + 1) * 40;
        if (open && Math.abs(P.x - hx) < 22 && Math.abs(P.y - hy) < 20) { S.roundWin = k; S.wins[k]++; S.after = 2.4; Sfx.win(); MGH.pop('HOME!', k * 640 + hx, FY + hy - 60, '#ffe680', 40); return; }
        // the grumpy nut walks toward you
        const N = D.nut; D.nutT -= dt;
        if (D.nutT <= 0) { D.nutT = 0.35; const [pc, pr] = TR.cell(P), [nc, nr] = TR.cell(N); D.nst = TR.path(M, nc, nr, (c, r) => c === pc && r === pr); }
        const ni = TR.steer(N, D.nst); if (!D.nst) { const [nc] = TR.cell(N); ni.x = Math.sign(P.x - N.x); }
        TR.step(M, N, ni, dt, { speed: 92, climb: 95 }); if (Math.abs(N.vx) > 5) N.face = Math.sign(N.vx);
        if (Math.abs(N.x - P.x) < 22 && Math.abs((N.y - 13) - (P.y - 16)) < 24) { D.bonk = 1.1; Sfx.bad(); MGH.burst(k * 640 + P.x, FY + P.y - 16, '#ff9a9a', 14); Object.assign(N, this.ent(S.L.nut), { w: 26, h: 26 }); }
      }
    },
    bot(m, S, i, dt) {
      const v = m.vin[i]; v.a = false; v.ax = 0; v.ay = 0;
      const k = S.on.indexOf(i); if (k < 0 || S.wait > 0 || S.roundWin >= 0) return;
      const D = S.side[k], P = D.p, M = D.M; if (D.bonk > 0) return;
      D.bT -= dt;
      if (D.bT <= 0) {
        D.bT = R.range(0.2, 0.4);
        const [c, r] = TR.cell(P), left = D.fruit.filter(f => !f.got), [nc, nr] = TR.cell(D.nut);
        const goal = left.length ? (cc, rr) => left.some(f => f.c === cc && f.r === rr) : (cc, rr) => cc === S.L.house[0] && rr === S.L.house[1];
        D.bst = TR.path(M, c, r, goal, (cc, rr) => Math.abs(cc - nc) <= 1 && Math.abs(rr - nr) <= 1) || TR.path(M, c, r, goal);
      }
      const inp = TR.steer(P, D.bst); v.ax = inp.x; v.ay = inp.y;
      // hop over the nut when it is close in front
      const N = D.nut; if (P.ground && Math.abs(N.y - P.y) < 20 && Math.abs(N.x - P.x) < 70 && Math.sign(N.x - P.x) === Math.sign(P.vx || N.x - P.x) && Math.random() < 0.5) v.a = true;
    },
    score(m, S) { return DU.scores(m, S.wins[0] * 10 + S.side[0].fruit.filter(f => f.got).length * 0.1, S.wins[1] * 10 + S.side[1].fruit.filter(f => f.got).length * 0.1); },
    hud(m, S, i) { const k = S.on.indexOf(i); return DU.hud(m, i, k < 0 ? '' : `${S.wins[k]} wins`); },
    draw(m, S, g) {
      for (let k = 0; k < 2; k++) {
        const D = S.side[k], i = S.on[k], ox = k * 640, pl = m.players[i];
        g.save(); g.beginPath(); g.rect(ox, 40, 640, 680); g.clip();
        g.fillStyle = MGH.grad(g, 40, 720, ['#8fd0ff', '#d8f4ff']); g.fillRect(ox, 40, 640, 680);
        MGH.cloud(g, ox + (m.t * 15 + k * 200) % 760 - 60, 80, 0.6);
        g.fillStyle = '#9ad86a'; g.beginPath(); g.ellipse(ox + 160, 690, 260, 90, 0, Math.PI, 0); g.ellipse(ox + 520, 700, 240, 80, 0, Math.PI, 0); g.fill();
        g.translate(ox, FY);
        TR.drawTiles(g, D.M, 0, 0, TH1, m.t);
        // the house
        const [hc, hr] = S.L.house, hx = hc * 40 + 20, hy = (hr + 1) * 40, open = D.fruit.every(f => f.got);
        g.fillStyle = '#f4e0c0'; g.fillRect(hx - 22, hy - 34, 44, 34); g.fillStyle = '#d8432a'; g.beginPath(); g.moveTo(hx - 28, hy - 32); g.lineTo(hx, hy - 56); g.lineTo(hx + 28, hy - 32); g.fill();
        g.fillStyle = open ? '#ffe680' : '#6a3a1a'; g.fillRect(hx - 8, hy - 22, 16, 22); if (open) MGH.glow(g, hx, hy - 14, 40, `rgba(255,230,120,${0.5 + 0.3 * Math.sin(m.t * 8)})`);
        for (const f of D.fruit) if (!f.got) { const fx = f.c * 40 + 20, fy = f.r * 40 + 20 + Math.sin(m.t * 3 + f.c) * 3; g.font = '24px "Segoe UI Emoji","Apple Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.ic, fx, fy); g.textBaseline = 'alphabetic'; }
        // the grumpy nut
        const N = D.nut; g.save(); g.translate(N.x, N.y - 14); g.scale(N.face || 1, 1); const ng = g.createRadialGradient(-4, -5, 2, 0, 0, 15); ng.addColorStop(0, '#d8a060'); ng.addColorStop(1, '#7a4a1a'); g.fillStyle = ng; g.beginPath(); g.ellipse(0, 0, 14, 13 + Math.abs(Math.sin(m.t * 10)) * 1.5, 0, 0, 7); g.fill(); g.fillStyle = '#4a2a0a'; g.beginPath(); g.moveTo(-6, -12); g.lineTo(0, -19); g.lineTo(6, -12); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(4, -2, 4, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(5, -2, 2, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -8); g.lineTo(8, -6); g.stroke(); g.restore();
        const P = D.p;
        if (D.bonk > 0) { g.globalAlpha = 0.5 + 0.5 * Math.sin(m.t * 30); }
        hero(g, m, i, P.x, P.y, 15, D.bonk > 0 ? 'dizzy' : S.roundWin === k ? 'cheer' : 'determined', { look: look(P), walk: walkK(P) });
        g.globalAlpha = 1;
        g.restore();
        // header
        g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, ox + 12, 50, 616, 48, 12); g.fill();
        g.fillStyle = pl.color; g.beginPath(); g.arc(ox + 36, 74, 12, 0, 7); g.fill();
        MGH.text(g, pl.name, ox + 56, 81, 20, pl.color, 'left', 'bold');
        D.fruit.forEach((f, n) => { g.globalAlpha = f.got ? 1 : 0.25; g.font = '22px "Segoe UI Emoji","Apple Color Emoji",sans-serif'; g.textAlign = 'center'; g.fillText(f.ic, ox + 300 + n * 30, 82); }); g.globalAlpha = 1;
        MGH.text(g, '★'.repeat(S.wins[k]) + '☆'.repeat(2 - S.wins[k]), ox + 610, 82, 22, '#ffe680', 'right', 'bold');
        if (S.roundWin === k) MGH.text(g, 'ROUND WON!', ox + 320, 360, 44, '#ffe680', 'center', 'bold');
      }
      g.fillStyle = '#1a0f3a'; g.fillRect(637, 40, 6, 680);
      if (S.wait > 0) MGH.text(g, `Round ${S.round + 1}`, 640, 380, 48, '#fff', 'center', 'bold');
    },
  });

  // ====================================================================== GOLD DIGGERS — four-player dig & trap
  const GW = 32, GH = 15, GY = 100, GDUR = 100, TH2 = { brick: '#a8582a', brickL: '#d88a50', mortar: 'rgba(40,15,5,0.55)', stone: '#5a5a6a', ladder: '#d8b060', rope: '#c8c0a0' };
  const GSPEC = {
    floors: { 3: [[0, 12], [15, 31]], 7: [[0, 31]], 11: [[0, 3], [7, 23], [27, 31]] },
    stones: [[7, 15, 16], [11, 14, 15]],
    ladders: [[4, 3, 7], [22, 3, 7], [27, 3, 7], [6, 7, 11], [13, 7, 11], [25, 7, 11], [2, 11, 14], [17, 11, 14], [29, 11, 14], [10, 0, 3], [21, 0, 3]],
    ropes: [[5, 9, 19], [9, 16, 23], [12, 4, 6], [12, 24, 26], [1, 12, 20]],
  };
  const GOLD0 = [[8, 2], [18, 2], [26, 2], [8, 6], [15, 6], [29, 6], [3, 10], [19, 10], [30, 10], [10, 13], [23, 13], [5, 13], [14, 0], [1, 6], [20, 4]];
  const SPAWN = [[1, 2], [30, 2], [1, 13], [30, 13]];
  MG.def({
    id: 'golddig', name: 'Gold Diggers', type: 'Arena', controls: 'Move + A dig left, B dig right', dur: GDUR,
    rows: [['pad', 'Run · climb · hang on ropes'], ['a', 'Dig a hole down-LEFT'], ['b', 'Dig a hole down-RIGHT']],
    how: 'Grab as much gold as you can! Run, climb ladders and hang from ropes (press DOWN to let go). Press A to dig a hole in the brick floor to your lower LEFT, B to your lower RIGHT. Holes fill back in after a few seconds — anyone who falls in is TRAPPED, and if the hole closes on them they lose gold and the digger gets a bonus! Dig holes to trap your friends and the robot guards. Robots that catch you take your gold. Most gold wins.',
    wins: 'Most gold when time runs out.',
    init(m, S) {
      S.M = TR.build(GW, GH, GSPEC); S.gold = GOLD0.map(([c, r]) => ({ c, r, t: 0 })); S.flash = [];
      S.p = [0, 1, 2, 3].map(i => Object.assign(this.ent(SPAWN[i]), { gold: 0, dead: 0, trap: null, dcd: 0, bT: 0, st: null, face: i % 2 ? -1 : 1 }));
      S.g = [[15, 6], [12, 10]].map(c => Object.assign(this.ent(c), { trap: null, dead: 0, pT: 0, st: null }));
    },
    ent([c, r]) { return { x: c * 40 + 20, y: (r + 1) * 40, w: 24, h: 32, vx: 0, vy: 0, face: 1 }; },
    freeSpot(S) { for (let k = 0; k < 40; k++) { const c = R.int(0, GW - 1), r = R.int(0, GH - 2); if (TR.stand(S.M, c, r) && TR.at(S.M, c, r) === ' ' && !S.gold.some(g => g.c === c && g.r === r)) return [c, r]; } return R.pick(GOLD0); },
    dig(m, S, i, dir) {
      const P = S.p[i], M = S.M, [c, r] = TR.cell(P), tc = c + dir, tr = r + 1;
      if (!P.ground || P.climb || P.rope || P.dcd > 0) return;
      if (TR.at(M, tc, tr) !== '#' || TR.solid(M, tc, r) || TR.lad(M, tc, r)) { if (!m.bot(i)) Sfx.tone(160, 0.05, 'square', 0.03); return; }
      M.t[tr][tc] = 'o'; M.holes[tc + ',' + tr] = { t: 5.0, owner: i, occ: null }; P.dcd = 0.45; P.digF = 0.25; P.face = dir;
      Sfx.tone(140, 0.12, 'sawtooth', 0.05, 60); MGH.burst(tc * 40 + 20, GY + tr * 40 + 10, '#d88a50', 10);
    },
    lose(S, P, n, why) { const lost = Math.min(n, P.gold); P.gold -= lost; for (let k = 0; k < lost; k++) { const [c, r] = this.freeSpot(S); S.gold.push({ c, r, t: 0 }); } return lost; },
    update(m, S, dt) {
      const M = S.M;
      // holes refill
      for (const [key, h] of Object.entries(M.holes)) {
        h.t -= dt; if (h.t > 0) continue;
        const [c, r] = key.split(',').map(Number); M.t[r][c] = '#'; delete M.holes[key];
        // anyone still inside is crushed
        S.p.forEach((P, i) => { if (P.trap === key) { P.trap = null; P.dead = 1.5; const n = this.lose(S, P, 2); if (h.owner !== i) { S.p[h.owner].gold += 1; S.flash.push({ text: `${m.players[h.owner].name} TRAPPED ${m.players[i].name}!`, t: 0, col: m.players[h.owner].color }); } Sfx.bad(); MGH.burst(c * 40 + 20, GY + r * 40 + 20, m.players[i].color, 20); } });
        S.g.forEach(G => { if (G.trap === key) { G.trap = null; G.dead = 2; } });
      }
      S.flash = S.flash.filter(f => (f.t += dt) < 2.2);
      S.gold.forEach(g => { g.t += dt; });
      for (let i = 0; i < 4; i++) {
        const P = S.p[i];
        P.dcd = Math.max(0, P.dcd - dt); P.digF = Math.max(0, (P.digF || 0) - dt); P.hurtF = Math.max(0, (P.hurtF || 0) - dt);
        if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) Object.assign(P, this.ent(SPAWN[i]), { trap: null, climb: false, rope: false }); continue; }
        if (P.trap) continue;
        const a = m.axis(i); if (Math.abs(a.x) > 0.3) P.face = Math.sign(a.x);
        if (m.pressed(i, 'a')) this.dig(m, S, i, -1); else if (m.pressed(i, 'b')) this.dig(m, S, i, 1);
        TR.step(M, P, { x: a.x, y: a.y }, dt, { speed: 165, climb: 135 });
        this.checkTrap(S, P);
        for (const gd of S.gold) if (!gd.got && Math.abs(P.x - (gd.c * 40 + 20)) < 22 && Math.abs(P.y - 16 - (gd.r * 40 + 20)) < 26) { gd.got = true; P.gold++; Sfx.coin(); MGH.ring(gd.c * 40 + 20, GY + gd.r * 40 + 20, '#ffd23a', 8, 30, 0.3); }
      }
      // collected gold reappears elsewhere after a moment
      S.gold.forEach(g => { if (g.got) g.gone = (g.gone || 0) + dt; if (g.got && g.gone >= 3.4) { const [c, r] = this.freeSpot(S); Object.assign(g, { c, r, got: false, gone: 0, t: 0 }); } });
      // robot guards hunt the nearest free player
      for (const G of S.g) {
        if (G.dead > 0) { G.dead -= dt; if (G.dead <= 0) Object.assign(G, this.ent([R.pick([10, 21]), 0]), { trap: null }); continue; }
        if (G.trap) { G.trapT -= dt; if (G.trapT <= 0) { const [c, r] = G.trap.split(',').map(Number); M.holes[G.trap] && (M.holes[G.trap].occ = null); G.trap = null; G.y = r * 40; G.x = c * 40 + 20; } continue; }
        G.pT -= dt;
        if (G.pT <= 0) { G.pT = 0.4; const [gc, gr] = TR.cell(G); const tg = S.p.filter(P => P.dead <= 0 && !P.trap).map(P => TR.cell(P)); G.st = TR.path(M, gc, gr, (c, r) => tg.some(([a, b]) => a === c && b === r)); }
        const gi = TR.steer(G, G.st); TR.step(M, G, gi, dt, { speed: 100, climb: 90 }); if (Math.abs(G.vx) > 5) G.face = Math.sign(G.vx);
        this.checkTrap(S, G, true);
        S.p.forEach((P, i) => { if (P.dead <= 0 && !P.trap && !G.trap && Math.abs(G.x - P.x) < 22 && Math.abs(G.y - P.y) < 26) { const n = this.lose(S, P, 2); P.dead = 1.5; Sfx.bad(); MGH.burst(P.x, GY + P.y - 16, '#ff6a6a', 16); MGH.pop(n ? `−${n} gold` : 'caught!', P.x, GY + P.y - 50, '#ff6b6b', 22); } });
      }
    },
    // falling into an open hole traps you until it closes (robots climb out)
    checkTrap(S, e, robot) {
      if (!e.ground) return;
      const [c, r] = TR.cell(e), key = c + ',' + r, h = S.M.holes[key];
      if (!h || h.occ || Math.abs(e.x - (c * 40 + 20)) > 12) return;
      h.occ = true; e.trap = key; e.x = c * 40 + 20; e.y = (r + 1) * 40; e.vx = 0;
      if (robot) e.trapT = Math.min(3, h.t - 0.3); else Sfx.tone(220, 0.2, 'triangle', 0.05, 110);
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = v.b = false; v.ax = 0; v.ay = 0;
      if (P.dead > 0 || P.trap) return;
      const M = S.M, [c, r] = TR.cell(P);
      P.bT -= dt;
      if (P.bT <= 0) {
        P.bT = R.range(0.25, 0.45);
        const danger = S.g.filter(G => !G.trap && G.dead <= 0).map(G => TR.cell(G));
        P.st = TR.path(M, c, r, (cc, rr) => S.gold.some(g => !g.got && g.c === cc && g.r === rr), (cc, rr) => danger.some(([a, b]) => Math.abs(a - cc) <= 1 && b === rr));
        // trap a rival or robot walking toward me on my floor
        const foes = S.p.filter((Q, j) => j !== i && Q.dead <= 0 && !Q.trap).concat(S.g.filter(G => !G.trap && G.dead <= 0));
        for (const Q of foes) { const [qc, qr] = TR.cell(Q); if (qr === r && Math.abs(qc - c) >= 2 && Math.abs(qc - c) <= 4 && Math.sign(Q.vx) === Math.sign(c - qc) && Math.random() < 0.6) { v[qc < c ? 'a' : 'b'] = true; break; } }
      }
      const inp = TR.steer(P, P.st); v.ax = inp.x; v.ay = inp.y;
    },
    score(m, S) { return S.p.map(P => P.gold); },
    hud(m, S, i) { return `${S.p[i].gold} gold`; },
    draw(m, S, g) {
      g.fillStyle = MGH.grad(g, 40, 720, ['#1a1028', '#2a1a20', '#3a2418']); g.fillRect(0, 40, 1280, 680);
      for (let k = 0; k < 18; k++) { const x = (k * 173) % 1280, y = 120 + (k * 97) % 520; MGH.glow(g, x, y, 60, 'rgba(255,170,80,0.05)'); }
      g.save(); g.translate(0, GY);
      TR.drawTiles(g, S.M, 0, 0, TH2, m.t);
      for (const gd of S.gold) if (!gd.got) { const x = gd.c * 40 + 20, y = gd.r * 40 + 26; MGH.glow(g, x, y, 22, 'rgba(255,210,60,0.5)'); g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(x - 12, y + 8); g.lineTo(x - 7, y - 4); g.lineTo(x + 7, y - 4); g.lineTo(x + 12, y + 8); g.closePath(); g.fill(); g.fillStyle = '#fff3a0'; g.fillRect(x - 5, y - 2, 6, 3); g.strokeStyle = '#a07800'; g.lineWidth = 1.5; g.stroke(); }
      // robots
      for (const G of S.g) {
        if (G.dead > 0) continue;
        g.save(); g.translate(G.x, G.y); g.scale(G.face || 1, 1);
        g.fillStyle = '#8a9ab0'; MGH.rr(g, -11, -30, 22, 22, 5); g.fill(); g.fillStyle = '#ff4a3a'; g.fillRect(-6, -24, 12, 5); MGH.glow(g, 2, -22, 10, 'rgba(255,60,40,0.6)');
        g.fillStyle = '#5a6a80'; g.fillRect(-9, -8, 18, 8); g.fillStyle = '#3a4a5a'; const st = Math.sin(m.t * 14) * (Math.abs(G.vx) > 5 ? 3 : 0); g.fillRect(-8 + st, -2, 5, 2); g.fillRect(3 - st, -2, 5, 2);
        g.strokeStyle = '#c0c8d8'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -37); g.stroke(); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(0, -38, 2.5, 0, 7); g.fill();
        g.restore();
      }
      for (let i = 0; i < 4; i++) {
        const P = S.p[i]; if (P.dead > 0) continue;
        if (P.trap) { g.save(); g.beginPath(); g.rect(P.x - 30, P.y - 80, 60, 80); g.clip(); }
        hero(g, m, i, P.x, P.y, 15, P.trap ? 'scared' : 'determined', { look: look(P), walk: walkK(P), hands: P.rope ? { n: { x: -0.3, y: -1.4, d: -90, o: true, m: true }, f: { x: 0.3, y: -1.4, d: -90, o: true, m: false } } : undefined });
        if (P.trap) g.restore();
        if (P.digF > 0) { g.strokeStyle = '#ddd'; g.lineWidth = 3; g.beginPath(); g.moveTo(P.x + P.face * 10, P.y - 18); g.lineTo(P.x + P.face * 26, P.y - 2); g.stroke(); }
        MGH.text(g, String(i + 1), P.x, P.y - 40, 12, m.players[i].color, 'center', 'bold');
      }
      g.restore();
      // scores
      for (let i = 0; i < 4; i++) { const x = 20 + i * 315, P = S.p[i]; g.fillStyle = 'rgba(0,0,0,0.55)'; MGH.rr(g, x, 50, 300, 40, 12); g.fill(); g.fillStyle = m.players[i].color; g.beginPath(); g.arc(x + 22, 70, 11, 0, 7); g.fill(); MGH.text(g, m.players[i].name, x + 42, 77, 17, m.players[i].color, 'left', 'bold'); MGH.text(g, `${P.gold} 🪙`, x + 288, 78, 20, '#ffe680', 'right', 'bold'); }
      S.flash.forEach((f, k) => { g.globalAlpha = Math.min(1, 2.2 - f.t); MGH.text(g, f.text, 640, 140 + k * 30, 22, f.col, 'center', 'bold'); g.globalAlpha = 1; });
    },
  });
})();
