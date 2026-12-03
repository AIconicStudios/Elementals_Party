// ======================================================================== TENNIS — doubles (2 vs 2) and a singles duel (1 vs 1)
// A broadcast-view court: one side near the camera, one far. Move anywhere on your half, press A as the ball reaches you to
// swing — the stick aims the shot (left / right, forward = short, back = deep). B hits a high lob. Hit a ball that is up high
// to SMASH it. The ball may bounce once on your side; a shot that lands out or hits the net gives the point away.
(() => {
  const NETH = 34, G = 900, WIN = 5;
  const S_ = (x, y, d) => ({ x, y, d, o: false, m: false });
  const prj = (x, y, z = 0) => { const s = 0.74 + 0.26 * y; return { x: 640 + x * 330 * s, y: 200 + 432 * y - z * s * 0.85, s }; };
  const lerp = (a, b, t) => a + (b - a) * t;

  function racket(g, hx, hy, a, r, col) { // a = angle the racket points (radians, local space)
    const c = Math.cos(a), s = Math.sin(a), L = r * 0.5, R0 = r * 0.42;
    g.save(); g.lineCap = 'round';
    g.strokeStyle = '#2a2a3a'; g.lineWidth = r * 0.13; g.beginPath(); g.moveTo(hx - c * r * 0.08, hy - s * r * 0.08); g.lineTo(hx + c * L, hy + s * L); g.stroke();
    g.strokeStyle = col; g.lineWidth = r * 0.07; g.beginPath(); g.moveTo(hx + c * r * 0.15, hy + s * r * 0.15); g.lineTo(hx + c * L, hy + s * L); g.stroke();
    g.translate(hx + c * (L + R0), hy + s * (L + R0)); g.rotate(a);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(0, 0, R0, R0 * 0.78, 0, 0, 7); g.fill();
    g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(k * R0 * 0.22, -R0); g.lineTo(k * R0 * 0.22, R0); g.stroke(); g.beginPath(); g.moveTo(-R0, k * R0 * 0.2); g.lineTo(R0, k * R0 * 0.2); g.stroke(); } g.restore();
    g.strokeStyle = col; g.lineWidth = r * 0.1; g.beginPath(); g.ellipse(0, 0, R0, R0 * 0.78, 0, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = r * 0.03; g.beginPath(); g.ellipse(0, 0, R0 * 0.93, R0 * 0.72, 0, 3.6, 5.2); g.stroke();
    g.restore();
  }
  // swing poses: back → contact → follow-through (local space, facing left = front is −x)
  const KEYS = [{ x: 0.95, y: -0.1, a: -1.1 }, { x: -1.55, y: -0.15, a: Math.PI * 1.0 }, { x: -0.5, y: -1.35, a: -2.1 }];
  function pose(sw, ready) { // sw: 0..1 swing progress, −1 = idle
    if (sw < 0) return ready ? { x: -1.15, y: 0.15, a: -1.75 } : { x: -1.0, y: 0.3, a: -1.95 };
    const t = sw * 2, k = Math.min(1, Math.floor(t)), f = t - k, A = KEYS[k], B = KEYS[k + 1];
    return { x: lerp(A.x, B.x, f), y: lerp(A.y, B.y, f), a: lerp(A.a, B.a, f) };
  }

  function make(id, name, duel) {
    MG.def({
      id, name, type: duel ? 'Duel' : 'Arena', mode: duel ? 'duel' : '2v2', controls: 'Move + A & B', dur: 90, sport: true,
      rows: [['pad', 'Run · aim the shot'], ['a', 'Swing (as the ball reaches you)'], ['b', 'Lob (high & deep)']],
      how: (duel ? 'Singles tennis, one on one! ' : 'Doubles tennis, two against two! ') + 'Run to the ball and press A just as it reaches you to hit it back. Hold the stick LEFT / RIGHT to aim, FORWARD for a short drop shot or BACK for a deep one. B hits a high lob. Hit a high ball to SMASH it! The ball may bounce once on your side — if it lands out or hits the net, the other side scores. First to ' + WIN + ' points wins.',
      wins: `First to ${WIN} points (or the most when time runs out).`,
      init(m, S) {
        S.on = duel ? DU.pair(m) : [0, 1, 2, 3]; S.pts = [0, 0]; S.half = duel ? 0.75 : 1; S.srvT = R.int(0, 1); S.srvK = [0, 0]; S.trail = [];
        S.b = m.players.map((p, i) => ({ x: 0, y: 0, face: 1, sw: -1, buf: 0, cd: 0, aimX: 0, on: S.on.includes(i), seed: i * 1.37 }));
        this.serve(m, S);
      },
      team(m, i) { return m.teamOf(i); },
      members(m, S, tm) { return S.on.filter(i => m.teamOf(i) === tm); },
      serve(m, S) {
        const tm = S.srvT, mem = this.members(m, S, tm), sv = mem[S.srvK[tm] % mem.length]; S.srvK[tm]++;
        S.server = sv; S.ph = 'serve'; S.st = 0; S.last = -1; S.lastTm = -1; S.bn = 0; S.shot = 0; S.trail = [];
        const side = (S.pts[0] + S.pts[1]) % 2 ? -1 : 1; // alternate deuce / ad court
        for (const t of [0, 1]) this.members(m, S, t).forEach((i, k, arr) => { const b = S.b[i], far = t === 1;
          if (i === sv) { b.x = side * 0.38 * (far ? -1 : 1); b.y = far ? -0.06 : 1.06; }
          else if (t === tm) { b.x = -side * 0.45 * (far ? -1 : 1); b.y = far ? 0.3 : 0.7; } // partner at the net
          else { const recv = arr.length === 1 || k === (S.srvK[tm] + 1) % 2; b.x = (recv ? -side : side) * 0.45 * (far ? 1 : -1) * (arr.length === 1 ? 1 : 1); b.y = far ? (recv ? 0.0 : 0.28) : (recv ? 1.0 : 0.72); }
          b.sw = -1; b.buf = 0; b.cd = 0; });
        const s = S.b[sv]; S.ball = { x: s.x + 0.06, y: s.y, z: 60, vx: 0, vy: 0, vz: 0, held: true };
      },
      point(m, S, tm, msg) {
        if (S.ph !== 'play' && S.ph !== 'serveFly') return;
        S.pts[tm]++; S.ph = 'point'; S.st = 0; S.flash = { tm, msg }; Sfx.whistle(); S.srvT = 1 - S.srvT;
        const B = S.ball, p = prj(B.x, B.y); MGH.burst(p.x, p.y, ['#fff', '#e8ff5a'], 14, { speed: 200 });
        if (S.pts[tm] >= WIN) S.over = true;
      },
      hit(m, S, i, kind, q) {
        const b = S.b[i], B = S.ball, tm = m.teamOf(i), far = tm === 1, a = m.axis(i), H = S.half;
        let tx, ty, T;
        if (m.bot(i)) { // aim away from the nearest opponent, sometimes short
          const opp = this.members(m, S, 1 - tm).map(j => S.b[j]); const ox = opp.length ? opp.reduce((s, o) => s + o.x, 0) / opp.length : 0;
          tx = clamp(-Math.sign(ox || R.pick([-1, 1])) * R.range(0.25, 0.7) * H, -H * 0.85, H * 0.85); ty = far ? R.range(0.62, 0.92) : R.range(0.08, 0.38);
          if (Math.random() < 0.12) kind = kind === 'smash' ? kind : 'lob';
        } else {
          tx = Math.abs(a.x) > 0.3 ? a.x * H * 0.82 : R.range(-0.3, 0.3) * H; const fwd = far ? a.y : -a.y; // forward = toward the net
          ty = far ? (fwd > 0.4 ? 0.64 : fwd < -0.4 ? 0.93 : 0.8) : (fwd > 0.4 ? 0.36 : fwd < -0.4 ? 0.07 : 0.2);
        }
        const err = (1 - q) * 0.32 + (m.bot(i) ? 0.06 : 0.04); tx += R.range(-err, err); ty += R.range(-err, err) * 0.6;
        if (kind === 'lob') { T = 1.45; ty = far ? R.range(0.82, 0.97) : R.range(0.03, 0.18); }
        else if (kind === 'smash') T = 0.42; else T = 0.92 - q * 0.22;
        B.vx = (tx - B.x) / T; B.vy = (ty - B.y) / T; B.vz = G * T / 2 - B.z / T; B.held = false;
        // make sure a normal shot clears the net (a bad swing may still not)
        const tn = (0.5 - B.y) / B.vy; if (tn > 0 && tn < T) { const zn = B.z + B.vz * tn - G * tn * tn / 2; if (zn < NETH + 8 && q > 0.35) B.vz += (NETH + 14 - zn) / tn; }
        S.last = i; S.lastTm = tm; S.bn = 0; S.shot++; b.sw = 0; b.buf = 0; b.cd = 0.3;
        const p = prj(B.x, B.y, B.z);
        if (kind === 'smash') { Sfx.punch(); MGH.shake(5); MGH.pop('SMASH!', p.x, p.y - 30, '#ffe14d', 26); MGH.burst(p.x, p.y, ['#fff', '#ffe14d'], 16, { speed: 280 }); }
        else { Sfx.tone(kind === 'lob' ? 520 : 760, 0.05, 'square', 0.06, -200); if (q > 0.85 && kind !== 'lob') MGH.pop('NICE!', p.x, p.y - 26, '#bff', 18); }
      },
      update(m, S, dt) {
        S.st += dt;
        if (S.flash && S.ph !== 'point') S.flash = null;
        if (S.ph === 'point') { if (S.st > 1.5) { if (S.over) { m.finish(this.score(m, S)); S.ph = 'done'; return; } this.serve(m, S); } }
        if (S.ph === 'done') return;
        // players
        S.on.forEach(i => { const b = S.b[i], tm = m.teamOf(i), far = tm === 1, a = m.axis(i);
          b.sw = b.sw >= 0 ? (b.sw + dt / 0.32 > 1 ? -1 : b.sw + dt / 0.32) : -1; b.buf = Math.max(0, b.buf - dt); b.cd -= dt;
          const lock = S.ph === 'serve' && i === S.server;
          if (!lock && S.ph !== 'point') { b.x += a.x * 1.2 * dt; b.y += a.y * 0.78 * dt; }
          b.x = clamp(b.x, -1.3, 1.3); b.y = far ? clamp(b.y, -0.12, 0.44) : clamp(b.y, 0.56, 1.2);
          if (Math.abs(a.x) > 0.3) b.face = Math.sign(a.x); else if (S.ph === 'play') b.face = S.ball.x > b.x ? 1 : -1;
          if (m.pressed(i, 'a') || m.pressed(i, 'b')) { b.buf = 0.26; b.lob = m.pressed(i, 'b'); if (b.sw < 0 && !(S.ph === 'serve' && i === S.server)) b.sw = 0; }
        });
        const B = S.ball;
        if (S.ph === 'serve') { const s = S.b[S.server]; B.x = s.x + 0.07 * s.face; B.y = s.y; B.z = 70 + Math.abs(Math.sin(S.st * 3)) * 30;
          if (S.b[S.server].buf > 0 || S.st > 6) { const far = m.teamOf(S.server) === 1, side = s.x > 0 ? -1 : 1;
            const tx = side * R.range(0.15, 0.6) * S.half * (1), ty = far ? R.range(0.58, 0.74) : R.range(0.26, 0.42), T = 0.8;
            B.z = 150; B.vx = (tx - B.x) / T; B.vy = (ty - B.y) / T; B.vz = G * T / 2 - B.z / T; B.held = false;
            S.last = S.server; S.lastTm = m.teamOf(S.server); S.bn = 0; S.shot++; S.ph = 'serveFly'; s.sw = 0; s.buf = 0; s.cd = 0.4; Sfx.tone(820, 0.05, 'square', 0.06, -250); }
          return; }
        if (S.ph !== 'play' && S.ph !== 'serveFly') return;
        const py = B.y; B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; B.vz -= G * dt;
        S.trail.push({ x: B.x, y: B.y, z: B.z }); if (S.trail.length > 8) S.trail.shift();
        // net
        if ((py - 0.5) * (B.y - 0.5) <= 0 && py !== B.y && B.z < NETH && Math.abs(B.x) < 1.1) { B.y = 0.5 + Math.sign(py - 0.5) * 0.01; B.vy *= -0.15; B.vx *= 0.3; B.vz = 60; MGH.pop('NET!', prj(B.x, 0.5, 40).x, prj(B.x, 0.5, 40).y - 20, '#fff', 24); this.point(m, S, 1 - S.lastTm, 'Net!'); return; }
        // bounce
        if (B.z <= 0 && B.vz < 0) { B.z = 0;
          if (S.bn === 0) { const inY = S.lastTm === 0 ? B.y >= -0.01 && B.y <= 0.5 : B.y >= 0.5 && B.y <= 1.01, inX = Math.abs(B.x) <= S.half + 0.015;
            if (!inX || !inY) { const p = prj(B.x, B.y); MGH.pop('OUT!', p.x, p.y - 24, '#ff7a7a', 26); this.point(m, S, 1 - S.lastTm, 'Out!'); return; }
            S.bn = 1; B.vz = Math.max(170, -B.vz * 0.62); B.vx *= 0.88; B.vy *= 0.88; S.ph = 'play'; Sfx.tone(240, 0.04, 'sine', 0.05);
            const p = prj(B.x, B.y); MGH.burst(p.x, p.y, ['rgba(255,255,255,0.8)'], 5, { speed: 60 }); }
          else { this.point(m, S, S.lastTm, 'Winner!'); return; } }
        if (S.bn === 1 && (B.y < -0.45 || B.y > 1.45 || Math.abs(B.x) > 1.7)) { this.point(m, S, S.lastTm, 'Winner!'); return; }
        // hits — only the side the ball is coming to; the serve must bounce first
        if (S.ph === 'serveFly' && S.bn === 0) return; S.ph = 'play';
        for (const i of S.on) { const b = S.b[i], tm = m.teamOf(i); if (tm === S.lastTm || b.cd > 0 || b.buf <= 0) continue;
          const dx = Math.abs(B.x - b.x), dy = Math.abs(B.y - b.y);
          if (dx < 0.24 && dy < 0.1 && B.z < 150) { const q = clamp(1 - dx / 0.24 * 0.7 - dy / 0.1 * 0.3, 0, 1);
            this.hit(m, S, i, B.z > 75 && S.bn === 0 ? 'smash' : b.lob ? 'lob' : 'drive', q); break; } }
      },
      predict(S, tm) { // where the ball will be hittable on team tm's side
        const B = S.ball; let x = B.x, y = B.y, z = B.z, vx = B.vx, vy = B.vy, vz = B.vz, bn = S.bn;
        for (let k = 0; k < 150; k++) { const d = 1 / 60; x += vx * d; y += vy * d; z += vz * d; vz -= G * d;
          if (z <= 0 && vz < 0) { if (bn) break; bn = 1; z = 0; vz = Math.max(170, -vz * 0.62); vx *= 0.88; vy *= 0.88; }
          const mine = tm === 0 ? y > 0.56 : y < 0.44; if (mine && ((bn && vz < 40) || (!bn && z < 110 && (tm === 0 ? y > 0.62 && y < 0.8 : y < 0.38 && y > 0.2)))) return { x, y }; }
        return { x, y: clamp(y, tm === 0 ? 0.56 : -0.12, tm === 0 ? 1.2 : 0.44) };
      },
      bot(m, S, i) {
        const v = m.vin[i]; v.a = v.b = false; v.ax = v.ay = 0; if (!S.b[i].on) return;
        const b = S.b[i], tm = m.teamOf(i), far = tm === 1, B = S.ball, mates = this.members(m, S, tm);
        if (S.ph === 'serve') { if (i === S.server && S.st > 0.9 + (b.seed % 0.5)) v.a = true; return; }
        let tx, ty;
        const lane = mates.length > 1 ? (mates.indexOf(i) === 0 ? -1 : 1) * (far ? -1 : 1) : 0;
        const home = { x: lane * 0.45 * S.half, y: far ? -0.02 : 1.02 };
        const coming = (S.ph === 'play' || S.ph === 'serveFly') && S.lastTm !== tm && S.lastTm >= 0;
        if (coming) {
          if (b.shot !== S.shot) { b.shot = S.shot; b.err = Math.random() < 0.13 ? R.range(0.2, 0.35) * R.pick([-1, 1]) : R.range(-0.05, 0.05); b.pr = this.predict(S, tm);
            if (mates.length > 1) { const o = S.b[mates.find(j => j !== i)], pr = b.pr; b.mine = Math.abs(b.x - pr.x) + Math.abs(b.y - pr.y) * 0.6 <= Math.abs(o.x - pr.x) + Math.abs(o.y - pr.y) * 0.6; } else b.mine = true; }
          if (b.mine) { tx = b.pr.x + b.err; ty = b.pr.y; } else { tx = home.x; ty = home.y; }
        } else { tx = home.x; ty = home.y; }
        const ex = tx - b.x, ey = ty - b.y; if (Math.abs(ex) > 0.03) v.ax = clamp(ex * 7, -1, 1); if (Math.abs(ey) > 0.03) v.ay = clamp(ey * 7, -1, 1);
        if (coming && S.bn + (S.ph === 'play' ? 0 : 0) >= 0 && Math.abs(B.x - b.x) < 0.2 && Math.abs(B.y - b.y) < 0.09 && B.z < 140 && !(S.ph === 'serveFly' && S.bn === 0) && Math.random() < 0.55) v.a = true;
      },
      score(m, S) { return duel ? DU.scores(m, S.pts[m.teamOf(S.on[0])], S.pts[m.teamOf(S.on[1])]) : m.players.map((p, i) => S.pts[m.teamOf(i)]); },
      fmt(s) { return `${s} pts`; },
      hud(m, S, i) { return duel ? DU.hud(m, i, `${S.pts[m.teamOf(i)]} pts`) : MG.TEAMN[m.teamOf(i)]; },
      draw(m, S, g) {
        // stadium
        g.fillStyle = MGH.grad(g, 0, 200, ['#1d2547', '#2b3a6a']); g.fillRect(0, 0, 1280, 200);
        for (let row = 0; row < 5; row++) for (let k = 0; k < 44; k++) { const x = k * 30 + (row % 2) * 15 + 4, y = 52 + row * 22, c = ['#ff7a7a', '#ffd36a', '#7ad0ff', '#b48aff', '#7affb0', '#ffffff'][(k * 7 + row * 3) % 6];
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 12, y + 8, 26, 6); g.fillStyle = c; g.beginPath(); g.arc(x, y + Math.sin(m.t * 6 + k + row) * (S.ph === 'point' ? 3 : 0.6), 7, 0, 7); g.fill(); }
        g.fillStyle = MGH.grad(g, 172, 720, ['#1b6e40', '#2a9a5a']); g.fillRect(0, 172, 1280, 548);
        g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 40; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(k * 120 - 200, 172); g.lineTo(k * 120 - 400, 720); g.stroke(); }
        // ad boards
        g.fillStyle = '#0e1630'; g.fillRect(0, 150, 1280, 22); for (let k = 0; k < 8; k++) { g.fillStyle = ['#ff8a3a', '#3ac8ff', '#ffe14d', '#b48aff'][k % 4]; MGH.rr(g, 20 + k * 160, 154, 130, 14, 5); g.fill(); MGH.text(g, ['ELEMENTAL OPEN', 'GAME · SET', 'ACE!', 'FOURFOLD CUP'][k % 4], 85 + k * 160, 165, 10, '#0e1630', 'center', 'bold'); }
        // court
        const quad = (x0, y0, x1, y1, col) => { const a = prj(x0, y0), b = prj(x1, y0), c = prj(x1, y1), d = prj(x0, y1); g.fillStyle = col; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.fill(); };
        quad(-1.12, -0.06, 1.12, 1.06, '#2f6fc0'); quad(-1, 0, 1, 1, '#3a7fd6');
        if (duel) { quad(-1, 0, -0.75, 1, '#3576c8'); quad(0.75, 0, 1, 1, '#3576c8'); }
        const line = (x0, y0, x1, y1, w = 3) => { const a = prj(x0, y0), b = prj(x1, y1); g.strokeStyle = '#fff'; g.lineWidth = w * (a.s + b.s) / 2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); };
        line(-1, 0, 1, 0); line(-1, 1, 1, 1); line(-1, 0, -1, 1); line(1, 0, 1, 1); line(-0.75, 0, -0.75, 1); line(0.75, 0, 0.75, 1);
        line(-0.75, 0.23, 0.75, 0.23); line(-0.75, 0.77, 0.75, 0.77); line(0, 0.23, 0, 0.77); line(0, 0, 0, 0.025); line(0, 0.975, 0, 1);
        // umpire chair
        { const p = prj(1.32, 0.5); g.fillStyle = '#5a3a1e'; g.fillRect(p.x - 4, p.y - 70, 8, 70); g.fillRect(p.x - 22, p.y - 76, 44, 8); g.fillStyle = '#e8e0d0'; MGH.rr(g, p.x - 16, p.y - 104, 32, 30, 8); g.fill(); g.fillStyle = '#ffd9b0'; g.beginPath(); g.arc(p.x, p.y - 112, 11, 0, 7); g.fill(); g.fillStyle = '#2a2a3a'; g.fillRect(p.x - 12, p.y - 124, 24, 6); }
        // draw objects sorted by depth; the net sits at y = 0.5
        const objs = S.on.map(i => ({ y: S.b[i].y, f: () => this.drawP(m, S, g, i) }));
        objs.push({ y: 0.5, f: () => this.drawNet(g) });
        const B = S.ball; objs.push({ y: B.y + 0.001, f: () => this.drawBall(m, S, g) });
        objs.sort((a, b) => a.y - b.y).forEach(o => o.f());
        // scoreboard
        const tn = t => duel ? m.players[S.on.find(i => m.teamOf(i) === t)].name : MG.TEAMN[t];
        g.fillStyle = 'rgba(10,14,34,0.88)'; MGH.rr(g, 14, 182, 210, 78, 14); g.fill();
        [1, 0].forEach((t, k) => { const y = 212 + k * 34; g.fillStyle = MG.TEAMC[t]; g.beginPath(); g.arc(34, y - 6, 7, 0, 7); g.fill();
          MGH.text(g, (duel ? tn(t) : 'Team ' + tn(t)) + (t ? ' (far)' : ' (near)'), 48, y, 15, '#fff', 'left', 'bold'); MGH.text(g, String(S.pts[t]), 206, y + 2, 26, MG.TEAMC[t], 'right', 'bold'); });
        if (S.ph === 'serve') { const sp = prj(S.b[S.server].x, S.b[S.server].y); MGH.text(g, m.bot(S.server) ? 'serving…' : 'A to serve!', sp.x, sp.y + 26, 15, '#ffe14d', 'center', 'bold'); }
        if (S.flash) MGH.text(g, `${S.flash.msg} Point ${tn(S.flash.tm)}!`, 640, 300, 44, MG.TEAMC[S.flash.tm], 'center', 'bold');
      },
      drawNet(g) {
        const a = prj(-1.1, 0.5), b = prj(1.1, 0.5), h = NETH * a.s * 0.85;
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(b.x, b.y + 8); g.lineTo(a.x, a.y + 8); g.fill();
        g.fillStyle = 'rgba(20,20,30,0.45)'; g.fillRect(a.x, a.y - h, b.x - a.x, h);
        g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1; for (let x = a.x; x < b.x; x += 7) { g.beginPath(); g.moveTo(x, a.y - h); g.lineTo(x, a.y); g.stroke(); } for (let y = a.y - h; y < a.y; y += 6) { g.beginPath(); g.moveTo(a.x, y); g.lineTo(b.x, y); g.stroke(); }
        g.fillStyle = '#fff'; g.fillRect(a.x, a.y - h - 3, b.x - a.x, 5);
        for (const p of [a, b]) { g.fillStyle = '#d8d8e0'; g.fillRect(p.x - 4, p.y - h - 8, 8, h + 8); }
      },
      drawBall(m, S, g) {
        const B = S.ball, sh = prj(B.x, B.y), p = prj(B.x, B.y, B.z), r = 8 * p.s;
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(sh.x, sh.y, r * 1.1, r * 0.45, 0, 0, 7); g.fill();
        if (!B.held && S.trail.length > 2) { g.strokeStyle = 'rgba(230,255,120,0.35)'; g.lineWidth = r * 1.2; g.lineCap = 'round'; g.beginPath(); S.trail.forEach((t, k) => { const q = prj(t.x, t.y, t.z); if (k) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); }); g.stroke(); }
        const gr = g.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, 1, p.x, p.y, r); gr.addColorStop(0, '#f8ffb0'); gr.addColorStop(1, '#c8e030'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.5; g.beginPath(); g.arc(p.x - r * 0.9, p.y, r * 0.8, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(p.x + r * 0.9, p.y, r * 0.8, Math.PI - 0.9, Math.PI + 0.9); g.stroke();
      },
      drawP(m, S, g, i) {
        const b = S.b[i], p = m.players[i], q = prj(b.x, b.y), r = 30 + 4 * q.s, tc = MG.TEAMC[m.teamOf(i)];
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(q.x, q.y, r * 0.9, r * 0.28, 0, 0, 7); g.fill();
        g.strokeStyle = tc; g.lineWidth = 3; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(q.x, q.y, r * 0.95, r * 0.3, 0, 0, 7); g.stroke(); g.globalAlpha = 1;
        const moving = Math.abs(m.axis(i).x) + Math.abs(m.axis(i).y) > 0.3 && S.ph !== 'point';
        const ps = pose(b.sw, S.ph === 'play' || S.ph === 'serveFly'), h = r * 0.7, ty = -r * 0.32 + h * 1.3, cy = q.y - r * 1.25;
        const srv = S.ph === 'serve' && i === S.server, n = srv ? S_(-0.4, -1.4, -100) : S_(ps.x, ps.y, 180), f = srv ? S_(0.5, -1.9, -80) : S_(0.75, 0.25, 60);
        const won = S.ph === 'point' && S.flash && S.flash.tm === m.teamOf(i);
        g.save(); g.translate(q.x, cy); g.scale(-b.face, 1);
        racket(g, n.x * h, ty + n.y * h, srv ? -1.2 : ps.a, r, tc);
        Char.draw(g, 0, 0, r, p.el.id, p.color, { t: m.t, mood: won ? 'cheer' : S.ph === 'point' ? 'sad' : 'determined', seed: b.seed, walk: moving ? 1 : 0, hands: { n, f }, noShadow: true });
        g.restore();
        if (!m.bot(i) || duel) MGH.text(g, p.name, q.x, cy - r * 1.35, 12, tc, 'center', 'bold');
      },
    });
  }
  make('tennis', 'Doubles Tennis', false);
  make('tennisduel', 'Tennis Duel', true);
})();
