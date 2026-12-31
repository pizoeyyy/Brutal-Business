// What has to be paid, and when: taxes, salaries, loans, the supplier. It only looks and warns. It never moves money. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const QUARTER = 84, FREE = 200000; // tax days are twelve weeks apart, and this much profit is free
  const LOAN = { 56: '5-6 lender', family: 'Ate Liza, your sister', bank: 'The bank', firm: 'Company loan', dollar: 'Dollar loan', plan: 'Court plan' };
  const add = {
    taxPage() { // the sum, line by line, as it stands today
      const S = this.S, t = this.taxParts(), a = Math.min(1, this.power('accountant')), sloppy = this.recs() < 2, sum = t.sales + t.profit, due = this.taxDue(), left = Math.max(0, S.taxDay - S.day), gone = Math.max(1, QUARTER - left);
      const all = Math.round(due + (due / gone) * left); return { sales: S.qSales, rate: .03 - .01 * a, fromSales: Math.round(t.sales), profit: Math.round(S.qProfit), over: Math.max(0, Math.round(S.qProfit - FREE)), prate: .2 - .05 * a, fromProfit: Math.round(t.profit), extra: sloppy ? Math.round(sum * .25) : 0, due, all, left, gone, day: S.taxDay, aside: Math.round(all / QUARTER) };
    },
    dues() { // [{k, name, day, amt, left, need: together with everything before it, short}], the next one first
      const S = this.S, L = [], put = (k, name, day, amt, x) => { if (amt >= 1 && day >= S.day) L.push({ k, name, day, amt: Math.round(amt), left: day - S.day, ...x }); };
      if (this.payees().length) put('pay', 'Salaries', this.nextPay(), this.payGuess()); const t = this.taxPage(); put('tax', 'Tax', S.taxDay, t.all);
      for (const l of S.loans) { if (l.kind === '56') { put('56', LOAN[56], S.day + 1, l.pay, { every: 1 }); continue; } put('loan', LOAN[l.kind] || 'Loan', l.next, Math.min(l.pay || l.left, l.left), { kind: l.kind }); if (l.due) put('all', `${LOAN[l.kind]}: all of it`, l.due, l.left, { kind: l.kind }); if (l.call) put('back', `${LOAN[l.kind]} wants money back`, l.call.day, l.call.amt, { kind: l.kind }); }
      if (S.tab) put('tab', 'Your supplier', S.tab.due, S.tab.owe);
      if (Object.keys(S.staff).length) for (let d = S.day + 1; d < S.day + 60; d++) { const x = D.date(d); if (x.m === 11 && x.d === 20) { put('bonus', '13th month pay', d, this.bonusDue()); break; } }
      L.sort((a, b) => a.day - b.day); let sum = 0; for (const x of L) { sum += x.amt; x.need = sum; x.short = x.left < 15 && S.cash < sum; } /* further away there is time to earn it */ return L;
    },
    dueNight() { // one card at most: the first time you meet a kind of due, and later only when the money is not there
      const S = this.S; if (this.learning() || S.events.some(e => e.type === 'soon')) return; const T = S.dueTold = S.dueTold || {};
      for (const x of this.dues()) { const far = x.k === 'tax' ? 7 : x.k === '56' ? 0 : 3; if (x.left > far || x.left < 1) continue; const old = T[x.k + (x.kind || '')], first = !old && this.few(), last = x.k === 'tax' && x.left < 3 && old && old[0] === x.day && old[1] > 2; if (old && old[0] === x.day && !last) continue; if (!first && !(S.cash < x.need)) continue; T[x.k + (x.kind || '')] = [x.day, x.left]; S.events.push({ type: 'soon', k: x.k, kind: x.kind, day: x.day, first }); return; }
    },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
