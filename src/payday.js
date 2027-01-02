// When the money for salaries is not there: who would lend it, and moving payday by up to a week. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const add = {
    lenders(gap) { // everybody who could lend today: [{ k, amts: [{ a, back, day, days, till, enough }], no }]. no: why not
      const S = this.S, has = k => S.loans.some(l => l.kind === k), L = [], fam = has('family') ? 'You still owe her from the last time.' : S.famLate ? 'She will not lend again. The last time you paid late.' : '';
      const put = (k, no, amts) => L.push({ k, no, amts: no ? [] : amts.map(x => ({ ...x, enough: x.a >= gap })) });
      put('family', fam, [{ a: 12000, back: 12000, till: S.day + 42 }]);
      put('56', has('56') ? 'You still pay back the last one.' : S.shield ? 'Nobody else lends to a company under court protection.' : '', [5000, 10000, 20000].map(a => ({ a, back: a * 1.2, day: a / 25, days: 30 })));
      if (S.ch > 1) for (const k of ['firm', 'dollar']) { if (k === 'dollar' && S.ch < 3) continue; const o = !S.shield && this.firmOffer(k), r = this.interest(k === 'dollar' ? .005 : .012); put(k, has(k) ? 'You have one already.' : o ? '' : S.slump ? 'Not in hard times.' : 'Not with these numbers and records.', (o || []).map(a => ({ a, back: Math.round(a * (1 + r * 12)), day: Math.round(a * r), days: 28, till: S.day + 336 }))); }
      if (!has('bank') && !S.shield) put('bank', S.bankOk ? 'wait' : this.recs() < 2 || S.day <= 30 ? 'books' : 'slow', []);
      const all = L.flatMap(x => x.amts.filter(q => q.enough)).sort((a, b) => a.back - a.a - (b.back - b.a) || a.a - b.a); if (all[0]) all[0].best = true; return L;
    },
    borrowFrom(k, a) { return k === 'firm' || k === 'dollar' ? this.borrowFirm(k, a) : this.borrow(k, a); },
    cashBy(day) { // a guess: your money that evening, before salaries, if business stays as it was
      const S = this.S, L = S.ledger.slice(-7), n = day - S.day, flow = L.reduce((a, l) => a + this.constructor.profit(l) - (l.wages || 0) - (l.interest || 0) - (l.tax || 0) + (l.later || 0), 0) / Math.max(1, L.length); /* sales that are paid later are not money yet */
      return Math.round(S.cash + this.coming(day) + flow * n - this.dues().filter(x => x.k !== 'pay' && x.day <= day).reduce((a, x) => a + (x.amt - (x.jar || 0)) * (x.every ? n : 1), 0));
    },
    payDates() { // the days you can move payday to. ok: probably enough by then
      const S = this.S, out = []; for (let i = 1; i < 8; i++) { const day = S.day + i, need = Math.round(this.payGuess(day)), have = this.cashBy(day); out.push({ day, n: i, need, have, ok: have >= need }); } const f = out.find(x => x.ok); if (f) f.first = true; return out;
    },
    mayPutOff() { return !this.S.payLate && this.S.events.some(e => e.type === 'payday' && !e.late) && this.S.cash < this.payroll(); }, // only when you are short, and only once for each payday
    putOff(n) { // telling people a date is much better than not paying. But every day costs trust, and doing it every time costs more
      const S = this.S; if (!this.mayPutOff() || !(n >= 1 && n <= 7)) return false; S.payRow = (S.payRow || 0) + 1; const k = (.08 + .04 * n) * (1 + .5 * (S.payRow - 1));
      for (const p of this.payees()) if (this.slip(p).due) { this.warm(p, -k); p.put = 1; } S.payLate = { day: S.day + n, from: S.day }; S.events = S.events.filter(e => e.type !== 'payday'); return true;
    },
    salaryDay(d) { const L = this.S.payLate; return D.isPayday(d) && !(L && L.from === d) || !!L && L.day === d; },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
