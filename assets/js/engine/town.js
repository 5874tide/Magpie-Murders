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
    if (!isOpen(id)) return { ok: false, text: '今天这里关门了。' };
    const t = S();
    t.at = id; t.visited[id] = 1;
    advance(1);
    return { ok: true, at: id, clock: clock() };
  }
  function allCases() {
    return TOWN_CASES.concat(typeof TOWN_CASES_EXTRA !== 'undefined' ? TOWN_CASES_EXTRA : []);
  }
  function eventOf() {
    if (typeof TOWN_EVENTS === 'undefined') return null;
    const t = S();
    for (let i = 0; i < TOWN_EVENTS.length; i++) {
      if (TOWN_EVENTS[i].when(t.day, t.hour, t.weather)) return TOWN_EVENTS[i];
    }
    return null;
  }
  function isOpen(id) {
    const ev = eventOf();
    return !ev || (ev.closed || []).indexOf(id) < 0;
  }
  function npcsAt(id) {
    const h = S().hour;
    if (typeof TOWN_ROUTINES !== 'undefined') {
      const out = [];
      TOWN_ROUTINES.forEach(function (n) {
        const b = (n.blocks || []).filter(function (x) { return x.loc === id && h >= x.from && h < x.to; })[0];
        if (b) out.push({ n: n.n, img: n.img, lines: b.lines || [], from: b.from, to: b.to });
      });
      return out;
    }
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
    const list = allCases();
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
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
    const cases = allCases();
    const allNotes = TOWN_NOTES.length + cases.reduce(function (n, c) { return n + c.steps.length + 1; }, 0);
    if (notes().length >= allNotes) MG.unlockAch('townall');
  }
  function caseList() {
    const t = S();
    return allCases().map(function (c) {
      const idx = t.cases[c.id] || 0;
      return { id: c.id, t: c.t, done: idx >= c.steps.length, index: idx, total: c.steps.length, next: c.steps[idx] || null };
    });
  }
  function progress() {
    const list = caseList();
    return { notes: notes().length, cases: list.filter(function (c) { return c.done; }).length, totalCases: list.length };
  }
  function interiorOf(id) {
    const custom = typeof TOWN_INTERIORS !== 'undefined' ? TOWN_INTERIORS[id] : null;
    if (custom) return custom;
    return {
      rooms: [
        { id: 'r1', n: '前厅', x: 4, y: 20, w: 28, h: 50 },
        { id: 'r2', n: '里间', x: 36, y: 20, w: 28, h: 50 },
        { id: 'r3', n: '后门', x: 68, y: 20, w: 28, h: 50 }
      ],
      hotspots: []
    };
  }
  function interiorHotspots(id) {
    const it = interiorOf(id);
    return (it.hotspots || []).filter(function (h) { return !hasNote(h.note); });
  }
  function examineInterior(h) {
    if (!h) return null;
    if (h.note) collectNote({ id: h.note, t: h.n, d: h.d });
    return h;
  }
  function shopAt(id) {
    return (typeof TOWN_SHOPS !== 'undefined' && TOWN_SHOPS[id]) || [];
  }
  function coins() {
    const t = S();
    if (typeof t.coins !== 'number') t.coins = 20;
    return t.coins;
  }
  function buy(loc, item) {
    const t = S();
    if (typeof t.coins !== 'number') t.coins = 20;
    if (t.coins < item.price) return { ok: false, text: '钱不够。' };
    t.coins -= item.price;
    t.notes.push('shop_' + item.id);
    t.customNotes['shop_' + item.id] = { id: 'shop_' + item.id, t: '买到：' + item.n, d: item.d };
    MG.queueSave();
    return { ok: true, text: '买下了' + item.n + '。' };
  }
  function locations() { return LOC; }
  function location(id) { return BY[id]; }

  window.TOWN = {
    clock: clock, advance: advance, travel: travel,
    at: at, neighbors: neighbors, canTravel: canTravel,
    npcsAt: npcsAt, noteAt: noteAt, notes: notes, hasNote: hasNote,
    collectNote: collectNote, stepAt: stepAt, advanceCase: advanceCase,
    caseList: caseList, progress: progress, allCases: allCases,
    eventOf: eventOf, isOpen: isOpen,
    interiorOf: interiorOf, interiorHotspots: interiorHotspots, examineInterior: examineInterior,
    shopAt: shopAt, coins: coins, buy: buy,
    locations: locations, location: location,
    init: function () { S(); }
  };
})();
