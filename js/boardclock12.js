'use strict';
// 🕰️ Clocktower Night — TWELVE hour paths, one for every number on the clock.
//  • The ring is a clock face: every hour (I … XII) has its own path from the ring into the Clock Heart in the middle.
//  • The two HANDS are the doors: only the hour the HOUR hand points at and the hour the MINUTE hand points at are open.
//    Walk in through one hand and out through the other — straight across the clock.
//  • Every round the hour hand ticks 1–3 hours on, the minute hand spins to a random hour.
//  • The hour hand's quarter of the ring pays ×3 on blue spaces; landing on the hour space the hour hand points at
//    ("on the hour!") pays 10 coins.
//  • When the hour hand reaches XII: MIDNIGHT — for that round blue spaces cost coins and red spaces pay.
//  • Clock Heart (centre): land there and set the minute hand to any hour — then you're flung out through that door.
(() => {
  const M = BD.MAPS.clock; if (!M) return;
  const CX = 1400, CY = 825, RX = 1080, RY = 650;
  const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  // ring anchors for the hours: anchor j sits at hour (11 + j) % 12 → XI, XII, I, II, … X
  const ANCH = [1, 4, 7, 11, 14, 17, 21, 24, 27, 31, 34, 37], HOUR_AT = j => (11 + j) % 12, ANCH_OF = h => ANCH[(h + 1) % 12];
  const angH = h => -Math.PI / 2 + h * Math.PI / 6;
  const E = (a, k = 1) => ({ x: CX + Math.cos(a) * RX * k, y: CY + Math.sin(a) * RY * k });
  const S = id => BD.spaces[id];
  let HS = [], HUB = -1; // hour spaces by hour, the hub

  Object.assign(BD.SPACE, { heart: { name: 'Clock Heart', col: '#ffd060', dark: '#8a5a0a', icon: '💛', desc: 'Clocktower: set the minute hand to ANY hour — and get flung out through that door.' } });

  function geometry() {
    // ring: 40 spaces spread between the 12 hour anchors
    for (let j = 0; j < 12; j++) { const a = ANCH[j], b = ANCH[(j + 1) % 12] + (j === 11 ? 40 : 0), A1 = angH(HOUR_AT(j)), A2 = A1 + Math.PI / 6;
      for (let i = a; i < b; i++) { const p = E(A1 + (i - a) / (b - a) * (A2 - A1)); const id = i % 40; S(id).x = p.x; S(id).y = p.y; S(id).nx = [(id + 1) % 40]; delete S(id).fork; } }
    BD.HOLDS.forEach((h, k) => { const p = E(angH(HOUR_AT(0)) - Math.PI / 12 + k * Math.PI / 2, 1.3); h.x = p.x; h.y = p.y; });
    // hour spaces + the heart, from the 20 inner-path spaces
    const ids = BD.BRANCHES.flatMap(B => B.ids); HS = [];
    for (let h = 0; h < 12; h++) { const id = ids[h], s = S(id), p = E(angH(h), 0.56); s.x = p.x; s.y = p.y; s.hidden = false; s.junction = false; s.hour = h; s.nx = []; s.backTo = ANCH_OF(h); HS[h] = id;
      s.pathLabel = `🕐 In through the ${ROMAN[h]} door → the Clock Heart`; }
    HUB = ids[12]; Object.assign(S(HUB), { x: CX, y: CY, hidden: false, type: 'heart', junction: true });
    for (let k = 13; k < 20; k++) { S(ids[k]).hidden = true; S(ids[k]).nx = []; }
    HS.forEach(id => { S(id).nx = [HUB]; });
    BD.BRANCHES.forEach(B => { B.off = true; });
    // what each hour path holds
    const T = R.shuffle(['gear', 'rewind', 'cuckoo', 'pendulum', 'hourglass', 'cuckoo', 'item', 'blue', 'blue', 'red', 'hourglass', 'gear']); HS.forEach((id, h) => { S(id).type = T[h]; });
    ANCH.forEach(a => { S(a).pathLabel = null; });
  }
  // open the two doors the hands point at
  function doors(G) {
    const C = G.clock; ANCH.forEach(a => { S(a).nx = [(a + 1) % 40]; S(a).junction = false; delete S(a).pathLabel; });
    const open = [...new Set([C.hour, C.min])];
    open.forEach(h => { const a = ANCH_OF(h); S(a).nx = [(a + 1) % 40, HS[h]]; S(a).junction = true; });
    S(HUB).nx = open.map(h => ANCH_OF(h)); HS.forEach((id, h) => { S(id).noRoad = !open.includes(h); }); S(HUB).backTo = ANCH_OF(C.hour);
    open.forEach(h => { S(ANCH_OF(h)).pathLabel = `🕐 Out through the ${ROMAN[h]} door → ${Board.area ? Board.area(Math.floor(ANCH_OF(h) / 10)) : 'the ring'}`; });
    C.side = Math.floor(ANCH_OF(C.hour) / 10);
  }

  const su0 = M.setup;
  M.setup = function (G) {
    su0.call(this, G);
    geometry();
    const h = R.int(1, 11); G.clock = { hour: h, min: (h + R.int(3, 8)) % 12, aH: angH(h), aM: angH(h), flip: false, side: 0 };
    G.clock.aM = angH(G.clock.min); doors(G); G.guard = [null, null, null, null];
  };
  M.blurb = 'Twelve hour paths, one for every number on the clock — the two hands are the doors. In through one hand, out through the other!';

  // ---------------------------------------------------------------- the clock ticks at the end of each round
  M.roundEnd = async function (G) {
    const C = G.clock, say = (a, b, ms) => Board.banner(a, b, ms, false, { all: true });
    const was = C.hour; C.hour = (C.hour + R.int(1, 3)) % 12; let m = R.int(0, 11); if (m === C.hour) m = (m + 6) % 12; C.min = m;
    const passed = C.hour < was || C.hour === 0; C.flip = passed; Sfx.tone(880, 0.3, 'sine', 0.05); Sfx.tone(660, 0.3, 'sine', 0.05, 0, 0.3);
    doors(G);
    await say(`🕰️ Tick-tock! Hour hand → ${ROMAN[C.hour]}, minute hand → ${ROMAN[C.min]}`, `The ${ROMAN[C.hour]} and ${ROMAN[C.min]} doors are open. Blue spaces in ${Board.area(C.side)} pay ×3.`, 2200);
    if (C.flip) { for (let k = 0; k < 3; k++) Sfx.tone(392, 0.6, 'sine', 0.06, 0, k * 0.4); await say('🔔 MIDNIGHT!', 'The hour hand passed XII — for one round blue spaces COST coins and red spaces GIVE coins!', 2600); }
    if (G.banks && G.banks.includes(C.side) && C.side !== G.starBank) { G.starBank = C.side; G.nextBank = C.side; Board.ui.starHop = { t: 0 }; Sfx.whoosh(); await say('⭐ The star follows the hour hand…', `…to the ${BD.BANK_NAMES[C.side]}!`, 1800); Board.ui.starHop = null; }
  };

  // ---------------------------------------------------------------- landing on the hour spaces / the heart
  const pre0 = M.preLand;
  M.preLand = async function (G, i, s) {
    const C = G.clock, p = G.P(i), say = (a, b, ms) => Board.banner(a, b, ms, false, { who: i });
    if (s.hour !== undefined && s.hour === C.hour) { G.gain(i, 10); Sfx.star(); await say(`🔔 ON THE HOUR! ${ROMAN[s.hour]} o'clock`, `${p.name} lands right where the hour hand points: +10 coins!`, 1700); }
    if (s.type === 'heart') {
      const opts = ROMAN.map((r, h) => ({ label: `🕐 ${r}${h === C.hour ? ' (hour hand)' : h === C.min ? ' (minute hand)' : ''}`, value: h, desc: `Fly out to ${Board.area(Math.floor(ANCH_OF(h) / 10))}.` }));
      const target = G.starBank * 10 + 5, bot = () => ROMAN.map((_, h) => h).sort((a, b) => BD.dist(ANCH_OF(a), target) - BD.dist(ANCH_OF(b), target))[0];
      const h = await Board.ask(i, '💛 The Clock Heart — set the minute hand to any hour', opts, bot);
      C.min = h; doors(G); p.pos = ANCH_OF(h); Sfx.whoosh(true); Board.snap(i);
      await say(`💛 The minute hand swings to ${ROMAN[h]}!`, `${p.name} is flung out through the ${ROMAN[h]} door — and that door stays open.`, 1800); return;
    }
    if (s.type === 'gear') { const to = ANCH_OF(C.hour); p.pos = to; Sfx.whoosh(true); Board.snap(i); await say('⚙️ Clock gear!', `${p.name} is warped to the hour hand — ${ROMAN[C.hour]} o'clock.`, 1700); return; }
    return pre0 ? pre0.call(this, G, i, s) : undefined;
  };

  // ---------------------------------------------------------------- the centre: a big clock face whose hands point at real paths
  M.centre = function (g, G, t, cx, cy) {
    const C = G.clock, ease = (a, b) => a + ((((b - a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) * 0.06;
    C.aH = ease(C.aH, angH(C.hour)); C.aM = ease(C.aM, angH(C.min));
    const R0 = 300; g.save(); g.translate(cx, cy);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(14, 26, R0 + 40, R0 * 0.92 + 30, 0, 0, 7); g.fill();
    // brass rim
    const rim = g.createLinearGradient(-R0, -R0, R0, R0); rim.addColorStop(0, '#ffe8a0'); rim.addColorStop(0.5, '#c8901a'); rim.addColorStop(1, '#7a4a0a'); g.fillStyle = rim; g.beginPath(); g.ellipse(0, 0, R0 + 34, (R0 + 34) * 0.9, 0, 0, 7); g.fill();
    const face = g.createRadialGradient(-60, -80, 30, 0, 0, R0); face.addColorStop(0, '#fffdf2'); face.addColorStop(1, C.flip ? '#ffd0e0' : '#f2e2b8'); g.fillStyle = face; g.beginPath(); g.ellipse(0, 0, R0, R0 * 0.9, 0, 0, 7); g.fill();
    g.strokeStyle = '#3a2a10'; g.lineWidth = 4; g.stroke();
    // ticks + numerals (the open hours glow)
    for (let h = 0; h < 12; h++) { const a = angH(h), on = h === C.hour || h === C.min, x = Math.cos(a) * (R0 - 50), y = Math.sin(a) * (R0 - 50) * 0.9;
      if (on) { const gl = g.createRadialGradient(x, y, 4, x, y, 52); gl.addColorStop(0, h === C.hour ? 'rgba(255,190,40,0.9)' : 'rgba(90,170,255,0.85)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, 52, 0, 7); g.fill(); }
      g.font = `900 ${on ? 40 : 34}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? '#1a1040' : '#4a3a20'; g.fillText(ROMAN[h], x, y);
      g.strokeStyle = '#3a2a10'; g.lineWidth = 5; g.beginPath(); g.moveTo(Math.cos(a) * (R0 - 10), Math.sin(a) * (R0 - 10) * 0.9); g.lineTo(Math.cos(a) * (R0 - 22), Math.sin(a) * (R0 - 22) * 0.9); g.stroke(); }
    // hands
    const hand = (a, len, w, col) => { g.save(); g.scale(1, 0.9); g.rotate(a); g.fillStyle = col; g.strokeStyle = '#1a1040'; g.lineWidth = 3; g.beginPath(); g.moveTo(-26, -w * 0.6); g.lineTo(len - 30, -w); g.lineTo(len, 0); g.lineTo(len - 30, w); g.lineTo(-26, w * 0.6); g.closePath(); g.fill(); g.stroke(); g.restore(); };
    hand(C.aM, R0 - 70, 9, '#3a6ae8'); hand(C.aH, R0 - 130, 15, '#e8a020');
    g.fillStyle = '#1a1040'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill();
    g.font = '900 22px Arial'; g.textAlign = 'center'; g.fillStyle = C.flip ? '#e8305a' : '#6a4a10'; g.fillText(C.flip ? '🔔 MIDNIGHT!' : 'CLOCKTOWER', 0, R0 * 0.9 - 90);
    g.restore();
  };
  // faint roads for the closed hours, glowing roads + "OPEN" signs for the two doors, numerals beside every hour path
  M.under = function (g, G, t) {
    const C = G.clock;
    for (let h = 0; h < 12; h++) { const a = S(ANCH_OF(h)), s = S(HS[h]), hub = S(HUB), on = h === C.hour || h === C.min;
      g.save(); g.lineCap = 'round';
      if (!on) { g.setLineDash([18, 16]); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 16; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(s.x, s.y); g.stroke(); g.setLineDash([]); }
      else { g.strokeStyle = h === C.hour ? `rgba(255,200,60,${0.45 + 0.2 * Math.sin(t * 4)})` : `rgba(90,170,255,${0.45 + 0.2 * Math.sin(t * 4)})`; g.lineWidth = 90; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(s.x, s.y); g.lineTo(hub.x, hub.y); g.stroke(); }
      const dx = s.x - CX, dy = s.y - CY, l = Math.hypot(dx, dy) || 1, bx = s.x - dy / l * 92, by = s.y + dx / l * 92;
      g.fillStyle = on ? (h === C.hour ? '#ffcf4a' : '#7ab8ff') : 'rgba(30,22,70,0.85)'; g.beginPath(); g.arc(bx, by, 34, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
      g.font = '900 24px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? '#1a1040' : '#fff'; g.fillText(ROMAN[h], bx, by + 1);
      if (on) { g.font = '900 20px Arial'; g.lineWidth = 5; g.strokeStyle = 'rgba(20,10,40,0.9)'; const lab = h === C.hour ? 'OPEN · HOUR HAND' : 'OPEN · MINUTE HAND'; g.strokeText(lab, a.x - dx / l * 120, a.y - dy / l * 120); g.fillStyle = '#fff'; g.fillText(lab, a.x - dx / l * 120, a.y - dy / l * 120); }
      g.restore(); }
  };
  M.props = [];

  // ---------------------------------------------------------------- forecast + guide
  const fc0 = Board.forecast;
  Board.forecast = function (G) { let f = fc0.call(this, G); if (!G || !G.clock || G.map !== 'clock') return f; const C = G.clock;
    f = f.filter(x => !/^🕰️|^🔔 Midnight/.test(x)); f.unshift(`🕰️ Open doors: ${ROMAN[C.hour]} (hour hand) & ${ROMAN[C.min]} (minute hand) — in one, out the other`);
    if (C.hour >= 9) f.push('🔔 Midnight soon — when the hour hand passes XII, blue and red swap for a round'); return f; };
  const gp0 = Board.guidePages;
  Board.guidePages = G => { let P = gp0(G); if (!G || G.map !== 'clock') return P;
    P = P.filter(p => !['Clocktower Night', 'The clock hand', 'Midnight Chime', 'Paths, guardians & banks'].includes(p[1]));
    return [['🕰️', 'Clocktower Night', 'The ring is a clock face. Every hour, I to XII, has its own path into the Clock Heart in the middle.'],
      ['🚪', 'The hands are the doors', 'Only the two hours the hands point at are open (gold = hour hand, blue = minute hand). Walk in one door and out the other — right across the clock.'],
      ['⏱️', 'Tick-tock', 'Every round the hour hand moves 1–3 hours and the minute hand spins to a random hour. Blue spaces in the hour hand\'s quarter pay ×3, and landing ON the hour hand\'s hour space pays 10.'],
      ['🔔', 'Midnight', 'When the hour hand passes XII, for one round blue spaces COST coins and red spaces GIVE coins.'],
      ['💛', 'The Clock Heart', 'Land in the centre and set the minute hand to ANY hour — you fly out through that door, and it stays open.']].concat(P); };
})();
