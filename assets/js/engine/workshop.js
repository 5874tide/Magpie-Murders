/* ============================================================
   案件工坊 · WORKSHOP
   自定义案件：编辑 / 校验 / 预览 / 存储 / 导入导出
   ============================================================ */
'use strict';

(function () {
  const KEY = 'mq3_workshop_cases';
  const CLUE_TYPES = [
    { id: 'room', t: '直接房间' }, { id: 'time', t: '直接时间' },
    { id: 'notRoom', t: '排除房间' }, { id: 'notTime', t: '排除时间' },
    { id: 'before', t: '时间先后' }, { id: 'fingerprint', t: '凶器指纹' },
    { id: 'roomTime', t: '房间—时间' }
  ];

  function blank() {
    const D = CASE_DATA;
    const suspects = D.suspects.slice(0, 6).map(function (s, i) {
      return { n: s.n, role: s.role, img: s.img, room: i, time: i, claimRoom: i, claimTime: i };
    });
    return {
      id: 'ws_' + Date.now(),
      title: '无名读书会案件',
      victim: { n: D.victims[0].n, role: D.victims[0].role },
      weapon: D.weapons[0],
      motive: D.motives[0],
      crimeRoom: 0, crimeTime: 0, culprit: 0,
      suspects: suspects,
      clues: []
    };
  }

  function fromCase(c) {
    return {
      id: 'ws_' + Date.now(),
      title: (c.victim ? c.victim.n : '') + ' 之死 · 工坊稿',
      victim: { n: c.victim.n, role: c.victim.role },
      weapon: c.weapon, motive: c.motive,
      crimeRoom: c.crimeRoom, crimeTime: c.crimeTime, culprit: c.culprit,
      suspects: c.suspects.map(function (s) {
        return { n: s.n, role: s.role, img: s.img, room: s.room, time: s.time, claimRoom: s.claimRoom, claimTime: s.claimTime };
      }),
      clues: c.clues.map(function (x) { return Object.assign({}, x); })
    };
  }

  function clueText(c, cl) {
    const s = c.suspects[cl.s] || { n: '?' };
    const room = CASE_DATA.rooms[cl.r] || { n: '?' };
    const time = CASE_DATA.times[cl.t] || '?';
    if (cl.text) return cl.text;
    if (cl.type === 'room') return s.n + '在' + room.n + '。';
    if (cl.type === 'time') return s.n + '的时间是' + time + '。';
    if (cl.type === 'notRoom') return s.n + '不在' + room.n + '。';
    if (cl.type === 'notTime') return s.n + '不在' + time + '。';
    if (cl.type === 'before') return (c.suspects[cl.a] || {}).n + '比' + (c.suspects[cl.b] || {}).n + '早。';
    if (cl.type === 'fingerprint') return '凶器上有' + s.n + '的指纹，在' + room.n + '。';
    if (cl.type === 'roomTime') return '在' + room.n + '的人是' + time + '。';
    return '未命名线索';
  }

  function buildCase(c) {
    return {
      id: c.id, seed: 0, custom: true,
      victim: c.victim, suspects: c.suspects.map(function (s, i) {
        return { n: s.n, role: s.role, img: s.img, room: s.room, time: s.time, claimRoom: s.claimRoom, claimTime: s.claimTime, culprit: i === c.culprit };
      }),
      culprit: c.culprit, crimeRoom: c.crimeRoom, crimeTime: c.crimeTime,
      weapon: c.weapon, motive: c.motive,
      rooms: CASE_DATA.rooms, times: CASE_DATA.times, clues: c.clues
    };
  }

  function validate(c) {
    const errs = [];
    if (!c || !c.suspects || c.suspects.length !== 6) errs.push('必须有六名嫌疑人。');
    if (!c.victim || !c.victim.n) errs.push('死者名字不能为空。');
    if (!c.weapon) errs.push('凶器不能为空。');
    if (c.crimeRoom < 0 || c.crimeRoom > 5) errs.push('案发房间无效。');
    if (c.crimeTime < 0 || c.crimeTime > 5) errs.push('案发时间无效。');
    const rooms = {}, times = {};
    (c.suspects || []).forEach(function (s, i) {
      if (!s.n) errs.push('第 ' + (i + 1) + ' 个嫌疑人没有名字。');
      if (rooms[s.room] !== undefined) errs.push('房间被重复分配：' + s.room);
      if (times[s.time] !== undefined) errs.push('时间被重复分配：' + s.time);
      rooms[s.room] = 1; times[s.time] = 1;
      if (s.room === c.crimeRoom && s.time === c.crimeTime && i !== c.culprit) {
        errs.push(s.n + ' 同时满足案发房间/时间，但不是凶手。');
      }
    });
    if (c.suspects && c.suspects[c.culprit] && (c.suspects[c.culprit].room !== c.crimeRoom || c.suspects[c.culprit].time !== c.crimeTime)) {
      errs.push('凶手的房间/时间与案发地点不一致。');
    }
    (c.clues || []).forEach(function (cl, i) {
      if (!CLUE_TYPES.some(function (t) { return t.id === cl.type; })) errs.push('第 ' + (i + 1) + ' 条线索类型无效。');
      if (cl.type === 'before') {
        if (cl.a === cl.b) errs.push('第 ' + (i + 1) + ' 条线索的先后对象相同。');
      } else if (cl.type === 'roomTime') {
        if (cl.r < 0 || cl.r > 5 || cl.t < 0 || cl.t > 5) errs.push('第 ' + (i + 1) + ' 条房间—时间线索越界。');
      } else if (cl.s !== undefined && (cl.s < 0 || cl.s > 5)) {
        errs.push('第 ' + (i + 1) + ' 条线索的嫌疑人越界。');
      }
    });
    if (errs.length) return { ok: false, errors: errs };
    const def = buildCase(c);
    const sol = CASEGEN.solve(def, c.clues);
    if (!sol.unique) return { ok: false, errors: ['线索不能让凶手唯一。当前可能凶手：' + sol.culprits.join(' / ')] };
    return { ok: true, errors: [], case: def, solution: sol };
  }

  function list() {
    try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function save(c) {
    const v = validate(c);
    if (!v.ok) return v;
    const arr = list();
    const i = arr.findIndex(function (x) { return x.id === c.id; });
    const copy = JSON.parse(JSON.stringify(c));
    if (i >= 0) arr[i] = copy; else arr.unshift(copy);
    try { localStorage.setItem(KEY, JSON.stringify(arr.slice(0, 20))); } catch (e) { return { ok: false, errors: ['本地存储不可用。'] }; }
    return { ok: true, errors: [] };
  }
  function remove(id) {
    try { localStorage.setItem(KEY, JSON.stringify(list().filter(function (x) { return x.id !== id; }))); } catch (e) { }
  }
  function exportJSON(c) { return JSON.stringify(c, null, 2); }
  function importJSON(text) {
    try {
      const c = JSON.parse(text);
      if (!c || !c.suspects || c.suspects.length !== 6) return { ok: false, errors: ['不是有效的案件 JSON。'] };
      const v = validate(c);
      return v.ok ? { ok: true, case: c } : { ok: false, errors: v.errors };
    } catch (e) { return { ok: false, errors: ['JSON 解析失败。'] }; }
  }

  window.WORKSHOP = {
    blank: blank, fromCase: fromCase, buildCase: buildCase, validate: validate,
    list: list, save: save, remove: remove,
    exportJSON: exportJSON, importJSON: importJSON,
    clueText: clueText, types: CLUE_TYPES
  };
})();
