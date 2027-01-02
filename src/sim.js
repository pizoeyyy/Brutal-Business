// The simulation. Pure logic: no DOM, so it also runs in Node for tests.
(function (root) {
  const D = typeof module !== 'undefined' ? require('./trades.js') : root.DATA;
  const STORY = typeof module !== 'undefined' ? require('./story.js') : root.STORY;
  const DAY = 60, NIGHT = 6, LAST_ARRIVAL = 47;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  class Sim {
    constructor(save, seed) {
      this.S = save ? Sim.upgradeSave(save) : Sim.fresh(seed);
      this.T = { walkers: [], shops: {}, fx: [] };
      this.fields = {};
      this.onSave = null; this.ecoState(); this.ownerState();
      if (this.S.hadClerk) { delete this.S.hadClerk; this.candidates(); this.hireOffice('accountant'); }
      this.moreCands(); if (!save) this.startDay(); else if (this.S.phase === 'night') this.reopenNight(); else if (this.S.flow && this.S.mid) this.unpack(); else { this.S.phase = 'day'; this.S.t = 0; delete this.S.mid; this.startDay(true); }
    }
    static fresh(seed) {
      const S = { v: 2, ch: 0, land: {}, landIx: { old: 1, pier: .8, up: .85, coast: .85, city: .8 }, landMo: {}, landHist: { old: [1], pier: [.8], up: [.85], coast: [.85], city: [.8] }, smallFrom: 30, spend: .1, vans: 0, sup: {}, pal: {}, case: null, qProfit: 0, mods: [], later: [], errands: [], managers: {}, office: {}, cands: {}, home: {}, living: 1, lendRule: 'ask', payDays: 0, payAuto: false, told: {}, nextStory: 13, qSales: 0, taxDay: 84, paid13: 0, stop: 'day', evening: false, wasOpen: 1, seed: seed || (Date.now() % 2147483647) || 7, day: 1, t: 0, phase: 'day', cash: 6000, health: 85,
        plan: {}, wx: { 1: 'sun', 2: 'sun' }, fc: { 1: 'sun', 2: 'sun' }, shops: [], staff: {}, pool: [], poolDay: 0, deals: {}, loans: [], tab: null, ledger: [], feed: [], events: [{ type: 'intro' }],
        nextId: 1, sick: 0, free: 0, won: false, broke: 0, act: null, weekStop: true, famLate: false, usedNames: [] };
      for (const k in D.DEALS) S.deals[k] = { state: 'hidden', met: 0, back: Sim.firstCall(k) };
      S.shops.push(Sim.shop('stand', 1, {}));
      return S;
    }
    begin(type) { // the player picked a first business
      const S = this.S; S.shops = [Sim.shop('stand', 1, {}, type)]; S.craft = { [type]: 1 }; S.first = { type, v: Sim.NIGHTS.START }; const s = S.shops[0]; s.knew = S.first.v; s.mk = this.taste(); s.mk.fair = Math.max(s.mk.fair, .95); s.payDay = 1 + s.creditDays; S.cash = D.CAPITAL - D.START[type].cost; S.ledger = []; S.qSales = 0; S.events = []; this.fields = {}; if (this.onSave) this.onSave(); this.startDay(true); const b = -(this.today().supplies || 0); if (b) this.say('You bought supplies for today: ₱' + Math.round(b).toLocaleString('en-US') + '.');
    }
    taste() { return { fair: .88 + this.rnd() * .34, e: 1.4 + this.rnd() * .6 }; } // what people here would pay, and how fast they walk away. Hidden from the player.
    reopenNight() { // a save made in the evening: the day is done, so nothing is bought or sold again
      const S = this.S; this.T.acted = true; S.act = S.act || { k: 'shop', id: 'stand' };
      for (const s of S.shops) { const h = s.hist[s.hist.length - 1] || {}, on = h.day === S.day; this.T.shops[s.id] = { open: false, owner: false, serv: [], queue: [], arr: [], ai: 0, stock: 0, made: 0, sold: on ? h.sold : 0, lost: on ? h.lost : 0, rev: on ? h.rev : 0, oops: {}, nOops: 0, short: 0, sat: 0, waitSum: 0, why: 'Closed for the night' }; }
    }
    static firstCall(id) { return D.DEALS[id].from + (D.LOTS[id].dist === 'old' ? 0 : 30); } // the day somebody may call about it. You can ask around sooner
    static upgradeSave(S) { // saves from older versions gain the new fields
      const n = Sim.fresh(1);
      for (const k of ['ch', 'mods', 'later', 'errands', 'managers', 'office', 'cands', 'home', 'living', 'lendRule', 'payDays', 'payAuto', 'told', 'nextStory', 'qSales', 'qProfit', 'paid13', 'stop', 'wasOpen', 'land', 'landIx', 'landMo', 'landHist', 'spend', 'vans', 'sup', 'pal', 'case']) if (S[k] === undefined) S[k] = n[k];
      if (S.v === 1) { S.nextStory = S.day + 3; S.taxDay = S.day + 84; if (S.won) { S.won = false; } S.free = 0; if (S.weekStop === false) S.stop = 'none'; S.v = 2; }
      for (const s of S.shops) if (!s.gear) { s.gear = {}; Object.keys(D.FIX).forEach((k, i) => { if (s.level > 1 || (s.level === 1 && i < 4)) s.gear[k] = 1; }); }
      for (const s of S.shops) if (s.work && D.FIX[s.work.kind] && !D.built(s.type, s.work.kind)) { const w = s.work; (s.way = s.way || []).push({ k: w.kind, day: Math.max(S.day + 1, Math.min(w.from + w.days, S.day + D.comes(s.type, w.kind))), cost: D.gearCost(s.type, w.kind), o: s.ord && s.ord.k === w.kind ? s.ord : undefined }); delete s.ord; delete s.work; } // a truck is bought, not built
      if (S.records > 3) { S.records = 3; S.hadClerk = true; } // the bookkeeper is a person now
      if (S.records !== undefined) { for (const s of S.shops) s.rec = S.records; delete S.records; } // one book for everything became a book in every shop
      if (S.smallFrom === undefined) { S.smallFrom = Math.max(30, S.day); if (S.won) { S.won = false; S.ch = 4; S.free = 0; } } // the City came later
      if (!S.taxDay) S.taxDay = S.day + 84;
      S.events = S.events.filter(e => e.type !== 'story' || STORY[e.id]);
      for (const k in D.DEALS) if (!S.deals[k]) S.deals[k] = { state: 'hidden', met: 0, back: S.day + D.DEALS[k].from };
      for (const k in S.deals) if (S.deals[k].back > 1e8) S.deals[k].back = S.day + 4 + Math.round(D.DEALS[k].from / 2); // places used to be locked
      return S;
    }
    static shop(id, day, missing, kind) {
      const type = kind || id, t = D.TYPES[type];
      return { id, type, price: t.price, auto: true, batch: Math.round(t.demand * 1.05), rep: 50, level: 0, gear: {}, staff: [], missing, opened: day, closed: 0, owed: 0, payDay: 0, creditDays: t.creditDays || 0, share: 0, rent: t.rent, weekProfit: 0, reviews: [], hist: [], rec: 0, cond: 100, care: false };
    }
    rnd() { // mulberry32, state kept in the save
      let a = (this.S.seed = (this.S.seed + 0x6D2B79F5) | 0);
      a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
      return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
    }
    pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
    say(text, kind) { this.S.feed.unshift({ day: this.S.day, text, kind: kind || 'info', id: this.S.nextId++ }); this.S.feed.length = Math.min(this.S.feed.length, 60); }
    dow(day) { return (day - 1) % 7; }
    weather(day) {
      const S = this.S;
      if (day < S.day && !S.wx[day]) return 'cloud'; // long past, and forgotten
      while (!S.wx[day]) {
        let d = S.day; while (S.wx[d]) d++;
        const m = D.date(d).m, wet = D.WET[m];
        const roll = () => { const r = this.rnd(); return r < wet ? 'rain' : r < wet + 0.35 ? 'cloud' : 'sun'; };
        S.wx[d] = roll(); S.fc[d] = this.rnd() < 0.8 ? S.wx[d] : roll();
        if (S.wx[d] === 'rain' && m >= 6 && m <= 10 && d > 25 && d - (S.lastStorm || 0) > 21 && this.rnd() < .16) { S.wx[d] = S.fc[d] = 'storm'; S.lastStorm = d; }
      }
      return S.wx[day];
    }
    forecast(day) { if (!this.known(day)) return 'cloud'; const w = this.weather(day); if (w === 'storm') return day - this.S.day <= 3 ? w : 'rain'; return day - this.S.day <= 1 ? w : this.S.fc[day]; }
    shop(id) { return this.S.shops.find(s => s.id === id); }
    staffOf(shop) { return this.staffOn(shop, this.S.day); }
    book(cat, amt) { // positive = money in
      this.S.cash += amt; this.note(cat, amt);
    }
    note(cat, amt) { const L = this.today(); L[cat] = (L[cat] || 0) + amt; if (cat === 'sales') this.S.qSales += amt; }
    today() { const l = this.S.ledger; if (!l.length || l[l.length - 1].day !== this.S.day) { l.push({ day: this.S.day }); if (l.length > 120) l.shift(); } return l[l.length - 1]; }
    static profit(L) { return ['sales', 'supplies', 'wages', 'rent', 'home', 'interest', 'mistakes', 'refund', 'fines', 'share', 'other', 'tax', 'repair', 'stolen', 'guard', 'waste', 'bills', 'lots', 'haul', 'abroad', 'ads', 'bets', 'mix', 'night', 'stake'].reduce((a, k) => a + (L[k] || 0), 0); }

    // ---- planning -------------------------------------------------------
    dist(id) { return (D.LOTS[id] || D.PLACES[id] || D.LOTS.stand).dist; }
    placeOf(a) { return a.k === 'rest' ? 'home' : a.k === 'shop' ? a.id : a.k === 'meet' ? this.meetAt(a.id) : a.k === 'bank' ? 'bank' : a.k === 'step' ? D.STEPS[a.st].place || a.id : (e => e ? e.lot || e.place : 'home')(this.S.errands.find(e => e.id === a.id)); }
    has(x) { return !!this.S.home[x]; }
    perk(id) { return this.S.shops.some(s => s.type === id && this.T.shops[s.id] && this.T.shops[s.id].open); } // a business you have, open today, wherever it stands
    reach() { // how big you are, 0 to 4: by the steps you finished, or by what you own
      const S = this.S, n = Math.max(S.shops.length, Math.round(this.firmSize() * .6)), K = Object.keys(D.DISTRICTS), far = Math.max(...S.shops.map(s => K.indexOf(this.dist(s.id)))); return Math.max(S.ch, n < 4 ? 0 : n < 7 ? 1 : n < 11 ? 2 : n < 15 ? 3 : 4, Math.min(far, n - 1));
    }
    limit() { return 8000 * Math.max(1, this.firmSize()); }
    actions(day) { // everything the owner could do on that day
      const S = this.S, out = [];
      for (const s of S.shops) out.push({ k: 'shop', id: s.id, label: 'Run the ' + this.called(s), short: 'Store', lot: s.id });
      for (const id in S.deals) {
        const d = S.deals[id], def = D.DEALS[id];
        if (d.state === 'open' && !d.ready && day >= d.next && day <= d.until && !this.planned('meet', id, day)) out.push({ k: 'meet', id, label: 'Meet ' + this.who(id), short: this.who(id).split(' ').pop(), place: this.meetAt(id) });
        if (d.state === 'signed' || d.state === 'running') for (const st in D.STEPS)
          if (!d.steps[st] && !this.planned('step', id, day, st) && !this.sentFor(`step:${id}:${st}`)) out.push({ k: 'step', id, st, label: D.STEPS[st].label + ' for the ' + D.TYPES[id].name.toLowerCase(), short: { lot: 'Lot', supply: 'Supplier', permit: 'Permit' }[st], place: D.STEPS[st].place, lot: D.STEPS[st].place ? null : id });
      }
      for (const e of S.errands) if (day >= e.from && day <= e.until && !this.sentFor('own:' + e.id) && !this.planned('errand', e.id, day)) out.push({ k: 'errand', id: e.id, label: e.label, short: e.short, place: e.place || null, lot: e.lot || null });
      if (this.bankFree() && !this.sentFor('bank') && !this.planned('bank', 0, day)) out.push({ k: 'bank', label: 'Apply for a bank loan', short: 'Bank', place: 'bank' });
      out.push({ k: 'rest', label: 'Rest at home', short: 'Rest', place: 'home' });
      return out;
    }
    planned(k, id, except, st) { const from = this.S.day + (this.T.acted || this.S.phase === 'night' ? 1 : 0); for (const d in this.S.plan) { const p = this.S.plan[d]; if (+d >= from && +d !== except && p.k === k && (!id || p.id === id) && (!st || p.st === st)) return +d; } return 0; }
    planFor(day) { const h = this.habitNow(); return this.S.plan[day] || (h && (h.k === 'rest' || h.k !== 'shop' && this.shop(h.id) || h.k === 'shop' && this.shop(h.id) && !this.idle(this.shop(h.id), day)) ? h : { k: 'shop', id: 'stand' }); }
    habitNow() { const h = this.S.habit; if (h && h.till && (!this.shop(h.id) || this.shop(h.id).staff.length)) this.S.habit = null; return this.S.habit; } // a new branch only needs you until somebody works there
    stays() { return this.S.sick > 0 ? 'sick' : this.forecast(this.S.day + 1) === 'storm' ? 'storm' : ''; } // why you will be at home tomorrow, whatever you planned
    stormHome() { // nobody goes out in a typhoon. A meeting or an errand moves to the next day that is free
      const S = this.S, a = S.plan[S.day]; if (this.weather(S.day) !== 'storm') return null; if (a && a.k !== 'shop' && a.k !== 'rest') { delete S.plan[S.day]; let d = S.day + 1; while (d < S.day + 8 && (S.plan[d] || !this.mayGo(a, d))) d++; if (d < S.day + 8) { this.assign(d, a); this.say(`Typhoon. What you had planned moved to ${D.DOW[this.dow(d)]}.`); } else this.say('Typhoon. You could not go where you had planned.', 'bad'); } return { k: 'rest', storm: true };
    }
    assign(day, a) {
      if (day <= this.S.day) return false;
      this.S.plan[day] = { k: a.k, id: a.id, st: a.st }; return true;
    }
    nextFree() { for (let d = this.S.day + 1; d < this.S.day + 7; d++) if (!this.S.plan[d]) return d; return 0; }
    valid(a, day) { return this.actions(day).some(b => b.k === a.k && b.id === a.id && b.st === a.st); }

    // ---- a day ----------------------------------------------------------
    startDay(loaded) {
      if (!loaded || this.S.dawn === undefined) this.S.dawn = this.S.cash;
      const S = this.S, T = this.T;
      S.phase = 'day'; S.t = 0; T.walkers = []; T.fx = []; T.acted = false; this.weather(S.day + 7);
      for (const d in S.wx) if (+d < S.day - 1) { delete S.wx[d]; delete S.fc[d]; }
      for (const d in S.plan) if (+d < S.day) delete S.plan[d];
      if (!loaded) { this.morning(); if (this.onSave) this.onSave(); }
      let a = this.planFor(S.day);
      if (!this.valid(a, S.day)) { this.say('That plan was no longer possible, so you went to your first shop.'); a = { k: 'shop', id: 'stand' }; }
      if (S.sick > 0) a = { k: 'rest', sick: true }; else a = this.stormHome() || a;
      S.did = (this.actions(S.day).find(b => b.k === a.k && b.id === a.id && b.st === a.st) || {}).label || ''; S.act = a;
      S.wasOpen = S.shops.length; for (const s of S.shops) this.openShop(s, loaded); this.ribbon(); this.guestToday();
    }
    morning() {
      const S = this.S;
      for (const id in S.deals) {
        const d = S.deals[id], def = D.DEALS[id];
        if (d.state === 'hidden' && this.unlocked('offers') && !this.ribbonNear() && !(!d.sought && S.guide && S.shops.length < 3 && Object.values(S.deals).some(x => x.state === 'open' || x.state === 'signed')) && S.day >= d.back && (d.sought || S.cash >= def.needs) && Object.values(S.deals).filter(x => x.state === 'open').length < 2) {
          d.state = 'open'; this.stranger(id); delete d.sought; d.met = 0; d.next = S.day + 1; d.until = S.day + def.window; if (id === 'milktea' && !d.trend) d.trend = S.day;
          S.events.push({ type: 'call', id });
        } else if (d.state === 'open' && S.day > d.until) {
          d.state = 'hidden'; d.back = S.day + 18; d.no = S.day + 7; d.met = 0; this.say(this.who(id) + ' found someone else. Maybe later.', 'bad');
        }
        if (d.state === 'signed' && d.build > 0 && d.paid && !d.hole) { d.build--; if (!d.build) this.say(D.TYPES[id].name + ' is built and ready to open.', 'good'); }
      }
      this.brought(); for (const s of S.shops) if (s.work && S.day >= s.work.from + s.work.days) { const k = s.work.kind; this.upReady(s, k); if (k.startsWith('path:')) { this.become(s, k.slice(5)); continue; } if (Sim.GROW[k]) { delete s.work; this.grown(s, k); continue; } s.gear[k] = S.day; delete s.work; s.level = Math.floor(Object.keys(s.gear).length / 3); this.say(D.GEAR[s.type].find(x => x[0] === k)[1] + ': ready at the ' + this.called(s) + '.', 'good'); }
      for (const s of S.shops) if (s.polling && S.day >= s.polling) { delete s.polling; this.learn(s, 'survey'); if (S.office.ops) { if (s.price !== s.know.survey.best) this.say(S.office.ops.name + ' set a new price at the ' + this.called(s) + ': ₱' + s.know.survey.best.toLocaleString('en-US') + '.'); s.price = s.know.survey.best; } else S.events.push({ type: 'survey', id: s.id }); }
      if (S.day - S.poolDay >= 7 || !S.pool.length) this.refreshPool();
      this.roster(); this.managersWork(); this.builtMorning(); this.companyMorning(); this.sendMorning(); this.checksMorning(); this.ownerMorning(); this.ecoMorning(); this.safetyMorning(); this.booksMorning(); this.growMorning(); this.tradeMorning(); this.treeMorning(); this.bossMorning();
      for (const x of S.later.filter(x => S.day >= x.day)) this.apply(x.fx);
      S.later = S.later.filter(x => S.day < x.day);
      const over = e => S.day > e.until && !this.sentFor('own:' + e.id); for (const e of S.errands.filter(over)) if (e.bad) this.apply(e.bad); // somebody is on it: it does not run out meanwhile
      S.errands = S.errands.filter(e => !over(e));
      S.mods = S.mods.filter(m => S.day <= m.until);
      if (this.weather(S.day + 3) === 'storm') {
        S.errands.push({ id: 'storm', label: 'Board up the shops', short: 'Board up', lot: 'stand', from: S.day + 1, until: S.day + 2, ok: { boarded: S.day + 3, say: 'Everything is tied down.', kind: 'good' } });
        S.events.push({ type: 'storm', day: S.day + 3 });
      } else if (S.day >= S.nextStory && this.unlocked('town') && !this.ribbonNear()) this.tell();
      const dt = D.date(S.day);
      if (dt.m === 11 && dt.d === 20 && S.paid13 !== S.day) { S.paid13 = S.day; const due = this.bonusDue(); if (due) { this.book('wages', -due); S.events.push({ type: 'bonus', amt: due }); } for (const p of Object.values(S.staff)) { p.sinceBonus = 0; this.warm(p, .3); } for (const x of this.crew()) x.p.sinceBonus = 0; }
      for (const k in D.FIESTA) if (D.FIESTA[k][0] === dt.m && D.FIESTA[k][1] === dt.d && (k === 'old' || this.S.shops.some(s => this.dist(s.id) === k))) this.say('Three days of fiesta in ' + D.DISTRICTS[k].name + '. Everyone is outside.', 'good');
      { const say = { 5: 'June. School starts, and so does the rain.', 11: 'December. Lanterns are up, and people are spending.', 2: 'March. The heat is here.', 3: 'April. School is out until June.', 6: 'July. Storm season.' }[dt.m]; if (dt.d === 1 && S.day > 1 && say) this.say(say); }
      if (S.day > 7 && (S.day + 6) % 56 === 0) this.say('In a week everything at home costs 7% more.'); if (S.day > 1 && (S.day - 1) % 56 === 0) this.say('Prices went up. You now live on ₱' + this.living().toLocaleString('en-US') + ' a day.');
      if (S.insured && dt.d === 1) this.book('other', -this.premium());
      this.goals();
      if (S.bankOk && S.bankOk === S.day) S.events.push({ type: 'bank' });
      if (S.health < 50 && !S.toldTired && (S.toldTired = true)) this.say('You are getting tired. Rest closes the shop unless someone else can run it.');
    }
    // ---- things that happen ---------------------------------------------
    tell(only) {
      const S = this.S, ok = STORY.filter(x => !x.only && S.day >= (x.from || 0) && S.day - (S.told[x.id] || -999) > 75);
      for (let i = 0; i < 8 && ok.length; i++) {
        const x = ok.splice(Math.floor(this.rnd() * ok.length), 1)[0], c = x.when(this); if (!c) continue;
        if (c.p && S.managers[this.dist(c.s)] && this.rnd() < .5) continue; // a manager dealt with it
        S.told[x.id] = S.day; S.nextStory = S.day + 5 + Math.floor(this.rnd() * 5); S.events.push({ type: 'story', id: x.id, c }); return;
      }
      S.nextStory = S.day + 2;
    }
    options(ev) { return STORY[ev.id].opts(ev.c, this); }
    answer(ev, i) { const o = this.options(ev)[i]; if (o.cost && this.S.cash < o.cost) return false; this.S.events = this.S.events.filter(e => e !== ev); this.apply(o.fx); return true; }
    apply(f) { // consequences, as data
      if (!f) return; const S = this.S;
      if (f.p !== undefined) return this.apply(this.rnd() < f.p ? f.a : f.b);
      const person = f.away || f.loyal || f.wage; if (person && !S.staff[person[0]]) return;
      if (f.cash) { if (f.cash[1] === 'loanOut' || f.cash[1] === 'loanIn') { S.cash += f.cash[0]; this.note(f.cash[1], f.cash[0]); } else this.book(f.cash[1], f.cash[0]); }
      if (f.health) S.health = clamp(S.health + f.health, 5, 100);
      const bump = (s, n) => { if (s) s.rep = clamp(s.rep + n, 3, 100); };
      if (f.rep) bump(this.shop(f.rep[0]), f.rep[1]); if (f.repAll) S.shops.forEach(s => bump(s, f.repAll));
      if (f.unmod) S.mods = S.mods.filter(m => m.id !== f.unmod);
      if (f.mod) S.mods.push({ ...f.mod, until: S.day + f.mod.days });
      if (f.loyal) { const p = S.staff[f.loyal[0]]; p.loyal = clamp((p.loyal || 0) + f.loyal[1], -2, 3); }
      if (f.loyalAll) Object.values(S.staff).forEach(p => p.loyal = clamp((p.loyal || 0) + f.loyalAll, -2, 3));
      if (f.wage) this.raise(f.wage[0], f.wage[1]);
      if (f.away) S.staff[f.away[0]].away = S.day + f.away[1];
      if (f.train) Object.values(S.staff).forEach(p => p.trained = clamp(p.trained + f.train, 0, 1));
      if (f.seen && S.staff[f.seen]) S.staff[f.seen].seenGood = true;
      if (f.inspect) { const p = S.staff[f.inspect]; if (p) { if (!p.honest && this.rnd() < .85) { p.caught = true; this.say(p.name + ' put a sale in a pocket while you watched. You know now.', 'bad'); } else this.say('Every sale by ' + p.name + ' went in the till today.', 'good'); } }
      if (f.quitAsk) { const p = S.staff[f.quitAsk]; if (p && !p.quit) { const rival = Math.round(p.wage * 1.3 / 10) * 10; S.events.push({ type: 'resign', id: p.id, rival, need: rival, round: 0 }); } }
      if (f.errand && !S.errands.some(e => e.id === f.errand.id)) { const e = f.errand, p = S.plan[e.from]; S.errands.push(e); if (e.from === e.until && e.from > S.day) { if (!p || p.k === 'shop' || p.k === 'rest') this.assign(e.from, { k: 'errand', id: e.id }); else this.say('You already have plans that day. Choose on the week board.', 'bad'); } } // a promise for one day goes on the board by itself
      if (f.know && this.shop(f.know[0])) { this.learn(this.shop(f.know[0]), f.know[1]); S.events.push({ type: 'found', id: f.know[0], k: f.know[1] }); }
      if (f.care && this.shop(f.care[0])) this.shop(f.care[0]).cond = Math.min(100, this.cond(this.shop(f.care[0])) + f.care[1]);
      if (f.flag) S[f.flag] = true;
      if (f.snoop) this.snooped(f.snoop); if (f.vet) this.vetted(f.vet[0], f.vet[1]); if (f.site) this.seeSite(f.site); if (f.caught && this.shop(f.caught[0])) { this.book('fines', -f.caught[1]); S.events.push({ type: 'note', t: 'The man at city hall was caught', x: `They found your name in his notebook. You pay ₱${f.caught[1].toLocaleString('en-US')}.` }); } if (f.visit) this.visited(f.visit); if (f.court !== undefined) this.court(f.court); if (f.road && S.float) S.float.n++; if (f.trip) this.landed(f.trip);
      if (f.land) { S.landIx[f.land[0]] *= f.land[1]; }
      if (f.insure) { S.insured = true; this.book('other', -this.premium()); }
      if (f.boarded) S.boarded = f.boarded;
      if (f.rent && this.shop(f.rent[0])) this.shop(f.rent[0]).rent = f.rent[1];
      if (f.cousin || f.intern) { const s = this.shop(f.cousin || f.intern); if (s && s.staff.length < this.slotsOf(s)) { const p = this.applicant(); p.note = f.cousin ? 'Your cousin. Everyone is watching.' : 'A student learning the business.'; p.trained = 0; p.skill = f.cousin ? .15 + this.rnd() * .6 : .55 + this.rnd() * .4; if (f.intern) { p.wage = 250; p.learn = 1.4; p.honest = true; } else p.wage = 450; p.hired = S.day; S.staff[p.id] = p; s.staff.push(p.id); delete p.talk; this.dayOff(p, s); } }
      if (f.sell) this.sell_shop(f.sell[0], f.sell[1]);
      if (f.later) S.later.push({ day: S.day + f.later[0], fx: f.later[1] });
      if (f.story) S.events.push({ type: 'story', id: f.story[0], c: f.story[1] });
      if (f.say) this.say(f.say, f.kind);
    }
    sell_shop(id, amt) {
      const S = this.S, s = this.shop(id); if (!s) return; S.cash += amt; this.note('sold', amt);
      for (const i of s.staff.slice()) this.remove(i);
      S.shops = S.shops.filter(x => x !== s); delete this.T.shops[id]; this.T.walkers = this.T.walkers.filter(w => w.shop !== id);
      if (S.deals[id]) S.deals[id] = { state: 'hidden', met: 0, back: S.day + 45, trend: S.deals[id].trend };
    }
    premium() { return Math.round(this.S.shops.reduce((a, s) => a + this.big(s), 0) * .01); }
    bonusDue() { return Math.round(this.payees().reduce((a, p) => a + p.wage * Math.min(336, p.sinceBonus === undefined ? p.days : p.sinceBonus) / 12, 0)); }
    // Everyone pays on sales. A big business also pays on profit, and that is the part that hurts.
    taxParts() { const S = this.S, a = Math.min(1, this.power('accountant')); const b = this.beyond('accountant'); return { sales: S.qSales * (.03 - .01 * a - .003 * b), profit: Math.max(0, S.qProfit - 200000) * (.2 - .05 * a - .015 * b) }; }
    taxDue() { const t = this.taxParts(); return Math.round((t.sales + t.profit) * (this.recs() < 2 ? 1.25 : 1)); }
    // ---- chapters --------------------------------------------------------
    progress(g) { const S = this.S; return g.k === 'shops' ? this.firmSize() : g.k === 'free' ? Math.max(S.free, S.bestFree && S.bestFree[S.ch] || 0) : g.k === 'managers' ? Object.keys(S.managers).length + (S.shops.length < 5 ? S.shops.filter(s => this.headOf(s.id)).length + Object.keys(S.office).length : 0) : S.cash; }
    goals() {
      const S = this.S, c = D.CHAPTERS[S.ch]; if (S.won || !c || !c.goals.every(g => this.progress(g) >= g.n)) return;
      if (S.ch === D.CHAPTERS.length - 1) { S.won = true; S.events.push({ type: 'win' }); return; }
      S.ch++; S.free = 0; S.freeSum = 0; S.chDay = (S.chDay || []).concat(S.day);
      S.events.push({ type: 'chapter', ch: S.ch });
    }
    // ---- managers --------------------------------------------------------
    promote(id) { const p = this.S.staff[id], s = this.where(id); if (!p || !s || p.days < 30 || p.quit) return false; const d = this.dist(s.id); if (this.S.managers[d]) return false; s.staff = s.staff.filter(x => x !== id); this.S.managers[d] = id; p.manager = d; p.wage += 400; p.asked = this.S.day; p.loyal = clamp((p.loyal || 0) + 1, -2, 3); delete p.head; p.since = this.S.day; p.before = this.S.shops.filter(q => this.dist(q.id) === d).reduce((a, q) => a + (q.lastWeek || 0), 0); return true; }
    managerOf(shopId) { return this.S.staff[this.S.managers[this.dist(shopId)]] || this.headOf(shopId); } // whoever is in charge there
    managersWork() {
      const S = this.S;
      for (const d in S.managers) {
        const p = S.staff[S.managers[d]]; if (!p) { delete S.managers[d]; continue; }
        for (const s of S.shops) if (this.dist(s.id) === d && s.staff.length < (s.id === 'stand' && D.START[s.type] ? 2 : Math.min(this.slotsOf(s), 3 + (s.size || 0))) && S.cash > 0 && this.mayHire(s)) { // better managers pick better people
          const c = S.pool.slice().sort((a, b) => (b.skill + b.trained * .5) * p.skill - (a.skill + a.trained * .5) * p.skill + (this.rnd() - .5) * (1 - p.skill))[0]; if (c) { this.hire(c.id, s.id, p.name); if (!S.pool.length) this.refreshPool(); }
        }
        if (S.day % 4 === 0) for (const id in S.deals) { const x = S.deals[id]; if (x.state === 'signed' && this.dist(id) === d) { const st = Object.keys(D.STEPS).find(k => !x.steps[k] && !this.planned('step', id, 0, k)); if (st) { x.steps[st] = true; this.say(p.name + ' took care of it: ' + D.STEPS[st].label.toLowerCase() + ' for the ' + D.TYPES[id].name.toLowerCase() + '.', 'good'); break; } } }
      }
    }
    // ---- the office ------------------------------------------------------
    power(role) { return this.teamOf(role).reduce((a, p) => a + this.partOf(this.deskKey(p)), 0); } // out on an errand: the work at the desk waits, unless somebody else is in the team
    candidates() { this.liaisonCands(); for (const k in D.OFFICE) if (k !== 'liaison' && !this.S.office[k] && !(this.S.cands[k] && this.held(this.S.cands[k]) && this.S.day - this.S.cands[k].seen < 14)) { const p = this.applicant(); p.seen = this.S.day; p.note = this.pick(['Did this for a small chain.', 'Has done a bit of everything.', 'Worked for your supplier.', 'A friend of a friend.']); p.wage = Math.round(D.OFFICE[k].wage * (1 + this.reach() * .3) * (.9 + this.rnd() * .25) / 10) * 10; p.role = k; this.S.cands[k] = p; if (this.S.cands2) this.S.cands2[k] = (this.S.cands2[k] || []).filter(q => this.held(q) && this.S.day - q.seen < 14); } this.moreCands(); }
    hireOffice(role, id) { const S = this.S, p = id ? this.candsOf(role).find(q => q.id === +id) : S.cands[role]; if (!p || S.office[role] || this.recs() < D.OFFICE[role].needs) return false; delete S.cands[role]; if (S.cands2) delete S.cands2[role]; p.hired = p.since = S.day; p.days = 0; p.gain = 0; S.office[role] = p; this.say(p.name + ' starts tomorrow in ' + (role === 'marketing' ? 'marketing' : 'your office') + '.', 'good'); return true; }
    fireOffice(key) { this.leaveDesk(key); }
    worth(role) { // about how much this person brings in or saves on one day, from the last week
      const L = this.S.ledger.slice(-7), avg = k => L.reduce((a, l) => a + (l[k] || 0), 0) / (L.length || 1), sales = avg('sales'), sup = -avg('supplies'), lost = -avg('mistakes');
      return Math.max(0, { marketing: (sales - sup) * .1, buyer: sup * .06, accountant: sales * .01 + lost * .25, trainer: (lost - avg('refund')) * .4, bookkeeper: lost * .35, care: -avg('refund') * .5 + this.S.shops.reduce((a, s) => { const h = s.hist[s.hist.length - 1]; return a + (s.rep < 72 && h ? h.rev * .01 : 0); }, 0) }[role] || 0);
    }
    svc(s) { const t = D.TYPES[s.type]; return LAST_ARRIVAL / (t.demand * [1.85, 1.85, 1.85, 1.05, .78, .6, .5][t.slots] * this.vol(s) * t.slots / this.slotsOf(s)) * (1 - .24 * this.works1(s, 'fast')) * (1 - .14 * this.works1(s, 'big')) * this.drag(s).slow * (this.how(s).svc || 1) * this.newSlow(s) * this.menuSlow(s); }
    served(s, want, crew) { // people come in rushes, so a line grows long before everyone is busy all day
      const v = this.svc(s), cap = LAST_ARRIVAL / (v * 1.05) * crew; if (!cap) return 0; const r = Math.min(.97, want / cap); return Math.min(want, cap * r * (1 - (v < 1 ? .37 : .1) * Math.pow(r, 1.6)));
    }
    guess(s) { const day = this.S.day + 1, p = this.planFor(day), me = p.k === 'shop' && p.id === s.id; return Math.round(this.served(s, this.demand(s, day, me) / this.deaf(s, day), this.staffOn(s, day).length + (me ? 1 : 0)) * (1.13 + .13 * this.works1(s, 'more')) * this.menuMain(s) * this.leanOf(s)); } // what it will make tomorrow
    handWorth(s) { const H = s.hist.filter(h => h.open).slice(-5), n = H.reduce((a, h) => a + (h.why && h.why.long || 0), 0) / (H.length || 1); return { lost: Math.round(n), gain: Math.round(n * .8 * (s.price - this.unitCost(s)) / 10) * 10, full: s.staff.length >= this.slotsOf(s) }; } // what the line costs you a day
    promise(id) { // a sober guess at a new shop, after its first month
      const t = D.TYPES[id], s = Sim.shop(id, this.S.day, {}); s.rep = 60; s.mk = { fair: 1, e: 1.6 }; s.known = true; let n = 0, k = 0; for (let d = this.S.day + 1; d < this.S.day + 15; d++) if (this.weather(d) !== 'storm') { n += this.demand(s, d, false); k++; }
      const crew = this.needed(s); n = this.served(s, n / (k || 1), crew); return { n: Math.round(n), crew, left: Math.round((n * (t.price - this.unitCost(s)) - s.rent - crew * 540) / 100) * 100 };
    }
    needed(s) { // how many people this shop needs on an ordinary day
      const day = this.S.day + 1, t = D.TYPES[s.type]; let n = 0, k = 0; for (let d = day; d < day + 7; d++) { const x = this.weather(d) === 'storm' ? 0 : this.demand(s, d, false); if (x) { n += x; k++; } }
      return k ? clamp(Math.ceil(n / k * this.svc(s) * 1.4 / LAST_ARRIVAL - .15), 1, this.slotsOf(s)) : 1;
    }
    expect(s, day, owner) { // a fair guess at one day
      const t = D.TYPES[s.type], crew = this.staffOn(s, day).length + (owner ? 1 : 0), want = this.demand(s, day, owner), n = Math.round(this.served(s, want, crew));
      return { want: Math.round(want), n, left: n * 1.07 * (s.price - this.unitCost(s)) - this.rentOf(s) - this.staffOn(s, day).reduce((a, p) => a + p.wage, 0) };
    }
    buyHome(id) { const h = D.HOME.find(x => x.id === id), S = this.S; if (!h || S.home[id] || S.cash < h.cost) return false; this.book('other', -h.cost); S.home[id] = S.day; if (id === 'college') S.famLate = false; return true; }

    refreshPool() {
      const S = this.S; S.poolDay = S.day; const old = S.pool = (S.pool || []).filter(p => this.held(p) && S.day - (p.seen || S.day) < 14);
      for (let i = 0; i < 3 + this.reach() * 2; i++) { const p = this.applicant(); p.seen = S.day; S.pool = S.pool.concat(p); }
      { const n = S.nextId, A = ['#3f7be8', '#1ba39a', '#ff8f3d', '#8c4bb0', '#5aa83c'], B = ['#d99a6c', '#c98a5e', '#b97a50', '#e0a878'], C = ['#2b1b2e', '#4a2333', '#5a3a22'], E = ['short', 'long', 'bun', 'cap']; S.pool.forEach((p, i) => { if (!old.includes(p)) p.look = [A[(n + i) % 5], B[(n + i) % 4], C[i % 3], E[(n + i * 3) % 4]]; }); } // no two faces alike
      this.candidates();
    }
    applicant() {
      const S = this.S, taken = Object.values(S.staff).map(p => p.name).concat(S.pool.map(p => p.name), this.crew().map(x => x.p.name), Object.values(S.teamC || {}).flat().map(p => p.name), Object.values(S.cands).map(p => p.name), Object.values(S.cands2 || {}).flat().map(p => p.name));
      const free = D.NAMES.filter(n => !taken.includes(n));
      const skill = 0.25 + this.rnd() * 0.7, exp = this.rnd() < 0.35, honest = this.rnd() > 0.24;
      const wage = Math.round(((this.few() ? 310 : 380) + skill * 110 + (exp ? 70 : 0) + this.rnd() * 110) * this.wages() / 10) * 10;
      const notes = exp ? ['Two years behind a counter.', 'Ran a food stall with an aunt.', 'Left a mall job last month.'] : ['First job.', 'A cousin of a regular customer.', 'Lives two streets away.', 'Just finished school.', 'Used to drive a tricycle.'];
      const skin = this.pick(['#d99a6c', '#c98a5e', '#b97a50', '#e0a878']), hair = this.pick(['#2b1b2e', '#4a2333', '#5a3a22']);
      return { id: S.nextId++, name: free.length ? this.pick(free) : this.pick(D.NAMES) + ' ' + 'ABCDEGLMPRSTV'[Math.floor(this.rnd() * 13)] + '.', skill, honest, learn: 0.6 + this.rnd() * 0.8, ambition: this.rnd(), trained: exp ? 0.4 : 0, wage, note: this.pick(notes),
        look: [this.pick(['#3f7be8', '#1ba39a', '#ff8f3d', '#8c4bb0', '#5aa83c']), skin, hair, this.pick(['short', 'short', 'bun', 'long'])], beside: 0, alone: 0, sales: 0, days: 0, short: 0, hired: 0, asked: 0 };
    }
    demand(s, day, owner) {
      const t = D.TYPES[s.type], S = this.S;
      if (this.idle(s, day)) return 0; const dust = this.works(s, day); if (dust && s.work.shut) return 0;
      const dt = D.date(day), m = dt.m, sea = t.sea || {}, hub = t.food && this.perk('hub'); let wx = this.dry(s, t.wx[this.weather(day)]); if (hub && this.weather(day) === 'rain') wx = (wx + 1) / 2;
      let n = t.demand * this.vol(s) * this.zoneOf(s) * wx * (0.5 + s.rep / 100) * this.pull(s, s.price) * (1 + this.works1(s, 'seen') * .1 + this.works1(s, 'big') * .12 + this.works1(s, 'nice') * .04) * (1 + .1 * this.power('marketing')) * (owner ? 1 : 0.94) * (dust ? .55 : 1);
      if (s.missing.lot) n *= 0.68;
      if (t.trend) n *= this.trend(day);
      if (this.dow(day) > 4 && t.wk) n *= t.wk; else if (this.dow(day) === 5) n *= 1.12;
      if (s.id === 'stand') n *= 1 - .1 * this.copycats(day); if (t.tech) n *= 1 - this.stale(s, day); n *= this.fewerCome(s) * this.friendly(s) * this.mildness(s) * this.boom(s) * this.drag(s).less * (this.how(s).dem || 1); if (!t.service && this.perk('app')) n *= 1.1;
      n *= (m >= 2 && m <= 4 ? sea.hot : m >= 5 && m <= 9 ? sea.wet : m === 11 ? sea.xmas : 1) || 1;
      if (this.payday(day)) n *= 1.18; if (this.fiesta(this.dist(s.id), day)) n *= 1.6; if (t.monthEnd) n *= dt.d > 22 ? 1.8 : .75; if (hub) n *= 1.12;
      if (S.ewallet) n *= 1.05; n *= this.wordOf(s, day) * this.buzz(s, day) * this.promo(s, day) * this.spotOf(s) * this.liked() * this.eveBoost(s, day) * this.menuDraw(s); if (s.id === 'stand' && this.helped('cart')) n *= .9;
      for (const x of S.mods) if ((x.on === 'all' || x.on === s.id) && x.demand) n *= x.demand;
      const r = n / this.pull(s, s.price) * t.price * this.fine(s); return r > 0 ? n * this.town(s.type, r) / r : n; // the town is only so big. The price does not change how big
    }
    pull(s, p) { // how many people come at this price, against the price they find fair. Above it they walk away fast, below it only some more come, so the best price is near the fair one
      const t = D.TYPES[s.type], f = this.fair(s), e = clamp(t.price / (t.price - t.cost), 2.1, 4.2) * (s.mk || Sim.MK).e / 1.7; return Math.pow(f / p, e * (p > f ? 1.6 : .8));
    }
    deaf(s, day) { return this.few() && !this.managerOf(s.id) ? this.wordOf(s, day) * this.buzz(s, day) : 1; } // a shop that decides by itself does not hear the news, unless somebody manages it
    fair(s) { return D.TYPES[s.type].price * (s.mk || Sim.MK).fair * this.accepts(s) * this.fine(s); }
    // ---- market research ---------------------------------------------------
    fresh(s, k) { const x = (s.know || {})[k]; return x && this.S.day - x.day < 70 ? x : null; } // tastes move, so findings get old
    unsure(s) { return this.fresh(s, 'survey') ? .06 : this.fresh(s, 'rivals') && this.fresh(s, 'ask') ? .13 : this.fresh(s, 'rivals') ? .17 : this.fresh(s, 'ask') ? .24 : .4; }
    surveyCost(s) { const t = D.TYPES[s.type]; return Math.max(1500, Math.round(t.demand * t.price * .45 / 100) * 100) * (this.S.office.marketing ? .5 : 1); }
    survey(s) { const c = this.surveyCost(s); if (s.polling || this.S.cash < c) return false; this.book('other', -c); s.polling = this.S.day + (this.S.office.marketing ? 2 : 4); return true; }
    learn(s, k) {
      const f = this.fair(s), K = s.know = s.know || {}, near = n => Math.max(1, Math.round(n / (f > 200 ? 10 : f > 60 ? 5 : 1)) * (f > 200 ? 10 : f > 60 ? 5 : 1));
      if (k === 'ask') K.ask = { day: this.S.day, about: near(f * (.92 + this.rnd() * .16)), at: s.price };
      if (k === 'rivals') { const n = D.RIVALS.slice().sort(() => this.rnd() - .5); K.rivals = { day: this.S.day, list: [.88, 1.01, 1.14].map((m, i) => [n[i], near(f * (m - .04 + this.rnd() * .08))]) }; }
      if (k === 'survey') K.survey = { day: this.S.day, best: this.curve(s).best };
    }
    curve(s) { // customers and profit on an ordinary day, at each price
      const t = D.TYPES[s.type], f = this.fair(s), was = s.price; s.price = f; let base = 0, k = 0; for (let d = this.S.day + 1; d < this.S.day + 8; d++) { const x = this.weather(d) === 'storm' ? 0 : this.demand(s, d, false); if (x) { base += x; k++; } } s.price = was; base = k ? base / k : t.demand * this.vol(s);
      const crew = Math.max(1, s.staff.length + (s.staff.length ? 0 : 1)), u = this.unitCost(s), fixed = this.rentOf(s) + s.staff.reduce((a, i) => a + this.S.staff[i].wage, 0), round = f > 200 ? 10 : f > 60 ? 5 : 2, pts = [];
      for (let i = 0; i < 9; i++) { const p = Math.round(f * (.7 + i * .09) / round) * round; if (p < t.min || p > this.topPrice(s) || pts.some(x => x.p === p)) continue; const come = base * this.pull(s, p), n = this.served(s, come, crew); pts.push({ p, n: Math.round(n), left: Math.round(n * 1.07 * (p - u) - fixed), full: n < come * .85, sour: p > f * 1.13 }); }
      const ok = pts.filter(x => !x.sour), best = (ok.length ? ok : pts).slice().sort((a, b) => b.left - a.left)[0]; return { pts, best: best ? best.p : t.price };
    }
    trend(day) { const a = day - (this.S.deals.milktea.trend || day); return a < 20 ? 1.75 : a < 95 ? lerp(1.75, 0.8, (a - 20) / 75) : 0.8; }
    payday(day) { const d = D.date(day).d; return d === 14 || d === 15 || d === 28 || d === 1; }
    fiesta(dist, day) { const f = D.FIESTA[dist], x = D.date(day); return x.m === f[0] && x.d >= f[1] && x.d < f[1] + 3; }
    // ---- the calendar ------------------------------------------------------
    known(day) { return day - this.S.day < 7; } // the weather report covers one week
    busyOn(day) { // what anybody could know in advance about that day, against a normal one: weekday, paydays, fiestas, weather. 1 = normal
      let n = 0, all = 0; for (const s of this.S.shops) { const t = D.TYPES[s.type], w = this.worth0(s); all += w; if (this.idle(s, day) || this.works(s, day) && s.work.shut) continue;
        n += w * this.busyK(s, day); }
      return all ? n / all : 1;
    }
    mayGo(x, day) { // could this meeting or errand be on that day, also if it is planned for another one
      if (day <= this.S.day) return false; if (x.k === 'work') return this.mayWork(x.id, x.g, day); if (x.k === 'fest') return this.mayFest(x.id, x.f, day); const d = this.S.deals[x.id]; if (x.k === 'meet') return !!d && d.state === 'open' && !d.ready && day >= d.next && day <= d.until; if (x.k === 'step') return !!d && ['signed', 'running'].includes(d.state) && !d.steps[x.st]; const e = this.S.errands.find(e => e.id === x.id); return !!e && day >= e.from && day <= e.until;
    }
    putOn(x, day) { // plan it, or move it there
      if (!this.mayGo(x, day)) return false; const was = this.planned(x.k, x.id, day, x.st); if (was) delete this.S.plan[was]; return this.assign(day, x);
    }
    takeOff(day) { if (day <= this.S.day || !this.S.plan[day]) return false; delete this.S.plan[day]; return true; }
    idle(s, day) { // why a shop has no customers at all
      const t = D.TYPES[s.type]; if (day - this.S.day <= 3 && this.weather(day) === 'storm') return 'Storm. Everyone is inside.'; // nobody knows about a storm earlier
      if (t.weekdays && (D.date(day).m === 3 || D.date(day).m === 4)) return 'School break'; if (t.weekdays && this.dow(day) > 4) return 'No classes today'; return '';
    }
    unitCost(s) {
      const t = D.TYPES[s.type]; let c = t.cost * (s.missing.supply ? 1.32 : 1) * this.basket(s);
      if (t.cool && this.perk('ice')) c *= .85; if (s.type !== 'wholesale' && this.perk('wholesale')) c *= .92;
      if (!t.stock) c *= 1 - .08 * this.works1(s, 'keep'); if (t.tech && s.type !== 'servers' && this.perk('servers')) c *= .75; if (t.food && this.perk('eggs')) c *= .95; c *= (this.how(s).cost || 1) * (1 + this.smallBuyer() * (1 - this.supOf(s).tie / 4)) * this.supOf(s).rate * (1 + this.haul(s)); c *= (1 - .06 * this.power('buyer')) * this.newCost(s) * this.ownGoods(s);
      for (const m of this.S.mods) if ((m.on === 'all' || m.on === s.id) && m.cost) c *= m.cost; return c;
    }
    openShop(s, loaded) {
      const S = this.S, t = D.TYPES[s.type], T = this.T, owner = S.act.k === 'shop' && S.act.id === s.id;
      const crew = this.staffOf(s), serv = [];
      if (owner) serv.push({ who: 'owner' });
      crew.forEach(p => serv.push({ who: p.id }));
      const shut = S.day < s.closed, wk = this.works(s, S.day) && s.work.shut, idle = this.idle(s, S.day);
      const r = T.shops[s.id] = { open: serv.length > 0 && !shut && !wk && !idle, owner, serv: serv.map(x => ({ ...x, busy: 0, cur: null })), queue: [], arr: [], ai: 0, stock: 0, made: 0, sold: 0, lost: 0, rev: 0, oops: {}, nOops: 0, short: 0, sat: 0, waitSum: 0, soldout: false, why: shut ? 'Shut by city hall' : wk ? 'Closed for works' : idle ? idle : s.staff.length ? 'Closed. Everyone who works here is off.' : 'Closed. Nobody to run it.' };
      if (!r.open) return;
      const slow = loaded ? 1 : this.lateTruck(s), want = this.demand(s, S.day, owner) * slow; r.late = slow < 1 ? 1 : 0;
      const all = Math.max(0, Math.round(want * (0.9 + this.rnd() * 0.2))), G = r.g = this.group(all), n = Math.round(all / G);
      for (let i = 0; i < n; i++) { const u = this.rnd(); const pk = this.rnd() < 0.45 ? 0 : { early: [.02, .5], noon: [.3, .42], late: [.48, .52] }[t.peak] || [.31, .62]; r.arr.push(LAST_ARRIVAL * (pk ? pk[0] + u * pk[1] : u)); }
      r.arr.sort((a, b) => a - b);
      if (t.stock) {
        let b = s.batch;
        if (s.auto) { const err = [0.16, 0.12, 0.09, 0.05, 0.04][this.books(s)]; b = Math.round(this.served(s, want / this.deaf(s, S.day), serv.length) * (1.13 + .13 * this.works1(s, 'more')) * (1 + .05 * this.works1(s, 'keep')) * (1 + (this.rnd() * 2 - 1) * err) * this.leanOf(s)); s.batch = b; }
        const c = this.unitCost(s);
        const part = this.firstPart ? this.firstPart(s) : 1, can = this.supCash ? this.supCash(s) : S.cash; if (can < b * part * c) { const all = b; b = Math.max(Math.round(want * 0.75), Math.floor(Math.max(0, can) / c / part)); if (b < all) r.poor = all; }
        if (s.missing.supply && this.rnd() < 0.2) { b = Math.round(b * 0.55); this.say(t.name + ': the delivery came up short.', 'bad'); }
        if (part < 1) { r.plan = b; b = Math.max(Math.round(b * part), Math.min(b, s.left || 0)); } const old = Math.min(b, s.left || 0); r.stock = r.made = b; r.old = old; this.buy((b - old) * c); r.costs = (b - old) * c;
      } else { r.stock = r.made = 1e9; r.costs = 0; }
      // seconds per customer so one able person can just keep up with an ordinary day
      r.price = this.promoPrice(s, S.day); // the price tag stays for the whole day: people came for this one
      r.svc = this.svc(s) * this.hurry(s) * G; // on a big day you move faster
    }
    buy(amt) { if (this.S.tab && !this.S.tab.cut) { this.S.tab.owe += amt; this.note('supplies', -amt); this.note('ontab', amt); } else this.book('supplies', -amt); }

    // paths: distance from every walkable cell to a goal cell
    goal(id) {
      const L = D.LOTS[id] || D.PLACES[id];
      const cx = L.x + L.w / 2, cy = L.y + L.d / 2;
      if (L.face === 'y') return [Math.floor(cx), Math.round(L.y + L.d)];
      if (L.face === 'x') return [Math.round(L.x + L.w), Math.floor(cy)];
      let best = null, bd = 1e9;
      for (let x = 0; x < D.N; x++) for (let y = 0; y < D.N; y++) if (D.walkable(x, y)) { const d = Math.hypot(x + .5 - cx, y + .5 - cy) - (x + y) * .02; if (d < bd) { bd = d; best = [x, y]; } }
      return best;
    }
    field(id) {
      if (this.fields[id]) return this.fields[id];
      const N = D.N, f = new Int16Array(N * N).fill(-1), g = this.goal(id), q = [g]; f[g[1] * N + g[0]] = 0;
      for (let i = 0; i < q.length; i++) { const [x, y] = q[i], d = f[y * N + x]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (D.walkable(X, Y) && f[Y * N + X] < 0) { f[Y * N + X] = d + 1; q.push([X, Y]); } } }
      const starts = q.filter(([x, y]) => f[y * N + x] >= 7 && f[y * N + x] <= 13);
      return (this.fields[id] = { f, g, starts });
    }
    follow(w, F, dt, back) { // step along the field; returns distance left
      const N = D.N; let cx = Math.floor(w.x), cy = Math.floor(w.y);
      const here = D.inTown(cx, cy) ? F.f[cy * N + cx] : 99;
      if (w.tx === undefined || (Math.abs(w.x - w.tx) < .06 && Math.abs(w.y - w.ty) < .06)) {
        let best = here, bx = cx, by = cy;
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (const [a, b] of dirs) { const X = cx + a, Y = cy + b; if (!D.walkable(X, Y)) continue; const v = F.f[Y * N + X]; if (back ? v > best || (v === best && bx === cx && by === cy) : v < best) { best = v; bx = X; by = Y; } }
        w.tx = bx + .5 + w.ox; w.ty = by + .5 + w.oy;
      }
      this.move(w, w.tx, w.ty, dt); return here;
    }
    move(w, tx, ty, dt) {
      const dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy), s = w.sp * dt;
      w.moving = d > .03; if (d > .01) w.left = dx - dy < 0;
      if (d <= s) { w.x = tx; w.y = ty; } else { w.x += dx / d * s; w.y += dy / d * s; }
    }
    slot(id, i) { const L = D.LOTS[id], k = -.45 + (i % 9) * .62 - (i > 8 ? .3 : 0), o = Math.floor(i / 9) * .6; return L.face === 'y' ? [L.x + L.w / 2 + k, L.y + L.d + .45 + o] : [L.x + L.w + .45 + o, L.y + L.d / 2 + k]; }

    tick(dt) {
      const S = this.S, T = this.T;
      if (S.events.length) return;
      S.t += dt;
      if (S.evening) { S.t = Math.min(S.t, 2.4); return; }
      if (S.phase === 'night') { if (S.t >= NIGHT) { S.day++; this.startDay(); } return; }
      if (!T.acted && S.t > 26) { T.acted = true; this.midday(); }
      for (const s of S.shops) this.runShop(s, dt);
      for (let i = T.walkers.length - 1; i >= 0; i--) {
        const w = T.walkers[i]; w.age += dt;
        if (w.st === 'go') {
          const r = T.shops[w.shop];
          if (this.follow(w, this.field(w.shop), dt) <= 1) { if (r.queue.length > (this.works1(this.shop(w.shop), 'nice') ? 9 : 7)) { this.leave(w, 'long'); } else { w.st = 'q'; w.wait = 0; r.queue.push(w); } }
        } else if (w.st === 'out') { w.life -= dt; this.follow(w, this.field(w.shop), dt, true); if (w.life <= 0) T.walkers.splice(i, 1); }
      }
      if (S.t >= DAY) this.endDay();
    }
    leave(w, why) {
      const r = this.T.shops[w.shop], s = this.shop(w.shop); w.st = 'out'; w.life = 4 + w.age % 1; w.tx = undefined; w.mood = why ? 'bad' : 'good'; w.why = why || '';
      if (why) { const n = r.g || 1; r.lost += n; s.rep = clamp(s.rep - .12, 3, 100); r.oops[why] = (r.oops[why] || 0) + n; }
    }
    runShop(s, dt) {
      const S = this.S, T = this.T, r = T.shops[s.id]; if (!r || !r.open) return;
      const F = this.field(s.id);
      while (r.ai < r.arr.length && r.arr[r.ai] <= S.t + 1) {
        r.ai++;
        if (r.stock <= 0) { if (this.rnd() < .5) { const g = r.g || 1; r.lost += g; r.oops.soldout = (r.oops.soldout || 0) + g; continue; } }
        const c = this.pick(F.starts);
        const ox = (this.rnd() - .5) * .5, oy = (this.rnd() - .5) * .5;
        T.walkers.push({ x: c[0] + .5 + ox, y: c[1] + .5 + oy, ox, oy, st: 'go', shop: s.id, sp: 2.3 + this.rnd() * .7, age: 0, look: Math.floor(this.rnd() * 12), mood: '' }); if (T.guest) this.sendGuest(s, r, T.walkers[T.walkers.length - 1]);
      }
      const n = r.serv.length;
      r.queue.forEach((w, i) => { const p = this.slot(s.id, i + n - r.serv.filter(v => !v.cur).length); w.wait += dt; w.sp = 3; this.move(w, p[0], p[1], dt); });
      for (let i = r.queue.length - 1; i >= 0; i--) if (r.queue[i].wait > 9.5 + 3 * this.works1(s, 'nice')) this.leave(r.queue.splice(i, 1)[0], 'long');
      r.serv.forEach((v, i) => {
        if (v.cur) {
          const p = this.slot(s.id, i); this.move(v.cur, p[0], p[1], dt); v.busy -= dt;
          if (v.busy <= 0) { this.sell(s, r, v); v.cur = null; }
        } else if (r.queue.length && !this.pre) { v.cur = r.queue.shift(); v.cur.st = 'srv'; v.busy = r.svc * this.pace(v.who) * (s.asking && r.owner ? 1.12 : 1); v.len = v.busy; }
      });
    }
    pace(who) { if (who === 'owner') return this.S.health < 35 ? 1.35 : 1; const p = this.S.staff[who]; return lerp(1.85, 1.02, p.trained) * (1.14 - p.skill * .2) * (p.keen > this.S.day ? .93 : 1); }
    mentor(s, r, p) { return r.owner || !!this.managerOf(s.id) || this.staffOf(s).some(q => q !== p && q.trained > .85 && q.days > 14); }
    sell(s, r, v) {
      const S = this.S, t = D.TYPES[s.type], w = v.cur;
      if (r.stock <= 0) { r.soldout = true; this.leave(w, 'soldout'); return; }
      const own = v.who === 'owner', p = own ? null : S.staff[v.who];
      const tag = r.price || s.price, price = r.sale || tag; let amt = Math.round(price * (this.rnd() < (own ? .12 : Math.max(0, p.skill - .45) * .32) + this.works1(s, 'more') * .14 ? 2 : 1)) * (r.g || 1), sat = 0.8 + (own ? .12 : (p.skill - .5) * .3);
      sat -= clamp((w.wait - 2.5) * .06, 0, .4); sat -= clamp((tag / this.fair(s) - 1.1) * 1.1, 0, .5); if (s.missing.fitout) sat -= .22; sat += this.works1(s, 'nice') * .06; sat += (this.how(s).sat || 0) - this.smell(s);
      const X = s.menu ? this.menuSale(s, r, r.g || 1) : null; if (X && X.only) amt = 0; // they came for something else on the menu
      { const n = Math.round(amt / price); r.stock -= Math.min(r.stock, n); r.units = (r.units || 0) + (r.sale ? 0 : n); } r.sold += r.g || 1;
      const base = amt; if (X) { amt += X.amt; this.buy(X.cost); r.costs = (r.costs || 0) + X.cost; } let bad = 0;
      if (p) { bad = .004 + .17 * Math.pow(1 - p.trained, 1.3) * (1.25 - p.skill * .5); if (this.mentor(s, r, p)) bad *= .12; else if (S.office.trainer) bad *= .5; } else if (S.health < 25) bad = .02; bad *= (this.how(s).bad || 1) * this.newBad(s);
      let kind = '';
      if (this.rnd() < bad) {
        kind = this.pick(['change', 'wrong', 'spill']); if (kind === 'change' && p && p.calc > S.day && this.rnd() < .6) kind = ''; } if (kind) { sat = .05; r.nOops++; if (p) { r.by = r.by || {}; r.by[p.name] = (r.by[p.name] || 0) + 1; } r.oops[kind] = (r.oops[kind] || 0) + 1;
        if (kind === 'change') { const x = Math.min(amt, Math.round(this.pick([20, 50, 100]) * Math.max(1, t.price / 90)) * (r.g || 1)); r.short += x; if (p) { p.short += x; p.slip = (p.slip || 0) + x; this.tab1(r, p).c += x; } this.book('mistakes', -x); }
        if (kind === 'wrong') { const back = S.office.care ? amt / 2 : amt; this.book('refund', -back); r.refund = (r.refund || 0) + back; }
        if (kind === 'spill' && t.stock) { r.stock = Math.max(0, r.stock - 5); r.spilled = S.t; }
      }
      const later = s.creditDays && !this.inCash(s) ? (t.creditShare || 1) : 0;
      if (later && this.rnd() < later) { s.owed += amt; this.note('sales', amt); this.note('later', -amt); } else this.book('sales', amt);
      r.rev += amt; if (!t.stock) { const c = this.unitCost(s) * base / tag; this.buy(c); r.costs += c; }
      if (p) { p.sales += amt; this.tab1(r, p).s += amt; }
      r.sat += sat; r.waitSum += w.wait; s.rep = clamp(s.rep + (sat * 100 - s.rep) * .0032, 3, 100);
      if (w.wait > 6) r.oops.wait = (r.oops.wait || 0) + 1; if (tag > this.fair(s) * 1.2) r.oops.price = (r.oops.price || 0) + 1;
      if (this.T.fx.length < 40) this.T.fx.push({ d: D.LOTS[s.id].dist, x: w.x, y: w.y, t: 0, txt: kind ? { change: 'Wrong change', wrong: 'Wrong order', spill: 'Spill!' }[kind] : '+' + amt, bad: !!kind, shop: s.id, amt: kind ? 0 : amt });
      this.leave(w); w.cup = !kind; if (kind) w.mood = 'bad';
    }
    midday() { // the owner's errand happens
      const S = this.S, a = S.act;
      if (a.k === 'meet') {
        const d = S.deals[a.id], def = D.DEALS[a.id]; if (d.state !== 'open') return;
        d.met++; d.known = d.met;
        if (d.met >= def.meets) S.events.push({ type: 'terms', id: a.id, scene: true });
        else { d.next = S.day + 2; d.until = S.day + 9; S.events.push({ type: 'met', id: a.id, fact: def.facts[d.met - 1], left: def.meets - d.met }); }
      }
      if (a.k === 'step') {
        const d = S.deals[a.id]; d.steps[a.st] = true; const s = this.shop(a.id); if (s) delete s.missing[a.st];
        this.say({ lot: 'You walked the block and picked the busy corner.', supply: 'You agreed a fair price with a supplier.', permit: 'City hall stamped your permit.' }[a.st], 'good'); if (!((S.deals[a.id].ways || {})[a.st])) S.events.push({ type: 'step', id: a.id, st: a.st });
      }
      if (a.k === 'errand') { const e = S.errands.find(x => x.id === a.id); if (e) { S.errands = S.errands.filter(x => x !== e); this.apply(e.ok); } }
      if (a.k === 'bank') { S.bankOk = S.day + 10; this.say('The bank has your records. They will answer in 10 days.', 'good'); }
    }
    endDay() {
      const S = this.S, T = this.T, A = S.act; let calls = 0, worst = null;
      for (const s of S.shops) {
        const r = T.shops[s.id], t = D.TYPES[s.type], crew = this.staffOf(s).filter(p => p.hired !== S.day || r.serv.some(v => v.who === p.id)); let costs = 0; // who was hired today starts, and is paid, tomorrow
        r.serv.forEach(v => { if (v.cur) this.leave(v.cur); }); r.queue = [];
        if (s.id === 'stand' || S.day > s.opened) { const rent = this.rentOf(s); costs += rent; if (rent) this.book('rent', -rent); }
        if (r.open) {
          let stolen = 0, cash = 0; const got = {};
          for (const p of crew) {
            this.earn(p); costs += p.wage; p.days++; p.sinceBonus = (p.sinceBonus === undefined ? p.days - 1 : p.sinceBonus) + 1;
            const m = this.mentor(s, r, p);
            if (m) p.beside++; else p.alone++; r.crew = crew.length + (r.owner ? 1 : 0); this.logDay(s, r, p, m);
            p.trained = clamp(p.trained + p.learn * (S.office.trainer ? 1.3 + this.power('trainer') * .5 : 1) * (m ? .15 : .045) * (this.seniorHere(s, p) ? 1.33 : 1) * (1 + .15 * Math.min(2, this.kin(s.type))), 0, 1);
            { const x = this.steal(s, r, p); stolen += x; got[p.id] = x; if (x && p.trick === 'till') cash += x; }
          }
          if (stolen) { S.stolen = (S.stolen || 0) + stolen; crew.forEach(p => { if (!s.drawer) p.short += Math.round(cash / crew.length); if (!p.honest && got[p.id]) { p.took = (p.took || 0) + got[p.id]; if (s.cam && !p.caught && this.rnd() < (this.guarded(s) ? .08 : .03)) { p.caught = true; p.seen = p.trick; this.say(p.name + ' put money in a pocket, and somebody was looking at the camera screen.', 'bad'); if (this.caughtBy) this.caughtBy(p, s, `The camera at the ${this.called(s)} saw it.`); } } }); }
          if (!r.owner && r.nOops > calls && !this.managerOf(s.id) && !this.seniorOf(s.id) && !this.has('phone')) { calls = r.nOops; worst = crew.find(p => r.by && p.name === Object.keys(r.by).sort((a, b) => r.by[b] - r.by[a])[0]) || crew[0]; }
          this.reviews(s, r);
          if (s.missing.permit && this.rnd() < .13) { s.closed = S.day + 3; this.book('fines', -3000); this.say('City hall shut the ' + t.name.toLowerCase() + ' for 2 days and fined you ₱3,000.', 'bad'); }
        }
        else if (this.works(s, S.day) && !this.idle(s, S.day)) for (const p of crew) { this.earn(p); costs += p.wage; } // people are still paid while the builders are in
        if (s.asking && r.owner && r.sold > 4) { delete s.asking; this.learn(s, 'ask'); this.say(S.flow ? 'Customers told you what feels fair. See Price in your shop.' : 'Customers told you what they think of your price. See Research in your shop.', 'good'); S.events.push({ type: 'found', id: s.id, k: 'ask' }); }
        if (s.creditDays && S.day >= s.payDay && s.owed > 0) { S.cash += s.owed; this.note('got', s.owed); { const m = `${t.payer} finally paid ₱${Math.round(s.owed).toLocaleString('en-US')}.`; if (S.guide && s.owed > 2000 && (S.paidIn = (S.paidIn || 0) + 1) < 3) S.events.push({ type: 'note', t: m, x: `Two weeks of work at the ${t.name.toLowerCase()}, all at once. You bought the supplies and paid the people long before this.`, cheer: true }); else this.say(m, 'good'); } s.owed = 0; s.payDay = S.day + s.creditDays; }
        r.costs = (r.costs || 0) + this.menuNight(s, r); const profit = r.rev - (r.costs || 0) - costs - r.short - (r.refund || 0); s.weekProfit += profit;
        s.hist.push({ day: S.day, price: r.price || s.price, rev: r.rev, sold: r.sold, lost: r.lost, made: t.stock ? r.made : 0, want: (r.units || 0) + r.lost, units: r.units || 0, left: t.stock ? r.stock : 0, short: r.short, oops: r.nOops, owner: r.owner, open: r.open, profit, why: { ...r.oops }, by: r.by ? Object.keys(r.by).sort((a, b) => r.by[b] - r.by[a])[0] : '', rep: Math.round(s.rep), who: crew.map(p => p.name), sup: Math.round(r.costs || 0), rent: this.rentOf(s), wage: r.open ? crew.reduce((a, p) => a + p.wage, 0) : 0, refund: r.refund || 0, hi: r.hi || 0, late: r.late || 0, ...(r.poor ? { poor: Math.round(r.poor) } : {}), ...(r.noon ? { noon: r.noon } : {}), ...(r.cheap ? { cheap: r.cheap } : {}), off: r.open ? '' : this.idle(s, S.day) ? 'idle' : this.works(s, S.day) ? 'works' : 'nobody' }); if (s.hist.length > 60) s.hist.shift();
        { const c = this.wear(s, r) + this.nightCosts(s, r) + this.growNight(s), h = s.hist[s.hist.length - 1]; this.menuPage(r, h); this.closeBook(s, r, crew, h); h.fresh = Math.round(this.newLoss(s, h)); h.loose = this.loose(s); this.tradeNight(s, r); this.learnNight(s, r, h); h.profit -= c; s.weekProfit -= c; this.promoNight(s, r, h); this.upNight(s, h); }
        if (this.dow(S.day) === 6) { if (s.share && s.weekProfit > 0) { const c = Math.round(s.weekProfit * this.shareOf(s)); this.book('share', -c); s.lastShare = c; } s.lastWeek = s.weekProfit; s.weekProfit = 0; }
      }
      if (this.weather(S.day) === 'storm') this.storm();
      for (const d in S.managers) { // managers are paid like everyone else
        const p = S.staff[S.managers[d]]; if (!p) continue; this.earn(p); p.days++; p.sinceBonus = (p.sinceBonus || 0) + 1; p.skill = Math.min(1, p.skill + .001);
      }
      this.thieves(); this.graftDay(); { const n = this.mixCost(); if (n) this.book('mix', -n); } this.creditNight(); this.bossNight(); if (S.vans) this.book('haul', -S.vans * this.vanDay()); { const n = this.parking(); if (n) this.book('lots', n); }
      this.officeNight();
      if (S.ewallet) this.book('other', -Math.round((this.today().sales || 0) * .35 * .02));
      this.jarNight(); if (S.day >= S.taxDay) { const due = this.taxDue(); const q = this.taxParts(), pg = this.taxPage(), earned = S.qProfit - due; this.book('tax', -due); S.taxDay = S.day + 84; S.qSales = 0; S.qProfit = 0; S.events.push({ type: 'tax', amt: due, profit: Math.round(q.profit), sloppy: this.recs() < 2, base: Math.round(pg.sales), rate: pg.rate, fromSales: pg.fromSales, prate: pg.prate, fromProfit: pg.fromProfit, extra: pg.extra }); this.quarter(earned); }
      this.book('home', -this.living()); this.againNight();
      if (S.payLate ? S.day >= S.payLate.day : D.isPayday(S.day)) this.payTime();
      this.payLoans();
      // health
      let h = D.LIVING[S.living].body - (this.helped('sister') ? 1.5 : 0) + { shop: A.k === 'shop' && this.shop(A.id) && !this.staffOf(this.shop(A.id)).length ? -7 : -4, meet: -7, step: -6, bank: -6, errand: -6, rest: 26 }[A.k];
      for (const x of D.HOME) if (S.home[x.id]) h += (x.daily || 0) + (A.k === 'rest' ? x.rest || 0 : 0);
      if (this.has('bike') && A.k !== 'shop' && A.k !== 'rest') h += 3; if (A.k !== 'rest' && this.dist(this.placeOf(A)) !== 'old' && !this.has('bike')) h -= 2;
      if (A.k === 'rest' && calls >= 3 && worst) { h = 11; this.say(worst.name + ' called you ' + Math.min(6, calls) + ' times. You hardly rested.', 'bad'); }
      h -= Math.max(0, S.shops.filter(s => !s.staff.length && !this.managerOf(s.id)).length - 1) * 1.5; if (S.cash < 0) h -= 2;
      S.health = clamp(S.health + h, 0, 100);
      if (S.sick > 0) { S.sick--; if (!S.sick) { S.health = Math.max(S.health, 45); this.say('You are back on your feet.', 'good'); } }
      else if (S.health <= 4) { S.sick = S.flow ? 3 : 2; const c = S.flow ? this.doctor() : 0; if (c) this.book('home', -c); S.events.push({ type: 'sick', days: S.sick, c }); }
      this.people();
      // the real goal: a week off that pays for itself
      this.stakeNight(); this.seasonNight();
      const L = this.today(), p = Sim.profit(L); S.qProfit += p - (L.tax || 0); this.ownerNight(p - (L.tax || 0));
      if (A.k === 'rest' && !S.sick) { S.free++; S.freeSum = (S.freeSum || 0) + p; } else { S.free = 0; S.freeSum = 0; }
      if (S.freeSum > 0) { S.bestFree = S.bestFree || {}; S.bestFree[S.ch] = Math.max(S.bestFree[S.ch] || 0, S.free); }
      if (S.flow) this.jarSave(); S.broke = S.cash < -this.limit() ? S.broke + 1 : 0; if (S.broke === 1) this.say('You owe everyone. Get back above −₱' + this.limit().toLocaleString('en-US') + ' within 5 days or ' + (S.life ? 'your one life is over.' : 'you lose ' + (this.reach() ? 'shops.' : 'the new shops.')), 'bad'); if (S.broke >= 5 && !(this.lastThings() && S.cash >= -this.limit() && !(S.broke = 0))) this.fall();
      S.evening = S.stop === 'day' || (S.stop === 'week' && this.dow(S.day) === 6);
      this.guideNight(); this.openedNight(); this.funNight(); this.bigMoments(p); this.dueNight(); T.walkers = []; S.phase = 'night'; S.t = 0;
    }
    goOn() { this.S.evening = false; this.S.t = Math.max(this.S.t, NIGHT - 2); } // the player is done with the evening
    storm() {
      const S = this.S, safe = S.boarded === S.day; let bill = 0;
      for (const s of S.shops) if (this.rnd() < .6) bill += (D.TYPES[s.type].style === 'energy' ? 2 : 1) * Math.max(1200, this.big(s) * (.015 + this.rnd() * .035));
      bill = Math.round(bill * (safe ? .2 : 1)); const paid = S.insured ? Math.round(bill * .75) : 0;
      this.shock('food', .13, 'The typhoon flattened the fields', true); this.shock('build', .08, 'Everyone repairs roofs after the typhoon', true); if (bill) this.book('repair', -(bill - paid)); S.events.push({ type: 'after', bill, paid, safe });
    }
    reviews(s, r) {
      const k = Object.entries(r.oops).filter(e => D.REVIEWS[e[0] === 'long' ? 'wait' : e[0]]).sort((a, b) => b[1] - a[1])[0], avg = r.sold ? r.sat / r.sold : .5;
      const add = (stars, key) => { s.reviews.unshift({ day: this.S.day, stars, text: this.pick(D.REVIEWS[key]) }); s.reviews.length = Math.min(12, s.reviews.length); };
      if (k && k[1] >= 2 && this.rnd() < .75) add(k[0] === 'price' ? 3 : k[1] > 5 ? 1 : 2, k[0] === 'long' ? 'wait' : k[0]);
      if (this.rnd() < .5) avg > .78 ? add(5, r.owner && this.rnd() < .5 ? 'owner' : 'good') : add(avg > .6 ? 4 : 3, 'ok');
    }
    people() {
      const S = this.S; this.advances(); this.leaveAsk(); this.officeAsk();
      for (const p of Object.values(S.staff)) {
        if (p.away && p.away <= S.day) p.away = 0;
        if (p.quit) { p.quit--; if (!p.quit) { this.remove(p.id); this.say(p.name + ' worked a last day and left.'); } continue; }
        const w = this.where(p.id); let boss = !p.manager && w && this.managerOf(w.id); if (!boss || boss === p) boss = S.office.hr;
        if (p.days > 18 && S.day - p.asked > (this.dkOn() && (p.head || p.manager) ? 60 : 28) && this.rnd() < (.025 + p.skill * p.trained * .035 + p.ambition * .02) * (1 - (p.loyal || 0) * .28)) {
          p.asked = S.day; const top = this.market(p), rival = Math.min(top, Math.round(p.wage * (1.12 + this.rnd() * .28) / 10) * 10);
          if (rival < p.wage * 1.05) continue; // already paid what the town pays
          const need = rival * (.93 + this.rnd() * .16 - (p.loyal || 0) * .03);
          if (boss && this.dkOn()) { S.events.push({ type: 'resign', id: p.id, rival, need, round: 0 }); continue; } // whoever runs the shop talks to them first: handle.js
          if (boss) { if (this.rnd() < .45 + boss.skill * .5) { this.raise(p.id, Math.round(need / 10) * 10); this.say(boss.name + ' talked ' + p.name + ' into staying for ₱' + p.wage + ' a day.'); } else { p.quit = 3; this.say(p.name + ' is leaving. ' + boss.name + ' could not change their mind.', 'bad'); } continue; }
          S.events.push({ type: 'resign', id: p.id, rival, need, round: 0 }); return;
        }
      }
    }
    // ---- salaries --------------------------------------------------------
    // Wages are a cost on the day they are worked, but the cash only leaves on payday.
    living(k) { const L = D.LIVING[k === undefined ? this.S.living : k]; return Math.round(L.parts.reduce((a, x) => a + x[1], 0) * this.prices() * this.standing() * (this.helped('sister') ? .5 : 1) / 10) * 10; }
    standing() { const n = this.S.shops.length; return [1, 1.6, 3.5, 9, 22][Math.min(this.reach(), n < 3 ? 0 : n < 6 ? 1 : n < 11 ? 2 : n < 16 ? 3 : 4)]; } // the better you do, the more people expect of you. It falls again when you do
    prices() { return 1 + Math.min(20, Math.floor((this.S.day - 1) / 56)) * .07; } // everything costs a little more every 8 weeks
    payees() { return Object.values(this.S.staff).concat(this.crew().map(x => x.p)); }
    earn(p) { this.note('wages', -p.wage); this.note('kept', p.wage); p.due = (p.due || 0) + p.wage; p.shifts = (p.shifts || 0) + 1; }
    slip(p) { const due = p.due || 0, cut = Math.min(p.adv || 0, due); return { due, cut, net: due - cut, left: (p.adv || 0) - cut }; }
    payroll() { return this.payees().reduce((a, p) => a + this.slip(p).net, 0); }
    nextPay() { let d = this.S.day; if (this.S.events.some(e => e.type === 'payday')) return d; if (this.S.payLate && this.S.payLate.day >= d) return this.S.payLate.day; if (this.S.phase === 'night') d++; while (!D.isPayday(d)) d++; return d; }
    payGuess(last = this.nextPay()) { // if everyone works every day their shop is open until then
      const S = this.S, office = this.crew().reduce((a, x) => a + x.p.wage, 0); let n = this.payroll();
      for (let d = S.day + (S.phase === 'night' ? 1 : 0); d <= last; d++) { for (const s of S.shops) if (!this.idle(s, d)) for (const p of this.staffOn(s, d)) n += p.wage; for (const k in S.managers) if (S.staff[S.managers[k]]) n += S.staff[S.managers[k]].wage; n += office; }
      return n;
    }
    payTime() {
      const S = this.S, need = this.payroll(), late = !!S.payLate; delete S.payLate; if (!this.payees().some(p => p.due)) return; if (!late) { S.payDays++; if (S.cash >= need) S.payRow = 0; }
      if (S.cash >= need && (S.payAuto || S.office.hr || S.stop !== 'day' || S.flow) && S.payDays > 1 && !this.hdSign()) { const n = this.payees().filter(p => p.due).length; this.payStaff(1); if (!this.hdPaid(n, need)) this.say('Payday. You paid your people ₱' + need.toLocaleString('en-US') + '.'); return; }
      S.events.push(late ? { type: 'payday', late: 1 } : { type: 'payday' }); // late: the day you promised
    }
    warm(p, n) { p.loyal = clamp((p.loyal || 0) + n, -2, 3); } // the relationship: from -2 to 3. It decides who stays. It says nothing about who steals
    bond(p) { const l = p.loyal || 0; return l >= 2 ? 4 : l >= .9 ? 3 : l > -.6 ? 2 : l > -1.3 ? 1 : 0; }
    payStaff(part, held, broke) { // broke: you promised this day, and still somebody waits. 1 pays in full. Less than that, or a name on the held list, is remembered.
      const S = this.S; let out = 0; if (part === 1 && !held) delete S.payLate;
      for (const p of this.payees()) {
        const x = this.slip(p), k = held && held.includes(p.id) ? 0 : part; if (!x.due) continue; const pay = Math.round(x.net * k); out += pay; S.cash -= pay; this.note('paid', -pay); p.adv = x.left; p.due = x.net - pay;
        if (p.due > 0) { if (broke) this.warm(p, -.3); this.short(p, k, held); } else { p.shifts = 0; if (p.put) delete p.put; else if (!p.late && (p.loyal || 0) < 1.2) this.warm(p, .12); p.late = 0; }
      }
      return out;
    }
    short(p, k, held) { // someone did not get all of their pay
      const S = this.S, other = held && held.length < this.payees().length; p.late = (p.late || 0) + 1; p.lateN = (p.lateN || 0) + 1; this.warm(p, (k > 0 ? -.5 : -1) - (other ? .3 : 0) - (p.late - 1) * .3); // worse if others were paid
      if (p.quit || !S.staff[p.id]) return;
      if (p.late > 2) { const fine = 5000; this.book('fines', -fine); this.say(p.name + ' went to the labour office. You must pay everything owed, and a fine of ₱5,000.', 'bad'); this.remove(p.id); }
      else if (this.rnd() < clamp((k > 0 ? .08 : .18) * p.late * (1 - (p.loyal || 0) * .3), 0, .8)) { p.quit = 3; this.say(p.name + ' found work that pays on time, and is leaving.', 'bad'); }
    }
    bonus(id) { const S = this.S, p = S.staff[id]; if (!p || S.cash < p.wage || S.day - (p.gift || -99) < 14) return false; this.book('wages', -p.wage); p.gift = S.day; this.warm(p, .5); return true; }
    settle(p) { // the last pay, less any advance. An advance bigger than that is lost.
      if (!p) return; if (p.sev) { this.book('wages', -p.sev); p.sev = 0; } const x = this.slip(p); this.S.cash -= x.net; this.note('paid', -x.net); if (x.left > 0) { this.note('mistakes', -x.left); this.say(p.name + ' left owing you ₱' + x.left.toLocaleString('en-US') + ' in advances.', 'bad'); } p.due = p.adv = 0;
    }
    lend(p, amt) { const S = this.S; S.cash -= amt; this.note('loanOut', -amt); p.adv = (p.adv || 0) + amt; p.lent = (p.lent || 0) + amt; }
    advances() { // someone may need money before payday
      const S = this.S, P = Object.values(S.staff).filter(p => !p.quit && !(p.away > S.day));
      for (const p of P) if ((p.adv || 0) > (p.due || 0) + p.wage && !p.honest && this.rnd() < .03) { this.say(p.name + ' did not come in today, and does not answer the phone.', 'bad'); this.remove(p.id); return; }
      if (D.isPayday(S.day) || S.day < (S.nextAsk || 9) || S.events.some(e => e.type === 'advance')) return;
      const c = P.filter(p => p.days > 5 && !p.adv && S.day - (p.askedAdv || -99) > 24); if (!c.length || this.rnd() > .16 + Math.min(.2, c.length * .02)) return;
      const p = this.pick(c), [n, serious, why] = this.pick(D.ADVANCES), amt = Math.round(p.wage * n / 100) * 100; p.askedAdv = S.day; p.asks = (p.asks || 0) + 1; S.nextAsk = S.day + 6 + Math.floor(this.rnd() * 8);
      const rule = S.office.hr && S.lendRule === 'ask' && !this.dkOn() ? 'some' : S.lendRule;
      if (rule === 'ask') { S.events.push({ type: 'advance', id: p.id, amt, serious, why }); return; }
      const give = rule === 'some' ? Math.min(amt, p.wage * 3) : 0; if (give && S.cash > give) { this.lend(p, give); p.loyal = clamp((p.loyal || 0) + .3, -2, 3); this.say(p.name + ' took an advance of ₱' + give.toLocaleString('en-US') + '.'); } else p.loyal = clamp((p.loyal || 0) - (serious ? .5 : .2), -2, 3);
    }
    replyAdvance(e, part) { // 1 all of it, .5 half, 0 no
      const S = this.S, p = S.staff[e.id], amt = Math.round(e.amt * part / 100) * 100; if (p && amt && S.cash < amt) return false; S.events = S.events.filter(x => x !== e); if (!p) return true;
      if (amt) this.lend(p, amt); p.loyal = clamp((p.loyal || 0) + (part === 1 ? .8 : part ? .2 : e.serious ? -.9 : -.3), -2, 3);
      if (part === 1 && this.rnd() < .3) S.nextAsk = S.day + 2; // word gets around
      return true;
    }
    market(p) { return Math.round((560 + p.skill * 380 + Math.min(12, this.S.shops.length) * 15 + this.reach() * 40 + (p.manager ? 500 : p.head ? 220 : p.senior ? 90 : 0)) / 10) * 10; }
    where(id) { return this.S.shops.find(s => s.staff.includes(id)); }
    remove(id) {
      this.S.events = this.S.events.filter(e => !(['resign', 'envy', 'advance', 'leave', 'graft', 'tip'].includes(e.type) && e.id === id)); // nobody left to answer
      const S = this.S, was = this.where(id), P = S.staff[id]; if (!P) return;
      if (P.manager) delete S.managers[P.manager];
      if (was && D.TYPES[was.type].loyal && P.alone + P.beside > 40) { was.rep = clamp(was.rep - 9, 3, 100); this.say('Some regulars of the ' + D.TYPES[was.type].name.toLowerCase() + ' left with ' + P.name + '.', 'bad'); }
      for (const s of S.shops) {
        s.staff = s.staff.filter(x => x !== id);
        const r = this.T.shops[s.id], v = r && r.serv.find(q => q.who === id); if (!v) continue;
        r.serv = r.serv.filter(q => q !== v); // the customer they were serving goes back to the front
        if (v.cur) { v.cur.st = 'q'; r.queue.unshift(v.cur); }
        if (S.phase === 'day') this.earn(P);
        if (!r.serv.length) { r.arr = r.arr.slice(0, r.ai); while (r.queue.length) this.leave(r.queue.pop(), 'long'); }
      }
      this.settle(P); delete S.staff[id];
    }
    hire(id, shopId, by) {
      const S = this.S, p = S.pool.find(x => x.id === id), s = this.shop(shopId); if (!p || !s || s.staff.length >= this.slotsOf(s)) return false;
      S.pool = S.pool.filter(x => x !== p); p.hired = S.day; S.staff[p.id] = p; s.staff.push(p.id); delete p.talk; this.dayOff(p, s); this.say(by ? by + ' hired ' + p.name + ' for the ' + this.called(s) + '.'   : `${p.name} starts tomorrow, and is free on ${['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'][p.wd]}.`, by ? 'info' : 'good'); return true;
    }
    transfer(id, shopId) { const s = this.shop(shopId); if (!s || s.staff.includes(id) || s.staff.length >= this.slotsOf(s)) return false; for (const q of this.S.shops) q.staff = q.staff.filter(x => x !== id); s.staff.push(id); delete this.S.staff[id].head; delete this.S.staff[id].senior; this.dayOff(this.S.staff[id], s); return true; }
    raise(id, wage) { const p = this.S.staff[id]; if (wage > p.wage) this.warm(p, Math.min(.6, (wage - p.wage) / p.wage * 3)); p.wage = wage; p.asked = this.S.day; }
    offer(ev, wage) { // counteroffer; returns the answer
      const S = this.S, p = S.staff[ev.id];
      if (wage >= ev.need) {
        this.raise(p.id, wage); S.events.shift();
        const others = Object.values(S.staff).filter(q => q !== p && !q.quit && q.wage < wage - 40);
        if (others.length && this.rnd() < .4) { const q = this.pick(others); q.asked = S.day; S.events.push({ type: 'envy', id: q.id, because: p.name, want: Math.round((q.wage + (wage - q.wage) * .6) / 10) * 10 }); }
        return 'stay';
      }
      if (ev.round) { this.letGo(ev); return 'gone'; } ev.round = 1; return 'think';
    }
    letGo(ev) { const p = this.S.staff[ev.id]; if (p) p.quit = 3; this.S.events.shift(); }
    envy(ev, yes) { const p = this.S.staff[ev.id]; this.S.events.shift(); if (yes) this.raise(p.id, ev.want); else if (this.rnd() < .35) { p.quit = 3; this.say(p.name + ' gave notice.', 'bad'); } else p.learn *= .8; }

    spy(s) { // a day spent looking at what others charge
      const id = 'rivals-' + s.id, S = this.S; if (S.errands.some(e => e.id === id)) return false; S.errands.push({ id, label: 'Check other prices for the ' + this.called(s), short: 'Prices', lot: s.id, from: S.day + 1, until: S.day + 7, ok: { know: [s.id, 'rivals'], say: S.flow ? 'You wrote down what the others ask. See Price in your shop.' : 'You wrote down what the others charge. See Research in your shop.', kind: 'good' } }); return true;
    }
    ideas() { return Object.keys(D.DEALS).filter(id => this.S.deals[id].state === 'hidden'); }
    findBiz(q) { // every business. Words in the name, the kind and the search words
      const W = String(q || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); return Object.keys(D.DEALS).filter(id => { const t = D.TYPES[id], hay = `${t.name} ${t.item || ''} ${D.STYLES[t.style].name} ${t.service ? 'service' : 'product'} ${D.FIND[id] || ''} ${D.DISTRICTS[this.dist(id)].name}`.toLowerCase().split(/[^a-z0-9]+/); return W.every(w => hay.some(h => h.startsWith(w))); });
    }
    askTown() { // no idea of your own: somebody names one you could pay for
      const own = id => D.DEALS[id].cost - (D.DEALS[id].fund || 0), L = this.ideas().filter(id => !this.S.deals[id].sought && this.S.day >= (this.S.deals[id].no || 0)).sort((a, b) => own(a) - own(b)), can = L.filter(id => own(id) <= this.S.cash), id = can.length ? this.pick(can) : L[0]; return id && this.seek(id) ? id : '';
    }
    seek(id) { // go looking for a business instead of waiting for a call
      const S = this.S, d = S.deals[id]; if (d.state !== 'hidden' || S.day < (d.no || 0) || Object.values(S.deals).filter(x => x.state === 'open' || x.sought).length > 1) return false; d.back = S.day + 1; d.sought = true; return true;
    }

    // ---- deals ----------------------------------------------------------
    termsOf(id, better) { if (typeof better === 'string') return this.counterTerms(id, better); const x = D.DEALS[id]; return { cost: better && x.betterCost || x.cost, fund: x.fund, share: better && x.betterShare !== undefined ? x.betterShare : x.share, credit: id === 'canteen' ? (better ? 7 : 14) : (D.TYPES[id].creditDays || 0), better: !!better }; }
    haggle(id) { const S = this.S, st = this.shop('stand'); return S.deals[id].better = this.rnd() < .2 + st.rep / 220 + S.health / 330 + (S.deals[id].soft || 0); }
    called(s) { return s.name || D.TYPES[s.type].name.toLowerCase(); }
    sign(id, better, safe) { const d = this.S.deals[id]; delete d.better; delete d.asked; d.state = 'signed'; d.steps = {}; d.terms = this.termsOf(id, better); d.build = Math.ceil(D.DEALS[id].build * (this.perk('builder') ? .5 : 1)); d.paid = false; d.ready = false; this.S.events.shift(); this.say((safe ? 'You signed a contract with ' : 'You shook hands with ') + this.who(id) + '. Now the real work starts.', 'good'); }
    walkAway(id) { const d = this.S.deals[id]; delete d.better; delete d.asked; d.state = 'hidden'; d.met = 0; d.back = this.S.day + 21; d.no = this.S.day + 14; this.S.events.shift(); }
    ownCost(id) { const t = this.S.deals[id].terms; return this.buildCost(t); }
    buildCost(t) { const n = t.cost * this.S.eco.ix.build, k = n > 1e6 ? 10000 : n > 1e5 ? 1000 : 100; return Math.round((n - t.fund) / k) * k; } // materials go up and down
    startBuild(id) { const d = this.S.deals[id], c = this.ownCost(id); if (d.paid || this.S.cash < c || this.S.shield) return false; d.paid = true; d.sum = c; this.book('build', -c); this.tempted(id); this.offerSite(id); return true; }
    openNow(id) {
      const S = this.S, d = S.deals[id]; if (d.state !== 'signed' || !d.paid || d.hole) return false;
      const miss = {}; for (const st in D.STEPS) if (!d.steps[st]) miss[st] = true; if (d.build > 0) miss.fitout = true;
      const s = Sim.shop(id, S.day, miss); s.mk = this.taste(); s.share = d.terms.share; s.creditDays = d.terms.credit; s.care = !!S.careAll; s.guard = S.shops.length > 1 && S.shops.every(x => x.guard); s.payDay = S.day + s.creditDays; s.rep += 4 * Math.min(2, this.kin(s.type)); if (miss.fitout) { s.rep = 38; s.fit = d.build; }
      this.study(s.type, 0); s.eye = S.day; S.shops.push(s); d.state = 'running'; this.applyWays(s); this.openShop(s); this.T.shops[id].open = false; this.T.shops[id].arr = []; this.planOpening(s); this.T.shops[id].why = 'Opens soon'; return true;
    }
    fixFit(id) { const s = this.shop(id), c = Math.round(D.DEALS[id].cost * .12); if (!s.missing.fitout || this.S.cash < c) return false; this.book('build', -c); delete s.missing.fitout; return true; }
    upgrade(id, kind, open, from) { if (String(kind).startsWith('path:')) return this.startPath(id, kind.slice(5), from); const s = this.shop(id), c = s && D.FIX[kind] && D.gearCost(s.type, kind); if (Sim.GROW[kind]) return this.growNow(id, kind, open, from); if (!c || s.gear[kind] || this.onWay(s, kind) || this.S.cash < c) return false; if (!D.built(s.type, kind)) return this.bringIt(s, kind, c); if (s.work || from && !this.mayWork(id, kind, from)) return false; this.upOrder(s, kind, c); this.book('build', -c); s.work = { kind, days: D.workDays(s.type, kind, open), shut: !open, from: from || this.S.day + 1 }; return true; }
    // things you buy: paid today, brought to the shop, nobody has to close
    onWay(s, kind) { return (s.way || []).find(x => x.k === kind); }
    bringIt(s, kind, c) { const old = s.ord; this.upOrder(s, kind, c); (s.way = s.way || []).push({ k: kind, day: this.S.day + D.comes(s.type, kind), cost: c, o: s.ord }); if (old) s.ord = old; else delete s.ord; this.book('build', -c); return true; }
    brought() {
      for (const s of this.S.shops) { const came = []; for (const x of (s.way || []).filter(x => x.day <= this.S.day)) { const old = s.ord; if (x.o) s.ord = x.o; this.upReady(s, x.k); if (old) s.ord = old; s.gear[x.k] = this.S.day; s.level = Math.floor(Object.keys(s.gear).length / 3); if (this.S.flow) came.push(D.GEAR[s.type].find(g => g[0] === x.k)[1]); else this.say(D.GEAR[s.type].find(g => g[0] === x.k)[1] + ': now at the ' + this.called(s) + '.', 'good'); } if (came.length) this.say(`Delivery for the ${this.called(s)}: ${came.map((x, i) => i ? x[0].toLowerCase() + x.slice(1) : x).join(', ')}.`, 'good'); if (s.way) { s.way = s.way.filter(x => x.day > this.S.day); if (!s.way.length) delete s.way; } }
    }
    works(s, day) { const w = s.work; return !!w && w.days > 0 && day >= w.from && day < w.from + w.days; } // are builders in the shop that day?

    // ---- loans ----------------------------------------------------------
    borrow(kind, amt) {
      const S = this.S; if (S.loans.some(l => l.kind === kind) || S.shield && kind !== 'family') return false;
      if (kind === '56') S.loans.push({ kind, amt, left: amt * 1.2, pay: amt * 1.2 / 30, every: 1, next: S.day + 1 });
      else if (kind === 'family') { if (S.famLate) return false; S.loans.push({ kind, amt, left: amt, pay: amt, every: 0, next: S.day + 42 }); }
      else if (kind === 'bank') { const r = this.interest(.015), pay = Math.ceil(amt * r / (1 - Math.pow(1 + r, -12))); S.loans.push({ kind, amt, left: pay * 12, pay, every: 28, next: S.day + 28 }); S.bankOk = 0; }
      S.cash += amt; this.note('loanIn', amt); return true;
    }
    bankOffer() { return [[50000, 120000], [150000, 350000], [500000, 1200000], [1500000, 4000000], [6000000, 15000000]][this.reach()]; }
    openTab() { if (this.S.tab || this.S.shield || this.S.day < 15) return false; this.S.tab = { owe: 0, due: this.S.day + 14, cut: false }; return true; }
    payLoans() {
      const S = this.S;
      for (const l of S.loans.slice()) {
        if (['firm', 'dollar', 'plan'].includes(l.kind)) { this.payFirm(l); continue; }
        if (S.day < l.next) continue;
        this.jarFor(l); const pay = Math.min(l.pay, l.left), cost = pay * (1 - l.amt / (l.tot ? l.tot : l.kind === '56' ? l.amt * 1.2 : l.kind === 'bank' ? l.pay * 12 : l.amt));
        if (l.kind === 'family' && S.cash < pay) { if (this.lateLiza(l)) continue; l.next = S.day + 7; if (!S.famLate) { S.famLate = true; this.say('Ate Liza needed that money back. She has gone quiet.', 'bad'); } S.health = Math.max(5, S.health - 6); continue; }
        this.S.cash -= pay; this.note('loanOut', -(pay - cost)); this.note('interest', -cost); l.left -= pay; l.next = S.day + (l.every || 1);
        if (S.cash < 0 && l.kind === '56') S.health = Math.max(0, S.health - 3);
        if (l.left < 1) { S.loans = S.loans.filter(x => x !== l); this.say({ '56': 'The 5-6 lender is paid off.', family: 'You paid Ate Liza back.', taxp: 'The last part of the tax is paid.', bank: 'The bank loan is paid off.' }[l.kind], 'good'); }
      }
      if (S.tab && S.day >= S.tab.due) {
        if (S.cash >= S.tab.owe) { S.cash -= S.tab.owe; this.note('tabpaid', -S.tab.owe); S.tab.owe = 0; for (const k in S.sup) if (S.sup[k].warm[S.sup[k].at] < 70) S.sup[k].warm[S.sup[k].at] += 5; S.tab.due = S.day + 14; S.tab.cut = false; }
        else { if (!S.tab.cut) { this.say('You could not pay the supplier. No more credit until you do, and every supplier has heard about it.', 'bad'); for (const k in S.sup) S.sup[k].warm = S.sup[k].warm.map(w => Math.max(0, w - 25)); } S.tab.cut = true; S.tab.due = S.day + 1; }
      }
    }
    owedTotal() { return this.S.loans.reduce((a, l) => a + l.left, 0) + (this.S.tab ? this.S.tab.owe : 0); }
    bust() { // bankruptcy is a reset, not an ending
      const S = this.S; delete S.again; if (this.reach() && !S.life) return this.fireSale(); const L = S.ledger.slice(-30), sum = {}; for (const d of L) for (const k in d) if (k !== 'day') sum[k] = (sum[k] || 0) + d[k];
      const names = { supplies: 'Supplies', wages: 'Wages', rent: 'Rent', home: 'Home', interest: 'Loan interest', mistakes: 'Missing cash', refund: 'Refunds for mistakes', fines: 'Fines', build: 'Building new shops', share: 'Partners', tax: 'Tax', repair: 'Maintenance and repairs', haul: 'Delivery vans', abroad: 'Business abroad', bills: 'Office bills', ads: 'Advertising', other: 'Everything else' };
      const why = Object.entries(sum).filter(e => names[e[0]] && e[1] < 0).sort((a, b) => a[1] - b[1]).slice(0, 4).map(e => [names[e[0]], -e[1]]);
      const thieves = this.payees().filter(p => p.took || p.grab).map(p => [p.name, (p.took || 0) + (p.grab || 0)]);
      if (S.life) { this.finish('broke', 0); Object.assign(S.ended, { why, thieves }); return; } // one life: it ends here
      S.events = [{ type: 'bust', only: S.shops.length < 2, sales: sum.sales || 0, why, thieves }];
      S.sites = {}; for (const s of S.shops) if (s.id !== 'stand' && S.deals[s.id]) { S.deals[s.id] = { state: 'hidden', met: 0, back: S.day + 30, trend: S.deals[s.id].trend }; }
      for (const id in S.deals) if (S.deals[id].state === 'signed') S.deals[id] = { state: 'hidden', met: 0, back: S.day + 30, trend: S.deals[id].trend };
      const st = this.shop('stand'); if (!D.START[st.type]) { this.become(st, D.START[st.root] ? st.root : 'stand', true); st.size = st.fl = 0; } S.shops = [st]; const keep = {}; st.staff.forEach(i => keep[i] = S.staff[i]); S.staff = keep; { // the court may not take the tools you work with: the sign and what keeps your goods stay
        const g = {}; for (const k of ['seen', 'keep']) if (st.gear[k]) g[k] = st.gear[k]; st.gear = g; delete st.work; } st.level = 0; S.office = {}; S.team = {}; S.teamC = {}; S.floor = 0; S.smallFrom = S.day;
      S.loans = S.loans.filter(l => l.kind === 'family'); S.tab = null; S.cash = 3000; this.payees().forEach(p => { p.due = 0; p.shifts = 0; }); S.broke = 0; S.plan = {}; S.busts = (S.busts || 0) + 1;
      this.endOutside(); this.T.shops = { stand: this.T.shops.stand }; S.mods = []; S.errands = []; S.managers = {}; S.case = null; for (const p of Object.values(S.staff)) { delete p.head; delete p.senior; }
    }
    fireSale() { // later on, the newest shops are sold until the debts are covered
      const S = this.S, sold = [], hit = S.pub; S.shield = null; for (const c in S.abroad) { const n = D.ABROAD[c].cost * .35; S.cash += n; this.note('sold', n); sold.push(['Business in ' + D.ABROAD[c].name, n]); delete S.abroad[c]; } if (hit) { hit.trust *= .4; hit.price *= .4; }
      for (const s of S.shops.filter(s => s.id !== 'stand').sort((a, b) => b.opened - a.opened)) { if (S.cash >= 0) break; const n = Math.round(this.shopCost(s) * .5); sold.push([D.TYPES[s.type].name, n]); this.sell_shop(s.id, n); }
      if (S.cash < 3000) { S.cash = 3000; this.payees().forEach(p => { p.due = 0; p.shifts = 0; p.sev = 0; }); } S.broke = 0; S.busts = (S.busts || 0) + 1; S.plan = {}; if (S.shops.length < 3) { S.smallFrom = S.day; const n = this.crew(); if (n.length) { this.say(`${n.length === 1 ? n[0].p.name : n.length + ' people'} left. There is no office to run any more.`, 'bad'); this.shutOffice(); } } S.events = [{ type: 'sale', sold }];
    }
  }
  Sim.MK = { fair: 1, e: 1.6 }; Sim.DAY = DAY; Sim.NIGHT = NIGHT;
  if (typeof module !== 'undefined') { require('./company.js')(Sim); require('./owner.js')(Sim); require('./economy.js')(Sim); require('./safety.js')(Sim); require('./start.js')(Sim); require('./team.js')(Sim); require('./open.js')(Sim); require('./items.js')(Sim); require('./promo.js')(Sim); require('./why.js')(Sim); require('./choices.js')(Sim); require('./fun.js')(Sim); require('./chart.js')(Sim); require('./days.js')(Sim); require('./office.js')(Sim); require('./books.js')(Sim); require('./grow.js')(Sim); require('./trade.js')(Sim); require('./nights.js')(Sim); require('./tree.js')(Sim); require('./deals.js')(Sim); require('./clues.js')(Sim); require('./stake.js')(Sim); require('./supply.js')(Sim); require('./report.js')(Sim); require('./ups.js')(Sim); require('./dues.js')(Sim); require('./payday.js')(Sim); require('./steer.js')(Sim); require('./moves.js')(Sim); require('./boss.js')(Sim); require('./desk.js')(Sim); require('./ask.js')(Sim); require('./save.js')(Sim); require('./send.js')(Sim); require('./staffs.js')(Sim); require('./check.js')(Sim); require('./table.js')(Sim); require('./agenda.js')(Sim); require('./ripple.js')(Sim); require('./flow.js')(Sim); require('./idle.js')(Sim); require('./tech.js')(Sim); require('./leak.js')(Sim); require('./clash.js'); require('./duty.js')(Sim); require('./angle.js')(Sim); require('./taste.js')(Sim); require('./restview.js')(Sim); require('./payoff.js')(Sim); require('./market.js')(Sim); require('./treat.js')(Sim); require('./expense.js')(Sim); require('./kitchen.js')(Sim); require('./lots.js')(Sim); require('./jar.js')(Sim); require('./ways.js')(Sim); require('./cause.js')(Sim); require('./lead.js')(Sim); require('./alarm.js')(Sim); require('./handle.js')(Sim); module.exports = Sim; } else root.Sim = Sim;
})(this);
