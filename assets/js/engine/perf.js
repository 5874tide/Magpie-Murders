/* ============================================================
   性能与自检 · PERF
   FPS / 帧时间 / 内存 / 错误计数；F3 调试 HUD。
   ============================================================ */
'use strict';

(function () {
  let raf = 0, last = 0, frames = 0, fps = 0, worst = 0, errors = 0;
  let visible = false, hud = null;

  function update() {
    if (!hud) hud = document.getElementById('perfHud');
    if (!hud) return;
    const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
    hud.textContent = fps.toFixed(0) + ' FPS · ' + worst.toFixed(1) + 'ms max' +
      (mem !== null ? ' · ' + mem + 'MB' : '') + ' · errors ' + errors;
  }
  function loop(t) {
    if (!last) last = t;
    const dt = t - last;
    last = t; frames++;
    if (dt > worst) worst = dt;
    if (frames >= 30) { fps = 1000 / (dt || 1); frames = 0; update(); }
    raf = requestAnimationFrame(loop);
  }
  function start() { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function toggle(force) {
    visible = force === undefined ? !visible : !!force;
    if (!hud) hud = document.getElementById('perfHud');
    if (hud) hud.classList.toggle('on', visible);
    return visible;
  }
  function snapshot() {
    return {
      fps: Math.round(fps), worstMs: +worst.toFixed(1), errors: errors,
      memMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
      canvas: !!document.createElement('canvas').getContext,
      audio: !!(window.AUDIO && AUDIO.ready),
      gamepad: !!(window.GAMEPAD && GAMEPAD.status().connected),
      lang: window.I18N ? I18N.getLang() : 'zh'
    };
  }
  function error(msg) { errors++; update(); }

  window.addEventListener('error', function (e) { errors++; update(); });
  window.addEventListener('unhandledrejection', function () { errors++; update(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.PERF = { start: start, stop: stop, toggle: toggle, snapshot: snapshot, error: error };
})();
