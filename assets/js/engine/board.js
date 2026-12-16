/* ============================================================
   夜巡棋 · BOARD
   20 个地点，掷骰前进，集齐七声
   ============================================================ */
'use strict';

(function () {
  const KINDS = ['start', 'clue', 'sound', 'omen', 'rest', 'clue', 'sound', 'rest', 'sound', 'omen',
    'rest', 'sound', 'clue', 'omen', 'sound', 'rest', 'clue', 'sound', 'omen', 'sound'];
  function locations() { return (typeof TOWN_LOCATIONS !== 'undefined') ? TOWN_LOCATIONS : []; }
  function tile(i) {
    const list = locations();
    return { index: i, loc: list[i] || { n: '第' + (i + 1) + '格' }, kind: KINDS[i] || 'rest' };
  }
  function create(seed) {
    return { pos: 0, dice: 0, steps: 0, sounds: [], clues: [], omen: 0, done: false, last: '从青梧出版社出发。', seed: seed || 1 };
  }
  function roll(state, forced) {
    if (!state || state.done) return null;
    let s = state.seed || 1;
    s = (s * 9301 + 49297) % 233280;
    const r = s / 233280;
    const dice = forced || (1 + Math.floor(r * 6));
    state.seed = s;
    state.dice = dice;
    state.pos = (state.pos + dice) % 20;
    state.steps++;
    const t = tile(state.pos);
    const ev = { kind: t.kind, loc: t.loc, dice: dice, pos: state.pos, moved: dice, sound: 0, clue: '', omen: 0 };
    if (t.kind === 'sound') {
      if (state.sounds.indexOf(state.pos) < 0) { state.sounds.push(state.pos); ev.sound = state.sounds.length; }
      ev.text = t.loc.n + '：听见第 ' + state.sounds.length + ' 声。';
    } else if (t.kind === 'clue') {
      if (typeof CLUES !== 'undefined') {
        const ids = Object.keys(CLUES);
        const id = ids[Math.floor(r * ids.length) % ids.length];
        if (state.clues.indexOf(id) < 0) state.clues.push(id);
        ev.clue = id;
        ev.text = t.loc.n + '：发现一条线索。';
      }
    } else if (t.kind === 'omen') {
      const back = r < .5;
      state.omen++;
      state.pos = (state.pos + (back ? -2 : 2) + 20) % 20;
      ev.omen = back ? -2 : 2;
      ev.text = t.loc.n + '：不祥的征兆，' + (back ? '后退两格。' : '前进两格。');
    } else if (t.kind === 'start') {
      ev.text = '回到青梧出版社。';
    } else {
      ev.text = t.loc.n + '：歇脚，窗外有雨。';
    }
    state.last = ev.text;
    ev.found = state.sounds.length;
    state.done = state.sounds.length >= 7;
    if (state.done) ev.text = '七声已齐。';
    return ev;
  }
  function reset(state) {
    return create((state && state.seed) || 1);
  }
  function score(state) {
    if (!state) return 0;
    return state.sounds.length * 120 - state.steps * 3 - state.omen * 15;
  }
  window.BOARD = { KINDS: KINDS, tile: tile, create: create, roll: roll, reset: reset, score: score, locations: locations };
})();
