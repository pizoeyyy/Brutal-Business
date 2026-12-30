// Which days a shop is closed, why, and which days are best for building work. Only things a player could know in advance. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA, AHEAD = 21;
  const add = {
    closedOn(s, day, noWork) { // null if the shop sells that day. noWork: as if there were no builders. k: idle (no customers), works, law, new, nobody
      if (day < s.closed) return { k: 'law', t: 'Shut by city hall' }; if (s.party && day < s.party.day) return { k: 'new', t: 'Not open yet' };
      const why = this.idle(s, day); if (why) return { k: 'idle', t: why.replace(/ today$/, '').replace(/^Storm.*/, 'Typhoon') };
      if (!noWork && this.works(s, day) && s.work.shut) return { k: 'works', t: 'Builders' };
      const p = this.planFor(day); if (p.k === 'shop' && p.id === s.id || this.staffOn(s, day).length) return null;
      return { k: 'nobody', t: s.staff.length ? 'Your people are off, and you are elsewhere' : 'You are elsewhere, and nobody else works there' };
    },
    closedDays(s, n) { // the closed days ahead, by reason: [[reason, [days]]]
      const M = {}; for (let d = this.S.day + 1; d <= this.S.day + (n || 7); d++) { const c = this.closedOn(s, d); if (c) (M[c.t] = M[c.t] || { k: c.k, days: [] }).days.push(d); } return Object.entries(M).map(([t, x]) => ({ t, k: x.k, days: x.days }));
    },
    busyK(s, day) { // how busy that day should be for this shop: weekday, paydays, fiestas, weather. 1 = normal
      const t = D.TYPES[s.type], wd = this.dow(day); let k = wd > 4 && t.wk ? t.wk : wd === 5 ? 1.12 : 1;
      if (this.payday(day)) k *= 1.18; if (this.fiesta(this.dist(s.id), day)) k *= 1.6; if (this.known(day)) k *= this.dry(s, t.wx[this.forecast(day)] || 1); return k;
    },
    dayGross(s) { // what a normal open day leaves before rent and salaries
      const h = s.hist.filter(x => x.open && x.sold).slice(-7); if (!h.length) return 0;
      return Math.max(0, h.reduce((a, x) => a + x.profit, 0) / h.length + this.rentOf(s) + s.staff.reduce((a, i) => a + this.S.staff[i].wage, 0));
    },
    dayLoss(s, day, open) { // what builders cost on that one day. A day that is closed anyway costs nothing
      if (this.closedOn(s, day, true)) return 0;
      const t = D.TYPES[s.type], mean = t.weekdays ? 1 : (t.wk ? 5 + 2 * t.wk : 7.12) / 7; return this.dayGross(s) * this.busyK(s, day) / mean * (open ? .45 : 1);
    },
    workLoss(s, kind, open, from) { // about what the works will cost in lost sales
      const a = from || this.S.day + 1; let n = 0; for (let d = a; d < a + this.workTime(s, kind, open); d++) n += this.dayLoss(s, d, open); return n;
    },
    bestStart(s, kind, open) { // the cheapest day to start in the next two weeks. Waiting has a small price too, because you get the new thing later
      const S = this.S, wait = this.dayGross(s) * .03; let best = S.day + 1, low = Infinity; for (let d = S.day + 1; d <= S.day + 14; d++) { const c = this.workLoss(s, kind, open, d) + wait * (d - S.day - 1); if (c < low - 1) { low = c; best = d; } } return best;
    },
    mayWork(id, kind, day) { const S = this.S, s = this.shop(id), w = s && s.work; return !!s && !s.gear[kind] && !(!w && this.constructor.GROW[kind] && !this.mayGrow(s)) && day > S.day && day <= S.day + AHEAD && (!w || w.kind === kind && w.days > 0 && w.from > S.day); },
    moveWork(id, day) { const s = this.shop(id), w = s && s.work; if (!w || !this.mayWork(id, w.kind, day)) return false; w.from = day; return true; } // only before the builders have started
  };
  const put = Sim => { Object.assign(Sim.prototype, add); };
  if (node) module.exports = put; else put(root.Sim);
})(this);
