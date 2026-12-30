// Telling people about your shop: advertisements that run for some days, and events you hold on a day you choose.
// Both bring more people. Whether that earns anything depends on your stock, your line and your price, and the result is counted. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const peso = n => '₱' + Math.round(Math.abs(n)).toLocaleString('en-US'), low = t => t[0].toLowerCase() + t.slice(1);
  // cost: part of one normal day of sales. up: how many more people come
  const ADS = {
    flyers: { name: 'Flyers', pic: 'book1', info: 'Handed out on the corner.', cost: .17, up: .14, days: 3 },
    car: { name: 'Loudspeaker on a tricycle', pic: 'speaker', info: 'Loud, and quickly forgotten.', cost: .28, up: .34, days: 2 },
    post: { name: 'Ads on the phone', pic: 'phone', info: 'Quiet, but it runs for a week.', cost: .42, up: .15, days: 7 },
    star: { name: 'Someone famous online', pic: 'board', info: 'Can fill the street, or do nothing at all.', cost: .55, up: .3, days: 4, luck: true },
  };
  const FESTS = {
    sale: { name: 'Sale day', pic: 'board', info: 'Everything a quarter cheaper for one day.', cost: .03, up: .75, price: .75, rep: 0 },
    taste: { name: 'Free tasting', pic: 'cake', info: 'People try first. It is good for your name.', cost: .16, up: .28, rep: 5, stock: true },
    music: { name: 'Live music', pic: 'guitar', info: 'A cousin of someone has a band.', cost: .3, up: .65, rep: 2 },
    raffle: { name: 'Raffle', pic: 'raffle', info: 'Everyone who buys gets a number.', cost: .2, up: .42, rep: 2 },
  };
  const add = {
    dayOf(s) { const t = D.TYPES[s.type], H = s.hist.filter(h => h.open && h.rev).slice(-10), n = H.length > 3 ? H.reduce((a, h) => a + h.rev, 0) / H.length : t.demand * t.price * .8; return Math.max(n, t.demand * t.price * .5); }, // sales on a normal day
    adCost(s, k) { return Math.max(100, Math.round(this.dayOf(s) * ADS[k].cost * (this.S.office.marketing ? .7 : 1) / 50) * 50); },
    festCost(s, k) { return Math.max(100, Math.round(this.dayOf(s) * FESTS[k].cost / 50) * 50); },
    tiredOf(s, k) { return s.told && s.told[k] !== undefined && this.S.day - s.told[k] < 21; }, // the same ad again soon: people have seen it
    adOn(s, k) { return (s.ads || []).find(a => a.k === k); },
    advertise(id, k) { // starts tomorrow
      const S = this.S, s = this.shop(id), x = ADS[k]; if (!s || !x || this.adOn(s, k)) return false; const c = this.adCost(s, k); if (S.cash < c) return false;
      let up = x.up; if (x.luck) { const r = this.rnd(); up = r < .4 ? .04 : r < .82 ? .32 : .95; } if (this.tiredOf(s, k)) up *= .5; this.book('ads', -c);
      s.ads = (s.ads || []).concat({ k, from: S.day + 1, until: S.day + x.days, up, cost: c, more: 0, buy: 0, got: 0 }); s.told = s.told || {}; s.told[k] = S.day + x.days; return true;
    },
    // ---- events ---------------------------------------------------------------------------
    festFor(s, day) { return (s.fests || []).find(f => f.day === day); },
    mayFest(id, k, day) { const S = this.S, s = this.shop(id), x = FESTS[k]; return !!s && !!x && day > S.day && day <= S.day + 21 && !this.festFor(s, day) && !this.idle(s, day) && !(this.works(s, day) && s.work.shut) && (!x.stock || D.TYPES[s.type].stock) && !(s.party && day < s.party.day + 3); },
    holdFest(id, k, day) {
      const S = this.S, s = this.shop(id); if (!this.mayFest(id, k, day)) return false; const c = this.festCost(s, k); if (S.cash < c) return false; this.book('ads', -c);
      const near = (s.fests || []).concat(s.lastFest ? [{ day: s.lastFest }] : []).some(f => Math.abs(f.day - day) < 10); s.fests = (s.fests || []).concat({ k, day, cost: c, up: FESTS[k].up * (near ? .5 : 1) }); const p = S.plan[day]; if (!p || p.k === 'shop' || p.k === 'rest') S.plan[day] = { k: 'shop', id }; return true;
    },
    dropFest(id, day) { const s = this.shop(id), f = s && this.festFor(s, day); if (!f || day <= this.S.day) return 0; const n = Math.round(f.cost * .6); s.fests = s.fests.filter(x => x !== f); this.S.cash += n; this.note('ads', n); return n; },
    adNeed(s, cost) { return Math.ceil(cost / Math.max(1, s.price - this.unitCost(s))); }, // how many more people have to buy until it is paid back
    crowded(s) { // more people do not help a shop that already sends people away
      const h = s.hist[s.hist.length - 1], y = h && h.open && h.why || {}, n = Math.max(6, (h ? h.want : 0) * .12); return (y.long || 0) > n ? 'long' : (y.soldout || 0) > n ? 'soldout' : '';
    },
    festsOn(day) { return this.S.shops.map(s => ({ s, f: this.festFor(s, day) })).filter(x => x.f); },
    promo(s, day) { // how many more people come that day because of both
      let n = 1; for (const a of s.ads || []) if (day >= a.from && day <= a.until) n *= 1 + a.up; const f = this.festFor(s, day); return f ? n * (1 + f.up) : n;
    },
    promoPrice(s, day) { const f = this.festFor(s, day), x = f && FESTS[f.k].price; return x ? Math.max(D.TYPES[s.type].min, Math.round(s.price * x)) : s.price; },
    promoNight(s, r, h) { // what it brought, counted honestly
      const S = this.S, n = this.promo(s, S.day), f = this.festFor(s, S.day); if (n > 1) h.promo = n; const done = [];
      if (n > 1 && h.open && h.want) { const share = Math.min(1, h.units / h.want), keep = (h.price || s.price) - this.unitCost(s), extra = h.want * (1 - 1 / n), all = n - 1, give = (x, up) => { const m = extra * up / Math.max(all, up); x.more = (x.more || 0) + m; x.buy = (x.buy || 0) + m * share; x.got = (x.got || 0) + m * share * keep; };
        for (const a of s.ads || []) if (S.day >= a.from) give(a, a.up); if (f) give(f, f.up); }
      if (f && !h.open) { this.S.cash += f.cost; this.note('ads', f.cost); s.fests = s.fests.filter(x => x !== f); this.say(`The ${low(FESTS[f.k].name)} at the ${this.called(s)} could not happen. You got your ${peso(f.cost)} back.`, 'bad'); }
      if (f && h.open) { s.rep = Math.min(100, s.rep + FESTS[f.k].rep * (r.owner ? 1 : .5)); s.lastFest = S.day; if (FESTS[f.k].price) f.got = (f.got || 0) - (h.units - (f.buy || 0)) * Math.max(0, s.price - h.price); done.push([f, FESTS[f.k]]); }
      for (const a of s.ads || []) if (S.day >= a.until) done.push([a, ADS[a.k]]); s.ads = (s.ads || []).filter(a => S.day < a.until); s.fests = (s.fests || []).filter(x => x.day > S.day);
      for (const [x, d] of done) { const e = { k: x.k, fest: !!d.price || d.rep !== undefined, day: S.day, more: Math.round(x.more || 0), buy: Math.round(x.buy || 0), got: Math.round(x.got || 0), cost: x.cost }; s.promoLog = [e].concat(s.promoLog || []).slice(0, 6); h.told = (h.told || []).concat(e); if (this.few()) S.events.push({ type: 'promo', id: s.id, e }); else this.say(`${d.name} at the ${this.called(s)}: it cost ${peso(e.cost)} and brought ${e.got < 0 ? 'nothing' : 'about ' + peso(e.got)}.`, e.got > e.cost ? 'good' : 'info'); }
    },
  };
  const put = Sim => { Sim.ADS = ADS; Sim.FESTS = FESTS; Object.assign(Sim.prototype, add); };
  if (node) module.exports = put; else put(root.Sim);
})(this);
