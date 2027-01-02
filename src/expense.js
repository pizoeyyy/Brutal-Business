// What a shop will cost: a forecast for every day of the week, and the real costs of the days that are over. Each night it compares itself with what really happened, and gets better. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ONCE = ['tax', 'other', 'fines', 'stolen', 'bets'];
  const paid = h => { const c = h.rev - (h.profit || 0), w = h.wage || 0, r = h.rent || 0, tr = h.treat || 0, o = c - (h.sup || 0) - w - r; return { day: h.day, sum: c, sup: (h.sup || 0) + Math.min(0, o), wage: w, rent: r, other: Math.max(0, o), treat: tr, open: !!h.open, done: true }; }; // one day that is over, in its parts
  const avg = (L, f) => L.length ? L.reduce((a, x) => a + f(x), 0) / L.length : 0;
  const add = {
    costRaw(s, d) { // supplies for that day, before the correction. -1: closed
      const t = D.TYPES[s.type], p = this.planFor(d), today = d === this.S.day, me = today ? !!(this.S.act && this.S.act.k === 'shop' && this.S.act.id === s.id) : p.k === 'shop' && p.id === s.id, crew = this.staffOn(s, d); if (!crew.length && !me || this.idle(s, d) || this.works(s, d) && s.work.shut || s.closed > d) return -1;
      const x = this.expect(s, d, me), made = t.stock ? s.own && s.batch ? s.batch : x.n * 1.13 * this.leanOf(s) : x.n * 1.07; return Math.max(0, made * this.unitCost(s));
    },
    costK(s) { // how wrong the guess usually is for this shop
      if (s.fcK) return s.fcK; const H = s.hist.slice(-10).filter(h => h.open), L = []; for (let i = 1; i < 8; i++) { const r = this.costRaw(s, this.S.day + i); if (r > 0) L.push(r); } return H.length && L.length ? clamp(avg(H, h => paid(h).sup) / Math.max(1, avg(L, x => x)), .5, 2) : 1;
    },
    costNext(s, d) { // one day that is still to come, or today
      const raw = this.costRaw(s, d), shut = raw < 0, H = s.hist.slice(-7).filter(h => h.open).map(paid), rent = this.rentOf(s), wage = shut && !(this.works(s, d) && !this.idle(s, d)) ? 0 : this.staffOn(s, d).reduce((a, p) => a + p.wage, 0), sup = shut ? 0 : raw * this.costK(s), other = shut ? 0 : avg(H, x => Math.max(0, x.other - x.treat));
      return { day: d, sup, wage, rent, other, sum: sup + wage + rent + other, open: !shut };
    },
    costWeek(s, from) { // seven days, Monday first. s: a shop, or nothing for the whole company
      const S = this.S, mon = from || S.day - this.dow(S.day), R = []; let over = null;
      for (let i = 0; i < 7; i++) {
        const d = mon + i; if (s) { const h = s.hist.find(q => q.day === d); R.push(h ? paid(h) : d < S.day ? { day: d, none: true } : this.costNext(s, d)); continue; }
        const l = S.ledger.find(q => q.day === d), ended = l && (d < S.day || S.phase !== 'day' || S.evening); if (ended) { const c = (l.sales || 0) - this.constructor.profit(l), a = -(l.supplies || 0), w = -(l.wages || 0), r = -(l.rent || 0); R.push({ day: d, sup: a, wage: w, rent: r, other: Math.max(0, c - a - w - r), sum: c, open: true, done: true }); continue; } if (d < S.day) { R.push({ day: d, none: true }); continue; }
        if (!over) { const X = S.ledger.filter(q => q.day < S.day).slice(-7), shops = q => S.shops.reduce((a, z) => { const h = z.hist.find(y => y.day === q.day); return { sum: a.sum + (h ? paid(h).sum : 0), wage: a.wage + (h ? h.wage || 0 : 0) }; }, { sum: 0, wage: 0 }); over = { wage: Math.max(0, avg(X, q => -(q.wages || 0) - shops(q).wage)) }; over.other = Math.max(0, avg(X, q => (q.sales || 0) - this.constructor.profit(q) + ONCE.reduce((a, k) => a + (q[k] || 0), 0) - shops(q).sum) - over.wage); } // the office, the home and everything that belongs to no shop
        const P = S.shops.map(z => this.costNext(z, d)), x = k => P.reduce((a, q) => a + q[k], 0), c = { day: d, sup: x('sup'), wage: x('wage') + over.wage, rent: x('rent'), other: x('other') + over.other, open: P.some(q => q.open) }; c.sum = c.sup + c.wage + c.rent + c.other; R.push(c);
      }
      return R;
    },
    costNight() { // what you gave your people belongs to the costs of the shop. Then the guess learns from the day
      const S = this.S; for (const s of S.shops) {
        const h = s.hist[s.hist.length - 1]; if (h && h.day === S.day && s.spent) { h.treat = s.spent; h.profit -= s.spent; s.weekProfit -= s.spent; } if (h && h.day === S.day) delete s.spent;
        if (s.fc && h && h.day === s.fc[0] && h.open && s.fc[1] > 0) s.fcK = Math.round(clamp(this.costK(s) * .65 + clamp(paid(h).sup / s.fc[1], .4, 2.5) * .35, .4, 2.5) * 1000) / 1000;
        const r = this.costRaw(s, S.day + 1); if (r > 0) s.fc = [S.day + 1, Math.round(r)]; else delete s.fc;
      }
    },
  };
  const put = Sim => { const P = Sim.prototype; for (const k in add) { if (P[k]) throw Error('name taken: ' + k); P[k] = add[k]; } Sim.paidOf = paid; const end = P.endDay; P.endDay = function (...a) { const r = end.apply(this, a); if (this.S.flow) this.costNight(); return r; }; };
  if (node) module.exports = put; else put(root.Sim);
})(typeof window !== 'undefined' ? window : this);
