'use strict';
// Shared plumbing for the classic table-game boards (Ludo, Snakes & Ladders):
// pause-aware waits, banners, choices for people and bots, minigames, the Party Print token chips, panels and the results screen.
const TG = (() => {
  const EMO = '"Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const T = (g, s, x, y, size, col, align = 'left', weight = 'bold') => { g.font = `${weight} ${size}px Arial, sans-serif`; g.textAlign = align; g.fillStyle = col; g.fillText(s, x, y); };
  function wrap(g, s, x, y, w, lh, size, col, align = 'left') {
    g.font = `bold ${size}px Arial, sans-serif`; g.fillStyle = col; g.textAlign = align; const words = String(s).split(' '); let line = '', yy = y;
    for (const wd of words) { const tst = line ? line + ' ' + wd : wd; if (g.measureText(tst).width > w && line) { g.fillText(line, x, yy); line = wd; yy += lh; } else line = tst; }
    if (line) g.fillText(line, x, yy); return yy + lh;
  }
  const emo = (g, s, x, y, size) => { g.font = `${size}px ${EMO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(s, x, y); g.textBaseline = 'alphabetic'; };

  function make(players, opts, extra) {
    return Object.assign({
      P: players.map((p, i) => ({ i, name: p.name, color: p.color, human: !!p.human, el: p.el, cards: [] })),
      round: 0, cur: 0, over: false, winner: -1, aborted: false, paused: false, phase: 'play', waits: [], ui: {}, log: [], played: [], t: 0,
      mgEvery: opts.mgEvery === undefined ? 1 : opts.mgEvery, maxCards: 2, turnOrder: [0, 1, 2, 3],
    }, extra);
  }
  // ---------------------------------------------------------------- async helpers
  const wait = (S, ms) => new Promise(res => { if (Settings.test || S.aborted) { res(); return; } S.waits.push({ left: ms / 1000, res }); });
  function log(S, s) { S.log.push(s); if (S.log.length > 9) S.log.shift(); }
  function banner(S, title, sub = '', ms = 1500) {
    log(S, sub ? `${title} ${sub}` : title); if (Settings.test || S.aborted) return Promise.resolve();
    S.ui.banner = { title, sub, t: 0 };
    return new Promise(res => { S.waits.push({ left: ms / 1000, skip: true, res: () => { if (S.ui.banner && S.ui.banner.title === title) S.ui.banner = null; res(); } }); });
  }
  function choose(S, pi, title, opts, botFn) {
    const P = S.P[pi];
    return new Promise(res => {
      if (S.aborted) { res(opts[0].value); return; }
      const v = !P.human || Settings.test ? (botFn ? botFn() : opts.find(o => !o.off).value) : undefined;
      if (Settings.test) { res(v); return; }
      S.ui.choice = { pi, title, opts, sel: Math.max(0, v !== undefined ? opts.findIndex(o => o.value === v) : opts.findIndex(o => !o.off)), human: P.human, bot: v, t: 0, res };
    });
  }
  // the Party Print dice block: it flickers 1-6 over the player's token until they hit it with Ⓐ (bots hit it after a moment)
  function rollDie(S, pi, forced, o = {}) {
    const v = forced || R.int(1, 6);
    if (Settings.test || S.aborted) return Promise.resolve(v);
    return new Promise(res => { S.ui.roll = { pi, v, face: R.int(1, 6), t: 0, state: 'spin', human: S.P[pi].human, canStop: !!o.stop, botT: R.range(0.55, 0.95), res, prev: (S.pool || []).map(r => r.v) }; });
  }
  // a minigame for everyone; resolves to the places [1..4] per player, or null if skipped
  async function minigame(S, sub) {
    const elig = g => g.mode !== 'duel' && !Shell.isBrawl(g) && !g.long && g.type !== 'Marathon' && !g.noBoard;
    const id = TG.nextMG(S, elig); S.played.push(id);
    await banner(S, '🎮 Minigame time!', `${MG.byId[id].name} — ${sub}`, 2200);
    const pl = S.P.map(Q => ({ id: Q.i, name: Q.name, color: Q.color, human: Q.human, el: Q.el }));
    let res = null;
    if (Settings.test) res = await MG.run(id, pl, [0, 1, 2, 3], {});
    else { Shell.busy = true; Shell.cv.style.visibility = 'hidden'; try { res = await MG.run(id, pl, [0, 1, 2, 3], {}); } catch (e) { console.error(e); } Shell.cv.style.visibility = 'visible'; Shell.busy = false; Shell.mute = 12; Music.back = 'board'; Music.play('board'); }
    if (!res || res.quit || !res.scores) { await banner(S, 'Minigame skipped', 'No prize this time.', 1200); return null; }
    return Shell.placesOf(res.scores);
  }
  // a 1-on-1 duel minigame between players a and b; resolves to the winner's index, or -1 for a draw / skip
  async function duel(S, a, b) {
    const id = TG.nextMG(S, g => g.mode === 'duel' && !Shell.isBrawl(g) && !g.noBoard, 'duel'); S.played.push(id); // duels have their own deck
    await banner(S, '⚔️ Duel minigame!', `${MG.byId[id].name} — ${S.P[a].name} vs ${S.P[b].name}`, 2000);
    const pl = S.P.map(Q => ({ id: Q.i, name: Q.name, color: Q.color, human: Q.human, el: Q.el })), teams = [-1, -1, -1, -1]; teams[a] = 0; teams[b] = 1;
    let res = null;
    if (Settings.test) res = await MG.run(id, pl, [0, 1, 2, 3], { mode: 'duel', teams });
    else { Shell.busy = true; Shell.cv.style.visibility = 'hidden'; try { res = await MG.run(id, pl, [0, 1, 2, 3], { mode: 'duel', teams }); } catch (e) { console.error(e); } Shell.cv.style.visibility = 'visible'; Shell.busy = false; Shell.mute = 12; Music.back = 'board'; Music.play('board'); }
    if (!res || res.quit || !res.scores) return -1;
    const sa = res.scores[a], sb = res.scores[b]; return sa > sb ? a : sb > sa ? b : -1;
  }
  // a shuffled deck of every eligible minigame: each one comes up once before any repeats (kept across games, so no favourites)
  function nextMG(S, elig, kind = 'mg') {
    const all = MG.list.filter(elig).map(g => g.id), ok = new Set(all); let bag = [];
    try { if (!Settings.test) bag = JSON.parse(localStorage.getItem(kind === 'mg' ? 'ff_mgbag' : 'ff_mgbag_' + kind) || '[]'); } catch (e) { bag = []; }
    bag = (Array.isArray(bag) ? bag : []).filter(id => ok.has(id) && !S.played.slice(-8).includes(id));
    if (!bag.length) { const recent = new Set(S.played.slice(-Math.min(8, all.length - 1))); bag = R.shuffle(all.filter(id => !recent.has(id))).concat(R.shuffle(all.filter(id => recent.has(id)))); }
    const id = bag.shift();
    try { if (!Settings.test) localStorage.setItem(kind === 'mg' ? 'ff_mgbag' : 'ff_mgbag_' + kind, JSON.stringify(bag)); } catch (e) { /* */ }
    return id;
  }
  // minigame places -> the play order for the next rounds (ties are broken at random)
  async function setOrder(S, place) {
    const old = S.turnOrder.slice(); const tie = old.map(() => Math.random()); S.turnOrder = old.slice().sort((a, b) => place[a] - place[b] || tie[a] - tie[b]);
    log(S, `🔀 Turn order: ${S.turnOrder.map(i => S.P[i].name).join(' → ')}`);
    await banner(S, '🔀 New turn order', S.turnOrder.map((i, k) => `${k + 1}. ${S.P[i].name}`).join('   '), 2200);
  }
  // leave the game: settle everything that's waiting so the game loop can finish quietly
  function quit(S) {
    S.aborted = true; S.paused = false; S.waits.forEach(w => w.res()); S.waits = [];
    if (S.ui.choice) { const c = S.ui.choice; S.ui.choice = null; c.res(c.bot !== undefined ? c.bot : c.opts[0].value); }
    if (S.ui.roll) { const D = S.ui.roll; S.ui.roll = null; D.res(D.v); }
    Shell.go('menu');
  }
  function recordWin(S) {
    if (typeof BSave !== 'undefined') BSave.clear();
    if (Settings.test) return; const c = Shell.seats[S.winner] && Shell.seats[S.winner].char;
    if (c !== undefined) { Shell.rec.wins[c] = (Shell.rec.wins[c] || 0) + 1; Shell.save && Shell.save('rec'); }
  }
  // ---------------------------------------------------------------- per frame: waits, choices, pause; false when the screen was left
  function update(S, dt) {
    S.t += dt; const dev = i => (Board.devOf ? Board.devOf(i) : {});
    if (S.phase === 'end') { if (S.t - (S.endT || (S.endT = S.t)) > 1 && Shell.anyA()) { Shell.go('menu'); return false; } return true; }
    const esc = Shell.ev.esc && Shell.ev.esc.b;
    if (!S.paused && (esc || Shell.any('start') || S.pauseClick)) { S.paused = true; S.pauseSel = 0; S.pauseT = 0; S.pauseClick = false; Sfx.click && Sfx.click(); return true; }
    S.pauseClick = false;
    if (S.paused) { S.pauseT += dt;
      // rows: 0 resume · 1-3 sound / music / speed (◀ ▶) · 4 save & quit · 5 quit without saving
      const NR = 6, QR = Shell.quickRows();
      if (Shell.any('up')) { S.pauseSel = (S.pauseSel + NR - 1) % NR; Sfx.click && Sfx.click(); } if (Shell.any('down')) { S.pauseSel = (S.pauseSel + 1) % NR; Sfx.click && Sfx.click(); }
      const qr = QR[S.pauseSel - 1]; if (qr) { const d = Shell.any('left') ? -1 : Shell.any('right') ? 1 : 0; if (d) { qr.lr(d); Sfx.tone && Sfx.tone(d > 0 ? 990 : 760, 0.05, 'triangle', 0.06); } }
      let pick = S.pauseDo !== undefined ? S.pauseDo : (S.pauseT > 0.25 && Shell.any('a')) ? S.pauseSel : (S.pauseT > 0.25 && (Shell.any('b') || Shell.any('start') || esc)) ? 0 : -1; S.pauseDo = undefined;
      if (pick >= 1 && pick <= 3) { QR[pick - 1].lr(1); pick = -1; } else if (pick >= 4) pick -= 3;
      if (pick === 0) { S.paused = false; Sfx.click && Sfx.click(); }
      if (pick === 1) { quit(S); return false; }
      if (pick === 2) { quit(S); if (typeof BSave !== 'undefined' && !Settings.test) { try { localStorage.removeItem(BSave.KEY); } catch (e) { /* */ } } return false; }
      return true; }
    const anyHumanA = S.P.some(Q => Q.human && dev(Q.i).a);
    for (const w of S.waits.slice()) { w.left -= dt; if (w.left <= 0 || (w.skip && anyHumanA && S.ui.banner && S.ui.banner.t > 0.35)) { S.waits.splice(S.waits.indexOf(w), 1); w.res(); } }
    if (S.ui.banner) S.ui.banner.t += dt;
    const ch = S.ui.choice;
    if (ch) { ch.t += dt;
      const n = ch.opts.length, step = d => { for (let q = 0; q < n; q++) { ch.sel = (ch.sel + d + n) % n; if (!ch.opts[ch.sel].off) break; } };
      if (ch.human) { const e = dev(ch.pi); if (e.up || e.left) { step(-1); Sfx.click && Sfx.click(); } if (e.down || e.right) { step(1); Sfx.click && Sfx.click(); } if (e.a && ch.t > 0.25 && !ch.opts[ch.sel].off) { S.ui.choice = null; Sfx.click && Sfx.click(); ch.res(ch.opts[ch.sel].value); } }
      else if (ch.t > 0.6) { S.ui.choice = null; ch.res(ch.bot); } }
    const D = S.ui.roll;
    if (D) { D.t += dt;
      if (D.state === 'spin') { D.tick = (D.tick || 0) + dt; if (D.tick > 0.06) { D.tick = 0; let f; do { f = R.int(1, 6); } while (f === D.face); D.face = f; Sfx.dice && Sfx.dice(); }
        if (D.canStop && D.human && dev(D.pi).b && D.t > 0.25) { S.ui.roll = null; Sfx.click && Sfx.click(); D.res(0); return true; }
        const go = D.human ? dev(D.pi).a && D.t > 0.25 : D.t > D.botT; if (go) { D.state = 'tumble'; D.t = 0; Sfx.pop && Sfx.pop(); } }
      else if (D.state === 'tumble') { D.tick = (D.tick || 0) + dt; if (D.tick > 0.05 + D.t * 0.2) { D.tick = 0; D.face = D.t > 0.45 ? D.v : R.int(1, 6); Sfx.dice && Sfx.dice(); } if (D.t > 0.55) { D.face = D.v; D.state = 'land'; D.t = 0; Sfx.thud && Sfx.thud(); } }
      else if (D.state === 'land' && D.t > (D.v === 6 ? 0.9 : 0.6)) { S.ui.roll = null; S.ui.die = { v: D.v, t: 1, rolling: false, pi: D.pi }; D.res(D.v); } }
    if (S.ui.die) { S.ui.die.t += dt; if (S.ui.die.rolling && Math.floor(S.ui.die.t * 14) !== S.ui.die.f) { S.ui.die.f = Math.floor(S.ui.die.t * 14); S.ui.die.v = R.int(1, 6); } }
    return true;
  }

  // ---------------------------------------------------------------- drawing
  // the Party Print token: white ring, coloured disc with the character's head, navy outline, a little base
  function chip(g, x, y, R, Q, col, t, o = {}) {
    const lift = o.lift || 0, yy = y - lift - R * 0.55, NAVY = '#1e2250';
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x, y + R * 0.2, R * 0.95, R * 0.33, 0, 0, 7); g.fill();
    if (o.cur) { const k = 0.5 + 0.5 * Math.sin(t * 6); g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, R * 0.14); g.beginPath(); g.ellipse(x, y + R * 0.15, R * (1.22 + k * 0.12), R * (0.45 + k * 0.05), 0, 0, 7); g.stroke(); }
    g.fillStyle = Char.shade(col, -0.35); g.beginPath(); g.ellipse(x, yy + R * 0.3, R, R * 0.5, 0, 0, 7); g.fill(); g.fillRect(x - R, yy, R * 2, R * 0.3);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, yy, R, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, yy, R * 0.85, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(x, yy, R * 0.78, 0, 7); g.clip();
    try { Char.draw(g, x, yy + R * 0.55, R * 0.7, Q.el.id, Q.color, { headOnly: true, noArms: true, noFeet: true, noShadow: true, mood: MGH.persona ? MGH.persona(o.mood || 'happy', Q.el.id) : 'happy', t }); } catch (e) { /* ignore */ }
    g.restore();
    g.strokeStyle = NAVY; g.lineWidth = Math.max(1.5, R * 0.1); g.beginPath(); g.arc(x, yy, R, 0, 7); g.stroke();
    if (o.shield) { g.save(); g.strokeStyle = 'rgba(120,220,255,0.95)'; g.lineWidth = 3; g.fillStyle = 'rgba(120,220,255,0.18)'; g.beginPath(); g.arc(x, yy, R * 1.3, 0, 7); g.fill(); g.stroke(); g.restore(); }
    if (o.hi) { g.save(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.shadowColor = '#ffe680'; g.shadowBlur = 14; g.beginPath(); g.arc(x, yy, R * 1.18 + Math.sin(t * 8) * 2, 0, 7); g.stroke(); g.restore(); }
    if (o.arrow) { const ay = yy - R - 16 + Math.sin(t * 5) * 4; g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 10, ay); g.lineTo(x + 10, ay); g.lineTo(x, ay + 12); g.closePath(); g.fill(); g.stroke(); }
    if (o.lock) emo(g, '🔒', x + R * 0.8, yy - R * 0.8, Math.round(R * 0.8));
  }
  function die(g, x, y, D, size = 52) {
    if (!D) return; const rot = D.rolling ? Math.sin(D.t * 30) * 0.4 : 0, h = size / 2, u = size / 4;
    g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = D.used ? '#8a8a9a' : '#fff'; rr(g, -h, -h, size, size, size * 0.2); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 3; g.stroke();
    const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
    (P[D.v] || []).forEach(([a, b]) => { g.fillStyle = D.v === 1 ? '#d8202a' : '#1a1a1a'; g.beginPath(); g.arc(a * u, b * u, size * 0.095, 0, 7); g.fill(); });
    if (D.mult) { T(g, `×${D.mult}`, h + 2, h, 14, '#ffd84a', 'left'); }
    g.restore();
  }
  // the big dice block, drawn over the token (x, y = the token's spot on screen)
  function rollBlock(g, S, x, y, above = true) {
    const D = S.ui.roll; if (!D) return; const Q = S.P[D.pi], t = S.t;
    y = (above ? Math.max(110, y - 120) : y) - (D.state === 'land' ? Math.sin(Math.min(1, D.t / 0.3) * Math.PI) * 22 : D.state === 'tumble' ? Math.sin(D.t * 14) * 10 : Math.sin(t * 8) * 6);
    x = clamp(x, 70, 1210);
    const rot = D.state === 'spin' ? Math.sin(t * 20) * 0.15 : D.state === 'tumble' ? D.t * 18 : 0;
    if (D.state === 'land' && D.v === 6) { g.save(); g.globalAlpha = 0.6; for (let k = 0; k < 10; k++) { const an = k / 10 * 6.283 + t * 2; g.strokeStyle = '#ffe680'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + Math.cos(an) * 56, y + Math.sin(an) * 56); g.lineTo(x + Math.cos(an) * 76, y + Math.sin(an) * 76); g.stroke(); } g.restore(); }
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = 'rgba(0,0,0,0.3)'; rr(g, -40, -34, 84, 84, 18); g.fill();
    const dg = g.createLinearGradient(-42, -42, 42, 42); dg.addColorStop(0, '#ffffff'); dg.addColorStop(1, '#d8d0f0'); g.fillStyle = dg; rr(g, -42, -42, 84, 84, 18); g.fill();
    g.strokeStyle = Q.color; g.lineWidth = 5; rr(g, -42, -42, 84, 84, 18); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.7)'; rr(g, -34, -36, 50, 10, 5); g.fill();
    T(g, String(D.face), 0, 18, 52, D.face === 6 && D.state === 'land' ? '#d8202a' : '#2a1a4a', 'center', '900');
    g.restore();
    if (D.prev && D.prev.length) T(g, D.prev.join(' + ') + ' +', x - 56, y + 14, 26, '#fff', 'right');
    const msg = D.state === 'spin' ? (D.human ? (D.canStop ? 'Ⓐ roll again  ·  Ⓑ stop and keep your rolls' : 'Press Ⓐ to hit the dice block!') : `${Q.name} rolls…`) : D.state === 'land' && D.v === 6 ? '🎉 SIX! Roll again!' : '';
    if (msg) { g.font = 'bold 17px Arial'; const w = g.measureText(msg).width + 24; g.fillStyle = 'rgba(14,10,36,0.85)'; rr(g, x - w / 2, y + 54, w, 28, 14); g.fill(); T(g, msg, x, y + 74, 17, D.human && D.state === 'spin' ? '#ffe680' : '#fff', 'center'); }
  }
  // a player's card in a corner: face, name, a status line, held power cards
  function card(g, S, j, x, y, col, line1, line2, cardDefs) {
    const Q = S.P[j], cur = S.cur === j && S.phase === 'play';
    g.save(); g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 12; g.fillStyle = cur ? 'rgba(40,24,80,0.92)' : 'rgba(20,12,44,0.82)'; rr(g, x, y, 280, 120, 16); g.fill(); g.restore();
    g.fillStyle = col; rr(g, x, y, 14, 120, 7); g.fill(); g.strokeStyle = cur ? col : 'rgba(255,255,255,0.2)'; g.lineWidth = cur ? 4 : 2; rr(g, x, y, 280, 120, 16); g.stroke();
    chip(g, x + 52, y + 74, 30, Q, col, S.t, { mood: S.phase === 'end' && S.winner === j ? 'cheer' : 'happy' });
    T(g, Q.name, x + 98, y + 30, 19, Q.color); T(g, Q.human ? '' : 'CPU', x + 268, y + 30, 13, 'rgba(255,255,255,0.6)', 'right');
    T(g, line1, x + 98, y + 56, 17, '#ffe680'); T(g, line2, x + 98, y + 78, 13, '#d8d0ff');
    Q.cards.forEach((id, q) => { g.fillStyle = 'rgba(255,255,255,0.14)'; rr(g, x + 98 + q * 40, y + 88, 34, 26, 6); g.fill(); emo(g, cardDefs[id].icon, x + 115 + q * 40, y + 102, 18); });
    if (Q.frozen) emo(g, '❄️', x + 254, y + 100, 22);
  }
  function choicePanel(g, S, x, y, w, h, colOf, header) {
    const Q = S.P[S.cur];
    g.fillStyle = 'rgba(14,10,36,0.86)'; rr(g, x, y, w, h, 16); g.fill(); g.strokeStyle = colOf(S.cur); g.lineWidth = 3; rr(g, x, y, w, h, 16); g.stroke();
    T(g, S.roundLabel || `Round ${S.round}`, x + 16, y + 28, 16, '#c8c0ff');
    if (S.mgEvery) { const left = S.mgEvery - (S.round % S.mgEvery || S.mgEvery); T(g, left === 0 ? '🎮 minigame next' : `🎮 minigame in ${left + 1}`, x + w - 14, y + 28, 12, '#ffd8a0', 'right'); }
    T(g, `${Q.name}'s turn`, x + 16, y + 58, 22, Q.color);
    if (S.turnOrder) { const cw = (w - 24) / 4; S.turnOrder.forEach((i, k) => { const P = S.P[i], cx = x + 12 + k * cw, cy = y + h - 22, on = i === S.cur;
        g.fillStyle = on ? colOf(i) : 'rgba(255,255,255,0.08)'; rr(g, cx + 2, cy - 14, cw - 4, 26, 8); g.fill(); g.fillStyle = colOf(i); g.beginPath(); g.arc(cx + 14, cy - 1, 8, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
        T(g, String(k + 1), cx + 14, cy + 3, 11, '#fff', 'center', '900'); g.font = 'bold 12px Arial, sans-serif'; let nm = P.name; while (nm.length > 2 && g.measureText(nm).width > cw - 30) nm = nm.slice(0, -1); if (nm !== P.name) nm = nm.slice(0, -1) + '…'; T(g, nm, cx + 26, cy + 4, 12, on ? '#fff' : '#d8d0ff'); });
      T(g, 'Turn order', x + 16, y + h - 44, 12, '#a8a0d8'); }
    let yy = y + 84; if (header) yy = header(g, x, yy, w) || yy;
    const ch = S.ui.choice;
    if (ch) { yy = wrap(g, ch.title, x + 16, yy + 18, w - 32, 22, 17, '#ffe680') + 4;
      // the hint sits above the turn-order row; the options scroll so the selected one is always in view
      const hintY = S.turnOrder ? y + h - 62 : y + h - 14, bottom = hintY - 18;
      g.font = 'bold 14px Arial';
      const linesOf = o => { const out = []; let line = ''; for (const wd of o.label.split(' ')) { const tst = line ? line + ' ' + wd : wd; if (g.measureText(tst).width > w - 48 && line) { out.push(line); line = wd; } else line = tst; } if (line) out.push(line); return out; };
      const L2 = ch.opts.map(linesOf), H = L2.map(l => 12 + l.length * 18 + 6);
      const descH = (() => { const o = ch.opts[ch.sel]; if (!o || !o.desc) return 0; g.font = 'bold 13px Arial'; let n = 1, line = ''; for (const wd of o.desc.split(' ')) { const tst = line ? line + ' ' + wd : wd; if (g.measureText(tst).width > w - 32 && line) { n++; line = wd; } else line = tst; } g.font = 'bold 14px Arial'; return n * 17 + 8; })();
      const room = bottom - yy - descH, fits = (a, b) => { let s = 0; for (let q = a; q <= b; q++) s += H[q]; return s <= room; };
      ch.top = Math.min(ch.top || 0, ch.sel); while (ch.top < ch.sel && !fits(ch.top, ch.sel)) ch.top++;
      const y0 = yy; if (ch.top > 0) T(g, `▲ ${ch.top} more`, x + w - 16, y0 - 2, 11, '#c8c0ff', 'right');
      let last = ch.top - 1;
      for (let k = ch.top; k < ch.opts.length; k++) { if (yy + H[k] - 6 > bottom - descH && k > ch.sel) break; if (yy + H[k] - 6 > bottom) break;
        const o = ch.opts[k], on = k === ch.sel, hh = H[k] - 6;
        // the newly selected row pops out a little
        const nowS = performance.now() / 1000; if (ch._ls !== ch.sel) { ch._ls = ch.sel; ch._st = nowS; } const bp = on ? Math.sin(Math.min(1, (nowS - ch._st) / 0.2) * Math.PI) * 4 : 0;
        g.fillStyle = o.off ? 'rgba(255,255,255,0.05)' : on ? colOf(ch.pi) : 'rgba(255,255,255,0.1)'; rr(g, x + 12 - bp, yy - bp * 0.5, w - 24 + bp * 2, hh + bp, 10); g.fill(); if (on) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
        L2[k].forEach((ln, q) => T(g, ln, x + 24, yy + 21 + q * 18, 14, o.off ? 'rgba(255,255,255,0.35)' : '#fff')); yy += H[k]; last = k; }
      if (last < ch.opts.length - 1) T(g, `▼ ${ch.opts.length - 1 - last} more`, x + w - 16, Math.min(yy + 10, bottom + 4), 11, '#c8c0ff', 'right');
      const o = ch.opts[ch.sel]; if (o && o.desc) wrap(g, o.desc, x + 16, yy + 12, w - 32, 17, 13, '#c8c0ff');
      if (ch.human) T(g, '▲▼ choose · Ⓐ confirm', x + w / 2, hintY, 13, '#fff', 'center'); else T(g, `${S.P[ch.pi].name} is thinking…`, x + w / 2, hintY, 13, '#c8c0ff', 'center'); }
  }
  function logPanel(g, S, x, y, w, h, footTitle, foot) {
    g.fillStyle = 'rgba(14,10,36,0.86)'; rr(g, x, y, w, h, 16); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; rr(g, x, y, w, h, 16); g.stroke();
    T(g, '📜 What happened', x + 16, y + 28, 16, '#ffe680'); let ly = y + 52; S.log.slice(-6).forEach(s => { if (ly < y + h - 130) ly = wrap(g, s, x + 16, ly, w - 32, 16, 12, '#e8e0ff') + 4; });
    T(g, footTitle, x + 16, y + h - 96, 14, '#ff8a8a'); wrap(g, foot, x + 16, y + h - 76, w - 32, 15, 12, '#d8d0ff');
  }
  function overlays(g, S, colOf, rightOf, statLine, title) {
    const B = S.ui.banner;
    if (B) { const a = Math.min(1, B.t * 6); g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(14,10,36,0.9)'; rr(g, 340, 300, 600, 120, 20); g.fill(); g.strokeStyle = '#ffe680'; g.lineWidth = 3; rr(g, 340, 300, 600, 120, 20); g.stroke();
      T(g, B.title, 640, 342, 28, '#ffe680', 'center'); if (B.sub) wrap(g, B.sub, 640, 372, 560, 20, 16, '#fff', 'center'); g.restore(); }
    if (S.phase !== 'end' && !S.paused) { g.fillStyle = 'rgba(14,10,36,0.9)'; rr(g, 1166, 154, 90, 30, 12); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1.5; g.stroke(); T(g, '⏸ Pause', 1211, 175, 14, '#fff', 'center'); Shell.hit(1166, 154, 90, 30, () => { S.pauseClick = true; }); }
    if (S.paused) { g.fillStyle = 'rgba(10,6,30,0.72)'; g.fillRect(0, 0, 1280, 720);
      Shell.text(g, '⏸ Paused', 640, 150, 44, '#ffe680');
      ['▶ Resume', ...Shell.quickRows().map(r => r.label), '💾 Save & quit', '🗑️ Quit without saving'].forEach((o, k) => { const y = 180 + k * 70; Shell.button(g, 450, y, 380, 58, o, S.pauseSel === k, k >= 4 ? '#ff9a9a' : k ? '#ffcc33' : '#7cf06a'); Shell.hit(450, y, 380, 58, () => { S.pauseDo = k; }, () => { S.pauseSel = k; }); });
      T(g, 'Ⓐ choose  ·  ◀ ▶ adjust  ·  Ⓑ / Start / Esc resume', 640, 620, 16, '#c8c0ff', 'center'); }
    if (S.phase === 'end') {
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, 1280, 720); g.fillStyle = 'rgba(20,12,44,0.95)'; rr(g, 360, 120, 560, 480, 24); g.fill(); g.strokeStyle = '#ffe680'; g.lineWidth = 4; rr(g, 360, 120, 560, 480, 24); g.stroke();
      T(g, `🏆 ${S.P[S.winner] ? S.P[S.winner].name : ''} wins ${title}!`, 640, 180, 32, '#ffe680', 'center');
      (S.order || []).forEach((j, k) => { const Q = S.P[j], yy = 230 + k * 80; g.fillStyle = 'rgba(255,255,255,0.08)'; rr(g, 400, yy, 480, 66, 14); g.fill(); g.fillStyle = colOf(j); rr(g, 400, yy, 12, 66, 6); g.fill();
        T(g, `${k + 1}`, 440, yy + 44, 30, ['#ffd34d', '#d8e0f0', '#e8a060', '#a898c8'][k], 'center');
        chip(g, 500, yy + 52, 24, Q, colOf(j), S.t, { mood: k === 0 ? 'cheer' : 'happy' });
        T(g, Q.name, 540, yy + 42, 22, Q.color); T(g, rightOf(j), 860, yy + 42, 20, '#fff', 'right'); });
      T(g, statLine, 640, 570, 15, '#c8c0ff', 'center');
      T(g, 'Ⓐ back to the menu', 640, 650, 20, '#fff', 'center'); }
  }
  function table(g) {
    const tb = g.createLinearGradient(0, 0, 0, 720); tb.addColorStop(0, '#7a4a28'); tb.addColorStop(1, '#4a2a14'); g.fillStyle = tb; g.fillRect(0, 0, 1280, 720);
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; for (let y = 10; y < 720; y += 26) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1280; x += 80) g.lineTo(x, y + Math.sin(x * 0.01 + y) * 4); g.stroke(); }
  }
  return { nextMG, duel, make, wait, log, banner, choose, rollDie, rollBlock, setOrder, minigame, recordWin, update, chip, die, card, choicePanel, logPanel, overlays, table, rr, T, wrap, emo, current: null };
})();

// the table-game screen: whichever module is running draws itself here
(() => {
  Shell.scr_table = function (g, dt) { const M = TG.current; if (!M || !M.S) { this.go('menu'); return; } if (!TG.update(M.S, dt)) { TG.current = null; return; } M.update(dt); M.draw(g); };
  const st0 = Board.start;
  Board.start = function (players, opts = {}) { const M = TG.mods && TG.mods[opts.map]; if (M) return M.start(players, opts); return st0.call(this, players, opts); };
})();
