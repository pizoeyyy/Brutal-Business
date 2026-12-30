// Two people meet: a short scene, drawn on a small canvas above the talk.
(function (root) {
  const W = 420, H = 150, FLOOR = 128, { person, circ, ell, poly, line } = root.View.pen, calm = matchMedia('(prefers-reduced-motion:reduce)');
  const ME = { shirt: '#e8343f', skin: '#d99a6c', hair: '#4a2333', cap: '#ffd23f' };
  const rect = (g, x, y, w, h, c, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r || 0); g.fill(); };
  const awning = (g, x, y, w, a, b) => { for (let i = 0; i < 6; i++) poly(g, [[x + i * w / 6, y], [x + (i + 1) * w / 6, y], [x + (i + 1) * w / 6, y + 17], [x + i * w / 6, y + 17]], i % 2 ? a : b); };
  const house = (g, x, w, h, c, roof) => { rect(g, x, FLOOR - 16 - h, w, h, c); rect(g, x - 4, FLOOR - 20 - h, w + 8, 8, roof, 3); for (let i = 0; i < Math.floor(w / 24); i++) rect(g, x + 9 + i * 24, FLOOR - 6 - h, 13, 15, '#bfe9f5', 2); };
  const palm = (g, x, h) => { line(g, [[x, FLOOR - 10], [x + 6, FLOOR - 10 - h]], '#8a5a3c', 6); for (const [a, b] of [[-26, 6], [-20, -12], [2, -20], [24, -10], [28, 8]]) line(g, [[x + 6, FLOOR - 10 - h], [x + 6 + a, FLOOR - 10 - h + b]], '#3f9b45', 7); };
  const BACK = {
    old: g => { house(g, 14, 76, 62, '#ffe9c2', '#d9583f'); house(g, 106, 62, 48, '#d6f0e2', '#2f8f83'); house(g, 236, 70, 54, '#ffd1c2', '#b0567d'); house(g, 322, 86, 66, '#e6dcff', '#4b63b8'); awning(g, 236, 76, 70, '#e8343f', '#fff'); },
    pier: g => { rect(g, 0, 62, W, 52, '#3fb6c9'); for (const x of [40, 190, 330]) line(g, [[x, 82], [x + 26, 82]], '#8fdbe6', 3); poly(g, [[250, 70], [372, 70], [352, 94], [270, 94]], '#e8343f'); poly(g, [[250, 70], [372, 70], [369, 76], [253, 76]], '#fff'); rect(g, 300, 48, 34, 22, '#fff6e6', 3); rect(g, 20, 84, 36, 28, '#c98a4b', 3); rect(g, 60, 92, 26, 20, '#e2b277', 3); },
    up: g => { ell(g, 90, 118, 150, 56, '#7fcf95'); ell(g, 330, 122, 160, 62, '#6fbf8b'); house(g, 40, 84, 50, '#fff9ec', '#3b4568'); house(g, 300, 78, 56, '#fff3d6', '#8c4bb0'); for (const x of [150, 270]) { circ(g, x, 82, 17, '#4fae57'); rect(g, x - 2, 94, 5, 20, '#8a5a3c'); } },
    coast: g => { rect(g, 0, 72, W, 42, '#38b9d1'); line(g, [[0, 98], [W, 98]], '#c9f0f5', 4); circ(g, 356, 34, 17, '#ffd23f'); palm(g, 46, 66); palm(g, 366, 50); },
    city: g => { for (const [x, w, h, c] of [[6, 46, 92, '#8fa3d1'], [58, 38, 66, '#a9b9e0'], [102, 48, 104, '#7f95c8'], [246, 42, 78, '#a9b9e0'], [294, 54, 108, '#8fa3d1'], [354, 58, 84, '#7f95c8']]) { rect(g, x, FLOOR - 16 - h, w, h, c, 3); for (let i = 0; i < Math.floor(h / 17) - 1; i++) rect(g, x + 7, FLOOR - 6 - h + i * 17, w - 14, 7, '#e3ecff', 2); } },
  };
  const SKY = { old: '#c9ecf7', pier: '#c4e8f5', up: '#d3efe4', coast: '#cdeffa', city: '#d9e2f7' }, GROUND = { old: '#e9d3a4', pier: '#d3b88c', up: '#a5dba9', coast: '#f6e2ac', city: '#cfd4e6' };
  function table(g, t) { // coffee for two, and a paper to talk about
    ell(g, W / 2, FLOOR + 1, 30, 6, 'rgba(27,42,80,.18)'); line(g, [[W / 2, FLOOR], [W / 2, FLOOR - 26]], '#8c5029', 6); ell(g, W / 2, FLOOR - 28, 32, 8, '#c98a4b'); ell(g, W / 2, FLOOR - 30, 32, 8, '#f0b46e');
    for (const x of [-17, 17]) { rect(g, W / 2 + x - 5, FLOOR - 41, 10, 10, '#fff', 3); for (let i = 0; i < 2; i++) { const k = (t * .6 + i * .5) % 1; g.globalAlpha = (1 - k) * .6; circ(g, W / 2 + x + Math.sin(t * 2 + i * 3) * 2, FLOOR - 44 - k * 15, 2.4 + k * 2, '#fff'); g.globalAlpha = 1; } }
  }
  function bubble(g, x, y, t, side) { rect(g, x - 22, y - 27, 44, 25, '#fff', 12); poly(g, [[x - 5, y - 4], [x + 6, y - 4], [x + side * 5, y + 6]], '#fff'); for (let i = 0; i < 3; i++) circ(g, x - 10 + i * 10, y - 14 - Math.max(0, Math.sin(t * 7 - i)) * 3, 3, '#5b628a'); }
  function frame(g, o, t) {
    const S = 2.05, walk = o.deal ? 0 : 1.5, k = o.deal ? 1 : Math.min(1, t / walk), e = k * (2 - k), gap = o.deal ? 23 : 62, a = -40 + (W / 2 - gap + 40) * e, b = W + 40 - (W / 2 - gap + 40) * e, go = k < 1 ? Math.floor(t * 9) % 4 : 0;
    g.clearRect(0, 0, W, H); rect(g, 0, 0, W, H, SKY[o.dist] || SKY.old); (BACK[o.dist] || BACK.old)(g); rect(g, 0, FLOOR - 16, W, H, GROUND[o.dist] || GROUND.old); if (!o.deal) table(g, t);
    const arm = (x, side, skin, to) => line(g, [[x + side * 10, FLOOR - 38], to], skin, 7), bob = Math.sin(t * 13) * (t < 1.7 ? 4 : 0), breathe = Math.sin(t * 2.4) * .6;
    const who = (x, look, left, dy) => { g.save(); g.translate(x, FLOOR + 6 + dy); g.scale(S, S); person(g, { ...look, frame: go, left }); g.restore(); }; who(a, ME, false, breathe); who(b, o.look, true, -breathe);
    if (o.deal) { const m = [W / 2, FLOOR - 32 + bob]; arm(a, 1, ME.skin, m); arm(b, -1, o.look.skin, m); circ(g, m[0], m[1], 6, ME.skin); if (t > .5) for (let i = 0; i < 8; i++) { const q = Math.min(1, (t - .5) * 1.3), r = 16 + q * 30, u = i * Math.PI / 4; g.globalAlpha = Math.max(0, 1 - q * .75); circ(g, m[0] + Math.cos(u) * r, m[1] - 8 + Math.sin(u) * r * .8, 3.4, i % 2 ? '#ffd23f' : '#2fa866'); } g.globalAlpha = 1; }
    else if (k >= 1) { if (t < 2.4) { const w = Math.sin(t * 16) * 6; arm(a, 1, ME.skin, [a + 21 + w * .5, FLOOR - 66 + Math.abs(w) * .4]); arm(b, -1, o.look.skin, [b - 21 + w * .5, FLOOR - 66 + Math.abs(w) * .4]); } else { const mine = Math.floor((t - 2.4) / 1.6) % 2; bubble(g, mine ? a + 6 : b - 6, FLOOR - 92, t, mine ? -1 : 1); } }
  }
  function play(cv, o) { // stops by itself when the card is gone
    const g = cv.getContext('2d'), n = Math.min(3, Math.max(2, devicePixelRatio || 1)); cv.width = W * n; cv.height = H * n; g.scale(n, n); if (calm.matches) return frame(g, o, o.deal ? 1 : 3); let t0 = 0;
    const step = now => { if (!cv.isConnected) return; t0 = t0 || now; frame(g, o, (now - t0) / 1000); requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  root.Meet = { play };
})(this);
