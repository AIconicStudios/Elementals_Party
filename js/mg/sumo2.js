'use strict';
// ======================================================================== TAG-TEAM SUMO (2 vs 2) — rebuilt
// Bouts, not a timer: a bout is won when BOTH rivals are out of the ring at the same time. First team to 3 bouts wins.
//  • A: a palm thrust (tsuppari) — shoves whoever is right in front of you. Whiff it near the edge and you lunge yourself.
//  • Hold B: brace — rooted, slow and hard to shove, but you can't thrust. The brace tires out and refills.
//  • DOUBLE THRUST: hit with your partner at (almost) the same moment and the shove is far stronger.
//  • Pushed out? You land on the platform's edge. Walk along it to your partner: when they touch you, you're TAGGED back in.
//  • Left alone in the ring? LAST STAND: you're harder to shove, so your partner has time to get tagged back in.
//  • A long bout shrinks the ring.
(() => {
  const CX = 640, CY = 398, RB = 212, AR = RB + 50, WIN = 3;
  const pulse = (m, i) => !m.prev[i].a;

  MG.def({
    id: 'tagsumo', name: 'Tag-Team Sumo', type: 'Arena', mode: '2v2', controls: 'Move + A thrust + B brace', dur: 0,
    rows: [['stick', 'Move (on the edge: walk round to your partner)'], ['a', 'Palm thrust — shove whoever is in front'], ['b', 'Hold: brace (rooted, hard to push)']],
    how: '2 vs 2 sumo — first team to win 3 bouts. A = palm thrust: shove whoever is in front of you. Hold B = brace: rooted and hard to push, but slow and you can\'t thrust. Thrust the same moment as your partner for a DOUBLE THRUST. Pushed out? You land on the platform edge — walk along it to your partner and when they touch you, you\'re TAGGED back in. Left alone in the ring? LAST STAND: you\'re harder to shove. A bout is won when both rivals are out at once. Long bouts shrink the ring.',
    wins: 'First team to win 3 bouts.',
    init(m, S) { S.st = { tag: 0, combo: 0, out: 0, brace: 0 }; S.wins = [0, 0]; S.bout = 0; S.last = [null, null]; S.fx = []; this.newBout(m, S); },
    newBout(m, S) {
      S.bout++; S.ph = 'ready'; S.pt = 1.8; S.bt = 0; S.RR = RB; S.winT = -1;
      const k = [0, 0];
      S.b = m.players.map((p, i) => { const tm = m.teamOf(i), j = k[tm]++, sx = tm ? 1 : -1;
        return Object.assign(MGH.body(CX + sx * 95, CY + (j ? 70 : -70), 26), { tm, out: false, fly: 0, apA: 0, outT: 0, cd: 0, sh: 0, brace: false, bm: 1, bLock: false, stun: 0, inv: 0, face: { x: -sx, y: 0 }, fx0: 0, fy0: 0 }); });
    },
    inRing: (S, b) => !b.out,
    update(m, S, dt) {
      S.fx.forEach(f => { f.t += dt; }); S.fx = S.fx.filter(f => f.t < f.life);
      if (S.ph === 'ready') { S.pt -= dt; if (S.pt <= 0) { S.ph = 'fight'; Sfx.whoosh && Sfx.whoosh(true); } return; }
      if (S.ph === 'won') { S.pt -= dt; S.b.forEach(b => this.flyStep(b, dt)); if (S.pt <= 0) { if (S.wins.some(w => w >= WIN)) m.finish(this.score(m, S)); else this.newBout(m, S); } return; }
      S.bt += dt; if (S.bt > 30) S.RR = Math.max(120, S.RR - 6 * dt); // a long bout tightens the ring
      if (m.t > 240) { m.finish(this.score(m, S)); return; }
      const live = S.b.filter(b => !b.out);
      S.b.forEach((b, i) => {
        b.cd -= dt; b.sh -= dt; b.inv -= dt; b.stun = Math.max(0, b.stun - dt);
        if (b.out) { // on the platform edge: walk round it towards your partner
          if (this.flyStep(b, dt)) return; b.outT += dt;
          const a = m.axis(i), tx = -Math.sin(b.apA), ty = Math.cos(b.apA), w = a.x * tx + a.y * ty;
          if (Math.abs(w) > 0.25) b.apA += Math.sign(w) * Math.min(1, Math.abs(w)) * 1.15 * dt;
          b.x = CX + Math.cos(b.apA) * AR; b.y = CY + Math.sin(b.apA) * AR; b.walk = Math.abs(w) > 0.25; b.face = { x: w * tx >= 0 ? 1 : -1, y: 0 };
          return;
        }
        const a = m.axis(i), l = Math.hypot(a.x, a.y);
        // brace: hold B — tires out, refills when you let go
        const wantB = m.held(i, 'b') && b.stun <= 0; if (!m.held(i, 'b')) b.bLock = false;
        b.brace = wantB && !b.bLock && b.bm > 0; if (b.brace) { b.bm -= dt / 1.8; if (b.bm <= 0) { b.bm = 0; b.bLock = true; } } else b.bm = Math.min(1, b.bm + dt / 2.6);
        const acc = b.stun > 0 ? 0 : b.brace ? 420 : 1500;
        if (l > 0.2 && b.stun <= 0) { const n = Math.max(1, l); b.vx += a.x / n * acc * dt; b.vy += a.y / n * acc * dt; if (!b.brace) b.face = { x: a.x / l, y: a.y / l }; }
        const fr = b.brace ? 9 : 5; b.vx -= b.vx * fr * dt; b.vy -= b.vy * fr * dt;
        // palm thrust
        b.want = m.pressed(i, 'a') && b.cd <= 0 && !b.brace && b.stun <= 0; // resolved together below, so nobody wins a clash just by going first
        b.x += b.vx * dt; b.y += b.vy * dt;
      });
      S.b.forEach((b, i) => { if (b.want && !b.out) this.thrust(m, S, b, i, live); b.want = false; });
      // wrestlers bump into each other (a braced one is three times as heavy)
      for (let x = 0; x < live.length; x++) for (let y = x + 1; y < live.length; y++) {
        const A = live[x], B = live[y], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 0.01, mn = A.r + B.r; if (d >= mn) continue;
        const nx = dx / d, ny = dy / d, mA = A.brace ? 3 : 1, mB = B.brace ? 3 : 1, o = mn - d;
        A.x -= nx * o * mB / (mA + mB); A.y -= ny * o * mB / (mA + mB); B.x += nx * o * mA / (mA + mB); B.y += ny * o * mA / (mA + mB);
        const rel = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny; if (rel >= 0) continue;
        const j = -rel * 1.5 / (mA + mB); A.vx -= nx * j * mB; A.vy -= ny * j * mB; B.vx += nx * j * mA; B.vy += ny * j * mA;
      }
      // out of the ring → onto the platform edge
      live.forEach(b => { const d = dist(b.x, b.y, CX, CY); if (d > S.RR + 4 && b.inv <= 0) {
        S.st.out++; b.out = true; b.outT = 0; b.apA = Math.atan2(b.y - CY, b.x - CX); b.fly = 0.7; b.fx0 = b.x; b.fy0 = b.y; b.vx = b.vy = 0; b.brace = false;
        Sfx.thud && Sfx.thud(); MGH.burst(b.x, b.y, ['#e8d090', '#fff'], 16, { speed: 220 }); MGH.pop('OUT!', b.x, b.y - 70, '#ffe680', 30); MGH.shake(5); }
        else if (d > S.RR + 4) { const k = (S.RR - 2) / d; b.x = CX + (b.x - CX) * k; b.y = CY + (b.y - CY) * k; } });
      // tag-ins: a partner in the ring touches you on the edge
      S.b.forEach((b, i) => { if (!b.out || b.fly > 0 || b.outT < 0.8) return;
        const mate = S.b.find((o, j) => j !== i && o.tm === b.tm && !o.out && o.stun <= 0); if (!mate || dist(mate.x, mate.y, b.x, b.y) > 100) return;
        S.st.tag++; b.out = false; b.inv = 1.2; b.stun = 0; b.bm = 1; const k = (S.RR - 46) / AR; b.x = CX + (b.x - CX) * k; b.y = CY + (b.y - CY) * k; b.vx = b.vy = 0;
        MGH.pop('TAG!', b.x, b.y - 70, MG.TEAMC[b.tm], 34); MGH.burst(b.x, b.y, [MG.TEAMC[b.tm], '#fff'], 14, { speed: 200 }); Sfx.tone && Sfx.tone(880, 0.12, 'triangle', 0.06, 300); });
      // a bout is won when both rivals are out at once
      for (let t = 0; t < 2; t++) if (S.b.filter(b => b.tm === t).every(b => b.out)) {
        const w = 1 - t; S.wins[w]++; S.ph = 'won'; S.pt = 2.4; S.winT = w; Sfx.crowd && Sfx.crowd('cheer'); Sfx.star && Sfx.star(); MGH.shake(8); break; }
    },
    // the fall from the ring onto the platform edge (true while still flying)
    flyStep(b, dt) { if (b.fly <= 0) { b.fly = 0; return false; } b.fly -= dt; const k = 1 - Math.max(0, b.fly) / 0.7, tx = CX + Math.cos(b.apA) * AR, ty = CY + Math.sin(b.apA) * AR;
      b.x = b.fx0 + (tx - b.fx0) * k; b.y = b.fy0 + (ty - b.fy0) * k - Math.sin(k * Math.PI) * 50; return b.fly > 0; },
    thrust(m, S, b, i, live) {
      b.cd = 0.55; b.sh = 0.22; Sfx.tone && Sfx.tone(220, 0.07, 'square', 0.05, -80);
      const hits = live.filter(o => o !== b && o.tm !== b.tm).filter(o => { const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1; return d < b.r + o.r + 44 && (dx * b.face.x + dy * b.face.y) / d > 0.35; });
      if (!hits.length) { b.vx += b.face.x * 170; b.vy += b.face.y * 170; S.last[b.tm] = { i, t: m.t, tg: null }; return; } // a whiff lunges you forward
      const L = S.last[b.tm];
      hits.forEach(o => {
        const combo = L && L.i !== i && m.t - L.t < 0.35 && (L.tg === o || !L.tg);
        const alone = S.b.some(q => q !== o && q.tm === o.tm && q.out); // the last wrestler standing digs in (time for a tag)
        let f = (combo ? 820 : 430) * (o.brace ? 0.28 : 1) * (o.inv > 0 ? 0.5 : 1) * (alone ? 0.45 : 1);
        const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1; o.vx += dx / d * f; o.vy += dy / d * f; o.stun = o.brace ? 0 : combo ? 0.45 : 0.22;
        b.vx -= dx / d * 60; b.vy -= dy / d * 60;
        S.fx.push({ x: (b.x + o.x) / 2, y: (b.y + o.y) / 2 - 30, t: 0, life: 0.3, big: combo });
        if (combo) S.st.combo++; if (o.brace) S.st.brace++;
        if (combo) { MGH.pop('DOUBLE THRUST!', o.x, o.y - 90, '#ffe680', 30); MGH.shake(9); Sfx.boom && Sfx.boom(); } else { MGH.shake(3); Sfx.thud && Sfx.thud(); }
        if (o.brace) MGH.pop('BRACED', o.x, o.y - 76, '#9fd8ff', 20);
      });
      S.last[b.tm] = { i, t: m.t, tg: hits[0] };
    },
    bot(m, S, i, dt) {
      const v = m.vin[i]; v.a = v.b = false; v.ax = v.ay = 0; if (S.ph !== 'fight') return;
      const b = S.b[i], mate = S.b.find((o, j) => j !== i && o.tm === b.tm);
      if (b.out) { if (b.fly > 0 || mate.out) return; // walk along the edge towards the partner
        const ma = Math.atan2(mate.y - CY, mate.x - CX); let da = ma - b.apA; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        if (Math.abs(da) > 0.08) { const s = Math.sign(da); v.ax = -Math.sin(b.apA) * s; v.ay = Math.cos(b.apA) * s; } return; }
      const foes = S.b.filter(o => o.tm !== b.tm && !o.out), dc = dist(b.x, b.y, CX, CY);
      const near = foes.slice().sort((p, q) => dist(p.x, p.y, b.x, b.y) - dist(q.x, q.y, b.x, b.y))[0];
      // a partner waiting on the edge: go and tag them in when it's safe enough
      if (mate.out && mate.fly <= 0 && mate.outT > 0.5 && (!near || dist(near.x, near.y, b.x, b.y) > 70 || dist(b.x, b.y, CX, CY) > S.RR - 70)) { const k = (S.RR - 26) / AR; MGH.aim(m, i, CX + (mate.x - CX) * k, CY + (mate.y - CY) * k, b); return; }
      if (!near) { MGH.aim(m, i, CX, CY, b); return; }
      const d = dist(near.x, near.y, b.x, b.y);
      // brace when a rival is about to shove you near the edge
      if (dc > S.RR - 80 && d < 100 && near.cd < 0.15 && b.bm > 0.3 && Math.random() < 0.7) { v.b = true; MGH.aim(m, i, CX, CY, b); return; }
      if (dc > S.RR - 36) { MGH.aim(m, i, CX, CY, b); return; } // step back from the edge
      // get on the centre side of the rival, then thrust them outwards
      const od = dist(near.x, near.y, CX, CY), ox = od > 20 ? (near.x - CX) / od : (near.x - b.x) / (d || 1), oy = od > 20 ? (near.y - CY) / od : (near.y - b.y) / (d || 1);
      const gx = near.x - ox * (b.r + near.r + 16), gy = near.y - oy * (b.r + near.r + 16);
      if (d < b.r + near.r + 40 && ((near.x - b.x) * ox + (near.y - b.y) * oy) / (d || 1) > -0.1) {
        MGH.aim(m, i, near.x, near.y, b); if (b.cd <= 0 && pulse(m, i) && Math.random() < 0.5) v.a = true;
        // team up: thrust right after the partner did
        const L = S.last[b.tm]; if (L && L.i !== i && m.t - L.t < 0.25 && b.cd <= 0 && pulse(m, i)) v.a = true;
      } else MGH.aim(m, i, gx, gy, b);
    },
    score(m, S) { return m.players.map((p, i) => S.wins[m.teamOf(i)]); },
    fmt(s) { return `${s} bout${s === 1 ? '' : 's'}`; },
    hud(m, S, i) { const b = S.b[i]; return `${MG.TEAMN[m.teamOf(i)]}${b.out ? ' · on the edge' : ''}`; },
    draw(m, S, g) {
      const RR = S.RR;
      GX.vfill(g, 0, 0, 1280, 720, ['#2a1a12', '#4a2e1a', '#2a1a10']);
      for (let k = 0; k < 10; k++) { const x = 64 + k * 128, y = 52 + Math.sin(m.t + k) * 2; MGH.glow(g, x, y, 46, 'rgba(255,170,80,0.35)'); g.fillStyle = '#e8483a'; MGH.rr(g, x - 11, y - 15, 22, 30, 9); g.fill(); g.fillStyle = '#ffd27a'; g.fillRect(x - 11, y - 3, 22, 3); }
      MGH.crowd(g, m.t, 128, 30, ['#6a3a2a', '#3a4a6a', '#5a5a2a', '#4a2a4a']);
      // raised clay platform
      const T = CY - RB - 62, Bt = CY + RB + 82;
      g.fillStyle = '#5a3a22'; g.beginPath(); g.moveTo(CX - RB - 150, Bt); g.lineTo(CX + RB + 150, Bt); g.lineTo(CX + RB + 150, Bt + 26); g.lineTo(CX - RB - 150, Bt + 26); g.fill();
      const clay = g.createRadialGradient(CX, CY, 40, CX, CY, RB + 110); clay.addColorStop(0, '#e8cf98'); clay.addColorStop(1, '#bf9a5e'); g.fillStyle = clay;
      g.beginPath(); g.moveTo(CX - RB - 96, T); g.lineTo(CX + RB + 96, T); g.lineTo(CX + RB + 150, Bt); g.lineTo(CX - RB - 150, Bt); g.fill();
      // the edge path (where pushed-out wrestlers walk)
      g.strokeStyle = 'rgba(110,70,35,0.42)'; g.lineWidth = 34; g.beginPath(); g.arc(CX, CY, AR, 0, 7); g.stroke(); g.save(); g.setLineDash([10, 12]); g.strokeStyle = 'rgba(255,240,210,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(CX, CY, AR + 17, 0, 7); g.stroke(); g.restore();
      // swept sand ring
      const sand = g.createRadialGradient(CX - 60, CY - 60, 20, CX, CY, RR); sand.addColorStop(0, '#f6e6bc'); sand.addColorStop(1, '#e2c88e'); g.fillStyle = sand; g.beginPath(); g.arc(CX, CY, RR, 0, 7); g.fill();
      g.save(); g.globalAlpha = 0.08; g.strokeStyle = '#7a5a2a'; g.lineWidth = 2; for (let k = 1; k < 8; k++) { g.beginPath(); g.arc(CX, CY, k * RR / 8, 0, 7); g.stroke(); } g.restore();
      if (RR < RB - 2) { g.strokeStyle = `rgba(255,80,60,${0.4 + 0.3 * Math.sin(m.t * 8)})`; g.lineWidth = 4; g.beginPath(); g.arc(CX, CY, RR + 14, 0, 7); g.stroke(); }
      const nb = Math.max(16, Math.round(28 * RR / RB));
      for (let k = 0; k < nb; k++) { const a = k / nb * Math.PI * 2, x = CX + Math.cos(a) * (RR + 8), y = CY + Math.sin(a) * (RR + 8); g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2);
        g.fillStyle = '#c8a24e'; MGH.rr(g, -15, -7, 30, 14, 6); g.fill(); g.strokeStyle = '#8a6a2a'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(-6, -7); g.lineTo(-6, 7); g.moveTo(6, -7); g.lineTo(6, 7); g.stroke(); g.restore(); }
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5; g.lineCap = 'round'; [-40, 40].forEach(dx => { g.beginPath(); g.moveTo(CX + dx, CY - 22); g.lineTo(CX + dx, CY + 22); g.stroke(); });
      // corner tassels
      [['#3a7ae8', CX - RB - 96, T], ['#e84a3a', CX + RB + 96, T], ['#f0f0f0', CX - RB - 150, Bt], ['#1a1a1a', CX + RB + 150, Bt]].forEach(([c, x, y], k) => { const sw = Math.sin(m.t * 1.5 + k) * 4; g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x + sw, y); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(x + sw, y + 6, 10, 0, 7); g.fill(); });
      // the wrestlers
      const ents = S.b.map((b, i) => ({ y: b.y, f: () => this.drawW(m, S, g, b, i) }));
      ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
      // thrust impacts
      S.fx.forEach(f => { const q = f.t / f.life; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,240,200,${1 - q})`; g.lineWidth = f.big ? 6 : 3;
        for (let k = 0; k < 7; k++) { const an = k * 0.9, r1 = 8 + q * (f.big ? 40 : 22), r2 = r1 + (f.big ? 26 : 14); g.beginPath(); g.moveTo(f.x + Math.cos(an) * r1, f.y + Math.sin(an) * r1); g.lineTo(f.x + Math.cos(an) * r2, f.y + Math.sin(an) * r2); g.stroke(); } g.restore(); });
      // scoreboard: bouts won
      [[0, 470], [1, 810]].forEach(([tm, x]) => { g.fillStyle = 'rgba(20,10,5,0.7)'; MGH.rr(g, x - 92, 70, 184, 46, 14); g.fill(); g.strokeStyle = MG.TEAMC[tm]; g.lineWidth = 3; g.stroke();
        MGH.text(g, MG.TEAMN[tm], x - 46, 99, 17, MG.TEAMC[tm], 'center', 'bold');
        for (let k = 0; k < WIN; k++) { g.fillStyle = k < S.wins[tm] ? MG.TEAMC[tm] : 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(x + 14 + k * 24, 93, 9, 0, 7); g.fill(); } });
      MGH.text(g, `Bout ${S.bout}`, 640, 100, 20, '#fff', 'center', 'bold');
      if (S.ph === 'ready') { const k = 1 - S.pt / 1.8; MGH.text(g, S.pt > 0.7 ? 'Get set…' : 'HAKKEYOI!', 640, 300, 56 + k * 10, '#ffe680', 'center', 'bold'); }
      if (S.ph === 'won') MGH.text(g, `${MG.TEAMN[S.winT]} takes bout ${S.bout}!`, 640, 300, 44, MG.TEAMC[S.winT], 'center', 'bold');
      if (S.ph === 'fight' && RR < RB - 2) MGH.text(g, 'The ring is shrinking!', 640, 690, 20, '#ff9a7a', 'center', 'bold');
    },
    drawW(m, S, g, b, i) {
      const p = m.players[i], r = b.r * 1.3, sp = Math.hypot(b.vx, b.vy), feet = b.y + r * 1.25;
      if (b.fly <= 0) { GX.shadow(g, b.x, feet, 32, 0.35); g.fillStyle = MG.TEAMC[b.tm]; g.globalAlpha = b.out ? 0.35 : 0.6; g.beginPath(); g.ellipse(b.x, feet, 30, 9, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
      const fx = b.face.x >= 0 ? 1 : -1; let hands, mood = 'determined', lean = 0, dy = 0;
      if (b.fly > 0) { mood = 'hurt'; hands = { n: { x: -1.3, y: -2.4, d: 230, o: true, m: false }, f: { x: 1.3, y: -2.4, d: 310, o: true, m: false } }; }
      else if (b.out) { mood = b.outT > 0.8 ? 'excited' : 'sad'; if (b.outT > 0.8) hands = { n: { x: 0.9, y: -2.9 + Math.sin(m.t * 10) * 0.2, d: -80, o: true, m: false }, f: { x: -0.6, y: -0.6, d: 200, o: false, m: false } }; }
      else if (b.sh > 0) { mood = 'angry'; lean = 0.18 * fx; hands = { n: { x: 2.1, y: -1.0, d: 0, o: true, m: false }, f: { x: 1.8, y: -1.5, d: 0, o: true, m: false } }; }
      else if (b.brace) { mood = 'effort'; dy = 6; hands = { n: { x: 0.8, y: 0.1, d: 60, o: false, m: false }, f: { x: -0.7, y: 0.1, d: 120, o: false, m: false } };
        g.strokeStyle = 'rgba(150,210,255,0.7)'; g.lineWidth = 4; g.beginPath(); g.ellipse(b.x, feet, 36, 11, 0, 0, 7); g.stroke(); }
      else if (b.stun > 0) mood = 'dizzy';
      else if (dist(b.x, b.y, CX, CY) > S.RR - 30) { mood = 'scared'; lean = Math.sin(m.t * 14 + i) * 0.2; hands = { n: { x: -1.4, y: -1.0 + Math.sin(m.t * 18) * 0.4, d: -90, o: true, m: false }, f: { x: 1.4, y: -1.0 - Math.sin(m.t * 18) * 0.4, d: -90, o: true, m: false } }; }
      if (b.inv > 0 && Math.floor(m.t * 12) % 2) g.globalAlpha = 0.55;
      g.save(); g.translate(b.x, feet + dy); g.rotate(lean + (b.fly > 0 ? b.fly * 8 : 0));
      Char.draw(g, 0, -r * 1.25, r, p.el.id, p.color, { mood: MGH.persona(mood, p.el.id), seed: i * 1.7, noShadow: true, look: { x: fx, y: 0 }, walk: (b.out ? b.walk : sp > 50 && !b.brace) ? 1 : 0, hands });
      g.restore(); g.globalAlpha = 1;
      if (b.out && b.fly <= 0 && b.outT > 0.8) { g.fillStyle = 'rgba(0,0,0,0.6)'; MGH.rr(g, b.x - 34, b.y - r * 2.9, 68, 20, 9); g.fill(); MGH.text(g, '🖐 TAG ME', b.x, b.y - r * 2.9 + 15, 12, '#fff', 'center', 'bold'); }
      if (!b.out && S.ph === 'fight' && S.b.some(q => q !== b && q.tm === b.tm && q.out)) { g.fillStyle = 'rgba(60,10,0,0.75)'; MGH.rr(g, b.x - 42, b.y - r * 2.7 - 14, 84, 19, 9); g.fill(); MGH.text(g, '🔥 LAST STAND', b.x, b.y - r * 2.7, 12, '#ffd27a', 'center', 'bold'); }
      if (!b.out && b.bm < 1) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(b.x - 22, feet + 10, 44, 5); g.fillStyle = b.bLock ? '#ff7a5a' : '#9fd8ff'; g.fillRect(b.x - 22, feet + 10, 44 * b.bm, 5); }
    },
  });
})();
