/* ============================================================
   海报工坊 · POSTER
   把 236 张图排成竖版海报
   ============================================================ */
'use strict';

(function () {
  const LAYOUTS = [
    { id: 'full', name: '满幅' }, { id: 'frame', name: '画框' },
    { id: 'split', name: '分栏' }, { id: 'night', name: '夜版' }
  ];
  const ACCENTS = ['#e0b86c', '#e07157', '#8fb0b6', '#c9d6c2', '#f2e2c6', '#a48a62'];
  function list() {
    if (typeof SLIDESHOW === 'undefined') return [];
    return SLIDESHOW.list().filter(function (x) { return /chapter|clue|gallery|town|interior/.test(x.kind || ''); });
  }
  function create(index) {
    const items = list();
    const i = Math.max(0, Math.min(items.length - 1, index || 0));
    const it = items[i] || { t: '七声', src: 'assets/img/cover.jpg', id: 'cover' };
    return {
      index: i, item: it, layout: 'full', accent: ACCENTS[0], grain: 10,
      title: it.t || '七声', sub: '喜鹊谜案 · 七声秘密', seed: 1, zoom: 1, focus: [.5, .5]
    };
  }
  function set(state, key, value) {
    if (!state) return state;
    if (key === 'index') {
      const items = list();
      state.index = ((value % items.length) + items.length) % items.length;
      state.item = items[state.index]; state.title = state.item.t || '七声'; state.img = null; state.focus = [.5, .5];
    } else state[key] = value;
    return state;
  }
  function next(state) { return set(state, 'index', (state.index || 0) + 1); }
  function prev(state) { return set(state, 'index', (state.index || 0) - 1); }
  function cover(ctx, img, x, y, w, h, zoom, focus) {
    const z = zoom || 1;
    const f = focus || [.5, .5];
    const r = Math.max(w / img.width, h / img.height) * z;
    const sw = img.width * r, sh = img.height * r;
    ctx.drawImage(img, x - (sw - w) * f[0], y - (sh - h) * f[1], sw, sh);
  }
  function wrap(ctx, text, x, y, maxW, lineH, maxLines) {
    const chars = String(text || '').split('');
    let line = '', lines = 0;
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y + lines * lineH);
        line = chars[i]; lines++;
        if (maxLines && lines >= maxLines) { line = ''; break; }
      } else line = test;
    }
    if (line && (!maxLines || lines < maxLines)) ctx.fillText(line, x, y + lines * lineH);
  }
  function seal(ctx, x, y, r, color) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '600 ' + Math.round(r * 1.15) + 'px "Noto Serif SC", serif';
    ctx.fillText('七', x, y + 1);
    ctx.restore();
  }
  function draw(ctx, state, w, h) {
    w = w || 1080; h = h || 1440;
    ctx.save(); ctx.fillStyle = '#080706'; ctx.fillRect(0, 0, w, h);
    const img = state.img;
    const accent = state.accent || ACCENTS[0];
    const title = state.title || '七声';
    const sub = state.sub || '喜鹊谜案 · 七声秘密';
    const layout = state.layout || 'full';
    if (img) {
      if (layout === 'frame') {
        ctx.fillStyle = '#e8dcc3'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#0b0907'; ctx.fillRect(0, 0, w, 90);
        ctx.fillStyle = '#e8dcc3';
        ctx.font = '600 42px "Noto Serif SC", serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(title, 60, 46);
        ctx.fillStyle = '#1b1510';
        ctx.fillRect(94, 190, w - 188, 780);
        cover(ctx, img, 100, 196, w - 200, 768, state.zoom, state.focus);
        ctx.strokeStyle = '#7b6544'; ctx.lineWidth = 2; ctx.strokeRect(94, 190, w - 188, 780);
        ctx.fillStyle = '#2c2118'; ctx.textAlign = 'center';
        ctx.font = '500 52px "Noto Serif SC", serif'; ctx.fillText(title, w / 2, 1100);
        ctx.font = '24px "Noto Serif SC", serif'; ctx.fillStyle = '#6a5439'; ctx.fillText(sub, w / 2, 1170);
        seal(ctx, w - 112, h - 118, 46, '#9b3b2c');
      } else if (layout === 'split') {
        cover(ctx, img, 0, 0, w, h * .62, state.zoom, state.focus);
        ctx.fillStyle = 'rgba(6,5,5,.35)'; ctx.fillRect(0, 0, w, h * .62);
        ctx.fillStyle = '#18120e'; ctx.fillRect(0, h * .62, w, h * .38);
        ctx.fillStyle = accent; ctx.fillRect(0, h * .62, w, 4);
        ctx.fillStyle = '#f4e7cf'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.font = '600 64px "Noto Serif SC", serif';
        wrap(ctx, title, 62, h * .7, w - 124, 78, 2);
        ctx.font = '24px "Noto Serif SC", serif'; ctx.fillStyle = '#b9a78e';
        ctx.fillText(sub, 64, h * .88);
        seal(ctx, w - 118, h - 112, 48, accent);
      } else {
        cover(ctx, img, 0, 0, w, h, state.zoom, state.focus);
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(4,3,3,.12)'); g.addColorStop(.45, 'rgba(4,3,3,.05)');
        g.addColorStop(.7, 'rgba(4,3,3,.66)'); g.addColorStop(1, 'rgba(4,3,3,.96)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        if (layout === 'night') {
          ctx.fillStyle = 'rgba(5,4,4,.36)'; ctx.fillRect(0, 0, w, h);
          ctx.textAlign = 'center'; ctx.fillStyle = '#f7ebd5';
          ctx.font = '600 80px "Noto Serif SC", serif';
          wrap(ctx, title, w / 2, h * .46, w - 160, 96, 2);
          ctx.fillStyle = accent; ctx.fillRect(w / 2 - 90, h * .56, 180, 2);
          ctx.font = '26px "Noto Serif SC", serif'; ctx.fillStyle = '#d8c5a8';
          ctx.fillText(sub, w / 2, h * .6);
          seal(ctx, w / 2, h * .73, 52, accent);
        } else {
          ctx.textAlign = 'left'; ctx.fillStyle = '#f7ebd5';
          ctx.font = '600 76px "Noto Serif SC", serif';
          wrap(ctx, title, 64, h * .78, w - 128, 90, 2);
          ctx.fillStyle = accent; ctx.fillRect(64, h * .9, 130, 3);
          ctx.font = '26px "Noto Serif SC", serif'; ctx.fillStyle = '#d8c5a8';
          ctx.fillText(sub, 64, h * .94);
          seal(ctx, w - 116, h - 110, 48, accent);
        }
      }
    }
    // grain
    if (state.grain) {
      const n = document.createElement('canvas'); n.width = n.height = 90;
      const nx = n.getContext && n.getContext('2d');
      if (nx) {
        const id = nx.createImageData(90, 90); let s = 2711;
        for (let i = 0; i < id.data.length; i += 4) {
          s = (s * 9301 + 49297) % 233280;
          const v = 80 + Math.floor(s / 233280 * 120);
          id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255;
        }
        nx.putImageData(id, 0, 0);
        const pat = ctx.createPattern(n, 'repeat');
        if (pat) { ctx.save(); ctx.globalAlpha = state.grain / 260; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = pat; ctx.fillRect(0, 0, w, h); ctx.restore(); }
      }
    }
    ctx.restore();
    return state;
  }
  function exportPNG(state, w, h) {
    const c = document.createElement('canvas'); c.width = w || 1080; c.height = h || 1440;
    const ctx = c.getContext && c.getContext('2d');
    if (!ctx) return '';
    draw(ctx, state, c.width, c.height);
    return c.toDataURL('image/png');
  }
  window.POSTER = { LAYOUTS: LAYOUTS, ACCENTS: ACCENTS, list: list, create: create, set: set, draw: draw, exportPNG: exportPNG };
})();
