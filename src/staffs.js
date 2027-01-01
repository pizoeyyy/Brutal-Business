// Your office grows: a second and third person for every job, departments, and more rooms to put them in. The first person of each job always has a desk. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, MOST = 4, NEW = 7;
  const PART = [1, .6, .45, .3]; // what the first, second, third and fourth person of one job add
  const ROOMS = [ // more: desks for a second, third or fourth person of a job
    { name: 'One room', more: 0, cost: 0, rent: 0, does: 'One desk for each job.' },
    { name: 'Two rooms', more: 5, cost: 120000, rent: 800, does: 'Your first teams.' },
    { name: 'A whole floor', more: 14, cost: 550000, rent: 2400, does: 'Teams in every corner.' },
    { name: 'An office building', more: 33, cost: 2600000, rent: 6500, does: 'A full department for everything.' },
  ];
  const DEPTS = {
    acc: { name: 'Accounting', jobs: ['accountant', 'bookkeeper', 'auditor'], c: '#3f7be8', does: 'Counts the tills, keeps the books and looks for missing money.' },
    mkt: { name: 'Marketing', jobs: ['marketing', 'care'], c: '#e0567f', does: 'Brings people in, and calls those who got a wrong order.' },
    lia: { name: 'Liaison', jobs: ['liaison'], c: '#f2a01f', does: 'Goes out for you: city hall, land, suppliers.' },
    leg: { name: 'Legal', jobs: ['lawyer'], c: '#8c4bb0', does: 'Goes to court for you.' },
    hr: { name: 'H.R.', jobs: ['hr', 'trainer'], c: '#2fa866', does: 'Finds people, checks their past and teaches them.' },
    ops: { name: 'Operations', jobs: ['ops', 'buyer'], c: '#d9583f', does: 'Buys, repairs, and gets supplies cheaper.' },
  };
  const MORE = { // what a second, third and fourth one is good for. All of it is true in the rules
    accountant: 'Your tax falls a little more, and the books stay right while one is out', bookkeeper: 'Counts one more till every day', auditor: 'Finds corruption sooner, and fewer people dare', marketing: 'Brings more people, about half as many as the first one', care: 'Your good name comes back faster',
    liaison: 'Does other errands at the same time', lawyer: 'Going to court costs less, and you win more often', hr: 'A past is checked in one day. Each week they cheer up the least happy person', trainer: 'New people learn even faster', ops: 'Buys and repairs one thing more every day', buyer: 'Supplies get cheaper again, about half as much as with the first one',
  };
  const add = {
    // ---- who is there. A key is the job, for the first one, or job.number for somebody else in that team
    teamOf(role) { const S = this.S, a = S.office[role]; return a ? [a, ...((S.team || {})[role] || [])] : []; },
    deskKey(p) { const O = this.S.office; return p.mate ? `${p.role}.${p.id}` : Object.keys(O).find(k => O[k] === p) || p.role; },
    jobOf(key) { return String(key).split('.')[0]; },
    deskOf(key) { const [r, id] = String(key).split('.'); return id ? ((this.S.team || {})[r] || []).find(p => p.id === +id) || null : this.S.office[r] || null; },
    crew() { return Object.keys(this.S.office).flatMap(role => this.teamOf(role).map((p, i) => ({ key: i ? `${role}.${p.id}` : role, role, p }))); },
    partOf(key) { // how much of the first one's work this person does today
      const r = this.jobOf(key), p = this.deskOf(key); if (!p || p.out) return 0; const L = this.teamOf(r).filter(q => !q.out).sort((a, b) => b.skill - a.skill); return PART[Math.min(3, L.indexOf(p))] * (.65 + p.skill * .6);
    },
    hands(role) { return this.teamOf(role).filter(p => !p.out).length; }, // at their desks today
    beyond(role) { return Math.min(1, this.teamOf(role).filter(p => !p.out).sort((a, b) => b.skill - a.skill).slice(1).reduce((a, p, i) => a + PART[i + 1] * (.65 + p.skill * .6), 0)); }, // what the others add, where the first one alone is already at the top
    earnedBy(key) { const r = this.jobOf(key); return this.worth(r) * (r === 'trainer' && this.deskOf(key) && !this.deskOf(key).mate ? 1 : this.partOf(key)); },
    // ---- departments
    dept(k) { const x = DEPTS[k], L = x.jobs.flatMap(r => this.teamOf(r)), n = L.length; return { k, ...x, L, n, full: x.name + (n > 3 ? ' department' : n > 1 ? ' team' : ''), pay: L.reduce((a, p) => a + p.wage, 0), brings: x.jobs.reduce((a, r) => a + (D.OFFICE[r].time ? 0 : this.teamOf(r).reduce((b, p) => b + (p.days ? (p.gain || 0) / p.days : 0), 0)), 0) }; },
    deptOf(role) { return Object.keys(DEPTS).find(k => DEPTS[k].jobs.includes(role)); },
    // ---- the rooms
    rooms() { const at = this.S.floor || 0, used = Object.values(this.S.team || {}).reduce((a, L) => a + L.length, 0), jobs = Object.keys(D.OFFICE).length; return { at, ...ROOMS[at], used, free: ROOMS[at].more - used, desks: jobs + ROOMS[at].more, here: this.crew().length, next: ROOMS[at + 1] || null, back: at && ROOMS[at - 1].more >= used ? ROOMS[at - 1] : null }; },
    biggerRoom() { const S = this.S, x = this.rooms().next; if (!x || S.cash < x.cost) return false; this.book('build', -x.cost); S.floor = (S.floor || 0) + 1; this.joinMorning(); return true; },
    smallerRoom() { const S = this.S; if (!this.rooms().back) return false; S.floor--; return true; }, // no money back, and less rent from tonight
    officeNight() { const n = ROOMS[this.S.floor || 0].rent; if (n) this.book('rent', -n); for (const { key, p } of this.crew()) { this.earn(p); p.days++; p.gain = (p.gain || 0) + this.earnedBy(key); } },
    // ---- who wants to join a team: two to choose from, and new ones every week. Own dice, so the town stays as it is
    joinNo(role) { return !this.S.office[role] ? 'Nobody does this job yet' : this.teamOf(role).length >= MOST ? 'This team is full' : this.rooms().free < 1 ? 'No free desk' : ''; },
    joinCands(role) { return this.joinNo(role) ? [] : (this.S.teamC || {})[role] || []; },
    joinMorning() {
      const S = this.S, M = S.teamC = S.teamC || {}, P = this.constructor.PAST, next = S.nextId; let x = 1; this.rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
      try { Object.keys(D.OFFICE).forEach((k, i) => { if (this.joinNo(k)) { delete M[k]; return; } if (M[k] && M[k].length > 1 && S.day - M[k][0].seen < NEW) return; x = (S.day + 1) * 6007 + (i + 1) * 92821 + 29; for (let n = 0; n < 5; n++) this.rnd(); M[k] = []; for (const lvl of ['old', 'new']) { const q = P[lvl], p = this.applicant(), of = (a, b) => a + this.rnd() * (b - a); p.id = 1e6 + (S.offId = (S.offId || 0) + 1); M[k].push(Object.assign(p, { lvl, role: k, mate: true, seen: S.day, trained: 0, skill: of(...q.skill), learn: q.learn, note: this.pick(q.notes), wage: Math.round(D.OFFICE[k].wage * (1 + this.reach() * .3) * of(...q.pay) / 10) * 10 })); } }); } finally { delete this.rnd; S.nextId = next; }
    },
    joinWorth(role, p) { const n = Math.min(3, this.hands(role)), r = this.constructor.PAST[p.lvl].skill; return r.map(s => Math.round(this.worth(role) * PART[n] * (.65 + s * .6) / 10) * 10); }, // what they may bring a day: from, to
    joinTeam(role, id) {
      const S = this.S, p = this.joinCands(role).find(q => q.id === +id); if (!p) return null; Object.assign(p, { mate: true, role, hired: S.day, since: S.day, days: 0, gain: 0 }); S.team = S.team || {}; (S.team[role] = S.team[role] || []).push(p); delete S.teamC[role]; this.joinMorning(); return p;
    },
    leaveDesk(key) { // the next one in the team takes the first place
      const S = this.S, p = this.deskOf(key), r = this.jobOf(key); if (!p) return null; this.settle(p); const L = (S.team || {})[r] || [];
      if (p.mate) S.team[r] = L.filter(q => q !== p); else { const q = L.slice().sort((a, b) => b.skill - a.skill)[0]; delete S.office[r]; if (q) { S.team[r] = L.filter(a => a !== q); delete q.mate; S.office[r] = q; } } if (S.team && S.team[r] && !S.team[r].length) delete S.team[r]; return p;
    },
    shutOffice() { const S = this.S; for (const r in S.office) while (S.office[r]) this.leaveDesk(r); S.floor = 0; S.teamC = {}; },
    cheerUp() { // a second person in H.R. has time to listen
      const S = this.S; if (S.day % 7 !== 3 || this.hands('hr') < 2) return null; const p = Object.values(S.staff).filter(q => !q.quit).sort((a, b) => (a.loyal || 0) - (b.loyal || 0))[0]; if (!p) return null; this.warm(p, .25 * (this.hands('hr') - 1)); this.offNote('hr', `Had a long talk with ${p.name}. It helped a little.`); return p;
    },
    // ---- the week of every business, as marketing sees it: how many bought, and how many left without buying
    weekOf2(s) { // { s, days: [{ day, got, lost, open }], got, was, lost, up: against the week before, k: part that leaves, say, tone }
      const S = this.S, H = {}; for (const h of s.hist.slice(-16)) H[h.day] = h; const end = Math.max(0, ...s.hist.slice(-1).map(h => h.day)), days = Array.from({ length: 14 }, (_, i) => { const d = S.day - (S.evening || end === S.day ? 13 : 14) + i, h = H[d]; return { day: d, open: !!h && h.open, got: h ? Math.max(0, h.want - h.lost) : 0, lost: h ? h.lost : 0, none: !h }; }), B = days.slice(0, 7), A = days.slice(7), sum = (L, k) => L.reduce((a, x) => a + x[k], 0), got = sum(A, 'got'), was = sum(B, 'got'), lost = sum(A, 'lost'), k = lost / (got + lost || 1), whole = !B.some(x => x.none), on = A.filter(x => x.open).length, Y = ['long', 'soldout', 'price'].map(q => [q, A.reduce((a, x) => a + (H[x.day] && H[x.day].why && H[x.day].why[q] || 0), 0)]).sort((a, b) => b[1] - a[1])[0], why = Y[1] ? Y[0] : 'long';
      return { s, days, got, was, lost, k, up: whole && was ? got / was - 1 : null, ...(!on ? { say: 'It was closed all week', tone: '' } : k > .12 ? { ...{ long: { say: 'The line is too long. Fix that first, then advertise', go: this.lineFix(s) === 'hands' ? ['Find help', 'people:pool'] : ['Faster equipment', `shops:${s.id}:gear`] }, soldout: { say: 'Sold out too often. Make more, then advertise', go: ['Make more', `amount:${s.id}`] }, price: { say: 'Many say it costs too much', go: ['Look at the price', `shops:${s.id}:price`] } }[why], tone: 'bad' } : k > .05 ? { say: 'Nearly full', tone: '' } : { say: 'It has room for more people', tone: 'good' }) };
    },
    weeks2() { return this.S.shops.map(s => this.weekOf2(s)); },
  };
  const put = Sim => { Object.assign(Sim, { ROOMS, DEPTS, MORE, TEAM: MOST }); for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
