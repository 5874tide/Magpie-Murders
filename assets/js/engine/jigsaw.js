/* ============================================================
   证物拼图 · JIGSAW
   3x3 / 4x4 / 5x5 拼图：点击两块交换位置
   ============================================================ */
'use strict';

(function () {
  function images() {
    if (typeof SLIDESHOW === 'undefined') return [];
    return SLIDESHOW.list().filter(function (x) {
      return x.kind === 'gallery' || x.kind === 'clue' || x.kind === 'town' || x.kind === 'interior';
    });
  }
  function shuffle(a, seed) {
    const arr = a.slice();
    let s = seed || (Date.now() & 0xffff);
    function rnd() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function create(imgIndex, size, seed) {
    const list = images();
    const i = Math.max(0, Math.min(list.length - 1, imgIndex || 0));
    const n = Math.max(2, Math.min(5, size || 3));
    const board = [];
    for (let k = 0; k < n * n; k++) board.push(k);
    let sh = shuffle(board, seed || (Date.now() & 0xffff));
    if (sh.every(function (v, idx) { return v === idx; })) sh = shuffle(sh, (seed || 1) + 7);
    return {
      index: i, img: list[i], size: n, board: sh, moves: 0,
      selected: -1, done: false, startedAt: Date.now(), seed: seed || 1
    };
  }
  function swap(run, a, b) {
    if (!run || run.done) return { ok: false };
    if (a === b) return { ok: false };
    const t = run.board[a]; run.board[a] = run.board[b]; run.board[b] = t;
    run.moves++;
    run.done = run.board.every(function (v, i) { return v === i; });
    return { ok: true, done: run.done };
  }
  function score(run) {
    if (!run) return 0;
    const sec = Math.max(0, Math.floor((Date.now() - run.startedAt) / 1000));
    return Math.max(0, run.size * run.size * 50 - run.moves * 8 - sec * 2);
  }
  function next(run) {
    if (!run) return 0;
    return (run.index + 1) % Math.max(1, images().length);
  }
  window.JIGSAW = { images: images, create: create, swap: swap, score: score, next: next };
})();
