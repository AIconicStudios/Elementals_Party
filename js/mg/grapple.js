'use strict';
// ===================================================================== GRAPPLE RUSH (8-bit style)
// A vertical cave climb in chunky pixels. Lava rises from below and the screen climbs with the leader — drop
// off the bottom and you're out. A = jump. B = fire the grappling hook up and ahead: it latches onto the
// underside of any ledge. Hanging on the rope: LEFT/RIGHT pumps the swing, UP reels in, DOWN lets rope out,
// A lets go with a hop (great at the top of a swing). Ledges can be jumped through from below.
// Cave bats cut your rope. Grab gems on the way. Last climber standing — or the highest — wins.
(() => {
  const TS = 32, COLS = 40, G = 1500, HOOK = 330, DUR = 75;
  const PAL = { bg: '#0c0818', rock: ['#3a2a5a', '#4a3a7a', '#2a1a40'], ledge: ['#8a5a2a', '#c8884a', '#4a2a10'], lava: ['#f83800', '#fca044', '#fcd8a8'] };
  // a 12×14 pixel climber: c = player colour, d = darker, s = skin, k = black, w = white, h = helmet light
  const SPR = [
    '...hcccc....',
    '...cccccc...',
    '...ssssss...',
    '...skssks...',
    '...ssssss...',
    '....ssss....',
    '..dccccccd..',
    '.sdccccccds.',
    '.s.cccccc.s.',
    '...cccccc...',
    '...dd..dd...',
    '...dd..dd...',
    '..kkk..kkk..',
    '............'];
  const SPR_RUN = SPR.slice(0, 10).concat(['...dd...dd..', '..dd.....dd.', '.kkk....kkk.', '............']);
  const SPR_HANG = ['.s........s.', '.s.hcccc.s..'.slice(0, 12), '.sscccccss..', '...ssssss...', '...skssks...', '...ssssss...', '....ssss....', '...cccccc...', '...cccccc...', '...cccccc...', '...cccccc...', '...dd..dd...', '...dd..dd...', '..kkk..kkk..'];

  MG.def({
    id: 'grapple', name: 'Grapple Rush', type: 'Platform', controls: 'Move · A jump · B grappling hook', dur: DUR,
    rows: [['stick', 'Run · on the rope: LEFT/RIGHT swing, UP reel in, DOWN let out'], ['a', 'Jump · on the rope: let go with a hop'], ['b', 'Fire the grappling hook up and ahead — it grabs any ledge']],
    how: 'Climb the lava cave! A jumps (you can jump up through ledges from below). B fires your grappling hook up and ahead — it grabs the underside of any ledge. On the rope, LEFT/RIGHT pumps your swing, UP reels you in and DOWN lets rope out; A lets go with a hop, so let go at the top of a swing to fly. The lava keeps rising and the screen follows the leader — fall off the bottom and you\'re out. Bats cut ropes. Gems give bonus points. Last climber standing, or the highest climber, wins.',
    wins: 'Last one out of the lava — or the highest climber.',
    init(m, S) {
      S.rows = {}; S.gems = []; S.bats = []; S.fx = []; S.batT = 6; S.top = 0;
      // the starting floor, then ledges forever upward
      S.rows[0] = Array.from({ length: COLS }, (_, c) => c); this.genTo(S, -40);
      S.p = [0, 1, 2, 3].map(i => ({ x: 200 + i * 290, y: 0, vx: 0, vy: 0, on: true, face: i < 2 ? 1 : -1, rope: null, hook: null, alive: true, best: 0, gems: 0, out: 0, run: 0, cd: 0, squash: 0 }));
      S.cam = -560; S.lava = 330; S.t = 0;
    },
    // ledge rows every 3–4 tiles upward, each with a few ledges; never two rows without a reachable ledge
    genTo(S, rTop) {
      let r = S.gr || 0;
      while (r > rTop) { r -= R.int(3, 4); const n = R.int(2, 4), cols = [];
        for (let k = 0; k < n; k++) { const w = R.int(3, 7), c0 = R.int(0, COLS - w); for (let c = c0; c < c0 + w; c++) if (!cols.includes(c)) cols.push(c); }
        S.rows[r] = cols; if (Math.random() < 0.55) { const c = R.pick(cols); S.gems.push({ x: c * TS + TS / 2, y: r * TS - 22, got: false }); } }
      S.gr = r;
    },
    solid(S, c, r) { const row = S.rows[r]; return !!row && row.includes(c); },
    update(m, S, dt) {
      S.t += dt; const t = S.t;
      const alive = S.p.filter(P => P.alive);
      // camera follows the highest climber; lava rises and never falls far behind the screen bottom
      const hi = Math.min(...alive.map(P => P.y));
      S.cam = Math.max(Math.min(S.cam, hi - 260), S.cam - (55 + t * 1.1) * dt); // the screen climbs with the leader, but at a capped speed
      S.camS = S.camS === undefined ? S.cam : S.camS + (S.cam - S.camS) * Math.min(1, dt * 3);
      S.lava = Math.min(S.lava - (t < 5 ? 0 : 9 + t * 0.55) * dt, S.camS + 760);
      this.genTo(S, Math.floor((S.camS - 400) / TS));
      // bats
      S.batT -= dt; if (S.batT <= 0 && t > 4) { S.batT = R.range(3.5, 6.5) - Math.min(2, t / 40); const l = Math.random() < 0.5; S.bats.push({ x: l ? -30 : 1310, y: S.camS + R.range(140, 520), vx: (l ? 1 : -1) * R.range(150, 230), ph: Math.random() * 6 }); }
      S.bats.forEach(B => { B.x += B.vx * dt; B.ph += dt; B.y += Math.sin(B.ph * 4) * 40 * dt; }); S.bats = S.bats.filter(B => B.x > -60 && B.x < 1340);
      S.fx.forEach(f => { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 600 * dt; }); S.fx = S.fx.filter(f => f.t < (f.life || 0.6));
      S.p.forEach((P, i) => {
        if (!P.alive) return;
        P.cd -= dt; P.squash = Math.max(0, P.squash - dt * 4);
        const a = m.axis(i), sx = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0; if (sx) P.face = sx;
        // ---- hook flight
        if (P.hook) { const H = P.hook; H.d += 900 * dt; const hx = P.x + H.dx * H.d, hy = P.y - 30 + H.dy * H.d;
          const c = Math.floor(hx / TS), r = Math.floor(hy / TS); // ledge row r fills y = r·TS … r·TS+TS
          if (hx < 0 || hx > 1280 || H.d > HOOK) P.hook = null;
          else if ((this.solid(S, c, r) || this.solid(S, Math.floor((hx - 9) / TS), r) || this.solid(S, Math.floor((hx + 9) / TS), r)) && H.dy < 0) { const ay = r * TS + TS; P.rope = { x: hx, y: ay, L: Math.max(40, Math.hypot(hx - P.x, ay - (P.y - 30))) }; P.hook = null; P.on = false; if (!m.bot(i)) Sfx.tone(1200, 0.04, 'square', 0.04); } }
        if (m.pressed(i, 'b') && P.cd <= 0) {
          if (P.rope) { P.rope = null; P.cd = 0.15; }
          else if (!P.hook) { const up = a.y < -0.5, an = up ? -Math.PI / 2 + P.face * 0.18 : -Math.PI / 2 + P.face * 0.62; P.hook = { d: 0, dx: Math.cos(an), dy: Math.sin(an) }; P.cd = 0.35; if (!m.bot(i)) Sfx.tone(700, 0.05, 'square', 0.03, 400); } }
        if (P.rope) {
          const Rp = P.rope;
          if (a.y < -0.4) Rp.L = Math.max(36, Rp.L - 260 * dt); if (a.y > 0.4) Rp.L = Math.min(HOOK, Rp.L + 220 * dt);
          P.vx += sx * 520 * dt; P.vy += G * dt; P.x += P.vx * dt; P.y += P.vy * dt;
          const dx = P.x - Rp.x, dy = (P.y - 30) - Rp.y, d = Math.hypot(dx, dy);
          if (d > Rp.L) { const nx = dx / d, ny = dy / d; P.x = Rp.x + nx * Rp.L; P.y = Rp.y + ny * Rp.L + 30; const vr = P.vx * nx + P.vy * ny; if (vr > 0) { P.vx -= vr * nx; P.vy -= vr * ny; } }
          P.vx *= 1 - 0.25 * dt;
          if (m.pressed(i, 'a')) { P.rope = null; P.vy = Math.min(P.vy, 0) - 600; P.vx *= 1.15; P.full = true; if (!m.bot(i)) Sfx.tone(520, 0.06, 'square', 0.04, 900); }
        } else {
          // ---- running and jumping
          const acc = P.on ? 2400 : 1100; P.vx += sx * acc * dt; if (!sx && P.on) P.vx *= Math.max(0, 1 - 12 * dt); P.vx = clamp(P.vx, -260, 260) * (Math.abs(P.vx) > 260 ? 0.98 : 1);
          if (P.on && m.pressed(i, 'a')) { P.vy = -680; P.on = false; if (!m.bot(i)) Sfx.tone(440, 0.06, 'square', 0.04, 880); }
          if (P.vy >= 0) P.full = false;
          if (!P.on && !P.full && !m.held(i, 'a') && P.vy < -200) P.vy += G * 0.8 * dt; // short hop when A is released early
          P.vy = Math.min(900, P.vy + G * dt); const py = P.y; P.x += P.vx * dt; P.y += P.vy * dt; P.run += Math.abs(P.vx) * dt;
          // one-way ledges: land only while falling through a ledge top
          P.on = false;
          if (P.vy >= 0) { const r0 = Math.floor(py / TS + 0.0001), r1 = Math.floor(P.y / TS);
            for (let r = r0; r <= r1 + 1; r++) { const top = r * TS; if (py <= top + 0.01 && P.y >= top) { const cl = Math.floor((P.x - 9) / TS), cr = Math.floor((P.x + 9) / TS);
              if (this.solid(S, cl, r) || this.solid(S, cr, r)) { if (P.vy > 600) P.squash = 1; P.y = top; P.vy = 0; P.on = true; break; } } } }
          if (P.on) { const r = Math.round(P.y / TS), cl = Math.floor((P.x - 9) / TS), cr = Math.floor((P.x + 9) / TS); if (!this.solid(S, cl, r) && !this.solid(S, cr, r)) P.on = false; }
        }
        P.x = clamp(P.x, 12, 1268); if (P.x <= 12 || P.x >= 1268) P.vx = 0;
        P.best = Math.max(P.best, Math.round(-P.y / TS));
        // gems
        S.gems.forEach(Gm => { if (!Gm.got && Math.abs(Gm.x - P.x) < 22 && Math.abs(Gm.y - (P.y - 20)) < 28) { Gm.got = true; P.gems++; if (!m.bot(i)) Sfx.coin(); for (let k = 0; k < 8; k++) S.fx.push({ x: Gm.x, y: Gm.y, vx: R.range(-120, 120), vy: R.range(-220, -60), t: 0, c: '#3cbcfc' }); } });
        // bats cut ropes and knock climbers
        S.bats.forEach(B => { if (Math.abs(B.x - P.x) < 26 && Math.abs(B.y - (P.y - 22)) < 30 && !(P.batT > 0)) { P.rope = null; P.hook = null; P.vx = Math.sign(B.vx) * 260; P.vy = Math.max(P.vy, 120); P.batT = 0.8; if (!m.bot(i)) Sfx.tone(180, 0.15, 'square', 0.04, 90); } });
        P.batT = (P.batT || 0) - dt;
        // the lava / falling off the bottom of the screen
        if (P.y > S.lava + 6 || P.y > S.camS + 720 + 80) { P.alive = false; P.out = t; P.rope = null; for (let k = 0; k < 16; k++) S.fx.push({ x: P.x, y: Math.min(P.y, S.lava), vx: R.range(-200, 200), vy: R.range(-420, -120), t: 0, c: R.pick(PAL.lava), life: 0.9 }); if (!m.bot(i)) Sfx.bad(); MGH.shake && MGH.shake(5); }
      });
      if (S.p.filter(P => P.alive).length <= 1 && t > 2) m.finish(this.score(m, S));
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = false; v.b = false; v.ax = 0; v.ay = 0; if (!P.alive) return;
      const prevA = m.prev[i].a, prevB = m.prev[i].b, tap = k => { v[k] = !m.prev[i][k]; };
      P.think = (P.think || 0) - dt;
      if (P.rope) { const Rp = P.rope; v.ay = -1; // reel in, then hop off once right under the ledge
        if (Rp.L <= 44 || (Rp.L < 80 && P.vy < -60)) { tap('a'); }
        v.ax = Math.sign(Rp.x - P.x) * (Math.abs(Rp.x - P.x) > 20 ? 1 : 0); return; }
      if (P.hook) return;
      // target: the nearest ledge tile above within hook reach, a bit toward the middle
      if (!P.goal || P.think <= 0) { P.think = R.range(0.3, 0.6); let best = null, bd = 1e9;
        for (let r = Math.floor(P.y / TS) - 2; r >= Math.floor(P.y / TS) - 9; r--) { const row = S.rows[r]; if (!row) continue; row.forEach(c => { const x = c * TS + TS / 2, dy = P.y - r * TS; const d = Math.abs(x - P.x) + dy * 0.2 - (dy > 90 ? 60 : 0); if (dy > 60 && dy < 290 && Math.abs(x - P.x) < 220 && d < bd) { bd = d; best = { x, r }; } }); }
        P.goal = best; }
      // dodge a bat that's about to hit
      if (S.bats.some(B => Math.abs(B.y - (P.y - 22)) < 40 && (P.x - B.x) * Math.sign(B.vx) > 0 && Math.abs(P.x - B.x) < 160) && P.on) { tap('a'); return; }
      if (!P.goal) { v.ax = P.x < 640 ? 1 : -1; if (P.on && Math.random() < 0.03) tap('a'); return; }
      const dx = P.goal.x - P.x; P.face = Math.sign(dx) || P.face;
      if (P.on && P.cd <= 0) { const dy = P.y - P.goal.r * TS; if (Math.abs(dx) < 34 && dy < 140) { tap('a'); return; }
        if (Math.abs(dx) < 14) { v.ay = -1; tap('b'); return; } if (Math.abs(dx) < 200 && Math.abs(dx) > 110 && dy > 90 && dy < 230) { v.ax = Math.sign(dx); tap('b'); return; } }
      v.ax = Math.abs(dx) > 12 ? Math.sign(dx) : 0;
      if (Math.random() < 0.003 + i * 0.002) P.goal = null;
    },
    score(m, S) { return S.p.map(P => (P.alive ? 100000 : 0) + P.best * 10 + P.gems * 25); },
    fmt(s) { return s >= 100000 ? `survived · ${Math.floor((s - 100000) / 10)} m` : `${Math.floor(s / 10)} m`; },
    hud(m, S, i) { const P = S.p[i]; return P.alive ? `⛏️ ${P.best} m · 💎${P.gems}` : `🌋 out · ${P.best} m`; },
    // ---------------------------------------------------------------- pixel art
    px(g, rows, x, y, sc, col, flip) {
      const dark = Char.shade(col, -0.35), map = { c: col, d: dark, s: '#fcbcb0', k: '#000000', w: '#ffffff', h: '#fce0a8' };
      for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) { const ch = rows[r][flip ? rows[r].length - 1 - c : c]; if (ch === '.') continue; g.fillStyle = map[ch]; g.fillRect(x + c * sc, y + r * sc, sc, sc); } },
    back() { return GX.bake('grapple-bg', (g) => {
      g.fillStyle = PAL.bg; g.fillRect(0, 0, 1280, 720);
      // rough cave wall: chunky pixel boulders
      let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 340; k++) { const x = Math.floor(rnd() * 160) * 8, y = Math.floor(rnd() * 90) * 8, w = (2 + Math.floor(rnd() * 5)) * 8, h = (2 + Math.floor(rnd() * 3)) * 8; g.fillStyle = PAL.rock[Math.floor(rnd() * 3)]; g.globalAlpha = 0.35; g.fillRect(x, y, w, h); g.globalAlpha = 0.5; g.fillStyle = '#5a4a8a'; g.fillRect(x, y, w, 4); }
      g.globalAlpha = 1;
      for (let k = 0; k < 60; k++) { g.fillStyle = rnd() < 0.5 ? '#6cfcd8' : '#fc74b4'; g.globalAlpha = 0.35; g.fillRect(Math.floor(rnd() * 320) * 4, Math.floor(rnd() * 180) * 4, 4, 4); }
      g.globalAlpha = 1; }); },
    draw(m, S, g) {
      const t = S.t || 0, cam = S.camS === undefined ? S.cam : S.camS;
      // parallax cave wall (scrolls at half speed, tiles vertically)
      const bg = this.back(), off = ((-cam * 0.5) % 720 + 720) % 720;
      g.drawImage(bg, 0, off - 720, 1280, 720); g.drawImage(bg, 0, off, 1280, 720);
      g.save(); g.translate(0, -cam);
      // ledges
      const r0 = Math.floor(cam / TS) - 1, r1 = Math.floor((cam + 720) / TS) + 1;
      for (let r = r0; r <= r1; r++) { const row = S.rows[r]; if (!row) continue; const y = r * TS;
        row.forEach(c => { const x = c * TS; g.fillStyle = PAL.ledge[0]; g.fillRect(x, y, TS, TS); g.fillStyle = PAL.ledge[1]; g.fillRect(x, y, TS, 6); g.fillStyle = PAL.ledge[2]; g.fillRect(x, y + TS - 6, TS, 6);
          g.fillStyle = PAL.ledge[2]; g.fillRect(x + 8, y + 12, 4, 4); g.fillRect(x + 20, y + 18, 4, 4); g.fillStyle = '#fcd8a8'; g.fillRect(x + 4, y + 2, 8, 2);
          if (!row.includes(c - 1)) { g.fillStyle = PAL.ledge[2]; g.fillRect(x, y, 4, TS); } if (!row.includes(c + 1)) { g.fillStyle = PAL.ledge[2]; g.fillRect(x + TS - 4, y, 4, TS); } }); }
      // gems
      S.gems.forEach(Gm => { if (Gm.got || Gm.y < cam - 40 || Gm.y > cam + 760) return; const b = Math.round(Math.sin(t * 4 + Gm.x) * 3), x = Gm.x - 8, y = Gm.y - 8 + b;
        g.fillStyle = '#3cbcfc'; g.fillRect(x + 4, y, 8, 4); g.fillRect(x, y + 4, 16, 4); g.fillRect(x + 4, y + 8, 8, 4); g.fillRect(x + 6, y + 12, 4, 4); g.fillStyle = '#fcfcfc'; g.fillRect(x + 4, y + 4, 4, 4); });
      // bats
      S.bats.forEach(B => { const fl = Math.sin(B.ph * 18) > 0, x = Math.round(B.x), y = Math.round(B.y); g.fillStyle = '#000'; g.fillRect(x - 6, y - 6, 12, 12); g.fillStyle = '#8c008c';
        if (fl) { g.fillRect(x - 22, y - 10, 16, 6); g.fillRect(x + 6, y - 10, 16, 6); g.fillRect(x - 18, y - 4, 8, 4); g.fillRect(x + 10, y - 4, 8, 4); } else { g.fillRect(x - 22, y, 16, 6); g.fillRect(x + 6, y, 16, 6); }
        g.fillStyle = '#fc4040'; g.fillRect(x - 4, y - 3, 3, 3); g.fillRect(x + 2, y - 3, 3, 3); });
      // ropes, hooks and climbers
      S.p.forEach((P, i) => { if (!P.alive) return; const col = m.players[i].color, hx = P.x, hy = P.y - 30;
        const dots = (x0, y0, x1, y1) => { const n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 8)); g.fillStyle = '#fcfcfc'; for (let k = 0; k <= n; k++) g.fillRect(Math.round(x0 + (x1 - x0) * k / n) - 2, Math.round(y0 + (y1 - y0) * k / n) - 2, 4, 4); };
        if (P.rope) { dots(hx, hy, P.rope.x, P.rope.y); g.fillStyle = '#bcbcbc'; g.fillRect(P.rope.x - 6, P.rope.y - 2, 12, 6); }
        if (P.hook) { const ex = hx + P.hook.dx * P.hook.d, ey = hy + P.hook.dy * P.hook.d; dots(hx, hy, ex, ey); g.fillStyle = '#bcbcbc'; g.fillRect(ex - 6, ey - 6, 12, 8); g.fillRect(ex - 8, ey - 10, 4, 6); g.fillRect(ex + 4, ey - 10, 4, 6); }
        if (P.y < cam + 60) { g.fillStyle = col; const ax = Math.round(P.x), ay = Math.round(cam + 84); g.fillRect(ax - 4, ay - 12, 8, 8); g.fillRect(ax - 8, ay - 4, 16, 4); g.fillRect(ax - 12, ay, 24, 4); }
        const sc = 4, w = 12 * sc, h = 14 * sc, flick = P.batT > 0 && Math.sin(t * 40) > 0;
        if (!flick) { const run = P.on && Math.abs(P.vx) > 40 && Math.floor(P.run / 28) % 2, spr = P.rope ? SPR_HANG : run ? SPR_RUN : SPR;
          g.save(); g.translate(Math.round(P.x), Math.round(P.y)); if (P.squash > 0) g.scale(1 + P.squash * 0.2, 1 - P.squash * 0.2);
          this.px(g, spr, -w / 2, -h, sc, col, P.face < 0); g.restore(); }
        g.font = 'bold 13px monospace'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(m.players[i].name, P.x + 1, P.y - h - 7); g.fillStyle = col; g.fillText(m.players[i].name, P.x, P.y - h - 8); });
      S.fx.forEach(f => { g.fillStyle = f.c; g.fillRect(Math.round(f.x) - 3, Math.round(f.y) - 3, 6, 6); });
      // lava: stepped pixel waves, bubbles, heat glow
      const ly = S.lava;
      const gl = g.createLinearGradient(0, ly - 160, 0, ly); gl.addColorStop(0, 'rgba(248,56,0,0)'); gl.addColorStop(1, 'rgba(248,90,0,0.35)'); g.fillStyle = gl; g.fillRect(0, ly - 160, 1280, 160);
      for (let x = 0; x < 1280; x += 16) { const wv = Math.round(Math.sin(x * 0.03 + t * 3) * 2) * 4; g.fillStyle = PAL.lava[1]; g.fillRect(x, ly + wv - 8, 16, 8); }
      g.fillStyle = PAL.lava[0]; g.fillRect(0, ly, 1280, 800);
      for (let k = 0; k < 18; k++) { const bx = (k * 151 + Math.floor(t * 30) * 7) % 1280, q = (t * 0.8 + k * 0.37) % 1; g.fillStyle = PAL.lava[2]; g.fillRect(bx, ly + 20 + (1 - q) * 60, 8, 8); g.fillStyle = PAL.lava[1]; g.fillRect(bx + 24, ly + 40 + q * 50, 8, 4); }
      g.restore();
      // HUD bar
      g.fillStyle = '#000'; g.fillRect(0, 40, 1280, 34);
      S.p.forEach((P, i) => { const x = 20 + i * 315, col = m.players[i].color; g.fillStyle = col; g.fillRect(x, 50, 14, 14);
        g.font = 'bold 16px monospace'; g.textAlign = 'left'; g.fillStyle = P.alive ? '#fcfcfc' : '#7c7c7c'; g.fillText(`${m.players[i].name.toUpperCase().slice(0, 8)} ${String(P.best).padStart(3, '0')}M ${P.gems ? '♦' + P.gems : ''}${P.alive ? '' : ' OUT'}`, x + 22, 63); });
      const left = Math.max(0, DUR - (m.t || 0)); g.font = 'bold 18px monospace'; g.textAlign = 'right'; g.fillStyle = left < 10 ? '#fc4040' : '#fcfcfc'; g.fillText(`TIME ${Math.ceil(left)}`, 1270, 63);
      if (t < 2.5) { g.font = 'bold 44px monospace'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText('CLIMB!', 643, 323); g.fillStyle = '#fcd8a8'; g.fillText('CLIMB!', 640, 320); }
    },
  });
})();
