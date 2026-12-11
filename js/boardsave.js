'use strict';
// =====================================================================================================
// BOARD SAVES: every board game (The Crossing maps, Ludo, Snakes & Ladders, Life Lane) saves itself at the start of
// every turn (and before the end-of-round minigame). Quit any time and pick up again from the Board menu — like Challenge.
// One save slot; it's cleared when the game ends, and replaced once a new board game gets going.
const BSave = {
  KEY: 'ff_boardsave', pending: null, opts: null, force: false,
  get() { try { const v = JSON.parse(localStorage.getItem(this.KEY) || 'null'); return v && v.v === 1 ? v : null; } catch (e) { return null; } },
  put(d) { if (Settings.test && !this.force) return; try { localStorage.setItem(this.KEY, JSON.stringify(d)); } catch (e) { console.warn('board save failed', e); } },
  clear() { if (Settings.test && !this.force) return; try { localStorage.removeItem(this.KEY); } catch (e) { /* */ } },
  copy(o) { return JSON.parse(JSON.stringify(o, (k, v) => (k === 'el' || v instanceof Set || v instanceof Map || typeof v === 'function' ? undefined : v))); },
  base(kind, round, k, label) { return { v: 1, kind, when: Date.now(), opts: this.opts || {}, chars: Shell.seats.map(s => s.char), round, k, label }; },
  mapName(o) { const m = o && o.map, M = m && BD.MAPS && BD.MAPS[m]; return M ? `${M.icon} ${M.name}` : '🎲 The Crossing'; },
  // ---------------------------------------------------------------- checkpoints
  cpCrossing(G, k) {
    if (G.aborted || G.result) return;
    const d = this.base('crossing', G.round, k, `${this.mapName(this.opts)} · round ${G.round} of ${G.rounds}`);
    d.G = this.copy(G); d.spaces = this.copy(BD.spaces); d.branches = this.copy(BD.BRANCHES); d.holds = this.copy(BD.HOLDS);
    d.bd = this.copy({ islands: BD.islands, STRUCT: BD.STRUCT, BANK_NAMES: BD.BANK_NAMES, AREA_SHORT: BD.AREA_SHORT });
    d.stand = G.players.map(p => `${p.name} ⭐${G.totStars(p.i)} 🪙${G.totCoins(p.i)}`);
    this.put(d);
  },
  cpTG(S, k) {
    if (S.aborted || S.phase === 'end') return;
    const skip = new Set(['ui', 'waits', 'disp', 'done', 'paused', 'aborted', 't', 'endT', 'pauseSel', 'pauseT', 'pauseDo', 'pauseClick', 'locked', 'spot', 'pool', 'must']);
    const L = {}; Object.keys(S).forEach(key => { if (!skip.has(key)) L[key] = S[key]; });
    const m = this.opts && this.opts.map, lab = m === 'lifelane' || m === 'lifecity' ? `year ${S.round} of ${S.years}` : `round ${S.round}`;
    const d = this.base('tg', S.round, k, `${this.mapName(this.opts)} · ${lab}`); d.L = this.copy(L); d.L.resK = k;
    d.stand = S.P.map(Q => Q.name + (m === 'ludo' || m === 'ludox' ? ` 🏁${Q.toks.filter(p => p === 56).length}` : m === 'snakes' ? ` ▶${Q.pos}` : m === 'wildwood' ? ` ▶${Q.pos + 1}` : m === 'lifelane' || m === 'lifecity' ? ` 💰${Q.cash}` : ''));
    this.put(d);
  },
  // ---------------------------------------------------------------- putting a saved game back
  restoreCrossing(s) {
    const G = Board.game; if (!G) return; const keep = G.players;
    Object.assign(G, s.G); G.aborted = false;
    G.players = s.G.players.map((q, i) => Object.assign({}, q, { el: keep[i].el, human: keep[i].human, name: keep[i].name, color: keep[i].color }));
    const fill = (arr, src) => { if (!src) return; if (arr.length !== src.length) { arr.length = 0; src.forEach(o => arr.push(o)); return; }
      arr.forEach((o, k) => { Object.keys(o).forEach(key => { if (!(key in src[k]) && typeof o[key] !== 'function') delete o[key]; }); Object.assign(o, src[k]); }); };
    fill(BD.spaces, s.spaces); fill(BD.BRANCHES, s.branches); fill(BD.HOLDS, s.holds);
    Object.entries(s.bd || {}).forEach(([key, v]) => { if (v !== undefined) BD[key] = v; });
    if (typeof BoardArt !== 'undefined') { BoardArt._g = null; BoardArt._props = null; BoardArt._d = null; }
    Board.tok.forEach((T, i) => Board.snap(i)); Board.intro = null;
  },
  restoreTG(L, s) {
    const P = L.P, d = s.L; Object.keys(d).forEach(key => { if (key !== 'P') L[key] = d[key]; });
    L.P = d.P.map((q, i) => Object.assign(P[i], q, { el: P[i].el, human: P[i].human, name: P[i].name, color: P[i].color }));
    L.aborted = false; L.over = !!d.over; L.phase = 'play';
  },
  resume() {
    const s = this.get(); if (!s) return;
    s.chars.forEach((c, i) => { if (c !== null && c !== undefined && Shell.seats[i]) { Shell.seats[i].char = c; Shell.seats[i].picked = true; } });
    Shell.boardOpts = Object.assign(Shell.boardOpts || {}, s.opts);
    this.pending = s;
    try { Board.start(Shell.players(), JSON.parse(JSON.stringify(s.opts))); } catch (e) { console.error('resume', e); }
    this.pending = null;
  },
};
// the run loops ask this right away (before their first await) — the restore happens as soon as start() returns
BSave.resuming = kind => (BSave.pending && BSave.pending.kind === kind ? BSave.pending : null);
TG.cp = (S, k) => BSave.cpTG(S, k);
TG.resuming = () => BSave.resuming('tg');

(function () {
  const st0 = Board.start;
  Board.start = function (players, opts = {}) {
    const s = BSave.pending; BSave.opts = JSON.parse(JSON.stringify(opts));
    const r = st0.call(this, players, opts);
    if (s) { try { if (s.kind === 'tg') BSave.restoreTG(r, s); else BSave.restoreCrossing(s); } catch (e) { console.error('restore', e); } }
    return r;
  };
  // the Board menu asks "continue or new?" when there's a saved game
  const go0 = Shell.go;
  Shell.go = function (screen, st) { if ((screen === 'boardsetup' || screen === 'boardpick') && this.screen === 'menu' && BSave.get()) screen = 'boardresume'; return go0.call(this, screen, st); };
  const ago = ms => { const m = Math.round(ms / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  Shell.scr_boardresume = function (g) {
    const s = BSave.get(); if (!s) { this.go('boardpick'); return; }
    this.logo(g, 640, 70, 0.42);
    this.text(g, '💾 Saved board game', 640, 196, 36, '#ffe680');
    const items = [
      { label: '▶ Continue', sub: `${s.label} · ${s.k ? 'mid-round' : 'start of the round'}`, fn: () => BSave.resume(), col: '#7cf06a' },
      { label: '🆕 New board game', sub: 'Your save is kept until the new game starts', fn: () => { this.screen = 'x'; this.go('boardpick'); }, col: '#ffcc33' },
      { label: this.confirm ? '⚠️ Press again to delete' : '🗑️ Delete the save', sub: 'Gone for good', fn: () => { if (!this.confirm) { this.confirm = true; return; } BSave.force = true; BSave.clear(); BSave.force = false; this.go('menu'); }, col: '#ff9a9a' },
    ];
    this.menuList(g, items, 90, 250, 470, 66, 92);
    this.panel(g, 620, 236, 600, 400);
    this.text(g, s.label, 920, 282, 22, '#ffe680', 'center', 'bold');
    this.text(g, `Saved ${ago(Date.now() - s.when)}`, 920, 312, 16, '#c8c0e8');
    s.chars.forEach((c, i) => { if (c === null || c === undefined) return; const y = 372 + i * 62; this.hero(g, 690, y, 22, c, { t: this.t + i }); this.text(g, (s.stand && s.stand[i]) || ELEMENTS[c].mascot, 730, y + 8, 20, ELEMENTS[c].color, 'left', 'bold'); });
    this.text(g, 'The game picks up at the start of the turn you were on.', 920, 618, 14, '#a8a0d0');
    this.hints(g, [['A', 'Choose'], ['B', 'Back']]);
    if (this.any('b')) this.go('menu');
  };
})();
