// The shop runs by itself, and slowly gets worse when nobody looks after it. Where it stands matters for some businesses and not for others.
// Some businesses cannot be saved. And the bigger you are, the more you only call somebody. All of it works only while S.flow is on. Also runs in Node.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA;
  const an = n => /s$/.test(n) ? n : (/^[aeiou]/.test(n) ? 'an ' : 'a ') + n, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = n => Math.round(Math.abs(n)).toLocaleString('en-US'), peso = n => (n < 0 ? '−₱' : '₱') + num(n), low = t => t[0].toLowerCase() + t.slice(1), nice = n => n < 1000 ? Math.round(n / 50) * 50 : n < 20000 ? Math.round(n / 100) * 100 : Math.round(n / 1000) * 1000;
  // ---- how much it makes, without asking you every day -------------------------------
  const STYLE = { // four ways to run a shop. Each is good at something and bad at something else. rep: what people think of it, a day
    lean: { n: 'Careful', f: .86, rep: 0, riv: .003, g: 'Almost nothing is thrown away', b: 'It sells out, and people try other shops' },
    fresh: { n: 'Fresh', f: 1, rep: .3, svc: 1.1, cost: 1.05, g: 'People talk well of you', b: 'Supplies cost 5% more, and the line is slower' },
    full: { n: 'Plenty', f: 1.26, rep: 0, g: 'Nobody goes home with nothing', b: 'A lot is thrown away on quiet days' },
    push: { n: 'All out', f: 1.1, dem: 1.16, rep: -.3, wear: 1.9, tire: 3, g: '16% more people buy', b: 'You tire, things break, and people like you less' },
  }, SERVE = { // the same for a shop that makes nothing in advance
    lean: { n: 'Easy days', rep: 0, dem: .88, wear: .5, tire: -2, g: 'You rest, and things last longer', b: '12% fewer people come' },
    fresh: { n: 'Take time', rep: .35, svc: 1.12, g: 'People talk well of you', b: 'The line is slower' },
    full: { n: 'Quick', rep: -.1, svc: .84, ask: .96, g: 'The line is faster', b: 'People want to pay 4% less' },
    push: { n: 'All out', rep: -.3, dem: 1.16, wear: 1.9, tire: 3, g: '16% more people come', b: 'You tire, things break, and people like you less' },
  };
  // ---- three small things you can always make better -----------------------------------
  const STEP = { sign: { more: .045, n: 'Nicer sign', x: 'More people see you' }, hand: { more: .05, n: 'Faster hands', x: 'The line gets shorter' }, pot: { more: .02, n: '', x: 'Supplies go further' } };
  const POT = { food: 'Bigger pots', goods: 'Better shelves', hands: 'Better tools', wheels: 'Better engines', rooms: 'Better rooms', clients: 'Better computers', members: 'Better machines', making: 'Better machines', energy: 'Better machines' };
  // ---- where it stands. how: how much the place changes the number of customers. Each part of town from -1 to 1
  const PLACE = {
    food: { how: .22, old: 0, pier: -.55, up: .5, coast: .5, city: 1, w: 'people walk by' }, goods: { how: .22, old: 0, pier: -.55, up: .5, coast: .5, city: 1, w: 'people walk by' }, rooms: { how: .32, old: -.6, pier: -.9, up: .1, coast: .9, city: .8, w: 'guests want to sleep' },
    hands: { how: .15, old: .3, pier: -.7, up: 1, coast: -.4, city: .7, w: 'people live and work' }, members: { how: .15, old: .3, pier: -.7, up: 1, coast: -.4, city: .7, w: 'people live and work' }, wheels: { how: .15, old: .1, pier: 1, up: -.3, coast: .5, city: -.5, w: 'the boats come in' },
    clients: { how: .07, old: -.3, pier: -.6, up: .6, coast: -.4, city: 1, w: 'good people look for work' }, making: { how: 0, old: 0, pier: 0, up: 0, coast: 0, city: 0, w: '' }, energy: { how: 0, old: 0, pier: 0, up: 0, coast: 0, city: 0, w: '' },
  };
  // ---- businesses that nobody can save ------------------------------------------------------
  const DOOM = { // clue: what you can see before you buy. find: what a check tells. sign: what you hear after it opened, one after the other
    place: { clue: ['The shop next door stands empty.', 'The last two shops here closed within a year.'], find: 'We counted people for a whole day. Far too few walk past here, and nothing you do can change that.', sign: ['Hardly anybody walks past. Your people say it was a quiet day, again.', 'You counted for an hour. Eleven people passed, and two of them were lost.', 'It is not the food, the price or the people. It is the street.'], n: 'Nobody walks past here' },
    rent: { clue: ['The contract is 14 pages long, and they want you to sign today.'], find: 'It is on page 9: after four weeks the rent goes up to more than this place can ever earn. You cannot get out of it.', sign: ['The owner of the building asks if you read page 9.', 'The new rent came. It is more than this place can ever earn.', 'You asked for less rent. They laughed.'], n: 'The rent is more than it can ever earn' },
    debt: { clue: ['The seller is in a hurry, and does not say why.', 'The price is far below what others ask.'], find: 'The last owner owes money to half the town. Whoever runs this place has to pay it back, week after week.', sign: ['Two men came and asked for the last owner. They took some money from the till.', 'Another supplier says this shop still owes them from before.', 'A lawyer explains it: the old debts belong to the place, and they are bigger than the place.'], n: 'It pays the debts of the last owner' },
    torn: { clue: ['There is a paper from city hall on the door. Somebody tore half of it off.'], find: 'City hall wants this building gone. A few weeks after you open, it comes down.', sign: ['Somebody from city hall took photos of the building.', 'A letter came from city hall. They want the whole street wider.', 'The date is fixed. The building comes down soon, and nobody pays you for it.'], n: 'The building comes down' },
    mall: { sign: ['A big mall is going up next door. It opens in four weeks.', 'The mall is open. Your customers have air conditioning there.', 'People say they will come back. They do not.'], n: 'The mall next door took its customers' },
    road: { sign: ['City hall closes this road for a year. It starts in four weeks.', 'The road is closed. Hardly anybody finds a way to you.', 'They found old pipes. It takes longer than a year.'], n: 'The road is closed, and nobody gets here' },
    fad: { sign: ['Fewer people talk about it. The fashion is ending.', 'Three other shops like this one closed this month.', 'Nobody wants this any more. That happens to fashions.'], n: 'The fashion is over' },
  };
  const EARLY = ['place', 'rent', 'debt', 'torn'], FASHION = ['milktea', 'coffee', 'gifts', 'salon', 'studio', 'app', 'cakecafe', 'phonefix', 'gadget', 'boutique', 'dining', 'gym', 'boxing'];
  const FINE = ['Nothing is wrong. The seller moves to a daughter in Cebu.', 'We looked at everything. It is a normal place.', 'Somebody started that story who wanted it for themselves. All is well.'];
  // ---- what you can tell somebody who runs something for you ---------------------------------------
  const ORDER = { grow: { n: 'Grow', x: 'Buys upgrades when there is money' }, save: { n: 'Save money', x: 'Spends less, buys nothing new' }, fix: { n: 'Fix things up', x: 'Repairs everything, keeps regulars' }, cheap: { n: 'Keep prices low', x: 'Earns less on each, wins people over' } };
  const styleOf = t => D.TYPES[t].style, hash = (a, b) => a + ':' + b;
  const add = {
    idleStart() { // once, when a game meets these rules for the first time
      const S = this.S; if (!S.flow) return; if (S.idle === undefined) { S.idle = S.day || 0; if (S.day > 1) S.events.push({ type: 'note', t: 'Your shop now runs by itself', x: 'Nobody asks you for a number any more. Look at My shop now and then: things wear out, costs go up, and other shops want your customers.', go: ['Open My shop', 'mine:'] }); } for (const s of S.shops) { if (D.TYPES[s.type].stock && !s.own) s.auto = true; if (!s.cost0) this.costMark(s); }
    },
    calmDays() { return this.S.flow && this.S.idle !== undefined ? Math.max(0, this.S.day - this.S.idle) : 0; },
    styleNow(s) { return STYLE[s.stk] ? s.stk : 'fresh'; },
    wayOf(s) { return this.S.flow && !(s.own && D.TYPES[s.type].stock) ? (D.TYPES[s.type].stock ? STYLE : SERVE)[this.styleNow(s)] : { rep: 0 }; },
    setStyle(id, k) { const s = this.shop(id); if (!s || !STYLE[k]) return false; s.stk = k; if (D.TYPES[s.type].stock) { delete s.own; s.auto = true; } return true; },
    styleGuess(s, k) { // what one way to run it means tomorrow: { make, left: nobody buys it, kept: the freezer saves it, short: people who get nothing }
      const d = this.S.day + 1, p = this.planFor(d), me = p.k === 'shop' && p.id === s.id, was = [s.stk, s.auto]; s.stk = k; s.auto = true;
      try {
        const H = s.hist.filter(h => h.open && h.sold && h.units).slice(-7), per = H.length ? H.reduce((a, h) => a + h.units, 0) / H.reduce((a, h) => a + h.sold, 0) : 1.06 + .13 * this.works1(s, 'more'), fz = this.works1(s, 'keep'), mm = this.menuMain(s) || 1, make = this.guess(s) * (1 + .05 * fz) / mm, need = this.expect(s, d, me).n * per / mm, next = this.planFor(d + 1);
        if (!(make > 0) || !(need > 0)) return null; const c = this.unitCost(s), can = this.supCash(s), part = this.firstPart(s), x = this.expect(s, d, me).want, buy = Math.max(Math.round(x * .75), Math.floor(Math.max(0, can) / c / part)), poor = can < make * part * c && buy < make - 1;
        const R = this.oneDay(s, poor ? buy : make, need), open = this.staffOn(s, d + 1).length || next.k === 'shop' && next.id === s.id, kept = open ? R.left * .66 * fz : 0; return { make: Math.round(R.made), ...(poor ? { poor: 1 } : {}), left: Math.round(R.left - kept), kept: Math.round(kept), short: Math.round(R.short / per) }; // poor: the cash decides, not you
      } finally { s.stk = was[0]; s.auto = was[1]; if (was[1] === undefined) delete s.auto; if (was[0] === undefined) delete s.stk; }
    },
    extraCost(s, kind, k) { // what one choice means on an average open day of the next week, in pesos: { all: more expenses (waste, dear, wear), lost: sales you miss, more: sales it adds, net: what stays }. kind: 'stk' how you run it, 'ang' what it is known for
      const t = D.TYPES[s.type], W = t.stock ? STYLE : SERVE, was = [s.stk, s.auto, s.ang], plain = W.fresh, x = kind === 'ang' ? D.ANGLES[k] || {} : W[k] || {}, set = y => { if (kind === 'ang') s.ang = y; else { s.stk = y; if (t.stock) s.auto = true; } };
      const back = () => { W.fresh = plain; s.stk = was[0]; s.auto = was[1]; s.ang = was[2]; if (was[0] === undefined) delete s.stk; if (was[1] === undefined) delete s.auto; if (was[2] === undefined) delete s.ang; };
      try {
        const H = s.hist.filter(h => h.open && h.sold && h.units).slice(-7), fz = this.works1(s, 'keep'), mm = this.menuMain(s) || 1, per = (H.length ? H.reduce((a, h) => a + h.units, 0) / H.reduce((a, h) => a + h.sold, 0) : 1.06 + .13 * this.works1(s, 'more')) / mm, D7 = [1, 2, 3, 4, 5, 6, 7].map(i => { const d = this.S.day + i, p = this.planFor(d), crew = this.staffOn(s, d).length; return { d, crew, me: p.k === 'shop' && p.id === s.id || !crew && p.k !== 'rest' }; }).filter(q => this.weather(q.d) !== 'storm'), needs = () => D7.map(q => this.expect(s, q.d, q.me).n * per);
        set('fresh'); if (kind !== 'ang') W.fresh = { f: 1 }; else delete s.ang; const N0 = needs(); W.fresh = plain; set(k); const N = needs(), c = this.unitCost(s), A = { made: 0, left: 0, short: 0, cheap: 0, need: 0, base: 0 }; let n = 0;
        D7.forEach((q, i) => { if (!(N[i] > 0)) return; n++; A.need += N[i]; A.base += N0[i]; if (!t.stock) { A.made += N[i]; return; }
          const make = kind === 'ang' ? 0 : this.served(s, this.demand(s, q.d, q.me) / this.deaf(s, q.d), q.crew + (q.me ? 1 : 0)) * (1.13 + .13 * this.works1(s, 'more')) * (1 + .05 * fz) * this.leanOf(s), R = make ? this.oneDay(s, make, N[i]) : { made: N[i], left: 0, short: 0, cheap: 0 }; for (const z in R) A[z] += R[z]; });
        if (!n) return null; for (const z in A) A[z] /= n; let fix = 0; for (const g in s.gear) fix += this.itemWear(s, g) / 100 * D.gearCost(s.type, g) * (D.START[s.type] ? .45 : .3); if (kind !== 'ang') fix += this.worth0(s) * .009 * this.roomWear(s);
        const keep = Math.max(0, s.price - c), gone = A.left * (1 - .66 * fz) * c + A.cheap * Math.max(0, c - s.price * .5), sell = A.need - A.short, d0 = (sell - A.base) * keep, r = { waste: Math.round(gone), dear: Math.round(sell * c * (1 - 1 / (x.cost || 1))), wear: Math.round(fix * (1 - 1 / (x.wear || 1))), lost: Math.round(Math.max(0, -d0)), more: Math.round(Math.max(0, d0)) };
        r.all = r.waste + r.dear + r.wear; r.net = sell * s.price + A.cheap * s.price * .5 - (A.made - A.left * .66 * fz) * c - fix; return r;
      } finally { back(); }
    },
    setOwn(id, on) { const s = this.shop(id); if (!s) return false; if (on) { s.batch = Math.max(5, Math.round(this.guess(s) / 5) * 5); s.own = 1; s.auto = false; } else { delete s.own; s.auto = true; } return true; },
    // ---- costs creep up -----------------------------------------------------------------------
    creep() { return Math.min(1.3, Math.max(0, this.calmDays() - 4) * .0124); }, // how much dearer everything is than when you began, as a part of what you keep on each sale
    dearer(type) { const t = D.TYPES[type]; return this.creep() * (t.price - t.cost); }, // in pesos for each thing sold
    costMark(s) { s.cost0 = this.unitCost(s); s.price0 = s.price; }, // what it cost when you last chose a price
    fairUp(s) { const p = s.price + Math.max(0, this.unitCost(s) - (s.cost0 || this.unitCost(s))), st = D.TYPES[s.type].price > 200 ? 10 : 1; return Math.min(this.topPrice(s), Math.round(p / st) * st); }, // the price that leaves you as much as before
    priceStep(s) { return D.TYPES[s.type].price > 200 ? 10 : 1; },
    raisePrice(id) { const s = this.shop(id), p = s && this.fairUp(s); if (!s || p <= s.price) return false; s.price = p; this.costMark(s); return p; },
    // ---- small steps ------------------------------------------------------------------------------
    lvOf(s, k) { return (s.lv || {})[k] || 0; },
    stepName(s, k) { return this.partName(s, k); },
    nextUp(s) { return this.bestPart(s); }, // the one to go for
    // ---- the shop across the street -----------------------------------------------------------
    rivals(s) { return this.S.flow ? s.riv || 0 : 0; },
    known1(s) { return Math.min(1, this.partsDone(s) / 14); }, // 0 to 1: how much better than an empty shop it is
    // ---- where it stands -------------------------------------------------------------------------
    walkBy(id) { return id === 'stand' ? 0 : [-1, -.4, 0, .4, 1][Math.floor(this.fate('walk' + id) * 5)]; }, // the same street always has the same number of people
    fitOf(type, id) { // { m: customers against a normal place, g: -2 to 2, t: in words, x: why }
      const st = styleOf(type), P = PLACE[st] || PLACE.food, dist = this.dist(id), home = D.DEALS[id] && id === type, a = home ? 0 : P[dist], w = this.walkBy(id), m = P.how ? 1 + P.how * clamp(a + w * .55, -1.3, 1.3) : 1, what = this.fitWord(type), b = home ? Math.max(0, P[dist]) : a, v = P.how < .1 ? 0 : (b + w * .55) * (P.how > .2 ? 2 : 1.5);
      const g = v > 1.2 ? 2 : v > .35 ? 1 : v > -.4 ? 0 : v > -1.1 ? -1 : -2, zone = this.constructor.ZONE[dist][1], dear = zone > 1.1, cheap = zone < 1;
      if (P.how < .1) return { m, g: 0, flat: 1, t: P.how ? `Almost no difference for ${what}` : `No difference for ${what}`, x: st === 'clients' ? dist === 'city' ? 'But good people are easier to find here.' : 'Customers do not walk in. They call.' : dear ? 'But the rent is high.' : cheap ? 'And the rent is low.' : 'Nobody has to walk past it.' };
      return { m, g, t: ({ 2: 'Great', 1: 'Good', 0: 'Fine', '-1': 'Weak', '-2': 'The wrong place' })[g] + ` for ${what}`, x: g > 0 ? w > 0 && b <= 0 ? 'A busy street.' : `This is where ${P.w}.` : g < 0 ? w < 0 && b >= 0 ? 'A quiet street.' : `This is not where ${P.w}.` : 'An ordinary street.' };
    },
    fitWord(type) { const st = styleOf(type), n = low(D.TYPES[type].name); return { food: 'food', goods: 'a shop', rooms: 'guests', hands: an(n), members: an(n), wheels: 'trucks and boats', clients: 'an office', making: 'a factory', energy: 'a power plant' }[st] || 'this'; },
    fitHere(s) { return !this.S.flow || this.S.idle === undefined || s.id === 'stand' || (s.opened || 0) < this.S.idle ? null : this.fitOf(s.type, s.id); },
    // ---- what is wrong with a place, before you have it -------------------------------------------
    lotSecret(id) { // decided by the place, not by when you look. { k: what is wrong or '', odd: a clue you can see }
      const S = this.S; if (!S.flow || S.idle === undefined || id === 'stand' || !D.LOTS[id]) return { k: '', odd: '' }; S.lots = S.lots || {}; let x = S.lots[id]; const free = !this.shop(id) && !(S.sites || {})[id] && !(S.deals[id] && S.deals[id].state === 'signed');
      if (x && free && x.till < S.day && !this.looking(id)) x = null; // somebody else sells it now
      if (!x) { const n = ((S.lots[id] || {}).n || 0) + 1, f = this.fate('lot' + hash(id, n)), type = D.DEALS[id] ? id : '', safe = id === 'canteen' || S.deals[id] && S.deals[id].state === 'signed'; let k = '';
        if (!safe && f < 1 / 6) { const L = EARLY.filter(q => q !== 'place' || !type || (PLACE[styleOf(type)] || {}).how > .1); k = L[Math.floor(f * 6 * L.length)]; } const from = k || (!safe && f < .34 ? (type && PLACE[styleOf(type)].how < .1 ? EARLY.slice(1) : EARLY)[Math.floor(this.fate('odd' + hash(id, n)) * 3.99 % (type && PLACE[styleOf(type)].how < .1 ? 3 : 4))] : ''), C = from ? DOOM[from].clue : []; x = S.lots[id] = { n, k, odd: C.length ? C[Math.floor(this.fate('clue' + hash(id, n)) * C.length)] : '', till: S.day + 70 }; }
      return x;
    },
    probeCost(id) { return Math.max(600, nice((D.DEALS[id] ? D.DEALS[id].cost : 20000) * .006)); },
    lookInto(id) { const S = this.S, x = this.lotSecret(id), c = this.probeCost(id); if (!x.odd && x.odd !== '' || x.seen || S.cash < c || (S.looks || []).some(l => l.lot === id)) return false; this.book('other', -c); (S.looks = S.looks || []).push({ lot: id, day: S.day + 1 }); return true; },
    looking(id) { return (this.S.looks || []).some(l => l.lot === id || l.shop === id); },
    // ---- what is wrong with a business you run -----------------------------------------------------
    doomOf(s) { return this.S.flow && s && s.doom && DOOM[s.doom.k] ? s.doom : null; },
    doomName(s) { const d = this.doomOf(s); return d ? DOOM[d.k].n : ''; },
    doomLess(s, day) { // part of its customers that are left
      const d = this.doomOf(s); if (!d) return 1; const n = (day || this.S.day) - d.from; if (d.k === 'place') return .62 - .56 * clamp((n - 6) / 22, 0, 1); /* the first days people come to look */ return !['mall', 'road', 'fad'].includes(d.k) || n <= 0 ? 1 : 1 - .94 * Math.min(1, n / 18);
    },
    doomHint(s, n) { const d = s.doom; d.signs = Math.max(d.signs || 0, n); d.last = this.S.day; const x = DOOM[d.k]; if (n > 2) d.known = this.S.day; this.S.events.push({ type: 'note', t: n > 2 ? `The ${this.called(s)} cannot be saved` : `Something is wrong at the ${this.called(s)}`, x: x.sign[n - 1] + (n > 2 ? ' Sell it or close it soon. Every week makes it worth less.' : ''), go: ['See what you can do', 'doom:' + s.id] }); },
    doomNight() {
      const S = this.S; for (const s of S.shops.slice()) {
        const d = this.doomOf(s), age = S.day - (s.opened || 0), h = s.hist[s.hist.length - 1];
        if (!d) { // a good shop goes bad now and then, and never without a warning
          if (s.id === 'stand' || age < 60 || this.dow(S.day) !== 2 || this.S.shops.some(q => q.doom) || this.rnd() > .0056 * Math.min(3, Math.max(1, S.shops.length - 1))) continue; /* many shops: one of them goes bad more often */ const st = styleOf(s.type), how = (PLACE[st] || {}).how || 0, L = [...(how > .1 ? ['mall'] : []), ...(how > .1 ? ['road'] : []), ...(FASHION.includes(s.type) ? ['fad', 'fad'] : [])]; if (!L.length) continue; s.doom = { k: this.pick(L), from: S.day + 28, signs: 0 }; this.doomHint(s, 1); continue;
        }
        if (d.k === 'debt' && h && h.day === S.day && h.open && age > 6) { const x = Math.round(Math.max(h.rev * .2, h.profit * 1.25)); /* they take what is left, and a little more */ if (x > 0) { this.book('other', -x); h.profit -= x; s.weekProfit -= x; h.debt = x; } }
        if (d.k === 'rent' && S.day >= d.from + 28 && (S.day - d.from) % 7 === 0) { const H = s.hist.slice(-7), p = H.reduce((a, x) => a + x.profit, 0) / (H.length || 1); if (p > -D.TYPES[s.type].rent) d.up = Math.round((d.up + Math.max(0, p) * 1.3 + D.TYPES[s.type].rent) / 10) * 10; }
        if (d.k === 'torn' && S.day >= d.from + d.end) { const n = this.called(s), back = Math.round(this.big(s) * .05); this.sell_shop(s.id, back); S.events.push({ type: 'note', t: `The ${n} is gone`, x: `City hall tore the building down. You sold the tables and the machines for ${peso(back)}.` }); continue; }
        const late = ['mall', 'road', 'fad'].includes(d.k), on = late ? [0, d.from + 7, d.from + 21] : d.k === 'rent' ? [d.from + 18, d.from + 29, d.from + 36] : d.k === 'torn' ? [d.from + d.end - 27, d.from + d.end - 18, d.from + d.end - 11] : [d.from + 10, d.from + 20, d.from + 31], n = (d.signs || 0) + 1; if (n < 4 && S.day >= on[n - 1]) this.doomHint(s, n);
      }
    },
    doomPaid(id) { const S = this.S, s = this.shop(id), c = s && this.doomCost(s); if (!s || S.cash < c || this.looking(id)) return false; this.book('other', -c); (S.looks = S.looks || []).push({ shop: id, day: S.day + 1 }); return true; },
    doomCost(s) { return Math.max(800, nice(this.worth0(s) * .25)); },
    looksNight() { // somebody you paid comes back
      const S = this.S, L = (S.looks || []).filter(l => S.day >= l.day - 0 && S.day + 1 > l.day); if (!L.length) return; S.looks = S.looks.filter(l => !L.includes(l));
      for (const l of L) if (l.lot) { const x = this.lotSecret(l.lot); x.seen = S.day; x.till = Math.max(x.till, S.day + 30); S.events.push({ type: 'note', t: x.k ? 'Do not take it' : 'The place is fine', x: x.k ? DOOM[x.k].find : this.lotFine(l.lot), go: ['See the place', 'lot:' + l.lot] }); }
      else { const s = this.shop(l.shop); if (!s) continue; s.told1 = S.day; const d = this.doomOf(s); if (d) { d.known = S.day; d.signs = Math.max(d.signs || 0, 2); } S.events.push({ type: 'note', t: d ? `The ${this.called(s)} cannot be saved` : `The ${this.called(s)} can be saved`, x: d ? `${DOOM[d.k].n}. No money and no manager can fix that. Sell it, or close it, while it is still worth something.` : 'We looked at everything. The place is good. What is wrong with it can be fixed.', go: ['See what you can do', 'doom:' + s.id] }); }
    },
    lotFine(id) { return FINE[Math.floor(this.fate('fine' + hash(id, (this.S.lots[id] || {}).n)) * FINE.length)]; },
    lotFind(id) { const x = this.lotSecret(id); return x.k ? DOOM[x.k].find : this.lotFine(id); },
    startsBad(s) { // the day it opens, the place shows what it is
      const S = this.S; if (!S.flow || S.idle === undefined || !s || s.id === 'stand') return; const x = this.lotSecret(s.id); s.seen1 = !!x.seen; if (!x.k) return; s.doom = { k: x.k, from: S.day, signs: 0 }; if (x.k === 'torn') s.doom.end = 36 + Math.floor(this.fate('end' + hash(s.id, x.n)) * 20); if (x.seen) s.doom.known = S.day; if (x.k === 'rent') s.doom.up = Math.max(D.TYPES[s.type].rent * 3, Math.round(Math.max(0, this.dealDay(D.DEALS[s.type] ? s.type : s.id in D.DEALS ? s.id : 'canteen')) * 1.35 / 10) * 10);
    },
    // ---- you only call them -------------------------------------------------------------------------
    callLevel() { const n = this.S.shops.length; return n < 2 ? 0 : n < 5 ? 1 : n > 8 && this.S.office.ops ? 3 : 2; }, // nobody, store managers, area managers, the office
    callOf(key) { // 'h:bakery', 'a:old' or 'o': who picks up, and which shops they speak for
      const S = this.S, [k, at] = String(key).split(':'), L = k === 'h' ? [this.shop(at) || this.shop(+at)].filter(Boolean) : k === 'a' ? S.shops.filter(s => this.dist(s.id) === at) : S.shops.slice(), p = k === 'h' ? L[0] && (this.headOf(L[0].id) || null) : k === 'a' ? S.staff[S.managers[at]] : S.office.ops; return p && L.length && !p.quit ? { key, k, at, p, L } : null;
    },
    callList() { // who you call at your size: [{ key, at, p or null, L }]
      const S = this.S, lv = this.callLevel(), out = [], put = (key, L) => { const c = this.callOf(key); out.push(c || { key, k: key[0], at: key.slice(2), p: null, L }); }; if (!lv) return out;
      if (lv === 1) { for (const s of S.shops) put('h:' + s.id, [s]); return out; } if (lv === 3) put('o', S.shops); for (const d of Object.keys(D.DISTRICTS)) { const L = S.shops.filter(s => this.dist(s.id) === d); if (!L.length) continue; const c = this.callOf('a:' + d); if (c) { out.push(c); continue; } out.push({ key: 'a:' + d, k: 'a', at: d, p: null, L }); if (L.length < 9) for (const s of L) { const h = this.callOf('h:' + s.id); if (h) out.push(h); } } return out;
    },
    runsIt(s) { // whose order counts for this shop
      const o = this.callOf('o'), a = this.callOf('a:' + this.dist(s.id)), h = this.callOf('h:' + s.id), L = [h, a, o].filter(c => c && c.p.ord); return L.sort((x, y) => y.p.ord.day - x.p.ord.day || 'hao'.indexOf(y.k) - 'hao'.indexOf(x.k))[0] || null; // the last word counts
    },
    callSpan(c) { return Math.round(({ h: 12, a: 20, o: 28 })[c.k] + 20 * (c.p.skill || .5)); }, // days until they wonder if you still care. Good people need fewer calls
    lastCall(p) { return this.S.day - Math.max(p.rang || 0, p.since || 0, p.hired || 0, this.S.idle || 0); },
    guards1(s) { const c = this.runsIt(s); return c ? { grow: .72, fix: .8, cheap: .8, save: .35 }[c.p.ord.k] * (.6 + .4 * (c.p.skill || .5)) * this.cares(c) : 0; }, // how much of it a manager with an order keeps away
    cares(c) { return clamp(1 - (this.lastCall(c.p) - this.callSpan(c)) / 30, .15, 1); },
    rings(key) { // you call. Being asked is half of it
      const S = this.S, c = this.callOf(key); if (!c) return null; c.p.rang = S.day; if (c.p.skim) c.p.skim = Math.max(.1, c.p.skim * .8); for (const s of c.L) s.eye = Math.max(s.eye || 0, S.day - (c.k === 'h' ? 0 : 2)); return c;
    },
    tells(key, k) { // one order, until you say something else
      const S = this.S, c = this.callOf(key); if (!c || !ORDER[k]) return false; const was = L => L && L.p.ord && L.p.ord.k === 'cheap'; for (const s of c.L) { const a = was(this.runsIt(s)); if (a !== (k === 'cheap') && !s.own1) this.ordPrice(s, k === 'cheap' ? .93 : 1 / .93); } c.p.ord = { k, day: S.day }; c.p.rang = S.day; return true;
    },
    ordersNight() {
      const S = this.S, due = this.payroll(), out = S.shops.reduce((a, s) => a + this.rentOf(s), 0) * 7; let free = S.cash - due - out - 2000 * S.shops.length, bought = 0;
      for (const s of S.shops) { const c = this.runsIt(s); if (!c || s.sale) continue; const k = c.p.ord.k, q = (.5 + .5 * (c.p.skill || .5)) * this.cares(c), st = this.priceStep(s);
        if (!s.keep && this.fairUp(s) >= s.price + st * 2 && this.rnd() < q * .6) { if (!this.priceOk(s)) this.learn(s, 'ask'); /* they ask first, and change it another night */ else { s.price = this.fairUp(s); this.costMark(s); s.prCh = S.day; } }
        if (k === 'grow' && bought < 3 && this.rnd() < q * .5) { const c = this.techOrder(s, free * .25); if (c) { free -= c; bought++; s.did1 = { day: S.day, t: 'A new part for the shop' }; } }
        if (k === 'fix' || k === 'grow') { const f = this.fixCost(s), at = k === 'fix' ? 82 : 58; if (this.cond(s) < at && f < free * .4 && this.rnd() < q * .7 && this.service(s.id)) { free -= f; s.did1 = { day: S.day, t: 'Repaired the walls and the floor' }; } for (const g in s.gear) if (this.itemAt(s, g) < (k === 'fix' ? 50 : 25)) { const a = this.againCost(s, g); if (a < free * .3 && this.rnd() < q * .6 && this.again(s.id, g)) { free -= a; s.did1 = { day: S.day, t: `Renewed the ${low(this.itemName(s, g))}` }; break; } } }
        if (k === 'fix') { s.riv = Math.max(0, (s.riv || 0) - .006 * q); s.rep = clamp(s.rep + .06 * q, 3, 100); } if (k === 'cheap') { s.riv = Math.max(0, (s.riv || 0) - .005 * q); s.rep = clamp(s.rep + .12 * q, 3, 100); }
      }
      for (const b of this.bosses()) if ((b.role === 'head' || b.role === 'area' || b.role === 'ops') && !b.p.skim && !b.p.honest && S.shops.length > 1) { const c = this.callOf(b.role === 'head' ? 'h:' + b.at : b.role === 'area' ? 'a:' + b.at : 'o'); if (c && this.lastCall(b.p) > this.callSpan(c) + 12 && this.rnd() < .012) b.p.skim = .3; } // nobody ever asks, so nobody would notice
    },
    ringNews(key) { // what they tell you: how it goes, what they need, and what they think of the worst shop
      const S = this.S, c = this.callOf(key); if (!c) return null; const R = c.L.map(s => { const h = this.health7(s), y = this.holdsBack(s); return { s, week: h.week, st: h.st, y }; }).sort((a, b) => a.week - b.week), sum = R.reduce((a, r) => a + r.week, 0), worst = R.find(r => r.y && r.y.amt > 0) || null, doomed = c.L.find(s => this.doomOf(s) && s.doom.signs > 0), one = c.L.length === 1;
      let bad = null; if (doomed) { const d = doomed.doom; if (c.k === 'h') bad = { t: 'Just one more month, Boss. It will turn around. I can feel it.', soft: 1 }; else { d.known = d.known || S.day; bad = { t: `Honestly, Boss: let the ${this.called(doomed)} go. ${DOOM[d.k].n}. No manager can fix that.` }; } bad.id = doomed.id; }
      const gone = this.lastCall(c.p), sulk = gone > this.callSpan(c); return { c, R, sum, worst, bad, one, sulk, need: worst ? worst.y.ask || worst.y.t : one ? 'We need nothing. Just tell me what you want.' : 'We need nothing. Everybody knows what to do.' };
    },
    // ---- the one thing that holds a shop back -------------------------------------------------------
    holdsBack(s) { // { t, ask: the same said by somebody who works there, go: [button, what it does], amt: about what it costs a day }
      const S = this.S, t = D.TYPES[s.type], H = s.hist, h = H[H.length - 1], L = [], one = 'Nobody', D7 = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], put = (k, amt, x, go, ask) => { if (amt > 0) L.push({ k, amt, t: x, go, ask }); }, unit = this.unitCost(s), keep = Math.max(1, s.price - unit), d = this.doomOf(s);
      if (d && d.known) return { k: 'doom', amt: 1e9, t: `${DOOM[d.k].n}. This shop cannot be saved.`, go: ['Sell it or change it', 'doom:' + s.id], ask: `${DOOM[d.k].n}.` };
      if (!h) return null; const on = h.open ? D7[this.dow(h.day)] : '', y = h.why || {}, n = Math.max(1, h.units || 0), item = D.many ? D.many(t.item) : t.item + 's';
      if (!h.open && !['works', 'free'].includes(h.off) && !this.idle(s, h.day)) put('shut', t.demand * keep * .7, 'It was closed on ' + D7[this.dow(h.day)] + '. Nobody was there to run it.', s.staff.length ? ['See who works here', 'people:staff'] : ['Find a helper', 'people:pool'], 'There are days when nobody is here. We need one more person.');
      const broke = Object.keys(s.gear).filter(k => this.itemAt(s, k) < 30).sort((a, b) => this.itemAt(s, a) - this.itemAt(s, b))[0]; if (broke) put('worn', n * keep * .12 + 60, `The ${low(this.itemName(s, broke))} is ${this.itemAt(s, broke) <= 0 ? 'broken' : 'worn out'}.`, [`Renew it, ₱${num(this.againCost(s, broke))}`, `again:${s.id}:${broke}`], `The ${low(this.itemName(s, broke))} is ${this.itemAt(s, broke) <= 0 ? 'broken' : 'worn out'}. We need a new one.`);
      if (this.cond(s) < 68) put('dirty', n * keep * (1 - this.drag(s).less + (this.drag(s).slow - 1) * .5) + 30, this.cond(s) < 45 ? 'The place is falling apart, and people see it.' : 'Things squeak and leak. Customers notice.', [`Repair it, ₱${num(this.fixCost(s))}`, 'repair:' + s.id], 'Things leak and squeak here. We need repairs.');
      const up = this.fairUp(s) - s.price; if (!s.keep && (up >= this.priceStep(s) * 2 || up / s.price > .05)) put('price', n * up * .9, this.keptSay(s), this.priceOk(s) ? ['Choose a new price', 'row:price:' + s.id] : this.priceWait(s).length ? null : ['Ask what people would pay', 'row:price:' + s.id], `Supplies got dearer. ${this.keptSay(s, 1)}`);
      const r = this.rivals(s); if (r > .06) put('rival', t.demand * r * keep, `Other shops take ${r > .3 ? 'one in three' : r > .22 ? 'one in four' : r > .15 ? 'one in six' : 'some'} of your customers. Any upgrade wins some back.`, ['See the upgrades', 'up:' + s.id], 'Other shops look newer than ours. We need something new.');
      if (h.open) { if (t.stock && h.poor && (y.soldout || 0) > Math.max(4, h.want * .07)) put('out', y.soldout * keep, `There was too little cash to buy all the supplies on ${on}, so ${y.soldout} people got nothing.`, this.eveMay(s) && !s.eve ? ['Pay the supplier in the evening', `habit:${s.id}:eve:1`] : !this.cooksTwice(s) ? ['Cook twice a day', `habit:${s.id}:twice:1`] : ['See your money', 'money:'], 'We could not buy enough. There was no money for it.'); else if (t.stock && (y.soldout || 0) > Math.max(4, h.want * .07)) put('out', y.soldout * keep, `${y.soldout} people left with nothing on ${on}.`, this.styleNow(s) !== 'full' && !s.own ? ['Make plenty', `style:${s.id}:full`] : s.own ? ['Let the shop decide', `style:${s.id}:fresh`] : null, `On ${on} ${y.soldout} people left with nothing.`);
        if ((y.long || 0) > Math.max(4, h.want * .06)) put('long', y.long * keep, `${y.long} people left the line on ${on}. It was too slow.`, (z => z ? ['Make it faster', `part:${s.id}:${z}`] : null)(['hand', 'fast', 'big', 'auto'].find(k => ['ready', 'poor'].includes(this.part(s, k).st) && this.partGain(s, k) > 15)) || (s.staff.length ? ['Find one more', 'people:pool'] : ['Find a helper', 'people:pool']), 'The line is too long. We need to be faster.');
        const w = (h.left || 0) * (1 - .66 * this.works1(s, 'keep')); if (t.stock && w > Math.max(6, h.made * .16)) put('waste', w * unit, `${Math.round(w)} ${item} were thrown away on ${on}.`, this.styleNow(s) !== 'lean' && !s.own ? ['Be more careful', `style:${s.id}:lean`] : s.own ? ['Let the shop decide', `style:${s.id}:fresh`] : null, 'We throw too much away.'); }
      { const L = this.learnNow(s, S.day); if (L) put('learn', n * keep * L, `Your people are still getting used to: ${low(this.partName(s, s.learn.k))}. ${Math.round(L * 100)}% fewer sales until ${D7[this.dow(s.learn.till)]}.`, ['See the upgrades', 'up:' + s.id], 'We are still getting used to the new things. Please change nothing else this week.'); }
      if ((h.loose || 0) > .08) put('loose', n * keep * h.loose * .4, 'Nobody looked in for weeks, and people get careless.', this.callLevel() ? ['Call them', 'who:'] : ['Go there', 'evening:where'], 'You were not here for a long time, Boss.');
      if (this.lkCan && this.lkCan()) { // the same order and the same words as in the report: what cost the most this week, if it still goes on
        const R = this.lkShop(s, this.lkEnd()), as = { price: 'cheap', learn: 'slow', dirty: 'worn' }; for (const q of L) { const x = R.find(z => z.k === (as[q.k] || q.k)); q.at = as[q.k] || q.k; if (x) { q.amt = x.amt / 7; q.n = x.t; } }
        for (const x of R) if (x.live && x.go && ['idle', 'run', 'dear', 'refund', 'till'].includes(x.k)) L.push({ k: x.k, at: x.k, n: x.t, amt: x.amt / 7, t: `${x.t}. ${x.x}`, go: x.go, ask: { idle: 'Honestly, we could do it with one less.', dear: 'Many people say we are too expensive.', refund: 'Some of us still make mistakes.', till: 'The money in the till is not right, Boss.' }[x.k] || 'We need nothing. Just tell me what you want.' }); }
      const q = L.sort((a, b) => b.amt - a.amt)[0]; return q && q.amt > Math.max(25, n * keep * .03) ? q : null;
    },
    // ---- how long the money lasts ---------------------------------------------------------------------
    lasts() { // { days, lose } when you lose money, otherwise null. What you build does not count: you only pay that once
      const S = this.S, L = S.ledger.slice(-6).filter(l => l.day <= S.day && (S.phase === 'night' || l.day < S.day)); if (L.length < 4) return null; const p = L.reduce((a, l) => a + this.constructor.profit(l) - (l.build || 0) - (l.land || 0) - (l.repair || 0) - (l.tax || 0), 0) / L.length, have = S.cash + (this.jarIn ? this.jarIn() : 0) - this.payroll(), end = have + (have < 0 ? this.limit() : 0); return p > -40 ? null : { days: Math.max(0, Math.floor(end / -p)), lose: Math.round(-p / 10) * 10, red: have < 0 };
    },
    warnNight() { // the phone tells you long before it is over
      const S = this.S, x = this.lasts(); if (!x) { if (S.cash > 0) delete S.warned; return; } const at = x.red ? x.days < 6 ? 5 : 4 : x.days < 4 ? 3 : x.days < 10 ? 2 : x.days < 21 ? 1 : 0; if (!at || (S.warned || 0) >= at) return; S.warned = at;
      const bad = S.shops.map(s => ({ s, y: this.holdsBack(s) })).filter(q => q.y).sort((a, b) => b.y.amt - a.y.amt)[0], tip = bad ? ` What costs you most: ${low(bad.y.t)}` : ''; this.S.events.push({ type: 'note', warn: at, t: x.red ? 'You owe more than you have' : `At this rate, your money runs out in ${x.days || 1} day${x.days > 1 ? 's' : ''}`, x: (x.red ? `You lose about ₱${num(x.lose)} a day. Below −₱${num(this.limit())} you have five days, and then you lose ${S.shops.length > 1 ? 'shops' : 'your equipment'}.` : `You lose about ₱${num(x.lose)} a day.`) + tip, go: ['See what to do', 'mine:'] });
    },
    earned1() { const S = this.S; return Math.round(S.ledger.reduce((a, l) => a + this.constructor.profit(l) - (l.build || 0) - (l.repair || 0), 0)); }, // what you kept since you opened, before you bought anything
    idleNight() { // every night
      const S = this.S; if (!S.flow) return; this.idleStart();
      for (const s of S.shops) { if (s.price !== s.price0) this.costMark(s); /* you chose a new price */ const n = Object.keys(s.gear).length + (s.size || 0) * 2 + (s.fl || 0) * 2, old = s.gearN; if (old !== undefined && n > old) s.riv = Math.max(0, (s.riv || 0) - .13 * (n - old)); s.gearN = n; const age = S.day - Math.max(S.idle, s.opened || 0), how = (PLACE[styleOf(s.type)] || {}).how || 0; if (age > 9) s.riv = Math.min(.55 - .25 * this.known1(s), (s.riv || 0) + (how > .1 ? .0145 : .006) * (1 - .85 * this.known1(s)) * (1 - this.guards1(s))); }
      this.techNight(); this.doomNight(); this.ordersNight(); this.looksNight(); if (S.day > 5) this.warnNight();
    },
  };
  const put = Sim => {
    for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } Object.assign(Sim, { FIRST: 2000, STYLE, SERVE, ORDER1: ORDER, DOOM, PLACE });
    const P = Sim.prototype, wrap = (k, f) => { const was = P[k]; if (!was) throw Error('not there: ' + k); P[k] = function (...a) { return this.S.flow && this.S.idle !== undefined ? f.call(this, (...b) => was.apply(this, b.length ? b : a), ...a) : was.apply(this, a); }; };
    wrap('demand', function (f, s, day) { return f() * (1 - this.rivals(s)) * this.doomLess(s, day); });
    wrap('unitCost', function (f, s) { const c = this.S.shops.length > 1 && this.runsIt(s), save = c && c.p.ord.k === 'save' ? .05 * this.cares(c) : 0; return f() * (1 + this.dearer(s.type) / D.TYPES[s.type].cost) * (1 - save); });
    wrap('accepts', function (f, s) { const t = D.TYPES[s.type]; return f() * (1 + this.dearer(s.type) / t.price); }); // everybody gets dearer, so people get used to it. Only as much as the supplies
    wrap('expect', function (f, s, day) { return this.weather(day) === 'storm' ? { want: 0, n: 0, left: -this.rentOf(s) } : f(); }); // a typhoon: everybody stays home
    wrap('topPrice', function (f, s) { return Math.round(f() + this.dearer(s.type) * 1.5); });
    wrap('leanOf', function (f, s) { return f() * (s.auto ? STYLE[this.styleNow(s)].f : 1); });
    wrap('deaf', function (f) { const w = f(); return Math.sqrt(w); }); // it hears half of what people say
    wrap('itemWear', function (f) { return f() * 1.15; }); wrap('roomWear', function (f) { return f() * 1.55; });
    wrap('streak', function (f, s, stars) { if (s.own) return f(); s.bad = stars === 1 ? (s.bad || 0) + 1 : 0; return stars === 1 ? -Math.min(4, 1 + s.bad) : [0, 0, 0, .35][stars]; }); // the shop guesses, not you
    wrap('zoneOf', function (f, s) { const x = this.fitHere(s); return x ? x.m * Math.pow(.85, this.kinNear(s)) : f(); });
    wrap('dealDay', function (f, id) { const t = D.TYPES[id]; return f() + t.demand * .85 * (this.fitOf(id, id).m - 1) * (t.price - t.cost); });
    wrap('rentOf', function (f, s) { const d = this.doomOf(s); return f() + (d && d.k === 'rent' && d.up && this.S.day >= d.from + 28 ? d.up : 0); });
    wrap('shopWorth', function (f, s) { const d = this.doomOf(s); return d ? Math.max(0, Math.round(f() * [1, .75, .5, .3][Math.min(3, d.signs || 0)] / 100) * 100) : f(); });
    wrap('openNow', function (f, id) { const r = f(); if (r) this.startsBad(this.shop(id)); return r; });
    wrap('openBranch', function (f, k) { const r = f(); if (r) this.startsBad(this.shop(k)); return r; });
    wrap('become', function (f, s, to) { const w = s.type, r = f(), d = s.doom; if (d) { const how = (PLACE[styleOf(to)] || {}).how || 0; if (d.k === 'fad' && to !== w && !FASHION.includes(to) || ['place', 'mall', 'road'].includes(d.k) && how < .1) { delete s.doom; this.say(`The ${this.called(s)} is free of its old trouble.`, 'good'); } } s.riv = (s.riv || 0) * .4; s.gearN = 0; if (D.TYPES[to].stock && !s.own) s.auto = true; if (this.creep()) { s.price = this.fairNew(s); } this.costMark(s); return r; });
    P.fairNew = function (s) { const t = D.TYPES[s.type], st = this.priceStep(s); return Math.min(this.topPrice(s), Math.round((t.price * this.fine(s) + this.dearer(s.type)) / st) * st); }; // what a new shop asks today
    wrap('bust', function (f) { f(); const s = this.shop('stand'); if (!s) return; s.riv = 0; s.cond = Math.max(this.cond(s), 88); s.price = this.fairNew(s); delete s.own; s.auto = !!D.TYPES[s.type].stock || s.auto; this.costMark(s); delete this.S.warned; this.S.looks = []; });
    { const b = P.beginSmall; P.beginSmall = function () { const S = this.S; if (S.flow) S.idle = 0; b.call(this); if (S.flow) { S.guide.at = 0; const s = S.shops[0]; if (D.TYPES[s.type].stock) s.auto = true; if (s.type === 'phonefix') s.mk.fair = Math.max(s.mk.fair, 1.05); /* few customers and little money: this one needs a fair start */ this.costMark(s); } }; }
    wrap('planOpening', function (f, s) { f(); if (D.TYPES[s.type].stock) { s.auto = true; delete s.own; } });
    wrap('branchPlan', function (f, s, d, type) { const x = f(), T = type || s.type; if (x.spot) x.more = this.fitOf(T, x.spot).m; return x; });
    { const o = P.openShop; P.openShop = function (s, l) { if (this.S.flow) { this.idleStart(); if (D.TYPES[s.type].stock && !s.own) s.auto = true; if (!s.priced1 && s.opened >= this.S.day && this.creep() && s.id !== 'stand') { s.price = this.fairNew(s); this.costMark(s); } s.priced1 = 1; } return o.call(this, s, l); }; }
    { const e = P.endDay; P.endDay = function () { e.call(this); this.idleNight(); }; }
  };
  if (node) module.exports = put; else put(root.Sim);
})(this);
