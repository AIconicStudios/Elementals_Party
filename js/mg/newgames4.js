'use strict';
// New games (part 4): Blanket Bounce (2 vs 2), Sofa Movers (2 vs 2), Crate Crane (1 vs 3), Pottery Wheel, Shadow Shapes.
(function () {
  const H = MGH;
  const TAU = Math.PI * 2;

  // ====================================================================== BLANKET BOUNCE (2 vs 2) — hold a blanket between you, bounce falling chicks into your nest
  const BB = { gy: 640, hy: 596, nest: [{ x: 120, y: 330 }, { x: 1160, y: 330 }], tree: { x: 640, y: 150 }, maxL: 230, minL: 70, g: 900 };
  const chickArt = (g, x, y, s, rot, gold, t, scared) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    const body = gold ? ['#fff6b0', '#ffc830', '#c88a10'] : ['#fffbe0', '#ffe060', '#e0a820'];
    const gr = g.createRadialGradient(-5, -7, 2, 0, 0, 20); gr.addColorStop(0, body[0]); gr.addColorStop(0.6, body[1]); gr.addColorStop(1, body[2]); g.fillStyle = gr;
    g.beginPath(); g.ellipse(0, 0, 17, 15, 0, 0, TAU); g.fill();
    // fluffy tuft and little wings
    g.fillStyle = body[1]; g.beginPath(); g.ellipse(-2, -16, 3, 6, -0.4, 0, TAU); g.ellipse(3, -16, 3, 5, 0.4, 0, TAU); g.fill();
    const fl = Math.sin(t * 30) * 0.6; g.fillStyle = body[2]; g.beginPath(); g.ellipse(-16, 0, 7, 4, -0.6 - fl, 0, TAU); g.ellipse(16, 0, 7, 4, 0.6 + fl, 0, TAU); g.fill();
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(-6, -4, scared ? 3 : 2.4, 0, TAU); g.arc(6, -4, scared ? 3 : 2.4, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-5.3, -5, 0.9, 0, TAU); g.arc(6.7, -5, 0.9, 0, TAU); g.fill();
    g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(-4, 1); g.lineTo(4, 1); g.lineTo(0, scared ? 8 : 6); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,120,140,0.5)'; g.beginPath(); g.arc(-11, 3, 3, 0, TAU); g.arc(11, 3, 3, 0, TAU); g.fill();
    if (gold) { g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 21 + Math.sin(t * 8) * 2, 0, TAU); g.stroke(); }
    g.restore();
  };
  MG.def({
    id: 'blanketbounce', name: 'Blanket Bounce', type: 'Team', mode: '2v2', controls: 'Left/Right + A', dur: 70,
    rows: [['lr', 'Walk — you and your teammate hold the blanket'], ['a', 'Flick the blanket as a chick lands (bigger bounce)']],
    how: '2v2. Hold a blanket with your teammate. Catch falling chicks: hit the blanket off-centre to send them sideways into YOUR nest. Flick A as they land!',
    wins: 'The team with the most chicks in its nest.',
    init(m, S) {
      S.sc = [0, 0]; S.ch = []; S.spawn = 1.2; S.puff = [];
      S.p = [0, 1, 2, 3].map(i => { const tm = m.teamOf(i), mates = [0, 1, 2, 3].filter(j => m.teamOf(j) === tm), n = mates.indexOf(i);
        return { tm, n, x: (tm ? 760 : 380) + (n ? 70 : -70), vx: 0, flick: 0, face: 1 }; });
    },
    ends(S, tm) { const two = S.p.filter(P => P.tm === tm).sort((a, b) => a.x - b.x); return two; },
    update(m, S, dt) {
      S.spawn -= dt; if (S.spawn <= 0) { S.spawn = R.range(1.4, 2.1); const gold = Math.random() < 0.15; S.ch.push({ x: BB.tree.x + R.range(-60, 60), y: BB.tree.y + 20, vx: R.range(-220, 220), vy: R.range(-120, 40), rot: 0, gold, st: 'fly', t: 0, bounces: 0 }); Sfx.tone(1300, 0.06, 'sine', 0.03, 300); }
      S.p.forEach((P, i) => {
        const a = m.axis(i); P.vx += (a.x * 300 - P.vx) * Math.min(1, dt * 10); P.x = clamp(P.x + P.vx * dt, 40, 1240); if (Math.abs(P.vx) > 20) P.face = Math.sign(P.vx);
        P.flick = Math.max(0, P.flick - dt); if (m.pressed(i, 'a')) P.flick = 0.28;
      });
      // the blanket keeps teammates between minL and maxL apart: each is pulled half way
      [0, 1].forEach(tm => { const [A, B] = this.ends(S, tm), d = B.x - A.x; if (d > BB.maxL) { const o = (d - BB.maxL) / 2; A.x += o; B.x -= o; } if (d < BB.minL) { const o = (BB.minL - d) / 2; A.x -= o; B.x += o; } });
      // teams shove each other: the outer holders can't pass through rival holders
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const A = S.p[a], B = S.p[b]; if (A.tm === B.tm || a >= b) continue; const d = B.x - A.x; if (Math.abs(d) < 34) { const o = (34 - Math.abs(d)) / 2 * Math.sign(d || 1); A.x -= o; B.x += o; } }
      S.ch.forEach(C => { C.t += dt;
        if (C.st === 'fly') {
          const py = C.y; C.vy += BB.g * dt; C.x += C.vx * dt; C.y += C.vy * dt; C.rot += C.vx * dt * 0.01;
          if (C.x < 30) { C.x = 30; C.vx = Math.abs(C.vx) * 0.6; } if (C.x > 1250) { C.x = 1250; C.vx = -Math.abs(C.vx) * 0.6; }
          // blanket contact
          if (C.vy > 0) [0, 1].forEach(tm => { const [A, B] = this.ends(S, tm), L = B.x - A.x, sag = 30 * (1 - (L - BB.minL) / (BB.maxL - BB.minL)), by = BB.hy + sag;
            if (py <= by && C.y >= by && C.x > A.x - 4 && C.x < B.x + 4) {
              const off = clamp((C.x - (A.x + B.x) / 2) / (L / 2), -1, 1), taut = 0.75 + 0.35 * (L - BB.minL) / (BB.maxL - BB.minL), flick = A.flick > 0 || B.flick > 0 ? 1.18 : 1;
              C.y = by; C.vy = -Math.min(1100, (640 + Math.abs(C.vy) * 0.25) * taut * flick); C.vx = off * 470 + (A.vx + B.vx) * 0.25; C.bounces++; C.last = tm;
              S.puff.push({ x: C.x, y: by, t: 0, tm }); Sfx.tone(flick > 1 ? 520 : 380, 0.08, 'sine', 0.05, 200); if (flick > 1) H.burst(C.x, by, ['#fff', '#ffe680'], 6, { speed: 120 }); } });
          // nests
          BB.nest.forEach((N, tm) => { if (Math.abs(C.x - N.x) < 52 && C.y > N.y - 30 && C.y < N.y + 10 && C.vy > -200) { C.st = 'nest'; C.tm = tm; C.t = 0; const v = C.gold ? 3 : 1; S.sc[tm] += v; Sfx.coin(); H.pop(`+${v}`, N.x, N.y - 60, MG.TEAMC[tm], 30); H.burst(N.x, N.y - 20, ['#ffe680', '#fff', MG.TEAMC[tm]], 14, { speed: 160 }); } });
          if (C.st === 'fly' && C.y > BB.gy - 10) { C.st = 'run'; C.y = BB.gy - 10; C.vx = C.x < 640 ? -160 : 160; C.t = 0; Sfx.tone(900, 0.05, 'square', 0.02, -300); }
        } else if (C.st === 'run') { C.x += C.vx * dt; }
      });
      S.ch = S.ch.filter(C => !(C.st === 'run' && (C.x < -40 || C.x > 1320)) && !(C.st === 'nest' && C.t > 1.2));
      S.puff.forEach(p => { p.t += dt; }); S.puff = S.puff.filter(p => p.t < 0.4);
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = false; v.ax = 0;
      const tm = P.tm, [A, B] = this.ends(S, tm), mid = (A.x + B.x) / 2, N = BB.nest[tm];
      // predict where each falling chick crosses the blanket height
      let best = null;
      S.ch.forEach(C => { if (C.st !== 'fly') return; const by = BB.hy, a = BB.g / 2, b = C.vy, c = C.y - by, disc = b * b - 4 * a * c; if (disc < 0) return; const tt = (-b + Math.sqrt(disc)) / (2 * a); if (tt <= 0) return;
        let x = C.x + C.vx * tt; if (x < 30) x = 60 - x; if (x > 1250) x = 2500 - x; const reach = Math.abs(x - mid) / 300; if (reach > tt + 0.15) return;
        const sc = tt + (C.gold ? -0.5 : 0) + (C.last === tm && C.bounces ? -0.2 : 0); if (!best || sc < best.sc) best = { x, tt, sc, C }; });
      let tgt = mid;
      if (best) { // land it off-centre so it flies toward our nest
        const need = clamp((N.x - best.x) / 1.35 / 470, -0.9, 0.9); tgt = best.x - need * (BB.maxL * 0.45);
        if (best.tt < 0.12 && P.n === 0) v.a = true;
      } else tgt = tm ? 820 : 460;
      const want = tgt + (P === A ? -1 : 1) * BB.maxL * 0.45, d = want - P.x;
      v.ax = Math.abs(d) < 6 ? 0 : clamp(d / 50, -1, 1) * (0.85 + i * 0.04);
    },
    score(m, S) { return [0, 1, 2, 3].map(i => S.sc[m.teamOf(i)]); },
    fmt(s) { return `${s} chick${s === 1 ? '' : 's'}`; },
    hud(m, S, i) { return `🐥 ${S.sc[m.teamOf(i)]} – ${S.sc[1 - m.teamOf(i)]}`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('blanket_bg', b => {
        GX.vfill(b, 0, 40, 1280, 600, ['#8ad0ff', '#c8ecff', '#f4fbe8']);
        // far hills and a farmhouse
        b.fillStyle = '#a8d890'; b.beginPath(); b.moveTo(0, 520); for (let x = 0; x <= 1280; x += 20) b.lineTo(x, 470 - Math.sin(x / 190) * 40 - Math.sin(x / 70) * 8); b.lineTo(1280, 640); b.lineTo(0, 640); b.fill();
        b.fillStyle = '#7ac070'; b.beginPath(); b.moveTo(0, 560); for (let x = 0; x <= 1280; x += 20) b.lineTo(x, 540 - Math.sin(x / 120 + 1) * 22); b.lineTo(1280, 640); b.lineTo(0, 640); b.fill();
        for (let k = 0; k < 5; k++) { const x = 140 + k * 260; b.fillStyle = 'rgba(255,255,255,0.85)'; [[0, 0, 40], [34, 6, 30], [-32, 8, 28]].forEach(([dx, dy, r]) => { b.beginPath(); b.arc(x + dx, 90 + (k % 2) * 30 + dy, r, 0, TAU); b.fill(); }); }
        // the big oak with the nest
        const tx = BB.tree.x; GX.vfill(b, tx - 34, 160, 68, 480, ['#7a5230', '#4a2e18']); for (let y = 180; y < 640; y += 26) { b.strokeStyle = 'rgba(30,15,5,0.3)'; b.lineWidth = 2; b.beginPath(); b.moveTo(tx - 26, y); b.quadraticCurveTo(tx, y + 8, tx + 22, y + 2); b.stroke(); }
        b.strokeStyle = '#5a3a20'; b.lineWidth = 18; b.beginPath(); b.moveTo(tx, 260); b.quadraticCurveTo(tx - 120, 190, tx - 230, 210); b.moveTo(tx, 240); b.quadraticCurveTo(tx + 130, 180, tx + 240, 200); b.stroke();
        for (let k = 0; k < 34; k++) { const a = k / 34 * TAU, r = 150 + H.hash(k) * 70, x = tx + Math.cos(a) * r * 1.5, y = 160 + Math.sin(a) * r * 0.55; const gr = b.createRadialGradient(x - 10, y - 10, 4, x, y, 60); gr.addColorStop(0, '#6ac85a'); gr.addColorStop(1, '#2a7a2a'); b.fillStyle = gr; b.beginPath(); b.arc(x, y, 54 + H.hash(k * 3) * 20, 0, TAU); b.fill(); }
        b.fillStyle = '#8a6a3a'; b.beginPath(); b.ellipse(tx, BB.tree.y + 24, 54, 18, 0, 0, TAU); b.fill(); b.strokeStyle = '#5a3a1a'; b.lineWidth = 2; for (let k = 0; k < 14; k++) { b.beginPath(); b.moveTo(tx - 50 + k * 7, BB.tree.y + 14); b.lineTo(tx - 44 + k * 7, BB.tree.y + 36); b.stroke(); }
        // ground
        GX.vfill(b, 0, BB.gy, 1280, 80, ['#6ab84a', '#3a7a2a']); for (let k = 0; k < 500; k++) { b.fillStyle = k % 2 ? 'rgba(20,60,10,0.3)' : 'rgba(180,240,120,0.3)'; b.fillRect(H.hash(k * 3) * 1280, BB.gy + H.hash(k * 7) * 80, 2, 6); }
      }));
      // nests on posts at the sides
      BB.nest.forEach((N, tm) => { const c = MG.TEAMC[tm];
        GX.vfill(g, N.x - 8, N.y + 10, 16, BB.gy - N.y - 10, ['#8a6a4a', '#5a3a20']);
        g.fillStyle = '#7a5a30'; g.beginPath(); g.ellipse(N.x, N.y + 6, 60, 24, 0, 0, TAU); g.fill(); g.strokeStyle = '#4a3418'; g.lineWidth = 2; for (let k = 0; k < 18; k++) { g.beginPath(); g.moveTo(N.x - 56 + k * 6.5, N.y - 6); g.lineTo(N.x - 48 + k * 6.5, N.y + 24); g.stroke(); }
        g.fillStyle = '#3a2410'; g.beginPath(); g.ellipse(N.x, N.y - 2, 44, 12, 0, 0, TAU); g.fill();
        g.fillStyle = c; H.rr(g, N.x - 40, N.y - 82, 80, 34, 12); g.fill(); H.text(g, String(S.sc[tm]), N.x, N.y - 56, 24, '#fff', 'center', 'bold');
        for (let k = 0; k < Math.min(6, S.sc[tm]); k++) chickArt(g, N.x - 30 + k * 12, N.y - 6, 0.45, 0, false, t + k, false); });
      // chicks
      S.ch.forEach(C => { if (C.st === 'nest') return; const s = C.st === 'run' ? 0.8 : 1; GX.shadow ? GX.shadow(g, C.x, BB.gy + 6, 14, 0.25) : 0; chickArt(g, C.x, C.y + (C.st === 'run' ? -Math.abs(Math.sin(C.t * 18)) * 6 : 0), s, C.st === 'run' ? 0 : C.rot, C.gold, t, C.vy > 300); });
      // holders and their blankets
      [0, 1].forEach(tm => { const [A, B] = this.ends(S, tm), L = B.x - A.x, sag = 30 * (1 - (L - BB.minL) / (BB.maxL - BB.minL)), c = MG.TEAMC[tm], y0 = BB.hy;
        const pf = S.puff.find(p => p.tm === tm), dip = pf ? Math.sin(pf.t / 0.4 * Math.PI) * 16 : 0, dx = pf ? pf.x : (A.x + B.x) / 2;
        const gr = g.createLinearGradient(0, y0 - 6, 0, y0 + sag + 20); gr.addColorStop(0, Char.shade(c, 0.35)); gr.addColorStop(1, Char.shade(c, -0.25)); g.fillStyle = gr;
        g.beginPath(); g.moveTo(A.x + 16, y0); g.quadraticCurveTo(dx, y0 + sag * 2 + dip * 2, B.x - 16, y0); g.lineTo(B.x - 16, y0 + 10); g.quadraticCurveTo(dx, y0 + sag * 2 + dip * 2 + 10, A.x + 16, y0 + 10); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(A.x + 16, y0 + 4); g.quadraticCurveTo(dx, y0 + sag * 2 + dip * 2 + 4, B.x - 16, y0 + 4); g.stroke(); g.setLineDash([]);
        [A, B].forEach((P, k) => { const i = S.p.indexOf(P), hx = k ? -1 : 1;
          H.av(g, m, i, P.x, BB.gy - 4, 22, P.flick > 0 ? 'determined' : 'happy', { walk: Math.abs(P.vx) > 30 ? 1 : 0, look: { x: hx, y: -0.4 }, hands: { n: { x: -1.25, y: -0.3, d: 180, o: false, m: true }, f: { x: -0.95, y: -0.1, d: 175, o: false, m: false } } }); }); });
      g.fillStyle = 'rgba(20,40,20,0.7)'; H.rr(g, 590, 52, 100, 36, 12); g.fill(); H.text(g, `⏱ ${Math.ceil(Math.max(0, 70 - t))}`, 640, 77, 19, '#fff', 'center', 'bold');
    },
  });

  // ====================================================================== SOFA MOVERS (2 vs 2) — each of you carries one end of a sofa through the house
  const SM = { L: 150, hh: 310 };
  const SM_WALLS = [ // local coords inside a 1280 x 310 strip: [x, y, w, h] — four walls with doors that zig-zag, then two pieces of furniture
    [300, 0, 26, 180], [560, 130, 26, 180], [820, 0, 26, 180], [1060, 130, 26, 180],
    [176, 18, 110, 70], [1120, 196, 80, 96],
  ];
  const SM_WAY = [[150, 245], [443, 245], [443, 66], [703, 66], [703, 245], [953, 245], [953, 66], [1180, 66], [1320, 90]];
  const sofaArt = (g, ax, ay, bx, by, col, cracks, t) => {
    const cx = (ax + bx) / 2, cy = (ay + by) / 2, a = Math.atan2(by - ay, bx - ax), L = Math.hypot(bx - ax, by - ay);
    g.save(); g.translate(cx, cy); g.rotate(a);
    g.fillStyle = 'rgba(0,0,0,0.25)'; H.rr(g, -L / 2 - 4, -18, L + 8, 44, 10); g.fill();
    const gr = g.createLinearGradient(0, -22, 0, 22); gr.addColorStop(0, Char.shade(col, 0.3)); gr.addColorStop(1, Char.shade(col, -0.35)); g.fillStyle = gr; H.rr(g, -L / 2, -22, L, 40, 10); g.fill();
    g.fillStyle = Char.shade(col, -0.2); H.rr(g, -L / 2, -22, L, 12, 6); g.fill();
    g.fillStyle = Char.shade(col, 0.15); for (let k = 0; k < 3; k++) { H.rr(g, -L / 2 + 14 + k * (L - 28) / 3, -8, (L - 28) / 3 - 4, 22, 5); g.fill(); }
    g.fillStyle = Char.shade(col, -0.3); H.rr(g, -L / 2 - 6, -20, 14, 38, 6); g.fill(); H.rr(g, L / 2 - 8, -20, 14, 38, 6); g.fill();
    g.strokeStyle = 'rgba(40,20,10,0.6)'; g.lineWidth = 2; for (let k = 0; k < cracks; k++) { const x = -L / 3 + k * L / 3; g.beginPath(); g.moveTo(x, -18); g.lineTo(x + 6, -6); g.lineTo(x - 4, 4); g.lineTo(x + 3, 14); g.stroke(); }
    g.restore();
  };
  MG.def({
    id: 'sofamovers', name: 'Sofa Movers', type: 'Team', mode: '2v2', controls: 'Move', dur: 80,
    rows: [['pad', 'Move YOUR end of the sofa — your teammate moves the other end']],
    how: '2v2. Each of you carries one end of a sofa. Move together to steer it through the house and out to the truck. Bumping walls scuffs it and slows you!',
    wins: 'The team that delivers the most sofas.',
    init(m, S) {
      S.sc = [0, 0]; S.prog = [0, 0];
      S.t = [0, 1].map(tm => this.newSofa(tm));
      S.p = [0, 1, 2, 3].map(i => { const tm = m.teamOf(i), mates = [0, 1, 2, 3].filter(j => m.teamOf(j) === tm); return { tm, end: mates.indexOf(i) }; });
    },
    newSofa(tm) { return { a: { x: 75, y: 245 }, b: { x: 75 + SM.L, y: 245 }, bump: 0, cracks: 0, done: 0, wp: 1 }; },
    oy: tm => 60 + tm * 330,
    hits(ax, ay, bx, by) { for (let k = 0; k <= 10; k++) { const x = ax + (bx - ax) * k / 10, y = ay + (by - ay) * k / 10; if (y < 14 || y > SM.hh - 14 || x < 10) return true; for (const [wx, wy, ww, wh] of SM_WALLS) if (x > wx - 14 && x < wx + ww + 14 && y > wy - 14 && y < wy + wh + 14) return true; } return false; },
    update(m, S, dt) {
      [0, 1].forEach(tm => {
        const T = S.t[tm]; T.bump = Math.max(0, T.bump - dt);
        if (T.done > 0) { T.done -= dt; if (T.done <= 0) S.t[tm] = this.newSofa(tm); return; }
        const holders = S.p.map((P, i) => ({ P, i })).filter(o => o.P.tm === tm), sp = T.bump > 0 ? 70 : 170;
        const na = { x: T.a.x, y: T.a.y }, nb = { x: T.b.x, y: T.b.y };
        holders.forEach(({ P, i }) => { const a = m.axis(i), E = P.end ? nb : na; E.x += a.x * sp * dt; E.y += a.y * sp * dt; });
        // keep the sofa rigid: move both ends along their joining line to restore its length
        const dx = nb.x - na.x, dy = nb.y - na.y, d = Math.hypot(dx, dy) || 1, o = (d - SM.L) / 2, ux = dx / d, uy = dy / d;
        na.x += ux * o; na.y += uy * o; nb.x -= ux * o; nb.y -= uy * o;
        if (this.hits(na.x, na.y, nb.x, nb.y)) { if (T.bump <= 0 && (Math.abs(na.x - T.a.x) + Math.abs(nb.x - T.b.x) + Math.abs(na.y - T.a.y) + Math.abs(nb.y - T.b.y)) > 0.5) { T.bump = 0.6; T.cracks = Math.min(3, T.cracks + 1); Sfx.thud(); H.shake(2); } }
        else { T.a = na; T.b = nb; }
        if (Math.min(T.a.x, T.b.x) > 1180) { S.sc[tm]++; T.done = 1.2; Sfx.coin(); Sfx.crowd && Sfx.crowd('cheer'); H.pop('+1 🛋️', 1180, this.oy(tm) + 120, MG.TEAMC[tm], 30); }
        const cx = (T.a.x + T.b.x) / 2; while (T.wp < SM_WAY.length - 1 && cx > SM_WAY[T.wp][0] - 20 && Math.abs((T.a.y + T.b.y) / 2 - SM_WAY[T.wp][1]) < 60) T.wp++;
      });
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i], T = S.t[P.tm]; v.ax = v.ay = 0; if (T.done > 0) return;
      const W = SM_WAY[T.wp], cx = (T.a.x + T.b.x) / 2, cy = (T.a.y + T.b.y) / 2;
      // aim the sofa level, moving its middle toward the next waypoint; each end chases its share
      const dx = W[0] - cx, dy = W[1] - cy, dd = Math.hypot(dx, dy) || 1, step = Math.min(dd, 60);
      const tcx = cx + dx / dd * step, tcy = cy + dy / dd * step, E = P.end ? T.b : T.a, tx = tcx + (P.end ? 1 : -1) * SM.L / 2, ty = tcy;
      const ex = tx - E.x, ey = ty - E.y, e = Math.hypot(ex, ey);
      if (e > 3) { v.ax = ex / Math.max(e, 30); v.ay = ey / Math.max(e, 30); }
      if (T.bump > 0.3) { v.ay += R.range(-0.6, 0.6); }
    },
    score(m, S) { return [0, 1, 2, 3].map(i => S.sc[m.teamOf(i)] * 10 + Math.floor(((S.t[m.teamOf(i)].a.x + S.t[m.teamOf(i)].b.x) / 2) / 128)); },
    fmt(s) { return `${Math.floor(s / 10)} sofa${Math.floor(s / 10) === 1 ? '' : 's'}`; },
    hud(m, S, i) { return `🛋️ ${S.sc[m.teamOf(i)]} – ${S.sc[1 - m.teamOf(i)]}`; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = '#1a1420'; g.fillRect(0, 40, 1280, 680);
      [0, 1].forEach(tm => { const oy = this.oy(tm), T = S.t[tm], c = MG.TEAMC[tm];
        GX.blit(g, GX.bake('sofa_house', b => {
          // long oak floorboards with grain and nail heads
          for (let y = 0; y < SM.hh; y += 26) { const off = H.hash(y) * 300; for (let x = -off; x < 1280; x += 300) { const s = H.hash(x * 3 + y), gr = b.createLinearGradient(0, y, 0, y + 26); gr.addColorStop(0, `rgb(${196 + s * 24},${146 + s * 22},${92 + s * 16})`); gr.addColorStop(1, `rgb(${176 + s * 24},${126 + s * 22},${78 + s * 16})`); b.fillStyle = gr; b.fillRect(x, y, 298, 25);
            b.strokeStyle = 'rgba(110,60,20,0.18)'; b.lineWidth = 1; for (let k = 0; k < 3; k++) { const gy = y + 5 + k * 7 + H.hash(x + k) * 3; b.beginPath(); b.moveTo(x + 4, gy); b.bezierCurveTo(x + 90, gy - 2, x + 200, gy + 3, x + 294, gy); b.stroke(); }
            b.fillStyle = 'rgba(70,40,15,0.5)'; b.fillRect(x, y + 25, 300, 1); b.fillRect(x + 298, y, 2, 26); b.fillStyle = 'rgba(60,40,30,0.45)'; [[x + 8, y + 6], [x + 8, y + 19], [x + 290, y + 6], [x + 290, y + 19]].forEach(([nx, ny]) => b.fillRect(nx, ny, 2, 2)); } }
          // rugs
          [[100, 170, 160, 110, '#a84a5a'], [620, 150, 160, 120, '#4a6aa8'], [870, 30, 150, 90, '#5a9a5a']].forEach(([x, y, w, h, col]) => { b.fillStyle = col; H.rr(b, x, y, w, h, 10); b.fill(); b.strokeStyle = 'rgba(255,240,200,0.6)'; b.lineWidth = 3; H.rr(b, x + 8, y + 8, w - 16, h - 16, 6); b.stroke(); });
          // walls with skirting
          SM_WALLS.slice(0, 4).forEach(([x, y, w, h]) => { GX.vfill(b, x, y, w, h, ['#f0e6d8', '#c8b8a8']); b.fillStyle = '#8a6a4a'; b.fillRect(x, y + (y ? 0 : h - 6), w, 6); });
          // furniture blocks
          SM_WALLS.slice(4).forEach(([x, y, w, h], k) => { const col = ['#6a4a2a', '#3a6a8a'][k]; b.fillStyle = 'rgba(0,0,0,0.25)'; H.rr(b, x + 4, y + 4, w, h, 8); b.fill(); b.fillStyle = col; H.rr(b, x, y, w, h, 8); b.fill(); b.fillStyle = 'rgba(255,255,255,0.18)'; H.rr(b, x + 4, y + 4, w - 8, 10, 4); b.fill();
            if (k === 1) { b.fillStyle = '#5ab84a'; b.beginPath(); b.arc(x + w / 2, y + h / 2, 22, 0, TAU); b.fill(); } else { b.fillStyle = '#ffe8a0'; b.beginPath(); b.arc(x + 20, y + 20, 12, 0, TAU); b.fill(); b.fillStyle = '#a8c8e8'; H.rr(b, x + 44, y + 14, 50, 36, 4); b.fill(); } });
          // outer wall + the open door to the street
          b.strokeStyle = '#3a2a20'; b.lineWidth = 10; b.strokeRect(5, 5, 1270, SM.hh - 10); b.fillStyle = '#c8c8d0'; b.fillRect(1180, 60, 100, 180); b.fillStyle = '#5a5a68'; for (let y = 70; y < 240; y += 24) b.fillRect(1186, y, 88, 3);
        }), 0, oy, 1280, SM.hh, 0, 0, 1280, SM.hh);
        // the moving truck at the door
        g.fillStyle = 'rgba(0,0,0,0.3)'; H.rr(g, 1214, oy + 66, 66, 176, 8); g.fill();
        { const tg = g.createLinearGradient(1210, 0, 1276, 0); tg.addColorStop(0, '#f4f4f8'); tg.addColorStop(1, '#c8ccd8'); g.fillStyle = tg; H.rr(g, 1208, oy + 62, 66, 172, 6); g.fill(); }
        g.fillStyle = c; g.fillRect(1208, oy + 130, 66, 30); H.text(g, '🛋️', 1241, oy + 152, 18, '#fff', 'center');
        g.fillStyle = '#3a3a44'; [oy + 74, oy + 200].forEach(y => { g.fillRect(1202, y, 8, 22); g.fillRect(1272, y, 8, 22); });
        g.fillStyle = '#8a8a98'; g.fillRect(1192, oy + 82, 18, 140); g.strokeStyle = '#5a5a68'; g.lineWidth = 1.5; for (let y = oy + 90; y < oy + 220; y += 12) { g.beginPath(); g.moveTo(1194, y); g.lineTo(1208, y); g.stroke(); }
        // the route arrows
        for (let k = T.wp; k < Math.min(SM_WAY.length, T.wp + 2); k++) { const [x, y] = SM_WAY[k], a = (Math.sin(t * 4) + 1) * 0.25 + 0.3; g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, oy + y, 8, 0, TAU); g.fill(); }
        if (T.done <= 0 || T.done > 0.6) { sofaArt(g, T.a.x, oy + T.a.y, T.b.x, oy + T.b.y, c, T.cracks, t);
          // the two movers, one at each end, facing the sofa
          S.p.forEach((P, i) => { if (P.tm !== tm) return; const E = P.end ? T.b : T.a, O = P.end ? T.a : T.b, ux = (E.x - O.x) / SM.L, uy = (E.y - O.y) / SM.L, x = E.x + ux * 16, y = oy + E.y + uy * 16;
            H.av(g, m, i, x, y + 12, 17, T.bump > 0 ? 'nervous' : 'determined', { walk: 1, look: { x: -ux, y: -uy }, hands: { n: { x: -1.0, y: -0.4, d: 180, o: false, m: true }, f: { x: -0.8, y: -0.25, d: 175, o: false, m: false } } }); }); }
        g.fillStyle = 'rgba(20,14,30,0.75)'; H.rr(g, 14, oy + 10, 150, 32, 12); g.fill(); H.text(g, `${MG.TEAMN[tm]} team  🛋️ ${S.sc[tm]}`, 89, oy + 32, 16, c, 'center', 'bold');
      });
      g.fillStyle = 'rgba(20,14,30,0.85)'; H.rr(g, 590, 372, 100, 34, 12); g.fill(); H.text(g, `⏱ ${Math.ceil(Math.max(0, 80 - t))}`, 640, 396, 18, '#fff', 'center', 'bold');
    },
  });

  // ====================================================================== CRATE CRANE (1 vs 3) — the crane drops crates; the climbers use them to reach the flag
  const CC = { cols: 18, cell: 60, x0: 100, gy: 660, goal: 7 };
  const colX = c => CC.x0 + c * CC.cell + CC.cell / 2;
  MG.def({
    id: 'cratecrane', name: 'Crate Crane', type: 'Climb', mode: '1v3', controls: 'Left/Right + A', dur: 70,
    rows: [['lr', 'Crane: move the trolley · Climbers: walk'], ['a', 'Crane: drop a crate · Climbers: jump']],
    how: '1 vs 3. The crane drops crates (A) — squash a climber to stun them! Climbers jump up the crate piles: 2 climbers at the flag height = climbers win.',
    wins: 'Climbers win if two of them reach the flag line; otherwise the crane wins.',
    init(m, S) {
      S.h = Array(CC.cols).fill(0); S.h[0] = 1; S.h[CC.cols - 1] = 1; S.fall = []; S.done = 0;
      S.op = [0, 1, 2, 3].find(i => m.teamOf(i) === 0); if (S.op === undefined) S.op = 0;
      S.crane = { x: 640, cd: 0.6, idle: 0, next: Math.random() < 0.3 ? 2 : 1 };
      S.p = [0, 1, 2, 3].map(i => ({ x: 300 + i * 200, y: CC.gy, vy: 0, on: true, stun: 0, top: false, face: 1, best: 0 }));
    },
    groundAt(S, x) { const c = clamp(Math.floor((x - CC.x0) / CC.cell), 0, CC.cols - 1); return CC.gy - S.h[c] * CC.cell; },
    update(m, S, dt) {
      const Cr = S.crane, op = S.op, a = m.axis(op);
      Cr.x = clamp(Cr.x + a.x * 380 * dt, CC.x0 + CC.cell / 2, CC.x0 + CC.cols * CC.cell - CC.cell / 2); Cr.cd -= dt; Cr.idle += dt;
      const drop = m.pressed(op, 'a') || Cr.idle > 2.4;
      if (drop && Cr.cd <= 0) { const c = clamp(Math.floor((Cr.x - CC.x0) / CC.cell), 0, CC.cols - 1 - (Cr.next - 1));
        for (let k = 0; k < Cr.next; k++) S.fall.push({ c: c + k, y: 120, vy: 0 }); Cr.cd = 1.0; Cr.idle = 0; Cr.next = Math.random() < 0.3 ? 2 : 1; Sfx.whoosh(false); }
      S.fall.forEach(F => { F.vy += 1500 * dt; F.y += F.vy * dt; const land = CC.gy - (S.h[F.c] + 1) * CC.cell + CC.cell / 2;
        // a falling crate squashes a climber under it
        S.p.forEach((P, i) => { if (i === op || P.stun > 0 || P.top) return; if (Math.abs(P.x - colX(F.c)) < CC.cell * 0.6 && F.y + CC.cell / 2 > P.y - 50 && F.y < P.y) { P.stun = 1.6; P.vy = -300; P.x += (P.x < colX(F.c) ? -1 : 1) * CC.cell * 1.1; Sfx.punch && Sfx.punch(); H.burst(P.x, P.y - 30, ['#ffe680', '#fff'], 10, { speed: 160 }); } });
        if (F.y >= land) { F.done = true; S.h[F.c] = Math.min(9, S.h[F.c] + 1); Sfx.thud(); H.burst(colX(F.c), land + CC.cell / 2, ['#c8a070', '#8a6a40'], 8, { speed: 100 }); } });
      S.fall = S.fall.filter(F => !F.done);
      S.p.forEach((P, i) => { if (i === op) return;
        P.stun = Math.max(0, P.stun - dt);
        const ax = P.stun > 0 || P.top ? 0 : m.axis(i).x; if (Math.abs(ax) > 0.2) P.face = Math.sign(ax);
        // walking: a crate stack higher than your feet blocks you
        const nx = clamp(P.x + ax * 230 * dt, CC.x0 + 14, CC.x0 + CC.cols * CC.cell - 14), probe = nx + Math.sign(ax) * 14;
        if (this.groundAt(S, probe) >= P.y - 4) P.x = nx;
        if (m.pressed(i, 'a') && P.on && P.stun <= 0 && !P.top) { P.vy = -590; P.on = false; if (!m.bot(i)) Sfx.tone(600, 0.06, 'sine', 0.04, 300); }
        P.vy += 2000 * dt; P.y += P.vy * dt; const gy = this.groundAt(S, P.x);
        if (P.y >= gy) { P.y = gy; P.vy = 0; P.on = true; } else P.on = false;
        // standing inside a stack that just grew: pop up on top of it
        if (P.y > gy) P.y = gy;
        const lvl = Math.round((CC.gy - P.y) / CC.cell); P.best = Math.max(P.best, lvl);
        if (lvl >= CC.goal && !P.top && P.on) { P.top = true; Sfx.star && Sfx.star(); H.burst(P.x, P.y - 40, ['#ffe680', '#fff', m.players[i].color], 20, { speed: 220 }); }
      });
      if (!S.done && S.p.filter((P, i) => i !== op && P.top).length >= 2) { S.done = m.t; Sfx.crowd('cheer'); }
      if (S.done && m.t - S.done > 1.5) m.finish(this.score(m, S));
    },
    bot(m, S, i, dt) {
      const v = m.vin[i]; v.a = false; v.ax = 0;
      if (i === S.op) { // crane: hover over the climber who is highest, sometimes build a wall in front of them
        const cl = S.p.map((P, j) => ({ P, j })).filter(o => o.j !== S.op && !o.P.top).sort((a, b) => a.P.y - b.P.y)[0]; if (!cl) return;
        S.crane.plan = S.crane.plan || { t: 0 }; S.crane.plan.t -= dt;
        if (S.crane.plan.t <= 0) { S.crane.plan.t = R.range(0.8, 1.4); if (Math.random() < 0.55) S.crane.plan.x = cl.P.x + cl.P.face * 20; else { let fx = CC.x0 + 30, fd = -1; for (let c = 0; c < CC.cols; c++) { const x = colX(c), d = Math.min(...S.p.filter((P, j) => j !== S.op).map(P => Math.abs(P.x - x))); if (d > fd) { fd = d; fx = x; } } S.crane.plan.x = fx; } }
        const d = S.crane.plan.x - S.crane.x; v.ax = Math.abs(d) < 8 ? 0 : clamp(d / 60, -1, 1); if (Math.abs(d) < 14 && S.crane.cd <= 0 && Math.random() < 0.3) v.a = true; return;
      }
      const P = S.p[i]; if (P.top || P.stun > 0) return;
      // pick the reachable column that is highest near you, step toward it, jump up one or two levels
      const myC = clamp(Math.floor((P.x - CC.x0) / CC.cell), 0, CC.cols - 1), myH = Math.round((CC.gy - P.y) / CC.cell);
      let best = myC, bs = -1e9; for (let c = 0; c < CC.cols; c++) { const s = S.h[c] * 3 - Math.abs(c - myC) * 0.6 - (S.fall.some(F => Math.abs(F.c - c) < 1) ? 4 : 0); if (s > bs) { bs = s; best = c; } }
      const dir = Math.sign(best - myC); if (!dir) { const nb = [myC - 1, myC + 1].filter(c => c >= 0 && c < CC.cols && S.h[c] > myH).sort((a, b) => S.h[a] - S.h[b])[0]; if (nb !== undefined) { v.ax = Math.sign(nb - myC); if (S.h[nb] - myH <= 1 && P.on) v.a = true; } return; }
      v.ax = dir * (0.8 + i * 0.05); const nx = myC + dir; if (nx >= 0 && nx < CC.cols && S.h[nx] > myH && S.h[nx] - myH <= 1 && P.on) { const edge = Math.abs(P.x - (CC.x0 + (dir > 0 ? (myC + 1) : myC) * CC.cell)); if (edge < 40) v.a = true; }
      if (S.fall.some(F => F.c === myC && F.y < P.y - 60)) v.ax = dir || (Math.random() < 0.5 ? -1 : 1);
    },
    score(m, S) { const n = S.p.filter((P, i) => i !== S.op && P.top).length, best = Math.max(...S.p.filter((P, i) => i !== S.op).map(P => P.best)); return [0, 1, 2, 3].map(i => i === S.op ? (n >= 2 ? 0 : 2) : (n >= 2 ? 3 : n + best / 10)); },
    fmt(s) { return s >= 3 ? 'reached the top!' : s === 2 ? 'crane wins' : s === 0 ? 'climbers got up' : `${Math.round((s % 1) * 10)} high`; },
    hud(m, S, i) { return i === S.op ? `🏗️ ${S.p.filter((P, j) => j !== S.op && P.top).length}/2 up` : `🧗 ${S.p.filter((P, j) => j !== S.op && P.top).length}/2 up`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('crane_bg', b => {
        GX.vfill(b, 0, 40, 1280, 640, ['#f8b878', '#f8d8a8', '#c8e0f0']);
        b.fillStyle = 'rgba(255,240,200,0.9)'; b.beginPath(); b.arc(1100, 150, 46, 0, TAU); b.fill();
        for (let k = 0; k < 14; k++) { const x = k * 100 - 20, h = 120 + H.hash(k) * 220; b.fillStyle = 'rgba(90,80,110,0.45)'; b.fillRect(x, CC.gy - h, 80, h); b.fillStyle = 'rgba(255,230,160,0.4)'; for (let y = CC.gy - h + 10; y < CC.gy - 10; y += 22) for (let xx = x + 8; xx < x + 72; xx += 18) if (H.hash(xx + y) > 0.55) b.fillRect(xx, y, 8, 10); }
        // tower crane mast on the left
        b.strokeStyle = '#e8b020'; b.lineWidth = 4; for (let y = 90; y < CC.gy; y += 40) { b.strokeRect(30, y, 40, 40); b.beginPath(); b.moveTo(30, y); b.lineTo(70, y + 40); b.stroke(); }
        GX.vfill(b, 0, CC.gy, 1280, 60, ['#8a8478', '#5a564e']); b.fillStyle = 'rgba(0,0,0,0.2)'; for (let x = 0; x < 1280; x += 50) b.fillRect(x, CC.gy, 2, 60);
        // the jib along the top
        b.fillStyle = '#e8b020'; b.fillRect(20, 84, 1240, 14); b.strokeStyle = '#c89010'; b.lineWidth = 2; for (let x = 20; x < 1260; x += 30) { b.beginPath(); b.moveTo(x, 84); b.lineTo(x + 15, 98); b.lineTo(x + 30, 84); b.stroke(); }
      }));
      // flag line
      const fy = CC.gy - CC.goal * CC.cell; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.setLineDash([12, 10]); g.lineWidth = 3; g.beginPath(); g.moveTo(CC.x0, fy); g.lineTo(CC.x0 + CC.cols * CC.cell, fy); g.stroke(); g.setLineDash([]);
      for (const x of [CC.x0 - 20, CC.x0 + CC.cols * CC.cell + 20]) { g.fillStyle = '#5a4a3a'; g.fillRect(x - 2, fy - 60, 4, 60); g.fillStyle = '#ff5a5a'; g.beginPath(); g.moveTo(x + 2, fy - 60); g.lineTo(x + 36 + Math.sin(t * 6) * 4, fy - 48); g.lineTo(x + 2, fy - 36); g.fill(); }
      // crate stacks
      const crate = (x, y) => { const gr = g.createLinearGradient(x, y, x, y + CC.cell); gr.addColorStop(0, '#d8a868'); gr.addColorStop(1, '#a87038'); g.fillStyle = gr; g.fillRect(x + 2, y + 2, CC.cell - 4, CC.cell - 4);
        g.strokeStyle = '#6a4420'; g.lineWidth = 3; g.strokeRect(x + 3, y + 3, CC.cell - 6, CC.cell - 6); g.beginPath(); g.moveTo(x + 5, y + 5); g.lineTo(x + CC.cell - 5, y + CC.cell - 5); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 6, y + 6, CC.cell - 12, 5); };
      S.h.forEach((h, c) => { for (let k = 0; k < h; k++) crate(CC.x0 + c * CC.cell, CC.gy - (k + 1) * CC.cell); });
      S.fall.forEach(F => { const x = CC.x0 + F.c * CC.cell; g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x + 6, CC.gy - S.h[F.c] * CC.cell - 6, CC.cell - 12, 6); crate(x, F.y - CC.cell / 2); });
      // the trolley, cable and hook with the next crate(s)
      const Cr = S.crane, hx = Cr.x; g.fillStyle = '#3a3a44'; H.rr(g, hx - 30, 90, 60, 22, 5); g.fill(); g.strokeStyle = '#2a2a30'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx - 6, 112); g.lineTo(hx - 6, 150); g.moveTo(hx + 6, 112); g.lineTo(hx + 6, 150); g.stroke();
      if (Cr.cd <= 0.3) for (let k = 0; k < Cr.next; k++) crate(hx - CC.cell / 2 + k * CC.cell - (Cr.next - 1) * CC.cell / 2, 152);
      g.strokeStyle = 'rgba(255,80,80,0.5)'; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(hx, 214); g.lineTo(hx, CC.gy); g.stroke(); g.setLineDash([]);
      // the crane operator in the cab, top-left
      g.fillStyle = '#e8b020'; H.rr(g, 14, 104, 92, 70, 10); g.fill(); g.fillStyle = '#bfe0ff'; H.rr(g, 24, 112, 72, 40, 6); g.fill(); H.av(g, m, S.op, 60, 160, 15, 'determined', { look: { x: (hx - 60) / 600, y: 0.5 }, noFeet: true });
      H.text(g, m.players[S.op].name, 60, 194, 14, m.players[S.op].color, 'center', 'bold');
      // climbers
      S.p.forEach((P, i) => { if (i === S.op) return; GX.shadow && GX.shadow(g, P.x, this.groundAt(S, P.x) + 4, 18, 0.25);
        H.av(g, m, i, P.x, P.y - 2, 20, P.top ? 'cheer' : P.stun > 0 ? 'dizzy' : 'determined', { walk: P.on && Math.abs(m.vin[i].ax || 0) > 0.2 ? 1 : 0, look: { x: P.face, y: -0.3 } });
        if (P.stun > 0) for (let k = 0; k < 3; k++) { const a = t * 7 + k * 2.1; H.star(g, P.x + Math.cos(a) * 18, P.y - 70 + Math.sin(a) * 5, 5, '#ffe680'); }
        if (P.top) H.text(g, '🚩', P.x, P.y - 80, 22, '#fff', 'center'); });
      const up = S.p.filter((P, j) => j !== S.op && P.top).length;
      g.fillStyle = 'rgba(30,20,10,0.75)'; H.rr(g, 470, 46, 340, 34, 12); g.fill(); H.text(g, `🧗 ${up}/2 at the flag   ⏱ ${Math.ceil(Math.max(0, 70 - t))}`, 640, 70, 18, '#fff', 'center', 'bold');
    },
  });

  // ====================================================================== POTTERY WHEEL — shape spinning clay to match the vase
  const PW = { rows: 22, h: 200, maxR: 70, minR: 10 };
  const vaseShapes = [
    y => 0.55 + 0.35 * Math.sin(y * Math.PI) - 0.15 * y,
    y => 0.35 + 0.5 * Math.pow(Math.sin(y * Math.PI * 0.85 + 0.2), 2),
    y => 0.75 - 0.45 * y + 0.2 * Math.sin(y * 9) * y,
    y => 0.4 + 0.45 * Math.exp(-Math.pow((y - 0.35) / 0.2, 2)) + 0.2 * y,
    y => 0.6 + 0.25 * Math.cos(y * Math.PI * 2),
    y => 0.3 + 0.55 * y * (1 - y) * 3.2 * (1 - 0.5 * y),
  ];
  MG.def({
    id: 'pottery', name: 'Pottery Wheel', type: 'Skill', controls: 'Move', dur: 0,
    rows: [['ud', 'Slide your hands up and down the clay'], ['lr', 'Right = press in (thinner) · Left = let it swell (wider)']],
    how: 'Shape the spinning clay to match the dotted vase. Up/down moves your hands, right presses the clay thinner, left lets it swell. Closest match wins — 3 vases!',
    wins: 'Best total match over 3 vases.',
    init(m, S) {
      S.round = 0; S.ph = 'shape'; S.pt = 0; S.tot = [0, 0, 0, 0]; S.last = null; this.newVase(S);
    },
    newVase(S) {
      const f = R.pick(vaseShapes.filter(v => v !== S.f)); S.f = f;
      S.tgt = [...Array(PW.rows)].map((_, k) => clamp(f(k / (PW.rows - 1)), 0.15, 1));
      S.p = [0, 1, 2, 3].map(() => ({ r: Array(PW.rows).fill(0.55), hy: 0.5, act: 0, acc: 0 }));
      S.ph = 'shape'; S.pt = 0;
    },
    match(S, P) { let e = 0; for (let k = 0; k < PW.rows; k++) e += Math.abs(P.r[k] - S.tgt[k]); return Math.max(0, Math.round(100 - e / PW.rows * 260)); },
    update(m, S, dt) {
      S.pt += dt;
      if (S.ph === 'shape') {
        S.p.forEach((P, i) => {
          const a = m.axis(i); P.hy = clamp(P.hy - a.y * 0.9 * dt, 0, 1); P.act = a.x;
          if (Math.abs(a.x) > 0.15) { const c = P.hy * (PW.rows - 1);
            for (let k = 0; k < PW.rows; k++) { const w = Math.exp(-Math.pow((k - c) / 1.6, 2)); P.r[k] = clamp(P.r[k] - a.x * 0.5 * dt * w, 0.12, 1); }
            // clay is soft: neighbours smooth into each other a little
            const r2 = P.r.slice(); for (let k = 1; k < PW.rows - 1; k++) P.r[k] = r2[k] * 0.94 + (r2[k - 1] + r2[k + 1]) * 0.03; }
          P.acc = this.match(S, P);
        });
        if (S.pt > 18) { S.ph = 'judge'; S.pt = 0; S.p.forEach((P, i) => { S.tot[i] += P.acc; }); Sfx.crowd('cheer'); }
      } else if (S.ph === 'judge' && S.pt > 2.6) { S.round++; if (S.round >= 3) m.finish(this.score(m, S)); else this.newVase(S); }
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.ax = v.ay = 0; if (S.ph !== 'shape') return;
      P.bt = (P.bt || 0) - dt;
      if (!P.goal || P.bt <= 0) { let worst = 0, wk = 0; for (let k = 0; k < PW.rows; k++) { const e = Math.abs(P.r[k] - S.tgt[k]); if (e > worst) { worst = e; wk = k; } } P.goal = wk; P.bt = R.range(0.5, 1.1); }
      const gy = P.goal / (PW.rows - 1), d = gy - P.hy;
      if (Math.abs(d) > 0.03) v.ay = -clamp(d * 6, -1, 1); else { const e = P.r[P.goal] - S.tgt[P.goal]; v.ax = Math.abs(e) < 0.02 ? 0 : clamp(e * 5, -1, 1) * (0.6 + i * 0.08); }
    },
    score(m, S) { return S.tot.slice(); },
    fmt(s) { return `${Math.round(s / 3)}% avg`; },
    hud(m, S, i) { return `🏺 ${S.p[i].acc}%`; },
    draw(m, S, g) {
      const t = m.t;
      GX.blit(g, GX.bake('pottery_bg', b => {
        GX.vfill(b, 0, 40, 1280, 680, ['#e8d8c0', '#c8b090']);
        for (let x = 0; x < 1280; x += 90) { b.fillStyle = 'rgba(120,80,40,0.08)'; b.fillRect(x, 40, 4, 500); }
        // shelves of finished pots
        b.fillStyle = '#8a6040'; b.fillRect(0, 140, 1280, 12);
        for (let k = 0; k < 22; k++) { const x = 30 + k * 58, h = 30 + H.hash(k) * 30, w = 14 + H.hash(k * 5) * 14; b.fillStyle = ['#c86a3a', '#4a7aa8', '#e8d8b8', '#6a9a5a'][k % 4]; b.beginPath(); b.ellipse(x, 140 - h / 2, w, h / 2, 0, 0, TAU); b.fill(); b.fillRect(x - w * 0.4, 140 - h - 4, w * 0.8, 8); }
        GX.vfill(b, 0, 560, 1280, 160, ['#7a5a3a', '#4a3420']);
      }));
      S.p.forEach((P, i) => {
        const cx = 160 + i * 320, by = 520, col = m.players[i].color;
        // wheel and splash pan
        g.fillStyle = '#4a4a54'; g.beginPath(); g.ellipse(cx, by + 30, 120, 30, 0, 0, TAU); g.fill(); g.fillStyle = '#6a6a74'; g.beginPath(); g.ellipse(cx, by + 20, 110, 24, 0, 0, TAU); g.fill();
        g.fillStyle = '#8a8a96'; g.beginPath(); g.ellipse(cx, by + 6, 86, 18, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.3)'; for (let k = 0; k < 6; k++) { const a = t * 9 + k; g.fillRect(cx + Math.cos(a) * 70, by + 6 + Math.sin(a) * 13, 6, 2); }
        // target outline
        const yAt = k => by - (k / (PW.rows - 1)) * PW.h, rAt = v => PW.minR + v * (PW.maxR - PW.minR);
        // the clay: wet, shaded like a turned solid
        const gr = g.createLinearGradient(cx - PW.maxR, 0, cx + PW.maxR, 0); gr.addColorStop(0, '#7a4a2a'); gr.addColorStop(0.35, '#c8885a'); gr.addColorStop(0.55, '#e0a070'); gr.addColorStop(1, '#6a3a1e'); g.fillStyle = gr;
        g.beginPath(); g.moveTo(cx - rAt(P.r[0]), yAt(0)); for (let k = 1; k < PW.rows; k++) g.lineTo(cx - rAt(P.r[k]), yAt(k)); for (let k = PW.rows - 1; k >= 0; k--) g.lineTo(cx + rAt(P.r[k]), yAt(k)); g.closePath(); g.fill();
        // spinning throwing rings
        g.strokeStyle = 'rgba(80,40,20,0.25)'; g.lineWidth = 1.5; for (let k = 1; k < PW.rows; k += 2) { const y = yAt(k) + ((t * 30) % 9) - 4; g.beginPath(); g.ellipse(cx, y, rAt(P.r[k]) - 1, 3, 0, 0, Math.PI); g.stroke(); }
        g.fillStyle = '#5a3018'; g.beginPath(); g.ellipse(cx, yAt(PW.rows - 1), rAt(P.r[PW.rows - 1]), 6, 0, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.setLineDash([5, 5]);
        g.beginPath(); for (let k = 0; k < PW.rows; k++) { const x = cx - rAt(S.tgt[k]); k ? g.lineTo(x, yAt(k)) : g.moveTo(x, yAt(k)); } g.stroke();
        g.beginPath(); for (let k = 0; k < PW.rows; k++) { const x = cx + rAt(S.tgt[k]); k ? g.lineTo(x, yAt(k)) : g.moveTo(x, yAt(k)); } g.stroke(); g.setLineDash([]);
        // potter's hands at the working height
        const hy = by - P.hy * PW.h, k = Math.round(P.hy * (PW.rows - 1)), hr = rAt(P.r[k]);
        [-1, 1].forEach(sd => { g.save(); g.translate(cx + sd * (hr + 10), hy); g.scale(sd, 1); g.fillStyle = '#f0c8a0'; g.beginPath(); g.ellipse(4, 0, 12, 9, 0, 0, TAU); g.fill(); g.fillStyle = col; g.fillRect(12, -8, 16, 16); g.restore(); });
        if (Math.abs(P.act) > 0.15 && S.ph === 'shape') { g.fillStyle = 'rgba(200,140,100,0.6)'; for (let q = 0; q < 3; q++) g.fillRect(cx + (Math.random() - 0.5) * hr * 2, hy + Math.random() * 6, 2, 2); }
        // the potter sits behind the wheel
        H.av(g, m, i, cx + 96, by + 70, 18, P.acc >= 85 ? 'cheer' : 'determined', { look: { x: -1, y: -0.5 } });
        g.fillStyle = 'rgba(40,24,10,0.8)'; H.rr(g, cx - 120, 172, 240, 34, 12); g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
        H.text(g, `${m.players[i].name.slice(0, 8)}  ${P.acc}%`, cx, 195, 17, col, 'center', 'bold');
        if (S.ph === 'judge') H.text(g, P.acc >= 90 ? 'Masterpiece!' : P.acc >= 75 ? 'Lovely!' : 'Wobbly…', cx, 240, 22, '#5a2a10', 'center', 'bold');
      });
      g.fillStyle = 'rgba(40,24,10,0.85)'; H.rr(g, 500, 52, 280, 36, 12); g.fill(); H.text(g, S.ph === 'shape' ? `Vase ${S.round + 1}/3 · ⏱ ${Math.ceil(Math.max(0, 18 - S.pt))}` : `Vase ${S.round + 1}/3 · judging…`, 640, 77, 18, '#fff', 'center', 'bold');
    },
  });

  // ====================================================================== SHADOW SHAPES — turn the wire sculpture until its shadow matches
  const SCULPT = [ // 3D wire sculptures: lists of segments
    [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, 1], null, [1, -1, -1], [1, -1, 1], null, [1, 1, -1], [1, 1, 1], null, [-1, 1, -1], [-1, 1, 1]], // cube
    [[0, -1.4, 0], [1, 0.6, -0.6], [-1, 0.6, -0.6], [0, -1.4, 0], [0, 0.6, 1.1], [1, 0.6, -0.6], null, [-1, 0.6, -0.6], [0, 0.6, 1.1]], // pyramid
    [[-1.2, 0, 0], [1.2, 0, 0], null, [0, -1.2, 0], [0, 1.2, 0], null, [0, 0, -1.2], [0, 0, 1.2], null, [1.2, 0, 0], [0, -1.2, 0], [-1.2, 0, 0], [0, 1.2, 0], [1.2, 0, 0]], // star cross
    [[-1, 1, 0], [-1, -1, 0], [0, 0, 0.8], [1, -1, 0], [1, 1, 0], null, [0, 0, 0.8], [0, 1.3, -0.6]], // letter-ish bird
    [[0, -1.3, 0], [0.6, -0.2, 0.5], [0, 1.2, 0], [-0.6, -0.2, -0.5], [0, -1.3, 0], null, [0.6, -0.2, 0.5], [1.2, 0.2, -0.3], null, [-0.6, -0.2, -0.5], [-1.2, 0.2, 0.3]], // fish
  ];
  const proj = (p, yaw, pitch) => { const [x, y, z] = p, cx = Math.cos(yaw), sx = Math.sin(yaw), x1 = x * cx + z * sx, z1 = -x * sx + z * cx, cp = Math.cos(pitch), sp = Math.sin(pitch), y1 = y * cp - z1 * sp; return [x1, y1]; };
  const angErr = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  MG.def({
    id: 'shadowshapes', name: 'Shadow Shapes', type: 'Puzzle', controls: 'Move + A', dur: 75,
    rows: [['pad', 'Turn the wire sculpture'], ['a', 'Lock it in when the shadow matches']],
    how: 'A lamp casts your wire sculpture\'s shadow on the wall. Turn it (stick) until the shadow matches the target, then press A. Wrong lock = short wait.',
    wins: 'Most shadows matched.',
    init(m, S) {
      S.p = [0, 1, 2, 3].map(() => ({ k: 0, yaw: 0, pitch: 0, sc: 0, wait: 0, ok: 0, last: null }));
      S.q = [...Array(40)].map((_, k) => ({ s: k % SCULPT.length === 0 ? Math.floor(Math.random() * SCULPT.length) : (k * 3 + 1) % SCULPT.length, yaw: R.range(-2.6, 2.6), pitch: R.range(-0.7, 0.7) }));
      S.p.forEach(P => this.start(S, P));
    },
    start(S, P) { const Q = S.q[P.k % S.q.length]; P.yaw = Q.yaw + R.pick([-1, 1]) * R.range(0.8, 1.5); P.pitch = clamp(Q.pitch + R.pick([-1, 1]) * R.range(0.35, 0.7), -1.4, 1.4); P.kick = 0; },
    err(S, P) { const Q = S.q[P.k % S.q.length]; // compare shadows point by point (handles symmetric shapes)
      const pts = SCULPT[Q.s].filter(Boolean); let e = 0; pts.forEach(p => { const a = proj(p, P.yaw, P.pitch), b = proj(p, Q.yaw, Q.pitch); e += Math.hypot(a[0] - b[0], a[1] - b[1]); }); return e / pts.length; },
    update(m, S, dt) {
      S.p.forEach((P, i) => {
        P.ok = Math.max(0, P.ok - dt);
        if (P.wait > 0) { P.wait -= dt; return; }
        const a = m.axis(i); P.yaw += a.x * 1.6 * dt; P.pitch = clamp(P.pitch + a.y * 1.2 * dt, -1.4, 1.4);
        if (m.pressed(i, 'a')) { const e = this.err(S, P);
          if (e < 0.22) { P.sc++; P.ok = 0.8; P.k++; this.start(S, P); Sfx.coin(); }
          else { P.wait = 1.2; Sfx.bad(); } }
      });
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = false; v.ax = v.ay = 0; if (P.wait > 0) return;
      const Q = S.q[P.k % S.q.length], e = this.err(S, P);
      // try a small step each way and keep whichever lowers the shadow error (a patient human-like search)
      const tryE = (dy, dp) => { const o = { yaw: P.yaw + dy, pitch: clamp(P.pitch + dp, -1.4, 1.4) }; return this.err(S, o === P ? P : Object.assign({ k: P.k }, o)); };
      const s = 0.05, ex = tryE(s, 0) - tryE(-s, 0), ey = tryE(0, s) - tryE(0, -s);
      v.ax = clamp(-ex * 12, -1, 1) * (0.28 + i * 0.05); v.ay = clamp(-ey * 12, -1, 1) * (0.28 + i * 0.05);
      P.hold = (P.hold || 0) + (e < 0.12 ? dt : -P.hold);
      if (e < 0.12 && P.hold > 0.8 + i * 0.15) v.a = !m.prev[i].a;
      // stuck in a false dip: spin away for a moment, then search again
      if (P.kick > 0) { P.kick -= dt; v.ax = P.kickX; v.ay = P.kickY; return; }
      if (e > 0.18 && Math.abs(ex) < 0.004 && Math.abs(ey) < 0.004) { P.kick = R.range(0.4, 0.9); P.kickX = R.pick([-1, 1]); P.kickY = R.range(-0.6, 0.6); }
    },
    score(m, S) { return S.p.map(P => P.sc); },
    fmt(s) { return `${s} matched`; },
    hud(m, S, i) { return `🔦 ${S.p[i].sc}`; },
    draw(m, S, g) {
      const t = m.t;
      g.fillStyle = '#100c18'; g.fillRect(0, 40, 1280, 680);
      S.p.forEach((P, i) => {
        const ox = (i % 2) * 640, oy = 40 + Math.floor(i / 2) * 340, col = m.players[i].color, Q = S.q[P.k % S.q.length], pts = SCULPT[Q.s];
        g.save(); g.beginPath(); g.rect(ox, oy, 640, 340); g.clip();
        GX.blit(g, GX.bake('shadow_room', b => {
          GX.vfill(b, 0, 0, 640, 340, ['#3a3040', '#2a2230']);
          // plaster wall lit by the lamp
          const wg = b.createRadialGradient(400, 150, 20, 400, 150, 260); wg.addColorStop(0, '#f4e8d0'); wg.addColorStop(0.6, '#c8b898'); wg.addColorStop(1, '#4a4048'); b.fillStyle = wg; b.fillRect(250, 30, 370, 250);
          b.fillStyle = '#5a4630'; b.fillRect(0, 280, 640, 60); b.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 0; x < 640; x += 64) b.fillRect(x, 280, 2, 60);
          // the lamp
          b.fillStyle = '#2a2a30'; b.fillRect(36, 200, 8, 80); b.fillStyle = '#c8a040'; b.beginPath(); b.moveTo(20, 200); b.lineTo(60, 200); b.lineTo(50, 170); b.lineTo(30, 170); b.closePath(); b.fill();
        }), ox, oy, 640, 340, 0, 0, 640, 340);
        H.glow(g, ox + 40, oy + 196, 60, 'rgba(255,230,160,0.5)');
        // the target shadow (faint guide) and your live shadow on the wall
        const draw = (yaw, pitch, cx, cy, sz, style, w) => { g.strokeStyle = style; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); let pen = false;
          pts.forEach(p => { if (!p) { pen = false; return; } const [x, y] = proj(p, yaw, pitch); if (!pen) { g.moveTo(cx + x * sz, cy + y * sz); pen = true; } else g.lineTo(cx + x * sz, cy + y * sz); }); g.stroke(); };
        draw(Q.yaw, Q.pitch, ox + 435, oy + 150, 62, 'rgba(255,80,80,0.5)', 10);
        draw(P.yaw, P.pitch, ox + 435, oy + 150, 62, 'rgba(20,14,24,0.85)', 7);
        // the real wire sculpture on its stand (lit side bright)
        g.fillStyle = '#3a3a44'; g.fillRect(ox + 146, oy + 210, 8, 70); g.fillStyle = '#5a5a66'; g.beginPath(); g.ellipse(ox + 150, oy + 282, 30, 8, 0, 0, TAU); g.fill();
        draw(P.yaw, P.pitch, ox + 150, oy + 160, 36, '#e8e0d0', 4); draw(P.yaw, P.pitch, ox + 150, oy + 160, 36, 'rgba(255,200,120,0.6)', 1.5);
        // header
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(ox, oy, 640, 34); H.av(g, m, i, ox + 22, oy + 30, 12, P.ok > 0 ? 'cheer' : P.wait > 0 ? 'sad' : 'determined', {});
        H.text(g, m.players[i].name, ox + 44, oy + 24, 16, col, 'left', 'bold'); H.text(g, `🔦 ${P.sc}`, ox + 620, oy + 24, 17, '#ffe8b0', 'right', 'bold');
        const e = this.err(S, P), close = clamp(1 - e / 0.9, 0, 1); g.fillStyle = 'rgba(0,0,0,0.5)'; H.rr(g, ox + 270, oy + 296, 330, 18, 9); g.fill(); g.fillStyle = close > 0.82 ? '#7ae07a' : close > 0.5 ? '#ffd34d' : '#ff7a5a'; H.rr(g, ox + 272, oy + 298, 326 * close, 14, 7); g.fill();
        H.text(g, 'match', ox + 250, oy + 310, 13, '#e8e0d0', 'right', 'bold');
        if (P.ok > 0) { g.fillStyle = `rgba(160,255,160,${P.ok * 0.3})`; g.fillRect(ox, oy, 640, 340); H.text(g, 'MATCH!', ox + 435, oy + 160, 36, '#dfffe0', 'center', 'bold'); }
        if (P.wait > 0) H.text(g, 'Not quite…', ox + 435, oy + 250, 20, '#ffb0a0', 'center', 'bold');
        g.restore(); g.strokeStyle = '#05030a'; g.lineWidth = 4; g.strokeRect(ox, oy, 640, 340);
      });
      g.fillStyle = 'rgba(0,0,0,0.75)'; H.rr(g, 590, 360, 100, 40, 14); g.fill(); H.text(g, `⏱ ${Math.ceil(Math.max(0, 75 - t))}`, 640, 386, 18, '#fff', 'center', 'bold');
    },
  });
})();
