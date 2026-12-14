/* ============================================================
   无障碍层 · A11Y
   焦点陷阱 / 对话框 aria / 屏幕阅读器播报 / 字号 / 高对比
   ============================================================ */
'use strict';

(function () {
  const DIALOGS = ['drawer', 'talk', 'chat', 'casewall', 'archive', 'confront',
    'casegen', 'lab', 'mixer', 'vault', 'ngplus', 'workshop', 'help'];
  let lastFocus = null, activeDialog = null, observer = null;

  function focusables(root) {
    if (!root) return [];
    return Array.prototype.slice.call(root.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
    )).filter(function (el) {
      return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    });
  }

  function activeOpen() {
    for (let i = DIALOGS.length - 1; i >= 0; i--) {
      const el = document.getElementById(DIALOGS[i]);
      if (el && el.classList.contains('open')) return el;
    }
    return null;
  }

  function sync() {
    const open = activeOpen();
    const shell = document.getElementById('shell');
    if (open) {
      if (activeDialog !== open) {
        if (!activeDialog) lastFocus = document.activeElement;
        activeDialog = open;
        if (shell) shell.setAttribute('aria-hidden', 'true');
        const f = focusables(open);
        if (f.length) setTimeout(function () { try { f[0].focus(); } catch (e) { } }, 30);
      }
    } else if (activeDialog) {
      activeDialog = null;
      if (shell) shell.removeAttribute('aria-hidden');
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) { } }
      lastFocus = null;
      announce('');
    }
  }

  function trap(e) {
    if (e.key !== 'Tab') return;
    const open = activeOpen();
    if (!open) return;
    const f = focusables(open);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function announce(text) {
    const el = document.getElementById('a11yLive');
    if (!el) return;
    el.textContent = '';
    setTimeout(function () { el.textContent = text || ''; }, 20);
  }

  function setFont(v) {
    const n = Math.max(85, Math.min(135, +v || 100));
    document.documentElement.style.fontSize = n + '%';
    return n;
  }
  function setContrast(on) { document.body.classList.toggle('high-contrast', !!on); }
  function setReduce(on) { document.body.classList.toggle('a11y-reduce', !!on); }

  function audit() {
    const issues = [];
    const buttons = Array.prototype.slice.call(document.querySelectorAll('button'));
    buttons.forEach(function (b) {
      const name = (b.getAttribute('aria-label') || b.getAttribute('title') || b.textContent || '').trim();
      if (!name) issues.push('按钮没有可访问名称');
    });
    Array.prototype.slice.call(document.querySelectorAll('img')).forEach(function (img) {
      if (!img.hasAttribute('alt')) issues.push('图片缺少 alt');
    });
    Array.prototype.slice.call(document.querySelectorAll('input,select,textarea')).forEach(function (el) {
      const id = el.id;
      const hasLabel = !!el.getAttribute('aria-label') || !!el.getAttribute('aria-labelledby') ||
        (id && document.querySelector('label[for="' + id + '"]')) ||
        !!el.closest('label');
      if (!hasLabel && !el.getAttribute('placeholder')) issues.push('表单控件缺少标签');
    });
    return {
      buttons: buttons.length,
      issues: issues,
      score: Math.max(0, 100 - issues.length * 4)
    };
  }

  function init() {
    const shell = document.getElementById('shell');
    if (observer) observer.disconnect();
    observer = new MutationObserver(sync);
    DIALOGS.forEach(function (id) {
      const el = document.getElementById(id);
      if (el) observer.observe(el, { attributes: true, attributeFilter: ['class'] });
    });
    document.addEventListener('keydown', trap, true);
    sync();
  }

  window.A11Y = {
    init: init, sync: sync, focusables: focusables,
    announce: announce, audit: audit,
    setFont: setFont, setContrast: setContrast, setReduce: setReduce
  };
})();
