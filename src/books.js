// What is written down, shop by shop: a notebook, a nightly count, a till that remembers everything.
// Also what does not fit in there, what the game teaches about it, asking people, and letters without a name. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sum = (L, f) => L.reduce((a, x) => a + (f(x) || 0), 0);
  const WAYS = { 0: { till: 1 }, 1: { till: .75, gone: .25 }, 2: { till: .35, gone: .65 }, 3: { till: .25, gone: .1, void: .65 } }; // how somebody takes money depends on what gets written down
  // What an odd entry means. see: what is wrong on the page. good, bad: what it can be. next: what to do first
  const LESSON = {
    short: { t: 'The cash is short', see: 'The drawer holds less money than was sold that day.', good: 'Wrong change. New people do this a lot, and then the amounts are small and uneven.', bad: 'Somebody takes notes out of the drawer.', next: 'Look who worked on the short days. Then ask everybody, not only one person.' },
    gone: { t: 'More was used than sold', see: 'The cash is right, but more left the shop than was paid for.', good: 'Something fell, was given away or went bad, and nobody wrote it down.', bad: 'A customer pays, the sale is never written down, and the money goes in a pocket. That is why the cash still looks right.', next: 'Compare the days. Losses from accidents jump around. Somebody who does it on purpose has a habit.' },
    void: { t: 'Too many cancelled sales', see: 'One person cancels far more sales than the others.', good: 'They type the wrong thing and start again. New people do.', bad: 'The customer paid and left, and then the sale was cancelled. The till says everything is fine, because it was told that nothing was sold.', next: 'The till knows who was logged in. Show that person the page and listen.' },
    blank: { t: 'Days are missing', see: 'Nobody wrote anything on some of the days.', good: 'They were tired, or it was busy, and they forgot.', bad: 'Somebody does not want you to see that day.', next: 'Ask who closed on those days. A nightly cash count makes it a fixed job.' },
  };
  const SAY = { // answers when you show the page, or ask what they saw
    admit: ['“All right. I took it. I wanted to put it back.”', '“I knew this day would come. Yes. It was me.”', '“My rent was late, and the drawer was open. I am sorry.”'],
    cold: ['“That is a page. It does not say who.”', '“Anybody could have done that. Why me?”', '“If you do not trust me, say it.”'],
    slip: ['“That is my mistake. I get nervous when the line is long.”', '“I pressed the wrong thing and started again. Every time. I can show you.”'],
    hurt: ['“I have never taken a coin from you.” They are hurt.', '“You think that I would do this?” It takes a while before they look at you again.'],
    fair: ['“I see why you ask. It was not me. Count it with me tonight.”', '“Fine. Look at everything. I have nothing to hide.”'],
    saw: ['“I saw %s put a note in a pocket. I did not know how to tell you.”', '“When %s closes, it is always short. I count too, you know.”'],
    none: ['“I did not see anything.”', '“I work, I go home. Ask somebody else.”', '“No. But I will keep my eyes open.”'],
  };
  const DAYS = { // what they say about the odd days, when it is not about cash
    gone: { own: ['“A tray fell. I cleaned it up and forgot to write it down.”', '“I gave two away. They were cold already. I should have told you.”'], vague: ['“Things break. Things go bad. You know this business.”', '“Did you count right in the morning?”'], none: ['“I noticed that we ran out early. I thought that was good.”', '“I do not know. I write down everything I sell.”'] },
    void: { own: ['“I press the wrong button when it is busy. Then I cancel, and start again.”', '“Customers change their mind. What should I do?”'], vague: ['“Does the till count that?”', '“It is an old till. It does strange things.”'], none: ['“That is not my name on the slip, Boss.”', '“I cancel one or two a week. Look it up.”'] },
    blank: { own: ['“I was so tired that night. I went home and forgot.”', '“The pen was gone. I wanted to do it in the morning.”'], vague: ['“Was it not written down? Strange.”', '“It was an ordinary day. Nothing special.”'], none: ['“I was not the one who closed.”', '“I wrote my days. Look.”'] },
  };
  const TIPS = { till: (n, w) => ['Count the till', `after ${n} works`, w, `Not the next day. The same night.`], gone: (n, w) => ['Not everything', `${n} sells is on paper`, w, 'The customer pays. Nobody writes it down.'], void: (n, w) => ['Look what', `${n} cancels`, w, 'After the customer has left.'], boss: (n, w) => ['Look closely', `at ${n}`, w, 'The bills are not what they look like.'] }; // the third line says where
  const add = {
    // ---- the level of one shop, and of the whole company ----------------------------------------
    books(s) { return Math.min(4, (s ? s.rec || 0 : this.recs()) + (this.S.office.accountant ? 1 : 0)); }, // how clearly money can be seen
    recs() { // what a bank, the tax office or a buyer sees: the level that covers three quarters of your business
      const L = this.S.shops, w = s => this.worth0(s), all = sum(L, w); for (let n = 3; n > 0; n--) if (sum(L.filter(s => (s.rec || 0) >= n), w) >= all * .75 - 1) return n; return 0;
    },
    recShops(n) { return this.S.shops.filter(s => (s.rec || 0) < n); }, // still below that level
    recCost(s, n) { const r = D.RECORDS[n || (s.rec || 0) + 1], k = clamp(Math.sqrt(this.worth0(s) / 3400), 1, 8); return r ? Math.round(r.cost * k / (r.cost * k > 9999 ? 1000 : 100)) * (r.cost * k > 9999 ? 1000 : 100) : 0; },
    buyRecords(id) {
      const S = this.S, s = this.shop(id), c = s ? this.recCost(s) : 0; if (!c || S.cash < c) return false; this.book('other', -c); s.rec = (s.rec || 0) + 1; s.recDay = S.day; return true;
    },
    recAll(n) { return this.recShops(n).filter(s => (s.rec || 0) === n - 1).reduce((a, s) => a + this.recCost(s), 0); }, // the same step for every shop that is one step below
    buyRecAll(n) { const L = this.recShops(n).filter(s => (s.rec || 0) === n - 1), c = this.recAll(n); if (!L.length || this.S.cash < c) return 0; L.forEach(s => this.buyRecords(s.id)); return L.length; },
    recsWork() { const S = this.S; if (!S.office.accountant) return; const s = S.shops.filter(s => (s.rec || 0) < 3).sort((a, b) => (a.rec || 0) - (b.rec || 0) || this.recCost(a) - this.recCost(b))[0], c = s && this.recCost(s); if (s && S.cash > c * 6 && this.buyRecords(s.id)) this.say(`${S.office.accountant.name} bought ${D.RECORDS[s.rec].name.toLowerCase()} for the ${this.called(s)}, ₱${c.toLocaleString('en-US')}.`); },
    // ---- how money goes missing ------------------------------------------------------------------
    trick(p, s) { // everybody has one way. It changes when you write more down
      if (p.trick && p.trickAt === (s.rec || 0)) return p.trick; const W = WAYS[s.rec || 0]; let r = this.rnd(), k = 'till'; for (const x in W) { if (r < W[x]) { k = x; break; } r -= W[x]; } p.trick = k; p.trickAt = s.rec || 0; return k;
    },
    steal(s, r, p) { // at closing time. Returns what it was worth
      if (p.honest || r.owner || !(this.rnd() < [.6, .4, .16, .05, .02][this.books(s)] * (this.S.ewallet ? .65 : 1) * (s.cam ? .5 : 1) * this.grip(p, s))) return 0;
      const x = Math.round(Math.min(r.rev, 9000 + r.rev * .3) * (.05 + this.rnd() * .1)), k = x > 0 ? this.trick(p, s) : ''; if (!k) return 0;
      if (k === 'till') { this.book('mistakes', -x); r.short += x; if (s.drawer) { p.short += x; this.tab1(r, p).c += x; } }
      else { this.book('sales', -x); r.rev -= x; p.sales = Math.max(0, p.sales - x); if (k === 'gone') { r.gone = (r.gone || 0) + Math.max(1, Math.round(x / (r.price || s.price))); const m = this.tab1(r, p); m.s = Math.max(0, m.s - x); } else { const m = this.tab1(r, p); m.v += x; m.n += 1 + Math.floor(this.rnd() * 3); } } // never in the drawer, so the cash looks right
      return x;
    },
    tab1(r, p) { r.by1 = r.by1 || {}; return r.by1[p.id] = r.by1[p.id] || { s: 0, c: 0, v: 0, n: 0 }; }, // what the till knows about one person today
    closeBook(s, r, crew, h) { // the honest noise, and what goes on the page tonight
      const price = h.price || s.price, t = D.TYPES[s.type]; if (!h.open) return; let gone = r.gone || 0;
      if (t.stock) { const n = (r.oops.spill || 0) * 5; if (n && this.rnd() < .35) gone += n; if (this.rnd() < .1) gone += 1 + Math.floor(this.rnd() * 3); }
      for (const p of crew) { const m = this.tab1(r, p); if (this.rnd() < .06 + (1 - p.trained) * .3) { m.v += price; m.n++; } } // typed wrong, typed again: no money is lost
      if (gone) h.gone = gone; h.by1 = r.by1; if (!r.owner && crew.length && s.rec === 1 && this.rnd() < (crew.some(p => !p.honest) ? .14 : .04)) h.blank = true;
    },
    // ---- what does not fit -------------------------------------------------------------------------
    page(s, n) { return s.hist.filter(h => h.day > (s.recDay || 0) && h.open).slice(-(n || 14)); }, // the days that are really written down at this level
    signs(s) { // what somebody who reads the page closely would mark. Never who did it
      const H = this.page(s), out = [], price = s.price, lv = s.rec || 0; if (!lv || H.length < 3) return out; const rev = sum(H, h => h.rev) / H.length, put = (k, L, amt, who) => out.push({ k, days: L.map(h => h.day), amt: Math.round(amt), of: H.length, who });
      const sh = H.filter(h => !h.blank && h.short > Math.max(20, rev * .012)); if (sh.length > 2 && (sum(sh, h => h.short) > rev * .08)) put('short', sh, sum(sh, h => h.short));
      if (lv > 1) { const g = H.filter(h => (h.gone || 0) * price > Math.max(40, rev * .025)); if (g.length > 2) put('gone', g, sum(g, h => h.gone * price)); }
      if (lv > 2) for (const i of s.staff) { const L = H.filter(h => h.by1 && h.by1[i] && h.by1[i].n), v = sum(L, h => h.by1[i].v), n = sum(H, h => h.by1 && h.by1[i] ? h.by1[i].s : 0); if (L.length > 2 && v > Math.max(price * 5, n * .012)) put('void', L, v, i); }
      const b = H.filter(h => h.blank); if (lv === 1 && b.length > 1) put('blank', b, 0); return out.sort((a, b) => b.amt - a.amt);
    },
    onDays(s, p, x) { // was this person there on the marked days, and on the others
      const H = this.page(s), on = h => (h.who || []).includes(p.name); return { hit: H.filter(h => x.days.includes(h.day) && on(h)).length, of: x.days.length, rest: H.filter(h => !x.days.includes(h.day) && on(h)).length, all: H.filter(h => !x.days.includes(h.day)).length };
    },
    proofOf(s, p) { // how much the pages say about one person, 0 to 1
      if (p.seen) return 1; let e = 0; for (const x of this.signs(s)) { const H = this.page(s).filter(h => x.days.includes(h.day)); if (x.k === 'void') { if (x.who === p.id) e = Math.max(e, .9); continue; }
        if (x.k === 'short' && s.drawer) { const c = sum(H, h => h.by1 && h.by1[p.id] ? h.by1[p.id].c : 0); e = Math.max(e, .9 * c / Math.max(1, x.amt)); continue; }
        const o = this.onDays(s, p, x), others = s.staff.length > 1 ? Math.max(0, ...s.staff.filter(i => i !== p.id).map(i => this.onDays(s, this.S.staff[i], x).hit / o.of)) : 0; e = Math.max(e, o.hit / o.of * (others < .99 ? .45 + .35 * (1 - others) : .3) + (s.staff.length === 1 ? .2 : 0)); }
      return clamp(e, 0, 1);
    },
    signsMorning() { // somebody has to tell you to look. A good store manager does it alone
      const S = this.S; if (!this.unlocked('town') || S.day < (S.nextSign || 0) || S.events.length > 2) return; const L = [];
      for (const s of S.shops) for (const x of this.signs(s)) { const o = (s.told = s.told || {})[x.k]; if (o && S.day < o.day + 14 || o && x.days.filter(d => d > o.day).length < 2) continue; L.push({ s, x }); }
      const a = L.sort((a, b) => b.x.amt - a.x.amt)[0]; if (!a) return; const { s, x } = a, m = this.managerOf(s.id); s.told[x.k] = { day: S.day }; if (this.perk('agency') && s.cam) this.watchTape(s.id, 'agency'); S.nextSign = S.day + (S.shops.length > 4 ? 6 : 3);
      const big = x.amt > this.worth0(s) * .5; if (m && m.honest && !big && (S.taught || {})[x.k]) { this.say(`${m.name} found something odd in the records of the ${this.called(s)}, and talked to everyone.`); s.staff.forEach(i => { if (S.staff[i] !== m) S.staff[i].told = Math.max(S.staff[i].told || 0, S.day + 14); }); return; }
      S.events.push({ type: 'sign', id: s.id, x, first: !(S.taught || {})[x.k] }); (S.taught = S.taught || {})[x.k] = S.day;
    },
    // ---- asking ---------------------------------------------------------------------------------------
    quizWait(p) { return p.quiz ? Math.max(0, p.quiz.day + 7 - this.S.day) : 0; },
    quizLeft(p) { const T = this.quizWait(p) ? p.quiz.T : {}, b = this.boss(p.id); return ['what', 'saw', 'show'].filter(k => !T[k] && !(k === 'show' && !(b ? p.proof || p.tips : this.where(p.id) && this.signs(this.where(p.id)).length)) && !(k === 'saw' && !b && (this.where(p.id) || { staff: [] }).staff.length < 2)); },
    quiz(id, k) { // one question. People who take money lie, and people who do not can be hurt by the question
      const S = this.S, b = this.boss(id), p = S.staff[id] || b && b.p; if (!p || !this.quizLeft(p).includes(k)) return ''; if (!this.quizWait(p)) p.quiz = { day: S.day, T: {} }; const T = p.quiz.T, s = this.where(id), say = (x, n) => T[k] = this.pick(SAY[x]).replace('%s', n || '');
      if (k === 'what') { if (s && !b) { const a = this.askTill(id), x = this.signs(s)[0], L = x && DAYS[x.k] && DAYS[x.k][p.said.k]; return T[k] = L ? p.said.text = this.pick(L) : a; } if (p.honest && !p.skim) this.warm(p, -.1); return T[k] = this.pick(p.skim ? ['“Prices go up, Boss. You know how it is.”', '“Everything is in the papers. Is there a problem?”'] : ['“I can explain every bill. Sit down, it takes an hour.”', '“Ask me anything. That is what the papers are for.”']); }
      if (k === 'saw') { const mates = b ? this.bosses().map(x => x.p).filter(q => q !== p) : s.staff.map(i => S.staff[i]).filter(q => q && q !== p), bad = mates.find(q => b ? q.skim : q.took && !q.honest); return bad && !p.took && !p.skim && this.rnd() < .25 + .15 * Math.max(0, p.loyal || 0) ? say('saw', bad.name) : say('none'); }
      const e = b ? .15 + .25 * (p.proof || 0) : this.proofOf(s, p), guilty = b ? !!p.skim : !p.honest && p.took > 0;
      if (guilty) { if (p.seen || this.rnd() < .08 + .72 * e) { say('admit'); if (b) p.proof = 3; else p.caught = true; p.quiz.yes = true; return T[k]; } return say(e > .5 && this.rnd() < .5 ? 'fair' : 'cold'); }
      if (!b && (p.slip || 0) > 0 && e > .3 && this.rnd() < .7) return say('slip'); if (e > .5) { this.warm(p, -.15); return say('fair'); } this.warm(p, -.55); return say('hurt');
    },
    owes(p) { return Math.round(Math.min((p.took || 0) * .6, p.wage * 24) / 100) * 100; }, // what somebody who admits it can still pay back
    repay(id) { const p = this.S.staff[id]; if (!p || !p.caught) return 0; const n = this.owes(p); p.adv = (p.adv || 0) + n; delete p.caught; delete p.seen; p.told = this.S.day + 60; p.took = 1; p.again = (p.again || 0) + 1; return n; }, // out of the salary, month by month. They are careful for a while, no more than that
    // ---- the footage. A camera records; somebody still has to look ---------------------------------------
    tape(s) { // which of the marked days can still be seen. After two weeks the camera records over them
      if (!s.cam) return []; const S = this.S, from = Math.max(S.day - 14, s.camDay || 0); return [...new Set(this.signs(s).reduce((a, x) => a.concat(x.days), []))].filter(d => d > from).sort((a, b) => a - b);
    },
    tapeWait(s) { return s.taped ? Math.max(0, s.taped + 5 - this.S.day) : 0; },
    watchers(s) { // who could look through it. days: until you hear something
      const own = this.perk('agency'), L = [{ k: 'you', t: 'Watch it yourself tonight', x: 'Hours in front of a screen. Costs you 8 health, and you know at once.', sure: .75, days: 0 }]; if (own) L.push({ k: 'agency', t: 'Give it to your security agency', x: 'They do this every day. Two days, and they miss little.', sure: .9, days: 2 }); else if (this.guarded(s)) L.push({ k: 'guard', t: 'Let your guard go through it', x: 'Two days. A guard who eats lunch with your people may not want to see everything.', sure: .6, days: 2 }); return L;
    },
    watchTape(id, k) { // true if somebody is looking now, or an event with what was seen
      const S = this.S, s = this.shop(id), w = s && this.watchers(s).find(x => x.k === k); if (!w || !this.tape(s).length || this.tapeWait(s)) return false; s.taped = S.day; if (w.days) { (S.tapes = S.tapes || []).push({ id, k, day: S.day + w.days, on: this.tape(s) }); return true; }
      S.health = clamp(S.health - 8, 1, 100); return this.seeTape(s, w, this.tape(s));
    },
    seeTape(s, w, on) { // what is on it. It can show a thief, an honest reason, or nothing at all
      const S = this.S, X = this.signs(s), H = s.hist.filter(h => on.includes(h.day)), P = s.staff.map(i => S.staff[i]).filter(p => p && H.some(h => (h.who || []).includes(p.name))), look = Math.min(1, .45 + .2 * on.length), dayOf = p => (H.find(h => (h.who || []).includes(p.name)) || H[0] || {}).day || S.day - 1;
      const bad = P.filter(p => !p.honest && p.took > 0 && p.trick), slip = P.filter(p => p.honest && (p.slip || 0) > 0).sort((a, b) => b.slip - a.slip)[0], e = { type: 'tape', id: s.id, by: w.k, on: on.length, who: null, k: 'none', day: on[0] || S.day - 1 };
      for (const p of bad) if (this.rnd() < w.sure * look) { p.caught = true; p.seen = p.trick; e.who = p.id; e.k = p.trick; e.day = dayOf(p); break; }
      if (!e.who && X.length && !(bad.length && w.k === 'you' && this.rnd() < .5)) { if (!bad.length && X.some(x => x.k === 'short') && slip && this.rnd() < w.sure) { e.who = slip.id; e.k = 'slip'; e.day = dayOf(slip); } else if (!bad.length && X.some(x => x.k === 'gone') && this.rnd() < w.sure) e.k = 'fell'; }
      return e;
    },
    tapesMorning() { const S = this.S, L = (S.tapes || []).filter(x => S.day >= x.day); if (!L.length) return; S.tapes = S.tapes.filter(x => S.day < x.day); for (const x of L) { const s = this.shop(x.id); if (s) S.events.push(this.seeTape(s, { k: x.k, sure: x.k === 'agency' ? .9 : .6 }, x.on)); } },
    // ---- letters without a name ------------------------------------------------------------------------
    letterMorning() {
      const S = this.S; if (!this.unlocked('town') || S.day < (S.nextTip || 0) || S.events.length > 1) return; const P = Object.values(S.staff).filter(p => !p.quit && !p.head && !p.manager && this.where(p.id) && this.where(p.id).staff.length > 1 && p.days > 14); if (!P.length) return;
      const bad = P.filter(p => !p.honest && p.took > 0 && !p.caught), one = bad.length && this.rnd() < .012 ? this.pick(bad) : this.rnd() < .0022 ? this.pick(P) : null; if (!one) return;
      const k = one.honest || !one.trick ? this.pick(['till', 'gone']) : one.trick; one.tips = (one.tips || 0) + 1; S.nextTip = S.day + 24; S.events.push({ type: 'tip', id: one.id, k });
    },
    letter(e) { const b = this.boss(e.id), p = b ? b.p : this.S.staff[e.id], s = this.where(e.id), up = t => t[0].toUpperCase() + t.slice(1); return TIPS[b ? 'boss' : e.k || 'till'](p.name, p.manager ? D.DISTRICTS[p.manager].name : s ? up(this.called(s)) : 'Your office'); },
    booksMorning() { this.recsWork(); this.tapesMorning(); this.signsMorning(); this.letterMorning(); },
  };
  const put = Sim => { for (const k in add) if (Sim.prototype[k]) throw new Error('taken: ' + k); Object.assign(Sim.prototype, add); Sim.LESSON = LESSON; };
  if (node) module.exports = put; else put(root.Sim);
})(this);
