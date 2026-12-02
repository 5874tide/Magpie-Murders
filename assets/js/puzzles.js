/* ============================================================
   谜题引擎 puzzles.js
   拨盘 / 数字 / 文字 / 选择 / 排序 / 多选 / 配对
   ============================================================ */
'use strict';

const PUZZLE = (function () {
  const esc = MG.esc;

  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/\s+/g, '')
      .replace(/[，。！？、；：""''《》（）【】·,\.!\?;:'"()\[\]]/g, '')
      .replace(/[０-９Ａ-Ｚａ-ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .toLowerCase();
  }

  function shell(p, inner) {
    return '<div class="puzzle" data-pid="' + esc(p.id) + '">' +
      '<h3><span class="pzicon">✦</span>' + esc(p.title) + '</h3>' +
      '<div class="q">' + esc(p.q) + '</div>' +
      inner +
      '<div class="feedback" id="pzFb-' + esc(p.id) + '"></div>' +
      '<div class="hintbox" id="pzHint-' + esc(p.id) + '"></div>' +
      '<div class="puzzle-foot">' +
      '<button type="button" class="btn tiny ghost" data-act="hint">提示 · 1</button>' +
      '<button type="button" class="btn tiny gold" data-act="partner">叫搭档</button>' +
      '<span class="tip" id="pzTip-' + esc(p.id) + '" style="font-size:11px;color:var(--ink-dim)"></span>' +
      '</div>' +
      '<div class="partner-box" data-partner-box></div>' +
      '</div>';
  }

  function render(p, host, onSolved) {
    const hints = p.hints || [];
    let hintIdx = 0, usedHint = false, tries = 0, done = false;

    let inner = '';
    if (p.type === 'dial') {
      inner = '<div class="dialbox" id="dial-' + esc(p.id) + '">' +
        Array.apply(null, { length: p.digits || 3 }).map((_, i) =>
          '<div class="dial" data-i="' + i + '">' +
          '<button type="button" data-dir="up" aria-label="加一">▲</button>' +
          '<div class="digit">0</div>' +
          '<button type="button" data-dir="down" aria-label="减一">▼</button>' +
          '</div>').join('') +
        '</div><div class="row center"><button type="button" class="btn small" data-act="submit">转动转盘</button></div>';
    } else if (p.type === 'code') {
      inner = '<div class="row center">' +
        '<input type="tel" inputmode="numeric" data-act="input" maxlength="' + (p.digits || 4) + '" placeholder="' +
        Array.apply(null, { length: p.digits || 4 }).map(() => '●').join(' ') + '" aria-label="输入密码">' +
        '<button type="button" class="btn small" data-act="submit">确认</button></div>';
    } else if (p.type === 'text') {
      inner = '<div class="row center">' +
        '<input type="text" data-act="input" maxlength="24" placeholder="在此写下你的答案" aria-label="输入答案">' +
        '<button type="button" class="btn small" data-act="submit">确认</button></div>';
    } else if (p.type === 'choice') {
      inner = '<div class="opts" data-act="choice">' + p.opts.map((o, i) =>
        '<button type="button" class="opt" data-i="' + i + '">' + esc(o) + '</button>').join('') + '</div>';
    } else if (p.type === 'order') {
      inner = '<div class="seq-slot" data-act="slot"><span class="ph">按先后顺序点选下方条目</span></div>' +
        '<div class="seq-pool" data-act="pool">' + p.items.map(it =>
          '<button type="button" class="seq-chip" data-id="' + esc(it.id) + '">' + esc(it.t) + '</button>').join('') + '</div>' +
        '<div class="row center"><button type="button" class="btn tiny ghost" data-act="reset">重排</button></div>';
    } else if (p.type === 'multi') {
      inner = '<div class="pickpool" data-act="pool">' + p.options.map((o, i) =>
        '<button type="button" class="pick" data-i="' + i + '">' + esc(o) + '</button>').join('') + '</div>' +
        '<div class="row center"><button type="button" class="btn small" data-act="submit">提交</button>' +
        '<button type="button" class="btn tiny ghost" data-act="clear">清空</button></div>';
    } else if (p.type === 'match') {
      const rights = p.pairs.map(x => x.r).slice(1).concat(p.pairs[0].r);
      inner = '<div class="matchwrap">' +
        '<div class="mcol" data-act="left">' + p.pairs.map((x, i) =>
          '<button type="button" class="mitem" data-side="l" data-i="' + i + '">' + esc(x.l) + '</button>').join('') + '</div>' +
        '<div class="mcol" data-act="right">' + rights.map((r, i) =>
          '<button type="button" class="mitem" data-side="r" data-i="' + i + '">' + esc(r) + '</button>').join('') + '</div>' +
        '</div><div class="row center" style="margin-top:12px"><button type="button" class="btn tiny ghost" data-act="reset">重新配对</button></div>';
    } else {
      inner = '<div class="empty-tip">这个谜题的类型暂不支持。</div>';
    }

    host.innerHTML = shell(p, inner);
    const root = host.querySelector('.puzzle');
    const fb = host.querySelector('#pzFb-' + p.id);
    const hintBox = host.querySelector('#pzHint-' + p.id);
    const hintBtn = root.querySelector('[data-act="hint"]');
    const tip = host.querySelector('#pzTip-' + p.id);
    const partnerBtn = root.querySelector('[data-act="partner"]');
    const partnerHost = root.querySelector('[data-partner-box]');
    let partnerUsed = false, pbOpen = false, helpLvl = 0, narrowed = false;
    let partner = null;

    function say(msg, cls) { fb.className = 'feedback ' + (cls || ''); fb.textContent = msg; }
    function wrong(msg) {
      tries++;
      say(msg || '不对。再想想。', 'bad');
      MG.AUD.sfx('bad');
      if (tries >= 2 && hintIdx < hints.length) showHint();
    }
    function showHint() {
      if (hintIdx >= hints.length) { say('没有更多提示了。答案就在你已经读到的东西里。', 'bad'); return; }
      usedHint = true;
      const d = document.createElement('div');
      d.textContent = '· ' + hints[hintIdx];
      hintBox.appendChild(d);
      hintIdx++;
      if (MG.state && typeof MG.state.hints === 'number') { MG.state.hints++; MG.save(); }
      hintBtn.textContent = hintIdx < hints.length ? '提示 · ' + (hintIdx + 1) : '没有更多提示';
      hintBtn.disabled = hintIdx >= hints.length;
    }
    hintBtn.onclick = function () { MG.AUD.sfx('click'); showHint(); };

    function solvedIt() {
      if (done) return;
      done = true;
      say('✓ 正确。', 'ok');
      MG.AUD.sfx('ok');
      root.classList.add('pz-done');
      if (partnerUsed && partner) setTimeout(function () { MG.toast(partner.success, 3600); }, 900);
      MG.markSolved(p.id);
      if (p.clue) MG.addClue(p.clue);
      if (p.extraClue) MG.addClue(p.extraClue);
      if (p.flag) MG.setFlag(p.flag);
      if (!usedHint) MG.unlockAch('nohint');
      MG.checkPuzzleAll();
      if (p.whisper) MG.whisper(p.whisper);
      if (p.scare) setTimeout(function () { MG.scare(p.scare); }, 260);
      MG.log('【谜题】' + p.title + ' —— 解开。', '谜题');
      setTimeout(function () { if (typeof onSolved === 'function') onSolved(); }, 700);
    }
    MG.__puzzleSolved = solvedIt;

    /* ---- 搭档陪解 ---- */
    function partnerSay(text) {
      const log = partnerHost.querySelector('.pb-log');
      if (!log || !text) return;
      const d = document.createElement('div');
      d.className = 'pb-line';
      d.textContent = text;
      log.appendChild(d);
      log.scrollTop = log.scrollHeight;
    }
    function refreshPartnerBtns() {
      const hints = p.hints || [];
      partnerHost.querySelectorAll('[data-phelp]').forEach(function (b) {
        const lvl = +b.dataset.phelp;
        b.disabled = (helpLvl > lvl) || (lvl >= hints.length);
      });
      const nb = partnerHost.querySelector('[data-pnarrow]');
      if (nb) nb.disabled = narrowed;
      const lv = partnerHost.querySelector('.pb-head span');
      if (lv) lv.textContent = partner.role + ' · 默契 ' + MG.partnerBond();
    }
    function narrowIt() {
      const t = p.type;
      if (t === 'choice') {
        const opts = Array.prototype.slice.call(root.querySelectorAll('.opt'));
        const wrong = opts.map(function (b, i) { return { b: b, i: i }; })
          .filter(function (x) { return p.opts[x.i] !== p.answer; });
        wrong.slice(0, 2).forEach(function (x) {
          x.b.classList.add('elim'); x.b.disabled = true;
        });
      } else if (t === 'multi') {
        const picks = Array.prototype.slice.call(root.querySelectorAll('.pick'));
        const wrong = picks.map(function (b, i) { return { b: b, i: i }; })
          .filter(function (x) { return (p.answer || []).indexOf(x.i) < 0; });
        wrong.slice(0, 2).forEach(function (x) {
          x.b.classList.add('elim'); x.b.disabled = true; x.b.classList.remove('on');
        });
      } else if (t === 'order') {
        const first = root.querySelector('.seq-chip[data-id="' + p.answer[0] + '"]');
        if (first) first.classList.add('mark');
      } else if (t === 'match') {
        const lb = root.querySelector('[data-side="l"][data-i="0"]');
        if (lb) lb.classList.add('mark');
        const rights = root.querySelectorAll('[data-side="r"]');
        const want = p.pairs[0].r;
        Array.prototype.forEach.call(rights, function (r) {
          if ((r.textContent || '').indexOf(want) === 0) r.classList.add('mark');
        });
      } else if (t === 'text') {
        partnerSay('「第一个字是『' + p.answer[0] + '』。一共 ' + p.answer.length + ' 个字。」');
      } else if (t === 'code') {
        partnerSay('「第一位数字是 ' + String(p.answer)[0] + '。别急，一位一位来。」');
      } else if (t === 'dial') {
        const first = root.querySelector('.dial .digit');
        if (first) first.classList.add('hintmark');
        partnerSay('「第一位是 ' + String(p.answer)[0] + '。我替你圈出来了，剩下的你来拨。」');
      }
    }
    function renderPartner() {
      partner = MG.currentPartner();
      if (!partner) {
        partnerHost.innerHTML = '<div class="pb-empty">现在还没有人能陪你一起想。继续读，会有人来。</div>';
        partnerHost.classList.add('open');
        return;
      }
      const list = MG.companionList();
      const opts = list.map(function (c) {
        return '<option value="' + esc(c.who) + '"' + (c.who === partner.who ? ' selected' : '') + '>' +
          esc(c.who) + ' · ' + esc(c.role) + '</option>';
      }).join('');
      partnerHost.innerHTML =
        '<div class="pb-head"><img src="' + esc(partner.img) + '" alt="">' +
        '<div><b>' + esc(partner.who) + '</b><span>' + esc(partner.role) + ' · 默契 ' + MG.partnerBond() + '</span></div>' +
        '<button type="button" class="close-x" data-pclose aria-label="收起搭档">✕</button></div>' +
        '<div class="pb-log"></div>' +
        '<div class="pb-actions">' +
        '<select data-psel aria-label="选择搭档">' + opts + '</select>' +
        '<button type="button" class="btn tiny" data-phelp="0">问一句</button>' +
        '<button type="button" class="btn tiny ghost" data-phelp="1">再问一句</button>' +
        '<button type="button" class="btn tiny gold" data-pnarrow>圈出关键</button>' +
        '</div>';
      partnerSay(partner.greet);
      partnerSay(partner.observe);
      partnerHost.classList.add('open');
      partnerHost.querySelector('[data-pclose]').onclick = function () {
        partnerHost.classList.remove('open'); pbOpen = false;
      };
      partnerHost.querySelector('[data-psel]').onchange = function (e) {
        MG.setPartner(e.target.value);
        helpLvl = 0; narrowed = false;
        renderPartner();
      };
      partnerHost.querySelectorAll('[data-phelp]').forEach(function (b) {
        b.onclick = function () {
          const lvl = +b.dataset.phelp;
          const hints = p.hints || [];
          if (lvl >= hints.length) return;
          partnerSay('「' + hints[lvl] + '」');
          helpLvl = Math.max(helpLvl, lvl + 1);
          usedHint = true; partnerUsed = true;
          MG.notePartnerHelp(p.id);
          MG.AUD.sfx('click');
          if (lvl + 1 < hints.length) partnerSay('「还要再问一句吗？」');
          refreshPartnerBtns();
        };
      });
      partnerHost.querySelector('[data-pnarrow]').onclick = function () {
        if (narrowed) return;
        narrowed = true; usedHint = true; partnerUsed = true;
        MG.notePartnerHelp(p.id);
        partnerSay(partner.narrow);
        narrowIt();
        refreshPartnerBtns();
        MG.AUD.sfx('clue');
      };
      refreshPartnerBtns();
    }
    partnerBtn.onclick = function () {
      MG.AUD.sfx('page');
      if (pbOpen) {
        pbOpen = false;
        partnerHost.classList.remove('open');
        return;
      }
      pbOpen = true;
      renderPartner();
    };

    /* ---- 各类型绑定 ---- */
    if (p.type === 'dial') {
      const digits = Array.apply(null, { length: p.digits || 3 }).map(() => 0);
      const boxes = root.querySelectorAll('.dial');
      boxes.forEach(function (box, i) {
        const digitEl = box.querySelector('.digit');
        box.querySelectorAll('button').forEach(function (b) {
          b.onclick = function () {
            digits[i] = (digits[i] + (b.dataset.dir === 'up' ? 1 : 9)) % 10;
            digitEl.textContent = digits[i];
            MG.AUD.sfx('click');
            say('', '');
          };
        });
      });
      root.querySelector('[data-act="submit"]').onclick = function () {
        const v = digits.join('');
        if (v === String(p.answer)) solvedIt();
        else wrong('转盘「咔」了一声，又弹回来。密码不对。');
      };
    } else if (p.type === 'code' || p.type === 'text') {
      const inp = root.querySelector('[data-act="input"]');
      const go = function () {
        const v = inp.value;
        const ok = p.type === 'code'
          ? String(v).trim() === String(p.answer)
          : (norm(v) === norm(p.answer) || (p.alt || []).some(a => norm(a) === norm(v)));
        if (ok) solvedIt();
        else wrong(p.type === 'code' ? '锁没有动。密码不对。' : '不对。再想想——答案一定在文本里。');
      };
      root.querySelector('[data-act="submit"]').onclick = go;
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (e) { } }, 120);
    } else if (p.type === 'choice') {
      root.querySelectorAll('.opt').forEach(function (b) {
        b.onclick = function () {
          const i = +b.dataset.i;
          if (p.opts[i] === p.answer) { b.classList.add('good'); solvedIt(); }
          else { b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 700); wrong(); }
        };
      });
    } else if (p.type === 'order') {
      const slot = root.querySelector('[data-act="slot"]');
      const chips = Array.prototype.slice.call(root.querySelectorAll('.seq-chip'));
      let picked = [];
      function paintSlot() {
        slot.innerHTML = picked.length ? '' : '<span class="ph">按先后顺序点选下方条目</span>';
        picked.forEach(function (id, idx) {
          const item = p.items.filter(x => x.id === id)[0];
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'seq-chip'; b.disabled = true;
          b.innerHTML = '<span class="idx">' + (idx + 1) + '</span>' + esc(item.t);
          slot.appendChild(b);
        });
      }
      chips.forEach(function (c) {
        c.onclick = function () {
          if (picked.length >= p.answer.length) return;
          picked.push(c.dataset.id);
          c.disabled = true;
          MG.AUD.sfx('click');
          paintSlot();
          if (picked.length === p.answer.length) {
            setTimeout(function () {
              if (picked.join(',') === p.answer.join(',')) solvedIt();
              else wrong('顺序不对——时间不会说谎，但你会排错。');
            }, 260);
          }
        };
      });
      root.querySelector('[data-act="reset"]').onclick = function () {
        picked = []; chips.forEach(c => c.disabled = false); paintSlot(); say('', '');
        MG.AUD.sfx('click');
      };
    } else if (p.type === 'multi') {
      const pool = root.querySelector('[data-act="pool"]');
      const picked = [];
      pool.querySelectorAll('.pick').forEach(function (b) {
        b.onclick = function () {
          const i = +b.dataset.i;
          const at = picked.indexOf(i);
          if (at >= 0) { picked.splice(at, 1); b.classList.remove('on'); }
          else { picked.push(i); b.classList.add('on'); }
          MG.AUD.sfx('click');
          say('', '');
        };
      });
      root.querySelector('[data-act="submit"]').onclick = function () {
        const a = picked.slice().sort((x, y) => x - y);
        const b = (p.answer || []).slice().sort((x, y) => x - y);
        if (a.join(',') === b.join(',')) solvedIt();
        else wrong('你选的东西里，有一些无关紧要，有一些还缺着。');
      };
      root.querySelector('[data-act="clear"]').onclick = function () {
        picked.length = 0; pool.querySelectorAll('.pick').forEach(b => b.classList.remove('on')); say('', '');
      };
    } else if (p.type === 'match') {
      const rights = p.pairs.map(x => x.r).slice(1).concat(p.pairs[0].r);
      const lefts = root.querySelectorAll('[data-side="l"]');
      const rs = root.querySelectorAll('[data-side="r"]');
      let selL = null, matched = 0;
      function clearSel() {
        lefts.forEach(x => { if (!x.classList.contains('done')) x.classList.remove('on'); });
        rs.forEach(x => { if (!x.classList.contains('done')) x.classList.remove('on'); });
        selL = null;
      }
      lefts.forEach(function (b) {
        b.onclick = function () {
          if (b.classList.contains('done')) return;
          clearSel(); selL = +b.dataset.i; b.classList.add('on'); MG.AUD.sfx('click');
        };
      });
      rs.forEach(function (b) {
        b.onclick = function () {
          if (b.classList.contains('done')) return;
          if (selL == null) { say('先点左边的一张单据。', 'bad'); return; }
          const rText = rights[+b.dataset.i];
          const expected = p.pairs[selL].r;
          if (rText === expected) {
            const lb = root.querySelector('[data-side="l"][data-i="' + selL + '"]');
            lb.classList.add('done'); lb.classList.remove('on');
            lb.innerHTML = esc(p.pairs[selL].l) + '<span class="tagline">已对上</span>';
            b.classList.add('done');
            b.innerHTML = esc(rText) + '<span class="tagline">已对上</span>';
            matched++;
            clearSel();
            MG.AUD.sfx('clue');
            say('对上了一对。', 'ok');
            if (matched === p.pairs.length) solvedIt();
          } else {
            wrong('这两张对不上。再看看金额和名字。');
            clearSel();
          }
        };
      });
      root.querySelector('[data-act="reset"]').onclick = function () {
        matched = 0; clearSel();
        lefts.forEach((x, i) => { x.classList.remove('done'); x.innerHTML = esc(p.pairs[i].l); });
        rs.forEach((x, i) => { x.classList.remove('done'); x.innerHTML = esc(rights[i]); });
        say('', '');
      };
    }

    if (tip) tip.textContent = '不看提示解开，可解锁成就。';
    return root;
  }

  return { render: render, norm: norm };
})();
