/* ============================================================
   回放引擎 · REPLAY
   场景列表 / 时长 / 字幕时间轴 / 镜头插值
   ============================================================ */
'use strict';

(function () {
  function scenes() {
    return typeof REPLAY_SCENES !== 'undefined' ? REPLAY_SCENES : [];
  }
  function scene(id) {
    return scenes().filter(function (s) { return s.id === id; })[0] || null;
  }
  function duration(s) {
    if (!s) return 0;
    return s.lines.reduce(function (m, l) { return Math.max(m, (l.at || 0) + (l.dur || 0)); }, 0);
  }
  function lineAt(s, t) {
    if (!s) return null;
    for (let i = 0; i < s.lines.length; i++) {
      const l = s.lines[i];
      if (t >= l.at && t < l.at + l.dur) return l;
    }
    return null;
  }
  function cameraAt(s, t) {
    if (!s || !s.camera || !s.camera.length) return { x: .5, y: .5, z: 1.1 };
    const cs = s.camera;
    if (t <= cs[0].at) return cs[0];
    for (let i = 0; i < cs.length - 1; i++) {
      const a = cs[i], b = cs[i + 1];
      if (t >= a.at && t <= b.at) {
        const k = (t - a.at) / Math.max(.001, b.at - a.at);
        return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
      }
    }
    return cs[cs.length - 1];
  }
  function available() {
    return !!(MG.meta && MG.meta.ends && Object.keys(MG.meta.ends).length);
  }
  function next(i) { return Math.min(scenes().length - 1, i + 1); }
  function prev(i) { return Math.max(0, i - 1); }

  window.REPLAY = {
    scenes: scenes, scene: scene, duration: duration,
    lineAt: lineAt, cameraAt: cameraAt, available: available,
    next: next, prev: prev
  };
})();
