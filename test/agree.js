// Every page has to tell the same story about a day: one reason, one profit, one amount for tax. node test/agree.js
const assert = require('assert'), Sim = require('../src/sim.js'), D = require('../src/data.js');
const game = (seed, type) => { const g = new Sim(null, seed); g.begin(type || 'stand'); return g; };
const day = g => { const S = g.S, d = S.day; for (let i = 0; i < 9e5 && !(S.evening && S.day > d); i++) { S.events = []; if (S.evening) g.goOn(); g.tick(.05); } };
const about = t => /ran out/.test(t) ? 'soldout' : /line was too long|walked away/.test(t) ? 'long' : /left over/.test(t) ? 'left' : '';
const T = {
  'the newspaper and the report name the same reason'() {
    const seen = {}; let n = 0;
    for (let seed = 1; seed < 9; seed++) for (const batch of [40, 95, 170]) {
      const g = game(seed), S = g.S, s = S.shops[0]; s.auto = false;
      for (let i = 0; i < 5; i++) {
        s.batch = batch; S.cash = 5e4; S.health = 90; g.assign(S.day + 1, { k: 'shop', id: 'stand' }); if (!S.evening && i) continue; day(g); const h = s.hist[s.hist.length - 1]; if (!h || !h.open) continue;
        const main = g.mainLoss(s, h), first = g.shopWhy(s).find(x => ['soldout', 'long', 'left'].includes(x.k)), said = about(g.lesson(s).text.split(/ Another | And \d/)[0]);
        if (first && first.amt > 100) assert.equal(first.k, main, `seed ${seed}, day ${h.day}`);
        if (said && !/This time only/.test(g.lesson(s).text)) { assert.equal(said, main, g.lesson(s).text); seen[said] = 1; n++; }
      }
    }
    assert(n > 40, `only ${n} days were compared`); assert.deepEqual(Object.keys(seen).sort(), ['left', 'long', 'soldout']);
  },
  'a slow line is not called selling out, even when nothing is left'() {
    const g = game(3), s = g.S.shops[0]; g.S.day = 3; const h = { day: 3, open: true, owner: true, price: 45, sold: 87, units: 95, made: 95, want: 152, lost: 57, left: 0, rev: 4275, profit: 1595, why: { long: 48, soldout: 9 } }; s.hist = [h];
    assert.equal(g.mainLoss(s, h), 'long'); assert.match(g.lesson(s).text, /48 people left because the line was too long/); assert.doesNotMatch(g.lesson(s).text, /ran out/); assert.equal(g.shopWhy(s)[0].k, 'long');
    h.why = { long: 30, soldout: 27 }; assert.match(g.lesson(s).text, /^30 people left because the line[^]*Another 27/); h.why = { long: 9, soldout: 48 }; assert.match(g.lesson(s).text, /^You ran out\. 48/);
  },
  'help for a slow line is the same advice everywhere'() {
    const g = game(4), s = g.S.shops[0], line = long => { s.hist = [{ day: g.S.day, open: true, owner: true, price: 45, sold: 90, units: 90, made: 120, want: 90 + long, lost: long, left: 0, rev: 4000, profit: 900, why: { long } }]; return g.shopWhy(s).find(x => x.k === 'long').go[1]; };
    assert.equal(line(10), 'people:pool', 'alone, hands always help'); const q = g.S.pool[0]; g.hire(q.id, 'stand'); assert.equal(line(10), 'shops:stand:gear', 'a salary costs more than ten people'); assert.equal(line(60), g.slotsOf(s) > 1 ? 'people:pool' : 'shops:stand:gear');
  },
  'what to put aside adds up to the tax so far, and moves no money'() {
    const g = game(5), S = g.S; let sum = 0; for (let i = 0; i < 12; i++) { S.cash = 5e4; S.health = 90; g.assign(S.day + 1, { k: 'shop', id: 'stand' }); day(g); if (i === 0) sum = g.taxDue() - g.taxToday().today; const c = S.cash, q = [S.qSales, S.qProfit], x = g.taxToday(); sum += x.today; assert.equal(S.cash, c); assert.deepEqual([S.qSales, S.qProfit], q); assert.equal(x.sofar, g.taxDue()); assert.equal(x.day, S.taxDay); }
    assert(Math.abs(sum - g.taxDue()) <= 12, `${sum} and ${g.taxDue()}`); assert(g.taxDue() > 100);
  },
  'nothing to put aside on the evening the tax was paid'() { const g = game(6), S = g.S; day(g); S.ledger[S.ledger.length - 1].tax = -900; assert.equal(g.taxToday().today, 0); },
  'the right records end the extra quarter, for the price on the button'() {
    const g = game(7), S = g.S, s = S.shops[0]; S.cash = 5e4; day(g); day(g); const b = g.taxBooks(), was = g.taxPage(); assert(was.extra > 0); assert.deepEqual(b.L.map(x => x.id), ['stand']); assert(b.cost >= 3500);
    S.cash = b.cost - 1; assert.equal(g.buyTaxBooks(), 0); assert.equal(s.rec || 0, 0); S.cash = b.cost + 1000; assert.equal(g.buyTaxBooks(), 1); assert.equal(Math.round(S.cash), 1000); assert.equal(s.rec, 2);
    const now = g.taxPage(); assert.equal(now.extra, 0); assert(Math.abs(was.all - b.saves - now.all) < was.all * .01, `${was.all} ${b.saves} ${now.all}`); assert.equal(g.taxBooks(), null);
  },
  'with a notebook only the next step is paid, and small shops may wait'() {
    const g = game(8), S = g.S, s = S.shops[0]; S.cash = 9e5; day(g); s.rec = 1; assert.equal(g.taxBooks().cost, g.recCost(s, 2));
    const id = Object.keys(S.deals)[0]; S.shops.push(Sim.shop(id, S.day, {}, id)); const b = g.taxBooks(); assert(b.L.length >= 1 && b.L.length <= 2); g.buyTaxBooks(); assert(g.recs() > 1, 'enough for the tax office'); assert.equal(g.taxPage().extra, 0);
  },
};
let bad = 0; for (const n in T) try { T[n](); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message.slice(0, 400)); } process.exit(bad ? 1 : 0);
