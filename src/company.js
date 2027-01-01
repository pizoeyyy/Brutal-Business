// The bigger business: rivals and suppliers who squeeze small shops, land, company positions, corruption and court.
// These are methods added to Sim. No DOM here.
(function (root) {
  const node = typeof module !== 'undefined', D = node ? require('./data.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), peso = n => '₱' + Math.round(n).toLocaleString('en-US'), low = s => s[0].toLowerCase() + s.slice(1);
  const nameOf = s => low(D.TYPES[s.type].name);

  const more = {
    // ---- staying small ---------------------------------------------------
    size() { return this.S.shops.length + Object.values(this.S.deals).filter(d => d.state === 'signed').length; }, // a signed deal counts: you are growing
    copycats(day) { // steps of 10%: how much of the first shop's trade the copies have taken
      const S = this.S, st = this.shop('stand'); return !D.START[st.type] ? 0 : clamp(Math.floor(((day || S.day) - S.smallFrom) / 30) - (this.size() - 1) * 2 - Math.floor(Object.keys(st.gear).length / 2), 0, 5);
    },
    smallBuyer() { const S = this.S; return clamp((S.day - S.smallFrom) / 28 * .025, 0, .2) * Math.max(0, 1 - (this.size() - 1) / 2); }, // extra that suppliers charge someone who buys little
    squeeze() {
      const S = this.S, d = S.day - S.smallFrom; if (S.shops.length > 2) return;
      if (d === -6) S.events.push({ type: 'small', k: 'supply' });
      if (d === 14 && D.START[this.shop('stand').type]) S.events.push({ type: 'small', k: 'copy' });
      const n = this.copycats(); if (n > (S.copySaid || 0)) this.say(`Copies of your ${nameOf(this.shop('stand'))} now take ${n * 10}% of its customers. A second business or better equipment pushes them back.`, 'bad'); S.copySaid = n;
    },
    // ---- technology gets old ----------------------------------------------
    stale(s, day) { return D.TYPES[s.type].tech ? clamp(((day || this.S.day) - (s.version || s.opened) - 56) / 7 * .04, 0, .5) : 0; },
    versionCost(s) { return Math.round(D.scratch(s.type) * .025 / 1000) * 1000; },
    release(id) { const s = this.shop(id), c = this.versionCost(s); if (this.S.cash < c || this.S.day - (s.version || s.opened) < 28) return false; this.book('bills', -c); s.version = this.S.day; s.vers = (s.vers || 1) + 1; return true; },
    // ---- eight ways to run a business -------------------------------------------
    way(s) { return D.STYLES[D.TYPES[s.type].style]; },
    how(s) { return this.way(s).opts[s.how === undefined ? 1 : s.how][2]; },
    kin(type) { return this.S.shops.filter(s => D.TYPES[s.type].style === D.TYPES[type].style && s.type !== type).length; }, // other shops you run the same way: you already know how
    setHow(id, n) { const s = this.shop(id); if (!s || !this.way(s).opts[n]) return false; s.how = n; return true; },
    chances(s, r) { // what can go wrong with the third answer
      const S = this.S, k = this.how(s).risk; if (!k || !r.open) return 0;
      if (k === 'fine' && this.rnd() < .03) { const x = Math.round(this.worth0(s) * .8 / 50) * 50; this.book('fines', -x); this.say(`Police stopped the ${nameOf(s)}: too much on board. The fine is ${peso(x)}.`, 'bad'); return x; }
      if (k === 'client' && this.rnd() < .014 && !S.mods.some(m => m.on === s.id && m.client)) { S.mods.push({ on: s.id, client: true, demand: .45, until: S.day + 28, why: 'A big client left' }); this.say(`The biggest client of your ${nameOf(s)} left. Half the work is gone until you find new ones.`, 'bad'); }
      if (k === 'tired') this.staffOf(s).forEach(p => this.warm(p, -.015)); return 0;
    },
    // ---- maintenance: everything wears down with use ---------------------------
    worth0(s) { return this.town(s.type, D.TYPES[s.type].demand * D.TYPES[s.type].price * this.vol(s) * this.fine(s)); }, // an ordinary day's sales
    cond(s) { return s.cond === undefined ? 100 : s.cond; },
    careCost(s) { return Math.round(this.worth0(s) * .02 * (this.how(s).wear || 1) / 5) * 5; },
    fixCost(s) { return Math.round(this.worth0(s) * (100 - this.cond(s)) / 100 * .9 / 50) * 50; },
    service(id) { const s = this.shop(id), c = this.fixCost(s); if (this.S.cash < c || this.cond(s) > 94) return false; this.book('repair', -c); s.cond = 100; return true; },
    setCare(id, on) { for (const s of this.S.shops) if (id === 'all' || s.id === id) s.care = on; if (id === 'all') this.S.careAll = on; },
    drag(s) { const c = this.cond(s); return { slow: 1 + Math.max(0, 70 - c) / 70 * .35, less: 1 - Math.max(0, 60 - c) / 60 * .25 }; }, // worn shops are slower and put people off
    wear(s, r) { // at closing time
      this.itemsNight(s, r); const S = this.S, t = D.TYPES[s.type], was = s.cond = this.cond(s); if (r.open) s.cond -= (.4 + .35 * Math.min(1.2, r.sold / t.demand / this.vol(s))) * (this.how(s).wear || 1); let cost = this.chances(s, r);
      if (s.care) { const c = this.careCost(s); cost += c; this.book('repair', -c); s.cond = Math.min(96, s.cond + 1.8); }
      else if (r.open && s.cond < 55 && this.rnd() < (55 - s.cond) / 55 * .08) { const c = Math.round(this.worth0(s) * .8 / 50) * 50; cost += c; this.book('repair', -c); s.cond += 22; S.mods.push({ on: s.id, demand: .45, days: 2, until: S.day + 2, why: 'Something broke' }); this.say(`Something broke at the ${nameOf(s)}. The repair cost ${peso(c)}, and it runs at half speed for two days.`, 'bad'); }
      s.cond = clamp(s.cond, 5, 100); if (r.open && !s.care) this.notice(s, 'place', was, s.cond, r); if (s.cond < 68 && !s.care && !S.toldWorn) { S.toldWorn = true; S.events.push({ type: 'worn', id: s.id }); } return cost;
    },
    // ---- logistics ---------------------------------------------------------------
    vanned() { // the shops your vans reach: the ones that cost most to supply
      const S = this.S; if (!S.vans) return []; return S.shops.filter(s => D.HAUL[this.dist(s.id)]).sort((a, b) => this.haulWorth(b) - this.haulWorth(a)).slice(0, S.vans * D.VAN.shops).map(s => s.id);
    },
    haulWorth(s) { return D.TYPES[s.type].cost * D.TYPES[s.type].demand * D.HAUL[this.dist(s.id)] * this.fuel(); }, // extra paid for deliveries on an ordinary day
    haul(s) { const k = D.HAUL[this.dist(s.id)]; return !k || this.perk('trucks') || this.S.vans && this.vanned().includes(s.id) ? 0 : k * this.fuel(); },
    haulBill() { return this.S.shops.reduce((a, s) => a + (this.haul(s) ? this.haulWorth(s) : 0), 0); },
    vanSaves() { return this.S.shops.filter(s => this.haul(s)).map(s => this.haulWorth(s)).sort((a, b) => b - a).slice(0, D.VAN.shops).reduce((a, b) => a + b, 0) - this.vanDay(); }, // what one more van would save a day
    buyVan() { const S = this.S; if (S.cash < D.VAN.cost) return false; this.book('build', -D.VAN.cost); S.vans = (S.vans || 0) + 1; return true; },
    sellVan() { const S = this.S; if (!S.vans) return false; this.S.cash += D.VAN.cost * .5; this.note('build', D.VAN.cost * .5); S.vans--; return true; },
    lateTruck(s) { const p = (this.haul(s) ? .035 : 0) + this.supOf(s).late; if (!p || this.rnd() > p) return 1; this.S.lates = (this.S.lates || 0) + 1; this.say(`The delivery to the ${nameOf(s)} came late. Half the morning was lost.`, 'bad'); return .6; },
    // ---- people you buy from, and partners -------------------------------------------
    // Buying every day makes you a regular. Anything above that takes visits, and fades when you stop coming.
    tie(w) { return D.TIES.filter(t => w >= t[0]).length - 1; }, // 0 strangers to 4 family
    sup(k) { return this.S.sup[k] = this.S.sup[k] || { at: 0, found: false, warm: [0, 0, 0], seen: this.S.day }; },
    pal(id) { return this.S.pal[id] = this.S.pal[id] || { warm: 20, seen: this.S.day }; },
    supRate(k, i) { const p = this.sup(k), n = i === undefined ? p.at : i, x = D.SELLER[n]; return x.base * (1 - x.max * this.tie(p.warm[n]) / 4) * (p.deal && p.deal.i === n && this.S.day < p.deal.until ? 1 - p.deal.cut : 1); },
    supOf(s) { const k = D.TYPES[s.type].style, p = this.S.sup[k]; return p ? { rate: this.supRate(k), tie: this.tie(p.warm[p.at]), late: D.SELLER[p.at].late } : { rate: 1, tie: 0, late: 0 }; },
    supSpend(k) { return this.S.shops.filter(s => D.TYPES[s.type].style === k).reduce((a, s) => a + D.TYPES[s.type].cost * D.TYPES[s.type].demand, 0); }, // on an ordinary day
    partners() { return this.S.shops.filter(s => D.DEALS[s.id] && !this.S.deals[s.id].out).map(s => s.id); },
    shareOf(s) { return s.share && this.S.pal[s.id] ? s.share * (1 - this.tie(this.S.pal[s.id].warm) * .125) : s.share; }, // a friend takes a smaller part, down to half
    friendly(s) { return !s.share && this.S.pal[s.id] ? 1 + this.tie(this.S.pal[s.id].warm) * .015 : 1; }, // partners without a part send you customers
    ties() { // every morning
      const S = this.S, buyer = !!S.office.buyer, step = (who, get, set, up, seen, grow) => { const a = get(), t = this.tie(a); let w = a; if (a < 45) w += grow; else if (buyer && up && a < 72) w += .3; else if (S.day - seen > 28 && !(buyer && up)) w -= .35; w = clamp(w, 0, 100); set(w); const n = this.tie(w); if (n !== t && (n > 1 || n < t)) this.say(n > t ? `${who} sees you as a ${n > 2 ? 'friend' : 'regular'} now.${up ? ' Your price went down.' : ''}` : `You have not visited ${who} for a while. ${up ? 'Your price went up a little.' : 'You are less close now.'}`, n > t ? 'good' : 'bad'); };
      for (const k in D.STYLES) if (this.supSpend(k)) { const p = this.sup(k); if (p.deal && S.day >= p.deal.until) { if (p.deal.i === p.at) this.say(`${D.SUPPLIERS[k][p.at]} wanted you as a customer, and has you now. The discount is over.`, 'bad'); p.deal = null; } step(D.SUPPLIERS[k][p.at], () => p.warm[p.at], w => p.warm[p.at] = w, true, p.seen, .55); p.warm.forEach((w, i) => { if (i !== p.at) p.warm[i] = Math.max(0, w - .2); }); }
      for (const id of this.partners()) { const p = this.pal(id); step(this.who(id), () => p.warm, w => p.warm = w, false, p.seen, .12); }
    },
    visitName(k) { const [t, id] = k.split('-'); return t === 'sup' ? D.SUPPLIERS[id][this.sup(id).at] : this.who(id); },
    visit(k) { // k: sup-food, pal-bakery or find-food. Takes one of your days
      const S = this.S, e = 'tie-' + k, [t, id] = k.split('-'); if (S.errands.some(x => x.id === e)) return false;
      S.errands.push({ id: e, label: t === 'find' ? `Look for other suppliers for ${low(D.STYLES[id].name)}` : `Visit ${this.visitName(k)}`, short: t === 'find' ? 'Search' : 'Visit', place: t === 'pal' ? D.DEALS[id].place : 'supplier', from: S.day + 1, until: S.day + 21, ok: { visit: k } }); return true;
    },
    visited(k) {
      const S = this.S, [t, id] = k.split('-'); if (t === 'find') { // in hard times suppliers fight for customers too
        const p = this.sup(id), first = !p.found, hard = S.slump || this.S.shops.some(s => D.TYPES[s.type].style === id && this.basket(s) > 1.06); p.found = true; p.asked = S.day; const ev = { type: 'seller', k: id, how: 'find' }; S.events.push(ev); const o = [0, 1, 2].filter(i => i !== p.at), i = this.pick(o), r = this.rnd(), cut = Math.round((.06 + this.rnd() * .06 + (S.slump ? .04 : 0)) * 100) / 100;
        if (hard || r < .4) { p.deal = { i, cut, until: S.day + 56 }; return this.say(`${D.SUPPLIERS[id][i]} wants you as a customer: ${Math.round(cut * 100)}% off for eight weeks.`, 'good'); }
        ev.none = !first; return this.say(first ? `You talked to ${o.map(i => D.SUPPLIERS[id][i]).join(' and ')}.` : 'You asked around. Nobody offers a better price this month.', first ? 'good' : 'info'); }
      const p = t === 'sup' ? this.sup(id) : this.pal(id), n = S.day - p.seen < 8 && p.went ? 7 : 20, a = t === 'sup' ? p.warm[p.at] : p.warm, b = Math.min(100, a + n); p.was = [S.day, a, p.at]; p.went = true; p.seen = S.day; if (t === 'sup') p.warm[p.at] = b; else { p.warm = b; if (this.shop(id)) this.study(this.shop(id).type, .12); }
      const up = this.tie(b) > this.tie(a); this.say(`${this.visitName(k)} was happy to see you.${up ? ` ${D.TIES[this.tie(b)][1]} now.${t === 'sup' ? ' Your price goes down.' : ''}` : n < 10 ? ' You were there only last week, though.' : ''}`, 'good');
    },
    giftCost(k) { const [t, id] = k.split('-'); return Math.max(400, Math.round((t === 'sup' ? this.supSpend(id) : this.worth0(this.shop(id))) * .12 / 100) * 100); },
    present(k) { const S = this.S, [t, id] = k.split('-'), p = t === 'sup' ? this.sup(id) : this.pal(id), c = this.giftCost(k); if (S.cash < c || S.day - (p.gift || -99) < 28) return false; this.book('other', -c); p.gift = S.day; if (!p.was || p.was[0] !== S.day) p.was = [S.day, t === 'sup' ? p.warm[p.at] : p.warm, p.at]; if (t === 'sup') p.warm[p.at] = Math.min(100, p.warm[p.at] + 9); else p.warm = Math.min(100, p.warm + 9); return true; },
    canAsk(k) { const p = this.sup(k); return !p.deal && this.S.day - (p.asked || -99) > 27; },
    switchTo(k, i) { const p = this.sup(k); if (!p.found && i) return false; p.at = i; p.seen = this.S.day; return true; },
    // ---- land --------------------------------------------------------------
    rentOf(s) { return (this.S.land[s.id] ? 0 : s.id === 'stand' && D.START[s.type] && this.helped('cart') ? Math.round(s.rent * .4) : s.rent) + this.moreRent(s); },
    lotRent(id) { const s = this.shop(id); return s ? D.TYPES[s.type].rent : (D.TYPES[id] || { rent: 800 }).rent; },
    landPrice(id) { return Math.round(this.lotRent(id) * D.LAND * this.S.landIx[this.dist(id)] / 1000) * 1000; },
    landTrend(dist) { const h = this.S.landHist[dist], a = h[Math.max(0, h.length - 5)]; return this.S.landIx[dist] / a - 1; },
    buyLand(id) { const S = this.S, c = this.landPrice(id); if (S.land[id] || S.cash < c) return false; this.book('land', -c); S.land[id] = { paid: c, day: S.day }; return true; },
    landNet(id, quick) { return Math.round(this.landPrice(id) * (quick ? .75 : 1) * .94); }, // 6% tax on every sale of land
    sellLand(id, quick) {
      const S = this.S, L = S.land[id]; if (!L) return false; if (!quick) { L.sale = S.day + 5 + Math.floor(this.rnd() * 7); return true; }
      const n = this.landNet(id, true); this.book('land', n); delete S.land[id]; return n;
    },
    landWeek() {
      const S = this.S, near = 1 + S.day / 700;
      for (const k in D.DISTRICTS) { const m = S.landMo[k] = (S.landMo[k] || 0) * .85 + (this.rnd() - .5) * .022; S.landIx[k] = clamp(S.landIx[k] * (1 + m + (this.rnd() - .5) * .05) + (near - S.landIx[k]) * .02, .45, 4); const h = S.landHist[k]; h.push(+S.landIx[k].toFixed(3)); if (h.length > 26) h.shift(); }
    },
    landMorning() {
      const S = this.S; if (this.dow(S.day) === 0 && S.day > 1) this.landWeek();
      for (const id in S.land) { const L = S.land[id]; if (L.sale && S.day >= L.sale) { const n = this.landNet(id); this.book('land', n); delete S.land[id]; this.say(`A buyer paid ${peso(n)} for your land${this.shop(id) ? ' under the ' + nameOf(this.shop(id)) + '. You pay rent there again' : ''}.`, 'good'); } }
    },
    parking() { return Math.round(Object.keys(this.S.land).filter(id => !this.shop(id)).reduce((a, id) => a + this.lotRent(id) * .2, 0)); }, // empty land earns a little as a car park
    dumpLand() { // the last thing between you and the lenders
      const S = this.S, out = []; for (const id of Object.keys(S.land).sort((a, b) => this.landPrice(a) - this.landPrice(b))) { if (S.cash >= 0) break; out.push(this.sellLand(id, true)); } if (out.length) this.say(`You had to sell land in a hurry: ${peso(out.reduce((a, b) => a + b, 0))}, a quarter below its price.`, 'bad'); return out.length;
    },
    // ---- positions ---------------------------------------------------------
    headOf(id) { const s = this.shop(id); return s && s.staff.map(i => this.S.staff[i]).find(p => p && p.head === id && !p.quit); },
    makeHead(id) { const p = this.S.staff[id], s = this.where(id); if (!p || !s || p.quit || p.days < 20 || this.S.shops.length < 2 && this.steps(s) < 4 || this.headOf(s.id)) return false; p.head = s.id; p.wage += 200; p.asked = p.since = this.S.day; this.warm(p, .6); return true; },
    wanted(role) { const S = this.S; return { hr: Object.keys(S.staff).length > 5, ops: S.shops.length > 4, auditor: this.bosses().filter(b => b.role !== 'partner').length > 3, lawyer: !!S.case, liaison: S.shops.length > 1 && this.tasks().filter(t => t.own).length > 1 }[role]; },
    bosses() { // everyone who decides something for you
      const S = this.S, out = []; for (const p of Object.values(S.staff)) if (p.manager) out.push({ p, role: 'area', at: p.manager }); else if (p.head) out.push({ p, role: 'head', at: p.head });
      for (const b of this.mates()) out.push(b);
      for (const k in S.office) if (D.GRAFT[k]) out.push({ p: S.office[k], role: k }); return out;
    },
    boss(id) { return this.bosses().find(b => b.p.id === id); },
    bossFlow(b) { // money that passed this person today
      const S = this.S, L = this.today(), rev = f => S.shops.filter(f).reduce((a, s) => a + this.T.shops[s.id].rev, 0);
      return b.role === 'head' || b.role === 'partner' ? rev(s => s.id === b.at) : b.role === 'area' ? rev(s => this.dist(s.id) === b.at) : b.role === 'buyer' ? -(L.supplies || 0) : L.sales || 0;
    },
    staffing() { // store managers keep every place filled. With H.R. in the office, H.R. does it
      const S = this.S; if (S.cash <= 0) return;
      for (const s of S.shops) { const h = this.headOf(s.id), by = S.office.hr && !this.managerOf(s.id) ? null : h; if (!by || s.staff.length >= Math.max(2, this.needed(s)) || s.staff.length >= this.slotsOf(s) || !S.pool.length || !this.mayHire(s)) continue; const c = S.pool.slice().sort((a, b) => (b.skill + b.trained * .5 - a.skill - a.trained * .5) * by.skill + (this.rnd() - .5) * (1 - by.skill))[0]; this.hire(c.id, s.id, by.name); if (!S.pool.length) this.refreshPool(); }
    },
    operate() { // the operations person spends within a budget
      const S = this.S, p = this.teamOf('ops').find(q => !q.out); if (!p) return;
      if (S.day % 3 === 0) for (const id in S.deals) { const d = S.deals[id]; if (d.state !== 'signed' && d.state !== 'running') continue; const st = Object.keys(D.STEPS).find(k => !d.steps[k] && !this.planned('step', id, 0, k)), s = this.shop(id); if (st) { d.steps[st] = true; if (s) delete s.missing[st]; this.say(`${p.name}: ${low(D.STEPS[st].label)}, done for the ${low(D.TYPES[id].name)}.`, 'good'); break; } }
      const free = (S.cash - this.payGuess() - 5000) * (S.spend || 0); if (free <= 0) return; this.onBudget(free);
      for (const s of S.shops) if (this.stale(s) > 0 && this.versionCost(s) < free) { this.release(s.id); this.say(`${p.name} brought out a new version for the ${nameOf(s)}.`, 'good'); return; }
      for (const s of S.shops) if (!s.polling && this.unsure(s) > .2 && this.surveyCost(s) < free) { this.survey(s); return; }
      const w = []; for (const s of S.shops) if (!this.idle(s, S.day + 1)) for (const k in D.FIX) if (!s.gear[k] && !this.onWay(s, k) && !(s.work && D.built(s.type, k))) w.push([D.gearCost(s.type, k), s, k]);
      const x = w.sort((a, b) => a[0] - b[0])[0]; if (x && x[0] < free && this.upgrade(x[1].id, x[2], true, D.built(x[1].type, x[2]) ? this.bestStart(x[1], x[2], true) : 0)) this.say(`${p.name} ordered for the ${nameOf(x[1])}: ${low(D.GEAR[x[1].type].find(g => g[0] === x[2])[1])}, ${peso(x[0])}.`);
    },
    // ---- corruption ----------------------------------------------------------
    // It hides inside ordinary costs, so it never shows up as missing cash. How much people like you changes who tells you, not who steals.
    graftDay() {
      const S = this.S; if (Object.keys(S.office).length) this.book('bills', -Math.round((this.today().sales || 0) * .005 * (.85 + this.rnd() * .3)));
      for (const b of this.bosses()) {
        const p = b.p, g = D.GRAFT[b.role], flow = this.bossFlow(b); if (!p.skim) { const wait = S.day - (p.since || p.hired || S.day); if (wait > 12 && this.rnd() < (p.honest ? .0004 : p.warned ? .007 : .02) * (b.role === 'partner' && p.honest ? 0 : 1) * (S.fear > S.day ? .3 : 1) * (S.office.auditor ? .7 - .15 * this.beyond('auditor') : 1)) p.skim = .3; continue; }
        p.skim = Math.min(1, p.skim + .012); const x = Math.round(flow * g.cut * (p.half ? .5 : 1) * p.skim * (.6 + this.rnd() * .8)); if (x < 10) continue;
        this.book(g.cat, -x); p.grab = (p.grab || 0) + x; S.grafted = (S.grafted || 0) + x; const s = (b.role === 'head' || b.role === 'partner') && this.shop(b.at), h = s && s.hist[s.hist.length - 1]; if (h && h.day === S.day) { h.profit -= x; s.weekProfit -= x; }
      }
    },
    odd() { // costs that grew faster than sales: a reason to look, not proof
      const L = this.S.ledger.slice(0, -1), a = L.slice(-14), b = L.slice(-56, -14); if (a.length < 14 || b.length < 14 || this.books() < 2) return [];
      const part = (q, k) => -q.reduce((n, l) => n + (l[k] || 0), 0) / (q.reduce((n, l) => n + (l.sales || 0), 0) || 1);
      return [['supplies', .015], ['wages', .012], ['bills', .004]].map(([k, min]) => ({ k, now: part(a, k), was: part(b, k), min })).filter(x => x.now - x.was > x.min);
    },
    graftMorning() {
      const S = this.S, B = this.bosses();
      if (S.day >= (S.nextTip || 0)) for (const b of B) { const n = Object.values(S.staff).reduce((a, p) => a + (p.loyal || 0), 0) / (Object.keys(S.staff).length || 1); if (this.rnd() < (b.p.skim ? .014 * (1 + clamp(n, -.6, 2)) : .0012)) { b.p.tips = (b.p.tips || 0) + 1; S.nextTip = S.day + 18; S.events.push({ type: 'tip', id: b.p.id }); break; } }
      if (S.office.auditor) for (const b of B) if (b.p.skim && (b.p.proof || 0) < 3 && this.rnd() < .04 * this.power('auditor')) { this.evidence(b, 1, S.office.auditor.name); break; }
      if (S.audit && S.day >= S.audit) { S.audit = 0; const hit = B.filter(b => b.p.skim && this.rnd() < .85); for (const b of hit) b.p.proof = Math.min(3, (b.p.proof || 0) + 2); S.events.push({ type: 'audit', n: B.length, ids: hit.map(b => b.p.id) }); for (const b of hit) S.events.push({ type: 'graft', id: b.p.id, by: 'The auditors' }); }
    },
    evidence(b, n, by) { b.p.proof = Math.min(3, (b.p.proof || 0) + n); if (!this.S.events.some(e => e.type === 'graft' && e.id === b.p.id)) this.S.events.push({ type: 'graft', id: b.p.id, by }); },
    auditCost() { return Math.max(8000, Math.round(this.S.ledger.slice(-28).reduce((a, l) => a + (l.sales || 0), 0) * .004 / 500) * 500); },
    orderAudit() { const S = this.S, c = this.auditCost(); if (S.audit || S.cash < c) return false; this.book('bills', -c); S.audit = S.day + 6; return true; },
    snoop(id) { // a day spent checking one person
      const S = this.S, b = this.boss(id), e = 'snoop-' + id; if (!b || S.errands.some(x => x.id === e)) return false; const lot = b.role === 'head' || b.role === 'partner' ? b.at : b.role === 'area' ? (S.shops.find(s => this.dist(s.id) === b.at) || S.shops[0]).id : null;
      S.errands.push({ id: e, label: lot ? `Visit ${b.p.name} without warning` : `Check ${b.p.name}’s papers`, short: 'Check', lot, place: lot ? null : D.GRAFT[b.role].at, from: S.day + 1, until: S.day + 10, ok: { snoop: id } }); return true;
    },
    snooped(id) {
      const b = this.boss(id); if (!b) return; if (b.p.skim && this.rnd() < .65) return this.evidence(b, 1, this.goer || 'You');
      const seen = this.rnd() < .3; if (seen) this.warm(b.p, -.5); this.say(`You found nothing wrong with ${b.p.name}’s work. ${seen ? 'They noticed you looking, and did not like it.' : 'That is not proof that nothing is wrong.'}`);
    },
    outWith(id) { const S = this.S, k = Object.keys(S.office).find(r => S.office[r].id === id); if (/^m-/.test(id)) this.mateOut(id.slice(2)); else if (k) this.fireOffice(k); else this.remove(id); S.events = S.events.filter(e => !(['graft', 'tip'].includes(e.type) && e.id === id)); },
    forgive(id) { const b = this.boss(id), p = b.p, n = Math.round((p.grab || 0) * .25); this.S.cash += n; this.note('other', n); p.skim = 0; p.grab = p.proof = p.tips = 0; p.warned = p.since = this.S.day; return n; },
    // ---- court: three hearings, and each one takes your day ------------------------
    sueCost(id) { const b = this.boss(id); return Math.round((8000 + (b.p.grab || 0) * .03) * (this.teamOf('lawyer').length > 1 ? .7 : 1) / 100) * 100; },
    sue(id) {
      const S = this.S, b = this.boss(id), c = this.sueCost(id); if (S.case || S.cash < c) return false; this.book('bills', -c);
      S.case = { name: b.p.name, look: b.p.look, role: b.role, took: b.p.grab || 0, proof: b.p.proof || 0, n: 0, went: 0, total: 3 }; this.outWith(id); this.hearing(); return true;
    },
    hearing() {
      const S = this.S, C = S.case; if (C.n === 1 && S.office.lawyer) { C.n++; C.went++; this.say(`${S.office.lawyer.name} went to the second hearing for you.`, 'good'); }
      let d = S.day + 4 + Math.floor(this.rnd() * 3); while (S.plan[d] && S.plan[d].k !== 'shop' && S.plan[d].k !== 'rest') d++; C.day = d;
      S.errands.push({ id: 'hearing', label: `Go to court, hearing ${C.n + 1} of ${C.total}`, short: 'Court', place: 'hall', from: d, until: d, ok: { court: 1 }, bad: { court: 0 } }); S.plan[d] = { k: 'errand', id: 'hearing' };
    },
    odds() { const C = this.S.case; return clamp(.05 + .17 * C.proof + .12 * C.went + (this.S.office.lawyer ? .12 : 0) + .05 * this.beyond('lawyer'), 0, .96); },
    court(came) {
      const S = this.S, C = S.case; if (!C) return; C.n++; if (came) C.went++; else this.say(`Nobody came to court for you. The judge wrote that down.`, 'bad');
      if (C.n < C.total) { this.hearing(); if (came) this.say(`Hearing ${C.n > 1 ? 'two' : 'one'} is over. The next one is on your week board.`); return; }
      const win = this.rnd() < this.odds(), got = win ? Math.round(C.took * (.6 + this.rnd() * .3)) : -Math.round(12000 + C.took * .1); S.cash += got; this.note(win ? 'other' : 'fines', got);
      if (win) S.fear = S.day + 150; for (const s of S.shops) s.rep = clamp(s.rep + (win ? 3 : -5), 3, 100); if (!win) Object.values(S.staff).forEach(p => this.warm(p, -.25)); S.case = null; S.events.push({ type: 'verdict', win, got, name: C.name, look: C.look, went: C.went });
    },
    // ---- called by the simulation ------------------------------------------------
    companyMorning() { this.squeeze(); this.ties(); this.landMorning(); if (this.S.office.ops) for (const s of this.S.shops) s.care = true; this.staffing(); this.officeMorning(); this.requests(); for (let i = 0, n = this.hands('ops'); i < n; i++) this.operate(); this.graftMorning(); },
  };
  const add = Sim => { for (const k in more) Sim.prototype[k] = more[k]; };
  if (node) module.exports = add; else add(root.Sim);
})(this);
