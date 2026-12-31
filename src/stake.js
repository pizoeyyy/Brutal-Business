// Counter offers, and money in a business that somebody else runs. Runs in Node too.
// A counter offer: four ways to ask for other terms. Each one has a good and a bad side, and you may ask once.
// A stake: you pay a part, they open it and run it, and every Sunday you get your part of the profit. You decide nothing, and you can lose all of it.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), low = n => n.toLowerCase(), peso = n => '₱' + Math.round(n).toLocaleString('en-US'), nice = n => { const k = n > 1e6 ? 10000 : n > 1e5 ? 1000 : n > 1e4 ? 500 : 100; return Math.round(n / k) * k; };
  const S1 = { SIZES: [.1, .2, .4], FAIR: .6, KEEP: .85, MIN: 75, MOST: 6, LOCK: 28, WEEKS: 12, VOICE: .4, GOOD: 170, FAIRD: 230, SLOW: 350 };
  // SIZES: how much of the price you can pay. FAIR: money buys a smaller part, because they do the work. KEEP: what is left after somebody is paid to run it. WEEKS: a part is sold for so many weeks of its money.
  const add = {
    // ---- counter offers -----------------------------------------------------------------------
    counterTerms(id, k) {
      const x = D.DEALS[id], b = this.termsOf(id, false), day = Math.max(100, this.constructor.WORTH.EARNS[id]); if (k === 'less') return { ...this.termsOf(id, true), better: 'less' }; const t = { ...b, better: k };
      if (k === 'now') { t.cost = nice(b.cost + b.share / 2 * day * 75); t.share = Math.round(b.share * 50) / 100; }
      else if (k === 'fund') { const f = nice(x.cost * .25); t.fund = b.fund + f; t.share = Math.min(.49, Math.round((b.share + clamp(f / (day * 100), .05, .3)) * 100) / 100); }
      else if (k === 'hard') { if (b.share) t.share = Math.round(b.share * 30) / 100; else t.cost = nice(b.cost * .75); }
      return t;
    },
    counters(id) { // what you can ask for: [key, how likely in words]
      const b = this.termsOf(id, false); return ['less', b.share >= .1 && 'now', b.fund < D.DEALS[id].cost * .5 && 'fund', 'hard'].filter(Boolean).map(k => ({ k, odds: this.counterOdds(id, k), terms: this.counterTerms(id, k) }));
    },
    counterOdds(id, k) { const S = this.S, st = this.shop('stand') || S.shops[0], base = .2 + st.rep / 220 + S.health / 330 + (S.deals[id].soft || 0); return clamp({ less: base, now: .92, fund: .5 + base * .4, hard: base * .4 }[k], .05, .95); },
    counter(id, k) { // yes, no, or gone: they walk away. You may ask once
      const S = this.S, d = S.deals[id]; if (d.asked || d.better) return 'no'; d.asked = k; const o = this.counterOdds(id, k) + (d.nat === 'runs' ? .3 : 0); // somebody who will not pay anyway says yes to everything
      if (this.rnd() < o) { d.better = k; return 'yes'; } return k === 'hard' && this.rnd() < .4 ? 'gone' : 'no';
    },
    // ---- what a part costs, and what it brings --------------------------------------------------
    stakeOffer(id, i, safe) {
      const S = this.S, d = S.deals[id], day = Math.max(0, this.dealDay(id)), full = Math.max(D.DEALS[id].cost * S.eco.ix.build, this.constructor.WORTH.EARNS[id] * S1.MIN), put = Math.max(1000, nice(D.DEALS[id].cost * S1.SIZES[i])), part = Math.round(put / full * S1.FAIR * 1000) / 1000, earn = part * day * S1.KEEP;
      const met = Math.min(3, d.met || 0), w = .4 - .06 * met, off = 1 + (this.fate('stake' + id) - .5) * w * .6, real = earn > 0 ? put / earn * off : 1e9, lo = Math.round(real * (1 - w * .4) / 10) * 10, hi = Math.round(real * (1 + w * 1.2) / 10) * 10, mid = (lo + hi) / 2;
      return { i, put, part, deed: safe ? this.stakeDeed(id, i) : 0, day: earn / off, lo, hi, mid, grade: mid > S1.SLOW ? 'bad' : mid > S1.FAIRD ? 'slow' : mid > S1.GOOD ? 'fair' : 'good', voice: S1.SIZES[i] >= S1.VOICE, build: D.DEALS[id].build };
    },
    stakeSizes(id) { return S1.SIZES.map((x, i) => i).filter(i => i > 1 || D.DEALS[id].cost * S1.SIZES[i] >= 4000); }, // a part that is too small is not worth a phone call
    stakeDeed(id, i) { return Math.max(1500, Math.round(D.DEALS[id].cost * S1.SIZES[i] * .04 / 100) * 100); },
    mayStake(id) { // empty: yes. Otherwise the reason
      const S = this.S, d = S.deals[id]; if (!d || d.state !== 'open') return 'Nobody is talking to you about it'; if (!d.met) return 'Meet them once first'; if (S.shield) return 'Not while the court protects you'; if ((S.stakes || []).length >= S1.MOST) return `You already have a part of ${S1.MOST} businesses. Sell one first`; return '';
    },
    invest(id, i, safe) {
      const S = this.S, d = S.deals[id], x = this.stakeOffer(id, i, safe); if (this.mayStake(id) || S.cash < x.put + x.deed) return false; this.book('invest', -x.put); if (x.deed) this.book('other', -x.deed);
      (S.stakes = S.stakes || []).push({ id, who: this.who(id), look: this.lookOf(id), nat: d.nat || 'fine', put: x.put, part: x.part, voice: x.voice, safe: !!safe, day: S.day, open: S.day + x.build, q: .78 + this.fate('run' + id + S.day) * .44, h: .75, sum: 0, hid: 0, weeks: [], flee: d.nat === 'runs' ? S.day + x.build + 14 + Math.floor(this.rnd() * 70) : 0 });
      for (const n in S.plan) if (n > S.day && S.plan[n].id === id && ['meet', 'step'].includes(S.plan[n].k)) delete S.plan[n]; S.errands = S.errands.filter(e => !e.ok.vet || e.ok.vet[0] !== id); S.events = S.events.filter(e => !(['terms', 'vetted', 'met', 'call'].includes(e.type) && e.id === id));
      d.state = 'stake'; d.ready = false; delete d.better; delete d.asked; this.say(`You own ${this.partWord(x.part)} of a ${low(D.TYPES[id].name)}. ${this.who(id)} opens it in ${x.build} days.`, 'good'); return true;
    },
    partWord(p) { return `${p < .1 ? Math.round(p * 1000) / 10 : Math.round(p * 100)}%`; },
    stakeOf(id) { return (this.S.stakes || []).find(k => k.id === id); },
    stakeEnd(k) { const S = this.S, d = S.deals[k.id]; S.stakes = S.stakes.filter(x => x !== k); Object.assign(d, { state: 'hidden', met: 0, back: S.day + 45, no: S.day + 21 }); },
    lastThings() { const a = this.dumpStakes(); return (this.S.cash < 0 ? this.dumpLand() : 0) || a; }, // what can be sold before a shop has to go
    stakeWeek(k) { return this.seaOf(k.id, this.S.day) * k.part * Math.max(0, this.dealDay(k.id)) * 7 * S1.KEEP * k.q; }, // an ordinary week, for you
    stakeNight() { // every evening. Nothing here draws luck when you own no part of anything
      const S = this.S; if (!S.stakes || !S.stakes.length) return; const sunday = this.dow(S.day) === 6;
      for (const k of S.stakes.slice()) {
        if (S.day < k.open) continue; if (S.day === k.open) this.say(`${k.who} opened the ${low(D.TYPES[k.id].name)}. ${this.partWord(k.part)} of the profit is yours.`, 'good');
        if (k.flee && S.day >= k.flee) { const back = k.safe ? Math.round(k.put * .6) : 0, lost = k.put - back; if (back) this.book('invest', back); S.wrongs = (S.wrongs || []).concat({ name: k.who, look: k.look, took: lost, proof: k.safe ? 2 : 1, id: k.id, day: S.day }).slice(-6); this.stakeEnd(k); S.events.push({ type: 'stakegone', id: k.id, who: k.who, look: k.look, put: k.put, sum: k.sum, back }); continue; }
        if (k.shut && S.day >= k.shut) { this.stakeShut(k); continue; } // your help was not enough
        if (!sunday) continue; k.h = clamp(k.h + (1 - k.h) * .14 + (this.rnd() - .5) * .52 - (S.slump ? .05 : 0), 0, 1.25); const full = this.stakeWeek(k) * k.h * Math.min(1, (S.day - k.open + 1) / 7), skim = k.nat === 'skims' && S.day >= (k.shy || 0) ? full * .3 : 0, pay = Math.round(full - skim); k.hid += Math.round(skim); k.sum += pay; k.weeks.push(pay); if (k.weeks.length > 12) k.weeks.shift(); this.book('stake', pay);
        if (k.h < .45 && !k.shut && S.day > (k.calm || 0) && !S.events.some(e => e.type === 'stakeask')) { k.calm = S.day + 56; S.events.push({ type: 'stakeask', id: k.id, amt: nice(k.put * .3) }); }
      }
    },
    stakeShut(k) { // it closes. A little comes back from what was sold
      const back = Math.round(k.put * (.12 + this.rnd() * .18)); this.book('invest', back); this.stakeEnd(k); this.S.events.push({ type: 'stakeshut', id: k.id, who: k.who, look: k.look, put: k.put, sum: k.sum, back });
    },
    stakeHelp(id, yes) { // they need more money. Paying helps, and is never a promise
      const S = this.S, k = this.stakeOf(id); if (!k) return ''; const amt = nice(k.put * .3);
      if (yes) { if (S.cash < amt) return ''; this.book('invest', -amt); k.part = Math.round(k.part * 1.2 * 1000) / 1000; k.put += amt; if (this.rnd() < .2) { k.h = .35; k.shut = S.day + 14; } else k.h = .85; return 'paid'; }
      if (this.rnd() < .45) { this.stakeShut(k); return 'shut'; } k.h = .55; return 'held';
    },
    bookCost(k) { return k.voice || this.S.office.accountant ? 0 : Math.max(1000, Math.round(k.put * .01 / 100) * 100); },
    seeBooks(id) { // look at what they really earned
      const S = this.S, k = this.stakeOf(id), c = k && this.bookCost(k); if (!k || S.day < k.open + 14 || S.day < (k.seen || -99) + 14 || S.cash < c) return false; if (c) this.book('other', -c); k.seen = S.day; const p = S.office.accountant || S.office.auditor ? .95 : .75; k.found = k.hid > 0 && this.rnd() < p ? k.hid : 0; return k.found ? 'bad' : 'fine';
    },
    claimBack(id) { const S = this.S, k = this.stakeOf(id); if (!k || !k.found) return 0; const n = Math.round(k.found * (k.safe ? .9 : .6)); this.book('stake', n); k.sum += n; k.hid = k.found = 0; k.shy = S.day + 56; return n; }, // for two months they know that you look. It does not make them honest
    stakeWorth(k) { const S = this.S; if (S.day < k.open + S1.LOCK) return Math.round(k.put * .5); const L = k.weeks.slice(-4), a = L.length ? L.reduce((x, y) => x + y, 0) / L.length : 0; return Math.round(clamp(a * S1.WEEKS, k.put * .15, k.put * 1.1) / 100) * 100; },
    maySellStake(k) { return this.S.day >= k.open + S1.LOCK; },
    sellStake(id, hurry) { const k = this.stakeOf(id); if (!k || !hurry && !this.maySellStake(k)) return 0; const n = Math.round(this.stakeWorth(k) * (hurry ? .8 : 1)); this.book('invest', n); this.stakeEnd(k); return n; },
    dumpStakes() { // before the lenders come for your shops
      const S = this.S; let n = 0, c = 0; for (const k of (S.stakes || []).slice().sort((a, b) => this.stakeWorth(b) - this.stakeWorth(a))) { if (S.cash >= 0) break; n += this.sellStake(k.id, true); c++; } if (c) this.say(`You had to sell your part of ${c > 1 ? c + ' businesses' : 'a business'} in a hurry: ${peso(n)}.`, 'bad'); return c;
    },
  };
  const put = Sim => { for (const k in add) if (Sim.prototype[k]) throw new Error('taken: ' + k); Object.assign(Sim.prototype, add); Sim.STAKE = S1; };
  if (node) module.exports = put; else put(root.Sim);
})(this);
