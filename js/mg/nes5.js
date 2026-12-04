'use strict';
// ======================================================================== RETRO PACK 5 — BUBBLE CAVERN, BRICK BREAKERS, PAPER ROUTE (all 4-player)
(() => {
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };

  // ====================================================================== BUBBLE CAVERN — blow bubbles, trap the blobbies, pop them for points
  const BPL = [[40, 1240, 660], [40, 420, 540], [560, 720, 540], [860, 1240, 540], [180, 600, 420], [680, 1100, 420], [40, 360, 300], [480, 800, 300], [920, 1240, 300], [200, 540, 180], [740, 1080, 180]];
  const BSP = [[200, 660], [1080, 660], [300, 540], [980, 540]];
  const BCOL = ['#7ad0ff', '#ff9ac8', '#b8f070', '#ffd060', '#c8a0ff'];
  const onLedge = (x, y) => BPL.some(([x0, x1, py]) => x > x0 - 4 && x < x1 + 4 && Math.abs(y - py) < 1);
  MG.def({
    id: 'bubblecave', name: 'Bubble Cavern', type: 'Arena', controls: 'Move + A jump + B bubble', dur: 90,
    rows: [['stick', 'Run (hold DOWN + A to drop through a ledge)'], ['a', 'Jump (up through ledges)'], ['b', 'Blow a bubble the way you face']],
    how: 'Blobbies wander the cavern ledges. Press B to blow a bubble: if it hits a blobby, the blobby is trapped inside and floats up. Touch a trapped bubble to POP it for +2! Be quick — a blobby breaks free after a few seconds (and walks faster). Touching a free blobby knocks you dizzy for a moment. Your bubbles also trap rivals for a second, so you can get them out of your way. Jump up through ledges; hold DOWN and press A to drop down. Most points wins!',
    wins: 'Most points.',
    init(m, S) {
      S.p = [0, 1, 2, 3].map(i => ({ x: BSP[i][0], y: BSP[i][1], vx: 0, vy: 0, ground: true, face: i % 2 ? -1 : 1, pts: 0, cd: 0, dizzy: 0, inv: 1, held: 0, drop: 0, bT: 0, goal: null }));
      S.en = []; S.bub = []; S.fx = []; S.id = 0;
      for (let k = 0; k < 5; k++) this.spawnEnemy(S, k * 0.3);
    },
    spawnEnemy(S, delay = 0) { const pl = BPL[R.int(5, BPL.length - 1)]; S.en.push({ id: S.id++, x: R.range(pl[0] + 30, pl[1] - 30), y: 60, vx: R.pick([-1, 1]) * 70, vy: 0, ground: false, mad: 0, col: R.pick(BCOL), wait: delay, jT: R.range(1, 4), drop: 0, trapped: null }); },
    standOn(x, y, oy, vy, drop) { if (vy < 0) return null; for (const [a, b, py] of BPL) if (x > a - 4 && x < b + 4 && oy <= py + 0.5 && y >= py && !(drop && py < 660)) return py; return null; },
    update(m, S, dt) {
      S.fx.forEach(f => f.t += dt); S.fx = S.fx.filter(f => f.t < 0.8);
      for (let i = 0; i < 4; i++) {
        const P = S.p[i], a = m.axis(i); P.cd = Math.max(0, P.cd - dt); P.inv = Math.max(0, P.inv - dt); P.drop = Math.max(0, P.drop - dt);
        if (P.held > 0) { P.held -= dt; P.y = Math.max(110, P.y - 60 * dt); P.vy = 0; if (P.held <= 0) P.inv = 1.6; continue; }
        if (P.dizzy > 0) { P.dizzy -= dt; P.vx *= Math.exp(-6 * dt); }
        else { if (Math.abs(a.x) > 0.25) P.face = Math.sign(a.x); P.vx += ((Math.abs(a.x) > 0.25 ? Math.sign(a.x) * 250 : 0) - P.vx) * Math.min(1, dt * (P.ground ? 14 : 6));
          if (m.pressed(i, 'a') && P.ground) { if (a.y > 0.5 && P.y < 650) { P.drop = 0.22; P.ground = false; } else { P.vy = -640; P.ground = false; if (!m.bot(i)) Sfx.tone(520, 0.05, 'triangle', 0.04, 300); } }
          if (m.pressed(i, 'b') && P.cd <= 0) { P.cd = 0.45; S.bub.push({ x: P.x + P.face * 24, y: P.y - 24, vx: P.face * 560, o: i, t: 0, en: null }); if (!m.bot(i)) Sfx.tone(700, 0.06, 'sine', 0.04, 900); } }
        P.vy = Math.min(700, P.vy + 1500 * dt); const oy = P.y; P.x = clamp(P.x + P.vx * dt, 56, 1224); P.y += P.vy * dt;
        const land = this.standOn(P.x, P.y, oy, P.vy, P.drop > 0); if (land !== null) { P.y = land; P.vy = 0; P.ground = true; } else if (P.ground && !onLedge(P.x, P.y)) P.ground = false;
        if (P.y < 70) { P.y = 70; P.vy = 0; }
      }
      S.en.forEach(E => {
        if (E.wait > 0) { E.wait -= dt; return; } if (E.trapped) return;
        E.jT -= dt; const sp = 70 * (E.mad ? 1.6 : 1);
        if (E.ground && E.jT <= 0) { E.jT = R.range(1.5, 4); if (Math.random() < 0.5) { E.vy = -560; E.ground = false; } else { E.drop = 0.25; E.ground = false; } }
        E.drop = Math.max(0, E.drop - dt); E.vx = Math.sign(E.vx || 1) * sp;
        E.vy = Math.min(600, E.vy + 1400 * dt); const oy = E.y; E.x += E.vx * dt; E.y += E.vy * dt;
        if (E.x < 60 || E.x > 1220) { E.vx = -E.vx; E.x = clamp(E.x, 60, 1220); }
        const land = this.standOn(E.x, E.y, oy, E.vy, E.drop > 0 && E.y < 650); if (land !== null) { E.y = land; E.vy = 0; E.ground = true; } else if (E.ground && !onLedge(E.x, E.y)) E.ground = false;
        if (E.ground && !onLedge(E.x + Math.sign(E.vx) * 20, E.y) && Math.random() < 0.7) E.vx = -E.vx; // usually turn at ledge ends
        S.p.forEach((P, i) => { if (P.inv > 0 || P.dizzy > 0 || P.held > 0) return; if (Math.abs(P.x - E.x) < 26 && Math.abs((P.y - 18) - (E.y - 16)) < 30) { P.dizzy = 1.4; P.inv = 2.6; P.vx = Math.sign(P.x - E.x) * 260; P.vy = -300; P.ground = false; if (!m.bot(i)) Sfx.bad(); MGH.pop('dizzy!', P.x, P.y - 60, '#fff', 18); } });
      });
      S.bub.forEach(B => { B.t += dt;
        if (B.t < 0.38) { B.x += B.vx * dt; B.vx *= Math.exp(-3 * dt); if (B.x < 60 || B.x > 1220) { B.vx = -B.vx * 0.3; B.x = clamp(B.x, 60, 1220); } }
        else { B.y = Math.max(96, B.y - 70 * dt); B.x = clamp(B.x + Math.sin(B.t * 2 + B.o) * 20 * dt, 60, 1220); }
        if (B.en) { const E = B.en; E.x = B.x; E.y = B.y + 18; if (B.t > 6) { B.dead = true; E.trapped = null; E.mad = 1; E.vy = -200; E.ground = false; MGH.pop('free!', B.x, B.y - 30, '#ff8a8a', 16); } }
        else if (B.t < 0.5) { const E = S.en.find(q => !q.trapped && q.wait <= 0 && Math.abs(q.x - B.x) < 30 && Math.abs((q.y - 16) - B.y) < 30); if (E) { B.en = E; E.trapped = B; B.t = 0.38; B.vx = 0; if (!m.bot(B.o)) Sfx.tone(900, 0.08, 'sine', 0.04, 1200); }
          else { const j = S.p.findIndex((P, q) => q !== B.o && P.held <= 0 && P.inv <= 0 && Math.abs(P.x - B.x) < 26 && Math.abs((P.y - 20) - B.y) < 30); if (j >= 0) { S.p[j].held = 1; B.dead = true; MGH.pop('bubbled!', S.p[j].x, S.p[j].y - 60, m.players[B.o].color, 16); } } }
        if (!B.en && B.t > 4) B.dead = true;
        if (!B.dead && B.t > 0.3) { const j = S.p.findIndex(P => P.held <= 0 && Math.abs(P.x - B.x) < 30 && Math.abs((P.y - 22) - B.y) < 34); if (j >= 0) { B.dead = true;
          if (B.en) { const E = B.en; S.en = S.en.filter(q => q !== E); S.p[j].pts += 2; Sfx.pop(); MGH.burst(B.x, B.y, [E.col, '#fff', m.players[j].color], 18, { speed: 240 }); MGH.pop('+2', B.x, B.y - 30, m.players[j].color, 24); S.fx.push({ x: B.x, y: B.y, t: 0, c: E.col }); this.spawnEnemy(S, 1.5); }
          else if (!m.bot(j)) Sfx.tone(500, 0.03, 'sine', 0.02); } }
      });
      S.bub = S.bub.filter(B => !B.dead);
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = v.ay = 0; v.a = v.b = false; if (P.held > 0 || P.dizzy > 0) return;
      P.bT -= dt;
      if (P.bT <= 0) { P.bT = R.range(0.3, 0.6);
        const tb = S.bub.filter(B => B.en).sort((p, q) => Math.hypot(p.x - P.x, p.y - P.y) - Math.hypot(q.x - P.x, q.y - P.y))[0];
        const sc = E => Math.abs(E.y - P.y) * 3 + Math.abs(E.x - P.x) + S.p.filter((Q, j) => j !== i && Q.goal && Q.goal.e === E).length * 400 + ((E.id * 7 + i * 13) % 5) * 40;
        const te = S.en.filter(E => !E.trapped && E.wait <= 0).sort((p, q) => sc(p) - sc(q))[0];
        P.goal = tb && (!te || Math.hypot(tb.x - P.x, tb.y - P.y) < 400) ? { x: tb.x, y: tb.y + 22, pop: true } : te ? { x: te.x, y: te.y, e: te } : null; }
      const G = P.goal; if (!G) return;
      if (G.e) { G.x = G.e.x; G.y = G.e.y; }
      const dy = G.y - P.y, dx = G.x - P.x;
      if (G.e && Math.abs(dy) < 30 && Math.abs(dx) < 300) { if (Math.abs(dx) < 110) { v.ax = -Math.sign(dx); return; } if (Math.sign(dx) !== P.face) v.ax = Math.sign(dx) * 0.4; else if (P.cd <= 0) v.b = !m.prev[i].b; return; }
      v.ax = Math.abs(dx) > 16 ? Math.sign(dx) : 0;
      if (P.ground && dy < -60 && BPL.some(([a, b, py]) => P.x > a && P.x < b && py < P.y - 20 && py > P.y - 135)) v.a = !m.prev[i].a;
      else if (P.ground && dy > 60 && P.y < 650) { v.ay = 1; v.a = !m.prev[i].a; }
      else if (P.ground && G.pop && Math.abs(dx) < 40 && dy < -20) v.a = !m.prev[i].a;
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { return `${S.p[i].pts} pts`; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = MGH.grad(g, 40, 720, ['#1a1040', '#2a1a5a']); g.fillRect(0, 40, 1280, 680);
      for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(160,140,255,0.12)'; g.beginPath(); g.arc((k * 211) % 1280, 80 + (k * 97) % 600, 6 + (k % 4) * 6, 0, 7); g.fill(); }
      const blocks = (x0, x1, y, h) => { for (let x = x0; x < x1; x += 20) for (let yy = y; yy < y + h; yy += 20) { g.fillStyle = ((x + yy) / 20) % 2 ? '#7a4ac8' : '#8a5ad8'; g.fillRect(x, yy, 20, 20); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, yy, 20, 4); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x, yy + 16, 20, 4); } };
      blocks(0, 40, 40, 680); blocks(1240, 1280, 40, 680);
      BPL.forEach(([a, b, y]) => blocks(a, b, y, y === 660 ? 60 : 20));
      S.en.forEach(E => { if (E.wait > 0) return; const c = E.mad ? '#ff7a6a' : E.col, sq = E.ground ? 1 + Math.abs(Math.sin(t * 10 + E.id)) * 0.08 : 1; g.save(); g.translate(E.x, E.y); g.scale(Math.sign(E.vx || 1) / sq, sq);
        const bg = g.createRadialGradient(-4, -22, 2, 0, -14, 20); bg.addColorStop(0, '#fff'); bg.addColorStop(0.35, c); bg.addColorStop(1, Char.shade ? Char.shade(c, -0.35) : c);
        g.fillStyle = bg; g.beginPath(); g.moveTo(-16, 0); g.quadraticCurveTo(-18, -30, 0, -30); g.quadraticCurveTo(18, -30, 16, 0); g.closePath(); g.fill();
        CUTE.eye(g, 2, -16, 4, 1); CUTE.eye(g, 10, -16, 4, 1); CUTE.blush(g, -2, -8, 3); CUTE.smile(g, 7, -8, 2, E.mad > 0);
        if (E.mad) { g.strokeStyle = '#3a1a10'; g.lineWidth = 2; g.beginPath(); g.moveTo(-1, -24); g.lineTo(5, -21); g.moveTo(14, -24); g.lineTo(8, -21); g.stroke(); }
        g.restore(); });
      S.p.forEach((P, i) => { if (P.inv > 0 && P.held <= 0 && Math.sin(t * 30 + i * 1.7) > 0.5) return; hero(g, m, i, P.x, P.y, 16, P.dizzy > 0 ? 'dizzy' : 'determined', { look: { x: P.face, y: 0 }, walk: P.ground && Math.abs(P.vx) > 30 ? 1 : 0 });
        if (P.held > 0) { g.strokeStyle = m.players[i].color; g.lineWidth = 3; g.fillStyle = 'rgba(200,240,255,0.25)'; g.beginPath(); g.arc(P.x, P.y - 20, 30, 0, 7); g.fill(); g.stroke(); } });
      S.bub.forEach(B => { const col = m.players[B.o].color, r = B.en ? 30 : 22, wob = Math.sin(B.t * 8) * 1.5, warn = B.en && B.t > 4.5 && Math.sin(t * 20) > 0;
        g.fillStyle = 'rgba(210,240,255,0.22)'; g.beginPath(); g.ellipse(B.x, B.y, r + wob, r - wob, 0, 0, 7); g.fill();
        g.strokeStyle = warn ? '#ff6a6a' : col; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(B.x - r * 0.4, B.y - r * 0.45, r * 0.25, r * 0.15, -0.6, 0, 7); g.fill(); });
      S.fx.forEach(f => { for (let q = 0; q < 6; q++) { const an = q / 6 * 6.28 + f.t * 3; MGH.star(g, f.x + Math.cos(an) * f.t * 70, f.y + Math.sin(an) * f.t * 70, 6, f.c, an, false); } });
      S.p.forEach((P, i) => MGH.text(g, `${m.players[i].name}: ${P.pts}`, 170 + i * 310, 708, 20, m.players[i].color, 'center', 'bold'));
    },
  });

  // ====================================================================== BRICK BREAKERS — four walls, one ball each, race to smash
  const BW = 320, BCOLS = 8, BRW = 34, BRH = 16, BX0 = 17, BY0 = 110, PADY = 662;
  const ROWC = ['#ff6a6a', '#ffa04a', '#ffe04a', '#6ad86a', '#4ab8ff', '#b07aff'];
  MG.def({
    id: 'brickrace', name: 'Brick Breakers', type: 'Race', controls: 'Move paddle + A launch', dur: 90,
    rows: [['pad', 'Slide your paddle left / right'], ['a', 'Launch the ball']],
    how: 'Everyone has their own wall of bricks. Bounce the ball off your paddle to smash bricks: +1 each. Where the ball hits the paddle sets its angle. Special bricks: ⚡ pushes an extra row of grey bricks onto every rival’s wall, ✚ makes your paddle wider for a while, ✦ gives you a second ball. Drop your ball and you lose 2 points. Clear your whole wall for +10 and a fresh one. Most points wins!',
    wins: 'Most points.',
    init(m, S) { S.f = [0, 1, 2, 3].map(() => { const F = { px: 160, pw: 64, wide: 0, pts: 0, balls: [], wall: [], serveT: 2, bT: 0, aim: 0 }; this.newWall(F); this.reset(F); return F; }); S.fx = []; },
    newWall(F) { F.wall = []; for (let r = 0; r < 6; r++) { const row = []; for (let c = 0; c < BCOLS; c++) { const q = Math.random(); row.push({ hp: r < 1 ? 2 : 1, sp: q < 0.06 ? 'zap' : q < 0.1 ? 'wide' : q < 0.13 ? 'multi' : null, col: ROWC[r] }); } F.wall.push(row); } },
    reset(F) { F.balls = [{ x: F.px, y: PADY - 12, vx: 0, vy: 0, stuck: true }]; F.serveT = 2; },
    addJunk(F) { const row = []; for (let c = 0; c < BCOLS; c++) row.push(Math.random() < 0.85 ? { hp: 1, sp: null, col: '#8a8a96' } : null); F.wall.unshift(row); if (F.wall.length > 14) F.wall.pop(); },
    update(m, S, dt) {
      S.fx.forEach(f => f.t += dt); S.fx = S.fx.filter(f => f.t < 0.6);
      S.f.forEach((F, i) => {
        const a = m.axis(i); F.wide = Math.max(0, F.wide - dt); F.pw = F.wide > 0 ? 100 : 64;
        F.px = clamp(F.px + (Math.abs(a.x) > 0.2 ? a.x : 0) * 560 * dt, F.pw / 2 + 6, BW - F.pw / 2 - 6);
        const spd = 400 + Math.min(160, m.t * 2);
        F.balls.forEach(B => {
          if (B.stuck) { B.x = F.px; B.y = PADY - 12; F.serveT -= dt; if (m.pressed(i, 'a') || F.serveT <= 0) { B.stuck = false; const an = -Math.PI / 2 + R.range(-0.4, 0.4); B.vx = Math.cos(an) * spd; B.vy = Math.sin(an) * spd; } return; }
          const k = spd / Math.hypot(B.vx, B.vy); B.vx *= k; B.vy *= k;
          for (let s = 0; s < 3; s++) {
            B.x += B.vx * dt / 3; B.y += B.vy * dt / 3;
            if (B.x < 8) { B.x = 8; B.vx = Math.abs(B.vx); } if (B.x > BW - 8) { B.x = BW - 8; B.vx = -Math.abs(B.vx); } if (B.y < 58) { B.y = 58; B.vy = Math.abs(B.vy); }
            if (B.vy > 0 && B.y > PADY - 10 && B.y < PADY + 6 && Math.abs(B.x - F.px) < F.pw / 2 + 7) { const off = clamp((B.x - F.px) / (F.pw / 2), -1, 1), an = -Math.PI / 2 + off * 1.05; B.vx = Math.cos(an) * spd; B.vy = Math.sin(an) * spd; B.y = PADY - 10; if (!m.bot(i)) Sfx.tone(300, 0.04, 'square', 0.03); }
            const c = Math.floor((B.x - BX0) / (BRW + 2)), r = Math.floor((B.y - BY0) / (BRH + 2));
            if (r >= 0 && r < F.wall.length && c >= 0 && c < BCOLS && F.wall[r][c]) { const br = F.wall[r][c], bx = BX0 + c * (BRW + 2), by = BY0 + r * (BRH + 2);
              const ox = Math.min(B.x - bx, bx + BRW - B.x), oy = Math.min(B.y - by, by + BRH - B.y); if (ox < oy) B.vx = -B.vx; else B.vy = -B.vy;
              br.hp--; if (br.hp <= 0) { F.wall[r][c] = null; F.pts += 1; S.fx.push({ x: i * BW + bx + BRW / 2, y: by + BRH / 2, t: 0, c: br.col });
                if (br.sp === 'zap') { S.f.forEach((Q, j) => { if (j !== i) this.addJunk(Q); }); Sfx.bad(); MGH.pop('⚡ JUNK ROWS SENT!', i * BW + 160, 300, m.players[i].color, 20); }
                else if (br.sp === 'wide') { F.wide = 12; MGH.pop('✚ WIDE!', i * BW + 160, 300, m.players[i].color, 20); Sfx.star(); }
                else if (br.sp === 'multi') { F.balls.push({ x: B.x, y: B.y, vx: -B.vx, vy: B.vy, stuck: false }); MGH.pop('✦ 2 BALLS!', i * BW + 160, 300, m.players[i].color, 20); Sfx.star(); }
                else if (!m.bot(i)) Sfx.tone(600 + r * 40, 0.03, 'square', 0.025); }
              break; }
          }
          if (B.y > 720) B.lost = true;
        });
        F.balls = F.balls.filter(B => !B.lost);
        if (!F.balls.length) { F.pts = Math.max(0, F.pts - 2); MGH.pop('−2', i * BW + 160, 600, '#ff8a8a', 26); if (!m.bot(i)) Sfx.bad(); this.reset(F); }
        while (F.wall.length && F.wall[F.wall.length - 1].every(b => !b)) F.wall.pop();
        if (!F.wall.length) { F.pts += 10; Sfx.win(); MGH.pop('WALL CLEARED! +10', i * BW + 160, 300, m.players[i].color, 22); this.newWall(F); }
      });
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], F = S.f[i]; v.ax = 0; v.a = false;
      if (F.balls.some(b => b.stuck)) { if (F.serveT < 1.2) v.a = !m.prev[i].a; return; }
      const B = F.balls.filter(b => b.vy > 0).sort((p, q) => q.y - p.y)[0];
      let tx = 160; if (B) { let x = B.x, y = B.y, vx = B.vx; for (let s = 0; s < 300 && y < PADY - 10; s++) { x += vx / 60; y += B.vy / 60; if (x < 8 || x > BW - 8) vx = -vx; } tx = clamp(x, 8, BW - 8); F.bT -= dt; if (F.bT <= 0) { F.bT = R.range(0.4, 1); F.aim = R.range(-0.6, 0.6); } tx -= F.aim * F.pw / 2; }
      tx += Math.sin(m.t * 1.7 + i * 2) * 16; const d = tx - F.px; v.ax = Math.abs(d) > 4 ? clamp(d / 40, -1, 1) : 0;
    },
    score(m, S) { return S.f.map(F => F.pts); },
    hud(m, S, i) { return `${S.f[i].pts} pts`; },
    draw(m, S, g) {
      S.f.forEach((F, i) => { const ox = i * BW, col = m.players[i].color;
        g.save(); g.translate(ox, 0); g.beginPath(); g.rect(0, 40, BW, 680); g.clip();
        g.fillStyle = '#0a0a1e'; g.fillRect(0, 40, BW, 680); g.strokeStyle = 'rgba(100,120,255,0.1)'; g.lineWidth = 1; for (let y = 60; y < 720; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(BW, y); g.stroke(); }
        g.fillStyle = col; g.fillRect(0, 40, 4, 680); g.fillRect(BW - 4, 40, 4, 680); g.fillRect(0, 40, BW, 4);
        F.wall.forEach((row, r) => row.forEach((b, c) => { if (!b) return; const x = BX0 + c * (BRW + 2), y = BY0 + r * (BRH + 2);
          g.fillStyle = b.col; g.fillRect(x, y, BRW, BRH); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y, BRW, 3); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y + BRH - 3, BRW, 3);
          if (b.hp > 1) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, BRW - 4, BRH - 4); }
          if (b.sp) MGH.text(g, b.sp === 'zap' ? '⚡' : b.sp === 'wide' ? '✚' : '✦', x + BRW / 2, y + 13, 13, '#fff', 'center', 'bold'); }));
        const pg = g.createLinearGradient(0, PADY, 0, PADY + 14); pg.addColorStop(0, '#fff'); pg.addColorStop(0.4, col); pg.addColorStop(1, Char.shade ? Char.shade(col, -0.4) : col); g.fillStyle = pg; MGH.rr(g, F.px - F.pw / 2, PADY, F.pw, 14, 7); g.fill();
        F.balls.forEach(B => { MGH.glow(g, B.x, B.y, 18, 'rgba(255,255,255,0.4)'); g.fillStyle = '#fff'; g.beginPath(); g.arc(B.x, B.y, 7, 0, 7); g.fill(); });
        if (F.balls.some(b => b.stuck)) MGH.text(g, 'A = launch', BW / 2, PADY + 40, 16, 'rgba(255,255,255,0.7)', 'center', 'bold');
        g.restore();
        MGH.text(g, `${m.players[i].name}  ${F.pts}`, ox + BW / 2, 82, 22, col, 'center', 'bold');
      });
      S.fx.forEach(f => { const a = 1 - f.t / 0.6; g.fillStyle = f.c; g.globalAlpha = a; for (let q = 0; q < 5; q++) g.fillRect(f.x - 3 + Math.cos(q * 1.3) * f.t * 60, f.y + Math.sin(q * 1.3) * f.t * 60 + f.t * f.t * 120, 6, 6); g.globalAlpha = 1; });
    },
  });

  // ====================================================================== PAPER ROUTE — ride the street, toss papers into the right mailboxes
  const LW = 320, ROADL = 78, ROADR = 242, RSY = 560;
  MG.def({
    id: 'paperroute', name: 'Paper Route', type: 'Race', controls: 'Steer + A toss left + B toss right', dur: 90,
    rows: [['pad', 'Steer · UP pedal faster · DOWN brake'], ['a', 'Toss a paper LEFT'], ['b', 'Toss a paper RIGHT']],
    how: 'Ride your bike up the street. Houses with a glowing mailbox are your customers: toss a paper into their mailbox for +2 (A tosses to the left, B to the right — toss when you are level with the mailbox). You carry 10 papers: ride over a paper bundle to refill. Dodge the cones, dogs and parked cars (puddles just slow you down) — crash and you lose a moment. Most points wins!',
    wins: 'Most points.',
    init(m, S) { S.l = [0, 1, 2, 3].map(() => ({ x: 160, wy: 0, v: 190, papers: 10, pts: 0, crash: 0, inv: 0, fly: [], world: this.makeWorld(), lean: 0, bT: 0 })); },
    makeWorld() { const W = { houses: [], obs: [], bundles: [] };
      for (let y = 200; y < 30000; y += 150) ['L', 'R'].forEach(sd => W.houses.push({ y: y + (sd === 'R' ? 75 : 0), sd, sub: Math.random() < 0.55, done: false, col: R.pick(['#e8b878', '#9ac8e8', '#e89a9a', '#b8e89a', '#d8b8f0']) }));
      for (let y = 500; y < 30000; y += R.range(150, 260)) W.obs.push({ y, x: R.range(ROADL + 16, ROADR - 16), k: R.pick(['cone', 'cone', 'puddle', 'dog', 'car']), ph: R.range(0, 6) });
      for (let y = 900; y < 30000; y += R.range(700, 1000)) W.bundles.push({ y, x: R.range(ROADL + 20, ROADR - 20), got: false });
      return W; },
    obsX(o, t) { return o.k === 'dog' ? clamp(o.x + Math.sin(t * 1.6 + o.ph) * 50, ROADL + 10, ROADR - 10) : o.x; },
    update(m, S, dt) {
      S.l.forEach((L, i) => { const a = m.axis(i), W = L.world; L.inv = Math.max(0, L.inv - dt);
        if (L.crash > 0) { L.crash -= dt; if (L.crash <= 0) L.inv = 1.2; }
        else { L.v += ((a.y < -0.4 ? 270 : a.y > 0.4 ? 110 : 190) - L.v) * Math.min(1, dt * 3); L.lean += ((Math.abs(a.x) > 0.2 ? a.x : 0) - L.lean) * Math.min(1, dt * 8); L.x = clamp(L.x + L.lean * 220 * dt, ROADL - 12, ROADR + 12); L.wy += L.v * dt;
          const toss = (d) => { if (L.papers <= 0) { if (!m.bot(i)) Sfx.tone(200, 0.05, 'square', 0.03); return; } L.papers--; L.fly.push({ x: L.x, wy: L.wy, d, t: 0 }); if (!m.bot(i)) Sfx.tone(800, 0.04, 'triangle', 0.03, 400); };
          if (m.pressed(i, 'a')) toss(-1); if (m.pressed(i, 'b')) toss(1);
          if (L.inv <= 0) W.obs.forEach(o => { if (o.hit || Math.abs(o.y - L.wy) > (o.k === 'car' ? 30 : 16) || Math.abs(this.obsX(o, m.t) - L.x) > (o.k === 'car' ? 28 : 16)) return; o.hit = true; if (o.k === 'puddle') { L.v *= 0.5; return; } L.crash = 1.1; L.v = 60; MG.shakeAmt = 3; if (!m.bot(i)) Sfx.thud(); MGH.pop('CRASH!', i * LW + L.x, RSY - 60, '#ff8a6a', 20); });
          W.bundles.forEach(b => { if (!b.got && Math.abs(b.y - L.wy) < 22 && Math.abs(b.x - L.x) < 26) { b.got = true; L.papers = 10; Sfx.coin(); MGH.pop('+10 papers', i * LW + L.x, RSY - 60, '#fff', 16); } }); }
        L.fly.forEach(p => { p.t += dt; p.wy += L.v * dt; p.x += p.d * 420 * dt;
          const mx = p.d < 0 ? 52 : LW - 52; if (!p.done && (p.d < 0 ? p.x <= mx : p.x >= mx)) { p.done = true; const h = W.houses.find(h => h.sd === (p.d < 0 ? 'L' : 'R') && Math.abs(h.y + 30 - p.wy) < 26);
            if (h && h.sub && !h.done) { h.done = true; L.pts += 2; Sfx.coin(); MGH.pop('+2', i * LW + mx, RSY - (h.y + 30 - L.wy) - 20, m.players[i].color, 22); } else if (!m.bot(i)) Sfx.tone(260, 0.04, 'triangle', 0.02); } });
        L.fly = L.fly.filter(p => p.t < 0.9); });
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], L = S.l[i], W = L.world; v.ax = v.ay = 0; v.a = v.b = false; if (L.crash > 0) return;
      let tx = 160; const ahead = W.obs.filter(o => !o.hit && o.y > L.wy - 10 && o.y < L.wy + 220 && o.k !== 'puddle');
      const b = W.bundles.find(q => !q.got && q.y > L.wy && q.y < L.wy + 400); if (b && L.papers < 5) tx = b.x;
      ahead.forEach(o => { const ox = this.obsX(o, m.t); if (Math.abs(ox - tx) < 46) tx = ox < 160 ? ox + 64 : ox - 64; });
      tx = clamp(tx, ROADL + 12, ROADR - 12); const d = tx - L.x; v.ax = Math.abs(d) > 6 ? clamp(d / 30, -1, 1) : 0; v.ay = ahead.length ? 0 : -1;
      L.bT -= dt; if (L.bT > 0) return;
      for (const h of W.houses) { if (!h.sub || h.done || h.tried) continue; const dy = h.y + 30 - L.wy; if (Math.abs(dy) < 12) { h.tried = true; if (Math.random() < 0.85) { if (h.sd === 'L') v.a = !m.prev[i].a; else v.b = !m.prev[i].b; L.bT = 0.15; } break; } }
    },
    score(m, S) { return S.l.map(L => L.pts); },
    hud(m, S, i) { return `${S.l[i].pts} pts · 📰${S.l[i].papers}`; },
    draw(m, S, g) {
      const t = m.t;
      S.l.forEach((L, i) => { const ox = i * LW, col = m.players[i].color, W = L.world, sy = wy => RSY - (wy - L.wy);
        g.save(); g.translate(ox, 0); g.beginPath(); g.rect(0, 40, LW, 680); g.clip();
        g.fillStyle = '#6ab84a'; g.fillRect(0, 40, LW, 680);
        g.fillStyle = '#c8c8c0'; g.fillRect(ROADL - 22, 40, 14, 680); g.fillRect(ROADR + 8, 40, 14, 680);
        g.fillStyle = '#4a4a52'; g.fillRect(ROADL - 8, 40, ROADR - ROADL + 16, 680);
        g.fillStyle = '#e8e8a0'; const off = L.wy % 60; for (let y = -20 + off; y < 720; y += 60) g.fillRect(158, y, 4, 30);
        W.houses.forEach(h => { const y = sy(h.y); if (y < -60 || y > 780) return; const left = h.sd === 'L', hx = left ? 4 : LW - 52;
          g.fillStyle = h.col; g.fillRect(hx, y - 20, 48, 46); g.fillStyle = '#a04a3a'; g.beginPath(); g.moveTo(hx - 4, y - 18); g.lineTo(hx + 24, y - 44); g.lineTo(hx + 52, y - 18); g.fill();
          g.fillStyle = '#fff8c0'; g.fillRect(hx + 8, y - 8, 12, 12); g.fillRect(hx + 28, y - 8, 12, 12); g.fillStyle = '#6a3a1a'; g.fillRect(hx + 18, y + 10, 12, 16);
          const mx = left ? 52 : LW - 52, my = y + 30; g.fillStyle = '#5a3a1a'; g.fillRect(mx - 2, my, 4, 14);
          if (h.sub) { if (!h.done) MGH.glow(g, mx, my - 4, 22, `rgba(255,230,120,${0.45 + 0.25 * Math.sin(t * 6)})`); g.fillStyle = h.done ? '#6ad86a' : '#e84a4a'; } else g.fillStyle = '#8a8a96';
          MGH.rr(g, mx - 9, my - 10, 18, 12, 5); g.fill(); if (h.sub && !h.done) { g.fillStyle = '#ffe04a'; g.fillRect(mx + (left ? 8 : -12), my - 16, 4, 8); } if (h.done) MGH.text(g, '✓', mx, my - 14, 14, '#fff', 'center', 'bold'); });
        W.bundles.forEach(b => { if (b.got) return; const y = sy(b.y); if (y < 0 || y > 760) return; g.fillStyle = '#f0f0e8'; g.fillRect(b.x - 12, y - 8, 24, 16); g.fillStyle = '#e84a4a'; g.fillRect(b.x - 12, y - 1, 24, 3); MGH.text(g, '📰', b.x, y - 10, 14, '#fff', 'center'); });
        W.obs.forEach(o => { const y = sy(o.y), x = this.obsX(o, t); if (y < -40 || y > 760) return;
          if (o.k === 'cone') { g.fillStyle = '#ff7a2a'; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 9, y + 6); g.lineTo(x - 9, y + 6); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 6, y - 6, 12, 3); }
          else if (o.k === 'puddle') { g.fillStyle = 'rgba(80,150,230,0.7)'; g.beginPath(); g.ellipse(x, y, 20, 9, 0, 0, 7); g.fill(); }
          else if (o.k === 'car') { g.fillStyle = '#4a7ad8'; MGH.rr(g, x - 20, y - 30, 40, 60, 8); g.fill(); g.fillStyle = '#9ad8ff'; g.fillRect(x - 14, y - 22, 28, 12); g.fillStyle = '#111'; g.fillRect(x - 23, y - 22, 4, 12); g.fillRect(x + 19, y - 22, 4, 12); g.fillRect(x - 23, y + 12, 4, 12); g.fillRect(x + 19, y + 12, 4, 12); }
          else { const dir = Math.cos(t * 1.6 + o.ph) > 0 ? 1 : -1; g.save(); g.translate(x, y); g.scale(dir, 1); g.fillStyle = '#c89a5a'; g.beginPath(); g.ellipse(0, 0, 14, 8, 0, 0, 7); g.fill(); g.beginPath(); g.arc(12, -6, 7, 0, 7); g.fill(); g.fillStyle = '#8a5a2a'; g.beginPath(); g.ellipse(9, -11, 3, 5, -0.4, 0, 7); g.fill(); CUTE.eye(g, 14, -7, 2, 1); g.fillStyle = '#333'; g.beginPath(); g.arc(19, -5, 1.6, 0, 7); g.fill(); g.restore(); } });
        L.fly.forEach(p => { const y = sy(p.wy); g.save(); g.translate(p.x, y); g.rotate(p.t * 14); g.fillStyle = '#f8f8f0'; g.fillRect(-7, -3, 14, 6); g.fillStyle = '#888'; g.fillRect(-7, -1, 14, 1); g.restore(); });
        const wob = L.crash > 0 ? Math.sin(t * 30) * 0.5 : L.lean * 0.25; if (L.inv > 0 && Math.sin(t * 30) > 0.4) g.globalAlpha = 0.5;
        g.save(); g.translate(L.x, RSY); g.rotate(wob);
        g.fillStyle = '#222'; g.beginPath(); g.ellipse(0, 16, 4, 11, 0, 0, 7); g.ellipse(0, -16, 4, 11, 0, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 14); g.lineTo(0, -14); g.moveTo(-10, -12); g.lineTo(10, -12); g.stroke();
        g.restore(); hero(g, m, i, L.x, RSY + 4, 13, L.crash > 0 ? 'dizzy' : 'determined', { look: { x: 0, y: -1 } }); g.globalAlpha = 1;
        g.restore();
        g.fillStyle = 'rgba(0,0,0,0.55)'; MGH.rr(g, ox + 10, 48, LW - 20, 34, 10); g.fill();
        MGH.text(g, m.players[i].name, ox + 22, 72, 18, col, 'left', 'bold'); MGH.text(g, `${L.pts} pts  📰${L.papers}`, ox + LW - 22, 72, 18, '#fff', 'right', 'bold');
        g.fillStyle = '#000'; g.fillRect(ox + LW - 2, 40, 4, 680);
      });
    },
  });
  // ====================================================================== YOU GOT MAIL — find the right person in a busy street, round after round
  const MW = 4200, STRIP = 170, MSKIN = ['#f8d8b8', '#e8b890', '#c88a5a', '#8a5a3a'], MHAIR = ['#2a1a10', '#8a4a1a', '#e8c050', '#c8382a', '#9a9aa6'],
    MSHIRT = ['#e84a4a', '#4a8ae8', '#4ac86a', '#e8b84a', '#a05ae8', '#f08ac0'], MPANTS = ['#2a3a6a', '#6a4a2a', '#3a3a3a'], MHAT = ['none', 'cap', 'top', 'beanie', 'bow'];
  const TRAITS = { skin: 4, hair: 5, shirt: 6, pants: 3, hat: 5, glass: 2, stache: 2 };
  const randLook = () => { const o = {}; for (const k in TRAITS) o[k] = R.int(0, TRAITS[k] - 1); return o; };
  const sameLook = (a, b) => Object.keys(TRAITS).every(k => a[k] === b[k]);
  const nearLook = (base, d) => { for (;;) { const o = Object.assign({}, base); R.shuffle(Object.keys(TRAITS)).slice(0, d).forEach(k => { let v; do v = R.int(0, TRAITS[k] - 1); while (v === base[k]); o[k] = v; }); if (!sameLook(o, base)) return o; } };
  // a townsperson: feet at (x, y), s = scale
  const person = (g, x, y, s, L, t, walk, face) => {
    const st = walk ? Math.sin(t * 9) : 0, bob = walk ? Math.abs(Math.sin(t * 9)) * 1.5 : Math.sin(t * 2) * 0.6, lk = (face || 1) * 1.6;
    const skin = MSKIN[L.skin], hair = MHAIR[L.hair], shirt = MSHIRT[L.shirt], sh = c => (Char.shade ? Char.shade(c, -0.25) : c);
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(0, 0, 13, 3.5, 0, 0, 7); g.fill();
    // legs + shoes
    g.strokeStyle = MPANTS[L.pants]; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-4, -17); g.lineTo(-4 - st * 3, -3); g.moveTo(4, -17); g.lineTo(4 + st * 3, -3); g.stroke();
    g.fillStyle = '#3a2a22'; g.beginPath(); g.ellipse(-5 - st * 3, -2, 4.5, 2.6, 0, 0, 7); g.ellipse(5 + st * 3, -2, 4.5, 2.6, 0, 0, 7); g.fill();
    g.translate(0, -bob);
    // body: a rounded shirt with a collar
    const bg = g.createLinearGradient(-10, 0, 10, 0); bg.addColorStop(0, shirt); bg.addColorStop(1, sh(shirt)); g.fillStyle = bg; MGH.rr(g, -10, -36, 20, 22, 8); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.moveTo(-4, -36); g.lineTo(0, -31); g.lineTo(4, -36); g.closePath(); g.fill();
    // arms
    g.strokeStyle = shirt; g.lineWidth = 5; g.beginPath(); g.moveTo(-9, -32); g.lineTo(-12 - st * 2, -21); g.moveTo(9, -32); g.lineTo(12 + st * 2, -21); g.stroke();
    g.fillStyle = skin; g.beginPath(); g.arc(-12 - st * 2, -20, 2.8, 0, 7); g.arc(12 + st * 2, -20, 2.8, 0, 7); g.fill();
    // head (big and round), ears
    g.fillStyle = skin; g.beginPath(); g.arc(-11.5, -48, 3, 0, 7); g.arc(11.5, -48, 3, 0, 7); g.fill();
    const hg = g.createRadialGradient(-3, -52, 2, 0, -48, 13); hg.addColorStop(0, '#fff'); hg.addColorStop(0.25, skin); hg.addColorStop(1, sh(skin)); g.fillStyle = hg; g.beginPath(); g.arc(0, -48, 12, 0, 7); g.fill();
    // hair: a full cap with a fringe, and sides
    g.fillStyle = hair; g.beginPath(); g.arc(0, -50, 12.6, Math.PI * 0.95, Math.PI * 2.05); g.quadraticCurveTo(6, -53, 2, -55); g.quadraticCurveTo(-4, -51, -12.4, -48); g.closePath(); g.fill();
    g.fillRect(-12.6, -50, 3.2, 7); g.fillRect(9.4, -50, 3.2, 7);
    // face: two shiny eyes, blush, nose, smile or moustache
    const ex = lk;
    for (const sx of [-4.6, 4.6]) { g.fillStyle = '#2a1a1a'; g.beginPath(); g.ellipse(sx + ex, -47, 2.2, 2.8, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(sx + ex - 0.7, -48, 0.9, 0, 7); g.fill(); }
    if (L.glass) { g.strokeStyle = '#222'; g.lineWidth = 1.3; g.beginPath(); g.arc(-4.6 + ex, -47, 4, 0, 7); g.moveTo(8.6 + ex, -47); g.arc(4.6 + ex, -47, 4, 0, 7); g.moveTo(-0.6 + ex, -47.5); g.lineTo(0.6 + ex, -47.5); g.stroke(); }
    g.fillStyle = 'rgba(255,120,140,0.45)'; g.beginPath(); g.ellipse(-7.5, -42.5, 2.6, 1.6, 0, 0, 7); g.ellipse(7.5, -42.5, 2.6, 1.6, 0, 0, 7); g.fill();
    g.fillStyle = sh(skin); g.beginPath(); g.ellipse(ex * 0.5, -43.5, 1.4, 1.1, 0, 0, 7); g.fill();
    if (L.stache) { g.fillStyle = hair; g.beginPath(); g.ellipse(-2.6 + ex * 0.5, -40.6, 3.2, 1.6, 0.3, 0, 7); g.ellipse(2.6 + ex * 0.5, -40.6, 3.2, 1.6, -0.3, 0, 7); g.fill(); }
    else { g.strokeStyle = '#7a2a1a'; g.lineWidth = 1.3; g.beginPath(); g.arc(ex * 0.5, -41.5, 2.4, 0.3, Math.PI - 0.3); g.stroke(); }
    // hats
    const hc = ['', '#d83a3a', '#2a2a32', '#3a8ac8', '#ff6aa8'][L.hat];
    if (L.hat === 1) { g.fillStyle = hc; g.beginPath(); g.arc(0, -54, 11.5, Math.PI, 0); g.fill(); g.fillStyle = sh(hc); g.beginPath(); g.ellipse((face || 1) * 9, -54, 9, 2.6, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -65, 1.8, 0, 7); g.fill(); }
    else if (L.hat === 2) { g.fillStyle = hc; g.fillRect(-9, -76, 18, 19); g.beginPath(); g.ellipse(0, -57, 15, 3.2, 0, 0, 7); g.fill(); g.fillStyle = '#d83a3a'; g.fillRect(-9, -62, 18, 3.5); }
    else if (L.hat === 3) { g.fillStyle = hc; g.beginPath(); g.arc(0, -54, 12.6, Math.PI, 0); g.fill(); g.fillStyle = sh(hc); g.fillRect(-12.6, -55, 25.2, 4.5); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -67, 3.5, 0, 7); g.fill(); }
    else if (L.hat === 4) { g.fillStyle = hc; g.beginPath(); g.moveTo(6, -60); g.lineTo(-2, -65); g.lineTo(-2, -55); g.closePath(); g.moveTo(6, -60); g.lineTo(14, -65); g.lineTo(14, -55); g.closePath(); g.fill(); g.fillStyle = sh(hc); g.beginPath(); g.arc(6, -60, 2.6, 0, 7); g.fill(); }
    g.restore();
  };

  MG.def({
    id: 'gotmail', name: 'You Got Mail', type: 'Race', controls: 'Walk + A deliver', dur: 0,
    rows: [['pad', 'Walk left / right along the street'], ['a', 'Hand the letter to the person you are next to']],
    how: 'Each round everyone gets the SAME letter, with a picture of who it is for. Walk up and down the busy street, find that exact person and press A next to them to deliver it. First to deliver scores 5, then 3, then 2, then 1. Careful: lots of people look alike — check the hair, hat, shirt, trousers, glasses and moustache. Give it to the wrong person and you are stuck apologising for a moment. 4 rounds, and every round the lookalikes get closer. Most points wins!',
    wins: 'Most points after 4 rounds.',
    init(m, S) { S.pts = [0, 0, 0, 0]; S.round = 0; this.newRound(m, S); },
    newRound(m, S) {
      const r = S.round, near = [3, 6, 9, 12][r], d = [3, 2, 1, 1][r];
      S.target = randLook(); S.folk = []; S.ph = 'show'; S.pt = 0; S.order = 0;
      const looks = [S.target]; for (let k = 0; k < near; k++) looks.push(nearLook(S.target, d + (r === 3 ? 0 : R.int(0, 1))));
      while (looks.length < 24) { const L = randLook(); if (!sameLook(L, S.target)) looks.push(L); }
      R.shuffle(looks).forEach((L, k) => S.folk.push({ L, x: 300 + k * ((MW - 600) / 23) + R.range(-60, 60), home: 0, vx: 0, wait: R.range(0, 3), face: R.pick([-1, 1]), nope: 0, happy: 0, target: sameLook(L, S.target) }));
      S.folk.forEach(F => F.home = F.x);
      S.p = [0, 1, 2, 3].map(i => ({ x: MW / 2 - 90 + i * 60, face: 1, vx: 0, stuck: 0, done: 0, cam: MW / 2, bT: 0, goal: null, skip: [] }));
    },
    update(m, S, dt) {
      S.pt += dt;
      if (S.ph === 'show') { if (S.pt > 3) { S.ph = 'go'; S.pt = 0; } return; }
      if (S.ph === 'end') { if (S.pt > 3) { S.round++; if (S.round >= 4) { m.finish(S.pts.slice()); return; } this.newRound(m, S); } return; }
      S.folk.forEach(F => { F.nope = Math.max(0, F.nope - dt); F.wait -= dt;
        if (F.happy > 0) return;
        if (F.wait <= 0) { if (F.vx) { F.vx = 0; F.wait = R.range(1, 3); } else { F.vx = R.pick([-1, 1]) * R.range(30, 60); F.face = Math.sign(F.vx); F.wait = R.range(1.5, 4); } }
        F.x += F.vx * dt; if (Math.abs(F.x - F.home) > 160) { F.vx = -Math.sign(F.x - F.home) * Math.abs(F.vx); F.face = Math.sign(F.vx); } F.x = clamp(F.x, 60, MW - 60); });
      for (let i = 0; i < 4; i++) { const P = S.p[i], a = m.axis(i);
        P.cam += (clamp(P.x, 640, MW - 640) - P.cam) * Math.min(1, dt * 8);
        if (P.done) continue;
        if (P.stuck > 0) { P.stuck -= dt; continue; }
        if (Math.abs(a.x) > 0.25) P.face = Math.sign(a.x); P.vx += ((Math.abs(a.x) > 0.25 ? a.x * 300 : 0) - P.vx) * Math.min(1, dt * 12); P.x = clamp(P.x + P.vx * dt, 40, MW - 40);
        if (m.pressed(i, 'a')) { const F = S.folk.filter(q => Math.abs(q.x - P.x) < 46).sort((p, q) => Math.abs(p.x - P.x) - Math.abs(q.x - P.x))[0];
          if (!F) continue;
          if (F.target) { const pts = [5, 3, 2, 1][S.order++]; P.done = S.order; S.pts[i] += pts; F.happy = 1; Sfx.coin(); MGH.pop(`+${pts} delivered!`, 640, 40 + i * STRIP + 60, m.players[i].color, 22); }
          else { P.stuck = 1.6; F.nope = 1.6; if (!m.bot(i)) Sfx.bad(); MGH.pop('Not me!', 640, 40 + i * STRIP + 60, '#ff8a8a', 20); } } }
      if (S.p.every(P => P.done) || S.pt > 50) { S.ph = 'end'; S.pt = 0; S.folk.forEach(F => { if (F.target) F.happy = 1; }); }
    },
    bot(m, S, i, dt) {
      const v = m.vin[i], P = S.p[i]; v.ax = 0; v.a = false; if (S.ph !== 'go' || P.done || P.stuck > 0) return;
      // look at people within view; usually spot the right one, but later rounds fool the bots more often
      P.bT -= dt;
      if (P.bT <= 0) { P.bT = 0.4; if (!P.goal || P.skip.includes(P.goal)) { P.goal = null; const fool = [0.03, 0.08, 0.16, 0.24][S.round];
        const seen = S.folk.filter(F => Math.abs(F.x - P.x) < 520 && !P.skip.includes(F));
        const right = seen.find(F => F.target); if (right && Math.random() < 0.6) P.goal = right;
        else { const wrong = seen.find(F => !F.target && Object.keys(TRAITS).filter(k => F.L[k] !== S.target[k]).length === 1); if (wrong && Math.random() < fool) P.goal = wrong; }
        seen.forEach(F => { if (F !== P.goal && Math.abs(F.x - P.x) < 300 && !F.target) P.skip.push(F); }); } }
      if (P.goal) { const dx = P.goal.x - P.x; if (Math.abs(dx) < 28) { v.a = !m.prev[i].a; if (!P.goal.target) { P.skip.push(P.goal); P.goal = null; } } else v.ax = Math.sign(dx); return; }
      if (!P.dir) P.dir = i % 2 ? 1 : -1; if (P.x < 120) P.dir = 1; if (P.x > MW - 120) P.dir = -1; v.ax = P.dir;
    },
    score(m, S) { return S.pts.slice(); },
    hud(m, S, i) { return `${S.pts[i]} pts`; },
    draw(m, S, g) {
      const t = m.t;
      for (let i = 0; i < 4; i++) { const P = S.p[i], y0 = 40 + i * STRIP, col = m.players[i].color, cx = P.cam - 640, gy = y0 + STRIP - 22;
        g.save(); g.beginPath(); g.rect(0, y0, 1280, STRIP); g.clip();
        g.fillStyle = MGH.grad(g, y0, y0 + STRIP, ['#8ad0ff', '#e0f4ff']); g.fillRect(0, y0, 1280, STRIP);
        // houses (parallax-free so you can learn where people are)
        for (let k = Math.floor(cx / 180) - 1; k < Math.floor(cx / 180) + 9; k++) { const hx = k * 180 - cx, hc = ['#e8b878', '#9ac8e8', '#e89a9a', '#b8e89a', '#d8b8f0', '#f0d890'][((k % 6) + 6) % 6];
          g.fillStyle = hc; g.fillRect(hx + 10, gy - 92, 150, 92); g.fillStyle = '#a04a3a'; g.beginPath(); g.moveTo(hx + 2, gy - 90); g.lineTo(hx + 85, gy - 128); g.lineTo(hx + 168, gy - 90); g.fill();
          g.fillStyle = '#fff8c0'; g.fillRect(hx + 28, gy - 74, 26, 22); g.fillRect(hx + 116, gy - 74, 26, 22); g.fillStyle = '#6a3a1a'; g.fillRect(hx + 72, gy - 52, 26, 52);
          MGH.text(g, String(k + 1), hx + 85, gy - 98, 14, '#5a3a1a', 'center', 'bold'); }
        g.fillStyle = '#b8b8b0'; g.fillRect(0, gy, 1280, 22); g.fillStyle = '#9a9a92'; for (let x = -((cx % 60) + 60) % 60; x < 1280; x += 60) g.fillRect(x, gy, 2, 22);
        // people
        S.folk.forEach(F => { const x = F.x - cx; if (x < -40 || x > 1320) return; person(g, x, gy + 12, 1.15, F.L, t + F.home, F.vx !== 0 && !F.happy, F.face);
          if (F.nope > 0) MGH.text(g, '✋ Not me!', x, gy - 74, 14, '#ff6a6a', 'center', 'bold');
          if (F.happy > 0) MGH.text(g, '💌 ♥', x, gy - 78, 18, '#ff6aa8', 'center', 'bold'); });
        // everyone (rivals faded), you on top
        S.p.forEach((Q, j) => { if (j === i) return; const x = Q.x - cx; if (x < -30 || x > 1310) return; g.globalAlpha = 0.45; hero(g, m, j, x, gy + 14, 17, 'determined', { look: { x: Q.face, y: 0 } }); g.globalAlpha = 1; });
        hero(g, m, i, P.x - cx, gy + 16, 20, P.stuck > 0 ? 'sad' : P.done ? 'cheer' : 'determined', { look: { x: P.face, y: 0 }, walk: Math.abs(P.vx) > 30 ? 1 : 0 });
        if (!P.done) { g.save(); g.translate(P.x - cx + P.face * 22, gy - 24); g.fillStyle = '#fff'; g.fillRect(-9, -6, 18, 12); g.strokeStyle = '#c83a3a'; g.lineWidth = 1.5; g.strokeRect(-9, -6, 18, 12); g.beginPath(); g.moveTo(-9, -6); g.lineTo(0, 1); g.lineTo(9, -6); g.stroke(); g.restore(); }
        g.restore();
        // the letter card: who it's for
        g.fillStyle = 'rgba(255,255,255,0.92)'; MGH.rr(g, 10, y0 + 8, 150, STRIP - 16, 12); g.fill(); g.strokeStyle = col; g.lineWidth = 4; g.stroke();
        MGH.text(g, m.players[i].name, 85, y0 + 28, 15, col, 'center', 'bold');
        if (S.ph !== 'end') { person(g, 85, y0 + STRIP - 20, 1.6, S.target, t, false, 1); MGH.text(g, 'deliver to:', 85, y0 + 46, 12, '#555', 'center', 'bold'); }
        MGH.text(g, P.done ? `✓ #${P.done}` : P.stuck > 0 ? 'oops!' : '', 85, y0 + STRIP - 4, 14, P.done ? '#2a9a3a' : '#d84a4a', 'center', 'bold');
        g.fillStyle = 'rgba(0,0,0,0.45)'; MGH.rr(g, 1140, y0 + 10, 128, 30, 8); g.fill(); MGH.text(g, `${S.pts[i]} pts`, 1204, y0 + 31, 18, '#fff', 'center', 'bold');
        g.fillStyle = '#1a1a2a'; g.fillRect(0, y0 + STRIP - 2, 1280, 3);
      }
      if (S.ph === 'show') MGH.label(g, `Round ${S.round + 1} of 4 — look closely at who the letter is for!`, 640, 380, 28, '#fff');
      if (S.ph === 'end') MGH.label(g, S.round >= 3 ? 'All letters delivered!' : 'Round over — next letter coming!', 640, 380, 28, '#ffe680');
    },
  });
})();
