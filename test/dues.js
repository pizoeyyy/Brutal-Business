// Due dates, taxes explained, and what you built: node test/dues.js
const assert = require('assert'), Sim = require('../src/sim.js'), D = require('../src/data.js');
const mk = (seed, type = 'fishball') => { const g = new Sim(null, seed); g.begin(type); g.beginSmall(); while (g.learning()) g.nextStep(); g.openAll(); return g; };
const run = (g, to, f) => { const S = g.S; for (let i = 0; i < 9e5 && !(S.evening && S.day >= to); i++) { if (S.events.length) { f && S.events.forEach(f); S.events = []; } if (S.evening) { S.health = 90; g.assign(S.day + 1, { k: 'shop', id: 'stand' }); S.shops[0].batch = g.guess(S.shops[0]); g.goOn(); } g.tick(.05); } };
const T = {
  'the tax page adds up to what is really paid'() {
    const g = mk(3), S = g.S; let e = null, before = 0; S.cash = 9e4; run(g, 83); const guess = g.taxPage().all; for (let i = 0; i < 9e5 && !e; i++) { if (S.evening) g.goOn(); S.events = S.events.filter(x => { if (x.type === 'tax') e = x; return false; }); if (!e) { before = S.cash; g.tick(.05); } }
    assert(e && e.amt > 0); assert(Math.abs(e.amt - e.fromSales - e.fromProfit - e.extra) <= 2, 'the lines add up'); assert(Math.abs(guess / e.amt - 1) < .05, 'the guess the day before is close'); assert.equal(Math.round(e.base * e.rate), e.fromSales); assert.equal(e.sloppy, e.extra > 0);
  },
  'from what you kept to your money, line by line, with nothing left over'() {
    const g = mk(5, 'sarisari'), S = g.S; S.cash = 9e4; g.refreshPool(); g.hire(S.pool[0].id, 'stand'); let n = 0, got = 0, paid = 0, moved = false;
    for (let d = 2; d < 50; d++) { run(g, d, e => e.type === 'payday' && g.payStaff(1)); if (S.events.some(e => e.type === 'payday')) { S.events = []; g.payStaff(1); } if (d === 20) { S.shops[0].rep = 70; g.become(S.shops[0], 'resell', true); moved = true; continue; } const c = g.cashDay(); if (!c || d < 3) continue; n++; assert.equal(c.kept + c.L.reduce((a, x) => a + x[1], 0), c.cash, `day ${d}`); assert(!c.L.some(x => x[0] === 'rest'), `day ${d}: ${JSON.stringify(c)}`); got += c.L.some(x => x[0] === 'got'); paid += c.L.some(x => x[0] === 'paid'); }
    assert(moved && n > 40 && got > 1 && paid > 1, [n, got, paid].join());
  },
  'money that others owe you counts from the day they pay'() {
    const g = mk(5, 'sarisari'), S = g.S, s = S.shops[0]; run(g, 5); S.cash = 100; s.owed = 5000; s.payDay = 9; assert.deepEqual(g.owing().map(x => [x.amt, x.day]), [[5000, 9]]); assert.equal(g.coming(8), 0); assert.equal(g.coming(9), 5000); assert.equal(g.coming(9, true), 0);
    S.ledger = S.ledger.slice(-1); const a = g.cashBy(8), b = g.cashBy(9); assert(b - a > 4000); S.loans = [{ kind: 'family', left: 3000, pay: 3000, next: 10 }]; const x = g.dues().find(x => x.k === 'loan'); assert.equal(x.short, false); s.owed = 0; assert.equal(g.dues().find(x => x.k === 'loan').short, true);
    assert.equal(g.slowPay('resell').down, true); assert.equal(g.slowPay('fishball'), null);
  },
  'proper records take the extra quarter away'() { const g = mk(4), S = g.S; run(g, 10); const a = g.taxPage(); assert(a.extra > 0); S.shops[0].rec = 2; const b = g.taxPage(); assert.equal(b.extra, 0); assert(Math.abs(a.due / b.due - 1.25) < .01); },
  'tax on profit starts only above the free part'() { const g = mk(5), S = g.S; S.shops[0].rec = 2; S.qSales = 1e6; S.qProfit = 2e5; assert.equal(g.taxPage().fromProfit, 0); S.qProfit = 3e5; const x = g.taxPage(); assert.equal(x.over, 1e5); assert.equal(x.fromProfit, 2e4); assert.equal(x.due, 5e4); },
  'dues come in order, and count what is before them'() {
    const g = mk(6), S = g.S; run(g, 20); S.cash = 5000; g.hire(S.pool[0].id, 'stand'); S.loans.push({ kind: 'bank', amt: 2e4, left: 2e4, pay: 2000, every: 28, next: S.day + 5 }); S.tab = { owe: 4000, due: S.day + 6, cut: false }; const L = g.dues();
    assert.deepEqual(L.map(x => x.day), L.map(x => x.day).sort((a, b) => a - b)); let n = 0; for (const x of L) { n += x.amt; assert.equal(x.need, n); if (x.short) assert(x.need > S.cash && x.left < 15); } assert(L.some(x => x.k === 'tab') && L.some(x => x.k === 'loan') && L.some(x => x.k === 'pay') && L.some(x => x.k === 'tax'));
  },
  'a warning before tax day, once when all is well and again when the money is missing'() {
    for (const rich of [1, 0]) { const g = mk(7), S = g.S, W = []; run(g, 70); for (let i = 0; i < 9e5 && S.day < 84; i++) { S.events.forEach(e => e.type === 'soon' && e.k === 'tax' && W.push(S.taxDay - S.day)); S.events = []; S.cash = rich ? 9e4 : 200; if (S.evening) g.goOn(); g.tick(.05); } assert.equal(W[0], 7); assert.equal(W.length, rich ? 1 : 2, W.join()); }
  },
  'no warning in the first lessons, and none about days that are over'() { const g = new Sim(null, 8); g.begin('fishball'); g.beginSmall(); g.S.cash = 0; g.S.taxDay = 3; g.dueNight(); assert.equal(g.S.events.filter(e => e.type === 'soon').length, 0); for (const x of g.dues()) assert(x.day >= g.S.day); },
  'only looking never moves money'() { const g = mk(9), S = g.S; run(g, 30); S.loans.push({ kind: 'bank', amt: 2e4, left: 2e4, pay: 2000, every: 28, next: S.day + 2 }); const a = JSON.stringify([S.cash, S.loans, S.ledger, S.taxDay, S.qSales]); g.dues(); g.taxPage(); g.dueNight(); assert.equal(JSON.stringify([S.cash, S.loans, S.ledger, S.taxDay, S.qSales]), a); },
  'new equipment is shown on the morning it is there, once'() { const g = mk(10), S = g.S, W = []; run(g, 5); S.cash = 9e4; assert(g.upgrade('stand', 'seen', true)); run(g, 12, e => e.type === 'built' && W.push([S.day, e.k, e.done])); assert.deepEqual(W, [[6, 'seen', 6]]); },
  'an old save has no warnings yet, and goes on'() { const g = mk(11); run(g, 9); const S = JSON.parse(JSON.stringify(g.S)); delete S.dueTold; const h = new Sim(S, 1); run(h, 14); assert.equal(h.S.day, 14); },
};
let bad = 0; for (const n in T) try { T[n](); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message); } process.exit(bad ? 1 : 0);
