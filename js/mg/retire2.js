'use strict';
// Final line-up pass: merge the 15 brawl arenas into one rotating brawl, fold the four one-button
// timing games into one marathon, and retire the games removed on request.
(function () {
  // ---------------------------------------------------------------- one brawl, a new arena every time
  const AR = ['brawl', 'brawlTemple', 'brawlCage', 'brawlColosseum', 'brawlKitchen', 'brawlDojo', 'brawlReef', 'brawlGarden',
    'brawlClock', 'brawlArcade', 'brawlCavern', 'brawlGalleon', 'brawlForge', 'brawlGlobe'].map(id => MG.byId[id]).filter(Boolean);
  if (AR.length) {
    let rot = 0; try { rot = +(localStorage.getItem('brawlRot') || 0) || 0; } catch (e) {}
    let cur = AR[rot % AR.length];
    const pick = () => { cur = AR[rot % AR.length]; rot++; try { localStorage.setItem('brawlRot', String(rot % AR.length)); } catch (e) {} return cur; };
    const keys = new Set(); AR.forEach(a => Object.keys(a).forEach(k => { if (typeof a[k] === 'function') keys.add(k); }));
    const base = AR[0];
    const G = {
      id: 'brawl', name: 'Fourfold Clash', type: 'Brawl', controls: base.controls, dur: base.dur, finale: true,
      how: 'A 4-player brawl on a NEW arena every time. A = jump (twice in the air). B = strike, hold B for a charged shot, UP+B recovers, DOWN+B slams. Grab weapons and ? orbs. Get knocked off the stage and you lose a life.',
      wins: base.wins,
      get A() { return cur.A; },
      get arenaName() { return cur.name; },
    };
    keys.forEach(k => { if (k === 'init') return; G[k] = function (...a) { return cur[k].apply(cur, a); }; });
    G.init = function (m, S) { pick(); S.arena = cur.name; return cur.init.call(cur, m, S); };
    const draw0 = G.draw;
    G.draw = function (m, S, g) { draw0.call(this, m, S, g);
      if (m.t < 3.2) { const a = Math.min(1, (3.2 - m.t) / 0.6); g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(10,10,30,0.7)'; MGH.rr(g, 440, 96, 400, 46, 23); g.fill(); MGH.text(g, '🏟️ ' + (cur.id === 'brawl' ? 'Sky Ruins' : cur.name), 640, 128, 24, '#ffe680', 'center', 'bold'); g.restore(); } };
    MG.def(G);
  }

  // ---------------------------------------------------------------- Timing Marathon: four one-button events in a row
  const sub = id => { const G = MG.byId[id]; if (!G) return null; return {
    name: G.name, icon: { lightning: '⚡', pour: '🫖', metronome: '🥁', bell: '🔔' }[id] || '⭐', how: (MG.SHORT && MG.SHORT[id]) || G.how,
    init(m, S, T) { T.S = {}; const s = T.m = Object.create(m); s.t = 0; s.done = false; s.finish = r => { if (!s.done) { s.done = true; T.res = r; } }; G.init.call(G, s, T.S); },
    update(m, S, T, dt) { const s = T.m; if (s.done) return; s.t += dt; G.update.call(G, s, T.S, dt); if (G.dur && s.t >= G.dur && !s.done) s.finish(G.score.call(G, s, T.S)); },
    done(m, S, T) { return T.m.done; },
    result(m, S, T) { return (T.res || G.score.call(G, T.m, T.S)).slice(); },
    fmt: G.fmt ? v => G.fmt(v) : undefined,
    bot(m, S, T, i, dt) { if (G.bot && !T.m.done) G.bot.call(G, T.m, T.S, i, dt); },
    draw(m, S, T, g) { G.draw.call(G, T.m, T.S, g); },
  }; };
  const stages = ['lightning', 'pour', 'metronome', 'bell'].map(sub).filter(Boolean);
  if (stages.length === 4 && typeof MGM !== 'undefined') MGM.def({ id: 'timingmarathon', name: 'Split-Second Marathon', controls: '1 button',
    how: 'Four one-button timing events back to back. Each event gives 4 / 3 / 2 / 1 points.', stages });
  if (MG.byId.timingmarathon) { MG.byId.timingmarathon.mouseA = true; MG.byId.timingmarathon.type = 'Timing'; }

  MG.retire([
    'brawlTemple', 'brawlCage', 'brawlColosseum', 'brawlKitchen', 'brawlDojo', 'brawlReef', 'brawlGarden', 'brawlClock', 'brawlArcade',
    'brawlCavern', 'brawlGalleon', 'brawlForge', 'brawlGlobe',
    'lightning', 'pour', 'metronome', 'bell',
    'burrow', 'lowest', 'wheeldrive', 'dance', 'drums', 'elevatoragent', 'rampriders', 'bubblecave',
    'qdpie', 'trapdoor', 'heavy', 'dragonboat', 'eclash', 'cookie', 'bobsled', 'sling',
    'logroll', 'molemallet', 'hoopduel', 'tide', 'spotlight',
  ]);
})();
