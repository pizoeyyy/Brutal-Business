// Getting past the big payments: a jar for the tax, paying in four parts, the next 30 days in one sum, and somebody who tells you when a payment leaves too little to cook. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, num = n => Math.round(Math.abs(n)).toLocaleString('en-US');
  const PARTS = 4, EVERY = 10, EXTRA = { tax: .06, family: .05 }, ASK = { tax: 21, family: 14 }, WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const add = {
    // ---- the jar: { on: '' | 'bit' | 'all', n: what is in it, last: [day, put in, wanted] } -------------------------
    jarIn() { return Math.round((this.S.jar || {}).n || 0); },
    jarMove(n) { // from your hand into the jar. Less than 0: out of it
      const S = this.S, J = S.jar = S.jar || { on: '', n: 0 }; n = n < 0 ? -Math.min(J.n, -n) : n; if (!n || n > 0 && S.cash < n) return 0; J.n += n; S.cash -= n; this.note('jar', -n); if (J.n < .5) J.n = 0; return n;
    },
    jarMode(k) { if (!['', 'bit', 'all'].includes(k)) return false; (this.S.jar = this.S.jar || { on: '', n: 0 }).on = k; return true; },
    jarDay(k) { // what one evening puts in, about: k 'bit': what the sales of a day add to the tax. 'all': so much that it is full on tax day
      const x = this.taxPage(), over = this.S.phase !== 'day', left = Math.max(1, x.left + (over ? 0 : 1)); return k === 'all' ? Math.max(0, Math.ceil((x.all - this.jarIn()) / left)) : k === 'bit' ? Math.max(0, Math.round((x.all - x.due) / Math.max(1, x.left)) || x.aside) : 0;
    },
    foodNeed(d) { // the money you must have in the morning to cook as much as you want. Shops that pay in the evening need none
      return Math.round(this.S.shops.reduce((a, s) => { if (!this.makes(s) || this.eveOn(s)) return a; const c = this.costNext(s, d); return a + (c.open ? c.sup * this.firstPart(s) : 0); }, 0));
    },
    tonight() { const S = this.S; return (this.salaryDay(S.day) ? this.payroll() : 0) + this.living() + S.loans.reduce((a, l) => a + (l.next <= S.day && l.kind !== 'taxp' ? Math.min(l.pay || l.left, l.left) : 0), 0) + (S.tab && S.tab.due <= S.day ? S.tab.owe : 0); },
    jarNight() { // after closing, before anything is paid. First what you need tonight and tomorrow morning, then the jar
      const S = this.S, J = S.jar; if (!S.flow) return; if (S.day >= S.taxDay) return this.taxInParts();
      if (!J || !J.on) return; const want = J.on === 'bit' ? Math.round(this.taxToday().today) : this.jarDay('all'), free = Math.floor(S.cash - this.tonight() - this.foodNeed(S.day + 1)), n = Math.max(0, Math.min(want, free)); J.last = [S.day, n > 0 ? this.jarMove(n) : 0, want];
    },
    taxInParts() { // tax day. In parts: you owe it to the tax office from now on. The jar pays first
      const S = this.S, due = this.taxDue(), on = S.split === S.taxDay && due > 999; delete S.split; let now = due;
      if (on) { const tot = Math.round(due * (1 + EXTRA.tax)); S.loans.push({ kind: 'taxp', amt: due, tot, left: tot, pay: Math.ceil(tot / PARTS), every: EVERY, next: S.day }); S.cash += due; this.note('loanIn', due); now = 0; } if (now > 0) { const n = -this.jarMove(-now); if (n > 0) S.jar.paid = [S.day, n]; }
    },
    jarFor(l) { if (l.kind === 'taxp' && this.S.day >= l.next) this.jarMove(-Math.min(l.pay, l.left)); }, // one part of the tax
    jarSave() { const S = this.S, n = -this.limit() - S.cash; if (n > 0 && this.jarIn() > 0) { const k = -this.jarMove(-Math.ceil(n)); this.say(`You opened the tax jar and took ₱${num(k)} out, so that nobody closes you down.`, 'bad'); } },
    // ---- in four parts ------------------------------------------------------------------------------------------------
    partsFor(k) { // null, or { k, on, ask, amt, tot, each, more, days: [four days] }
      const S = this.S; if (!S.flow) return null; const l = S.loans.find(l => l.kind === 'family'), day = k === 'tax' ? S.taxDay : l && l.next, amt = k === 'tax' ? this.taxPage().all : l && l.left; if (!day || amt < 1000 || k === 'family' && l.parts) return null; if (k === 'tax' && S.loans.some(l => l.kind === 'taxp')) return null;
      const tot = Math.round(amt * (1 + EXTRA[k])), left = day - S.day, each = Math.ceil(tot / PARTS); return { k, on: k === 'tax' && S.split === S.taxDay, ask: left >= 0 && left <= ASK[k] && !(k === 'family' && S.famLate), from: day - ASK[k], amt, tot, each, more: tot - amt, days: [0, 1, 2, 3].map(i => day + i * EVERY) };
    },
    askParts(k, on) {
      const S = this.S, x = this.partsFor(k); if (!x) return false; if (k === 'tax') { if (on ? !x.ask || x.on : !x.on) return false; if (on) S.split = S.taxDay; else delete S.split; return true; }
      if (!on || !x.ask) return false; const l = S.loans.find(l => l.kind === 'family'); Object.assign(l, { amt: l.left, tot: x.tot, left: x.tot, pay: x.each, every: EVERY, parts: PARTS }); return true;
    },
    partNo(l) { return Math.min(PARTS, PARTS + 1 - Math.ceil(l.left / l.pay - .001)); },
    lateLiza(l) { // she agreed to parts and the money is not there. Once she waits three days
      const S = this.S; if (!l.parts) return false; l.next = S.day + 3; l.miss = (l.miss || 0) + 1; S.health = Math.max(5, S.health - 3); if (l.miss > 1 && !S.famLate) { S.famLate = true; this.say('Ate Liza waited twice now. She will not lend to you again.', 'bad'); } else this.say('There was no money for Ate Liza today. She waits three days.', 'bad'); return true;
    },
    // ---- the next 30 days ---------------------------------------------------------------------------------------------
    lateFlow() { const S = this.S, L = S.ledger.filter(l => l.day > 0 && (l.day < S.day || S.phase !== 'day')).slice(-14); return L.length ? Math.round(-L.reduce((a, l) => a + (l.later || 0), 0) / L.length) : 0; }, // sold on an ordinary day, and paid only weeks later
    dayFlow() { // what an ordinary day leaves in your hand, before salaries, loans and tax
      const S = this.S, L = S.ledger.filter(l => l.day > 0 && (l.day < S.day || S.phase !== 'day')).slice(-14); return L.length ? Math.round(L.reduce((a, l) => a + this.constructor.profit(l) - (l.wages || 0) - (l.interest || 0) - (l.tax || 0) + (l.later || 0) - (l.build || 0) - (l.land || 0), 0) / L.length) : 0;
    },
    next30() { // { have, jar, f, sum, earn, L: [{ k, kind, name, day, amt, after }], low: { day, n }, B: { day: what is left that evening } }
      const S = this.S, day = S.day, run = S.phase === 'day', now = S.ledger[S.ledger.length - 1] || {}, end = day + 30, E = [], from = run ? day : day + 1, put = (k, name, d, amt, x) => { if (amt >= 1 && d <= end) E.push({ k, name, day: Math.max(from, d), amt: Math.round(amt), ...x }); }, R = this.dues(), one = k => R.find(x => x.k === k);
      { const p = one('pay'); if (p) { put('pay', p.name, p.day, p.amt); let was = this.payGuess(p.day); for (let d = p.day + 1; d <= end; d++) if (D.isPayday(d)) { const n = this.payGuess(d); put('pay', p.name, d, n - was); was = n; } } }
      { const t = this.taxPage(), x = this.partsFor('tax'); if (x && x.on) x.days.forEach((d, i) => put(i ? 'parts' : 'tax', `Tax, part ${i + 1} of 4`, d, x.each, { kind: i ? 'taxp' : undefined })); else put('tax', 'Tax', S.taxDay, t.all); }
      for (const l of S.loans) {
        const open = ['firm', 'dollar'].includes(l.kind), name = this.loanName(l), k = l.kind === '56' ? '56' : l.kind === 'taxp' ? 'parts' : 'loan'; let left = l.left, no = l.kind === 'taxp' || l.parts ? this.partNo(l) : 0; if (l.kind === '56') { let n = 0, sum = 0; for (let d = Math.max(from, l.next); d <= end && left > 0; d++) { const p = Math.min(l.pay, left); left -= p; sum += p; n++; E.push({ k: 'x56', day: d, amt: p }); } if (n) E.push({ k, name, day: Math.max(from, l.next), amt: 0, each: Math.round(l.pay), times: n, sum: Math.round(sum), till: Math.max(from, l.next) + n - 1 }); continue; }
        for (let d = Math.max(from, l.next); d <= end && left > .5; d += l.every || 999) { const p = Math.min(l.pay || left, left); put(k, no ? `${l.parts ? 'Ate Liza' : 'Tax'}, part ${no++} of 4` : name, d, p, { kind: l.kind }); if (!open) left -= p; } if (l.due) put('all', `${name}: all of it`, l.due, l.left, { kind: l.kind }); if (l.call) put('back', `${name} wants money back`, l.call.day, l.call.amt, { kind: l.kind });
      }
      if (S.tab) put('tab', 'Your supplier', S.tab.due, S.tab.owe); { const b = one('bonus'); if (b) put('bonus', b.name, b.day, b.amt); }
      const f = this.dayFlow(), jar = this.jarIn(), B = {}, owed = this.owing(), lf = this.lateFlow(), lag = owed.length ? Math.max(...owed.map(x => x.day)) : 0, have = Math.round(run && now.day === day ? S.cash - (now.sales || 0) - (now.supplies || 0) - (now.ontab || 0) : S.cash); /* today counts as an ordinary day, so without what it sold and bought until now */ let n = have + jar, low = null, tj = jar; const J = {};
      for (let d = from; d <= end; d++) { n += f + (lag && d > lag ? lf : 0) + owed.reduce((a, x) => a + (x.day === d ? x.amt : 0), 0) + this.preIn(d); for (const x of E) if (x.day === d) { n -= x.amt; if (x.k === 'tax' || x.k === 'parts') tj = Math.max(0, tj - x.amt); } B[d] = Math.round(n); J[d] = tj; if (!low || n < low.n) low = { day: d, n: Math.round(n) }; }
      const L = E.filter(x => x.k !== 'x56').sort((a, b) => a.day - b.day || (a.k === '56') - (b.k === '56')); for (const x of L) x.after = B[x.day]; const sum = E.reduce((a, x) => a + x.amt, 0); return { have: Math.round(S.cash), jar, f, lf: lag ? lf : 0, earn: f * (end - from + 1) + owed.reduce((a, x) => a + (x.day <= end ? x.amt : 0), 0) + Array.from({ length: end - from + 1 }, (_, i) => this.preIn(from + i)).reduce((a, n) => a + n, 0) + (lag ? lf * Math.max(0, end - Math.max(lag, from - 1)) : 0), sum: Math.round(sum), L, low, B, J, end };
    },
    // ---- a payment that leaves too little to cook -------------------------------------------------------------------------
    cookWarn() { // null, or { day, name, amt, left, need, make, of, s }: the first one in the next three days
      const S = this.S; if (!S.flow || S.day < 8 || this.learning()) return null; const A = S.shops.filter(s => this.makes(s) && !this.eveOn(s)); if (!A.length) return null; const N = this.next30();
      for (let d = S.phase === 'day' ? S.day : S.day + 1; d < S.day + 4; d++) {
        const P = N.L.filter(x => x.day === d && x.k !== '56').sort((a, b) => b.amt - a.amt); if (!P.length) continue; const need = this.foodNeed(d + 1), have = N.B[d] - N.J[d], sum = P.reduce((a, x) => a + x.amt, 0); if (need < 100 || have >= need || sum < need * .15) continue; // small payments are not the reason
        const s = A.slice().sort((a, b) => this.costNext(b, d + 1).sup - this.costNext(a, d + 1).sup)[0], of = Math.round(this.costNext(s, d + 1).sup / Math.max(1, this.unitCost(s)) / 5) * 5; return { day: d, name: P[0].name, k: P[0].k, kind: P[0].kind, amt: P[0].amt, more: P.length - 1, left: Math.max(0, have), need, s, n: A.length, make: Math.max(0, Math.round(of * Math.max(0, have) / need / 5) * 5), of };
      } return null;
    },
    cookSay(x) { // in the words of somebody who works there
      const t = D.TYPES[x.s.type], n = x.day - this.S.day, pay = { pay: 'the salaries', tax: 'the tax', parts: 'a part of the tax', bonus: 'the 13th month pay', tab: 'the supplier' }[x.k] || x.name.split(',')[0]; return `${n < 1 ? 'Tonight' : n === 1 ? 'Tomorrow evening' : `On ${WD[this.dow(x.day)]} evening`} we pay ${pay}: ₱${num(x.amt)}${x.more ? ', and more' : ''}. Then ${x.left > 20 ? `only about ₱${num(x.left)} is` : 'nothing is'} left, and the supplies for the next morning cost about ₱${num(x.need)}. ${x.n > 1 ? 'Your shops could make only a part of what they need.' : x.make > 4 ? `We could make about ${x.make} ${D.many(t.item)} instead of ${x.of}.` : `We could not make any ${D.many(t.item)}.`}`;
    },
    cookFix(x) { const k = x.k === 'tax' ? 'tax' : x.kind === 'family' ? 'family' : '', q = k && this.partsFor(k); if (q && q.ask && !q.on) return ['Look at paying it in 4 parts', `jar:see:${k === 'tax' ? 'tax' : 'loanfamily'}`]; return this.eveMay(x.s) && !x.s.eve ? ['Pay the supplier in the evening', `habit:${x.s.id}:eve:1`] : ['See what you can do', 'money:dues']; },
    cookNight() { // once for each payment, on your phone
      const S = this.S, x = this.cookWarn(); S.inbox = (S.inbox || []).filter(e => !e.cook || e.cook > S.day); if (!x) return; const C = S.cookTold = S.cookTold || {}; if (x.day - (C[x.k] || -99) < 7) return; C[x.k] = x.day; S.inbox = S.inbox.filter(e => !e.cook); const p = (S.office || {}).accountant || this.managerOf(x.s.id) || x.s.staff.map(i => S.staff[i]).filter(Boolean)[0]; S.events.push({ type: 'note', warn: 2, cook: x.day, t: p ? `${p.name.split(' ')[0]}: too little money to cook` : 'Too little money to cook', x: this.cookSay(x), go: this.cookFix(x) });
    },
  };
  const put = Sim => { const P = Sim.prototype; for (const k in add) { if (P[k]) throw Error('name taken: ' + k); P[k] = add[k]; } Sim.PARTS = { PARTS, EVERY, EXTRA, ASK }; const end = P.endDay; P.endDay = function (...a) { const r = end.apply(this, a); if (this.S.flow && !this.S.ended) this.cookNight(); return r; }; };
  if (node) module.exports = put; else put(root.Sim);
})(typeof window !== 'undefined' ? window : this);
