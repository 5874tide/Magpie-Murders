/* ============================================================
   New Game+ / 导演剪辑 · NGPLUS
   ============================================================ */
'use strict';

(function () {
  const CARRIES = [
    { id: 'd_217', t: '217 的结论', d: '把书款、版税和楼梯上的数字连起来。' },
    { id: 'd_silence', t: '沉默的结论', d: '沉默不是干净，是替人擦桌子。' },
    { id: 'd_reader', t: '读者的结论', d: '书会读完，读的人不会。' }
  ];

  function available() {
    return !!(MG && MG.meta && MG.meta.ends && Object.keys(MG.meta.ends).length > 0);
  }

  function carryOptions() {
    return CARRIES.map(function (c) {
      return { id: c.id, t: c.t, d: c.d, owned: !!(MG.meta && MG.meta.ends) && c.id === 'd_reader' ? !!MG.meta.ends.e15 || !!MG.meta.ends.e16 : true };
    });
  }

  function start(opts) {
    if (!available()) return false;
    opts = opts || {};
    MG.startNew();
    const S = MG.state;
    S.ngPlus = 1;
    S.director = !!opts.director;
    S.carry = (opts.carry || []).slice(0, 3);
    S.runLabel = S.director ? '第二遍 · 导演剪辑' : '第二遍';
    S.carry.forEach(function (id) {
      if (typeof CLUES !== 'undefined' && CLUES[id]) MG.addClue(id, true);
    });
    // 继承一点信任，不继承线索答案
    ['白羽', '白莘', '顾昀', '何秀云', '陈念'].forEach(function (n) { S.trust[n] = (S.trust[n] || 0) + 10; });
    MG.unlockAch('ngplus');
    if (S.director) MG.unlockAch('director');
    MG.save(true);
    MG.go('chapter', { chapter: 0 });
    return true;
  }

  function stats() {
    const ends = MG.meta.ends || {};
    const groups = {};
    Object.keys(ends).forEach(function (id) {
      const e = (typeof ENDINGS !== 'undefined' ? ENDINGS[id] : null);
      const g = (e && e.g) || '其他';
      groups[g] = (groups[g] || 0) + 1;
    });
    return {
      runs: MG.meta.runs || 0,
      endings: Object.keys(ends).length,
      total: typeof ENDINGS !== 'undefined' ? Object.keys(ENDINGS).length : 0,
      groups: groups
    };
  }

  function endingGraph() {
    if (typeof ENDINGS === 'undefined') return [];
    const ids = Object.keys(ENDINGS);
    const n = ids.length;
    return ids.map(function (id, i) {
      const e = ENDINGS[id] || {};
      const a = (i / Math.max(1, n)) * Math.PI * 2 - Math.PI / 2;
      return {
        id: id, t: e.t || id, g: (e.kicker || '').split('/')[0].trim() || '其他', unlocked: !!(MG.meta.ends && MG.meta.ends[id]),
        x: 50 + Math.cos(a) * 37, y: 50 + Math.sin(a) * 37
      };
    });
  }

  function directorNote(act) {
    return (typeof DIRECTOR_NOTES !== 'undefined' && DIRECTOR_NOTES[act]) || '';
  }

  function deletedScenes() {
    return typeof DELETED_SCENES !== 'undefined' ? DELETED_SCENES : [];
  }

  window.NGPLUS = {
    available: available, carryOptions: carryOptions, start: start,
    stats: stats, endingGraph: endingGraph, directorNote: directorNote, deletedScenes: deletedScenes
  };
})();
