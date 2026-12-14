/* ============================================================
   全档案检索 · ARCHIVE
   纯函数索引：线索 / 证物 / 章节 / 场景 / 对话 / 人物 / 时间轴
   支持 "原句"、字段前缀、排除词。
   ============================================================ */
'use strict';

(function () {
  const TYPE_NAMES = {
    clue: '线索', item: '证物', chapter: '章节', scene: '场景',
    dialogue: '对话', char: '人物', timeline: '时间轴'
  };
  const PREFIX = {
    '人物': 'char', '角色': 'char',
    '年份': 'timeline', '时间': 'timeline',
    '线索': 'clue', '证物': 'item',
    '章节': 'chapter', '场景': 'scene',
    '对话': 'dialogue', '类型': 'type', '来源': 'type'
  };

  let docs = null;

  function flatten(v, out) {
    if (v == null) return;
    if (typeof v === 'string') { if (v.trim()) out.push(v); return; }
    if (typeof v === 'number' || typeof v === 'boolean') return;
    if (Array.isArray(v)) { v.forEach(function (x) { flatten(x, out); }); return; }
    if (typeof v === 'object') {
      Object.keys(v).forEach(function (k) {
        if (k === 'art' || k === 'ico' || k === 'src') return;
        flatten(v[k], out);
      });
    }
  }

  function textOf(v) {
    const out = [];
    flatten(v, out);
    return out.join(' ');
  }

  function add(type, id, title, text, ref, need, meta) {
    docs.push({
      type: type, id: String(id), title: String(title || ''),
      text: textOf(text), ref: ref, need: need || {}, meta: meta || {},
      hay: ''
    });
  }

  function chapterNeed(c) {
    if (c.act >= 10) return { flag: 'reader' };
    if (c.act >= 8) return { flag: 'past' };
    if (c.act >= 6) return { flag: 'after' };
    return {};
  }

  function build() {
    docs = [];

    Object.keys(CLUES || {}).forEach(function (id) {
      const c = CLUES[id];
      const need = c.g === 'reader' ? { flag: 'reader' } : c.g === 'past' ? { flag: 'past' } : {};
      add('clue', id, c.t || id, [c.t, c.d, c.g], { type: 'clue', id: id }, need, { g: c.g });
    });

    Object.keys(ITEMS || {}).forEach(function (id) {
      const it = ITEMS[id];
      add('item', id, it.t || id, it, { type: 'item', id: id }, it.need || {});
    });

    (CHAPTERS || []).forEach(function (c, i) {
      add('chapter', i, (c.n ? c.n + ' · ' : '') + (c.title || '第 ' + (i + 1) + ' 节'),
        c, { type: 'chapter', index: i }, chapterNeed(c), { act: c.act });
    });

    Object.keys(SCENES || {}).forEach(function (kind) {
      const bag = SCENES[kind] || {};
      Object.keys(bag).forEach(function (id) {
        const sc = bag[id];
        add('scene', kind + ':' + id, sc.name || id, sc, { type: 'scene', kind: kind, id: id },
          { flag: (MAPS[kind] && MAPS[kind].flag) || '' }, { kind: kind });
      });
    });

    Object.keys(DIALOGUES || {}).forEach(function (who) {
      const d = DIALOGUES[who];
      add('dialogue', who, who, d, { type: 'dialogue', who: who }, d.need || {});
    });

    Object.keys(CHARS || {}).forEach(function (group) {
      (CHARS[group] || []).forEach(function (c, i) {
        const need = group === 'reader' ? { flag: 'reader' }
          : group === 'past' ? { flag: 'past' }
            : group === 'after' ? { flag: 'after' } : {};
        add('char', group + ':' + i, c.n, [c.n, c.w, c.d], { type: 'char', group: group, index: i }, need, { group: group });
      });
    });

    (TIMELINE || []).forEach(function (e) {
      add('timeline', e.id, e.t, [e.t, e.d, String(e.y)], { type: 'timeline', id: e.id }, e.need || {}, { year: e.y });
    });

    docs.forEach(function (d) { d.hay = (d.title + ' ' + d.text).toLowerCase(); });
    return docs;
  }

  function ensure() { if (!docs) build(); return docs; }

  function parse(q) {
    const terms = [], excludes = [], filters = {};
    const s = String(q || '').trim();
    if (!s) return { terms: terms, excludes: excludes, filters: filters, empty: true };
    const re = /"([^"]+)"|(\S+)/g;
    let m;
    while ((m = re.exec(s))) {
      const token = (m[1] || m[2] || '').trim();
      if (!token) continue;
      if (token[0] === '-' && token.length > 1) { excludes.push(token.slice(1).toLowerCase()); continue; }
      const pm = token.match(/^(人物|角色|年份|时间|线索|证物|章节|场景|对话|类型|来源)[:：](.+)$/);
      if (pm) {
        const key = PREFIX[pm[1]];
        if (key === 'type') filters.type = pm[2];
        else if (key) filters[key] = pm[2];
        continue;
      }
      terms.push(token.toLowerCase());
    }
    return { terms: terms, excludes: excludes, filters: filters, empty: false };
  }

  function query(q, opts) {
    opts = opts || {};
    const all = ensure();
    const p = parse(q);
    let type = opts.type && opts.type !== 'all' ? opts.type : null;
    const prefixType = p.filters.char ? 'char' : p.filters.scene ? 'scene'
      : p.filters.clue ? 'clue' : p.filters.item ? 'item'
        : p.filters.chapter ? 'chapter' : p.filters.dialogue ? 'dialogue'
          : p.filters.timeline ? 'timeline' : null;
    if (prefixType) type = prefixType;
    const needOk = opts.needOk || function () { return true; };
    const terms = p.terms.slice();
    ['char', 'scene', 'clue', 'item', 'chapter', 'dialogue', 'timeline'].forEach(function (k) {
      if (p.filters[k]) terms.push(String(p.filters[k]).toLowerCase());
    });
    if (p.empty && !type && !terms.length) return [];

    const out = [];
    all.forEach(function (d) {
      if (type && d.type !== type) return;
      if (!needOk(d.need)) return;
      if (p.filters.type && TYPE_NAMES[d.type] !== p.filters.type && d.type !== p.filters.type) return;
      let score = 0;
      for (let i = 0; i < terms.length; i++) {
        const t = terms[i];
        if (!t) continue;
        if (d.hay.indexOf(t) < 0) return;
        score += d.title.toLowerCase().indexOf(t) >= 0 ? 5 : 1;
      }
      for (let i = 0; i < p.excludes.length; i++) {
        if (d.hay.indexOf(p.excludes[i]) >= 0) return;
      }
      if (p.filters.char && d.type === 'char' && d.title.indexOf(p.filters.char) < 0) return;
      if (p.filters.scene && d.type === 'scene' && d.title.indexOf(p.filters.scene) < 0) return;
      out.push({ doc: d, score: score });
    });
    out.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.doc.title.localeCompare(b.doc.title, 'zh');
    });
    return out.slice(0, opts.limit || 60).map(function (x) { return x.doc; });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function termsOf(q) {
    const p = parse(q);
    const t = p.terms.slice();
    ['char', 'scene', 'clue', 'item', 'chapter', 'dialogue', 'timeline'].forEach(function (k) {
      if (p.filters[k]) t.push(String(p.filters[k]).toLowerCase());
    });
    return t.filter(function (x) { return x.length > 0; });
  }

  function highlight(text, q) {
    let html = esc(text);
    const terms = termsOf(q).slice().sort(function (a, b) { return b.length - a.length; });
    terms.forEach(function (t) {
      const re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      html = html.replace(re, '<mark>$1</mark>');
    });
    return html;
  }

  function snippet(doc, q, size) {
    const raw = (doc.text || '').replace(/\s+/g, ' ').trim();
    const terms = termsOf(q);
    let at = -1;
    terms.forEach(function (t) {
      const i = raw.toLowerCase().indexOf(t);
      if (i >= 0 && (at < 0 || i < at)) at = i;
    });
    const n = size || 90;
    let s;
    if (at < 0) s = raw.slice(0, n * 2);
    else {
      const start = Math.max(0, at - n / 2);
      s = raw.slice(start, Math.min(raw.length, at + n * 1.5));
      if (start > 0) s = '…' + s;
    }
    if (raw.length > s.length + 2) s += '…';
    return highlight(s, q);
  }

  function stats() {
    const out = {};
    ensure().forEach(function (d) { out[d.type] = (out[d.type] || 0) + 1; });
    return out;
  }

  window.ARCHIVE = {
    build: build,
    query: query,
    parse: parse,
    highlight: highlight,
    snippet: snippet,
    stats: stats,
    types: TYPE_NAMES
  };
})();
