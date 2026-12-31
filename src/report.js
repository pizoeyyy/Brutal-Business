// What your people tell you in the evening. They say what they saw, and they can be wrong, or keep quiet. Never draws luck. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA;
  const low = t => t[0].toLowerCase() + t.slice(1), many = (n, one, more) => n + ' ' + (n === 1 ? one : more || one + 's');
  const SAY = { // k: what the numbers say. The words of somebody who stood there
    late: (h, t, x) => [`${x.sup} came late. We had nothing to do for half the morning.`, 'I waited at the door for the delivery. People walked past.'],
    soldout: (h, t) => [`We ran out. I had to send ${many(h.why.soldout, 'person', 'people')} home.`, `No ${D.many(t.item)} left, and they still came. ${many(h.why.soldout, 'person', 'people')}, Boss.`],
    left: (h, t) => [`${many(h.left, t.item)} left over. I did not like throwing them away.`, `We made too many. ${many(h.left, t.item)} nobody wanted.`],
    long: (h, t, x) => [`The line was too long. ${many(h.why.long, 'person', 'people')} gave up.`, x.alone ? 'I was alone, and I have only two hands.' : 'We could not go any faster.'],
    quiet: h => [`It was quiet. Only ${h.want} came.`, 'I cleaned everything twice. Nobody came.'],
    loose: () => ['You were not here for a while. People do what they want.', 'It would help if you came by, Boss.'],
    fresh: () => ['We ordered the wrong things again. We are all still learning this.', 'Is there somebody who knows how this is done?'],
    price: (h, t) => ['Many said that it is expensive. Some did not buy.', `They look at the price of one ${t.item}, and then at me.`],
    worn: (h, t, x) => [`The ${x.item} is getting old. It slows us down.`, `Something is wrong with the ${x.item}.`],
    old: (h, t, x) => [`The ${x.item} will not last much longer. We should think about a new one.`, `I fixed the ${x.item} again today. It is getting old.`],
    side: (h, t, x) => [`${x.n} people took the ${x.name}. They like it.`, `The ${x.name} went well. ${x.n} today.`],
    slow: () => ['I am still slow. It is better when you are beside me.', 'I am still learning where everything is.'],
    good: h => [`A good day. ${h.units} people bought something.`, 'No problems today, Boss.', 'People were in a good mood today.'],
  };
  const MOOD = { late: -1, soldout: 0, left: 0, long: -1, quiet: 0, loose: -1, fresh: 0, price: 0, worn: -1, old: 0, side: 1, slow: 0, good: 1, till: -1, slip: 0 };
  const add = {
    dayTalk(s) { // [{ p, k, text, mood, go }] from the people who worked in this shop today
      const S = this.S, h = s.hist[s.hist.length - 1], t = D.TYPES[s.type]; if (!h || h.day !== S.day || !h.open) return [];
      const crew = s.staff.map(i => S.staff[i]).filter(p => p && (h.who || []).includes(p.name)); if (!crew.length) return [];
      const why = this.shopWhy(s), go = k => (why.find(x => x.k === k) || {}).go || null, y = h.why || {}, L = [], put = (k, x, to) => L.push({ k, x, go: to === undefined ? go(k) : to });
      for (const w of why) if (['late', 'soldout', 'left', 'long', 'quiet', 'loose', 'fresh'].includes(w.k)) put(w.k, { sup: this.supOf(s).late ? D.SUPPLIERS[t.style][this.sup(t.style).at] : 'The delivery', alone: crew.length < 2 && !h.owner });
      const worn = this.tired(45).find(x => x.s === s); if (worn) put(worn.at < 30 ? 'worn' : 'old', { item: low(this.itemName(s, worn.k)) }, `shops:${s.id}:store`); if ((y.price || 0) > h.want * .25) put('price', {}, `shops:${s.id}:price`);
      const side = h.menu && this.sideDay(s).sort((a, b) => b.n - a.n)[0]; if (side && side.n > 4 && side.got > 0) put('side', { n: side.n, name: low(side.x.n) }, `shops:${s.id}:menu`);
      const said = [], m = this.managerOf(s.id); crew.sort((a, b) => (b === m) - (a === m) || b.trained - a.trained);
      for (const p of crew.slice(0, 3)) {
        const f = k => this.fate(`talk${S.day}.${p.id}.${k}`), wrong = (y.change || 0) + (y.wrong || 0) + (y.spill || 0); let one = null;
        // Money that is missing: some notice and say it, some notice and do not, some do not notice. It proves nothing about anybody
        if (s.rec && h.short > 0 && !L.till && f('till') < (p.honest ? .6 : .4)) { L.till = 1; one = { k: 'till', text: `The till is short by ₱${Math.round(h.short).toLocaleString('en-US')}. I counted twice.`, go: `till:${s.id}` }; }
        else if (wrong > 2 && p.trained < .9 && f('slip') < .5) one = { k: 'slip', text: `I made mistakes with ${wrong > 9 ? 'many' : 'a few'} orders. Sorry, Boss.`, go: null };
        else { const x = L.find(x => !said.includes(x.k)) || (p.trained < .6 ? { k: 'slow', x: {}, go: null } : { k: 'good', x: {}, go: null }), W = SAY[x.k](h, t, x.x); said.push(x.k); one = { k: x.k, text: W[Math.floor(f(x.k) * W.length)], go: Array.isArray(x.go) ? x.go[1] : x.go, label: Array.isArray(x.go) ? x.go[0] : '' }; }
        out1(one, p);
      }
      function out1(o, p) { said.out = (said.out || []).concat({ p, s, mood: MOOD[o.k], ...o }); }
      return said.out || [];
    },
    allTalk() { // the whole company, problems first. One voice for each shop when there are many
      const S = this.S, L = S.shops.map(s => this.dayTalk(s)), one = S.shops.length > 3; return L.flatMap(x => one ? x.slice(0, 1) : x).sort((a, b) => a.mood - b.mood);
    },
    lastDays(n) { // the whole company, one row a day: what came in, and what you kept
      return this.S.ledger.slice(-n).map(l => ({ day: l.day, kept: Math.round(this.constructor.profit(l)), sales: Math.round(l.sales || 0) }));
    },
    shopDays(s, n) { // one shop on the same days
      const S = this.S, stock = !!D.TYPES[s.type].stock, by = new Map(s.hist.map(h => [h.day, h])); return S.ledger.slice(-n).map(l => { const h0 = by.get(l.day), h = h0 && h0.want === undefined ? null : h0; /* a day from an old save has no number */ return { day: l.day, open: !!h && h.open, none: !h, made: h && h.open ? stock ? h.made : h.units || 0 : 0, want: h && h.open ? h.want || 0 : 0, sold: h && h.open ? h.units || 0 : 0, kept: h0 ? Math.round(h0.profit) : 0 }; });
    },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
