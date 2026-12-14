/* ============================================================
   青梧镇街区 · TOWN
   时间 / 天气 / 日程 / 移动 / 街谈 / 支线
   ============================================================ */
'use strict';

(function () {
  const LOC = TOWN_LOCATIONS;
  const BY = {};
  LOC.forEach(function (l) { BY[l.id] = l; });
  const ADJ = {};
  TOWN_ROADS.forEach(function (r) {
    (ADJ[r[0]] = ADJ[r[0]] || []).push(r[1]);
    (ADJ[r[1]] = ADJ[r[1]] || []).push(r[0]);
  });

  function S() {
    if (!MG.state.town) {
      MG.state.town = { day: 1, hour: 9, weather: 'rain', at: 'publisher', visited: { publisher: 1 }, notes: [], customNotes: {}, cases: {} };
    }
    if (!MG.state.town.customNotes) MG.state.town.customNotes = {};
    if (!MG.state.town.cases) MG.state.town.cases = {};
    return MG.state.town;
  }
  function weatherOf(day, hour) {
    const list = ['rain', 'cloud', 'fog', 'clear'];
    return list[(day * 7 + Math.floor(hour / 4)) % 4];
  }
  function weatherName(w) {
    return { rain: '雨', cloud: '阴', fog: '雾', clear: '晴' }[w] || w;
  }
  function clock() {
    const t = S();
    return { day: t.day, hour: t.hour, label: '第 ' + t.day + ' 天 · ' + (t.hour < 10 ? '0' : '') + t.hour + ':00', weather: t.weather, weatherName: weatherName(t.weather) };
  }
  function advance(h) {
    const t = S();
    t.hour += h || 1;
    while (t.hour >= 24) { t.hour -= 24; t.day++; }
    t.weather = weatherOf(t.day, t.hour);
    MG.queueSave();
    return clock();
  }
  function at() { return S().at; }
  function neighbors(id) { return (ADJ[id] || []).slice(); }
  function canTravel(id) {
    if (!BY[id]) return false;
    const t = S();
    if (id === t.at) return true;
    return (ADJ[t.at] || []).indexOf(id) >= 0 || !!t.visited[id];
  }
  function travel(id) {
    if (!canTravel(id)) return { ok: false, text: '这条路走不过去。' };
    const t = S();
    t.at = id; t.visited[id] = 1;
    advance(1);
    return { ok: true, at: id, clock: clock() };
  }
  function npcsAt(id) {
    const h = S().hour;
    return TOWN_NPCS.filter(function (n) { return n.loc === id && h >= n.from && h < n.to; });
  }
  function noteAt(id) {
    return TOWN_NOTES.filter(function (n) { return n.loc === id; });
  }
  function hasNote(id) {
    const t = S();
    return t.notes.indexOf(id) >= 0 || !!t.customNotes[id];
  }
  function collectNote(n) {
    const t = S();
    if (!n) return false;
    if (t.notes.indexOf(n.id) < 0) t.notes.push(n.id);
    if (!TOWN_NOTES.some(function (x) { return x.id === n.id; })) t.customNotes[n.id] = n;
    MG.unlockAch('town1');
    checkAll();
    MG.queueSave();
    return true;
  }
  function notes() {
    const t = S();
    return TOWN_NOTES.filter(function (n) { return t.notes.indexOf(n.id) >= 0; })
      .concat(Object.keys(t.customNotes).map(function (k) { return t.customNotes[k]; }));
  }
  function stepAt(id) {
    for (let i = 0; i < TOWN_CASES.length; i++) {
      const c = TOWN_CASES[i];
      const idx = S().cases[c.id] || 0;
      if (idx >= c.steps.length) continue;
      if (c.steps[idx].loc === id) return { case: c, step: c.steps[idx], index: idx };
    }
    return null;
  }
  function advanceCase(c) {
    if (!c) return null;
    const t = S();
    const idx = t.cases[c.id] || 0;
    t.cases[c.id] = idx + 1;
    const step = c.steps[idx];
    if (step) collectNote({ id: step.note, t: c.t, d: step.text });
    if (t.cases[c.id] >= c.steps.length) {
      collectNote({ id: 'case_' + c.id, t: c.reward, d: '支线完成：' + c.t });
    }
    checkAll();
    MG.queueSave();
    return { done: t.cases[c.id] >= c.steps.length, next: c.steps[t.cases[c.id]] || null };
  }
  function checkAll() {
    const allNotes = TOWN_NOTES.length + TOWN_CASES.reduce(function (n, c) { return n + c.steps.length + 1; }, 0);
    if (notes().length >= allNotes) MG.unlockAch('townall');
  }
  function caseList() {
    const t = S();
    return TOWN_CASES.map(function (c) {
      const idx = t.cases[c.id] || 0;
      return { id: c.id, t: c.t, done: idx >= c.steps.length, index: idx, total: c.steps.length, next: c.steps[idx] || null };
    });
  }
  function progress() {
    return { notes: notes().length, cases: caseList().filter(function (c) { return c.done; }).length, totalCases: TOWN_CASES.length };
  }
  function locations() { return LOC; }
  function location(id) { return BY[id]; }

  window.TOWN = {
    clock: clock, advance: advance, travel: travel,
    at: at, neighbors: neighbors, canTravel: canTravel,
    npcsAt: npcsAt, noteAt: noteAt, notes: notes, hasNote: hasNote,
    collectNote: collectNote, stepAt: stepAt, advanceCase: advanceCase,
    caseList: caseList, progress: progress,
    locations: locations, location: location,
    init: function () { S(); }
  };
})();
