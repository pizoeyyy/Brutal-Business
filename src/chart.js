// Who works under whom. Moving people up and down, raises and bonuses, and what the others think of it. Runs in Node too.
// A good relationship keeps people. It never says who steals, and it never makes a thief honest.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const r10 = n => Math.round(n / 10) * 10, peso = n => '₱' + Math.round(Math.abs(n)).toLocaleString('en-US');
  const RANKS = { // more: extra pay a day
    staff: { name: 'Staff', more: 0 },
    senior: { name: 'Senior', more: 80, days: 10, does: 'New people beside them learn a third faster, and mistakes do not pull you out of a meeting.' },
    head: { name: 'Store manager', more: 200, days: 20, does: 'Hires, trains and handles people there. Can also put money aside, so look at the pay list sometimes.' },
    area: { name: 'Area manager', more: 400, days: 30, does: 'Runs every shop in one part of town and does errands for you. Leaves their old place in the shop.' },
  };
  const GIFT = { day: { name: 'One day of pay', days: 1, wait: 14, warm: .5, does: 'A thank you. They trust you more.' }, week: { name: 'One week of pay', days: 7, wait: 28, warm: 1.2, does: 'They work about 7% faster for two weeks. Others may notice.' } };
  const add = {
    who2(key) { const k = String(key); return k.startsWith('o:') ? this.S.office[k.slice(2)] : this.S.staff[k]; }, // o:accountant, or the number of somebody in a shop
    rankOf(p) { return p.role && !this.S.staff[p.id] ? 'office' : p.manager ? 'area' : p.head ? 'head' : p.senior ? 'senior' : 'staff'; },
    seniorOf(id) { const s = this.shop(id); return s && s.staff.map(i => this.S.staff[i]).find(p => p && p.senior === id && !p.quit); },
    seniorHere(s, not) { const p = this.seniorOf(s.id); return !!p && p !== not && this.staffOf(s).includes(p); },
    jobName(p) { const r = this.rankOf(p); return r === 'office' ? D.OFFICE[p.role].name : RANKS[r].name; },
    usualPay(p) { // what this work usually earns in town. It says nothing about how good this one is
      const r = this.rankOf(p); if (r === 'office') { const w = D.OFFICE[p.role].wage * (1 + this.reach() * .3); return [r10(w * .92), r10(w * 1.2)]; } const m = k => this.market({ skill: k, manager: p.manager, head: p.head, senior: p.senior }); return [r10(m(.2) * .92), m(.85)];
    },
    ups(p) { // the ways up from here: { to, ok, why, wage, shop }
      const S = this.S, r = this.rankOf(p), s = this.where(p.id), out = []; if (r === 'office' || r === 'area' || !s) return out; const put = (to, why) => out.push({ to, ok: !why, why, wage: p.wage + RANKS[to].more - (r === 'senior' && to !== 'senior' ? RANKS.senior.more : 0) });
      const wait = to => p.quit ? 'Is leaving' : p.days < RANKS[to].days ? `In ${RANKS[to].days - p.days} more day${RANKS[to].days - p.days > 1 ? 's' : ''} of work` : '';
      if (r === 'staff') { const o = this.seniorOf(s.id); put('senior', o ? `${o.name} is already the senior here` : wait('senior') || (p.trained < .85 ? 'Still learning' : '')); }
      if (r !== 'head') { const h = this.headOf(s.id); put('head', S.shops.length < 2 && this.steps(s) < 4 ? 'When you have a second shop, or a much bigger one' : h ? `${h.name} already runs this shop` : wait('head')); }
      if (this.reach() > 0) { const m = S.staff[S.managers[this.dist(s.id)]]; put('area', m ? `${m.name} already runs this part of town` : wait('area')); } return out;
    },
    couldRise(s, to) { // the person in this shop who is ready for that step, the longest here first
      if (to === 'senior' && this.seniorOf(s.id) || this.headOf(s.id)) return null; return s.staff.map(i => this.S.staff[i]).filter(p => p && !p.quit && this.ups(p).some(u => u.to === to && u.ok)).sort((a, b) => b.days - a.days)[0] || null;
    },
    riseHint() { // the first time somebody is ready, say so, and what it is good for. Once for each step
      const S = this.S, T = S.toldUp = S.toldUp || {}; if (this.learning() || S.events.length > 1) return; const all = Object.values(S.staff);
      for (const to of ['senior', 'head']) { if (T[to]) continue; if (all.some(p => p[to])) { T[to] = 1; continue; } if (to === 'head' && S.shops.length < 2) continue; for (const s of S.shops) { const p = this.couldRise(s, to); if (p) { T[to] = 1; S.events.push({ type: 'rise', id: p.id, to }); return; } } }
    },
    passedOver(p) { // who has been here clearly longer, and will notice
      const s = this.where(p.id); return s ? s.staff.map(i => this.S.staff[i]).filter(q => q && q !== p && !q.quit && this.rankOf(q) === 'staff' && q.days > p.days + 14 && q.trained > .85) : [];
    },
    moveUp(id, to) { // returns who is hurt by it, or null when it cannot be done
      const p = this.S.staff[id], u = p && this.ups(p).find(x => x.to === to); if (!u || !u.ok) return null; const hurt = this.passedOver(p), was = !!p.senior, s = this.where(id);
      if (to === 'senior') { p.senior = s.id; p.wage = u.wage; p.asked = p.since = this.S.day; this.warm(p, .5); } else { if (was) { delete p.senior; p.wage -= RANKS.senior.more; } if (!(to === 'head' ? this.makeHead(id) : this.promote(id))) return null; }
      for (const q of hurt) this.warm(q, -.4); return hurt;
    },
    moveDown(id) { // back to ordinary work. { text } or { no: why not }
      const S = this.S, p = S.staff[id], r = p && this.rankOf(p); if (!p || r === 'staff' || p.quit) return { no: 'That is not possible.' }; let s = this.where(id);
      if (r === 'area') { s = S.shops.find(x => this.dist(x.id) === p.manager && x.staff.length < this.slotsOf(x)); if (!s) return { no: 'Every shop in this part of town is full, so there is no place to go back to.' }; delete S.managers[p.manager]; delete p.manager; s.staff.push(p.id); this.dayOff(p, s); }
      delete p.head; delete p.senior; p.wage = Math.max(r10(p.wage - RANKS[r].more), 200); p.skim = 0; this.warm(p, -1.3); p.asked = S.day; if (this.rnd() < .3) { p.quit = 3; return { text: `${p.name} listened, nodded, and gave notice.` }; } return { text: `${p.name} works at the ${this.called(s)} again, for ${peso(p.wage)} a day. They did not say much.` };
    },
    raiseBy(key, wage) { // a raise is for ever. Others in the same shop hear about a big one
      const S = this.S, p = this.who2(key); if (!p || p.quit || !(wage > p.wage)) return false; const o = this.rankOf(p) === 'office'; if (!p.rise || S.day - p.rise.day > 21) p.rise = { day: S.day, from: p.wage }; const was = p.wage;
      if (o) { this.warm(p, Math.min(.6, (wage - was) / was * 3)); p.wage = wage; p.asked = S.day; } else this.raise(p.id, wage);
      const s = !o && this.where(p.id); if (s && wage > p.rise.from * 1.08 && !p.rise.told) { p.rise.told = true; const L = s.staff.map(i => S.staff[i]).filter(q => q && q !== p && !q.quit && q.wage < wage - 40 && this.rankOf(q) === this.rankOf(p)); if (L.length && this.rnd() < .45) { const q = this.pick(L); S.events.push({ type: 'envy', id: q.id, because: p.name, want: r10(q.wage + (wage - q.wage) * .6) }); } }
      return true;
    },
    giftWait(key, k) { const p = this.who2(key), g = p && GIFT[k]; if (!g) return 0; const last = Math.max(p.gift || -99, k === 'week' ? p.big || -99 : -99); return Math.max(0, last + (k === 'week' && (p.big || -99) < (p.gift || -99) ? GIFT.day.wait : g.wait) - this.S.day); },
    reward(key, k) { // { hurt } or false
      const S = this.S, p = this.who2(key), g = GIFT[k]; if (!p || !g || p.quit || this.giftWait(key, k) || S.cash < p.wage * g.days) return false; this.book('wages', -p.wage * g.days); p.gift = S.day; this.warm(p, g.warm); let hurt = null;
      if (k === 'week') { p.big = S.day; p.keen = S.day + 14; const s = this.where(p.id), L = s ? s.staff.map(i => S.staff[i]).filter(q => q && q !== p && !q.quit && S.day - (q.big || -99) > 28) : []; if (L.length && this.rnd() < .5) { hurt = this.pick(L); this.warm(hurt, -.35); } } return { hurt };
    },
    teamCost(s) { return s.staff.map(i => this.S.staff[i]).filter(p => p && !p.quit).reduce((a, p) => a + p.wage, 0); },
    rewardTeam(id) { // one day of pay for everyone in a shop. Nobody can feel left out
      const S = this.S, s = this.shop(id), c = s ? this.teamCost(s) : 0; if (!c || S.cash < c || S.day - (s.thanks || -99) < 14) return false; this.book('wages', -c); s.thanks = S.day; for (const i of s.staff) { const p = S.staff[i]; if (p && !p.quit) { this.warm(p, .5); p.gift = S.day; } } return c;
    },
    recordOf(p) { // facts only: what you can see from outside
      const L = p.log || [], n = L.length, al = p.alone + p.beside; return { n, log: L, sold: n ? L.reduce((a, x) => a + x[1], 0) / n : al ? p.sales / al : null, oops: n ? L.reduce((a, x) => a + x[2], 0) : 0, alone: L.filter(x => x[3]).length };
    },
    logDay(s, r, p, m) { p.log = (p.log || []).slice(-9).concat([[this.S.day, Math.round(r.rev / Math.max(1, r.crew || 1)), (r.by || {})[p.name] || 0, m ? 0 : 1]]); },
    officeAsk() { // people in the office get offers too
      const S = this.S; if (S.events.some(e => e.type === 'offask')) return; for (const k in S.office) { const p = S.office[k]; if (p.days < 30 || S.day - (p.asked || p.hired || 0) < 28) continue; const top = r10(this.usualPay(p)[0] * (1 + (p.skill || .5) * .3)); if (p.wage >= top * .98 || this.rnd() > .03 * (1 - (p.loyal || 0) * .28)) continue; p.asked = S.day; S.events.push({ type: 'offask', role: k, want: top }); return; }
    },
    answerOffice(e, yes) { const S = this.S, p = S.office[e.role]; S.events = S.events.filter(x => x !== e); if (!p) return ''; if (yes) { this.raiseBy('o:' + e.role, e.want); return `${p.name} stays for ${peso(e.want)} a day.`; } this.fireOffice(e.role); return `${p.name} left for the other company.`; },
  };
  const put = Sim => { Sim.RANKS = RANKS; Sim.GIFT = GIFT; for (const k in add) if (Sim.prototype[k]) throw new Error('twice: ' + k); Object.assign(Sim.prototype, add); };
  if (node) module.exports = put; else put(root.Sim);
})(this);
