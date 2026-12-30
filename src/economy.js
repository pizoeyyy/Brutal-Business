// The economy around you: prices that go up and down, good and bad years, interest, and what customers will accept.
// Methods added to Sim. No DOM here.
(function (root) {
  const node = typeof module !== 'undefined', D = node ? require('./data.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), K = Object.keys(D.MARKETS), ones = () => Object.fromEntries(K.map(k => [k, 1]));

  const more = {
    ecoState() { const S = this.S; if (S.eco) { S.eco.hit = S.eco.hit || {}; return; } S.eco = { ix: ones(), push: Object.fromEntries(K.map(k => [k, 0])), hist: Object.fromEntries(K.map(k => [k, [1]])), why: {}, said: {}, hit: {}, ok: {}, lock: {}, temp: 0, aim: 0, rate: 1, next: Math.max(S.day + 6, 35) }; },
    // ---- what a business feels ------------------------------------------------------
    uses(s) { const t = D.TYPES[s.type]; return D.USES[s.type] || D.USES[t.style]; }, // how much of its supplies is food, gasoline and so on
    lockOf(s) { const L = this.S.eco.lock[D.TYPES[s.type].style]; return L && this.S.day < L.until ? L : null; },
    basket(s) { const E = this.S.eco, L = this.lockOf(s), ix = L ? L.at : E.ix, U = this.uses(s); let n = 1; for (const k in U) n += U[k] * (ix[k] - 1); n -= (U.power || 0) * this.ownPower(s); return L ? n * 1.02 : n; }, // 1 is the normal price of its supplies
    fuel() { return this.S.eco.ix.fuel; },
    vanDay() { return Math.round(D.VAN.day * (.5 + .5 * this.fuel())); },
    accepts(s) { const n = this.S.eco.ok[s.type] || 1; return D.TYPES[s.type].style === 'energy' ? n * (.35 + .65 * this.S.eco.ix.power) : n; }, // when everyone's costs rise, customers slowly get used to higher prices
    boom(s) { const x = this.S.eco.temp, k = 1 - (D.SLUMP[s.type] || D.SLUMP[D.TYPES[s.type].style]); return this.S.slump ? 1 : 1 + x * k * (x > 0 ? .5 : .25); },
    wages() { return 1 + this.S.eco.temp * .1; }, // what new people ask for
    interest(base) { return base * this.S.eco.rate; },
    extra(k) { // what this price costs (or saves) you on an ordinary day, against normal
      const S = this.S, d = S.eco.ix[k] - 1; let n = 0; for (const s of S.shops) { if (this.lockOf(s)) continue; n += this.worthOf(s) * (this.uses(s)[k] || 0) * d; } if (k === 'fuel') n += this.haulBase() * d + (S.vans || 0) * (this.vanDay() - D.VAN.day); return n;
    },
    worthOf(s) { const t = D.TYPES[s.type]; return t.cost * t.demand * this.vol(s); },
    haulBase() { return this.S.shops.reduce((a, s) => a + (this.haul(s) ? this.worthOf(s) * D.HAUL[this.dist(s.id)] : 0), 0); },
    mainly(s) { const U = this.uses(s), ix = this.S.eco.ix; return Object.keys(U).sort((a, b) => Math.abs(U[b] * (ix[b] - 1)) - Math.abs(U[a] * (ix[a] - 1)))[0]; }, // the price that moves its costs most
    askFor(k) { const L = Object.keys(D.STYLES).filter(x => this.canAsk(x) && !this.S.errands.some(e => e.id === 'tie-find-' + x)).map(x => [x, this.S.shops.filter(s => D.TYPES[s.type].style === x).reduce((a, s) => a + this.worthOf(s) * (this.uses(s)[k] || 0), 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0]; return L ? L[0] : null; }, // where another supplier would help most against this price
    canLock(style) { const E = this.S.eco, L = E.lock[style], p = this.sup(style); return !(L && this.S.day < L.until) && this.tie(p.warm[p.at]) > 1; },
    lockPrice(style) { if (!this.canLock(style)) return false; this.S.eco.lock[style] = { at: { ...this.S.eco.ix }, until: this.S.day + 56 }; return true; },
    // ---- the news --------------------------------------------------------------------------
    shock(k, by, why, quiet) { // a price is pushed, and slowly comes back
      const E = this.S.eco; E.push[k] = clamp(E.push[k] + by, -.35, .55); E.why[k] = why; if (!quiet) this.S.events.push({ type: 'market', k, by, why, first: !E.said[k] }); E.said[k] = this.S.day;
    },
    news() {
      const S = this.S, E = S.eco, m = D.date(S.day).m, L = D.NEWS.filter(n => (!n.months || n.months.includes(m)) && (n.by > 0 ? E.push[n.k] < .15 : E.push[n.k] > -.1) && n.why !== E.last && S.day - (E.hit[n.k] || -999) > 70 && this.touches(n.k)); E.next = S.day + 24 + Math.floor(this.rnd() * 26); if (!L.length) return;
      const n = this.pick(L), by = n.by * (.75 + this.rnd() * .5) * (this.reach() ? 1 : .5); E.last = n.why; E.hit[n.k] = S.day; /* small owners are spared the worst */ this.shock(n.k, by, n.why);
    },
    touches(k) { return k === 'build' ? S0(this) : this.S.shops.some(s => (this.uses(s)[k] || 0) >= .2) || k === 'fuel'; }, // news you cannot feel is not worth a card
    ecoWeek() {
      const S = this.S, E = S.eco; if (S.day < 15) return; const m = D.date(S.day).m, old = { ...E.ix };
      E.aim = S.slump ? -1 : clamp(E.aim * .93 + (this.rnd() - .48) * .55, -.6, 1); E.temp = clamp(E.temp + (E.aim - E.temp) * (S.slump ? .3 : .12), -1, 1);
      const season = { power: m >= 2 && m <= 4 ? .1 : 0, food: m === 11 ? .06 : m >= 5 && m <= 6 ? .03 : 0 };
      for (const k of K) { E.push[k] *= .87; const via = k === 'food' || k === 'goods' || k === 'build' ? (E.ix.fuel - 1) * .3 : k === 'power' ? (E.ix.fuel - 1) * .4 : 0, to = 1 + E.push[k] + (season[k] || 0) + via + E.temp * (k === 'build' ? .1 : .03); E.ix[k] = clamp(E.ix[k] + (to - E.ix[k]) * .6 + (this.rnd() - .5) * .022, .65, 1.7); E.hist[k].push(+E.ix[k].toFixed(3)); if (E.hist[k].length > 26) E.hist[k].shift(); if (Math.abs(E.push[k]) < .025) delete E.why[k]; }
      const all = K.reduce((a, k) => a + E.ix[k], 0) / K.length - 1; E.rate = clamp(E.rate + (1 + all * 2.2 + E.temp * .3 - E.rate) * .15, .7, 1.8);
      for (const k in S.landMo) S.landMo[k] += E.temp * .0015;
      for (const s of S.shops) { const t = D.TYPES[s.type], U = this.uses(s); let b = 1; for (const k in U) b += U[k] * (E.ix[k] - 1); const to = 1 + (b - 1) * t.cost / t.price * .9; E.ok[s.type] = (E.ok[s.type] || 1) + (to - (E.ok[s.type] || 1)) * .14; }
      for (const k in E.lock) if (S.day >= E.lock[k].until) { delete E.lock[k]; this.say(`Your price agreement for ${D.STYLES[k].name.toLowerCase()} ended. You pay what everyone pays again.`); }
      const big = K.filter(k => Math.abs(E.ix[k] / old[k] - 1) > .07 && this.touches(k) && S.day - (E.said[k] || -99) > 13)[0]; if (big) { E.said[big] = S.day; this.say(`${D.MARKETS[big].name} ${E.ix[big] > old[big] ? 'went up' : 'got cheaper'} by ${Math.round(Math.abs(E.ix[big] / old[big] - 1) * 100)}% this week.`, E.ix[big] > old[big] ? 'bad' : 'good'); }
    },
    ecoMorning() { const S = this.S, E = S.eco; if (this.dow(S.day) === 0) this.ecoWeek(); if (S.day >= E.next && !S.events.length) this.news(); },
    outlook() { const S = this.S, x = S.eco.temp; return S.slump ? 'hard' : x > .35 ? 'good' : x < -.3 ? 'slow' : 'normal'; },
  };
  const S0 = g => Object.values(g.S.deals).some(d => d.state === 'signed' && !d.paid) || g.S.shops.length > 1;
  const add = Sim => { for (const k in more) Sim.prototype[k] = more[k]; };
  if (node) module.exports = add; else add(root.Sim);
})(this);
