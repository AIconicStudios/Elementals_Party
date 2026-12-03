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
    jungle: [['🐘', 'Elephant Grove'], ['🦜', 'Parrot Falls'], ['🐍', 'Snake Ruins'], ['🐆', 'Jaguar Rock']],
  };
  const PATHS = {
    carnival: [['🎢', 'Coaster Dip'], ['🫖', 'Teacup Loop'], ['👻', 'Ghost Train'], ['🚗', 'Bumper Lane']],
    volcano: [['🪨', 'Ash Switchback'], ['🌋', 'Magma Switchback'], ['🔥', 'Ember Switchback'], ['💨', 'Smoke Switchback']],
    pirate: [['☠️', 'Skull Trail'], ['⚓', 'Anchor Trail'], ['🦀', 'Crab Trail'], ['🗿', 'Tiki Trail']],
    clock: [['🔔', 'Bell Stair'], ['⭐', 'Star Stair'], ['🦉', 'Owl Stair'], ['🌙', 'Moon Stair']],
    jungle: [['🛶', 'Croc River'], ['🦜', 'Parrot Creek'], ['🐍', 'Serpent Stream'], ['🐆', 'Jaguar Brook']],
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
  let spotCache = null;
  const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)); return Math.hypot(px - ax - dx * u, py - ay - dy * u); };
  function signSpot(G, k, text) {
    const key = G.map + ':' + (BD.SPREAD || 1) + ':' + BD.spaces[5].x.toFixed(0);
    if (!spotCache || spotCache.key !== key) { spotCache = { key, pts: [] };
      const vis = BD.spaces.filter(s => !s.hidden), segs = []; vis.forEach(s => (s.nx || []).forEach(n => { const q = BD.spaces[n]; if (q && !q.hidden && !s.noRoad) segs.push([s.x, s.y, q.x, q.y]); }));
      for (let j = 0; j < 4; j++) { const A = AREAS[G.map][j], w = Math.max(230, (`${A[0]} ${A[1]}`).length * 24 + 80) * 1.5 / 1.3, h = 150; // sign board + posts, centred on (x, y - 40)
        const base = anchor(G, j), B = BD.BX || { x0: 0, x1: BD.W, y0: 0, y1: BD.H }, bw = B.x1 - B.x0, bh = B.y1 - B.y0, bad = (x, y) => { const cy = y - 30; if (spotCache.pts.some(p => Math.abs(p.x - x) < w && Math.abs(p.y - y) < h + 20)) return 1e9; let pen = 0;
          if (x - w / 2 < B.x0 + bw * 0.04 || x + w / 2 > B.x1 - bw * 0.04 || cy - h / 2 < B.y0 + bh * 0.1 || cy + h / 2 > B.y1 - bh * 0.06) pen += 5000; // stay on screen
          if ((x < B.x0 + bw * 0.16 || x > B.x1 - bw * 0.16) && (cy < B.y0 + bh * 0.2 || cy > B.y1 - bh * 0.2)) pen += 5000; // not under the corner player cards
          for (const s of vis) { const dx = Math.max(0, Math.abs(s.x - x) - w / 2), dy = Math.max(0, Math.abs(s.y - cy) - h / 2); if (Math.hypot(dx, dy) < 70) pen += 1000; }
          for (const hd of BD.HOLDS) { const dx = Math.max(0, Math.abs(hd.x - x) - w / 2), dy = Math.max(0, Math.abs(hd.y - cy) - h / 2); if (Math.hypot(dx, dy) < 150) pen += 1500; }
          for (const sg of segs) for (const ox of [-w / 2, 0, w / 2]) for (const oy of [-h / 2, 0, h / 2]) if (segD(x + ox, cy + oy, ...sg) < 34) pen += 300;
          return pen; };
        let best = base, bp = bad(base.x, base.y);
        for (let rr = 40; rr < 700 && bp > 0; rr += 40) for (let a = 0; a < 16; a++) { const x = base.x + Math.cos(a / 16 * Math.PI * 2) * rr, y = base.y + Math.sin(a / 16 * Math.PI * 2) * rr * 0.8, p2 = bad(x, y) + rr * 0.3; if (p2 < bp) { bp = p2; best = { x, y }; } }
        spotCache.pts[j] = best; } }
    return spotCache.pts[k];
  }
  const pill = (g, x, y, text, fill, ink, size = 34) => { g.save(); g.font = `900 ${size}px "Arial Black", Arial, sans-serif`; const w = g.measureText(text).width + size * 1.1, h = size * 1.6;
    g.fillStyle = 'rgba(0,0,0,0.25)'; Shell.rr(g, x - w / 2 + 4, y - h / 2 + 6, w, h, h / 2); g.fill(); g.fillStyle = fill; Shell.rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.strokeStyle = ink; g.lineWidth = 5; Shell.rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.stroke();
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 2); g.restore(); };
  // targeted spaces get a pulsing red ring each — nothing else, so it is obvious which spaces are in danger
  Board.markSpaces = function (g, ids, t, col = '#e8304a') { const p = 0.5 + 0.5 * Math.sin(t * 5); g.save(); for (const id of ids) { const s = BD.spaces[id]; if (!s || s.hidden) continue; g.strokeStyle = col; g.globalAlpha = 0.7 + 0.3 * p; g.lineWidth = 9; g.beginPath(); g.arc(s.x, s.y, 66 + p * 6, 0, 7); g.stroke(); g.lineWidth = 4; g.globalAlpha = 0.35 + 0.25 * p; g.beginPath(); g.arc(s.x, s.y, 82 + p * 10, 0, 7); g.stroke(); } g.restore(); };
  const sideIds = k => BD.spaces.filter(s => !s.hidden && s.i < 40 && Math.floor(s.i / 10) === k && s.type !== 'gate').map(s => s.i);
  function target(g, G, k, t, col) { Board.markSpaces(g, sideIds(k), t, col); }
  Board.drawAreas = function (g, G, t) {
    const A = AREAS[G.map]; if (!A) return;
    const SC = ['#d8501a', '#3a7ad8', '#2a9a5a', '#a04ad8'];
    for (let k = 0; k < 4; k++) { const a = signSpot(G, k, `${A[k][0]} ${A[k][1]}`); if (window.PropArt) PropArt.sign(g, a.x, a.y, `${A[k][0]} ${A[k][1]}`, SC[k], 1.5, t); else pill(g, a.x, a.y, `${A[k][0]} ${A[k][1]}`, '#ffffff', '#1e2a6e', 44); }
    if (G.pirate) target(g, G, G.pirate.aim, t, '#e8304a');
    if (G.volc && G.volc.targets && G.volc.heat >= 1) Board.markSpaces(g, G.volc.targets, t, G.volc.heat >= 2 ? '#e8304a' : 'rgba(255,120,40,0.8)');
    if (G.clock) { const a = signSpot(G, G.clock.side); pill(g, a.x, a.y - 150, G.clock.flip ? '🔔 MIDNIGHT: BLUE COSTS' : '🕰️ TRIPLE PAY HERE', G.clock.flip ? '#ff5a8a' : '#d8a020', '#ffffff', 26); }
  };
})();
