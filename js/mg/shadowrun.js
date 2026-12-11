'use strict';
// ======================================================================================================
// SHADOW RUN — a stealth marathon duel: four long levels (Warehouse → Train Yard → Laser Lab → Rooftop Vault).
// Both players sneak through their own copy of the same building; first out of the Rooftop Vault wins.
//  • DOWN drops you into a crawl, UP stands you back up (crawl through vents, under laser beams, hide behind crates)
//  • UP at a dark doorway: step inside and vanish. When a guard walks past, B drags him in — gone for good.
//  • B from BEHIND knocks a guard out (but the body stays — other guards who find it go on alert)
//  • A jumps (and grabs ceiling pipes); a hard landing makes noise that turns heads
//  • fuse boxes (B) kill a room's lights — and its cameras — for a while
//  • the night train: its windows sweep light across the whole yard. Hear the horn, get behind a pillar.
//  • guards (flashlights), dogs (they smell you), heavies (too big to knock out — drag them), drones (spotlights),
//    cameras, blinking lasers, fixed chest-high beams, rooftop searchlights
(() => {
  const SFY = 300, SPIPE = 118, STRIP = 340, CEIL = 40;
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };
  const ESP = { guard: 55, heavy: 40, dog: 92, drone: 70 };
  let S0 = { t: 0 };

  // ---------------------------------------------------------------- rooms: little set-pieces the levels are built from
  const ROOMS = {
    intro(L, x) { const z = L.zones.length; L.zones.push([x + 380, x + 980]); L.lamps.push([x + 660, z]); L.crates.push([x + 260, 60, 56]); L.doors.push(x + 560); L.en.push(['guard', x + 470, x + 900]); return x + 1000; },
    guardDoor(L, x) { L.valves.push({ x: x + 420, t: 0 }); L.doors.push(x + 200, x + 640); L.en.push(['guard', x + 90, x + 740, 1]); return x + 860; },
    crateHop(L, x) { L.ammo.push([x + 240, false]); L.crates.push([x + 150, 70, 56], [x + 240, 70, 100], [x + 330, 70, 56], [x + 560, 60, 56]); L.doors.push(x + 440); L.en.push(['guard', x + 60, x + 520]); return x + 700; },
    dark(L, x) { const z = L.zones.length; L.zones.push([x + 80, x + 760]); L.lamps.push([x + 280, z], [x + 580, z]); L.boxes.push([x + 40, z]); L.en.push(['guard', x + 330, x + 470], ['guard', x + 500, x + 760, 1]); L.doors.push(x + 480); return x + 860; },
    pipes(L, x) { L.cargo.push({ x: x + 360, st: 0, ft: 0 }); L.pipes.push([x + 100, x + 620]); L.en.push(['guard', x + 80, x + 640], ['guard', x + 120, x + 600, 1]); return x + 740; },
    vent(L, x) { L.crates.push([x + 200, 60, 56]); L.cams.push([x + 330, 0]); L.vents.push([x + 400, x + 580]); L.cams.push([x + 700, 1.4]); return x + 820; },
    dogs(L, x) { L.ammo.push([x + 400, false]); L.doors.push(x + 230, x + 560); L.crates.push([x + 400, 64, 80]); L.en.push(['dog', x + 100, x + 680]); return x + 780; },
    train(L, x) { L.trains.push({ a: x + 30, b: x + 900, T: 8.5, ph: R.range(0, 8) }); [130, 310, 490, 670, 860].forEach(d => L.pillars.push(x + d)); L.doors.push(x + 580); L.en.push(['guard', x + 380, x + 760]); return x + 960; },
    lasersB(L, x) { L.lasers.push([x + 140, 0, 'blink'], [x + 300, 0.9, 'blink'], [x + 460, 1.8, 'blink']); L.doors.push(x + 380); return x + 580; },
    lasersH(L, x) { L.lasers.push([x + 160, 0, 'high'], [x + 300, 0, 'high']); L.vents.push([x + 400, x + 540]); L.crates.push([x + 600, 60, 56]); L.cams.push([x + 720, 0.6]); L.lasers.push([x + 860, 0, 'high']); return x + 960; },
    drone(L, x) { L.ammo.push([x + 370, false]); L.doors.push(x + 220, x + 520); L.en.push(['drone', x + 100, x + 660]); L.crates.push([x + 370, 60, 56]); return x + 760; },
    heavy(L, x) { const z = L.zones.length; L.zones.push([x + 40, x + 760]); L.lamps.push([x + 200, z]); L.cargo.push({ x: x + 430, st: 0, ft: 0 }); L.doors.push(x + 270, x + 580); L.en.push(['heavy', x + 120, x + 700]); return x + 800; },
    search(L, x) { L.ammo.push([x + 500, false]); L.search.push({ a: x + 60, b: x + 760, sp: R.range(0.55, 0.75), ph: R.range(0, 6) }); L.crates.push([x + 220, 64, 56], [x + 500, 64, 56]); L.pillars.push(x + 360, x + 660); return x + 860; },
    mix(L, x) { L.valves.push({ x: x + 610, t: 0 }); L.doors.push(x + 300); L.crates.push([x + 420, 60, 56]); L.cams.push([x + 560, 2]); L.en.push(['guard', x + 150, x + 450], ['dog', x + 620, x + 840, 1]); L.doors.push(x + 720); return x + 940; },
  };
  const LEVELS = [
    { name: 'Warehouse', icon: '📦', rooms: ['intro', 'guardDoor', 'crateHop', 'dark', 'pipes', 'vent', 'dogs'] },
    { name: 'Train Yard', icon: '🚆', rooms: ['train', 'dogs', 'crateHop', 'train', 'dark', 'mix', 'train'] },
    { name: 'Laser Lab', icon: '🔬', rooms: ['lasersB', 'guardDoor', 'lasersH', 'drone', 'heavy', 'lasersB', 'drone'] },
    { name: 'Rooftop Vault', icon: '🌃', rooms: ['search', 'heavy', 'train', 'drone', 'search', 'lasersH', 'heavy', 'search'] },
  ];
  function build(lv) {
    const L = { lv, doors: [], crates: [], vents: [], pipes: [], lasers: [], cams: [], en: [], zones: [], lamps: [], boxes: [], trains: [], pillars: [], search: [], cps: [], cargo: [], valves: [], ammo: [] };
    let x = 80; for (const r of LEVELS[lv].rooms) { L.cps.push(x); x = ROOMS[r](L, x); }
    L.len = x + 80; hidden(L); return L;
  }
  // things only the night-vision goggles show: tripwires, invisible IR beams, secret floor hatches, hidden dart caches
  let HID = {};
  function hidden(L) {
    if (HID[L.lv]) { const H = HID[L.lv]; L.trips = H.trips.map(q => q.slice()); L.ir = H.ir.slice(); L.hatch = H.hatch.map(q => q.slice()); H.cache.forEach(x => L.ammo.push([x, false, true])); return; }
    L.trips = []; L.ir = []; L.hatch = [];
    const ends = L.cps.slice(1).concat([L.len - 80]);
    const free = x => !L.doors.some(d => Math.abs(d - x) < 60) && !L.crates.some(([cx, w]) => Math.abs(cx - x) < w / 2 + 40) && !L.vents.some(([a, b]) => x > a - 60 && x < b + 60)
      && !L.lasers.some(z => Math.abs(z[0] - x) < 60) && !L.pillars.some(q => Math.abs(q - x) < 40) && !L.boxes.some(q => Math.abs(q[0] - x) < 40) && !L.ammo.some(q => Math.abs(q[0] - x) < 50)
      && !L.pipes.some(([a, b]) => x > a - 30 && x < b + 30) && !L.trips.some(q => Math.abs(q[0] - x) < 80) && !L.ir.some(q => Math.abs(q - x) < 80) && !L.hatch.some(h => Math.abs(h[0] - x) < 60 || Math.abs(h[1] - x) < 60);
    const spot = (a, b) => { for (let n = 0; n < 40; n++) { const x = R.range(a, b); if (free(x)) return x; } return null; };
    L.cps.forEach((a, r) => { const b = ends[r]; if (b - a < 300) return;
      if (!(L.lv === 0 && r === 0) && Math.random() < 0.6) { const x = spot(a + 120, b - 80); if (x !== null) L.trips.push([x, false]); }
      if (L.lv >= 2 && Math.random() < 0.5) { const x = spot(a + 100, b - 60); if (x !== null) L.ir.push(x); }
      if (Math.random() < 0.4) { const x = spot(a + 50, a + (b - a) * 0.35); if (x !== null && free(b - 30)) L.hatch.push([x, b - 30]); }
      if (Math.random() < 0.55) { const x = spot(a + 60, b - 60); if (x !== null) L.ammo.push([x, false, true]); } });
    HID[L.lv] = { trips: L.trips.map(q => q.slice()), ir: L.ir.slice(), hatch: L.hatch.map(q => q.slice()), cache: L.ammo.filter(q => q[2]).map(q => q[0]) };
  }
  const mkEnemies = L => L.en.map(([k, a, b, ph]) => ({ k, a, b, x: a + (b - a) * (ph ? 0.75 : 0.25), dir: ph ? -1 : 1, wait: 0, alive: true, body: false, inv: null, alarm: 0, see: 0, look: 0 }));
  // ---------------------------------------------------------------- world queries
  const crateAt = (L, x) => L.crates.find(([cx, w]) => x > cx - w / 2 - 6 && x < cx + w / 2 + 6);
  const crateTop = (L, x) => { const c = crateAt(L, x); return c ? SFY - c[2] : SFY; };
  const inVent = (L, x) => L.vents.some(([a, b]) => x > a - 12 && x < b + 12);
  const zoneOf = (L, x) => L.zones.findIndex(([a, b]) => x >= a && x <= b);
  const doorAt = (L, x, r = 26) => L.doors.find(d => Math.abs(d - x) < r);
  const laserOn = (Lz, t) => Lz[2] === 'high' || ((t + Lz[1]) % 2.8) < 1.5;
  const camAng = (C, t) => Math.PI / 2 + Math.sin(t * 0.6 + C[1]) * 0.75;
  const trainState = (T, t) => { const u = (t + T.ph) % T.T; return u < 2.4 ? { pass: true, u } : u > T.T - 1.8 ? { warn: true, u: u - T.T } : { u }; };
  const searchX = (Sl, t) => Sl.a + (Sl.b - Sl.a) * (0.5 + 0.5 * Math.sin(t * Sl.sp + Sl.ph));
  // cover from sweeping light (train windows, searchlights): a pillar's shadow, a doorway, or crawling right behind a crate
  const covered = (L, P, x) => P.hide || L.pillars.some(px => Math.abs(px - x) < 24) || (P.crawl && L.crates.some(([cx, w]) => Math.abs(cx - x) < w / 2 + 14));
  // a zone is dark while its fuse box is off, or once every lamp in it has been shot out
  const zDark = (P, z) => P.dark[z] > 0 || (P.L.lamps.some(l => l[1] === z) && P.L.lamps.every(l => l[1] !== z || l[2]));
  // a steam cloud anywhere between the two points (or around either) blocks the view
  const fogged = (L, a, b) => L.valves.some(v => v.t > 0 && v.x > Math.min(a, b) - 64 && v.x < Math.max(a, b) + 64);
  const CARGO_Y = 132;
  const enX = (E, ahead) => (ahead && !E.wait && E.alive && !E.body ? clamp(E.x + E.dir * ESP[E.k] * (E.alarm > 0 ? 1.6 : 1) * ahead, E.a, E.b) : E.x);

  MG.def({
    id: 'shadowrun', name: 'Shadow Run', type: 'Duel', mode: 'duel', dur: 0,
    controls: 'Move · DOWN prone / UP stand · UP at a dark doorway to hide · A jump · B takedown / drag in / fuse box / hatch · X sleep dart · Y night vision',
    rows: [['stick', 'Walk · DOWN = crawl, UP = stand up · UP at a dark doorway = hide inside'], ['a', 'Jump (and grab ceiling pipes) — landings are noisy!'], ['b', 'Hidden in a doorway: drag a passing enemy in · behind a guard: takedown · at a fuse box: lights out'], ['y', 'Night vision on / off — shows tripwires (jump them), hidden IR beams (crawl under), secret floor hatches (Ⓑ) and dart caches. Runs on a battery.'], ['x', 'Fire a sleep dart at what the green sight is on: guards, dogs, drones, lamps, cameras, cargo chains, steam valves — darts are limited!']],
    how: 'A stealth marathon in four long levels: Warehouse, Train Yard, Laser Lab and Rooftop Vault — first one out of the vault wins. Press DOWN to crawl (quiet, slow, fits through vents and under red beams, and you can hide behind crates) and UP to stand again. Press UP at a dark doorway to slip inside: nobody can see you there, and when a guard walks past you can grab him with B and drag him in for good. Sneak up behind a guard and B knocks him out — but other guards who find the body go on alert. Dogs smell you, heavies are too big to knock out (drag them!), drones shine a spotlight down. In the Train Yard listen for the horn: the passing train lights up the whole room, so get behind a pillar. Fuse boxes kill the lights and the cameras of a room for a while. X fires a sleep dart at whatever the green sight is on — but you only carry a few (pick up more on the way): put a guard or dog to sleep, knock a drone down, shoot out a lamp to make the room dark, blind a camera, snap the chain of a hanging crate onto whoever is under it, or burst a steam valve to hide in the cloud. Heavies take two darts. Get spotted and you go back to the last checkpoint. NIGHT VISION (Y): flip the goggles down to see what the naked eye can\'t — tripwires (jump over them or the alarm rings), hidden IR beams (crawl under), secret floor hatches (B drops you through to the end of the room) and hidden dart caches. The battery drains while it\'s on and recharges while it\'s off.',
    wins: 'First to escape the Rooftop Vault (level 4).',
    init(m, S) { S0 = S; HID = {}; S.on = DU.pair(m); S.t = 0; S.over = false; S.done = 0; S.p = S.on.map(() => this.fresh(0)); },
    fresh(lv) { const L = build(lv); return { lv, L, en: mkEnemies(L), x: 60, y: SFY, vy: 0, on: true, crawl: false, hang: false, hide: false, face: 1, alert: 0, cp: 60, best: 60, fin: 0, run: 0,
      dark: L.zones.map(() => 0), anim: null, grace: 1, card: 2.6, ay0: 0, fx: [], seenBy: null, caught: 0, kos: 0, drags: 0, spotted: 0, ammo: 3, shootT: 0, shot: null, st: 0, nv: false, bat: 1, hatchT: 0 }; },
    nextLevel(m, S, k) { const P = S.p[k], old = P; if (P.lv >= 3) { S.done++; P.fin = S.done; Sfx.star(); if (!S.over) { S.over = true; m.finish(this.score(m, S)); } return; }
      const N = this.fresh(P.lv + 1); N.kos = old.kos; N.drags = old.drags; N.spotted = old.spotted; N.ammo = Math.min(6, old.ammo + 1); N.bat = old.bat; N.nv = old.nv; S.p[k] = N; Sfx.star(); },
    // ---------------------------------------------------------------- who can see this spot (fill rate of the alert meter)
    vis(P, x, y, st, t, ahead = 0) {
      const L = P.L; if (st.hide || (st.crawl && inVent(L, x))) return { v: 0 };
      let v = 0, by = null; const crawl = st.crawl, hang = st.hang, cy = hang ? SPIPE + 40 : y - (crawl ? 12 : 34), lit = (() => { const z = zoneOf(L, x); return z < 0 || !zDark(P, z); })();
      const crateCover = ex => crawl && L.crates.some(([cx, w, h]) => h >= 40 && (cx - x) * (ex - cx) > 0 && Math.abs(cx - x) < w / 2 + 16);
      P.en.forEach(E => { if (!E.alive || E.body || E.anim) return; const ex = enX(E, ahead), dx = x - ex, al = E.alarm > 0 ? 1.3 : 1;
        if (fogged(L, x, ex)) return;
        if (E.k === 'drone') { if (!hang && Math.abs(dx) < 58 * al && !(crawl && L.crates.some(([cx, w]) => Math.abs(cx - x) < w / 2))) { v = Math.max(v, 3.2); by = E; } return; }
        if (hang) return;
        if (E.k === 'dog' && Math.abs(dx) < 64 && y > SFY - 20) { v = Math.max(v, 1.8); by = E; return; }
        const range = (E.k === 'heavy' ? 280 : E.k === 'dog' ? 170 : 250) * al;
        if (dx * E.dir <= 0 || Math.abs(dx) > range) return;
        if (Math.abs(cy - (SFY - 50)) > Math.abs(dx) * 0.38 + 26) return;
        if (crateCover(ex)) return;
        const z = zoneOf(L, ex), elit = lit && (z < 0 || !zDark(P, z));
        const r = elit ? (crawl ? 1.1 : 2.3) : (crawl ? 0 : 0.7); if (r > v) { v = r; by = E; } });
      L.cams.forEach(C => { const z = zoneOf(L, C[0]); if (C[2] || (z >= 0 && zDark(P, z)) || fogged(L, x, C[0])) return; if (crateCover(C[0])) return; const an = camAng(C, t + ahead), dx = x - C[0], dy = cy - 46, d = Math.hypot(dx, dy); if (d > 262) return; let da = Math.atan2(dy, dx) - an; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < 0.17) { v = Math.max(v, 2.6); by = by || 'cam'; } });
      L.trains.forEach(T => { if (x < T.a || x > T.b) return; const s = trainState(T, t + ahead); if (s.pass && !covered(L, Object.assign({}, P, st), x)) { v = Math.max(v, 5); by = 'train'; } });
      L.search.forEach(Sl => { if (Math.abs(searchX(Sl, t + ahead) - x) < 58 && !hang && !covered(L, Object.assign({}, P, st), x)) { v = Math.max(v, 4); by = 'search'; } });
      return { v, by };
    },
    noise(P, x, r) { P.en.forEach(E => { if (!E.alive || E.body || E.anim || E.k === 'drone' || Math.abs(E.x - x) > r) return; E.dir = Math.sign(x - E.x) || E.dir; E.inv = { x: clamp(x, E.a - 120, E.b + 120), t: 2.2 }; E.wait = 0; E.see = 0.6; }); },
    // ---------------------------------------------------------------- the world ticks
    tickEnemies(P, dt, t) {
      P.en.forEach(E => { E.ox = E.x; });
      P.en.forEach(E => { if (!E.alive) return;
        if (E.anim === 'dart' || E.anim === 'crash') { E.ft += dt; if (E.anim === 'dart' && E.ft >= 0.7) { E.anim = null; E.body = true; } if (E.anim === 'crash' && E.ft >= 0.8) { E.alive = false; P.fx.push({ k: 'spark', x: E.x, y: SFY - 10, t: 0 }); } return; }
        if (E.anim) return; if (E.body) return;
        E.alarm = Math.max(0, E.alarm - dt); E.see = Math.max(0, E.see - dt); const sp = ESP[E.k] * (E.alarm > 0 ? 1.6 : 1);
        if (E.inv) { const d = E.inv.x - E.x; if (Math.abs(d) > 4) { E.dir = Math.sign(d); E.x += E.dir * Math.min(Math.abs(d), sp * 1.3 * dt); } else { E.inv.t -= dt; E.look += dt; if (E.look > 0.7) { E.look = 0; E.dir *= -1; } if (E.inv.t <= 0) E.inv = null; } return; }
        if (E.x < E.a - 2 || E.x > E.b + 2) { E.dir = E.x < E.a ? 1 : -1; E.x += E.dir * sp * dt; return; }
        if (E.wait > 0) { E.wait -= dt; if (E.wait <= 0) E.dir *= -1; return; }
        E.x += E.dir * sp * dt; if ((E.dir > 0 && E.x >= E.b) || (E.dir < 0 && E.x <= E.a)) { E.x = clamp(E.x, E.a, E.b); E.wait = E.k === 'dog' ? 0.8 : 1.6; } });
      P.en.forEach(E => { E.mv = Math.abs(E.x - E.ox) > 0.01; }); // really moving this frame? (drives the walk cycle — no sliding)
      // a guard who spots a knocked-out body goes on alert
      P.en.forEach(E => { if (!E.alive || E.body || E.anim || E.k === 'drone' || E.k === 'dog' || E.alarm > 0) return;
        const B = P.en.find(Q => Q.body && !Q.found && (Q.x - E.x) * E.dir > 0 && Math.abs(Q.x - E.x) < 220); if (B) { B.found = true; E.alarm = 8; E.see = 1.5; E.inv = { x: B.x, t: 2 }; P.fx.push({ k: 'txt', x: E.x, y: SFY - 120, s: 'BODY FOUND', c: '#ffb030', t: 0 }); } });
    },
    update(m, S, dt) {
      S.t += dt; if (S.over) return; const t = S.t;
      S.p.forEach((P, k) => {
        const i = S.on[k], L = P.L, bot = m.bot(i);
        P.fx.forEach(f => { f.t += dt; }); P.fx = P.fx.filter(f => f.t < 1.2);
        P.dark = P.dark.map(d => Math.max(0, d - dt));
        P.L.valves.forEach(v => { v.t = Math.max(0, v.t - dt); });
        P.st += ((P.crawl ? 1 : 0) - P.st) * Math.min(1, dt * 14); P.shootT = Math.max(0, P.shootT - dt); if (P.shot) { P.shot.t += dt; if (P.shot.t > 0.5) P.shot = null; }
        P.L.cargo.forEach(c => { if (c.st !== 1) return; c.ft += dt; if (c.ft < 0.32) return; c.st = 2; const L2 = P.L;
          P.en.forEach(E => { if (E.alive && !E.body && !E.anim && E.k !== 'drone' && Math.abs(E.x - c.x) < 54) { E.anim = 'dart'; E.ft = 0; P.kos++; } });
          L2.crates.push([c.x, 56, 44]); if (Math.abs(P.x - c.x) < 34 && !P.hang) { P.y = SFY - 44; P.vy = 0; }
          this.noise(P, c.x, 220); P.fx.push({ k: 'dust', x: c.x, y: SFY, t: 0 }); if (!m.bot(S.on[k])) { Sfx.thud ? Sfx.thud() : Sfx.punch && Sfx.punch(); MGH.shake && MGH.shake(4); } });
        if (P.fin) return;
        P.hatchT = Math.max(0, P.hatchT - dt);
        // ---- Y: night vision on / off (runs on a battery that recharges while it's off)
        if (m.pressed(i, 'y')) { if (P.nv) { P.nv = false; if (!bot) Sfx.tone(420, 0.06, 'sine', 0.04, 200); } else if (P.bat > 0.08) { P.nv = true; if (!bot) Sfx.tone(900, 0.12, 'sine', 0.04, 1500); } else if (!bot) P.fx.push({ k: 'txt', x: P.x, y: P.y - 96, s: 'GOGGLES RECHARGING', c: '#8a9a8a', t: 0 }); }
        if (P.nv) { P.bat -= dt / 18; if (P.bat <= 0) { P.bat = 0; P.nv = false; if (!bot) Sfx.tone(300, 0.15, 'sine', 0.04, 120); } } else P.bat = Math.min(1, P.bat + dt / 24);
        if (P.card > 0) { P.card -= dt; return; }
        this.tickEnemies(P, dt, t);
        const a = m.axis(i), dn = a.y > 0.5 && P.ay0 <= 0.5, upE = a.y < -0.5 && P.ay0 >= -0.5; P.ay0 = a.y;
        // ---- caught: a short freeze, then back to the checkpoint
        if (P.caught > 0) { P.caught -= dt; if (P.caught <= 0) Object.assign(P, { x: P.cp, y: SFY, vy: 0, on: true, hang: false, crawl: false, hide: false, alert: 0, grace: 1.8, anim: null }); return; }
        P.grace = Math.max(0, P.grace - dt);
        // ---- busy with a takedown / drag animation
        if (P.anim) { const A = P.anim; A.t += dt;
          if (A.k === 'drag') { if (A.t >= 1.1) { A.E.alive = false; A.E.anim = null; P.anim = null; P.drags++; } }
          if (A.k === 'ko') { if (A.t >= 0.2 && !A.hit) { A.hit = true; if (!bot) { Sfx.punch && Sfx.punch(); MGH.shake && MGH.shake(3); } P.fx.push({ k: 'burst', x: A.E.x, y: SFY - 44, t: 0 }, { k: 'txt', x: A.E.x, y: SFY - 112, s: 'NEUTRALIZED', c: '#c8d0e0', t: 0 }); }
            P.x = A.x0 + P.face * 16 * Math.min(1, A.t / 0.2); if (A.t >= 0.85) { A.E.anim = null; A.E.body = true; P.anim = null; P.kos++; } }
          if (A.k === 'shrug') { if (A.t >= 0.7) { P.anim = null; } }
          return; }
        // ---- hiding in a doorway
        if (P.hide) {
          if (m.pressed(i, 'b')) { const E = P.en.filter(E => E.alive && !E.body && !E.anim && E.k !== 'drone' && Math.abs(E.x - P.hide) < 70).sort((p, q) => Math.abs(p.x - P.hide) - Math.abs(q.x - P.hide))[0];
            if (E) { E.anim = 'drag'; P.anim = { k: 'drag', t: 0, E, from: E.x, door: P.hide }; if (!bot) Sfx.punch && Sfx.punch(); MGH.shake && MGH.shake(3); return; } }
          if (dn || Math.abs(a.x) > 0.6) { P.x = P.hide + (Math.abs(a.x) > 0.6 ? Math.sign(a.x) * 6 : 0); P.hide = false; }
          return; }
        // ---- hanging from a pipe
        if (P.hang) { const pp = L.pipes.find(([x0, x1]) => P.x >= x0 - 2 && P.x <= x1 + 2); const sx = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0; P.x += sx * 100 * dt; if (sx) P.face = sx; P.run += Math.abs(sx) * 100 * dt;
          if (!pp || P.x < pp[0] || P.x > pp[1] || dn) { P.hang = false; P.on = false; P.vy = 0; P.y = SPIPE + 70; } }
        else {
          // stance toggles: DOWN = crawl, UP = stand (or slip into a doorway when standing)
          if (dn && P.on && !P.crawl) { P.crawl = true; if (!bot) Sfx.tone(300, 0.05, 'triangle', 0.03); }
          else if (upE && P.crawl) { if (inVent(L, P.x) || L.lasers.some(Lz => Lz[2] === 'high' && Math.abs(Lz[0] - P.x) < 14)) { if (!bot) MGH.pop('no room to stand!', 640, 40 + k * STRIP + 90, '#ffb030', 16); } else P.crawl = false; }
          else if (upE && !P.crawl && P.on) { const d = doorAt(L, P.x); if (d !== undefined) { P.hide = d; P.x = d; P.alert = Math.max(0, P.alert - 0.3); if (!bot) Sfx.tone(200, 0.08, 'sine', 0.04); return; } }
          const sx = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0, sp = P.crawl ? 78 : 165; if (sx) P.face = sx;
          let nx = clamp(P.x + sx * sp * dt, 20, L.len + 40);
          if (!P.crawl && inVent(L, nx) && !inVent(L, P.x)) nx = P.x;
          const top = crateTop(L, nx); if (top < P.y - 4) nx = P.x;
          P.run += Math.abs(nx - P.x); if (P.on) this.tripCheck(m, S, k, P.x, nx); P.x = nx;
          // running near a dog makes noise
          if (!P.crawl && sx && P.on) P.en.forEach(E => { if (E.alive && !E.body && E.k === 'dog' && !E.inv && Math.abs(E.x - P.x) < 120 && (P.x - E.x) * E.dir < 0) { this.noise(P, P.x, 130); } });
          if (P.on && m.pressed(i, 'a')) { const pp = L.pipes.find(([x0, x1]) => P.x > x0 && P.x < x1);
            if (pp && !P.crawl) { P.hang = true; P.y = SPIPE + 70; if (!bot) Sfx.tone(600, 0.05, 'triangle', 0.03); }
            else if (!P.crawl) { P.vy = -560; P.on = false; P.jt = 0; if (!bot) Sfx.tone(520, 0.05, 'triangle', 0.04, 300); } }
          if (!P.hang) { const py = P.y, vy0 = P.vy; P.vy += 1500 * dt; P.y += P.vy * dt; const gy = crateTop(L, P.x);
            if (P.y >= gy && py <= gy + 2) { P.y = gy; if (!P.on && vy0 > 420) this.noise(P, P.x, 150); P.vy = 0; P.on = true; } else if (P.y < gy - 1) P.on = false; else if (P.y > gy) { P.y = gy; P.vy = 0; P.on = true; } } }
        // ---- X: fire a sleep dart at whatever the sight is on (limited darts!)
        if (m.pressed(i, 'x') && !P.hang) this.fire(m, S, k);
        // ---- dart pickups
        L.ammo.forEach(A2 => { if (!A2[1] && Math.abs(A2[0] - P.x) < 22 && Math.abs(P.y - crateTop(L, A2[0])) < 6) { A2[1] = true; P.ammo = Math.min(6, P.ammo + 2); P.fx.push({ k: 'txt', x: A2[0], y: P.y - 80, s: '+2 DARTS', c: '#8affc0', t: 0 }); if (!bot) Sfx.coin ? Sfx.coin() : Sfx.tone(880, 0.08, 'sine', 0.05); } });
        // ---- B: takedown from behind, or a fuse box
        if (m.pressed(i, 'b') && !P.hang && P.nv && P.on) { const H = L.hatch.find(h => Math.abs(h[0] - P.x) < 28);
          if (H) { P.x = H[1]; P.y = SFY; P.vy = 0; P.crawl = true; P.st = 1; P.hatchT = 0.7; P.alert = 0; P.fx.push({ k: 'dust', x: H[1], y: SFY, t: 0 }, { k: 'txt', x: H[1], y: SFY - 90, s: 'THROUGH THE HATCH', c: '#8aff9a', t: 0 }); if (!bot) Sfx.tone(240, 0.2, 'triangle', 0.05, 120); return; } }
        if (m.pressed(i, 'b') && !P.hang) {
          const E = P.en.find(E => E.alive && !E.body && !E.anim && E.k !== 'drone' && Math.abs(E.x - P.x) < 50 && Math.sign(E.x - P.x) === P.face && E.dir === P.face && Math.abs(P.y - SFY) < 6);
          if (E && E.k === 'guard') { E.anim = 'ko'; P.anim = { k: 'ko', t: 0, E, x0: P.x }; P.crawl = false; P.st = 0; return; }
          if (E && E.k === 'heavy') { P.anim = { k: 'shrug', t: 0, E }; E.dir *= -1; E.see = 1; P.fx.push({ k: 'txt', x: E.x, y: SFY - 130, s: 'TOO HEAVY — use a doorway or 2 darts', c: '#ffb030', t: 0 }); return; }
          if (E && E.k === 'dog') { P.fx.push({ k: 'txt', x: E.x, y: SFY - 90, s: 'DOGS CAN\'T BE GRABBED — DART IT', c: '#ffb030', t: 0 }); E.dir *= -1; return; }
          const B = L.boxes.find(([bx]) => Math.abs(bx - P.x) < 34); if (B && !zDark(P, B[1])) { P.dark[B[1]] = 11; if (!bot) Sfx.tone(160, 0.2, 'square', 0.04, 60); P.fx.push({ k: 'txt', x: B[0], y: 150, s: 'LIGHTS OUT', c: '#8a9ad8', t: 0 }); } }
        // ---- lasers are instant
        for (const Lz of L.lasers) { if (Math.abs(P.x - Lz[0]) > 9 || !laserOn(Lz, t)) continue;
          if (Lz[2] === 'blink' && !P.hang) { this.caught(m, S, k, '⚡ LASER ALARM!'); return; }
          if (Lz[2] === 'high' && !P.crawl && !P.hang && P.y > SFY - 52) { this.caught(m, S, k, '⚡ BEAM TRIPPED — crawl under!'); return; } }
        for (const x of L.ir) if (Math.abs(P.x - x) < 9 && !P.crawl && !P.hang && P.y > SFY - 52) { this.caught(m, S, k, '⚡ HIDDEN IR BEAM — night vision shows them!'); return; }
        // ---- spotted?
        const V = this.vis(P, P.x, P.y, { crawl: P.crawl, hang: P.hang, hide: P.hide }, t);
        if (V.by && typeof V.by === 'object') V.by.see = 0.4;
        P.alert = V.v > 0 && P.grace <= 0 ? P.alert + V.v * dt * 0.62 : Math.max(0, P.alert - dt * 0.6);
        if (P.alert >= 1) { this.caught(m, S, k, V.by === 'train' ? '🚆 LIT UP BY THE TRAIN!' : V.by === 'search' ? '🔦 SEARCHLIGHT!' : V.by === 'cam' ? '📹 ON CAMERA!' : V.by && V.by.k === 'dog' ? '🐕 SNIFFED OUT!' : V.by && V.by.k === 'drone' ? '🛸 DRONE SPOTTED YOU!' : '❗ SPOTTED!', V.by); return; }
        L.cps.forEach(c => { if (P.x >= c && c > P.cp) { P.cp = c; P.fx.push({ k: 'txt', x: c, y: SFY - 70, s: 'CHECKPOINT', c: '#4aff8a', t: 0 }); } });
        P.best = Math.max(P.best, P.x);
        if (P.x >= L.len) this.nextLevel(m, S, k);
      });
      if (S.t > 900 && !S.over) { S.over = true; m.finish(this.score(m, S)); }
    },
    // what the sight is on: the nearest shootable thing in front of you (guards, dogs, drones, lamps, cameras, cargo, steam valves)
    aim(P) { const L = P.L, f = P.face, c = [];
      const add = (k, o, x, y) => { const d = (x - P.x) * f; if (d > 10 && d < 470) c.push({ k, o, x, y, d }); };
      P.en.forEach(E => { if (E.alive && !E.body && !E.anim) add('en', E, E.x, E.k === 'drone' ? 150 + Math.sin(S0.t * 2 + E.a) * 8 : E.k === 'dog' ? SFY - 26 : SFY - (E.k === 'heavy' ? 50 : 38)); });
      L.lamps.forEach(l => { if (!l[2]) add('lamp', l, l[0], CEIL + 20); });
      L.cams.forEach(C => { if (!C[2]) add('cam', C, C[0], 46); });
      L.cargo.forEach(o => { if (o.st === 0) add('cargo', o, o.x, CARGO_Y - 30); });
      L.valves.forEach(o => { if (o.t <= 0 && !o.used) add('valve', o, o.x, SFY - 76); });
      return c.sort((a, b) => a.d - b.d)[0]; },
    fire(m, S, k) { const P = S.p[k], i = S.on[k], bot = m.bot(i); if (P.shootT > 0 || P.anim || P.hide) return;
      if (P.ammo <= 0) { P.shootT = 0.4; if (!bot) Sfx.tone(140, 0.05, 'square', 0.03); P.fx.push({ k: 'txt', x: P.x, y: P.y - 96, s: 'EMPTY', c: '#aab', t: 0 }); return; }
      const T = this.aim(P), gy = P.y - (P.crawl ? 12 : 36), gx = P.x + P.face * (P.crawl ? 30 : 24);
      P.ammo--; P.shootT = 0.45; P.shot = { t: 0, x0: gx, y0: gy, x1: T ? T.x : P.x + P.face * 520, y1: T ? T.y : gy }; if (!bot) Sfx.tone(1400, 0.05, 'square', 0.03, 200);
      if (!T) return; const o = T.o;
      const say = (s2, c = '#ffe680') => P.fx.push({ k: 'txt', x: T.x, y: T.y - 30, s: s2, c, t: 0 });
      if (T.k === 'lamp') { o[2] = true; P.fx.push({ k: 'glass', x: T.x, y: T.y, t: 0 }); this.noise(P, T.x, 150); }
      else if (T.k === 'cam') { o[2] = true; P.fx.push({ k: 'spark', x: T.x, y: T.y, t: 0 }); say('CAMERA OFFLINE', '#c8d0e0'); }
      else if (T.k === 'cargo') { o.st = 1; o.ft = 0; }
      else if (T.k === 'valve') { o.t = 7; o.used = true; }
      else { const E = o; P.fx.push({ k: 'hit', x: T.x, y: T.y, t: 0 });
        if (E.k === 'drone') { E.anim = 'crash'; E.ft = 0; P.kos++; }
        else if (E.k === 'heavy' && (E.hp = (E.hp === undefined ? 2 : E.hp) - 1) > 0) { E.alarm = 4; E.see = 1; E.wait = 0; E.inv = { x: clamp(P.x, E.a - 120, E.b + 120), t: 1.6 }; say('RESISTED — ONE MORE DART', '#ffb030'); }
        else { E.anim = 'dart'; E.ft = 0; P.kos++; } } },
    tripCheck(m, S, k, x0, x1) { const P = S.p[k], L = P.L, bot = m.bot(S.on[k]);
      L.trips.forEach(tr => { if (tr[1] || !(Math.min(x0, x1) <= tr[0] && Math.max(x0, x1) >= tr[0])) return; tr[1] = true;
        P.en.forEach(E => { if (!E.alive || E.body || E.anim || Math.abs(E.x - tr[0]) > 700) return; E.alarm = 6; E.see = 1; E.wait = 0; if (E.k !== 'drone') E.inv = { x: clamp(tr[0], E.a - 120, E.b + 120), t: 2.6 }; });
        P.alert = Math.min(0.92, P.alert + 0.5); P.fx.push({ k: 'txt', x: tr[0], y: SFY - 100, s: '🔔 TRIPWIRE — ALARM!', c: '#ff6a4a', t: 0 }); if (!bot) { Sfx.tone(1200, 0.25, 'square', 0.04, 900); MGH.shake && MGH.shake(3); } }); },
    caught(m, S, k, why, by) { const P = S.p[k], i = S.on[k]; P.caught = 1.1; P.spotted++; P.why = why; P.alert = 1; P.hide = false; P.anim = null; if (by && typeof by === 'object') by.see = 1.2;
      if (!m.bot(i)) { Sfx.bad(); MGH.shake && MGH.shake(5); } },
    // ---------------------------------------------------------------- computer players
    bot(m, S, i, dt) {
      const v = m.vin[i]; v.a = false; v.b = false; v.x = false; v.y = false; v.ax = 0; v.ay = 0; const k = S.on.indexOf(i); if (k < 0) return; const P = S.p[k]; if (!P || P.fin || P.card > 0 || P.caught > 0 || P.anim) return;
      const L = P.L, t = S.t, B = (key) => { v[key] = !m.prev[i][key]; };
      // a tap on UP / DOWN needs a release frame in between
      if (P.bTap) { P.bTap = false; return; } const tap = d => { v.ay = d; P.bTap = true; };
      P.hes = (P.hes || 0) - dt; if (P.hes > 0) return; if (P.on && !P.hide && Math.random() < 0.0025 + k * 0.0015) { P.hes = R.range(0.2, 0.7); return; }
      const st = (o = {}) => Object.assign({ crawl: P.crawl, hang: P.hang, hide: false }, o);
      const risk = (x, o, ah) => this.vis(P, x, P.y, st(o), t, ah).v;
      // ---- in a doorway: grab whoever passes, then slip out when it's clear
      if (P.hide) { const E = P.en.find(E => E.alive && !E.body && !E.anim && E.k !== 'drone' && Math.abs(E.x - P.hide) < 62);
        if (E && Math.random() < 0.5) { B('b'); return; }
        const near = P.en.some(E => E.alive && !E.body && E.k !== 'drone' && Math.abs(E.x - P.x) < 300 && (P.x - E.x) * E.dir > 0) || P.en.some(E => E.alive && E.k === 'drone' && Math.abs(E.x - P.x) < 200);
        const sweep = L.trains.some(T => P.x > T.a && P.x < T.b && (trainState(T, t).pass || trainState(T, t).warn)) || L.search.some(Sl => Math.abs(searchX(Sl, t) - P.x) < 160);
        if (!near && !sweep && risk(P.x + 30, { crawl: false }, 0.6) === 0) { v.ax = 1; } return; }
      // ---- on a pipe: shuffle along, drop when it's safe below
      if (P.hang) { const pp = L.pipes.find(([x0, x1]) => P.x >= x0 - 2 && P.x <= x1 + 2); if (pp && P.x < pp[1] - 14) { v.ax = 1; return; } if (risk(P.x + 10, { hang: false, crawl: false }, 0.5) > 0) return; tap(1); return; }
      // ---- takedown / fuse box
      const ko = P.en.find(E => E.alive && !E.body && !E.anim && E.k === 'guard' && E.x - P.x > 0 && E.x - P.x < 44 && E.dir === 1 && !E.inv); if (ko && P.on && Math.abs(P.y - SFY) < 6) { P.face = 1; B('b'); return; }
      const bx = L.boxes.find(([x, z]) => Math.abs(x - P.x) < 28 && !zDark(P, z)); if (bx) { B('b'); return; }
      // ---- pipes over a patrol
      const pipe = L.pipes.find(([x0, x1]) => P.x > x0 + 4 && P.x < x0 + 40); if (pipe && P.on && P.en.some(E => E.alive && !E.body && E.x > pipe[0] - 60 && E.x < pipe[1])) { if (P.crawl) { tap(-1); return; } B('a'); return; }
      // ---- goggles: on when something hidden is near, off to recharge
      { const near = L.trips.some(tr => !tr[1] && tr[0] - P.x > -20 && tr[0] - P.x < 420) || L.ir.some(x => x - P.x > -20 && x - P.x < 420) || L.hatch.some(h => h[0] - P.x > -20 && h[0] - P.x < 420);
        if (near !== P.nv && (P.nv || P.bat > 0.3) && Math.random() < 0.08) { B('y'); return; } }
      if (P.nv && P.on) { const H = L.hatch.find(h => Math.abs(h[0] - P.x) < 20); if (H && P.useHatch !== H[0]) { P.useHatch = H[0]; if (Math.random() < 0.8) { B('b'); return; } } }
      if (P.nv && P.on) { const tw = L.trips.find(tr => !tr[1] && tr[0] - P.x > 10 && tr[0] - P.x < 36); if (tw) { if (P.crawl) { tap(-1); return; } B('a'); v.ax = 1; return; } }
      // ---- stance: crawl for vents and beams, and wherever being low keeps us hidden
      const needLow = L.vents.some(([a, b]) => P.x + 50 > a - 12 && P.x < b + 12) || L.lasers.some(Lz => Lz[2] === 'high' && Lz[0] - P.x > -16 && Lz[0] - P.x < 46) || L.ir.some(x => x - P.x > -16 && x - P.x < 46);
      const crate = L.crates.find(([cx, w, h]) => cx - w / 2 - P.x > 0 && cx - w / 2 - P.x < 28 && SFY - h < P.y - 4);
      const lowHelps = !needLow && [[24, 0.4], [0, 0.8], [60, 1.0]].some(([dx, ah]) => risk(P.x + dx, { crawl: false }, ah) > 0) && [[24, 0.4], [0, 0.8], [60, 1.0]].every(([dx, ah]) => risk(P.x + dx, { crawl: true }, ah) === 0);
      const wantCrawl = needLow || (lowHelps && !crate);
      if (wantCrawl !== P.crawl && P.on) { if (wantCrawl) { tap(1); return; } if (!inVent(L, P.x) && !L.lasers.some(Lz => Lz[2] === 'high' && Math.abs(Lz[0] - P.x) < 16)) { tap(-1); return; } }
      // ---- sweeping lights: train and searchlights. Wait at cover until it's safe to dash to the next cover.
      const coverNext = () => { const cs = L.pillars.concat(L.doors, L.crates.map(c => c[0])).filter(c => c - P.x > 20).sort((a, b) => a - b); return cs[0]; };
      for (const T of L.trains) { if (P.x < T.a - 40 || P.x > T.b) continue; const s = trainState(T, t), nx = coverNext() !== undefined && coverNext() < T.b ? coverNext() : T.b + 12, need = (nx - P.x) / (P.crawl ? 78 : 165) + 0.4;
        const tillWarn = s.pass ? -1 : s.warn ? 0 : (T.T - 1.8) - ((t + T.ph) % T.T), safeNow = covered(L, Object.assign({}, P, { crawl: true }), P.x);
        if (s.pass || s.warn || tillWarn < need) { if (safeNow || P.x < T.a) { if (!P.crawl && !L.pillars.some(px => Math.abs(px - P.x) < 24)) { tap(1); return; } return; }
          const d = doorAt(L, P.x, 40); if (d !== undefined && Math.abs(d - P.x) < 20 && !P.crawl) { tap(-1); return; }
          const back = L.pillars.concat(L.doors).filter(c => c <= P.x + 4).sort((a, b) => b - a)[0], fwd = nx;
          const goal = fwd !== undefined && (fwd - P.x) < (P.x - (back === undefined ? -999 : back)) ? fwd : back; if (goal !== undefined) { v.ax = Math.sign(goal - P.x) || 0; return; } } }
      for (const Sl of L.search) { if (P.x < Sl.a - 80 || P.x > Sl.b + 40) continue; const sx = searchX(Sl, t), sx2 = searchX(Sl, t + 0.8), nx = coverNext();
        const danger = Math.abs(sx - P.x) < 150 || Math.abs(sx2 - P.x) < 110 || (nx && Math.min(Math.abs(sx2 - nx), Math.abs(sx - (P.x + nx) / 2)) < 90);
        if (danger) { if (covered(L, Object.assign({}, P, { crawl: true }), P.x)) { if (!P.crawl) { tap(1); return; } return; }
          const back = L.pillars.concat(L.crates.map(c => c[0])).filter(c => Math.abs(c - P.x) < 220).sort((a, b) => Math.abs(a - P.x) - Math.abs(b - P.x))[0]; if (back !== undefined) { v.ax = Math.sign(back - P.x); return; } } }
      // ---- blinking lasers: wait for a long enough gap
      const lz = L.lasers.find(Lz => Lz[2] === 'blink' && Lz[0] - P.x > 0 && Lz[0] - P.x < 36); if (lz) { const ph = (t + lz[1]) % 2.8; if (ph < 1.55 || ph > 2.8 - 0.4) return; }
      // ---- enemies ahead: camp in a doorway between us and them (then drag them in), or keep out of their way
      const foes = P.en.filter(E => E.alive && !E.body && !E.anim && E.x - P.x > -40 && E.x - P.x < 460);
      const camp = !foes.length ? undefined : L.doors.filter(d => d - P.x > -30 && d - P.x < 200 && foes.some(E => Math.abs(E.x - d) < 420 && E.k !== 'drone')).sort((a, b) => a - b)[0];
      if (camp !== undefined && P.on && risk(camp, { crawl: false }, 0.8) === 0 && risk(P.x + 20, {}, 0.6) === 0) { if (Math.abs(camp - P.x) < 16) { if (P.crawl) { tap(-1); return; } tap(-1); return; } v.ax = Math.sign(camp - P.x); return; }
      const coming = P.en.find(E => E.alive && !E.body && !E.anim && E.k !== 'drone' && (P.x - E.x) * E.dir > 0 && Math.abs(E.x - P.x) < (E.k === 'heavy' ? 300 : E.k === 'dog' ? 200 : 270) + 40 && !(E.wait > 0.8));
      if (coming && P.on && !covered(L, P, P.x) && (risk(P.x, {}, 0.6) + risk(P.x, {}, 1.2) + risk(P.x + 40, {}, 0.9)) > 0) { const d = L.doors.filter(d => Math.abs(d - P.x) < 120).sort((a, b) => Math.abs(a - P.x) - Math.abs(b - P.x))[0];
        if (d !== undefined) { if (Math.abs(d - P.x) < 16) { tap(-1); return; } v.ax = Math.sign(d - P.x); return; }
        if (coming.x > P.x) { v.ax = -1; return; } }
      const waitingFoe = P.en.find(E => E.alive && !E.body && !E.anim && E.k === 'guard' && E.wait > 0 && E.wait < 0.6 && E.x - P.x > 0 && E.x - P.x < 300); if (waitingFoe) { v.ax = -1; return; }
      // ---- walk only if the next second of path stays out of every light (guards, cams, drones, train, searchlights)
      const spd = P.crawl ? 78 : 165, pathSafe = dur => { for (let s2 = 0.1; s2 <= dur + 0.001; s2 += 0.1) if (risk(Math.min(P.x + spd * s2, L.len), {}, s2) > 0) return false; return true; };
      // ---- darts: drop a cargo crate on whoever's under it; or, after waiting a while, dart the thing that's in the way
      { const T = P.ammo > 0 && P.on && !P.shootT ? this.aim(P) : null;
        if (T && T.k === 'cargo' && P.en.some(E => E.alive && !E.body && !E.anim && E.k !== 'drone' && Math.abs(E.x - T.x) < 40)) { B('x'); return; }
        if (T && P.waitT > 2.4 && T.d < 360 && (T.k === 'cam' || T.k === 'en' || T.k === 'valve')) { P.waitT = 0; B('x'); return; } }
      if (!pathSafe(0.9)) {
        const here = risk(P.x, {}, 0.3) + risk(P.x, {}, 0.8);
        if (here === 0) { P.waitT = (P.waitT || 0) + dt; return; } // wait for the gap
        const d = L.doors.filter(d => Math.abs(d - P.x) < 110).sort((a, b) => Math.abs(a - P.x) - Math.abs(b - P.x))[0];
        if (d !== undefined && P.on) { if (Math.abs(d - P.x) < 18) { tap(-1); return; } v.ax = Math.sign(d - P.x); return; }
        v.ax = -1; return; }
      P.waitT = Math.max(0, (P.waitT || 0) - dt * 0.5);
      if (crate && P.on && !P.crawl) {
        // too tall to reach from here: hop back onto the lower crate behind and take it from there
        if (P.y - (SFY - crate[2]) > 92) { const lo = L.crates.find(([cx, w, h]) => P.x - (cx + w / 2) >= 0 && P.x - (cx + w / 2) < 40 && P.y - (SFY - h) <= 92); if (lo) { B('a'); v.ax = -1; return; } v.ax = -1; return; }
        B('a'); v.ax = 1; return; }
      // stuck for ages with a clear path? back off and hop forward
      if (P.on) { if ((P.best || 0) > (P.prog || 0) + 4 || (P.best || 0) < (P.prog || 0)) { P.prog = P.best; P.stuckT = 0; } else P.stuckT = (P.stuckT || 0) + dt;
        if (P.stuckT > 4) { if (P.stuckT > 4.5) { P.stuckT = 0; B('a'); v.ax = 1; return; } v.ax = -1; return; } }
      v.ax = 1;
    },
    score(m, S) { return [0, 1, 2, 3].map(i => { const k = S.on.indexOf(i); if (k < 0) return -1; const P = S.p[k]; return P.fin ? 1000000 - P.fin * 1000 : Math.round(P.lv * 10000 + P.best); }); },
    fmt(s) { return s < 0 ? 'watching' : s >= 900000 ? '🚪 escaped' : `level ${Math.floor(s / 10000) + 1}`; },
    hud(m, S, i) { const k = S.on.indexOf(i); if (k < 0) return '👀 watching'; const P = S.p[k]; return P.fin ? '🚪 escaped!' : `${LEVELS[P.lv].icon} ${P.lv + 1}/4 · ${Math.round(P.best / P.L.len * 100)}%`; },
    // ======================================================================================== drawing
    draw(m, S, g) {
      const t = S.t;
      S.p.forEach((P, k) => {
        const i = S.on[k], L = P.L, y0 = 40 + k * STRIP, col = m.players[i].color, cam = clamp(P.x - 440, 0, Math.max(0, L.len + 140 - 1280));
        g.save(); g.beginPath(); g.rect(0, y0, 1280, STRIP); g.clip(); g.translate(-cam, y0);
        this.drawBack(g, P, L, cam, t);
        this.drawProps(g, P, L, cam, t);
        this.drawEnemies(g, P, L, cam, t);
        this.drawPlayer(g, m, P, i, t);
        this.drawDark(g, P, L, cam, t);
        this.drawLights(g, P, L, cam, t);
        if (P.nv) this.drawNV(g, P, L, cam, t);
        this.drawHidden(g, P, L, cam, t);
        (this._mk || []).forEach(f => f()); this._mk = [];
        this.drawShot(g, m, P, i, t);
        P.fx.forEach(f => { const a = 1 - f.t / 1.2; g.globalAlpha = Math.max(0, a);
          if (f.k === 'txt') { g.save(); g.font = 'bold 12px Arial'; const w = g.measureText(f.s).width + 14, yy = f.y - f.t * 12; g.fillStyle = 'rgba(4,6,14,0.62)'; g.fillRect(f.x - w / 2, yy - 13, w, 18); g.fillStyle = f.c; g.fillRect(f.x - w / 2, yy - 13, 2, 18); g.restore(); MGH.text(g, f.s, f.x, yy, 12, f.c, 'center', 'bold'); }
          else { g.globalAlpha = 1; this.fxDraw(g, f); }
          g.globalAlpha = 1; });
        g.restore();
        // cinematic edges
        { const vg = g.createRadialGradient(640, y0 + STRIP / 2, 300, 640, y0 + STRIP / 2, 760); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = vg; g.fillRect(0, y0, 1280, STRIP); }
        // ---- the strip's HUD
        const nm = `${m.players[i].name}`; MGH.text(g, nm, 14, y0 + 24, 18, col, 'left', 'bold');
        MGH.text(g, `${LEVELS[P.lv].icon} Level ${P.lv + 1}/4 · ${LEVELS[P.lv].name}`, 14, y0 + 46, 14, '#c8d0ff', 'left', 'bold');
        for (let q = 0; q < 4; q++) { const x = 1040 + q * 56; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, y0 + 12, 50, 8); g.fillStyle = q < P.lv || P.fin ? '#4aff8a' : q === P.lv ? col : 'rgba(255,255,255,0.15)'; g.fillRect(x, y0 + 12, q < P.lv || P.fin ? 50 : q === P.lv ? 50 * Math.min(1, P.best / L.len) : 0, 8); }
        MGH.text(g, `🥷 ${P.kos + P.drags}  ❗${P.spotted}`, 1266, y0 + 40, 13, '#c8d0ff', 'right', 'bold');
        for (let q = 0; q < 6; q++) { const x = 1040 + q * 14; g.fillStyle = q < P.ammo ? '#8affc0' : 'rgba(255,255,255,0.12)'; MGH.rr(g, x, y0 + 28, 8, 16, 3); g.fill(); } MGH.text(g, 'darts', 1040, y0 + 58, 11, '#8affc0', 'left', 'bold');
        { const bx = 1040, by = y0 + 66; g.fillStyle = 'rgba(0,0,0,0.55)'; MGH.rr(g, bx, by, 84, 10, 4); g.fill(); g.fillStyle = P.nv ? '#6aff8a' : P.bat > 0.08 ? '#4a8a5a' : '#6a3a3a'; MGH.rr(g, bx + 2, by + 2, 80 * P.bat, 6, 3); g.fill(); MGH.text(g, P.nv ? 'Ⓨ NV ON' : 'Ⓨ NV', bx + 92, by + 9, 11, P.nv ? '#8aff9a' : '#8aa898', 'left', 'bold'); }
        if (P.hatchT > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, P.hatchT / 0.35)})`; g.fillRect(0, y0, 1280, STRIP); }
        if (P.caught > 0) { g.fillStyle = `rgba(200,20,20,${0.25 * Math.min(1, P.caught * 2)})`; g.fillRect(0, y0, 1280, STRIP); MGH.text(g, P.why || '❗ SPOTTED!', 640, y0 + 120, 34, '#fff', 'center', 'bold'); if (P.caught < 0.4) { g.fillStyle = `rgba(0,0,0,${1 - P.caught / 0.4})`; g.fillRect(0, y0, 1280, STRIP); } }
        if (P.grace > 1.4 && !P.caught) { g.fillStyle = `rgba(0,0,0,${(P.grace - 1.4) / 0.4})`; g.fillRect(0, y0, 1280, STRIP); }
        if (P.card > 0) this.drawCard(g, P, y0, col);
        if (P.fin) { g.fillStyle = 'rgba(10,30,20,0.6)'; g.fillRect(0, y0, 1280, STRIP); MGH.text(g, `🚪 ESCAPED! #${P.fin}`, 640, y0 + 180, 40, '#4aff8a', 'center', 'bold'); }
        if (!m.bot(i) && !P.fin && P.card <= 0) this.drawHint(g, P, L, y0, cam, t);
        g.fillStyle = '#000'; g.fillRect(0, y0 + STRIP - 2, 1280, 4);
      });
    },
    drawCard(g, P, y0, col) { const a = Math.min(1, P.card / 0.4, (2.6 - P.card) / 0.3); g.fillStyle = `rgba(6,8,20,${0.85 * a})`; g.fillRect(0, y0, 1280, STRIP); g.globalAlpha = a;
      const Lv = LEVELS[P.lv]; MGH.text(g, `LEVEL ${P.lv + 1}`, 640, y0 + 120, 26, col, 'center', 'bold'); MGH.text(g, `${Lv.icon} ${Lv.name}`, 640, y0 + 175, 48, '#fff', 'center', 'bold');
      MGH.text(g, ['Learn the ropes: crawl, hide in doorways, drag guards in.', 'Hear the horn? The train lights up the yard — get behind a pillar!', 'Lasers, cameras, drones… and a heavy who can\'t be knocked out.', 'Searchlights sweep the roof. The exit is the vault door — GO!'][P.lv], 640, y0 + 215, 17, '#c8d0ff', 'center', 'bold');
      g.globalAlpha = 1; },
    drawHint(g, P, L, y0, cam, t) { let s = null; if (P.anim || P.caught > 0) return;
      if (P.hide) { const E = P.en.find(E => E.alive && !E.body && !E.anim && E.k !== 'drone' && Math.abs(E.x - P.hide) < 70); s = E ? 'Ⓑ DRAG HIM IN!' : 'hidden · ▼ or move to come out'; }
      else if (P.nv && P.on && L.hatch.some(h => Math.abs(h[0] - P.x) < 28)) s = 'Ⓑ drop through the secret hatch';
      else if (P.nv && L.trips.some(tr => !tr[1] && tr[0] - P.x > 0 && tr[0] - P.x < 110 && P.face > 0)) s = 'Ⓐ jump the tripwire';
      else if (P.nv && !P.crawl && L.ir.some(x => x - P.x > 0 && x - P.x < 90)) s = '▼ crawl under the IR beam';
      else if (!P.crawl && doorAt(L, P.x) !== undefined) s = '▲ hide in the doorway';
      else if (!P.crawl && (L.vents.some(([a]) => a - P.x > 0 && a - P.x < 90) || L.lasers.some(Lz => Lz[2] === 'high' && Lz[0] - P.x > 0 && Lz[0] - P.x < 90))) s = '▼ crawl under';
      else if (P.en.some(E => E.alive && !E.body && E.k === 'guard' && Math.abs(E.x - P.x) < 50 && Math.sign(E.x - P.x) === P.face && E.dir === P.face)) s = 'Ⓑ TAKEDOWN';
      else if (L.boxes.some(([bx, z]) => Math.abs(bx - P.x) < 34 && !zDark(P, z))) s = 'Ⓑ lights out';
      if (!s) return; const x = clamp(P.x - cam, 80, 1200); const py = P.hide ? SFY - 110 : P.crawl ? SFY - 60 : P.y - 100;
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.font = 'bold 14px Arial'; const w = g.measureText(s).width + 16; MGH.rr(g, x - w / 2, y0 + py - 16, w, 22, 8); g.fill(); MGH.text(g, s, x, y0 + py, 14, '#ffe680', 'center', 'bold'); },
    mark(f) { (this._mk || (this._mk = [])).push(f); },
    tag(g, x, y, s, c) { g.fillStyle = 'rgba(4,6,14,0.7)'; g.beginPath(); g.arc(x, y - 5, 10, 0, 7); g.fill(); g.strokeStyle = c; g.lineWidth = 1.5; g.stroke(); MGH.text(g, s, x, y + 1, 15, c, 'center', 'bold'); },
    // the goggles' picture: everything washed into phosphor green, scanlines and grain
    drawNV(g, P, L, cam, t) {
      g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#4cff78'; g.fillRect(cam, 0, 1280, STRIP);
      g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(14,52,22,0.55)'; g.fillRect(cam, 0, 1280, STRIP);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(0,20,0,0.22)'; for (let y = 0; y < STRIP; y += 3) g.fillRect(cam, y, 1280, 1);
      g.fillStyle = 'rgba(200,255,210,0.07)'; for (let q = 0; q < 70; q++) g.fillRect(cam + Math.random() * 1280, Math.random() * STRIP, 2, 2);
      const vg = g.createRadialGradient(cam + 640, STRIP / 2, 260, cam + 640, STRIP / 2, 720); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,14,0,0.7)'); g.fillStyle = vg; g.fillRect(cam, 0, 1280, STRIP);
      g.restore(); },
    // tripwires, IR beams, hatches and caches: bright in the goggles, invisible (or a rare glint) without them
    drawHidden(g, P, L, cam, t) {
      const vis = x => x > cam - 60 && x < cam + 1340, nv = P.nv;
      L.trips.forEach(([x, hit]) => { if (!vis(x)) return;
        if (!nv) { if (!hit && Math.sin(t * 1.7 + x) > 0.995) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x - 1, SFY - 10, 2, 2); } return; }
        g.fillStyle = '#c8ffd0'; g.fillRect(x - 22, SFY - 16, 3, 16); g.fillRect(x + 19, SFY - 16, 3, 16);
        g.strokeStyle = hit ? 'rgba(200,255,210,0.35)' : '#eaffee'; g.lineWidth = 1.6; g.setLineDash(hit ? [3, 4] : []); g.beginPath(); g.moveTo(x - 20, SFY - 12); g.lineTo(x + 20, SFY - 12 + (hit ? 6 : 0)); g.stroke(); g.setLineDash([]);
        if (!hit) { g.fillStyle = '#ffe680'; g.beginPath(); g.arc(x + 20, SFY - 12, 3, 0, 7); g.fill(); MGH.text(g, 'TRIPWIRE', x, SFY - 24, 10, '#eaffee', 'center', 'bold'); } });
      L.ir.forEach(x => { if (!vis(x) || !nv) return; const y = SFY - 44;
        g.fillStyle = '#aaffbb'; g.fillRect(x - 3, y - 6, 6, 12);
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(220,255,230,${0.7 + 0.3 * Math.sin(t * 9)})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x + 30, y); g.stroke();
        g.strokeStyle = 'rgba(160,255,190,0.3)'; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x + 30, y); g.stroke(); g.restore();
        MGH.text(g, 'IR BEAM', x, y - 14, 10, '#eaffee', 'center', 'bold'); });
      L.hatch.forEach(([x, to]) => { if (!nv) return;
        if (vis(x)) { g.strokeStyle = '#eaffee'; g.lineWidth = 2; g.strokeRect(x - 22, SFY + 2, 44, 10); g.beginPath(); g.moveTo(x - 22, SFY + 7); g.lineTo(x + 22, SFY + 7); g.stroke(); g.fillStyle = '#eaffee'; g.fillRect(x - 4, SFY + 4, 8, 3);
          MGH.text(g, '⬇ HATCH', x, SFY - 10 + Math.sin(t * 4) * 2, 11, '#eaffee', 'center', 'bold'); }
        if (vis(to)) { g.strokeStyle = 'rgba(234,255,238,0.6)'; g.lineWidth = 2; g.strokeRect(to - 22, SFY + 2, 44, 10); } });
      L.ammo.forEach(([x, got, hid]) => { if (!hid || got || !nv || !vis(x)) return; const y = crateTop(L, x) - 14 + Math.sin(t * 3 + x) * 2;
        g.strokeStyle = '#eaffee'; g.lineWidth = 2; MGH.rr(g, x - 13, y - 8, 26, 16, 4); g.stroke(); g.fillStyle = '#eaffee'; for (let q = 0; q < 3; q++) g.fillRect(x - 8 + q * 6, y - 4, 3, 8);
        MGH.text(g, 'CACHE', x, y - 14, 10, '#eaffee', 'center', 'bold'); });
    },
    // ---------------------------------------------------------------- light and shadow: the whole strip is dimmed, and every
    // real light source (lamps, flashlights, drones, the train, searchlights, exit) cuts its own shape out of the darkness.
    // Rooms whose lights are out stay darkest — exactly where guards can't see you.
    drawDark(g, P, L, cam, t) {
      const D = this._dk || (this._dk = document.createElement('canvas')); if (D.width !== 1280 || D.height !== STRIP) { D.width = 1280; D.height = STRIP; }
      const d = D.getContext('2d'), lv = P.lv; d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 1280, STRIP);
      d.fillStyle = ['rgba(3,5,14,0.74)', 'rgba(3,5,14,0.76)', 'rgba(6,10,22,0.5)', 'rgba(2,4,16,0.66)'][lv]; d.fillRect(0, 0, 1280, STRIP);
      d.translate(-cam, 0); d.globalCompositeOperation = 'destination-out';
      const vis = (x, w = 320) => x > cam - w && x < cam + 1280 + w;
      // ambient: rooms with their lights on are dim-lit; dark rooms keep the full darkness
      const dz = L.zones.map((zz, z) => (zDark(P, z) ? zz : null)).filter(Boolean).sort((a, b) => a[0] - b[0]);
      d.fillStyle = `rgba(0,0,0,${[0.42, 0.34, 0.55, 0.3][lv]})`; let x = cam - 10; for (const [a, b] of dz) { if (a > x) d.fillRect(x, 0, a - x, STRIP); x = Math.max(x, b); } if (x < cam + 1290) d.fillRect(x, 0, cam + 1290 - x, STRIP);
      const cone = (x0, y0, w0, x1a, x1b, y1, a0, a1) => { const gr = d.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, `rgba(0,0,0,${a0})`); gr.addColorStop(1, `rgba(0,0,0,${a1})`); d.fillStyle = gr; d.beginPath(); d.moveTo(x0 - w0, y0); d.lineTo(x0 + w0, y0); d.lineTo(x1b, y1); d.lineTo(x1a, y1); d.closePath(); d.fill(); };
      const pool = (x0, y0, rx, ry, a) => { const gr = d.createRadialGradient(x0, y0, 0, x0, y0, rx); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.save(); d.translate(x0, y0); d.scale(1, ry / rx); d.translate(-x0, -y0); d.beginPath(); d.arc(x0, y0, rx, 0, 7); d.fill(); d.restore(); };
      L.lamps.forEach(([lx, z, broke]) => { if (broke || P.dark[z] > 0 || !vis(lx)) return; if (Math.sin(t * 23 + lx) > 0.985) return; cone(lx, CEIL + 20, 10, lx - 175, lx + 175, SFY + 6, 0.95, 0.7); pool(lx, SFY, 190, 22, 0.9); pool(lx, CEIL + 22, 40, 40, 1); });
      P.en.forEach(E => { if (!E.alive || E.body || E.anim || !vis(E.x)) return; const A = P.anim && P.anim.E === E;
        if (E.k === 'drone') { const dy = 150 + Math.sin(t * 2 + E.a) * 8, R2 = 58 * (E.alarm > 0 ? 1.3 : 1); cone(E.x, dy + 8, 10, E.x - R2, E.x + R2, SFY, 0.8, 0.85); pool(E.x, SFY, R2 + 10, 9, 0.9); return; }
        if (E.k === 'dog' || A) return; const big = E.k === 'heavy', hx = E.x + E.dir * (big ? 28 : 22), hy = SFY - (big ? 40 : 31), rng = (big ? 280 : 250) * (E.alarm > 0 ? 1.3 : 1);
        const gr = d.createLinearGradient(hx, 0, E.x + E.dir * rng, 0); gr.addColorStop(0, 'rgba(0,0,0,0.95)'); gr.addColorStop(1, 'rgba(0,0,0,0.15)'); d.fillStyle = gr; d.beginPath(); d.moveTo(hx + E.dir * 10, hy); d.lineTo(E.x + E.dir * rng, SFY - 50 - rng * 0.38 - 26); d.lineTo(E.x + E.dir * rng, SFY); d.closePath(); d.fill();
        pool(hx, hy, 18, 18, 0.9); });
      L.cams.forEach(C => { const cx = C[0], z = zoneOf(L, cx); if (C[2] || (z >= 0 && zDark(P, z)) || !vis(cx)) return; const an = camAng(C, t); d.fillStyle = 'rgba(0,0,0,0.35)'; d.beginPath(); d.moveTo(cx, 46); d.arc(cx, 46, 262, an - 0.17, an + 0.17); d.closePath(); d.fill(); });
      L.trains.forEach(T => { if (T.b < cam || T.a > cam + 1280) return; const st = trainState(T, t); if (!st.pass) return; const a = Math.min(1, st.u / 0.25, (2.4 - st.u) / 0.3), off = st.u * 1500;
        for (let c = 0; c < 8; c++) for (let w = 0; w < 5; w++) { const wx = T.b + 200 - off + c * 330 + 16 + w * 60; if (wx < T.a - 200 || wx > T.b + 200) continue; d.fillStyle = `rgba(0,0,0,${0.85 * a})`; d.beginPath(); d.moveTo(wx, 110); d.lineTo(wx + 44, 110); d.lineTo(wx + 44 - 140, SFY); d.lineTo(wx - 140, SFY); d.closePath(); d.fill(); }
        d.globalCompositeOperation = 'source-over'; L.pillars.forEach(px => { if (px < T.a || px > T.b) return; d.fillStyle = `rgba(2,4,12,${0.55 * a})`; d.fillRect(px - 26, CEIL, 52, SFY - CEIL); }); d.globalCompositeOperation = 'destination-out'; });
      L.search.forEach(Sl => { const sx = searchX(Sl, t); if (!vis(sx)) return; const top = (Sl.a + Sl.b) / 2; cone(top, -40, 6, sx - 58, sx + 58, SFY, 0.4, 0.95); pool(sx, SFY, 80, 14, 1); });
      if (lv === 1) for (let wx = Math.floor(cam / 220) * 220; wx < cam + 1500; wx += 220) { d.fillStyle = 'rgba(0,0,0,0.25)'; d.beginPath(); d.moveTo(wx + 30, 230); d.lineTo(wx + 30, 110); d.arc(wx + 110, 110, 80, Math.PI, 0); d.lineTo(wx + 190, 230); d.closePath(); d.fill(); }
      if (lv === 3) { d.fillStyle = 'rgba(0,0,0,0.35)'; d.fillRect(cam, 0, 1280, SFY - 26); }
      if (vis(L.len, 400)) { pool(L.len + 40, SFY - 60, 130, 100, 0.95); }
      L.lasers.forEach(Lz => { if (!vis(Lz[0]) || !(Lz[2] === 'high' || laserOn(Lz, t))) return; if (Lz[2] === 'high') pool(Lz[0], SFY - 50, 80, 16, 0.6); else { d.fillStyle = 'rgba(0,0,0,0.6)'; d.fillRect(Lz[0] - 10, CEIL, 20, SFY - CEIL); } });
      if (P.nv) g.globalAlpha = 0.18; g.drawImage(D, cam, 0); g.globalAlpha = 1;
    },
    // ---------------------------------------------------------------- backgrounds per level
    drawBack(g, P, L, cam, t) {
      const lv = P.lv, x0 = cam, x1 = cam + 1280;
      const wall = ['#20263a', '#181c2c', '#e4ecf4', '#0e1430'][lv], panel = ['#283048', '#20263a', '#d0dcea', '#141c40'][lv];
      g.fillStyle = wall; g.fillRect(x0, 0, 1280, STRIP);
      if (lv === 3) { // night sky + city skyline with lit windows
        g.fillStyle = '#0a0e26'; g.fillRect(x0, 0, 1280, SFY); g.fillStyle = '#f4f0d0'; g.beginPath(); g.arc(x0 + 1100 - cam * 0.05 % 200, 70, 26, 0, 7); g.fill();
        for (let k = Math.floor(cam * 0.4 / 90) - 1; k < Math.floor(cam * 0.4 / 90) + 16; k++) { const bx = k * 90 + cam * 0.6, h = 90 + ((k * 37) % 7) * 22; g.fillStyle = '#161d44'; g.fillRect(bx, SFY - h, 80, h);
          g.fillStyle = 'rgba(255,220,120,0.55)'; for (let w = 0; w < 6; w++) if (((k * 13 + w * 7) % 5) < 2) g.fillRect(bx + 10 + (w % 3) * 22, SFY - h + 14 + Math.floor(w / 3) * 26, 10, 12); }
        g.fillStyle = '#2a2f48'; g.fillRect(x0, SFY - 26, 1280, 26); } // parapet
      else if (lv === 1) { // the yard: big arched windows onto the tracks
        for (let x = Math.floor(x0 / 220) * 220; x < x1 + 220; x += 220) { g.fillStyle = '#0a0e1e'; g.beginPath(); g.moveTo(x + 30, 230); g.lineTo(x + 30, 110); g.arc(x + 110, 110, 80, Math.PI, 0); g.lineTo(x + 190, 230); g.closePath(); g.fill();
          g.strokeStyle = '#3a4058'; g.lineWidth = 6; g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(x + 110, 30); g.lineTo(x + 110, 230); g.moveTo(x + 30, 150); g.lineTo(x + 190, 150); g.stroke(); }
        g.fillStyle = '#2a2f48'; g.fillRect(x0, 196, 1280, 8); }
      else { for (let x = Math.floor(x0 / 160) * 160; x < x1 + 160; x += 160) { g.fillStyle = panel; g.fillRect(x + 6, 50, 148, 230); g.fillStyle = lv === 2 ? '#b8c8dc' : '#2c3450'; g.fillRect(x, 50, 6, 250); }
        if (lv === 0) { g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = Math.floor(x0 / 300) * 300; x < x1 + 300; x += 300) { g.fillRect(x + 40, 120, 200, 8); g.fillRect(x + 40, 190, 200, 8); g.fillStyle = 'rgba(120,90,50,0.35)'; g.fillRect(x + 60, 92, 40, 28); g.fillRect(x + 150, 160, 50, 30); g.fillStyle = 'rgba(0,0,0,0.25)'; } }
        if (lv === 2) { for (let x = Math.floor(x0 / 420) * 420; x < x1 + 420; x += 420) { g.fillStyle = '#9ab0c8'; g.fillRect(x + 60, 90, 90, 60); g.fillStyle = `hsl(${(t * 40 + x) % 360},50%,60%)`; g.fillRect(x + 66, 96, 78, 48); g.fillStyle = 'rgba(120,220,255,0.35)'; g.fillRect(x + 250, 70, 30, 180); g.fillStyle = 'rgba(120,255,180,0.4)'; g.fillRect(x + 252, 140 + Math.sin(t * 2 + x) * 20, 26, 110); } } }
      // ceiling + floor
      g.fillStyle = lv === 3 ? 'rgba(0,0,0,0)' : '#12151f'; g.fillRect(x0, 0, 1280, CEIL); if (lv !== 3) { g.fillStyle = '#3a4258'; g.fillRect(x0, CEIL - 4, 1280, 6); }
      g.fillStyle = ['#3a3f50', '#2a2a30', '#9aa8b8', '#30344a'][lv]; g.fillRect(x0, SFY, 1280, STRIP - SFY); g.fillStyle = ['#4a5064', '#3a3a42', '#b8c4d0', '#3e4460'][lv]; for (let x = Math.floor(x0 / 60) * 60; x < x1; x += 60) g.fillRect(x, SFY, 58, 4);
      if (lv === 1) { g.fillStyle = '#5a4a3a'; for (let x = Math.floor(x0 / 30) * 30; x < x1; x += 30) g.fillRect(x, SFY + 18, 18, 5); g.fillStyle = '#8a8a98'; g.fillRect(x0, SFY + 14, 1280, 3); g.fillRect(x0, SFY + 26, 1280, 3); }
      // the train behind the windows
      L.trains.forEach(T => { if (T.b < x0 || T.a > x1) return; const s = trainState(T, t);
        if (s.pass) { const off = s.u * 1500; g.save(); g.beginPath(); for (let x = Math.floor(Math.max(x0, T.a) / 220) * 220; x < Math.min(x1, T.b) + 220; x += 220) { g.moveTo(x + 30, 230); g.lineTo(x + 30, 110); g.arc(x + 110, 110, 80, Math.PI, 0); g.lineTo(x + 190, 230); g.closePath(); } g.clip();
          for (let c = 0; c < 8; c++) { const cx = T.b + 200 - off + c * 330; if (cx < x0 - 340 || cx > x1 + 40) continue; g.fillStyle = '#3a3e52'; g.fillRect(cx, 90, 320, 130); g.fillStyle = '#ffe8a0'; for (let w = 0; w < 5; w++) g.fillRect(cx + 16 + w * 60, 110, 44, 40); g.fillStyle = '#c8302a'; g.fillRect(cx, 170, 320, 8); }
          g.restore(); }
        else if (s.warn) { const a = 0.3 + 0.3 * Math.sin(t * 20); g.fillStyle = `rgba(255,230,150,${a})`; g.beginPath(); g.arc(Math.min(x1, T.b) - 60, 150, 30, 0, 7); g.fill(); } });
    },
    drawProps(g, P, L, cam, t) {
      const vis = (x, w = 100) => x > cam - w && x < cam + 1280 + w;
      // fuse-box darkness
      L.zones.forEach(([a, b], z) => { if (b < cam || a > cam + 1280) return; if (zDark(P, z) && P.dark[z] > 0) { const n = Math.ceil(P.dark[z]); this.mark(() => MGH.text(g, `LIGHTS OFF · ${n}`, (a + b) / 2, 70, 12, '#8a9ad8', 'center', 'bold')); } });
      L.boxes.forEach(([x, z]) => { if (!vis(x)) return; g.fillStyle = '#5a6a5a'; g.fillRect(x - 12, 180, 24, 32); g.fillStyle = P.dark[z] > 0 ? '#ff4a4a' : '#4aff6a'; g.fillRect(x - 4, 186, 8, 8); g.fillStyle = '#2a2a2a'; g.fillRect(x - 2, 198, 4, 10); MGH.text(g, '⚡', x, 176, 12, '#ffe680', 'center', 'bold'); });
      // pillars (cover from sweeping light)
      L.pillars.forEach(x => { if (!vis(x)) return; g.fillStyle = P.lv === 3 ? '#3a3a52' : '#4a4e62'; g.fillRect(x - 16, P.lv === 3 ? SFY - 130 : CEIL, 32, P.lv === 3 ? 130 : SFY - CEIL); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x - 16, P.lv === 3 ? SFY - 130 : CEIL, 6, P.lv === 3 ? 130 : SFY - CEIL); if (P.lv === 3) { g.fillStyle = '#5a3a3a'; g.fillRect(x - 20, SFY - 138, 40, 10); } });
      // dark doorways
      L.doors.forEach(x => { if (!vis(x)) return; g.fillStyle = '#5a4a3a'; g.fillRect(x - 30, SFY - 104, 60, 104); g.fillStyle = '#04040a'; g.fillRect(x - 24, SFY - 98, 48, 98); const gr = g.createLinearGradient(0, SFY - 98, 0, SFY); gr.addColorStop(0, 'rgba(30,30,60,0.0)'); gr.addColorStop(1, 'rgba(30,30,60,0.5)'); g.fillStyle = gr; g.fillRect(x - 24, SFY - 98, 48, 98);
        if (P.hide === x) { g.fillStyle = '#fff'; const bl = Math.sin(t * 2.3) > 0.96 ? 0.2 : 1; g.beginPath(); g.ellipse(x - 6, SFY - 64, 3, 3 * bl, 0, 0, 7); g.ellipse(x + 6, SFY - 64, 3, 3 * bl, 0, 0, 7); g.fill(); } });
      // pipes, vents, crates
      L.pipes.forEach(([x0, x1]) => { if (x1 < cam || x0 > cam + 1280) return; g.fillStyle = '#6a7a8a'; g.fillRect(x0, SPIPE - 7, x1 - x0, 14); g.fillStyle = '#8a9aaa'; g.fillRect(x0, SPIPE - 7, x1 - x0, 4); g.fillStyle = '#4a5a6a'; for (let x = x0; x <= x1; x += 120) { g.fillRect(x - 3, CEIL, 6, SPIPE - CEIL); g.fillRect(x - 8, SPIPE - 9, 16, 18); } });
      L.vents.forEach(([a, b]) => { if (b < cam || a > cam + 1280) return; g.fillStyle = '#4a5260'; g.fillRect(a, CEIL, b - a, SFY - 46 - CEIL); g.fillStyle = '#5a6272'; for (let y = 60; y < SFY - 50; y += 18) g.fillRect(a + 6, y, b - a - 12, 6); g.fillStyle = '#2a2f3a'; g.fillRect(a, SFY - 48, b - a, 6); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(a, SFY - 42, b - a, 42); });
      L.crates.forEach(([cx, w, h]) => { if (!vis(cx)) return; g.fillStyle = '#8a6a3a'; g.fillRect(cx - w / 2, SFY - h, w, h); g.strokeStyle = '#5a4020'; g.lineWidth = 3; g.strokeRect(cx - w / 2 + 2, SFY - h + 2, w - 4, h - 4); g.beginPath(); g.moveTo(cx - w / 2 + 4, SFY - h + 4); g.lineTo(cx + w / 2 - 4, SFY - 4); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(cx - w / 2, SFY - h, w, 4); });
      // lasers
      L.lasers.forEach(Lz => { const x = Lz[0]; if (!vis(x)) return; const on = laserOn(Lz, t);
        if (Lz[2] === 'high') { const y = SFY - 44; g.fillStyle = '#5a5a6a'; g.fillRect(x - 6, y - 70, 12, 120); g.save(); g.shadowColor = '#ff2a2a'; g.shadowBlur = 12; g.strokeStyle = '#ff3a3a'; g.lineWidth = 3; for (const d of [-14, 0]) { g.beginPath(); g.moveTo(x - 70, y + d); g.lineTo(x + 70, y + d); g.stroke(); } g.restore(); MGH.text(g, '▼', x, y - 76, 12, '#ff8a8a', 'center', 'bold'); return; }
        g.fillStyle = '#5a5a6a'; g.fillRect(x - 8, CEIL, 16, 10); g.fillRect(x - 8, SFY - 10, 16, 10);
        if (on) { g.save(); g.shadowColor = '#ff2a2a'; g.shadowBlur = 14; g.strokeStyle = '#ff3a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, CEIL + 10); g.lineTo(x, SFY - 10); g.stroke(); g.restore(); } else { g.strokeStyle = 'rgba(255,80,80,0.25)'; g.setLineDash([4, 8]); g.lineWidth = 1; g.beginPath(); g.moveTo(x, CEIL + 10); g.lineTo(x, SFY - 10); g.stroke(); g.setLineDash([]); } });
      // hanging cargo (shoot the chain!), steam valves, dart pickups
      L.cargo.forEach(c => { if (c.st === 2 || !vis(c.x)) return; const q = c.st === 1 ? Math.min(1, c.ft / 0.32) : 0, cy = CARGO_Y + (SFY - 22 - CARGO_Y) * q * q, sw = c.st === 0 ? Math.sin(t * 1.3 + c.x) * 0.04 : 0;
        g.save(); g.translate(c.x, CEIL); g.rotate(sw); g.strokeStyle = '#8a8a96'; g.lineWidth = 3; g.setLineDash([5, 3]); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, c.st === 0 ? CARGO_Y - CEIL - 22 : 20 - q * 10); g.stroke(); g.setLineDash([]);
        if (c.st === 0) { g.strokeStyle = '#6a6a76'; g.beginPath(); g.moveTo(0, CARGO_Y - CEIL - 22); g.lineTo(-22, CARGO_Y - CEIL - 22 + 10); g.moveTo(0, CARGO_Y - CEIL - 22); g.lineTo(22, CARGO_Y - CEIL - 22 + 10); g.stroke(); } g.restore();
        g.fillStyle = '#7a5a30'; g.fillRect(c.x - 26, cy - 22, 52, 44); g.strokeStyle = '#4a3418'; g.lineWidth = 3; g.strokeRect(c.x - 24, cy - 20, 48, 40); g.beginPath(); g.moveTo(c.x - 24, cy - 20); g.lineTo(c.x + 24, cy + 20); g.moveTo(c.x + 24, cy - 20); g.lineTo(c.x - 24, cy + 20); g.stroke();
        g.fillStyle = '#ffcc33'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText('HEAVY', c.x, cy + 4);
        if (c.st === 0) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(c.x, SFY, 30, 5, 0, 0, 7); g.fill(); } });
      L.valves.forEach(v => { if (!vis(v.x)) return; g.fillStyle = '#5a6470'; g.fillRect(v.x - 90, SFY - 82, 180, 12); g.fillRect(v.x - 6, SFY - 82, 12, 82); g.fillStyle = v.used ? '#6a3a3a' : '#c8302a'; g.save(); g.translate(v.x, SFY - 76); g.rotate(v.t > 0 ? t * 3 : 0); for (let a = 0; a < 4; a++) { g.rotate(Math.PI / 2); g.fillRect(-2, 0, 4, 12); } g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.restore(); });
      L.ammo.forEach(([x, got, hid]) => { if (got || !vis(x) || hid) return; const y = crateTop(L, x) - 18 + Math.sin(t * 3 + x) * 3; g.save(); g.shadowColor = '#8affc0'; g.shadowBlur = 12; g.fillStyle = '#2a4a3a'; MGH.rr(g, x - 14, y - 9, 28, 18, 4); g.fill(); g.restore(); g.fillStyle = '#8affc0'; for (let q = 0; q < 3; q++) g.fillRect(x - 9 + q * 7, y - 6, 3, 12); MGH.text(g, '+2', x, y - 14, 11, '#8affc0', 'center', 'bold'); });
      // checkpoints + exit
      L.cps.forEach(c => { if (c < 100 || !vis(c)) return; g.fillStyle = P.cp >= c ? '#4aff8a' : '#5a6a7a'; g.fillRect(c - 2, SFY - 18, 4, 18); g.beginPath(); g.arc(c, SFY - 20, 4, 0, 7); g.fill(); });
      const ex = L.len; if (vis(ex, 200)) { g.fillStyle = P.lv === 3 ? '#8a7a3a' : '#2a6a3a'; g.fillRect(ex, SFY - 120, 80, 120); g.fillStyle = 'rgba(160,255,190,0.25)'; g.fillRect(ex + 6, SFY - 114, 68, 114); g.fillStyle = '#4aff8a'; g.fillRect(ex + 10, SFY - 142, 60, 18); MGH.text(g, P.lv === 3 ? 'VAULT' : 'EXIT', ex + 40, SFY - 128, 13, '#0a2a10', 'center', 'bold'); }
    },
    drawLights(g, P, L, cam, t) {
      const vis = (x, w = 300) => x > cam - w && x < cam + 1280 + w;
      // lamps
      L.lamps.forEach(([x, z, broke]) => { if (!vis(x)) return; const on = !broke && P.dark[z] <= 0, fl = on && Math.sin(t * 23 + x) > 0.985 ? 0.5 : 1; g.fillStyle = '#5a5a6a'; g.fillRect(x - 3, CEIL, 6, 14); g.fillStyle = '#6a6a7a'; g.beginPath(); g.moveTo(x - 16, CEIL + 18); g.lineTo(x + 16, CEIL + 18); g.lineTo(x + 6, CEIL + 10); g.lineTo(x - 6, CEIL + 10); g.fill(); g.fillStyle = on ? '#ffe680' : '#3a3a40'; g.beginPath(); g.arc(x, CEIL + 18, 8, 0, Math.PI); g.fill();
        if (broke) { g.strokeStyle = '#8a8a9a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 6, CEIL + 19); g.lineTo(x - 2, CEIL + 24); g.lineTo(x + 1, CEIL + 20); g.lineTo(x + 5, CEIL + 25); g.stroke(); return; }
        if (on && fl < 1) return;
        if (on) { const gr = g.createLinearGradient(0, CEIL + 18, 0, SFY); gr.addColorStop(0, 'rgba(255,240,170,0.26)'); gr.addColorStop(1, 'rgba(255,240,170,0.04)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 10, CEIL + 20); g.lineTo(x + 10, CEIL + 20); g.lineTo(x + 170, SFY); g.lineTo(x - 170, SFY); g.closePath(); g.fill(); } });
      // cameras
      L.cams.forEach(C => { const x = C[0]; if (!vis(x)) return; const z = zoneOf(L, x), off = C[2] || (z >= 0 && zDark(P, z)), an = C[2] ? Math.PI / 2 + 0.9 : camAng(C, t);
        if (C[2] && Math.sin(t * 9 + x) > 0.9) P.fx.length < 30 && MGH.text(g, '⚡', x + 14, 60, 10, '#ffe680', 'center');
        if (!off) { g.fillStyle = 'rgba(255,60,60,0.16)'; g.beginPath(); g.moveTo(x, 46); g.arc(x, 46, 262, an - 0.17, an + 0.17); g.closePath(); g.fill(); }
        g.save(); g.translate(x, 46); g.rotate(an); g.fillStyle = '#7a7a8a'; g.fillRect(-6, -9, 26, 18); g.fillStyle = off ? '#333' : '#ff3a3a'; g.beginPath(); g.arc(20, 0, 4, 0, 7); g.fill(); g.restore(); g.fillStyle = '#4a4a5a'; g.fillRect(x - 3, 36, 6, 10); });
      // train light sweeping the room (with pillar shadows)
      L.trains.forEach(T => { if (T.b < cam || T.a > cam + 1280) return; const s = trainState(T, t); if (!s.pass) { if (s.warn) MGH.text(g, '📯 TRAIN COMING!', clamp(P.x, cam + 160, cam + 1120), 84, 18, '#ffe680', 'center', 'bold'); return; }
        const a = Math.min(1, s.u / 0.25, (2.4 - s.u) / 0.3) * 0.5; const off = s.u * 1500;
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let c = 0; c < 8; c++) for (let w = 0; w < 5; w++) { const wx = T.b + 200 - off + c * 330 + 16 + w * 60; if (wx < T.a - 200 || wx > T.b + 200) continue; g.fillStyle = `rgba(255,230,160,${a * 0.55})`; g.beginPath(); g.moveTo(wx, 110); g.lineTo(wx + 44, 110); g.lineTo(wx + 44 - 140, SFY); g.lineTo(wx - 140, SFY); g.closePath(); g.fill(); }
        g.restore();
        L.pillars.forEach(px => { if (px < T.a || px > T.b) return; g.fillStyle = 'rgba(0,0,10,0.5)'; g.beginPath(); g.moveTo(px - 16, SFY); g.lineTo(px + 16, SFY); g.lineTo(px + 34, SFY - 4); g.lineTo(px - 2, SFY - 4); g.fill(); g.fillStyle = 'rgba(0,0,10,0.35)'; g.fillRect(px - 26, CEIL, 52, SFY - CEIL); });
        });
      // steam clouds from shot valves (block every line of sight through them)
      L.valves.forEach(v => { if (v.t <= 0 || !vis(v.x)) return; const a = Math.min(1, v.t / 1.2, (7 - v.t) / 0.4);
        for (let q = 0; q < 14; q++) { const ph = (t * 0.6 + q * 0.37) % 1, cx = v.x + Math.sin(q * 2.3 + t * 0.8) * 60 * ph, cy = SFY - 70 - ph * 180 + (q % 3) * 30 + 40; g.fillStyle = `rgba(225,232,245,${0.32 * a * (1 - ph * 0.5)})`; g.beginPath(); g.arc(cx, cy, 30 + ph * 40, 0, 7); g.fill(); } });
      // dust drifting in the lamp light
      L.lamps.forEach(([x, z, broke]) => { if (broke || P.dark[z] > 0 || !vis(x)) return; g.fillStyle = 'rgba(255,245,200,0.5)'; for (let q = 0; q < 9; q++) { const ph = (t * 0.05 + q * 0.113) % 1, dx = Math.sin(q * 3.7 + t * 0.4) * 110 * ph, dy = CEIL + 30 + ph * (SFY - CEIL - 40); g.fillRect(x + dx, dy, 1.6, 1.6); } });
      // searchlights
      L.search.forEach(Sl => { const sx = searchX(Sl, t); if (!vis(sx)) return; const top = { x: (Sl.a + Sl.b) / 2, y: -40 };
        const gr = g.createLinearGradient(0, 0, 0, SFY); gr.addColorStop(0, 'rgba(255,255,220,0.05)'); gr.addColorStop(1, 'rgba(255,255,220,0.32)'); g.fillStyle = gr; g.beginPath(); g.moveTo(top.x - 6, top.y); g.lineTo(top.x + 6, top.y); g.lineTo(sx + 58, SFY); g.lineTo(sx - 58, SFY); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,220,0.28)'; g.beginPath(); g.ellipse(sx, SFY, 58, 10, 0, 0, 7); g.fill();
        L.pillars.concat(L.crates.map(c => c[0])).forEach(cx => { if (Math.abs(cx - sx) < 90) { g.fillStyle = 'rgba(0,0,10,0.45)'; g.fillRect(cx - 18, SFY - 4, 36, 4); } }); });
    },
    // the dart's flight, the muzzle flash and, for people playing, the sight on whatever X would hit
    drawShot(g, m, P, i, t) {
      const S2 = P.shot; if (S2) { // a little feathered dart flies from the gun to the target
        const q = Math.min(1, S2.t / 0.14), an = Math.atan2(S2.y1 - S2.y0, S2.x1 - S2.x0);
        if (q < 1) { const dx = S2.x0 + (S2.x1 - S2.x0) * q, dy = S2.y0 + (S2.y1 - S2.y0) * q; g.save(); g.translate(dx, dy); g.rotate(an);
          g.fillStyle = '#d8dde4'; g.fillRect(-12, -1.5, 14, 3); g.fillStyle = '#4aff8a'; g.beginPath(); g.moveTo(2, -2.5); g.lineTo(8, 0); g.lineTo(2, 2.5); g.fill();
          g.fillStyle = m.players[i].color; g.beginPath(); g.moveTo(-12, 0); g.lineTo(-18, -5); g.lineTo(-15, 0); g.lineTo(-18, 5); g.fill(); g.restore(); }
        if (S2.t < 0.06) { const q = S2.t / 0.06; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(200,255,220,${0.6 * (1 - q)})`; g.beginPath(); g.arc(S2.x0, S2.y0, 3 + q * 4, 0, 7); g.fill(); g.restore(); } }
      if (m.bot(i) || P.ammo <= 0 || P.hide || P.hang || P.anim || P.caught > 0) return;
      const T = this.aim(P); if (!T) return; const pul = 1 + Math.sin(t * 8) * 0.12, R2 = 14 * pul;
      g.strokeStyle = 'rgba(140,255,190,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(T.x, T.y, R2, 0, 7); g.stroke();
      g.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(T.x + dx * (R2 - 5), T.y + dy * (R2 - 5)); g.lineTo(T.x + dx * (R2 + 5), T.y + dy * (R2 + 5)); } g.stroke();
      const E = T.k === 'en' ? T.o : null;
      const what = E ? (E.k === 'drone' ? 'shoot down' : E.k === 'heavy' ? ((E.hp === undefined ? 2 : E.hp) > 1 ? 'dart (needs 2)' : 'put to sleep') : 'put to sleep') : { lamp: 'shoot out light', cam: 'break camera', cargo: 'drop the crate', valve: 'burst steam' }[T.k];
      g.font = 'bold 12px Arial'; const w = g.measureText('Ⓧ ' + what).width + 10, ly = T.y < 90 ? T.y + 30 : T.y - 26; g.fillStyle = 'rgba(0,0,0,0.6)'; MGH.rr(g, T.x - w / 2, ly - 12, w, 17, 6); g.fill(); MGH.text(g, 'Ⓧ ' + what, T.x, ly + 1, 12, '#8affc0', 'center', 'bold'); },
    fxDraw(g, f) { const a = Math.max(0, 1 - f.t / 1.2);
      if (f.k === 'glass') { g.fillStyle = `rgba(220,240,255,${a})`; for (let q = 0; q < 10; q++) { const an = q * 0.63, d = f.t * (90 + q * 9); g.fillRect(f.x + Math.cos(an) * d * 0.7, f.y + Math.abs(Math.sin(an)) * d + f.t * f.t * 300, 3, 3); } }
      if (f.k === 'spark') { g.strokeStyle = `rgba(255,220,120,${a})`; g.lineWidth = 2; for (let q = 0; q < 8; q++) { const an = q * 0.8 + 0.3, d = 6 + f.t * 70; g.beginPath(); g.moveTo(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d + f.t * f.t * 120); g.lineTo(f.x + Math.cos(an) * (d + 8), f.y + Math.sin(an) * (d + 8) + f.t * f.t * 120); g.stroke(); }
        g.fillStyle = `rgba(80,80,90,${a * 0.5})`; g.beginPath(); g.arc(f.x, f.y - f.t * 50, 8 + f.t * 20, 0, 7); g.fill(); }
      if (f.k === 'hit' && f.t < 0.2) { const q = f.t / 0.2; g.strokeStyle = `rgba(200,255,220,${0.8 * (1 - q)})`; g.lineWidth = 1.5; for (let k2 = 0; k2 < 6; k2++) { const an = k2 * 1.05 + 0.4, r1 = 3 + q * 6, r2 = 7 + q * 10; g.beginPath(); g.moveTo(f.x + Math.cos(an) * r1, f.y + Math.sin(an) * r1); g.lineTo(f.x + Math.cos(an) * r2, f.y + Math.sin(an) * r2); g.stroke(); } }
      if (f.k === 'burst' && f.t < 0.18) { const q = f.t / 0.18; g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, 26); gr.addColorStop(0, `rgba(255,255,240,${0.3 * (1 - q)})`); gr.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, 26, 0, 7); g.fill(); g.restore(); }
      if (f.k === 'dust') { g.fillStyle = `rgba(150,145,135,${a * 0.35})`; for (let q = 0; q < 7; q++) { g.beginPath(); g.arc(f.x + (q - 3) * (14 + f.t * 40), f.y - 8 - f.t * 30 * (q % 2 + 1), 10 + f.t * 18, 0, 7); g.fill(); } } },
    // ---------------------------------------------------------------- enemies
    drawEnemies(g, P, L, cam, t) {
      P.en.forEach(E => { if (!E.alive) return; let x = E.x; if (x < cam - 300 || x > cam + 1580) return;
        const A = P.anim && P.anim.E === E ? P.anim : null;
        g.save();
        if (A && A.k === 'drag') { const q = Math.min(1, Math.max(0, (A.t - 0.2) / 0.5)); x = A.from + (A.door - A.from) * (q * q); g.translate(x, SFY); g.rotate(Math.sign(A.door - A.from || 1) * -q * 0.5); g.translate(-x, -SFY); g.globalAlpha = 1 - Math.max(0, (A.t - 0.6) / 0.15); if (A.t > 0.75) { g.restore(); return; } }
        if (A && A.k === 'ko') { const q = clamp((A.t - 0.22) / 0.6, 0, 1), jolt = A.t > 0.2 && A.t < 0.32 ? Math.sin((A.t - 0.2) * 60) * 0.12 : 0; g.translate(x, SFY); g.rotate(-Math.PI / 2 * E.dir * q * q * q + jolt); g.translate(-x, -SFY); }
        const sw = E.alarm > 0 ? 1.3 : 1, seeing = E.see > 0;
        if (E.body) { if (E.k === 'dog') this.dog(g, x, SFY, E.dir, t + E.a, { lie: 1 });
          else { const big = E.k === 'heavy', br = 1 + Math.sin(t * 2.2 + E.a) * 0.015; g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x, SFY - 1, big ? 46 : 36, 5, 0, 0, 7); g.fill();
            g.translate(x, SFY - (big ? 11 : 8)); g.rotate(-Math.PI / 2 * E.dir); g.scale(br, 1); Char.npc(g, 0, 0, big ? 24 : 17.5, big ? 'trooper' : 'security', { mood: 'sleepy', t: 0, noShadow: true, noIdle: true, look: { x: E.dir, y: 0 } }); }
          g.restore(); return; }
        if (E.anim === 'dart' && E.k !== 'dog') { const q = Math.min(1, E.ft / 0.7), w = q < 0.35 ? 0 : (q - 0.35) / 0.65; g.translate(x, SFY); g.rotate(-Math.PI / 2 * E.dir * w * w); g.translate(-x, -SFY); }
        const z = zoneOf(L, x), lit = z < 0 || !zDark(P, z);
        if (E.k === 'drone' && E.anim === 'crash') { const q = Math.min(1, E.ft / 0.8), dy = 150 + (SFY - 165) * q * q; g.translate(x + q * 30 * E.dir, dy); g.rotate(q * 5); g.fillStyle = '#3a4050'; MGH.rr(g, -22, -8, 44, 16, 6); g.fill(); g.fillStyle = '#ff7a3a'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.restore();
          g.fillStyle = 'rgba(60,60,70,0.5)'; for (let s2 = 0; s2 < 4; s2++) { g.beginPath(); g.arc(x - s2 * 8 * E.dir, dy - 10 - s2 * 10, 6 + s2 * 3, 0, 7); g.fill(); } return; }
        if (E.k === 'drone') { const dy = 150 + Math.sin(t * 2 + E.a) * 8, R2 = 58 * sw; const cg = g.createLinearGradient(0, dy, 0, SFY); cg.addColorStop(0, 'rgba(160,220,255,0.35)'); cg.addColorStop(1, 'rgba(160,220,255,0.12)'); g.fillStyle = cg; g.beginPath(); g.moveTo(x - 10, dy + 8); g.lineTo(x + 10, dy + 8); g.lineTo(x + R2, SFY); g.lineTo(x - R2, SFY); g.closePath(); g.fill();
          g.fillStyle = 'rgba(160,220,255,0.3)'; g.beginPath(); g.ellipse(x, SFY, R2, 8, 0, 0, 7); g.fill();
          g.fillStyle = '#3a4050'; MGH.rr(g, x - 22, dy - 8, 44, 16, 6); g.fill(); g.fillStyle = seeing ? '#ff3a3a' : '#8af'; g.beginPath(); g.arc(x + E.dir * 12, dy, 4, 0, 7); g.fill();
          g.strokeStyle = '#3a4050'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 14, dy - 6); g.lineTo(x + s * 26, dy - 14); g.stroke(); g.fillStyle = 'rgba(200,210,230,0.6)'; g.beginPath(); g.ellipse(x + s * 26, dy - 16, 14 * Math.abs(Math.sin(t * 40 + s)), 3, 0, 0, 7); g.fill(); }
          g.restore(); this.mark(() => { if (seeing) this.tag(g, x, dy - 28, '?', '#ffb030'); }); return; }
        if (E.k === 'dog') { const q = E.anim === 'dart' ? clamp((E.ft - 0.12) / 0.58, 0, 1) : 0;
          this.dog(g, x, SFY, E.dir, t + E.a, { walk: E.mv && !A && !E.anim, fast: E.alarm > 0, alert: seeing || E.alarm > 0, sniff: !!E.inv, lie: q * q * (3 - 2 * q), stagger: E.anim === 'dart' ? E.ft : 0 }); g.restore();
          this.mark(() => { if (E.alarm > 0) this.tag(g, x, SFY - 64, '!', '#ff5a3a'); else if (seeing) this.tag(g, x, SFY - 64, '?', '#ffb030'); }); return; }
        // guard / heavy with a flashlight cone
        const big = E.k === 'heavy', GR = big ? 24 : 17.5, hx = x + E.dir * (big ? 28 : 22), hy = SFY - (big ? 40 : 31), rng = (big ? 280 : 250) * sw;
        if (!A && !E.anim) { const cg = g.createLinearGradient(hx, 0, x + E.dir * rng, 0); cg.addColorStop(0, lit ? (seeing ? 'rgba(255,170,120,0.42)' : 'rgba(255,250,200,0.32)') : 'rgba(180,200,255,0.14)'); cg.addColorStop(1, 'rgba(255,250,200,0.02)');
          g.fillStyle = cg; g.beginPath(); g.moveTo(hx + E.dir * 10, hy); g.lineTo(x + E.dir * rng, SFY - 50 - rng * 0.38 - 26); g.lineTo(x + E.dir * rng, SFY); g.closePath(); g.fill(); }
        Char.npc(g, x, SFY - GR * 1.15, GR, big ? 'trooper' : 'security', { mood: E.anim === 'dart' ? 'sleepy' : A ? 'shock' : E.alarm > 0 ? 'angry' : E.wait > 0 || E.inv ? 'neutral' : 'determined', t: t + E.a * 0.01, walk: E.mv && !A && !E.anim ? 1 : 0, look: { x: E.dir, y: 0 },
          hands: { n: { x: -1.3, y: -0.55, d: 180, o: false, m: false }, f: { x: 0.8, y: 0.2, d: 80, o: false, m: false } },
          hold: (q, h) => { q.fillStyle = '#3a3e48'; q.beginPath(); q.roundRect(-h * 0.7, -h * 0.16, h * 0.9, h * 0.32, h * 0.08); q.fill(); q.fillStyle = '#5a5e6a'; q.beginPath(); q.roundRect(-h * 0.95, -h * 0.24, h * 0.34, h * 0.48, h * 0.08); q.fill(); q.fillStyle = '#fff8c0'; q.beginPath(); q.ellipse(-h * 0.97, 0, h * 0.06, h * 0.2, 0, 0, 7); q.fill(); } });
        g.restore();
        if (E.anim === 'dart') { g.fillStyle = '#8affc0'; g.fillRect(x - E.dir * 4, SFY - (big ? 58 : 44), 8, 2); }
        else if (!A) { const hy2 = SFY - (big ? 92 : 70); this.mark(() => { if (E.alarm > 0) this.tag(g, x, hy2, '!', '#ff5a3a'); else if (seeing) this.tag(g, x, hy2, '?', '#ffb030'); else if (E.inv) this.tag(g, x, hy2, '…', '#c8d0e0'); }); } });
    },
    // a lean guard dog (dark coat, tan points), drawn with jointed legs: trots on patrol, noses around when it heard
    // something, and when darted it staggers, folds its legs and lies down to sleep, head on its paws, breathing slowly
    dog(g, x, y, dir, t, o = {}) {
      const lie = o.lie || 0, st = 1 - lie, gait = o.walk ? (o.fast ? 15 : 10) : 0, ph = t * gait, bob = gait ? Math.abs(Math.sin(ph)) * 1.4 * st : 0;
      const wob = o.stagger && o.stagger < 0.5 ? Math.sin(o.stagger * 30) * 0.06 * (1 - o.stagger * 2) : 0, breath = lie > 0.95 ? Math.sin(t * 2.1) * 0.8 : 0;
      const H = 31 - lie * 21 - bob, coat = '#24201e', coat2 = '#342c27', tan = '#8f6031', tanD = '#6a4422';
      g.save(); g.translate(x, y); g.scale(dir, 1); g.rotate(wob);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 0, 30 + lie * 8, 4, 0, 0, 7); g.fill();
      const leg = (hx, p, front, far) => {
        const sw = gait ? Math.sin(ph + p) * st : 0, lift = gait ? Math.max(0, Math.cos(ph + p)) * st : 0;
        let a1 = front ? -0.05 + sw * 0.5 : 0.3 + sw * 0.45, a2 = front ? 0.1 - lift * 1.2 : -0.75 - lift * 0.5;
        if (o.sniff && !gait) a1 += front ? 0.08 : -0.05;
        const la1 = front ? 1.25 : 1.45, la2 = front ? 0.3 : -2.95; a1 += (la1 - a1) * lie; a2 += (la2 - a2) * lie;
        const l1 = front ? 14 : 15, l2 = front ? 15 : 15, kx = hx + Math.sin(a1) * l1, ky = -H + 3 + Math.cos(a1) * l1, fx = kx + Math.sin(a1 + a2) * l2, fy = Math.min(-1, ky + Math.cos(a1 + a2) * l2);
        g.strokeStyle = far ? '#151210' : coat2; g.lineCap = 'round'; g.lineWidth = front ? 5 : 7; g.beginPath(); g.moveTo(hx, -H + 2); g.lineTo(kx, ky); g.stroke();
        g.lineWidth = 4; g.strokeStyle = far ? '#3a2614' : tanD; g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx, fy); g.stroke();
        g.fillStyle = far ? '#3a2614' : tan; g.beginPath(); g.ellipse(fx + 2, fy + 0.5, 3.6, 2, 0, 0, 7); g.fill(); };
      leg(-15, 0.4, false, true); leg(13, Math.PI + 0.4, true, true);
      // tail: up and wagging on patrol, low when sniffing, curled on the floor asleep
      const tw = gait ? Math.sin(t * 9) * 3 : Math.sin(t * 2) * 1;
      g.strokeStyle = coat; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-23, -H - 2);
      if (lie > 0.5) g.quadraticCurveTo(-36, -4, -26 + breath, -1); else g.quadraticCurveTo(-34, -H - (o.sniff ? 2 : 10) + tw, -38, -H - (o.sniff ? 0 : 16) + tw); g.stroke();
      // body: deep chest, tucked belly, haunch
      g.fillStyle = coat; g.beginPath(); g.moveTo(-24, -H - 2); g.bezierCurveTo(-20, -H - 11, 6, -H - 12, 17, -H - 9 - breath);
      g.bezierCurveTo(25, -H - 5, 24, -H + 9 + breath, 14, -H + 11 + breath); g.bezierCurveTo(4, -H + 9, -6, -H + 4, -12, -H + 5);
      g.bezierCurveTo(-24, -H + 8, -29, -H + 2, -24, -H - 2); g.fill();
      g.fillStyle = tan; g.beginPath(); g.ellipse(17, -H + 4 + breath, 6, 5, 0.3, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.ellipse(-2, -H - 7, 16, 2.5, -0.05, 0, 7); g.fill();
      leg(-13, 0.4 + Math.PI, false, false); leg(15, 0.4, true, false);
      // neck + head (head lowered while sniffing, resting on the front paws asleep)
      const snf = o.sniff && !gait ? Math.sin(t * 7) * 1.5 : 0;
      let hx = 29, hy = -H - (o.alert ? 22 : o.sniff ? 4 : 17) + snf, ha = o.sniff ? 0.45 : o.alert ? -0.15 : 0.1;
      hx += (33 - hx) * lie; hy += (-7 - hy) * lie; ha += (0.12 - ha) * lie;
      g.fillStyle = coat; g.beginPath(); g.moveTo(12, -H - 8); g.quadraticCurveTo(hx - 6, hy - 6, hx - 2, hy - 3); g.lineTo(hx + 1, hy + 6); g.quadraticCurveTo(20, -H + 2, 14, -H + 4); g.fill();
      g.fillStyle = '#7a1e1a'; g.save(); g.translate((12 + hx) / 2 - 1, (-H - 4 + hy) / 2 + 1); g.rotate(-0.9 + lie * 0.6); g.fillRect(-1.5, -5, 3, 10); g.restore();
      g.save(); g.translate(hx, hy); g.rotate(ha);
      g.fillStyle = coat; g.beginPath(); g.ellipse(0, 0, 8.5, 7, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(4, -5); g.lineTo(17, -1.5); g.quadraticCurveTo(19, 2, 16, 4); g.lineTo(3, 6); g.fill();
      g.fillStyle = tan; g.beginPath(); g.moveTo(5, 1.5); g.lineTo(16, 2.5); g.quadraticCurveTo(15, 5, 12, 5); g.lineTo(4, 6); g.fill(); g.beginPath(); g.arc(1.5, -3.5, 1.6, 0, 7); g.fill();
      g.fillStyle = '#0c0a0a'; g.beginPath(); g.ellipse(17.5, -0.5, 2.4, 2, 0, 0, 7); g.fill();
      const ear = lie > 0.5 ? 0.9 : o.alert ? -0.15 : 0.15; g.fillStyle = coat; g.save(); g.translate(-3, -5); g.rotate(ear); g.beginPath(); g.moveTo(-3, 0); g.lineTo(0, -11); g.lineTo(4, 0); g.fill(); g.restore();
      if (lie > 0.6) { g.strokeStyle = '#0c0a0a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(1.5, -2); g.quadraticCurveTo(4, -0.5, 6, -2); g.stroke(); }
      else { g.fillStyle = o.alert ? '#ff6a3a' : '#e8e0c8'; g.beginPath(); g.arc(4, -2.5, 1.7, 0, 7); g.fill(); if (o.alert) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,90,40,0.35)'; g.beginPath(); g.arc(4, -2.5, 4, 0, 7); g.fill(); g.restore(); } }
      g.restore();
      g.restore(); },
    // ---------------------------------------------------------------- the player
    drawPlayer(g, m, P, i, t) {
      const px = P.x, flick = P.grace > 0 && P.grace < 1.4 && Math.sin(t * 30) > 0, moving = Math.abs(m.axis(i).x) > 0.3;
      const A = P.anim, L = P.L;
      if (flick || (P.hide && !(A && A.k === 'drag'))) return;
      if (P.alert > 0.02 && !P.caught && !A) { const ay = (P.hang ? SPIPE + 70 : P.y) - 86 + P.st * 32, al = P.alert; this.mark(() => { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(px - 23, ay - 1, 46, 7); g.fillStyle = al > 0.6 ? '#ff3a3a' : '#ffb030'; g.fillRect(px - 22, ay, 44 * Math.min(1, al), 5); }); }
      // in the dark (or inside steam) you're a silhouette with glowing night-vision lenses
      const z = zoneOf(L, px), shade = !P.caught && !A && !P.hang && ((z >= 0 && zDark(P, z)) || fogged(L, px, px));
      g.save(); if (shade) g.filter = 'brightness(0.55) saturate(0.45)';
      const gun = (q, h) => { q.fillStyle = '#1e2228'; q.beginPath(); q.roundRect(-h * 1.05, -h * 0.13, h * 1.05, h * 0.26, h * 0.06); q.fill(); q.fillStyle = '#2e343c'; q.fillRect(-h * 0.25, -h * 0.05, h * 0.2, h * 0.42); q.fillStyle = '#4a5260'; q.fillRect(-h * 1.05, -h * 0.13, h * 0.42, h * 0.07); };
      const shooting = P.shootT > 0.12 && P.shot;
      let head = null;
      if (A && A.k === 'drag') { // reach out of the doorway and haul him in
        const q = Math.min(1, A.t / 0.25), dir = Math.sign(A.from - A.door) || 1; if (A.t > 0.75) { g.restore(); return; }
        g.globalAlpha = A.t < 0.6 ? 1 : 1 - (A.t - 0.6) / 0.15; hero(g, m, i, A.door + dir * 10 * q, SFY, 17, 'determined', { look: { x: dir, y: 0 }, noShadow: true, hands: { n: { x: -1.9 * q - 0.3, y: -0.6, d: 180, o: true, m: false }, f: { x: -1.5 * q, y: -0.3, d: 170, o: true, m: false } } }); }
      else if (A && A.k === 'ko') { // lunge with the arm cocked → chop → hold him as he folds
        const tt = A.t, f = P.face, wind = tt < 0.2, hold = tt > 0.32;
        const n = wind ? { x: 0.7 - tt * 2, y: -1.5, d: 240, o: false, m: false } : hold ? { x: -1.3, y: -0.4 + Math.min(0.6, (tt - 0.32) * 1.2), d: 190, o: true, m: false } : { x: -1.9, y: -1.1, d: 200, o: false, m: false };
        const fa = hold ? { x: -1.0, y: 0.1, d: 170, o: true, m: false } : { x: 0.5, y: -0.2, d: 120, o: false, m: false };
        g.translate(px, P.y); g.rotate(f * (wind ? 0.08 : hold ? 0.18 : 0.26)); g.translate(-px, -P.y);
        hero(g, m, i, px, P.y, 17, 'determined', { look: { x: f, y: hold ? 0.3 : 0 }, noShadow: true, walk: wind ? 1 : 0, t: tt * 3, hands: { n, f: fa } }); }
      else if (A && A.k === 'shrug') hero(g, m, i, px - P.face * A.t * 20, P.y, 17, 'shock', { look: { x: P.face, y: 0 }, noShadow: true });
      else if (P.caught > 0) { hero(g, m, i, px, P.y, 17, 'shock', { look: { x: P.face, y: 0 }, noShadow: true, hands: { n: { x: -0.9, y: -1.8, d: 220, o: true, m: false }, f: { x: 0.9, y: -1.8, d: 140, o: true, m: false } } }); }
      else if (P.hang) { const sw = moving ? Math.sin(P.run / 18) : 0; hero(g, m, i, px, SPIPE + 70, 17, 'nervous', { look: { x: P.face, y: -0.5 }, noShadow: true, hands: { n: { x: -0.3 + sw * 0.3, y: -2.2, d: -90, o: false, m: true }, f: { x: 0.3 - sw * 0.3, y: -2.2, d: -90, o: false, m: false } }, feet: [{ x: -0.2 + sw * 0.2, lift: 0.1, tip: 0.3 }, { x: 0.3 - sw * 0.2, lift: 0.1, tip: 0.3 }] }); }
      else if (P.st > 0.04) { // going prone / elbow-crawling: body flat on the floor, arms pull in turn, legs push
        const e = P.st, r0 = 17 - 2 * e, c = moving && e > 0.9 ? P.run / 16 : 0, s1 = Math.sin(c), s2 = Math.cos(c);
        g.save(); g.translate(px, P.y); g.scale(P.face > 0 ? -1 : 1, 1);
        g.translate(r0 * 0.55 * e, -r0 * 0.62 * e - Math.abs(s1) * 1.2); g.rotate(-1.48 * e);
        const hands = shooting && e > 0.9 ? { n: { x: 0.35, y: -2.9, d: 270, o: false, m: false }, f: { x: 0.55, y: -2.5, d: 270, o: false, m: false } }
          : { n: { x: 0.55, y: -1.3 - e * (0.8 + (e > 0.9 ? 0.8 * (s1 + 1) / 2 : 0.4)), d: 270, o: false, m: false }, f: { x: -0.35, y: -1.3 - e * (0.8 + (e > 0.9 ? 0.8 * (1 - s1) / 2 : 0.4)), d: 270, o: false, m: false } };
        hero(g, m, i, 0, 0, r0, P.alert > 0.4 ? 'scared' : 'determined', { look: { x: -0.3, y: -1 }, noShadow: true, t: P.run / 30, hands, hold: shooting && e > 0.9 ? gun : undefined,
          feet: [{ x: -0.15 + s2 * 0.2 * e, lift: 0.05, tip: 0.5 * e }, { x: 0.3 - s2 * 0.2 * e, lift: 0.05, tip: 0.5 * e }] });
        g.restore();
        head = { x: px + P.face * r0 * 1.0 * e, y: P.y - 18 - (1 - e) * 20 }; }
      else { const air = !P.on, sq = air ? 1 + clamp(-P.vy / 1400, -0.15, 0.25) : 1;
        // sneaking: a low crouch-walk with the pistol held low and ready in both hands
        const sneak = moving && P.on && !shooting ? 1 : 0, bobY = sneak ? Math.abs(Math.sin(P.run / 40 * 7)) * 1.2 : 0;
        g.translate(px, P.y); g.rotate(P.face * 0.1 * sneak); g.translate(-px, -P.y + bobY + sneak * 3);
        const hands = shooting ? { n: { x: -2.0, y: -0.75, d: 180, o: false, m: false }, f: { x: -1.5, y: -0.55, d: 180, o: false, m: false } } : air ? { n: { x: -1.1, y: -1.4, d: 200, o: true, m: false }, f: { x: 0.9, y: -1.2, d: 150, o: true, m: false } }
          : { n: { x: -1.45, y: -0.15, d: 205, o: false, m: false }, f: { x: -1.1, y: -0.05, d: 200, o: false, m: false } };
        hero(g, m, i, px, P.y, 17, P.alert > 0.4 ? 'scared' : 'determined', { look: { x: P.face, y: air ? -0.4 : 0.1 * sneak }, noShadow: true, walk: sneak, t: P.run / 40, hands, hold: air ? undefined : gun });
        head = { x: px + P.face * 3, y: P.y - 17 * 2.05 }; }
      g.restore();
      { const my = (P.hang ? SPIPE + 70 : P.y) - 66 + P.st * 36 - (P.alert > 0.02 ? 14 : 0), c2 = m.players[i].color; this.mark(() => { g.fillStyle = c2; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px - 5, my - 6); g.lineTo(px + 5, my - 6); g.lineTo(px, my); g.closePath(); g.fill(); g.stroke(); }); }
      // night-vision goggles flipped down: three small green lenses while night vision is on
      if (head && P.nv) { const hx = head.x, hy = head.y, f = P.face; this.mark(() => { g.fillStyle = 'rgba(160,255,180,0.95)'; for (const [dx, dy] of [[4, -2], [10, -2], [7, 3]]) { g.beginPath(); g.arc(hx + f * dx, hy + dy, 2.1, 0, 7); g.fill(); } }); }
    },
  });
})();
