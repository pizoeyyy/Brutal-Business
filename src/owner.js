// How companies die, and how owners leave: danger signs, hard times, big customers, company loans, court protection,
// selling a shop or all of it, the stock market, and countries abroad. Methods added to Sim. No DOM here.
(function (root) {
  const node = typeof module !== 'undefined', D = node ? require('./data.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), peso = n => (n < 0 ? '−₱' : '₱') + Math.abs(Math.round(n)).toLocaleString('en-US'), low = s => s[0].toLowerCase() + s.slice(1);
  const nameOf = s => low(D.TYPES[s.type].name), nice = n => { const k = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.abs(n) || 1)) - 1)); return Math.round(n / k) * k; };
  const FIXED = ['wages', 'rent', 'home', 'interest', 'bills', 'repair', 'lots', 'haul', 'abroad'];

  const more = {
    ownerState() { // new fields, also for older saves
      const S = this.S; if (S.own !== undefined) return;
      Object.assign(S, { own: 1, outside: 0, purse: 0, quarters: [], slump: null, nextSlump: Math.max(S.day + 40, 230 + Math.floor(this.rnd() * 110)), big: null, nextBig: Math.max(S.day + 10, 110), fx: { us: 1, jp: 1, sg: 1, ae: 1 }, abroad: {}, know: {}, shield: null, lastShield: -999, buyer: null, float: null, pub: null, mood: 1, ended: null });
    },
    month() { const L = this.S.ledger.filter(l => l.day < this.S.day || this.S.phase === 'night').slice(-28), n = L.length || 1; const s = k => L.reduce((a, l) => a + (l[k] || 0), 0); return { n, sales: s('sales') / n * 28, profit: L.reduce((a, l) => a + this.constructor.profit(l), 0) / n * 28, fixed: -FIXED.reduce((a, k) => a + s(k), 0) / n * 28, interest: -s('interest') / n * 28 }; },
    debt() { return this.owedTotal() + (this.S.shield ? this.S.shield.owe : 0); },
    loanPay() { return this.S.loans.reduce((a, l) => a + (l.kind === '56' ? l.pay * 28 : l.every === 28 ? l.pay : 0), 0); }, // every four weeks
    // ---- danger signs: the ways companies of every size die -------------------------
    risks() {
      const S = this.S, M = this.month(), out = [], add = (id, name, lv, now, how, fix) => out.push({ id, name, lv, now, how, fix });
      const day = (M.fixed - M.interest + this.loanPay()) / 28, runs = day > 0 ? Math.max(0, S.cash) / day : 99;
      add('cash', 'Running out of cash', runs < (M.profit > 0 ? 5 : 10) ? 2 : runs < (M.profit > 0 ? 14 : 25) ? 1 : 0, `If nobody bought anything, you could pay for ${runs > 98 ? 'more than 99 days' : Math.floor(runs) === 1 ? '1 day' : Math.floor(runs) + ' days'}.`, 'This is how nearly every company ends, at any size. Many still made a profit on paper that week.', 'Keep a month of fixed costs before you build the next thing.');
      const debt = this.debt(), mo = debt ? (M.profit > 0 ? debt / M.profit : 99) : 0;
      add('debt', 'Too much debt', mo > 10 ? 2 : mo > 5 ? 1 : 0, debt ? `You owe ${peso(debt)}. ${mo > 98 ? 'You are not earning anything to pay it with.' : `That is ${mo < 1 ? 'less than one month' : Math.round(mo * 10) / 10 + ' months'} of profit.`}` : 'You owe nobody anything.', 'Debt does not hurt in good times. In a bad year profit falls, the payments do not, and no bank will renew the loan.', 'Stay below five months of profit. Above ten, the bank may ask for money back early.');
      const W = S.shops.map(s => s.lastWeek > 0 ? s.lastWeek : 0), tot = W.reduce((a, b) => a + b, 0), top = Math.max(0, ...W) / (tot || 1), bigc = S.big && M.sales ? S.big.amt * 28 / (M.sales + S.big.amt * 28) : 0, eg = Math.max(S.shops.length > 2 ? top : 0, bigc * 1.6), best = S.shops[W.indexOf(Math.max(...W))];
      if (S.shops.length > 2) add('eggs', 'Living from one thing', eg > .5 ? 2 : eg > .33 ? 1 : 0, bigc * 1.6 > top ? `${S.big.name} is ${Math.round(bigc * 100)}% of what you sell.` : tot ? `The ${nameOf(best)} brings ${Math.round(top * 100)}% of your profit.` : 'No shop made a profit last week.', 'One customer, product or street feels safe until it is gone. Then everything goes at once.', 'Grow the others, in a different kind of business.');
      const young = S.shops.filter(s => s.id !== 'stand' && S.day - s.opened < 28).length + Object.values(S.deals).filter(d => d.state === 'signed' && d.paid).length, sp = young / Math.max(2, S.shops.length);
      if (S.shops.length > 1) add('fast', 'Growing too fast', sp > .4 && runs < 14 && S.shops.length > 3 ? 2 : sp > .3 && runs < 25 ? 1 : 0, young ? `${young} of your ${S.shops.length} businesses ${young === 1 ? 'is' : 'are'} new or being built.` : 'Nothing new in four weeks.', 'New shops cost money first and earn it later. A full order book and an empty till have killed many good companies.', 'Let the last one earn before you build the next.');
      const alone = S.shops.filter(s => !this.managerOf(s.id)).length / S.shops.length;
      if (S.shops.length > 1) add('you', 'It only works with you', alone > .7 ? 2 : alone > .3 ? 1 : 0, alone ? `${Math.round(alone * S.shops.length)} of ${S.shops.length} shops have no manager.` : 'Every shop has a manager.', 'When the owner is ill, so is the company. Nobody pays well for it either.', 'Make store managers of people you have known for 20 days.');
      const B = this.bosses(); if (B.length > 1) { const lv = B.length > 8 && !S.office.auditor ? 2 : B.length > 4 && !S.office.auditor || this.odd().length ? 1 : 0; add('trust', 'Nobody checks the bosses', lv, `${B.length} people decide about your money. ${S.office.auditor ? S.office.auditor.name + ' checks them.' : 'No auditor.'}`, 'In large companies the loss is hidden inside normal costs, and later inside the reports.', 'Hire an auditor, and look at Trust when a cost looks odd.'); }
      const usd = S.loans.find(l => l.kind === 'dollar'), ab = Object.values(S.abroad).filter(a => a.open); if (usd || ab.length || this.reach() > 3) add('money', 'Foreign money', usd && !ab.length ? 2 : usd ? 1 : 0, usd ? `You owe dollars and earn ${ab.length ? 'partly in other money' : 'only pesos'}. A dollar is ₱${this.rate('us').toFixed(1)}.` : 'You owe no dollars.', 'If the peso falls by a quarter, a dollar loan grows by a third overnight. Your prices do not.', 'Borrow in the money you earn.');
      return out;
    },
    // ---- cutting back: people cost money to let go, and the others watch how you do it --------
    partPay(p) { return !p || p.caught || p.proof > 1 || (p.days || 0) < 28 ? 0 : Math.round(p.wage * (14 + Math.floor(p.days / 336) * 7)); }, // two weeks of pay, more after years. Nothing in the first four weeks, or for thieves
    dismiss(id) { const p = this.S.staff[id]; if (!p) return false; if (this.S.stolen) this.S.fired = { name: p.name, took: !!p.took, at: this.S.day + 6 }; p.sev = this.partPay(p); this.remove(id); return true; },
    dismissOffice(k) { const p = this.deskOf(k); if (!p) return false; p.sev = this.partPay(p); this.fireOffice(k); return true; },
    cutList() { // everyone who works in a shop, the ones the work does not need first
      const S = this.S, out = []; for (const s of S.shops) {
        const P = s.staff.map(i => S.staff[i]).filter(p => !p.quit).sort((a, b) => !!a.head - !!b.head || a.days - b.days), H = s.hist.slice(-5), line = H.reduce((a, h) => a + (h.why && h.why.long || 0), 0) > H.reduce((a, h) => a + (h.sold || 0), 0) * .04, n = line ? 0 : P.length - this.needed(s); /* where people leave the line, nobody is spare */ P.forEach((p, i) => out.push({ p, s, spare: i < n && !p.head }));
      }
      return out.sort((a, b) => b.spare - a.spare || !!a.p.head - !!b.p.head || a.p.days - b.p.days);
    },
    cutSum(ids) { const P = ids.map(i => this.S.staff[i]).filter(p => p && !p.quit), cost = P.reduce((a, p) => a + this.partPay(p), 0), save = P.reduce((a, p) => a + p.wage, 0); return { n: P.length, cost, save, days: save ? Math.ceil(cost / save) : 0 }; },
    cutBack(ids) { // a week of notice, then the money
      const S = this.S, P = ids.map(i => S.staff[i]).filter(p => p && !p.quit), all = Object.values(S.staff).filter(p => !p.quit).length; if (!P.length) return false; const again = S.day - (S.lastCut || -999) < 84;
      for (const p of P) { p.quit = 7; p.sev = this.partPay(p); } S.events = S.events.filter(e => !(['resign', 'envy', 'advance'].includes(e.type) && P.some(p => p.id === e.id)));
      const hurt = (.15 + P.length / all * .9) * (again ? 1.8 : 1); for (const q of Object.values(S.staff)) if (!q.quit) this.warm(q, -hurt); S.lastCut = S.day; S.noHire = S.day + 56; for (const s of S.shops) s.cap = s.staff.filter(i => !S.staff[i].quit).length; return true;
    },
    mayHire(s) { return this.S.day >= (this.S.noHire || 0) || s.staff.length < s.cap; }, // after a cut, managers replace who leaves, but do not grow a shop again
    tight() { const M = this.month(), r = this.risks(); return !!(this.S.slump || this.S.shield || this.S.cash < 0 || M.n > 6 && M.profit < 0 || r[0].lv > 1); }, // time to look at what can be cut
    // ---- hard times: every year or so, everyone buys less -------------------------------
    mildness(s) { const x = this.S.slump; if (!x) return 1; const k = D.SLUMP[s.type] || D.SLUMP[D.TYPES[s.type].style], w = clamp((this.S.day - x.from) / 10, 0, 1) * clamp((x.until - this.S.day) / 14 + .2, 0, 1); return 1 - (1 - k) * x.deep * w * (this.S.flow && k < 1 ? 1.7 : 1); }, // a grown company is not safe, only warned
    slumpMorning() {
      const S = this.S; if (S.flow && !S.slumps && !S.slump && S.nextSlump > 229 && !S.early) { S.early = 1; S.nextSlump = Math.max(S.day + 30, S.nextSlump - 75); } // the first ones come when you have just grown: day 155 to 265
      if (!S.slump && S.day === S.nextSlump - 16 && S.day > 100) S.events.push({ type: 'slump', k: 'talk' });
      if (!S.slump && S.day >= S.nextSlump) {
        if (this.rnd() < .25) { this.say('The bad news on the radio came to nothing. People keep buying.', 'good'); S.nextSlump = S.day + 90 + Math.floor(this.rnd() * 120); }
        else { S.slump = { from: S.day, until: S.day + 60 + Math.floor(this.rnd() * 36), deep: (S.slumps ? .8 : .6) + this.rnd() * .4 }; S.slumps = (S.slumps || 0) + 1; for (const k in S.landIx) S.landIx[k] *= .85; S.eco.aim = -1; S.events.push({ type: 'slump', k: 'start' }); }
      } else if (S.slump && S.day >= S.slump.until) { S.slump = null; S.nextSlump = S.day + (S.flow ? 150 : 360) + Math.floor(this.rnd() * (S.flow ? 120 : 200)); for (const k in S.landIx) S.landIx[k] *= 1.08; this.say('The hard times are over. Banks answer the phone again.', 'good'); }
    },
    // ---- one big customer: good money, later ----------------------------------------------
    bigMorning() {
      const S = this.S, B = S.big;
      if (!B) { if (S.day >= S.nextBig && S.shops.length > 2 && !S.slump && !S.shield) { const c = S.shops.filter(s => s.staff.length && s.lastWeek > 0); if (c.length) { const s = this.pick(c), n = this.pick(D.BIGS.filter(n => n !== S.lastBig)); S.lastBig = n; S.nextBig = S.day + 70; S.events.push({ type: 'client', id: s.id, name: n, amt: nice(this.worth0(s) * .55) }); } else S.nextBig = S.day + 7; } return; }
      if (!B.stop) { this.book('supplies', -B.amt * .6); B.now += B.amt; }
      if ((S.day - B.from) % 28 === 0 && B.now) { B.bills.push({ amt: B.now, due: S.day + 28 }); B.now = 0; if (!B.sick && !B.stop && this.rnd() < .16) B.sick = S.day; }
      for (const b of B.bills.slice()) if (S.day >= b.due) {
        if (B.sick && B.late > 1) { const lost = B.now + B.bills.reduce((a, x) => a + x.amt, 0); S.big = null; S.nextBig = S.day + 120; S.events.push({ type: 'clientdead', name: B.name, lost }); return; }
        if (!b.late && (B.sick || this.rnd() < .12)) { b.late = true; b.due = S.day + 12; B.late++; this.say(`${B.name} did not pay ${peso(b.amt)} today. “Next week, for sure.”`, 'bad'); continue; }
        B.bills = B.bills.filter(x => x !== b); B.got += b.amt; this.book('sales', b.amt); this.say(`${B.name} paid ${peso(b.amt)}.`, 'good');
      }
      if (B.stop && !B.bills.length && !B.now) { S.big = null; S.nextBig = S.day + 60; return; }
      if (!B.stop && B.grew < 2 && S.day - B.from === 60 * (B.grew + 1)) { B.grew++; S.events.push({ type: 'clientmore', name: B.name, amt: B.amt, to: nice(B.amt * 1.8) }); }
    },
    bigOwes() { const B = this.S.big; return B ? B.now + B.bills.reduce((a, b) => a + b.amt, 0) : 0; },
    takeBig(e) { this.S.big = { name: e.name, id: e.id, amt: e.amt, from: this.S.day, now: 0, bills: [], late: 0, got: 0, grew: 0 }; },
    stopBig() { const B = this.S.big; if (!B) return; B.stop = true; if (B.now) { B.bills.push({ amt: B.now, due: this.S.day + 28 }); B.now = 0; } },
    // ---- company loans: only interest, then all of it at once --------------------------------
    rate(k) { return D.MONEY[k].peso * this.S.fx[k]; }, // pesos for one unit
    firmOffer(kind) { const S = this.S, m = this.month().profit; if (this.reach() < (kind === 'dollar' ? 3 : 2) || this.recs() < 3 || S.slump || S.shield || m < 200000 || S.loans.some(l => l.kind === kind)) return null; return [3, 6].map(x => nice(m * x)); },
    borrowFirm(kind, amt) { const S = this.S; if (!this.firmOffer(kind)) return false; const r = kind === 'dollar' ? .005 : .012, l = { kind, amt, left: amt, rate: r, pay: amt * this.interest(r), every: 28, next: S.day + 28, due: S.day + 336 }; if (kind === 'dollar') l.usd = amt / this.rate('us'); S.loans.push(l); S.cash += amt; this.note('loanIn', amt); return true; },
    bankLikes() { const m = this.month().profit; return !this.S.slump && !this.S.shield && m > 0 && this.debt() < m * 10; },
    payFirm(l) { // called every evening
      const S = this.S; if (l.usd) l.left = l.usd * this.rate('us'); if (l.rate) l.pay = l.left * this.interest(l.rate); if (l.kind === 'plan') { if (S.day >= l.next) { const p = Math.min(l.pay, l.left); S.cash -= p; this.note('loanOut', -p); l.left -= p; l.next = S.day + 28; if (l.left < 1) { S.loans = S.loans.filter(x => x !== l); this.say('The last payment of the court plan is made. You are free again.', 'good'); } } return; }
      if (S.day >= l.next) { this.book('interest', -l.pay); l.next = S.day + 28; }
      if (l.call && S.day >= l.call.day) { const c = Math.min(l.call.amt, l.left); this.payBack(l, c); delete l.call; }
      if (S.day >= l.due) { if (l.final) this.payBack(l, l.left); else if (!S.events.some(e => e.type === 'due')) { S.events.push({ type: 'due', kind: l.kind, likes: this.bankLikes() }); l.due = S.day + 1; } }
    },
    payBack(l, amt) { const S = this.S; S.cash -= amt; this.note('loanOut', -amt); if (l.usd) l.usd *= 1 - amt / l.left; l.left -= amt; l.amt = Math.min(l.amt, l.left); l.pay = l.left * l.rate; if (l.left < 1) S.loans = S.loans.filter(x => x !== l); },
    answerDue(e, a) { const S = this.S, l = S.loans.find(x => x.kind === e.kind); if (!l) return; if (a === 'pay') this.payBack(l, l.left); else if (a === 'renew') { this.book('interest', -l.left * .01); l.due = S.day + 336; } else { l.final = true; l.due = S.day + 14; } },
    review() { // every twelve weeks the bank reads your numbers
      const S = this.S, m = this.month().profit, l = S.loans.find(x => (x.kind === 'firm' || x.kind === 'dollar') && !x.call && !x.final); if (l && this.debt() > Math.max(0, m) * 10) { l.call = { day: S.day + 14, amt: l.left / 3 }; S.events.push({ type: 'called', kind: l.kind, amt: l.left / 3, day: S.day + 14 }); }
    },
    // ---- going under: three doors, not one -----------------------------------------------------
    fall() { const S = this.S; S.broke = 0; if (this.reach() && S.shops.length > 3 && !S.shield) S.events.push({ type: 'rescue', ...this.rescues() }); else this.bust(); },
    rescues() { const S = this.S, M = this.month(), sound = M.profit + M.interest > 0; return { owe: Math.round(this.debt() + Math.max(0, -S.cash)), court: sound && S.day - S.lastShield > 336, again: S.day - S.lastShield <= 336, inv: sound && S.own > .35, brings: nice(Math.max(0, -S.cash) + M.fixed) }; },
    protect() { // the court stops every debt for twelve weeks
      const S = this.S, soft = S.loans.filter(l => l.kind === 'family'), owe = Math.max(0, -S.cash) + this.owedTotal() - soft.reduce((a, l) => a + l.left, 0);
      S.shield = { until: S.day + 84, owe: Math.round(owe) }; S.lastShield = S.day; S.loans = soft; S.tab = null; S.cash = Math.max(S.cash, 0); S.broke = 0; Object.values(S.staff).forEach(p => this.warm(p, -.2)); for (const k in S.sup) S.sup[k].warm = S.sup[k].warm.map(w => Math.max(0, w - 30)); if (S.pub) S.pub.trust *= .5;
    },
    shieldMorning() {
      const S = this.S, x = S.shield; if (!x) return; S.health = clamp(S.health - 1, 5, 100);
      if (S.day >= x.until) { const owe = Math.round(x.owe * .8); S.shield = null; if (owe > 0) S.loans.push({ kind: 'plan', amt: owe, left: owe, pay: owe / 12, every: 28, next: S.day + 28 }); S.events.push({ type: 'plan', owe, cut: x.owe - owe }); }
    },
    investor() { const S = this.S, r = this.rescues(); S.cash += r.brings; this.note('raise', r.brings); const cut = S.pub ? .3 : .3; S.own *= 1 - cut; S.outside = 1 - S.own; if (S.pub) S.pub.trust *= .7; S.broke = 0; },
    // ---- what it is worth: eight weeks of profit for a shop, twelve for a company, and what a buyer sees -------------------
    perDay(s) { const w = (s.weeks || []).slice(-4); return w.length ? w.reduce((a, b) => a + b, 0) / w.length / 7 : 0; },
    sees(s) { // what a careful buyer of one shop pays more or less for
      const S = this.S, out = [], w = s.weeks || [], add = (t, v) => out.push([t, v]);
      add(...(this.managerOf(s.id) ? ['It runs without you', .15] : s.staff.length ? ['Nobody manages it', -.15] : ['Only you know how it works', -.4]));
      add(...(s.rec > 2 ? ['Clean books', .1] : s.rec > 1 ? ['Simple books', 0] : ['No books to check', -.25])); if (this.cond(s) < 60) add('Everything is worn', -.15); if (s.rep > 74) add('People love it', .1); if (s.rep < 45) add('Bad reviews', -.15);
      if (w.length > 3) { const a = this.perDay(s) * 7, g = a > 0 ? w[w.length - 1] / a - 1 : 0; if (g > .12) add('Profit is growing', .1); if (g < -.12) add('Profit is falling', -.15); } if (S.slump) add('Hard times', -.3); return out;
    },
    shopCost(s) { return D.scratch(s.type) + (s.put || 0); },
    shopWorth(s) { const q = 1 + this.sees(s).reduce((a, x) => a + x[1], 0), c = this.shopCost(s); return nice(clamp(this.perDay(s) * 56 * q, c * .25 * this.cond(s) / 100, c * 1.4) * (1 - (s.share || 0))); },
    offerShop(id) { const s = this.shop(id); if (!s || id === 'stand' || s.sale) return false; s.sale = this.S.day + 8 + Math.floor(this.rnd() * 10); return true; },
    saleMorning() {
      const S = this.S; for (const s of S.shops) if (s.sale && S.day >= s.sale && !S.events.some(e => e.type === 'bid')) {
        delete s.sale; const h = this.headOf(s.id), bad = h && h.skim && this.rnd() < .8; const amt = nice(this.shopWorth(s) * (.85 + this.rnd() * .28) * (bad ? .8 : 1)); S.events.push({ type: 'bid', id: s.id, amt, bad: bad ? h.id : 0 }); if (bad) this.evidence(this.boss(h.id), 2, 'The buyer’s accountant'); break;
      }
      if (S.buyer && S.day >= S.buyer.day) { const B = this.bosses().filter(b => b.p.skim && this.rnd() < .85), cut = Math.min(.25, B.length * .04), v = this.firmWorth(1 - cut); S.buyer = null; S.lastBuyer = S.day; for (const b of B) b.p.proof = Math.max(b.p.proof || 0, 2); S.events.push({ type: 'takeover', a: nice(v * (1.02 + this.rnd() * .2)), b: nice(v * (.86 + this.rnd() * .1)), found: B.length }); }
    },
    sellShop(id, amt) { this.sell_shop(id, amt); if (this.S.deals[id]) this.S.deals[id].back = this.S.day + 84; },
    firmSees() {
      const S = this.S, out = [], add = (t, v) => out.push([t, v]), alone = S.shops.filter(s => !this.managerOf(s.id)).length / S.shops.length, R = Object.fromEntries(this.risks().map(r => [r.id, r.lv])), fr = Math.max(0, ...Object.values(S.bestFree || { a: 0 }));
      add(...(alone < .1 ? ['Every shop has a manager', .15] : alone > .5 ? ['Most shops need you', -.3] : ['Some shops need you', -.1])); if (fr >= 7) add(`It ran ${fr} days without you`, .1); add(...(this.recs() > 2 && S.office.accountant ? ['Books they can trust', .1] : ['Weak books', -.2]));
      if (R.eggs) add('Lives from one thing', R.eggs > 1 ? -.2 : -.08); if (R.debt > 1) add('Heavy debt', -.15); const Q = S.quarters.slice(-3); if (Q.length > 1) { const up = Q[Q.length - 1] > Q[0] * 1.1; add(...(up ? ['Profit grows every quarter', .15] : Q[Q.length - 1] < Q[0] * .9 ? ['Profit is shrinking', -.2] : ['Profit stands still', 0])); }
      if (S.case) add('A court case', -.05); if (S.slump) add('Hard times', -.3); if (S.shield) add('Under court protection', -.5); return out;
    },
    firmWorth(k = 1) { // the whole company, for everyone who owns a part of it
      const S = this.S, q = clamp(1 + this.firmSees().reduce((a, x) => a + x[1], 0), .2, 1.7), land = Object.keys(S.land).reduce((a, id) => a + this.landNet(id), 0); return Math.max(0, Math.max(0, this.month().profit / 28) * 84 * q * k + land + (S.stakes || []).reduce((a, k) => a + this.stakeWorth(k), 0) + S.cash - this.debt());
    },
    seekBuyer() { const S = this.S; if (S.buyer || S.shops.length < 8 || S.shield || S.float || S.day - (S.lastBuyer || -99) < 56) return false; S.buyer = { day: S.day + 21 }; Object.values(S.staff).forEach(p => this.warm(p, -.1)); return true; },
    finish(how, whole) { const S = this.S; S.ended = { how, whole: Math.round(whole), mine: Math.round(whole * S.own), purse: Math.round(S.purse), day: S.day, shops: S.shops.length, people: Object.keys(S.staff).length, health: Math.round(S.health), own: S.own, start: S.shops[0].type, life: S.life ? 1 : 0 }; S.events = [{ type: 'ended' }]; },
    // ---- going public ----------------------------------------------------------------------------
    listNeeds() { const S = this.S, Q = S.quarters.slice(-3), m = this.month().profit; return [['A company of size 20', this.firmSize() >= 20], ['₱3,000,000 profit in four weeks', m >= 3e6], ['A profit in each of the last 3 quarters', Q.length > 2 && Q.every(q => q > 0)], ['Point of sale in most shops', this.recs() > 2], ['An accountant and an auditor', !!S.office.accountant && !!S.office.auditor], ['No court case, protection or hard times', !S.case && !S.shield && !S.slump]]; },
    listCost() { return nice(Math.max(1e6, this.firmWorth() * .01)); },
    prepare() { const S = this.S, c = this.listCost(); if (S.pub || S.float || S.buyer || S.cash < c || !this.listNeeds().every(x => x[1])) return false; this.book('bills', -c); S.float = { day: S.day + 42, n: 0 }; for (let i = 1; i < 4; i++) S.errands.push({ id: 'road' + i, label: `Meet investors, group ${i} of 3`, short: 'Investors', place: 'bank', from: S.day + 1, until: S.day + 41, ok: { road: 1 } }); return true; },
    floatValue() { const S = this.S; return this.firmWorth() * S.mood * (.82 + .06 * S.float.n); },
    list(x) { // sell x of the company as new shares
      const S = this.S, V = this.floatValue(), got = Math.round(V * x * .95); S.cash += got; this.note('raise', got); S.own *= 1 - x; S.outside = 0; const val = V + got; S.pub = { day: S.day, units: val / 100, price: 100, hist: [100], trust: 1, miss: 0, expect: Math.max(1e6, (S.quarters[S.quarters.length - 1] || 0)) * 1.05, cook: 0, faked: 0 }; S.float = null; S.errands = S.errands.filter(e => !/^road/.test(e.id)); return got;
    },
    aim() { const S = this.S, P = S.pub; return this.firmWorth() * S.mood * P.trust / P.units * (P.cook ? 1.12 : 1); }, // where the price wants to go
    stockWeek() {
      const S = this.S, P = S.pub; S.mood = clamp(S.mood + (this.rnd() - .5) * .12 + (1 - S.mood) * .06 - (S.slump ? .03 : 0), .6, 1.45); if (!P) return;
      P.price = Math.max(1, P.price + (this.aim() - P.price) * .3 + P.price * (this.rnd() - .5) * .07); P.trust += (1 - P.trust) * .01; P.hist.push(Math.round(P.price * 10) / 10); if (P.hist.length > 52) P.hist.shift(); this.book('bills', -Math.round(this.month().sales / 4 * .004));
      if (P.cook && this.rnd() < .015 + .02 * P.faked) this.exposed();
    },
    quarter(profit) { // called on tax day
      const S = this.S, P = S.pub; S.quarters.push(Math.round(profit)); if (S.quarters.length > 12) S.quarters.shift(); this.review(); if (!P) return; S.events.push({ type: 'results', got: Math.round(profit), want: Math.round(P.expect), beat: profit >= P.expect });
    },
    results(e, a) { // a: fake it, or the share of profit paid out
      const S = this.S, P = S.pub, fake = a === 'fake', ok = e.beat || fake; if (fake) { P.cook += e.want - e.got; P.faked++; } P.trust = clamp(P.trust * (ok ? 1.06 : .86), .15, 1.5); P.miss = ok ? 0 : P.miss + 1; P.price *= ok ? 1.05 : .88; P.expect = Math.max(5e5, ok ? Math.max(e.got, e.want) * 1.05 : e.got * 1.08);
      const pay = fake ? 0 : Math.min(Math.max(0, S.cash * .8), Math.max(0, e.got) * a); if (pay) { S.cash -= pay; this.note('divi', -pay); S.purse += pay * S.own; P.trust *= a > .4 ? 1.04 : 1.015; } else if (!fake && e.got > 0) P.trust *= .98;
      if (!ok && S.own < .5) { if (P.miss > 2) this.finish('fired', P.price * P.units); else if (P.miss === 2) S.events.push({ type: 'board' }); } return Math.round(pay * S.own);
    },
    exposed() { const S = this.S, P = S.pub, fine = Math.round(P.cook * .6); P.trust *= .3; P.price *= .32; P.cook = 0; P.faked = 0; S.cash -= fine; this.note('fines', -fine); for (const s of S.shops) s.rep = clamp(s.rep - 15, 3, 100); Object.values(S.staff).forEach(p => this.warm(p, -.4)); const out = S.own < .5; S.events.push({ type: 'fraud', fine, out }); },
    mine() { const P = this.S.pub; return P ? P.price * P.units * this.S.own : 0; },
    sellMine() { const S = this.S, P = S.pub; if (!P || S.day < P.day + 84 || S.own < .06) return 0; const n = Math.round(P.price * P.units * .05 * .97); S.own -= .05; S.purse += n; P.trust *= .97; P.price *= .97; return n; },
    putIn(n) { const S = this.S; n = Math.min(n, S.purse); if (n <= 0) return 0; S.purse -= n; S.cash += n; this.note('raise', n); return n; },
    // ---- other countries ----------------------------------------------------------------------------
    scout(c) { // three days away in a row
      const S = this.S; if (S.errands.some(e => e.id.startsWith('trip'))) return false; let d = S.day + 1; const busy = x => { const p = S.plan[x]; return p && p.k !== 'shop' && p.k !== 'rest'; }; while (busy(d) || busy(d + 1) || busy(d + 2)) d++;
      for (let i = 0; i < 3; i++) { const id = `trip${i}-${c}`; S.errands.push({ id, label: `${D.ABROAD[c].name}, day ${i + 1} of 3`, short: 'Away', place: 'hall', from: d + i, until: d + i, ok: i === 2 ? { trip: c } : { say: '' } }); S.plan[d + i] = { k: 'errand', id }; } return d;
    },
    landed(c) { const S = this.S, a = S.abroad[c]; if (a) { a.seen = S.day; a.slack = 0; this.say(`You looked at everything in ${D.ABROAD[c].name}. People work better when somebody comes.`, 'good'); } else { const f = S.fit = S.fit || {}; if (!f[c]) f[c] = .6 + this.rnd() * .65; S.know[c] = clamp(f[c] + (this.rnd() - .5) * .12, .5, 1.35); S.events.push({ type: 'scouted', c }); } },
    goAbroad(c, how) { const S = this.S, x = D.ABROAD[c], f = S.fit = S.fit || {}; if (S.abroad[c] || S.cash < x.cost) return false; if (!f[c]) f[c] = .6 + this.rnd() * .65; this.book('build', -x.cost); S.abroad[c] = { how, from: S.day, ready: S.day + 42, seen: S.day, slack: 0, open: false, weeks: [], sum: 0 }; return true; },
    abroadDay() {
      const S = this.S, B = Object.keys(S.abroad); for (const c of B) {
        const a = S.abroad[c], x = D.ABROAD[c]; if (S.day < a.ready) continue; if (!a.open) { a.open = true; a.seen = S.day; this.say(`Your business in ${x.name} is open.`, 'good'); }
        const local = a.how === 'local', fit = Math.min(1.35, S.fit[c] + (local ? .22 : 0)), r = this.rate(c); if (S.day - a.seen > 42) a.slack = Math.min(.35, a.slack + (local ? .001 : .004)); const start = clamp((S.day - a.ready + 14) / 56, 0, 1), sold = x.sales * fit * start * (1 - a.slack) * (S.slump ? .92 : 1) * (.85 + this.rnd() * .3), fixed = x.sales * .5, goods = sold * .24;
        let net = (sold - fixed - goods) * r; if (local && net > 0) net *= .75; this.book('sales', sold * r); this.book('abroad', -(sold * r - net)); a.sum += net; a.all = (a.all || 0) + net; if (this.dow(S.day) === 6) { a.weeks.push(Math.round(a.sum)); if (a.weeks.length > 12) a.weeks.shift(); a.sum = 0; }
      }
    },
    goHome(c) { const S = this.S, x = D.ABROAD[c]; if (!S.abroad[c]) return false; this.book('abroad', -x.cost * .15); delete S.abroad[c]; return true; },
    fxWeek() {
      const S = this.S, F = S.fx; for (const k in F) F[k] = clamp(F[k] * (1 + (this.rnd() - .5) * .022) + (1.05 - F[k]) * .012, .6, 1.9);
      if (this.reach() > 2 && this.rnd() < .011 && S.day - (S.lastFall || -999) > 200) { S.lastFall = S.day; const by = .18 + this.rnd() * .14; for (const k in F) F[k] = Math.min(1.9, F[k] * (1 + by)); this.shock('fuel', by * .9, 'The peso fell', true); this.shock('goods', by * .6, 'The peso fell', true); S.events.push({ type: 'peso', by }); }
    },
    // ---- called by the simulation -----------------------------------------------------------------------
    ownerMorning() { const S = this.S; this.slumpMorning(); this.shieldMorning(); this.bigMorning(); this.saleMorning(); this.rescueMorning(); if (S.float && S.day >= S.float.day && !S.events.some(e => e.type === 'ipo')) S.events.push({ type: 'ipo' }); if (this.dow(S.day) === 0) { this.fxWeek(); this.stockWeek(); if (S.shops.length > 2) { const say = S.riskSaid = S.riskSaid || {}, r = this.risks().find(r => r.lv > 1 && S.day - (say[r.id] || -99) > 70); if (r) { say[r.id] = S.day; this.say(`Danger sign: ${low(r.name)}. See Business, Health check.`, 'bad'); } } } },
    ownerNight(profit) { const S = this.S; this.abroadDay(); S.ownWeek = (S.ownWeek || 0) + profit; if (this.dow(S.day) === 6) { for (const s of S.shops) { s.weeks = (s.weeks || []).concat(Math.round(s.lastWeek || 0)).slice(-6); } if (S.outside && !S.pub && S.ownWeek > 0) this.book('share', -S.ownWeek * S.outside); S.ownWeek = 0; } },
    buyOutCost() { return nice(this.firmWorth() * this.S.outside * 1.25); },
    buyOut() { const S = this.S, c = this.buyOutCost(); if (S.pub || !S.outside || S.cash < c) return false; S.cash -= c; this.note('raise', -c); S.own = 1; S.outside = 0; return true; },
    endOutside() { const S = this.S; S.big = null; S.shield = null; S.buyer = S.float = null; S.abroad = {}; S.pub = null; S.own = 1; S.outside = 0; }, // the company is gone, and so is everyone who owned a part of it
  };
  const add = Sim => { for (const k in more) Sim.prototype[k] = more[k]; };
  if (node) module.exports = add; else add(root.Sim);
})(this);
