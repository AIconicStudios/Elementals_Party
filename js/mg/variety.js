'use strict';
// Arena variety: every time a minigame starts it picks a different backdrop from a compatible family
// (outdoor skies, indoor halls, dark/cosmic), so games feel fresh each play. Brawls keep their own arenas.
// The pick holds for the whole game (practice round and restarts included).
(() => {
  MG.vShift = 0;
  const run0 = MG.run.bind(MG);
  MG.run = function (id, players, order, opts = {}) {
    const game = MG.byId[id];
    MG.vShift = !game || Shell.isBrawl(game) || game.noVary || Math.random() < 2 / 3 ? 0 : 1 + Math.floor(Math.random() * 97);
    return run0(id, players, order, opts);
  };
  const pick = (group, theme) => { const k = group.indexOf(theme); return k < 0 || !MG.vShift ? theme : group[(k + MG.vShift) % group.length]; };

  // ---- the shared scene themes (MGH.scene)
  const OUT = ['sky', 'meadow', 'sunset', 'forest', 'desert', 'night', 'ice', 'autumn', 'blossom', 'dusk', 'aurora'];
  const IN = ['temple', 'dojo', 'stage', 'cave'];
  const base0 = MGH.sceneBase.bind(MGH), life0 = MGH.life.bind(MGH);
  // four new skies built on the existing ones
  MGH.sceneBase = function (g, theme, t = 0) {
    if (theme === 'autumn') { base0(g, 'meadow', t); g.fillStyle = 'rgba(255,120,30,0.2)'; g.fillRect(0, 0, 1280, 720); for (let k = 0; k < 7; k++) { const x = 60 + k * 190, y = 470 + (k % 2) * 30; g.fillStyle = ['#e8742a', '#d8502a', '#f0a030'][k % 3]; g.beginPath(); g.arc(x, y, 60, 0, 7); g.arc(x + 40, y + 20, 46, 0, 7); g.arc(x - 40, y + 24, 44, 0, 7); g.fill(); g.fillStyle = '#6a4024'; g.fillRect(x - 6, y + 40, 12, 60); } return; }
    if (theme === 'blossom') { base0(g, 'sky', t); g.fillStyle = 'rgba(255,160,210,0.18)'; g.fillRect(0, 0, 1280, 720); for (let k = 0; k < 6; k++) { const x = 100 + k * 220, y = 480; g.fillStyle = '#5a3a2a'; g.fillRect(x - 6, y, 12, 120); for (let q = 0; q < 5; q++) { g.fillStyle = q % 2 ? '#ffc8e0' : '#ff9ac8'; g.beginPath(); g.arc(x + Math.cos(q * 1.3) * 46, y - 10 + Math.sin(q * 1.7) * 26, 42, 0, 7); g.fill(); } } return; }
    if (theme === 'dusk') { base0(g, 'sunset', t); const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, 'rgba(60,20,120,0.45)'); gr.addColorStop(0.6, 'rgba(160,60,160,0.15)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1280, 720); return; }
    if (theme === 'aurora') { base0(g, 'night', t); g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { g.globalAlpha = 0.16; g.strokeStyle = ['#7fffd4', '#9fbfff', '#d4a0ff'][k]; g.lineWidth = 40; g.beginPath(); for (let x = -50; x <= 1330; x += 30) g.lineTo(x, 120 + k * 34 + Math.sin(x * 0.005 + t * 0.5 + k) * 46); g.stroke(); } g.restore(); return; }
    return base0(g, theme, t);
  };
  MGH.life = function (g, theme, t) {
    if (theme === 'autumn') return life0(g, 'forest', t);
    if (theme === 'blossom') return this.falling(g, t, 16, (x, y, a, k) => { g.fillStyle = k % 2 ? '#ffc8e0' : '#ff9ac8'; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 6, 3.5, 0, 0, 7); g.fill(); g.restore(); }, 30, 40);
    if (theme === 'dusk') return life0(g, 'night', t);
    if (theme === 'aurora') return life0(g, 'night', t);
    return life0(g, theme, t);
  };
  const scene0 = MGH.scene.bind(MGH);
  MGH.scene = function (g, theme, t = 0) { return scene0(g, pick(OUT, theme) !== theme ? pick(OUT, theme) : pick(IN, theme), t); };

  // ---- the painted backdrops (BG3): swap within a family, keeping each game's own little effects on top
  if (typeof BG3 !== 'undefined') {
    const FAM = [['meadow', 'garden', 'canyon', 'castle'], ['night', 'nebula', 'moon', 'mansion'], ['party', 'gym', 'stadium', 'stage', 'vault', 'temple']];
    const orig = {}; FAM.flat().forEach(k => { if (BG3[k]) orig[k] = BG3[k]; });
    FAM.forEach(fam => fam.forEach(k => { if (!orig[k]) return; BG3[k] = function () { const v = pick(fam.filter(q => orig[q]), k); return orig[v](); }; }));
  }
})();
