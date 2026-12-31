// Before and after an upgrade: what to expect, what it really brought, and what else changed in the same days. Never draws luck. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA;
  const WEEK = 7, avg = (L, f) => L.length ? L.reduce((a, x) => a + (f(x) || 0), 0) / L.length : 0, r1 = v => Math.round(v * 10) / 10, low = t => t[0].toLowerCase() + t.slice(1);
  const add = {
    // ---- before you pay ------------------------------------------------------------------------------
    upName(s, k) { const G = this.constructor; return k.startsWith('path:') ? D.TYPES[k.slice(5)].name : k === 'size' ? 'More space' : k === 'fl' ? G.FLOORS[Math.min(G.FLOORS.length - 1, (s.fl || 0) + 1)] : D.GEAR[s.type].find(x => x[0] === k)[1]; },
    upShop(s, k) { // the same shop, as it would be with it. Only for looking
      const q = { ...s, gear: { ...s.gear }, use: { ...s.use } }; delete q.work; if (k.startsWith('path:')) return { ...q, type: k.slice(5), gear: {}, menu: undefined, missing: {}, level: 0 }; if (k === 'size' || k === 'fl') q[k] = (s[k] || 0) + 1; else { q.gear[k] = 1; q.use[k] = 100; q.level = Math.floor(Object.keys(q.gear).length / 3); } return q;
    },
    upLately(s) { return s.hist.filter(h => h.open && h.want !== undefined && h.off !== 'works').slice(-WEEK); },
    upGuess(s, k) { // from this shop's own last days: { now, then: people and money a day, why, days until it is paid }
      const H = this.upLately(s); if (H.length < 2) return null; const S = this.S, t = D.TYPES[s.type], kept = avg(H, h => h.profit), W = avg(H, h => h.want), U = avg(H, h => h.units), out = (then, gain, why) => ({ n: H.length, now: { people: U, kept }, then: { people: then, kept: kept + gain }, gain: Math.round(gain), why });
      if (k.startsWith('path:')) { const v = this.pathDay(s, k.slice(5)); return out(null, v - kept, 'once you and your people have learned it'); }
      const q = this.upShop(s, k), bare = { ...s }; delete bare.work; let a = 0, b = 0; for (let d = S.day + 1; d < S.day + 8; d++) { a += this.demand(bare, d, true); b += this.demand(q, d, true); }
      const crew = Math.max(1, Math.round(avg(H, h => (h.who || []).length + (h.owner ? 1 : 0)))), R = a ? b / a : 1, u0 = this.served(s, W, crew), u1 = this.served(q, W * R, crew), more = u0 ? Math.max(0, u1 / u0 - 1) * U * (k === 'nice' ? 2 : 1) : 0, /* happier people also tell others */ keep = Math.max(0, avg(H, h => h.price || s.price) - this.unitCost(s)), then = U + (k === 'more' ? U * .13 : more);
      if (k === 'fl') return out(then, this.brings(s, k), 'if you also ask a little more');
      if (k === 'size') { // room alone serves nobody: with the people you have, or with one more
        const rent = this.growPlan(s, k).rent, g0 = more * keep - rent, m2 = u0 ? Math.max(0, this.served(q, W * R, crew + 1) / u0 - 1) * U : 0, g1 = s.staff.length < this.slotsOf(q) ? m2 * keep - rent - 450 * this.wages() : -1e9, one = g1 > g0 && (g1 > 0 || more < W * (R - 1) * .3);
        return Object.assign(one ? out(U + m2, g1, `This is with one more person at work, and their pay. ${crew < 2 ? 'Alone you cannot' : 'The people you have cannot'} serve more than now.`) : out(then, g0, ''), { hire: one });
      }
      const left = avg(H, h => h.left), long = avg(H, h => (h.why || {}).long), few = n => n < 2.5; let gain = more * keep, why = '';
      if (k === 'more') { gain = U * .13 * keep; why = 'some people buy two'; }
      else if (k === 'keep') { gain = t.stock ? left * .66 * this.unitCost(s) : avg(H, h => h.sup) * .08; why = !t.stock ? 'supplies cost you less' : few(left) ? 'You throw almost nothing away now, so it saves little.' : `You throw away about ${Math.round(left)} a day now. Most of it would still be good the next day.`; }
      else if (k === 'fast') why = few(long) ? (avg(H, h => (h.why || {}).soldout) > 5 ? 'People leave because you are sold out, not because of the line. Make more first.' : 'Almost nobody leaves the line now, so it brings little.') : `About ${Math.round(long)} people leave the line every day. With this, more of them stay.`;
      else if (more < W * (R - 1) * .5) why = 'More people would come, but your line is already long. Help or speed first, then this.'; else if (k === 'nice') why = 'It also makes people like the place, and that grows slowly.';
      return out(then, gain, why);
    },
    // ---- when it is paid, and when it is there ---------------------------------------------------------
    upOrder(s, k, cost) { const g = this.upGuess(s, k); s.ord = { k, cost, n: this.upName(s, k), guess: g ? g.gain : null }; },
    upReady(s, k, soon) { // called before anything changes. soon: it only counts from tomorrow
      const S = this.S, o = s.ord && s.ord.k === k ? s.ord : { k, cost: 0, n: this.upName(s, k), guess: null }, from = s.work && s.work.kind === k ? s.work.from : S.day + 1, H = s.hist.filter(h => h.day < from && h.open && h.want !== undefined && h.off !== 'works').slice(-WEEK); delete s.ord;
      const L = s.ups = (s.ups || []).slice(0, 5); L.slice(1).forEach(u => { if (u.over && u.a && u.a.d && u.b) { const y = this.upSays(s, u); u.a.se = Math.max(1, Math.round(y.se)); delete u.b.d; delete u.a.d; } }); /* the days themselves only for the last two */ L.unshift({ ...o, done: soon ? S.day + 1 : S.day, was: { type: s.type, level: s.level || 0, gear: Object.keys(s.gear).join(' '), fl: s.fl || 0, size: s.size || 0 }, b: H.length > 1 ? this.upSum(s, H) : null, a: null });
    },
    builtMorning() { // equipment that is there since this morning gets its moment. Bigger things have their own card
      const S = this.S; if (!this.few() || this.learning()) return; for (const s of S.shops) for (const u of s.ups || []) if (u.done === S.day && s.gear[u.k] && D.FIX[u.k]) S.events.push({ type: 'built', id: s.id, k: u.k, done: u.done });
    },
    upAir(s) { // how good today was for any shop like this, whoever runs it: weather, weekday, season, events. 1 is ordinary
      const t = D.TYPES[s.type], q = this.constructor.shop(s.id, s.opened, {}, s.type); q.rep = 50; q.price = t.price; q.mk = { fair: 1, e: 1.5 }; q.eye = this.S.day; q.br = s.br; const n = this.demand(q, this.S.day, true) / t.demand; return Math.round(n * 1000) / 1000;
    },
    upSum(s, H) { const air = H.filter(h => h.air); return { n: H.length, want: r1(avg(H, h => h.want)), people: r1(avg(H, h => h.units)), sales: Math.round(avg(H, h => h.rev)), kept: Math.round(avg(H, h => h.profit)), lost: r1(avg(H, h => h.lost)), price: r1(avg(H, h => h.price)), keep: r1(Math.max(0, avg(H, h => h.price || s.price) - this.unitCost(s))), me: H.filter(h => h.owner).length, crew: r1(avg(H, h => (h.who || []).length)), rep: Math.round(avg(H, h => h.rep)), air: air.length === H.length ? r1(avg(H, h => h.air) * 100) / 100 : 0, d: H.map(h => [h.day, Math.round(h.profit)]) }; },
    upNight(s, h) { // every evening: one more day after it
      if (h.open) h.air = this.upAir(s); for (const u of s.ups || []) { if (!u.b || u.over || u.done > this.S.day) continue; const H = s.hist.filter(x => x.day >= u.done && x.open && x.want !== undefined && x.off !== 'works').slice(0, WEEK); if (!H.length) { if (this.S.day - u.done > 28) u.over = this.S.day; continue; } u.a = this.upSum(s, H); if (H.length === WEEK) { u.over = this.S.day; if (this.few() && !this.learning()) this.S.events.push({ type: 'upweek', id: s.id, done: u.done, k: u.k }); } }
    },
    // ---- what it brought ------------------------------------------------------------------------------
    upSays(s, u) { // { gain a day, fair: the same with days like before, days until it is paid, also: what else changed }
      const a = u.a, b = u.b; if (!a || !b) return null; const also = [], v = L => { const m = avg(L, x => x[1]); return L.length > 1 ? L.reduce((q, x) => q + (x[1] - m) ** 2, 0) / (L.length - 1) / L.length : 0; }, se = a.se || Math.sqrt(v(a.d) + v(b.d)), /* how much a week goes up and down by itself */ luck = a.air && b.air && !u.k.startsWith('path:') ? a.air / b.air : 1, gain = Math.round(a.kept - b.kept + (luck ? a.people * (1 / luck - 1) * (a.keep || 0) : 0)), /* as if the days had been the same */ up = luck && b.people ? a.want / luck / Math.max(1, b.want) - 1 : 0;
      if (Math.abs(luck - 1) > .07) also.push([luck > 1 ? 'Better days' : 'Quieter days', `Weather, season and events alone bring about ${Math.round(Math.abs(luck - 1) * 100)}% ${luck > 1 ? 'more' : 'fewer'} people`]);
      if (!u.k.startsWith('path:') && Math.abs(a.price / b.price - 1) > .02) also.push(['Your price', `₱${Math.round(b.price)} before, ₱${Math.round(a.price)} after`]); if (Math.abs(a.crew - b.crew) >= .5) also.push(['Your staff', `${b.crew} at work before, ${a.crew} after`]); if (Math.abs(a.me / a.n - b.me / b.n) > .25) also.push(['You', `there on ${b.me} of ${b.n} days before, ${a.me} of ${a.n} after`]);
      if (!u.k.startsWith('path:') && Math.abs(a.rep - b.rep) > 3) also.push(['Your name', a.rep > b.rep ? 'More people speak well of you' : 'Fewer people speak well of you']);
      const o = (s.ups || []).filter(x => x !== u && x.b && Math.abs(x.done - u.done) < 8).map(x => x.n); if (o.length) also.push(['Also new', o.join(', ')]);
      return { gain, up, luck, se, sure: Math.abs(gain) > 1.3 * se, days: gain > 0 && u.cost ? Math.ceil(u.cost / gain) : 0, also };
    },
    allUps() { return this.S.shops.flatMap(s => (s.ups || []).filter(u => u.b).map(u => ({ s, u }))).sort((a, b) => b.u.done - a.u.done); },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
