'use strict';
// "Party Print" board look: a bright, flat printed-board-game style (sunburst background, big ringed spaces,
// corner Hold medallions, sticker-style landmarks, round colour chip tokens). Pick it in board setup;
// the game rules, menus and effects are exactly the same as the classic look.
(() => {
  let NAVY = '#1e2a6e', RED = '#e8304a';
  const DEF = { key: 'crossing', title: 'THE CROSSING', ring: '#1e2a6e', inner: '#e8304a', bg: ['#fffbe0', '#ffe46a', '#ffb52a'], ray: ['rgba(255,255,255,0.18)', 'rgba(255,200,60,0.12)'], bub: ['#ffb8d8', '#a8d8ff', '#b8f0a8', '#ffe0a0', '#d8c0ff'], star: '#ffb8d0', logo: ['#fff27a', '#ffb52a', '#ff6a2a'] };
  Board.printDefault = DEF;
  const ICON = { ankarS: '👁️', ticket: '🎟️', prize: '🎡', spring: '♨️', lava: '🌋', dig: '🪣', gear: '⚙️', chest: '🧰', geyser: '⛲', mush: '🍄', lucky: '🍀', item: '🎁', swirl: '🌀', bounty: '📜', zoo: '🦖', pier: '🎣', market: '🛒', raffle: '🎟️', fountain: '⛲', bandit: '🦝', vane: '🌬️', bridge: '🌉', lantern: '🏮', comb: '🍯', balloon: '🎈', fog: '🌫️', snare: '🪤', midas: '👑', weather: '🌦️' };
  const PROP = { zoo: ['🦖', 'Zoo'], pier: ['🎣', 'Pier'], lantern: ['🏮', 'Lanterns'], bandit: ['🦝', 'Bandits'], market: ['🛒', 'Market'], fountain: ['⛲', 'Fountain'], vane: ['🌬️', 'Weather Vane'], raffle: ['🎟️', 'Raffle'], bounty: ['📜', 'Bounty'], balloon: ['🎈', 'Balloons'], comb: ['🍯', 'Honeycomb'], geyser: ['⛲', ''], mush: ['🍄', ''] };
  const bgCache = {};
  const star = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); for (let a = 0; a < 10; a++) { const rr = a % 2 ? r * 0.45 : r, an = -Math.PI / 2 + a * Math.PI / 5; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.closePath(); g.fill(); };
  const emo = (g, e, x, y, size) => { g.font = `${Math.round(size)}px "Segoe UI Emoji","Noto Color Emoji","Apple Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(e, x, y); g.textBaseline = 'alphabetic'; };
  function background(TH) { // screen-space sunburst, zigzag rings and a bubble border (baked once per theme)
    if (bgCache[TH.key]) return bgCache[TH.key]; const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'), cx = 640, cy = 360;
    if (TH.paint) { TH.paint(g); return (bgCache[TH.key] = c); }
    const gr = g.createRadialGradient(cx, cy, 30, cx, cy, 760); gr.addColorStop(0, TH.bg[0]); gr.addColorStop(0.35, TH.bg[1]); gr.addColorStop(1, TH.bg[2]); g.fillStyle = gr; g.fillRect(0, 0, 1280, 720);
    g.save(); g.translate(cx, cy); for (let k = 0; k < 36; k++) { g.rotate(Math.PI / 18); g.fillStyle = TH.ray[k % 2]; g.beginPath(); g.moveTo(0, 0); g.lineTo(900, -50); g.lineTo(900, 50); g.fill(); } g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2.5; for (let R = 80; R < 760; R += 60) { g.beginPath(); for (let a = 0; a <= 72; a++) { const an = a / 72 * Math.PI * 2, rr = R + (a % 2 ? 10 : -10); g.lineTo(cx + Math.cos(an) * rr * 1.3, cy + Math.sin(an) * rr * 0.85); } g.stroke(); }
    const bub = TH.bub; for (let k = 0; k < 40; k++) { const side = k % 4, f = (k * 0.37) % 1, x = side === 0 ? f * 1280 : side === 1 ? 1268 : side === 2 ? f * 1280 : 12, y = side === 0 ? 8 : side === 2 ? 712 : f * 720; g.fillStyle = bub[k % 5]; g.beginPath(); g.arc(x, y, 40 + (k % 3) * 12, 0, 7); g.fill(); }
    return (bgCache[TH.key] = c);
  }
  // roads: a soft drop shadow, a dark rim, the band, a glossy top line and an animated dashed centre flow
  let FT = 0;
  const band = (g, a, b, w, c1, c2) => { g.lineCap = 'round'; const seg = (col, lw, dx = 0, dy = 0) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(a.x + dx, a.y + dy); g.lineTo(b.x + dx, b.y + dy); g.stroke(); };
    seg('rgba(0,0,0,0.2)', w + 6, 4, 9); seg(Char.shade ? Char.shade(c1, -0.35) : c1, w + 8); seg(c1, w); seg(c2, w * 0.4);
    g.setLineDash([w * 0.32, w * 0.5]); g.lineDashOffset = -FT * 40; seg('rgba(255,255,255,0.55)', w * 0.12); g.setLineDash([]); };
  function sticker(g, x, y, e, label, ring = NAVY, size = 52) {
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.beginPath(); g.ellipse(x + 5, y + size * 0.62, size * 0.75, size * 0.2, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, size * 0.72, 0, 7); g.fill(); g.strokeStyle = ring; g.lineWidth = 6; g.stroke(); emo(g, e, x, y + 3, size);
    if (label) { g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.strokeText(label, x, y + size + 18); g.fillStyle = NAVY; g.fillText(label, x, y + size + 18); }
  }
  function space(g, s, G) {
    const look = Board.spaceLook ? Board.spaceLook(s) : null, ty = look ? look.ty : s.type, br = s.branch !== undefined, r = 44;
    if (ty === 'bank') { g.save(); g.translate(s.x, s.y); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-46, -42, 100, 100); g.fillStyle = '#ffd0e0'; g.fillRect(-50, -50, 100, 100); g.strokeStyle = NAVY; g.lineWidth = 6; g.strokeRect(-50, -50, 100, 100); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(-40, -40, 80, 80); star(g, 0, 0, 32, s.bank === G.starBank ? '#ffc02a' : '#ff8ab8'); g.restore(); return; }
    if (ty === 'gate') { const col = G.P(s.owner).color; g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.arc(s.x + 4, s.y + 7, 66, 0, 7); g.fill(); g.fillStyle = NAVY; g.beginPath(); g.arc(s.x, s.y, 64, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(s.x, s.y, 54, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, 40, 0, 7); g.fill(); emo(g, '🏰', s.x, s.y + 3, 44); return; }
    const rim = br ? RED : NAVY, special = ty !== 'blue' && ty !== 'red';
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(s.x + 6, s.y + 14, r + 13, r + 9, 0, 0, 7); g.fill();
    // a chunky coin edge under the disc
    g.fillStyle = Char.shade ? Char.shade(rim, -0.45) : rim; g.beginPath(); g.arc(s.x, s.y + 8, r + 11, 0, 7); g.fill();
    if (special) { const pu = 0.5 + 0.5 * Math.sin(FT * 3 + s.x * 0.01); MGH.glow(g, s.x, s.y, r + 34 + pu * 10, `rgba(255,236,140,${0.35 + pu * 0.25})`); }
    g.fillStyle = rim; g.beginPath(); g.arc(s.x, s.y, r + 11, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, r + 3, 0, 7); g.fill();
    const fill = ty === 'blue' ? ['#9ad8ff', '#2a7aff'] : ty === 'red' ? ['#ffb0b0', '#e8304a'] : ['#fff6a0', '#ffc02a'];
    const rg = g.createRadialGradient(s.x - 12, s.y - 16, 3, s.x, s.y, r); rg.addColorStop(0, fill[0]); rg.addColorStop(1, fill[1]); g.fillStyle = rg; g.beginPath(); g.arc(s.x, s.y, r - 1, 0, 7); g.fill();
    g.strokeStyle = ty === 'blue' || ty === 'red' ? 'rgba(255,255,255,0.5)' : '#5ab84a'; g.lineWidth = 4; g.beginPath(); g.arc(s.x, s.y, r - 8, 0, 7); g.stroke();
    // glossy highlight and a slow sheen sweeping across
    g.save(); g.beginPath(); g.arc(s.x, s.y, r - 1, 0, 7); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.32)'; g.beginPath(); g.ellipse(s.x - 6, s.y - r * 0.5, r * 0.7, r * 0.32, -0.2, 0, 7); g.fill();
    const sh = ((FT * 0.35 + s.x * 0.0013 + s.y * 0.0007) % 1.6) - 0.3; if (sh > 0 && sh < 1) { const sx = s.x - r + sh * r * 2; g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(sx - 8, s.y - r); g.lineTo(sx + 8, s.y - r); g.lineTo(sx - 12, s.y + r); g.lineTo(sx - 28, s.y + r); g.closePath(); g.fill(); }
    g.restore();
    if (ty === 'blue' || ty === 'red') { g.font = '900 34px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,40,0.4)'; const tx = look ? look.txt : (BD.SPACE[ty] && BD.SPACE[ty].icon) || (ty === 'blue' ? '+3' : '−3'); if (look && look.boosted) { g.save(); g.strokeStyle = '#ffe680'; g.lineWidth = 6; g.shadowColor = '#ffe680'; g.shadowBlur = 16; g.beginPath(); g.arc(s.x, s.y, r + 13, 0, 7); g.stroke(); g.restore(); } g.strokeText(tx, s.x, s.y + 2); g.fillStyle = '#fff'; g.fillText(tx, s.x, s.y + 2); g.textBaseline = 'alphabetic'; }
    else emo(g, Board.hideSpace && Board.hideSpace(s) ? '❔' : (ICON[ty] || (BD.SPACE[ty] && BD.SPACE[ty].icon) || '⭐'), s.x, s.y + 3, 40);
  }
  function hold(g, h, k, G, t) {
    const p = G.P(k), H = G.holds[k], col = p.color, R = 105;
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.arc(h.x + 7, h.y + 10, R + 15, 0, 7); g.fill();
    g.fillStyle = NAVY; g.beginPath(); g.arc(h.x, h.y, R + 15, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(h.x, h.y, R + 6, 0, 7); g.fill();
    const bg = g.createRadialGradient(h.x, h.y - 30, 10, h.x, h.y, R); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, Char.shade(col, 0.3)); g.fillStyle = bg; g.beginPath(); g.arc(h.x, h.y, R - 6, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(h.x, h.y, R - 6, 0, 7); g.clip(); Char.draw(g, h.x, h.y + 40, 70, p.el.id, col, { headOnly: true, noArms: true, noFeet: true, noShadow: true, mood: 'happy', look: { x: h.x < 1400 ? 0.6 : -0.6, y: 0 }, t }); g.restore();
    // what's stashed inside, as two chips
    const cy = h.y < 825 ? h.y + R + 42 : h.y - R - 42;
    g.font = '900 26px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; const lab = `⭐${H.stars}  🪙${H.coins}`, w = g.measureText(lab).width + 40;
    g.fillStyle = NAVY; MGH.rr(g, h.x - w / 2 - 6, cy - 24, w + 12, 48, 24); g.fill(); g.fillStyle = col; MGH.rr(g, h.x - w / 2, cy - 18, w, 36, 18); g.fill(); g.lineWidth = 5; g.strokeStyle = NAVY; g.strokeText(lab, h.x, cy + 10); g.fillStyle = '#fff'; g.fillText(lab, h.x, cy + 10);
  }
  function token(g, p, T, t, cur, ox, oy) {
    const x = T.x + ox, y0 = T.y + oy - (T.hop || 0), col = p.color, R = 40, y = y0 - 46;
    // squash on landing, stretch in the air (the shadow stays put)
    const land = T.land ? Math.sin(T.land * Math.PI) : 0, air = T.to ? Math.sin(Math.min(1, T.hopT || 0) * Math.PI) : 0, sq = land * 0.14 - air * 0.06;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(T.x + ox, T.y + oy + 6, 38 * (1 - air * 0.25), 13 * (1 - air * 0.25), 0, 0, 7); g.fill();
    g.save(); if (sq) { g.translate(x, y0); g.scale(1 + sq, 1 - sq); g.translate(-x, -y0); }
    const _r = token2(g, p, T, t, cur, ox, oy, x, y0, col, R, y); g.restore(); return _r;
  }
  function token2(g, p, T, t, cur, ox, oy, x, y0, col, R, y) {
    if (cur) { const k = 0.5 + 0.5 * Math.sin(t * 6); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.ellipse(T.x + ox, T.y + oy + 4, 50 + k * 6, 18 + k * 2, 0, 0, 7); g.stroke(); }
    g.fillStyle = Char.shade(col, -0.35); g.beginPath(); g.ellipse(x, y + 12, R, R * 0.5, 0, 0, 7); g.fill(); g.fillRect(x - R, y, R * 2, 12);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, R - 6, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(x, y, R - 9, 0, 7); g.clip(); Char.draw(g, x, y + 22, 28, p.el.id, col, { headOnly: true, noArms: true, noFeet: true, noShadow: true, mood: MGH.persona(p.mood || 'happy', p.el.id), look: { x: (T.face || 1) * 0.5, y: 0 }, t }); g.restore();
    g.strokeStyle = NAVY; g.lineWidth = 4; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
    if (cur) { const ay = y - R - 22 + Math.sin(t * 5) * 5; g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 16, ay); g.lineTo(x + 16, ay); g.lineTo(x, ay + 18); g.closePath(); g.fill(); g.stroke(); }
  }
  // where each fork guardian stands (same spot the classic look uses)
  const guardSpot = f => { const B = BD.BRANCHES[f], A = BD.spaces[B.a], inw = [[0, 1], [-1, 0], [0, -1], [1, 0]][f], alg = [[1, 0], [0, 1], [-1, 0], [0, -1]][f]; return { x: A.x + inw[0] * 120 - alg[0] * 100, y: A.y + inw[1] * 120 - alg[1] * 100 }; };
  const GUARD = { collector: ['🪙', 'Toll'], competitor: ['🎲', 'Dice duel'], alternator: ['🗿', 'Alternator'], gate: ['🔒', 'Locked'] };

  Board.drawPrint = function (g, dt) {
    const G = this.game, t = this.t, U = this.ui; FT = t;
    BoardArt.stepLight(G.tod, dt || 1 / 60);
    for (const k of ['guardHit', 'altStomp', 'zoo', 'balloonFly', 'cast', 'splash', 'bountyGet', 'bridgeSnap']) if (U[k]) U[k].t = (U[k].t || 0) + (dt || 1 / 60);
    if (G.zoo && G.zoo.anim > 0) G.zoo.anim = Math.max(0, G.zoo.anim - (dt || 1 / 60));
    const TH = (this.printTheme && this.printTheme(G)) || DEF; NAVY = TH.ring; RED = TH.inner;
    g.drawImage(background(TH), 0, 0);
    g.save(); g.translate(640, 360); g.scale(this.camZ, this.camZ); g.translate(-this.cam.x, -this.cam.y);
    // centre: pink stars and the title
    const cx = 1400, cy = 825; if (!TH.centre) [[-230, -150, 80], [210, -130, 70], [-260, 170, 60], [240, 180, 74], [0, -230, 44]].forEach(([dx, dy, r]) => star(g, cx + dx, cy + dy, r, TH.star));
    if (TH.ground) TH.ground(g, G, t);
    if (!TH.ground) for (let k = 0; k < 30; k++) star(g, cx - 600 + (k * 211) % 1200, cy - 300 + (k * 97) % 600, 9 + (k % 3) * 4, 'rgba(255,170,200,0.7)');
    const logo = (txt, y, size, fill) => { g.font = `900 ${size}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = NAVY; g.lineWidth = size * 0.28; g.strokeText(txt, cx, y); g.strokeStyle = '#fff'; g.lineWidth = size * 0.14; g.strokeText(txt, cx, y); const lg = g.createLinearGradient(0, y - size, 0, y); fill.forEach((c, k) => lg.addColorStop(k / (fill.length - 1), c)); g.fillStyle = lg; g.fillText(txt, cx, y); };
    if (TH.centre) TH.centre(g, G, t, cx, cy);
    if (!TH.centre) logo(TH.title, cy + 20, 96, TH.logo);
    // roads: navy around the loop, red on the inner paths, navy out to the Holds
    BD.HOLDS.forEach((h, k) => band(g, BD.spaces[k * 10], h, 48, NAVY, '#5a6ab8'));
    BD.spaces.forEach(s => !s.hidden && !s.bridge && !s.noRoad && s.nx.forEach(n => { const b = BD.spaces[n]; if (b.hidden) return; const inner = s.branch !== undefined || b.branch !== undefined; band(g, s, b, inner ? 42 : 48, inner ? RED : NAVY, inner ? '#ff8a9a' : '#5a6ab8'); }));
    // landmark stickers beside their spaces
    if (TH.props) TH.props.forEach(([e, lab, x, y]) => sticker(g, x, y, e, lab, NAVY, 56));
    else { const seen = new Set(); BoardArt.props().forEach(P => { const d = PROP[P.kind]; if (!d || !d[1] || seen.has(P.kind) || (P.s && P.s.branch !== undefined)) return; seen.add(P.kind); sticker(g, P.x, P.y - 20, d[0], d[1], NAVY, 50); }); }
    if (G.guard) [0, 1, 2, 3].forEach(f => { const k = G.guard[f], d = GUARD[k]; if (!d) return; const sp = TH.guardSpot ? TH.guardSpot(f) : guardSpot(f), hit = U.guardHit && U.guardHit.f === f ? Math.sin(t * 30) * 4 : 0; sticker(g, sp.x + hit, sp.y, d[0], d[1], '#7a3aa8', 56); });
    if (TH.under) TH.under(g, G, t);
    // spaces, Holds, the star
    BD.spaces.forEach(s => { if (!s.hidden) space(g, s, G); });
    if (TH.over) TH.over(g, G, t);
    BD.HOLDS.forEach((h, k) => hold(g, h, k, G, t));
    if (TH.top) TH.top(g, G, t);
    if (G.map && Board.drawAreas) Board.drawAreas(g, G, t);
    const sb = BD.spaces[G.map === 'star' && G.fall !== undefined ? G.fall : G.starBank * 10 + 5], hop = U.starHop ? Math.min(1, U.starHop.t / 1.4) : 1;
    g.save(); g.translate(sb.x, sb.y - 90 - (1 - hop) * 300 + Math.sin(t * 3) * 6); MGH.glow(g, 0, 0, 90, 'rgba(255,255,200,0.9)'); star(g, 0, 0, 46, '#ffd02a'); g.strokeStyle = NAVY; g.lineWidth = 5; g.beginPath(); for (let a = 0; a < 10; a++) { const rr = a % 2 ? 21 : 46, an = -Math.PI / 2 + a * Math.PI / 5; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); g.stroke(); g.restore();
    // the Ankar: a sticker that turns red as it gets angry
    if (G.ankar && G.ankar.out) { const A = G.ankar, S = BD.spaces[A.pos]; if (A.vx === undefined) { A.vx = S.x; A.vy = S.y; } A.vx += (S.x - A.vx) * 0.18; A.vy += (S.y - A.vy) * 0.18; const red = A.anger >= 1; sticker(g, A.vx + 60, A.vy - 70, '👁️', red ? 'ANGRY!' : '', red ? '#ff2a3a' : '#5a3a8a', 50); g.fillStyle = 'rgba(0,0,0,0.5)'; MGH.rr(g, A.vx + 22, A.vy - 140, 76, 10, 5); g.fill(); g.fillStyle = red ? '#ff3a3a' : '#ff9a3a'; MGH.rr(g, A.vx + 22, A.vy - 140, 76 * Math.min(1, A.anger), 10, 5); g.fill(); }
    // the fork choice: big arrows on the board
    if (U.fork) { const F = BD.spaces[U.fork.pos]; F.nx.forEach((n, k) => { const s2 = BD.spaces[n], a = Math.atan2(s2.y - F.y, s2.x - F.x), on = U.fork.sel === k, o = U.fork.opts && U.fork.opts[k], b = on ? (Math.sin(t * 8) + 1) * 8 : 0, ax = F.x + Math.cos(a) * (90 + b), ay = F.y + Math.sin(a) * (90 + b);
      g.save(); g.translate(ax, ay); g.rotate(a); g.globalAlpha = o && o.off ? 0.4 : on ? 1 : 0.65; g.fillStyle = on ? '#fff27a' : '#ffffff'; g.strokeStyle = NAVY; g.lineWidth = 6; g.beginPath(); g.moveTo(-26, -20); g.lineTo(10, -20); g.lineTo(10, -38); g.lineTo(48, 0); g.lineTo(10, 38); g.lineTo(10, 20); g.lineTo(-26, 20); g.closePath(); g.fill(); g.stroke(); g.restore(); }); }
    // tokens: round colour chips
    const list = G.players.map((p, i) => ({ p, i, T: this.tok[i] })).sort((a, b) => a.T.y - b.T.y);
    list.forEach(({ p, i, T }) => { const same = G.players.filter(q => q.pos === p.pos), k = same.indexOf(p), n = same.length; const ox = T.to ? 0 : n > 1 ? (k - (n - 1) / 2) * 56 : 0, oy = T.to ? 0 : n > 1 ? (k % 2) * 14 : 0; const so = this.stackOff(T, ox, oy); token(g, p, T, t, this.current === i, so.x, so.y); });
    // shared effects (coins, stars, reach rings, emotes, floating numbers) without the classic look's water shimmer
    const wf = this.waterFx; this.waterFx = () => {}; if (this.worldFx) this.worldFx(g, t); this.waterFx = wf;
    this.floats.forEach(f => { if (this.drawFloat) this.drawFloat(g, f); });
    g.restore();
    // golden hour and night tint the print softly
    if (Board.printFx) Board.printFx(g, TH.key || 'crossing', t, this);
    const L = BoardArt.light || {}; if (L.golden > 0.01) { g.fillStyle = `rgba(255,140,40,${0.14 * L.golden})`; g.fillRect(0, 0, 1280, 720); } if (L.night > 0.01) { g.fillStyle = `rgba(20,20,90,${0.32 * L.night})`; g.fillRect(0, 0, 1280, 720); }
    if (U.comb && this.drawComb) this.drawComb(g, U.comb, t);
    this.drawHUD(g, t); this.drawUI(g, t);
    if (this.paused) this.drawPause(g);
  };
  const draw0 = Board.draw;
  Board.draw = function (g, dt) { return this.game && this.game.style === 'print' ? this.drawPrint(g, dt) : draw0.call(this, g, dt); };
  const start0 = Board.start;
  Board.start = function (players, opts = {}) { start0.call(this, players, opts); if (this.game) this.game.style = opts.style === 'print' ? 'print' : 'classic'; };
})();
