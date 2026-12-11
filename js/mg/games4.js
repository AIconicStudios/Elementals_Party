'use strict';
// Moot minigames 31-40

// 31 ---------------------------------------------------------------- Hot Streak
MG.def({
  id: 'streak', name: 'Hot Streak', type: 'Luck', controls: '1 button', dur: 45, mouseA: true,
  how: 'Hold to spin and grow your pot. Let go to bank it. The bigger your pot, the likelier the SKULL — it wipes the pot! First to bank 30 wins.',
  wins: 'First to bank 30.',
  init(m, S) { S.bank = [0, 0, 0, 0]; S.pot = [0, 0, 0, 0]; S.tick = [0, 0, 0, 0]; S.cool = [0, 0, 0, 0]; S.last = ['', '', '', '']; S.fin = [0, 0, 0, 0]; S.aim = [0, 1, 2, 3].map(() => R.int(4, 8)); },
  update(m, S, dt) {
    for (let i = 0; i < 4; i++) {
      if (S.fin[i]) continue;
      if (S.cool[i] > 0) { S.cool[i] -= dt; continue; }
      if (m.held(i, 'a')) {
        S.tick[i] += dt;
        if (S.tick[i] >= 0.6) {
          S.tick[i] = 0;
          if (Math.random() < 0.06 + S.pot[i] * 0.022) { MGH.burst(160 + i * 320, 300, ['#3a1a5c', '#b46bff', '#222'], 30, { speed: 320 }); MGH.shake(5); S.pot[i] = 0; S.last[i] = '💀'; S.cool[i] = 0.9; if (!m.bot(i)) Sfx.bad(); }
          else { const v = R.int(1, 3); S.pot[i] += v; S.last[i] = '+' + v; if (!m.bot(i)) Sfx.tone(500 + S.pot[i] * 30, 0.05, 'square', 0.04); }
        }
      } else if (m.released(i, 'a') || (S.pot[i] > 0 && !m.held(i, 'a'))) {
        if (S.pot[i] > 0) { MGH.burst(160 + i * 320, 570, ['#ffe680', '#fff'], 20, { speed: 240, up: 120, grav: 500 }); S.bank[i] += S.pot[i]; S.pot[i] = 0; S.last[i] = 'banked'; if (!m.bot(i)) Sfx.coin(); }
        S.tick[i] = 0;
        if (S.bank[i] >= 30) S.fin[i] = m.t;
      }
    }
    if (S.fin.some(f => f)) m.finish(this.score(m, S));
  },
  bot(m, S, i) {
    const need = 30 - S.bank[i];
    const target = Math.min(need, S.aim[i]);
    m.vin[i].a = S.cool[i] <= 0 && S.pot[i] < target;
    if (!m.vin[i].a) S.aim[i] = R.int(4, 8);
  },
  score(m, S) { return S.bank.map((b, i) => S.fin[i] ? 1000 - S.fin[i] : b); },
  fmt(s) { return s >= 100 ? 'Banked 30!' : `${s} banked`; },
  hud(m, S, i) { return `${S.bank[i]} (+${S.pot[i]})`; },
  draw(m, S, g) {
    MGH.scene(g, 'stage', m.t);
    for (let i = 0; i < 4; i++) {
      const x = 160 + i * 320, p = m.players[i], spin = m.held(i, 'a') && S.cool[i] <= 0;
      MGH.glow(g, x, 300, 150, spin ? 'rgba(255,230,120,0.35)' : 'rgba(255,255,255,0.08)');
      g.fillStyle = '#3a2468'; g.beginPath(); g.arc(x, 300, 112, 0, 7); g.fill();
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.fillStyle = (Math.floor(m.t * 8) + k) % 2 ? '#fff6b0' : '#a0742a'; g.beginPath(); g.arc(x + Math.cos(a) * 106, 300 + Math.sin(a) * 106, 4, 0, 7); g.fill(); }
      g.save(); g.translate(x, 300); g.rotate(spin ? m.t * 12 : 0);
      for (let k = 0; k < 8; k++) { g.fillStyle = k === 0 ? '#222' : (k % 2 ? p.color : '#fff'); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 98, k * Math.PI / 4, (k + 1) * Math.PI / 4); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.stroke(); }
      MGH.emoji(g, '💀', Math.cos(Math.PI / 8) * 64, Math.sin(Math.PI / 8) * 64, 22);
      g.restore();
      g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(x, 300, 16, 0, 7); g.fill();
      g.fillStyle = '#ff4d6d'; g.beginPath(); g.moveTo(x - 12, 180); g.lineTo(x + 12, 180); g.lineTo(x, 204); g.fill();
      MGH.av(g, m, i, x - 112, 470, 24, S.fin[i] ? 'cheer' : S.last[i] === '💀' && S.cool[i] > 0 ? 'hurt' : S.last[i] === 'banked' ? 'cheer' : spin ? (S.pot[i] >= 6 ? 'scared' : 'determined') : 'happy', { look: { x: 1, y: -0.5 } });
      if (S.last[i]) MGH.label(g, S.last[i], x + 30, 455, 24, '#fff');
      MGH.coin(g, x + 10, 505, 12, m.t); MGH.text(g, `pot ${S.pot[i]}`, x + 60, 512, 22, '#ffe680', 'center', 'bold');
      g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, x - 110, 560, 220, 20, 10); g.fill(); g.fillStyle = MGH.grad(g, 560, 580, [Char.shade(p.color, 0.3), p.color]); MGH.rr(g, x - 110, 560, 220 * Math.min(1, S.bank[i] / 30), 20, 10); g.fill();
      MGH.text(g, `${p.name}: ${S.bank[i]} / 30`, x, 620, 20, p.color, 'center', 'bold');
    }
  },
});

// 36 ---------------------------------------------------------------- Balance Beam
MG.def({
  id: 'beam', name: 'Balance Beam', type: 'Skill', controls: 'Left/Right', dur: 45,
  how: 'Keep your balance with LEFT / RIGHT — lean against whatever pushes you. Some rounds you walk a swaying beam high above a canyon while gusts of wind shove you; other rounds you ride a bucking MECHANICAL BULL: study it — it shudders, hisses and drops its head just before it bucks, rears, lurches or spins — and lean against every move. Fall off and you\'re out. Last one up wins.',
  wins: 'Last one on the beam.',
  init(m, S) {
    S.bull = Math.random() < 0.5; S.gusts = [];
    // the bull starts gentle (slow bucks and rears with long rests) and gets wilder: lurches from 8 s, spins from 20 s
    if (S.bull) { for (let t = 2; t < 46;) { const pool = t < 8 ? ['buck', 'rear'] : t < 20 ? ['buck', 'rear', 'left', 'right'] : ['buck', 'rear', 'left', 'right', 'spin', 'buck', 'rear'];
        const k = R.pick(pool), d = k === 'spin' ? R.range(1.3, 1.8) : R.range(0.55, 0.85) - Math.min(0.2, t / 200), a = 0.7 + Math.min(1, t / 40) * 0.9;
        S.gusts.push({ t, k, f: k === 'buck' || k === 'right' ? a : k === 'spin' ? a * 0.8 : -a, d }); t += d + R.range(1.0, 1.8) * Math.max(0.35, 1 - t / 45); } }
    else for (let t = 1; t < 46; t += R.range(1.2, 3)) S.gusts.push({ t, f: R.range(-1, 1) * (0.9 + t * 0.03), d: R.range(0.5, 1.2) });
    S.p = [0, 1, 2, 3].map(() => ({ a: R.range(-0.03, 0.03), w: 0, alive: true, outT: 0, lag: [] }));
  },
  // the bull's whole body motion: pitch (buck / rear), hop, side lurch, spin — and the shove the rider feels from it
  motion(S, t) { const o = { pitch: Math.sin(t * 2.3) * 0.05, y: Math.sin(t * 4.6) * 2, x: 0, yaw: 0, f: 0 };
    for (const g of S.gusts) { if (t < g.t || t >= g.t + g.d) continue; const q = (t - g.t) / g.d, e = Math.pow(Math.sin(q * Math.PI), 0.75);
      if (g.k === 'buck') { o.pitch += 0.52 * e; o.y -= 38 * e; o.f += g.f * 1.5 * e; }
      else if (g.k === 'rear') { o.pitch -= 0.6 * e; o.y -= 20 * e; o.f += g.f * 1.5 * e; }
      else if (g.k === 'left' || g.k === 'right') { o.x += Math.sign(g.f) * 52 * e; o.pitch += Math.sign(g.f) * 0.12 * e; o.y -= 10 * e; o.f += g.f * 1.5 * e; }
      else if (g.k === 'spin') { const sm = q * q * (3 - 2 * q); o.yaw += sm * Math.PI * 2 * (g.f > 0 ? 1 : -1); o.y -= 14 * Math.sin(q * Math.PI * 4) ** 2; o.f += g.f * Math.sin(q * Math.PI * 4); } }
    o.f += o.pitch * 0.2; return o; },
  gust(S, t) { if (S.bull) return this.motion(S, t).f; let f = 0; for (const g of S.gusts) if (t >= g.t && t < g.t + g.d) { const q = (t - g.t) / g.d; f += g.k === 'spin' ? g.f * Math.sin(q * Math.PI * 4) : g.k ? g.f * Math.sin(q * Math.PI) * 1.5 : g.f; } return f; },
  next(S, t) { return S.gusts.find(g => g.t > t && g.t - t < 0.45); },
  update(m, S, dt) {
    const gf = this.gust(S, m.t);
    S.p.forEach((p, i) => {
      if (!p.alive) return;
      const ctrl = m.axis(i).x;
      // snappier, less floaty steering: stronger lean response and more damping
      p.w += (Math.sin(p.a) * 3.0 + gf * 1.6 + ctrl * 5.2) * dt;
      p.w *= (1 - 2.1 * dt);
      p.a += p.w * dt;
      if (Math.abs(p.a) > (S.bull ? 1.05 : 0.95)) { MGH.burst(i * 320 + 160 + Math.sign(p.a) * 120, S.bull ? 620 : 500, S.bull ? ['#c8a070', '#fff'] : [m.players[i].color, '#fff'], 24, { speed: 280, grav: 600 }); MGH.shake(6); p.alive = false; p.outT = m.t; p.fd = Math.sign(p.a); if (!m.bot(i)) Sfx.bad(); }
    });
    if (S.p.filter(p => p.alive).length <= 1) m.finish(this.score(m, S));
  },
  bot(m, S, i) {
    const p = S.p[i];
    p.lag.push(p.a + p.w * 0.45); if (p.lag.length > 6 + i * 2) p.lag.shift();
    const est = p.lag[0] + R.range(-0.04, 0.04);
    const skill = 1 - m.t / 120, nx = S.bull && this.next(S, m.t);
    if (nx && nx.k !== 'spin' && Math.random() < 0.5 + i * 0.1) { MGH.setLR(m, i, -Math.sign(nx.f)); return; }
    MGH.setLR(m, i, Math.abs(est) < 0.04 ? 0 : (Math.random() < skill ? -Math.sign(est) : Math.sign(est)));
  },
  score(m, S) { return S.p.map(p => p.alive ? 1000 : p.outT); },
  fmt(s) { return s >= 999 ? 'Still standing' : `fell at ${s.toFixed(1)}s`; },
  hud(m, S, i) { return S.p[i].alive ? 'balanced' : 'fell'; },
  draw(m, S, g) {
    if (S.bull) { this.drawBull(m, S, g); const nx = S.gusts.find(q => q.t > m.t && q.t - m.t < 0.7);
      // a lean hint over each rider just before the bull moves (an arrow pointing the way to lean)
      if (nx) S.p.forEach((p, i) => { if (!p.alive) return; const x = i * 320 + 160, y = 150, a = Math.min(1, (0.7 - (nx.t - m.t)) / 0.25), d = nx.k === 'spin' ? 0 : -Math.sign(nx.f);
        g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(20,10,0,0.6)'; MGH.rr(g, x - 56, y - 22, 112, 40, 20); g.fill(); MGH.text(g, d > 0 ? 'LEAN ▶' : d < 0 ? '◀ LEAN' : '⟲ HOLD', x, y + 6, 20, '#ffe680', 'center', 'bold'); g.restore(); });
      return; }
    MGH.scene(g, 'sky', m.t);
    const gf = this.gust(S, m.t);
    // canyon far below
    g.fillStyle = MGH.grad(g, 600, 720, ['#6a5a8a', '#2a1a3a']); g.fillRect(0, 600, 1280, 120);
    if (Math.abs(gf) > 0.1) for (let k = 0; k < 14; k++) { const y = 80 + k * 42, x = ((m.t * 700 * Math.sign(gf) + k * 300) % 1400 + 1400) % 1400 - 60; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.sign(gf) * 90, y); g.stroke(); MGH.emoji(g, '🍃', x, y, 14, m.t * 5 + k); }
    if (Math.abs(gf) > 0.1) MGH.label(g, gf > 0 ? 'gust →' : '← gust', 640, 100, 22, '#fff');
    S.p.forEach((p, i) => {
      const cx = i * 320 + 160;
      for (const s of [-1, 1]) { g.fillStyle = '#6a5a4a'; g.beginPath(); g.moveTo(cx + s * 150, 574); g.lineTo(cx + s * 135, 720); g.lineTo(cx + s * 165, 720); g.fill(); }
      g.fillStyle = MGH.grad(g, 556, 574, ['#c98a4a', '#7a4a22']); MGH.rr(g, cx - 150, 556, 300, 18, 6); g.fill();
      if (!p.alive) { MGH.label(g, '💫 fell', cx, 640, 24, '#fff'); return; }
      g.save(); g.translate(cx, 560); g.rotate(p.a);
      g.strokeStyle = m.players[i].color; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -120); g.stroke();
      g.strokeStyle = '#c9a36b'; g.lineWidth = 6; g.beginPath(); g.moveTo(-80, -95); g.lineTo(80, -95); g.stroke(); g.lineCap = 'butt';
      g.fillStyle = '#ffd34d'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 80, -95, 9, 0, 7); g.fill(); }
      g.restore();
      const hx = cx + Math.sin(p.a) * 150, hy = 560 - Math.cos(p.a) * 150;
      MGH.av(g, m, i, hx, hy, 24, Math.abs(p.a) > 0.5 ? 'scared' : Math.abs(p.a) > 0.25 ? 'nervous' : 'happy', { noFeet: true, look: { x: -Math.sign(p.a), y: 0.3 } });
      if (Math.abs(p.a) > 0.5) MGH.emoji(g, '💦', hx + 30, hy - 40, 20);
    });
  },
  // ---- the rodeo: a mechanical bull per lane, seen side-on (bucks forward = rider thrown right, rears = thrown left)
  drawBull(m, S, g) {
    GX.blit(g, GX.bake('rodeo', g => {
      g.fillStyle = MGH.grad(g, 0, 420, ['#1a1030', '#3a1e3a']); g.fillRect(0, 0, 1280, 420);
      for (let k = 0; k < 6; k++) { const x = 110 + k * 212; g.fillStyle = '#2a2a34'; g.fillRect(x - 3, 0, 6, 70); const rg = g.createRadialGradient(x, 74, 2, x, 74, 260); rg.addColorStop(0, 'rgba(255,230,170,0.35)'); rg.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = rg; g.fillRect(x - 260, 74, 520, 560); g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(x, 74, 9, 0, 7); g.fill(); }
      // crowd behind the rails
      for (let row = 0; row < 4; row++) for (let k = 0; k < 46; k++) { const x = k * 28 + (row % 2) * 14, y = 250 + row * 26; g.fillStyle = ['#c84a3a', '#e8b84a', '#4a8ac8', '#8a5ac8', '#5ab86a', '#e8e0d0'][(k * 7 + row) % 6]; MGH.rr(g, x - 8, y, 16, 16, 5); g.fill(); g.fillStyle = ['#ffd9b0', '#e0a878', '#a8704a', '#6a4430'][(k + row) % 4]; g.beginPath(); g.arc(x, y - 4, 6, 0, 7); g.fill();
        if ((k + row) % 5 === 0) { g.fillStyle = '#8a5a2a'; g.beginPath(); g.ellipse(x, y - 9, 10, 3, 0, 0, 7); g.fill(); g.fillRect(x - 5, y - 15, 10, 6); } }
      // wooden rail fence
      g.fillStyle = '#5a3a1e'; g.fillRect(0, 352, 1280, 12); g.fillRect(0, 384, 1280, 12); for (let x = 20; x < 1280; x += 90) { g.fillStyle = '#4a2e16'; g.fillRect(x, 340, 12, 90); }
      // dirt arena floor
      g.fillStyle = MGH.grad(g, 420, 720, ['#b0794a', '#7a4a26']); g.fillRect(0, 420, 1280, 300);
      let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 900; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,220,170,0.12)' : 'rgba(60,30,10,0.14)'; g.fillRect(rnd() * 1280, 420 + rnd() * 300, 3, 2); }
      // padded crash mats around each bull
      for (let i = 0; i < 4; i++) { const cx = i * 320 + 160; g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(cx, 640, 150, 34, 0, 0, 7); g.fill(); g.fillStyle = '#2a5ac8'; g.beginPath(); g.ellipse(cx, 634, 146, 30, 0, 0, 7); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, 634, 140, 26, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.15)'; g.beginPath(); g.ellipse(cx - 30, 626, 80, 10, 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,0.55)'; MGH.rr(g, 470, 54, 340, 44, 14); g.fill(); MGH.text(g, '🤠 RODEO ROUND 🤠', 640, 85, 26, '#ffd34d', 'center', 'bold');
    }));
    const M = this.motion(S, m.t), f = M.f, nx = this.next(S, m.t), M2 = this.motion(S, m.t - 1 / 60);
    // landing thumps kick up dirt
    if (M2.y < -8 && M.y >= M2.y && (this._dy || 0) < 0) for (let i = 0; i < 4; i++) MGH.burst(i * 320 + 160 + M.x, 626, ['#c8a070', '#8a6a4a', '#e8d0a0'], 6, { speed: 140, grav: 500 });
    this._dy = M.y - M2.y;
    S.p.forEach((p, i) => {
      const cx = i * 320 + 160, base = 620, bx = cx + M.x, pv = { x: bx, y: base - 96 + M.y };
      const shud = nx ? Math.sin(m.t * 70) * 2.6 : 0, pitch = M.pitch + (nx ? Math.sin(m.t * 60) * 0.025 : 0), yawc = Math.cos(M.yaw);
      // pedestal + hydraulic ram (extends with the hop, tilts with the lurch)
      g.fillStyle = '#2a2a30'; MGH.rr(g, cx - 50, base - 10, 100, 18, 6); g.fill(); g.fillStyle = '#4a4a54'; MGH.rr(g, cx - 36, base - 18, 72, 10, 4); g.fill();
      g.save(); g.translate(cx, base - 16); g.rotate(Math.atan2(M.x, 80));
      const rl = 76 - M.y; g.fillStyle = MGH.grad(g, -rl, 0, ['#c8ccd4', '#6a6e78']); g.fillRect(-11, -rl * 0.55, 22, rl * 0.55); g.fillStyle = MGH.grad(g, -rl, 0, ['#e8ecf4', '#9aa0aa']); g.fillRect(-7, -rl, 14, rl * 0.5 + 2); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(-5, -rl, 3, rl * 0.9);
      g.restore();
      // hydraulic hiss before a move
      if (nx) { g.fillStyle = 'rgba(235,240,250,0.35)'; for (let k = 0; k < 6; k++) { const q = (m.t * 3 + k / 6) % 1; g.beginPath(); g.arc(cx + (k % 2 ? 1 : -1) * (14 + q * 50), base - 22 - q * 30, 5 + q * 12, 0, 7); g.fill(); } }
      // shadow stretches with height
      g.fillStyle = `rgba(0,0,0,${0.3 + M.y / 200})`; g.beginPath(); g.ellipse(bx, base + 2, 90 - M.y * 0.6, 12, 0, 0, 7); g.fill();
      g.save(); g.translate(pv.x + shud, pv.y); g.rotate(pitch); g.scale(1.25 * (Math.abs(yawc) < 0.12 ? 0.12 * Math.sign(yawc || 1) : yawc), 1.25);
      this.bullBody(g, m.t + i, f, !!nx);
      // rider on the saddle: leans with p.a, jolted by the bull, free arm up for balance
      if (p.alive) { g.save(); g.translate(-4, -42); g.rotate((p.a - pitch * 0.45) * Math.sign(yawc || 1)); const pl = m.players[i], up = clamp(-f * 0.4, -0.8, 0.8) + Math.sin(m.t * 8 + i) * 0.2, jolt = Math.abs(this._dy || 0) * 0.8;
        Char.draw(g, 0, -36 - jolt, 28, pl.el.id, pl.color, { mood: MGH.persona(Math.abs(p.a) > 0.5 ? 'scared' : Math.abs(p.a) > 0.25 ? 'nervous' : 'excited', pl.el.id), seed: i * 1.7, t: m.t, look: { x: 1, y: 0.2 }, noShadow: true, noIdle: true,
          feet: [{ x: -0.5, lift: 0.55, tip: 0.5 }, { x: 0.45, lift: 0.55, tip: -0.4 }], hands: { n: { x: -0.3 + up * 0.6, y: -2.5 + Math.abs(up) * 0.5, d: 260, o: true, m: false }, f: { x: -1.0, y: 0.75, d: 160, o: false, m: true } } });
        g.restore(); }
      g.restore();
      if (!p.alive) { const q = Math.min(1, (m.t - p.outT) / 0.6), x = cx + p.fd * (40 + q * 90), y = 600 - Math.sin(q * Math.PI) * 120 + (1 - q) * -40; const pl = m.players[i];
        g.save(); g.translate(x, y); g.rotate(q < 1 ? q * 6 * p.fd : p.fd * 1.4); Char.draw(g, 0, -20, 24, pl.el.id, pl.color, { mood: 'dizzy', seed: i * 1.7, t: m.t, noShadow: true }); g.restore();
        if (q >= 1) MGH.label(g, '💫 thrown!', cx, 690, 20, '#fff'); }
      // balance meter
      g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, cx - 80, 334, 160, 12, 6); g.fill(); g.fillStyle = Math.abs(p.a) > 0.6 ? '#ff5a4a' : Math.abs(p.a) > 0.3 ? '#ffd34d' : '#6aff8a'; g.beginPath(); g.arc(cx + clamp(p.a / 0.95, -1, 1) * 74, 340, 7, 0, 7); g.fill();
    });
  },
  bullBody(g, t, f, ready) { // a glossy black mechanical bull facing right; pivot at the saddle
    const kick = clamp(f * 0.25, -0.4, 0.4);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, 6, 70, 10, 0, 0, 7); g.fill();
    // legs (stiff, mounted)
    g.fillStyle = '#16141a'; for (const [lx, a] of [[-44, -kick], [-30, -kick * 0.6], [34, kick * 0.5], [48, kick]]) { g.save(); g.translate(lx, -8); g.rotate(a * 0.5); MGH.rr(g, -6, 0, 12, 34, 5); g.fill(); g.fillStyle = '#8a8a94'; g.fillRect(-7, 30, 14, 6); g.fillStyle = '#16141a'; g.restore(); }
    // body
    const bg = g.createLinearGradient(0, -52, 0, 8); bg.addColorStop(0, '#4a4650'); bg.addColorStop(0.35, '#1e1c22'); bg.addColorStop(1, '#0c0a0e'); g.fillStyle = bg;
    g.beginPath(); g.moveTo(-66, -14); g.quadraticCurveTo(-70, -48, -36, -50); g.quadraticCurveTo(0, -58, 34, -50); g.quadraticCurveTo(62, -46, 66, -20); g.quadraticCurveTo(60, 4, 30, 2); g.lineTo(-40, 2); g.quadraticCurveTo(-64, 0, -66, -14); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(-6, -44, 40, 5, -0.05, 0, 7); g.fill();
    // panel seams + rivets
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-24, -52); g.quadraticCurveTo(-30, -22, -22, 2); g.moveTo(26, -52); g.quadraticCurveTo(32, -24, 24, 2); g.stroke();
    g.fillStyle = '#9a9aa4'; for (const [rx, ry] of [[-22, -40], [-26, -20], [24, -40], [28, -20]]) { g.beginPath(); g.arc(rx, ry, 1.8, 0, 7); g.fill(); }
    // tail (a steel cable with a tuft)
    g.strokeStyle = '#2a2830'; g.lineWidth = 3; g.beginPath(); g.moveTo(-64, -36); g.quadraticCurveTo(-84, -30 + Math.sin(t * 9) * 8, -86, -8); g.stroke(); g.fillStyle = '#3a3640'; g.beginPath(); g.ellipse(-86, -6, 4, 8, 0.2, 0, 7); g.fill();
    // head: lowered when about to buck
    g.save(); g.translate(62, -30); g.rotate((ready ? 0.35 : 0.1) + kick * 0.4);
    const hg = g.createLinearGradient(0, -22, 0, 22); hg.addColorStop(0, '#3a3640'); hg.addColorStop(1, '#0e0c10'); g.fillStyle = hg;
    g.beginPath(); g.moveTo(-6, -20); g.quadraticCurveTo(30, -24, 38, -2); g.quadraticCurveTo(40, 18, 22, 20); g.quadraticCurveTo(0, 22, -8, 10); g.fill();
    g.fillStyle = '#2a262c'; g.beginPath(); g.ellipse(32, 8, 9, 7, 0, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(34, 7, 1.8, 0, 7); g.arc(29, 10, 1.8, 0, 7); g.fill();
    g.strokeStyle = '#c8c8d0'; g.lineWidth = 2; g.beginPath(); g.arc(31, 13, 5, 0.2, 2.8); g.stroke(); // nose ring
    // horns
    g.fillStyle = '#f0e6cc'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(4, -16 + s * 2); g.quadraticCurveTo(-4 + s * 2, -38, 14 + s * 6, -44); g.quadraticCurveTo(4, -30, 12, -14); g.fill(); }
    // glowing eye
    g.save(); g.globalCompositeOperation = 'lighter'; const eg = g.createRadialGradient(18, -6, 0, 18, -6, ready ? 12 : 7); eg.addColorStop(0, ready ? 'rgba(255,60,30,0.95)' : 'rgba(255,90,40,0.7)'); eg.addColorStop(1, 'rgba(255,60,30,0)'); g.fillStyle = eg; g.beginPath(); g.arc(18, -6, 12, 0, 7); g.fill(); g.restore();
    g.fillStyle = ready ? '#ffdd88' : '#ff7a3a'; g.beginPath(); g.arc(18, -6, 2.6, 0, 7); g.fill();
    g.restore();
    // saddle + grip handle
    g.fillStyle = '#7a3e1a'; g.beginPath(); g.moveTo(-26, -52); g.quadraticCurveTo(-4, -62, 22, -52); g.lineTo(18, -40); g.quadraticCurveTo(-4, -46, -22, -40); g.fill();
    g.fillStyle = '#c8783a'; g.fillRect(-26, -44, 4, 18); g.fillRect(18, -44, 4, 18); g.strokeStyle = '#d8d8e0'; g.lineWidth = 3; g.beginPath(); g.arc(-14, -56, 5, Math.PI, 0); g.stroke();
  },
});

// 37 ---------------------------------------------------------------- Slingshot
MG.def({
  id: 'sling', name: 'Slingshot', type: 'Skill', controls: 'Cursor', cursor: true,
  how: 'Aim with your cursor and press A to fire at the targets sliding along the fence rails — stones take a moment to fly, so lead your shot. Bullseye 5, middle 3, edge 1. Now and then a GOLDEN target zips across the sky: hit it for 8, or 15 dead centre! Five stones each.',
  wins: 'Highest total score.',
  init(m, S) {
    S.tg = [0, 1, 2].map(k => ({ y: 170 + k * 125, x: R.range(100, 1180), v: (k % 2 ? -1 : 1) * (150 + k * 55), wob: 0 }));
    S.shots = [5, 5, 5, 5]; S.pts = [0, 0, 0, 0]; S.stones = []; S.cd = [0, 0, 0, 0]; S.hits = []; S.bt = [0, 1, 2, 3].map(() => R.range(1, 3)); S.dents = [];
    S.gold = null; S.goldT = R.range(4, 7);
  },
  tpos(T, t) { let x = T.x + T.v * t; const span = 1080; x = ((x - 100) % (2 * span) + 2 * span) % (2 * span); return x > span ? 100 + 2 * span - x : 100 + x; },
  update(m, S, dt) {
    S.goldT -= dt;
    if (!S.gold && S.goldT <= 0) { const d = R.pick([-1, 1]); S.gold = { x: d > 0 ? -40 : 1320, y: R.range(120, 260), v: d * R.range(330, 420), t: 0 }; Sfx.tone(1320, 0.12, 'triangle', 0.06, 400); }
    if (S.gold) { const G = S.gold; G.t += dt; G.x += G.v * dt; if (G.x < -80 || G.x > 1360) { S.gold = null; S.goldT = R.range(5, 9); } }
    S.tg.forEach(T => { T.wob = Math.max(0, T.wob - dt); });
    for (let i = 0; i < 4; i++) {
      S.cd[i] -= dt;
      if (S.shots[i] > 0 && S.cd[i] <= 0 && m.pressed(i, 'a') && m.cur[i].y < 560) {
        S.shots[i]--; S.cd[i] = 0.7; S.snap = S.snap || [0, 0, 0, 0]; S.snap[i] = 0.25;
        S.stones.push({ i, sx: 160 + i * 320, sy: 640, tx: m.cur[i].x, ty: m.cur[i].y, t: 0 });
        if (!m.bot(i)) Sfx.tone(250, 0.1, 'triangle', 0.06, 200);
      }
    }
    if (S.snap) S.snap = S.snap.map(v => Math.max(0, v - dt));
    for (const s of S.stones) {
      s.t += dt / 0.45;
      if (s.t >= 1 && !s.done) {
        s.done = true; let best = 0, gold = false, hitT = null;
        S.tg.forEach(T => { const d = dist(s.tx, s.ty, this.tpos(T, m.t), T.y); const p = d < 12 ? 5 : d < 28 ? 3 : d < 46 ? 1 : 0; if (p > best) { best = p; hitT = T; } });
        if (S.gold) { const d = dist(s.tx, s.ty, S.gold.x, S.gold.y); if (d < 30) { best = d < 11 ? 15 : 8; gold = true; } }
        S.pts[s.i] += best; S.hits.push({ x: s.tx, y: s.ty, p: best, t: 0, i: s.i, gold });
        if (hitT && !gold) { hitT.wob = 0.5; S.dents.push({ T: hitT, dx: s.tx - this.tpos(hitT, m.t), dy: s.ty - hitT.y }); }
        if (gold) { const G = S.gold; MGH.burst(G.x, G.y, ['#ffe680', '#fff', '#ffb020'], 40, { speed: 420, kind: 'spark', size: 4 }); MGH.ring(G.x, G.y, '#ffe680', 12, 120); MGH.shake(7); Sfx.star ? Sfx.star() : Sfx.coin(); S.gold = null; S.goldT = R.range(5, 9); }
        else { MGH.burst(s.tx, s.ty, best ? ['#ff3b3b', '#fff', '#ffe680'] : ['#8a7765', '#5a4a3a'], best ? 22 : 10, { speed: best ? 300 : 160, kind: best === 5 ? 'spark' : 'dot', size: 3 }); if (best === 5) { MGH.shake(4); MGH.ring(s.tx, s.ty, '#ffe680', 10, 80); } if (best) Sfx.coin(); }
      }
    }
    S.stones = S.stones.filter(s => !s.done);
    S.hits.forEach(h => { h.t += dt; }); S.hits = S.hits.filter(h => h.t < 1.1);
    if (S.shots.every(s => s === 0) && !S.stones.length) m.finish(S.pts.slice());
    if (m.t > 45) m.finish(S.pts.slice());
  },
  bot(m, S, i, dt) {
    const v = m.vin[i]; v.a = false;
    if (S.shots[i] <= 0) return;
    if (!S.btT) S.btT = [0, 1, 2, 3].map(() => R.int(0, 2));
    const G = S.gold, goGold = G && G.x > 150 && G.x < 1130 && Math.random() < 0.6;
    const px = goGold ? G.x + G.v * 0.45 + R.range(-22, 22) : this.tpos(S.tg[S.btT[i]], m.t + 0.45 + R.range(-0.02, 0.02)) + R.range(-14, 14), py = goGold ? G.y + R.range(-8, 8) : S.tg[S.btT[i]].y + R.range(-8, 8);
    const there = m.botCursor(i, px, py, 1700);
    S.bt[i] -= dt;
    if (there && (S.bt[i] <= 0 || goGold) && S.cd[i] <= 0) { v.a = true; S.bt[i] = R.range(1.6, 4); S.btT[i] = R.int(0, 2); }
  },
  score(m, S) { return S.pts.slice(); },
  hud(m, S, i) { return `${S.pts[i]} (${S.shots[i]} left)`; },
  bake() {
    return GX.bake('sling2', g => {
      g.fillStyle = MGH.grad(g, 0, 470, ['#5ab0f0', '#bfe6ff']); g.fillRect(0, 0, 1280, 470);
      g.fillStyle = 'rgba(255,255,230,0.9)'; g.beginPath(); g.arc(1120, 80, 40, 0, 7); g.fill();
      for (const [x, y, s] of [[180, 70, 1], [560, 50, 0.8], [880, 100, 0.7]]) MGH.cloud(g, x, y, s);
      g.fillStyle = '#8ac46a'; g.beginPath(); g.moveTo(0, 470); for (let x = 0; x <= 1280; x += 40) g.lineTo(x, 400 - Math.sin(x * 0.006) * 40 - Math.sin(x * 0.017) * 14); g.lineTo(1280, 470); g.fill();
      g.fillStyle = '#6aaa4a'; g.beginPath(); g.moveTo(0, 520); for (let x = 0; x <= 1280; x += 40) g.lineTo(x, 455 - Math.sin(x * 0.009 + 1) * 22); g.lineTo(1280, 520); g.fill();
      for (let k = 0; k < 9; k++) { const x = 60 + k * 150, y = 430 - Math.sin(x * 0.009 + 1) * 22; g.fillStyle = '#5a3a1e'; g.fillRect(x - 4, y - 30, 8, 30); g.fillStyle = ['#3e8a3a', '#4a9a44'][k % 2]; g.beginPath(); g.arc(x, y - 44, 26, 0, 7); g.arc(x - 16, y - 32, 18, 0, 7); g.arc(x + 16, y - 32, 18, 0, 7); g.fill(); g.fillStyle = '#e83a3a'; for (let a = 0; a < 4; a++) { g.beginPath(); g.arc(x - 14 + a * 9, y - 46 + (a % 2) * 12, 3.5, 0, 7); g.fill(); } }
      g.fillStyle = MGH.grad(g, 500, 720, ['#7ab85a', '#4a8a3a']); g.fillRect(0, 500, 1280, 220);
      for (let k = 0; k < 400; k++) { const x = (k * 97) % 1280, y = 520 + (k * 53) % 200; g.strokeStyle = 'rgba(30,80,20,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 6); g.stroke(); }
      // fence rails the targets slide along
      [170, 295, 420].forEach(y => { const ry = y + 58; g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, ry + 8, 1280, 6); g.fillStyle = MGH.grad(g, ry - 6, ry + 8, ['#d8a868', '#8a5a2a']); g.fillRect(0, ry - 6, 1280, 14); for (let x = 30; x < 1280; x += 140) { g.fillStyle = '#7a4a22'; g.fillRect(x - 6, ry - 10, 12, 30); } });
      // firing line
      g.fillStyle = '#c8a068'; g.fillRect(0, 600, 1280, 8); g.fillStyle = 'rgba(255,255,255,0.5)'; for (let x = 0; x < 1280; x += 40) g.fillRect(x, 602, 20, 3);
    });
  },
  target(g, x, y, wob, t) {
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 40) * wob * 0.15);
    g.fillStyle = '#5a3a1e'; g.fillRect(-5, 30, 10, 30);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(4, 4, 52, 52, 0, 0, 7); g.fill();
    g.fillStyle = '#8a5a2a'; g.beginPath(); g.arc(0, 0, 52, 0, 7); g.fill(); g.fillStyle = '#b07a3a'; g.beginPath(); g.arc(0, 0, 49, 0, 7); g.fill();
    [46, 35, 24, 12].forEach((r, k) => { g.fillStyle = ['#f8f4ea', '#e8402a', '#f8f4ea', '#e8402a'][k]; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); });
    g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(-14, -18, 18, 9, -0.6, 0, 7); g.fill();
    g.restore();
  },
  draw(m, S, g) {
    GX.blit(g, this.bake());
    S.tg.forEach(T => { const x = this.tpos(T, m.t); this.target(g, x, T.y, T.wob, m.t);
      S.dents.filter(d => d.T === T).forEach(d => { g.fillStyle = 'rgba(40,20,10,0.65)'; g.beginPath(); g.arc(x + d.dx, T.y + d.dy, 3.5, 0, 7); g.fill(); }); });
    if (S.gold) { const G = S.gold, x = G.x, y = G.y + Math.sin(G.t * 6) * 10;
      for (let k = 1; k < 8; k++) { g.fillStyle = `rgba(255,220,90,${0.35 - k * 0.04})`; g.beginPath(); g.arc(x - Math.sign(G.v) * k * 14, y + Math.sin((G.t - k * 0.04) * 6) * 10 - Math.sin(G.t * 6) * 10, 22 - k * 2, 0, 7); g.fill(); }
      MGH.glow(g, x, y, 60, 'rgba(255,220,90,0.55)');
      for (const s of [-1, 1]) { g.save(); g.translate(x + s * 26, y - 4); g.rotate(s * (0.4 + Math.sin(G.t * 30) * 0.5)); g.fillStyle = 'rgba(255,255,240,0.9)'; g.beginPath(); g.ellipse(s * 12, 0, 16, 7, 0, 0, 7); g.fill(); g.restore(); }
      [26, 18, 10].forEach((r, k) => { g.fillStyle = ['#ffd84a', '#ffb020', '#fff4b0'][k]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
      g.strokeStyle = '#c88a10'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 26, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(x - 8, y - 10, 8, 4, -0.6, 0, 7); g.fill();
      for (let k = 0; k < 3; k++) { const a = G.t * 5 + k * 2.1; MGH.text(g, '✦', x + Math.cos(a) * 36, y + Math.sin(a) * 30, 14, '#fff8c0', 'center', 'bold'); }
      MGH.text(g, 'GOLD! ×15', x, y - 40, 16, '#fff3a0', 'center', 'bold'); }
    for (let i = 0; i < 4; i++) { const x = 160 + i * 320, c = m.players[i].color, cur = m.cur[i], ang = Math.atan2(cur.y - 640, cur.x - x), pull = S.shots[i] > 0 && !(S.snap && S.snap[i] > 0) ? 22 : 0;
      const px = x - Math.cos(ang) * pull, py = 642 - Math.sin(ang) * pull;
      // wooden Y-frame with a leather pouch on the band
      g.strokeStyle = '#6a3e1a'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 712); g.lineTo(x, 668); g.lineTo(x - 24, 630); g.moveTo(x, 668); g.lineTo(x + 24, 630); g.stroke();
      g.strokeStyle = '#9a6a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 2, 708); g.lineTo(x - 2, 670); g.stroke();
      g.strokeStyle = c; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x - 24, 630); g.lineTo(px, py); g.lineTo(x + 24, 630); g.stroke();
      g.fillStyle = '#5a3a1e'; g.beginPath(); g.ellipse(px, py, 9, 6, ang, 0, 7); g.fill(); if (pull) { g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(px, py - 1, 4.5, 0, 7); g.fill(); }
      for (let k = 0; k < 5; k++) { g.fillStyle = k < S.shots[i] ? '#b8b8b8' : 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(x - 70 + k * 12, 700, 4.5, 0, 7); g.fill(); }
      MGH.text(g, String(S.pts[i]), x + 100, 704, 22, c, 'center', 'bold');
      const lastHit = S.hits.filter(h => h.i === i).pop();
      MGH.av(g, m, i, x + 54, 690, 18, lastHit ? (lastHit.p ? 'cheer' : 'hurt') : 'determined', { look: { x: (cur.x - x) / 400, y: -1 } }); }
    for (const s of S.stones) { const x = lerp(s.sx, s.tx, s.t), y = lerp(s.sy, s.ty, s.t) - Math.sin(s.t * Math.PI) * 60; g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(x, lerp(640, s.ty + 60, s.t), 8, 3, 0, 0, 7); g.fill(); MGH.rock(g, x, y, 7 + (1 - s.t) * 4, 3, '#9a9a9a', s.t * 10); }
    S.hits.forEach(h => MGH.label(g, h.p ? (h.gold ? '★ +' : '+') + h.p : 'miss', h.x, h.y - h.t * 40, h.gold ? 30 : 22, h.gold ? '#ffe14d' : h.p ? m.players[h.i].color : '#ccc'));
    MGH.cursors(m, g);
  },
});

// 38 ---------------------------------------------------------------- Flick Off
MG.def({
  id: 'flick', name: 'Flick Off', type: 'Skill', controls: '1 button (hold & release)', mouseA: true,
  how: 'Hold to charge the power meter and release to flick a coin toward the far edge. Closer to the edge is better, but falling off scores zero. Watch the WIND flag — it pushes or slows each flick — and land in the GOLD ZONE near the edge for +15. Three flicks.',
  wins: 'Best single flick.',
  init(m, S) { S.p = [0, 1, 2, 3].map(() => ({ n: 0, best: 0, last: null, charge: 0, chg: false, coin: null, aim: R.range(0.6, 0.9), wind: Math.round(R.range(-0.12, 0.12) * 100) / 100 })); S.L = 560; },
  update(m, S, dt) {
    S.p.forEach((p, i) => {
      if (p.coin) {
        const c = p.coin; c.y += c.v * dt; c.v -= 520 * dt;
        if (c.y >= S.L) { MGH.burst(i * 320 + 160, 680 - S.L - 10, ['#e8b923', '#fff'], 18, { speed: 260, up: 150, grav: 700 }); p.last = 0; p.coin = null; p.n++; p.wind = Math.round(R.range(-0.12, 0.12) * 100) / 100; if (!m.bot(i)) Sfx.bad(); }
        else if (c.v <= 0) { let sc = Math.round(c.y / S.L * 100); if (sc >= 88) { sc += 15; MGH.pop('GOLD +15', i * 320 + 160, 680 - c.y - 30, '#ffe680', 26); } p.last = sc; p.best = Math.max(p.best, sc); p.coin = null; p.n++; p.wind = Math.round(R.range(-0.12, 0.12) * 100) / 100; if (!m.bot(i)) Sfx.coin(); }
        return;
      }
      if (p.n >= 3) return;
      if (m.held(i, 'a')) { p.chg = true; p.charge += dt; }
      else if (p.chg) {
        p.chg = false;
        const pw = (1 - Math.cos(p.charge * Math.PI / 0.9)) / 2;
        p.coin = { y: 0, v: Math.sqrt(2 * 520 * S.L * 1.15) * pw * (1 + p.wind) }; p.charge = 0;
      }
    });
    if (S.p.every(p => p.n >= 3 && !p.coin)) m.finish(S.p.map(p => p.best));
  },
  bot(m, S, i) {
    const p = S.p[i], v = m.vin[i];
    if (p.coin || p.n >= 3) { v.a = false; return; }
    const pw = (1 - Math.cos(p.charge * Math.PI / 0.9)) / 2;
    const want = Math.min(0.97, Math.sqrt(p.aim / 1.15) / (1 + p.wind * 0.8) + (p.noise || 0));
    if (!v.a && !p.chg) v.a = true;
    else if (v.a && pw >= want && Math.sin(p.charge * Math.PI / 0.9) > 0) { v.a = false; p.aim = R.range(0.8, 0.95); p.noise = R.range(-0.1, 0.08); }
  },
  score(m, S) { return S.p.map(p => p.best); },
  fmt(s) { return s > 100 ? `${s - 15}% + gold` : `${s}% of the table`; },
  hud(m, S, i) { return `best ${S.p[i].best}%`; },
  draw(m, S, g) {
    GX.blit(g, BG3.canyon());
    S.p.forEach((p, i) => {
      const cx = i * 320 + 160, base = 680;
      // the ledge: a tall stone pillar with a golden lip
      g.fillStyle = MGH.grad(g, base - S.L - 10, base, ['#8a7a66', '#4a3e30']); g.fillRect(cx - 70, base - S.L - 10, 140, S.L + 10);
      g.fillStyle = MGH.grad(g, base - S.L - 14, base - S.L, ['#ffe680', '#c98a1a']); MGH.rr(g, cx - 74, base - S.L - 14, 148, 10, 4); g.fill();
      MGH.glow(g, cx, base - S.L - 10, 60, 'rgba(255,230,120,0.25)');
      // gold zone near the edge and this flick's wind flag
      g.fillStyle = 'rgba(255,215,80,0.35)'; g.fillRect(cx - 70, base - S.L, 140, S.L * 0.12); MGH.text(g, 'GOLD +15', cx, base - S.L * 0.94, 13, '#ffe680', 'center', 'bold');
      if (p.n < 3) { const wx = cx - 100, wy = 150, wl = 12 + Math.abs(p.wind) * 220, wd = p.wind >= 0 ? -1 : 1; g.strokeStyle = '#ddd'; g.lineWidth = 3; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx, wy + 50); g.stroke(); g.fillStyle = p.wind >= 0 ? '#7cf06a' : '#ff6b6b'; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + 8 + Math.sin(m.t * 8) * 3, wy + wd * wl * 0.2 - wd * 0); g.lineTo(wx + 16, wy + 12); g.fill(); MGH.text(g, p.wind >= 0 ? `tailwind +${Math.round(p.wind * 100)}%` : `headwind ${Math.round(p.wind * 100)}%`, wx, wy - 8, 12, '#fff'); }
      const pw = (1 - Math.cos(p.charge * Math.PI / 0.9)) / 2;
      g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, cx + 80, 200, 20, 400, 10); g.fill();
      g.fillStyle = MGH.grad(g, 200, 600, ['#ff4d6d', '#ffd34d', '#6fdc8c']); MGH.rr(g, cx + 80, 600 - 400 * pw, 20, 400 * pw, 10); g.fill();
      const y = p.coin ? base - p.coin.y : base - 14;
      if (p.coin) for (let s = 1; s < 4; s++) { g.globalAlpha = 0.2; MGH.coin(g, cx, y + s * 12, 16, m.t * 10); } g.globalAlpha = 1;
      MGH.coin(g, cx, y, 18, p.coin ? m.t * 12 : 0);
      MGH.av(g, m, i, cx - 108, 664, 20, p.coin ? 'nervous' : p.chg ? 'determined' : p.last === null ? 'happy' : p.last === 0 ? 'hurt' : p.last >= 85 ? 'cheer' : 'happy', { look: { x: 0.4, y: -1 } });
      MGH.label(g, `${p.n}/3 · last ${p.last === null ? '-' : p.last + '%'}`, cx, 110, 16, '#fff');
    });
  },
});

// 39 ---------------------------------------------------------------- Dig Site
MG.def({
  id: 'dig', name: 'Dig Site', type: 'Strategy', controls: 'Move + dig', dur: 55,
  how: 'A shared grid of buried tiles. Step your shovel around with the arrows / stick and press the button to dig. Everyone has 10 digs in 55 seconds. Gems score, bombs cost 3. Dug sand shows how many gems are next to it.',
  wins: 'Most gems.',
  init(m, S) {
    S.cols = 12; S.rows = 6; S.cell = 92; S.x0 = (1280 - 12 * 92) / 2; S.y0 = 110;
    const n = 72; const kinds = new Array(n).fill(0); R.shuffle([...Array(n).keys()]).slice(0, 18).forEach((k, j) => { kinds[k] = j < 12 ? 1 : 2; });
    S.kind = kinds; S.dug = new Array(n).fill(-1); S.left = [10, 10, 10, 10]; S.pts = [0, 0, 0, 0];
    S.bt = [0, 1, 2, 3].map(() => R.range(0.8, 2)); S.btTarget = [null, null, null, null];
    S.sel = [[2, 1], [9, 1], [2, 4], [9, 4]].map(([c, r]) => ({ c, r })); S.mv = [0, 0, 0, 0];
  },
  idxAt(S, x, y) { const c = Math.floor((x - S.x0) / S.cell), r = Math.floor((y - S.y0) / S.cell); return c >= 0 && c < S.cols && r >= 0 && r < S.rows ? r * S.cols + c : -1; },
  adj(S, k) { const c = k % S.cols, r = Math.floor(k / S.cols); let n = 0; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const cc = c + dc, rr = r + dr; if ((dr || dc) && cc >= 0 && cc < S.cols && rr >= 0 && rr < S.rows && S.kind[rr * S.cols + cc] === 1) n++; } return n; },
  update(m, S, dt) {
    for (let i = 0; i < 4; i++) {
      const sl = S.sel[i];
      if (m.pressed(i, 'left')) sl.c = Math.max(0, sl.c - 1); if (m.pressed(i, 'right')) sl.c = Math.min(S.cols - 1, sl.c + 1);
      if (m.pressed(i, 'up')) sl.r = Math.max(0, sl.r - 1); if (m.pressed(i, 'down')) sl.r = Math.min(S.rows - 1, sl.r + 1);
      if (S.left[i] <= 0 || !m.pressed(i, 'a')) continue;
      const k = sl.r * S.cols + sl.c;
      if (k < 0 || S.dug[k] >= 0) continue;
      S.dug[k] = i; S.left[i]--;
      const cx = S.x0 + (k % S.cols + 0.5) * S.cell, cy = S.y0 + (Math.floor(k / S.cols) + 0.5) * S.cell;
      MGH.burst(cx, cy, ['#c9a36b', '#8a6a3a'], 10, { speed: 160, grav: 400 });
      if (S.kind[k] === 1) { S.pts[i]++; MGH.burst(cx, cy, ['#9fe8ff', '#fff', '#5fd0ff'], 22, { speed: 260, kind: 'spark', size: 3 }); if (!m.bot(i)) Sfx.coin(); }
      else if (S.kind[k] === 2) { S.pts[i] -= 3; Sfx.boom(); MGH.burst(cx, cy, ['#ff5a1f', '#ffd34d', '#333'], 50, { speed: 420 }); MGH.ring(cx, cy, '#ffd34d', 20, 140); MGH.shake(14); MGH.pop('−3', cx, cy - 30, '#ff6b6b', 34); }
    }
    if (S.left.every(l => l <= 0)) m.finish(S.pts.slice());
  },
  bot(m, S, i, dt) {
    const v = m.vin[i]; v.a = false;
    if (S.left[i] <= 0) return;
    if (S.btTarget[i] === null || S.dug[S.btTarget[i]] >= 0) {
      let best = [], bs = -1;
      for (let k = 0; k < 72; k++) {
        if (S.dug[k] >= 0) continue;
        let s = 0; const c = k % S.cols, r = Math.floor(k / S.cols);
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const kk = (r + dr) * S.cols + c + dc; if ((dr || dc) && c + dc >= 0 && c + dc < S.cols && r + dr >= 0 && r + dr < S.rows && S.dug[kk] >= 0) { if (S.kind[kk] === 0) s += this.adj(S, kk) - 0.5; else if (S.kind[kk] === 1) s += 0.5; } }
        s += Math.random() * 0.8;
        if (s > bs) { bs = s; best = k; }
      }
      S.btTarget[i] = best;
    }
    const k = S.btTarget[i], tc = k % S.cols, tr = Math.floor(k / S.cols), sl = S.sel[i];
    v.left = v.right = v.up = v.down = false;
    S.bt[i] -= dt; S.mv[i] -= dt;
    if (S.mv[i] <= 0 && (sl.c !== tc || sl.r !== tr)) { S.mv[i] = 0.16; if (sl.c < tc) v.right = true; else if (sl.c > tc) v.left = true; else if (sl.r < tr) v.down = true; else v.up = true; }
    else if (sl.c === tc && sl.r === tr && S.bt[i] <= 0) { v.a = true; S.bt[i] = R.range(1.2, 2.4); S.btTarget[i] = null; }
  },
  score(m, S) { return S.pts.slice(); },
  hud(m, S, i) { return `💎${S.pts[i]} (${S.left[i]} digs)`; },
  draw(m, S, g) {
    MGH.scene(g, 'desert', m.t);
    g.fillStyle = 'rgba(60,30,10,0.4)'; MGH.rr(g, S.x0 - 14, S.y0 - 14, S.cols * S.cell + 28, S.rows * S.cell + 28, 18); g.fill();
    for (let k = 0; k < 72; k++) {
      const x = S.x0 + (k % S.cols) * S.cell, y = S.y0 + Math.floor(k / S.cols) * S.cell, d = S.dug[k], c = S.cell - 4;
      if (d < 0) { g.fillStyle = MGH.grad(g, y, y + c, ['#d9b47a', '#a8804a']); MGH.rr(g, x + 2, y + 2, c, c, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,0.18)'; MGH.rr(g, x + 6, y + 5, c - 8, 10, 5); g.fill(); g.fillStyle = 'rgba(120,80,30,0.35)'; for (let s = 0; s < 4; s++) { g.beginPath(); g.arc(x + 14 + MGH.hash(k * 4 + s) * (c - 24), y + 22 + MGH.hash(k * 9 + s) * (c - 30), 3, 0, 7); g.fill(); } }
      else {
        g.fillStyle = MGH.grad(g, y, y + c, ['#5a3a1c', '#3a2410']); MGH.rr(g, x + 2, y + 2, c, c, 10); g.fill();
        g.strokeStyle = m.players[d].color; g.lineWidth = 3; MGH.rr(g, x + 5, y + 5, c - 6, c - 6, 8); g.stroke();
        if (S.kind[k] === 1) MGH.gem(g, x + S.cell / 2, y + S.cell / 2, 22, '#5fd8ff', m.t + k);
        else if (S.kind[k] === 2) MGH.emoji(g, '💥', x + S.cell / 2, y + S.cell / 2, 40);
        else { const n = this.adj(S, k); MGH.text(g, n ? String(n) : '·', x + S.cell / 2, y + S.cell / 2 + 12, 32, ['#9a8a7a', '#9fd8ff', '#7cf06a', '#ffd34d', '#ff8a3d'][Math.min(4, n)], 'center', 'bold'); }
      }
    }
    // each player's shovel marker on the grid
    for (let i = 0; i < 4; i++) {
      const sl = S.sel[i], x = S.x0 + sl.c * S.cell, y = S.y0 + sl.r * S.cell, o = 3 + i * 4, pulse = 0.6 + 0.4 * Math.sin(m.t * 6 + i);
      g.strokeStyle = m.players[i].color; g.globalAlpha = pulse; g.lineWidth = 4; MGH.rr(g, x + o, y + o, S.cell - o * 2, S.cell - o * 2, 10); g.stroke(); g.globalAlpha = 1;
      MGH.av(g, m, i, x + 22 + (i % 2) * 48, y + 30 + Math.floor(i / 2) * 36, 11, S.left[i] <= 0 ? (S.pts[i] > 2 ? 'cheer' : 'neutral') : 'determined', { noFeet: true, prop: '⛏️' });
    }
    for (let i = 0; i < 4; i++) MGH.text(g, `${m.players[i].name}: ${'⛏'.repeat(Math.max(0, S.left[i]))}`, 160 + i * 320, 700, 16, m.players[i].color, 'center', 'bold');
  },
});

// 40 ---------------------------------------------------------------- Hoard Heist
MG.def({
  id: 'heist', name: 'Hoard Heist', type: 'Stealth', controls: 'Move + grab', dur: 45,
  how: "Coins lie on the floor of a hall. A Warden's lantern sweeps the room. Grab coins while the beam is away and carry them to the door. If the light catches you, everything you carry is flung to random spots in the hall. When every coin is banked the game ends at once.",
  wins: 'Most coins banked at the door.',
  init(m, S) {
    S.coins = []; for (let k = 0; k < 34; k++) S.coins.push({ x: R.range(80, 1200), y: R.range(170, 560) });
    S.b = [0, 1, 2, 3].map(i => Object.assign(MGH.body(400 + i * 160, 660, 23), { carry: 0, bank: 0, stun: 0 }));
    S.ang = Math.PI / 2; S.w = 0.7; S.dir = 1; S.wx = 640; S.wy = 70;
  },
  inBeam(S, x, y) {
    const a = Math.atan2(y - S.wy, x - S.wx), d = dist(x, y, S.wx, S.wy);
    let da = Math.abs(a - S.ang); if (da > Math.PI) da = 2 * Math.PI - da;
    return d < 720 && da < 0.2;
  },
  update(m, S, dt) {
    S.ang += S.dir * S.w * dt;
    if (S.ang > Math.PI - 0.25) { S.ang = Math.PI - 0.25; S.dir = -1; S.w = R.range(0.5, 1.2); }
    if (S.ang < 0.25) { S.ang = 0.25; S.dir = 1; S.w = R.range(0.5, 1.2); }
    if (Math.random() < 0.004) S.dir *= -1;
    S.b.forEach((b, i) => {
      if (b.stun > 0) { b.stun -= dt; b.vx = b.vy = 0; return; }
      const a = m.axis(i); MGH.steer(b, a.x, a.y, dt, 2400, 260 - b.carry * 8, 9); MGH.integrate(b, dt, 0, 130);
      if (m.pressed(i, 'a')) {
        const c = S.coins.findIndex(c => dist(c.x, c.y, b.x, b.y) < 42);
        if (c >= 0) { MGH.burst(S.coins[c].x, S.coins[c].y, ['#ffe680', '#fff'], 10, { speed: 160 }); S.coins.splice(c, 1); b.carry++; if (!m.bot(i)) Sfx.coin(); }
      }
      if (b.carry > 0 && this.inBeam(S, b.x, b.y)) {
        for (let k = 0; k < b.carry; k++) { const c = { x: R.range(80, 1200), y: R.range(170, 560) }; S.coins.push(c); S.fly = S.fly || []; S.fly.push({ fx: b.x, fy: b.y, c, t: 0 }); }
        b.carry = 0; b.stun = 0.6; MGH.pop('Caught!', b.x, b.y - 30, '#ffe680', 26); MGH.shake(4); if (!m.bot(i)) Sfx.bad();
      }
      if (b.y > 640 && Math.abs(b.x - 640) < 110 && b.carry) { MGH.pop('+' + b.carry, b.x, b.y - 30, '#ffe680', 30); MGH.burst(b.x, b.y, ['#ffe680', '#fff'], 20, { speed: 240 }); b.bank += b.carry; b.carry = 0; if (!m.bot(i)) Sfx.star(); }
    });
    MGH.collide(S.b, 0.4);
    if (S.fly) { S.fly.forEach(f => { f.t += dt; }); S.fly = S.fly.filter(f => f.t < 0.7); }
    // every coin banked: the game ends and the richest thief is crowned
    if (!S.coins.length && S.b.every(b => !b.carry) && !m.done) { MGH.burst(640, 400, ['#ffe680', '#fff'], 60, { speed: 400 }); m.finish(this.score(m, S)); }
  },
  bot(m, S, i) {
    const b = S.b[i], v = m.vin[i]; v.a = false;
    const beamNear = (x, y) => [0, 0.25, 0.5].some(t => { const a0 = S.ang; S.ang += S.dir * S.w * t; const r = this.inBeam(S, x, y); S.ang = a0; return r; });
    let tx, ty;
    if (b.carry >= 3 || (b.carry > 0 && (m.t > 41 || beamNear(b.x, b.y))) || (!S.coins.length && b.carry)) { tx = 640; ty = 690; }
    else {
      const c = S.coins.slice().sort((p, q) => dist(p.x, p.y, b.x, b.y) - dist(q.x, q.y, b.x, b.y))[0];
      if (!c) { tx = 640; ty = 690; } else { tx = c.x; ty = c.y; if (dist(c.x, c.y, b.x, b.y) < 36) v.a = !m.prev[i].a; }
    }
    if (b.carry && beamNear(b.x, b.y)) { const a = Math.atan2(b.y - S.wy, b.x - S.wx) + Math.PI / 2 * (S.dir > 0 ? -1 : 1); tx = b.x + Math.cos(a) * 100; ty = b.y + Math.sin(a) * 100; }
    MGH.aim(m, i, tx, ty, b, 8);
  },
  score(m, S) { return S.b.map(b => b.bank); },
  fmt(s) { return `${s} coins`; },
  hud(m, S, i) { return `${S.b[i].bank} (+${S.b[i].carry})`; },
  draw(m, S, g) {
    MGH.scene(g, 'temple', m.t);
    g.fillStyle = MGH.grad(g, 130, 720, ['#3a2a20', '#1e1610']); g.fillRect(0, 130, 1280, 590);
    for (let x = 0; x < 1280; x += 80) for (let y = 130; y < 720; y += 80) { g.fillStyle = (x + y) % 160 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.12)'; g.fillRect(x, y, 80, 80); }
    g.fillStyle = 'rgba(120,30,30,0.22)'; MGH.rr(g, 440, 180, 400, 460, 20); g.fill(); g.strokeStyle = 'rgba(220,170,60,0.25)'; g.lineWidth = 4; MGH.rr(g, 452, 192, 376, 436, 16); g.stroke();
    for (const x of [40, 1240]) for (let y = 190; y < 700; y += 170) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 6, y + 70, 34, 10, 0, 0, 7); g.fill(); g.fillStyle = MGH.grad(g, y - 60, y + 70, ['#8a7a5a', '#5a4a34']); g.fillRect(x - 24, y - 60, 48, 130); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x - 18, y - 60, 8, 130); g.fillStyle = '#6a5a40'; g.fillRect(x - 30, y - 70, 60, 14); g.fillRect(x - 30, y + 62, 60, 12); }
    [[150, 200], [1130, 200], [150, 660], [1130, 660]].forEach(([x, y], k) => { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x, y + 22, 22, 6, 0, 0, 7); g.fill(); g.fillStyle = ['#a85a2a', '#2a6a7a'][k % 2]; g.beginPath(); g.moveTo(x - 8, y - 26); g.lineTo(x + 8, y - 26); g.quadraticCurveTo(x + 26, y, x + 10, y + 22); g.lineTo(x - 10, y + 22); g.quadraticCurveTo(x - 26, y, x - 8, y - 26); g.fill(); g.strokeStyle = '#e8c060'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 17, y - 2); g.lineTo(x + 17, y - 2); g.stroke(); });
    // the door
    g.fillStyle = MGH.grad(g, 640, 720, ['#7a4a22', '#3a200c']); MGH.rr(g, 530, 640, 220, 90, 14); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 4; g.stroke(); MGH.label(g, '🚪 BANK HERE', 640, 690, 18, '#ffe680');
    S.coins.forEach((c, k) => MGH.coin(g, c.x, c.y, 10, m.t + k));
    if (S.fly) S.fly.forEach(f => { const k = Math.min(1, f.t / 0.7); MGH.coin(g, lerp(f.fx, f.c.x, k), lerp(f.fy, f.c.y, k) - Math.sin(k * Math.PI) * 120, 10, f.t * 12); });
    // lantern beam
    const gr = g.createRadialGradient(S.wx, S.wy, 10, S.wx, S.wy, 720); gr.addColorStop(0, 'rgba(255,240,170,0.5)'); gr.addColorStop(1, 'rgba(255,240,170,0.05)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(S.wx, S.wy); g.arc(S.wx, S.wy, 720, S.ang - 0.2, S.ang + 0.2); g.closePath(); g.fill();
    Char.draw(g, S.wx + 40, S.wy - 6, 22, -1, '#6a6a8a', { mood: 'determined', seed: 7, noFeet: true, look: { x: Math.cos(S.ang), y: 0.5 } });
    MGH.lantern(g, S.wx, S.wy, 1.1, m.t);
    S.b.forEach((b, i) => { MGH.shadow(g, b.x, b.y + b.r * 1.25, b.r, 0.35); MGH.drawBody(g, b, m.players[i], b.stun > 0 ? '💫' : (b.carry ? '🪙' + b.carry : ''), b.stun > 0 ? 'dizzy' : this.inBeam(S, b.x, b.y) ? 'scared' : b.carry ? 'cheer' : null); });
    MGH.label(g, `🪙 ${S.coins.length} left on the floor`, 1120, 100, 18, '#ffe680');
  },
});
