'use strict';
// Final rework pass (loaded after every game, before retire2.js / howshort.js).
(function () {
  const def = id => MG.byId[id];

  // ---------------------------------------------------------------- Duck Gallery: a proper carnival booth with the heroes at the counter
  const D = def('ducks');
  if (D) {
    D.draw = function (m, S, g) {
      const t = m.t;
      // back wall: warm wooden planks
      GX.blit(g, GX.bake('duck_bg', q => {
        const gr = q.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, '#5a2a1e'); gr.addColorStop(1, '#2a120e'); q.fillStyle = gr; q.fillRect(0, 0, 1280, 720);
        for (let x = 0; x < 1280; x += 64) { q.fillStyle = (x / 64) % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,200,150,0.05)'; q.fillRect(x, 0, 64, 720); q.fillStyle = 'rgba(0,0,0,0.25)'; q.fillRect(x, 0, 2, 720); }
        for (let k = 0; k < 40; k++) { q.fillStyle = 'rgba(30,10,5,0.5)'; q.beginPath(); q.ellipse((k * 211) % 1280, (k * 97) % 600 + 100, 3, 1.5, 0, 0, 7); q.fill(); }
      }));
      // awning + light bulbs
      for (let x = 0; x < 1280; x += 80) { const gr = g.createLinearGradient(0, 0, 0, 120); const red = (x / 80) % 2; gr.addColorStop(0, red ? '#e0506a' : '#fff6e6'); gr.addColorStop(1, red ? '#a02a40' : '#e0d0b8'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 80, 0); g.lineTo(x + 80, 100); g.quadraticCurveTo(x + 40, 132, x, 100); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 1280, 8);
      for (let k = 0; k < 21; k++) { const on = Math.sin(t * 5 + k * 1.3) > -0.2, x = 20 + k * 62; g.fillStyle = on ? ['#ffe680', '#ff8aa0', '#8ad0ff'][k % 3] : '#6a5040'; if (on) MGH.glow(g, x, 140, 16, 'rgba(255,230,150,0.35)'); g.beginPath(); g.arc(x, 140, 6, 0, 7); g.fill(); }
      // three water lanes: back waves, the ducks of that lane, then the front waves and the rail
      const duck = d => {
        const dir = Math.sign(d.v) || 1, fall = d.hit ? d.hit / 0.6 : 0, bob = Math.sin(t * 6 + d.x * 0.05) * 2;
        g.save(); g.translate(d.x, d.y + bob + fall * 26); g.globalAlpha = 1 - fall * 0.8;
        g.fillStyle = '#8a8a92'; g.fillRect(-3, 6, 6, 40);
        if (d.hit) { g.translate(0, 8); g.rotate(fall * 1.5 * dir); g.translate(0, -8); }
        const col = d.kind === 'gold' ? ['#fff0a0', '#ffc62a', '#c88a10'] : d.kind === 'black' ? ['#6a6a80', '#3a3a4a', '#1a1a24'] : ['#ffffff', '#ecebe6', '#b8b4a8'];
        const gr = g.createLinearGradient(0, -36, 0, 18); gr.addColorStop(0, col[0]); gr.addColorStop(0.6, col[1]); gr.addColorStop(1, col[2]); g.fillStyle = gr;
        g.beginPath(); g.moveTo(-22 * dir, -6); g.lineTo(-36 * dir, -18); g.lineTo(-26 * dir, 2); g.fill();
        g.beginPath(); g.ellipse(0, 0, 28, 17, 0, 0, 7); g.fill();
        g.beginPath(); g.ellipse(13 * dir, -12, 9, 11, 0, 0, 7); g.fill();
        g.beginPath(); g.arc(17 * dir, -22, 12.5, 0, 7); g.fill();
        g.strokeStyle = col[2]; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-16 * dir, -4); g.quadraticCurveTo(-2 * dir, 10, 12 * dir, 0); g.stroke();
        g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(27 * dir, -26); g.quadraticCurveTo(42 * dir, -23, 40 * dir, -18); g.lineTo(27 * dir, -18); g.fill();
        g.fillStyle = d.kind === 'black' ? '#ff4a4a' : '#1a1a1a'; g.beginPath(); g.arc(21 * dir, -25, 2.8, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(21.8 * dir, -26, 1, 0, 7); g.fill();
        if (d.kind === 'black') { g.strokeStyle = '#ff4a4a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(14 * dir, -33); g.lineTo(26 * dir, -29); g.stroke(); }
        if (d.kind === 'gold') { MGH.spark(g, -8 * dir, -6, 5, '#fff'); MGH.spark(g, 14 * dir, -30, 3, '#fff'); }
        g.restore();
      };
      this.ROWS.forEach((y, r) => {
        const dir = r % 2 ? -1 : 1;
        g.fillStyle = '#1e4a8a'; g.fillRect(0, y + 8, 1280, 56);
        for (let x = ((t * 40 * dir) % 70) - 70; x < 1350; x += 70) { g.fillStyle = '#2f6ac0'; g.beginPath(); g.arc(x, y + 22, 34, Math.PI, 0); g.fill(); }
        S.d.forEach(d => { if (d.r === r) duck(d); });
        for (let x = ((t * 70 * dir) % 60) - 60; x < 1340; x += 60) { g.fillStyle = '#58b0ff'; g.beginPath(); g.arc(x, y + 38, 30, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y + 38, 30, Math.PI * 1.2, Math.PI * 1.45); g.stroke(); }
        g.fillStyle = '#3a8ae0'; g.fillRect(0, y + 38, 1280, 22);
        GX.vfill(g, 0, y + 58, 1280, 14, ['#b07a40', '#6a4020']); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, y + 58, 1280, 2);
      });
      S.d.forEach(d => { if (d.hit && d.hit < 0.5) MGH.text(g, d.v > 0 ? `+${d.v}` : `${d.v}`, d.x, d.y - 50 - d.hit * 40, 22, d.v > 0 ? '#ffe680' : '#ff6b6b', 'center', 'bold'); });
      // heroes behind the counter, each aiming a cork gun at their own crosshair
      m.players.forEach((p, i) => {
        const c = S.c[i], x = 160 + i * 320, y = 628, face = c.x >= x ? 1 : -1, hand = Char.handAt(x, y, 32, face, 'aim');
        const elev = clamp(Math.atan2(hand.y - c.y, Math.abs(c.x - hand.x)), -0.2, 1.35), kick = c.fx > 0 ? 0.12 : 0;
        // the cork gun sits in the near glove (aim pose: both gloves on it) and tilts up toward the crosshair
        Char.draw(g, x, y, 32, p.el.id, p.color, { mood: MGH.persona(c.fx > 0 ? 'determined' : 'happy', p.el.id), seed: i * 1.7, look: { x: face, y: -Math.sin(elev) * 0.8 }, noShadow: true, holdPose: 'aim',
          hold: (q, h) => { q.rotate(elev + kick); const L = h * 1.5, H2 = h * 0.26; GX.vfill(q, -L, -H2, L + h * 0.55, H2 * 1.8, ['#b07a44', '#5a3418']); q.fillStyle = '#4a3020'; q.beginPath(); q.roundRect(h * 0.05, -H2 * 0.2, H2 * 1.1, H2 * 2.4, H2 * 0.3); q.fill();
            q.fillStyle = '#3a3a44'; q.fillRect(-L - h * 0.35, -H2 * 0.8, h * 0.4, H2 * 1.5); q.fillStyle = '#e0c090'; q.beginPath(); q.arc(-L - h * 0.4, -H2 * 0.05, H2 * 0.55, 0, 7); q.fill(); } });
        if (c.fx > 0) { const L = 32 * 0.7 * 1.9; MGH.glow(g, hand.x + face * Math.cos(elev) * L, hand.y - Math.sin(elev) * L, 18, 'rgba(255,240,200,0.8)'); }
      });
      // counter
      GX.vfill(g, 0, 662, 1280, 58, ['#c0884a', '#7a4a22']); g.fillStyle = '#e0aa6a'; g.fillRect(0, 662, 1280, 6); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 668, 1280, 3);
      for (let x = 0; x < 1280; x += 160) { g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x, 660, 3, 60); }
      m.players.forEach((p, i) => { const x = 160 + i * 320; g.fillStyle = 'rgba(30,12,4,0.75)'; MGH.rr(g, x + 40, 674, 90, 36, 18); g.fill(); g.strokeStyle = p.color; g.lineWidth = 3; MGH.rr(g, x + 40, 674, 90, 36, 18); g.stroke(); MGH.text(g, `${S.c[i].pts}`, x + 85, 701, 24, '#fff', 'center', 'bold'); });
      // crosshairs on top
      S.c.forEach((c, i) => { const col = m.players[i].color; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 6; g.beginPath(); g.arc(c.x, c.y, 18, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(c.x, c.y, 18, 0, 7); g.moveTo(c.x - 26, c.y); g.lineTo(c.x - 8, c.y); g.moveTo(c.x + 8, c.y); g.lineTo(c.x + 26, c.y); g.moveTo(c.x, c.y - 26); g.lineTo(c.x, c.y - 8); g.moveTo(c.x, c.y + 8); g.lineTo(c.x, c.y + 26); g.stroke(); if (c.fx > 0) MGH.glow(g, c.x, c.y, 24, 'rgba(255,255,255,0.8)'); MGH.text(g, 'P' + (i + 1), c.x + 26, c.y - 20, 13, col, 'center', 'bold'); });
    };
    D.init = (function (init0) { return function (m, S) { init0.call(this, m, S); S.c.forEach(c => { c.y = Math.min(c.y, 560); }); }; })(D.init);
  }
  // ---------------------------------------------------------------- Moon Hop: out in deep space, astronauts in helmet bubbles
  const MH = def('moonhop');
  if (MH) {
    // a space helmet: glass bubble around the head with a rim and shine
    const helmet = (g, x, y, r) => { g.save(); const gg = g.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.2, x, y, r * 1.45); gg.addColorStop(0, 'rgba(255,255,255,0.28)'); gg.addColorStop(0.7, 'rgba(180,220,255,0.12)'); gg.addColorStop(1, 'rgba(150,200,255,0.35)'); g.fillStyle = gg;
      g.beginPath(); g.arc(x, y, r * 1.42, 0, 7); g.fill(); g.strokeStyle = 'rgba(220,240,255,0.85)'; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(x - r * 0.62, y - r * 0.72, r * 0.32, r * 0.16, -0.6, 0, 7); g.fill(); g.beginPath(); g.arc(x + r * 0.75, y - r * 0.35, r * 0.08, 0, 7); g.fill();
      g.fillStyle = '#c8d0dc'; MGH.rr(g, x - r * 1.0, y + r * 1.12, r * 2.0, r * 0.38, r * 0.18); g.fill(); g.fillStyle = '#8a94a4'; g.fillRect(x - r * 0.9, y + r * 1.3, r * 1.8, r * 0.08); g.restore(); };
    MH.draw = function (m, S, g) {
      const c = S.cam, t = m.t;
      GX.blit(g, GX.bake('moonhop_space', q => {
        q.fillStyle = '#05030f'; q.fillRect(0, 0, 1280, 720);
        [[260, 200, 420, 'rgba(120,40,180,0.35)'], [980, 480, 480, 'rgba(30,90,200,0.32)'], [640, 120, 300, 'rgba(200,60,140,0.22)'], [180, 620, 340, 'rgba(40,160,200,0.2)']].forEach(([x, y, r, cl]) => { const ng = q.createRadialGradient(x, y, 0, x, y, r); ng.addColorStop(0, cl); ng.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = ng; q.fillRect(x - r, y - r, r * 2, r * 2); });
        for (let k = 0; k < 420; k++) { const x = (k * 547.3) % 1280, y = (k * 311.7) % 720, b = (k * 13) % 7; q.fillStyle = `rgba(255,255,255,${0.25 + b * 0.1})`; q.fillRect(x, y, b > 5 ? 2 : 1, b > 5 ? 2 : 1); }
        // ringed planet and the blue home world
        const pg = q.createRadialGradient(150, 160, 10, 180, 190, 90); pg.addColorStop(0, '#ffd8a0'); pg.addColorStop(1, '#a8582a'); q.fillStyle = pg; q.beginPath(); q.arc(180, 190, 80, 0, 7); q.fill();
        q.strokeStyle = 'rgba(255,220,170,0.7)'; q.lineWidth = 6; q.beginPath(); q.ellipse(180, 190, 150, 30, -0.35, 0, 7); q.stroke();
        const eg = q.createRadialGradient(1040, 120, 10, 1060, 140, 70); eg.addColorStop(0, '#9ad8ff'); eg.addColorStop(1, '#1a4aa8'); q.fillStyle = eg; q.beginPath(); q.arc(1060, 140, 60, 0, 7); q.fill();
        q.fillStyle = 'rgba(110,200,110,0.8)'; q.beginPath(); q.ellipse(1045, 125, 20, 12, 0.4, 0, 7); q.ellipse(1078, 160, 16, 10, -0.3, 0, 7); q.fill();
        q.strokeStyle = 'rgba(150,210,255,0.5)'; q.lineWidth = 6; q.beginPath(); q.arc(1060, 140, 64, 0, 7); q.stroke();
      }));
      // a passing comet
      const cq = (t * 0.07) % 1, cx = 1400 - cq * 1700, cy = 60 + cq * 260; const cgr = g.createLinearGradient(cx, cy, cx + 160, cy - 30); cgr.addColorStop(0, 'rgba(255,255,255,0.9)'); cgr.addColorStop(1, 'rgba(150,200,255,0)'); g.strokeStyle = cgr; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 160, cy - 30); g.stroke();
      // floating moon-rock platforms with craters
      S.rocks.forEach(r => { const y = r.y - c; if (y < -40 || y > 760 || r.gone) return; const sh = r.t > 0 ? Math.sin(t * 50) * 3 : 0, x0 = r.x - r.w / 2 + sh, h = r.solid ? 80 : 22;
        const rg = g.createLinearGradient(0, y, 0, y + h); rg.addColorStop(0, r.crumble ? '#b8a4c8' : '#d4d4de'); rg.addColorStop(1, r.crumble ? '#5a4a6a' : '#6a6a7a'); g.fillStyle = rg;
        g.beginPath(); g.moveTo(x0 + 6, y); g.lineTo(x0 + r.w - 6, y); g.quadraticCurveTo(x0 + r.w + 2, y + h * 0.4, x0 + r.w - 14, y + h); g.lineTo(x0 + 14, y + h); g.quadraticCurveTo(x0 - 2, y + h * 0.4, x0 + 6, y); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x0 + 8, y + 1, r.w - 16, 3);
        for (let k = 0; k < Math.floor(r.w / 40); k++) { const cx2 = x0 + 18 + k * 40 + ((r.x * 7 + k * 13) % 14), cy2 = y + 10 + (k % 2) * 4; g.fillStyle = 'rgba(60,60,80,0.35)'; g.beginPath(); g.ellipse(cx2, cy2, 7, 3, 0, 0, 7); g.fill(); }
        if (r.crumble) { g.strokeStyle = '#3a2a4a'; g.lineWidth = 2; g.beginPath(); g.moveTo(r.x - 20 + sh, y + 2); g.lineTo(r.x + sh, y + 14); g.lineTo(r.x + 20 + sh, y + 4); g.stroke(); } });
      // rising alien goo
      const gy = S.goo - c; g.fillStyle = MGH.grad(g, gy, gy + 300, ['#9cff6a', '#2a8a3a']); g.beginPath(); g.moveTo(0, 720); for (let x = 0; x <= 1280; x += 40) g.lineTo(x, gy + Math.sin(x * 0.02 + t * 3) * 8); g.lineTo(1280, 720); g.fill(); MGH.glow(g, 640, gy, 500, 'rgba(120,255,120,0.25)');
      for (let k = 0; k < 10; k++) { const bq = (t * 0.6 + k * 0.17) % 1, bx = (k * 137) % 1280; g.fillStyle = `rgba(200,255,180,${0.7 * (1 - bq)})`; g.beginPath(); g.arc(bx, gy + 20 + (1 - bq) * 80, 5 + k % 3, 0, 7); g.fill(); }
      // astronauts
      S.p.forEach((P, i) => { if (P.out) return; const p = m.players[i], x = P.x, y = P.y - c - 34, r = 26;
        g.fillStyle = '#d8dce4'; MGH.rr(g, x - r * 0.95 - (P.vx >= 0 ? 6 : -6), y + r * 0.5, r * 0.55, r * 0.9, 5); g.fill(); // oxygen pack
        if (!P.gr) { g.fillStyle = 'rgba(150,220,255,0.6)'; g.beginPath(); g.moveTo(x - 8, y + r * 1.4); g.lineTo(x, y + r * 1.4 + 18 + Math.random() * 8); g.lineTo(x + 8, y + r * 1.4); g.fill(); }
        Char.draw(g, x, y, r, p.el.id, p.color, { mood: MGH.persona(S.goo - P.y < 120 ? 'scared' : P.gr ? 'happy' : 'cheer', p.el.id), seed: i * 1.7, look: { x: P.vx / 200, y: 0 } });
        helmet(g, x, y - r * 0.18, r * 0.72); });
    };
  }
})();
