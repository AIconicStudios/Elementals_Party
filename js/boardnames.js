'use strict';
// Clear names and clear targets on the Party Print boards.
//  • Every board names its own four areas (no more north/east/south/west on diagonal boards, and no leftover
//    "North Bank / Pinecone Path" names from the original board). Signs on the board show each area's name.
//  • Anything that is about to hit an area is marked in advance: the pirate cannon's crosshair, where the lava
//    will flow, where the comet will strike, and which side the clock hand is paying.
(() => {
  const AREAS = {
    carnival: [['🎪', 'Big Top'], ['🍿', 'Snack Alley'], ['🤡', 'Clown Town'], ['🎡', 'Ferris Wheel']],
    volcano: [['🦖', 'Dino Nest'], ['💎', 'Crystal Cave'], ['♨️', 'Hot Springs'], ['🔥', 'Fire Pit']],
    pirate: [['☠️', 'Skull Isle'], ['⚓', 'Anchor Bay'], ['🦀', 'Crab Cove'], ['🗿', 'Tiki Isle']],
    clock: [['🔔', 'Bell Tower'], ['⭐', 'Star Gate'], ['🦉', 'Owl Roost'], ['🌙', 'Moon Gate']],
    star: [['🪐', 'Ringed Moon'], ['🌌', 'Nebula Deep'], ['🛰️', 'Old Satellite'], ['☄️', 'Comet Tail']],
  };
  const PATHS = {
    carnival: [['🎢', 'Coaster Dip'], ['🫖', 'Teacup Loop'], ['👻', 'Ghost Train'], ['🚗', 'Bumper Lane']],
    volcano: [['🪨', 'Ash Switchback'], ['🌋', 'Magma Switchback'], ['🔥', 'Ember Switchback'], ['💨', 'Smoke Switchback']],
    pirate: [['☠️', 'Skull Trail'], ['⚓', 'Anchor Trail'], ['🦀', 'Crab Trail'], ['🗿', 'Tiki Trail']],
    clock: [['🔔', 'Bell Stair'], ['⭐', 'Star Stair'], ['🦉', 'Owl Stair'], ['🌙', 'Moon Stair']],
    star: [['🪐', 'Moon Spoke'], ['🌌', 'Nebula Spoke'], ['🛰️', 'Satellite Spoke'], ['☄️', 'Comet Spoke']],
  };
  const CLASSIC = { banks: BD.BANK_NAMES.slice(), paths: BD.BRANCHES.map(B => [B.icon, B.name]) };
  // the name of area k on the current board, e.g. "☠️ Skull Isle"
  Board.area = k => { const G = Board.game, A = G && G.map && AREAS[G.map]; return A ? `${A[k][0]} ${A[k][1]}` : CLASSIC.banks[k]; };
  BD.AREAS = AREAS;
  function apply(G) {
    const A = G && G.map && AREAS[G.map], Pn = G && G.map && PATHS[G.map];
    BD.BANK_NAMES = A ? A.map(a => `${a[1]} bank`) : CLASSIC.banks.slice();
    BD.AREA_SHORT = A ? A.map(a => `${a[0]} ${a[1]}`) : null;
    BD.BRANCHES.forEach((B, k) => { const n = Pn ? Pn[k] : CLASSIC.paths[k]; B.icon = n[0]; B.name = n[1]; });
    if (A && BD.MAPS[G.map]) BD.MAPS[G.map].props = []; // the area signs replace the old landmark stickers
  }
  const start0 = Board.start;
  Board.start = function (players, opts = {}) { const r = start0.call(this, players, opts); apply(this.game); return r; };

  // where an area's sign sits: next to the middle of that side, pushed outward
  const anchor = (G, k) => { const s = BD.spaces[k * 10 + (G.map === 'star' ? 7 : 5)], dx = s.x - 1400, dy = s.y - 825, l = Math.hypot(dx, dy) || 1, out = G.map === 'pirate' ? 120 : 150; return { x: Math.max(330, Math.min(2470, s.x + dx / l * out)), y: Math.max(300, Math.min(1430, s.y + dy / l * out)), sx: s.x, sy: s.y }; };
  const pill = (g, x, y, text, fill, ink, size = 34) => { g.save(); g.font = `900 ${size}px "Arial Black", Arial, sans-serif`; const w = g.measureText(text).width + size * 1.1, h = size * 1.6;
    g.fillStyle = 'rgba(0,0,0,0.25)'; Shell.rr(g, x - w / 2 + 4, y - h / 2 + 6, w, h, h / 2); g.fill(); g.fillStyle = fill; Shell.rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.strokeStyle = ink; g.lineWidth = 5; Shell.rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.stroke();
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 2); g.restore(); };
  function target(g, G, k, t, col, label, from) {
    const a = anchor(G, k), p = 0.5 + 0.5 * Math.sin(t * 5);
    g.save();
    if (from) { g.strokeStyle = col; g.lineWidth = 8; g.setLineDash([26, 20]); g.lineDashOffset = -t * 90; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(from.x, from.y); g.quadraticCurveTo((from.x + a.sx) / 2, Math.min(from.y, a.sy) - 220, a.sx, a.sy); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    // crosshair over the side
    g.strokeStyle = col; g.lineWidth = 10; g.globalAlpha = 0.65 + 0.35 * p; const R0 = 150 + p * 14;
    g.beginPath(); g.arc(a.sx, a.sy, R0, 0, 7); g.stroke(); g.beginPath(); g.arc(a.sx, a.sy, R0 * 0.55, 0, 7); g.stroke();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(a.sx + dx * R0 * 0.7, a.sy + dy * R0 * 0.7); g.lineTo(a.sx + dx * (R0 + 40), a.sy + dy * (R0 + 40)); g.stroke(); }
    g.globalAlpha = 1; g.restore();
    pill(g, a.sx, Math.max(210, a.sy - R0 - 70), label, col, '#ffffff', 34);
  }
  Board.drawAreas = function (g, G, t) {
    const A = AREAS[G.map]; if (!A) return;
    for (let k = 0; k < 4; k++) { const a = anchor(G, k); pill(g, a.x, a.y, `${A[k][0]} ${A[k][1]}`, '#ffffff', '#1e2a6e', 44); }
    if (G.pirate) target(g, G, G.pirate.aim, t, '#e8304a', '🎯 CANNON AIMED HERE', { x: 1490, y: 760 });
    if (G.volc) { const V = G.volc; if (V.lava) { const a = anchor(G, V.lava.side); pill(g, a.x, a.y - 84, `🔥 LAVA — ${Math.max(1, V.lava.until - G.round)} more round${V.lava.until - G.round > 1 ? 's' : ''}`, '#ff6a1a', '#ffffff', 26); }
      if (V.next !== undefined && V.heat >= 1) target(g, G, V.next, t, V.heat >= 2 ? '#ff3a1a' : '#ff9a3a', V.heat >= 2 ? '🌋 ERUPTS HERE NEXT ROUND' : `🌋 LAVA WILL FLOW HERE (${V.heat}/3)`, { x: 1400, y: 760 }); }
    if (G.clock) { const a = anchor(G, G.clock.side); pill(g, a.x, a.y - 84, G.clock.flip ? '🔔 MIDNIGHT: BLUE COSTS' : '🕰️ TRIPLE PAY HERE', G.clock.flip ? '#ff5a8a' : '#d8a020', '#ffffff', 26); }
    if (G.sky && G.sky.cometNext !== undefined && (G.round + 1) % 3 === 0) target(g, G, G.sky.cometNext, t, '#5ac8ff', '☄️ COMET STRIKES HERE THIS ROUND', null);
  };
})();
