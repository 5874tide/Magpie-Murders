/* ============================================================
   放映厅 · SLIDESHOW
   画册与章节画板的自动放映：双图层交叉淡入、Ken Burns、字幕
   ============================================================ */
'use strict';

(function () {
  function list() {
    const out = [];
    if (typeof GALLERY !== 'undefined') {
      GALLERY.forEach(function (g) {
        out.push({ src: g.src, t: g.t, d: g.d, cap: g.cap, kind: 'gallery', id: g.id });
      });
    }
    if (typeof CHAPTERS !== 'undefined') {
      CHAPTERS.forEach(function (c, i) {
        if (!c.art) return;
        out.push({ src: c.art, t: '第 ' + (i + 1) + ' 节 · ' + c.title, d: c.sub || c.actTitle || '', cap: c.actTitle || '', kind: 'chapter', id: 'ch' + i });
      });
    }
    if (typeof TOWN_LOCATIONS !== 'undefined') {
      TOWN_LOCATIONS.forEach(function (l) {
        if (l.img) out.push({ src: l.img, t: l.n, d: l.desc || '青梧镇', cap: '青梧镇', kind: 'town', id: 'town_' + l.id });
        if (l.interiorImg) out.push({ src: l.interiorImg, t: l.n + ' · 内景', d: l.desc || '青梧镇', cap: '青梧镇', kind: 'interior', id: 'interior_' + l.id });
      });
    }
    if (typeof CLUES !== 'undefined') {
      Object.keys(CLUES).forEach(function (id) {
        const c = CLUES[id];
        if (c.img) out.push({ src: c.img, t: c.t, d: c.d, cap: '线索卡', kind: 'clue', id: id });
      });
    }
    return out;
  }
  window.SLIDESHOW = { list: list };
})();
