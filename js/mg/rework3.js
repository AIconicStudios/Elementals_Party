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
        const c = S.c[i], x = 160 + i * 320, y = 628, ang = Math.atan2(c.y - (y - 20), c.x - x), lx = Math.cos(ang) > 0 ? 1 : -1;
        Char.draw(g, x, y, 32, p.el.id, p.color, { mood: MGH.persona(c.fx > 0 ? 'determined' : 'happy', p.el.id), seed: i * 1.7, look: { x: Math.cos(ang), y: Math.sin(ang) }, noShadow: true, hands: { n: { x: 0.9, y: 0.2, d: 0, o: false, m: true }, f: { x: 0.6, y: 0.5, d: 0, o: false, m: false } } });
        g.save(); g.translate(x + lx * 18, y - 4); g.rotate(ang); const kick = c.fx > 0 ? -6 : 0;
        GX.vfill(g, 6 + kick, -6, 46, 12, ['#a06a3a', '#5a3418']); g.fillStyle = '#3a3a44'; g.fillRect(44 + kick, -5, 14, 10); g.fillStyle = '#d8b080'; g.fillRect(56 + kick, -4, 6, 8);
        g.restore();
        if (c.fx > 0) MGH.glow(g, x + Math.cos(ang) * 80, y - 4 + Math.sin(ang) * 80, 18, 'rgba(255,240,200,0.8)');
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
})();
