// Checks the rules of the bigger business without a page: node test/company.js
const Sim = require('../src/sim.js'), D = require('../src/data.js'), assert = require('assert');
const make = (seed, ch = 4) => { const g = new Sim(null, seed || 5), S = g.S; g.begin('stand'); S.cash = 1e8; S.ch = ch; S.shops[0].rec = 3; g.recs = () => 3; g.books = () => 4; return g; };
const open = (g, id) => { g.S.deals[id] = { state: 'signed', steps: { lot: 1, supply: 1, permit: 1 }, terms: g.termsOf(id), build: 0, paid: true, met: 3 }; g.openNow(id); return g.shop(id); };
const staff = (g, at, n, o) => { const out = []; for (let i = 0; i < n; i++) { const p = Object.assign(g.applicant(), { honest: true, trained: .95, days: 40, ambition: 0 }, o); g.S.staff[p.id] = p; g.shop(at).staff.push(p.id); out.push(p); } return out; };
const days = (g, n, each) => { const to = g.S.day + n; let guard = 0; while (g.S.day < to) { if (++guard > 3e6) throw new Error('stuck'); while (g.S.events.length) { const e = g.S.events[0]; if (each && each(e)) continue; g.S.events.shift(); } if (g.S.t === 0 && g.S.phase === 'night') g.goOn(); g.S.health = 90; g.tick(.1); } };
const T = {
  'staying small gets harder, and growing or equipment stops it'() {
    const g = make(5, 0), S = g.S; S.day = 30; assert.equal(g.copycats(), 0); assert.equal(g.smallBuyer(), 0); S.day = 130; assert.equal(g.copycats(), 3); assert(g.smallBuyer() > .08);
    g.shop('stand').gear = { seen: 1, fast: 1 }; assert.equal(g.copycats(), 2, 'equipment delays'); open(g, 'canteen'); assert.equal(g.copycats(), 0); const half = g.smallBuyer(); open(g, 'milktea'); assert.equal(g.smallBuyer(), 0); assert(half > .04);
    const h = make(6, 0), seen = []; days(h, 50, e => { if (e.type === 'small') seen.push([e.k, h.S.day]); }); assert.deepEqual(seen, [['supply', 24], ['copy', 44]], 'warned before each starts');
  },
  'every part of town is open from the start, and you can ask about any business'() {
    const g = make(3, 0), S = g.S; S.cash = 3e5; S.day = 20; assert.equal(g.ideas().length, Object.keys(D.DEALS).length); assert.equal(g.findBiz('hotel').length > 0, true); assert(g.seek('coffee')); S.day = 21; S.nextRib = 0; delete S.guide; g.morning(); assert.equal(S.deals.coffee.state, 'open', 'Uptown calls back the next day');
    const old = JSON.parse(JSON.stringify(S)); old.deals.hotel.back = 1e9; const h = new Sim(old); assert(h.S.deals.hotel.back < h.S.day + 90, 'a save from before the change is opened up too');
  },
  'a business costs about what it can earn back: more in the better places, never out of reach'() {
    const g = make(5, 0); g.S.day = 60; const T = {}; for (const id in D.DEALS) { const d = D.DEALS[id], n = (d.cost - (d.fund || 0)) / (g.promise(id).left * (1 - (d.share || 0))); assert(n > 15 && n < 200, `${id} takes ${Math.round(n)} days`); assert(D.TYPES[id].up[1] < d.cost * (D.LOTS[id].dist === 'old' ? 2 : .75), id + ' equipment'); const k = D.LOTS[id].dist; (T[k] = T[k] || []).push(n); }
    const m = Object.keys(D.DISTRICTS).map(k => T[k].reduce((a, b) => a + b) / T[k].length); for (let i = 1; i < m.length; i++) assert(m[i] > m[i - 1] * .95, `${m.map(Math.round)}`);
  },
  'land: buy, no rent, sell slow or fast, nothing gained by buying and selling at once'() {
    const g = make(), S = g.S, s = open(g, 'bakery'), c = S.cash, p = g.landPrice('bakery'); assert(g.buyLand('bakery')); assert.equal(S.cash, c - p); assert.equal(g.rentOf(s), 0); assert(!g.buyLand('bakery'), 'once'); assert(g.landNet('bakery', false) < p);
    const n = g.sellLand('bakery', true); assert(n < p * .75); assert.equal(g.rentOf(s), s.rent); g.buyLand('hotel'); assert(g.parking() > 0); g.sellLand('hotel'); assert(S.land.hotel.sale > S.day + 4); days(g, 13); assert(!S.land.hotel, 'a buyer came');
    const early = make(5, 0); assert(early.buyLand('hotel'), 'land is for sale everywhere');
  },
  'land prices move, but stay sane for years'() { for (let seed = 1; seed <= 40; seed++) { const g = make(seed); let hi = 0, lo = 9; for (g.S.day = 1; g.S.day < 1000; g.S.day += 7) { g.landWeek(); for (const k in g.S.landIx) { hi = Math.max(hi, g.S.landIx[k]); lo = Math.min(lo, g.S.landIx[k]); } } assert(hi < 4 && lo > .45, hi + ' ' + lo); } },
  'maintenance keeps a shop fine, neglect breaks it'() {
    const run = care => { const g = make(8), s = open(g, 'grill'); staff(g, 'grill', 2); staff(g, 'stand', 1); s.care = care; g.S.act = { k: 'rest' }; days(g, 120); return [s.cond, g.S.ledger.reduce((a, l) => a + (l.repair || 0), 0), g.drag(s).slow]; };
    const a = run(true), b = run(false); assert(a[0] > 85); assert(b[0] < 60); assert(b[2] > 1); const g = make(), s = g.shop('stand'); s.cond = 40; const c = g.fixCost(s), m = g.S.cash; assert(g.service('stand')); assert.equal(g.S.cash, m - c); assert.equal(s.cond, 100);
  },
  'deliveries cost more outside Old Town, until a van or a trucking company'() { const g = make(), a = open(g, 'grill'); assert.equal(g.haul(g.shop('stand')), 0); assert(g.haul(a) > 0); g.buyVan(); assert.equal(g.haul(a), 0); g.sellVan(); assert(g.haul(a) > 0); open(g, 'trucks'); g.T.shops.trucks = { open: true }; assert.equal(g.haul(a), 0); },
  'every business has a way to be run, and each answer changes something'() {
    for (const k in D.TYPES) { const w = D.STYLES[D.TYPES[k].style]; assert(w, k); assert.equal(w.opts.length, 3); } const g = make(), s = open(g, 'bakery'), c = g.unitCost(s); g.setHow('bakery', 2); assert(g.unitCost(s) > c); g.setHow('bakery', 0); assert(g.unitCost(s) < c); assert(!g.setHow('bakery', 7)); open(g, 'canteen'); assert.equal(g.kin('grill'), 3);
  },
  'suppliers: regulars pay less, friends fade, unpaid credit hurts'() {
    const g = make(), s = open(g, 'bakery'), own = () => g.unitCost(s) / g.basket(s), c = own(); /* what the supplier asks, without the market */ days(g, 80); const k = g.sup('food'); assert.equal(g.tie(k.warm[0]), 1 + (k.warm[0] >= 45)); g.visit('sup-food'); assert(!g.visit('sup-food'), 'one at a time'); g.visited('sup-food'); k.warm[0] = 95; k.seen = g.S.day; assert(own() < c * .9); days(g, 60); assert(k.warm[0] < 90, 'fades');
    assert(!g.switchTo('food', 2), 'must find them first'); g.visited('find-food'); g.sup('food').deal = null; assert(g.switchTo('food', 2)); assert(g.supRate('food') > 1); g.S.sup.food.warm[2] = 100; assert(Math.abs(g.supRate('food') - 1.04 * .8) < 1e-9); g.S.tab = { owe: 1e12, due: g.S.day, cut: false }; g.S.cash = 0; days(g, 1); assert(g.S.sup.food.warm[2] < 80);
  },
  'a shop never buys for more people than it can serve, and the forecast is close'() {
    for (const [type, seeds] of [['stand', 8], ['fishball', 8]]) { let made = 0, sold = 0, said = 0; for (let k = 1; k <= seeds; k++) { const g = new Sim(null, k); g.begin(type); g.S.cash = 1e5; const s = g.shop('stand'); s.rep = 75; for (let d = 0; d < 5; d++) { const e = g.expect(s, g.S.day + 1, true); g.S.events = []; g.S.evening = false; while (g.S.phase === 'day') g.tick(.1); while (g.S.phase === 'night') { g.S.events = []; g.goOn(); g.tick(.1); } const h = s.hist[s.hist.length - 1]; made += h.made; sold += h.sold; if (d < 4) said += e.n; } } assert(made < sold * 1.4, `${type}: made ${made}, sold ${sold}`); assert(Math.abs(said / (sold * .8) - 1) < .25, `${type}: said ${said}, sold ${sold * .8}`); }
  },
  'sold out is counted once, and every lost customer has a reason'() { const g = new Sim(null, 4); g.begin('stand'); const s = g.shop('stand'); s.auto = false; s.batch = 20; for (let d = 0; d < 4; d++) { while (g.S.phase === 'day') g.tick(.1); while (g.S.phase === 'night') { g.S.events = []; g.goOn(); g.tick(.1); } } const h = s.hist[s.hist.length - 1], w = h.why; assert(h.lost > 10); assert.equal(h.lost, (w.long || 0) + (w.soldout || 0)); },
  'a promise for one day goes on the board, but never over a meeting'() { const g = make(), S = g.S, e = d => ({ id: 'party' + d, label: 'Serve the party', short: 'Party', lot: 'stand', from: d, until: d, ok: {}, bad: {} }); g.apply({ errand: e(S.day + 3) }); assert.equal(g.planFor(S.day + 3).id, 'party' + (S.day + 3)); S.plan[S.day + 4] = { k: 'meet', id: 'bakery' }; g.apply({ errand: e(S.day + 4) }); assert.equal(g.planFor(S.day + 4).k, 'meet'); },
  'partners who are friends take less'() { const g = make(), s = open(g, 'milktea'); assert(s.share > 0); g.pal('milktea').warm = 95; assert(Math.abs(g.shareOf(s) - s.share / 2) < 1e-9); },
  'technology goes out of date'() { const g = make(), s = open(g, 'studio'); g.S.day += 100; assert(g.stale(s) > .15); assert(g.release('studio')); assert.equal(g.stale(s), 0); assert(!g.release('studio'), 'not twice in a row'); },
  'store managers fill empty places, and lead only their own shop'() {
    const g = make(), s = open(g, 'grill'), [p] = staff(g, 'grill', 1), q = staff(g, 'stand', 1)[0]; q.days = 5; assert(!g.makeHead(q.id), 'too new'); assert(g.makeHead(p.id)); assert.equal(g.managerOf('grill').id, p.id); assert(!g.managerOf('stand')); days(g, 6); assert(s.staff.length >= g.needed(s)); g.transfer(p.id, 'stand'); assert(!g.headOf('grill'));
  },
  'corruption: hidden in costs, never in missing cash, and being liked does not lower it'() {
    const run = (loyal, seed) => { const g = make(seed), S = g.S; g.squeeze = () => {}; open(g, 'grill'); open(g, 'fish'); staff(g, 'fish', 2); const [p] = staff(g, 'grill', 3, { honest: false }); g.books = () => 4; g.S.pool = []; g.makeHead(p.id); let start = 0; for (let i = 0; i < 120 && !start; i++) { p.loyal = loyal; g.S.day++; S.ledger.push({ day: S.day }); if (S.ledger.length > 60) S.ledger.shift(); g.T.shops = { stand: { rev: 0 }, grill: { rev: 9000 }, fish: { rev: 0 } }; g.graftDay(); if (p.skim) start = i; } return start || 120; };
    let a = 0, b = 0; for (let s = 1; s < 40; s++) { a += run(-2, s); b += run(3, s); } assert.equal(a, b, 'the same with or without a good relationship');
    const g = make(3), S = g.S; open(g, 'grill'); const [p] = staff(g, 'grill', 2, { honest: false }); g.makeHead(p.id); p.skim = 1; g.T.shops = { stand: { rev: 0 }, grill: { rev: 20000 } }; const w = g.today().wages || 0, m = g.today().mistakes || 0; g.graftDay(); assert(g.today().wages < w); assert.equal(g.today().mistakes || 0, m); assert(p.grab > 0);
  },
  'an audit finds the guilty and never accuses the innocent'() {
    let found = 0; for (let s = 1; s < 60; s++) { const g = make(s), S = g.S; open(g, 'grill'); open(g, 'fish'); const [p] = staff(g, 'grill', 1), [q] = staff(g, 'fish', 1); g.makeHead(p.id); g.makeHead(q.id); p.skim = .8; p.grab = 50000; assert(g.orderAudit()); assert(!g.orderAudit()); S.day = S.audit; S.nextTip = 1e9; g.graftMorning(); const e = S.events.filter(x => x.type === 'graft'); assert(!e.some(x => x.id === q.id)); found += e.length; } assert(found > 40 && found < 59, 'about 85%: ' + found);
  },
  'a trial takes three days, and going matters'() {
    const run = (go, seed) => { const g = make(seed), S = g.S; open(g, 'grill'); const [p] = staff(g, 'grill', 1, { honest: false }); g.makeHead(p.id); p.grab = 200000; p.skim = 1; p.proof = 2; assert(g.sue(p.id)); assert(!S.staff[p.id], 'they leave'); let v = null, came = 0; const was = g.court.bind(g); g.court = c => { came += c; was(c); }; let to = 0; while (!v && to++ < 40) { if (!go) for (const d in S.plan) if (S.plan[d].id === 'hearing') S.plan[d] = { k: 'rest' }; days(g, 1, e => { if (e.type === 'verdict') v = e; }); } assert(v, 'it ends'); assert.equal(came, go ? 3 : 0); assert(!S.case); assert.equal(S.errands.length, 0); return v.win ? 1 : 0; };
    let a = 0, b = 0; for (let s = 1; s < 81; s++) { a += run(true, s); b += run(false, s); } assert(a > b + 12, a + ' wins when you go, ' + b + ' when you do not');
  },
  'living costs rise with time and with success, and fall again'() { const g = make(5, 0), a = g.living(); g.S.day = 200; const b = g.living(); assert(b > a * 1.15); g.S.ch = 1; assert.equal(g.living(), b, 'still two shops or fewer'); for (const k of ['canteen', 'milktea', 'bakery']) open(g, k); assert(g.living() > b * 1.4); },
  'tax: small businesses pay on sales, big ones on profit too'() { const g = make(), S = g.S; S.qSales = 1e5; S.qProfit = 1e5; assert.equal(g.taxDue(), 3000); S.qProfit = 1.2e6; assert.equal(g.taxDue(), 203000); },
  'land saves you from bankruptcy before the shops are sold'() { const g = make(), S = g.S; open(g, 'bakery'); staff(g, 'bakery', 2); g.buyLand('hardware'); S.cash = -g.limit() - 20000; S.broke = 4; days(g, 1); assert(!S.land.hardware); assert(g.shop('bakery')); assert(!S.busts); },
};
let bad = 0; for (const n in T) if (n.includes(process.argv[2] || '')) try { T[n](); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.stack.split('\n').slice(0, 5).join('\n     ')); }
process.exit(bad ? 1 : 0);
