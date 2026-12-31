// The evening job. After closing you have the energy for one thing: three are on the table, and two of them have to wait.
// It also keeps how well you know your own first business. That only makes the hints better, it never costs anything. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), low = t => t[0].toLowerCase() + t.slice(1), peso = n => '₱' + Math.round(n).toLocaleString('en-US');
  const AGAIN = .05; // the same flavour or the same corner two days in a row
  const START = .3; // how well you know your first business on the first day
  const FLAVOR = { calamansi: ['Calamansi', 'Sour and very cold', { sun: .1, cloud: 0, rain: -.08 }], melon: ['Melon', 'Sweet, and everyone knows it', { sun: .03, cloud: .04, rain: 0 }], buko: ['Buko pandan', 'Creamy, a little more special', { sun: .02, cloud: .07, rain: .02 }], cocoa: ['Warm cocoa', 'Nobody sells it here', { sun: -.12, cloud: 0, rain: .16 }] };
  const SPOT = { school: ['The school gate', 'Children come out at four'], plaza: ['The plaza', 'Families walk there in the evening'], terminal: ['The jeepney terminal', 'Tired people on the way home'], church: ['The church steps', 'Quiet, until a service ends'] };
  const WX = { sun: 'a sunny day', cloud: 'a cloudy day', rain: 'a rainy day' };
  const NEIGHBORS = [ // who asks for credit: name, two things you know, and how likely the money comes back. The number is never shown
    ['Aling Nena', 'She sells vegetables at the market.', 'She paid back twice before, once a week late.', .87], ['Boyet', 'He drives a tricycle.', 'People say he still owes the rice store.', .35], ['Lola Pacing', 'She lives alone. Her son works abroad.', 'The son sends money every month.', .92], ['Jun', 'He started a new job last week.', 'He shows you the company ID.', .62], ['Ate Cora', 'She has five children.', 'She has never asked before, and looks at the floor.', .78],
    ['Dodong', 'He jokes with everybody.', '“On my mother, boss. On Friday.” He said that last month, too.', .3], ['Teacher Lita', 'She teaches at the school.', 'Her salary is late again. So far it always came.', .93], ['Rico', 'He bought a new phone yesterday.', 'He asks for twice as much as last time.', .28], ['Mang Tomas', 'He repairs roofs.', 'It rained all week, so he had no work.', .6], ['Kuya Dan', 'He runs the water station.', 'He buys here every morning, and pays in coins.', .85]];
  const PHONES = { quick: { t: 'The urgent one', pay: 110, lose: 60, p: .9, x: ['A student has an exam tomorrow, and the notes are on it.', 'A rider cannot work without it.', 'A mother waits for a call from abroad.'] }, dear: { t: 'The expensive one', pay: 260, lose: 220, p: .72, x: ['New screen, a phone that costs more than your table.', 'Three cameras, and none of them works.', 'It belongs to the captain of the barangay.'] }, wet: { t: 'The risky one', pay: 540, lose: 260, p: .42, x: ['It fell in the sea. It still smells of it.', 'It was in a washing machine, for the whole program.', 'Someone tried to fix it before. With glue.'] } };
  const OMEN = [['The last person who opened it lost two screws.', -.16], ['It switches on for a second.', .14], ['You have done this model before.', .16], ['You have never seen this model.', -.12]];
  const BOOK = { few: ['Call the regulars', 'About 1 more in 12 customers', .08], many: ['Fill every hour', 'About 1 more in 6 customers', .16] };
  const SPECIAL = { stand: 'flavor', fishball: 'spot', sarisari: 'credit', barber: 'book', phonefix: 'bench' };
  const add = {
    fate(tag) { // a number from 0 to 1 that is always the same for this game and this question. It leaves the game's own luck alone
      const S = this.S; if (!S.salt) S.salt = Math.abs(S.seed | 0) % 1e6 + 1; let h = S.salt; for (const c of String(tag)) h = Math.imul(h ^ c.charCodeAt(0), 0x5bd1e995) + 0x1b56c4e9 | 0; h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296;
    },
    // ---- how well you know a business ------------------------------------------------------------
    knowOf(type) { const F = this.S.first; return F && F.type === type ? F.v : this.craftOf(type); },
    knowMore(type, n) { // returns [before, after]
      const F = this.S.first, a = this.knowOf(type); if (F && F.type === type) F.v = clamp(F.v + n, 0, 1) > .995 ? 1 : clamp(F.v + n, 0, 1); else if (a < 1) this.study(type, n); return [a, this.knowOf(type)];
    },
    // ---- what is on the table tonight ----------------------------------------------------------------
    jobsTonight() { // {day, L: three jobs, did}. The same list for the whole evening
      const S = this.S; if (!S.day || this.learning() && !this.can('guess')) return null; if (S.jobs && S.jobs.day === S.day) return S.jobs; if (this.bigFirm()) { const m = this.meetJob(); return S.jobs = { day: S.day, big: true, L: (m ? [m] : []).concat(this.bossJobs().slice(0, m ? 2 : 3)), did: null }; }
      const was = S.jobs && S.jobs.did ? S.jobs.did.k : '', L = [], sp = this.specials(), meet = this.meetJob(); if (meet) L.push(meet); if (sp.length) L.push(sp[S.day % sp.length]); // the job that only this kind of business has
      const G = this.anyJobs().filter(j => j.k !== was || j.w > 3).map(j => ({ ...j, w: j.w + this.fate(`job${S.day}${j.k}`) * 2 })).sort((a, b) => b.w - a.w); for (const j of G) if (L.length < 3) { delete j.w; L.push(j); }
      return S.jobs = { day: S.day, L, did: null };
    },
    specials() { // each first business has its own evening
      const S = this.S, d = S.day + 1; return this.forecast(d) === 'storm' ? [] : S.shops.filter(s => SPECIAL[s.type] && !this.idle(s, d) && !(this.works(s, d) && s.work.shut) && !(s.party && s.party.day > d) && !(s.type === 'sarisari' && (S.credit || []).length > 2)).map(s => ({ k: SPECIAL[s.type], s: s.id }));
    },
    anyJobs() { // the jobs every business has. w: how much it is needed
      const S = this.S, L = [], P = Object.values(S.staff).filter(p => !p.quit && !p.manager && this.where(p.id)), put = (k, w, x) => L.push({ k, w, ...x });
      const pupil = P.filter(p => p.trained < .85 && !(p.away > S.day)).sort((a, b) => a.trained - b.trained)[0]; if (pupil) put('teach', 2.6 + (1 - pupil.trained) * 2, { p: pupil.id });
      const c = S.shops.filter(s => { const h = s.hist[s.hist.length - 1]; return h && h.day === S.day && h.open && !h.owner && (h.who || []).length; }).sort((a, b) => (a.counted || 0) - (b.counted || 0))[0]; if (c && S.day - (c.counted || -9) > 5) put('count', 2.4, { s: c.id });
      const w = this.tired(70).filter(x => x.at > 0)[0]; if (w) put('fix', 1.6 + (70 - w.at) / 25, { s: w.s.id, g: w.k });
      const sup = Object.keys(D.STYLES).filter(k => this.supSpend(k)).sort((a, b) => this.supSpend(b) - this.supSpend(a))[0]; if (!this.learning() && sup && S.day % 2) put('call', 1.5, { sup }); else put('call', 1.5, { s: S.shops[S.day % S.shops.length].id });
      const r = S.shops.find(s => !this.fresh(s, 'rivals') && !this.fresh(s, 'survey')); if (r && this.can('price')) put('spy', 1.9, { s: r.id });
      const know = S.shops.filter(s => this.knowOf(s.type) < 1).sort((a, b) => this.knowOf(a.type) - this.knowOf(b.type))[0], deal = Object.keys(S.deals).find(k => ['open', 'signed'].includes(S.deals[k].state) && this.craftOf(D.LOTS[k] && D.TYPES[k] ? k : 'stand') < 1); if (know || deal) { const t = deal && (!know || S.day % 2) ? deal : know.type; put('read', 1.7 + (1 - this.knowOf(t)), { t }); }
      const team = S.shops.filter(s => s.staff.length && S.day - (s.ate || -99) > 9).sort((a, b) => (a.ate || 0) - (b.ate || 0))[0]; if (team && S.cash > this.dinner(team) * 4) put('eat', 1.4, { s: team.id });
      put('sleep', S.health < 35 ? 5 : S.health < 60 ? 2.6 : S.health < 85 ? 1.2 : .1); return L;
    },
    dinner(s) { return 90 * (s.staff.length + 1); },
    // ---- the choices inside a job ------------------------------------------------------------------
    jobAsk(j) { // [id, title, what you know, picture or nothing]. Empty: there is nothing to choose
      if (this.constructor.BOSS.REST[j.k]) return this.bossAsk(j);
      const S = this.S, s = j.s && this.shop(j.s), d = S.day + 1, know = s ? this.knowOf(s.type) : 1, wx = this.forecast(d), seen = k => (s.tried || {})[k], say = (m, a) => m > 1.05 ? a[0] : m > .98 ? 'It was all right' : a[1], old = k => this.hadIt(s, k) ? 'They had it today' : '';
      if (j.k === 'flavor') { const L = Object.keys(FLAVOR), m = k => this.flavorFit(k, wx) - (old(k) ? AGAIN : 0), best = L.slice().sort((a, b) => m(b) - m(a))[0]; return L.map(k => [k, FLAVOR[k][0], seen(k + wx) ? `${say(seen(k + wx), ['People loved it', 'Few people wanted it'])} on ${WX[wx]}` : FLAVOR[k][1], know >= 1 && k === best ? 'You think this one' : old(k)]); }
      if (j.k === 'spot') { const L = Object.keys(SPOT), m = k => this.spotFit(k, d) - (old(k) ? AGAIN : 0), best = L.slice().sort((a, b) => m(b) - m(a))[0], kind = this.dayKind(d); return L.map(k => [k, SPOT[k][0], seen(k + kind) ? `${say(seen(k + kind), ['A very good place', 'Almost nobody there'])} on a day like this` : SPOT[k][1], know >= 1 && k === best ? 'You think this one' : old(k) && 'You were there today']); }
      if (j.k === 'credit') { const q = this.asksCredit(s), half = Math.round(q.amt / 20) * 10; return [['all', `Yes, ${peso(q.amt)}`, 'They pay you next week', know >= 1 ? q.p > .7 ? 'You think it comes back' : 'You think it is gone' : ''], ['half', `Only ${peso(half)}`, 'Less to lose, less to thank you for'], ['no', 'No', 'They will buy somewhere else for a while']]; }
      if (j.k === 'book') { const e = this.expect(s, d, true); return Object.keys(BOOK).map(k => [k, BOOK[k][0], BOOK[k][1], know >= 1 && (k === 'many') === (this.spare(s) > e.want * .13) ? 'You think this one' : this.S.day - (s.rang || -9) < 4 ? 'You called them this week' : '']); }
      if (j.k === 'bench') return Object.keys(PHONES).map(k => { const f = this.phoneOf(k), p = f.p; return [k, `${PHONES[k].t}, ${peso(f.pay)}`, `${f.x} ${f.omen}`, know >= 1 ? `About ${Math.round(p * 10)} in 10 work out` : know >= .5 ? p > .75 ? 'Looks easy' : p > .5 ? 'Could go wrong' : 'Will probably go wrong' : '']; });
      return [];
    },
    hadIt(s, k) { const e = s.eve; return !!e && e.o === k && e.day === this.S.day; }, // twice in a row is less exciting
    flavorFit(k, wx) { return 1 + (FLAVOR[k][2][wx] || 0) + (this.fate('taste' + k + wx) - .5) * .16; }, // every town has its own taste
    dayKind(d) { const w = this.dow(d); return w === 6 ? 'sun' : w === 5 ? 'sat' : 'week'; },
    spotFit(k, d) { const w = this.dayKind(d), m = D.date(d).m, off = m === 3 || m === 4; return 1 + { school: w === 'week' && !off ? .12 : -.1, plaza: w === 'week' ? 0 : .09, terminal: w === 'week' ? .05 : .01, church: w === 'sun' ? .15 : -.07 }[k] + (this.fate('spot' + k + w) - .5) * .1; },
    asksCredit(s) { const L = NEIGHBORS, i = Math.floor(this.fate('who' + this.S.day) * L.length), busy = (this.S.credit || []).map(c => c.name); let n = L[i]; for (let j = 0; j < L.length && busy.includes(n[0]); j++) n = L[(i + j + 1) % L.length]; return { name: n[0], x: n[1], y: n[2], p: n[3], amt: Math.round((300 + this.fate('amt' + this.S.day) * 600) * Math.min(4, this.vol(s)) / 50) * 50 }; },
    phoneOf(k) { const S = this.S, f = PHONES[k], i = Math.floor(this.fate('ph' + S.day + k) * f.x.length), o = OMEN[Math.floor(this.fate('om' + S.day + k) * OMEN.length)], best = Math.max(...S.shops.filter(s => s.type === 'phonefix').map(s => this.knowOf(s.type)), 0); return { x: f.x[i], omen: o[0], pay: Math.round(f.pay * (.85 + this.fate('py' + S.day + k) * .3) / 10) * 10, lose: f.lose, p: clamp(f.p + o[1] * (k === 'quick' ? .4 : 1) + (best - .6) * .2, .08, .97) }; },
    spare(s) { const e = this.expect(s, this.S.day + 1, true), full = this.served(s, e.want * 3, this.staffOn(s, this.S.day + 1).length + 1); return Math.max(0, Math.round(full - e.want)); }, // chairs that nobody would sit in
    // ---- doing it --------------------------------------------------------------------------------------
    nightBook(n) { if (!n) return; this.book('night', n); },
    doJob(i, opt) { // one job, once an evening. Returns what happened: {k, t, x, bar}
      const J = this.jobsTonight(), S = this.S, j = J && J.L[i]; if (!j || J.did || j.k === 'meet') return null; /* a meeting has its own table: holdMeet */ const s = j.s && this.shop(j.s), p = j.p && S.staff[j.p], A = this.jobAsk(j); if (A.length && !A.some(a => a[0] === opt)) return null; if (j.p && !p || j.s && !s) return null; let R; if (this.constructor.BOSS.REST[j.k]) { R = this.bossDo(j, opt); if (!R) return null; R.k = j.k; return J.did = R; }
      const eve = x => { s.eve = { day: S.day + 1, k: j.k, o: opt, f: x.f, m: x.f - (x.old ? AGAIN : 0) }; };
      if (j.k === 'teach') { const a = p.trained; p.trained = clamp(a + .09 * p.learn, 0, .98); R = { t: `You taught ${p.name}`, x: p.trained >= .85 ? `${p.name} can work alone now.` : 'It goes a bit better already.', bar: [a, p.trained], mark: .85 }; }
      if (j.k === 'count') R = this.countNow(s);
      if (j.k === 'fix') { const a = this.itemAt(s, j.g); s.use = s.use || {}; s.use[j.g] = Math.min(90, a + 14); R = { t: `${this.itemName(s, j.g)}: cleaned and repaired`, x: 'It lasts longer now, and you did not pay anybody.', bar: [a / 100, s.use[j.g] / 100] }; }
      if (j.k === 'call') R = this.callNow(j, s);
      if (j.k === 'spy') { this.learn(s, 'rivals'); const L = s.know.rivals.list; R = { t: 'You looked at three price lists', x: `${L.map(x => `${x[0]} takes ${peso(x[1])}`).join('. ')}. You take ${peso(s.price)}.` }; }
      if (j.k === 'read') { const b = this.knowMore(j.t, .06); R = { t: `You read about the ${low(D.TYPES[j.t].name)}`, x: this.shop(j.t) || S.shops.some(q => q.type === j.t) ? 'You know a little more about your own business.' : 'It is not yours yet, but you will not start from zero.', bar: b }; }
      if (j.k === 'eat') { const c = this.dinner(s); this.nightBook(-c); s.ate = S.day; for (const q of s.staff) this.warm(S.staff[q], .14); R = { t: 'You ate together', x: `It cost ${peso(c)}. They laughed a lot, mostly about you. People who feel at home stay longer. It does not make anyone more honest.` }; }
      if (j.k === 'sleep') { const a = S.health; S.health = Math.min(100, a + 7); R = { t: 'You went to bed early', x: 'Nobody called. It was wonderful.', bar: [a / 100, S.health / 100] }; }
      if (j.k === 'flavor') { eve({ f: this.flavorFit(opt, this.weather(S.day + 1)), old: this.hadIt(s, opt) }); R = { t: `${FLAVOR[opt][0]} tomorrow`, x: 'It is on the sign. Tomorrow evening you hear if people liked it.' }; }
      if (j.k === 'spot') { eve({ f: this.spotFit(opt, S.day + 1), old: this.hadIt(s, opt) }); R = { t: `${SPOT[opt][0]}, at four`, x: 'Tomorrow evening you hear if it was a good place.' }; }
      if (j.k === 'book') { const c = BOOK[opt][2]; eve({ f: 1 + c * (.75 + this.fate('show' + S.day) * .4) * (S.day - (s.rang || -9) < 4 ? .5 : 1) }); s.rang = S.day; R = { t: opt === 'many' ? 'Tomorrow is full' : 'Your regulars come tomorrow', x: opt === 'many' ? 'People without a booking may have to wait. Not everybody waits.' : 'There is still room for people who just walk in.' }; }
      if (j.k === 'credit') { const q = this.asksCredit(s), n = opt === 'all' ? q.amt : opt === 'half' ? Math.round(q.amt / 20) * 10 : 0, cost = Math.round(n * Math.min(.95, this.unitCost(s) / s.price)); if (n) { this.nightBook(-cost); (S.credit = S.credit || []).push({ s: s.id, name: q.name, amt: n, cost, due: S.day + 5 + Math.floor(this.fate('due' + S.day) * 3), pays: this.fate('pay' + S.day + q.name) < q.p }); s.rep = clamp(s.rep + (opt === 'all' ? 1.2 : .5), 3, 100); } else s.rep = clamp(s.rep - .5, 3, 100); R = { t: n ? `${q.name} takes ${peso(n)} of goods` : `You said no to ${q.name}`, x: n ? 'You wrote it on the list behind the door.' : 'They nod, and put everything back on the shelf.' }; }
      if (j.k === 'bench') { const f = this.phoneOf(opt), ok = this.fate('fix' + S.day + opt) < f.p; this.nightBook(ok ? f.pay : -f.lose); s.rep = clamp(s.rep + (ok ? opt === 'quick' ? 1.5 : .4 : -.6), 3, 100); const b = this.knowMore('phonefix', .015); R = { t: ok ? `It works. ${peso(f.pay)} for you` : `It is dead. You pay ${peso(f.lose)}`, x: ok ? opt === 'quick' ? 'They wait outside, and tell everybody.' : 'You check it four times before you believe it.' : 'You learned something about this model. An expensive lesson.', good: ok, bar: b[0] < 1 ? b : null }; }
      R.k = j.k; J.did = R; return R;
    },
    countNow(s) { // honest arithmetic. A right drawer does not prove that every sale went into it
      const S = this.S, h = s.hist[s.hist.length - 1], W = h.who || [], x = Math.round(h.short || 0), who = W.length > 1 ? `${W.slice(0, -1).join(', ')} and ${W[W.length - 1]} worked today` : `${W[0]} worked alone today`; s.counted = S.day; for (const i of s.staff) S.staff[i].told = Math.max(S.staff[i].told || 0, S.day + 6);
      return { t: x > 15 ? `${peso(x)} is missing` : 'The drawer is right', x: `${who}. ${x > 15 ? 'It can be a mistake with change, or more than that.' : 'That does not prove that every sale went into it.'} They all saw you count, so nobody tries much this week.`, good: x <= 15 };
    },
    callNow(j, s) {
      const S = this.S; if (j.sup) { const p = this.sup(j.sup), a = p.warm[p.at]; p.warm[p.at] = Math.min(100, a + 4); const up = this.tie(p.warm[p.at]) > this.tie(a); return { t: `You called ${D.SUPPLIERS[j.sup][p.at]}`, x: up ? `${D.TIES[this.tie(p.warm[p.at])][1]} now. Your price goes down.` : 'You talked about the weather, their children, and rice. A better price needs time.', bar: [a / 100, p.warm[p.at] / 100] }; }
      s.rep = clamp(s.rep + 1.4, 3, 100); if (this.fate('tip' + S.day) < .3 && !this.fresh(s, 'ask')) { this.learn(s, 'ask'); return { t: 'You called a regular customer', x: `They told you honestly: about ${peso(s.know.ask.about)} would feel right to them. You take ${peso(s.price)}.`, good: true }; }
      return { t: 'You called a regular customer', x: 'They were surprised, and will tell their neighbours.' };
    },
    eveBoost(s, day) { const e = s.eve; return e && e.day === day && day === this.S.day ? e.m : 1; }, // it stays a secret until the day is there
    // ---- the day after ----------------------------------------------------------------------------------
    learnNight(s, r, h) { // called after closing: what you learned today, and what last night was worth
      const S = this.S, F = S.first; if (r.open && F && F.type === s.type && F.v < 1) { this.knowMore(s.type, r.owner ? .04 : .006); } for (const i of s.staff) { const p = S.staff[i]; if (p && !p.manager) { p.tr = [p.tr && p.tr[2] === S.day - 1 ? p.tr[1] : p.trained, p.trained, S.day]; } } h.kn = [s.knew === undefined ? this.knowOf(s.type) : s.knew, this.knowOf(s.type)]; if (h.kn[0] >= 1) delete h.kn; s.knew = this.knowOf(s.type);
      const e = s.eve; if (!e || e.day !== S.day) return; const good = e.m > 1.05, so = e.m > .98; let x = '';
      if (!r.open) x = `The ${this.called(s)} was closed, so your job last night was for nothing.`; else if (e.k === 'flavor') { const wx = this.weather(S.day); (s.tried = s.tried || {})[e.o + wx] = e.f; x = `${FLAVOR[e.o][0]} on ${WX[wx] || 'such a day'}: ${good ? 'people loved it' : so ? 'it was all right' : 'few people wanted it'}.`; }
      else if (e.k === 'spot') { (s.tried = s.tried || {})[e.o + this.dayKind(S.day)] = e.f; x = `${SPOT[e.o][0]}: ${good ? 'a very good place today' : so ? 'it was all right' : 'almost nobody was there'}.`; }
      else if (e.k === 'book') { const lost = (h.why || {}).long || 0, n = Math.round((h.want || 0) * (1 - 1 / e.m)); x = `About ${n} came because you called.${lost > 3 ? ` But ${lost} others left, because the line was too long.` : ''}`; }
      if (x) (S.jobNews = S.jobNews && S.jobNews.day === S.day ? S.jobNews : { day: S.day, L: [] }).L.push({ x, g: r.open && e.k === 'book' ? (h.lost || 0) < 4 : r.open && so });
    },
    creditNight() { // neighbors pay, or they do not
      const S = this.S, L = (S.credit || []).filter(c => S.day >= c.due); if (!L.length) return; S.credit = S.credit.filter(c => S.day < c.due); const N = S.jobNews && S.jobNews.day === S.day ? S.jobNews : S.jobNews = { day: S.day, L: [] };
      for (const c of L) { if (c.pays) this.nightBook(c.amt); N.L.push({ x: c.pays ? `${c.name} paid back ${peso(c.amt)}.` : `${c.name} did not come. ${peso(c.cost)} of goods are gone.`, g: c.pays }); }
    },
  };
  const put = Sim => { for (const k in add) if (Sim.prototype[k]) throw new Error('taken: ' + k); Object.assign(Sim.prototype, add); Sim.NIGHTS = { START, FLAVOR, SPOT, PHONES, BOOK, SPECIAL }; };
  if (node) module.exports = put; else put(root.Sim);
})(this);
