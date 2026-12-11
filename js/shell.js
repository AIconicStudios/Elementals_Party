'use strict';
// The game shell: title screen, hero select, main menu, Challenge mode, Free Play browser,
// team setup, results, records, settings and custom controls. Everything is drawn on one canvas
// and driven by any keyboard player, any gamepad or the mouse.
const SEATC = ['#ff5a5a', '#4f8dff', '#4fd46a', '#ffcc33'];
const BIO = [
  'Curious little breeze who never sits still.', 'Sweet and gentle, but makes a big splash.', 'Fiery, cocky and always ready to win.', 'Calm, sturdy, quietly unbeatable.',
  'A sly puff of smoke. Now you see Wisp…', 'Sunny smile, rainy hat, never gloomy.', 'Tough as stone, twice as stubborn.', 'Blooms brighter with every win.',
  'Cool head, fast feet, frosty style.', 'Crackling with energy — zap!', 'Patient as the desert, quick as a sandstorm.', 'Hot-headed, molten-hearted.',
  'Shines brightest when the lights go out.', 'Quiet as midnight, sharp as starlight.', 'Builds, tinkers and never rusts.',
  'Bends the ground under your feet. Heavy thoughts, light steps.', 'Turns every room into a dance floor — loudly.', 'Bubbly, fizzy and a little bit dangerous.', 'Opposites attract — and so does Mags.', 'A friendly little haunting. Mostly friendly.', 'Always early. Never late. Annoyingly punctual.', 'Draws first, asks questions later.', 'Pops up everywhere with a giggle.', 'Has seen a million stars and named every one.', 'Sweet as sugar, quick as a sugar rush.', 'Pretty as a rose — mind the thorns.', 'Runs hot, works hard, whistles when happy.', 'Folds under no pressure. Sharp edges.', 'Glows brightest after midnight.', 'Busy, buzzy and sweet as honey.',
];
const CATS = [
  { k: 'all', n: 'All', f: () => true },
  { k: 'ffa', n: 'Free-for-all', f: g => (g.mode || 'ffa') === 'ffa' && !Shell.isBrawl(g) && g.type !== 'Marathon' },
  { k: '2v2', n: '2 vs 2', f: g => g.mode === '2v2' },
  { k: '1v3', n: '1 vs 3', f: g => g.mode === '1v3' },
  { k: 'duel', n: 'Duels', f: g => g.mode === 'duel' },
  { k: 'sport', n: 'Sports', f: g => !!g.sport },
  { k: 'brawl', n: 'Brawl', f: g => Shell.isBrawl(g) && g.mode !== 'duel' },
  { k: 'mara', n: 'Marathon', f: g => g.type === 'Marathon' },
  { k: 'skill', n: 'Skill', f: g => ['Skill', 'Timing', 'Reaction', 'Rhythm', 'Arcade', 'Balance', 'Mash'].includes(g.type) },
  { k: 'wits', n: 'Wits & luck', f: g => ['Luck', 'Bluff', 'Memory', 'Deduction', 'Strategy', 'Search', 'Stealth', 'Wits'].includes(g.type) },
  { k: 'action', n: 'Action', f: g => ['Arena', 'Race', 'Survival', 'Coins'].includes(g.type) },
];

const Shell = {
  W: 1280, H: 720, screen: 'title', st: 0, t: 0, busy: false,
  seats: [0, 1, 2, 3].map(() => ({ dev: null, char: null, cur: 0, picked: false })),
  prevDev: {}, held: {}, hits: [], mouse: { x: 0, y: 0, click: false },
  isBrawl(g) { return g.type === 'Brawl' || /^brawl/.test(g.id); },

  init(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    canvas.addEventListener('mousemove', e => { const r = canvas.getBoundingClientRect(); this.mouse.x = (e.clientX - r.left) / r.width * this.W; this.mouse.y = (e.clientY - r.top) / r.height * this.H; this.mouse.moved = true; });
    canvas.addEventListener('mousedown', e => { const r = canvas.getBoundingClientRect(); this.mouse.x = (e.clientX - r.left) / r.width * this.W; this.mouse.y = (e.clientY - r.top) / r.height * this.H; this.mouse.click = true; });
    window.addEventListener('keydown', e => { if (e.code === 'Escape') this.escQ = true; });
    this.load();
    let last = performance.now();
    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!this.busy) { if (window.MG && MG.ctxReset) MG.ctxReset(this.g); if (window.Char) Char.mgFull = false; try { this.frame(dt); } catch (err) { console.error(err); } }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    this.go('title');
  },

  // ------------------------------------------------------------------ saved data
  load() {
    const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v || d; } catch (e) { return d; } };
    this.rec = rd('ff_records', { plays: 0, wins: {}, games: {}, champs: [] });
    this.ch = rd('ff_challenge', null);
    const set = rd('ff_settings', {});
    if (set.music === false) Settings.music = false; if (set.sound === false) Settings.sound = false; if (set.voice === false) Settings.voice = false; if (set.practice === false) Settings.practice = false;
    if (typeof set.sfxVol === 'number') Settings.sfxVol = set.sfxVol; if (typeof set.musicVol === 'number') Settings.musicVol = set.musicVol;
    if (set.shake === false) Settings.shake = false; if (typeof set.speed === 'number') Settings.speed = set.speed;
    if (Array.isArray(set.hidden)) Settings.hidden = set.hidden.filter(id => typeof id === 'string');
  },
  save(k) {
    try {
      if (k === 'rec') localStorage.setItem('ff_records', JSON.stringify(this.rec));
      if (k === 'ch') localStorage.setItem('ff_challenge', JSON.stringify(this.ch));
      if (k === 'set') localStorage.setItem('ff_settings', JSON.stringify({ music: Settings.music, sound: Settings.sound, voice: Settings.voice !== false, practice: Settings.practice !== false, sfxVol: Settings.sfxVol, musicVol: Settings.musicVol, shake: Settings.shake !== false, speed: Settings.speed, hidden: Settings.hidden }));
    } catch (e) { /* private window: nothing persists */ }
  },

  // ------------------------------------------------------------------ input
  readDevs(dt) {
    const devs = [];
    for (let k = 0; k < 4; k++) devs.push({ id: 'k' + k, s: Input.keyState(k) });
    Input.pads().forEach((p, k) => devs.push({ id: 'p' + k, s: Input.padState(p) }));
    const ev = {};
    for (const d of devs) {
      const pv = this.prevDev[d.id] || {}, e = {};
      for (const a of Input.ACTIONS) e[a] = !!d.s[a] && !pv[a];
      // held directions repeat in menus
      for (const a of ['up', 'down', 'left', 'right']) {
        const key = d.id + a;
        if (d.s[a]) { this.held[key] = (this.held[key] || 0) + dt; if (this.held[key] > 0.38) { this.held[key] -= 0.11; e[a] = true; } } else this.held[key] = 0;
      }
      ev[d.id] = e; this.prevDev[d.id] = d.s;
      if (Input.ACTIONS.some(a => e[a])) this.kb = d.id[0] === 'k';
    }
    if (this.escQ) { ev.esc = { b: true }; this.escQ = false; this.kb = true; }
    this.ev = ev;
  },
  any(a) { for (const k in this.ev) if (this.ev[k][a]) return true; return false; },
  // A from any device or a click on nothing in particular
  anyA() { return this.any('a') || this.any('start'); },

  // ------------------------------------------------------------------ frame
  go(screen, st = 0) {
    this.screen = screen; this.st = 0; this.sel = 0; this.confirm = false; this.msg = '';
    if (screen === 'title') { Music.back = 'title'; Music.play('title'); this.titleCast = R.shuffle([...Array(ELEMENTS.length).keys()]); }
    else if (Music.cur !== 'board') { Music.back = 'board'; Music.play('board'); }
    if (screen === 'select') Voice.announce('Select your avatar!');
  },
  frame(dt) {
    this.t += dt; this.st += dt;
    this.readDevs(dt);
    if (this.mute > 0) { this.mute--; this.ev = {}; this.mouse.click = false; } // ignore buttons still held from the minigame
    this.hits = [];
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.bg(g);
    const fn = this['scr_' + this.screen]; if (fn) fn.call(this, g, dt);
    // every screen change fades in softly from the dark purple (no hard cut)
    if (this.st < 0.24) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.pow(1 - this.st / 0.24, 1.6) * 0.85; g.fillStyle = '#1a0e3a'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
    // mouse: hover moves the selection, a click activates
    if (this.mouse.click) {
      this.mouse.click = false;
      for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]; if (this.mouse.x >= h.x && this.mouse.x <= h.x + h.w && this.mouse.y >= h.y && this.mouse.y <= h.y + h.h) { Sfx.click(); h.fn(); break; } }
    }
    this.mouse.moved = false;
  },
  hit(x, y, w, h, fn, hover) { this.hits.push({ x, y, w, h, fn }); if (hover && this.mouse.moved && this.mouse.x >= x && this.mouse.x <= x + w && this.mouse.y >= y && this.mouse.y <= y + h) hover(); },

  // ------------------------------------------------------------------ drawing helpers
  rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); },
  text(g, s, x, y, size, col = '#fff', align = 'center', weight = 'bold', outline = 'rgba(30,10,60,0.85)') {
    g.font = `${weight} ${size}px Georgia, "Segoe UI Emoji", serif`; g.textAlign = align; g.textBaseline = 'alphabetic';
    if (outline) { g.lineJoin = 'round'; g.lineWidth = Math.max(3, size * 0.16); g.strokeStyle = outline; g.strokeText(s, x, y); }
    g.fillStyle = col; g.fillText(s, x, y);
  },
  wrap(g, s, x, y, maxW, lh, size, col = '#fff', align = 'left') {
    g.font = `${size}px Georgia, serif`; g.textAlign = align; g.fillStyle = col;
    const words = String(s || '').split(' '); let line = '', yy = y;
    for (const w of words) { const tst = line ? line + ' ' + w : w; if (g.measureText(tst).width > maxW && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = tst; }
    if (line) g.fillText(line, x, yy); return yy;
  },
  bg(g) {
    // bright party backdrop: soft gradient, drifting diagonal stripes and floating bubbles
    const gr = g.createLinearGradient(0, 0, 0, this.H); gr.addColorStop(0, '#5b3cc4'); gr.addColorStop(0.55, '#3a2390'); gr.addColorStop(1, '#1d0f52');
    g.fillStyle = gr; g.fillRect(0, 0, this.W, this.H);
    g.save(); g.globalAlpha = 0.07; g.fillStyle = '#ffffff'; const off = (this.t * 30) % 120;
    for (let x = -400; x < this.W + 400; x += 120) { g.beginPath(); g.moveTo(x + off, 0); g.lineTo(x + off + 60, 0); g.lineTo(x + off - 300, this.H); g.lineTo(x + off - 360, this.H); g.fill(); }
    g.restore();
    for (let k = 0; k < 14; k++) { const x = (k * 137 + this.t * (12 + k % 5 * 6)) % (this.W + 100) - 50, y = this.H - ((k * 91 + this.t * (20 + k % 4 * 9)) % (this.H + 120)) + 60; g.fillStyle = `rgba(${['255,210,90', '120,200,255', '255,120,160', '140,240,150'][k % 4]},0.14)`; g.beginPath(); g.arc(x, y, 18 + (k % 4) * 10, 0, 7); g.fill(); }
  },
  panel(g, x, y, w, h, col = 'rgba(20,10,50,0.72)', edge = 'rgba(255,255,255,0.18)') { g.save(); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.fillStyle = col; this.rr(g, x, y, w, h, 22); g.fill(); g.restore(); g.strokeStyle = edge; g.lineWidth = 2; this.rr(g, x, y, w, h, 22); g.stroke(); },
  // fit a single line of text into maxW by shrinking it
  fitSize(g, s, size, maxW, weight = 'bold') { g.font = `${weight} ${size}px Georgia, "Segoe UI Emoji", serif`; const w = g.measureText(s).width; return w > maxW ? Math.max(9, Math.floor(size * maxW / w)) : size; },
  button(g, x, y, w, h, label, on, col = '#ffcc33', sub, val) {
    // a freshly selected button pops a little, then settles into the gentle pulse
    const B = this._btnOn || (this._btnOn = new Map()), key = label + '@' + x + ',' + y;
    let pop = 0; if (on) { const e = B.get(key); if (!e || this.t - e.seen > 0.1) B.set(key, { since: this.t, seen: this.t }); else e.seen = this.t; const a = this.t - B.get(key).since; pop = a < 0.3 ? Math.sin(a / 0.3 * Math.PI) * 0.05 : 0; if (B.size > 300) B.clear(); }
    const k = on ? 1 + 0.015 * Math.sin(this.t * 6) + pop : 1;
    g.save(); g.translate(x + w / 2, y + h / 2); g.scale(k, k); g.translate(-w / 2, -h / 2);
    g.save(); g.shadowColor = on ? Char.shade(col, -0.2) : 'rgba(0,0,0,0.4)'; g.shadowBlur = on ? 26 : 10; g.shadowOffsetY = on ? 4 : 5;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, on ? Char.shade(col, 0.35) : '#4a3a8a'); gr.addColorStop(1, on ? col : '#2d2166');
    g.fillStyle = gr; this.rr(g, 0, 0, w, h, h / 2.4); g.fill(); g.restore();
    g.strokeStyle = on ? '#fff' : 'rgba(255,255,255,0.22)'; g.lineWidth = on ? 4 : 2; this.rr(g, 0, 0, w, h, h / 2.4); g.stroke();
    g.fillStyle = on ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)'; this.rr(g, 10, 4, w - 20, h * 0.34, h / 5); g.fill();
    const ink = on ? '#2a1450' : '#fff', ol = on ? null : 'rgba(0,0,0,0.5)', subInk = on ? '#3a2470' : '#c8bdf0';
    const ls = Math.min(28, h * (sub ? 0.4 : 0.48)), ly = sub ? h * 0.5 : h / 2 + ls * 0.36, sy = h * 0.5 + Math.min(14, h * 0.24) + 8;
    if (val !== undefined) {
      // label on the left, the current value in a pill on the right with arrows
      g.font = `bold ${ls}px Georgia, "Segoe UI Emoji", serif`; const vs = this.fitSize(g, String(val), ls * 0.9, w * 0.42), vw = Math.min(w * 0.5, (g.font = `bold ${vs}px Georgia, "Segoe UI Emoji", serif`, g.measureText(String(val)).width) + 64);
      const px = w - vw - 14, py = h * (sub ? 0.12 : 0.18), ph = h * (sub ? 0.5 : 0.64);
      g.fillStyle = on ? 'rgba(42,20,80,0.85)' : 'rgba(0,0,0,0.28)'; this.rr(g, px, py, vw, ph, ph / 2); g.fill();
      const fl = this._valFlash && this._valFlash.key === key ? Math.max(0, 1 - (this.t - this._valFlash.t) * 4) : 0;
      this.text(g, String(val), px + vw / 2, py + ph / 2 + vs * 0.36, vs * (1 + fl * 0.15), on ? '#ffe680' : '#fff', 'center', 'bold', null);
      if (on) { const nud = fl * 5 * ((this._valFlash && this._valFlash.d) || 0); this.text(g, '◀', px + 16 + (nud < 0 ? nud : 0), py + ph / 2 + 6, 16, '#ffe680', 'center', 'bold', null); this.text(g, '▶', px + vw - 16 + (nud > 0 ? nud : 0), py + ph / 2 + 6, 16, '#ffe680', 'center', 'bold', null); }
      this.text(g, label, 26, ly, this.fitSize(g, label, ls, px - 36), ink, 'left', 'bold', ol);
      if (sub) this.text(g, sub, 26, sy, this.fitSize(g, sub, Math.min(14, h * 0.24), w - 44, ''), subInk, 'left', '', null);
    } else {
      this.text(g, label, w / 2, ly, this.fitSize(g, label, ls, w - 40), ink, 'center', 'bold', ol);
      if (sub) this.text(g, sub, w / 2, sy, this.fitSize(g, sub, Math.min(14, h * 0.24), w - 40, ''), subInk, 'center', '', null);
    }
    g.restore();
  },
  // a round controller-button picture with its letter
  btn(g, x, y, letter, r = 16) {
    const col = { A: '#3fc35a', B: '#e8453c', X: '#3f8ee8', Y: '#f2c12e', START: '#777', LB: '#666', RB: '#666' }[letter] || '#777';
    g.fillStyle = col; g.beginPath(); if (letter.length > 1) this.rr(g, x - r * 1.5, y - r * 0.75, r * 3, r * 1.5, r * 0.6); else g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.stroke();
    this.text(g, letter, x, y + r * 0.38, letter.length > 1 ? r * 0.75 : r * 1.1, '#fff', 'center', 'bold', null);
  },
  // a keyboard key picture (used instead of pad buttons when the keyboard was used last)
  KEYCAP: { A: 'Enter', B: 'Esc', X: 'Z', Y: 'C', LB: '1', RB: '2', START: 'Tab' },
  keycap(g, x, y, label, h = 26) {
    g.font = `bold ${Math.round(h * 0.55)}px Georgia, sans-serif`; const w = Math.max(h, g.measureText(label).width + h * 0.6);
    g.fillStyle = 'rgba(0,0,0,0.35)'; this.rr(g, x - w / 2, y - h / 2 + 3, w, h, h * 0.25); g.fill();
    const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#d6d0ee'); g.fillStyle = gr; this.rr(g, x - w / 2, y - h / 2, w, h, h * 0.25); g.fill();
    g.strokeStyle = 'rgba(40,20,80,0.5)'; g.lineWidth = 1.5; g.stroke();
    this.text(g, label, x, y + h * 0.2, Math.round(h * 0.55), '#2a1450', 'center', 'bold', null); return w;
  },
  // the glyph for one control: a pad button, or the matching key when the keyboard is in use
  ctl(g, x, y, b, r = 13) { if (this.kb && this.KEYCAP[b]) return this.keycap(g, x, y, this.KEYCAP[b], r * 2); this.btn(g, x, y, b, r); return r * 2; },
  ctlW(g, b, r = 13) { if (this.kb && this.KEYCAP[b]) { g.font = `bold ${Math.round(r * 1.1)}px Georgia, sans-serif`; return Math.max(r * 2, g.measureText(this.KEYCAP[b]).width + r * 1.2); } return b.length > 1 ? r * 3 : r * 2; },
  hints(g, list, y = 700) {
    let w = 0; list.forEach(([b, s]) => { g.font = 'bold 18px Georgia'; w += this.ctlW(g, b) + 14 + g.measureText(s).width + 26; });
    let x = this.W / 2 - w / 2;
    g.fillStyle = 'rgba(10,5,30,0.6)'; this.rr(g, x - 16, y - 26, w + 32, 40, 20); g.fill();
    list.forEach(([b, s]) => { const cw = this.ctlW(g, b); this.ctl(g, x + cw / 2, y - 6, b, 13); this.text(g, s, x + cw + 10, y + 1, 18, '#fff', 'left', 'bold', null); g.font = 'bold 18px Georgia'; x += cw + 14 + g.measureText(s).width + 26; });
  },
  hero(g, x, y, r, c, o = {}) { Char.draw(g, x, y, r, c, ELEMENTS[c].color, Object.assign({ mood: 'happy', seed: c * 1.3, look: { x: 0.5, y: 0 } }, o)); },
  logo(g, x, y, s = 1) {
    g.save(); g.translate(x, y); g.scale(s, s);
    const word = 'YUPPIES', size = 118; g.font = `900 ${size}px "Arial Black", Impact, Georgia, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const total = g.measureText(word).width; let cx = -total / 2;
    for (let k = 0; k < word.length; k++) {
      const ch = word[k], w = g.measureText(ch).width, yy = Math.sin(this.t * 3 + k * 0.7) * 6;
      g.save(); g.translate(cx + w / 2, yy); g.rotate(Math.sin(this.t * 2 + k) * 0.03);
      g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = '#2a1060'; g.strokeText(ch, 0, 6);
      g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText(ch, 0, 0);
      const gr = g.createLinearGradient(0, -size / 2, 0, size / 2); const c = [['#ffe14d', '#ff8a1f'], ['#8fe0ff', '#2f7fe8'], ['#ff8a6a', '#e8302a'], ['#9fe06a', '#3f9a22']][k % 4];
      gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillText(ch, 0, 0);
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.save(); g.beginPath(); g.rect(-w / 2, -size / 2, w, size * 0.32); g.clip(); g.fillText(ch, 0, 0); g.restore();
      g.restore(); cx += w;
    }
    // ribbon
    g.translate(0, 92); const rw = 420;
    g.fillStyle = '#b81f3a'; g.beginPath(); g.moveTo(-rw / 2 - 40, 8); g.lineTo(-rw / 2, -2); g.lineTo(-rw / 2, 40); g.lineTo(-rw / 2 - 40, 48); g.lineTo(-rw / 2 - 26, 28); g.fill();
    g.beginPath(); g.moveTo(rw / 2 + 40, 8); g.lineTo(rw / 2, -2); g.lineTo(rw / 2, 40); g.lineTo(rw / 2 + 40, 48); g.lineTo(rw / 2 + 26, 28); g.fill();
    const rg = g.createLinearGradient(0, -20, 0, 30); rg.addColorStop(0, '#ff5a6e'); rg.addColorStop(1, '#d42848'); g.fillStyle = rg; this.rr(g, -rw / 2, -22, rw, 52, 10); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3; this.rr(g, -rw / 2, -22, rw, 52, 10); g.stroke();
    this.text(g, 'MINIGAME PARTY', 0, 16, 34, '#fff', 'center', 'bold', '#7a0f24');
    g.restore();
  },

  // ------------------------------------------------------------------ TITLE
  scr_title(g) {
    const t = this.t, c = this.titleCast || [0, 1, 2, 3, 4, 5, 6, 7];
    // stage floor with spotlights
    g.fillStyle = 'rgba(255,240,200,0.06)'; for (let k = 0; k < 3; k++) { const x = 260 + k * 380 + Math.sin(t * 0.6 + k * 2) * 60; g.beginPath(); g.moveTo(x - 30, 0); g.lineTo(x + 30, 0); g.lineTo(x + 220, 720); g.lineTo(x - 220, 720); g.fill(); }
    const fl = g.createLinearGradient(0, 520, 0, 720); fl.addColorStop(0, '#6fc84a'); fl.addColorStop(1, '#3f8a2a'); g.fillStyle = fl; g.beginPath(); g.ellipse(640, 760, 900, 260, 0, 0, 7); g.fill();
    // --- brawl vignette (left): two heroes trading blows
    const bx = 250, by = 520, hit = Math.sin(t * 5) > 0.6;
    this.hero(g, bx - 70 + (hit ? 6 : 0), by, 42, c[0], { mood: hit ? 'effort' : 'angry', look: { x: 1, y: 0 }, t });
    this.hero(g, bx + 70 - (hit ? 0 : 6), by, 42, c[1], { mood: hit ? 'hurt' : 'determined', look: { x: -1, y: 0 }, t: t + 1 });
    if (hit) { g.save(); g.translate(bx, by - 30); g.rotate(t * 3); g.fillStyle = '#fff36a'; g.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? 14 : 34, a = k * Math.PI / 8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); this.text(g, 'POW!', bx, by - 90, 34, '#ff4d6d', 'center', 'bold', '#fff'); }
    // --- cooking vignette (centre): a bubbling pot
    const px = 640, py = 560;
    for (let k = 0; k < 4; k++) { const ph = (t * 0.6 + k / 4) % 1; g.fillStyle = `rgba(255,255,255,${0.35 * (1 - ph)})`; g.beginPath(); g.arc(px + Math.sin(ph * 6 + k) * 30, py - 70 - ph * 120, 18 + ph * 26, 0, 7); g.fill(); }
    this.hero(g, px - 110, py - 10, 40, c[2], { mood: 'happy', look: { x: 1, y: 0 }, t, hands: { n: { x: -1.2, y: -0.4 + Math.sin(t * 4) * 0.15, d: 160, o: false, m: false }, f: { x: 0.8, y: 0.2, d: 80, o: false, m: false } } });
    g.fillStyle = '#3a3040'; g.beginPath(); g.ellipse(px, py + 20, 90, 30, 0, 0, 7); g.fill();
    g.fillStyle = '#4a4252'; g.beginPath(); g.moveTo(px - 90, py - 30); g.lineTo(px + 90, py - 30); g.quadraticCurveTo(px + 96, py + 40, px, py + 46); g.quadraticCurveTo(px - 96, py + 40, px - 90, py - 30); g.fill();
    g.fillStyle = '#ff9a3a'; g.beginPath(); g.ellipse(px, py - 30, 88, 20, 0, 0, 7); g.fill();
    for (let k = 0; k < 5; k++) { const ph = (t * 1.3 + k * 0.37) % 1; g.fillStyle = `rgba(255,200,120,${1 - ph})`; g.beginPath(); g.arc(px - 60 + k * 30, py - 32 - ph * 10, 6 * (1 - ph) + 2, 0, 7); g.fill(); }
    g.strokeStyle = '#8a5a32'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - 30 + Math.sin(t * 4) * 20, py - 36); g.lineTo(px - 70 + Math.sin(t * 4) * 20, py - 110); g.stroke();
    this.hero(g, px + 120, py - 10, 40, c[3], { mood: 'love', look: { x: -1, y: 0 }, t });
    // --- racing vignette (right): karts zooming round
    for (let k = 0; k < 2; k++) {
      const kx = 980 + Math.sin(t * 1.4 + k * 2.4) * 160, ky = 530 + k * 50, dir = Math.cos(t * 1.4 + k * 2.4) > 0 ? 1 : -1;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(kx, ky + 34, 70, 12, 0, 0, 7); g.fill();
      this.hero(g, kx, ky - 22, 34, c[4 + k], { mood: 'cheer', look: { x: dir, y: 0 }, t: t + k, noFeet: true });
      g.fillStyle = ['#e8432a', '#2f7fe8'][k]; this.rr(g, kx - 62, ky - 4, 124, 34, 14); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; this.rr(g, kx - 54, ky, 108, 10, 5); g.fill();
      for (const wx of [-40, 40]) { g.fillStyle = '#222'; g.beginPath(); g.arc(kx + wx, ky + 30, 13, 0, 7); g.fill(); g.fillStyle = '#999'; g.beginPath(); g.arc(kx + wx, ky + 30, 5, 0, 7); g.fill(); }
      for (let q = 0; q < 3; q++) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(kx - dir * (80 + q * 18), ky + 20 - q * 4, 8 - q * 2, 0, 7); g.fill(); }
    }
    // confetti
    for (let k = 0; k < 40; k++) { const x = (k * 97 + t * 40 * (1 + k % 3)) % 1300, y = (k * 53 + t * 70 * (1 + k % 2)) % 760 - 20; g.save(); g.translate(x, y); g.rotate(t * 3 + k); g.fillStyle = ['#ff5a6e', '#ffd34d', '#5fb8ff', '#7cf06a', '#c88aff'][k % 5]; g.fillRect(-5, -3, 10, 6); g.restore(); }
    this.logo(g, 640, 170, 1);
    const k = 0.5 + 0.5 * Math.sin(t * 4);
    g.globalAlpha = 0.55 + 0.45 * k; this.btn(g, 448, 345, 'A', 22); this.text(g, 'Press A to start', 660, 356, 38, '#fff', 'center', 'bold'); g.globalAlpha = 1;
    this.text(g, '4 players · one big party', 640, 712, 16, '#cdbff5', 'center', '', null);
    this.hit(0, 0, this.W, this.H, () => this.toSelect());
    if (this.st > 0.4 && this.anyA()) this.toSelect();
  },
  toSelect() { Sfx.tone(660, 0.15, 'triangle', 0.08); Sfx.tone(990, 0.2, 'triangle', 0.07, 0, 0.08); this.go('select'); },

  // ------------------------------------------------------------------ HERO SELECT
  gridPos(c) { const N = this.GRIDC, col = c % N, row = Math.floor(c / N), w = Math.min(101, Math.floor(1240 / N) - 6), x0 = (1280 - N * (w + 6) + 6) / 2; return { x: x0 + col * (w + 6), y: 76 + row * 128, w, h: 118 }; },
  get GRIDC() { return Math.max(11, Math.ceil(ELEMENTS.length / 3)); },
  takenBy(c, except) { return this.seats.findIndex((s, i) => i !== except && s.picked && s.char === c); },
  scr_select(g) {
    this.text(g, 'Select your avatar!', 640, 60, 42, '#ffe680');
    // join / move / pick per device
    for (const id in this.ev) {
      if (id === 'esc') continue;
      const e = this.ev[id]; let si = this.seats.findIndex(s => s.dev === id);
      if (si < 0) {
        if (e.a || e.start) {
          // keyboard set k always plays seat k (its keys are that seat's keys); gamepads take the first free seat
          const want = id[0] === 'k' ? +id[1] : this.seats.findIndex(s => !s.dev);
          if (want >= 0 && !this.seats[want].dev) { const s = this.seats[want]; s.dev = id; s.picked = false; s.cur = this.seats[want].char !== null ? this.seats[want].char : [0, 1, 2, 3][want]; while (this.takenBy(s.cur, want) >= 0) s.cur = (s.cur + 1) % ELEMENTS.length; Sfx.tone(520 + want * 90, 0.12, 'triangle', 0.08); }
        }
        continue;
      }
      const s = this.seats[si];
      if (!s.picked) {
        const NC = ELEMENTS.length; if (e.left) s.cur = (s.cur + NC - 1) % NC; if (e.right) s.cur = (s.cur + 1) % NC;
        const GC = this.GRIDC; if (e.up) s.cur = (s.cur + NC - GC) % NC; if (e.down) s.cur = (s.cur + GC) % NC;
        if (e.left || e.right || e.up || e.down) Sfx.tone(880, 0.03, 'triangle', 0.03);
        if ((e.y || e.x) && Char.cycleAttire(s.cur, e.y ? 1 : -1)) { s.attT = this.t; Sfx.tone(e.y ? 660 : 560, 0.06, 'triangle', 0.06); Sfx.tone(e.y ? 990 : 840, 0.08, 'sine', 0.04); }
        if (e.a) { if (this.takenBy(s.cur, si) >= 0) Sfx.bad(); else { s.char = s.cur; s.picked = true; Sfx.select(s.char); } }
        if (e.b) { s.dev = null; s.char = null; Sfx.tone(300, 0.1, 'triangle', 0.06); }
      } else {
        if (e.b) { s.picked = false; Sfx.tone(380, 0.1, 'triangle', 0.06); }
        if ((e.start || e.a) && this.allReady()) { this.finishSelect(); return; }
      }
    }
    if (this.ev.esc && this.ev.esc.b && !this.seats.some(s => s.dev)) { this.go('title'); return; }
    // grid
    for (let c = 0; c < ELEMENTS.length; c++) {
      const p = this.gridPos(c), tk = this.takenBy(c, -1);
      const gr = g.createLinearGradient(0, p.y, 0, p.y + p.h); gr.addColorStop(0, Char.shade(ELEMENTS[c].color, 0.35)); gr.addColorStop(1, Char.shade(ELEMENTS[c].color, -0.35));
      g.save(); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 10; g.shadowOffsetY = 4; g.fillStyle = gr; this.rr(g, p.x, p.y, p.w, p.h, 16); g.fill(); g.restore();
      g.save(); this.rr(g, p.x, p.y, p.w, p.h, 16); g.clip();
      const hov = this.seats.findIndex(s => s.dev && !s.picked && s.cur === c), hop = hov >= 0 ? Math.abs(Math.sin(this.t * 6)) * 6 : 0;
      g.fillStyle = hov >= 0 ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(p.x + p.w / 2, p.y + 50, hov >= 0 ? 50 : 46, 0, 7); g.fill();
      this.hero(g, p.x + p.w / 2, p.y + 56 - hop, hov >= 0 ? 31 : 28, c, { mood: tk >= 0 ? 'cheer' : hov >= 0 ? 'love' : 'happy', t: this.t + c, noShadow: true });
      g.restore();
      this.text(g, ELEMENTS[c].mascot, p.x + p.w / 2, p.y + p.h - 8, 17, '#fff', 'center', 'bold');
      if (Char.attireCount(c) > 1) { g.fillStyle = 'rgba(20,10,50,0.55)'; this.rr(g, p.x + 5, p.y + 5, 30, 20, 8); g.fill(); this.text(g, '👕' + (Char.attire[c] ? Char.attire[c] + 1 : ''), p.x + 20, p.y + 20, 12, '#fff', 'center', '', null); }
      if (tk >= 0) { g.fillStyle = 'rgba(0,0,0,0.35)'; this.rr(g, p.x, p.y, p.w, p.h, 16); g.fill(); g.fillStyle = SEATC[tk]; this.rr(g, p.x + p.w - 46, p.y + 6, 40, 24, 10); g.fill(); this.text(g, 'P' + (tk + 1), p.x + p.w - 26, p.y + 24, 16, '#fff', 'center', 'bold', null); }
      this.hit(p.x, p.y, p.w, p.h, () => this.mousePick(c));
    }
    // cursors
    this.seats.forEach((s, i) => {
      if (!s.dev || s.picked) return;
      const q = this.gridPos(s.cur), o = i * 4, pul = 2 + Math.sin(this.t * 8) * 1.5;
      if (!s.gl || Math.abs(s.gl.x - q.x) > 700 || Math.abs(s.gl.y - q.y) > 300) s.gl = { x: q.x, y: q.y }; // long wraps snap
      s.gl.x += (q.x - s.gl.x) * 0.35; s.gl.y += (q.y - s.gl.y) * 0.35; const p = { x: s.gl.x, y: s.gl.y, w: q.w, h: q.h };
      g.strokeStyle = SEATC[i]; g.lineWidth = 5 + pul; this.rr(g, p.x - 4 - o, p.y - 4 - o, p.w + 8 + o * 2, p.h + 8 + o * 2, 18); g.stroke();
      g.fillStyle = SEATC[i]; this.rr(g, p.x - 8 + i * 34 - o, p.y - 20 - o, 34, 22, 8); g.fill(); this.text(g, 'P' + (i + 1), p.x + 9 + i * 34 - o, p.y - 4 - o, 15, '#fff', 'center', 'bold', null);
    });
    // seat panels
    this.seats.forEach((s, i) => {
      const x = 22 + i * 314, y = 516, w = 296, h = 170;
      this.panel(g, x, y, w, h, s.dev ? 'rgba(30,15,70,0.88)' : 'rgba(20,10,50,0.55)', SEATC[i]);
      g.fillStyle = SEATC[i]; this.rr(g, x + 12, y - 16, 64, 30, 12); g.fill(); this.text(g, 'P' + (i + 1), x + 44, y + 6, 20, '#fff', 'center', 'bold', null);
      if (s.dev) { g.fillStyle = 'rgba(20,10,50,0.95)'; this.rr(g, x + w - 112, y - 12, 100, 22, 11); g.fill(); g.strokeStyle = SEATC[i]; g.lineWidth = 1.5; g.stroke(); this.text(g, s.dev[0] === 'k' ? '⌨️ Keyboard' : '🎮 Pad ' + (+s.dev.slice(1) + 1), x + w - 62, y + 4, 12, '#fff', 'center', 'bold', null); }
      if (!s.dev) {
        this.text(g, 'CPU', x + w / 2, y + 66, 30, 'rgba(255,255,255,0.45)');
        const ka = Input.keyLabel((Input.maps[i].a || [])[0]); g.font = 'bold 19px Georgia'; const tw = g.measureText('to join').width, kw = this.keycap(g, -999, -999, ka, 28) || 0, tot = kw + 12 + tw;
        this.keycap(g, x + w / 2 - tot / 2 + kw / 2, y + 108, ka, 28); this.text(g, 'to join', x + w / 2 - tot / 2 + kw + 12, y + 115, 19, '#fff', 'left', 'bold', null);
        this.btn(g, x + w / 2 - 66, y + 146, 'A', 11); this.text(g, 'or A on any gamepad', x + w / 2 - 50, y + 151, 13, '#b8aee0', 'left', '', null);
        return;
      }
      const c = s.picked ? s.char : s.cur, kb = s.dev[0] === 'k', M = kb ? Input.maps[+s.dev[1]] : null;
      // one control glyph: the seat's own key, or the pad button
      const glyph = (act, cx, cy, sz = 22) => { if (kb) return this.keycap(g, cx, cy, Input.keyLabel((M[act] || [])[0]), sz); this.btn(g, cx, cy, act.toUpperCase(), sz / 2); return sz; };
      const gw = act => { if (!kb) return 22; g.font = `bold ${Math.round(22 * 0.55)}px Georgia, sans-serif`; return Math.max(22, g.measureText(Input.keyLabel((M[act] || [])[0])).width + 13); };
      // hero on a glowing pedestal
      const pg = g.createRadialGradient(x + 70, y + 110, 6, x + 70, y + 110, 62); pg.addColorStop(0, SEATC[i] + '88'); pg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = pg; g.beginPath(); g.ellipse(x + 70, y + 132, 62, 22, 0, 0, 7); g.fill();
      if (s.picked) { s.pickT = s.pickT || this.t; Char.win(g, x + 66, y + 96, 40, c, this.t - s.pickT); } else { s.pickT = 0; const pop = s.attT ? Math.max(0, 1 - (this.t - s.attT) * 3) : 0; this.hero(g, x + 70, y + 102 - pop * 10, 44 * (1 + pop * 0.08), c, { mood: pop > 0 ? 'cheer' : 'happy', t: this.t + i, look: { x: 0.6, y: 0 } }); }
      const cxr = x + 192;
      this.text(g, ELEMENTS[c].mascot, cxr, y + 34, this.fitSize(g, ELEMENTS[c].mascot, 26, 190), ELEMENTS[c].color, 'center', 'bold');
      this.text(g, ELEMENTS[c].glyph + ' ' + ELEMENTS[c].name, cxr, y + 54, 14, '#fff', 'center', '', null);
      let by = y + 74;
      if (Char.attireCount(c) > 1) { // outfit selector: ◀ key · name · key ▶ and a row of dots
        const n = Char.attireCount(c), k = (Char.attire[c] || 0), pop = s.attT ? Math.max(0, 1 - (this.t - s.attT) * 4) : 0, nm = Char.attireName(c);
        g.fillStyle = 'rgba(255,255,255,' + (0.1 + pop * 0.25) + ')'; this.rr(g, cxr - 98, by - 14, 196, 26, 13); g.fill();
        this.text(g, '👕 ' + nm, cxr, by + 5, this.fitSize(g, '👕 ' + nm, 13, s.picked ? 180 : 120), '#ffe680', 'center', 'bold', null);
        if (!s.picked) { glyph('x', cxr - 98 + gw('x') / 2 + 2, by - 1, 20); glyph('y', cxr + 98 - gw('y') / 2 - 2, by - 1, 20); this.hit(cxr - 98, by - 14, 196, 26, () => { if (Char.cycleAttire(c, 1)) { s.attT = this.t; Sfx.tone(660, 0.06, 'triangle', 0.06); } }); }
        for (let d = 0; d < n; d++) { g.fillStyle = d === k ? '#ffe680' : 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(cxr + (d - (n - 1) / 2) * 12, by + 20, d === k ? 4 : 3, 0, 7); g.fill(); }
        by += 30;
      } else by += 6;
      this.wrap(g, BIO[c], cxr, by + 4, 190, 15, 12.5, '#d8ccff', 'center');
      if (s.picked) this.text(g, '✔ READY', cxr, y + h - 12, 22, '#7f7', 'center', 'bold');
      else if (this.takenBy(c, i) >= 0) this.text(g, 'Taken!', cxr, y + h - 12, 18, '#ff8a8a', 'center', 'bold', null);
      else { // [A] pick   [B] leave
        g.font = 'bold 14px Georgia'; const w1 = gw('a') + 6 + g.measureText('pick').width, w2 = gw('b') + 6 + g.measureText('leave').width, tot = w1 + 18 + w2; let xx = cxr - tot / 2;
        glyph('a', xx + gw('a') / 2, y + h - 17); this.text(g, 'pick', xx + gw('a') + 6, y + h - 12, 14, '#fff', 'left', 'bold', null); xx += w1 + 18;
        glyph('b', xx + gw('b') / 2, y + h - 17); this.text(g, 'leave', xx + gw('b') + 6, y + h - 12, 14, '#fff', 'left', 'bold', null);
      }
    });
    if (this.allReady()) { const k = 1 + 0.05 * Math.sin(this.t * 6); g.save(); g.translate(640, 476); g.scale(k, k); g.fillStyle = '#ffcc33'; this.rr(g, -230, -24, 460, 44, 22); g.fill(); this.text(g, this.kb ? 'All set! Press your A key — let’s go!' : 'All set! Press A or START — let’s go!', 0, 7, 24, '#2a1450', 'center', 'bold', null); g.restore(); this.hit(410, 443, 460, 44, () => this.finishSelect()); }
    else if (!this.seats.some(s => s.dev)) this.text(g, 'Join: each player presses their A key (P1 Space · P2 R · P3 U · P4 Enter) or A on a gamepad', 640, 482, 17, '#ffe680', 'center', 'bold');
  },
  mousePick(c) {
    // mouse plays as P1 on the keyboard
    const s = this.seats[0]; if (!s.dev) { s.dev = 'k0'; }
    if (this.takenBy(c, 0) >= 0) { Sfx.bad(); return; }
    s.cur = c; s.char = c; s.picked = true; Sfx.select(c);
  },
  allReady() { const j = this.seats.filter(s => s.dev); return j.length > 0 && j.every(s => s.picked); },
  finishSelect() {
    // CPUs take random heroes nobody picked
    const free = R.shuffle([...Array(ELEMENTS.length).keys()].filter(c => this.takenBy(c, -1) < 0));
    this.seats.forEach(s => { if (!s.dev) { s.char = free.pop(); s.picked = false; } });
    Input.setHumans(this.seats.map(s => ({ human: !!s.dev, pad: s.dev ? (s.dev[0] === 'p' ? +s.dev.slice(1) : -1) : null })));
    Sfx.star && Sfx.star(); Voice.announce("Let's party!");
    this.go('menu');
  },
  players() { return this.seats.map((s, i) => ({ id: i, name: ELEMENTS[s.char].mascot, color: ELEMENTS[s.char].color, human: !!s.dev, el: ELEMENTS[s.char], seat: i })); },
  lineup(g, x0, y0, sp = 120, r = 40) {
    this.seats.forEach((s, i) => {
      if (s.char === null) return; const x = x0 + i * sp;
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x, y0 + r * 1.3, r * 1.1, r * 0.3, 0, 0, 7); g.fill();
      this.hero(g, x, y0, r, s.char, { mood: 'happy', t: this.t + i * 1.3, look: { x: -0.4, y: 0 } });
      g.fillStyle = SEATC[i]; this.rr(g, x - 30, y0 + r * 1.6, 60, 24, 10); g.fill(); this.text(g, s.dev ? 'P' + (i + 1) : 'CPU', x, y0 + r * 1.6 + 18, 15, '#fff', 'center', 'bold', null);
    });
  },

  // ------------------------------------------------------------------ MAIN MENU
  menuList(g, items, x, y, w, h, gap) {
    const n = items.length;
    if (this.sel >= n) this.sel = n - 1;
    if (this.any('up')) { this.sel = (this.sel + n - 1) % n; Sfx.tone(880, 0.03, 'triangle', 0.03); }
    if (this.any('down')) { this.sel = (this.sel + 1) % n; Sfx.tone(880, 0.03, 'triangle', 0.03); }
    // the selector glides to the chosen row instead of jumping
    const ty = y + this.sel * gap, M = this._ml && this._ml.scr === this.screen && this._ml.x === x ? this._ml : (this._ml = { scr: this.screen, x, y: ty });
    M.y += (ty - M.y) * 0.32; if (Math.abs(ty - M.y) < 0.5) M.y = ty;
    const cur0 = items[this.sel], gcol = (cur0 && cur0.col) || '#ffcc33';
    g.save(); g.globalAlpha = 0.55; const gl = g.createRadialGradient(x + w / 2, M.y + h / 2, 10, x + w / 2, M.y + h / 2, w * 0.62); gl.addColorStop(0, Char.shade(gcol, 0.2)); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.fillRect(x - 60, M.y - 40, w + 120, h + 80); g.restore();
    const bob = Math.sin(this.t * 7) * 4; this.text(g, '▶', x - 22 + bob, M.y + h / 2 + 10, 26, gcol, 'center', 'bold', 'rgba(30,10,60,0.9)');
    items.forEach((it, k) => {
      const yy = y + k * gap; this.button(g, x, yy, w, h, it.label, k === this.sel, it.col || '#ffcc33', it.sub, it.val);
      this.hit(x, yy, w, h, () => { this.sel = k; if (!it.fn && it.lr) { const d = 1; it.lr(d); this._valFlash = { key: it.label + '@' + x + ',' + yy, t: this.t, d }; } else it.fn(); }, () => { this.sel = k; });
    });
    const cur = items[this.sel];
    if (cur && cur.lr) { const d = this.any('left') ? -1 : this.any('right') ? 1 : 0; if (d) { cur.lr(d); this._valFlash = { key: cur.label + '@' + x + ',' + (y + this.sel * gap), t: this.t, d }; Sfx.tone(d > 0 ? 990 : 760, 0.05, 'triangle', 0.06); } }
    if (this.any('a') && cur) { Sfx.tone(700, 0.08, 'triangle', 0.07); if (cur.fn) cur.fn(); else if (cur.lr) { cur.lr(1); this._valFlash = { key: cur.label + '@' + x + ',' + (y + this.sel * gap), t: this.t, d: 1 }; } }
  },
  scr_menu(g) {
    this.logo(g, 640, 92, 0.62);
    const items = [
      { label: '🏆 Challenge', sub: this.ch ? `Game ${Math.min(this.ch.idx + 1, this.ch.order.length)} of ${this.ch.order.length}` : 'Every game once — who’s the champ?', fn: () => this.go('challenge'), col: '#ffcc33' },
      { label: '🎲 Board', sub: `${typeof BoardPick !== 'undefined' ? BoardPick.list.length + ' boards · last: ' + BoardPick.info(this.boardOpts.map).name : 'Pick a board'}`, fn: () => this.go('boardpick'), col: '#ff9a4a' },
      { label: '🎮 Free Play', sub: `${MG.list.length} minigames`, fn: () => { this.tab = this.tab || 0; this.go('browse'); }, col: '#7cf06a' },
      { label: '📜 Records', sub: 'Wins, champions, favourites', fn: () => this.go('records'), col: '#8fd8ff' },
      { label: '🙂 Change avatars', sub: 'Back to avatar select', fn: () => { this.seats.forEach(s => { s.picked = false; }); this.go('select'); }, col: '#ff9ad0' },
      { label: '⚙️ Settings', sub: 'Sound, music, controls', fn: () => this.go('settings'), col: '#c8b8ff' },
    ];
    this.menuList(g, items, 90, 176, 470, 70, 82);
    this.panel(g, 620, 210, 600, 380);
    this.text(g, 'Today’s party', 920, 254, 26, '#ffe680');
    this.lineup(g, 700, 380, 146, 50);
    this.hints(g, [['A', 'Choose'], ['B', 'Avatar select']]);
    if (this.any('b')) { this.seats.forEach(s => { s.picked = false; }); this.go('select'); }
  },

  // ------------------------------------------------------------------ CHALLENGE
  newChallenge() {
    this.ch = { order: R.shuffle(MG.list.map(g => g.id)), idx: 0, pts: [0, 0, 0, 0], wins: [0, 0, 0, 0], chars: this.seats.map(s => s.char), log: [], started: Date.now() };
    this.save('ch');
  },
  syncChallenge() { // games added since the challenge began join the end of the queue
    if (!this.ch) return; const have = new Set(this.ch.order);
    const add = R.shuffle(MG.list.map(g => g.id).filter(id => !have.has(id))); if (add.length) { this.ch.order.push(...add); this.save('ch'); }
    this.ch.order = this.ch.order.filter(id => MG.byId[id]);
    // hidden games drop out of what's still to come (and rejoin above if un-hidden)
    const left = this.ch.order.slice(this.ch.idx), keep = left.filter(id => !MG.isHidden(id));
    if (keep.length !== left.length) { this.ch.order = this.ch.order.slice(0, this.ch.idx).concat(keep); this.save('ch'); }
  },
  scr_challenge(g) {
    this.syncChallenge();
    const ch = this.ch, total = ch ? ch.order.length : MG.list.length, done = ch ? ch.idx : 0;
    this.text(g, '🏆 Challenge', 640, 64, 44, '#ffe680');
    this.text(g, 'Every minigame comes up once, in random order. 1st = ★★★, 2nd = ★★, 3rd = ★', 640, 98, 18, '#d8ccff', 'center', '', null);
    // progress bar
    this.panel(g, 140, 120, 1000, 54); g.fillStyle = 'rgba(255,255,255,0.12)'; this.rr(g, 160, 135, 960, 24, 12); g.fill();
    g.fillStyle = '#ffcc33'; this.rr(g, 160, 135, Math.max(24, 960 * done / total), 24, 12); g.fill();
    this.text(g, `${done} / ${total} games played`, 640, 154, 18, '#2a1450', 'center', 'bold', '#fff');
    // standings
    this.panel(g, 620, 196, 600, 420);
    this.text(g, 'Standings', 920, 236, 26, '#ffe680');
    const pts = ch ? ch.pts : [0, 0, 0, 0], order = [0, 1, 2, 3].sort((a, b) => pts[b] - pts[a] || a - b);
    order.forEach((i, k) => {
      const s = this.seats[i], y = 270 + k * 82;
      g.fillStyle = k === 0 && pts[i] > 0 ? 'rgba(255,220,120,0.22)' : 'rgba(255,255,255,0.07)'; this.rr(g, 640, y, 560, 70, 16); g.fill();
      this.hero(g, 700, y + 40, 26, s.char, { mood: k === 0 && pts[i] > 0 ? 'cheer' : 'happy', t: this.t + i });
      const rk = !pts.some(p => p > 0) ? -1 : order.findIndex(j => pts[j] === pts[i]); this.text(g, `${rk < 0 ? '' : ['🥇', '🥈', '🥉', '4.'][rk] + ' '}${ELEMENTS[s.char].mascot}`, 750, y + 44, 26, ELEMENTS[s.char].color, 'left', 'bold');
      g.fillStyle = SEATC[i]; this.rr(g, 980, y + 22, 48, 24, 10); g.fill(); this.text(g, 'P' + (i + 1), 1004, y + 40, 15, '#fff', 'center', 'bold', null);
      this.text(g, `★ ${pts[i]}`, 1120, y + 46, 30, '#ffd34d', 'center', 'bold');
    });
    const items = [];
    if (ch && ch.idx < ch.order.length) items.push({ label: '▶ Next game', sub: ch.idx ? 'Carry on the challenge' : 'Let the challenge begin!', fn: () => this.challengeNext(), col: '#7cf06a' });
    if (ch && ch.idx >= ch.order.length) items.push({ label: '👑 See the champion', fn: () => this.go('champion'), col: '#ffcc33' });
    items.push({ label: this.confirm ? 'Press again to confirm' : '✨ New challenge', sub: ch ? 'Starts over from game 1' : 'Shuffle all the games', col: '#ffcc33', fn: () => { if (ch && !this.confirm) { this.confirm = true; return; } this.newChallenge(); this.confirm = false; Voice.announce('A new challenge begins!'); } });
    items.push({ label: '◀ Back', fn: () => this.go('menu'), col: '#c8b8ff' });
    if (this.sel >= items.length) this.sel = 0;
    this.menuList(g, items, 90, 230, 460, 78, 96);
    this.hints(g, [['A', 'Choose'], ['B', 'Back']]);
    if (this.any('b')) this.go('menu');
  },
  challengeNext() {
    if (!this.ch) this.newChallenge();
    const id = this.ch.order[this.ch.idx]; if (!id) { this.go('champion'); return; }
    this.reveal = { id, t: 0, names: R.shuffle(MG.list.map(g => g.name)).slice(0, 14) };
    this.go('reveal');
  },
  scr_reveal(g) {
    const rv = this.reveal, game = MG.byId[rv.id]; rv.t += 1 / 60;
    this.text(g, `Challenge · game ${this.ch.idx + 1} of ${this.ch.order.length}`, 640, 90, 26, '#d8ccff', 'center', 'bold');
    const spin = Math.min(1, this.st / 2.2), slow = 1 - Math.pow(1 - spin, 3);
    const idx = Math.floor(slow * 40), name = spin >= 1 ? game.name : rv.names[idx % rv.names.length];
    this.panel(g, 240, 240, 800, 180, 'rgba(255,204,51,0.92)', '#fff');
    this.text(g, name, 640, 352, spin >= 1 ? 60 : 50, '#2a1450', 'center', 'bold', '#fff');
    if (spin < 1 && Math.floor(this.st * 20) !== Math.floor((this.st - 1 / 60) * 20)) Sfx.tone(600 + (idx % 5) * 80, 0.03, 'square', 0.03);
    if (spin >= 1) {
      if (!rv.said) { rv.said = true; Sfx.star && Sfx.star(); Voice.announce(game.name + '!'); rv.teams = this.randomTeams(game.mode || 'ffa'); }
      this.text(g, `${game.type}${game.mode && game.mode !== 'ffa' ? ' · ' + ({ '2v2': '2 vs 2', '1v3': '1 vs 3', duel: '⚔️ Duel' }[game.mode] || game.mode) : ''}`, 640, 400, 22, '#5a3a9a', 'center', 'bold', null);
      if (rv.teams) this.drawTeams(g, game.mode, rv.teams, 470);
      if (this.st > 3.6 || (this.st > 2.6 && this.anyA())) { this.play(rv.id, { mode: game.mode || 'ffa', teams: rv.teams, challenge: true }); }
    }
  },
  // teams rotate so everyone partners everyone: P1 with P2, then P3, then P4 … and the 1v3 solo seat takes turns
  randomTeams(mode) {
    const st = this.ch || (this._rot = this._rot || {}); st.pairK = st.pairK === undefined ? R.int(0, 2) : st.pairK; st.soloK = st.soloK === undefined ? R.int(0, 3) : st.soloK;
    if (mode === '2v2' || mode === '1v3') return MG.rotTeams(mode); // shuffled rotation: new partners each time, everyone takes the solo role in turn
    if (mode === 'duel') { const P = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]]; st.duelK = st.duelK === undefined ? R.int(0, 5) : st.duelK; const [a, b] = P[st.duelK % 6]; st.duelK++; return [0, 1, 2, 3].map(i => i === a ? 0 : i === b ? 1 : -1); }
    return null;
  },
  drawTeams(g, mode, teams, y) {
    [0, 1].forEach(tm => {
      const mem = [0, 1, 2, 3].filter(i => teams[i] === tm), x0 = tm ? 900 : 380;
      g.fillStyle = MG.TEAMC[tm]; this.rr(g, x0 - 170, y - 24, 340, 34, 16); g.fill();
      this.text(g, mode === '1v3' ? (mem.length === 1 ? 'SOLO' : 'TEAM OF 3') : 'TEAM ' + MG.TEAMN[tm].toUpperCase(), x0, y + 2, 20, '#fff', 'center', 'bold', null);
      mem.forEach((i, k) => { const x = x0 + (k - (mem.length - 1) / 2) * 110; this.hero(g, x, y + 90, 34, this.seats[i].char, { mood: 'determined', t: this.t + i, look: { x: tm ? -1 : 1, y: 0 } }); this.text(g, ELEMENTS[this.seats[i].char].mascot, x, y + 160, 16, '#fff'); });
    });
    this.text(g, 'VS', 640, y + 100, 54, '#ffe680');
  },
  scr_champion(g) {
    const ch = this.ch; if (!ch) { this.go('menu'); return; }
    const order = [0, 1, 2, 3].sort((a, b) => ch.pts[b] - ch.pts[a] || a - b), top = ch.pts[order[0]], champs = order.filter(i => ch.pts[i] === top);
    if (!this.saidChamp) { this.saidChamp = true; Voice.announce(`${champs.map(i => ELEMENTS[this.seats[i].char].mascot).join(' and ')} ${champs.length > 1 ? 'are' : 'is'} the champion!`); setTimeout(() => Voice.line(this.seats[champs[0]].char, 'win'), 2200); if (!ch.recorded) { ch.recorded = true; this.rec.champs.unshift({ who: champs.map(i => this.seats[i].char), pts: top, games: ch.order.length, date: Date.now() }); this.rec.champs = this.rec.champs.slice(0, 20); this.save('rec'); this.save('ch'); } }
    g.save(); g.translate(640, 230); g.rotate(this.t * 0.3); for (let k = 0; k < 16; k++) { g.rotate(Math.PI / 8); g.fillStyle = k % 2 ? 'rgba(255,230,128,0.1)' : 'rgba(255,255,255,0.05)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-80, -900); g.lineTo(80, -900); g.fill(); } g.restore();
    this.text(g, '👑 CHALLENGE CHAMPION 👑', 640, 80, 46, '#ffe680');
    champs.forEach((i, k) => Char.win(g, 620 + (k - (champs.length - 1) / 2) * 260, 230, 76, this.seats[i].char, this.t + k));
    this.text(g, champs.map(i => ELEMENTS[this.seats[i].char].mascot).join(' & ') + ` — ★ ${top}`, 640, 400, 40, '#fff');
    order.forEach((i, k) => this.text(g, `${k + 1}. ${ELEMENTS[this.seats[i].char].mascot}  ★ ${ch.pts[i]}`, 640, 460 + k * 40, 26, ELEMENTS[this.seats[i].char].color));
    const CC = ['#ff4f7a', '#ffd34d', '#6ae0ff', '#8aff7a', '#c88aff']; // confetti drifting down
    MGH.falling(g, this.t, 46, (x, y, r, k) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(1, Math.sin(r * 2)); g.fillStyle = CC[k % 5]; g.fillRect(-6, -3.5, 12, 7); g.restore(); }, 90, 40);
    this.hints(g, [['A', 'New challenge'], ['B', 'Menu']]);
    if (this.any('a')) { this.saidChamp = false; this.newChallenge(); this.go('challenge'); }
    if (this.any('b')) { this.saidChamp = false; this.go('menu'); }
  },

  // ------------------------------------------------------------------ FREE PLAY BROWSER
  listFor(tab) { return MG.list.filter(CATS[tab].f).sort((a, b) => a.name.replace(/^(The|A) /, '').localeCompare(b.name.replace(/^(The|A) /, ''))); },
  thumbImg(id) {
    this.thumbs = this.thumbs || {};
    if (this.thumbs[id]) return this.thumbs[id];
    if (this.thumbBudget-- <= 0) return null;
    const im = new Image(); im.src = MG.thumb(id); this.thumbs[id] = im; return im;
  },
  scr_browse(g) {
    this.thumbBudget = 3;
    this.tab = this.tab || 0; this.bsel = this.bsel || 0;
    if (this.any('lb') || this.any('x')) { this.tab = (this.tab + CATS.length - 1) % CATS.length; this.bsel = 0; Sfx.tone(700, 0.04, 'triangle', 0.04); }
    if (this.any('rb') || this.any('y')) { this.tab = (this.tab + 1) % CATS.length; this.bsel = 0; Sfx.tone(700, 0.04, 'triangle', 0.04); }
    const list = this.listFor(this.tab), cols = 4, bsel0 = this.bsel;
    if (this.any('left')) this.bsel = Math.max(0, this.bsel - 1);
    if (this.any('right')) this.bsel = Math.min(list.length - 1, this.bsel + 1);
    if (this.any('up')) this.bsel = Math.max(0, this.bsel - cols);
    if (this.any('down')) this.bsel = Math.min(list.length - 1, this.bsel + cols);
    if (this.bsel >= list.length) this.bsel = Math.max(0, list.length - 1);
    if (this.bsel !== bsel0) { Sfx.tone(880, 0.03, 'triangle', 0.03); this._bselT = this.t; }
    // tabs, with a highlight that slides to the chosen one
    let tx = 22; const tabs = CATS.map((c, k) => { const n = this.listFor(k).length, label = `${c.n} ${n}`; g.font = 'bold 15px Georgia'; const w = g.measureText(label).width + 22, r = { k, label, x: tx, w }; tx += w + 6; return r; });
    const TT = tabs[this.tab], TS = this._tabS || (this._tabS = { x: TT.x, w: TT.w }); TS.x += (TT.x - TS.x) * 0.3; TS.w += (TT.w - TS.w) * 0.3;
    tabs.forEach(T => { if (T.k !== this.tab) { g.fillStyle = 'rgba(255,255,255,0.12)'; this.rr(g, T.x, 16, T.w, 34, 17); g.fill(); } });
    g.save(); g.shadowColor = '#ffcc33'; g.shadowBlur = 14; g.fillStyle = '#ffcc33'; this.rr(g, TS.x, 16, TS.w, 34, 17); g.fill(); g.restore();
    tabs.forEach(T => { this.text(g, T.label, T.x + T.w / 2, 39, 15, T.k === this.tab ? '#2a1450' : '#fff', 'center', 'bold', null); this.hit(T.x, 16, T.w, 34, () => { this.tab = T.k; this.bsel = 0; }); });
    if (Settings.hidden && Settings.hidden.length) this.text(g, `🙈 ${Settings.hidden.length} hidden`, 1000, 39, 14, '#cdbff5', 'right', 'bold', null);
    // grid with thumbnails: it scrolls smoothly a row at a time and keeps the chosen card in view
    const top = 70, cw = 232, chh = 168, rows = 3, rowH = chh + 14, nRows = Math.ceil(list.length / cols), selRow = Math.floor(this.bsel / cols);
    const want = Math.max(0, Math.min(selRow - 1, nRows - rows)), BS = this._bScroll || (this._bScroll = { v: want, tab: this.tab });
    if (BS.tab !== this.tab) { BS.v = want; BS.tab = this.tab; } BS.v += (want - BS.v) * 0.25; if (Math.abs(want - BS.v) < 0.003) BS.v = want;
    if (!list.length) this.text(g, 'No games here yet — coming in the next update!', 500, 320, 24, '#ffe680');
    // a few thumbnails just out of view get ready before you scroll to them
    list.slice(Math.max(0, (want + rows) * cols), (want + rows + 1) * cols).forEach(gm => this.thumbImg(gm.id));
    g.save(); g.beginPath(); g.rect(0, top - 14, 1000, rows * rowH + 10); g.clip();
    const r0 = Math.floor(BS.v), shown = [];
    for (let r = r0; r < Math.min(nRows, r0 + rows + 1); r++) for (let cI = 0; cI < cols; cI++) { const idx = r * cols + cI; if (idx < list.length) shown.push(idx); }
    shown.forEach(idx => {
      const gm = list[idx], x = 30 + (idx % cols) * (cw + 12), y = top + (Math.floor(idx / cols) - BS.v) * rowH, on = idx === this.bsel;
      // the selected card lifts a little (with a small pop when it's picked)
      g.save(); if (on) { const a = this.t - (this._bselT || -9), sc = 1.035 + (a < 0.25 ? Math.sin(a / 0.25 * Math.PI) * 0.035 : 0); g.translate(x + cw / 2, y + chh / 2); g.scale(sc, sc); g.translate(-(x + cw / 2), -(y + chh / 2)); }
      g.save(); g.shadowColor = on ? '#ffcc33' : 'rgba(0,0,0,0.4)'; g.shadowBlur = on ? 24 : 8; g.fillStyle = '#140a34'; this.rr(g, x, y, cw, chh, 14); g.fill(); g.restore();
      const im = this.thumbImg(gm.id);
      g.save(); this.rr(g, x + 6, y + 6, cw - 12, 124, 10); g.clip(); if (im && im.complete && im.naturalWidth) g.drawImage(im, x + 6, y + 6, cw - 12, 124); else { g.fillStyle = '#2d1f66'; g.fillRect(x, y, cw, 130); this.text(g, '…', x + cw / 2, y + 74, 30, '#887', 'center', 'bold', null); } g.restore();
      if (gm.mode && gm.mode !== 'ffa') { g.fillStyle = '#ff5a5a'; this.rr(g, x + 10, y + 10, 64, 22, 10); g.fill(); this.text(g, ({ '2v2': '2 vs 2', '1v3': '1 vs 3', duel: 'Duel' }[gm.mode] || gm.mode), x + 42, y + 26, 13, '#fff', 'center', 'bold', null); }
      this.text(g, gm.name, x + cw / 2, y + chh - 14, gm.name.length > 20 ? 15 : 18, on ? '#ffe680' : '#fff', 'center', 'bold');
      g.strokeStyle = on ? '#ffcc33' : 'rgba(255,255,255,0.15)'; g.lineWidth = on ? 4 : 2; this.rr(g, x, y, cw, chh, 14); g.stroke();
      g.restore();
      if (y > top - chh * 0.6 && y < top + rows * rowH - chh * 0.4) this.hit(x, Math.max(top - 14, y), cw, chh, () => { if (this.bsel === idx) this.startFree(gm); else this.bsel = idx; });
    });
    g.restore();
    // soft fades where rows slide in and out, and a scrollbar
    if (nRows > rows) {
      const tg = g.createLinearGradient(0, top - 14, 0, top + 10); tg.addColorStop(0, 'rgba(58,35,144,0.9)'); tg.addColorStop(1, 'rgba(58,35,144,0)'); if (BS.v > 0.02) { g.fillStyle = tg; g.fillRect(0, top - 14, 1000, 24); }
      const sx = 996, sy = top, sh = rows * rowH - 14, kh = Math.max(40, sh * rows / nRows), ky = sy + (sh - kh) * (BS.v / Math.max(1, nRows - rows));
      g.fillStyle = 'rgba(255,255,255,0.12)'; this.rr(g, sx, sy, 8, sh, 4); g.fill(); g.fillStyle = '#ffcc33'; this.rr(g, sx, ky, 8, kh, 4); g.fill();
      this.text(g, `${this.bsel + 1} / ${list.length}`, 520, 640, 16, '#cdbff5', 'center', 'bold', null);
    }
    // details
    const gm = list[this.bsel];
    this.panel(g, 1010, 70, 250, 590);
    if (gm) {
      this.wrap(g, gm.name, 1135, 112, 230, 30, 26, '#ffe680', 'center');
      this.text(g, (gm.mode === 'duel' ? '' : gm.type + ' · ') + ({ '2v2': '2 vs 2', '1v3': '1 vs 3', duel: '⚔️ Duel' }[gm.mode] || 'Free-for-all'), 1135, 170, 15, '#8fe0ff', 'center', 'bold', null);
      MGH.wrapBox(g, '🎮 ' + (gm.controls || ''), 1135, 192, 220, 17, '#ffffff', 14, 34, 'bctl:' + gm.id, 'center');
      g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(1030, 216, 210, 2);
      MGH.wrapBox(g, gm.how, 1030, 244, 200, 21, '#f0ecff', 16, 300, 'browse:' + gm.id, 'left');
      this.text(g, '🏆 Goal', 1135, 576, 16, '#ffe680', 'center', 'bold', null);
      MGH.wrapBox(g, gm.wins, 1135, 598, 214, 18, '#d8ccff', 14, 40, 'bwins:' + gm.id, 'center');
      const r = this.rec.games[gm.id]; if (r && r.plays) this.text(g, `Played ${r.plays}×`, 1135, 650, 14, '#b8aee0', 'center', '', null);
    }
    this.hints(g, [['A', 'Play'], ['X', '◀ tab'], ['Y', 'tab ▶'], ['B', 'Back']]);
    if (this.any('a') && gm) this.startFree(gm);
    if (this.any('b')) this.go('menu');
  },
  startFree(gm) {
    const mode = gm.mode || 'ffa';
    if (mode === 'ffa') this.play(gm.id, { mode });
    else { this.teamSet = { id: gm.id, mode, teams: this.randomTeams(mode), row: 0 }; this.go('teams'); }
  },

  // ------------------------------------------------------------------ TEAM SETUP (2 vs 2, 1 vs 3)
  scr_teams(g) {
    const T = this.teamSet, gm = MG.byId[T.id], mode = T.mode;
    if (mode === 'duel') return this.scr_duelpick(g);
    this.text(g, gm.name, 640, 60, 40, '#ffe680');
    this.text(g, mode === '2v2' ? 'Two teams of two — arrange them or shuffle!' : 'One hero against three — who goes solo?', 640, 96, 20, '#d8ccff', 'center', '', null);
    if (this.any('up')) T.row = (T.row + 3) % 4; if (this.any('down')) T.row = (T.row + 1) % 4;
    const move = (i, to) => {
      if (mode === '2v2') { if (T.teams[i] === to) return; const swap = [0, 1, 2, 3].find(j => j !== i && T.teams[j] === to && j !== T.row) ?? [0, 1, 2, 3].find(j => j !== i && T.teams[j] === to); T.teams[i] = to; if (swap !== undefined) T.teams[swap] = 1 - to; }
      else { if (to === 0) T.teams = [0, 1, 2, 3].map(j => j === i ? 0 : 1); else if (T.teams[i] === 0) { T.teams[i] = 1; T.teams[(i + 1) % 4] = 0; } }
      Sfx.tone(760, 0.05, 'triangle', 0.05);
    };
    if (this.any('left')) move(T.row, 0); if (this.any('right')) move(T.row, 1);
    if (this.any('y')) { T.teams = this.randomTeams(mode); Sfx.tone(900, 0.08, 'triangle', 0.06); }
    // two columns
    [0, 1].forEach(tm => { const x = tm ? 700 : 120; this.panel(g, x, 130, 460, 430, 'rgba(20,10,50,0.7)', MG.TEAMC[tm]); g.fillStyle = MG.TEAMC[tm]; this.rr(g, x + 130, 112, 200, 36, 16); g.fill(); this.text(g, mode === '1v3' ? (tm ? 'TEAM OF 3' : 'SOLO') : 'TEAM ' + MG.TEAMN[tm].toUpperCase(), x + 230, 138, 20, '#fff', 'center', 'bold', null); });
    [0, 1, 2, 3].forEach(i => {
      const tm = T.teams[i], col = [0, 1, 2, 3].filter(j => T.teams[j] === tm), k = col.indexOf(i), x = (tm ? 700 : 120) + 230, y = 200 + k * (mode === '1v3' && tm === 0 ? 0 : 118) + (mode === '1v3' && tm === 0 ? 110 : 0);
      if (T.row === i) { g.strokeStyle = '#ffcc33'; g.lineWidth = 4; this.rr(g, x - 200, y - 46, 400, 100, 18); g.stroke(); this.text(g, '◀  ▶', x + 150, y + 10, 22, '#ffcc33', 'center', 'bold', null); }
      this.hero(g, x - 120, y, 36, this.seats[i].char, { mood: 'determined', t: this.t + i, look: { x: tm ? -1 : 1, y: 0 } });
      this.text(g, ELEMENTS[this.seats[i].char].mascot, x + 10, y + 4, 26, ELEMENTS[this.seats[i].char].color, 'center', 'bold');
      this.text(g, this.seats[i].dev ? 'P' + (i + 1) : 'CPU', x + 10, y + 30, 15, SEATC[i], 'center', 'bold', null);
      this.hit(x - 200, y - 46, 400, 100, () => { T.row = i; move(i, 1 - tm); });
    });
    this.button(g, 490, 590, 300, 64, '▶ Start!', true, '#7cf06a'); this.hit(490, 590, 300, 64, () => this.play(T.id, { mode, teams: T.teams.slice() }));
    this.hints(g, [['A', 'Start'], ['Y', 'Random teams'], ['B', 'Back']]);
    if (this.any('a') || this.any('start')) this.play(T.id, { mode, teams: T.teams.slice() });
    if (this.any('b')) this.go(T.back || 'browse');
  },

  // ------------------------------------------------------------------ DUEL SETUP: pick the two duelists
  scr_duelpick(g) {
    const T = this.teamSet, gm = MG.byId[T.id];
    this.text(g, gm.name, 640, 60, 40, '#ffe680'); this.text(g, 'A one-on-one duel — pick the two challengers!', 640, 96, 20, '#d8ccff', 'center', '', null);
    if (this.any('left')) T.row = (T.row + 3) % 4; if (this.any('right')) T.row = (T.row + 1) % 4;
    const pick = i => { const inD = T.teams[i] >= 0; if (inD) { T.teams[i] = -1; } else { const used = [0, 1].filter(t => T.teams.includes(t)); const free = [0, 1].find(t => !used.includes(t)); if (free === undefined) { const drop = T.teams.indexOf(1); T.teams[drop] = -1; T.teams[i] = 1; } else T.teams[i] = free; } Sfx.select(this.seats[i].char); };
    if (this.any('x')) pick(T.row);
    if (this.any('y')) { T.teams = this.randomTeams('duel'); Sfx.tone(900, 0.08, 'triangle', 0.06); }
    [0, 1, 2, 3].forEach(i => { const x = 200 + i * 293, y = 330, on = T.teams[i] >= 0, sel = T.row === i;
      this.panel(g, x - 125, y - 150, 250, 300, on ? 'rgba(60,30,90,0.85)' : 'rgba(20,10,50,0.6)', on ? MG.TEAMC[T.teams[i]] : '#5a4a8a');
      if (sel) { g.strokeStyle = '#ffcc33'; g.lineWidth = 5; this.rr(g, x - 130, y - 155, 260, 310, 22); g.stroke(); }
      this.hero(g, x, y - 10, on ? 54 : 44, this.seats[i].char, { mood: on ? 'determined' : 'happy', t: this.t + i, alpha: on ? 1 : 0.55 });
      this.text(g, ELEMENTS[this.seats[i].char].mascot, x, y + 105, 24, ELEMENTS[this.seats[i].char].color, 'center', 'bold');
      this.text(g, on ? '⚔️ DUELIST' : 'watching', x, y + 132, 16, on ? '#ffe680' : '#b6a9e0', 'center', 'bold', null);
      this.hit(x - 125, y - 150, 250, 300, () => { T.row = i; pick(i); }); });
    const ready = T.teams.filter(t => t >= 0).length === 2;
    this.text(g, 'VS', 640, 520, 46, ready ? '#ff6a4a' : 'rgba(255,255,255,0.3)', 'center', 'bold');
    this.button(g, 490, 590, 300, 64, '▶ Duel!', ready, '#7cf06a'); this.hit(490, 590, 300, 64, () => { if (ready) this.play(T.id, { mode: 'duel', teams: T.teams.slice() }); });
    this.hints(g, [['A', 'Start'], ['X', 'Pick / unpick'], ['Y', 'Random pair'], ['B', 'Back']]);
    if (ready && (this.any('a') || this.any('start'))) this.play(T.id, { mode: 'duel', teams: T.teams.slice() });
    if (this.any('b')) this.go('browse');
  },

  // ------------------------------------------------------------------ PLAY + RESULTS
  async play(id, opts) {
    const game = MG.byId[id]; if (!game) return;
    this.busy = true; this.cv.style.visibility = 'hidden';
    let res = null;
    try { res = await MG.run(id, this.players(), [0, 1, 2, 3], opts); } catch (e) { console.error(e); }
    this.cv.style.visibility = 'visible'; this.busy = false; this.mute = 12; this.escQ = false;
    this.last = { id, opts, res };
    if (res && !res.quit && res.scores) this.record(id, opts, res);
    // quitting a challenge game skips it (no stars) so “Next game” really moves on
    else if (opts.challenge && this.ch && this.ch.order[this.ch.idx] === id) { this.ch.log.push({ id, stars: [0, 0, 0, 0], skipped: true }); this.ch.idx++; this.save('ch'); }
    Music.back = 'board'; Music.play('board');
    this.go('post');
    const W = res && res.winners && res.winners.length ? res.winners : [];
    if (W.length) setTimeout(() => Voice.line(this.seats[W[0]].char, 'win'), 900);
  },
  placesOf(scores) { const rk = MG.rank(scores, [0, 1, 2, 3]); const place = [0, 0, 0, 0]; rk.forEach(r => { place[r.i] = 1 + rk.filter(o => o.s > r.s + 1e-9).length; }); return place; },
  record(id, opts, res) {
    const place = this.placesOf(res.scores);
    this.rec.plays++; const gr = this.rec.games[id] = this.rec.games[id] || { plays: 0 }; gr.plays++;
    place.forEach((p, i) => { if (p === 1) { const c = this.seats[i].char; this.rec.wins[c] = (this.rec.wins[c] || 0) + 1; } });
    this.save('rec');
    if (opts.challenge && this.ch) {
      const stars = place.map(p => [3, 2, 1, 0][p - 1] || 0);
      const prev = this.ch.log.find(l => l.id === id); // replaying a challenge game replaces its old result
      if (prev) prev.stars.forEach((s, i) => { this.ch.pts[i] -= s; });
      stars.forEach((s, i) => { this.ch.pts[i] += s; });
      if (prev) prev.stars = stars; else { this.ch.log.push({ id, stars }); this.ch.idx++; }
      this.last.stars = stars; this.save('ch');
    }
  },
  scr_post(g) {
    const L = this.last || {}, game = MG.byId[L.id], res = L.res, ch = L.opts && L.opts.challenge;
    if (!game) { this.go('menu'); return; }
    this.text(g, game.name, 640, 62, 40, '#ffe680');
    if (!res || res.quit || !res.scores) this.text(g, 'Game quit — no result recorded', 640, 140, 26, '#ff9a9a');
    else {
      const place = this.placesOf(res.scores), order = [0, 1, 2, 3].sort((a, b) => place[a] - place[b] || a - b);
      order.forEach((i, k) => {
        const y = 110 + k * 86, s = this.seats[i], win = place[i] === 1;
        g.fillStyle = win ? 'rgba(255,220,120,0.25)' : 'rgba(255,255,255,0.08)'; this.rr(g, 180, y, 600, 74, 18); g.fill();
        g.strokeStyle = L.opts.teams ? MG.TEAMC[L.opts.teams[i]] : ELEMENTS[s.char].color; g.lineWidth = win ? 4 : 2; this.rr(g, 180, y, 600, 74, 18); g.stroke();
        this.hero(g, 240, y + 42, 28, s.char, { mood: win ? 'cheer' : place[i] === 4 ? 'sad' : 'happy', t: this.t + i });
        this.text(g, `${['🥇', '🥈', '🥉', '4th'][place[i] - 1]} ${ELEMENTS[s.char].mascot}`, 290, y + 47, 28, ELEMENTS[s.char].color, 'left', 'bold');
        this.text(g, game.fmt ? game.fmt(res.scores[i]) : String(Math.round(res.scores[i] * 100) / 100), 600, y + 46, 22, '#fff', 'center', '', null);
        if (ch && L.stars) this.text(g, L.stars[i] ? '+' + '★'.repeat(L.stars[i]) : '', 720, y + 48, 26, '#ffd34d', 'center', 'bold');
      });
      if (!ch) { this.panel(g, 820, 110, 420, 330);
        // every gold medallist celebrates: a team win shows the whole team, a tie shows everyone who tied
        const W = order.filter(i => place[i] === 1), n = W.length, T = L.opts.teams, name = i => ELEMENTS[this.seats[i].char].mascot;
        if (n === 1) { Char.win(g, 1010, 250, 70, this.seats[W[0]].char, this.t); this.text(g, `${name(W[0])} wins!`, 1030, 420, 26, ELEMENTS[this.seats[W[0]].char].color); }
        else {
          const rr = n === 2 ? 50 : 36, gap = n === 2 ? 180 : 125;
          W.forEach((i, k) => Char.win(g, 1030 + (k - (n - 1) / 2) * gap - rr * 0.3, 270, rr, this.seats[i].char, this.t + k * 0.4));
          const team = T && W.every(i => T[i] === T[W[0]]);
          const msg = team ? `Team ${MG.TEAMN[T[W[0]]]} wins!` : n === 2 ? `${name(W[0])} & ${name(W[1])} tie!` : `${n}-way tie!`;
          this.text(g, msg, 1030, 420, 26, team ? MG.TEAMC[T[W[0]]] : '#ffe680');
        } }
      if (ch && this.ch) {
        this.panel(g, 820, 110, 420, 330); this.text(g, 'Challenge standings', 1030, 150, 22, '#ffe680');
        const pts = this.ch.pts; [0, 1, 2, 3].sort((a, b) => pts[b] - pts[a] || a - b).forEach((i, k) => { this.hero(g, 870, 200 + k * 62, 20, this.seats[i].char, { t: this.t + i }); this.text(g, ELEMENTS[this.seats[i].char].mascot, 910, 208 + k * 62, 22, ELEMENTS[this.seats[i].char].color, 'left', 'bold'); this.text(g, '★ ' + pts[i], 1180, 208 + k * 62, 24, '#ffd34d', 'center', 'bold'); });
        this.text(g, `${this.ch.idx} / ${this.ch.order.length} played`, 1030, 430, 16, '#d8ccff', 'center', '', null);
      }
    }
    const items = ch ? [
      { label: this.ch && this.ch.idx >= this.ch.order.length ? '👑 Crown the champion' : '▶ Next game', fn: () => (this.ch.idx >= this.ch.order.length ? this.go('champion') : this.challengeNext()), col: '#7cf06a' },
      { label: '↻ Replay this game', sub: 'The new result replaces the old one', fn: () => this.play(L.id, L.opts), col: '#ffcc33' },
      { label: '◀ Challenge menu', fn: () => this.go('challenge'), col: '#c8b8ff' },
    ] : [
      { label: '↻ Play again', fn: () => this.play(L.id, L.opts.mode === 'ffa' ? L.opts : Object.assign({}, L.opts)), col: '#7cf06a' },
      { label: '🎲 Random game', sub: 'From this list', fn: () => { const list = this.listFor(this.tab || 0).filter(x => x.id !== L.id); const pick = R.pick(list.length ? list : MG.list); this.bsel = this.listFor(this.tab || 0).indexOf(pick); this.startFree(pick); }, col: '#ffcc33' },
      { label: '◀ Back to the games', fn: () => this.go('browse'), col: '#c8b8ff' },
    ];
    this.menuList(g, items, 440, 470, 400, 62, 74);
    if (this.any('b')) (ch ? this.go('challenge') : this.go('browse'));
  },

  // ------------------------------------------------------------------ RECORDS
  scr_records(g) {
    this.text(g, '📜 Records', 640, 64, 44, '#ffe680');
    this.panel(g, 60, 100, 560, 540); this.text(g, 'Most minigame wins', 340, 140, 24, '#ffe680');
    const wins = [...Array(ELEMENTS.length).keys()].map(c => ({ c, n: this.rec.wins[c] || 0 })).sort((a, b) => b.n - a.n).slice(0, 8), mx = Math.max(1, ...wins.map(w => w.n));
    wins.forEach((w, k) => { const y = 176 + k * 56; this.hero(g, 110, y + 18, 18, w.c, { t: this.t + k, noShadow: true }); this.text(g, ELEMENTS[w.c].mascot, 145, y + 26, 20, ELEMENTS[w.c].color, 'left', 'bold'); g.fillStyle = 'rgba(255,255,255,0.08)'; this.rr(g, 270, y + 8, 294, 24, 12); g.fill(); if (w.n > 0) { g.fillStyle = ELEMENTS[w.c].color; this.rr(g, 270, y + 8, Math.max(24, 294 * w.n / mx), 24, 12); g.fill(); } this.text(g, String(w.n), 580, y + 27, 18, '#fff', 'right', 'bold', null); });
    this.panel(g, 660, 100, 560, 300); this.text(g, 'Challenge champions', 940, 140, 24, '#ffe680');
    if (!this.rec.champs.length) this.text(g, 'No champion yet — finish a Challenge!', 940, 250, 18, '#d8ccff', 'center', '', null);
    this.rec.champs.slice(0, 4).forEach((c, k) => { const y = 180 + k * 52; c.who.forEach((w, j) => this.hero(g, 700 + j * 40, y + 10, 16, w, { mood: 'cheer', t: this.t + k })); this.text(g, `${c.who.map(w => ELEMENTS[w].mascot).join(' & ')} · ★${c.pts} / ${c.games} games`, 760 + (c.who.length - 1) * 40, y + 18, 18, '#fff', 'left', '', null); });
    this.panel(g, 660, 420, 560, 220); this.text(g, 'Party stats', 940, 460, 24, '#ffe680');
    const fav = Object.entries(this.rec.games).sort((a, b) => b[1].plays - a[1].plays)[0];
    this.text(g, `Minigames played: ${this.rec.plays}`, 940, 510, 20, '#fff', 'center', '', null);
    this.text(g, `Different games tried: ${Object.keys(this.rec.games).length} / ${MG.list.length}`, 940, 550, 20, '#fff', 'center', '', null);
    if (fav && MG.byId[fav[0]]) this.text(g, `Favourite: ${MG.byId[fav[0]].name} (${fav[1].plays}×)`, 940, 590, 20, '#8fe0ff', 'center', '', null);
    this.hints(g, [['B', 'Back']]);
    if (this.any('b') || this.any('a')) this.go('menu');
  },

  // ------------------------------------------------------------------ SETTINGS + CONTROLS
  // sound / music / board speed rows any pause menu can show (◀ ▶ adjusts)
  quickRows() {
    const pct = v => `${Math.round(v * 100)}%`, step = (v, d) => Math.round(clamp(v + d * 0.1, 0, 1) * 10) / 10, save = () => this.save('set');
    const SP = [[1.3, 'Relaxed'], [1, 'Normal'], [0.65, 'Fast'], [0.4, 'Very fast']], si = Math.max(0, SP.findIndex(x => Math.abs(x[0] - Settings.speed) < 0.01));
    return [
      { label: `🔊 Sound ◀ ${Settings.sound ? pct(Settings.sfxVol) : 'OFF'} ▶`, lr: d => { Settings.sound = true; Settings.sfxVol = step(Settings.sfxVol, d); if (!Settings.sfxVol) Settings.sound = false; Sfx.applyVol(); save(); } },
      { label: `🎵 Music ◀ ${Settings.music ? pct(Settings.musicVol) : 'OFF'} ▶`, lr: d => { Settings.music = true; Settings.musicVol = step(Settings.musicVol, d); if (!Settings.musicVol) Settings.music = false; Music.refresh(); save(); } },
      { label: `⏩ Board speed ◀ ${SP[si][1]} ▶`, lr: d => { Settings.speed = SP[(si + d + SP.length) % SP.length][0]; save(); } },
    ];
  },
  scr_settings(g) {
    this.text(g, '⚙️ Settings', 640, 60, 44, '#ffe680');
    const on = v => (v ? 'On' : 'Off'), pct = v => `${Math.round(v * 100)}%`, bar = v => '●'.repeat(Math.round(v * 10)) + '○'.repeat(10 - Math.round(v * 10));
    const step = (v, d) => Math.round(clamp(v + d * 0.1, 0, 1) * 10) / 10;
    const SPEEDS = [[1.3, 'Relaxed'], [1, 'Normal'], [0.65, 'Fast'], [0.4, 'Very fast']], si = Math.max(0, SPEEDS.findIndex(x => Math.abs(x[0] - Settings.speed) < 0.01));
    const fs = !!document.fullscreenElement;
    const items = [
      { label: '🔊 Sound effects', val: Settings.sound ? `${bar(Settings.sfxVol)} ${pct(Settings.sfxVol)}` : 'Off', sub: 'A turns sound on/off · ◀ ▶ volume', fn: () => { Settings.sound = !Settings.sound; this.save('set'); }, lr: d => { Settings.sound = true; Settings.sfxVol = step(Settings.sfxVol, d); if (!Settings.sfxVol) Settings.sound = false; Sfx.applyVol(); this.save('set'); } },
      { label: '🎵 Music', val: Settings.music ? `${bar(Settings.musicVol)} ${pct(Settings.musicVol)}` : 'Off', sub: 'A turns music on/off · ◀ ▶ volume', fn: () => { Settings.music = !Settings.music; Music.refresh(); this.save('set'); }, lr: d => { Settings.music = true; Settings.musicVol = step(Settings.musicVol, d); if (!Settings.musicVol) Settings.music = false; Music.refresh(); this.save('set'); } },
      { label: '🗣️ Character voices', val: on(Settings.voice !== false), sub: 'The little chirps heroes make', fn: () => { Settings.voice = Settings.voice === false; this.save('set'); if (Settings.voice) Sfx.voice && Sfx.voice(0, 'cheer'); } },
      { label: '⏩ Board speed', val: SPEEDS[si][1], sub: 'How fast board turns, dice and moves play out', lr: d => { Settings.speed = SPEEDS[(si + d + SPEEDS.length) % SPEEDS.length][0]; this.save('set'); } },
      { label: '💥 Screen shake', val: on(Settings.shake !== false), sub: 'Shake on hits and explosions', fn: () => { Settings.shake = Settings.shake === false; this.save('set'); if (Settings.shake) MGH.shake(8); } },
      { label: '🏃 Practice before games', val: on(Settings.practice !== false), sub: 'START / SELECT ends practice', fn: () => { Settings.practice = Settings.practice === false; this.save('set'); } },
      { label: '🖥️ Fullscreen', val: on(fs), sub: 'F11 works too', fn: () => { try { if (fs) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) { /* not allowed here */ } } },
      { label: '🎮 Controls…', sub: 'Change any player’s keys or gamepad buttons', fn: () => { this.ctlS = { seat: 0, row: 0, listen: null }; this.go('controls'); } },
      { label: '🙈 Hidden games', val: Settings.hidden.length ? `${Settings.hidden.length} hidden` : 'None', sub: 'Pick games that never come up (menus & boards)', fn: () => { this.hg = { sel: 0 }; this.go('hidegames'); } },
      { label: '↺ Reset settings', sub: 'Sound, music, speed and shake back to normal', fn: () => { Object.assign(Settings, { sound: true, music: true, voice: true, sfxVol: 1, musicVol: 1, shake: true, speed: 1, practice: true }); Sfx.applyVol(); Music.refresh(); this.save('set'); }, col: '#ff9ad0' },
      { label: '◀ Back', fn: () => this.go('menu'), col: '#c8b8ff' },
    ];
    items.forEach(it => { if (!it.lr && (it.val === 'On' || it.val === 'Off')) it.lr = () => it.fn(); }); // ◀ ▶ flip on/off switches too
    this.menuList(g, items, 330, 92, 620, 50, 53);
    this.hints(g, [['A', 'Change'], ['◀▶', 'Adjust'], ['B', 'Back']]);
    if (this.any('b')) this.go('menu');
  },
  // can this game be hidden without leaving the boards or duels with too few games?
  canHide(id) {
    const left = MG.all.filter(g => g.id !== id && !MG.isHidden(g.id));
    const board = left.filter(g => g.mode !== 'duel' && !Shell.isBrawl(g) && !g.long && g.type !== 'Marathon' && !g.noBoard).length;
    const duels = left.filter(g => g.mode === 'duel' && !Shell.isBrawl(g) && !g.noBoard).length;
    return board < 8 ? 'Keep at least 8 board minigames' : duels < 3 ? 'Keep at least 3 duel minigames' : '';
  },
  scr_hidegames(g) {
    const H = this.hg || (this.hg = { sel: 0 }), key = n => n.replace(/^(The|A) /, '');
    const list = MG.all.slice().sort((a, b) => key(a.name).localeCompare(key(b.name))), cols = 4, rows = 10, n = list.length;
    this.text(g, `🙈 Hidden games · ${Settings.hidden.length} hidden`, 640, 50, 36, '#ffe680');
    this.text(g, 'A hidden game never shows in menus, challenges, boards or duels until you show it again', 640, 80, 16, '#d8ccff', 'center', '', null);
    const s0 = H.sel;
    if (this.any('left')) H.sel = Math.max(0, H.sel - 1);
    if (this.any('right')) H.sel = Math.min(n - 1, H.sel + 1);
    if (this.any('up')) H.sel = Math.max(0, H.sel - cols);
    if (this.any('down')) H.sel = Math.min(n - 1, H.sel + cols);
    if (this.any('lb') || this.any('x')) H.sel = Math.max(0, H.sel - cols * rows);
    if (this.any('rb') || this.any('y')) H.sel = Math.min(n - 1, H.sel + cols * rows);
    if (H.sel !== s0) Sfx.tone(880, 0.03, 'triangle', 0.03);
    const toggle = gm => {
      const h = Settings.hidden;
      if (h.includes(gm.id)) { Settings.hidden = h.filter(x => x !== gm.id); H.note = `${gm.name} is back in the mix`; Sfx.tone(990, 0.08, 'triangle', 0.07); }
      else { const why = this.canHide(gm.id); if (why) { H.note = `Can't hide ${gm.name}: ${why}`; Sfx.tone(220, 0.15, 'square', 0.05); } else { Settings.hidden = h.concat([gm.id]); H.note = `${gm.name} is hidden`; Sfx.tone(520, 0.08, 'triangle', 0.07); } }
      H.noteT = this.t; this.save('set');
    };
    const top = Math.max(0, Math.min(Math.floor(H.sel / cols) - 4, Math.ceil(n / cols) - rows)) * cols;
    const cw = 296, ch = 48, x0 = 640 - (cols * cw + (cols - 1) * 10) / 2, y0 = 100;
    list.slice(top, top + cols * rows).forEach((gm, k) => {
      const idx = top + k, x = x0 + (k % cols) * (cw + 10), y = y0 + Math.floor(k / cols) * (ch + 6), on = idx === H.sel, hid = MG.isHidden(gm.id);
      g.fillStyle = hid ? 'rgba(90,30,50,0.8)' : 'rgba(30,18,70,0.78)'; this.rr(g, x, y, cw, ch, 12); g.fill();
      if (on) { g.strokeStyle = '#ffcc33'; g.lineWidth = 3; this.rr(g, x, y, cw, ch, 12); g.stroke(); }
      let nm = gm.name; g.font = 'bold 17px Georgia'; while (g.measureText(nm).width > cw - 64 && nm.length > 4) nm = nm.slice(0, -2);
      if (nm !== gm.name) nm = nm.trim() + '…';
      this.text(g, nm, x + 44, y + 22, 17, hid ? '#c8a0b0' : '#fff', 'left', 'bold', null);
      this.text(g, `${gm.type || ''} · ${gm.mode === '2v2' ? '2 vs 2' : gm.mode === '1v3' ? '1 vs 3' : gm.mode === 'duel' ? 'Duel' : 'FFA'}`, x + 44, y + 40, 12, hid ? '#a08090' : '#b8a8ee', 'left', '', null);
      this.text(g, hid ? '🙈' : '👁️', x + 22, y + 32, 20, '#fff', 'center', '', null);
      if (hid) { g.strokeStyle = 'rgba(255,120,150,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 44, y + 17); g.lineTo(x + 44 + Math.min(cw - 64, g.measureText(nm).width), y + 17); g.stroke(); }
      this.hit(x, y, cw, ch, () => { H.sel = idx; toggle(gm); }, () => { H.sel = idx; });
    });
    // scroll bar
    const tr = Math.ceil(n / cols), vh = rows * (ch + 6) - 6;
    g.fillStyle = 'rgba(255,255,255,0.12)'; this.rr(g, 1262, y0, 8, vh, 4); g.fill();
    g.fillStyle = '#ffcc33'; this.rr(g, 1262, y0 + vh * (top / cols) / tr, 8, Math.max(20, vh * rows / tr), 4); g.fill();
    if (H.note && this.t - H.noteT < 3) this.text(g, H.note, 640, 664, 19, H.note.startsWith('Can') ? '#ff9a9a' : '#9af0a0', 'center', 'bold');
    this.hints(g, [['A', 'Hide / show'], ['X', '◀ Page'], ['Y', 'Page ▶'], ['B', 'Back']]);
    if (this.any('a') && list[H.sel]) toggle(list[H.sel]);
    if (this.any('b')) { this.go('settings'); this.sel = 8; }
  },
  scr_controls(g) {
    const C = this.ctlS || (this.ctlS = { seat: 0, row: 0, listen: null }), i = C.seat, acts = Input.ACTIONS, rows = acts.length + 1, DIR = ['up', 'down', 'left', 'right'];
    const NAME = { up: '⬆ Up', down: '⬇ Down', left: '⬅ Left', right: '➡ Right', a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', start: 'Start', select: 'Select' };
    this.text(g, `🎮 Controls · ◀ Player ${i + 1} ▶`, 640, 54, 38, '#ffe680');
    this.text(g, 'A: set a new key / button · X: add an extra key · Y: clear the keys · Esc or wait cancels', 640, 86, 16, '#d8ccff', 'center', '', null);
    const note = m => { C.note = m; C.noteT = this.t; };
    // put keyboard key `code` on this seat's action, taking it off anything else that used it
    const bindKey = (act, code, add) => {
      let took = '';
      const cur = (Input.maps[i][act] || []).filter(c => c !== code);
      Input.maps.forEach((m, si) => acts.forEach(a2 => { if ((si !== i || a2 !== act) && (m[a2] || []).includes(code)) { m[a2] = m[a2].filter(c => c !== code);
        // that slot would be left with no key: it gets the key this one is giving up (a swap)
        if (!m[a2].length && !add && cur.length) { m[a2] = [cur[0]]; took = `swapped with P${si + 1} ${NAME[a2]}, now ${Input.keyLabel(cur[0])}`; } else took = `taken off P${si + 1} ${NAME[a2]}`; } }));
      Input.maps[i][act] = add ? cur.concat([code]).slice(-3) : [code]; Input.saveControls();
      note(`${Input.keyLabel(code)} → P${i + 1} ${NAME[act]}${took ? ` (${took})` : ''}`);
    };
    const bindPad = (act, k) => {
      const pm = Input.padMaps[i], other = Object.keys(pm).find(a2 => a2 !== act && pm[a2] === k), old = pm[act];
      pm[act] = k; if (other) pm[other] = old; Input.saveControls();
      note(`${Input.PADNAMES[k] || '#' + k} → P${i + 1} ${NAME[act]}${other ? ` (swapped with ${NAME[other]})` : ''}`);
    };
    const held = () => Input.pads().flatMap(p => p.buttons.map((b, n) => b.pressed ? n : -1)).filter(n => n >= 0);
    if (C.listen !== null) {
      const act = acts[C.listen];
      if (this.t - C.listenT > 8) { C.listen = null; note('Cancelled — nothing changed'); }
      else if (Input.lastKey) { const code = Input.lastKey; Input.lastKey = null; if (code === 'Escape') { C.listen = null; note('Cancelled — nothing changed'); } else { bindKey(act, code, C.add); Sfx.tone(880, 0.1, 'triangle', 0.07); C.listen = null; } }
      else if (!DIR.includes(act)) { const now = held(), k = now.find(n => !(C.padPrev || []).includes(n) && n < 12); if (k !== undefined) { bindPad(act, k); Sfx.tone(880, 0.1, 'triangle', 0.07); C.listen = null; } }
      if (C.listen !== null) C.padPrev = held(); else C.cool = this.t;
    } else if (this.t - (C.cool || 0) > 0.25) {
      if (this.any('left')) C.seat = (C.seat + 3) % 4; if (this.any('right')) C.seat = (C.seat + 1) % 4;
      if (this.any('up')) C.row = (C.row + rows - 1) % rows; if (this.any('down')) C.row = (C.row + 1) % rows;
      const start = add => { C.listen = C.row; C.add = add; C.listenT = this.t; Input.lastKey = null; C.padPrev = held(); };
      if (this.any('a')) { if (C.row === acts.length) { Input.resetControls(i); Sfx.tone(600, 0.1, 'triangle', 0.06); note(`Player ${i + 1} is back to the default controls`); } else start(false); }
      else if (this.any('x') && C.row < acts.length) start(true);
      else if (this.any('y') && C.row < acts.length) { Input.maps[i][acts[C.row]] = []; Input.saveControls(); note(`P${i + 1} ${NAME[acts[C.row]]}: keyboard keys cleared`); }
      else if (this.any('b')) { this.go('settings'); return; }
    }
    this.panel(g, 220, 100, 840, 556);
    this.text(g, 'Action', 300, 132, 18, '#ffe680', 'left'); this.text(g, 'Keyboard', 610, 132, 18, '#ffe680'); this.text(g, 'Gamepad', 900, 132, 18, '#ffe680');
    acts.forEach((a, k) => {
      const y = 140 + k * 31, on = C.row === k;
      if (on) { g.fillStyle = C.listen === k ? 'rgba(255,90,90,0.4)' : 'rgba(255,204,51,0.3)'; this.rr(g, 250, y + 1, 780, 28, 10); g.fill(); }
      this.text(g, NAME[a], 300, y + 21, 17, '#fff', 'left', 'bold', null);
      const keys = (Input.maps[i][a] || []).map(c => Input.keyLabel(c)).join(' / ') || '— none —';
      this.text(g, C.listen === k ? `press a key${DIR.includes(a) ? '' : ' or button'}… (${Math.max(0, Math.ceil(8 - (this.t - C.listenT)))})` : keys, 610, y + 21, 17, keys === '— none —' && C.listen !== k ? '#ff9a9a' : '#fff', 'center', '', null);
      this.text(g, DIR.includes(a) ? 'stick / d-pad' : (Input.PADNAMES[Input.padMaps[i][a]] || '#' + Input.padMaps[i][a]), 900, y + 21, 17, '#8fe0ff', 'center', '', null);
      this.hit(250, y, 780, 31, () => { C.row = k; C.listen = k; C.add = false; C.listenT = this.t; Input.lastKey = null; C.padPrev = held(); });
    });
    const y = 140 + acts.length * 31; if (C.row === acts.length) { g.fillStyle = 'rgba(255,204,51,0.3)'; this.rr(g, 250, y + 1, 780, 28, 10); g.fill(); }
    this.text(g, '↺ Reset this player to the defaults', 640, y + 21, 17, '#ffe680', 'center', 'bold', null);
    if (C.note && this.t - C.noteT < 3) this.text(g, C.note, 640, 648, 17, '#7cf06a', 'center', 'bold', null);
    this.hints(g, [['A', 'Set'], ['X', 'Add key'], ['Y', 'Clear'], ['B', 'Back']]);
  },
};
