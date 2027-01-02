// What you can change in a shop. Nothing is locked without a reason: a second place needs a second person, buying a lot needs somewhere to keep it, a machine can only take over work that you already do well.
// Everything also hurts, and for a real reason: power, pay, a part for the app, slower days while people get used to it. Only what stands in the shop takes space. Works only while S.flow is on. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, X = node ? require('./steps.js') : root.STEPS1;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), nice = n => n < 1000 ? Math.round(n / 50) * 50 : n < 20000 ? Math.round(n / 100) * 100 : Math.round(n / 1000) * 1000, low = t => t[0].toLowerCase() + t.slice(1);
  const ROOM = 12, PLUS = 4, MOST = .6, DAY = 100; // m² of a cart, more for each time it gets bigger, the most that slow days can cost, practice from one full day
  const LINE = {
    a: { n: 'More people', k: ['sign', 'seen', 'nice', ['loud', 'name']], why: 'People who come for a low price do not pay for something special. You have to choose.' },
    b: { n: 'Faster', k: ['hand', 'fast', 'big', ['auto', 'drill']], why: 'You do not teach people for months what a machine will do. You have to choose.' },
    c: { n: 'Earn more', k: ['pot', 'keep', 'more', ['bulk', 'best']], why: 'The cheapest and the best do not come from the same seller. You have to choose.' },
  };
  const GEARS = ['seen', 'fast', 'keep', 'nice', 'more', 'big'];
  // m: space in the shop. run: what it costs every day, as a part of a normal day's profit, and for what. days, by, slow: how long it is slower, how much, and why. c: price, in normal days of profit. back: what you get for it later
  const PART = {
    sign: { m: 0, more: .08, ask: .99, run: 0, c: .4, back: 0 }, hand: { m: 0, svc: .1, run: .025, of: 'pay', days: 2, by: .08, slow: 'until it is a habit', c: .35, back: 0 }, pot: { m: 0, cost: .05, rep: -.05, run: 0, days: 2, by: .05, slow: 'until it is a habit', c: .35, back: 0 },
    seen: { m: 0, run: .012, of: 'paint and care', back: .3 }, fast: { m: 2, run: .03, of: 'care', days: 3, by: .16, slow: 'while people learn to use it', back: .45 }, keep: { m: 2, run: .012, of: 'care', back: .5 },
    nice: { m: 3, run: .03, of: 'cleaning', back: .3 }, big: { m: 4, run: .045, of: 'rent, light and care', days: 3, by: .18, slow: 'until everybody knows their place', back: .4 }, more: { m: 2, run: .02, of: 'more to buy and check', days: 4, by: .12, slow: 'while people learn to make and sell it', back: .4 },
    loud: { m: 1, more: .2, ask: .95, run: .01, of: 'packing', days: 4, by: .14, slow: 'because orders come from two sides', c: 2.6, back: .1 }, name: { m: 0, more: -.06, ask: 1.12, run: 0, days: 5, by: .12, slow: 'until the right people hear of it', c: 3.2, back: 0 },
    auto: { m: 2, svc: .24, run: .06, of: 'power and repairs', wear: 1.8, days: 5, by: .24, slow: 'while it gets set up and learned', big: 1.2, back: .35 }, drill: { m: 0, svc: .12, rep: .2, run: .05, of: 'higher pay', days: 10, by: .14, slow: 'because people are in class', c: 2.8, back: 0 },
    bulk: { m: 3, cost: .11, rep: -.2, run: 0, stock: 9, back: .8 }, best: { m: 0, cost: -.07, rep: .3, ask: 1.08, run: 0, days: 2, by: .06, slow: 'until the new supplier is used to you', c: 1.6, back: 0 },
  };
  const SOFT = ['rooms', 'members', 'clients', 'wheels', 'care'], PHONE = { m: 0, svc: .24, rep: -.08, run: .05, of: 'the program and its support', days: 5, by: .2, slow: 'until everybody uses it', c: 5, back: 0 }; // a program on a phone is no machine
  const STORE = 'rack chest locker icebox fridge tank jars bags table warmer book2 book3'.split(' '), OUT = 'solar umbrella truck scooter boat pylon vest'.split(' '), BUILD = /\b(floors?|halls?|rooms?|wing|houses?|building|villas?|land|field|campus|upstairs|tower|station|huts|courts|decks?|ship|plane|yard|trucks?|vans?|boat|pond|lane|basket|rider|pedicab|bike|team|crew)\b/i; // what does not stand in the shop
  const POWER = 'neon chest fridge blender warmer mixer oven washer iron saw grinder sealer printer espresso fan aqua cctv speaker till phone juice pool hood'.split(' '), TWO = /^(second|third|two|another|four|bigger kitchen)\b(?!.*\b(shelf|rack|pot|freezer|row|wall|pond|kettle|floor|hall|yard|field|cage|box|fridge|oven)s?\b)/i;
  const all = Object.values(LINE).flatMap(l => l.k.flat()), rowOf = k => { for (const l in LINE) { const i = LINE[l].k.findIndex(x => x === k || Array.isArray(x) && x.includes(k)); if (i >= 0) return [l, i]; } return null; }, isG = k => GEARS.includes(k), fam = s => X.famOf(s.type, D.TYPES[s.type].style), gearOf = (s, k) => D.GEAR[s.type].find(x => x[0] === k), P0 = v => Math.round(v * 100);
  const roomOf = (s, k) => { if (!isG(k)) return partOf(s, k).m; const g = gearOf(s, k); return PART[k].m && !OUT.includes(g[2]) && !(k === 'more' && ['phone', 'book1', 'book2'].includes(g[2])) && !(k === 'fast' && fam(s) === 'clients') && !(k === 'big' && BUILD.test(g[1])) ? PART[k].m : 0; };
  const partOf = (s, k) => { const f = fam(s), p = PART[k]; if (k === 'auto' && SOFT.includes(f)) return PHONE; if (k === 'loud' && !['food', 'goods'].includes(f)) return { ...p, m: 0, of: 'answering messages' }; if (k === 'bulk' && ['clients', 'wheels', 'members'].includes(f)) return { ...p, m: 0 }; return p; };
  const add = {
    techOn(s) { return !!this.S.flow && this.S.idle !== undefined && !!s; },
    techStart(s) { // once for each shop: small steps from before become the first parts, and the rest is paid back
      if (s.tv === 2) return; const first = s.kh === undefined; s.tv = 2; s.fork = s.fork || {}; s.seenP = s.seenP || Object.keys(s.gear); const lv = s.lv || {}; let back = 0;
      if (first) { s.kh = 0; for (const k in lv) { const c = nice(D.gearCost(s.type, 'seen') * .5); for (let i = 1; i < lv[k]; i++) { back += nice(c * Math.pow(1.5, i)); s.kh += 60; } lv[k] = Math.min(1, lv[k]); } } else { for (const k in s.un || {}) if (k !== 'name' && k !== 'drill' && k !== 'best' && rowOf(k)) s.kh += [60, 200, 500, 900][rowOf(k)[1]]; } // what was spent on unlocking comes back as practice
      s.lv = lv; delete s.un; if (back) { this.book('build', back); this.S.events.push({ type: 'note', t: 'Upgrades work differently now', x: `What you had above the first step is paid back: ₱${back.toLocaleString('en-US')}.`, go: ['See the upgrades', 'up:' + s.id] }); }
    },
    hasPart(s, k) { return isG(k) ? !!s.gear[k] : !!((s.lv || {})[k] || (s.fork || {})[k]); },
    stands(s, k) { return !!s && (isG(k) ? !!gearOf(s, k) : ['auto', 'bulk'].includes(k) && roomOf(s, k) > 0); }, // can you see it at the shop?
    standPic(s, k) { return k === 'bulk' ? 'crates' : this.partPic(s, k); },
    partName(s, k) { return isG(k) ? gearOf(s, k)[1] : X.STEPS[fam(s)][k].n; },
    partPic(s, k) { return isG(k) ? gearOf(s, k)[2] : X.STEPS[fam(s)][k].p; },
    partCost(s, k) { const p = partOf(s, k), t = D.TYPES[s.type]; return isG(k) ? D.gearCost(s.type, k) : p.big ? nice(D.gearCost(s.type, 'big') * p.big) : p.stock ? Math.max(1500, nice(t.demand * t.cost * (this.vol ? this.vol(s) : 1) * p.stock)) : Math.max(200, nice(this.dayWorth(s) * p.c * (1 + this.creep() * .3))); },
    m2(s) { const c = D.START[s.type] ? 0 : D.scratch(s.type); return c < 15000 ? 1 : c < 250000 ? 3 : c < 1e6 ? 8 : c < 4e6 ? 25 : 80; }, // a step of space, in square metres
    spaceMax(s) { return ROOM + PLUS * ((s.size || 0) + (s.fl || 0)); },
    spaceUsed(s) { return all.reduce((a, k) => a + (this.hasPart(s, k) || this.onWay(s, k) || s.work && s.work.kind === k ? roomOf(s, k) : 0), 0); },
    partsDone(s) { return all.reduce((a, k) => a + (this.hasPart(s, k) ? rowOf(k)[1] + 1 : 0), 0); }, // how far it is, for the rivals
    dayWorth(s) { const t = D.TYPES[s.type]; return t.demand * (t.price - t.cost) * (this.vol ? this.vol(s) : 1); },
    partRun(s, k) { const p = partOf(s, k), x = isG(k) && POWER.includes(gearOf(s, k)[2]) && !/drawer/i.test(gearOf(s, k)[1]); return Math.round(this.dayWorth(s) * (p.run + (x && k !== 'nice' && k !== 'more' ? .016 : 0))); }, // what it costs every day
    runFor(s, k) { const g = isG(k) && gearOf(s, k), x = g && POWER.includes(g[2]) && !/drawer/i.test(g[1]), sun = g && g[2] === 'solar'; return sun ? 'care' : k === 'seen' ? x ? 'electricity' : PART[k].of : x && (k === 'fast' || k === 'keep') ? 'electricity and care' : k === 'big' && !roomOf(s, k) ? 'pay, light and repairs' : partOf(s, k).of || ''; },
    runAll(s) { return this.techOn(s) ? all.reduce((a, k) => a + (this.hasPart(s, k) ? this.partRun(s, k) : 0), 0) : 0; },
    learnNow(s, day) { const L = s.learn, d = day === undefined ? this.S.day : day; return L && d <= L.till ? L.by : 0; }, // how many sales it costs on that day
    learnIt(s, k, from) { const r = partOf(s, k); if (!r.days) return; const was = this.learnNow(s, from + 1) ? s.learn : null; s.learn = { till: Math.max(was ? was.till : 0, from) + r.days, by: Math.min(MOST, (was ? was.by : 0) + r.by), k, all: (was && was.all || 0) + r.days }; },
    learnPlan(s, k) { const r = partOf(s, k), was = this.learnNow(s, this.S.day + 1); return { days: r.days || 0, one: r.by || 0, by: Math.min(MOST, was + (r.by || 0)), was: r.days ? was : 0, slow: r.slow || '' }; },
    goodOf(s, k) { // what it does, in the words of this trade
      const f = fam(s), W = X.GROUP.includes(s.type) ? 'You can take' : X.WORK[f], sp = v => X.GROUP.includes(s.type) ? `${W} ${P0(v)}% more people an hour` : `${W} ${P0(v)}% faster`;
      if (k === 'fast') return X.GROUP.includes(s.type) ? 'You can take a quarter more people an hour' : X.FAST[f]; if (k === 'nice') return X.NICE[f] || D.does(s.type, k); if (k === 'big') return X.GROUP.includes(s.type) ? '12% more customers, and more of them find a place' : this.twoOf(s) ? '12% more customers, and two can be served at once' : D.does(s.type, k); if (isG(k)) return D.does(s.type, k);
      return { sign: '8% more customers', hand: sp(.1), pot: 'You use 5% less', loud: '20% more orders', name: 'People pay 12% more', auto: X.GROUP.includes(s.type) ? 'No empty places: 24% more people an hour' : sp(.24), drill: `${sp(.12)}, and people like you more every day`, bulk: 'Supplies cost 11% less', best: 'People pay 8% more, and like you more every day' }[k];
    },
    badOf(s, k) { // and what is bad about it, with the real reason
      if (isG(k)) return k === 'big' && this.twoOf(s) ? 'It stands empty when nobody works there' : ''; const b = X.STEPS[fam(s)][k].b; return b + ({ sign: ': they pay 1% less', pot: ': they like you a little less every day', loud: ': you get 5% less for each', name: ': 6% fewer people', bulk: ': they like you less every day', best: ': supplies cost 7% more', auto: SOFT.includes(fam(s)) ? ': they like you a little less every day' : '' }[k] || '');
    },
    twoOf(s) { return TWO.test(gearOf(s, 'big')[1]); },
    // ---- what has to be there first. Each one has a reason, and something you can do about it ------------------
    needsOf(s, k) {
      const L = [], prac = (n, why) => L.push({ k: 'prac', ok: s.kh >= n * DAY, t: `${n} good days of work`, why, at: Math.min(n, s.kh / DAY), of: n }), rep = (n, why) => L.push({ k: 'rep', ok: s.rep >= n, t: `People like you: ${n} of 100`, why, at: Math.min(n, Math.max(0, s.rep)), of: n }), part = (q, why) => L.push({ k: 'part', q, ok: this.hasPart(s, q), t: this.partName(s, q), why }), crew = why => L.push({ k: 'crew', ok: s.staff.length > 0, t: 'Somebody who works here', why });
      if (k === 'big' && this.twoOf(s)) crew('You cannot be in two places at once');
      if (k === 'more') prac(3, 'First get good at what you already sell');
      if (k === 'loud') L.push({ k: 'part', q: 'fast', ok: this.hasPart(s, 'fast') || this.hasPart(s, 'big'), t: `${this.partName(s, 'fast')}, or ${low(this.partName(s, 'big'))}`, why: 'You must be able to serve 20% more people' });
      if (k === 'name') rep(65, 'Nobody pays more to somebody they do not trust');
      if (k === 'auto') { if (!SOFT.includes(fam(s))) part('fast', 'You build on the machine that you have'); prac(8, SOFT.includes(fam(s)) ? 'First everything must run well without it' : 'A machine can only take over work that runs well'); }
      if (k === 'drill') { crew('There must be somebody to teach'); prac(6, 'You can only teach what you do well'); }
      if (k === 'bulk') { if (partOf(s, k).m && STORE.includes(this.partPic(s, 'keep'))) part('keep', 'You need a place to keep all of it'); else prac(5, 'You must know how much you need in a month'); }
      if (k === 'best') rep(55, 'People must believe you that it is better');
      return L;
    },
    opensOf(s, k) { return ['loud', 'auto', 'bulk'].filter(q => this.needsOf(s, q).some(n => n.q === k) || q === 'loud' && k === 'big'); },
    // ---- one part, and what stands in the way ------------------------------------------------------
    part(s, k) { // st: on, way, need (something is missing first), full (no space), poor, ready
      this.techStart(s); const [l, i] = rowOf(k), L = LINE[l].k, m = roomOf(s, k), other = i === 3 ? L[3].find(x => x !== k) : '', swap = other && this.hasPart(s, other) ? other : '', cost = this.partCost(s, k), free = this.spaceMax(s) - this.spaceUsed(s) + (swap ? roomOf(s, swap) : 0), needs = this.needsOf(s, k);
      const st = this.hasPart(s, k) ? 'on' : this.onWay(s, k) || s.work && s.work.kind === k ? 'way' : needs.some(x => !x.ok) ? 'need' : free < m ? 'full' : this.S.cash < cost ? 'poor' : 'ready';
      return { k, line: l, row: i, n: this.partName(s, k), pic: this.partPic(s, k), cost, space: m, free, st, needs, swap, gear: isG(k), run: this.partRun(s, k), of: this.runFor(s, k), good: this.goodOf(s, k), bad: this.badOf(s, k), learn: this.learnPlan(s, k), back: this.partBack(s, k) };
    },
    parts(s) { return all.map(k => this.part(s, k)); },
    partBack(s, k) { return this.hasPart(s, k) ? nice(this.partCost(s, k) * partOf(s, k).back * (isG(k) ? this.itemAt(s, k) / 100 : 1)) : 0; },
    fitPart(id, k, open, from) { // pays for it. Equipment comes as it always did
      const s = this.shop(id), x = s && this.part(s, k); if (!x || x.st !== 'ready') return false; if (x.gear) return this.upgrade(id, k, open === undefined ? true : open, from);
      if (x.swap) this.takeOut(id, x.swap); this.book('build', -x.cost); if (x.row) s.fork[k] = 1; else (s.lv = s.lv || {})[k] = 1; this.learnIt(s, k, this.S.day); s.riv = Math.max(0, (s.riv || 0) - (x.row ? .16 : .08)); this.S.steps1 = (this.S.steps1 || 0) + 1; return true;
    },
    takeOut(id, k) { // the space is free again, and some of the money comes back
      const s = this.shop(id); if (!s || !this.hasPart(s, k) || this.heldBy(s, k).length) return 0; const c = this.partBack(s, k); if (isG(k)) { for (const [x] of this.onMenu(s)) if (x.need === k) this.dropItem(id, x.k); delete s.gear[k]; if (s.use) delete s.use[k]; s.gearN = Math.max(0, (s.gearN || 1) - 1); s.seenP = (s.seenP || []).filter(q => q !== k); } else { if (s.lv) delete s.lv[k]; delete s.fork[k]; } if (c) this.book('build', c); return c;
    },
    bestPart(s, free) { // the one to go for next: what pays itself back first
      const W = { ready: 1.4, poor: 1, need: .45 }; return this.parts(s).filter(x => W[x.st] && x.space <= x.free && !x.swap && (free === undefined || x.st === 'ready' && x.cost <= free)).map(x => ({ ...x, gain: this.partGain(s, x.k) })).filter(x => x.gain > 0 || !s.hist.length).sort((a, b) => W[b.st] * (b.gain + 5) / b.cost - W[a.st] * (a.gain + 5) / a.cost)[0] || null;
    },
    lately1(s) { const H = s.hist.filter(h => h.open).slice(-4), n = H.length || 1, av = f => H.reduce((a, h) => a + (f(h) || 0), 0) / n; return { n: H.length, u: av(h => h.units) || D.TYPES[s.type].demand * .8, long: av(h => h.why && h.why.long), out: av(h => h.why && h.why.soldout), left: av(h => h.left), dear: av(h => h.why && h.why.price) }; },
    partGain(s, k) { const g = this.partRaw(s, k), y = g > 0 && (['sign', 'seen', 'nice', 'loud'].includes(k)) && this.partWhy(s, k); return y && !y[0] ? g * ((s.riv || 0) > .15 ? .7 : .4) : g; }, // more people do not help who cannot be served
    heldBy(s, k) { return isG(k) ? all.filter(q => this.hasPart(s, q) && this.needsOf(s, q).some(n => n.q === k) && !(q === 'loud' && (this.hasPart(s, 'big') || this.hasPart(s, 'fast')) && !(k === 'fast' && !this.hasPart(s, 'big')))) : []; }, // what would not work any more without it
    partRaw(s, k) { // about what it brings in a day, once it runs, after its daily cost
      const T = D.TYPES[s.type], win = Math.min(s.riv || 0, isG(k) ? .13 : rowOf(k)[1] ? .16 : .08) * T.demand * Math.max(1, s.price - this.unitCost(s)) * .7, run = this.partRun(s, k) - win; /* people who come back from other shops */ if (isG(k)) { const g = this.upGuess(s, k); return g ? g.gain - run : 0; } const x = partOf(s, k), { u, long } = this.lately1(s), c = this.unitCost(s), keep = Math.max(1, s.price - c);
      return u * (x.more || 0) * keep * (long > u * .12 ? .3 : .9) + Math.min(long, u * (x.svc || 0) * 1.3) * keep * .8 + u * (x.cost || 0) * c + u * ((x.ask || 1) - 1) * s.price * .85 + (x.rep || 0) * u * keep * .08 - run;
    },
    partWhy(s, k) { // do you need it now? From the last days of this shop
      const y = this.lately1(s), p = partOf(s, k), it = n => `${n} ${n === 1 ? 'person' : 'people'}`, l = Math.round(y.long); if (!y.n) return null; if (k === 'fast' || k === 'big' && l > 2 || p.svc) return l > 2 ? [1, `About ${it(l)} a day leave the line now`] : [0, y.out > 4 ? 'People leave because you are sold out, not because of the line' : 'Almost nobody leaves the line now'];
      if (k === 'seen' || k === 'nice' || k === 'big' || p.more > 0) return l > y.u * .1 ? [0, `Your line is already too long: ${it(l)} a day walk away`] : y.out > Math.max(5, y.u * .2) ? [0, `You are already sold out too early. ${it(Math.round(y.out))} a day get nothing`] : [1, 'You could serve more people than now come'];
      if (k === 'keep' || k === 'bulk') return D.TYPES[s.type].stock && k === 'keep' ? y.left > 2 ? [1, `You throw away about ${Math.round(y.left)} a day now`] : [0, 'You throw away almost nothing now'] : [1, `Supplies cost you about ₱${Math.round(y.u * this.unitCost(s)).toLocaleString('en-US')} a day`]; if (k === 'pot') return [1, `Supplies cost you about ₱${Math.round(y.u * this.unitCost(s)).toLocaleString('en-US')} a day`];
      if (k === 'more') return y.u > D.TYPES[s.type].demand * .5 ? [1, `${Math.round(y.u)} people a day could buy a second thing`] : [0, 'Only few people come now, so few buy a second thing']; return null;
    },
    sumOf(s, f, one) { return all.reduce((a, k) => !isG(k) && PART[k][f] === undefined && !(k === 'auto' && f === 'rep') || isG(k) || !this.hasPart(s, k) ? a : (v => v === undefined ? a : one ? a * v : a + v)(partOf(s, k)[f]), one ? 1 : 0); },
    techNight() { // practice for everybody served, and new equipment has to be learned
      const S = this.S; for (const s of S.shops) { this.techStart(s); const h = s.hist[s.hist.length - 1], t = D.TYPES[s.type]; s.khDay = h && h.day === S.day && h.open ? Math.round(clamp((h.units || 0) / (t.demand * (this.vol ? this.vol(s) : 1)) * DAY, 0, 150)) : 0; s.kh += s.khDay;
        for (const k in s.gear) if (!s.seenP.includes(k)) { s.seenP.push(k); if (rowOf(k)) this.learnIt(s, k, S.day); } s.rep = clamp(s.rep + this.sumOf(s, 'rep') + this.wayOf(s).rep, 3, 100); const w = this.wayOf(s); if (h && h.open && S.act && S.act.k === 'shop' && S.act.id === s.id && w.tire) S.health = clamp(S.health - w.tire, 1, 100); if (w.riv && h && h.why && h.why.soldout > 4) s.riv = Math.min(.55, (s.riv || 0) + w.riv); }
    },
    techOrder(s, free) { // somebody who runs it for you: one part at a time
      if (this.learnNow(s, this.S.day + 1) || s.work || (s.way || []).length) return 0; const x = this.bestPart(s, free); if (!x || x.gain < 15 || x.st !== 'ready' || x.cost > free) return 0; return this.fitPart(s.id, x.k, true, x.gear && D.built(s.type, x.k) ? this.bestStart(s, x.k, true) : 0) ? x.cost : 0;
    },
  };
  const put = Sim => {
    for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } Object.assign(Sim, { TECH: LINE, TGEAR: GEARS }); const P = Sim.prototype, wrap = (k, f) => { const was = P[k]; if (!was) throw Error('not there: ' + k); P[k] = function (...a) { return this.S.flow && this.S.idle !== undefined ? f.call(this, (...b) => was.apply(this, b.length ? b : a), ...a) : was.apply(this, a); }; };
    wrap('demand', function (f, s, day) { return f() * (1 + this.sumOf(s, 'more')) * (this.wayOf(s).dem || 1) * (1 - this.learnNow(s, day)); });
    wrap('svc', function (f, s) { return f() * (1 - Math.min(.4, this.sumOf(s, 'svc'))) * (this.wayOf(s).svc || 1); });
    wrap('unitCost', function (f, s) { return f() * (1 - this.sumOf(s, 'cost')) * (this.wayOf(s).cost || 1); });
    wrap('accepts', function (f, s) { return f() * this.sumOf(s, 'ask', 1) * (this.wayOf(s).ask || 1); });
    wrap('topPrice', function (f, s) { return Math.round(f() * Math.max(1, this.sumOf(s, 'ask', 1))); });
    wrap('itemWear', function (f, s) { return f() * this.sumOf(s, 'wear', 1) * (this.wayOf(s).wear || 1); }); wrap('roomWear', function (f, s) { return f() * (this.wayOf(s).wear || 1); });
    wrap('menuNight', function (f, s, r) { const c = f(), n = r.open ? this.runAll(s) : 0; if (n) this.book('bills', -n); return c + n; });
    wrap('upgrade', function (f, id, k) { const s = this.shop(id); if (s && isG(k) && this.part(s, k).st !== 'ready') return false; return f(); });
    wrap('buys', function (f, s) { return f().filter(x => !isG(x.k) || ['ready', 'poor'].includes(this.part(s, x.k).st)); });
    wrap('requests', function (f) { const S = this.S, n = S.events.length, told = S.toldReq, was = (S.req || []).length; f(); S.req = S.req.filter(q => { const s = this.shop(q.shop); return q.kind !== 'new' || s && ['ready', 'poor'].includes(this.part(s, q.k).st); }); if (!S.req.length && !was && S.events.length > n) { S.events = S.events.filter((e, i) => i < n || e.type !== 'asks'); S.toldReq = told; } });
    wrap('become', function (f, s, to) { const kh = s.kh || 0, r = f(); s.kh = Math.round(kh * .25); s.lv = {}; s.fork = {}; s.seenP = Object.keys(s.gear); delete s.learn; return r; });
    wrap('bust', function (f) { f(); const s = this.shop('stand'); if (!s) return; s.seenP = Object.keys(s.gear); delete s.learn; });
  };
  if (node) module.exports = put; else put(root.Sim);
})(this);
