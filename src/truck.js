// A delivery you can watch: the truck comes down the road, stops at the shop, two people carry everything to its place, and it drives on. Only for the eyes: the rules know nothing of it, and nothing here is saved.
(function (root) {
  const D = root.DATA, LONG = 2.65, WALK = 1.7, COMES = 3.8, GOES = 3.4, FAR = 9, MEN = [{ shirt: '#2f6fd6', skin: '#c98a5e', hair: '#2b1b2e', style: 'short', cap: '#e8343f' }, { shirt: '#2f6fd6', skin: '#d99a6c', hair: '#4a2333', style: 'short', cap: '#e8343f' }];
  class Trucks {
    constructor(view) { this.v = view; this.runs = []; this.n = 0; }
    get sim() { return this.v.sim; }
    off() { return this.v.calm.matches || !this.sim.S.flow; }
    // what is not in its place yet
    queued(x) { const S = this.sim.S; return x.day === S.day && S.phase === 'day' && (x.kind === 'van' || x.kind === 'new') && this.sim.stands(this.sim.shop(x.id), x.k); }
    hides(id, k) { if (this.off()) return false; return this.runs.some(r => r.id === id && r.L.some(o => o.k === k && !o.back && !o.done)) || this.sim.came.some(x => x.id === id && x.k === k && this.queued(x)); }
    at(id) { return this.runs.find(r => r.id === id); }
    send(id, L, hear) { // L: [{ k, pic, back }]
      const s = this.sim.shop(id), P = D.LOTS[id], f = P.face === 'y', o = D.DISTRICTS[P.dist], oa = f ? o.ox : o.oy, ob = f ? o.oy : o.ox, front = ob + (f ? P.y + P.d : P.x + P.w), stop = oa + (f ? P.x + P.w : P.y + P.d) + .1, mid = oa + (f ? P.x + P.w / 2 : P.y + P.d / 2);
      const r = { id, f, hear, front, stop, mid, lane: front + 1.12, t: 0, ph: 'wait', p: stop - FAR, n: ++this.n, L: L.slice(0, 6).map((x, i) => { const q = root.View.kit.spotAt(this.sim, P, x.k, s), w = [q[0] + o.ox, q[1] + o.oy]; return { ...x, a: f ? w[0] : w[1], b: f ? w[1] : w[0], z: q[2], size: q[3], turn: q[4], roll: root.Models.ROLL.includes(x.pic), id: this.n + '.' + i, grow: 0 }; }) };
      r.rear = [stop - .32, r.lane + .35]; r.cab = [stop + 2.2, front + .88]; const two = r.L.length === 1 && !r.L[0].z; // one big thing: both carry it
      r.men = MEN.map((m, i) => ({ look: m, a: r.cab[0] + i * .3, b: r.cab[1], go: [], walk: 0, in: 0, lag: i * .5 }));
      r.L.forEach((x, i) => { for (const m of two ? r.men : [r.men[i % 2]]) this.task(r, m, x, two ? r.men.indexOf(m) : -1); }); for (const m of r.men) { m.go.push({ to: [r.cab[0], r.cab[1]] }, { end: 1 }); } this.runs.push(r);
    }
    // ---- a cart that goes to where the people are: a tricycle takes it away and brings it back
    ride(id, out) { const P = D.LOTS[id], f = P.face === 'y', o = D.DISTRICTS[P.dist], oa = f ? o.ox : o.oy, ob = f ? o.oy : o.ox, front = ob + (f ? P.y + P.d : P.x + P.w), mid = oa + (f ? P.x + P.w / 2 : P.y + P.d / 2); this.runs.push({ id, f, kind: 'trike', front, stop: mid - .6, mid, lane: front + 1.12, t: 0, ph: out ? 'out' : 'in', p: out ? mid - .6 : mid - .6 - FAR, n: ++this.n, L: [], men: [], hear() {} }); }
    carts() { // look where each cart is, and send a tricycle when that changes
      const g = this.sim, W = this.was = this.was || {}; if (W.sim !== g) this.was = { sim: g }; for (const s of g.S.shops) { if (!s.route && !this.was[s.id]) continue; const a = g.awayAt(s), b = this.was[s.id]; if (a === b) continue; this.was[s.id] = a; if (b === undefined || this.off() || this.runs.some(r => r.id === s.id)) continue;
        if (!b && a) this.ride(s.id, true); else if (!a || a === 'road' && !(s.route === 'both' && b === 'school' && g.stops(s, g.S.day).includes('eve'))) this.ride(s.id, false); }
    }
    gone(s) { if (!s || !this.sim.S.flow || this.runs.some(r => r.id === s.id && !r.kind)) return ''; const r = this.runs.find(r => r.id === s.id && r.kind), a = this.sim.awayAt(s); return r && r.ph === 'in' ? 'road' : a; }
    way(r, x, side) { // from the truck to where the thing stands, along the pavement and not through the shop
      const walk = r.front + .84, W = [[r.stop - .32, walk]], s = x.a < r.mid ? -1 : 1; if (x.z) return [...W, [x.a, walk], [x.a, r.front + .5]]; if (x.b > r.front + .2) return [...W, [x.a + .42, walk]]; const c = x.a + s * (.8 + (side > 0 ? .35 : 0)); return [...W, [c, walk], [c, x.b + .15]];
    }
    task(r, m, x, side) {
      const W = this.way(r, x, side), rear = side > 0 ? [r.rear[0] - .1, r.rear[1] + .5] : r.rear, out = W.map(p => ({ to: p })), home = [...W.slice(0, -1).reverse(), rear].map(p => ({ to: p })), lead = side < 1;
      m.go.push({ to: rear }); if (x.back) m.go.push(...out, { take: lead && x, s: .35 }, ...home, { load: lead && x, s: .3 }); else m.go.push({ take: lead && x, s: .35 }, ...out, { put: lead && x, s: .4 }, ...home);
    }
    step(dt, speed) {
      this.carts(); if (!this.runs.length) return; const d = dt * (speed > 2 ? 1.5 : 1); if (this.off()) { for (const r of this.runs) for (const x of r.L) if (!x.told) { x.told = 1; r.hear(x); } this.runs.length = 0; return; }
      for (const r of this.runs) {
        r.t += d; if (!this.sim.shop(r.id)) r.ph = 'gone'; if (r.ph === 'wait') { if (r.t > 4 || !this.v.cars.some(c => this.same(r, c) && c.p > r.p - 2.6 && c.p < r.p + 3)) { r.ph = 'in'; r.t = 0; } continue; }
        if (r.ph === 'in') { const k = Math.min(1, r.t / COMES); r.p = r.stop - FAR * (1 - k) ** 2; if (k >= 1) { r.ph = 'work'; r.t = 0; } }
        else if (r.ph === 'work' && r.kind) r.ph = 'gone'; else if (r.ph === 'work') { let busy = false; for (const m of r.men) { if (!m.end) { busy = true; this.move(r, m, d); } } if (!busy) { r.ph = 'out'; r.t = 0; } }
        else if (r.ph === 'out') { const k = Math.min(1, r.t / GOES); r.p = r.stop + FAR * k * k; if (k >= 1) r.ph = 'gone'; }
        for (const x of r.L) { if (x.done) x.old = (x.old || 0) + d; x.grow = Math.min(1, x.grow + d * 4); }
      }
      this.runs = this.runs.filter(r => r.ph !== 'gone');
    }
    move(r, m, d) {
      if (r.t < .3 + m.lag) return; m.in = Math.min(1, m.in + d * 4); const g = m.go[0]; if (!g) { m.end = 1; return; }
      if (g.to) { const a = g.to[0] - m.a, b = g.to[1] - m.b, l = Math.hypot(a, b), v = WALK * (m.has ? .85 : 1) * (r.L.length > 2 ? 1.35 : 1) * d /* a full truck: they hurry */; m.go1 = true; if (l > .001) { m.da = a / l; m.db = b / l; } if (l <= v) { m.a = g.to[0]; m.b = g.to[1]; m.go.shift(); } else { m.a += a / l * v; m.b += b / l * v; } m.walk += v * 5; }
      else if (g.end) { m.in -= d * 8; if (m.in <= 0) m.end = 1; m.go1 = false; }
      else { m.go1 = false; const x = g.take || g.put || g.load; g.u = (g.u || 0) + d / g.s; if (x) { x.by = m; x.two = r.men.length > 1 && r.L.length === 1 && !x.z; if (g.take) { x.ph = 'take'; x.u = Math.min(1, g.u); } else { x.ph = g.put ? 'put' : 'load'; x.u = Math.min(1, g.u); } }
        if (g.u >= 1) { m.go.shift(); m.has = !!(g.take || g.take === false); if (x) { if (g.take) { x.ph = 'held'; if (x.back && !x.told) { x.told = 1; r.hear(x); } } else { x.ph = g.put ? 'down' : 'in'; x.done = 1; if (!x.told) { x.told = 1; r.hear(x); } } } } }
    }
    // where a loose thing is now: [along, out, height, size]. null: not to be seen
    place(r, x) {
      const m = x.by, o = x.two && r.men[1], H = 15, k0 = Math.min(x.size, .62), hand = m && (o ? [(m.a + o.a) / 2 + .02, (m.b + o.b) / 2, x.roll ? 0 : 10, x.size * (x.roll ? 1 : .95)] : [m.a + (m.da || 0) * .2, m.b + (m.db || 0) * .2, H, k0]), spot = [x.a, x.b, x.z, x.size], mix = (p, q, u) => p.map((v, i) => v + (q[i] - v) * u);
      if (!x.ph) return x.back ? spot : null; if (x.ph === 'held') return hand; if (x.ph === 'take') return x.back ? mix(spot, hand, x.u) : [...hand.slice(0, 3), hand[3] * (.3 + .7 * x.u)];
      if (x.ph === 'put') { const p = mix(hand, spot, x.u); p[2] += Math.sin(x.u * Math.PI) * 9; return p; } if (x.ph === 'load') return [hand[0], hand[1], hand[2], hand[3] * (1 - x.u)]; return x.ph === 'down' && x.old < .5 ? spot : null; // a moment longer, until the shop itself shows it
    }
    xy(r, a, b) { return r.f ? [a, b] : [b, a]; }
    size(r) { return r.ph === 'in' ? Math.min(1, r.t * 3) : r.ph === 'out' ? Math.min(1, (GOES - r.t) * 4) : r.ph === 'wait' ? 0 : 1; }
    same(r, c) { return !!c.ax === r.f && c.v > 0 && Math.abs(c.lane - r.lane) < .6; }
    cars() { return this.runs.filter(r => this.size(r) > 0).map(r => ({ kind: r.kind || 'van', ax: r.f ? 1 : 0, p: r.p, lane: r.lane, v: 1, s: this.size(r), r })); }
    road(c, dt) { // the others on this lane: those in front make room, those behind wait. Returns true when they must stand
      for (const r of this.runs) { if (r.ph === 'wait' || !this.same(r, c)) continue; const g = c.p - r.p; if (g > -.5 && g < 3.6) c.p += 5.5 * dt; else if (g <= -.5 && g > -4.2) { if (g > -2.7) c.p -= 1.5 * dt; return true; } } return false;
    }
    // the drawn town
    list(out, x0, y0, x1, y1, off) {
      for (const r of this.runs) {
        const put = (p, d, f) => { if (p[0] >= x0 && p[0] < x1 && p[1] >= y0 && p[1] < y1) out.push([p[0] + p[1] + d - off[0] - off[1], 8, g => { const P = root.View.kit.P(p[0] - off[0], p[1] - off[1]); f(g, P); g.globalAlpha = 1; }]); };
        const c = this.size(r); if (r.kind) { if (c > 0) { const q = this.xy(r, r.p, r.lane); if (q[0] >= x0 && q[0] < x1 && q[1] >= y0 && q[1] < y1) out.push([q[0] + q[1] + .8 - off[0] - off[1], 4, { kind: r.kind, ax: r.f ? 1 : 0, v: 1, p: r.p, lane: r.lane, s: 1 }, q[0] - off[0], q[1] - off[1]]); } continue; } if (c > 0) [0, 1, 2].forEach(i => put(this.xy(r, r.p, r.lane), .9 + i * .95, (g, p) => { g.globalAlpha = c; this.v.put(this.v.sprite(`van${+r.f}${i}`, [-110, -80, 110, 80], q => this.van(q, r.f, i)), p[0], p[1]); })); // in three pieces, so that people can walk behind it and in front of it
        if (r.ph === 'work') for (const m of r.men) if (m.in > 0 && !m.end) { const fr = m.go1 ? Math.floor(m.walk) % 4 : 0, q = this.xy(r, m.da || 0, m.db || 0), left = q[0] - q[1] < 0; put(this.xy(r, m.a, m.b), 0, (g, p) => { g.globalAlpha = m.in; this.v.put(this.v.sprite(`dm${m.lag}${fr}${+left}`, [-20, -60, 20, 8], q => root.View.pen.person(q, { ...m.look, frame: fr, left })), p[0], p[1]); }); }
        for (const x of r.L) { const w = this.place(r, x); if (!w) continue; const n = Math.max(1, Math.round(w[3] * 20)) / 20; put(this.xy(r, w[0], w[1]), .06, (g, p) => this.v.put(this.v.sprite(`dg${x.pic}${n}${x.turn}`, [-64, -84, 64, 44], c => root.Models.draw(c, x.pic, n, x.turn)), p[0], p[1] - w[2])); }
      }
    }
    van(g, f, n) { // piece 0 and 1: the box. 2: the cabin
      const { box, wall, P } = root.View.kit.van, E = root.View.pen.ell, b = (x, y, dx, dy, z0, z1, t, l, r) => f ? box(g, x, y, dx, dy, z0, z1, t, l, r) : box(g, y, x, dy, dx, z0, z1, t, r, l), side = (a, c, z0, z1, k) => wall(g, f, a, c, .803, z0, z1, k), nose = (a, c, x, z0, z1, k) => wall(g, !f, a, c, x, z0, z1, k), u = n * .93;
      if (n < 2) { g.globalAlpha = .2; b(u, .05, .93, 1, 0, 0, '#1b3a5c', '#1b3a5c', '#1b3a5c'); g.globalAlpha = 1; b(u, .02, .93, .76, 6, 10, '#3b4568', '#3b4568', '#2b2440'); b(u, 0, .93, .8, 9, 47, '#ffffff', '#f3f6fb', '#cfd8ea'); side(u, u + .93, 22, 29, '#e8343f'); }
      else { g.globalAlpha = .2; b(1.86, .05, .95, 1, 0, 0, '#1b3a5c', '#1b3a5c', '#1b3a5c'); g.globalAlpha = 1; b(1.86, .03, .79, .75, 8, 23, '#5b93f0', '#2f6fd6', '#2358b3'); b(1.92, .05, .56, .71, 23, 35, '#5b93f0', '#2f6fd6', '#2358b3'); side(2.02, 2.38, 23, 32, '#bfe9f5'); nose(.12, .7, 2.485, 23, 33, '#bfe9f5'); nose(.1, .24, 2.655, 12, 16, '#fff3b0'); nose(.58, .72, 2.655, 12, 16, '#fff3b0'); }
      for (const w of n === 0 ? [.42] : n === 2 ? [2.24] : []) { const p = f ? P(w, .8, 5) : P(.8, w, 5); E(g, p[0], p[1], 5.6, 7, '#2b2440'); E(g, p[0], p[1], 2.3, 3.1, '#cfd8ea'); }
    }
    dust(g) { // a little cloud where something was put down. Over both towns
      for (const r of this.runs) for (const x of r.L) { if (!x.old || x.back || x.old > .5) continue; const k = x.old / .5, w = this.xy(r, x.a, x.b), p = this.v.Q(w[0], w[1], x.z); g.globalAlpha = (1 - k) * .75; for (const i of [-1, -.4, .4, 1]) { g.beginPath(); g.arc(p[0] + i * (12 + k * 16) * x.size * 1.3, p[1] + 2 - k * 7 * (1.2 - Math.abs(i)), (3 + k * 5) * x.size * 1.2, 0, 7); g.fillStyle = '#fff6e6'; g.fill(); } g.globalAlpha = 1; }
    }
    solid(t3, man, shade) { // the 3D town
      const L = []; for (const r of this.runs) {
        if (r.ph === 'work') for (const m of r.men) if (m.in > 0 && !m.end) { const p = this.xy(r, m.a, m.b), q = this.xy(r, m.da || 0, m.db || 0), to = Math.atan2(q[0], q[1]); m.tu = m.tu === undefined ? to : m.tu + Math.atan2(Math.sin(to - m.tu), Math.cos(to - m.tu)) * .25; man({ ...m.look, hold: m.has }, p[0], p[1], m.tu, m.in, m.go1 ? m.walk * 1.6 : null); }
        for (const x of r.L) { const w = this.place(r, x); if (!w) continue; const p = this.xy(r, w[0], w[1]); L.push({ id: x.id, pic: x.pic, turn: x.turn, x: p[0], y: p[1], z: w[2], k: w[3] }); }
      } t3.held(L);
    }
  }
  root.Gear.PIC.crates = g => { const P = root.View.pen; for (const [x, y, w, c, d] of [[-14, 0, 25, '#d9a463', '#b8814a'], [13, 0, 25, '#e2b277', '#c0894f'], [-2, -21, 24, '#e8bd85', '#c9924f']]) { P.poly(g, [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - 21], [x - w / 2, y - 21]], c); P.poly(g, [[x + w * .28, y], [x + w / 2, y], [x + w / 2, y - 21], [x + w * .28, y - 21]], d); P.line(g, [[x - w / 2 + 2, y - 11], [x + w / 2 - 2, y - 11]], '#fff6e6', 2.6); } }; // goods bought for weeks
  root.Trucks = Trucks;
})(this);
