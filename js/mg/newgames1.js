'use strict';
// New games (part 1): Mole Mallet (duel), Lighthouse Smugglers (1 vs 3), Bumper Bash (free-for-all), Crystal Relay (2 vs 2).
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

  // ====================================================================== LIGHTHOUSE SMUGGLERS — 1 keeper sweeps the beam, 3 smugglers row crates to the caves
  const LH = { x: 640, y: 150 }, SHIP = { x: 640, y: 660 }, CAVES = [{ x: 110, y: 210 }, { x: 1170, y: 210 }], ROCKS = [{ x: 330, y: 420, r: 46 }, { x: 950, y: 430, r: 50 }, { x: 640, y: 470, r: 38 }, { x: 470, y: 300, r: 30 }, { x: 820, y: 300, r: 32 }, { x: 200, y: 560, r: 34 }, { x: 1080, y: 570, r: 36 }];
  const GOAL = 8, BEAM = 760;
  const segHitsCircle = (x0, y0, x1, y1, c) => { const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, t = clamp(((c.x - x0) * dx + (c.y - y0) * dy) / L2, 0, 1), px = x0 + dx * t - c.x, py = y0 + dy * t - c.y; return px * px + py * py < c.r * c.r; };
  MG.def({
    id: 'lighthouse', name: 'Lighthouse Smugglers', type: 'Hide', mode: '1v3', controls: 'Move + A', dur: 75,
    rows: [['pad', 'Keeper: turn the beam · Smugglers: row'], ['a', 'Keeper: flare (wide beam) · Smugglers: grab a crate at the ship']],
    how: 'Smugglers: grab crates at the ship (A) and row them to a cave — 8 crates wins. Hide in rock shadows! Keeper: sweep the beam; A = wide flare.',
    wins: 'Smugglers: deliver 8 crates. Keeper: stop them until time runs out.',
    init(m, S) {
      S.keep = [0, 1, 2, 3].find(i => m.teamOf(i) === 0); if (S.keep === undefined) S.keep = 0;
      S.ang = Math.PI / 2; S.flare = 0; S.fcd = 0; S.crates = 0; S.catches = 0; S.win = -1;
      S.b = [0, 1, 2, 3].map(i => Object.assign(H.body(SHIP.x - 120 + i * 80, SHIP.y - 70, 24), { carry: false, lit: 0, stun: 0, home: 0 }));
    },
    cone(S) { return S.flare > 0 ? 0.34 : 0.17; },
    litAt(S, x, y) {
      const d = dist(x, y, LH.x, LH.y); if (d > BEAM || y < LH.y) return false;
      if (Math.abs(angDiff(Math.atan2(y - LH.y, x - LH.x), S.ang)) > this.cone(S)) return false;
      return !ROCKS.some(r => segHitsCircle(LH.x, LH.y, x, y, r));
    },
    update(m, S, dt) {
      const k = S.keep, a = m.axis(k);
      S.fcd -= dt; S.flare = Math.max(0, S.flare - dt);
      S.ang = clamp(S.ang - a.x * 1.35 * dt * (S.flare > 0 ? 0.6 : 1), 0.12, Math.PI - 0.12);
      if (m.pressed(k, 'a') && S.fcd <= 0) { S.flare = 0.9; S.fcd = 4.5; Sfx.tone(300, 0.3, 'triangle', 0.05, 600); }
      S.b.forEach((b, i) => {
        if (i === k) return;
        b.stun = Math.max(0, b.stun - dt);
        const ax = b.stun > 0 ? { x: 0, y: 0 } : m.axis(i);
        H.steer(b, ax.x, ax.y, dt, 900, b.carry ? 150 : 185, 2.6); H.integrate(b, dt, 30, 150, 1250, 700);
        ROCKS.forEach(r => { const d = dist(b.x, b.y, r.x, r.y), min = r.r + b.r; if (d < min) { const nx = (b.x - r.x) / d, ny = (b.y - r.y) / d; b.x = r.x + nx * min; b.y = r.y + ny * min; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= nx * vn; b.vy -= ny * vn; } } });
        if (dist(b.x, b.y, LH.x, LH.y + 20) < 90) { const d = dist(b.x, b.y, LH.x, LH.y + 20) || 1; b.x = LH.x + (b.x - LH.x) / d * 90; b.y = LH.y + 20 + (b.y - LH.y - 20) / d * 90; }
        if (!b.carry && b.stun <= 0 && dist(b.x, b.y, SHIP.x, SHIP.y) < 150 && (m.pressed(i, 'a') || m.bot(i))) { b.carry = true; if (!m.bot(i)) Sfx.click(); }
        if (b.carry) CAVES.forEach(c => { if (dist(b.x, b.y, c.x, c.y) < 70) { b.carry = false; S.crates++; H.pop('+1 📦', c.x, c.y - 60, '#ffe680', 28); Sfx.coin(); if (S.crates >= GOAL) { S.win = 1; m.finish(this.score(m, S)); } } });
        // in the light: a moment to escape, then caught
        if (b.stun <= 0 && this.litAt(S, b.x, b.y)) { b.lit += dt; if (b.lit > 0.4) { b.lit = 0; b.stun = 1.3; S.catches++; if (b.carry) { b.carry = false; H.pop('crate lost!', b.x, b.y - 50, '#ff8a8a', 22); } H.burst(b.x, b.y, ['#fff6c0', '#ffe680'], 18, { speed: 200 }); Sfx.whistle ? Sfx.whistle() : Sfx.bad(); b.home = 1; } }
        else b.lit = Math.max(0, b.lit - dt * 2);
        if (b.home > 0) { b.home -= dt; if (b.home <= 0) { b.x = SHIP.x + R.range(-160, 160); b.y = SHIP.y - 80; b.vx = b.vy = 0; } }
      });
      H.collide(S.b.filter((b, i) => i !== k), 0.6);
    },
    bot(m, S, i, dt) {
      const v = m.vin[i]; v.a = false;
      if (i === S.keep) { // sweep toward the most valuable boat, with some lag
        const tg = S.b.map((b, j) => ({ b, j })).filter(o => o.j !== i && o.b.stun <= 0).sort((p, q) => (q.b.carry - p.b.carry) * 300 + dist(p.b.x, p.b.y, LH.x, LH.y) * 0.3 - dist(q.b.x, q.b.y, LH.x, LH.y) * 0.3)[0];
        S.botAim = S.botAim === undefined ? S.ang : S.botAim; S.botT = (S.botT || 0) - dt;
        if (tg && S.botT <= 0) { S.botAim = Math.atan2(tg.b.y - LH.y, tg.b.x - LH.x) + R.range(-0.15, 0.15); S.botT = R.range(0.35, 0.7); }
        const d = angDiff(S.botAim, S.ang); v.ax = Math.abs(d) < 0.04 ? 0 : -Math.sign(d) * Math.min(1, Math.abs(d) * 4);
        if (tg && tg.b.carry && Math.abs(angDiff(Math.atan2(tg.b.y - LH.y, tg.b.x - LH.x), S.ang)) < 0.45 && S.fcd <= 0 && Math.random() < 0.02) v.a = true;
        return; }
      const b = S.b[i]; if (b.stun > 0) { v.ax = v.ay = 0; return; }
      let tx, ty;
      if (!b.carry) { tx = SHIP.x + (i - 1.5) * 50; ty = SHIP.y - 60; }
      else { const c = b.cave || (b.cave = CAVES[dist(b.x, b.y, CAVES[0].x, CAVES[0].y) < dist(b.x, b.y, CAVES[1].x, CAVES[1].y) ? 0 : 1]); tx = c.x; ty = c.y; }
      if (!b.carry) b.cave = null;
      // the beam is coming: duck into a rock's shadow (briefly), otherwise slip sideways out of its path
      const myA = Math.atan2(b.y - LH.y, b.x - LH.x), da = angDiff(myA, S.ang), hid = ROCKS.some(r => segHitsCircle(LH.x, LH.y, b.x, b.y, r));
      b.wait = b.wait || 0; b.run = Math.max(0, (b.run || 0) - dt);
      if (b.run <= 0 && Math.abs(da) < 0.5 && dist(b.x, b.y, LH.x, LH.y) < BEAM) {
        if (hid && b.wait < 1.2) { b.wait += dt; v.ax = v.ay = 0; return; }
        if (hid) { b.wait = 0; b.run = R.range(1.5, 2.5); }
        const r = ROCKS.slice().sort((p, q) => dist(p.x, p.y, b.x, b.y) - dist(q.x, q.y, b.x, b.y))[0];
        const d = dist(r.x, r.y, LH.x, LH.y), sx = r.x + (r.x - LH.x) / d * (r.r + 28), sy = r.y + (r.y - LH.y) / d * (r.r + 28);
        if (!hid && dist(sx, sy, b.x, b.y) < 130) { tx = sx; ty = sy; }
        else if (!hid) { const sg = Math.sign(da) || 1; tx = b.x + Math.cos(myA + Math.PI / 2 * sg) * 200; ty = b.y + Math.sin(myA + Math.PI / 2 * sg) * 200; }
      } else b.wait = Math.max(0, b.wait - dt * 0.5);
      // steer around rocks on the way
      { let dx = tx - b.x, dy = ty - b.y; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
        ROCKS.forEach(r => { const rx = r.x - b.x, ry = r.y - b.y, along = rx * dx + ry * dy, lat = -rx * dy + ry * dx; if (along > 0 && along < r.r + 90 && Math.abs(lat) < r.r + 30) { const s2 = lat > 0 ? -1 : 1, px = -dy, py = dx; dx += px * s2 * 1.3; dy += py * s2 * 1.3; } });
        tx = b.x + dx * 100; ty = b.y + dy * 100; }
      H.aim(m, i, tx, ty, b, 10);
    },
    score(m, S) { const smug = S.crates >= GOAL; return [0, 1, 2, 3].map(i => (i === S.keep ? (smug ? 0 : 1) : (smug ? 1 : 0))); },
    fmt(s) { return s ? 'won' : '—'; },
    hud(m, S, i) { return i === S.keep ? `🔦 ${S.catches} caught` : `📦 ${S.crates}/${GOAL}`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('lighthouse_bg', b => {
        GX.vfill(b, 0, 40, 1280, 680, ['#0a1430', '#0e2244', '#0a1a36']);
        for (let k = 0; k < 120; k++) { b.fillStyle = `rgba(255,255,255,${0.2 + H.hash(k) * 0.6})`; b.fillRect(H.hash(k + 3) * 1280, 44 + H.hash(k + 7) * 90, 1.5, 1.5); }
        // the moon and its streak on the water
        H.glow(b, 1060, 90, 90, 'rgba(220,230,255,0.25)'); b.fillStyle = '#eef2ff'; b.beginPath(); b.arc(1060, 90, 26, 0, TAU); b.fill();
        for (let k = 0; k < 40; k++) { b.fillStyle = `rgba(200,220,255,${0.05 + H.hash(k) * 0.08})`; b.fillRect(1000 + H.hash(k + 2) * 120, 160 + k * 13, 30 + H.hash(k + 9) * 60, 3); }
        // shoreline cliffs at the top with the two caves
        b.fillStyle = '#1a2230'; b.beginPath(); b.moveTo(0, 40); b.lineTo(1280, 40); b.lineTo(1280, 190); for (let x = 1280; x >= 0; x -= 40) b.lineTo(x, 160 + Math.sin(x * 0.02) * 22 + H.hash(x) * 14); b.closePath(); b.fill();
        b.fillStyle = '#26324a'; for (let x = 0; x < 1280; x += 60) { b.beginPath(); b.moveTo(x, 150 + H.hash(x + 1) * 20); b.lineTo(x + 30, 120 + H.hash(x + 2) * 20); b.lineTo(x + 60, 150 + H.hash(x + 3) * 20); b.fill(); }
        CAVES.forEach(c => { b.fillStyle = '#05070c'; b.beginPath(); b.ellipse(c.x, c.y - 10, 70, 56, 0, Math.PI, 0); b.lineTo(c.x + 70, c.y + 10); b.lineTo(c.x - 70, c.y + 10); b.fill(); H.glow(b, c.x, c.y - 20, 60, 'rgba(255,170,60,0.25)'); });
        // ship at the bottom
        b.fillStyle = '#2a1a12'; b.beginPath(); b.moveTo(380, 690); b.lineTo(900, 690); b.lineTo(860, 720); b.lineTo(420, 720); b.fill();
        b.fillStyle = '#3a2618'; b.fillRect(400, 672, 480, 20); b.strokeStyle = '#4a3a2a'; b.lineWidth = 4; b.beginPath(); b.moveTo(520, 672); b.lineTo(520, 560); b.moveTo(760, 672); b.lineTo(760, 580); b.stroke();
        b.fillStyle = 'rgba(200,190,170,0.25)'; b.beginPath(); b.moveTo(522, 570); b.quadraticCurveTo(600, 600, 522, 660); b.fill();
        for (let k = 0; k < 6; k++) { b.fillStyle = '#8a5a2a'; b.fillRect(560 + (k % 3) * 34, 640 - Math.floor(k / 3) * 26, 30, 24); b.strokeStyle = '#5a3a1a'; b.lineWidth = 2; b.strokeRect(560 + (k % 3) * 34, 640 - Math.floor(k / 3) * 26, 30, 24); }
      }));
      // drifting wave glints
      for (let k = 0; k < 40; k++) { const x = (H.hash(k) * 1400 + t * 12) % 1300 - 10, y = 200 + H.hash(k + 5) * 460; g.strokeStyle = 'rgba(120,170,255,0.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 4, x + 20, y); g.stroke(); }
      // the beam (cone), with rock shadows cut out of it
      const cone = this.cone(S), A0 = S.ang - cone, A1 = S.ang + cone;
      g.save(); g.beginPath(); g.moveTo(LH.x, LH.y); g.arc(LH.x, LH.y, BEAM, A0, A1); g.closePath(); g.clip();
      const gr = g.createRadialGradient(LH.x, LH.y, 20, LH.x, LH.y, BEAM); gr.addColorStop(0, 'rgba(255,250,200,0.75)'); gr.addColorStop(0.6, 'rgba(255,240,170,0.35)'); gr.addColorStop(1, 'rgba(255,240,170,0.05)'); g.fillStyle = gr; g.fillRect(0, 0, 1280, 720);
      ROCKS.forEach(r => { const a = Math.atan2(r.y - LH.y, r.x - LH.x), d = dist(r.x, r.y, LH.x, LH.y), w = Math.asin(Math.min(0.99, r.r / d)), far = BEAM + 40;
        g.fillStyle = 'rgba(10,20,48,0.92)'; g.beginPath(); g.moveTo(r.x + Math.cos(a - Math.PI / 2) * r.r, r.y + Math.sin(a - Math.PI / 2) * r.r); g.lineTo(LH.x + Math.cos(a - w) * far, LH.y + Math.sin(a - w) * far); g.lineTo(LH.x + Math.cos(a + w) * far, LH.y + Math.sin(a + w) * far); g.lineTo(r.x + Math.cos(a + Math.PI / 2) * r.r, r.y + Math.sin(a + Math.PI / 2) * r.r); g.fill(); });
      g.restore();
      ROCKS.forEach((r, k) => { H.rock(g, r.x, r.y, r.r, k * 3, '#4a5468'); g.strokeStyle = 'rgba(200,230,255,0.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(r.x, r.y + r.r * 0.5, r.r + 8, r.r * 0.35, 0, 0.1, Math.PI - 0.1); g.stroke(); });
      // caves: crate tally
      CAVES.forEach(c => { MGH.text(g, '📦', c.x, c.y - 10, 24, '#fff', 'center'); });
      // boats
      S.b.forEach((b, i) => { if (i === S.keep) return; const p = m.players[i], hidden = !this.litAt(S, b.x, b.y);
        g.save(); g.translate(b.x, b.y); const ang = Math.atan2(b.vy, b.vx) || 0, sp = Math.hypot(b.vx, b.vy);
        if (sp > 30) { g.strokeStyle = 'rgba(200,230,255,0.25)'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-Math.cos(ang) * 30 + Math.cos(ang + s * 2.6) * 6, -Math.sin(ang) * 30); g.lineTo(-Math.cos(ang) * 60 + Math.cos(ang + s * 1.9) * 22, -Math.sin(ang) * 60 + Math.sin(ang + s * 1.9) * 22); g.stroke(); } }
        g.rotate(sp > 30 ? ang : 0);
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(3, 6, 38, 17, 0, 0, TAU); g.fill();
        g.fillStyle = '#7a4a26'; g.beginPath(); g.moveTo(-34, -14); g.lineTo(24, -14); g.quadraticCurveTo(42, 0, 24, 14); g.lineTo(-34, 14); g.closePath(); g.fill(); g.strokeStyle = '#4a2a12'; g.lineWidth = 2.5; g.stroke();
        g.fillStyle = p.color; g.fillRect(-34, -3, 58, 6);
        g.strokeStyle = '#c8a070'; g.lineWidth = 3; const ow = Math.sin(t * 8 + i) * 8; g.beginPath(); g.moveTo(-6, -14); g.lineTo(-10 + ow, -34); g.moveTo(-6, 14); g.lineTo(-10 + ow, 34); g.stroke();
        g.restore();
        if (b.carry) { g.fillStyle = '#a8743a'; g.fillRect(b.x + 6, b.y - 14, 22, 18); g.strokeStyle = '#5a3a1a'; g.lineWidth = 2; g.strokeRect(b.x + 6, b.y - 14, 22, 18); }
        if (b.stun > 0) g.globalAlpha = 0.6;
        H.av(g, m, i, b.x - 6, b.y + 2, 15, b.stun > 0 ? 'dizzy' : b.lit > 0.05 ? 'scared' : hidden ? 'determined' : 'nervous', { noFeet: true, look: { x: (b.vx || 0) / 200, y: -0.4 } });
        g.globalAlpha = 1;
        if (b.lit > 0.05) { g.strokeStyle = '#ffec80'; g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y - 30, 26, -Math.PI / 2, -Math.PI / 2 + TAU * (b.lit / 0.4)); g.stroke(); }
        H.text(g, p.name, b.x, b.y + 46, 13, p.color, 'center', 'bold');
      });
      // the lighthouse on its rock
      H.rock(g, LH.x, LH.y + 40, 70, 9, '#3a4458');
      g.fillStyle = '#e8e8f0'; g.beginPath(); g.moveTo(LH.x - 30, LH.y + 40); g.lineTo(LH.x - 20, LH.y - 50); g.lineTo(LH.x + 20, LH.y - 50); g.lineTo(LH.x + 30, LH.y + 40); g.fill();
      g.fillStyle = '#e8323e'; g.beginPath(); g.moveTo(LH.x - 27, LH.y + 10); g.lineTo(LH.x - 24, LH.y - 14); g.lineTo(LH.x + 24, LH.y - 14); g.lineTo(LH.x + 27, LH.y + 10); g.fill(); g.beginPath(); g.moveTo(LH.x - 22, LH.y - 34); g.lineTo(LH.x - 21, LH.y - 46); g.lineTo(LH.x + 21, LH.y - 46); g.lineTo(LH.x + 22, LH.y - 34); g.fill();
      g.fillStyle = '#2a2a34'; g.fillRect(LH.x - 26, LH.y - 56, 52, 8);
      H.glow(g, LH.x, LH.y - 66, S.flare > 0 ? 80 : 46, 'rgba(255,240,170,0.8)'); g.fillStyle = '#fff6c0'; g.fillRect(LH.x - 16, LH.y - 80, 32, 24);
      g.fillStyle = '#e8323e'; g.beginPath(); g.moveTo(LH.x - 22, LH.y - 80); g.lineTo(LH.x, LH.y - 100); g.lineTo(LH.x + 22, LH.y - 80); g.fill();
      H.av(g, m, S.keep, LH.x + 52, LH.y - 46, 16, 'determined', { look: { x: Math.cos(S.ang), y: Math.sin(S.ang) } });
      // HUD
      g.fillStyle = 'rgba(0,0,0,0.6)'; H.rr(g, 280, 50, 250, 40, 14); g.fill();
      H.text(g, `📦 ${S.crates} / ${GOAL}    ⏱ ${Math.ceil(Math.max(0, 75 - t))}`, 405, 78, 21, '#ffe680', 'center', 'bold');
      if (S.fcd > 0) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(LH.x - 30, LH.y + 96, 60, 6); g.fillStyle = '#ffe680'; g.fillRect(LH.x - 30, LH.y + 96, 60 * (1 - S.fcd / 4.5), 6); }
    },
  });

  // ====================================================================== BUMPER BASH — bumper cars: hit rivals from behind for points
  const BR = { x0: 70, y0: 112, x1: 1210, y1: 636 };
  const car = (g, x, y, a, col, spin, t, star) => {
    g.save(); g.translate(x, y); g.rotate(a + spin);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(4, 6, 44, 34, 0, 0, TAU); g.fill();
    g.fillStyle = '#1a1a22'; g.beginPath(); g.ellipse(0, 0, 44, 34, 0, 0, TAU); g.fill(); // rubber bumper
    g.strokeStyle = '#3a3a44'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 40, 30, 0, 0, TAU); g.stroke();
    const gr = g.createLinearGradient(0, -28, 0, 28); gr.addColorStop(0, Char.shade(col, 0.45)); gr.addColorStop(0.5, col); gr.addColorStop(1, Char.shade(col, -0.35)); g.fillStyle = gr;
    g.beginPath(); g.ellipse(0, 0, 36, 26, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(10, -12, 18, 6, -0.2, 0, TAU); g.fill();
    g.fillStyle = '#ffe680'; g.beginPath(); g.arc(30, -10, 4, 0, TAU); g.arc(30, 10, 4, 0, TAU); g.fill(); // headlights
    g.fillStyle = '#ff4a4a'; g.fillRect(-38, -10, 4, 6); g.fillRect(-38, 4, 4, 6);
    g.strokeStyle = '#c8c8d0'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-14, 0); g.stroke();
    g.restore();
    // the pole that reaches up to the ceiling grid, with sparks
    g.strokeStyle = '#9a9aa8'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - Math.cos(a) * 20, y - Math.sin(a) * 20); g.lineTo(x - Math.cos(a) * 20, y - 74); g.stroke();
    if (Math.sin(t * 23 + x) > 0.85) H.glow(g, x - Math.cos(a) * 20, y - 74, 10, 'rgba(160,220,255,0.9)');
    if (star > 0) H.glow(g, x, y, 60, `rgba(255,230,90,${0.25 + 0.15 * Math.sin(t * 12)})`);
  };
  MG.def({
    id: 'bumperbash', name: 'Bumper Bash', type: 'Arena', controls: 'Move + A', dur: 60,
    rows: [['pad', 'Steer and drive'], ['a', 'Turbo bump (recharges)']],
    how: 'Bumper cars! Ram a rival from BEHIND for +2, from the side for +1 — head-on does nothing. A = turbo. Grab the ⭐ for double points.',
    wins: 'Most points when time runs out.',
    init(m, S) {
      S.c = [0, 1, 2, 3].map(i => { const x = i % 2 ? 1000 : 280, y = i < 2 ? 260 : 540; return { x, y, vx: 0, vy: 0, a: i % 2 ? Math.PI : 0, spin: 0, spinT: 0, cd: 0, boost: 0, pts: 0, hitCd: 0, star: 0 }; });
      S.star = null; S.starT = 6;
    },
    update(m, S, dt) {
      S.starT -= dt; if (!S.star && S.starT <= 0) S.star = { x: R.range(250, 1030), y: R.range(220, 600) };
      S.c.forEach((c, i) => {
        c.cd -= dt; c.boost = Math.max(0, c.boost - dt); c.hitCd -= dt; c.star = Math.max(0, c.star - dt);
        c.spinT = Math.max(0, c.spinT - dt); c.spin = c.spinT > 0 ? c.spin + dt * 14 : c.spin * Math.pow(0.001, dt);
        const a = m.axis(i), L = Math.hypot(a.x, a.y);
        if (L > 0.25 && c.spinT <= 0) { const want = Math.atan2(a.y, a.x), d = angDiff(want, c.a); c.a += clamp(d, -4.2 * dt, 4.2 * dt); const fwd = Math.max(0, Math.cos(d)) * Math.min(1, L); c.vx += Math.cos(c.a) * 760 * fwd * dt; c.vy += Math.sin(c.a) * 760 * fwd * dt; }
        if (m.pressed(i, 'a') && c.cd <= 0 && c.spinT <= 0) { c.cd = 2; c.boost = 0.35; c.vx += Math.cos(c.a) * 420; c.vy += Math.sin(c.a) * 420; Sfx.whoosh(false); }
        // grip: velocity slowly lines up with the car's heading (a bit of drift)
        const sp = Math.hypot(c.vx, c.vy), fx = Math.cos(c.a), fy = Math.sin(c.a), along = c.vx * fx + c.vy * fy, side = -c.vx * fy + c.vy * fx;
        const nSide = side * Math.pow(0.04, dt), nAlong = along * Math.pow(c.boost > 0 ? 0.6 : 0.35, dt);
        c.vx = fx * nAlong - fy * nSide; c.vy = fy * nAlong + fx * nSide;
        const max = c.boost > 0 ? 620 : 330; if (sp > max) { c.vx *= max / sp; c.vy *= max / sp; }
        c.x += c.vx * dt; c.y += c.vy * dt;
        if (c.x < BR.x0 + 44) { c.x = BR.x0 + 44; c.vx = Math.abs(c.vx) * 0.7; } if (c.x > BR.x1 - 44) { c.x = BR.x1 - 44; c.vx = -Math.abs(c.vx) * 0.7; }
        if (c.y < BR.y0 + 40) { c.y = BR.y0 + 40; c.vy = Math.abs(c.vy) * 0.7; } if (c.y > BR.y1 - 40) { c.y = BR.y1 - 40; c.vy = -Math.abs(c.vy) * 0.7; }
        if (S.star && dist(c.x, c.y, S.star.x, S.star.y) < 50) { c.star = 7; S.star = null; S.starT = R.range(8, 12); H.pop('⭐ x2!', c.x, c.y - 70, '#ffe680', 26); Sfx.star(); }
      });
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
        const A = S.c[a], B = S.c[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, min = 72;
        if (d >= min) continue;
        const nx = dx / d, ny = dy / d, o = (min - d) / 2; A.x -= nx * o; A.y -= ny * o; B.x += nx * o; B.y += ny * o;
        const rel = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny; if (rel <= 30) continue;
        // who rammed whom: the car driving into the other with its nose
        const aNose = Math.cos(A.a) * nx + Math.sin(A.a) * ny, bNose = -(Math.cos(B.a) * nx + Math.sin(B.a) * ny);
        const hit = (P, Q, pi, qi, sx, sy) => { if (P.hitCd > 0) return; const back = -(Math.cos(Q.a) * sx + Math.sin(Q.a) * sy); // 1 = hit from behind
          const v = back > 0.5 ? 2 : back > -0.4 ? 1 : 0; if (!v) return; const pts = v * (P.star > 0 ? 2 : 1); P.pts += pts; P.hitCd = 0.6; Q.spinT = 0.55; Q.spin = 0;
          H.pop(v === 2 ? `REAR BUMP +${pts}` : `+${pts}`, Q.x, Q.y - 70, m.players[pi].color, v === 2 ? 26 : 22); };
        if (aNose > 0.55 && aNose >= bNose) hit(A, B, a, b, nx, ny); else if (bNose > 0.55) hit(B, A, b, a, -nx, -ny);
        const j = rel * 1.1; A.vx -= nx * j; A.vy -= ny * j; B.vx += nx * j; B.vy += ny * j;
        H.burst((A.x + B.x) / 2, (A.y + B.y) / 2, ['#fff', '#ffe680', '#8ad0ff'], 10, { speed: 220, kind: 'spark', size: 3 }); Sfx.thud(); H.shake(3);
      }
    },
    bot(m, S, i, dt) {
      const c = S.c[i], v = m.vin[i]; v.a = false;
      if (S.star && dist(c.x, c.y, S.star.x, S.star.y) < 380) { const d = dist(c.x, c.y, S.star.x, S.star.y); v.ax = (S.star.x - c.x) / d; v.ay = (S.star.y - c.y) / d; return; }
      c.tg = c.tg !== undefined && Math.random() > 0.004 ? c.tg : [0, 1, 2, 3].filter(j => j !== i)[R.int(0, 2)];
      const T = S.c[c.tg], rx = T.x - Math.cos(T.a) * 70, ry = T.y - Math.sin(T.a) * 70, d = dist(c.x, c.y, rx, ry) || 1;
      // threat from behind: swerve
      const th = S.c.find((o, j) => j !== i && dist(o.x, o.y, c.x, c.y) < 150 && Math.cos(o.a) * (c.x - o.x) + Math.sin(o.a) * (c.y - o.y) > 100 && Math.hypot(o.vx, o.vy) > 150);
      if (th) { v.ax = -Math.sin(c.a); v.ay = Math.cos(c.a); return; }
      v.ax = (rx - c.x) / d; v.ay = (ry - c.y) / d;
      if (d < 200 && c.cd <= 0 && Math.abs(angDiff(Math.atan2(T.y - c.y, T.x - c.x), c.a)) < 0.3 && Math.random() < 0.05) v.a = true;
    },
    score(m, S) { return S.c.map(c => c.pts); },
    fmt(s) { return `${s} pts`; },
    hud(m, S, i) { return `💥 ${S.c[i].pts}`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('bumper_bg', b => {
        GX.vfill(b, 0, 40, 1280, 680, ['#2a1a4a', '#1a1030']);
        // lit marquee wall
        for (let k = 0; k < 40; k++) { if (Math.abs(20 + k * 32 - 640) < 50) continue; b.fillStyle = ['#ff6a8a', '#ffd34d', '#5ac8ff', '#7cd85a'][k % 4]; b.beginPath(); b.arc(20 + k * 32, 66, 5, 0, TAU); b.fill(); }
        // the floor: polished checker plates
        b.save(); b.beginPath(); b.rect(BR.x0, BR.y0, BR.x1 - BR.x0, BR.y1 - BR.y0); b.clip();
        for (let y = BR.y0; y < BR.y1; y += 58) for (let x = BR.x0; x < BR.x1; x += 58) { const k = ((x - BR.x0) / 58 + (y - BR.y0) / 58) % 2; b.fillStyle = k ? '#3a3a52' : '#46465e'; b.fillRect(x, y, 58, 58); b.fillStyle = 'rgba(255,255,255,0.05)'; b.fillRect(x + 2, y + 2, 54, 4); }
        const gr = b.createRadialGradient(640, 400, 50, 640, 400, 700); gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.35)'); b.fillStyle = gr; b.fillRect(BR.x0, BR.y0, BR.x1 - BR.x0, BR.y1 - BR.y0);
        b.restore();
        // padded barrier
        b.lineJoin = 'round'; b.strokeStyle = '#e8323e'; b.lineWidth = 22; b.strokeRect(BR.x0 - 11, BR.y0 - 11, BR.x1 - BR.x0 + 22, BR.y1 - BR.y0 + 22);
        b.strokeStyle = '#ffe680'; b.lineWidth = 4; b.setLineDash([26, 26]); b.strokeRect(BR.x0 - 11, BR.y0 - 11, BR.x1 - BR.x0 + 22, BR.y1 - BR.y0 + 22); b.setLineDash([]);
      }));
      // ceiling grid hint
      g.strokeStyle = 'rgba(140,160,220,0.12)'; g.lineWidth = 1; for (let x = BR.x0; x <= BR.x1; x += 60) { g.beginPath(); g.moveTo(x, BR.y0); g.lineTo(x, BR.y1); g.stroke(); }
      if (S.star) { const s = 1 + 0.1 * Math.sin(t * 6); H.glow(g, S.star.x, S.star.y, 50, 'rgba(255,230,90,0.5)'); H.star(g, S.star.x, S.star.y, 24 * s, '#ffe680', t); }
      [0, 1, 2, 3].sort((a, b) => S.c[a].y - S.c[b].y).forEach(i => { const c = S.c[i], p = m.players[i];
        car(g, c.x, c.y, c.a, p.color, c.spin, t, c.star);
        H.av(g, m, i, c.x - Math.cos(c.a) * 4, c.y - 2, 16, c.spinT > 0 ? 'dizzy' : c.boost > 0 ? 'cheer' : 'determined', { noFeet: true, look: { x: Math.cos(c.a), y: Math.sin(c.a) * 0.6 } });
        if (c.cd > 0) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(c.x - 24, c.y + 40, 48, 5); g.fillStyle = '#8ad0ff'; g.fillRect(c.x - 24, c.y + 40, 48 * (1 - c.cd / 2), 5); } });
      S.c.forEach((c, i) => { const x = 160 + i * 320; g.fillStyle = 'rgba(0,0,0,0.6)'; H.rr(g, x - 110, 668, 220, 36, 12); g.fill(); g.strokeStyle = m.players[i].color; g.lineWidth = 2; g.stroke(); H.text(g, `${m.players[i].name}  ${c.pts}`, x, 693, 18, m.players[i].color, 'center', 'bold'); });
      H.text(g, `⏱ ${Math.ceil(Math.max(0, 60 - t))}`, 640, 84, 20, '#fff', 'center', 'bold');
    },
  });

  // ====================================================================== CRYSTAL RELAY — 2 vs 2: carry or pass the crystal into your base
  const BASES = [{ x: 120, y: 400 }, { x: 1160, y: 400 }], CR_GOAL = 5, HEDGES = [{ x: 420, y: 250, r: 40 }, { x: 860, y: 550, r: 40 }, { x: 420, y: 560, r: 34 }, { x: 860, y: 240, r: 34 }];
  MG.def({
    id: 'crystalrelay', name: 'Crystal Relay', type: 'Team', mode: '2v2', controls: 'Move + A + B', dur: 90,
    rows: [['pad', 'Run'], ['a', 'Pass the crystal the way you face'], ['b', 'Tackle dash (knocks the crystal loose)']],
    how: '2v2. Grab the crystal and bring it to your base. The carrier is slow — A passes to a teammate, B tackles a rival carrier. First to 5.',
    wins: 'First team to 5 crystals, or the most when time runs out.',
    init(m, S) {
      S.sc = [0, 0]; S.p = [0, 1, 2, 3].map(i => { const tm = m.teamOf(i), mates = [0, 1, 2, 3].filter(j => m.teamOf(j) === tm), k = mates.indexOf(i); return Object.assign(H.body(tm ? 900 : 380, 300 + k * 200, 22), { tm, cd: 0, dash: 0, stun: 0, face: { x: tm ? -1 : 1, y: 0 } }); });
      this.reset(S);
    },
    reset(S) { S.cr = { x: 640, y: 400, vx: 0, vy: 0, own: -1, fly: 0, from: -1, z: 0, noGrab: 0 }; S.pause = 0.8; },
    update(m, S, dt) {
      if (S.pause > 0) { S.pause -= dt; return; }
      const C = S.cr; C.noGrab = Math.max(0, C.noGrab - dt);
      S.p.forEach((P, i) => {
        P.cd -= dt; P.stun = Math.max(0, P.stun - dt); P.dash = Math.max(0, P.dash - dt);
        const a = P.stun > 0 ? { x: 0, y: 0 } : m.axis(i);
        if (P.dash <= 0) H.steer(P, a.x, a.y, dt, 2200, C.own === i ? 205 : 285, 8);
        H.integrate(P, dt, 30, 90, 1250, 710);
        HEDGES.forEach(h => { const d = dist(P.x, P.y, h.x, h.y), min = h.r + P.r; if (d < min) { const nx = (P.x - h.x) / d, ny = (P.y - h.y) / d; P.x = h.x + nx * min; P.y = h.y + ny * min; } });
        if (P.stun > 0) return;
        if (C.own === i && m.pressed(i, 'a')) { const f = P.face; C.own = -1; C.fly = 0.75; C.from = i; C.x = P.x + f.x * 30; C.y = P.y + f.y * 30; C.vx = f.x * 560; C.vy = f.y * 560; C.noGrab = 0.12; Sfx.whoosh(false); }
        else if (C.own !== i && m.pressed(i, 'b') && P.cd <= 0) { P.cd = 1.1; P.dash = 0.22; P.vx = P.face.x * 640; P.vy = P.face.y * 640; Sfx.whoosh(true); }
      });
      // tackles
      S.p.forEach((P, i) => { if (P.dash <= 0) return; S.p.forEach((Q, j) => { if (Q.tm === P.tm || Q.stun > 0 || dist(P.x, P.y, Q.x, Q.y) > P.r + Q.r + 6) return; Q.stun = 0.9; Q.vx = P.vx * 0.6; Q.vy = P.vy * 0.6; P.dash = 0; P.vx *= 0.2; P.vy *= 0.2; H.burst(Q.x, Q.y, ['#fff', '#ffe680'], 12, { speed: 200 }); Sfx.punch();
        if (C.own === j) { C.own = -1; C.fly = 0.35; C.from = -1; C.x = Q.x; C.y = Q.y; const a = R.range(0, TAU); C.vx = Math.cos(a) * 300; C.vy = Math.sin(a) * 300; C.noGrab = 0.25; H.pop('FUMBLE!', Q.x, Q.y - 60, '#fff', 22); } }); });
      H.collide(S.p, 0.4);
      if (C.own >= 0) { const P = S.p[C.own]; C.x = P.x; C.y = P.y - 50; C.z = 0;
        const B = BASES[P.tm]; if (dist(P.x, P.y, B.x, B.y) < 80) { S.sc[P.tm]++; H.burst(B.x, B.y - 40, ['#bff4ff', '#fff', MG.TEAMC[P.tm]], 30, { speed: 260 }); Sfx.crowd('cheer'); H.pop(`+1 TEAM ${MG.TEAMN[P.tm].toUpperCase()}`, B.x + (P.tm ? -80 : 80), B.y - 90, MG.TEAMC[P.tm], 26);
          if (S.sc[P.tm] >= CR_GOAL) { m.finish(this.score(m, S)); return; } this.reset(S); return; } }
      else {
        C.x += C.vx * dt; C.y += C.vy * dt; const k = C.fly > 0 ? 0.55 : 0.02; C.vx *= Math.pow(k, dt); C.vy *= Math.pow(k, dt); C.fly = Math.max(0, C.fly - dt); C.z = C.fly > 0 ? Math.sin((C.fly / 0.75) * Math.PI) * 40 : 0;
        if (C.x < 40 || C.x > 1240) C.vx *= -1; if (C.y < 100 || C.y > 700) C.vy *= -1; C.x = clamp(C.x, 40, 1240); C.y = clamp(C.y, 100, 700);
        if (C.noGrab <= 0) { const near = S.p.map((P, i) => ({ P, i })).filter(o => o.P.stun <= 0 && dist(o.P.x, o.P.y, C.x, C.y) < 40).sort((a, b) => dist(a.P.x, a.P.y, C.x, C.y) - dist(b.P.x, b.P.y, C.x, C.y))[0];
          if (near) { const intercept = C.from >= 0 && S.p[C.from].tm !== near.P.tm; C.own = near.i; C.fly = 0; C.from = -1; Sfx.click(); if (intercept) H.pop('INTERCEPTED!', near.P.x, near.P.y - 70, '#ffe680', 22); } }
      }
    },
    bot(m, S, i, dt) {
      const P = S.p[i], C = S.cr, v = m.vin[i]; v.a = v.b = false; if (P.stun > 0) return;
      const mate = S.p.find((Q, j) => j !== i && Q.tm === P.tm), foes = S.p.filter(Q => Q.tm !== P.tm), B = BASES[P.tm];
      if (C.own === i) {
        // pass if a defender stands between me and my base and my teammate is ahead and open
        const block = foes.some(F => dist(F.x, F.y, P.x, P.y) < 120 && Math.sign(F.x - P.x) === Math.sign(B.x - P.x));
        const mateAhead = Math.abs(mate.x - B.x) < Math.abs(P.x - B.x) - 60 && foes.every(F => dist(F.x, F.y, mate.x, mate.y) > 110) && mate.stun <= 0;
        if (block && mateAhead && Math.random() < 0.08) { const d = dist(mate.x, mate.y, P.x, P.y) || 1; P.face = { x: (mate.x - P.x) / d, y: (mate.y - P.y) / d }; v.a = true; return; }
        const F = foes.slice().sort((a, b) => dist(a.x, a.y, P.x, P.y) - dist(b.x, b.y, P.x, P.y))[0]; let tx = B.x, ty = B.y;
        if (F && dist(F.x, F.y, P.x, P.y) < 140) ty += (P.y > F.y ? 1 : -1) * 160;
        H.aim(m, i, tx, ty, P, 6); return; }
      if (C.own >= 0 && S.p[C.own].tm === P.tm) { // escort: stand between the carrier and the closest foe, tackle if close
        const car = S.p[C.own], F = foes.slice().sort((a, b) => dist(a.x, a.y, car.x, car.y) - dist(b.x, b.y, car.x, car.y))[0];
        H.aim(m, i, (car.x + F.x) / 2, (car.y + F.y) / 2, P, 6); if (dist(F.x, F.y, P.x, P.y) < 70 && P.cd <= 0) { const d = dist(F.x, F.y, P.x, P.y) || 1; P.face = { x: (F.x - P.x) / d, y: (F.y - P.y) / d }; v.b = Math.random() < 0.15; } return; }
      if (C.own >= 0) { const car = S.p[C.own]; H.aim(m, i, car.x, car.y, P, 4); if (dist(car.x, car.y, P.x, P.y) < 85 && P.cd <= 0 && Math.random() < 0.12) { const d = dist(car.x, car.y, P.x, P.y) || 1; P.face = { x: (car.x - P.x) / d, y: (car.y - P.y) / d }; v.b = true; } return; }
      // loose crystal: the closer teammate goes for it, the other holds a passing lane
      const meD = dist(P.x, P.y, C.x, C.y), mateD = dist(mate.x, mate.y, C.x, C.y);
      if (meD <= mateD + 30) H.aim(m, i, C.x, C.y, P, 4); else H.aim(m, i, (C.x + B.x) / 2, C.y + (P.y > C.y ? 120 : -120), P, 10);
    },
    score(m, S) { return [0, 1, 2, 3].map(i => S.sc[m.teamOf(i)]); },
    fmt(s) { return `${s} 💎`; },
    hud(m, S, i) { return `💎 ${S.sc[m.teamOf(i)]} – ${S.sc[1 - m.teamOf(i)]}`; },
    draw(m, S, g) {
      const t = m.t, C = S.cr;
      GX.blit(g, GX.bake('crystalrelay_bg', b => {
        GX.vfill(b, 0, 40, 1280, 680, ['#7cc85a', '#5aa848']);
        for (let x = 0; x < 1280; x += 80) { b.fillStyle = (x / 80) % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)'; b.fillRect(x, 80, 80, 640); }
        for (let k = 0; k < 500; k++) { b.fillStyle = k % 2 ? 'rgba(30,90,20,0.22)' : 'rgba(220,255,170,0.16)'; b.fillRect(H.hash(k * 3) * 1280, 80 + H.hash(k * 7) * 640, 2, 5); }
        b.strokeStyle = 'rgba(255,255,255,0.55)'; b.lineWidth = 4; b.strokeRect(30, 90, 1220, 620); b.beginPath(); b.moveTo(640, 90); b.lineTo(640, 710); b.stroke(); b.beginPath(); b.arc(640, 400, 90, 0, TAU); b.stroke();
        BASES.forEach((B, tm) => { const col = MG.TEAMC[tm]; b.fillStyle = 'rgba(0,0,0,0.15)'; b.beginPath(); b.ellipse(B.x, B.y + 8, 92, 70, 0, 0, TAU); b.fill(); b.fillStyle = col; b.globalAlpha = 0.55; b.beginPath(); b.ellipse(B.x, B.y, 88, 66, 0, 0, TAU); b.fill(); b.globalAlpha = 1;
          for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; H.rock(b, B.x + Math.cos(a) * 88, B.y + Math.sin(a) * 66, 12, k + tm * 10, '#9a9aa8'); }
          b.fillStyle = '#6a4a2a'; b.fillRect(B.x - 3, B.y - 130, 6, 110); b.fillStyle = col; b.beginPath(); b.moveTo(B.x + 3, B.y - 130); b.lineTo(B.x + (tm ? -60 : 60), B.y - 112); b.lineTo(B.x + 3, B.y - 94); b.fill(); });
        HEDGES.forEach((h, k) => { b.fillStyle = 'rgba(0,40,0,0.25)'; b.beginPath(); b.ellipse(h.x + 6, h.y + 10, h.r, h.r * 0.7, 0, 0, TAU); b.fill(); b.fillStyle = '#2e8a3a'; b.beginPath(); b.arc(h.x, h.y, h.r, 0, TAU); b.fill(); for (let q = 0; q < 7; q++) { b.fillStyle = q % 2 ? '#3aa848' : '#46b852'; b.beginPath(); b.arc(h.x + Math.cos(q * 0.9) * h.r * 0.55, h.y + Math.sin(q * 0.9) * h.r * 0.55, h.r * 0.45, 0, TAU); b.fill(); } });
      }));
      // crystal on the ground / in flight
      const drawCrystal = (x, y, s) => { H.glow(g, x, y, 34 * s, 'rgba(140,240,255,0.55)'); g.save(); g.translate(x, y); g.rotate(Math.sin(t * 2) * 0.15); g.scale(s, s);
        const gr = g.createLinearGradient(-14, -22, 14, 22); gr.addColorStop(0, '#e8ffff'); gr.addColorStop(0.5, '#6ae0ff'); gr.addColorStop(1, '#2a8ad8'); g.fillStyle = gr;
        g.beginPath(); g.moveTo(0, -24); g.lineTo(14, -6); g.lineTo(8, 20); g.lineTo(-8, 20); g.lineTo(-14, -6); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; g.stroke();
        g.beginPath(); g.moveTo(0, -24); g.lineTo(0, 20); g.moveTo(-14, -6); g.lineTo(14, -6); g.stroke(); g.restore(); };
      if (C.own < 0) { H.shadow(g, C.x, C.y + 20, 16, 0.3); drawCrystal(C.x, C.y - C.z, 1); }
      [0, 1, 2, 3].sort((a, b) => S.p[a].y - S.p[b].y).forEach(i => { const P = S.p[i];
        g.fillStyle = MG.TEAMC[P.tm]; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(P.x, P.y + P.r * 1.6, P.r * 1.2, P.r * 0.45, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
        H.drawBody(g, P, m.players[i], null, P.stun > 0 ? 'dizzy' : C.own === i ? 'determined' : P.dash > 0 ? 'angry' : null, C.own === i ? { carry: (gg, x, y, r) => drawCrystal(x, y, 0.8) } : {});
        if (P.cd > 0 && P.cd < 1.1) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(P.x - 18, P.y + 46, 36, 4); g.fillStyle = '#fff'; g.fillRect(P.x - 18, P.y + 46, 36 * (1 - P.cd / 1.1), 4); } });
      // scoreboard
      g.fillStyle = 'rgba(0,0,0,0.55)'; H.rr(g, 470, 46, 340, 40, 14); g.fill();
      H.text(g, `${S.sc[0]}`, 560, 76, 26, MG.TEAMC[0], 'center', 'bold'); H.text(g, '💎', 640, 74, 22, '#fff', 'center'); H.text(g, `${S.sc[1]}`, 720, 76, 26, MG.TEAMC[1], 'center', 'bold');
      H.text(g, `⏱ ${Math.ceil(Math.max(0, 90 - t))}`, 1180, 74, 20, '#fff', 'center', 'bold');
    },
  });
})();
