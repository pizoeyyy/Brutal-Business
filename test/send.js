// Checks errands for the office people: node test/send.js
const Sim = require('../src/sim.js'), D = require('../src/data.js'), assert = require('assert');
const make = (seed, roles) => { // two shops, some money, and people in the office
  const g = new Sim(null, seed); g.begin('stand'); g.beginSmall(); g.skipGuide(); while (g.learning()) g.nextStep(); const S = g.S; S.cash = 2e6; S.day = 40; S.shops.push(Sim.shop('bakery', 40, {})); g.openShop(S.shops[1]);
  for (const r of roles || ['liaison']) S.office[r] = Object.assign(g.applicant(), { role: r, wage: 600, skill: .6, days: 9, gain: 0 }); S.events = []; return g;
};
const wait = (g, back) => { while (g.S.day < back) { g.S.day++; g.sendMorning(); } };
const T = {
  'everybody can go, the right person is quicker, and a liaison goes first'() {
    const g = make(3, ['marketing', 'liaison', 'accountant']), t = g.tasks().find(x => x.kind === 'land'), R = g.runners(t); assert.equal(R[0].role, 'liaison'); const d = Object.fromEntries(R.map(r => [r.role, r.days])); assert.equal(d.accountant, d.liaison); assert.equal(d.marketing, d.liaison + 1);
  },
  'while somebody is out, the desk brings nothing, and nobody can be sent twice'() {
    const g = make(4, ['marketing']); assert(g.power('marketing') > 0); const back = g.sendOff('land', 'marketing'); assert(back > g.S.day); assert.equal(g.power('marketing'), 0); assert(!g.sendOff(g.tasks()[0].id, 'marketing')); assert(!g.tasks().some(t => t.kind === 'land')); wait(g, back); assert(g.power('marketing') > 0); assert(!g.outOf('marketing'));
  },
  'land: cheaper than the usual price, never so cheap that selling it again pays'() {
    for (let i = 1; i < 60; i++) { const g = make(i); wait(g, g.sendOff('land', 'liaison')); const f = g.S.found[0]; assert(f.L.length > 0 && f.L.length < 4); for (const x of f.L) { assert(x.c < x.was + 1); assert(x.c >= g.landPrice(x.id) * .94 - 1000, 'no free money'); } const x = f.L[0], c = g.S.cash; assert(g.foundTake(f.n, x.id)); assert.equal(g.S.cash, c - x.c); assert(g.S.land[x.id]); assert.equal(g.S.found.length, 0); assert(!g.foundTake(f.n, x.id)); }
  },
  'people: checked by who knows how, and you hire one of them'() {
    const g = make(5, ['hr']), t = g.tasks().find(x => x.kind === 'hire'), s = g.shop(t.id.slice(5)), n = s.staff.length; wait(g, g.sendOff(t.id, 'hr')); const f = g.S.found[0]; assert.equal(f.L.length, 3); assert(f.L.every(i => g.S.pool.find(p => p.id === i).bg)); assert(g.foundTake(f.n, f.L[1])); assert.equal(s.staff.length, n + 1);
  },
  'a permit: the step is done, and it cost you no day'() {
    const g = make(6), id = Object.keys(D.DEALS).find(k => !g.shop(k)); g.S.deals[id] = Object.assign(g.S.deals[id] || {}, { state: 'signed', steps: {} }); const plan = JSON.stringify(g.S.plan); wait(g, g.sendOff(`step:${id}:permit`, 'liaison')); assert(g.S.deals[id].steps.permit); assert.equal(JSON.stringify(g.S.plan), plan); assert(g.S.events.some(e => e.type === 'note'));
  },
  'all three papers with one tap, one after the other, and one card at the end'() {
    const g = make(6), S = g.S, id = Object.keys(D.DEALS).find(k => !g.shop(k)), sign = g => { g.S.deals[id] = Object.assign(g.S.deals[id] || {}, { state: 'signed', steps: {}, paid: true, build: 14 }); }; sign(g); const r = g.paperRuns(id)[0], L = g.papers(id).map(t => t.id); assert.equal(L.length, 3); assert.equal(r.n, 3); const day = S.day, back = g.sendOff(L, 'liaison'); assert.equal(back, r.back); assert.equal(back, day + 5, '1 + 1 + 2 days');
    assert.equal(g.papers(id).length, 0); assert(!g.actions(S.day + 1).some(x => x.k === 'step' && x.id === id), 'not on your own list any more'); const x = g.siteOf(id); assert.equal(x.next, null); assert(x.L.every(q => q.k === 'pay' || q.by && q.on > day && q.on <= back)); assert(!g.sendOff('land', 'liaison'), 'only one list at a time');
    const seen = []; while (S.day < back) { S.day++; g.sendMorning(); seen.push(Object.keys(S.deals[id].steps).length); assert.equal(!!g.outOf('liaison'), S.day < back); } assert.deepEqual(seen, [0, 1, 2, 2, 3]); assert.equal(S.events.filter(e => e.type === 'note').length, 1); assert.match(S.events[0].x, /The lot is checked\. There is a supplier\. The permit is here/); assert(g.siteOf(id).L.every(q => q.done));
    const h = make(6); sign(h); h.sendOff(L, 'liaison'); h.S.deals[id].steps.supply = true; h.S.day += 2; h.sendMorning(); assert.equal(h.outOf('liaison').id, `step:${id}:permit`, 'what you did yourself is skipped');
    const k = make(6); sign(k); const j = new Sim(JSON.parse(JSON.stringify((k.sendOff(L, 'liaison'), k.S)))); j.S.deals[id].state = 'gone'; wait(j, j.S.day + 6); assert(!j.outOf('liaison')); assert.match(j.S.events.find(e => e.type === 'note').x, /Nobody needs it/); assert.equal(j.S.events.length, 1);
    const m = make(6, ['marketing']); sign(m); assert.equal(m.paperRuns(id)[0].back, m.S.day + 8, 'somebody else needs longer'); assert(!m.sendOff([L[0], 'nothing'], 'marketing')); assert(!m.outOf('marketing'));
  },
  'the bank and your own errands: the liaison takes them off your day, one after the other'() {
    const night = g => { g.S.phase = 'night'; for (const s of g.S.shops) s.gear.till = s.gear.till || 1; }, mk = (seed, r) => { const g = make(seed, r); night(g); g.recs = () => 2; return g; }, E = (g, id, from, until, ok) => g.S.errands.push({ id, label: 'Test ' + id, short: 'x', from, until, ok });
    const g = mk(11, ['liaison', 'marketing']), S = g.S, d = S.day, nx = d + 1; E(g, 'price', nx, d + 7, { unmod: 'price', say: 'You got the old price back.' }); E(g, 'hearing', nx, nx, { court: 1 }); g.assign(nx, { k: 'bank' }); assert.equal(S.plan[nx].k, 'bank'); assert(g.tasks().some(t => t.id === 'bank'), 'also when you planned it for tomorrow'); assert(!g.tasks().some(t => t.id === 'own:hearing'), 'court wants you');
    assert.equal(g.give('bank', 'liaison'), d + 2); assert(!S.plan[nx], 'your day is free again'); assert(!g.actions(nx).some(a => a.k === 'bank')); const t = g.tasks().find(x => x.id === 'own:price'), C = g.carriers(t); assert.equal(C[0].role, 'liaison'); assert(C[0].add); assert.equal(C[1].role, 'marketing'); assert.equal(g.give(t.id, 'liaison'), d + 3); assert(!g.actions(nx).some(a => a.k === 'errand' && a.id === 'price')); assert(g.actions(nx).some(a => a.id === 'hearing'));
    S.day = d + 2; g.sendMorning(); assert.equal(S.bankOk, d + 11, 'the same day as if you went yourself'); assert.match(S.events[0].t, /one thing done/); assert.equal(g.outOf('liaison').id, 'own:price'); S.day++; g.sendMorning(); assert(!g.outOf('liaison')); assert(!S.errands.some(e => e.id === 'price')); assert.match(S.events[1].t, /is back/); assert(!/You /.test(S.events[1].x));
    const h = mk(12), n = h.S.day + 1; E(h, 'party9', n, n, { cash: [5000, 'sales'], say: 'The party went well.' }); const c = h.S.cash; h.give('own:party9', 'liaison'); h.S.day++; assert(h.sentFor('own:party9')); h.S.day++; h.sendMorning(); assert.equal(h.S.cash, c + 5000, 'one day only, and still in time'); const m = mk(12, ['bookkeeper']); E(m, 'party9', n, n, {}); assert.equal(m.carriers(m.tasks().find(t => t.id === 'own:party9')).length, 0, 'too slow for that');
    const q = mk(13); for (let i = 0; i < 6; i++) E(q, 'e' + i, q.S.day + 1, q.S.day + 20, { say: 'Done.' }); let k = 0; for (let i = 0; i < 6; i++) if (q.give('own:e' + i, 'liaison')) k++; assert.equal(k, 4, 'a list has an end'); wait(q, q.S.day + 9); assert(!q.outOf('liaison')); assert.equal(q.S.errands.length, 2);
    const w = mk(14); E(w, 'e1', w.S.day + 1, w.S.day + 9, {}); w.give('bank', 'liaison'); w.give('own:e1', 'liaison'); w.S.errands = []; const j = new Sim(JSON.parse(JSON.stringify(w.S))); j.recs = () => 2; wait(j, j.S.day + 3); assert(!j.outOf('liaison')); assert(j.S.bankOk);
  },
  'a real morning: an errand on its last day does not run out while somebody is on it'() {
    const g = make(15), S = g.S; S.phase = 'night'; const n = S.day + 1; S.errands.push({ id: 'last', label: 'Last day', short: 'x', from: n, until: n, ok: { cash: [777, 'sales'] }, bad: { cash: [-9999, 'fines'] } }); assert(g.give('own:last', 'liaison')); const days = []; for (let i = 0; i < 2; i++) { S.day++; g.startDay(); days.push(S.ledger.length); } assert(!S.errands.some(e => e.id === 'last')); assert(!g.outOf('liaison')); assert(!S.ledger.concat(g.T.led || []).some(l => l.fines <= -9999));
  },
  'a supplier: the same as if you went'() { const g = make(7, ['buyer']), t = g.tasks().find(x => x.kind === 'sup'); if (t) { wait(g, g.sendOff(t.id, 'buyer')); assert(g.sup(t.id.slice(4)).found); assert.equal(typeof g.say, 'function'); assert(!Object.prototype.hasOwnProperty.call(g, 'say')); } },
  'what they found is gone after ten days, and a sold shop breaks nothing'() {
    const g = make(8); wait(g, g.sendOff('land', 'liaison')); assert.equal(g.S.found.length, 1); wait(g, g.S.day + 11); assert.equal(g.S.found.length, 0); const t = g.tasks().find(x => x.kind === 'hire'), b = g.sendOff(t.id, 'liaison'); g.S.shops = g.S.shops.filter(s => s.id !== t.id.slice(5)); wait(g, b); assert.equal(g.S.found.length, 0);
  },
  'somebody wants to be your liaison, and the rest of the town stays as it was'() { const g = make(9, []); delete g.S.cands.liaison; const n = g.S.nextId; g.liaisonCands(); assert.equal(g.S.nextId, n); assert(g.S.cands.liaison.wage > 300); assert(g.hireOffice('liaison')); assert(g.S.office.liaison); },
  'it survives saving'() { const g = make(10); g.sendOff('land', 'liaison'); const S = JSON.parse(JSON.stringify(g.S)); assert.equal(S.office.liaison.out.kind, 'land'); },
};
for (const k in T) { T[k](); console.log('ok  ', k); }
