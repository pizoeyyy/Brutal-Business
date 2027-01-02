// The line on top, honest numbers for the next business, the price people must get used to, and rest. node test/lead.js
const assert = require('assert'), Sim = require('../src/sim.js'), D = require('../src/data.js');
const mk = (seed, type = 'barber') => { const g = new Sim(null, seed), S = g.S; S.flow = true; S.stop = 'day'; S.inbox = []; g.begin(type); g.beginSmall(); S.events = []; g.goOn(); return [g, S.shops[0], S]; };
const until = (g, day, each) => { const S = g.S; let n = 0, last = S.day; while (S.day < day && n++ < 3e5) { g.sweep(); S.events = []; if (S.evening) g.goOn(); g.tick(.1); if (S.day !== last) { last = S.day; if (each) each(); } } return g; }, calm = g => { g.dk().L = []; g.S.cash = 5e4; g.S.health = 90; };
const T = {
  'nothing wrong: the line has no danger'() { const [g] = mk(1); until(g, 4); calm(g); assert.deepEqual(g.dangers(), []); },
  'the worst danger comes first, and each one leads to a page'() {
    const [g, s, S] = mk(2); until(g, 9); calm(g); S.health = 8; S.guide.at = 2; s.keep = 0; s.cost0 = g.unitCost(s) * .3; s.price0 = s.price; s.price = s.price0 = Math.round(g.unitCost(s) * 1.5); const L = g.dangers(); assert(L.length > 1); for (let i = 1; i < L.length; i++) assert(L[i - 1].w >= L[i].w); for (const x of L) { assert(x.t && !/undefined|NaN/.test(x.t), x.t); assert.match(x.go, /^(evening|rest|people:pay|paper:\d+|row:price:.+|jar:see:tax|(doom|pick|quiz):.+)$/); }
  },
  'dearer supplies: the line says what you kept and what you keep now'() {
    const [g, s] = mk(3); until(g, 6); calm(g); g.S.guide.at = 2; delete s.know; const c = g.unitCost(s); s.cost0 = c * .5; s.price0 = s.price; s.price = s.price0 = Math.round(c * 1.5); s.cost0 = c * .5; const x = g.dangers().find(y => y.k === 'price'), m = g.marginOf(s); assert(x, 'you hear it'); assert(x.t.includes(`₱${Math.round(m.was).toLocaleString('en-US')}`) && x.t.includes(`₱${Math.round(m.now).toLocaleString('en-US')}`), x.t); g.costMark(s); assert(!g.dangers().some(y => y.k === 'price'), 'a new price ends it');
  },
  'a warning of a fine comes before the last day, and names the same sum as the desk'() {
    const [g, , S] = mk(4); let seen = 0; until(g, 40, () => { for (const x of g.dangers().filter(y => y.k === 'paper')) { const p = g.dkPaper(x.go.split(':')[1]), r = Math.round(-g.dkLose(p) / 10) * 10; assert(p); if (/₱/.test(x.t)) assert(x.t.includes('₱' + r.toLocaleString('en-US')), x.t); seen++; } for (const [p, v] of g.dkIdle().L) assert.equal(v, g.dkLose(p), 'top and paper say the same'); }); assert(seen > 2, 'seen ' + seen);
  },
  'an office that asks for more leaves enough time to bring it'() {
    let n = 0; for (let seed = 1; seed < 9 && n < 4; seed++) { const [g, , S] = mk(seed * 31), had = new Set(); until(g, 45, () => { calm0(g); for (const p of g.dkMine().slice()) if (!p.need) { const o = g.dkOpts(p).find(o => !o.fx.fix && !o.fx.off && !g.dkCan(p, o).poor && !g.dkCan(p, o).weak); if (o) g.dkChoose(p.n, o.i); } for (const p of g.dk().L) if (p.need && !had.has(p.n)) { had.add(p.n); n++; const rest = p.at.L.slice(p.at.i + 1).reduce((a, x) => a + x[1], 0); assert(p.due - S.day >= 4 + rest - 1, `${p.k}: ${p.due - S.day} days for ${rest}`); } }); } assert(n > 0, 'it happened');
  },
  'a big jump in price keeps some people away, a small one does not, and they come back'() {
    const [g, s, S] = mk(5); until(g, 6); calm(g); s.shyP = s.price; assert.equal(g.shyAt(s, s.price * 1.02), 0); const big = g.shyAt(s, s.price * 1.2); assert(big > .2 && big <= Sim.SHY.most); assert(g.shyAt(s, s.price * 3) <= Sim.SHY.most); assert.equal(g.shyAt(s, s.price * .8), 0, 'cheaper is fine');
    s.price = Math.round(s.price * 1.2); g.shyNight(); const at = d => g.shyOn(s, S.day + d); assert(at(1) > .2 && at(5) < at(1) && at(Sim.SHY.days + 1) === 0); const d = S.day + 1, less = g.demand(s, d), keep = s.shy; delete s.shy; assert(Math.abs(less / g.demand(s, d) - (1 - keep.by)) < .001);
  },
  'many small steps hurt as much as one big one'() { const [g, s] = mk(6); until(g, 5); calm(g); s.shyP = 100; s.price = 110; g.shyNight(); const a = s.shy.by; s.price = 120; g.shyNight(); assert(s.shy.by > a, 'it adds up'); },
  'the forecast of the next business is a guess on a copy'() {
    const [g, s, S] = mk(7); until(g, 12); const was = JSON.stringify(S), x = g.pathIf(s, g.nextOn(s)[0]); assert.equal(JSON.stringify(S), was, 'nothing changed'); assert(x && [x.now, x.first, x.later].every(isFinite)); assert(x.later >= x.first); assert.equal(g.pathPlan(s, g.nextOn(s)[0]).day, x.later, 'every page says the same');
  },
  'and it comes near to what really happens'() {
    let n = 0, off = 0; for (const [type, seed] of [['barber', 8], ['sarisari', 9], ['stand', 10]]) { const [g, s, S] = mk(seed, type); until(g, 20, () => calm0(g)); const to = g.nextOn(s)[0], x = g.pathIf(s, to), h = new Sim(JSON.parse(JSON.stringify(S)), seed), q = h.S.shops[0]; h.become(q, to, true); until(h, S.day + 15, () => calm0(h)); const H = q.hist.slice(-14).filter(y => y.open), real = H.reduce((a, y) => a + y.profit, 0) / H.length; off += Math.abs(real - x.first) / Math.max(500, Math.abs(real)); n++; } assert(off / n < .45, 'wrong by ' + Math.round(off / n * 100) + '%');
  },
  'nobody sends you to bed: you collapse, lie down for three days and pay the doctor'() {
    const [g, , S] = mk(11); let ill = 0, home = 0; for (let n = 0; S.day < 40 && n < 3e5; n++) { const e = S.events.find(x => x.type === 'sick'); if (e) { ill++; assert.equal(e.days, 3); assert(e.c > 0); } g.sweep(); S.events = []; if (S.evening) g.goOn(); if (S.cash < 3000) S.cash = 9000; const d = S.plan[S.day + 1]; if (d && d.k === 'rest') home++; g.tick(.1); } assert(ill > 0, 'it happened'); assert.equal(home, 0, 'no rest was planned for you');
  },
  'you hear about a collapse before it comes'() { const [g, , S] = mk(12); let warned = 0, ill = 0, n = 0, last = 0; while (!ill && n++ < 3e5) { if (S.events.some(x => x.type === 'sick')) ill = S.day; g.sweep(); S.events = []; if (S.evening) g.goOn(); if (S.cash < 3000) S.cash = 9000; g.tick(.1); if (S.day !== last) { last = S.day; if (!warned && g.dangers().some(x => x.k === 'rest')) warned = S.day; } } assert(warned && ill - warned >= 2, `warned ${warned}, ill ${ill}`); },
  'your hand: the way from the profit of the shop to your money adds up'() { const [g, , S] = mk(13); let n = 0, was = {}; until(g, 25, () => { was[S.day] = S.dawn; const c = g.cashPast(); if (c && was[c.day] !== undefined && c.day === S.day - 1) { assert(Math.abs(S.dawn - was[c.day] - c.cash) < 2, `day ${c.day}`); n++; } }); assert(n > 15); },
  'what being late costs becomes a message, and only the newest warning stays'() { const [g, , S] = mk(14); let fines = 0; for (let n = 0; S.day < 45 && n < 4e5; n++) { fines += S.events.filter(e => e.fine && /^You paid/.test(e.t)).length; g.sweep(); assert(S.inbox.filter(e => e.warn).length < 2); S.events = []; if (S.evening) g.goOn(); g.tick(.1); } assert(fines > 0); },
  'a small upgrade is enough for the first steps, and then you may hire'() { const [g, s, S] = mk(15); until(g, 3); S.guide.at = 2; const x = g.parts(s).find(y => y.st === 'ready' && y.cost && !D.GEAR[s.type].some(q => q[0] === y.k)); assert(x); S.cash = 9e4; assert.equal(Sim.STEPS[2].done(g, s), false); g.fitPart(s.id, x.k, true); assert.equal(Sim.STEPS[2].done(g, s), true); },
};
function calm0(g) { if (g.S.cash < 8000) g.S.cash = 8000; if (g.S.health < 50) g.S.health = 80; }
let bad = 0; for (const k in T) try { T[k](); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + '\n' + e.stack.split('\n').slice(0, 5).join('\n')); } process.exit(bad ? 1 : 0);
