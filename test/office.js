// Checks H.R., background checks, the bookkeeper and what the office reports: node test/office.js
const assert = require('assert'), Sim = require('../src/sim.js'), D = require('../src/data.js');
const game = seed => { const g = new Sim(null, seed), S = g.S; g.begin('stand'); g.beginSmall(); g.skipGuide(); S.cash = 1e6; S.shops[0].rec = 2; return g; };
const role = (g, k, more) => { const S = g.S; g.candidates(); g.hireOffice(k); Object.assign(S.office[k], { skill: .8, honest: true }, more); return S.office[k]; };
const run = (g, n) => { const S = g.S, to = S.day + n; for (let i = 0; i < 6e5 && (S.day < to || !S.evening); i++) { if (S.events.length) { S.events.shift(); continue; } if (S.evening) { S.health = 90; S.cash = Math.max(S.cash, 1e5); S.habit = { k: 'shop', id: 'stand' }; g.goOn(); } g.tick(.05); } };
const T = {
  'no H.R., no background checks'() { const g = game(3); assert(!g.checkPast(g.S.pool[0].id)); assert.equal(g.S.pool[0].bg, undefined); },
  'a check costs money, takes two days, and the person waits'() {
    const g = game(4), S = g.S; role(g, 'hr'); g.setHr({ mode: 'ask', check: true }); const p = S.pool[0], c = S.cash; assert(g.checkPast(p.id)); assert.equal(S.cash, c - g.checkCost()); assert(!g.checkPast(p.id), 'only once'); g.refreshPool(); assert(S.pool.includes(p)); const d = S.day; S.shops[0].cap = 0; S.noHire = 999;
    S.day = d + 1; g.hrMorning(); assert(!p.bg); S.day = d + 2; g.hrMorning(); assert(p.bg && p.bg.t); assert(S.events.some(e => e.type === 'note' && e.t.includes(p.name)));
  },
  'checks find most thieves, not all, and rarely blame the honest'() {
    const g = game(5); role(g, 'hr'); let a = 0, b = 0; for (let i = 0; i < 2000; i++) { if (g.pastOf({ honest: false, note: 'x' }).bad) a++; if (g.pastOf({ honest: true, note: 'x' }).bad) b++; } assert(a > 1100 && a < 1600, 'thieves ' + a); assert(b > 40 && b < 180, 'honest ' + b);
  },
  'you decide: H.R. brings somebody, and nobody is hired without you'() {
    const g = game(6), S = g.S, s = S.shops[0]; role(g, 'hr'); g.setHr({ mode: 'ask', check: true }); for (let i = 0; i < 12 && !g.hrReady().length; i++) run(g, 1); assert(g.hrReady().length, 'somebody found'); assert.equal(s.staff.length, 0); const q = g.hrReady()[0], p = S.pool.find(x => x.id === q.p); assert(p.bg && !p.bg.bad);
    assert(g.hrYes(q.n)); assert.equal(s.staff[0], p.id); assert(S.hrq.every(x => x.p !== p.id)); assert(g.offLogOf('hr').some(x => x.t.includes(p.name))); assert(!g.hrYes(q.n));
  },
  'a no is a no, and another person comes'() { const g = game(7), S = g.S; role(g, 'hr'); g.setHr({ mode: 'ask', check: false }); g.hrMorning(); const q = g.hrReady()[0]; assert(q, 'without a check it is quick'); assert(g.hrNo(q.n)); assert(!S.pool.some(p => p.id === q.p)); g.hrMorning(); assert(g.hrReady()[0] && g.hrReady()[0].p !== q.p); },
  'H.R. decides: places are filled, and people with a bad past are turned away'() {
    const g = game(8), S = g.S, s = S.shops[0]; role(g, 'hr'); g.setHr({ mode: 'self', check: true }); S.pool.forEach(p => { p.honest = false; }); run(g, 16); assert(s.staff.length >= 1, 'filled'); assert(s.staff.every(i => !S.staff[i].bg || !S.staff[i].bg.bad));
  },
  'the office can be checked before it is hired'() { const g = game(9), S = g.S; role(g, 'hr'); g.candidates(); const c = S.cands.buyer; assert(g.checkPast('c:buyer')); g.refreshPool(); assert.equal(S.cands.buyer, c, 'still waiting'); S.day += 2; g.hrMorning(); assert(c.bg); g.hireOffice('buyer'); assert(S.office.buyer.bg); assert(!g.checkPast('o:buyer')); },
  'with H.R., a store manager on a managed island still fills places'() { const g = game(17), S = g.S, s = S.shops[0]; role(g, 'hr'); g.setHr({ mode: 'ask', check: true }); g.hire(S.pool[0].id, 'stand'); const p = S.staff[s.staff[0]]; p.head = 'stand'; g.mayHire = () => true; const m = g.managerOf; g.managerOf = () => ({ name: 'M' }); g.needed = () => 2; g.staffing(); assert.equal(s.staff.length, Math.min(2, D.TYPES[s.type].slots)); g.managerOf = m; },
  'without H.R. a running check ends'() { const g = game(9), S = g.S; role(g, 'hr'); const p = S.pool[0]; g.checkPast(p.id); g.fireOffice('hr'); g.hrMorning(); assert(!p.bgAt); assert.deepEqual(S.hrq, []); },
  'the bookkeeper finds a thief at the till, never an honest person'() {
    const g = game(10), S = g.S, s = S.shops[0]; role(g, 'bookkeeper'); g.hire(S.pool[0].id, 'stand'); const p = S.staff[s.staff[0]]; s.hist = [1, 2, 3].map(i => ({ day: i, short: 200, open: true, who: [p.name], profit: 1 })); p.took = 600;
    p.honest = true; for (let i = 0; i < 200; i++) g.officeMorning(); assert(!p.caught); p.honest = false; let n = 0; while (!p.caught && n++ < 200) g.officeMorning(); assert(p.caught && n > 0); assert(S.events.some(e => /short on 3 days/.test(e.x || '')));
  },
  'customer care: half of the money back, and a bad name recovers slowly'() { const g = game(11), S = g.S, s = S.shops[0]; role(g, 'care'); s.rep = 40; for (let i = 0; i < 30; i++) g.officeMorning(); assert(s.rep > 50 && s.rep < 60, s.rep); s.rep = 90; g.officeMorning(); assert.equal(s.rep, 90); },
  'accountant and auditor say what they did, and the auditor gives no secrets away'() { const g = game(12), S = g.S; role(g, 'accountant'); role(g, 'auditor'); const b = role(g, 'buyer', { honest: false, skim: .5 }); run(g, 15); assert(/Worth about ₱/.test(g.offLogOf('accountant')[0].t)); const a = g.offLogOf('auditor')[0].t; assert(b.proof > 0 ? true : /Nothing stands out/.test(a), a); },
  'a talk: two questions a week, and a thief says no'() {
    const g = game(13), S = g.S; g.hire(S.pool[0].id, 'stand'); const p = S.staff[S.shops[0].staff[0]]; p.honest = false; p.took = 500; const a = g.chat(p.id, 'till'); assert(a && g.chat(p.id, 'till') === a); assert(g.chat(p.id, 'stay')); assert.equal(g.chat(p.id, 'work'), '', 'only two'); S.day += 7; assert(g.chat(p.id, 'work')); assert.equal(g.chat(p.id, 'mates'), '', 'nobody else there'); assert(!/took|stole/.test(a));
  },
  'asking an honest person about the money hurts a little, and never changes who steals'() { const g = game(14), S = g.S; g.hire(S.pool[0].id, 'stand'); const p = S.staff[S.shops[0].staff[0]]; p.honest = true; p.short = 0; const l = p.loyal || 0; g.chat(p.id, 'till'); assert(p.loyal < l); assert.equal(p.honest, true); },
  'search finds every business by name and by kind'() { const g = game(15); assert.equal(g.findBiz('').length, Object.keys(D.DEALS).length); for (const id in D.DEALS) assert(g.findBiz(D.TYPES[id].name).includes(id), id); assert(g.findBiz('tech').length >= 3); assert.deepEqual(g.findBiz('zzz'), []); for (const id in D.FIND) assert(D.DEALS[id], id); },
  'asking around names a business you can pay for, and they do call'() { const g = game(16), S = g.S; S.cash = 60000; const id = g.askTown(); assert(id && D.DEALS[id].cost - (D.DEALS[id].fund || 0) <= 60000); run(g, 2); assert.equal(S.deals[id].state, 'open'); },
  'three people want every office job, and each can be asked, checked and hired'() {
    const g = game(9), S = g.S; role(g, 'hr'); g.candidates(); const L = g.candsOf('buyer'), [a, old, young] = L; assert.equal(L.length, 3); assert.equal(new Set(L.map(p => p.name)).size, 3); assert(old.skill > young.skill && old.wage > young.wage); assert(g.candWorth('buyer', old)[0] >= g.candWorth('buyer', young)[1]);
    for (const p of L) assert((([x, y]) => p.skill >= x - 1e-9 && p.skill <= y + 1e-9)({ old: [.68, .95], new: [.25, .55] }[p.lvl] || [.25, .95]), 'what you see is true');
    const key = 'c:buyer.' + old.id; assert(g.interview(key, 'till')); assert.equal(g.talksLeft(old), 1); assert.equal(g.talksLeft(a), 2); assert(g.checkPast(key)); g.candidates(); assert(g.candsOf('buyer').includes(old), 'waits for the check'); assert(!g.candsOf('buyer').includes(young));
    S.day += 2; g.hrMorning(); assert(old.bg); for (const s of S.shops) s.rec = 2; assert(g.hireOffice('buyer', old.id)); assert.equal(S.office.buyer, old); assert.deepEqual(g.candsOf('buyer'), []); const h = new Sim(JSON.parse(JSON.stringify(S))); assert.equal(h.candsOf('marketing').length, 3);
  },
  'the others who want a job do not change anything else in town'() { const f = x => { const g = new Sim(null, 7); if (x) g.moreCands = () => {}; g.begin('barber'); g.refreshPool(); return JSON.stringify([g.S.pool.map(p => [p.id, p.skill, p.wage]), g.rnd()]); }; assert.equal(f(0), f(1)); },
  'every job has one line that explains it'() { for (const k in D.OFFICE) assert(D.OFFICE[k].short && D.OFFICE[k].does && D.OFFICE[k].sign, k); },
};
let bad = 0; for (const k in T) try { T[k](); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + '\n     ' + e.stack.split('\n').slice(0, 4).join('\n')); } process.exit(bad ? 1 : 0);
