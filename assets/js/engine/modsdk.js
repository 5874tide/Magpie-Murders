/* ============================================================
   MOD SDK · MODSDK
   包格式 / 校验 / 依赖 / 打包 / 安装 / 启停 / 工作坊导出
   ============================================================ */
'use strict';

(function () {
  const KEY = 'mq3_mods';
  const ID_RE = /^[a-z0-9][a-z0-9._-]{2,40}$/;
  const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([a-zA-Z0-9.-]+))?$/;

  function parseVer(v) {
    const m = String(v || '').match(SEMVER_RE);
    if (!m) return null;
    return { major: +m[1], minor: +m[2], patch: +m[3], tag: m[4] || '' };
  }
  function cmp(a, b) {
    for (let i = 0; i < 3; i++) {
      if (a[i] > b[i]) return 1;
      if (a[i] < b[i]) return -1;
    }
    return 0;
  }
  function satisfies(version, range) {
    const v = parseVer(version), r = String(range || '>=' + MOD_GAME_VERSION).trim();
    if (!v) return false;
    const m = r.match(/^(>=|<=|>|<|=)?\s*(\d+)\.(\d+)\.(\d+)$/);
    if (!m) return true;
    const target = [+m[2], +m[3], +m[4]];
    const c = cmp([v.major, v.minor, v.patch], target);
    if (m[1] === '>=') return c >= 0;
    if (m[1] === '>') return c > 0;
    if (m[1] === '<=') return c <= 0;
    if (m[1] === '<') return c < 0;
    return c === 0;
  }
  function checksum(obj) {
    const s = JSON.stringify(obj);
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16).padStart(8, '0');
  }
  function safePath(p) {
    return typeof p === 'string' && p.length < 160 && !/^([a-zA-Z]:|\\\\|\/)/.test(p) && !p.includes('..');
  }

  function validate(pkg, opts) {
    opts = opts || {};
    const errors = [], warnings = [];
    if (!pkg || typeof pkg !== 'object') return { ok: false, errors: ['MOD 包不是对象。'], warnings: [] };
    const m = pkg.manifest || pkg;
    if (m.format !== MOD_FORMAT) errors.push('格式必须是 ' + MOD_FORMAT);
    if (!ID_RE.test(m.id || '')) errors.push('id 必须是小写字母/数字/点/下划线/连字符，3–41 位。');
    if (!m.name || String(m.name).length > 40) errors.push('名称不能为空，且不超过 40 字。');
    if (!parseVer(m.version)) errors.push('version 必须是 x.y.z。');
    if (!parseVer(m.author ? '1.0.0' : '1.0.0')) { /* noop */ }
    if (!m.author) warnings.push('没有作者字段。');
    if (!satisfies(MOD_GAME_VERSION, m.game || '>=' + MOD_GAME_VERSION)) errors.push('游戏版本不满足：' + (m.game || ''));
    if (m.requires && !Array.isArray(m.requires)) errors.push('requires 必须是数组。');
    const content = pkg.content || {};
    if (!content || typeof content !== 'object') errors.push('缺少 content。');
    const clues = content.clues || [], dialogues = content.dialogues || [],
      notes = content.townNotes || [], cases = content.cases || [];
    if (!Array.isArray(clues) || !Array.isArray(dialogues) || !Array.isArray(notes) || !Array.isArray(cases)) {
      errors.push('content 各字段必须是数组。');
    }
    const ids = {};
    function uniq(id) {
      if (!ID_RE.test(id || '')) { errors.push('内容 id 不合法：' + id); return; }
      if (ids[id]) errors.push('重复 id：' + id);
      ids[id] = 1;
    }
    clues.forEach(function (c) { uniq(c.id); if (!c.t || !c.d) errors.push('线索 ' + c.id + ' 缺少标题或描述。'); });
    notes.forEach(function (n) { uniq(n.id); if (!n.loc || !n.t) errors.push('街谈 ' + n.id + ' 缺少地点或标题。'); });
    dialogues.forEach(function (d) {
      if (!d.who) errors.push('对话缺少人物名。');
      if (!Array.isArray(d.topics) || !d.topics.length) errors.push('对话 ' + d.who + ' 没有话题。');
      (d.topics || []).forEach(function (t) { uniq(t.id); });
      if (d.img && !safePath(d.img)) errors.push('对话头像路径不安全：' + d.img);
    });
    cases.forEach(function (c) {
      if (typeof WORKSHOP === 'undefined') { errors.push('缺少工坊模块，无法校验案件。'); return; }
      const v = WORKSHOP.validate(c);
      if (!v.ok) errors.push('案件 ' + (c.title || c.id) + ' 校验失败：' + v.errors[0]);
    });
    (m.requires || []).forEach(function (r) {
      if (!r || !r.id) errors.push('依赖项缺少 id。');
      if (opts.installed && !opts.installed.some(function (x) { return x.manifest && x.manifest.id === r.id; })) {
        errors.push('缺少依赖：' + r.id);
      }
    });
    const order = orderOf(opts.installed || []);
    if (order.cycle && order.cycle.length) errors.push('依赖存在循环：' + order.cycle.join(' → '));
    return { ok: errors.length === 0, errors: errors, warnings: warnings, checksum: checksum(pkg) };
  }

  function b64enc(s) {
    try { return btoa(unescape(encodeURIComponent(s))); } catch (e) { return ''; }
  }
  function b64dec(s) {
    try { return decodeURIComponent(escape(atob(s))); } catch (e) { return ''; }
  }
  function pack(pkg) { return 'MQMOD.' + b64enc(JSON.stringify(pkg)); }
  function unpack(code) {
    if (typeof code !== 'string' || code.indexOf('MQMOD.') !== 0) return { ok: false, errors: ['不是 MQMOD 存档码。'] };
    const txt = b64dec(code.slice(6));
    if (!txt) return { ok: false, errors: ['存档码解码失败。'] };
    try { const pkg = JSON.parse(txt); const v = validate(pkg); return v.ok ? { ok: true, pkg: pkg } : { ok: false, errors: v.errors }; }
    catch (e) { return { ok: false, errors: ['JSON 解析失败。'] }; }
  }

  function list() {
    try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function saveAll(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 30))); } catch (e) { } }
  function install(pkg) {
    const v = validate(pkg, { installed: list() });
    if (!v.ok) return v;
    const arr = list();
    const i = arr.findIndex(function (x) { return x.manifest.id === pkg.manifest.id; });
    const record = { manifest: pkg.manifest, content: pkg.content, enabled: true, installedAt: Date.now(), checksum: v.checksum };
    if (i >= 0) arr[i] = record; else arr.unshift(record);
    saveAll(arr);
    return { ok: true, errors: [], warnings: v.warnings, checksum: v.checksum };
  }
  function remove(id) { saveAll(list().filter(function (x) { return x.manifest.id !== id; })); }
  function toggle(id) {
    const arr = list();
    const it = arr.filter(function (x) { return x.manifest.id === id; })[0];
    if (it) { it.enabled = !it.enabled; saveAll(arr); }
    return it ? it.enabled : false;
  }
  function orderOf(installed) {
    const byId = {};
    installed.forEach(function (x) { byId[x.manifest.id] = x; });
    const out = [], seen = {}, stack = [];
    function visit(id) {
      if (seen[id] === 2) return;
      if (seen[id] === 1) return;
      seen[id] = 1; stack.push(id);
      const it = byId[id];
      if (it) (it.manifest.requires || []).forEach(function (r) { if (byId[r.id]) visit(r.id); });
      stack.pop(); seen[id] = 2; out.push(id);
    }
    Object.keys(byId).forEach(visit);
    return { order: out, cycle: stack.slice() };
  }
  function active() {
    const o = orderOf(list());
    return o.order.map(function (id) { return list().filter(function (x) { return x.manifest.id === id; })[0]; })
      .filter(function (x) { return x && x.enabled; });
  }
  function stats() {
    const a = list();
    return {
      total: a.length, enabled: a.filter(function (x) { return x.enabled; }).length,
      clues: a.reduce(function (n, x) { return n + ((x.content && x.content.clues) || []).length; }, 0),
      cases: a.reduce(function (n, x) { return n + ((x.content && x.content.cases) || []).length; }, 0)
    };
  }
  function example(i) {
    const e = (typeof MOD_EXAMPLES !== 'undefined' ? MOD_EXAMPLES : [])[i || 0];
    return e ? { manifest: JSON.parse(JSON.stringify(e.manifest)), content: JSON.parse(JSON.stringify(e.content)) } : null;
  }
  function fromWorkshop(c, meta) {
    meta = meta || {};
    return {
      manifest: {
        format: MOD_FORMAT,
        id: meta.id || ('ws-' + String(c.id || 'case').replace(/[^a-z0-9-]/g, '').slice(0, 20)),
        name: meta.name || c.title || '工坊案件',
        version: meta.version || '1.0.0',
        author: meta.author || '工坊',
        game: '>=' + MOD_GAME_VERSION,
        description: meta.description || ('由案件工坊导出的案件：' + (c.title || '')),
        requires: [],
        content: { cases: 1, clues: 0, dialogues: 0, townNotes: 0 }
      },
      content: { cases: [c], clues: [], dialogues: [], townNotes: [] }
    };
  }

  window.MODSDK = {
    format: MOD_FORMAT, gameVersion: MOD_GAME_VERSION,
    validate: validate, satisfy: satisfies, checksum: checksum,
    pack: pack, unpack: unpack,
    list: list, install: install, remove: remove, toggle: toggle,
    order: function () { return orderOf(list()); }, active: active, stats: stats,
    example: example, fromWorkshop: fromWorkshop
  };
})();
