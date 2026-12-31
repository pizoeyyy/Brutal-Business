// Clues for tomorrow: what the last day sold, what the sky does to a shop, and the seasons of the year. Runs in Node too.
// The seasons were always in the sales of every business (summer: March to May, rain: June to October, Christmas: December). Here they get a name.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const SEASONS = {
    hot: { t: 'Summer', s: 'Summer', x: 'Heat, holidays, and hardly any rain.', m: [2, 3, 4] },
    wet: { t: 'Rainy season', s: 'Rainy', x: 'About one day in four is wet. Storms come from July on.', m: [5, 6, 7, 8, 9] },
    cool: { t: 'Cool season', s: 'Cool', x: 'Mild days. Nothing pushes your sales up or down.', m: [10, 0, 1] },
    xmas: { t: 'Christmas', s: 'Christmas', x: 'Bonuses, gifts and parties all month.', m: [11] },
  };
  const keyOf = m => Object.keys(SEASONS).find(k => SEASONS[k].m.includes(m));
  const add = {
    season(day) { return keyOf(D.date(Math.max(1, day)).m); },
    seaOf(type, day) { const k = this.season(day); return (D.TYPES[type].sea || {})[k] || 1; }, // how much this season moves the sales of a kind of business
    seaWord(f) { return f < .8 ? 'far fewer people' : f < .97 ? 'fewer people' : f <= 1.03 ? 'no change' : f < 1.25 ? 'more people' : 'many more people'; },
    nextSeason(day) { const k = this.season(day); let d = day + 1; while (this.season(d) === k) d++; return { k: this.season(d), day: d, in: d - day }; },
    seasonNight() { // a week before a new season, so there is time to prepare
      const S = this.S, n = this.nextSeason(S.day); if (n.in !== 7 || S.toldSea === n.day) return; S.toldSea = n.day; const L = S.shops.map(s => ({ id: s.id, a: this.seaOf(s.type, S.day), b: this.seaOf(s.type, n.day) })).filter(x => x.a !== x.b);
      if (L.length) S.events.push({ type: 'season', k: n.k, day: n.day, L }); else this.say(`${SEASONS[n.k].t} starts in a week. It changes nothing for your ${S.shops.length > 1 ? 'shops' : 'shop'}.`);
    },
    skyClue(s, day) { // tomorrow's weather, what it does in words, and the last open day with the same weather
      const wx = this.forecast(day), t = D.TYPES[s.type]; if (!this.known(day) || !t.wx[wx]) return null; const k = this.dry(s, t.wx[wx]) / this.dry(s, t.wx.cloud), last = s.hist.slice().reverse().find(h => h.open && h.wx === wx) || null;
      return { wx, k, way: k < .92 ? -1 : k > 1.08 ? 1 : 0, last, say: k < .7 ? 'Far fewer people than under clouds' : k < .92 ? 'Fewer people than under clouds' : k <= 1.08 ? wx === 'cloud' ? 'A normal day' : 'About as many people as under clouds' : k < 1.25 ? 'More people than under clouds' : 'Many more people than under clouds' };
    },
    lastSale(s) { // the last day this shop was open, for the evening
      const h = s.hist.slice().reverse().find(h => h.open); if (!h || h.units === undefined) return null; /* days from old saves have no counts */ return { h, day: h.day, today: h.day === this.S.day, made: h.made, sold: h.units || 0, gone: h.lost || 0, left: h.left || 0, rev: h.rev, profit: h.profit, price: h.price };
    },
  };
  const put = Sim => { for (const k in add) if (Sim.prototype[k]) throw new Error('taken: ' + k); Object.assign(Sim.prototype, add); Sim.SEASONS = SEASONS; };
  if (node) module.exports = put; else put(root.Sim);
})(this);
