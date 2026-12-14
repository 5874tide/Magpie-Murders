/* ============================================================
   读书会案件 · 会话状态
   ============================================================ */
'use strict';

(function () {
  function create(c) {
    const state = {
      accused: null, attempts: 0, solved: false,
      log: [], hints: 0, over: false
    };
    function accuse(id) {
      if (state.over) return { ok: false, text: '这一案已经结束。' };
      state.attempts++;
      state.accused = id;
      if (id === c.culprit) {
        state.solved = true; state.over = true;
        state.log.push({ who: 'you', text: '指认：' + c.suspects[id].n });
        state.log.push({ who: 'system', text: '动机：' + c.motive + '。凶器：' + c.weapon + '。' });
        return { ok: true, text: '就是他。', solved: true };
      }
      state.log.push({ who: 'you', text: '指认：' + c.suspects[id].n });
      state.log.push({ who: 'system', text: '不是他。读书会的人交换了一下眼神。' });
      if (state.attempts >= 3) {
        state.over = true;
        return { ok: false, text: '三次指认都错了。本案封存。', failed: true };
      }
      return { ok: false, text: '不是他。再对一遍时间线。' };
    }
    function hint() {
      state.hints++;
      const c1 = c.clues[Math.min(state.hints - 1, c.clues.length - 1)];
      return { text: c1 ? c1.text : '没有更多提示。', n: state.hints };
    }
    function score() {
      if (!state.solved) return 0;
      return Math.max(30, 100 - (state.attempts - 1) * 25 - state.hints * 10);
    }
    return {
      case: c, state: state, accuse: accuse, hint: hint, score: score
    };
  }
  window.CASEPLAY = { create: create };
})();
