/* ============================================================
   Atelier · 视觉层
   顶栏工具收纳 / 阅读进度 / 标题计数 / 细节动效
   ============================================================ */
'use strict';

(function () {
  const PRIMARY = ['clues', 'items', 'deduce', 'chat', 'map', 'chapters', 'settings'];
  let inited = false, rail = null, scrollBound = false;

  function init() {
    if (inited) return;
    inited = true;
    groupTopbar();
    buildRail();
    bindScroll();
    countTitleStats();
    document.body.classList.add('atelier-ready');
  }

  function groupTopbar() {
    const topbar = document.getElementById('topbar');
    if (!topbar || topbar.dataset.atelier) return;
    topbar.dataset.atelier = '1';
    const actions = document.getElementById('topActions');
    if (!actions) return;
    const chips = Array.prototype.slice.call(actions.querySelectorAll('.chip[data-act]'));
    const secondary = chips.filter(function (b) { return PRIMARY.indexOf(b.dataset.act) < 0; });
    if (!secondary.length) return;
    const panel = document.createElement('div');
    panel.className = 'tool-panel';
    panel.id = 'toolPanel';
    panel.innerHTML = '<div class="tool-panel-head"><span>全 部 工 具</span>' +
      '<input id="toolSearch" type="search" placeholder="搜索工具…" autocomplete="off" aria-label="搜索工具"></div>' +
      '<div class="tool-grid" id="toolGrid"></div>';
    const grid = panel.querySelector('#toolGrid');
    secondary.forEach(function (b) {
      b.classList.add('tool-chip');
      grid.appendChild(b);
    });
    topbar.appendChild(panel);
    const toggle = document.createElement('button');
    toggle.className = 'chip more-toggle';
    toggle.id = 'moreToggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<span>工具</span><span class="more-arrow">⌄</span>';
    actions.appendChild(toggle);
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      const open = topbar.classList.toggle('tools-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        const inp = document.getElementById('toolSearch');
        if (inp) setTimeout(function () { inp.focus(); }, 40);
      }
    });
    const search = panel.querySelector('#toolSearch');
    if (search) search.addEventListener('input', function () {
      const q = search.value.trim().toLowerCase();
      Array.prototype.slice.call(grid.children).forEach(function (b) {
        const text = (b.textContent + ' ' + (b.getAttribute('title') || '')).toLowerCase();
        b.style.display = !q || text.indexOf(q) >= 0 ? '' : 'none';
      });
    });
    document.addEventListener('click', function (e) {
      if (!topbar.contains(e.target)) {
        topbar.classList.remove('tools-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && topbar.classList.contains('tools-open')) {
        topbar.classList.remove('tools-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function buildRail() {
    if (rail) return;
    rail = document.createElement('div');
    rail.className = 'read-rail';
    rail.id = 'readRail';
    rail.innerHTML = '<i id="readFill"></i>';
    rail.setAttribute('aria-hidden', 'true');
    document.body.appendChild(rail);
  }

  function bindScroll() {
    if (scrollBound) return;
    scrollBound = true;
    window.addEventListener('scroll', updateRail, { passive: true });
    document.addEventListener('click', function () { setTimeout(updateRail, 120); });
    updateRail();
  }

  function updateRail() {
    if (!rail) return;
    const ch = document.querySelector('.chapter');
    if (!ch) { rail.classList.remove('on'); return; }
    rail.classList.add('on');
    const rect = ch.getBoundingClientRect();
    const total = Math.max(1, ch.offsetHeight - window.innerHeight * .5);
    const seen = Math.max(0, Math.min(total, -rect.top + window.innerHeight * .45));
    const fill = document.getElementById('readFill');
    if (fill) fill.style.height = (seen / total * 100).toFixed(1) + '%';
  }

  function countTitleStats() {
    const target = document.querySelectorAll('.title-stats b');
    if (!target.length) return;
    target.forEach(function (el) {
      const final = parseInt(el.textContent, 10) || 0;
      if (!final) return;
      el.textContent = '0';
      let n = 0;
      const step = Math.max(1, Math.ceil(final / 18));
      const iv = setInterval(function () {
        n = Math.min(final, n + step);
        el.textContent = String(n);
        if (n >= final) clearInterval(iv);
      }, 45);
    });
  }

  window.ATELIER = { init: init, updateRail: updateRail };
})();
