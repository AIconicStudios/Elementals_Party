'use strict';
// ===================================================================== AURORA RIDERS
// Night sky over a still northern sea. Everyone rides a glowing sky-manta. Scoop up drifting light motes: each one
// joins the shining comet tail behind you. Fly through the AURORA GATE to bank the whole tail — longer tails are worth
// far more (1+2+3+…). But fly through a rival's tail and you SNIP it: everything behind the cut scatters back into the sky.
MG.def({
  id: 'aurora', name: 'Aurora Riders', type: 'Arena', controls: 'Fly + A', dur: 60,
  rows: [['stick', 'Fly your sky-manta'], ['a', 'Wing-dash (short burst)']],
  how: 'Ride glowing sky-mantas under the northern lights! Scoop up the drifting light motes — each one joins the comet tail behind you. Fly through the AURORA GATE to bank your whole tail: a longer tail scores far more (1+2+3+…, so 5 motes = 15). Fly across a rival\'s tail to SNIP it — everything behind the cut scatters back into the sky. Golden shooting stars are worth 3 motes. A = wing-dash.',
  wins: 'Most light banked after 60 seconds.',
  X0: 40, X1: 1240, Y0: 140, Y1: 600, MAXT: 14,
  init(m, S) {
    const st = [[220, 260], [1060, 260], [220, 500], [1060, 500]];
    S.b = [0, 1, 2, 3].map(i => Object.assign(MGH.body(st[i][0], st[i][1], 20), { tail: [], path: [], pts: 0, cd: 0, dash: 0, stun: 0, face: i % 2 ? -1 : 1, flap: Math.random() * 6, snip: 0, plan: R.int(4, 8) }));
    S.motes = []; S.sp = 0; S.fx = []; S.shoot = null; S.shootT = R.range(6, 10);
    S.gate = null; this.newGate(S, 4);
    S.stars = Array.from({ length: 150 }, () => ({ x: Math.random() * 1280, y: 40 + Math.random() * 420, r: Math.random() * 1.6 + 0.3, ph: Math.random() * 6 }));
    for (let k = 0; k < 10; k++) this.spawn(S);
  },
  spawn(S, x, y, gold) {
    S.motes.push({ x: x !== undefined ? x : R.range(this.X0 + 40, this.X1 - 40), y: y !== undefined ? y : R.range(this.Y0 + 30, this.Y1 - 30), ph: Math.random() * 6, vx: R.range(-14, 14), vy: R.range(-10, 10), fresh: 0.5, hue: R.pick([160, 190, 280, 320, 120]), gold });
  },
  newGate(S, life = R.range(7, 10)) {
    const old = S.gate; let x, y;
    for (let n = 0; n < 20; n++) { x = R.range(220, 1060); y = R.range(220, 520); if (!old || Math.hypot(x - old.x, y - old.y) > 380) break; }
    S.gate = { x, y, vx: R.range(-30, 30), vy: R.range(-20, 20), life, t: 0, r: 64 };
  },
  update(m, S, dt) {
    const t = m.t;
    S.sp -= dt; if (S.sp <= 0 && S.motes.length < 16) { this.spawn(S, undefined, undefined, Math.random() < 0.06); S.sp = R.range(0.5, 0.9); }
    S.motes.forEach(o => { o.ph += dt; o.fresh = Math.max(0, o.fresh - dt); o.x += o.vx * dt; o.y += o.vy * dt + Math.sin(o.ph * 1.3) * 6 * dt; if (o.x < this.X0 + 20 || o.x > this.X1 - 20) o.vx *= -1; if (o.y < this.Y0 + 10 || o.y > this.Y1 - 10) o.vy *= -1; o.vx *= 1 - dt * 0.6; o.vy *= 1 - dt * 0.6; });
    // a golden shooting star streaks across now and then — catch it while it falls
    S.shootT -= dt;
    if (S.shootT <= 0 && !S.shoot) { const l = Math.random() < 0.5; S.shoot = { x: l ? -40 : 1320, y: R.range(150, 260), vx: (l ? 1 : -1) * R.range(260, 340), vy: R.range(40, 80), t: 0 }; S.shootT = R.range(9, 14); Sfx.tone(1400, 0.4, 'sine', 0.03, 600); }
    if (S.shoot) { const q = S.shoot; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.x < -80 || q.x > 1360 || q.y > this.Y1) S.shoot = null; }
    // the gate drifts, then fades and moves on
    const G = S.gate; G.t += dt; G.x += G.vx * dt; G.y += G.vy * dt; if (G.x < 200 || G.x > 1080) G.vx *= -1; if (G.y < 200 || G.y > 540) G.vy *= -1;
    if (G.t > G.life) this.newGate(S);
    S.fx.forEach(f => { f.t += dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; }); S.fx = S.fx.filter(f => f.t < (f.life || 1));
    S.b.forEach((b, i) => {
      b.cd -= dt; b.dash -= dt; b.stun -= dt; b.snip -= dt; b.flap += dt * (b.dash > 0 ? 16 : 6);
      if (m.pressed(i, 'a') && b.cd <= 0 && b.stun <= 0) { b.cd = 1.6; b.dash = 0.3; Sfx.whoosh(false); }
      const a = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i);
      MGH.steer(b, a.x, a.y, dt, b.dash > 0 ? 3600 : 1500, (b.dash > 0 ? 560 : 330) - b.tail.length * 6, 2.6);
      MGH.integrate(b, dt, this.X0, this.Y0, this.X1, this.Y1);
      if (Math.abs(b.vx) > 30) b.face = Math.sign(b.vx);
      // breadcrumb path for the tail to follow
      const last = b.path[0]; if (!last || Math.hypot(last.x - b.x, last.y - b.y) > 6) { b.path.unshift({ x: b.x, y: b.y }); if (b.path.length > 260) b.path.length = 260; }
      b.tail.forEach((o, k) => { const p = b.path[Math.min(b.path.length - 1, 4 + k * 4)]; if (p) { o.x += (p.x - o.x) * Math.min(1, dt * 14); o.y += (p.y - o.y) * Math.min(1, dt * 14); } });
      // scoop motes
      S.motes = S.motes.filter(o => { if (o.fresh > 0 || b.tail.length >= this.MAXT || Math.hypot(o.x - b.x, o.y - b.y) > 30) return true;
        const n = o.gold ? 3 : 1; for (let k = 0; k < n && b.tail.length < this.MAXT; k++) b.tail.push({ x: o.x, y: o.y, hue: o.gold ? 48 : o.hue, gold: false });
        Sfx.tone(700 + b.tail.length * 60, 0.08, 'sine', 0.04); return false; });
      if (S.shoot && Math.hypot(S.shoot.x - b.x, S.shoot.y - b.y) < 40) { for (let k = 0; k < 3 && b.tail.length < this.MAXT; k++) b.tail.push({ x: S.shoot.x, y: S.shoot.y, hue: 48, gold: false }); MGH.pop('SHOOTING STAR! +3', b.x, b.y - 50, '#ffe680', 22); Sfx.coin(); S.shoot = null; }
      // bank through the gate
      if (b.tail.length && Math.hypot(G.x - b.x, G.y - b.y) < G.r - 10) {
        const n = b.tail.length, sc = n * (n + 1) / 2; b.pts += sc;
        b.tail.forEach(o => S.fx.push({ k: 'spark', x: o.x, y: o.y, vx: (G.x - o.x) * 2, vy: (G.y - o.y) * 2, t: 0, life: 0.5, hue: o.hue }));
        for (let k = 0; k < 24; k++) { const an = k / 24 * Math.PI * 2; S.fx.push({ k: 'spark', x: G.x, y: G.y, vx: Math.cos(an) * 260, vy: Math.sin(an) * 260, t: 0, life: 0.8, hue: 150 + k * 6 }); }
        S.fx.push({ k: 'ring', x: G.x, y: G.y, t: 0, life: 0.7 });
        MGH.pop(`+${sc}`, G.x, G.y - 80, m.players[i].color, 20 + Math.min(26, n * 2)); Sfx.coin(); Sfx.tone(520, 0.3, 'triangle', 0.05, 1040);
        b.tail = []; this.newGate(S);
      }
    });
    // snipping: a rider's body crossing a rival's tail cuts it there
    S.b.forEach((b, i) => {
      if (b.stun > 0) return;
      S.b.forEach((o, j) => { if (j === i || o.snip > 0) return;
        const k = o.tail.findIndex(q => Math.hypot(q.x - b.x, q.y - b.y) < 18);
        if (k < 0) return;
        const lost = o.tail.splice(k);
        lost.forEach(q => { const an = Math.random() * 7; this.spawn(S, q.x, q.y, false); const mo = S.motes[S.motes.length - 1]; mo.vx = Math.cos(an) * 120; mo.vy = Math.sin(an) * 120; mo.fresh = 0.45; mo.hue = q.hue; });
        o.snip = 0.6; MGH.pop(`SNIP! −${lost.length}`, b.x, b.y - 46, '#ff9ad8', 22); Sfx.tone(1200, 0.06, 'square', 0.04, 300);
        S.fx.push({ k: 'snip', x: b.x, y: b.y, t: 0, life: 0.5 });
      });
    });
    MGH.collide(S.b, 0.5);
  },
  bot(m, S, i) {
    const b = S.b[i], v = m.vin[i], G = S.gate; v.a = false;
    let tx, ty;
    const bank = b.tail.length >= b.plan || (b.tail.length > 0 && (m.t > 56 || G.life - G.t < 2.5 && Math.hypot(G.x - b.x, G.y - b.y) < 300));
    if (bank) { tx = G.x; ty = G.y; }
    else {
      // a juicy rival tail close by? swoop across it
      let best = null, bd = 1e9;
      b.hunt = (b.hunt || 0) - 1 / 60; if (b.hunt < -1.5) b.hunt = Math.random() < 0.3 ? 1.2 : 0;
      if (b.hunt > 0) S.b.forEach((o, j) => { if (j === i || o.tail.length < 4) return; const q = o.tail[Math.floor(o.tail.length / 2)]; const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < 170 && d < bd) { bd = d; best = q; } });
      if (best) { tx = best.x; ty = best.y; }
      else { if (S.shoot && Math.hypot(S.shoot.x - b.x, S.shoot.y - b.y) < 360) { tx = S.shoot.x + S.shoot.vx * 0.4; ty = S.shoot.y + S.shoot.vy * 0.4; }
        else { const o = S.motes.filter(q => q.fresh <= 0).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]; if (o) { tx = o.x; ty = o.y; } else { tx = G.x; ty = G.y; } } }
    }
    MGH.aim(m, i, tx, ty, b, 8);
    if (b.cd <= 0 && Math.random() < 0.02 && Math.hypot(tx - b.x, ty - b.y) > 160) v.a = true;
    if (!b.tail.length) b.plan = R.int(3, 9);
  },
  score(m, S) { return S.b.map(b => b.pts); },
  fmt(s) { return `${s} light`; },
  hud(m, S, i) { return `✨ ${S.b[i].pts}` + (S.b[i].tail.length ? `  ☄️${S.b[i].tail.length}` : ''); },
  // ---------------------------------------------------------------- art
  sky() { return GX.bake('aurora-sky', (g) => {
    const sk = g.createLinearGradient(0, 40, 0, 600); sk.addColorStop(0, '#02030f'); sk.addColorStop(0.45, '#0a1438'); sk.addColorStop(0.8, '#1a2a5a'); sk.addColorStop(1, '#2a3a6a'); g.fillStyle = sk; g.fillRect(0, 40, 1280, 580);
    // milky way haze
    g.save(); g.translate(640, 250); g.rotate(-0.35); for (let k = 0; k < 600; k++) { const x = (Math.random() - 0.5) * 1700, y = (Math.random() + Math.random() + Math.random() - 1.5) * 70; g.fillStyle = `rgba(${200 + Math.random() * 55},${200 + Math.random() * 55},255,${Math.random() * 0.35})`; g.fillRect(x, y, 1.4, 1.4); } g.restore();
    // the moon
    const mx = 1090, my = 120; const mg = g.createRadialGradient(mx, my, 10, mx, my, 160); mg.addColorStop(0, 'rgba(220,230,255,0.35)'); mg.addColorStop(1, 'rgba(220,230,255,0)'); g.fillStyle = mg; g.beginPath(); g.arc(mx, my, 160, 0, 7); g.fill();
    g.fillStyle = '#f4f2e6'; g.beginPath(); g.arc(mx, my, 38, 0, 7); g.fill(); g.fillStyle = 'rgba(180,180,170,0.45)'; [[-12, -8, 8], [10, 6, 11], [-4, 16, 6], [14, -16, 5]].forEach(([x, y, r]) => { g.beginPath(); g.arc(mx + x, my + y, r, 0, 7); g.fill(); });
    // mountains: far (bluish) and near (dark), snow caps
    const ridge = (base, amp, col, seed, snow) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 620); const pts = []; for (let x = 0; x <= 1280; x += 20) { const y = base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.abs(Math.sin(x * 0.013 + seed * 2)) * amp * 0.35; pts.push([x, y]); g.lineTo(x, y); } g.lineTo(1280, 620); g.fill();
      if (snow) { g.fillStyle = 'rgba(230,240,255,0.55)'; pts.forEach(([x, y], k) => { if (y < base - amp * 0.75 && k % 2 === 0) { g.beginPath(); g.moveTo(x - 14, y + 16); g.lineTo(x, y); g.lineTo(x + 14, y + 16); g.lineTo(x + 4, y + 11); g.lineTo(x - 5, y + 15); g.fill(); } }); } };
    ridge(560, 170, '#1e2a52', 1.3, true); ridge(590, 110, '#121a36', 4.1, true); ridge(612, 50, '#0a0f22', 7.7, false);
    // pine silhouettes on the shore
    g.fillStyle = '#050812'; for (let x = 0; x < 1280; x += 9) { const h = 12 + ((x * 37) % 23); g.beginPath(); g.moveTo(x - 5, 616); g.lineTo(x, 616 - h); g.lineTo(x + 5, 616); g.fill(); }
    // the sea
    const se = g.createLinearGradient(0, 614, 0, 720); se.addColorStop(0, '#16224a'); se.addColorStop(1, '#03060f'); g.fillStyle = se; g.fillRect(0, 614, 1280, 106);
  }); },
  aurora(g, t) {
    g.save(); g.globalCompositeOperation = 'lighter';
    const bands = [[150, 120, 140, 0.0], [300, 190, 95, 1.7], [280, 110, 165, 3.1]];
    bands.forEach(([hue, y0, amp, ph], n) => {
      for (let x = -20; x < 1300; x += 14) {
        const y = y0 + Math.sin(x * 0.004 + t * 0.25 + ph) * 40 + Math.sin(x * 0.011 - t * 0.4 + ph) * 16;
        const h = amp * (0.6 + 0.4 * Math.sin(x * 0.007 + t * 0.6 + ph * 2));
        const a = 0.05 + 0.04 * Math.sin(x * 0.02 + t * 1.2 + n);
        const gr = g.createLinearGradient(0, y - h, 0, y + 20); gr.addColorStop(0, `hsla(${hue + 40},90%,70%,0)`); gr.addColorStop(0.7, `hsla(${hue},95%,60%,${a})`); gr.addColorStop(1, `hsla(${hue - 20},100%,70%,${a * 1.6})`);
        g.fillStyle = gr; g.fillRect(x, y - h, 14, h + 20);
      }
    });
    g.restore();
  },
  sea(g, S, t) {
    // reflections: moonpath + aurora shimmer, cut into wave strips
    g.save(); g.beginPath(); g.rect(0, 616, 1280, 104); g.clip();
    for (let y = 618; y < 720; y += 5) { const k = (y - 616) / 104, w = 24 + k * 90;
      g.fillStyle = `rgba(240,240,220,${0.35 * (1 - k)})`; g.fillRect(1090 - w / 2 + Math.sin(y * 0.5 + t * 2) * 8 * (1 + k * 3), y, w, 2);
      g.fillStyle = `hsla(${150 + Math.sin(y + t) * 40},90%,60%,${0.12 * (1 - k)})`; for (let x = (y * 7) % 60; x < 1280; x += 60) g.fillRect(x + Math.sin(y * 0.3 + t * 1.5 + x) * 10, y, 30, 1.5); }
    S.b.forEach((b, i) => { const ry = 616 + (616 - b.y) * -0.18 + 10; g.globalAlpha = 0.18; g.fillStyle = MG.ctx ? '#fff' : '#fff'; g.beginPath(); g.ellipse(b.x, Math.min(712, ry), 22, 4, 0, 0, 7); g.fill(); g.globalAlpha = 1; });
    g.restore();
  },
  mote(g, x, y, r, hue, t, gold) {
    const c = gold ? '255,220,120' : null;
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 3.2); gr.addColorStop(0, gold ? 'rgba(255,240,180,0.9)' : `hsla(${hue},100%,80%,0.9)`); gr.addColorStop(0.35, gold ? 'rgba(255,200,80,0.35)' : `hsla(${hue},100%,60%,0.35)`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 3.2, 0, 7); g.fill();
    g.fillStyle = gold ? '#fff6d0' : `hsl(${hue},100%,92%)`; g.beginPath(); g.arc(x, y, r * 0.7, 0, 7); g.fill();
    if (gold || c) { g.strokeStyle = 'rgba(255,240,200,0.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - r * 2, y); g.lineTo(x + r * 2, y); g.moveTo(x, y - r * 2); g.lineTo(x, y + r * 2); g.stroke(); }
  },
  manta(g, m, S, b, i, t) {
    const p = m.players[i], col = p.color, f = b.face, fl = Math.sin(b.flap), tilt = Math.max(-0.35, Math.min(0.35, b.vy / 900));
    g.save(); g.translate(b.x, b.y + Math.sin(t * 2 + i) * 3); g.rotate(tilt * f);
    // glow under the wings
    MGH.glow(g, 0, 8, 64, `rgba(150,220,255,${b.dash > 0 ? 0.45 : 0.22})`);
    g.scale(f, 1);
    // tail whip
    g.strokeStyle = Char.shade(col, -0.3); g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-30, 10); g.quadraticCurveTo(-56, 12 + Math.sin(t * 6) * 8, -78, 6 + Math.sin(t * 6 + 1) * 10); g.stroke();
    // wings: translucent, with glowing rim and spots
    const wing = (dir) => { const tip = -22 * dir - fl * 16 * dir; g.beginPath(); g.moveTo(-26, 8); g.quadraticCurveTo(-6, tip, 26, tip * 0.5 + 8 * dir); g.quadraticCurveTo(30, 10, 20, 12); g.closePath(); };
    const wg = g.createLinearGradient(0, -40, 0, 40); wg.addColorStop(0, Char.shade(col, 0.35)); wg.addColorStop(1, Char.shade(col, -0.35));
    g.fillStyle = wg; g.globalAlpha = 0.92; wing(1); g.fill(); g.strokeStyle = 'rgba(200,250,255,0.85)'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
    // body
    const bg = g.createLinearGradient(0, -6, 0, 24); bg.addColorStop(0, Char.shade(col, 0.15)); bg.addColorStop(1, Char.shade(col, -0.45)); g.fillStyle = bg; g.beginPath(); g.ellipse(2, 12, 34, 11, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(200,250,255,0.9)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(-14 + k * 9, 8 + Math.sin(k) * 2, 1.8, 0, 7); g.fill(); }
    g.fillStyle = '#04060c'; g.beginPath(); g.arc(30, 10, 2.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(30.8, 9.2, 0.9, 0, 7); g.fill();
    g.restore();
    // the rider, sitting astride
    Char.draw(g, b.x - f * 2, b.y - 8 + Math.sin(t * 2 + i) * 3, 17, p.el.id, col, { mood: MGH.persona(b.snip > 0 ? 'shock' : b.dash > 0 ? 'determined' : 'happy', p.el.id), seed: i * 1.7, noShadow: true, noIdle: true, face: f, look: { x: f, y: 0 },
      hands: { n: { x: -0.9, y: 0.4, d: 150, o: true, m: true }, f: { x: -0.6, y: 0.5, d: 150, o: true, m: false } }, feet: [{ x: -0.2, lift: 0, tip: 0.2 }, { x: 0.3, lift: 0, tip: 0.2 }] });
    // front wing on top of the rider's legs
    g.save(); g.translate(b.x, b.y + Math.sin(t * 2 + i) * 3); g.rotate(tilt * f); g.scale(f, 1);
    g.fillStyle = wg; g.globalAlpha = 0.85; g.beginPath(); const tip2 = 26 + fl * 18; g.moveTo(-24, 12); g.quadraticCurveTo(-4, tip2, 24, tip2 * 0.5 + 6); g.quadraticCurveTo(28, 14, 18, 14); g.closePath(); g.fill(); g.strokeStyle = 'rgba(200,250,255,0.8)'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
    g.restore();
  },
  draw(m, S, g) {
    const t = m.t;
    GX.blit(g, this.sky());
    // twinkling stars
    S.stars.forEach(s => { g.fillStyle = `rgba(255,255,255,${0.35 + 0.55 * Math.abs(Math.sin(t * 1.3 + s.ph))})`; g.fillRect(s.x, s.y, s.r, s.r); });
    this.aurora(g, t);
    this.sea(g, S, t);
    // the shooting star
    if (S.shoot) { const q = S.shoot, n = Math.hypot(q.vx, q.vy); const gr = g.createLinearGradient(q.x, q.y, q.x - q.vx / n * 160, q.y - q.vy / n * 160); gr.addColorStop(0, 'rgba(255,240,180,0.9)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.strokeStyle = gr; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx / n * 160, q.y - q.vy / n * 160); g.stroke(); this.mote(g, q.x, q.y, 7, 48, t, true); }
    // the aurora gate: a ring of living light
    { const G = S.gate, fade = Math.min(1, G.t / 0.6, (G.life - G.t) / 0.8), r = G.r + Math.sin(t * 3) * 3;
      g.save(); g.globalAlpha = Math.max(0, fade); g.globalCompositeOperation = 'lighter';
      MGH.glow(g, G.x, G.y, r * 1.8, 'rgba(120,255,200,0.18)');
      for (let k = 0; k < 3; k++) { g.strokeStyle = `hsla(${150 + k * 60 + Math.sin(t) * 20},100%,${65 + k * 8}%,${0.75 - k * 0.2})`; g.lineWidth = 6 - k * 1.5; g.beginPath(); g.ellipse(G.x, G.y, r - k * 5, r * 1.1 - k * 5, Math.sin(t * 0.7) * 0.2, 0, 7); g.stroke(); }
      for (let k = 0; k < 14; k++) { const an = t * 1.4 + k / 14 * Math.PI * 2; g.fillStyle = `hsla(${150 + k * 12},100%,80%,0.9)`; g.beginPath(); g.arc(G.x + Math.cos(an) * r, G.y + Math.sin(an) * r * 1.1, 2.6, 0, 7); g.fill(); }
      g.restore();
      if (fade > 0.3) { MGH.text(g, 'GATE', G.x, G.y + 5, 14, `rgba(200,255,230,${0.7 * fade})`, 'center', 'bold'); const left = G.life - G.t; if (left < 2.5) MGH.text(g, '…moving', G.x, G.y + r + 26, 12, 'rgba(200,255,230,0.7)', 'center', 'bold'); } }
    // drifting motes
    S.motes.forEach(o => { g.globalAlpha = o.fresh > 0 ? 0.5 : 1; this.mote(g, o.x, o.y, o.gold ? 7.5 : 6 + Math.sin(o.ph * 3) * 0.8, o.hue, t, o.gold); }); g.globalAlpha = 1;
    // comet tails (a soft ribbon through the motes)
    S.b.forEach((b, i) => { if (!b.tail.length) return; const col = m.players[i].color;
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = col; g.globalAlpha = 0.25; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(b.x, b.y + 10); b.tail.forEach(o => g.lineTo(o.x, o.y)); g.stroke(); g.restore();
      b.tail.forEach((o, k) => this.mote(g, o.x, o.y, 6 - k * 0.15, o.hue, t, o.gold)); });
    // riders
    S.b.slice().map((b, i) => [b, i]).sort((p, q) => p[0].y - q[0].y).forEach(([b, i]) => { g.save(); g.translate(b.x, b.y); g.scale(1.25, 1.25); g.translate(-b.x, -b.y); this.manta(g, m, S, b, i, t); g.restore(); MGH.text(g, m.players[i].name, b.x, b.y - 54, 12, m.players[i].color, 'center', 'bold'); });
    // effects
    S.fx.forEach(f => { const k = f.t / (f.life || 1);
      if (f.k === 'spark') { g.fillStyle = `hsla(${f.hue},100%,75%,${1 - k})`; g.beginPath(); g.arc(f.x, f.y, 3 * (1 - k) + 1, 0, 7); g.fill(); }
      else if (f.k === 'ring') { g.strokeStyle = `rgba(180,255,220,${1 - k})`; g.lineWidth = 4; g.beginPath(); g.arc(f.x, f.y, 60 + k * 120, 0, 7); g.stroke(); }
      else if (f.k === 'snip') { g.strokeStyle = `rgba(255,170,220,${1 - k})`; g.lineWidth = 3; for (let a = 0; a < 4; a++) { const an = a * Math.PI / 2 + 0.6; g.beginPath(); g.moveTo(f.x + Math.cos(an) * 8, f.y + Math.sin(an) * 8); g.lineTo(f.x + Math.cos(an) * (14 + k * 26), f.y + Math.sin(an) * (14 + k * 26)); g.stroke(); } } });
    // scoreboard
    S.b.forEach((b, i) => { const x = 170 + i * 314, p = m.players[i]; g.fillStyle = 'rgba(4,8,24,0.6)'; MGH.rr(g, x - 90, 48, 180, 34, 12); g.fill(); g.strokeStyle = p.color; g.lineWidth = 2; g.stroke();
      MGH.text(g, `${p.name}  ✨${b.pts}${b.tail.length ? '  ☄️' + b.tail.length : ''}`, x, 71, 15, '#fff', 'center', 'bold'); });
    MGH.text(g, `⏱ ${Math.max(0, Math.ceil(60 - t))}`, 640, 112, 20, 'rgba(220,240,255,0.85)', 'center', 'bold');
  },
});
