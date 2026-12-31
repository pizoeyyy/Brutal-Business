// What one decision does to every single business of a large company. The same order helps one shop and hurts the next one,
// and before you decide you see both. A week later you see what really happened. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), FIRST = .14, REST1 = .98;
  const add = {
    swing(s, k) { // an order for the whole company means something else in every shop
      const full = !this.roomy(s), known = s.rep >= 60;
      return { sell: full ? { demand: 1.04, rep: -.7, x: 'longer lines' } : { demand: 1.09, rep: -.2 }, cost: known ? { demand: .94, cost: .955, rep: -.25, x: 'regulars notice' } : { demand: .99, cost: .955, rep: -.08 }, serve: known ? { demand: .98, rep: .22 } : { demand: .98, rep: .7, x: 'needs it most' }, rest: { demand: full ? .92 : .98, rep: 0, x: full ? 'too few hands, happier team' : 'happier team' } }[k];
    },
    firstList() { // where would more care bring the most?
      return this.S.shops.filter(s => !s.sale && !(s.work && s.work.shut) && !(s.party && s.party.day > this.S.day) && this.roomy(s)).map(s => ({ s, v: this.withMods(s, [{ on: s.id, demand: 1 + FIRST }], 0) })).sort((a, b) => b.v - a.v).slice(0, 3).map(x => x.s.id);
    },
    modsFor(j, o) { // { days, L: [{ s, mod, rep: a day, once: rep at once, x: what changes besides money }] }. null: it does nothing to single shops
      const S = this.S, live = S.shops.filter(s => !s.sale && !(s.party && s.party.day > S.day));
      if (j.k === 'order') return { days: 7, L: live.map(s => { const w = this.swing(s, o); return w && { s, mod: { demand: w.demand, ...(w.cost ? { cost: w.cost } : {}) }, rep: w.rep, x: w.x || '' }; }).filter(Boolean) };
      if (j.k === 'first') return { days: 7, L: live.map(s => s.id === o ? { s, mod: { demand: 1 + FIRST }, rep: .3, x: 'your best people' } : { s, mod: { demand: REST1 }, rep: 0, x: '' }) };
      if (j.k === 'budget') { const L = o === 'ads' ? live.map(s => ({ s, mod: { demand: 1.05 }, rep: 0, x: this.roomy(s) ? '' : 'longer lines' })) : o === 'repair' ? live.map(s => { const n = Object.keys(s.gear).filter(g => { const a = this.itemAt(s, g); return a > 0 && a < 60; }).length; return { s, rep: 0, n, x: n ? `${n} worn ${n > 1 ? 'things' : 'thing'}` : 'nothing worn' }; }) : live.map(s => { const n = s.staff.filter(i => S.staff[i] && S.staff[i].trained < .85).length; return { s, rep: 0, n, x: n ? `${n} still learning` : 'all trained' }; }); return { days: 7, L }; }
      if (j.k === 'save') { if (o === 'none') return null; return { days: 14, L: j.L.map(id => this.shop(id)).filter(Boolean).map(s => s.id === o ? { s, mod: { demand: 1.14 }, rep: 0, once: 3, x: '' } : { s, rep: 0, x: this.runBy(s) ? 'feels forgotten' : 'has to wait' }) }; }
      if (j.k === 'client') { const s = this.shop(j.s); if (!s || o === 'no') return null; const f = this.clientLoad(s, o); return { days: 7, L: [{ s, ...(f < 1 ? { mod: { demand: f } } : {}), rep: 0, x: f < 1 ? 'your regulars wait' : 'has time for it' }] }; }
      return null;
    },
    clientLoad(s, o) { return this.roomy(s) ? 1 : o === 'all' ? .9 : .96; }, // a big order in a full shop: the usual customers wait
    withMods(s, M, rep) { // a day, on average, against the same week without it
      const S = this.S, old = S.mods, r = s.rep; let a = 0; // changed for a moment and put back: a copy of the shop would count as its own rival
      for (let d = S.day + 1; d <= S.day + 7; d++) if (this.weather(d) !== 'storm') { a -= this.expect(s, d, false).left; S.mods = old.concat(M); s.rep = clamp(r + (rep || 0), 3, 100); a += this.expect(s, d, false).left; S.mods = old; s.rep = r; } return a / 7;
    },
    ripple(j, o) { // [{ id, v: a day, name: how the name changes in that time, x }], the biggest change first
      const key = `${this.S.day}|${j.k}|${j.s || ''}|${(j.L || []).join()}|${o}|${this.S.mods.length}`; if (this.T.rip && this.T.rip[key]) return this.T.rip[key]; const R = this.modsFor(j, o); if (!R) return [];
      const L = R.L.map(q => ({ id: q.s.id, n: q.n, v: q.mod ? Math.round(this.withMods(q.s, [{ on: q.s.id, ...q.mod }], (q.once || 0) + q.rep * R.days / 2)) : 0, name: Math.round((q.once || 0) + q.rep * R.days), x: q.x })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v) || (b.n || 0) - (a.n || 0) || Math.abs(b.name) - Math.abs(a.name)); (this.T.rip = Object.keys(this.T.rip || {}).length > 40 ? {} : this.T.rip || {})[key] = L; return L;
    },
    shopWeek(s) { return this.health7(s).week; },
    eachWeek() { return this.S.shops.reduce((o, s) => { if (s.hist.length > 2) o[s.id] = this.shopWeek(s); return o; }, {}); }, // to compare with, a week later
    sinceThen(by) { return Object.keys(by || {}).map(id => this.shop(id)).filter(Boolean).map(s => ({ id: s.id, v: Math.round((this.shopWeek(s) - by[s.id]) / 7) })).sort((a, b) => b.v - a.v); },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
