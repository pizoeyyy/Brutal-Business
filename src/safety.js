// Who you can trust, and who comes at night: checking partners, partners who cheat, break-ins, cameras, guards and rubbish.
// Methods added to Sim. No DOM here.
(function (root) {
  const node = typeof module !== 'undefined', D = node ? require('./data.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), low = n => n.toLowerCase(), nameOf = s => low(D.TYPES[s.type].name), peso = n => '₱' + Math.round(n).toLocaleString('en-US');

  const more = {
    // ---- partners -----------------------------------------------------------
    // Everyone gets a nature when they first call: fine, skims (takes a little every day) or runs (disappears with the building money).
    // It is decided before you check, and nothing you do changes it. The people you know change who calls, and what you can find out.
    who(id) { const d = this.S.deals[id]; return d && d.who ? D.OTHERS[d.who - 1][0] : D.DEALS[id].who; },
    lookOf(id) { const d = this.S.deals[id]; return d && d.who ? D.OTHERS[d.who - 1][1] : D.DEALS[id].look; },
    meetAt(id) { return this.S.deals[id].who ? 'cafe' : D.DEALS[id].place; },
    termsText(id, better) {
      const x = D.DEALS[id], t = this.termsOf(id, better), text = better ? x.better : x.terms, own = typeof better === 'string' && better !== 'less'; if (own && !t.share) return `You pay ${peso(this.buildCost(t))} for everything. Nobody takes a part of the profit.`; if (!this.S.deals[id].who && !own) return text;
      return t.share ? `${this.who(id)} ${t.fund ? `pays ${peso(t.fund)} and ` : ''}takes ${Math.round(t.share * 100)}% of profit.` : text.split(x.who).join(this.who(id));
    },
    friends() { // people who know you well enough to tell you the truth
      const S = this.S; let n = 0; for (const k in S.sup) n += S.sup[k].warm.filter(w => w >= 45).length;
      for (const id of this.partners()) { const p = S.pal[id]; if (p && p.warm >= 45 && !(S.deals[id].man && S.deals[id].man.proof)) n++; }
      return Math.min(10, n + (S.shops[0].rep > 74 ? 1 : 0));
    },
    dice(id, k) { let h = (this.S.seed ^ (this.S.day * 7919 + k * 104729)) | 0; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, // luck that does not disturb the rest of the game
    badOdds(known) { const f = this.friends(); return known ? clamp(.5 - .06 * f, .15, .5) : clamp(.6 - .04 * f, .25, .6); },
    stranger(id, known) { // someone new on the phone
      const d = this.S.deals[id]; if (d.out || known) { const used = Object.values(this.S.deals).map(x => x.who), free = D.OTHERS.map((x, i) => i + 1).filter(i => !used.includes(i)), L = free.length ? free : [1]; d.who = L[Math.floor(this.dice(id, 3) * L.length)]; }
      const bad = this.badOdds(known), r = this.dice(id, 1); d.nat = r < bad * .25 ? 'runs' : r < bad ? 'skims' : 'fine'; delete d.better; delete d.asked; d.chk = {}; d.safe = d.ready = d.out = false; d.hole = d.flee = 0; delete d.man;
    },
    other(id) { // drop this one and ask around for somebody else
      const S = this.S, d = S.deals[id]; if (!d || !(d.state === 'open' || d.state === 'signed' && !d.paid)) return false;
      this.stranger(id, true); const x = D.DEALS[id]; d.state = 'open'; d.met = x.meets - 1; d.next = S.day + 1; d.until = S.day + x.window; for (const n in S.plan) if (['meet', 'step'].includes(S.plan[n].k) && S.plan[n].id === id && n > S.day) delete S.plan[n];
      S.errands = S.errands.filter(e => !e.ok.vet || e.ok.vet[0] !== id); S.events = S.events.filter(e => !(e.type === 'terms' && e.id === id)); this.say(`People gave you another name for the ${low(D.TYPES[id].name)}: ${this.who(id)}.`); return true;
    },
    later(id) { const d = this.S.deals[id]; d.ready = true; d.until = Math.max(d.until, this.S.day + 9); this.S.events = this.S.events.filter(e => !(e.type === 'terms' && e.id === id)); }, // think about the terms first
    talk(id) { const d = this.S.deals[id]; if (!d.ready || d.state !== 'open') return false; this.S.events.push({ type: 'terms', id }); return true; },
    vetCost(id) { return Math.max(2500, Math.round(D.DEALS[id].cost * .008 / 500) * 500); },
    vetChance(id, k) { const n = this.S.deals[id].nat, f = this.friends(); return n === 'fine' || !n ? 0 : k === 'ask' ? f ? Math.min(.85, .15 + .11 * f) : 0 : D.VET[k][n]; },
    vet(id, k) { // start one of the four checks. false: not possible, otherwise true
      const S = this.S, d = S.deals[id]; d.chk = d.chk || {}; if (d.chk[k] || d.paid || !['open', 'signed'].includes(d.state)) return false;
      if (k === 'ask') { if (!this.friends()) { d.chk.ask = { none: true, text: 'Nobody you know has ever heard of them.' }; return true; } this.vetted(id, k); return true; }
      if (k === 'pro') { const c = this.vetCost(id); if (S.cash < c) return false; this.book('other', -c); d.chk.pro = { wait: S.day + 4 }; return true; }
      if (k === 'hall' && S.office.lawyer) { d.chk.hall = { wait: S.day + 1 }; return true; }
      const e = `vet-${k}-${id}`; if (S.errands.some(x => x.id === e)) return false;
      S.errands.push({ id: e, label: k === 'hall' ? `Read the papers about ${this.who(id)}` : `Visit the last business of ${this.who(id)}`, short: 'Check', place: k === 'hall' ? 'hall' : this.meetAt(id), from: S.day + 1, until: Math.max(S.day + 7, d.until || 0), ok: { vet: [id, k] } }); return true;
    },
    vetted(id, k) {
      const d = this.S.deals[id], V = D.VET[k]; if (!d || !d.chk) return; const bad = this.rnd() < this.vetChance(id, k), rumour = !bad && k === 'ask' && this.rnd() < .06;
      d.chk[k] = bad ? { bad: true, text: k === 'ask' ? V[d.nat] : V.bad[d.nat] } : { text: rumour ? 'Someone says they are difficult. Nobody can say why.' : this.pick(V.good) };
      this.say(`About ${this.who(id)}: ${d.chk[k].text}`, bad ? 'bad' : 'info'); if (k !== 'ask') this.S.events.push({ type: 'vetted', id, k });
    },
    clues(id) { const c = Object.values(this.S.deals[id].chk || {}).filter(x => x.text); return { done: c.filter(x => !x.none && !x.face).length, bad: c.filter(x => x.bad).length, all: c }; },
    deedCost(id) { return Math.max(1500, Math.round(D.DEALS[id].cost * .015 / 100) * 100); }, // a contract a lawyer wrote
    signSafe(id, better) { const c = this.deedCost(id); if (this.S.cash < c) return false; this.book('other', -c); this.sign(id, better, true); this.S.deals[id].safe = true; return true; },
    tempted(id) { const d = this.S.deals[id]; if (d.nat === 'runs') d.flee = this.S.day + 2 + Math.floor(this.rnd() * 3); }, // the building money is on the table now
    fleeing() {
      const S = this.S; for (const id in S.deals) {
        const d = S.deals[id]; for (const k in d.chk || {}) if (d.chk[k].wait && S.day >= d.chk[k].wait) this.vetted(id, k);
        if (!d.flee || S.day < d.flee || d.state !== 'signed') continue; d.flee = 0;
        const lost = Math.round(d.sum * (d.safe ? .1 : this.reach() ? .3 + this.rnd() * .25 : .3) / 100) * 100, w = { name: this.who(id), look: this.lookOf(id), took: lost, proof: Math.min(3, (d.safe ? 2 : 1) + (this.clues(id).bad ? 1 : 0)), id, day: S.day };
        d.hole = lost; d.lost = w.name; d.out = true; d.terms.share = 0; S.wrongs = (S.wrongs || []).concat(w).slice(-6); S.events.push({ type: 'gone', id, lost, name: w.name, safe: d.safe });
        this.say(`${w.name} is gone, and so is ${peso(lost)}.`, 'bad');
      }
    },
    fillHole(id) { const d = this.S.deals[id]; if (!d.hole || this.S.cash < d.hole) return false; this.book('build', -d.hole); d.hole = 0; return true; },
    giveUp(id) { const S = this.S, d = S.deals[id]; if (!d.hole) return 0; const n = Math.round((d.sum - d.hole) * .4); S.cash += n; this.note('other', n); d.hole = 0; d.state = 'hidden'; d.paid = false; d.met = 0; d.back = S.day + 28; d.no = S.day + 14; return n; },
    wrongCost(w) { return Math.round((8000 + w.took * .03) / 100) * 100; },
    sueWrong(i) { // the same court as for your own people
      const S = this.S, w = (S.wrongs || [])[i], c = w && this.wrongCost(w); if (!w || S.case || S.cash < c) return false; this.book('bills', -c);
      S.case = { name: w.name, look: w.look, role: 'partner', took: w.took, proof: w.proof, n: 0, went: 0, total: 3 }; S.wrongs = S.wrongs.filter(x => x !== w); this.hearing(); return true;
    },
    mates() { // partners with a business that runs. They see the bills, so they can take from you like everyone who decides
      const S = this.S; return S.shops.filter(s => D.DEALS[s.id] && S.deals[s.id].nat && !S.deals[s.id].out).map(s => {
        const d = S.deals[s.id], p = d.man = d.man || { id: 'm-' + s.id, name: this.who(s.id), look: this.lookOf(s.id), honest: d.nat !== 'skims', since: s.opened, half: d.safe, loyal: 0, proof: 0 }; p.days = S.day - s.opened; return { p, role: 'partner', at: s.id };
      });
    },
    mateOut(id) { const d = this.S.deals[id], s = this.shop(id); d.out = true; if (s) { s.share = 0; s.rep = clamp(s.rep - 5, 3, 100); } }, // they were the face of the place, so some customers leave with them

    // ---- break-ins, shoplifting, cameras and guards --------------------------------
    big(s) { return Math.max(15000, D.scratch(s.type)) + (s.put || 0); },
    camCost(s) { return Math.max(3500, Math.round(this.big(s) * .008 / 500) * 500); },
    guardCost(s) { const n = D.TYPES[s.type].rent; return this.perk('agency') ? 0 : Math.round(600 * this.wages() * (n < 3000 ? 1 : n < 10000 ? 2 : n < 40000 ? 4 : 8) / 10) * 10; },
    guarded(s) { return !!s.guard || (s.watch || 0) > this.S.day || this.perk('agency'); },
    addCams(id) { const S = this.S, L = S.shops.filter(s => !s.cam && (id === 'all' || s.id === id)), c = L.reduce((a, s) => a + this.camCost(s), 0); if (!L.length || S.cash < c) return false; this.book('build', -c); L.forEach(s => { s.cam = true; s.camDay = S.day; }); return true; },
    setGuard(id, on) { for (const s of this.S.shops) if (id === 'all' || s.id === id) s.guard = !!on; },
    takings(s) { const H = s.hist.filter(h => h.open).slice(-7); return H.length ? H.reduce((a, h) => a + h.rev, 0) / H.length : 0; },
    risk(s) { // chance of a break-in on one night
      const S = this.S, H = S.heat; if (S.day < 40 || S.day - s.opened < 21) return 0;
      return .0026 * clamp(.6 + .5 * Math.log10(Math.max(1000, this.takings(s)) / 3000), .5, 2) * (H && H.dist === this.dist(s.id) && H.until > S.day ? 8 : 1) * (S.slump ? 1.6 : 1) * (s.cam ? .6 : 1) * (this.guarded(s) ? .15 : 1);
    },
    haulOf(s) { // what thieves would find on an ordinary night
      const t = D.TYPES[s.type], till = ['clients', 'energy', 'making', 'wheels'].includes(t.style) ? .15 : 1 - (t.creditShare || 0);
      return { cash: this.takings(s) * till * (s.rec > 2 || this.S.ewallet ? .7 : 1), goods: t.stock || t.style === 'goods' || s.type === 'phonefix' ? t.cost * t.demand * this.vol(s) * .8 : 0, dmg: Math.max(600, this.big(s) * .004) };
    },
    thieves() {
      const S = this.S; if (S.day < (S.quiet || 0)) return; let who = null; for (const s of S.shops) { const p = this.risk(s); if (p && this.rnd() < p && !who) who = s; } if (!who) return;
      const h = this.haulOf(who), k = .6 + this.rnd() * .8, cash = Math.round(h.cash * k), goods = Math.round(h.goods * k), dmg = Math.round(h.dmg * k), paid = S.insured ? Math.round((cash + goods + dmg) * .75) : 0;
      this.book('stolen', -(cash + goods)); this.book('repair', -dmg); if (paid) { S.cash += paid; this.note('other', paid); } S.quiet = S.day + 9;
      S.robbed = (S.robbed || 0) + 1; if (this.rnd() < (who.cam ? .6 : .1)) S.police = (S.police || []).concat({ day: S.day + 5 + Math.floor(this.rnd() * 10), amt: Math.round((cash + goods) * (paid ? .25 : .7)), at: who.id });
      S.events.push({ type: 'thieves', id: who.id, cash, goods, dmg, paid, cam: !!who.cam, guard: this.guarded(who) });
    },
    heatWeek() { // now and then thieves work in one part of town for three weeks. You hear about it first
      const S = this.S; if (S.day < 60 || S.heat && S.heat.until > S.day - 40 || this.rnd() > .05) return; const L = [...new Set(S.shops.map(s => this.dist(s.id)))], dist = this.pick(L); S.heat = { dist, until: S.day + 21 }; if (!this.perk('agency')) S.events.push({ type: 'heat', dist });
    },
    guardAll(dist, until) { for (const s of this.S.shops) if (this.dist(s.id) === dist) s.watch = until; },
    // ---- rubbish. 0: the city truck, 1: a company picks it up, 2: into the river at night ----------
    dirt(s) { return D.RUBBISH[D.TYPES[s.type].style]; },
    pileUp() { return this.S.rub || this.perk('waste') ? 0 : clamp((this.S.shops.length - 2) / 8, 0, .7); }, // the city truck copes with two shops, not with twelve
    smell(s) { return .13 * this.pileUp() * this.dirt(s); },
    pickUp(s) { return Math.max(40, Math.round(this.takings(s) * .006 * this.dirt(s))); },
    nightCosts(s, r) { // things that cost money every day, per shop
      const S = this.S, t = D.TYPES[s.type]; let c = 0;
      if (t.stock) s.left = r.open ? Math.floor(r.stock * .66 * this.works1(s, 'keep')) : 0;
      if (t.style === 'goods' && r.open && S.day > 20) { const x = Math.round(r.rev * .012 * (s.cam ? .45 : 1) * (this.guarded(s) ? .5 : 1)); if (x) { this.book('stolen', -x); S.lifted = (S.lifted || 0) + x; c += x; } }
      if (s.guard || (s.watch || 0) > S.day) { const g = this.guardCost(s); if (g) { this.book('guard', -g); c += g; } }
      if (S.rub === 1 && !this.perk('waste')) { const x = this.pickUp(s); this.book('waste', -x); c += x; }
      return c;
    },
    rubbishNight() {
      const S = this.S, n = S.shops.length; if (this.perk('waste')) return; if (n > 2 && !S.toldRub) { S.toldRub = true; S.events.push({ type: 'rubbish' }); return; }
      if (S.rub === 2 && this.rnd() < .0035 * Math.min(12, n)) { const fine = Math.round((15000 + S.shops.reduce((a, s) => a + this.pickUp(s), 0) * 90) / 100) * 100; this.book('fines', -fine); for (const s of S.shops) s.rep = clamp(s.rep - 7, 3, 100); S.rub = 1; S.events.push({ type: 'river', fine }); }
      const k = this.pileUp(); if (k > .1 && this.rnd() < .012 * k * n / 3) { const s = S.shops.slice().sort((a, b) => this.dirt(b) * this.takings(b) - this.dirt(a) * this.takings(a))[0], fine = Math.max(1500, Math.round(this.takings(s) * .3 / 100) * 100); this.book('fines', -fine); s.rep = clamp(s.rep - 4, 3, 100); this.say(`The health office found rats behind the ${nameOf(s)}, and fined you ${peso(fine)}. The rubbish stands there too long.`, 'bad'); }
    },
    ownPower(s) { return this.S.shops.length < 2 || s.type === 'solar' ? 0 : s.type === 'power' ? this.perk('solar') ? .3 : 0 : this.perk('power') ? .3 : this.perk('solar') ? .18 : 0; },
    // ---- called by the simulation ----------------------------------------------------
    safetyMorning() {
      const S = this.S; this.fleeing(); this.rubbishNight(); if (this.dow(S.day) === 0) this.heatWeek();
      if (S.police && S.police.length) { for (const x of S.police.filter(x => S.day >= x.day)) { S.cash += x.amt; this.note('other', x.amt); this.say(`The police found the thieves${this.shop(x.at) ? ' from the ' + nameOf(this.shop(x.at)) : ''}. You got ${peso(x.amt)} back.`, 'good'); } S.police = S.police.filter(x => S.day < x.day); }
    },
  };
  const add = Sim => { for (const k in more) Sim.prototype[k] = more[k]; };
  if (node) module.exports = add; else add(root.Sim);
})(this);
