// The evenings of a large company. Your managers do the small jobs, and you say which one matters most.
// What is left for you are decisions: which shop to save, where the money goes, whom to believe, and what to promise.
// Most answers show days later, and the people in your office tell you what they know. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./tiers.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), low = t => t[0].toLowerCase() + t.slice(1), peso = n => (n < 0 ? '−₱' : '₱') + Math.abs(Math.round(n)).toLocaleString('en-US'), nice = n => { const k = Math.pow(10, Math.max(1, Math.floor(Math.log10(Math.abs(n) || 1)) - 1)); return Math.round(n / k) * k; }, many = (n, a, b) => `${n} ${n === 1 ? a : b || a + 's'}`;
  const DUTY = { teach: ['Teach new people', 'taught', 'They learn a bit faster.'], fix: ['Clean and repair', 'repaired', 'Things last a bit longer.'], count: ['Count the cash', 'counted', 'Less goes missing from the drawers.'], call: ['Call customers', 'called', 'Your name gets a bit better.'] };
  const REST = { save: 14, budget: 9, order: 10, investor: 56, client: 16, fight: 28, visit: 5, poach: 30 }; // days before the same decision comes back
  const ORDER = { sell: { t: 'Sell more', x: 'About 5% more customers. People feel pushed', demand: 1.05, rep: -.3 }, cost: { t: 'Spend less', x: 'Supplies cost 4% less. A few customers notice', demand: .98, cost: .96, rep: -.12 }, serve: { t: 'Be kind to customers', x: 'It takes longer, and your name gets better', demand: .98, rep: .4 }, rest: { t: 'Go easy on the team', x: 'You sell less, and people stay longer', demand: .96, warm: .16 } };
  const BUDGET = { ads: ['Advertising', 'About 5% more customers, for a week'], repair: ['Repairs', 'Everything you own gets 8% better'], people: ['Training', 'Everybody learns a little, and feels seen'] };
  const RICH = [['Mrs. Villar', 'She owns three hotels.'], ['Mr. Tan', 'He sold his bus company last year.'], ['Ms. Ocampo', 'She puts money into food and shops.'], ['Mr. Reyes', 'He used to run a bank.']];
  const add = {
    bigFirm() { // is there somebody for the small jobs?
      const S = this.S, H = this.bosses().filter(b => b.role === 'head' || b.role === 'area').length, n = this.firmSize(); return H > 1 && (S.shops.length > 4 || n > 11) || H > 0 && n > 11 && Object.keys(S.office).length > 1;
    },
    runBy(s) { const p = this.managerOf(s.id); return p && !p.quit ? p : null; },
    // ---- what your managers do every evening, without you -------------------------------------------
    setDuty(k) { if (!DUTY[k]) return false; this.S.duty = k; return true; },
    dutyNight() {
      const S = this.S, k = S.duty || 'teach'; let n = 0;
      for (const s of S.shops) {
        const m = this.runBy(s), h = s.hist[s.hist.length - 1]; if (!m || !h || h.day !== S.day || !h.open) continue; const q = .6 + (m.skill || .5) * .7;
        if (k === 'teach') { const p = s.staff.map(i => S.staff[i]).filter(p => p && p !== m && p.trained < .9).sort((a, b) => a.trained - b.trained)[0]; if (p) { p.trained = clamp(p.trained + .015 * q * p.learn, 0, .98); n++; } }
        if (k === 'fix') { const g = Object.keys(s.gear).map(g => [g, this.itemAt(s, g)]).filter(x => x[1] > 0 && x[1] < 85).sort((a, b) => a[1] - b[1])[0]; if (g) { (s.use = s.use || {})[g[0]] = Math.min(85, g[1] + .8 * q); n++; } }
        if (k === 'count') { for (const i of s.staff) if (S.staff[i]) S.staff[i].told = Math.max(S.staff[i].told || 0, S.day + 2); n++; }
        if (k === 'call') { s.rep = clamp(s.rep + .1 * q, 3, 100); n++; }
      }
      S.dutyDid = { day: S.day, k, n };
    },
    // ---- three decisions, energy for one -------------------------------------------------------------------
    bossJobs() {
      const S = this.S, L = [], at = S.bossAt = S.bossAt || {}, ok = k => S.day - (at[k] || -99) >= REST[k], put = (k, w, x) => L.push({ k, w, ...x }), M = this.month(), day = Math.max(1000, M.sales / 28), live = S.shops.filter(s => !s.work && !(s.party && s.party.day > S.day) && !s.sale), bosses = this.bosses().filter(b => (b.role === 'head' || b.role === 'area') && !b.p.quit);
      if (ok('save') && !S.push) { const bad = live.map(s => [s, this.health7(s)]).filter(x => x[1].n > 2 && x[1].week < 0).sort((a, b) => a[1].week - b[1].week).slice(0, 3).map(x => x[0].id); if (bad.length) put('save', 3.2 + bad.length * .4, { L: bad }); }
      if (ok('budget') && !S.order && S.cash > day * 1.5) put('budget', 2, { amt: nice(day * .12) });
      if (ok('order') && !S.order) put('order', 2.4);
      if (ok('investor') && !S.pub && !S.float && !S.buyer && !S.shield && !S.slump && S.own > .7 && M.profit > 1e5) { const v = this.firmWorth(), f = .62 + this.fate('rich' + S.day) * .76, i = Math.floor(this.fate('who1' + S.day) * RICH.length); if (v > 1e6) put('investor', 1.7, { i, amt: nice(v * .08 * f), fair: nice(v * .08) }); }
      if (ok('client') && !(S.promise && S.promise.length)) { const c = live.filter(s => s.staff.length && s.rep > 45 && !this.closedOn(s, S.day + 1)), s = c[Math.floor(this.fate('cl' + S.day) * c.length)]; if (s) put('client', 2.1, { s: s.id, name: D.BIGS[Math.floor(this.fate('cn' + S.day) * D.BIGS.length)], amt: nice(this.worth0(s) * (1 + this.fate('ca' + S.day))) }); }
      if (ok('fight') && bosses.length > 2) { const thief = bosses.filter(b => b.p.skim), f = this.fate('fi' + S.day), b = thief.length && f < .6 ? thief[Math.floor(f / .6 * thief.length)] : bosses[Math.floor(f * bosses.length)], R = bosses.filter(x => x !== b), a = R[Math.floor(this.fate('fa' + S.day) * R.length)]; put('fight', 1.9, { a: a.p.id, b: b.p.id }); }
      if (ok('poach') && !S.lure) { const p = bosses.map(b => b.p).filter(p => (p.loyal || 0) < 1.6 && p.days > 25).sort((a, b) => b.skill - a.skill)[0]; if (p) put('poach', 1.9, { p: p.id }); }
      const far = live.filter(s => this.unseen(s) > 6).sort((a, b) => this.unseen(b) - this.unseen(a)).slice(0, 3).map(s => s.id); if (ok('visit') && far.length) put('visit', 1.6 + far.length * .2, { L: far });
      const X = this.anyJobs().filter(j => ['sleep', 'call', 'read', 'spy'].includes(j.k)).map(j => ({ ...j, w: j.k === 'sleep' ? j.w : j.w * .3 }));
      return L.concat(X).map(j => ({ ...j, w: j.w + this.fate(`boss${S.day}${j.k}`) * 2 })).sort((a, b) => b.w - a.w).slice(0, 3).map(({ w, ...j }) => j);
    },
    // ---- what you can answer: [id, title, what everybody can see, what your office knows] ---------------------------
    roomy(s) { return this.spare(s) > this.expect(s, this.S.day + 1, false).want * .05; }, // could it serve more people?
    bossAsk(j) {
      const S = this.S, O = S.office, nm = id => { const s = this.shop(id); return s ? this.called(s) : ''; }, say = (role, t) => O[role] ? `${O[role].name}: ${t}` : '';
      if (j.k === 'save') return j.L.map(id => this.shop(id)).filter(Boolean).map(s => { const y = this.weekWhy(s); return [s.id, `The ${nm(s.id)}, ${peso(this.pushCost(s))}`, `Lost ${peso(-this.health7(s).week)} this week. ${y ? y.text : ''}`, say('accountant', this.roomy(s) ? 'more people would help here' : 'it cannot serve more people anyway')]; }).concat([['none', 'None of them', 'Keep the money. They have to manage alone']]);
      if (j.k === 'budget') { const all = S.shops.length, n = S.shops.filter(s => this.roomy(s)).length, w = this.tired(55).length, g = Object.values(S.staff).filter(p => p.trained < .85).length; return Object.keys(BUDGET).map(k => [k, `${BUDGET[k][0]}, ${peso(j.amt)}`, BUDGET[k][1], k === 'ads' ? say('marketing', n < all ? `${n} of ${all} shops have room for more people` : 'every shop has room for more people') : k === 'repair' ? say('ops', w ? `${many(w, 'thing')} nearly worn out` : 'nothing is badly worn') : say('trainer', g ? `${many(g, 'person', 'people')} still learning` : 'everybody knows their work')]); }
      if (j.k === 'order') { const r = S.shops.reduce((a, s) => a + s.rep, 0) / S.shops.length, l = Object.values(S.staff).reduce((a, p) => a + (p.loyal || 0), 0) / Math.max(1, Object.keys(S.staff).length); return Object.keys(ORDER).map(k => [k, ORDER[k].t, ORDER[k].x, k === 'serve' ? say('care', r < 60 ? 'too many people complain' : 'most people are happy') : k === 'rest' ? say('hr', l < .3 ? 'some people are looking for other work' : 'people like it here') : k === 'cost' ? say('buyer', 'I know where we can save') : say('marketing', S.shops.filter(s => this.roomy(s)).length * 2 > S.shops.length ? 'most shops have room' : 'the lines are long already')]); }
      if (j.k === 'investor') return [['yes', `Yes, ${peso(j.amt)}`, 'They get 8% of the company, and of every profit from now on', O.accountant ? say('accountant', `8% is worth about ${peso(j.fair)}`) : 'An accountant could tell you what 8% is worth'], ['more', `Ask for ${peso(nice(j.amt * 1.2))}`, 'They may say yes. They may also stand up and leave'], ['no', 'No, thank you', 'It stays yours. The dinner was good']];
      if (j.k === 'client') { const s = this.shop(j.s); if (!s) return [['no', 'No', 'It is not possible any more']]; const c = this.ableTo(s), n = s.staff.map(i => S.staff[i]).filter(p => p && p.trained >= .85).length, x = `${many(n, 'person', 'people')} there can work alone. ${this.roomy(s) ? 'They have time.' : 'They are busy already.'}`, m = this.runBy(s), tip = v => m ? `${m.name}: ${v > .75 ? 'we can do that' : v > .5 ? 'it will be close' : 'please do not'}` : ''; return [['all', `Everything, ${peso(j.amt)}`, x, tip(c - .15)], ['half', `Only half, ${peso(nice(j.amt / 2))}`, 'Safer, and they respect it', tip(c + .15)], ['no', 'No', 'They will ask somebody else']]; }
      if (j.k === 'fight') { const a = S.staff[j.a], b = S.staff[j.b]; if (!a || !b) return [['ask', 'Listen to everybody', 'One of them is gone already']]; const right = this.fate('au' + S.day + j.b) < .8; return [['a', `Believe ${a.name}`, `Tell ${b.name} that you know`, say('auditor', !!b.skim === right ? `the costs of ${b.name} look too high` : `the costs of ${b.name} look normal`)], ['b', `Believe ${b.name}`, `Tell ${a.name} to stop talking`], ['look', `Say nothing, and have it checked, ${peso(this.lookCost())}`, 'In a week you know. Nobody is hurt']]; }
      if (j.k === 'visit') return j.L.map(id => this.shop(id)).filter(Boolean).map(s => [s.id, `The ${nm(s.id)}`, `You were there ${many(this.unseen(s), 'day')} ago. ${this.runBy(s) ? `${this.runBy(s).name} runs it` : 'Nobody runs it'}`, this.loose(s) > .1 ? 'It gets careless' : '']);
      if (j.k === 'poach') { const p = S.staff[j.p]; if (!p) return [['dinner', 'Too late', 'They are gone already']]; const up = Math.round(p.wage * .12 / 10) * 10; return [['raise', `Pay ${peso(up)} more a day`, 'For as long as they stay', (p.loyal || 0) < .3 ? say('hr', 'they are not happy here') : say('hr', 'they like working for you')], ['bonus', `A bonus of ${peso(p.wage * 10)}`, 'Once. It is forgotten one day'], ['dinner', 'Take them out for dinner, ₱2,500', 'Good words, good food, and no promise']]; }
      return [];
    },
    whoKnows(j) { // nobody in the office can say anything about this: who could?
      const r = { save: 'accountant', budget: 'marketing', order: 'marketing', fight: 'auditor', poach: 'hr' }[j.k], n = { accountant: 'An accountant', marketing: 'Somebody for marketing', auditor: 'An auditor', hr: 'Somebody for H.R.' }[r]; return r && !this.S.office[r] && !this.bossAsk(j).some(o => o[3]) ? `${n} in your office could tell you more.` : '';
    },
    bossCost(j, o) { // what an answer costs tonight
      const p = j.p && this.S.staff[j.p]; if (o === 'none' || o === 'no') return 0; return j.k === 'save' ? this.pushCost(this.shop(o)) : j.k === 'budget' ? j.amt : j.k === 'fight' && o === 'look' ? this.lookCost() : j.k === 'poach' && p ? o === 'bonus' ? p.wage * 10 : o === 'dinner' ? 2500 : 0 : 0;
    },
    pushCost(s) { return nice(this.worth0(s) * .9); },
    lookCost() { return nice(Math.max(2000, this.auditCost() * .35)); },
    ableTo(s) { const P = s.staff.map(i => this.S.staff[i]).filter(Boolean), n = Math.max(1, this.needed(s)); return clamp(.25 + .45 * Math.min(1, P.filter(p => p.trained >= .85).length / n) + (this.roomy(s) ? .2 : 0) + (this.runBy(s) ? .08 : 0), .1, .95); },
    bossDo(j, o) { // what happens right away. The rest comes later, in bossNight
      if (!this.bossAsk(j).some(x => x[0] === o) || this.bossCost(j, o) > Math.max(0, this.S.cash)) return null; const S = this.S, s = j.s && this.shop(j.s), day = S.day, at = S.bossAt = S.bossAt || {}; at[j.k] = day; let R = { t: '', x: '' };
      if (j.k === 'save') {
        if (o === 'none') return { t: 'You keep the money', x: 'Sometimes that is right. Look at them again in two weeks: a shop that always loses should be sold or closed.' }; const q = this.shop(o), c = this.pushCost(q); this.nightBook(-c); S.mods.push({ on: q.id, demand: 1.14, until: day + 14 }); q.rep = clamp(q.rep + 3, 3, 100); q.eye = day; S.push = { id: q.id, was: this.health7(q).week, until: day + 14, c };
        for (const id of j.L) if (id !== o) { const x = this.shop(id), m = x && this.runBy(x); if (m) this.warm(m, -.08); } return { t: `You save the ${this.called(q)}`, x: `${peso(c)} for new light, a clean front and a week of offers. In two weeks you hear if it was worth it.` };
      }
      if (j.k === 'budget') {
        this.nightBook(-j.amt); if (o === 'ads') S.mods.push({ on: 'all', demand: 1.05, until: day + 7 }); if (o === 'repair') for (const q of S.shops) for (const g in q.gear) { const a = this.itemAt(q, g); if (a > 0) (q.use = q.use || {})[g] = Math.max(a, Math.min(92, a + 8)); } if (o === 'people') for (const p of Object.values(S.staff)) { p.trained = Math.max(p.trained, Math.min(.98, p.trained + .04 * p.learn)); this.warm(p, .04); }
        S.order = { k: 'budget', o, until: day + 7, was: this.lastWeek(), amt: j.amt }; return { t: `${BUDGET[o][0]} gets ${peso(j.amt)}`, x: o === 'ads' ? 'The posters go up tomorrow morning.' : o === 'repair' ? 'They were in every shop with oil and screws.' : 'One evening, one teacher, too many sandwiches.' };
      }
      if (j.k === 'order') { const x = ORDER[o]; S.mods.push({ on: 'all', demand: x.demand, ...(x.cost ? { cost: x.cost } : {}), until: day + 7 }); if (x.warm) for (const p of Object.values(S.staff)) this.warm(p, x.warm); S.order = { k: 'order', o, until: day + 7, was: this.lastWeek(), rep: S.shops.reduce((a, q) => a + q.rep, 0) / S.shops.length }; return { t: `This week: ${low(x.t)}`, x: 'Every manager got the same message. In a week you see what it did.' }; }
      if (j.k === 'investor') {
        if (o === 'no') return { t: `You said no to ${RICH[j.i][0]}`, x: 'You own the same as yesterday, and you sleep the same.' }; const asked = o === 'more', yes = !asked || this.fate('deal' + day) < (j.amt < j.fair ? .65 : .25), amt = asked ? nice(j.amt * 1.2) : j.amt; if (!yes) return { t: `${RICH[j.i][0]} stood up`, x: '“You think too much of yourself.” You paid for dinner.', good: false };
        S.cash += amt; this.note('raise', amt); S.own *= .92; S.outside = 1 - S.own; const f = amt / j.fair; return { t: `${peso(amt)} for 8%`, x: `Now ${Math.round(S.own * 100)}% is yours. Every Sunday they get their part of the profit. ${f > 1.08 ? 'It was a good price.' : f < .92 ? `It was worth more, about ${peso(j.fair)}.` : 'It was a fair price.'}`, good: f > .92 };
      }
      if (j.k === 'client') { if (o === 'no') return { t: `You said no to ${j.name}`, x: 'They shook your hand. Maybe next year.' }; const all = o === 'all', p = clamp(this.ableTo(s) + (all ? -.15 : .15), .08, .97); (S.promise = S.promise || []).push({ s: s.id, name: j.name, amt: all ? j.amt : nice(j.amt / 2), due: day + 7, ok: this.fate('do' + day) < p }); return { t: `You promised it to ${j.name}`, x: `The ${this.called(s)} has one week. If it is late, you pay.` }; }
      if (j.k === 'fight') {
        const a = S.staff[j.a], b = S.staff[j.b]; if (!a || !b) return { t: 'You listened', x: 'It was very quiet.' }; if (o === 'look') { const c = this.lookCost(); this.nightBook(-c); S.look = { id: b.id, by: a.id, day: day + 7 }; return { t: 'Somebody looks at the papers', x: 'In a week you know. Until then you smile at both.' }; }
        if (o === 'b') { this.warm(a, -.35); this.warm(b, .1); return { t: `You believe ${b.name}`, x: `${a.name} will not come to you again so soon. You do not know if that was right.` }; }
        const x = this.boss(b.id); if (b.skim && x) { this.warm(a, .3); this.evidence(x, 1, a.name); return { t: `${b.name} went very red`, x: `${a.name} was right about something. Now you need proof.`, good: true }; } this.warm(b, -.6); return { t: `${b.name} is hurt`, x: 'They showed you every paper. All of it was right. That will not be forgotten.', good: false };
      }
      if (j.k === 'visit') {
        const q = this.shop(o), l = this.loose(q), m = this.runBy(q), x = m && this.boss(m.id); q.eye = day; for (const i of q.staff) if (S.staff[i]) S.staff[i].told = Math.max(S.staff[i].told || 0, day + 6); if (x && m.skim && this.fate('vi' + day) < .5) { this.evidence(x, 1, 'You'); return { t: `Something is wrong at the ${this.called(q)}`, x: `The papers of ${m.name} do not fit what you see.`, good: false }; }
        const w = this.tired(35).filter(y => y.s === q)[0], need = this.needed(q) - q.staff.length; return { t: `You stood in the door of the ${this.called(q)}`, x: `${l > .1 ? 'It was careless, and nobody expected you. Tomorrow it will be better.' : 'It was clean, and somebody offered you coffee.'} ${w ? `One thing is nearly broken: ${low(this.itemName(q, w.k))}.` : need > 0 ? `They need ${many(need, 'more person', 'more people')}.` : ''}`, good: true };
      }
      if (j.k === 'poach') { const p = S.staff[j.p]; if (!p) return { t: 'Too late', x: 'They are gone.' }; if (o === 'raise') { p.wage += Math.round(p.wage * .12 / 10) * 10; p.asked = day; this.warm(p, .6); } else if (o === 'bonus') { this.nightBook(-p.wage * 10); p.sinceBonus = 0; this.warm(p, .45); } else { this.nightBook(-2500); this.warm(p, .22); } const stays = (p.loyal || 0) + this.fate('po' + day) * .6 > .55; if (!stays) S.lure = { id: p.id, day: day + 3 }; return { t: stays ? `${p.name} stays` : `${p.name} thinks about it`, x: stays ? '“I told them no before the dessert.”' : 'They thanked you, and looked at the floor. You hear it in a few days.', good: stays }; }
      return R;
    },
    lastWeek() { return Math.round(this.S.ledger.slice(-7).reduce((a, l) => a + this.constructor.profit(l), 0)); },
    // ---- every night: small jobs, and what older decisions became ---------------------------------------------------
    bossNight() {
      const S = this.S; if (this.bigFirm()) this.dutyNight(); const tell = (x, g) => { (S.jobNews = S.jobNews && S.jobNews.day === S.day ? S.jobNews : { day: S.day, L: [] }).L.push({ x, g }); };
      const O = S.order; if (O && O.k === 'order' && S.day <= O.until) { const r = ORDER[O.o].rep || 0; if (r) for (const s of S.shops) s.rep = clamp(s.rep + r, 3, 100); }
      if (O && S.day >= O.until) { S.order = null; const w = this.lastWeek(), up = w - O.was; tell(`${O.k === 'budget' ? BUDGET[O.o][0] : `“${ORDER[O.o].t}”`}: the company made ${peso(w)} this week, ${peso(Math.abs(up))} ${up < 0 ? 'less' : 'more'} than the week before.${O.k === 'order' && O.o === 'serve' ? ' Your reviews are better.' : O.o === 'sell' ? ' Your reviews are a bit worse.' : ''}`, up >= 0); }
      const P = S.push; if (P && S.day >= P.until) { S.push = null; const s = this.shop(P.id); if (s) { const w = this.health7(s).week, up = w - P.was; tell(`The ${this.called(s)}, two weeks later: ${w < 0 ? `it still loses ${peso(-w)} a week` : `it makes ${peso(w)} a week`}. ${up > P.c * .3 ? 'It was worth it.' : up > 0 ? 'A little better.' : 'The money did not help. Its problem is something else.'}`, w >= 0 || up > P.c * .3); } }
      for (const x of (S.promise || []).filter(x => S.day >= x.due)) { S.promise = S.promise.filter(y => y !== x); const s = this.shop(x.s); if (!s) continue; const n = nice(x.amt * (x.ok ? .33 : .16)); this.nightBook(x.ok ? n : -n); s.rep = clamp(s.rep + (x.ok ? 2 : -5), 3, 100); tell(x.ok ? `${x.name} got everything in time. ${peso(n)} for you.` : `The order for ${x.name} was late. You pay ${peso(n)}, and people talk.`, x.ok); }
      const K = S.look; if (K && S.day >= K.day) { S.look = null; const p = S.staff[K.id], b = p && this.boss(K.id); if (b) { if (p.skim) { this.evidence(b, 2, 'The check'); tell(`The check is done. ${p.name} takes money.`, false); } else { tell(`The check is done. The papers of ${p.name} are right.`, true); const a = S.staff[K.by]; if (a) this.warm(a, -.1); } } }
      const U = S.lure; if (U && S.day >= U.day) { S.lure = null; const p = S.staff[U.id]; if (p && !p.quit && !S.events.some(e => e.type === 'resign' && e.id === p.id)) { const need = Math.round(p.wage * 1.25 / 10) * 10; S.events.push({ type: 'resign', id: p.id, rival: need, need, round: 0 }); } }
    },
    bossMorning() { const S = this.S; if (!S.toldBoss && !S.events.length && this.bigFirm()) { S.toldBoss = S.day; S.events.push({ type: 'note', t: 'Your evenings change', x: 'Your managers now do the small jobs without you: teaching, repairs, counting, calls. You only say what matters most. What is left for you in the evening are the big decisions. Most answers come days later, on the report.' }); } }, // tell it once
  };
  const put = Sim => { for (const k in add) if (Sim.prototype[k]) throw new Error('taken: ' + k); Object.assign(Sim.prototype, add); Sim.BOSS = { DUTY, ORDER, BUDGET, REST, RICH }; };
  if (node) module.exports = put; else put(root.Sim);
})(this);
