/* ============================================================
   青梧镇 · 社交与每日委托
   好感 / 每日委托 / 随机事件 / 过夜
   ============================================================ */
'use strict';

(function () {
  function T() {
    const t = MG.state.town;
    if (!t.rapport) t.rapport = {};
    if (!t.commissions) t.commissions = { day: 0, list: [] };
    return t;
  }
  function npcPool() {
    return typeof TOWN_ROUTINES !== 'undefined' ? TOWN_ROUTINES.map(function (n) { return n.n; }) : [];
  }
  function locPool() {
    return TOWN_LOCATIONS.slice(0, 18);
  }
  function seedOf(n) { return Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1; }

  function generate(day) {
    const t = T();
    if (t.commissions.day === day && t.commissions.list.length) return t.commissions.list;
    const locs = locPool(), npcs = npcPool();
    const list = [];
    for (let i = 0; i < 3; i++) {
      const tpl = TOWN_COMMISSION_TEMPLATES[(day * 3 + i) % TOWN_COMMISSION_TEMPLATES.length];
      const loc = locs[(day * 5 + i * 3) % locs.length];
      const npc = npcs[(day * 7 + i * 2) % npcs.length];
      list.push({
        id: 'c' + day + '_' + i, t: tpl.t, type: tpl.type, loc: loc.id, npc: npc,
        d: tpl.d.replace('{loc}', loc.n).replace('{npc}', npc), reward: tpl.reward, done: false
      });
    }
    t.commissions = { day: day, list: list };
    MG.queueSave();
    return list;
  }
  function list() {
    const t = T();
    return generate(t.day) || [];
  }
  function complete(type, data) {
    const ls = list();
    let changed = null;
    ls.forEach(function (c) {
      if (c.done || c.type !== type) return;
      if (type === 'visit' && c.loc === data) { c.done = true; changed = c; }
      if (type === 'talk' && c.npc === data) { c.done = true; changed = c; }
      if (type === 'note' && c.loc === data) { c.done = true; changed = c; }
      if (type === 'shop' && c.loc === data) { c.done = true; changed = c; }
    });
    if (changed) {
      const t = T();
      t.coins = (typeof t.coins === 'number' ? t.coins : 20) + changed.reward;
      MG.queueSave();
    }
    return changed;
  }
  function talk(name) {
    const t = T();
    const n = (typeof TOWN_ROUTINES !== 'undefined' ? TOWN_ROUTINES : []).filter(function (x) { return x.n === name; })[0];
    if (!n) return null;
    t.rapport[name] = (t.rapport[name] || 0) + 1;
    const lv = t.rapport[name];
    const h = T().hour;
    const b = (n.blocks || []).filter(function (x) { return h >= x.from && h < x.to; })[0] || (n.blocks || [])[0];
    const lines = (b && b.lines) || [];
    let line = lines[lv % Math.max(1, lines.length)] || '';
    if (lv >= 5) line = '「你又来了。」' + line;
    const friends = Object.keys(t.rapport).filter(function (k) { return t.rapport[k] >= 5; }).length;
    if (friends >= 3) MG.unlockAch('townfriend');
    complete('talk', name);
    MG.queueSave();
    return { line: line, level: lv };
  }
  function afterTravel(loc) {
    complete('visit', loc);
    complete('note', loc);
    let ev = null;
    const t = T();
    if (typeof TOWN_RANDOM_EVENTS !== 'undefined' && seedOf(t.day * 31 + t.hour) > .72) {
      ev = TOWN_RANDOM_EVENTS[(t.day + t.hour) % TOWN_RANDOM_EVENTS.length];
    }
    return ev;
  }
  function rest() {
    const t = T();
    t.day += 1; t.hour = 7;
    t.weather = 'cloud';
    t.commissions = { day: 0, list: [] };
    MG.queueSave();
    return { day: t.day, hour: t.hour };
  }
  function relations() {
    return typeof TOWN_RELATIONS !== 'undefined' ? TOWN_RELATIONS : [];
  }

  window.TOWNSOCIAL = {
    list: list, complete: complete, talk: talk, afterTravel: afterTravel,
    rest: rest, relations: relations, generate: generate
  };
})();
