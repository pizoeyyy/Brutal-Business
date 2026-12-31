// Making a business bigger: expand it, put up a better building, or open the same thing again somewhere else.
// One shop can go all the way. It costs months, not only money. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), nice = n => { const k = n > 1e6 ? 10000 : n > 1e5 ? 1000 : 100; return Math.max(k, Math.round(n / k) * k); };
  const MORE = 1.25, CROWD = 340; // each expansion brings a quarter more people. Above CROWD a day one figure on the map stands for a small group
  const GROW = { size: { max: 10, days: n => 6 + n, name: 'More space' }, fl: { max: 7, days: n => 8 + n * 2, name: 'Better building' } };
  const FLOORS = ['Small place', 'Proper shop', 'Wide front', 'Two floors', 'Three floors', 'Corner house', 'Tower', 'Landmark'];
  const ONCE = ['canteen', 'solar', 'power', 'servers', 'app', 'boats', 'studio', 'builder']; // there is only room for one, but it can grow
  const ZONE = { old: [1, 1], pier: [.95, .9], up: [1.08, 1.15], coast: [1, 1.1], city: [1.2, 1.4] }; // customers and rent of a branch, by part of town
  const TOWN = { from: 60000, flat: .22 }; // what a day may sell before the town is nearly served, on top of the first day of that business. After that, twice as many reasons to come bring only a sixth more people
  const add = {
    // ---- how big -------------------------------------------------------------------------------
    vol(s) { return Math.pow(MORE, s.size || 0); }, // customers against the first day
    townOf(type) { const t = D.TYPES[type]; return TOWN.from + t.demand * t.price; },
    town(type, r) { const T = this.townOf(type); return r > T ? T * Math.pow(r / T, TOWN.flat) : r; }, // sales the town really has for this place, if r would come to a place without limits
    lift(s, x, sales) { // how much of x times more people is left, for a shop that sells this much today. 1: all of it
      const T = this.townOf(s.type), raw = sales > T ? T * Math.pow(sales / T, 1 / TOWN.flat) : sales; return clamp((this.town(s.type, raw * x) / Math.max(1, sales) - 1) / (x - 1), 0, 1);
    },
    sells(s) { const H = s.hist.filter(h => h.open).slice(-14); return H.length ? H.reduce((a, h) => a + h.rev, 0) / H.length : this.worth0(s); }, // on an ordinary day, lately
    room(s) { return Math.round(25 * this.lift(s, MORE, this.sells(s))); }, // how many percent more people the next expansion really brings. 25 is all of it
    fine(s) { return 1 + .05 * (s.fl || 0); }, // what people accept to pay in a better place
    slotsOf(s) { return D.TYPES[s.type].slots + Math.ceil((s.size || 0) / 2); }, // how many can work there
    topPrice(s) { return Math.round(D.TYPES[s.type].max * this.fine(s)); },
    steps(s) { return 1 + (s.size || 0) + (s.fl || 0) + (s.up || 0); }, // how many steps this one business has made
    firmSize() { return this.S.shops.reduce((a, s) => a + this.steps(s), 0); }, // the whole company: every shop, branch, expansion and better building counts one
    floorName(s, n) { return FLOORS[n === undefined ? s.fl || 0 : n]; },
    dry(s, wx) { return wx < 1 ? 1 - (1 - wx) * (1 - .1 * (s.fl || 0)) : wx; }, // rain matters less in a real building
    moreRent(s) { return Math.round(s.rent * .85 * (this.vol(s) - 1)); }, // for the extra space, also when the first lot is yours
    upkeep(s) { return Math.round(this.worth0(s) * .006 * (s.fl || 0)); },
    group(n) { return Math.max(1, Math.ceil(n / CROWD)); },
    kinNear(s) { return this.S.shops.filter(x => x !== s && x.type === s.type && this.dist(x.id) === this.dist(s.id)).length; }, // the same business next door takes some of its own customers
    zoneOf(s) { return (s.br ? ZONE[this.dist(s.id)][0] : 1) * Math.pow(.85, this.kinNear(s)); },
    // ---- may it grow ------------------------------------------------------------------------------
    growPlan(s, k) { // everything about the next step: cost, days, what it brings, what is missing
      const S = this.S, t = D.TYPES[s.type], G = GROW[k], n = s[k] || 0; if (n >= G.max) return { k, n, max: true }; const w = this.worth0(s), m = (t.price * this.fine(s) - t.cost) / (t.price * this.fine(s)), ix = S.eco.ix.build;
      const gain = k === 'size' ? .25 * (w * m * .85 * this.lift(s, MORE, w) - s.rent * .85 * this.vol(s) - 340 * this.wages() * this.vol(s)) : w * (.05 * .9 + .012) - w * .006 + w * m * (1 - Math.min(1, t.wx.rain)) * .02;
      const cost = nice(Math.max((D.START[s.type] ? 0 : D.scratch(s.type) * this.vol(s)) * (k === 'size' ? .2 : .08), w * (k === 'size' ? 2.8 : 3.2), gain * (k === 'size' ? 95 : 75)) * (.65 + .35 * Math.min(1, ((s.size || 0) + (s.fl || 0)) / 4)) * /* the first steps are small ones */ (this.perk('builder') ? .85 : 1) * ix), need = k === 'size' && (s.size || 0) >= 2 * (s.fl || 0) + 2 ? `A better building first. A ${FLOORS[s.fl || 0].toLowerCase()} has no room for more` : '';
      return { k, n, cost, days: G.days(n), gain: Math.max(0, gain), brings: this.brings(s, k), need, rent: k === 'size' ? Math.round(s.rent * .85 * this.vol(s) * .25) : 0, care: k === 'fl' ? Math.round(w * .006) : 0 };
    },
    brings(s, k) { // an honest guess at what the next step earns a day, from what this shop really sells
      const t = D.TYPES[s.type], w = this.worth0(s), R = this.sells(s), m = clamp((s.price - this.unitCost(s)) / s.price, .05, .9);
      const crew = Math.max(0, this.needed(Object.assign({}, s, { size: (s.size || 0) + 1 })) - Math.max(1, s.staff.length)); // people you would have to hire
      return Math.round((k === 'size' ? .25 * R * m * this.lift(s, MORE, R) - s.rent * .85 * this.vol(s) * .25 - (crew > 0 ? 450 * this.wages() : 0) : R * .045 + R * m * (1 - Math.min(1, t.wx.rain || 1)) * .03 - w * .006) / 10) * 10;
    },
    growNeeds(s) { // [what, done, how far, days left when only time is missing, how far from 0 to 1]
      const S = this.S, H = s.hist.filter(h => h.day > S.day - 15), P = Math.round(H.reduce((a, h) => a + h.profit, 0)), age = S.day - Math.max(s.opened, s.grown || 0), want = nice(this.worth0(s) * 14 * .08), wait = s.grown > s.opened ? 14 : 21;
      return [[s.grown > s.opened ? 'Two weeks since the last work' : 'Open for three weeks', age >= wait, `${clamp(age, 0, wait)} of ${wait} days`, Math.max(0, wait - age), clamp(age / wait, 0, 1)], [`₱${want.toLocaleString('en-US')} profit in two weeks`, P >= want, `₱${Math.max(0, P).toLocaleString('en-US')} so far`, 0, clamp(P / want, 0, 1)], ['Customers like it', s.rep >= 55, s.rep >= 55 ? 'They do' : 'Too many bad reviews', 0, clamp(s.rep / 55, 0, 1)]];
    },
    mayGrow(s) { return !s.work && !(s.party && this.S.day < s.party.day) && this.growNeeds(s).every(x => x[1]); },
    growDays(s, k, open) { return GROW[k].days(s[k] || 0) * (open ? 2 : 1); },
    workTime(s, k, open) { return k.startsWith('path:') ? this.pathDays(k.slice(5)) : GROW[k] ? this.growDays(s, k, open) : D.workDays(s.type, k, open); },
    workCost(s, k) { return k.startsWith('path:') ? this.pathPlan(s, k.slice(5)).cost : GROW[k] ? this.growPlan(s, k).cost : D.gearCost(s.type, k); },
    growNow(id, k, open, from) {
      const S = this.S, s = this.shop(id), x = s && GROW[k] && this.growPlan(s, k); if (!x || x.max || x.need || !this.mayGrow(s) || S.cash < x.cost || S.shield) return false; if (from && !this.mayWork(id, k, from)) return false;
      this.upOrder(s, k, x.cost); this.book('build', -x.cost); s.put = (s.put || 0) + x.cost; s.work = { kind: k, days: this.growDays(s, k, open), shut: !open, from: from || S.day + 1 }; return true;
    },
    grown(s, k) { // the builders are done
      const S = this.S; s[k] = (s[k] || 0) + 1; s.grown = S.day; s.batch = Math.round(s.batch * (k === 'size' ? MORE : 1)); if (k === 'fl' && s.know && s.know.survey) s.know.survey.best = Math.round(s.know.survey.best * this.fine(s) / (this.fine(s) - .05)); s.rep = clamp(s.rep + 3, 3, 100);
      this.say(`The ${this.called(s)} is bigger now: ${k === 'size' ? 'room for a quarter more people' : this.floorName(s).toLowerCase()}.`, 'good'); S.events.push({ type: 'grown', id: s.id, k });
    },
    shrink(id) { const s = this.shop(id); if (!s || !s.size || s.work || this.S.day - (s.grown || 0) < 28 || s.staff.length > this.slotsOf(Object.assign({}, s, { size: s.size - 1 }))) return false; s.size--; s.batch = Math.round(s.batch / MORE); s.grown = this.S.day; return true; }, // give the space back. The money is gone
    // ---- the same business again, somewhere else ------------------------------------------------------
    freeSpots(d) { return Object.keys(D.LOTS).filter(k => D.LOTS[k].spot && (!d || this.dist(k) === d) && !this.shop(k) && !(this.S.sites || {})[k]); },
    branches(type) { return this.S.shops.filter(s => s.type === type).length + Object.values(this.S.sites || {}).filter(x => x.type === type).length; },
    mayBranch(s, type) { type = type || s.type; return ONCE.includes(type) ? 'There is only room for one of these in town. It can still grow.' : this.branches(type) >= 6 ? 'Six of the same kind is all this town can take.' : ''; },
    branchPlan(s, d, type) {
      type = type || s.type; const t = D.TYPES[type], base = Math.max(D.START[type] ? D.START[type].cost * 1.5 : D.scratch(type) * .92, t.demand * t.price * 6), near = this.S.shops.filter(x => x.type === type && this.dist(x.id) === d).length + Object.keys(this.S.sites || {}).filter(k => this.S.sites[k].type === type && this.dist(k) === d).length;
      return { d, cost: nice(base * (.6 + .4 * ZONE[d][1]) * this.S.eco.ix.build), rent: Math.round(t.rent * ZONE[d][1] / 10) * 10, days: Math.ceil((D.DEALS[type] ? D.DEALS[type].build : D.START[type] ? 4 : 9) * (this.perk('builder') ? .5 : 1)) + 2, more: ZONE[d][0], near, spot: this.freeSpots(d)[0], haul: D.HAUL[d] || 0 };
    },
    branch(id, d, type) { // the same business, or another small one to start with
      const S = this.S, s = this.shop(id); if (!s || type && type !== s.type && !D.START[type] || this.mayBranch(s, type) || !this.growNeeds(s).every(x => x[1])) return ''; const x = this.branchPlan(s, d, type); if (!x.spot || S.cash < x.cost || S.shield) return '';
      this.book('build', -x.cost); (S.sites = S.sites || {})[x.spot] = { type: type || s.type, of: id, days: x.days, all: x.days, cost: x.cost, rent: x.rent }; return x.spot;
    },
    openBranch(k) {
      const S = this.S, x = (S.sites || {})[k], t = x && D.TYPES[x.type]; if (!x || x.days > 0) return false; const s = this.constructor.shop(k, S.day, {}, x.type), of = this.shop(x.of); delete S.sites[k];
      s.br = x.of; s.name = of && of.type !== x.type && !this.branches(x.type) ? t.name : `${(of && of.type === x.type && of.name || t.name).replace(/ \d+$/, '').slice(0, 19)} ${this.branches(x.type) + 1}`; s.put = 0; s.rent = x.rent; s.mk = this.taste(); s.payDay = S.day + (t.creditDays || 0); s.care = !!S.careAll || !!(of && of.care); s.guard = S.shops.length > 1 && S.shops.every(q => q.guard); s.rep = clamp(46 + (of ? (of.rep - 50) * .3 : 0) + 4 * Math.min(2, this.kin(s.type)), 40, 68);
      S.shops.push(s); this.openShop(s); this.T.shops[k].open = false; this.T.shops[k].arr = []; this.planOpening(s); this.T.shops[k].why = 'Opens soon'; return true;
    },
    // ---- called by the simulation -----------------------------------------------------------------------
    growMorning() {
      if (!this.S.toldTown && !this.S.events.length) { const s = this.S.shops.find(s => this.room(s) < 15); if (s) { this.S.toldTown = this.S.day; this.S.events.push({ type: 'note', t: `The town knows your ${this.called(s)}`, x: `Nearly everybody who wants it comes already. From here on, more space here brings less than the one before. To grow faster: take the next step of its tree, or open somewhere else.` }); } }
      const S = this.S; for (const k in S.sites || {}) { const x = S.sites[k]; if (x.days > 0 && !--x.days) S.events.push({ type: 'branch', id: k }); }
      this.riseHint(); if (!S.toldGrow && this.unlocked('town') && S.events.length < 2) { const s = S.shops.find(s => this.mayGrow(s) && S.cash > Math.min(this.growPlan(s, 'size').cost, this.growPlan(s, 'fl').cost) * .5); if (s) { S.toldGrow = S.day; S.events.push({ type: 'grow', id: s.id }); } }
    },
    growNight(s) { const c = this.upkeep(s); if (c) this.book('repair', -c); return c; },
  };
  const put = Sim => { for (const k in add) if (Sim.prototype[k]) throw new Error('taken: ' + k); Object.assign(Sim.prototype, add); Sim.GROW = GROW; Sim.FLOORS = FLOORS; Sim.ZONE = ZONE; };
  if (node) module.exports = put; else put(root.Sim);
})(this);
