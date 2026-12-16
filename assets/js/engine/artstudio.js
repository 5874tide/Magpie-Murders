/* ============================================================
   夜绘画室 · ARTSTUDIO
   六套程序化场景，Canvas 实时绘制
   ============================================================ */
'use strict';

(function () {
  const PRESETS = [
    { id: 'manor', name: '雾中庄园', sky: ['#160b0d', '#3b1211', '#7a2a1d'], moon: '#e1a55c', ink: '#070505', ac: '#c2553d' },
    { id: 'bridge', name: '断桥夜水', sky: ['#071014', '#10242b', '#244b52'], moon: '#c9d6c2', ink: '#050809', ac: '#6f9da2' },
    { id: 'library', name: '旧书房', sky: ['#100b07', '#2c1d0e', '#4b3116'], moon: '#e6b25e', ink: '#070503', ac: '#d2a15b' },
    { id: 'window', name: '雨窗', sky: ['#0b1015', '#1b2a33', '#2d424b'], moon: '#d8c49a', ink: '#07090b', ac: '#8fb0b6' },
    { id: 'forest', name: '夜林', sky: ['#060d09', '#102016', '#203a29'], moon: '#c9d2a4', ink: '#040705', ac: '#78a17f' },
    { id: 'sea', name: '黑潮', sky: ['#050a0d', '#0d2027', '#1b3a40'], moon: '#d9d7bf', ink: '#030607', ac: '#7ba4a6' }
  ];

  function rnd(s) { s = (s * 9301 + 49297) % 233280; return s / 233280; }
  function seeded(seed) {
    let s = seed || 1;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function build(state) {
    const r = seeded(state.seed * 7 + state.preset.length);
    const scene = { stars: [], drops: [], buildings: [], birds: [], trees: [], dust: [], waves: [], shelves: [], books: [] };
    for (let i = 0; i < 90; i++) scene.stars.push({ x: r(), y: r() * .55, s: .4 + r() * 1.2, a: .2 + r() * .5 });
    for (let i = 0; i < 140; i++) scene.drops.push({ x: r(), y: r(), l: .02 + r() * .06, v: .25 + r() * .7 });
    for (let i = 0; i < 20; i++) scene.buildings.push({ x: r(), w: .04 + r() * .1, h: .18 + r() * .38, win: r() > .45 });
    for (let i = 0; i < 10; i++) scene.birds.push({ x: r(), y: .1 + r() * .4, s: .5 + r(), v: .025 + r() * .04 });
    for (let i = 0; i < 16; i++) scene.trees.push({ x: r(), h: .3 + r() * .35, w: .05 + r() * .1 });
    for (let i = 0; i < 60; i++) scene.dust.push({ x: r(), y: r(), s: .5 + r() * 1.8, v: .004 + r() * .014 });
    for (let i = 0; i < 26; i++) scene.waves.push({ y: .7 + r() * .26, l: .08 + r() * .25, v: .01 + r() * .03, a: .1 + r() * .25 });
    for (let i = 0; i < 6; i++) scene.shelves.push({ y: .15 + i * .12, h: .09 });
    for (let i = 0; i < 52; i++) scene.books.push({ x: .04 + r() * .36, y: .18 + Math.floor(r() * 5) * .12, w: .012 + r() * .02, h: .05 + r() * .05, c: r() });
    state.scene = scene;
    return state;
  }

  function create(presetId, seed) {
    const preset = PRESETS.find(function (p) { return p.id === presetId; }) || PRESETS[0];
    return build({ preset: preset, seed: seed || (Date.now() & 0xffff), weather: 45, fog: 45, warmth: 0, speed: 50, playing: true, t0: Date.now() });
  }

  function setParam(state, key, value) {
    if (!state) return;
    if (key === 'preset') {
      state.preset = PRESETS.find(function (p) { return p.id === value; }) || PRESETS[0];
      build(state);
    } else if (key === 'seed') {
      state.seed = value || (Date.now() & 0xffff);
      build(state);
    } else {
      state[key] = value;
    }
  }

  function cloud(ctx, w, h, y, alpha, color) {
    ctx.save();
    const g = ctx.createLinearGradient(0, y - h * .12, 0, y + h * .12);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(.5, color + Math.round(alpha * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - h * .12, w, h * .24);
    ctx.restore();
  }

  function rain(ctx, w, h, t, n) {
    ctx.save();
    ctx.strokeStyle = 'rgba(185,205,215,.28)';
    ctx.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      const x = ((i * 137.5 + t * (60 + (i % 7) * 9)) % (w + 80)) - 40;
      const y = ((i * 83.7 + t * (420 + (i % 5) * 40)) % (h + 100)) - 50;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 18 + (i % 4) * 4); ctx.stroke();
    }
    ctx.restore();
  }

  function birds(ctx, w, h, t, list, alpha) {
    ctx.save();
    ctx.fillStyle = 'rgba(4,3,3,' + (alpha || .7) + ')';
    list.forEach(function (b, i) {
      const x = ((b.x + t * b.v * (1 + (i % 3) * .2)) % 1.15) * w - 40;
      const y = (b.y + Math.sin(t * .5 + i) * .015) * h;
      const s = (4 + b.s * 5) * (w / 1280);
      ctx.beginPath();
      ctx.moveTo(x - s * 2, y); ctx.quadraticCurveTo(x - s, y - s * .7, x, y);
      ctx.quadraticCurveTo(x + s, y - s * .7, x + s * 2, y);
      ctx.quadraticCurveTo(x + s, y - s * .15, x, y + s * .3);
      ctx.quadraticCurveTo(x - s, y - s * .15, x - s * 2, y);
      ctx.fill();
    });
    ctx.restore();
  }

  function trees(ctx, w, h, list, color) {
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color;
    list.forEach(function (tr) {
      const x = tr.x * w, y = h * .9;
      ctx.lineWidth = 3 + tr.w * 20;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (tr.x - .5) * w * .04, y - tr.h * h); ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const bx = x + (tr.x - .5) * w * .04 + Math.cos(k * 1.7) * tr.w * w * .4;
        const by = y - tr.h * h * (.55 + k * .1);
        ctx.beginPath(); ctx.moveTo(x + (tr.x - .5) * w * .015, by); ctx.lineTo(bx, by - 18); ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(bx, by - 20, tr.w * w * .35, tr.w * w * .2, 0, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.restore();
  }

  function house(ctx, w, h, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.fillRect(w * .38, h * .36, w * .3, h * .38);
    ctx.beginPath(); ctx.moveTo(w * .35, h * .38); ctx.lineTo(w * .53, h * .24); ctx.lineTo(w * .71, h * .38); ctx.fill();
    ctx.fillRect(w * .65, h * .18, w * .035, h * .2);
    ctx.fillStyle = 'rgba(230,180,90,.5)';
    ctx.fillRect(w * .43, h * .48, w * .035, h * .055);
    ctx.fillRect(w * .56, h * .48, w * .035, h * .055);
    ctx.fillRect(w * .49, h * .59, w * .05, h * .15);
    ctx.restore();
  }

  function frame(ctx, state, w, h, now) {
    const t = ((now || Date.now()) - (state.t0 || Date.now())) / 1000 * (state.speed / 50 || 1);
    const p = state.preset;
    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, p.sky[0]); sky.addColorStop(.55, p.sky[1]); sky.addColorStop(1, p.sky[2]);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

    // moon + halo
    const mx = .72 * w, my = .22 * h;
    const halo = ctx.createRadialGradient(mx, my, 0, mx, my, w * .24);
    halo.addColorStop(0, 'rgba(255,220,155,.36)'); halo.addColorStop(.2, 'rgba(255,190,110,.14)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = p.moon; ctx.beginPath(); ctx.arc(mx, my, w * .035, 0, Math.PI * 2); ctx.fill();

    // stars
    const sc = state.scene;
    sc.stars.forEach(function (st, i) {
      const a = st.a * (.5 + .5 * Math.sin(t * 1.4 + i));
      ctx.fillStyle = 'rgba(240,225,200,' + a.toFixed(3) + ')';
      ctx.fillRect(st.x * w, st.y * h, st.s, st.s);
    });

    if (p.id === 'library') {
      ctx.fillStyle = '#120c07'; ctx.fillRect(0, .1 * h, .46 * w, .8 * h);
      sc.shelves.forEach(function (sh) {
        ctx.strokeStyle = 'rgba(190,140,80,.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(.02 * w, sh.y * h); ctx.lineTo(.44 * w, sh.y * h); ctx.stroke();
      });
      sc.books.forEach(function (b, i) {
        const c = b.c < .3 ? '#5b2d20' : b.c < .6 ? '#6e4a24' : '#3f2c1b';
        ctx.fillStyle = c; ctx.fillRect(b.x * w, b.y * h, b.w * w, b.h * h);
        if (i % 9 === 0) { ctx.fillStyle = 'rgba(230,180,100,.35)'; ctx.fillRect(b.x * w + 2, b.y * h + h * .02, b.w * w - 4, 2); }
      });
      const lamp = ctx.createRadialGradient(.68 * w, .45 * h, 0, .68 * w, .45 * h, .32 * w);
      lamp.addColorStop(0, 'rgba(255,196,105,.35)'); lamp.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lamp; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e6b25e'; ctx.beginPath(); ctx.arc(.68 * w, .42 * h, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2513'; ctx.fillRect(.52 * w, .67 * h, .33 * w, .025 * h);
    } else if (p.id === 'window') {
      ctx.fillStyle = 'rgba(10,14,18,.75)'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#07090b'; ctx.fillRect(0, 0, w * .12, h); ctx.fillRect(w * .88, 0, w * .12, h);
      ctx.strokeStyle = 'rgba(140,120,90,.25)'; ctx.lineWidth = 6;
      ctx.strokeRect(.18 * w, .12 * h, .64 * w, .7 * h);
      ctx.beginPath(); ctx.moveTo(.5 * w, .12 * h); ctx.lineTo(.5 * w, .82 * h);
      ctx.moveTo(.18 * w, .47 * h); ctx.lineTo(.82 * w, .47 * h); ctx.stroke();
      rain(ctx, w, h, t, 90 * state.weather / 100);
    } else if (p.id === 'forest') {
      ctx.fillStyle = p.ink; ctx.fillRect(0, .72 * h, w, .28 * h);
      trees(ctx, w, h, sc.trees, 'rgba(3,6,4,.92)');
      ctx.fillStyle = 'rgba(90,140,90,.35)';
      sc.dust.forEach(function (d, i) {
        const x = ((d.x + t * d.v) % 1) * w, y = (d.y + Math.sin(t * .4 + i) * .02) * h;
        ctx.beginPath(); ctx.arc(x, y, d.s, 0, Math.PI * 2); ctx.fill();
      });
    } else if (p.id === 'sea') {
      const sea = ctx.createLinearGradient(0, .68 * h, 0, h);
      sea.addColorStop(0, '#08171b'); sea.addColorStop(1, '#030607');
      ctx.fillStyle = sea; ctx.fillRect(0, .68 * h, w, .32 * h);
      ctx.fillStyle = 'rgba(225,205,160,.16)';
      for (let i = 0; i < 16; i++) {
        const yy = .71 * h + i * .018 * h;
        const ww = (.12 + i * .012) * w;
        ctx.fillRect(.72 * w - ww / 2, yy, ww, 2);
      }
      ctx.strokeStyle = 'rgba(160,190,190,.22)'; ctx.lineWidth = 1.4;
      for (let i = 0; i < 9; i++) {
        const yy = .74 * h + i * .025 * h;
        const off = Math.sin(t * .5 + i) * .04 * w;
        ctx.beginPath(); ctx.moveTo(.1 * w + off, yy); ctx.lineTo(.7 * w + off, yy); ctx.stroke();
      }
      ctx.fillStyle = '#050707';
      ctx.beginPath(); ctx.moveTo(.48 * w, .78 * h); ctx.lineTo(.56 * w, .78 * h); ctx.lineTo(.53 * w, .84 * h); ctx.lineTo(.45 * w, .84 * h); ctx.fill();
    } else if (p.id === 'bridge') {
      ctx.fillStyle = p.ink; ctx.fillRect(0, .7 * h, w, .3 * h);
      ctx.strokeStyle = 'rgba(4,8,9,.94)'; ctx.lineWidth = 12;
      for (let i = 0; i < 3; i++) {
        const cx = .22 * w + i * .27 * w;
        ctx.beginPath(); ctx.arc(cx, .66 * h, .14 * w, Math.PI, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = p.ink; ctx.fillRect(0, .64 * h, w, .035 * h);
      ctx.fillStyle = 'rgba(225,205,160,.18)';
      for (let i = 0; i < 12; i++) {
        const x = .18 * w + i * .055 * w;
        ctx.fillRect(x + Math.sin(t * .7 + i) * 6, .74 * h, .035 * w, 2);
      }
    } else {
      // manor
      ctx.fillStyle = p.ink; ctx.fillRect(0, .86 * h, w, .14 * h);
      house(ctx, w, h, p.ink);
      ctx.strokeStyle = 'rgba(5,4,4,.9)'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(0, .27 * h); ctx.quadraticCurveTo(.22 * w, .34 * h, .44 * w, .25 * h); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(.2 * w, .31 * h); ctx.lineTo(.22 * w, .2 * h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(.31 * w, .29 * h); ctx.lineTo(.38 * w, .16 * h); ctx.stroke();
      ctx.fillStyle = 'rgba(140,35,26,.12)'; ctx.beginPath(); ctx.arc(.26 * w, .5 * h, .2 * w, 0, Math.PI * 2); ctx.fill();
    }

    // fog bands
    const fogCount = 7;
    for (let i = 0; i < fogCount; i++) {
      const y = .52 * h + i * .065 * h + Math.sin(t * .25 + i) * .02 * h;
      cloud(ctx, w, h, y, .1 * (state.fog / 100), '#dcb482');
    }
    // birds / dust
    if (p.id === 'manor' || p.id === 'bridge' || p.id === 'sea') birds(ctx, w, h, t, sc.birds, .72);
    if (p.id === 'manor') rain(ctx, w, h, t, 55 * state.weather / 100);

    // light leak
    ctx.save();
    const leak = ctx.createRadialGradient(.18 * w + Math.sin(t * .08) * .04 * w, .14 * h, 0, .18 * w, .14 * h, .55 * w);
    leak.addColorStop(0, 'rgba(220,150,80,.12)'); leak.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = leak; ctx.fillRect(0, 0, w, h);
    ctx.restore();

    ctx.restore();
    return state;
  }

  function exportPNG(state, w, h) {
    const c = document.createElement('canvas');
    c.width = w || 1280; c.height = h || 720;
    const ctx = c.getContext && c.getContext('2d');
    if (!ctx) return '';
    frame(ctx, state, c.width, c.height, Date.now());
    return c.toDataURL('image/png');
  }

  window.ARTSTUDIO = { presets: PRESETS, create: create, setParam: setParam, frame: frame, exportPNG: exportPNG };
})();
