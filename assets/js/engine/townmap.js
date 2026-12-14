/* ============================================================
   青梧镇地图 · TOWNMAP
   Canvas 2D 街区图：道路 / 建筑 / 天气 / 玩家位置 / 点击移动
   ============================================================ */
'use strict';

(function () {
  function mount(canvas, opts) {
    if (!canvas) return { destroy: function () { } };
    const ctx = canvas.getContext('2d');
    if (!ctx) return { destroy: function () { }, draw: function () { }, setAt: function () { } };
    const onSelect = opts && opts.onSelect || function () { };
    const state = { w: 0, h: 0, hover: null, t: 0, alive: true, raf: 0, at: 'publisher' };
    const W = 1000, H = 620;
    const byId = {};
    TOWN_LOCATIONS.forEach(function (l) { byId[l.id] = l; });

    function resize() {
      const host = canvas.parentElement || canvas;
      const r = host.getBoundingClientRect ? host.getBoundingClientRect() : { width: 900, height: 560 };
      state.w = Math.max(320, r.width || 900); state.h = Math.max(260, r.height || 560);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = state.w * dpr; canvas.height = state.h * dpr;
      canvas.style.width = state.w + 'px'; canvas.style.height = state.h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }
    function p(l) { return { x: l.x / 100 * state.w, y: l.y / 100 * state.h }; }

    function draw() {
      if (!state.alive) return;
      const t = TOWN.clock();
      ctx.clearRect(0, 0, state.w, state.h);
      const bg = ctx.createLinearGradient(0, 0, 0, state.h);
      bg.addColorStop(0, '#12100c'); bg.addColorStop(1, '#080706');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, state.w, state.h);
      // 网格
      ctx.strokeStyle = 'rgba(190,158,96,.06)'; ctx.lineWidth = 1;
      for (let x = 0; x < state.w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, state.h); ctx.stroke(); }
      for (let y = 0; y < state.h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(state.w, y); ctx.stroke(); }

      // 河
      ctx.beginPath();
      ctx.moveTo(state.w * .64, state.h);
      ctx.bezierCurveTo(state.w * .66, state.h * .78, state.w * .8, state.h * .72, state.w * .9, state.h * .62);
      ctx.strokeStyle = 'rgba(70,120,130,.28)'; ctx.lineWidth = 16; ctx.stroke();
      ctx.strokeStyle = 'rgba(120,180,190,.18)'; ctx.lineWidth = 2; ctx.stroke();

      // 路
      TOWN_ROADS.forEach(function (r) {
        const a = p(byId[r[0]]), b = p(byId[r[1]]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = 'rgba(190,158,96,.22)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = 'rgba(190,158,96,.08)'; ctx.lineWidth = 9; ctx.stroke();
      });

      // 建筑
      TOWN_LOCATIONS.forEach(function (l) {
        const q = p(l);
        const active = state.hover === l.id;
        const here = state.at === l.id;
        ctx.beginPath();
        if (l.type === 'open') ctx.arc(q.x, q.y, active ? 8 : 6, 0, Math.PI * 2);
        else ctx.rect(q.x - 7, q.y - 7, 14, 14);
        ctx.fillStyle = here ? 'rgba(190,60,40,.85)' : (active ? 'rgba(200,162,90,.85)' : 'rgba(120,96,60,.65)');
        ctx.fill();
        ctx.strokeStyle = 'rgba(230,200,150,.5)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.font = '9px Georgia, "Songti SC", serif';
        ctx.fillStyle = active || here ? '#f0d9b0' : 'rgba(210,195,170,.65)';
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(l.n, q.x, q.y + 10);
        if (here) {
          ctx.beginPath(); ctx.arc(q.x, q.y, 14, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(220,90,60,.45)'; ctx.lineWidth = 2; ctx.stroke();
        }
      });

      // 天气
      if (t.weather === 'rain') {
        for (let i = 0; i < 40; i++) {
          const x = (i * 97 + state.t * .8) % state.w;
          const y = (i * 53 + state.t * 2.2) % state.h;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14);
          ctx.strokeStyle = 'rgba(150,180,190,.18)'; ctx.lineWidth = 1; ctx.stroke();
        }
      }
      if (t.weather === 'fog') {
        const fg = ctx.createRadialGradient(state.w / 2, state.h / 2, 50, state.w / 2, state.h / 2, state.w * .7);
        fg.addColorStop(0, 'rgba(120,130,125,0)'); fg.addColorStop(1, 'rgba(120,130,125,.2)');
        ctx.fillStyle = fg; ctx.fillRect(0, 0, state.w, state.h);
      }

      // 顶部信息
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = '10px Georgia, serif'; ctx.fillStyle = 'rgba(210,190,160,.55)';
      ctx.fillText(t.label + ' · ' + t.weatherName, 14, 12);
      state.t++;
      state.raf = requestAnimationFrame(draw);
    }

    function local(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function hit(mx, my) {
      let best = null, bd = 22;
      TOWN_LOCATIONS.forEach(function (l) {
        const q = p(l);
        const d = Math.hypot(mx - q.x, my - q.y);
        if (d < bd) { bd = d; best = l.id; }
      });
      return best;
    }
    function move(e) {
      const q = local(e);
      state.hover = hit(q.x, q.y);
      canvas.style.cursor = state.hover ? 'pointer' : 'grab';
    }
    function click(e) {
      const q = local(e);
      const id = hit(q.x, q.y);
      if (id) onSelect(id);
    }
    function setAt(id) { state.at = id; }

    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerdown', click);
    let ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(canvas.parentElement || canvas); }
    window.addEventListener('resize', resize);
    resize();

    return {
      destroy: function () {
        state.alive = false; cancelAnimationFrame(state.raf);
        if (ro) ro.disconnect();
        window.removeEventListener('resize', resize);
        canvas.removeEventListener('pointermove', move);
        canvas.removeEventListener('pointerdown', click);
      },
      setAt: setAt, draw: draw
    };
  }
  window.TOWNMAP = { mount: mount };
})();
