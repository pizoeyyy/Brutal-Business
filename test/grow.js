// Checks expansions, better buildings and branches: node test/grow.js
const assert = require('assert'), Sim = require('../src/sim.js'), D = require('../src/data.js');
const game = seed => { const g = new Sim(null, seed), S = g.S; g.begin('stand'); g.beginSmall(); g.skipGuide(); S.cash = 5e6; const s = S.shops[0]; s.auto = true; s.rep = 75; return g; };
const team = (g, n) => { const S = g.S, s = S.shops[0]; for (let i = 0; i < n; i++) { const p = g.applicant(); p.honest = true; p.trained = 1; p.skill = .7; p.days = 30; p.hired = 1; p.wage = 450; p.wd = i % 7; S.staff[p.id] = p; s.staff.push(p.id); } };
const run = (g, n, on) => { const S = g.S, to = S.day + n; for (let i = 0; i < 9e5 && (S.day < to || !S.evening); i++) { if (S.events.length) { const e = S.events.shift(); if (on) on(e); continue; } if (S.evening) { S.health = 90; S.cash = Math.max(S.cash, 1e5); S.shops.forEach(s => { s.rep = Math.max(70, s.rep); }); S.habit = { k: 'shop', id: 'stand' }; g.goOn(); } g.tick(.05); } };
const ready = (g, s) => { s = s || g.S.shops[0]; g.S.day = Math.max(g.S.day, 40); s.opened = 1; s.eye = g.S.day; s.rep = 80; s.hist = [...Array(14)].map((_, i) => ({ day: g.S.day - 13 + i, open: true, rev: 5000, sold: 90, units: 90, short: 0, lost: 0, profit: 2500, who: [] })); return s; };
const T = {
  'the town is only so big: a small shop feels nothing, a giant one grows slower and slower, and the price is no way around it'() {
    const g = new Sim(null, 5), S = g.S; g.begin('sarisari'); g.beginSmall(); g.skipGuide(); const s = S.shops[0], day = S.day + 3; assert.equal(g.lift(s, 1.25, 8000), 1); assert.equal(g.town('sarisari', 9000), 9000);
    s.type = 'clinic'; s.price = D.TYPES.clinic.price; const at = n => { s.size = n; return g.demand(s, day, false); }, up = [0, 4, 8].map(n => at(n + 1) / at(n)); assert(up[0] >= up[1] && up[1] >= up[2] - 1e-9 && up[2] > 1.02 && up[2] < 1.1, up.join()); assert(at(10) / at(0) < 4, 'not nine times');
    s.size = 8; const a = g.demand(s, day, false); s.price *= 1.3; assert(g.demand(s, day, false) < a * .6, 'a dear giant loses people like everybody'); assert(g.lift(s, 1.25, 2e6) < .3);
  },
  'a new shop has to prove itself first'() { const g = game(1), s = g.S.shops[0]; assert(!g.mayGrow(s)); assert(!g.growNow('stand', 'size', false)); ready(g); assert(g.mayGrow(s), JSON.stringify(g.growNeeds(s))); s.rep = 40; assert(!g.mayGrow(s)); },
  'an expansion costs money and days, and then more people come'() {
    const g = game(2), S = g.S; team(g, 2); const s = ready(g), c = g.growPlan(s, 'size').cost, m = S.cash, v = g.vol(s); assert(g.growNow('stand', 'size', false)); assert.equal(S.cash, m - c); assert(!g.growNow('stand', 'fl', false), 'one job at a time'); let seen = 0; const n = s.work.days; assert(n >= 5); S.evening = true; run(g, n + 1, e => { if (e.type === 'grown') seen++; });
    assert.equal(s.size, 1); assert.equal(seen, 1); assert(!s.work); assert.equal(g.vol(s), v * 1.25); assert(g.rentOf(s) > s.rent, 'the extra space costs rent'); assert(!g.mayGrow(s), 'two weeks to settle');
  },
  'closed for the works sells nothing, open takes twice as long'() { const g = game(3), s = ready(g); assert.equal(g.growDays(s, 'size', true), g.growDays(s, 'size', false) * 2); g.growNow('stand', 'size', false); assert.equal(g.demand(s, g.S.day + 2, true), 0); s.work.shut = false; assert(g.demand(s, g.S.day + 2, true) > 0); },
  'the builders can come another day'() { const g = game(4), s = ready(g), d = g.S.day; assert(g.mayWork('stand', 'size', d + 5)); assert(g.upgrade('stand', 'size', false, d + 5)); assert.equal(s.work.from, d + 5); assert(g.moveWork('stand', d + 8)); assert.equal(s.work.from, d + 8); assert(!s.gear.size); },
  'more space needs a better building now and then'() { const g = game(5), s = ready(g); s.size = 2; assert(g.growPlan(s, 'size').need); assert(!g.growNow('stand', 'size', false)); s.fl = 1; assert(!g.growPlan(s, 'size').need); s.size = 10; assert(g.growPlan(s, 'size').max); s.fl = 7; assert(g.growPlan(s, 'fl').max); },
  'a better building carries higher prices and minds rain less'() { const g = game(6), s = g.S.shops[0], f = g.fair(s), r = g.dry(s, .5); s.fl = 4; assert(Math.abs(g.fair(s) / f - 1.2) < .001); assert(g.dry(s, .5) > r); assert(g.topPrice(s) > D.TYPES.stand.max); assert(g.upkeep(s) > 0); },
  'more people can work in a bigger place'() { const g = game(7), s = g.S.shops[0], a = g.slotsOf(s); s.size = 4; assert.equal(g.slotsOf(s), a + 2); team(g, a + 2); s.staff.pop(); assert(g.hire(g.S.pool[0].id, 'stand')); assert(!g.hire(g.S.pool[0].id, 'stand')); },
  'one giant shop earns far more than a small one, with enough people'() {
    const P = [0, 8].map(z => { let n = 0; for (const seed of [11, 12]) { const g = game(seed), s = g.S.shops[0]; s.size = z; s.fl = z / 2; s.price = Math.round(45 * g.fine(s)); s.rec = 3; g.S.nextSlump = 1e9; s.gear = { seen: 1, fast: 1, keep: 1 }; team(g, g.slotsOf(s)); run(g, 24); n += s.hist.slice(-18).reduce((a, h) => a + h.profit, 0) / 36; } return n; }); assert(P[1] > P[0] * 3, P.map(Math.round).join());
  },
  'a big shop does not need a crowd of thousands on the map'() { const g = game(8), S = g.S, s = S.shops[0]; s.size = 10; s.fl = 7; team(g, 6); run(g, 2); assert(g.T.walkers.length < 400); const h = s.hist[s.hist.length - 1]; assert(h.sold > 100); assert(h.sold + h.lost > 340, 'they are all counted: ' + (h.sold + h.lost)); },
  'steps count towards the goals'() { const g = game(9), s = g.S.shops[0], a = g.progress({ k: 'shops' }); s.size = 3; s.fl = 2; assert.equal(g.progress({ k: 'shops' }), a + 5); },
  'a branch is a lot of its own, with its own people and records'() {
    const g = game(10), S = g.S, s = ready(g); s.rec = 3; const c = S.cash, x = g.branchPlan(s, 'old'), k = g.branch('stand', 'old'); assert(k && D.LOTS[k].spot); assert.equal(S.cash, c - x.cost); assert(!g.openBranch(k), 'not built yet'); S.sites[k].days = 0; assert(g.openBranch(k)); const b = g.shop(k); assert.equal(b.type, 'stand'); assert.equal(b.staff.length, 0); assert(!b.rec); assert(/ 2$/.test(b.name), b.name); assert(b.party); assert(g.openers(k)[0] === b.name);
    team(g, 1); run(g, 12, e => { if (e.type === 'naming') g.nameShop(e.id, 'North', 'plain'); }); assert(b.hist.some(h => h.open), 'it sells');
  },
  'two of the same in one street share customers'() { const g = game(11), S = g.S, s = ready(g), d = S.day + 1, a = g.demand(s, d, true), k = g.branch('stand', 'old'); S.sites[k].days = 0; g.openBranch(k); assert(Math.abs(g.demand(s, d, true) / a - .85) < .01); },
  'some businesses fit only once, and there is a limit'() { const g = game(12), s = g.S.shops[0]; assert(!g.mayBranch(s)); assert(g.mayBranch({ type: 'power' })); g.S.sites = {}; for (let i = 1; i < 6; i++) g.S.sites['spot' + i] = { type: 'stand', days: 1 }; assert(g.mayBranch(s)); },
  'every empty lot can be reached'() { const g = game(13); for (const k in D.LOTS) if (D.LOTS[k].spot) assert(g.field(k).starts.length > 2, k); },
  'a branch can be sold, saved, insured and closed like any shop'() {
    const g = game(14), S = g.S; ready(g); const k = g.branch('stand', 'up'); S.sites[k].days = 0; g.openBranch(k); S.events = []; const b = g.shop(k); for (const f of ['shopCost', 'big', 'worth0', 'fair', 'rentOf', 'camCost', 'guardCost', 'recCost', 'drawerCost', 'unitCost']) if (g[f]) assert(isFinite(g[f](b)) || typeof g[f](b) === 'object', f);
    const h = new Sim(JSON.parse(JSON.stringify(S))); assert(h.shop(k)); g.sell_shop(k, 5000); assert(!g.shop(k)); assert(!S.deals[k]); assert(g.freeSpots('up').includes(k));
  },
  'bankruptcy leaves no half-built branches'() { const g = game(15), S = g.S; ready(g); g.branch('stand', 'old'); g.bust(); assert.deepEqual(S.sites, {}); },
  'space can be given back'() { const g = game(16), s = ready(g); s.size = 2; assert(g.shrink('stand')); assert.equal(s.size, 1); assert(!g.shrink('stand'), 'not twice in a month'); },
  'the game says when it is ready'() { const g = game(17), S = g.S; ready(g); S.events = []; g.growMorning(); assert.equal(S.events[0].type, 'grow'); S.events = []; g.growMorning(); assert(!S.events.length); },
  'an old save simply has no growth yet'() { const g = game(18), S = JSON.parse(JSON.stringify(g.S)); for (const s of S.shops) { delete s.size; delete s.fl; } delete S.sites; const h = new Sim(S), s = h.S.shops[0]; assert.equal(h.vol(s), 1); assert.equal(h.steps(s), 1); assert(!h.branches('fishball')); },
};
let bad = 0; for (const n in T) try { T[n](); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + (e.stack || e).split('\n').slice(0, 4).join('\n     ')); }
if (bad) process.exit(1);
