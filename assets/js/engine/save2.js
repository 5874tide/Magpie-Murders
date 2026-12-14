/* ============================================================
   存档 v2 · SAVE2
   校验和 / 快照 / 迁移 / 损坏修复 / 导出码 / 回放差异
   ============================================================ */
'use strict';

(function () {
  const KEY = 'mq3_save_v2';
  const MAX = 12;
  let mem = null;

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }
  function b64enc(s) {
    try { return btoa(unescape(encodeURIComponent(s))); }
    catch (e) { return ''; }
  }
  function b64dec(s) {
    try { return decodeURIComponent(escape(atob(s))); }
    catch (e) { return ''; }
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  function readAll() {
    if (mem) return mem;
    try {
      const raw = localStorage.getItem(KEY);
      const arr = raw ? JSON.parse(raw) : [];
      mem = Array.isArray(arr) ? arr.filter(valid) : [];
    } catch (e) { mem = []; }
    return mem;
  }
  function writeAll(arr) {
    mem = arr.slice(0, MAX);
    try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { }
  }
  function valid(s) {
    return !!(s && s.v === 2 && s.state && s.hash);
  }
  function make(state, meta, reason) {
    const st = clone(state), mt = clone(meta || {});
    const body = JSON.stringify({ state: st, meta: mt });
    const at = Date.now();
    return {
      v: 2, id: 'v2_' + at + '_' + Math.random().toString(36).slice(2, 6),
      at: at, reason: reason || '手动快照', hash: hash(body), state: st, meta: mt,
      label: (st.chapter !== undefined ? '第 ' + (st.chapter + 1) + ' 节' : '存档') +
        ' · ' + (st.clues || []).length + ' 线索'
    };
  }

  function capture(reason) {
    if (typeof MG === 'undefined') return null;
    const s = make(MG.state, MG.meta, reason);
    const arr = readAll();
    arr.unshift(s);
    writeAll(arr);
    return s;
  }

  function list() {
    return readAll().slice().sort(function (a, b) { return b.at - a.at; });
  }

  function remove(id) {
    writeAll(readAll().filter(function (s) { return s.id !== id; }));
  }

  function restore(id) {
    const s = readAll().filter(function (x) { return x.id === id; })[0];
    if (!s) return false;
    MG.applyState(s.state);
    if (s.meta) MG.replaceMeta(s.meta);
    MG.save(true);
    MG.go(MG.state.screen === 'title' ? 'chapter' : (MG.state.screen || 'chapter'));
    return true;
  }

  function exportCode() {
    const s = make(MG.state, MG.meta, '导出');
    return 'MQV2.' + b64enc(JSON.stringify(s));
  }

  function importCode(code) {
    code = String(code || '').trim();
    if (code.indexOf('MQV2.') !== 0) return { ok: false, error: '不是 MQV2 存档码。' };
    try {
      const obj = JSON.parse(b64dec(code.slice(5)));
      if (!valid(obj)) return { ok: false, error: '存档结构损坏。' };
      const body = JSON.stringify({ state: obj.state, meta: obj.meta || {} });
      if (hash(body) !== obj.hash) return { ok: false, error: '校验和不匹配，存档可能被截断。' };
      MG.applyState(obj.state);
      if (obj.meta) MG.replaceMeta(obj.meta);
      MG.save(true);
      MG.go(MG.state.screen === 'title' ? 'chapter' : (MG.state.screen || 'chapter'));
      return { ok: true };
    } catch (e) { return { ok: false, error: '无法解析存档码。' }; }
  }

  function diff(a, b) {
    a = a || MG.state; b = b || {};
    const out = [];
    if ((a.chapter || 0) !== (b.chapter || 0)) out.push('章节：' + ((a.chapter || 0) + 1) + ' → ' + ((b.chapter || 0) + 1));
    const ac = a.clues || [], bc = b.clues || [];
    const added = bc.filter(function (x) { return ac.indexOf(x) < 0; });
    const lost = ac.filter(function (x) { return bc.indexOf(x) < 0; });
    if (added.length) out.push('新增线索：' + added.length);
    if (lost.length) out.push('缺少线索：' + lost.length);
    const af = a.flags || {}, bf = b.flags || {};
    const fl = Object.keys(bf).filter(function (k) { return !!bf[k] !== !!af[k]; });
    if (fl.length) out.push('标记变化：' + fl.slice(0, 5).join(' / '));
    if ((a.ended || '') !== (b.ended || '')) out.push('结局：' + (a.ended || '未结束') + ' → ' + (b.ended || '未结束'));
    if (!out.length) out.push('两个存档的状态一致。');
    return out;
  }

  function replay() {
    return ((MG.state && MG.state.replay) || []).slice(-120);
  }

  function maybeAuto(key) {
    if (!key) return;
    const last = readAll()[0];
    if (last && last.key === key) return;
    const s = make(MG.state, MG.meta, '自动快照');
    s.key = key;
    const arr = readAll();
    arr.unshift(s);
    writeAll(arr);
  }

  function repair() {
    mem = null;
    const arr = readAll();
    const fixed = arr.filter(valid).filter(function (s) {
      return hash(JSON.stringify({ state: s.state, meta: s.meta || {} })) === s.hash;
    });
    writeAll(fixed);
    return fixed.length;
  }

  function stats() {
    const arr = readAll();
    return { count: arr.length, bytes: JSON.stringify(arr).length };
  }

  window.SAVE2 = {
    capture: capture, list: list, remove: remove, restore: restore,
    exportCode: exportCode, importCode: importCode, diff: diff, replay: replay,
    maybeAuto: maybeAuto, repair: repair, stats: stats,
    hash: hash, valid: valid
  };
})();
