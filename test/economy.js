// Checks the prices everyone pays and the good and bad years: node test/economy.js [part of a name]
const Sim = require('../src/sim.js'), D = require('../src/data.js'), assert = require('assert');
const open = (g, id) => { g.S.deals[id] = { state: 'signed', steps: { lot: 1, supply: 1, permit: 1 }, terms: g.termsOf(id), build: 0, paid: true, met: 3 }; g.openNow(id); return g.shop(id); };
const make = (seed = 5) => { const g = new Sim(null, seed), S = g.S; g.begin('stand'); S.cash = 1e8; S.ch = 4; g.recs = () => 3; g.books = () => 3; S.day = 60; S.nextSlump = S.nextBig = 1e9; S.events = []; return g; };
const run = (g, n, f = () => {}) => { for (let i = 0; i < n; i++) { g.S.day++; g.S.events = []; g.ecoMorning(); f(); } }, flat = g => { for (const k in D.MARKETS) g.S.eco.ix[k] = 1; };
const T = {
  'prices go up and down, never away'() {
    let up = 0, down = 0; for (let s = 1; s <= 30; s++) { const g = make(s); run(g, 900, () => { for (const k in D.MARKETS) { const v = g.S.eco.ix[k]; assert(v >= .65 && v <= 1.7, k + ' ' + v); if (v > 1.12) up++; if (v < .93) down++; } }); } assert(up > 3000 && down > 1500, up + ' up, ' + down + ' down');
  },
  'every business says what it buys, and it never adds up to more than all of it'() { for (const k in D.TYPES) { const U = D.USES[k] || D.USES[D.TYPES[k].style]; assert(U, k); const sum = Object.values(U).reduce((a, b) => a + b, 0); assert(sum > .3 && sum <= 1.0001, k + ' ' + sum); for (const m in U) assert(D.MARKETS[m], m); } for (const n of D.NEWS) assert(D.MARKETS[n.k]); },
  'dear ingredients hurt a bakery, not a barber'() { const g = make(), a = open(g, 'bakery'), b = open(g, 'salon'); flat(g); const x = g.unitCost(a), y = g.unitCost(b); g.S.eco.ix.food = 1.3; assert(g.unitCost(a) > x * 1.15); assert.equal(g.unitCost(b), y); assert(g.extra('food') > 0); g.S.eco.ix.food = .8; assert(g.unitCost(a) < x); assert(g.extra('food') < 0); },
  'gasoline changes deliveries, vans and transport, and pulls other prices along'() {
    const g = make(), a = open(g, 'grill'), t = open(g, 'trucks'); flat(g); g.perk = () => false; const h = g.haul(a), v = g.vanDay(), c = g.unitCost(t); g.S.eco.ix.fuel = 1.4; assert(g.haul(a) > h * 1.39); assert(g.vanDay() > v); assert(g.unitCost(t) > c * 1.2);
    let hi = 0, lo = 0; for (let s = 1; s <= 40; s++) for (const p of [.5, 0]) { const q = make(s); q.S.eco.next = 1e9; q.S.eco.push.fuel = p; run(q, 28); if (p) hi += q.S.eco.ix.food; else lo += q.S.eco.ix.food; } assert(hi > lo + 1, hi + ' ' + lo);
  },
  'customers slowly accept a higher price, but less than your costs rose'() { const g = make(), s = open(g, 'bakery'), t = D.TYPES.bakery; g.S.eco.next = 1e9; const f = g.fair(s) / g.accepts(s), hold = () => { g.S.eco.push.food = .5; g.S.eco.ix.food = 1.4; }; run(g, 7, hold); const early = g.accepts(s); run(g, 140, hold); const late = g.accepts(s); assert(late > early && late > 1.03, early + ' ' + late); assert(late * f - f < (g.basket(s) - 1) * t.cost + 1, 'you still lose something'); },
  'a fixed price needs a regular, holds for eight weeks, and can be a bad idea'() {
    const g = make(), s = open(g, 'bakery'), k = g.sup('food'); flat(g); k.warm[k.at] = 0; assert(!g.lockPrice('food')); k.warm[k.at] = 95; assert(g.lockPrice('food')); assert(!g.lockPrice('food'), 'not twice'); const c = g.basket(s); assert(Math.abs(c - 1.02) < 1e-9);
    g.S.eco.ix.food = 1.4; assert.equal(g.basket(s), c); g.S.eco.ix.food = .7; assert(g.basket(s) === c && c > 1, 'you keep paying the old price'); g.S.day += 56; assert(g.basket(s) < 1);
  },
  'good years help comfort more than food, hard times are not counted twice'() { const g = make(), a = open(g, 'bakery'), h = open(g, 'hotel'); g.S.eco.temp = .8; assert(g.boom(h) > g.boom(a) && g.boom(a) > 1); const w = g.wages(); assert(w > 1); g.S.eco.temp = -.8; assert(g.boom(h) < 1 && g.wages() < 1); g.S.slump = { from: 50, until: 90, deep: 1 }; assert.equal(g.boom(h), 1); assert.equal(g.outlook(), 'hard'); },
  'loans and buildings cost more when prices are high'() { const g = make(); flat(g); const t = g.termsOf('hotel'), c = g.buildCost(t); g.S.eco.ix.build = 1.3; assert(g.buildCost(t) > c * 1.2); const pay = r => { g.S.eco.rate = r; g.S.loans = []; g.borrow('bank', 1e6); return g.S.loans[0].pay; }; assert(pay(1.6) > pay(.8)); },
  'news only comes when you can feel it, and an old game starts with normal prices'() { const g = make(); for (let i = 0; i < 400; i++) { g.S.day++; g.S.events = []; g.ecoMorning(); for (const e of g.S.events) assert(g.touches(e.k), e.k); } const old = JSON.parse(JSON.stringify(g.S)); delete old.eco; const h = new Sim(old); assert.equal(h.S.eco.ix.food, 1); h.ecoWeek(); assert(h.unitCost(h.shop('stand')) > 0); },
  'the first weeks are quiet'() { for (let s = 1; s <= 30; s++) { const g = new Sim(null, s); g.begin('stand'); g.S.day = 1; run(g, 20, () => assert(!g.S.events.length)); } },
};
let bad = 0; for (const n in T) if (!process.argv[2] || n.includes(process.argv[2])) try { T[n](); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + String(e.stack).split('\n').slice(0, 6).join('\n     ')); }
process.exit(bad ? 1 : 0);
