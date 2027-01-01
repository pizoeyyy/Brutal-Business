// The office at work: H.R. looks for people and checks their past, the bookkeeper checks tills, and everyone leaves a note about what they did. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA, CHECK = 600, WAIT = 2, HOLD = 7;
  const peso = n => '₱' + Math.round(Math.abs(n)).toLocaleString('en-US'), low = t => t[0].toLowerCase() + t.slice(1), s1 = (n, t) => `${n} ${t}${n === 1 ? '' : 's'}`;
  const CLEAN = ['The last boss would take them back.', 'Two people who worked with them say good things.', 'No court record, and the papers are real.', 'They left the last job on good terms.'], FIRST = ['This is a first job, so there is nobody to ask. No court record.', 'Only a teacher to ask. Never late, she says.'];
  const BAD = ['Let go from the last job. Money was missing, and nobody could prove it.', 'The number of the “last boss” is a cousin’s.', 'Two old jobs are missing from the paper. Both ended after a cash count.', 'A shop in the next town still waits for its money back.'];
  const PAST = { // two more people for every office job. skill: from, to. pay: against the usual. What they tell you is true. What they do not tell you is not here
    old: { skill: [.68, .95], learn: .8, pay: [1.14, 1.32], notes: ['Six years in this job, at a big company.', 'Did this for ten shops at once.', 'Ran a whole office before.'] },
    new: { skill: [.25, .55], learn: 1.1, pay: [.7, .82], notes: ['Fresh from college. First office job.', 'Studied this at night, and never did it for real.', 'Did only small parts of this job until now.'] },
  }, SHOWN = { old: [.68, .95], new: [.25, .55], mix: [.25, .95] };
  const add = {
    // ---- who wants an office job: always more than one, so you can compare ------------------
    candsOf(role) { const S = this.S, a = S.cands[role]; return a && !S.office[role] ? [a, ...((S.cands2 || {})[role] || [])] : []; },
    moreCands() { // own dice, so the rest of the town stays as it is
      const S = this.S, M = S.cands2 = S.cands2 || {}, next = S.nextId; let x = (S.day + 1) * 7919 + 13; this.rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
      try { Object.keys(D.OFFICE).forEach((k, i) => { if (S.office[k] || !S.cands[k]) { delete M[k]; return; } const L = M[k] = M[k] || []; x = (S.day + 1) * 7919 + (i + 1) * 104729 + 13; for (let n = 0; n < 5; n++) this.rnd(); for (const lvl of ['old', 'new']) { if (L.some(p => p.lvl === lvl)) continue; const q = PAST[lvl], p = this.applicant(), of = (a, b) => a + this.rnd() * (b - a); p.id = 1e6 + (S.offId = (S.offId || 0) + 1); Object.assign(p, { lvl, role: k, seen: S.day, trained: 0, skill: of(...q.skill), learn: q.learn, note: this.pick(q.notes), wage: Math.round(D.OFFICE[k].wage * (1 + this.reach() * .3) * of(...q.pay) / 10) * 10 }); L.push(p); } }); } finally { delete this.rnd; S.nextId = next; }
    },
    candWorth(role, p) { const v = this.worth(role), r = SHOWN[p.lvl || 'mix']; return r.map(s => Math.round(v * (.65 + s * .6) / 10) * 10); }, // what they may bring a day: from, to. Only as sure as their past is
    // ---- background checks ---------------------------------------------------------------
    checkCost() { return CHECK; }, hrWait() { return this.hands('hr') > 1 ? WAIT - 1 : WAIT; },
    whoIs(key) { const S = this.S, k = String(key); return k.startsWith('c:') ? (([r, id]) => id ? this.candsOf(r).find(p => p.id === +id) : S.cands[r])(k.slice(2).split('.')) : k.startsWith('o:') ? this.deskOf(k.slice(2)) : S.staff[k] || S.pool.find(p => p.id === +k); }, // c:buyer wants the job, c:buyer.12 is one of the others who want it, o:buyer has it
    checkPast(key) { const S = this.S, p = this.whoIs(key); if (!S.office.hr || !p || p === S.office.hr || p.bg || p.bgAt || S.cash < CHECK) return false; this.book('other', -CHECK); p.bgAt = S.day + this.hrWait(); return true; },
    pastOf(p) { // what comes back. It finds most thieves, not all, and now and then it is unfair to somebody honest
      const found = p.honest ? this.rnd() < .05 : this.rnd() < Math.min(.9, .3 + .4 * this.power('hr')), first = /First job|finished school/.test(p.note || ''); delete p.bgAt;
      return p.bg = { bad: found, first: first && !found, t: this.pick(found ? first ? BAD.slice(3) : BAD : first ? FIRST : CLEAN), day: this.S.day };
    },
    held(p) { return !!p.bg || !!p.bgAt || (this.S.hrq || []).some(q => q.p === p.id); }, // stays on the list a little longer than the others
    // ---- H.R. ------------------------------------------------------------------------------
    hrRule() { return this.S.hr || { mode: 'self', check: true }; }, // ask: they bring you somebody. self: they hire alone
    setHr(x) { this.S.hr = { ...this.hrRule(), ...x }; },
    hrReady() { const S = this.S; return (S.hrq || []).filter(q => q.ready && S.pool.some(p => p.id === q.p) && this.shop(q.shop)); },
    hrNeed(s) { return Math.min(this.slotsOf(s), Math.max(this.headOf(s.id) ? 2 : 1, this.needed(s))) - s.staff.length; },
    hrDrop(q, p) { this.S.hrq = this.S.hrq.filter(x => x !== q); if (p) this.S.pool = this.S.pool.filter(x => x !== p); },
    hrYes(n) { const q = (this.S.hrq || []).find(x => x.n === n), p = q && this.S.pool.find(x => x.id === q.p); if (!p || !this.hire(p.id, q.shop)) return false; this.hrDrop(q); this.offNote('hr', `Hired ${p.name} for the ${this.called(this.shop(q.shop))}.`); return true; },
    hrNo(n) { const q = (this.S.hrq || []).find(x => x.n === n); if (!q) return false; this.hrDrop(q, this.S.pool.find(x => x.id === q.p)); return true; },
    hrMorning() {
      const S = this.S, hr = S.office.hr, R = this.hrRule(), all = S.pool.concat(Object.values(S.staff), Object.values(S.cands), Object.values(S.cands2 || {}).flat(), this.crew().map(x => x.p)); S.hrq = S.hrq || [];
      if (!hr) { S.hrq = []; for (const p of all) delete p.bgAt; return; }
      for (const p of all) if (p.bgAt && S.day >= p.bgAt) { const b = this.pastOf(p); if (S.hrq.some(q => q.p === p.id)) continue; this.offNote('hr', `Checked ${p.name}. ${b.bad ? 'Found something.' : 'Nothing bad.'}`); S.events.push({ type: 'note', t: `${hr.name} checked ${p.name}`, x: b.t + (b.bad ? ' That is no proof, but be careful.' : ' A clean answer is no promise.'), bad: b.bad }); }
      for (const q of S.hrq.slice()) { const p = S.pool.find(x => x.id === q.p), s = this.shop(q.shop); if (!p || !s || s.staff.length >= this.slotsOf(s)) { this.hrDrop(q); continue; } if (p.bgAt) continue;
        if (p.bg && p.bg.bad && !q.ready) { this.hrDrop(q, p); this.offNote('hr', `Turned ${p.name} away. ${p.bg.t}`); S.hrOut = (S.hrOut || 0) + 1; continue; }
        if (R.mode === 'self') { this.hrDrop(q); if (this.hire(p.id, s.id, hr.name)) this.offNote('hr', `Hired ${p.name} for the ${this.called(s)}.`); } else if (!q.ready) q.ready = S.day || 1; else if (S.day - q.ready > HOLD) { this.hrDrop(q, p); this.offNote('hr', `${p.name} did not want to wait any longer.`); } }
      if (S.cash <= 0 || !this.hands('hr')) return;
      for (const s of S.shops) { if (this.managerOf(s.id) || this.hrNeed(s) < 1 || !this.mayHire(s) || S.hrq.some(q => q.shop === s.id)) continue; // area managers find their own people
        const F = () => S.pool.filter(p => !S.hrq.some(q => q.p === p.id) && !(p.bg && p.bg.bad)); if (!F().length) this.refreshPool(); const L = F(); if (!L.length) return;
        const p = L.sort((a, b) => (b.skill + b.trained * .5 - a.skill - a.trained * .5) * hr.skill + (this.rnd() - .5) * (1 - hr.skill))[0], q = { n: S.hrN = (S.hrN || 0) + 1, shop: s.id, p: p.id, day: S.day };
        if (R.check && !p.bg && !p.bgAt && S.cash > CHECK) { this.book('other', -CHECK); p.bgAt = S.day + this.hrWait(); S.hrq.push(q); } else if (R.mode === 'self' && !p.bgAt) { if (this.hire(p.id, s.id, hr.name)) this.offNote('hr', `Hired ${p.name} for the ${this.called(s)}.`); } else { if (!p.bgAt) q.ready = S.day || 1; S.hrq.push(q); } }
    },
    // ---- what the others did ---------------------------------------------------------------
    offNote(role, t) { const S = this.S, L = (S.offLog = S.offLog || {})[role] = (S.offLog[role] || []); L.unshift({ day: S.day, t }); L.length = Math.min(L.length, 8); },
    offLogOf(role) { const p = this.S.office[role]; return p ? ((this.S.offLog || {})[role] || []).filter(x => x.day >= p.hired) : []; },
    officeMorning() {
      const S = this.S, O = S.office, bk = O.bookkeeper; this.hrMorning(); this.moreCands(); this.joinMorning(); this.cheerUp();
      if (bk) for (let i = 0, T = Math.min(S.shops.length, Math.max(1, this.hands('bookkeeper'))); i < T; i++) { const s = S.shops[(S.day * T + i) % S.shops.length], H = s.hist.slice(-14), n = H.filter(h => h.short > 0).length, sum = H.reduce((a, h) => a + h.short, 0); // one till a day for each of them
        const p = s.staff.map(i => S.staff[i]).find(p => p && !p.honest && p.took > 0 && !p.caught); if ((n || p && p.trick && p.trick !== 'till') && p && this.rnd() < .6 * this.power('bookkeeper')) { p.caught = true; const odd = p.trick && p.trick !== 'till'; this.offNote('bookkeeper', odd ? `At the ${this.called(s)}, sales are missing when ${p.name} works.` : `The till at the ${this.called(s)} is short when ${p.name} works.`); S.events.push({ type: 'note', t: `${bk.name} found something`, x: odd ? `At the ${this.called(s)} the cash is right, but ${p.trick === 'void' ? 'far too many sales are cancelled after the customer paid' : 'more is used than sold'}. It happens when ${p.name} works.` : `The till at the ${this.called(s)} was short on ${s1(n, 'day')} in two weeks, ${peso(sum)} in all. It happens when ${p.name} works.`, bad: true }); }
        else if (n > 2 || S.day % 3 === 0) this.offNote('bookkeeper', `Counted the till at the ${this.called(s)}. ${n ? `${peso(sum)} missing in two weeks, and no clear reason.` : 'All correct.'}`); }
      if (O.care) for (const s of S.shops) if (s.rep < 72) s.rep = Math.min(72, s.rep + .5 * this.power('care'));
      if (S.day % 7) return; const wk = (k, f) => { const p = O[k]; if (!p || p.days < 5) return; let g = 0; for (const q of this.teamOf(k)) { g += (q.gain || 0) - (q.mark || 0); q.mark = q.gain || 0; } g = Math.round(g); const t = f(g, p); if (t) this.offNote(k, t); };
      wk('accountant', g => `Kept the books. Worth about ${peso(g)} this week.`); wk('marketing', g => `Brought in about ${peso(g)} this week.`); wk('buyer', g => `Saved about ${peso(g)} on supplies this week.`); wk('trainer', g => `Trained new people. Fewer mistakes, about ${peso(g)} this week.`);
      wk('auditor', () => { const B = this.bosses(), x = B.find(b => b.p.proof > 0); return `Went through the papers of ${B.length === 1 ? 'one person' : B.length + ' people'} who decide about your money. ${x ? `Something is wrong with ${x.p.name}.` : 'Nothing stands out.'}`; });
      wk('care', () => { const L = S.shops.slice().sort((a, b) => a.rep - b.rep); return `Answered every complaint. Most came from the ${this.called(L[0])}.`; });
    },
  };
  const put = Sim => { Sim.PAST = PAST; for (const k in add) { if (Sim.prototype[k]) throw new Error('taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
