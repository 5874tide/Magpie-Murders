/* ============================================================
   人物关系图谱 · GRAPH
   Canvas 2D 力导向图：节点拖拽、画布平移、滚轮缩放、边标签。
   ============================================================ */
'use strict';

(function () {
  const COLORS = {
    '血缘': '#c86a5a', '旧识': '#7fa7b8', '共谋': '#a47ac8',
    '债': '#c8a25a', '谎言': '#8a8078', '守护': '#7aa878', '调查': '#68b0b8'
  };
  const GROUP_COLORS = {
    '手稿': '#c8a25a', '现实': '#7fa7b8', '旧档': '#b8945a',
    '书中书': '#a47ac8', '后日谈': '#8a9a78', '第七个读者': '#c86a5a'
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function mount(canvas, opts) {
    if (!canvas) return { destroy: function () { } };
    const ctx = canvas.getContext('2d');
    if (!ctx) return { destroy: function () { }, reset: function () { }, focus: function () { } };

    const nodes = (opts.nodes || []).map(function (n, i) {
      return Object.assign({}, n, { x: 0, y: 0, vx: 0, vy: 0, _i: i });
    });
    const edges = (opts.edges || []).filter(function (e) {
      return nodes.some(function (n) { return n.id === e.a; }) && nodes.some(function (n) { return n.id === e.b; });
    });
    const byId = {};
    nodes.forEach(function (n) { byId[n.id] = n; });
    const onSelect = typeof opts.onSelect === 'function' ? opts.onSelect : function () { };
    const reduce = !!opts.reduceMotion;

    const st = { w: 0, h: 0, dpr: 1, scale: 1, ox: 0, oy: 0, panX: 0, panY: 0, hover: null, selected: null, drag: null, alive: true, raf: 0 };

    function resize() {
      const host = canvas.parentElement || canvas;
      const r = host.getBoundingClientRect ? host.getBoundingClientRect() : { width: 900, height: 520 };
      st.w = Math.max(300, r.width || 900);
      st.h = Math.max(260, r.height || 520);
      st.dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(st.w * st.dpr);
      canvas.height = Math.round(st.h * st.dpr);
      canvas.style.width = st.w + 'px';
      canvas.style.height = st.h + 'px';
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      seed();
      fit();
      draw();
    }

    function seed() {
      const n = Math.max(1, nodes.length);
      nodes.forEach(function (nd, i) {
        const a = i / n * Math.PI * 2;
        const rad = Math.min(st.w, st.h) * (.18 + Math.random() * .18);
        nd.x = st.w / 2 + Math.cos(a) * rad;
        nd.y = st.h / 2 + Math.sin(a) * rad;
        nd.vx = 0; nd.vy = 0;
      });
    }

    function step() {
      const cx = st.w / 2, cy = st.h / 2;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          let dx = a.x - b.x, dy = a.y - b.y;
          let d2 = dx * dx + dy * dy;
          if (d2 < 1) { d2 = 1; dx = Math.random() - .5; dy = Math.random() - .5; }
          const d = Math.sqrt(d2);
          const force = 5200 / d2;
          const fx = dx / d * force, fy = dy / d * force;
          a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
        }
      }
      edges.forEach(function (e) {
        const a = byId[e.a], b = byId[e.b];
        if (!a || !b) return;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const target = 120;
        const f = (d - target) * .0042;
        const fx = dx / d * f, fy = dy / d * f;
        a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
      });
      nodes.forEach(function (n) {
        n.vx += (cx - n.x) * .0008;
        n.vy += (cy - n.y) * .0008;
        n.vx *= .88; n.vy *= .88;
        if (n !== st.drag) {
          n.x += clamp(n.vx, -8, 8);
          n.y += clamp(n.vy, -8, 8);
        }
      });
    }

    function fit() {
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      nodes.forEach(function (n) {
        minX = Math.min(minX, n.x); maxX = Math.max(maxX, n.x);
        minY = Math.min(minY, n.y); maxY = Math.max(maxY, n.y);
      });
      if (minX > maxX) return;
      const pad = 70;
      const sx = (st.w - pad * 2) / Math.max(1, maxX - minX);
      const sy = (st.h - pad * 2) / Math.max(1, maxY - minY);
      st.scale = clamp(Math.min(sx, sy), .35, 2.2);
      st.ox = st.w / 2 - (minX + maxX) / 2 * st.scale;
      st.oy = st.h / 2 - (minY + maxY) / 2 * st.scale;
      st.panX = 0; st.panY = 0;
    }

    function screen(n) { return { x: st.ox + st.panX + n.x * st.scale, y: st.oy + st.panY + n.y * st.scale }; }
    function radius(n) { return 15 + Math.min(8, (n.role || '').length * .3); }

    function edgeColor(t) { return COLORS[t] || 'rgba(180,160,130,.4)'; }

    function draw() {
      if (!st.alive) return;
      ctx.clearRect(0, 0, st.w, st.h);
      const bg = ctx.createLinearGradient(0, 0, 0, st.h);
      bg.addColorStop(0, '#0d0b08'); bg.addColorStop(1, '#060504');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, st.w, st.h);

      ctx.strokeStyle = 'rgba(180,150,100,.05)'; ctx.lineWidth = 1;
      for (let x = 0; x < st.w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, st.h); ctx.stroke(); }
      for (let y = 0; y < st.h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(st.w, y); ctx.stroke(); }

      const selected = st.selected, hover = st.hover;

      edges.forEach(function (e) {
        const a = byId[e.a], b = byId[e.b];
        if (!a || !b) return;
        const pa = screen(a), pb = screen(b);
        const active = selected && (e.a === selected || e.b === selected);
        const dim = selected && !active;
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = edgeColor(e.type);
        ctx.globalAlpha = dim ? .12 : (active ? .9 : .42);
        ctx.lineWidth = active ? 2 : 1.1;
        ctx.setLineDash(e.type === '谎言' ? [4, 4] : []);
        ctx.stroke();
        ctx.setLineDash([]);
        if (active && e.label) {
          const mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2;
          ctx.font = '10px Georgia, serif'; ctx.fillStyle = 'rgba(225,205,175,.8)';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(e.label, mx, my - 7);
        }
        ctx.globalAlpha = 1;
      });

      nodes.forEach(function (n) {
        const p = screen(n), r = radius(n) * st.scale;
        const active = selected === n.id || hover === n.id;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = active ? 'rgba(60,46,28,.98)' : 'rgba(26,20,14,.96)';
        ctx.fill();
        ctx.strokeStyle = GROUP_COLORS[n.g] || 'rgba(200,170,110,.6)';
        ctx.lineWidth = active ? 2.4 : 1.2;
        ctx.stroke();
        if (active) {
          ctx.beginPath(); ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(220,190,130,.25)'; ctx.lineWidth = 1; ctx.stroke();
        }
        const initial = n.n ? n.n.slice(0, 1) : '?';
        ctx.fillStyle = '#e7d3ae'; ctx.font = '900 ' + Math.max(10, 12 * st.scale) + 'px Georgia, serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(initial, p.x, p.y + 1);
        ctx.font = '10px Georgia, "Songti SC", serif'; ctx.fillStyle = 'rgba(220,200,170,.72)';
        ctx.fillText(n.n, p.x, p.y + r + 12);
      });

      if (!nodes.length) {
        ctx.fillStyle = 'rgba(210,190,160,.4)'; ctx.font = '12px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText('还没有可显示的人物关系。', st.w / 2, st.h / 2);
      }
    }

    function loop() {
      if (!st.alive) return;
      if (!canvas.isConnected) { st.alive = false; return; }
      step(); draw();
      st.raf = requestAnimationFrame(loop);
    }

    function local(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function hit(mx, my) {
      for (let i = nodes.length - 1; i >= 0; i--) {
        const p = screen(nodes[i]), r = radius(nodes[i]) * st.scale;
        if (Math.hypot(mx - p.x, my - p.y) <= r + 4) return nodes[i].id;
      }
      return null;
    }

    let down = null, moved = false;
    function onDown(e) {
      const p = local(e); canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      const id = hit(p.x, p.y);
      down = { x: p.x, y: p.y, panX: st.panX, panY: st.panY, node: id };
      if (id) st.drag = byId[id];
      moved = false;
    }
    function onMove(e) {
      const p = local(e);
      if (down) {
        const dx = p.x - down.x, dy = p.y - down.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
        if (down.node && st.drag) {
          st.drag.x += dx / st.scale; st.drag.y += dy / st.scale;
          down.x = p.x; down.y = p.y;
        } else {
          st.panX = down.panX + dx; st.panY = down.panY + dy;
        }
        draw();
        return;
      }
      st.hover = hit(p.x, p.y);
      canvas.style.cursor = st.hover ? 'pointer' : 'grab';
      draw();
    }
    function onUp(e) {
      const p = local(e);
      if (down && !moved) {
        const id = hit(p.x, p.y);
        if (id) { st.selected = id; onSelect(id); draw(); }
      }
      down = null; st.drag = null; moved = false; canvas.style.cursor = 'grab';
    }
    function onWheel(e) {
      e.preventDefault();
      const p = local(e);
      const old = st.scale;
      st.scale = clamp(st.scale * (e.deltaY < 0 ? 1.1 : .9), .3, 2.6);
      const k = st.scale / old;
      st.panX = p.x - (p.x - st.panX) * k;
      st.panY = p.y - (p.y - st.panY) * k;
      draw();
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    let ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(canvas.parentElement || canvas); }
    window.addEventListener('resize', resize);

    resize();
    if (reduce) { for (let i = 0; i < 320; i++) step(); fit(); draw(); }
    else st.raf = requestAnimationFrame(loop);

    return {
      destroy: function () {
        st.alive = false; cancelAnimationFrame(st.raf);
        if (ro) ro.disconnect();
        window.removeEventListener('resize', resize);
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
        canvas.removeEventListener('wheel', onWheel);
      },
      reset: function () { seed(); fit(); draw(); },
      focus: function (id) { st.selected = id; onSelect(id); draw(); }
    };
  }

  window.GRAPH = { mount: mount, colors: COLORS };
})();
