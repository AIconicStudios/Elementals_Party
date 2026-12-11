'use strict';
// Entry point: input, the minigame engine and the menu shell
window.addEventListener('load', () => {
  const q = id => document.getElementById(id);
  const fit = () => { const s = Math.min(window.innerWidth / 1600, window.innerHeight / 900); q('app').style.transform = `translate(-50%,-50%) scale(${s})`; };
  window.addEventListener('resize', fit); fit();
  Input.init();
  // crisp rendering: draw the 1280x720 logical space onto a high-resolution backing store
  const MAXS = Math.max(1.5, Math.min(2, 1.25 * (window.devicePixelRatio || 1)));
  const setRes = (cv, S) => {
    cv._S = S; cv.width = Math.round(1280 * S); cv.height = Math.round(720 * S);
    const g = cv.getContext('2d'); g.resetTransform(); g.imageSmoothingQuality = 'high';
  };
  const HiDPI = cv => {
    const g = cv.getContext('2d'), st = g.setTransform.bind(g);
    g.setTransform = (a, b, c, d, e, f) => { const S = cv._S; return typeof a === 'object' ? st(a) : st(a * S, b * S, c * S, d * S, e * S, f * S); };
    g.resetTransform = () => st(cv._S, 0, 0, cv._S, 0, 0);
    setRes(cv, MAXS);
    return cv;
  };
  HiDPI(q('mg')); HiDPI(q('shell'));
  // performance governor: if the frame rate sags, render at a slightly lower resolution (the picture is
  // scaled up smoothly, so it stays sharp); on a fast PC it stays at full detail
  (() => {
    const LV = [MAXS, 1.75, 1.5, 1.25, 1].filter((v, k, a) => v <= MAXS && a.indexOf(v) === k);
    let lv = 0, last = performance.now(), sum = 0, n = 0, cool = 0, fast = 0, downs = 0;
    const apply = () => { setRes(q('mg'), LV[lv]); setRes(q('shell'), LV[lv]); cool = 180; };
    const tick = now => {
      const d = now - last; last = now;
      if (cool > 0) cool--;
      else if (d < 100 && !document.hidden) { sum += d; n++;
        if (n >= 90) { const avg = sum / n; sum = 0; n = 0;
          if (avg > 21 && lv < LV.length - 1) { lv++; downs++; fast = 0; apply(); }
          else if (avg < 15 && lv > 0 && downs < 3) { if (++fast >= 6) { lv--; fast = 0; apply(); } }
          else fast = 0; } }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  })();
  MG.init(q('mg'));
  q('mgRestart').onclick = () => MG.onRestartClick && MG.onRestartClick();
  q('mgPauseBtn').onclick = () => MG.onPauseClick && MG.onPauseClick();
  q('mgResume').onclick = () => { MG.paused = false; MG.pauseUI(false); };
  q('mgSkipPr').onclick = () => MG.onSkipPractice && MG.onSkipPractice();
  q('mgHow').onclick = () => { MG.paused = false; MG.pauseUI(false); MG.howOpen = true; MG.howT = 0; };
  window.addEventListener('keydown', e => { if (e.key === 'F1' && !e.repeat) { MG.howKey = true; e.preventDefault(); } });
  q('mgSound').onclick = () => MG.togAudio('mgSound'); q('mgMusic').onclick = () => MG.togAudio('mgMusic');
  q('mgQuit').onclick = () => MG.onQuitClick && MG.onQuitClick();
  // browsers only start audio after a click or key press
  const unlock = () => { Sfx.init(); if (Sfx.ctx && Sfx.ctx.state === 'suspended') Sfx.ctx.resume(); Music.refresh(); };
  window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
  Shell.init(q('shell'));
});
