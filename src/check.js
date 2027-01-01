// Is somebody taking money? What makes a shop suspicious, and sending somebody who can read numbers to look: your auditor, accountant or bookkeeper, or one from outside. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const SURE = { auditor: .95, accountant: .87, bookkeeper: .78, out: .85 }, DAYS = 2, OUT = 3, REST = 10; // how often they find it, and how long it takes
  const BOOK = [.75, .9, 1, 1]; // a shop that writes nothing down is harder to check
  const add = {
    checkRoles() { return Object.keys(SURE).filter(r => this.S.office[r]); }, // best one first
    suspect(s) { // { lv: 0 fine, 1 nobody would notice, 2 something is odd, t }. Only what you can really see: never who, and never what is hidden
      const S = this.S, L = this.constructor.LESSON; if (!s.staff.length && !this.headOf(s.id)) return { lv: 0, t: '' };
      if (s.ck && S.day < s.ck.day + REST) return { lv: 0, t: `${s.ck.by} checked it. ${{ none: 'The money was right', slip: 'Only wrong change', fell: 'Only accidents' }[s.ck.k] || 'They found somebody'}` };
      const x = this.signs(s)[0]; if (x) return { lv: 2, t: `${L[x.k].t}, on ${x.days.length} of ${x.of} days` };
      const h = this.bosses().find(b => b.at === s.id), P = s.staff.map(i => S.staff[i]).concat(h ? [h.p] : []).filter(Boolean); if (P.some(p => (p.tips || 0) > (p.tipOld || 0))) return { lv: 2, t: 'Somebody wrote you a letter about this shop' };
      return !(s.rec || 0) ? { lv: 1, t: 'Nothing is written down here. Nobody would notice missing money' } : { lv: 0, t: 'The money looks right' };
    },
    checkTask(id) { // as an errand for the office
      const [k, a] = String(id).split(':'), s = k === 'check' && this.shop(a); return s && !this.checkNo(s) ? { id, kind: 'check', days: DAYS, t: `Check the money of the ${this.called(s)}`, s: this.suspect(s).t || 'To be sure', own: false } : null;
    },
    checkOn(s) { // who is looking now: { name, day }
      const w = this.sentFor('check:' + s.id), o = (this.S.checks || []).find(x => x.id === s.id); return w ? { name: w.p.name, p: w.p, day: w.day } : o ? { name: 'The outside accountant', day: o.day } : null;
    },
    checkNo(s) { // empty: you can have it checked. Otherwise the reason
      if (this.learning()) return 'First learn the work'; if (this.checkOn(s)) return 'Somebody is looking'; if (!s.staff.length && !this.headOf(s.id)) return 'Only you work here'; return s.ck && this.S.day < s.ck.day + REST ? 'It was checked a few days ago' : '';
    },
    ckCost(s) { return Math.max(1500, Math.round(this.worth0(s) * .6 / 500) * 500); }, // somebody from outside
    checkOut(id) { const S = this.S, s = this.shop(id), c = s && !this.checkNo(s) ? this.ckCost(s) : 0; if (!c || S.cash < c) return 0; this.book('bills', -c); (S.checks = S.checks || []).push({ id, day: S.day + OUT + 1 }); return S.day + OUT + 1; },
    checksMorning() { const S = this.S, L = (S.checks || []).filter(x => S.day >= x.day); if (!L.length) return; S.checks = S.checks.filter(x => S.day < x.day); for (const x of L) this.checked(x.id, 'The outside accountant', 'out'); },
    checked(id, by, role, p) { // the result: a thief, a boss who hides it in the bills, an honest reason, or nothing
      const S = this.S, s = this.shop(id); if (!s) return null; const sure = SURE[role] * BOOK[Math.min(3, s.rec || 0)] * (p && p.skim ? .4 : 1), X = this.signs(s), H = this.bosses().filter(b => (b.role === 'head' || b.role === 'partner') && b.at === id || b.role === 'area' && b.at === this.dist(id)), P = s.staff.map(i => S.staff[i]).filter(Boolean), e = { type: 'check', id, by, k: 'none', who: null, sus: this.suspect(s).lv > 1 };
      const bad = P.filter(q => !q.honest && q.took > 0 && !q.caught).sort((a, b) => b.took - a.took), boss = H.find(b => b.p.skim), q = bad.find(() => this.rnd() < sure), slip = P.filter(a => a.honest && (a.slip || 0) > 0).sort((a, b) => b.slip - a.slip)[0]; let sue = null;
      if (q) { q.caught = true; q.seen = q.trick || 'till'; e.k = 'thief'; e.who = q.id; } else if (boss && this.rnd() < sure) { e.k = 'boss'; e.who = boss.p.id; sue = boss; }
      else if (!bad.length && X.some(x => x.k === 'short') && slip) { e.k = 'slip'; e.who = slip.id; } else if (!bad.length && X.some(x => x.k === 'gone')) e.k = 'fell';
      for (const a of P.concat(H.map(b => b.p))) a.tipOld = a.tips || 0; for (const a of P) a.told = Math.max(a.told || 0, S.day + 14); s.ck = { day: S.day, by, k: e.k }; // everybody is careful for a while
      S.events.push(e); if (sue) this.evidence(sue, 2, by); return e;
    },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
