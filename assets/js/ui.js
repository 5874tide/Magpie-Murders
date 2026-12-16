/* ============================================================
   界面层 ui.js
   ============================================================ */
'use strict';

const UI = (function () {
  const esc = MG.esc;
  let typeTimers = [];
  let lastRunAt = null;

  /* 宽屏两侧的挂画：随幕更换 */
  const SIDE_ART = {
    book: [
      { gid: 'manor', cap: '《鹊影山庄 · 雨夜》', quote: '六见喜鹊血染衣', pos: '50% 42%' },
      { gid: 'seven', cap: '《七座石像》', quote: '若我出事，去问账', pos: '50% 55%' }
    ],
    real: [
      { gid: 'villa', cap: '《听鹊轩 · 雾》', quote: '别信遗书', pos: '50% 40%' },
      { gid: 'hall', cap: '《大厅 · 七支烛》', quote: '只有时间不说谎', pos: '50% 50%' }
    ],
    old: [
      { gid: 'stairs84', cap: '《十三级》', quote: '第三级', pos: '50% 45%' },
      { gid: 'seven', cap: '《七座石像》', quote: '何秀云 · 1984', pos: '50% 55%' }
    ],
    nightmare: [
      { gid: 'corridor', cap: '《七扇门》', quote: '莫作声', pos: '50% 50%' },
      { gid: 'mirror', cap: '《镜室》', quote: '别读下去', pos: '50% 45%' }
    ],
    after: [
      { gid: 'ruin', cap: '《拆迁 · 第七只喜鹊》', quote: '墙里有东西', pos: '50% 55%' },
      { gid: 'stairs84', cap: '《梧桐巷13号》', quote: '第三级', pos: '50% 45%' }
    ],
    past: [
      { gid: 'bridge', cap: '《鹊桥 · 断桥》', quote: '断口朝上', pos: '50% 48%' },
      { gid: 'stairs84', cap: '《十三级》', quote: '第三级', pos: '50% 45%' }
    ],
    reader: [
      { gid: 'library', cap: '《七月的读书会》', quote: '第七个座位', pos: '50% 55%' },
      { gid: 'ruin', cap: '《拆迁 · 第七只喜鹊》', quote: '墙里有东西', pos: '50% 55%' }
    ]
  };

  let isoView = null;

  /* 专属场景插画：没有的就继续裁地图 */
  const SCENE_ART = {
    'book:hall2': 'assets/img/hall.jpg',
    'book:garden2': 'assets/img/seven.jpg',
    'old:classroom': 'assets/img/classroom.jpg',
    'old:press': 'assets/img/press.jpg',
    'old:stairwell': 'assets/img/stairs84.jpg',
    'nightmare:corridor7': 'assets/img/corridor.jpg',
    'nightmare:waxroom': 'assets/img/wax.jpg',
    'nightmare:mirrorroom': 'assets/img/mirror.jpg',
    'nightmare:childroom': 'assets/img/childroom.jpg',
    'nightmare:stairs13': 'assets/img/stairs84.jpg',
    'nightmare:room7': 'assets/img/room7.jpg',
    'aftermath:bookshop': 'assets/img/bookshop.jpg',
    'aftermath:carehome': 'assets/img/carehome.jpg',
    'library25:reading': 'assets/img/reading.jpg',
    'library25:stack': 'assets/img/stack.jpg',
    'bridge47:bridgehead': 'assets/img/bridge.jpg'
  };

  function updateAtmosphere() {
    const S = MG.state;
    const ch = CHAPTERS[S.chapter];
    let mode = 'mote';
    if (S.screen === 'title') mode = 'birds';
    else if (S.map === 'library25' || (ch && ch.act >= 10)) mode = 'rain';
    else if (S.map === 'aftermath' || (ch && ch.act === 6 || ch && ch.act === 7)) mode = 'dust';
    else if (S.map === 'bridge47' || (ch && ch.act >= 8)) mode = 'ash';
    else if (document.body.dataset.theme === 'real') mode = 'rain';
    else if (document.body.dataset.theme === 'old') mode = 'ash';
    else if (document.body.dataset.theme === 'nightmare') mode = 'spore';
    MG.FX.setMode(mode);
  }

  function updateSideArt() {
    const left = document.getElementById('sideLeft');
    const right = document.getElementById('sideRight');
    if (!left || !right) return;
    const theme = document.body.dataset.theme || 'book';
    const reader = (MG.state.chapter || 0) >= 37 || MG.state.map === 'library25';
    const past = !reader && ((MG.state.chapter || 0) >= 31 || MG.state.map === 'bridge47');
    const post = !past && !reader && ((MG.state.chapter || 0) >= 25 || MG.state.map === 'aftermath');
    const pair = reader ? SIDE_ART.reader : past ? SIDE_ART.past : post ? SIDE_ART.after : SIDE_ART[theme];
    const show = MG.settings.art && !!pair && MG.state.screen !== 'title';
    left.style.display = show ? '' : 'none';
    right.style.display = show ? '' : 'none';
    if (!show) return;
    [[left, pair[0]], [right, pair[1]]].forEach(function (it) {
      const el = it[0], item = it[1];
      const g = GALLERY.filter(x => x.id === item.gid)[0];
      if (!g) { el.innerHTML = ''; return; }
      el.innerHTML =
        '<div class="sa-frame" role="button" tabindex="0" data-gid="' + esc(item.gid) + '" ' +
        'aria-label="放大插画 ' + esc(item.cap) + '">' +
        '<img src="' + esc(g.src) + '" alt="" style="object-position:' + esc(item.pos || '50% 50%') + '">' +
        '<div class="sa-quote">' + esc(item.quote) + '</div>' +
        '<div class="sa-cap">' + esc(item.cap) + '</div>' +
        '<div class="sa-seal">七</div>' +
        '</div>';
      const frame = el.querySelector('.sa-frame');
      frame.onclick = function () { openImageView(item.gid); };
      frame.onkeydown = function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); frame.click(); }
      };
    });
  }

  /* ---------------- 通用 ---------------- */
  function paras(list, opts) {
    opts = opts || {};
    return (list || []).map(function (p, i) {
      const delay = 'style="animation-delay:' + (i * 0.1).toFixed(2) + 's"';
      if (p && typeof p === 'object') {
        if (p.quote) return '<p class="quote" ' + delay + '>' + esc(Array.isArray(p.quote) ? p.quote.join('\n') : p.quote) + '</p>';
        if (p.note) return '<p class="note" ' + delay + '>' + esc(p.note) + '</p>';
        if (p.letter) return '<p class="letter" ' + delay + '>' + esc(p.letter) + '</p>';
        if (p.dossier) return '<p class="dossier" ' + delay + '>' + esc(p.dossier) + '</p>';
        if (p.annotation) return '<p class="annotation" ' + delay + '>' + esc(p.annotation) + '</p>';
      }
      return '<p ' + delay + '>' + esc(p) + '</p>';
    }).join('');
  }

  function typewrite(root) {
    clearType();
    const st = MG.settings;
    if (!st.typewriter || st.reduceMotion || st.speed >= 4) return;
    const speed = st.speed <= 1 ? 26 : st.speed === 2 ? 15 : 8;
    const ps = root.querySelectorAll('.paras > p');
    Array.prototype.forEach.call(ps, function (p, idx) {
      if (p.classList.contains('annotation')) return;
      const full = p.textContent;
      if (!full) return;
      p.dataset.full = full;
      p.textContent = '';
      p.classList.add('typing');
      let pos = 0;
      const timer = setInterval(function () {
        pos = Math.min(full.length, pos + (speed <= 8 ? 2 : 1));
        p.textContent = full.slice(0, pos);
        if (pos >= full.length) {
          clearInterval(timer);
          p.textContent = full;
          p.classList.remove('typing');
        }
      }, speed);
      typeTimers.push(timer);
    });
  }
  function clearType() {
    typeTimers.forEach(clearInterval);
    typeTimers = [];
    MG.$$('.paras > p.typing').forEach(function (p) {
      if (p.dataset.full) p.textContent = p.dataset.full;
      p.classList.remove('typing');
    });
  }
  function finishType() {
    const running = typeTimers.length > 0;
    clearType();
    return running;
  }

  /* ---------------- 顶栏 ---------------- */
  function updateChrome() {
    const S = MG.state;
    const isTitle = S.screen === 'title';
    const top = document.getElementById('topbar');
    const foot = document.getElementById('footbar');
    if (top) top.hidden = isTitle;
    if (foot) foot.hidden = isTitle;
    if (isTitle) return;
    const p = MG.progress();
    const set = function (id, v) { const e = document.getElementById(id); if (e) e.textContent = v; };
    set('badgeClues', p.clues + '/' + p.totalClues);
    set('badgeItems', p.items + '/' + p.totalItems);
    set('badgeDeduce', MG.deduceAvailable());
    set('badgeChat', MG.chatUnread());
    set('badgeOmens', MG.omenCount());
    const tag = document.getElementById('layerTag');
    if (tag) {
      let text = '序章';
      if (S.screen === 'chapter' && CHAPTERS[S.chapter]) text = CHAPTERS[S.chapter].actTitle || CHAPTERS[S.chapter].title;
      else if (S.screen === 'map') text = MAPS[S.map] ? MAPS[S.map].layer + ' · ' + MAPS[S.map].name : '地图';
      else if (S.screen === 'scene') text = S.map ? MAPS[S.map].layer + ' · 勘查中' : '勘查';
      else if (S.screen === 'ending') text = S.ended ? '终幕 · 已落幕' : '终幕 · 指认';
      tag.textContent = text;
    }
  }

  /* ---------------- 标题页 ---------------- */
  function magpieSVG() {
    return '<div class="magpie-wrap">' +
      '<svg class="magpie" viewBox="0 0 180 150" fill="none" aria-hidden="true">' +
      '<defs><linearGradient id="mgBody" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#1b1412"/><stop offset=".55" stop-color="#0d0908"/><stop offset="1" stop-color="#241116"/>' +
      '</linearGradient><linearGradient id="mgWing" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#2a1d24"/><stop offset="1" stop-color="#0a0707"/>' +
      '</linearGradient></defs>' +
      '<ellipse cx="90" cy="138" rx="52" ry="6" fill="#000" opacity=".45"/>' +
      '<path d="M28 98 C14 78 24 50 48 44 C66 39 84 45 96 58 C116 36 150 30 166 44 C178 55 174 70 160 73 C148 76 136 69 126 76 C138 84 146 96 138 108 C129 121 109 120 99 110 C88 121 68 127 53 119 C39 112 34 106 28 98 Z" fill="url(#mgBody)"/>' +
      '<path d="M62 62 C78 50 96 54 106 66 C96 78 84 92 74 102 C60 96 54 82 56 72 Z" fill="url(#mgWing)" opacity=".95"/>' +
      '<path d="M108 66 C124 52 150 46 162 52 C152 62 138 72 126 78 Z" fill="#2f2029"/>' +
      '<path d="M163 47 L181 52 L164 59 Z" fill="#b08d57"/>' +
      '<path d="M166 47 L181 52" stroke="#e0c48c" stroke-width="1" stroke-linecap="round"/>' +
      '<circle class="eye" cx="152" cy="53" r="3.1" fill="#c82020"/>' +
      '<circle cx="152" cy="53" r="1.1" fill="#ffb0a0"/>' +
      '<path d="M66 118 L62 136 M84 120 L88 138 M104 114 L109 133" stroke="#0a0707" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M62 136 L54 139 M88 138 L96 140 M109 133 L117 136" stroke="#0a0707" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M30 94 L14 86 M33 101 L16 100" stroke="#b08d57" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M118 110 C128 116 138 118 150 115" stroke="#5c1010" stroke-width="1.2" opacity=".8"/>' +
      '<path d="M150 115 L150 121" stroke="#8f1414" stroke-width="2.4" stroke-linecap="round"/>' +
      '</svg></div>';
  }

  function renderTitle() {
    MG.setTheme('title');
    const shell = document.querySelector('.shell');
    if (shell) shell.classList.remove('wide-reader');
    const p = MG.progress();
    const hasSave = MG.hasAuto();
    document.getElementById('main').innerHTML =
      '<div class="paper title-screen">' +
      '<div class="title-art"><div class="halo"></div>' +
      magpieSVG() +
      '<h1 class="title-main"><span class="drip">喜鹊谜案</span></h1>' +
      '<div class="title-sub">七 声 秘 密</div>' +
      '<div class="title-rule"><i></i><b>✦</b><i></i></div>' +
      '<div class="title-blurb">一部缺了最后一章的手稿。<br>一场被写成自杀的坠楼。<br>一桩隔了二十七年的旧账。<br>编辑沈知夏决定：无论用什么办法，读完这本书。</div>' +
      '<div class="title-seal">七</div>' +
      '</div>' +
      '<div class="title-menu">' +
      '<div class="menu-label">完 全 版 · 四 十 一 节 · 全 案 红 线</div>' +
      (hasSave
        ? '<button class="menu-btn primary" id="tContinue">继续上次进度<span class="sub">' + esc(resumeLabel()) + '</span></button>' +
        '<button class="menu-btn" id="tNew">重新翻开这本书<span class="sub">新游戏 · 保留成就与图鉴</span></button>'
        : '<button class="menu-btn primary" id="tNew">翻开这本书<span class="sub">新游戏</span></button>') +
      '<button class="menu-btn ghosty" id="tLoad">读取存档<span class="sub">三个存档位 · 存档码</span></button>' +
      (window.NGPLUS && NGPLUS.available() ? '<button class="menu-btn ghosty" id="tNG">第二遍 · 导演剪辑<span class="sub">继承结论 · 旁白 · 删除场景</span></button>' : '') +
      '<button class="menu-btn ghosty" id="tSet">设置<span class="sub">音效 · 打字机 · 动画</span></button>' +
      '<button class="menu-btn ghosty" id="tGallery">结局图鉴<span class="sub">' + p.endings + ' / ' + p.totalEndings + ' 已见证</span></button>' +
      '<button class="menu-btn ghosty" id="tArt">画册<span class="sub">程序化油画 · 随进度解锁</span></button>' +
      '<button class="menu-btn ghosty" id="tAbout">关于这本书<span class="sub">制作与致敬</span></button>' +
      '<div class="title-stats">' +
      '<div><b>' + p.clues + '</b><span>线索 / ' + p.totalClues + '</span></div>' +
      '<div><b>' + p.ach + '</b><span>成就 / ' + p.totalAch + '</span></div>' +
      '<div><b>' + p.endings + '</b><span>结局 / ' + p.totalEndings + '</span></div>' +
      '</div>' +
      '<div class="title-credit">灵感致敬 安东尼·霍洛维茨《喜鹊谋杀案》<br>本作剧情、人物与谜题均为独立创作</div>' +
      '</div></div>';

    const startNew = function () {
      if (hasSave && !confirm('重新开始会覆盖当前自动存档（成就与结局图鉴保留）。确定吗？')) return;
      const hadEnd = Object.keys(MG.meta.ends || {}).length > 0;
      MG.startNew();
      if (hadEnd) MG.unlockAch('reread');
      MG.AUD.sfx('page');
    };
    const bc = document.getElementById('tContinue');
    if (bc) bc.onclick = function () {
      resumeGame();
    };
    document.getElementById('tNew').onclick = startNew;
    document.getElementById('tLoad').onclick = openSlots;
    const tng = document.getElementById('tNG');
    if (tng) tng.onclick = openNGPlus;
    document.getElementById('tSet').onclick = openSettings;
    document.getElementById('tGallery').onclick = openEnds;
    document.getElementById('tArt').onclick = openGallery;
    document.getElementById('tAbout').onclick = openAbout;
    if (window.LIVEART) LIVEART.title();
    MG.AUD.sfx('page');
  }

  function resumeLabel() {
    if (!MG.hasAuto()) return '尚未开始';
    const S = MG.state;
    return (CHAPTERS[S.chapter] ? (CHAPTERS[S.chapter].actTitle || '第 ' + (S.chapter + 1) + ' 章') : '继续');
  }

  let resumeScreen = null;

  function resumeGame() {
    if (resumeScreen === 'ending' || MG.state.ended) { MG.go('ending'); return; }
    if (resumeScreen === 'map') { MG.go('map'); return; }
    if (resumeScreen === 'scene') { MG.go('scene'); return; }
    MG.go('chapter', { chapter: MG.state.chapter || 0 });
  }

  /* ---------------- 章节 ---------------- */
  function renderChapter(i) {
    const ch = CHAPTERS[i];
    if (!ch) { MG.go('title'); return; }
    if (ch.act >= 10 && !MG.flag('reader')) {
      MG.setTheme('real');
      document.getElementById('main').innerHTML =
        '<div class="paper chapter"><div class="kicker">第七个读者 · 未开始</div><h2>读书会还没开始</h2>' +
        '<p class="note">第七期读书会，在《鹊桥》出版一年之后。\n先在书中书里走到「桥下」，让那本书真正出版。</p>' +
        '<div class="actions"><button class="btn" id="backHome">回到封面</button>' +
        '<button class="btn ghost small" id="backChapters">章节列表</button></div></div>';
      document.getElementById('backHome').onclick = function () { MG.go('title'); };
      document.getElementById('backChapters').onclick = openChapters;
      return;
    }
    if (window.SAVE2) SAVE2.maybeAuto('ch:' + i);
    if (ch.act >= 8 && !MG.flag('past')) {
      MG.setTheme('old');
      document.getElementById('main').innerHTML =
        '<div class="paper chapter"><div class="kicker">书中书 · 未翻开</div><h2>这一页还没翻</h2>' +
        '<p class="note">《鹊桥》夹在铁盒最底下。\n先走完二〇二四年的后日谈，再回来读它。</p>' +
        '<div class="actions"><button class="btn" id="backHome">回到封面</button>' +
        '<button class="btn ghost small" id="backChapters">章节列表</button></div></div>';
      document.getElementById('backHome').onclick = function () { MG.go('title'); };
      document.getElementById('backChapters').onclick = openChapters;
      return;
    }
    if (ch.act >= 6 && !MG.flag('after')) {
      MG.setTheme('book');
      document.getElementById('main').innerHTML =
        '<div class="paper chapter"><div class="kicker">后日谈 · 未解锁</div><h2>这一页还没写</h2>' +
        '<p class="note">后日谈要在真相之后才会出现。\n先在终章指认凶手，抵达「双书」结局，再回来。</p>' +
        '<div class="actions"><button class="btn" id="backHome">回到封面</button>' +
        '<button class="btn ghost small" id="backChapters">章节列表</button></div></div>';
      document.getElementById('backHome').onclick = function () { MG.go('title'); };
      document.getElementById('backChapters').onclick = openChapters;
      return;
    }
    MG.setTheme(MG.themeFor(ch.layer));
    const S = MG.state;
    if (i > (S.maxChapter || 0)) S.maxChapter = i;
    (ch.unlock || []).forEach(function (f) { MG.setFlag(f); });
    if (ch.mainEnd) MG.unlockAch('chapters');
    if (ch.act >= 6) { MG.setFlag('after'); MG.unlockAch('return24'); }
    if (ch.act >= 8) { MG.setFlag('past'); MG.unlockAch('past'); }
    if (ch.act >= 10) { MG.setFlag('reader'); MG.unlockAch('reader25'); }
    if (ch.layer === 'old') MG.unlockAch('act3');
    if (ch.accuse) S.accuseMode = 'main';
    if (ch.accuse2) S.accuseMode = 'after';
    if (ch.accuse3) S.accuseMode = '1947';
    if (ch.accuse4) S.accuseMode = '2025';

    if (ch.interlude) { renderInterlude(ch); return; }

    const missing = (ch.requireClues || []).filter(function (c) { return !MG.hasClue(c); });
    const solvedPz = ch.puzzle && MG.solved(ch.puzzle.id);
    const act = ACTS[ch.act] || {};
    const artSrc = ch.art || act.art;
    const artHtml = (MG.settings.art && artSrc)
      ? '<div class="chapter-art"><img src="' + esc(artSrc) + '" alt="">' +
      '<span class="frameline">第 ' + (i + 1) + ' 节</span>' +
      '<span class="cap">' + esc(ch.title || act.name || '') + '</span></div>'
      : '';
    if (ch.act === 4 && !MG.flag('entered_nightmare')) {
      MG.setFlag('entered_nightmare');
      MG.unlockAch('nightmare');
      setTimeout(function () { MG.scare('assets/img/corridor.jpg', 520); }, 260);
      setTimeout(function () { MG.whisper('……沈知夏。'); }, 1100);
    }
    const main = document.getElementById('main');
    main.innerHTML =
      '<div class="paper chapter" id="chPaper">' +
      artHtml +
      '<div class="kicker">' + esc(ch.actTitle || '') + '</div>' +
      '<h2>' + esc(ch.title) + '</h2>' +
      (ch.sub ? '<div class="actline">' + esc(ch.sub) + '</div>' : '') +
      '<div class="reader-bar" id="readerBar">' +
        '<span class="rb-label">阅读</span>' +
        '<button class="rb-btn" id="rbFontDown" title="缩小字号">A−</button>' +
        '<button class="rb-btn" id="rbFontUp" title="放大字号">A＋</button>' +
        '<b class="rb-val" id="rbFontVal">' + (MG.settings.fontScale || 100) + '%</b>' +
        '<i class="rb-sep"></i>' +
        '<button class="rb-btn" id="rbLineDown" title="减小行距">行距−</button>' +
        '<button class="rb-btn" id="rbLineUp" title="增大行距">行距＋</button>' +
        '<b class="rb-val" id="rbLineVal">' + (MG.settings.readerLine || 2.02).toFixed(1) + '</b>' +
        '<i class="rb-sep"></i>' +
        '<button class="rb-btn ' + (MG.settings.readerWide ? 'on' : '') + '" id="rbWide">宽幅</button>' +
        '<button class="rb-btn ' + (((MG.meta.bookmarks || []).indexOf(i) >= 0) ? 'on' : '') + '" id="rbMark">' +
          (((MG.meta.bookmarks || []).indexOf(i) >= 0) ? '★ 已书签' : '☆ 书签') + '</button>' +
      '</div>' +
      '<div class="paras" id="chParas">' + paras(ch.paras) + '</div>' +
      (MG.settings.annotations && ch.annotation ? '<p class="annotation">' + esc(ch.annotation) + '</p>' : '') +
      (ch.puzzle && !solvedPz && !missing.length ? '<div id="puzzleBox"></div>' :
        (ch.puzzle && solvedPz ? '<div class="feedback ok" style="margin-top:20px">✓ 谜题已解开 · ' + esc(ch.puzzle.title.replace('谜题 · ', '')) + '</div>' : '')) +
      '<div id="chActions"></div>' +
      '</div>';

    (ch.paras || []).forEach(function (p) {
      if (typeof p === 'string') MG.log(p, '第 ' + (i + 1) + ' 章');
      else if (p.quote) MG.log(Array.isArray(p.quote) ? p.quote.join('') : p.quote, '引文');
      else if (p.letter) MG.log(p.letter, '信');
    });

    const paper = document.getElementById('chPaper');
    if (paper && MG.settings.readerLine) paper.style.setProperty('--reader-line', String(MG.settings.readerLine));
    if (paper) paper.style.setProperty('--reader-font', ((MG.settings.fontScale || 100) / 100 * 18).toFixed(1) + 'px');
    if (paper) paper.onclick = function (e) {
      if (e.target.closest('button, input, .puzzle, .opt, select, textarea')) return;
      finishType();
    };
    typewrite(paper);
    const shell = document.querySelector('.shell');
    if (shell) shell.classList.toggle('wide-reader', !!MG.settings.readerWide);
    const rbFontDown = document.getElementById('rbFontDown');
    if (rbFontDown) {
      const applyFont = function (v) {
        const n = Math.max(85, Math.min(135, v));
        MG.setSetting('fontScale', n);
        if (window.A11Y) A11Y.setFont(n);
        paper.style.setProperty('--reader-font', (n / 100 * 18).toFixed(1) + 'px');
        const el = document.getElementById('rbFontVal');
        if (el) el.textContent = n + '%';
      };
      rbFontDown.onclick = function () { applyFont((MG.settings.fontScale || 100) - 5); };
      document.getElementById('rbFontUp').onclick = function () { applyFont((MG.settings.fontScale || 100) + 5); };
      const applyLine = function (v) {
        const n = Math.max(1.7, Math.min(2.6, Math.round(v * 10) / 10));
        MG.setSetting('readerLine', n);
        paper.style.setProperty('--reader-line', String(n));
        const el = document.getElementById('rbLineVal');
        if (el) el.textContent = n.toFixed(1);
      };
      document.getElementById('rbLineDown').onclick = function () { applyLine((MG.settings.readerLine || 2.02) - .1); };
      document.getElementById('rbLineUp').onclick = function () { applyLine((MG.settings.readerLine || 2.02) + .1); };
      document.getElementById('rbWide').onclick = function () {
        MG.setSetting('readerWide', !MG.settings.readerWide);
        shell.classList.toggle('wide-reader', !!MG.settings.readerWide);
        this.classList.toggle('on', !!MG.settings.readerWide);
        MG.AUD.sfx('click');
      };
      document.getElementById('rbMark').onclick = function () {
        if (!Array.isArray(MG.meta.bookmarks)) MG.meta.bookmarks = [];
        const at = MG.meta.bookmarks.indexOf(i);
        if (at >= 0) MG.meta.bookmarks.splice(at, 1); else MG.meta.bookmarks.push(i);
        MG.saveMeta();
        const on = MG.meta.bookmarks.indexOf(i) >= 0;
        this.classList.toggle('on', on);
        this.textContent = on ? '★ 已书签' : '☆ 书签';
        MG.AUD.sfx(on ? 'ok' : 'click');
      };
    }

    const actions = document.getElementById('chActions');
    if (missing.length) {
      renderGate(actions, ch, missing);
      return;
    }
    if (ch.accuse || ch.accuse2 || ch.accuse3 || ch.accuse4) {
      actions.innerHTML = '<div class="actions"><button class="btn" id="btnAccuse">写 下 结 论</button>' +
        '<button class="btn ghost small" id="btnMapLast">再查一查</button></div>';
      document.getElementById('btnAccuse').onclick = function () {
        MG.AUD.sfx('whoosh');
        S.accuseMode = ch.accuse4 ? '2025' : ch.accuse3 ? '1947' : ch.accuse2 ? 'after' : 'main';
        MG.go('ending', { accused: 'pending', ended: null, accuseMode: S.accuseMode });
      };
      document.getElementById('btnMapLast').onclick = function () { openMapSelect(); };
      return;
    }
    if (ch.puzzle && !solvedPz) {
      renderPuzzleBox(ch.puzzle, actions);
      return;
    }
    if (ch.choices && S.choiceMade['c' + i] === undefined) {
      renderChoices(ch.choices, i, actions);
      return;
    }
    if (ch.choices && S.choiceMade['c' + i] !== undefined) {
      const c = ch.choices[S.choiceMade['c' + i]];
      actions.innerHTML = '<div class="reply">' + c.reply.map(function (r) { return '<p>' + esc(r) + '</p>'; }).join('') + '</div><div class="actions" id="afterChoice"></div>';
      renderNextButtons(document.getElementById('afterChoice'), ch, i);
      return;
    }
    renderNextButtons(actions, ch, i);
  }

  function renderGate(box, ch, missing) {
    const names = missing.map(function (id) { return '「' + (CLUES[id] ? CLUES[id].t : id) + '」'; }).join('、');
    box.innerHTML =
      '<div class="puzzle" style="border-color:rgba(168,135,78,.45)">' +
      '<h3><span class="pzicon">⚿</span>还差一步</h3>' +
      '<p style="font-size:14.5px;line-height:2">这一章要等 ' + esc(names) + ' 到手，才写得下去。</p>' +
      '<p style="font-size:13px;line-height:2;color:var(--warn)">' + esc(ch.lockHint || '回到地图，再找一找。') + '</p>' +
      '<div class="actions"><button class="btn small" id="gateMap">打开地图</button>' +
      '<button class="btn ghost small" id="gateClues">翻开线索本</button>' +
      '<button class="btn ghost small" id="gateChapters">回到章节</button></div></div>';
    document.getElementById('gateMap').onclick = openMapSelect;
    document.getElementById('gateClues').onclick = openClues;
    document.getElementById('gateChapters').onclick = openChapters;
  }

  function renderPuzzleBox(p, actions) {
    let holder = document.getElementById('puzzleBox');
    if (!holder) {
      holder = document.createElement('div');
      holder.id = 'puzzleBox';
      actions.parentNode.insertBefore(holder, actions);
    }
    PUZZLE.render(p, holder, function () {
      renderChapter(MG.state.chapter);
    });
    actions.innerHTML = '<div style="font-size:11.5px;color:var(--ink-dim);letter-spacing:1px;margin-top:18px">解开谜题后，故事会继续。</div>';
  }

  function renderChoices(choices, i, box) {
    const S = MG.state;
    box.innerHTML = '<div class="choice-intro">—— 你 的 选 择 ——</div><div class="choices">' +
      choices.map(function (c, k) {
        return '<button class="opt" data-i="' + k + '">' + esc(c.t) + '</button>';
      }).join('') + '</div>';
    MG.$$('.opt', box).forEach(function (b) {
      b.onclick = function () {
        const k = +b.dataset.i;
        const c = choices[k];
        S.choiceMade['c' + i] = k;
        MG.setFlag(c.set);
        if (c.set === 'answered') MG.unlockAch('answered');
        if (c.set === 'hush') MG.unlockAch('hush');
        if (c.clue) MG.addClue(c.clue);
        MG.recordChoice('ch' + i, k);
        MG.AUD.sfx('page');
        MG.save(true);
        MG.log('【抉择】' + c.t, '你的选择');
        const parent = box;
        parent.innerHTML = '<div class="reply">' + c.reply.map(function (r) { return '<p>' + esc(r) + '</p>'; }).join('') +
          '</div><div class="actions" id="afterChoice"></div>';
        renderNextButtons(document.getElementById('afterChoice'), CHAPTERS[i], i);
      };
    });
  }

  function renderNextButtons(box, ch, i) {
    if (!box) return;
    let html = '';
    if (ch.explore) html += '<button class="btn" id="btnExplore">' + (ch.explore === 'old' ? '走进一九八四 · 地图' : '勘查' + (MAPS[ch.explore] ? MAPS[ch.explore].name : '现场') + ' · 地图') + '</button>';
    const last = i >= CHAPTERS.length - 1;
    html += '<button class="btn ' + (ch.explore ? 'ghost' : '') + '" id="btnNext">' + (last ? '写下结论 →' : '继续 →') + '</button>';
    if (i > 0) html += '<button class="btn ghost small" id="btnBackCh">上一章</button>';
    box.innerHTML = html;
    if (ch.explore) document.getElementById('btnExplore').onclick = function () {
      MG.AUD.sfx('whoosh');
      MG.gotoMap(ch.explore);
    };
    document.getElementById('btnNext').onclick = function () {
      MG.AUD.sfx('page');
      if (last) MG.go('ending', { accused: 'pending', ended: null });
      else {
        const nx = i + 1;
        MG.transition(CHAPTERS[nx].actTitle || '', CHAPTERS[nx].title || '', function () {
          MG.nextChapter();
        });
      }
    };    const bb = document.getElementById('btnBackCh');
    if (bb) bb.onclick = function () { MG.gotoChapter(i - 1); };
    if (MG.state.director && window.NGPLUS) {
      const note = NGPLUS.directorNote(ch.act);
      const paper = document.querySelector('#main .chapter');
      if (note && paper) {
        const div = document.createElement('div');
        div.className = 'director-note';
        div.innerHTML = '<b>导演旁白</b><span>' + esc(note) + '</span>';
        paper.appendChild(div);
      }
    }
    if (window.I18N && I18N.getLang() === 'en') {
      const sum = I18N.summary(i);
      const paper = document.querySelector('#main .chapter');
      if (sum && paper) {
        const div = document.createElement('div');
        div.className = 'en-guide';
        div.innerHTML = '<b>English guide</b><span>' + esc(sum) + '</span>';
        paper.appendChild(div);
      }
    }
    if (window.LIVEART) LIVEART.chapter(ch);
    const artEl = document.querySelector('.chapter-art');
    if (artEl) {
      artEl.onclick = function () { openImageView('ch' + i); };
      const nextCh = CHAPTERS[i + 1];
      if (nextCh && nextCh.art) { const pre = new Image(); pre.src = nextCh.art; }
    }
  }

  function renderInterlude(ch) {
    MG.setTheme(ch.act === 10 ? 'real' : ch.act === 8 ? 'old' : ch.act === 6 ? 'real' : ch.act === 3 ? 'real' : ch.act === 2 ? 'old' : ch.act === 1 ? 'real' : 'book');
    const act = ACTS[ch.act] || ACTS[1];
    const title = ch.act === 10 ? '二〇二五' : ch.act === 8 ? '一九四七' : ch.act === 6 ? '二〇二四' : ch.act === 3 ? '醒' : ch.act === 2 ? '旧 档' : '书 外';
    const sub = ch.act === 10 ? '青梧镇 · 图书馆' : ch.act === 8 ? '鹊桥镇 · 断桥' : ch.act === 6 ? '十三年后 · 青梧镇' : ch.act === 3 ? '听鹊轩 · 03:33' : ch.act === 2 ? '一九八四 · 青梧镇' : '二〇一一 · 听鹊轩';
    const body = ch.act === 10
      ? '《鹊桥》出版一年后，青梧镇图书馆重新开了门。\n旧粮仓改成阅览室，七把椅子，七盏灯。\n第七期读书会，第七个读者叫沈晚。\n她在邀请函背面写：「沈老师，我找到了一页不是印出来的纸。」'
      : ch.act === 8
        ? '二〇二四年的铁盒最底下，压着一本更旧的手稿。\n封皮上写着「鹊桥」，扉页写着「民国三十六年，何鹊记」。\n何鹊，就是阿鹊。何秀云的母亲。\n你翻开第一页。雨声从纸里落下来。'
        : ch.act === 6
          ? '十三年后，青梧镇要修水库。\n梧桐巷13号在拆迁名单上，施工队已经进场。\n一个叫陈默的工头给你寄来一页纸，纸上有何秀云的字。\n你把那页纸放进包里，买了一张回青梧镇的票。'
          : ch.act === 3
            ? '你从一九八四年的雨里抬起头。窗外的天已经黑透了，手边的茶凉成一块铁。\n你把最后一章压在枕头底下，和衣躺下。\n三点三十三分，你被翻书的声音吵醒。'
            : ch.act === 2
              ? '你把手稿翻到最后一页。在「一九八四年」五个字下面，岳鸣山画了一条很轻的线。\n现在你知道了：这本书不是一本。它是两本，一本压着另一本。'
              : '书里的白羽停在最要紧的一句话上。书外，一个四十六岁的老人从阳台上落下去。\n你合上手稿，听见自己的心跳。这不是一本书的结局，这是一封遗书的开头。';
    document.getElementById('main').innerHTML =
      '<div class="paper interlude">' +
      '<div class="act-no">' + esc(act.no) + ' · ' + esc(ch.title) + '</div>' +
      '<h2>' + esc(title) + '</h2>' +
      '<div class="isub">' + esc(sub) + '</div>' +
      '<div class="irule"></div>' +
      '<p style="white-space:pre-line">' + esc(body) + '</p>' +
      '<div class="actions center" style="margin-top:28px"><button class="btn" id="btnNext">继续 →</button></div>' +
      '</div>';
    document.getElementById('btnNext').onclick = function () {
      MG.AUD.sfx('page');
      MG.transition('', '', function () { MG.nextChapter(); });
    };
    MG.log(body, '幕间');
  }

  /* ---------------- 地图 ---------------- */
  const ROOM_TAGS = { locked: '⚿ 未解锁', done: '已勘查', open: '可进入' };

  function roomLocked(kind, id, sc) {
    if (sc.needItem && !MG.hasItem(sc.needItem)) return true;
    if (sc.locked && !(sc.needItem && MG.hasItem(sc.needItem))) return true;
    if (sc.needChapter && (MG.state.maxChapter || 0) < sc.needChapter) return true;
    if (sc.needClue && !MG.hasClue(sc.needClue)) return true;
    return false;
  }

  /* 由场景坐标生成建筑平面图：墙、门洞、家具、图签、指北针、比例尺 */
  function floorPlanSvg(kind, map, scenes, ids) {
    const W = 1000, H = 600;
    const rs = ids.map(function (id) {
      const s = scenes[id];
      return { id: id, x: s.x * 10, y: s.y * 6, w: s.w * 10, h: s.h * 6, name: s.name, person: s.person };
    });
    const minX = Math.min.apply(null, rs.map(function (r) { return r.x; }));
    const maxX = Math.max.apply(null, rs.map(function (r) { return r.x + r.w; }));
    const minY = Math.min.apply(null, rs.map(function (r) { return r.y; }));
    const maxY = Math.max.apply(null, rs.map(function (r) { return r.y + r.h; }));
    const bx = Math.max(24, minX - 22), by = Math.max(24, minY - 22);
    const bw = Math.min(W - 48, maxX - minX + 44), bh = Math.min(H - 120, maxY - minY + 44);

    let fills = '', walls = '', doors = '', furn = '';
    rs.forEach(function (r) {
      fills += '<rect class="fp-room' + (r.person ? ' person' : '') + '" x="' + r.x + '" y="' + r.y +
        '" width="' + r.w + '" height="' + r.h + '"/>';
      walls += '<rect class="fp-room-line" x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '"/>' +
        '<rect class="fp-room-line2" x="' + (r.x + 3) + '" y="' + (r.y + 3) + '" width="' + Math.max(1, r.w - 6) +
        '" height="' + Math.max(1, r.h - 6) + '"/>';
      const dw = Math.min(26, r.w * .18), dx = r.x + r.w / 2 - dw / 2, dy = r.y + r.h;
      doors += '<line class="fp-door-gap" x1="' + dx + '" y1="' + dy + '" x2="' + (dx + dw) + '" y2="' + dy + '"/>' +
        '<path class="fp-door-arc" d="M' + dx + ' ' + dy + ' a ' + dw + ' ' + dw + ' 0 0 1 ' + dw + ' ' + (-dw) + '"/>';
      if (r.w > 70 && r.h > 40) {
        furn += '<rect class="fp-furn" x="' + (r.x + 8) + '" y="' + (r.y + r.h - 15) + '" width="' +
          Math.min(46, r.w * .3) + '" height="7" rx="1"/>' +
          '<circle class="fp-furn-dot" cx="' + (r.x + r.w - 13) + '" cy="' + (r.y + 13) + '" r="2.2"/>';
      }
    });

    return '<svg class="fp-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><pattern id="fpGrid" width="20" height="20" patternUnits="userSpaceOnUse">' +
      '<path d="M20 0H0V20" fill="none" stroke="rgba(190,158,96,.12)" stroke-width=".6"/></pattern></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#fpGrid)"/>' +
      '<rect class="fp-outline" x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '"/>' +
      '<rect class="fp-outline2" x="' + (bx + 5) + '" y="' + (by + 5) + '" width="' + (bw - 10) + '" height="' + (bh - 10) + '"/>' +
      '<g class="fp-fills">' + fills + '</g><g class="fp-walls">' + walls + '</g>' +
      '<g class="fp-doors">' + doors + '</g><g class="fp-furniture">' + furn + '</g>' +
      '<g class="fp-north" transform="translate(942,48)"><circle r="20"/><path d="M0 -14 L7 9 L0 5 L-7 9 Z"/>' +
      '<text y="-28" text-anchor="middle">N</text></g>' +
      '<g class="fp-scale" transform="translate(42,' + (H - 38) + ')"><line x1="0" y1="0" x2="120" y2="0"/>' +
      '<line x1="0" y1="-4" x2="0" y2="4"/><line x1="60" y1="-4" x2="60" y2="4"/><line x1="120" y1="-4" x2="120" y2="4"/>' +
      '<text x="0" y="15">0</text><text x="55" y="15">5</text><text x="112" y="15">10m</text></g>' +
      '<g class="fp-title"><rect x="' + (W - 270) + '" y="' + (H - 82) + '" width="236" height="58"/>' +
      '<text class="t1" x="' + (W - 256) + '" y="' + (H - 58) + '">' + esc(map.name) + ' · 平面图</text>' +
      '<text class="t2" x="' + (W - 256) + '" y="' + (H - 40) + '">PLAN 1:100 · 青梧镇 · 二〇二六</text></g>' +
      '</svg>';
  }

  function renderMap(kind) {
    kind = kind || MG.state.map || 'book';
    MG.state.map = kind;
    const map = MAPS[kind];
    if (!map) { MG.go('chapter'); return; }
    if (!MG.flag(map.flag)) {
      document.getElementById('main').innerHTML = '<div class="paper chapter"><div class="kicker">地图</div><h2>' + esc(map.name) + '</h2>' +
        '<p class="note">这张地图还没有向你打开。继续读下去，它会自己出现。</p><div class="actions"><button class="btn" id="lmBack">回到正文章</button></div></div>';
      document.getElementById('lmBack').onclick = function () { MG.go('chapter'); };
      return;
    }
    MG.setTheme(map.theme);
    const scenes = SCENES[kind];
    const ids = Object.keys(scenes);
    const view = MG.settings.mapview || (MG.settings.floorplan === false ? 'oil' : 'plan');
    const floor = view === 'plan';
    const isIso = view === 'iso';
    const done = ids.filter(function (id) { return MG.sceneDone(kind, id); }).length;
    const rooms = ids.map(function (id, idx) {
      const sc = scenes[id];
      const locked = roomLocked(kind, id, sc);
      const isDone = MG.sceneDone(kind, id);
      const tag = locked ? ROOM_TAGS.locked : isDone ? ROOM_TAGS.done : ROOM_TAGS.open;
      return '<div class="room ' + (locked ? 'locked ' : '') + (isDone ? 'done ' : '') + (sc.person ? 'person ' : '') + '" ' +
        'style="left:' + sc.x + '%;top:' + sc.y + '%;width:' + sc.w + '%;height:' + sc.h + '%" ' +
        'data-id="' + id + '" role="button" tabindex="' + (locked ? -1 : 0) + '" aria-label="' + esc(sc.name) + '">' +
        '<div class="rnum">' + (idx + 1 < 10 ? '0' : '') + (idx + 1) + '</div>' +
        '<div class="rname">' + esc(sc.name) + '</div>' +
        '<div class="rtag">' + tag + '</div>' +
        (!locked && !isDone && sc.person ? '<div class="rdot"></div>' : '') +
        '</div>';
    }).join('');

    const tabs = Object.keys(MAPS).map(function (k) {
      const m = MAPS[k];
      const unlocked = MG.flag(m.flag);
      const total = Object.keys(SCENES[k] || {}).length;
      const got = MG.sceneProgress(k);
      return '<button class="maptab ' + (k === kind ? 'on' : '') + (unlocked ? '' : ' locked') + '" data-map="' + k + '" ' +
        (unlocked ? '' : 'disabled') + '>' + esc(m.name) + '<span class="cnt">' + got + '/' + total + '</span></button>';
    }).join('');
    const modeBtns = [['plan', '平 面 图'], ['iso', '等 距 现 场'], ['oil', '油 画']].map(function (v) {
      return '<button class="map-modebtn ' + (view === v[0] ? 'on' : '') + '" data-view="' + v[0] + '">' + v[1] + '</button>';
    }).join('');
    const isoRooms = ids.map(function (id) {
      const sc = scenes[id];
      return { id: id, name: sc.name, x: sc.x, y: sc.y, w: sc.w, h: sc.h, person: !!sc.person, locked: roomLocked(kind, id, sc), done: MG.sceneDone(kind, id) };
    });

    document.getElementById('main').innerHTML =
      '<div class="paper map-view">' +
      (view === 'oil' && MG.settings.art && map.art
        ? '<div class="map-art"><img src="' + esc(map.art) + '" alt="" onerror="this.parentNode.classList.add(\'noimg\')"></div>'
        : (view === 'oil' ? '<div class="map-art off"><span>插画已关闭</span><button class="btn tiny ghost" id="mapArtOn">打开插画</button></div>' : '')) +
      '<div class="kicker">' + esc(map.layer) + ' —— <button class="backlink" id="mapBack">回到正文章</button>' +
      '<span class="map-modes">' + modeBtns + '</span></div>' +
      '<h2>' + esc(map.title) + '</h2>' +
      '<p style="font-size:14px;line-height:2;color:var(--ink-soft);max-width:640px">' + esc(map.intro) + '</p>' +
      '<div class="maptabs">' + tabs + '</div>' +
      '<div class="mapwrap"><div class="map ' + (floor ? 'floorplan' : (isIso ? 'isoview' : '')) + '">' +
      (floor ? floorPlanSvg(kind, map, scenes, ids) : '') +
      (isIso ? '<div class="iso-host"><canvas id="isoCanvas" class="iso-canvas"></canvas>' +
        '<div class="iso-tools"><button data-iso="in" title="放大">＋</button><button data-iso="out" title="缩小">－</button>' +
        '<button data-iso="rot" title="旋转 90°">⟲</button><button data-iso="reset" title="复位">⌂</button></div>' +
        '<div class="iso-tip">拖动平移 · 滚轮 / 双指缩放 · 点击房间进入</div></div>' : '') +
      (isIso ? '' : rooms) + '</div></div>' +
      '<div class="map-legend"><span><i>已勘查</i> = 到过这里</span><span><i>⚿</i> = 需要钥匙或读得更远</span><span><i>·</i> 红点 = 有人可以盘问</span></div>' +
      '<div class="map-progress"><span>勘查进度 ' + done + ' / ' + ids.length + '</span><div class="bar"><i style="width:' + (ids.length ? Math.round(done / ids.length * 100) : 0) + '%"></i></div></div>' +
      (MG.hasClue('lastchap') ? '<div class="actions" style="margin-top:22px"><button class="btn gold" id="btnAccuseMap">写 下 结 论</button>' +
        (MG.hasClue('recording') ? '<span style="font-size:11.5px;color:var(--ok);letter-spacing:1px">录音带在手</span>' : '') + '</div>' : '') +
      '</div>';

    if (isoView) { isoView.destroy(); isoView = null; }
    document.getElementById('mapBack').onclick = function () { MG.go('chapter'); };
    MG.$$('.map-modebtn').forEach(function (b) {
      b.onclick = function () {
        MG.setSetting('mapview', b.dataset.view);
        MG.setSetting('floorplan', b.dataset.view === 'plan');
        renderMap(kind);
        MG.toast(b.dataset.view === 'iso' ? '已切换到等距现场。' : (b.dataset.view === 'oil' ? '已切换到油画视图。' : '已切换到平面图。'));
      };
    });
    const mao = document.getElementById('mapArtOn');
    if (mao) mao.onclick = function () {
      MG.setSetting('art', true);
      updateSideArt();
      renderMap(kind);
      MG.toast('已打开油画插画。');
    };
    MG.$$('.maptab').forEach(function (b) {
      b.onclick = function () {
        if (b.classList.contains('locked')) { MG.toast('这张地图还没打开。'); return; }
        MG.AUD.sfx('page');
        MG.go('map', { map: b.dataset.map });
      };
    });

    const enterRoom = function (id) {
      const sc = scenes[id];
      if (!sc) return;
      if (roomLocked(kind, id, sc)) {
        MG.toast(sc.lockText || '这里还进不去。');
        MG.AUD.sfx('bad');
        return;
      }
      MG.AUD.sfx('page');
      MG.gotoScene(kind, id);
    };

    MG.$$('.room').forEach(function (r) {
      r.onclick = function () { enterRoom(r.dataset.id); };
      r.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enterRoom(r.dataset.id); } };
    });

    if (isIso && window.ISO) {
      const cv = document.getElementById('isoCanvas');
      isoView = ISO.mount(cv, {
        rooms: isoRooms,
        theme: map.theme,
        reduceMotion: MG.settings.reduceMotion,
        onSelect: enterRoom
      });
      MG.$$('.iso-tools [data-iso]').forEach(function (b) {
        b.onclick = function () {
          if (!isoView) return;
          if (b.dataset.iso === 'in') isoView.zoomIn();
          else if (b.dataset.iso === 'out') isoView.zoomOut();
          else if (b.dataset.iso === 'rot') isoView.rotate();
          else isoView.reset();
          MG.AUD.sfx('click');
        };
      });
    }
    const acc = document.getElementById('btnAccuseMap');
    if (acc) acc.onclick = function () { MG.AUD.sfx('whoosh'); MG.go('ending', { accused: 'pending', ended: null }); };
  }

  /* ---------------- 场景 ---------------- */
  function renderScene(kind, id) {
    const map = MAPS[kind];
    const sc = SCENES[kind] && SCENES[kind][id];
    if (!map || !sc) { MG.gotoMap(kind); return; }
    if (roomLocked(kind, id, sc)) { MG.toast(sc.lockText || '这里还进不去。'); MG.gotoMap(kind); return; }
    MG.state.map = kind; MG.state.scene = id;
    MG.setTheme(map.theme);
    MG.markExplored(kind, id);
    MG.log('进入 · ' + sc.name, '行踪');

    const ids = Object.keys(SCENES[kind]);
    const no = ids.indexOf(id) + 1;
    const qHtml = sc.questions ? '<div class="qblock" id="qbox"></div>' : '';
    const hotHtml = sc.hot ? '<div class="hots" id="hotbox"></div>' : '';
    const dlg = sc.person ? MG.dialogueOf(sc.person) : null;
    const nNew = dlg ? MG.newTopics(sc.person) : 0;
    const personHtml = dlg
      ? '<button class="scene-person" id="talkBtn">' +
      '<img src="' + esc(dlg.img) + '" alt="">' +
      '<span class="sp-txt"><span class="sp-name">' + esc(dlg.who) +
      (nNew ? '<span class="sp-new">' + nNew + '</span>' : '') + '</span>' +
      '<span class="sp-role">' + esc(dlg.role) + ' · 可以交谈</span></span>' +
      '<span class="sp-go">谈 谈 →</span></button>'
      : '';
    const sceneArt = SCENE_ART[kind + ':' + id];
    const stageArt = sceneArt || map.art;
    const stagePos = sceneArt ? '50% 45%' : sc.x + '% ' + sc.y + '%';
    const stage = MG.settings.art && stageArt
      ? '<div class="scene-stage"><img src="' + esc(stageArt) + '" alt="" style="object-position:' + stagePos + '">' +
      '<span class="ss-cap">' + esc(sc.name) + '</span></div>'
      : '';
    document.getElementById('main').innerHTML =
      '<div class="paper chapter">' +
      stage +
      '<div class="kicker">' + esc(map.layer + ' · ' + map.name) + ' —— <button class="backlink" id="scBack">返回地图</button></div>' +
      '<div class="scene-head"><div><h2>' + esc(sc.name) + '</h2>' +
      '<div class="scene-meta">' + (no < 10 ? '0' : '') + no + ' / ' + ids.length + ' · ' + esc(map.title) + '</div></div></div>' +
      '<div class="paras" style="margin-top:16px">' + paras(sc.body) + '</div>' +
      personHtml + qHtml + hotHtml +
      '<div id="hotPanel" class="hot-panel"></div>' +
      '<div class="actions"><button class="btn ghost small" id="scBack2">返回地图 →</button>' +
      (MG.hasClue('lastchap') ? '<button class="btn ghost small" id="scAccuse">写下结论</button>' : '') + '</div>' +
      '</div>';

    document.getElementById('scBack').onclick = function () { MG.gotoMap(kind); };
    document.getElementById('scBack2').onclick = function () { MG.gotoMap(kind); };
    const tb = document.getElementById('talkBtn');
    if (tb) tb.onclick = function () { openTalk(sc.person); };
    if (kind === 'nightmare' && MG.settings.horrorFx && !MG.flag('whis_' + id)) {
      MG.setFlag('whis_' + id);
      const words = {
        corridor7: '七扇门。你数了两遍，第二遍多了一扇。',
        waxroom: '蜡是温的。',
        mirrorroom: '别回头。',
        childroom: '第七张画上，你站在最右边。',
        stairs13: '第三级。',
        room7: '……你来了。'
      };
      setTimeout(function () { MG.whisper(words[id] || '……'); }, 900);
    }
    const sa = document.getElementById('scAccuse');
    if (sa) sa.onclick = function () { MG.go('ending', { accused: 'pending', ended: null }); };

    if (sc.questions) renderQuestions(document.getElementById('qbox'), sc.questions, sc.person || sc.name);
    if (sc.hot) {
      const box = document.getElementById('hotbox');
      box.innerHTML = sc.hot.map(function (h) {
        const done = !!MG.state.hotDone[h.id];
        const urgent = h.puzzle && !MG.solved(h.puzzle.id);
        return '<button class="hot ' + (done ? 'done ' : '') + (urgent ? 'urgent ' : '') + '" data-id="' + h.id + '">' +
          '<span class="hname"><span class="hi">' + (urgent ? '◆' : '◇') + '</span>' + esc(h.name) + '</span>' +
          '<span class="htag">' + (done ? '已查看' : (h.puzzle ? '有谜题' : '查看')) + '</span></button>';
      }).join('');
      MG.$$('.hot', box).forEach(function (b) {
        b.onclick = function () { openHotspot(kind, id, b.dataset.id); };
      });
    }
  }

  function openHotspot(kind, sid, hid) {
    const sc = SCENES[kind][sid];
    const h = (sc.hot || []).filter(function (x) { return x.id === hid; })[0];
    if (!h) return;
    if (h.needItem && !MG.hasItem(h.needItem)) { MG.toast(h.needText || '你还缺少一样东西。'); MG.AUD.sfx('bad'); return; }
    if (h.needClue && !MG.hasClue(h.needClue)) { MG.toast(h.needText || '你现在还看不懂这个。'); MG.AUD.sfx('bad'); return; }

    MG.markHot(h.id);
    if (h.clue) MG.addClue(h.clue);
    if (h.item) MG.addItem(h.item);
    if (h.flag) MG.setFlag(h.flag);
    MG.log(h.name + '：' + (h.body || []).filter(function (p) { return typeof p === 'string'; }).join(' '), '勘查');
    MG.AUD.sfx('click');

    const panel = document.getElementById('hotPanel');
    let extra = '';
    if (h.questions) extra += '<div class="qblock" id="hqbox"></div>';
    if (h.puzzle && !MG.solved(h.puzzle.id)) extra += '<div id="hpuzzle"></div>';
    if (h.puzzle && MG.solved(h.puzzle.id)) extra += '<div class="feedback ok">✓ 这个谜题已经解开了。</div>';
    if (h.choice && MG.state.choiceMade['h_' + h.id] === undefined) {
      extra += '<div class="choice-intro">—— 做 出 选 择 ——</div><div class="choices" id="hchoice">' +
        h.choice.map(function (c, i) { return '<button class="opt" data-i="' + i + '">' + esc(c.t) + '</button>'; }).join('') + '</div>';
    }
    panel.innerHTML =
      '<div class="paper"><div class="hot-panel-inner">' +
      '<div class="hot-title">' + esc(h.name) + '<button class="close-x hot-close" id="hpClose" aria-label="收起">✕</button></div>' +
      '<div class="paras">' + paras(h.body) + '</div>' + extra +
      '</div></div>' +
      '<div class="actions"><button class="btn ghost small" id="hpBack">收起 ←</button></div>';
    document.getElementById('hpClose').onclick = function () { panel.innerHTML = ''; };
    document.getElementById('hpBack').onclick = function () { panel.innerHTML = ''; };

    if (h.questions) renderQuestions(document.getElementById('hqbox'), h.questions, h.name);
    if (h.puzzle && !MG.solved(h.puzzle.id)) {
      PUZZLE.render(h.puzzle, document.getElementById('hpuzzle'), function () {
        MG.toast('谜题解开 · ' + h.puzzle.title.replace('谜题 · ', ''));
        renderScene(kind, sid);
        setTimeout(function () { openHotspot(kind, sid, hid); }, 120);
      });
    }
    if (h.choice) {
      const cb = document.getElementById('hchoice');
      if (cb) MG.$$('.opt', cb).forEach(function (b) {
        b.onclick = function () {
          const i = +b.dataset.i, c = h.choice[i];
          MG.state.choiceMade['h_' + h.id] = i;
          MG.setFlag(c.set);
          MG.recordChoice('h_' + h.id, i);
          MG.AUD.sfx('page');
          MG.save(true);
          cb.innerHTML = '<div class="reply">' + c.reply.map(function (r) { return '<p>' + esc(r) + '</p>'; }).join('') + '</div>';
        };
      });
    }
    try { panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { }
  }

  /* ---------------- 审问 + 举证 ---------------- */
  function renderQuestions(box, questions, who) {
    if (!box) return;
    const S = MG.state;
    box.innerHTML = '<div class="qblock-title">盘 问 · ' + esc(who) + '</div><div class="qlist" id="qlist"></div>';
    const list = document.getElementById('qlist');
    list.innerHTML = questions.map(function (q, i) {
      const key = who + '#' + i;
      const asked = !!S.asked[key];
      const broken = !!S.liesBroken[key];
      if (asked) {
        return '<div class="qa" data-q="' + i + '">' +
          '<div class="qq">问 · ' + esc(q.q) + '</div>' +
          '<div class="aa">' + esc(q.a) + '</div>' +
          (broken && q.lie ? '<div class="broken"><b>已拆穿：</b>' + esc(q.lie.text) + '</div>' : '') +
          (q.lie && !broken ? '<div class="press-row" data-press="' + i + '"><button class="btn tiny gold" data-press-btn="' + i + '">出示证据</button><span class="tip">他说的不是真话。</span></div>' : '') +
          '</div>';
      }
      return '<button class="qbtn" data-ask="' + i + '">' + esc(q.q) + '</button>';
    }).join('');

    MG.$$('[data-ask]', list).forEach(function (b) {
      b.onclick = function () {
        const i = +b.dataset.ask, q = questions[i], key = who + '#' + i;
        S.asked[key] = true;
        if (q.clue) MG.addClue(q.clue);
        if (q.give) MG.addClue(q.give);
        MG.AUD.sfx('click');
        MG.log('问' + who + '：' + q.q + ' / 答：' + q.a, '盘问');
        MG.save(true);
        MG.checkInterrogation();
        renderQuestions(box, questions, who);
      };
    });
    MG.$$('[data-press-btn]', list).forEach(function (b) {
      b.onclick = function () { openEvidencePick(+b.dataset.pressBtn, questions, who, box); };
    });
    MG.checkInterrogation();
    MG.checkLies();
  }

  function openEvidencePick(qi, questions, who, box) {
    const q = questions[qi];
    const owned = MG.state.clues.slice();
    const cards = owned.map(function (id) {
      const c = CLUES[id] || {};
      return '<button class="clue-card" data-cid="' + esc(id) + '" style="width:100%;text-align:left;cursor:pointer;font-family:inherit;color:inherit">' +
        '<b>' + esc(c.t || id) + '</b><span>' + esc(c.d || '') + '</span></button>';
    }).join('');
    openDrawer(
      '<div class="panel-head"><div><div class="panel-title">出 示 证 据</div>' +
      '<div class="panel-sub">向 ' + esc(who) + ' 出示 · 他刚才说：「' + esc(q.q) + '」</div></div>' +
      '</div>' +
      (owned.length ? cards : '<div class="empty-tip">你手里还没有可以拿出来的东西。</div>') +
      '<div class="actions" style="margin-top:18px"><button class="btn ghost small" data-close="1">再想想</button></div>'
    );
    MG.$$('[data-cid]').forEach(function (b) {
      b.onclick = function () {
        const id = b.dataset.cid;
        const key = who + '#' + qi;
        if (q.lie.need === id) {
          MG.state.liesBroken[key] = true;
          MG.setFlag('lie_' + key);
          MG.addClue(q.lie.reveal, true);
          MG.toast('谎言拆穿 · 获得「' + (CLUES[q.lie.reveal] ? CLUES[q.lie.reveal].t : '新线索') + '」');
          MG.AUD.sfx('ok');
          MG.log('出示证据，拆穿 ' + who + '：' + q.lie.text, '举证');
          MG.save(true);
          MG.checkLies();
          closeDrawer();
          renderQuestions(box, questions, who);
        } else {
          MG.AUD.sfx('bad');
          MG.toast((who || '他') + '看了一眼，把纸推了回来：「这跟我有什么关系？」');
          closeDrawer();
        }
      };
    });
    MG.$$('[data-close]').forEach(function (b) { b.onclick = closeDrawer; });
  }

  /* ---------------- 指认 / 结局 ---------------- */
  function renderEnding() {
    const S = MG.state;
    if (S.accused === 'pending') { renderAccuse(); return; }
    if (!S.ended) { S.accused = 'pending'; renderAccuse(); return; }
    renderEndingScreen();
  }

  function ctx() {
    return {
      flag: function (k) { return MG.flag(k); },
      hasClue: function (id) { return MG.hasClue(id); },
      hasItem: function (id) { return MG.hasItem(id); }
    };
  }

  function renderAccuse() {
    const S = MG.state;
    const mode = S.accuseMode || 'main';
    const past = mode === '1947';
    const after = mode === 'after';
    const reader = mode === '2025';
    MG.setTheme(reader ? 'real' : past ? 'old' : after ? 'real' : 'book');
    const evidence = reader ? EVIDENCE25 : past ? EVIDENCE3 : after ? EVIDENCE2 : EVIDENCE;
    const suspects = reader ? [] : past ? SUSPECTS3 : after ? SUSPECTS2 : SUSPECTS;
    const hasRec = MG.hasClue('recording');
    const cold = MG.hasClue('ledger84') && MG.hasClue('truth84');
    const ev = evidence.map(function (id) {
      const has = MG.hasClue(id);
      return '<div class="ev"><span>' + esc(CLUES[id] ? CLUES[id].t : id) + '</span><i class="' + (has ? 'yes' : 'no') + '">' + (has ? '✓ 已掌握' : '✗ 缺失') + '</i></div>';
    }).join('') + (past || after || reader ? '' :
      '<div class="ev"><span>录音带（第七声）</span><i class="' + (hasRec ? 'yes' : 'no') + '">' + (hasRec ? '✓ 已掌握' : '✗ 缺失') + '</i></div>' +
      '<div class="ev"><span>一九八四年的账与真相</span><i class="' + (cold ? 'yes' : 'no') + '">' + (cold ? '✓ 已掌握' : '✗ 缺失') + '</i></div>');

    const finals = (reader ? FINAL_ACTIONS25 : past ? FINAL_ACTIONS3 : after ? FINAL_ACTIONS2 : FINAL_ACTIONS).filter(function (a) {
      return !a.requireFlag || MG.flag(a.requireFlag);
    });
    document.getElementById('main').innerHTML =
      '<div class="paper chapter">' +
      '<div class="kicker">' + (reader ? '终幕 · 合上书' : past ? '终幕 · 过桥' : after ? '终章其二 · 后记' : '终幕 · 第七声') + ' —— <button class="backlink" id="accBack">再查一查</button></div>' +
      '<h2>' + (reader ? '合上书' : past ? '指认 · 一九四七' : after ? '指认 · 二〇二四' : '指认真凶') + '</h2>' +
      '<div class="paras"><p>' + (reader
        ? '闭馆之后，阅览室只剩七盏灯。周牧坐在第七个座位上，手里转着一枚旧铜扣。'
        : past
          ? '镇公所门口摆了一张桌子。断缆、木料账、阿鹊的画、老鲁的绳，都在桌上。'
          : after ? '十三年后，所有人都在等一个后记。铁盒、录音、页边的字，都在你手里。'
            : '手稿齐了。现在，像白羽那样——把所有人请进大厅，宣布答案。') + '</p>' +
      '<p style="text-indent:0;font-size:14px;color:var(--warn)">' + (reader
        ? '证据决定这本书是合上，还是再翻一页。'
        : past
          ? '你手里的证据，决定这座桥是重修，还是继续塌着。'
          : after ? '证据决定你是在后记里写真相，还是写一个体面的谎。'
            : '你手里的证据，决定结局。十二种结局里有四种，只差一句话。') + '</p></div>' +
      '<div class="evlist">' + ev + '</div>' +
      (!past && !after && !reader && MG.flag('answered') ? '<p class="note">走廊尽头有人在叫你的名字。你已经应过一次了。</p>' : '') +
      (reader
        ? '<p class="note">周牧已经坐在第七个座位上。你不需要再指认谁——只需要决定，要不要把这一页交出去。</p>'
        : '<div class="accuse-grid">' +
        suspects.map(function (s) {
          return '<button class="opt" data-suspect="' + s.id + '"><b>' + esc(s.name) + '</b><span>' + esc(s.desc) + '</span></button>';
        }).join('') +
        '</div>') +
      '<div class="choice-intro">—— 或 者 ——</div>' +
      '<div class="actions">' +
      finals.map(function (a) {
        return '<button class="btn ghost small" data-final="' + a.id + '" title="' + esc(a.desc) + '">' + esc(a.t) + '</button>';
      }).join('') +
      '</div>' +
      '<div class="feedback" id="accFb"></div>' +
      '</div>';

    document.getElementById('accBack').onclick = function () {
      if (reader) MG.gotoMap('library25');
      else if (past) MG.gotoMap('bridge47');
      else if (after) MG.gotoMap('aftermath');
      else MG.go('map', { accused: null });
    };
    MG.$$('[data-suspect]').forEach(function (b) {
      b.onclick = function () {
        const id = b.dataset.suspect;
        const fb = document.getElementById('accFb');
        if (past) {
          if (id === 'lujingyao') {
            S.accused = 'lujingyao';
            showEnding(resolveEnding3('lujingyao', ctx()));
          } else if (id === 'laolu') {
            fb.className = 'feedback bad';
            fb.textContent = '不对。老鲁的绳上有一道新割口，断口是剪的；他认罪，是因为女儿的救命钱。';
            MG.AUD.sfx('bad');
          } else {
            fb.className = 'feedback bad';
            fb.textContent = '不对。断口在水位线以上，缆绳断口朝上。洪水够不着，也扯不出这个方向。';
            MG.AUD.sfx('bad');
          }
          return;
        }
        if (after) {
          if (id === 'han') {
            S.accused = 'han';
            showEnding(resolveEnding2('han', ctx()));
          } else if (id === 'lin') {
            fb.className = 'feedback bad';
            fb.textContent = '不对。她第一个说「这不是失足」，也第一个被停工。把安全员推出去，正好合了别人的意。';
            MG.AUD.sfx('bad');
          } else {
            fb.className = 'feedback bad';
            fb.textContent = '不对。安全扣是剪的，螺丝被松过，陈默的儿子还等着手术费。这不是意外。';
            MG.AUD.sfx('bad');
          }
          return;
        }
        if (id === 'wife') {
          fb.className = 'feedback bad';
          fb.textContent = '不对。她三年没回国，护照记录清清楚楚。你不能因为一个人看起来冷漠，就把她送上法庭。';
          MG.AUD.sfx('bad');
          return;
        }
        if (id === 'jc' || id === 'gu' || id === 'self') {
          S.accused = id;
          const eid = (id === 'jc') ? resolveEnding('jc', ctx()) : resolveEnding(id, ctx());
          showEnding(eid);
        }
      };
    });
    MG.$$('[data-final]').forEach(function (b) {
      b.onclick = function () {
        const id = b.dataset.final;
        if (reader) {
          if (id === 'publish25') {
            const ok = EVIDENCE25.every(function (x) { return MG.hasClue(x); });
            if (!ok) {
              const fb = document.getElementById('accFb');
              fb.className = 'feedback bad';
              fb.textContent = '证据还不够。残页、陆家旧信、周牧的身份——少一样，沈晚就会被说成「读疯了」。';
              MG.AUD.sfx('bad');
              return;
            }
            if (!confirm('把陆敬尧的供词交出去。确定吗？')) return;
            showEnding('e15');
          } else {
            if (!confirm('合上书，让第七个读者成为最后一页。这个选择无法撤销，确定吗？')) return;
            showEnding('e16');
          }
          return;
        }
        if (past) {
          if (id === 'publish47') {
            const ok = EVIDENCE3.every(function (x) { return MG.hasClue(x); });
            if (!ok) {
              const fb = document.getElementById('accFb');
              fb.className = 'feedback bad';
              fb.textContent = '证据还不够。木料账、断缆、阿鹊的证词——少一样，陆敬尧就能把桥说成「自己塌的」。';
              MG.AUD.sfx('bad');
              return;
            }
            if (!confirm('把真相写进书里，交给镇公所。确定吗？')) return;
            showEnding('e13');
          } else {
            if (!confirm('收下封口费，让桥自己塌着。这个选择无法撤销，确定吗？')) return;
            showEnding('e14');
          }
          return;
        }
        if (after) {
          if (id === 'publish') {
            const ok = EVIDENCE2.every(function (x) { return MG.hasClue(x); });
            if (!ok) {
              const fb = document.getElementById('accFb');
              fb.className = 'feedback bad';
              fb.textContent = '证据还不够。页边的字、录音、第四个人的真相——少一样，手稿就会被说成「文学想象」。';
              MG.AUD.sfx('bad');
              return;
            }
            if (!confirm('公开手稿，把铁盒里的东西全部交出去。确定吗？')) return;
            showEnding('e11');
          } else {
            if (!confirm('收下支票，把铁盒沉回水里。这个选择无法撤销，确定吗？')) return;
            showEnding('e12');
          }
          return;
        }
        if (id === 'bribe') {
          if (!confirm('收下支票，把手稿锁进抽屉。这个选择无法撤销，确定吗？')) return;
          showEnding('e7');
        } else if (id === 'answer') {
          if (!confirm('应一声。你已经知道那一声之后是什么了。确定吗？')) return;
          showEnding('e10');
        } else {
          if (!confirm('把手稿投进壁炉。最后一章会永远消失，确定吗？')) return;
          showEnding('e9');
        }
      };
    });
  }

  function showEnding(eid) {
    const S = MG.state;
    S.ended = eid;
    S.accused = S.accused === 'pending' ? null : S.accused;
    MG.seeEnding(eid);
    if (eid === 'e4') MG.unlockAch('e4');
    if (eid === 'e5') MG.unlockAch('e5');
    if (eid === 'e6') MG.unlockAch('e6');
    if (eid === 'e9') MG.unlockAch('e9');
    if (eid === 'e10') MG.unlockAch('e10');
    if (eid === 'e11') MG.unlockAch('e11');
    if (eid === 'e12') MG.unlockAch('e12');
    if (eid === 'e13') MG.unlockAch('e13');
    if (eid === 'e14') MG.unlockAch('e14');
    if (eid === 'e15') MG.unlockAch('e15');
    if (eid === 'e16') MG.unlockAch('e16');
    MG.save(true);
    MG.log('结局 · ' + (ENDINGS[eid] ? ENDINGS[eid].t : eid), '结局');
    MG.AUD.sfx('heart');
    MG.transition('终幕', ENDINGS[eid] ? ENDINGS[eid].t : '', function () { MG.go('ending'); });
  }

  function renderEndingScreen() {
    const S = MG.state;
    const E = ENDINGS[S.ended] || ENDINGS.e1;
    const body = E.body(ctx()).filter(Boolean);
    const p = MG.progress();
    const pastEnd = S.ended === 'e13' || S.ended === 'e14';
    const readerEnd = S.ended === 'e15' || S.ended === 'e16';
    MG.setTheme(readerEnd ? 'real' : pastEnd ? 'old' : S.ended === 'e11' || S.ended === 'e12' ? 'real' : 'book');
    document.getElementById('main').innerHTML =
      '<div class="paper ending">' +
      '<div class="ekicker">' + esc(E.kicker || '') + '</div>' +
      '<h2>' + esc(E.t) + '</h2>' +
      '<div class="etag">' + esc(E.tag || '') + '</div>' +
      '<div class="paras">' + paras(body) + '</div>' +
      '<div class="fin">此 卷 落 幕</div>' +
      '<div class="ending-stats"><span>线索 <b>' + p.clues + '</b>/' + p.totalClues + '</span>' +
      '<span>证物 <b>' + p.items + '</b>/' + p.totalItems + '</span>' +
      '<span>场景 <b>' + p.scenes + '</b>/' + p.totalScenes + '</span>' +
      '<span>结局 <b>' + p.endings + '</b>/' + p.totalEndings + '</span></div>' +
      '<div class="actions center" style="margin-top:28px">' +
      '<button class="btn" id="endAgain">再读一遍</button>' +
      (MG.meta.ends && MG.meta.ends.e6 && !MG.flag('after') ? '<button class="btn gold" id="startAfter">开始后日谈 · 二〇二四</button>' : '') +
      ((S.ended === 'e11' || S.ended === 'e12') && !MG.flag('past') ? '<button class="btn gold" id="startPast">翻开《鹊桥》· 一九四七</button>' : '') +
      (S.ended === 'e13' && !MG.flag('reader') ? '<button class="btn gold" id="startReader">一年后 · 第七个读者</button>' : '') +
      '<button class="btn ghost small" id="endBack">回到指认</button>' +
      '<button class="btn ghost small" id="endGallery">结局图鉴</button>' +
      '<button class="btn ghost small" id="endTitle">回到封面</button>' +
      '</div>' +
      '<div style="margin-top:22px;font-size:11px;color:var(--ink-dim);letter-spacing:1.5px">' +
      (S.ended === 'e6' ? '—— 真结局已达成。后日谈在等你 ——'
        : S.ended === 'e11' || S.ended === 'e12' ? '—— 后日谈 · 落幕。铁盒底下还有一本 ——'
          : pastEnd ? '—— 书中书 · 落幕。一年后，读书会开门 ——'
            : readerEnd ? '—— 第七个读者 · 落幕 ——'
              : '还有别的读法。换一条证据链，再读一遍。') + '</div>' +
      '</div>';
    const afterEnd = S.ended === 'e11' || S.ended === 'e12';
    document.getElementById('endAgain').onclick = function () {
      MG.startNew();
      MG.unlockAch('reread');
    };
    const sa = document.getElementById('startAfter');
    if (sa) sa.onclick = function () {
      MG.setFlag('after');
      MG.unlockAch('return24');
      MG.gotoChapter(25);
    };
    const sp = document.getElementById('startPast');
    if (sp) sp.onclick = function () {
      MG.setFlag('after');
      MG.setFlag('past');
      MG.unlockAch('past');
      MG.gotoChapter(31);
    };
    const sr = document.getElementById('startReader');
    if (sr) sr.onclick = function () {
      MG.setFlag('after');
      MG.setFlag('past');
      MG.setFlag('reader');
      MG.unlockAch('reader25');
      MG.gotoChapter(37);
    };
    document.getElementById('endBack').onclick = function () {
      MG.go('ending', { ended: null, accused: 'pending', accuseMode: readerEnd ? '2025' : pastEnd ? '1947' : afterEnd ? 'after' : 'main' });
    };
    document.getElementById('endGallery').onclick = openEnds;
    document.getElementById('endTitle').onclick = function () { MG.go('title'); };
  }

  /* ---------------- 人物对话 ---------------- */
  let talkWho = null;
  const talkHist = {};

  function talkLine(l) {
    if (typeof l === 'string') return '<div class="talk-line narr">' + esc(l) + '</div>';
    if (l && l.whisper) return '<div class="talk-line whisper">' + esc(l.whisper) + '</div>';
    if (l && l.t) return '<div class="talk-line">' + (l.s ? '<span class="who">' + esc(l.s) + '</span>' : '') + esc(l.t) + '</div>';
    return '';
  }

  function openTalk(who) {
    const d = MG.dialogueOf(who);
    if (!d) return;
    talkWho = who;
    if (!talkHist[who]) {
      talkHist[who] = MG.flag('met_' + who) ? [] : d.intro.slice();
      MG.setFlag('met_' + who);
    }
    renderTalk();
    const el = document.getElementById('talk');
    if (el) el.classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }

  function renderTalk() {
    const d = MG.dialogueOf(talkWho);
    if (!d) return;
    const topics = d.topics || [];
    const avail = topics.filter(tp => !MG.topicDone(tp.id) && MG.topicUnlocked(talkWho, tp));
    const done = topics.filter(tp => MG.topicDone(tp.id));
    const locked = topics.length - avail.length - done.length;
    const log = talkHist[talkWho] || [];
    const topicHtml = topics.map(function (tp) {
      if (MG.topicDone(tp.id)) {
        return '<button class="topic done" disabled>' + esc(tp.t) + '</button>';
      }
      if (!MG.topicUnlocked(talkWho, tp)) return '';
      return '<button class="topic" data-tid="' + esc(tp.id) + '"><span class="ti">◆</span>' + esc(tp.t) + '</button>';
    }).join('');
    const body = document.getElementById('talkBody');
    if (!body) return;
    body.innerHTML =
      '<div class="talk-portrait">' +
      '<img src="' + esc(d.img) + '" alt="">' +
      '<div class="tp-name"><b>' + esc(d.who) + '</b><span>' + esc(d.role) + '</span></div>' +
      '</div>' +
      '<div class="talk-main">' +
      '<div class="talk-head"><div><div class="tt">夜 谈 · ' + esc(d.tone === 'book' ? '手稿' : d.tone === 'old' ? '旧档' : d.tone === 'night' ? '魇' : '现实') + '</div>' +
      '<div class="ts">信任 ' + MG.trustOf(talkWho) + ' · 话题 ' + done.length + ' / ' + topics.length + '</div></div>' +
      '<button class="close-x" id="talkClose" aria-label="结束交谈">✕</button></div>' +
      '<div class="talk-log" id="talkLog">' + (log.map(talkLine).join('') || '<div class="talk-line narr">他没有先开口。</div>') + '</div>' +
      '<div class="talk-topics" id="talkTopics">' +
      (topicHtml || '<div class="empty-tip" style="padding:12px 0">没有新的话题。也许要等故事再往前走一点。</div>') +
      '</div>' +
      '<div class="talk-foot"><span class="hint">' +
      (locked > 0 ? '他还有 ' + locked + ' 件事没说。要等你读到更后面。' : '他把知道的都说了。') +
      '</span><button class="btn ghost small" id="talkLeave">离开</button></div>' +
      '</div>';

    const logEl = document.getElementById('talkLog');
    if (logEl) logEl.scrollTop = logEl.scrollHeight;
    document.getElementById('talkClose').onclick = closeTalk;
    document.getElementById('talkLeave').onclick = closeTalk;
    MG.$$('[data-tid]').forEach(function (b) {
      b.onclick = function () {
        const tp = topics.filter(x => x.id === b.dataset.tid)[0];
        if (!tp) return;
        if (MG.learnTopic(talkWho, tp)) {
          (tp.lines || []).forEach(function (l) {
            talkHist[talkWho].push(l);
            if (l && l.whisper) setTimeout(function () { MG.whisper(l.whisper); }, 600);
          });
          MG.AUD.sfx('clue');
          renderTalk();
        }
      };
    });
  }

  function closeTalk() {
    const el = document.getElementById('talk');
    if (el) el.classList.remove('open');
    document.body.style.overflow = '';
    talkWho = null;
  }

  /* ---------------- 画册 ---------------- */
  function checkGalleryAll() {
    if (typeof GALLERY === 'undefined' || !GALLERY.length) return;
    if (GALLERY.every(function (g) { return MG.needOk(g.need || {}); })) MG.unlockAch('galleryall');
  }

  let galleryTab = 'all';

  function openGallery(tab) {
    if (tab) galleryTab = tab;
    const okCount = GALLERY.filter(g => MG.needOk(g.need)).length;
    const cards = GALLERY.map(function (g) {
      const ok = MG.needOk(g.need);
      return '<button class="gallery-card ' + (ok ? '' : 'locked') + '" data-gid="' + esc(g.id) + '">' +
        '<div class="gimg"><img src="' + esc(g.src) + '" alt="' + esc(g.t) + '"></div>' +
        '<div class="gcap"><b>' + (ok ? esc(g.t) : '？？？') + '</b>' +
        '<span>' + (ok ? esc(g.cap) : '尚未解锁') + '</span></div></button>';
    }).join('');
    const maxCh = MG.state.maxChapter || 0;
    const chCards = CHAPTERS.map(function (c, i) {
      const ok = i <= maxCh;
      return '<button class="gallery-card ' + (ok ? '' : 'locked') + '" data-gid="ch' + i + '">' +
        '<div class="gimg"><img src="' + esc(c.art || 'assets/img/cover.jpg') + '" alt="' + esc(c.title) + '"></div>' +
        '<div class="gcap"><b>' + (ok ? esc('第 ' + (i + 1) + ' 节 · ' + c.title) : '？？？') + '</b>' +
        '<span>' + (ok ? esc(c.sub || c.actTitle || '') : '尚未读到') + '</span></div></button>';
    }).join('');
    const clueCards = Object.keys(CLUES).map(function (id) {
      const c = CLUES[id];
      return '<button class="gallery-card clue-gcard" data-gid="' + esc(id) + '">' +
        '<div class="gimg"><img src="' + esc(c.img || 'assets/img/cover.jpg') + '" alt="' + esc(c.t) + '"></div>' +
        '<div class="gcap"><b>' + esc(c.t) + '</b><span>' + esc(CLUE_GROUPS[c.g] || '') + '</span></div></button>';
    }).join('');
    const townCards = TOWN_LOCATIONS.map(function (l) {
      return '<button class="gallery-card town-gcard" data-gid="town_' + esc(l.id) + '">' +
        '<div class="gimg"><img src="' + esc(l.img) + '" alt="' + esc(l.n) + '"></div>' +
        '<div class="gcap"><b>' + esc(l.n) + '</b><span>' + esc(l.desc) + '</span></div></button>';
    }).join('');
    const tabs = [['all', '画册 · 章节'], ['clues', '线索卡 · 94'], ['town', '青梧镇 · 20']].map(function (t) {
      return '<button class="tab ' + (galleryTab === t[0] ? 'on' : '') + '" data-gtab="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
    let body = '';
    if (galleryTab === 'clues') body = '<div class="gallery-grid gallery-clues">' + clueCards + '</div>';
    else if (galleryTab === 'town') body = '<div class="gallery-grid gallery-towns">' + townCards + '</div>';
    else body = '<div class="gallery-grid">' + cards + '</div>' +
      '<div class="gallery-sep"><b>章 节 画 板</b><span>四十一节 · 每节一张</span></div>' +
      '<div class="gallery-grid gallery-chapters">' + chCards + '</div>';
    openDrawer(head('画 册', okCount + ' / ' + GALLERY.length + ' · 程序化油画') +
      '<div class="tabs">' + tabs + '</div>' +
      '<p style="font-size:11.5px;color:var(--ink-soft);line-height:1.9;margin-bottom:14px">' +
      '这些画不是素材库里的图片，是算法一笔一笔画出来的：先铺雾与光，再沿结构擦出笔触，最后罩染、龟裂、上光。</p>' +
      '<div class="gallery-tools"><button class="btn small gold" id="galleryShow">▶ 放映全部</button><span>' +
      (typeof SLIDESHOW !== 'undefined' ? SLIDESHOW.list().length : (GALLERY.length + CHAPTERS.length)) + ' 幅画面 · 自动换片</span></div>' +
      body +
      '<div style="margin-top:16px;font-size:10.5px;color:var(--ink-dim);letter-spacing:1px;line-height:1.9">' +
      '画册随进度解锁。点击画作可以放大查看。线索卡与街区照片可直接浏览。</div>');
    MG.$$('[data-gtab]').forEach(function (b) {
      b.onclick = function () { openGallery(b.dataset.gtab); };
    });
    MG.$$('[data-gid]').forEach(function (b) {
      if (b.classList.contains('locked')) {
        b.onclick = function () { MG.toast('这幅画还没有出现在你的故事里。'); };
        return;
      }
      b.onclick = function () { openImageView(b.dataset.gid); };
    });
    const gs = document.getElementById('galleryShow');
    if (gs) gs.onclick = openShow;
  }

  let gvList = [], gvIdx = 0, gvZoom = 1, gvX = 0, gvY = 0, gvOpen = false;

  function buildViewerList() {
    const out = [];
    if (typeof SLIDESHOW !== 'undefined') return SLIDESHOW.list();
    GALLERY.forEach(function (g) {
      if (MG.needOk(g.need)) out.push({ id: g.id, src: g.src, t: g.t, d: g.d, cap: g.cap });
    });
    CHAPTERS.forEach(function (c, i) {
      if (i <= (MG.state.maxChapter || 0)) out.push({ id: 'ch' + i, src: c.art, t: '第 ' + (i + 1) + ' 节 · ' + c.title, d: c.sub || c.actTitle || '', cap: c.actTitle || '' });
    });
    return out;
  }

  function openImageView(id) {
    gvList = buildViewerList();
    let g = gvList.filter(function (x) { return x.id === id; })[0];
    if (!g) {
      const i = id.indexOf('ch') === 0 ? +id.slice(2) : -1;
      if (CHAPTERS[i]) g = { id: id, src: CHAPTERS[i].art, t: '第 ' + (i + 1) + ' 节 · ' + CHAPTERS[i].title, d: CHAPTERS[i].sub || CHAPTERS[i].actTitle || '', cap: CHAPTERS[i].actTitle || '' };
      else g = GALLERY.filter(function (x) { return x.id === id; })[0];
    }
    if (!g) return;
    if (!gvList.some(function (x) { return x.id === g.id; })) gvList.unshift(g);
    gvIdx = gvList.findIndex(function (x) { return x.id === g.id; });
    gvZoom = 1; gvX = 0; gvY = 0;
    let v = document.getElementById('gv');
    if (!v) {
      v = document.createElement('div');
      v.id = 'gv';
      v.className = 'gallery-viewer';
      document.body.appendChild(v);
    }
    gvOpen = true;
    renderGalleryViewer();
    v.classList.add('open');
  }

  function renderGalleryViewer() {
    const v = document.getElementById('gv');
    if (!v) return;
    const g = gvList[gvIdx];
    if (!g) return;
    v.innerHTML =
      '<div class="gv-stage" id="gvStage"><img id="gvImg" src="' + esc(g.src) + '" alt="" style="transform:translate(' + gvX + 'px,' + gvY + 'px) scale(' + gvZoom + ')"></div>' +
      '<div class="gv-top"><span class="gv-count">' + (gvIdx + 1) + ' / ' + gvList.length + '</span>' +
      '<button class="gv-x" id="gvClose">✕</button></div>' +
      (gvList.length > 1 ? '<button class="gv-nav gv-prev" id="gvPrev">‹</button><button class="gv-nav gv-next" id="gvNext">›</button>' : '') +
      '<div class="gv-bar"><button id="gvOut">−</button><span id="gvPct">' + Math.round(gvZoom * 100) + '%</span>' +
      '<button id="gvIn">＋</button><button id="gvReset" class="gv-reset">重置</button></div>' +
      '<div class="gv-cap"><b>' + esc(g.t) + '</b><span>' + esc(g.d || g.cap || '') + '</span></div>';
    v.onclick = function (e) { if (e.target === v || e.target.id === 'gvStage') closeGalleryViewer(); };
    document.getElementById('gvClose').onclick = closeGalleryViewer;
    const prev = document.getElementById('gvPrev');
    if (prev) prev.onclick = function (e) { e.stopPropagation(); gvStep(-1); };
    const next = document.getElementById('gvNext');
    if (next) next.onclick = function (e) { e.stopPropagation(); gvStep(1); };
    document.getElementById('gvIn').onclick = function () { gvZoom = Math.min(3, gvZoom + .2); applyGalleryZoom(); };
    document.getElementById('gvOut').onclick = function () { gvZoom = Math.max(.55, gvZoom - .2); applyGalleryZoom(); };
    document.getElementById('gvReset').onclick = function () { gvZoom = 1; gvX = 0; gvY = 0; applyGalleryZoom(); };
    const stage = document.getElementById('gvStage');
    let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    stage.onpointerdown = function (e) { dragging = true; sx = e.clientX; sy = e.clientY; ox = gvX; oy = gvY; stage.setPointerCapture && stage.setPointerCapture(e.pointerId); };
    stage.onpointermove = function (e) { if (!dragging) return; gvX = ox + (e.clientX - sx); gvY = oy + (e.clientY - sy); applyGalleryZoom(); };
    stage.onpointerup = function () { dragging = false; };
    stage.onpointercancel = function () { dragging = false; };
    stage.onwheel = function (e) { e.preventDefault(); gvZoom = Math.max(.55, Math.min(3, gvZoom + (e.deltaY < 0 ? .12 : -.12))); applyGalleryZoom(); };
  }

  function applyGalleryZoom() {
    const img = document.getElementById('gvImg');
    const pct = document.getElementById('gvPct');
    if (img) img.style.transform = 'translate(' + gvX + 'px,' + gvY + 'px) scale(' + gvZoom + ')';
    if (pct) pct.textContent = Math.round(gvZoom * 100) + '%';
  }
  function gvStep(dir) {
    if (!gvList.length) return;
    gvIdx = (gvIdx + dir + gvList.length) % gvList.length;
    gvZoom = 1; gvX = 0; gvY = 0;
    renderGalleryViewer();
  }
  function closeGalleryViewer() {
    const v = document.getElementById('gv');
    if (v) v.classList.remove('open');
    gvOpen = false;
  }
  document.addEventListener('keydown', function (e) {
    if (!gvOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closeGalleryViewer(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); gvStep(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); gvStep(1); }
    else if (e.key === '+' || e.key === '=') { gvZoom = Math.min(3, gvZoom + .15); applyGalleryZoom(); }
    else if (e.key === '-') { gvZoom = Math.max(.55, gvZoom - .15); applyGalleryZoom(); }
  });

  /* ---------------- 放映厅 ---------------- */
  let showList = [], showIdx = 0, showTimer = 0, showSpeed = 7, showPlaying = false;

  function openShow() {
    if (typeof SLIDESHOW === 'undefined') { MG.toast('放映模块未加载。'); return; }
    showList = SLIDESHOW.list();
    if (!showList.length) { MG.toast('还没有可放映的画面。'); return; }
    showIdx = 0; showPlaying = true;
    renderShow();
    document.getElementById('show').classList.add('open');
    document.body.style.overflow = 'hidden';
    playShow();
    MG.AUD.sfx('page');
  }
  function closeShow() {
    clearTimeout(showTimer);
    showPlaying = false;
    document.getElementById('show').classList.remove('open');
    document.body.style.overflow = '';
  }
  function playShow() {
    clearTimeout(showTimer);
    if (!showPlaying) return;
    showTimer = setTimeout(function () {
      if (!showPlaying) return;
      setShow((showIdx + 1) % showList.length);
    }, showSpeed * 1000);
  }
  function setShow(i) {
    showIdx = Math.max(0, Math.min(showList.length - 1, i));
    renderShow();
    playShow();
  }
  function renderShow() {
    const it = showList[showIdx];
    if (!it) return;
    const stage = document.getElementById('showStage');
    stage.innerHTML = '<img class="show-img" src="' + esc(it.src) + '" alt="' + esc(it.t) + '">' +
      '<div class="show-shade"></div>';
    const dots = showList.map(function (x, i) {
      return '<button class="show-dot ' + (i === showIdx ? 'on' : '') + '" data-show="' + i + '" aria-label="第 ' + (i + 1) + ' 张"></button>';
    }).join('');
    document.getElementById('showUi').innerHTML =
      '<div class="show-top"><div class="show-label">放 映 厅 · ' + (showIdx + 1) + ' / ' + showList.length + '</div>' +
      '<button class="close-x" id="showClose">✕</button></div>' +
      '<div class="show-caption"><b>' + esc(it.t) + '</b><span>' + esc(it.d || it.cap || '') + '</span></div>' +
      '<div class="show-controls"><button class="rp-btn" id="showPrev">‹</button>' +
      '<button class="rp-btn" id="showPlay">' + (showPlaying ? '❚❚' : '▶') + '</button>' +
      '<button class="rp-btn" id="showNext">›</button>' +
      '<select id="showSpeed"><option value="4">4s</option><option value="7">7s</option><option value="12">12s</option></select>' +
      '<div class="show-progress"><i style="animation-duration:' + showSpeed + 's"></i></div>' + dots + '</div>';
    const speed = document.getElementById('showSpeed');
    if (speed) speed.value = String(showSpeed);
    document.getElementById('showClose').onclick = closeShow;
    document.getElementById('showPlay').onclick = function () {
      showPlaying = !showPlaying;
      renderShow(); playShow();
    };
    document.getElementById('showPrev').onclick = function () { setShow((showIdx - 1 + showList.length) % showList.length); };
    document.getElementById('showNext').onclick = function () { setShow((showIdx + 1) % showList.length); };
    document.getElementById('showSpeed').onchange = function () {
      showSpeed = +this.value || 7; renderShow(); playShow();
    };
    MG.$$('[data-show]').forEach(function (b) {
      b.onclick = function () { setShow(+b.dataset.show); };
    });
  }

  /* ---------------- 随时对话 ---------------- */
  let chatWho = null;
  const chatHist = {};

  function openChat(who) {
    const contacts = MG.chatContacts();
    if (!contacts.length) { MG.toast('还没有可以联系的人。继续读，会有人出现。'); return; }
    if (!who || !MG.dialogueOf(who)) {
      who = (chatWho && contacts.indexOf(chatWho) >= 0) ? chatWho : contacts[0];
    }
    chatWho = who;
    MG.markChatSeen(who);
    renderChat();
    document.getElementById('chat').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
    updateChrome();
  }

  function closeChat() {
    const el = document.getElementById('chat');
    if (el) el.classList.remove('open');
    document.body.style.overflow = '';
    chatWho = null;
    updateChrome();
  }

  function chatLine(m) {
    if (!m) return '';
    if (typeof m === 'string') return '<div class="msg narr">' + esc(m) + '</div>';
    if (m.whisper) return '<div class="msg whisper">' + esc(m.whisper) + '</div>';
    if (m.me) return '<div class="msg me"><div class="bubble">' + esc(m.text) + '</div></div>';
    return '<div class="msg them"><div class="who">' + esc(m.s || chatWho) + '</div><div class="bubble">' +
      esc(m.t || '') + '</div></div>';
  }

  function renderChat() {
    const contacts = MG.chatContacts();
    if (!chatWho || contacts.indexOf(chatWho) < 0) chatWho = contacts[0];
    const d = MG.dialogueOf(chatWho);
    if (!d) return;
    const body = document.getElementById('chatBody');
    const rows = contacts.map(function (w) {
      const dd = MG.dialogueOf(w);
      const unread = MG.newTopics(w) + MG.unreadMessages(w);
      const lastMsg = MG.messagesFor(w).slice(-1)[0];
      const snippet = lastMsg ? lastMsg.text : (MG.newTopics(w) ? '有新话题想和你说。' : '暂时没有新消息。');
      return '<button class="chat-item ' + (w === chatWho ? 'on' : '') + '" data-cw="' + esc(w) + '">' +
        '<img src="' + esc(dd.img) + '" alt="">' +
        '<span class="ci-txt"><b>' + esc(w) + '</b><span>' + esc(dd.role) + '</span>' +
        '<i>' + esc(snippet.slice(0, 22)) + (snippet.length > 22 ? '…' : '') + '</i></span>' +
        (unread ? '<span class="ci-dot">' + unread + '</span>' : '') +
        '</button>';
    }).join('');

    const msgs = MG.messagesFor(chatWho);
    const hist = chatHist[chatWho] || [];
    const topics = d.topics || [];
    const avail = topics.filter(tp => !MG.topicDone(tp.id) && MG.topicUnlocked(chatWho, tp));
    const doneN = topics.filter(tp => MG.topicDone(tp.id)).length;
    const locked = topics.length - avail.length - doneN;
    const topicHtml = topics.map(function (tp) {
      if (MG.topicDone(tp.id)) return '<button class="ct-topic done" disabled>' + esc(tp.t) + '</button>';
      if (!MG.topicUnlocked(chatWho, tp)) return '';
      return '<button class="ct-topic" data-ct="' + esc(tp.id) + '">' + esc(tp.t) + '</button>';
    }).join('');

    body.innerHTML =
      '<div class="chat-contacts"><div class="cc-head">通 讯 录<span>' + contacts.length + ' 人</span></div>' +
      '<div class="cc-list">' + rows + '</div>' +
      '<div class="cc-foot">随时可以找他们。新话题会亮红点。</div></div>' +
      '<div class="chat-main">' +
      '<div class="chat-head">' +
      '<img src="' + esc(d.img) + '" alt="">' +
      '<div class="ch-txt"><b>' + esc(d.who) + '</b><span>' + esc(d.role) +
      (d.tone === 'night' ? ' · 魇' : ' · 书页') + '</span></div>' +
      '<button class="close-x" id="chatClose" aria-label="关闭对话">✕</button></div>' +
      '<div class="chat-log" id="chatLog">' +
      '<div class="chat-day">现在是几点，这里都是同一个时间。</div>' +
      msgs.map(function (m) {
        return '<div class="msg them"><div class="who">' + esc(m.who) + '<span class="time">' + esc(m.at) + '</span></div>' +
          '<div class="bubble">' + esc(m.text) + '</div></div>';
      }).join('') +
      hist.map(chatLine).join('') +
      '</div>' +
      '<div class="chat-topics">' +
      '<div class="ct-title">可以聊的（' + doneN + ' / ' + topics.length + '）' +
      (locked > 0 ? '<span>还有 ' + locked + ' 件事，要等故事往后走</span>' : '') + '</div>' +
      '<div class="ct-list">' + (topicHtml || '<div class="empty-tip" style="padding:8px 0">暂时没有新话题。</div>') + '</div>' +
      '</div></div>';

    const log = document.getElementById('chatLog');
    if (log) log.scrollTop = log.scrollHeight;
    document.getElementById('chatClose').onclick = closeChat;
    MG.$$('[data-cw]').forEach(function (b) {
      b.onclick = function () {
        chatWho = b.dataset.cw;
        MG.markChatSeen(chatWho);
        renderChat();
      };
    });
    MG.$$('[data-ct]').forEach(function (b) {
      b.onclick = function () {
        const tp = topics.filter(x => x.id === b.dataset.ct)[0];
        if (!tp) return;
        if (MG.learnTopic(chatWho, tp)) {
          if (!chatHist[chatWho]) chatHist[chatWho] = [];
          chatHist[chatWho].push({ me: true, text: tp.t });
          (tp.lines || []).forEach(function (l) {
            chatHist[chatWho].push(l);
            if (l && l.whisper) setTimeout(function () { MG.whisper(l.whisper); }, 500);
          });
          MG.AUD.sfx('clue');
          renderChat();
          updateChrome();
        }
      };
    });
  }

  /* ---------------- 抽屉基础 ---------------- */
  function openDrawer(html) {
    const body = document.getElementById('drawerBody');
    body.innerHTML = '<button class="close-x" id="dx" aria-label="关闭" style="float:right">✕</button>' + html;
    document.getElementById('drawer').classList.add('open');
    const dx = document.getElementById('dx');
    if (dx) dx.onclick = closeDrawer;
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }
  function closeDrawer() {
    document.getElementById('drawer').classList.remove('open');
    document.body.style.overflow = '';
  }

  function head(title, sub) {
    return '<div class="panel-head"><div><div class="panel-title">' + esc(title) + '</div>' +
      (sub ? '<div class="panel-sub">' + esc(sub) + '</div>' : '') + '</div></div>';
  }

  /* ---------------- 线索本 ---------------- */
  function openClues(tab) {
    tab = tab || 'all';
    const groups = { all: null, book: 'book', real: 'real', old: 'old', synth: 'synth' };
    const tabs = [['all', '全部'], ['book', '手稿'], ['real', '现实'], ['old', '旧档'], ['night', '魇'], ['synth', '推演']]
      .map(function (t) { return '<button class="tab ' + (tab === t[0] ? 'on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('');
    const keys = Object.keys(CLUES).filter(function (id) {
      return tab === 'all' ? true : CLUES[id].g === tab;
    });
    const cards = keys.map(function (id) {
      const c = CLUES[id], has = MG.hasClue(id);
      if (!has) return '<div class="clue-card locked"><b>？？？</b><span>' + esc(CLUE_GROUPS[c.g] || '') + ' · 尚未发现</span></div>';
      return '<div class="clue-card ' + (c.g === 'synth' ? 'synth' : '') + '">' +
        (c.img ? '<img class="clue-thumb" src="' + esc(c.img) + '" alt="" loading="lazy">' : '') +
        '<div class="clue-body"><b>' + esc(c.t) + '</b><span>' + esc(c.d) + '</span>' +
        '<span class="src">' + esc(CLUE_GROUPS[c.g] || '') + '</span></div></div>';
    }).join('');
    const got = keys.filter(function (id) { return MG.hasClue(id); }).length;
    openDrawer(head('线 索 本', got + ' / ' + keys.length + ' · 已入册') +
      '<div class="tabs">' + tabs + '</div>' +
      (tab === 'synth' ? '<p style="font-size:12px;color:var(--warn);line-height:1.9;margin-bottom:10px">推演所得的结论，也需要回到「推演」里合成。把两条线索放在一起，看看它们会不会说话。</p>' : '') +
      (cards || '<div class="empty-tip">这一组还空着。</div>'));
    MG.$$('.tab').forEach(function (b) { b.onclick = function () { openClues(b.dataset.tab); }; });
  }

  function openItems() {
    const cards = Object.keys(ITEMS).map(function (id) {
      const it = ITEMS[id], has = MG.hasItem(id);
      return '<div class="clue-card ' + (has ? '' : 'locked') + '"><b>' + (has ? esc(it.t) : '？？？') + '</b>' +
        '<span>' + (has ? esc(it.d) : '还没有找到。翻翻花盆、挖挖泥土、看看旧底片。') + '</span></div>';
    }).join('');
    openDrawer(head('证 物', MG.state.items.length + ' / ' + Object.keys(ITEMS).length) + cards);
  }

  /* ---------------- 推演 ---------------- */
  function openDeduce() {
    const S = MG.state;
    let a = null, b = null;
    const found = S.deductions.slice();
    const available = MG.deduceAvailable();

    function paint() {
      const owned = S.clues.filter(function (id) { return CLUES[id] && CLUES[id].g !== 'synth'; });
      const pool = owned.map(function (id) {
        const on = (id === a || id === b);
        return '<button class="pick ' + (on ? 'on' : '') + '" data-cid="' + esc(id) + '">' + esc(CLUES[id].t) + '</button>';
      }).join('');
      const cardA = a ? '<b>' + esc(CLUES[a].t) + '</b><span>' + esc(CLUES[a].d) + '</span>' : '<span>点击下方一条线索，放进左边</span>';
      const cardB = b ? '<b>' + esc(CLUES[b].t) + '</b><span>' + esc(CLUES[b].d) + '</span>' : '<span>再点一条，看看它们是否互补</span>';
      document.getElementById('deduceBox').innerHTML =
        '<div class="deduce-grid">' +
        '<div class="deduce-slot ' + (a ? 'filled' : '') + '">' + cardA + '</div>' +
        '<div class="deduce-plus">+</div>' +
        '<div class="deduce-slot ' + (b ? 'filled' : '') + '">' + cardB + '</div>' +
        '</div>' +
        '<div class="actions" style="margin-top:6px"><button class="btn small" id="dzGo" ' + (a && b ? '' : 'disabled') + '>推 演</button>' +
        '<button class="btn ghost small" id="dzClear">清空</button>' +
        '<button class="btn tiny gold" id="dzAsk">问问搭档</button>' +
        (available > 0 ? '<span style="font-size:11.5px;color:var(--ok)">眼前有 ' + available + ' 组线索可以合成</span>' : '<span style="font-size:11.5px;color:var(--ink-dim)">暂时没有可以合成的组合</span>') +
        '</div>' +
        '<div class="feedback" id="dzFb"></div>' +
        '<div class="recipe-hint">提示：同一条命案的两个侧面往往能拼在一起——现场的痕迹、账上的数字、一个人的两种身份。</div>' +
        '<div class="deduce-pick">' + (pool || '<span style="font-size:12px;color:var(--ink-dim)">还没有线索。</span>') + '</div>';
      MG.$$('.deduce-pick .pick').forEach(function (el) {
        el.onclick = function () {
          const id = el.dataset.cid;
          if (id === a) { a = null; } else if (id === b) { b = null; }
          else if (!a) a = id; else if (!b) b = id; else { b = id; }
          MG.AUD.sfx('click');
          paint();
        };
      });
      const go = document.getElementById('dzGo');
      if (go) go.onclick = function () {
        const r = MG.deduce(a, b);
        const fb = document.getElementById('dzFb');
        if (r.ok) {
          fb.className = 'feedback ok';
          fb.textContent = '推演成立：' + r.clue.t;
          a = b = null;
          setTimeout(openDeduce, 500);
        } else {
          fb.className = 'feedback bad';
          fb.textContent = r.dup ? '这个结论你已经得出了。' : '这两条线索放在一起，还说不成一句话。';
          MG.AUD.sfx('bad');
        }
      };
      const cl = document.getElementById('dzClear');
      if (cl) cl.onclick = function () { a = b = null; paint(); };
      const ask = document.getElementById('dzAsk');
      if (ask) ask.onclick = function () {
        const partner = MG.currentPartner();
        const fb = document.getElementById('dzFb');
        if (!partner) {
          fb.className = 'feedback bad';
          fb.textContent = '现在还没有人能陪你一起想。继续读，会有人来。';
          return;
        }
        const open = MG.deduceRecipes().filter(function (r) {
          return !S.deductions.includes(r.out) && MG.hasClue(r.a) && MG.hasClue(r.b);
        });
        if (!open.length) {
          fb.className = 'feedback bad';
          fb.textContent = partner.who + '：「眼前这些线索，还拼不成一句话。」';
          return;
        }
        fb.className = 'feedback ok';
        fb.textContent = partner.who + '：「有两条线索是一路的——' + open[0].why + '。你把它们放到一起试试。」';
        MG.notePartnerHelp();
        MG.AUD.sfx('click');
      };
    }

    const foundHtml = found.length
      ? '<div class="group-title">已 得 出 的 结 论<span class="cnt">' + found.length + ' / ' + MG.deduceRecipes().length + '</span></div>' +
      found.map(function (id) {
        return '<div class="deduce-done"><b>' + esc(CLUES[id].t) + '</b><br>' + esc(CLUES[id].d) + '</div>';
      }).join('')
      : '<div class="empty-tip">推演板还是空的。<br>把两条已经入册的线索放在一起。</div>';

    openDrawer(head('推 演 板', '两条线索，一个结论') +
      '<div id="deduceBox"></div>' +
      '<div style="margin-top:22px">' + foundHtml + '</div>');
    paint();
  }

  /* ---------------- 人物 ---------------- */
  function openChars(tab) {
    tab = tab || 'book';
    const tabs = [['book', '手稿'], ['real', '现实'], ['old', '旧档'], ['night', '魇']].map(function (t) {
      return '<button class="tab ' + (tab === t[0] ? 'on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
    const list = (CHARS[tab] || []).map(function (c) {
      return '<div class="char-item"><span class="cn">' + esc(c.n) + '</span><span class="cw">' + esc(c.w) + '</span><p>' + esc(c.d) + '</p></div>';
    }).join('');
    openDrawer(head('人 物', '把每个人都当作证词来读') + '<div class="tabs">' + tabs + '</div>' + list);
    MG.$$('.tab').forEach(function (b) { b.onclick = function () { openChars(b.dataset.tab); }; });
  }

  /* ---------------- 地图选择 ---------------- */
  function openMapSelect() {
    const cards = Object.keys(MAPS).map(function (k) {
      const m = MAPS[k], unlocked = MG.flag(m.flag), total = Object.keys(SCENES[k] || {}).length, got = MG.sceneProgress(k);
      return '<button class="map-card ' + (unlocked ? '' : 'locked') + '" data-map="' + k + '">' +
        '<div class="map-thumb"><img src="' + esc(m.art) + '" alt="" loading="lazy">' +
        '<span class="mt-layer">' + esc(m.layer) + '</span>' +
        (unlocked ? '' : '<span class="mt-lock">尚未解锁</span>') + '</div>' +
        '<div class="map-card-body"><b>' + esc(m.title) + '</b><span class="ed">' + esc(m.layer) + '</span>' +
        '<p>' + esc(m.intro) + '</p>' +
        '<div class="prog"><div class="bar" style="flex:1"><i style="width:' + (total ? Math.round(got / total * 100) : 0) + '%"></i></div><span>' + got + '/' + total + '</span></div>' +
        (unlocked ? '' : '<p style="color:var(--bad)">尚未解锁</p>') +
        '</div></button>';
    }).join('');
    openDrawer(head('地 图', '七张地图，四桩案子') + cards);
    MG.$$('.map-card').forEach(function (b) {
      b.onclick = function () {
        const k = b.dataset.map;
        if (b.classList.contains('locked')) { MG.toast('这张地图还没打开。'); return; }
        closeDrawer();
        MG.gotoMap(k);
      };
    });
  }

  /* ---------------- 章节列表 ---------------- */
  function openChapters() {
    let lastAct = null;
    const afterOpen = MG.flag('after');
    const pastOpen = MG.flag('past');
    const readerOpen = MG.flag('reader');
    const rows = [];
    CHAPTERS.forEach(function (c, i) {
      if (c.act >= 10 && !readerOpen) return;
      if (c.act >= 8 && !pastOpen) return;
      if (c.act >= 6 && !afterOpen) return;
      const locked = i > (MG.state.maxChapter || 0);
      const actHead = (c.act !== lastAct) ? (function () { lastAct = c.act; const a = ACTS[c.act]; return '<div class="group-title">' + esc(a.no + ' · ' + a.name) + '<span class="cnt">' + esc(a.sub) + '</span></div>'; })() : '';
      rows.push(actHead + '<button class="opt chap-row" data-i="' + i + '" ' + (locked ? 'disabled' : '') + ' style="width:100%;margin-bottom:7px;opacity:' + (locked ? '.42' : '1') + '">' +
        '<img class="chap-thumb" src="' + esc(c.art || 'assets/img/cover.jpg') + '" alt="">' +
        '<span class="chap-text"><b>' + esc(c.n) + ' · ' + esc(c.title) + (((MG.meta.bookmarks || []).indexOf(i) >= 0) ? ' <em class="chap-bookmark">★ 书签</em>' : '') + '</b>' +
        (c.puzzle && MG.solved(c.puzzle.id) ? '<span class="sub">✓ 谜题已解</span>' : (locked ? '<span class="sub">未解锁</span>' : '<span class="sub">' + esc(c.sub || c.actTitle || '') + '</span>')) +
        '</span></button>');
    });
    const canPast = afterOpen && !pastOpen && MG.meta.ends && (MG.meta.ends.e11 || MG.meta.ends.e12);
    const canReader = pastOpen && !readerOpen && MG.meta.ends && MG.meta.ends.e13;
    openDrawer(head('章 节', '共 ' + CHAPTERS.length + ' 节 · 已读至 ' + ((MG.state.maxChapter || 0) + 1)) +
      (afterOpen && (MG.state.maxChapter || 0) < 25
        ? '<div class="actions" style="margin-bottom:12px"><button class="btn gold" id="chapAfter">开始后日谈 · 二〇二四</button></div>'
        : '') +
      (canPast
        ? '<div class="actions" style="margin-bottom:12px"><button class="btn gold" id="chapPast">翻开《鹊桥》· 一九四七</button></div>'
        : '') +
      (canReader
        ? '<div class="actions" style="margin-bottom:12px"><button class="btn gold" id="chapReader">一年后 · 第七个读者</button></div>'
        : '') +
      rows.join('') +
      (!afterOpen ? '<div class="empty-tip" style="padding:14px 10px">后日谈 · 二〇二四 会在真结局「双书」之后解锁。</div>'
        : !pastOpen ? '<div class="empty-tip" style="padding:14px 10px">《鹊桥》· 一九四七 会在后日谈结局之后翻开。</div>'
          : !readerOpen ? '<div class="empty-tip" style="padding:14px 10px">第七个读者 · 二〇二五 会在《鹊桥》「桥下」结局之后开始。</div>' : ''));
    const ca = document.getElementById('chapAfter');
    if (ca) ca.onclick = function () {
      closeDrawer();
      MG.setFlag('after');
      MG.unlockAch('return24');
      MG.gotoChapter(25);
    };
    const cp = document.getElementById('chapPast');
    if (cp) cp.onclick = function () {
      closeDrawer();
      MG.setFlag('after');
      MG.setFlag('past');
      MG.unlockAch('past');
      MG.gotoChapter(31);
    };
    const cr = document.getElementById('chapReader');
    if (cr) cr.onclick = function () {
      closeDrawer();
      MG.setFlag('after');
      MG.setFlag('past');
      MG.setFlag('reader');
      MG.unlockAch('reader25');
      MG.gotoChapter(37);
    };
    MG.$$('.opt').forEach(function (b) {
      if (b.disabled) return;
      b.onclick = function () {
        closeDrawer();
        MG.gotoChapter(+b.dataset.i);
      };
    });
  }

  /* ---------------- 夜巡七声 ---------------- */
  let omenSeq = 0;
  function playOmenFx(o) {
    const host = document.getElementById('omenFx');
    if (!host || !o) return;
    const seq = ++omenSeq;
    const bits = {
      door: '<div class="ox-door"></div>',
      mirror: '<div class="ox-mirror"></div>',
      page: '<div class="ox-page"></div>',
      clock: '<div class="ox-clock">03:33</div>',
      bird: '<div class="ox-bird"></div>',
      breath: '<div class="ox-breath"></div>',
      name: '<div class="ox-name">沈知夏</div>'
    };
    host.className = 'omen-fx show omen-' + o.fx;
    host.innerHTML = bits[o.fx] || '';
    MG.AUD.sfx(o.sfx || 'whisper');
    if (MG.settings.horrorFx) MG.whisper(o.line);
    if (o.fx === 'door' || o.fx === 'name') {
      document.body.classList.add('omen-shake');
      setTimeout(function () { document.body.classList.remove('omen-shake'); }, 760);
    }
    setTimeout(function () {
      if (seq !== omenSeq) return;
      host.className = 'omen-fx';
      host.innerHTML = '';
    }, 3200);
  }

  function openOmens() {
    if (typeof OMENS === 'undefined') return;
    const got = MG.omenCount();
    const cards = OMENS.map(function (o) {
      const has = MG.hasOmen(o.id);
      const when = has ? MG.fmtDate(MG.meta.omens[o.id]).slice(5, 16) : '';
      return '<div class="omen-card ' + (has ? 'got' : 'locked') + '">' +
        '<div class="oc-icon">' + esc(has ? o.icon : '？') + '</div>' +
        '<div class="oc-body"><b>' + esc(has ? o.t : '尚未出现') + '</b>' +
        '<span>' + esc(has ? o.d : '它会在你读书的时候自己出现。') + '</span>' +
        (has ? '<i>' + esc(when) + '</i>' : '') + '</div></div>';
    }).join('');
    openDrawer(head('夜 巡 手 记', got + ' / ' + OMENS.length) +
      '<p class="note" style="margin-bottom:14px">它们不是线索，也不会挡路。它们只是在你读得太久的时候，从书页背面翻出来。</p>' +
      cards +
      (got >= OMENS.length
        ? '<div class="omen-final"><b>七声入耳</b><span>你已经听完了七种征兆。下一次，轮到你出声。</span></div>'
        : '<div class="empty-tip" style="padding:12px 0">集齐七种，解锁「七声入耳」。</div>'));
  }

  /* ---------------- 全案时间轴（红线） ---------------- */
  let cwSel = null;

  function openCaseWall() {
    if (!MG.caseWallUnlocked()) {
      MG.toast('等二〇二五年的账读完，再打开全案。');
      return;
    }
    cwSel = null;
    renderCaseWall();
    document.getElementById('casewall').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }

  function closeCaseWall() {
    const el = document.getElementById('casewall');
    if (el) el.classList.remove('open');
    cwSel = null;
    document.body.style.overflow = '';
  }

  function cwCard(e, placed) {
    const ok = MG.needOk(e.need || {});
    const yearArt = {
      1947: 'assets/img/bridge.jpg', 1984: 'assets/img/stairs84.jpg',
      2011: 'assets/img/manor.jpg', 2024: 'assets/img/ruin.jpg', 2025: 'assets/img/library.jpg'
    };
    return '<button class="cw-card ' + (placed ? 'placed ' : '') + (ok ? '' : 'locked') + '" ' +
      'style="--cw-art:url(\'' + (yearArt[e.y] || 'assets/img/cover.jpg') + '\')" ' +
      'data-card="' + esc(e.id) + '" data-year="' + e.y + '" draggable="' + (ok && !placed ? 'true' : 'false') + '" ' +
      (ok ? '' : 'disabled') + '>' +
      '<b>' + esc(e.t) + '</b>' +
      '<span class="cw-card-d">' + esc(ok ? e.d : '档案未齐 · 继续读') + '</span>' +
      (placed ? '' : '<span class="cw-card-go">拖 / 点选</span>') +
      '</button>';
  }

  function renderCaseWall() {
    const P = MG.meta.casewall || {};
    const pr = MG.caseWallProgress();
    const cols = TIMELINE_YEARS.map(function (col) {
      const cards = TIMELINE.filter(function (e) { return e.y === col.y && P[e.id]; });
      return '<div class="cw-col" data-year="' + col.y + '">' +
        '<header><b>' + esc(col.label) + '</b><span>' + esc(col.sub) + '</span></header>' +
        '<div class="cw-stack">' + (cards.map(function (e) { return cwCard(e, true); }).join('') ||
          '<div class="cw-empty">放这里</div>') + '</div></div>';
    }).join('');
    const left = TIMELINE.filter(function (e) { return !P[e.id]; });
    const done = pr.total > 0 && pr.done >= pr.total;
    const bar = pr.total ? Math.round(pr.done / pr.total * 100) : 0;
    document.getElementById('cwBody').innerHTML =
      '<div class="cw-head"><div><div class="cw-kicker">全 案 · 红 线</div>' +
      '<h2>把每张卡片放回它的年份</h2>' +
      '<p>不用按顺序。放错会退回来；放对的地方，会自己牵出红线。</p></div>' +
      '<div class="cw-score"><b>' + pr.done + '</b><span>/ ' + pr.total + ' 归档</span></div>' +
      '<button class="close-x" id="cwClose" aria-label="合上案卷">✕</button></div>' +
      '<div class="cw-bar"><i style="width:' + bar + '%"></i></div>' +
      '<div class="cw-board" id="cwBoard"><svg class="cw-lines" id="cwLines" aria-hidden="true"></svg>' +
      '<div class="cw-cols">' + cols + '</div></div>' +
      '<div class="cw-tray"><div class="cw-tray-head"><b>未归档</b><span>拖动卡片，或先点卡片、再点年份</span>' +
      (done ? '<button class="btn tiny gold" id="cwAgain">重看全案</button>' : '') + '</div>' +
      '<div class="cw-tray-cards">' + (left.length ? left.map(function (e) { return cwCard(e, false); }).join('') :
        '<div class="cw-tray-empty">全部归档。红线的尽头，是一双手。</div>') + '</div></div>' +
      (done ? '<div class="cw-complete"><b>全案已归档</b><span>十三个事件，五个年份，同一种手法。</span>' +
        '<button class="btn tiny gold" id="cwFinal">看全案复盘</button></div>' : '');

    document.getElementById('cwClose').onclick = closeCaseWall;
    const again = document.getElementById('cwAgain');
    if (again) again.onclick = showCaseFinal;
    const fin = document.getElementById('cwFinal');
    if (fin) fin.onclick = showCaseFinal;

    const body = document.getElementById('cwBody');
    body.querySelectorAll('.cw-col').forEach(function (col) {
      col.onclick = function () {
        if (!cwSel) return;
        tryCasePlace(cwSel, col.dataset.year, col);
      };
      col.ondragover = function (ev) { ev.preventDefault(); col.classList.add('over'); };
      col.ondragleave = function () { col.classList.remove('over'); };
      col.ondrop = function (ev) {
        ev.preventDefault();
        col.classList.remove('over');
        tryCasePlace(ev.dataTransfer.getData('text/plain'), col.dataset.year, col);
      };
    });
    body.querySelectorAll('.cw-card').forEach(function (card) {
      if (card.classList.contains('placed') || card.classList.contains('locked')) return;
      card.onclick = function (ev) {
        ev.stopPropagation();
        cwSel = card.dataset.card;
        body.querySelectorAll('.cw-card').forEach(function (c) { c.classList.toggle('sel', c === card); });
        MG.AUD.sfx('click');
      };
      card.ondragstart = function (ev) {
        cwSel = card.dataset.card;
        ev.dataTransfer.setData('text/plain', card.dataset.card);
        ev.dataTransfer.effectAllowed = 'move';
      };
    });
    requestAnimationFrame(drawCaseLines);
  }

  function tryCasePlace(id, year, col) {
    if (!id) return;
    if (MG.caseWallPlace(id, year)) {
      cwSel = null;
      MG.AUD.sfx('ok');
      renderCaseWall();
      if (MG.caseWallDone()) setTimeout(showCaseFinal, 620);
    } else {
      if (col) {
        col.classList.add('bad');
        setTimeout(function () { col.classList.remove('bad'); }, 460);
      }
      MG.AUD.sfx('bad');
      MG.toast('这一年不对。再看一眼卡片上的线索。');
    }
  }

  function drawCaseLines() {
    const svg = document.getElementById('cwLines');
    const board = document.getElementById('cwBoard');
    if (!svg || !board) return;
    const br = board.getBoundingClientRect();
    if (!br.width || !br.height) return;
    const P = MG.meta.casewall || {};
    svg.setAttribute('viewBox', '0 0 ' + br.width + ' ' + br.height);
    let out = '';
    TIMELINE.forEach(function (e) {
      if (!P[e.id]) return;
      (e.links || []).forEach(function (lid) {
        if (!P[lid]) return;
        const a = board.querySelector('[data-card="' + e.id + '"]');
        const b = board.querySelector('[data-card="' + lid + '"]');
        if (!a || !b) return;
        const ar = a.getBoundingClientRect(), brr = b.getBoundingClientRect();
        const x1 = ar.left - br.left + ar.width * .5, y1 = ar.top - br.top + ar.height * .5;
        const x2 = brr.left - br.left + brr.width * .5, y2 = brr.top - br.top + brr.height * .5;
        const dx = Math.max(40, Math.abs(x2 - x1) * .45);
        out += '<path class="cw-line" pathLength="100" d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
          ' C' + (x1 + dx).toFixed(1) + ' ' + y1.toFixed(1) + ' ' + (x2 - dx).toFixed(1) + ' ' + y2.toFixed(1) +
          ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '"/>';
      });
    });
    svg.innerHTML = out;
  }

  function showCaseFinal() {
    if (!MG.caseWallDone()) return;
    const host = document.getElementById('cwBody');
    if (!host || host.querySelector('.cw-final')) return;
    const el = document.createElement('div');
    el.className = 'cw-final';
    el.innerHTML = '<div class="cw-final-card">' +
      '<div class="cw-kicker">全 案 · 红 线</div>' +
      '<h2>四代人的账</h2>' +
      '<div class="cw-years">1947 — 1984 — 2011 — 2024 — 2025</div>' +
      '<p>一九四七，桥断了，老鲁替罪。<br>一九八四，书款短了，何秀云坠楼。<br>' +
      '二〇一一，版税少了，岳鸣山坠楼。<br>二〇二四，陈默发现铁盒，被剪断安全扣。<br>' +
      '二〇二五，沈晚读到最后一页，被合上。</p>' +
      '<blockquote>「把账做平，把活人做成沉默。」</blockquote>' +
      '<p class="cw-final-last">四代人，一双手法。<br>这一次，账在你手里。</p>' +
      '<button class="btn" id="cwFinalClose">合 上 案 卷</button></div>';
    host.appendChild(el);
    const btn = document.getElementById('cwFinalClose');
    if (btn) btn.onclick = closeCaseWall;
    MG.AUD.sfx('heart');
  }

  /* ---------------- 全档案检索 + 人物关系 ---------------- */
  let arTab = 'search', arQuery = '', arType = 'all', arGraph = null, arSelected = null;

  function openArchive(tab) {
    arTab = tab || 'search';
    arQuery = '';
    arType = 'all';
    arSelected = null;
    renderArchive();
    document.getElementById('archive').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
    setTimeout(function () { const i = document.getElementById('arSearch'); if (i) i.focus(); }, 40);
  }

  function closeArchive() {
    if (arGraph) { arGraph.destroy(); arGraph = null; }
    const el = document.getElementById('archive');
    if (el) el.classList.remove('open');
    document.body.style.overflow = '';
  }

  function visibleRelations() {
    const ns = (typeof RELATION_NODES !== 'undefined' ? RELATION_NODES : []).filter(function (n) {
      return MG.needOk(n.need || {});
    });
    const ids = {};
    ns.forEach(function (n) { ids[n.id] = 1; });
    const es = (typeof RELATIONS !== 'undefined' ? RELATIONS : []).filter(function (e) {
      return ids[e.a] && ids[e.b] && MG.needOk(e.need || {});
    });
    return { nodes: ns, edges: es };
  }

  function renderArchive() {
    if (arGraph) { arGraph.destroy(); arGraph = null; }
    const rel = visibleRelations();
    const tabs = '<button class="ar-tab ' + (arTab === 'search' ? 'on' : '') + '" data-artab="search">检 索</button>' +
      '<button class="ar-tab ' + (arTab === 'graph' ? 'on' : '') + '" data-artab="graph">关 系 图 谱</button>';
    const head = '<div class="ar-head"><div><div class="cw-kicker">青 梧 档 案 局</div>' +
      '<h2>' + (arTab === 'search' ? '全 档 案 检 索' : '人 物 关 系 图 谱') + '</h2>' +
      '<p>' + (arTab === 'search'
        ? '线索、证物、章节、场景、对话、人物、时间轴，全在一处。支持 "原句"、人物:、年份:、-排除。'
        : '显示已解锁的人物与关系。拖动节点、滚轮缩放、点击看档案。') + '</p></div>' +
      '<div class="ar-tabs">' + tabs + '</div><button class="close-x" id="arClose" aria-label="关闭档案">✕</button></div>';

    let body = '';
    if (arTab === 'search') {
      const types = [['all', '全部'], ['clue', '线索'], ['chapter', '章节'], ['scene', '场景'],
        ['dialogue', '对话'], ['char', '人物'], ['timeline', '时间轴'], ['item', '证物']];
      const chips = types.map(function (t) {
        return '<button class="ar-chip ' + (arType === t[0] ? 'on' : '') + '" data-artype="' + t[0] + '">' + t[1] + '</button>';
      }).join('');
      body = '<div class="ar-searchbar"><span class="ar-ico">⌕</span>' +
        '<input id="arSearch" class="ar-input" type="search" autocomplete="off" spellcheck="false" ' +
        'placeholder="搜一个人、一条线索、一句话…" value="' + esc(arQuery) + '">' +
        '<button class="ar-clear" id="arClear" title="清空">✕</button></div>' +
        '<div class="ar-filters">' + chips + '</div>' +
        '<div class="ar-results" id="arResults"></div>';
    } else {
      body = '<div class="ar-graphwrap"><div class="ar-graph-host"><canvas id="arGraph"></canvas>' +
        '<div class="ar-legend">' +
        ['血缘', '旧识', '共谋', '债', '谎言', '调查'].map(function (t) {
          return '<span><i style="background:' + (GRAPH.colors[t] || '#888') + '"></i>' + t + '</span>';
        }).join('') + '</div>' +
        '<div class="ar-gcount">' + rel.nodes.length + ' 人 · ' + rel.edges.length + ' 条关系</div>' +
        '<div class="ar-gtools"><button id="arReset">复 位</button></div></div>' +
        '<aside class="ar-side" id="arSide"><div class="ar-side-empty">点击一个人物，查看他与别人的关系。</div></aside></div>';
    }

    document.getElementById('arBody').innerHTML = head + body;
    document.getElementById('arClose').onclick = closeArchive;
    MG.$$('[data-artab]').forEach(function (b) {
      b.onclick = function () { arTab = b.dataset.artab; renderArchive(); };
    });

    if (arTab === 'search') {
      const input = document.getElementById('arSearch');
      input.oninput = function () { arQuery = input.value; renderArchiveResults(); };
      document.getElementById('arClear').onclick = function () {
        arQuery = ''; input.value = ''; renderArchiveResults(); input.focus();
      };
      MG.$$('[data-artype]').forEach(function (b) {
        b.onclick = function () { arType = b.dataset.artype; renderArchive(); };
      });
      renderArchiveResults();
    } else {
      const cv = document.getElementById('arGraph');
      arGraph = GRAPH.mount(cv, {
        nodes: rel.nodes, edges: rel.edges, reduceMotion: MG.settings.reduceMotion,
        onSelect: function (id) { showRelCard(id); }
      });
      const reset = document.getElementById('arReset');
      if (reset) reset.onclick = function () { if (arGraph) arGraph.reset(); };
      if (arSelected) showRelCard(arSelected);
    }
  }

  function renderArchiveResults() {
    const host = document.getElementById('arResults');
    if (!host || typeof ARCHIVE === 'undefined') return;
    if (!arQuery.trim()) {
      const st = ARCHIVE.stats();
      const order = ['clue', 'chapter', 'scene', 'dialogue', 'char', 'timeline', 'item'];
      host.innerHTML = '<div class="ar-empty"><b>从哪一页开始？</b>' +
        '<p>输入关键词，或试试：<button class="ar-ex" data-ex="217">217</button>' +
        '<button class="ar-ex" data-ex="人物:岳鸣山">人物:岳鸣山</button>' +
        '<button class="ar-ex" data-ex="年份:1984">年份:1984</button>' +
        '<button class="ar-ex" data-ex="&quot;最后一页&quot;">"最后一页"</button></p>' +
        '<div class="ar-stats">' + order.filter(function (t) { return st[t]; }).map(function (t) {
          return '<span><b>' + st[t] + '</b>' + (ARCHIVE.types[t] || t) + '</span>';
        }).join('') + '</div></div>';
      MG.$$('.ar-ex').forEach(function (b) {
        b.onclick = function () {
          arQuery = b.dataset.ex; const i = document.getElementById('arSearch'); if (i) { i.value = arQuery; i.focus(); }
          renderArchiveResults();
        };
      });
      return;
    }
    const rows = ARCHIVE.query(arQuery, { type: arType, needOk: MG.needOk, limit: 50 });
    if (!rows.length) {
      host.innerHTML = '<div class="ar-empty"><b>没有找到。</b><p>试试更短的词，或去掉类型筛选。</p></div>';
      return;
    }
    host.innerHTML = '<div class="ar-count">' + rows.length + ' 条结果</div>' +
      rows.map(function (d, i) {
        return '<button class="ar-row" data-ari="' + i + '">' +
          '<span class="ar-type t-' + d.type + '">' + (ARCHIVE.types[d.type] || d.type) + '</span>' +
          '<span class="ar-main"><b>' + ARCHIVE.highlight(d.title, arQuery) + '</b>' +
          '<span class="ar-snip">' + ARCHIVE.snippet(d, arQuery, 100) + '</span></span>' +
          '<span class="ar-go">→</span></button>';
      }).join('');
    MG.$$('.ar-row').forEach(function (b) {
      b.onclick = function () { openArchiveItem(rows[+b.dataset.ari]); };
    });
  }

  function openArchiveItem(doc) {
    if (!doc) return;
    closeArchive();
    const r = doc.ref || {};
    try {
      if (r.type === 'clue') { openClues(); MG.toast('已翻到线索：' + doc.title); }
      else if (r.type === 'item') { openItems(); MG.toast('已翻到证物：' + doc.title); }
      else if (r.type === 'chapter') {
        if ((r.index || 0) > (MG.state.maxChapter || 0)) { MG.toast('这一节还没读到。'); return; }
        MG.gotoChapter(r.index);
      } else if (r.type === 'scene') {
        if (!MG.flag((MAPS[r.kind] || {}).flag)) { MG.toast('这张地图还没打开。'); return; }
        MG.gotoScene(r.kind, r.id);
      } else if (r.type === 'dialogue') { openChat(r.who); }
      else if (r.type === 'char') { openChars(); MG.toast('已翻到人物：' + doc.title); }
      else if (r.type === 'timeline') { openCaseWall(); }
    } catch (e) { MG.toast('这条档案暂时打不开。'); }
  }

  function showRelCard(id) {
    arSelected = id;
    const side = document.getElementById('arSide');
    if (!side) return;
    const n = (typeof RELATION_NODES !== 'undefined' ? RELATION_NODES : []).filter(function (x) { return x.id === id; })[0];
    if (!n) return;
    const rel = visibleRelations();
    const list = rel.edges.filter(function (e) { return e.a === id || e.b === id; }).map(function (e) {
      const other = rel.nodes.filter(function (x) { return x.id === (e.a === id ? e.b : e.a); })[0];
      return '<div class="ar-rel"><i style="background:' + (GRAPH.colors[e.type] || '#888') + '"></i>' +
        '<b>' + esc(other ? other.n : '?') + '</b><span>' + esc(e.type) + ' · ' + esc(e.label || '') + '</span></div>';
    }).join('') || '<div class="ar-side-empty">还没有可显示的关系。</div>';
    side.innerHTML = '<div class="ar-person"><div class="ar-avatar" style="border-color:' +
      ((GRAPH && GRAPH.colors && GRAPH.colors[n.g]) || '#c8a25a') + '">' + esc((n.n || '?').slice(0, 1)) + '</div>' +
      '<div><b>' + esc(n.n) + '</b><span>' + esc(n.g) + ' · ' + esc(n.role || '') + '</span></div></div>' +
      '<div class="ar-rel-list">' + list + '</div>';
  }

  /* ---------------- 对质审问 ---------------- */
  let cfSession = null, cfDef = null, cfStmt = null, cfEv = null, cfRewarded = false;

  function openConfront(id) {
    if (typeof INTERROGATIONS === 'undefined') { MG.toast('对质资料还没加载。'); return; }
    const avail = INTERROGATIONS.filter(function (d) { return MG.needOk(d.need || {}); });
    if (!avail.length) { MG.toast('还没有可以当面对质的人。'); return; }
    if (id) {
      const def = avail.filter(function (d) { return d.id === id; })[0];
      if (!def) { MG.toast('这个人还不到对质的时候。'); return; }
      startConfront(def);
    } else {
      cfSession = null; cfDef = null;
      renderConfront();
      document.getElementById('confront').classList.add('open');
      document.body.style.overflow = 'hidden';
      MG.AUD.sfx('page');
    }
  }

  function closeConfront() {
    document.getElementById('confront').classList.remove('open');
    cfSession = null; cfDef = null; cfStmt = null; cfEv = null; cfRewarded = false;
    document.body.style.overflow = '';
  }

  function startConfront(def) {
    cfDef = def;
    cfSession = INTERROGATION.create(def, { hasClue: MG.hasClue, hasItem: MG.hasItem });
    cfStmt = def.statements[0] ? def.statements[0].id : null;
    cfEv = null;
    cfRewarded = false;
    renderConfront();
    document.getElementById('confront').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }

  function evidenceLabel(id) {
    if (CLUES[id]) return CLUES[id].t;
    if (ITEMS[id]) return ITEMS[id].t;
    return id;
  }

  function ownedEvidence(def) {
    const rel = (def.contradictions || []).map(function (c) { return c.evidence; });
    const clues = Object.keys(CLUES).filter(function (id) { return MG.hasClue(id); });
    const items = Object.keys(ITEMS).filter(function (id) { return MG.hasItem(id); });
    const all = clues.concat(items);
    all.sort(function (a, b) {
      const ra = rel.indexOf(a) >= 0 ? 0 : 1, rb = rel.indexOf(b) >= 0 ? 0 : 1;
      if (ra !== rb) return ra - rb;
      return evidenceLabel(a).localeCompare(evidenceLabel(b), 'zh');
    });
    return all;
  }

  function renderConfront() {
    const host = document.getElementById('cfBody');
    if (!cfSession) {
      const avail = INTERROGATIONS.filter(function (d) { return MG.needOk(d.need || {}); });
      const cards = avail.map(function (d) {
        const done = MG.confrontDone(d.id);
        return '<button class="cf-card ' + (done ? 'done' : '') + '" data-cfstart="' + d.id + '">' +
          '<img src="' + esc(d.img) + '" alt="">' +
          '<div class="cf-card-body"><div class="cf-card-top"><b>' + esc(d.name) + '</b>' +
          '<span>' + (done ? '已开口' : '未对质') + '</span></div>' +
          '<span class="cf-role">' + esc(d.role) + '</span>' +
          '<p>' + esc(d.intro) + '</p></div></button>';
      }).join('');
      host.innerHTML = '<div class="cf-head"><div><div class="cw-kicker">对 质 室</div><h2>让 他 开 口</h2>' +
        '<p>追问会提高压力，也会消耗他的镇定；出示错证据，他会重新把嘴闭上。沉默有时比追问更有用。</p></div>' +
        '<button class="close-x" id="cfClose">✕</button></div>' +
        '<div class="cf-list">' + (cards || '<div class="ar-empty">还没有可对质的人。</div>') + '</div>';
      document.getElementById('cfClose').onclick = closeConfront;
      MG.$$('[data-cfstart]').forEach(function (b) {
        b.onclick = function () { startConfront(avail.filter(function (d) { return d.id === b.dataset.cfstart; })[0]); };
      });
      return;
    }

    const def = cfDef, st = cfSession.state, p = cfSession.progress();
    const stmts = def.statements.filter(function (s) { return st.revealed.indexOf(s.id) >= 0; });
    const asked = {};
    st.asked.forEach(function (q) { asked[q] = 1; });
    const qs = def.questions.map(function (q) {
      return '<button class="cf-q" data-cfq="' + q.id + '" ' + (asked[q.id] ? 'disabled' : '') + '>' + esc(q.q) + '</button>';
    }).join('');
    const stmtHtml = stmts.map(function (s) {
      const exposed = st.exposed.indexOf(s.id) >= 0;
      return '<button class="cf-stmt ' + (cfStmt === s.id ? 'sel ' : '') + (exposed ? 'exposed' : '') + '" data-cfs="' + s.id + '">' +
        '<span class="cf-mark">' + (exposed ? '✓' : '“') + '</span>' + esc(s.text) + '</button>';
    }).join('');
    const evs = ownedEvidence(def);
    const evHtml = evs.map(function (id) {
      return '<button class="cf-ev ' + (cfEv === id ? 'sel' : '') + '" data-cfe="' + esc(id) + '">' + esc(evidenceLabel(id)) + '</button>';
    }).join('');
    const logs = st.log.slice(-6).map(function (l) {
      return '<div class="cf-log ' + esc(l.who) + '"><b>' + (l.who === 'you' ? '你' : l.who === 'system' ? '·' : esc(def.name)) + '</b>' + esc(l.text) + '</div>';
    }).join('');

    host.innerHTML = '<div class="cf-head"><img class="cf-portrait" src="' + esc(def.img) + '" alt="">' +
      '<div class="cf-title"><div class="cw-kicker">对 质 · ' + esc(def.role) + '</div><h2>' + esc(def.name) + '</h2>' +
      '<div class="cf-bars"><div class="cf-bar"><span>压力</span><i><b style="width:' + p.pressure + '%"></b></i><em>' + p.pressure + '</em></div>' +
      '<div class="cf-bar composure"><span>镇定</span><i><b style="width:' + p.composure + '%"></b></i><em>' + p.composure + '</em></div></div></div>' +
      '<div class="cf-score"><b>' + p.exposed + '</b><span>/ ' + p.total + ' 破绽</span></div>' +
      '<button class="close-x" id="cfClose">✕</button></div>' +
      '<div class="cf-body"><div class="cf-left"><div class="cf-label">已听到的话</div>' +
      '<div class="cf-stmts">' + stmtHtml + '</div>' +
      '<div class="cf-label">追问</div><div class="cf-questions">' + qs + '</div></div>' +
      '<div class="cf-right"><div class="cf-label">手里的东西</div><div class="cf-evs">' + evHtml + '</div>' +
      '<div class="cf-actions"><button class="btn tiny" id="cfPress">追 问</button>' +
      '<button class="btn tiny gold" id="cfPresent">出 示</button>' +
      '<button class="btn tiny ghost" id="cfSilence">沉 默</button></div>' +
      '<div class="cf-label">记录</div><div class="cf-logbox">' + logs + '</div></div></div>' +
      (p.over ? '<div class="cf-result ' + (p.won ? 'win' : 'lose') + '"><div class="cf-result-card">' +
        '<div class="cw-kicker">' + (p.won ? '对 质 成 立' : '对 质 中 断') + '</div>' +
        '<h2>' + (p.won ? '他 开 口 了' : '他 闭 上 了 嘴') + '</h2>' +
        '<p>' + esc(p.won ? def.win : def.fail) + '</p>' +
        (p.won ? '<div class="cf-rank">评价 · ' + p.rank + '</div>' : '') +
        '<div class="actions"><button class="btn" id="cfRetry">再 来 一 次</button>' +
        '<button class="btn ghost" id="cfExit">离 开</button></div></div></div>' : '');

    document.getElementById('cfClose').onclick = closeConfront;
    MG.$$('[data-cfs]').forEach(function (b) {
      b.onclick = function () { cfStmt = b.dataset.cfs; renderConfront(); };
    });
    MG.$$('[data-cfe]').forEach(function (b) {
      b.onclick = function () { cfEv = b.dataset.cfe; renderConfront(); };
    });
    MG.$$('[data-cfq]').forEach(function (b) {
      b.onclick = function () { cfSession.ask(b.dataset.cfq); renderConfront(); };
    });
    const press = document.getElementById('cfPress');
    if (press) press.onclick = function () {
      if (!cfStmt) { MG.toast('先选一句他说过的话。'); return; }
      const r = cfSession.press(cfStmt);
      if (!r.ok) MG.toast(r.text);
      renderConfront();
    };
    const present = document.getElementById('cfPresent');
    if (present) present.onclick = function () {
      if (!cfStmt) { MG.toast('先选一句陈述。'); return; }
      if (!cfEv) { MG.toast('先在右边选一件东西。'); return; }
      const r = cfSession.present(cfStmt, cfEv);
      if (!r.ok) { MG.toast(r.text); MG.AUD.sfx('bad'); } else { MG.AUD.sfx('ok'); }
      cfEv = null;
      renderConfront();
    };
    const silence = document.getElementById('cfSilence');
    if (silence) silence.onclick = function () { cfSession.silence(); renderConfront(); };
    const retry = document.getElementById('cfRetry');
    if (retry) retry.onclick = function () { startConfront(def); };
    const exit = document.getElementById('cfExit');
    if (exit) exit.onclick = closeConfront;

    if (p.won && !cfRewarded) {
      cfRewarded = true;
      MG.confrontWin(def.id);
    }
  }

  /* ---------------- 读书会程序化案件 ---------------- */
  let cgCase = null, cgSession = null, cgSel = null, cgIso = null, cgBusy = false;

  function openCaseGen(seed) {
    if (typeof CASEGEN === 'undefined') { MG.toast('读书会还没准备好。'); return; }
    if (!cgCase || seed !== undefined) {
      const s = seed === undefined ? Date.now() : seed;
      cgCase = CASEGEN.generate(s);
      cgSession = CASEPLAY.create(cgCase);
      cgSel = null;
    }
    renderCaseGen();
    document.getElementById('casegen').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }

  function closeCaseGen() {
    if (cgIso) { cgIso.destroy(); cgIso = null; }
    document.getElementById('casegen').classList.remove('open');
    document.body.style.overflow = '';
  }

  function newCase(daily) {
    if (cgBusy) return;
    cgBusy = true;
    const seed = daily ? CASEGEN.dailySeed() : (Date.now() ^ Math.floor(Math.random() * 999999));
    setTimeout(function () {
      cgCase = CASEGEN.generate(seed);
      cgSession = CASEPLAY.create(cgCase);
      cgSel = null;
      cgBusy = false;
      renderCaseGen();
    }, 30);
  }

  function renderCaseGen() {
    if (!cgCase) return;
    if (cgIso) { cgIso.destroy(); cgIso = null; }
    const c = cgCase, st = cgSession.state;
    const room = c.rooms[c.crimeRoom], time = c.times[c.crimeTime];
    const suspects = c.suspects.map(function (s, i) {
      return '<button class="cg-suspect ' + (cgSel === i ? 'sel' : '') + '" data-cg="' + i + '">' +
        '<img src="' + esc(s.img) + '" alt="">' +
        '<b>' + esc(s.n) + '</b><span>' + esc(s.role) + '</span>' +
        '<em>自称：' + esc(c.rooms[s.claimRoom].n) + ' · ' + esc(c.times[s.claimTime]) + '</em></button>';
    }).join('');
    const clues = c.clues.map(function (x, i) {
      return '<div class="cg-clue"><b>' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</b><span>' + esc(x.text) + '</span></div>';
    }).join('');
    const done = st.over;
    document.getElementById('cgBody').innerHTML =
      '<div class="cg-head"><div><div class="cw-kicker">读 书 会 · 第 ' + (MG.caseCount() + 1) + ' 案</div>' +
      '<h2>' + esc(c.victim.n) + ' 之 死</h2>' +
      '<div class="cg-meta"><span>死者 · ' + esc(c.victim.role) + '</span>' +
      '<span>现场 · ' + esc(room.n) + '</span><span>凶器 · ' + esc(c.weapon) + '</span>' +
      '<span>时间 · ' + esc(time) + '</span></div></div>' +
      '<div class="cg-nav"><button class="btn tiny" id="cgDaily">每 日 一 案</button>' +
      '<button class="btn tiny ghost" id="cgNew">换 一 案</button>' +
      '<button class="close-x" id="cgClose">✕</button></div></div>' +
      '<div class="cg-main"><div class="cg-left"><div class="cg-iso"><canvas id="cgIso"></canvas></div>' +
      '<div class="cg-label">六名读书会成员</div><div class="cg-suspects">' + suspects + '</div>' +
      '<div class="actions cg-actions"><button class="btn gold" id="cgAccuse" ' + (done ? 'disabled' : '') + '>指 认 凶 手</button>' +
      '<span class="cg-tip">' + (st.attempts ? '已指认 ' + st.attempts + ' / 3 次' : '选中一个人，再指认。') + '</span></div></div>' +
      '<aside class="cg-right"><div class="cg-label">案卷 · 线索</div><div class="cg-clues">' + clues + '</div>' +
      '<div class="cg-label">记录</div><div class="cg-log">' + (st.log.length ? st.log.map(function (l) {
        return '<div><b>' + (l.who === 'you' ? '你' : '·') + '</b>' + esc(l.text) + '</div>';
      }).join('') : '<div class="cg-empty">还没有指认。</div>') + '</div></aside></div>' +
      (done ? '<div class="cg-result ' + (st.solved ? 'win' : 'lose') + '"><div class="cg-result-card">' +
        '<div class="cw-kicker">' + (st.solved ? '读 书 会 · 结 案' : '本 案 封 存') + '</div>' +
        '<h2>' + (st.solved ? '就 是 他' : '三 次 都 错 了') + '</h2>' +
        '<p>' + (st.solved
          ? '凶手是' + esc(c.suspects[c.culprit].n) + '。' + esc(c.motive) + '。凶器是' + esc(c.weapon) + '，案发在' + esc(room.n) + '，' + esc(time) + '。'
          : '正确答案是' + esc(c.suspects[c.culprit].n) + '。' + esc(c.motive) + '。') + '</p>' +
        (st.solved ? '<div class="cf-rank">评分 · ' + cgSession.score() + '</div>' : '') +
        '<div class="actions"><button class="btn" id="cgAgain">再 来 一 案</button>' +
        '<button class="btn ghost" id="cgExit">离 开</button></div></div></div>' : '');

    document.getElementById('cgClose').onclick = closeCaseGen;
    document.getElementById('cgNew').onclick = function () { newCase(false); };
    document.getElementById('cgDaily').onclick = function () { newCase(true); };
    MG.$$('[data-cg]').forEach(function (b) {
      b.onclick = function () { cgSel = +b.dataset.cg; renderCaseGen(); };
    });
    const acc = document.getElementById('cgAccuse');
    if (acc) acc.onclick = function () {
      if (cgSel === null) { MG.toast('先选一个读书会成员。'); return; }
      const r = cgSession.accuse(cgSel);
      if (r.solved) { MG.caseWin(cgCase.seed); MG.AUD.sfx('ok'); }
      else MG.AUD.sfx('bad');
      renderCaseGen();
    };
    const again = document.getElementById('cgAgain');
    if (again) again.onclick = function () { newCase(false); };
    const exit = document.getElementById('cgExit');
    if (exit) exit.onclick = closeCaseGen;

    const cv = document.getElementById('cgIso');
    if (cv && window.ISO) {
      cgIso = ISO.mount(cv, {
        rooms: c.rooms.map(function (r, i) {
          return { id: 'r' + i, name: r.n, x: r.x, y: r.y, w: r.w, h: r.h, person: false, locked: false, done: i === c.crimeRoom };
        }),
        theme: 'old', reduceMotion: true
      });
    }
  }

  /* ---------------- 法证室 ---------------- */
  let labGame = null, labType = null, labSel = null;

  const LABS = [
    { id: 'fingerprint', t: '指纹比对', d: '四枚候选指纹，只有一枚与现场相符。', icon: '◉' },
    { id: 'ink', t: '墨迹展开', d: '调整溶剂，让三种墨迹走到正确的位置。', icon: '≋' },
    { id: 'fiber', t: '纸张纤维', d: '移动放大镜，在纸纤维里找到水印。', icon: '⌕' }
  ];

  function openLab() {
    labType = null;
    labSel = null;
    renderLab();
    document.getElementById('lab').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }

  function closeLab() {
    if (labGame && labGame.destroy) labGame.destroy();
    labGame = null; labType = null; labSel = null;
    document.getElementById('lab').classList.remove('open');
    document.body.style.overflow = '';
  }

  function labBackToList() { labType = null; labSel = null; renderLab(); }
  function bindLabBack() {
    const b = document.getElementById('labBackList');
    if (b) b.onclick = labBackToList;
  }

  function renderLab() {
    if (labGame && labGame.destroy) { labGame.destroy(); labGame = null; }
    const host = document.getElementById('labBody');
    if (!labType) {
      host.innerHTML = '<div class="lab-head"><div><div class="cw-kicker">法 证 室</div><h2>让 物 证 说 话</h2>' +
        '<p>指纹、墨迹、纸张。三件东西不会说谎，但会被人摆错位置。</p></div>' +
        '<button class="close-x" id="labClose">✕</button></div><div class="lab-list">' +
        LABS.map(function (l) {
          const done = MG.labDone(l.id);
          return '<button class="lab-card ' + (done ? 'done' : '') + '" data-lab="' + l.id + '">' +
            '<span class="lab-ico">' + l.icon + '</span><b>' + l.t + '</b><p>' + l.d + '</p>' +
            '<em>' + (done ? '已完成' : '进入检验') + '</em></button>';
        }).join('') + '</div>';
      document.getElementById('labClose').onclick = closeLab;
      bindLabBack();
      MG.$$('[data-lab]').forEach(function (b) {
        b.onclick = function () { labType = b.dataset.lab; labSel = null; renderLab(); };
      });
      return;
    }

    const lab = LABS.filter(function (l) { return l.id === labType; })[0];
    if (labType === 'fingerprint') {
      host.innerHTML = '<div class="lab-head"><div><div class="cw-kicker">法 证 · 指 纹</div><h2>指纹比对</h2>' +
        '<p>现场指纹在左。选出同一枚指纹。纹路会随角度轻微变形。</p></div>' +
        '<button class="btn tiny ghost" id="labBackList">返 回</button><button class="close-x" id="labClose">✕</button></div>' +
        '<div class="fp-wrap"><div class="fp-latent"><span>现场</span><canvas id="fpTarget"></canvas></div>' +
        '<div class="fp-grid">' + [0, 1, 2, 3].map(function (i) {
          return '<button class="fp-cand ' + (labSel === i ? 'sel' : '') + '" data-fp="' + i + '"><canvas id="fpC' + i + '"></canvas><b>' + 'ABCD'[i] + '</b></button>';
        }).join('') + '</div></div>' +
        '<div class="lab-actions"><button class="btn gold" id="fpGo">比 对</button>' +
        '<span id="fpMsg" class="lab-msg">选择一枚候选指纹。</span></div>';
      document.getElementById('labClose').onclick = closeLab;
      bindLabBack();
      const target = document.getElementById('fpTarget');
      const cvs = [0, 1, 2, 3].map(function (i) { return document.getElementById('fpC' + i); });
      labGame = FORENSIC.fingerprint(target, cvs);
      MG.$$('[data-fp]').forEach(function (b) {
        b.onclick = function () {
          labSel = +b.dataset.fp;
          MG.$$('[data-fp]').forEach(function (x) { x.classList.toggle('sel', x === b); });
        };
      });
      const go = document.getElementById('fpGo');
      if (go) go.onclick = function () {
        if (labSel === null) { MG.toast('先选一枚候选。'); return; }
        const r = labGame.compare(labSel);
        if (r.ok) { MG.labWin('fingerprint'); MG.AUD.sfx('ok'); renderLabResult('指纹比对', r.score); }
        else {
          const msg = document.getElementById('fpMsg');
          if (msg) msg.textContent = '相似度 ' + r.score + '，不是这一枚。';
          MG.AUD.sfx('bad');
        }
      };
      return;
    }

    if (labType === 'ink') {
      host.innerHTML = '<div class="lab-head"><div><div class="cw-kicker">法 证 · 墨 迹</div><h2>墨迹展开</h2>' +
        '<p>三色墨点会随溶剂展开。把溶剂调到合适的位置，让色带与参考一致。</p></div>' +
        '<button class="btn tiny ghost" id="labBackList">返 回</button><button class="close-x" id="labClose">✕</button></div>' +
        '<div class="ink-wrap"><canvas id="inkCv"></canvas></div>' +
        '<div class="ink-controls"><input id="inkRange" type="range" min="0" max="100" value="50">' +
        '<button class="btn gold" id="inkGo">展 开</button><span id="inkMsg" class="lab-msg">参考带在上方。</span></div>';
      document.getElementById('labClose').onclick = closeLab;
      bindLabBack();
      labGame = FORENSIC.ink(document.getElementById('inkCv'), document.getElementById('inkRange'), function (ok, score) {
        if (ok) { MG.labWin('ink'); MG.AUD.sfx('ok'); renderLabResult('墨迹展开', score); }
        else { const m = document.getElementById('inkMsg'); if (m) m.textContent = '色带偏了（' + score + ' 分），再调。'; MG.AUD.sfx('bad'); }
      });
      document.getElementById('inkGo').onclick = function () { if (labGame) labGame.run(); };
      return;
    }

    if (labType === 'fiber') {
      host.innerHTML = '<div class="lab-head"><div><div class="cw-kicker">法 证 · 纸 张</div><h2>纸张纤维</h2>' +
        '<p>移动放大镜，找到纸里的水印暗记，然后点击。</p></div>' +
        '<button class="btn tiny ghost" id="labBackList">返 回</button><button class="close-x" id="labClose">✕</button></div>' +
        '<div class="fiber-wrap"><canvas id="fiberCv"></canvas></div>' +
        '<div class="lab-actions"><span id="fiberMsg" class="lab-msg">水印藏在纤维下面。</span></div>';
      document.getElementById('labClose').onclick = closeLab;
      bindLabBack();
      labGame = FORENSIC.fiber(document.getElementById('fiberCv'), function (ok, score) {
        if (ok) { MG.labWin('fiber'); MG.AUD.sfx('ok'); renderLabResult('纸张纤维', score); }
        else { const m = document.getElementById('fiberMsg'); if (m) m.textContent = '这里只有纤维。再找。'; MG.AUD.sfx('bad'); }
      });
      return;
    }
  }

  function renderLabResult(title, score) {
    const host = document.getElementById('labBody');
    const el = document.createElement('div');
    el.className = 'lab-result';
    el.innerHTML = '<div class="lab-result-card"><div class="cw-kicker">法 证 完 成</div>' +
      '<h2>' + esc(title) + '</h2><p>物证已归档。它不会替你指认，但会让一句谎话变得更薄。</p>' +
      '<div class="cf-rank">评分 · ' + score + '</div>' +
      '<div class="actions"><button class="btn" id="labBack">回 法 证 室</button></div></div>';
    host.appendChild(el);
    document.getElementById('labBack').onclick = function () { el.remove(); labType = null; renderLab(); };
  }

  /* ---------------- 音频混音 ---------------- */
  let mixRaf = 0;

  function openMixer() {
    renderMixer();
    document.getElementById('mixer').classList.add('open');
    document.body.style.overflow = 'hidden';
    if (window.AUDIO) AUDIO.start();
    tickMixer();
  }

  function closeMixer() {
    cancelAnimationFrame(mixRaf);
    document.getElementById('mixer').classList.remove('open');
    document.body.style.overflow = '';
  }

  function tickMixer() {
    const cv = document.getElementById('mixViz');
    if (cv && window.AUDIO) AUDIO.visualize(cv);
    mixRaf = requestAnimationFrame(tickMixer);
  }

  function renderMixer() {
    const m = window.AUDIO ? AUDIO.getMix() : { master: .7, drone: .5, strings: .5, rain: .5, heart: .5, piano: .4 };
    const rows = [
      ['master', '总音量'], ['drone', '低频 drone'], ['strings', '弦乐'],
      ['rain', '雨声'], ['heart', '心跳'], ['piano', '钢琴']
    ].map(function (r) {
      return '<div class="mix-row"><label>' + r[1] + '</label>' +
        '<input type="range" min="0" max="100" value="' + Math.round((m[r[0]] || 0) * 100) + '" data-mix="' + r[0] + '">' +
        '<em data-mixv="' + r[0] + '">' + Math.round((m[r[0]] || 0) * 100) + '</em></div>';
    }).join('');
    document.getElementById('mixBody').innerHTML =
      '<div class="mix-head"><div><div class="cw-kicker">声 音 室</div><h2>动 态 混 音</h2>' +
      '<p>雨、低频、弦乐、心跳、钢琴，各自一层。拖动推子，声音会实时改变。</p></div>' +
      '<button class="close-x" id="mixClose">✕</button></div>' +
      '<div class="mix-main"><canvas id="mixViz"></canvas>' +
      '<div class="mix-rows">' + rows + '</div>' +
      '<div class="mix-row tension"><label>紧张度</label><input id="mixTension" type="range" min="0" max="100" value="30"><em>30</em></div>' +
      '<div class="mix-actions"><button class="btn tiny" id="mixToggle">' + (AUDIO.running ? '暂 停' : '启 动') + '</button>' +
      '<span class="lab-msg" id="mixStatus">' + (AUDIO.running ? '正在播放' : (AUDIO.ready ? '已静音' : '等待首次交互')) + '</span></div></div>';
    document.getElementById('mixClose').onclick = closeMixer;
    MG.$$('[data-mix]').forEach(function (el) {
      el.oninput = function () {
        const key = el.dataset.mix, v = +el.value / 100;
        const patch = {}; patch[key] = v;
        if (window.AUDIO) AUDIO.setMix(patch);
        const em = document.querySelector('[data-mixv="' + key + '"]');
        if (em) em.textContent = el.value;
      };
    });
    const ten = document.getElementById('mixTension');
    if (ten) ten.oninput = function () {
      if (window.AUDIO) AUDIO.setTension(+ten.value / 100);
      ten.nextElementSibling.textContent = ten.value;
    };
    const tg = document.getElementById('mixToggle');
    if (tg) tg.onclick = function () {
      if (!window.AUDIO) return;
      if (AUDIO.running) { AUDIO.stop(); tg.textContent = '启 动'; }
      else { AUDIO.start(); tg.textContent = '暂 停'; }
      const st = document.getElementById('mixStatus');
      if (st) st.textContent = AUDIO.running ? '正在播放' : '已静音';
    };
  }

  /* ---------------- 存档 v2 / 回放 ---------------- */
  let vaultSel = null, vaultTimer = 0;

  function openVault() {
    vaultSel = null;
    renderVault();
    document.getElementById('vault').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }

  function closeVault() {
    clearInterval(vaultTimer);
    document.getElementById('vault').classList.remove('open');
    document.body.style.overflow = '';
  }

  function vaultTime(t) {
    const d = new Date(t);
    return d.toLocaleDateString('zh-CN') + ' ' + d.toTimeString().slice(0, 5);
  }

  function renderVault() {
    if (typeof SAVE2 === 'undefined') { document.getElementById('vaultBody').innerHTML = '<div class="ar-empty">存档模块未加载。</div>'; return; }
    const snaps = SAVE2.list();
    const st = MG.state;
    const info = SAVE2.stats();
    const replay = SAVE2.replay();
    const diff = vaultSel ? SAVE2.diff(st, (snaps.filter(function (s) { return s.id === vaultSel; })[0] || {}).state) : null;
    const rows = snaps.map(function (s) {
      return '<div class="vault-row ' + (vaultSel === s.id ? 'sel' : '') + '">' +
        '<div class="vault-info"><b>' + esc(s.label || '快照') + '</b>' +
        '<span>' + esc(s.reason || '') + ' · ' + vaultTime(s.at) + '</span></div>' +
        '<div class="vault-btns"><button data-vdiff="' + s.id + '">对比</button>' +
        '<button data-vrestore="' + s.id + '">读取</button>' +
        '<button data-vdel="' + s.id + '">删除</button></div></div>';
    }).join('') || '<div class="ar-empty">还没有快照。按「立即快照」存一张。</div>';

    document.getElementById('vaultBody').innerHTML =
      '<div class="vault-head"><div><div class="cw-kicker">档 案 库</div><h2>存 档 与 回 放</h2>' +
      '<p>当前第 ' + ((st.chapter || 0) + 1) + ' 节 · ' + (st.clues || []).length + ' 条线索 · ' +
      Object.keys(MG.meta.ach || {}).length + ' 项成就</p></div>' +
      '<button class="close-x" id="vaultClose">✕</button></div>' +
      '<div class="vault-main"><div class="vault-left">' +
      '<div class="vault-bar"><button class="btn tiny gold" id="vSnap">立 即 快 照</button>' +
      '<button class="btn tiny ghost" id="vRepair">修 复</button>' +
      '<span class="lab-msg">' + info.count + ' 张 · ' + Math.round(info.bytes / 1024) + ' KB</span></div>' +
      '<div class="vault-list">' + rows + '</div>' +
      (diff ? '<div class="vault-diff"><b>与所选快照对比</b>' + diff.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="vault-label">存档码</div><textarea id="vaultCode" rows="3" placeholder="MQV2...."></textarea>' +
      '<div class="vault-bar"><button class="btn tiny" id="vExport">导 出</button>' +
      '<button class="btn tiny ghost" id="vImport">载 入</button></div>' +
      '</div><div class="vault-right"><div class="vault-label">行动回放 · ' + replay.length + ' 条</div>' +
      '<div class="vault-replay" id="vReplay">' + (replay.length ? replay.map(function (e, i) {
        return '<div class="vault-ev" data-vi="' + i + '"><span>' + vaultTime(e.t) + '</span>' + esc(e.text) + '</div>';
      }).join('') : '<div class="ar-empty">这一周目还没有行动记录。</div>') + '</div>' +
      '<div class="vault-bar"><button class="btn tiny ghost" id="vPlay">回 放</button></div></div></div>';

    document.getElementById('vaultClose').onclick = closeVault;
    document.getElementById('vSnap').onclick = function () { SAVE2.capture('手动快照'); renderVault(); MG.toast('快照已保存。'); };
    document.getElementById('vRepair').onclick = function () { const n = SAVE2.repair(); renderVault(); MG.toast('已检查并保留 ' + n + ' 张快照。'); };
    MG.$$('[data-vdiff]').forEach(function (b) { b.onclick = function () { vaultSel = b.dataset.vdiff; renderVault(); }; });
    MG.$$('[data-vrestore]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('读取这张快照？当前未保存的进度会丢失。')) return;
        if (SAVE2.restore(b.dataset.vrestore)) { closeVault(); MG.toast('已读取快照。'); }
      };
    });
    MG.$$('[data-vdel]').forEach(function (b) {
      b.onclick = function () { SAVE2.remove(b.dataset.vdel); if (vaultSel === b.dataset.vdel) vaultSel = null; renderVault(); };
    });
    document.getElementById('vExport').onclick = function () {
      const ta = document.getElementById('vaultCode');
      ta.value = SAVE2.exportCode(); ta.select();
      MG.toast('存档码已生成，可复制。');
    };
    document.getElementById('vImport').onclick = function () {
      const r = SAVE2.importCode(document.getElementById('vaultCode').value);
      if (r.ok) { closeVault(); MG.toast('存档码已载入。'); }
      else MG.toast(r.error || '存档码无效。');
    };
    const play = document.getElementById('vPlay');
    if (play) play.onclick = function () {
      clearInterval(vaultTimer);
      const evs = MG.$$('.vault-ev');
      evs.forEach(function (e) { e.classList.remove('on'); });
      let i = 0;
      vaultTimer = setInterval(function () {
        if (i >= evs.length) { clearInterval(vaultTimer); return; }
        evs[i].classList.add('on');
        evs[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        i++;
      }, 180);
    };
  }

  /* ---------------- 二周目 / 导演剪辑 ---------------- */
  let ngTab = 'carry', ngDirector = false, ngCarry = {};

  function openNGPlus() {
    if (typeof NGPLUS === 'undefined' || !NGPLUS.available()) { MG.toast('至少读完一个结局，才能开始第二遍。'); return; }
    ngTab = 'carry';
    if (!Object.keys(ngCarry).length) ngCarry = { d_217: true, d_silence: true };
    renderNGPlus();
    document.getElementById('ngplus').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }

  function closeNGPlus() {
    document.getElementById('ngplus').classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderNGPlus() {
    const tabs = '<button class="ng-tab ' + (ngTab === 'carry' ? 'on' : '') + '" data-ngtab="carry">继 承</button>' +
      '<button class="ng-tab ' + (ngTab === 'graph' ? 'on' : '') + '" data-ngtab="graph">结 局 图 谱</button>' +
      '<button class="ng-tab ' + (ngTab === 'deleted' ? 'on' : '') + '" data-ngtab="deleted">删 除 场 景</button>';
    let body = '';
    if (ngTab === 'carry') {
      const opts = NGPLUS.carryOptions();
      const cards = opts.map(function (o) {
        return '<button class="ng-carry ' + (ngCarry[o.id] ? 'on' : '') + '" data-ngcarry="' + o.id + '">' +
          '<b>' + esc(o.t) + '</b><span>' + esc(o.d) + '</span></button>';
      }).join('');
      body = '<div class="ng-body"><div class="ng-left"><div class="ng-label">带进第二遍的三条结论</div>' +
        '<div class="ng-carries">' + cards + '</div>' +
        '<label class="ng-toggle"><input type="checkbox" id="ngDirector" ' + (ngDirector ? 'checked' : '') + '> 导演剪辑模式 <span>章节旁白 + 删除场景</span></label>' +
        '<div class="ng-note">第二遍会从序章重新开始；成就、图鉴、画册、法证、读书会记录保留。带走的只是结论，不是答案。</div>' +
        '<div class="actions"><button class="btn gold" id="ngStart">开 始 第 二 遍</button></div></div>' +
        '<aside class="ng-right"><div class="ng-label">路线统计</div>' + ngStats() + '</aside></div>';
    } else if (ngTab === 'graph') {
      const nodes = NGPLUS.endingGraph();
      const lines = nodes.map(function (n) {
        return '<line x1="50" y1="50" x2="' + n.x + '" y2="' + n.y + '" class="ng-edge ' + (n.unlocked ? 'on' : '') + '"/>';
      }).join('');
      const circles = nodes.map(function (n) {
        return '<g class="ng-node ' + (n.unlocked ? 'on' : '') + '"><circle cx="' + n.x + '" cy="' + n.y + '" r="2.2"/>' +
          '<text x="' + n.x + '" y="' + (n.y - 3.2) + '" text-anchor="middle">' + esc(n.t) + '</text></g>';
      }).join('');
      body = '<div class="ng-graph"><svg viewBox="0 0 100 100">' + lines +
        '<circle cx="50" cy="50" r="4" class="ng-hub"/><text x="50" y="48" text-anchor="middle" class="ng-hubtext">书</text>' +
        circles + '</svg></div>' + ngStats();
    } else {
      body = '<div class="ng-body"><div class="ng-left"><div class="ng-label">删 除 场 景</div>' +
        NGPLUS.deletedScenes().map(function (s) {
          return '<details class="ng-scene"><summary>' + esc(s.t) + '<span>' + esc(s.act) + '</span></summary>' +
            '<p>' + esc(s.body).replace(/\n/g, '<br>') + '</p></details>';
        }).join('') + '</div><aside class="ng-right"><div class="ng-label">说明</div>' +
        '<div class="ng-note">这些场景不在正篇里。导演剪辑模式下，它们会作为旁白出现。</div></aside></div>';
    }
    document.getElementById('ngBody').innerHTML =
      '<div class="ng-head"><div><div class="cw-kicker">第 二 遍 · 导 演 剪 辑</div><h2>带 着 记 忆 重 读</h2>' +
      '<p>' + (MG.state.ngPlus ? '当前已经是第 ' + MG.state.ngPlus + ' 遍。' : '读完至少一个结局后解锁。') + '</p></div>' +
      '<div class="ng-tabs">' + tabs + '</div><button class="close-x" id="ngClose">✕</button></div>' + body;
    document.getElementById('ngClose').onclick = closeNGPlus;
    MG.$$('[data-ngtab]').forEach(function (b) {
      b.onclick = function () { ngTab = b.dataset.ngtab; renderNGPlus(); };
    });
    MG.$$('[data-ngcarry]').forEach(function (b) {
      b.onclick = function () {
        const id = b.dataset.ngcarry;
        if (ngCarry[id]) delete ngCarry[id];
        else if (Object.keys(ngCarry).length < 3) ngCarry[id] = true;
        else MG.toast('最多带走三条结论。');
        renderNGPlus();
      };
    });
    const dir = document.getElementById('ngDirector');
    if (dir) dir.onchange = function () { ngDirector = dir.checked; };
    const start = document.getElementById('ngStart');
    if (start) start.onclick = function () {
      const carry = Object.keys(ngCarry);
      if (!carry.length) { MG.toast('至少带走一条结论。'); return; }
      if (MG.state.ngPlus && !confirm('重新开始第二遍？当前进度会丢失。')) return;
      if (NGPLUS.start({ carry: carry, director: ngDirector })) {
        closeNGPlus();
        MG.toast(ngDirector ? '第二遍 · 导演剪辑，开始。' : '第二遍，开始。');
      }
    };
  }

  function ngStats() {
    const s = NGPLUS.stats();
    return '<div class="ng-stats"><div><b>' + s.runs + '</b><span>周目</span></div>' +
      '<div><b>' + s.endings + '</b><span>结局 / ' + s.total + '</span></div>' +
      '<div><b>' + Object.keys(s.groups).length + '</b><span>路线</span></div></div>' +
      '<div class="ng-groups">' + Object.keys(s.groups).map(function (g) {
        return '<span>' + esc(g) + ' · ' + s.groups[g] + '</span>';
      }).join('') + '</div>';
  }

  /* ---------------- 案件工坊 ---------------- */
  let wsCase = null, wsPlay = null, wsSel = null, wsPreview = null;

  function openWorkshop() {
    if (typeof WORKSHOP === 'undefined') { MG.toast('工坊模块未加载。'); return; }
    if (!wsCase) {
      const saved = WORKSHOP.list();
      wsCase = saved[0] || WORKSHOP.fromCase(CASEGEN.generate(Date.now() & 0xffff));
      wsCase = JSON.parse(JSON.stringify(wsCase));
    }
    renderWorkshop();
    document.getElementById('workshop').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }
  function closeWorkshop() {
    document.getElementById('workshop').classList.remove('open');
    document.body.style.overflow = '';
  }

  function wsOpts(list, sel, vals) {
    return list.map(function (v, i) {
      const val = vals ? vals[i] : i;
      return '<option value="' + val + '" ' + (String(sel) === String(val) ? 'selected' : '') + '>' + esc(v.n || v) + '</option>';
    }).join('');
  }

  function renderWorkshop() {
    const c = wsCase;
    const D = CASE_DATA;
    const base = '<div class="ws-basics">' +
      '<label>案件名<input data-wsb="title" value="' + esc(c.title || '') + '"></label>' +
      '<label>死者<input data-wsb="victim.n" value="' + esc(c.victim.n) + '"></label>' +
      '<label>身份<input data-wsb="victim.role" value="' + esc(c.victim.role) + '"></label>' +
      '<label>凶器<select data-wsb="weapon">' + wsOpts(D.weapons, c.weapon) + '</select></label>' +
      '<label>动机<select data-wsb="motive">' + wsOpts(D.motives, c.motive) + '</select></label>' +
      '<label>案发房间<select data-wsb="crimeRoom">' + wsOpts(D.rooms, c.crimeRoom) + '</select></label>' +
      '<label>案发时间<select data-wsb="crimeTime">' + wsOpts(D.times, c.crimeTime) + '</select></label>' +
      '<label>凶手<select data-wsb="culprit">' + c.suspects.map(function (s, i) {
        return '<option value="' + i + '" ' + (c.culprit === i ? 'selected' : '') + '>' + esc(s.n) + '</option>';
      }).join('') + '</select></label></div>';

    const srows = c.suspects.map(function (s, i) {
      return '<div class="ws-srow"><b>' + (i + 1) + '</b>' +
        '<input data-wss="' + i + '" data-k="n" value="' + esc(s.n) + '" placeholder="名字">' +
        '<input data-wss="' + i + '" data-k="role" value="' + esc(s.role) + '" placeholder="身份">' +
        '<select data-wss="' + i + '" data-k="room">' + wsOpts(D.rooms, s.room) + '</select>' +
        '<select data-wss="' + i + '" data-k="time">' + wsOpts(D.times, s.time) + '</select>' +
        '<span class="ws-alibi">自称 ' + esc(D.rooms[s.claimRoom].n) + ' · ' + esc(D.times[s.claimTime]) + '</span></div>';
    }).join('');

    const crows = c.clues.map(function (cl, i) {
      return '<div class="ws-crow"><b>' + (i + 1) + '</b>' +
        '<select data-wsc="' + i + '" data-k="type">' + WORKSHOP.types.map(function (t) {
          return '<option value="' + t.id + '" ' + (cl.type === t.id ? 'selected' : '') + '>' + t.t + '</option>';
        }).join('') + '</select>' +
        '<select data-wsc="' + i + '" data-k="s">' + c.suspects.map(function (s, j) {
          return '<option value="' + j + '" ' + (cl.s === j ? 'selected' : '') + '>' + esc(s.n) + '</option>';
        }).join('') + '</select>' +
        '<select data-wsc="' + i + '" data-k="r">' + wsOpts(D.rooms, cl.r === undefined ? 0 : cl.r) + '</select>' +
        '<select data-wsc="' + i + '" data-k="t">' + wsOpts(D.times, cl.t === undefined ? 0 : cl.t) + '</select>' +
        '<input data-wsc="' + i + '" data-k="text" value="' + esc(cl.text || '') + '" placeholder="线索文本（可留空自动生成）">' +
        '<button class="ws-del" data-wsdel="' + i + '">✕</button></div>';
    }).join('');

    const saved = WORKSHOP.list();
    const savedHtml = saved.map(function (s) {
      return '<button class="ws-saved-card" data-wsload="' + esc(s.id) + '"><b>' + esc(s.title) + '</b>' +
        '<span>' + esc(s.victim.n) + ' · ' + esc(s.weapon) + '</span></button>';
    }).join('') || '<span class="ws-muted">还没有保存的案件。</span>';

    document.getElementById('wsBody').innerHTML =
      '<div class="ws-head"><div><div class="cw-kicker">案 件 工 坊</div><h2>写 一 桩 自 己 的 案 子</h2>' +
      '<p>六名嫌疑人、六个房间、六个时间。线索必须让凶手唯一。</p></div>' +
      '<div class="ws-nav"><button class="btn tiny" id="wsGen">生成一桩</button>' +
      '<button class="btn tiny ghost" id="wsNew">空白</button>' +
      '<button class="close-x" id="wsClose">✕</button></div></div>' +
      '<div class="ws-main"><div class="ws-left">' + base +
      '<div class="ws-label">嫌疑人 · 房间 / 时间必须各用一次</div><div class="ws-suspects">' + srows + '</div>' +
      '<div class="ws-label">线索 <button class="btn tiny ghost" id="wsAddClue">+ 加一条</button></div>' +
      '<div class="ws-clues">' + crows + '</div>' +
      '<div class="ws-msg" id="wsMsg"></div>' +
      '<div class="ws-actions"><button class="btn gold" id="wsValidate">校 验</button>' +
      '<button class="btn" id="wsSave">保 存 到 工 坊</button>' +
      '<button class="btn ghost" id="wsPreview">试 玩</button>' +
      '<button class="btn ghost" id="wsExport">导出 JSON</button>' +
      '<button class="btn ghost" id="wsImportBtn">导入 JSON</button></div>' +
      '<textarea id="wsJson" rows="5" placeholder="导出的案件 JSON 会出现在这里；也可以粘贴后点导入。" style="margin-top:8px"></textarea>' +
      '<div class="ws-label">工坊案件</div><div class="ws-saved">' + savedHtml + '</div>' +
      '</div><aside class="ws-right"><div class="ws-label">规则</div>' +
      '<div class="ws-note">每个嫌疑人只有一个房间、一个时间；六个房间与六个时间各用一次。\n' +
      '凶手必须正好在案发房间与案发时间。\n线索类型：直接房间/时间、排除、先后、凶器指纹、房间—时间。\n' +
      '至少需要能推出唯一凶手，否则校验不通过。</div>' +
      '<div class="ws-label">线索自动文本</div><div class="ws-hint">线索文本留空时，预览会按类型自动生成一句。</div></aside></div>';

    document.getElementById('wsClose').onclick = closeWorkshop;
    document.getElementById('wsNew').onclick = function () { wsCase = WORKSHOP.blank(); renderWorkshop(); };
    document.getElementById('wsGen').onclick = function () { wsCase = WORKSHOP.fromCase(CASEGEN.generate(Date.now() & 0xffff)); renderWorkshop(); };
    document.getElementById('wsAddClue').onclick = function () {
      wsCase.clues.push({ type: 'room', s: 0, r: 0, t: 0, text: '' }); renderWorkshop();
    };
    document.getElementById('wsValidate').onclick = function () {
      const r = WORKSHOP.validate(wsCase);
      const m = document.getElementById('wsMsg');
      m.className = 'ws-msg ' + (r.ok ? 'ok' : 'bad');
      m.textContent = r.ok ? '校验通过：凶手唯一。' : r.errors.join(' / ');
    };
    document.getElementById('wsSave').onclick = function () {
      const r = WORKSHOP.save(wsCase);
      const m = document.getElementById('wsMsg');
      m.className = 'ws-msg ' + (r.ok ? 'ok' : 'bad');
      if (r.ok) { MG.unlockAch('workshop1'); m.textContent = '已保存到工坊。'; renderWorkshop(); }
      else m.textContent = r.errors.join(' / ');
    };
    document.getElementById('wsPreview').onclick = function () {
      const r = WORKSHOP.validate(wsCase);
      if (!r.ok) { MG.toast(r.errors[0]); return; }
      wsPreview = r.case; wsPlay = CASEPLAY.create(r.case); wsSel = null;
      renderWorkshopPreview();
    };
    document.getElementById('wsExport').onclick = function () {
      document.getElementById('wsJson').value = WORKSHOP.exportJSON(wsCase);
      document.getElementById('wsJson').select();
    };
    document.getElementById('wsImportBtn').onclick = function () {
      const r = WORKSHOP.importJSON(document.getElementById('wsJson').value);
      if (r.ok) { wsCase = r.case; renderWorkshop(); MG.toast('案件已导入。'); }
      else MG.toast(r.errors[0]);
    };
    MG.$$('[data-wsb]').forEach(function (el) {
      el.oninput = el.onchange = function () {
        const k = el.dataset.wsb, v = el.value;
        if (k.indexOf('.') > 0) { const p = k.split('.'); wsCase[p[0]][p[1]] = v; }
        else if (k === 'crimeRoom' || k === 'crimeTime' || k === 'culprit') wsCase[k] = +v;
        else wsCase[k] = v;
      };
    });
    MG.$$('[data-wss]').forEach(function (el) {
      el.oninput = el.onchange = function () {
        const i = +el.dataset.wss, k = el.dataset.k;
        wsCase.suspects[i][k] = (k === 'room' || k === 'time') ? +el.value : el.value;
        wsCase.suspects[i].claimRoom = wsCase.suspects[i].room;
        wsCase.suspects[i].claimTime = wsCase.suspects[i].time;
      };
    });
    MG.$$('[data-wsc]').forEach(function (el) {
      el.oninput = el.onchange = function () {
        const i = +el.dataset.wsc, k = el.dataset.k;
        const v = (k === 's' || k === 'r' || k === 't' || k === 'a' || k === 'b') ? +el.value : el.value;
        wsCase.clues[i][k] = v;
      };
    });
    MG.$$('[data-wsdel]').forEach(function (b) {
      b.onclick = function () { wsCase.clues.splice(+b.dataset.wsdel, 1); renderWorkshop(); };
    });
    MG.$$('[data-wsload]').forEach(function (b) {
      b.onclick = function () {
        const s = WORKSHOP.list().filter(function (x) { return x.id === b.dataset.wsload; })[0];
        if (s) { wsCase = JSON.parse(JSON.stringify(s)); renderWorkshop(); }
      };
    });
  }

  function renderWorkshopPreview() {
    if (!wsPreview) return;
    const c = wsPreview;
    const el = document.createElement('div');
    el.className = 'ws-preview';
    el.innerHTML = '<div class="ws-preview-card"><div class="cw-kicker">工 坊 · 试 玩</div>' +
      '<h2>' + esc(c.victim.n) + ' 之 死</h2>' +
      '<p class="ws-pmeta">' + esc(CASE_DATA.rooms[c.crimeRoom].n) + ' · ' + esc(CASE_DATA.times[c.crimeTime]) + ' · ' + esc(c.weapon) + '</p>' +
      '<div class="ws-pclues">' + c.clues.map(function (cl, i) {
        return '<div><b>' + (i + 1) + '</b>' + esc(cl.text || WORKSHOP.clueText(c, cl)) + '</div>';
      }).join('') + '</div>' +
      '<div class="ws-psuspects">' + c.suspects.map(function (s, i) {
        return '<button data-wsacc="' + i + '" class="' + (wsSel === i ? 'sel' : '') + '">' + esc(s.n) + '<span>' + esc(s.role) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="ws-msg" id="wsPmsg"></div>' +
      '<div class="actions"><button class="btn gold" id="wsAccuse">指 认</button>' +
      '<button class="btn ghost" id="wsBack">返 回 编 辑</button></div></div>';
    document.getElementById('wsBody').appendChild(el);
    MG.$$('[data-wsacc]').forEach(function (b) {
      b.onclick = function () {
        wsSel = +b.dataset.wsacc;
        MG.$$('[data-wsacc]').forEach(function (x) { x.classList.toggle('sel', x === b); });
      };
    });
    document.getElementById('wsBack').onclick = function () { el.remove(); };
    document.getElementById('wsAccuse').onclick = function () {
      if (wsSel === null) { MG.toast('先选一个嫌疑人。'); return; }
      const r = wsPlay.accuse(wsSel);
      const m = document.getElementById('wsPmsg');
      m.className = 'ws-msg ' + (r.solved ? 'ok' : 'bad');
      m.textContent = r.text + (r.solved ? ' 凶手就是 ' + c.suspects[c.culprit].n + '。' : '');
    };
  }

  /* ---------------- 快捷键 / 无障碍 ---------------- */
  let helpOpen = false;

  function openHelp() {
    helpOpen = true;
    renderHelp();
    document.getElementById('help').classList.add('open');
    document.body.style.overflow = 'hidden';
    if (window.A11Y) A11Y.announce('快捷键与无障碍设置已打开');
    MG.AUD.sfx('page');
  }
  function closeHelp() {
    helpOpen = false;
    document.getElementById('help').classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderHelp() {
    const s = MG.settings;
    const audit = window.A11Y ? A11Y.audit() : { buttons: 0, issues: [], score: 0 };
    const keys = [
      ['M', '地图'], ['C', '线索'], ['I', '证物'], ['D', '推演'], ['G', '画册'],
      ['T', '对话'], ['L', '回顾'], ['H', '夜巡'], ['Y', '全案红线'], ['K', '档案'],
      ['J', '对质'], ['B', '读书会'], ['V', '法证'], ['U', '混音'], ['P', '存档'],
      ['O', '二周目'], ['W', '工坊'], ['S', '放映厅'], ['E', '证物记忆'], ['F', '异常侦测'], ['Z', '证物拼图'], ['A', '分镜剧场'], ['Esc', '关闭当前面板'], ['空格', '跳过打字']
    ];
    document.getElementById('helpBody').innerHTML =
      '<div class="help-head"><div><div class="cw-kicker">操 作 与 无 障 碍</div><h2>快 捷 键</h2>' +
      '<p>键盘、屏幕阅读器、手柄都可以玩。所有面板支持 Tab 循环与 Esc 关闭。</p></div>' +
      '<button class="close-x" id="helpClose">✕</button></div>' +
      '<div class="help-body"><div class="help-keys">' + keys.map(function (k) {
        return '<div><kbd>' + k[0] + '</kbd><span>' + k[1] + '</span></div>';
      }).join('') + '</div>' +
      '<div class="help-side"><div class="ws-label">显示</div>' +
      '<div class="help-row"><span>字号</span><button class="btn tiny" id="a11yFontDown">A−</button>' +
      '<b>' + (s.fontScale || 100) + '%</b><button class="btn tiny" id="a11yFontUp">A＋</button></div>' +
      '<div class="help-row"><span>高对比</span><button class="btn tiny ' + (s.contrast ? 'gold' : 'ghost') + '" id="a11yContrast">' + (s.contrast ? '开' : '关') + '</button></div>' +
      '<div class="help-row"><span>减少动画</span><button class="btn tiny ' + (s.reduceMotion ? 'gold' : 'ghost') + '" id="a11yReduce">' + (s.reduceMotion ? '开' : '关') + '</button></div>' +
      '<div class="help-row"><span>手柄</span><button class="btn tiny ' + (s.gamepad !== false ? 'gold' : 'ghost') + '" id="a11yPad">' + (s.gamepad !== false ? '开' : '关') + '</button></div>' +
      '<div class="help-row"><span>语言</span><button class="btn tiny ghost" id="a11yLang">' +
      (window.I18N && I18N.getLang() === 'en' ? 'English' : '中文') + '</button></div>' +
      '<div class="ws-label">自检</div><div class="help-audit"><b>' + audit.score + '</b><span>可访问性评分</span>' +
      '<em>' + (audit.issues.length ? audit.issues.slice(0, 4).join(' / ') : '未发现明显问题') + '</em></div>' +
      '<div class="ws-label">系统状态</div><div class="help-padmap">' + (function () {
        const p = window.PERF ? PERF.snapshot() : { fps: 0, errors: 0, audio: false, gamepad: false };
        const sv = window.SAVE2 ? SAVE2.stats() : { count: 0 };
        return 'FPS ' + p.fps + ' · 错误 ' + p.errors + ' · 音频 ' + (p.audio ? '已启动' : '待交互') +
          ' · 手柄 ' + (p.gamepad ? '已连接' : '未连接') + '<br>存档快照 ' + sv.count + ' 张 · 语言 ' + (p.lang === 'en' ? 'English' : '中文') +
          '<br>F3 显示性能角标';
      })() + '</div>' +
      '<div class="ws-label">手柄映射</div><div class="help-padmap">A 确认 · B 返回 · X 对话 · Y 地图 · 十字键移动焦点 · Start 设置</div>' +
      '</div></div>';
    document.getElementById('helpClose').onclick = closeHelp;
    const setFont = function (v) {
      const n = A11Y.setFont(v);
      MG.setSetting('fontScale', n);
      renderHelp();
    };
    document.getElementById('a11yFontDown').onclick = function () { setFont((MG.settings.fontScale || 100) - 5); };
    document.getElementById('a11yFontUp').onclick = function () { setFont((MG.settings.fontScale || 100) + 5); };
    document.getElementById('a11yContrast').onclick = function () {
      MG.setSetting('contrast', !MG.settings.contrast);
      A11Y.setContrast(MG.settings.contrast);
      renderHelp();
    };
    document.getElementById('a11yReduce').onclick = function () {
      MG.setSetting('reduceMotion', !MG.settings.reduceMotion);
      MG.applySettings();
      A11Y.setReduce(MG.settings.reduceMotion);
      renderHelp();
    };
    document.getElementById('a11yPad').onclick = function () {
      MG.setSetting('gamepad', MG.settings.gamepad === false);
      if (window.GAMEPAD) GAMEPAD.setEnabled(MG.settings.gamepad !== false);
      renderHelp();
    };
    document.getElementById('a11yLang').onclick = function () {
      if (!window.I18N) return;
      I18N.setLang(I18N.getLang() === 'en' ? 'zh' : 'en');
      renderHelp();
    };
  }

  /* ---------------- 青梧镇街区 ---------------- */
  let townMap = null, townIso = null, townSel = null, townInside = false;

  function openTown() {
    if (typeof TOWN === 'undefined') { MG.toast('街区还没加载。'); return; }
    if (!MG.flag('map_real')) { MG.toast('等你在听鹊轩住下，才认得青梧镇的路。'); return; }
    TOWN.init();
    townSel = TOWN.at();
    townInside = false;
    renderTown();
    document.getElementById('town').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }
  function closeTown() {
    if (townMap) { townMap.destroy(); townMap = null; }
    if (townIso) { townIso.destroy(); townIso = null; }
    document.getElementById('town').classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderTown() {
    if (townMap) { townMap.destroy(); townMap = null; }
    if (townIso) { townIso.destroy(); townIso = null; }
    const t = TOWN.clock();
    const loc = TOWN.location(townSel);
    const npcs = TOWN.npcsAt(townSel);
    const notes = TOWN.noteAt(townSel).filter(function (n) { return !TOWN.hasNote(n.id); });
    const step = TOWN.stepAt(townSel);
    const exits = TOWN.neighbors(townSel);
    const visited = TOWN.locations().filter(function (l) { return MG.state.town.visited[l.id]; });
    const p = TOWN.progress();
    const event = TOWN.eventOf();
    const eventHtml = event ? '<div class="town-event"><b>' + esc(event.n) + '</b><span>' + esc(event.d) + '</span></div>' : '';
    const commissions = window.TOWNSOCIAL ? TOWNSOCIAL.list() : [];
    const comHtml = '<div class="town-label">今日委托</div>' + commissions.map(function (c) {
      return '<div class="town-com ' + (c.done ? 'done' : '') + '"><b>' + esc(c.t) + '</b><span>' + esc(c.d) + '</span><em>' + (c.done ? '完成' : c.reward + ' 文') + '</em></div>';
    }).join('');
    const head = '<div class="town-head"><div><div class="cw-kicker">青 梧 镇 · 街 区</div><h2>' + esc(loc.n) + (townInside ? ' · 内景' : '') + '</h2>' +
      '<p>' + t.label + ' · ' + t.weatherName + ' · 街谈 ' + p.notes + ' · 支线 ' + p.cases + '/' + p.totalCases + ' · 钱 ' + TOWN.coins() + '</p></div>' +
      '<div class="town-actions"><button class="btn tiny ghost" id="townWait">等 待 两 小 时</button>' +
      '<button class="btn tiny ghost" id="townRest">过 夜</button>' +
      '<button class="close-x" id="townClose">✕</button></div></div>';

    let main;
    if (townInside) {
      const it = TOWN.interiorOf(townSel);
      const hs = TOWN.interiorHotspots(townSel);
      const shop = TOWN.shopAt(townSel);
      main = '<div class="town-main"><div class="town-map town-interior"><canvas id="townInterior"></canvas></div>' +
        '<aside class="town-side"><div class="town-place"><div class="town-photo"><img src="' + esc(loc.interiorImg) + '" alt=""></div><h3>' + esc(loc.n) + '</h3><p>' + esc(loc.desc) + '</p></div>' +
        '<button class="btn tiny ghost" id="townLeave">回 到 街 上</button>' + comHtml +
        (hs.length ? '<div class="town-label">可查看</div>' + hs.map(function (h, i) {
          return '<button class="town-note" data-townhot="' + i + '"><b>' + esc(h.n) + '</b><span>' + esc(h.d) + '</span></button>';
        }).join('') : '') +
        (shop.length ? '<div class="town-label">柜台</div>' + shop.map(function (g, i) {
          return '<button class="town-shop" data-townbuy="' + i + '"><b>' + esc(g.n) + '</b><span>' + esc(g.d) + ' · ' + g.price + ' 文</span></button>';
        }).join('') : '') +
        (npcs.length ? '<div class="town-label">在场</div>' + npcs.map(function (n, i) {
          return '<button class="town-npc" data-townnpc="' + i + '"><img src="' + esc(n.img) + '" alt="">' +
            '<b>' + esc(n.n) + '</b><span>' + esc(n.lines[0] || '') + '</span></button>';
        }).join('') : '') +
        (step ? '<div class="town-label">支线 · ' + esc(step.case.t) + '</div><div class="town-case"><p>' + esc(step.step.text) + '</p>' +
          '<button class="btn tiny gold" id="townStep">跟 进</button></div>' : '') +
        '</aside></div>';
    } else {
      main = '<div class="town-main"><div class="town-map"><canvas id="townMap"></canvas></div>' +
        '<aside class="town-side">' + eventHtml + '<div class="town-place"><div class="town-photo"><img src="' + esc(loc.img) + '" alt=""></div><h3>' + esc(loc.n) + '</h3><p>' + esc(loc.desc) + '</p></div>' +
        '<button class="btn tiny gold" id="townEnter">进 入 内 景</button>' + comHtml +
        (npcs.length ? '<div class="town-label">在场</div>' + npcs.map(function (n, i) {
          return '<button class="town-npc" data-townnpc="' + i + '"><img src="' + esc(n.img) + '" alt="">' +
            '<b>' + esc(n.n) + '</b><span>' + esc(n.lines[0] || '') + '</span></button>';
        }).join('') : '') +
        (notes.length ? '<div class="town-label">街谈</div>' + notes.map(function (n) {
          return '<button class="town-note" data-townnote="' + esc(n.id) + '"><b>' + esc(n.t) + '</b><span>' + esc(n.d) + '</span></button>';
        }).join('') : '') +
        (step ? '<div class="town-label">支线 · ' + esc(step.case.t) + '</div>' +
          '<div class="town-case"><p>' + esc(step.step.text) + '</p>' +
          '<button class="btn tiny gold" id="townStep">跟 进</button></div>' : '') +
        '<div class="town-label">可走的路</div><div class="town-exits">' + exits.map(function (id) {
          return '<button data-towngo="' + esc(id) + '">' + esc(TOWN.location(id).n) + '</button>';
        }).join('') + '</div>' +
        '<div class="town-label">已去过</div><div class="town-fast">' + visited.map(function (l) {
          return '<button data-towngo="' + esc(l.id) + '">' + esc(l.n) + '</button>';
        }).join('') + '</div></aside></div>';
    }

    document.getElementById('townBody').innerHTML = head + main;

    document.getElementById('townClose').onclick = closeTown;
    document.getElementById('townWait').onclick = function () { TOWN.advance(2); renderTown(); };
    const rest = document.getElementById('townRest');
    if (rest) rest.onclick = function () { TOWNSOCIAL.rest(); renderTown(); MG.AUD.sfx('page'); };
    MG.$$('[data-towngo]').forEach(function (b) {
      b.onclick = function () {
        const r = TOWN.travel(b.dataset.towngo);
        if (!r.ok) { MG.toast(r.text); return; }
        townSel = b.dataset.towngo; townInside = false;
        const ev = window.TOWNSOCIAL ? TOWNSOCIAL.afterTravel(townSel) : null;
        renderTown(); MG.AUD.sfx('page');
        if (ev) MG.toast(ev.t + ' · ' + ev.d);
      };
    });
    MG.$$('[data-townnote]').forEach(function (b) {
      b.onclick = function () {
        const n = TOWN.noteAt(townSel).filter(function (x) { return x.id === b.dataset.townnote; })[0];
        if (n) { TOWN.collectNote(n); MG.toast('记下：' + n.t); renderTown(); }
      };
    });
    MG.$$('[data-townnpc]').forEach(function (b) {
      b.onclick = function () {
        const n = npcs[+b.dataset.townnpc];
        if (!n) return;
        const talk = window.TOWNSOCIAL ? TOWNSOCIAL.talk(n.n) : null;
        if (typeof DIALOGUES !== 'undefined' && DIALOGUES[n.n]) openChat(n.n);
        else MG.toast((talk && talk.line) || n.lines[Math.floor(Math.random() * n.lines.length)] || ('「' + n.n + '看了你一眼。」'));
        if (talk && talk.line && typeof DIALOGUES !== 'undefined' && DIALOGUES[n.n]) MG.toast(talk.line);
      };
    });
    const st = document.getElementById('townStep');
    if (st) st.onclick = function () {
      const r = TOWN.advanceCase(step.case);
      MG.toast(r.done ? '支线完成：' + step.case.t : '记下一步。');
      renderTown();
    };

    const enter = document.getElementById('townEnter');
    if (enter) enter.onclick = function () { townInside = true; renderTown(); MG.AUD.sfx('page'); };
    const leave = document.getElementById('townLeave');
    if (leave) leave.onclick = function () { townInside = false; renderTown(); };

    if (townInside) {
      const cit = TOWN.interiorOf(townSel);
      const hs = TOWN.interiorHotspots(townSel);
      MG.$$('[data-townhot]').forEach(function (b) {
        b.onclick = function () {
          const h = hs[+b.dataset.townhot];
          if (!h) return;
          TOWN.examineInterior(h); MG.toast('记下：' + h.n);
          if (window.TOWNSOCIAL) TOWNSOCIAL.complete('note', townSel);
          renderTown();
        };
      });
      MG.$$('[data-townbuy]').forEach(function (b) {
        b.onclick = function () {
          const g = TOWN.shopAt(townSel)[+b.dataset.townbuy];
          if (!g) return;
          const r = TOWN.buy(townSel, g); MG.toast(r.text);
          if (r.ok && window.TOWNSOCIAL) TOWNSOCIAL.complete('shop', townSel);
          renderTown();
        };
      });
      const cv = document.getElementById('townInterior');
      if (cv && window.ISO) {
        townIso = ISO.mount(cv, {
          rooms: cit.rooms.map(function (r) { return { id: r.id, name: r.n, x: r.x, y: r.y, w: r.w, h: r.h }; }),
          theme: 'book'
        });
      }
    } else {
      const cv = document.getElementById('townMap');
      if (cv) {
        townMap = TOWNMAP.mount(cv, { onSelect: function (id) {
          const r = TOWN.travel(id);
          if (!r.ok) { MG.toast(r.text); return; }
          townSel = id;
          const ev = window.TOWNSOCIAL ? TOWNSOCIAL.afterTravel(id) : null;
          renderTown(); MG.AUD.sfx('page');
          if (ev) MG.toast(ev.t + ' · ' + ev.d);
        } });
        townMap.setAt(townSel);
      }
    }
  }

  /* ---------------- 回放剧场 ---------------- */
  let replayStage = null, replayIdx = 0, replayTime = 0, replayPlaying = false, replaySpeed = 1, replayRaf = 0, replayLast = 0;

  function openReplay() {
    if (typeof REPLAY === 'undefined') { MG.toast('回放模块未加载。'); return; }
    if (!REPLAY.available()) { MG.toast('至少读完一个结局，才有可回放的场景。'); return; }
    replayIdx = 0; replayTime = 0; replayPlaying = false;
    renderReplay();
    document.getElementById('replay').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }
  function closeReplay() {
    replayPlaying = false;
    cancelAnimationFrame(replayRaf);
    if (replayStage) { replayStage.destroy(); replayStage = null; }
    document.getElementById('replay').classList.remove('open');
    document.body.style.overflow = '';
  }

  function replayScene() { return REPLAY.scenes()[replayIdx]; }

  function renderReplay() {
    const s = replayScene();
    if (!s) return;
    const scenes = REPLAY.scenes();
    document.getElementById('replayBody').innerHTML =
      '<div class="replay-head"><div><div class="cw-kicker">回 放 剧 场</div><h2>' + esc(s.t) + '</h2>' +
      '<p>' + esc(s.act) + ' · ' + scenes.length + ' 个场景</p></div>' +
      '<button class="close-x" id="replayClose">✕</button></div>' +
      '<div class="replay-main"><div class="replay-screen"><canvas id="replayCanvas"></canvas>' +
      '<div class="replay-sub" id="replaySub"></div><div class="replay-bar">' +
      '<button class="rp-btn" id="replayPlay">▶</button>' +
      '<span id="replayClock">0:00 / 0:00</span>' +
      '<input type="range" id="replaySeek" min="0" max="100" value="0" step="0.1">' +
      '<button class="rp-btn" id="replayPrev">‹</button><button class="rp-btn" id="replayNext">›</button>' +
      '<select id="replaySpeed"><option value="1">1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>' +
      '</div></div><aside class="replay-list">' + scenes.map(function (sc, i) {
        return '<button class="replay-item ' + (i === replayIdx ? 'on' : '') + '" data-replay="' + i + '"><b>' + esc(sc.t) + '</b><span>' + esc(sc.act) + '</span></button>';
      }).join('') + '</aside></div>';

    const cv = document.getElementById('replayCanvas');
    replayStage = REPLAYSTAGE.mount(cv, s, {});
    replayStage.setScene(s);
    replayStage.render(0);
    updateReplay();
    bindReplay();
  }

  function bindReplay() {
    document.getElementById('replayClose').onclick = closeReplay;
    document.getElementById('replayPlay').onclick = toggleReplayPlay;
    document.getElementById('replayPrev').onclick = function () { setReplayScene(REPLAY.prev(replayIdx)); };
    document.getElementById('replayNext').onclick = function () { setReplayScene(REPLAY.next(replayIdx)); };
    document.getElementById('replaySpeed').onchange = function () { replaySpeed = +this.value || 1; };
    document.getElementById('replaySeek').oninput = function () {
      replayTime = (+this.value / 100) * REPLAY.duration(replayScene());
      updateReplay();
    };
    MG.$$('[data-replay]').forEach(function (b) {
      b.onclick = function () { setReplayScene(+b.dataset.replay); };
    });
  }

  function toggleReplayPlay() {
    replayPlaying = !replayPlaying;
    document.getElementById('replayPlay').textContent = replayPlaying ? '❚❚' : '▶';
    if (replayPlaying) {
      MG.unlockAch('replay1');
      replayLast = performance.now();
      replayRaf = requestAnimationFrame(tickReplay);
      if (window.AUDIO) { AUDIO.setTheme(replayScene().theme || 'book'); AUDIO.setTension(replayScene().tension || .3); }
      MG.AUD.sfx('page');
    } else {
      cancelAnimationFrame(replayRaf);
    }
  }

  function tickReplay(ts) {
    if (!replayPlaying) return;
    const dt = Math.min(.08, (ts - replayLast) / 1000);
    replayLast = ts;
    replayTime += dt * replaySpeed;
    const d = REPLAY.duration(replayScene());
    if (replayTime >= d) { replayTime = d; replayPlaying = false; document.getElementById('replayPlay').textContent = '▶'; }
    updateReplay();
    if (replayPlaying) replayRaf = requestAnimationFrame(tickReplay);
  }

  function updateReplay() {
    const s = replayScene();
    if (!s) return;
    const d = REPLAY.duration(s) || 1;
    const line = REPLAY.lineAt(s, replayTime);
    const sub = document.getElementById('replaySub');
    if (sub) {
      sub.innerHTML = line ? (line.who ? '<b>' + esc(line.who) + '</b>' : '') + '<span>' + esc(line.t) + '</span>' : '';
      sub.classList.toggle('on', !!line);
    }
    if (replayStage) replayStage.render(replayTime);
    const clock = document.getElementById('replayClock');
    if (clock) clock.textContent = fmtSec(replayTime) + ' / ' + fmtSec(d);
    const seek = document.getElementById('replaySeek');
    if (seek) seek.value = String((replayTime / d) * 100);
  }
  function fmtSec(t) { const s = Math.max(0, Math.floor(t)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  function setReplayScene(i) {
    replayIdx = Math.max(0, Math.min(REPLAY.scenes().length - 1, i));
    replayTime = 0; replayPlaying = false;
    renderReplay();
  }

  /* ---------------- MOD SDK ---------------- */
  let modTab = 'installed';

  function openMods() {
    if (typeof MODSDK === 'undefined') { MG.toast('MOD 模块未加载。'); return; }
    modTab = 'installed';
    renderMods();
    document.getElementById('mods').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }
  function closeMods() {
    document.getElementById('mods').classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderMods() {
    const stats = MODSDK.stats();
    const list = MODSDK.list();
    const tabs = '<button class="mod-tab ' + (modTab === 'installed' ? 'on' : '') + '" data-modtab="installed">已安装</button>' +
      '<button class="mod-tab ' + (modTab === 'import' ? 'on' : '') + '" data-modtab="import">导入</button>' +
      '<button class="mod-tab ' + (modTab === 'create' ? 'on' : '') + '" data-modtab="create">工坊导出</button>' +
      '<button class="mod-tab ' + (modTab === 'docs' ? 'on' : '') + '" data-modtab="docs">SDK 文档</button>';
    let body = '';
    if (modTab === 'installed') {
      body = '<div class="mod-body"><div class="mod-left"><div class="mod-label">已安装 · ' + stats.enabled + ' / ' + stats.total + ' 启用</div>' +
        (list.length ? list.map(function (m) {
          return '<div class="mod-card"><div class="mod-info"><b>' + esc(m.manifest.name) + '</b>' +
            '<span>' + esc(m.manifest.id) + ' · v' + esc(m.manifest.version) + ' · ' + esc(m.manifest.author || '匿名') + '</span>' +
            '<em>' + esc(m.manifest.description || '') + '</em>' +
            '<small>校验和 ' + esc(m.checksum || '—') + ' · 依赖 ' + ((m.manifest.requires || []).length) + '</small></div>' +
            '<div class="mod-btns"><button data-modtoggle="' + esc(m.manifest.id) + '">' + (m.enabled ? '停用' : '启用') + '</button>' +
            '<button data-modremove="' + esc(m.manifest.id) + '">删除</button></div></div>';
        }).join('') : '<div class="mod-empty">还没有安装 MOD。试试示例包，或从「工坊导出」生成一个。</div>') +
        '<div class="mod-label">示例</div><div class="mod-examples">' +
        (typeof MOD_EXAMPLES !== 'undefined' ? MOD_EXAMPLES : []).map(function (e, i) {
          return '<button class="mod-ex" data-modex="' + i + '"><b>' + esc(e.manifest.name) + '</b><span>' + esc(e.manifest.description) + '</span></button>';
        }).join('') + '</div></div>' +
        '<aside class="mod-right"><div class="mod-label">统计</div><div class="mod-stats"><div><b>' + stats.clues + '</b><span>线索</span></div>' +
        '<div><b>' + stats.cases + '</b><span>案件</span></div><div><b>' + stats.total + '</b><span>包</span></div></div>' +
        '<div class="mod-note">MOD 只写入本地存储；不会修改游戏源文件。启用顺序按依赖拓扑排序。</div></aside></div>';
    } else if (modTab === 'import') {
      body = '<div class="mod-body"><div class="mod-left"><div class="mod-label">粘贴 MQMOD 码或 JSON</div>' +
        '<textarea id="modCode" rows="10" placeholder="MQMOD.... 或 {&quot;manifest&quot;:...}"></textarea>' +
        '<div class="actions"><button class="btn gold" id="modInstall">校 验 并 安 装</button>' +
        '<label class="btn ghost" style="cursor:pointer">选择文件<input type="file" id="modFile" accept=".json,.txt" style="display:none"></label></div>' +
        '<div class="ws-msg" id="modMsg"></div></div><aside class="mod-right">' +
        '<div class="mod-label">格式</div><div class="mod-note">一个 MOD 包包含 manifest 与 content。先校验，再安装；失败会列出全部错误。</div></aside></div>';
    } else if (modTab === 'create') {
      const cases = window.WORKSHOP ? WORKSHOP.list() : [];
      body = '<div class="mod-body"><div class="mod-left"><div class="mod-label">从工坊案件生成 MOD</div>' +
        (cases.length ? '<select id="modCase">' + cases.map(function (c, i) {
          return '<option value="' + i + '">' + esc(c.title) + '</option>';
        }).join('') + '</select>' : '<div class="mod-empty">工坊还没有保存的案件。先去 `W` 工坊保存一桩。</div>') +
        '<div class="mod-form"><label>id<input id="modId" value="workshop-case"></label>' +
        '<label>名称<input id="modName" value="工坊案件"></label>' +
        '<label>版本<input id="modVer" value="1.0.0"></label></div>' +
        '<div class="actions"><button class="btn gold" id="modGen">生 成 MQMOD 码</button></div>' +
        '<textarea id="modExport" rows="8" placeholder="生成的 MQMOD 码会出现在这里"></textarea></div>' +
        '<aside class="mod-right"><div class="mod-label">说明</div><div class="mod-note">导出的是案件快照。接收方在「导入」页粘贴即可安装。</div></aside></div>';
    } else {
      body = '<div class="mod-docs"><h3>mq3-mod/1</h3><pre>' + esc([
        '{',
        '  "manifest": {',
        '    "format": "mq3-mod/1",',
        '    "id": "my-case",',
        '    "name": "我的案件",',
        '    "version": "1.0.0",',
        '    "author": "你",',
        '    "game": ">=4.4.0",',
        '    "description": "一句话说明",',
        '    "requires": []',
        '  },',
        '  "content": {',
        '    "cases": [], "clues": [], "dialogues": [], "townNotes": []',
        '  }',
        '}'
      ].join('\n')) + '</pre>' +
        '<p>id 只能使用小写字母、数字、点、下划线、连字符。version 必须是 x.y.z。game 支持 &gt;=、&lt;=、&gt;、&lt;、=。</p>' +
        '<p>案件使用工坊 schema；线索必须有 id/t/g/d；对话必须有 who 与 topics；街谈必须有 id/loc/t。</p>' +
        '<p>打包码前缀 MQMOD.；安装前会做结构、重复 id、依赖与案件唯一解校验。</p></div>';
    }
    document.getElementById('modsBody').innerHTML =
      '<div class="mod-head"><div><div class="cw-kicker">MOD SDK · mq3-mod/1</div><h2>扩 展 这 本 书</h2>' +
      '<p>包格式、版本约束、依赖、校验与启停。</p></div>' +
      '<div class="mod-tabs">' + tabs + '</div><button class="close-x" id="modClose">✕</button></div>' + body;

    document.getElementById('modClose').onclick = closeMods;
    MG.$$('[data-modtab]').forEach(function (b) { b.onclick = function () { modTab = b.dataset.modtab; renderMods(); }; });
    MG.$$('[data-modtoggle]').forEach(function (b) {
      b.onclick = function () { MODSDK.toggle(b.dataset.modtoggle); renderMods(); };
    });
    MG.$$('[data-modremove]').forEach(function (b) {
      b.onclick = function () { MODSDK.remove(b.dataset.modremove); renderMods(); };
    });
    MG.$$('[data-modex]').forEach(function (b) {
      b.onclick = function () {
        const pkg = MODSDK.example(+b.dataset.modex);
        const r = MODSDK.install(pkg);
        if (r.ok) { MG.unlockAch('modder'); modTab = 'installed'; renderMods(); MG.toast('已安装示例 MOD。'); }
        else MG.toast(r.errors[0]);
      };
    });
    const inst = document.getElementById('modInstall');
    if (inst) inst.onclick = function () {
      const raw = document.getElementById('modCode').value.trim();
      const msg = document.getElementById('modMsg');
      let pkg = null;
      if (raw.indexOf('MQMOD.') === 0) {
        const u = MODSDK.unpack(raw);
        if (!u.ok) { msg.className = 'ws-msg bad'; msg.textContent = u.errors.join(' / '); return; }
        pkg = u.pkg;
      } else {
        try { pkg = JSON.parse(raw); } catch (e) { msg.className = 'ws-msg bad'; msg.textContent = 'JSON 解析失败。'; return; }
      }
      const r = MODSDK.install(pkg);
      msg.className = 'ws-msg ' + (r.ok ? 'ok' : 'bad');
      if (r.ok) { MG.unlockAch('modder'); msg.textContent = '安装成功 · 校验和 ' + r.checksum; modTab = 'installed'; renderMods(); }
      else msg.textContent = r.errors.join(' / ');
    };
    const file = document.getElementById('modFile');
    if (file) file.onchange = function () {
      const f = file.files && file.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = function () { document.getElementById('modCode').value = String(rd.result || ''); };
      rd.readAsText(f);
    };
    const gen = document.getElementById('modGen');
    if (gen) gen.onclick = function () {
      const cases = WORKSHOP.list();
      const c = cases[+document.getElementById('modCase').value];
      if (!c) { MG.toast('没有可导出的案件。'); return; }
      const pkg = MODSDK.fromWorkshop(c, {
        id: document.getElementById('modId').value.trim() || 'workshop-case',
        name: document.getElementById('modName').value.trim() || c.title,
        version: document.getElementById('modVer').value.trim() || '1.0.0'
      });
      const v = MODSDK.validate(pkg);
      if (!v.ok) { MG.toast(v.errors[0]); return; }
      document.getElementById('modExport').value = MODSDK.pack(pkg);
      document.getElementById('modExport').select();
    };
  }

  /* ---------------- 挑战模式 ---------------- */
  let chRun = null, chTimer = 0, chAnswered = false;

  function openChallenge() {
    if (typeof CHALLENGE === 'undefined') { MG.toast('挑战模块未加载。'); return; }
    chRun = null; chAnswered = false;
    renderChallengeMenu();
    document.getElementById('challenge').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }
  function closeChallenge() {
    clearInterval(chTimer); chTimer = 0; chRun = null;
    document.getElementById('challenge').classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderChallengeMenu() {
    const modes = CHALLENGE.modes;
    const b = CHALLENGE.board();
    document.getElementById('challengeBody').innerHTML =
      '<div class="ch-head"><div><div class="cw-kicker">挑 战 模 式</div><h2>限 时 读 者</h2>' +
      '<p>程序化案件 · 本地排行榜 · 无提示</p></div><button class="close-x" id="chClose">✕</button></div>' +
      '<div class="ch-body"><div class="ch-left"><div class="ch-label">选择模式</div><div class="ch-modes">' +
      Object.keys(modes).map(function (k) {
        const m = modes[k];
        return '<button class="ch-mode" data-chmode="' + k + '"><b>' + esc(m.t) + '</b><span>' + esc(m.d) + '</span>' +
          '<em>' + m.rounds + ' 案 · ' + m.limit + ' 秒 · ' + (m.clues === 'one' ? '单线索' : '全线索') + '</em></button>';
      }).join('') + '</div></div>' +
      '<aside class="ch-right"><div class="ch-label">本地榜</div>' +
      (b.length ? b.slice(0, 8).map(function (r, i) {
        return '<div class="ch-rank"><b>' + (i + 1) + '</b><span>' + esc((CHALLENGE.modes[r.mode] || {}).t || r.mode) + '</span><em>' + r.score + '</em></div>';
      }).join('') : '<div class="ch-empty">还没有记录。</div>') +
      '<div class="ch-note">计时结束会自动结算。答错扣 25 分，答对按剩余时间加分。</div></aside></div>';
    document.getElementById('chClose').onclick = closeChallenge;
    MG.$$('[data-chmode]').forEach(function (btn) {
      btn.onclick = function () { startChallenge(btn.dataset.chmode); };
    });
  }

  function startChallenge(mode) {
    chRun = CHALLENGE.create(mode);
    chAnswered = false;
    renderChallengeRun();
    clearInterval(chTimer);
    chTimer = setInterval(function () {
      if (!chRun || chRun.done) return;
      if (CHALLENGE.remaining(chRun) <= 0) { finishChallenge(); return; }
      const el = document.getElementById('chTimer');
      if (el) el.textContent = CHALLENGE.remaining(chRun) + 's';
    }, 1000);
  }

  function renderChallengeRun() {
    if (!chRun) return;
    const cur = chRun.cases[chRun.index];
    if (!cur) { finishChallenge(); return; }
    const c = cur.case;
    const clues = cur.clues.map(function (cl) {
      return '<div class="ch-clue"><b>' + esc(cl.type) + '</b><span>' + esc(cl.text || '') + '</span></div>';
    }).join('');
    document.getElementById('challengeBody').innerHTML =
      '<div class="ch-head"><div><div class="cw-kicker">' + esc(chRun.t) + ' · 第 ' + (chRun.index + 1) + ' / ' + chRun.total + ' 案</div>' +
      '<h2>' + esc(c.victim.n) + ' 之 死</h2><p>' + esc(CASE_DATA.rooms[c.crimeRoom].n) + ' · ' + esc(CASE_DATA.times[c.crimeTime]) + ' · ' + esc(c.weapon) + '</p></div>' +
      '<div class="ch-hud"><div><b id="chTimer">' + CHALLENGE.remaining(chRun) + 's</b><span>剩余</span></div>' +
      '<div><b>' + chRun.score + '</b><span>得分</span></div><button class="close-x" id="chClose">✕</button></div></div>' +
      '<div class="ch-body"><div class="ch-left"><div class="ch-label">线索</div><div class="ch-clues">' + clues + '</div></div>' +
      '<aside class="ch-right"><div class="ch-label">指认凶手</div><div class="ch-suspects">' +
      c.suspects.map(function (s, i) {
        return '<button class="ch-sus" data-chsus="' + i + '"><img src="' + esc(s.img) + '" alt=""><b>' + esc(s.n) + '</b><span>' + esc(s.role) + '</span></button>';
      }).join('') + '</div><div class="ch-msg" id="chMsg"></div></aside></div>';
    document.getElementById('chClose').onclick = closeChallenge;
    MG.$$('[data-chsus]').forEach(function (b) {
      b.onclick = function () {
        if (chAnswered) return;
        chAnswered = true;
        const r = CHALLENGE.answer(chRun, +b.dataset.chsus);
        const msg = document.getElementById('chMsg');
        msg.className = 'ch-msg ' + (r.right ? 'ok' : 'bad');
        msg.textContent = r.right ? '对了。' : '错了。凶手是 ' + chRun.cases[chRun.index - 1].case.suspects[r.culprit].n + '。';
        MG.$$('[data-chsus]').forEach(function (x) { x.disabled = true; });
        setTimeout(function () {
          if (!chRun) return;
          if (r.done) finishChallenge(); else { chAnswered = false; renderChallengeRun(); }
        }, 900);
      };
    });
  }

  function finishChallenge() {
    clearInterval(chTimer); chTimer = 0;
    if (!chRun) return;
    const rec = CHALLENGE.finish(chRun);
    const b = CHALLENGE.board();
    const rank = b.findIndex(function (x) { return x.at === rec.at && x.mode === rec.mode; }) + 1;
    document.getElementById('challengeBody').innerHTML =
      '<div class="ch-head"><div><div class="cw-kicker">结 算</div><h2>' + rec.score + ' 分</h2>' +
      '<p>' + esc(chRun.t) + ' · 正确 ' + rec.correct + ' / ' + rec.total + '</p></div><button class="close-x" id="chClose">✕</button></div>' +
      '<div class="ch-result"><div class="ch-big">' + rec.score + '</div><div class="ch-sub">本地排名 ' + (rank || '—') + '</div>' +
      '<div class="actions"><button class="btn gold" id="chAgain">再 来 一 局</button><button class="btn ghost" id="chMenu">回 到 模 式</button></div>' +
      '<div class="ch-label">本地榜</div>' + b.slice(0, 8).map(function (r, i) {
        return '<div class="ch-rank"><b>' + (i + 1) + '</b><span>' + esc((CHALLENGE.modes[r.mode] || {}).t || r.mode) + '</span><em>' + r.score + '</em></div>';
      }).join('') + '</div>';
    document.getElementById('chClose').onclick = closeChallenge;
    document.getElementById('chAgain').onclick = function () { startChallenge(chRun.mode); };
    document.getElementById('chMenu').onclick = function () { chRun = null; renderChallengeMenu(); };
    MG.AUD.sfx('page');
  }

  /* ---------------- 证物记忆 ---------------- */
  let memRun = null, memTimer = 0, memElapsed = 0;

  function openMemory(pairs) {
    if (typeof MEMORY === 'undefined') { MG.toast('记忆模块未加载。'); return; }
    startMemory(pairs || 6);
    document.getElementById('memory').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }
  function closeMemory() {
    clearInterval(memTimer); memTimer = 0; memRun = null;
    document.getElementById('memory').classList.remove('open');
    document.body.style.overflow = '';
  }
  function startMemory(pairs) {
    clearInterval(memTimer);
    memRun = MEMORY.create(pairs);
    memElapsed = 0;
    renderMemory();
    memTimer = setInterval(function () {
      if (!memRun || memRun.done) return;
      memElapsed = Math.floor((Date.now() - memRun.startedAt) / 1000);
      const el = document.getElementById('memTime');
      if (el) el.textContent = memElapsed + 's';
      const sc = document.getElementById('memScore');
      if (sc) sc.textContent = MEMORY.score(memRun);
    }, 1000);
  }
  function renderMemory() {
    if (!memRun) return;
    const r = memRun;
    const cards = r.cards.map(function (c, i) {
      const open = c.matched || c.flipped;
      return '<button class="mem-card ' + (open ? 'open ' : '') + (c.matched ? 'matched' : '') + '" data-mem="' + i + '" aria-label="证物卡 ' + (i + 1) + '">' +
        '<span class="mem-inner"><span class="mem-back"><i>七</i></span>' +
        '<span class="mem-front"><img src="' + esc(c.img) + '" alt=""><em>' + esc(c.matched ? c.t : '') + '</em></span></span></button>';
    }).join('');
    document.getElementById('memBody').innerHTML =
      '<div class="mem-head"><div><div class="cw-kicker">证 物 记 忆</div><h2>翻 出 成 对 的 证 物</h2>' +
      '<p>把同一件证物的两张图配成一对。</p></div>' +
      '<div class="mem-hud"><div><b id="memMoves">' + r.moves + '</b><span>步数</span></div>' +
      '<div><b id="memTime">' + memElapsed + 's</b><span>用时</span></div>' +
      '<div><b id="memScore">' + MEMORY.score(r) + '</b><span>得分</span></div>' +
      '<button class="close-x" id="memClose">✕</button></div></div>' +
      '<div class="mem-tools"><span>难度</span>' +
      [6, 8, 10].map(function (n) {
        return '<button class="mem-diff ' + (r.pairs === n ? 'on' : '') + '" data-memdiff="' + n + '">' + n + ' 对</button>';
      }).join('') +
      '<span class="mem-best">最佳 ' + MEMORY.best() + '</span></div>' +
      '<div class="mem-grid mem-' + r.pairs + '">' + cards + '</div>' +
      '<div class="mem-win" id="memWin"></div>';
    document.getElementById('memClose').onclick = closeMemory;
    MG.$$('[data-memdiff]').forEach(function (b) {
      b.onclick = function () { startMemory(+b.dataset.memdiff); };
    });
    MG.$$('[data-mem]').forEach(function (b) {
      b.onclick = function () { flipMemory(+b.dataset.mem); };
    });
  }
  function flipMemory(i) {
    if (!memRun || memRun.locked) return;
    const r = MEMORY.flip(memRun, i);
    if (!r.ok) return;
    renderMemory();
    if (r.kind === 'miss') {
      setTimeout(function () {
        if (!memRun) return;
        MEMORY.resolve(memRun);
        renderMemory();
      }, 720);
    } else if (r.kind === 'match') {
      MG.AUD.sfx('ok');
      if (r.done) {
        setTimeout(finishMemory, 420);
      }
    } else {
      MG.AUD.sfx('click');
    }
  }
  function finishMemory() {
    if (!memRun) return;
    clearInterval(memTimer); memTimer = 0;
    memRun.done = true;
    const sc = MEMORY.score(memRun);
    MEMORY.saveBest(sc);
    MG.unlockAch('memory1');
    const win = document.getElementById('memWin');
    if (win) {
      win.classList.add('on');
      win.innerHTML = '<div class="mw-card"><div class="cw-kicker">完 成</div><h3>' + sc + ' 分</h3>' +
        '<p>' + memRun.pairs + ' 对 · ' + memRun.moves + ' 步 · ' + memElapsed + ' 秒</p>' +
        '<div class="actions"><button class="btn gold" id="memAgain">再 来 一 局</button>' +
        '<button class="btn ghost" id="memClose2">关 闭</button></div></div>';
      document.getElementById('memAgain').onclick = function () { startMemory(memRun.pairs); };
      document.getElementById('memClose2').onclick = closeMemory;
    }
  }

  /* ---------------- 异常侦测 ---------------- */
  let spotRun = null, spotTimer = 0, spotElapsed = 0, spotHint = null;

  function openSpot(index) {
    if (typeof SPOT === 'undefined') { MG.toast('侦测模块未加载。'); return; }
    startSpot(index || 0);
    document.getElementById('spot').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }
  function closeSpot() {
    clearInterval(spotTimer); spotTimer = 0; spotRun = null; spotHint = null;
    document.getElementById('spot').classList.remove('open');
    document.body.style.overflow = '';
  }
  function startSpot(index) {
    clearInterval(spotTimer);
    spotRun = SPOT.create(index || 0);
    spotElapsed = 0; spotHint = null;
    renderSpot();
    document.getElementById('spot').classList.add('open');
    document.body.style.overflow = 'hidden';
    spotTimer = setInterval(function () {
      if (!spotRun || spotRun.done) return;
      spotElapsed = Math.floor((Date.now() - spotRun.startedAt) / 1000);
      const el = document.getElementById('spotTime');
      if (el) el.textContent = spotElapsed + 's';
      const sc = document.getElementById('spotScore');
      if (sc) sc.textContent = SPOT.score(spotRun);
    }, 1000);
  }
  function renderSpot() {
    if (!spotRun) return;
    const s = spotRun.scene;
    function marks() {
      return spotRun.found.map(function (i) {
        const d = s.diffs[i];
        return '<i class="spot-mark" style="left:' + ((d.x + d.w / 2) * 100) + '%;top:' + ((d.y + d.h / 2) * 100) + '%"></i>';
      }).join('') +
        (spotHint ? '<i class="spot-hint" style="left:' + (spotHint.x * 100) + '%;top:' + (spotHint.y * 100) + '%"></i>' : '');
    }
    document.getElementById('spotBody').innerHTML =
      '<div class="spot-head"><div><div class="cw-kicker">异 常 侦 测</div><h2>' + esc(s.title) + '</h2>' +
      '<p>左右两幅画，有三处不同。点中任意一边的异常位置。</p></div>' +
      '<div class="spot-hud"><div><b id="spotFound">' + spotRun.found.length + '</b><span>/ 3 处</span></div>' +
      '<div><b id="spotTime">' + spotElapsed + 's</b><span>用时</span></div>' +
      '<div><b id="spotScore">' + SPOT.score(spotRun) + '</b><span>得分</span></div>' +
      '<button class="close-x" id="spotClose">✕</button></div></div>' +
      '<div class="spot-tools"><button class="btn tiny ghost" id="spotHint">提 示</button>' +
      '<button class="btn tiny ghost" id="spotOther">换 一 张</button>' +
      '<span>' + (spotRun.index + 1) + ' / ' + SPOT.scenes().length + '</span></div>' +
      '<div class="spot-pair">' +
      '<div class="spot-pane" data-pane="0"><img src="' + esc(s.src) + '" alt="原图"><div class="spot-overlay">' + marks() + '</div><b>原 图</b></div>' +
      '<div class="spot-pane" data-pane="1"><img src="' + esc(s.mod) + '" alt="被改动的图"><div class="spot-overlay">' + marks() + '</div><b>异 常</b></div>' +
      '</div>' +
      (spotRun.done ? '<div class="spot-result"><b>三处都找到了</b><span>' + SPOT.score(spotRun) + ' 分</span>' +
        '<div class="actions"><button class="btn gold" id="spotNext">下 一 张</button><button class="btn ghost" id="spotClose2">关 闭</button></div></div>' : '') +
      '<div class="spot-msg" id="spotMsg"></div>';
    document.getElementById('spotClose').onclick = closeSpot;
    document.getElementById('spotHint').onclick = function () {
      if (!spotRun || spotRun.done) return;
      const h = SPOT.hint(spotRun);
      if (!h) return;
      spotHint = h; renderSpot();
      setTimeout(function () { if (spotRun && !spotRun.done) { spotHint = null; renderSpot(); } }, 1000);
    };
    document.getElementById('spotOther').onclick = function () { startSpot(SPOT.next(spotRun)); };
    const next = document.getElementById('spotNext');
    if (next) next.onclick = function () { startSpot(SPOT.next(spotRun)); };
    const c2 = document.getElementById('spotClose2');
    if (c2) c2.onclick = closeSpot;
    MG.$$('.spot-pane').forEach(function (pane) {
      pane.onclick = function (e) {
        if (!spotRun || spotRun.done) return;
        const img = pane.querySelector('img');
        const r = img.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        const res = SPOT.check(spotRun, x, y);
        if (res.hit) {
          MG.AUD.sfx('ok');
          renderSpot();
          if (res.done) { MG.unlockAch('spot1'); MG.AUD.sfx('ach'); }
        } else {
          spotRun.wrong++;
          MG.AUD.sfx('bad');
          const msg = document.getElementById('spotMsg');
          if (msg) msg.textContent = '不是这里。';
        }
      };
    });
  }

  /* ---------------- 证物拼图 ---------------- */
  let jigRun = null, jigTimer = 0, jigElapsed = 0, jigPreview = false;

  function openJigsaw(index, size) {
    if (typeof JIGSAW === 'undefined') { MG.toast('拼图模块未加载。'); return; }
    startJigsaw(index || 0, size || 3);
    document.getElementById('jigsaw').classList.add('open');
    document.body.style.overflow = 'hidden';
    MG.AUD.sfx('page');
  }
  function closeJigsaw() {
    clearInterval(jigTimer); jigTimer = 0; jigRun = null; jigPreview = false;
    document.getElementById('jigsaw').classList.remove('open');
    document.body.style.overflow = '';
  }
  function startJigsaw(index, size) {
    clearInterval(jigTimer);
    jigRun = JIGSAW.create(index || 0, size || 3);
    jigElapsed = 0; jigPreview = false;
    renderJigsaw();
    document.getElementById('jigsaw').classList.add('open');
    document.body.style.overflow = 'hidden';
    jigTimer = setInterval(function () {
      if (!jigRun || jigRun.done) return;
      jigElapsed = Math.floor((Date.now() - jigRun.startedAt) / 1000);
      const el = document.getElementById('jigTime');
      if (el) el.textContent = jigElapsed + 's';
      const sc = document.getElementById('jigScore');
      if (sc) sc.textContent = JIGSAW.score(jigRun);
    }, 1000);
  }
  function renderJigsaw() {
    if (!jigRun) return;
    const r = jigRun, n = r.size;
    const tiles = r.board.map(function (v, i) {
      const row = Math.floor(v / n), col = v % n;
      const px = n > 1 ? (col * 100 / (n - 1)) : 0;
      const py = n > 1 ? (row * 100 / (n - 1)) : 0;
      return '<button class="jig-tile ' + (r.selected === i ? 'sel ' : '') + (v === i ? 'right' : '') + '" data-jig="' + i + '" ' +
        'style="background-image:url(\'' + esc(r.img.src) + '\');background-size:' + (n * 100) + '% ' + (n * 100) + '%;background-position:' + px + '% ' + py + '%"></button>';
    }).join('');
    document.getElementById('jigBody').innerHTML =
      '<div class="jig-head"><div><div class="cw-kicker">证 物 拼 图</div><h2>' + esc(r.img.t) + '</h2>' +
      '<p>点击两块交换位置；把整幅图拼回来。</p></div>' +
      '<div class="jig-hud"><div><b id="jigMoves">' + r.moves + '</b><span>步数</span></div>' +
      '<div><b id="jigTime">' + jigElapsed + 's</b><span>用时</span></div>' +
      '<div><b id="jigScore">' + JIGSAW.score(r) + '</b><span>得分</span></div>' +
      '<button class="close-x" id="jigClose">✕</button></div></div>' +
      '<div class="jig-tools"><span>难度</span>' +
      [3, 4, 5].map(function (k) {
        return '<button class="mem-diff ' + (n === k ? 'on' : '') + '" data-jigsize="' + k + '">' + k + '×' + k + '</button>';
      }).join('') +
      '<button class="btn tiny ghost" id="jigPreview">' + (jigPreview ? '隐藏原图' : '看原图') + '</button>' +
      '<button class="btn tiny ghost" id="jigOther">换 一 张</button>' +
      '<span>' + (r.index + 1) + ' / ' + JIGSAW.images().length + '</span></div>' +
      '<div class="jig-stage"><div class="jig-grid jig-' + n + '" style="grid-template-columns:repeat(' + n + ',1fr);aspect-ratio:3/2">' + tiles + '</div></div>' +
      (jigPreview ? '<div class="jig-preview"><img src="' + esc(r.img.src) + '" alt=""></div>' : '') +
      (r.done ? '<div class="jig-win"><div class="mw-card"><div class="cw-kicker">拼 回 原 位</div><h3>' + JIGSAW.score(r) + '</h3>' +
        '<p>' + n + '×' + n + ' · ' + r.moves + ' 步 · ' + jigElapsed + ' 秒</p>' +
        '<div class="actions"><button class="btn gold" id="jigNext">下 一 张</button><button class="btn ghost" id="jigClose2">关 闭</button></div></div></div>' : '');
    document.getElementById('jigClose').onclick = closeJigsaw;
    const c2 = document.getElementById('jigClose2');
    if (c2) c2.onclick = closeJigsaw;
    const nxt = document.getElementById('jigNext');
    if (nxt) nxt.onclick = function () { startJigsaw(JIGSAW.next(jigRun), n); };
    MG.$$('[data-jigsize]').forEach(function (b) {
      b.onclick = function () { startJigsaw(jigRun.index, +b.dataset.jigsize); };
    });
    document.getElementById('jigPreview').onclick = function () { jigPreview = !jigPreview; renderJigsaw(); };
    document.getElementById('jigOther').onclick = function () { startJigsaw(JIGSAW.next(jigRun), n); };
    MG.$$('[data-jig]').forEach(function (b) {
      b.onclick = function () {
        const i = +b.dataset.jig;
        if (jigRun.selected < 0) { jigRun.selected = i; MG.AUD.sfx('click'); renderJigsaw(); return; }
        if (jigRun.selected === i) { jigRun.selected = -1; renderJigsaw(); return; }
        const res = JIGSAW.swap(jigRun, jigRun.selected, i);
        jigRun.selected = -1;
        if (res.ok) {
          MG.AUD.sfx(res.done ? 'ach' : 'ok');
          renderJigsaw();
          if (res.done) MG.unlockAch('jigsaw1');
        }
      };
    });
  }

  /* ---------------- 分镜剧场 ---------------- */
  let storyRun = null, storyTimer = 0;

  function openStory(index) {
    if (typeof STORY === 'undefined') { MG.toast('分镜模块未加载。'); return; }
    storyRun = { chapter: index || 0, shot: 0, playing: true };
    document.getElementById('story').classList.add('open');
    document.body.style.overflow = 'hidden';
    renderStory();
    storyTick();
    MG.AUD.sfx('page');
  }
  function closeStory() {
    clearTimeout(storyTimer); storyTimer = 0; storyRun = null;
    document.getElementById('story').classList.remove('open');
    document.body.style.overflow = '';
  }
  function storyTick() {
    clearTimeout(storyTimer);
    if (!storyRun || !storyRun.playing) return;
    storyTimer = setTimeout(function () {
      if (!storyRun || !storyRun.playing) return;
      storyRun.shot++;
      if (storyRun.shot >= 3) {
        storyRun.shot = 0;
        storyRun.chapter = STORY.nextChapter(storyRun.chapter);
      }
      renderStory();
      storyTick();
    }, 4200);
  }
  function renderStory() {
    if (!storyRun) return;
    const sc = STORY.scene(storyRun.chapter);
    const layers = sc.shots.map(function (s, i) {
      return '<i class="story-layer ' + (i === storyRun.shot ? 'on' : '') + '" style="background-image:url(\'' + esc(sc.art) + '\');' +
        'background-size:' + s.z + '%;background-position:' + s.x + '% ' + s.y + '%;animation-delay:' + (i * .1) + 's"></i>';
    }).join('');
    document.getElementById('storyBody').innerHTML =
      '<div class="story-shell">' +
      '<div class="story-frame" id="storyFrame">' + layers +
      '<div class="story-vignette"></div>' +
      '<div class="story-top"><span>分 镜 剧 场</span><b>' + esc(sc.sub) + '</b></div>' +
      '<div class="story-cap"><span>第 ' + (sc.index + 1) + ' 节</span><b>' + esc(sc.title) + '</b>' +
      '<em>' + (storyRun.shot + 1) + ' / 3 · ' + sc.shots[storyRun.shot].cap + '</em></div>' +
      '<button class="close-x" id="storyClose">✕</button></div>' +
      '<div class="story-bar"><button class="story-btn" id="storyPrev">◀ 上一镜</button>' +
      '<button class="story-btn" id="storyNext">下一镜 ▶</button>' +
      '<button class="story-btn' + (storyRun.playing ? ' on' : '') + '" id="storyPlay">' + (storyRun.playing ? '暂停' : '播放') + '</button>' +
      '<span class="story-dots">' + sc.shots.map(function (s, i) { return '<i class="' + (i === storyRun.shot ? 'on' : '') + '"></i>'; }).join('') + '</span>' +
      '<button class="story-btn" id="storyChPrev">◀ 上节</button>' +
      '<button class="story-btn" id="storyChNext">下节 ▶</button>' +
      '<span class="story-count">' + (sc.index + 1) + ' / ' + sc.total + '</span></div></div>';
    document.getElementById('storyClose').onclick = closeStory;
    document.getElementById('storyPrev').onclick = function () {
      if (storyRun.shot > 0) storyRun.shot--;
      else { storyRun.chapter = STORY.prevChapter(storyRun.chapter); storyRun.shot = 2; }
      renderStory(); MG.AUD.sfx('click'); storyTick();
    };
    document.getElementById('storyNext').onclick = function () {
      storyRun.shot = Math.min(2, storyRun.shot + 1); renderStory(); MG.AUD.sfx('click'); storyTick();
    };
    document.getElementById('storyPlay').onclick = function () {
      storyRun.playing = !storyRun.playing;
      renderStory();
      if (storyRun.playing) storyTick(); else clearTimeout(storyTimer);
    };
    document.getElementById('storyChPrev').onclick = function () {
      storyRun.chapter = STORY.prevChapter(storyRun.chapter); storyRun.shot = 0; renderStory(); storyTick();
    };
    document.getElementById('storyChNext').onclick = function () {
      storyRun.chapter = STORY.nextChapter(storyRun.chapter); storyRun.shot = 0; renderStory(); storyTick();
    };
  }

  /* ---------------- 夜绘画室 ---------------- */
  let studioState = null, studioRAF = 0, studioCanvas = null, studioCtx = null;

  function openStudio(preset) {
    if (typeof ARTSTUDIO === 'undefined') { MG.toast('画室模块未加载。'); return; }
    document.getElementById('studio').classList.add('open');
    document.body.style.overflow = 'hidden';
    studioState = ARTSTUDIO.create(preset || 'manor');
    renderStudio();
    studioLoop();
    MG.AUD.sfx('page');
  }
  function closeStudio() {
    if (studioRAF) (window.cancelAnimationFrame || clearTimeout)(studioRAF);
    studioRAF = 0; studioState = null; studioCanvas = null; studioCtx = null;
    document.getElementById('studio').classList.remove('open');
    document.body.style.overflow = '';
  }
  function renderStudio() {
    if (!studioState) return;
    const s = studioState;
    const presets = ARTSTUDIO.presets.map(function (p) {
      return '<button class="studio-preset ' + (s.preset.id === p.id ? 'on' : '') + '" data-studio-preset="' + p.id + '">' + esc(p.name) + '</button>';
    }).join('');
    document.getElementById('studioBody').innerHTML =
      '<div class="studio-head"><div><div class="cw-kicker">夜 绘 画 室</div><h2>' + esc(s.preset.name) + '</h2>' +
      '<p>实时绘制 · 可调天气、雾与速度</p></div>' +
      '<button class="close-x" id="studioClose">✕</button></div>' +
      '<div class="studio-main"><canvas id="studioCanvas" width="1280" height="720" aria-label="程序化场景"></canvas></div>' +
      '<div class="studio-tools"><div class="studio-presets">' + presets + '</div>' +
      '<label>雨 <input type="range" id="studioWeather" min="0" max="100" value="' + s.weather + '"></label>' +
      '<label>雾 <input type="range" id="studioFog" min="0" max="100" value="' + s.fog + '"></label>' +
      '<label>速度 <input type="range" id="studioSpeed" min="0" max="100" value="' + s.speed + '"></label>' +
      '<button class="btn tiny ghost" id="studioNew">重 绘</button>' +
      '<button class="btn tiny ghost" id="studioPlay">暂停</button>' +
      '<button class="btn tiny gold" id="studioSave">保存 PNG</button></div></div>';
    studioCanvas = document.getElementById('studioCanvas');
    studioCtx = studioCanvas && studioCanvas.getContext ? studioCanvas.getContext('2d') : null;
    document.getElementById('studioClose').onclick = closeStudio;
    const ss = studioState;
    const bindSlider = function (id, key) {
      const el = document.getElementById(id);
      if (el) el.oninput = function () { ARTSTUDIO.setParam(ss, key, +el.value); };
    };
    bindSlider('studioWeather', 'weather');
    bindSlider('studioFog', 'fog');
    bindSlider('studioSpeed', 'speed');
    MG.$$('[data-studio-preset]').forEach(function (b) {
      b.onclick = function () {
        ARTSTUDIO.setParam(ss, 'preset', b.dataset.studioPreset);
        studioState = ss;
        renderStudio();
      };
    });
    document.getElementById('studioNew').onclick = function () {
      ARTSTUDIO.setParam(ss, 'seed', Date.now() & 0xffff);
      renderStudio();
    };
    document.getElementById('studioPlay').onclick = function () {
      ss.playing = !ss.playing;
      this.textContent = ss.playing ? '暂停' : '播放';
      if (ss.playing) studioLoop(); else if (studioRAF) (window.cancelAnimationFrame || clearTimeout)(studioRAF);
    };
    document.getElementById('studioSave').onclick = function () {
      const url = ARTSTUDIO.exportPNG(ss, 1280, 720);
      if (!url) { MG.toast('当前浏览器不支持导出。'); return; }
      const a = document.createElement('a');
      a.href = url; a.download = 'mq3-studio-' + ss.preset.id + '.png';
      a.click();
      MG.toast('已保存画作。');
    };
    if (!studioCtx) {
      studioCtx = null;
    }
  }
  function studioLoop() {
    if (!studioState) return;
    if (!studioCanvas) {
      studioCanvas = document.getElementById('studioCanvas');
      studioCtx = studioCanvas && studioCanvas.getContext ? studioCanvas.getContext('2d') : null;
    }
    if (studioCtx) ARTSTUDIO.frame(studioCtx, studioState, studioCanvas.width, studioCanvas.height, Date.now());
    if (studioState.playing) {
      const raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
      studioRAF = raf(studioLoop);
    }
  }

  /* ---------------- 暗房 ---------------- */
  let darkState = null, darkRAF = 0, darkCanvas = null, darkCtx = null;

  function openDarkroom(index) {
    if (typeof DARKROOM === 'undefined') { MG.toast('暗房模块未加载。'); return; }
    document.getElementById('darkroom').classList.add('open');
    document.body.style.overflow = 'hidden';
    darkState = DARKROOM.create(index || 0);
    renderDarkroom();
    loadDarkImage();
    darkLoop();
    MG.AUD.sfx('page');
  }
  function closeDarkroom() {
    if (darkRAF) (window.cancelAnimationFrame || clearTimeout)(darkRAF);
    darkRAF = 0; darkState = null; darkCanvas = null; darkCtx = null;
    document.getElementById('darkroom').classList.remove('open');
    document.body.style.overflow = '';
  }
  function darkItem() {
    return darkState && darkState.image ? darkState.image : null;
  }
  function loadDarkImage() {
    const it = darkItem();
    if (!it) return;
    if (it._img) { drawDark(); return; }
    const im = new Image();
    im.onload = function () { it._img = im; drawDark(); };
    im.onerror = function () { MG.toast('这张照片显影失败。'); };
    im.src = it.src;
  }
  function drawDark() {
    if (!darkState || !darkCanvas) return;
    if (!darkCtx) darkCtx = darkCanvas.getContext ? darkCanvas.getContext('2d') : null;
    if (darkCtx) DARKROOM.draw(darkCtx, darkState, darkCanvas.width, darkCanvas.height, Date.now());
  }
  function darkLoop() {
    if (!darkState) return;
    if (!darkCanvas) darkCanvas = document.getElementById('darkCanvas');
    if (!darkCtx && darkCanvas && darkCanvas.getContext) darkCtx = darkCanvas.getContext('2d');
    drawDark();
    if (darkState.playing) {
      const raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 50); };
      darkRAF = raf(darkLoop);
    }
  }
  function renderDarkroom() {
    if (!darkState) return;
    const s = darkState, v = s.values;
    const presets = DARKROOM.presets.map(function (p) {
      return '<button class="dark-preset ' + (s.preset.id === p.id ? 'on' : '') + '" data-dark-preset="' + p.id + '">' + esc(p.name) + '</button>';
    }).join('');
    const sliders = [
      ['exp', '曝光', 60, 150, 1], ['con', '对比', 50, 180, 1], ['sat', '饱和', 0, 160, 1],
      ['temp', '色温', -50, 50, 1], ['grain', '颗粒', 0, 60, 1], ['vig', '暗角', 0, 80, 1], ['leak', '漏光', 0, 60, 1]
    ].map(function (a) {
      const k = a[0];
      return '<label class="dark-slider"><span>' + a[1] + '</span><input type="range" data-dark="' + k + '" min="' + a[2] + '" max="' + a[3] + '" step="' + a[4] + '" value="' + v[k] + '"><b>' + v[k] + '</b></label>';
    }).join('');
    const it = darkItem();
    document.getElementById('darkBody').innerHTML =
      '<div class="dark-head"><div><div class="cw-kicker">暗 房</div><h2>' + esc(it ? it.t : '显影') + '</h2>' +
      '<p>' + esc(it ? (it.cap || it.kind || '') : '') + ' · ' + (s.index + 1) + ' / ' + DARKROOM.list().length + '</p></div>' +
      '<div class="dark-head-tools"><button class="btn tiny ghost" id="darkPrev">◀</button>' +
      '<button class="btn tiny ghost" id="darkNext">▶</button>' +
      '<button class="btn tiny ghost" id="darkCompare">' + (s.showOrig ? '看显影' : '看原片') + '</button>' +
      '<button class="btn tiny ghost" id="darkPlay">' + (s.playing ? '暂停' : '播放') + '</button>' +
      '<button class="btn tiny gold" id="darkSave">保存 PNG</button>' +
      '<button class="close-x" id="darkClose">✕</button></div></div>' +
      '<div class="dark-main"><canvas id="darkCanvas" width="960" height="640" aria-label="暗房显影"></canvas></div>' +
      '<div class="dark-tools"><div class="dark-presets">' + presets + '</div>' + sliders + '</div>';
    darkCanvas = document.getElementById('darkCanvas');
    darkCtx = darkCanvas && darkCanvas.getContext ? darkCanvas.getContext('2d') : null;
    document.getElementById('darkClose').onclick = closeDarkroom;
    document.getElementById('darkPrev').onclick = function () {
      DARKROOM.prev(darkState); darkState.showOrig = false; renderDarkroom(); loadDarkImage();
    };
    document.getElementById('darkNext').onclick = function () {
      DARKROOM.next(darkState); darkState.showOrig = false; renderDarkroom(); loadDarkImage();
    };
    document.getElementById('darkCompare').onclick = function () {
      darkState.showOrig = !darkState.showOrig; renderDarkroom(); drawDark();
    };
    document.getElementById('darkPlay').onclick = function () {
      darkState.playing = !darkState.playing; renderDarkroom();
      if (darkState.playing) darkLoop();
    };
    document.getElementById('darkSave').onclick = function () {
      const url = DARKROOM.exportPNG(darkState, 960, 640);
      if (!url) { MG.toast('当前浏览器不支持导出。'); return; }
      const a = document.createElement('a');
      a.href = url; a.download = 'mq3-darkroom-' + (darkItem() ? darkItem().id : 'photo') + '.png';
      a.click();
      MG.toast('已保存显影。');
    };
    MG.$$('[data-dark-preset]').forEach(function (b) {
      b.onclick = function () {
        DARKROOM.setPreset(darkState, b.dataset.darkPreset);
        renderDarkroom(); loadDarkImage();
      };
    });
    MG.$$('[data-dark]').forEach(function (el) {
      el.oninput = function () {
        DARKROOM.setValue(darkState, el.dataset.dark, +el.value);
        const lab = el.parentElement.querySelector('b');
        if (lab) lab.textContent = el.value;
        drawDark();
      };
    });
  }

  /* ---------------- 影像长廊 ---------------- */
  let ringState = null, ringRAF = 0, ringDrag = null;

  function openRing(index) {
    if (typeof GALLERY3D === 'undefined') { MG.toast('长廊模块未加载。'); return; }
    const data = GALLERY3D.page(index || 0, 18);
    ringState = { data: data, angle: 0, auto: true };
    document.getElementById('ring').classList.add('open');
    document.body.style.overflow = 'hidden';
    renderRing();
    ringSpin();
    MG.AUD.sfx('page');
  }
  function closeRing() {
    if (ringRAF) (window.cancelAnimationFrame || clearTimeout)(ringRAF);
    ringRAF = 0; ringState = null; ringDrag = null;
    document.getElementById('ring').classList.remove('open');
    document.body.style.overflow = '';
  }
  function renderRing() {
    if (!ringState) return;
    const d = ringState.data;
    const items = d.items.map(function (it, i) {
      return '<button class="ring-item" data-rid="' + esc(it.id) + '" style="--i:' + i + ';--n:' + d.items.length + '" aria-label="' + esc(it.t) + '">' +
        '<img src="' + esc(it.src) + '" alt=""><span>' + esc(it.t) + '</span></button>';
    }).join('');
    document.getElementById('ringBody').innerHTML =
      '<div class="ring-head"><div><div class="cw-kicker">影 像 长 廊</div><h2>' + GALLERY3D.list().length + ' 张画面</h2>' +
      '<p>拖动可以转动 · 点击一张进入查看器</p></div>' +
      '<button class="close-x" id="ringClose">✕</button></div>' +
      '<div class="ring-stage" id="ringStage"><div class="ring" id="ring">' + items + '</div></div>' +
      '<div class="ring-bar"><button class="btn tiny ghost" id="ringPrev">◀ 前一组</button>' +
      '<button class="btn tiny ghost" id="ringNext">后一组 ▶</button>' +
      '<button class="btn tiny ' + (ringState.auto ? 'gold' : 'ghost') + '" id="ringAuto">' + (ringState.auto ? '暂停旋转' : '自动旋转') + '</button>' +
      '<span>' + (d.page + 1) + ' / ' + d.pages + ' · ' + d.items.length + ' 张</span></div>';
    document.getElementById('ringClose').onclick = closeRing;
    document.getElementById('ringPrev').onclick = function () { openRing(d.page - 1); };
    document.getElementById('ringNext').onclick = function () { openRing(d.page + 1); };
    document.getElementById('ringAuto').onclick = function () {
      ringState.auto = !ringState.auto;
      this.textContent = ringState.auto ? '暂停旋转' : '自动旋转';
      this.className = 'btn tiny ' + (ringState.auto ? 'gold' : 'ghost');
      if (ringState.auto) ringSpin();
    };
    MG.$$('.ring-item').forEach(function (b) {
      b.onclick = function () {
        if (ringState && ringState.moved) { ringState.moved = false; return; }
        const id = b.dataset.rid;
        closeRing();
        openImageView(id);
      };
    });
    const stage = document.getElementById('ringStage');
    stage.onpointerdown = function (e) {
      if (!ringState) return;
      ringState.moved = false;
      ringDrag = { x: e.clientX, a: ringState.angle, moved: false };
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove = function (e) {
      if (!ringDrag || !ringState) return;
      const dx = e.clientX - ringDrag.x;
      if (Math.abs(dx) > 3) { ringDrag.moved = true; ringState.moved = true; }
      ringState.angle = ringDrag.a + dx * .28;
      applyRing();
    };
    stage.onpointerup = function () { ringDrag = null; };
    stage.onpointercancel = function () { ringDrag = null; };
    applyRing();
  }
  function applyRing() {
    const ring = document.getElementById('ring');
    if (ring && ringState) ring.style.transform = 'rotateY(' + ringState.angle + 'deg)';
  }
  function ringSpin() {
    if (ringRAF) (window.cancelAnimationFrame || clearTimeout)(ringRAF);
    ringRAF = 0;
    const loop = function () {
      if (!ringState || !ringState.auto) return;
      if (!ringDrag) ringState.angle += .16;
      applyRing();
      const raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 33); };
      ringRAF = raf(loop);
    };
    loop();
  }

  /* ---------------- 画坊 ---------------- */
  let forgeState = null;

  function openForge(kind, index) {
    if (typeof ARTFORGE === 'undefined') { MG.toast('画坊模块未加载。'); return; }
    forgeState = { kind: kind || 'plate', index: index || 0, seed: 1 };
    document.getElementById('forge').classList.add('open');
    document.body.style.overflow = 'hidden';
    renderForge();
    MG.AUD.sfx('page');
  }
  function closeForge() {
    forgeState = null;
    document.getElementById('forge').classList.remove('open');
    document.body.style.overflow = '';
  }
  function renderForge() {
    if (!forgeState) return;
    const s = forgeState;
    const pools = {
      plate: ARTFORGE.chapters(), clue: ARTFORGE.clues(),
      town: ARTFORGE.towns(), interior: ARTFORGE.towns()
    };
    const n = (pools[s.kind] || pools.plate).length;
    const title = s.kind === 'clue'
      ? (ARTFORGE.clues()[s.index] || '')
      : s.kind === 'plate'
        ? ((ARTFORGE.chapters()[s.index] || {}).title || '')
        : ((ARTFORGE.towns()[s.index] || {}).n || '');
    document.getElementById('forgeBody').innerHTML =
      '<div class="forge-head"><div><div class="cw-kicker">画 坊</div><h2>' + esc(title || '重画') + '</h2>' +
      '<p>用浏览器重新画一张画板；可换标题、换种子、保存 PNG。</p></div>' +
      '<div class="forge-tabs">' +
      '<button class="forge-tab ' + (s.kind === 'plate' ? 'on' : '') + '" data-forgekind="plate">章节画板</button>' +
      '<button class="forge-tab ' + (s.kind === 'clue' ? 'on' : '') + '" data-forgekind="clue">线索卡</button>' +
      '<button class="forge-tab ' + (s.kind === 'town' ? 'on' : '') + '" data-forgekind="town">街区外观</button>' +
      '<button class="forge-tab ' + (s.kind === 'interior' ? 'on' : '') + '" data-forgekind="interior">街区内景</button>' +
      '<button class="close-x" id="forgeClose">✕</button></div></div>' +
      '<div class="forge-main"><div class="forge-canvas" id="forgeCanvas"></div></div>' +
      '<div class="forge-tools"><button class="btn tiny ghost" id="forgePrev">◀ 上一张</button>' +
      '<button class="btn tiny ghost" id="forgeNext">下一张 ▶</button>' +
      '<label>种子 <input type="number" id="forgeSeed" value="' + s.seed + '" min="1" max="99999"></label>' +
      '<button class="btn tiny gold" id="forgeNew">重 画</button>' +
      '<button class="btn tiny gold" id="forgeSave">保存 PNG</button>' +
      '<span>' + (s.index + 1) + ' / ' + n + '</span></div>';
    drawForge();
    document.getElementById('forgeClose').onclick = closeForge;
    MG.$$('[data-forgekind]').forEach(function (b) {
      b.onclick = function () { forgeState.kind = b.dataset.forgekind; forgeState.index = 0; renderForge(); };
    });
    document.getElementById('forgePrev').onclick = function () { forgeState.index = (forgeState.index - 1 + n) % n; renderForge(); };
    document.getElementById('forgeNext').onclick = function () { forgeState.index = (forgeState.index + 1) % n; renderForge(); };
    document.getElementById('forgeNew').onclick = function () {
      forgeState.seed = 1 + Math.floor(Math.random() * 99998);
      renderForge();
      MG.unlockAch('forge1');
    };
    document.getElementById('forgeSave').onclick = function () {
      if (!forgeState.canvas) { MG.toast('还没有可以保存的画面。'); return; }
      const a = document.createElement('a');
      a.href = forgeState.canvas.toDataURL('image/png');
      a.download = 'mq3-forge-' + forgeState.kind + '-' + (forgeState.index + 1) + '-' + forgeState.seed + '.png';
      a.click();
      MG.toast('已保存画板。');
    };
  }
  function drawForge() {
    if (!forgeState) return;
    const s = forgeState;
    let c;
    if (s.kind === 'clue') c = ARTFORGE.clue(s.index, s.seed);
    else if (s.kind === 'town') c = ARTFORGE.town(s.index, s.seed);
    else if (s.kind === 'interior') c = ARTFORGE.interior(s.index, s.seed);
    else c = ARTFORGE.plate(s.index, s.seed);
    s.canvas = c;
    const wrap = document.getElementById('forgeCanvas');
    if (wrap) {
      wrap.innerHTML = '';
      c.style.width = '100%';
      c.style.height = 'auto';
      c.style.display = 'block';
      wrap.appendChild(c);
    }
  }

  /* ---------------- 夜巡棋 ---------------- */
  let boardState = null;

  function openBoard() {
    if (typeof BOARD === 'undefined') { MG.toast('棋盘模块未加载。'); return; }
    boardState = BOARD.create(Date.now() & 0xffff);
    document.getElementById('board').classList.add('open');
    document.body.style.overflow = 'hidden';
    renderBoard();
    MG.AUD.sfx('page');
  }
  function closeBoard() {
    boardState = null;
    document.getElementById('board').classList.remove('open');
    document.body.style.overflow = '';
  }
  function renderBoard() {
    if (!boardState) return;
    const s = boardState;
    const tiles = BOARD.locations().map(function (loc, i) {
      const t = BOARD.tile(i);
      const found = s.sounds.indexOf(i) >= 0;
      return '<div class="board-tile ' + t.kind + ' ' + (i === s.pos ? 'here' : '') + '" data-tile="' + i + '">' +
        '<img src="' + esc(loc.img || 'assets/img/town/town.jpg') + '" alt="">' +
        '<span class="board-name">' + esc(loc.n) + '</span>' +
        (i === s.pos ? '<b class="board-token">沈</b>' : '') +
        (found ? '<i class="board-sound">♪</i>' : '') +
        '</div>';
    }).join('');
    document.getElementById('boardBody').innerHTML =
      '<div class="board-head"><div><div class="cw-kicker">夜 巡 棋</div><h2>青梧镇 · 七声</h2>' +
      '<p>掷骰前进，集齐七声；见到征兆会前进或后退。</p></div>' +
      '<div class="board-hud"><div><b>' + s.sounds.length + '</b><span>/ 7 声</span></div>' +
      '<div><b>' + s.steps + '</b><span>步数</span></div>' +
      '<button class="close-x" id="boardClose">✕</button></div></div>' +
      '<div class="board-progress">' + [0, 1, 2, 3, 4, 5, 6].map(function (i) {
        return '<i class="' + (i < s.sounds.length ? 'on' : '') + '">' + (i < s.sounds.length ? '♪' : '·') + '</i>';
      }).join('') + '</div>' +
      '<div class="board-grid">' + tiles + '</div>' +
      '<div class="board-foot"><div class="board-dice" id="boardDice">' + (s.dice || '?') + '</div>' +
      '<div class="board-msg">' + esc(s.last) + '</div>' +
      '<button class="btn tiny ghost" id="boardReset">重 开</button>' +
      '<button class="btn tiny gold" id="boardRoll">掷 骰</button></div>' +
      (s.done ? '<div class="board-win"><div class="mw-card"><div class="cw-kicker">七 声 归 位</div><h3>' + BOARD.score(s) + '</h3>' +
        '<p>' + s.steps + ' 步 · ' + s.sounds.length + ' 声</p><div class="actions"><button class="btn gold" id="boardAgain">再走一圈</button>' +
        '<button class="btn ghost" id="boardClose2">关 闭</button></div></div></div>' : '');
    document.getElementById('boardClose').onclick = closeBoard;
    const c2 = document.getElementById('boardClose2');
    if (c2) c2.onclick = closeBoard;
    const again = document.getElementById('boardAgain');
    if (again) again.onclick = function () { boardState = BOARD.reset(boardState); renderBoard(); };
    document.getElementById('boardReset').onclick = function () { boardState = BOARD.reset(boardState); renderBoard(); };
    document.getElementById('boardRoll').onclick = function () {
      if (!boardState || boardState.done) return;
      const ev = BOARD.roll(boardState);
      if (!ev) return;
      if (ev.clue && MG.addClue) MG.addClue(ev.clue);
      MG.AUD.sfx(ev.kind === 'sound' ? 'ok' : ev.kind === 'omen' ? 'bad' : 'click');
      renderBoard();
      if (boardState.done) MG.unlockAch('board1');
    };
    MG.$$('.board-tile').forEach(function (b) {
      b.onclick = function () { MG.AUD.sfx('click'); };
    });
  }

  /* ---------------- 海报工坊 ---------------- */
  let posterState = null;

  function openPoster(index) {
    if (typeof POSTER === 'undefined') { MG.toast('海报模块未加载。'); return; }
    posterState = POSTER.create(index || 0);
    document.getElementById('poster').classList.add('open');
    document.body.style.overflow = 'hidden';
    renderPoster();
    loadPosterImage();
    MG.AUD.sfx('page');
  }
  function closePoster() {
    posterState = null;
    document.getElementById('poster').classList.remove('open');
    document.body.style.overflow = '';
  }
  function loadPosterImage() {
    if (!posterState) return;
    const it = posterState.item;
    if (!it) return;
    const pal = posterPal(it.src);
    if (pal && pal.z && pal.z[0]) {
      posterState.focus = [pal.z[0][0] + pal.z[0][2] / 2, pal.z[0][1] + pal.z[0][3] / 2];
    }
    if (it._img) { posterState.img = it._img; drawPoster(); return; }
    const im = new Image();
    im.onload = function () { it._img = im; posterState.img = im; drawPoster(); };
    im.onerror = function () { MG.toast('这张图无法载入。'); };
    im.src = it.src;
  }
  function drawPoster() {
    if (!posterState) return;
    const c = document.getElementById('posterCanvas');
    if (!c) return;
    const ctx = c.getContext ? c.getContext('2d') : null;
    if (ctx) POSTER.draw(ctx, posterState, c.width, c.height);
  }
  function posterPal(src) {
    if (typeof IMAGE_PALETTES === 'undefined' || !src) return null;
    const key = src.replace('assets/img/', '').replace(/\.(jpg|jpeg|png)$/i, '').replace(/\//g, '__');
    return IMAGE_PALETTES[key] || null;
  }
  function renderPoster() {
    if (!posterState) return;
    const s = posterState;
    const pal = posterPal(s.item.src);
    const layouts = POSTER.LAYOUTS.map(function (l) {
      return '<button class="poster-layout ' + (s.layout === l.id ? 'on' : '') + '" data-poster-layout="' + l.id + '">' + l.name + '</button>';
    }).join('');
    const accents = POSTER.ACCENTS.map(function (c) {
      return '<button class="poster-accent ' + (s.accent === c ? 'on' : '') + '" style="background:' + c + '" data-poster-accent="' + c + '" aria-label="acc"></button>';
    }).join('');
    const palRow = pal ? '<div class="poster-row"><span>图中色</span>' + pal.p.slice(0, 6).map(function (c) {
      return '<button class="poster-accent ' + (s.accent === c ? 'on' : '') + '" style="background:' + c + '" data-poster-color="' + c + '" aria-label="palette color"></button>';
    }).join('') + '</div>' : '';
    document.getElementById('posterBody').innerHTML =
      '<div class="poster-head"><div><div class="cw-kicker">海 报 工 坊</div><h2>' + esc(s.title) + '</h2>' +
      '<p>' + esc(s.item.t || '') + ' · ' + (s.index + 1) + ' / ' + POSTER.list().length + '</p></div>' +
      '<div class="poster-head-tools"><button class="btn tiny ghost" id="posterPrev">◀</button>' +
      '<button class="btn tiny ghost" id="posterNext">▶</button><button class="btn tiny gold" id="posterSave">保存 PNG</button>' +
      '<button class="close-x" id="posterClose">✕</button></div></div>' +
      '<div class="poster-main"><canvas id="posterCanvas" width="1080" height="1440" aria-label="海报"></canvas></div>' +
      '<div class="poster-tools"><div class="poster-row"><span>版式</span>' + layouts + '</div>' +
      '<div class="poster-row"><span>主色</span>' + accents + '</div>' + palRow +
      '<div class="poster-row"><label>标题 <input id="posterTitle" value="' + esc(s.title) + '" maxlength="18"></label>' +
      '<label>副题 <input id="posterSub" value="' + esc(s.sub) + '" maxlength="30"></label>' +
      '<label>颗粒 <input type="range" id="posterGrain" min="0" max="40" value="' + s.grain + '"></label></div></div>';
    drawPoster();
    document.getElementById('posterClose').onclick = closePoster;
    document.getElementById('posterPrev').onclick = function () { POSTER.set(posterState, 'index', posterState.index - 1); renderPoster(); loadPosterImage(); };
    document.getElementById('posterNext').onclick = function () { POSTER.set(posterState, 'index', posterState.index + 1); renderPoster(); loadPosterImage(); };
    document.getElementById('posterSave').onclick = function () {
      const url = POSTER.exportPNG(posterState, 1080, 1440);
      if (!url) { MG.toast('当前浏览器不支持导出。'); return; }
      const a = document.createElement('a');
      a.href = url; a.download = 'mq3-poster-' + (posterState.item.id || 'art') + '.png';
      a.click();
      MG.unlockAch('poster1');
      MG.toast('海报已保存。');
    };
    MG.$$('[data-poster-layout]').forEach(function (b) {
      b.onclick = function () { posterState.layout = b.dataset.posterLayout; renderPoster(); };
    });
    MG.$$('[data-poster-accent]').forEach(function (b) {
      b.onclick = function () { posterState.accent = b.dataset.posterAccent; renderPoster(); };
    });
    MG.$$('[data-poster-color]').forEach(function (b) {
      b.onclick = function () { posterState.accent = b.dataset.posterColor; renderPoster(); };
    });
    const ti = document.getElementById('posterTitle');
    const su = document.getElementById('posterSub');
    const gr = document.getElementById('posterGrain');
    if (ti) ti.oninput = function () { posterState.title = ti.value; const h = document.querySelector('#posterBody h2'); if (h) h.textContent = ti.value; drawPoster(); };
    if (su) su.oninput = function () { posterState.sub = su.value; drawPoster(); };
    if (gr) gr.oninput = function () { posterState.grain = +gr.value; drawPoster(); };
  }

  /* ---------------- 色彩档案 ---------------- */
  let palGroup = 'all', palQuery = '', palSelected = '';

  function openPalette() {
    if (typeof IMAGE_PALETTES === 'undefined') { MG.toast('色彩档案未加载。'); return; }
    document.getElementById('palette').classList.add('open');
    document.body.style.overflow = 'hidden';
    renderPalette();
    MG.AUD.sfx('page');
  }
  function closePalette() {
    document.getElementById('palette').classList.remove('open');
    document.body.style.overflow = '';
  }
  function renderPalette() {
    const all = Object.keys(IMAGE_PALETTES);
    const groups = [
      ['all', '全部'], ['chapter', '章节'], ['clue', '线索'], ['town', '街区'], ['interior', '内景'],
      ['background', '背景'], ['portrait', '肖像'], ['spot', '找茬'], ['illustration', '插画']
    ];
    const keyOf = function (k) { return (IMAGE_PALETTES[k].t || '') + ' ' + k + ' ' + (IMAGE_PALETTES[k].g || ''); };
    const list = all.filter(function (k) {
      const e = IMAGE_PALETTES[k];
      return (palGroup === 'all' || e.g === palGroup) && (!palQuery || keyOf(k).toLowerCase().indexOf(palQuery.toLowerCase()) >= 0);
    });
    const cards = list.map(function (k) {
      const e = IMAGE_PALETTES[k];
      return '<button class="pal-card" data-pal="' + esc(k) + '">' +
        '<span class="pal-thumb"><img src="' + esc(e.src) + '" alt="" loading="lazy"></span>' +
        '<b>' + esc(e.t) + '</b><span class="pal-meta">' + esc(e.g) + ' · ' + Math.round(e.b * 100) + '% · ' + e.h + '°</span>' +
        '<i class="pal-dots">' + e.p.slice(0, 6).map(function (c) { return '<em style="background:' + c + '"></em>'; }).join('') + '</i>' +
        '</button>';
    }).join('');
    let detail = '';
    if (palSelected && IMAGE_PALETTES[palSelected]) {
      const e = IMAGE_PALETTES[palSelected];
      detail = '<div class="pal-detail"><img src="' + esc(e.src) + '" alt=""><div><b>' + esc(e.t) + '</b>' +
        '<span>' + esc(e.g) + ' · 比例 ' + e.r + ' · 亮度 ' + Math.round(e.b * 100) + '% · 对比 ' + Math.round(e.c * 100) + '% · 色相 ' + e.h + '° · 焦点 ' + (e.z ? e.z.length : 0) + ' 区</span>' +
        (e.hst ? '<i class="pal-hist">' + e.hst.map(function (h) { return '<b style="height:' + Math.max(3, Math.round(h * 100)) + '%"></b>'; }).join('') + '</i>' : '') +
        '<i class="pal-dots big">' + e.p.map(function (c) { return '<em style="background:' + c + '"></em>'; }).join('') + '</i>' +
        '<button class="btn tiny ghost" id="palCloseDetail">收 起</button></div></div>';
    }
    document.getElementById('paletteBody').innerHTML =
      '<div class="pal-head"><div><div class="cw-kicker">色 彩 档 案</div><h2>236 张图的调色板</h2>' +
      '<p>从实际图片提取的主色、亮度、对比、色相与焦点。</p></div>' +
      '<button class="close-x" id="palClose">✕</button></div>' +
      '<div class="pal-tools"><input id="palSearch" placeholder="搜索标题 / 文件名 / 分组" value="' + esc(palQuery) + '">' +
      groups.map(function (g) {
        return '<button class="pal-tab ' + (palGroup === g[0] ? 'on' : '') + '" data-palgroup="' + g[0] + '">' + g[1] + '</button>';
      }).join('') +
      '<span>' + list.length + ' / ' + all.length + '</span></div>' + detail +
      '<div class="pal-grid">' + (cards || '<div class="pal-empty">没有匹配的图。</div>') + '</div>';
    document.getElementById('palClose').onclick = closePalette;
    const si = document.getElementById('palSearch');
    if (si) si.oninput = function () { palQuery = si.value; renderPalette(); };
    const cd = document.getElementById('palCloseDetail');
    if (cd) cd.onclick = function () { palSelected = ''; renderPalette(); };
    MG.$$('[data-palgroup]').forEach(function (b) {
      b.onclick = function () { palGroup = b.dataset.palgroup; renderPalette(); };
    });
    MG.$$('[data-pal]').forEach(function (b) {
      b.onclick = function () {
        palSelected = b.dataset.pal;
        const e = IMAGE_PALETTES[palSelected];
        const inList = (typeof SLIDESHOW !== 'undefined' ? SLIDESHOW.list() : []).filter(function (x) { return x.src === e.src; })[0];
        if (inList) { closePalette(); openImageView(inList.id); }
        else renderPalette();
      };
    });
  }

  /* ---------------- 成就 ---------------- */
  function openAch() {
    const got = Object.keys(MG.meta.ach || {}).length;
    const list = Object.keys(ACHS).map(function (id) {
      const a = ACHS[id], has = !!MG.meta.ach[id];
      return '<div class="ach ' + (has ? 'got' : 'locked') + '"><div class="medal">' + (has ? '✦' : '·') + '</div>' +
        '<div><b>' + (has ? esc(a.t) : '？？？') + '</b><span>' + (has ? esc(a.d) : '尚未解锁') + '</span></div>' +
        (has ? '<span class="when">' + esc(MG.fmtDate(MG.meta.ach[id]).slice(5)) + '</span>' : '') + '</div>';
    }).join('');
    openDrawer(head('成 就', got + ' / ' + Object.keys(ACHS).length) + list);
  }

  /* ---------------- 结局图鉴 ---------------- */
  function openEnds() {
    const got = Object.keys(MG.meta.ends || {}).length;
    const list = Object.keys(ENDINGS).map(function (id) {
      const e = ENDINGS[id], has = !!MG.meta.ends[id];
      return '<div class="ach ' + (has ? 'got' : 'locked') + '"><div class="medal">' + (has ? '✦' : '？') + '</div>' +
        '<div><b>' + (has ? esc(e.t) : '？？？') + '</b><span>' + (has ? esc(e.tag) + ' · ' + esc(e.gallery || '已见证') : '尚未见证') + '</span></div></div>';
    }).join('');
    openDrawer(head('结 局 图 鉴', got + ' / ' + Object.keys(ENDINGS).length) +
      '<p style="font-size:12px;color:var(--warn);line-height:1.9;margin-bottom:12px">证据的多寡、录音带、一九八四年的旧账，都会改变结局。同一个凶手，可能有四种收场。</p>' + list);
  }

  /* ---------------- 回顾 ---------------- */
  function openLog() {
    const items = MG.backlog().slice(-160).map(function (l) {
      return '<div class="logitem ' + (l.cls || '') + '"><span class="who">' + esc(l.who || '') + '</span>' + esc(l.text) + '</div>';
    }).join('');
    openDrawer(head('回 顾', '本次阅读的前情') + (items || '<div class="empty-tip">还没有读到哪里。</div>'));
  }

  /* ---------------- 设置 ---------------- */
  function openSettings() {
    const s = MG.settings;
    const seg = function (key, opts, cur) {
      return '<div class="seg">' + opts.map(function (o) {
        return '<button data-set="' + key + '" data-v="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '">' + o[1] + '</button>';
      }).join('') + '</div>';
    };
    const sw = function (key, on) {
      return '<div class="switch ' + (on ? 'on' : '') + '" data-sw="' + key + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" tabindex="0"></div>';
    };
    openDrawer(head('设 置', '这些开关只影响这台电脑上的这本书') +
      '<div class="setrow"><div><div class="st">打字机效果</div><div class="ss">正文逐字浮现。单击正文可以跳过。</div></div><div class="sc">' + sw('typewriter', s.typewriter) + '</div></div>' +
      '<div class="setrow"><div><div class="st">文字速度</div><div class="ss">慢 / 常速 / 快 / 关闭逐字动画</div></div><div class="sc">' + seg('speed', [[1, '慢'], [2, '常速'], [3, '快'], [4, '关']], s.speed) + '</div></div>' +
      '<div class="setrow"><div><div class="st">音效</div><div class="ss">翻页、线索、错误与成就。</div></div><div class="sc">' + sw('sfx', s.sfx) + '</div></div>' +
      '<div class="setrow"><div><div class="st">环境音</div><div class="ss">雨声、低鸣与偶尔的喜鹊。全部由浏览器实时合成。</div></div><div class="sc">' + sw('ambience', s.ambience) + '</div></div>' +
      '<div class="setrow"><div><div class="st">配乐层</div><div class="ss">低频、弦乐、雨、心跳与钢琴的动态混音。关闭后只保留环境音。</div></div><div class="sc">' + sw('score', s.score !== false) + '</div></div>' +
      '<div class="setrow"><div><div class="st">页边批注</div><div class="ss">显示岳鸣山写在稿纸边上的字。</div></div><div class="sc">' + sw('annotations', s.annotations) + '</div></div>' +
      '<div class="setrow"><div><div class="st">油画插画</div><div class="ss">章节/地图横幅，以及宽屏两侧的挂画。</div></div><div class="sc">' + sw('art', s.art) + '</div></div>' +
      '<div class="setrow"><div><div class="st">恐怖特效</div><div class="ss">低语、闪帧与心跳。心脏不适者建议关闭。</div></div><div class="sc">' + sw('horrorFx', s.horrorFx) + '</div></div>' +
      '<div class="setrow"><div><div class="st">动态演出</div><div class="ss">天气、缓慢推镜、视差与烛光。关闭后画面静止。</div></div><div class="sc">' + sw('dynamic', s.dynamic) + '</div></div>' +
      '<div class="setrow"><div><div class="st">夜巡事件</div><div class="ss">读书时随机出现的七种征兆。集齐可解锁「七声入耳」。</div></div><div class="sc">' + sw('omens', s.omens) + '</div></div>' +
      '<div class="setrow"><div><div class="st">减少动画</div><div class="ss">关闭粒子、闪烁与打字机，适合晕动敏感者。</div></div><div class="sc">' + sw('reduceMotion', s.reduceMotion) + '</div></div>' +
      '<div class="group-title">存 档</div>' +
      '<div class="actions"><button class="btn small" id="setSlots">存档位与存档码</button>' +
      '<button class="btn ghost small" id="setReset">抹去全部数据</button></div>' +
      '<div style="margin-top:18px;font-size:11px;color:var(--ink-dim);line-height:1.9">版本 4.16 · 视觉重制 · 41 节 · 236 幅图 · 72 项成就<br>所有插画与音效均由本机实时生成，无外部素材。</div>');

    MG.$$('[data-sw]').forEach(function (el) {
      const toggle = function () {
        const k = el.dataset.sw;
        MG.setSetting(k, !MG.settings[k]);
        el.classList.toggle('on', MG.settings[k]);
        el.setAttribute('aria-checked', MG.settings[k] ? 'true' : 'false');
        MG.AUD.sfx('click');
        if (k === 'ambience') { MG.AUD.setTheme(document.body.dataset.theme); if (MG.settings.ambience) MG.AUD.unlock(); }
        if (k === 'score' && window.AUDIO) { AUDIO.setEnabled(MG.settings.score !== false); if (MG.settings.score !== false) AUDIO.start(); }
        if (k === 'reduceMotion') { MG.applySettings(); if (MG.settings.reduceMotion) MG.stopHaunt(); else MG.scheduleHaunt(); }
        if (k === 'art') { updateSideArt(); }
        if (k === 'dynamic') { MG.applySettings(); updateAtmosphere(); }
        if (k === 'omens') { if (MG.settings.omens) MG.scheduleHaunt(); else MG.stopHaunt(); }
      };
      el.onclick = toggle;
      el.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
    });
    MG.$$('[data-set="speed"]').forEach(function (b) {
      b.onclick = function () {
        MG.setSetting('speed', +b.dataset.v);
        MG.AUD.sfx('click');
        openSettings();
      };
    });
    document.getElementById('setSlots').onclick = openSlots;
    document.getElementById('setReset').onclick = function () {
      if (!confirm('这会清空自动存档、三个存档位、成就与结局图鉴。确定吗？')) return;
      if (!confirm('最后确认：所有进度都将消失，无法恢复。')) return;
      MG.hardReset();
      closeDrawer();
    };
  }

  /* ---------------- 存档位 ---------------- */
  function openSlots() {
    const rows = [];
    for (let i = 1; i <= MG.SLOT_COUNT; i++) {
      const info = MG.slotInfo(i);
      rows.push('<div class="slot ' + (info ? '' : 'empty') + '">' +
        '<div class="sn">存档 ' + i + '</div>' +
        '<div class="sd"><b>' + (info ? esc(info.title) + ' · 第 ' + (info.chapter + 1) + ' 章' : '空') + '</b>' +
        '<span>' + (info ? esc(MG.fmtDate(info.savedAt)) + ' · 线索 ' + info.clues + (info.ended ? ' · 已通关' : '') : '尚未使用') + '</span></div>' +
        '<div class="sa"><button class="btn tiny" data-save="' + i + '">存入</button>' +
        (info ? '<button class="btn tiny ghost" data-load="' + i + '">读取</button><button class="btn tiny ghost" data-del="' + i + '">删除</button>' : '') +
        '</div></div>');
    }
    openDrawer(head('存 档', '自动存档之外，还有三个位置') +
      rows.join('') +
      '<div class="group-title">存 档 码</div>' +
      '<p style="font-size:11.5px;color:var(--ink-soft);line-height:1.9">把这段文字复制到别的地方，就能在另一台电脑上继续读。粘贴别人的存档码后点「载入」。</p>' +
      '<textarea class="savecode" id="codeBox" placeholder="MQ3.……"></textarea>' +
      '<div class="actions" style="margin-top:10px"><button class="btn tiny" id="codeExport">导出当前进度</button>' +
      '<button class="btn tiny ghost" id="codeImport">载入存档码</button></div>');
    MG.$$('[data-save]').forEach(function (b) {
      b.onclick = function () { MG.saveSlot(+b.dataset.save); openSlots(); };
    });
    MG.$$('[data-load]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('读取存档会覆盖当前进度。确定吗？')) return;
        closeDrawer();
        MG.loadSlot(+b.dataset.load);
      };
    });
    MG.$$('[data-del]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('删除这个存档位？')) return;
        MG.deleteSlot(+b.dataset.del); openSlots();
      };
    });
    document.getElementById('codeExport').onclick = function () {
      const box = document.getElementById('codeBox');
      box.value = MG.exportSave();
      box.select();
      try { document.execCommand('copy'); MG.toast('存档码已生成并尝试复制。'); }
      catch (e) { MG.toast('存档码已生成，请手动复制。'); }
    };
    document.getElementById('codeImport').onclick = function () {
      const v = document.getElementById('codeBox').value.trim();
      if (!v) { MG.toast('请先粘贴存档码。'); return; }
      if (MG.importSave(v)) { closeDrawer(); }
    };
  }

  /* ---------------- 关于 ---------------- */
  function openAbout() {
    openDrawer(head('关 于 这 本 书', '喜鹊谜案 · 七声秘密 完全版 4.16') +
      '<div class="paras" style="font-size:14px">' +
      '<p>一部手稿里的凶案，一场被写成自杀的坠楼，一桩沉在青梧镇二十七年的旧账。你扮演编辑沈知夏，用一个读者的固执，把三本书读成同一本。</p>' +
      '<p>第四幕「魇」之后，这本书记住了你：它开始写你的名字，给你留第七个位置。</p>' +
      '<p>你可以随时打开通讯器找人说话；解谜卡住时，也可以叫一位搭档坐到对面，一起看题。</p>' +
      '<p>本作灵感致敬安东尼·霍洛维茨《喜鹊谋杀案》，剧情、人物、童谣与全部谜题均为独立创作。</p></div>' +
      '<div class="group-title">版 本</div>' +
      '<div class="ev"><span>章节</span><i>' + CHAPTERS.length + ' 节 · 五幕 + 后日谈 + 书中书 + 第七个读者</i></div>' +
      '<div class="ev"><span>场景</span><i>' + MG.totalScenes() + ' 个 · 七张地图</i></div>' +
      '<div class="ev"><span>线索</span><i>' + MG.totalClues() + ' 条 · 含 ' + DEDUCE.length + ' 条推演结论</i></div>' +
      '<div class="ev"><span>谜题</span><i>' + MG.allPuzzles().length + ' 个 · 七种类型</i></div>' +
      '<div class="ev"><span>对话</span><i>' + Object.keys(DIALOGUES).length + ' 人 · ' + MG.totalTopics() + ' 个话题</i></div>' +
      '<div class="ev"><span>搭档</span><i>' + COMPANIONS.length + ' 位 · 可随时陪解</i></div>' +
      '<div class="ev"><span>结局</span><i>' + Object.keys(ENDINGS).length + ' 种 · 含隐藏结局</i></div>' +
      '<div class="ev"><span>成就</span><i>' + Object.keys(ACHS).length + ' 项</i></div>' +
      '<div class="ev"><span>插画</span><i>' + GALLERY.length + ' 幅 · 宽屏两侧挂画</i></div>' +
      '<div class="ev"><span>场景画</span><i>8 幅专属 · 其余裁地图</i></div>' +
      '<div class="ev"><span>动态</span><i>天气 · 推镜 · 视差 · 七声夜巡</i></div>' +
      '<div class="ev"><span>案卷</span><i>13 事件 · 5 年份 · 红线</i></div>' +
      '<div class="group-title">操 作</div>' +
      '<p style="font-size:12.5px;color:var(--ink-soft);line-height:2">T 对话 · M 地图 · C 线索 · I 证物 · D 推演 · G 画册 · L 回顾 · Esc 关闭面板 · 单击正文跳过打字动画</p>' +
      '<div style="margin-top:16px;font-size:11px;color:var(--ink-dim)">离线单文件工程 · 无网络请求 · 存档保存在本机浏览器</div>');
  }

  /* ---------------- 路由 ---------------- */
  function render() {
    const S = MG.state;
    if (lastRunAt !== null && S.startedAt !== lastRunAt) {
      Object.keys(talkHist).forEach(function (k) { delete talkHist[k]; });
      Object.keys(chatHist).forEach(function (k) { delete chatHist[k]; });
      talkWho = null; chatWho = null;
      ['chat', 'talk', 'casewall', 'archive', 'confront', 'casegen', 'lab', 'mixer', 'vault', 'ngplus', 'workshop', 'help', 'town', 'replay', 'mods', 'challenge', 'memory', 'spot', 'jigsaw', 'story', 'studio', 'darkroom', 'gallery3d', 'forge', 'board', 'poster', 'palette'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('open');
      });
      document.body.style.overflow = '';
    }
    lastRunAt = S.startedAt;
    updateChrome();
    try {
      if (S.screen === 'title') renderTitle();
      else if (S.screen === 'chapter') renderChapter(S.chapter || 0);
      else if (S.screen === 'map') renderMap(S.map);
      else if (S.screen === 'scene') renderScene(S.map, S.scene);
      else if (S.screen === 'ending') renderEnding();
      else renderTitle();
    } catch (err) {
      console.error(err);
      document.getElementById('main').innerHTML = '<div class="paper chapter"><h2>书页卡住了</h2>' +
        '<p class="note">读取这一页时出了错。你可以回到封面继续，进度不会丢。</p>' +
        '<div class="actions"><button class="btn" id="errHome">回到封面</button></div></div>';
      const b = document.getElementById('errHome');
      if (b) b.onclick = function () { MG.go('title'); };
    }
    updateAtmosphere();
    updateSideArt();
    checkGalleryAll();
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) { window.scrollTo(0, 0); }
    // 顶栏按钮只在渲染后绑定一次
    if (!render.bound) {
      bindTopbar();
      if (window.ATELIER) ATELIER.init();
      render.bound = true;
    }
    MG.checkDeduceReady();
  }

  function bindTopbar() {
    if (window.AUDIO) AUDIO.setEnabled(MG.settings.score !== false);
    if (window.A11Y) {
      A11Y.init();
      A11Y.setFont(MG.settings.fontScale || 100);
      A11Y.setContrast(!!MG.settings.contrast);
      A11Y.setReduce(!!MG.settings.reduceMotion);
    }
    if (window.GAMEPAD) GAMEPAD.setEnabled(MG.settings.gamepad !== false);
    MG.$$('[data-act]').forEach(function (b) {
      b.onclick = function () {
        const a = b.dataset.act;
        MG.AUD.sfx('click');
        if (a === 'clues') openClues();
        else if (a === 'items') openItems();
        else if (a === 'deduce') openDeduce();
        else if (a === 'chars') openChars();
        else if (a === 'chat') openChat();
        else if (a === 'map') openMapSelect();
        else if (a === 'chapters') openChapters();
        else if (a === 'ach') openAch();
        else if (a === 'ends') openEnds();
        else if (a === 'omens') openOmens();
        else if (a === 'casewall') openCaseWall();
        else if (a === 'archive') openArchive();
        else if (a === 'confront') openConfront();
        else if (a === 'casegen') openCaseGen();
        else if (a === 'lab') openLab();
        else if (a === 'mixer') openMixer();
        else if (a === 'vault') openVault();
        else if (a === 'ngplus') openNGPlus();
        else if (a === 'workshop') openWorkshop();
        else if (a === 'town') openTown();
        else if (a === 'replay') openReplay();
        else if (a === 'mods') openMods();
        else if (a === 'challenge') openChallenge();
        else if (a === 'memory') openMemory();
        else if (a === 'spot') openSpot();
        else if (a === 'jigsaw') openJigsaw();
        else if (a === 'story') openStory();
        else if (a === 'studio') openStudio();
        else if (a === 'darkroom') openDarkroom();
        else if (a === 'gallery3d') openRing();
        else if (a === 'forge') openForge();
        else if (a === 'board') openBoard();
        else if (a === 'poster') openPoster();
        else if (a === 'palette') openPalette();
        else if (a === 'help') openHelp();
        else if (a === 'gallery') openGallery();
        else if (a === 'log') openLog();
        else if (a === 'settings') openSettings();
      };
    });
    const d = document.getElementById('drawer');
    if (d) d.onclick = function (e) { if (e.target === d) closeDrawer(); };
    const t = document.getElementById('talk');
    if (t) t.onclick = function (e) { if (e.target === t) closeTalk(); };
    const c = document.getElementById('chat');
    if (c) c.onclick = function (e) { if (e.target === c) closeChat(); };
    const cw = document.getElementById('casewall');
    if (cw) cw.onclick = function (e) { if (e.target === cw) closeCaseWall(); };
    const ar = document.getElementById('archive');
    if (ar) ar.onclick = function (e) { if (e.target === ar) closeArchive(); };
    const cf = document.getElementById('confront');
    if (cf) cf.onclick = function (e) { if (e.target === cf) closeConfront(); };
    const cg = document.getElementById('casegen');
    if (cg) cg.onclick = function (e) { if (e.target === cg) closeCaseGen(); };
    const lab = document.getElementById('lab');
    if (lab) lab.onclick = function (e) { if (e.target === lab) closeLab(); };
    const mixer = document.getElementById('mixer');
    if (mixer) mixer.onclick = function (e) { if (e.target === mixer) closeMixer(); };
    const vault = document.getElementById('vault');
    if (vault) vault.onclick = function (e) { if (e.target === vault) closeVault(); };
    const ng = document.getElementById('ngplus');
    if (ng) ng.onclick = function (e) { if (e.target === ng) closeNGPlus(); };
    const ws = document.getElementById('workshop');
    if (ws) ws.onclick = function (e) { if (e.target === ws) closeWorkshop(); };
    const help = document.getElementById('help');
    if (help) help.onclick = function (e) { if (e.target === help) closeHelp(); };
    const town = document.getElementById('town');
    if (town) town.onclick = function (e) { if (e.target === town) closeTown(); };
    const replay = document.getElementById('replay');
    if (replay) replay.onclick = function (e) { if (e.target === replay) closeReplay(); };
    const mods = document.getElementById('mods');
    if (mods) mods.onclick = function (e) { if (e.target === mods) closeMods(); };
    const challenge = document.getElementById('challenge');
    if (challenge) challenge.onclick = function (e) { if (e.target === challenge) closeChallenge(); };
    const memory = document.getElementById('memory');
    if (memory) memory.onclick = function (e) { if (e.target === memory) closeMemory(); };
    const spot = document.getElementById('spot');
    if (spot) spot.onclick = function (e) { if (e.target === spot) closeSpot(); };
    const jigsaw = document.getElementById('jigsaw');
    if (jigsaw) jigsaw.onclick = function (e) { if (e.target === jigsaw) closeJigsaw(); };
    const story = document.getElementById('story');
    if (story) story.onclick = function (e) { if (e.target === story) closeStory(); };
    const studio = document.getElementById('studio');
    if (studio) studio.onclick = function (e) { if (e.target === studio) closeStudio(); };
    const darkroom = document.getElementById('darkroom');
    if (darkroom) darkroom.onclick = function (e) { if (e.target === darkroom) closeDarkroom(); };
    const ring = document.getElementById('ring');
    if (ring) ring.onclick = function (e) { if (e.target === ring) closeRing(); };
    const forge = document.getElementById('forge');
    if (forge) forge.onclick = function (e) { if (e.target === forge) closeForge(); };
    const board = document.getElementById('board');
    if (board) board.onclick = function (e) { if (e.target === board) closeBoard(); };
    const poster = document.getElementById('poster');
    if (poster) poster.onclick = function (e) { if (e.target === poster) closePoster(); };
    const palette = document.getElementById('palette');
    if (palette) palette.onclick = function (e) { if (e.target === palette) closePalette(); };
    document.addEventListener('mg:omen', function (e) {
      playOmenFx(e.detail);
      updateChrome();
    });
    if (window.matchMedia && window.matchMedia('(pointer:fine)').matches) {
      document.addEventListener('pointermove', function (e) {
        if (!MG.settings.dynamic || MG.settings.reduceMotion) return;
        const x = (e.clientX / window.innerWidth - .5) * 2;
        const y = (e.clientY / window.innerHeight - .5) * 2;
        document.documentElement.style.setProperty('--mx', x.toFixed(3));
        document.documentElement.style.setProperty('--my', y.toFixed(3));
      }, { passive: true });
      document.addEventListener('pointerleave', function () {
        document.documentElement.style.setProperty('--mx', '0');
        document.documentElement.style.setProperty('--my', '0');
      });
    }
  }

  return {
    render: render,
    renderTitle: renderTitle,
    closeDrawer: closeDrawer,
    openDrawer: openDrawer,
    openSettings: openSettings,
    openClues: openClues,
    openItems: openItems,
    openDeduce: openDeduce,
    openChars: openChars,
    openMapSelect: openMapSelect,
    openChapters: openChapters,
    openAch: openAch,
    openEnds: openEnds,
    openOmens: openOmens,
    openCaseWall: openCaseWall,
    closeCaseWall: closeCaseWall,
    openArchive: openArchive,
    closeArchive: closeArchive,
    openConfront: openConfront,
    closeConfront: closeConfront,
    openCaseGen: openCaseGen,
    closeCaseGen: closeCaseGen,
    openLab: openLab,
    closeLab: closeLab,
    openMixer: openMixer,
    closeMixer: closeMixer,
    openVault: openVault,
    closeVault: closeVault,
    openNGPlus: openNGPlus,
    closeNGPlus: closeNGPlus,
    openWorkshop: openWorkshop,
    closeWorkshop: closeWorkshop,
    openTown: openTown,
    closeTown: closeTown,
    openReplay: openReplay,
    closeReplay: closeReplay,
    openMods: openMods,
    closeMods: closeMods,
    openChallenge: openChallenge,
    closeChallenge: closeChallenge,
    openMemory: openMemory,
    closeMemory: closeMemory,
    openSpot: openSpot,
    closeSpot: closeSpot,
    openJigsaw: openJigsaw,
    closeJigsaw: closeJigsaw,
    openStory: openStory,
    closeStory: closeStory,
    openStudio: openStudio,
    closeStudio: closeStudio,
    openDarkroom: openDarkroom,
    closeDarkroom: closeDarkroom,
    openRing: openRing,
    closeRing: closeRing,
    openForge: openForge,
    closeForge: closeForge,
    openBoard: openBoard,
    closeBoard: closeBoard,
    openPoster: openPoster,
    closePoster: closePoster,
    openPalette: openPalette,
    closePalette: closePalette,
    openShow: openShow,
    closeShow: closeShow,
    openHelp: openHelp,
    closeHelp: closeHelp,
    openGallery: openGallery,
    openTalk: openTalk,
    closeTalk: closeTalk,
    openChat: openChat,
    closeChat: closeChat,
    openLog: openLog,
    openSlots: openSlots,
    set resumeScreen(v) { resumeScreen = v; },
    get resumeScreen() { return resumeScreen; },
    finishType: finishType
  };
})();
