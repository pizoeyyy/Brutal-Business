// Who does what. The people who run your shops and the people in your office answer what an owner should not have to answer: sick calls, days off, an advance, a broken machine, papers at city hall.
// You set how much they may spend without you, and you can take anything back. They decide as well as they can, and that is not always well. Above the limit they bring it to you and say what they would do.
// It grows with you: alone you do everything, later you sign, and in the end you read how your companies are. Works only while S.flow is on. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, STORY = node ? require('./story.js') : root.STORY;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), low = t => t ? t[0].toLowerCase() + t.slice(1) : '', peso = n => '₱' + Math.round(Math.abs(n)).toLocaleString('en-US'), sum = (L, f) => L.reduce((a, x) => a + f(x), 0), many = (n, w, p) => `${n} ${n === 1 ? w : p || w + 's'}`, and = L => L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1];
  const LADDER = [0, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000], BOSS = 3; // hours a day that somebody who runs a shop has for papers
  const MINE = ['kthief', 'kbasket', 'kquiet', 'boss1', 'kcousin', 'kcousin2', 'kterms', 'kmachine', 'kapp', 'kbribe', 'kchain', 'lease', 'same', 'friend', 'mixed', 'qpal', 'qpal2', 'qsis', 'qsis2', 'qalone', 'recipe', 'fight']; // these stay yours, whoever works for you
  // ---- what can be answered without you. who: who does it, the best one first ('boss' runs the shop). small: nobody asks you, unless you want it. o: [the good answer, the weak answer] of a story
  const DAYN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], month = (g, id, w) => Math.max(0, Math.round(w / 10) * 10 - ((g.S.staff[id] || {}).wage || 0)) * 28; // a raise is small once, and big every day after
  // up: why whoever runs the shop cannot decide it alone. Then H.R. does, and without H.R. it is yours
  const t1 = (ok, bad) => () => ({ ok, bad }), M = {
    ill: { g: 'people', t: 'Somebody is sick', who: ['boss', 'hr', 'ops', 'care', 'trainer', 'liaison'], small: 1, f: (g, e) => ({ ok: 'o0', bad: g.rnd() < .6 ? 'o1' : 'o2' }) },
    leave: { g: 'people', t: 'Days off', who: ['boss', 'hr'], small: 1, up: (g, e) => g.hdShort(e) ? ['Then too few people are left in the shop', 'too few people would be left'] : null, f: (g, e) => { const d = !e.hard && g.hdShort(e) ? g.hdOther(e) : 0; return { ok: d ? { d: `Yes, but from ${DAYN[g.dow(d)]}, when others can help`, run: g => g.say(g.giveLeave({ ...e, from: d }, 1)) } : e.hard ? 'l2' : g.hdShort(e) ? 'l0' : 'l1', bad: e.hard ? 'l1' : g.hdShort(e) ? 'l1' : 'l0' }; }, h: (g, e, n) => `${n} asks for ${e.n} days off`, c: (g, e) => ({ l2: ['Yes, with pay', g.leaveCost(e)], l1: ['Yes, without pay', 0], l0: ['No, they are needed', 0] }) },
    advance: { g: 'money', t: 'Money before payday', who: ['boss', 'hr', 'bookkeeper', 'accountant'], small: 1, f: (g, e) => { const cap = g.hdEarned(e), part = x => cap && e.amt * x > cap ? { d: `Give ${peso(cap)}, what they earned already`, cost: cap, run: g => g.replyAdvance(e, cap / e.amt) } : x === 1 ? 'a1' : 'ah'; return e.serious ? { ok: part(1), bad: 'a0' } : { ok: part(.5), bad: part(1) }; }, h: (g, e, n) => `${n} asks for ${peso(e.amt)} before payday`, c: (g, e) => ({ a1: [`Give ${peso(e.amt)}`, e.amt], ah: [`Give half, ${peso(Math.round(e.amt / 200) * 100)}`, e.amt / 2], a0: ['Not this time', 0] }) },
    resign: { g: 'people', t: 'Somebody wants to leave', who: ['boss', 'hr'], small: 1, up: (g, e) => g.S.staff[e.id] && e.need > g.market(g.S.staff[e.id]) * 1.12 ? ['It is more than others pay for this work', 'they want more than others pay'] : null, p: q => .45 + q.skill * .5, f: t1('stay', 'go'), h: (g, e, n) => `${n} had a better offer`, c: (g, e) => ({ stay: [`Pay ${peso(Math.round(e.need / 10) * 10)} a day, so they stay`, 0, month(g, e.id, e.need)], go: ['Let them go', 0] }) },
    envy: { g: 'people', t: 'The others want more, too', who: ['boss', 'hr'], small: 1, up: (g, e) => g.S.staff[e.id] && e.want > g.market(g.S.staff[e.id]) * 1.12 ? ['It is more than others pay for this work', 'they want more than others pay'] : null, f: (g, e) => { const p = g.S.staff[e.id], fair = p && e.want <= g.market(p) * 1.03; return { ok: fair ? 'yes' : 'no', bad: fair ? 'no' : 'yes' }; }, h: (g, e, n) => `${n} wants ${peso(e.want)} a day, too`, c: (g, e) => ({ yes: [`Pay ${peso(e.want)} a day`, 0, month(g, e.id, e.want)], no: ['Not now', 0] }) },
    wallet: { g: 'people', t: 'Somebody did something good', who: ['boss', 'hr'], small: 1, f: t1('o1', 'o0') },
    lunch: { g: 'people', t: 'Your people look tired', who: ['hr', 'care', 'trainer', 'marketing'], small: 1, f: t1('o0', 'o1') },
    poach: { g: 'people', t: 'Others watch your best people', who: ['hr', 'boss'], f: t1('o0', 'o1') },
    intern: { g: 'people', t: 'A student wants to learn', who: ['hr', 'trainer', 'boss'], f: t1('o0', 'o1') },
    seminar: { g: 'people', t: 'A training day', who: ['trainer', 'hr'], f: t1('o0', 'o1') },
    offask: { g: 'people', t: 'Your office wants more pay', who: ['hr'], small: 1, f: t1('yes', 'no'), h: (g, e) => `${(g.deskOf(e.role) || {}).name || 'Somebody'} has another offer`, c: (g, e) => ({ yes: [`Pay ${peso(e.want)} a day`, 0, Math.max(0, e.want - ((g.deskOf(e.role) || {}).wage || 0)) * 28], no: ['Let them go', 0] }) },
    pay: { g: 'money', t: 'Salaries on payday', who: ['bookkeeper', 'accountant'], small: 1 },
    buy: { g: 'shops', t: 'Buy worn out things again', who: ['boss'], small: 1 },
    stock: { g: 'shops', t: 'Get more when it runs out', who: ['boss'], small: 1 },
    broken: { g: 'shops', t: 'A machine breaks', who: ['ops', 'boss'], small: 1, f: t1('o0', 'o1') },
    price: { g: 'shops', t: 'Supplies get more expensive', who: ['buyer', 'ops', 'liaison'], small: 1, f: () => ({ ok: { d: 'Go there and bargain', run: g => g.say('The old price stays.', 'good') }, bad: { d: 'Go there and bargain', run: g => { g.S.mods.push({ id: 'price', on: 'all', cost: 1.08, until: g.S.day + 42, why: 'Supplies cost 8% more' }); g.say('They got half of it back. Supplies cost 8% more, for six weeks.', 'bad'); } } }) },
    bulk: { g: 'shops', t: 'Pay ahead, and pay less', who: ['buyer', 'accountant'], f: (g, e) => ({ ok: g.S.cash > e.c.n * 2 ? 'o0' : 'o1', bad: g.S.cash > e.c.n * 2 ? 'o1' : 'o0' }) },
    power: { g: 'shops', t: 'No power for a day', who: ['ops', 'boss', 'liaison'], small: 1, f: (g, e) => { const pays = sum(g.S.shops, s => g.dayWorth(s)) * .45 > e.c.n; return { ok: pays ? 'o0' : 'o1', bad: pays ? 'o1' : 'o0' }; } },
    road: { g: 'shops', t: 'They dig up the road', who: ['ops', 'boss', 'liaison'], small: 1, f: t1('o0', 'o1') },
    shame: { g: 'guests', t: 'An angry video', who: ['care', 'marketing', 'boss'], small: 1, f: (g, e, q) => ({ ok: { d: 'Go there and say sorry', run: g => g.apply({ rep: [e.c.s, -6], later: [2, { rep: [e.c.s, 10], say: `${q.name} went to the ${e.c.shop} and said sorry. They filmed that, too.`, kind: 'good' }], say: `${q.name} goes there in two days.` }) }, bad: 'o1' }) },
    viral: { g: 'guests', t: 'Suddenly everybody comes', who: ['marketing', 'boss'], small: 1, f: t1('o0', 'o1') },
    party: { g: 'guests', t: 'Somebody orders a party', who: ['boss', 'care', 'marketing'], f: (g, e, q) => { const n = Math.max(1, e.c.day - g.S.day), at = (c, rep, say, kind) => ({ d: 'Serve the party for you', run: g => g.apply({ later: [n, { cash: [Math.round(e.c.pay * c / 10) * 10, 'sales'], rep: [e.c.s, rep], say, kind }], say: `${q.name} writes it down.` }) }); return { ok: at(.9, 3, `${q.name} served the party. They asked where you were, but they paid.`, 'good'), bad: at(.5, -6, `The party went badly. ${q.name} came late, and you get half of the money.`, 'bad') }; } },
    order: { g: 'guests', t: 'A big order for one day', who: ['boss'], f: t1('ord1', 'ord0'), h: (g, e) => `${e.who || 'Somebody'} wants ${e.n} at once`, c: () => ({ ord1: ['Take the order', 0], ord0: ['Say no', 0] }) },
    utang: { g: 'guests', t: 'Can I pay on Friday?', who: ['boss'], small: 1, f: t1('o1', 'o0') },
    team: { g: 'guests', t: 'Somebody wants your name on a shirt', who: ['marketing'], f: t1('o0', 'o1') },
    wifi: { g: 'guests', t: 'Pay with the phone', who: ['accountant', 'bookkeeper', 'ops'], f: t1('o0', 'o1') },
    inspect: { g: 'law', t: 'An inspector walks in', who: ['liaison', 'lawyer', 'ops', 'boss'], small: 1, f: t1('o0', 'o1') },
    landlord: { g: 'law', t: 'The rent goes up', who: ['lawyer', 'liaison'], f: (g, e) => { const mid = Math.round((e.c.rent + (e.c.up - e.c.rent) * .35) / 10) * 10; return { ok: { d: 'Talk to the owner of the building', run: g => g.apply({ rent: [e.c.s, mid], say: `They agreed on ${peso(mid)} a day, not ${peso(e.c.up)}.`, kind: 'good' }) }, bad: 'o0' }; } },
    insure: { g: 'law', t: 'Insurance', who: ['accountant', 'lawyer'], f: t1('o0', 'o1') },
    whisper: { g: 'law', t: 'Somebody may be stealing', who: ['auditor', 'accountant', 'bookkeeper'], f: (g, e, q) => ({ ok: { d: 'Watch the till for a day', run: g => g.apply({ inspect: e.c.p }) }, bad: { d: 'Watch the till for a day', run: g => g.say(`${q.name} saw nothing strange. That may mean nothing.`) } }) },
  };
  const ABOUT = d => /\{who\}/.test(`${d.t} ${d.x || ''}`); // it is about one person
  const GROUPS = { people: 'Your people', money: 'Pay and money', shops: 'Shops and supplies', guests: 'Customers', law: 'Officials and contracts' };
  const add = {
    hd() { const S = this.S; return S.hd = S.hd || { r: {}, log: [], n: 0 }; },
    hdKey(e) { const k = e.type === 'story' ? e.id : e.type; return M[k] && M[k].f ? k : ''; },
    hdHow(k) { return this.hd().r[k] || (M[k].small ? 'them' : 'me'); }, // them: they answer. me: it comes to you
    hdSet(k, how) { if (!M[k] || !['me', 'them'].includes(how)) return false; this.hd().r[k] = how; return true; },
    // ---- how much they may spend without you. It grows with the company, until you choose a sum yourself
    hdUsual() { const L = this.S.ledger.slice(-7), day = sum(L, l => l.sales || 0) / Math.max(1, L.length); return LADDER.filter(x => x <= Math.max(1000, day * .12)).pop(); },
    hdLimit() { const l = this.hd().lim; return l === undefined ? this.hdUsual() : l; },
    hdLimits() { const i = LADDER.indexOf(this.hdUsual()), l = this.hdLimit(); return [...new Set([0, LADDER[Math.max(1, i - 2)], LADDER[i], LADDER[Math.min(LADDER.length - 1, i + 2)], l])].sort((a, b) => a - b); },
    hdSetLimit(n) { if (!LADDER.includes(+n)) return false; this.hd().lim = +n; return true; },
    // ---- who
    hdShop(e) { const c = e.c || {}, id = c.p || (typeof e.id === 'number' ? e.id : 0); return this.shop(c.s) || id && this.where(id) || this.shop(e.id) || (e.id === 'utang' ? this.shop('stand') : null) || null; },
    hdRuns(s, not) { const p = s && this.managerOf(s.id); return p && p !== not && !p.quit && !(p.away > this.S.day) ? p : null; }, // who runs this shop, and is there
    hdWho(k, e) { // { p, role, at: their shop, k: how good they are at this }
      const S = this.S, who = M[k].who, one = e && S.staff[(e.c || {}).p || e.id], self = e && e.type === 'offask' ? this.deskOf(e.role) : null;
      for (const r of who) { const g = r === who[0] ? 1 : .85; if (r === 'boss') { if (!e) { const s = S.shops.find(s => this.hdRuns(s)); if (s) return { p: this.hdRuns(s), role: 'boss', at: s.id, k: g }; continue; } const s = this.hdShop(e), p = this.hdRuns(s, one); if (p) return { p, role: 'boss', at: s.id, k: g }; continue; } const p = this.teamOf(r).find(q => !q.out && q !== self); if (p) return { p, role: r, k: g }; } return null;
    },
    hdOdds(k, w) { return M[k].p ? clamp(M[k].p(w.p), .2, .96) : clamp(.32 + w.p.skill * .62 * w.k, .2, .96); },
    hdTitle(k, e) { const c = e.c || {}, p = this.S.staff[c.p || e.id]; return e.type === 'story' ? STORY[e.id].title(c) : M[k].h(this, e, p ? p.name : 'Somebody'); },
    hdThink(k, e, w) { // what they would do: { code or run, d, cost }
      if (e.th && e.th.id === w.p.id && e.th.code) return { ...e.th, ...this.hdCode(k, e, e.th.code) }; const ok = this.rnd() < this.hdOdds(k, w), x = M[k].f(this, e, w.p), y = ok ? x.ok : x.bad; return typeof y === 'string' ? { ok, code: y, ...this.hdCode(k, e, y) } : { ok, d: y.d, cost: y.cost || 0, run: y.run };
    },
    hdCode(k, e, code) { if (e.type === 'story') { const o = this.options(e)[+code[1]], m = o.fx && o.fx.cash ? -o.fx.cash[0] : 0; return { d: o.t, cost: Math.max(0, o.cost || 0, m) }; } const [d, cost, more] = M[k].c(this, e)[code]; return { d, cost: Math.round(cost), ...(more ? { more: Math.round(more) } : {}) }; }, // more: a raise, counted for four weeks
    hdAct(e, code) { // the same as if you had tapped it
      const S = this.S; if (/^o\d$/.test(code) && e.type === 'story') return this.answer(e, +code[1]); if (/^l[012]$/.test(code)) return this.say(this.giveLeave(e, +code[1])), true; if (/^a[01h]$/.test(code)) return this.replyAdvance(e, { a1: 1, ah: .5, a0: 0 }[code]);
      if (e.type === 'resign') { const p = S.staff[e.id]; S.events = S.events.filter(x => x !== e); if (!p) return true; if (code === 'stay') { this.raise(p.id, Math.round(e.need / 10) * 10); this.say(`${p.name} stays.`, 'good'); } else { p.quit = 3; this.say(`${p.name} leaves in three days.`, 'bad'); } return true; }
      if (e.type === 'envy') { this.envy(e, code === 'yes'); return true; } if (e.type === 'offask') { this.say(this.answerOffice(e, code === 'yes')); return true; } if (code === 'ord1') { const n = this.preTake(e); if (n) this.say(`${peso(n)} in advance.`, 'good'); return true; } return true;
    },
    hdNote(x) { const H = this.hd(); H.n++; H.log.unshift({ n: H.n, day: this.S.day, x: '', m: 0, ...x }); H.log.length = Math.min(H.log.length, 40); return H.log[0]; },
    hdDo(e, w, th) { // they do it, and you can read about it
      const S = this.S, k = this.hdKey(e), t = this.hdTitle(k, e), keep = S.events, cash = S.cash, T = []; S.events = [e]; this.say = (x, kind) => { if (x) T.push([x, kind]); };
      try { if (th.run) { S.events = []; th.run(this); } else this.hdAct(e, th.code); } finally { delete this.say; S.events = keep.filter(x => x !== e).concat(S.events.filter(x => x !== e)); }
      const x = T.map(q => q[0]).join(' ').replace('while you watched. You know now', `while ${w.p.name} watched`), y = this.hdNote({ k, t, d: th.d, x, m: Math.round(S.cash - cash), by: w.p.name, id: w.p.id, role: w.role, at: w.at || 0, bad: T.some(q => q[1] === 'bad') ? 1 : 0 }); if (w.role !== 'boss') this.offNote(w.role, `${t}: ${low(th.d)}.`); if (k === 'advance' && y.m < 0) { const b = this.hdPayer(); if (b) { y.x = `${y.x ? y.x + ' ' : ''}${b.p.name} takes it off the next pay.`; if (b.p !== w.p) this.offNote(b.role, `Paid ${peso(y.m)} before payday.`); } } return y;
    },
    hdTry(e) { // a message comes in. True: nobody has to ask you
      const k = this.hdKey(e); if (!k || e.hd || e.mn !== undefined) return false; e.hd = 1; let w = this.hdWho(k, e); if (!w) return false; const up = w.role === 'boss' && M[k].up ? M[k].up(this, e) : null, hr = up && this.teamOf('hr').find(q => !q.out); if (hr) w = { p: hr, role: 'hr', k: 1 }; else if (up) e.up = up; const th = this.hdThink(k, e, w); e.th = { id: w.p.id, d: th.d, cost: th.cost, ok: th.ok, ...(th.more ? { more: th.more } : {}), ...(th.code ? { code: th.code } : { own: 1 }) };
      if (this.hdHow(k) !== 'them') return false; if (e.up) return false; if (Math.max(th.cost, th.more || 0) > this.hdLimit() || th.cost > Math.max(0, this.S.cash)) { e.big = 1; return false; } this.hdDo(e, w, th); return true;
    },
    hdSay(e) { // on the message itself: who could answer it, and what they would do
      const k = this.hdKey(e); if (!k) return null; const w = this.hdFirst(k, e); if (!w) return { k, need: M[k].who.filter(r => r !== 'boss')[0] || '' }; const th = e.th && e.th.id === w.p.id ? e.th : null; return { k, w, d: th ? th.d : '', cost: th ? th.cost : 0, more: th && th.more || 0, big: !!e.big, up: e.up && w.role === 'boss' ? e.up[0] : '' };
    },
    hdLet(e, always) { // you hand over this one, or all of them from now on
      const k = this.hdKey(e), w = k && this.hdFirst(k, e); if (!w) return null; const th = e.th && e.th.own && e.th.id === w.p.id ? (() => { const x = M[k].f(this, e, w.p), y = e.th.ok ? x.ok : x.bad; return typeof y === 'string' ? { ...e.th, code: y, ...this.hdCode(k, e, y) } : { ...e.th, run: y.run }; })() : this.hdThink(k, e, w); if (th.cost > Math.max(0, this.S.cash)) return null; if (always) this.hdSet(k, 'them'); return this.hdDo(e, w, th);
    },
    hdFirst(k, e) { // whoever brought it, if they are still there
      const q = e.th && this.teamOf('hr').find(p => p.id === e.th.id && !p.out); return q ? { p: q, role: 'hr', k: 1 } : this.hdWho(k, e);
    },
    // ---- people and money: the boss of the shop knows who can be missed, H.R. helps when that is difficult, and whoever keeps the books pays
    hdShort(e) { // would too few people be left on those days?
      const s = this.where(e.id); if (!s) return false; const need = Math.max(1, Math.ceil(this.needed(s) * .5)); for (let d = e.from; d < e.from + e.n; d++) if (!this.idle(s, d) && this.staffOn(s, d).filter(p => p.id !== e.id).length < need) return true; return false;
    },
    hdOther(e) { for (let i = 1; i < 15; i++) if (!this.hdShort({ ...e, from: e.from + i })) return e.from + i; return 0; }, // the first days when it works
    hdPayer() { return this.dkOn() ? this.hdWho('pay') : null; }, // who pays your people: { p, role }
    hdEarned(e) { const p = this.S.staff[e.id]; return p && this.hdPayer() ? Math.max(100, Math.floor(Math.max((p.due || 0) - (p.adv || 0), p.wage * 2) / 100) * 100) : 0; }, // somebody who counts gives no more than that, so nothing is lost when they leave
    hdPayMine() { return this.hdPayer() ? 0 : sum(this.S.shops, s => this.hdRuns(s) ? 0 : s.staff.length) + this.crew().length; }, // for how many people you work it out yourself
    hdSign() { return this.dkOn() && this.hdHow('pay') === 'me'; }, // you want to see every payday
    hdPaid(n, sum) { const w = this.hdPayer(); if (!w) return false; this.hdNote({ k: 'pay', t: 'Payday', d: `Paid ${many(n, 'person', 'people')}, ${peso(sum)}`, by: w.p.name, id: w.p.id, role: w.role }); this.offNote(w.role, `Paid ${many(n, 'person', 'people')}, ${peso(sum)}.`); this.say(`Payday. ${w.p.name} paid ${many(n, 'person', 'people')}, ${peso(sum)}.`, 'good'); return true; },
    hdPayTip() { // not enough for the salaries: what whoever keeps the books would do: [text]
      const w = this.hdPayer(), gap = this.payroll() - this.S.cash; if (!w || gap <= 0) return ''; const f = this.mayPutOff() && this.payDates().find(x => x.ok); if (f) return `Ask them to wait until ${DAYN[this.dow(f.day)]}. By then I think we have it`; const b = this.lenders(gap).flatMap(x => x.amts.map(a => ({ ...a, k: x.k }))).find(x => x.best); return b ? `Borrow ${peso(b.a)}. You pay back ${peso(b.back)}. That is the cheapest I found` : 'Pay everybody a part. That is better than nothing';
    },
    hdGoer(a) { // somebody in the office who could go there in your place
      const t = this.hdTask(a), r = t && this.carriers(t)[0]; return r ? r.p : null;
    },
    hdTask(a) { // the same errand, also when it is on your own days already
      const id = this.taskId(a), x = id && this.tasks().find(t => t.id === id); if (x || !id) return x || null; const S = this.S, e = a.k === 'errand' && S.errands.find(q => q.id === a.id); if (e) { if (this.onlyYou(e) || this.sentFor(id)) return null; const kind = /^rivals-/.test(e.id) ? 'ask' : /^tie-find-/.test(e.id) ? 'sup' : 'run'; return { id, kind, days: kind === 'sup' ? 2 : 1, t: e.label, s: 'It was on your own list', own: true }; }
      return a.k === 'step' && S.deals[a.id] && !this.sentFor(id) ? { id, kind: 'step', days: a.st === 'permit' ? 2 : 1, t: D.STEPS[a.st].label, s: `For the ${low(D.TYPES[a.id].name)}`, own: true } : null;
    },
    // ---- papers about one shop go to whoever runs it, as soon as you have several
    hdAlone(d, s, x) { const p = this.stageNo() > 3 && !d.all && !d.duty && !MINE.includes(d.k) && this.dkRule('boss') !== 'ask' ? this.hdRuns(s) : null; return !!p && !(x && x.id === p.id) && !this.hdHeavy(d, this.dayWorth(s)); },
    hdHeavy(d, u) { const n = this.hdLimit(); return (d.o || []).some(o => Math.abs(o.fx.m || 0) * u > n || o.fx.r && Math.abs(o.fx.r[2].m || 0) * u > n * 1.5 || (o.fx.rep || 0) < -4); },
    hdBossWork() { // at night, the papers on the desks in the back of your shops
      const S = this.S, K = this.dk(), crew = new Set(this.crew().map(c => c.p.id)), by = {}; for (const p of K.L) if (p.by && !crew.has(p.by) && !p.back && !p.at) (by[p.by] = by[p.by] || []).push(p);
      for (const id in by) { const q = S.staff[id]; if (!q) continue; let h = BOSS * (.5 + q.skill); for (const p of by[id].sort((a, b) => a.due - b.due)) { const x = Math.min(h, p.todo); p.todo -= x; h -= x; if (p.todo > .01) break; this.dkReady(p, q, 'boss'); } }
    },
    // ---- what you see of it ----------------------------------------------------------------------------------
    hdDid(days) { // what was done without you, the last one first
      const S = this.S, K = S.dk || { log: [] }, H = this.hd(), from = S.day - (days || 30), A = H.log.filter(x => x.day >= from), B = K.log.filter(x => x.by && !x.came && !x.late && x.day >= from).map(x => ({ day: x.day, t: x.t, d: x.c, x: '', m: 0, by: x.by, role: x.role, k: '' })); return A.concat(B).sort((a, b) => b.day - a.day);
    },
    hdFace(x) { const S = this.S, c = this.crew().find(c => c.p.id === x.id || c.p.name === x.by); return c ? c.p : S.staff[x.id] || Object.values(S.staff).find(p => p.name === x.by) || null; },
    hdFirms() { // every business in one line, the one that needs you first: { s, by, week, was, st: 2 bad, 1 look, 0 fine, say }
      const S = this.S; return S.shops.map(s => { const h = this.health7(s), by = this.hdRuns(s), A = s.hist.filter(x => x.day <= S.day - 7 && x.day > S.day - 14), was = A.length > 4 ? Math.round(sum(A, x => x.profit)) : null, w = this.weekOf2(s), y = h.week < 0 ? this.weekWhy(s) : null, fell = was !== null && was > 0 && h.week < was * .7, st = h.st === 'work' || h.st === 'fresh' ? 0 : h.week < 0 ? 2 : w.tone === 'bad' || fell ? 1 : 0;
        return { s, by, week: h.week, was, st, say: h.st === 'work' ? 'The builders are in' : h.st === 'fresh' ? 'Just opened' : y ? y.text.split('. ')[0].replace(/\.$/, '') : w.tone === 'bad' ? w.say.split('. ')[0] : fell ? 'Less than the week before' : by ? 'All good' : 'Nobody runs it. You do' }; }).sort((a, b) => b.st - a.st || (b.st ? a.week - b.week : b.week - a.week));
    },
    hdMissing() { // who would take the most off your desk: [{ role, L: what they would do }]
      const S = this.S, T = {}; for (const k in M) { if (this.hdWho(k)) continue; const r = M[k].who.find(r => r !== 'boss'); if (r) (T[r] = T[r] || []).push(M[k].t); } for (const k in M) if (M[k].up && !this.hands('hr') && (this.hdWho(k) || {}).role === 'boss') (T.hr = T.hr || []).push(`${M[k].t}, when the boss of a shop cannot decide alone`); for (const [r, , t] of this.hdPapers()) if (!r.p && r.need) (T[r.need] = T[r.need] || []).push(t); return Object.entries(T).filter(([r]) => !S.office[r]).map(([role, L]) => ({ role, L })).sort((a, b) => b.L.length - a.L.length);
    },
    hdPapers() { // who carries your papers: [{ p, role, need }, key, text]
      const P = this.constructor.PAPERS; return [['enrol', 'Sign up new people'], ['contrib', 'Monthly payments for your people'], ['permit', 'Permits and the shop name'], ['books', 'The books'], ['taxes', 'Taxes'], ['fire', 'Fire and safety']].filter(([k]) => P[k]).map(([k, t]) => { const a = this.dkFor({ k, all: 1 })[0]; return [a ? { p: a.q, role: this.hdRole(a.q), slow: a.k < 1 } : { p: null, need: P[k].r }, k, t]; });
    },
    hdRole(q) { const c = this.crew().find(c => c.p === q); return c ? c.role : 'boss'; },
    hdBrief() { const P = this.constructor.PAPERS, mine = this.dkMine(), S = this.S; return { you: mine.filter(p => !(P[p.k].duty && !p.need)).length, sign: (S.req || []).filter(q => this.shop(q.shop)).length + this.hrReady().filter(q => this.shop(q.shop)).length, did: this.hdDid(1).length, limit: this.hdLimit(), old: this.hd().lim !== undefined && this.hd().lim * 4 <= this.hdUsual() }; },
    hdMonday() { // once a week, all of them on one page
      const S = this.S, F = this.hdFirms().filter(x => x.say !== 'Just opened'), all = sum(F, x => x.week), was = F.every(x => x.was !== null) ? sum(F, x => x.was) : null, best = F.slice().sort((a, b) => b.week - a.week)[0], bad = F.filter(x => x.week < 0), nm = x => `the ${this.called(x.s)}`, d = was === null ? 0 : all - was; if (F.length < 3) return null;
      return { type: 'note', t: `Your week: ${all < 0 ? '−' : ''}${peso(all)}`, x: `${many(F.length, 'business', 'businesses')}${was === null ? '' : `, ${peso(d)} ${d < 0 ? 'less' : 'more'} than the week before`}. The best was ${nm(best)}, with ${peso(best.week)}. ${bad.length ? `${bad.length > 3 ? `${bad.length} of them` : and(bad.map(nm)).replace(/^t/, 'T')} lost money.` : 'None of them lost money.'}`, go: ['See all of them', 'desk:firms'] };
    },
  };
  const put = Sim => {
    for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } Object.assign(Sim, { MATTERS: M, MGROUPS: GROUPS }); const Q = Sim.prototype, wrap = (k, f) => { const was = Q[k]; if (!was) throw Error('not there: ' + k); Q[k] = function (...a) { return this.dkOn() ? f.call(this, (...b) => was.apply(this, b.length ? b : a), ...a) : was.apply(this, a); }; };
    wrap('sweep', function (f) { const S = this.S; if (S.events.length) for (const e of S.events.slice()) if (this.hdKey(e)) this.hdTry(e); return f(); });
    // ---- the people who run your shops have a desk, too
    wrap('dkFor', function (f, p) { const d = Sim.PAPERS[p.k], L = f(); if (d.duty || p.all || this.stageNo() < 4 || MINE.includes(p.k)) return L; const q = this.hdRuns(this.shop(p.shop)); return q && !(q.id === p.id && ABOUT(d)) ? [{ q, k: 1, first: 1 }, ...L] : L; });
    wrap('dkBy', function (f, id) { const q = f(); if (q) return q; const p = this.S.staff[id]; return p && !p.quit && (p.head || p.manager) ? p : null; });
    wrap('dkWork', function (f) { f(); this.hdBossWork(); });
    wrap('dkBig', function (f, p) { const d = Sim.PAPERS[p.k]; return MINE.includes(p.k) || !!p.all || (this.stageNo() > 3 ? this.hdHeavy(d, p.u) : f()); });
    wrap('requests', function (f) { // what is worn out is bought again, up to your limit. You do not see the price before
      f(); const S = this.S; if (this.hdHow('buy') !== 'them') return; for (const q of (S.req || []).slice()) { const s = this.shop(q.shop), p = s && this.hdRuns(s); if (!p || q.kind !== 'again' || q.who !== p.id || q.cost > this.hdLimit() || q.cost > S.cash * .25) continue; const t = this.itemName(s, q.k); if (this.approve(q.n)) this.hdNote({ k: 'buy', t: `${t[0].toUpperCase() + t.slice(1)}, worn out`, d: 'Bought a new one', m: -q.cost, by: p.name, id: p.id, role: 'boss', at: s.id }); }
      if (!(S.req || []).length) S.events = S.events.filter(e => e.type !== 'asks');
    });
    wrap('asked', function (f) { // during the day: more of it, or a repair. Whoever runs the shop sees it, if they are good
      const S = this.S, T = this.T; if (T.hdDay !== S.day) { T.hdDay = S.day; T.hdT = 0; T.hdNo = {}; } if (!T.ask && S.phase === 'day' && S.t > 14 && !(T.hdT > S.t) && !this.learning()) { T.hdT = S.t + 4; const from = T.askFrom; for (const a of this.askings()) { const p = this.hdRuns(a.s); if (a.k === 'buy' || !p || p !== a.by || this.hdHow(a.k === 'stock' ? 'stock' : 'buy') !== 'them' || a.c > this.hdLimit() || a.c > S.cash * .25) continue; const h = a.s.id + a.k + (a.x ? a.x.k : ''); if (T.hdNo[h]) continue; T.hdNo[h] = 1; if (this.rnd() > .35 + p.skill * .6) continue; T.ask = { k: a.k, by: a.by, L: [a], c: a.c }; if (this.askDone(true) && a.k === 'fix') this.hdNote({ k: 'buy', t: a.x.k === 'place' ? 'The place needed repairs' : `${(t => t[0].toUpperCase() + t.slice(1))(this.itemName(a.s, a.x.k))}, worn out`, d: a.x.k === 'place' ? 'Repaired it' : 'Bought a new one', m: -a.c, by: p.name, id: p.id, role: 'boss', at: a.s.id }); T.ask = null; T.askFrom = from; } } return f();
    });
    wrap('dkNight', function (f) { const r = f(), S = this.S, H = this.hd(); if (this.stageNo() > 3 && this.dow(S.day + 1) === 0 && S.day - (H.mon || -9) > 3) { const e = this.hdMonday(); if (e) { H.mon = S.day; S.events.push(e); } }
      if (!H.told && S.day > 1 && (this.crew().length || S.shops.some(s => this.hdRuns(s)))) { H.told = S.day; S.events.push({ type: 'note', news: 1, t: 'New: your people take things off your desk', x: 'Sick calls, days off, broken things and papers at the offices. You choose who does what, and how much they may spend without you.', go: ['Who does what', 'desk:does'] }); } return r; });
  };
  if (node) module.exports = put; else put(root.Sim);
})(this);
