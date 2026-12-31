// Checks the questions during the day, the office reports, and a business that loses money: node test/ask.js
const Sim = require('../src/sim.js'), D = require('../src/data.js'), assert = require('assert');
// one shop with a manager, in the middle of a day
const make = seed => {
  const g = new Sim(null, seed || 4); g.begin('stand'); g.beginSmall(); g.skipGuide(); while (g.learning()) g.nextStep(); const S = g.S, s = S.shops[0]; S.cash = 1e5; S.stop = 'day'; Object.assign(s.gear, { keep: 1, fast: 1 });
  for (let i = 0; i < 2; i++) { const q = Object.assign(g.applicant(), { honest: true, trained: 1, days: 60, hired: 1 }); S.staff[q.id] = q; s.staff.push(q.id); } g.makeHead(s.staff[0]); day(g, 20); return g;
};
const day = (g, t) => { const S = g.S; let i = 0; while (!(S.phase === 'day' && !S.evening && S.t > t)) { if (++i > 3e5) throw Error('stuck'); S.events = []; if (S.evening) { S.plan = {}; S.habit = { k: 'shop', id: 'stand' }; S.health = 100; g.goOn(); } g.tick(.05); } S.events = []; g.T.ask = null; g.T.asks = 0; g.T.askFrom = 0; };
const calm = g => { for (const s of g.S.shops) { s.use = {}; for (const k in s.gear) s.use[k] = 95; s.cond = 95; const r = g.T.shops[s.id]; r.stock = 999; } g.S.req = []; g.S.nayDay = {}; };
const T = {
  'nobody asks when all is well, and never twice more than two times a day'() {
    const g = make(); calm(g); assert.equal(g.asked(), null); const s = g.S.shops[0]; s.use = { fast: 5, keep: 5 }; assert.equal(g.asked().k, 'fix'); g.askDone(false); assert.equal(g.asked(), null, 'not at once again'); g.S.t += 10; assert.equal(g.asked().k, 'fix', 'the other thing'); g.askDone(false); g.S.t += 10; s.cond = 5; assert.equal(g.asked(), null, 'two are enough');
  },
  'more food: you pay, and it is there to sell'() {
    const g = make(5); calm(g); const r = g.T.shops.stand; r.stock = 1; r.topped = false; const a = g.asked(); assert.equal(a.k, 'stock'); const c = g.S.cash, n = r.stock; assert(g.askDone(true)); assert.equal(g.S.cash, c - a.c); assert.equal(r.stock, n + a.L[0].n); assert(r.topped); g.S.t += 10; r.stock = 1; assert(!g.askings().some(x => x.k === 'stock'), 'once a day');
  },
  'a repair: yes fixes it, no waits three days and stays on the evening list'() {
    const g = make(6), s = g.S.shops[0]; calm(g); s.use.fast = 5; g.asked(); assert(g.askDone(true)); assert(g.itemAt(s, 'fast') > 90);
    s.use.keep = 5; g.S.t += 10; assert(g.byDay(s, 'keep'), 'not in the evening yet'); g.asked(); g.askDone(false); assert(!g.byDay(s, 'keep'), 'you put it off, so the evening shows it'); g.S.day += 3; assert(g.byDay(s, 'keep'), 'they ask again');
  },
  'no money: yes is not possible, and nothing changes'() { const g = make(7), s = g.S.shops[0]; calm(g); s.use.fast = 5; g.asked(); g.S.cash = 1; assert(!g.askDone(true)); assert(g.T.ask); assert.equal(g.S.cash, 1); assert(g.askDone(false)); },
  'something new is bought at the price they named, and leaves the list'() {
    const g = make(8), s = g.S.shops[0], S = g.S; calm(g); delete s.gear.nice; const fair = D.gearCost(s.type, 'nice'); S.req = [{ n: 1, shop: s.id, k: 'nice', kind: 'new', fair, cost: fair, by: 'Ana', who: s.staff[0], why: 'People want to sit down.', day: S.day }]; assert.equal(g.reqTonight().length, 0); assert.equal(g.asked().k, 'buy'); const c = S.cash; assert(g.askDone(true)); assert.equal(S.cash, c - fair); assert.equal(S.req.length, 0);
  },
  'without people nobody asks, and the evening shows everything'() { const g = make(9), s = g.S.shops[0]; calm(g); s.use.fast = 5; s.staff = []; assert.equal(g.asked(), null); assert(!g.byDay(s, 'fast')); },
  'one person fewer never brings more than the salary, and counts what is not served'() {
    const g = make(14), s = g.S.shops[0], w = s.staff.map(i => g.S.staff[i].wage), v = g.without(s, 1), n = s.staff.length; assert(v < Math.max(...w)); assert.equal(s.staff.length, n, 'only a guess, nobody moved'); const cash = g.S.cash; g.rescue(s); assert.equal(g.S.cash, cash);
  },
  'days that run without a stop have no questions, so the evening list keeps them'() { const g = make(13), s = g.S.shops[0]; calm(g); s.use.fast = 5; g.S.stop = 'none'; assert.equal(g.asked(), null); assert(!g.byDay(s, 'fast')); },
  'a sold shop does not break an open question'() { const g = make(10), s = g.S.shops[0]; calm(g); g.T.shops.stand.stock = 1; g.T.shops.stand.topped = false; assert(g.asked()); delete g.T.shops[s.id]; assert(g.askDone(true)); },
  'every office job has a report with real numbers, and one evening a week'() {
    const g = make(11), S = g.S; for (const r of Object.keys(D.OFFICE)) S.office[r] = Object.assign(g.applicant(), { role: r, wage: 500 }); const at = {}; for (const r of Object.keys(D.OFFICE)) { const x = g.deskReport(r); assert(x.line && x.facts.length && x.facts.every(f => !/NaN|undefined|Infinity/.test(f.join(' '))), r); at[g.deskDay(r)] = 1; } assert(Object.keys(at).length > 1); assert(g.deskNow().length <= 7);
  },
  'why a business loses money: the parts add up, and the two weeks end with an answer'() {
    const g = make(12), S = g.S, s = S.shops[0]; s.hist = [...Array(7)].map((_, i) => ({ day: S.day - 7 + i, open: true, rev: 900, sup: 400, wage: 500, rent: 200, profit: -200, units: 20, price: s.price, made: 40, left: 20, short: 0, gone: 0, why: {}, who: [], by1: {} }));
    const x = g.rescue(s); assert.equal(x.lose, 200); assert.equal(Math.round(x.parts.reduce((a, p) => a + p[1], 0) - x.rev), x.lose); assert(x.top.length <= 3 && x.top.every(q => q.gain <= q.lost)); assert(!x.can, 'the first business is never sold');
    g.trySave(s.id); assert.equal(s.save.was, -200); g.rescueMorning(); assert.equal(S.events.length, 0); S.day = s.save.until; s.hist.forEach(h => { h.day += 14; h.profit = 300; }); g.rescueMorning(); const e = S.events[0]; assert.equal(e.type, 'saved'); assert.equal(e.was, -200); assert.equal(e.now, 300); assert(!s.save);
  },
};
for (const k in T) { T[k](); console.log('ok  ', k); }
