// Something nice for the people of one shop: a snack, dinner together, a gift. It costs money, it wears off, and too often is worth less. The rules run in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, peso = n => '₱' + Math.round(Math.abs(n)).toLocaleString('en-US');
  const T = {
    snack: { n: 'Treat them to a snack', done: 'Snacks for everybody', each: 60, warm: .07, keen: 2, wait: 3, good: 'They work 7% faster for 2 days', bad: 'Forgotten soon after' },
    eat: { n: 'Eat with your team', done: 'You eat together tonight', each: 180, warm: .2, keen: 0, wait: 10, good: 'They trust you more, and tell you what they see', bad: 'A late evening: 6 energy less' },
    gift: { n: 'Gift for everybody', done: 'A sack of rice for each', each: 480, warm: .45, keen: 10, wait: 30, good: 'They work 7% faster for 10 days, and trust you much more', bad: 'People in your other shops hear about it', bad1: 'Too often, and they expect it' },
  };
  const add = {
    treatCrew(s) { return s.staff.map(i => this.S.staff[i]).filter(p => p && !p.quit); },
    treatCost(s, k) { return T[k].each * (this.treatCrew(s).length + (k === 'eat' ? 1 : 0)); },
    treatWait(s, k) { let l = (s.treats || {})[k]; if (k === 'eat' && s.ate !== undefined && !(l > s.ate)) l = s.ate; return l === undefined ? 0 : Math.max(0, l + T[k].wait - this.S.day); },
    treatWorth(s) { const n = (s.treatLog || []).filter(d => this.S.day - d < 21).length; return n < 3 ? 1 : n < 5 ? .5 : .25; }, // the more often, the less it means
    teamMood(s) { const L = this.treatCrew(s); return L.length ? L.reduce((a, p) => a + (p.loyal || 0), 0) / L.length : 0; },
    treatTeam(id, k) {
      const S = this.S, s = this.shop(id), t = T[k]; if (!s || !t || !this.treatCrew(s).length || this.treatWait(s, k)) return false; const c = this.treatCost(s, k), w = this.treatWorth(s); if (S.cash < c) return false;
      this.book('other', -c); s.spent = (s.spent || 0) + c; (s.treats = s.treats || {})[k] = S.day; s.treatLog = (s.treatLog || []).filter(d => S.day - d < 21).concat(S.day);
      if (k === 'eat') { s.eatOn = w; s.ate = S.day; return true; } for (const p of this.treatCrew(s)) { this.warm(p, t.warm * w); if (w > .3) p.keen = Math.max(p.keen || 0, S.day + t.keen); }
      if (k === 'gift') for (const o of S.shops) if (o !== s && !(S.day - ((o.treats || {}).gift || -99) < 45)) for (const p of this.treatCrew(o)) this.warm(p, -.06); return true;
    },
    treatTalk(s) { // what somebody says over dinner. Only things that are true
      const S = this.S, L = this.treatCrew(s), ok = L.filter(p => p.honest), bad = L.find(p => !p.honest && p.took > 0), H = s.hist.slice(-7).filter(h => h.open), lost = H.reduce((a, h) => a + (h.why && h.why.long || 0), 0), left = H.reduce((a, h) => a + (h.left || 0), 0), poor = L.find(p => p.wage < this.usualPay(p)[0]), tired = this.cond(s) < 60;
      if (bad && ok.length && this.rnd() < .6) return [ok[0], `Count the money after ${bad.name} works. I did not say anything.`]; if (poor) return [poor, `Others pay ${peso(this.usualPay(poor)[0])} a day for this. I think about that sometimes.`]; const p = L[Math.floor(this.rnd() * L.length)];
      if (lost > 20) return [p, `About ${Math.round(lost / H.length)} people a day leave the line. We cannot go faster like this.`]; if (left > 40) return [p, `We throw away about ${Math.round(left / H.length)} a day. It hurts to see.`]; if (tired) return [p, 'Everything in the shop squeaks. Customers hear it.']; return [p, this.bond(p) > 2 ? 'I like it here, Boss. That is all.' : 'Thank you for the food, Boss.'];
    },
    treatNight() { for (const s of this.S.shops) { if (s.eatOn === undefined) continue; const w = s.eatOn; delete s.eatOn; const L = this.treatCrew(s); if (!L.length) continue; for (const p of L) this.warm(p, T.eat.warm * w); this.S.health = Math.max(5, this.S.health - 6); const q = this.treatTalk(s); s.said = { day: this.S.day, id: q[0].id, t: q[1] }; this.S.events.push({ type: 'note', t: 'You ate with your team', x: `${q[0].name} said: “${q[1]}”` }); } },
  };
  const put = Sim => { const P = Sim.prototype; for (const k in add) { if (P[k]) throw Error('name taken: ' + k); P[k] = add[k]; } Sim.TREATS = T; const end = P.endDay; P.endDay = function (...a) { const r = end.apply(this, a); if (this.S.flow) this.treatNight(); return r; }; };
  if (node) { module.exports = put; return; } put(root.Sim);
  root.TreatPages = h => { // on the page with the people of a shop
    const { sim, num, esc, PIC, pface } = h, MOOD = [['They are unhappy with you', 'badt'], ['They keep a distance', 'badt'], ['They get along with you', ''], ['They trust you', 'goodt'], ['They would do anything for you', 'goodt']];
    function card(s) {
      const g = sim(), L = g.treatCrew(s); if (!g.S.flow || !L.length) return ''; const m = MOOD[g.bond({ loyal: g.teamMood(s) })], w = g.treatWorth(s), q = s.said && g.S.day - s.said.day < 8 && g.S.staff[s.said.id];
      const row = k => { const t = T[k], c = g.treatCost(s, k), n = g.treatWait(s, k), now = (s.treats || {})[k] === g.S.day, bad = k === 'gift' && g.S.shops.length < 2 ? t.bad1 : t.bad; return `<div class="prw ${now ? 'on' : ''}">${PIC({ snack: 'juice', eat: 'table', gift: 'bags' }[k], 40)}<div><b>${t.n}</b><small class="p">${t.good}</small><small class="c">${bad}</small></div>${now ? `<p class="goodt">${t.done}</p>` : `<button type="button" class="btn" data-do="treat:${s.id}:${k}" ${n || g.S.cash < c ? 'disabled' : ''}>${n ? `Again in ${n} day${n > 1 ? 's' : ''}` : `₱${num(c)}`}</button>`}</div>`; };
      return `<h3>Do something for your team</h3><p class="dim trm"><b class="${m[1]}">${m[0]}.</b> Happy people stay with you.${w < 1 ? ' <b class="badt">You do this so often that it means less.</b>' : ''}</p>${q ? `<div class="vc">${pface(q, 0, 40)}<div><p>“${esc(s.said.t)}”</p><small>${esc(q.name)}, at dinner</small></div></div>` : ''}<div class="prws">${['snack', 'eat', 'gift'].map(row).join('')}</div>`;
    }
    return { card, run: (id, k) => { const g = sim(), s = g.shop(id), c = s && T[k] && g.treatCost(s, k); return g.treatTeam(id, k) ? { t: `${T[k].done}. ₱${num(c)} paid.`, ding: 1 } : 'no'; } };
  };
})(typeof window !== 'undefined' ? window : this);
