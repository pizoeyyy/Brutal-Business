// Short on payday: who lends, and moving the date. node test/payday.js
const assert = require('assert'), Sim = require('../src/sim.js'), D = require('../src/data.js');
const mk = seed => { const g = new Sim(null, seed); g.begin('fishball'); g.beginSmall(); while (g.learning()) g.nextStep(); g.openAll(); g.hire(g.S.pool[0].id, 'stand'); return g; };
const run = (g, to, f) => { const S = g.S; for (let i = 0; i < 9e5 && !(S.evening && S.day >= to); i++) { if (S.events.length) { f && S.events.slice().forEach(f); S.events = S.events.filter(e => e.keep); } if (S.evening) { S.health = 90; g.assign(S.day + 1, { k: 'shop', id: 'stand' }); S.shops[0].batch = g.guess(S.shops[0]); g.goOn(); } g.tick(.05); } };
const owe = (g, cash) => { const p = Object.values(g.S.staff)[0]; p.quit = 0; p.due = 5000; p.adv = 0; p.shifts = 10; p.loyal = 0; g.S.cash = cash; g.S.events = [{ type: 'payday' }]; return p; };
const T = {
  'a salary is a cost once, on the day it is worked, and leaves your hand once, on payday'() {
    const g = mk(21), S = g.S; S.cash = 5e4; for (const l of S.ledger) for (const k of ['wages', 'paid', 'kept']) delete l[k]; for (const p of Object.values(S.staff)) { p.due = 0; p.adv = 0; } const sum = k => S.ledger.reduce((a, l) => a + (l[k] || 0), 0); let days = 0;
    for (let i = 0; i < 9e6 && S.day < 40; i++) { while (S.events.length) if (S.events.shift().type === 'payday') { const c = S.cash, d = g.payroll(), p = Sim.profit(g.today()); g.payStaff(1); assert.equal(Math.round(c - S.cash), Math.round(d)); assert.equal(Sim.profit(g.today()), p, 'payday does not lower the profit'); days++; }
      if (S.evening) { const x = g.payToday(); assert.equal(x.sofar, Math.round(g.payroll())); if (x.sofar) assert(x.day > S.day); g.assign(S.day + 1, { k: 'shop', id: 'stand' }); S.health = 90; g.goOn(); } g.tick(.1); }
    const owed = Object.values(S.staff).reduce((a, p) => a + (p.due || 0) - (p.adv || 0), 0); assert(days > 1); assert(Math.abs(-sum('wages') + sum('paid') - owed) < 2, `${sum('wages')} ${sum('paid')} ${owed}`);
  },
  'lenders show what it costs, and the cheapest that is enough'() {
    const g = mk(1); let L = g.lenders(4000); assert.deepEqual(L.filter(x => !x.no).map(x => x.k), ['family', '56']); const f = L[0].amts[0], l = L[1].amts; assert(f.best && f.enough); assert.equal(l[0].back, 6000); assert.equal(l[0].day * 30, 6000);
    assert.equal(g.lenders(15000).flatMap(x => x.amts).filter(x => x.best).length, 1); assert.equal(g.lenders(15000).flatMap(x => x.amts).find(x => x.best).a, 20000); assert(!g.lenders(90000).flatMap(x => x.amts).some(x => x.best || x.enough));
    const c = g.S.cash; assert(g.borrowFrom('family', 12000)); assert.equal(g.S.cash, c + 12000); assert(g.lenders(1).find(x => x.k === 'family').no); assert(!g.borrowFrom('family', 12000)); g.S.loans = []; g.S.famLate = true; assert(g.lenders(1).find(x => x.k === 'family').no);
    for (const x of g.lenders(1)) for (const q of x.amts) { const h = mk(1); h.S.famLate = false; assert(h.borrowFrom(x.k, q.a), x.k); }
  },
  'payday can only be moved when you are short, up to 7 days, and once'() {
    const g = mk(2), S = g.S; owe(g, 9000); assert(!g.mayPutOff() && !g.putOff(3)); owe(g, 100); assert(!g.putOff(0) && !g.putOff(8)); assert.equal(g.payDates().length, 7); const d = S.day; assert(g.putOff(7)); assert.equal(S.payLate.day, d + 7); assert.equal(g.nextPay(), d + 7); assert(!S.events.length);
    assert(g.salaryDay(d + 7)); S.events = [{ type: 'payday' }]; assert(!g.mayPutOff()); S.events = [{ type: 'payday', late: 1 }]; delete S.payLate; assert(!g.mayPutOff(), 'the promised day cannot be moved again');
  },
  'a later date costs a little more trust, and always less than silence'() {
    const loss = f => { const g = mk(3), p = owe(g, 100); g.rnd = () => .99; f(g); return p.loyal; }, a = loss(g => g.putOff(1)), b = loss(g => g.putOff(7)), c = loss(g => g.payStaff(0)), d = loss(g => g.payStaff(0, null, 1)), e = loss(g => { g.S.payRow = 2; g.putOff(7); });
    assert(0 > a && a > b && b > c && c > d, [a, b, c, d].join()); assert(e < b, 'every time in a row costs more');
  },
  'the promised day comes, is paid, and the 28th stays'() {
    const g = mk(4), S = g.S, seen = []; let moved = 0; const f = e => { if (e.type === 'payday') { seen.push([S.day, !!e.late]); if (!e.late && !moved) { S.cash = 0; assert(g.mayPutOff()); assert(g.putOff(5)); moved = S.day; S.cash = 9e4; } else { S.cash = 9e4; g.payStaff(1); } } };
    run(g, 32, f); assert.deepEqual(seen, [[14, false], [19, true], [28, false]]); assert(!S.payLate); assert.equal(S.payDays, 2); const p = Object.values(S.staff)[0]; if (p) assert(!p.late);
  },
  'paying early ends the promise'() { const g = mk(5), S = g.S; const p = owe(g, 100); g.putOff(4); S.cash = 9000; g.payStaff(1); assert(!S.payLate); assert.equal(p.due, 0); assert(D.isPayday(g.nextPay())); },
  'the guess for each day grows, and a moved date is not on the old day'() { const g = mk(6), S = g.S; run(g, 15, e => { if (e.type === 'payday') { S.cash = 10; const L = g.payDates(); for (let i = 1; i < 7; i++) assert(L[i].need >= L[i - 1].need); assert(L.filter(x => x.first).length < 2); assert(g.putOff(2)); } }); assert.equal(g.nextPay(), 16); assert(!g.salaryDay(14) && g.salaryDay(16) && g.salaryDay(28)); assert.equal(g.dues().find(x => x.k === 'pay').day, 16); },
  'moving payday says nothing about who steals'() { const g = mk(7), p = owe(g, 100), was = [p.honest, p.took, p.grab]; g.putOff(7); assert.deepEqual([p.honest, p.took, p.grab], was); },
  'old saves without these fields work'() { const g = mk(8), S = JSON.parse(JSON.stringify(g.S)); delete S.payLate; delete S.payRow; const h = new Sim(S, 8); owe(h, 100); assert(h.putOff(1)); assert.equal(new Sim(JSON.parse(JSON.stringify(h.S)), 8).nextPay(), h.S.payLate.day); },
};
let bad = 0; for (const k in T) try { T[k](); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + '\n' + e.stack.split('\n').slice(0, 4).join('\n')); } process.exit(bad ? 1 : 0);
