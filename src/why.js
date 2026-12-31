// Why a day went the way it did, in plain words, and what your people say when cash is missing. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const peso = n => '₱' + Math.round(Math.abs(n)).toLocaleString('en-US'), low = t => t[0].toLowerCase() + t.slice(1), sum = (L, f) => L.reduce((a, x) => a + (f(x) || 0), 0), avg = (L, f) => L.length ? sum(L, f) / L.length : 0;
  const s1 = (n, t) => `${n} ${t}${n === 1 ? '' : 's'}`, people = n => n === 1 ? '1 person' : `${n} people`;
  // what people say when you ask about the till. Someone who takes money can say every one of these too
  const SAID = {
    own: ['“That was me. I gave wrong change when the line got long. I am sorry.”', '“I think I gave somebody too much back. Twice, maybe.”', '“I am slow with the coins, and then I hurry, and then it is wrong.”'],
    none: ['“It was right when I counted it. I do not know either.”', '“I wrote down every sale. I can show you.”', '“I do not know. But I also want to know.”'],
    vague: ['“People drop coins. It happens.”', '“Is that a lot? It is a small shop.”', '“Maybe the customers. They come very close to the till.”'],
    cold: ['“Do you count it every day now?”', '“Are you asking everybody, or only me?”'],
    other: ['“I do not want trouble. But look at the days when %s closes.”', '“Ask %s. I say nothing more.”'],
  };
  const add = {
    // ---- why the day ended like this ---------------------------------------------------------
    usual(k) { return avg(this.S.ledger.slice(-11, -1).filter(l => l.sales > 0), l => l[k]); }, // an ordinary day lately
    needBuy(s, h) { const keep = (h.price || s.price) - this.unitCost(s); return keep <= 0 ? 0 : Math.ceil(((h.rent || 0) + (h.wage || 0) + (this.S.shops.length === 1 ? this.living() : 0)) / keep); }, // customers until rent, salaries and food are paid
    fewer(s, h) { // why fewer people came than usual
      const S = this.S, wx = this.weather(S.day), t = D.TYPES[s.type], w = this.word(S.day), H = s.hist.filter(x => x.open && x !== h).slice(-8); if (wx === 'rain' && (t.wx.rain || 1) < .85) return 'because of the rain'; if (wx === 'sun' && (t.wx.sun || 1) < .85) return 'because of the heat';
      if (w && w[1] < 1 && this.wordOf(s, S.day) < 1) return `because of this: ${low(w[0]).replace(/\.$/, '')}`; if (H.length && h.price > avg(H, x => x.price) * 1.06) return 'and your price is higher than before'; if (H.length && h.rep < avg(H, x => x.rep) - 4) return 'because word of the bad days gets around'; if (S.slump) return 'because times are hard'; return '';
    },
    mainLoss(s, h) { // the one diagnosis: of selling out, a slow line and leftovers, the one that cost the most money. Every page asks here, so they never disagree
      const t = D.TYPES[s.type], y = h.why || {}, keep = Math.max(0, (h.price || s.price) - this.unitCost(s)), long = y.long || 0, L = [['long', long > 3 ? long * keep : 0]];
      if (t.stock) L.push(['soldout', (y.soldout || 0) * keep], ['left', Math.round((h.left || 0) * (1 - .66 * this.works1(s, 'keep'))) * this.unitCost(s)]); L.sort((a, b) => b[1] - a[1]); return L[0][1] > 0 ? L[0][0] : '';
    },
    lineFix(s) { // what helps against a slow line: hands, or gear when a salary costs more than the line does
      if (s.staff.length >= this.slotsOf(s)) return 'gear'; return s.staff.length && this.handWorth(s).gain < 450 ? 'gear' : 'hands';
    },
    shopWhy(s) { // what cost this shop money today, biggest first. amt: about how much
      const S = this.S, t = D.TYPES[s.type], h = s.hist[s.hist.length - 1], out = [], at = S.shops.length > 1 ? ` at the ${this.called(s)}` : ''; if (!h || h.day !== S.day) return out;
      const H = s.hist.filter(x => x.open && x !== h).slice(-8), put = (k, amt, text, go) => { if (amt > 0) out.push({ k, id: s.id, amt: Math.round(amt), text, go }); };
      if (!h.open) { if (s.party && s.party.day > S.day) return out; const lost = avg(H, x => x.rev - (x.sup || x.rev * .4)), why = this.idle(s, S.day); put('shut', lost || (h.rent || 0), why ? `${why.replace(/ today$/, '')}. No customers${at}, but the rent is the same.` : this.works(s, S.day) ? `The builders are in${at}, so it is closed.` : s.staff.length ? `Closed${at}. Everyone who works there was off.` : `Closed${at}. You were not there, and nobody else works there.`, why || this.works(s, S.day) ? null : ['Find someone', 'people:pool']); return out; }
      const y = h.why || {}, price = h.price || s.price, keep = Math.max(0, price - this.unitCost(s)), gone = y.soldout || 0, wasted = Math.round((h.left || 0) * (1 - .66 * this.works1(s, 'keep')));
      if (t.stock && gone > 2) put('soldout', gone * keep, `You ran out${at}. ${people(gone)} went home without one.`, ['Make more', `amount:${s.id}`]);
      if (t.stock && wasted > 2) put('left', wasted * this.unitCost(s), `${s1(h.left, t.item)} left over${at}${this.works1(s, 'keep') === 1 ? ', and a third of them is lost' : ' and thrown away'}.`, ['Make fewer', `amount:${s.id}`]);
      if (h.late) { const k = t.style, own = this.supOf(s).late > 0; put('late', h.want * .66 * keep, `${own ? `${D.SUPPLIERS[k][this.sup(k).at]} came late` : 'The delivery came late'}${at}. Half the morning was lost.`, own ? ['Change the supplier', `seller:${k}`] : null); }
      if ((y.long || 0) > 2) put('long', y.long * keep, `${people(y.long)} left the line${at}. It was too slow.`, this.lineFix(s) === 'hands' ? ['Find help', 'people:pool'] : ['Faster equipment', `shops:${s.id}:gear`]);
      const want = avg(H, x => x.want), few = this.fewer(s, h); if (H.length > 2 && h.want < want * .82) put('quiet', (want - h.want) * keep, `Only ${people(h.want)} came${at}, usually ${Math.round(want)}${few ? `, ${few}` : ''}.`, ['Bring people in', 'promo:' + s.id]); if (out.length && out[out.length - 1].k === 'quiet' && /rain|weather/.test(few || '')) out[out.length - 1].wet = true; // nothing to fix
      if ((h.fresh || 0) > 20) put('fresh', h.fresh, `You are still new to this business${at}. About ${peso(h.fresh)} went into wrong orders and waste.`, ['How to learn it', `shops:${s.id}:run`]);
      if (h.loose > .05) put('loose', h.want * .4 * h.loose * keep + h.loose * .1 * h.rev, `Nobody looked after it${at} for ${this.unseen(s)} days. People get careless.`, ['Go there', 'evening:where']);
      if (h.short > 0 && s.rec) put('mistakes', h.short, `${peso(h.short)} is missing from the till${at}.`, s.staff.length ? ['Ask your people', `till:${s.id}`] : null);
      if ((h.refund || 0) > 0) put('refund', h.refund, `Wrong orders${at}: you gave ${peso(h.refund)} back.`, null);
      const need = this.needBuy(s, h); if (h.profit < 0 || S.shops.length === 1 && h.profit < this.living()) { if (!need) put('thin', Math.abs(h.profit), `You lose money on every ${t.item}${at}: it costs more than ₱${price}.`, ['Change the price', `shops:${s.id}:price`]); else if (h.units < need) put('thin', (need - h.units) * keep, `Too few buyers${at}. At ₱${price} you keep ${peso(keep)} each, so rent, ${h.wage ? 'salaries' : ''}${h.wage && S.shops.length === 1 ? ' and ' : ''}${S.shops.length === 1 ? 'your food' : ''} need ${need} buyers. ${h.units} came.`.replace('rent, need', 'the rent needs').replace('rent, your food need', 'rent and your food need').replace('rent, salaries need', 'rent and salaries need'), ['Look at the price', `shops:${s.id}:price`]); }
      return out.sort((a, b) => b.amt - a.amt);
    },
    health7(s) { // is this business in trouble? One bad day is not trouble, and a day with the builders in is no trouble at all. st: work, fail, bad, shut, fresh, good
      const S = this.S, H = s.hist.filter(h => h.day > S.day - 7), h = H.length && H[H.length - 1].day === S.day ? H[H.length - 1] : null, week = Math.round(sum(H, x => x.profit)), n = H.length, A = H.filter(x => x.off !== 'works'), late = sum(A.slice(-3), x => x.profit);
      return { week, n, st: this.works(s, S.day) && s.work.shut ? 'work' : A.length > 2 && sum(A, x => x.profit) < 0 && late < 0 ? 'fail' : h && !h.open ? 'shut' : h && h.profit < 0 ? 'bad' : n < 3 ? 'fresh' : 'good' };
    },
    weekWhy(s) { return this.weekWhys(s)[0]; },
    weekWhys(s) { // why a business loses money for days, not only today
      const H = s.hist.filter(h => h.day > this.S.day - 7), on = H.filter(h => h.open), few = this.few(), at = ` at the ${this.called(s)}`, unit = this.unitCost(s), out = [], tot = f => sum(on, f), y = k => tot(h => (h.why && h.why[k] || 0)), keep = Math.max(0, s.price - unit), t = D.TYPES[s.type], put = (amt, text, go) => amt > 0 && out.push({ k: 'week', id: s.id, amt: Math.round(amt), text, go });
      const shut = H.filter(h => !h.open && (h.off || 'nobody') === 'nobody' && !(D.TYPES[s.type].weekdays && this.dow(h.day) > 4)).length, amount = `amount:${s.id}`, gone = y('soldout'), long = y('long'), waste = tot(h => h.left || 0) * (1 - .66 * this.works1(s, 'keep')); if (shut > 1) put(shut * Math.max(300, avg(on, h => h.rev - (h.sup || 0)) || 300), `Closed on ${shut} of the last ${H.length} days, and the rent goes on.`, s.staff.length ? ['See who works there', 'people:staff'] : ['Find someone', 'people:pool']);
      if (t.stock) { put(gone * keep, `This week ${people(gone)} found nothing left${at}.`, ['Make more', amount]); put(waste * unit, `This week you threw away about ${s1(Math.round(waste), t.item)}${at}.`, ['Make fewer', amount]); } put(long * keep, `This week ${people(long)} left a line that was too slow${at}.`, this.lineFix(s) === 'hands' ? ['Find help', 'people:pool'] : ['Faster equipment', `shops:${s.id}:gear`]);
      if (keep < unit * .4) put(tot(h => h.units || 0) * (unit * .6 - keep * .5), `You keep only ${peso(keep)} of every ${peso(s.price)}${at}. That does not pay the costs.`, ['Change the price', `shops:${s.id}:price`]); if (!out.length) put(1, `Too few people buy to pay for rent and salaries${at}.`, ['Bring people in', `promo:${s.id}`]); return out.sort((a, b) => b.amt - a.amt);
    },
    whyDay() { // the whole company. list: biggest reasons first
      const S = this.S, L = S.ledger[S.ledger.length - 1] || {}, P = this.constructor.profit(L), sales = L.sales || 0, out = [];
      for (const s of S.shops) out.push(...this.shopWhy(s).filter(x => x.k !== 'thin' || P < 0)); const put = (k, text, go, min) => { const n = -(L[k] || 0), u = -this.usual(k); if (n > Math.max(min || 60, u * 1.5)) out.push({ k, amt: Math.round(n), text: text(peso(n)), go: go || null }); };
      put('tax', () => 'Tax for the last 12 weeks. It comes four times a year.'); put('fines', () => 'City hall fined you.'); put('repair', () => 'Repairs, and things you bought again.'); put('stolen', () => 'Thieves took it.', ['See what helps', 'company::risk']);
      put('ads', () => 'Advertising. It pays off later, or not at all.', ['See results', 'promo:']); put('other', () => 'Things you bought, checks and surveys. You pay this only once.', null, 150); put('interest', () => 'Interest on your loans.', ['See loans', 'money:loan'], Math.max(60, sales * .05)); put('waste', () => 'Rubbish pick-up.', null, sales * .05);
      if (L.mistakes && !S.shops.some(s => s.rec)) out.push({ k: 'mistakes', amt: Math.round(-L.mistakes), text: 'Gone, and nobody knows why. You write nothing down.', go: ['Ask your people', 'till:' + ((S.shops.find(s => { const h = s.hist[s.hist.length - 1]; return h && h.day === S.day && h.short > 0; }) || S.shops[0]).id)] });
      { const n = -(L.wages || 0), u = -this.usual('wages'); if (u && n > u * 1.7 && n - u > 300) out.push({ k: 'wages', amt: Math.round(n - u), text: 'More salaries than usual: bonuses, paid leave or new people.', go: null }); }
      const shops = sum(S.shops, s => { const h = s.hist[s.hist.length - 1]; return h && h.day === S.day ? h.profit : 0; }), home = -(L.home || 0); if (P < 0 && shops > 0 && home > shops * .5) out.push({ k: 'home', amt: Math.round(home), text: `Your ${S.shops.length > 1 ? 'shops' : 'shop'} made ${peso(shops)}, but your own food and home cost ${peso(home)}.`, go: ['Live cheaper', 'home:'] });
      const H = S.ledger.slice(-8, -1), usual = H.length > 2 ? avg(H, l => this.constructor.profit(l)) : null, cost = sales - P, list = out.filter(x => x.amt > Math.max(25, sales * .02)).sort((a, b) => b.amt - a.amt);
      if (list.some(x => x.k !== 'thin' && x.k !== 'home' && x.amt >= -P)) for (let i = list.length - 1; i >= 0; i--) if (list[i].k === 'thin') list.splice(i, 1); // the plain reason is enough
      return { P, sales, cost, usual, shops, list, head: P < 0 ? sales > 0 ? `You sold for ${peso(sales)}, but the day cost ${peso(cost)}. That is ${peso(P)} too much.` : `Nothing was sold, and the day still cost ${peso(cost)}.` : `You sold for ${peso(sales)}, the day cost ${peso(cost)}, and ${peso(P)} is left.` };
    },
    // ---- cash is missing: ask, then do something ----------------------------------------------
    tillOf(s) { // what you can know about it
      const P = s.staff.map(i => this.S.staff[i]).filter(Boolean), H = s.hist.filter(h => h.day > this.S.day - 14); return { sum: Math.round(sum(H, h => h.short)), days: H.filter(h => h.short > 0).length, of: H.filter(h => h.open).length, who: P, known: s.rec > 0 };
    },
    askTill(id) { // everybody answers once a week
      const p = this.S.staff[id], s = p && this.where(p.id); if (!s) return ''; if (p.said && this.S.day - p.said.day < 7) return p.said.text;
      const mates = s.staff.map(i => this.S.staff[i]).filter(q => q && q !== p), thief = mates.find(q => q.took), slip = (p.slip || 0) > 0; let k, who = null; const r = this.rnd();
      if (!p.honest && p.took) k = r < .4 ? 'own' : r < .6 ? 'none' : r < .85 ? 'vague' : 'cold'; // a good liar sounds like everybody else
      else if (thief && r < .3 + .15 * Math.max(0, p.loyal || 0)) { k = 'other'; who = thief; } // being good to people does not stop stealing, but somebody may tell you
      else if (slip && r < .85) k = 'own'; else if (mates.length && r > .94) { k = 'other'; who = this.pick(mates); } else k = r < .5 ? 'none' : 'vague';
      p.said = { day: this.S.day, k, text: this.pick(SAID[k]).replace('%s', who ? who.name : '') }; return p.said.text;
    },
    drawerCost(s) { return Math.max(900, Math.round(this.big(s) * .004 / 100) * 100 + 300 * this.slotsOf(s)); },
    drillCost(s) { return 200 * Math.max(1, s.staff.length); },
    tillDo(id, k, pid) { // what can be done about it
      const S = this.S, s = this.shop(id), p = pid && S.staff[pid]; if (!s) return '';
      if (k === 'drawer') { const c = this.drawerCost(s); if (s.drawer || S.cash < c) return ''; this.book('other', -c); s.drawer = S.day; s.staff.forEach(i => { S.staff[i].short0 = S.staff[i].short; }); return 'From tomorrow everyone has their own drawer. If cash is missing, you see whose it was.'; }
      if (k === 'drill') { const c = this.drillCost(s); if (S.cash < c || this.drilled(s)) return ''; this.book('wages', -c); s.staff.forEach(i => { S.staff[i].calc = S.day + 90; }); return 'An hour of practice with coins. Mistakes with change drop by more than half. It does nothing against stealing.'; }
      if (k === 'warn' && p) { if (p.told > S.day) return ''; p.told = S.day + 21; if (p.honest) this.warm(p, -.4); return p.honest || this.rnd() < .5 ? `${p.name} looks at the floor, and nods.` : `${p.name} laughs a little, and says: “Of course, Boss.”`; }
      return '';
    },
    drilled(s) { return s.staff.length > 0 && s.staff.every(i => (this.S.staff[i].calc || 0) > this.S.day + 20); },
    grip(p, s) { return (s.drawer ? .65 : 1) * (p.told > this.S.day ? .5 : 1) * (1 + .6 * this.loose(s)); }, // control makes stealing harder. Being liked does not
  };
  const put = Sim => { Object.assign(Sim.prototype, add); };
  if (node) module.exports = put; else put(root.Sim);
})(this);
