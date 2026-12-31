// During the day the person in charge of a shop comes to you: food is running out, something is worn out, they want to buy something, or they need another pair of hands.
// At most two questions a day, and shops with the same problem ask together. What you put off waits in the evening list, and they ask again some days later. Whoever lets the days run without a stop is not asked. Also runs in Node.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA;
  const add = {
    speaker(s) { const S = this.S; return this.managerOf(s.id) || this.seniorOf(s.id) || s.staff.map(i => S.staff[i]).filter(p => p && !p.quit).sort((a, b) => b.days - a.days)[0] || null; },
    byDay(s, k) { return this.S.stop === 'day' && !!this.speaker(s) && !this.learning() && !(((this.S.nayDay || {})[s.id + k] || 0) > this.S.day); }, // somebody brings this to you while the shops are open, so the evening does not have to
    reqTonight() { return (this.S.req || []).filter(q => { const s = this.shop(q.shop); return s && !this.byDay(s, q.kind === 'new' ? 'buy' : q.k); }); }, // what is left for the evening: what you put off
    askings() { // everything somebody could ask now, most urgent first: { k, s, by, c, ... }
      const S = this.S, T = this.T, L = [], nay = S.nayDay || {}; if (S.phase !== 'day' || S.evening) return L;
      for (const s of S.shops) {
        const by = this.speaker(s), r = T.shops[s.id], t = D.TYPES[s.type]; if (!by || !r || !r.open) continue; const no = k => nay[s.id + k] > S.day;
        if (t.stock && !r.topped && S.t > 8 && S.t < 42 && r.stock <= Math.max(6, r.made * .16) && r.arr.length - r.ai > 3 && !no('stock')) { const n = Math.max(5, Math.round(r.made * .25 / 5) * 5); L.push({ k: 'stock', s, by, n, left: r.stock, item: t.item, c: Math.ceil(this.unitCost(s) * 1.25) * n, at: 0 }); }
        if (S.t > 14) { const x = this.wearList(s).find(x => x.due && !no(x.k)), R = (S.req || []).filter(q => q.shop === s.id), q = R.find(q => q.kind === 'new' && !no('buy')); if (x) { const y = R.find(q => q.kind === 'again' && q.k === x.k); L.push({ k: 'fix', s, by, x, q: y, c: y ? y.cost : x.c, at: x.at < 1 ? 1 : 2 }); } if (q) L.push({ k: 'buy', s, by, q, c: q.cost, at: 3 }); }
      } return L.sort((a, b) => a.at - b.at || (a.x ? a.x.at : 0) - (b.x ? b.x.at : 0));
    },
    asked() { // the question on the table now, with the shops that ask the same
      const S = this.S, T = this.T; if (T.ask) return T.ask; if ((T.asks || 0) > 1 || S.stop !== 'day' || S.t < (T.askFrom || 0) || this.learning()) return null; const L = this.askings(), a = L[0]; if (!a) return null; const all = a.k === 'buy' ? [a] : L.filter(x => x.k === a.k); T.asks = (T.asks || 0) + 1; return T.ask = { k: a.k, by: a.by, L: all, c: all.reduce((n, x) => n + x.c, 0) };
    },
    askDone(yes) {
      const S = this.S, T = this.T, a = T.ask; if (!a || yes && S.cash < a.c) return false; T.ask = null; T.askFrom = S.t + 9; S.nayDay = S.nayDay || {};
      for (const x of a.L) { const r = T.shops[x.s.id]; if (!r || !this.shop(x.s.id)) continue; S.nayDay[x.s.id + (x.x ? x.x.k : x.k)] = S.day + (yes || x.k === 'stock' ? 1 : x.k === 'fix' ? 3 : 7); if (!yes) continue; if (x.q) { this.approve(x.q.n); continue; } if (x.k === 'stock') { r.topped = true; this.buy(x.c); r.costs += x.c; r.stock += x.n; r.made += x.n; } else if (x.k === 'fix') x.x.k === 'place' ? this.service(x.s.id) : this.again(x.s.id, x.x.k); } return true;
    },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
