// Who you buy from: three sellers for each kind of business, what each one costs you now and later, and what the menu sold beside the main thing. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA;
  const FRIENDS = 3; // the step of a friendship that the card shows as "later"
  const add = {
    styleOf(s) { return D.TYPES[s.type].style; },
    buysFor(k) { return this.S.shops.filter(s => D.TYPES[s.type].style === k).sort((a, b) => this.worth0(b) - this.worth0(a)); }, // the shops that need this kind of supplies, biggest first
    costFrom(k, i, tie) { // what one piece costs in your biggest shop if you buy from seller i. tie: how well they know you, if not as now
      const s = this.buysFor(k)[0]; if (!s) return 0; const p = this.sup(k), at = p.at, w = p.warm; p.at = i; if (tie !== undefined) p.warm = w.map(() => D.TIES[tie][0]); const c = this.unitCost(s); p.at = at; p.warm = w; return c;
    },
    usualDay(s) { const H = s.hist.filter(h => h.open && h.units !== undefined).slice(-7); return H.length ? H.reduce((a, h) => a + h.units, 0) / H.length : D.TYPES[s.type].demand * this.vol(s); }, // pieces on an ordinary day
    dayFrom(k, i, tie) { // what a day of supplies costs, for all your shops that buy this
      const p = this.sup(k), at = p.at, w = p.warm; p.at = i; if (tie !== undefined) p.warm = w.map(() => D.TIES[tie][0]); const n = this.buysFor(k).reduce((a, s) => a + this.unitCost(s) * this.usualDay(s), 0); p.at = at; p.warm = w; return n;
    },
    sellerSides(k) { // for each of the three: how a day compares to the one you buy from now, what friendship is worth, and what a late delivery costs
      const s = this.buysFor(k)[0], base = this.dayFrom(k, this.sup(k).at), tie = i => Math.max(FRIENDS, this.tie(this.sup(k).warm[i])); if (!s) return [];
      return [0, 1, 2].map(i => ({ i, day: Math.round(this.dayFrom(k, i) - base), later: Math.round(this.dayFrom(k, i, tie(i)) - this.dayFrom(k, i)), late: D.SELLER[i].late, lose: D.SELLER[i].late ? Math.round(.4 * this.usualDay(s) * Math.max(0, s.price - this.costFrom(k, i))) : 0 }));
    },
    knowsYou(k, i) { // how well seller i knows you, what the next step brings, and how to get there
      const S = this.S, p = this.sup(k), n = i === undefined ? p.at : i, w = p.warm[n], t = this.tie(w), nx = D.TIES[t + 1], mine = n === p.at, gap = nx ? nx[0] - w : 0;
      return { w, t, mine, name: D.TIES[t][1], next: nx ? nx[1] : '', save: nx && this.buysFor(k).length ? Math.max(0, this.dayFrom(k, n) - this.dayFrom(k, n, t + 1)) : 0, visits: Math.ceil(gap / 20), days: mine && nx && nx[0] <= 45 ? Math.ceil(gap / .55) : 0, // buying alone makes you a regular, not a friend
        quiet: S.day - p.seen, left: mine && w >= 45 && !S.office.buyer ? 28 - (S.day - p.seen) : null };
    },
    metToday() { // everybody you got closer to today: [name, before, now, where to look]
      const S = this.S, L = [], add = (p, a, name, w, go) => { if (p && p.was && p.was[0] === S.day && w > a) L.push({ name, a, w, go }); };
      for (const k in S.sup) if (this.buysFor(k).length) { const p = S.sup[k]; if (p.was && p.was[2] === p.at) add(p, p.was[1], D.SUPPLIERS[k][p.at], p.warm[p.at], 'seller:' + k); }
      for (const id of this.partners()) { const p = S.pal[id]; if (p && p.was) add(p, p.was[1], this.who(id), p.warm, this.few() ? '' : 'company::ties:pal'); } return L;
    },
    sellerNews(k) { // a reason to look at your supplier tonight: [why, good or bad], or nothing
      const p = this.sup(k), L = this.buysFor(k), b = this.knowsYou(k); if (!L.length || this.S.office.buyer) return null; if (L.some(s => (this.T.shops[s.id] || {}).late)) return ['The delivery was late today', 0];
      const x = p.found && this.sellers(k).find(y => !y.mine && y.cut && y.now < this.costFrom(k, p.at) * .97); if (x) return [`${x.name} is cheaper for some weeks`, 1];
      return b.left !== null && b.left < 7 && b.left > -8 && !this.planned('errand', 'tie-sup-' + k) ? [`${D.SUPPLIERS[k][p.at]} has not seen you for ${Math.round(b.quiet / 7)} weeks`, 0, 'Visit'] : null;
    },
    sellers(k) { // the three, side by side
      const p = this.sup(k), L = [0, 1, 2].map(i => ({ i, name: D.SUPPLIERS[k][i], now: this.costFrom(k, i), then: this.costFrom(k, i, Math.max(FRIENDS, this.tie(p.warm[i]))), late: D.SELLER[i].late, tie: this.tie(p.warm[i]), mine: p.at === i, cut: p.deal && p.deal.i === i && this.S.day < p.deal.until ? p.deal.cut : 0 })), min = f => Math.min(...L.map(f));
      for (const x of L) { x.cheap = x.now === min(y => y.now); x.best = x.then === min(y => y.then); } return L;
    },
    pickSeller(k, i) { const p = this.sup(k); if (!D.SELLER[i]) return false; p.found = true; return this.switchTo(k, i); }, // you talked to all three, so you may change later
    newSeller(k) { return !this.sup(k).found && this.buysFor(k).length === 1 && !this.S.office.buyer; }, // the first business that needs this: somebody has to choose, and a buyer does it for you
    askSeller(k) { if (!this.newSeller(k) || this.S.events.some(e => e.type === 'seller')) return false; this.S.events.push({ type: 'seller', k, how: 'first' }); return true; },
    // ---- beside the main thing ----------------------------------------------------------------------
    sideDay(s) { // everything on the menu, and how it did on the last open day. just: people who took it in place of the main thing
      const h = s.hist.filter(x => x.open).pop(), M = h && h.menu || {}; return this.onMenu(s).map(([x, m]) => { const e = M[x.k]; return { x, m, day: e ? h.day : 0, n: e ? Math.round(e[0]) : 0, got: e ? e[2] : 0, left: e ? e[3] : 0, just: e ? Math.round(e[4] || 0) : 0 }; });
    },
    sideSky(x, day) { const w = this.forecast(day); return !x.wx || !this.known(day) ? 0 : x.wx === '-' ? w === 'rain' ? 1 : w === 'sun' ? -1 : 0 : w === 'sun' ? 1 : w === 'rain' ? -1 : 0; }, // does tomorrow's weather help it
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
