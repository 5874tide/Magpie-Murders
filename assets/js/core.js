/* ============================================================
   核心引擎 core.js
   状态 / 存档槽 / 成就 / 音效 / 粒子 / 推演 / 后台日志
   ============================================================ */
window.MG = (function () {
  'use strict';

  const N = {};
  const VERSION = 3;
  const K = {
    AUTO: 'mq3_auto',
    SLOT: 'mq3_slot_',
    META: 'mq3_meta',
    SET: 'mq3_set'
  };
  const SLOT_COUNT = 3;

  /* ---------------- 工具 ---------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const pad2 = n => (n < 10 ? '0' + n : '' + n);
  const now = () => Date.now();

  function fmtDate(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtDur(ms) {
    ms = ms || 0;
    const m = Math.floor(ms / 60000), h = Math.floor(m / 60);
    return h > 0 ? h + ' 小时 ' + (m % 60) + ' 分' : m + ' 分钟';
  }
  function b64enc(str) {
    let bin = '';
    if (typeof TextEncoder !== 'undefined') {
      const bytes = new TextEncoder().encode(str);
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    } else {
      const utf8 = unescape(encodeURIComponent(str));
      for (let i = 0; i < utf8.length; i++) bin += String.fromCharCode(utf8.charCodeAt(i));
    }
    return btoa(bin);
  }
  function b64dec(b64) {
    const bin = atob(b64);
    if (typeof TextDecoder !== 'undefined') {
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(bytes);
    }
    return decodeURIComponent(escape(bin));
  }
  function store(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { warnStorage(); return false; }
  }
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  let storageWarned = false;
  function warnStorage() {
    if (storageWarned) return;
    storageWarned = true;
    setTimeout(() => N.toast('无法写入浏览器存档：请勿使用无痕模式，或改用「导出存档码」。'), 400);
  }

  N.$ = $; N.$$ = $$; N.esc = esc; N.clamp = clamp;
  N.fmtDate = fmtDate; N.fmtDur = fmtDur; N.now = now;

  /* ---------------- 设置 ---------------- */
  const DEFAULT_SET = {
    typewriter: true,
    speed: 3,           // 1 慢 / 2 常速 / 3 快 / 4 关闭动画
    sfx: true,
    ambience: true,
    annotations: true,
    reduceMotion: false,
    art: true,
    floorplan: true,
    mapview: 'plan',
    score: true,
    fontScale: 100,
    contrast: false,
    gamepad: true,
    horrorFx: true,
    dynamic: true,
    omens: true
  };
  let settings = Object.assign({}, DEFAULT_SET, read(K.SET, {}) || {});
  N.settings = settings;
  N.saveSettings = function () { store(K.SET, settings); N.applySettings(); };
  N.setSetting = function (k, v) { settings[k] = v; N.saveSettings(); };
  N.applySettings = function () {
    document.body.classList.toggle('no-anim', !!settings.reduceMotion);
    document.body.classList.toggle('no-dynamic', !settings.dynamic || !!settings.reduceMotion);
    if (!settings.dynamic || settings.reduceMotion) FX.stop(); else FX.start();
    AUD.applySettings();
  };

  /* ---------------- 全局元数据（跨周目） ---------------- */
  let meta = Object.assign({
    ach: {}, ends: {}, choices: {}, scenes: {}, omens: {}, casewall: {}, confront: {}, cases: {}, labs: {}, runs: 0,
    firstAt: now(), fastest: null, totalMs: 0
  }, read(K.META, {}) || {});
  meta.ach = meta.ach || {}; meta.ends = meta.ends || {};
  meta.choices = meta.choices || {}; meta.scenes = meta.scenes || {};
  meta.omens = meta.omens || {}; meta.casewall = meta.casewall || {};
  meta.confront = meta.confront || {}; meta.cases = meta.cases || {}; meta.labs = meta.labs || {};
  N.meta = meta;
  function saveMeta() { store(K.META, meta); }
  N.saveMeta = saveMeta;

  /* ---------------- 新游戏状态 ---------------- */
  function newState() {
    return {
      v: VERSION,
      screen: 'chapter',
      chapter: 0,
      maxChapter: 0,
      map: null,
      scene: null,
      hot: null,
      clues: [],
      items: [],
      flags: {},
      solved: {},
      asked: {},
      liesBroken: {},
      hotDone: {},
      choiceMade: {},
      explored: {},
      deductions: [],
      talked: {},
      trust: {},
      partner: '',
      partnerHelps: 0,
      partnerBond: 0,
      helped: {},
      seenMsg: {},
      accuseMode: 'main',
      accused: null,
      ended: null,
      pendingEnd: null,
      hints: 0,
      replay: [],
      ngPlus: 0,
      director: false,
      carry: [],
      runLabel: '',
      town: { day: 1, hour: 9, weather: 'rain', at: 'publisher', visited: { publisher: 1 }, notes: [], cases: {} },
      startedAt: now(),
      playedMs: 0
    };
  }
  N.newState = newState;
  N.rawState = function () { return S; };
  N.applyState = function (st) { S = Object.assign(newState(), st || {}); if (!S.replay) S.replay = []; };
  N.replaceMeta = function (m) { meta = Object.assign(meta || {}, m || {}); N.meta = meta; saveMeta(); };

  let S = newState();
  Object.defineProperty(N, 'state', { get: () => S, enumerable: true });

  /* ---------------- 存档 ---------------- */
  let saveTimer = null, lastSaveAt = 0;
  N.save = function (immediate) {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    const run = () => {
      if (S.screen === 'title') return;
      S.playedMs = now() - S.startedAt;
      store(K.AUTO, S);
      lastSaveAt = now();
      const f = $('#saveFlag');
      if (f) {
        f.textContent = '已自动存档 · ' + new Date(lastSaveAt).toTimeString().slice(0, 5);
        f.style.color = '#6f8a5f';
        setTimeout(() => { if (f) f.style.color = ''; }, 1200);
      }
    };
    if (immediate) run();
    else saveTimer = setTimeout(run, 320);
  };
  N.queueSave = N.save;

  N.loadAuto = function () {
    const d = read(K.AUTO, null);
    if (!d || d.v !== VERSION) return false;
    S = Object.assign(newState(), d);
    return true;
  };
  N.hasAuto = function () {
    const d = read(K.AUTO, null);
    return !!(d && d.v === VERSION && (d.chapter > 0 || (d.clues || []).length > 0));
  };

  N.startNew = function (opts) {
    opts = opts || {};
    S = newState();
    meta.runs = (meta.runs || 0) + 1;
    saveMeta();
    N.toast(meta.runs > 1 ? '第 ' + meta.runs + ' 次翻开这本书。' : '书页从第一行开始。');
    N.go('chapter', { chapter: 0 });
    N.scheduleHaunt();
    return S;
  };

  N.slotInfo = function (i) {
    const d = read(K.SLOT + i, null);
    if (!d || !d.state) return null;
    const st = d.state;
    return {
      savedAt: d.savedAt,
      chapter: st.chapter,
      title: chapterTitle(st.chapter),
      clues: (st.clues || []).length,
      ended: st.ended || null,
      state: st
    };
  };
  N.saveSlot = function (i) {
    S.playedMs = now() - S.startedAt;
    const ok = store(K.SLOT + i, { savedAt: now(), state: S });
    if (ok) N.toast('已存入存档位 ' + i + ' · ' + chapterTitle(S.chapter));
    return ok;
  };
  N.loadSlot = function (i) {
    const d = read(K.SLOT + i, null);
    if (!d || !d.state) { N.toast('这个存档位是空的。'); return false; }
    S = Object.assign(newState(), d.state);
    N.toast('已读取存档位 ' + i + '。');
    N.go(S.screen || 'chapter');
    return true;
  };
  N.deleteSlot = function (i) {
    try { localStorage.removeItem(K.SLOT + i); } catch (e) { }
    N.toast('存档位 ' + i + ' 已清空。');
  };
  N.exportSave = function () {
    S.playedMs = now() - S.startedAt;
    return 'MQ3.' + b64enc(JSON.stringify({ savedAt: now(), state: S }));
  };
  N.importSave = function (code) {
    try {
      code = String(code || '').trim();
      if (code.indexOf('MQ3.') !== 0) throw new Error('bad prefix');
      const obj = JSON.parse(b64dec(code.slice(4)));
      if (!obj.state) throw new Error('bad payload');
      S = Object.assign(newState(), obj.state);
      N.save(true);
      N.go(S.screen === 'title' ? 'chapter' : S.screen);
      N.toast('存档码已载入。');
      return true;
    } catch (e) {
      N.toast('存档码无效，请检查是否完整复制。');
      return false;
    }
  };
  N.hardReset = function () {
    try {
      const keys = [K.AUTO, K.META, K.SET];
      for (let i = 1; i <= SLOT_COUNT; i++) keys.push(K.SLOT + i);
      keys.forEach(k => localStorage.removeItem(k));
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.indexOf('mq3_') === 0) localStorage.removeItem(k);
      }
    } catch (e) { }
    meta = { ach: {}, ends: {}, choices: {}, scenes: {}, omens: {}, casewall: {}, confront: {}, cases: {}, labs: {}, runs: 0, firstAt: now(), fastest: null, totalMs: 0 };
    N.meta = meta;
    settings = Object.assign({}, DEFAULT_SET);
    S = newState();
    N.toast('一切痕迹都已抹去。');
    N.go('title');
  };
  N.SLOT_COUNT = SLOT_COUNT;

  /* ---------------- 章节与进度 ---------------- */
  function chapterTitle(i) {
    if (typeof CHAPTERS === 'undefined' || !CHAPTERS[i]) return '序章';
    return CHAPTERS[i].actTitle || CHAPTERS[i].title || '序章';
  }
  N.chapterTitle = chapterTitle;

  N.totalClues = function () { return typeof CLUES === 'undefined' ? 0 : Object.keys(CLUES).length; };
  N.totalItems = function () { return typeof ITEMS === 'undefined' ? 0 : Object.keys(ITEMS).length; };
  N.totalScenes = function () {
    if (typeof SCENES === 'undefined') return 0;
    let n = 0;
    Object.keys(SCENES).forEach(k => { n += Object.keys(SCENES[k]).length; });
    return n;
  };
  N.exploredCount = function () { return Object.keys(S.explored || {}).length; };
  N.sceneDone = function (kind, id) { return !!S.explored[kind + ':' + id]; };
  N.sceneTotal = function (kind) {
    if (typeof SCENES === 'undefined' || !SCENES[kind]) return 0;
    return Object.keys(SCENES[kind]).length;
  };
  N.sceneProgress = function (kind) {
    if (typeof SCENES === 'undefined' || !SCENES[kind]) return 0;
    const ids = Object.keys(SCENES[kind]);
    return ids.filter(id => S.explored[kind + ':' + id]).length;
  };
  N.chapterCount = function () { return typeof CHAPTERS === 'undefined' ? 0 : CHAPTERS.length; };
  N.progress = function () {
    const cl = (S.clues || []).length, tcl = N.totalClues();
    const it = (S.items || []).length, tit = N.totalItems();
    const ex = N.exploredCount(), tex = N.totalScenes();
    return {
      clues: cl, totalClues: tcl,
      items: it, totalItems: tit,
      scenes: ex, totalScenes: tex,
      chapter: S.chapter, totalChapters: N.chapterCount(),
      endings: Object.keys(meta.ends || {}).length, totalEndings: typeof ENDINGS === 'undefined' ? 0 : Object.keys(ENDINGS).length,
      ach: Object.keys(meta.ach || {}).length, totalAch: typeof ACHS === 'undefined' ? 0 : Object.keys(ACHS).length
    };
  };

  /* ---------------- 提示 / 通知 ---------------- */
  let toastTimer = null;
  N.toast = function (msg, ms) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms || 2800);
  };

  let achQueue = [], achBusy = false;
  N.unlockAch = function (id) {
    if (typeof ACHS === 'undefined' || !ACHS[id]) return;
    if (meta.ach[id]) return;
    meta.ach[id] = now();
    saveMeta();
    achQueue.push(id);
    if (!achBusy) popAch();
    AUD.sfx('ach');
    // 「收藏家」：其余成就全部点亮时自动解锁
    if (id !== 'master' && typeof ACHS !== 'undefined') {
      const rest = Object.keys(ACHS).filter(k => k !== 'master');
      if (rest.every(k => meta.ach[k])) {
        setTimeout(function () { N.unlockAch('master'); }, 400);
      }
    }
  };
  function popAch() {
    const id = achQueue.shift();
    if (!id) { achBusy = false; return; }
    achBusy = true;
    const el = $('#achpop');
    if (!el) { achBusy = false; return; }
    el.innerHTML = '<div class="am">✦</div><div><div class="at">成就解锁</div><div class="an">' + esc(ACHS[id].t) + '</div></div>';
    el.classList.add('show');
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(popAch, 450);
    }, 2600);
  }
  N.popAch = popAch;

  /* ---------------- 日志 ---------------- */
  const backlog = [];
  N.log = function (text, who, cls) {
    if (!text) return;
    const entry = { t: now(), text: String(text), who: who || '', cls: cls || '' };
    backlog.push(entry);
    if (backlog.length > 400) backlog.shift();
    if (S && S.replay) {
      S.replay.push(entry);
      if (S.replay.length > 400) S.replay.shift();
    }
  };
  N.backlog = function () { return backlog; };
  N.clearBacklog = function () { backlog.length = 0; };

  /* ---------------- 线索 / 证物 / 旗标 ---------------- */
  N.hasClue = function (id) { return S.clues.indexOf(id) >= 0; };
  N.clue = function (id) { return (typeof CLUES !== 'undefined') ? CLUES[id] : null; };
  N.addClue = function (id, silent) {
    if (!id || !N.clue(id)) return false;
    if (S.clues.indexOf(id) >= 0) return false;
    S.clues.push(id);
    if (!silent) {
      N.toast('线索入册 · ' + CLUES[id].t);
      AUD.sfx('clue');
    }
    N.log('【线索】' + CLUES[id].t + '：' + CLUES[id].d, '线索本');
    N.unlockAch('first');
    if (S.clues.length >= N.totalClues()) N.unlockAch('allclues');
    if (id === 'recording') N.unlockAch('tape');
    if (id === 'truth84') N.unlockAch('truth84');
    if (id === 'truth24') N.unlockAch('fourth');
    if (id === 'truth47') N.unlockAch('truth47');
    if (id === 'truth25') N.unlockAch('truth25');
    N.checkDeduceReady();
    N.save();
    return true;
  };
  N.makeClue = function (id) { return N.addClue(id); };
  N.addItem = function (id, silent) {
    if (!id || !ITEMS[id]) return false;
    if (S.items.indexOf(id) >= 0) return false;
    S.items.push(id);
    if (!silent) { N.toast('获得证物 · ' + ITEMS[id].t); AUD.sfx('clue'); }
    N.log('【证物】' + ITEMS[id].t + '：' + ITEMS[id].d, '证物袋');
    if (S.items.length >= N.totalItems()) N.unlockAch('collect');
    N.save();
    return true;
  };
  N.hasItem = function (id) { return S.items.indexOf(id) >= 0; };
  N.flag = function (k) { return !!S.flags[k]; };
  N.setFlag = function (k) {
    if (!k) return;
    const isNew = !S.flags[k];
    S.flags[k] = true;
    if (isNew) N.save();
  };
  N.recordChoice = function (key, idx) {
    meta.choices[key] = true;
    saveMeta();
    if (Object.keys(meta.choices).length >= 4) N.unlockAch('choices');
  };

  /* ---------------- 跨数据统计 ---------------- */
  N.allPuzzles = function () {
    const out = [];
    if (typeof CHAPTERS !== 'undefined') {
      CHAPTERS.forEach(c => { if (c && c.puzzle && c.puzzle.id) out.push(c.puzzle); });
    }
    if (typeof SCENES !== 'undefined') {
      Object.keys(SCENES).forEach(kind => {
        const map = SCENES[kind];
        Object.keys(map).forEach(id => {
          const sc = map[id];
          (sc.hot || []).forEach(h => { if (h.puzzle && h.puzzle.id) out.push(h.puzzle); });
        });
      });
    }
    return out;
  };
  N.puzzleProgress = function () {
    const list = N.allPuzzles();
    return { solved: list.filter(p => S.solved[p.id]).length, total: list.length };
  };
  N.checkPuzzleAll = function () {
    const pr = N.puzzleProgress();
    if (pr.total > 0 && pr.solved >= pr.total) N.unlockAch('puzzleall');
    const night = ['p_bells', 'p_wax', 'p_mirror', 'p_pages', 'p_crayon', 'p_doors'];
    if (night.every(id => S.solved[id])) N.unlockAch('waxwork');
  };
  N.totalQuestions = function () {
    if (typeof SCENES === 'undefined') return 0;
    let n = 0;
    Object.keys(SCENES).forEach(kind => {
      const map = SCENES[kind];
      Object.keys(map).forEach(id => { n += (map[id].questions || []).length; });
    });
    return n;
  };
  N.askedCount = function () { return Object.keys(S.asked || {}).length; };
  N.checkInterrogation = function () {
    const t = N.totalQuestions();
    if (t > 0 && N.askedCount() >= t) N.unlockAch('interrogator');
  };
  N.totalLies = function () {
    if (typeof SCENES === 'undefined') return 0;
    let n = 0;
    Object.keys(SCENES).forEach(kind => {
      const map = SCENES[kind];
      Object.keys(map).forEach(id => {
        (map[id].questions || []).forEach(q => { if (q.lie) n++; });
      });
    });
    return n;
  };
  N.liesBrokenCount = function () { return Object.keys(S.liesBroken || {}).length; };
  N.checkLies = function () {
    const t = N.totalLies();
    if (t > 0 && N.liesBrokenCount() >= t) N.unlockAch('confronter');
  };

  /* ---------------- 人物对话 ---------------- */
  N.dialogueOf = function (who) {
    return (typeof DIALOGUES !== 'undefined' && DIALOGUES[who]) ? DIALOGUES[who] : null;
  };
  N.needOk = function (need) {
    if (!need) return true;
    if (need.chapter != null && (S.maxChapter || 0) < need.chapter) return false;
    if (need.clue && !N.hasClue(need.clue)) return false;
    if (need.flag && !S.flags[need.flag]) return false;
    if (need.item && !N.hasItem(need.item)) return false;
    return true;
  };
  N.topicTrustOk = function (who, tp) {
    if (!tp.need || tp.need.trust == null) return true;
    return (S.trust[who] || 0) >= tp.need.trust;
  };
  N.topicUnlocked = function (who, tp) {
    return N.needOk(tp.need) && N.topicTrustOk(who, tp);
  };
  N.topicDone = function (id) { return !!S.talked[id]; };
  N.newTopics = function (who) {
    const d = N.dialogueOf(who);
    if (!d) return 0;
    return d.topics.filter(tp => !N.topicDone(tp.id) && N.topicUnlocked(who, tp)).length;
  };
  N.learnTopic = function (who, tp) {
    if (!tp || S.talked[tp.id]) return false;
    S.talked[tp.id] = true;
    S.trust[who] = (S.trust[who] || 0) + 1;
    if (tp.clue) N.addClue(tp.clue);
    if (tp.item) N.addItem(tp.item);
    if (tp.flag) N.setFlag(tp.flag);
    N.unlockAch('talk');
    const total = N.totalTopics();
    const done = Object.keys(S.talked).length;
    if (done >= 20) N.unlockAch('talkdeep');
    const chars = Object.keys(DIALOGUES);
    if (chars.every(w => (S.trust[w] || 0) > 0)) N.unlockAch('talkall');
    N.log('与' + who + '交谈：' + tp.t, '夜谈');
    N.save();
    return true;
  };
  N.totalTopics = function () {
    if (typeof DIALOGUES === 'undefined') return 0;
    let n = 0;
    Object.keys(DIALOGUES).forEach(w => { n += (DIALOGUES[w].topics || []).length; });
    return n;
  };
  N.talkedCount = function () { return Object.keys(S.talked || {}).length; };
  N.trustOf = function (who) { return S.trust[who] || 0; };

  /* ---------------- 搭档 / 随时对话 ---------------- */
  N.companionList = function () {
    if (typeof COMPANIONS === 'undefined') return [];
    return COMPANIONS.filter(c => N.needOk(c.need));
  };
  N.companionOf = function (who) {
    if (typeof COMPANIONS === 'undefined') return null;
    return COMPANIONS.filter(c => c.who === who)[0] || null;
  };
  N.defaultPartner = function () {
    const list = N.companionList();
    if (!list.length) return null;
    const byMap = { real: '顾昀', old: '老赵', nightmare: '白羽', book: '白羽' };
    const want = byMap[S.map] || (S.screen === 'map' ? byMap[S.map] : '');
    const found = list.filter(c => c.who === want)[0];
    if (found) return found;
    return list[0];
  };
  N.currentPartner = function () {
    const list = N.companionList();
    if (!list.length) return null;
    const chosen = list.filter(c => c.who === S.partner)[0];
    return chosen || N.defaultPartner();
  };
  N.setPartner = function (who) {
    if (!N.companionOf(who)) return;
    S.partner = who;
    N.save();
  };
  N.notePartnerHelp = function (puzzleId) {
    S.partnerHelps = (S.partnerHelps || 0) + 1;
    S.partnerBond = (S.partnerBond || 0) + 1;
    if (!S.helped) S.helped = {};
    if (puzzleId) S.helped[puzzleId] = true;
    N.unlockAch('partner');
    if (Object.keys(S.helped).length >= 10) N.unlockAch('partner10');
    N.save();
  };
  N.messagesFor = function (who) {
    if (typeof MESSAGES === 'undefined') return [];
    return MESSAGES.filter(m => m.who === who && N.needOk(m.need));
  };
  N.unreadMessages = function (who) {
    return N.messagesFor(who).filter(m => !S.seenMsg[m.id]).length;
  };
  N.markChatSeen = function (who) {
    N.messagesFor(who).forEach(m => { S.seenMsg[m.id] = true; });
    N.save();
  };
  N.chatUnlocked = function (who) {
    const d = N.dialogueOf(who);
    if (!d) return false;
    if (N.flag('met_' + who)) return true;
    return (d.topics || []).some(tp => N.topicUnlocked(who, tp));
  };
  N.chatContacts = function () {
    if (typeof DIALOGUES === 'undefined') return [];
    return Object.keys(DIALOGUES).filter(w => N.chatUnlocked(w));
  };
  N.chatUnread = function () {
    let n = 0;
    N.chatContacts().forEach(w => {
      if (N.newTopics(w) > 0 || N.unreadMessages(w) > 0) n++;
    });
    return n;
  };
  N.partnerBond = function () { return S.partnerBond || 0; };
  N.partnerHelps = function () { return S.partnerHelps || 0; };

  /* ---------------- 全案时间轴（红线） ---------------- */
  N.caseWallUnlocked = function () {
    return !!S.flags.reader || !!(meta.ends && (meta.ends.e15 || meta.ends.e16));
  };
  N.caseWallProgress = function () {
    if (typeof TIMELINE === 'undefined') return { done: 0, total: 0 };
    const done = TIMELINE.filter(function (e) { return !!meta.casewall[e.id]; }).length;
    return { done: done, total: TIMELINE.length };
  };
  N.caseWallPlace = function (id, year) {
    if (typeof TIMELINE === 'undefined') return false;
    const ev = TIMELINE.filter(function (e) { return e.id === id; })[0];
    if (!ev) return false;
    if (!N.needOk(ev.need || {})) return false;
    if (String(ev.y) !== String(year)) return false;
    meta.casewall[id] = ev.y;
    saveMeta();
    if (N.caseWallProgress().done >= TIMELINE.length) N.unlockAch('redline');
    return true;
  };
  N.caseWallDone = function () {
    const p = N.caseWallProgress();
    return p.total > 0 && p.done >= p.total;
  };

  /* ---------------- 对质审问 ---------------- */
  N.confrontWin = function (id) {
    if (!id) return;
    meta.confront[id] = true;
    saveMeta();
    N.unlockAch('confront');
    if (typeof INTERROGATIONS !== 'undefined' && INTERROGATIONS.every(function (d) { return meta.confront[d.id]; })) {
      N.unlockAch('confrontAll');
    }
  };
  N.confrontDone = function (id) { return !!(meta.confront && meta.confront[id]); };

  /* ---------------- 读书会案件 ---------------- */
  N.caseWin = function (seed) {
    const key = String(seed || '');
    if (!key) return;
    if (!meta.cases[key]) {
      meta.cases[key] = { won: true, at: Date.now() };
      saveMeta();
    }
    const n = Object.keys(meta.cases).length;
    N.unlockAch('case1');
    if (n >= 5) N.unlockAch('case5');
  };
  N.caseCount = function () { return Object.keys(meta.cases || {}).length; };

  /* ---------------- 法证室 ---------------- */
  N.labWin = function (id) {
    if (!id) return;
    meta.labs[id] = true;
    saveMeta();
    N.unlockAch('lab1');
    if (meta.labs.fingerprint && meta.labs.ink && meta.labs.fiber) N.unlockAch('labAll');
  };
  N.labDone = function (id) { return !!(meta.labs && meta.labs[id]); };

  /* ---------------- 低语 / 惊吓 ---------------- */
  let whisperTimer = null;
  N.whisper = function (text) {
    if (!text) return;
    if (!settings.horrorFx) return;
    const el = document.getElementById('whisper');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(whisperTimer);
    whisperTimer = setTimeout(() => el.classList.remove('show'), 4200);
    N.log(text, '低语');
    AUD.sfx('whisper');
  };
  let scareTimer = null;
  N.scare = function (src, ms) {
    if (!settings.horrorFx || settings.reduceMotion) return;
    const el = document.getElementById('scare');
    if (!el) return;
    el.style.backgroundImage = 'url("' + src + '")';
    el.classList.add('show');
    N.AUD.sfx('heart');
    clearTimeout(scareTimer);
    scareTimer = setTimeout(() => el.classList.remove('show'), ms || 420);
  };

  /* ---------------- 夜巡七声 ---------------- */
  let hauntTimer = null;
  N.omenCount = function () { return Object.keys(meta.omens || {}).length; };
  N.hasOmen = function (id) { return !!meta.omens[id]; };
  N.omenList = function () {
    if (typeof OMENS === 'undefined') return [];
    return OMENS.filter(o => !!meta.omens[o.id]);
  };
  N.nextOmen = function () {
    if (typeof OMENS === 'undefined') return null;
    const left = OMENS.filter(o => !meta.omens[o.id]);
    if (!left.length) return null;
    return left[Math.floor(Math.random() * left.length)];
  };
  N.triggerOmen = function (id) {
    if (typeof OMENS === 'undefined') return false;
    const o = OMENS.filter(x => x.id === id)[0];
    if (!o || meta.omens[id]) return false;
    meta.omens[id] = now();
    saveMeta();
    const n = N.omenCount();
    if (n === 1) N.unlockAch('omen1');
    if (n >= OMENS.length) {
      N.unlockAch('omen7');
      N.toast('七声入耳。夜巡手记已经写满。', 4200);
    }
    if (N.state && N.state.startedAt) N.log('【夜巡】' + o.t + ' · ' + o.d, '七声');
    try {
      document.dispatchEvent(new CustomEvent('mg:omen', { detail: o }));
    } catch (e) { }
    return true;
  };
  N.scheduleHaunt = function () {
    clearTimeout(hauntTimer);
    hauntTimer = null;
    if (!settings.omens || settings.reduceMotion) return;
    if (N.omenCount() >= (typeof OMENS === 'undefined' ? 0 : OMENS.length)) return;
    const delay = N.omenCount() === 0 ? 38000 + Math.random() * 17000 : 62000 + Math.random() * 34000;
    hauntTimer = setTimeout(function () {
      if (N.state && !document.hidden && ['chapter', 'map', 'scene'].indexOf(N.state.screen) >= 0) {
        const o = N.nextOmen();
        if (o) N.triggerOmen(o.id);
      }
      N.scheduleHaunt();
    }, delay);
  };
  N.stopHaunt = function () { clearTimeout(hauntTimer); hauntTimer = null; };

  /* ---------------- 谜题 / 场景完成 ---------------- */
  N.solved = function (id) { return !!S.solved[id]; };
  N.markSolved = function (id) {
    if (S.solved[id]) return;
    S.solved[id] = true;
    N.save();
  };
  N.markHot = function (id) {
    if (S.hotDone[id]) return;
    S.hotDone[id] = true;
    N.save();
  };
  N.markExplored = function (kind, id) {
    const key = kind + ':' + id;
    if (S.explored[key]) return;
    S.explored[key] = true;
    N.log('勘查 · ' + kind + ':' + id, '行踪');
    if (N.exploredCount() >= N.totalScenes()) N.unlockAch('walker');
    N.save();
  };

  /* ---------------- 推演 ---------------- */
  N.deduceRecipes = function () {
    return (typeof DEDUCE === 'undefined') ? [] : DEDUCE;
  };
  N.findRecipe = function (a, b) {
    const list = N.deduceRecipes();
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      if ((r.a === a && r.b === b) || (r.a === b && r.b === a)) return r;
    }
    return null;
  };
  N.deduceAvailable = function () {
    const list = N.deduceRecipes();
    let n = 0;
    list.forEach(r => {
      if (S.deductions.indexOf(r.out) >= 0) return;
      if (N.hasClue(r.a) && N.hasClue(r.b)) n++;
    });
    return n;
  };
  N.checkDeduceReady = function () {
    if (N.deduceAvailable() > 0) {
      const el = $('#badgeDeduce');
      if (el) el.textContent = N.deduceAvailable();
    }
  };
  N.deduce = function (a, b) {
    const r = N.findRecipe(a, b);
    if (!r) return { ok: false };
    if (S.deductions.indexOf(r.out) >= 0) return { ok: false, dup: true };
    S.deductions.push(r.out);
    N.addClue(r.out, true);
    if (!meta.ach.deduce) N.unlockAch('deduce');
    const all = N.deduceRecipes().filter(x => S.deductions.indexOf(x.out) >= 0).length;
    if (all >= N.deduceRecipes().length) N.unlockAch('allDeduce');
    N.toast('推演成立 · ' + (CLUES[r.out] ? CLUES[r.out].t : '新的结论'));
    AUD.sfx('ok');
    N.log('【推演】' + (CLUES[r.out] ? CLUES[r.out].d : ''), '推演板');
    N.save();
    return { ok: true, recipe: r, clue: CLUES[r.out] };
  };

  /* ---------------- 结局 / 成就集体检查 ---------------- */
  N.seeEnding = function (id) {
    meta.ends[id] = meta.ends[id] || now();
    saveMeta();
    const total = (typeof ENDINGS === 'undefined') ? 9 : Object.keys(ENDINGS).length;
    if (Object.keys(meta.ends).length >= total) N.unlockAch('ends');
    N.unlockAch('anyEnd');
    if (id === 'e5') N.unlockAch('e5');
    if (id === 'e6') N.unlockAch('e6');
    if (id === 'e9') N.unlockAch('e9');
    if (id === 'e10') N.unlockAch('e10');
    if (id === 'e11') N.unlockAch('e11');
    if (id === 'e12') N.unlockAch('e12');
    if (id === 'e13') N.unlockAch('e13');
    if (id === 'e14') N.unlockAch('e14');
    if (id === 'e15') N.unlockAch('e15');
    if (id === 'e16') N.unlockAch('e16');
    if (id === 'e4') N.unlockAch('e4');
  };

  /* ---------------- 路由 ---------------- */
  N.go = function (screen, patch) {
    if (patch) Object.assign(S, patch);
    S.screen = screen;
    N.save(true);
    if (typeof UI !== 'undefined' && UI.render) UI.render();
  };
  N.gotoChapter = function (i) {
    i = clamp(i, 0, N.chapterCount() - 1);
    if (typeof CHAPTERS !== 'undefined' && CHAPTERS[i]) {
      if (CHAPTERS[i].act >= 10 && !S.flags.reader) {
        N.toast('读书会还没开始。先在《鹊桥》的结局里合上书。');
        return;
      }
      if (CHAPTERS[i].act >= 8 && !S.flags.past) {
        N.toast('《鹊桥》还没翻开。先走完二〇二四年的后日谈。');
        return;
      }
      if (CHAPTERS[i].act >= 6 && !S.flags.after) {
        N.toast('后日谈还没开始。先在真结局里送走这本书。');
        return;
      }
    }
    S.chapter = i;
    S.maxChapter = Math.max(S.maxChapter || 0, i);
    N.go('chapter');
  };
  N.nextChapter = function () {
    const i = Math.min(S.chapter + 1, N.chapterCount() - 1);
    if (typeof CHAPTERS !== 'undefined' && CHAPTERS[i]) {
      if (CHAPTERS[i].act >= 10 && !S.flags.reader) { N.toast('读书会还没开始。'); return; }
      if (CHAPTERS[i].act >= 8 && !S.flags.past) { N.toast('《鹊桥》还没翻开。'); return; }
      if (CHAPTERS[i].act >= 6 && !S.flags.after) { N.toast('后日谈还没开始。'); return; }
    }
    S.chapter = i;
    S.maxChapter = Math.max(S.maxChapter || 0, i);
    N.go('chapter');
  };
  N.gotoMap = function (kind) {
    if (kind) S.map = kind;
    N.go('map');
  };
  N.gotoScene = function (kind, id) {
    S.map = kind; S.scene = id;
    N.go('scene');
  };

  /* ---------------- 幕布转场 ---------------- */
  let transBusy = false;
  N.transition = function (act, line, cb) {
    const c = $('#curtain'), ca = $('#curtainAct'), cl = $('#curtainLine');
    if (!c) { cb && cb(); return; }
    if (transBusy) { cb && cb(); return; }
    transBusy = true;
    ca.textContent = act || '';
    cl.textContent = line || '';
    c.classList.add('show');
    setTimeout(() => {
      try { cb && cb(); } catch (e) { console.error(e); }
      setTimeout(() => {
        c.classList.remove('show');
        transBusy = false;
      }, 320);
    }, 700);
  };

  /* ---------------- 主题 ---------------- */
  const THEMES = ['title', 'book', 'real', 'old', 'nightmare'];
  N.setTheme = function (theme) {
    if (THEMES.indexOf(theme) < 0) theme = 'book';
    if (document.body.dataset.theme === theme) return;
    document.body.dataset.theme = theme;
    FX.setTheme(theme);
    AUD.setTheme(theme);
    if (window.AUDIO) AUDIO.setTheme(theme);
  };
  N.themeFor = function (kind) {
    if (kind === 'night') return 'nightmare';
    return kind === 'real' ? 'real' : kind === 'old' ? 'old' : kind === 'nightmare' ? 'nightmare' : 'book';
  };

  /* ---------------- 音效引擎（全部合成，无外部文件） ---------------- */
  const AUD = (function () {
    let ctx = null, master = null, amb = null, ambGain = null, ambType = null;
    let theme = 'book', enabled = true, ambEnabled = true;
    let chirpTimer = null;

    function ensure() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      return ctx;
    }
    function noiseBuffer(seconds) {
      const len = Math.floor(ctx.sampleRate * seconds);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    }
    function stopAmbience() {
      if (chirpTimer) { clearInterval(chirpTimer); chirpTimer = null; }
      if (amb) {
        const a = amb;
        try {
          if (ambGain) ambGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
          setTimeout(() => { try { a.stop(); } catch (e) { } }, 1400);
        } catch (e) { }
        amb = null; ambGain = null; ambType = null;
      }
    }
    function startAmbience(type) {
      if (!ctx || !ambEnabled) return;
      if (ambType === type && amb) return;
      stopAmbience();
      if (!ctx) return;
      ambType = type;
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(master);
      ambGain = g;
      if (type === 'rain') {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer(4); src.loop = true;
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 480;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
        const lg = ctx.createGain(); lg.gain.value = 380;
        lfo.connect(lg); lg.connect(lp.frequency);
        src.connect(hp); hp.connect(lp); lp.connect(g);
        src.start(); lfo.start();
        amb = src;
        g.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 2.5);
      } else if (type === 'drone') {
        const freqs = theme === 'old' ? [55, 82.5, 110.3] : [58.3, 87.3, 116.5];
        const srcs = [];
        freqs.forEach((f, i) => {
          const o = ctx.createOscillator();
          o.type = 'sine'; o.frequency.value = f;
          const og = ctx.createGain(); og.gain.value = 0.055 / (i + 1);
          const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 320;
          o.connect(filt); filt.connect(og); og.connect(g);
          o.start();
          srcs.push(o);
        });
        const nsrc = ctx.createBufferSource();
        nsrc.buffer = noiseBuffer(3); nsrc.loop = true;
        const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 180; nf.Q.value = .7;
        const ng = ctx.createGain(); ng.gain.value = 0.035;
        nsrc.connect(nf); nf.connect(ng); ng.connect(g); nsrc.start();
        amb = srcs[0];
        g.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 3);
      }
      // 偶发的喜鹊叫 / 老钟摆
      chirpTimer = setInterval(() => {
        if (!ctx || !ambEnabled || document.hidden) return;
        if (Math.random() < 0.55) sfx('chirp');
      }, 42000 + Math.random() * 20000);
    }
    function tone(freq, dur, type, vol, when, slideTo) {
      if (!ctx) return;
      const t0 = ctx.currentTime + (when || 0);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.05);
    }
    function burst(dur, hpFreq, vol, when) {
      if (!ctx) return;
      const t0 = ctx.currentTime + (when || 0);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(dur + 0.05);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = hpFreq || 900;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol || 0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(hp); hp.connect(g); g.connect(master);
      src.start(t0); src.stop(t0 + dur + 0.05);
    }
    function sfx(name) {
      if (!settings.sfx) return;
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      const v = name;
      if (v === 'click') tone(760, 0.06, 'triangle', 0.05, 0, 460);
      else if (v === 'page') { burst(0.16, 1500, 0.09); tone(320, 0.1, 'triangle', 0.03, 0, 220); }
      else if (v === 'ok') { tone(660, 0.18, 'sine', 0.1); tone(990, 0.26, 'sine', 0.08, 0.09); }
      else if (v === 'bad') { tone(160, 0.28, 'sawtooth', 0.09, 0, 78); burst(0.1, 200, 0.08); }
      else if (v === 'clue') { tone(1240, 0.5, 'sine', 0.06); tone(1860, 0.7, 'sine', 0.035, 0.04); }
      else if (v === 'ach') {
        [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'sine', 0.07, i * 0.09));
      } else if (v === 'chirp') {
        tone(1750, 0.12, 'sine', 0.035, 0, 2500);
        tone(2200, 0.1, 'sine', 0.03, 0.14, 1600);
        tone(1900, 0.09, 'sine', 0.022, 0.3, 2400);
      } else if (v === 'heart') {
        tone(52, 0.2, 'sine', 0.16); tone(44, 0.24, 'sine', 0.12, 0.24);
      } else if (v === 'whisper') {
        burst(0.55, 480, 0.035); tone(168, 0.6, 'sine', 0.022, 0.03, 120);
      } else if (v === 'whoosh') {
        burst(0.6, 300, 0.07); tone(220, 0.6, 'sine', 0.03, 0, 90);
      } else if (v === 'type') {
        tone(1400, 0.02, 'square', 0.012);
      }
    }
    function applySettings() {
      if (!settings.ambience) {
        stopAmbience();
      } else {
        if (!ctx) return;
        if (!amb) startAmbience(theme === 'real' ? 'rain' : 'drone');
      }
    }
    return {
      ensure: ensure,
      sfx: sfx,
      setTheme: function (t) {
        theme = t;
        if (!settings.ambience) return;
        if (!ctx) return;
        startAmbience(t === 'real' ? 'rain' : 'drone');
      },
      unlock: function () {
        if (!ensure()) return;
        if (ctx.state === 'suspended') ctx.resume();
        if (settings.ambience) startAmbience(theme === 'real' ? 'rain' : 'drone');
      },
      applySettings: applySettings,
      stop: stopAmbience
    };
  })();
  N.AUD = AUD;

  /* ---------------- 粒子背景 / 天气 ---------------- */
  const FX = (function () {
    let cv = null, cx = null, w = 0, h = 0, dpr = 1, raf = null, parts = [], theme = 'title', mode = 'birds', running = false;
    let flash = 0, nextFlash = 6 + Math.random() * 10;
    function init() {
      if (cv) return;
      cv = document.getElementById('fx');
      if (!cv) return;
      cx = cv.getContext('2d');
      resize();
      window.addEventListener('resize', resize);
    }
    function resize() {
      if (!cv) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr);
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      if (cx) cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }
    function build() {
      parts = [];
      if (mode === 'rain') {
        const n = Math.min(340, Math.floor(w / 3.4));
        for (let i = 0; i < n; i++) {
          const z = .55 + Math.random() * .9;
          parts.push({
            x: Math.random() * (w + 120), y: Math.random() * h,
            l: (7 + Math.random() * 18) * z, s: (250 + Math.random() * 430) * z,
            a: (.05 + Math.random() * .22) * z, z: z
          });
        }
      } else if (mode === 'ash') {
        const n = Math.min(130, Math.floor(w / 11));
        for (let i = 0; i < n; i++) parts.push({
          x: Math.random() * w, y: Math.random() * h,
          r: .6 + Math.random() * 2.1, vx: .12 + Math.random() * .35, vy: .18 + Math.random() * .5,
          a: .05 + Math.random() * .2, ph: Math.random() * 6.28
        });
      } else if (mode === 'spore') {
        const n = Math.min(90, Math.floor(w / 15));
        for (let i = 0; i < n; i++) parts.push({
          x: Math.random() * w, y: Math.random() * h,
          r: .7 + Math.random() * 2.4, vy: .12 + Math.random() * .38,
          a: .05 + Math.random() * .22, ph: Math.random() * 6.28
        });
      } else if (mode === 'dust') {
        const n = Math.min(120, Math.floor(w / 12));
        for (let i = 0; i < n; i++) parts.push({
          x: Math.random() * w, y: Math.random() * h,
          r: .5 + Math.random() * 2.4, vx: .12 + Math.random() * .4, vy: -.05 - Math.random() * .16,
          a: .04 + Math.random() * .18, ph: Math.random() * 6.28
        });
      } else if (mode === 'birds') {
        const n = 5;
        for (let i = 0; i < n; i++) parts.push({
          x: Math.random() * w, y: h * (.18 + Math.random() * .5),
          s: 5 + Math.random() * 7, v: 18 + Math.random() * 34,
          ph: Math.random() * 6.28, a: .25 + Math.random() * .35
        });
      } else {
        const n = Math.min(90, Math.floor(w / 16));
        for (let i = 0; i < n; i++) parts.push({
          x: Math.random() * w, y: Math.random() * h,
          r: .5 + Math.random() * 1.8, vx: (Math.random() - .5) * .18, vy: -.08 - Math.random() * .22,
          a: .05 + Math.random() * .2, ph: Math.random() * 6.28
        });
      }
    }
    function tick(ts) {
      if (!running) return;
      if (!cx) { raf = null; return; }
      const t = (ts || 0) / 1000;
      cx.clearRect(0, 0, w, h);
      if (mode === 'rain') {
        cx.strokeStyle = 'rgba(170,208,218,1)';
        cx.lineWidth = 1;
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i];
          p.y += p.s / 60; p.x -= 1.25 * p.z;
          if (p.y > h + 24) { p.y = -24; p.x = Math.random() * (w + 140); }
          if (p.x < -24) p.x = w + 24;
          cx.globalAlpha = p.a;
          cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x + 1.4 * p.z, p.y + p.l); cx.stroke();
        }
        nextFlash -= 1 / 60;
        if (nextFlash <= 0) { flash = 1; nextFlash = 9 + Math.random() * 16; }
        if (flash > 0.01) {
          cx.globalAlpha = 1;
          cx.fillStyle = 'rgba(220,235,242,' + (flash * 0.13) + ')';
          cx.fillRect(0, 0, w, h);
          flash *= 0.86;
        }
      } else if (mode === 'birds') {
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i];
          p.x += p.v / 60;
          const flap = Math.sin(t * 4.2 + p.ph) * p.s * .55;
          if (p.x > w + 60) { p.x = -60; p.y = h * (.16 + Math.random() * .55); }
          cx.globalAlpha = p.a;
          cx.strokeStyle = 'rgba(18,18,18,1)';
          cx.lineWidth = 1.6;
          cx.beginPath();
          cx.moveTo(p.x - p.s, p.y + flap);
          cx.quadraticCurveTo(p.x - p.s * .3, p.y - p.s * .5, p.x, p.y);
          cx.quadraticCurveTo(p.x + p.s * .3, p.y - p.s * .5, p.x + p.s, p.y + flap);
          cx.stroke();
        }
      } else {
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i];
          if (mode === 'ash') {
            p.x += p.vx + Math.sin(t * .5 + p.ph) * .2; p.y += p.vy;
            if (p.y > h + 8) { p.y = -8; p.x = Math.random() * w; }
          } else if (mode === 'spore') {
            p.y -= p.vy; p.x += Math.sin(t * .4 + p.ph) * .25;
            if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
          } else if (mode === 'dust') {
            p.x += p.vx + Math.sin(t * .35 + p.ph) * .12; p.y += p.vy;
            if (p.x > w + 8) { p.x = -8; p.y = Math.random() * h; }
            if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
          } else {
            p.x += p.vx + Math.sin(t * .4 + p.ph) * .06; p.y += p.vy;
            if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
            if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
          }
          cx.globalAlpha = p.a * (.7 + .3 * Math.sin(t + p.ph));
          cx.fillStyle = mode === 'ash' ? 'rgba(226,196,140,1)'
            : mode === 'spore' ? 'rgba(150,205,160,1)'
              : mode === 'dust' ? 'rgba(190,170,140,1)'
                : 'rgba(230,210,175,1)';
          cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.2832); cx.fill();
        }
      }
      cx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    }
    function start() {
      init();
      if (running || !cx) return;
      if (settings.reduceMotion || !settings.dynamic) return;
      running = true;
      raf = requestAnimationFrame(tick);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      if (cx) cx.clearRect(0, 0, w, h);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (!settings.reduceMotion && settings.dynamic) start();
    });
    function setTheme(t) {
      theme = t;
      setMode(t === 'title' ? 'birds' : t === 'real' ? 'rain' : t === 'old' ? 'ash'
        : t === 'nightmare' ? 'spore' : 'mote');
    }
    function setMode(m) {
      if (!m) m = 'mote';
      if (mode === m) return;
      mode = m;
      build();
    }
    return {
      start: start, stop: stop, setTheme: setTheme, setMode: setMode,
      resize: resize,
      flash: function () { flash = 1; }
    };
  })();
  N.FX = FX;

  /* ---------------- 启动 ---------------- */
  N.boot = function () {
    FX.start();
    FX.setTheme(document.body.dataset.theme || 'title');
    N.applySettings();
    document.addEventListener('pointerdown', function once() {
      AUD.unlock();
      document.removeEventListener('pointerdown', once);
    }, { once: true });
    N.scheduleHaunt();
  };

  N.VERSION = VERSION;
  N.STORAGE_KEYS = K;
  return N;
})();
