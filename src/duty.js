// The owner's desk: papers with a day on them, hours that run out, and office people who take the work that is really theirs. Content: papers.js. Works only while S.flow is on. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, { P, STAGE } = node ? require('./papers.js') : root.PAPERS, BY = {}; for (const p of P) BY[p.k] = p;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), low = t => t[0].toLowerCase() + t.slice(1), up = t => t ? t[0].toUpperCase() + t.slice(1) : '', near = n => { const a = Math.abs(n), s = a < 1000 ? 10 : a < 20000 ? 50 : a < 200000 ? 500 : 5000; return Math.round(n / s) * s; };
  const MOST = 8, NIGHT = 5, LEAST = .5, ALSO = { bookkeeper: ['accountant', 'auditor'], accountant: ['bookkeeper', 'auditor'], care: ['marketing'], marketing: ['care'], liaison: ['lawyer', 'ops'], lawyer: ['liaison'], hr: ['ops', 'trainer'], trainer: ['hr'], auditor: ['accountant', 'bookkeeper'], buyer: ['ops'], ops: ['liaison'] }; // who does it when nobody has the job: half as quick. And everybody in an office can stand in a line at city hall
  const names = L => L.length > 3 ? `${L.length} new people` : L.length < 2 ? L[0] || 'Somebody' : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1];
  const WORTH = { rep: .2, mood: .9, h: -.1, who: .35, me: .02 };
  const add = {
    dkOn() { return !!this.S.flow && this.S.idle !== undefined; },
    dk() { const S = this.S; if (!S.dk && S.day > 30) { const old = S.day; for (const p of Object.values(S.staff)) p.enq = 1; S.dk = { h: 4, n: 0, L: [], log: [], rule: {}, rules: Math.min(4, this.crew().length / 3), mods: [], last: { name: old, permit: old, receipts: old }, later: [], since: old - 12 }; } return S.dk = S.dk || { h: 4, n: 0, L: [], log: [], rule: {}, rules: 0, mods: [], last: {}, later: [], since: S.day }; },
    // ---- how far the business is --------------------------------------------------------------------------
    stageNo() { const S = this.S, n = S.shops.length, o = this.crew().length, p = Object.values(S.staff), h = p.some(q => q.head || q.manager); return n > 11 || S.pub ? 6 : n > 2 && o > 2 || n > 3 && o > 1 || n > 4 && o ? 5 : n > 2 ? 4 : n > 1 || h || p.length > 3 ? 3 : p.length ? 2 : 1; },
    dkUnit(p) { const s = this.shop(p.shop); return p.all || !s ? this.S.shops.reduce((a, q) => a + this.dayWorth(q), 0) * (this.S.shops.length > 3 ? .7 : 1) : this.dayWorth(s); }, // what one normal day earns: the measure for all sums
    dkFits(d, s) {
      const S = this.S, t = D.TYPES[s.type], n = s.staff.length, all = Object.keys(S.staff).length; return (d.f || '').split(' ').filter(Boolean).every(f => ({ food: t.style === 'food', goods: t.style === 'goods', service: !!t.service, stuff: t.cost > t.price * .15, staff: n > 0, two: n > 1, ten: all > 9, many: S.shops.length > 2, rent: !S.land[s.id], gear: Object.keys(s.gear).length > 0, rules: this.dk().rules > 3, enrolled: Object.values(S.staff).some(p => p.enr), vat: S.ledger.slice(-28).reduce((a, l) => a + (l.sales || 0), 0) * 13 > 3e6 })[f]);
    },
    // ---- a new paper ---------------------------------------------------------------------------------------
    dkNew(k, s, x) {
      const S = this.S, K = this.dk(), d = BY[k], t = D.TYPES[s.type], st = s.staff.map(i => S.staff[i]).filter(Boolean), a = x && x.who ? S.staff[x.who] : st.length ? st[Math.floor(this.rnd() * st.length)] : null, b = st.find(q => q !== a), sp = (D.SUPPLIERS[t.style] || ['Your supplier'])[this.sup(t.style) ? this.sup(t.style).at : 0], g = D.GEAR[s.type].find(q => s.gear[q[0]]);
      const p = { n: ++K.n, k, shop: s.id, day: S.day, due: S.day + d.d, all: d.all || 0, u: 0, by: 0, w: { shop: this.called(s), item: t.item, items: D.many(t.item), who: a ? a.name : 'Somebody', who2: b ? b.name : 'the others', sup: sp, gear: g ? low(g[1]) : 'counter' }, id: a ? a.id : 0, todo: d.hh, ...x }; delete p.who; p.u = Math.max(300, this.dkUnit(p)); K.L.push(p); K.last[k] = S.day; this.dkGive(p); return p;
    },
    dkText(p, t) { return up(String(t || '').replace(/\{(\w+)\}/g, (_, w) => p.w[w] || '')); },
    dkLow(p, t) { const x = this.dkText(p, t); return [p.w.who, p.w.who2, p.w.sup, p.w.pal].some(w => w && x.startsWith(w)) ? x : low(x); }, // in the middle of a sentence: a name keeps its capital
    dkOpts(p) { // what can be done with it: [{ i, t, fx }]
      const d = BY[p.k]; if (p.need) return [{ t: 'Take care of it yourself', fx: { h: 1 }, own: 1 }, { t: 'Pay somebody to do it', fx: { m: -.15 } }].map((o, i) => ({ i, ...o })); if (!d.duty) return d.o.map((o, i) => ({ i, ...o })); const c = d.cost || 0; return [{ t: 'Do it yourself', fx: { h: d.h + .5 * Math.max(0, (p.ids || []).length - 1), ...(c ? { m: -c } : {}) }, own: 1 }, { t: 'Pay somebody outside', fx: { m: -(c + d.fee) } }, ...(d.more || []).map(([t, fx]) => ({ t, fx }))].map((o, i) => ({ i, ...o }));
    },
    dkPeso(p, m) { return near(m * p.u); },
    dkGain(fx, bold) { // what an option is worth, as somebody who knows the business sees it. 1 = one normal day
      let v = (fx.m || 0) + (fx.rule || 0) * -.1 + (fx.off ? .5 : 0) + (fx.cut || 0) * .5; for (const k in WORTH) v += (fx[k] || 0) * WORTH[k]; for (const [k, w] of [['dem', .85], ['cost', -.9], ['svc', .35]]) if (fx[k]) v += fx[k][0] * fx[k][1] * w; if (fx.r) v += fx.r[0] * this.dkGain(fx.r[2]) * (bold === undefined ? 1 : bold); return v;
    },
    // ---- what a choice does ----------------------------------------------------------------------------------
    dkDo(p, fx, by) {
      const S = this.S, K = this.dk(), L = p.all ? S.shops : [this.shop(p.shop)].filter(Boolean), one = S.staff[p.id]; if (fx.m) this.book('other', this.dkPeso(p, fx.m)); if (fx.rep) for (const s of L) s.rep = clamp(s.rep + fx.rep, 3, 100); if (fx.me) S.health = clamp(S.health + fx.me, 1, 100);
      for (const k of ['dem', 'cost', 'svc']) if (fx[k]) K.mods.push({ k, v: fx[k][0], till: S.day + Math.round(fx[k][1]), shop: p.all ? 0 : p.shop, t: this.dkText(p, BY[p.k].t) });
      if (fx.mood) for (const s of L) for (const i of s.staff) if (S.staff[i]) this.warm(S.staff[i], fx.mood); if (fx.who && one) this.warm(one, fx.who); if (fx.rule) K.rules = Math.round((K.rules + fx.rule) * 10) / 10; if (fx.cut) K.rules = Math.round(K.rules * (1 - fx.cut * .5) * 10) / 10;
      if (fx.r && this.rnd() < fx.r[0]) K.later.push({ day: S.day + fx.r[3], t: this.dkText(p, fx.r[1]), fx: fx.r[2], p: { ...p, w: p.w }, r: BY[p.k].r, by: by || 0 });
      if (BY[p.k].enrol) for (const q of (p.ids || [p.id]).map(i => S.staff[i]).filter(Boolean)) { if (fx.off) q.enr = 0; else { q.enr = 1; this.warm(q, .25); } q.enq = 1; }
    },
    // ---- official papers: handed in on one day, done many days later ------------------------------------------
    dkSteps(p, o) { const d = BY[p.k], f = o ? o.fx : {}; return !d.steps || f.off ? [] : f.fix ? [['The fixer “knows somebody”', 2]] : d.steps; }, // [[who works on it, days]]
    dkDays(p, o) { return this.dkSteps(p, o).reduce((a, x) => a + x[1], 0); },
    dkEnd(p) { const a = p.at; return a.till + 1 + a.L.slice(a.i + 1).reduce((n, x) => n + x[1], 0) + (p.need ? Math.max(0, this.S.day - a.till) : 0); }, // the morning it should be done
    dkAway() { return this.dk().L.filter(p => p.at).sort((a, b) => !!b.need - !!a.need || a.due - b.due); },
    dkHand(p, o, who, name) { // to the offices. who: me, out, staff
      const S = this.S, L = this.dkSteps(p, o); p.at = { i: 0, L, from: S.day, till: S.day + L[0][1] - 1, who, name: name || '', fx: { ...o.fx, h: 0, m: Math.max(0, o.fx.m || 0) }, t: o.t }; p.todo = 0; delete p.back; return p;
    },
    dkOffices(T) { // one day at the offices
      const S = this.S, K = this.dk(); for (const p of K.L.filter(q => q.at)) {
        const a = p.at, d = BY[p.k], t = this.dkLow(p, d.t); if (!p.hit && S.day >= p.due && !p.need) { p.hit = 1; const f = d.late[1], x = { m: (f.m || 0) * .5, rep: Math.min(0, f.rep || 0) * .5 }, u = this.dkPeso(p, x.m); this.dkDo({ ...p, id: 0 }, x); K.log.unshift({ n: p.n, day: S.day, k: p.k, t: 'Not finished in time. You pay half of the fine', came: 1, good: false, m: u, of: t }); K.new = (K.new || 0) + 1; T.push([`Not finished in time: ${t}.${u ? ` It costs ₱${Math.abs(u).toLocaleString('en-US')}.` : ''}`, 'bad']); }
        if (p.need || S.day < a.till) continue; const q = a.who === 'staff' && this.dkBy(p.by), risk = a.fx.fix ? 0 : a.who === 'me' ? .3 : a.who === 'out' ? .12 : clamp((1.05 - (q ? q.skill : .4)) * .45, .03, .4);
        if (!a.miss && this.rnd() < risk / a.L.length * 1.6) { a.miss = 1; if (a.who === 'staff') { a.till = S.day + 2; a.extra = 1; continue; } p.need = S.day; p.due = Math.max(p.due, S.day + 4 + a.L.slice(a.i + 1).reduce((n, x) => n + x[1], 1)); /* four days to bring it, and the days that the offices still need */ T.push([`They ask for something: ${t}. ${this.dkText(p, d.miss)}.`, 'bad']); continue; }
        if (this.rnd() < .12 && !a.slow) { a.slow = 1; a.till = S.day + 1 + Math.floor(this.rnd() * 2); continue; } a.slow = 0; a.i++; if (a.i < a.L.length) { a.till = S.day + a.L[a.i][1]; continue; }
        const fx = a.fx; delete p.at; this.dkDo(p, fx, p.by); if (a.who === 'staff' && a.slip) K.later.push(a.slip); this.dkDone(p, `Done after ${S.day + 1 - a.from} days`, a.who === 'staff' ? a.name : '', a.who === 'staff' ? { role: a.role } : { own: 1 }); K.new = (K.new || 0) + (a.who === 'staff' ? 0 : 1); T.push([`Done: ${t}.`, 'good']);
      }
    },
    dkDone(p, t, by, x) { const K = this.dk(), y = { n: p.n, day: this.S.day, k: p.k, t: this.dkText(p, BY[p.k].t), lt: this.dkLow(p, BY[p.k].t), c: this.dkText(p, t), by: by || '', ...x }; K.L = K.L.filter(q => q !== p); K.log.unshift(y); K.log.length = Math.min(K.log.length, 40); K.new = (K.new || 0) + (by ? 1 : 0); return y; },
    dkPaper(n) { return this.dk().L.find(p => p.n === +n); },
    dkCan(p, o) { const h = Math.max(LEAST, o.fx.h || 0), K = this.dk(), miss = Math.max(0, h - K.h), m = this.dkPeso(p, o.fx.m || 0); return { h, miss, tired: Math.ceil(miss * NIGHT), m, poor: m < 0 && this.S.cash < -m, weak: miss > 0 && this.S.health - miss * NIGHT < 10 }; },
    dkChoose(n, i) { // you decide
      const p = this.dkPaper(n), o = p && this.dkOpts(p)[i]; if (!o) return null; const c = this.dkCan(p, o); if (c.poor || c.weak) return null; const K = this.dk(); K.h = Math.max(0, K.h - c.h); if (c.tired) this.S.health = clamp(this.S.health - c.tired, 1, 100); const q = p.by && this.dkBy(p.by); if (p.need) { if (c.m) this.book('other', c.m); delete p.need; p.at.till = this.S.day + 1; return p; } if (BY[p.k].steps && this.dkSteps(p, o).length) { if (c.m < 0) this.book('other', c.m); p.by = 0; return this.dkHand(p, o, o.own ? 'me' : 'out'); } this.dkDo(p, o.fx); if (q && p.rec !== undefined) q.glad = clamp((q.glad || 0) + (p.rec === i ? .06 : -.04), -1, 1); return this.dkDone(p, o.t, '', { own: 1 });
    },
    // ---- who works on it -----------------------------------------------------------------------------------
    dkBy(id) { const c = this.crew().find(x => x.p.id === id); return c ? c.p : null; },
    dkRule(role) { return this.dk().rule[role] || 'some'; }, // ask: they bring you every decision. some: only the big ones. self: they decide alone
    dkSetRule(role, k) { if (!['ask', 'some', 'self'].includes(k)) return false; this.dk().rule[role] = k; for (const p of this.teamOf(role)) p.glad = clamp((p.glad || 0) + (k === 'self' ? .12 : k === 'ask' ? -.08 : .03), -1, 1); return true; },
    dkFor(p) { // who could do it: { q, k: how quick, first: they get it before the others }
      const d = BY[p.k], r = d.r, of = (x, k) => this.teamOf(x).map(q => ({ q, k })); if (!r) return []; let A = of(r, 1); if (A.length) return A; if (d.steps && !d.tax && (A = of('liaison', .8)).length) return A; for (const x of ALSO[r] || []) if ((A = of(x, .5)).length) return A; return d.steps && !d.tax ? this.crew().map(c => ({ q: c.p, k: .5 })) : [];
    },
    dkLoad(q) { return this.dk().L.filter(p => p.by === q.id && !p.back).reduce((a, p) => a + p.todo, 0); },
    dkPace(q) { return q.out ? 0 : 4.5 * (.55 + q.skill * .8) * ((q.hard || 0) >= this.S.day ? 1.6 : 1) * Math.pow(.95, this.dk().rules) * (1 + (q.glad || 0) * .15); }, // hours of this work a day
    dkGive(p, id) { const A = this.dkFor(p), x = id ? A.find(a => a.q.id === id) : A.find(a => a.first) || A.sort((a, b) => this.dkLoad(a.q) - this.dkLoad(b.q))[0]; if (!x) return false; p.by = x.q.id; p.slow = x.k; delete p.back; return true; },
    dkTake(n) { const p = this.dkPaper(n); if (!p || !p.by || p.at) return false; const q = this.dkBy(p.by); if (q) q.glad = clamp((q.glad || 0) - .05, -1, 1); p.by = 0; p.mine = 1; delete p.back; return true; },
    dkBold(q) { return ((q.id * 2654435761) >>> 0) % 3; }, // 0 careful, 1 in between, 2 bold. It is how they are
    dkThink(p, q) { // what they would do: { i, why }. As good as they are at it, and coloured by how they are
      if (!p.th || p.th.id !== q.id) { const b = [1.7, 1, .45][this.dkBold(q)], miss = (1.05 - q.skill) * .9 * (p.slow < 1 ? 1.5 : 1), L = this.dkOpts(p).filter(o => !o.own && !o.fx.come).map(o => ({ i: o.i, fx: o.fx, v: this.dkGain(o.fx, b) + (this.rnd() - .5) * 2 * miss })); if (!L.length) return null; L.sort((a, b) => b.v - a.v); const f = L[0].fx, w = [['r', f.r ? (this.dkGain(f.r[2]) < 0 ? -1 : 1) * f.r[0] * Math.abs(this.dkGain(f.r[2])) : 0], ['m', f.m || 0], ['dem', f.dem ? f.dem[0] * f.dem[1] * .85 : 0], ['cost', f.cost ? -f.cost[0] * f.cost[1] * .9 : 0], ['svc', f.svc ? f.svc[0] * f.svc[1] * .35 : 0], ['rep', (f.rep || 0) * .2], ['mood', (f.mood || 0) * .9]].sort((a, b) => b[1] - a[1])[0]; p.th = { id: q.id, i: L[0].i, why: w[1] > .05 ? w[0] : 'least', sure: L[1] ? L[0].v - L[1].v > .8 : true }; } return p.th;
    },
    dkOdds(p, o) { // how likely the bad or good turn is, as far as anybody here knows: { lo, hi } or null. Only somebody who does this for a living can tell
      if (!o.fx.r) return null; const A = this.dkFor(p).sort((a, b) => b.q.skill * b.k - a.q.skill * a.k)[0]; if (!A) return null; const w = (1.05 - A.q.skill) * .35 / A.k, h = ((p.n * 31 + o.i * 17 + A.q.id) % 11) / 10 - .5, c = clamp(o.fx.r[0] + h * w, .03, .97); return { lo: clamp(c - w / 2, .02, .95), hi: clamp(c + w / 2, .05, .98), q: A.q };
    },
    dkBig(p) { return this.dkOpts(p).some(o => Math.abs(o.fx.m || 0) > .9 || o.fx.r && Math.abs(o.fx.r[2].m || 0) > 1.2 || (o.fx.rep || 0) < -4); },
    dkWork() { // one day at their desks
      const S = this.S, K = this.dk(); for (const { q, role } of this.crew().map(c => ({ q: c.p, role: c.role }))) {
        let h = this.dkPace(q); q.did = 0; const mine = () => K.L.filter(p => p.by === q.id && !p.back && !p.at && p.todo > 0).sort((a, b) => a.due - b.due); for (let p = mine()[0]; p && h > .01; p = mine()[0]) { const x = Math.min(h / (1 / (p.slow || 1)), p.todo); p.todo = Math.max(0, p.todo - x); h -= x / (p.slow || 1); q.did += x; if (p.todo > .01) break; this.dkReady(p, q, role); }
        const over = this.dkLoad(q) / Math.max(1, this.dkPace(q)); if (!q.out) q.glad = clamp((q.glad || 0) + (over > 6 ? -.05 : q.glad < 0 ? .01 : q.glad > .5 ? -.01 : 0), -1, 1);
        if (over > 6 && !(q.cried > S.day - 14)) { q.cried = S.day; S.events.push({ type: 'note', t: `${q.name} cannot keep up`, x: `“There is work for ${Math.round(over)} days on my desk. Something will be late.” A second person in the team helps, or you take some of it yourself.`, bad: true, go: [`See the desk of ${q.name}`, 'desk:' + role] }); }
        if ((q.glad || 0) < -.85 && !(q.gone > S.day - 20)) { q.gone = S.day; S.events.push({ type: 'note', t: `${q.name} thinks about leaving`, x: 'Too much work, and too little to decide. Talk to them, take something off their desk, or say when something was good.', bad: true, go: [`See the desk of ${q.name}`, 'desk:' + role] }); } else if ((q.glad || 0) <= -.98 && this.rnd() < .12) { const key = this.deskKey(q); this.leaveDesk(key); for (const p of K.L) if (p.by === q.id) { p.by = 0; this.dkGive(p); } S.events.push({ type: 'note', t: `${q.name} left the office`, x: 'They said it was too much for one person. Their papers are back on your desk.', bad: true }); }
      }
    },
    dkReady(p, q, role) { // done, or ready for you to decide
      const S = this.S, d = BY[p.k], rule = this.dkRule(role), bad = clamp((1 - q.skill) * .34 * Math.pow(.84, this.dk().rules) * (p.slow < 1 ? 1.5 : 1) * (q.hard >= S.day ? 1.6 : 1), .01, .5), slip = t => { if (this.rnd() < bad) this.dk().later.push({ day: S.day + 5 + Math.floor(this.rnd() * 10), t, fx: { m: -.4 - this.rnd() * .7, rep: -1 }, p: { ...p }, r: role, by: q.id, slip: 1 }); };
      if (d.steps) { if (d.cost) this.book('other', this.dkPeso(p, -d.cost)); this.dkHand(p, { t: 'Done', fx: {} }, 'staff', q.name); p.at.role = role; const K = this.dk(), n = K.later.length; slip(`There was a mistake in “${this.dkLow(p, d.t)}”. ${q.name} did it in a hurry`); if (K.later.length > n) { const x = K.later.pop(); delete x.p.at; x.day += this.dkDays(p); p.at.slip = x; } return; }
      if (d.duty) { if (d.cost) this.book('other', this.dkPeso(p, -d.cost)); if (d.enrol) this.dkDo(p, {}); slip(`There was a mistake in “${this.dkLow(p, d.t)}”. ${q.name} did it in a hurry`); this.dkDone(p, 'Done', q.name, { role }); return; }
      const th = this.dkThink(p, q); if (rule === 'self' || rule === 'some' && !this.dkBig(p)) { const o = this.dkOpts(p)[th.i]; if (!o.fx.m || o.fx.m > 0 || S.cash > -this.dkPeso(p, o.fx.m)) { this.dkDo(p, o.fx, q.id); this.dkDone(p, o.t, q.name, { role, self: 1 }); return; } }
      p.back = S.day || 1; p.due = Math.max(p.due, S.day + 3); S.knock = { id: q.id, n: p.n, day: S.day };
    },
    // ---- you and them ----------------------------------------------------------------------------------------
    dkAsk(q, role) { // what worries you? What they say is true, as far as they can see it
      const S = this.S, K = this.dk(); if (q.asked === S.day && q.says) return q.says; q.asked = S.day; const R = K.later.filter(x => x.r === role || x.by === q.id).sort((a, b) => a.day - b.day)[0], over = this.dkLoad(q) / Math.max(1, this.dkPace(q)), v = this.rnd() < .25 + q.skill * .6; let t;
      if (R && v) t = R.by === q.id && R.slip ? `I am not sure about “${this.dkLow(R.p, BY[R.p.k].t)}”. I did it too quickly.` : `I think about “${this.dkLow(R.p, BY[R.p.k].t)}”. I would put some money aside. I think we hear about it in ${Math.max(1, R.day - S.day)} days or so.`; else if (over > 4) t = `The work. I have ${Math.round(over)} days of it in front of me.`; else if (this.dkRule(role) === 'ask' && (q.glad || 0) < .2) t = 'I bring you every small thing. I could decide more on my own, and you would have more time.'; else if (K.rules > 5) t = 'The rules. For every hour of work there is half an hour of forms.'; else t = ((r => r && r.line) (this.deskReport(role))) || 'Nothing. It is quiet, and that is good.'; return q.says = t;
    },
    dkPraise(q) { if (q.nice > this.S.day - 7) return false; q.nice = this.S.day; q.glad = clamp((q.glad || 0) + .3, -1, 1); return true; },
    dkPush(q) { if (q.hard >= this.S.day) return false; q.hard = this.S.day + 3; q.glad = clamp((q.glad || 0) - .2, -1, 1); return true; }, // three quick days, and more mistakes
    dkCheck(q) { // an hour of yours over their last work. Finds most mistakes before they cost something
      const K = this.dk(); if (K.h < 1) return null; K.h -= 1; const B = K.later.filter(x => x.slip && x.by === q.id), f = B.filter(() => this.rnd() < .85); K.later = K.later.filter(x => !f.includes(x)); q.glad = clamp((q.glad || 0) + (f.length ? -.05 : -.12), -1, 1); q.seen1 = this.S.day; return f.length;
    },
    dkRed(n) { const K = this.dk(); K.rules = Math.max(0, Math.round((K.rules + n) * 10) / 10); return K.rules; },
    // ---- every night -------------------------------------------------------------------------------------------
    dkMod(k, s, day) { const K = this.S.dk; return K ? K.mods.reduce((a, m) => a + (m.k === k && (!m.shop || m.shop === s.id) && (day === undefined ? this.S.day : day) <= m.till ? m.v : 0), 0) : 0; },
    dkMine() { return this.dk().L.filter(p => p.at ? p.need : !p.by || p.back).sort((a, b) => a.due - b.due); }, // what waits for you
    dkNight() {
      const S = this.S, K = this.dk(), a = S.act || {}; K.h = clamp(K.h + (S.sick > 0 ? 0 : a.k === 'rest' ? 4 : 1), 0, MOST); K.mods = K.mods.filter(m => m.till > S.day); delete S.knock; const T = [];
      for (const x of K.later.filter(x => x.day <= S.day)) { K.later = K.later.filter(q => q !== x); if (!x.p.all && !this.shop(x.p.shop)) continue; const g = this.dkGain(x.fx), u = this.dkPeso(x.p, x.fx.m || 0); this.dkDo(x.p, x.fx); K.log.unshift({ n: x.p.n, day: S.day, k: x.p.k, t: x.t, came: 1, good: g > 0, m: u, of: this.dkLow(x.p, BY[x.p.k].t) }); K.new = (K.new || 0) + 1; T.push([`${x.t}.${u ? ` ${u < 0 ? 'It costs' : 'It brings'} ₱${Math.abs(u).toLocaleString('en-US')}.` : ''}`, g < 0 ? 'bad' : 'good']); }
      this.dkOffices(T); this.dkWork(); for (const p of K.L.slice()) { if (!p.all && !this.shop(p.shop) || BY[p.k].enrol && !this.dkNames(p).length) { K.L = K.L.filter(q => q !== p); continue; } if (BY[p.k].duty && !p.by && !p.mine && !p.at && !p.back) this.dkGive(p); if (p.by && !this.dkBy(p.by)) { p.by = 0; this.dkGive(p); } if (S.day < p.due || p.at && !p.need) continue; const L = BY[p.k].late, u = this.dkPeso(p, L[1].m || 0), g = this.dkGain(L[1]); this.dkDo(p, L[1]); this.dkDone(p, '', '', { late: this.dkText(p, L[0]), m: u, good: g >= 0 }); K.new = (K.new || 0) + 1; if (g < -.2) T.push([`Too late: ${this.dkLow(p, L[0])}.${u < 0 ? ` It costs ₱${Math.abs(u).toLocaleString('en-US')}.` : ''}`, 'bad']); }
      if (T.length) { const x = T.find(q => q[1] === 'bad') || T[0]; this.say(x[0] + (T.length > 1 ? ` ${T.length - 1} more on your desk.` : ''), x[1]); } // one line a night, the rest is on the desk
      const on = S.shops.reduce((n, s) => n + s.staff.reduce((m, i) => m + (S.staff[i] && S.staff[i].enr ? S.staff[i].wage * .08 : 0), 0), 0); if (on > 1) this.book('bills', -Math.round(on));
      if (!this.learning() || S.day > 1) this.dkComing(); const g = this.stageNo(); if (!K.stage) K.stage = g; else if (g > K.stage) { K.stage = g; const x = STAGE[g]; S.events.push({ type: 'note', t: `Your work changes: ${low(x.n)}`, x: x.x, go: ['See what it means', 'desk:road'] }); } else if (g < K.stage - 1) K.stage = g;
    },
    dkNames(p) { // the people on one sign-up paper who still work for you
      const S = this.S, L = (p.ids || [p.id]).filter(i => S.staff[i]); if (p.ids && L.length && L.length !== p.ids.length) { p.ids = L; p.id = L[0]; p.w.who = names(L.map(i => S.staff[i].name)); } return L;
    },
    dkEnrol(d) { // everybody new goes on one paper
      const S = this.S, N = S.shops.flatMap(s => s.staff.map(i => [s, S.staff[i]])).filter(([, p]) => p && !p.enq && p.days > 1); if (!N.length) return; for (const [, p] of N) p.enq = 1;
      if (S.office.hr) { for (const [, p] of N) p.enr = 1; if (this.hdNote) this.hdNote({ k: 'enrol', t: `${names(N.map(x => x[1].name))}: new here`, d: 'Signed up for SSS, PhilHealth and Pag-IBIG', by: S.office.hr.name, id: S.office.hr.id, role: 'hr' }); return; }
      const ids = N.map(x => x[1].id), old = this.dk().L.find(p => p.k === d.k && !p.at); let p = old; if (old) old.ids = (old.ids || [old.id]).concat(ids); else { p = this.dkNew(d.k, N[0][0], { who: ids[0] }); p.ids = ids; } const L = p.ids.filter(i => S.staff[i]); p.w.who = names(L.map(i => S.staff[i].name)); if (!p.by && !p.mine) this.dkGive(p);
    },
    dkComing() {
      const S = this.S, K = this.dk(), day = S.day + 1, age = day - (K.since || 0), first = S.shops[0], has = k => K.L.some(p => p.k === k && !(p.at && BY[k].enrol)), dt = D.date(day); if (!first) return;
      for (const d of P) { if (!d.duty || has(d.k) && !d.enrol) continue; const last = K.last[d.k], s = d.all ? first : S.shops.find(s => this.dkFits(d, s)) || null; if (d.enrol) { this.dkEnrol(d); continue; } if (d.pay) { const n = D.isPayday(day + d.d - 1) && !(last > day - 7) ? this.hdPayMine() : 0; if (n > 5) this.dkNew(d.k, first).w.n = n; continue; } if (!s || !this.dkFits(d, s)) continue;
        if (d.at ? last === undefined && age >= d.at : d.jan ? dt.m === 0 && dt.d > 1 && dt.d < 8 && !(last > day - 60) && age > 25 : d.tax ? S.taxDay - day < 17 && S.taxDay - day > 13 && !(last > day - 30) : age >= (d.from || 0) && !(last > day - d.every)) this.dkNew(d.k, s); }
      this.dkQuestions();
    },
  };
  const put = Sim => {
    for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } Object.assign(Sim, { PAPERS: BY, STAGES: STAGE, NIGHTH: NIGHT }); const Q = Sim.prototype, wrap = (k, f) => { const was = Q[k]; if (!was) throw Error('not there: ' + k); Q[k] = function (...a) { return this.dkOn() ? f.call(this, (...b) => was.apply(this, b.length ? b : a), ...a) : was.apply(this, a); }; };
    wrap('demand', function (f, s, day) { return f() * Math.max(.1, 1 + this.dkMod('dem', s, day)); }); wrap('unitCost', function (f, s) { return f() * (1 + this.dkMod('cost', s)); }); wrap('svc', function (f, s) { return f() * clamp(1 - this.dkMod('svc', s), .5, 1.8); });
    wrap('idleNight', function (f, ...a) { const r = f(...a); this.dkNight(); return r; }); wrap('bust', function (f) { f(); const K = this.dk(); K.L = []; K.later = []; K.mods = []; K.rules = 0; });
  };
  if (node) module.exports = put; else put(root.Sim);
})(this);
