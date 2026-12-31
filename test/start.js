// Checks the guided first weeks, and the people who work for you: node test/start.js
const Sim = require('../src/sim.js'), D = require('../src/data.js'), assert = require('assert');
const small = (seed, type = 'stand') => { const g = new Sim(null, seed || 4); g.begin(type); g.beginSmall(); return g; };
const run = (g, to, each) => { const S = g.S; let n = 0; while (S.day < to) { if (++n > 2e5) throw new Error('stuck'); if (S.events.length) { S.events.shift(); continue; } if (S.evening) { if (each) each(g); g.goOn(); } g.tick(.1); } };
const T = {
  'it starts the evening before, and nothing is bought yet'() { for (const k in D.START) { const g = small(3, k), S = g.S; assert(S.evening && S.day === 0); assert.equal(S.cash, D.CAPITAL - D.START[k].cost); assert(!S.ledger.length); assert(g.learning()); g.goOn(); while (S.day < 1) g.tick(.1); assert(g.T.shops.stand.open, k); } },
  'every first business gets through all steps, even without doing anything'() { for (const k in D.START) { const g = small(5, k); let at = g.S.guide.at; run(g, 34, () => { assert(g.S.guide.at >= at); at = g.S.guide.at; }); assert(!g.learning(), k); assert(g.S.guide.over < 34); } },
  'nobody calls and nothing strange happens while you learn'() { const g = small(6); while (g.learning() && g.S.day < 40) { for (const e of g.S.events) assert(!['call', 'story'].includes(e.type), e.type); if (g.S.events.length) g.S.events.shift(); else { if (g.S.evening) g.goOn(); g.tick(.1); } } assert(Object.values(g.S.deals).every(d => d.state === 'hidden')); g.openAll(); let calls = 0; const to = g.S.day + 14; while (g.S.day < to) { if (g.S.events.length) { if (g.S.events.shift().type === 'call') calls++; continue; } if (g.S.evening) g.goOn(); g.tick(.1); } assert(calls > 0, 'an old save, with everything open: the phone rings'); },
  'thinking pays: listening to the news beats always making the same'() {
    const play = how => { let sum = 0; for (let seed = 1; seed < 16; seed++) { const g = small(seed), S = g.S, s = S.shops[0], t = D.TYPES.stand; let est = 0, k = 1; run(g, 12, () => { const h = s.hist[s.hist.length - 1], w = g.word(S.day + 1), f = w ? w[1] > 1 ? 1.65 : .53 : 1, x = t.wx[g.forecast(S.day + 1)]; if (h) est = est ? est * .5 + h.want / k * .5 : h.want / k; if (how) s.batch = Math.round((est || g.tip0()) * (est ? f * x : 1)); k = f * x; S.health = 80; }); sum += S.cash; } return sum / 15; };
    const lazy = play(false), smart = play(true); assert(smart > lazy * 1.2, Math.round(smart) + ' against ' + Math.round(lazy));
  },
  'the lesson names the biggest thing'() {
    const g = small(2), s = g.S.shops[0]; g.S.day = 3; const h = (x) => { s.hist = [{ open: true, sold: 50, units: 50, want: 50, left: 0, why: {}, rev: 2250, profit: 900, owner: true, ...x }]; return g.lesson(); };
    assert.equal(h({}).stars, 3); assert.match(h({ want: 90, why: { soldout: 40 } }).text, /ran out/); assert.equal(h({ want: 90, why: { soldout: 40 } }).stars, 1); assert.match(h({ left: 30 }).text, /thrown away/); assert.match(h({ want: 60, why: { long: 10 } }).text, /line/);
  },
  'in the day you can make more, sell the rest cheaper, or calm the line'() {
    const g = small(4), S = g.S, s = S.shops[0]; s.batch = 20; g.goOn(); while (!g.moment()) { g.tick(.05); assert(S.t < 50 || S.day < 1); } const m = g.moment(), c = S.cash; assert.equal(m.k, 'topped'); assert(g.seize()); assert.equal(c - S.cash, m.cost); assert(m.cost > m.n * g.unitCost(s) * 1.3); assert(!g.moment() || g.moment().k !== 'topped');
    const q = small(4); q.S.shops[0].batch = 260; q.goOn(); while (!(q.moment() && q.moment().k === 'sale')) { q.tick(.05); assert(q.S.day < 2); } const left = q.T.shops.stand.stock; q.seize(); while (!q.S.evening) q.tick(.05); assert(q.T.shops.stand.stock < left - 5);
  },
  'interviews: two questions, answers stay, thieves sound worse on average'() {
    let good = [0, 0], n = [0, 0]; for (let i = 1; i <= 500; i++) { const g = small(i), p = g.S.pool[0], a = g.interview(p.id, 'till'); assert(a); assert.equal(g.interview(p.id, 'till'), a); assert(g.interview(p.id, 'busy')); assert.equal(g.interview(p.id, 'plans'), ''); const k = p.honest ? 0 : 1; n[k]++; if (Sim.ASK.till.a.good.includes(a)) good[k]++; }
    const h = good[0] / n[0], t = good[1] / n[1]; assert(h > .75 && t < .4 && t > .1, h + ' ' + t);
  },
  'nobody works more than six days in any week'() {
    const g = small(7), S = g.S; g.skipGuide(); S.cash = 1e5; g.hire(S.pool[0].id, 'stand'); g.hire(S.pool[0].id, 'stand'); const [a, b] = Object.values(S.staff); assert.notEqual(a.wd, b.wd); for (let d = 1; d < 50; d++) assert(g.staffOn(S.shops[0], d).length > 0);
    const was = {}; run(g, 30, () => { for (const p of Object.values(S.staff)) (was[p.id] = was[p.id] || []).push(p.days); }); for (const k in was) for (let i = 7; i < was[k].length; i++) assert(was[k][i] - was[k][i - 7] <= 6);
    assert(g.swapDay(a.id, (a.wd + 1) % 7)); assert(!g.swapDay(a.id, (a.wd + 1) % 7), 'not again so soon');
  },
  'leave: yes brings them closer, a hard no is not forgotten'() {
    const g = small(8), S = g.S; g.skipGuide(); g.hire(S.pool[0].id, 'stand'); S.day = 40; const p = Object.values(S.staff)[0]; p.days = 30; let e; for (let i = 0; i < 400 && !e; i++) { S.nextLeave = 0; S.events = []; g.leaveAsk(); e = S.events[0]; } assert.equal(e.type, 'leave'); const l = p.loyal || 0, c = S.cash; g.giveLeave(e, 2); assert(p.loyal > l && c - S.cash === p.wage * e.n); assert(!g.staffOn(S.shops[0], e.from).includes(p)); const at = [0, 1, 2, 3, 4, 5, 6].map(i => e.from + e.n + i).find(d => g.dow(d) !== p.wd); assert(g.staffOn(S.shops[0], at).includes(p));
    delete p.free; p.loyal = 0; S.events = [e]; g.giveLeave({ ...e, hard: true }, 0); assert(p.loyal < -1);
  },
  'the price tag stays for the day: cheap overnight and dear after opening does not work'() {
    const day = trick => { let n = 0; for (let i = 1; i < 9; i++) { const g = small(i), S = g.S, s = S.shops[0]; s.batch = 200; s.price = trick ? 25 : 45; g.goOn(); while (S.day < 1) g.tick(.05); if (trick) s.price = 80; while (!S.evening) { S.events = []; g.tick(.1); } n += s.hist[0].rev; assert.equal(s.hist[0].price, trick ? 25 : 45); } return n; }; assert(day(true) < day(false) * 1.3);
  },
  'after hiring, a day away is praised'() { const g = small(5), S = g.S, s = S.shops[0]; S.day = 9; s.hist = [{ open: true, lost: 60, want: 90, units: 30, why: { long: 60 }, profit: 500, rev: 1, sold: 30 }, { open: true, lost: 4, want: 90, units: 86, left: 1, why: { long: 4 }, profit: 1306, rev: 1, sold: 86, owner: false, who: ['Gina'] }]; S.act = { k: 'rest' }; const L = g.lesson(); assert.match(L.free, /Gina made ₱1,306/); assert.match(L.text, /60 people walked away the day before. This time only 4/); },
  'opening day: a name, a crowd, cash in hand, and the numbers next to each other'() {
    for (const [id, day] of [['canteen', 3], ['canteen', 5], ['bakery', 5]]) { const g = small(11), S = g.S; g.skipGuide(); S.day = day; S.cash = 60000; g.hire(S.pool[0].id, 'stand'); S.deals[id] = { state: 'signed', steps: { lot: 1, supply: 1, permit: 1 }, terms: g.termsOf(id), build: 0, paid: true, met: 3 };
      assert(g.openNow(id)); const s = g.shop(id), p = s.party; assert(p.big && p.nth === 2); assert(!g.idle(s, p.day), 'not on a day without customers'); assert.deepEqual(S.plan[p.day], { k: 'shop', id }); const c = S.cash; assert(g.nameShop(id, '  Sunrise   <b>Canteen ', 'taste')); assert.equal(s.name, 'Sunrise <b>Canteen'); assert.equal(c - S.cash, g.wayCost(s, 'taste'));
      const seen = {}; let cash; while (S.day < p.day + 1) { const e = S.events[0]; if (e) { if (e.type === 'ribbon') { seen.ribbon = S.day; cash = S.cash; assert(g.T.shops[id].open); } if (e.type === 'opened') { seen.opened = S.day; assert(e.came > 40 && S.cash > cash + 500, 'paid in cash'); } S.events.shift(); continue; } if (S.evening) g.goOn(); g.tick(.1); }
      assert.equal(seen.ribbon, p.day); assert.equal(seen.opened, p.day); assert(g.buzz(s, p.day) > g.buzz(s, p.day + 2) && g.buzz(s, p.day + 4) === 1); S.day = p.day + 8; assert(!g.inCash(s)); }
  },
  'money is not free: pressing only the green button earns almost nothing, careful guessing earns, and overcharging does not'() {
    const run = (type, wise) => { let sum = 0; for (let k = 1; k <= 30; k++) { const g = small(k, type), S = g.S; let est = 0, was = 1; while (S.day < 30) { if (S.events.length) { S.events.shift(); continue; }
      if (S.evening) { const s = S.shops[0], t = D.TYPES[type], h = s.hist[s.hist.length - 1], w = (g.word(S.day + 1) || [0, 1])[1]; if (h && h.open) { const b = h.want / (t.wx[g.weather(S.day)] * was); est = est ? est * .6 + b * .4 : b; }
        if (wise) s.price = Math.round(t.price * wise); if (wise) s.batch = Math.round((est || t.demand) * t.wx[g.forecast(S.day + 1)] * (w > 1 ? 1.5 : w < 1 ? .5 : 1) / 5) * 5; if (S.health < 20) g.assign(S.day + 1, { k: 'rest' }); was = w; g.goOn(); } g.tick(.1); } sum += S.cash / 30; } return Math.round(sum); };
    // measured over 120 games: a fishball cart on the green button ends at 2.0 to 2.1 times its cash, so 2 was no limit but a coin toss. Guessing well earns 1.65 to 1.72 times as much as that
    for (const type of ['stand', 'fishball']) { const from = D.CAPITAL - D.START[type].cost, a = run(type, false), b = run(type, 1.12), dear = run(type, 1.5); assert(dear < b * .8, `${type}: a price half as high again made ${dear}, a fair one ${b}`); assert(a < from * 2.25, `${type}: doing nothing turned ${from} into ${a}`); assert(b > a * 1.5 && b > from * 2, `${type}: guessing well made ${b}, doing nothing ${a}`); }
  },
  'a warning says how long the money lasts'() { const g = small(1), S = g.S; S.day = 5; S.cash = 3000; S.ledger = [3, 4, 5].map(d => ({ day: d, sales: 500, supplies: -1100 })); assert.deepEqual(g.runway(), { days: 5, lose: 600 }); S.ledger.forEach(l => { l.sales = 2000; }); assert.equal(g.runway(), 0); },
  'the news does not repeat itself, and long lines cost a star'() {
    for (let k = 1; k < 9; k++) { const g = small(k), S = g.S, c = {}; for (S.day = 1; S.day < 24; S.day++) { g.newWord(); if (S.word) c[S.word.k] = (c[S.word.k] || 0) + 1; } assert(Math.max(...Object.values(c)) < 4, JSON.stringify(c)); }
    const g = small(2), s = g.S.shops[0]; g.S.day = 3; s.hist = [{ day: 3, open: true, owner: true, want: 200, sold: 100, units: 100, lost: 90, left: 0, profit: 900, why: { long: 90 } }]; assert(g.lesson().stars < 3); s.hist[0].why = { long: 10 }; assert.equal(g.lesson().stars, 3);
  },
  'big moments get a card: the first day away, and the truth after letting someone go'() {
    const g = small(5), S = g.S; g.skipGuide(); S.cash = 30000; g.hire(S.pool[0].id, 'stand'); const p = Object.values(S.staff)[0]; Object.assign(p, { trained: 1, skill: .9, honest: false, wd: 6 }); const seen = []; S.day = 2; S.plan[3] = S.plan[4] = { k: 'rest' };
    const go = to => { while (S.day < to) { const e = S.events.shift(); if (e) { if (e.type === 'note') seen.push(e.t); continue; } if (S.evening) g.goOn(); g.tick(.1); } }; go(6); assert.equal(seen.filter(x => x === 'It ran without you').length, 1);
    p.took = 500; S.stolen = 500; g.dismiss(p.id); go(16); assert(seen.includes('The till is right again'));
  },
  'who is hired today is paid from tomorrow'() { const g = small(5), S = g.S; g.skipGuide(); g.goOn(); while (S.day < 1) g.tick(.1); g.hire(S.pool[0].id, 'stand'); const p = Object.values(S.staff)[0]; p.wd = 6; while (!S.evening) { S.events = []; g.tick(.1); } assert(!p.due); S.events = []; g.goOn(); while (S.day < 2 || !S.evening) { S.events = []; g.tick(.1); } assert.equal(p.due, p.wage); },
  'bargained terms stay when you check the partner first'() { const g = small(5), S = g.S, id = Object.keys(S.deals)[0]; Object.assign(S.deals[id], { state: 'open', until: 9 }); S.health = 100; for (let i = 0; i < 50 && !g.haggle(id); i++); assert(S.deals[id].better); S.events.push({ type: 'terms', id, better: true }); g.later(id); assert(S.deals[id].better); g.talk(id); S.events = [{}]; g.sign(id, S.deals[id].better); assert(S.deals[id].terms.better && !S.deals[id].better); },
  'an old save keeps everything open, and its people get a free day'() { const g = new Sim(null, 9); g.begin('stand'); g.hire(g.S.pool[0].id, 'stand'); const p = Object.values(g.S.staff)[0]; delete p.wd; const h = new Sim(JSON.parse(JSON.stringify(g.S))); assert(!h.learning() && h.can('help')); h.roster(); assert(Object.values(h.S.staff)[0].wd !== undefined); },
};
let bad = 0; for (const k in T) { try { T[k](); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + '\n     ' + (e.stack || e).split('\n').slice(0, 5).join('\n     ')); } } process.exit(bad ? 1 : 0);
