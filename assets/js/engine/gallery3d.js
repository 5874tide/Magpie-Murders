/* ============================================================
   影像长廊 · GALLERY3D
   把 195 张可放映画面放进一条 3D 圆廊
   ============================================================ */
'use strict';

(function () {
  function list() {
    if (typeof SLIDESHOW === 'undefined') return [];
    return SLIDESHOW.list().filter(function (x) { return x.src; });
  }
  function page(index, size) {
    const all = list();
    const n = Math.max(6, Math.min(60, size || 18));
    const pages = Math.max(1, Math.ceil(all.length / n));
    const p = ((index || 0) % pages + pages) % pages;
    return { page: p, pages: pages, size: n, items: all.slice(p * n, p * n + n) };
  }
  window.GALLERY3D = { list: list, page: page };
})();
