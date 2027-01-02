// Four ways to earn more: a price that follows your costs, orders paid half in advance, a cart that goes where the people are, and two things sold as a set. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = n => Math.round(Math.abs(n)).toLocaleString('en-US'), low = t => t[0].toLowerCase() + t.slice(1);
  const HOLDS = 28, AGAIN = 7, LAST = 47; // a price rule is good for four weeks after you asked people
  const BULK = .3, GAP = 6, WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']; // BULK: how long one piece of an order takes, against one sold at the counter
  const TRIP = { noon: { out: 20, there: 22, go: 29, back: 31, more: .33, at: 'the school' }, eve: { out: 31, there: 33, go: 99, back: 99, more: .43, at: 'the terminal' } }, ROUTES = { '': [], noon: ['noon'], eve: ['eve'], both: ['noon', 'eve'] }, FEE = 60, TIRED = 1.5, ROUGH = 1.2, MISS = .35, WALK = 6; // MISS: of those who come to your old place while you are away, so many do not come at another time
  const TAKE = { s: .3, m: .17 }, OFF = .15; // a set: how many more take the second thing with it, and how much less it costs then
  const WHO = [['Ate Cora', 'a birthday party'], ['Mr. Villar', 'a meeting at the office'], ['Coach Dante', 'the basketball final'], ['Miss Reyes', 'the class party'], ['Father Jun', 'the church choir'], ['Tita Baby', 'a christening'], ['Engineer Sol', 'the people at the building site'], ['Nurse Ella', 'the night shift at the clinic'], ['Kapitan Lito', 'the barangay meeting'], ['Lola Nena', 'a family reunion']];
  const add = {
    dayAt(s, p) { // an ordinary open day of the next week at this price: { n: customers, left: what stays }
      const was = s.price; s.price = p; let n = 0, left = 0, k = 0; try { for (let i = 1; i < 8; i++) { const d = this.S.day + i, q = this.planFor(d), me = q.k === 'shop' && q.id === s.id; if (this.weather(d) === 'storm') continue; const x = this.expect(s, d, me); if (!x.n) continue; n += x.n; left += x.left; k++; } } finally { s.price = was; } return k ? { n: Math.round(n / k), left: Math.round(left / k) } : { n: 0, left: 0 };
    },
    // ---- the price follows the costs: s.keep = { n: pesos you keep on each one, day } ------------------------------
    keepMay(s) { const x = this.newest(s); return !!(x && this.S.day - x.day <= 14); }, // only when you know what people would pay
    keepNow(s) { return s.price - this.unitCost(s); },
    keepSet(id, on) { const s = this.shop(id); if (!s) return false; if (!on) { if (!s.keep) return false; delete s.keep; delete s.keepAsk; return true; } if (!this.keepMay(s)) return false; s.keep = { n: Math.round(this.keepNow(s) * 10) / 10, day: this.S.day }; delete s.keepAsk; return true; },
    keepPrice(s) { const st = this.priceStep(s); return clamp(Math.round((this.unitCost(s) + s.keep.n) / st) * st, D.TYPES[s.type].min, this.topPrice(s)); },
    keepItems(s) { // the other things on the menu that got dearer to make: [{ x, m, up: pesos more, was, p }]
      const buy = this.menuBuy(s); return this.onMenu(s).map(([x, m]) => { const was = this.itemPrice(x, m), up = Math.max(0, x.c * (buy - 1)), p = this.itemPrice(x, { ...m, up }); return { x, m, up, was, p }; }).filter(q => q.p - q.was >= Math.max(2, q.was * .08));
    },
    keepItemDay(s, q) { const w = this.weekOf(q.m), n = w ? w.n : 0, c = q.x.c * this.menuBuy(s), a = this.upK(q.x, q.m), b = this.upK(q.x, { ...q.m, up: q.up }); return { n, n1: n * b / a, more: n * b / a * (q.p - c) - n * (q.was - c) }; },
    upK(x, m) { const a = this.itemPrice(x, { ...m, up: 0 }); return m.up ? Math.pow(a / (a + m.up), 1.4) : 1; }, // dearer, so fewer take it
    keepNight() {
      const S = this.S; for (const s of S.shops) {
        if (!s.keep) continue; if (S.day - s.keep.day > HOLDS) { delete s.keep; delete s.keepAsk; S.events.push({ type: 'note', warn: 1, t: 'Your price rule is four weeks old', x: `Nobody knows any more if people still pay that at the ${this.called(s)}. Find out again, then the price can follow your costs again.`, go: ['Find out', 'find:' + s.id] }); continue; }
        const p = this.keepPrice(s), by = Math.abs(p - s.price), st = this.priceStep(s), need = Math.max(st * 2, s.price * .035), items = this.keepItems(s).length; if (s.keepAsk) { if (by < need && !items) { delete s.keepAsk; S.inbox = (S.inbox || []).filter(e => !(e.type === 'keepask' && e.id === s.id)); } else s.keepAsk.p = by < need ? s.price : p; continue; }
        if (by < need && !items || S.day - (s.keepNo === undefined ? -99 : s.keepNo) < AGAIN) continue; s.keepAsk = { p: by < need ? s.price : p, day: S.day }; S.events.push({ type: 'keepask', id: s.id });
      }
    },
    keepSay(id, yes) { const s = this.shop(id), a = s && s.keepAsk; if (!a) return 0; delete s.keepAsk; this.S.inbox = (this.S.inbox || []).filter(e => !(e.type === 'keepask' && e.id === s.id)); if (!yes) { s.keepNo = this.S.day; return 0; } for (const q of this.keepItems(s)) { q.m.up = Math.round(q.up * 10) / 10; q.m.was = this.weekOf(q.m); q.m.from = this.S.day + 1; q.m.n = q.m.rev = q.m.got = q.m.d = 0; } s.price = a.p; this.costMark(s); return a.p; },
    // ---- orders paid half in advance: S.pre = [{ id, n, p, day, who, x, half, made }] -----------------------------
    preMay(s) { return this.makes(s) && !!D.TYPES[s.type].food; },
    preAll(id) { return (this.S.pre || []).filter(o => !id || o.id === id).sort((a, b) => a.day - b.day); },
    preSlow(s, n, d) { const crew = this.staffOn(s, d).length || 1, cap = LAST / (this.svc(s) * 1.05) * crew; return clamp(cap / Math.max(cap * .5, cap - n * BULK), 1, 1.7); }, // how much slower the line is while you also make the order
    preLook(o) { // what an order means, before you say yes
      const s = this.shop(o.id), d = o.day, c = this.unitCost(s), sum = o.n * o.p, crew = this.staffOn(s, d).length, q = this.planFor(d), me = q.k === 'shop' && q.id === s.id, hands = crew + (me ? 1 : 0), x = this.expect(s, d, me), k = this.preSlow(s, o.n, d), n1 = hands ? this.served(s, x.want * k, hands) / k : 0, lost = Math.max(0, x.n - n1);
      return { sum, half: Math.round(sum / 2), rest: sum - Math.round(sum / 2), cost: Math.round(o.n * c), lost: Math.round(lost), lostP: Math.round(lost * (s.price - c)), keep: Math.round(sum - o.n * c - lost * (s.price - c)), hands, need: Math.round(o.n * c) };
    },
    preTake(e) { const S = this.S, s = this.shop(e.id); if (!s || e.day <= S.day) return 0; const sum = e.n * e.p, half = Math.round(sum / 2); (S.pre = S.pre || []).push({ id: e.id, n: e.n, p: e.p, day: e.day, who: e.who, x: e.x, half, no: S.nextId++ }); S.cash += half; this.note('adv', half); return half; },
    preBack(o, rep) { const S = this.S, s = this.shop(o.id); S.pre = S.pre.filter(x => x !== o); S.cash -= o.half; this.note('adv', -o.half); if (s && rep) s.rep = clamp(s.rep - rep, 3, 100); return o.half; },
    preDrop(no) { const o = this.preAll().find(x => x.no === +no); return o && !o.made ? this.preBack(o, 2) : 0; }, // you call it off
    preIn(d) { return this.preAll().reduce((a, o) => a + (o.day === d && !o.made ? o.n * o.p - o.half - (this.shop(o.id) ? o.n * this.unitCost(this.shop(o.id)) : 0) : 0), 0); }, // what it still brings on that day, after the supplies
    preMorning(s, r) { // cook the order first
      const o = this.preAll(s.id).find(o => o.day === this.S.day); if (!o || !r.open) return; r.order = o; r.svc *= this.preSlow(s, o.n, this.S.day); if (o.made) return; const c = this.unitCost(s), m = Math.min(o.n, Math.floor(Math.max(0, this.supCash(s)) / c)); o.made = m; if (m < 1) return; this.forShop(s, () => this.buy(m * c)); r.costs = (r.costs || 0) + m * c; r.orderC = m * c;
    },
    preDone(s, r) { // they come and get it
      const S = this.S; for (const o of this.preAll(s.id)) { if (o.day > S.day) continue; const m = r && r.open && r.order === o ? o.made || 0 : 0;
        if (m < o.n * .5) { this.preBack(o, 6); S.events.push({ type: 'note', warn: 2, t: 'You did not deliver an order', x: `${o.who} waited for ${o.n} ${D.many(D.TYPES[s.type].item)}. You gave the ₱${num(o.half)} back, and people talk about it.` }); continue; }
        const sum = m * o.p; this.book('sales', sum); S.cash -= o.half; this.note('adv', -o.half); S.pre = S.pre.filter(x => x !== o); if (r) { r.rev += sum; r.pre = [m, sum]; } s.rep = clamp(s.rep + (m < o.n ? -2 : .8), 3, 100); s.preN = (s.preN || 0) + 1; this.say(m < o.n ? `${o.who} got only ${m} of ${o.n}. There was no money for more supplies.` : `${o.who} picked up ${m} ${D.many(D.TYPES[s.type].item)} and paid the other ₱${num(sum - o.half)}.`, m < o.n ? 'bad' : 'good');
      }
    },
    preNight() { // who asks next
      const S = this.S; for (const o of this.preAll()) if (!this.shop(o.id) || !this.preMay(this.shop(o.id))) this.preBack(o, 0);
      for (const o of this.preAll()) { const s = this.shop(o.id); if (o.day !== S.day + 1) continue; const q = this.planFor(S.day + 1); if (this.staffOn(s, S.day + 1).length || q.k === 'shop' && q.id === s.id) continue; if (!S.plan[S.day + 1] && S.health > 12 && q.k !== 'shop') { S.plan[S.day + 1] = { k: 'shop', id: s.id }; continue; } S.events.push({ type: 'note', warn: 2, t: 'Nobody works on the order for tomorrow', x: `${o.who} wants ${o.n} ${D.many(D.TYPES[s.type].item)} tomorrow, and the ${this.called(s)} is closed then.`, go: ['Plan tomorrow', 'cal'] }); }
      if (this.learning() || S.day < 10 || S.shops.length > 6 || S.day - (S.preDay || 0) < GAP || (S.inbox || []).some(e => e.type === 'order') || this.rnd() > .3) return; const L = S.shops.filter(s => this.preMay(s) && s.rep >= 40 && !s.work && !this.preAll(s.id).length); if (!L.length) return; const s = this.pick(L), d = S.day + 4 + Math.floor(this.rnd() * 5), t = D.TYPES[s.type], x = this.dayAt(s, s.price).n; if (x < 12) return;
      const r5 = v => Math.max(5, Math.round(v / 5) * 5), n = r5(x * (.3 + this.rnd() * .45)), st = this.priceStep(s), p = Math.max(Math.ceil(this.unitCost(s) * 1.15), Math.round(s.price * (1 - .03 - .12 * n / x) / st) * st), [who, why] = WHO[Math.floor(this.rnd() * WHO.length)]; S.preDay = S.day; S.events.push({ type: 'order', id: s.id, n, p, day: d, who, x: why });
    },
    // ---- the cart goes where the people are: s.route = '' | 'noon' | 'eve' | 'both' ------------------------------------
    cartOf(s) { const t = D.TYPES[s.type], a = D.START[s.type]; return !!(this.S.flow && t.food && !s.fl && (['stand', 'fishball'].includes(s.type) || a && a.stall)); },
    routeNo(s) { return s.size ? 'There are tables beside it now, so it stays where it is' : s.work ? 'The builders are there' : ''; },
    stops(s, day) { if (!s.route || !this.cartOf(s) || this.routeNo(s)) return []; const wx = this.weather(day); return wx === 'storm' ? [] : ROUTES[s.route].filter(k => k !== 'noon' || this.dow(day) < 5); }, // no school on Saturday and Sunday
    stopAt(s, k) { const q = TRIP[k]; return s.route !== 'both' || !this.stops(s, this.S.day).includes('noon') ? q : k === 'noon' ? { ...q, back: q.go } : { ...q, out: TRIP.noon.go, there: TRIP.noon.go + 2 }; }, // both: straight from one to the other
    stopMore(s, k, day) { return TRIP[k].more / this.spotOf(s) * (this.weather(day) === 'rain' ? .5 : 1); }, // how many more people you meet there
    stopMiss(s, k) { const q = this.stopAt(s, k); return MISS * (this.comeBy0(s, Math.min(LAST, q.back)) - this.comeBy0(s, q.out)); }, // your own customers who find an empty place
    stopAll(s, day) { return this.stops(s, day).reduce((a, k) => a + this.stopMore(s, k, day) - this.stopMiss(s, k), 1); },
    stopCrowd(s, r) { // who comes at the stops, and nobody while you push the cart
      if (!s.route || !r || !r.open || !r.arr.length) return; const L = this.stops(s, this.S.day); if (!L.length) return; const all = this.stopAll(s, this.S.day), Q = L.map(k => this.stopAt(s, k)), off = t => Q.some(q => t >= q.out - WALK && t < q.there - WALK || t >= q.go - WALK && t < q.back - WALK); let i = 0; r.arr.sort(() => this.rnd() - .5);
      L.forEach((k, j) => { const q = Q[j], span = Math.min(q.go, LAST + WALK) - q.there; for (let n = Math.round(r.arr.length * this.stopMore(s, k, this.S.day) / all); n > 0 && i < r.arr.length; n--) r.arr[i++] = q.there - WALK + this.rnd() * span; }); for (; i < r.arr.length; i++) while (off(r.arr[i])) r.arr[i] = this.rnd() * LAST; r.arr.sort((a, b) => a - b);
    },
    awayAt(s) { // '' at its place, 'road' while you push it, 'school' or 'terminal'
      const S = this.S, t = S.t; if (!s || !s.route || S.phase !== 'day' || S.evening) return ''; const r = this.T.shops[s.id]; if (!r || !r.open) return ''; for (const k of this.stops(s, S.day)) { const q = this.stopAt(s, k); if (t >= q.out && t < q.back) return t < q.there || t >= q.go ? 'road' : k === 'noon' ? 'school' : 'terminal'; } return '';
    },
    setRoute(id, k) { const s = this.shop(id); if (!s || !ROUTES[k] || !this.cartOf(s) || k && this.routeNo(s)) return false; if (k) s.route = k; else delete s.route; return true; },
    routeWorth(s, k) { // an average day of the next week with this way, against staying: { more, lost, pay, net, tired }
      const was = s.route, c = this.unitCost(s), keep = Math.max(0, s.price - c), R = { a: 0, n: 0, w: 0, fee: 0, tired: 0 }; let days = 0; try {
        for (let i = 1; i < 8; i++) { const d = this.S.day + i, q = this.planFor(d), me = q.k === 'shop' && q.id === s.id, crew = this.staffOn(s, d).length + (me ? 1 : 0); if (!crew || this.weather(d) === 'storm' || this.idle(s, d)) continue; days++; delete s.route; const w0 = this.demand(s, d, me), n0 = this.served(s, w0, crew); if (k) s.route = k; const L = this.stops(s, d), w1 = this.demand(s, d, me), all = w0 * L.reduce((a, x) => a + this.stopMore(s, x, d), 1), n1 = this.served(s, w1, crew) * (1 - (crew > 1 ? .035 : .08) * L.length); /* some find a long line when you come back to work */ R.a += n1 - n0; R.n += all - n0; R.w += all - n1; R.fee += L.length * FEE; if (me) R.tired += L.length * TIRED; }
      } finally { if (was) s.route = was; else delete s.route; } if (!days) return null; let fix = 0; if (k) for (const g in s.gear) fix += this.itemWear(s, g) / 100 * D.gearCost(s.type, g) * .45 * (ROUGH - 1) / (was && this.stops(s, this.S.day).length ? ROUGH : 1);
      const more = Math.round(R.n / days * keep * 1.07), lost = Math.round(R.w / days * keep * 1.07), fee = Math.round(R.fee / days); return { more, lost, fee, fix: Math.round(fix), net: more - lost - fee - Math.round(fix), tired: R.tired / days, ppl: Math.round(R.a / days) };
    },
    // ---- two things together: s.set = what goes with the main thing ---------------------------------------------------------
    setMay(s) { return this.S.flow && D.TYPES[s.type].food ? this.onMenu(s).filter(([x]) => TAKE[x.z]) : []; },
    setOff(x, m) { return Math.max(1, Math.round(this.itemPrice(x, m) * OFF)); },
    setTake(s, x, m, w) { const a = Sim1.MENU.SIZE[x.z].also * w; return { a: Math.min(1, a), q: TAKE[x.z] * w * Math.max(0, 1 - 2.2 * a) }; }, // a: they take it anyway. q: they take it only because of the set
    setOn(id, k) { const s = this.shop(id); if (!s) return false; if (!k) { if (!s.set) return false; delete s.set; delete s.setDay; return true; } if (!this.setMay(s).some(([x]) => x.k === k)) return false; s.set = k; s.setDay = this.S.day; return true; },
    setWorth(s, k) { // an average day: { sets, more: from people who would not have taken it, less: what those who take it anyway save, net, p }
      const [x, m] = this.setMay(s).find(([x]) => x.k === k) || []; if (!x) return null; const w = this.fits(s, x) * this.hotUp(s, k) * Sim1.MENU.ASK[m.ask || 'mid'][1] * (.55 + .45 * m.v) * this.upK(x, m), { a, q } = this.setTake(s, x, m, w), pi = this.itemPrice(x, m), off = this.setOff(x, m), c = x.c * this.menuBuy(s), n = this.dayAt(s, s.price).n * (1 - Sim1.MENU.SIZE[x.z].only * w); return { p: s.price + pi - off, was: s.price + pi, off, sets: Math.round(n * (a + q)), anyway: Math.round(n * a), more: Math.round(n * q * (pi - off - c * 1.15)), less: Math.round(n * a * off), net: Math.round(n * (q * (pi - off - c * 1.15) - a * off)), one: Math.round(s.price - this.unitCost(s) + pi - off - c), alone: Math.round(s.price - this.unitCost(s)) };
    },
    setSale(s, r, g, X, n0) {
      const k = s.set, [x, m] = this.setMay(s).find(([x]) => x.k === k) || []; if (!x || m.from > this.S.day || X && X.only) return X; const w = this.wants(s, x, m), R = r.menu = r.menu || {}, e = R[k] = R[k] || { n: 0, rev: 0, cost: 0, only: 0 }, off = this.setOff(x, m) * g, z = r.sets = r.sets || { n: 0, got: 0 };
      if (e.n > n0) { e.rev -= off; z.n += g; z.got -= off; return { ...X, amt: X.amt - off }; } if (this.rnd() >= this.setTake(s, x, m, w).q) return X;
      const p = this.itemPrice(x, m) * g - off, c = x.c * g * this.menuBuy(s); e.n += g; e.rev += p; e.cost += c; z.n += g; z.got += p - c; X = X || { amt: 0, cost: 0, only: false }; return { ...X, amt: X.amt + p, cost: X.cost + c };
    },
  };
  let Sim1 = null;
  const put = Sim => {
    Sim1 = Sim; const P = Sim.prototype, wrap = (k, f) => { const was = P[k]; if (!was) throw Error('not there: ' + k); P[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b.length ? b : a), ...a); }; };
    for (const k in add) { if (P[k]) throw Error('name taken: ' + k); P[k] = add[k]; } Sim.TRIP = TRIP; Sim.ROUTES = ROUTES; Sim.EARN = { HOLDS, FEE, TIRED, ROUGH, GAP };
    wrap('newPrice', function (f, id) { const p = f(), s = this.shop(id); if (p && s.keep) { s.keep = { n: Math.round(this.keepNow(s) * 10) / 10, day: this.S.day }; delete s.keepAsk; } return p; });
    wrap('demand', function (f, s, day) { let n = f(); if (s.route) n *= this.stopAll(s, day); return n; });
    P.comeBy0 = P.comeBy; wrap('comeBy', function (f, s, t) { const c = f(), L = s.route ? this.stops(s, this.S.day) : []; if (!L.length) return c; let n = c, all = 1; for (const k of L) { const q = this.stopAt(s, k), m = this.stopMore(s, k, this.S.day), e = Math.min(q.go - WALK, LAST), x = this.stopMiss(s, k); n += m * clamp((t - q.there + WALK) / (e - q.there + WALK), 0, 1) - x * c; all += m - x; } return clamp(n / all, 0, 1); });
    wrap('runShop', function (f, s) { const r = this.T.shops[s.id], was = this.pre; if (s.route && r && r.open && this.awayAt(s) === 'road') this.pre = true; try { return f(); } finally { this.pre = was; } });
    wrap('openShop', function (f, s) { // the money for an order is kept back, so that the counter does not use it up
      const S = this.S, o = S.pre && this.preAll(s.id).find(o => o.day === S.day && !o.made), hold = o ? Math.max(0, Math.min(S.cash, Math.round(o.n * this.unitCost(s)))) : 0; S.cash -= hold; try { f(); } finally { S.cash += hold; } if (S.pre) this.preMorning(s, this.T.shops[s.id]); this.stopCrowd(s, this.T.shops[s.id]);
    });
    wrap('costRaw', function (f, s, d) { const n = f(); return n < 0 || !this.S.pre ? n : n + this.preAll(s.id).reduce((a, o) => a + (o.day === d ? o.n * this.unitCost(s) : 0), 0); });
    wrap('coming', function (f, day, early) { let n = f(); if (this.S.pre) for (const o of this.S.pre) if (o.day < day || !early && o.day === day) n += o.n * o.p - o.half; return n; });
    wrap('nightCosts', function (f, s, r) { let c = f(); const L = s.route && r && r.open ? this.stops(s, this.S.day) : []; if (L.length) { const n = L.length * FEE; this.book('other', -n); c += n; if (this.S.act && this.S.act.k === 'shop' && this.S.act.id === s.id) this.S.health = clamp(this.S.health - L.length * TIRED, 1, 100); } const h = s.hist[s.hist.length - 1]; if (h && h.day === this.S.day && r) { if (r.sets) h.sets = [Math.round(r.sets.n), Math.round(r.sets.got)]; if (r.pre) h.pre = r.pre; if (L.length) h.route = s.route; } return c; });
    wrap('itemWear', function (f, s) { return f() * (s.route && this.cartOf(s) && !s.size ? ROUGH : 1); });
    wrap('menuSale', function (f, s, r, g) { const n0 = s.set && r.menu && r.menu[s.set] ? r.menu[s.set].n : 0, X = f(); return s.set ? this.setSale(s, r, g, X, n0) : X; });
    wrap('itemPrice', function (f, x, m) { const p = f(); return m.up ? Math.round(p + m.up) : p; });
    wrap('wants', function (f, s, x, m) { return f() * this.upK(x, m); });
    wrap('dropItem', function (f, id, k) { const s = this.shop(id); if (s && s.set === k) delete s.set; return f(); });
    wrap('become', function (f, s) { const r = f(); for (const k of ['set', 'setDay', 'route', 'keep', 'keepAsk', 'keepNo']) delete s[k]; return r; });
    wrap('endDay', function (f) { if (!this.S.flow) return f(); if (this.S.pre) for (const s of this.S.shops.slice()) this.preDone(s, this.T.shops[s.id]); const r = f(); this.keepNight(); this.preNight(); return r; });
    wrap('bust', function (f) { delete this.S.pre; return f(); });
  };
  if (node) module.exports = put; else put(root.Sim);
})(typeof window !== 'undefined' ? window : this);
