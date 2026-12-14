/* ============================================================
   程序化音频 v2 · AUDIO
   分层合成：drone / strings / rain / heart / piano
   动态混音、混响、紧张度、可视化。全部 Web Audio 实时生成。
   ============================================================ */
'use strict';

(function () {
  const KEY = 'mq3_audio_mix';
  const DEFAULT_MIX = { master: .72, drone: .55, strings: .5, rain: .5, heart: .5, piano: .45 };
  const THEMES = {
    book: { drone: .55, strings: .38, rain: .35, heart: .18, piano: .4, cutoff: 420 },
    real: { drone: .35, strings: .22, rain: .62, heart: .12, piano: .2, cutoff: 900 },
    old: { drone: .45, strings: .55, rain: .3, heart: .15, piano: .55, cutoff: 650 },
    nightmare: { drone: .7, strings: .2, rain: .25, heart: .7, piano: .1, cutoff: 280 }
  };

  let ctx = null, master = null, comp = null, analyser = null, reverb = null, reverbSend = null;
  let drone = null, strings = null, rain = null, heart = null;
  let theme = 'book', tension = .2, enabled = true, running = false;
  let timers = [];
  let mix = Object.assign({}, DEFAULT_MIX);

  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') mix = Object.assign(mix, saved);
  } catch (e) { }

  function saveMix() { try { localStorage.setItem(KEY, JSON.stringify(mix)); } catch (e) { } }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function ensure() {
    if (!enabled) return false;
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = mix.master;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 20; comp.ratio.value = 4;
    analyser = ctx.createAnalyser(); analyser.fftSize = 128; analyser.smoothingTimeConstant = .82;
    master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);

    // 程序化混响
    reverb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.6);
    const imp = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = imp.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    reverb.buffer = imp;
    reverbSend = ctx.createGain(); reverbSend.gain.value = .22;
    reverbSend.connect(reverb); reverb.connect(master);

    buildDrone(); buildStrings(); buildRain(); buildHeart();
    return true;
  }

  function makeNoise(sec) {
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function buildDrone() {
    const g = ctx.createGain(); g.gain.value = 0;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = .7;
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.type = 'sine'; o2.type = 'triangle';
    o1.frequency.value = 55; o2.frequency.value = 82.5;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(master); g.connect(reverbSend);
    o1.start(); o2.start();
    drone = { gain: g, filter: f, o1: o1, o2: o2 };
  }

  function buildStrings() {
    const g = ctx.createGain(); g.gain.value = 0;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 780; f.Q.value = .6;
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = .07; lg.gain.value = 180;
    lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    const freqs = [110, 164.81, 220];
    freqs.forEach(function (hz, i) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = hz + i * .4;
      o.connect(f); o.start();
    });
    f.connect(g); g.connect(master); g.connect(reverbSend);
    strings = { gain: g, filter: f, lfo: lfo };
  }

  function buildRain() {
    const src = ctx.createBufferSource(); src.buffer = makeNoise(4); src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = .35;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(master);
    src.start();
    rain = { gain: g, src: src, hp: hp, bp: bp };
  }

  function buildHeart() {
    const g = ctx.createGain(); g.gain.value = 0;
    g.connect(master);
    heart = { gain: g };
    heartbeat();
  }

  function heartbeat() {
    if (!ctx || !heart) return;
    const t = ctx.currentTime;
    const level = clamp((THEMES[theme] ? THEMES[theme].heart : .2) + tension * .5, 0, .9);
    [0, .16].forEach(function (off, i) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(i ? 38 : 46, t + off);
      g.gain.setValueAtTime(0, t + off);
      g.gain.linearRampToValueAtTime(level * (i ? .5 : 1), t + off + .015);
      g.gain.exponentialRampToValueAtTime(.001, t + off + .22);
      o.connect(g); g.connect(heart.gain);
      o.start(t + off); o.stop(t + off + .24);
    });
    timers.push(setTimeout(heartbeat, 1150 + Math.random() * 300));
  }

  function pianoNote() {
    if (!ctx || !reverbSend) return;
    const t = ctx.currentTime;
    const scale = [220, 246.94, 293.66, 329.63, 392, 440];
    const f = scale[Math.floor(Math.random() * scale.length)] * (Math.random() < .3 ? 2 : 1);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.06 * (mix.piano + .2), t + .015);
    g.gain.exponentialRampToValueAtTime(.0008, t + 2.2);
    o.connect(g); g.connect(reverbSend); g.connect(master);
    o.start(t); o.stop(t + 2.3);
    timers.push(setTimeout(pianoNote, 4200 + Math.random() * 6000));
  }

  function ramp(param, value, sec) {
    if (!param || !ctx) return;
    try {
      param.cancelScheduledValues(ctx.currentTime);
      param.setTargetAtTime(value, ctx.currentTime, sec || .6);
    } catch (e) { param.value = value; }
  }

  function apply() {
    if (!ctx) return;
    const th = THEMES[theme] || THEMES.book;
    ramp(master.gain, mix.master, .3);
    if (drone) {
      ramp(drone.gain.gain, th.drone * mix.drone * .5, .8);
      ramp(drone.filter.frequency, th.cutoff + tension * 500, .8);
    }
    if (strings) ramp(strings.gain.gain, th.strings * mix.strings * .35, 1.1);
    if (rain) ramp(rain.gain.gain, th.rain * mix.rain * .22, .8);
    if (heart) ramp(heart.gain.gain, .8 + tension * .2, .4);
  }

  function start() {
    if (!ensure()) return false;
    if (ctx.state === 'suspended') ctx.resume();
    if (!running) {
      running = true;
      apply();
      if (theme === 'nightmare' || Math.random() < .6) pianoNote();
    }
    return true;
  }

  function stop() {
    running = false;
    if (ctx && ctx.state === 'running') ctx.suspend();
  }

  function setEnabled(v) { enabled = !!v; if (!enabled) stop(); }
  function setTheme(t) {
    theme = THEMES[t] ? t : 'book';
    if (running) apply();
  }
  function setTension(v) { tension = clamp(+v || 0, 0, 1); if (running) apply(); }
  function setMix(patch) {
    if (patch) Object.keys(patch).forEach(function (k) { if (k in mix) mix[k] = clamp(+patch[k], 0, 1); });
    saveMix(); if (running) apply();
  }
  function getMix() { return Object.assign({}, mix); }
  function duck(on) {
    if (!ctx) return;
    ramp(master.gain, on ? mix.master * .45 : mix.master, .25);
  }

  function visualize(canvas) {
    if (!canvas) return;
    const g = canvas.getContext && canvas.getContext('2d');
    if (!g || !analyser) return;
    const w = canvas.width, h = canvas.height;
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#080604'; g.fillRect(0, 0, w, h);
    const n = Math.min(48, data.length);
    for (let i = 0; i < n; i++) {
      const v = data[i] / 255;
      const bh = v * h * .9;
      g.fillStyle = 'rgba(' + (160 + v * 70) + ',' + (120 + v * 60) + ',70,' + (.35 + v * .6) + ')';
      const bw = w / n;
      g.fillRect(i * bw + 1, h - bh, bw - 2, bh);
    }
  }

  window.AUDIO = {
    start: start, stop: stop, setEnabled: setEnabled,
    setTheme: setTheme, setTension: setTension,
    setMix: setMix, getMix: getMix, duck: duck,
    visualize: visualize,
    get running() { return running; },
    get ready() { return !!ctx; },
    themes: THEMES
  };

  // 首次交互后启动
  if (typeof document !== 'undefined') {
    const boot = function () { start(); document.removeEventListener('pointerdown', boot); document.removeEventListener('keydown', boot); };
    document.addEventListener('pointerdown', boot);
    document.addEventListener('keydown', boot);
  }
})();
