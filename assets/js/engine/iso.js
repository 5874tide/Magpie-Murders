/* ============================================================
   等距现场重建器 · ISO
   纯 Canvas 2D，无依赖，file:// 可运行。
   输入房间百分比坐标，输出可平移 / 缩放 / 旋转的 2.5D 平面。
   ============================================================ */
'use strict';

(function () {
  const COS = Math.cos(Math.PI / 6);
  const SIN = 0.5;
  const W = 1000, H = 600;

  const THEMES = {
    book: {
      bg0: '#100c08', bg1: '#080604', grid: 'rgba(180,140,80,.08)',
      floor: '#2a1e14', floor2: '#1b120c', wall: '#4a3422', wallTop: '#7a5736',
      line: '#b08a4a', text: '#e7d3ae', dim: 'rgba(210,185,145,.55)', accent: '#c8a25a',
      glow: 'rgba(200,160,90,.16)'
    },
    real: {
      bg0: '#0a1215', bg1: '#05090b', grid: 'rgba(80,150,165,.08)',
      floor: '#16282d', floor2: '#0d191d', wall: '#24434c', wallTop: '#4f8792',
      line: '#6fa8b2', text: '#d6e4e2', dim: 'rgba(180,215,210,.55)', accent: '#7fc0c8',
      glow: 'rgba(90,160,170,.15)'
    },
    old: {
      bg0: '#14100a', bg1: '#080604', grid: 'rgba(190,150,80,.09)',
      floor: '#302618', floor2: '#1d170e', wall: '#554226', wallTop: '#8a6a3c',
      line: '#b8945a', text: '#e8d6b0', dim: 'rgba(220,195,150,.55)', accent: '#c8a25a',
      glow: 'rgba(200,165,95,.15)'
    },
    nightmare: {
      bg0: '#0a120c', bg1: '#040805', grid: 'rgba(100,160,100,.07)',
      floor: '#1d2a1e', floor2: '#111a12', wall: '#304a34', wallTop: '#5d7a56',
      line: '#7d9a6a', text: '#d8e2c8', dim: 'rgba(190,215,170,.5)', accent: '#9ab07a',
      glow: 'rgba(100,150,90,.13)'
    }
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function rotPoint(x, y, rot) {
    const cx = W / 2, cy = H / 2;
    if (rot === 90) return { x: cx - (y - cy), y: cy + (x - cx) };
    if (rot === 180) return { x: cx - (x - cx), y: cy - (y - cy) };
    if (rot === 270) return { x: cx + (y - cy), y: cy - (x - cx) };
    return { x: x, y: y };
  }

  function pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  function poly(ctx, pts, fill, stroke, lw) {
    if (!pts || !pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }

  function roundRect(ctx, x, y, w, h, r) {
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function mount(canvas, opts) {
    if (!canvas) return { destroy: function () { } };
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      /* jsdom / 无 Canvas 环境：保留 DOM，返回空控制器 */
      return { destroy: function () { }, zoomIn: function () { }, zoomOut: function () { }, reset: function () { }, rotate: function () { }, hit: function () { return null; } };
    }

    const T = THEMES[opts.theme] || THEMES.book;
    const onSelect = typeof opts.onSelect === 'function' ? opts.onSelect : function () { };
    const reduce = !!opts.reduceMotion;

    const rooms = (opts.rooms || []).map(function (r) {
      const x = r.x * 10, y = r.y * 6, w = r.w * 10, h = r.h * 6;
      return {
        id: r.id, name: r.name, person: !!r.person, locked: !!r.locked, done: !!r.done,
        x: x, y: y, w: w, h: h, bh: 34 + Math.min(18, (w + h) / 60)
      };
    });

    const st = {
      w: 0, h: 0, dpr: 1, scale: 1, ox: 0, oy: 0, panX: 0, panY: 0,
      rot: 0, hover: null, selected: null, order: [], dust: [], raf: 0, alive: true
    };

    function project(x, y, z) {
      const p = rotPoint(x, y, st.rot);
      return { x: (p.x - p.y) * COS, y: (p.x + p.y) * SIN - (z || 0) };
    }
    function screenOf(p) {
      return { x: st.ox + st.panX + p.x * st.scale, y: st.oy + st.panY + p.y * st.scale };
    }
    function scr(x, y, z) { return screenOf(project(x, y, z)); }

    function fit() {
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      rooms.forEach(function (r) {
        [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]].forEach(function (p) {
          [0, r.bh].forEach(function (z) {
            const q = project(p[0], p[1], z);
            if (q.x < minX) minX = q.x; if (q.x > maxX) maxX = q.x;
            if (q.y < minY) minY = q.y; if (q.y > maxY) maxY = q.y;
          });
        });
      });
      if (minX > maxX) { minX = -200; maxX = 200; minY = -120; maxY = 120; }
      const pad = 54;
      const sx = (st.w - pad * 2) / Math.max(1, maxX - minX);
      const sy = (st.h - pad * 2) / Math.max(1, maxY - minY);
      st.scale = clamp(Math.min(sx, sy), .2, 2.4);
      st.ox = st.w / 2 - (minX + maxX) / 2 * st.scale;
      st.oy = st.h / 2 - (minY + maxY) / 2 * st.scale;
      st.panX = 0; st.panY = 0;
    }

    function resize() {
      const host = canvas.parentElement || canvas;
      const r = host.getBoundingClientRect ? host.getBoundingClientRect() : { width: 900, height: 520 };
      st.w = Math.max(280, r.width || 900);
      st.h = Math.max(240, r.height || 520);
      st.dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(st.w * st.dpr);
      canvas.height = Math.round(st.h * st.dpr);
      canvas.style.width = st.w + 'px';
      canvas.style.height = st.h + 'px';
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      fit();
      draw();
    }

    function box(x, y, w, h, z0, z1, fill, stroke) {
      const a = scr(x, y, z1), b = scr(x + w, y, z1), c = scr(x + w, y + h, z1), d = scr(x, y + h, z1);
      const a0 = scr(x, y, z0), b0 = scr(x + w, y, z0), c0 = scr(x + w, y + h, z0), d0 = scr(x, y + h, z0);
      poly(ctx, [a0, b0, b, a], fill, stroke, 1);
      poly(ctx, [b0, c0, c, b], fill, stroke, 1);
      poly(ctx, [a, b, c, d], fill, stroke, 1);
    }

    function wallFaces(r) {
      const faces = [
        { n: [0, -1], p: [[r.x, r.y], [r.x + r.w, r.y]] },
        { n: [0, 1], p: [[r.x, r.y + r.h], [r.x + r.w, r.y + r.h]] },
        { n: [-1, 0], p: [[r.x, r.y], [r.x, r.y + r.h]] },
        { n: [1, 0], p: [[r.x + r.w, r.y], [r.x + r.w, r.y + r.h]] }
      ];
      return faces.map(function (f) {
        const n = rotPoint(f.n[0] * 100, f.n[1] * 100, st.rot);
        const ny = (n.x + n.y) * SIN / 100;
        return { back: ny < 0, p: f.p };
      });
    }

    function drawRoom(r) {
      const floor = [scr(r.x, r.y, 0), scr(r.x + r.w, r.y, 0), scr(r.x + r.w, r.y + r.h, 0), scr(r.x, r.y + r.h, 0)];
      r._floor = floor;
      r._walls = [];
      const isHover = st.hover === r.id, isSel = st.selected === r.id;

      poly(ctx, floor.map(function (p) { return { x: p.x + 4, y: p.y + 6 }; }), 'rgba(0,0,0,.35)');
      poly(ctx, floor, r.done ? 'rgba(58,78,46,.42)' : (r.person ? 'rgba(86,46,34,.35)' : T.floor), T.line, .8);

      wallFaces(r).forEach(function (f, idx) {
        if (!f.back) return;
        const a = scr(f.p[0][0], f.p[0][1], 0), b = scr(f.p[1][0], f.p[1][1], 0);
        const at = scr(f.p[0][0], f.p[0][1], r.bh), bt = scr(f.p[1][0], f.p[1][1], r.bh);
        const polyPts = [a, b, bt, at];
        r._walls.push(polyPts);
        poly(ctx, polyPts, idx === 0 ? T.wall : T.floor2, T.line, .9);
        ctx.beginPath(); ctx.moveTo(at.x, at.y); ctx.lineTo(bt.x, bt.y);
        ctx.strokeStyle = T.wallTop; ctx.lineWidth = 1.6; ctx.stroke();
        // 窗
        if (r.w > 80 && idx === 0) {
          const t1 = scr(f.p[0][0] + r.w * .2, f.p[0][1], r.bh * .55);
          const t2 = scr(f.p[0][0] + r.w * .45, f.p[0][1], r.bh * .55);
          const t3 = scr(f.p[0][0] + r.w * .45, f.p[0][1], r.bh * .8);
          const t4 = scr(f.p[0][0] + r.w * .2, f.p[0][1], r.bh * .8);
          poly(ctx, [t1, t2, t3, t4], 'rgba(150,190,190,.18)', 'rgba(180,210,210,.35)', .7);
        }
      });

      // 门洞：前墙中心挖一块暗色
      const door = scr(r.x + r.w * .5, r.y + r.h, 0);
      const doorTop = scr(r.x + r.w * .5, r.y + r.h, r.bh * .55);
      ctx.beginPath(); ctx.moveTo(door.x - 7, door.y); ctx.lineTo(door.x - 7, doorTop.y);
      ctx.lineTo(door.x + 7, doorTop.y); ctx.lineTo(door.x + 7, door.y);
      ctx.strokeStyle = 'rgba(8,6,4,.85)'; ctx.lineWidth = 5; ctx.stroke();

      // 家具
      const fx = r.x + r.w * .14, fy = r.y + r.h * .18;
      const fw = Math.max(24, r.w * .24), fh = Math.max(16, r.h * .22);
      box(fx, fy, fw, fh, 0, 10, 'rgba(190,155,95,.22)', 'rgba(210,175,110,.36)');
      if (r.w > 120 && r.h > 80) {
        box(r.x + r.w * .68, r.y + r.h * .62, r.w * .18, r.h * .2, 0, 16, 'rgba(160,130,85,.2)', 'rgba(200,165,110,.3)');
      }

      // 人物
      if (r.person && !r.locked) {
        const p = scr(r.x + r.w * .62, r.y + r.h * .42, 14);
        ctx.beginPath(); ctx.arc(p.x, p.y - 8, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = r.done ? 'rgba(160,190,150,.8)' : 'rgba(225,90,70,.9)'; ctx.fill();
        ctx.beginPath(); ctx.arc(p.x, p.y - 8, 8, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(225,90,70,.25)'; ctx.lineWidth = 2; ctx.stroke();
      }

      // 标签
      const c = scr(r.x + r.w / 2, r.y + r.h / 2, r.bh + 20);
      ctx.font = '900 11px Georgia, "Songti SC", serif';
      const tw = ctx.measureText(r.name).width + 14;
      roundRect(ctx, c.x - tw / 2, c.y - 12, tw, 18, 2);
      ctx.fillStyle = 'rgba(8,6,4,.72)'; ctx.fill();
      ctx.strokeStyle = isSel ? T.accent : 'rgba(200,170,110,.2)'; ctx.lineWidth = isSel ? 1.3 : .7; ctx.stroke();
      ctx.fillStyle = r.locked ? 'rgba(180,160,130,.45)' : T.text;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText((r.locked ? '⚿ ' : (r.done ? '✓ ' : '')) + r.name, c.x, c.y - 3);

      if (isHover || isSel) {
        poly(ctx, floor, null, isSel ? '#e7c27a' : T.accent, isSel ? 2.4 : 1.8);
        if (isHover) {
          ctx.font = '10px Georgia, serif'; ctx.fillStyle = T.dim; ctx.textAlign = 'center';
          ctx.fillText(r.locked ? '尚未解锁' : (r.done ? '已勘查 · 点击重访' : '点击进入'), c.x, c.y + 15);
        }
      }
    }

    function draw() {
      if (!st.alive) return;
      ctx.clearRect(0, 0, st.w, st.h);
      const bg = ctx.createLinearGradient(0, 0, 0, st.h);
      bg.addColorStop(0, T.bg0); bg.addColorStop(1, T.bg1);
      ctx.fillStyle = bg; ctx.fillRect(0, 0, st.w, st.h);

      // 地面网格
      ctx.lineWidth = .5; ctx.strokeStyle = T.grid;
      for (let g = 0; g <= W; g += 50) {
        let a = scr(g, 0, 0), b = scr(g, H, 0);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (let g = 0; g <= H; g += 50) {
        let a = scr(0, g, 0), b = scr(W, g, 0);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }

      // 光照
      const gx = st.w * .5, gy = st.h * .4;
      const glow = ctx.createRadialGradient(gx, gy, 20, gx, gy, Math.max(st.w, st.h) * .7);
      glow.addColorStop(0, T.glow); glow.addColorStop(.55, 'rgba(0,0,0,0)'); glow.addColorStop(1, 'rgba(0,0,0,.35)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, st.w, st.h);

      // 建筑底板与走廊：让房间连成一栋房子，而不是漂浮的盒子
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      rooms.forEach(function (r) {
        minX = Math.min(minX, r.x); maxX = Math.max(maxX, r.x + r.w);
        minY = Math.min(minY, r.y); maxY = Math.max(maxY, r.y + r.h);
      });
      const bx = minX - 26, by = minY - 26, bw = maxX - minX + 52, bh = maxY - minY + 52;
      const slab = [scr(bx, by, 0), scr(bx + bw, by, 0), scr(bx + bw, by + bh, 0), scr(bx, by + bh, 0)];
      poly(ctx, slab.map(function (p) { return { x: p.x + 6, y: p.y + 10 }; }), 'rgba(0,0,0,.45)');
      poly(ctx, slab, T.floor2, 'rgba(190,158,96,.35)', 1.2);
      poly(ctx, [scr(bx + 7, by + 7, 0), scr(bx + bw - 7, by + 7, 0), scr(bx + bw - 7, by + bh - 7, 0), scr(bx + 7, by + bh - 7, 0)],
        null, 'rgba(190,158,96,.12)', .7);

      // 最小生成树式走廊
      const centers = rooms.map(function (r) { return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; });
      const connected = [0], pending = rooms.map(function (_, i) { return i; }).slice(1);
      const corridor = [];
      while (pending.length) {
        let best = null;
        connected.forEach(function (a) {
          pending.forEach(function (b) {
            const d = Math.hypot(centers[a].x - centers[b].x, centers[a].y - centers[b].y);
            if (!best || d < best.d) best = { a: a, b: b, d: d };
          });
        });
        if (!best) break;
        corridor.push([centers[best.a], centers[best.b]]);
        connected.push(best.b);
        pending.splice(pending.indexOf(best.b), 1);
      }
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      corridor.forEach(function (c) {
        ctx.beginPath();
        const a = scr(c[0].x, c[0].y, 0), b = scr(c[0].x, c[1].y, 0), d = scr(c[1].x, c[1].y, 0);
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y);
        ctx.strokeStyle = 'rgba(42,30,20,.9)'; ctx.lineWidth = 20; ctx.stroke();
        ctx.strokeStyle = 'rgba(190,158,96,.16)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]); ctx.stroke();
        ctx.setLineDash([]);
      });

      // 按屏幕深度从远到近
      const order = rooms.slice().sort(function (a, b) {
        const ca = scr(a.x + a.w / 2, a.y + a.h / 2, 0);
        const cb = scr(b.x + b.w / 2, b.y + b.h / 2, 0);
        return ca.y - cb.y;
      });
      st.order = order;
      order.forEach(drawRoom);

      // 尘埃
      st.dust.forEach(function (d) {
        d.y -= d.v; d.x += Math.sin(d.p) * .08; d.p += .02;
        if (d.y < -5) { d.y = st.h + 5; d.x = Math.random() * st.w; }
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(220,200,160,.18)'; ctx.fill();
      });

      // 边缘压暗
      const vg = ctx.createRadialGradient(st.w / 2, st.h / 2, st.h * .25, st.w / 2, st.h / 2, st.h * .85);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, st.w, st.h);
    }

    function loop() {
      if (!st.alive) return;
      draw();
      st.raf = requestAnimationFrame(loop);
    }

    function hit(mx, my) {
      for (let i = st.order.length - 1; i >= 0; i--) {
        const r = st.order[i];
        if (r._floor && pointInPoly(mx, my, r._floor)) return r.id;
        if (r._walls) {
          for (let j = 0; j < r._walls.length; j++) if (pointInPoly(mx, my, r._walls[j])) return r.id;
        }
      }
      return null;
    }

    function local(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    function zoomAt(mx, my, factor) {
      const old = st.scale;
      st.scale = clamp(st.scale * factor, .25, 3);
      const k = st.scale / old;
      st.panX = mx - (mx - st.panX) * k;
      st.panY = my - (my - st.panY) * k;
      draw();
    }

    const pointers = new Map();
    let drag = null, pinch = null, moved = false;

    function onDown(e) {
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      const p = local(e);
      pointers.set(e.pointerId, p);
      if (pointers.size === 1) {
        drag = { x: p.x, y: p.y, panX: st.panX, panY: st.panY };
        moved = false;
      } else if (pointers.size === 2) {
        const arr = Array.from(pointers.values());
        pinch = { d: Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y), scale: st.scale };
        drag = null;
      }
    }

    function onMove(e) {
      const p = local(e);
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
      if (pinch && pointers.size === 2) {
        const arr = Array.from(pointers.values());
        const d = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
        st.scale = clamp(pinch.scale * (d / Math.max(1, pinch.d)), .25, 3);
        draw();
        return;
      }
      if (drag) {
        const dx = p.x - drag.x, dy = p.y - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
        st.panX = drag.panX + dx; st.panY = drag.panY + dy;
        canvas.style.cursor = 'grabbing';
        draw();
        return;
      }
      const id = hit(p.x, p.y);
      st.hover = id;
      canvas.style.cursor = id ? 'pointer' : 'grab';
      draw();
    }

    function onUp(e) {
      const p = local(e);
      const wasDrag = moved;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (drag && !wasDrag) {
        const id = hit(p.x, p.y);
        if (id) { st.selected = id; onSelect(id); draw(); }
      }
      drag = null; moved = false;
      canvas.style.cursor = 'grab';
    }

    function onWheel(e) {
      e.preventDefault();
      const p = local(e);
      zoomAt(p.x, p.y, e.deltaY < 0 ? 1.12 : .89);
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    let ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(canvas.parentElement || canvas); }
    window.addEventListener('resize', resize);

    st.dust = Array.from({ length: 26 }).map(function () {
      return { x: Math.random() * 900, y: Math.random() * 520, r: Math.random() * 1.3 + .4, v: Math.random() * .12 + .03, p: Math.random() * 6 };
    });

    resize();
    if (!reduce) st.raf = requestAnimationFrame(loop);

    return {
      destroy: function () {
        st.alive = false;
        cancelAnimationFrame(st.raf);
        if (ro) ro.disconnect();
        window.removeEventListener('resize', resize);
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
        canvas.removeEventListener('wheel', onWheel);
      },
      zoomIn: function () { zoomAt(st.w / 2, st.h / 2, 1.2); },
      zoomOut: function () { zoomAt(st.w / 2, st.h / 2, .83); },
      reset: function () { st.rot = 0; fit(); draw(); },
      rotate: function () { st.rot = (st.rot + 90) % 360; fit(); draw(); },
      hit: hit,
      rooms: rooms
    };
  }

  window.ISO = { mount: mount };
})();
