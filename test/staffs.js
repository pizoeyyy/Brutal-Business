// Checks the bigger office, teams and the weekly numbers of marketing: node test/staffs.js
const Sim = require('../src/sim.js'), D = require('../src/more.js'), assert = require('assert');
const make = (seed, roles) => { // four shops with a crew, and the first person of each job
  const g = new Sim(null, seed); g.begin('stand'); g.beginSmall(); g.skipGuide(); while (g.learning()) g.nextStep(); const S = g.S; S.cash = 2e7; S.day = 40; for (const id of ['bakery', 'laundry', 'print']) { S.shops.push(Sim.shop(id, 40, {})); g.openShop(g.shop(id)); }
  for (const r of roles) S.office[r] = Object.assign(g.applicant(), { role: r, wage: 600, skill: .5, days: 9, gain: 0, honest: true }); for (const s of S.shops) for (let i = 0; i < 2; i++) { const p = Object.assign(g.applicant(), { honest: true, trained: .95, days: 30 }); S.staff[p.id] = p; s.staff.push(p.id); }
  S.ledger = Array.from({ length: 8 }, (_, i) => ({ day: 32 + i, sales: 60000, supplies: -24000, mistakes: -900, refund: -500 })); S.events = []; g.joinMorning(); return { g, S };
};
const join = (g, r, i = 0) => g.joinTeam(r, g.joinCands(r)[i].id), close = (a, b) => assert(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const T = {
  'without rooms there are no teams, and every job still has its first desk'() {
    const { g, S } = make(3, Object.keys(D.OFFICE)); assert.equal(g.rooms().free, 0); assert.equal(g.joinNo('marketing'), 'No free desk'); assert.deepEqual(g.joinCands('marketing'), []); S.cash = 1000; assert(!g.biggerRoom()); S.cash = 2e7; assert(g.biggerRoom()); assert.equal(S.cash, 2e7 - Sim.ROOMS[1].cost); assert.equal(g.rooms().free, Sim.ROOMS[1].more); const C = g.joinCands('marketing'); assert.equal(C.length, 2); assert.notEqual(C[0].name, C[1].name);
    for (let i = 1; i < Sim.ROOMS.length; i++) assert(Sim.ROOMS[i].more > Sim.ROOMS[i - 1].more && Sim.ROOMS[i].rent > Sim.ROOMS[i - 1].rent); assert(Sim.ROOMS[3].more >= Object.keys(D.OFFICE).length * (Sim.TEAM - 1), 'the biggest one fits everybody'); assert.deepEqual(Object.values(Sim.DEPTS).flatMap(x => x.jobs).sort(), Object.keys(D.OFFICE).sort(), 'every job is in one department');
  },
  'each new one adds less than the one before, and a team is full at four'() {
    const { g, S } = make(5, ['marketing']); g.biggerRoom(); g.biggerRoom(); let was = g.power('marketing'), step = was; for (let i = 0; i < 3; i++) { const p = join(g, 'marketing'); p.skill = .5; const now = g.power('marketing'); assert(now > was && now - was < step); step = now - was; was = now; } assert.equal(g.joinNo('marketing'), 'This team is full'); assert.equal(g.teamOf('marketing').length, 4); assert.equal(g.dept('mkt').full, 'Marketing department');
    const s = S.shops[0], all = S.team; S.team = {}; const one = g.demand(s, 41, false); S.team = all; assert(g.demand(s, 41, false) > one, 'more people come'); let sum = 0; for (const x of g.crew()) sum += g.partOf(x.key); close(sum, g.power('marketing'));
  },
  'everybody in a team is paid, and the rent of the rooms too'() {
    const { g, S } = make(6, ['buyer']); g.biggerRoom(); const a = g.payees().length, n = g.payGuess(60); const p = join(g, 'buyer'); assert.equal(g.payees().length, a + 1); assert(g.payGuess(60) > n); const c = S.cash; g.officeNight(); assert.equal(p.due, p.wage); assert.equal(p.days, 1); assert(p.gain > 0); assert.equal(c - S.cash, Sim.ROOMS[1].rent); assert(g.rooms().back === null, 'no way back while somebody sits there'); g.dismissOffice(g.deskKey(p)); assert(g.rooms().back); assert(g.smallerRoom()); assert.equal(g.rooms().rent, 0);
  },
  'when the first one leaves, the best of the team takes over'() {
    const { g, S } = make(7, ['accountant']); g.biggerRoom(); const p = join(g, 'accountant', 0), q = join(g, 'accountant', 1), old = S.office.accountant; assert(p.skill > q.skill); assert(g.dismissOffice('accountant')); assert.equal(S.office.accountant, p); assert(!p.mate); assert.deepEqual(g.teamOf('accountant'), [p, q]); assert(!g.crew().some(x => x.p === old)); assert.equal(g.deskKey(q), 'accountant.' + q.id); g.leaveDesk(g.deskKey(q)); g.leaveDesk('accountant'); assert(!S.office.accountant); assert.deepEqual(g.crew(), []);
  },
  'two liaisons do two errands at the same time, and the desk of a team does not wait'() {
    const { g, S } = make(8, ['liaison', 'accountant']); g.biggerRoom(); join(g, 'liaison'); const X = g.tasks(), a = X[0], b = X[1]; assert(a && b); const r = g.carriers(a)[0]; assert.equal(r.job, 'liaison'); assert(g.give(a.id, r.role)); const q = g.carriers(b)[0]; assert.equal(q.job, 'liaison'); assert(!q.add, 'another one is free'); assert.notEqual(q.p, r.p); assert(g.give(b.id, q.role)); assert(g.sentFor(a.id) && g.sentFor(b.id)); const C = g.carriers(g.tasks()[0] || g.checkTask('check:bakery')); assert(!C.some(x => x.job === 'liaison' && !x.add));
    join(g, 'accountant'); S.office.accountant.out = { id: 'x', back: 99 }; assert(g.power('accountant') > .5, 'somebody else is at the desk'); while (g.crew().some(x => x.p.out && x.p.out.id !== 'x') && S.day < 60) { S.day++; g.sendMorning(); } assert(S.day < 60); assert(g.offLogOf('liaison').length);
  },
  'what the pages promise is true'() {
    const { g, S } = make(9, ['accountant', 'hr', 'lawyer', 'bookkeeper']); g.biggerRoom(); g.biggerRoom(); S.qSales = 1e6; S.qProfit = 1e6; S.office.accountant.skill = 1; const t = g.taxDue(), w = g.hrWait(); join(g, 'accountant'); assert(g.taxDue() < t, 'less tax'); join(g, 'hr'); assert(g.hrWait() < w, 'a past in one day'); const p = Object.values(S.staff)[2]; p.loyal = -.5; S.day = 45; assert.equal(g.cheerUp(), p); assert(p.loyal > -.5); S.day = 46; assert.equal(g.cheerUp(), null);
  },
  'the week of every business adds up, and the reason is the biggest one'() {
    const { g, S } = make(10, ['marketing']), s = S.shops[1], day = (d, want, lost, why) => ({ day: d, open: true, want, lost, why, rev: 1, price: 1 }); S.day = 40; S.evening = true; s.hist = []; for (let d = 27; d <= 33; d++) s.hist.push(day(d, 100, 0, {})); for (let d = 34; d <= 40; d++) s.hist.push(day(d, 110, 30, { soldout: 20, long: 10 })); let x = g.weekOf2(s);
    assert.equal(x.days.length, 14); assert.equal(x.was, 700); assert.equal(x.got, 560); assert.equal(x.lost, 210); close(x.up, -.2); assert.match(x.say, /Sold out/); assert.deepEqual(x.go, ['Make more', 'amount:' + s.id]); s.hist = s.hist.slice(-3); x = g.weekOf2(s); assert.equal(x.up, null, 'nothing to compare with yet'); assert.equal(x.got, 240); s.hist = []; assert.equal(g.weekOf2(s).say, 'It was closed all week');
  },
  'an old save without teams works, a new one comes back whole, and closing the office closes all of it'() {
    const { g, S } = make(11, ['marketing', 'care']); delete S.team; delete S.teamC; delete S.floor; assert.equal(g.rooms().name, 'One room'); assert.equal(g.crew().length, 2); g.biggerRoom(); const p = join(g, 'care'), h = new Sim(JSON.parse(JSON.stringify(S))); assert.equal(h.teamOf('care')[1].name, p.name); assert.equal(h.rooms().used, 1); assert.equal(h.who2('o:care.' + p.id).name, p.name); assert.equal(h.jobName(h.who2('o:care.' + p.id)), D.OFFICE.care.name); h.shutOffice(); assert.deepEqual(h.crew(), []); assert.equal(h.rooms().at, 0);
  },
  'a month with a big office runs by itself'() {
    const { g, S } = make(12, Object.keys(D.OFFICE)); g.biggerRoom(); g.biggerRoom(); g.biggerRoom(); for (const r of Object.keys(D.OFFICE)) for (let i = 0; i < 3; i++) join(g, r); assert.equal(g.crew().length, 44); assert.equal(g.rooms().free, 0); const to = S.day + 30; for (let i = 0; i < 3e5 && S.day < to; i++) { S.events = []; if (S.evening) { S.cash = Math.max(S.cash, 1e7); S.health = 90; g.goOn(); } g.tick(.1); } assert(S.day >= to); assert(g.crew().every(x => x.p.days >= 20 || x.p.hired > 41 || !x.p.mate), 'paid and counted');
  },
};
let bad = 0; for (const k in T) { try { T[k](); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + '\n' + e.stack.split('\n').slice(0, 4).join('\n')); } } process.exit(bad ? 1 : 0);
