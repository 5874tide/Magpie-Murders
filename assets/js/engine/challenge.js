/* ============================================================
   挑战模式 · CHALLENGE
   每日 / 冲刺 / 单案 / 单线索；计时、计分、本地榜
   ============================================================ */
'use strict';

(function () {
  const KEY = 'mq3_challenge_scores';
  const MODES = {
    daily: { id: 'daily', t: '每日一案', d: '一天一桩，固定种子。', rounds: 3, limit: 90, clues: 'all' },
    sprint: { id: 'sprint', t: '五案冲刺', d: '五分钟，五桩案。', rounds: 5, limit: 240, clues: 'all' },
    single: { id: 'single', t: '单案限时', d: '一桩案，六十秒。', rounds: 1, limit: 60, clues: 'all' },
    oneclue: { id: 'oneclue', t: '一条线索', d: '只给你一条能锁定的线索。', rounds: 3, limit: 90, clues: 'one' }
  };
  function todaySeed() {
    const d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }
  function clueSubset(c, mode) {
    if (mode !== 'oneclue') return c.clues;
    for (let i = 0; i < c.clues.length; i++) {
      const one = [c.clues[i]];
      if (CASEGEN.solve(c, one).unique) return one;
    }
    for (let i = 0; i < c.clues.length; i++) {
      for (let j = i + 1; j < c.clues.length; j++) {
        const two = [c.clues[i], c.clues[j]];
        if (CASEGEN.solve(c, two).unique) return two;
      }
    }
    return c.clues;
  }
  function create(mode, seed) {
    const m = MODES[mode] || MODES.single;
    const base = seed || (m.id === 'daily' ? todaySeed() : Date.now() & 0xffff);
    const cases = [];
    for (let i = 0; i < m.rounds; i++) {
      const c = CASEGEN.generate(base + i * 7919);
      cases.push({ case: c, clues: clueSubset(c, m.clues) });
    }
    return {
      mode: m.id, t: m.t, limit: m.limit, total: cases.length,
      cases: cases, index: 0, score: 0, correct: 0, wrong: 0, startedAt: Date.now(), done: false
    };
  }
  function answer(run, suspect) {
    if (!run || run.done) return { ok: false, done: true };
    const cur = run.cases[run.index];
    if (!cur) return { ok: false, done: true };
    const right = suspect === cur.case.culprit;
    const left = Math.max(0, run.limit - Math.floor((Date.now() - run.startedAt) / 1000));
    if (right) {
      run.correct++;
      run.score += 100 + left * 2 + (cur.clues.length <= 1 ? 120 : 0);
    } else {
      run.wrong++;
      run.score = Math.max(0, run.score - 25);
    }
    run.index++;
    run.done = run.index >= run.cases.length;
    if (run.correct >= 5) MG.unlockAch('challenge5');
    if (run.done) MG.unlockAch('challenge1');
    return { ok: true, right: right, culprit: cur.case.culprit, done: run.done, score: run.score };
  }
  function finish(run) {
    run.done = true;
    const rec = { mode: run.mode, score: run.score, correct: run.correct, total: run.total, at: Date.now() };
    const arr = board();
    arr.push(rec);
    arr.sort(function (a, b) { return b.score - a.score; });
    try { localStorage.setItem(KEY, JSON.stringify(arr.slice(0, 30))); } catch (e) { }
    return rec;
  }
  function board() {
    try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function best(mode) {
    const a = board().filter(function (r) { return !mode || r.mode === mode; });
    return a.length ? a[0] : null;
  }
  function remaining(run) {
    return Math.max(0, run.limit - Math.floor((Date.now() - run.startedAt) / 1000));
  }
  window.CHALLENGE = {
    modes: MODES, create: create, answer: answer, finish: finish,
    board: board, best: best, remaining: remaining, todaySeed: todaySeed
  };
})();
