/* ============================================================
   回放舞台 · REPLAYSTAGE
   Canvas 2D：背景 / 演员 / 镜头 / 雨 / 颗粒 / 暗角 / 遮幅
   ============================================================ */
'use strict';

(function () {
  function mount(canvas, scene, opts) {
    if (!canvas) return { destroy: function () { }, render: function () { }, setScene: function () { } };
    const ctx = canvas.getContext('2d');
    if (!ctx) return { destroy: function () { }, render: function () { }, setScene: function () { } };
    const o = opts || {};
    let w = 0, h = 0, dpr = 1, cur = scene, bg = null, actors = [], alive = true;
    const cache = {};

    function load(src, cb) {
      if (!src) return;
      if (cache[src]) { cb(cache[src]); return; }
      const im = new Image();
      im.onload = function () { cache[src] = im; cb(im); };
      im.onerror = function () { cache[src] = null; };
      im.src = src;
    }
    function resize() {
      const host = canvas.parentElement || canvas;
      const r = host.getBoundingClientRect ? host.getBoundingClientRect() : { width: 900, height: 500 };
      w = Math.max(320, r.width || 900); h = Math.max(240, r.height || 500);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function setScene(s) {
      cur = s;
      bg = null; actors = [];
      if (!s) return;
      load(s.bg, function (im) { bg = im; });
      (s.actors || []).forEach(function (a, i) {
        const item = { img: null, a: a };
        actors[i] = item;
        load(a.img, function (im) { item.img = im; });
      });
    }
    function drawBg(cam) {
      if (bg && bg.width) {
        const z = cam.z || 1.1;
        const sw = w / z, sh = h / z;
        let sx = cam.x * bg.width - sw / 2;
        let sy = cam.y * bg.height - sh / 2;
        sx = Math.max(0, Math.min(bg.width - sw, sx));
        sy = Math.max(0, Math.min(bg.height - sh, sy));
        ctx.drawImage(bg, sx, sy, sw, sh, 0, 0, w, h);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#1b1610'); g.addColorStop(1, '#080605');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
    }
    function drawActors(t) {
      (cur.actors || []).forEach(function (a, i) {
        const item = actors[i];
        const ah = h * (a.s || .34), aw = ah * .8;
        const x = w * a.x - aw / 2, y = h * a.y - ah / 2;
        const alpha = Math.min(1, Math.max(0, (t - .3) / 1.2));
        ctx.save();
        ctx.globalAlpha = .82 * alpha;
        if (item && item.img && item.img.width) {
          ctx.drawImage(item.img, x, y, aw, ah);
        } else {
          ctx.fillStyle = 'rgba(20,16,12,.75)';
          ctx.fillRect(x, y, aw, ah);
        }
        ctx.globalAlpha = 1;
        // 底部渐隐
        const fade = ctx.createLinearGradient(0, y + ah * .55, 0, y + ah);
        fade.addColorStop(0, 'rgba(8,6,5,0)'); fade.addColorStop(1, 'rgba(8,6,5,.9)');
        ctx.fillStyle = fade; ctx.fillRect(x, y + ah * .55, aw, ah * .45);
        ctx.font = '10px Georgia, "Songti SC", serif';
        ctx.fillStyle = 'rgba(230,210,175,.75)';
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(a.n || '', x + aw / 2, y + ah - 6);
        ctx.restore();
      });
    }
    function drawRain(t) {
      for (let i = 0; i < 55; i++) {
        const x = (i * 73 + t * 90) % w;
        const y = (i * 41 + t * 260) % h;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12);
        ctx.strokeStyle = 'rgba(160,190,200,.16)'; ctx.lineWidth = 1; ctx.stroke();
      }
    }
    function drawGrain() {
      for (let i = 0; i < 180; i++) {
        const x = Math.random() * w, y = Math.random() * h;
        ctx.fillStyle = 'rgba(240,225,200,' + (Math.random() * .035) + ')';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    function drawVignette() {
      const g = ctx.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, h * .85);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.72)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#050403';
      ctx.fillRect(0, 0, w, h * .07); ctx.fillRect(0, h * .93, w, h * .07);
    }
    function render(t) {
      if (!alive || !cur) return;
      resizeIfNeeded();
      const cam = REPLAY.cameraAt(cur, t);
      drawBg(cam);
      drawActors(t);
      if (cur.rain) drawRain(t);
      drawGrain(); drawVignette();
      // 场景标题
      ctx.font = '10px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(220,200,170,.55)';
      ctx.fillText((cur.act || '') + ' · ' + (cur.t || ''), 16, h * .08 + 8);
    }
    let lastW = 0, lastH = 0;
    function resizeIfNeeded() {
      const host = canvas.parentElement || canvas;
      const r = host.getBoundingClientRect ? host.getBoundingClientRect() : { width: 900, height: 500 };
      if (Math.abs((r.width || 0) - lastW) > 2 || Math.abs((r.height || 0) - lastH) > 2) {
        lastW = r.width || 0; lastH = r.height || 0; resize();
      }
    }
    function destroy() { alive = false; }
    const ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas.parentElement || canvas);
    window.addEventListener('resize', resize);
    resize();
    setScene(scene);
    render(0);
    return { destroy: destroy, render: render, setScene: setScene, resize: resize };
  }
  window.REPLAYSTAGE = { mount: mount };
})();
