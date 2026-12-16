/* ============================================================
   画坊 · ARTFORGE
   在浏览器里重画 41 张章节画板
   ============================================================ */
'use strict';

(function () {
  const W = 1600, H = 560;
  const PAL = {
    0: [[10, 5, 5], [52, 16, 14], [170, 45, 32]], 1: [[13, 6, 5], [66, 18, 16], [205, 86, 58]],
    2: [[7, 10, 12], [22, 42, 48], [105, 160, 168]], 3: [[20, 15, 8], [62, 44, 20], [196, 148, 78]],
    4: [[4, 9, 6], [18, 48, 32], [104, 160, 104]], 5: [[9, 7, 5], [48, 28, 16], [192, 138, 66]],
    6: [[20, 17, 11], [80, 58, 28], [186, 148, 84]], 7: [[20, 16, 9], [70, 50, 22], [170, 130, 64]],
    8: [[25, 20, 11], [92, 70, 30], [198, 160, 92]], 9: [[24, 19, 10], [90, 68, 30], [196, 158, 90]],
    10: [[8, 11, 18], [28, 48, 72], [116, 160, 200]]
  };
  function rgb(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }); }
  function rng(seed) { let s = seed || 1; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function gradient(ctx, w, h, top, mid, bottom) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, rgb(top)); g.addColorStop(.55, rgb(mid)); g.addColorStop(1, rgb(bottom));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  function radial(ctx, x, y, r, c, strength) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgb(c, strength)); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
  }
  function moon(ctx, x, y, r, c) {
    radial(ctx, x, y, r * 3.2, c, .28);
    const g = ctx.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r);
    g.addColorStop(0, rgb(mix(c, [255, 240, 200], .5)));
    g.addColorStop(1, rgb(c, .85));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function bird(ctx, x, y, s, c, eye) {
    ctx.save(); ctx.fillStyle = rgb(c);
    ctx.beginPath();
    ctx.moveTo(x - 26 * s, y); ctx.lineTo(x - 6 * s, y - 13 * s); ctx.lineTo(x + 16 * s, y - 8 * s);
    ctx.lineTo(x + 30 * s, y - 2 * s); ctx.lineTo(x + 16 * s, y + 10 * s); ctx.lineTo(x - 8 * s, y + 12 * s);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 14 * s, y - 9 * s); ctx.lineTo(x + 42 * s, y - 4 * s); ctx.lineTo(x + 18 * s, y - 1 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 24 * s, y - 2 * s); ctx.lineTo(x - 54 * s, y - 22 * s); ctx.lineTo(x - 50 * s, y - 6 * s);
    ctx.lineTo(x - 60 * s, y + 4 * s); ctx.lineTo(x - 22 * s, y + 7 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x - 9 * s, y + 15 * s, 4 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgb(eye || [170, 40, 30]);
    ctx.beginPath(); ctx.arc(x + 21 * s, y - 5 * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function branch(ctx, w, h, y, c) {
    ctx.save(); ctx.strokeStyle = rgb(c); ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(5, h * .018);
    ctx.beginPath();
    ctx.moveTo(0, y * h); ctx.lineTo(w * .18, y * h - h * .06); ctx.lineTo(w * .34, y * h - h * .02);
    ctx.lineTo(w * .52, y * h - h * .1); ctx.lineTo(w * .7, y * h - h * .05); ctx.lineTo(w, y * h - h * .12);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.lineWidth = Math.max(2, h * .009);
      const bx = w * (.2 + i * .22), by = y * h - h * (.02 + i * .02);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + w * .05, by - h * .14); ctx.stroke();
    }
    ctx.restore();
  }
  function manor(ctx, x, y, s, c) {
    ctx.save(); ctx.fillStyle = rgb(c);
    ctx.fillRect(x, y, 180 * s, 150 * s);
    ctx.beginPath(); ctx.moveTo(x - 14 * s, y); ctx.lineTo(x + 86 * s, y - 62 * s); ctx.lineTo(x + 194 * s, y); ctx.closePath(); ctx.fill();
    ctx.fillRect(x + 150 * s, y - 42 * s, 32 * s, 42 * s);
    ctx.beginPath(); ctx.moveTo(x + 146 * s, y - 42 * s); ctx.lineTo(x + 168 * s, y - 76 * s); ctx.lineTo(x + 188 * s, y - 42 * s); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      ctx.fillStyle = rgb((i + j) % 3 ? [190, 130, 58] : [28, 20, 16], .8);
      ctx.fillRect(x + (24 + i * 36) * s, y + (26 + j * 46) * s, 16 * s, 24 * s);
    }
    ctx.restore();
  }
  function tree(ctx, x, y, s, c, seed) {
    const r = rng(seed);
    ctx.save(); ctx.strokeStyle = rgb(c); ctx.fillStyle = rgb(c);
    ctx.lineWidth = Math.max(4, 9 * s);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8 * s, y - 150 * s); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = r() * 6.28, bx = x + Math.cos(a) * 44 * s, by = y - 130 * s + Math.sin(a) * 40 * s;
      ctx.lineWidth = Math.max(2, 4 * s);
      ctx.beginPath(); ctx.moveTo(x + 6 * s, y - 90 * s); ctx.lineTo(bx, by); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(bx, by, 34 * s, 24 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function houseRow(ctx, w, h, y, c, seed) {
    const r = rng(seed); ctx.save(); ctx.fillStyle = rgb(c);
    let x = -40;
    while (x < w + 40) {
      const hh = 38 + r() * 62, ww = 60 + r() * 70;
      ctx.fillRect(x, y, ww, hh);
      ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x + ww / 2, y - 34); ctx.lineTo(x + ww + 8, y); ctx.closePath(); ctx.fill();
      if (r() < .35) { ctx.fillStyle = rgb([170, 112, 48], .8); ctx.fillRect(x + 18, y + 21, 12, 17); ctx.fillStyle = rgb(c); }
      x += ww + 6 + r() * 24;
    }
    ctx.restore();
  }
  function bridge(ctx, w, h, y, c) {
    ctx.save(); ctx.fillStyle = rgb(c); ctx.strokeStyle = rgb(c);
    ctx.fillRect(0, y, w, h * .16);
    ctx.lineWidth = 14;
    for (let i = 0; i < 4; i++) {
      const cx = w * (.12 + i * .25);
      ctx.beginPath(); ctx.arc(cx, y, 100, Math.PI, Math.PI * 2); ctx.stroke();
    }
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, y - 18); ctx.lineTo(w, y - 18); ctx.stroke();
    ctx.lineWidth = 4;
    for (let x = 0; x < w; x += 90) { ctx.beginPath(); ctx.moveTo(x, y - 60); ctx.lineTo(x, y - 18); ctx.stroke(); }
    ctx.restore();
  }
  function stairs(ctx, x, y, s, c) {
    ctx.save(); ctx.fillStyle = rgb(c);
    for (let i = 0; i < 13; i++) ctx.fillRect(x - i * 11 * s, y - i * 22 * s, 120 * s, 22 * s);
    ctx.strokeStyle = rgb(c); ctx.lineWidth = Math.max(2, 5 * s);
    ctx.beginPath(); ctx.moveTo(x + 120 * s, y); ctx.lineTo(x + 120 * s, y - 286 * s); ctx.stroke();
    ctx.restore();
  }
  function figures(ctx, x, y, s, n, c) {
    ctx.save(); ctx.fillStyle = rgb(c);
    for (let i = 0; i < n; i++) {
      const fx = x + i * 70 * s;
      ctx.beginPath(); ctx.ellipse(fx, y - 32 * s, 12 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx - 20 * s, y); ctx.lineTo(fx - 12 * s, y - 22 * s); ctx.lineTo(fx + 12 * s, y - 22 * s); ctx.lineTo(fx + 20 * s, y); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function shelves(ctx, w, h, y0, rows, c) {
    const r = rng(40);
    ctx.save();
    for (let k = 0; k < rows; k++) {
      const yy = y0 + k * (h - y0) / rows;
      ctx.fillStyle = rgb(c); ctx.fillRect(0, yy, w, 16);
      let x = 10;
      while (x < w) {
        const ww = 8 + r() * 18, hh = 28 + r() * 62;
        ctx.fillStyle = rgb(mix(c, [110, 76, 40], r() * .45));
        ctx.fillRect(x, yy - hh, ww, hh);
        x += ww + 2 + r() * 6;
      }
    }
    ctx.restore();
  }
  function rain(ctx, w, h, n, seed, alpha) {
    const r = rng(seed); ctx.save(); ctx.strokeStyle = 'rgba(150,180,190,' + (alpha || .14) + ')'; ctx.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      const x = -40 + r() * (w + 80), y = -20 + r() * h, l = 8 + r() * 20;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l * .24, y + l); ctx.stroke();
    }
    ctx.restore();
  }
  function fog(ctx, w, h, seed, strength) {
    const r = rng(seed); ctx.save();
    for (let i = 0; i < 12; i++) {
      const x = (-.1 + r() * 1.2) * w, y = (.35 + r() * .5) * h, rx = (.15 + r() * .3) * w, ry = (.05 + r() * .11) * h;
      const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
      g.addColorStop(0, 'rgba(115,125,125,' + (.12 * (strength || 1)) + ')');
      g.addColorStop(1, 'rgba(115,125,125,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function grain(ctx, w, h, amount) {
    const c = canvas(96, 96), x = c.getContext('2d');
    if (!x) return;
    const id = x.createImageData(96, 96); let s = 7123;
    for (let i = 0; i < id.data.length; i += 4) {
      s = (s * 9301 + 49297) % 233280;
      const v = 100 + Math.floor(s / 233280 * 90);
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    const p = ctx.createPattern(c, 'repeat');
    if (!p) return;
    ctx.save(); ctx.globalAlpha = amount || .04; ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = p; ctx.fillRect(0, 0, w, h); ctx.restore();
  }
  function vignette(ctx, w, h) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .7);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  function kindOf(title) {
    if (/桥|过桥/.test(title)) return 'bridge';
    if (/楼梯|级/.test(title)) return 'stairs';
    if (/蜡/.test(title)) return 'wax';
    if (/镜/.test(title)) return 'mirror';
    if (/书|稿|页|信|记|报|纸/.test(title)) return 'books';
    if (/山庄|听鹊轩|房|巷|号/.test(title)) return 'manor';
    if (/喜鹊|树|花园/.test(title)) return 'tree';
    if (/站|时刻|车/.test(title)) return 'station';
    if (/阅览|读书|读者/.test(title)) return 'library';
    if (/河|水|码头/.test(title)) return 'river';
    if (/夜|黑|梦|醒|声/.test(title)) return 'night';
    return 'default';
  }
  function plate(i, seed) {
    const list = (typeof CHAPTERS !== 'undefined') ? CHAPTERS : [];
    const ch = list[i] || { title: '七声', act: i };
    const p = PAL[ch.act] || PAL[1];
    const c = canvas(W, H), ctx = c.getContext && c.getContext('2d');
    if (!ctx) return c;
    const r = rng((seed || 1) * 7 + i * 13);
    gradient(ctx, W, H, mix(p[0], p[1], .25), p[1], mix(p[1], p[0], .55));
    radial(ctx, W * (.18 + r() * .64), H * (.2 + r() * .2), H * .7, p[2], .3);
    moon(ctx, W * (.7 + r() * .2), H * .22, H * .045, p[2]);
    const kind = kindOf(ch.title || '');
    if (kind === 'bridge') {
      bridge(ctx, W, H, H * .63, [8, 7, 6]);
      ctx.fillStyle = 'rgb(8,10,11)'; ctx.fillRect(0, H * .72, W, H * .28);
      ctx.strokeStyle = 'rgba(70,100,110,.35)'; ctx.lineWidth = 2;
      for (let x = 0; x < W; x += 70) { ctx.beginPath(); ctx.moveTo(x, H * .72); ctx.lineTo(x - 12, H); ctx.stroke(); }
    } else if (kind === 'stairs') {
      stairs(ctx, W * .48, H * .9, .95, [10, 9, 8]);
      ctx.fillStyle = 'rgb(16,12,10)'; ctx.fillRect(W * .38, H * .08, W * .24, H * .82);
      ctx.fillStyle = 'rgba(150,114,70,.35)'; ctx.fillRect(W * .48, H * .18, W * .1, H * .18);
    } else if (kind === 'wax') {
      figures(ctx, W * .18, H * .78, 1.25, 6, [18, 14, 11]);
      figures(ctx, W * .66, H * .78, 1.25, 1, [28, 22, 16]);
      ctx.fillStyle = 'rgb(9,7,6)'; ctx.fillRect(0, H * .8, W, H * .2);
    } else if (kind === 'mirror') {
      ctx.fillStyle = 'rgb(16,22,22)'; ctx.fillRect(W * .38, H * .05, W * .24, H * .87);
      ctx.fillStyle = 'rgba(52,72,70,.55)'; ctx.fillRect(W * .4, H * .08, W * .2, H * .8);
      ctx.fillStyle = 'rgb(6,6,6)'; ctx.beginPath(); ctx.ellipse(W * .5, H * .35, W * .03, H * .07, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(W * .44, H * .9); ctx.lineTo(W * .48, H * .42); ctx.lineTo(W * .52, H * .42); ctx.lineTo(W * .56, H * .9); ctx.closePath(); ctx.fill();
    } else if (kind === 'books') {
      shelves(ctx, W, H, H * .72, 3, [8, 6, 5]);
      ctx.fillStyle = 'rgba(12,9,7,.65)'; ctx.fillRect(W * .36, H * .55, W * .28, H * .2);
      ctx.fillStyle = 'rgba(190,166,128,.35)'; ctx.fillRect(W * .4, H * .6, W * .2, H * .08);
    } else if (kind === 'manor') {
      manor(ctx, W * .55, H * .35, 1.45, [7, 6, 6]);
      tree(ctx, W * .18, H * .85, 1.15, [7, 6, 6], i + 2);
    } else if (kind === 'tree') {
      tree(ctx, W * .36, H * .92, 1.55, [7, 6, 6], i + 3);
      branch(ctx, W, H, .44, [7, 6, 6]);
      for (let k = 0; k < 5; k++) bird(ctx, W * (.2 + k * .15), H * .39 - k * 4, .55, [8, 7, 6]);
    } else if (kind === 'station') {
      ctx.fillStyle = 'rgb(8,7,6)'; ctx.fillRect(0, H * .66, W, H * .34);
      ctx.fillStyle = 'rgb(10,9,8)'; ctx.fillRect(W * .16, H * .18, W * .68, H * .48);
      ctx.fillStyle = 'rgb(24,20,15)';
      for (let k = 0; k < 9; k++) ctx.fillRect(W * (.2 + k * .07), H * .24, W * .03, H * .32);
      ctx.fillStyle = 'rgba(150,110,50,.4)';
      for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.ellipse(W * (.215 + k * .07), H * .34, 12, 18, 0, 0, Math.PI * 2); ctx.fill(); }
    } else if (kind === 'library') {
      shelves(ctx, W, H, H * .65, 4, [8, 6, 5]);
      ctx.fillStyle = 'rgba(190,150,70,.45)';
      for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.ellipse(W * (.11 + k * .11), H * .33, 18, 22, 0, 0, Math.PI * 2); ctx.fill(); }
    } else if (kind === 'river') {
      ctx.fillStyle = 'rgb(8,12,14)'; ctx.fillRect(0, H * .72, W, H * .28);
      ctx.strokeStyle = 'rgba(70,100,110,.3)'; ctx.lineWidth = 2;
      for (let k = 0; k < 14; k++) { const y = H * (.74 + k * .018); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + (r() - .5) * 8); ctx.stroke(); }
      ctx.fillStyle = 'rgb(8,7,6)'; ctx.fillRect(W * .18, H * .5, W * .22, H * .22);
    } else if (kind === 'night') {
      figures(ctx, W * .42, H * .86, 1.3, 1, [7, 6, 6]);
      ctx.fillStyle = 'rgb(6,5,5)'; ctx.fillRect(0, H * .86, W, H * .14);
      ctx.fillStyle = 'rgb(10,8,7)'; ctx.fillRect(W * .38, H * .3, W * .06, H * .45);
    } else {
      houseRow(ctx, W, H, H * .72, [8, 7, 6], i + 4);
      ctx.fillStyle = 'rgb(7,6,5)'; ctx.fillRect(0, H * .82, W, H * .18);
    }
    if ([0, 1, 2, 3, 5, 7].indexOf(ch.act) >= 0 || /雨/.test(ch.title || '')) rain(ctx, W, H, 150, i + 9, .15);
    fog(ctx, W, H, i + 5, .9);
    grain(ctx, W, H, .06);
    vignette(ctx, W, H);
    ctx.fillStyle = 'rgba(210,180,120,.15)'; ctx.fillRect(0, 0, W, 2);
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, H - 2, W, 2);
    return c;
  }
  function town(index, seed) {
    const list = (typeof TOWN_LOCATIONS !== 'undefined') ? TOWN_LOCATIONS : [];
    const loc = list[index] || { id: 'town', n: '青梧镇' };
    const w = 800, h = 440;
    const c = canvas(w, h), ctx = c.getContext && c.getContext('2d');
    if (!ctx) return c;
    let hs = 0; for (let k = 0; k < loc.id.length; k++) hs = (hs * 31 + loc.id.charCodeAt(k)) % 99991;
    const r = rng((seed || 1) * 11 + hs);
    const base = [22 + hs % 20, 18 + (hs >> 3) % 16, 14 + (hs >> 6) % 12];
    const glow = [190 + hs % 30, 130 + (hs >> 4) % 30, 65 + (hs >> 8) % 20];
    gradient(ctx, w, h, [7, 8, 9], base, [6, 7, 8]);
    radial(ctx, w * .65, h * .25, w * .4, glow, .25);
    // ground
    ctx.fillStyle = 'rgba(7,7,8,.9)'; ctx.fillRect(0, h * .72, w, h * .28);
    // building block
    ctx.fillStyle = 'rgb(9,8,8)';
    ctx.fillRect(w * .26, h * .22, w * .44, h * .52);
    ctx.beginPath(); ctx.moveTo(w * .23, h * .22); ctx.lineTo(w * .48, h * .1); ctx.lineTo(w * .73, h * .22); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      ctx.fillStyle = r() < .55 ? 'rgba(190,140,70,.75)' : 'rgba(24,20,16,.8)';
      ctx.fillRect(w * (.33 + i * .1), h * (.32 + j * .17), 20, 28);
    }
    ctx.fillStyle = 'rgb(20,15,11)'; ctx.fillRect(w * .45, h * .56, w * .05, h * .14);
    // tree
    ctx.strokeStyle = 'rgb(7,6,5)'; ctx.fillStyle = 'rgb(7,6,5)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(w * .1, h * .82); ctx.lineTo(w * .11, h * .55); ctx.stroke();
    for (let k = 0; k < 7; k++) {
      const a = k * .9, bx = w * .11 + Math.cos(a) * 55, by = h * .53 + Math.sin(a) * 36;
      ctx.beginPath(); ctx.ellipse(bx, by, 38, 26, 0, 0, Math.PI * 2); ctx.fill();
    }
    // rain
    ctx.strokeStyle = 'rgba(150,180,190,.16)'; ctx.lineWidth = 1;
    for (let k = 0; k < 60; k++) {
      const x = r() * w, y = r() * h;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 18); ctx.stroke();
    }
    vignette(ctx, w, h);
    return c;
  }
  function interior(index, seed) {
    const list = (typeof TOWN_LOCATIONS !== 'undefined') ? TOWN_LOCATIONS : [];
    const loc = list[index] || { id: 'room', n: '房间' };
    const w = 800, h = 440;
    const c = canvas(w, h), ctx = c.getContext && c.getContext('2d');
    if (!ctx) return c;
    let hs = 0; for (let k = 0; k < loc.id.length; k++) hs = (hs * 31 + loc.id.charCodeAt(k)) % 99991;
    const r = rng((seed || 1) * 17 + hs);
    const base = [20 + hs % 16, 15 + (hs >> 3) % 12, 11 + (hs >> 6) % 10];
    const glow = [200 + hs % 30, 140 + (hs >> 4) % 24, 70 + (hs >> 8) % 18];
    gradient(ctx, w, h, [12, 10, 8], base, [8, 7, 6]);
    radial(ctx, w * .20, h * .30, w * .3, glow, .35);
    ctx.fillStyle = 'rgba(10,8,7,.92)'; ctx.fillRect(0, h * .72, w, h * .28);
    // window
    ctx.fillStyle = 'rgba(16,22,24,.85)'; ctx.fillRect(w * .64, h * .18, 160, 140);
    ctx.strokeStyle = 'rgba(170,130,80,.55)'; ctx.lineWidth = 6; ctx.strokeRect(w * .64, h * .18, 160, 140);
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w * .74, h * .18); ctx.lineTo(w * .74, h * .50); ctx.moveTo(w * .64, h * .35); ctx.lineTo(w * .84, h * .35); ctx.stroke();
    for (let k = 0; k < 18; k++) {
      const rx = w * .65 + r() * 140, ry = h * .19 + r() * 120;
      ctx.strokeStyle = 'rgba(150,180,190,.18)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 12); ctx.stroke();
    }
    // lamp
    ctx.fillStyle = 'rgba(230,180,100,.16)';
    ctx.beginPath(); ctx.arc(w * .22, h * .32, 100, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(240,190,110,.75)'; ctx.beginPath(); ctx.arc(w * .22, h * .27, 30, 0, Math.PI * 2); ctx.fill();
    // table
    ctx.fillStyle = 'rgb(34,25,16)'; ctx.fillRect(w * .18, h * .55, w * .4, h * .08);
    ctx.fillRect(w * .2, h * .63, w * .04, h * .24); ctx.fillRect(w * .52, h * .63, w * .04, h * .24);
    // shelves / bed / chairs
    if (index % 3 === 0) {
      ctx.fillStyle = 'rgb(46,32,18)';
      for (let k = 0; k < 3; k++) ctx.fillRect(20, h * (.16 + k * .13), w * .38, 10);
      for (let k = 0; k < 3; k++) for (let j = 0; j < 9; j++) {
        ctx.fillStyle = 'rgb(' + (50 + j * 5) + ',' + (34 + j * 3) + ',22)';
        ctx.fillRect(w * (.03 + j * .04), h * (.16 + k * .13) - 30, w * .022, 30);
      }
    } else if (index % 3 === 1) {
      ctx.fillStyle = 'rgb(44,32,20)'; ctx.fillRect(w * .06, h * .62, w * .12, h * .2);
      ctx.fillStyle = 'rgba(190,170,140,.4)'; ctx.fillRect(w * .07, h * .58, w * .1, h * .06);
    } else {
      for (let k = 0; k < 2; k++) {
        const cx = w * (.66 + k * .13);
        ctx.fillStyle = 'rgb(44,30,18)'; ctx.fillRect(cx, h * .6, 44, h * .04);
        ctx.fillRect(cx, h * .64, 6, h * .18); ctx.fillRect(cx + 38, h * .64, 6, h * .18);
      }
    }
    // dust
    for (let k = 0; k < 24; k++) {
      ctx.fillStyle = 'rgba(240,220,170,.14)';
      ctx.beginPath(); ctx.arc(r() * w, r() * h, 1 + r() * 2, 0, Math.PI * 2); ctx.fill();
    }
    vignette(ctx, w, h);
    return c;
  }
  function clue(index, seed) {
    const list = (typeof CLUES !== 'undefined') ? Object.keys(CLUES) : [];
    const id = list[index] || 'clue';
    const c = canvas(360, 240), ctx = c.getContext && c.getContext('2d');
    if (!ctx) return c;
    const r = rng((seed || 1) * 3 + index * 7);
    ctx.fillStyle = '#1a1410'; ctx.fillRect(0, 0, 360, 240);
    ctx.strokeStyle = 'rgba(190,150,90,.35)'; ctx.lineWidth = 2; ctx.strokeRect(18, 16, 324, 208);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 120, 360, 120);
    // pin
    ctx.fillStyle = 'rgba(180,50,36,.9)'; ctx.beginPath(); ctx.arc(320, 29, 8, 0, Math.PI * 2); ctx.fill();
    // paper lines
    ctx.strokeStyle = 'rgba(220,190,140,.16)'; ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) { const y = 178 + k * 7; ctx.beginPath(); ctx.moveTo(40 + r() * 10, y); ctx.lineTo(320 - r() * 20, y + r() * 4); ctx.stroke(); }
    // motif
    const m = index % 10;
    ctx.strokeStyle = 'rgba(205,165,100,.65)'; ctx.fillStyle = 'rgba(205,165,100,.6)'; ctx.lineWidth = 4;
    if (m === 0) {
      ctx.strokeRect(150, 70, 80, 80); ctx.lineWidth = 2;
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(164, 83 + k * 12); ctx.lineTo(216, 83 + k * 12); ctx.stroke(); }
    } else if (m === 1) {
      ctx.strokeRect(130, 80, 110, 70); ctx.beginPath(); ctx.moveTo(130, 80); ctx.lineTo(185, 120); ctx.lineTo(240, 80); ctx.stroke();
    } else if (m === 2) {
      ctx.strokeRect(130, 72, 110, 86); ctx.fillStyle = 'rgba(70,55,40,.8)'; ctx.fillRect(142, 84, 39, 42); ctx.beginPath(); ctx.arc(210, 110, 24, 0, Math.PI * 2); ctx.fill();
    } else if (m === 3) {
      ctx.beginPath(); ctx.arc(170, 100, 26, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(194, 114); ctx.lineTo(250, 150); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(232, 150); ctx.lineTo(232, 132); ctx.stroke(); ctx.beginPath(); ctx.moveTo(246, 150); ctx.lineTo(246, 142); ctx.stroke();
    } else if (m === 4) {
      ctx.beginPath(); ctx.arc(185, 112, 46, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(185, 112); ctx.lineTo(210, 84); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(185, 112); ctx.lineTo(168, 136); ctx.stroke();
    } else if (m === 5) {
      for (let k = 0; k < 6; k++) ctx.fillRect(128 + k * 20, 130 - k * 14, 22, 22);
    } else if (m === 6) {
      ctx.beginPath(); ctx.moveTo(110, 120); ctx.lineTo(250, 120); ctx.stroke();
      ctx.beginPath(); ctx.arc(180, 120, 56, Math.PI, Math.PI * 2); ctx.stroke();
    } else if (m === 7) {
      ctx.beginPath(); ctx.arc(180, 110, 38, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(208, 138); ctx.lineTo(244, 170); ctx.stroke();
    } else if (m === 8) {
      ctx.fillRect(170, 80, 22, 84); ctx.fillStyle = 'rgba(230,160,70,.9)'; ctx.beginPath(); ctx.ellipse(181, 74, 18, 24, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(180, 114, 46, Math.PI, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(180, 114, 46, 0, Math.PI); ctx.stroke();
      ctx.fillStyle = 'rgba(180,50,36,.9)'; ctx.beginPath(); ctx.ellipse(180, 114, 12, 16, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (id && /^[a-z]/.test(id)) { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(0, 0, 360, 0); }
    return c;
  }
  window.ARTFORGE = {
    plate: plate, clue: clue, town: town, interior: interior, canvas: canvas,
    chapters: function () { return (typeof CHAPTERS !== 'undefined') ? CHAPTERS : []; },
    clues: function () { return (typeof CLUES !== 'undefined') ? Object.keys(CLUES) : []; },
    towns: function () { return (typeof TOWN_LOCATIONS !== 'undefined') ? TOWN_LOCATIONS : []; }
  };
})();
