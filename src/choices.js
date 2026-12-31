// Days that used to be only waiting now ask something: what you talk about in a meeting, how you do an errand, a look at the builders,
// when to call a deal off, and how to begin again after going broke. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), peso = n => '₱' + Math.round(Math.abs(n)).toLocaleString('en-US'), low = t => t[0].toLowerCase() + t.slice(1);
  const TOPICS = { // one per meeting, each only once
    money: ['Talk about money', 'Makes it easier to get better terms at the end'],
    past: ['Ask about their last business', 'They may say more than they want to'],
    place: ['Ask what customers there want', 'You open with a better idea of the price, and a better name'],
  };
  const SAY = {
    money: ['“You count carefully. Good. Then we will find a number.”', '“Fine, fine. We can still move a little on that.”', '“Most people ask that too late. Let us write it down.”'],
    place: ['“They do not mind paying. They mind waiting. Remember that.”', '“Mornings are full, and after lunch you could sleep on the counter.”', '“Ask the driver on the corner. He knows who buys what.”'],
    good: ['“It ran for six years. Go and ask, they still know me there.”', '“We closed because the rent doubled. I have the letter at home.”', '“I lost money on it, and I can tell you exactly how.”'],
    runs: ['They named two different streets for the same shop, and did not notice.', 'They said the last partner “moved away”, and looked at the door.'],
    skims: ['They said the last partner “counted too much”, and laughed alone.', 'Three partners in four years. They call it bad luck.'],
  };
  const WAYS = { // how you do an errand for a new business
    lot: { q: 'Two places are free', opts: [['corner', 'The busy corner', '8% more customers, 12% more rent'], ['side', 'The quiet side street', '15% less rent, 7% fewer customers']] },
    supply: { q: 'The supplier makes an offer', opts: [['bulk', 'Pay a part in advance', 'Supplies cost 5% less for the first 12 weeks'], ['plain', 'Pay as you go', 'Normal price, and you keep your cash']] },
    permit: { q: 'A man at city hall has an idea', opts: [['proper', 'Wait in line like everyone', 'Everything is in order'], ['fast', 'Pay him, no receipt', 'The building is done a day sooner. Three in ten are caught later, and fined']] },
  };
  const AGAIN = { // after going broke. One of these, for four weeks
    sister: ['Move in with Ate Liza', 'You live on half the money for four weeks. Little sleep, so you get tired sooner'],
    cart: ['Sell from a cart', 'You pay less than half the rent for four weeks, but one in ten customers does not find you'],
    coupons: ['Sell meal cards to the neighbours', 'You get ₱6,000 today, and give back ₱170 a day for four weeks'],
  };
  const add = {
    // ---- meetings -----------------------------------------------------------------------------
    topicsLeft(id) { const d = this.S.deals[id], T = d.topics || {}; return Object.keys(TOPICS).filter(k => !T[k] && !(k === 'past' && !d.nat)); },
    topic(id, k) { // what you chose to talk about. Returns what they said
      const d = this.S.deals[id]; if (!d || !this.topicsLeft(id).includes(k)) return ''; d.topics = Object.assign({}, d.topics, { [k]: 1 });
      if (k === 'money') { d.soft = .25; return this.pick(SAY.money); }
      if (k === 'place') { d.lore = 1; return this.pick(SAY.place); }
      const bad = d.nat !== 'fine' && this.rnd() < .5, text = this.pick(bad ? SAY[d.nat] : SAY.good); d.chk = d.chk || {}; d.chk.face = bad ? { bad: true, text } : { text, face: true }; return text;
    },
    // ---- errands for a new business -------------------------------------------------------------
    errandCost(id, k) { const c = D.DEALS[id].cost; return k === 'bulk' ? Math.max(800, Math.round(c * .025 / 100) * 100) : k === 'fast' ? Math.max(500, Math.round(c * .01 / 100) * 100) : 0; },
    chooseWay(id, st, k) {
      const S = this.S, d = S.deals[id], c = this.errandCost(id, k), s = this.shop(id); if (!d || (d.ways || {})[st] || S.cash < c) return false; if (c) this.book('other', -c); d.ways = Object.assign({}, d.ways, { [st]: k });
      if (k === 'fast' && d.state === 'signed') d.build = Math.max(0, d.build - 1); if (k === 'fast' && this.rnd() < .3) d.bribed = c; if (s) this.applyWays(s); return true;
    },
    applyWays(s) { // when it opens
      const S = this.S, d = S.deals[s.id], W = d && d.ways || {}; if (W.lot && !s.spot) { s.spot = W.lot; s.rent = Math.round(s.rent * (W.lot === 'corner' ? 1.12 : .85) / 10) * 10; } if (W.supply === 'bulk') { S.mods.push({ on: s.id, cost: .95, until: S.day + 84, why: 'Supplies you paid in advance: 5% cheaper' }); delete W.supply; }
      if (d.bribed) { S.later.push({ day: S.day + 12 + Math.floor(this.rnd() * 25), fx: { caught: [s.id, d.bribed * 6] } }); delete d.bribed; } if (d.lore) { this.learn(s, 'ask'); s.rep = Math.min(100, s.rep + 4); delete d.lore; } delete d.topics; delete d.soft;
    },
    spotOf(s) { return s.spot === 'corner' ? 1.08 : s.spot === 'side' ? .93 : 1; },
    // ---- a look at the building work ------------------------------------------------------------
    offerSite(id) { const S = this.S, d = S.deals[id]; if (d.build < 2) return; S.errands.push({ id: 'site-' + id, label: `Look at the builders of the ${low(D.TYPES[id].name)}`, short: 'Site', lot: id, from: S.day + 1, until: S.day + d.build - 1, ok: { site: id } }); },
    seeSite(id) {
      const S = this.S, d = S.deals[id]; if (!d || d.state !== 'signed' || !d.paid || d.hole) return; d.chk = d.chk || {};
      if (d.nat === 'runs' && d.flee) { d.chk.site = { bad: true, text: 'The workers have not been paid for three days, and nobody ordered the windows.' }; S.events.push({ type: 'vetted', id, k: 'site' }); return; }
      d.chk.site = { text: 'The work is real, and the workers are paid.' }; const was = d.build; d.build = Math.max(1, d.build - 1); S.events.push({ type: 'note', t: `${this.goer || 'You'} looked at the builders`, x: `They work faster when somebody watches${was > d.build ? `: ${d.build} more day${d.build > 1 ? 's' : ''} now` : ''}. ${d.nat ? 'The workers are paid, and the money goes where it should.' : ''}` });
    },
    // ---- calling a deal off -----------------------------------------------------------------------
    offTerms(id) { // what it costs to stop now
      const d = this.S.deals[id], bad = !!d.nat && this.clues(id).bad > 0, part = clamp(d.build / D.DEALS[id].build, 0, 1);
      return { bad, paid: d.paid ? d.sum : 0, back: !d.paid ? 0 : d.hole ? Math.round((d.sum - d.hole) * .4) : Math.round(d.sum * (.35 + .45 * part + (d.safe ? .1 : 0)) / 100) * 100, name: d.state === 'signed' && !bad && !d.hole };
    },
    callOff(id) {
      const S = this.S, d = S.deals[id]; if (!d || !['open', 'signed'].includes(d.state)) return null; const o = this.offTerms(id), who = this.who(id); if (o.back) { S.cash += o.back; this.note('build', o.back); }
      if (o.name) S.shops[0].rep = clamp(S.shops[0].rep - 3, 3, 100); for (const n in S.plan) { const p = S.plan[n]; if (+n > S.day && (['meet', 'step'].includes(p.k) && p.id === id || p.k === 'errand' && new RegExp(`^(vet-\\w+|site)-${id}$`).test(p.id))) delete S.plan[n]; }
      S.errands = S.errands.filter(e => !(e.ok.vet && e.ok.vet[0] === id || e.ok.site === id)); S.events = S.events.filter(e => !(['terms', 'vetted', 'met', 'gone', 'step', 'shook', 'call'].includes(e.type) && e.id === id));
      Object.assign(d, { state: 'hidden', paid: false, met: 0, build: 0, hole: 0, flee: 0, ready: false, steps: {}, chk: {}, back: S.day + 28, no: S.day + 7 }); for (const k of ['ways', 'topics', 'soft', 'lore', 'bribed', 'better', 'sum']) delete d[k];
      this.say(`You called off the ${low(D.TYPES[id].name)} with ${who}.${o.back ? ` ${peso(o.back)} came back.` : ''}${o.name ? ' People talk about it a little.' : ''}`); return o;
    },
    // ---- after going broke --------------------------------------------------------------------------
    restart(k) { const S = this.S; if (!AGAIN[k]) return false; S.again = { k, until: S.day + 28 }; if (k === 'coupons') { S.cash += 6000; this.note('loanIn', 6000); } return true; },
    helped(k) { const a = this.S.again; return !!a && a.k === k && this.S.day <= a.until; },
    againNight() { const S = this.S; if (this.helped('coupons')) this.book('other', -170); if (S.again && S.day >= S.again.until) { S.events.push({ type: 'note', t: 'Four weeks are over', x: { sister: 'You move back to your own place. Your food and home cost the normal amount again.', cart: 'You are back in your shop, and pay rent again.', coupons: 'The last meal card is used. You owe the neighbours nothing.' }[S.again.k] }); delete S.again; } },
  };
  const put = Sim => { Sim.TOPICS = TOPICS; Sim.WAYS2 = WAYS; Sim.AGAIN = AGAIN; Object.assign(Sim.prototype, add); };
  if (node) module.exports = put; else put(root.Sim);
})(this);
