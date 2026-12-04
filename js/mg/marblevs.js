'use strict';
// ======================================================================== MARBLE TEMPLE VS — four-way split-screen marble chain race
// Each player has their own temple screen: a chain of coloured marbles rolls along a spiral groove toward the pit.
// Turn the shooter and fire marbles into the chain: three or more of a colour together burst. When a gap closes and the
// colours on both sides match, they snap together and burst again (a combo). Big combos roll extra marbles into
// rivals' chains. Marbles with a symbol give power-ups. First to clear the whole chain wins.
(() => {
  const QW = 640, QH = 340, MR = 10, D = 20, CX = 320, CY = 178, START = 62;
  const COLS = [
    { c: '#ff4a4a', l: '#ffb0a0', d: '#9a1010' }, { c: '#ffd23a', l: '#fff4b0', d: '#a07800' },
    { c: '#3fd25a', l: '#b8ffb8', d: '#127a26' }, { c: '#3f8eff', l: '#b0d4ff', d: '#0f3a9a' }, { c: '#b45aff', l: '#e4c0ff', d: '#5a1a9a' },
  ];
  const PW = {
    rev: { ic: '⏪', name: 'REVERSE', col: '#8fe0ff' }, slow: { ic: '🐢', name: 'SLOW', col: '#9fffa0' },
    aim: { ic: '🎯', name: 'SHARP AIM', col: '#ffe680' }, bomb: { ic: '💥', name: 'BOMB', col: '#ff9a4a' },
    wild: { ic: '🌈', name: 'RAINBOW', col: '#ffffff' }, rush: { ic: '⚡', name: 'RUSH RIVALS', col: '#ff6bff' },
  };
  const PWK = Object.keys(PW);

  // ---- the spiral groove, resampled every 2 px
  const PX = [], PY = [];
  (() => {
    const pts = [];
    for (let k = 0; k <= 3000; k++) {
      const u = k / 3000, th = Math.PI + u * 2.05 * Math.PI * 2;
      const rx = 296 - 168 * u, ry = 150 - 80 * u;
      pts.push([CX + Math.cos(th) * rx, CY + Math.sin(th) * ry]);
    }
    pts.unshift([-30, pts[0][1]]);
    let acc = 0, need = 0;
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], d = Math.hypot(x1 - x0, y1 - y0);
      while (need <= acc + d) { const f = (need - acc) / d; PX.push(x0 + (x1 - x0) * f); PY.push(y0 + (y1 - y0) * f); need += 2; }
      acc += d;
    }
  })();
  const L = (PX.length - 1) * 2;
  const at = s => { const f = clamp(s, 0, L) / 2, k = Math.min(PX.length - 2, Math.floor(f)), r = f - k; return { x: PX[k] + (PX[k + 1] - PX[k]) * r, y: PY[k] + (PY[k + 1] - PY[k]) * r }; };
  const tan = s => { const a = at(s - 3), b = at(s + 3), d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }; };
  const ORG = q => ({ x: (q % 2) * QW, y: 40 + Math.floor(q / 2) * QH });

  // ---- the temple floor + groove, drawn once and cached
  let BG = null;
  function makeBG() {
    const c = document.createElement('canvas'); c.width = QW; c.height = QH; const g = c.getContext('2d');
    const gr = g.createRadialGradient(CX, CY, 40, CX, CY, 420); gr.addColorStop(0, '#c8a868'); gr.addColorStop(1, '#6a5430');
    g.fillStyle = gr; g.fillRect(0, 0, QW, QH);
    // flagstones
    for (let y = 0; y < QH; y += 34) for (let x = (y / 34 % 2) * -24; x < QW; x += 48) {
      const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, n = h - Math.floor(h);
      g.fillStyle = `rgba(${n > 0.5 ? '255,240,200' : '40,25,10'},${0.04 + n * 0.06})`; g.fillRect(x + 1, y + 1, 46, 32);
      g.strokeStyle = 'rgba(40,25,10,0.28)'; g.lineWidth = 1.5; g.strokeRect(x + 0.5, y + 0.5, 48, 34);
      if (n > 0.86) { g.fillStyle = 'rgba(70,120,40,0.35)'; g.beginPath(); g.ellipse(x + 10 + n * 20, y + 30, 14, 5, 0, 0, 7); g.fill(); }
    }
    // carved border glyphs
    g.strokeStyle = 'rgba(60,40,15,0.5)'; g.lineWidth = 6; g.strokeRect(3, 3, QW - 6, QH - 6);
    g.strokeStyle = 'rgba(255,230,160,0.25)'; g.lineWidth = 2; g.strokeRect(9, 9, QW - 18, QH - 18);
    const path = () => { g.beginPath(); g.moveTo(PX[0], PY[0]); for (let k = 1; k < PX.length; k += 2) g.lineTo(PX[k], PY[k]); };
    g.lineCap = 'round'; g.lineJoin = 'round';
    path(); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 32; g.save(); g.translate(2, 3); g.stroke(); g.restore();
    path(); g.strokeStyle = '#4a3a22'; g.lineWidth = 30; g.stroke();
    path(); g.strokeStyle = '#2a2014'; g.lineWidth = 24; g.stroke();
    path(); g.strokeStyle = 'rgba(255,220,140,0.18)'; g.lineWidth = 2; g.setLineDash([3, 9]); g.stroke(); g.setLineDash([]);
    // the shooter's dais
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(CX + 3, CY + 6, 50, 46, 0, 0, 7); g.fill();
    const dg = g.createRadialGradient(CX - 12, CY - 14, 6, CX, CY, 50); dg.addColorStop(0, '#e8d4a0'); dg.addColorStop(1, '#8a7040');
    g.fillStyle = dg; g.beginPath(); g.arc(CX, CY, 47, 0, 7); g.fill(); g.strokeStyle = '#5a4420'; g.lineWidth = 3; g.stroke();
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.strokeStyle = 'rgba(90,60,20,0.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(CX + Math.cos(a) * 38, CY + Math.sin(a) * 38); g.lineTo(CX + Math.cos(a) * 45, CY + Math.sin(a) * 45); g.stroke(); }
    // entry gate
    const s0 = at(START * 0.5);
    g.fillStyle = '#5a4630'; MGH.rr(g, 0, s0.y - 30, 40, 60, 6); g.fill(); g.fillStyle = '#120c06'; g.beginPath(); g.arc(14, s0.y, 18, -Math.PI / 2, Math.PI / 2); g.lineTo(0, s0.y + 18); g.lineTo(0, s0.y - 18); g.fill();
    g.strokeStyle = '#c8a050'; g.lineWidth = 3; g.beginPath(); g.arc(14, s0.y, 22, -Math.PI / 2, Math.PI / 2); g.stroke();
    // the pit at the end of the groove: a carved stone mask with an open mouth
    const e = at(L), ex = e.x, ey = e.y;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(ex + 2, ey + 3, 24, 0, 7); g.fill();
    const mg = g.createRadialGradient(ex - 6, ey - 8, 3, ex, ey, 24); mg.addColorStop(0, '#d8c090'); mg.addColorStop(1, '#6a5028');
    g.fillStyle = mg; g.beginPath(); g.arc(ex, ey, 22, 0, 7); g.fill(); g.strokeStyle = '#3a2810'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#100804'; g.beginPath(); g.ellipse(ex - 8, ey - 6, 5, 4, 0, 0, 7); g.ellipse(ex + 8, ey - 6, 5, 4, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(ex, ey + 8, 10, 7, 0, 0, 7); g.fill();
    g.fillStyle = '#e8dcc0'; for (let k = -2; k <= 2; k++) g.fillRect(ex + k * 4 - 1.5, ey + 1.5, 3, 4);
    return c;
  }

  function marble(g, x, y, r, col, roll, pw, alpha = 1) {
    if (alpha < 1) g.globalAlpha = alpha;
    if (col < 0) { // rainbow marble
      const rg = g.createConicGradient ? g.createConicGradient(roll, x, y) : null;
      if (rg) { COLS.forEach((c, k) => rg.addColorStop(k / COLS.length, c.c)); rg.addColorStop(1, COLS[0].c); g.fillStyle = rg; } else g.fillStyle = '#fff';
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    } else {
      const C = COLS[col], gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      gr.addColorStop(0, C.l); gr.addColorStop(0.45, C.c); gr.addColorStop(1, C.d);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      // a rolling band so the marbles visibly turn
      g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = r * 0.28; g.beginPath(); g.ellipse(x, y, r * Math.abs(Math.cos(roll)), r, 0, 0, 7); g.stroke(); g.restore();
    }
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.42, r * 0.28, r * 0.18, -0.6, 0, 7); g.fill();
    if (pw) { MGH.glow(g, x, y, r * 2.2, PW[pw].col, 0.6); g.font = `${Math.round(r * 1.15)}px "Segoe UI Emoji","Apple Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(PW[pw].ic, x, y + 1); g.textBaseline = 'alphabetic'; }
    g.globalAlpha = 1;
  }

  // the master sequence: every chain starts with the same marbles, so the race is fair
  function makeSeq(n) {
    const s = []; let last = -1, run = 0;
    for (let k = 0; k < n; k++) {
      let c = last >= 0 && run < 2 && Math.random() < 0.38 ? last : R.int(0, 3);
      if (c === last && run >= 2) c = (c + R.int(1, 3)) % 4;
      run = c === last ? run + 1 : 1; last = c;
      s.push({ c, pw: k > 6 && Math.random() < 0.05 ? R.pick(PWK) : null });
    }
    return s;
  }
  const TOTAL = 80;

  MG.def({
    id: 'marblevs', name: 'Marble Temple VS', type: 'Arcade', controls: 'Turn + A shoot, B swap', dur: 180,
    rows: [['pad', 'Turn the shooter'], ['a', 'Shoot a marble'], ['b', 'Swap with your next marble']],
    how: 'Each player has their own temple. A chain of marbles rolls toward the pit — turn your shooter and fire marbles into it. Three or more of one colour together BURST. When a gap closes and the colours match, they burst again (a combo!). Big combos roll extra marbles into your rivals\' chains. Marbles with symbols give power-ups: ⏪ reverse, 🐢 slow, 🎯 sharp aim, 💥 bomb, 🌈 rainbow shot, ⚡ rush your rivals. If your chain reaches the pit it gets pushed back with extra marbles. Clear your whole chain first to win!',
    wins: 'First to clear their chain. If time runs out, fewest marbles left.',
    init(m, S) {
      if (!BG) BG = makeBG();
      S.seq = makeSeq(TOTAL); S.order = []; S.endT = 0; S.pops = [];
      S.p = [0, 1, 2, 3].map(i => ({
        ch: [], fed: 0, extra: [], ang: -Math.PI / 2, cur: R.int(0, 3), nxt: R.int(0, 3), shots: [], cd: 0, combo: 0,
        slowT: 0, revT: 0, aimT: 0, rushT: 0, wild: false, done: false, place: 0, flash: 0, skullT: 0, banner: null, sent: 0, recv: 0,
        bT: R.range(0, 0.3), bAng: null, bSwap: false, skill: R.range(0.75, 1),
      }));
    },
    left(P) { return P.ch.length + (TOTAL - P.fed) + P.extra.length; },
    colorsIn(P) { const s = new Set(P.ch.filter(b => b.s > -D).map(b => b.c)); if (!s.size) for (let k = 0; k < 4; k++) s.add(k); return [...s]; },
    refill(P) { const cs = this.colorsIn(P); if (!cs.includes(P.cur) && P.cur >= 0) P.cur = R.pick(cs); if (!cs.includes(P.nxt)) P.nxt = R.pick(cs); },
    banner(P, text, col) { P.banner = { text, col, t: 0 }; },

    update(m, S, dt) {
      if (S.endT > 0) { S.endT -= dt; if (S.endT <= 0) m.finish(this.score(m, S)); }
      S.pops = S.pops.filter(p => (p.t += dt) < 0.5);
      const race = m.t / 180;
      for (let i = 0; i < 4; i++) {
        const P = S.p[i], q = ORG(i);
        if (P.banner) { P.banner.t += dt; if (P.banner.t > 1.6) P.banner = null; }
        P.flash = Math.max(0, P.flash - dt); P.skullT = Math.max(0, P.skullT - dt);
        if (P.done) continue;
        ['slowT', 'revT', 'aimT', 'rushT'].forEach(k => { P[k] = Math.max(0, P[k] - dt); });
        // ---- aim + shoot
        const ax = m.axis(i);
        P.ang += clamp(ax.x, -1, 1) * 3.6 * dt;
        P.cd -= dt;
        if (m.pressed(i, 'b') && P.cur >= 0) { const t = P.cur; P.cur = P.nxt; P.nxt = t; Sfx.tone(520, 0.05, 'triangle', 0.03); }
        if (m.pressed(i, 'a') && P.cd <= 0) {
          const sp = P.aimT > 0 ? 1350 : 860, c = Math.cos(P.ang), s = Math.sin(P.ang);
          P.shots.push({ x: CX + c * 34, y: CY + s * 34, vx: c * sp, vy: s * sp, c: P.wild ? -1 : P.cur });
          P.wild = false; P.cur = P.nxt; P.nxt = R.pick(this.colorsIn(P)); P.cd = 0.2;
          Sfx.tone(300, 0.06, 'square', 0.035, 160);
        }
        // ---- feed the chain from the gate
        const nextFeed = () => P.extra.length ? { c: P.extra.shift(), pw: null } : P.fed < TOTAL ? Object.assign({}, S.seq[P.fed++]) : null;
        if (!P.ch.length) { const b = nextFeed(); if (b) P.ch.push({ c: b.c, pw: b.pw, s: 0, ds: 0, roll: 0, ins: 0 }); }
        while (P.ch.length && P.ch[0].s > -D * 0.5) { const b = nextFeed(); if (!b) break; const s = P.ch[0].s - D; P.ch.unshift({ c: b.c, pw: b.pw, s, ds: s, roll: 0, ins: 0 }); }
        // ---- move the train: the back segment is pushed (or pulled back by REVERSE)
        const ch = P.ch;
        if (ch.length) {
          const head = ch[ch.length - 1].s;
          let v = head < L * 0.24 && m.t < 6 ? 240 : (24 + 16 * race) * (head > L * 0.86 ? 0.55 : 1);
          if (P.slowT > 0) v *= 0.4; if (P.rushT > 0) v *= 2.1;
          if (P.revT > 0) {
            let e = 0; while (e + 1 < ch.length && ch[e + 1].s - ch[e].s <= D + 0.6) e++;
            const dv = Math.min(70 * dt, ch[0].s + D * 3); for (let k = 0; k <= e; k++) ch[k].s -= Math.max(0, dv);
          } else {
            ch[0].s += v * dt;
            for (let k = 1; k < ch.length; k++) { if (ch[k].s - ch[k - 1].s < D) ch[k].s = ch[k - 1].s + D; else break; }
          }
          // gaps with the same colour on both sides pull together
          for (let k = 1; k < ch.length; k++) {
            const gap = ch[k].s - ch[k - 1].s;
            if (gap > D + 0.6 && ch[k].c === ch[k - 1].c && ch[k - 1].s > -D) {
              let e = k; while (e + 1 < ch.length && ch[e + 1].s - ch[e].s <= D + 0.6) e++;
              const pv = Math.min(gap - D, 420 * dt);
              for (let j = k; j <= e; j++) ch[j].s -= pv;
              if (ch[k].s - ch[k - 1].s <= D + 0.6) { P.combo++; Sfx.tone(700, 0.05, 'triangle', 0.04); this.match(m, S, i, k, true); break; }
            }
          }
          for (const b of ch) { b.ds += (b.s - b.ds) * Math.min(1, dt * 16); b.roll += (b.s - (b.ls || b.s)) / MR; b.ls = b.s; b.ins = Math.max(0, b.ins - dt); }
          // the pit: the chain is shoved back and grows
          if (ch.length && ch[ch.length - 1].s >= L) {
            for (const b of ch) { b.s -= L * 0.4; b.ds = b.s; }
            for (let k = 0; k < 6; k++) P.extra.push(R.int(0, 3));
            P.skullT = 1.2; this.banner(P, 'THE PIT! +6 marbles', '#ff6b6b'); Sfx.boom(); MGH.burst(q.x + at(L).x, q.y + at(L).y, '#ff6b4a', 24);
          }
        }
        // ---- shots
        for (const sh of P.shots) {
          sh.x += sh.vx * dt; sh.y += sh.vy * dt;
          if (sh.x < -20 || sh.x > QW + 20 || sh.y < -20 || sh.y > QH + 20) { sh.dead = true; continue; }
          let hit = -1, best = 1e9;
          for (let k = 0; k < ch.length; k++) { if (ch[k].s < 4) continue; const p = at(ch[k].s), d = Math.hypot(p.x - sh.x, p.y - sh.y); if (d < D - 1 && d < best) { best = d; hit = k; } }
          if (hit < 0) continue;
          sh.dead = true;
          const p = at(ch[hit].s), t = tan(ch[hit].s), after = (sh.x - p.x) * t.x + (sh.y - p.y) * t.y > 0;
          const col = sh.c < 0 ? ch[hit].c : sh.c;
          const pos = after ? hit + 1 : hit, s0 = after ? ch[hit].s + D : ch[hit].s;
          const nb = { c: col, pw: null, s: s0, ds: s0, roll: 0, ins: 0.12, fx: sh.x, fy: sh.y, rb: sh.c < 0 };
          ch.splice(pos, 0, nb);
          for (let k = pos + 1; k < ch.length; k++) { if (ch[k].s - ch[k - 1].s < D) ch[k].s = ch[k - 1].s + D; else break; }
          P.combo = 0;
          Sfx.tone(420, 0.04, 'triangle', 0.035);
          this.match(m, S, i, pos, false);
        }
        P.shots = P.shots.filter(s => !s.dead);
        // ---- cleared!
        if (!ch.length && P.fed >= TOTAL && !P.extra.length) {
          P.done = true; S.order.push(i); P.place = S.order.length;
          this.banner(P, P.place === 1 ? 'CLEARED! 1st!' : `CLEARED! #${P.place}`, '#ffe680'); Sfx.win();
          for (let k = 0; k < 3; k++) MGH.burst(q.x + CX + R.range(-100, 100), q.y + CY + R.range(-60, 60), R.pick(['#ffe680', '#8fe0ff', '#ff9ae0']), 20);
          if (S.order.length === 1) S.endT = 2.2;
        }
      }
    },
    // burst the run of one colour around index k (3+), then fire any power-ups inside it
    match(m, S, i, k, chain) {
      const P = S.p[i], ch = P.ch, q = ORG(i); if (!ch[k]) return;
      const c = ch[k].c; let a = k, b = k;
      while (a > 0 && ch[a - 1].c === c && ch[a].s - ch[a - 1].s <= D + 0.6) a--;
      while (b + 1 < ch.length && ch[b + 1].c === c && ch[b + 1].s - ch[b].s <= D + 0.6) b++;
      if (b - a + 1 < 3) { if (chain) P.combo = 0; return; }
      const gone = ch.splice(a, b - a + 1);
      const pws = gone.filter(g => g.pw).map(g => g.pw);
      gone.forEach(g => { const p = at(g.s); S.pops.push({ q: i, x: p.x, y: p.y, c: g.c, t: 0 }); });
      const mid = at(gone[gone.length >> 1].s);
      MGH.burst(q.x + mid.x, q.y + mid.y, COLS[c].c, 10 + gone.length * 3, { speed: 200, life: 0.5 });
      Sfx.pop(); if (P.combo >= 1) Sfx.tone(600 + P.combo * 160, 0.12, 'triangle', 0.05);
      if (P.combo >= 1) MGH.pop(`COMBO ×${P.combo + 1}`, q.x + mid.x, q.y + mid.y - 14, '#ffe680', 22);
      // bombs take nearby marbles too
      if (pws.includes('bomb')) {
        const bx = mid.x, by = mid.y; let n = 0;
        for (let j = ch.length - 1; j >= 0; j--) { const p = at(ch[j].s); if (ch[j].s > 0 && Math.hypot(p.x - bx, p.y - by) < 78) { ch.splice(j, 1); n++; } }
        MGH.ring(q.x + bx, q.y + by, '#ffb04a', 20, 160, 0.5); MG.shakeAmt = Math.max(MG.shakeAmt, 5); Sfx.boom();
      }
      pws.forEach(pw => {
        if (pw === 'rev') P.revT = 3; else if (pw === 'slow') P.slowT = 6; else if (pw === 'aim') P.aimT = 9;
        else if (pw === 'wild') P.wild = true;
        else if (pw === 'rush') S.p.forEach((o, j) => { if (j !== i && !o.done) { o.rushT = 4; this.banner(o, '⚡ RUSHED!', '#ff6bff'); } });
        if (pw !== 'bomb') this.banner(P, `${PW[pw].ic} ${PW[pw].name}`, PW[pw].col);
        Sfx.star();
      });
      // big bursts and combos roll junk marbles into the rivals' chains
      const send = (P.combo >= 1 ? P.combo : 0) + (gone.length >= 5 ? 1 : 0);
      if (send > 0) {
        S.p.forEach((o, j) => { if (j !== i && !o.done) { for (let n = 0; n < send; n++) o.extra.push(R.int(0, 3)); o.recv += send; o.flash = 0.8; } });
        P.sent += send * 3; MGH.pop(`+${send} to rivals!`, q.x + CX, q.y + 30, '#ff9ae0', 20);
      }
      this.refill(P);
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = v.b = false; v.ax = 0;
      if (P.done) return;
      P.bT -= dt;
      const ch = P.ch;
      if (P.bT <= 0) {
        P.bT = R.range(0.34, 0.6) / P.skill;
        // try every visible marble as a target with the current and the next colour
        let best = null;
        for (let k = 0; k < ch.length; k++) {
          if (ch[k].s < 30) continue;
          const p = at(ch[k].s), ang = Math.atan2(p.y - CY, p.x - CX), c = Math.cos(ang), s = Math.sin(ang);
          // which marble does this line actually reach first?
          let hit = -1, bt = 1e9;
          for (let j = 0; j < ch.length; j++) { if (ch[j].s < 4) continue; const o = at(ch[j].s), dx = o.x - CX, dy = o.y - CY, t = dx * c + dy * s; if (t < 30) continue; const off = Math.abs(dx * s - dy * c); if (off < D - 2 && t < bt) { bt = t; hit = j; } }
          if (hit < 0) continue;
          for (const [col, sw] of [[P.cur, false], [P.nxt, true]]) {
            if (col < 0 && !sw) { best = best || { ang, sw, v: 50 }; continue; }
            const h = ch[hit]; if (h.c !== col) continue;
            let n = 1, a = hit, b = hit;
            while (a > 0 && ch[a - 1].c === col && h.s - ch[a - 1].s <= D * (hit - a + 1) + 1) { a--; n++; }
            while (b + 1 < ch.length && ch[b + 1].c === col && ch[b + 1].s - h.s <= D * (b + 1 - hit) + 1) { b++; n++; }
            const val = (n >= 2 ? 100 : 12) + ch[hit].s / L * 60 - (sw ? 5 : 0);
            if (!best || val > best.v) best = { ang, sw, v: val };
          }
        }
        if (!best) { const t = ch.length ? at(ch[ch.length - 1].s) : { x: CX + 100, y: CY }; best = { ang: Math.atan2(t.y - CY, t.x - CX), sw: false, v: 0 }; }
        P.bAng = best.ang + R.range(-0.04, 0.04) * (1.4 - P.skill); P.bSwap = best.sw;
      }
      if (P.bAng === null) return;
      if (P.bSwap) { v.b = !m.prev[i].b; if (v.b) P.bSwap = false; return; }
      let d = P.bAng - P.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
      v.ax = clamp(d * 5, -1, 1);
      if (Math.abs(d) < 0.03 && P.cd <= 0) { v.a = !m.prev[i].a; if (v.a) P.bAng = null; }
    },
    score(m, S) { return S.p.map(P => P.done ? 2000 - P.place * 100 : 1000 - this.left(P)); },
    hud(m, S, i) { const P = S.p[i]; return P.done ? `cleared #${P.place}` : `${this.left(P)} left`; },

    draw(m, S, g) {
      if (!BG) BG = makeBG();
      g.fillStyle = '#1a120a'; g.fillRect(0, 40, 1280, 680);
      for (let i = 0; i < 4; i++) {
        const P = S.p[i], q = ORG(i), pl = m.players[i];
        g.save(); g.translate(q.x, q.y); g.beginPath(); g.rect(0, 0, QW, QH); g.clip();
        g.drawImage(BG, 0, 0);
        // danger glow at the pit
        const head = P.ch.length ? P.ch[P.ch.length - 1].s / L : 0, e = at(L);
        if (head > 0.75 || P.skullT > 0) { const k = P.skullT > 0 ? 1 : (head - 0.75) / 0.25; MGH.glow(g, e.x, e.y, 60, `rgba(255,40,20,${0.25 + 0.4 * k * (0.6 + 0.4 * Math.sin(m.t * 10))})`); }
        // aim line (sharp aim power) or a short guide
        const c = Math.cos(P.ang), s = Math.sin(P.ang);
        if (!P.done) {
          const len = P.aimT > 0 ? 600 : 70;
          g.strokeStyle = P.aimT > 0 ? 'rgba(255,240,140,0.7)' : 'rgba(255,255,255,0.28)'; g.lineWidth = 2; g.setLineDash([6, 8]); g.lineDashOffset = -m.t * 40;
          g.beginPath(); g.moveTo(CX + c * 40, CY + s * 40); g.lineTo(CX + c * (40 + len), CY + s * (40 + len)); g.stroke(); g.setLineDash([]);
        }
        // the chain
        for (const b of P.ch) {
          if (b.ds < -D * 0.6) continue;
          let p = at(b.ds);
          if (b.ins > 0) { const f = b.ins / 0.12; p = { x: p.x + (b.fx - p.x) * f, y: p.y + (b.fy - p.y) * f }; }
          g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(p.x + 1.5, p.y + 3, MR, MR * 0.6, 0, 0, 7); g.fill();
          marble(g, p.x, p.y, MR, b.c, b.roll, b.pw, clamp((b.ds + D * 0.6) / D, 0, 1));
        }
        // popping marbles
        for (const pp of S.pops) if (pp.q === i) { const k = pp.t / 0.5; g.globalAlpha = 1 - k; marble(g, pp.x, pp.y, MR * (1 + k * 0.8), pp.c, 0, null); g.globalAlpha = 1; }
        // shots
        for (const sh of P.shots) { g.globalAlpha = 0.35; marble(g, sh.x - sh.vx * 0.015, sh.y - sh.vy * 0.015, MR * 0.9, sh.c, 0, null); g.globalAlpha = 1; marble(g, sh.x, sh.y, MR, sh.c, m.t * 9, null); }
        // the shooter: a turning stone cannon with the hero riding on top
        g.save(); g.translate(CX, CY); g.rotate(P.ang);
        g.fillStyle = '#6a5a3a'; MGH.rr(g, 4, -12, 34, 24, 8); g.fill(); g.strokeStyle = '#3a2c18'; g.lineWidth = 2; g.stroke();
        g.fillStyle = pl.color; g.fillRect(14, -12, 4, 24);
        g.fillStyle = '#2a2014'; g.beginPath(); g.arc(36, 0, 11, 0, 7); g.fill();
        g.restore();
        if (!P.done) {
          marble(g, CX + c * 36, CY + s * 36, MR, P.wild ? -1 : P.cur, m.t * 3, null);
          marble(g, CX - c * 26, CY - s * 26, MR * 0.7, P.nxt, 0, null);
        }
        g.fillStyle = pl.color; g.globalAlpha = 0.85; g.beginPath(); g.arc(CX, CY, 24, 0, 7); g.fill(); g.globalAlpha = 1;
        Char.draw(g, CX, CY - 4, 20, pl.el.id, pl.color, { mood: P.done ? 'cheer' : P.skullT > 0 ? 'dizzy' : P.flash > 0 ? 'angry' : 'determined', look: { x: c, y: s }, seed: i, noIdle: true });
        // status chips
        const chips = []; if (P.slowT > 0) chips.push('🐢'); if (P.revT > 0) chips.push('⏪'); if (P.aimT > 0) chips.push('🎯'); if (P.rushT > 0) chips.push('⚡'); if (P.wild) chips.push('🌈');
        chips.forEach((t, k) => { g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(QW - 30 - k * 34, 34, 15, 0, 7); g.fill(); g.font = '18px "Segoe UI Emoji","Apple Color Emoji",sans-serif'; g.textAlign = 'center'; g.fillText(t, QW - 30 - k * 34, 41); });
        // name + marbles left + progress
        const left = this.left(P), prog = 1 - left / (TOTAL + P.recv + (P.skullT >= 0 ? 0 : 0));
        g.fillStyle = 'rgba(0,0,0,0.55)'; MGH.rr(g, 12, 12, 196, 46, 12); g.fill();
        g.fillStyle = pl.color; g.beginPath(); g.arc(32, 35, 11, 0, 7); g.fill(); MGH.text(g, String(i + 1), 32, 40, 14, '#fff', 'center', 'bold');
        MGH.text(g, pl.name, 50, 31, 15, pl.color, 'left', 'bold');
        MGH.text(g, `${left} marbles`, 50, 50, 14, P.flash > 0 ? '#ff9a9a' : '#fff', 'left', 'bold');
        g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(120, 44, 80, 6); g.fillStyle = '#ffe680'; g.fillRect(120, 44, 80 * clamp(prog, 0, 1), 6);
        if (P.flash > 0) { g.globalAlpha = P.flash; MGH.text(g, '+ marbles from rivals!', CX, 92, 16, '#ff9ae0', 'center', 'bold'); g.globalAlpha = 1; }
        if (P.banner) { const k = Math.min(1, P.banner.t / 0.2), f = P.banner.t > 1.2 ? 1 - (P.banner.t - 1.2) / 0.4 : 1; g.globalAlpha = Math.max(0, f); g.save(); g.translate(CX, 120); g.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); g.fillStyle = 'rgba(0,0,0,0.6)'; MGH.rr(g, -150, -24, 300, 40, 14); g.fill(); MGH.text(g, P.banner.text, 0, 4, 22, P.banner.col, 'center', 'bold'); g.restore(); g.globalAlpha = 1; }
        if (P.done) { g.fillStyle = 'rgba(255,230,128,0.12)'; g.fillRect(0, 0, QW, QH); MGH.text(g, P.place === 1 ? '🏆 1st' : `#${P.place}`, CX, CY + 80, 34, '#ffe680', 'center', 'bold'); }
        g.restore();
        g.strokeStyle = pl.color; g.lineWidth = 4; g.strokeRect(q.x + 2, q.y + 2, QW - 4, QH - 4);
      }
      g.fillStyle = '#1a120a'; g.fillRect(637, 40, 6, 680); g.fillRect(0, 377, 1280, 6);
    },
  });
})();
