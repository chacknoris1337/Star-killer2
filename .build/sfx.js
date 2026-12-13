/* ============ ЗВУК ============ */
var Sfx = (function () {
  var ctx = null, master = null, muted = !!lsGet('sk_mute', false);
  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.4;
      master.connect(ctx.destination);
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }
  function tone(o) {
    if (muted || !ctx) return;
    var t0 = ctx.currentTime + (o.delay || 0);
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t0 + o.dur);
    g.gain.setValueAtTime((o.vol || 0.5), t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + o.dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + o.dur + 0.03);
  }
  function noise(o) {
    if (muted || !ctx) return;
    var t0 = ctx.currentTime + (o.delay || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * o.dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.f || 1200;
    var g = ctx.createGain();
    g.gain.setValueAtTime(o.vol || 0.4, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + o.dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }
  return {
    ensure: ensure,
    get muted() { return muted; },
    toggle: function () { muted = !muted; lsSet('sk_mute', muted); return muted; },
    click: function () { tone({ f: 700, f2: 500, dur: 0.05, vol: 0.3, type: 'triangle' }); },
    back: function () { tone({ f: 400, f2: 300, dur: 0.07, vol: 0.25, type: 'triangle' }); },
    nav: function () { tone({ f: 540, f2: 620, dur: 0.06, vol: 0.22, type: 'triangle' }); },
    tab: function () { tone({ f: 480, dur: 0.05, vol: 0.2, type: 'sine' }); tone({ f: 720, dur: 0.06, vol: 0.18, type: 'sine', delay: 0.05 }); },
    buy: function () { tone({ f: 523, dur: 0.07, vol: 0.3, type: 'triangle' }); tone({ f: 659, dur: 0.07, vol: 0.3, type: 'triangle', delay: 0.07 }); tone({ f: 880, dur: 0.12, vol: 0.3, type: 'triangle', delay: 0.14 }); },
    deny: function () { tone({ f: 180, f2: 120, dur: 0.16, vol: 0.3, type: 'sawtooth' }); },
    reward: function () { [660, 880, 1046].forEach(function (f, i) { tone({ f: f, dur: 0.1, vol: 0.3, type: 'triangle', delay: i * 0.09 }); }); },
    boxShake: function () { noise({ dur: 0.12, vol: 0.25, f: 500 }); },
    boxOpen: function () { noise({ dur: 0.35, vol: 0.5, f: 1400 }); [523, 659, 784, 1046].forEach(function (f, i) { tone({ f: f, dur: 0.12, vol: 0.32, type: 'triangle', delay: 0.08 + i * 0.08 }); }); },
    reveal: function (big) { tone({ f: big ? 880 : 660, dur: 0.14, vol: 0.35, type: 'triangle' }); if (big) tone({ f: 1318, dur: 0.2, vol: 0.3, type: 'triangle', delay: 0.12 }); },
    lvlUp: function () { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone({ f: f, dur: 0.09, vol: 0.3, type: 'triangle', delay: i * 0.07 }); }); },
    shoot: function (id, v) {
      v = v == null ? 1 : v; if (v < 0.05) return;
      if (id === 'shella') { noise({ dur: 0.1, vol: 0.5 * v, f: 1900 }); tone({ f: 150, f2: 80, dur: 0.09, vol: 0.35 * v }); }
      else if (id === 'vihr') { tone({ f: 620, f2: 190, dur: 0.06, vol: 0.22 * v }); }
      else if (id === 'lob' || id === 'bombox' || id === 'grom' || id === 'niks') { tone({ f: 300, f2: 150, dur: 0.12, vol: 0.28 * v, type: 'triangle' }); }
      else if (id === 'melee') { tone({ f: 900, f2: 200, dur: 0.08, vol: 0.3 * v, type: 'sawtooth' }); noise({ dur: 0.05, vol: 0.2 * v, f: 3000 }); }
      else if (id === 'chain' || id === 'tesla') { tone({ f: 1400, f2: 300, dur: 0.12, vol: 0.3 * v, type: 'square' }); noise({ dur: 0.08, vol: 0.2 * v, f: 4000 }); }
      else if (id === 'stream') { noise({ dur: 0.12, vol: 0.3 * v, f: 900 }); }
      else if (id === 'boomerang' || id === 'hopper') { tone({ f: 800, f2: 400, dur: 0.14, vol: 0.22 * v, type: 'sine' }); }
      else if (id === 'ghost' || id === 'prizrak') { tone({ f: 400, f2: 700, dur: 0.16, vol: 0.22 * v, type: 'sine' }); }
      else if (id === 'homing' || id === 'maya') { tone({ f: 1100, f2: 1600, dur: 0.08, vol: 0.18 * v, type: 'triangle' }); }
      else { tone({ f: 950, f2: 260, dur: 0.12, vol: 0.3 * v, type: 'sawtooth' }); }
    },
    hit: function (v) { v = v == null ? 1 : v; if (v < 0.05) return; noise({ dur: 0.05, vol: 0.3 * v, f: 2600 }); tone({ f: 210, dur: 0.05, vol: 0.22 * v, type: 'triangle' }); },
    hurt: function () { tone({ f: 150, f2: 70, dur: 0.14, vol: 0.5 }); },
    heal: function (v) { v = v == null ? 1 : v; tone({ f: 700, f2: 1050, dur: 0.16, vol: 0.25 * v, type: 'sine' }); },
    death: function (v) { v = v == null ? 1 : v; if (v < 0.05) return; tone({ f: 320, f2: 55, dur: 0.5, vol: 0.45 * v, type: 'sawtooth' }); noise({ dur: 0.3, vol: 0.35 * v, f: 700 }); },
    boxHit: function (v) { v = v == null ? 1 : v; if (v < 0.05) return; tone({ f: 130, dur: 0.06, vol: 0.3 * v, type: 'triangle' }); },
    boxBreak: function (v) { v = v == null ? 1 : v; if (v < 0.05) return; noise({ dur: 0.25, vol: 0.55 * v, f: 900 }); tone({ f: 95, f2: 45, dur: 0.2, vol: 0.4 * v }); },
    cube: function (v) { v = v == null ? 1 : v; if (v < 0.05) return; tone({ f: 523, dur: 0.07, vol: 0.25 * v, type: 'triangle' }); tone({ f: 660, dur: 0.07, vol: 0.25 * v, type: 'triangle', delay: 0.07 }); tone({ f: 880, dur: 0.1, vol: 0.25 * v, type: 'triangle', delay: 0.14 }); },
    gem: function (v) { v = v == null ? 1 : v; if (v < 0.05) return; tone({ f: 1200, f2: 1800, dur: 0.1, vol: 0.22 * v, type: 'sine' }); },
    goal: function () { tone({ f: 392, dur: 0.15, vol: 0.4, type: 'triangle' }); tone({ f: 523, dur: 0.15, vol: 0.4, type: 'triangle', delay: 0.15 }); tone({ f: 659, dur: 0.3, vol: 0.4, type: 'triangle', delay: 0.3 }); noise({ dur: 0.4, vol: 0.3, f: 1200, delay: 0.3 }); },
    superReady: function () { tone({ f: 660, dur: 0.09, vol: 0.3, type: 'triangle' }); tone({ f: 990, dur: 0.12, vol: 0.3, type: 'triangle', delay: 0.09 }); },
    superFire: function (v) { v = v == null ? 1 : v; noise({ dur: 0.3, vol: 0.55 * v, f: 650 }); tone({ f: 70, dur: 0.28, vol: 0.4 * v, type: 'sawtooth' }); },
    rail: function (v) { v = v == null ? 1 : v; tone({ f: 1600, f2: 120, dur: 0.25, vol: 0.4 * v, type: 'sawtooth' }); },
    gasWarn: function () { tone({ f: 220, dur: 0.16, vol: 0.35, type: 'triangle' }); tone({ f: 220, dur: 0.16, vol: 0.35, type: 'triangle', delay: 0.24 }); tone({ f: 165, dur: 0.22, vol: 0.35, type: 'triangle', delay: 0.48 }); },
    count: function () { tone({ f: 440, dur: 0.09, vol: 0.35, type: 'triangle' }); },
    go: function () { tone({ f: 660, dur: 0.09, vol: 0.4, type: 'triangle' }); tone({ f: 880, dur: 0.2, vol: 0.4, type: 'triangle', delay: 0.09 }); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone({ f: f, dur: 0.13, vol: 0.35, type: 'triangle', delay: i * 0.13 }); tone({ f: f / 2, dur: 0.13, vol: 0.2, type: 'square', delay: i * 0.13 }); }); },
    lose: function () { [300, 220, 150, 90].forEach(function (f, i) { tone({ f: f, dur: 0.22, vol: 0.35, type: 'sawtooth', delay: i * 0.2 }); }); },
    pause: function () { tone({ f: 400, f2: 300, dur: 0.1, vol: 0.3, type: 'triangle' }); }
  };
})();
