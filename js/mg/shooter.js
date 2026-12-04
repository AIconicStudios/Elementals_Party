'use strict';
// ======================================================================== NEBULA SQUADRON — four-player side-scrolling space shooter
// The squadron flies right through four zones: the open asteroid drift, the living caverns (walls of flesh with
// turrets and spores), the solar corona (fire arcs leaping from the surface) and the Hive Core boss.
// Hold A to fire. Orange capsules move the highlight along your power bar; press B to take the lit power:
// SPEED · MISSILE · RIPPLE · LASER · OPTION (a drone that copies your shots) · SHIELD. Most points wins.
(() => {
  const SC = 120, T_CAVE = 20, T_FIRE = 46, T_BOSS = 66, DUR = 105;
  const SLOTS = ['SPEED', 'MISSILE', 'RIPPLE', 'LASER', 'OPTION', 'SHIELD'], SHORT = ['SPEED', 'MISSILE', 'RIPPLE', 'LASER', 'OPTION', 'SHIELD'], MAXL = [4, 2, 1, 1, 3, 1];
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  // terrain amplitude by world position: none in open space, walls in the caverns, low molten ridges in the corona
  const amp = wx => { const t = wx / SC; return smooth(T_CAVE - 1, T_CAVE + 3, t) * (1 - smooth(T_FIRE - 1, T_FIRE + 2, t)) + 0.55 * smooth(T_FIRE, T_FIRE + 3, t) * (1 - smooth(T_BOSS - 2, T_BOSS + 1, t)); };
  const terr = wx => {
    const a = amp(wx);
    return {
      top: 40 + a * (78 + 46 * Math.sin(wx * 0.0042) + 24 * Math.sin(wx * 0.013 + 1)),
      bot: 690 - a * (78 + 46 * Math.sin(wx * 0.0036 + 2) + 24 * Math.sin(wx * 0.011)),
      a,
    };
  };
  const zone = t => t < T_CAVE ? 0 : t < T_FIRE ? 1 : t < T_BOSS ? 2 : 3;
  const ZN = ['ASTEROID DRIFT', 'THE LIVING CAVERNS', 'SOLAR CORONA', 'WARNING!  HIVE CORE'];

  function ship(g, x, y, col, el, tilt, t, alpha, seed) {
    g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(tilt * 0.25);
    // engine flame
    const fl = 18 + Math.sin(t * 40 + seed) * 5;
    const fg = g.createLinearGradient(-26 - fl, 0, -22, 0); fg.addColorStop(0, 'rgba(80,160,255,0)'); fg.addColorStop(0.5, 'rgba(120,200,255,0.8)'); fg.addColorStop(1, '#fff');
    g.fillStyle = fg; g.beginPath(); g.moveTo(-22, -6); g.quadraticCurveTo(-26 - fl, 0, -22, 6); g.fill();
    // wings
    const dk = Char.shade(col, -0.35), lt = Char.shade(col, 0.35);
    g.fillStyle = dk; g.beginPath(); g.moveTo(-6, -4); g.lineTo(-24, -22); g.lineTo(-14, -22); g.lineTo(10, -4); g.fill();
    g.beginPath(); g.moveTo(-6, 4); g.lineTo(-24, 22); g.lineTo(-14, 22); g.lineTo(10, 4); g.fill();
    g.fillStyle = lt; g.fillRect(-23, -23, 9, 3); g.fillRect(-23, 20, 9, 3);
    // body
    const bg = g.createLinearGradient(0, -11, 0, 11); bg.addColorStop(0, lt); bg.addColorStop(0.45, col); bg.addColorStop(1, dk);
    g.fillStyle = bg; g.beginPath(); g.moveTo(-24, -8); g.lineTo(14, -9); g.quadraticCurveTo(34, -4, 36, 0); g.quadraticCurveTo(34, 4, 14, 9); g.lineTo(-24, 8); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#d8dde8'; g.beginPath(); g.moveTo(26, -4); g.quadraticCurveTo(38, 0, 26, 4); g.fill();
    g.fillStyle = '#2a2a3a'; g.fillRect(-24, -5, 4, 10);
    // glass canopy with the pilot inside
    g.save(); g.beginPath(); g.ellipse(2, -8, 13, 11, 0, Math.PI, 0); g.closePath(); g.clip();
    g.fillStyle = 'rgba(140,210,255,0.45)'; g.fillRect(-12, -20, 28, 14);
    Char.draw(g, 2, -6, 9, el, col, { mood: 'determined', look: { x: 1, y: 0 }, seed, noIdle: true, t });
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(2, -8, 13, 11, 0, Math.PI, 0); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-3, -14, 4, 2, -0.4, 0, 7); g.fill();
    g.restore();
  }
  function option(g, x, y, t, col) {
    MGH.glow(g, x, y, 26, 'rgba(255,150,40,0.55)');
    const gr = g.createRadialGradient(x - 3, y - 3, 1, x, y, 10); gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.5, '#ffa030'); gr.addColorStop(1, '#a03a00');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
    g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 14, 5, t * 3, 0, 7); g.stroke();
  }
  function capsule(g, x, y, t) {
    MGH.glow(g, x, y, 30, 'rgba(255,140,30,0.6)');
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 4) * 0.3);
    const gr = g.createLinearGradient(0, -10, 0, 10); gr.addColorStop(0, '#ffd080'); gr.addColorStop(0.5, '#ff7a1a'); gr.addColorStop(1, '#a83a00');
    g.fillStyle = gr; MGH.rr(g, -15, -10, 30, 20, 10); g.fill(); g.strokeStyle = '#fff1c0'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#fff'; g.fillRect(-2, -10, 4, 20); g.restore();
  }

  MG.def({
    id: 'squadron', name: 'Nebula Squadron', type: 'Arena', controls: 'Fly + hold A fire, B power-up', dur: DUR,
    rows: [['pad', 'Fly your ship'], ['a', 'Hold to fire'], ['b', 'Take the lit power-up']],
    how: 'Fly through space as a squadron of four — hold A to keep firing. Shoot down red enemies and whole formations to drop orange CAPSULES. Each capsule moves the light one step along your power bar (at the bottom); press B to take the lit power, or keep collecting to reach a better one: SPEED (up to ×4), MISSILE (ground missiles, then twin up & down), RIPPLE (growing rings), LASER (a long piercing beam), OPTION (up to 3 drones that copy every shot) or SHIELD (a force field that takes 6 hits). Get shot and you lose ALL your power! Fly through the asteroids, the living caverns (don\'t touch the walls!) and the fiery corona, then team up to beat the Hive Core boss. Most points wins!',
    wins: 'Most points (enemies shot down, boss damage and the final blow).',
    init(m, S) {
      S.wx = 0; S.e = []; S.eb = []; S.pb = []; S.caps = []; S.flares = []; S.stars = [];
      for (let k = 0; k < 120; k++) S.stars.push({ x: R.range(0, 1280), y: R.range(40, 720), z: R.pick([0.2, 0.45, 1]) });
      S.spawnT = 1.5; S.wave = 0; S.waves = {}; S.zone = -1; S.banner = 0; S.boss = null; S.endT = 0; S.flareT = 0;
      S.p = [0, 1, 2, 3].map(i => ({
        x: 150, y: 170 + i * 120, vy: 0, dead: 0, inv: 2, spd: 0, mis: 0, wpn: 'shot', opts: 0, shield: 0, meter: -1, pts: 0,
        cd: 0, mcd: 0, trail: [], tilt: 0, kills: 0, msg: null, bT: 0, bY: 170 + i * 120,
      }));
      S.p.forEach(P => { for (let k = 0; k < 30; k++) P.trail.push({ x: P.x, y: P.y }); });
    },
    say(P, text, col = '#ffe680') { P.msg = { text, col, t: 0 }; },
    addE(S, o) { S.e.push(Object.assign({ t: 0, hp: 1, r: 16, pts: 100, vx: -200, vy: 0 }, o)); },
    spawn(m, S) {
      const z = zone(m.t); S.wave++;
      const w = S.wave, Y = () => R.range(140, 620);
      const formation = () => { const y0 = Y(), ph = R.range(0, 6); S.waves[w] = 5; for (let k = 0; k < 5; k++) this.addE(S, { k: 'dart', x: 1320 + k * 52, y: y0, y0: clamp(y0, 160, 600), ph: ph + k * 0.5, wave: w, vx: -250 }); };
      if (z === 0) {
        const r = Math.random();
        if (r < 0.4) formation();
        else if (r < 0.65) for (let k = 0; k < 3; k++) this.addE(S, { k: 'rock', x: 1320 + k * 140, y: Y(), vx: R.range(-190, -120), vy: R.range(-30, 30), hp: 3, r: 26, pts: 150, rot: R.range(0, 6), big: true });
        else if (r < 0.85) this.addE(S, { k: 'pod', red: true, x: 1320, y: Y(), vx: -130, hp: 2, r: 18, pts: 200 });
        else for (let k = 0; k < 3; k++) this.addE(S, { k: 'disc', x: 1320 + k * 70, y: Y(), vx: -300, hp: 1, r: 15, pts: 120 });
      } else if (z === 1) {
        const r = Math.random();
        if (r < 0.35) { const top = Math.random() < 0.5, wx = S.wx + 1340; this.addE(S, { k: 'turret', wx, top, x: 1340, y: 0, vx: 0, hp: 4, r: 20, pts: 300, fire: R.range(1, 2) }); }
        else if (r < 0.65) this.addE(S, { k: 'spore', x: 1330, y: R.range(220, 540), vx: -90, hp: 6, r: 26, pts: 150 });
        else if (r < 0.85) formation();
        else this.addE(S, { k: 'pod', red: true, x: 1320, y: R.range(220, 520), vx: -130, hp: 2, r: 18, pts: 200 });
      } else if (z === 2) {
        const r = Math.random();
        if (r < 0.45) for (let k = 0; k < 2; k++) this.addE(S, { k: 'bird', x: 1320 + k * 90, y: R.range(160, 580), vx: -260, hp: 2, r: 18, pts: 180 });
        else if (r < 0.7) this.addE(S, { k: 'pod', red: true, x: 1320, y: R.range(200, 540), vx: -130, hp: 2, r: 18, pts: 200 });
        else formation();
      }
    },
    kill(m, S, e, owner) {
      e.dead = true;
      const P = S.p[owner]; if (P) { P.pts += e.pts; P.kills++; if (P.kills % 8 === 0 && !e.red) S.caps.push({ x: e.x, y: e.y, t: 0 }); }
      MGH.burst(e.x, e.y, e.k === 'spore' ? '#c86aff' : e.k === 'bird' ? '#ffb040' : '#ffd080', e.r > 20 ? 22 : 12, { speed: 240, life: 0.5 });
      Sfx.tone(e.r > 20 ? 120 : 200, 0.12, 'sawtooth', 0.04, 60);
      if (e.red) S.caps.push({ x: e.x, y: e.y, t: 0 });
      if (e.wave && S.waves[e.wave] !== undefined) { S.waves[e.wave]--; if (S.waves[e.wave] === 0) { S.caps.push({ x: e.x, y: e.y, t: 0 }); if (P) { P.pts += 300; this.say(P, 'FORMATION +300'); } } }
      if (e.k === 'rock' && e.big) for (let k = 0; k < 2; k++) this.addE(S, { k: 'rock', x: e.x, y: e.y, vx: e.vx - 40, vy: k ? 90 : -90, hp: 1, r: 14, pts: 60, rot: 0 });
      if (e.k === 'spore') for (let k = 0; k < 3; k++) this.addE(S, { k: 'mini', x: e.x, y: e.y, vx: R.range(-260, -160), vy: (k - 1) * 120, hp: 1, r: 9, pts: 50 });
    },
    hurt(m, S, i) {
      const P = S.p[i]; if (P.dead > 0 || P.inv > 0) return;
      if (P.shield > 0) { P.shield--; P.inv = 0.6; Sfx.tone(900, 0.08, 'square', 0.04); MGH.ring(P.x + 30, P.y, '#8fe0ff', 20, 50, 0.3); return; }
      P.dead = 1.6; P.pts = Math.max(0, P.pts - 250);
      MGH.burst(P.x, P.y, m.players[i].color, 30, { speed: 300, life: 0.8 }); MGH.burst(P.x, P.y, '#ffd080', 20); Sfx.boom(); MG.shakeAmt = Math.max(MG.shakeAmt, 6);
      // a crash costs EVERYTHING: back to a bare ship
      const had = P.spd + P.mis + P.opts + (P.wpn !== 'shot' ? 1 : 0);
      P.spd = 0; P.mis = 0; P.opts = 0; P.wpn = 'shot'; P.shield = 0; P.meter = -1;
      if (had) this.say(P, 'ALL POWER LOST!', '#ff6b6b');
    },
    take(P) {
      const k = P.meter; if (k < 0) return false;
      if (this.maxed(P, k)) return false;
      let txt;
      if (k === 0) { P.spd++; txt = `SPEED UP! ×${P.spd}`; }
      else if (k === 1) { P.mis++; txt = P.mis > 1 ? 'TWIN MISSILES!' : 'MISSILES!'; }
      else if (k === 2) { P.wpn = 'ripple'; txt = 'RIPPLE LASER!'; }
      else if (k === 3) { P.wpn = 'laser'; txt = 'MEGA LASER!'; }
      else if (k === 4) { P.opts++; txt = `OPTION DRONE ×${P.opts}!`; }
      else { P.shield = 6; txt = 'FORCE FIELD!'; }
      this.say(P, txt, '#8fe0ff'); MGH.pop(txt, P.x, P.y - 40, '#8fe0ff', 26); MGH.ring(P.x, P.y, '#8fe0ff', 20, 120, 0.5); MGH.burst(P.x, P.y, '#ffd080', 16);
      P.meter = -1; Sfx.star(); Sfx.tone(660, 0.12, 'triangle', 0.05, 1320); return true;
    },
    maxed(P, k) { return [P.spd >= 4, P.mis >= 2, P.wpn === 'ripple', P.wpn === 'laser', P.opts >= 3, P.shield > 0][k]; },
    lvl(P, k) { return [P.spd, P.mis, P.wpn === 'ripple' ? 1 : 0, P.wpn === 'laser' ? 1 : 0, P.opts, P.shield > 0 ? 1 : 0][k]; },
    fire(S, i, x, y, P) {
      if (P.wpn === 'laser') S.pb.push({ k: 'laser', x: x + 10, y, vx: 1600, vy: 0, o: i, dmg: 2.2, len: 230, pierce: true, hits: new Set() });
      else if (P.wpn === 'ripple') S.pb.push({ k: 'ripple', x: x + 10, y, vx: 800, vy: 0, o: i, dmg: 1.8, r0: 10, age: 0, hits: new Set() });
      else S.pb.push({ k: 'shot', x: x + 14, y, vx: 1000, vy: 0, o: i, dmg: 1 });
    },

    update(m, S, dt) {
      S.wx += SC * dt;
      const z = zone(m.t);
      if (z !== S.zone) { S.zone = z; S.banner = 2.6; if (z === 3) { Sfx.tone(220, 0.6, 'sawtooth', 0.06, 110); } else Sfx.tone(660, 0.3, 'triangle', 0.05, 880); }
      S.banner = Math.max(0, S.banner - dt);
      if (S.endT > 0) { S.endT -= dt; if (S.endT <= 0) m.finish(this.score(m, S)); }
      // ---- spawning
      if (z < 3) { S.spawnT -= dt; if (S.spawnT <= 0) { this.spawn(m, S); S.spawnT = z === 1 ? R.range(1.5, 2.3) : R.range(1.6, 2.4); } }
      if (z === 2) {
        S.flareT -= dt;
        if (S.flareT <= 0) { S.flareT = R.range(0.9, 1.5); const x = R.range(500, 1240), top = Math.random() < 0.4; S.flares.push({ x, top, warn: 0.9, t: 0, vx: R.range(-180, -60) }); }
      }
      if (z === 3 && !S.boss) S.boss = { x: 1560, y: 380, hp: 240, max: 240, t: 0, open: 0, shotT: 2, sporeT: 4, hitF: 0, dead: false };
      // ---- players
      for (let i = 0; i < 4; i++) {
        const P = S.p[i];
        if (P.msg) { P.msg.t += dt; if (P.msg.t > 1.2) P.msg = null; }
        if (P.dead > 0) {
          P.dead -= dt;
          if (P.dead <= 0) { const tb = terr(S.wx + 140); P.x = 130; P.y = (tb.top + tb.bot) / 2 + (i - 1.5) * 50; P.inv = 2.5; P.trail = P.trail.map(() => ({ x: P.x, y: P.y })); }
          continue;
        }
        P.inv = Math.max(0, P.inv - dt);
        const a = m.axis(i), sp = 240 + P.spd * 85;
        const ax = clamp(a.x, -1, 1), ay = clamp(a.y, -1, 1);
        P.x = clamp(P.x + ax * sp * dt, 40, 1180); P.y = clamp(P.y + ay * sp * dt, 62, 668);
        P.tilt += (ay - P.tilt) * Math.min(1, dt * 10);
        const tb = terr(S.wx + P.x);
        if (P.y - 12 < tb.top || P.y + 12 > tb.bot) { if (P.inv > 0) P.y = clamp(P.y, tb.top + 14, tb.bot - 14); else this.hurt(m, S, i); }
        // drone trail: drones follow the path you flew
        const last = P.trail[0]; if (Math.hypot(P.x - last.x, P.y - last.y) > 5) { P.trail.unshift({ x: P.x, y: P.y }); if (P.trail.length > 40) P.trail.pop(); }
        if (m.pressed(i, 'b') && !this.take(P) && P.meter >= 0) Sfx.tone(200, 0.06, 'square', 0.03);
        P.cd -= dt; P.mcd -= dt;
        if (m.held(i, 'a')) {
          const rate = P.wpn === 'laser' ? 0.24 : P.wpn === 'ripple' ? 0.3 : 0.15;
          if (P.cd <= 0) {
            P.cd = rate; this.fire(S, i, P.x + 30, P.y, P);
            for (let k = 0; k < P.opts; k++) { const o = P.trail[Math.min(P.trail.length - 1, 8 * (k + 1))]; this.fire(S, i, o.x, o.y, P); }
            if (!m.bot(i)) Sfx.tone(P.wpn === 'laser' ? 1400 : 980, 0.03, 'square', 0.015, 400);
          }
          if (P.mis && P.mcd <= 0) {
            P.mcd = 0.6; const from = [{ x: P.x, y: P.y }].concat([...Array(P.opts)].map((_, k) => P.trail[Math.min(P.trail.length - 1, 8 * (k + 1))]));
            for (const o of from) { S.pb.push({ k: 'mis', x: o.x, y: o.y + 10, vx: 340, vy: 320, o: i, dmg: 3 }); if (P.mis > 1) S.pb.push({ k: 'mis', up: true, x: o.x, y: o.y - 10, vx: 340, vy: -320, o: i, dmg: 3 }); }
          }
        }
        // capsules
        for (const c of S.caps) if (!c.got && Math.hypot(c.x - P.x, c.y - P.y) < 34) { c.got = true; P.meter = (P.meter + 1) % 6; P.pts += 50; Sfx.coin(); MGH.ring(c.x, c.y, '#ffb040', 10, 40, 0.3); }
      }
      S.caps = S.caps.filter(c => { c.t += dt; c.x -= 60 * dt; c.y += Math.sin(c.t * 3) * 20 * dt; return !c.got && c.x > -30; });
      // ---- player bullets
      for (const b of S.pb) {
        if (b.k === 'mis') {
          const tb = terr(S.wx + b.x);
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.up) { if (b.y < tb.top + 10) { b.y = tb.top + 10; b.vy = 0; b.vx = 420; } if (b.y < 60) { b.vy = 0; b.vx = 420; b.y = 60; } }
          else { if (b.y > tb.bot - 10) { b.y = tb.bot - 10; b.vy = 0; b.vx = 420; } if (b.y > 680) { b.vy = 0; b.vx = 420; b.y = 680; } }
        } else { b.x += b.vx * dt; b.y += b.vy * dt; }
        if (b.k === 'ripple') b.age += dt;
        if (b.x > 1300) b.dead = true;
        if (b.k !== 'mis' && b.k !== 'laser') { const tb = terr(S.wx + b.x); if (b.y < tb.top || b.y > tb.bot) b.dead = true; }
        const br = b.k === 'ripple' ? b.r0 + b.age * 110 : b.k === 'laser' ? 6 : 6;
        for (const e of S.e) {
          if (e.dead || b.dead) continue;
          const hit = b.k === 'laser' ? (e.x > b.x - b.len - e.r && e.x < b.x + e.r && Math.abs(e.y - b.y) < e.r + 6) : Math.hypot(e.x - b.x, e.y - b.y) < e.r + br;
          if (!hit) continue;
          if (b.hits) { if (b.hits.has(e)) continue; b.hits.add(e); } else b.dead = true;
          if (e.k === 'flame') continue;
          e.hp -= b.dmg; e.hitF = 0.08;
          if (e.hp <= 0) this.kill(m, S, e, b.o);
        }
        // the boss: its eye only takes damage while it is open
        const B = S.boss;
        if (B && !B.dead && !b.dead && (!b.hits || !b.hits.has(B))) {
          const dx = b.x - B.x, dy = b.y - B.y, d = Math.hypot(dx, dy);
          const hitR = b.k === 'ripple' ? br : 0;
          if (d < 110 + hitR || (b.k === 'laser' && Math.abs(dy) < 100 && b.x > B.x - 110 && b.x - b.len < B.x)) {
            if (b.hits) b.hits.add(B); else b.dead = true;
            if (B.open > 0.5 && Math.abs(dy) < 52 + hitR) {
              B.hp -= b.dmg; B.hitF = 0.08; const P = S.p[b.o]; P.pts += Math.round(b.dmg * 12);
              if (B.hp <= 0) {
                B.dead = true; B.deadT = 0; P.pts += 3000; this.say(P, 'FINAL BLOW +3000', '#ffe680');
                S.p.forEach(o => { if (o.dead <= 0) o.pts += 800; });
                for (let k = 0; k < 8; k++) MGH.burst(B.x + R.range(-100, 100), B.y + R.range(-120, 120), R.pick(['#ffd080', '#ff6a3d', '#c86aff']), 30, { speed: 400, life: 1.2 });
                Sfx.bigThunder ? Sfx.bigThunder() : Sfx.boom(); MG.shakeAmt = 14; S.endT = 3.5;
              }
            } else if (!m.bot(b.o)) Sfx.tone(1600, 0.02, 'square', 0.01);
          }
        }
      }
      S.pb = S.pb.filter(b => !b.dead);
      // ---- enemies
      const alive = S.p.map((P, i) => i).filter(i => S.p[i].dead <= 0);
      const near = (x, y) => { let best = null, bd = 1e9; for (const i of alive) { const d = Math.hypot(S.p[i].x - x, S.p[i].y - y); if (d < bd) { bd = d; best = S.p[i]; } } return best; };
      const shoot = (x, y, sp = 270) => { const P = near(x, y); if (!P) return; const d = Math.hypot(P.x - x, P.y - y) || 1; S.eb.push({ x, y, vx: (P.x - x) / d * sp, vy: (P.y - y) / d * sp }); };
      for (const e of S.e) {
        e.t += dt; e.hitF = Math.max(0, (e.hitF || 0) - dt);
        if (e.k === 'dart') { e.x += e.vx * dt; e.y = e.y0 + Math.sin(e.t * 3 + e.ph) * 90; }
        else if (e.k === 'disc') { e.x += e.vx * dt; if (e.t > 1.2 && !e.turned) { e.turned = true; const P = near(e.x, e.y); e.vy = P ? Math.sign(P.y - e.y) * 220 : 0; e.vx = -380; } e.y += e.vy * dt; }
        else if (e.k === 'turret') { e.x = e.wx - S.wx; const tb = terr(e.wx); e.y = e.top ? tb.top + 16 : tb.bot - 16; e.fire -= dt; if (e.fire <= 0 && e.x < 1220 && e.x > 100) { e.fire = R.range(1.8, 2.6); shoot(e.x, e.y + (e.top ? 14 : -14)); } }
        else if (e.k === 'bird') { e.x += e.vx * dt; const P = near(e.x, e.y); if (P && e.x < 1100) e.y += clamp(P.y - e.y, -1, 1) * Math.min(Math.abs(P.y - e.y), 190 * dt) ; if (e.t % 1.6 < dt) shoot(e.x, e.y, 240); }
        else if (e.k === 'pod') { e.x += e.vx * dt; e.y += Math.sin(e.t * 2.5) * 60 * dt; }
        else if (e.k === 'spore') { e.x += e.vx * dt; e.y += Math.sin(e.t * 1.7) * 40 * dt; }
        else if (e.k === 'mini') { const P = near(e.x, e.y); if (P && e.t > 0.4) { e.vy += clamp(P.y - e.y, -1, 1) * 400 * dt; e.vy = clamp(e.vy, -200, 200); } e.x += e.vx * dt; e.y += e.vy * dt; }
        else { e.x += e.vx * dt; e.y += e.vy * dt; if (e.rot !== undefined) e.rot += dt; if (e.y < 60 || e.y > 670) e.vy = -e.vy; }
        if (e.k === 'pod' && e.t % 2.2 < dt && e.x < 1200) shoot(e.x, e.y);
        if (e.x < -80 || e.y < -60 || e.y > 800) { e.dead = true; if (e.wave && S.waves[e.wave] !== undefined) S.waves[e.wave] = -99; }
        for (const i of alive) { const P = S.p[i]; if (!e.dead && Math.hypot(P.x - e.x, P.y - e.y) < e.r + 13) { this.hurt(m, S, i); if (e.k !== 'turret') { e.hp -= 2; if (e.hp <= 0) this.kill(m, S, e, i); } } }
      }
      S.e = S.e.filter(e => !e.dead);
      // ---- fire arcs from the corona surface
      for (const f of S.flares) {
        f.t += dt; f.x += f.vx * dt * 0.2;
        if (f.warn > 0) { f.warn -= dt; if (f.warn <= 0) { const tb = terr(S.wx + f.x); f.balls = []; for (let k = 0; k < 6; k++) f.balls.push({ x: f.x, y: f.top ? tb.top : tb.bot, vx: f.vx - k * 14, vy: (f.top ? 1 : -1) * (520 - k * 30), d: k * 0.07 }); Sfx.whoosh ? Sfx.whoosh() : 0; } continue; }
        for (const b of f.balls) { if (b.d > 0) { b.d -= dt; continue; } b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (f.top ? -1 : 1) * 620 * dt; for (const i of alive) { const P = S.p[i]; if (Math.hypot(P.x - b.x, P.y - b.y) < 22) this.hurt(m, S, i); } }
        if (f.t > 3.2) f.dead = true;
      }
      S.flares = S.flares.filter(f => !f.dead);
      // ---- the boss
      const B = S.boss;
      if (B) {
        B.t += dt; B.hitF = Math.max(0, B.hitF - dt);
        if (B.dead) { B.deadT += dt; if (B.deadT < 2.5 && Math.random() < 0.3) MGH.burst(B.x + R.range(-110, 110), B.y + R.range(-130, 130), R.pick(['#ffd080', '#ff6a3d']), 14); }
        else {
          B.x += (1060 - B.x) * Math.min(1, dt * 0.8);
          B.y = 380 + Math.sin(B.t * 0.7) * 90;
          // the shell opens for 3 s, closes for 2 s
          const cyc = B.t % 5, want = cyc > 1.2 && cyc < 4.2 ? 1 : 0; B.open += (want - B.open) * Math.min(1, dt * 6);
          B.shotT -= dt; if (B.shotT <= 0) { B.shotT = B.hp < B.max / 2 ? 1.0 : 1.5; for (const s of [-1, 1]) { const tip = this.armTip(B, s); shoot(tip.x, tip.y, 250); } if (B.open > 0.5) for (let k = -2; k <= 2; k++) S.eb.push({ x: B.x - 60, y: B.y, vx: -260 * Math.cos(k * 0.25), vy: 260 * Math.sin(k * 0.25) }); }
          B.sporeT -= dt; if (B.sporeT <= 0) { B.sporeT = R.range(3, 5); this.addE(S, { k: 'mini', x: B.x - 40, y: B.y + R.range(-80, 80), vx: -220, vy: R.range(-100, 100), hp: 1, r: 9, pts: 50 }); }
          for (const i of alive) {
            const P = S.p[i]; if (Math.hypot(P.x - B.x, (P.y - B.y) * 0.85) < 105) this.hurt(m, S, i);
            for (const s of [-1, 1]) for (let k = 2; k <= 9; k++) { const q = this.armPt(B, s, k / 9); if (Math.hypot(P.x - q.x, P.y - q.y) < 16 + (1 - k / 9) * 10) this.hurt(m, S, i); }
          }
        }
      }
      // ---- enemy bullets
      for (const b of S.eb) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < -20 || b.x > 1300 || b.y < 40 || b.y > 720) b.dead = true;
        for (const i of alive) { const P = S.p[i]; if (!b.dead && Math.hypot(P.x - b.x, P.y - b.y) < 12) { b.dead = true; this.hurt(m, S, i); } }
        // shields at the front of the ship block bullets
        for (const P of S.p) if (P.shield > 0 && P.dead <= 0 && !b.dead && Math.hypot(P.x + 34 - b.x, P.y - b.y) < 22) { b.dead = true; }
      }
      S.eb = S.eb.filter(b => !b.dead);
    },
    armPt(B, s, f) { const sw = Math.sin(B.t * 1.6 + f * 3 + (s > 0 ? 1.5 : 0)) * 0.7 * f; const a = Math.PI + s * (0.9 - f * 0.5) + sw; const r = 90 + f * 170; return { x: B.x + Math.cos(a) * r, y: B.y + Math.sin(a) * r * 0.9 }; },
    armTip(B, s) { return this.armPt(B, s, 1); },

    bot(m, S, i, dt) {
      const P = S.p[i], v = m.vin[i]; v.a = true; v.b = false; v.ax = 0; v.ay = 0;
      if (P.dead > 0) return;
      P.bT -= dt;
      const tb = terr(S.wx + P.x + 60);
      if (P.bT <= 0) {
        P.bT = R.range(0.25, 0.45);
        let ty = P.bY, tx = 200 + i * 45;
        const B = S.boss;
        if (B && !B.dead) { ty = B.y + (i - 1.5) * 26; tx = 520 + i * 40; }
        else {
          let best = null, bd = 1e9; for (const e of S.e) if (e.x > P.x + 40 && e.x < 1250) { const d = e.x - P.x + Math.abs(e.y - P.y) * 1.5; if (d < bd) { bd = d; best = e; } }
          if (best) ty = best.y;
          const c = S.caps.find(c => Math.hypot(c.x - P.x, c.y - P.y) < 380); if (c) { ty = c.y; tx = c.x; }
        }
        P.bY = clamp(ty, tb.top + 50, tb.bot - 50); P.bX = tx;
        // take the lit power if it is one this pilot wants
        const want = [P.spd < 2, P.mis < 2, false, P.wpn !== 'laser', P.opts < 3, P.shield === 0 && P.opts >= 1];
        if (P.meter >= 0 && want[P.meter]) v.b = true;
      }
      let ty = P.bY;
      // dodge enemy bullets and fire arcs ahead
      for (const b of S.eb) { const dx = b.x - P.x, dy = b.y - P.y; if (dx > -20 && dx < 170 && Math.abs(dy) < 36) { ty = P.y - Math.sign(dy || 1) * 80; break; } }
      for (const f of S.flares) if (f.balls) for (const b of f.balls) { if (Math.abs(b.x - P.x) < 90 && Math.abs(b.y - P.y) < 90) { ty = P.y + Math.sign(P.y - b.y || 1) * 90; break; } }
      ty = clamp(ty, tb.top + 40, tb.bot - 40);
      v.ay = clamp((ty - P.y) / 40, -1, 1); v.ax = clamp(((P.bX || 220) - P.x) / 60, -1, 1);
    },
    score(m, S) { return S.p.map(P => P.pts); },
    hud(m, S, i) { return `${S.p[i].pts}`; },

    draw(m, S, g) {
      const z = zone(m.t), t = m.t;
      // ---- sky
      const fireK = smooth(T_FIRE - 1, T_FIRE + 2, t) * (1 - smooth(T_BOSS - 2, T_BOSS + 1, t)), caveK = smooth(T_CAVE - 1, T_CAVE + 3, t) * (1 - fireK);
      g.fillStyle = MGH.grad(g, 40, 720, ['#05041a', '#120a34', '#1c0a30']); g.fillRect(0, 40, 1280, 680);
      if (caveK > 0) { g.globalAlpha = caveK; g.fillStyle = MGH.grad(g, 40, 720, ['#1a0418', '#3a0a2a', '#1a0418']); g.fillRect(0, 40, 1280, 680); g.globalAlpha = 1; }
      if (fireK > 0) { g.globalAlpha = fireK; g.fillStyle = MGH.grad(g, 40, 720, ['#2a0800', '#7a2000', '#ff8a20']); g.fillRect(0, 40, 1280, 680); g.globalAlpha = 1; }
      // nebula + far planet
      MGH.glow(g, (900 - S.wx * 0.03) % 1700 + 200, 230, 260, 'rgba(120,60,200,0.25)');
      MGH.glow(g, (300 - S.wx * 0.02) % 1900 + 400, 520, 300, 'rgba(40,120,200,0.18)');
      if (z === 0) { const px = 1050 - S.wx * 0.04, pg = g.createRadialGradient(px - 30, 170, 10, px, 200, 90); pg.addColorStop(0, '#8ad0ff'); pg.addColorStop(1, '#1a3a7a'); g.fillStyle = pg; g.beginPath(); g.arc(px, 200, 90, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,230,255,0.4)'; g.lineWidth = 4; g.beginPath(); g.ellipse(px, 200, 150, 26, -0.3, 0, 7); g.stroke(); }
      // stars (three layers of parallax)
      for (const s of S.stars) { const x = ((s.x - S.wx * s.z * 0.6) % 1280 + 1280) % 1280; g.fillStyle = `rgba(255,255,255,${0.3 + s.z * 0.6})`; g.fillRect(x, s.y, s.z > 0.5 ? 2.5 : 1.5, s.z > 0.5 ? 2.5 : 1.5); if (s.z > 0.5 && fireK < 0.5) { g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x, s.y + 0.5, 14, 1.5); } }
      // ---- terrain
      if (S.wx / SC > T_CAVE - 2) {
        const pts = []; for (let x = -16; x <= 1296; x += 16) pts.push([x, terr(S.wx + x)]);
        if (pts.some(p => p[1].a > 0.01)) {
          const fire = fireK > 0.5;
          const fill = (top) => {
            g.beginPath(); g.moveTo(-16, top ? 40 : 720); pts.forEach(([x, tb]) => g.lineTo(x, top ? tb.top : tb.bot)); g.lineTo(1296, top ? 40 : 720); g.closePath();
            g.fillStyle = fire ? MGH.grad(g, top ? 40 : 480, top ? 260 : 720, top ? ['#200400', '#7a1a00'] : ['#7a1a00', '#200400']) : MGH.grad(g, top ? 40 : 480, top ? 260 : 720, top ? ['#3a0820', '#a83a5a'] : ['#a83a5a', '#3a0820']);
            g.fill();
            g.strokeStyle = fire ? '#ffb040' : '#ff8ab0'; g.lineWidth = 4; g.beginPath(); pts.forEach(([x, tb], k) => k ? g.lineTo(x, top ? tb.top : tb.bot) : g.moveTo(x, top ? tb.top : tb.bot)); g.stroke();
            if (fire) { g.save(); g.globalAlpha = 0.4 + 0.2 * Math.sin(t * 6); g.strokeStyle = '#ffe080'; g.lineWidth = 10; g.filter = 'blur(6px)'; g.stroke(); g.filter = 'none'; g.restore(); }
          };
          fill(true); fill(false);
          // organic bumps / molten cracks
          for (let k = 0; k < 26; k++) {
            const wx = Math.floor(S.wx / 90) * 90 + k * 90 - (Math.floor(S.wx / 90) * 90 - S.wx) * 0, x = wx - S.wx, h = Math.sin(wx * 0.37) * 0.5 + 0.5, tb = terr(wx);
            if (tb.a < 0.05) continue;
            for (const top of [true, false]) {
              const y = top ? tb.top - 18 - h * 20 : tb.bot + 18 + h * 20;
              if (fire) { g.strokeStyle = `rgba(255,${140 + h * 80},40,${0.5 + 0.3 * Math.sin(t * 5 + k)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 20, y); g.lineTo(x, y + (top ? -14 : 14)); g.lineTo(x + 16, y + (top ? -6 : 6)); g.stroke(); }
              else { g.fillStyle = 'rgba(255,140,180,0.25)'; g.beginPath(); g.arc(x, y, 9 + h * 10, 0, 7); g.fill(); g.strokeStyle = 'rgba(120,20,60,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 30, y + 10); g.quadraticCurveTo(x, y - 6, x + 30, y + 12); g.stroke(); }
            }
          }
        }
      }
      // ---- fire arcs
      for (const f of S.flares) {
        if (f.warn > 0) { const tb = terr(S.wx + f.x), y = f.top ? tb.top : tb.bot; MGH.glow(g, f.x, y, 40 + (0.9 - f.warn) * 40, `rgba(255,220,80,${0.4 + 0.4 * Math.sin(t * 30)})`); continue; }
        for (const b of f.balls) { if (b.d > 0) continue; MGH.glow(g, b.x, b.y, 34, 'rgba(255,140,30,0.7)'); g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(b.x, b.y, 10, 0, 7); g.fill(); }
      }
      // ---- capsules
      for (const c of S.caps) capsule(g, c.x, c.y, c.t);
      // ---- enemies
      for (const e of S.e) this.drawE(g, e, t);
      // ---- boss
      if (S.boss) this.drawBoss(g, S.boss, t);
      // ---- player bullets
      for (const b of S.pb) {
        const col = m.players[b.o].color;
        if (b.k === 'laser') { g.strokeStyle = col; g.lineWidth = 8; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(b.x - b.len, b.y); g.lineTo(b.x, b.y); g.stroke(); g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
        else if (b.k === 'ripple') { const r = b.r0 + b.age * 110; g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.ellipse(b.x, b.y, r * 0.45, r, 0, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; g.stroke(); }
        else if (b.k === 'mis') { g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx)); g.fillStyle = '#ddd'; MGH.rr(g, -9, -3, 18, 6, 3); g.fill(); g.fillStyle = col; g.fillRect(-9, -3, 5, 6); g.fillStyle = '#ffb040'; g.beginPath(); g.moveTo(-9, -2); g.lineTo(-18 - Math.random() * 6, 0); g.lineTo(-9, 2); g.fill(); g.restore(); }
        else { g.fillStyle = col; g.beginPath(); g.ellipse(b.x, b.y, 9, 3.5, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(b.x + 2, b.y, 5, 1.8, 0, 0, 7); g.fill(); }
      }
      // ---- players
      for (let i = 0; i < 4; i++) {
        const P = S.p[i], col = m.players[i].color; if (P.dead > 0) continue;
        for (let k = 0; k < P.opts; k++) { const o = P.trail[Math.min(P.trail.length - 1, 8 * (k + 1))]; option(g, o.x, o.y, t + k, col); }
        const al = P.inv > 0 ? (Math.floor(t * 14) % 2 ? 0.35 : 1) : 1;
        ship(g, P.x, P.y, col, m.players[i].el.id, P.tilt, t, al, i * 1.7);
        if (P.shield > 0) { g.strokeStyle = `rgba(140,220,255,${0.5 + 0.3 * Math.sin(t * 8)})`; g.lineWidth = 3 + P.shield; g.beginPath(); g.arc(P.x + 18, P.y, 26, -1.1, 1.1); g.stroke(); }
        MGH.text(g, `P${i + 1}`, P.x - 4, P.y - 30, 12, col, 'center', 'bold');
        if (P.msg) { g.globalAlpha = 1 - P.msg.t / 1.2; MGH.text(g, P.msg.text, P.x, P.y - 44 - P.msg.t * 20, 16, P.msg.col, 'center', 'bold'); g.globalAlpha = 1; }
      }
      // ---- enemy bullets
      for (const b of S.eb) { MGH.glow(g, b.x, b.y, 14, 'rgba(255,80,200,0.6)'); g.fillStyle = '#ffe0ff'; g.beginPath(); g.arc(b.x, b.y, 5, 0, 7); g.fill(); }
      // ---- power bars (bottom)
      g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(0, 692, 1280, 28);
      for (let i = 0; i < 4; i++) {
        const P = S.p[i], x0 = i * 320 + 8, col = m.players[i].color;
        g.fillStyle = col; g.beginPath(); g.arc(x0 + 10, 706, 8, 0, 7); g.fill(); MGH.text(g, String(i + 1), x0 + 10, 710, 11, '#fff', 'center', 'bold');
        for (let k = 0; k < 6; k++) {
          const x = x0 + 24 + k * 47, lit = P.meter === k, mx = this.maxed(P, k), lv = this.lvl(P, k);
          g.fillStyle = lit ? (Math.floor(t * 6) % 2 ? '#ffb040' : '#ff8a20') : lv ? 'rgba(40,120,90,0.9)' : 'rgba(40,60,120,0.85)';
          MGH.rr(g, x, 694, 44, 24, 5); g.fill();
          if (lit) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
          MGH.text(g, SHORT[k], x + 22, 707, 9, lit ? '#1a0a00' : mx ? '#9fffa0' : '#cfe0ff', 'center', 'bold');
          // level pips: how much of this power you own
          for (let q = 0; q < MAXL[k]; q++) { g.fillStyle = q < lv ? '#ffe680' : 'rgba(255,255,255,0.2)'; g.beginPath(); g.arc(x + 22 + (q - (MAXL[k] - 1) / 2) * 8, 713, 2.6, 0, 7); g.fill(); }
        }
      }
      // ---- zone banner
      if (S.banner > 0) {
        const k = Math.min(1, (2.6 - S.banner) / 0.3), a = Math.min(1, S.banner / 0.5);
        g.globalAlpha = a; g.fillStyle = z === 3 ? 'rgba(120,0,0,0.6)' : 'rgba(0,0,0,0.5)'; g.fillRect(0, 300, 1280 * k, 70);
        MGH.text(g, ZN[z], 640, 348, 38, z === 3 ? (Math.floor(t * 6) % 2 ? '#ff6b6b' : '#fff') : '#ffe680', 'center', 'bold'); g.globalAlpha = 1;
      }
      if (S.boss && !S.boss.dead) { const B = S.boss; g.fillStyle = 'rgba(0,0,0,0.6)'; MGH.rr(g, 390, 52, 500, 18, 9); g.fill(); g.fillStyle = '#ff4a8a'; MGH.rr(g, 392, 54, 496 * Math.max(0, B.hp / B.max), 14, 7); g.fill(); MGH.text(g, 'HIVE CORE', 640, 66, 13, '#fff', 'center', 'bold'); }
    },
    drawE(g, e, t) {
      const fl = e.hitF > 0;
      g.save(); g.translate(e.x, e.y);
      if (e.k === 'dart') { g.rotate(Math.cos(e.t * 3 + e.ph) * 0.4); g.fillStyle = fl ? '#fff' : '#5ad2ff'; g.beginPath(); g.moveTo(-16, 0); g.lineTo(8, -12); g.lineTo(16, 0); g.lineTo(8, 12); g.closePath(); g.fill(); g.fillStyle = '#1a3a6a'; g.beginPath(); g.arc(2, 0, 5, 0, 7); g.fill(); g.fillStyle = '#ff6a6a'; g.beginPath(); g.arc(2, 0, 2.5, 0, 7); g.fill(); }
      else if (e.k === 'pod') { MGH.glow(g, 0, 0, 34, 'rgba(255,60,60,0.4)'); g.rotate(e.t * 2); g.fillStyle = fl ? '#fff' : '#e83a3a'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 11 : 19; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.fillStyle = '#ffd0a0'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); }
      else if (e.k === 'disc') { g.fillStyle = fl ? '#fff' : '#b0b8c8'; g.beginPath(); g.ellipse(0, 0, 16, 7, 0, 0, 7); g.fill(); g.fillStyle = '#7cf06a'; g.beginPath(); g.ellipse(0, -4, 7, 5, 0, Math.PI, 0); g.fill(); g.fillStyle = `hsl(${(t * 300) % 360},90%,60%)`; for (let k = -1; k <= 1; k++) g.fillRect(k * 7 - 1.5, 1, 3, 3); }
      else if (e.k === 'rock') { g.rotate(e.rot || 0); g.fillStyle = fl ? '#fff' : '#7a6a5a'; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k * Math.PI * 2 / 9, r = e.r * (0.8 + 0.2 * Math.sin(k * 2.7)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(-e.r * 0.3, e.r * 0.2, e.r * 0.25, 0, 7); g.arc(e.r * 0.3, -e.r * 0.3, e.r * 0.15, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(-e.r * 0.25, -e.r * 0.35, e.r * 0.3, 0, 7); g.fill(); }
      else if (e.k === 'turret') { if (e.top) g.scale(1, -1); g.fillStyle = '#5a1a3a'; g.beginPath(); g.ellipse(0, 14, 26, 12, 0, Math.PI, 0); g.fill(); g.fillStyle = fl ? '#fff' : '#c84a7a'; g.beginPath(); g.arc(0, 2, 15, 0, 7); g.fill(); g.fillStyle = '#ffe080'; g.beginPath(); g.arc(-3, -2, 7, 0, 7); g.fill(); g.fillStyle = '#2a0010'; g.beginPath(); g.arc(-5, -3, 3.5, 0, 7); g.fill(); }
      else if (e.k === 'spore' || e.k === 'mini') { const r = e.r, wob = Math.sin(e.t * 5) * 0.12; g.scale(1 + wob, 1 - wob); const gr = g.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r); gr.addColorStop(0, fl ? '#fff' : '#f0b0ff'); gr.addColorStop(1, '#6a1a9a'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); if (e.k === 'spore') { g.fillStyle = 'rgba(40,0,60,0.6)'; for (let k = 0; k < 5; k++) { const a = k * 1.26 + e.t; g.beginPath(); g.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 4, 0, 7); g.fill(); } } }
      else if (e.k === 'bird') { MGH.glow(g, 0, 0, 36, 'rgba(255,140,30,0.5)'); const fl2 = Math.sin(e.t * 14) * 10; g.fillStyle = fl ? '#fff' : '#ff7a1a'; g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(0, -18 - fl2, 14, -2); g.lineTo(18, 0); g.lineTo(14, 2); g.quadraticCurveTo(0, 18 + fl2, -18, 0); g.fill(); g.fillStyle = '#ffe080'; g.beginPath(); g.arc(-6, 0, 6, 0, 7); g.fill(); g.fillStyle = '#300'; g.beginPath(); g.arc(-8, -1, 2, 0, 7); g.fill(); }
      g.restore();
    },
    drawBoss(g, B, t) {
      const fl = B.hitF > 0, al = B.dead ? Math.max(0, 1 - B.deadT / 2.5) : 1; if (al <= 0) return;
      g.save(); g.globalAlpha = al;
      // tentacles
      for (const s of [-1, 1]) { for (let k = 9; k >= 1; k--) { const q = this.armPt(B, s, k / 9), r = 8 + (1 - k / 9) * 12; g.fillStyle = k === 9 ? '#ff6ab0' : k % 2 ? '#8a2a6a' : '#a83a7a'; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); } const tip = this.armTip(B, s); MGH.glow(g, tip.x, tip.y, 24, 'rgba(255,100,200,0.6)'); }
      // shell
      MGH.glow(g, B.x, B.y, 200, 'rgba(200,60,160,0.25)');
      const gr = g.createRadialGradient(B.x - 40, B.y - 50, 10, B.x, B.y, 120); gr.addColorStop(0, '#d86aa8'); gr.addColorStop(1, '#3a0a2a');
      g.fillStyle = gr; g.beginPath(); g.ellipse(B.x, B.y, 110, 128, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,160,210,0.5)'; g.lineWidth = 3; for (let k = -3; k <= 3; k++) { g.beginPath(); g.ellipse(B.x, B.y, 110 - Math.abs(k) * 10, 128, 0, Math.PI * 0.6, Math.PI * 1.4); g.stroke(); }
      // the eye behind two shutters
      const o = B.open, ey = B.y;
      g.fillStyle = '#1a0010'; g.beginPath(); g.ellipse(B.x - 46, ey, 44, 50, 0, 0, 7); g.fill();
      const eg = g.createRadialGradient(B.x - 56, ey - 8, 4, B.x - 50, ey, 40); eg.addColorStop(0, fl ? '#fff' : '#fff0a0'); eg.addColorStop(0.5, fl ? '#fff' : '#ff9a20'); eg.addColorStop(1, '#a01a00');
      g.fillStyle = eg; g.beginPath(); g.arc(B.x - 50, ey, 36, 0, 7); g.fill(); g.fillStyle = '#200'; g.beginPath(); g.ellipse(B.x - 58, ey, 8, 18, 0, 0, 7); g.fill();
      g.fillStyle = '#6a1a4a'; const sh = 52 * (1 - o);
      g.beginPath(); g.ellipse(B.x - 46, ey - 52 + sh, 46, sh + 2, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(B.x - 46, ey + 52 - sh, 46, sh + 2, 0, 0, 7); g.fill();
      if (o > 0.5) MGH.glow(g, B.x - 50, ey, 70, `rgba(255,200,60,${0.25 + 0.15 * Math.sin(t * 9)})`);
      g.restore();
    },
  });
})();
