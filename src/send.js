// Sending somebody from the office on an errand: looking for land, finding people, papers at city hall, suppliers. They are gone for some days and come back with something. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, low = t => t[0].toLowerCase() + t.slice(1), KEEP = 10, REST = 14;
  const GOOD = { land: ['accountant', 'ops'], hire: ['hr'], office: ['hr'], step: ['ops', 'buyer'], sup: ['buyer'], ask: ['marketing', 'buyer', 'care'], bank: ['accountant', 'bookkeeper'], run: ['ops', 'marketing'], check: ['auditor', 'accountant', 'bookkeeper'] }; // check: only they can read the numbers // who is as good at it as a liaison
  const DAYS = { land: 3, hire: 2, office: 2, sup: 2, ask: 1, lot: 1, supply: 1, permit: 2, bank: 1, run: 1 }, MOST = 4; // so many errands on one list
  const add = {
    outOf(role) { const p = this.deskOf(role); return p && p.out || null; },
    onlyYou(e) { return /^(hearing|sorry|road\d|trip\d|tie-(pal|sup)-)/.test(e.id); }, // court, saying sorry, investors, trips abroad and friends: they want to see you
    bankFree() { const S = this.S; return this.recs() >= 2 && S.day > 30 && !S.loans.some(l => l.kind === 'bank') && !S.bankOk && !S.shield && !S.slump; },
    taskId(a) { return a.k === 'step' ? `step:${a.id}:${a.st}` : a.k === 'bank' ? 'bank' : a.k === 'errand' ? 'own:' + a.id : ''; }, // from something you could do yourself
    tasks() { // what somebody could do for you now: { id, kind, days, t, s, own: it would cost you a day of your own }
      const S = this.S, T = [], on = id => !!this.sentFor(id), put = (id, kind, days, t, s, own) => on(id) || T.push({ id, kind, days, t, s, own: !!own }), nx = S.day + 1, had = k => S.day - ((S.sent || {})[k] || -99) < REST || (S.found || []).some(f => f.kind === k);
      for (const id in S.deals) { const d = S.deals[id]; if (d.state !== 'signed' && d.state !== 'running') continue; for (const st in D.STEPS) if (!d.steps[st] && !this.planned('step', id, nx, st)) put(`step:${id}:${st}`, 'step', DAYS[st], D.STEPS[st].label, `For the ${low(D.TYPES[id].name)}`, true); }
      if (this.bankFree() && !this.planned('bank', 0, nx)) put('bank', 'bank', DAYS.bank, 'Apply for a bank loan', 'It was on your own list', true);
      for (const e of S.errands) if (!this.onlyYou(e) && e.from <= nx && nx <= e.until && !this.planned('errand', e.id, nx)) { const kind = /^rivals-/.test(e.id) ? 'ask' : /^tie-find-/.test(e.id) ? 'sup' : 'run'; put('own:' + e.id, kind, DAYS[kind], e.label, 'It was on your own list', true); }
      const need = S.shops.filter(s => s.staff.length < this.slotsOf(s)).sort((a, b) => this.needed(b) - b.staff.length - this.needed(a) + a.staff.length)[0]; if (need && !had('hire')) put('hire:' + need.id, 'hire', DAYS.hire, 'Find somebody good', `For the ${this.called(need)}${this.needed(need) > need.staff.length ? '. It needs one more' : ''}`);
      if (S.shops.length > 1 && !had('land')) put('land', 'land', DAYS.land, 'Look for land', 'Owners who sell a little cheaper');
      const k = Object.keys(D.STYLES).filter(q => this.supSpend(q) && this.canAsk(q) && !S.errands.some(e => e.id === 'tie-find-' + q)).sort((a, b) => this.supSpend(b) - this.supSpend(a))[0]; if (k) put('sup:' + k, 'sup', DAYS.sup, 'Find a cheaper supplier', `For ${low(D.STYLES[k].name)}`);
      if (this.checkRoles().length) for (const s of S.shops) if (!this.checkNo(s) && this.suspect(s).lv > 1) put('check:' + s.id, 'check', this.checkTask('check:' + s.id).days, `Check the money of the ${this.called(s)}`, this.suspect(s).t);
      return T;
    },
    byId(id, T) { const [k, a, b] = id.split(':'); return T.find(t => t.id === id) || this.hdTask && (k === 'own' || k === 'step') && this.hdTask(k === 'own' ? { k: 'errand', id: id.slice(4) } : { k, id: a, st: b }) || this.checkTask(id); }, // any shop can be checked. Only the odd ones are on the list
    inTime(task, p, done) { // an errand of your own list can have a last day, and nobody checks on themselves
      const e = task.kind === 'run' && this.S.errands.find(q => 'own:' + q.id === task.id); return !e || done <= e.until && (e.ok || {}).snoop !== p.id;
    },
    fit(role, kind) { const r = this.jobOf(role); return r === 'liaison' || GOOD[kind].includes(r); },
    carriers(task) { // the same people, and a liaison who is out can do it after the other errands: { ..., back, add }
      const L = this.runners(task).map(r => ({ ...r, back: this.S.day + 1 + r.days })), p = L.some(r => r.job === 'liaison') ? null : this.teamOf('liaison').sort((a, b) => this.outTill(a) - this.outTill(b))[0], t = p && p.out ? this.outTill(p) : 0; if (t && task.kind !== 'check' && (p.out.then || []).length < MOST - 1 && this.inTime(task, p, t + task.days - 1)) L.unshift({ role: this.deskKey(p), job: 'liaison', p, good: true, days: task.days, lose: 0, back: t + task.days, add: true }); return L;
    },
    runners(task) { // who could go, one of each job, and the one whose desk matters least: { role: the key of the person, job, p, days, good, lose: what their desk brings in a day }
      return Object.keys(this.S.office).filter(r => task.kind !== 'check' || GOOD.check.includes(r)).map(r => this.teamOf(r).slice().reverse().find(p => !p.out && this.inTime(task, p, this.S.day + task.days + (this.fit(r, task.kind) ? 0 : 1)))).filter(Boolean).map(p => { const role = this.deskKey(p), job = this.jobOf(role), good = this.fit(role, task.kind); return { role, job, p, good, days: task.days + (good ? 0 : 1), lose: Math.round(this.earnedBy(role) / 10) * 10 }; }).sort((a, b) => (b.job === 'liaison') - (a.job === 'liaison') || b.good - a.good || a.lose - b.lose);
    },
    sentFor(id) { // who is on that errand: { role, p, day: when it is done }. One person can have a list, and does one after the other
      for (const { key: role, p } of this.crew()) { const o = p.out; if (!o) continue; if (o.id === id) return { role, p, day: o.back }; let day = o.back; for (const x of o.then || []) { day += x.days; if (x.id === id) return { role, p, day }; } } return null;
    },
    outTill(p) { return p.out ? (p.out.then || []).reduce((a, x) => a + x.days, p.out.back) : 0; }, // the day they are at their desk again
    papers(id) { return this.tasks().filter(t => t.id.startsWith(`step:${id}:`) && !this.planned('step', id, 0, t.id.split(':')[2])); }, // what is still open before that business can start
    paperRuns(id) { // who could do all of it, one after the other: { role, p, good, lose, n, back }
      const L = this.papers(id); return L.length ? this.carriers(L[0]).filter(r => !r.add || (r.p.out.then || []).length + L.length < MOST).map(r => ({ ...r, n: L.length, back: (r.add ? this.outTill(r.p) : this.S.day + 1) + L.reduce((a, t) => a + t.days + (r.good ? 0 : 1), 0) })) : [];
    },
    sendOff(id, role) { // id: one errand, or a list
      const S = this.S, T = this.tasks(), X = [].concat(id).map(i => this.byId(i, T)), x = X[0], r = X.length && X.every(Boolean) && this.runners(x).find(q => q.role === role); if (!r) return false;
      r.p.out = { id: x.id, kind: x.kind, t: x.t, s: x.s, back: S.day + r.days + 1, good: r.good }; if (X.length > 1) r.p.out.then = X.slice(1).map(t => this.later1(t, role)); return this.gone(X, r.p);
    },
    later1(t, role) { return { id: t.id, kind: t.kind, t: t.t, s: t.s, days: t.days + (this.fit(role, t.kind) ? 0 : 1) }; },
    gone(X, p) { // it is theirs now: not on your own days any more
      const S = this.S; for (const t of X) { (S.sent = S.sent || {})[t.kind] = S.day; for (const d in S.plan) if (+d > S.day && this.taskId(S.plan[d]) === t.id) delete S.plan[d]; } return this.outTill(p);
    },
    give(id, role) { // send them now, or, if your liaison is out already, put it at the end of the list
      const p = this.deskOf(role); if (!p || !p.out) return this.sendOff(id, role); const T = this.tasks(), X = [].concat(id).map(i => this.byId(i, T)); if (!X.length || !X.every(Boolean) || (p.out.then || []).length + X.length >= MOST || !X.every(x => this.carriers(x).some(r => r.role === role))) return false;
      p.out.then = (p.out.then || []).concat(X.map(t => this.later1(t, role))); return this.gone(X, p);
    },
    stillOpen(x) { // is the next one on the list still needed?
      const S = this.S, [k, a, b] = x.id.split(':'), d = S.deals[a]; if (k === 'step') return !!d && !!d.steps && (d.state === 'signed' || d.state === 'running') && !d.steps[b] && !this.planned('step', a, 0, b); if (k === 'bank') return this.bankFree(); if (k === 'own') return S.errands.some(e => e.id === x.id.slice(4)); return true;
    },
    sendMorning() {
      const S = this.S; this.liaisonCands(); S.found = (S.found || []).filter(f => f.until > S.day && (f.kind !== 'hire' || this.shop(f.shop) && f.L.some(i => S.pool.some(p => p.id === i))));
      for (const { key: role, p } of this.crew()) { const o = p.out; if (o && S.day >= o.back) { delete p.out; this.cameBack(role, p, o); } }
    },
    cameBack(role, p, o) {
      const S = this.S; let [k, a, b] = o.id.split(':'); const desk = this.jobOf(role), done = (t, x) => { this.offNote(desk, t); S.events.push({ type: 'note', t: p.out ? `${p.name}: one thing done` : `${p.name} is back`, x: x || t }); }, rest = (o.then || []).map(x => ({ kind: o.kind, s: o.s, ...x })).filter(x => this.stillOpen(x)), nx = rest[0], go = did => { if (nx) p.out = { id: nx.id, kind: nx.kind, t: nx.t, s: nx.s, back: S.day + nx.days, good: this.fit(role, nx.kind), then: rest.slice(1), ...(did ? { did } : {}) }; }, open = f => { const n = S.foundN = (S.foundN || 0) + 1; S.found.push({ n, by: p.name, role, until: S.day + KEEP, ...f }); S.events.push({ type: 'found1', n }); };
      if (k === 'step') { const d = S.deals[a], s = this.shop(a), live = !!d && !!d.steps && (d.state === 'signed' || d.state === 'running'), did = o.did || []; if (live && !d.steps[b]) { d.steps[b] = true; if (s) delete s.missing[b]; did.push(b); }
        if (nx && nx.id.startsWith(`step:${a}:`)) { go(did); if (did.includes(b)) this.say(`${p.name}: ${low(D.STEPS[b].label)}, done. Next: ${low(nx.t)}.`, 'good'); return; } go(); // more for the same business: one card at the end
        if (!did.length) return done(live ? 'That was done already.' : 'Nobody needs it any more.'); if (did.length > 1) return done(`Did ${did.length} things for the ${low(D.TYPES[a].name)}.`, `${did.map(q => ({ lot: 'The lot is checked', supply: 'There is a supplier', permit: 'The permit is here' })[q]).join('. ')}. You do not have to go anywhere for the ${low(D.TYPES[a].name)}.`); b = did[0]; return done(`${{ lot: 'Checked the lot', supply: 'Found a supplier', permit: 'Got the permit' }[b]} for the ${low(D.TYPES[a].name)}.`, `${{ lot: 'The lot is on the busy corner.', supply: 'There is a supplier now, at a fair price.', permit: 'City hall stamped the permit.' }[b]} One thing less for you to do for the ${low(D.TYPES[a].name)}.`); }
      go(); if (k === 'bank') { if (!this.bankFree()) return done(S.slump ? 'The bank takes no papers now.' : 'That was done already.'); S.bankOk = S.day + 9; return done('The bank has your records.', 'The bank has your records. They will answer in 9 days.'); }
      if (k === 'check') { const e = this.checked(a, p.name, desk, p); return e ? this.offNote(desk, `Checked the money of the ${this.called(this.shop(a))}.`) : done('That shop is not ours any more.'); }
      if (k === 'own' || k === 'sup') { // the same as if you went, told by them
        const e = k === 'own' && S.errands.find(q => q.id === o.id.slice(4)); if (k === 'own' && !e) return done('Nobody needs it any more.'); let t = ''; const n = S.events.length; this.say = x => { t = t || x; }; this.goer = p.name;
        try { if (e) { S.errands = S.errands.filter(q => q !== e); this.apply(e.ok); } else this.visited('find-' + a); } finally { delete this.say; delete this.goer; }
        t = (t || '').replace(/^You /, `${p.name} `).replace('would you', 'we').replace('while you watched', `while ${p.name} watched`); if (S.events.length > n) return this.offNote(desk, t || o.t); return done(t || o.t); } // a card of its own tells it already
      if (k === 'land') { const R = D.LOTS, mine = Object.keys(R).filter(i => !S.land[i] && this.shop(i)).sort((x, y) => this.lotRent(y) - this.lotRent(x)).slice(0, 2), free = Object.keys(R).filter(i => !S.land[i] && !this.shop(i)).sort((x, y) => this.landPrice(x) - this.landPrice(y)), L = mine.concat(free.slice(0, 6).sort(() => this.rnd() - .5)).slice(0, 3); // never so cheap that buying and selling again pays: selling costs 6%
        if (!L.length) return done('Nobody sells anything now.'); this.offNote(desk, `Found ${L.length} pieces of land.`); return open({ kind: 'land', L: L.map(i => ({ id: i, was: this.landPrice(i), c: Math.round(this.landPrice(i) * (1 - (o.good ? .03 : .01) - .02 * p.skill * this.rnd()) / 1000) * 1000 })) }); }
      const s = this.shop(a); if (!s) return done('That shop is not ours any more.'); const L = []; for (let i = 0; i < (o.good ? 3 : 2); i++) { const q = this.applicant(), was = q.skill; q.skill = Math.max(q.skill, .5 + this.rnd() * .4); q.wage += Math.round((q.skill - was) * 11) * 10; q.honest = q.honest || this.rnd() < .7; q.seen = S.day; if (o.good) q.bg = { bad: false, t: 'Asked the last boss. Nothing bad.', day: S.day }; S.pool.push(q); L.push(q.id); }
      this.offNote(desk, `Found ${L.length} people for the ${this.called(s)}.`); open({ kind: 'hire', shop: s.id, L });
    },
    foundTake(n, id) { // you choose one of what they brought
      const S = this.S, f = (S.found || []).find(q => q.n === n); if (!f) return false;
      if (f.kind === 'hire') { if (!this.hire(+id, f.shop)) return false; f.L = f.L.filter(i => i !== +id); } else { const x = f.L.find(q => q.id === id); if (!x || S.land[id] || S.cash < x.c) return false; this.book('land', -x.c); S.land[id] = { paid: x.c, day: S.day }; }
      S.found = S.found.filter(q => q !== f); return true;
    },
    foundDrop(n) { this.S.found = (this.S.found || []).filter(q => q.n !== n); },
    // who wants to be your liaison: own dice, so the rest of the town stays as it was
    liaisonCands() { const S = this.S, c = S.cands.liaison; if (S.office.liaison || c && S.day - c.seen < 7) return; const next = S.nextId; let x = (S.day + 3) * 48271 + 77; this.rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; for (let i = 0; i < 5; i++) this.rnd(); try { const p = this.applicant(); p.id = 1e6 + (S.offId = (S.offId || 0) + 1); p.seen = S.day; p.role = 'liaison'; p.note = this.pick(['Knows everybody at city hall.', 'Drove a jeepney for ten years. Knows every street.', 'Sold land for an uncle.', 'Delivered papers for a law office.']); p.wage = Math.round(D.OFFICE.liaison.wage * (1 + this.reach() * .3) * (.9 + this.rnd() * .25) / 10) * 10; S.cands.liaison = p; } finally { delete this.rnd; S.nextId = next; } },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
