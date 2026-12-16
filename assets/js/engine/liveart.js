/* ============================================================
   Live Art · 动态画面层
   封面光尘 / 雨雾 / 章节页动态颗粒
   ============================================================ */
'use strict';

(function () {
  function rand(a, b) { return a + Math.random() * (b - a); }
  function mount(canvas, mode, act) {
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, dpr = 1, raf = 0, alive = true, parts = [], t0 = performance.now();
    function resize() {
      const host = canvas.parentElement || canvas;
      const r = host.getBoundingClientRect ? host.getBoundingClientRect() : { width: 900, height: 500 };
      w = Math.max(320, r.width || 900); h = Math.max(220, r.height || 500);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }
    function build() {
      parts = [];
      const n = mode === 'title' ? 70 : 46;
      for (let i = 0; i < n; i++) {
        parts.push({
          x: Math.random() * w, y: Math.random() * h,
          r: rand(.4, 2.2), vx: rand(-.05, .05), vy: rand(-.12, -.02),
          a: rand(.04, .2), ph: rand(0, 6.28), kind: Math.random() < .28 ? 'rain' : 'dust'
        });
      }
    }
    function draw(ts) {
      if (!alive) return;
      if (!canvas.isConnected) { alive = false; return; }
      const t = ((ts || performance.now()) - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      if (mode === 'title') {
        // 光尘
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i];
          p.x += p.vx + Math.sin(t * .22 + p.ph) * .08;
          p.y += p.vy;
          if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
          if (p.x < -8) p.x = w + 8; if (p.x > w + 8) p.x = -8;
          ctx.globalAlpha = p.a * (.6 + .4 * Math.sin(t * .8 + p.ph));
          ctx.fillStyle = 'rgba(232,206,156,1)';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        }
        // 斜向夜雨
        ctx.globalAlpha = .26;
        ctx.strokeStyle = 'rgba(160,190,200,1)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 60; i++) {
          const x = (i * 137 + t * 130) % (w + 80) - 40;
          const y = (i * 79 + t * 360) % (h + 80) - 40;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 22); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        raf = requestAnimationFrame(draw);
        return;
      }
      // 章节画板：雨 + 暗角颗粒
      const wet = act === 1 || act === 2 || act === 3 || act === 8;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (p.kind === 'rain' && wet) {
          p.y += 2.8 + p.r; p.x -= .7;
          if (p.y > h) { p.y = -10; p.x = Math.random() * w; }
          ctx.globalAlpha = p.a * .8;
          ctx.strokeStyle = 'rgba(160,190,200,1)';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 2, p.y + 12); ctx.stroke();
        } else {
          p.x += p.vx + Math.sin(t * .3 + p.ph) * .06;
          p.y += p.vy;
          if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w; }
          ctx.globalAlpha = p.a * .6;
          ctx.fillStyle = 'rgba(226,202,158,1)';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    }
    resize();
    if (window.MG && MG.settings && (MG.settings.reduceMotion || MG.settings.dynamic === false)) {
      draw(0);
    } else {
      raf = requestAnimationFrame(draw);
    }
    window.addEventListener('resize', resize);
    return { destroy: function () { alive = false; cancelAnimationFrame(raf); } };
  }

  function title() {
    const scr = document.querySelector('.title-screen');
    if (!scr || scr.querySelector('.title-live')) return;
    const cv = document.createElement('canvas');
    cv.className = 'title-live';
    cv.setAttribute('aria-hidden', 'true');
    scr.insertBefore(cv, scr.firstChild);
    mount(cv, 'title');
  }
  function chapter(ch) {
    const art = document.querySelector('.chapter-art');
    if (!art || art.querySelector('.chapter-live')) return;
    const cv = document.createElement('canvas');
    cv.className = 'chapter-live';
    cv.setAttribute('aria-hidden', 'true');
    art.appendChild(cv);
    mount(cv, 'chapter', ch.act || 0);
  }
  window.LIVEART = { title: title, chapter: chapter };
})();
