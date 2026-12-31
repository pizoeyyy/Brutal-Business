// Moving people between shops: node test/moves.js
const assert = require('assert'), Sim = require('../src/sim.js'), D = require('../src/data.js');
const mk = (seed, n = 3) => { const g = new Sim(null, seed), S = g.S; g.begin('fishball'); g.beginSmall(); while (g.learning()) g.nextStep(); g.openAll(); S.day = 40; for (let i = 1; i < n; i++) { const k = g.freeSpots()[0], s = Sim.shop(k, 1, {}, 'fishball'); S.shops.push(s); g.openShop(s); } for (const s of S.shops) s.staff = []; return [g, S.shops, S]; };
const man = (g, s, x) => { const p = Object.assign(g.applicant(), { trained: .95, skill: .7, honest: true, days: 60, wd: 1 }, x); g.S.staff[p.id] = p; s.staff.push(p.id); return p; };
const T = {
  'one person goes, and is only in one place'() { const [g, [a, b]] = mk(1), p = man(g, a); assert(g.moveCrew(p.id, b.id)); assert.deepEqual([a.staff, b.staff], [[], [p.id]]); assert.equal(g.where(p.id), b); assert(!g.moveCrew(p.id, b.id), 'already there'); assert(!g.moveCrew(p.id, 'nowhere')); assert(!g.moveCrew(99999, a.id)); },
  'a full shop takes nobody, but two can change places'() { const [g, [a, b]] = mk(2), p = man(g, a); while (b.staff.length < g.slotsOf(b)) man(g, b); const q = g.S.staff[b.staff[0]], n = b.staff.length; assert(!g.moveCrew(p.id, b.id)); assert.equal(g.where(p.id), a, 'nothing happened'); assert(!g.moveCrew(p.id, b.id, p.id)); assert(g.moveCrew(p.id, b.id, q.id)); assert.equal(g.where(p.id), b); assert.equal(g.where(q.id), a); assert.equal(b.staff.length, n); assert.equal(new Set(g.S.shops.flatMap(s => s.staff)).size, n + 1); },
  'a store manager stays one, unless there is one already'() {
    const [g, [a, b, c]] = mk(3), p = man(g, a), q = man(g, c); p.head = a.id; q.head = c.id; assert.equal(g.moveTells(p.id, b.id).find(x => /manager/.test(x[0]))[1], ''); assert(g.moveCrew(p.id, b.id)); assert.equal(g.headOf(b.id), p); assert(!g.headOf(a.id));
    assert.equal(g.moveTells(p.id, c.id).find(x => /manager/.test(x[0]))[1], 'bad', 'you are told before'); assert(g.moveCrew(p.id, c.id)); assert.equal(g.headOf(c.id), q); assert(!p.head); assert.equal(g.seniorOf(c.id), p, 'but is the senior there');
    const r = man(g, a); r.head = a.id; assert(g.moveCrew(r.id, c.id, q.id)); assert.equal(g.headOf(c.id), r); assert.equal(g.headOf(a.id), q, 'two store managers change places');
  },
  'it tells you what you leave behind'() { const [g, [a, b]] = mk(4), p = man(g, a); assert.match(g.moveTells(p.id, b.id)[0][0], /left with nobody/); const q = man(g, a, { trained: .2 }); g.needed = s => s === a ? 1 : 1; const L = g.moveTells(p.id, b.id); assert(L.some(x => /nobody who stays can be alone/.test(x[0]))); assert(L.some(x => x[1] === 'good' && /needs somebody/.test(x[0]))); assert(!g.moveTells(q.id, b.id).some(x => x[1] === 'bad')); },
  'ideas help one shop and hurt no other'() {
    const [g, [a, b, c]] = mk(5); assert.deepEqual(g.moveIdeas(), []); const p = man(g, a), q = man(g, a), h = man(g, c); g.slotsOf = () => 4; g.needed = s => 1; const L = g.moveIdeas(); assert.equal(L.length, 1); assert.equal(L[0].from, a); assert.equal(L[0].to, b); assert([p, q].includes(L[0].p));
    p.head = a.id; assert.equal(g.moveIdeas()[0].p, q, 'not the store manager'); q.quit = true; assert.deepEqual(g.moveIdeas(), []); delete q.quit; p.trained = .1; assert.deepEqual(g.moveIdeas(), [], 'somebody who can be alone stays'); p.trained = .95; assert(g.moveCrew(L[0].p === p ? q.id : L[0].p.id, b.id)); assert.deepEqual(g.moveIdeas(), []); assert(h);
  },
};
let bad = 0; for (const [n, f] of Object.entries(T)) try { f(); console.log('ok  ', n); } catch (e) { bad++; console.log('FAIL', n, '\n', e.stack.split('\n').slice(0, 4).join('\n')); } process.exit(bad ? 1 : 0);
