// A lot to let: check the place, and choose which business goes in it. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA;
  const low = t => t[0].toLowerCase() + t.slice(1), FAR = 9e5;
  const add = {
    lotFree(id) { // '' when you can put something in it
      const S = this.S, d = S.deals[id]; if (!D.LOTS[id] || id === 'stand' || this.shop(id) || (S.sites || {})[id]) return 'This one is taken.';
      return !d || d.state === 'hidden' && !d.sought ? '' : d.state === 'open' || d.sought ? 'You are talking about this place. Finish that first.' : 'This one is taken.';
    },
    lotsFree() { const O = ['old', 'pier', 'up', 'coast', 'city'], home = this.S.shops.length ? this.dist(this.S.shops[0].id) : 'old', at = k => this.dist(k) === home ? -1 : O.indexOf(this.dist(k)); return Object.keys(D.LOTS).filter(k => !this.lotFree(k)).sort((a, b) => at(a) - at(b) || !!D.DEALS[a] - !!D.DEALS[b]); }, // every place for rent, the ones near your first shop first
    lotKinds(id) { const O = [...new Set(this.S.shops.map(s => s.type))]; return [...new Set([...(D.DEALS[id] ? [id] : []), ...O, ...Object.keys(D.START)])].filter(k => k !== 'stand' || O.includes(k) || D.START[k]); }, // what it was made for, what you already have, and every small business
    lotPlan(type, id) { this.spotAt = id; try { return this.branchPlan({ type }, this.dist(id), type); } finally { this.spotAt = ''; } },
    lotGuess(type, id) { // an ordinary day with others working there: first, and day: once the trade is known. A guess: the real place can be better or worse
      const x = this.lotPlan(type, id), s = this.constructor.shop(id, this.S.day, {}, type), T = D.TYPES[type], own = !!this.S.land[id]; s.rent = x.rent; s.rep = 60; s.mk = { fair: 1, e: 1.6 }; if (this.creep()) { s.price = this.fairNew(s); this.costMark(s); }
      const look = known => { if (known) s.known = true; let n = 0, k = 0; for (let d = this.S.day + 1; d < this.S.day + 15; d++) if (this.weather(d) !== 'storm') { n += this.demand(s, d, false); k++; } n /= k || 1; const crew = this.needed(s), open = crew > 1 ? 1 : 6 / 7, got = this.served(s, n, crew) * .93; return { n: Math.round(got), crew, day: Math.round((open * (got * (s.price - this.unitCost(s) * (T.stock ? 1.14 : 1)) - crew * 550 * this.wages()) - (own ? 0 : x.rent)) / 50) * 50 }; };
      const a = look(false), b = look(true); return { ...x, rent: own ? 0 : x.rent, n: a.n, crew: b.crew, first: a.day, day: b.day, back: b.day > 0 ? Math.ceil((x.cost - Math.min(0, a.day) * 28) / b.day / 5) * 5 : 0, fit: this.fitOf(type, id) };
    },
    lotFrom(type) { const own = this.S.shops.filter(s => s.type === type), L = own.length ? own : D.START[type] ? this.S.shops : [], ok = s => this.growNeeds(s).every(x => x[1]); return L.find(ok) || null; }, // the shop that pays for it, in the eyes of the landlord
    lotWait() { // '' or what a landlord wants to see first: one shop of yours that does well
      const S = this.S; if (this.learning()) return 'First learn to run the shop you have.'; if (S.shield) return 'Not while the court protects you.'; if (!S.shops.length) return 'First you need a shop.';
      if (S.shops.some(s => this.growNeeds(s).every(x => x[1]))) return ''; const s = S.shops.slice().sort((a, b) => this.growNeeds(a).filter(x => !x[1]).length - this.growNeeds(b).filter(x => !x[1]).length)[0], x = this.growNeeds(s).find(x => !x[1]); return `A landlord wants to see one good shop first. Your ${this.called(s)}: ${low(x[0])} (${x[2]}).`;
    },
    lotNo(type, id) { // why this business cannot go there today. '' when it can
      const a = this.lotFree(id) || this.lotWait() || this.mayBranch({ type }, type); if (a) return a; if (!this.lotFrom(type)) return `First your other ${low(D.TYPES[type].name)} must do well.`;
      const c = this.lotPlan(type, id).cost; return this.S.cash < c ? `₱${Math.round(c - this.S.cash).toLocaleString('en-US')} short` : '';
    },
    lotPut(type, id) { // the builders come tomorrow
      const S = this.S, s = !this.lotNo(type, id) && this.lotFrom(type); if (!s) return ''; this.spotAt = id; let k = ''; try { k = this.branch(s.id, this.dist(id), type); } finally { this.spotAt = ''; }
      if (k && S.deals[k]) { S.deals[k] = { state: 'running', own: 1, out: true, met: 0, back: S.day + FAR, trend: S.deals[k].trend, steps: Object.fromEntries(Object.keys(D.STEPS).map(x => [x, true])) }; }
      return k;
    },
    lotsBack() { const S = this.S; for (const k in S.deals) { const d = S.deals[k]; if (d.own && !this.shop(k) && !(S.sites || {})[k]) S.deals[k] = { state: 'hidden', met: 0, back: S.day + 30, no: S.day + 7, trend: d.trend }; } }, // you gave it up: the owner lets it again
  };
  const put = Sim => {
    const P = Sim.prototype; for (const k in add) { if (P[k]) throw Error('name taken: ' + k); P[k] = add[k]; }
    const free = P.freeSpots; P.freeSpots = function (d) { const L = free.call(this, d), k = this.S.flow && this.spotAt; return k && D.DEALS[k] && !this.lotFree(k) && (!d || this.dist(k) === d) ? [k, ...L] : L; };
    const end = P.endDay; P.endDay = function () { const r = end.call(this); if (this.S.flow) this.lotsBack(); return r; };
  };
  if (node) module.exports = put; else put(root.Sim);
})(this);
