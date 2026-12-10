'use strict';
// Board clarity pass:
//  • Spaces show what they REALLY do right now: the Midnight Chime flips blue/red, the clock hand's side pays ×3,
//    a full moon doubles, the Final Frenzy doubles — the space itself shows "+9", "−6" and so on.
//  • Inner lanes are labelled with their name (and guardian), and little arrows on every road show the way to go.
//  • A "Coming up" ticker under the round bar, plus a short announcement at the start of each round, explain what
//    will happen before it happens: golden hour / night, cannon shots, eruptions, tides, comets, the chime…
(() => {
  // ---------------------------------------------------------------- what a blue/red space is worth right now
  Board.spaceLook = function (s) {
    const G = Board.game; if (!G || (s.type !== 'blue' && s.type !== 'red')) return null;
    let ty = s.type; const C = G.clock;
    if (C && C.flip) ty = ty === 'blue' ? 'red' : 'blue';
    let n = G.frenzy ? 6 : 3;
    if (G.map === 'star' && G.moon === 2) n *= 2;
    if (C && ty === 'blue' && s.type === 'blue' && s.i < 40 && Math.floor(s.i / 10) === C.side && !C.flip) n *= 3;
    return { ty, txt: (ty === 'blue' ? '+' : '−') + n, boosted: n > 3 || ty !== s.type };
  };

  // ---------------------------------------------------------------- forecasts
  const TODTXT = { day: '☀️ Day returns next round', golden: '🌇 Golden hour next round — the star is cheaper, thieves rob harder', night: '🌙 Night next round — raids pay most, the star costs more' };
  Board.forecast = function (G) {
    if (!G) return [];
    const out = [], A = k => Board.area ? Board.area(k) : ['North', 'East', 'South', 'West'][k];
    const now = BD.todOf(Math.max(1, G.round), G.rounds), nxt = BD.todOf(G.round + 1, G.rounds);
    if (G.round < G.rounds && nxt !== now) out.push(TODTXT[nxt]);
    if (G.round + 1 === G.rounds - 4 && G.rounds > 5) out.push('🔥 Final Frenzy starts next round — blue and red count double');
    if (G.pirate) { out.push(`💥 At round end the cannon fires at ${A(G.pirate.aim)}`); if (G.round % 3 === 2) out.push('🌊 High tide at round end — island trails flood for a round'); }
    if (G.volc) { const V = G.volc; if (V.heat >= 2) out.push(`🌋 ERUPTION at round end — lava pours over ${A(V.next)}`); else if (V.heat >= 1) out.push(`🌋 Volcano rumbling (${V.heat}/3) — lava will flow over ${A(V.next)}`); }
    if (G.clock) { out.push(`🕰️ At round end the hand moves to ${A((G.clock.side + 1) % 4)} (blue pays ×3 there)`); if ((G.round + 1) % 4 === 0) out.push('🔔 Midnight Chime at round end — blue and red swap for a round'); }
    if (G.carousel) out.push('🎡 At round end the carousel turns — anyone on a ride moves to the next ride');
    if (G.sky) { out.push('🌌 At round end the star-bridges swing round one notch'); if ((G.round + 1) % 3 === 0 && G.sky.cometNext !== undefined) out.push(`☄️ A comet strikes ${A(G.sky.cometNext)} at round end — stand there to ride it`); const mn = (G.moon + 1) % 4; if (mn === 2) out.push('🌕 Full moon next round — blue and red count double'); if (mn === 0) out.push('🌑 New moon next round — event spaces go dark'); }
    if (G.ankar && G.ankar.out) out.push(`👁️ The Ankar prowls 1–5 spaces at round end${G.ankar.anger >= 1 ? ' — it is RED and will swallow a carried star' : ''}`);
    return out;
  };
  // a short "this round" announcement before each round's turns
  const P2 = BoardGame.prototype, rs0 = P2.roundStart;
  P2.roundStart = async function () {
    await rs0.call(this);
    if (Settings.test || !this.players.some(p => p.human)) return;
    const f = Board.forecast(this); if (!f.length) return;
    Board.ui.forecastPop = { lines: f.slice(0, 4), t: 0 };
    await Board.banner('📣 Coming up this round', f.slice(0, 2).join('   ·   '), 2600, false, { all: true });
    Board.ui.forecastPop = null;
  };

  // ---------------------------------------------------------------- lane labels, road arrows, ticker
  const pill = (g, x, y, text, fill, ink, size) => { g.save(); g.font = `900 ${size}px "Arial Black", Arial, sans-serif`; const w = g.measureText(text).width + size * 1.1, h = size * 1.6;
    g.fillStyle = fill; Shell.rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.strokeStyle = ink; g.lineWidth = 4; Shell.rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.stroke(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 2); g.restore(); };
  const da0 = Board.drawAreas;
  Board.drawAreas = function (g, G, t) {
    // arrows along every road, pointing the way you walk
    g.save(); g.fillStyle = 'rgba(255,255,255,0.85)'; g.strokeStyle = 'rgba(20,20,60,0.5)'; g.lineWidth = 2;
    BD.spaces.forEach(s => { if (s.hidden || s.bridge) return; s.nx.forEach(n => { const b = BD.spaces[n]; if (!b || b.hidden) return; const d = Math.hypot(b.x - s.x, b.y - s.y); if (d < 120) return;
      const a = Math.atan2(b.y - s.y, b.x - s.x), mx = (s.x + b.x) / 2, my = (s.y + b.y) / 2; g.save(); g.translate(mx, my); g.rotate(a); g.beginPath(); g.moveTo(-9, -11); g.lineTo(9, 0); g.lineTo(-9, 11); g.lineTo(-4, 0); g.closePath(); g.fill(); g.stroke(); g.restore(); }); });
    g.restore();
    // inner lane name tags (with the guardian who stands there)
    BD.BRANCHES.forEach((B, f) => { if (B.off) return; const m2 = BD.spaces[B.ids[2]], s = BD.spaces[m2.hidden || m2.junction ? B.ids[1] : B.ids[2]], dx = s.x - 1400, dy = s.y - 825, l = Math.hypot(dx, dy) || 1, kind = G.guard && G.guard[f], Gd = kind && BD.GUARDS[kind];
      const x = s.x - dy / l * 120, y = s.y + dx / l * 60 - 70; pill(g, x, y, `${B.icon} ${B.name}${Gd ? ' · ' + Gd.icon : ''}`, 'rgba(255,240,250,0.95)', '#8a1a4a', 26); });
    if (da0) da0.call(this, g, G, t);
  };
  // the ticker under the round bar (screen space, drawn after the board)
  const draw0 = Board.draw;
  Board.draw = function (g, dt) {
    draw0.call(this, g, dt);
    const G = this.game; if (!G || this.help || this.mapView || this.paused || Shell.screen !== 'board') return;
    const f = Board.forecast(G); if (!f.length) return;
    const k = Math.floor((this.t || 0) / 4) % f.length, txt = 'Coming up · ' + f[k];
    g.save(); g.font = 'bold 15px Georgia'; const w = Math.min(760, g.measureText(txt).width + 40);
    g.fillStyle = 'rgba(20,14,50,0.82)'; Shell.rr(g, 640 - w / 2, 96, w, 30, 15); g.fill(); g.strokeStyle = 'rgba(255,230,128,0.7)'; g.lineWidth = 2; Shell.rr(g, 640 - w / 2, 96, w, 30, 15); g.stroke();
    g.fillStyle = '#ffe680'; g.textAlign = 'center'; g.fillText(txt.length > 92 ? txt.slice(0, 90) + '…' : txt, 640, 116);
    if (f.length > 1) { for (let q = 0; q < f.length; q++) { g.fillStyle = q === k ? '#ffe680' : 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(640 - (f.length - 1) * 6 + q * 12, 134, 3, 0, 7); g.fill(); } }
    g.restore();
  };
})();
