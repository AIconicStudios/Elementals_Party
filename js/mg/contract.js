'use strict';
// ===================================================================== SILENT CONTRACT (2-player duel)
// Two rival agents at a mansion gala, each with a contract on the other. Seen from the side like a doll's
// house: three floors, stairs, guards on patrol, staff-only rooms. Score by taking your rival out — and the more
// creative the better: a staged ACCIDENT (drop the chandelier, rig the gas stove, electrify the fountain
// puddle, topple the bookcase, shove them off the balcony) is worth 3, a plain takedown or a shot only 1.
// Guards who SEE you trespass, sabotage or attack chase you down and taser you (you lose your disguise and gun).
// Disguises (chef, waiter, guard) let you walk into staff areas. First to 8 points, or the most when time's up.
(() => {
  const FY = [652, 452, 252], FH = 190, X0 = 40, X1 = 1240, SPD = 150, WIN = 8, DUR = 150;
  const ROOMS = [
    { f: 0, x0: X0, x1: 400, name: 'KITCHEN', wall: '#d8d0b8', stripe: '#c8bea0', staff: ['chef', 'waiter', 'guard'] },
    { f: 0, x0: 400, x1: 880, name: 'GRAND LOBBY', wall: '#5a2a3a', stripe: '#4a1e2e' },
    { f: 0, x0: 880, x1: X1, name: 'GARDEN ROOM', wall: '#2e5a3a', stripe: '#244a2e' },
    { f: 1, x0: X0, x1: 300, name: 'GALLERY', wall: '#3a3a5e', stripe: '#30304e' },
    { f: 1, x0: 300, x1: 980, name: 'BALLROOM', wall: '#6a4a1e', stripe: '#5a3e16' },
    { f: 1, x0: 980, x1: X1, name: 'COCKTAIL BAR', wall: '#1e3a5a', stripe: '#16304e' },
    { f: 2, x0: X0, x1: 300, name: 'TERRACE', wall: null },
    { f: 2, x0: 300, x1: 760, name: 'LIBRARY', wall: '#4a2e1a', stripe: '#3e2614' },
    { f: 2, x0: 760, x1: X1, name: 'SECURITY', wall: '#3a4048', stripe: '#30363e', staff: ['guard'] },
  ];
  const STAIRS = [{ x: 450, f: 0 }, { x: 830, f: 0 }, { x: 340, f: 1 }, { x: 940, f: 1 }];
  const LOCKERS = [{ f: 0, x: 360, dis: 'chef' }, { f: 1, x: 1205, dis: 'waiter' }, { f: 2, x: 1205, dis: 'guard' }];
  const GUN = { f: 2, x: 1010 };
  const TRAPS = {
    chandelier: { name: 'CHANDELIER', f: 1, cx: 470, z0: 560, z1: 720, pts: 3, delay: 0.35, reset: 14, verb: 'cut the rope' },
    stove: { name: 'GAS STOVE', f: 0, cx: 170, z0: 40, z1: 310, pts: 3, delay: 3, reset: 15, verb: 'rig the gas' },
    puddle: { name: 'LIVE WIRE', f: 0, cx: 770, z0: 560, z1: 720, pts: 3, delay: 0.2, reset: 10, verb: 'drop the lamp in' },
    bookcase: { name: 'BOOKCASE', f: 2, cx: 430, z0: 440, z1: 575, pts: 2, delay: 0.4, reset: 14, verb: 'tip the bookcase' },
  };
  const BAL = 120; // balcony shove zone on the terrace (x < BAL)
  const staffOK = (P) => { const r = room(P.f, P.x); return !r.staff || (P.dis && r.staff.includes(P.dis)); };
  const room = (f, x) => ROOMS.find(r => r.f === f && x >= r.x0 && x < r.x1) || ROOMS[0];
  const hero = (g, m, i, x, feet, r, mood, o = {}) => { const p = m.players[i]; Char.draw(g, x, feet - r * 1.15, r, p.el.id, p.color, Object.assign({ mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noIdle: true }, o)); };
  let S0 = null;

  MG.def({
    id: 'contract', name: 'Silent Contract', type: 'Duel', mode: 'duel', dur: DUR,
    controls: 'Move · UP/DOWN at stairs · A disguise / grab gun · B takedown / trigger accident / shoot',
    rows: [['stick', 'Walk · UP or DOWN on a staircase to change floors'], ['a', 'At a locker: put on the disguise · at the gun case: take the silenced pistol'], ['b', 'Behind your rival: takedown · at a ⚠ spot: trigger the accident · with the pistol: shoot']],
    how: 'Two rival agents, one mansion party — and each has a contract on the other. A takedown from BEHIND or a pistol shot scores 1. A staged ACCIDENT scores 3: cut the rope as your rival walks under the CHANDELIER, rig the GAS STOVE (it blows 3 seconds later), drop the lamp into the fountain PUDDLE, tip the BOOKCASE, or shove them off the BALCONY. Walking up to someone\'s FRONT only shoves them. GUARDS who see you trespass, attack or tamper chase you and taser you (you lose your disguise and gun). Lockers give disguises: CHEF or WAITER for the kitchen, GUARD for the security room (the silenced pistol is in there). Watch the BONUS contract — that method scores double. First to 8 points wins.',
    wins: 'First agent to 8 points — or the most when time runs out.',
    init(m, S) {
      S0 = S; S.on = DU.pair(m); S.t = 0; S.over = false; S.feed = []; S.fx = [];
      S.p = S.on.map((i, k) => ({ x: k ? 1150 : 120, f: k ? 0 : 1, face: k ? -1 : 1, dis: null, gun: 0, cd: 0, stun: 0, dead: 0, inv: 1.5, tr: null, sc: 0, walk: 0, chased: 0 }));
      S.p[0].x = 600; S.p[0].f = 0; S.p[1].x = 680; S.p[1].f = 1;
      S.trap = {}; Object.keys(TRAPS).forEach(k => S.trap[k] = { st: 'ready', t: 0, by: -1 });
      S.guards = [{ f: 0, x: 300, a: 60, b: 860 }, { f: 1, x: 800, a: 320, b: 1220 }, { f: 2, x: 900, a: 330, b: 1225 }].map(G => Object.assign(G, { face: 1, pause: 0, chase: -1, chT: 0, stun: 0 }));
      S.guests = [[0, 520], [0, 990], [0, 1120], [1, 420], [1, 820], [1, 880], [1, 1080], [2, 560], [2, 180]].map(([f, x], k) => ({ f, x, hx: x, ph: k * 1.3, panic: 0, kind: k % 3 }));
      S.gunT = 0; S.gunHere = true;
      S.bonus = R.pick(['chandelier', 'stove', 'puddle', 'bookcase', 'balcony']); S.bonusT = 30;
    },
    say(S, text, col = '#ffe680') { S.feed.unshift({ text, col, t: 0 }); S.feed.length = Math.min(S.feed.length, 3); },
    // can a guard on this floor see position x?
    seenBy(S, f, x) { return S.guards.find(G => G.f === f && G.stun <= 0 && (Math.abs(x - G.x) < 46 || (Math.sign(x - G.x) === G.face && Math.abs(x - G.x) < 320))); },
    alarm(m, S, k, why) { const P = S.p[k], G = this.seenBy(S, P.f, P.x); if (!G || G.chase === k) return false; G.chase = k; G.chT = 7; P.chased = 7; this.say(S, `🚨 ${m.players[S.on[k]].name} spotted: ${why}!`, '#ff8a7a'); if (!m.bot(S.on[k])) Sfx.bad(); return true; },
    kill(m, S, k, v, how, pts) {
      const P = S.p[k], V = S.p[v]; if (V.dead > 0 || V.inv > 0) return;
      const bonus = how === S.bonus ? 2 : 1; let p = pts * bonus;
      P.sc += p; V.dead = 2.6; V.how = how; V.dx = V.x; V.df = V.f; V.tr = null; V.gun = 0; V.dis = null; V.stun = 0; V.dt = 0;
      const nm = m.players[S.on[k]].name, vn = m.players[S.on[v]].name;
      const line = { chandelier: `${nm} dropped the CHANDELIER on ${vn}!`, stove: `${vn} was cooking near a rigged GAS STOVE…`, puddle: `${vn} stepped in the LIVE puddle!`, bookcase: `${nm} buried ${vn} under the BOOKCASE!`, balcony: `${nm} shoved ${vn} off the BALCONY!`, takedown: `${nm} took ${vn} down from behind.`, shot: `${nm} got ${vn} with the silenced pistol.` }[how];
      this.say(S, `${line}  +${p}${bonus > 1 ? ' (BONUS ×2)' : ''}`, m.players[S.on[k]].color);
      S.guests.forEach(Gs => { if (Gs.f === V.f && Math.abs(Gs.x - V.x) < 320) Gs.panic = 2.5; });
      if (!m.bot(S.on[k]) || !m.bot(S.on[v])) { how === 'takedown' || how === 'shot' ? Sfx.punch() : Sfx.boom(); }
      MGH.shake && MGH.shake(how === 'takedown' || how === 'shot' ? 3 : 7);
      if (P.sc >= WIN && !S.over) { S.over = true; S.endT = 2; }
    },
    trigger(m, S, k, key) {
      const T = S.trap[key], D = TRAPS[key]; if (T.st !== 'ready') return;
      T.st = 'armed'; T.t = D.delay; T.by = k; this.alarm(m, S, k, 'tampering');
      if (!m.bot(S.on[k])) Sfx.tone(key === 'stove' ? 300 : 700, 0.1, 'square', 0.04, key === 'stove' ? 0 : -300);
    },
    update(m, S, dt) {
      S.t += dt; const t = S.t;
      if (S.over) { S.endT -= dt; if (S.endT <= 0 && !m.done) m.finish(this.score(m, S)); }
      S.feed.forEach(q => q.t += dt); S.feed = S.feed.filter(q => q.t < 5);
      S.fx.forEach(f => f.t += dt); S.fx = S.fx.filter(f => f.t < (f.life || 0.8));
      S.bonusT -= dt; if (S.bonusT <= 0) { S.bonusT = 30; S.bonus = R.pick(['chandelier', 'stove', 'puddle', 'bookcase', 'balcony'].filter(b => b !== S.bonus)); this.say(S, `📜 NEW BONUS CONTRACT: ${S.bonus === 'balcony' ? 'BALCONY' : TRAPS[S.bonus].name} scores ×2`, '#9fe8ff'); }
      if (!S.gunHere) { S.gunT -= dt; if (S.gunT <= 0) S.gunHere = true; }
      // ---- traps
      Object.keys(TRAPS).forEach(key => { const T = S.trap[key], D = TRAPS[key]; T.t -= dt;
        if (T.st === 'armed' && T.t <= 0) { T.st = 'spent'; T.t = D.reset; T.fire = 0;
          S.fx.push({ k: key, t: 0, life: 1.2 });
          S.p.forEach((V, v) => { if (V.dead > 0 || V.tr || V.f !== D.f) return; const inZ = key === 'stove' ? Math.abs(V.x - D.cx) < 150 : V.x >= D.z0 && V.x <= D.z1;
            if (inZ) { if (v === T.by) { // caught in your own trap: your rival gets the points
                const o = 1 - v; this.kill(m, S, o, v, key, D.pts); } else this.kill(m, S, T.by, v, key, D.pts); } });
          S.guests.forEach(Gs => { if (Gs.f === D.f && Math.abs(Gs.x - (D.z0 + D.z1) / 2) < 300) Gs.panic = 2.5; });
          if (m.players.some((p, i) => !m.bot(i))) { key === 'puddle' ? Sfx.tone(90, 0.5, 'sawtooth', 0.06, 40) : Sfx.boom(); } }
        else if (T.st === 'spent' && T.t <= 0) { T.st = 'ready'; } });
      // ---- guards: patrol, or chase whoever they saw
      S.guards.forEach(G => {
        G.stun -= dt;
        if (G.chase >= 0) { const P = S.p[G.chase]; G.chT -= dt;
          if (P.dead > 0 || P.f !== G.f || P.tr || G.chT <= 0) { G.chase = -1; P.chased = 0; }
          else { G.face = Math.sign(P.x - G.x) || G.face; G.x += G.face * 205 * dt;
            if (Math.abs(P.x - G.x) < 26) { P.stun = 2.4; P.gun = 0; P.dis = null; P.chased = 0; G.chase = -1; this.say(S, `⚡ ${m.players[S.on[S.p.indexOf(P)]].name} got tasered by security!`, '#ffd34d'); S.fx.push({ k: 'zap', x: P.x, f: P.f, t: 0 }); if (!m.bot(S.on[S.p.indexOf(P)])) Sfx.tone(120, 0.4, 'sawtooth', 0.05, 60); } }
          return; }
        if (G.pause > 0) { G.pause -= dt; return; }
        G.x += G.face * 62 * dt; if (G.x > G.b) { G.x = G.b; G.face = -1; G.pause = 1.2; } if (G.x < G.a) { G.x = G.a; G.face = 1; G.pause = 1.2; }
      });
      S.guests.forEach(Gs => { Gs.ph += dt; Gs.panic -= dt; const tx = Gs.hx + Math.sin(Gs.ph * 0.4) * 30; Gs.x += (tx - Gs.x) * dt * (Gs.panic > 0 ? 0 : 0.8); });
      // ---- agents
      S.p.forEach((P, k) => {
        const i = S.on[k], O = S.p[1 - k];
        P.cd -= dt; P.inv -= dt; P.chased -= dt;
        if (P.dead > 0) { P.dead -= dt; P.dt += dt; if (P.dead <= 0) { const spots = [{ f: 0, x: 640 }, { f: 0, x: 1170 }, { f: 1, x: 1120 }, { f: 2, x: 600 }].filter(s => s.f !== O.f || Math.abs(s.x - O.x) > 300); const s = R.pick(spots.length ? spots : [{ f: 0, x: 640 }]); P.x = s.x; P.f = s.f; P.inv = 2; P.stun = 0; } return; }
        if (P.tr) { P.tr.t += dt; if (P.tr.t > 0.22 && !P.tr.sw) { P.tr.sw = true; P.f = P.tr.to; } if (P.tr.t > 0.45) P.tr = null; return; }
        if (P.grab) { P.grab.t += dt;
          if (O.dead > 0 || O.tr) { P.grab = null; O.held = false; }
          else if (P.grab.t >= 0.75) { P.grab = null; O.held = false; this.kill(m, S, k, 1 - k, 'takedown', 1); }
          return; }
        if (P.held) { const G2 = S.p[1 - k].grab; if (!G2) { P.held = false; } else { if (m.pressed(i, 'b') && G2.t < 0.4 && !P.triedFree) { S.p[1 - k].grab = null; P.held = false; S.p[1 - k].stun = 1.2; this.say(S, `💪 ${m.players[i].name} breaks free!`, '#9fffa0'); if (!m.bot(i)) Sfx.punch(); } else if (m.pressed(i, 'b')) P.triedFree = true; return; } }
        P.triedFree = false;
        if (P.stun > 0) { P.stun -= dt; return; }
        const a = m.axis(i), sx = Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0;
        if (sx) { P.face = sx; P.x += sx * SPD * dt; P.walk += dt; }
        P.x = clamp(P.x, P.f === 2 ? 64 : X0 + 14, X1 - 14);
        // stairs
        const st = STAIRS.find(s => Math.abs(s.x - P.x) < 24 && (s.f === P.f || s.f === P.f - 1));
        if (st && a.y < -0.6 && st.f === P.f) { P.tr = { t: 0, to: P.f + 1 }; P.x = st.x; }
        else if (st && a.y > 0.6 && st.f === P.f - 1) { P.tr = { t: 0, to: P.f - 1 }; P.x = st.x; }
        // trespassing in staff areas
        if (!staffOK(P)) this.alarm(m, S, k, 'trespassing');
        // A: lockers and the gun case
        if (m.pressed(i, 'a')) {
          const L = LOCKERS.find(L => L.f === P.f && Math.abs(L.x - P.x) < 34);
          if (L) { P.dis = P.dis === L.dis ? null : L.dis; S.fx.push({ k: 'poof', x: P.x, f: P.f, t: 0 }); if (!m.bot(i)) Sfx.tone(520, 0.08, 'triangle', 0.05, 300); }
          else if (P.f === GUN.f && Math.abs(P.x - GUN.x) < 34 && S.gunHere && !P.gun) { P.gun = 2; S.gunHere = false; S.gunT = 25; if (!m.bot(i)) Sfx.tone(300, 0.1, 'square', 0.04, 200); }
        }
        // B: takedown / accident / shot
        if (m.pressed(i, 'b') && P.cd <= 0) { P.cd = 0.5;
          const dx = O.x - P.x, near = O.dead <= 0 && !O.tr && !O.held && O.f === P.f && Math.abs(dx) < 46 && O.inv <= 0;
          const trap = Object.keys(TRAPS).find(key => TRAPS[key].f === P.f && Math.abs(TRAPS[key].cx - P.x) < 30 && S.trap[key].st === 'ready');
          if (near) { P.face = Math.sign(dx) || P.face;
            const behind = O.face === Math.sign(dx) || O.stun > 0;
            if (P.f === 2 && O.x < BAL && P.x > O.x) { this.alarm(m, S, k, 'attacking'); this.kill(m, S, k, 1 - k, 'balcony', 3); }
            else if (behind) { this.alarm(m, S, k, 'attacking'); P.grab = { t: 0 }; O.held = true; O.face = -Math.sign(dx); P.x = O.x - Math.sign(dx) * 26; if (!m.bot(i) || !m.bot(S.on[1 - k])) Sfx.tone(200, 0.15, 'sawtooth', 0.04, -60); }
            else { O.x += Math.sign(dx) * 44; O.stun = 0.6; O.face = -Math.sign(dx); if (!m.bot(i)) Sfx.punch(); this.say(S, `${m.players[i].name} shoves ${m.players[S.on[1 - k]].name}!`, '#ddd'); } }
          else if (trap) this.trigger(m, S, k, trap);
          else if (P.gun > 0) { P.gun--; this.alarm(m, S, k, 'gunfire');
            const hit = O.dead <= 0 && !O.tr && O.f === P.f && Math.sign(O.x - P.x) === P.face && O.inv <= 0;
            S.fx.push({ k: 'shot', x: P.x, f: P.f, face: P.face, to: hit ? O.x : (P.face > 0 ? X1 : X0), t: 0, life: 0.25 });
            if (!m.bot(i) || !m.bot(S.on[1 - k])) Sfx.tone(1400, 0.06, 'square', 0.04, -900);
            if (hit) this.kill(m, S, k, 1 - k, 'shot', 1); }
        }
      });
      // spectators
      if (t > DUR + 5 && !S.over) { S.over = true; S.endT = 0; }
    },
    // ---------------------------------------------------------------- bots
    bot(m, S, i, dt) {
      const v = m.vin[i]; v.a = v.b = false; v.ax = v.ay = 0; const k = S.on.indexOf(i); if (k < 0) return;
      const P = S.p[k], O = S.p[1 - k]; const tap = key => { v[key] = !m.prev[i][key]; };
      if (P.held) { const G2 = O.grab; if (G2 && G2.t > (P.bEsc = P.bEsc || R.range(0.12, 0.7))) { tap('b'); P.bEsc = 0; } return; }
      if (P.tr) { P.sCD = R.range(1.2, 2.6); return; } P.sCD = (P.sCD || 0) - dt;
      if (P.dead > 0 || P.stun > 0 || P.grab) return;
      const goTo = (f, x) => { if (P.f === f) { const d = x - P.x; v.ax = Math.abs(d) > 6 ? Math.sign(d) : 0; return Math.abs(d) <= 8; }
        const st = STAIRS.filter(s => (f > P.f ? s.f === P.f : s.f === P.f - 1)).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0];
        if (!st) return false; if (P.sCD > 0) { const d = (st.x > 640 ? st.x - 160 : st.x + 160) - P.x; v.ax = Math.abs(d) > 8 ? Math.sign(d) : 0; return false; } const d = st.x - P.x; if (Math.abs(d) > 10) v.ax = Math.sign(d); else v.ay = f > P.f ? -1 : 1; return false; };
      P.bt = (P.bt || 0) - dt; P.bSkill = P.bSkill || R.range(0.6, 1);
      // run from a chasing guard: get off this floor
      if (P.chased > 0) { goTo(P.f === 0 ? 1 : P.f - 1, 0); return; }
      // get out of a trap zone if the rival is near its trigger
      const danger = Object.keys(TRAPS).find(key => { const D = TRAPS[key]; return S.trap[key].st !== 'spent' && D.f === P.f && (key === 'stove' ? Math.abs(P.x - D.cx) < 160 : P.x >= D.z0 - 10 && P.x <= D.z1 + 10) && (S.trap[key].st === 'armed' || (O.f === D.f && Math.abs(O.x - D.cx) < 70)); });
      if (danger && Math.random() < P.bSkill) { const D = TRAPS[danger]; v.ax = danger === 'stove' ? 1 : (P.x - D.z0 < D.z1 - P.x ? -1 : 1); return; }
      // spring a trap on the rival
      if (O.dead <= 0 && !O.tr) for (const key of Object.keys(TRAPS)) { const D = TRAPS[key]; if (S.trap[key].st !== 'ready' || O.f !== D.f) continue;
        const inZ = key === 'stove' ? Math.abs(O.x - D.cx) < 110 : O.x >= D.z0 + 8 && O.x <= D.z1 - 8;
        if (inZ && P.f === D.f && Math.abs(P.x - D.cx) < 260) { if (goTo(D.f, D.cx) || Math.abs(P.x - D.cx) < 24) tap('b'); return; } }
      // balcony shove / takedown / shot
      const dx = O.x - P.x;
      if (O.dead <= 0 && O.f === P.f && !O.tr && !O.held && (P.mode !== 'ambush' || Math.abs(dx) < 120)) {
        if (P.gun && Math.abs(dx) < 520 && Math.random() < 0.04) { v.ax = Math.sign(dx); if (P.face === Math.sign(dx)) tap('b'); return; }
        const want = O.x - O.face * 34; // stand behind them
        if (Math.abs(dx) < 44 && (O.face === Math.sign(dx) || O.stun > 0 || (P.f === 2 && O.x < BAL))) { if (P.bt <= 0) { P.bt = R.range(0.1, 0.4) / P.bSkill; tap('b'); } return; }
        goTo(P.f, want); return;
      }
      // grab the pistol now and then (in a guard disguise if possible)
      if (!P.gun && S.gunHere && P.bGun === undefined) P.bGun = Math.random() < 0.35;
      if (!P.gun && S.gunHere && P.bGun) { if (P.dis !== 'guard') { if (goTo(2, 1205)) tap('a'); return; } if (goTo(GUN.f, GUN.x)) { tap('a'); P.bGun = undefined; } return; }
      if (O.dead > 0) { goTo(1, 640); return; }
      // alternate between hunting and lying in wait at a trap
      P.mode = P.mode || 'hunt'; P.modeT = (P.modeT || 0) - dt; if (P.modeT <= 0) { P.mode = Math.random() < 0.5 ? 'ambush' : 'hunt'; P.modeT = R.range(6, 11); P.amb = R.pick(Object.keys(TRAPS).filter(q => S.trap[q].st === 'ready').concat([S.bonus]).filter(q => TRAPS[q])); }
      if (P.mode === 'ambush' && P.amb && S.trap[P.amb].st === 'ready') { const D = TRAPS[P.amb]; goTo(D.f, D.cx + (D.cx < (D.z0 + D.z1) / 2 ? -14 : 14)); return; }
      goTo(O.f, O.x);
    },
    score(m, S) { return DU.scores(m, S.p[0].sc, S.p[1].sc); },
    fmt(s) { return s < 0 ? 'watching' : `${s} pts`; },
    hud(m, S, i) { const k = S.on.indexOf(i); return k < 0 ? '👀 watching' : `🎯 ${S.p[k].sc} pts${S.p[k].dis ? ' · ' + S.p[k].dis : ''}${S.p[k].gun ? ' · 🔫' + S.p[k].gun : ''}`; },
    // ---------------------------------------------------------------- drawing
    house() { return GX.bake('contract-house', (g) => {
      // night sky and garden
      const sky = g.createLinearGradient(0, 40, 0, 720); sky.addColorStop(0, '#0a0c24'); sky.addColorStop(1, '#2a2050'); g.fillStyle = sky; g.fillRect(0, 40, 1280, 680);
      for (let k = 0; k < 70; k++) { g.fillStyle = `rgba(255,255,255,${0.3 + (k % 5) * 0.12})`; g.fillRect((k * 197) % 1280, 44 + (k * 71) % 200, 2, 2); }
      g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(150, 100, 26, 0, 7); g.fill(); g.fillStyle = '#0a0c24'; g.beginPath(); g.arc(162, 94, 22, 0, 7); g.fill();
      g.fillStyle = '#16301e'; g.fillRect(0, 660, 1280, 60);
      // roof
      g.fillStyle = '#2a1a2a'; g.beginPath(); g.moveTo(290, FY[2] - FH); g.lineTo(760, FY[2] - FH - 60); g.lineTo(1260, FY[2] - FH); g.closePath(); g.fill();
      ROOMS.forEach(r => { const top = FY[r.f] - FH;
        if (!r.wall) return;
        g.fillStyle = r.wall; g.fillRect(r.x0, top, r.x1 - r.x0, FH);
        g.fillStyle = r.stripe; for (let x = r.x0 + 10; x < r.x1; x += 34) g.fillRect(x, top, 12, FH);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(r.x0, FY[r.f] - 26, r.x1 - r.x0, 26); // wainscot
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(r.x0, FY[r.f] - 28, r.x1 - r.x0, 3);
        // windows
        for (let x = r.x0 + 60; x < r.x1 - 60; x += 160) { g.fillStyle = '#1a1e40'; g.fillRect(x, top + 34, 46, 70); g.fillStyle = '#fff6d0'; g.globalAlpha = 0.15; g.fillRect(x + 4, top + 38, 18, 30); g.globalAlpha = 1; g.strokeStyle = '#c8a050'; g.lineWidth = 3; g.strokeRect(x, top + 34, 46, 70); g.fillStyle = '#c8a050'; g.fillRect(x + 21, top + 34, 3, 70); g.fillRect(x, top + 66, 46, 3); }
        g.fillStyle = '#000'; g.fillRect(r.x1 - 3, top, 6, FH - 64); // partition wall above the doorway
        g.font = 'bold 13px Georgia'; g.textAlign = 'left'; g.fillStyle = 'rgba(255,240,200,0.75)'; g.fillText(r.name, r.x0 + 10, top + 20);
        if (r.staff) { g.fillStyle = '#c0392b'; MGH.rr(g, r.x0 + 10, top + 26, r.staff.length > 1 ? 150 : 96, 18, 5); g.fill(); g.font = 'bold 11px sans-serif'; g.fillStyle = '#fff'; g.fillText(r.staff.length > 1 ? 'STAFF ONLY · chef/waiter' : 'GUARDS ONLY', r.x0 + 16, top + 39); } });
      // terrace: balcony rail and potted plants
      const tt = FY[2]; g.fillStyle = '#c8c0b0'; g.fillRect(X0, tt - 40, 6, 40); for (let x = X0; x < 300; x += 18) g.fillRect(x, tt - 36, 5, 36); g.fillRect(X0, tt - 42, 260, 7);
      g.font = 'bold 12px sans-serif'; g.fillStyle = 'rgba(255,240,200,0.7)'; g.fillText('TERRACE', X0 + 70, tt - FH + 20);
      // floors
      FY.forEach(y => { g.fillStyle = '#6a3e1e'; g.fillRect(X0 - 10, y, X1 - X0 + 20, 14); g.fillStyle = '#8a5a2e'; g.fillRect(X0 - 10, y, X1 - X0 + 20, 4); });
      g.fillStyle = '#6a3e1e'; g.fillRect(300, FY[2] - FH - 10, X1 - 290, 12);
      g.fillStyle = '#1a0e10'; g.fillRect(X0 - 12, FY[2] - FH + 120, 10, 2 * FH + FH - 120 + 14); g.fillRect(X1 + 2, FY[2] - FH, 10, 3 * FH + 14);
      // staircases
      STAIRS.forEach(s => { const y = FY[s.f]; g.fillStyle = 'rgba(40,20,10,0.55)'; for (let k = 0; k < 10; k++) g.fillRect(s.x - 34 + k * 6, y - k * 19 - 19, 22, 6); g.strokeStyle = '#c8a050'; g.lineWidth = 3; g.beginPath(); g.moveTo(s.x - 30, y - 30); g.lineTo(s.x + 32, y - FH - 20); g.stroke(); });
      // set dressing: kitchen counters, bar, bookshelves, plants, art
      g.fillStyle = '#9aa0a8'; g.fillRect(230, FY[0] - 44, 120, 44); g.fillStyle = '#6a7078'; g.fillRect(230, FY[0] - 48, 120, 6);
      g.fillStyle = '#3a1e10'; g.fillRect(1000, FY[1] - 50, 160, 50); g.fillStyle = '#c8a050'; g.fillRect(1000, FY[1] - 54, 160, 5);
      for (let k = 0; k < 6; k++) { g.fillStyle = ['#e74c3c', '#f1c40f', '#2ecc71', '#9b59b6', '#3498db', '#e67e22'][k]; g.fillRect(1010 + k * 24, FY[1] - 120, 10, 26); }
      for (let x = 600; x < 740; x += 60) { g.fillStyle = '#2a160a'; g.fillRect(x, FY[2] - 150, 50, 150); for (let s = 0; s < 4; s++) for (let b = 0; b < 6; b++) { g.fillStyle = ['#8e2a2a', '#2a5a8e', '#2a8e4a', '#c8a050'][(s + b + x) % 4]; g.fillRect(x + 4 + b * 7, FY[2] - 146 + s * 36, 5, 30); } }
      [[60, 1], [250, 1], [1100, 0], [960, 0]].forEach(([x, f]) => { g.fillStyle = '#c8a050'; g.fillRect(x - 30, FY[f] - FH + 50, 60, 44); g.fillStyle = ['#7a3a8a', '#2a6a8a', '#8a6a2a', '#3a8a5a'][x % 4]; g.fillRect(x - 25, FY[f] - FH + 55, 50, 34); });
      [[920, 0], [1220, 0], [280, 2], [200, 2]].forEach(([x, f]) => { g.fillStyle = '#8a4a2a'; g.fillRect(x - 12, FY[f] - 26, 24, 26); g.fillStyle = '#2e8a3e'; g.beginPath(); g.arc(x, FY[f] - 40, 20, 0, 7); g.fill(); });
    }); },
    draw(m, S, g) {
      const t = S.t || 0; GX.blit(g, this.house());
      // ---- props
      // chandelier
      { const T = S.trap.chandelier, D = TRAPS.chandelier, top = FY[1] - FH, cx = (D.z0 + D.z1) / 2; let cy = top + 50;
        if (T.st === 'armed') cy += Math.sin(t * 60) * 2; if (T.st === 'spent') { const f = S.fx.find(e => e.k === 'chandelier'); cy = f ? Math.min(FY[1] - 30, top + 50 + f.t * f.t * 1400) : FY[1] - 30; }
        if (T.st === 'ready' || T.st === 'armed') { g.strokeStyle = '#ddd'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, top); g.lineTo(cx, cy - 16); g.moveTo(cx, top + 6); g.lineTo(D.cx, top + 6); g.lineTo(D.cx, FY[1] - 60); g.stroke(); g.fillStyle = '#c8a050'; g.fillRect(D.cx - 6, FY[1] - 66, 12, 12); }
        g.save(); g.translate(cx, cy); if (T.st === 'spent' && cy >= FY[1] - 31) g.rotate(0.15);
        g.fillStyle = '#e8c060'; g.fillRect(-70, -6, 140, 10); g.fillRect(-4, -18, 8, 22); g.beginPath(); g.moveTo(-50, 4); g.quadraticCurveTo(0, 30, 50, 4); g.lineWidth = 4; g.strokeStyle = '#e8c060'; g.stroke();
        for (let k = -3; k <= 3; k++) { g.fillStyle = '#fff'; g.fillRect(k * 22 - 2, -16, 4, 10); if (T.st !== 'spent') { g.fillStyle = '#ffcf40'; g.beginPath(); g.arc(k * 22, -19, 3 + Math.sin(t * 9 + k), 0, 7); g.fill(); } g.fillStyle = 'rgba(200,240,255,0.8)'; g.fillRect(k * 22 - 2, 8, 4, 8); }
        g.restore(); if (T.st !== 'spent') MGH.glow(g, cx, cy, 120, 'rgba(255,220,140,0.12)'); }
      // gas stove
      { const T = S.trap.stove, D = TRAPS.stove, x = D.cx, y = FY[0];
        g.fillStyle = '#4a4e56'; g.fillRect(x - 40, y - 56, 80, 56); g.fillStyle = '#20242a'; g.fillRect(x - 32, y - 40, 64, 30); g.fillStyle = '#7a7e86'; g.fillRect(x - 42, y - 60, 84, 6);
        g.fillStyle = '#5aa0ff'; for (let k = -1; k <= 1; k += 2) { g.beginPath(); g.arc(x + k * 20, y - 63, 5 + Math.sin(t * 20 + k), Math.PI, 0); g.fill(); }
        g.fillStyle = '#b0b4bc'; g.fillRect(x + 14, y - 82, 30, 18); // pot
        if (T.st === 'armed') { const p = 1 - T.t / D.delay; g.fillStyle = `rgba(180,255,120,${0.25 + p * 0.3})`; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x - 20 + Math.sin(t * 3 + k) * 30, y - 70 - ((t * 40 + k * 20) % 80), 10 + k * 2, 0, 7); g.fill(); } g.fillStyle = '#ff4040'; MGH.text(g, `${Math.ceil(T.t)}`, x, y - 100, 18, '#ff6060', 'center', 'bold'); } }
      // fountain puddle and lamp
      { const T = S.trap.puddle, D = TRAPS.puddle, y = FY[0], cx = (D.z0 + D.z1) / 2;
        g.fillStyle = 'rgba(80,170,255,0.55)'; g.beginPath(); g.ellipse(cx, y - 3, (D.z1 - D.z0) / 2, 7, 0, 0, 7); g.fill();
        g.fillStyle = '#b8b0a0'; g.fillRect(cx - 40, y - 36, 80, 34); g.fillRect(cx - 8, y - 90, 16, 56); g.fillStyle = '#d8d0c0'; g.fillRect(cx - 46, y - 40, 92, 6); g.fillRect(cx - 24, y - 92, 48, 6);
        g.fillStyle = 'rgba(140,210,255,0.7)'; for (let k = -1; k <= 1; k += 2) { g.beginPath(); g.moveTo(cx + k * 6, y - 94); g.quadraticCurveTo(cx + k * 40, y - 120, cx + k * 44, y - 40); g.lineWidth = 3; g.strokeStyle = 'rgba(140,210,255,0.7)'; g.stroke(); }
        const lx = D.cx; g.fillStyle = '#3a2a1a'; g.fillRect(lx - 3, y - 100, 6, 100); g.fillStyle = T.st === 'spent' ? '#555' : '#ffe08a'; g.beginPath(); g.moveTo(lx - 22, y - 100); g.lineTo(lx + 22, y - 100); g.lineTo(lx + 14, y - 124); g.lineTo(lx - 14, y - 124); g.fill();
        if (T.st !== 'spent') MGH.glow(g, lx, y - 110, 60, 'rgba(255,220,140,0.2)');
        g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, y - 2); g.quadraticCurveTo(lx - 20, y + 2, D.z1 - 10, y - 4); g.stroke(); }
      // bookcase
      { const T = S.trap.bookcase, D = TRAPS.bookcase, y = FY[2]; const f = S.fx.find(e => e.k === 'bookcase'); let ang = 0;
        if (T.st === 'armed') ang = Math.sin(t * 40) * 0.03; if (T.st === 'spent') ang = f ? Math.min(Math.PI / 2, f.t * f.t * 9) : Math.PI / 2;
        g.save(); g.translate(D.cx + 36, y); g.rotate(ang); g.fillStyle = '#3a1e0e'; g.fillRect(-36, -170, 36, 170);
        for (let s = 0; s < 5; s++) for (let b = 0; b < 4; b++) { g.fillStyle = ['#8e2a2a', '#2a5a8e', '#2a8e4a', '#c8a050'][(s + b) % 4]; g.fillRect(-32 + b * 8, -164 + s * 33, 6, 28); }
        g.restore(); }
      // lockers & gun case
      LOCKERS.forEach(L => { const y = FY[L.f]; g.fillStyle = '#5a6a7a'; g.fillRect(L.x - 18, y - 80, 36, 80); g.fillStyle = '#7a8a9a'; g.fillRect(L.x - 15, y - 77, 30, 74); g.fillStyle = '#333'; g.fillRect(L.x + 8, y - 44, 3, 10);
        MGH.text(g, { chef: '👨‍🍳', waiter: '🤵', guard: '💂' }[L.dis], L.x, y - 86, 18, '#fff', 'center'); });
      { const y = FY[GUN.f]; g.fillStyle = '#20242a'; g.fillRect(GUN.x - 26, y - 60, 52, 34); g.fillStyle = '#1a1a1a'; g.fillRect(GUN.x - 30, y - 26, 4, 26); g.fillRect(GUN.x + 26, y - 26, 4, 26);
        if (S.gunHere) { g.fillStyle = '#9aa0a8'; g.fillRect(GUN.x - 18, y - 48, 30, 8); g.fillRect(GUN.x - 18, y - 48, 8, 14); g.fillStyle = '#555'; g.fillRect(GUN.x + 10, y - 47, 10, 6); } else MGH.text(g, `${Math.ceil(S.gunT)}`, GUN.x, y - 36, 13, '#888', 'center'); }
      // ⚠ trigger markers
      Object.keys(TRAPS).forEach(key => { const D = TRAPS[key], T = S.trap[key]; if (T.st !== 'ready') return; const y = FY[D.f] - 140, b = Math.sin(t * 4 + D.cx) * 3; g.fillStyle = key === S.bonus ? '#ffd34d' : 'rgba(255,90,60,0.9)'; g.beginPath(); g.moveTo(D.cx, y - 12 + b); g.lineTo(D.cx + 11, y + 8 + b); g.lineTo(D.cx - 11, y + 8 + b); g.fill(); MGH.text(g, '!', D.cx, y + 6 + b, 13, '#000', 'center', 'bold'); });
      // guests
      S.guests.forEach(Gs => { const y = FY[Gs.f], x = Gs.x, sh = Gs.panic > 0 ? Math.sin(t * 30) * 2 : 0, col = ['#2a2a3a', '#8a2a4a', '#2a4a7a'][Gs.kind];
        g.fillStyle = col; if (Gs.kind === 1) { g.beginPath(); g.moveTo(x - 13 + sh, y); g.lineTo(x + 13 + sh, y); g.lineTo(x + 5 + sh, y - 34); g.lineTo(x - 5 + sh, y - 34); g.fill(); } else g.fillRect(x - 9 + sh, y - 36, 18, 36);
        g.fillStyle = '#fff'; if (Gs.kind !== 1) g.fillRect(x - 3 + sh, y - 34, 6, 10); g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(x + sh, y - 44, 9, 0, 7); g.fill(); g.fillStyle = '#3a2a1a'; g.fillRect(x - 9 + sh, y - 53, 18, 5);
        if (Gs.kind === 2) { g.fillStyle = '#ffd34d'; g.fillRect(x + 10 + sh, y - 34, 3, 12); g.fillStyle = 'rgba(255,200,80,0.6)'; g.fillRect(x + 8 + sh, y - 38, 7, 5); }
        if (Gs.panic > 0) MGH.text(g, '!!', x, y - 60, 14, '#ff6060', 'center', 'bold'); });
      // guards with vision cones
      S.guards.forEach(G => { const y = FY[G.f];
        if (G.stun <= 0) { const cg = g.createLinearGradient(G.x, 0, G.x + G.face * 320, 0); cg.addColorStop(0, G.chase >= 0 ? 'rgba(255,60,60,0.35)' : 'rgba(255,240,140,0.28)'); cg.addColorStop(1, 'rgba(255,240,140,0)'); g.fillStyle = cg; g.beginPath(); g.moveTo(G.x, y - 44); g.lineTo(G.x + G.face * 320, y - 90); g.lineTo(G.x + G.face * 320, y); g.closePath(); g.fill(); }
        const sw = Math.sin(t * 8) * (G.pause > 0 ? 0 : 3);
        g.fillStyle = '#1a1e2a'; g.fillRect(G.x - 6 + sw, y - 16, 5, 16); g.fillRect(G.x + 1 - sw, y - 16, 5, 16);
        g.fillStyle = '#2a3a5a'; g.fillRect(G.x - 11, y - 46, 22, 32); g.fillStyle = '#ffd34d'; g.fillRect(G.x - 3, y - 40, 6, 4);
        g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(G.x, y - 54, 9, 0, 7); g.fill(); g.fillStyle = '#1a2a4a'; g.fillRect(G.x - 11, y - 64, 22, 6); g.fillRect(G.x - 3 + G.face * 6, y - 60, 12 * G.face, 3);
        g.fillStyle = '#000'; g.fillRect(G.x + G.face * 4 - 1, y - 56, 3, 3);
        g.fillStyle = '#ffd34d'; g.fillRect(G.x + G.face * 12, y - 34, G.face * 10, 6);
        if (G.chase >= 0) MGH.text(g, '!', G.x, y - 74, 26, '#ff4040', 'center', 'bold'); });
      // ---- agents
      S.p.forEach((P, k) => { const i = S.on[k], col = m.players[i].color, r = 20;
        if (P.dead > 0) { const y = FY[P.df], d = P.dt || 0;
          if (P.how === 'balcony') { const yy = Math.min(FY[0], FY[2] - 30 + d * d * 600); g.save(); g.translate(Math.max(14, P.dx - d * 60), yy - 20); g.rotate(d * 8); hero(g, m, i, 0, 20, r, 'shock', { noShadow: true }); g.restore(); }
          else { g.save(); g.globalAlpha = Math.min(1, P.dead); g.translate(P.dx, y - 8); g.rotate(-Math.PI / 2 * Math.min(1, d * 4)); hero(g, m, i, 0, 8, r, 'sad', { noShadow: true }); g.restore();
            if (P.how === 'stove') { g.fillStyle = 'rgba(20,20,20,0.6)'; g.beginPath(); g.arc(P.dx, y - 10, 24, 0, 7); g.fill(); }
            if (P.how === 'puddle' && d < 1) { g.strokeStyle = '#bff'; g.lineWidth = 2; for (let s = 0; s < 4; s++) { g.beginPath(); let x = P.dx - 20, yy = y - 30 - s * 8; g.moveTo(x, yy); for (let q = 0; q < 6; q++) { x += 8; yy += (q % 2 ? 8 : -8); g.lineTo(x, yy); } g.stroke(); } } }
          if (P.dead < 2.4) MGH.text(g, `respawn ${Math.ceil(P.dead)}`, P.dx, y - 70, 12, '#ccc', 'center');
          return; }
        const y = FY[P.f]; let alpha = 1; if (P.tr) alpha = Math.abs(P.tr.t - 0.22) / 0.22; if (P.inv > 0 && Math.sin(t * 25) > 0) alpha *= 0.4;
        if (P.dis) { g.save(); g.globalAlpha = alpha * 0.9; const body = { chef: '#f4f4f4', waiter: '#1a1a22', guard: '#2a3a5a' }[P.dis]; MGH.rr(g, P.x - 15, y - 34, 30, 30, 8); g.fillStyle = body; g.fill(); g.restore(); }
        hero(g, m, i, P.x, y, r, P.stun > 0 ? 'dizzy' : P.chased > 0 ? 'shock' : 'determined', { alpha, look: { x: P.face, y: 0 }, walk: Math.abs(m.axis(i).x) > 0.3 ? 1 : 0 });
        const hy = y - r * 1.15 - r * 0.95;
        g.save(); g.globalAlpha = alpha;
        if (P.dis === 'chef') { g.fillStyle = '#fff'; g.fillRect(P.x - 10, hy - 6, 20, 8); g.beginPath(); g.arc(P.x - 6, hy - 10, 8, 0, 7); g.arc(P.x + 6, hy - 10, 8, 0, 7); g.arc(P.x, hy - 16, 8, 0, 7); g.fill(); }
        if (P.dis === 'waiter') { g.fillStyle = '#111'; g.beginPath(); g.moveTo(P.x - 8, y - 30); g.lineTo(P.x, y - 27); g.lineTo(P.x - 8, y - 24); g.fill(); g.beginPath(); g.moveTo(P.x + 8, y - 30); g.lineTo(P.x, y - 27); g.lineTo(P.x + 8, y - 24); g.fill(); g.fillStyle = '#ccc'; g.fillRect(P.x + P.face * 16 - 12, y - 40, 24, 3); }
        if (P.dis === 'guard') { g.fillStyle = '#1a2a4a'; g.fillRect(P.x - 15, hy - 2, 30, 8); g.fillRect(P.x + (P.face > 0 ? 6 : -20), hy + 4, 14, 3); g.fillStyle = '#ffd34d'; g.fillRect(P.x - 3, hy, 6, 4); }
        if (P.gun) { g.fillStyle = '#555'; g.fillRect(P.x + P.face * 14 - (P.face < 0 ? 16 : 0), y - 24, 16, 5); }
        g.restore();
        MGH.text(g, m.players[i].name, P.x, y - 72, 13, col, 'center', 'bold');
        if (P.grab) { const O = S.p[1 - k]; g.strokeStyle = '#ddd'; g.lineWidth = 3; g.beginPath(); g.moveTo(P.x, y - 34); g.lineTo(O.x, y - 38); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(P.x - 30, y - 128, 60, 8); g.fillStyle = '#ff6060'; g.fillRect(P.x - 30, y - 128, 60 * Math.min(1, P.grab.t / 0.75), 8); }
        if (P.stun > 0) MGH.text(g, '⚡ tased', P.x, y - 86, 12, '#ffd34d', 'center', 'bold');
        // context prompt for human players
        if (!m.bot(i) && !P.tr) { const O = S.p[1 - k]; let tip = '';
          const trap = Object.keys(TRAPS).find(key => TRAPS[key].f === P.f && Math.abs(TRAPS[key].cx - P.x) < 30 && S.trap[key].st === 'ready');
          if (P.held) tip = (O.grab && O.grab.t < 0.4) ? 'Ⓑ BREAK FREE — NOW!' : 'too late…';
          else if (O.dead <= 0 && O.f === P.f && Math.abs(O.x - P.x) < 46) tip = (P.f === 2 && O.x < BAL && P.x > O.x) ? 'Ⓑ SHOVE OFF THE BALCONY' : (O.face === Math.sign(O.x - P.x) || O.stun > 0) ? 'Ⓑ TAKEDOWN' : 'Ⓑ shove (they see you)';
          else if (trap) tip = `Ⓑ ${TRAPS[trap].verb}`;
          else if (LOCKERS.find(L => L.f === P.f && Math.abs(L.x - P.x) < 34)) tip = 'Ⓐ change disguise';
          else if (P.f === GUN.f && Math.abs(P.x - GUN.x) < 34 && S.gunHere && !P.gun) tip = 'Ⓐ take silenced pistol';
          else if (STAIRS.find(s => Math.abs(s.x - P.x) < 24 && (s.f === P.f || s.f === P.f - 1))) tip = '▲▼ stairs';
          if (tip) { g.font = 'bold 13px sans-serif'; const w = g.measureText(tip).width + 16; g.fillStyle = 'rgba(0,0,0,0.75)'; MGH.rr(g, P.x - w / 2, y - 112, w, 20, 6); g.fill(); MGH.text(g, tip, P.x, y - 97, 13, '#ffe680', 'center', 'bold'); } }
      });
      // ---- fx
      S.fx.forEach(f => { const y = f.f !== undefined ? FY[f.f] : 0;
        if (f.k === 'shot') { g.strokeStyle = `rgba(255,240,180,${1 - f.t / 0.25})`; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x + f.face * 20, y - 22); g.lineTo(f.to, y - 22); g.stroke(); }
        if (f.k === 'poof') { g.fillStyle = `rgba(240,240,255,${1 - f.t / 0.8})`; for (let s = 0; s < 6; s++) { g.beginPath(); g.arc(f.x + Math.cos(s) * 20 * (1 + f.t), y - 30 + Math.sin(s) * 18 * (1 + f.t), 10, 0, 7); g.fill(); } }
        if (f.k === 'zap') { g.strokeStyle = '#bff'; g.lineWidth = 2; for (let s = 0; s < 3; s++) { g.beginPath(); let x = f.x - 16, yy = y - 40 + s * 10; g.moveTo(x, yy); for (let q = 0; q < 5; q++) { x += 8; yy += q % 2 ? 7 : -7; g.lineTo(x, yy); } g.stroke(); } }
        if (f.k === 'stove') { const D = TRAPS.stove, r = 40 + f.t * 220; g.fillStyle = `rgba(255,${140 - f.t * 80},40,${1 - f.t / 1.2})`; g.beginPath(); g.arc(D.cx, FY[0] - 40, r, 0, 7); g.fill(); g.fillStyle = `rgba(255,240,160,${0.8 - f.t})`; g.beginPath(); g.arc(D.cx, FY[0] - 40, r * 0.5, 0, 7); g.fill(); }
        if (f.k === 'puddle') { const D = TRAPS.puddle; g.strokeStyle = `rgba(180,255,255,${1 - f.t / 1.2})`; g.lineWidth = 3; for (let s = 0; s < 6; s++) { g.beginPath(); let x = D.z0 + s * 28, yy = FY[0] - 4; g.moveTo(x, yy); for (let q = 0; q < 4; q++) { x += 6; yy -= 10 + Math.random() * 10; g.lineTo(x + (q % 2 ? 6 : -6), yy); } g.stroke(); } }
        if (f.k === 'chandelier' && f.t > 0.18 && f.t < 0.8) { const D = TRAPS.chandelier; for (let s = 0; s < 10; s++) { g.fillStyle = `rgba(200,240,255,${1 - f.t})`; g.fillRect((D.z0 + D.z1) / 2 + Math.cos(s) * f.t * 200, FY[1] - 20 - Math.abs(Math.sin(s * 3)) * f.t * 120, 5, 5); } }
        if (f.k === 'bookcase' && f.t > 0.35 && f.t < 1) { const D = TRAPS.bookcase; g.fillStyle = `rgba(160,130,100,${1 - f.t})`; for (let s = 0; s < 8; s++) { g.beginPath(); g.arc(D.z0 + s * 18, FY[2] - 10 - (f.t - 0.35) * 40, 10 + f.t * 12, 0, 7); g.fill(); } }
      });
      // ---- HUD
      g.fillStyle = 'rgba(8,6,20,0.85)'; g.fillRect(0, 40, 1280, 34);
      S.p.forEach((P, k) => { const i = S.on[k], x = k ? 1260 : 20; MGH.text(g, `${m.players[i].name}  ${P.sc}`, x, 64, 20, m.players[i].color, k ? 'right' : 'left', 'bold');
        for (let q = 0; q < WIN; q++) { g.fillStyle = q < P.sc ? m.players[i].color : 'rgba(255,255,255,0.18)'; g.fillRect(k ? x - 200 - q * 14 - 10 : x + 160 + q * 14, 54, 10, 10); } });
      const left = Math.max(0, DUR - t); MGH.text(g, `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, 640, 66, 22, left < 15 ? '#ff7a6a' : '#fff', 'center', 'bold');
      MGH.text(g, `📜 BONUS ×2: ${S.bonus === 'balcony' ? 'BALCONY' : TRAPS[S.bonus].name}`, 640, 92, 14, '#9fe8ff', 'center', 'bold');
      S.feed.forEach((q, n) => { g.globalAlpha = Math.min(1, (5 - q.t) / 0.6); g.font = 'bold 16px sans-serif'; const w = g.measureText(q.text).width + 24; g.fillStyle = 'rgba(0,0,0,0.7)'; MGH.rr(g, 640 - w / 2, 102 + n * 26, w, 24, 8); g.fill(); MGH.text(g, q.text, 640, 120 + n * 26, 16, q.col, 'center', 'bold'); g.globalAlpha = 1; });
      if (S.over) { const w = S.p[0].sc >= S.p[1].sc ? 0 : 1; MGH.text(g, `🎯 CONTRACT COMPLETE — ${m.players[S.on[w]].name}`, 640, 380, 40, '#ffe680', 'center', 'bold'); }
    },
  });
})();
