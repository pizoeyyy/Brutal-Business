// A slow generated tune, and recorded sounds from the folder "sounds". If a file does not load, a soft generated tone takes its place.
// A phone lets a page make sound only after a tap, and takes the sound away when you leave the app. So every tap calls wake(), which brings it back.
(function (root) {
  const KEPT = 'brutal-sound'; let ac, out, on = true, timer, last = 0, place = '', amb = null, tries = 0, seen = -1, stuck = false, i = 0, woke = -9e9, barAt = -9e9; const wait = new Set();
  try { on = localStorage.getItem(KEPT) !== 'off'; } catch (e) { /* no storage: sound is on */ }
  const FILES = { coin: .3, cash: .7, pay: .7, tap: .5, door: .5, build: .5, done: .7, oops: .4, paper: .6, phone: .45, stamp: .7, warn: .55, crowd: .55, street: .3, night: .3, rain: .3 }, buf = {};
  const NOTES = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3], CH = [[0, 2, 4], [1, 3, 5], [0, 3, 5], [2, 4, 6]];
  function note(f, t, len, vol, type) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05); }
  function bar(i) { const t = ac.currentTime + .05, c = CH[i % 4]; note(NOTES[c[0]] / 2, t, 3.6, .07, 'triangle'); for (let k = 0; k < 8; k++) if (Math.random() < .5) { const f = NOTES[c[Math.floor(Math.random() * 3)] + (Math.random() < .3 ? 1 : 0)] * (Math.random() < .3 ? 2 : 1); note(f, t + k * .42, 1.5, .035); } }
  function load() { // after the first tap. What does not arrive is asked for again, a few times
    if (location.protocol === 'file:') return; tries++; const at = ac; for (const k in FILES) { if (buf[k] || wait.has(k)) continue; wait.add(k); fetch(`sounds/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => at.decodeAudioData(b)).then(b => { buf[k] = b; if (k === place) { place = ''; scene(k); } }).catch(() => {}).then(() => wait.delete(k)); }
    if (tries < 6) setTimeout(() => { if (Object.keys(buf).length < Object.keys(FILES).length) load(); }, 15000);
  }
  function play(k, rate) { // true if there was a recording
    if (!ok() || !buf[k]) return false; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[k]; s.playbackRate.value = rate || 1; g.gain.value = FILES[k]; s.connect(g); g.connect(out); s.start(); return true;
  }
  function scene(k) { // what you hear around you: the street, the rain, the evening. One fades into the other
    if (k === place || !ac) return; place = k; const t = ac.currentTime; if (amb) { const a = amb; a.g.gain.cancelScheduledValues(t); a.g.gain.setValueAtTime(a.g.gain.value, t); a.g.gain.linearRampToValueAtTime(0, t + 2); a.s.stop(t + 2.1); amb = null; }
    if (!buf[k]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[k]; s.loop = true; s.loopStart = .06; s.loopEnd = s.buffer.duration - .06; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(FILES[k], t + 2.5); s.connect(g); g.connect(out); s.start(); amb = { s, g };
  }
  const ok = () => on && ac && (ac.state === 'running' || performance.now() - woke < 800); // just woken: it starts in a moment
  function start() { ac = new (root.AudioContext || root.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination); last = 0; seen = -1; stuck = false; amb = null; const k = place; place = ''; if (k) scene(k); tries = 0; load(); }
  function beat() { // the next bar. Some phones say the sound runs while its clock stands still: then the next tap starts it afresh
    if (!ok() || document.hidden) { seen = -1; return; } stuck = ac.currentTime === seen; seen = ac.currentTime; if (!stuck) { barAt = performance.now(); bar(i++); }
  }
  function wake() { // at a tap, and when you come back. Does nothing while the sound runs
    if (!on || document.hidden) return; try {
      if (ac && (stuck || ac.state === 'closed')) { try { ac.close().catch(() => {}); } catch (e) { /* it is gone already */ } ac = null; }
      if (!ac) start(); if (ac.state === 'running' && timer) return; const t = ac; seen = -1; woke = performance.now(); clearInterval(timer); timer = setInterval(beat, 3360);
      Promise.resolve(ac.resume()).then(() => { if (ac === t && performance.now() - barAt > 3000) beat(); }).catch(() => {});
    } catch (e) { ac = null; }
  }
  function rest() { clearInterval(timer); timer = 0; woke = -9e9; if (ac && ac.state !== 'closed') ac.suspend().catch(() => {}); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) rest(); else if (ac) wake(); }); // no sound from a game you are not looking at
  root.Sound = {
    get on() { return on; }, get loaded() { return Object.keys(buf).length; }, scene,
    wake, set(v) { on = !!v; try { localStorage.setItem(KEPT, on ? 'on' : 'off'); } catch (e) { /* not kept then */ } if (on) wake(); else rest(); },
    coin() { if (!ok() || ac.currentTime - last < .16) return; last = ac.currentTime; if (!play('coin', .95 + Math.random() * .2)) note(1318 + Math.random() * 180, last, .12, .018); },
    hi(n) { if (ok()) note([523, 587, 659, 784, 880, 1047, 1175, 1319][Math.min(7, Math.max(0, n - 1))], ac.currentTime, .3, .05, 'triangle'); }, // each hello a little higher
    oops() { if (ok() && !play('oops')) note(196, ac.currentTime, .3, .05, 'triangle'); },
    fanfare() { if (ok() && !play('done')) { const t = ac.currentTime; [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, t + i * .11, i > 5 ? 1.6 : .4, .07, 'triangle')); } },
    ding() { if (ok() && !play('tap')) note(784, ac.currentTime, .5, .05); },
    say(k) { if (ok() && !play(k)) note(k === 'warn' || k === 'pay' ? 392 : 784, ac.currentTime, .4, .04); }, // any of the recordings by name
  };
})(this);
