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
      GX.blit(g, GX.bake('blanket_bg2', b => {
        GX.vfill(b, 0, 40, 1280, 600, ['#6ab8f0', '#a8dcff', '#e8f6ff']);
        { const sg = b.createRadialGradient(1120, 110, 10, 1120, 110, 220); sg.addColorStop(0, 'rgba(255,250,210,0.95)'); sg.addColorStop(0.15, 'rgba(255,240,180,0.6)'); sg.addColorStop(1, 'rgba(255,240,180,0)'); b.fillStyle = sg; b.fillRect(880, 40, 400, 320); }
        // soft shaded clouds
        [[150, 100, 1], [420, 140, 0.8], [900, 90, 0.9], [1180, 220, 0.7]].forEach(([x, y, k]) => { [[0, 0, 44], [40, 8, 34], [-38, 10, 32], [16, -18, 30]].forEach(([dx, dy, r]) => { const cg = b.createRadialGradient(x + dx * k - 8, y + dy * k - 10, 4, x + dx * k, y + dy * k, r * k); cg.addColorStop(0, '#ffffff'); cg.addColorStop(1, 'rgba(220,235,250,0.9)'); b.fillStyle = cg; b.beginPath(); b.arc(x + dx * k, y + dy * k, r * k, 0, TAU); b.fill(); }); });
        // three layers of rolling hills
        [[440, 60, 230, ['#a8d4a0', '#90c488']], [500, 34, 150, ['#86c070', '#6aa85a']], [560, 20, 100, ['#6ab05a', '#4e9442']]].forEach(([base, amp, per, cols], li) => { const hg = b.createLinearGradient(0, base - amp, 0, 640); hg.addColorStop(0, cols[0]); hg.addColorStop(1, cols[1]); b.fillStyle = hg; b.beginPath(); b.moveTo(0, 640); for (let x = 0; x <= 1280; x += 16) b.lineTo(x, base - Math.sin(x / per + li * 2) * amp - Math.sin(x / (per * 0.37) + li) * amp * 0.15); b.lineTo(1280, 640); b.fill(); });
        // red barn on the left hill, windmill on the right
        { const x = 230, y = 430; b.fillStyle = 'rgba(0,0,0,0.15)'; b.fillRect(x - 4, y + 64, 120, 6); b.fillStyle = '#b8342a'; b.fillRect(x, y, 110, 66); b.fillStyle = '#8a2420'; b.beginPath(); b.moveTo(x - 10, y + 2); b.lineTo(x + 55, y - 40); b.lineTo(x + 120, y + 2); b.fill(); b.fillStyle = '#7a1e1a'; b.fillRect(x + 40, y + 22, 30, 44); b.strokeStyle = '#f4f0e8'; b.lineWidth = 2; b.strokeRect(x + 40, y + 22, 30, 44); b.fillStyle = 'rgba(255,255,255,0.08)'; for (let k = 0; k < 9; k++) b.fillRect(x + 4 + k * 12, y + 2, 2, 62); b.lineWidth = 3; b.beginPath(); b.moveTo(x + 40, y + 22); b.lineTo(x + 70, y + 66); b.moveTo(x + 70, y + 22); b.lineTo(x + 40, y + 66); b.stroke(); b.fillStyle = '#f4f0e8'; b.fillRect(x + 48, y - 16, 14, 12); }
        { const x = 1010, y = 400; b.fillStyle = '#e8e0d0'; b.beginPath(); b.moveTo(x - 14, y + 90); b.lineTo(x - 7, y); b.lineTo(x + 7, y); b.lineTo(x + 14, y + 90); b.fill(); b.strokeStyle = '#8a7a6a'; b.lineWidth = 5; for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.4; b.beginPath(); b.moveTo(x, y); b.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46); b.stroke(); } b.fillStyle = '#5a4a3a'; b.beginPath(); b.arc(x, y, 5, 0, TAU); b.fill(); }
        // the big oak: buttress roots, ridged bark, a full round canopy with light on top
        const tx = BB.tree.x;
        { const tg = b.createLinearGradient(tx - 40, 0, tx + 40, 0); tg.addColorStop(0, '#4a2e18'); tg.addColorStop(0.35, '#7a5230'); tg.addColorStop(0.7, '#6a4426'); tg.addColorStop(1, '#3a2210'); b.fillStyle = tg;
          b.beginPath(); b.moveTo(tx - 34, 200); b.lineTo(tx - 38, 600); b.quadraticCurveTo(tx - 70, 636, tx - 96, 642); b.lineTo(tx + 96, 642); b.quadraticCurveTo(tx + 70, 636, tx + 38, 600); b.lineTo(tx + 34, 200); b.fill();
          b.strokeStyle = 'rgba(30,15,5,0.35)'; b.lineWidth = 2; for (let k = 0; k < 7; k++) { const x = tx - 26 + k * 9; b.beginPath(); b.moveTo(x, 210); for (let y = 210; y < 620; y += 30) b.lineTo(x + Math.sin(y / 40 + k) * 3, y); b.stroke(); } }
        b.strokeStyle = '#5a3a20'; b.lineCap = 'round'; b.lineWidth = 20; b.beginPath(); b.moveTo(tx, 300); b.quadraticCurveTo(tx - 120, 230, tx - 240, 240); b.moveTo(tx, 280); b.quadraticCurveTo(tx + 130, 220, tx + 250, 230); b.stroke();
        for (let k = 0; k < 90; k++) { const a = H.hash(k * 5) * TAU, rr = Math.sqrt(H.hash(k * 11)), x = tx + Math.cos(a) * rr * 300, y = 175 + Math.sin(a) * rr * 120, r = 34 + H.hash(k * 3) * 26;
          const lg = b.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r); const lit = 0.5 - (y - 175) / 240; lg.addColorStop(0, lit > 0.4 ? '#8ad86a' : '#6ac050'); lg.addColorStop(0.7, '#3e9a38'); lg.addColorStop(1, '#246a24'); b.fillStyle = lg; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); }
        for (let k = 0; k < 160; k++) { const a = H.hash(k * 7 + 1) * TAU, rr = Math.sqrt(H.hash(k * 13 + 2)), x = tx + Math.cos(a) * rr * 310, y = 175 + Math.sin(a) * rr * 125; b.fillStyle = y < 175 ? 'rgba(190,250,150,0.35)' : 'rgba(10,50,10,0.25)'; b.beginPath(); b.ellipse(x, y, 7, 4, a, 0, TAU); b.fill(); }
        // the chicks' home nest, sitting in the canopy
        b.fillStyle = '#8a6a3a'; b.beginPath(); b.ellipse(tx, BB.tree.y + 24, 56, 20, 0, 0, TAU); b.fill(); b.fillStyle = '#5a3a1a'; b.beginPath(); b.ellipse(tx, BB.tree.y + 16, 42, 9, 0, 0, TAU); b.fill(); b.strokeStyle = '#4a3018'; b.lineWidth = 2; for (let k = 0; k < 16; k++) { b.beginPath(); b.moveTo(tx - 52 + k * 7, BB.tree.y + 12); b.lineTo(tx - 46 + k * 7 + (k % 2 ? 4 : -4), BB.tree.y + 40); b.stroke(); }
        // wooden fence and the meadow
        b.fillStyle = '#c8a070'; for (let x = 0; x < 1280; x += 64) { b.fillRect(x + 6, 586, 10, 56); } b.fillRect(0, 598, 1280, 8); b.fillRect(0, 620, 1280, 8); b.fillStyle = 'rgba(0,0,0,0.12)'; b.fillRect(0, 606, 1280, 2); b.fillRect(0, 628, 1280, 2);
        GX.vfill(b, 0, BB.gy, 1280, 80, ['#62b046', '#3a7a2a']);
        for (let k = 0; k < 900; k++) { const x = H.hash(k * 3) * 1280, y = BB.gy + H.hash(k * 7) * 80; b.strokeStyle = k % 3 ? 'rgba(30,80,20,0.4)' : 'rgba(190,250,140,0.45)'; b.lineWidth = 1.5; b.beginPath(); b.moveTo(x, y + 6); b.lineTo(x + (H.hash(k) - 0.5) * 4, y - 2); b.stroke(); }
        for (let k = 0; k < 40; k++) { const x = H.hash(k * 17) * 1280, y = BB.gy + 10 + H.hash(k * 19) * 60; b.fillStyle = ['#ffffff', '#ffe060', '#ff8ab0', '#b8a0ff'][k % 4]; for (let p = 0; p < 5; p++) { b.beginPath(); b.arc(x + Math.cos(p * 1.26) * 3, y + Math.sin(p * 1.26) * 3, 2.4, 0, TAU); b.fill(); } b.fillStyle = '#ffb020'; b.beginPath(); b.arc(x, y, 1.6, 0, TAU); b.fill(); }
      }));
      // nests on posts at the sides: woven twigs, straw and eggs
      BB.nest.forEach((N, tm) => { const c = MG.TEAMC[tm];
        GX.vfill(g, N.x - 9, N.y + 10, 18, BB.gy - N.y - 10, ['#9a7a54', '#5a3a20']); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(N.x + 3, N.y + 10, 6, BB.gy - N.y - 10);
        const ng = g.createRadialGradient(N.x, N.y - 6, 10, N.x, N.y + 4, 64); ng.addColorStop(0, '#a8864a'); ng.addColorStop(1, '#6a4a22'); g.fillStyle = ng; g.beginPath(); g.ellipse(N.x, N.y + 6, 62, 26, 0, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(60,36,14,0.8)'; g.lineWidth = 2; for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI; g.beginPath(); g.moveTo(N.x - Math.cos(a) * 58, N.y + 10 + Math.sin(a) * 12); g.quadraticCurveTo(N.x - Math.cos(a + 0.4) * 50, N.y - 4, N.x - Math.cos(a + 0.8) * 58, N.y + 8); g.stroke(); }
        g.fillStyle = '#3a2410'; g.beginPath(); g.ellipse(N.x, N.y - 2, 46, 12, 0, 0, TAU); g.fill(); g.strokeStyle = '#e8c870'; g.lineWidth = 1.2; for (let k = 0; k < 10; k++) { g.beginPath(); g.moveTo(N.x - 40 + k * 8, N.y - 4); g.lineTo(N.x - 34 + k * 8, N.y + 2); g.stroke(); }
        g.fillStyle = c; H.rr(g, N.x - 40, N.y - 84, 80, 34, 12); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.stroke(); H.text(g, String(S.sc[tm]), N.x, N.y - 58, 24, '#fff', 'center', 'bold');
        for (let k = 0; k < Math.min(6, S.sc[tm]); k++) chickArt(g, N.x - 30 + k * 12, N.y - 6, 0.45, 0, false, t + k, false); });
      // chicks
      S.ch.forEach(C => { if (C.st === 'nest') return; const s = C.st === 'run' ? 0.8 : 1; GX.shadow ? GX.shadow(g, C.x, BB.gy + 6, 14, 0.25) : 0; chickArt(g, C.x, C.y + (C.st === 'run' ? -Math.abs(Math.sin(C.t * 18)) * 6 : 0), s, C.st === 'run' ? 0 : C.rot, C.gold, t, C.vy > 300); });
      // holders and their blankets
      [0, 1].forEach(tm => { const [A, B] = this.ends(S, tm), L = B.x - A.x, sag = 30 * (1 - (L - BB.minL) / (BB.maxL - BB.minL)), c = MG.TEAMC[tm], y0 = BB.hy;
        const pf = S.puff.find(p => p.tm === tm), dip = pf ? Math.sin(pf.t / 0.4 * Math.PI) * 16 : 0, dx = pf ? pf.x : (A.x + B.x) / 2;
        // a patchwork quilt held at both ends: curved top face with a checked pattern, a darker front edge and stitching
        const x0 = A.x + 16, x1 = B.x - 16, cy = y0 + sag * 2 + dip * 2, top = (u, off) => { const tt = u, a1 = (1 - tt) * (1 - tt), b1 = 2 * (1 - tt) * tt, c1 = tt * tt; return [a1 * x0 + b1 * dx + c1 * x1, a1 * (y0 + off) + b1 * (cy + off) + c1 * (y0 + off)]; };
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse((x0 + x1) / 2, BB.gy + 4, (x1 - x0) / 2 + 10, 7, 0, 0, TAU); g.fill();
        g.save(); g.beginPath(); for (let k = 0; k <= 16; k++) { const [x, y] = top(k / 16, -8); k ? g.lineTo(x, y) : g.moveTo(x, y); } for (let k = 16; k >= 0; k--) { const [x, y] = top(k / 16, 6); g.lineTo(x, y); } g.closePath(); g.clip();
        g.fillStyle = Char.shade(c, 0.25); g.fillRect(x0 - 10, y0 - 20, x1 - x0 + 20, sag * 2 + 60);
        for (let k = 0; k < 16; k++) { const [xa, ya] = top(k / 16, -8), [xb] = top((k + 1) / 16, -8); g.fillStyle = k % 2 ? Char.shade(c, -0.05) : '#fff6e8'; g.fillRect(xa, ya - 2, xb - xa + 0.5, 7); g.fillStyle = k % 2 ? '#fff6e8' : Char.shade(c, -0.05); g.fillRect(xa, ya + 5, xb - xa + 0.5, 9); }
        g.restore();
        g.fillStyle = Char.shade(c, -0.35); g.beginPath(); for (let k = 0; k <= 16; k++) { const [x, y] = top(k / 16, 6); k ? g.lineTo(x, y) : g.moveTo(x, y); } for (let k = 16; k >= 0; k--) { const [x, y] = top(k / 16, 13); g.lineTo(x, y); } g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); for (let k = 0; k <= 16; k++) { const [x, y] = top(k / 16, -5); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.setLineDash([]);
        g.fillStyle = Char.shade(c, -0.2); [[x0, y0], [x1, y0]].forEach(([x, y]) => { for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + (x === x0 ? -4 : 4), y + 12 + k * 4, 3, 5, 0, 0, TAU); g.fill(); } });
        [A, B].forEach((P, k) => { const i = S.p.indexOf(P), hx = k ? -1 : 1;
          H.av(g, m, i, P.x, BB.gy - 4, 22, P.flick > 0 ? 'determined' : 'happy', { walk: Math.abs(P.vx) > 30 ? 1 : 0, look: { x: hx, y: -0.4 }, hands: { n: { x: -1.25, y: -0.3, d: 180, o: false, m: true }, f: { x: -0.95, y: -0.1, d: 175, o: false, m: false } } }); }); });
      g.fillStyle = 'rgba(20,40,20,0.7)'; H.rr(g, 590, 52, 100, 36, 12); g.fill(); H.text(g, `⏱ ${Math.ceil(Math.max(0, 70 - t))}`, 640, 77, 19, '#fff', 'center', 'bold');
    },
  });

  // ====================================================================== SOFA MOVERS (2 vs 2) — each of you carries one end of a sofa through the house
  const SM = { L: 150, hh: 310 };
  const SM_WALLS = [ // local coords inside a 1280 x 310 strip: [x, y, w, h] — four walls with doors, then furniture
    [300, 0, 26, 190], [466, 100, 26, 210], [800, 0, 26, 170], [1060, 140, 26, 170],
    [600, 120, 90, 70], [700, 240, 60, 70], [900, 0, 100, 50],
  ];
  // the route is found once by a search over (centre x, centre y, angle): the bots follow it, players have to work it out
  let SM_PATH = null;
  const smPath = hits => { if (SM_PATH) return SM_PATH;
    const ST = 8, NX = 170, NY = 39, NA = 13, ang = k => (-90 + k * 15) * Math.PI / 180, id = (i, j, k) => (i * NY + j) * NA + k, prev = new Int32Array(NX * NY * NA).fill(-2);
    const ok = (i, j, k) => { const cx = i * ST, cy = j * ST, a = ang(k), dx = Math.cos(a) * SM.L / 2, dy = Math.sin(a) * SM.L / 2; return !hits(cx - dx, cy - dy, cx + dx, cy + dy); };
    const st = [Math.round(150 / ST), Math.round(245 / ST), 6], q = [st]; prev[id(...st)] = -1; let goal = null, qi = 0;
    while (qi < q.length) { const [i, j, k] = q[qi++]; if (i * ST - Math.abs(Math.cos(ang(k))) * SM.L / 2 > 1188) { goal = [i, j, k]; break; }
      for (const [di, dj, dk] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const n = [i + di, j + dj, k + dk]; if (n[0] < 0 || n[0] >= NX || n[1] < 0 || n[1] >= NY || n[2] < 0 || n[2] >= NA) continue; const nid = id(...n); if (prev[nid] !== -2) continue; if (ok(...n)) { prev[nid] = id(i, j, k); q.push(n); } else prev[nid] = -3; } }
    const path = []; let c = goal ? id(...goal) : -1; while (c >= 0) { const k = c % NA, j = Math.floor(c / NA) % NY, i = Math.floor(c / NA / NY); path.unshift({ x: i * ST, y: j * ST, a: ang(k) }); c = prev[c]; }
    return (SM_PATH = path); };
  const sofaArt = (g, ax, ay, bx, by, col, cracks, t) => {
    const cx = (ax + bx) / 2, cy = (ay + by) / 2, a = Math.atan2(by - ay, bx - ax), L = Math.hypot(bx - ax, by - ay), sh = k => Char.shade(col, k);
    g.save(); g.translate(cx, cy); g.rotate(a);
    // soft floor shadow and four little wooden feet
    g.fillStyle = 'rgba(0,0,0,0.28)'; H.rr(g, -L / 2 - 4, -16, L + 10, 44, 12); g.fill();
    g.fillStyle = '#5a3a20'; [[-L / 2 + 2, -22], [L / 2 - 8, -22], [-L / 2 + 2, 14], [L / 2 - 8, 14]].forEach(([x, y]) => { g.fillRect(x, y, 6, 8); });
    // base frame
    const base = g.createLinearGradient(0, -22, 0, 20); base.addColorStop(0, sh(0.15)); base.addColorStop(1, sh(-0.4)); g.fillStyle = base; H.rr(g, -L / 2, -22, L, 42, 10); g.fill();
    // raised backrest along one side, with a piped edge
    const back = g.createLinearGradient(0, -24, 0, -8); back.addColorStop(0, sh(0.05)); back.addColorStop(1, sh(-0.35)); g.fillStyle = back; H.rr(g, -L / 2 + 2, -24, L - 4, 15, 7); g.fill();
    g.strokeStyle = sh(0.4); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-L / 2 + 10, -22); g.lineTo(L / 2 - 10, -22); g.stroke();
    // seat cushions: puffy, with seams, sheen and a button each
    const n = L > 150 ? 3 : 2, cw = (L - 36) / n;
    for (let k = 0; k < n; k++) { const x = -L / 2 + 18 + k * cw;
      const cg = g.createLinearGradient(0, -9, 0, 15); cg.addColorStop(0, sh(0.35)); cg.addColorStop(1, sh(-0.08)); g.fillStyle = cg; H.rr(g, x + 1, -9, cw - 3, 24, 7); g.fill();
      g.strokeStyle = sh(-0.45); g.lineWidth = 1.2; H.rr(g, x + 1, -9, cw - 3, 24, 7); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.28)'; H.rr(g, x + 5, -7, cw - 12, 5, 3); g.fill();
      g.fillStyle = sh(-0.4); g.beginPath(); g.arc(x + cw / 2, 3, 1.8, 0, TAU); g.fill(); }
    // puffy rolled armrests
    [-1, 1].forEach(sd => { const x = sd < 0 ? -L / 2 - 6 : L / 2 - 10, ag = g.createLinearGradient(x, 0, x + 16, 0); ag.addColorStop(0, sd < 0 ? sh(0.25) : sh(-0.15)); ag.addColorStop(1, sd < 0 ? sh(-0.2) : sh(-0.45)); g.fillStyle = ag; H.rr(g, x, -22, 16, 42, 8); g.fill(); g.strokeStyle = sh(-0.5); g.lineWidth = 1.2; H.rr(g, x, -22, 16, 42, 8); g.stroke(); });
    // a cheerful throw pillow
    g.save(); g.translate(-L / 2 + 26, -6); g.rotate(-0.35); g.fillStyle = '#fff3c8'; H.rr(g, -8, -7, 16, 14, 4); g.fill(); g.fillStyle = '#e8a83a'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); g.restore();
    // bumps leave scuffs and tears
    g.strokeStyle = 'rgba(40,20,10,0.55)'; g.lineWidth = 1.6; for (let k = 0; k < cracks; k++) { const x = -L / 4 + k * L / 4; g.beginPath(); g.moveTo(x, -6); g.lineTo(x + 5, 1); g.lineTo(x - 3, 6); g.lineTo(x + 2, 12); g.stroke(); g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(x + 4, 4, 2, 0, TAU); g.fill(); }
    g.restore();
  };
  MG.def({
    id: 'sofamovers', name: 'Sofa Movers', type: 'Team', mode: '2v2', controls: 'Move', dur: 80,
    rows: [['pad', 'Move YOUR end of the sofa — your teammate moves the other end']],
    how: '2v2. Each of you holds one end of a sofa. Tilt and turn it through narrow rooms, doors and furniture to the truck. Plan the turns together — bumps slow you!',
    wins: 'The team that delivers the most sofas.',
    init(m, S) {
      S.sc = [0, 0]; S.prog = [0, 0];
      S.t = [0, 1].map(tm => this.newSofa(tm));
      S.p = [0, 1, 2, 3].map(i => { const tm = m.teamOf(i), mates = [0, 1, 2, 3].filter(j => m.teamOf(j) === tm); return { tm, end: mates.indexOf(i) }; });
    },
    newSofa(tm) { return { a: { x: 75, y: 245 }, b: { x: 75 + SM.L, y: 245 }, bump: 0, cracks: 0, done: 0, wp: 0 }; },
    oy: tm => 60 + tm * 330,
    hits(ax, ay, bx, by) { for (let k = 0; k <= 10; k++) { const x = ax + (bx - ax) * k / 10, y = ay + (by - ay) * k / 10; if (y < 14 || y > SM.hh - 14 || x < 10) return true; for (const [wx, wy, ww, wh] of SM_WALLS) if (x > wx - 14 && x < wx + ww + 14 && y > wy - 14 && y < wy + wh + 14) return true; } return false; },
    update(m, S, dt) {
      [0, 1].forEach(tm => {
        const T = S.t[tm]; T.bump = Math.max(0, T.bump - dt);
        if (T.done > 0) { T.done -= dt; if (T.done <= 0) S.t[tm] = this.newSofa(tm); return; }
        const holders = S.p.map((P, i) => ({ P, i })).filter(o => o.P.tm === tm), sp = T.bump > 0 ? 70 : 170;
        // each holder pushes their end; the sofa stays rigid. A blocked move slides along the wall instead of sticking
        const mv = holders.map(({ P, i }) => { const a = m.axis(i); return { e: P.end, x: a.x * sp * dt, y: a.y * sp * dt }; });
        const tryMove = (fx, fy) => { const na = { x: T.a.x, y: T.a.y }, nb = { x: T.b.x, y: T.b.y };
          mv.forEach(M => { const E = M.e ? nb : na; E.x += M.x * fx; E.y += M.y * fy; });
          const dx = nb.x - na.x, dy = nb.y - na.y, d = Math.hypot(dx, dy) || 1, o = (d - SM.L) / 2, ux = dx / d, uy = dy / d;
          na.x += ux * o; na.y += uy * o; nb.x -= ux * o; nb.y -= uy * o; return this.hits(na.x, na.y, nb.x, nb.y) ? null : [na, nb]; };
        const moving = mv.some(M => Math.abs(M.x) + Math.abs(M.y) > 0.01);
        if (moving) { const r = tryMove(1, 1);
          if (r) { T.a = r[0]; T.b = r[1]; }
          else { if (T.bump <= 0) { T.bump = 0.5; T.cracks = Math.min(3, T.cracks + 1); Sfx.thud(); H.shake(2); }
            const alt = tryMove(1, 0) || tryMove(0, 1) || tryMove(0.5, 0.5); if (alt) { T.a = alt[0]; T.b = alt[1]; } } }
        if (Math.min(T.a.x, T.b.x) > 1180) { S.sc[tm]++; T.done = 1.2; Sfx.coin(); Sfx.crowd && Sfx.crowd('cheer'); H.pop('+1 🛋️', 1180, this.oy(tm) + 120, MG.TEAMC[tm], 30); }
      });
    },
    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i], T = S.t[P.tm]; v.ax = v.ay = 0; if (T.done > 0) return;
      const path = smPath(this.hits.bind(this)), cx = (T.a.x + T.b.x) / 2, cy = (T.a.y + T.b.y) / 2, ca = Math.atan2(T.b.y - T.a.y, T.b.x - T.a.x);
      // where along the planned route is the sofa now? (look a little ahead of the last known spot)
      let best = T.wp, bd = 1e9; for (let k = T.wp; k < Math.min(path.length, T.wp + 40); k++) { const p = path[k], d = Math.hypot(p.x - cx, p.y - cy) + Math.abs(p.a - ca) * 60; if (d < bd) { bd = d; best = k; } }
      if (i === S.p.findIndex(Q => Q.tm === P.tm)) T.wp = best;
      if (T.lastWp !== best) { T.lastWp = best; T.stuck = 0; } else T.stuck = (T.stuck || 0) + dt / 2;
      const W = path[Math.min(path.length - 1, best + 2)], E = P.end ? T.b : T.a, sgn = P.end ? 1 : -1;
      const tx = W.x + sgn * Math.cos(W.a) * SM.L / 2, ty = W.y + sgn * Math.sin(W.a) * SM.L / 2, ex = tx - E.x, ey = ty - E.y, e = Math.hypot(ex, ey);
      const slow = 0.62 + ((i * 7) % 4) * 0.09; if (e > 2) { v.ax = ex / Math.max(e, 24) * slow; v.ay = ey / Math.max(e, 24) * slow; }
      if (T.stuck > 1) { v.ax += Math.sin(m.t * 7 + i) * 0.7; v.ay += Math.cos(m.t * 5 + i * 2) * 0.7; if (T.stuck > 2.5) { T.wp = Math.max(0, T.wp - 6); T.stuck = 0; } }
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
          [[90, 170, 170, 110, '#a84a5a'], [560, 90, 180, 130, '#4a6aa8'], [860, 180, 170, 100, '#5a9a5a']].forEach(([x, y, w, h, col]) => { b.fillStyle = col; H.rr(b, x, y, w, h, 10); b.fill(); b.strokeStyle = 'rgba(255,240,200,0.6)'; b.lineWidth = 3; H.rr(b, x + 8, y + 8, w - 16, h - 16, 6); b.stroke(); });
          // walls with skirting
          SM_WALLS.slice(0, 4).forEach(([x, y, w, h]) => { GX.vfill(b, x, y, w, h, ['#f0e6d8', '#c8b8a8']); b.fillStyle = '#8a6a4a'; b.fillRect(x, y + (y ? 0 : h - 6), w, 6); });
          // furniture blocks
          SM_WALLS.slice(4).forEach(([x, y, w, h], k) => { b.fillStyle = 'rgba(0,0,0,0.25)'; H.rr(b, x + 5, y + 5, w, h, 6); b.fill();
            if (k === 0) { // dining table with four chairs
              b.fillStyle = '#6a4424'; [[x - 12, y + 10], [x - 12, y + h - 30], [x + w - 8, y + 10], [x + w - 8, y + h - 30]].forEach(([cx, cy]) => { H.rr(b, cx, cy, 20, 20, 4); b.fill(); });
              const tg = b.createLinearGradient(x, y, x + w, y + h); tg.addColorStop(0, '#b07a44'); tg.addColorStop(1, '#7a4a24'); b.fillStyle = tg; H.rr(b, x, y, w, h, 8); b.fill(); b.strokeStyle = 'rgba(60,30,10,0.4)'; b.lineWidth = 1; for (let yy = y + 10; yy < y + h; yy += 12) { b.beginPath(); b.moveTo(x + 6, yy); b.lineTo(x + w - 6, yy); b.stroke(); }
              b.fillStyle = '#f4f0e8'; b.beginPath(); b.arc(x + w / 2, y + h / 2, 12, 0, TAU); b.fill(); b.fillStyle = '#e85a5a'; b.beginPath(); b.arc(x + w / 2, y + h / 2, 6, 0, TAU); b.fill(); }
            else if (k === 1) { // cabinet with a plant on top
              GX.vfill(b, x, y, w, h, ['#5a7a9a', '#3a5a7a']); b.strokeStyle = 'rgba(0,0,0,0.3)'; b.lineWidth = 2; b.strokeRect(x + 4, y + 4, w - 8, h - 8); b.beginPath(); b.moveTo(x + w / 2, y + 4); b.lineTo(x + w / 2, y + h - 4); b.stroke();
              b.fillStyle = '#c86a3a'; b.beginPath(); b.arc(x + w / 2, y + h / 2, 13, 0, TAU); b.fill(); for (let q = 0; q < 6; q++) { b.fillStyle = q % 2 ? '#4aa83a' : '#6ac84a'; b.beginPath(); b.ellipse(x + w / 2 + Math.cos(q) * 10, y + h / 2 + Math.sin(q) * 10, 9, 5, q, 0, TAU); b.fill(); } }
            else { // bookcase against the wall
              b.fillStyle = '#5a3a20'; b.fillRect(x, y, w, h); for (let q = 0; q < 12; q++) { b.fillStyle = ['#c84a3a', '#3a6ac8', '#e8b030', '#4a9a4a', '#8a4ac8'][q % 5]; b.fillRect(x + 4 + q * 7.8, y + 14 + (q % 3) * 2, 6, h - 22 - (q % 3) * 2); } b.fillStyle = 'rgba(255,255,255,0.15)'; b.fillRect(x, y, w, 4); }
          });
          // outer wall + the open door to the street
          b.strokeStyle = '#3a2a20'; b.lineWidth = 10; b.strokeRect(5, 5, 1270, SM.hh - 10); b.fillStyle = '#c8c8d0'; b.fillRect(1180, 60, 100, 180); b.fillStyle = '#5a5a68'; for (let y = 70; y < 240; y += 24) b.fillRect(1186, y, 88, 3);
        }), 0, oy, 1280, SM.hh, 0, 0, 1280, SM.hh);
        // the moving truck at the door
        g.fillStyle = 'rgba(0,0,0,0.3)'; H.rr(g, 1214, oy + 66, 66, 176, 8); g.fill();
        { const tg = g.createLinearGradient(1210, 0, 1276, 0); tg.addColorStop(0, '#f4f4f8'); tg.addColorStop(1, '#c8ccd8'); g.fillStyle = tg; H.rr(g, 1208, oy + 62, 66, 172, 6); g.fill(); }
        g.fillStyle = c; g.fillRect(1208, oy + 130, 66, 30); H.text(g, '🛋️', 1241, oy + 152, 18, '#fff', 'center');
        g.fillStyle = '#3a3a44'; [oy + 74, oy + 200].forEach(y => { g.fillRect(1202, y, 8, 22); g.fillRect(1272, y, 8, 22); });
        g.fillStyle = '#8a8a98'; g.fillRect(1192, oy + 82, 18, 140); g.strokeStyle = '#5a5a68'; g.lineWidth = 1.5; for (let y = oy + 90; y < oy + 220; y += 12) { g.beginPath(); g.moveTo(1194, y); g.lineTo(1208, y); g.stroke(); }
        if (T.done <= 0 || T.done > 0.6) { sofaArt(g, T.a.x, oy + T.a.y, T.b.x, oy + T.b.y, c, T.cracks, t);
          // the two movers, one at each end, facing the sofa
          S.p.forEach((P, i) => { if (P.tm !== tm) return; const E = P.end ? T.b : T.a, O = P.end ? T.a : T.b, ux = (E.x - O.x) / SM.L, uy = (E.y - O.y) / SM.L, x = E.x + ux * 16, y = oy + E.y + uy * 16;
            H.av(g, m, i, x, y + 12, 17, T.bump > 0 ? 'nervous' : 'determined', { walk: 1, look: { x: -ux, y: -uy }, hands: { n: { x: -1.0, y: -0.4, d: 180, o: false, m: true }, f: { x: -0.8, y: -0.25, d: 175, o: false, m: false } } }); }); }
        g.fillStyle = 'rgba(20,14,30,0.75)'; H.rr(g, 14, oy + 10, 150, 32, 12); g.fill(); H.text(g, `${MG.TEAMN[tm]} team  🛋️ ${S.sc[tm]}`, 89, oy + 32, 16, c, 'center', 'bold');
      });
      g.fillStyle = 'rgba(20,14,30,0.85)'; H.rr(g, 590, 372, 100, 34, 12); g.fill(); H.text(g, `⏱ ${Math.ceil(Math.max(0, 80 - t))}`, 640, 396, 18, '#fff', 'center', 'bold');
    },
  });

  // ====================================================================== CRATE CRANE (1 vs 3) — the crane drops crates on the runners; the runners dodge and jump the piles
  const CC = { cols: 18, cell: 60, x0: 100, gy: 660, dur: 60, cd: 0.45, maxH: 3, life: 9, fallG: 2000, jump: 760, grav: 2100 };
  const colX = c => CC.x0 + c * CC.cell + CC.cell / 2;
  MG.def({
    id: 'cratecrane', name: 'Crate Crane', type: 'Dodge', mode: '1v3', controls: 'Left/Right + A', dur: CC.dur,
    rows: [['lr', 'Crane: move the trolley · Runners: run'], ['a', 'Crane: drop a crate · Runners: jump']],
    how: '1 vs 3. The crane drops crates (A) — hit a runner and they\'re out. Hit all 3 before time runs out to win! Runners: watch the shadows, dodge, jump the piles.',
    wins: 'Crane: hit all three runners. Runners: anyone still standing at the end wins.',
    init(m, S) {
      S.col = Array.from({ length: CC.cols }, () => []); S.fall = []; S.dust = []; S.done = 0;
      S.op = [0, 1, 2, 3].find(i => m.teamOf(i) === 0); if (S.op === undefined) S.op = 0;
      S.crane = { x: 640, cd: 1.2 };
      S.p = [0, 1, 2, 3].map((_, i) => ({ x: 260 + i * 260, y: CC.gy, vy: 0, on: true, coyote: 0, buf: 0, face: 1, out: 0, outAt: 0, react: 0.12 + i * 0.07 }));
      S.hits = 0;
    },
    h(S, c) { return c < 0 || c >= CC.cols ? 99 : S.col[c].length; },
    groundAt(S, x) { return CC.gy - this.h(S, Math.floor((x - CC.x0) / CC.cell)) * CC.cell; },
    // the surface under a runner of half-width 12: the highest stack their feet overlap
    floorUnder(S, x) { return Math.min(this.groundAt(S, x - 12), this.groundAt(S, x + 12)); },
    update(m, S, dt) {
      const Cr = S.crane, op = S.op, a = m.axis(op);
      if (!S.done) { Cr.x = clamp(Cr.x + a.x * 430 * dt, colX(0), colX(CC.cols - 1)); Cr.cd -= dt;
        if (m.pressed(op, 'a') && Cr.cd <= 0) { const c = clamp(Math.floor((Cr.x - CC.x0) / CC.cell), 0, CC.cols - 1); S.fall.push({ c, y: 182, vy: 0 }); Cr.cd = CC.cd; Sfx.whoosh(false); } }
      // old crates crumble so the yard never fills up
      S.col.forEach((C, c) => { for (let k = C.length - 1; k >= 0; k--) if (m.t - C[k] > CC.life) { C.splice(k, 1); S.dust.push({ x: colX(c), y: CC.gy - (k + 0.5) * CC.cell, t: 0 }); Sfx.tone(160, 0.08, 'triangle', 0.03, -60); } });
      S.fall.forEach(F => { F.vy += CC.fallG * dt; F.y += F.vy * dt; const land = CC.gy - (S.col[F.c].length + 0.5) * CC.cell, fx = colX(F.c);
        S.p.forEach((P, i) => { if (i === op || P.out) return;
          if (Math.abs(P.x - fx) < CC.cell / 2 + 10 && F.y + CC.cell / 2 > P.y - 54 && F.y - CC.cell / 2 < P.y - 4) { P.out = 1; P.outAt = m.t; P.vy = -380; P.vx = P.x < fx ? -160 : 160; S.hits++; Sfx.punch && Sfx.punch(); H.shake(5); H.burst(P.x, P.y - 40, ['#ffe680', '#fff', m.players[i].color], 16, { speed: 220 }); H.pop('OUT!', P.x, P.y - 90, '#ff5a5a', 30); } });
        if (F.y >= land) { F.done = true; if (S.col[F.c].length < CC.maxH) S.col[F.c].push(m.t); else S.dust.push({ x: fx, y: land, t: 0 }); Sfx.thud(); H.burst(fx, land + CC.cell / 2, ['#c8a070', '#8a6a40'], 8, { speed: 100 }); } });
      S.fall = S.fall.filter(F => !F.done);
      S.dust.forEach(d => { d.t += dt; }); S.dust = S.dust.filter(d => d.t < 0.6);
      S.p.forEach((P, i) => { if (i === op) return;
        if (P.out) { P.vy += CC.grav * dt; P.y = Math.min(CC.gy, P.y + P.vy * dt); P.x = clamp(P.x + (P.vx || 0) * dt, CC.x0, CC.x0 + CC.cols * CC.cell); if (P.y >= CC.gy) P.vx = 0; return; }
        const ax = S.done ? 0 : m.axis(i).x; if (Math.abs(ax) > 0.2) P.face = Math.sign(ax);
        // run: a pile taller than your knees blocks you (jump it!)
        const nx = clamp(P.x + ax * 270 * dt, CC.x0 + 14, CC.x0 + CC.cols * CC.cell - 14);
        if (this.floorUnder(S, nx) >= P.y - 10) P.x = nx;
        // jumping with a little forgiveness: a press just before landing, or just after running off an edge, still counts
        P.buf = m.pressed(i, 'a') ? 0.13 : Math.max(0, P.buf - dt); P.coyote = P.on ? 0.09 : Math.max(0, P.coyote - dt);
        if (P.buf > 0 && P.coyote > 0 && !S.done) { P.vy = -CC.jump; P.on = false; P.coyote = 0; P.buf = 0; if (!m.bot(i)) Sfx.tone(600, 0.06, 'sine', 0.04, 300); }
        if (P.vy < 0 && !m.held(i, 'a')) P.vy += CC.grav * dt * 0.9; // let go early for a short hop
        P.vy += CC.grav * dt; P.y += P.vy * dt; const fl = this.floorUnder(S, P.x);
        if (P.y >= fl) { if (!P.on && P.vy > 300) Sfx.tone(180, 0.04, 'sine', 0.03); P.y = fl; P.vy = 0; P.on = true; } else P.on = false;
      });
      const alive = S.p.filter((P, i) => i !== op && !P.out).length;
      if (!S.done && (alive === 0 || m.t >= CC.dur)) { S.done = m.t; Sfx.crowd('cheer'); }
      if (S.done && m.t - S.done > 1.8) m.finish(this.score(m, S));
    },
    bot(m, S, i, dt) {
      const v = m.vin[i]; v.a = false; v.ax = 0;
      if (i === S.op) { // crane: pick a runner, aim where they will be when the crate arrives
        const live = S.p.map((P, j) => ({ P, j })).filter(o => o.j !== S.op && !o.P.out); if (!live.length) return;
        const Cr = S.crane; Cr.tgtT = (Cr.tgtT || 0) - dt; if (Cr.tgtT <= 0 || !live.some(o => o.j === Cr.tgt)) { Cr.tgt = R.pick(live).j; Cr.tgtT = R.range(2, 4); }
        const P = S.p[Cr.tgt], fallT = Math.sqrt(2 * Math.max(40, P.y - 60 - 182) / CC.fallG), lead = (m.vin[Cr.tgt].ax || 0) * 270 * fallT * R.range(0.5, 1.1);
        const want = P.x + lead, d = want - Cr.x; v.ax = Math.abs(d) < 6 ? 0 : clamp(d / 50, -1, 1);
        if (Math.abs(d) < 22 && Cr.cd <= 0 && Math.random() < 0.45) v.a = true; return;
      }
      const P = S.p[i]; if (P.out) return;
      // runner: see the danger a moment late (human reaction), then step out of its column, jumping piles in the way
      P.seen = (P.seen || 0) + dt; const Cr = S.crane;
      const threats = S.fall.filter(F => F.y < P.y - 20).map(F => colX(F.c)); if (Cr.cd < 0.25) threats.push(Cr.x);
      const near = threats.filter(x => Math.abs(x - P.x) < CC.cell * 1.1);
      if (near.length) { if (P.seen > P.react) { const away = near.reduce((s, x) => s + Math.sign(P.x - x || 1), 0) || P.face, edge = P.x < CC.x0 + 90 ? 1 : P.x > CC.x0 + CC.cols * CC.cell - 90 ? -1 : 0; P.dir = edge || Math.sign(away); } }
      else { P.seen = 0; P.wander = (P.wander || 0) - dt; if (P.wander <= 0) { P.wander = R.range(0.8, 2); P.dir = R.pick([-1, 0, 1]); } }
      v.ax = (P.dir || 0) * (0.8 + i * 0.05);
      if (P.x < CC.x0 + 30) v.ax = 1; if (P.x > CC.x0 + CC.cols * CC.cell - 30) v.ax = -1;
      const ahead = this.floorUnder(S, P.x + Math.sign(v.ax) * 30); if (v.ax && ahead < P.y - 10 && P.on) v.a = true;
      if (P.vy < 0) v.a = true; // hold for full height
    },
    score(m, S) { const T = S.done || m.t; return [0, 1, 2, 3].map(i => i === S.op ? (S.hits >= 3 ? 10 : S.hits * 3) : (!S.p[i].out ? 10 : Math.round((S.p[i].outAt / CC.dur) * 8))); },
    fmt(s) { return `${s} pts`; },
    hud(m, S, i) { return i === S.op ? `🎯 ${S.hits}/3 hit` : S.p[i].out ? '💫 out' : `🏃 ${3 - S.hits} left`; },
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
      // crate piles (they crack before they crumble)
      const crate = (x, y, age) => { const gr = g.createLinearGradient(x, y, x, y + CC.cell); gr.addColorStop(0, '#d8a868'); gr.addColorStop(1, '#a87038'); g.fillStyle = gr; g.fillRect(x + 2, y + 2, CC.cell - 4, CC.cell - 4);
        g.strokeStyle = '#6a4420'; g.lineWidth = 3; g.strokeRect(x + 3, y + 3, CC.cell - 6, CC.cell - 6); g.beginPath(); g.moveTo(x + 5, y + 5); g.lineTo(x + CC.cell - 5, y + CC.cell - 5); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 6, y + 6, CC.cell - 12, 5);
        if (age > CC.life - 3) { const k = (age - (CC.life - 3)) / 3; g.strokeStyle = `rgba(50,25,5,${0.4 + k * 0.5})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 14, y + 4); g.lineTo(x + 22, y + 20 + k * 10); g.lineTo(x + 16, y + 34); g.moveTo(x + 44, y + CC.cell - 4); g.lineTo(x + 38, y + 40 - k * 8); g.lineTo(x + 46, y + 28); g.stroke(); } };
      S.col.forEach((C, c) => C.forEach((born, k) => crate(CC.x0 + c * CC.cell, CC.gy - (k + 1) * CC.cell, t - born)));
      S.dust.forEach(d => { for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(200,170,120,${0.6 - d.t})`; g.beginPath(); g.arc(d.x + Math.cos(k * 1.3) * d.t * 70, d.y + Math.sin(k * 1.3) * d.t * 30, 8 + d.t * 14, 0, TAU); g.fill(); } });
      // falling crates throw a shadow that grows as they come down
      S.fall.forEach(F => { const x = CC.x0 + F.c * CC.cell, ly = CC.gy - S.col[F.c].length * CC.cell, k = clamp((F.y - 182) / Math.max(1, ly - 182), 0, 1);
        g.fillStyle = `rgba(0,0,0,${0.15 + k * 0.3})`; g.beginPath(); g.ellipse(x + CC.cell / 2, ly - 2, CC.cell * (0.25 + k * 0.3), 6, 0, 0, TAU); g.fill(); crate(x, F.y - CC.cell / 2, 0); });
      // the trolley, cable and the crate on the hook
      const Cr = S.crane, hx = Cr.x, ready = Cr.cd <= 0; g.fillStyle = '#3a3a44'; H.rr(g, hx - 30, 90, 60, 22, 5); g.fill(); g.fillStyle = '#5a5a66'; [hx - 18, hx + 18].forEach(x => { g.beginPath(); g.arc(x, 90, 6, 0, TAU); g.fill(); });
      const drop = ready ? 0 : Math.min(1, (CC.cd - Cr.cd) / CC.cd); g.strokeStyle = '#2a2a30'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx - 6, 112); g.lineTo(hx - 6, 112 + 38 * drop + (ready ? 38 : 0)); g.moveTo(hx + 6, 112); g.lineTo(hx + 6, 112 + 38 * drop + (ready ? 38 : 0)); g.stroke();
      if (ready) crate(hx - CC.cell / 2, 152, 0);
      { const c = clamp(Math.floor((hx - CC.x0) / CC.cell), 0, CC.cols - 1), ly = CC.gy - S.col[c].length * CC.cell; g.strokeStyle = ready ? 'rgba(255,80,80,0.55)' : 'rgba(255,255,255,0.25)'; g.setLineDash([4, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(colX(c), 214); g.lineTo(colX(c), ly); g.stroke(); g.setLineDash([]);
        g.strokeStyle = ready ? 'rgba(255,80,80,0.8)' : 'rgba(255,255,255,0.3)'; g.lineWidth = 2; g.beginPath(); g.ellipse(colX(c), ly - 2, 24, 6, 0, 0, TAU); g.stroke(); }
      // the crane operator in the cab, top-left
      g.fillStyle = '#e8b020'; H.rr(g, 14, 104, 92, 70, 10); g.fill(); g.fillStyle = '#bfe0ff'; H.rr(g, 24, 112, 72, 40, 6); g.fill(); H.av(g, m, S.op, 60, 160, 15, 'determined', { look: { x: (hx - 60) / 600, y: 0.5 }, noFeet: true });
      H.text(g, m.players[S.op].name, 60, 194, 14, m.players[S.op].color, 'center', 'bold');
      // runners: knocked-out runners tumble over (rotated, never squashed) and lie dizzy
      S.p.forEach((P, i) => { if (i === S.op) return; GX.shadow && GX.shadow(g, P.x, this.floorUnder(S, P.x) + 4, 18, P.out ? 0.15 : 0.25);
        if (P.out) { const k = clamp((t - P.outAt) / 0.5, 0, 1); g.save(); g.globalAlpha = 0.85; g.translate(P.x, P.y - 22); g.rotate((P.vx < 0 ? -1 : 1) * k * Math.PI / 2); H.av(g, m, i, 0, -6 * (1 - k), 20, 'dizzy', { look: { x: 0, y: 0 } }); g.restore();
          for (let k2 = 0; k2 < 3; k2++) { const a = t * 7 + k2 * 2.1; H.star(g, P.x + Math.cos(a) * 20, P.y - 46 + Math.sin(a) * 5, 5, '#ffe680'); } return; }
        H.av(g, m, i, P.x, P.y - 2, 20, S.done ? 'cheer' : S.fall.some(F => Math.abs(colX(F.c) - P.x) < 80) ? 'scared' : 'determined', { walk: P.on && Math.abs(m.vin[i].ax || 0) > 0.2 ? 1 : 0, look: { x: P.face, y: -0.4 } }); });
      g.fillStyle = 'rgba(30,20,10,0.75)'; H.rr(g, 470, 46, 340, 34, 12); g.fill(); H.text(g, `🎯 ${S.hits}/3 hit   ⏱ ${Math.ceil(Math.max(0, CC.dur - t))}`, 640, 70, 18, '#fff', 'center', 'bold');
      if (S.done) H.text(g, S.hits >= 3 ? 'CRANE WINS!' : 'RUNNERS SURVIVE!', 640, 330, 54, S.hits >= 3 ? '#ffd040' : '#7ae87a', 'center', 'bold');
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
        // the potter's own floating gloves cup the clay (open hands, pressing in when shaping)
        { const C = CLAN[m.players[i].el.id] || GENERIC, press = S.ph === 'shape' ? clamp(P.act, -1, 1) * 3 : 0, wob = Math.sin(t * 9 + i) * 1.2;
          [-1, 1].forEach(sd => { const hx = cx + sd * (hr + 13 - press), rot = sd < 0 ? Math.PI : 0;
            Char.mitt(g, 46, C, hx, hy + wob * sd, rot + sd * 0.12, true, 'happy', sd < 0, true); }); }
        if (Math.abs(P.act) > 0.15 && S.ph === 'shape') { g.fillStyle = 'rgba(200,140,100,0.6)'; for (let q = 0; q < 3; q++) g.fillRect(cx + (Math.random() - 0.5) * hr * 2, hy + Math.random() * 6, 2, 2); }
        // the potter sits behind the wheel
        H.av(g, m, i, cx + 100, by + 70, 20, P.acc >= 85 && S.ph === 'judge' ? 'cheer' : 'determined', { look: { x: -1, y: -0.5 }, noArms: S.ph === 'shape' });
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
        if (P.ok > 0) { g.fillStyle = `rgba(160,255,160,${P.ok * 0.3})`; g.fillRect(ox, oy, 640, 340); g.save(); g.font = 'bold 40px Georgia, serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.strokeText('MATCH!', ox + 435, oy + 160); g.fillStyle = '#1f8a3a'; g.fillText('MATCH!', ox + 435, oy + 160); g.restore(); }
        if (P.wait > 0) H.text(g, 'Not quite…', ox + 435, oy + 250, 20, '#ffb0a0', 'center', 'bold');
        g.restore(); g.strokeStyle = '#05030a'; g.lineWidth = 4; g.strokeRect(ox, oy, 640, 340);
      });
      g.fillStyle = 'rgba(0,0,0,0.75)'; H.rr(g, 590, 360, 100, 40, 14); g.fill(); H.text(g, `⏱ ${Math.ceil(Math.max(0, 75 - t))}`, 640, 386, 18, '#fff', 'center', 'bold');
    },
  });
})();
