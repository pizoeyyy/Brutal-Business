// A business that loses money: what it is losing it on, what each fix would bring, and one choice. Save it, or sell it.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, sum = (L, f) => L.reduce((a, x) => a + (f(x) || 0), 0), ten = n => Math.round(n / 10) * 10, WEEKS = 14;
  const add = {
    failing() { return this.S.shops.filter(s => !s.sale && this.health7(s).st === 'fail').sort((a, b) => this.health7(a).week - this.health7(b).week); },
    without(s, n) { // what a day is worth with n people fewer: the salaries, less what the others cannot serve, also on their free days
      const by = this.speaker(s), out = s.staff.filter(i => !by || i !== by.id).slice(-n), q = Object.assign({}, s, { staff: s.staff.filter(i => !out.includes(i)) }); let sum = 0; for (let d = this.S.day + 1; d < this.S.day + 8; d++) if (this.weather(d) !== 'storm') sum += this.expect(q, d, false).left - this.expect(s, d, false).left; return sum / 7;
    },
    rescue(s) { // everything about one failing shop. All money is per day
      const H = s.hist.filter(h => h.day > this.S.day - 7), n = H.length || 1, on = H.filter(h => h.open), m = on.length || 1, d = k => sum(H, h => h[k]) / n, unit = this.unitCost(s), keep = Math.max(0, s.price - unit), units = sum(on, h => h.units) / m, need = keep > 0 ? Math.ceil((d('rent') + d('wage')) / keep) : 0;
      const lose = Math.round(-sum(H, h => h.profit) / n), parts = [['Supplies', d('sup')], ['Salaries', d('wage')], ['Rent', d('rent')]], rest = d('rev') + lose - sum(parts, x => x[1]); if (rest > 20) parts.push(['Mistakes and the rest', rest]);
      const fix = this.weekWhys(s).filter(x => x.amt > 1).map(x => ({ k: /left a line/.test(x.text) ? 'long' : '', why: x.text.replace(/ at the [^.]*\./, '.'), lost: ten(x.amt / 7), gain: ten(x.amt / 7 * .6), go: x.go, cost: /people/.test(x.go[1]) ? 'a salary' : /gear/.test(x.go[1]) ? 'equipment' : '' })).filter(x => x.lost > 20);
      const over = s.staff.length - this.needed(s); if (over > 0 && !fix.some(x => x.k === 'long')) { const w = ten(d('wage') / s.staff.length * over), g = ten(this.without(s, over)); if (g > 20) fix.push({ why: `${over === 1 ? 'One person' : `${over} people`} more than this shop needs.`, lost: w, gain: Math.min(w, g), go: ['Move somebody', 'people:staff'], cost: '' }); }
      if (units < need) { const g = ten(units * .15 * keep); fix.push({ why: `${Math.ceil(need - units)} buyers a day are missing.`, lost: ten((need - units) * keep), gain: g, go: ['Bring people in', `promo:${s.id}`], cost: 'an advert' }); }
      fix.sort((a, b) => b.gain - a.gain); const top = fix.slice(0, 3), get = sum(top, x => x.gain), after = get - lose, w = this.shopWorth(s), wait = 13;
      return { lose, rev: Math.round(d('rev')), parts, units: Math.round(units), need, top, get, after, ok: after > 0, can: s.id !== 'stand', worth: w, low: Math.round(w * .85 / 100) * 100, high: Math.round(w * 1.13 / 100) * 100, wait, meanwhile: lose * wait, quick: lose * wait > w * .4 ? Math.max(100, Math.round(w * .6 / 100) * 100) : 0, days: H.map(h => ({ d: h.day, v: Math.round(h.profit) })), try: s.save || null };
    },
    rescueMorning() { // the two weeks are over: look at it again
      const S = this.S; for (const s of S.shops) if (s.save && S.day >= s.save.until && !S.events.some(e => e.type === 'saved')) { const x = this.rescue(s); S.events.push({ type: 'saved', id: s.id, was: s.save.was, now: -x.lose, ...(s.save.did ? { did: s.save.did, plan: s.save.plan } : {}), low: Math.max(x.quick, x.low), can: x.can }); delete s.save; break; }
    },
    trySave(id) { const s = this.shop(id), x = this.rescue(s); s.save = { from: this.S.day, until: this.S.day + WEEKS, was: -x.lose }; return true; },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
