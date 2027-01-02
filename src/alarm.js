// Something bad happened: a break-in, somebody who takes your money, a partner who is gone. The phone glows red until you have looked at it. Comes after lead.js. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, num = n => Math.round(Math.abs(n)).toLocaleString('en-US');
  // what counts, and the words for the line on top of the town. Small news never makes the phone red, or nobody would look any more
  const BAD = {
    thieves: () => 'Somebody broke in', graft: () => 'Somebody takes your money', tip: () => 'Somebody wrote about one of your people', gone: () => 'Your partner is gone, with your money', stakegone: () => 'Somebody is gone, with your money', fraud: () => 'The newspapers write about you', heat: () => 'Thieves are around',
    check: e => ['thief', 'boss'].includes(e.k) ? 'Somebody takes your money' : '', audit: e => (e.ids || []).length ? 'Somebody takes your money' : '', note: e => e.alarm ? e.t : '',
    sign: e => e.x && ['void', 'gone'].includes(e.x.k) ? 'Something in the records does not fit' : '',
  };
  const add = {
    alarmOf(e) { return BAD[e.type] ? BAD[e.type](e) : ''; }, // '' or what happened
    alarms() { return this.S.flow ? (this.S.inbox || []).filter(e => !e.seen && this.alarmOf(e)) : []; }, // what you have not looked at yet
    alarmSeen() { const L = this.alarms(); for (const e of L) e.seen = 1; return L.length; },
    caughtBy(p, s, how) { // somebody was seen with your money in the hand
      const S = this.S; if (!S.flow) return; S.events.push({ type: 'note', alarm: 1, who: p.id, t: `${p.name} takes your money`, x: `${how}${p.took ? ` It is about ₱${num(p.took)} so far.` : ''} Let them go, or let them pay it back?`, go: ['Decide what to do', 'quiz:' + p.id] });
    },
  };
  const put = Sim => {
    const P = Sim.prototype; for (const k in add) { if (P[k]) throw Error('name taken: ' + k); P[k] = add[k]; } Sim.ALARMS = Object.keys(BAD);
    for (const k of ['remove', 'repay']) { const was = P[k]; P[k] = function (id, ...a) { const r = was.call(this, id, ...a); if (this.S.inbox) this.S.inbox = this.S.inbox.filter(e => !(e.alarm && e.who === id)); return r; }; } // you decided, and the question is gone
  };
  if (node) module.exports = put; else put(root.Sim);
})(typeof window !== 'undefined' ? window : this);
