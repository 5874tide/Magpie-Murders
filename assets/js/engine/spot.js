/* ============================================================
   异常侦测 · SPOT
   两张画并排比较，找出被改动的三处
   ============================================================ */
'use strict';

(function () {
  function scenes() { return typeof SPOT_SCENES !== 'undefined' ? SPOT_SCENES : []; }
  function create(index, seed) {
    const list = scenes();
    const i = Math.max(0, Math.min(list.length - 1, index || 0));
    return {
      index: i, scene: list[i], found: [], count: 0, done: false,
      wrong: 0, hints: 0, startedAt: Date.now(), seed: seed || 1
    };
  }
  function check(run, x, y) {
    if (!run || run.done) return { ok: false, done: true };
    const s = run.scene;
    for (let i = 0; i < s.diffs.length; i++) {
      if (run.found.indexOf(i) >= 0) continue;
      const d = s.diffs[i];
      const cx = d.x + d.w / 2, cy = d.y + d.h / 2;
      const rx = Math.max(d.w * .9, .035), ry = Math.max(d.h * .9, .049);
      if (Math.abs(x - cx) <= rx && Math.abs(y - cy) <= ry) {
        run.found.push(i); run.count = run.found.length;
        run.done = run.count >= s.diffs.length;
        return { ok: true, hit: true, index: i, done: run.done };
      }
    }
    run.wrong++;
    return { ok: true, hit: false };
  }
  function hint(run) {
    if (!run || run.done) return null;
    const s = run.scene;
    for (let i = 0; i < s.diffs.length; i++) {
      if (run.found.indexOf(i) < 0) {
        run.hints++;
        return { index: i, x: s.diffs[i].x + s.diffs[i].w / 2, y: s.diffs[i].y + s.diffs[i].h / 2 };
      }
    }
    return null;
  }
  function score(run) {
    if (!run) return 0;
    const sec = Math.max(0, Math.floor((Date.now() - run.startedAt) / 1000));
    return Math.max(0, 300 - run.wrong * 25 - run.hints * 40 - sec * 2);
  }
  function next(run) {
    if (!run) return null;
    return (run.index + 1) % scenes().length;
  }
  window.SPOT = { scenes: scenes, create: create, check: check, hint: hint, score: score, next: next };
})();
