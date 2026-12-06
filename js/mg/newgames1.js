'use strict';
// New games (part 1): Mole Mallet (duel).
(function () {
  const H = MGH;
  const TAU = Math.PI * 2;
  const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  // ====================================================================== MOLE MALLET — a whack-a-mole duel on one shared garden
  const HOLES = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) HOLES.push({ x: 310 + c * 220 + (r % 2) * 0, y: 250 + r * 150 });
  const mole = (g, x, y, up, kind, t, bonk, seed) => {
    // body peeks up out of the hole; clipped by the hole mouth
    const h = up * 74;
    g.save(); g.beginPath(); g.rect(x - 60, y - 130, 120, 130 + 6); g.clip();
    g.translate(x, y - h + 70);
    const col = kind === 'gold' ? ['#fff0a0', '#ffc62a', '#b07a10'] : kind === 'bomb' ? ['#7a7a8a', '#4a4a5a', '#2a2a34'] : ['#c8946a', '#9a6a44', '#6a4428'];
    const gr = g.createRadialGradient(-12, -46, 4, 0, -30, 52); gr.addColorStop(0, col[0]); gr.addColorStop(0.55, col[1]); gr.addColorStop(1, col[2]); g.fillStyle = gr;
    g.beginPath(); g.ellipse(0, -28, 34, 44, 0, 0, TAU); g.fill();
    g.fillStyle = kind === 'gold' ? '#fff6d0' : '#f4d8b8'; g.beginPath(); g.ellipse(0, -10, 22, 24, 0, 0, TAU); g.fill();
    // ears
    g.fillStyle = col[1]; g.beginPath(); g.arc(-24, -62, 9, 0, TAU); g.arc(24, -62, 9, 0, TAU); g.fill(); g.fillStyle = '#e8a0a0'; g.beginPath(); g.arc(-24, -62, 4.5, 0, TAU); g.arc(24, -62, 4.5, 0, TAU); g.fill();
    // face
    if (bonk > 0) { g.strokeStyle = '#2a1a10'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 12 - 5, -42); g.lineTo(s * 12 + 5, -34); g.moveTo(s * 12 + 5, -42); g.lineTo(s * 12 - 5, -34); g.stroke(); }
      for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; H.text(g, '★', Math.cos(a) * 30, -86 + Math.sin(a) * 8, 14, '#ffe680', 'center', 'bold'); } }
    else { g.fillStyle = '#1a1018'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 12, -38, 5.5, 7, 0, 0, TAU); g.fill(); } g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 12 + 2, -41, 2.2, 0, TAU); g.fill(); } }
    g.fillStyle = '#ff7a9a'; g.beginPath(); g.ellipse(0, -24, 8, 6, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(-2, -26, 2, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.fillRect(-5, -16, 4, 7); g.fillRect(1, -16, 4, 7);
    g.fillStyle = 'rgba(255,120,140,0.45)'; g.beginPath(); g.arc(-22, -24, 6, 0, TAU); g.arc(22, -24, 6, 0, TAU); g.fill();
    if (kind === 'bomb') { // a grumpy mole in a bomb helmet with a lit fuse
      g.fillStyle = '#2a2a34'; g.beginPath(); g.arc(0, -52, 30, Math.PI, 0); g.fill(); g.fillStyle = '#4a4a5a'; g.fillRect(-32, -54, 64, 7);
      g.strokeStyle = '#c8a060'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -82); g.quadraticCurveTo(8, -94, 14, -92); g.stroke(); H.glow(g, 14, -92, 12, 'rgba(255,190,60,0.9)');
      g.strokeStyle = '#1a1018'; g.lineWidth = 3; g.beginPath(); g.moveTo(-18, -48); g.lineTo(-6, -44); g.moveTo(18, -48); g.lineTo(6, -44); g.stroke(); }
    if (kind === 'gold') { g.fillStyle = '#ffe680'; g.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * TAU / 5, b = a + TAU / 10; g.lineTo(Math.cos(a) * 14, -78 + Math.sin(a) * 14); g.lineTo(Math.cos(b) * 6, -78 + Math.sin(b) * 6); } g.fill(); }
    // little paws on the rim
    g.fillStyle = col[1]; g.beginPath(); g.ellipse(-26, 2, 10, 7, 0, 0, TAU); g.ellipse(26, 2, 10, 7, 0, 0, TAU); g.fill();
    g.restore();
  };
  const mallet = (g, x, y, col, swing, name) => {
    g.save(); g.translate(x, y); g.rotate(-0.5 + swing * 1.2);
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(6, 4, 12, 90);
    g.fillStyle = '#c89a5a'; g.fillRect(-5, 0, 10, 92); g.fillStyle = '#a07040'; g.fillRect(-5, 70, 10, 22);
    const gr = g.createLinearGradient(-40, -26, -40, 26); gr.addColorStop(0, Char.shade(col, 0.35)); gr.addColorStop(1, Char.shade(col, -0.3)); g.fillStyle = gr; H.rr(g, -40, -24, 80, 48, 12); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; H.rr(g, -34, -20, 68, 10, 5); g.fill();
    g.fillStyle = Char.shade(col, -0.45); g.fillRect(-42, -24, 8, 48); g.fillRect(34, -24, 8, 48);
    g.restore();
    H.text(g, name, x, y - 40, 15, '#fff', 'center', 'bold');
  };
  MG.def({
    id: 'molemallet', name: 'Mole Mallet', type: 'Duel', mode: 'duel', controls: 'Move + A', dur: 45,
    rows: [['pad', 'Move your mallet'], ['a', 'WHACK!']],
    how: 'Whack the moles before your rival does! Brown +1, gold +3, bomb moles −2. Whack an empty hole and your mallet gets stuck. First to 25.',
    wins: 'First to 25 points, or the most when time runs out.',
    init(m, S) {
      S.d = DU.pair(m); S.sc = [0, 0];
      S.h = HOLES.map(p => ({ x: p.x, y: p.y, st: 'down', t: R.range(0.3, 2.2), up: 0, kind: 'mole', bonk: 0, life: 1 }));
      S.p = [0, 1].map(j => ({ x: j ? 860 : 420, y: 420, sw: 0, cd: 0, stuck: 0 }));
    },
    spawn(S, h, t) {
      const r = Math.random(), late = Math.min(1, t / 40);
      h.kind = r < 0.12 ? 'gold' : r < 0.3 + late * 0.08 ? 'bomb' : 'mole';
      h.st = 'rise'; h.up = 0; h.life = h.kind === 'gold' ? R.range(0.55, 0.8) : R.range(0.9, 1.5) - late * 0.3; h.bonk = 0;
    },
    update(m, S, dt) {
      S.h.forEach(h => {
        h.bonk = Math.max(0, h.bonk - dt);
        if (h.st === 'down') { h.t -= dt; h.up = Math.max(0, h.up - dt * 6); if (h.t <= 0 && S.h.filter(q => q.st !== 'down').length < 3) this.spawn(S, h, m.t); else if (h.t <= 0) h.t = R.range(0.3, 0.9); }
        else if (h.st === 'rise') { h.up = Math.min(1, h.up + dt * 7); if (h.up >= 1) h.st = 'up'; }
        else if (h.st === 'up') { h.life -= dt; if (h.life <= 0) { h.st = 'down'; h.t = R.range(0.9, 2.4); } }
        else if (h.st === 'hit') { if (h.bonk <= 0) { h.st = 'down'; h.t = R.range(1, 2.6); } }
      });
      (Math.random() < 0.5 ? [0, 1] : [1, 0]).forEach(j => {
        const P = S.p[j], i = S.d[j], a = m.axis(i);
        P.sw = Math.max(0, P.sw - dt * 5); P.cd -= dt; P.stuck = Math.max(0, P.stuck - dt);
        if (P.stuck <= 0) { P.x = clamp(P.x + a.x * 760 * dt, 200, 1080); P.y = clamp(P.y + a.y * 760 * dt, 170, 600); }
        if (m.pressed(i, 'a') && P.cd <= 0 && P.stuck <= 0) {
          P.sw = 1; P.cd = 0.22;
          const h = S.h.filter(q => dist(q.x, q.y - 40, P.x, P.y) < 62).sort((p, q) => dist(p.x, p.y - 40, P.x, P.y) - dist(q.x, q.y - 40, P.x, P.y))[0];
          if (h && (h.st === 'up' || (h.st === 'rise' && h.up > 0.45))) {
            const v = h.kind === 'gold' ? 3 : h.kind === 'bomb' ? -2 : 1; S.sc[j] = Math.max(0, S.sc[j] + v);
            h.st = 'hit'; h.bonk = 0.55; h.up = Math.max(h.up, 0.7);
            if (h.kind === 'bomb') { H.burst(h.x, h.y - 40, ['#ff8a3d', '#ffd34d', '#333'], 26, { speed: 300 }); H.shake(6); Sfx.boom ? Sfx.boom() : Sfx.thud(); P.stuck = 0.6; }
            else { H.burst(h.x, h.y - 50, h.kind === 'gold' ? ['#ffe680', '#fff'] : ['#fff', '#c8946a'], 14, { speed: 220 }); Sfx.tone(h.kind === 'gold' ? 1100 : 700, 0.08, 'square', 0.05, 300); if (h.kind === 'gold') Sfx.coin(); }
            H.pop(v > 0 ? '+' + v : String(v), h.x, h.y - 110, v > 0 ? (j ? '#8fd0ff' : '#ff9a8a') : '#ff5a5a', 30);
            if (S.sc[j] >= 25) m.finish(this.score(m, S));
          } else if (h) { P.stuck = 0.45; Sfx.tone(160, 0.1, 'square', 0.04); H.burst(h.x, h.y, ['#8a5a32', '#5a3a1a'], 8, { speed: 120 }); }
        }
      });
    },
    bot(m, S, i, dt) {
      const j = S.d.indexOf(i), v = m.vin[i]; v.a = false; v.ax = 0; v.ay = 0; if (j < 0) return;
      const P = S.p[j]; P.react = (P.react || 0) - dt;
      const live = S.h.filter(h => (h.st === 'up' || h.st === 'rise') && h.kind !== 'bomb');
      if (!P.tgt || !live.includes(P.tgt)) { if (P.react > 0) return; P.tgt = live.sort((a, b) => (dist(a.x, a.y, P.x, P.y) - (a.kind === 'gold' ? 220 : 0)) - (dist(b.x, b.y, P.x, P.y) - (b.kind === 'gold' ? 220 : 0)))[0]; P.react = R.range(0.2, 0.45); }
      if (!P.tgt) return;
      const tx = P.tgt.x, ty = P.tgt.y - 40, d = dist(tx, ty, P.x, P.y);
      if (d > 14) { v.ax = (tx - P.x) / d; v.ay = (ty - P.y) / d; }
      if (d < 34 && P.cd <= 0 && (P.tgt.st === 'up' || P.tgt.up > 0.6) && Math.random() < 0.5) { v.a = !m.prev[i].a; if (v.a) P.tgt = null; }
    },
    score(m, S) { return DU.scores(m, S.sc[0], S.sc[1]); },
    fmt(s) { return s < 0 ? 'watching' : `${s} pts`; },
    hud(m, S, i) { const j = S.d.indexOf(i); return j < 0 ? '👀 watching' : `🔨 ${S.sc[j]}`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('molemallet_bg', b => {
        GX.vfill(b, 0, 40, 1280, 200, ['#8ad0ff', '#c8ecff']);
        for (let k = 0; k < 5; k++) H.cloud(b, 120 + k * 260, 80 + (k % 2) * 30, 24);
        b.fillStyle = '#7ab85a'; b.beginPath(); b.moveTo(0, 200); for (let x = 0; x <= 1280; x += 40) b.lineTo(x, 170 + Math.sin(x * 0.01) * 14); b.lineTo(1280, 240); b.lineTo(0, 240); b.fill();
        // picket fence
        for (let x = 0; x < 1280; x += 34) { b.fillStyle = '#fff8ee'; b.beginPath(); b.moveTo(x + 4, 230); b.lineTo(x + 4, 186); b.lineTo(x + 15, 176); b.lineTo(x + 26, 186); b.lineTo(x + 26, 230); b.fill(); b.fillStyle = 'rgba(0,0,0,0.08)'; b.fillRect(x + 21, 186, 5, 44); }
        b.fillStyle = '#f0e4d4'; b.fillRect(0, 196, 1280, 8); b.fillRect(0, 216, 1280, 8);
        GX.vfill(b, 0, 230, 1280, 490, ['#6cc04a', '#4aa03a']);
        for (let k = 0; k < 600; k++) { b.fillStyle = k % 2 ? 'rgba(30,90,20,0.25)' : 'rgba(200,255,150,0.18)'; b.fillRect(H.hash(k * 3) * 1280, 230 + H.hash(k * 7) * 490, 2, 5); }
        for (let k = 0; k < 26; k++) { const x = H.hash(k + 50) * 1280, y = 240 + H.hash(k + 80) * 470; b.fillStyle = ['#ff8ab0', '#ffe066', '#ffffff', '#b08aff'][k % 4]; for (let q = 0; q < 5; q++) { b.beginPath(); b.arc(x + Math.cos(q * 1.26) * 5, y + Math.sin(q * 1.26) * 5, 3.5, 0, TAU); b.fill(); } b.fillStyle = '#ffd030'; b.beginPath(); b.arc(x, y, 3, 0, TAU); b.fill(); }
        HOLES.forEach(p => { b.fillStyle = '#8a5a32'; b.beginPath(); b.ellipse(p.x, p.y + 4, 74, 30, 0, 0, TAU); b.fill(); b.fillStyle = '#6a4224'; b.beginPath(); b.ellipse(p.x, p.y + 2, 60, 22, 0, 0, TAU); b.fill(); b.fillStyle = '#1e120a'; b.beginPath(); b.ellipse(p.x, p.y, 48, 16, 0, 0, TAU); b.fill(); });
      }));
      S.h.forEach(h => { if (h.up > 0.02) mole(g, h.x, h.y, h.up, h.kind, t, h.bonk, h.x); // front lip of the hole over the mole
        g.fillStyle = '#7a4c2a'; g.beginPath(); g.ellipse(h.x, h.y + 6, 60, 12, 0, 0, Math.PI); g.fill(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(h.x, h.y + 10, 52, 6, 0, 0.2, Math.PI - 0.2); g.fill(); });
      // the two duelists stand at the front corners, cheering on their mallets
      S.d.forEach((i, j) => { const x = j ? 1180 : 100, P = S.p[j], p = m.players[i]; H.shadow(g, x, 700, 34, 0.3); H.av(g, m, i, x, 690, 30, P.stuck > 0 ? 'hurt' : P.sw > 0.5 ? 'cheer' : 'determined', { look: { x: (P.x - x) / 500, y: -0.6 } });
        g.fillStyle = 'rgba(20,24,40,0.85)'; H.rr(g, j ? 1000 : 60, 56, 220, 60, 14); g.fill(); g.strokeStyle = p.color; g.lineWidth = 3; g.stroke();
        H.text(g, p.name, j ? 1070 : 130, 93, 19, p.color, 'center', 'bold'); H.text(g, String(S.sc[j]), j ? 1170 : 230, 99, 32, '#ffe680', 'center', 'bold'); });
      S.d.forEach((i, j) => { const P = S.p[j]; if (P.stuck > 0) { g.strokeStyle = 'rgba(255,90,90,0.8)'; g.lineWidth = 3; g.beginPath(); g.arc(P.x, P.y + 30, 28, 0, TAU * (P.stuck / 0.6)); g.stroke(); } mallet(g, P.x + 30, P.y - 10, m.players[i].color, P.sw, m.players[i].name); });
      const left = Math.max(0, 45 - t); g.fillStyle = 'rgba(30,50,30,0.75)'; H.rr(g, 580, 66, 120, 42, 16); g.fill(); H.text(g, `⏱ ${Math.ceil(left)}`, 640, 96, 26, '#fff', 'center', 'bold');
    },
  });

})();
