// Checks sending somebody to look for missing money: node test/check.js
const Sim = require('../src/sim.js'), assert = require('assert');
const make = (seed, roles, thief) => { // two shops with a crew, and people in the office
  const g = new Sim(null, seed); g.begin('stand'); g.beginSmall(); g.skipGuide(); while (g.learning()) g.nextStep(); const S = g.S; S.cash = 2e6; S.day = 40; S.shops.push(Sim.shop('bakery', 40, {})); g.openShop(S.shops[1]);
  for (const r of roles || []) S.office[r] = Object.assign(g.applicant(), { role: r, wage: 600, skill: .6, days: 9, gain: 0 }); for (const s of S.shops) for (let i = 0; i < 2; i++) { const p = Object.assign(g.applicant(), { honest: true, trained: .95, days: 30, took: 0, slip: 0, tips: 0 }); S.staff[p.id] = p; s.staff.push(p.id); }
  const s = S.shops[1]; s.rec = 2; s.recDay = 0; const t = S.staff[s.staff[0]]; if (thief) Object.assign(t, { honest: false, took: 4000, trick: 'till' }); S.events = []; return { g, S, s, t };
};
const days = (g, s, short, who) => { s.hist = []; for (let d = 27; d < 40; d++) s.hist.push({ day: d, open: true, rev: 5000, short: d % 3 ? 0 : short, who, price: s.price, profit: 100 }); };
const wait = (g, to) => { while (g.S.day < to) { g.S.day++; g.sendMorning(); g.checksMorning(); } };
const T = {
  'a shop is odd when the pages say so, and never because somebody is a thief'() {
    const { g, s } = make(3, [], true); days(g, s, 0, []); assert.equal(g.suspect(s).lv, 0, 'nothing to see yet'); days(g, s, 600, []); assert.equal(g.suspect(s).lv, 2); assert.match(g.suspect(s).t, /The cash is short, on \d+ of 13 days/); s.rec = 0; assert.equal(g.suspect(s).lv, 1); const a = g.shop('stand'); g.S.staff[a.staff[0]].tips = 1; assert.equal(g.suspect(a).lv, 2, 'a letter');
  },
  'only somebody who can read numbers goes, and the auditor first'() {
    const { g, s } = make(4, ['liaison', 'marketing', 'bookkeeper', 'accountant', 'auditor']), t = g.checkTask('check:bakery'); assert.deepEqual(g.runners(t).map(r => r.role).sort(), ['accountant', 'auditor', 'bookkeeper']); assert(!g.give('check:bakery', 'liaison')); assert(!g.give('check:bakery', 'marketing')); g.give('land', 'liaison'); assert(!g.carriers(t).some(r => r.role === 'liaison'));
    assert(!g.tasks().some(x => x.id === 'check:bakery'), 'not on the list while nothing is odd'); days(g, s, 600, []); assert(g.tasks().some(x => x.id === 'check:bakery')); const d = g.S.day; assert.equal(g.give('check:bakery', 'auditor'), d + 3); assert.equal(g.checkOn(s).day, d + 3); assert(!g.checkTask('check:bakery'), 'once is enough'); assert(!g.give('check:bakery', 'accountant')); assert(!g.checkOut('bakery'));
  },
  'a thief is found most of the time, an honest person never, and then the talk is ready'() {
    const n = {}; for (const r of ['auditor', 'accountant', 'bookkeeper']) { n[r] = 0; for (let i = 1; i < 121; i++) { const { g, S, s, t } = make(i, [r], true); wait(g, g.give('check:bakery', r)); const e = S.events.find(x => x.type === 'check'); assert(e); assert(!g.outOf(r)); if (e.k === 'thief') { n[r]++; assert.equal(e.who, t.id); assert(t.caught); assert.equal(g.proofOf(s, t), 1); } for (const p of Object.values(S.staff)) if (p.honest) assert(!p.caught); assert.match(g.checkNo(s), /few days ago/); } } assert(n.auditor > 105 && n.auditor >= n.accountant && n.accountant > n.bookkeeper - 6 && n.bookkeeper > 75, JSON.stringify(n));
    for (let i = 1; i < 40; i++) { const { g, S } = make(i, ['accountant']); wait(g, g.give('check:bakery', 'accountant')); const e = S.events.find(x => x.type === 'check'); assert(['none', 'slip', 'fell'].includes(e.k)); }
  },
  'a store manager who hides it in the bills: two proofs'() {
    let n = 0; for (let i = 1; i < 30; i++) { const { g, S, t } = make(i, ['auditor']); t.head = 'bakery'; t.skim = .6; wait(g, g.give('check:bakery', 'auditor')); const e = S.events.find(x => x.type === 'check'); if (e.k === 'boss') { n++; assert.equal(t.proof, 2); assert(S.events.some(x => x.type === 'graft' && x.id === t.id)); } } assert(n > 20, n);
  },
  'from outside: costs money, needs nobody in the office, and survives saving'() {
    const { g, S, s } = make(6, [], true), c = g.ckCost(s), m = S.cash, day = g.checkOut('bakery'); assert.equal(day, S.day + 4); assert.equal(S.cash, m - c); assert(!g.checkOut('bakery')); const h = new Sim(JSON.parse(JSON.stringify(S))); wait(h, day); assert.equal(h.S.events.filter(e => e.type === 'check').length, 1); assert.equal(h.S.checks.length, 0); S.cash = 10; s.ck = null; S.checks = []; assert(!g.checkOut('bakery')); assert.equal(S.cash, 10);
    const q = make(7, ['auditor']); const b = q.g.give('check:bakery', 'auditor'); q.S.shops.pop(); wait(q.g, b); assert(!q.g.outOf('auditor')); assert(!q.S.events.some(e => e.type === 'check'));
  },
  'an honest reason is told, and nobody is blamed'() { const { g, S, s, t } = make(8, ['auditor']); t.slip = 900; days(g, s, 600, [t.name]); wait(g, g.give('check:bakery', 'auditor')); const e = S.events.find(x => x.type === 'check'); assert.equal(e.k, 'slip'); assert(!t.caught); assert.equal(g.suspect(s).lv, 0); },
  'only you work there: nothing to check'() { const { g, s } = make(9, ['auditor']); s.staff = []; assert.match(g.checkNo(s), /Only you/); assert.equal(g.suspect(s).t, ''); },
};
for (const k in T) { T[k](); console.log('ok  ', k); }
