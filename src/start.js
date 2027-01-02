// The first weeks: one small shop, one decision a day, and new tools one at a time. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined', D = node ? require('./data.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), peso = n => '₱' + Math.round(Math.abs(n)).toLocaleString('en-US');
  const many = (t, n) => n + ' ' + t.item + (n === 1 ? '' : 's');
  // what people say about tomorrow, and how much it changes the day
  const WORDS = {
    game: ['There is a basketball game on the plaza.', 1.5], bus: ['Two tour buses stop here at noon.', 1.39], sports: ['The school next door has sports day.', 1.44], song: ['There is a singing contest on the plaza.', 1.47], wedding: ['There is a big wedding at the church.', 1.36], market: ['The big Sunday market is on the plaza this time.', 1.39], exams: ['The college has its last exam, and everyone comes out at noon.', 1.41], parade: ['A small parade goes down this street.', 1.33],
    road: ['The road in front is closed for repairs.', 0.52], tv: ['Everyone stays home for the boxing match on TV.', 0.5], free: ['A new stall gives away free samples.', 0.58], school: ['There is no school, and the market is closed.', 0.54], water: ['The street has no water, so people stay away.', 0.52], power: ['The power is cut on the whole street.', 0.56], police: ['Police are checking every car, so people go around.', 0.54],
  };
  // each step asks for one thing, and opens one new thing when it is done. days: it moves on by itself after that many
  const STEPS = [
    { id: 'guess', days: 4, goal: (g, s, t) => g.S.flow ? `Earn your first ₱${g.constructor.FIRST.toLocaleString('en-US')} (₱${Math.max(0, g.earned1()).toLocaleString('en-US')} so far)` : `Guess how many ${t.item}s people will buy`, done: g => g.S.flow ? g.earned1() >= g.constructor.FIRST : g.S.guide.stars >= 3, news: ['Your price', (g, s, t) => g.S.flow ? `You can now change what one ${t.item} costs, but ask your customers first. You can also buy upgrades. Each one says what it should bring you, and some are not worth their price.` : `You can now change what one ${t.item} costs. Dearer means fewer customers, but more from each.`] },
    { id: 'price', days: 5, goal: g => g.S.flow && !g.priceOk(g.S.shops[0]) ? g.priceWait(g.S.shops[0]).length ? 'Wait and hear what people would pay' : 'Find out what people would pay' : g.S.guide.best > 0 ? `Change your price, and keep more than on your best day: ${peso(g.S.guide.best)}` : 'Find a good price', done: g => g.S.guide.beat, news: ['Better equipment', () => 'You can now buy things for your shop. Each one helps with something else.'] },
    { id: 'gear', days: 5, goal: g => g.S.flow ? 'Buy an upgrade that pays for itself' : 'Buy one thing for your shop', done: (g, s) => !!s.work || !!s.way || Object.keys(s.gear).length > 0 || g.S.flow && [s.lv, s.fork].some(x => Object.keys(x || {}).length > 0), news: ['A helper', () => 'You can now hire someone. You are getting tired, and while you work alone, a day off means a closed shop.'] },
    { id: 'help', days: 7, goal: () => 'Hire a helper', done: g => Object.keys(g.S.staff).length > 0, news: ['A day off', (g, s) => { const p = g.S.staff[s.staff[0]]; return `${p ? p.name : 'Your helper'} makes mistakes when alone and new. Work together for a few days. Then stay home, and see how it goes.`; }] },
    { id: 'rest', days: 9, goal: (g, s) => { const p = g.S.staff[s.staff[0]]; return p && g.offOn(p, g.S.day + 1) ? `Stay at the shop tomorrow: it is ${p.name}’s free day` : `Take a day off while ${p ? p.name : 'a helper'} runs the shop`; }, done: g => g.S.guide.off, news: ['Your shop can become something bigger', () => 'It can run without you for a day. That is how it grows. Now choose what it should become. When the first step is done, people will come to you with offers for new businesses.'] },
  ];
  // After the steps, the rest of the game opens one thing at a time, every second evening. Offers do not wait for a day: they come when a shop has taken its first step in the tree
  const EVERY = 2, OPENS = [
    ['tree'], // opens together with the news of the last step
    ['review', 'The day on one page', 'You now have a day review: what you kept, what you have to pay soon, and what is still to decide. The reasons are in the reports.'],
    ['ads', 'Adverts and events', 'You can now bring more people in, with flyers, music or a sale. Do it when you can serve them: more people do not help if you run out, or if the line is too long.', ['See adverts', 'promo:stand']],
    ['numbers', 'Charts, records and tax', 'Your reports now have charts and a record book, and you can see what tax you will pay. Your plan also says what sold before, and what the sky and the season do.'],
    ['week', 'Your calendar', 'You can now plan more than one day ahead. The calendar also has your people and your suppliers, and it shows on which days you are closed.'],
    ['town', 'Letters and visitors', 'People now come to you with chances and with problems. Read well before you say yes.'],
  ];
  const more = {
    // ---- what the player can use ------------------------------------------------------
    few() { return !!this.S.guide && this.S.shops.length < 5; }, // few enough shops to plan each of them by hand
    learning() { const G = this.S.guide; return !!G && !G.over; },
    can(k) { return !this.learning() || this.S.guide.at > STEPS.findIndex(x => x.id === k); }, // is this step behind us, so its reward is open
    unlocked(k) { // is this part of the game open. tree, review, ads, numbers, week, town: one after the other. offers: after the first step in the tree
      const S = this.S, G = S.guide; if (!G) return true; if (!G.over) return false; if (!G.slow) return true; if (k === 'offers') return !!G.tier; return !!(G.open || {})[k] || S.shops.length > 1 || !!G.tier && (k === 'review' || k === 'week'); // to meet somebody, you need the calendar
    },
    unlock(k) { const S = this.S, G = S.guide; if (!G || !G.slow || (G.open || {})[k]) return false; (G.open = G.open || {})[k] = S.day || 1; if (k === 'town') S.nextStory = Math.max(S.nextStory, S.day + 2); return true; },
    openAll() { const G = this.S.guide; if (!G) return; if (!G.over) this.skipGuide(); delete G.slow; }, // everything at once, as in old saves
    nextOpen() { // at night: one more part of the game, with a few words about it
      const S = this.S, G = S.guide; if (!G.slow) return; if (G.tier === S.day) { G.fresh = ['Offers', 'People heard what your shop became. From now on they call you about new businesses. You can also look for one yourself.', ['See deals', 'deals']]; G.next = S.day + EVERY; return; }
      if (S.day < G.next) return; const x = OPENS.find(o => !this.unlocked(o[0])); if (!x) return; this.unlock(x[0]); G.next = S.day + EVERY; G.fresh = x.slice(1);
    },
    firstTier() { // a shop became something bigger: now the phone rings
      const S = this.S, G = S.guide; if (!G || !G.slow || G.tier) return; G.tier = S.day; this.callsFrom(S.day + 2, true);
    },
    step() { return STEPS[this.S.guide.at]; },
    stepGoal() { const s = this.shop('stand'); return this.step().goal(this, s, D.TYPES[s.type]); },
    beginSmall() { // called right after begin(): the evening before the first day
      const S = this.S, s = S.shops[0], t = D.TYPES[s.type]; S.cash = D.CAPITAL - D.START[s.type].cost; S.ledger = []; S.feed = []; S.events = []; delete S.dawn;
      S.guide = { at: t.stock ? 0 : 1, since: 1, best: 0, stars: 0 }; s.auto = false; s.batch = Math.round(t.demand * .8 / 5) * 5; S.hints = { watch: 1, price: 1, tomorrow: 1, hire: 1, train: 1 };
      S.day = 0; S.phase = 'night'; S.t = 0; S.evening = true; S.act = { k: 'shop', id: 'stand' }; this.T = { walkers: [], shops: {}, fx: [], acted: true }; this.reopenNight(); S.poolDay = 0; this.refreshPool(); S.feed = []; if (this.onSave) this.onSave();
    },
    skipGuide() { const G = this.S.guide; if (!G || G.over) return; G.over = this.S.day || 1; this.queueCalls(); },
    callsFrom(day, easy) { const S = this.S, n = k => easy ? D.DEALS[k].needs : 0; Object.keys(S.deals).filter(k => D.LOTS[k].dist === 'old' && S.deals[k].state === 'hidden').sort((a, b) => n(a) - n(b) || S.deals[a].back - S.deals[b].back).forEach((k, i) => { S.deals[k].back = Math.max(easy && !i ? 0 : S.deals[k].back, day + i * 4); }); }, // easy: first the one that asks for no money of your own
    queueCalls() { const S = this.S; this.callsFrom(S.day + 1); for (const k in S.deals) if (D.LOTS[k].dist !== 'old' && S.deals[k].state === 'hidden') S.deals[k].back = Math.max(S.deals[k].back, S.day + 14 + Math.round(D.DEALS[k].from / 2)); S.nextStory = Math.max(S.nextStory, S.day + 4); },
    // ---- tomorrow ----------------------------------------------------------------------
    word(day) { const w = this.S.word; return w && w.day === day ? WORDS[w.k] : null; },
    wordOf(s, day) { if (s.party && day <= s.party.day) return 1; const w = (s.id === 'stand' || this.few() && this.dist(s.id) === 'old') && this.word(day); if (!w) return 1; const n = D.TYPES[s.type].stock ? w[1] : 1 + (w[1] - 1) * .45; return n < 1 && !D.TYPES[s.type].stock ? n + (1 - n) * .5 * clamp((s.rep - 50) / 30, 0, 1) : n; }, // on a dead day, people who like you still come to a barber or a repair shop
    hurry(s) { if (s.party && s.party.day === this.S.day) return .45; // everyone is on their toes on opening day
      // the line is a problem for later: first learn to guess, then find out that two hands are not enough
      if (!this.S.guide || !D.TYPES[s.type].stock) return 1; const big = this.wordOf(s, this.S.day) > 1; return s.id !== 'stand' ? big ? .6 : 1 : this.learning() ? big ? .5 : this.can('gear') ? .85 : .66 : big ? .6 : 1;
    },
    newWord() {
      const S = this.S, G = S.guide, day = S.day + 1; if (!this.few()) { delete S.word; return; } const old = G.said = G.said || [];
      if (day < 2 || this.weather(day) === 'storm' || this.fiesta('old', day) || this.rnd() < .22) { delete S.word; return; } const wet = this.weather(day) === 'rain', dull = S.word && S.word.day === S.day && WORDS[S.word.k][1] < 1; /* never two dead days in a row */ S.word = { day, k: this.pick((L => L.filter(k => !old.slice(-9).includes(k)).length ? L.filter(k => !old.slice(-9).includes(k)) : L.sort((a, b) => old.lastIndexOf(a) - old.lastIndexOf(b)).slice(0, 2))(Object.keys(WORDS).filter(k => !((wet || dull) && WORDS[k][1] < 1)))) }; old.push(S.word.k); if (old.length > 30) old.shift();
    },
    // ---- the lesson of the day: one sentence, the biggest thing first ---------------------
    lesson(s = this.shop('stand')) {
      const S = this.S, t = D.TYPES[s.type], h = s.hist[s.hist.length - 1]; if (!h || !h.open || h.want === undefined) return null;
      const why = h.why || {}, keep = s.price - this.unitCost(s), out = t.stock ? why.soldout || 0 : 0, left = h.left || 0, wasted = Math.round(left * (1 - .66 * this.works1(s, 'keep'))), long = why.long || 0, dear = (why.price || 0) / Math.max(1, h.sold), off = (out + left) / Math.max(1, h.want), skill = t.stock ? off : long / Math.max(1, h.want);
      const stars = Math.min(skill < .12 ? 3 : skill < .28 ? 2 : 1, t.stock && long > Math.max(15, h.want * .25) ? 2 : 3), away = out, main = this.mainLoss(s, h); let text;
      if (main === 'soldout' && off >= .08) text = `You ran out. ${away} people went home without one, about ${peso(away * s.price)} you could have sold.`;
      else if (main === 'left' && off >= .08) text = this.works1(s, 'keep') === 1 ? `${left} were left over. Most of them are still good tomorrow.` : `${left} were left over and thrown away. They cost you ${peso(wasted * this.unitCost(s))}.`;
      else if (long > 3) text = `${t.stock && stars > 1 && off < .08 ? 'You guessed the amount well. But ' : ''}${long} people left because the line was too long.${S.staff[s.staff[0]] ? '' : ' You have only two hands.'}${off < .08 ? '' : out > left ? ` Another ${out} came too late, when you had run out.` : ` And ${left} were left over.`}`;
      else if (dear > .3 && this.can('guess')) text = 'Many people said it is expensive, but they paid.';
      else text = t.stock ? out > 5 ? `Almost exactly right. Only ${out} people went home without one.` : 'Almost exactly right. Nothing wasted, and nobody went home without one.' : 'Everyone who came was served.';
      const was = s.hist[s.hist.length - 2], gone = h.lost || 0, then = was && was.open ? was.lost || 0 : 0; // did what you changed help?
      if (then >= 20 && gone < then * .5 && h.want > was.want * .7) text = `${then} people walked away the day before. This time only ${gone || 'nobody'}. `.replace('only nobody', 'nobody') + (stars === 3 ? '' : text);
      const free = !h.owner && S.act.k !== 'shop' && h.profit > 0 ? `You stayed away, and ${(h.who || []).join(' and ') || 'your people'} made ${peso(h.profit)} at the shop.${this.constructor.profit(this.S.ledger[this.S.ledger.length - 1] || {}) < 0 ? ' Your own food and other costs were more than that.' : ''}` : '';
      { // fewer people than before, and the reason
        const base = x => x.want / ((t.wx[x.wx] || 1) * (x.w || 1) * (x.promo || 1)), P = s.hist.filter(x => x.open && x.wx && x !== h).slice(-8), a = P.filter(x => x.price < h.price * .97), b = P.concat(h).filter(x => x.price >= h.price * .97 && x.wx); h.wx = h.wx || this.weather(S.day); h.w = h.w || this.wordOf(s, S.day); const av = L => L.reduce((n, x) => n + base(x), 0) / L.length;
        if (a.length > 1 && b.length < 4 && b.length && av(b) < av(a) * .85) text += ` Since the price went up, about ${Math.round((1 - av(b) / av(a)) * 100)}% fewer people come.`; else if (s.rep < 40 && (s.bad || 0) > 1) text += ' Fewer people come now, because word of the bad days gets around.';
      }
      return { free, stars, text, want: h.want, sold: h.units, left, out, long, keep };
    },
    guideNight() { // after closing
      const S = this.S, G = S.guide; if (!G) return; const s = this.shop('stand'), h = s.hist[s.hist.length - 1], L = this.lesson(); for (const x of S.shops) if (this.few() && x !== s) this.starNight(x); if (!h) return this.newWord(); // the shop was lost today, and starts again from nothing
      h.wx = this.weather(S.day); h.w = this.wordOf(s, S.day); if (h.open && L && L.stars === 3 && h.owner && D.TYPES[s.type].stock) this.tips(h); const p = Math.round(this.constructor.profit(this.today()));
      if (h.open) { G.stars = L ? L.stars : 0; { s.rep = clamp(s.rep + this.streak(s, G.stars), 3, 100); G.rep = Math.round(s.rep) - Math.round(G.rep0 || 50); G.rep0 = s.rep; } G.record = G.best > 0 && p > G.best; G.beat = G.beat || (G.record && G.moved && h.price !== G.was); G.best = Math.max(G.best, p); if (!h.owner && S.act.k !== 'shop') G.off = true; } else { G.stars = 0; G.record = false; }
      if (h.price !== G.was && !(h.promo > 1)) { if (G.was) G.moved = true; G.was = h.price; if (G.record && G.moved) G.beat = true; }
      delete G.fresh; if (!G.over) { const x = this.step(); if (x.done(this, s) || S.day - G.since + 1 >= x.days) this.nextStep(); } else this.nextOpen();
      this.newWord();
    },
    tips(h) { h.tip = Math.max(10, Math.round(h.rev * .005) * 10); this.book('sales', h.tip); h.profit += h.tip; },
    runway() { // how many days the money lasts if the coming days are like the last ones
      const L = this.S.ledger.slice(-5); if (L.length < 3) return 0; const p = L.reduce((a, l) => a + this.constructor.profit(l), 0) / L.length; return p < -40 ? { days: Math.max(1, Math.floor(Math.max(0, this.S.cash) / -p)), lose: Math.round(-p / 10) * 10 } : 0;
    },
    streak(s, stars) { s.bad = stars === 1 ? (s.bad || 0) + 1 : 0; return stars === 1 ? -Math.min(9, 2 + s.bad * 2) : D.TYPES[s.type].stock ? [0, 0, .5, 3][stars] : [0, 0, 0, .4][stars]; }, // without an amount to guess, stars come easily, so they are worth less. One bad day is forgiven, a week of them is not
    starNight(s) { // the other shops get stars too
      const S = this.S, h = s.hist[s.hist.length - 1]; if (!h || h.day !== S.day) return; h.wx = this.weather(S.day); h.w = this.wordOf(s, S.day); const L = this.lesson(s); if (!L) return; h.stars = L.stars; s.rep = clamp(s.rep + this.streak(s, L.stars), 3, 100); if (L.stars === 3 && h.owner && D.TYPES[s.type].stock) this.tips(h);
    },
    checkStep() { // hiring or buying counts at once, not only at night
      const G = this.S.guide; if (this.learning() && G.at > 1 && G.at < 4 && this.step().done(this, this.shop('stand'))) { this.nextStep(); return true; } return false;
    },
    tip0() { const s = this.shop('stand'); return Math.round(this.demand(s, this.S.day + 1, true) * 1.12 / 10) * 10; }, // what an old hand would say before the first day
    nextStep() {
      const S = this.S, G = S.guide, s = this.shop('stand'), x = this.step(); G.fresh = [x.news[0], x.news[1](this, s, D.TYPES[s.type])]; G.at++; if (S.flow && G.at === 1) G.at = 2; /* no guessing and no puzzle with the price: straight to the equipment */ G.since = S.day + 1;
      while (STEPS[G.at] && G.at > 1 && STEPS[G.at].done(this, s)) { const y = STEPS[G.at]; G.fresh = [y.news[0], y.news[1](this, s, D.TYPES[s.type])]; G.at++; } // done already
      if (!STEPS[G.at] || G.at === STEPS.length - 1 && !Object.keys(S.staff).length) { G.at = STEPS.length; G.fresh = [STEPS[4].news[0], S.staff[s.staff[0]] ? STEPS[4].news[1]() : 'Choose what it should become. When the first step is done, people will come to you with offers for new businesses. Without a helper, your shop is closed when you meet them.', ['Choose', 'shops:stand:tree']]; this.skipGuide(); G.slow = 1; this.unlock('tree'); G.next = S.day + EVERY; }
    },
    // ---- during the day: now and then something you can do about it ------------------------
    moment() {
      const S = this.S, a = S.act; if (S.phase !== 'day' || S.events.length || !a || a.k !== 'shop') return null; const s = this.shop(a.id), r = this.T.shops[a.id]; if (!s || !r || !r.open || !r.owner) return null; const t = D.TYPES[s.type], coming = r.arr.length - r.ai; { const G = this.guestHere(); if (G) return { k: 'guest', id: G.id }; }
      if (t.stock && !r.topped && S.t > 10 && S.t < 42 && r.stock <= Math.max(4, r.made * .1) && coming > 2) { const n = Math.max(5, Math.round(r.made * .2 / 5) * 5), cost = Math.ceil(this.unitCost(s) * 1.5) * n; if (S.cash >= cost) return { k: 'topped', n, cost, left: r.stock, item: t.item }; }
      if (t.stock && !r.sale && S.t > 33 && S.t < 43 && r.stock > Math.max(6, r.made * .2) && coming < r.stock * .6) return { k: 'sale', n: r.stock, price: Math.round((r.price || s.price) * .6), item: t.item };
      if ((r.calmed || 0) < 2 && S.t > (r.calmAt || 0) && r.queue.filter(w => w.wait > 4.5).length > 1) return { k: 'calm', n: r.queue.length };
      return null;
    },
    seize() {
      const m = this.moment(); if (!m) return false; if (m.k === 'guest') return this.meetGuest(); const S = this.S, s = this.shop(S.act.id), r = this.T.shops[s.id];
      if (m.k === 'topped') { r.topped = true; this.buy(m.cost); r.costs += m.cost; r.stock += m.n; r.made += m.n; }
      if (m.k === 'sale') { r.sale = m.price; const n = Math.round(Math.min(m.n * .7, 4 + r.made * .22)), rest = r.arr.splice(r.ai); for (let i = 0; i < n; i++) rest.push(S.t + 1 + this.rnd() * 7); r.arr.push(...rest.sort((a, b) => a - b)); }
      if (m.k === 'calm') { r.calmed = (r.calmed || 0) + 1; r.calmAt = S.t + 6; r.queue.forEach(w => { w.wait = Math.max(0, w.wait - 7); }); }
      return true;
    },
  };
  const add = Sim => { Sim.STEPS = STEPS; Sim.WORDS = WORDS; Sim.many = many; for (const k in more) Sim.prototype[k] = more[k]; };
  if (node) module.exports = add; else add(root.Sim);
})(this);
