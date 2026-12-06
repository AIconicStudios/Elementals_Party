'use strict';
// Final rework pass 4: graphics + mechanics upgrades (Ember Floor, Rockfall, Rising Tide, Kart Dash,
// Raft Rapids, Mud Moto, Summit Smash, Plank Push, Hoop Duel). Loaded after rework3.js.
(function () {
  const def = id => MG.byId[id];
  const H = MGH;

  // ---------------------------------------------------------------- Ember Floor: basalt plates floating on a lava sea
  const E = def('ember');
  if (E) {
    const sheet = () => GX.bake('ember_plates', q => { for (let k = 0; k < 6; k++) { q.save(); q.translate(k * 130, 0); plateArt(q, k); q.restore(); } });
    const plate = (g, k, x, y, w, h) => g.drawImage(sheet(), (k % 6) * 260, 0, 248, 218, x, y, w, h);
    const plateArt = (q, k) => {
      const w = 124, h = 109;
      const gr = q.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#5e5550'); gr.addColorStop(0.5, '#423b38'); gr.addColorStop(1, '#2c2624'); q.fillStyle = gr;
      H.rr(q, 0, 0, w, h, 10); q.fill();
      // speckle + grain
      for (let i = 0; i < 260; i++) { const r = H.hash(i * 7 + k * 131); q.fillStyle = r > 0.5 ? `rgba(255,255,255,${0.03 + r * 0.05})` : `rgba(0,0,0,${0.08 + r * 0.12})`; q.fillRect(H.hash(i + k * 17) * w, H.hash(i * 3 + k) * h, 1 + r * 2.5, 1 + r * 2); }
      // pores
      for (let i = 0; i < 10; i++) { q.fillStyle = 'rgba(15,10,10,0.55)'; q.beginPath(); q.ellipse(10 + H.hash(i * 5 + k * 9) * (w - 20), 10 + H.hash(i * 11 + k) * (h - 20), 2 + H.hash(i + k) * 3, 1.5 + H.hash(i * 2 + k) * 2, 0, 0, 7); q.fill(); }
      // bevel
      q.strokeStyle = 'rgba(255,240,220,0.18)'; q.lineWidth = 3; q.beginPath(); q.moveTo(6, h - 6); q.lineTo(6, 6); q.lineTo(w - 6, 6); q.stroke();
      q.strokeStyle = 'rgba(0,0,0,0.5)'; q.beginPath(); q.moveTo(w - 4, 6); q.lineTo(w - 4, h - 4); q.lineTo(6, h - 4); q.stroke();
    };
    const cracks = (g, x, y, w, h, k, a, col) => {
      g.strokeStyle = col; g.lineWidth = 2.2; g.globalAlpha = a; g.lineCap = 'round';
      g.beginPath();
      const cx = x + w * (0.35 + H.hash(k) * 0.3), cy = y + h * (0.35 + H.hash(k + 9) * 0.3);
      for (let j = 0; j < 4; j++) { const an = j * 1.6 + H.hash(k * 3 + j) * 1.2; let px = cx, py = cy; g.moveTo(px, py);
        for (let s = 0; s < 3; s++) { px += Math.cos(an + (H.hash(k + j * 7 + s) - 0.5) * 1.2) * w * 0.14; py += Math.sin(an + (H.hash(k * 5 + j + s) - 0.5) * 1.2) * h * 0.14; g.lineTo(clamp(px, x + 6, x + w - 6), clamp(py, y + 6, y + h - 6)); } }
      g.stroke(); g.globalAlpha = 1;
    };
    const flame = (g, x, y, s, t, seed) => {
      // layered teardrop flame, additive
      const fl = 1 + 0.18 * Math.sin(t * 13 + seed) + 0.1 * Math.sin(t * 23 + seed * 2);
      const layers = [['rgba(200,40,10,0.75)', 1], ['rgba(255,110,20,0.85)', 0.78], ['rgba(255,200,60,0.9)', 0.55], ['rgba(255,250,210,0.95)', 0.3]];
      layers.forEach(([c, k]) => { const hh = 70 * s * k * fl, ww = 22 * s * k, sway = Math.sin(t * 7 + seed + k * 3) * 7 * s * k;
        g.fillStyle = c; g.beginPath(); g.moveTo(x - ww, y); g.bezierCurveTo(x - ww * 1.2, y - hh * 0.45, x + sway - ww * 0.3, y - hh * 0.7, x + sway, y - hh);
        g.bezierCurveTo(x + sway + ww * 0.3, y - hh * 0.7, x + ww * 1.2, y - hh * 0.45, x + ww, y); g.quadraticCurveTo(x, y + ww * 0.5, x - ww, y); g.fill(); });
    };
    E.draw = function (m, S, g) {
      const t = m.t;
      // lava sea (baked base + moving glow)
      GX.blit(g, GX.bake('ember_lava', q => {
        GX.vfill(q, 0, 0, 1280, 720, ['#ff7a1a', '#d8400c', '#8a1a06']);
        for (let i = 0; i < 220; i++) { const r = H.hash(i * 3); q.fillStyle = r > 0.6 ? 'rgba(255,220,90,0.35)' : 'rgba(90,10,0,0.35)'; q.beginPath(); q.ellipse(H.hash(i) * 1280, H.hash(i + 99) * 720, 20 + r * 50, 6 + r * 14, 0, 0, 7); q.fill(); }
      }));
      for (let i = 0; i < 7; i++) { const x = ((i * 220 + t * 30) % 1500) - 110, y = 80 + (i * 97) % 600; H.glow(g, x, y, 120, 'rgba(255,230,120,0.18)'); }
      // top bar
      g.fillStyle = '#1a0c08'; g.fillRect(0, 0, 1280, 40);
      for (let k = 0; k < 60; k++) {
        const x = (k % 10) * S.tw, y = 40 + Math.floor(k / 10) * S.th, s = S.state[k], w = S.tw - 4, h = S.th - 4;
        const X = x + 2, Y = y + 2;
        if (s === 2) {
          // plate sinks into the lava: dark, glowing edge, real flames
          g.save(); g.globalAlpha = 0.85; plate(g, k, X + 4, Y + 6, w - 8, h - 8); g.restore();
          g.fillStyle = 'rgba(255,80,10,0.45)'; H.rr(g, X + 4, Y + 6, w - 8, h - 8, 10); g.fill();
          cracks(g, X, Y, w, h, k, 1, '#fff0a0');
          g.save(); g.globalCompositeOperation = 'lighter';
          H.glow(g, X + w / 2, Y + h / 2, 90, 'rgba(255,120,30,0.5)');
          for (let f = 0; f < 4; f++) flame(g, X + w * (0.16 + f * 0.23), Y + h - 8 - (f % 2) * 14, 0.7 + 0.2 * H.hash(k * 4 + f), t, k * 3 + f);
          g.restore();
          for (let f = 0; f < 2; f++) { const ph = (t * 0.7 + f * 0.5 + k * 0.13) % 1; g.fillStyle = `rgba(50,40,40,${0.3 * (1 - ph)})`; g.beginPath(); g.arc(X + w * (0.3 + f * 0.4), Y + h * 0.2 - ph * 70, 12 + ph * 18, 0, 7); g.fill(); }
          if (Math.random() < 0.1) H.burst(X + w * Math.random(), Y + h * 0.6, ['#ffd34d', '#ff8a3d'], 1, { speed: 50, up: 110, life: 0.7, size: 2 });
        } else {
          const warn = s === 1, heat = warn ? Math.min(1, S.warnT / 1.1) : 0;
          // soft shadow onto the lava
          g.fillStyle = 'rgba(40,5,0,0.45)'; H.rr(g, X + 3, Y + 6, w, h, 10); g.fill();
          const jig = warn ? Math.sin(t * 40 + k) * heat * 1.5 : 0;
          plate(g, k, X + jig, Y, w, h);
          if (S.cool[k] > 0) { g.fillStyle = `rgba(255,${90 + S.cool[k] * 60},30,${S.cool[k] * 0.35})`; H.rr(g, X, Y, w, h, 10); g.fill(); }
          if (warn) {
            // heats from inside: red tint, then glowing cracks, then embers
            g.fillStyle = `rgba(255,${60 + heat * 60},20,${0.12 + heat * 0.32})`; H.rr(g, X, Y, w, h, 10); g.fill();
            g.save(); g.globalCompositeOperation = 'lighter';
            cracks(g, X + jig, Y, w, h, k, 0.35 + heat * 0.65, `rgb(255,${140 + heat * 100},${40 + heat * 80})`);
            H.glow(g, X + w / 2, Y + h / 2, 40 + heat * 40, `rgba(255,120,40,${0.15 + heat * 0.3})`);
            for (let f = 0; f < 4; f++) { const ph = (t * (1.2 + heat * 2) + f / 4 + k * 0.17) % 1; g.fillStyle = `rgba(255,${170 + f * 15},70,${(1 - ph) * (0.4 + heat * 0.6)})`; g.beginPath(); g.arc(X + w * (0.2 + f * 0.2) + Math.sin(ph * 8 + f) * 6, Y + h * 0.8 - ph * h * 0.9, 2 + heat * 1.5, 0, 7); g.fill(); }
            g.restore();
            g.strokeStyle = `rgba(255,${160 + heat * 80},70,${0.4 + 0.5 * Math.abs(Math.sin(t * 14))})`; g.lineWidth = 3; H.rr(g, X + 2, Y + 2, w - 4, h - 4, 9); g.stroke();
          }
        }
      }
      // heat haze over everything
      g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const y = 40 + ((t * 40 + i * 140) % 680); g.fillStyle = 'rgba(255,120,40,0.035)'; g.fillRect(0, y, 1280, 30); } g.restore();
      S.b.forEach((b, i) => {
        if (b.alive) { const hot = S.state[this.tileAt(S, b.x, b.y)] === 1, hop = hot ? Math.abs(Math.sin(t * 18 + i)) * 10 : 0;
          H.shadow(g, b.x, b.y + b.r * 1.2, b.r, 0.4); g.save(); g.translate(0, -hop); H.drawBody(g, b, m.players[i], '', hot ? 'scared' : null); g.restore();
          if (hot) for (let q = 0; q < 2; q++) { const ph = (t * 3 + q * 0.5) % 1; g.fillStyle = `rgba(200,200,200,${0.5 * (1 - ph)})`; g.beginPath(); g.arc(b.x - 10 + q * 20, b.y + b.r - ph * 30, 5 + ph * 6, 0, 7); g.fill(); } }
        else { const k = Math.min(1, (t - b.outT) / 1.6); if (k < 1) { g.save(); g.globalAlpha = 1 - k; g.fillStyle = 'rgba(80,70,70,0.6)'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(b.x + Math.sin(k * 8 + q) * 14, b.y - k * 120 - q * 10, 10 + q * 3, 0, 7); g.fill(); } Char.draw(g, b.x, b.y - 40 - k * 140, 16, m.players[i].el.id, m.players[i].color, { headOnly: true, mood: 'dizzy', seed: i * 1.7, noShadow: true }); g.restore(); } }
      });
      const alive = S.b.filter(b => b.alive).length;
      H.text(g, `🔥 ${alive} left`, 640, 28, 22, '#ffd8a0', 'center', 'bold');
    };
  }
  // ---------------------------------------------------------------- Rockfall Run: deep sandstone slot canyons
  const RF = def('rockfall');
  if (RF) {
    const strata = (q, x0, x1, y0, y1, seed, dir) => {
      // layered sandstone wall with ragged inner edge
      const bands = ['#c9733a', '#b4612e', '#d98a4a', '#a45428', '#c26a34', '#8e4622', '#d07c40'];
      for (let y = y0, b = 0; y < y1; b++) { const hgt = 14 + H.hash(b * 3 + seed) * 26; q.fillStyle = bands[(b + seed) % bands.length];
        q.beginPath(); const e0 = x1 + dir * (H.hash(b + seed * 7) * 16), e1 = x1 + dir * (H.hash(b + 1 + seed * 7) * 16);
        q.moveTo(x0, y); q.lineTo(e0, y); q.lineTo(e1, y + hgt); q.lineTo(x0, y + hgt); q.fill();
        q.fillStyle = 'rgba(255,220,170,0.12)'; q.fillRect(Math.min(x0, e0), y, Math.abs(e0 - x0), 2);
        q.fillStyle = 'rgba(60,20,5,0.18)'; q.fillRect(Math.min(x0, e0), y + hgt - 3, Math.abs(e0 - x0), 3);
        y += hgt; }
      // vertical light falloff toward the inner face
      const gr = q.createLinearGradient(x1 - dir * 40, 0, x1 + dir * 14, 0); gr.addColorStop(0, 'rgba(40,10,0,0)'); gr.addColorStop(1, dir > 0 ? 'rgba(255,200,140,0.25)' : 'rgba(40,10,0,0.35)');
      q.fillStyle = gr; q.fillRect(Math.min(x0, x1 + dir * 16), y0, Math.abs(x1 + dir * 16 - x0), y1 - y0);
    };
    const bg = () => GX.bake('rockfall_canyon', q => {
      GX.vfill(q, 0, 0, 1280, 720, ['#ffcf8a', '#f2a65e', '#d07a40']);
      for (let i = 0; i < 4; i++) { const ox = i * 320;
        // back wall of the slot (shadowed)
        GX.vfill(q, ox, 40, 320, 680, ['#b8683a', '#7a3a1e', '#4a2010']);
        for (let b = 0; b < 30; b++) { q.fillStyle = `rgba(${b % 2 ? '255,200,150' : '40,10,0'},0.06)`; q.fillRect(ox, 40 + b * 24, 320, 10); }
        // light shaft
        const gr = q.createLinearGradient(ox + 100, 40, ox + 220, 720); gr.addColorStop(0, 'rgba(255,230,170,0.35)'); gr.addColorStop(1, 'rgba(255,230,170,0)'); q.fillStyle = gr;
        q.beginPath(); q.moveTo(ox + 90, 40); q.lineTo(ox + 220, 40); q.lineTo(ox + 260, 720); q.lineTo(ox + 60, 720); q.fill();
        // floor: packed sand + pebbles
        GX.vfill(q, ox, 664, 320, 56, ['#c8844a', '#a0602e']);
        for (let k = 0; k < 40; k++) { q.fillStyle = k % 3 ? 'rgba(90,50,20,0.4)' : 'rgba(255,220,170,0.35)'; q.beginPath(); q.ellipse(ox + H.hash(k + i * 50) * 320, 670 + H.hash(k * 3 + i) * 48, 2 + H.hash(k) * 4, 1.5 + H.hash(k * 2) * 2, 0, 0, 7); q.fill(); }
        strata(q, ox, ox + 20, 40, 720, i * 5, 1);
        strata(q, ox + 320, ox + 300, 40, 720, i * 5 + 3, -1);
      }
      // overhanging rim + sky gap
      q.fillStyle = '#6a2e14'; q.fillRect(0, 40, 1280, 10);
      for (let x = 0; x < 1280; x += 20) { q.fillStyle = '#7e3a1a'; q.beginPath(); q.moveTo(x, 48); q.lineTo(x + 20, 48); q.lineTo(x + 10 + H.hash(x) * 6, 56 + H.hash(x + 1) * 12); q.fill(); }
    });
    const boulder = (g, x, y, r, k, rot) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      const n = 9, pts = []; for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, rr = r * (0.82 + H.hash(k * 9 + j) * 0.26); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      g.beginPath(); pts.forEach(([px, py], j) => j ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath();
      const gr = g.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.1, 0, 0, r * 1.15); gr.addColorStop(0, '#e8c49a'); gr.addColorStop(0.45, '#a87850'); gr.addColorStop(1, '#4a2e1a'); g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(40,20,10,0.6)'; g.lineWidth = 2; g.stroke();
      g.clip(); g.strokeStyle = 'rgba(60,30,10,0.45)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-r * 0.5, -r * 0.1); g.lineTo(0, r * 0.15); g.lineTo(r * 0.3, -r * 0.4); g.moveTo(0, r * 0.15); g.lineTo(-r * 0.1, r * 0.7); g.stroke();
      for (let j = 0; j < 5; j++) { g.fillStyle = 'rgba(255,240,210,0.25)'; g.beginPath(); g.arc((H.hash(k + j) - 0.6) * r, (H.hash(k * 2 + j) - 0.6) * r, r * 0.08, 0, 7); g.fill(); }
      g.restore();
    };
    RF.draw = function (m, S, g) {
      const t = m.t;
      GX.blit(g, bg());
      g.fillStyle = '#2a1206'; g.fillRect(0, 0, 1280, 40);
      for (let i = 0; i < 4; i++) {
        const ox = i * 320;
        g.save(); g.beginPath(); g.rect(ox + 14, 40, 292, 680); g.clip();
        // dust drifting in the light
        for (let k = 0; k < 8; k++) { const ph = (t * 0.08 + H.hash(k + i * 9)) % 1; g.fillStyle = 'rgba(255,230,190,0.35)'; g.fillRect(ox + 60 + H.hash(k * 3 + i) * 200 + Math.sin(t + k) * 8, 60 + ph * 600, 2, 2); }
        for (const gm of S.gems) { if (gm.got[i]) continue; const y = 40 + (t - gm.t) * gm.v; if (y < 0 || y > 740) continue; H.glow(g, ox + gm.x, y, 40, 'rgba(120,240,255,0.4)'); H.gem(g, ox + gm.x, y, 14, '#7ff0ff', t); }
        for (const [k, r] of S.rocks.entries()) {
          const y = this.y(r, t); if (y < -60 || y > 760) continue;
          // pebbles trickling down = warning before the rock arrives
          if (y < 40) { const a = 1 - (40 - y) / 100; for (let s = 0; s < 4; s++) { const py = 50 + ((t * 300 + s * 40) % 160); g.fillStyle = `rgba(120,70,30,${0.6 * a})`; g.fillRect(ox + r.x + Math.sin(s * 2 + k) * 6, py, 3, 3); } continue; }
          if (y > 380 && y < 668) { const s = (y - 380) / 288; g.fillStyle = `rgba(30,10,0,${0.15 + s * 0.35})`; g.beginPath(); g.ellipse(ox + r.x, 676, r.r * (0.5 + s * 0.7), r.r * 0.22, 0, 0, 7); g.fill(); }
          g.fillStyle = 'rgba(220,170,120,0.22)'; for (let s = 1; s < 5; s++) { g.beginPath(); g.arc(ox + r.x + Math.sin(k + s * 1.7) * 5, y - s * 16, r.r * (0.6 - s * 0.1), 0, 7); g.fill(); }
          boulder(g, ox + r.x, y, r.r * 1.1, k, (t - r.t) * 3 + k);
        }
        g.restore();
        const near = S.rocks.some(r => { const y = this.y(r, t); return y > 470 && y < 660 && Math.abs(r.x - S.x[i]) < 60; });
        const mv = m.axis(i).x;
        if (S.shield[i] && S.alive[i]) { H.glow(g, ox + S.x[i], 640, 50, 'rgba(120,220,255,0.5)'); g.strokeStyle = 'rgba(190,240,255,0.9)'; g.lineWidth = 3; g.beginPath(); g.arc(ox + S.x[i], 636, 34, 0, 7); g.stroke(); }
        if (S.alive[i]) H.shadow(g, ox + S.x[i], 676, 18, 0.4);
        H.av(g, m, i, ox + S.x[i], 648, 20, S.alive[i] ? (near ? 'scared' : 'determined') : 'out', { walk: S.alive[i] ? Math.abs(mv) : 0, look: { x: mv, y: -0.8 } });
        if (!S.alive[i]) H.label(g, '💥 OUT', ox + 160, 600, 26, '#fff');
      }
    };
  }

  // ---------------------------------------------------------------- Rising Tide: ledges crack in stages, then shatter into tumbling chunks
  const TD = def('tide');
  if (TD) {
    const upd0 = TD.update;
    TD.how = 'Climb as the water rises. A ledge cracks while someone stands on it and shatters after about a second — old ledges crack on their own too. Watch the cracks and keep jumping (A)!';
    TD.update = function (m, S, dt) {
      const before = S.plats.map(p => p.st);
      upd0.call(this, m, S, dt);
      S.deb = S.deb || [];
      S.plats.forEach((p, k) => {
        if (before[k] === 'crack' && p.st === 'gone') {
          const n = Math.max(3, Math.round(p.w / 40)), pw = p.w / n;
          for (let j = 0; j < n; j++) S.deb.push({ x: p.x + pw * (j + 0.5), y: p.y + 8, w: pw - 3, vx: (j - (n - 1) / 2) * 60 + R.range(-30, 30), vy: R.range(-160, -40), rot: 0, vr: R.range(-5, 5), grass: true });
          for (let j = 0; j < 10; j++) S.deb.push({ x: p.x + Math.random() * p.w, y: p.y + 10, w: R.range(5, 10), vx: R.range(-120, 120), vy: R.range(-220, 0), rot: 0, vr: R.range(-9, 9), pebble: true });
          MGH.shake(2); Sfx.tone(110, 0.18, 'square', 0.035, -40);
        }
        if (before[k] === 'gone' && p.st === 'ok') p.grow = 0;
      });
      for (const d of S.deb) { d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; if (!d.spl && d.y > S.water) { d.spl = true; if (!d.pebble) MGH.burst(d.x, S.water, ['#cfefff', '#ffffff'], 6, { speed: 140, up: 160, grav: 900, life: 0.5 }); } }
      S.deb = S.deb.filter(d => d.y < S.water + 60);
      for (const p of S.plats) if (p.grow !== undefined && p.grow < 1) p.grow = Math.min(1, p.grow + dt * 3);
    };
    const ledge = (g, x, y, w, crackK, seed, t) => {
      // earthy ledge: dirt body, grass lip, rock underside
      g.fillStyle = '#5a3e24'; g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + w, y + 4); g.lineTo(x + w - 10, y + 22); g.lineTo(x + w * 0.6, y + 30); g.lineTo(x + w * 0.35, y + 27); g.lineTo(x + 8, y + 20); g.closePath(); g.fill();
      g.fillStyle = '#7a5634'; g.fillRect(x + 2, y + 4, w - 4, 8);
      g.fillStyle = 'rgba(0,0,0,0.25)'; for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x + 10 + H.hash(seed + j) * (w - 20), y + 12 + H.hash(seed * 3 + j) * 10, 2.5, 0, 7); g.fill(); }
      const gr = g.createLinearGradient(0, y - 4, 0, y + 7); gr.addColorStop(0, '#9ee06a'); gr.addColorStop(1, '#4e9a34'); g.fillStyle = gr; H.rr(g, x - 2, y - 3, w + 4, 10, 5); g.fill();
      g.fillStyle = '#4e9a34'; for (let j = 0; j < w; j += 9) { g.beginPath(); g.moveTo(x + j, y + 6); g.lineTo(x + j + 4, y + 12 + H.hash(seed + j) * 4); g.lineTo(x + j + 8, y + 6); g.fill(); }
      if (crackK > 0) {
        // cracks spread from the middle as the ledge weakens
        g.strokeStyle = '#1e1208'; g.lineWidth = 2 + crackK; g.lineCap = 'round'; g.beginPath();
        const n = 1 + Math.floor(crackK * 3);
        for (let c = 0; c < n; c++) { const cx = x + w * (0.25 + c * 0.25 + (H.hash(seed + c) - 0.5) * 0.1); g.moveTo(cx, y - 3); g.lineTo(cx + (H.hash(seed * 2 + c) - 0.5) * 10, y + 8 * Math.min(1, crackK * 1.5)); g.lineTo(cx + (H.hash(seed * 4 + c) - 0.5) * 14, y + 26 * crackK); }
        g.stroke();
        if (crackK > 0.65) { g.fillStyle = `rgba(255,240,200,${(crackK - 0.65) * 1.5 * (0.5 + 0.5 * Math.sin(t * 30))})`; H.rr(g, x - 2, y - 3, w + 4, 10, 5); g.fill(); }
      }
    };
    TD.draw = function (m, S, g) {
      const t = m.t, sky = clamp((800 - S.water) / 760, 0, 1);
      MGH.scene(g, sky > 0.6 ? 'sunset' : 'sky', t);
      for (const side of [0, 1]) { const w = S.wall; if (w < 2) continue; const x0 = side ? 1280 - w : 0; g.fillStyle = MGH.grad(g, 40, 720, ['#6a5a4a', '#3a2e24']); g.fillRect(x0, 40, w, 680); g.fillStyle = 'rgba(0,0,0,0.2)'; for (let y = 60; y < 720; y += 50) g.fillRect(x0 + (side ? 0 : w - 10), y, 10, 30); }
      S.plats.forEach((p, k) => {
        if (p.floor || p.st === 'gone') { if (p.st === 'gone' && p.tt < 0.8) { g.globalAlpha = 0.35; g.strokeStyle = '#ffe680'; g.setLineDash([6, 6]); MGH.rr(g, p.x, p.y - 3, p.w, 14, 5); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; } return; }
        const crackK = p.st === 'crack' ? 0.7 + 0.3 * (1 - p.tt) : Math.max(clamp(p.load / 1.1, 0, 1) * 0.6, p.life < 2 ? (2 - p.life) / 2 * 0.5 : 0);
        const sx = p.st === 'crack' ? Math.sin(t * 60) * 2.5 : (crackK > 0.3 ? Math.sin(t * 40) * 1.2 : 0);
        const gk = p.grow === undefined ? 1 : p.grow;
        g.save(); g.translate(p.x + p.w / 2, p.y); g.scale(gk, gk); g.translate(-p.x - p.w / 2, -p.y);
        ledge(g, p.x + sx, p.y, p.w, crackK, k * 7, t); g.restore();
        if (p.st === 'crack' && Math.random() < 0.35) MGH.burst(p.x + Math.random() * p.w, p.y + 20, '#6a4a2a', 1, { speed: 30, grav: 700, life: 0.5, size: 3 });
      });
      for (const d of S.deb || []) { g.save(); g.translate(d.x, d.y); g.rotate(d.rot);
        if (d.pebble) { g.fillStyle = '#5a3e24'; g.fillRect(-d.w / 2, -d.w / 2, d.w, d.w * 0.8); }
        else { g.fillStyle = '#5a3e24'; g.beginPath(); g.moveTo(-d.w / 2, -4); g.lineTo(d.w / 2, -4); g.lineTo(d.w / 2 - 4, 14); g.lineTo(-d.w / 2 + 5, 16); g.fill(); g.fillStyle = '#6cb84a'; H.rr(g, -d.w / 2 - 1, -8, d.w + 2, 8, 4); g.fill(); }
        g.restore(); }
      S.b.forEach((b, i) => {
        if (!b.alive) return;
        MGH.shadow(g, b.x, b.y, 18, 0.25);
        if (b.ground && !b._wg) { b.land = 0.18; for (let q = 0; q < 6; q++) MGH.burst(b.x + (q - 2.5) * 6, b.y, 'rgba(230,220,200,0.8)', 1, { speed: 70, up: 30, life: 0.35, size: 3 }); } b._wg = b.ground; b.land = Math.max(0, (b.land || 0) - 1 / 60);
        g.save(); g.translate(0, b.land * 30);
        MGH.av(g, m, i, b.x, b.y - 17, 16, S.water - b.y < 90 || (b.on && b.on.st === 'crack') ? 'scared' : (b.ground ? 'determined' : 'cheer'), { walk: Math.abs(b.vx) > 10 ? 1 : 0, look: { x: b.dir * 0.8, y: -0.5 }, hands: b.ground ? undefined : { n: { x: -1.2, y: -1.4, d: -120, o: true, m: true }, f: { x: 1.2, y: -1.4, d: -60, o: true, m: false } } }); g.restore();
      });
      for (let q = 0; q < 14; q++) { const ph = (t * 0.4 + q * 0.071) % 1, bx = (q * 97 + Math.sin(t + q) * 10) % 1280, by = S.water + 200 - ph * 190; if (by > S.water + 6) { g.strokeStyle = `rgba(220,245,255,${0.5 * ph})`; g.lineWidth = 1.5; g.beginPath(); g.arc(bx, by, 3 + (q % 3), 0, 7); g.stroke(); } }
      MGH.surface(g, S.water, t, 'rgba(200,240,255,0.9)', ['rgba(40,150,255,0.72)', 'rgba(10,40,120,0.95)'], 7);
    };
  }

  // ---------------------------------------------------------------- Kart Dash: a proper island circuit
  const KT = def('kart');
  if (KT) {
    const P = KT.PTS;
    const path = q => { q.beginPath(); P.forEach((p, k) => { const n = P[(k + 1) % P.length], mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2; if (!k) q.moveTo(mx, my); else q.quadraticCurveTo(p[0], p[1], mx, my); }); q.quadraticCurveTo(P[0][0], P[0][1], (P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2); q.closePath(); };
    const palm = (q, x, y, s) => {
      q.fillStyle = 'rgba(0,40,0,0.25)'; q.beginPath(); q.ellipse(x + 14 * s, y + 6 * s, 26 * s, 10 * s, 0, 0, 7); q.fill();
      q.strokeStyle = '#8a5a2a'; q.lineWidth = 6 * s; q.lineCap = 'round'; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + 6 * s, y - 20 * s, x + 2 * s, y - 38 * s); q.stroke();
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; q.fillStyle = k % 2 ? '#2e9a3a' : '#3ab848'; q.beginPath(); q.ellipse(x + 2 * s + Math.cos(a) * 16 * s, y - 38 * s + Math.sin(a) * 9 * s, 18 * s, 6 * s, a, 0, 7); q.fill(); }
      q.fillStyle = '#6a3a1a'; q.beginPath(); q.arc(x + 2 * s, y - 36 * s, 4 * s, 0, 7); q.fill();
    };
    const bg = () => GX.bake('kart_island2', q => {
      GX.vfill(q, 0, 0, 1280, 720, ['#5ad0f0', '#2a9ad8', '#1a6ab8']);
      for (let k = 0; k < 90; k++) { q.strokeStyle = 'rgba(255,255,255,0.22)'; q.lineWidth = 2; q.beginPath(); q.arc(H.hash(k) * 1280, H.hash(k + 5) * 720, 6 + H.hash(k + 9) * 8, Math.PI * 1.1, Math.PI * 1.9); q.stroke(); }
      // shallows + beach + foam
      q.fillStyle = 'rgba(140,240,240,0.5)'; q.beginPath(); q.ellipse(640, 370, 640, 360, 0, 0, 7); q.fill();
      q.fillStyle = '#f6e2a8'; q.beginPath(); q.ellipse(640, 370, 604, 334, 0, 0, 7); q.fill();
      for (let k = 0; k < 200; k++) { const a = H.hash(k) * 7, r = 0.9 + H.hash(k + 3) * 0.1; q.fillStyle = 'rgba(200,160,100,0.35)'; q.fillRect(640 + Math.cos(a) * 590 * r, 370 + Math.sin(a) * 320 * r, 2, 2); }
      q.strokeStyle = 'rgba(255,255,255,0.8)'; q.lineWidth = 4; q.beginPath(); q.ellipse(640, 370, 606, 336, 0, 0, 7); q.stroke();
      // grass with mown stripes
      q.save(); q.beginPath(); q.ellipse(640, 370, 572, 304, 0, 0, 7); q.clip();
      GX.vfill(q, 0, 60, 1280, 640, ['#6ad05a', '#48b040']);
      for (let x = -400; x < 1700; x += 60) { q.fillStyle = 'rgba(255,255,255,0.06)'; q.beginPath(); q.moveTo(x, 0); q.lineTo(x + 30, 0); q.lineTo(x - 270, 720); q.lineTo(x - 300, 720); q.fill(); }
      for (let k = 0; k < 400; k++) { q.fillStyle = k % 2 ? 'rgba(30,90,20,0.25)' : 'rgba(200,255,150,0.2)'; q.fillRect(H.hash(k * 3) * 1280, H.hash(k * 7) * 720, 2, 4); }
      q.restore();
      // runoff gravel band
      q.lineJoin = 'round'; q.strokeStyle = '#d8c8a0'; q.lineWidth = 132; path(q); q.stroke();
      for (let k = 0; k < 600; k++) { q.fillStyle = 'rgba(120,100,70,0.25)'; const a = H.hash(k) * P.length; }
      // kerbs + asphalt
      q.strokeStyle = '#e8323e'; q.lineWidth = 106; path(q); q.stroke(); q.strokeStyle = '#fff'; q.setLineDash([20, 20]); q.stroke(); q.setLineDash([]);
      q.strokeStyle = '#43434c'; q.lineWidth = 94; path(q); q.stroke();
      q.save(); path(q); q.lineWidth = 94; q.strokeStyle = 'rgba(0,0,0,0)'; q.restore();
      // asphalt grain
      const cv = q.canvas; q.save(); q.lineWidth = 90; q.strokeStyle = q.createPattern((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#43434c'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { x.fillStyle = H.hash(i) > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.14)'; x.fillRect(H.hash(i * 3) * 64, H.hash(i * 5) * 64, 1.5, 1.5); } return c; })(), 'repeat'); path(q); q.stroke(); q.restore();
      // racing line + centre dashes
      q.strokeStyle = 'rgba(0,0,0,0.12)'; q.lineWidth = 30; path(q); q.stroke();
      q.strokeStyle = 'rgba(255,255,255,0.45)'; q.lineWidth = 3; q.setLineDash([18, 18]); path(q); q.stroke(); q.setLineDash([]);
      // tyre walls on the infield corners
      // grandstand in the middle
      q.fillStyle = 'rgba(0,0,0,0.2)'; H.rr(q, 528, 318, 236, 70, 8); q.fill();
      q.fillStyle = '#d8dce8'; H.rr(q, 520, 308, 240, 66, 8); q.fill();
      for (let r = 0; r < 3; r++) for (let c = 0; c < 18; c++) { q.fillStyle = ['#ff6a8a', '#5ab8ff', '#ffd34d', '#8ae06a', '#c88aff'][(r * 7 + c * 3) % 5]; q.beginPath(); q.arc(534 + c * 12.6, 322 + r * 16, 5, 0, 7); q.fill(); q.fillStyle = '#f0c8a0'; q.beginPath(); q.arc(534 + c * 12.6, 318 + r * 16, 3.2, 0, 7); q.fill(); }
      q.fillStyle = '#e8323e'; H.rr(q, 520, 296, 240, 14, 6); q.fill(); for (let c = 0; c < 12; c++) { q.fillStyle = c % 2 ? '#fff' : '#e8323e'; q.fillRect(520 + c * 20, 296, 20, 8); }
      // palms around the beach + infield
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + 0.2; palm(q, 640 + Math.cos(a) * 585, 380 + Math.sin(a) * 318, 0.9); }
      [[420, 280], [860, 280], [420, 440], [860, 440], [640, 250]].forEach(([x, y]) => palm(q, x, y, 0.8));
    });
    KT.draw = function (m, S, g) {
      const t = m.t;
      GX.blit(g, bg());
      // checkpoint gates
      this.CP.forEach((cp, n) => { const a = P[Math.floor(cp) % P.length], b = P[(Math.floor(cp) + 1) % P.length], f = cp % 1, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, ux = Math.cos(ang) * 58, uy = Math.sin(ang) * 58;
        const col = ['#ff6a4a', '#ffd34d', '#5ac8ff'][n];
        g.strokeStyle = col; g.globalAlpha = 0.55; g.lineWidth = 6; g.beginPath(); g.moveTo(x - ux, y - uy); g.lineTo(x + ux, y + uy); g.stroke(); g.globalAlpha = 1;
        [-1, 1].forEach(sd => { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(x + ux * sd * 1.1 + 3, y + uy * sd * 1.1 + 4, 9, 0, 7); g.fill(); g.fillStyle = '#3a3a48'; g.beginPath(); g.arc(x + ux * sd * 1.1, y + uy * sd * 1.1, 9, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x + ux * sd * 1.1, y + uy * sd * 1.1 - 3, 6, 0, 7); g.fill(); });
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.arc(x + ux * 1.45, y + uy * 1.45, 12, 0, 7); g.fill(); MGH.text(g, String(n + 1), x + ux * 1.45, y + uy * 1.45 + 5, 14, '#fff', 'center', 'bold'); });
      g.save(); g.translate(P[0][0], P[0][1]); for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { g.fillStyle = (r + c) % 2 ? '#fff' : '#111'; g.fillRect(-9 + r * 6, -46 + c * 10.2, 6, 10.2); } g.restore();
      // boost pads: glowing chevrons
      S.pads.forEach(p => { let j = 0; P.forEach((q, n) => { if (dist(q[0], q[1], p[0], p[1]) < dist(P[j][0], P[j][1], p[0], p[1])) j = n; }); const a0 = P[(j + P.length - 1) % P.length], a1 = P[(j + 1) % P.length], ang = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]);
        g.save(); g.translate(p[0], p[1]); g.rotate(ang); H.glow(g, 0, 0, 40, 'rgba(255,200,60,0.4)'); g.fillStyle = '#2a2a30'; H.rr(g, -28, -22, 56, 44, 8); g.fill();
        for (let c = 0; c < 3; c++) { const on = ((t * 4 - c) % 3 + 3) % 3 < 1; g.fillStyle = on ? '#ffe680' : '#e8901a'; g.beginPath(); g.moveTo(-20 + c * 14, -14); g.lineTo(-10 + c * 14, 0); g.lineTo(-20 + c * 14, 14); g.lineTo(-14 + c * 14, 14); g.lineTo(-4 + c * 14, 0); g.lineTo(-14 + c * 14, -14); g.fill(); }
        g.restore(); });
      S.trail = S.trail || [];
      S.k.forEach((k, i) => { if (k.v > 120 && Math.random() < 0.5) S.trail.push({ x: k.x - Math.cos(k.a) * 22, y: k.y - Math.sin(k.a) * 22, l: 1, off: this.segDist(k.x, k.y).d > 58 }); });
      S.trail.forEach(p => { p.l -= 1 / 40; g.fillStyle = p.off ? `rgba(160,120,70,${p.l * 0.4})` : `rgba(230,230,240,${p.l * 0.3})`; g.beginPath(); g.arc(p.x, p.y, 5 + (1 - p.l) * 8, 0, 7); g.fill(); });
      S.trail = S.trail.filter(p => p.l > 0);
      S.k.forEach((k, i) => {
        const pl = m.players[i];
        g.save(); g.translate(k.x + 3, k.y + 5); g.rotate(k.a); g.fillStyle = 'rgba(0,0,0,0.3)'; H.rr(g, -26, -17, 52, 34, 10); g.fill(); g.restore();
        g.save(); g.translate(k.x, k.y); g.rotate(k.a);
        // wheels
        for (const [x, y] of [[-15, -18], [15, -18], [-15, 18], [15, 18]]) { g.fillStyle = '#1a1a1e'; H.rr(g, x - 7, y - 5, 14, 10, 3); g.fill(); g.fillStyle = '#5a5a62'; g.fillRect(x - 5, y - 1, 10, 2); }
        // body
        const gr = g.createLinearGradient(0, -16, 0, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.18, pl.color); gr.addColorStop(1, pl.color); g.fillStyle = gr;
        g.beginPath(); g.moveTo(-24, -13); g.lineTo(14, -12); g.quadraticCurveTo(30, -8, 30, 0); g.quadraticCurveTo(30, 8, 14, 12); g.lineTo(-24, 13); g.closePath(); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-26, -14, 6, 28); // spoiler
        g.fillStyle = '#222'; H.rr(g, -12, -9, 20, 18, 5); g.fill(); // seat
        g.fillStyle = '#fff'; g.beginPath(); g.arc(22, 0, 4, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText(String(i + 1), 22, 3);
        if (k.boost > 0) { g.globalCompositeOperation = 'lighter'; for (const sy of [-7, 7]) { g.fillStyle = 'rgba(255,170,40,0.85)'; g.beginPath(); g.moveTo(-26, sy - 4); g.lineTo(-42 - Math.random() * 14, sy); g.lineTo(-26, sy + 4); g.fill(); g.fillStyle = 'rgba(255,255,200,0.9)'; g.beginPath(); g.moveTo(-26, sy - 2); g.lineTo(-34 - Math.random() * 6, sy); g.lineTo(-26, sy + 2); g.fill(); } }
        g.restore();
        Char.draw(g, k.x - Math.cos(k.a) * 2, k.y - 14, 13, pl.el.id, pl.color, { headOnly: true, portrait: true, mood: k.done ? 'cheer' : k.boost > 0 ? 'starry' : 'determined', seed: i, look: { x: Math.cos(k.a), y: Math.sin(k.a) * 0.5 } });
      });
      // standings panel
      const sc = this.score(m, S), order = [0, 1, 2, 3].sort((a, b) => sc[b] - sc[a]);
      g.fillStyle = 'rgba(10,20,40,0.6)'; H.rr(g, 1060, 70, 200, 122, 12); g.fill();
      order.forEach((i, k) => { const kk = S.k[i]; MGH.text(g, `${k + 1}. ${m.players[i].name}`, 1074, 98 + k * 27, 17, m.players[i].color, 'left', 'bold'); MGH.text(g, kk.done ? '🏁' : `L${clamp(kk.lap + 1, 1, 3)}`, 1248, 98 + k * 27, 15, '#fff', 'right', 'bold'); });
    };
  }

  // ---------------------------------------------------------------- Raft Rapids: simple team paddling — HOLD A to paddle your side
  const RA = def('raft');
  if (RA) {
    RA.controls = 'Hold A';
    RA.rows = [['a', 'Hold to paddle your side']];
    RA.how = '2v2 on one raft. HOLD A to paddle your side. Both paddling = straight and fast. Only the left paddler = the raft turns right (and the other way). Dodge rocks and logs, ride the white rapids!';
    RA.update = function (m, S, dt) {
      S.seat.forEach((s, i) => { const R0 = S.raft[s.tm]; s.on = !R0.done && R0.crash <= 0 && m.held(i, 'a'); if (s.on) s.ph += dt * 7; });
      S.raft.forEach((R0, tm) => {
        if (R0.done) return;
        const seats = S.seat.filter(s => s.tm === tm), L = seats.some(s => s.side < 0 && s.on), Rt = seats.some(s => s.side > 0 && s.on), n = (L ? 1 : 0) + (Rt ? 1 : 0);
        const target = 60 + n * 105 + (n === 2 ? 40 : 0);
        R0.sp += (target - R0.sp) * Math.min(1, dt * 1.4);
        R0.vx += ((L ? 1 : 0) - (Rt ? 1 : 0)) * 340 * dt; R0.vx *= Math.pow(0.35, dt);
        R0.crash -= dt; R0.y += (R0.crash > 0 ? 20 : R0.sp) * dt; R0.x = clamp(R0.x + R0.vx * dt, -200, 200);
        if (Math.abs(R0.x) >= 200) R0.vx *= -0.3;
        S.rocks.forEach(r => { if (Math.abs(r.y - R0.y) < r.r + 28 && Math.abs(r.x - R0.x) < r.r + 46 && R0.crash <= 0) { R0.crash = 0.9; R0.sp = 40; R0.vx = (R0.x > r.x ? 1 : -1) * 120; Sfx.thud(); MGH.shake(5); } });
        S.rapids.forEach(q => { if (Math.abs(q.y + q.h / 2 - R0.y) < q.h / 2 && Math.abs(q.x - R0.x) < q.w / 2 + 20) R0.sp = Math.min(460, R0.sp + 300 * dt); });
        R0.spin *= Math.pow(0.3, dt);
        S.pools.forEach(q => { const d = Math.hypot(q.x - R0.x, (q.y - R0.y) * 0.8); if (d < q.r + 30) { R0.sp *= Math.pow(0.4, dt); R0.vx += (q.x - R0.x) * 2 * dt; R0.spin += dt * 6; } });
        S.logs.forEach(Lg => { const lx = Lg.x0 + Math.sin(m.t * Lg.sp + Lg.ph) * 130; if (Math.abs(Lg.y - R0.y) < 34 && Math.abs(lx - R0.x) < Lg.len / 2 + 50 && R0.crash <= 0) { R0.crash = 0.8; R0.sp = 40; R0.vx = (R0.x > lx ? 1 : -1) * 140; Sfx.thud(); MGH.shake(4); } });
        if (R0.y >= this.LEN) { R0.done = m.t; Sfx.crowd('cheer'); if (S.win < 0) S.win = tm; }
      });
      if (S.raft.every(R0 => R0.done)) m.finish(this.score(m, S));
      else if (S.win >= 0 && m.t > S.raft[S.win].done + 3) m.finish(this.score(m, S));
    };
    RA.bot = function (m, S, i) {
      const s = S.seat[i], v = m.vin[i], R0 = S.raft[s.tm]; v.left = v.right = false;
      const lx = Lg => Lg.x0 + Math.sin(m.t * Lg.sp + Lg.ph) * 130;
      const obs = [...S.rocks.map(r => ({ x: r.x, y: r.y, r: r.r + 50 })), ...S.pools.map(q => ({ x: q.x, y: q.y, r: q.r + 40 })), ...S.logs.map(Lg => ({ x: lx(Lg), y: Lg.y, r: 110 }))];
      const ahead = obs.filter(o => o.y > R0.y && o.y < R0.y + 300 && Math.abs(o.x - R0.x) < o.r).sort((a, b) => a.y - b.y)[0];
      let want = 0; // +1 = steer right
      if (ahead) want = R0.x >= ahead.x ? 1 : -1; else if (Math.abs(R0.x) > 110) want = -Math.sign(R0.x);
      if (Math.abs(R0.x) > 170) want = -Math.sign(R0.x);
      s.botHold = want === 0 ? true : (want > 0 ? s.side < 0 : s.side > 0);
      if (Math.random() < 0.02) s.botHold = !s.botHold;
      v.a = s.botHold;
    };
    RA.shore = function (y, side) { return 242 + Math.sin(y * 0.011 + side * 2.3) * 9 + Math.sin(y * 0.031 + side) * 4; };
    RA.draw = function (m, S, g) {
      const hs = MGH.hash, t = m.t;
      [0, 1].forEach(tm => {
        const R0 = S.raft[tm], ox = tm ? 640 : 0, cam = R0.y - 160, SY = wy => 720 - (wy - cam);
        const y0w = cam - 80, y1w = cam + 780; // visible world range
        g.save(); g.beginPath(); g.rect(ox, 40, 640, 680); g.clip(); g.translate(ox + 320, 0);
        // ---- grassy banks with mown stripes
        g.fillStyle = '#4f9a3e'; g.fillRect(-320, 40, 640, 680);
        for (let j = Math.floor(y0w / 60); j < y1w / 60; j++) { if (j % 2) continue; g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(-320, SY(j * 60) - 60, 640, 60); }
        for (let j = Math.floor(y0w / 14); j < y1w / 14; j++) { for (const sd of [-1, 1]) { const h = hs(j * 7.7 + sd * 3), x = sd * (262 + h * 56), yy = SY(j * 14 + hs(j + sd) * 14); g.strokeStyle = h > 0.5 ? 'rgba(30,70,20,0.45)' : 'rgba(170,220,110,0.45)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (h - 0.5) * 5, yy - 7); g.stroke(); } }
        // ---- wet sand / pebble strip that follows the shoreline
        for (const sd of [-1, 1]) {
          g.fillStyle = '#b49a6a'; g.beginPath();
          for (let yy = 760; yy >= 20; yy -= 16) g.lineTo(sd * (this.shore(cam + 720 - yy, sd) + 22 + Math.sin((cam + 720 - yy) * 0.05) * 5), yy);
          for (let yy = 20; yy <= 760; yy += 16) g.lineTo(sd * (this.shore(cam + 720 - yy, sd) - 4), yy);
          g.closePath(); g.fill(); g.fillStyle = 'rgba(90,70,40,0.35)'; g.beginPath();
          for (let yy = 760; yy >= 20; yy -= 16) g.lineTo(sd * (this.shore(cam + 720 - yy, sd) + 8), yy);
          for (let yy = 20; yy <= 760; yy += 16) g.lineTo(sd * (this.shore(cam + 720 - yy, sd) - 4), yy);
          g.closePath(); g.fill();
        }
        for (let j = Math.floor(y0w / 22); j < y1w / 22; j++) for (const sd of [-1, 1]) { const wy = j * 22 + hs(j * 3 + sd) * 20, h = hs(j * 5.1 + sd), x = sd * (this.shore(wy, sd) + 4 + h * 18); g.fillStyle = h > 0.6 ? '#8a8478' : h > 0.3 ? '#a89a82' : '#6e6a62'; g.beginPath(); g.ellipse(x, SY(wy), 3 + h * 4, 2 + h * 3, h * 3, 0, 7); g.fill(); }
        // ---- water body: shallow teal edges, deep blue centre
        g.beginPath(); for (let yy = 20; yy <= 760; yy += 12) g.lineTo(-this.shore(cam + 720 - yy, -1), yy); for (let yy = 760; yy >= 20; yy -= 12) g.lineTo(this.shore(cam + 720 - yy, 1), yy); g.closePath();
        const wg = g.createLinearGradient(-250, 0, 250, 0); wg.addColorStop(0, '#5fb8b0'); wg.addColorStop(0.12, '#2e8fb8'); wg.addColorStop(0.5, '#1a5f9a'); wg.addColorStop(0.88, '#2e8fb8'); wg.addColorStop(1, '#5fb8b0'); g.fillStyle = wg; g.fill();
        g.save(); g.clip();
        // deep channel ripples (darker bands that drift with the flow)
        for (let j = Math.floor(y0w / 90); j < y1w / 90; j++) { const wy = j * 90 + ((t * 40) % 90), x = (hs(j) - 0.5) * 260; g.fillStyle = 'rgba(10,40,90,0.18)'; g.beginPath(); g.ellipse(x, SY(wy), 70 + hs(j + 1) * 60, 14, 0, 0, 7); g.fill(); }
        // flow streaks (long thin lines moving downstream = up the screen)
        g.lineCap = 'round';
        for (let k = 0; k < 46; k++) { const x = (hs(k * 1.3) - 0.5) * 440, len = 30 + hs(k + 4) * 70, sp = 120 + hs(k + 9) * 120, yy = 760 - (((t * sp + hs(k + 2) * 900 + cam * 0.0) + (cam % 900)) % 900); g.strokeStyle = `rgba(220,245,255,${0.12 + hs(k + 6) * 0.2})`; g.lineWidth = 1.5 + hs(k + 8) * 1.5; g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + Math.sin(t + k) * 6, yy - len / 2, x, yy - len); g.stroke(); }
        // sun glints
        for (let k = 0; k < 30; k++) { const x = (hs(k * 2.7) - 0.5) * 420, yy = 760 - ((hs(k + 50) * 800 + cam * 1.0 + t * 60) % 800), a = Math.max(0, Math.sin(t * 3 + k * 1.7)); if (a < 0.2) continue; g.fillStyle = `rgba(255,255,255,${a * 0.7})`; g.beginPath(); g.moveTo(x - 6 * a, yy); g.lineTo(x, yy - 1.5); g.lineTo(x + 6 * a, yy); g.lineTo(x, yy + 1.5); g.fill(); }
        g.restore();
        // foam lapping the shoreline
        for (const sd of [-1, 1]) { g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 3; g.beginPath(); for (let yy = 20; yy <= 760; yy += 10) { const wy = cam + 720 - yy; g.lineTo(sd * (this.shore(wy, sd) - 3 - Math.max(0, Math.sin(wy * 0.09 - t * 4)) * 5), yy); } g.stroke(); }
        // ---- trees, bushes and reeds on the banks (world-anchored)
        for (let j = Math.floor((y0w - 100) / 70); j < (y1w + 100) / 70; j++) for (const sd of [-1, 1]) {
          const h = hs(j * 4.3 + sd * 11), wy = j * 70 + h * 40, yy = SY(wy), x = sd * (this.shore(wy, sd) + 22);
          if (h < 0.35) { // reeds/cattails at the water's edge
            g.strokeStyle = '#4a7a2a'; g.lineWidth = 2; for (let q = 0; q < 5; q++) { const rx = x + (q - 2) * 4, sw = Math.sin(t * 1.5 + q + j) * 3; g.beginPath(); g.moveTo(rx, yy + 6); g.quadraticCurveTo(rx + sw / 2, yy - 10, rx + sw, yy - 24 - q % 2 * 6); g.stroke(); if (q % 2) { g.fillStyle = '#6a4424'; g.beginPath(); g.ellipse(rx + sw, yy - 26 - q % 2 * 6, 2.5, 6, 0, 0, 7); g.fill(); } }
          } else if (h < 0.55) { // flowering bush
            const bx = x + sd * 18; g.fillStyle = 'rgba(0,40,0,0.25)'; g.beginPath(); g.ellipse(bx + 6, yy + 10, 26, 10, 0, 0, 7); g.fill();
            [[-10, 0, 16], [10, 2, 15], [0, -8, 18]].forEach(([dx, dy, r]) => { g.fillStyle = '#2f7a2c'; g.beginPath(); g.arc(bx + dx, yy + dy, r, 0, 7); g.fill(); g.fillStyle = 'rgba(150,220,100,0.35)'; g.beginPath(); g.arc(bx + dx - 4, yy + dy - 5, r * 0.5, 0, 7); g.fill(); });
            g.fillStyle = h > 0.45 ? '#f0e060' : '#f08ab0'; for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(bx + (hs(j + q) - 0.5) * 34, yy - 8 + (hs(j + q + 3) - 0.5) * 18, 2.6, 0, 7); g.fill(); }
          }
        }
        for (let j = Math.floor((y0w - 150) / 120); j < (y1w + 150) / 120; j++) for (const sd of [-1, 1]) {
          const h = hs(j * 9.1 + sd * 5), wy = j * 120 + h * 60, yy = SY(wy), x = sd * (292 + hs(j + sd * 2) * 20), pine = h > 0.55, R = 30 + h * 14;
          g.fillStyle = 'rgba(0,30,0,0.3)'; g.beginPath(); g.ellipse(x - sd * 14, yy + 16, R * 1.1, R * 0.5, 0, 0, 7); g.fill();
          if (pine) { // top-down pine: layered star of needles
            for (let L = 0; L < 3; L++) { const r = R * (1 - L * 0.28); g.fillStyle = ['#1f5a32', '#2a7040', '#3a8a50'][L]; g.beginPath(); for (let q = 0; q < 18; q++) { const a = q / 18 * Math.PI * 2 + L * 0.2, rr = q % 2 ? r : r * 0.72; g.lineTo(x + Math.cos(a) * rr, yy - L * 4 + Math.sin(a) * rr); } g.closePath(); g.fill(); }
            g.fillStyle = '#5a3a1a'; g.beginPath(); g.arc(x, yy - 10, 3, 0, 7); g.fill();
          } else { // leafy oak canopy
            [[0, 0, 1], [-0.45, 0.2, 0.62], [0.45, 0.15, 0.6], [0.1, -0.4, 0.6]].forEach(([dx, dy, s], q) => { g.fillStyle = q ? '#3f8f34' : '#2f7a2a'; g.beginPath(); g.arc(x + dx * R, yy + dy * R, R * s, 0, 7); g.fill(); });
            g.fillStyle = 'rgba(190,240,130,0.35)'; g.beginPath(); g.arc(x - R * 0.3, yy - R * 0.35, R * 0.38, 0, 7); g.fill();
            if (h < 0.75) { g.fillStyle = '#d83a2a'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(x + (hs(j * 3 + q) - 0.5) * R * 1.3, yy + (hs(j * 5 + q) - 0.5) * R * 1.1, 3.2, 0, 7); g.fill(); } }
          }
        }
        // ---- finish banner + chequered line
        const fy = SY(this.LEN);
        if (fy > -40 && fy < 780) {
          for (let k = 0; k < 24; k++) for (let r = 0; r < 2; r++) { g.fillStyle = (k + r) % 2 ? '#fff' : '#111'; g.fillRect(-240 + k * 20, fy - 10 + r * 10, 20, 10); }
          for (const sd of [-1, 1]) { g.fillStyle = '#6a4a2a'; g.fillRect(sd * 262 - 5, fy - 60, 10, 70); }
          g.strokeStyle = '#444'; g.lineWidth = 2; g.beginPath(); g.moveTo(-262, fy - 56); g.quadraticCurveTo(0, fy - 40, 262, fy - 56); g.stroke();
          for (let k = 0; k < 13; k++) { const x = -240 + k * 40, yy = fy - 56 + 16 * (1 - Math.pow((x / 262), 2)); g.fillStyle = ['#e84a4a', '#f0c030', '#4aa8e8', '#5ac85a'][k % 4]; g.beginPath(); g.moveTo(x - 9, yy); g.lineTo(x + 9, yy); g.lineTo(x, yy + 16); g.fill(); }
        }
        // ---- rapids: churning whitewater with standing waves
        S.rapids.forEach(q => {
          const top = SY(q.y + q.h), bot = SY(q.y); if (top > 780 || bot < 0) return;
          g.save(); g.beginPath(); MGH.rr(g, q.x - q.w / 2 - 10, top - 10, q.w + 20, q.h + 20, 40); g.clip();
          const rg = g.createLinearGradient(q.x - q.w / 2, 0, q.x + q.w / 2, 0); rg.addColorStop(0, 'rgba(120,210,230,0)'); rg.addColorStop(0.2, 'rgba(120,210,230,0.45)'); rg.addColorStop(0.8, 'rgba(120,210,230,0.45)'); rg.addColorStop(1, 'rgba(120,210,230,0)'); g.fillStyle = rg; g.fillRect(q.x - q.w / 2 - 10, top - 10, q.w + 20, q.h + 20);
          for (let k = 0; k < 7; k++) { const yy = bot - ((t * 260 + k * q.h / 7) % q.h); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3.5; g.beginPath(); for (let x = -q.w / 2 + 6; x <= q.w / 2 - 6; x += 8) g.lineTo(q.x + x, yy + Math.abs(x) * 0.28 + Math.sin(x * 0.3 + t * 9 + k) * 2.5); g.stroke(); }
          for (let k = 0; k < 26; k++) { const x = q.x + (hs(k + q.y) - 0.5) * q.w * 0.9, yy = bot - ((t * 300 + hs(k * 3 + q.y) * q.h) % q.h), r = 2 + hs(k + 7) * 5; g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x, yy, r, 0, 7); g.fill(); }
          g.restore();
          g.fillStyle = 'rgba(255,255,255,0.9)'; for (let k = 0; k < 3; k++) { const ay = top + 18 + k * 18; g.beginPath(); g.moveTo(q.x - 12, ay + 8); g.lineTo(q.x, ay); g.lineTo(q.x + 12, ay + 8); g.lineTo(q.x + 12, ay + 12); g.lineTo(q.x, ay + 4); g.lineTo(q.x - 12, ay + 12); g.fill(); }
        });
        // ---- whirlpools: dark eye with spiralling foam arms
        S.pools.forEach(q => {
          const yy = SY(q.y); if (yy < -100 || yy > 860) return;
          const pg = g.createRadialGradient(q.x, yy, 2, q.x, yy, q.r); pg.addColorStop(0, 'rgba(5,20,50,0.85)'); pg.addColorStop(0.5, 'rgba(15,50,100,0.45)'); pg.addColorStop(1, 'rgba(30,90,150,0)'); g.fillStyle = pg; g.beginPath(); g.ellipse(q.x, yy, q.r, q.r * 0.7, 0, 0, 7); g.fill();
          for (let arm = 0; arm < 3; arm++) { g.strokeStyle = 'rgba(230,245,255,0.6)'; g.lineWidth = 3; g.beginPath(); for (let s = 0; s < 1; s += 0.04) { const a = -t * 3.4 + arm * 2.09 + s * 5.2, r = q.r * (0.12 + s * 0.85); g.lineTo(q.x + Math.cos(a) * r, yy + Math.sin(a) * r * 0.7); } g.stroke(); }
          for (let k = 0; k < 10; k++) { const a = -t * 2.6 + k * 0.63, r = q.r * (0.55 + hs(k) * 0.4); g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(q.x + Math.cos(a) * r, yy + Math.sin(a) * r * 0.7, 2.5, 0, 7); g.fill(); }
        });
        // ---- drifting logs: bark, knots, end rings and splash
        S.logs.forEach(Lg => {
          const yy = SY(Lg.y); if (yy < -40 || yy > 760) return; const lx = Lg.x0 + Math.sin(t * Lg.sp + Lg.ph) * 130, L2 = Lg.len / 2, dir = Math.cos(t * Lg.sp + Lg.ph);
          g.fillStyle = 'rgba(10,40,80,0.35)'; MGH.rr(g, lx - L2 + 2, yy - 8, Lg.len, 30, 15); g.fill();
          g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; g.beginPath(); g.ellipse(lx - Math.sign(dir) * (L2 + 4), yy, 10, 17, 0, 0, 7); g.stroke();
          const lg = g.createLinearGradient(0, yy - 14, 0, yy + 14); lg.addColorStop(0, '#a8743e'); lg.addColorStop(0.45, '#7a4e26'); lg.addColorStop(1, '#4e3016'); g.fillStyle = lg; MGH.rr(g, lx - L2, yy - 14, Lg.len, 28, 14); g.fill();
          g.strokeStyle = 'rgba(40,20,5,0.55)'; g.lineWidth = 1.5; for (let k = 0; k < 5; k++) { const sy = yy - 9 + k * 4.5; g.beginPath(); g.moveTo(lx - L2 + 12 + hs(k + Lg.y) * 10, sy); g.lineTo(lx + L2 - 16 - hs(k + 2 + Lg.y) * 14, sy + (hs(k) - 0.5) * 2); g.stroke(); }
          g.fillStyle = '#4e3016'; g.beginPath(); g.ellipse(lx - L2 * 0.3, yy - 4, 5, 3.5, 0, 0, 7); g.fill(); g.fillStyle = '#6a4220'; g.beginPath(); g.moveTo(lx + L2 * 0.25, yy - 12); g.lineTo(lx + L2 * 0.25 + 8, yy - 24); g.lineTo(lx + L2 * 0.25 + 12, yy - 22); g.lineTo(lx + L2 * 0.25 + 7, yy - 11); g.fill();
          g.fillStyle = '#d8aa6a'; g.beginPath(); g.ellipse(lx + L2 - 7, yy, 8, 13.5, 0, 0, 7); g.fill(); g.strokeStyle = '#a07040'; g.lineWidth = 1.2; for (let r = 3; r < 12; r += 3.5) { g.beginPath(); g.ellipse(lx + L2 - 7, yy, r * 0.6, r, 0, 0, 7); g.stroke(); }
        });
        // ---- boulders: foam pillow upstream, eddy V downstream, wet glossy top
        S.rocks.forEach(r => {
          const yy = SY(r.y); if (yy < -40 || yy > 780) return;
          g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { const o = ((t * 60 + k * 26) % 78); g.globalAlpha = 1 - o / 78; g.beginPath(); g.moveTo(r.x - r.r * 0.8 - o * 0.35, yy - r.r * 0.4 - o); g.lineTo(r.x - r.r * 0.5, yy - r.r * 0.5); g.moveTo(r.x + r.r * 0.8 + o * 0.35, yy - r.r * 0.4 - o); g.lineTo(r.x + r.r * 0.5, yy - r.r * 0.5); g.stroke(); } g.globalAlpha = 1;
          g.fillStyle = 'rgba(10,40,80,0.35)'; g.beginPath(); g.ellipse(r.x + 4, yy + 6, r.r + 6, r.r * 0.7, 0, 0, 7); g.fill();
          for (let k = 0; k < 9; k++) { const a = Math.PI * (0.1 + k * 0.1), w = 1 + 0.25 * Math.sin(t * 7 + k * 2); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(r.x + Math.cos(a) * (r.r + 4), yy + Math.sin(a) * (r.r * 0.55) + 4, 5 * w, 0, 7); g.fill(); }
          MGH.rock(g, r.x, yy, r.r, r.y, '#7a7a88');
          g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(r.x - r.r * 0.3, yy - r.r * 0.45, r.r * 0.35, r.r * 0.16, -0.4, 0, 7); g.fill();
          g.fillStyle = 'rgba(70,120,50,0.6)'; g.beginPath(); g.ellipse(r.x + r.r * 0.25, yy - r.r * 0.2, r.r * 0.22, r.r * 0.12, 0.3, 0, 7); g.fill();
        });
        // ---- the raft
        const ry = SY(R0.y), spd = Math.min(1, R0.sp / 300);
        // wake: churned trail + spreading V
        for (let k = 0; k < 10; k++) { const o = ((t * 140 + k * 22) % 220); g.fillStyle = `rgba(255,255,255,${(0.4 * (1 - o / 220)) * (0.3 + spd)})`; g.beginPath(); g.ellipse(R0.x + Math.sin(k * 3 + t) * 10, ry + 46 + o, 24 + o * 0.15, 6, 0, 0, 7); g.fill(); }
        for (const sd of [-1, 1]) { g.strokeStyle = `rgba(255,255,255,${0.3 + spd * 0.35})`; g.lineWidth = 3; g.beginPath(); g.moveTo(R0.x + sd * 58, ry + 30); g.quadraticCurveTo(R0.x + sd * 90, ry + 100, R0.x + sd * (110 + spd * 40), ry + 190); g.stroke(); }
        g.save(); g.translate(R0.x, ry); g.rotate(R0.vx * 0.0018 + (R0.crash > 0 ? Math.sin(t * 30) * 0.1 : 0) + Math.sin(t * 8) * Math.min(0.5, R0.spin * 0.2));
        g.translate(0, Math.sin(t * 2.6) * 1.5);
        g.fillStyle = 'rgba(5,30,70,0.35)'; MGH.rr(g, -66, -38, 138, 98, 34); g.fill();
        // tube with rounded shading (outer, inner rim, highlight)
        const col = MG.TEAMC[tm];
        g.fillStyle = col; MGH.rr(g, -66, -50, 132, 102, 38); g.fill();
        const tg = g.createLinearGradient(0, -50, 0, 52); tg.addColorStop(0, 'rgba(255,255,255,0.35)'); tg.addColorStop(0.35, 'rgba(255,255,255,0)'); tg.addColorStop(0.8, 'rgba(0,0,0,0.12)'); tg.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = tg; MGH.rr(g, -66, -50, 132, 102, 38); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; MGH.rr(g, -66, -50, 132, 102, 38); g.stroke();
        // floor (darker, with drain holes) and inner rim shadow
        g.fillStyle = '#26303c'; MGH.rr(g, -46, -32, 92, 66, 22); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 4; MGH.rr(g, -46, -32, 92, 66, 22); g.stroke();
        g.fillStyle = '#1a222c'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(-30 + k * 12, 22, 2.2, 0, 7); g.fill(); }
        // thwart (cross tube) and seam lines
        g.fillStyle = col; MGH.rr(g, -48, -2, 96, 14, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.3)'; MGH.rr(g, -46, 0, 92, 4, 2); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.5; [[-40, -50, -40, -32], [40, -50, 40, -32], [-40, 34, -40, 52], [40, 34, 40, 52]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
        // perimeter grab line with D-rings
        g.strokeStyle = '#e8e0c8'; g.lineWidth = 2; g.beginPath(); const rp = [[-58, -40], [-20, -46], [20, -46], [58, -40], [62, 0], [58, 42], [20, 48], [-20, 48], [-58, 42], [-62, 0], [-58, -40]]; rp.forEach(([x, y], k) => { const sag = k % 2 ? 2 : 0; k ? g.quadraticCurveTo((x + rp[k - 1][0]) / 2, (y + rp[k - 1][1]) / 2 + sag, x, y) : g.moveTo(x, y); }); g.stroke();
        g.fillStyle = '#9aa4b0'; rp.slice(0, -1).forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); });
        // bow splash when fast or hitting rapids
        if (spd > 0.4) { g.fillStyle = 'rgba(255,255,255,0.75)'; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.35, rr = 54 + Math.abs(Math.sin(t * 12 + k)) * 8 * spd; g.beginPath(); g.arc(Math.cos(a) * rr * 1.1, -6 + Math.sin(a) * rr, 3 + spd * 2, 0, 7); g.fill(); } }
        [0, 1, 2, 3].filter(i => S.seat[i].tm === tm).forEach(i => { const s = S.seat[i], x = s.side * 36, sw = s.on ? Math.sin(s.ph) : 0, dip = s.on ? Math.max(0, Math.sin(s.ph)) : 0;
          // T-grip paddle: shaft from hands to blade in the water
          const hx = x + s.side * 8, hy = -10, tx = x + s.side * (56 + dip * 6), ty = 2 + sw * 30;
          g.lineCap = 'round'; g.strokeStyle = '#3a2814'; g.lineWidth = 6; g.beginPath(); g.moveTo(hx - s.side * 6, hy - 6); g.lineTo(tx, ty); g.stroke(); g.strokeStyle = '#7a5630'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(hx - s.side * 6, hy - 6); g.lineTo(tx, ty); g.stroke();
          g.strokeStyle = '#222'; g.lineWidth = 4; g.beginPath(); g.moveTo(hx - s.side * 6 - 5, hy - 8); g.lineTo(hx - s.side * 6 + 5, hy - 4); g.stroke();
          const ang = Math.atan2(ty - hy, tx - hx); g.save(); g.translate(tx, ty); g.rotate(ang - Math.PI / 2);
          g.globalAlpha = 1 - dip * 0.45; g.fillStyle = '#f0b83a'; g.beginPath(); g.moveTo(-6, -4); g.lineTo(6, -4); g.quadraticCurveTo(10, 14, 0, 22); g.quadraticCurveTo(-10, 14, -6, -4); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1; g.restore();
          if (dip > 0.3) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.beginPath(); g.ellipse(tx + s.side * 4, ty + 8, 10 + dip * 6, 5 + dip * 3, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.8)'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(tx + s.side * (8 + q * 6), ty + 16 + q * 6 - dip * 6, 3.2 - q * 0.6, 0, 7); g.fill(); } }
          Char.draw(g, x, -14, 22, m.players[i].el.id, m.players[i].color, { mood: R0.crash > 0 ? 'hurt' : s.on ? 'effort' : 'happy', seed: i, look: { x: 0, y: -1 }, noFeet: true });
          // life vest straps over the torso
          g.strokeStyle = 'rgba(240,120,30,0.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 7, -24); g.lineTo(x - 5, -6); g.moveTo(x + 7, -24); g.lineTo(x + 5, -6); g.stroke(); });
        g.restore();
        // splash ring on crash
        if (R0.crash > 0) { const k = 1 - R0.crash / 0.9; g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 4; g.beginPath(); g.ellipse(R0.x, ry - 30, 40 + k * 60, 18 + k * 20, 0, 0, 7); g.stroke(); }
        g.restore();
        // who is paddling (simple side lights)
        [0, 1, 2, 3].filter(i => S.seat[i].tm === tm).forEach(i => { const s = S.seat[i], x = ox + (s.side < 0 ? 70 : 570); g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, x - 56, 650, 112, 52, 12); g.fill(); MGH.text(g, m.players[i].name, x, 670, 14, m.players[i].color, 'center', 'bold'); MGH.text(g, s.on ? '🛶 PADDLING' : 'resting', x, 692, 14, s.on ? '#7cf06a' : '#aab', 'center', 'bold'); });
        const seats = S.seat.filter(s => s.tm === tm), L = seats.some(s => s.side < 0 && s.on), Rt = seats.some(s => s.side > 0 && s.on);
        if (L !== Rt && !R0.done) MGH.text(g, L ? 'turning ▶' : '◀ turning', ox + 320, 640, 18, '#fff', 'center', 'bold');
        g.fillStyle = MG.TEAMC[tm]; MGH.rr(g, ox + 250, 50, 140, 30, 12); g.fill(); MGH.text(g, `TEAM ${MG.TEAMN[tm].toUpperCase()}`, ox + 320, 71, 16, '#fff', 'center', 'bold');
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(ox + 100, 92, 440, 8); g.fillStyle = MG.TEAMC[tm]; g.fillRect(ox + 100, 92, 440 * Math.min(1, R0.y / this.LEN), 8);
        if (R0.done) MGH.text(g, 'FINISHED!', ox + 320, 300, 48, '#ffe680', 'center', 'bold');
      });
      g.fillStyle = '#222'; g.fillRect(637, 40, 6, 680);
    };
  }

  // ---------------------------------------------------------------- Hoop Duel: skill shots (timed release), dunks and a shot clock
  const HD = def('hoopduel');
  if (HD) {
    HD.rows = [['lr', 'Dribble / defend'], ['a', 'Jump (hop a swipe · jump-steal · block)'], ['b', 'HOLD to shoot, let go in the green · in the air near the rim = DUNK · defence: swipe']];
    HD.how = 'With the ball: HOLD B and let go in the green to shoot — far = smaller green, a close defender shrinks it more. Jump (A) near the rim + B = DUNK. 8-second shot clock! Defence: B swipes, A jumps to steal or block. First to 5.';
    const SWEET = 0.78, CLOCK = 8;
    const zone = (S, j, H) => { const P = S.p[j], D = S.p[1 - j], d = Math.abs(H.x - 40 - P.x), guard = Math.abs(D.x - P.x) < 90 ? 0.035 : 0; return clamp(0.15 - d / 7000 - guard, 0.04, 0.15); };
    const own = (S, j) => { S.ball.own = j; S.clock = CLOCK; S.p.forEach(P => { P.sh = 0; }); };
    HD.update = function (m, S, dt) {
      S.msgT -= dt; if (S.ph === 'end') { if ((S.endT -= dt) <= 0) m.finish(this.score(m, S)); return; }
      if (S.pause > 0) { S.pause -= dt; S.clock = CLOCK; return; }
      const H = this.HOOP, B = S.ball, GY = this.GY;
      if (S.clock === undefined) S.clock = CLOCK;
      if (B.own >= 0) { S.clock -= dt; if (S.clock <= 0) { S.msg = 'SHOT CLOCK! turnover'; S.msgT = 1.3; Sfx.whistle ? Sfx.whistle() : Sfx.bad(); this.check(S, 1 - B.own); S.clock = CLOCK; return; } }
      (Math.random() < 0.5 ? [0, 1] : [1, 0]).forEach(j => { const P = S.p[j], i = S.d[j], a = m.axis(i), D = S.p[1 - j]; P.cd -= dt; P.stun -= dt; P.tired = Math.max(0, (P.tired || 0) - dt); P.sh = P.sh || 0;
        const slow = (P.tired > 0 ? 0.55 : 1) * (P.sh > 0 ? 0.25 : 1);
        if (P.stun <= 0) { P.x = clamp(P.x + a.x * (B.own === j ? 250 : 290) * slow * dt, 120, 1150); if (Math.abs(a.x) > 0.3) P.face = Math.sign(a.x); }
        if (P.y >= GY && m.pressed(i, 'a') && P.stun <= 0 && P.tired <= 0 && P.sh <= 0) { P.vy = -640; P.snatch = B.own === 1 - j; Sfx.tone(400, 0.05, 'triangle', 0.03); }
        P.vy += 1700 * dt; P.y = Math.min(GY, P.y + P.vy * dt);
        if (P.y >= GY) { if (P.vy > 0 && P.snatch) { P.snatch = false; P.tired = 0.7; S.msg = 'jumped for nothing!'; S.msgT = 0.8; } P.vy = 0; }
        if (P.snatch && B.own === 1 - j && P.y < GY - 10 && D.y < GY - 10 && Math.abs(D.x - P.x) < 70) { P.snatch = false; if (Math.random() < 0.8) { own(S, j); S.msg = 'JUMP STEAL!'; S.msgT = 1.1; Sfx.coin(); MGH.burst(P.x, P.y - 60, ['#ffe680', '#fff'], 14, { speed: 200 }); } else { P.tired = 0.6; S.msg = 'so close!'; S.msgT = 0.8; } }
        if (B.own === j) {
          const nearRim = Math.abs(H.x - 40 - P.x) < 150;
          if (P.y < GY - 40 && nearRim && m.pressed(i, 'b') && P.stun <= 0) { // DUNK
            const blocked = D.y < GY - 40 && Math.abs(D.x - P.x) < 80;
            B.own = -1; B.fly = { sx: P.x, sy: P.y - 90, t: 0, T: 0.32, made: !blocked, three: false, by: j, dunk: true, blockAt: blocked }; P.sh = 0; Sfx.whoosh(false);
          } else if (m.held(i, 'b') && P.stun <= 0 && !(P.y < GY - 40 && nearRim)) {
            P.sh += dt / 0.8; if (P.sh > 1.18) { P.sh = 1.18; }
          } else if (P.sh > 0) { // release = shot
            const w = zone(S, j, H), off = Math.abs(P.sh - SWEET), d = Math.abs(H.x - 40 - P.x), three = d > 420;
            const made = off <= w ? Math.random() < 0.96 : off <= w * 1.8 ? Math.random() < 0.3 : false;
            B.own = -1; B.fly = { sx: P.x, sy: P.y - 90, t: 0, T: 0.9, made, three, by: j, q: off <= w ? 'perfect' : off <= w * 1.8 ? 'close' : P.sh < SWEET ? 'short' : 'long' }; P.sh = 0; P.cd = 0.4; Sfx.whoosh(false);
          }
        } else if (m.pressed(i, 'b') && P.cd <= 0 && P.stun <= 0 && B.own === 1 - j && P.tired <= 0 && P.y >= GY && Math.abs(D.x - P.x) < 90) { P.cd = 0.5;
          if (D.y >= GY - 4 && Math.random() < (D.sh > 0 ? 0.9 : 0.75)) { own(S, j); S.msg = 'SWIPED!'; S.msgT = 1; Sfx.coin(); P.tired = 0.25; }
          else { P.tired = 0.75; S.msg = D.y < GY - 4 ? 'hopped over the swipe!' : 'missed!'; S.msgT = 0.8; } }
      });
      if (B.own >= 0) { const P = S.p[B.own]; B.x = P.x + P.face * 30; B.y = P.sh > 0 ? P.y - 70 - P.sh * 40 : P.y - 20 - Math.abs(Math.sin(m.t * 9)) * 40; if (P.sh > 0) B.x = P.x + 10; }
      else if (B.fly) { const F = B.fly; F.t += dt; const k = Math.min(1, F.t / F.T), tx = H.x - 40 + (F.made ? 0 : (F.q === 'short' ? -46 : 8)), ty = H.y - (F.made ? 0 : 6);
        B.x = F.sx + (tx - F.sx) * k; B.y = F.sy + (ty - F.sy) * k - Math.sin(k * Math.PI) * (F.dunk ? 30 : 180);
        if (F.dunk && F.blockAt) { B.fly = null; B.vx = -280; B.vy = -240; S.msg = 'DUNK BLOCKED!'; S.msgT = 1.2; Sfx.thud(); MGH.shake(5); return; }
        const D = S.p[1 - F.by]; if (!F.dunk && k < 0.4 && D.y < GY - 60 && Math.abs(D.x - B.x) < 50 && Math.abs((D.y - 90) - B.y) < 60) { B.fly = null; B.vx = (D.x < B.x ? 1 : -1) * 260; B.vy = -200; S.msg = 'BLOCKED!'; S.msgT = 1.2; Sfx.thud(); MGH.shake(4); return; }
        if (k >= 1) { if (F.made) { const v = F.dunk ? 2 : F.three ? 2 : 1; S.score[F.by] += v; S.msg = F.dunk ? 'SLAM DUNK! +2' : F.three ? 'FROM DOWNTOWN! +2' : F.q === 'perfect' ? 'SWISH! +1' : 'rolled in! +1'; S.msgT = 1.4; Sfx.coin(); if (F.dunk) MGH.shake(8); MGH.burst(H.x - 40, H.y, ['#ffe680', '#fff'], F.dunk ? 34 : 20, { speed: 220 }); if (S.score[F.by] >= 5) { S.ph = 'end'; S.endT = 2.4; return; } this.check(S, 1 - F.by); S.clock = CLOCK; }
          else { B.fly = null; B.vx = R.range(-280, -120); B.vy = -260; S.msg = F.q === 'short' ? 'too early — short!' : F.q === 'long' ? 'too late — clank!' : 'rimmed out!'; S.msgT = 0.9; Sfx.tone(180, 0.1, 'square', 0.03); } } }
      else { B.vy += 1400 * dt; B.x += B.vx * dt; B.y += B.vy * dt; if (B.y > GY - 14) { B.y = GY - 14; B.vy = -Math.abs(B.vy) * 0.6; B.vx *= 0.8; } if (B.x < 120 || B.x > 1150) B.vx *= -1;
        const near = [0, 1].filter(j => Math.abs(S.p[j].x - B.x) < 40 && Math.abs(S.p[j].y - 40 - B.y) < 80).sort((a, b) => Math.abs(S.p[a].x - B.x) - Math.abs(S.p[b].x - B.x) + R.range(-8, 8)); if (near.length) { own(S, near[0]); Sfx.click(); } }
    };
    HD.bot = function (m, S, i) {
      const v = m.vin[i], j = S.d.indexOf(i); v.a = v.b = false; v.ax = 0; if (j < 0 || S.pause > 0) return; const P = S.p[j], B = S.ball, D = S.p[1 - j], H = this.HOOP;
      const tap = k => { if (!m.prev[i][k]) v[k] = true; };
      if (B.own === j) {
        if (P.sh > 0) { if (P.sh < (P.rel || SWEET)) v.b = true; return; }
        if (P.plan === undefined) { P.plan = Math.random() < 0.3 ? 'dunk' : 'shot'; P.goalX = P.plan === 'dunk' ? H.x - 120 : R.range(620, 980); }
        if (P.plan === 'dunk') { v.ax = Math.sign(P.goalX - P.x); if (Math.abs(H.x - 40 - P.x) < 220 && P.y >= this.GY) tap('a'); if (P.y < this.GY - 60 && Math.abs(H.x - 40 - P.x) < 150) { tap('b'); P.plan = undefined; } if (S.clock < 2) P.plan = 'shot'; return; }
        if (Math.abs(D.x - P.x) < 110 && P.y >= this.GY && (P.dodgeT || 0) <= 0) { P.dodgeT = 1.2; if (Math.random() < 0.5) tap('a'); }
        P.dodgeT = (P.dodgeT || 0) - 1 / 60;
        if (Math.abs(P.x - P.goalX) > 20 && S.clock > 2.5) v.ax = Math.sign(P.goalX - P.x);
        else if (P.y >= this.GY) { v.b = true; P.rel = SWEET + R.range(-0.12, 0.12); P.plan = undefined; }
        return; }
      P.plan = undefined;
      if (B.fly && B.fly.by !== j && B.fly.t < 0.25 && Math.abs(P.x - B.x) < 90 && Math.random() < 0.25) { tap('a'); return; }
      if (B.own < 0 && !B.fly) { v.ax = Math.sign(B.x - P.x); return; }
      if (B.own === 1 - j) { const gx = D.x + 60; v.ax = Math.abs(gx - P.x) > 14 ? Math.sign(gx - P.x) : 0;
        if (Math.abs(D.x - P.x) < 85 && (P.tired || 0) <= 0 && P.y >= this.GY && Math.random() < (D.sh > 0 ? 0.12 : 0.05)) { if (D.y < this.GY - 20 || Math.random() < 0.4) tap('a'); else tap('b'); } }
    };
    const draw0 = HD.draw;
    HD.draw = function (m, S, g) {
      draw0.call(this, m, S, g);
      const H = this.HOOP;
      S.p.forEach((P, j) => { if (!(P.sh > 0)) return; const x = P.x - 58, y = P.y - 150, h = 110, w = zone(S, j, H);
        g.fillStyle = 'rgba(0,0,0,0.6)'; MGH.rr(g, x - 10, y - 6, 20, h + 12, 8); g.fill();
        g.fillStyle = '#3a4a5a'; g.fillRect(x - 6, y, 12, h);
        g.fillStyle = '#5ae06a'; g.fillRect(x - 6, y + h - (SWEET + w) * h / 1.18, 12, 2 * w * h / 1.18);
        g.fillStyle = 'rgba(255,220,80,0.6)'; g.fillRect(x - 6, y + h - (SWEET + w * 1.8) * h / 1.18, 12, (w * 0.8) * h / 1.18); g.fillRect(x - 6, y + h - (SWEET - w) * h / 1.18, 12, (w * 0.8) * h / 1.18);
        const my = y + h - P.sh * h / 1.18; g.fillStyle = '#fff'; g.fillRect(x - 10, my - 2, 20, 4); });
      if (S.ph !== 'end' && S.ball.own >= 0) { const c = Math.max(0, S.clock || 0); g.fillStyle = c < 3 ? '#e8323e' : 'rgba(0,0,0,0.6)'; MGH.rr(g, 600, 56, 80, 46, 10); g.fill(); MGH.text(g, c.toFixed(c < 3 ? 1 : 0), 640, 90, 26, '#fff', 'center', 'bold'); }
    };
  }
})();
