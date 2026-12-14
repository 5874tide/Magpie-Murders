/* 数据完整性校验：node tools/validate.js
   在 vm 中加载数据文件，检查线索来源、谜题结构、场景坐标、章节门禁。 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const files = [
  'assets/js/data/clues.js',
  'assets/js/data/chapters.js',
  'assets/js/data/scenes.js',
  'assets/js/data/endings.js',
  'assets/js/data/dialogues.js',
  'assets/js/data/companions.js',
  'assets/js/data/omens.js',
  'assets/js/data/timeline.js',
  'assets/js/data/interrogations.js'
];
const ctx = { console, TextEncoder, TextDecoder };
vm.createContext(ctx);
for (const f of files) {
  const code = fs.readFileSync(path.join(ROOT, f), 'utf8');
  try { vm.runInContext(code, ctx, { filename: f }); }
  catch (e) { console.error('语法/执行失败：' + f + '\n' + e.stack); process.exit(1); }
}
const DATA = vm.runInContext(
  '({CLUES, ITEMS, DEDUCE, CHAPTERS, ACTS, SCENES, MAPS, ENDINGS, ACHS, SUSPECTS, EVIDENCE, resolveEnding, DIALOGUES, GALLERY, COMPANIONS, MESSAGES, OMENS, TIMELINE, TIMELINE_YEARS, INTERROGATIONS})',
  ctx);
const { CLUES, ITEMS, DEDUCE, CHAPTERS, ACTS, SCENES, MAPS, ENDINGS, ACHS, SUSPECTS, EVIDENCE, resolveEnding, DIALOGUES, GALLERY, COMPANIONS, MESSAGES, OMENS, TIMELINE, TIMELINE_YEARS, INTERROGATIONS } = DATA;

let errors = 0, warns = 0;
const err = m => { errors++; console.error('  ✗ ' + m); };
const warn = m => { warns++; console.warn('  ! ' + m); };

const clueIds = new Set(Object.keys(CLUES));
const itemIds = new Set(Object.keys(ITEMS));
const puzzleIds = new Map();
const sources = Object.create(null);
const itemSources = Object.create(null);
const chaptersOf = Object.create(null);

function noteClue(id, where) {
  if (!id) return;
  if (!clueIds.has(id)) { err(`引用了不存在的线索 "${id}"（${where}）`); return; }
  (sources[id] = sources[id] || []).push(where);
}

/* ---------- 谜题结构 ---------- */
function checkPuzzle(p, where) {
  if (!p || !p.id) { err(`${where} 的谜题缺少 id`); return; }
  if (puzzleIds.has(p.id)) err(`谜题 id 重复：${p.id}（${where} 与 ${puzzleIds.get(p.id)}）`);
  else puzzleIds.set(p.id, where);
  if (!p.title) err(`谜题 ${p.id} 缺少标题`);
  if (!Array.isArray(p.hints) || !p.hints.length) warn(`谜题 ${p.id} 没有提示`);
  const t = p.type;
  const okTypes = ['dial', 'code', 'text', 'choice', 'order', 'multi', 'match'];
  if (okTypes.indexOf(t) < 0) { err(`谜题 ${p.id} 类型未知：${t}`); return; }
  if (t === 'dial' || t === 'code') {
    if (!/^\d+$/.test(String(p.answer))) err(`谜题 ${p.id} 的 answer 必须是数字`);
    const len = p.digits || 3;
    if (String(p.answer).length !== len) err(`谜题 ${p.id} 密码长度 ${String(p.answer).length} 与 digits=${len} 不符`);
  } else if (t === 'text') {
    if (!p.answer) err(`谜题 ${p.id} 缺少 answer`);
    if (p.alt && !Array.isArray(p.alt)) err(`谜题 ${p.id} 的 alt 必须是数组`);
  } else if (t === 'choice') {
    if (!Array.isArray(p.opts) || p.opts.length < 2) err(`谜题 ${p.id} 的 opts 至少两项`);
    if (p.opts.indexOf(p.answer) < 0) err(`谜题 ${p.id} 的答案不在选项里`);
  } else if (t === 'order') {
    if (!Array.isArray(p.items) || !Array.isArray(p.answer)) err(`谜题 ${p.id} 缺少 items/answer`);
    else {
      const ids = p.items.map(x => x.id);
      const uniq = new Set(ids);
      if (uniq.size !== ids.length) err(`谜题 ${p.id} 的 items id 重复`);
      if (p.answer.length !== ids.length) err(`谜题 ${p.id} 的 answer 数量与 items 不符`);
      if (new Set(p.answer).size !== p.answer.length) err(`谜题 ${p.id} 的 answer 有重复`);
      p.answer.forEach(id => { if (!uniq.has(id)) err(`谜题 ${p.id} 的 answer 含未知 id：${id}`); });
    }
  } else if (t === 'multi') {
    if (!Array.isArray(p.options) || !Array.isArray(p.answer)) err(`谜题 ${p.id} 缺少 options/answer`);
    else {
      if (new Set(p.answer).size !== p.answer.length) err(`谜题 ${p.id} 多选答案重复`);
      p.answer.forEach(i => { if (!(i >= 0 && i < p.options.length)) err(`谜题 ${p.id} 多选答案下标越界：${i}`); });
      if (p.answer.length >= p.options.length) warn(`谜题 ${p.id} 多选答案几乎全选`);
    }
  } else if (t === 'match') {
    if (!Array.isArray(p.pairs) || p.pairs.length < 2) err(`谜题 ${p.id} 的 pairs 至少两组`);
    else {
      const rs = p.pairs.map(x => x.r);
      if (new Set(rs).size !== rs.length) err(`谜题 ${p.id} 的右列有重复项，配对会产生歧义`);
      p.pairs.forEach(x => { if (!x.l || !x.r) err(`谜题 ${p.id} 的 pairs 有空项`); });
    }
  }
  if (p.clue) noteClue(p.clue, '谜题 ' + p.id);
  if (p.extraClue) noteClue(p.extraClue, '谜题 ' + p.id);
}

/* ---------- 章节 ---------- */
console.log('\n【章节】');
CHAPTERS.forEach((c, i) => {
  if (!c.title) err(`第 ${i} 章缺少标题`);
  if (c.puzzle) {
    checkPuzzle(c.puzzle, `第 ${i} 章「${c.title}」`);
    if (c.puzzle.clue) (chaptersOf[c.puzzle.clue] = chaptersOf[c.puzzle.clue] || []).push(i);
  }
  (c.requireClues || []).forEach(id => {
    if (!clueIds.has(id)) err(`第 ${i} 章 requireClues 引用不存在线索：${id}`);
  });
  if (c.choices) {
    c.choices.forEach(ch => {
      if (!ch.t || !ch.reply) err(`第 ${i} 章的选择项不完整`);
    });
  }
  if (c.interlude && (c.paras || []).length) warn(`第 ${i} 章是幕间，但带了正文`);
});
const actIdx = new Set(CHAPTERS.map(c => c.act));
actIdx.forEach(a => { if (!ACTS[a]) err(`章节使用了不存在的一幕：${a}`); });
console.log(`  ${CHAPTERS.length} 章 · ${ACTS.length} 幕`);

/* ---------- 场景 ---------- */
console.log('\n【场景】');
const hotIds = new Set();
const whoSet = new Map();
Object.keys(SCENES).forEach(kind => {
  if (!MAPS[kind]) { err(`场景地图 "${kind}" 没有 MAPS 元数据`); return; }
  const map = SCENES[kind];
  const ids = Object.keys(map);
  console.log(`  ${MAPS[kind].name}：${ids.length} 个场景`);
  if (!ids.length) err(`地图 ${kind} 是空的`);
  ids.forEach(id => {
    const sc = map[id];
    const tag = `${kind}/${id}`;
    if (!sc.name) err(`${tag} 缺少名称`);
    ['x', 'y', 'w', 'h'].forEach(k => {
      if (typeof sc[k] !== 'number') err(`${tag} 缺少坐标 ${k}`);
    });
    if (sc.x + sc.w > 101 || sc.y + sc.h > 101) err(`${tag} 超出地图边界`);
    if (sc.needItem && !itemIds.has(sc.needItem)) err(`${tag} needItem 不存在：${sc.needItem}`);
    if (sc.needClue && !clueIds.has(sc.needClue)) err(`${tag} needClue 不存在：${sc.needClue}`);
    if (sc.locked && !sc.lockText) warn(`${tag} 上锁但没有 lockText`);
    (sc.hot || []).forEach(h => {
      if (!h.id) { err(`${tag} 有热点缺少 id`); return; }
      if (hotIds.has(h.id)) err(`热点 id 重复：${h.id}`);
      hotIds.add(h.id);
      if (h.clue) noteClue(h.clue, `${tag}/${h.id}`);
      if (h.item) {
        if (!itemIds.has(h.item)) err(`${tag}/${h.id} 引用不存在道具：${h.item}`);
        (itemSources[h.item] = itemSources[h.item] || []).push(`${tag}/${h.id}`);
      }
      if (h.needItem && !itemIds.has(h.needItem)) err(`${tag}/${h.id} needItem 不存在`);
      if (h.needClue && !clueIds.has(h.needClue)) err(`${tag}/${h.id} needClue 不存在`);
      if (h.puzzle) checkPuzzle(h.puzzle, `${tag}/${h.id}`);
      (h.questions || []).forEach(q => {
        if (q.clue) noteClue(q.clue, `${tag}/${h.id} 问答`);
        if (q.give) noteClue(q.give, `${tag}/${h.id} 问答`);
        if (q.lie) {
          if (!clueIds.has(q.lie.need)) err(`${tag}/${h.id} 举证所需线索不存在：${q.lie.need}`);
          if (!q.lie.reveal || !clueIds.has(q.lie.reveal)) err(`${tag}/${h.id} 举证揭示线索不存在：${q.lie.reveal}`);
          if (!q.lie.text) err(`${tag}/${h.id} 举证缺少文本`);
        }
      });
    });
    if (sc.person && (sc.questions || []).length) {
      if (whoSet.has(sc.person)) err(`人物「${sc.person}」在两个场景中出现（${whoSet.get(sc.person)} 与 ${tag}），问答键会冲突`);
      whoSet.set(sc.person, tag);
    }
    (sc.questions || []).forEach(q => {
      if (q.clue) noteClue(q.clue, `${tag} 问答`);
      if (q.give) noteClue(q.give, `${tag} 问答`);
      if (q.lie) {
        if (!clueIds.has(q.lie.need)) err(`${tag} 举证所需线索不存在：${q.lie.need}`);
        if (!q.lie.reveal || !clueIds.has(q.lie.reveal)) err(`${tag} 举证揭示线索不存在：${q.lie.reveal}`);
        if (!q.lie.text) err(`${tag} 举证缺少文本`);
      }
    });
  });
  // 房间重叠
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = map[ids[i]], b = map[ids[j]];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 1 && oy > 1) warn(`地图 ${kind}：${ids[i]} 与 ${ids[j]} 房间重叠 ${ox}×${oy}%`);
    }
  }
});

/* ---------- 线索来源 ---------- */
console.log('\n【线索】');
Object.keys(CLUES).forEach(id => {
  if (CLUES[id].g === 'synth' && !DEDUCE.some(d => d.out === id)) warn(`推演线索 ${id} 没有出现在 DEDUCE 中`);
});
Object.keys(ITEMS).forEach(id => {
  if (!itemSources[id]) err(`证物 "${id}" 没有任何来源`);
});
const groupCount = {};
Object.values(CLUES).forEach(c => { groupCount[c.g] = (groupCount[c.g] || 0) + 1; });
console.log('  分组：' + Object.keys(groupCount).map(k => `${k}=${groupCount[k]}`).join(' · '));

/* ---------- 推演 ---------- */
console.log('\n【推演】');
DEDUCE.forEach((d, i) => {
  [d.a, d.b].forEach(x => { if (!clueIds.has(x)) err(`推演第 ${i + 1} 条输入不存在：${x}`); });
  if (!clueIds.has(d.out)) err(`推演第 ${i + 1} 条输出不存在：${d.out}`);
  else noteClue(d.out, `推演第 ${i + 1} 条`);
  if (d.a === d.b) err(`推演第 ${i + 1} 条输入重复`);
  const outs = DEDUCE.map(x => x.out);
  if (new Set(outs).size !== outs.length) err('推演输出有重复');
});
console.log(`  ${DEDUCE.length} 条配方`);

/* ---------- 对话 ---------- */
console.log('\n【对话】');
const topicIds = new Set();
let topicCount = 0;
Object.keys(DIALOGUES).forEach(who => {
  const d = DIALOGUES[who];
  if (!d.img) err(`对话人物 ${who} 缺少立绘`);
  else if (!fs.existsSync(path.join(ROOT, d.img))) err(`对话人物 ${who} 的立绘不存在：${d.img}`);
  if (!Array.isArray(d.topics) || !d.topics.length) { err(`对话人物 ${who} 没有话题`); return; }
  d.topics.forEach(tp => {
    topicCount++;
    if (!tp.id) err(`${who} 有话题缺少 id`);
    else if (topicIds.has(tp.id)) err(`话题 id 重复：${tp.id}`);
    else topicIds.add(tp.id);
    if (!tp.t) err(`话题 ${tp.id} 缺少标题`);
    if (!Array.isArray(tp.lines) || !tp.lines.length) err(`话题 ${tp.id} 没有台词`);
    const need = tp.need || {};
    if (need.chapter != null && (need.chapter < 0 || need.chapter >= CHAPTERS.length)) {
      err(`话题 ${tp.id} 的 need.chapter 越界：${need.chapter}`);
    }
    if (need.clue && !clueIds.has(need.clue)) err(`话题 ${tp.id} 需要不存在的线索：${need.clue}`);
    if (need.item && !itemIds.has(need.item)) err(`话题 ${tp.id} 需要不存在的证物：${need.item}`);
    if (need.trust != null && (need.trust < 0 || need.trust > 8)) err(`话题 ${tp.id} 的 trust 门槛异常`);
    if (tp.clue) noteClue(tp.clue, `对话 ${tp.id}`);
    if (tp.item) {
      if (!itemIds.has(tp.item)) err(`话题 ${tp.id} 给予不存在的证物：${tp.item}`);
      else (itemSources[tp.item] = itemSources[tp.item] || []).push(`对话 ${tp.id}`);
    }
  });
});
console.log(`  ${Object.keys(DIALOGUES).length} 人 · ${topicCount} 个话题`);

/* ---------- 搭档 / 留言 ---------- */
console.log('\n【搭档与留言】');
const msgIds = new Set();
COMPANIONS.forEach(c => {
  if (!DIALOGUES[c.who]) err(`搭档 ${c.who} 不在对话人物里`);
  if (!c.img || !fs.existsSync(path.join(ROOT, c.img))) err(`搭档 ${c.who} 的立绘不存在`);
  if (!c.greet || !c.narrow) err(`搭档 ${c.who} 缺少语气文本`);
  const need = c.need || {};
  if (need.chapter != null && (need.chapter < 0 || need.chapter >= CHAPTERS.length)) err(`搭档 ${c.who} need.chapter 越界`);
  if (need.clue && !clueIds.has(need.clue)) err(`搭档 ${c.who} 需要不存在的线索`);
});
MESSAGES.forEach(m => {
  if (!m.id || msgIds.has(m.id)) err(`留言 id 缺失或重复：${m.id}`);
  else msgIds.add(m.id);
  if (!DIALOGUES[m.who]) err(`留言 ${m.id} 的人物不存在：${m.who}`);
  if (!m.text) err(`留言 ${m.id} 没有正文`);
  const need = m.need || {};
  if (need.chapter != null && (need.chapter < 0 || need.chapter >= CHAPTERS.length)) err(`留言 ${m.id} need.chapter 越界`);
  if (need.clue && !clueIds.has(need.clue)) err(`留言 ${m.id} 需要不存在的线索`);
  if (need.item && !itemIds.has(need.item)) err(`留言 ${m.id} 需要不存在的证物`);
});
console.log(`  ${COMPANIONS.length} 位搭档 · ${MESSAGES.length} 条留言`);

/* ---------- 夜巡七声 ---------- */
console.log('\n【夜巡七声】');
const omenIds = new Set();
const omenFx = ['door', 'mirror', 'page', 'clock', 'bird', 'breath', 'name'];
OMENS.forEach(o => {
  if (!o.id || omenIds.has(o.id)) err(`夜巡 id 缺失或重复：${o.id}`);
  else omenIds.add(o.id);
  if (omenFx.indexOf(o.fx) < 0) err(`夜巡 ${o.id} 的特效名无效：${o.fx}`);
  if (!o.t || !o.d || !o.line) err(`夜巡 ${o.id} 缺少文本`);
});
if (!ACHS.omen1 || !ACHS.omen7) err('夜巡成就未注册');
console.log(`  ${OMENS.length} 种征兆 · ${OMENS.length} 项手记`);

/* ---------- 全案红线 ---------- */
console.log('\n【全案红线】');
const tlIds = new Set();
const tlYears = new Set(TIMELINE_YEARS.map(y => y.y));
TIMELINE.forEach(e => {
  if (!e.id || tlIds.has(e.id)) err(`时间轴 id 缺失或重复：${e.id}`);
  else tlIds.add(e.id);
  if (!tlYears.has(e.y)) err(`时间轴 ${e.id} 的年份不在列里：${e.y}`);
  if (!e.t || !e.d) err(`时间轴 ${e.id} 缺少文本`);
  if (e.need && e.need.clue && !clueIds.has(e.need.clue)) err(`时间轴 ${e.id} 需要不存在的线索`);
});
TIMELINE.forEach(e => {
  (e.links || []).forEach(id => { if (!tlIds.has(id)) err(`时间轴 ${e.id} 连到不存在的卡片 ${id}`); });
});
if (TIMELINE.length !== 13) err(`时间轴应有 13 张卡片，实际 ${TIMELINE.length}`);
if (!ACHS.redline) err('红线成就未注册');
console.log(`  ${TIMELINE.length} 张事件卡 · ${TIMELINE_YEARS.length} 个年份`);

/* ---------- 画册 ---------- */
console.log('\n【画册】');
GALLERY.forEach(g => {
  if (!g.id || !g.src) err('画册条目缺少 id/src');
  if (!fs.existsSync(path.join(ROOT, g.src))) err(`画册图片不存在：${g.src}`);
  if (g.need && g.need.clue && !clueIds.has(g.need.clue)) err(`画册 ${g.id} 解锁线索不存在`);
});
console.log(`  ${GALLERY.length} 幅`);

/* ---------- 线索来源终检（含推演与对话） ---------- */
let missing = 0;
Object.keys(CLUES).forEach(id => {
  if (!sources[id]) { missing++; err(`线索 "${id}"（${CLUES[id].t}）没有任何来源`); }
});
console.log(`  ${Object.keys(CLUES).length} 条线索 · ${Object.keys(ITEMS).length} 件证物 · 无来源 ${missing}`);

/* ---------- 章节点与解锁可达性 ---------- */
console.log('\n【门禁可达性】');
const mapUnlock = { book: Infinity, real: Infinity, old: Infinity };
CHAPTERS.forEach((c, i) => (c.unlock || []).forEach(f => {
  const k = f.replace('map_', '');
  if (mapUnlock[k] !== undefined && i < mapUnlock[k]) mapUnlock[k] = i;
}));
function clueAvailableBy(id, chapterIdx) {
  // 章节谜题来源
  const chs = chaptersOf[id] || [];
  if (chs.some(i => i <= chapterIdx)) return true;
  // 场景来源：遍历所有引用，找到所在地图
  for (const kind of Object.keys(SCENES)) {
    if (mapUnlock[kind] > chapterIdx) continue;
    for (const sid of Object.keys(SCENES[kind])) {
      const sc = SCENES[kind][sid];
      if (sc.needChapter && sc.needChapter > chapterIdx) continue;
      const refs = [];
      (sc.hot || []).forEach(h => {
        if (h.clue === id) refs.push(1);
        if (h.puzzle && (h.puzzle.clue === id || h.puzzle.extraClue === id)) refs.push(1);
        (h.questions || []).forEach(q => { if (q.clue === id || q.give === id || (q.lie && q.lie.reveal === id)) refs.push(1); });
      });
      (sc.questions || []).forEach(q => { if (q.clue === id || q.give === id || (q.lie && q.lie.reveal === id)) refs.push(1); });
      if (refs.length) return true;
    }
  }
  return false;
}
CHAPTERS.forEach((c, i) => {
  (c.requireClues || []).forEach(id => {
    if (!clueAvailableBy(id, i)) err(`第 ${i} 章「${c.title}」要求线索 ${id}，但在该章之前无法获得`);
  });
});
Object.keys(SCENES).forEach(kind => {
  Object.keys(SCENES[kind]).forEach(sid => {
    const sc = SCENES[kind][sid];
    if (sc.needChapter !== undefined) {
      if (sc.needChapter > CHAPTERS.length - 1) err(`${kind}/${sid} needChapter 超出章节数`);
      console.log(`  ${kind}/${sid} 需要读到第 ${sc.needChapter + 1} 章`);
    }
  });
});

/* ---------- 对质审问 ---------- */
console.log('\n【对质审问】');
const evidenceIds = new Set(Object.keys(CLUES).concat(Object.keys(ITEMS)));
INTERROGATIONS.forEach(d => {
  if (!d.id || !d.name || !d.statements || !d.contradictions) err(`对质 ${d.id} 结构不完整`);
  const st = new Set((d.statements || []).map(s => s.id));
  (d.questions || []).forEach(q => {
    (q.reveals || []).forEach(id => { if (!st.has(id)) err(`对质 ${d.id} 问题 ${q.id} 揭示了不存在的陈述 ${id}`); });
  });
  (d.contradictions || []).forEach(c => {
    if (!st.has(c.statement)) err(`对质 ${d.id} 矛盾指向不存在的陈述 ${c.statement}`);
    if (!evidenceIds.has(c.evidence)) err(`对质 ${d.id} 使用了不存在的证据 ${c.evidence}`);
  });
});
console.log(`  ${INTERROGATIONS.length} 场 · ${INTERROGATIONS.reduce((n, d) => n + d.contradictions.length, 0)} 处矛盾`);

/* ---------- 结局/成就 ---------- */
console.log('\n【结局与成就】');
const fake = ids => ({ hasClue: id => ids.indexOf(id) >= 0, hasItem: () => false, flag: () => false });
const combos = [
  ['gu', [], 'e3'], ['self', [], 'e4'],
  ['jc', [], 'e2'],
  ['jc', EVIDENCE, 'e1'],
  ['jc', EVIDENCE.concat(['recording']), 'e5'],
  ['jc', EVIDENCE.concat(['recording', 'ledger84', 'truth84']), 'e6'],
  ['jc', EVIDENCE.concat(['ledger84', 'truth84']), 'e8']
];
combos.forEach(([who, ids, want]) => {
  const got = resolveEnding(who, fake(ids));
  if (got !== want) err(`结局判定：${who} + [${ids.join(',')}] 期望 ${want}，实得 ${got}`);
});
console.log(`  ${Object.keys(ENDINGS).length} 种结局 · ${Object.keys(ACHS).length} 项成就 · ${SUSPECTS.length} 名嫌疑人`);
console.log(`  谜题 ${puzzleIds.size} 个 · 热点 ${hotIds.size} 个`);

console.log('\n' + (errors ? `✗ 校验失败：${errors} 个错误，${warns} 个警告` : `✓ 全部通过（${warns} 个警告）`));
process.exit(errors ? 1 : 0);
