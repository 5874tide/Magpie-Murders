/* ============================================================
   证物记忆 · MEMORY
   图像翻牌匹配：难度 6 / 8 / 10 对
   ============================================================ */
'use strict';

(function () {
  function pool() {
    if (typeof SLIDESHOW === 'undefined') return [];
    return SLIDESHOW.list().filter(function (x) { return x.kind === 'chapter' || x.kind === 'clue' || x.kind === 'town'; });
  }
  function shuffle(a, seed) {
    const arr = a.slice();
    let s = seed || Date.now();
    function rnd() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function create(pairs) {
    pairs = Math.max(3, Math.min(10, pairs || 6));
    const src = shuffle(pool(), Date.now() & 0xffff).slice(0, pairs);
    const deck = [];
    src.forEach(function (it, i) {
      for (let k = 0; k < 2; k++) deck.push({ id: i, img: it.src, t: it.t, matched: false, flipped: false });
    });
    return {
      pairs: pairs, cards: shuffle(deck, (Date.now() & 0xffff) + 7),
      moves: 0, matched: 0, total: pairs, first: -1, second: -1,
      startedAt: Date.now(), done: false, locked: false
    };
  }
  function flip(run, idx) {
    if (!run || run.done || run.locked) return { ok: false };
    const c = run.cards[idx];
    if (!c || c.matched || c.flipped) return { ok: false };
    if (run.first < 0) {
      c.flipped = true; run.first = idx; return { ok: true, kind: 'first', card: c };
    }
    if (idx === run.first) return { ok: false };
    c.flipped = true; run.second = idx; run.moves++;
    const a = run.cards[run.first], b = c;
    const match = a.id === b.id;
    if (match) {
      a.matched = b.matched = true; run.matched++;
      run.done = run.matched >= run.total;
      const res = { ok: true, kind: 'match', a: run.first, b: idx, card: c, done: run.done };
      run.first = run.second = -1;
      return res;
    }
    run.locked = true;
    return { ok: true, kind: 'miss', a: run.first, b: idx, card: c };
  }
  function resolve(run) {
    if (!run) return;
    const a = run.cards[run.first], b = run.cards[run.second];
    if (a) a.flipped = false;
    if (b) b.flipped = false;
    run.first = run.second = -1;
    run.locked = false;
  }
  function score(run) {
    if (!run) return 0;
    const sec = Math.max(0, Math.floor((Date.now() - run.startedAt) / 1000));
    return Math.max(0, run.pairs * 100 - run.moves * 8 - sec * 2);
  }
  function best() {
    try { return +(localStorage.getItem('mq3_memory_best') || 0); } catch (e) { return 0; }
  }
  function saveBest(n) {
    try { if (n > best()) localStorage.setItem('mq3_memory_best', String(n)); } catch (e) { }
  }
  window.MEMORY = {
    create: create, flip: flip, resolve: resolve, score: score,
    best: best, saveBest: saveBest, pool: pool
  };
})();
