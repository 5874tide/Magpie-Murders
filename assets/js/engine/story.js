/* ============================================================
   分镜剧场 · STORY
   用 41 张章节画板做三镜头推演
   ============================================================ */
'use strict';

(function () {
  function chapters() {
    if (typeof CHAPTERS === 'undefined') return [];
    return CHAPTERS.filter(function (c) { return !!c.art; });
  }
  function shots(ch) {
    return [
      { x: 50, y: 50, z: 100, cap: '全景' },
      { x: 26, y: 58, z: 148, cap: '推近' },
      { x: 74, y: 42, z: 126, cap: '偏移' }
    ];
  }
  function scene(i) {
    const list = chapters();
    const idx = ((i % list.length) + list.length) % list.length;
    const ch = list[idx];
    return {
      index: idx, total: list.length, title: ch.title, sub: ch.sub || ch.actTitle || '',
      art: ch.art, shots: shots(ch)
    };
  }
  function nextChapter(i) { return (i + 1) % Math.max(1, chapters().length); }
  function prevChapter(i) { const n = chapters().length; return (i - 1 + n) % Math.max(1, n); }
  window.STORY = { chapters: chapters, shots: shots, scene: scene, nextChapter: nextChapter, prevChapter: prevChapter };
})();
