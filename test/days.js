// Checks closed days, and choosing the day the builders come: node test/days.js
const assert = require('assert'), Sim = require('../src/sim.js'), D = require('../src/data.js');
for (const n of ['Lunch tables', ...D.GEAR.stand.filter(x => ['big', 'more'].includes(x[0])).map(x => x[1])]) D.HOUSE.add(n); // here they need builders, so that the days can be checked
const game = (seed, id) => {
  const g = new Sim(null, seed), S = g.S; g.begin('stand'); g.beginSmall(); g.skipGuide(); S.cash = 5e5;
  if (id) { S.deals[id] = { state: 'signed', steps: { lot: 1, supply: 1, permit: 1 }, terms: g.termsOf(id), build: 0, paid: true, met: 3 }; g.openNow(id); } return g;
};
const run = (g, to, each) => { for (let i = 0; i < 9e5 && g.S.day < to; i++) { if (g.S.events.length) g.S.events.shift(); if (g.S.evening) { if (each) each(g); g.S.health = 90; g.goOn(); } g.tick(.05); } };
const T = {
  'a school canteen is closed at weekends, and the game says so before'() {
    const g = game(3, 'canteen'), s = g.shop('canteen'); run(g, s.party ? s.party.day + 1 : 9); g.hire((g.S.pool[0] || (g.refreshPool(), g.S.pool[0])).id, 'canteen'); g.S.staff[s.staff[0]].wd = 2;
    for (let d = g.S.day + 1; d < g.S.day + 15; d++) { const c = g.closedOn(s, d), wd = g.dow(d); if (wd > 4) assert.equal(c.k, 'idle'); else if (wd === 2) assert.equal(c.k, 'nobody'); else if (g.weather(d) !== 'storm') assert.equal(c, null); }
    assert(g.closedDays(s, 14).some(x => x.k === 'idle' && x.days.length === 4)); assert.equal(g.dayLoss(s, [...Array(9)].map((_, i) => g.S.day + 1 + i).find(d => g.dow(d) === 5)), 0);
  },
  'the best start uses days that are closed anyway'() {
    const g = game(4, 'canteen'), s = g.shop('canteen'); s.hist = [...Array(7)].map((_, i) => ({ day: i, open: true, sold: 50, profit: 2000, wx: 'sun' })); delete s.party; g.hire(g.S.pool[0].id, 'canteen'); g.S.staff[s.staff[0]].wd = 6;
    const k = ['nice', 'more', 'big', 'fast'].find(k => D.workDays('canteen', k, false) === 2), b = g.bestStart(s, k, false); assert.equal(g.dow(b), 5, 'Saturday'); assert.equal(g.workLoss(s, k, false, b), 0); assert(g.workLoss(s, k, false, b + 2) > 1500);
  },
  'builders come on the chosen day, can be moved before, and not after'() {
    const g = game(5), s = g.shop('stand'); run(g, 2); const d0 = g.S.day, c = g.S.cash, n = D.workDays(s.type, 'big', false); assert(!g.upgrade('stand', 'big', false, d0)); assert(!g.upgrade('stand', 'big', false, d0 + 40)); assert.equal(g.S.cash, c);
    assert(g.upgrade('stand', 'big', false, d0 + 4)); assert(g.S.cash < c); const paid = g.S.cash; assert(!g.works(s, d0 + 3)); assert(g.works(s, d0 + 4)); assert(g.moveWork('stand', d0 + 3)); assert.equal(g.S.cash, paid, 'moving is free'); assert(!g.upgrade('stand', 'more', false, d0 + 9), 'one job at a time');
    run(g, d0 + 3); assert(!s.gear.big); assert.equal(s.hist[s.hist.length - 1].open, g.weather(d0 + 2) !== 'storm'); assert(!g.moveWork('stand', d0 + 8)); assert.equal(g.closedOn(s, d0 + 3).k === 'nobody', false); run(g, d0 + 3 + n); assert(s.gear.big); assert(!s.work);
  },
  'one shop alone: a planned rest day costs nothing extra'() {
    const g = game(6), s = g.shop('stand'); run(g, 5); const d = g.S.day + 3; assert(g.dayLoss(s, d) > 0); g.S.plan[d] = { k: 'rest' }; assert.equal(g.closedOn(s, d).k, 'nobody'); assert.equal(g.dayLoss(s, d), 0); assert.equal(g.closedOn(s, d + 1), null);
  },
  'people are not paid extra for builders on a day without customers'() {
    const g = game(7, 'canteen'), s = g.shop('canteen'); g.hire(g.S.pool[0].id, 'canteen'); const p = g.S.staff[s.staff[0]]; p.wd = 2; let sat = s.party ? s.party.day + 1 : 8; while (g.dow(sat) !== 5) sat++;
    run(g, sat - 1); if (!g.S.staff[p.id]) return; s.gear = {}; delete s.work; assert(g.upgrade('canteen', 'nice', false, sat)); let due; run(g, sat + 1, () => { if (g.S.day === sat - 1) due = p.due; if (g.S.day === sat) assert(p.due === due || p.due < due, 'no salary on a Saturday'); });
  },
};
(async () => { let bad = 0; for (const k in T) try { T[k](); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + '\n     ' + e.stack.split('\n').slice(0, 4).join('\n')); } process.exit(bad ? 1 : 0); })();
