'use strict';
// Titan Trials stage 1 — "Pugil Duel": a boxing-style duel on a pedestal, both of you holding padded paddles.
//   A = strike. B = parry (a PERFECT parry, just before the gladiator's blow lands, leaves them OPEN: strike freely).
//   HOLD A = charge a DEATH BLOW: knocks off two footing, but if the gladiator parries it you take a big hit.
//   The gladiator parries too — watch it: it glows and winds up before it strikes.
(() => {
  const G = MG.byId.gladiators; if (!G || !G.stages || typeof GladHero === 'undefined') return;
  const say = (T, i, text, col = '#ffe680') => { T.msg = T.msg || []; T.msg[i] = { text, col, t: 0 }; };
  const tick = (T, dt) => (T.msg || []).forEach(q => { if (q) q.t += dt; });
  const msgAt = (g, T, i, x, y) => { const q = (T.msg || [])[i]; if (!q || q.t > 1.1) return; g.globalAlpha = 1 - q.t / 1.1; MGH.text(g, q.text, x, y - q.t * 16, 22, q.col, 'center', 'bold'); g.globalAlpha = 1; };
  const HP = 4, GHP = 6, CHARGE = 0.55, LIMIT = 50;

  const arena = (g, t) => {
    const sky = g.createLinearGradient(0, 40, 0, 400); sky.addColorStop(0, '#3a1e5a'); sky.addColorStop(1, '#8a3a5a'); g.fillStyle = sky; g.fillRect(0, 40, 1280, 680);
    MGH.crowd(g, t, 150, 40, ['#5a2a6a', '#2a3a6a', '#6a2a3a', '#2a5a5a']);
    for (let k = 0; k < 5; k++) { const x = 128 + k * 256; g.save(); g.globalAlpha = 0.1 + 0.05 * Math.sin(t * 2 + k); const gr = g.createLinearGradient(x, 40, x, 700); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(1, 'rgba(255,246,200,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 20, 40); g.lineTo(x + 20, 40); g.lineTo(x + 120, 700); g.lineTo(x - 120, 700); g.fill(); g.restore(); }
    // a pool of blue foam pits under the pedestals
    g.fillStyle = MGH.grad(g, 560, 720, ['#3a8ad8', '#1a4a98']); g.fillRect(0, 560, 1280, 160);
    for (let k = 0; k < 70; k++) { const x = (k * 97) % 1280, y = 580 + (k * 53) % 130; g.fillStyle = k % 3 ? 'rgba(120,190,255,0.7)' : 'rgba(255,255,255,0.5)'; MGH.rr(g, x, y + Math.sin(t * 2 + k) * 2, 22, 16, 5); g.fill(); }
  };
  const pedestal = (g, x, y, col) => { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, y + 8, 70, 14, 0, 0, 7); g.fill(); g.fillStyle = MGH.grad(g, y - 10, y + 120, [col, '#2a1a3a']); g.fillRect(x - 46, y, 92, 120); g.fillStyle = Char.shade(col, 0.3); g.beginPath(); g.ellipse(x, y, 58, 14, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2; g.stroke(); };

  const duel = {
    name: 'Pugil Duel', icon: '🥊', how: 'Knock your gladiator off the pedestal! A = strike · B = parry. Watch the gladiator: it GLOWS and winds up before it swings — parry just before the blow lands (PERFECT) and it is left OPEN: strike freely! You can attack any time, but it might parry you. HOLD A to charge a DEATH BLOW: 2 hits at once — but if it gets parried, you take a big hit.',
    init(m, S, T) {
      const ids = R.shuffle(GladHero.IDS.slice());
      T.p = [0, 1, 2, 3].map(i => ({ id: ids[i], hp: HP, ghp: GHP, done: false, won: false, time: 0,
        g: 'idle', gt: R.range(1.0, 1.8), gwin: 0.8, open: 0, gpar: 0, // gladiator state
        me: 'idle', mt: 0, hold: 0, charge: 0, parry: 0, pcd: 0, stun: 0, fx: 0, fxk: '', knock: 0, bR: R.range(0.15, 0.35) }));
    },
    update(m, S, T, dt, t) {
      tick(T, dt);
      T.p.forEach((P, i) => {
        P.fx = Math.max(0, P.fx - dt); P.knock += P.done ? dt : 0; if (P.done) return;
        P.stun -= dt; P.pcd -= dt; P.parry -= dt; P.open -= dt; P.gpar -= dt; P.mt -= dt;
        // ---- gladiator
        P.gt -= dt;
        if (P.g === 'idle' && P.gt <= 0 && P.open <= 0) { P.g = 'wind'; P.gwin = R.range(0.55, 0.95) - (GHP - P.ghp) * 0.04; P.gt = P.gwin; }
        else if (P.g === 'wind' && P.gt <= 0) { // the blow lands
          if (P.parry > 0 && P.parry < 0.32) { const perfect = P.parryAge < 0.22; P.g = 'idle'; P.gt = R.range(1.2, 2); if (perfect) { P.open = 1.0; say(T, i, 'PERFECT PARRY! strike!', '#7cf06a'); Sfx.tone(900, 0.1, 'triangle', 0.06); } else { say(T, i, 'parried', '#9fe0ff'); P.gt = R.range(0.6, 1.1); } Sfx.thud(); P.fx = 0.3; P.fxk = 'clang'; }
          else { P.hp--; P.g = 'idle'; P.gt = R.range(1.0, 1.7); P.stun = 0.45; P.fx = 0.4; P.fxk = 'hurt'; say(T, i, 'OOF!', '#ff6b6b'); Sfx.punch ? Sfx.punch() : Sfx.thud(); MGH.shake && MGH.shake(3); }
        }
        // ---- me
        if (P.stun <= 0) {
          if (m.pressed(i, 'b') && P.pcd <= 0 && P.me !== 'charge') { P.parry = 0.32; P.parryAge = P.g === 'wind' ? P.gt : 9; P.pcd = 0.55; P.me = 'parry'; P.mt = 0.32; }
          if (m.held(i, 'a') && P.me !== 'parry') { P.hold += dt; if (P.hold > 0.18) { P.me = 'charge'; P.charge = Math.min(1, (P.hold - 0.18) / CHARGE); } }
          if (P.hold > 0 && !m.held(i, 'a')) { const death = P.charge >= 1; this.strike(m, P, i, death, P.hold <= 0.18 ? 0 : P.charge); P.hold = 0; P.charge = 0; }
        } else { P.hold = 0; P.charge = 0; }
        if (P.me !== 'charge' && P.mt <= 0) P.me = 'idle';
        if (P.ghp <= 0) { P.done = true; P.won = true; P.time = t; P.knock = 0; say(T, i, 'GLADIATOR DOWN!', '#ffe680'); Sfx.coin(); }
        else if (P.hp <= 0) { P.done = true; P.time = t; P.knock = 0; say(T, i, 'KNOCKED OFF!', '#ff6b6b'); Sfx.bad(); }
      });
    },
    strike(m, P, i, death, ch) {
      P.me = 'strike'; P.mt = 0.3; Sfx.whoosh(death);
      const winding = P.g === 'wind';
      // the gladiator's chance to parry: none while OPEN, low while it is winding up, higher while it watches you
      const par = P.open > 0 ? 0 : winding ? 0.3 : death ? 0.6 : 0.5;
      if (Math.random() < par) { P.gpar = 0.4; P.fx = 0.35; P.fxk = 'clang';
        if (death) { P.hp -= 2; P.stun = 0.9; say(T0(m), i, 'DEATH BLOW PARRIED! −2', '#ff6b6b'); Sfx.bad(); }
        else { P.stun = 0.2; P.g = 'wind'; P.gwin = 0.55; P.gt = 0.55; say(T0(m), i, 'parried — counter coming!', '#ff9a6b'); }
        Sfx.thud(); return; }
      const dmg = death ? 2 : 1; P.ghp -= dmg; P.fx = 0.4; P.fxk = death ? 'boom' : 'hit';
      if (winding) { P.g = 'idle'; P.gt = R.range(0.8, 1.4); }
      say(T0(m), i, death ? 'DEATH BLOW! −2' : P.open > 0 ? 'FREE HIT!' : 'HIT!', death ? '#ffd34d' : '#7cf06a'); Sfx.thud(); if (death) MGH.shake && MGH.shake(6);
    },
    bot(m, S, T, i, dt) {
      const P = T.p[i], v = m.vin[i]; v.b = false; if (P.done || P.stun > 0) { v.a = false; P.bh = 0; return; }
      if (P.g === 'wind') { if (P.wid !== P.gwin) { P.wid = P.gwin; P.wok = Math.random() < 0.72; P.wth = R.range(0.06, 0.28); } if (P.wok && P.gt < P.wth && P.pcd <= 0) { v.b = true; v.a = false; P.bh = 0; P.wok = false; return; } }
      if (P.bh > 0) { P.bh -= dt; v.a = P.charge < 1; if (!v.a) P.bh = 0; return; }
      v.a = false; P.bR -= dt;
      if (P.bR <= 0) { P.bR = R.range(0.3, 0.75); if (P.open > 0 || (P.g === 'idle' && Math.random() < 0.3)) { if (P.open <= 0 && Math.random() < 0.22) P.bh = 2; else v.a = true; } }
    },
    done(m, S, T, t) { return T.p.every(P => P.done && P.knock > 1) || t > LIMIT; },
    result(m, S, T) { return T.p.map(P => P.won ? 100 + (LIMIT - P.time) : (GHP - P.ghp) * 10 + Math.max(0, P.hp)); },
    fmt: v => v >= 100 ? `won in ${(100 + LIMIT - v).toFixed(1)}s` : `${Math.floor(v / 10)} hits`,
    draw(m, S, T, g) {
      arena(g, m.t);
      for (let i = 0; i < 4; i++) {
        const P = T.p[i], p = m.players[i], cx = 160 + i * 320, fy = 470;
        if (i) { g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(i * 320 - 1, 140, 2, 580); }
        pedestal(g, cx - 72, fy + 50, '#8a5aa8'); pedestal(g, cx + 72, fy + 50, '#a85a6a');
        // gladiator
        const wind = P.g === 'wind', wk = wind ? 1 - P.gt / P.gwin : 0, gHit = P.fx > 0 && (P.fxk === 'hit' || P.fxk === 'boom');
        let gp = P.gpar > 0 ? 'parry' : wind ? (wk > 0.75 ? 'strike' : 'charge') : P.open > 0 ? 'hurt' : 'guard';
        let gx = cx + 72, gy = fy, grot = 0;
        if (P.done && P.won) { gp = 'hurt'; gx += P.knock * 120; gy += P.knock * P.knock * 500; grot = P.knock * 3; }
        else if (gHit) { gp = 'hurt'; gx += 10; }
        if (wind && wk < 0.75) { g.save(); MGH.glow(g, gx, gy - 30, 70 + wk * 30, `rgba(255,80,60,${0.25 + wk * 0.35})`); g.restore(); }
        if (gy < 760) { g.save(); g.translate(gx, gy); g.rotate(grot); GladHero.draw(g, 0, 0, 44, P.id, gp, { face: -1, t: m.t, noShadow: true }); g.restore(); }
        if (P.open > 0 && !P.done) MGH.text(g, 'OPEN!', gx, gy - 78, 20, '#7cf06a', 'center', 'bold');
        // me
        let mp = P.me === 'charge' ? 'charge' : P.me === 'strike' ? 'strike' : P.me === 'parry' ? 'parry' : P.stun > 0 ? 'hurt' : 'guard';
        let mx = cx - 72, my = fy, mrot = 0;
        if (P.done && !P.won) { mp = 'hurt'; mx -= P.knock * 120; my += P.knock * P.knock * 500; mrot = -P.knock * 3; }
        if (P.me === 'strike') mx += 14;
        if (my < 760) { g.save(); g.translate(mx, my); g.rotate(mrot); GladHero.hero(g, 0, 0, 40, p.el.id, p.color, P.done && P.won ? 'cheer' : mp, { face: 1, t: m.t, seed: i, noShadow: true }); g.restore(); }
        if (P.me === 'charge') { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(mx - 40, my - 92, 80, 8); g.fillStyle = P.charge >= 1 ? '#ffd34d' : '#ff9a3a'; g.fillRect(mx - 40, my - 92, 80 * P.charge, 8); if (P.charge >= 1) MGH.text(g, 'DEATH BLOW READY', mx, my - 100, 13, '#ffe680', 'center', 'bold'); }
        if (P.fx > 0 && P.fxk === 'clang') { g.save(); g.globalAlpha = P.fx / 0.35; g.fillStyle = '#fff6b0'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = k % 2 ? 10 : 26; g.lineTo(cx + Math.cos(a) * r, fy - 40 + Math.sin(a) * r); } g.fill(); g.restore(); }
        if (P.fx > 0 && P.fxk === 'boom') MGH.glow(g, cx + 50, fy - 30, 90, `rgba(255,220,80,${P.fx})`);
        // hud
        MGH.text(g, p.name, cx, 168, 18, p.color, 'center', 'bold');
        for (let k = 0; k < HP; k++) MGH.text(g, k < P.hp ? '❤️' : '🖤', cx - 128 + k * 22, 200, 16, '#fff', 'center');
        for (let k = 0; k < GHP; k++) MGH.text(g, k < P.ghp ? '🛡️' : '💥', cx + 40 + k * 22, 200, 16, '#fff', 'center');
        if (!P.done) MGH.text(g, wind ? (wk > 0.7 ? 'PARRY NOW! (B)' : 'it\'s winding up…') : P.open > 0 ? 'STRIKE! (A)' : 'A strike · B parry · hold A', cx, 250, 15, wind ? '#ff9a6b' : P.open > 0 ? '#7cf06a' : '#d8c8ff', 'center', 'bold');
        msgAt(g, T, i, cx, 300);
      }
    },
  };
  // `say` above takes the stage memory; strike() only has the context, so keep a handle on it
  let _T = null; const T0 = () => _T; const init0 = duel.init; duel.init = function (m, S, T) { _T = T; return init0.call(this, m, S, T); };
  G.stages[0] = duel;
  G.how = 'Arena events against the gladiators: the Pugil Duel (A strike · B parry · hold A death blow), Power Spheres, Hoop Rush and the side-scrolling Eliminator. The overall leader even gets a head start in the final!';
})();
