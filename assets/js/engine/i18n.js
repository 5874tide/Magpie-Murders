/* ============================================================
   双语 UI 管线 · I18N
   对界面文本做精确词典替换；剧情文本不在词典中，保持中文。
   ============================================================ */
'use strict';

(function () {
  const KEY = 'mq3_lang';
  const DICT = {
    '线索': 'Clues', '证物': 'Evidence', '推演': 'Deduction', '人物': 'People',
    '对话': 'Dialogue', '地图': 'Map', '章节': 'Chapters', '成就': 'Achievements',
    '结局': 'Endings', '夜巡': 'Night Watch', '案卷': 'Case File', '对质': 'Confront',
    '读书会': 'Reading Club', '法证': 'Forensics', '音频': 'Audio', '存档': 'Save',
    '二周目': 'New Game+', '工坊': 'Workshop',
    '喜鹊谜案': 'The Magpie Murders', '七声秘密': 'Seven Secrets',
    '翻开这本书': 'Open the Book', '继续上次进度': 'Continue',
    '重新翻开这本书': 'Start Over', '读取存档': 'Load Save', '设置': 'Settings',
    '结局图鉴': 'Ending Gallery', '画册': 'Gallery', '关于这本书': 'About',
    '回到正文章': 'Back to Text', '回到封面': 'Back to Title', '章节列表': 'Chapter List',
    '全案红线': 'Case Wall', '全档案检索': 'Archive Search', '关系图谱': 'Relationship Graph',
    '对质室': 'Confrontation Room', '法证室': 'Forensics Lab', '动态混音': 'Live Mixer',
    '存档与回放': 'Saves & Replay', '二周目 / 导演剪辑': 'New Game+ / Director',
    '案件工坊': 'Case Workshop', '快捷键': 'Shortcuts', '无障碍': 'Accessibility',
    '关闭': 'Close', '返回': 'Back', '保存': 'Save', '导出': 'Export', '载入': 'Import',
    '校验': 'Validate', '试玩': 'Preview', '删除': 'Delete', '对比': 'Compare',
    '立即快照': 'Snapshot', '修复': 'Repair', '开始第二遍': 'Start NG+',
    '继续': 'Continue', '上一章': 'Previous', '写下结论': 'Conclude',
    '追问': 'Press', '出示': 'Present', '沉默': 'Silence', '指认': 'Accuse',
    '换一案': 'New Case', '每日一案': 'Daily Case', '生成一桩': 'Generate',
    '空白': 'Blank', '加一条': 'Add Clue', '保存到工坊': 'Save to Workshop',
    '导 出 JSON': 'Export JSON', '导入 JSON': 'Import JSON',
    '法证入门': 'Forensics 101', '物证说话': 'Evidence Speaks',
    '对质者': 'Confrontation', '让所有人开口': 'Make Them Talk',
    '第二遍': 'Second Reading', '导演剪辑': "Director's Cut", '工坊主': 'Workshop Master',
    '提示': 'Hint', '叫搭档': 'Call Partner', '提交': 'Submit',
    '字号': 'Font Size', '高对比': 'High Contrast', '减少动画': 'Reduce Motion',
    '手柄': 'Gamepad', '自检': 'Self-check', '显示': 'Display',
    '检 索': 'Search', '关 系 图 谱': 'Relationship Graph',
    '继 承': 'Inheritance', '结 局 图 谱': 'Ending Graph', '删 除 场 景': 'Deleted Scenes',
    '故 障': 'Malfunction', '重 置': 'Reset', '复 位': 'Reset'
  };
  const REV = {};
  Object.keys(DICT).forEach(function (k) { REV[DICT[k]] = k; });

  function mergeContent() {
    if (typeof EN_TITLES !== 'undefined') {
      Object.keys(EN_TITLES).forEach(function (k) { DICT[k] = EN_TITLES[k]; });
    }
    if (typeof EN_ENDINGS !== 'undefined' && typeof ENDINGS !== 'undefined') {
      Object.keys(EN_ENDINGS).forEach(function (id) {
        if (ENDINGS[id] && ENDINGS[id].gallery) DICT[ENDINGS[id].gallery] = EN_ENDINGS[id];
      });
    }
    Object.keys(DICT).forEach(function (k) { REV[DICT[k]] = k; });
  }
  mergeContent();

  let lang = 'zh';
  try { lang = localStorage.getItem(KEY) || 'zh'; } catch (e) { }
  let applying = false, observer = null;

  function lookup(s) {
    if (!s) return null;
    if (lang === 'en') {
      if (DICT[s]) return DICT[s];
      const compact = s.replace(/\s+/g, '');
      if (DICT[compact]) return DICT[compact];
    } else {
      if (REV[s]) return REV[s];
    }
    return null;
  }

  function replaceText(node) {
    const raw = node.nodeValue;
    if (!raw || !raw.trim()) return;
    const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m) return;
    const tr = lookup(m[2]);
    if (tr) node.nodeValue = m[1] + tr + m[3];
  }

  function replaceAttr(el, name) {
    if (!el.getAttribute) return;
    const v = el.getAttribute(name);
    if (!v) return;
    const tr = lookup(v);
    if (tr) el.setAttribute(name, tr);
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { replaceText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (root.hasAttribute && root.hasAttribute('data-no-i18n')) return;
      ['title', 'placeholder', 'aria-label', 'alt'].forEach(function (a) { replaceAttr(root, a); });
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    let n = walker.nextNode();
    while (n) {
      if (n.nodeType === 3) replaceText(n);
      else if (n.nodeType === 1) {
        if (n.hasAttribute && n.hasAttribute('data-no-i18n')) { n = walker.nextSibling(); continue; }
        ['title', 'placeholder', 'aria-label', 'alt'].forEach(function (a) { replaceAttr(n, a); });
      }
      n = walker.nextNode();
    }
  }

  function apply(root) {
    if (applying) return;
    applying = true;
    walk(root || document.body);
    applying = false;
  }

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'zh';
    try { localStorage.setItem(KEY, lang); } catch (e) { }
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    document.body.classList.toggle('lang-en', lang === 'en');
    apply(document.body);
  }

  function t(zh) { return lang === 'en' ? (DICT[zh] || zh) : zh; }
  function summary(i) {
    if (lang !== 'en' || typeof EN_GUIDE === 'undefined') return '';
    return EN_GUIDE[i] || '';
  }
  function getLang() { return lang; }

  function init() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    apply(document.body);
    if (observer) observer.disconnect();
    observer = new MutationObserver(function (mutations) {
      if (applying) return;
      applying = true;
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (n) { walk(n); });
      });
      applying = false;
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  window.I18N = { apply: apply, setLang: setLang, getLang: getLang, t: t, dict: DICT, summary: summary };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 0);
})();
