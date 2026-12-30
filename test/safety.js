// Checks partners, break-ins, guards, rubbish and power without a page: node test/safety.js
const Sim = require('../src/sim.js'), D = require('../src/data.js'), assert = require('assert');
const make = (seed, ch = 4) => { const g = new Sim(null, seed || 5), S = g.S; g.begin('stand'); S.cash = 1e8; S.ch = ch; g.recs = () => 3; g.books = () => 4; S.day = 80; S.toldRub = true; return g; };
const open = (g, id) => { g.S.deals[id] = { ...g.S.deals[id], state: 'signed', steps: { lot: 1, supply: 1, permit: 1 }, terms: g.termsOf(id), build: 0, paid: true, met: 3 }; g.openNow(id); return g.shop(id); };
const T = {
  'most strangers are bad news, and people you know make it better'() {
    const bad = (n, known) => { let k = 0; for (let s = 1; s <= 600; s++) { const g = make(s); for (let i = 0; i < n; i++) g.S.sup['x' + i] = { at: 0, warm: [50, 0, 0], seen: 80 }; g.stranger('bakery', known); if (g.S.deals.bakery.nat !== 'fine') k++; } return k / 600; };
    const a = bad(0), b = bad(6), c = bad(6, true); assert(a > .54 && a < .66, 'alone ' + a); assert(b < a - .15, 'with friends ' + b); assert(c < .25, 'asked friends ' + c);
  },
  'without friends nobody can tell you anything, with friends they can'() {
    const g = make(3); g.S.shops[0].rep = 50; g.stranger('bakery'); const d = g.S.deals.bakery; d.state = 'open'; d.nat = 'skims'; g.vet('bakery', 'ask'); assert(d.chk.ask.none); assert.equal(g.clues('bakery').done, 0);
    for (let i = 0; i < 5; i++) g.S.sup['x' + i] = { at: 0, warm: [50, 0, 0], seen: 80 }; assert(g.vetChance('bakery', 'ask') > .6); d.nat = 'fine'; assert.equal(g.vetChance('bakery', 'ask'), 0);
  },
  'checks find most cheats but not all, and never call an honest one a cheat'() {
    let hit = 0, n = 0; for (let s = 1; s <= 400; s++) { const g = make(s); g.stranger('bakery'); const d = g.S.deals.bakery; d.state = 'open'; g.vetted('bakery', 'hall'); g.vetted('bakery', 'last'); const c = g.clues('bakery').bad; if (d.nat === 'fine') assert.equal(c, 0); else { n++; if (c) hit++; } } assert(hit / n > .65 && hit / n < .95, hit / n);
  },
  'being kind to a partner never changes whether they cheat'() { const g = make(4); g.stranger('bakery'); const was = g.S.deals.bakery.nat; open(g, 'bakery'); g.pal('bakery').warm = 100; g.present('pal-bakery'); g.companyMorning(); assert.equal(g.S.deals.bakery.nat, was); },
  'a runner takes the building money, a contract saves most of it, and you can go on, stop or sue'() {
    const run = safe => { const g = make(9), S = g.S, d = S.deals.bakery; g.stranger('bakery'); d.nat = 'runs'; d.state = 'open'; S.events = [{ type: 'terms', id: 'bakery' }]; safe ? assert(g.signSafe('bakery')) : g.sign('bakery'); g.startBuild('bakery'); const c = d.sum; S.day += 6; S.events = []; g.fleeing(); assert.equal(S.events[0].type, 'gone'); return [g, d.hole / c, d]; };
    const [g, a, d] = run(false), [, b] = run(true); assert(a > .28 && a < .56, a); assert(b < .12, b); const cash = g.S.cash; assert(!g.openNow('bakery'), 'building stopped'); g.fillHole('bakery'); assert(cash - g.S.cash > 0 && !d.hole); d.build = 0; d.steps = { lot: 1, supply: 1, permit: 1 }; assert(g.openNow('bakery')); assert.equal(g.shop('bakery').share, 0, 'no partner, no part'); assert(!g.partners().includes('bakery'));
    assert(g.sueWrong(0)); assert.equal(g.S.case.role, 'partner'); for (let i = 0; i < 3; i++) g.court(true); assert(!g.S.case); assert(g.S.events.some(e => e.type === 'verdict'));
    const [h, , x] = run(false), before = h.S.cash; assert(h.giveUp('bakery') > 0); assert(h.S.cash > before); assert.equal(x.state, 'hidden');
  },
  'a skimming partner hides in the costs, can be caught, sued or thrown out'() {
    const g = make(6), S = g.S; g.stranger('grill'); const d = S.deals.grill; d.nat = 'skims'; open(g, 'grill'); const b = g.boss('m-grill'); assert.equal(b.role, 'partner'); b.p.skim = 1; g.today(); g.T.shops.grill.rev = 20000; const was = g.today().supplies || 0; g.graftDay(); assert((g.today().supplies || 0) < was - 300); assert(b.p.grab > 300);
    assert(g.snoop('m-grill')); assert.equal(S.errands.find(e => e.id === 'snoop-m-grill').lot, 'grill'); for (let i = 0; i < 30 && !b.p.proof; i++) g.snooped('m-grill'); assert(b.p.proof > 0); assert(g.shop('grill').share > 0); assert(g.sue('m-grill')); assert.equal(g.shop('grill').share, 0); assert(!g.boss('m-grill'));
  },
  'an honest partner stays honest'() { const g = make(6); g.stranger('grill'); g.S.deals.grill.nat = 'fine'; open(g, 'grill'); for (let i = 0; i < 500; i++) { g.S.day++; g.graftDay(); } assert(!g.boss('m-grill').p.skim); },
  'someone else: a new name, one more meeting, and the same business'() { const g = make(7), d = g.S.deals.bakery; g.stranger('bakery'); d.state = 'open'; d.met = 2; const was = g.who('bakery'); assert(g.other('bakery')); assert.notEqual(g.who('bakery'), was); assert.equal(D.DEALS.bakery.meets - d.met, 1); assert(!g.termsText('bakery').includes('She ')); assert(g.termsText('bakery').includes(g.who('bakery'))); },
  'partners from an old save are left alone'() { const g = make(8); open(g, 'grill'); assert(!g.boss('m-grill')); assert(g.partners().includes('grill')); },
  'cameras and guards make break-ins rarer, new shops are not touched'() {
    const g = make(5), s = g.S.shops[0]; s.opened = 1; s.hist = [{ open: true, rev: 4000, day: 79 }]; const a = g.risk(s); s.cam = true; const b = g.risk(s); s.guard = true; const c = g.risk(s); assert(a > b && b > c * 3 && c > 0); g.S.heat = { dist: 'old', until: 100 }; assert(g.risk(s) > c * 7); s.opened = 70; assert.equal(g.risk(s), 0); g.S.day = 30; s.opened = 1; assert.equal(g.risk(s), 0);
    let n = 0; for (let k = 0; k < 4000; k++) { const h = 1 - Math.pow(1 - a, 336); n = h; } assert(n > .4 && n < .75, 'a year without anything: ' + n);
  },
  'guards cost money every day, and your own agency makes them free'() { const g = make(5), s = open(g, 'coffee'); g.setGuard('coffee', true); const c = g.guardCost(s); assert(c >= 1100); g.nightCosts(s, { open: true, rev: 0, stock: 0 }); assert.equal(-g.today().guard, c); open(g, 'agency'); g.T.shops.agency = { open: true }; assert.equal(g.guardCost(s), 0); assert(g.guarded(g.S.shops[0])); },
  'the city truck copes with two shops, then it smells'() { const g = make(5), s = g.S.shops[0]; open(g, 'grill'); assert.equal(g.smell(s), 0); for (const id of ['fish', 'coffee', 'bakery', 'salon']) open(g, id); const a = g.smell(s); assert(a > .03 && a < .13); assert(g.smell(g.shop('salon')) < a); g.S.rub = 1; assert.equal(g.smell(s), 0); g.S.rub = 0; open(g, 'waste'); g.T.shops.waste = { open: true }; assert.equal(g.smell(s), 0); },
  'power of your own is cheaper, and dear power helps those who sell it'() { const g = make(5), l = open(g, 'laundry'), a = g.unitCost(l); const s = open(g, 'solar'); g.T.shops.solar = { open: true }; const b = g.unitCost(l); assert(b < a); const f = g.fair(s); g.S.eco.ix.power = 1.4; assert(g.fair(s) > f * 1.2); },
  'things that keep: two thirds of the leftovers are used the next day'() {
    const g = new Sim(null, 4); g.begin('stand'); const s = g.S.shops[0]; s.gear.keep = 1; s.auto = false; s.batch = 150; const day = () => { while (g.S.phase === 'day') { g.S.events = []; g.tick(.1); } const x = g.T.shops.stand.stock; while (g.S.phase === 'night') { g.S.events = []; g.goOn(); g.tick(.1); } return x; }; g.S.cash = 1e5; g.today(); day(); const left = day(), r = g.T.shops.stand; assert(left > 10); assert.equal(r.old, Math.floor(left * .66)); assert.equal(r.made, 150); assert(Math.abs(r.costs - (150 - r.old) * g.unitCost(s)) < 60);
  },
  'five more businesses can be run and earn money'() {
    for (const id of ['waste', 'fastfood', 'agency', 'solar', 'power']) { let sum = 0, k = 0; for (let seed = 1; seed <= 12; seed++) { const g = make(seed), S = g.S; S.day = 20; S.rub = 1; const s = open(g, id), n = D.TYPES[id].slots; g.crafts()[id] = 1; /* once you know the trade */ for (let i = 0; i < n; i++) { const p = Object.assign(g.applicant(), { honest: true, trained: .95, skill: .6, days: 40, ambition: 0 }); S.staff[p.id] = p; s.staff.push(p.id); } s.rep = 65; const to = S.day + 15; while (S.day < to) { S.events = []; if (S.t === 0 && S.phase === 'night') g.goOn(); S.health = 90; g.tick(.1); } for (const h of s.hist.slice(1)) { sum += h.profit; k++; } } const day = sum / k, back = D.DEALS[id].cost / day; console.log(`     ${id}: ₱${Math.round(day).toLocaleString('en-US')} a day, paid back in ${Math.round(back)} days`); assert(back > 30 && back < 160, id + ' ' + back); }
  },
};
let bad = 0; for (const k in T) { try { T[k](); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + '\n     ' + (e.stack || e).split('\n').slice(0, 6).join('\n     ')); } } process.exit(bad ? 1 : 0);
