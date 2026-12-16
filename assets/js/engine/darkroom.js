/* ============================================================
   暗房 · DARKROOM
   Canvas 显影：曝光 / 对比 / 饱和 / 色温 / 颗粒 / 暗角 / 漏光
   ============================================================ */
'use strict';

(function () {
  const PRESETS = [
    { id: 'original', name: '原片', v: { exp: 100, con: 100, sat: 100, temp: 0, grain: 0, vig: 0, leak: 0, sepia: 0 } },
    { id: 'noir', name: '黑白', v: { exp: 94, con: 140, sat: 0, temp: -6, grain: 18, vig: 38, leak: 0, sepia: 0 } },
    { id: 'sepia', name: '旧相', v: { exp: 102, con: 118, sat: 85, temp: 18, grain: 24, vig: 30, leak: 8, sepia: 28 } },
    { id: 'blood', name: '血色', v: { exp: 96, con: 130, sat: 118, temp: 32, grain: 10, vig: 44, leak: 16, sepia: 0 } },
    { id: 'cold', name: '冷夜', v: { exp: 96, con: 116, sat: 88, temp: -32, grain: 12, vig: 32, leak: 0, sepia: 0 } },
    { id: 'ghost', name: '幽影', v: { exp: 110, con: 120, sat: 50, temp: -14, grain: 34, vig: 56, leak: 20, sepia: 6 } }
  ];
  let noise = null;

  function list() {
    if (typeof SLIDESHOW === 'undefined') return [];
    return SLIDESHOW.list().filter(function (x) { return x.src; });
  }
  function create(index) {
    const items = list();
    const i = Math.max(0, Math.min(items.length - 1, index || 0));
    return {
      index: i, image: items[i] || null, preset: PRESETS[0], values: Object.assign({}, PRESETS[0].v),
      playing: true, showOrig: false, startedAt: Date.now()
    };
  }
  function setPreset(state, id) {
    const p = PRESETS.find(function (x) { return x.id === id; }) || PRESETS[0];
    state.preset = p;
    state.values = Object.assign({}, p.v);
    return state;
  }
  function setValue(state, key, val) {
    if (!state || !state.values) return;
    state.values[key] = +val;
    return state;
  }
  function next(state) {
    state.index = (state.index + 1) % Math.max(1, list().length);
    state.image = list()[state.index];
    return state;
  }
  function prev(state) {
    const n = Math.max(1, list().length);
    state.index = (state.index - 1 + n) % n;
    state.image = list()[state.index];
    return state;
  }
  function noiseCanvas() {
    if (noise) return noise;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const x = c.getContext && c.getContext('2d');
    if (!x) return null;
    const id = x.createImageData(128, 128);
    let s = 12345;
    for (let i = 0; i < id.data.length; i += 4) {
      s = (s * 9301 + 49297) % 233280;
      const v = Math.floor((s / 233280) * 255);
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
      id.data[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    noise = c;
    return c;
  }
  function draw(ctx, state, w, h, now) {
    const v = state.values;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, w, h);
    if (!state.image || !state.image._img) {
      ctx.fillStyle = '#6f604b';
      ctx.font = '16px serif';
      ctx.fillText('显影中…', w / 2 - 36, h / 2);
      ctx.restore();
      return state;
    }
    const img = state.image._img;
    const r = Math.min(w / img.width, h / img.height);
    const dw = img.width * r, dh = img.height * r;
    const dx = (w - dw) / 2, dy = (h - dh) / 2;
    const filter = 'brightness(' + (v.exp / 100) + ') contrast(' + (v.con / 100) + ') saturate(' + (v.sat / 100) + ') sepia(' + (v.sepia / 100) + ')';
    ctx.filter = state.showOrig ? 'none' : filter;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.filter = 'none';
    if (!state.showOrig) {
      // temperature wash
      if (v.temp) {
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillStyle = v.temp > 0 ? 'rgba(255,140,55,' + (v.temp / 230) + ')' : 'rgba(70,150,255,' + (-v.temp / 230) + ')';
        ctx.fillRect(dx, dy, dw, dh);
        ctx.restore();
      }
      // vignette
      if (v.vig > 0) {
        const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .22, w / 2, h / 2, Math.max(w, h) * .7);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,' + (v.vig / 100) + ')');
        ctx.fillStyle = g; ctx.fillRect(dx, dy, dw, dh);
      }
      // light leak
      if (v.leak > 0) {
        const t = (now || Date.now()) / 1000;
        const g = ctx.createRadialGradient(w * (.15 + Math.sin(t * .12) * .04), h * .18, 0, w * .15, h * .18, w * .55);
        g.addColorStop(0, 'rgba(235,140,65,' + (v.leak / 160) + ')');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(dx, dy, dw, dh);
      }
      // grain
      if (v.grain > 0) {
        const nc = noiseCanvas();
        if (nc) {
          const pat = ctx.createPattern(nc, 'repeat');
          ctx.save();
          ctx.globalAlpha = v.grain / 160;
          ctx.globalCompositeOperation = 'overlay';
          ctx.fillStyle = pat;
          const ox = (now ? Math.floor(now / 40) : 0) % 128;
          ctx.translate(ox, ox % 64);
          ctx.fillRect(dx - ox, dy - (ox % 64), dw + ox, dh + (ox % 64));
          ctx.restore();
        }
      }
    }
    ctx.restore();
    return state;
  }
  function exportPNG(state, w, h) {
    const c = document.createElement('canvas');
    c.width = w || 960; c.height = h || 600;
    const ctx = c.getContext && c.getContext('2d');
    if (!ctx) return '';
    draw(ctx, state, c.width, c.height, Date.now());
    return c.toDataURL('image/png');
  }
  window.DARKROOM = { presets: PRESETS, list: list, create: create, setPreset: setPreset, setValue: setValue, next: next, prev: prev, draw: draw, exportPNG: exportPNG };
})();
