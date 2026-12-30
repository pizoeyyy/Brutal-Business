// A slow generated tune, waves and soft coins. No audio files.
(function (root) {
  let ac, out, on = false, timer, last = 0;
  const NOTES = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3], CH = [[0, 2, 4], [1, 3, 5], [0, 3, 5], [2, 4, 6]];
  function note(f, t, len, vol, type) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05); }
  function bar(i) { const t = ac.currentTime + .05, c = CH[i % 4]; note(NOTES[c[0]] / 2, t, 3.6, .11, 'triangle'); for (let k = 0; k < 8; k++) if (Math.random() < .62) { const f = NOTES[c[Math.floor(Math.random() * 3)] + (Math.random() < .3 ? 1 : 0)] * (Math.random() < .3 ? 2 : 1); note(f, t + k * .42, 1.5, .06); note(f * 4, t + k * .42, .18, .012); } }
  function waves() { const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * .985 + (Math.random() * 2 - 1) * .015; d[i] = v * 3; } const s = ac.createBufferSource(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = .05; l.frequency.value = .09; lg.gain.value = .035; l.connect(lg); lg.connect(g.gain); s.connect(g); g.connect(out); s.start(); l.start(); }
  root.Sound = {
    get on() { return on; },
    set(v) { try { if (v && !ac) { ac = new (root.AudioContext || root.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination); waves(); } on = v; if (ac) { v ? ac.resume() : ac.suspend(); } clearInterval(timer); if (v) { let i = 0; bar(i++); timer = setInterval(() => { if (!document.hidden) bar(i++); }, 3360); } } catch (e) { on = false; } },
    coin() { if (!on || !ac || ac.currentTime - last < .16) return; last = ac.currentTime; note(1318 + Math.random() * 180, last, .12, .018); },
    hi(n) { if (on && ac) note([523, 587, 659, 784, 880, 1047, 1175, 1319][Math.min(7, Math.max(0, n - 1))], ac.currentTime, .3, .05, 'triangle'); }, // each hello a little higher
    oops() { if (on && ac) note(196, ac.currentTime, .3, .05, 'triangle'); },
    fanfare() { if (on && ac) { const t = ac.currentTime; [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, t + i * .11, i > 5 ? 1.6 : .4, .07, 'triangle')); [262, 330, 392].forEach(f => note(f, t + .66, 1.8, .06, 'triangle')); } },
    ding() { if (on && ac) { note(784, ac.currentTime, .5, .05); note(1047, ac.currentTime + .1, .7, .05); } },
  };
})(this);
