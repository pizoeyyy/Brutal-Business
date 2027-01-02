// The people who work for you: interviews, one free day a week, and asking for leave. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined', D = node ? require('./data.js') : root.DATA;
  const peso = n => '₱' + Math.round(Math.abs(n)).toLocaleString('en-US');
  const TALKS = 2; // questions one applicant answers before they have to go
  // what you can ask. good, mid and bad are answers; nobody tells you which one you just heard
  const ASK = {
    busy: { q: 'Tell me about a busy day.', of: 'skill', a: { good: ['“I talk to the third person in line while I serve the first. Then nobody leaves.”', '“Busy is good. The day is over before you look up.”'], mid: ['“I just keep going until the line is gone.”', '“It is all right, if someone tells me what comes first.”'], bad: ['“I had to sit down in the back for a while.”', '“They shout, and then I forget what they ordered.”'] } },
    till: { q: 'The till is ₱200 short. What now?', of: 'honest', a: { good: ['“I tell you the same evening, and we count it again together.”', '“I would ask you to check with me. It is your money.”', '“I count again, and I write it down for you.”'], mid: ['“That happens. People drop coins.”', '“Maybe I gave too much change. I would have to think.”', '“Is that a lot? My last boss never counted.”'], bad: ['“Do you count it every day?”', '“₱200 is nothing. Nobody would even see that.”'] } },
    learn: { q: 'How do you learn something new?', of: 'learn', a: { good: ['“Show me once, then stand behind me the second time.”', '“I write it down at night. Then it stays.”'], mid: ['“Slowly, but then I remember it.”', '“Somebody has to tell me when it is wrong.”'], bad: ['“I like to do things my own way.”', '“I think I know most of it already.”'] } },
    plans: { q: 'Where are you two years from now?', of: 'ambition', a: { good: ['“Here, I hope. My mother lives around the corner.”', '“Still working. I do not like changing jobs.”'], mid: ['“I do not know. Is that a bad answer?”', '“Two years? I plan until Friday.”'], bad: ['“I want my own shop. Or a better job. Whatever comes first.”', '“In Manila, if my cousin finds me something.”'] } },
  };
  // what you can ask somebody who already works for you, once a week
  const CHAT = { work: 'How is the work going?', stay: 'Are you happy here?', grow: 'What do you want to do next?', till: 'Is anything wrong with the money?', mates: 'How are the others doing?' };
  // why somebody needs a few days. hard: saying no to this is something they will not forget
  const LEAVE = [
    { why: 'My sister gets married in the province.', n: 3 }, { why: 'It is fiesta in my home town.', n: 2 }, { why: 'I have an exam. I study at night.', n: 2 }, { why: 'We have to move house.', n: 2 },
    { why: 'My father is in the hospital.', n: 4, hard: true }, { why: 'My child is sick, and there is nobody else.', n: 3, hard: true },
  ];
  const more = {
    // ---- interviews ---------------------------------------------------------------------
    interview(id, k) { // ask one thing. Returns the answer
      const p = String(id).startsWith('c:') ? this.whoIs(id) : this.S.pool.find(x => x.id === id), x = ASK[k]; if (!p || !x) return ''; const T = p.talk = p.talk || {}; if (T[k]) return T[k]; if (Object.keys(T).length >= TALKS) return '';
      let v = { skill: (p.skill - .25) / .7, learn: (p.learn - .6) / .8, ambition: 1 - p.ambition, honest: p.honest ? this.rnd() < .85 ? 1 : .5 : this.rnd() < .5 ? .1 : this.rnd() < .5 ? .5 : 1 }[x.of]; // thieves can be good at this
      if (x.of !== 'honest') v += (this.rnd() - .5) * .3; const L = x.a[v > .62 ? 'good' : v > .34 ? 'mid' : 'bad'], used = this.S.pool.map(q => (q.talk || {})[k]), fresh = L.filter(a => !used.includes(a)); return T[k] = this.pick(fresh.length ? fresh : L);
    },
    talksLeft(p) { return Math.max(0, TALKS - Object.keys(p.talk || {}).length); },
    // ---- a talk with somebody who works for you ---------------------------------------------
    chatAsks(p) { return Object.keys(CHAT).filter(k => k !== 'mates' || (this.where(p.id) || { staff: [] }).staff.length > 1).filter(k => k !== 'grow' || !p.role); },
    chatWait(p) { return p.chat ? Math.max(0, p.chat.day + 7 - this.S.day) : 0; }, // days until they have time again
    chatLeft(p) { return p.chat && this.chatWait(p) ? Math.max(0, TALKS - Object.keys(p.chat.T).length) : TALKS; },
    chat(key, k) { // ask one thing. The answer is their side of it, and people do not always tell all of it
      const S = this.S, p = this.whoIs(key); if (!p || !CHAT[k] || !this.chatAsks(p).includes(k)) return ''; if (!this.chatWait(p)) p.chat = { day: S.day, T: {} }; const T = p.chat.T; if (T[k]) return T[k]; if (!this.chatLeft(p)) return '';
      if (!Object.keys(T).length) this.warm(p, .15); const s = this.where(p.id), shy = this.bond(p) < 2, U = this.usualPay(p), mates = s ? s.staff.map(i => S.staff[i]).filter(q => q && q !== p) : [];
      if (k === 'work') { const h = s && s.hist.slice(-5), lost = h && h.length ? h.reduce((a, x) => a + (x.lost || 0), 0) / h.length : 0, tired = s && this.tired().find(y => y.s === s);
        return T[k] = p.role ? this.recs() < D.OFFICE[p.role].needs + 1 && this.recs() < 3 ? '“It would go faster with better records.”' : '“It is quiet work. Quiet is good.”' : lost > 12 && this.needed(s) > s.staff.length ? `“About ${Math.round(lost)} people a day leave the line. I have two hands. We need one more.”` : lost > 12 ? `“About ${Math.round(lost)} people a day leave without buying. We cannot go faster than this.”` : tired ? '“Things here are old. Half my day is fixing them.”' : p.trained < .7 ? '“I still ask a lot. Someone experienced next to me would help.”' : '“It runs. I know what to do before you say it.”'; }
      if (k === 'stay') return T[k] = p.quit ? '“I already told you. I am leaving.”' : shy && this.rnd() < .5 ? '“It is fine.” They do not look at you.' : p.wage < U[0] ? `“Others pay ${peso(U[0])} for this. I think about that sometimes.”` : p.lateN ? '“When the pay is late, my mother asks questions I cannot answer.”' : p.ambition > .65 ? '“For now, yes. I will not do this forever.”' : this.bond(p) > 2 ? '“Yes. I tell my friends to look for a boss like you.”' : '“It is a good job. Ask me again at Christmas.”';
      if (k === 'grow') return T[k] = p.head || p.manager ? '“I have enough people to worry about. Thank you.”' : p.ambition > .6 ? '“I want to run a shop. Yours, or my own.”' : p.ambition > .35 ? '“If you show me more, I will learn it.”' : '“This. I like this. Please do not make me a boss.”';
      if (k === 'till') { if (!p.honest) return T[k] = this.pick(['“No. Why? Did somebody say something?”', '“Not that I saw.”', '“People drop coins. You know how it is.”']); this.warm(p, p.short ? -.1 : -.3); return T[k] = p.short ? '“I gave wrong change a few times. I should have told you.”' : this.pick(['“Not on my shift. You can count it with me.”', '“Not that I saw.”', '“Do you think I took something?”']); }
      const bad = mates.find(q => !q.honest && q.took > 0), slow = mates.find(q => q.trained < .6); if (bad && p.honest && this.bond(p) > 2 && this.rnd() < .5) return T[k] = `“I do not like to say this. Count the money after ${bad.name} works.”`; // only somebody who likes working for you says this
      return T[k] = slow ? `“${slow.name} is new. Give it time.”` : shy ? '“You should ask them.”' : `“${this.pick(mates).name} is all right.”`;
    },
    // ---- six days a week -------------------------------------------------------------------
    offOn(p, day) { return p.wd !== undefined && this.dow(day) === p.wd || !!p.free && day >= p.free.from && day < p.free.until; },
    staffOn(s, day) { return s.staff.map(i => this.S.staff[i]).filter(p => p && !(p.away > day) && !this.offOn(p, day)); }, // who can work that day
    dayOff(p, s) { // their free day: when the shop needs them least, and not when a colleague is free
      const mates = s.staff.map(i => this.S.staff[i]).filter(q => q && q !== p && q.wd !== undefined), t = D.TYPES[s.type], cost = d => mates.filter(q => q.wd === d).length * 10 + (d > 4 ? (t.wk || 1.12) * (t.weekdays ? 0 : 1) : 1) + ((p.id * 7 + d * 3) % 5) * .02;
      p.wd = [0, 1, 2, 3, 4, 5, 6].sort((a, b) => cost(a) - cost(b))[0];
    },
    roster() { for (const s of this.S.shops) for (const i of s.staff) { const p = this.S.staff[i]; if (p && p.wd === undefined) this.dayOff(p, s); if (p && p.free && this.S.day >= p.free.until) delete p.free; } },
    swapDay(id, d) { const p = this.S.staff[id]; if (!p || p.wd === d || this.S.day < (p.swapped || -99) + 14) return false; p.wd = d; p.swapped = this.S.day; return true; },
    gaps(day) { return this.S.shops.filter(s => s.staff.length && !this.staffOn(s, day).length && !this.idle(s, day) && !(this.works(s, day) && s.work.shut)); }, // shops with staff, and nobody there
    // ---- leave --------------------------------------------------------------------------------
    leaveAsk() { // at night, now and then
      const S = this.S, P = Object.values(S.staff).filter(p => p.days > 16 && !p.quit && !p.free && !p.manager && !(p.away > S.day)); if (!P.length || S.day < (S.nextLeave || 0) || S.events.length > 1) return;
      const p = this.pick(P), s = this.where(p.id), boss = s && this.managerOf(s.id) || S.office.hr, x = this.pick(LEAVE), from = S.day + (x.hard ? 1 : 3 + Math.floor(this.rnd() * 4)); if (!s) return; S.nextLeave = S.day + 16 + Math.floor(this.rnd() * 14);
      if (boss && boss !== p && !this.dkOn()) { p.free = { from, until: from + x.n }; this.say(`${boss.name} gave ${p.name} ${x.n} days off.`); return; }
      S.events.push({ type: 'leave', id: p.id, why: x.why, n: x.n, from, hard: !!x.hard });
    },
    giveLeave(e, how) { // 2: with pay, 1: without, 0: no
      const S = this.S, p = S.staff[e.id]; S.events = S.events.filter(x => x !== e); if (!p) return ''; const go = () => { p.free = { from: e.from, until: e.from + e.n }; };
      if (how === 2) { go(); this.book('wages', -p.wage * e.n); this.warm(p, e.hard ? 1 : .6); return `${p.name} will not forget this.`; }
      if (how === 1) { go(); this.warm(p, .2); return `${p.name} is off for ${e.n} days.`; }
      this.warm(p, e.hard ? -1.3 : -.6); if (e.hard && this.rnd() < .5) { go(); return `${p.name} went anyway.`; } return `${p.name} nodded, and said nothing for the rest of the day.`;
    },
    leaveCost(e) { return this.S.staff[e.id] ? this.S.staff[e.id].wage * e.n : 0; },
  };
  const add = Sim => { Sim.ASK = ASK; Sim.CHAT = CHAT; for (const k in more) Sim.prototype[k] = more[k]; };
  if (node) module.exports = add; else add(root.Sim);
})(this);
