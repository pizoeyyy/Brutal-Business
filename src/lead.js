// What the line on top says: the biggest danger first. Honest numbers for the next business, and what you paid because something was late. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA;
  const num = n => Math.round(Math.abs(n)).toLocaleString('en-US'), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, avg = (L, f) => L.reduce((a, x) => a + (f(x) || 0), 0) / Math.max(1, L.length), D7 = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], r10 = v => Math.round(v / 10) * 10;
  const THIN = .8, SHOWN = 300; // you hear about your price when a fifth of what you kept on each sale is gone. And about a fine from this many pesos on
  const SMALL = .03, SHY = { f: 1.3, most: .35, days: 10 }; // up to 3% more, and nobody minds. Above it some stay away, and come back over ten days
  const add = {
    // ---- the biggest danger -------------------------------------------------------------------------
    marginOf(s) { // what you keep of each one now, and when you last chose the price: { now, was, f }
      const c = this.unitCost(s), now = s.price - c, was = s.price - Math.min(c, s.cost0 || c); return { now, was, f: was > 0 ? Math.max(0, now / was) : 1 };
    },
    keptSay(s, we) { const m = this.marginOf(s), t = D.TYPES[s.type]; return `${we ? 'We' : 'You'} kept ₱${num(m.was)} on each ${t.item}, now ₱${num(Math.max(0, m.now))}.${we ? '' : ' Supplies cost more than before.'}`; },
    thinPrice(s) { // did dearer supplies eat a good part of it, and can you do something about it today?
      const m = this.marginOf(s), t = D.TYPES[s.type]; return !s.keep && !s.sale && s.price0 === s.price && m.f < THIN && this.fairUp(s) >= s.price + this.priceStep(s) && !this.managerOf(s.id) && (this.can('guess') || !t.stock) && !this.priceWait(s).length ? m : null;
    },
    dayProfit() { const L = this.S.ledger.filter(l => l.day < this.S.day).slice(-7); return L.length ? avg(L, l => l.sales || 0) * .35 : 500; }, // about what one good day is worth
    dangers() { // what will hurt you soon if you do nothing, the worst first: [{ k, w, t, go }]
      const S = this.S, L = [], put = (k, w, t, go) => L.push({ k, w, t, go }); if (!S.flow || !S.day) return L;
      const x = S.day > 5 ? this.lasts() : null; if (x && x.red) put('cash', 96, 'You owe more than you have. See why', 'evening'); else if (x && x.days < 11) put('cash', x.days < 4 ? 98 : 78, `Your money runs out in ${many(x.days || 1, 'day')}. See why`, 'evening');
      if (S.cash >= 0 && this.payees().some(p => p.late && p.due > 0)) put('wages', 94, `Pay the salaries you owe: ₱${num(this.payroll())}`, 'people:pay');
      if (!S.sick && this.energyOn) { const nx = S.day + 1, E = this.energyOn(S.day + 7), D1 = [1, 2, 3, 4, 5, 6, 7].map(i => S.day + i), down = D1.find(d => E[d] !== undefined && E[d] <= 4), rest = D1.slice(0, 3).some(d => this.planFor(d).k === 'rest');
        if (down && down - S.day < 5) put('rest', down - S.day < 3 ? 97 : 84, `You collapse on ${D7[this.dow(down)]}. Plan a day of rest`, 'rest'); else if (S.health < 35 && !rest && !this.stays()) put('rest', 72, `You are worn out. Plan a day of rest`, 'rest'); void nx; }
      if (this.dkOn()) { const big = Math.max(SHOWN, this.dayProfit() * .4), P = this.constructor.PAPERS; for (const p of this.dkMine()) { const v = -this.dkLose(p), d = P[p.k], n = (p.need ? p.due : this.dkBegin(p)) - S.day, t = this.dkLow(p, d.t), w = Math.min(14, v / big * 4); if (v < big || p.due < S.day) continue;
          if (p.need) { if (n < 3) put('paper', 79 + w, `The office waits for you: ${t}, or you pay ₱${num(r10(v))}`, 'paper:' + p.n); } else if (n < 0) put('paper', 66 + w, `Late, but still half the fine: ${t}`, 'paper:' + p.n); else if (n < 2) put('paper', 77 + w, `${d.steps ? `Start ${n ? 'by tomorrow' : 'today'}: ${t}` : `${this.dkText(p, d.t)}. Decide ${n ? 'by tomorrow' : 'today'}`}, or it costs ₱${num(r10(v))}`, 'paper:' + p.n); } }
      if (S.taxDay - S.day < 22 && S.day > 20) { const n = S.taxDay - S.day, x = this.next30().L.find(x => x.k === 'tax'), miss = x ? -x.after : 0; if (miss > SHOWN) put('tax', n < 4 ? 97.5 : n < 8 ? 92 : 80, `The tax ${n < 1 ? 'today' : n < 2 ? 'tomorrow' : `in ${n} days`}: you will be ₱${num(r10(miss))} short. Plan it now`, 'jar:see:tax'); }
      const one = Math.max(100, this.dayProfit()); for (const s of S.shops) { const d = this.doomOf(s), H = s.hist.filter(h => h.open).slice(-7), v = H.length ? avg(H, h => h.profit) : 0, name = this.called(s); if (s.sale) continue;
        if (d && d.known) put('doom', 74 + Math.min(14, Math.max(0, -v) / one * 20), `The ${name} cannot be saved. Sell or close it`, 'doom:' + s.id);
        else if (S.shops.length > 1 && H.length > 6 && v < -Math.max(150, one * .05) && S.day - (s.opened || 0) > 20 && !s.work) put('loss', 62 + Math.min(14, -v / one * 20), `The ${name} loses ₱${num(r10(v))} a day. See why`, 'pick:' + s.id); }
      for (const p of Object.values(S.staff)) if (p.caught && !p.quit && this.where(p.id)) put('thief', 82, `${p.name} takes your money. Decide what to do`, 'quiz:' + p.id);
      for (const s of S.shops) { const m = this.thinPrice(s); if (m) put('price', 60 + (1 - m.f) * 20, `You kept ₱${num(m.was)} on each ${D.TYPES[s.type].item}, now ₱${num(Math.max(0, m.now))}. Check your price`, 'row:price:' + s.id); }
      return L.sort((a, b) => b.w - a.w);
    },
    cashPast() { // the last finished day: { day, shops, cash, L: [[why, pesos]] }, the biggest reason first
      const S = this.S, l = S.ledger.filter(l => l.day < S.day || S.phase !== 'day').slice(-1)[0]; if (!l || !l.day) return null; let cash = 0; for (const k in l) if (k !== 'day' && typeof l[k] === 'number') cash += l[k];
      const shops = Math.round(S.shops.reduce((a, s) => a + ((s.hist.find(h => h.day === l.day) || {}).profit || 0), 0)), v = (...k) => k.reduce((a, x) => a + (l[x] || 0), 0), L = [['your own food and home', v('home')], ['upgrades and building', v('build', 'repair')], ['sold, but paid later', v('later')], ['old sales, paid to you', v('got')], ['salaries you did not pay yet', v('kept')], ['salaries from before, paid out', v('paid')], ['your supplier', v('ontab', 'tabpaid')], ['the tax jar', v('jar')], ['tax', v('tax')], ['loans', v('loanIn', 'loanOut')], ['fines', v('fines')], ['orders paid in advance', v('adv')], ['papers and offices', v('bills', 'other')]].map(([t, n]) => [t, Math.round(n)]).filter(x => Math.abs(x[1]) > 9).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
      return { day: l.day, shops, cash: Math.round(cash), L };
    },
    doctor() { return Math.round(this.living() * 3 / 50) * 50; }, // what a collapse costs, besides three days in bed
    // ---- a higher price ------------------------------------------------------------------------------
    shyAt(s, p) { const was = s.shyP || s.price, up = p / was - 1; return up < SMALL ? 0 : Math.min(SHY.most, Math.round(up * SHY.f * 100) / 100); }, // how many of your customers stay away at first when one costs p from tomorrow
    shyOn(s, day) { const x = s.shy, n = x ? day - x.from : 0; return x && n > 0 && n <= SHY.days ? x.by * (1 - (n - 1) / SHY.days) : 0; }, // and how many of them on this day. Every day some come back
    shyNight() { for (const s of this.S.shops) { const by = s.shyP ? this.shyAt(s, s.price) : 0; if (by) s.shy = { from: this.S.day, by: Math.min(SHY.most, by + this.shyOn(s, this.S.day + 1)) }; else if (s.shy && this.S.day - s.shy.from >= SHY.days) delete s.shy; s.shyP = s.price; } },
    // ---- the next business, in pesos a day ---------------------------------------------------------------
    pathIf(s, to) { // { now, first: with the people you have, later: when everybody knows the work and the place has what it needs, crew }. It tries the change on a copy of the game, so nothing really happens
      const S = this.S, H = s.hist.filter(h => h.open).slice(-7); if (H.length < 3 || !D.TYPES[to]) return null; const key = [S.day, S.phase, s.id, s.type, to, s.staff.length, Object.keys(s.gear).length, s.price].join(), C = this.ifs = this.ifs || {}; if (C[key]) return C[key]; for (const k in C) if (!k.startsWith(`${S.day},`)) delete C[k];
      const g = Object.create(this.constructor.prototype); g.S = JSON.parse(JSON.stringify({ ...S, mid: undefined, feed: [], inbox: [], events: [] })); g.T = { walkers: [], shops: {}, fx: [] }; g.fields = {}; g.onSave = null; const q = g.shop(s.id); delete q.work; q.sale = 0; g.become(q, to, true); delete q.learn;
      const t = D.TYPES[to], day = () => { const L = []; for (let d = S.day + 1; d < S.day + 8; d++) { const A = g.planFor(d), x = g.expect(q, d, A.k === 'shop' && A.id === q.id); if (!x.n && g.weather(d) === 'storm') continue; const keep = q.price - g.unitCost(q), two = .13 * g.works1(q, 'more') * x.n * keep, waste = t.stock ? .07 * x.n * g.unitCost(q) * (1 - .66 * g.works1(q, 'keep')) : 0; L.push(x.left + two - waste); } return r10(avg(L, v => v)); }, first = day();
      let n = 0; g.S.craft = g.S.craft || {}; g.S.craft[to] = 1; if (g.S.first && g.S.first.type === to) g.S.first.v = 1; for (const i of q.staff) if (g.S.staff[i]) Object.assign(g.S.staff[i], { trained: 1 }); for (const [k] of D.GEAR[to]) { q.gear[k] = 1; (q.use = q.use || {})[k] = 100; } q.rep = Math.max(q.rep, 65);
      while (q.staff.length < Math.min(g.slotsOf(q), g.needed(q)) && n++ < 9) { const p = { id: -n, name: '', skill: .6, honest: true, learn: 1, trained: 1, wage: r10(450 * this.wages()), days: 40, wd: n, loyal: 0, alone: 0, beside: 0 }; g.S.staff[p.id] = p; q.staff.push(p.id); }
      return C[key] = { now: r10(avg(H, h => h.profit)), first, later: Math.max(first, day()), crew: q.staff.length, more: n, gear: D.GEAR[to].reduce((a, [k]) => a + D.gearCost(to, k), 0) };
    },
  };
  const put = Sim => {
    const P = Sim.prototype; for (const k in add) { if (P[k]) throw Error('name taken: ' + k); P[k] = add[k]; } Sim.SHY = SHY;
    const wrap = (k, f) => { const was = P[k]; if (!was) throw Error('not there: ' + k); P[k] = function (...a) { return this.S.flow && this.S.idle !== undefined ? f.call(this, (...b) => was.apply(this, b.length ? b : a), ...a) : was.apply(this, a); }; };
    wrap('demand', function (f, s, day) { const n = f(); return n ? n * (1 - this.shyOn(s, day)) : n; });
    { const was = P.sweep; P.sweep = function () { const S = this.S; if (S.flow && S.events.some(e => e.warn)) S.inbox = (S.inbox || []).filter(e => !e.warn); return was.call(this); }; } // a new warning takes the place of the old one
    wrap('idleNight', function (f, ...a) { this.shyNight(); return f(...a); });
    wrap('pathDay', function (f, s, to) { const p = this.pathIf(s, to); return p ? p.later : f(); });
    wrap('become', function (f, s, ...a) { const r = f(); delete s.shy; delete s.shyP; return r; });
    wrap('bust', function (f) { f(); for (const s of this.S.shops) { delete s.shy; delete s.shyP; } });
    wrap('dkNight', function (f) { // what being late cost you goes to your phone, and is shown over the town
      const S = this.S, old = new Set(this.dk().log), had = new Set(this.dk().L.filter(p => p.need).map(p => p.n)), r = f(), L = this.dk().log.filter(x => !old.has(x) && x.m < 0 && (x.late || x.came && !x.good)), sum = -L.reduce((a, x) => a + x.m, 0); if (sum >= SHOWN) { const x = L.slice().sort((a, b) => a.m - b.m)[0]; S.events.push({ type: 'note', fine: 1, t: `You paid ₱${num(sum)}`, x: `${x.late || x.t}${x.lt || x.of ? `: ${x.late ? x.lt : x.of}` : ''}.${L.length > 1 ? ` And ${L.length - 1} more.` : ''}`, go: ['See what came of it', 'desk:'] }); }
      const P1 = this.constructor.PAPERS; for (const p of this.dk().L) if (p.need && !had.has(p.n)) S.events.push({ type: 'note', fine: 1, t: 'The office waits for something', x: `${this.dkText(p, P1[p.k].miss)}. Until you take care of it, “${this.dkLow(p, P1[p.k].t)}” stands still. You have ${p.due - S.day} days.`, go: ['See it on your desk', 'paper:' + p.n] }); return r;
    });
  };
  if (node) module.exports = put; else put(root.Sim);
})(typeof window !== 'undefined' ? window : this);
