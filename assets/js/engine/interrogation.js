/* ============================================================
   对质审问引擎 · INTERROGATION
   状态机：陈述 / 追问 / 出示证据 / 沉默；压力与镇定两条线。
   ============================================================ */
'use strict';

(function () {
  function findById(list, id) {
    for (let i = 0; i < (list || []).length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function create(def, ctx) {
    ctx = ctx || {};
    const state = {
      pressure: 0, composure: 100, turn: 0,
      revealed: [], exposed: [], asked: [], log: [],
      over: false, won: false, rank: null
    };
    const statements = def.statements || [];
    const contradictions = def.contradictions || [];
    if (statements[0]) state.revealed.push(statements[0].id);

    function reveal(ids) {
      (ids || []).forEach(function (id) {
        if (state.revealed.indexOf(id) < 0) state.revealed.push(id);
      });
    }
    function addLog(who, text) {
      state.log.push({ who: who, text: text, turn: state.turn });
      if (state.log.length > 30) state.log.shift();
    }
    function hasEvidence(id) {
      if (!id) return false;
      if (ctx.hasClue && ctx.hasClue(id)) return true;
      if (ctx.hasItem && ctx.hasItem(id)) return true;
      return false;
    }
    function exposureOf(id) {
      return contradictions.filter(function (c) { return c.statement === id; })[0] || null;
    }
    function end(win) {
      state.over = true; state.won = !!win;
      if (win) {
        const turns = state.turn;
        state.rank = state.composure >= 70 && turns <= 7 ? 'S' : state.composure >= 40 ? 'A' : 'B';
      }
      addLog('system', win ? '对质结束。他开口了。' : '对质中断。他把嘴闭上了。');
    }
    function check() {
      if (state.over) return;
      if (state.exposed.length >= contradictions.length && contradictions.length) { end(true); return; }
      if (state.composure <= 0) { end(false); }
    }

    function ask(qid) {
      if (state.over) return { ok: false, text: '对质已经结束。' };
      const q = findById(def.questions, qid);
      if (!q) return { ok: false, text: '没有这个问题。' };
      if (state.asked.indexOf(qid) >= 0) return { ok: false, text: '这个问题已经问过了。' };
      state.asked.push(qid);
      reveal(q.reveals);
      addLog('you', q.q);
      addLog(def.name, q.a);
      state.turn++;
      check();
      return { ok: true, text: q.a, reveals: q.reveals || [] };
    }

    function press(sid) {
      if (state.over) return { ok: false, text: '对质已经结束。' };
      const s = findById(statements, sid);
      if (!s || state.revealed.indexOf(sid) < 0) return { ok: false, text: '这句话还没听到。' };
      state.turn++;
      state.pressure = Math.min(100, state.pressure + 8);
      state.composure = Math.max(0, state.composure - 6);
      addLog('you', '「' + s.text + '」——你确定？');
      addLog(def.name, s.press || '他避开了你的眼睛。');
      if (s.reveals) reveal(s.reveals);
      check();
      return { ok: true, text: s.press || '', pressure: 8, composure: -6 };
    }

    function present(sid, eid) {
      if (state.over) return { ok: false, text: '对质已经结束。' };
      const s = findById(statements, sid);
      if (!s || state.revealed.indexOf(sid) < 0) return { ok: false, text: '先听到这句话。' };
      if (!hasEvidence(eid)) return { ok: false, text: '你手里没有这件东西。' };
      state.turn++;
      const c = contradictions.filter(function (x) {
        return x.statement === sid && x.evidence === eid && state.exposed.indexOf(x.statement) < 0;
      })[0];
      if (c) {
        state.exposed.push(sid);
        state.pressure = Math.min(100, state.pressure + (c.pressure || 30));
        state.composure = Math.max(0, state.composure - 2);
        addLog('you', '出示：' + eid);
        addLog(def.name, c.text);
        check();
        return { ok: true, text: c.text, pressure: c.pressure || 30, exposed: sid };
      }
      state.pressure = Math.max(0, state.pressure - 6);
      state.composure = Math.max(0, state.composure - 12);
      addLog('you', '出示：' + eid);
      addLog(def.name, '「这和我说的有什么关系？」');
      check();
      return { ok: false, text: '证据对不上。他的镇定回来了。', pressure: -6, composure: -12 };
    }

    function silence() {
      if (state.over) return { ok: false, text: '对质已经结束。' };
      state.turn++;
      state.pressure = Math.max(0, state.pressure - 5);
      state.composure = Math.min(100, state.composure + 8);
      addLog('you', '……');
      addLog(def.name, '他看了你一会儿，手指松了松。');
      check();
      return { ok: true, text: '沉默让房间里的钟声变得很响。' };
    }

    function progress() {
      return {
        exposed: state.exposed.length,
        total: contradictions.length,
        pressure: state.pressure,
        composure: state.composure,
        over: state.over, won: state.won, rank: state.rank
      };
    }

    return {
      def: def, state: state,
      ask: ask, press: press, present: present, silence: silence,
      progress: progress, reveal: reveal, hasEvidence: hasEvidence,
      exposureOf: exposureOf
    };
  }

  window.INTERROGATION = { create: create };
})();
