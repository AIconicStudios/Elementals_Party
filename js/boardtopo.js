'use strict';
// Every board gets its OWN road network (only the four Holds are the same everywhere):
//   🛣️ Crossing — a square with inner shortcuts (the classic).
//   🏴‍☠️ Pirate   — four island rings joined by rope bridges.
//   🌋 Volcano  — a tight crater road with two long ridge trails OUTSIDE it.
//   🕰️ Clock    — four spokes run into the Clock Hub; from the hub you pick ANY of four exits.
//   🎪 Fun House — four ride paths joined in the middle by a carousel ring: switch rides at every junction.
//   🌿 Jungle   — four long vines criss-cross the jungle and tangle; swing from one vine onto the next.
// Fun House, Clock and Jungle have no guardians or locked gates at all — their own mechanics take over.
(() => {
  const CX = 1400, CY = 825, TAU = Math.PI * 2, A0 = -Math.PI * 3 / 4, loopA = i => A0 + i * TAU / 40;
  const E = (a, rx, ry, k = 1) => ({ x: CX + Math.cos(a) * rx * k, y: CY + Math.sin(a) * ry * k });
  const S = id => BD.spaces[id], place = (id, p) => { S(id).x = p.x; S(id).y = p.y; };
  const ORIG = BD.BRANCHES.map(B => ({ a: B.a, b: B.b }));
  const reset = () => { BD.spaces.forEach(s => { delete s.fork; s.junction = false; delete s.backTo; delete s.pathLabel; delete s.hour; delete s.noRoad; }); BD.BRANCHES.forEach((B, k) => { B.a = ORIG[k].a; B.b = ORIG[k].b; S(B.a).fork = k; }); };
  const start0 = Board.start;
  // spread every board out so it breathes (Pirate's islands are already spaced), then fit the camera to it
  const SPREAD = { crossing: 1.14, volcano: 1.16, clock: 1.14, carnival: 1.16, jungle: 1.16, pirate: 1 };
  BD.SPREAD = 1;
  const spread = G => {
    const key = (G && G.map) || 'crossing', f = SPREAD[key] || 1; BD.SPREAD = f;
    if (f !== 1) { BD.spaces.forEach(s => { s.x = CX + (s.x - CX) * f; s.y = CY + (s.y - CY) * f; }); BD.HOLDS.forEach(h => { h.x = CX + (h.x - CX) * (f * 0.96); h.y = CY + (h.y - CY) * (f * 0.96); });
      BD.BRANCHES.forEach(B => { if (B.ctrl) { B.ctrl.x = CX + (B.ctrl.x - CX) * f; B.ctrl.y = CY + (B.ctrl.y - CY) * f; } });
      const M = G && G.map && BD.MAPS[G.map]; if (M && M.props) { M._props0 = M._props0 || M.props.map(a => a.slice()); M.props = M._props0.map(([e, l, x, y]) => [e, l, CX + (x - CX) * f, CY + (y - CY) * f]); } }
    else { const M = G && G.map && BD.MAPS[G.map]; if (M && M._props0) M.props = M._props0.map(a => a.slice()); }
    const pts = BD.spaces.filter(s => !s.hidden).concat(BD.HOLDS); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    pts.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    x0 = Math.min(x0 - 180, 0); x1 = Math.max(x1 + 180, BD.W); y0 = Math.min(y0 - 200, 0); y1 = Math.max(y1 + 160, BD.H);
    const hx = Math.max(CX - x0, x1 - CX), hy = Math.max(CY - y0, y1 - CY); BD.BX = { x0: CX - hx, x1: CX + hx, y0: CY - hy, y1: CY + hy };
    BD.ZFAR = Math.min(0.4, 1280 / (hx * 2), 720 / (hy * 2));
    BoardArt._props = null;
  };
  Board.start = function (players, opts = {}) { reset(); const r = start0.call(this, players, opts); spread(this.game); if (this.game) { this.tok.forEach((T, i) => Board.snap(i)); Board.cam.z = BD.ZFAR; this.camZ = BD.ZFAR; } return r; };

  // no guardians on these boards
  if (BD.STRUCT) {
    BD.STRUCT.carnival.kinds = []; BD.STRUCT.carnival.desc = '4 ride paths meet a carousel RING in the middle — at each junction switch to the next ride or ride on out · no guardians, no locked gates.';
    BD.STRUCT.clock.desc = 'Four spokes run INTO the Clock Hub at the centre — from the hub pick any of the 4 exits · no guardians · the star follows the clock hand.';
    BD.STRUCT.volcano.desc = 'A tight crater road with 2 long ridge trails running OUTSIDE it (by Dino Nest & Hot Springs) · 1 guardian · just 2 banks.';
  }

  const TOPO = {
    volcano() {
      const rx = 900, ry = 470, wav = a => 1 + 0.06 * Math.sin(8 * (a - A0));
      for (let i = 0; i < 40; i++) { const a = loopA(i); place(i, E(a, rx, ry, wav(a))); }
      BD.BRANCHES.forEach((B, k) => { const a1 = loopA(k * 10 + 2), a2 = loopA(k * 10 + 8); B.ids.forEach((id, q) => { const f = (q + 1) / 6, bul = 1 + (k % 2 ? 0.34 : 0.45) * Math.sin(Math.PI * f); place(id, E(a1 + (a2 - a1) * f + (q % 2 ? 0.035 : -0.035), rx, ry, bul)); }); });
      BD.HOLDS.forEach((h, k) => { const p = E(loopA(k * 10), rx + 340, ry + 290); h.x = p.x; h.y = p.y; });
    },
    clock() {
      const rx = 1080, ry = 640, H = BD.BRANCHES[0].ids[2];
      BD.BRANCHES.forEach((B, k) => {
        const ai = loopA(k * 10 + 2), ao = loopA(k * 10 + 8);
        place(B.ids[0], E(ai + 0.03, rx, ry, 0.7)); place(B.ids[1], E(ai + 0.12, rx, ry, 0.46));
        place(B.ids[3], E(ao - 0.12, rx, ry, 0.46)); place(B.ids[4], E(ao - 0.03, rx, ry, 0.7));
        S(B.ids[0]).nx = [B.ids[1]]; S(B.ids[1]).nx = [H]; S(B.ids[3]).nx = [B.ids[4]]; S(B.ids[4]).nx = [B.b];
        if (k) { S(B.ids[2]).hidden = true; S(B.ids[2]).nx = [B.ids[3]]; }
      });
      place(H, { x: CX, y: CY - 20 }); S(H).nx = BD.BRANCHES.map(B => B.ids[3]); S(H).junction = true; S(H).type = 'gear';
    },
    carnival() {
      BD.BRANCHES.forEach((B, k) => { const n = BD.BRANCHES[(k + 1) % 4]; if (B.off || n.off) return; S(B.ids[2]).nx = [B.ids[3], n.ids[2]]; S(B.ids[2]).junction = true; });
    },
    jungle() {
      BD.BRANCHES.forEach((B, k) => {
        const a = k * 10 + 3, b = (k * 10 + 14) % 40;
        delete S(B.a).fork; S(B.a).nx = [(B.a + 1) % 40];
        B.a = a; B.b = b; S(a).fork = k; S(a).nx = [(a + 1) % 40, B.ids[0]];
        const P = S(a), Q = S(b), C = { x: CX + ((P.x + Q.x) / 2 - CX) * 0.5, y: CY + ((P.y + Q.y) / 2 - CY) * 0.5 };
        B.ids.forEach((id, q) => { const f = (q + 1) / 6, u = 1 - f; place(id, { x: u * u * P.x + 2 * u * f * C.x + f * f * Q.x + Math.sin(q * 2.1 + k) * 22, y: u * u * P.y + 2 * u * f * C.y + f * f * Q.y + Math.cos(q * 1.7 + k) * 22 }); S(id).nx = [q < 4 ? B.ids[q + 1] : b]; });
        B.ctrl = C;
      });
      // the vines tangle: near its end each vine lets you swing onto the next one
      BD.BRANCHES.forEach((B, k) => { const n = BD.BRANCHES[(k + 1) % 4]; S(B.ids[3]).nx = [B.ids[4], n.ids[1]]; S(B.ids[3]).junction = true; });
    },
  };
  for (const k of Object.keys(TOPO)) {
    const M = BD.MAPS[k]; if (!M) continue; const su0 = M.setup;
    M.setup = function (G) {
      su0.call(this, G); TOPO[k](G);
      if (k === 'jungle' || k === 'clock' || k === 'carnival') G.guard = [null, null, null, null];
      BoardArt._props = null;
    };
  }

  // ---------------------------------------------------------------- picking a way at a junction (not a main-road fork)
  const leadsTo = n => { let c = n, k = 0; while (S(c).i >= 40 && k++ < 10) c = S(c).nx[0]; return c; };
  const pp0 = BoardGame.prototype.pickPath;
  BoardGame.prototype.pickPath = async function (i, pos, steps) {
    const sp = S(pos); if (sp.i < 40 && sp.fork !== undefined) return pp0.call(this, i, pos, steps);
    const target = this.starBank * 10 + 5;
    const opts = sp.nx.map(n => { const s = S(n), L = s.branch !== undefined ? BD.BRANCHES[s.branch] : null, end = leadsTo(n), area = Board.area ? Board.area(Math.floor(end / 10)) : 'the main road';
      return { label: s.pathLabel || `${L ? L.icon + ' ' + L.name : '🛣️ Main road'} → ${area}`, value: n, desc: `${BD.dist(n, target) + 1} spaces to the ⭐ from here.` }; });
    const bot = () => { if (Math.random() < 0.3) return R.pick(sp.nx); return sp.nx.slice().sort((a, b) => BD.dist(a, target) - BD.dist(b, target))[0]; };
    return Board.forkPick(i, pos, opts, bot, steps);
  };

  // ---------------------------------------------------------------- junction markers on the board
  const da0 = Board.drawAreas;
  Board.drawAreas = function (g, G, t) {
    if (da0) da0.call(this, g, G, t);
    BD.spaces.forEach(s => { if (!s.junction || s.hidden) return; g.save(); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.setLineDash([10, 8]); g.lineDashOffset = -t * 30; g.lineWidth = 5; g.beginPath(); g.arc(s.x, s.y, 74, 0, 7); g.stroke(); g.setLineDash([]);
      g.font = '900 18px Arial'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(40,20,60,0.85)'; g.lineWidth = 5; if (G && G.map === 'clock') { g.restore(); return; } const lab = 'JUNCTION'; g.strokeText(lab, s.x, s.y + 100); g.fillText(lab, s.x, s.y + 100); g.restore(); });
  };

  // guide: jungle's tangle
  const gp0 = Board.guidePages;
  Board.guidePages = G => { const P = gp0(G); if (G && G.map === 'jungle') P.splice(1, 0, ['🧭', 'Tangled vines', 'Four long vines criss-cross the jungle — each one skips most of a side. Near its end every vine has a JUNCTION: swing onto the next vine to go even further. No guardians or locked gates here.']); return P; };
})();
