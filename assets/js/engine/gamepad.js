/* ============================================================
   手柄层 · GAMEPAD
   标准 Gamepad API 映射：A 确认 / B 返回 / X 对话 / Y 地图 / 十字键导航
   ============================================================ */
'use strict';

(function () {
  let raf = 0, last = {}, enabled = true, connected = false;

  function pads() {
    if (!navigator.getGamepads) return [];
    return Array.prototype.slice.call(navigator.getGamepads()).filter(Boolean);
  }
  function clickEl(el) { if (el && el.click) { el.click(); return true; } return false; }
  function byAct(a) { return document.querySelector('[data-act="' + a + '"]'); }
  function esc() { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }
  function enter() {
    const el = document.activeElement;
    if (el && el !== document.body && clickEl(el)) return;
    const first = document.querySelector('.menu-btn, .btn, .chip');
    clickEl(first);
  }
  function moveFocus(dir) {
    const els = Array.prototype.slice.call(document.querySelectorAll(
      'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'
    )).filter(function (e) { return !!(e.offsetWidth || e.offsetHeight); });
    if (!els.length) return;
    const i = els.indexOf(document.activeElement);
    let n = i;
    if (dir === 'left' || dir === 'up') n = i <= 0 ? els.length - 1 : i - 1;
    else n = i < 0 || i >= els.length - 1 ? 0 : i + 1;
    try { els[n].focus(); } catch (e) { }
    if (A11Y) A11Y.announce(els[n].getAttribute('aria-label') || els[n].textContent || '');
  }
  function vibrate(ms) {
    const p = pads()[0];
    if (p && p.vibrationActuator && p.vibrationActuator.playEffect) {
      try { p.vibrationActuator.playEffect('dual-rumble', { duration: ms || 40, strongMagnitude: .4, weakMagnitude: .2 }); } catch (e) { }
    }
  }

  function handle(pad) {
    const b = pad.buttons || [];
    function edge(i, fn) {
      const on = !!(b[i] && b[i].pressed);
      if (on && !last[i]) { fn(); vibrate(25); }
      last[i] = on;
    }
    edge(0, enter);
    edge(1, esc);
    edge(2, function () { clickEl(byAct('chat')); });
    edge(3, function () { clickEl(byAct('map')); });
    edge(4, function () { moveFocus('left'); });
    edge(5, function () { moveFocus('right'); });
    edge(9, function () { clickEl(byAct('settings')); });
    edge(12, function () { moveFocus('up'); });
    edge(13, function () { moveFocus('down'); });
    edge(14, function () { moveFocus('left'); });
    edge(15, function () { moveFocus('right'); });
  }

  function poll() {
    if (!enabled) return;
    const list = pads();
    connected = list.length > 0;
    if (list.length) handle(list[0]);
    raf = requestAnimationFrame(poll);
  }

  function start() {
    if (raf) cancelAnimationFrame(raf);
    last = {};
    raf = requestAnimationFrame(poll);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function setEnabled(v) { enabled = !!v; if (enabled) start(); else stop(); }
  function status() { return { enabled: enabled, connected: connected, count: pads().length }; }

  window.addEventListener('gamepadconnected', function (e) {
    connected = true;
    if (MG && MG.toast) MG.toast('手柄已连接：' + (e.gamepad && e.gamepad.id ? e.gamepad.id.slice(0, 28) : ''));
  });
  window.addEventListener('gamepaddisconnected', function () {
    connected = pads().length > 0;
    if (MG && MG.toast) MG.toast('手柄已断开');
  });

  window.GAMEPAD = {
    start: start, stop: stop, setEnabled: setEnabled, status: status,
    vibrate: vibrate
  };
})();
