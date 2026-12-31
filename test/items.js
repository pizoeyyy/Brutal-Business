// Checks that things wear out, that you buy them again, and who asks whom: node test/items.js
const Sim = require('../src/sim.js'), D = require('../src/data.js'), assert = require('assert');
const make = (seed, days) => { const g = new Sim(null, seed || 4); g.begin('stand'); g.beginSmall(); g.skipGuide(); g.S.cash = 1e5; g.S.stop = 'day'; Object.assign(g.S.shops[0].gear, { keep: 1, fast: 1, nice: 1 }); if (days) run(g, days); return g; };
const run = (g, n, each) => { const S = g.S, to = S.day + n; let i = 0; while (S.day < to || !S.evening) { if (++i > 3e5) throw new Error('stuck'); if (S.events.length) { S.events.shift(); continue; } if (S.evening) { if (each) each(); g.S.plan = {}; S.habit = { k: 'shop', id: 'stand' }; S.health = 90; g.goOn(); } g.tick(.05); } };
const T = {
  'things wear down with use, a warning comes once, and in the end they break'() {
    const g = make(3), s = g.S.shops[0], seen = {}; let last = 100;
    run(g, 95, () => { const c = g.itemAt(s, 'fast'); assert(c <= last + 1e-9); last = c; seen[g.itemState(s, 'fast')] = 1; }); assert.deepEqual(Object.keys(seen), ['good', 'used', 'worn', 'broken']); assert(g.S.toldItem > 5);
  },
  'worn helps half, broken does nothing'() {
    const g = make(4), s = g.S.shops[0], svc = () => g.svc(s), full = svc(); s.use = { fast: 20 }; const half = svc(); s.use = { fast: 0 }; const none = svc(); delete s.gear.fast; assert.equal(svc(), none); assert(full < half && half < none); assert(Math.abs((full + none) / 2 - half) < .01);
  },
  'buying again costs less than new, and nothing is lost by waiting'() {
    const g = make(4), s = g.S.shops[0]; s.use = { keep: 0 }; const c = g.againCost(s, 'keep'), n = D.gearCost('stand', 'keep'); assert(c < n * .6 && c > n * .3); s.use.keep = 50; assert(g.againCost(s, 'keep') < c * .6); s.use.keep = 95; assert(!g.again('stand', 'keep'), 'not when it is new'); s.use.keep = 10; const was = g.S.cash, k = g.againCost(s, 'keep'); assert(g.again('stand', 'keep')); assert.equal(g.S.cash, was - k); assert.equal(g.itemAt(s, 'keep'), 100); s.use.keep = 0; g.S.cash = 10; assert(!g.again('stand', 'keep'));
  },
  'a truck is bought: paid now, here in three days, and the shop never closes'() {
    const g = make(4, 3), S = g.S, s = S.shops[0]; const type = 'resell'; g.become(s, type, true); s.root = 'sarisari'; S.events = []; S.cash = 9e5; const c = S.cash, cost = D.gearCost(type, 'big');
    assert(!D.built(type, 'big')); assert(g.upgrade('stand', 'big', false)); assert.equal(S.cash, c - cost); assert(!s.work); assert.equal(g.onWay(s, 'big').day, S.day + 3); assert(!g.upgrade('stand', 'big', false), 'not twice'); assert.equal(g.workLoss(s, 'big', false), 0); const day = S.day; assert(g.upgrade('stand', 'fast', false), 'more than one thing can be on its way');
    run(g, 2); assert(!s.gear.big); assert(s.gear.fast); run(g, 1); assert.equal(s.gear.big, day + 3); assert(!s.way); assert(s.hist.filter(h => h.day > day).every(h => h.off !== 'works')); assert.equal(s.ups.find(u => u.k === 'big').cost, cost);
  },
  'an old save with a truck in the hands of builders gets it delivered instead'() {
    const g = make(4, 3), S = g.S, s = S.shops[0]; delete s.gear.fast; s.work = { kind: 'fast', days: 4, shut: true, from: S.day + 1 }; const h = new Sim(JSON.parse(JSON.stringify(S))), q = h.S.shops[0]; assert(!q.work); assert.equal(q.way[0].day, S.day + 1); run(h, 2); assert(q.gear.fast);
    const k = make(4, 3), r = k.S.shops[0]; k.S.cash = 9e4; assert(k.upgrade('stand', 'more')); assert(r.way); const c = k.S.cash; k.become(r, k.nextOn(r)[0], true); assert(!r.way); assert(k.S.cash > c, 'you get the money back when the business changes first');
  },
  'every piece of equipment is either brought or built'() { let n = 0; for (const t in D.GEAR) for (const [k, name] of D.GEAR[t]) { const b = D.built(t, k); assert.equal(D.workDays(t, k, false) > 0, b, name); if (/truck|van$|scooter|cart$|boat/i.test(name)) assert(!b, name); n += b; } assert(n > 30); assert.equal(D.many('box'), 'boxes'); assert.equal(D.many('batch'), 'batches'); assert.equal(D.many('cup'), 'cups'); },
  'regular maintenance makes things last longer'() { const g = make(4), s = g.S.shops[0], a = g.itemDays(s, 'fast'); s.care = true; assert(g.itemDays(s, 'fast') > a * 1.4); },
  'alone you decide, with somebody in charge they ask'() {
    const g = make(4), S = g.S, s = S.shops[0]; s.use = { keep: 10, fast: 0 }; g.requests(); assert.equal(S.req.length, 0); S.office.ops = Object.assign(g.applicant(), { role: 'ops', honest: true }); g.requests(); assert.equal(S.req.length, 2); g.requests(); assert.equal(S.req.length, 2, 'asks once'); assert(S.events.some(e => e.type === 'asks'));
    const q = S.req[0], c = S.cash; assert(g.approve(q.n)); assert.equal(S.cash, c - q.cost); assert.equal(g.itemAt(s, q.k), 100); const w = S.req[0]; assert(g.refuse(w.n)); g.requests(); assert.equal(S.req.length, 0, 'a no counts for a week'); S.day += 8; g.requests(); assert.equal(S.req.filter(x => x.kind === 'again').length, 1);
  },
  'honest people ask the real price, others sometimes more, and keep the rest'() {
    let fat = 0, n = 0; for (let i = 1; i < 60; i++) for (const honest of [true, false]) { const g = make(i), S = g.S, s = S.shops[0]; s.use = { fast: 0 }; S.office.ops = Object.assign(g.applicant(), { role: 'ops', honest }); g.requests(); const q = S.req[0]; if (honest) assert.equal(q.cost, q.fair); else { n++; if (q.cost > q.fair * 1.2) { fat++; const c = S.cash; g.approve(q.n); assert.equal(S.cash, c - q.cost); assert.equal(S.office.ops.grab, q.cost - q.fair); } } } assert(fat > n * .3 && fat < n * .7, fat + ' of ' + n);
  },
  'going broke does not take the tools you work with'() { const g = make(4, 2), S = g.S, s = S.shops[0]; S.ch = 0; s.gear = { seen: 1, keep: 1, fast: 1, nice: 1 }; g.bust(); assert.deepEqual(Object.keys(S.shops[0].gear).sort(), ['keep', 'seen']); },
  'the calendar: inside the window only, moving never doubles, and no storm is known too early'() {
    const g = make(4, 2), S = g.S, x = { k: 'meet', id: 'canteen' }; Object.assign(S.deals.canteen, { state: 'open', next: S.day + 2, until: S.day + 8, met: 0 }); assert(!g.putOn(x, S.day + 1)); assert(!g.putOn(x, S.day + 9)); assert(g.putOn(x, S.day + 3)); assert(g.putOn(x, S.day + 5)); assert.equal(Object.values(S.plan).filter(p => p.k === 'meet').length, 1); assert.equal(g.planned('meet', 'canteen'), S.day + 5); assert(g.takeOff(S.day + 5)); assert.equal(g.planned('meet', 'canteen'), 0);
    const n = Object.keys(S.wx).length; for (let i = 1; i < 28; i++) { assert(g.busyOn(S.day + i) >= 0); g.idle(S.shops[0], S.day + i); g.forecast(S.day + i); } assert(Object.keys(S.wx).length <= Math.max(n, 9), 'looking far ahead decides nothing'); S.wx[S.day + 6] = 'storm'; assert.notEqual(g.forecast(S.day + 6), 'storm'); assert(!g.idle(S.shops[0], S.day + 6));
  },
  'somebody tells you when it gets old, not only when it is broken, and says it again if you do nothing'() {
    const g = make(6), S = g.S, s = S.shops[0], said = []; g.refreshPool(); g.hire(S.pool[0].id, 'stand'); const f = () => { for (const x of g.reports()) if (x.k === 'fast') said.push([S.day, Math.round(x.at), x.text]); }; run(g, 60, f);
    assert(said.length > 1); assert(said[0][1] > 30 && said[0][1] <= 45, 'in time'); assert.match(said[0][2], /getting old\. In about \d+ days/); const d = +said[0][2].match(/about (\d+)/)[1], w = said.find(x => /worn out\. It only/.test(x[2])); assert(Math.abs(w[0] - said[0][0] - d) < 5, 'and the days are about right'); for (let i = 1; i < said.length; i++) assert(said[i][0] > said[i - 1][0]);
    assert(g.again('stand', 'fast')); assert(!g.reports().some(x => x.k === 'fast')); s.use.fast = 20; run(g, 1); assert(g.reports().some(x => x.k === 'fast'), 'an old save with worn things hears about them too');
  },
  'an old save opens with everything as new'() { const g = make(4), S = JSON.parse(JSON.stringify(g.S)); delete S.req; for (const s of S.shops) delete s.use; const q = new Sim(S, 5); assert.equal(q.itemAt(q.S.shops[0], 'keep'), 100); run(q, 3); assert(q.itemAt(q.S.shops[0], 'keep') < 100); },
};
let bad = 0; for (const k in T) { if (process.argv[2] && !k.includes(process.argv[2])) continue; try { T[k](); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + '\n     ' + e.stack.split('\n').slice(0, 3).join('\n     ')); } } process.exit(bad ? 1 : 0);
