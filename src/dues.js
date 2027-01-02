// What has to be paid, and when: taxes, salaries, loans, the supplier. It only looks and warns. It never moves money. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const QUARTER = 84, FREE = 200000; // tax days are twelve weeks apart, and this much profit is free
  const LOAN = { 56: '5-6 lender', family: 'Ate Liza, your sister', bank: 'The bank', firm: 'Company loan', dollar: 'Dollar loan', plan: 'Court plan', taxp: 'Tax in parts' };
  const add = {
    loanName(l) { return LOAN[l.kind] || 'Loan'; },
    taxPage() { // the sum, line by line, as it stands today
      const S = this.S, t = this.taxParts(), a = Math.min(1, this.power('accountant')), sloppy = this.recs() < 2, sum = t.sales + t.profit, due = this.taxDue(), left = Math.max(0, S.taxDay - S.day), gone = Math.max(1, QUARTER - left);
      const all = Math.round(due + (due / gone) * left); return { sales: S.qSales, rate: .03 - .01 * a, fromSales: Math.round(t.sales), profit: Math.round(S.qProfit), over: Math.max(0, Math.round(S.qProfit - FREE)), prate: .2 - .05 * a, fromProfit: Math.round(t.profit), extra: sloppy ? Math.round(sum * .25) : 0, due, all, left, gone, day: S.taxDay, aside: Math.round(all / QUARTER) };
    },
    taxToday() { // what today adds to the tax: { today, sofar, day }. It is a hint, no money moves. 0 on the evening the tax was paid
      const S = this.S, l = S.ledger[S.ledger.length - 1], sofar = this.taxDue(); if (!l || l.day !== S.day || S.day < 1 || l.tax) return { today: 0, sofar, day: S.taxDay }; const q = [S.qSales, S.qProfit];
      S.qSales = Math.max(0, q[0] - (l.sales || 0)); S.qProfit = q[1] - this.constructor.profit(l); const before = this.taxDue(); [S.qSales, S.qProfit] = q; return { today: Math.max(0, sofar - before), sofar, day: S.taxDay };
    },
    taxBooks() { // the records that end the extra quarter: a daily cash count in the shops that make up three quarters of the business, the biggest first. { L: shops, cost, saves: by tax day }
      if (this.recs() > 1) return null; const w = s => this.worth0(s), all = this.S.shops.reduce((a, s) => a + w(s), 0), L = []; let have = this.S.shops.filter(s => (s.rec || 0) > 1).reduce((a, s) => a + w(s), 0);
      for (const s of this.S.shops.filter(s => (s.rec || 0) < 2).sort((a, b) => w(b) - w(a))) { if (have >= all * .75 - 1) break; L.push(s); have += w(s); }
      let cost = 0; for (const s of L) for (let n = (s.rec || 0) + 1; n < 3; n++) cost += this.recCost(s, n); return { L, cost, saves: Math.round(this.taxPage().all * .2) };
    },
    buyTaxBooks() { const b = this.taxBooks(); if (!b || !b.L.length || this.S.cash < b.cost) return 0; for (const s of b.L) while ((s.rec || 0) < 2 && this.buyRecords(s.id)); return b.L.length; },
    owing() { // who still has to pay you: [{ s, who, amt, day }], the next one first. Sales that count, but are not in your hand yet
      return this.S.shops.filter(s => s.owed > 0 && s.creditDays).map(s => ({ s, who: D.TYPES[s.type].payer || 'Your customers', amt: Math.round(s.owed), day: Math.max(s.payDay, this.S.day + (this.S.evening ? 1 : 0)) })).sort((a, b) => a.day - b.day);
    },
    coming(day, early) { return this.owing().reduce((a, x) => a + (x.day < day || !early && x.day === day ? x.amt : 0), 0); }, // already sold, and paid to you by that day. early: before that day begins
    slowPay(type) { // a business whose customers pay later. down: at first your money falls, even on good days
      const t = D.TYPES[type]; return t.creditDays ? { who: t.payer, share: t.creditShare || 1, days: t.creditDays, down: (t.creditShare || 1) * t.price > (t.price - t.cost) * .75 } : null;
    },
    payToday() { const l = this.S.ledger[this.S.ledger.length - 1] || {}, sofar = Math.round(this.payroll()); return { today: l.day === this.S.day ? Math.round(l.kept || 0) : 0, sofar, day: sofar ? this.nextPay() : 0 }; }, // salaries your people earned and you have not paid yet. Every peso is a cost once, on the day it was worked, and leaves your hand once, on payday
    cashDay() { // from what you kept today to what your money really did: { kept, cash, L: [[key, amount]] }
      const S = this.S, l = S.ledger[S.ledger.length - 1]; if (S.dawn === undefined || !l || l.day !== S.day) return null; const kept = Math.round(this.constructor.profit(l)), cash = Math.round(S.cash - S.dawn), v = (...k) => Math.round(k.reduce((a, x) => a + (l[x] || 0), 0));
      const L = [['later', v('later')], ['got', v('got')], ['wait', v('kept')], ['paid', v('paid')], ['tab', v('ontab', 'tabpaid')], ['jar', v('jar')], ['adv', v('adv')], ['build', v('build')], ['invest', v('invest')], ['loan', v('loanIn', 'loanOut')], ['owners', v('raise', 'divi', 'sold')]]; L.push(['rest', cash - kept - L.reduce((a, x) => a + x[1], 0)]); return { kept, cash, L: L.filter(x => Math.abs(x[1]) > 19) };
    },
    dues() { // [{k, name, day, amt, left, need: together with everything before it, short}], the next one first
      const S = this.S, L = [], put = (k, name, day, amt, x) => { if (amt >= 1 && day >= S.day) L.push({ k, name, day, amt: Math.round(amt), left: day - S.day, ...x }); };
      if (this.payees().length) put('pay', 'Salaries', this.nextPay(), this.payGuess()); const t = this.taxPage(), px = S.split === S.taxDay && S.flow ? this.partsFor('tax') : null; put('tax', px ? 'Tax, part 1 of 4' : 'Tax', S.taxDay, px ? px.each : t.all);
      for (const l of S.loans) { if (l.kind === '56') { put('56', LOAN[56], S.day + 1, l.pay, { every: 1 }); continue; } if (l.kind === 'taxp') { put('parts', `Tax, part ${this.partNo(l)} of 4`, l.next, Math.min(l.pay, l.left), { kind: l.kind }); continue; } put('loan', LOAN[l.kind] || 'Loan', l.next, Math.min(l.pay || l.left, l.left), { kind: l.kind }); if (l.due) put('all', `${LOAN[l.kind]}: all of it`, l.due, l.left, { kind: l.kind }); if (l.call) put('back', `${LOAN[l.kind]} wants money back`, l.call.day, l.call.amt, { kind: l.kind }); }
      if (S.tab) put('tab', 'Your supplier', S.tab.due, S.tab.owe);
      if (Object.keys(S.staff).length) for (let d = S.day + 1; d < S.day + 60; d++) { const x = D.date(d); if (x.m === 11 && x.d === 20) { put('bonus', '13th month pay', d, this.bonusDue()); break; } }
      L.sort((a, b) => a.day - b.day); let sum = 0, jar = S.flow ? this.jarIn() : 0, out = 0; for (const x of L) { if (jar > 0 && (x.k === 'tax' || x.k === 'parts')) { x.jar = Math.min(jar, x.amt); jar -= x.jar; out += x.jar; } sum += x.amt; x.need = sum; x.come = this.coming(x.day, x.k !== 'pay') + out; x.short = x.left < 15 && !(x.jar >= x.amt) && S.cash + x.come < sum; } /* further away there is time to earn it */ return L;
    },
    dueNight() { // one card at most: the first time you meet a kind of due, and later only when the money is not there
      const S = this.S; if (this.learning() || S.events.some(e => e.type === 'soon')) return; const T = S.dueTold = S.dueTold || {};
      for (const x of this.dues()) { const far = x.k === 'tax' || x.k === 'pay' && this.hdPayer() ? 7 : x.k === 'parts' ? 2 : x.k === '56' ? 0 : 3; /* somebody who counts sees it a week before */ if (x.left > far || x.left < 1) continue; const old = T[x.k + (x.kind || '')], first = !old && this.few(), last = x.k === 'tax' && x.left < 3 && old && old[0] === x.day && old[1] > 2; if (old && old[0] === x.day && !last) continue; if (!first && !(S.cash + x.come < x.need)) continue; T[x.k + (x.kind || '')] = [x.day, x.left]; S.events.push({ type: 'soon', k: x.k, kind: x.kind, day: x.day, first }); return; }
    },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
