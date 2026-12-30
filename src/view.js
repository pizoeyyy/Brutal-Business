// Draws the town on a canvas. Reads the simulation, never changes it.
(function (root) {
  const D = root.DATA, N = D.N, W = 32, H = 16;
  const P = (x, y, z) => [(x - y) * W, (x + y) * H - (z || 0)];
  let seed = 77; const rr = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const SHIRTS = ['#ffffff', '#ff9f1c', '#8ad1c2', '#f26ca7', '#b9e35a', '#8c4bb0', '#3f7be8', '#ffd23f', '#ff7a5c', '#5fc9b5', '#c9d6f2', '#2fa866'];
  const SKINS = ['#d99a6c', '#c98a5e', '#b97a50', '#e0a878'], HAIR = ['#2b1b2e', '#4a2333', '#2b1b2e', '#5a3a22', '#6b6b74'];

  function poly(g, ps, f) { g.beginPath(); ps.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = f; g.fill(); }
  function box(g, x, y, dx, dy, z0, z1, t, l, r) {
    poly(g, [P(x, y + dy, z0), P(x + dx, y + dy, z0), P(x + dx, y + dy, z1), P(x, y + dy, z1)], l);
    poly(g, [P(x + dx, y + dy, z0), P(x + dx, y, z0), P(x + dx, y, z1), P(x + dx, y + dy, z1)], r);
    poly(g, [P(x, y, z1), P(x + dx, y, z1), P(x + dx, y + dy, z1), P(x, y + dy, z1)], t);
  }
  const flat = (g, x, y, dx, dy, f) => poly(g, [P(x, y), P(x + dx, y), P(x + dx, y + dy), P(x, y + dy)], f);
  const wallL = (g, x0, x1, y, z0, z1, f) => poly(g, [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)], f);
  const wallR = (g, x, y0, y1, z0, z1, f) => poly(g, [P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)], f);
  const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  const shadow = (g, w, d) => { g.globalAlpha = .17; poly(g, [P(0, d), P(w, d), P(w, 0), P(w + .7, .2), P(w + .7, d + .7), P(.3, d + .7)], '#1b3a5c'); g.globalAlpha = 1; };
  const circ = (g, x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill(); };
  const ell = (g, x, y, a, b, f) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = f; g.fill(); };
  const line = (g, pts, c, w) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };

  // ---- buildings: each draws from its own corner at (0,0) --------------
  function house(g, w, d, h, wall, roof, lit) {
    shadow(g, w, d); const wl = shade(wall, -.08), wr = shade(wall, -.24);
    box(g, 0, 0, w, d, 0, h, wall, wl, wr);
    const win = lit ? '#ffe28a' : '#bfe9f5';
    wallL(g, w * .16, w * .4, d, h * .38, h * .74, win); wallL(g, w * .6, w * .82, d, 0, h * .68, shade(roof, -.35));
    wallR(g, w, d * .25, d * .5, h * .38, h * .74, win); wallR(g, w, d * .62, d * .85, h * .38, h * .74, win);
    const o = .22, m = d / 2, z = h + 30;
    poly(g, [P(-o, d + o, h - 3), P(w + o, d + o, h - 3), P(w + o, m, z), P(-o, m, z)], roof);
    poly(g, [P(w, d, h), P(w, 0, h), P(w, m, z - 4)], shade(wall, -.15));
    poly(g, [P(w + o, d + o, h - 3), P(w + o, m, z), P(w + o, m, z - 6), P(w + o, d + o, h - 9)], shade(roof, -.3));
    poly(g, [P(w + o, -o, h - 3), P(w + o, m, z), P(w + o, m, z - 6), P(w + o, -o, h - 9)], shade(roof, -.3));
  }
  function tower(g, w, d, h, wall, trim, lit) {
    shadow(g, w, d); box(g, 0, 0, w, d, 0, h, shade(wall, .15), shade(wall, -.05), shade(wall, -.25)); box(g, -.1, -.1, w + .2, d + .2, h, h + 7, shade(trim, .1), trim, shade(trim, -.25));
    for (let z = 16; z < h - 20; z += 30) { for (let u = .35; u < w - .5; u += .8) wallL(g, u, u + .45, d, z, z + 17, lit && (u * 7 + z) % 3 > 1 ? '#ffe28a' : '#bfe9f5'); for (let u = .35; u < d - .5; u += .8) wallR(g, w, u, u + .45, z, z + 17, lit && (u * 5 + z) % 4 > 1 ? '#ffe28a' : '#9fcfe4'); }
  }
  function sign(g, face, w, d, u, z, txt, size, col, o) {
    const p = face === 'y' ? P(u, d + (o || 0), z) : P(w + (o || 0), d - u, z);
    g.save(); face === 'y' ? g.transform(.894, .447, 0, 1, p[0], p[1]) : g.transform(.894, -.447, 0, 1, p[0], p[1]);
    g.font = `${size}px "Titan One", Fredoka, sans-serif`; g.textAlign = 'center'; g.fillStyle = col; g.fillText(txt, 0, 0); g.restore();
  }
  const place = {
    home: (g, w, d, lit) => { house(g, w, d, 46, '#fff3d6', '#e8343f', lit); box(g, w * .55, d + .1, .5, .3, 0, 9, '#5cbf5a', '#3f9b45', '#2f8a3c'); },
    tita: (g, w, d, lit) => house(g, w, d, 52, '#ffc9dd', '#8c4bb0', lit),
    dennis: (g, w, d, lit) => house(g, w, d, 46, '#cfe3ff', '#2f6fd6', lit),
    paz: (g, w, d, lit) => { tower(g, w, d, 92, '#ffe9b0', '#e0a51f', lit); },
    bank: (g, w, d, lit) => { shadow(g, w, d); box(g, -.1, -.1, w + .2, d + .2, 0, 8, '#fff', '#dfe6f2', '#b9c6de'); box(g, .1, .1, w - .2, d - .2, 8, 74, '#e8f7ee', '#d3eede', '#a4cfb7'); for (let i = 0; i < 4; i++) { wallR(g, w - .1, .35 + i * .95, .75 + i * .95, 10, 62, '#fff'); wallL(g, .35 + i * .95, .75 + i * .95, d - .1, 10, 62, '#fff'); } box(g, -.1, -.1, w + .2, d + .2, 74, 86, '#2fa866', '#24945a', '#1b7447'); sign(g, 'x', w, d, w / 2, 77, 'BANK', 13, '#fff', .1); },
    cafe: (g, w, d, lit) => { shadow(g, w, d); box(g, 0, 0, w, d, 0, 50, '#7a4a35', '#ffd9b8', '#e3b48e'); wallR(g, w, .4, 2.2, 12, 40, lit ? '#ffe28a' : '#bfe9f5'); wallR(g, w, 2.5, 3.1, 0, 38, '#7a4a35'); awning(g, 'x', w, d, 48, '#7a4a35', '#fff3d6'); sign(g, 'x', w, d, w / 2, 54, 'CAFÉ', 15, '#7a4a35', .02); },
    school: (g, w, d, lit) => { shadow(g, w, d); box(g, 0, 0, w, d, 0, 60, '#fff3d6', '#ffe28a', '#e5b94c'); for (let u = .4; u < w - .6; u += 1.05) { wallL(g, u, u + .6, d, 32, 52, lit ? '#fff3b0' : '#bfe9f5'); wallL(g, u, u + .6, d, 7, 24, lit ? '#fff3b0' : '#bfe9f5'); } wallL(g, w / 2 - .45, w / 2 + .45, d, 0, 25, '#b0432e'); box(g, -.15, -.15, w + .3, d + .3, 60, 69, '#d9583f', '#c44a33', '#963522'); const p = P(w / 2, d / 2, 69); line(g, [p, [p[0], p[1] - 40]], '#fff', 3); poly(g, [[p[0], p[1] - 40], [p[0] + 26, p[1] - 33], [p[0], p[1] - 24]], '#3f7be8'); sign(g, 'y', w, d, w / 2, 61, 'SCHOOL', 8, '#fff', .15); },
    supplier: (g, w, d) => { shadow(g, w, d); box(g, 0, 0, w, d, 0, 64, '#ff9d4d', '#ef7a35', '#c95a28'); for (let i = 0; i < 4; i++) box(g, i * w / 4, 0, w / 8, d, 64, 74, '#ffb872', '#ef7a35', '#c95a28'); wallL(g, .6, 2.6, d, 0, 44, '#6b3a5e'); for (const z of [10, 22, 34]) wallL(g, .6, 2.6, d, z, z + 3, '#8a5578'); sign(g, 'y', w, d, 4.1, 30, 'Supplier', 15, '#fff'); box(g, 3, d + .1, .6, .6, 0, 18, '#e2b277', '#c9924f', '#a87439'); box(g, 3.8, d + .2, .5, .5, 0, 13, '#e2b277', '#c9924f', '#a87439'); },
    hall: (g, w, d, lit) => { shadow(g, w, d); box(g, 0, 0, w, d, 0, 9, '#fff', '#dfe6f2', '#b9c6de'); box(g, .35, .35, w - .7, d - .7, 9, 80, '#fff', '#eef3fb', '#c2cfe6'); for (let i = 0; i < 6; i++) { const u = .6 + i * .85; wallL(g, u, u + .3, d - .35, 9, 70, '#fff'); wallL(g, u + .32, u + .68, d - .35, 13, 62, lit ? '#ffe28a' : '#5a7db8'); wallR(g, w - .35, u + .32, u + .68, 24, 60, lit ? '#ffe28a' : '#7e9ccf'); } box(g, .15, .15, w - .3, d - .3, 80, 92, '#4b78c9', '#3a62ad', '#2c4c8c'); box(g, w / 2 - .9, d / 2 - .9, 1.8, 1.8, 92, 116, '#fff', '#eef3fb', '#c2cfe6'); box(g, w / 2 - 1, d / 2 - 1, 2, 2, 116, 124, '#4b78c9', '#3a62ad', '#2c4c8c'); const p = P(w / 2, d / 2, 124); line(g, [p, [p[0], p[1] - 40]], '#fff', 3); poly(g, [[p[0], p[1] - 40], [p[0] + 26, p[1] - 33], [p[0], p[1] - 24]], '#ff5d5d'); },
  };
  function awning(g, face, w, d, z, a, b) {
    const L = face === 'y' ? w : d, n = Math.round(L / .42);
    const o = (u, k, h) => face === 'y' ? P(u, d + k, h) : P(w + k, d - u, h);
    for (let i = 0; i < n; i++) { const u = -.12 + i * (L + .24) / n, v = u + (L + .24) / n, c = i % 2 ? b : a; poly(g, [o(u, -.05, z), o(v, -.05, z), o(v, .4, z - 9), o(u, .4, z - 9)], c); poly(g, [o(u, .4, z - 9), o(v, .4, z - 9), o(v, .4, z - 14), o(u, .4, z - 14)], shade(c === b ? '#e6dccb' : a, c === b ? 0 : -.2)); }
  }
  const ROOF = { // a big thing on the roof says what the shop sells
    milktea: (g, x, y) => { poly(g, [[x - 13, y - 44], [x + 13, y - 44], [x + 9, y], [x - 9, y]], '#e9c39b'); poly(g, [[x + 3, y - 44], [x + 13, y - 44], [x + 9, y], [x + 2, y]], '#d3a675'); for (const [a, b] of [[-5, -5], [2, -6], [6, -12], [-2, -12], [-6, -14]]) circ(g, x + a, y + b, 2.6, '#3a1d2a'); poly(g, [[x - 15, y - 49], [x + 15, y - 49], [x + 14, y - 42], [x - 14, y - 42]], '#fff'); line(g, [[x + 2, y - 48], [x + 9, y - 66]], '#e03e5e', 5); },
    bakery: (g, x, y) => { ell(g, x, y - 11, 27, 13, '#b8672a'); ell(g, x - 1, y - 14, 25, 11, '#eba24f'); for (const k of [-13, -1, 11]) line(g, [[x + k - 3, y - 21], [x + k + 4, y - 9]], '#ffe0a8', 4); },
    laundry: (g, x, y) => { poly(g, [[x - 18, y - 40], [x + 18, y - 40], [x + 18, y], [x - 18, y]], '#fff'); poly(g, [[x + 10, y - 40], [x + 18, y - 40], [x + 18, y], [x + 10, y]], '#d5deee'); circ(g, x - 2, y - 17, 12, '#2f6fd6'); circ(g, x - 2, y - 17, 8.5, '#aee4ff'); circ(g, x - 5, y - 20, 2.6, '#fff'); circ(g, x + 10, y - 35, 2.4, '#e8343f'); },
    hardware: (g, x, y) => { line(g, [[x - 14, y - 3], [x + 10, y - 38]], '#b5713d', 8); poly(g, [[x - 6, y - 45], [x + 7, y - 55], [x + 26, y - 38], [x + 15, y - 28]], '#8b95a3'); poly(g, [[x + 15, y - 28], [x + 26, y - 38], [x + 26, y - 32], [x + 16, y - 22]], '#5f6b78'); },
    canteen: (g, x, y) => { ell(g, x, y - 7, 25, 9, '#d5deee'); ell(g, x, y - 9, 25, 9, '#fff'); g.beginPath(); g.arc(x, y - 11, 16, Math.PI, 0); g.fillStyle = '#ffd23f'; g.fill(); g.beginPath(); g.arc(x, y - 11, 16, -1.1, 0); g.lineTo(x, y - 11); g.fillStyle = '#e0a51f'; g.fill(); circ(g, x, y - 29, 3.4, '#e8343f'); },
  };
  function shopBack(g, s, L, lit) {
    const { w, d, face } = L, t = D.TYPES[s.type], len = face === 'y' ? w : d, o = (u, k, z) => face === 'y' ? P(u, d + k, z) : P(w + k, d - u, z);
    const c = t.color, bad = Object.keys(s.missing).length;
    g.save(); if (bad) { const p = P(w / 2, d / 2); g.translate(p[0], p[1]); g.rotate(s.missing.fitout ? .06 : .025); g.translate(-p[0], -p[1]); }
    if (s.type === 'stand') {
      shadow(g, w, d); flat(g, -.1, .3, w + .2, d - .2, '#e9d3b0');
      box(g, .2, .5, w - .4, .35, 0, 52, '#12908f', '#0f7a7c', '#0a5b60');
      for (const z of [24, 38]) { wallL(g, .4, w - .4, .87, z, z + 2, '#ffd9a0'); for (let i = 0; i < 6; i++) wallL(g, .5 + i * .36, .7 + i * .36, .88, z + 2, z + 11, ['#e8343f', '#ffd23f', '#fff', '#7ccf6b', '#ff8f3d', '#fff'][i]); }
      for (const [x, y] of [[.1, .5], [w - .1, .5]]) line(g, [P(x, y), P(x, y, 96)], '#0a5b60', 4);
    } else {
      shadow(g, w, d); const h = 74 + s.level * 6;
      box(g, 0, 0, w, d, 0, h, shade(c, .25), shade(c, .72), shade(c, .45));
      poly(g, [o(.25, .01, 20), o(len - .9, .01, 20), o(len - .9, .01, 62), o(.25, .01, 62)], lit ? '#ffe28a' : '#4b3a5c');
      poly(g, [o(.35, .015, 34), o(len - 1, .015, 34), o(len - 1, .015, 36), o(.35, .015, 36)], '#e9d3b0');
      for (let i = 0; i < Math.floor((len - 1.4) / .34); i++) poly(g, [o(.42 + i * .34, .015, 36), o(.62 + i * .34, .015, 36), o(.62 + i * .34, .015, 44), o(.42 + i * .34, .015, 44)], s.missing.supply ? '#4b3a5c' : ['#e8343f', '#fff', '#ffd23f', '#5fc9b5'][i % 4]);
      poly(g, [o(len - .75, .01, 0), o(len - .2, .01, 0), o(len - .2, .01, 45), o(len - .75, .01, 45)], shade(c, -.35));
      box(g, -.08, -.08, w + .16, d + .16, h, h + 8, shade(c, .15), c, shade(c, -.25));
      const p = P(w / 2, d / 2, h + 8); ROOF[s.type](g, p[0], p[1]);
    }
    if (s.missing.fitout) { line(g, [o(.3, .02, 18), o(len - 1, .02, 46)], '#a9744a', 6); line(g, [o(.3, .02, 46), o(len - 1, .02, 20)], '#a9744a', 6); }
    g.restore();
  }
  function shopFront(g, s, L) {
    const { w, d, face } = L, t = D.TYPES[s.type], len = face === 'y' ? w : d, c = t.color, z = s.type === 'stand' ? 74 : 74 + s.level * 6;
    if (s.type === 'stand') {
      box(g, .05, d - .55, w - .1, .5, 0, 21, '#ffb457', '#12908f', '#0c6f72'); wallL(g, .25, w - .25, d - .045, 4, 16, '#0f7a7c'); sign(g, 'y', w, d, w / 2, 6, 'PALAMIG', 10, '#fff6e6', -.04);
      for (const [u, col] of [[.35, '#f7c51e'], [.75, '#7a3b1d'], [w - .5, '#7ccf6b']]) { const p = P(u, d - .3, 21); poly(g, [[p[0] - 6, p[1] - 14], [p[0] + 6, p[1] - 14], [p[0] + 7, p[1]], [p[0] - 7, p[1]]], col); poly(g, [[p[0] - 5, p[1] - 18], [p[0] + 5, p[1] - 18], [p[0] + 5, p[1] - 14], [p[0] - 5, p[1] - 14]], '#e8343f'); }
      for (const [x, y] of [[.05, d - .05], [w - .05, d - .05]]) line(g, [P(x, y), P(x, y, 80)], '#0a5b60', 4);
      const n = 8, r0 = .35; for (let i = 0; i < n; i++) { const u = -.2 + i * (w + .4) / n, v = u + (w + .4) / n, col = i % 2 ? '#fff6e6' : '#e8343f'; poly(g, [P(u, r0, 102), P(v, r0, 102), P(v, d + .4, 80), P(u, d + .4, 80)], col); poly(g, [P(u, d + .4, 80), P(v, d + .4, 80), P(v, d + .4, 73), P(u, d + .4, 73)], i % 2 ? '#d9cdb8' : '#b01f33'); }
      poly(g, [P(w + .2, r0, 102), P(w + .2, d + .4, 80), P(w + .2, d + .4, 73), P(w + .2, r0, 95)], '#b01f33');
      if (s.level > 0) { const p = P(w / 2, 1.1, 104); poly(g, [[p[0] - 40, p[1] - 40], [p[0] + 40, p[1] - 2], [p[0] + 40, p[1] + 22], [p[0] - 40, p[1] - 16]], '#ffd23f'); g.save(); g.transform(.894, .447, 0, 1, p[0], p[1] + 2); g.font = '15px "Titan One",Fredoka,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#c21f3a'; g.fillText(s.level > 1 ? 'COLDEST' : 'PALAMIG', 0, 0); g.restore(); }
    } else {
      const f = face === 'y'; f ? box(g, .2, d, len - 1.15, .26, 0, 21, '#ffe9c2', shade(c, -.05), shade(c, -.3)) : box(g, w, .95, .26, len - 1.15, 0, 21, '#ffe9c2', shade(c, -.05), shade(c, -.3));
      awning(g, face, w, d, z - 5, c, '#fff6e6');
    }
    if (s.level > 0) for (const u of [-.25, len + .15]) { const p = face === 'y' ? P(u, d + .1) : P(w + .1, d - u); poly(g, [[p[0] - 6, p[1] - 9], [p[0] + 6, p[1] - 9], [p[0] + 4, p[1]], [p[0] - 4, p[1]]], '#c9693f'); circ(g, p[0], p[1] - 15, 8, '#2fae66'); circ(g, p[0] + 3, p[1] - 18, 2.4, '#ffd23f'); circ(g, p[0] - 3, p[1] - 14, 2.4, '#ff7aa8'); }
  }
  function site(g, L, prog, c) { // construction, 0..1
    const { w, d } = L; flat(g, 0, 0, w, d, '#d9a869'); flat(g, .3, .3, w - .6, d - .6, '#c48f52');
    if (prog < 0) { for (const [x, y] of [[.2, .2], [w - .2, .2], [.2, d - .2], [w - .2, d - .2]]) line(g, [P(x, y), P(x, y, 20)], '#fff', 4); line(g, [P(.2, d - .2, 15), P(w - .2, d - .2, 15), P(w - .2, .2, 15)], c, 3); return; }
    box(g, .3, .3, w - .6, d - .6, 0, 9, '#d8dbe6', '#b7bccd', '#959bb2'); if (prog < .2) return;
    const h = 60, up = Math.min(h, 14 + prog * 60);
    if (prog > .55) box(g, .35, .35, w - .7, d - .7, 9, up, '#a58b72', shade(c, .7), shade(c, .45));
    for (const [x, y] of [[.3, .3], [w - .5, .3], [.3, d - .5], [w - .5, d - .5]]) box(g, x, y, .2, .2, 9, h, '#e2b277', '#c9924f', '#a87439');
    for (const z of [26, 46]) { line(g, [P(.1, d, z), P(w, d, z), P(w, .1, z)], '#e2b277', 3); }
    line(g, [P(.1, d, 9), P(w / 2, d, 46), P(w, d, 9)], '#c9924f', 2.5);
  }
  const TREE = {
    tree: g => { ell(g, 6, 2, 19, 8, 'rgba(27,58,92,.18)'); g.fillStyle = '#8a5a3c'; g.fillRect(-3, -24, 6, 25); circ(g, 0, -38, 20, '#2fae66'); circ(g, 7, -33, 14, '#23965a'); circ(g, -6, -44, 11, '#52c97d'); },
    tree2: g => { ell(g, 5, 2, 16, 7, 'rgba(27,58,92,.18)'); g.fillStyle = '#8a5a3c'; g.fillRect(-3, -20, 6, 21); circ(g, 0, -31, 16, '#58b947'); circ(g, 5, -27, 11, '#439e3a'); circ(g, -5, -36, 9, '#83d864'); },
    mango: g => { ell(g, 8, 3, 25, 10, 'rgba(27,58,92,.18)'); g.fillStyle = '#7a4c33'; g.fillRect(-4, -26, 8, 28); circ(g, -11, -40, 17, '#1f8a55'); circ(g, 10, -40, 18, '#1a7a4b'); circ(g, 0, -53, 18, '#2fae66'); for (const [a, b] of [[-14, -34], [4, -40], [14, -46], [-3, -56]]) circ(g, a, b, 3, '#ffc93c'); },
    palm: g => { ell(g, 8, 2, 18, 7, 'rgba(27,58,92,.18)'); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-9, -34, 3, -64); g.strokeStyle = '#a9744a'; g.lineWidth = 6; g.stroke(); for (const [x, y, c] of [[-34, 4, '#1f8a55'], [-25, -13, '#2fae66'], [27, -13, '#2fae66'], [36, 4, '#1f8a55'], [11, 16, '#1f8a55']]) { g.beginPath(); g.moveTo(3, -64); g.quadraticCurveTo(3 + x * .5, -64 + y - 15, 3 + x, -58 + y); g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round'; g.stroke(); } },
    bush: g => { circ(g, -6, -6, 8, '#3f9b45'); circ(g, 5, -7, 9, '#52b956'); circ(g, 1, -10, 2, '#ff7aa8'); circ(g, 8, -6, 2, '#fff'); },
    lamp: g => { ell(g, 0, 0, 5, 2.4, 'rgba(27,58,92,.25)'); line(g, [[0, 0], [0, -46]], '#3b4568', 3); circ(g, 0, -49, 5.5, '#fff3b0'); },
    bench: g => { box(g, 0, 0, .9, .32, 7, 10, '#d98a45', '#b5713d', '#8c5029'); line(g, [P(.05, .3), P(.05, .3, 7)], '#3b4568', 2); line(g, [P(.85, .3), P(.85, .3, 7)], '#3b4568', 2); },
    fountain: g => { ell(g, 0, 8, 56, 28, '#c9d3e6'); ell(g, 0, 3, 56, 28, '#eef3fb'); ell(g, 0, 3, 46, 22, '#5fd0e0'); ell(g, 0, -4, 13, 7, '#dfe6f2'); g.fillStyle = '#cfd8ea'; g.fillRect(-4, -26, 8, 24); ell(g, 0, -27, 18, 8, '#eef3fb'); ell(g, 0, -28, 14, 5.5, '#8fe3ee'); },
  };
  function vehicle(g, kind, ax) {
    const b = (x, y, dx, dy, z0, z1, t, l, r) => ax ? box(g, x, y, dx, dy, z0, z1, t, l, r) : box(g, y, x, dy, dx, z0, z1, t, l, r);
    const wl = (a, c, y, z0, z1, f) => ax ? wallL(g, a, c, y, z0, z1, f) : wallR(g, y, a, c, z0, z1, f);
    const wheel = x => { const p = ax ? P(x, .8, 5) : P(.8, x, 5); ell(g, p[0], p[1], 5, 6.4, '#2b2440'); ell(g, p[0], p[1], 2, 2.8, '#cfd8ea'); };
    g.globalAlpha = .18; const L = kind === 'jeep' ? 2.4 : kind === 'car' ? 1.7 : 1.2; ax ? flat(g, 0, .1, L + .2, .95, '#1b3a5c') : flat(g, .1, 0, .95, L + .2, '#1b3a5c'); g.globalAlpha = 1;
    if (kind === 'jeep') { b(0, 0, 2.4, .8, 5, 20, '#ff7a5c', '#e8343f', '#b82848'); wl(.05, 2.35, .8, 10, 14, '#ffd23f'); b(.05, .04, 1.85, .72, 20, 37, '#ffd23f', '#e8343f', '#b82848'); for (let i = 0; i < 4; i++) wl(.18 + i * .43, .52 + i * .43, .765, 23, 33, '#bfe9f5'); b(0, 0, 1.95, .8, 37, 41, '#3f7be8', '#2f6fd6', '#2347a0'); wheel(.45); wheel(1.95); }
    if (kind.startsWith('car')) { const c = kind === 'car' ? '#5fc9b5' : '#ff9f1c'; b(0, 0, 1.7, .8, 5, 17, shade(c, .25), c, shade(c, -.25)); b(.35, .06, .95, .68, 17, 28, shade(c, .35), '#bfe9f5', '#9fcfe4'); wheel(.35); wheel(1.35); }
    if (kind === 'trike') { b(0, .1, 1.1, .7, 5, 16, '#ffd23f', '#ffc93c', '#e0a51f'); b(0, .1, 1.1, .7, 16, 29, '#ffd23f', '#3b2f63', '#2b2440'); b(-.05, .05, 1.2, .8, 29, 33, '#2fa866', '#24945a', '#1b7447'); wheel(.25); wheel(.95); }
  }
  function person(g, o) { // o: shirt, skin, hair, style, frame, left, umb, cup, apron, cap, half, mood
    g.save(); if (o.left) g.scale(-1, 1);
    if (!o.half) { ell(g, 0, 0, 8, 3.4, 'rgba(27,42,80,.25)'); const k = [0, 3.4, 0, -3.4][o.frame || 0]; line(g, [[-2.4, -11], [-2.4 - k, -1.5]], '#3b2f63', 4); line(g, [[2.4, -11], [2.4 + k, -1.5]], '#2f2552', 4); }
    g.beginPath(); g.moveTo(-6.5, -10); g.lineTo(-6, -20); g.quadraticCurveTo(0, -26, 6, -20); g.lineTo(6.5, -10); g.quadraticCurveTo(0, -8, -6.5, -10); g.fillStyle = o.shirt; g.fill();
    g.beginPath(); g.moveTo(2, -23); g.quadraticCurveTo(5, -23, 6, -20); g.lineTo(6.5, -10); g.lineTo(2.5, -9); g.closePath(); g.fillStyle = 'rgba(0,0,0,.13)'; g.fill();
    if (o.apron) { poly(g, [[-3.5, -20], [3.5, -20], [4.5, -9], [-4.5, -9]], '#fff6e6'); }
    if (o.cup) { line(g, [[5, -18], [9, -15]], o.skin, 3); poly(g, [[7.4, -20], [12, -20], [11, -13], [8.4, -13]], o.cup); }
    if (o.style === 'long') { g.beginPath(); g.ellipse(0, -28, 8, 9.5, 0, 0, 7); g.fillStyle = o.hair; g.fill(); }
    if (o.style === 'bun') circ(g, -2, -38.5, 3.2, o.hair);
    circ(g, 0, -29, 6.8, o.skin); g.beginPath(); g.arc(0, -30, 7, Math.PI * .98, Math.PI * 2.02); g.quadraticCurveTo(2, -33, -7, -30); g.fillStyle = o.cap || o.hair; g.fill();
    if (o.cap) { g.fillStyle = o.cap; g.fillRect(2, -31.6, 9, 2.4); }
    circ(g, 1.6, -28.4, 1, '#2b1b2e'); circ(g, 5, -28.4, 1, '#2b1b2e');
    if (o.umb) { line(g, [[2, -22], [2, -46]], '#3b4568', 1.6); g.beginPath(); g.arc(2, -42, 15, Math.PI, 0); g.closePath(); g.fillStyle = o.umb; g.fill(); g.beginPath(); g.arc(2, -42, 15, Math.PI * 1.35, Math.PI * 1.65); g.lineTo(2, -42); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(); }
    g.restore();
  }

  // ---- scenery laid out once ------------------------------------------
  const spots = Object.values(D.LOTS).concat(Object.values(D.PLACES));
  const clear = (x, y, w, d, m) => x >= .3 && y >= .3 && x + w <= N - .3 && y + d <= N - .3 && spots.every(s => x + w + m < s.x || x > s.x + s.w + m || y + d + m < s.y || y > s.y + s.d + m);
  const onLand = (x, y, w, d) => { for (let i = Math.floor(x); i < x + w; i++) for (let j = Math.floor(y); j < y + d; j++) if (!D.inTown(i, j) || D.cell(i, j) !== 'land') return false; return true; };
  const scenery = [], HW = ['#ffe9c2', '#ffd1c2', '#d6f0e2', '#e6dcff', '#ffeeb0', '#d5e8ff'], HR = ['#d9583f', '#2f8f83', '#4b63b8', '#b0567d', '#c9793a', '#5b8a3c'];
  const plaza = { x: 17, y: 20.2 };
  spots.push({ x: 16, y: 20.4, w: 4.2, d: 5.6 });
  for (let tries = 0, n = 0; tries < 900 && n < 34; tries++) {
    const w = 2.5 + rr() * .8, x = Math.round(rr() * 78) / 2, y = Math.round(rr() * 78) / 2; if (!onLand(x, y, w, w) || !clear(x, y, w, w, .55)) continue;
    const s = { x, y, w, d: w }; spots.push(s); const k = n++; const tall = rr() < .18;
    scenery.push({ x, y, key: x + y + w - .05, spr: 'h' + k, b: [w, w, tall ? 130 : 95], draw: (g, lit) => tall ? tower(g, w, w, 74 + (k % 3) * 14, HW[k % 6], HR[k % 6], lit) : house(g, w, w, 38 + (k % 3) * 6, HW[k % 6], HR[(k * 5) % 6], lit), night: true });
  }
  const small = (t, x, y) => scenery.push({ x, y, key: x + y, spr: t, small: true, draw: TREE[t], t });
  small('fountain', 18.1, 23.1); scenery[scenery.length - 1].key = 41.5; for (const [x, y] of [[16.4, 21], [19.6, 21], [16.4, 25.2], [19.6, 25.2]]) small('tree2', x, y); small('bench', 17.6, 25.1); small('bench', 17.6, 20.9);
  for (let tries = 0, n = 0; tries < 3000 && n < 150; tries++) { const x = rr() * N, y = rr() * N; if (!onLand(x, y, .1, .1) || !clear(x - .3, y - .3, .6, .6, .1)) continue; const edge = Math.min(x, y, N - x, N - y) < 2; spots.push({ x: x - .3, y: y - .3, w: .6, d: .6 }); n++; small(edge && rr() < .7 ? 'palm' : ['tree', 'tree2', 'mango', 'bush', 'bush'][Math.floor(rr() * 5)], x, y); }
  const lamps = []; for (const a of [12.2, 15.8, 26.2, 29.8]) for (let b = 3; b < N; b += 6) { if ([12, 13, 14, 15, 26, 27, 28, 29].includes(b)) continue; if ((a * 10 + b) % 2 < 1) { small('lamp', a, b); lamps.push([a, b]); } else { small('lamp', b, a); lamps.push([b, a]); } }
  const tufts = []; for (let i = 0; i < 420; i++) { const x = rr() * N, y = rr() * N; if (D.cell(Math.floor(x), Math.floor(y)) === 'land') tufts.push([x, y, rr()]); }

  class View {
    constructor(cv, sim) {
      this.cv = cv; this.g = cv.getContext('2d'); this.sim = sim; this.cam = { x: 21.6, y: 25.4, z: 1.5 }; this.cache = new Map(); this.time = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)');
      this.cars = [['jeep', 1, 13.12, 1.5, 3], ['trike', 1, 27.12, 2, 20], ['car', 0, 13.12, 1.7, 9], ['jeep', 0, 27.12, 1.4, 30], ['car2', 1, 14.12, -1.8, 36], ['trike', 0, 28.12, -1.9, 14], ['car', 1, 28.12, -1.6, 6], ['jeep', 0, 14.12, -1.4, 26]].map(c => ({ kind: c[0], ax: c[1], lane: c[2], v: c[3], p: c[4] }));
      this.fx = []; this.owner = null; this.gulls = [0, 1, 2, 3].map(i => ({ a: i * 1.7, r: 8 + i * 5 }));
      this.resize(); if (this.w < 700) this.cam.z = 1.15;
    }
    resize() { const r = this.cv.getBoundingClientRect(); this.dpr = Math.min(2, root.devicePixelRatio || 1); this.w = Math.max(1, r.width); this.h = Math.max(1, r.height); this.cv.width = Math.round(this.w * this.dpr); this.cv.height = Math.round(this.h * this.dpr); }
    toScreen(x, y, z) { const p = P(x, y, z), c = P(this.cam.x, this.cam.y); return [(p[0] - c[0]) * this.cam.z + this.w / 2, (p[1] - c[1]) * this.cam.z + this.h / 2]; }
    toTown(sx, sy) { const c = P(this.cam.x, this.cam.y), X = (sx - this.w / 2) / this.cam.z + c[0], Y = (sy - this.h / 2) / this.cam.z + c[1]; return [(X / W + Y / H) / 2, (Y / H - X / W) / 2]; }
    clampCam() { const c = this.cam; c.z = Math.max(.34, Math.min(3, c.z)); c.x = Math.max(1, Math.min(N - 1, c.x)); c.y = Math.max(1, Math.min(N - 1, c.y)); }
    zoomAt(k, sx, sy) { const a = this.toTown(sx, sy); this.cam.z *= k; this.clampCam(); const b = this.toTown(sx, sy); this.cam.x += a[0] - b[0]; this.cam.y += a[1] - b[1]; this.clampCam(); }
    flyTo(x, y) { this.fly = { x, y }; }
    pan(dx, dy) { this.fly = null; const k = 1 / this.cam.z; this.cam.x -= (dx * k / W + dy * k / H) / 2; this.cam.y -= (dy * k / H - dx * k / W) / 2; this.clampCam(); }

    sprite(key, b, draw) { // b: [left, top, right, bottom] in unit px
      const lv = Math.max(.5, Math.min(4, Math.ceil(this.cam.z * this.dpr * 2) / 2)), k = key + '@' + lv; let s = this.cache.get(k);
      if (!s) { if (this.cache.size > 900) this.cache.clear(); const c = document.createElement('canvas'); c.width = Math.ceil((b[2] - b[0]) * lv); c.height = Math.ceil((b[3] - b[1]) * lv); const g = c.getContext('2d'); g.scale(lv, lv); g.translate(-b[0], -b[1]); draw(g); s = { c, b }; this.cache.set(k, s); }
      return s;
    }
    put(s, x, y) { this.g.drawImage(s.c, x + s.b[0], y + s.b[1], s.b[2] - s.b[0], s.b[3] - s.b[1]); }
    seen(x, y, m) { const p = this.toScreen(x, y); return p[0] > -m && p[1] > -m && p[0] < this.w + m && p[1] < this.h + m * 1.3; }
    bounds(w, d, h) { return [-d * W - 40, -h - 70, w * W + 55, (w + d) * H + 40]; }

    draw(dt, speed) {
      const g = this.g, S = this.sim.S, T = this.sim.T, cam = this.cam; this.time += dt;
      if (this.fly) { const k = Math.min(1, dt * 4); cam.x += (this.fly.x - cam.x) * k; cam.y += (this.fly.y - cam.y) * k; if (Math.hypot(this.fly.x - cam.x, this.fly.y - cam.y) < .05) this.fly = null; }
      const c = P(cam.x, cam.y), k = cam.z * this.dpr; g.setTransform(1, 0, 0, 1, 0, 0);
      const wx = this.sim.weather(S.day), night = S.phase === 'night', dark = night ? Math.min(1, Math.min(S.t / 1.6, (Sim.NIGHT - S.t) / 1.2)) : Math.max(0, (S.t - 50) / 10) * .45, lit = night || S.t > 53;
      g.fillStyle = wx === 'rain' ? '#2b93a5' : '#17a9b8'; g.fillRect(0, 0, this.cv.width, this.cv.height);
      g.setTransform(k, 0, 0, k, this.cv.width / 2 - c[0] * k, this.cv.height / 2 - c[1] * k);
      this.sea(g); this.ground(g);
      const list = [];
      for (const o of scenery) if (this.seen(o.x, o.y, 170 * cam.z)) list.push([o.key, 0, o]);
      for (const id in D.PLACES) { const L = D.PLACES[id]; if (this.seen(L.x + L.w / 2, L.y + L.d / 2, 330 * cam.z)) list.push([Math.min(L.x + L.y + L.d, L.y + L.x + L.w) - .05, 1, id, L]); }
      for (const id in D.LOTS) { const L = D.LOTS[id]; if (this.seen(L.x + L.w / 2, L.y + L.d / 2, 300 * cam.z)) list.push([Math.min(L.x + L.y + L.d, L.y + L.x + L.w) - .05, 2, id, L]); }
      for (const w of T.walkers) if (this.seen(w.x, w.y, 50 * cam.z)) list.push([w.x + w.y, 3, w]);
      this.cars.forEach(v => { this.drive(v, this.calm.matches ? 0 : Math.min(dt * Math.min(speed, 3), .1)); const x = v.ax ? v.p : v.lane, y = v.ax ? v.lane : v.p; if (this.seen(x, y, 90 * cam.z)) list.push([x + y + .8, 4, v, x, y]); });
      this.walkOwner(dt * Math.max(.0, Math.min(speed, 8)), list);
      list.sort((a, b) => a[0] - b[0]);
      for (const e of list) this.item(g, e, S, T, lit, wx);
      this.gull(g, dt); this.weatherFx(g, wx, dark, lit);
      this.floats(g, dt, T);
    }
    sea(g) { g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 3; g.lineCap = 'round'; const t = this.calm.matches ? 0 : this.time; g.beginPath(); for (let i = 0; i < 90; i++) { const a = (i * 137.5) % 360 * Math.PI / 180, r = 26 + (i * 7.3) % 26, x = N / 2 + Math.cos(a) * r * 1.05, y = N / 2 + Math.sin(a) * r * 1.05; if (x > -2 && x < N + 2 && y > -2 && y < N + 2) continue; const p = P(x, y), o = Math.sin(t * .7 + i) * 9; g.moveTo(p[0] + o, p[1]); g.lineTo(p[0] + o + 26 + i % 4 * 9, p[1]); } g.stroke(); }
    ground(g) {
      const E = .9; ell(g, 0, N * H + 12, 0, 0, '#000');
      poly(g, [P(-E - .6, -E - .6, -44), P(N + E + .8, -E - .6, -44), P(N + E + .8, N + E + .8, -44), P(-E - .6, N + E + .8, -44)], 'rgba(255,255,255,.22)');
      for (const r of [13, 27]) { box(g, r, -14, 2, N + 28, -8, 0, '#8a86ad', '#6f6a94', '#5a557d'); box(g, -14, r, N + 28, 2, -8, 0, '#8a86ad', '#6f6a94', '#5a557d'); }
      box(g, -E, -E, N + 2 * E, N + 2 * E, -40, 0, '#f3d9a0', '#d9a869', '#b9854b'); box(g, -E, -E, N + 2 * E, N + 2 * E, -9, 0, '#f3d9a0', '#eec98a', '#d3a765');
      flat(g, 0, 0, N, N, '#86d86a');
      g.strokeStyle = '#6cc354'; g.lineWidth = 2; g.beginPath(); for (const [x, y, r] of tufts) { const p = P(x, y); g.moveTo(p[0], p[1]); g.lineTo(p[0] - 2, p[1] - 5); g.moveTo(p[0] + 3, p[1]); g.lineTo(p[0] + 5, p[1] - 4 - r * 2); } g.stroke();
      for (const r of [12, 26]) { flat(g, r, 0, 4, N, '#f4e3c9'); flat(g, 0, r, N, 4, '#f4e3c9'); }
      g.strokeStyle = '#e0c9a4'; g.lineWidth = 1.2; g.beginPath(); for (const r of [12, 15, 26, 29]) for (let i = 0; i <= N; i++) { let a = P(r, i), b = P(r + 1, i); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); a = P(i, r); b = P(i, r + 1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke();
      for (const r of [13, 27]) { flat(g, r, 0, 2, N, '#6f6a94'); flat(g, 0, r, N, 2, '#6f6a94'); }
      for (const r of [14, 28]) for (let i = -12; i < N + 12; i += 1.6) { const q = i % 14; if ([12, 13, 14, 15, 26, 27, 28, 29].some(v => i > v - 1 && i < v + 1)) continue; flat(g, r - .06, i, .12, .8, '#ffe28a'); flat(g, i, r - .06, .8, .12, '#ffe28a'); }
      for (const r of [13, 27]) for (const c of [12, 15, 26, 29]) for (let i = 0; i < 5; i++) { flat(g, r + .1 + i * .39, c + .1, .22, .8, '#f4f1fa'); flat(g, c + .1, r + .1 + i * .39, .8, .22, '#f4f1fa'); }
      flat(g, 16, 20.4, 4.2, 5.6, '#f4e3c9'); flat(g, 16.3, 20.7, 3.6, 5, '#ead3ae');
    }
    drive(v, dt) {
      const dir = Math.sign(v.v); let stop = false;
      for (const w of this.sim.T.walkers) { const x = v.ax ? w.x : w.y, y = v.ax ? w.y : w.x, a = (x - (v.p + (dir > 0 ? 2.4 : 0))) * dir; if (a > 0 && a < 1.3 && y > v.lane - .3 && y < v.lane + 1.1) { stop = true; break; } }
      v.s = (v.s === undefined ? 1 : v.s) + ((stop ? 0 : 1) - v.s) * Math.min(1, dt * 5); v.p += v.v * v.s * dt; if (v.p > N + 13) v.p = -13; if (v.p < -13) v.p = N + 13;
    }
    walkOwner(dt, list) { // the owner walks from home to today's place and back
      const S = this.sim.S, a = S.act; if (!a) return;
      const at = a.k === 'rest' ? 'home' : a.k === 'shop' ? a.id : a.k === 'meet' ? D.DEALS[a.id].place : a.k === 'bank' ? 'bank' : D.STEPS[a.st].place || a.id;
      const goHome = S.phase === 'night' || (S.t > 40 && a.k !== 'shop'), target = goHome ? 'home' : at;
      if (!this.owner) { const h = this.sim.goal(at); this.owner = { x: h[0] + .5, y: h[1] + .5, ox: 0, oy: 0, sp: 3.2 }; }
      const w = this.owner; if (w.to !== target) { w.to = target; w.tx = undefined; }
      const F = this.sim.field(target), left = this.sim.follow(w, F, dt); w.there = left <= 0 && !w.moving; w.age = (w.age || 0) + dt;
      if (left > 60) w.to = null;
      const inside = w.there && (a.k === 'shop' && !goHome || target === 'home' && S.phase !== 'day' ); this.ownerIn = inside && a.k === 'shop' && !goHome;
      if (!inside) list.push([w.x + w.y + .01, 5, w]);
    }
    look(i) { return { shirt: SHIRTS[i % 12], skin: SKINS[i % 4], hair: HAIR[i % 5], style: ['short', 'long', 'short', 'bun'][i % 4] }; }
    item(g, e, S, T, lit, wx) {
      const kind = e[1];
      if (kind === 0) { const o = e[2], p = P(o.x, o.y); if (o.small) return this.put(this.sprite(o.spr, [-62, -80, 62, 40], o.draw), p[0], p[1]); const l = lit && o.night; return this.put(this.sprite(o.spr + (l ? 'n' : ''), this.bounds(...o.b), q => o.draw(q, l)), p[0], p[1]); }
      if (kind === 1) { const id = e[2], L = e[3], p = P(L.x, L.y); return this.put(this.sprite(id + (lit ? 'n' : ''), this.bounds(L.w, L.d, 150), q => place[id](q, L.w, L.d, lit)), p[0], p[1]); }
      if (kind === 2) return this.lot(g, e[2], e[3], S, T, lit);
      if (kind === 3) {
        const w = e[2], p = P(w.x, w.y), f = w.moving ? Math.floor(w.age * w.sp * 2.6) % 4 : 0, umb = wx === 'rain' ? ['#e8343f', '#3f7be8', '#ffd23f', '#8c4bb0'][w.look % 4] : '', cup = w.cup ? D.TYPES[w.shop].color : '';
        g.globalAlpha = Math.min(1, w.age * 2, w.st === 'out' ? Math.max(0, w.life) : 1);
        this.put(this.sprite(`p${w.look}${f}${w.left ? 1 : 0}${umb}${cup}`, [-20, -60, 20, 8], q => person(q, { ...this.look(w.look), frame: f, left: w.left, umb, cup })), p[0], p[1]); g.globalAlpha = 1;
        if (w.st === 'q' && w.wait > 5.5 || w.mood === 'bad' && w.st === 'out' && w.life > 1.5) { circ(g, p[0], p[1] - 46, 6, '#fff'); g.fillStyle = '#c21f3a'; g.font = '700 10px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText(w.mood === 'bad' ? '!' : '…', p[0], p[1] - 42.6); }
      }
      if (kind === 4) { const v = e[2], p = P(e[3], e[4]); return this.put(this.sprite('v' + v.kind + v.ax, [-95, -60, 95, 60], q => vehicle(q, v.kind, v.ax)), p[0], p[1]); }
      if (kind === 5) { const w = e[2], p = P(w.x, w.y), f = w.moving ? Math.floor(w.age * 8) % 4 : 0, b = this.calm.matches ? 0 : Math.sin(this.time * 3) * 2; this.put(this.sprite(`own${f}${w.left ? 1 : 0}`, [-20, -60, 20, 8], q => { q.scale(1.16, 1.16); person(q, { shirt: '#e8343f', skin: '#d99a6c', hair: '#4a2333', cap: '#ffd23f', frame: f, left: w.left }); }), p[0], p[1]); poly(g, [[p[0] - 7, p[1] - 56 + b], [p[0] + 7, p[1] - 56 + b], [p[0], p[1] - 47 + b]], '#e8343f'); }
    }
    lot(g, id, L, S, T, lit) {
      const p = P(L.x, L.y), s = S.shops.find(q => q.id === id), d = S.deals[id];
      if (!s) {
        const signed = d && d.state === 'signed', pr = signed && d.paid ? 1 - d.build / D.DEALS[id].build : -1, q = Math.round(pr * 8) / 8;
        if (!signed) return this.put(this.sprite('lot' + id, this.bounds(L.w, L.d, 40), c => { flat(c, 0, 0, L.w, L.d, '#9bdc7d'); for (let i = 0; i < 9; i++) { const a = P(.4 + (i * 1.37) % (L.w - .8), .4 + (i * .91) % (L.d - .8)); circ(c, a[0], a[1], 2.4, ['#fff', '#ffd23f', '#ff9fc0'][i % 3]); } }), p[0], p[1]);
        return this.put(this.sprite('site' + id + q, this.bounds(L.w, L.d, 90), c => site(c, L, q, D.TYPES[id].color)), p[0], p[1]);
      }
      const key = id + s.level + Object.keys(s.missing).join(''), r = T.shops[id], B = this.bounds(L.w, L.d, 130);
      this.put(this.sprite('b' + key + (lit ? 'n' : ''), B, c => shopBack(c, s, L, lit)), p[0], p[1]);
      if (r && r.open && S.phase === 'day') r.serv.forEach((v, i) => {
        if (v.who === 'owner' && !this.ownerIn) return;
        const pos = this.sim.slot(id, i), k = L.face === 'y' ? [pos[0], L.y + L.d - (id === 'stand' ? .8 : .02)] : [L.x + L.w - .02, pos[1]], q = P(k[0], k[1]), o = v.who === 'owner' ? { shirt: '#e8343f', skin: '#d99a6c', hair: '#4a2333', cap: '#ffd23f' } : (() => { const l = S.staff[v.who]; return l ? { shirt: l.look[0], skin: l.look[1], hair: l.look[2], style: l.look[3] } : this.look(1); })();
        const bob = v.cur && !this.calm.matches ? Math.abs(Math.sin(this.time * 7 + i)) * 1.6 : 0; this.put(this.sprite('s' + v.who + o.shirt, [-20, -60, 20, 8], c => person(c, { ...o, apron: true })), q[0], q[1] - bob);
      });
      this.put(this.sprite('f' + key, B, c => shopFront(c, s, L)), p[0], p[1]);
      const o = P(L.x + L.w / 2, L.y + L.d / 2);
      if (Object.keys(s.missing).length && !this.calm.matches) for (let i = 0; i < 4; i++) { const a = (this.time * .35 + i / 4) % 1; g.globalAlpha = .55 * (1 - a); circ(g, o[0] + Math.sin(i * 3 + this.time) * 9, o[1] - 76 - a * 70, 9 + a * 13, '#5c5670'); g.globalAlpha = 1; }
      if (r && S.phase === 'day') { const txt = !r.open ? r.why : r.stock <= 0 && S.t < 47 ? 'Sold out' : r.spilled && S.t - r.spilled < 2.5 ? 'Spill!' : ''; if (txt) this.tag(g, o[0], o[1] - (id === 'stand' ? 122 : 142), txt, r.open ? '#c21f3a' : '#1c2350'); }
    }
    tag(g, x, y, txt, bg) { g.font = '600 13px Fredoka,sans-serif'; const w = g.measureText(txt).width + 18; g.beginPath(); g.roundRect(x - w / 2, y - 12, w, 23, 11); g.fillStyle = bg; g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(txt, x, y + 4.5); }
    gull(g, dt) { if (this.calm.matches) return; for (const b of this.gulls) { b.a += dt * .12; const p = P(N / 2 + Math.cos(b.a) * (18 + b.r * .5), N / 2 + Math.sin(b.a) * (18 + b.r * .5), 170), f = Math.sin(this.time * 5 + b.r) * 4; line(g, [[p[0] - 10, p[1] - f], [p[0], p[1]], [p[0] + 10, p[1] - f]], '#fff', 2.6); } }
    weatherFx(g, wx, dark, lit) {
      const S = this.sim.S, w = this.cv.width, h = this.cv.height; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply';
      if (wx === 'cloud') { g.fillStyle = '#dfe5f2'; g.fillRect(0, 0, w, h); } if (wx === 'rain') { g.fillStyle = '#b4c3dd'; g.fillRect(0, 0, w, h); }
      if (S.phase === 'day' && S.t > 42) { g.globalAlpha = Math.min(1, (S.t - 42) / 12) * .8; g.fillStyle = '#ffc48a'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
      if (dark > 0) { g.globalAlpha = dark; g.fillStyle = '#4353a8'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
      g.restore();
      if (lit) { g.save(); g.globalCompositeOperation = 'lighter'; const s = this.sprite('glow', [-70, -70, 70, 70], q => { const a = q.createRadialGradient(0, 0, 2, 0, 0, 68); a.addColorStop(0, 'rgba(255,214,120,.55)'); a.addColorStop(1, 'rgba(255,190,90,0)'); q.fillStyle = a; q.fillRect(-70, -70, 140, 140); }); g.globalAlpha = Math.max(.25, dark); for (const l of lamps) if (this.seen(l[0], l[1], 120 * this.cam.z)) { const p = P(l[0], l[1]); this.put(s, p[0], p[1] - 44); } g.restore(); }
      if (wx === 'rain') { g.save(); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.strokeStyle = 'rgba(235,245,255,.5)'; g.lineWidth = 1.5; g.beginPath(); const t = this.calm.matches ? 0 : this.time * 620; for (let i = 0; i < 130; i++) { const x = (i * 97.3 + t * .22) % (this.w + 60) - 30, y = (i * 53.7 + t * (1 + i % 3 * .16)) % (this.h + 40) - 20; g.moveTo(x, y); g.lineTo(x + 3.4, y + 15); } g.stroke(); g.restore(); }
    }
    floats(g, dt, T) {
      for (const f of T.fx.splice(0)) if (this.fx.length < 46) this.fx.push(f);
      g.textAlign = 'center'; g.font = '600 14px Fredoka,sans-serif'; g.lineWidth = 4; g.lineJoin = 'round';
      this.fx = this.fx.filter(f => (f.t += dt * (f.bad ? .55 : .95)) < 1);
      for (const f of this.fx) { const p = P(f.x, f.y); g.globalAlpha = Math.min(1, (1 - f.t) * 2.5); g.strokeStyle = f.bad ? '#c21f3a' : '#1c2350'; g.fillStyle = f.bad ? '#fff' : '#ffe28a'; const y = p[1] - 50 - f.t * 28; g.strokeText(f.txt, p[0], y); g.fillText(f.txt, p[0], y); } g.globalAlpha = 1;
    }
    hit(sx, sy) { // what is under the finger
      let best = null; const at = (id, L, kind) => { const a = this.toScreen(L.x + L.w / 2, L.y + L.d / 2, 34), d = Math.hypot(a[0] - sx, (a[1] - sy) * 1.1); if (d < (Math.max(L.w, L.d) * W * .8) * this.cam.z && (!best || d < best.d)) best = { id, kind, d }; };
      for (const id in D.LOTS) at(id, D.LOTS[id], 'lot'); for (const id in D.PLACES) at(id, D.PLACES[id], 'place'); return best;
    }
  }
  root.View = View;
})(this);
