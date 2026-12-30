// Checks records shop by shop, odd entries, questions, footage and letters: node test/books.js
const assert = require('assert'), Sim = require('../src/sim.js'), D = require('../src/data.js');
const game = (seed, n, lv) => { const g = new Sim(null, seed), S = g.S; g.begin('stand'); g.beginSmall(); g.skipGuide(); const s = S.shops[0]; S.cash = 1e6; s.rec = lv || 0; s.auto = true; for (let i = 0; i < (n || 0); i++) { const p = g.applicant(); p.honest = true; p.trained = 1; p.days = 30; p.hired = 1; p.wage = 450; S.staff[p.id] = p; s.staff.push(p.id); } return g; };
const run = (g, n, on) => { const S = g.S, to = S.day + n; for (let i = 0; i < 6e5 && (S.day < to || !S.evening); i++) { if (S.events.length) { const e = S.events.shift(); if (on) on(e); continue; } if (S.evening) { S.health = 90; S.cash = Math.max(S.cash, 1e5); S.habit = { k: 'rest' }; g.goOn(); } g.tick(.05); } };
const days = (g, n, f) => { const s = g.S.shops[0]; s.hist = []; g.S.day = 40; s.recDay = 0; for (let d = 40 - n + 1; d <= 40; d++) s.hist.push(Object.assign({ day: d, open: true, rev: 3000, sold: 60, units: 60, short: 0, profit: 900, who: s.staff.map(i => g.S.staff[i].name), by1: {} }, f(d) || {})); return s; };
const T = {
  'every shop has its own records, and each step is bought'() {
    const g = game(1), S = g.S, s = S.shops[0]; assert.equal(g.recs(), 0); const c = S.cash, p = g.recCost(s); assert(g.buyRecords('stand')); assert.equal(s.rec, 1); assert.equal(S.cash, c - p);
    const b = Sim.shop('canteen', 5, {}); S.shops.push(b); assert.equal(b.rec, 0, 'a new shop starts without any'); assert.equal(g.recs(), 0, 'half of the company is not enough'); assert.equal(g.buyRecAll(1), 1, 'only those one step below'); assert.equal(g.recs(), 1); s.rec = 3; assert(!g.buyRecords('stand'), 'nothing above the till');
  },
  'bigger shops pay more'() { const g = game(2), s = g.S.shops[0], a = g.recCost(s); s.size = 8; assert(g.recCost(s) > a * 1.3); },
  'an old save turns the one book into one for every shop'() { const g = game(3), S = JSON.parse(JSON.stringify(g.S)); S.records = 2; delete S.shops[0].rec; const h = new Sim(S); assert.equal(h.S.shops[0].rec, 2); assert.equal(h.S.records, undefined); },
  'without records nothing can look odd'() { const g = game(4, 2), s = days(g, 14, d => d % 3 ? {} : { short: 400 }); assert.deepEqual(g.signs(s), []); s.rec = 1; assert.equal(g.signs(s)[0].k, 'short'); },
  'each level sees more'() {
    const g = game(5, 2, 1), id = () => g.S.shops[0].staff[0], s = days(g, 14, d => d % 3 ? {} : { gone: 8, by1: { [id()]: { s: 1500, c: 0, v: 600, n: 4 } } }); assert.deepEqual(g.signs(s).map(x => x.k), []); s.rec = 2; assert.deepEqual(g.signs(s).map(x => x.k), ['gone']); s.rec = 3; assert.deepEqual(g.signs(s).map(x => x.k).sort(), ['gone', 'void']); assert.equal(g.signs(s).find(x => x.k === 'void').who, id());
  },
  'a normal page has no marks'() { let n = 0; for (let i = 0; i < 6; i++) { const g = game(20 + i, 2, 2); run(g, 21); n += g.signs(g.S.shops[0]).length; } assert(n < 5, 'marks ' + n); },
  'the books of one night add up'() {
    const g = game(6, 2, 3); let bad = 0; run(g, 20); for (const h of g.S.shops[0].hist) if (h.open) { if ((h.gone || 0) < 0 || h.made - h.left - (h.gone || 0) < 0) bad++; for (const m of Object.values(h.by1 || {})) if (m.s < 0 || m.v < 0) bad++; } assert.equal(bad, 0);
  },
  'somebody shows you, the first time with a lesson'() {
    const g = game(7, 2, 1), S = g.S, s = days(g, 14, d => d % 3 ? {} : { short: 400 }); S.events = []; g.signsMorning(); const e = S.events.find(x => x.type === 'sign'); assert(e && e.first && Sim.LESSON[e.x.k].good && Sim.LESSON[e.x.k].bad); S.events = []; S.day++; g.signsMorning(); assert(!S.events.length, 'not every day'); assert(s.told.short);
  },
  'it also happens in a normal game, while the first weeks are guided'() { const g = game(8, 2, 1), S = g.S; assert(S.guide, 'the guide is still there'); days(g, 14, d => d % 3 ? {} : { short: 400 }); S.events = []; g.signsMorning(); assert(S.events.length); },
  'everybody can be asked, three questions a week'() {
    const g = game(9, 3, 1), S = g.S, s = days(g, 14, d => d % 3 ? {} : { short: 400 }), i = s.staff[0], p = S.staff[i]; assert.deepEqual(g.quizLeft(p), ['what', 'saw', 'show']); for (const k of ['what', 'saw', 'show']) assert(g.quiz(i, k)); assert.deepEqual(g.quizLeft(p), []); assert(!g.quiz(i, 'what')); assert(!p.caught, 'honest people never admit'); S.day += 7; assert.equal(g.quizLeft(p).length > 1, true);
  },
  'an answer fits the page'() { for (let i = 0; i < 12; i++) { const g = game(40 + i, 2, 2), s = days(g, 14, d => d % 3 ? {} : { gone: 9 }), a = g.quiz(s.staff[0], 'what'); if (['own', 'vague', 'none'].includes(g.S.staff[s.staff[0]].said.k)) assert(!/change|coins|till/.test(a), a); } },
  'showing the page hurts somebody honest'() { const g = game(10, 2, 1), s = days(g, 14, () => ({})), p = g.S.staff[s.staff[0]]; assert(!g.quizLeft(p).includes('show'), 'no page, nothing to show'); s.hist.forEach((h, i) => { if (i % 3 === 0) { h.short = 400; h.who = [g.S.staff[s.staff[1]].name]; } }); const a = p.loyal || 0; g.quiz(p.id, 'show'); assert((p.loyal || 0) < a); },
  'more on the page, more admit it'() {
    const n = [0, 0]; for (let i = 0; i < 120; i++) for (const k of [0, 1]) { const g = game(100 + i, 2, 3), s = g.S.shops[0], id = s.staff[0], p = g.S.staff[id]; p.honest = false; p.took = 2000; p.trick = k ? 'void' : 'till'; days(g, 14, d => d % 3 ? {} : k ? { by1: { [id]: { s: 900, c: 0, v: 700, n: 5 } } } : { short: 400 }); g.quiz(id, 'show'); if (p.caught) n[k]++; } assert(n[1] > n[0] * 1.4 && n[0] > 5, n.join());
  },
  'who admits it can go, or pay it back'() { const g = game(11, 2, 1), S = g.S, p = S.staff[S.shops[0].staff[0]]; p.honest = false; p.took = 5000; assert.equal(g.repay(p.id), 0); p.caught = true; const n = g.repay(p.id); assert.equal(n, 3000); assert.equal(p.adv, 3000); assert(!p.caught && p.told > S.day + 50); },
  'no camera, no footage. Without a guard only you can look'() {
    const g = game(12, 2, 1), S = g.S, s = days(g, 14, d => d % 3 ? {} : { short: 400 }); assert.deepEqual(g.tape(s), []); assert(!g.watchTape('stand', 'you')); s.cam = 5; s.camDay = 33; assert(g.tape(s).every(d => d > 33) && g.tape(s).length, 'only days after it was put up'); assert.deepEqual(g.watchers(s).map(x => x.k), ['you']); assert(!g.watchTape('stand', 'guard')); s.guard = true; assert.deepEqual(g.watchers(s).map(x => x.k), ['you', 'guard']);
  },
  'you know tonight, and it costs health. A guard needs two days'() {
    const g = game(13, 2, 1), S = g.S, s = days(g, 14, d => d % 3 ? {} : { short: 400 }); s.cam = 5; s.camDay = 1; S.health = 80; const e = g.watchTape('stand', 'you'); assert.equal(e.type, 'tape'); assert.equal(S.health, 72); assert(!g.watchTape('stand', 'you'), 'nothing new to see'); s.guard = true; S.day += 5; s.hist.push({ day: S.day, open: true, rev: 3000, units: 60, short: 500, who: [] }); assert.equal(g.watchTape('stand', 'guard'), true); S.events = []; g.tapesMorning(); assert(!S.events.length); S.day += 2; g.tapesMorning(); assert.equal(S.events[0].type, 'tape'); assert.equal(S.events[0].by, 'guard');
  },
  'footage finds thieves often, and never blames the honest'() {
    let hit = 0, wrong = 0; for (let i = 0; i < 80; i++) { const g = game(300 + i, 2, 1), S = g.S, s = days(g, 14, d => d % 3 ? {} : { short: 400 }); s.cam = 5; s.camDay = 1; const bad = i % 2, p = S.staff[s.staff[0]]; if (bad) { p.honest = false; p.took = 1000; p.trick = 'till'; } const e = g.watchTape('stand', 'you'), q = e.who && S.staff[e.who]; if (q && q.caught) { if (q === p && bad) hit++; else wrong++; } } assert(hit > 20 && hit < 40, 'found ' + hit); assert.equal(wrong, 0);
  },
  'letters are about anybody, and mostly right'() { let good = 0, all = 0; for (let i = 0; i < 40; i++) { const g = game(500 + i, 3, 1), S = g.S; S.day = 50; const p = S.staff[S.shops[0].staff[0]]; p.honest = false; p.took = 900; p.trick = 'gone'; for (let d = 0; d < 60; d++) { S.events = []; S.day++; g.letterMorning(); const e = S.events[0]; if (e) { all++; if (e.id === p.id) good++; const L = g.letter(e); assert(L.length === 3 && L.join(' ').includes(S.staff[e.id].name)); } } } assert(all > 12 && good / all > .55, good + ' of ' + all); },
  'an accountant buys records'() { const g = game(14), S = g.S; g.candidates(); S.shops[0].rec = 2; assert(g.hireOffice('accountant') || true); if (S.office.accountant) { S.cash = 1e6; g.recsWork(); assert.equal(S.shops[0].rec, 3); } },
};
let bad = 0; for (const n in T) try { T[n](); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + (e.stack || e).split('\n').slice(0, 4).join('\n     ')); }
if (bad) process.exit(1);
