// Draws the town on a canvas. Reads the simulation, never changes it.
// town3.js takes the same drawings and makes solid shapes out of them. Then this canvas only holds names, signs and marks.
(function (root) {
  const D = root.DATA, N = D.N, W = 32, H = 16;
  const rec = { on: false, last: null }, still = f => { const k = [rec.on, rec.last]; rec.on = true; rec.last = null; try { f(); } finally { [rec.on, rec.last] = k; } }; // for town3.js: every point then remembers where it is in the town
  const P = (x, y, z) => { const p = [(x - y) * W, (x + y) * H - (z || 0)]; if (rec.on) { p.q = [x, y, z || 0]; rec.last = { p, q: p.q }; } return p; };
  let seed = 77; const rr = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const SHIRTS = ['#ffffff', '#ff9f1c', '#8ad1c2', '#f26ca7', '#b9e35a', '#8c4bb0', '#3f7be8', '#ffd23f', '#ff7a5c', '#5fc9b5', '#c9d6f2', '#2fa866'];
  const SKINS = ['#d99a6c', '#c98a5e', '#b97a50', '#e0a878'], HAIR = ['#2b1b2e', '#4a2333', '#2b1b2e', '#5a3a22', '#6b6b74'];

  function poly(g, ps, f) { if (g.pen3) return g.poly(ps, f); g.beginPath(); ps.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = f; g.fill(); }
  function box(g, x, y, dx, dy, z0, z1, t, l, r) {
    if (g.pen3) return g.box(x, y, dx, dy, z0, z1, t, l, r);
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
  const line = (g, pts, c, w) => { if (g.pen3) return g.line(pts, c, w); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };

  // ---- buildings: each draws from its own corner at (0,0) --------------
  function house(g, w, d, h, wall, roof, lit) {
    shadow(g, w, d); const wl = shade(wall, -.08), wr = shade(wall, -.24);
    box(g, 0, 0, w, d, 0, h, wall, wl, wr);
    const win = lit ? '#ffe28a' : '#bfe9f5';
    wallL(g, w * .16, w * .4, d, h * .38, h * .74, win); wallL(g, w * .6, w * .82, d, 0, h * .68, shade(roof, -.35));
    wallR(g, w, d * .25, d * .5, h * .38, h * .74, win); wallR(g, w, d * .62, d * .85, h * .38, h * .74, win);
    const o = .22, m = d / 2, z = h + 30; if (g.pen3) return g.roof(w, d, h, z, o, roof, shade(wall, -.15), shade(roof, -.3));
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
    if (g.pen3) return g.sign(face, w, d, u, z, txt, size, col, o);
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
  place.stop = (g, w, d) => { shadow(g, w, .8); box(g, 0, 0, w, .8, 0, 4, '#e6ebf5', '#c9d3e6', '#aab6cf'); for (const u of [.1, w - .2]) box(g, u, .1, .1, .1, 4, 44, '#3b4568', '#3b4568', '#2b2440'); box(g, .3, .2, w - .6, .3, 12, 15, '#d98a45', '#b5713d', '#8c5029'); box(g, -.1, -.05, w + .2, 1, 44, 49, '#ffd23f', '#e8343f', '#b82848'); };
  place.market = (g, w, d, lit) => { shadow(g, w, d); box(g, 0, 0, w, d, 0, 48, '#fff3d6', '#8fd3c8', '#64ada2'); for (let i = 0; i < 5; i++) { wallL(g, .35 + i * 1.5, 1.45 + i * 1.5, d, 0, 32, lit ? '#ffe28a' : '#3a5a66'); for (let k = 0; k < 3; k++) wallL(g, .45 + i * 1.5 + k * .32, .7 + i * 1.5 + k * .32, d + .01, 8, 17, ['#e8343f', '#ffd23f', '#7ccf6b'][(i + k) % 3]); } for (let i = 0; i < 4; i++) box(g, i * w / 4 - .05, -.1, w / 8 + .1, d + .3, 48, 58, '#ff8f7a', '#e8503f', '#b83a30'); for (let i = 0; i < 4; i++) box(g, (i + .5) * w / 4, -.1, w / 8, d + .3, 48, 58, '#fff6e6', '#eadfcb', '#cfc2aa'); };
  place.mall = (g, w, d, lit) => { shadow(g, w, d); box(g, 0, 0, w, d, 0, 92, '#fff', '#dfe8fb', '#b3c4e8'); for (let i = 0; i < 6; i++) wallL(g, .3 + i * 1.45, 1.5 + i * 1.45, d, 10, 62, lit ? '#ffe9a0' : '#9fdcf0'); for (let i = 0; i < 3; i++) wallR(g, w, .3 + i * 1.4, 1.4 + i * 1.4, 10, 62, lit ? '#ffe9a0' : '#7fbfe0'); box(g, -.12, -.12, w + .24, d + .24, 92, 102, '#7a8ff0', '#5a6fd8', '#4053b0'); sign(g, 'y', w, d, w / 2, 70, 'MALL', 24, '#d6457c', .02); };
  place.light = (g, w, d, lit) => { shadow(g, w, d); const p = P(w / 2, d / 2); poly(g, [[p[0] - 24, p[1] + 6], [p[0] + 24, p[1] + 6], [p[0] + 15, p[1] - 118], [p[0] - 15, p[1] - 118]], '#fff'); for (let i = 0; i < 3; i++) { const a = p[1] - 12 - i * 40, k = 22 - i * 3; poly(g, [[p[0] - k, a], [p[0] + k, a], [p[0] + k - 2, a - 19], [p[0] - k + 2, a - 19]], '#e8343f'); } poly(g, [[p[0] + 7, p[1] + 6], [p[0] + 24, p[1] + 6], [p[0] + 15, p[1] - 118], [p[0] + 4, p[1] - 118]], 'rgba(27,42,80,.14)'); g.fillStyle = lit ? '#fff3a0' : '#bfe9f5'; g.fillRect(p[0] - 11, p[1] - 138, 22, 20); poly(g, [[p[0] - 16, p[1] - 138], [p[0] + 16, p[1] - 138], [p[0], p[1] - 154]], '#c21f3a'); };
  const placeDraw = id => place[id] || ((L) => L.stop ? place.stop : L.tall ? (g, w, d, lit) => tower(g, w, d, L.tall, L.wall, L.roof, lit) : (g, w, d, lit) => house(g, w, d, 48, L.wall, L.roof, lit))(D.PLACES[id]);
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
  Object.assign(ROOF, {
    grill: (g, x, y) => { for (const k of [-13, 0, 13]) { line(g, [[x + k - 8, y - 2], [x + k + 8, y - 44]], '#c9924f', 3); for (let i = 0; i < 4; i++) circ(g, x + k - 3 + i * 3.4, y - 14 - i * 9, 6.4, i % 2 ? '#e8743f' : '#8f3c1f'); } },
    fish: (g, x, y) => { ell(g, x, y - 17, 27, 13, '#5fc4e0'); ell(g, x, y - 13, 22, 7, '#c9eef8'); poly(g, [[x + 22, y - 17], [x + 40, y - 31], [x + 40, y - 3]], '#3a9cc0'); circ(g, x - 14, y - 20, 4, '#fff'); circ(g, x - 15, y - 20, 2, '#1c2350'); poly(g, [[x - 4, y - 28], [x + 10, y - 37], [x + 9, y - 27]], '#3a9cc0'); },
    carinderia: (g, x, y) => { for (const [k, c] of [[-20, '#d9443a'], [2, '#e0a51f'], [24, '#4f9b3c']]) { poly(g, [[x + k - 11, y - 17], [x + k + 11, y - 17], [x + k + 9, y], [x + k - 9, y]], '#c9d3e6'); ell(g, x + k, y - 17, 11, 5, c); } line(g, [[x - 14, y - 25], [x - 18, y - 36]], '#fff', 3); line(g, [[x + 4, y - 25], [x + 8, y - 38]], '#fff', 3); },
    ice: (g, x, y) => { poly(g, [[x - 22, y - 10], [x, y - 20], [x + 22, y - 10], [x, y]], '#e9fbff'); poly(g, [[x - 22, y - 36], [x, y - 26], [x, y], [x - 22, y - 10]], '#a8e4f4'); poly(g, [[x + 22, y - 36], [x, y - 26], [x, y], [x + 22, y - 10]], '#7acce6'); poly(g, [[x - 22, y - 36], [x, y - 46], [x + 22, y - 36], [x, y - 26]], '#f2fdff'); line(g, [[x - 15, y - 28], [x - 15, y - 17]], '#fff', 3); },
    wholesale: (g, x, y) => { for (const [a, b] of [[-24, 0], [2, 0], [-11, -20]]) { g.fillStyle = '#d9a463'; g.fillRect(x + a, y + b - 20, 24, 19); g.fillStyle = '#b98343'; g.fillRect(x + a + 16, y + b - 20, 8, 19); g.fillStyle = '#ffe9c2'; g.fillRect(x + a + 9, y + b - 20, 4, 19); } },
    coffee: (g, x, y) => { poly(g, [[x - 18, y - 32], [x + 14, y - 32], [x + 10, y - 2], [x - 14, y - 2]], '#fff'); ell(g, x - 2, y - 32, 16, 5, '#5a3320'); g.beginPath(); g.arc(x + 16, y - 19, 8, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 4.5; g.stroke(); line(g, [[x - 8, y - 42], [x - 5, y - 49], [x - 8, y - 56]], '#fff', 3); line(g, [[x + 3, y - 42], [x + 6, y - 49], [x + 3, y - 56]], '#fff', 3); },
    salon: (g, x, y) => { line(g, [[x - 16, y - 46], [x + 8, y - 14]], '#e6ebf5', 5); line(g, [[x + 16, y - 46], [x - 8, y - 14]], '#c9d3e6', 5); for (const k of [-12, 12]) { g.beginPath(); g.arc(x + k, y - 8, 8, 0, 7); g.strokeStyle = '#7a2350'; g.lineWidth = 5; g.stroke(); } },
    print: (g, x, y) => { g.fillStyle = '#fff'; g.fillRect(x - 12, y - 46, 24, 20); g.fillStyle = '#4a5578'; g.fillRect(x - 24, y - 30, 48, 20); g.fillStyle = '#343d5c'; g.fillRect(x - 24, y - 14, 48, 8); g.fillStyle = '#fff'; g.fillRect(x - 14, y - 14, 28, 16); g.fillStyle = '#3f7be8'; g.fillRect(x - 9, y - 9, 18, 3); g.fillRect(x - 9, y - 4, 12, 3); circ(g, x + 17, y - 24, 2.4, '#7ccf6b'); },
    pharmacy: (g, x, y) => { circ(g, x, y - 24, 24, '#fff'); g.fillStyle = '#24945a'; g.fillRect(x - 5.5, y - 40, 11, 32); g.fillRect(x - 16, y - 29.5, 32, 11); },
    hub: (g, x, y) => { circ(g, x - 17, y - 7, 8, '#2b2440'); circ(g, x + 19, y - 7, 8, '#2b2440'); circ(g, x - 17, y - 7, 3, '#fff'); circ(g, x + 19, y - 7, 3, '#fff'); line(g, [[x - 16, y - 14], [x + 6, y - 14], [x + 15, y - 34], [x + 21, y - 10]], '#e8343f', 7); g.fillStyle = '#ffd23f'; g.fillRect(x - 28, y - 40, 23, 22); g.fillStyle = '#c98a10'; g.fillRect(x - 10, y - 40, 5, 22); },
    gifts: (g, x, y) => { g.fillStyle = '#ffd23f'; g.fillRect(x - 20, y - 32, 40, 32); g.fillStyle = '#e0a51f'; g.fillRect(x + 8, y - 32, 12, 32); g.fillStyle = '#e8343f'; g.fillRect(x - 4, y - 32, 8, 32); g.fillRect(x - 23, y - 38, 46, 8); ell(g, x - 9, y - 43, 9, 5, '#e8343f'); ell(g, x + 9, y - 43, 9, 5, '#e8343f'); },
    seafood: (g, x, y) => { ell(g, x, y - 16, 18, 13, '#ff6a4d'); ell(g, x, y - 20, 14, 7, '#ff8f7a'); for (const k of [-1, 1]) { line(g, [[x + k * 14, y - 20], [x + k * 27, y - 32]], '#e8503f', 5); circ(g, x + k * 29, y - 38, 9, '#ff6a4d'); poly(g, [[x + k * 29, y - 38], [x + k * 25, y - 50], [x + k * 35, y - 49]], '#d9443a'); line(g, [[x + k * 13, y - 10], [x + k * 25, y - 2]], '#e8503f', 3.5); circ(g, x + k * 6, y - 30, 3, '#1c2350'); } },
    boats: (g, x, y) => { line(g, [[x, y - 12], [x, y - 58]], '#8c5029', 4); poly(g, [[x + 3, y - 56], [x + 29, y - 18], [x + 3, y - 18]], '#ffd23f'); poly(g, [[x - 3, y - 50], [x - 21, y - 18], [x - 3, y - 18]], '#fff'); poly(g, [[x - 32, y - 13], [x + 32, y - 13], [x + 20, y], [x - 21, y]], '#e8343f'); },
    inn: (g, x, y) => { g.fillStyle = '#8c5029'; g.fillRect(x - 29, y - 32, 5, 32); g.fillRect(x + 25, y - 20, 5, 20); g.fillStyle = '#3f7be8'; g.fillRect(x - 25, y - 18, 51, 11); g.fillStyle = '#2f6fd6'; g.fillRect(x - 25, y - 8, 51, 5); ell(g, x - 15, y - 21, 9, 6, '#fff'); },
    resort: (g, x, y) => { line(g, [[x, y], [x, y - 60]], '#fff', 5); g.beginPath(); g.arc(x, y - 44, 42, Math.PI, 0); g.fillStyle = '#ffd23f'; g.fill(); for (const [a, b] of [[Math.PI * 1.2, Math.PI * 1.4], [Math.PI * 1.6, Math.PI * 1.8]]) { g.beginPath(); g.moveTo(x, y - 44); g.arc(x, y - 44, 42, a, b); g.closePath(); g.fillStyle = '#e8343f'; g.fill(); } circ(g, x + 34, y - 8, 9, '#fff'); poly(g, [[x + 27, y - 11], [x + 41, y - 11], [x + 38, y - 4], [x + 30, y - 4]], '#e8343f'); },
  });
  Object.assign(ROOF, {
    waste: (g, x, y) => { poly(g, [[x - 17, y - 34], [x + 17, y - 34], [x + 13, y], [x - 13, y]], '#2fa866'); poly(g, [[x + 6, y - 34], [x + 17, y - 34], [x + 13, y], [x + 5, y]], '#1b7447'); g.fillStyle = '#24945a'; g.beginPath(); g.roundRect(x - 21, y - 42, 42, 9, 4); g.fill(); g.fillRect(x - 6, y - 47, 12, 6); for (const k of [-7, 0, 7]) line(g, [[x + k, y - 28], [x + k * .8, y - 6]], '#d6f0e2', 2.6); },
    fastfood: (g, x, y) => { g.beginPath(); g.arc(x, y - 24, 27, Math.PI, 0); g.fillStyle = '#eba24f'; g.fill(); for (const [a, b] of [[-13, -34], [-2, -42], [10, -36], [1, -31]]) ell(g, x + a, y + b, 2.6, 1.7, '#fff1cf'); g.fillStyle = '#7ccf6b'; g.fillRect(x - 29, y - 24, 58, 5); g.fillStyle = '#ffd23f'; poly(g, [[x - 27, y - 19], [x + 27, y - 19], [x + 10, y - 10], [x - 4, y - 19]], '#ffd23f'); g.fillStyle = '#7a3b1d'; g.beginPath(); g.roundRect(x - 27, y - 18, 54, 8, 4); g.fill(); g.fillStyle = '#d98a45'; g.beginPath(); g.roundRect(x - 25, y - 9, 50, 10, 5); g.fill(); },
    agency: (g, x, y) => { const sh = k => { g.beginPath(); g.moveTo(x, y - 54 * k - (1 - k) * 26); g.quadraticCurveTo(x + 14 * k, y - 47 * k - (1 - k) * 26, x + 23 * k, y - 46 * k - (1 - k) * 26); g.quadraticCurveTo(x + 24 * k, y - 14 * k - (1 - k) * 26, x, y - (1 - k) * 26); g.quadraticCurveTo(x - 24 * k, y - 14 * k - (1 - k) * 26, x - 23 * k, y - 46 * k - (1 - k) * 26); g.quadraticCurveTo(x - 14 * k, y - 47 * k - (1 - k) * 26, x, y - 54 * k - (1 - k) * 26); }; sh(1); g.fillStyle = '#ffd23f'; g.fill(); sh(.8); g.fillStyle = '#2f4f8f'; g.fill(); line(g, [[x - 9, y - 27], [x - 2, y - 19], [x + 10, y - 35]], '#fff', 5); },
    power: (g, x, y) => { line(g, [[x - 20, y], [x - 5, y - 84], [x + 5, y - 84], [x + 20, y]], '#aab6cc', 5); for (const h of [14, 32, 50, 68]) line(g, [[x - 18 + h * .18, y - h], [x + 18 - h * .18, y - h - 10]], '#8b95a3', 3); for (const [h, k] of [[70, 34], [50, 27]]) { line(g, [[x - k, y - h], [x + k, y - h]], '#5f6b78', 5); circ(g, x - k + 2, y - h + 6, 4, '#ffd23f'); circ(g, x + k - 2, y - h + 6, 4, '#ffd23f'); } poly(g, [[x + 6, y - 46], [x - 12, y - 18], [x - 1, y - 18], [x - 6, y + 4], [x + 13, y - 26], [x + 2, y - 26]], '#ffd23f'); },
    eggs: (g, x, y) => { ell(g, x, y - 5, 29, 9, '#b98343'); ell(g, x, y - 9, 25, 7, '#8c5029'); for (const [a, b] of [[-14, -16], [0, -20], [14, -16]]) { g.beginPath(); g.ellipse(x + a, y + b, 9, 12, 0, 0, 7); g.fillStyle = a ? '#f3dcc0' : '#fff6e6'; g.fill(); } },
    gym: (g, x, y) => { line(g, [[x - 30, y - 22], [x + 30, y - 22]], '#e6ebf5', 6); for (const [k, h, c] of [[-26, 34, '#2b2440'], [-16, 24, '#e8343f'], [16, 24, '#e8343f'], [26, 34, '#2b2440']]) { g.fillStyle = c; g.beginPath(); g.roundRect(x + k - 4, y - 22 - h / 2, 8, h, 3); g.fill(); } },
    garments: (g, x, y) => { poly(g, [[x - 12, y - 44], [x + 12, y - 44], [x + 28, y - 32], [x + 20, y - 21], [x + 14, y - 26], [x + 14, y], [x - 14, y], [x - 14, y - 26], [x - 20, y - 21], [x - 28, y - 32]], '#fff'); poly(g, [[x + 4, y - 44], [x + 12, y - 44], [x + 28, y - 32], [x + 20, y - 21], [x + 14, y - 26], [x + 14, y], [x + 4, y]], '#d5deee'); g.beginPath(); g.arc(x, y - 44, 7, 0, Math.PI); g.fillStyle = '#8c4bb0'; g.fill(); },
    builder: (g, x, y) => { ell(g, x, y - 7, 29, 8, '#c98a10'); g.beginPath(); g.arc(x, y - 9, 21, Math.PI, 0); g.fillStyle = '#ffd23f'; g.fill(); g.beginPath(); g.arc(x, y - 9, 21, -1.1, 0); g.lineTo(x, y - 9); g.fillStyle = '#e0a51f'; g.fill(); line(g, [[x - 2, y - 30], [x - 2, y - 10]], '#fff3c2', 6); },
    clinic: (g, x, y) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - 22, y - 46, 44, 44, 8); g.fill(); g.fillStyle = '#e8343f'; g.fillRect(x - 6, y - 40, 12, 32); g.fillRect(x - 16, y - 30, 32, 12); },
    trucks: (g, x, y) => { g.fillStyle = '#ffd23f'; g.fillRect(x - 32, y - 38, 40, 29); g.fillStyle = '#c98a10'; g.fillRect(x + 1, y - 38, 7, 29); g.fillStyle = '#e8343f'; g.beginPath(); g.roundRect(x + 10, y - 28, 21, 19, 4); g.fill(); g.fillStyle = '#bfe9f5'; g.fillRect(x + 18, y - 25, 9, 8); for (const k of [-21, -4, 20]) { circ(g, x + k, y - 6, 7, '#2b2440'); circ(g, x + k, y - 6, 2.6, '#cfd8ea'); } },
    dining: (g, x, y) => { ell(g, x, y - 5, 28, 9, '#e6ebf5'); g.beginPath(); g.arc(x, y - 8, 21, Math.PI, 0); g.fillStyle = '#f4f7fc'; g.fill(); g.beginPath(); g.arc(x, y - 8, 21, -1.1, 0); g.lineTo(x, y - 8); g.fillStyle = '#c9d3e6'; g.fill(); circ(g, x, y - 32, 4, '#ffd23f'); },
    calls: (g, x, y) => { g.beginPath(); g.arc(x, y - 20, 20, Math.PI, 0); g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.stroke(); for (const k of [-1, 1]) { g.fillStyle = '#2b2440'; g.beginPath(); g.roundRect(x + k * 20 - 6, y - 24, 12, 19, 5); g.fill(); } line(g, [[x - 18, y - 6], [x - 6, y + 2], [x + 3, y + 1]], '#2b2440', 4); },
    studio: (g, x, y) => { g.fillStyle = '#2b2440'; g.fillRect(x - 27, y - 42, 54, 34); g.fillStyle = '#7ff0dc'; g.fillRect(x - 23, y - 38, 46, 26); line(g, [[x - 8, y - 32], [x - 15, y - 25], [x - 8, y - 18]], '#12605f', 4); line(g, [[x + 8, y - 32], [x + 15, y - 25], [x + 8, y - 18]], '#12605f', 4); g.fillStyle = '#4a5578'; g.fillRect(x - 5, y - 8, 10, 7); g.fillRect(x - 14, y - 2, 28, 4); },
    app: (g, x, y) => { g.fillStyle = '#22263a'; g.beginPath(); g.roundRect(x - 16, y - 58, 32, 58, 6); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 12, y - 52, 24, 44); g.fillStyle = '#c44a72'; g.beginPath(); g.moveTo(x - 9, y - 34); g.lineTo(x + 9, y - 34); g.lineTo(x + 7, y - 15); g.lineTo(x - 7, y - 15); g.closePath(); g.fill(); g.beginPath(); g.arc(x, y - 35, 5, Math.PI, 0); g.strokeStyle = '#c44a72'; g.lineWidth = 3; g.stroke(); },
    hotel: (g, x, y) => { g.font = '34px "Titan One",Fredoka,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#8c5a08'; g.fillText('HOTEL', x + 2, y - 8); g.fillStyle = '#ffe28a'; g.fillText('HOTEL', x, y - 11); for (const k of [-44, 44]) line(g, [[x + k, y - 6], [x + k, y + 3]], '#8c5a08', 4); },
    servers: (g, x, y) => { for (const k of [-24, 0, 24]) { g.fillStyle = '#2b3350'; g.fillRect(x + k - 10, y - 44, 20, 44); g.fillStyle = '#4a5578'; g.fillRect(x + k - 7, y - 40, 14, 9); g.fillRect(x + k - 7, y - 27, 14, 9); g.fillRect(x + k - 7, y - 14, 14, 9); for (let i = 0; i < 3; i++) circ(g, x + k + 4, y - 35.5 + i * 13, 2, i % 2 ? '#ffd23f' : '#7ccf6b'); } },
  });
  const STALL = { // the five first businesses share a frame and differ in colour, sign and what is on the counter
    stand: { c: '#e8343f', d: '#b01f33', sign: 'PALAMIG', big: 'COLDEST' }, fishball: { c: '#f2a01f', d: '#b5710a', sign: 'FISHBALL', big: 'HOT!' }, sarisari: { c: '#3f7be8', d: '#2653ab', sign: 'SARI-SARI', big: 'OPEN' }, barber: { c: '#1ba39a', d: '#0f716b', sign: 'BARBER', big: 'SHARP' }, phonefix: { c: '#8c4bb0', d: '#5f2c7d', sign: 'PHONE FIX', big: 'FAST FIX' },
  };
  for (const k in D.START) if (D.START[k].stall) STALL[k] = D.START[k].stall;
  function counter(g, type, w, d, s) { // what you start with. A better machine takes the place of the first one
    const F = !!s.gear.fast, A = !!(s.fork || {}).auto;
    const X = root.Models, a = (D.START[type] || {}).pic, [p1, p2] = X.FIRST[type] || [a, a]; if (!F) X.draw(g, p1, .5, false, .42, d - .3, 21); if (type === 'barber') X.draw(g, p2, .8, false, A ? w + .2 : w - .5, A ? d + .1 : d - .3, A ? 0 : 21); else if (!A) X.draw(g, p2, .5, false, w - .5, d - .3, 21);
    if (type === 'sarisari') for (let i = 0; i < 8; i++) { const u = .15 + i * (w - .3) / 7; poly(g, [P(u, d - .1, 58), P(u + .16, d - .1, 58), P(u + .16, d - .1, 70), P(u, d - .1, 70)], ['#e8343f', '#ffd23f', '#ffffff', '#2fa866'][i % 4]); }
  }
  function field(g, s, L, lit) { // a solar farm is rows of panels and one small hut
    const { w, d } = L, n = s.gear.big ? 4 : 3; shadow(g, w, d); flat(g, 0, 0, w, d, '#cfe08a'); flat(g, .12, .12, w - .24, d - .24, '#b9d36c');
    for (let r = 0; r < n; r++) { const y = .4 + r * (d - 1.5) / n; for (let i = 0; i < 4; i++) { const x = .35 + i * (w - .6) / 4, q = (w - .6) / 4 - .16; line(g, [P(x + q / 2, y + .5), P(x + q / 2, y + .5, 13)], '#7a86a5', 3); poly(g, [P(x, y, 32), P(x + q, y, 32), P(x + q, y + .78, 9), P(x, y + .78, 9)], '#dfe6f2'); poly(g, [P(x + .06, y + .05, 31), P(x + q - .06, y + .05, 31), P(x + q - .06, y + .73, 11), P(x + .06, y + .73, 11)], (i + r) % 2 ? '#2b4fa8' : '#3560c4'); line(g, [P(x + q / 2, y + .05, 31), P(x + q / 2, y + .73, 11)], '#8fb0f5', 1.4); line(g, [P(x + .06, y + .39, 21), P(x + q - .06, y + .39, 21)], '#8fb0f5', 1.4); } }
    box(g, .3, d - 1.05, 1.25, .8, 0, 40, '#f4f7fc', '#fff', '#c9d3e6'); wallL(g, .5, .95, d - .24, 0, 26, '#2f6fd6'); wallL(g, 1.08, 1.4, d - .24, 12, 26, lit ? '#ffe28a' : '#bfe9f5'); const p = P(.92, d - .65, 46); circ(g, p[0], p[1] - 10, 9, '#ffd23f'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(g, [[p[0] + Math.cos(a) * 11, p[1] - 10 + Math.sin(a) * 11], [p[0] + Math.cos(a) * 15, p[1] - 10 + Math.sin(a) * 15]], '#ffd23f', 3); }
  }
  const stall = s => !!STALL[s.type] && !s.fl; // a cart, until it gets a real building
  const upOf = s => (s.fl || 0) * 15 + (s.size || 0) * 4; // how much a business has grown, in height
  function board2(g, x, y, text, c) { // letters on the roof, for what started as a cart
    g.font = '17px "Titan One",Fredoka,sans-serif'; const w = g.measureText(text).width / 2 + 10; for (const k of [-1, 1]) line(g, [[x + k * w * .6, y], [x + k * w * .6, y - 12]], '#3b4568', 3); poly(g, [[x - w, y - 38], [x + w, y - 38], [x + w, y - 11], [x - w, y - 11]], '#fff'); poly(g, [[x - w + 3, y - 35], [x + w - 3, y - 35], [x + w - 3, y - 14], [x - w + 3, y - 14]], c); g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(text, x, y - 18.5);
  }
  function vacant(g, L) { // an empty lot with a fence and a board
    const { w, d } = L; flat(g, 0, 0, w, d, '#d8c79a'); flat(g, .2, .2, w - .4, d - .4, '#cbb986'); for (let i = 0; i < 9; i++) { const a = P(.4 + (i * 1.37) % (w - .8), .4 + (i * .91) % (d - .8)); line(g, [[a[0], a[1]], [a[0] - 3, a[1] - 7]], '#7fa84f', 2); line(g, [[a[0], a[1]], [a[0] + 3, a[1] - 6]], '#94bd5e', 2); }
    for (const [a, b] of [[[.1, .1], [w - .1, .1]], [[.1, .1], [.1, d - .1]], [[w - .1, .1], [w - .1, d - .1]], [[.1, d - .1], [w - .1, d - .1]]]) { for (const z of [7, 14]) line(g, [P(a[0], a[1], z), P(b[0], b[1], z)], '#f4ead2', 2.5); for (let i = 0; i < 5; i++) { const x = a[0] + (b[0] - a[0]) * i / 4, y = a[1] + (b[1] - a[1]) * i / 4; line(g, [P(x, y), P(x, y, 18)], '#e0d2b0', 3); } }
    const p = P(w / 2, d / 2); for (const k of [-20, 20]) line(g, [[p[0] + k, p[1]], [p[0] + k, p[1] - 28]], '#8c5029', 4); poly(g, [[p[0] - 33, p[1] - 52], [p[0] + 33, p[1] - 52], [p[0] + 33, p[1] - 24], [p[0] - 33, p[1] - 24]], '#fff'); g.font = '700 13px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#d92f3f'; g.fillText('FOR RENT', p[0], p[1] - 34);
  }
  function shopBack(g, s, L, lit) {
    if (s.type === 'solar') return field(g, s, L, lit);
    const { w, d, face } = L, t = D.TYPES[s.type], len = face === 'y' ? w : d, o = (u, k, z) => face === 'y' ? P(u, d + k, z) : P(w + k, d - u, z);
    const c = t.color, bad = Object.keys(s.missing).length;
    g.save(); if (bad) { const p = P(w / 2, d / 2); g.translate(p[0], p[1]); g.rotate(s.missing.fitout ? .06 : .025); g.translate(-p[0], -p[1]); }
    if (stall(s)) {
      for (let i = 0; i < Math.min(3, s.size || 0); i++) box(g, -.95, d - .75 - i * .8, .7, .55, 0, 20, i % 2 ? '#ffb457' : '#fff6e6', STALL[s.type].c, STALL[s.type].d); // more tables beside the cart
      shadow(g, w, d); flat(g, -.1, .3, w + .2, d - .2, '#e9d3b0');
      box(g, .2, .5, w - .4, .35, 0, 52, '#12908f', '#0f7a7c', '#0a5b60');
      for (const z of [24, 38]) { wallL(g, .4, w - .4, .87, z, z + 2, '#ffd9a0'); for (let i = 0; i < 6; i++) wallL(g, .5 + i * .36, .7 + i * .36, .88, z + 2, z + 11, ['#e8343f', '#ffd23f', '#fff', '#7ccf6b', '#ff8f3d', '#fff'][i]); }
      for (const [x, y] of [[.1, .5], [w - .1, .5]]) line(g, [P(x, y), P(x, y, 96)], '#0a5b60', 4);
    } else {
      shadow(g, w, d); const h = 74 + s.level * 6 + (t.tall || 0) + upOf(s);
      box(g, 0, 0, w, d, 0, h, shade(c, .25), shade(c, .72), shade(c, .45));
      poly(g, [o(.25, .01, 20), o(len - .9, .01, 20), o(len - .9, .01, 62), o(.25, .01, 62)], lit ? '#ffe28a' : '#4b3a5c');
      poly(g, [o(.35, .015, 34), o(len - 1, .015, 34), o(len - 1, .015, 36), o(.35, .015, 36)], '#e9d3b0');
      for (let i = 0; i < Math.floor((len - 1.4) / .34); i++) poly(g, [o(.42 + i * .34, .015, 36), o(.62 + i * .34, .015, 36), o(.62 + i * .34, .015, 44), o(.42 + i * .34, .015, 44)], s.missing.supply ? '#4b3a5c' : ['#e8343f', '#fff', '#ffd23f', '#5fc9b5'][i % 4]);
      poly(g, [o(len - .75, .01, 0), o(len - .2, .01, 0), o(len - .2, .01, 45), o(len - .75, .01, 45)], shade(c, -.35));
      for (let z = 96; z < h - 16; z += 26) for (let u = .4; u < w - .5; u += .85) { wallL(g, u, u + .5, d, z, z + 15, lit && (u * 7 + z) % 3 > 1 ? '#ffe28a' : '#d9f1fa'); if (u < d - .5) wallR(g, w, u, u + .5, z, z + 15, lit && (u * 5 + z) % 4 > 1 ? '#ffe28a' : '#a9d6e8'); }
      box(g, -.08, -.08, w + .16, d + .16, h, h + 8, shade(c, .15), c, shade(c, -.25));
      const p = P(w / 2, d / 2, h + 8); if (ROOF[s.type]) ROOF[s.type](g, p[0], p[1]); else board2(g, p[0], p[1], STALL[s.type] ? STALL[s.type].sign : (t.tag || t.name).toUpperCase(), STALL[s.type] ? STALL[s.type].d : shade(c, -.35));
      if (s.fl > 4) { box(g, -.1, -.1, w + .2, d + .2, h - 9, h - 4, '#ffe28a', '#ffd23f', '#d9a51f'); for (const [x, y] of [[.1, .1], [w - .1, .1]]) { const q = P(x, y, h + 8), e = [q[0], q[1] - 30]; line(g, [q, e], '#fff', 3); poly(g, [e, [e[0] + 18, e[1] + 6], [e[0], e[1] + 12]], c); } } // a gold band and flags
    }
    if (s.missing.fitout) { line(g, [o(.3, .02, 18), o(len - 1, .02, 46)], '#a9744a', 6); line(g, [o(.3, .02, 46), o(len - 1, .02, 20)], '#a9744a', 6); }
    g.restore();
  }
  function shopFront(g, s, L) {
    if (s.type === 'solar') return;
    const { w, d, face } = L, t = D.TYPES[s.type], len = face === 'y' ? w : d, c = t.color, z = stall(s) ? 74 : 74 + s.level * 6;
    if (stall(s)) {
      box(g, .05, d - .55, w - .1, .5, 0, 21, '#ffb457', '#12908f', '#0c6f72'); wallL(g, .25, w - .25, d - .045, 4, 16, '#0f7a7c'); sign(g, 'y', w, d, w / 2, 6, STALL[s.type].sign, s.type === 'stand' ? 10 : 9, '#fff6e6', -.04);
      counter(g, s.type, w, d, s);
      for (const [x, y] of [[.05, d - .05], [w - .05, d - .05]]) line(g, [P(x, y), P(x, y, 80)], '#0a5b60', 4);
      const n = 8, r0 = .35; for (let i = 0; i < n; i++) { const u = -.2 + i * (w + .4) / n, v = u + (w + .4) / n, col = i % 2 ? '#fff6e6' : STALL[s.type].c; poly(g, [P(u, r0, 102), P(v, r0, 102), P(v, d + .4, 80), P(u, d + .4, 80)], col); poly(g, [P(u, d + .4, 80), P(v, d + .4, 80), P(v, d + .4, 73), P(u, d + .4, 73)], i % 2 ? '#d9cdb8' : STALL[s.type].d); }
      poly(g, [P(w + .2, r0, 102), P(w + .2, d + .4, 80), P(w + .2, d + .4, 73), P(w + .2, r0, 95)], STALL[s.type].d);
      if (s.gear.seen) { const p = P(w / 2, 1.1, g.pen3 ? 122 : 104); poly(g, [[p[0] - 40, p[1] - 40], [p[0] + 40, p[1] - 2], [p[0] + 40, p[1] + 22], [p[0] - 40, p[1] - 16]], '#ffd23f'); g.save(); g.transform(.894, .447, 0, 1, p[0], p[1] + 2); g.font = '15px "Titan One",Fredoka,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#c21f3a'; g.fillText(s.level > 1 ? STALL[s.type].big : STALL[s.type].sign, 0, 0); g.restore(); }
    } else {
      const f = face === 'y'; f ? box(g, .2, d, len - 1.15, .26, 0, 21, '#ffe9c2', shade(c, -.05), shade(c, -.3)) : box(g, w, .95, .26, len - 1.15, 0, 21, '#ffe9c2', shade(c, -.05), shade(c, -.3));
      awning(g, face, w, d, z - 5, c, '#fff6e6');
    }
  }
  // where each piece of equipment stands: [along the front, out from it, height, size, drawn behind the staff?]
  // where each thing stands: [x, y, height, size, turned]. See models.js
  const spotAt = (sim, L, k, s) => (root.Models.spots(sim, s, L)[k] || { at: [L.x + .45, L.y + L.d, 21, .5, false] }).at;
  function stuff(sim, s, L) { // everything that stands at a shop, from the back to the front
    const st = stall(s), A = root.Models.spots(sim, s, L), out = []; for (const k in A) { if (D.GEAR[s.type].some(x => x[0] === k) ? !s.gear[k] || st && k === 'seen' : ['auto', 'bulk'].includes(k) && !(((s.fork || {})[k] || (s.lv || {})[k]) && sim.stands(s, k))) continue; out.push({ k, ...A[k] }); }
    const far = x => x.at[0] + x.at[1] + (x.zone === 'roof' ? -9 : 0); return out.sort((a, b) => far(a) - far(b));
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

  // ---- scenery laid out once for each island --------------------------
  const HW = ['#ffe9c2', '#ffd1c2', '#d6f0e2', '#e6dcff', '#ffeeb0', '#d5e8ff'], HR = ['#d9583f', '#2f8f83', '#4b63b8', '#b0567d', '#c9793a', '#5b8a3c'];
  const boat = c => g => { ell(g, 4, 5, 40, 11, 'rgba(27,58,92,.2)'); poly(g, [[-36, -12], [36, -12], [24, 6], [-26, 6]], c); poly(g, [[-36, -12], [36, -12], [32, -6], [-33, -6]], '#fff'); line(g, [[-2, -12], [-2, -48]], '#8c5029', 3); poly(g, [[0, -46], [22, -16], [0, -16]], '#fff6e6'); line(g, [[-34, 8], [30, 8]], '#e2b277', 3); };
  Object.assign(TREE, { boat1: boat('#e8343f'), boat2: boat('#3f7be8'), boat3: boat('#2fa866'),
    parasol: g => { ell(g, 6, 3, 26, 9, 'rgba(27,58,92,.16)'); poly(g, [[8, -4], [30, 4], [24, 9], [2, 1]], '#fff'); line(g, [[0, 0], [0, -38]], '#fff', 3); g.beginPath(); g.ellipse(0, -34, 25, 17, 0, Math.PI, 0); g.fillStyle = '#ff6f7d'; g.fill(); g.beginPath(); g.moveTo(0, -51); g.ellipse(0, -34, 9, 17, 0, Math.PI, 0); g.fillStyle = '#fff'; g.fill(); },
    crate: g => { box(g, 0, 0, .6, .6, 0, 16, '#e2b277', '#c9924f', '#a87439'); box(g, .1, .1, .4, .4, 16, 27, '#8fd3e6', '#5fb4cf', '#3f93b0'); } });
  const LAND = {};
  function layout(dist, n0) {
    seed = n0; const scenery = [], lamps = [], tufts = [], wt = D.WATER[dist];
    const spots = Object.values(D.LOTS).concat(Object.values(D.PLACES)).filter(L => L.dist === dist).map(L => ({ ...L })); if (wt) spots.push({ ...wt, x: wt.x - .5, y: wt.y - .5 });
    const clear = (x, y, w, d, m) => x >= .3 && y >= .3 && x + w <= N - .3 && y + d <= N - .3 && spots.every(s => x + w + m < s.x || x > s.x + s.w + m || y + d + m < s.y || y > s.y + s.d + m);
    const onLand = (x, y, w, d) => { for (let i = Math.floor(x); i < x + w; i++) for (let j = Math.floor(y); j < y + d; j++) if (!D.inTown(i, j) || D.cell(i, j) !== 'land') return false; return true; };
    const small = (t, x, y, key) => scenery.push({ x, y, key: key || x + y, spr: t, small: true, draw: TREE[t] });
    if (dist === 'old') spots.push({ x: 16, y: 20.4, w: 4.2, d: 5.6 });
    const many = { old: 34, pier: 26, up: 30, coast: 15, city: 34 }[dist], tallK = { old: .18, pier: .08, up: .85, coast: 0, city: 1 }[dist];
    for (let tries = 0, n = 0; tries < 900 && n < many; tries++) {
      const w = 2.5 + rr() * .8, x = Math.round(rr() * 78) / 2, y = Math.round(rr() * 78) / 2; if (!onLand(x, y, w, w) || !clear(x, y, w, w, .55)) continue;
      const s = { x, y, w, d: w }; spots.push(s); const k = n++, tall = rr() < tallK, h = 74 + (k % 3) * 14 + (dist === 'up' ? (k * 7 % 5) * 17 : dist === 'city' ? 30 + (k * 7 % 6) * 24 : 0);
      scenery.push({ x, y, key: x + y + w - .05, spr: dist + 'h' + k, b: [w, w, tall ? h + 56 : 95], draw: (g, lit) => tall ? tower(g, w, w, h, dist === 'up' || dist === 'city' ? ['#e3e8f7', '#d5e8ff', '#fbe3ff', '#e8f7ee', '#fff3e0'][k % 5] : HW[k % 6], HR[k % 6], lit) : house(g, w, w, 38 + (k % 3) * 6, HW[(k + n0) % 6], HR[(k * 5 + n0) % 6], lit), night: true });
    }
    if (dist === 'old') { small('fountain', 18.1, 23.1, 41.5); for (const [x, y] of [[16.4, 21], [19.6, 21], [16.4, 25.2], [19.6, 25.2]]) small('tree2', x, y); small('bench', 17.6, 25.1); small('bench', 17.6, 20.9); }
    if (wt) [[33.5, 33], [37, 32.6], [40.6, 33.4], [33, 38], [38.6, 37], [41, 40.6]].forEach(([x, y], i) => small('boat' + (i % 3 + 1), x, y));
    const kinds = { old: ['tree', 'tree2', 'mango', 'bush', 'bush'], pier: ['tree2', 'palm', 'crate', 'bush', 'crate'], up: ['tree', 'tree2', 'bush', 'tree2', 'bench'], coast: ['palm', 'palm', 'parasol', 'palm', 'bush'], city: ['tree2', 'tree', 'tree2', 'bench', 'bush'] }[dist];
    for (let tries = 0, n = 0; tries < 3000 && n < (dist === 'up' ? 100 : 140); tries++) { const x = rr() * N, y = rr() * N; if (!onLand(x, y, .1, .1) || !clear(x - .3, y - .3, .6, .6, .1)) continue; const edge = Math.min(x, y, N - x, N - y) < 2; spots.push({ x: x - .3, y: y - .3, w: .6, d: .6 }); n++; small(edge && rr() < .7 ? 'palm' : kinds[Math.floor(rr() * 5)], x, y); }
    for (const a of [12.2, 15.8, 26.2, 29.8]) for (let b = 3; b < N; b += 6) { if ([12, 13, 14, 15, 26, 27, 28, 29].includes(b)) continue; const p = (a * 10 + b) % 2 < 1 ? [a, b] : [b, a]; small('lamp', p[0], p[1]); lamps.push(p); }
    for (let i = 0; i < 420; i++) { const x = rr() * N, y = rr() * N; if (D.cell(Math.floor(x), Math.floor(y)) === 'land' && !(wt && x > wt.x && y > wt.y)) tufts.push([x, y, rr()]); }
    LAND[dist] = { scenery, lamps, tufts };
  }
  Object.keys(D.DISTRICTS).forEach((k, i) => layout(k, 77 + i * 1303));
  const ISLES = Object.keys(D.DISTRICTS).sort((a, b) => D.DISTRICTS[a].ox + D.DISTRICTS[a].oy - D.DISTRICTS[b].ox - D.DISTRICTS[b].oy);
  // ---- countryside around the districts. Only to look at. World coordinates.
  // One mainland holds four of the five districts. The Pier is an island in the bay, reached over bridges.
  const X0 = -48, X1 = 126, Y0 = -120, Y1 = 126, XB = 56 + N;
  // sea: the sides that end in a beach. farm: fields and huts. town: suburbs
  const LANDS = [{ id: 'north', x: -48, y: -120, w: 146, d: 64, sea: 'nwe' }, { id: 'west', x: -48, y: -56, w: 48, d: 182, sea: 'ws', lake: [-26, 40, 9, 7] }, { id: 'pass', x: 0, y: -14, w: 42, d: 14, sea: 'e', town: .6 }, { id: 'shore', x: 42, y: -56, w: 14, d: 42, sea: 's', town: .8 },
    { id: 'bay', x: 0, y: 42, w: 42, d: 14, sea: 'e', town: .7 }, { id: 'south', x: 0, y: 56, w: 56, d: 70, sea: 's', town: .5, beach: [42, 55.1, 14, .9] }, { id: 'east', x: 98, y: 56, w: 28, d: 42, sea: 'ne', town: .8 }, { id: 'cape', x: 56, y: 98, w: 70, d: 28, sea: 'se', town: .5 }];
  const JOINED = { old: 'wns', up: 'wnse', coast: 'wn', city: 'wse', pier: '' }; // the sides of a district where the land goes on
  const PIECES = (() => { // from the back of the picture to the front
    const L = [...LANDS.map(l => ({ l, x: l.x, y: l.y, X: l.x + l.w, Y: l.y + l.d })), ...ISLES.map(id => { const d = D.DISTRICTS[id]; return { id, x: d.ox, y: d.oy, X: d.ox + N, Y: d.oy + N }; })], out = [], behind = (a, b) => a.X <= b.x || a.Y <= b.y;
    while (L.length) { const i = L.findIndex(a => L.every(b => a === b || behind(a, b) || !behind(b, a))); out.push(L.splice(Math.max(0, i), 1)[0]); } return out;
  })();
  const VR = [13, 27, 69, 83], HR2 = [13, 27, -43, -29, 69, 83], nearRoad = (x, y, w, d, m) => VR.some(v => x < v + 2 + m && x + w > v - m) || HR2.some(v => y < v + 2 + m && y + d > v - m);
  const hill = (k, h) => g => { const R = 215 + k * 34, c = ['#5fb56a', '#4fa566', '#6cbf6a'][k], e = ['#4a9a5c', '#3f8c58', '#58ab5c'][k]; ell(g, 14, 10, R * 1.06, R * .42, 'rgba(27,58,92,.13)'); g.beginPath(); g.moveTo(-R, 0); g.bezierCurveTo(-R * .62, -h * .18, -R * .42, -h, -R * .06, -h); g.bezierCurveTo(R * .22, -h, R * .3, -h * .5, R * .52, -h * .46); g.bezierCurveTo(R * .74, -h * .42, R * .84, -h * .08, R, 0); g.quadraticCurveTo(0, R * .58, -R, 0); g.fillStyle = c; g.fill(); g.beginPath(); g.moveTo(-R * .06, -h); g.bezierCurveTo(R * .22, -h, R * .3, -h * .5, R * .52, -h * .46); g.bezierCurveTo(R * .74, -h * .42, R * .84, -h * .08, R, 0); g.quadraticCurveTo(R * .5, R * .29, R * .05, R * .29); g.bezierCurveTo(R * .2, -h * .3, -R * .1, -h * .6, -R * .06, -h); g.fillStyle = e; g.fill(); for (let i = 0; i < 15; i++) { const a = (i * 97) % 100 / 100, x = -R * .75 + a * R * 1.4, y = 18 - ((i * 53) % 40) / 40 * h * .26; circ(g, x, y, 9 + i % 4 * 3, i % 2 ? '#3f9b52' : '#52b35f'); } };
  Object.assign(TREE, { hill0: hill(0, 190), hill1: hill(1, 250), hill2: hill(2, 150),
    carabao: g => { ell(g, 2, 1, 21, 6, 'rgba(27,58,92,.2)'); for (const x of [-12, -6, 7, 12]) { g.fillStyle = '#3f4458'; g.fillRect(x, -10, 4, 11); } ell(g, 0, -15, 18, 10, '#5a6078'); circ(g, 18, -20, 7, '#4b5168'); line(g, [[14, -26], [8, -31], [3, -29]], '#e8e0d0', 3); line(g, [[21, -26], [27, -30], [32, -27]], '#e8e0d0', 3); },
    stack: g => { ell(g, 2, 1, 16, 6, 'rgba(27,58,92,.2)'); g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-12, -30, 0, -34); g.quadraticCurveTo(12, -30, 14, 0); g.closePath(); g.fillStyle = '#e8c45a'; g.fill(); g.beginPath(); g.moveTo(0, -34); g.quadraticCurveTo(12, -30, 14, 0); g.lineTo(3, 0); g.closePath(); g.fillStyle = '#c99f3c'; g.fill(); } });
  const turbine = g => { ell(g, 6, 2, 16, 6, 'rgba(27,58,92,.2)'); poly(g, [[-4, 0], [4, 0], [2, -150], [-2, -150]], '#f4f7fc'); };
  function church(g, w, d, lit) { house(g, w, d, 66, '#fff6e6', '#b0432e', lit); g.save(); const p = P(w * .1, d); g.translate(p[0], p[1]); box(g, 0, -.2, 1.5, 1.5, 0, 128, '#fff6e6', '#f3e4c8', '#d3bf9a'); box(g, -.1, -.3, 1.7, 1.7, 128, 136, '#d9583f', '#c44a33', '#963522'); wallL(g, .45, 1.05, 1.31, 92, 116, '#5a4a6b'); wallL(g, .45, 1.05, 1.31, 0, 34, '#8c5029'); const q = P(.75, .5, 136); line(g, [q, [q[0], q[1] - 26]], '#fff', 4); line(g, [[q[0] - 8, q[1] - 18], [q[0] + 8, q[1] - 18]], '#fff', 4); g.restore(); }
  for (const L of LANDS) {
    seed = 911 + L.w * 3 + L.d; L.items = []; L.fields = []; const area = L.w * L.d, big = area > 5000, spots = L.lake ? [[L.lake[0] - L.lake[2] - 1, L.lake[1] - L.lake[3] - 1, L.lake[2] * 2 + 2, L.lake[3] * 2 + 2]] : [], out = (x, y) => Math.min(...Object.values(D.DISTRICTS).map(q => Math.max(q.ox - x, x - q.ox - N, q.oy - y, y - q.oy - N))); // how far from the nearest district
    const ok = (x, y, w, d, m) => x > L.x + .4 && y > L.y + .4 && x + w < L.x + L.w - .4 && y + d < L.y + L.d - .4 && !nearRoad(x, y, w, d, .7) && spots.every(s => x + w + m < s[0] || x > s[0] + s[2] + m || y + d + m < s[1] || y > s[1] + s[3] + m);
    const add = (t, x, y, m) => L.items.push({ x, y, key: x + y, spr: t, small: true, draw: TREE[t], big: m });
    if (big) for (let i = 0; i < 900 && L.items.length < area / 420; i++) { const x = L.x + 5 + rr() * (L.w - 10), y = L.y + 5 + rr() * (L.d - 10); if (out(x, y) < 22 || !ok(x - 4, y - 4, 8, 8, 1.5)) continue; spots.push([x - 4, y - 4, 8, 8]); add('hill' + Math.floor(rr() * 3), x, y, true); }
    if (L.id === 'bay') { spots.push([18, 45, 5, 5.5]); L.items.push({ x: 18, y: 45.4, key: 68, spr: 'church', b: [4.6, 4.4, 210], night: true, draw: (g, lit) => church(g, 4.6, 3.4, lit) }); }
    for (let i = 0, n = 0; i < 900 && n < area / (big ? 210 : 62); i++) { const w = 2.4 + rr() * .7, x = L.x + rr() * L.w, y = L.y + rr() * L.d; if (out(x, y) > 21 || !ok(x, y, w, w, .7)) continue; spots.push([x, y, w, w]); const k = n++, hut = rr() > (L.town || 0), high = L.town > .7 && rr() < .4; L.items.push({ x, y, key: x + y + w - .05, spr: L.id + k, b: [w, w, high ? 150 : 95], night: true, draw: (g, lit) => high ? tower(g, w, w, 70 + k % 3 * 20, ['#e3e8f7', '#fff3e0', '#e8f7ee'][k % 3], HR[k % 6], lit) : house(g, w, w, 34 + k % 3 * 5, hut ? '#e2bd84' : HW[k % 6], hut ? '#a9804a' : HR[k * 5 % 6], lit) }); }
    for (let i = 0, n = 0; i < 1100 && n < area / (L.town > .7 ? 220 : 95); i++) { const w = 4 + rr() * 4, d = 3.5 + rr() * 4, x = L.x + rr() * L.w, y = L.y + rr() * L.d; if (out(x, y) > 23 || !ok(x, y, w, d, .35)) continue; spots.push([x, y, w, d]); n++; L.fields.push([x, y, w, d, ['#b5dc5e', '#d9d45c', '#9ad6b4', '#a4d455', '#e3c65a'][Math.floor(rr() * 5)]]); if (rr() < .3) add(rr() < .5 ? 'carabao' : 'stack', x + w * .5, y + d * .5); }
    for (let i = 0, n = 0; i < 4200 && n < area / 17; i++) { const x = L.x + rr() * L.w, y = L.y + rr() * L.d; if (!ok(x - .3, y - .3, .6, .6, .1)) continue; spots.push([x - .3, y - .3, .6, .6]); n++; add(['tree', 'mango', 'palm', 'tree2', 'bush'][Math.floor(rr() * 5)], x, y); }
    L.items.sort((a, b) => a.key - b.key);
  }

  class View {
    constructor(cv, sim) {
      this.cv = cv; this.g = cv.getContext('2d'); this.sim = sim; this.cam = { x: 21.6, y: 25.4, z: 1.5 }; this.cache = new Map(); this.time = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)');
      this.off = [0, 0]; this.straight(); this.cars = []; const kinds = ['jeep', 'trike', 'car', 'jeep', 'car2', 'trike', 'car', 'jeep'];
      [...VR.map(v => [0, v]), ...HR2.map(v => [1, v])].forEach(([ax, v], i) => { const a = ax ? X0 : Y0, b = ax ? v > 40 ? X1 : XB : Y1; for (let k = 0; k < 6; k++) this.cars.push({ s: 1, kind: kinds[(i * 3 + k) % 8], ax, lane: v + (k % 2 ? 1.12 : .12), v: (k % 2 ? -1 : 1) * (1.4 + (i * 7 + k * 3) % 6 * .1), a, b, p: a + (b - a) * ((k + (i * .37) % 1) / 6) }); });
      this.fx = []; this.owner = null; this.gulls = [0, 1, 2, 3].map(i => ({ a: i * 1.7, r: 8 + i * 5 }));
      this.resize(); if (this.w < 700) this.cam.z = 1.15;
    }
    resize() { const r = this.cv.getBoundingClientRect(); this.dpr = Math.min(2, root.devicePixelRatio || 1); this.w = Math.max(1, r.width); this.h = Math.max(1, r.height); this.cv.width = Math.round(this.w * this.dpr); this.cv.height = Math.round(this.h * this.dpr); }
    straight() { this.look3(Math.PI / 4, Math.PI / 6); }
    look3(az, el) { this.az = az; this.el = el; const u = W * Math.SQRT2; this.m = [u * Math.cos(az), -u * Math.sin(az), u * Math.sin(el) * Math.sin(az), u * Math.sin(el) * Math.cos(az), Math.cos(el) / Math.cos(Math.PI / 6)]; } // from which side and how high you look. The drawn town always has the same angle: then Q is P
    turn(dx, dy) { if (!this.t3) return; this.fly = null; this.look3(Math.max(.1, Math.min(1.47, this.az - dx * .006)), Math.max(.4, Math.min(1.1, this.el + dy * .004))); } // the fronts of the shops always stay in sight
    turned() { return [this.az, this.el]; }
    Q(x, y, z) { const m = this.m; return [m[0] * x + m[1] * y, m[2] * x + m[3] * y - (z || 0) * m[4]]; }
    toScreen(x, y, z) { const p = this.Q(x - this.cam.x, y - this.cam.y, z), k = this.cam.z; return [p[0] * k + this.w / 2, p[1] * k + this.h / 2]; }
    back(X, Y) { const m = this.m, d = m[0] * m[3] - m[1] * m[2]; return [(X * m[3] - Y * m[1]) / d, (Y * m[0] - X * m[2]) / d]; }
    toTown(sx, sy) { const p = this.back((sx - this.w / 2) / this.cam.z, (sy - this.h / 2) / this.cam.z); return [p[0] + this.cam.x, p[1] + this.cam.y]; }
    clampCam() { const c = this.cam; c.z = Math.max(this.w < 700 ? .11 : .13, Math.min(3, c.z)); c.x = Math.max(X0 + 1, Math.min(X1 - 1, c.x)); c.y = Math.max(Y0 + 1, Math.min(Y1 - 1, c.y)); }
    zoomAt(k, sx, sy) { const a = this.toTown(sx, sy); this.cam.z *= k; this.clampCam(); const b = this.toTown(sx, sy); this.cam.x += a[0] - b[0]; this.cam.y += a[1] - b[1]; this.clampCam(); }
    flyTo(x, y) { this.fly = { x, y }; }
    world(L) { const d = D.DISTRICTS[L.dist]; return [d.ox + L.x + L.w / 2, d.oy + L.y + L.d / 2]; }
    flyToPlace(id) { const p = this.world(D.LOTS[id] || D.PLACES[id]); this.flyTo(p[0], p[1]); }
    flyBelow(x, y, px) { const d = this.back(0, px / this.cam.z); this.flyTo(x + d[0], y + d[1]); } // the place ends up that much higher than the middle
    flyToIsle(k) { const d = D.DISTRICTS[k]; this.flyTo(d.ox + 21, d.oy + 21); }
    here() { let best = 'old', bd = 1e9; for (const k in D.DISTRICTS) { const d = D.DISTRICTS[k], q = Math.hypot(d.ox + 21 - this.cam.x, d.oy + 21 - this.cam.y); if (q < bd) { bd = q; best = k; } } return best; }
    pan(dx, dy) { this.fly = null; const d = this.back(dx / this.cam.z, dy / this.cam.z); this.cam.x -= d[0]; this.cam.y -= d[1]; this.clampCam(); }

    sprite(key, b, draw) { // b: [left, top, right, bottom] in unit px
      const lv = Math.max(.5, Math.min(4, Math.ceil(this.cam.z * this.dpr * 2) / 2)), k = key + '@' + lv; let s = this.cache.get(k);
      if (!s) { if (this.cache.size > 900) this.cache.clear(); const c = document.createElement('canvas'); c.width = Math.ceil((b[2] - b[0]) * lv); c.height = Math.ceil((b[3] - b[1]) * lv); const g = c.getContext('2d'); g.scale(lv, lv); g.translate(-b[0], -b[1]); draw(g); s = { c, b }; this.cache.set(k, s); }
      return s;
    }
    put(s, x, y) { this.g.drawImage(s.c, x + s.b[0], y + s.b[1], s.b[2] - s.b[0], s.b[3] - s.b[1]); }
    inView(x, y, w, d) { const p = [[x, y], [x + w, y], [x, y + d], [x + w, y + d]].map(q => this.toScreen(q[0], q[1])), X = p.map(q => q[0]), Y = p.map(q => q[1]), m = 300 * this.cam.z; return Math.max(...X) > -m && Math.min(...X) < this.w + m && Math.max(...Y) > -m && Math.min(...Y) < this.h + m; }
    seen(x, y, m) { const p = this.toScreen(x + this.off[0], y + this.off[1]); return p[0] > -m && p[1] > -m && p[0] < this.w + m && p[1] < this.h + m * 1.3; }
    bounds(w, d, h) { return [-d * W - 40, -h - 70, w * W + 55, (w + d) * H + 40]; }

    folk() { const s = this.sim, L = s.S.flow && this.crowd ? this.crowd.L : s.T.walkers; if (!s.S.flow || !s.S.shops.some(x => x.route)) return L; const A = s.S.shops.filter(x => x.route && this.trucks.gone(x)).map(x => x.id); return A.length ? L.filter(w => !A.includes(w.shop)) : L; }
    draw(dt, speed) {
      const g = this.g, S = this.sim.S, T = this.sim.T, cam = this.cam; this.time += dt;
      if (this.fly) { const k = Math.min(1, dt * 4); cam.x += (this.fly.x - cam.x) * k; cam.y += (this.fly.y - cam.y) * k; const a = Math.PI / 4 - this.az, e = Math.PI / 6 - this.el; if (a || e) Math.abs(a) + Math.abs(e) < .004 ? this.straight() : this.look3(this.az + a * k, this.el + e * k); if (Math.hypot(this.fly.x - cam.x, this.fly.y - cam.y) < .05) { this.fly = null; if (a || e) this.straight(); } }
      const c = this.Q(cam.x, cam.y), k = cam.z * this.dpr; g.setTransform(1, 0, 0, 1, 0, 0);
      const wx = this.sim.weather(S.day), night = S.phase === 'night', dark = night ? Math.min(1, Math.min(S.t / 1.6, (Sim.NIGHT - S.t) / 1.2)) * (S.flow ? .7 : 1) : Math.max(0, (S.t - 50) / 10) * .45, lit = night || S.t > 53;
      this.trucks.step(Math.min(dt, .1), speed); for (const v of this.cars) this.drive(v, this.calm.matches ? 0 : Math.min(dt * Math.min(speed, 3), .1));
      this.moveOwner(dt * Math.min(speed, 8)); this.dt = dt; this.shown = []; this.wx = wx;
      const base = () => g.setTransform(k, 0, 0, k, this.cv.width / 2 - c[0] * k, this.cv.height / 2 - c[1] * k);
      if (this.t3) { g.clearRect(0, 0, this.cv.width, this.cv.height); if (!this.hid) this.t3.draw(dt, dark, lit); return this.over(g, dt, base); }
      g.fillStyle = wx === 'rain' ? '#2b93a5' : '#17a9b8'; g.fillRect(0, 0, this.cv.width, this.cv.height);
      base(); this.sea(g); this.bridges(g);
      for (const { l, id } of PIECES) {
        if (l) { base(); this.off = [0, 0]; if (this.inView(l.x, l.y, l.w, l.d)) this.country(g, l, lit); continue; }
        const d = D.DISTRICTS[id], q = P(d.ox, d.oy), m = this.toScreen(d.ox + 21, d.oy + 21), hw = (N + 4) * W * cam.z, hh = (N + 4) * H * cam.z; if (m[0] < -hw || m[0] > this.w + hw || m[1] < -hh - 60 || m[1] > this.h + hh + 160 * cam.z) continue;
        base(); g.translate(q[0], q[1]); this.off = [d.ox, d.oy]; this.shown.push([id, q, true]);
        this.isle(g, id, S, T, lit, wx);
      }
      this.off = [0, 0]; base();
      this.gull(g, dt); this.weatherFx(g, wx, dark, lit, base);
      this.floats(g, dt, T); this.boards(g, S);
    }
    over(g, dt, base) { // over the 3D town: only what is written, and marks
      const S = this.sim.S, T = this.sim.T, z = this.cam.z; g.globalAlpha = 1;
      for (const id of ISLES) {
        const d = D.DISTRICTS[id], q = this.Q(d.ox, d.oy); if (!this.inView(d.ox, d.oy, N, N)) continue; base(); g.translate(q[0], q[1]); this.off = [d.ox, d.oy];
        for (const w of this.folk()) if (D.LOTS[w.shop].dist === id && this.seen(w.x, w.y, 50 * z)) this.above(g, w);
        for (const k in D.LOTS) { const L = D.LOTS[k], s = L.dist === id && this.seen(L.x + L.w / 2, L.y + L.d / 2, 330 * z) && S.shops.find(x => x.id === k); if (s) this.marks(g, k, L, s, S, T); }
        const w = this.owner; if (w && w.dist === id && !w.inside) this.mine(g); const c = this.guest(id); if (c) this.talk(g, c); this.festive(g, id, S); this.label(g, id);
      }
      this.off = [0, 0]; base(); this.gull(g, dt); this.rain(g, this.wx); this.floats(g, dt, T); this.boards(g, S);
    }
    isle(g, id, S, T, lit, wx) {
      const cam = this.cam, list = [], land = LAND[id]; this.ground(g, id);
      const tiny = cam.z < .3;
      for (const o of land.scenery) if (!(tiny && (o.spr === 'bush' || o.spr === 'lamp' || o.spr === 'bench')) && this.seen(o.x, o.y, 170 * cam.z + 30)) list.push([o.key, 0, o]);
      for (const k in D.PLACES) { const L = D.PLACES[k]; if (L.dist === id && this.seen(L.x + L.w / 2, L.y + L.d / 2, 330 * cam.z)) list.push([Math.min(L.x + L.y + L.d, L.y + L.x + L.w) - .05, 1, k, L]); }
      for (const k in D.LOTS) { const L = D.LOTS[k]; if (L.dist === id && this.seen(L.x + L.w / 2, L.y + L.d / 2, 330 * cam.z)) list.push([Math.min(L.x + L.y + L.d, L.y + L.x + L.w) - .05, 2, k, L]); }
      for (const w of this.folk()) if (D.LOTS[w.shop].dist === id && this.seen(w.x, w.y, 50 * cam.z)) list.push([w.x + w.y, 3, w]);
      { const d = D.DISTRICTS[id]; this.carsIn(list, d.ox, d.oy, d.ox + N + 14, d.oy + N + (id === 'old' ? 0 : 14)); }
      if (this.owner && this.owner.dist === id && !this.owner.inside) { const o = this.ownerAt(); list.push([o[0] + o[1] + .01, 5, this.owner]); } { const c = this.guest(id); if (c) list.push([c.x + c.y, 7, c]); }
      for (const m of S.mods) if (D.LOTS[m.on] && D.LOTS[m.on].dist === id && (m.rival || m.road)) { const L = D.LOTS[m.on], a = L.face === 'y' ? [L.x - 2.2, L.y + L.d - 1] : [L.x + L.w - 1, L.y - 2.2], b = this.sim.slot(m.on, 3); list.push(m.rival ? [a[0] + a[1] + 1.4, 6, m, a[0], a[1]] : [b[0] + b[1] + .4, 6, m, b[0], b[1]]); }
      if (id === 'old') { const L = D.LOTS.stand, n = Math.ceil(this.sim.copycats() / 2); [[L.x - 2.4, L.y + 1.2], [L.x + 4.1, L.y + 1.3], [L.x - 4.6, L.y + 5.9]].slice(0, n).forEach(a => list.push([a[0] + a[1] + 1.4, 6, { rival: 1 }, a[0], a[1]])); } // copies of your first shop
      list.sort((a, b) => a[0] - b[0]);
      for (const e of list) this.item(g, e, S, T, lit, wx);
      this.festive(g, id, S); this.label(g, id);
    }
    festive(g, id, S) { g.globalAlpha = 1; const mth = D.date(S.day).m; if (this.cam.z >= .3 && (mth === 11 || this.sim.fiesta(id, S.day))) this.party(g, id, mth === 11); }
    label(g, id) { // the name of the district, from far away
      const cam = this.cam; if (cam.z < .42) { const p = this.Q(21, 21, 170), z = Math.max(1, .5 / cam.z); g.save(); g.translate(p[0], p[1]); g.scale(z, z); g.font = '30px "Titan One",Fredoka,sans-serif'; const t = D.DISTRICTS[id].name, w = g.measureText(t).width + 44; g.beginPath(); g.roundRect(-w / 2, -30, w, 48, 24); g.fillStyle = '#fff'; g.fill(); g.fillStyle = '#1c2350'; g.textAlign = 'center'; g.fillText(t, 0, 5); g.restore(); }
    }
    party(g, id, xmas) { // lanterns in December, flags in a fiesta
      const L = LAND[id].lamps, t = this.calm.matches ? 0 : this.time;
      if (xmas) L.forEach((l, i) => { if (!this.seen(l[0], l[1], 80)) return; const p = this.Q(l[0], l[1], 40), c = ['#e8343f', '#ffd23f', '#2fa866', '#f26ca7'][i % 4]; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? 5 : 12; g.lineTo(p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); circ(g, p[0], p[1], 3.4, '#fff6c9'); line(g, [[p[0] - 3, p[1] + 11], [p[0] - 4 + Math.sin(t + i) * 2, p[1] + 22]], c, 2); });
      else for (const r of [12, 26]) for (let a = 1; a < N - 2; a += 7) { if (!this.seen(r, a, 200) && !this.seen(a, r, 200)) continue; for (const f of [q => this.Q(r + q * 4, a, 62 - Math.sin(q * Math.PI) * 14), q => this.Q(a, r + q * 4, 62 - Math.sin(q * Math.PI) * 14)]) { const ps = []; for (let i = 0; i <= 8; i++) ps.push(f(i / 8)); line(g, ps, '#fff', 1.5); ps.forEach((p, i) => { if (i < 8) poly(g, [[p[0] - 5, p[1]], [p[0] + 5, p[1]], [p[0] + Math.sin(t * 2 + i) * 1.5, p[1] + 13]], ['#e8343f', '#ffd23f', '#3f7be8', '#2fa866', '#ff8f3d'][(i + a) % 5]); }); } }
    }
    sea(g) { if (this.cam.z < .2) return; g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 3; g.lineCap = 'round'; const t = this.calm.matches ? 0 : this.time, a = this.toTown(this.w / 2, this.h / 2), R = Math.min(70, Math.hypot(this.w, this.h) / this.cam.z / 50 + 6); g.beginPath(); for (let i = 0; i < 150; i++) { const gx = (i * 37.7) % (2 * R), gy = (i * 61.3) % (2 * R), x = Math.floor((a[0] - gx + R) / (2 * R)) * 2 * R + gx, y = Math.floor((a[1] - gy + R) / (2 * R)) * 2 * R + gy; if (LANDS.some(L => x > L.x - 2 && x < L.x + L.w + 2 && y > L.y - 2 && y < L.y + L.d + 2) || ISLES.some(k => { const d = D.DISTRICTS[k]; return x > d.ox - 2 && x < d.ox + N + 2 && y > d.oy - 2 && y < d.oy + N + 2; })) continue; const p = P(x, y), o = Math.sin(t * .7 + i) * 9; g.moveTo(p[0] + o, p[1]); g.lineTo(p[0] + o + 26 + i % 4 * 9, p[1]); } g.stroke(); }
    bridges(g) { // to The Pier, the only island
      for (const y of [13, 27]) box(g, 41, y, 16, 2, -8, 0, '#8a86ad', '#6f6a94', '#5a557d'); for (const x of [69, 83]) { box(g, x, -15, 2, 16, -8, 0, '#8a86ad', '#6f6a94', '#5a557d'); box(g, x, 41, 2, 16, -8, 0, '#8a86ad', '#6f6a94', '#5a557d'); }
    }
    ground(g, id) {
      const isle = D.DISTRICTS[id], tufts = LAND[id].tufts, fine = this.cam.z > .4;
      const E = .9;
      const e = k => JOINED[id].includes(k) ? 0 : E, x0 = -e('w'), y0 = -e('n'), x1 = N + e('e'), y1 = N + e('s');
      if (id === 'pier') poly(g, [P(x0 - .6, y0 - .6, -44), P(x1 + .8, y0 - .6, -44), P(x1 + .8, y1 + .8, -44), P(x0 - .6, y1 + .8, -44)], 'rgba(255,255,255,.22)');
      box(g, x0, y0, x1 - x0, y1 - y0, -40, 0, '#f3d9a0', '#d9a869', '#b9854b'); box(g, x0, y0, x1 - x0, y1 - y0, -9, 0, '#f3d9a0', '#eec98a', '#d3a765');
      flat(g, 0, 0, N, N, isle.ground); const wt = D.WATER[id];
      if (wt) { flat(g, wt.x - .5, wt.y - .5, N - wt.x + .5, N - wt.y + .5, '#d9a869'); flat(g, wt.x, wt.y, N + E - wt.x, N + E - wt.y, '#17a9b8'); flat(g, wt.x, wt.y, N + E - wt.x, .35, '#0f8797'); flat(g, wt.x, wt.y, .35, N + E - wt.y, '#0f8797'); for (const u of [34.8, 38.8]) { flat(g, u + .15, wt.y, .9, 6.4, 'rgba(15,90,110,.35)'); flat(g, u, wt.y - .4, .9, 6.4, '#c9924f'); } }
      if (id === 'coast') { flat(g, 0, N - 2.2, N, 2.2, '#fbeec6'); flat(g, N - 2.2, 0, 2.2, N, '#fbeec6'); }
      if (fine) { g.strokeStyle = isle.tuft; g.lineWidth = 2; g.beginPath(); for (const [x, y, r] of tufts) { const p = P(x, y); g.moveTo(p[0], p[1]); g.lineTo(p[0] - 2, p[1] - 5); g.moveTo(p[0] + 3, p[1]); g.lineTo(p[0] + 5, p[1] - 4 - r * 2); } g.stroke(); }
      for (const r of [12, 26]) { flat(g, r, 0, 4, N, '#f4e3c9'); flat(g, 0, r, N, 4, '#f4e3c9'); }
      if (fine) { g.strokeStyle = '#e0c9a4'; g.lineWidth = 1.2; g.beginPath(); for (const r of [12, 15, 26, 29]) for (let i = 0; i <= N; i++) { let a = P(r, i), b = P(r + 1, i); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); a = P(i, r); b = P(i, r + 1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke(); }
      for (const r of [13, 27]) { flat(g, r, 0, 2, N, '#6f6a94'); flat(g, 0, r, N, 2, '#6f6a94'); }
      if (this.cam.z > .28) for (const r of [14, 28]) for (let i = 0; i < N; i += 1.6) { const q = i % 14; if ([12, 13, 14, 15, 26, 27, 28, 29].some(v => i > v - 1 && i < v + 1)) continue; flat(g, r - .06, i, .12, .8, '#ffe28a'); flat(g, i, r - .06, .8, .12, '#ffe28a'); }
      if (fine) for (const r of [13, 27]) for (const c of [12, 15, 26, 29]) for (let i = 0; i < 5; i++) { flat(g, r + .1 + i * .39, c + .1, .22, .8, '#f4f1fa'); flat(g, c + .1, r + .1 + i * .39, .8, .22, '#f4f1fa'); }
      if (id === 'old') flat(g, 16, 20.4, 4.2, 5.6, '#f4e3c9'); if (id === 'old') flat(g, 16.3, 20.7, 3.6, 5, '#ead3ae');
    }
    drive(v, dt) {
      const dir = Math.sign(v.v); let stop = dt > 0 && this.trucks.road(v, dt);
      for (const w of this.folk()) { const o = D.DISTRICTS[D.LOTS[w.shop].dist], wx = w.x + o.ox, wy = w.y + o.oy, x = v.ax ? wx : wy, y = v.ax ? wy : wx, a = (x - (v.p + (dir > 0 ? 2.4 : 0))) * dir; if (a > 0 && a < 1.3 && y > v.lane - .3 && y < v.lane + 1.1) { stop = true; break; } }
      v.s += ((stop ? 0 : 1) - v.s) * Math.min(1, dt * 5); v.p += v.v * v.s * dt; if (v.p > v.b - 2.5) v.p = v.a; if (v.p < v.a) v.p = v.b - 2.5;
    }
    carsIn(list, x0, y0, x1, y1) { this.trucks.list(list, x0, y0, x1, y1, this.off); for (const v of this.cars) { const x = v.ax ? v.p : v.lane, y = v.ax ? v.lane : v.p; if (x >= x0 && x < x1 && y >= y0 && y < y1 && this.seen(x - this.off[0], y - this.off[1], 90 * this.cam.z)) list.push([x + y + .8 - this.off[0] - this.off[1], 4, v, x - this.off[0], y - this.off[1]]); } }
    country(g, L, lit) { // fields, huts and hills
      const { x, y, w, d } = L, e = k => L.sea.includes(k) ? .9 : 0; box(g, x - e('w'), y - e('n'), w + e('w') + e('e'), d + e('n') + e('s'), -40, 0, '#f3d9a0', '#d9a869', '#b9854b'); flat(g, x, y, w, d, '#86d86a'); if (L.beach) flat(g, ...L.beach, '#f3d9a0');
      if (L.lake) { const [a, b, rx, ry] = L.lake, ring = (k, z) => [...Array(28)].map((_, i) => { const t = i / 14 * Math.PI, q = k * (1 + Math.sin(i * 2.3) * .05); return P(a + Math.cos(t) * rx * q, b + Math.sin(t) * ry * q, z); }); poly(g, ring(1.1, 0), '#f3d9a0'); poly(g, ring(1, 0), '#0f8797'); poly(g, ring(.95, -3), '#2fb9c6'); }
      const near = this.cam.z > .22;
      for (const f of L.fields) { if (!this.seen(f[0] + f[2] / 2, f[1] + f[3] / 2, 300 * this.cam.z)) continue; flat(g, f[0], f[1], f[2], f[3], '#9c7b45'); flat(g, f[0] + .18, f[1] + .18, f[2] - .36, f[3] - .36, f[4]); if (near) { g.strokeStyle = 'rgba(70,110,40,.35)'; g.lineWidth = 2; g.beginPath(); for (let u = f[0] + .6; u < f[0] + f[2] - .3; u += .55) { const a = P(u, f[1] + .35), b = P(u, f[1] + f[3] - .35); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke(); } }
      const road = (a, b, dx, dy) => { const h = dx > dy; flat(g, a - (h ? 0 : .35), b - (h ? .35 : 0), dx + (h ? 0 : .7), dy + (h ? .7 : 0), '#e9d3a4'); flat(g, a, b, dx, dy, '#6f6a94'); if (near) for (let i = .5; i < Math.max(dx, dy) - 1; i += 1.6) h ? flat(g, a + i, b + .94, .8, .12, '#ffe28a') : flat(g, a + .94, b + i, .12, .8, '#ffe28a'); };
      for (const v of VR) if (v > x && v < x + w) road(v, y, 2, d); for (const v of HR2) if (v > y && v < y + d) road(x, v, w, 2);
      const list = [], tiny = this.cam.z < .2; for (const o of L.items) if (!(tiny && o.small && !o.big && (o.spr === 'bush' || o.x * 7 % 2 > 1)) && this.seen(o.x, o.y, (o.big ? 330 : 170) * this.cam.z + 20)) list.push([o.key, 0, o]);
      this.carsIn(list, x, y, x + w, y + d); list.sort((a, b) => a[0] - b[0]); for (const e of list) this.item(g, e, this.sim.S, this.sim.T, lit, this.wx);
    }
    moveOwner(dt) { // the owner walks to today's place and back. Other districts are reached by jeepney.
      const S = this.sim.S, a = S.act; if (!a) return;
      const at = this.sim.placeOf(a), L = D.LOTS[at] || D.PLACES[at], isle = L.dist, base = isle === 'old' ? 'home' : 'stop' + isle;
      const goHome = (S.phase === 'night' || (S.t > 40 && a.k !== 'shop')) && !(S.flow && a.k === 'shop' && (p => p.k === 'shop' && p.id === a.id)(this.sim.planFor(S.day + 1))), target = goHome ? base : at;
      if (!this.owner || this.owner.dist !== isle || this.owner.day !== S.day && isle !== 'old') { const h = this.sim.goal(isle === 'old' ? (this.owner ? 'home' : at) : base); this.owner = { dist: isle, day: S.day, x: h[0] + .5, y: h[1] + .5, ox: 0, oy: 0, sp: 3.2 }; }
      const w = this.owner, c = this.guest(isle); w.day = S.day;
      if (w.way) { const back = target !== w.to || !c || c.way !== w.way; w.gone = Math.max(0, Math.min(1, w.gone + (back ? -1 : 1) * dt * 3.2 / w.len)); w.moving = w.gone > 0 && w.gone < 1; if (w.moving) { w.left = this.dir < 0 !== back; w.age = (w.age || 0) + dt; } if (back && w.gone <= 0) w.way = null; else return; }
      else if (c && c.way && w.there && w.to === target && !goHome) { w.way = c.way; w.gone = 0; const a = c.way; w.len = Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]) + Math.hypot(a[2][0] - a[1][0], a[2][1] - a[1][1]); return; }
      if (w.to !== target) { w.to = target; w.tx = undefined; }
      const left = this.sim.follow(w, this.sim.field(target), dt); w.there = left <= 0 && !w.moving; w.age = (w.age || 0) + dt;
      w.inside = w.there && (a.k === 'shop' && !goHome || target === base && S.phase !== 'day' || target === 'home'); this.ownerIn = w.there && a.k === 'shop' && !goHome;
    }
    ownerAt() { // on the road, or on the last steps around the building to its front
      const w = this.owner; if (!w.way) return [w.x, w.y]; const [a, b, c] = w.way, l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l = w.gone * w.len, [p, q, t] = l < l1 ? [a, b, l / l1] : [b, c, (l - l1) / (w.len - l1 || 1)]; this.dir = q[0] - p[0] - (q[1] - p[1]); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    }
    guest(id) { // whoever you meet today waits at the place where you meet
      const S = this.sim.S, a = S.act; if (!a || S.phase !== 'day' || S.t > 40) return null; if (this.met && this.met.day === S.day) return this.met.dist === id ? this.met : null;
      const e = a.k === 'errand' && S.errands.find(x => x.id === a.id), v = e && /^(pal|sup)-/.exec(e.ok && e.ok.visit || ''); if (a.k !== 'meet' && !v) return null; const at = this.sim.placeOf(a), L = D.LOTS[at] || D.PLACES[at], q = this.sim.goal(at), pal = a.k === 'meet' ? a.id : v[1] === 'pal' ? e.ok.visit.slice(4) : '', l = pal ? this.sim.lookOf(pal) : null, k = this.look(e ? e.ok.visit.length * 3 : 1);
      const s = [q[0] + .5, q[1] + .5], hid = s[0] < L.x + L.w && s[1] < L.y + L.d, side = s[0] < L.x, way = !hid ? null : side ? [s, [s[0], L.y + L.d + .8], [L.x + L.w * .45, L.y + L.d + .8]] : [s, [L.x + L.w + .8, s[1]], [L.x + L.w + .8, L.y + L.d * .45]], z = way ? way[2] : s; // roads often run behind a house: walk around it, so the meeting can be seen
      this.met = { day: S.day, dist: L.dist, way, x: z[0] + .7, y: z[1] - .7, look: l ? { shirt: l[0], skin: l[1], hair: l[2], style: l[3] } : k, key: pal || at }; return L.dist === id ? this.met : null;
    }
    known(id) { const l = this.sim.constructor.REGULARS[id].look; return { shirt: l[0], skin: l[1], hair: l[2], style: l[3] === 'cap' ? 'short' : l[3], cap: l[3] === 'cap' ? '#ffd23f' : undefined }; }
    look(i) { return { shirt: SHIRTS[i % 12], skin: SKINS[i % 4], hair: HAIR[i % 5], style: ['short', 'long', 'short', 'bun'][i % 4] }; }
    item(g, e, S, T, lit, wx) {
      const kind = e[1]; if (kind === 8) return e[2](g); if (kind === 6) return this.prop(g, e); if (kind === 7) return this.waits(g, e[2]);
      if (kind === 0) { const o = e[2], p = P(o.x, o.y); if (o.small) return this.put(this.sprite(o.spr, o.big ? [-310, -270, 320, 190] : [-62, -80, 62, 40], o.draw), p[0], p[1]); const l = lit && o.night; return this.put(this.sprite(o.spr + (l ? 'n' : ''), this.bounds(...o.b), q => o.draw(q, l)), p[0], p[1]); }
      if (kind === 1) { const id = e[2], L = e[3], p = P(L.x, L.y); return this.put(this.sprite(id + (lit ? 'n' : ''), this.bounds(L.w, L.d, 170), q => placeDraw(id)(q, L.w, L.d, lit)), p[0], p[1]); }
      if (kind === 2) return this.lot(g, e[2], e[3], S, T, lit);
      if (kind === 3) {
        const w = e[2], p = P(w.x, w.y), f = w.moving ? Math.floor(w.age * w.sp * 2.6) % 4 : 0, umb = wx === 'rain' || wx === 'storm' ? ['#e8343f', '#3f7be8', '#ffd23f', '#8c4bb0'][w.look % 4] : '', cup = w.cup ? D.TYPES[(this.sim.shop(w.shop) || { type: 'stand' }).type].color : '';
        g.globalAlpha = Math.min(1, w.age * 2, w.st === 'out' ? Math.max(0, w.life) : 1);
        this.put(this.sprite(`p${w.reg || w.look}${f}${w.left ? 1 : 0}${umb}${cup}`, [-20, -60, 20, 8], q => person(q, { ...(w.reg ? this.known(w.reg) : this.look(w.look)), frame: f, left: w.left, umb, cup })), p[0], p[1]); g.globalAlpha = 1; this.above(g, w);
      }
      if (kind === 4) { const v = e[2], p = P(e[3], e[4]); return this.put(this.sprite('v' + v.kind + v.ax, [-95, -60, 95, 60], q => vehicle(q, v.kind, v.ax)), p[0], p[1]); }
      if (kind === 5) { const w = e[2], p = P(...this.ownerAt()), f = w.moving ? Math.floor(w.age * 8) % 4 : 0; this.put(this.sprite(`own${f}${w.left ? 1 : 0}`, [-20, -60, 20, 8], q => { q.scale(1.16, 1.16); person(q, { shirt: '#e8343f', skin: '#d99a6c', hair: '#4a2333', cap: '#ffd23f', frame: f, left: w.left }); }), p[0], p[1]); this.mine(g); }
    }
    mine(g) { const p = this.Q(...this.ownerAt()), b = this.calm.matches ? 0 : Math.sin(this.time * 3) * 2; poly(g, [[p[0] - 7, p[1] - 56 + b], [p[0] + 7, p[1] - 56 + b], [p[0], p[1] - 47 + b]], '#e8343f'); } // an arrow over you
    above(g, w) { // what floats over a customer
      const p = this.Q(w.x, w.y); if (w.reg && this.sim.guestHere()) { const b = this.calm.matches ? 0 : Math.abs(Math.sin(this.time * 4)) * 5; circ(g, p[0], p[1] - 60 - b, 12, '#ffd23f'); g.lineWidth = 2; g.strokeStyle = '#1c2350'; g.stroke(); g.fillStyle = '#1c2350'; g.font = '700 17px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText('!', p[0], p[1] - 54 - b); } else if (w.hi && w.st === 'q') { g.fillStyle = '#e8343f'; g.font = '700 13px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText('♥', p[0], p[1] - 44); }
        const why = w.st === 'out' && w.life > 2.4 && this.cam.z > .5 && { long: 'Line too long', soldout: 'Sold out' }[w.why]; if (why) this.tag(g, p[0], p[1] - 52, why, '#c21f3a'); else if (w.st === 'q' && w.wait > 5.5 || w.mood === 'bad' && w.st === 'out' && w.life > 1.5) { circ(g, p[0], p[1] - 46, 6, '#fff'); g.fillStyle = '#c21f3a'; g.font = '700 10px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText(w.mood === 'bad' ? '!' : '…', p[0], p[1] - 42.6); }
    }
    waits(g, c) { // they wait, and when you are there you talk
      const p = P(c.x, c.y); this.put(this.sprite('met' + c.key, [-22, -64, 22, 10], q => { q.scale(1.16, 1.16); person(q, { ...c.look, frame: 0, left: true }); }), p[0], p[1]); this.talk(g, c);
    }
    talk(g, c) {
      const p = this.Q(c.x, c.y), w = this.owner, talk = w && w.there && (!c.way || w.way === c.way && w.gone >= 1) && w.dist === c.dist && !w.inside, t = this.calm.matches ? 0 : this.time;
      const o = talk && Math.floor(t / 1.4) % 2 ? this.Q(...this.ownerAt()) : p, y = o[1] - (o === p ? 62 : 76); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(o[0] - 17, y - 15, 34, 19, 9); g.moveTo(o[0] - 4, y + 3); g.lineTo(o[0] + 5, y + 3); g.lineTo(o[0], y + 10); g.fill();
      if (talk) for (let i = 0; i < 3; i++) circ(g, o[0] - 8 + i * 8, y - 5 - Math.max(0, Math.sin(t * 7 - i)) * 2, 2.3, '#5b628a'); else { circ(g, o[0], y - 5.5, 6, '#e3e6f2'); line(g, [[o[0], y - 9], [o[0], y - 5.5], [o[0] + 3, y - 4]], '#1c2350', 1.6); }
    }
    prop(g, e) { // a rival's cart, or road work
      const m = e[2], p = P(e[3], e[4]);
      if (m.rival) return this.put(this.sprite('rival', this.bounds(2, 1.2, 100), q => { shadow(q, 1.6, .9); box(q, 0, 0, 1.6, .9, 5, 24, '#e6dcff', '#6d4bb8', '#50358f'); for (const [a, b] of [[.05, .85], [1.55, .85]]) line(q, [P(a, b, 24), P(a, b, 62)], '#50358f', 3); for (let i = 0; i < 5; i++) poly(q, [P(-.15 + i * .38, -.1, 76), P(.23 + i * .38, -.1, 76), P(.23 + i * .38, 1.1, 60), P(-.15 + i * .38, 1.1, 60)], i % 2 ? '#fff' : '#8c4bb0'); sign(q, 'y', 1.6, .9, .8, 10, 'CHEAP', 11, '#ffd23f', .02); }), p[0], p[1]);
      return this.put(this.sprite('road', [-60, -50, 60, 30], q => { for (const x of [-26, 0, 26]) { poly(q, [[x - 6, 0], [x + 6, 0], [x + 1.5, -20], [x - 1.5, -20]], '#ff7a2f'); poly(q, [[x - 4, -8], [x + 4, -8], [x + 3, -12], [x - 3, -12]], '#fff'); } poly(q, [[-32, 4], [32, 4], [32, 9], [-32, 9]], '#ffd23f'); }), p[0], p[1]);
    }
    lot(g, id, L, S, T, lit) {
      this.lot1(g, id, L, S, T, lit); if (!S.land[id]) return; const f = L.face === 'y' ? P(L.x + .15, L.y + L.d - .1) : P(L.x + L.w - .1, L.y + .15); // your flag on land you own
      this.put(this.sprite('flag', [-10, -62, 34, 8], c => { ell(c, 2, 0, 7, 3, 'rgba(27,58,92,.25)'); line(c, [[0, 0], [0, -54]], '#fff', 3.4); poly(c, [[1, -54], [28, -46], [1, -36]], '#ffd23f'); poly(c, [[1, -45], [14, -45.5], [1, -36]], '#e0a51f'); }), f[0], f[1]);
    }
    portrait(s, q) { // a small picture of one shop as q describes it. For before and after
      const L = { ...D.LOTS[s.id], x: 0, y: 0 }, key = JSON.stringify([q.type, q.level, Object.keys(q.gear), q.fl || 0, q.size || 0, Object.keys(q.missing || {}), Object.keys(q.menu || {}), s.id]); this.faces = this.faces || new Map(); if (this.faces.has(key)) return this.faces.get(key); if (this.faces.size > 60) this.faces.clear();
      const tl = (D.TYPES[q.type].tall || 0) + upOf(q), b = this.bounds(L.w, L.d, 60 + tl), W0 = b[2] - b[0], H0 = b[3] - b[1], z = 300 / Math.max(W0, H0), c = document.createElement('canvas'), keep = [this.g, this.cam, this.dpr, this.off]; c.width = Math.ceil(W0 * z); c.height = Math.ceil(H0 * z); const g = c.getContext('2d'); g.scale(z, z); g.translate(-b[0], -b[1]);
      const me = { ...q, use: {}, missing: q.missing || {} }; for (const k of ['work', 'party', 'name']) delete me[k]; this.g = g; this.cam = { ...this.cam, z: .4 }; this.dpr = 3;
      try { this.lot1(g, s.id, L, { shops: [me], deals: {}, staff: {}, day: this.sim.S.day, phase: 'off' }, { shops: {} }, false); } finally { [this.g, this.cam, this.dpr, this.off] = keep; } const u = c.toDataURL(); this.faces.set(key, u); return u;
    }
    get trucks() { return this.trk || (this.trk = new root.Trucks(this)); }
    ready(s, S) { // the shop without what is still on the truck
      if (!s || S !== this.sim.S || !S.flow) return s; const T = this.trucks, no = Object.keys(s.gear).concat(Object.keys(s.fork || {})).filter(k => T.hides(s.id, k)); if (!no.length) return s; const q = { ...s, gear: { ...s.gear }, fork: { ...s.fork } }; for (const k of no) { delete q.gear[k]; delete q.fork[k]; } return q;
    }
    lot1(g, id, L, S, T, lit) {
      if (S === this.sim.S && this.trucks.gone(S.shops.find(q => q.id === id))) { const a = P(L.x, L.y); this.put(this.sprite('gone' + L.w + L.d, this.bounds(L.w, L.d, 40), c => flat(c, -.1, .3, L.w + .2, L.d - .2, '#e9d3b0')), a[0], a[1]); return this.marks(g, id, L, S.shops.find(q => q.id === id), S, T); }
      const p = P(L.x, L.y), s = this.ready(S.shops.find(q => q.id === id), S), d = S.deals[id];
      if (!s) {
        const br = (S.sites || {})[id]; if (br) { const q = Math.round((1 - br.days / br.all) * 8) / 8; return this.put(this.sprite('site' + id + q, this.bounds(L.w, L.d, 90), c => site(c, L, Math.max(.1, q), D.TYPES[br.type].color)), p[0], p[1]); }
        if (L.spot) return this.put(this.sprite('spot', this.bounds(L.w, L.d, 60), c => vacant(c, L)), p[0], p[1]);
        const signed = d && d.state === 'signed', pr = signed && d.paid ? 1 - d.build / D.DEALS[id].build : -1, q = Math.round(pr * 8) / 8;
        if (!signed) return this.put(this.sprite('lot' + id, this.bounds(L.w, L.d, 40), c => { flat(c, 0, 0, L.w, L.d, '#9bdc7d'); for (let i = 0; i < 9; i++) { const a = P(.4 + (i * 1.37) % (L.w - .8), .4 + (i * .91) % (L.d - .8)); circ(c, a[0], a[1], 2.4, ['#fff', '#ffd23f', '#ff9fc0'][i % 3]); } }), p[0], p[1]);
        return this.put(this.sprite('site' + id + q, this.bounds(L.w, L.d, 90), c => site(c, L, q, D.TYPES[id].color)), p[0], p[1]);
      }
      const key = s.type + s.level + (s.gear.seen ? 's' : '') + (s.gear.fast ? 'f' : '') + ((s.fork || {}).auto ? 'a' : '') + Object.keys(s.missing).join('') + '/' + (s.fl || 0) + '.' + (s.size || 0) + '/' + L.w + L.face, r = T.shops[id], tl = (D.TYPES[s.type].tall || 0) + upOf(s), B = this.bounds(L.w, L.d, 130 + tl);
      this.put(this.sprite('b' + key + (lit ? 'n' : ''), B, c => shopBack(c, s, L, lit)), p[0], p[1]);
      const things = () => { for (const x of stuff(this.sim, s, L)) { const q = P(x.at[0], x.at[1], x.at[2]), up = x.at[2]; this.put(this.sprite(['g', x.pic, x.at[3].toFixed(2), x.at[4], x.zone, x.zone === 'yard' ? s.type + stall(s) : ''].join(), [-64, -84, 64, 44], c => { if (!up && x.zone !== 'yard') ell(c, 2, 2, 27 * x.at[3], 9 * x.at[3], 'rgba(27,58,92,.16)'); root.Models.place(c, this.sim, s, { ...x, at: [0, 0, 0, x.at[3], x.at[4]] }, 0, 0); }), q[0], q[1]); } };
      if (r && r.open && S.phase === 'day') r.serv.forEach((v, i) => {
        if (v.who === 'owner' && !this.ownerIn) return;
        const pos = this.sim.slot(id, i), k = L.face === 'y' ? [pos[0], L.y + L.d - (stall(s) ? .8 : .02)] : stall(s) ? [L.x + L.w / 2 + pos[1] - L.y - L.d / 2, L.y + L.d - .8] : [L.x + L.w - .02, pos[1]], q = P(k[0], k[1]), o = v.who === 'owner' ? { shirt: '#e8343f', skin: '#d99a6c', hair: '#4a2333', cap: '#ffd23f' } : (() => { const l = S.staff[v.who]; return l ? { shirt: l.look[0], skin: l.look[1], hair: l.look[2], style: l.look[3] } : this.look(1); })();
        const bob = v.cur && !this.calm.matches ? Math.abs(Math.sin(this.time * 7 + i)) * 1.6 : 0; this.put(this.sprite('s' + v.who + o.shirt, [-20, -60, 20, 8], c => person(c, { ...o, apron: true })), q[0], q[1] - bob);
      });
      this.put(this.sprite('f' + key, B, c => shopFront(c, s, L)), p[0], p[1]);
      things(false);
      if (this.sim.works(s, S.day)) this.put(this.sprite('works' + id, B, c => { const f = L.face === 'y', len = f ? L.w : L.d, q = (u, z) => f ? P(u, L.d + .55, z) : P(L.w + .55, L.d - u, z); for (const z of [30, 62]) line(c, [q(-.1, z), q(len + .1, z)], '#c98f4c', 6); for (let i = 0; i <= 3; i++) line(c, [q(i * len / 3, 0), q(i * len / 3, 84)], '#e2b277', 4); line(c, [q(0, 0), q(len / 3, 30)], '#a87439', 3); line(c, [q(len * 2 / 3, 30), q(len, 62)], '#a87439', 3); for (const u of [.1, len - .1]) { const a = q(u, 0); poly(c, [[a[0] - 7, a[1] + 8], [a[0] + 7, a[1] + 8], [a[0] + 2, a[1] - 14], [a[0] - 2, a[1] - 14]], '#ff7a2f'); poly(c, [[a[0] - 5, a[1] - 1], [a[0] + 5, a[1] - 1], [a[0] + 3.4, a[1] - 6], [a[0] - 3.4, a[1] - 6]], '#fff'); } }), p[0], p[1]);
      this.marks(g, id, L, s, S, T);
    }
    marks(g, id, L, s, S, T) { // names, and what is wrong
      const aw = S === this.sim.S && this.trucks.gone(s); if (aw) { const q = this.Q(L.x + L.w / 2, L.y + L.d / 2); this.tag(g, q[0], q[1] - 12, { road: 'On the way', school: 'At the school', terminal: 'At the terminal' }[aw], '#1f6f86'); return; }
      const r = T.shops[id], tl = (D.TYPES[s.type].tall || 0) + upOf(s) + (stall(s) ? 0 : s.level * 6), bad = []; if (s.use && this.cam.z > .45) for (const x of D.GEAR[s.type]) if (s.gear[x[0]] && !(stall(s) && x[0] === 'seen')) { const st = this.sim.itemState(s, x[0]); if (st !== 'worn' && st !== 'broken') continue; const a = spotAt(this.sim, L, x[0], s), q = this.Q(a[0], a[1], a[2]), z = a[3]; bad.push([q[0] + 20 * z, q[1] - 34 * z, st === 'broken' ? '#c21f3a' : '#b06a00']); }
      for (const [x, y, c] of bad) { circ(g, x, y, 11, '#fff'); circ(g, x, y, 9, c); g.fillStyle = '#fff'; g.font = '700 14px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText('!', x, y + 5); } // worn out or broken
      if (this.cam.z > .5) { const k = this.sim.knowOf(s.type); if (k < 1) { const q = this.Q(L.x + L.w / 2, L.y + L.d / 2), x = q[0] - 34, y = q[1] - (stall(s) ? 128 : 150 + tl), n = Math.round(k * 100); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - 5, y - 5, 78, 22, 11); g.fill(); g.fillStyle = '#dfe3f0'; g.beginPath(); g.roundRect(x, y, 34, 12, 6); g.fill(); g.fillStyle = '#1d8050'; g.beginPath(); g.roundRect(x, y, Math.max(8, 34 * k), 12, 6); g.fill(); g.font = '700 13px Fredoka,sans-serif'; g.textAlign = 'left'; g.fillStyle = '#1c2350'; g.fillText(n + '%', x + 39, y + 10.5); } } // how well you know this business
      const o = this.Q(L.x + L.w / 2, L.y + L.d / 2);
      if (Object.keys(s.missing).length && !this.calm.matches) for (let i = 0; i < 4; i++) { const a = (this.time * .35 + i / 4) % 1; g.globalAlpha = .55 * (1 - a); circ(g, o[0] + Math.sin(i * 3 + this.time) * 9, o[1] - 76 - tl - a * 70, 9 + a * 13, '#5c5670'); g.globalAlpha = 1; }
      const own = s.name && this.cam.z > .42 && !(r && S.phase === 'day' && !r.open); if (own) this.tag(g, o[0], o[1] - (stall(s) ? 122 : 142 + tl), s.name, '#1d8050');
      if (s.party && S.day - s.party.day < 7) this.bunting(g, L, tl);
      if (r && S.phase === 'day') { const txt = !r.open ? r.why : r.stock <= 0 && S.t < 47 ? 'Sold out' : r.spilled && S.t - r.spilled < 2.5 ? 'Spill!' : ''; if (txt) this.tag(g, o[0], o[1] - (stall(s) ? 122 : 142 + tl), txt, r.open ? '#c21f3a' : '#1c2350'); }
    }
    bunting(g, L, tl) { // little flags and balloons in the first week
      const t = this.calm.matches ? 0 : this.time, C = ['#e8343f', '#ffd23f', '#2fa866', '#2f6fd6', '#f26ca7'], f = L.face === 'y', len = f ? L.w : L.d, q = (u, z) => f ? this.Q(L.x + u, L.y + L.d + .3, z) : this.Q(L.x + L.w + .3, L.y + L.d - u, z), z = 96, ps = []; for (let i = 0; i <= 10; i++) ps.push(q(i * len / 10, z - Math.sin(i / 10 * Math.PI) * 16));
      for (const u of [0, len]) { const a = q(u, 0), b = q(u, z); line(g, [a, b], '#e2b277', 4); for (let i = 0; i < 3; i++) { const x = b[0] + (i - 1) * 13 + Math.sin(t * 1.4 + i + u) * 3, y = b[1] - 26 - (i === 1 ? 12 : 0); line(g, [b, [x, y + 11]], '#ffffff', 1.4); circ(g, x, y, 11, C[(i + (u ? 2 : 0)) % 5]); circ(g, x - 3.5, y - 4, 2.6, 'rgba(255,255,255,.7)'); } }
      line(g, ps, '#fff', 2); ps.forEach((p, i) => { if (i < 10) { const n = ps[i + 1]; poly(g, [p, n, [(p[0] + n[0]) / 2 + Math.sin(t * 2 + i) * 1.5, (p[1] + n[1]) / 2 + 17]], C[i % 5]); } });
    }
    tag(g, x, y, txt, bg) { g.font = '600 13px Fredoka,sans-serif'; const w = g.measureText(txt).width + 18; g.beginPath(); g.roundRect(x - w / 2, y - 12, w, 23, 11); g.fillStyle = bg; g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(txt, x, y + 4.5); }
    gull(g, dt) { if (this.calm.matches) return; for (const b of this.gulls) { b.a += dt * .12; const p = this.Q(N / 2 + Math.cos(b.a) * (18 + b.r * .5), N / 2 + Math.sin(b.a) * (18 + b.r * .5), 170), f = Math.sin(this.time * 5 + b.r) * 4; line(g, [[p[0] - 10, p[1] - f], [p[0], p[1]], [p[0] + 10, p[1] - f]], '#fff', 2.6); } }
    weatherFx(g, wx, dark, lit, base) {
      const storm = wx === 'storm'; if (storm) wx = 'rain';
      const S = this.sim.S, w = this.cv.width, h = this.cv.height; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply';
      if (wx === 'cloud') { g.fillStyle = '#dfe5f2'; g.fillRect(0, 0, w, h); } if (wx === 'rain') { g.fillStyle = storm ? '#7f90b8' : '#b4c3dd'; g.fillRect(0, 0, w, h); }
      if (S.phase === 'day' && S.t > 42) { g.globalAlpha = Math.min(1, (S.t - 42) / 12) * .8; g.fillStyle = '#ffc48a'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
      if (dark > 0) { g.globalAlpha = dark; g.fillStyle = '#4353a8'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
      g.restore();
      if (lit) { g.save(); g.globalCompositeOperation = 'lighter'; const s = this.sprite('glow', [-70, -70, 70, 70], q => { const a = q.createRadialGradient(0, 0, 2, 0, 0, 68); a.addColorStop(0, 'rgba(255,214,120,.55)'); a.addColorStop(1, 'rgba(255,190,90,0)'); q.fillStyle = a; q.fillRect(-70, -70, 140, 140); }); g.globalAlpha = Math.max(.25, dark); if (this.cam.z > .3) for (const [id, o] of this.shown) { const d = D.DISTRICTS[id]; this.off = [d.ox, d.oy]; for (const l of LAND[id].lamps) if (this.seen(l[0], l[1], 120 * this.cam.z)) { const p = P(l[0], l[1]); this.put(s, p[0] + o[0], p[1] + o[1] - 44); } } this.off = [0, 0]; g.restore(); }
      this.rain(g, storm ? 'storm' : wx);
    }
    rain(g, wx) {
      const storm = wx === 'storm'; if (storm) wx = 'rain';
      if (wx === 'rain') { g.save(); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.strokeStyle = 'rgba(235,245,255,.5)'; g.lineWidth = 1.5; g.beginPath(); const t = this.calm.matches ? 0 : this.time * 620; for (let i = 0; i < (storm ? 330 : 130); i++) { const x = (i * 97.3 + t * (storm ? .9 : .22)) % (this.w + 60) - 30, y = (i * 53.7 + t * (1 + i % 3 * .16)) % (this.h + 40) - 20; g.moveTo(x, y); g.lineTo(x + (storm ? 11 : 3.4), y + 15); } g.stroke(); g.restore(); }
    }
    floats(g, dt, T) {
      this.trucks.dust(g);
      for (const f of T.fx.splice(0)) if (this.fx.length < 46) this.fx.push(f);
      g.textAlign = 'center'; g.font = '600 14px Fredoka,sans-serif'; g.lineWidth = 4; g.lineJoin = 'round';
      this.fx = this.fx.filter(f => (f.t += dt * (f.bad ? .55 : .95)) < 1);
      if (this.cam.z > .3) for (const f of this.fx) { const o = D.DISTRICTS[f.d || 'old'], p = this.Q(f.x + o.ox, f.y + o.oy); g.globalAlpha = Math.min(1, (1 - f.t) * 2.5); g.strokeStyle = f.bad ? '#c21f3a' : '#1c2350'; g.fillStyle = f.bad ? '#fff' : '#ffe28a'; const y = p[1] - 50 - f.t * 28; g.strokeText(f.txt, p[0], y); g.fillText(f.txt, p[0], y); } g.globalAlpha = 1;
    }
    person(sx, sy) { // which customer is under the finger. The known one counts from further away
      let best = null; for (const w of this.folk()) { if (w.st === 'out' && !w.reg) continue; const o = D.DISTRICTS[D.LOTS[w.shop].dist], a = this.toScreen(w.x + o.ox, w.y + o.oy, 24), r = Math.max(w.reg ? 30 : 20, 26 * this.cam.z), d = Math.hypot(a[0] - sx, (a[1] - sy) * .8); if (d < r && (w.st === 'q' && !w.hi || w.reg) && (!best || d - (w.reg ? 40 : 0) < best.d)) best = { w, d: d - (w.reg ? 40 : 0) }; } return best && best.w;
    }
    boards(g, S) { // a sign on every lot where you build: whose it is, and when it opens. The same size at every distance
      this.signs = []; const ids = Object.keys(S.deals).filter(k => S.deals[k].state === 'signed').concat(Object.keys(S.sites || {})); if (!ids.length) return; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.globalAlpha = 1; g.textAlign = 'center';
      for (const id of ids) {
        const L = D.LOTS[id], c = this.world(L), z = this.cam.z, p = this.toScreen(c[0], c[1], 0), foot = this.toScreen(c[0], c[1], 40); if (p[0] < -120 || p[0] > this.w + 120 || p[1] < -40 || p[1] > this.h + 160) continue;
        const a = D.TYPES[(S.sites || {})[id] ? S.sites[id].type : id].name, b = this.sim.siteWord(id) + (this.soon ? this.soon(id) : ''), go = /Ready/.test(b), bad = /Not paid|stopped|missing/.test(b); g.font = '700 15px Fredoka,sans-serif'; const w1 = g.measureText(a).width; g.font = '600 13px Fredoka,sans-serif'; const w = Math.max(w1, g.measureText(b).width) + 26, h = 46, x = p[0] - w / 2, y = foot[1] - 26 * z - h - 14;
        for (const k of [-1, 1]) { g.beginPath(); g.moveTo(p[0] + k * w * .28, y + h - 2); g.lineTo(p[0] + k * w * .28, y + h + 14 + 26 * z); g.lineWidth = 5; g.strokeStyle = '#a87439'; g.stroke(); }
        g.beginPath(); g.roundRect(x, y + 3, w, h, 10); g.fillStyle = '#1b3a5c44'; g.fill(); g.beginPath(); g.roundRect(x, y, w, h, 10); g.fillStyle = go ? '#1d8050' : '#fff8e2'; g.fill(); g.lineWidth = 3; g.strokeStyle = go ? '#fff' : bad ? '#c21f3a' : '#d9924e'; g.stroke();
        g.fillStyle = go ? '#fff' : '#1c2350'; g.font = '700 15px Fredoka,sans-serif'; g.fillText(a, p[0], y + 20); g.fillStyle = go ? '#fff' : bad ? '#b3202f' : '#5a2a12'; g.font = '600 13px Fredoka,sans-serif'; g.fillText(b, p[0], y + 37); this.signs.push([id, x - 4, y - 4, w + 8, h + 12]);
      }
    }
    hit(sx, sy) { // what is under the finger
      for (const [id, x, y, w, h] of (this.signs || []).slice().reverse()) if (sx > x && sx < x + w && sy > y && sy < y + h) return { id, kind: 'lot', d: 0 };
      let best = null; const t = this.toTown(sx, sy), at = (id, L, kind) => { const c = this.world(L), a = this.toScreen(c[0], c[1], 34), d = Math.hypot(a[0] - sx, (a[1] - sy) * 1.1); if (d < (Math.max(L.w, L.d) * W * .8) * this.cam.z && (!best || d < best.d)) best = { id, kind, d }; };
      for (const id in D.LOTS) at(id, D.LOTS[id], 'lot'); for (const id in D.PLACES) at(id, D.PLACES[id], 'place');
      return best;
    }
  }
  View.pen = { person, circ, ell, poly, line }; View.kit = { P, still, rec, LAND, LANDS, ISLES, PIECES, placeDraw, shopBack, shopFront, site, vacant, stall, upOf, stuff, spotAt, STALL, van: { box, P, wall: (g, f, a, c, y, z0, z1, k) => f ? wallL(g, a, c, y, z0, z1, k) : wallR(g, y, a, c, z0, z1, k) } };
  root.View = View;
})(this);
