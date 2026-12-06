'use strict';
// Moot minigames 1-10

// 2 ---------------------------------------------------------------- Ankar's Gaze
MG.def({
  id: 'gaze', name: "Ankar's Gaze", type: 'Timing', controls: '1 button', dur: 40, mouseA: true,
  how: "Hold to run toward the finish. The Ankar's eye opens at random moments — if you are moving when it opens, you are thrown back to the start. Release to freeze.",
  wins: 'First to the finish, else furthest along.',
  init(m, S) { S.pos = [0, 0, 0, 0]; S.fin = [0, 0, 0, 0]; S.eye = 'closed'; S.et = R.range(1.5, 3); S.react = [0, 0, 0, 0]; S.resume = [0, 0, 0, 0]; S.flash = [0, 0, 0, 0]; S.haha = 0; S.zzz = 0; },
  update(m, S, dt) {
    S.et -= dt;
    if (S.et <= 0) {
      // mild tricks: the warning twitch is sometimes a bit shorter or longer, and now and then the eye
      // only twitches and dozes off again. It never opens without a twitch first.
      // tricks: a FEINT (the eye cracks half open, then shuts with a chuckle — no danger, but everyone who froze lost time),
      // a doze-off twitch, and a QUICK RE-OPEN right after it closes (a short twitch, then open again)
      if (S.eye === 'closed') { const r = Math.random(); S.eye = 'tell'; S.et = S.quick ? 0.4 : r < 0.25 ? 0.36 : r < 0.5 ? 0.75 : 0.5; S.quick = false; const f = m.t > 3 ? Math.random() : 1; S.fake = f < 0.16 ? 'doze' : f < 0.4 ? 'feint' : null; }
      else if (S.eye === 'tell' && S.fake === 'doze') { S.eye = 'closed'; S.et = R.range(0.7, 1.6); S.zzz = 1.4; }
      else if (S.eye === 'tell' && S.fake === 'feint') { S.eye = 'feint'; S.et = R.range(0.55, 0.9); Sfx.tone(210, 0.18, 'triangle', 0.05); }
      else if (S.eye === 'feint') { S.eye = 'closed'; S.et = R.range(0.6, 1.4); S.haha = 1.2; Sfx.tone(320, 0.08, 'square', 0.04); Sfx.tone(260, 0.08, 'square', 0.04, 0, 0.1); }
      else if (S.eye === 'tell') { S.eye = 'open'; S.et = R.range(1, 2.2); S.grace = 0.1; Sfx.tone(160, 0.3, 'sawtooth', 0.05); }
      else { S.eye = 'closed'; S.quick = m.t > 6 && Math.random() < 0.22; S.et = S.quick ? R.range(0.35, 0.6) : R.range(0.8, 3.2); }
    }
    if (S.grace > 0) S.grace -= dt;
    if (S.zzz > 0) S.zzz -= dt;
    if (S.haha > 0) S.haha -= dt;
    for (let i = 0; i < 4; i++) {
      if (S.fin[i]) continue;
      const run = m.held(i, 'a');
      if (run) {
        if (S.eye === 'open' && S.grace <= 0) { MGH.burst(100 + S.pos[i], 226 + i * 120, ['#ff4d6d', '#b46bff'], 22, { speed: 300 }); MGH.shake(6); S.pos[i] = 0; S.flash[i] = 0.6; if (!m.bot(i)) Sfx.bad(); }
        else S.pos[i] += 95 * dt;
      }
      if (S.pos[i] >= 1000) { S.fin[i] = m.t; }
      if (S.flash[i] > 0) S.flash[i] -= dt;
    }
    if (S.fin.every(f => f) || S.fin.some(f => f) && m.t > 0) {
      if (S.fin.some(f => f)) m.finish(this.score(m, S));
    }
  },
  bot(m, S, i, dt) {
    const v = m.vin[i];
    if (S.eye === 'closed') { S.react[i] = R.range(0.12, 0.48); if (S.resume[i] > 0) S.resume[i] -= dt; else v.a = true; }
    else { S.resume[i] = R.range(0.1, 0.5); S.react[i] -= dt; if (S.react[i] <= 0) v.a = false; }
    if (S.eye === 'open') v.a = false;
  },
  score(m, S) { return S.pos.map((p, i) => S.fin[i] ? 5000 - S.fin[i] : p); },
  fmt(s) { return s >= 1000 ? 'Finished!' : Math.round(s / 10) + '%'; },
  hud(m, S, i) { return Math.min(100, Math.round(S.pos[i] / 10)) + '%'; },
  bake() {
    return GX.bake('gaze2', g => {
      // a vast underground hall: dark stone, pillars fading into the gloom, an abyss under the causeways
      g.fillStyle = MGH.grad(g, 0, 720, ['#120a20', '#1e1030', '#0a0612']); g.fillRect(0, 0, 1280, 720);
      for (let k = 0; k < 9; k++) { const x = 40 + k * 130, w = 54; g.fillStyle = MGH.grad(g, 0, 720, ['#2a1c3a', '#160e24']); g.fillRect(x, 0, w, 720); g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(x + 6, 0, 6, 720); for (let y = 30; y < 720; y += 46) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y, w, 3); } }
      const ab = g.createLinearGradient(0, 220, 0, 720); ab.addColorStop(0, 'rgba(10,4,20,0.2)'); ab.addColorStop(1, 'rgba(0,0,0,0.85)'); g.fillStyle = ab; g.fillRect(0, 220, 1280, 500);
      // runes carved up the walls
      g.font = 'bold 20px serif'; g.fillStyle = 'rgba(170,110,255,0.18)'; for (let k = 0; k < 40; k++) g.fillText('ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾ'[k % 10], (k * 151) % 1100 + 40, 40 + (k * 83) % 180);
      // causeways: stone bridges over the abyss
      for (let i = 0; i < 4; i++) { const y = 260 + i * 115;
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(96, y + 22, 1012, 40);
        g.fillStyle = MGH.grad(g, y - 10, y + 22, ['#8a7a6a', '#4a3e34']); g.fillRect(96, y - 10, 1012, 32);
        for (let x = 96; x < 1108; x += 46) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.strokeRect(x, y - 10, 46, 16); g.strokeRect(x + 23, y + 6, 46, 16); }
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(96, y - 10, 1012, 3);
        for (const q of [0.25, 0.5, 0.75]) { const x = 100 + q * 1000; g.fillStyle = 'rgba(170,110,255,0.35)'; g.beginPath(); g.arc(x, y - 2, 7, 0, 7); g.fill(); }
        // support arches into the dark
        for (let x = 150; x < 1100; x += 240) { g.fillStyle = '#2a2028'; g.beginPath(); g.moveTo(x - 30, y + 22); g.quadraticCurveTo(x, y + 60, x + 30, y + 22); g.lineTo(x + 18, y + 80); g.lineTo(x - 18, y + 80); g.fill(); }
      }
    });
  },
  draw(m, S, g) {
    GX.blit(g, this.bake());
    const open = S.eye === 'open' ? 1 : S.eye === 'feint' ? 0.5 + 0.08 * Math.sin(m.t * 20) : S.eye === 'tell' ? 0.18 + 0.12 * Math.abs(Math.sin(m.t * 38)) : 0, t = m.t, hx = 1132, hy = 150 + Math.sin(t * 1.2) * 3;
    const shake = S.eye === 'tell' ? Math.sin(t * 70) * 2.5 : 0, hot = S.eye === 'open';
    // braziers along the hall
    for (const x of [60, 620]) { g.fillStyle = '#3a2a2a'; g.fillRect(x - 10, 196, 20, 30); g.fillStyle = '#5a4030'; MGH.rr(g, x - 18, 186, 36, 12, 4); g.fill(); MGH.glow(g, x, 176, 90, hot ? 'rgba(255,60,80,0.35)' : 'rgba(255,150,70,0.4)'); MGH.flame(g, x, 186, 0.55, t, x); }
    // the gaze: a sweeping red cone across every causeway
    if (hot) { const sw = Math.sin(t * 2.2) * 40; g.save(); g.globalCompositeOperation = 'lighter'; const cg = g.createLinearGradient(hx, hy, 300, 500); cg.addColorStop(0, 'rgba(255,40,70,0.38)'); cg.addColorStop(1, 'rgba(255,40,70,0.05)'); g.fillStyle = cg;
      g.beginPath(); g.moveTo(hx - 30, hy + 6); g.lineTo(60, 160 + sw); g.lineTo(60, 720); g.lineTo(900, 720); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,120,140,0.4)'; g.lineWidth = 3; const sy = 240 + ((t * 300) % 420); g.beginPath(); g.moveTo(90, sy); g.lineTo(1110, sy); g.stroke(); g.restore(); }
    // ---- the Ankar: a colossal stone idol-head set into the far wall, with one great eye
    g.save(); g.translate(hx + shake, hy);
    MGH.glow(g, 0, 0, 220, hot ? 'rgba(255,30,70,0.5)' : S.eye === 'tell' ? 'rgba(200,80,255,0.45)' : 'rgba(120,70,200,0.3)');
    // horns
    for (const s of [-1, 1]) { g.fillStyle = '#3a3040'; g.beginPath(); g.moveTo(s * 70, -70); g.quadraticCurveTo(s * 150, -140, s * 120, -200); g.quadraticCurveTo(s * 110, -130, s * 40, -90); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(s * (78 + k * 14), -80 - k * 26); g.lineTo(s * (96 + k * 10), -88 - k * 26); g.stroke(); } }
    // head mass
    const hg = g.createRadialGradient(-30, -40, 10, 0, 0, 150); hg.addColorStop(0, '#6a5a6a'); hg.addColorStop(0.6, '#3a2e40'); hg.addColorStop(1, '#1a1220'); g.fillStyle = hg;
    g.beginPath(); g.moveTo(-120, -40); g.quadraticCurveTo(-110, -120, 0, -125); g.quadraticCurveTo(110, -120, 120, -40); g.quadraticCurveTo(128, 60, 70, 110); g.quadraticCurveTo(0, 140, -70, 110); g.quadraticCurveTo(-128, 60, -120, -40); g.fill();
    // cracks + glowing runes
    const rc = hot ? 'rgba(255,70,90,0.95)' : S.eye === 'tell' ? 'rgba(220,120,255,0.9)' : 'rgba(150,90,230,0.6)';
    g.strokeStyle = rc; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-90, -70); g.lineTo(-70, -50); g.lineTo(-78, -20); g.moveTo(80, -80); g.lineTo(64, -56); g.lineTo(76, -30); g.moveTo(-40, 80); g.lineTo(-30, 100); g.moveTo(30, 84); g.lineTo(44, 104); g.stroke();
    g.font = 'bold 18px serif'; g.fillStyle = rc; g.textAlign = 'center'; ['ᚨ', 'ᛟ', 'ᚦ'].forEach((r, k) => g.fillText(r, -50 + k * 50, -88)); g.textAlign = 'left';
    // brow ridge
    g.fillStyle = '#2a2030'; g.beginPath(); g.moveTo(-96, -40); g.quadraticCurveTo(0, -78, 96, -40); g.quadraticCurveTo(0, -52, -96, -30); g.fill();
    // jaw + fangs
    g.fillStyle = '#1a1220'; g.beginPath(); g.moveTo(-60, 70); g.quadraticCurveTo(0, 96 + (hot ? 10 : 0), 60, 70); g.quadraticCurveTo(0, 84, -60, 70); g.fill();
    g.fillStyle = '#d8ccc0'; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 22 - 6, 76 + Math.abs(k) * -3); g.lineTo(k * 22, 92 + (hot ? 8 : 0) - Math.abs(k) * 3); g.lineTo(k * 22 + 6, 76 - Math.abs(k) * 3); g.fill(); }
    // the eye socket
    g.fillStyle = '#0a0410'; g.beginPath(); g.ellipse(0, 0, 76, 46, 0, 0, 7); g.fill();
    if (open > 0) { g.save(); g.beginPath(); g.ellipse(0, 0, 70, 42 * open, 0, 0, 7); g.clip();
      const sc = g.createRadialGradient(0, 0, 4, 0, 0, 70); sc.addColorStop(0, '#fff4d8'); sc.addColorStop(1, hot ? '#e8a090' : '#c8b0e8'); g.fillStyle = sc; g.fillRect(-72, -46, 144, 92);
      g.strokeStyle = hot ? 'rgba(200,20,40,0.6)' : 'rgba(140,60,200,0.4)'; g.lineWidth = 1.5; for (let k = 0; k < 8; k++) { const a = k * 0.8; g.beginPath(); g.moveTo(Math.cos(a) * 68, Math.sin(a) * 40); g.quadraticCurveTo(Math.cos(a + 0.3) * 50, Math.sin(a + 0.3) * 30, Math.cos(a) * 34, Math.sin(a) * 20); g.stroke(); }
      const px = -14 + Math.sin(t * 1.7) * 18, ir = g.createRadialGradient(px, 0, 2, px, 0, 30); ir.addColorStop(0, hot ? '#ffdd60' : '#e0b0ff'); ir.addColorStop(0.5, hot ? '#ff2a3a' : '#8a3ad0'); ir.addColorStop(1, hot ? '#6a0010' : '#3a1060'); g.fillStyle = ir; g.beginPath(); g.arc(px, 0, 30, 0, 7); g.fill();
      g.fillStyle = '#0a0004'; g.beginPath(); g.ellipse(px, 0, hot ? 5 : 8, 26, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(px - 12, -12, 5, 0, 7); g.fill();
      g.restore(); }
    // stone eyelids (close over the eye; shudder during the twitch)
    g.fillStyle = '#4a3e50'; g.beginPath(); g.ellipse(0, 0, 76, 46, 0, Math.PI, 0); g.lineTo(76, 0); g.ellipse(0, 0, 70, 42 * open, 0, 0, Math.PI, true); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(0, 0, 76, 46, 0, 0, Math.PI); g.lineTo(-76, 0); g.ellipse(0, 0, 70, 42 * open, 0, Math.PI, 0, true); g.closePath(); g.fill();
    g.strokeStyle = '#1a1220'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 70, Math.max(1, 42 * open), 0, 0, 7); g.stroke();
    if (open < 0.05) { g.strokeStyle = rc; g.lineWidth = 2; g.beginPath(); g.moveTo(-64, 0); g.lineTo(64, 0); g.stroke(); }
    if (S.zzz > 0) { g.globalAlpha = Math.min(1, S.zzz); MGH.text(g, 'z z z', 80, -70 - (1.4 - S.zzz) * 30, 28, '#d8c8ff', 'center', 'bold'); g.globalAlpha = 1; }
    if (S.haha > 0) { g.globalAlpha = Math.min(1, S.haha); MGH.text(g, 'heh heh…', -150, -60 - (1.2 - S.haha) * 30, 26, '#e0b0ff', 'center', 'bold'); g.globalAlpha = 1; }
    g.restore();
    // dust shaken loose when it stirs
    if (S.eye === 'tell') for (let k = 0; k < 10; k++) { const q = (t * 1.6 + k * 0.1) % 1; g.fillStyle = `rgba(200,180,160,${0.6 * (1 - q)})`; g.fillRect(hx - 100 + k * 22, hy - 120 + q * 260, 3, 3); }
    // ---- runners
    for (let i = 0; i < 4; i++) {
      const y = 260 + i * 115, p = m.players[i];
      g.fillStyle = p.color; g.globalAlpha = 0.45; g.fillRect(96, y - 10, Math.min(1012, S.pos[i]), 4); g.globalAlpha = 1;
      // goal arch at the end
      g.fillStyle = '#5a4a3a'; g.fillRect(1094, y - 76, 8, 70); g.fillStyle = '#ffd34d'; MGH.glow(g, 1098, y - 80, 26, 'rgba(255,210,90,0.5)'); g.beginPath(); g.arc(1098, y - 80, 7, 0, 7); g.fill();
      const x = 100 + S.pos[i], run = m.held(i, 'a') && !S.fin[i], frozen = hot && !run && !S.fin[i];
      const mood = S.fin[i] ? 'cheer' : S.flash[i] > 0 ? 'hurt' : (hot ? 'scared' : S.eye === 'tell' ? 'nervous' : run ? 'determined' : 'happy');
      if (run && Math.random() < 0.3) MGH.burst(Math.min(x, 1100) - 16, y - 12, 'rgba(220,200,170,0.7)', 2, { speed: 60, life: 0.35 });
      if (S.flash[i] > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,40,80,${S.flash[i] * 0.6})`; g.fillRect(96, y - 60, 1012, 70); g.restore(); }
      MGH.av(g, m, i, Math.min(x, 1100), y - 26, 22, mood, { walk: run ? 1 : 0, look: { x: 1, y: 0 }, hands: frozen ? { n: { x: -0.4, y: -0.2, d: 180, o: false, m: false }, f: { x: 0.4, y: -0.2, d: 0, o: false, m: false } } : undefined });
      MGH.text(g, p.name, 90, y + 12, 18, p.color, 'right', 'bold');
    }
    MGH.label(g, hot ? '👁️ THE EYE IS OPEN — FREEZE!' : S.eye === 'feint' ? '…is it opening?' : (S.eye === 'tell' ? 'The stone eyelid trembles…' : 'Hold to run'), 560, 120, 30, hot ? '#ff6d8d' : '#eee');
  },
});

// 3 ---------------------------------------------------------------- Lightning Rod
MG.def({
  id: 'lightning', name: 'Lightning Rod', type: 'Reaction', controls: '1 button', mouseA: true,
  how: 'Five rounds. After a hidden 1 to 5 second wait a bolt strikes. The first press scores a point. An early press loses one.',
  wins: 'Most points.',
  init(m, S) { S.pts = [0, 0, 0, 0]; S.round = 0; this.newRound(S); },
  newRound(S) { S.round++; S.wait = R.range(1, 5); S.bolt = false; S.bt = 0; S.lock = [false, false, false, false]; S.winner = -1; S.pause = 0; S.botT = [0, 1, 2, 3].map(() => R.range(0.2, 0.5)); S.botEarly = [0, 1, 2, 3].map(() => Math.random() < 0.06 ? R.range(0.3, S.wait) : -1); },
  boltPath() { const pts = [[640 + R.range(-200, 200), 40]]; let x = pts[0][0]; for (let y = 80; y <= 300; y += R.range(25, 45)) { x += R.range(-50, 50) + (640 - x) * 0.25; pts.push([x, y]); } pts.push([640, 318]); return pts; },
  update(m, S, dt) {
    if (S.pause > 0) { S.pause -= dt; if (S.pause <= 0) { if (S.round >= 5) m.finish(S.pts.slice()); else this.newRound(S); } return; }
    if (!S.bolt) { S.wait -= dt; if (S.wait <= 0) { S.bolt = true; S.bt = 0; Sfx.bigThunder(); S.path = this.boltPath(); MGH.shake(16); MGH.burst(620, 450, ['#ffe680', '#fff', '#9fd8ff'], 50, { speed: 600, kind: 'spark', size: 4 }); } }
    else S.bt += dt;
    for (let i = 0; i < 4; i++) {
      if (S.lock[i] || !m.pressed(i, 'a')) continue;
      if (!S.bolt) { S.pts[i]--; S.lock[i] = true; if (!m.bot(i)) Sfx.bad(); }
      else if (S.winner < 0) { S.winner = i; S.pts[i]++; S.pause = 1.4; S.react = S.bt; Sfx.tone(1200, 0.2, 'square', 0.05); Sfx.tone(1600, 0.25, 'triangle', 0.05, 0, 0.08); MGH.burst(190 + i * 300, 560, ['#ffe680', '#fff', m.players[i].color], 30, { speed: 300, kind: 'spark', size: 3 }); }
    }
    if (S.bolt && S.bt > 2 && S.winner < 0) S.pause = 1;
  },
  bot(m, S, i, dt) {
    const v = m.vin[i]; v.a = false;
    if (S.pause > 0 || S.lock[i]) return;
    if (!S.bolt && S.botEarly[i] > 0) { S.botEarly[i] -= dt; if (S.botEarly[i] <= 0) v.a = true; }
    if (S.bolt && S.bt >= S.botT[i]) v.a = !m.prev[i].a;
  },
  score(m, S) { return S.pts.slice(); },
  hud(m, S, i) { return S.pts[i]; },
  draw(m, S, g) {
    MGH.scene(g, 'storm', m.t);
    const flash = S.bolt && S.bt < 0.18, pre = !S.bolt && S.wait < 0.6;
    if (pre) { g.fillStyle = `rgba(200,210,255,${0.06 * Math.abs(Math.sin(m.t * 30))})`; g.fillRect(0, 0, 1280, 720); }
    // tower with the rod
    g.fillStyle = '#1a1e33'; g.beginPath(); g.moveTo(560, 720); g.lineTo(600, 360); g.lineTo(680, 360); g.lineTo(720, 720); g.fill();
    g.fillStyle = '#262b48'; for (let y = 400; y < 720; y += 40) g.fillRect(590 + (720 - y) * 0.02, y, 100 + (y - 360) * 0.2, 4);
    g.strokeStyle = '#c9d2ff'; g.lineWidth = 6; g.beginPath(); g.moveTo(640, 360); g.lineTo(640, 318); g.stroke();
    g.fillStyle = '#ffe680'; g.beginPath(); g.arc(640, 314, 7, 0, 7); g.fill();
    if (S.bolt && S.bt < 0.9 && S.path) {
      const a = 1 - S.bt / 0.9;
      MGH.glow(g, 640, 300, 260 * a + 40, `rgba(180,200,255,${0.6 * a})`);
      for (const [w, col] of [[16, `rgba(140,170,255,${0.35 * a})`], [7, `rgba(220,230,255,${0.9 * a})`], [3, `rgba(255,255,255,${a})`]]) {
        g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); S.path.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
      }
      g.strokeStyle = `rgba(220,230,255,${0.7 * a})`; g.lineWidth = 2; S.path.forEach(([x, y], k) => { if (k % 2 || k === 0) return; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (k % 4 ? 40 : -40), y + 30); g.lineTo(x + (k % 4 ? 30 : -50), y + 60); g.stroke(); });
      MGH.label(g, '⚡ STRIKE! ⚡', 640, 230, 54, '#ffe680');
    } else if (!S.bolt) MGH.label(g, 'Wait for it…', 640, 230, 40, '#aab4ff');
    if (flash) MGH.softFlash(g, 0.8, '200,220,255');
    MGH.label(g, `Round ${S.round} / 5`, 640, 90, 22, '#dde');
    for (let i = 0; i < 4; i++) {
      const x = 190 + i * 300, p = m.players[i], cx = i < 2 ? x - 60 : x + 60;
      MGH.plat(g, x - 90, 600, 180, 26, 'stone');
      const mood = S.winner === i ? 'cheer' : S.lock[i] ? 'hurt' : (S.bolt ? 'shock' : pre ? 'nervous' : 'determined');
      MGH.av(g, m, i, x, 574, 34, mood, { look: { x: (640 - x) / 600, y: -0.8 } });
      if (S.winner === i) MGH.glow(g, x, 520, 90, 'rgba(255,240,140,0.5)');
      MGH.text(g, p.name + (S.lock[i] ? ' — too early!' : ''), x, 660, 20, p.color, 'center', 'bold');
      MGH.text(g, '⚡'.repeat(Math.max(0, S.pts[i])), x, 690, 20, '#ffe680');
    }
    if (S.winner >= 0) MGH.label(g, `${m.players[S.winner].name} — ${(S.react * 1000).toFixed(0)} ms`, 640, 470, 30, m.players[S.winner].color);
  },
});

// 4 ---------------------------------------------------------------- Perfect Pour
MG.def({
  id: 'pour', name: 'Perfect Pour', type: 'Timing', controls: '1 button', mouseA: true,
  how: 'Before each round a demo glass shows how that drink fills. Then hold to fill your chalice and release at the line. Fills stay hidden until all have released. Every round is a different drink: Round 1 WATER pours steadily. Round 2 HONEY starts slow and speeds up the longer you hold. Round 3 FIZZY SODA pours fast and keeps foaming up after you let go — so stop early!',
  wins: 'Lowest total error.',
  init(m, S) { S.err = [0, 0, 0, 0]; S.round = 0; this.newRound(S); },
  newRound(S) { S.round++; S.line = R.range(0.4, 0.9); S.fill = [0, 0, 0, 0]; S.state = [0, 0, 0, 0]; S.t = 0; S.reveal = 0; S.botNoise = [0, 1, 2, 3].map(() => R.range(-0.07, 0.07)); S.kind = ['water', 'honey', 'soda'][S.round - 1] || 'water'; S.hold = [0, 0, 0, 0]; S.demo = 4.6; S.dfill = 0; S.dhold = 0; S.dtgt = -1; },
  update(m, S, dt) {
    if (S.reveal > 0) { S.reveal -= dt; if (S.reveal <= 0) { if (S.round >= 3) m.finish(S.err.map(e => -e)); else this.newRound(S); } return; }
    if (S.demo > 0) {
      // a demo glass shows how this drink fills before anyone pours
      S.demo -= dt; const stopAt = { water: 1.7, honey: 2.0, soda: 1.15 }[S.kind];
      if (S.dhold < stopAt && S.demo < 3.9) { S.dhold += dt; S.dfill += dt * (S.kind === 'honey' ? 0.1 + S.dhold * 0.3 : S.kind === 'soda' ? 0.55 : 0.42); }
      else if (S.dhold >= stopAt && S.dtgt < 0) S.dtgt = S.kind === 'soda' ? S.dfill * 1.14 : S.dfill;
      if (S.dtgt > 0) S.dfill += (S.dtgt - S.dfill) * Math.min(1, dt * 3);
      return;
    }
    S.t += dt;
    for (let i = 0; i < 4; i++) {
      if (S.state[i] === 2) continue;
      if (m.held(i, 'a')) { S.state[i] = 1; S.hold[i] += dt; S.fill[i] += dt * (S.kind === 'honey' ? 0.1 + S.hold[i] * 0.3 : S.kind === 'soda' ? 0.55 : 0.42); }
      else if (S.state[i] === 1) { S.state[i] = 2; if (S.kind === 'soda') S.fill[i] *= 1.14; }
      if (S.fill[i] >= 1.1) S.state[i] = 2;
      if (S.t > 8 && S.state[i] !== 1) S.state[i] = 2;
    }
    if (S.state.every(s => s === 2)) {
      for (let i = 0; i < 4; i++) S.err[i] += S.fill[i] > 1 ? 1 : Math.abs(S.fill[i] - S.line);
      S.reveal = 2.2; Sfx.coin();
    }
  },
  bot(m, S, i) { m.vin[i].a = S.reveal <= 0 && !(S.demo > 0) && S.state[i] !== 2 && S.fill[i] < (S.line + S.botNoise[i]) / (S.kind === 'soda' ? 1.14 : 1) - (S.kind === 'honey' ? S.hold[i] * 0.3 * 0.03 : 0); },
  score(m, S) { return S.err.map(e => -e); },
  fmt(s) { return 'error ' + (-s).toFixed(3); },
  hud(m, S, i) { return 'err ' + S.err[i].toFixed(2); },
  // ---- liquids, drawn the way they really pour
  LQ: { water: { top: 'rgba(150,215,255,0.55)', bot: 'rgba(40,130,220,0.75)', stream: 'rgba(170,225,255,0.85)' }, honey: { top: '#ffc84a', bot: '#b8640a', stream: '#f0a020' }, soda: { top: '#7a3a1a', bot: '#2a0e06', stream: '#5a2a12' } },
  vessel(g, kind, x, y, tilt, t) { // the container doing the pouring, tipped toward the glass (spout at its left)
    g.save(); g.translate(x, y); g.rotate(-tilt);
    if (kind === 'water') { // a glass pitcher
      g.fillStyle = 'rgba(210,235,255,0.35)'; g.beginPath(); g.moveTo(-26, -40); g.lineTo(26, -40); g.lineTo(30, 36); g.quadraticCurveTo(0, 44, -30, 36); g.closePath(); g.fill();
      g.fillStyle = 'rgba(60,150,230,0.6)'; g.beginPath(); g.moveTo(-28, -6 + tilt * 30); g.lineTo(29, -6 - tilt * 10); g.lineTo(30, 36); g.quadraticCurveTo(0, 44, -30, 36); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-36, -46); g.lineTo(-26, -40); g.lineTo(-30, 36); g.quadraticCurveTo(0, 44, 30, 36); g.lineTo(26, -40); g.stroke();
      g.beginPath(); g.moveTo(26, -28); g.quadraticCurveTo(50, -24, 46, 4); g.quadraticCurveTo(44, 20, 28, 20); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(-20, -32, 5, 60);
    } else if (kind === 'honey') { // a squat honey pot with a wooden dipper resting in it
      g.fillStyle = '#d88a1a'; g.beginPath(); g.ellipse(0, 6, 32, 34, 0, 0, 7); g.fill(); g.fillStyle = '#f0a830'; g.beginPath(); g.ellipse(-8, -2, 18, 22, 0, 0, 7); g.fill();
      g.fillStyle = '#b8640a'; g.fillRect(-26, -30, 52, 10); g.fillStyle = '#fff4d0'; MGH.rr(g, -18, -2, 36, 18, 4); g.fill(); MGH.text(g, 'HONEY', 0, 11, 9, '#8a4a0a', 'center', 'bold');
      g.strokeStyle = '#a8703a'; g.lineWidth = 4; g.beginPath(); g.moveTo(10, -26); g.lineTo(34, -62); g.stroke();
      g.fillStyle = '#ffc84a'; g.beginPath(); g.moveTo(-26, -28); g.quadraticCurveTo(-34, -24, -38, -16); g.lineTo(-30, -22); g.fill();
    } else { // a cola can
      const cg = g.createLinearGradient(-22, 0, 22, 0); cg.addColorStop(0, '#9a1010'); cg.addColorStop(0.35, '#e83a2a'); cg.addColorStop(0.6, '#ff8a6a'); cg.addColorStop(1, '#8a0a0a'); g.fillStyle = cg; MGH.rr(g, -22, -38, 44, 76, 8); g.fill();
      g.fillStyle = '#c8c8d0'; g.fillRect(-20, -42, 40, 6); g.fillRect(-20, 36, 40, 5); g.fillStyle = '#fff'; g.save(); g.rotate(-0.25); MGH.text(g, 'FIZZ', 0, 6, 15, '#fff', 'center', 'bold'); g.restore();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-14, -14); g.quadraticCurveTo(0, -4, 16, -18); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(-22 - k * 3, -40 - ((t * 60 + k * 11) % 20), 1.6, 0, 7); g.fill(); }
    }
    g.restore();
  },
  stream(g, kind, x0, y0, x1, y1, rate, t) { // the falling liquid: water thin and clear, honey a ribbon that thickens, soda dark with bubbles
    const L = this.LQ[kind], w = kind === 'honey' ? 2 + Math.min(1, rate / 0.9) * 7 : kind === 'water' ? 7 : 6, cx = x0 - 8, cy = y0 + (y1 - y0) * 0.15;
    g.save(); g.lineCap = 'round';
    if (kind === 'water') { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = w + 4; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); }
    g.strokeStyle = L.stream; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
    g.strokeStyle = kind === 'soda' ? 'rgba(255,200,160,0.35)' : 'rgba(255,255,255,0.6)'; g.lineWidth = Math.max(1, w * 0.25); g.beginPath(); g.moveTo(x0 - w * 0.2, y0); g.quadraticCurveTo(cx - w * 0.2, cy, x1 - w * 0.2, y1); g.stroke();
    if (kind === 'water') for (let k = 0; k < 4; k++) { const q = (t * 3 + k * 0.25) % 1; g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x1 + (cx - x1) * (1 - q) * 0.1, y0 + (y1 - y0) * q, 1.6, 0, 7); g.fill(); }
    if (kind === 'soda') for (let k = 0; k < 5; k++) { const q = (t * 2.2 + k * 0.2) % 1; g.fillStyle = 'rgba(255,230,200,0.7)'; g.beginPath(); g.arc(x1 + Math.sin(k * 3) * 1.5, y0 + (y1 - y0) * q, 1.4, 0, 7); g.fill(); }
    g.restore();
  },
  glass(g, kind, x, top, h, fill, o) { // o: { show, pouring, rate, foam, t, color, landX }
    const t = o.t, L = this.LQ[kind], f = Math.min(1.05, fill), ly = top + h - f * h, W = 66;
    // glass back wall + base shadow
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, top + h + 8, 82, 12, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(210,235,255,0.10)'; MGH.rr(g, x - 70, top, 140, h, 18); g.fill();
    if (o.show) {
      g.save(); MGH.rr(g, x - W, top, W * 2, h, 16); g.clip();
      const gr = g.createLinearGradient(0, ly, 0, top + h); gr.addColorStop(0, L.top); gr.addColorStop(1, L.bot); g.fillStyle = gr;
      const wav = kind === 'honey' ? 0.6 : o.pouring ? 4 : 1.8;
      g.beginPath(); g.moveTo(x - W, top + h); for (let k = 0; k <= W * 2; k += 6) g.lineTo(x - W + k, ly + Math.sin(k * 0.09 + t * (kind === 'honey' ? 1.5 : 6)) * wav); g.lineTo(x + W, top + h); g.fill();
      if (kind === 'water') { g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= W * 2; k += 6) g.lineTo(x - W + k, ly + Math.sin(k * 0.09 + t * 6) * wav); g.stroke();
        for (let k = 0; k < 7; k++) { const by = top + h - ((t * 50 + k * 47) % Math.max(10, f * h)); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x - 44 + k * 14, by, 2.4, 0, 7); g.stroke(); } }
      if (kind === 'honey') { g.fillStyle = 'rgba(255,240,180,0.35)'; g.fillRect(x - W + 10, ly + 6, 10, Math.max(0, top + h - ly - 12)); if (o.pouring) { const lx = o.landX; for (let k = 0; k < 4; k++) { g.strokeStyle = 'rgba(200,110,10,0.9)'; g.lineWidth = 3; g.beginPath(); g.ellipse(lx, ly - 2 - k * 3, 12 - k * 2, 3, 0, 0, 7); g.stroke(); } } }
      if (kind === 'soda') { for (let k = 0; k < 14; k++) { const by = top + h - ((t * (70 + k * 5) + k * 31) % Math.max(10, f * h)); g.fillStyle = 'rgba(255,220,190,0.55)'; g.beginPath(); g.arc(x - 56 + ((k * 37) % 112), by, 1.3 + (k % 3) * 0.6, 0, 7); g.fill(); }
        const fh = Math.max(o.foam || 0, f > 0.02 ? 6 : 0); if (fh > 0) { g.fillStyle = '#f4ecdc'; g.fillRect(x - W, ly - fh, W * 2, fh + 3); g.fillStyle = '#fffaf0'; for (let k = 0; k < 16; k++) { g.beginPath(); g.arc(x - W + 4 + k * 8.5, ly - fh + Math.sin(k * 2.3 + t * 3) * 2, 5 + (k % 3), 0, 7); g.fill(); } } }
      if (o.pouring && kind === 'water') { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; for (let k = 0; k < 2; k++) { const q = (t * 2 + k * 0.5) % 1; g.beginPath(); g.ellipse(o.landX, ly, 8 + q * 30, 2 + q * 4, 0, 0, 7); g.globalAlpha = 1 - q; g.stroke(); g.globalAlpha = 1; } }
      g.restore();
      if (fill > 1) { const c = L.bot; g.fillStyle = c; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + (k - 1) * 60, top + h + 12, 30, 6, 0, 0, 7); g.fill(); } g.fillStyle = L.top; g.fillRect(x + 64, top, 8, h); }
    } else { g.fillStyle = 'rgba(60,40,100,0.92)'; MGH.rr(g, x - 66, top + 4, 132, h - 8, 16); g.fill(); g.fillStyle = 'rgba(255,255,255,0.06)'; for (let k = 0; k < 6; k++) g.fillRect(x - 60, top + 30 + k * 60, 120, 20); MGH.emoji(g, o.state === 2 ? '✅' : o.state === 1 ? '🙈' : '🫙', x, top + h / 2, 44); }
    // glass front: rim, edges, highlights
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 4; MGH.rr(g, x - 70, top, 140, h, 18); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, top + 2, 70, 7, 0, Math.PI, 0); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x - 58, top + 16, 8, h - 40); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 46, top + 26, 5, h - 70);
  },
  draw(m, S, g) {
    MGH.scene(g, 'temple', m.t);
    const kind = S.kind, rate = i => kind === 'honey' ? 0.1 + (i < 0 ? S.dhold : S.hold[i]) * 0.3 : kind === 'soda' ? 0.55 : 0.42;
    MGH.label(g, `Round ${S.round} / 3 — ${{ water: '💧 Water: steady', honey: '🍯 Honey: slow, then faster', soda: '🫧 Fizzy soda: foams up after you stop!' }[kind]}`, 640, 90, 22, '#eee');
    if (S.demo > 0) {
      const x = 640, top = 220, h = 340, pouring = S.dhold > 0 && S.dtgt < 0, ly = top + h - Math.min(1.05, S.dfill) * h;
      MGH.label(g, `Watch how ${{ water: '💧 WATER pours: nice and steady', honey: '🍯 HONEY pours: slow at first, then faster and faster', soda: '🫧 SODA pours fast — and keeps FOAMING UP after you stop!' }[kind]}`, 640, 128, 22, '#ffe680');
      if (pouring) this.stream(g, kind, x + 34, 186, x + 8, ly, rate(-1), m.t);
      this.vessel(g, kind, x + 74, 180, pouring ? 0.9 : 0.15, m.t);
      this.glass(g, kind, x, top, h, S.dfill, { show: true, pouring, t: m.t, foam: kind === 'soda' ? (pouring ? 10 : S.dtgt > 0 ? 10 + (S.dfill / S.dtgt) * 22 : 0) : 0, landX: x + 8 });
      MGH.label(g, pouring ? 'pouring…' : S.dtgt > 0 ? (kind === 'soda' ? 'let go — see it foam up!' : 'let go — it stops right away') : 'ready…', 640, 610, 20, '#fff');
      MGH.label(g, `Round ${S.round} / 3 starts in ${Math.ceil(S.demo)}…`, 640, 660, 18, '#cde');
      return;
    }
    for (let i = 0; i < 4; i++) {
      const x = 190 + i * 300, p = m.players[i], top = 210, h = 360, show = S.reveal > 0, pouring = S.state[i] === 1;
      if (pouring) this.stream(g, kind, x + 34, 160, x + 8, show ? top + h - Math.min(1.05, S.fill[i]) * h : top + 10, rate(i), m.t);
      this.vessel(g, kind, x + 74, 150, pouring ? 0.9 : 0.15, m.t);
      this.glass(g, kind, x, top, h, S.fill[i], { show, pouring, t: m.t, foam: kind === 'soda' ? 16 : 0, landX: x + 8, state: S.state[i] });
      g.strokeStyle = '#ffe680'; g.lineWidth = 4; g.setLineDash([12, 8]); g.beginPath(); g.moveTo(x - 84, top + h - S.line * h); g.lineTo(x + 84, top + h - S.line * h); g.stroke(); g.setLineDash([]);
      g.fillStyle = p.color; MGH.rr(g, x - 60, top + h + 16, 120, 10, 5); g.fill();
      const er = Math.abs(S.fill[i] - S.line);
      MGH.av(g, m, i, x + 112, 546, 24, show ? (S.fill[i] > 1 ? 'hurt' : er < 0.05 ? 'cheer' : er < 0.15 ? 'happy' : 'neutral') : (pouring ? 'determined' : 'happy'), { look: { x: -1, y: -0.4 } });
      MGH.text(g, p.name, x, 650, 22, p.color, 'center', 'bold');
      if (show) MGH.label(g, S.fill[i] > 1 ? 'overflow!' : er < 0.02 ? 'PERFECT!' : `off by ${er.toFixed(3)}`, x, 686, 18, er < 0.05 && S.fill[i] <= 1 ? '#ffe680' : '#fff');
    }
  },
});

// 5 ---------------------------------------------------------------- Metronome Monk
MG.def({
  id: 'metronome', name: 'Metronome Monk', type: 'Rhythm', controls: '1 button', dur: 18, mouseA: true,
  how: 'A beat plays for 8 seconds, then goes silent. Keep tapping in time. Halfway through the silence the Monk holds up HALF-TIME — from then on tap only every OTHER beat! Only taps in the silent 10 seconds count.',
  wins: 'Lowest average timing error.',
  init(m, S) { S.beat = R.range(0.5, 0.7); S.taps = [[], [], [], []]; S.lastBeat = -1; S.drift = [0, 0, 0, 0].map(() => R.range(-0.03, 0.03)); S.nextBot = [0, 1, 2, 3].map(() => 8 + R.range(0, 0.1)); },
  update(m, S, dt) {
    const k = Math.floor(m.t / S.beat);
    if (k !== S.lastBeat) { S.lastBeat = k; if (m.t < 8) { const acc = k % 4 === 0; // a wooden tick-tock: woodblock click with a resonant body, accent on the first beat of each bar
      Sfx.noise(0.025, acc ? 2600 : 2100, acc ? 0.32 : 0.24, 'bandpass', 0, 0, 6); Sfx.tone(acc ? 1250 : 880, 0.09, 'triangle', acc ? 0.22 : 0.16, -200); Sfx.tone(acc ? 420 : 330, 0.12, 'sine', 0.12, -60); }
      else if (k === Math.ceil(8 / S.beat)) { Sfx.tone(196, 1.2, 'sine', 0.16); Sfx.tone(392, 0.9, 'triangle', 0.06); } S.pulse = 0.15; }
    if (S.pulse > 0) S.pulse -= dt;
    for (let i = 0; i < 4; i++) if (m.pressed(i, 'a') && m.t >= 8) { S.taps[i].push(m.t); MGH.ring(190 + i * 300, 560, m.players[i].color, 30, 50, 0.4); if (!m.bot(i)) { Sfx.noise(0.02, 1600 + i * 200, 0.18, 'bandpass', 0, 0, 5); Sfx.tone(520 + i * 70, 0.12, 'sine', 0.14, -40); } }
  },
  bot(m, S, i, dt) {
    const v = m.vin[i]; v.a = false;
    if (m.t < 8) return;
    if (!S.botStart) { S.botStart = true; for (let j = 0; j < 4; j++) S.nextBot[j] = Math.ceil(8 / S.beat) * S.beat + R.range(-0.04, 0.04); }
    if (m.t >= S.nextBot[i]) { v.a = true; S.nextBot[i] += S.beat * (m.t >= this.halfAt(S) - 0.05 && Math.random() < 0.9 ? 2 : 1) * (1 + S.drift[i]) + R.range(-0.04, 0.04); }
  },
  score(m, S) {
    return S.taps.map(ts => {
      let e = 0;
      const h = this.halfAt(S);
      for (const t of ts) { if (t < h) { const ph = t / S.beat; e += Math.abs(ph - Math.round(ph)) * S.beat; } else { const ph = (t - h) / (S.beat * 2); e += Math.abs(ph - Math.round(ph)) * S.beat * 2; } }
      const expected = (h - 8) / S.beat + (18 - h) / (S.beat * 2);
      const missing = Math.max(0, expected * 0.8 - ts.length) + Math.max(0, ts.length - expected * 1.2);
      return -((e + missing * S.beat * 0.5) / expected);
    });
  },
  // the half-time switch lands on a beat about 5 seconds into the silence
  halfAt(S) { return Math.ceil(13 / S.beat) * S.beat; },
  fmt(s) { return `avg error ${(-s * 1000).toFixed(0)} ms`; },
  hud(m, S, i) { return S.taps[i].length + ' taps'; },
  draw(m, S, g) {
    MGH.scene(g, 'dojo', m.t);
    const silent = m.t >= 8, ph = (m.t / S.beat) % 1, beatN = Math.floor(m.t / S.beat);
    // the monk and his metronome
    const sw = Math.sin((m.t / S.beat) * Math.PI) * (silent ? 0.15 : 0.9);
    g.save(); g.translate(640, 330);
    g.fillStyle = '#5a3820'; g.beginPath(); g.moveTo(-60, 90); g.lineTo(60, 90); g.lineTo(30, -110); g.lineTo(-30, -110); g.closePath(); g.fill();
    g.strokeStyle = '#ffd34d'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 70); g.lineTo(Math.sin(sw) * 150, 70 - Math.cos(sw) * 150); g.stroke();
    g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(Math.sin(sw) * 110, 70 - Math.cos(sw) * 110, 12, 0, 7); g.fill();
    g.restore();
    if (!silent && ph < 0.2) MGH.glow(g, 640, 300, 160, 'rgba(255,220,120,0.4)');
    Char.draw(g, 760, 400 + (silent ? 0 : Math.abs(Math.sin(ph * Math.PI)) * -6), 46, -1, '#d98a3a', { mood: silent ? 'sleepy' : 'happy', seed: 4, look: { x: -0.6, y: 0 } });
    const half = m.t >= this.halfAt(S);
    MGH.label(g, half ? '🐢 HALF-TIME — every other beat!' : silent ? '🤫 SILENCE — keep the beat!' : '🎵 Listen & groove…', 640, 110, 34, half ? '#9fe0ff' : silent ? '#ffd34d' : '#fff');
    if (half && m.t - this.halfAt(S) < 0.6) MGH.glow(g, 640, 300, 220, 'rgba(140,220,255,0.35)');
    for (let k = 0; k < 4; k++) { const q = (m.t * 0.6 + k / 4) % 1; g.globalAlpha = 1 - q; MGH.emoji(g, k % 2 ? '🎵' : '🎶', 520 + k * 80 + Math.sin(q * 8 + k) * 18, 470 - q * 260, 26); } g.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {
      const x = 190 + i * 300, p = m.players[i];
      const lt = S.taps[i].length ? S.taps[i][S.taps[i].length - 1] : -9, since = m.t - lt;
      // dancing: bounce + sway on the beat while listening, on your own taps in the silence
      const k = silent ? Math.max(0, 1 - since / 0.3) : Math.max(0, 1 - ph / 0.35);
      const bob = -k * 18, lean = Math.sin(beatN * Math.PI / 2 + i) * (silent ? k * 0.25 : 0.2);
      MGH.shadow(g, x, 612, 46 - k * 10, 0.35);
      g.save(); g.translate(x, 560 + bob); g.rotate(lean);
      MGH.av(g, m, i, 0, 0, 40, since < 0.2 ? 'cheer' : (silent ? 'determined' : 'happy'));
      g.restore();
      if (since < 0.25) MGH.ring(x, 540, p.color, 20, 50, 0.3);
      MGH.text(g, p.name, x, 650, 22, p.color, 'center', 'bold');
    }
  },
});

// 6 ---------------------------------------------------------------- Bellringer
MG.def({
  id: 'bell', name: 'Bellringer', type: 'Timing', controls: '1 button', mouseA: true,
  how: 'A pendulum swings across the screen. Press to ring the bell as it passes the centre — but only while it swings the way the ARROW points! The arrow flips after every ring. Pressing while it swings the wrong way just buzzes (it does not count). Five rings, each faster.',
  wins: 'Lowest total distance from centre.',
  init(m, S) { S.n = [0, 0, 0, 0]; S.tot = [0, 0, 0, 0]; S.ph = [0, 0, 0, 0].map(() => R.range(0, 6.28)); S.cool = [0, 0, 0, 0]; S.timer = [0, 0, 0, 0]; S.last = [null, null, null, null]; S.bp = [0, 0, 0, 0]; },
  speed(n) { return 2.2 + n * 0.8; },
  x(S, i) { return Math.sin(S.ph[i]); },
  update(m, S, dt) {
    for (let i = 0; i < 4; i++) {
      if (S.n[i] >= 5) continue;
      S.ph[i] += this.speed(S.n[i]) * dt;
      if (S.cool[i] > 0) { S.cool[i] -= dt; continue; }
      S.timer[i] += dt;
      S.wrong = S.wrong || [0, 0, 0, 0]; S.wrong[i] = Math.max(0, S.wrong[i] - dt);
      const dir = Math.sign(Math.cos(S.ph[i])) || 1, want = i % 2 ? (S.n[i] % 2 ? 1 : -1) : (S.n[i] % 2 ? -1 : 1);
      // pressing while it swings the wrong way doesn't use up a ring — it just buzzes
      if (m.pressed(i, 'a') && dir !== want && S.timer[i] <= 12) { S.wrong[i] = 0.6; if (!m.bot(i)) Sfx.tone(160, 0.12, 'square', 0.04); continue; }
      if (m.pressed(i, 'a') || S.timer[i] > 12) {
        const d = S.timer[i] > 12 ? 1 : Math.abs(this.x(S, i));
        S.tot[i] += d; S.last[i] = d; S.n[i]++; S.cool[i] = 0.5; S.timer[i] = 0;
        MGH.ring(i * 320 + 160, 630, d < 0.1 ? '#ffe680' : '#fff', 14, d < 0.1 ? 120 : 60, 0.6);
        if (!m.bot(i)) Sfx.tone(900 - d * 500, 0.3, 'triangle', 0.07);
      }
    }
    if (S.n.every(n => n >= 5)) m.finish(S.tot.map(t => -t));
  },
  bot(m, S, i, dt) {
    const v = m.vin[i]; v.a = false;
    if (S.cool[i] > 0 || S.n[i] >= 5) return;
    const x = this.x(S, i), vel = Math.cos(S.ph[i]) * this.speed(S.n[i]);
    const tCross = Math.abs(x / (vel || 0.001));
    const want = i % 2 ? (S.n[i] % 2 ? 1 : -1) : (S.n[i] % 2 ? -1 : 1);
    if (Math.sign(vel) === want && Math.sign(-x) === Math.sign(vel) && tCross < 0.02 + R.range(0, 0.06) && S.timer[i] > 0.3) v.a = true;
  },
  score(m, S) { return S.tot.map(t => -t); },
  fmt(s) { return 'distance ' + (-s).toFixed(3); },
  hud(m, S, i) { return `${S.n[i]}/5 · ${S.tot[i].toFixed(2)}`; },
  draw(m, S, g) {
    MGH.scene(g, 'night', m.t);
    for (let i = 0; i < 4; i++) {
      const cx = i * 320 + 160, p = m.players[i];
      // belfry arch
      g.fillStyle = '#2a2448'; MGH.rr(g, cx - 120, 70, 240, 600, 30); g.fill(); g.fillStyle = '#14112a'; MGH.rr(g, cx - 96, 96, 192, 560, 22); g.fill();
      g.fillStyle = 'rgba(255,230,140,0.2)'; g.fillRect(cx - 3, 120, 6, 470);
      g.fillStyle = MGH.grad(g, 560, 680, ['#6a6a88', '#3a3a50']); MGH.rr(g, cx - 70, 640, 140, 20, 6); g.fill();
      MGH.bell(g, cx, 600, 1.15, '#ffd34d', Math.sin(m.t * 3 + i) * 0.12 + (S.last[i] !== null && S.last[i] < 0.08 ? Math.sin(m.t * 25) * 0.15 : 0));
      const a = this.x(S, i) * 0.9, bx = cx + Math.sin(a) * 300, by = 100 + Math.cos(a) * 300;
      g.strokeStyle = '#c9b48a'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, 100); g.lineTo(bx, by); g.stroke();
      MGH.glow(g, bx, by, 50, 'rgba(255,240,180,0.35)');
      g.fillStyle = MGH.grad(g, by - 26, by + 26, [Char.shade(p.color, 0.4), Char.shade(p.color, -0.3)]); g.beginPath(); g.arc(bx, by, 26, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      const l = S.last[i];
      MGH.av(g, m, i, cx - 92, 630, 22, l === null ? 'determined' : l < 0.08 ? 'cheer' : l < 0.25 ? 'happy' : 'hurt', { look: { x: 1, y: -0.5 } });
      if (l !== null) MGH.label(g, l < 0.08 ? 'PERFECT' : l >= 1 ? 'MISS' : l.toFixed(2), cx, 690, 20, l < 0.08 ? '#ffe680' : '#fff');
      if (S.wrong && S.wrong[i] > 0) MGH.label(g, '✖ wrong way — wait for the arrow', cx, 180, 15, '#ff9a9a');
      if (S.n[i] < 5) { const want = i % 2 ? (S.n[i] % 2 ? 1 : -1) : (S.n[i] % 2 ? -1 : 1), ok = Math.sign(Math.cos(S.ph[i])) === want; MGH.label(g, want > 0 ? 'ring ➡' : '⬅ ring', cx, 140, 24, ok ? '#7cf06a' : '#888'); }
    }
  },
});

// 7 ---------------------------------------------------------------- Forge Strike
MG.def({
  id: 'forge', name: 'Forge Strike', type: 'Timing', controls: '1 button', mouseA: true,
  how: 'A hammer marker sweeps back and forth over a shrinking gold zone. Press to strike. Seven strikes.',
  wins: 'Highest total (gold 3, near 1).',
  init(m, S) { S.pts = [0, 0, 0, 0]; S.n = [0, 0, 0, 0]; S.pos = [0, 0, 0, 0]; S.dir = [1, 1, 1, 1]; S.cool = [0, 0, 0, 0]; S.zone = [0, 0, 0, 0].map(() => R.range(0.2, 0.8)); S.msg = ['', '', '', '']; },
  w(n) { return 0.2 - n * 0.022; },
  update(m, S, dt) {
    for (let i = 0; i < 4; i++) {
      if (S.n[i] >= 7) continue;
      const sp = 0.9 + S.n[i] * 0.12;
      S.pos[i] += S.dir[i] * sp * dt;
      if (S.pos[i] > 1) { S.pos[i] = 1; S.dir[i] = -1; } if (S.pos[i] < 0) { S.pos[i] = 0; S.dir[i] = 1; }
      if (S.cool[i] > 0) { S.cool[i] -= dt; continue; }
      if (m.pressed(i, 'a')) {
        const d = Math.abs(S.pos[i] - S.zone[i]), w = this.w(S.n[i]);
        const pt = d < w / 2 ? 3 : d < w * 1.3 ? 1 : 0;
        S.pts[i] += pt; S.msg[i] = pt === 3 ? 'GOLD!' : pt ? 'near' : 'miss';
        MGH.burst(200 + S.pos[i] * 880, 140 + i * 145, pt === 3 ? ['#ffe680', '#fff', '#ff9a3d'] : ['#ff9a3d', '#aa5522'], pt === 3 ? 28 : 10, { speed: 380, kind: 'spark', size: 3, grav: 500 });
        S.n[i]++; S.cool[i] = 0.45; S.zone[i] = R.range(0.15, 0.85);
        if (!m.bot(i)) Sfx.tone(pt === 3 ? 1200 : pt ? 700 : 200, 0.15, 'square', 0.06);
      }
    }
    if (S.n.every(n => n >= 7)) m.finish(S.pts.slice());
  },
  bot(m, S, i) {
    const v = m.vin[i]; v.a = false;
    if (S.cool[i] > 0) return;
    const d = Math.abs(S.pos[i] - S.zone[i]);
    if (d < this.w(S.n[i]) * R.range(0.15, 0.9) && Math.random() < 0.5) v.a = true;
  },
  score(m, S) { return S.pts.slice(); },
  hud(m, S, i) { return `${S.pts[i]} (${S.n[i]}/7)`; },
  draw(m, S, g) {
    MGH.scene(g, 'lava', m.t);
    for (let i = 0; i < 4; i++) {
      const y = 150 + i * 140, p = m.players[i], x0 = 200, W = 880, w = this.w(S.n[i]);
      MGH.text(g, p.name, 180, y + 8, 20, p.color, 'right', 'bold');
      // glowing metal bar on an anvil
      g.fillStyle = '#2a2a30'; g.beginPath(); g.moveTo(x0 - 10, y + 26); g.lineTo(x0 + W + 10, y + 26); g.lineTo(x0 + W - 20, y + 46); g.lineTo(x0 + 20, y + 46); g.fill();
      g.fillStyle = MGH.grad(g, y - 22, y + 22, ['#5a2a1a', '#2a0e06']); MGH.rr(g, x0, y - 22, W, 44, 10); g.fill();
      g.fillStyle = 'rgba(255,140,40,0.55)'; MGH.rr(g, x0 + (S.zone[i] - w * 1.3) * W, y - 22, w * 2.6 * W, 44, 8); g.fill();
      g.fillStyle = MGH.grad(g, y - 22, y + 22, ['#fff6b0', '#ffd34d', '#ff8a3d']); MGH.rr(g, x0 + (S.zone[i] - w / 2) * W, y - 22, w * W, 44, 8); g.fill();
      MGH.glow(g, x0 + S.zone[i] * W, y, 60, 'rgba(255,220,120,0.4)');
      if (Math.random() < 0.15) MGH.burst(x0 + S.zone[i] * W + R.range(-30, 30), y, ['#ffd34d', '#ff8a3d'], 1, { speed: 90, up: 80, life: 0.5, size: 2 });
      const hx = x0 + S.pos[i] * W;
      g.fillStyle = '#fff'; g.fillRect(hx - 3, y - 30, 6, 60);
      MGH.hammer(g, hx + 14, y - 34, 0.85, -0.6 + Math.sin(m.t * 10) * 0.12);
      if (S.msg[i] === 'GOLD!' && Math.random() < 0.5) MGH.burst(hx, y, ['#ffe680', '#ff8a3d'], 3, { speed: 200, kind: 'spark', size: 2 });
      MGH.av(g, m, i, 1140, y - 4, 26, S.msg[i] === 'GOLD!' ? 'cheer' : S.msg[i] === 'miss' ? 'hurt' : 'determined', { look: { x: -1, y: 0 } });
      if (S.msg[i]) MGH.label(g, S.msg[i], 1225, y + 8, 18, S.msg[i] === 'GOLD!' ? '#ffe680' : '#fff');
    }
  },
});

// 8 ---------------------------------------------------------------- Rising Tide
MG.def({
  id: 'tide', name: 'Rising Tide', type: 'Survival', controls: 'Move + jump', dur: 50,
  how: 'Climb as the water rises all the way to the sky. Platforms crumble about a second after anyone stands on them — and they also break by themselves every few seconds and grow back somewhere else — so you\'re always on the move. Pure climbing: jump with A, no attacks, no power-ups.',
  wins: 'Last one alive.',
  init(m, S) {
    S.plats = [{ x: 0, y: 690, w: 1280, floor: true, load: 0, st: 'ok', tt: 0 }];
    for (let y = 600; y > 80; y -= 92) {
      const n = R.int(3, 4);
      for (let k = 0; k < n; k++) S.plats.push({ x: k * (1280 / n) + R.range(0, 1280 / n - 190), y: y + R.range(-12, 12), band: y, w: R.range(130, 185), load: 0, st: 'ok', tt: 0, life: R.range(5, 13) });
    }
    S.b = [0, 1, 2, 3].map(i => ({ x: 220 + i * 280, y: 690, vx: 0, vy: 0, ground: true, alive: true, outT: 0, on: null, dir: i < 2 ? 1 : -1 }));
    S.water = 800; S.wall = 0;
  },
  solid(p) { return p.st === 'ok' || p.st === 'crack'; },
  // a crumbled platform grows back somewhere else in its own height band (never overlapping another, never under the water)
  respawn(S, p) {
    if (p.y > S.water - 70) { p.tt = 1; return; }
    const lo = S.wall + 20, hi = 1280 - S.wall - 20 - p.w;
    for (let k = 0; k < 14; k++) {
      const x = R.range(lo, Math.max(lo, hi)), y = p.band + R.range(-14, 14);
      if (S.plats.some(o => o !== p && !o.floor && o.st !== 'gone' && Math.abs(o.y - y) < 60 && x < o.x + o.w + 40 && x + p.w > o.x - 40)) continue;
      p.x = x; p.y = y; p.st = 'ok'; p.load = 0; p.life = R.range(6, 12); MGH.ring(p.x + p.w / 2, p.y, '#ffe680', 10, 60, 0.5); return;
    }
    p.tt = 0.5; // no room right now — try again in a moment
  },
  update(m, S, dt) {
    S.water = 800 - m.t * 15.2; S.wall = Math.min(240, m.t * 5);
    // platform life cycle: ok -> (stood on 1.1s) crack 0.6s -> gone 4.5s -> back
    for (const p of S.plats) {
      if (p.floor) continue;
      const stood = S.b.some(b => b.alive && b.on === p);
      if (p.st === 'ok') { p.life -= dt; if (stood) p.load += dt; else p.load = Math.max(0, p.load - dt * 0.5); if (p.load > 1.1 || p.life <= 0) { p.st = 'crack'; p.tt = 1.0; } }
      else if (p.st === 'crack') { p.tt -= dt; if (p.tt <= 0) { p.st = 'gone'; p.tt = R.range(1.2, 2.2); MGH.burst(p.x + p.w / 2, p.y, ['#9b7b55', '#6b5233', '#c9a36b'], 18, { speed: 160, grav: 700 }); } }
      else if (p.st === 'gone') { p.tt -= dt; if (p.tt <= 0) this.respawn(S, p); }
    }
    for (let i = 0; i < 4; i++) {
      const b = S.b[i]; if (!b.alive) continue;
      const ax = m.axis(i).x;
      if (ax) b.dir = Math.sign(ax);
      b.vx = ax * 300;
      if (m.pressed(i, 'a') && b.ground) { b.vy = -820; b.ground = false; MGH.burst(b.x, b.y, '#d9c7a8', 6, { speed: 90, life: 0.4 }); }
      b.vy += 1900 * dt;
      const py = b.y;
      b.x = clamp(b.x + b.vx * dt, S.wall + 14, 1280 - S.wall - 14); b.y += b.vy * dt;
      b.ground = false; b.on = null;
      if (b.vy >= 0) for (const p of S.plats) {
        if (this.solid(p) && b.x > p.x && b.x < p.x + p.w && py <= p.y && b.y >= p.y) { b.y = p.y; b.vy = 0; b.ground = true; b.on = p; break; }
      }
      if (b.y > S.water || b.y > 760) { b.alive = false; b.outT = m.t; MGH.burst(b.x, S.water, ['#9fd8ff', '#ffffff', '#4f8dff'], 26, { speed: 300, up: 250, grav: 900 }); if (!m.bot(i)) Sfx.bad(); }
    }
    if (S.b.filter(b => b.alive).length <= 1) m.finish(this.score(m, S));
  },
  bot(m, S, i) {
    const b = S.b[i], v = m.vin[i]; if (!b.alive) return;
    v.a = false;
    const usable = p => p.st === 'ok' && p.load < 0.45 && p !== b.on && p.x + p.w > S.wall + 25 && p.x < 1280 - S.wall - 25 && p.y < S.water - 50;
    const onBad = !b.on || b.on.st !== 'ok' || b.on.load > 0.5 || b.on.floor;
    if (b.ground && (onBad || !b.goal || !usable(b.goal))) {
      let best = null, bs = -1e9;
      for (const p of S.plats) {
        if (!usable(p) || p.y < b.y - 140 || p.y > b.y + 160) continue;
        const dx = Math.abs(p.x + p.w / 2 - b.x);
        if (dx > 420) continue;
        const sc = (b.y - p.y) * 1.4 - dx * 0.5 + (p.y < S.water - 160 ? 60 : 0) + R.range(0, 20);
        if (sc > bs) { bs = sc; best = p; }
      }
      b.goal = best;
    }
    if (!b.goal) { MGH.setLR(m, i, 0); return; }
    const gx = clamp(b.goal.x + b.goal.w / 2, S.wall + 30, 1280 - S.wall - 30), dx = gx - b.x;
    MGH.setLR(m, i, Math.abs(dx) < 10 ? 0 : Math.sign(dx));
    const reach = b.goal.y < b.y - 5 ? b.goal.w / 2 + 70 : 230;
    if (b.ground && Math.abs(dx) < reach && (onBad || b.goal.y < b.y - 5 || Math.abs(dx) > b.goal.w / 2)) v.a = !m.prev[i].a;
    if (b.on === b.goal) b.goal = null;
  },
  score(m, S) { return S.b.map(b => b.alive ? 1000 : b.outT); },
  fmt(s) { return s >= 1000 ? 'Survived' : `out at ${s.toFixed(1)}s`; },
  hud(m, S, i) { return S.b[i].alive ? 'alive' : 'out'; },
  draw(m, S, g) {
    const sky = clamp((800 - S.water) / 760, 0, 1);
    MGH.scene(g, sky > 0.6 ? 'sunset' : 'sky', m.t);
    // cliff walls closing in
    for (const side of [0, 1]) { const w = S.wall; if (w < 2) continue; const x0 = side ? 1280 - w : 0; g.fillStyle = MGH.grad(g, 40, 720, ['#6a5a4a', '#3a2e24']); g.fillRect(x0, 40, w, 680); g.fillStyle = 'rgba(0,0,0,0.2)'; for (let y = 60; y < 720; y += 50) g.fillRect(x0 + (side ? 0 : w - 10), y, 10, 30); }
    for (const p of S.plats) {
      if (p.floor) continue;
      if (p.st === 'gone' && p._ps !== 'gone') { p.sink = 0; p.sx0 = p.x; p.sy0 = p.y; } p._ps = p.st; if (p.st === 'gone' && p.sink !== undefined && p.sink < 1.2) { p.sink += 1 / 60; const k = p.sink, yy = p.sy0 + k * k * 500; if (yy < S.water + 10) { g.save(); g.translate(p.sx0 + p.w / 2, yy); g.rotate(k * 0.8); g.globalAlpha = Math.max(0, 1 - k * 0.6); MGH.plat(g, -p.w / 2, 0, p.w, 16, 'stone'); g.restore(); g.globalAlpha = 1; } else if (!p.splashed) { p.splashed = true; MGH.burst(p.sx0 + p.w / 2, S.water, ['#bfe9ff', '#ffffff'], 18, { speed: 260, up: 220, grav: 700 }); } } else if (p.st !== 'gone') p.splashed = false;
      if (p.st === 'gone') { if (p.tt < 1) { g.globalAlpha = 0.3; g.strokeStyle = '#ffe680'; g.setLineDash([6, 6]); MGH.rr(g, p.x, p.y, p.w, 14, 5); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; } continue; }
      const sx = p.st === 'crack' ? Math.sin(m.t * 60) * 3 : (p.load > 0.5 ? Math.sin(m.t * 40) * 1.5 : 0);
      MGH.plat(g, p.x + sx, p.y, p.w, 16, p.st === 'crack' ? 'stone' : 'grass');
      const heat = clamp(p.load / 1.1, 0, 1);
      if (heat > 0.3 || p.st === 'crack') { g.strokeStyle = '#2a1a0a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(p.x + p.w * 0.3 + sx, p.y); g.lineTo(p.x + p.w * 0.36 + sx, p.y + 8); g.lineTo(p.x + p.w * 0.33 + sx, p.y + 16); g.moveTo(p.x + p.w * 0.7 + sx, p.y); g.lineTo(p.x + p.w * 0.64 + sx, p.y + 16); g.stroke(); }
      if (p.st === 'crack' && Math.random() < 0.3) MGH.burst(p.x + Math.random() * p.w, p.y + 14, '#8a6a4a', 1, { speed: 40, grav: 600, life: 0.5 });
    }
    S.b.forEach((b, i) => {
      if (!b.alive) return;
      MGH.shadow(g, b.x, b.y, 18, 0.25);
      if (b.ground && !b._wg) { b.land = 0.18; for (let q = 0; q < 6; q++) MGH.burst(b.x + (q - 2.5) * 6, b.y, 'rgba(230,220,200,0.8)', 1, { speed: 70, up: 30, life: 0.35, size: 3 }); } b._wg = b.ground; b.land = Math.max(0, (b.land || 0) - 1 / 60);
      g.save(); g.translate(0, b.land * 30); // a small dip on landing
      MGH.av(g, m, i, b.x, b.y - 17, 16, S.water - b.y < 90 || (b.on && b.on.st === 'crack') ? 'scared' : (b.ground ? 'determined' : 'cheer'), { walk: Math.abs(b.vx) > 10 ? 1 : 0, look: { x: b.dir * 0.8, y: -0.5 }, hands: b.ground ? undefined : { n: { x: -1.2, y: -1.4, d: -120, o: true, m: true }, f: { x: 1.2, y: -1.4, d: -60, o: true, m: false } } }); g.restore();
    });
    for (let q = 0; q < 14; q++) { const ph = (m.t * 0.4 + q * 0.071) % 1, bx = (q * 97 + Math.sin(m.t + q) * 10) % 1280, by = S.water + 200 - ph * 190; if (by > S.water + 6) { g.strokeStyle = `rgba(220,245,255,${0.5 * ph})`; g.lineWidth = 1.5; g.beginPath(); g.arc(bx, by, 3 + (q % 3), 0, 7); g.stroke(); } }
    MGH.surface(g, S.water, m.t, 'rgba(200,240,255,0.9)', ['rgba(40,150,255,0.72)', 'rgba(10,40,120,0.95)'], 7);
  },
});

// 9 ---------------------------------------------------------------- Ember Floor
MG.def({
  id: 'ember', name: 'Ember Floor', type: 'Survival', controls: 'Move', dur: 45,
  how: 'Floor tiles flash, then ignite in patterns. Stay on safe tiles.',
  wins: 'Last one alive.',
  init(m, S) {
    S.cols = 10; S.rows = 6; S.tw = 128; S.th = 680 / 6;
    S.state = new Array(60).fill(0); // 0 safe, 1 warn, 2 fire
    S.next = 1.5; S.phase = 'idle';
    S.b = [0, 1, 2, 3].map(i => Object.assign(MGH.body(300 + i * 230, 380, 24), { outT: 0 })); S.cool = new Array(60).fill(0); S.warnT = 0;
  },
  tileAt(S, x, y) { const c = clamp(Math.floor(x / S.tw), 0, 9), r = clamp(Math.floor((y - 40) / S.th), 0, 5); return r * 10 + c; },
  pattern(S, t) {
    const k = R.int(0, 4), set = new Set();
    const a = R.int(0, 1);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) {
      const idx = r * 10 + c;
      if (k === 0 && r % 2 === a) set.add(idx);
      if (k === 1 && c % 2 === a) set.add(idx);
      if (k === 2 && (r + c) % 2 === a) set.add(idx);
      if (k === 3 && Math.random() < 0.45 + t * 0.006) set.add(idx);
      if (k === 4 && (Math.abs(c - 4.5) + Math.abs(r - 2.5) < 2.5 + a * 2 ? a === 0 : a === 1)) set.add(idx);
    }
    if (set.size >= 60) set.delete(R.int(0, 59));
    return set;
  },
  update(m, S, dt) {
    S.next -= dt; S.cool = S.cool.map(c => Math.max(0, c - dt)); S.warnT = S.phase === 'warn' ? S.warnT + dt : 0;
    const speedUp = Math.max(0.55, 1 - m.t / 70);
    if (S.next <= 0) {
      if (S.phase === 'idle') { S.cur = this.pattern(S, m.t); S.cur.forEach(i => { S.state[i] = 1; }); S.phase = 'warn'; S.next = 1.1 * speedUp; }
      else if (S.phase === 'warn') { S.cur.forEach(i => { S.state[i] = 2; MGH.burst((i % 10 + 0.5) * S.tw, 40 + (Math.floor(i / 10) + 0.5) * S.th, ['#ff5a1f', '#ffd34d'], 3, { speed: 120, up: 100, life: 0.6 }); }); S.phase = 'fire'; S.next = 0.7; MGH.shake(3); Sfx.tone(140, 0.25, 'sawtooth', 0.04); }
      else { S.cur.forEach(i => { S.cool[i] = 0.9; }); S.state.fill(0); S.phase = 'idle'; S.next = 0.5 * speedUp; }
    }
    S.b.forEach((b, i) => {
      if (!b.alive) return;
      const a = m.axis(i); MGH.steer(b, a.x, a.y, dt, 2600, 330, 9); MGH.integrate(b, dt);
      if (S.state[this.tileAt(S, b.x, b.y)] === 2) { b.alive = false; b.outT = m.t; MGH.burst(b.x, b.y, ['#ff5a1f', '#ffd34d', '#333'], 30, { speed: 280, up: 120 }); MGH.shake(8); if (!m.bot(i)) Sfx.bad(); }
    });
    MGH.collide(S.b, 0.5);
    if (S.b.filter(b => b.alive).length <= 1) m.finish(this.score(m, S));
  },
  bot(m, S, i) {
    const b = S.b[i]; if (!b.alive) return;
    const cur = this.tileAt(S, b.x, b.y);
    if (S.state[cur] !== 0 || !b.tgt || S.state[b.tgt] !== 0) {
      let best = cur, bd = 1e9;
      for (let k = 0; k < 60; k++) if (S.state[k] === 0) {
        const cx = (k % 10 + 0.5) * S.tw, cy = 40 + (Math.floor(k / 10) + 0.5) * S.th, d = dist(cx, cy, b.x, b.y) + Math.random() * 30;
        if (d < bd) { bd = d; best = k; }
      }
      b.tgt = best;
    }
    const cx = (b.tgt % 10 + 0.5) * S.tw, cy = 40 + (Math.floor(b.tgt / 10) + 0.5) * S.th;
    MGH.aim(m, i, cx, cy, b, 20);
  },
  score(m, S) { return S.b.map(b => b.alive ? 1000 : b.outT); },
  fmt(s) { return s >= 1000 ? 'Survived' : `out at ${s.toFixed(1)}s`; },
  hud(m, S, i) { return S.b[i].alive ? 'alive' : 'out'; },
  draw(m, S, g) {
    MGH.scene(g, 'lava', m.t);
    for (let k = 0; k < 60; k++) {
      const x = (k % 10) * S.tw, y = 40 + Math.floor(k / 10) * S.th, s = S.state[k], w = S.tw - 4, h = S.th - 4;
      if (s === 2) {
        g.fillStyle = MGH.grad(g, y, y + h, ['#ffd34d', '#ff5a1f', '#a81e08']); g.fillRect(x + 2, y + 2, w, h);
        for (let f = 0; f < 3; f++) MGH.flame(g, x + 2 + w * (0.22 + f * 0.28), y + h - 4, 0.55 + 0.15 * Math.sin(m.t * 7 + k + f), m.t, k * 3 + f);
        for (let f = 0; f < 2; f++) { const ph = (m.t * 0.8 + f * 0.5 + k * 0.13) % 1; g.fillStyle = `rgba(60,40,40,${0.35 * (1 - ph)})`; g.beginPath(); g.arc(x + w * (0.3 + f * 0.4), y + h * 0.3 - ph * 60, 10 + ph * 14, 0, 7); g.fill(); }
        if (Math.random() < 0.08) MGH.burst(x + S.tw / 2, y + S.th / 2, ['#ffd34d', '#ff8a3d'], 1, { speed: 60, up: 80, life: 0.6, size: 2 });
      } else {
        const warn = s === 1, pul = warn ? 0.5 + 0.5 * Math.sin(m.t * 26) : 0;
        g.fillStyle = MGH.grad(g, y, y + h, warn ? [`rgb(${120 + pul * 120},${50 + pul * 60},30)`, '#3a1a10'] : ((k + Math.floor(k / 10)) % 2 ? ['#4a3a34', '#2a201c'] : ['#433430', '#251c18']));
        g.fillRect(x + 2, y + 2, w, h);
        if (S.cool[k] > 0) { g.fillStyle = `rgba(255,${100 + S.cool[k] * 80},40,${S.cool[k] * 0.55})`; g.fillRect(x + 2, y + 2, w, h); }
        if (warn) { const heat = Math.min(1, S.warnT / 1.1); MGH.glow(g, x + w / 2, y + h / 2, 60 + heat * 30, `rgba(255,120,40,${0.2 + heat * 0.35})`); for (let f = 0; f < 3; f++) { const ph = (m.t * (1.5 + heat * 2) + f / 3 + k * 0.17) % 1; g.fillStyle = `rgba(255,${180 + f * 20},80,${(1 - ph) * (0.5 + heat * 0.5)})`; g.beginPath(); g.arc(x + w * (0.25 + f * 0.25) + Math.sin(ph * 9 + k) * 6, y + h - ph * h * 0.9, 2.5, 0, 7); g.fill(); } }
        g.strokeStyle = warn ? `rgba(255,${150 + pul * 100},60,${0.5 + pul * 0.5})` : 'rgba(255,90,30,0.25)'; g.lineWidth = warn ? 3 : 1.5;
        g.beginPath(); g.moveTo(x + w * 0.2, y + 6); g.lineTo(x + w * 0.45, y + h * 0.5); g.lineTo(x + w * 0.35, y + h - 4); g.moveTo(x + w * 0.45, y + h * 0.5); g.lineTo(x + w * 0.85, y + h * 0.4); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x + 2, y + 2, w, 6);
      }
    }
    S.b.forEach((b, i) => {
      if (b.alive) { const hot = S.state[this.tileAt(S, b.x, b.y)] === 1, hop = hot ? Math.abs(Math.sin(m.t * 18 + i)) * 10 : 0; MGH.shadow(g, b.x, b.y + b.r * 1.2, b.r, 0.35); g.save(); g.translate(0, -hop); MGH.drawBody(g, b, m.players[i], '', hot ? 'scared' : null); g.restore(); if (hot) for (let q = 0; q < 2; q++) MGH.text(g, '💦', b.x + (q ? 22 : -22), b.y - 40 - hop, 12, '#fff'); }
      else { const k = Math.min(1, (m.t - b.outT) / 1.6); if (k < 1) { g.globalAlpha = 1 - k; g.fillStyle = 'rgba(80,70,70,0.6)'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(b.x + Math.sin(k * 8 + q) * 14, b.y - k * 120 - q * 10, 10 + q * 3, 0, 7); g.fill(); } Char.draw(g, b.x, b.y - 40 - k * 140, 16, m.players[i].el.id, m.players[i].color, { headOnly: true, mood: 'dizzy', seed: i * 1.7, alpha: 0.7, noShadow: true }); g.globalAlpha = 1; } }
    });
  },
});

// 10 ---------------------------------------------------------------- Gale Sumo
MG.def({
  id: 'sumo', name: 'Gale Sumo', type: 'Arena', controls: 'Move + dash', dur: 45,
  how: 'Dash into rivals to knock them off a ring that keeps shrinking. The dash recharges in 2 seconds.',
  wins: 'Last one in the ring.',
  init(m, S) {
    S.cx = 640; S.cy = 385; S.rad = 310;
    S.b = [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + Math.PI / 4; return Object.assign(MGH.body(640 + Math.cos(a) * 180, 385 + Math.sin(a) * 180, 32), { cd: 0, outT: 0, dash: 0 }); });
  },
  update(m, S, dt) {
    S.rad = Math.max(110, 310 - m.t * 5);
    S.b.forEach((b, i) => {
      if (!b.alive) return;
      const a = m.axis(i); MGH.steer(b, a.x, a.y, dt, 1400, 260, 2.2);
      b.cd -= dt; b.dash -= dt;
      if (m.pressed(i, 'a') && b.cd <= 0) { b.vx += b.face.x * 720; b.vy += b.face.y * 720; b.cd = 2; b.dash = 0.3; MGH.burst(b.x - b.face.x * 20, b.y - b.face.y * 20, '#ffffff', 10, { speed: 160 }); if (!m.bot(i)) Sfx.tone(300, 0.15, 'sawtooth', 0.05, 300); }
      b.x += b.vx * dt; b.y += b.vy * dt;
      const v = Math.hypot(b.vx, b.vy); if (v > 900) { b.vx *= 900 / v; b.vy *= 900 / v; }
    });
    MGH.collide(S.b, 1.6);
    S.b.forEach((b, i) => { if (b.alive && dist(b.x, b.y, S.cx, S.cy) > S.rad + 8) { b.alive = false; b.outT = m.t; Sfx.boom(); MGH.burst(b.x, b.y, [m.players[i].color, '#fff'], 30, { speed: 400 }); MGH.shake(10); MGH.pop('OUT!', b.x, b.y - 30, '#fff', 34); } });
    if (S.b.filter(b => b.alive).length <= 1) m.finish(this.score(m, S));
  },
  bot(m, S, i) {
    const b = S.b[i]; if (!b.alive) return;
    const dc = dist(b.x, b.y, S.cx, S.cy);
    const v = m.vin[i]; v.a = false;
    if (dc > S.rad * 0.7) { MGH.aim(m, i, S.cx, S.cy, b); return; }
    const t = MGH.nearest(b, S.b);
    if (!t) return;
    MGH.aim(m, i, t.x + (t.x - S.cx) * 0.2, t.y + (t.y - S.cy) * 0.2, b);
    if (dist(b.x, b.y, t.x, t.y) < 150 && b.cd <= 0 && Math.random() < 0.08) v.a = true;
  },
  score(m, S) { return S.b.map(b => b.alive ? 1000 : b.outT); },
  fmt(s) { return s >= 999 ? 'Last standing' : `out at ${s.toFixed(1)}s`; },
  hud(m, S, i) { return S.b[i].alive ? (S.b[i].cd > 0 ? 'recharging' : 'dash ready') : 'out'; },
  draw(m, S, g) {
    MGH.scene(g, 'sky', m.t); MGH.crowd(g, m.t, 600, 30, ['#6a8ac8', '#8a6ab8', '#c87a6a', '#6ab88a']);
    // floating stone arena
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(S.cx, S.cy + 40, S.rad * 1.02, S.rad * 0.92, 0, 0, 7); g.fill();
    g.fillStyle = '#6a5a4a'; g.beginPath(); g.ellipse(S.cx, S.cy + 22, S.rad, S.rad * 0.98, 0, 0, 7); g.fill();
    const gr = g.createRadialGradient(S.cx - S.rad * 0.3, S.cy - S.rad * 0.3, 20, S.cx, S.cy, S.rad);
    gr.addColorStop(0, '#f4fbff'); gr.addColorStop(1, '#bfd8ea'); g.fillStyle = gr; g.beginPath(); g.arc(S.cx, S.cy, S.rad, 0, 7); g.fill();
    g.strokeStyle = '#2a7fa8'; g.lineWidth = 10; g.stroke();
    g.strokeStyle = 'rgba(42,127,168,0.35)'; g.lineWidth = 3; g.beginPath(); g.arc(S.cx, S.cy, S.rad * 0.55, 0, 7); g.stroke();
    MGH.emoji(g, '🌀', S.cx, S.cy, 60, m.t * 0.6);
    for (let k = 0; k < 14; k++) { const a = m.t * 1.4 + k * 0.45; g.strokeStyle = `rgba(255,255,255,${0.25 + 0.2 * Math.sin(k)})`; g.lineWidth = 3; g.beginPath(); g.arc(S.cx, S.cy, S.rad + 24 + (k % 5) * 12, a, a + 0.5); g.stroke(); }
    S.b.forEach((b, i) => { if (b.alive) { MGH.shadow(g, b.x, b.y + b.r * 1.25, b.r, 0.3); if (b.dash > 0) for (let s = 1; s < 4; s++) { g.globalAlpha = 0.15; g.fillStyle = m.players[i].color; g.beginPath(); g.arc(b.x - b.vx * 0.02 * s, b.y - b.vy * 0.02 * s, b.r, 0, 7); g.fill(); g.globalAlpha = 1; } MGH.drawBody(g, b, m.players[i], b.dash > 0 ? '💨' : '', dist(b.x, b.y, S.cx, S.cy) > S.rad - 45 ? 'scared' : (b.dash > 0 ? 'angry' : null)); } });
  },
});
