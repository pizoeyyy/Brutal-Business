// Things wear out. Every piece of equipment has a condition, and one day you have to buy it again.
// With one or two shops you do that yourself. Once somebody runs a shop for you, they ask, and you say yes or no.
(function (root) {
  const D = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.DATA;
  const LAST = { seen: 60, keep: 70, nice: 55, fast: 65, more: 60, big: 80 }; // days of normal work in a small shop until it falls apart
  const WORN = 30, LOW = 45, ROOM = 70, low = t => t[0].toLowerCase() + t.slice(1), name = (s, k) => D.GEAR[s.type].find(x => x[0] === k)[1], small = s => !!D.START[s.type];
  const add = {
    itemName(s, k) { return name(s, k); },
    itemAt(s, k) { return !s.gear[k] ? 0 : s.use && s.use[k] !== undefined ? s.use[k] : 100; },
    itemState(s, k) { const c = this.itemAt(s, k); return c <= 0 ? 'broken' : c < WORN ? 'worn' : c < 60 ? 'used' : 'good'; },
    works1(s, k) { return s.gear[k] ? { broken: 0, worn: .5 }[this.itemState(s, k)] ?? 1 : 0; }, // how much of its help you still get
    itemDays(s, k) { return Math.max(0, Math.ceil((this.itemAt(s, k)) / this.itemWear(s, k))); }, // until it is broken, on ordinary days
    itemWear(s, k) { return 100 / (LAST[k] * (small(s) ? 1 : 3)) * (this.how(s).wear || 1) * (s.care ? .65 : 1); },
    againCost(s, k) { return Math.max(100, Math.round(D.gearCost(s.type, k) * (small(s) ? .45 : .3) * (100 - this.itemAt(s, k)) / 100 / 50) * 50); }, // the seller takes the old one back
    itemsNight(s, r) { // called after closing
      if (!r.open) return; const S = this.S, t = D.TYPES[s.type], load = .6 + .4 * Math.min(1.4, r.sold / t.demand / this.vol(s));
      for (const k in s.gear) { const a = this.itemState(s, k), c = this.itemAt(s, k); s.use = s.use || {}; s.use[k] = Math.max(0, c - this.itemWear(s, k) * load); const b = this.itemState(s, k); this.notice(s, k, c, s.use[k], r); if (a === b || b !== 'worn' && b !== 'broken') continue;
        if (!S.toldItem && !this.asker(s)) { S.toldItem = S.day; S.events.push({ type: 'wearout', id: s.id, k }); } }
    },
    // ---- people tell you before it is too late ----------------------------------------------
    notice(s, k, was, now, r) { // k: a piece of equipment, or 'place' for the shop itself. Three times: getting old, worn, broken
      const S = this.S, marks = k === 'place' ? [ROOM, 55] : [LOW, WORN, 0], hit = marks.some(m => was > m && now <= m), old = (s.rpt || {})[k], bad = now <= marks[1]; if (!hit && !(bad && (!old || S.day - old.day > 6))) return; // still not fixed: they say it again after a week
      const crew = this.staffOn(s, S.day), p = this.seniorOf(s.id) || crew[0], by = p && crew.includes(p) ? p : crew[0]; if (!by && !r.owner) return; (s.rpt = s.rpt || {})[k] = { day: S.day, who: by ? by.id : '', again: !hit && !!old };
    },
    roomWear(s) { return s.care ? 0 : .7 * (this.how(s).wear || 1); }, // the place itself, on an ordinary day
    reports() { // what they told you today: [{ s, k, by, at, text }], worst first. by: nothing if you saw it yourself
      const S = this.S, L = []; for (const s of S.shops) for (const k in s.rpt || {}) {
        const x = s.rpt[k], room = k === 'place', at = room ? this.cond(s) : this.itemAt(s, k); if (x.day !== S.day || !room && !s.gear[k] || at > (room ? ROOM : LOW)) continue; const n = room ? '' : low(name(s, k)), d = room ? 0 : Math.max(1, Math.round((at - WORN) / this.itemWear(s, k)));
        L.push({ s, k, at, by: S.staff[x.who] || null, text: (x.again ? 'Still not fixed. ' : '') + (room ? at < 55 ? 'This place is falling apart. Something can break any day.' : 'Things squeak and leak here. We need repairs.' : at <= 0 ? `The ${n} is broken. It does nothing now.` : at <= WORN ? `The ${n} is worn out. It only helps half as much.` : `The ${n} is getting old. In about ${d} day${d > 1 ? 's' : ''} it is worn out.`) });
      } return L.sort((a, b) => a.at - b.at);
    },
    again(id, k, cost) { // buy the same thing again
      const s = this.shop(id), c = cost || (s && this.againCost(s, k)); if (!s || !s.gear[k] || this.itemAt(s, k) > 80 || this.S.cash < c) return false; this.book('repair', -c); s.use = s.use || {}; s.use[k] = 100; if (s.rpt) delete s.rpt[k]; this.S.req = (this.S.req || []).filter(q => q.shop !== id || q.k !== k); return true;
    },
    tired(max) { const L = []; for (const s of this.S.shops) for (const k in s.gear) if (this.itemAt(s, k) < (max || WORN)) L.push({ s, k, at: this.itemAt(s, k), c: this.againCost(s, k) }); return L.sort((a, b) => a.at - b.at); }, // worst first
    wearList(s) { // everything that wears down in this shop: { s, k, at, c: what it costs to fix, days: until it is worn out, due: time to fix it }
      const L = Object.keys(s.gear).map(k => { const at = this.itemAt(s, k); return { s, k, at, c: this.againCost(s, k), days: Math.max(1, Math.round((at - WORN) / this.itemWear(s, k))), due: at < LOW }; }), at = this.cond(s); return L.concat([{ s, k: 'place', at, c: this.fixCost(s), days: 0, due: at < ROOM }]).sort((a, b) => a.at - b.at);
    },
    fixAll(id) { // everything that is due, in one shop or in all of them, worst first. How many were fixed
      let n = 0; for (const x of this.S.shops.filter(s => id === 'all' || String(s.id) === String(id)).flatMap(s => this.wearList(s)).filter(x => x.due).sort((a, b) => a.at - b.at)) if (x.k === 'place' ? this.service(x.s.id) : this.again(x.s.id, x.k)) n++; return n;
    },
    // ---- somebody else asks, you approve ------------------------------------------------
    asker(s) { const S = this.S; return this.managerOf(s.id) || S.office.ops || S.office.buyer || null; },
    requests() { // what people want to buy with your money
      const S = this.S; S.req = (S.req || []).filter(q => { const s = this.shop(q.shop); return s && this.asker(s) && (q.kind === 'again' ? s.gear[q.k] && this.itemAt(s, q.k) < 45 : !s.gear[q.k] && !this.onWay(s, q.k)); });
      S.shops.forEach((s, i) => { const by = this.asker(s); if (!by) return; const no = s.nay || {}, has = k => S.req.some(q => q.shop === s.id && q.k === k), put = (k, kind, fair, why) => { const fat = !by.honest && this.rnd() < .5 ? 1.25 + this.rnd() * .4 : 1; S.req.push({ n: S.reqN = (S.reqN || 0) + 1, shop: s.id, k, kind, fair, cost: Math.round(fair * fat / 50) * 50, by: by.name, who: by.id, why, day: S.day }); };
        for (const k in s.gear) if (this.itemAt(s, k) < WORN + 5 && !has(k) && !(no[k] > S.day)) put(k, 'again', this.againCost(s, k), this.itemAt(s, k) <= 0 ? 'It is broken and does nothing.' : 'It is worn out. It only helps half as much as before.');
        if (S.day % 7 !== i % 7 || s.work || S.req.some(q => q.shop === s.id && q.kind === 'new')) return; const h = s.hist[s.hist.length - 1]; if (!h || !h.open) return;
        const y = h.why || {}, want = (y.long || 0) > 10 ? [['fast', `${y.long} people left the line.`], ['big', `${y.long} people left the line.`]] : (h.left || 0) > 15 ? [['keep', `${h.left} were thrown away.`]] : [['seen', 'We could serve more people.'], ['more', 'People ask for something extra.'], ['nice', 'People want to sit down.']], x = want.find(w => !s.gear[w[0]] && !this.onWay(s, w[0]) && !(no[w[0]] > S.day) && D.gearCost(s.type, w[0]) * 2.5 < S.cash);
        if (x) put(x[0], 'new', D.gearCost(s.type, x[0]), x[1]); });
      if (S.req.length && !S.toldReq) { S.toldReq = S.day; S.events.push({ type: 'asks' }); }
    },
    approve(n) {
      const S = this.S, q = (S.req || []).find(x => x.n === n), s = q && this.shop(q.shop); if (!s || S.cash < q.cost) return false; const extra = q.cost - q.fair;
      if (q.kind === 'again') { if (!this.again(q.shop, q.k, q.cost)) return false; } else { if (!this.upgrade(q.shop, q.k, true)) return false; if (extra > 0) this.book('build', -extra); }
      if (extra > 0) { const b = this.boss(q.who); if (b) { b.p.grab = (b.p.grab || 0) + extra; S.grafted = (S.grafted || 0) + extra; } } S.req = S.req.filter(x => x !== q); return true;
    },
    refuse(n) { const S = this.S, q = (S.req || []).find(x => x.n === n), s = q && this.shop(q.shop); if (!q) return false; if (s) (s.nay = s.nay || {})[q.k] = S.day + (q.cost > q.fair * 1.1 ? 1 : q.kind === 'again' ? 7 : 28); S.req = S.req.filter(x => x !== q); return true; }, // a price that was too high comes back quickly, and usually lower
    onBudget(free) { for (const q of (this.S.req || []).slice()) if (q.cost < free && this.approve(q.n)) { free -= q.cost; const s = this.shop(q.shop); this.say(`${this.S.office.ops.name} bought for the ${this.called(s)}: ${low(name(s, q.k))}, ₱${q.cost.toLocaleString('en-US')}.`); } return free; },
  };
  const hook = Sim => { for (const k in add) { if (Sim.prototype[k]) throw new Error('taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = hook; else hook(root.Sim);
})(this);
