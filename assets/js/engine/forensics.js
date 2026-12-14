/* ============================================================
   法证室 · FORENSIC
   三套 Canvas 小游戏：指纹比对 / 墨迹展开 / 纸张纤维。
   ============================================================ */
'use strict';

(function () {
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------------- 指纹 ---------------- */
  function printSig(seed) {
    const r = rng(seed);
    return {
      seed: seed,
      angle: r() * Math.PI,
      freq: 3.2 + r() * 2.4,
      cx: 50 + r() * 14,
      cy: 58 + r() * 14,
      warp: .25 + r() * .55,
      arch: .4 + r() * .6
    };
  }
  function printDiff(a, b) {
    return Math.abs(a.angle - b.angle) * 18 + Math.abs(a.freq - b.freq) * 20 +
      Math.abs(a.cx - b.cx) * .8 + Math.abs(a.cy - b.cy) * .8 +
      Math.abs(a.warp - b.warp) * 22 + Math.abs(a.arch - b.arch) * 18;
  }
  function drawPrint(cv, sig, variant, tint) {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const w = cv.width = 150, h = cv.height = 180;
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1a1510'); bg.addColorStop(1, '#0a0806');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(sig.angle + (variant || 0) * .02);
    ctx.strokeStyle = tint || 'rgba(210,190,160,.55)';
    ctx.lineWidth = 1;
    for (let r = 8; r < 76; r += 4.2) {
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + .06; a += .12) {
        const wob = Math.sin(a * 3 + r * .2) * sig.warp * 3;
        const x = Math.cos(a) * (r + wob) * .85;
        const y = Math.sin(a) * (r + wob) * 1.12 * sig.arch;
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    const rr = rng(sig.seed + 7);
    for (let i = 0; i < 7; i++) {
      const a = rr() * Math.PI * 2, r = 15 + rr() * 48;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * .8, Math.sin(a) * r, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(220,200,170,.7)'; ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(190,158,96,.22)'; ctx.strokeRect(.5, .5, w - 1, h - 1);
  }
  function fingerprint(targetCv, cvs, onDone) {
    const targetSeed = 4400 + Math.floor(Math.random() * 900);
    const target = printSig(targetSeed);
    drawPrint(targetCv, target, 0, 'rgba(240,220,190,.8)');
    const correct = Math.floor(Math.random() * cvs.length);
    const list = cvs.map(function (cv, i) {
      const s = i === correct ? printSig(targetSeed) : printSig(targetSeed + 100 + i * 37);
      drawPrint(cv, s, i === correct ? .5 : i + 1, i === correct ? 'rgba(220,200,170,.7)' : 'rgba(190,170,150,.45)');
      return s;
    });
    return {
      correct: correct,
      compare: function (i) {
        const diff = printDiff(target, list[i]);
        const score = clamp(100 - diff, 0, 100);
        const ok = i === correct;
        if (onDone) onDone(ok, Math.round(score));
        return { ok: ok, score: Math.round(score) };
      }
    };
  }

  /* ---------------- 墨迹 ---------------- */
  function drawInk(cv, solvent, progress, target, showTarget) {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const w = cv.width = 520, h = cv.height = 300;
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#e6dcc6'); bg.addColorStop(1, '#cfc2a4');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    // 纸纤维
    for (let i = 0; i < 80; i++) {
      const x = Math.sin(i * 12.9) * 260 + 260, y = Math.cos(i * 7.3) * 150 + 150;
      ctx.strokeStyle = 'rgba(120,100,70,.08)'; ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(i) * 24, y + Math.cos(i) * 5); ctx.stroke();
    }
    // 参考色带
    if (showTarget) {
      ctx.fillStyle = 'rgba(40,30,20,.55)'; ctx.font = '10px Georgia, serif'; ctx.fillText('参考展开', 18, 22);
      target.forEach(function (x, i) {
        ctx.beginPath(); ctx.arc(30 + x * 1.1, 40 + i * 9, 5, 0, Math.PI * 2);
        ctx.fillStyle = ['rgba(140,40,40,.7)', 'rgba(60,80,120,.7)', 'rgba(180,150,60,.7)'][i]; ctx.fill();
      });
    }
    // 三个墨点
    const baseX = 90, baseY = 90;
    const cols = ['#7d2a24', '#2f4a6a', '#9a7a32'];
    for (let i = 0; i < 3; i++) {
      const spread = progress * (solvent * .9 + i * 10);
      const x = baseX + i * 32;
      ctx.beginPath(); ctx.arc(x, baseY, 7 + spread * .05, 0, Math.PI * 2);
      ctx.fillStyle = cols[i]; ctx.globalAlpha = .35; ctx.fill(); ctx.globalAlpha = 1;
      for (let k = 1; k <= 3; k++) {
        ctx.beginPath();
        ctx.arc(x, baseY + progress * (20 + k * 12 + solvent * .25), 4 + k * 2, 0, Math.PI * 2);
        ctx.fillStyle = cols[i]; ctx.globalAlpha = .22; ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    // 溶剂前沿
    const fy = 70 + progress * 200;
    ctx.strokeStyle = 'rgba(80,60,40,.3)'; ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(w, fy); ctx.stroke();
    ctx.fillStyle = 'rgba(50,40,30,.55)'; ctx.font = '10px Georgia, serif';
    ctx.fillText('溶剂 ' + Math.round(solvent) + ' · 展开 ' + Math.round(progress * 100) + '%', 18, h - 18);
  }
  function inkGame(cv, slider, onDone) {
    const target = [34, 55, 73];
    let solvent = 50, progress = 0, raf = 0;
    function draw() { drawInk(cv, solvent, progress, target, true); }
    function set(v) { solvent = clamp(+v, 0, 100); draw(); }
    function score() {
      const bands = [28 + solvent * .18, 44 + solvent * .22, 58 + solvent * .3];
      return Math.round(100 - bands.reduce(function (n, x, i) { return n + Math.abs(x - target[i]); }, 0) * .9);
    }
    function run() {
      cancelAnimationFrame(raf);
      progress = 0;
      const tick = function () {
        progress = Math.min(1, progress + .035);
        draw();
        if (progress < 1) raf = requestAnimationFrame(tick);
        else {
          const s = score(), ok = s >= 88;
          if (onDone) onDone(ok, s);
        }
      };
      tick();
    }
    if (slider) slider.oninput = function () { set(slider.value); };
    draw();
    return { set: set, run: run, score: score, target: target, destroy: function () { cancelAnimationFrame(raf); } };
  }

  /* ---------------- 纸张纤维 ---------------- */
  function fiberGame(cv, onDone) {
    if (!cv) return { destroy: function () { } };
    const ctx = cv.getContext('2d');
    if (!ctx) return { destroy: function () { } };
    const w = cv.width = 520, h = cv.height = 320;
    const target = { x: 180 + Math.random() * 160, y: 110 + Math.random() * 100 };
    let lens = { x: w / 2, y: h / 2 }, found = false;
    function draw() {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#e2d6bd'); bg.addColorStop(1, '#c9b996');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        const x = Math.sin(i * 8.7) * 260 + w / 2, y = Math.cos(i * 5.1) * 150 + h / 2;
        ctx.strokeStyle = 'rgba(110,90,60,.13)'; ctx.lineWidth = .8;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.lineTo(x + Math.sin(i * 1.7) * 26, y + Math.cos(i * 2.3) * 6); ctx.stroke();
      }
      // 水印只在放大镜下显形
      ctx.save();
      ctx.beginPath(); ctx.arc(lens.x, lens.y, 62, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = 'rgba(160,130,80,.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(target.x, target.y, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '28px Georgia, serif'; ctx.fillStyle = 'rgba(140,110,60,.6)';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('鹊', target.x, target.y + 2);
      ctx.restore();
      // 镜圈
      ctx.beginPath(); ctx.arc(lens.x, lens.y, 62, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(60,45,30,.55)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(lens.x, lens.y, 68, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,240,210,.25)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = 'rgba(50,40,30,.5)'; ctx.font = '10px Georgia, serif'; ctx.textAlign = 'left';
      ctx.fillText(found ? '水印已找到' : '移动放大镜，寻找纸里的暗记，然后点击', 14, h - 14);
    }
    function move(e) {
      const r = cv.getBoundingClientRect();
      lens.x = e.clientX - r.left; lens.y = e.clientY - r.top; draw();
    }
    function click() {
      if (found) return;
      const d = Math.hypot(lens.x - target.x, lens.y - target.y);
      if (d < 42) {
        found = true; draw();
        if (onDone) onDone(true, Math.round(100 - d));
      } else if (onDone) onDone(false, Math.round(100 - d));
    }
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerdown', click);
    draw();
    return { destroy: function () { cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerdown', click); }, target: target };
  }

  window.FORENSIC = {
    fingerprint: fingerprint,
    ink: inkGame,
    fiber: fiberGame,
    printSig: printSig,
    drawPrint: drawPrint
  };
})();
