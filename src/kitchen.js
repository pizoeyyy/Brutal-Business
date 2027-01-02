// Three habits of a shop that makes things in advance: cook twice a day, pay the supplier in the evening, half price in the last hour. Each one has a price. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = n => Math.round(n).toLocaleString('en-US');
  const LAST = 47, PEAK = { early: [.02, .5], noon: [.3, .42], late: [.48, .52] }, PART = .52, AT = .46, GAS = 1.03, WAIT = 1.02, FEWER = .97, TRUST = 2, CHEAP = .5, LIFT = { veggie: 1.14, stand: 1.1, fishball: 1.08, donut: 1.06, kwek: 1.06, iskrambol: 1.06, meat: 1.05 }; // LIFT: more people for the ones that could not live from it
  const add = {
    makes(s) { return !!(this.S.flow && D.TYPES[s.type].stock); }, // only these shops have to guess how many
    cooksTwice(s) { return this.makes(s) && s.twice !== 0; },
    halfOn(s) { return this.makes(s) && !!s.half; },
    eveMay(s) { return this.makes(s) && this.supOf(s).tie >= TRUST; }, // you are a regular: they wait until the evening
    eveOn(s) { return !!s.eve && this.eveMay(s) && !(this.S.tab && !this.S.tab.cut); },
    setHabit(id, k, on) { const s = this.shop(id); if (!s || !this.makes(s) || !['twice', 'half', 'eve'].includes(k) || k === 'eve' && on && !this.eveMay(s)) return false; if (k === 'twice') s.twice = on ? 1 : 0; else if (on) s[k] = 1; else delete s[k]; return true; },
    firstPart(s) { return this.cooksTwice(s) ? PART : 1; }, // how much of the day is made before you open
    supCash(s) { return this.eveOn(s) ? Math.max(0, this.S.cash) + D.TYPES[s.type].demand * this.vol(s) * 2.2 * this.unitCost(s) : this.S.cash; }, // what can be bought right now
    comeBy(s, t) { const p = PEAK[D.TYPES[s.type].peak] || [.31, .62], x = clamp(t / LAST, 0, 1); return .45 * x + .55 * clamp((x - p[0]) / p[1], 0, 1); }, // the part of the day's people who came until then, on a usual day
    spareOf(s) { return 1 + Math.max(0, this.leanOf(s) - .86) * .35; }, // how much too many they make at noon, to be safe
    noonCook(s, r) { // by now they know how the day goes: make what is still missing
      const S = this.S, seen = this.comeBy(s, S.t + 1), low = r.stock <= Math.max(3, r.made * .08) && S.t > 7; if (!low && seen < AT || S.t > 40) return; const plan = r.plan; delete r.plan; if (seen < .1) return;
      const per = r.sold > 8 ? (r.units || 0) / r.sold : 1.1, gone = (r.oops || {}).long || 0, est = Math.max(r.sold, r.ai * (r.g || 1) - gone * 1.15) * per / seen, want = Math.min(plan * 1.35, this.spareOf(s) * (.8 * est + .2 * plan / Math.max(.9, this.leanOf(s) * 1.06))), c = this.unitCost(s), all = Math.round((s.own ? Math.min(plan, want) : want) - r.made); if (all < 3) return;
      const n = Math.min(all, Math.max(0, Math.floor(this.supCash(s) / c))); if (n < all * .85) r.poor = Math.max(r.poor || 0, r.made + all); if (n < 1) return; this.forShop(s, () => this.buy(n * c)); r.costs += n * c; r.stock += n; r.made += n; r.noon = n; r.cook = S.t;
    },
    forShop(s, f) { const was = this.buyFor; this.buyFor = s; try { return f(); } finally { this.buyFor = was; } },
    evePay() { // the supplier comes by after closing. Not enough money: they wait, and they trust you less
      const S = this.S, owe = Math.round(S.eve || 0); if (!owe) return; S.eve = 0; S.cash -= owe; this.note('ontab', -owe); if (S.cash >= 0) { delete S.eveBad; return; }
      S.eveBad = (S.eveBad || 0) + 1; const K = [...new Set(S.shops.filter(s => this.eveOn(s)).map(s => D.TYPES[s.type].style))]; for (const k of K) { const p = this.sup(k); p.warm[p.at] = Math.max(0, p.warm[p.at] - 7); this.say(`You could not pay ${D.SUPPLIERS[k][p.at]} all of the ₱${num(owe)} tonight. They trust you less now.`, 'bad'); if (this.tie(p.warm[p.at]) < TRUST) { S.shops.forEach(s => { if (D.TYPES[s.type].style === k) delete s.eve; }); this.say(`${D.SUPPLIERS[k][p.at]} wants the money in the morning again.`, 'bad'); } }
    },
    lastHour(s, r) { // what is left goes for half the price, as long as somebody comes
      if (!this.halfOn(s) || !r.open || !(r.stock > 0)) return; const n = Math.min(Math.round(r.stock * .7), Math.round((r.units || 0) * .2) + 4), p = Math.round((r.price || s.price) * CHEAP); if (n < 1) return; r.stock -= n; r.rev += n * p; r.cheap = n; this.book('sales', n * p);
    },
    oneDay(s, make, need) { // a day with the usual surprises: { made, left, short }. The same rules as the real day
      const two = this.cooksTwice(s), half = this.halfOn(s), sp = this.spareOf(s), k = Math.max(.9, this.leanOf(s) * 1.06), R = { made: 0, left: 0, short: 0, cheap: 0 }; let n = 0;
      for (const a of [-.1, -.04, .04, .1]) for (const b of [-.1, -.05, 0, .05, .1]) { const plan = make * (1 + a), real = need * (1 + b); for (const e of two ? [-.1, 0, .1] : [0]) { const made = two ? Math.max(plan * PART, Math.min(plan * 1.35, sp * (.8 * real * (1 + e) + .2 * plan / k))) : plan; let l = Math.max(0, made - real); const ch = half ? Math.min(l * .7, real * .2 + 4) : 0; R.made += made; R.left += l - ch; R.cheap += ch; R.short += Math.max(0, real - made); n++; } }
      for (const q in R) R[q] /= n; return R;
    },
    habitWorth(s, k) { // what a habit brings you on an average day, in pesos. Less than 0: it costs you money
      const was = [s.twice, s.half, s.eve], f = on => { if (k === 'twice') s.twice = on ? 1 : 0; else s[k] = on ? 1 : 0; const x = this.extraCost(s, 'stk', this.styleNow(s)); return x ? x.net : 0; };
      try { return Math.round(f(true) - f(false)); } finally { ['twice', 'half', 'eve'].forEach((q, i) => { if (was[i] === undefined) delete s[q]; else s[q] = was[i]; }); }
    },
  };
  const put = Sim => {
    const P = Sim.prototype, wrap = (k, f) => { const was = P[k]; if (!was) throw Error('not there: ' + k); P[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b.length ? b : a), ...a); }; };
    for (const k in add) { if (P[k]) throw Error('name taken: ' + k); P[k] = add[k]; }
    for (const k of ['openShop', 'sell', 'menuNight']) wrap(k, function (f, s) { return this.forShop(s, () => f()); });
    wrap('buy', function (f, amt) { const s = this.buyFor; if (!s || this.closing || !this.eveOn(s)) return f(); this.S.eve = (this.S.eve || 0) + amt; this.note('supplies', -amt); this.note('ontab', amt); });
    wrap('runShop', function (f, s) { const r = this.T.shops[s.id]; if (r && r.plan && r.open) this.noonCook(s, r); return f(); });
    wrap('unitCost', function (f, s) { return f() * (this.cooksTwice(s) ? GAS : 1) * (s.eve && this.S.flow ? WAIT : 1); });
    wrap('demand', function (f, s) { return f() * (this.halfOn(s) ? FEWER : 1) * (this.S.flow && LIFT[s.type] || 1); });
    wrap('endDay', function (f) { if (!this.S.flow) return f(); for (const s of this.S.shops) { const r = this.T.shops[s.id]; if (r) this.lastHour(s, r); } this.evePay(); this.closing = true; try { return f(); } finally { this.closing = false; } });
  };
  if (node) module.exports = put; else put(root.Sim);
})(this);
