// ======================================================================== TENNIS — doubles (2 vs 2) and a singles duel (1 vs 1)
// A night-session stadium seen from behind the near baseline. Run to the ball and press A (or B) as it comes: you set up and
// swing on your own the moment the ball reaches you. HOLD the button while you wait to charge a harder shot (you move slower
// while you charge). The stick aims (left / right, forward = short, back = deep). B plays a lob — or a soft drop shot at the
// net. A ball still high in the air is SMASHED, a ball just out of reach makes you stretch for it. Serve: A tosses the ball,
// A again hits it — best right at the top of the toss. Real tennis scoring (15 · 30 · 40, deciding point at 40–40), two games
// wins the match.
(() => {
  const NETH = 34, G = 900, WING = 2, CALL = ['0', '15', '30', '40'];
  const S_ = (x, y, d) => ({ x, y, d, o: false, m: false });
  const prj = (x, y, z = 0) => { const s = 0.74 + 0.26 * y; return { x: 640 + x * 330 * s, y: 246 + 392 * y - z * s * 0.85, s }; };
  const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

  function racket(g, hx, hy, a, r, col) { // a = angle the racket points (radians, local space)
    const c = Math.cos(a), s = Math.sin(a), L = r * 0.5, R0 = r * 0.42;
    g.save(); g.lineCap = 'round';
    g.strokeStyle = '#22222e'; g.lineWidth = r * 0.13; g.beginPath(); g.moveTo(hx - c * r * 0.08, hy - s * r * 0.08); g.lineTo(hx + c * L * 0.55, hy + s * L * 0.55); g.stroke();
    g.strokeStyle = '#e8e8f0'; g.lineWidth = r * 0.07; g.beginPath(); g.moveTo(hx + c * L * 0.5, hy + s * L * 0.5); g.lineTo(hx + c * (L + R0 * 0.2), hy + s * (L + R0 * 0.2)); g.stroke();
    g.translate(hx + c * (L + R0), hy + s * (L + R0)); g.rotate(a);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.ellipse(0, 0, R0, R0 * 0.78, 0, 0, 7); g.fill();
    g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.9; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(k * R0 * 0.22, -R0); g.lineTo(k * R0 * 0.22, R0); g.stroke(); g.beginPath(); g.moveTo(-R0, k * R0 * 0.19); g.lineTo(R0, k * R0 * 0.19); g.stroke(); } g.restore();
    g.strokeStyle = '#1a1a26'; g.lineWidth = r * 0.12; g.beginPath(); g.ellipse(0, 0, R0, R0 * 0.78, 0, 0, 7); g.stroke();
    g.strokeStyle = col; g.lineWidth = r * 0.075; g.beginPath(); g.ellipse(0, 0, R0, R0 * 0.78, 0, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = r * 0.025; g.beginPath(); g.ellipse(0, 0, R0 * 0.95, R0 * 0.74, 0, 3.6, 5.2); g.stroke();
    g.restore();
  }
  // ---- stroke animation keys (local space: front = −x, up = −y; n = racket hand, f = free hand, a = racket angle)
  // the angles run continuously so a stroke always sweeps low → contact → high over the shoulder
  const K = {
    ready: { n: [-1.05, 0.15], f: [-0.85, 0.05], a: 3.95 },
    drive: [{ n: [1.2, -0.05], f: [-1.15, -0.25], a: 6.5 }, { n: [-1.5, 0.0], f: [0.55, 0.15], a: 9.42 }, { n: [-0.25, -1.4], f: [0.85, 0.3], a: 11.7 }],
    over: [{ n: [0.65, -1.05], f: [-0.5, -2.3], a: 1.65 }, { n: [-0.7, -2.1], f: [0.2, -0.6], a: -2.25 }, { n: [-0.95, 0.55], f: [0.7, 0.2], a: -3.85 }],
    soft: [{ n: [0.6, -0.6], f: [-1.0, -0.2], a: 5.9 }, { n: [-1.4, 0.15], f: [0.5, 0.1], a: 9.1 }, { n: [-1.1, -0.9], f: [0.7, 0.25], a: 10.4 }],
  };
  const mix = (A, B, t) => ({ n: [lerp(A.n[0], B.n[0], t), lerp(A.n[1], B.n[1], t)], f: [lerp(A.f[0], B.f[0], t), lerp(A.f[1], B.f[1], t)], a: lerp(A.a, B.a, t) });
  function strokeAt(set, sw) { // sw 0 = take-back, 0.5 = contact, 1 = finish
    const k = sw < 0.5 ? 0 : 1, t = ease(sw < 0.5 ? sw * 2 : (sw - 0.5) * 2); return mix(set[k], set[k + 1], t);
  }

  function make(id, name, duel) {
    MG.def({
      id, name, type: duel ? 'Duel' : 'Arena', mode: duel ? 'duel' : '2v2', controls: 'Move + A & B', dur: 180, sport: true,
      rows: [['pad', 'Run · aim the shot'], ['a', 'Swing (hold to charge) · serve'], ['b', 'Lob · drop shot at the net']],
      how: (duel ? 'Singles tennis, one on one! ' : 'Doubles tennis, two against two! ') + 'Run to the ball and press A as it comes — you set up and swing by yourself the moment it reaches you. HOLD A while you wait to charge a harder shot (you move slower while charging). Aim with the stick: LEFT / RIGHT, FORWARD for short, BACK for deep. B plays a high lob, or a soft drop shot when you stand at the net. A ball still high in the air gets SMASHED; one just out of reach makes you stretch for it. To serve, press A to toss and A again to hit — best at the very top of the toss. Real tennis scoring: 15 · 30 · 40, a deciding point at 40–40, and two games win the match.',
      wins: `First to ${WING} games (or the most when time runs out).`,
      init(m, S) {
        S.on = duel ? DU.pair(m) : [0, 1, 2, 3]; S.gp = [0, 0]; S.gm = [0, 0]; S.half = duel ? 0.75 : 1; S.srvT = R.int(0, 1); S.srvK = [0, 0];
        S.trail = []; S.marks = []; S.rally = 0; S.crowd = 0;
        S.b = m.players.map((p, i) => ({ x: 0, y: 0, vx: 0, vy: 0, face: 1, sw: -1, kind: 'drive', arm: false, chg: 0, cd: 0, lunge: 0, on: S.on.includes(i), seed: i * 1.37, step: 0 }));
        this.newGame(m, S); this.serve(m, S);
      },
      members(m, S, tm) { return S.on.filter(i => m.teamOf(i) === tm); },
      newGame(m, S) { const mem = this.members(m, S, S.srvT); S.server = mem[S.srvK[S.srvT]++ % mem.length]; },
      serve(m, S) {
        const tm = S.srvT, sv = S.server;
        S.ph = 'serve'; S.st = 0; S.toss = -1; S.lastTm = -1; S.last = -1; S.bn = 0; S.shot = 0; S.trail = []; S.rally = 0; S.mustBounce = true; S.touched = false; S.land = null;
        const side = (S.gp[0] + S.gp[1]) % 2 ? -1 : 1; // deuce court, then ad court
        for (const t of [0, 1]) this.members(m, S, t).forEach((i, k, arr) => { const b = S.b[i], far = t === 1, flip = far ? -1 : 1;
          if (i === sv) { b.x = side * 0.36 * flip; b.y = far ? -0.06 : 1.06; }
          else if (t === tm) { b.x = -side * 0.42 * flip; b.y = far ? 0.3 : 0.7; } // the server's partner waits at the net
          else { const recv = arr.length === 1 || k === (S.gp[0] + S.gp[1]) % 2; b.x = (recv ? -side : side) * 0.42 * -flip; b.y = far ? (recv ? -0.01 : 0.3) : (recv ? 1.01 : 0.7); }
          b.vx = b.vy = 0; b.sw = -1; b.arm = false; b.chg = 0; b.cd = 0; b.lunge = 0; b.face = b.x > 0 ? -1 : 1; });
        const s = S.b[sv]; S.ball = { x: s.x, y: s.y, z: 40, vx: 0, vy: 0, vz: 0, held: true, pow: 0, spin: 0 };
      },
      point(m, S, tm, msg) {
        if (S.ph !== 'play') return;
        if (S.shot === 1 && tm === S.srvT) msg = 'Ace!';
        S.gp[tm]++; S.ph = 'point'; S.st = 0; S.crowd = 1; Sfx.whistle();
        let call, game = false;
        if (S.gp[tm] >= 4) { game = true; S.gm[tm]++; call = 'GAME ' + this.tname(m, S, tm).toUpperCase(); S.gp = [0, 0]; S.srvT = 1 - S.srvT; if (S.gm[tm] >= WING) S.over = true; else this.newGame(m, S); }
        else if (S.gp[0] === 3 && S.gp[1] === 3) call = '40–40 · deciding point';
        else call = S.srvT === 0 ? `${CALL[S.gp[0]]}–${CALL[S.gp[1]]}` : `${CALL[S.gp[1]]}–${CALL[S.gp[0]]}`;
        S.flash = { tm, msg, call, game };
        const B = S.ball, p = prj(B.x, B.y); MGH.burst(p.x, p.y, ['#fff', '#e8ff5a'], 10, { speed: 160 });
      },
      tname(m, S, t) { return duel ? m.players[S.on.find(i => m.teamOf(i) === t)].name : 'Team ' + MG.TEAMN[t]; },
      land(S) { const B = S.ball; let x = B.x, y = B.y, z = B.z, vz = B.vz; for (let k = 0; k < 240; k++) { const d = 1 / 60; x += B.vx * d; y += B.vy * d; z += vz * d; vz -= G * d; if (z <= 0) return { x, y }; } return null; },
      launch(S, tx, ty, T, z0) { const B = S.ball; S.sid = (S.sid || 0) + 1; B.z = z0; B.vx = (tx - B.x) / T; B.vy = (ty - B.y) / T; B.vz = G * T / 2 - B.z / T; B.held = false; },
      hit(m, S, i, kind, q, lunge) {
        const b = S.b[i], B = S.ball, tm = m.teamOf(i), far = tm === 1, a = m.axis(i), H = S.half, atNet = Math.abs(b.y - 0.5) < 0.24, chg = b.chg;
        let tx, ty, T;
        if (m.bot(i)) { // aim away from the opponents, sometimes short, deep or wide
          const opp = this.members(m, S, 1 - tm).map(j => S.b[j]); const ox = opp.length ? opp.reduce((s, o) => s + o.x, 0) / opp.length : 0;
          tx = clamp(-Math.sign(ox || R.pick([-1, 1])) * R.range(0.25, 0.72) * H, -H * 0.86, H * 0.86); ty = far ? R.range(0.62, 0.93) : R.range(0.07, 0.38);
        } else {
          tx = Math.abs(a.x) > 0.25 ? a.x * H * 0.84 : -Math.sign(b.x || 1) * 0.32 * H; const fwd = far ? a.y : -a.y; // no aim = cross-court
          ty = far ? (fwd > 0.4 ? 0.66 : fwd < -0.4 ? 0.93 : 0.82) : (fwd > 0.4 ? 0.34 : fwd < -0.4 ? 0.07 : 0.18);
        }
        if (kind === 'b') kind = atNet ? 'drop' : 'lob'; else if (kind === 'a') kind = atNet && S.bn === 0 ? 'volley' : 'drive';
        if (B.z > 92 && S.bn === 0 && kind !== 'drop') kind = 'smash';
        const err = (1 - q) * 0.3 + (m.bot(i) ? 0.09 : 0.035) + chg * 0.035; tx += R.range(-err, err); ty += R.range(-err, err) * 0.6;
        let z0 = Math.max(B.z, 22);
        if (kind === 'lob') { T = 1.5 - chg * 0.15; ty = far ? R.range(0.84, 0.97) : R.range(0.03, 0.16); }
        else if (kind === 'drop') { T = 0.95; ty = far ? R.range(0.56, 0.66) : R.range(0.34, 0.44); }
        else if (kind === 'smash') { T = 0.4 - chg * 0.06; z0 = Math.max(B.z, 120); }
        else if (kind === 'volley') T = 0.66 - chg * 0.16 - q * 0.05;
        else T = 0.88 - chg * 0.3 - q * 0.08;
        if (lunge) T += 0.25;
        this.launch(S, tx, ty, T, z0);
        if (kind === 'drop' || kind === 'smash') { const tn = (0.5 - B.y) / B.vy; if (tn > 0 && tn < T) { const zn = B.z + B.vz * tn - G * tn * tn / 2; if (zn < NETH + 8 && q > 0.3) B.vz += (NETH + 12 - zn) / tn; } }
        else { const tn = (0.5 - B.y) / B.vy; if (tn > 0 && tn < T) { const zn = B.z + B.vz * tn - G * tn * tn / 2; if (zn < NETH + 10 && q > 0.3) B.vz += (NETH + 16 - zn) / tn; } }
        B.pow = kind === 'smash' ? 1 : chg > 0.75 ? 0.8 : 0; B.spin = kind === 'lob' ? -1 : 1; B.col = MG.TEAMC[tm];
        if (S.lastTm >= 0 && S.lastTm !== tm) S.touched = true;
        S.last = i; S.lastTm = tm; S.bn = 0; S.shot++; S.rally++; S.mustBounce = false; S.land = this.land(S);
        b.sw = 0.32; b.kind = kind === 'smash' ? 'over' : kind === 'lob' || kind === 'drop' ? 'soft' : 'drive'; b.hz = clamp((60 - B.z) / 90, -0.55, 0.4); b.arm = false; b.chg = 0; b.cd = 0.3; if (lunge) b.lunge = 0.45;
        const p = prj(B.x, B.y, B.z);
        if (kind === 'smash') { Sfx.punch(); MGH.shake(5); MGH.pop('SMASH!', p.x, p.y - 30, '#ffe14d', 26); MGH.burst(p.x, p.y, ['#fff', '#ffe14d'], 14, { speed: 260 }); }
        else { Sfx.tone(kind === 'lob' || kind === 'drop' ? 520 : 700 + chg * 300, 0.05, 'square', 0.07, -220); if (lunge) MGH.pop('Stretch!', p.x, p.y - 26, '#cfe', 16); else if (B.pow) MGH.pop('POWER!', p.x, p.y - 26, MG.TEAMC[tm], 20); else if (kind === 'drop') MGH.pop('Drop shot', p.x, p.y - 26, '#cfe', 16); }
        if (B.pow) MGH.burst(p.x, p.y, [MG.TEAMC[tm], '#fff'], 8, { speed: 180 });
      },
      update(m, S, dt) {
        S.st += dt; S.crowd = Math.max(0, S.crowd - dt * 0.5);
        S.marks = S.marks.filter(k => (k.t += dt) < 2.2);
        if (S.flash && S.ph !== 'point') S.flash = null;
        if (S.ph === 'point' && S.st > (S.flash && S.flash.game ? 2.0 : 1.3)) { if (S.over) { m.finish(this.score(m, S)); S.ph = 'done'; return; } this.serve(m, S); }
        if (S.ph === 'done') return;
        const B = S.ball;
        // ---- players: smooth acceleration, slower while charging, a little split-step bounce
        S.on.forEach(i => { const b = S.b[i], tm = m.teamOf(i), far = tm === 1, a = m.axis(i);
          if (b.sw >= 0) { b.sw += dt / 0.3; if (b.sw >= 1) b.sw = -1; }
          b.cd -= dt; b.lunge = Math.max(0, b.lunge - dt);
          const coming = S.ph === 'play' && S.lastTm !== tm && S.lastTm >= 0;
          const lock = (S.ph === 'serve' && i === S.server) || S.ph === 'point' || b.lunge > 0.2;
          const sp = (b.arm ? 0.55 : 1) * 1.25, ax = lock ? 0 : a.x * sp, ay = lock ? 0 : a.y * sp * 0.66;
          b.vx += (ax - b.vx) * Math.min(1, dt * 12); b.vy += (ay - b.vy) * Math.min(1, dt * 12);
          b.x = clamp(b.x + b.vx * dt, -1.3, 1.3); b.y = far ? clamp(b.y + b.vy * dt, -0.14, 0.44) : clamp(b.y + b.vy * dt, 0.56, 1.22);
          b.step += Math.hypot(b.vx, b.vy) * dt * 9;
          if (S.ph === 'play' || S.ph === 'serve') { const tx = S.ph === 'play' ? B.x : 0; if (Math.abs(tx - b.x) > 0.04) b.face = tx > b.x ? 1 : -1; }
          if (S.ph === 'serve' && i === S.server) b.face = b.x > 0 ? -1 : 1;
          const pa = m.pressed(i, 'a'), pb = m.pressed(i, 'b');
          if (coming && (pa || pb) && !b.arm && b.cd <= 0) { b.arm = true; b.key = pa ? 'a' : 'b'; b.chg = 0; }
          else if (!coming && (pa || pb) && b.sw < 0 && S.ph === 'play') { b.sw = 0.3; b.kind = pb ? 'soft' : 'drive'; b.hz = 0; } // a shadow swing
          if (b.arm && m.held(i, b.key)) b.chg = Math.min(1, b.chg + dt / 0.85);
          if (!coming) { b.arm = false; b.chg = 0; }
        });
        // ---- serve: A tosses, A again hits (best at the top of the toss)
        if (S.ph === 'serve') { const s = S.b[S.server], far = m.teamOf(S.server) === 1;
          if (S.toss < 0) { B.x = s.x - 0.05 * s.face; B.y = s.y; B.z = 40 + Math.sin(S.st * 5) * 4; if (m.pressed(S.server, 'a') && S.st > 0.25 || S.st > 6) { S.toss = 0; Sfx.tone(440, 0.04, 'sine', 0.04, 200); } return; }
          S.toss += dt; const tt = S.toss; B.z = 40 + 170 * Math.sin(Math.min(Math.PI, tt / 1.1 * Math.PI)); B.x = s.x - 0.05 * s.face;
          if (m.pressed(S.server, 'a') && tt > 0.12 || tt > 1.05) {
            const q = tt > 1.05 ? 0.15 : clamp(1 - Math.abs(tt - 0.55) / 0.4, 0, 1), a = m.axis(S.server), side = s.x > 0 ? -1 : 1;
            let tx = side * (0.38 + (m.bot(S.server) ? R.range(-0.2, 0.2) : clamp(a.x * side, -1, 1) * 0.22)) * S.half; tx = clamp(tx, -S.half * 0.95, S.half * 0.95);
            const ty = far ? R.range(0.6, 0.74) : R.range(0.26, 0.4), T = 0.92 - q * 0.36, err = (1 - q) * 0.12;
            this.launch(S, tx + R.range(-err, err), ty + R.range(-err, err) * 0.5, T, B.z + 30);
            { const tn = (0.5 - B.y) / B.vy; const zn = B.z + B.vz * tn - G * tn * tn / 2; if (zn < NETH + 10 && q > 0.2) B.vz += (NETH + 14 - zn) / tn; }
            B.pow = q > 0.85 ? 0.8 : 0; B.spin = 1; B.col = MG.TEAMC[S.srvT];
            S.last = S.server; S.lastTm = S.srvT; S.bn = 0; S.shot++; S.ph = 'play'; S.land = this.land(S);
            s.sw = 0.36; s.kind = 'over'; s.hz = 0; s.cd = 0.4; Sfx.tone(820 + q * 300, 0.05, 'square', 0.07, -250);
            if (q > 0.85) { const p = prj(B.x, B.y, B.z); MGH.pop('Great serve!', p.x, p.y - 30, '#ffe14d', 18); }
          }
          return; }
        if (S.ph !== 'play') return;
        // ---- ball flight
        const py = B.y; B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; B.vz -= G * dt;
        S.trail.push({ x: B.x, y: B.y, z: B.z }); if (S.trail.length > 10) S.trail.shift();
        if ((py - 0.5) * (B.y - 0.5) <= 0 && py !== B.y && B.z < NETH && Math.abs(B.x) < 1.1) { B.y = 0.5 + Math.sign(py - 0.5) * 0.012; B.vy *= -0.12; B.vx *= 0.3; B.vz = 70; const p = prj(B.x, 0.5, 40); MGH.pop('NET', p.x, p.y - 20, '#fff', 22); this.point(m, S, 1 - S.lastTm, 'Into the net'); return; }
        if (B.z <= 0 && B.vz < 0) { B.z = 0; S.marks.push({ x: B.x, y: B.y, t: 0 });
          if (S.bn === 0) { const inY = S.lastTm === 0 ? B.y >= -0.012 && B.y <= 0.5 : B.y >= 0.5 && B.y <= 1.012, inX = Math.abs(B.x) <= S.half + 0.015;
            if (!inX || !inY) { const p = prj(B.x, B.y); MGH.pop('OUT!', p.x, p.y - 24, '#ff7a7a', 26); this.point(m, S, 1 - S.lastTm, 'Out'); return; }
            S.bn = 1; B.vz = Math.max(170, -B.vz * 0.62); B.vx *= 0.88; B.vy *= 0.88; S.land = null; Sfx.tone(230, 0.04, 'sine', 0.06);
            const p = prj(B.x, B.y); MGH.burst(p.x, p.y, ['rgba(255,255,255,0.7)'], 4, { speed: 50 }); }
          else { this.point(m, S, S.lastTm, 'Winner'); return; } }
        if (S.bn === 1 && (B.y < -0.5 || B.y > 1.5 || Math.abs(B.x) > 1.75)) { this.point(m, S, S.lastTm, 'Winner'); return; }
        if (S.mustBounce && S.bn === 0) return; // a serve must bounce before it is returned
        S.mustBounce = false;
        // ---- contact: an armed player swings by themselves when the ball reaches their depth
        for (const i of S.on) { const b = S.b[i], tm = m.teamOf(i); if (tm === S.lastTm || b.cd > 0) continue;
          const dir = tm === 0 ? 1 : -1, along = (B.y - b.y) * dir, dx = Math.abs(B.x - b.x);
          if (b.arm && along > 0.1) { b.arm = false; b.chg = 0; b.sw = 0.3; b.kind = 'drive'; b.hz = 0; continue; } // swung and missed
          if (!b.arm || along < -0.07 || along > 0.1 || B.z > 185 || dx > 0.31) continue;
          const lunge = dx > 0.21, q = clamp(1 - Math.max(0, dx - 0.05) / 0.16 * 0.6 - Math.abs(along) * 2, 0.05, 1) * (lunge ? 0.5 : 1);
          this.hit(m, S, i, b.key, q, lunge); break; }
      },
      predict(S, tm, y0) { // where the ball crosses depth y0 on team tm's side (after any bounce it still needs)
        const B = S.ball; let x = B.x, y = B.y, z = B.z, vx = B.vx, vy = B.vy, vz = B.vz, bn = S.bn, need = S.mustBounce, last = null, dir = tm === 0 ? 1 : -1;
        for (let k = 0; k < 200; k++) { const d = 1 / 60, py = y; x += vx * d; y += vy * d; z += vz * d; vz -= G * d;
          if (z <= 0 && vz < 0) { if (bn) break; bn = 1; need = false; z = 0; vz = Math.max(170, -vz * 0.62); vx *= 0.88; vy *= 0.88; }
          const mine = tm === 0 ? y > 0.56 : y < 0.44; if (!need && mine) { last = { x, y }; if ((py - y0) * dir <= 0 && (y - y0) * dir >= 0) return { x, y: y0 }; } }
        return last ? { x: last.x, y: clamp(last.y - dir * 0.04, tm === 0 ? 0.56 : -0.14, tm === 0 ? 1.22 : 0.44) } : { x: B.x, y: y0 };
      },
      bot(m, S, i) {
        const v = m.vin[i]; v.a = v.b = false; v.ax = v.ay = 0; if (!S.b[i].on) return;
        const b = S.b[i], tm = m.teamOf(i), far = tm === 1, B = S.ball, mates = this.members(m, S, tm);
        if (S.ph === 'serve') { if (i === S.server) { if (S.toss < 0) v.a = S.st > 0.5 + (b.seed % 0.3); else { if (b.tt === undefined) b.tt = R.range(0.4, 0.68); v.a = S.toss >= b.tt; if (v.a) b.tt = undefined; } } return; }
        let tx, ty;
        const lane = mates.length > 1 ? (mates.indexOf(i) === 0 ? -1 : 1) * (far ? -1 : 1) : 0;
        const home = { x: lane * 0.45 * S.half, y: far ? -0.02 : 1.02 };
        const coming = S.ph === 'play' && S.lastTm !== tm && S.lastTm >= 0;
        if (coming) {
          if (b.shot !== S.sid) { b.shot = S.sid; b.err = Math.random() < (duel ? 0.2 : 0.16) ? R.range(0.33, 0.45) * R.pick([-1, 1]) : R.range(-0.06, 0.06); b.pr = this.predict(S, tm, b.y);
            b.hold = Math.random() < 0.5 ? R.range(0.2, 0.9) : 0; b.useB = Math.random() < 0.14; b.pressed = false;
            if (mates.length > 1) { const o = S.b[mates.find(j => j !== i)], pr = b.pr; b.mine = Math.abs(b.x - pr.x) + Math.abs(b.y - pr.y) * 0.6 <= Math.abs(o.x - pr.x) + Math.abs(o.y - pr.y) * 0.6; } else b.mine = true; }
          if (b.mine) { tx = b.pr.x + b.err; ty = b.pr.y; } else { tx = home.x; ty = home.y; }
          const k = b.useB ? 'b' : 'a';
          if (b.mine && !S.mustBounce && Math.abs((B.y - b.y)) < 0.42) { if (!b.pressed) { v[k] = true; b.pressed = true; b.hT = 0; } else if (b.arm && b.chg * 0.85 < b.hold) v[k] = true; }
          if (b.mine && S.mustBounce && S.bn === 1) { if (!b.pressed) { v[k] = true; b.pressed = true; } }
        } else { tx = home.x; ty = home.y; }
        const ex = tx - b.x, ey = ty - b.y; if (Math.abs(ex) > 0.03) v.ax = clamp(ex * 6, -1, 1); if (Math.abs(ey) > 0.03) v.ay = clamp(ey * 6, -1, 1);
      },
      tot(S, t) { return S.gm[t] * 10 + S.gp[t]; },
      score(m, S) { return duel ? DU.scores(m, this.tot(S, m.teamOf(S.on[0])), this.tot(S, m.teamOf(S.on[1]))) : m.players.map((p, i) => this.tot(S, m.teamOf(i))); },
      fmt(s) { return `${Math.floor(s / 10)} games`; },
      hud(m, S, i) { const t = m.teamOf(i); return duel ? DU.hud(m, i, `${S.gm[t]} games`) : MG.TEAMN[t]; },
      // ------------------------------------------------------------------------------------------------ drawing
      bake() {
        return GX.bake('tennis2', g => {
          // night sky + stadium roof
          g.fillStyle = MGH.grad(g, 0, 200, ['#070b1e', '#16204a']); g.fillRect(0, 0, 1280, 200);
          g.fillStyle = '#0b0f24'; g.beginPath(); g.moveTo(0, 0); g.lineTo(1280, 0); g.lineTo(1280, 26); g.lineTo(0, 26); g.fill();
          for (let k = 0; k < 16; k++) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(k * 82, 0, 3, 26); }
          // stands: tiers of seats
          for (let row = 0; row < 6; row++) { const y = 30 + row * 16; g.fillStyle = row % 2 ? '#1c2550' : '#202a5a'; g.fillRect(0, y, 1280, 16); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y + 13, 1280, 3); }
          for (const x of [320, 640, 960]) { g.fillStyle = '#121838'; g.fillRect(x - 14, 28, 28, 100); g.fillStyle = 'rgba(255,255,255,0.08)'; for (let y = 34; y < 124; y += 10) g.fillRect(x - 10, y, 20, 3); }
          // ad wall
          g.fillStyle = '#0c1430'; g.fillRect(0, 126, 1280, 26);
          const ads = [['ELEMENTAL OPEN', '#ff8a3a'], ['FOURFOLD CUP', '#3ac8ff'], ['GAME · SET · MATCH', '#ffe14d'], ['NIGHT SESSION', '#b48aff']];
          for (let k = 0; k < 8; k++) { const [t, c] = ads[k % 4]; g.fillStyle = c; MGH.rr(g, 14 + k * 160, 130, 140, 18, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(18 + k * 160, 132, 132, 3); MGH.text(g, t, 84 + k * 160, 143, 11, '#0c1430', 'center', 'bold'); }
          // surround (green) with light pools from the floodlights
          g.fillStyle = MGH.grad(g, 152, 720, ['#1f6a44', '#2c8a56']); g.fillRect(0, 152, 1280, 568);
          for (const [x, y, r] of [[200, 300, 520], [1080, 300, 520], [640, 560, 620]]) { const rg = g.createRadialGradient(x, y, 10, x, y, r); rg.addColorStop(0, 'rgba(255,255,230,0.10)'); rg.addColorStop(1, 'rgba(255,255,230,0)'); g.fillStyle = rg; g.fillRect(0, 152, 1280, 568); }
          const quad = (x0, y0, x1, y1, col) => { const a = prj(x0, y0), b = prj(x1, y0), c = prj(x1, y1), d = prj(x0, y1); g.fillStyle = col; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.fill(); };
          quad(-1.45, -0.14, 1.45, 1.22, '#2a64ad'); // run-off
          quad(-1, 0, 1, 1, '#3279cf');
          // hard-court grain
          let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
          for (let k = 0; k < 2600; k++) { const x = rnd() * 2.9 - 1.45, y = rnd() * 1.36 - 0.14, p = prj(x, y); g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'; g.fillRect(p.x, p.y, 2 * p.s, 1.4 * p.s); }
          // court sheen + lines (with a soft shadow)
          { const sg = g.createLinearGradient(0, 246, 0, 638); sg.addColorStop(0, 'rgba(255,255,255,0.08)'); sg.addColorStop(0.5, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(255,255,255,0.05)'); g.fillStyle = sg; g.fillRect(0, 242, 1280, 400); }
          const line = (x0, y0, x1, y1, w = 3.2) => { const a = prj(x0, y0), b = prj(x1, y1), lw = w * (a.s + b.s) / 2; g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = lw; g.beginPath(); g.moveTo(a.x + 1, a.y + 1.5); g.lineTo(b.x + 1, b.y + 1.5); g.stroke(); g.strokeStyle = '#f4f8ff'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); };
          line(-1, 0, 1, 0, 4); line(-1, 1, 1, 1, 4); line(-1, 0, -1, 1); line(1, 0, 1, 1); line(-0.75, 0, -0.75, 1); line(0.75, 0, 0.75, 1);
          line(-0.75, 0.23, 0.75, 0.23); line(-0.75, 0.77, 0.75, 0.77); line(0, 0.23, 0, 0.77); line(0, 0, 0, 0.025); line(0, 0.975, 0, 1);
          // floodlight towers in the corners
          for (const x of [70, 1210]) { g.fillStyle = '#2a3050'; g.fillRect(x - 5, 20, 10, 132); g.fillStyle = '#3a4268'; MGH.rr(g, x - 34, 6, 68, 26, 4); g.fill(); for (let k = 0; k < 4; k++) { g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(x - 24 + k * 16, 19, 6, 0, 7); g.fill(); } }
          // umpire chair
          { const p = prj(1.3, 0.5); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(p.x, p.y + 2, 30, 8, 0, 0, 7); g.fill();
            g.strokeStyle = '#e8e8f0'; g.lineWidth = 4; g.beginPath(); g.moveTo(p.x - 18, p.y); g.lineTo(p.x - 10, p.y - 78); g.moveTo(p.x + 18, p.y); g.lineTo(p.x + 10, p.y - 78); g.stroke();
            g.lineWidth = 2.5; for (let k = 1; k < 5; k++) { const y = p.y - k * 16; g.beginPath(); g.moveTo(p.x - 18 + k * 1.6, y); g.lineTo(p.x + 18 - k * 1.6, y); g.stroke(); }
            g.fillStyle = '#1f3a6a'; MGH.rr(g, p.x - 26, p.y - 88, 52, 12, 3); g.fill(); g.fillStyle = '#2a4a86'; MGH.rr(g, p.x - 22, p.y - 120, 44, 34, 6); g.fill(); }
        });
      },
      draw(m, S, g) {
        GX.blit(g, this.bake());
        // crowd (reacts to points and long rallies)
        const hype = Math.max(S.crowd, Math.min(1, Math.max(0, S.rally - 3) / 8) * 0.6);
        for (let row = 0; row < 5; row++) for (let k = 0; k < 42; k++) { const x = k * 31 + (row % 2) * 15 + 8, seat = (k * 7 + row * 13) % 11; if (seat === 3 || Math.abs(x - 320) < 18 || Math.abs(x - 640) < 18 || Math.abs(x - 960) < 18) continue;
          const c = ['#ff7a7a', '#ffd36a', '#7ad0ff', '#b48aff', '#7affb0', '#f0f0f0', '#ff9ad0'][(k * 5 + row * 3) % 7], jump = hype * Math.max(0, Math.sin(m.t * 9 + k * 1.7 + row)) * 6, y = 42 + row * 16 - jump;
          g.fillStyle = c; MGH.rr(g, x - 7, y, 14, 10, 4); g.fill(); g.fillStyle = ['#ffd9b0', '#e0a878', '#a8704a', '#6a4430'][(k + row) % 4]; g.beginPath(); g.arc(x, y - 3.5, 4.8, 0, 7); g.fill();
          if (hype > 0.4 && (k + row) % 3 === 0) { g.strokeStyle = c; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 6, y + 2); g.lineTo(x - 10, y - 10); g.moveTo(x + 6, y + 2); g.lineTo(x + 10, y - 10); g.stroke(); }
          if (S.ph === 'play' && seat === 5) { const bx = prj(S.ball.x, S.ball.y).x; g.fillStyle = '#1a1a2a'; g.beginPath(); g.arc(x + clamp((bx - x) / 200, -1.5, 1.5), y - 4, 1.3, 0, 7); g.fill(); } }
        // floodlight glow
        for (const x of [70, 1210]) { g.save(); g.globalCompositeOperation = 'lighter'; const rg = g.createRadialGradient(x, 19, 4, x, 19, 90); rg.addColorStop(0, 'rgba(255,250,210,0.55)'); rg.addColorStop(1, 'rgba(255,250,210,0)'); g.fillStyle = rg; g.fillRect(x - 90, 0, 180, 110); g.restore(); }
        // umpire
        { const p = prj(1.3, 0.5), x = p.x, y = p.y - 126, lk = S.ph === 'play' ? clamp((prj(S.ball.x, S.ball.y).x - x) / 300, -1, 1) : -0.6; // umpire in a blazer
          g.fillStyle = '#1f2f5a'; MGH.rr(g, x - 13, y + 2, 26, 22, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 4, y + 2); g.lineTo(x + 4, y + 2); g.lineTo(x, y + 12); g.fill(); g.fillStyle = '#c8302a'; g.fillRect(x - 1.5, y + 3, 3, 8);
          g.fillStyle = '#ffd9b0'; g.beginPath(); g.arc(x, y - 8, 10, 0, 7); g.fill(); g.fillStyle = '#f4f4f8'; g.beginPath(); g.arc(x, y - 11, 10.5, Math.PI, 0); g.fill(); g.fillRect(x - 3 + lk * 6, y - 12, 14 * Math.sign(lk || -1), 3);
          g.fillStyle = '#2a2a3a'; g.beginPath(); g.arc(x + lk * 5 - 3, y - 7, 1.4, 0, 7); g.arc(x + lk * 5 + 3, y - 7, 1.4, 0, 7); g.fill(); g.fillStyle = '#ffd9b0'; g.beginPath(); g.arc(x - 12, y + 14, 3.5, 0, 7); g.arc(x + 12, y + 14, 3.5, 0, 7); g.fill(); }
        // bounce marks + the landing guide for the incoming ball
        for (const k of S.marks) { const p = prj(k.x, k.y); g.fillStyle = `rgba(255,255,255,${0.35 * (1 - k.t / 2.2)})`; g.beginPath(); g.ellipse(p.x, p.y, 7 * p.s, 3 * p.s, 0, 0, 7); g.fill(); }
        if (S.ph === 'play' && S.land && S.bn === 0) { const p = prj(S.land.x, S.land.y), pu = 1 + Math.sin(m.t * 12) * 0.12, c = S.ball.col || '#fff';
          g.save(); g.globalAlpha = 0.55; g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.ellipse(p.x, p.y, 16 * p.s * pu, 6 * p.s * pu, 0, 0, 7); g.stroke(); g.globalAlpha = 0.25; g.beginPath(); g.ellipse(p.x, p.y, 7 * p.s, 2.6 * p.s, 0, 0, 7); g.fillStyle = c; g.fill(); g.restore(); }
        // depth-sorted players, net and ball
        const objs = S.on.map(i => ({ y: S.b[i].y, f: () => this.drawP(m, S, g, i) }));
        objs.push({ y: 0.5, f: () => this.drawNet(g, S) });
        const B = S.ball; objs.push({ y: B.y + 0.001, f: () => this.drawBall(m, S, g) });
        objs.sort((a, b) => a.y - b.y).forEach(o => o.f());
        this.board(m, S, g);
        if (S.ph === 'serve') { const s = S.b[S.server], sp = prj(s.x, s.y); MGH.text(g, m.bot(S.server) ? 'serving…' : S.toss < 0 ? 'A — toss' : 'A — hit!', sp.x, sp.y + 28, 15, '#ffe14d', 'center', 'bold'); }
        if (S.ph === 'play' && S.rally >= 5) MGH.text(g, `Rally ${S.rally}`, 640, 700, 18, '#fff', 'center', 'bold');
        if (S.flash) { const f = S.flash, a = Math.min(1, S.st * 4), sc = 0.8 + 0.2 * ease(Math.min(1, S.st * 3));
          g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,12,30,0.72)'; MGH.rr(g, 640 - 250 * sc, 266, 500 * sc, 96, 18); g.fill(); g.strokeStyle = MG.TEAMC[f.tm]; g.lineWidth = 3; g.stroke();
          MGH.text(g, f.game ? f.call : `${f.msg} — point ${this.tname(m, S, f.tm)}`, 640, 304, f.game ? 34 : 24, f.game ? '#ffe14d' : MG.TEAMC[f.tm], 'center', 'bold');
          MGH.text(g, f.game ? (S.over ? 'GAME, SET & MATCH!' : `Games ${S.gm[0]}–${S.gm[1]}`) : f.call, 640, 342, f.game ? 22 : 30, '#fff', 'center', 'bold'); g.restore(); }
      },
      board(m, S, g) { // broadcast scoreboard
        g.fillStyle = 'rgba(8,12,30,0.9)'; MGH.rr(g, 14, 186, 262, 76, 10); g.fill(); g.fillStyle = '#ffe14d'; g.fillRect(14, 186, 4, 76);
        [1, 0].forEach((t, k) => { const y = 212 + k * 32, srv = S.srvT === t;
          if (srv) { g.fillStyle = '#e8ff5a'; g.beginPath(); g.arc(32, y - 5, 5, 0, 7); g.fill(); }
          g.fillStyle = MG.TEAMC[t]; g.fillRect(42, y - 14, 4, 18);
          MGH.text(g, this.tname(m, S, t) + (t ? ' · far' : ' · near'), 54, y, 14, '#fff', 'left', 'bold');
          g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(196, y - 17, 30, 24); MGH.text(g, String(S.gm[t]), 211, y + 1, 18, '#fff', 'center', 'bold');
          g.fillStyle = MG.TEAMC[t]; g.fillRect(230, y - 17, 40, 24); MGH.text(g, CALL[Math.min(3, S.gp[t])], 250, y + 1, 17, '#fff', 'center', 'bold'); });
      },
      drawNet(g, S) {
        const a = prj(-1.1, 0.5), b = prj(1.1, 0.5), h = NETH * a.s * 0.85, sag = 5;
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(b.x + 10, b.y + 16); g.lineTo(a.x - 10, a.y + 16); g.fill(); // shadow toward the camera
        g.save(); g.beginPath(); g.moveTo(a.x, a.y - h); g.quadraticCurveTo(640, a.y - h + sag * 2, b.x, b.y - h); g.lineTo(b.x, b.y); g.lineTo(a.x, a.y); g.clip();
        g.fillStyle = 'rgba(14,16,28,0.55)'; g.fillRect(a.x, a.y - h - 4, b.x - a.x, h + 4);
        g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1; g.beginPath(); for (let x = a.x; x < b.x; x += 6) { g.moveTo(x, a.y - h); g.lineTo(x, a.y); } for (let y = a.y - h; y < a.y; y += 5) { g.moveTo(a.x, y); g.lineTo(b.x, y); } g.stroke(); g.restore();
        g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath(); g.moveTo(a.x, a.y - h); g.quadraticCurveTo(640, a.y - h + sag * 2, b.x, b.y - h); g.stroke();
        g.fillStyle = '#ffffff'; g.fillRect(636, a.y - h + sag - 2, 8, h - sag + 2);
        for (const p of [a, b]) { g.fillStyle = '#1e4a3a'; g.fillRect(p.x - 5, p.y - h - 10, 10, h + 10); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(p.x - 4, p.y - h - 10, 3, h + 10); g.fillStyle = '#d8d8e0'; g.beginPath(); g.arc(p.x, p.y - h - 10, 5, 0, 7); g.fill(); }
      },
      drawBall(m, S, g) {
        const B = S.ball, sh = prj(B.x, B.y), p = prj(B.x, B.y, B.z), r = 7.5 * p.s * (1 + Math.min(B.z, 220) / 900);
        g.fillStyle = `rgba(0,0,0,${0.32 - Math.min(0.2, B.z / 900)})`; g.beginPath(); g.ellipse(sh.x, sh.y, r * 1.1, r * 0.42, 0, 0, 7); g.fill();
        if (!B.held && S.trail.length > 2) { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
          for (let k = 1; k < S.trail.length; k++) { const a0 = prj(S.trail[k - 1].x, S.trail[k - 1].y, S.trail[k - 1].z), a1 = prj(S.trail[k].x, S.trail[k].y, S.trail[k].z), f = k / S.trail.length;
            g.strokeStyle = B.pow ? B.col : 'rgba(230,255,140,1)'; g.globalAlpha = f * (B.pow ? 0.55 : 0.28); g.lineWidth = r * (0.6 + f * (B.pow ? 1.4 : 0.9)); g.beginPath(); g.moveTo(a0.x, a0.y); g.lineTo(a1.x, a1.y); g.stroke(); }
          g.restore(); }
        g.save(); g.translate(p.x, p.y); g.rotate(m.t * 18 * (B.spin || 1));
        const gr = g.createRadialGradient(-r * 0.35, -r * 0.35, 1, 0, 0, r); gr.addColorStop(0, '#fbffc0'); gr.addColorStop(1, '#b8d424'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.4; g.beginPath(); g.arc(-r * 0.95, 0, r * 0.8, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(r * 0.95, 0, r * 0.8, Math.PI - 0.9, Math.PI + 0.9); g.stroke(); g.restore();
      },
      pose(m, S, i) { // → { n, f, a, dy, feet, sw }
        const b = S.b[i], srv = S.ph === 'serve' && i === S.server, hz = b.hz || 0;
        if (srv) { if (S.toss < 0) return { n: [0.2, 0.5], f: [-0.7, 0.25], a: 1.4, dy: 0 }; const k = clamp(S.toss / 0.5, 0, 1); return Object.assign(mix({ n: [0.2, 0.5], f: [-0.7, 0.25], a: 1.4 }, K.over[0], ease(k)), { dy: -2 * k }); }
        if (b.sw >= 0) { const set = K[b.kind] || K.drive, P = strokeAt(set, b.sw); if (b.kind !== 'over') { P.n[1] += hz; P.f[1] += hz * 0.5; } P.dy = b.lunge > 0 ? 8 : 0; return P; }
        if (b.arm) { const t = Math.min(1, b.chg * 3 + 0.4), P = mix(K.ready, (b.key === 'b' ? K.soft : K.drive)[0], ease(t)); P.n[0] += Math.sin(m.t * 40) * 0.04 * b.chg; P.dy = 3 + b.chg * 3; return P; }
        const P = mix(K.ready, K.ready, 0), run = Math.min(1, Math.hypot(b.vx, b.vy) / 1.2);
        P.n = [P.n[0] + run * 0.25 + Math.sin(b.step) * 0.25 * run, P.n[1] + Math.cos(b.step) * 0.15 * run]; P.f = [P.f[0] + run * 0.5 - Math.sin(b.step) * 0.3 * run, P.f[1] + 0.1 * run]; P.a += run * 0.4;
        P.dy = S.ph === 'play' ? -Math.abs(Math.sin(m.t * 7 + b.seed)) * 2.5 * (1 - run) : 0; return P;
      },
      drawP(m, S, g, i) {
        const b = S.b[i], p = m.players[i], q = prj(b.x, b.y), r = 30 + 5 * q.s, tc = MG.TEAMC[m.teamOf(i)], h = r * 0.7, ty = -r * 0.32 + h * 1.3;
        const won = S.ph === 'point' && S.flash && S.flash.tm === m.teamOf(i), lost = S.ph === 'point' && !won;
        let P = this.pose(m, S, i); if (won) P = { n: [-0.4, -2.3], f: [0.6, -1.8], a: -1.75, dy: -Math.abs(Math.sin(S.st * 9)) * 14 }; else if (lost) P = { n: [-0.95, 0.3], f: [0.45, 0.4], a: 2.5, dy: 3 };
        const run = Math.min(1, Math.hypot(b.vx, b.vy) / 1.2), lean = b.vx * b.face * 0.06 + (b.lunge > 0 ? 0.22 : 0);
        // shadow, team ring, charge meter
        g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(q.x, q.y, r * 0.85, r * 0.26, 0, 0, 7); g.fill();
        g.strokeStyle = tc; g.lineWidth = 2.5; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(q.x, q.y, r * 0.95, r * 0.3, 0, 0, 7); g.stroke(); g.globalAlpha = 1;
        if (b.arm) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = b.chg >= 1 ? '#fff' : tc; g.lineWidth = 5; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(q.x, q.y, r * 1.05, r * 0.34, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.04, b.chg)); g.stroke(); g.restore(); }
        const cy = q.y - r * 1.25 + (P.dy || 0);
        const feet = b.lunge > 0 ? [{ x: -0.95, lift: 0, tip: 0.2 }, { x: 0.75, lift: 0, tip: -0.2 }] : (P.dy || 0) < -4 ? [{ x: -0.3, lift: 0.3 }, { x: 0.3, lift: 0.3 }] : null;
        g.save(); g.translate(q.x, cy); g.scale(-b.face, 1); g.rotate(-lean);
        const n = S_(P.n[0], P.n[1], 180), f = S_(P.f[0], P.f[1], 60);
        // swing swoosh: the arc the racket head has swept through
        if (b.sw > 0.34 && b.sw < 0.85) { const set = K[b.kind] || K.drive; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
          let prev = null; for (let k = 0; k <= 8; k++) { const s = Math.max(0.3, b.sw - 0.3 + k * 0.3 / 8), Q = strokeAt(set, s), oy = b.kind !== 'over' ? (b.hz || 0) : 0, L = r * 0.92, hx = Q.n[0] * h + Math.cos(Q.a) * L, hy = ty + (Q.n[1] + oy) * h + Math.sin(Q.a) * L;
            if (prev) { g.strokeStyle = `rgba(255,255,255,${0.05 + k * 0.045})`; g.lineWidth = 3 + k * 1.6; g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(hx, hy); g.stroke(); } prev = [hx, hy]; }
          g.restore(); }
        racket(g, n.x * h, ty + n.y * h, P.a, r, tc);
        Char.draw(g, 0, 0, r, p.el.id, p.color, { t: m.t, mood: won ? 'cheer' : lost ? 'sad' : b.arm ? 'determined' : 'determined', seed: b.seed, walk: feet ? undefined : run, feet: feet || undefined, hands: { n, f }, noShadow: true });
        g.restore();
        if (b.arm && b.chg >= 1) { g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const a = m.t * 6 + k * 2.1; g.fillStyle = '#fff'; g.beginPath(); g.arc(q.x + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.5, 2.5, 0, 7); g.fill(); } g.restore(); }
        if (!m.bot(i) || duel) MGH.text(g, p.name, q.x, cy - r * 1.4, 12, tc, 'center', 'bold');
      },
    });
  }
  make('tennis', 'Doubles Tennis', false);
  make('tennisduel', 'Tennis Duel', true);
})();
