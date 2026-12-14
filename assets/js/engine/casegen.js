/* ============================================================
   程序化读书会案件 · CASEGEN
   6 嫌疑人 / 6 房间 / 6 时间；生成 → 约束过滤 → 唯一凶手。
   ============================================================ */
'use strict';

(function () {
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function perms(n) {
    const out = [], used = [], cur = [];
    (function rec() {
      if (cur.length === n) { out.push(cur.slice()); return; }
      for (let i = 0; i < n; i++) {
        if (used[i]) continue;
        used[i] = 1; cur.push(i); rec(); cur.pop(); used[i] = 0;
      }
    })();
    return out;
  }

  const N = 6;
  const ROOM_PERMS = perms(N);
  const TIME_PERMS = perms(N);
  const TOTAL = ROOM_PERMS.length * TIME_PERMS.length;

  function decode(k) { return { ri: Math.floor(k / TIME_PERMS.length), ti: k % TIME_PERMS.length }; }

  function clueOk(clue, ri, ti) {
    const rooms = ROOM_PERMS[ri], times = TIME_PERMS[ti];
    if (clue.type === 'room') return rooms[clue.s] === clue.r;
    if (clue.type === 'time') return times[clue.s] === clue.t;
    if (clue.type === 'notRoom') return rooms[clue.s] !== clue.r;
    if (clue.type === 'notTime') return times[clue.s] !== clue.t;
    if (clue.type === 'before') return times[clue.a] < times[clue.b];
    if (clue.type === 'fingerprint') return rooms[clue.s] === clue.r;
    if (clue.type === 'roomTime') {
      const s = rooms.indexOf(clue.r);
      return s >= 0 && times[s] === clue.t;
    }
    return true;
  }

  function culpritSet(cand, crimeRoom, crimeTime) {
    const set = {};
    cand.forEach(function (k) {
      const d = decode(k), rooms = ROOM_PERMS[d.ri], times = TIME_PERMS[d.ti];
      const s = rooms.indexOf(crimeRoom);
      if (s >= 0 && times[s] === crimeTime) set[s] = 1;
    });
    return Object.keys(set).map(Number);
  }

  function solve(caseDef, clues) {
    let cand = [];
    for (let k = 0; k < TOTAL; k++) cand.push(k);
    (clues || caseDef.clues || []).forEach(function (c) {
      cand = cand.filter(function (k) { const d = decode(k); return clueOk(c, d.ri, d.ti); });
    });
    const culprits = culpritSet(cand, caseDef.crimeRoom, caseDef.crimeTime);
    return { culprits: culprits, count: cand.length, unique: culprits.length === 1 };
  }

  function buildClues(c) {
    const s = c.suspects, rooms = CASE_DATA.rooms, times = CASE_DATA.times;
    const out = [];
    const culprit = c.culprit;
    // 凶器指纹：指向凶手曾在案发房间
    out.push({
      type: 'fingerprint', s: culprit, r: c.crimeRoom,
      text: '凶器「' + c.weapon + '」上有一枚指纹，属于' + s[culprit].n + '。'
    });
    // 直接房间：随机一个非凶手
    const other = (culprit + 1) % N;
    out.push({
      type: 'room', s: other, r: s[other].room,
      text: s[other].n + '承认，案发时自己在' + rooms[s[other].room].n + '。'
    });
    // 直接时间：另一个非凶手
    const other2 = (culprit + 2) % N;
    out.push({
      type: 'time', s: other2, t: s[other2].time,
      text: '长廊的钟响时，' + s[other2].n + '正在' + rooms[s[other2].room].n + '，时间是' + times[s[other2].time] + '。'
    });
    // 排除房间：凶手不在一个随机房间
    const notR = (s[culprit].room + 3) % N;
    out.push({
      type: 'notRoom', s: culprit, r: notR,
      text: '有人看见' + s[culprit].n + '从' + rooms[notR].n + '方向离开——他不在那里。'
    });
    // 时间先后
    const a = (culprit + 3) % N, b = (culprit + 4) % N;
    const early = s[a].time < s[b].time ? a : b;
    const late = early === a ? b : a;
    out.push({
      type: 'before', a: early, b: late,
      text: s[early].n + '比' + s[late].n + '早到。'
    });
    // 房间—时间交叉
    out.push({
      type: 'roomTime', r: c.crimeRoom, t: c.crimeTime,
      text: '在' + rooms[c.crimeRoom].n + '的人，时间是' + times[c.crimeTime] + '。'
    });
    return out;
  }

  function generate(seed) {
    const rng = mulberry32(seed || 1);
    const victim = CASE_DATA.victims[Math.floor(rng() * CASE_DATA.victims.length)];
    const picked = shuffle(CASE_DATA.suspects, rng).slice(0, N);
    const roomsPerm = ROOM_PERMS[Math.floor(rng() * ROOM_PERMS.length)];
    const timesPerm = TIME_PERMS[Math.floor(rng() * TIME_PERMS.length)];
    const crimeRoom = Math.floor(rng() * N);
    const crimeTime = Math.floor(rng() * N);
    const culprit = roomsPerm.indexOf(crimeRoom);

    const suspects = picked.map(function (p, i) {
      return {
        n: p.n, role: p.role, img: p.img,
        room: roomsPerm[i], time: timesPerm[i],
        claimRoom: roomsPerm[i], claimTime: timesPerm[i]
      };
    });
    // 凶手说谎：自称在另一个房间、另一个时间
    let falseRoom = (crimeRoom + 2) % N;
    let falseTime = (crimeTime + 2) % N;
    if (falseRoom === crimeRoom) falseRoom = (falseRoom + 1) % N;
    if (falseTime === crimeTime) falseTime = (falseTime + 1) % N;
    suspects[culprit].claimRoom = falseRoom;
    suspects[culprit].claimTime = falseTime;

    const c = {
      seed: seed, id: 'c' + seed,
      victim: victim,
      suspects: suspects,
      culprit: culprit,
      crimeRoom: crimeRoom,
      crimeTime: crimeTime,
      weapon: CASE_DATA.weapons[Math.floor(rng() * CASE_DATA.weapons.length)],
      motive: CASE_DATA.motives[Math.floor(rng() * CASE_DATA.motives.length)],
      rooms: CASE_DATA.rooms,
      times: CASE_DATA.times
    };

    let clues = buildClues(c);
    let sol = solve(c, clues);
    let i = 0;
    while (!sol.unique && i < clues.length) {
      sol = solve(c, clues.slice(0, i + 1));
      i++;
    }
    // 保证唯一：补一条直接锁定房间+时间
    if (!sol.unique) {
      clues = clues.concat([{ type: 'room', s: culprit, r: crimeRoom, text: '决定性证据：' + suspects[culprit].n + '在' + c.rooms[crimeRoom].n + '。' }]);
      sol = solve(c, clues);
    }
    c.clues = clues;
    c.solution = sol;
    return c;
  }

  function dailySeed(d) {
    const x = d || new Date();
    return x.getFullYear() * 10000 + (x.getMonth() + 1) * 100 + x.getDate();
  }

  window.CASEGEN = {
    generate: generate, solve: solve, dailySeed: dailySeed,
    data: CASE_DATA, permutations: ROOM_PERMS.length
  };
})();
