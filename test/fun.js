// Checks advertising, events, reasons for a bad day, missing cash, calling deals off, starting again, regulars and bets: node test/fun.js
const Sim = require('../src/sim.js'), D = require('../src/data.js'), assert = require('assert');
const make = (seed, days) => { const g = new Sim(null, seed || 4); g.begin('stand'); g.beginSmall(); g.skipGuide(); g.S.cash = 1e5; g.S.stop = 'day'; if (days) run(g, days); return g; };
const run = (g, n, each) => { const S = g.S, to = S.day + n; let i = 0; while (S.day < to || !S.evening) { if (++i > 3e5) throw new Error('stuck'); if (S.events.length) { S.events.shift(); continue; } if (S.evening) { if (each) each(); S.health = 90; S.habit = { k: 'shop', id: 'stand' }; g.goOn(); } g.tick(.05); } };
const deal = (g, more) => { const d = g.S.deals.bakery; Object.assign(d, { state: 'signed', met: 3, paid: true, build: 6, sum: 20000, steps: {}, chk: {}, nat: 'fine', terms: g.termsOf('bakery'), until: g.S.day + 9 }, more); return d; };
const T = {
  'an advertisement costs money, runs for some days, brings people, and gets old'() {
    const g = make(4, 3), s = g.S.shops[0], c = g.S.cash, d = g.S.day + 1, was = g.demand(s, d, true), cost = g.adCost(s, 'flyers'); assert(g.advertise('stand', 'flyers')); assert.equal(g.S.cash, c - cost); assert(!g.advertise('stand', 'flyers'), 'not twice at once');
    assert(g.demand(s, d, true) > was * 1.1); run(g, 5); assert(s.promoLog.some(e => e.k === 'flyers' && e.cost === cost)); assert(!g.adOn(s, 'flyers')); assert(g.tiredOf(s, 'flyers')); const a = g.demand(s, g.S.day + 1, true); g.advertise('stand', 'flyers'); assert(g.demand(s, g.S.day + 1, true) < a * 1.1, 'half as good the second time');
  },
  'an event is on one day, you are there, and it can be called off'() {
    const g = make(4, 3), S = g.S, s = S.shops[0], n = S.day + 4, was = g.demand(s, n, true); assert(!g.holdFest('stand', 'music', S.day), 'not today'); assert(g.holdFest('stand', 'music', n)); assert.equal(g.planFor(n).id, 'stand'); assert(g.demand(s, n, true) > was * 1.4); assert(!g.mayFest('stand', 'raffle', n));
    const c = S.cash, back = g.dropFest('stand', n); assert(back > 0); assert.equal(S.cash, c + back); assert.equal(Math.round(g.demand(s, n, true)), Math.round(was)); g.holdFest('stand', 'sale', S.day + 1); assert(g.promoPrice(s, S.day + 1) < s.price); run(g, 1); assert(s.promoLog.some(e => e.k === 'sale'));
  },
  'every bad day has a reason, in pesos, and the biggest comes first'() {
    let bad = 0; for (const sd of [2, 5, 9]) { const g = make(sd, 1), s = g.S.shops[0]; run(g, 25, () => { s.batch = g.S.day % 3 ? 20 : 400; const W = g.whyDay(); if (W.P < -50) { bad++; assert(W.list.length, 'day ' + g.S.day); assert(W.head); for (const x of W.list) assert(x.text && x.amt > 0 && !/undefined|NaN/.test(x.text)); for (let i = 1; i < W.list.length; i++) assert(W.list[i].amt <= W.list[i - 1].amt); } }); } assert(bad > 5, 'bad days seen: ' + bad);
  },
  'asking about missing cash gives an answer once a week, and never proof'() {
    const g = make(6, 2), S = g.S, s = S.shops[0]; g.hire(S.pool[0].id, 'stand'); run(g, 4); const p = Object.values(S.staff)[0]; assert(p); g.askTill(p.id); const t = p.said.text; assert(t); g.askTill(p.id); assert.equal(p.said.text, t);
    const c = S.cash; assert(g.tillDo('stand', 'drawer')); assert(s.drawer); assert(S.cash < c); assert(!g.tillDo('stand', 'drawer'), 'only once'); assert(g.tillDo('stand', 'drill')); assert(g.tillDo('stand', 'warn', p.id)); assert(p.told > S.day);
  },
  'practice helps honest mistakes and not theft'() { const g = make(6, 2), S = g.S, s = S.shops[0]; g.hire(S.pool[0].id, 'stand'); run(g, 2); const p = Object.values(S.staff)[0], a = g.grip(p, s); g.tillDo('stand', 'drill'); assert.equal(g.grip(p, s), a); g.tillDo('stand', 'warn', p.id); assert(g.grip(p, s) <= a); },
  'a deal can be called off, and proof keeps your name clean'() {
    const g = make(4, 3), S = g.S; deal(g, { nat: 'runs', chk: { site: { bad: true, text: 'x' } } }); const r = S.shops[0].rep, c = S.cash; const o = g.offTerms('bakery'); assert(o.bad); assert(!o.name); assert(o.back > 0 && o.back < 20000); g.callOff('bakery'); assert.equal(S.cash, c + o.back); assert.equal(S.shops[0].rep, r); assert.equal(S.deals.bakery.state, 'hidden');
    deal(g); const q = g.callOff('bakery'); assert(q.name); assert(S.shops[0].rep < r, 'without a reason people talk'); assert.equal(g.callOff('bakery'), null); run(g, 10);
  },
  'what you talk about in a meeting is a choice, each only once'() { const g = make(4, 3); deal(g, { state: 'open' }); const L = g.topicsLeft('bakery'); assert.equal(L.length, 3); for (const k of L) assert(g.topic('bakery', k)); assert.equal(g.topicsLeft('bakery').length, 0); assert.equal(g.topic('bakery', 'money'), ''); },
  'an errand has two ways, and the place you chose changes the shop'() { const g = make(4, 3), d = deal(g), S = g.S; assert(g.chooseWay('bakery', 'lot', 'corner')); assert(!g.chooseWay('bakery', 'lot', 'side')); d.steps = { lot: 1, supply: 1, permit: 1 }; d.build = 0; g.openNow('bakery'); const s = g.shop('bakery'); assert.equal(s.spot, 'corner'); assert(g.spotOf(s) > 1); assert(!S.deals.bakery.topics); },
  'after going broke, each way back helps for four weeks'() { for (const k of ['sister', 'cart', 'coupons']) { const g = make(4, 2), S = g.S; S.cash = 3000; assert(g.restart(k)); assert(g.helped(k)); assert.equal(S.cash, k === 'coupons' ? 9000 : 3000); run(g, 30); assert(!g.S.again || g.S.day <= g.S.again.until, k); } },
  'regulars come by, talk three times, and then stay friends'() {
    const g = make(4, 1), S = g.S; let met = 0; const to = 90; while (S.day < to) { if (S.events.length) { const e = S.events[0]; if (e.type === 'reg') { assert(g.reply(e, met % 2)); assert.equal(g.reply(e, 0), '', 'one reply'); met++; } S.events.shift(); continue; } if (g.guestHere()) g.meetGuest(); if (S.evening) { S.health = 90; S.habit = { k: 'shop', id: 'stand' }; S.cash = Math.max(S.cash, 5000); g.goOn(); } g.tick(.1); }
    assert(met > 10 && met < 45, 'talks: ' + met); assert(g.friendsOf().length > 1); assert(g.liked() > 1 && g.liked() <= 1.081); for (const k in Sim.REGULARS) { const r = Sim.REGULARS[k]; assert.equal(r.talks.length, 3); for (const t of r.talks) for (const x of [t[1], t[2]]) assert(x[0] && x[1] && ['give', 'tip', 'rep'].includes(x[2])); }
  },
  'saying hello calms people, and the tips stay small'() {
    const g = make(4, 1), S = g.S; let tips = 0, n = 0; const until = S.day + 3; while (S.day < until) { if (S.events.length) S.events.shift(); if (S.evening) { S.habit = { k: 'shop', id: 'stand' }; g.goOn(); } g.tick(.05); for (const w of g.T.walkers) if (w.st === 'q') { const wait = w.wait, r = g.greet(w); if (r) { n++; tips += r.tip; assert(w.wait <= wait); assert(!g.greet(w), 'only once each'); } } }
    assert(n > 10); assert(tips / 3 <= S.shops[0].price * 2.6, 'tips ' + tips);
  },
  'a bet is only money on the table, and it is always settled'() {
    let w = 0, l = 0; for (const sd of [1, 2, 3, 4]) { const g = make(sd, 1), S = g.S; run(g, 60, () => { S.shops[0].batch = Math.round(g.demand(S.shops[0], S.day + 1, true)); if (S.betEnd) S.betEnd.won ? w++ : l++; if (S.dare) { assert(S.dare.stake <= Math.max(50, S.cash)); assert(S.dare.text && !/undefined|NaN/.test(S.dare.text)); assert(g.takeDare()); assert(!g.takeDare()); } assert(S.paper && !/undefined|NaN/.test(S.paper), S.paper); }); } assert(w + l > 40); assert(w / (w + l) > .3 && w / (w + l) < .75, `${w} won, ${l} lost`);
  },
  'a senior helps the new ones learn, and a small shop can have one'() {
    const g = make(6, 2), S = g.S, s = S.shops[0]; g.hire(S.pool[0].id, 'stand'); run(g, 1); const p = Object.values(S.staff)[0]; assert.equal(g.moveUp(p.id, 'senior'), null, 'not yet'); p.days = 12; p.trained = 1; const w = p.wage; assert(g.moveUp(p.id, 'senior')); assert.equal(p.wage, w + 80); assert.equal(g.seniorOf('stand'), p); assert(!g.ups(p).some(u => u.to === 'senior')); assert.equal(g.ups(p).find(u => u.to === 'head').ok, false);
    const d = g.moveDown(p.id); assert(d.text); assert.equal(p.wage, w); assert(!g.seniorOf('stand')); assert(g.moveDown(p.id).no);
  },
  'raises stay, bonuses are paid once, and neither changes who steals'() {
    const g = make(6, 2), S = g.S, s = S.shops[0]; g.hire(S.pool[0].id, 'stand'); run(g, 1); const p = Object.values(S.staff)[0]; p.honest = false; const grip = g.grip(p, s), w = p.wage, c = S.cash; assert(g.raiseBy(p.id, w + 50)); assert.equal(p.wage, w + 50); assert(!g.raiseBy(p.id, w)); assert.equal(S.cash, c, 'a raise costs later');
    assert(g.reward(p.id, 'week')); assert.equal(S.cash, c - (w + 50) * 7); assert(!g.reward(p.id, 'week')); assert(!g.reward(p.id, 'day')); assert(g.pace(p.id) < g.pace(p.id, p.keen = 0)); assert.equal(g.grip(p, s), grip); assert.equal(p.honest, false); S.day += 15; assert(g.rewardTeam('stand')); assert(!g.rewardTeam('stand'));
  },
  'people in the office get offers, and can be paid to stay'() { const g = make(6, 2), S = g.S; S.office.accountant = Object.assign(g.applicant(), { role: 'accountant', wage: 700, days: 60, hired: 1 }); S.day = 90; g.rnd = () => 0; g.officeAsk(); const e = S.events.find(x => x.type === 'offask'); assert(e && e.want > 700); g.answerOffice(e, true); assert.equal(S.office.accountant.wage, e.want); g.officeAsk(); assert(!S.events.some(x => x.type === 'offask'), 'not again at once'); assert(g.reward('o:accountant', 'day')); assert(g.usualPay(S.office.accountant)[0] < g.usualPay(S.office.accountant)[1]); },
  'an old save without any of this still plays'() { const g = make(4, 6), o = JSON.parse(JSON.stringify(g.S)); for (const k of ['reg', 'dare', 'bet', 'betEnd', 'duel', 'race', 'paper', 'again', 'placed', 'nextDare', 'nextReg']) delete o[k]; for (const s of o.shops) for (const k of ['ads', 'fests', 'told', 'promoLog', 'spot']) delete s[k]; const h = new Sim(o, 5); run(h, 5); h.whyDay(); h.advertise('stand', 'flyers'); run(h, 2); },
};
let bad = 0; for (const k in T) { if (process.argv[2] && !k.includes(process.argv[2])) continue; try { T[k](); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + '\n     ' + e.stack.split('\n').slice(0, 3).join('\n     ')); } } process.exit(bad ? 1 : 0);
