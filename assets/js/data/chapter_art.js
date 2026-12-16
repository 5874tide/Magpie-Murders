/* ============================================================
   章节插画映射：41 节各有一张独立画板
   ============================================================ */
'use strict';
(function () {
  if (typeof CHAPTERS === 'undefined') return;
  CHAPTERS.forEach(function (c, i) {
    if (!c.art) c.art = 'assets/img/ch/ch_' + ('0' + i).slice(-2) + '.jpg';
    c.artNo = i + 1;
  });
})();
