// The day never stops. One day runs into the next, and whatever somebody wants from you waits on your phone.
// The money follows the clock. The people you see only walk, always at the same calm pace. S.flow switches all of this on. Also runs in Node.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA;
  const CYCLE = 66, PACE = [66 / 45, 0, 66 / 18]; // a day takes 45 seconds, or 18
  const NOW = ['intro', 'ended', 'bust', 'sale', 'rescue']; // only these stop the town: the game itself ends or starts again
  // how many days somebody waits for your answer, and what happens if you never give one
  const WAIT = { resign: [2, 'letgo', 'let them go'], advance: [3, 'a0', 'said nothing about the advance'], envy: [4, 'no', 'said nothing about the raise'], offask: [3, 'no', 'let them go'], bank: [10, 'b0', 'did not take the loan'], client: [5, 'big0', 'did not answer'], clientmore: [5, 'ok', 'left it as it was'], due: [4, 'duewait', 'did not answer the bank'], bid: [5, 'ok', 'did not sell'], takeover: [7, 'ok', 'did not sell'], ipo: [5, 'ipow', 'will try again in four weeks'], results: [3, 'q0', 'kept the money in the company'], fraud: [1, 'fraud1', ''], stakeask: [4, 'stk0', 'did not send more money'], rubbish: [5, 'rub0', 'left it to the city truck'], payday: [1, '', ''], story: [4, '', 'did not answer'], leave: [3, 'l1', 'said nothing, so they took unpaid days'], call: [0, 'ok', ''], storm: [0, 'ok', ''], order: [3, 'ord0', 'did not take the order'], keepask: [4, 'keep0', 'left the prices as they are'] };
  const add = {
    // ---- the phone -------------------------------------------------------------------------
    mendMail() { // once: the number of a message used to overwrite the n of the message itself, so 3 days off became 233
      const S = this.S, days = w => /hospital/.test(w || '') ? 4 : /married|sick/.test(w || '') ? 3 : 2; if (S.mend64) return; S.mend64 = 1;
      for (const e of S.inbox || []) { if (e.mn === undefined) e.mn = e.n; if (e.type === 'leave') e.n = days(e.why); else if (e.type === 'found1') { const f = (S.found || []).slice(-1)[0]; e.n = f ? f.n : 0; } else if (e.type === 'reg') e.n = (S.reg || {})[e.id] || 0; else if (e.type === 'audit') e.n = Math.max(1, (e.ids || []).length); }
      if (S.shops.length === 1) { // older days: was there money for supplies that morning?
        const s = S.shops[0], c = D.TYPES[s.type].stock ? this.unitCost(s) : 0; let m = S.cash; if (c) for (const l of S.ledger.slice().reverse()) { let d = 0; for (const k in l) if (k !== 'day' && typeof l[k] === 'number') d += l[k]; m -= d; const x = s.hist.find(q => q.day === l.day); if (x && x.open && (x.why || {}).soldout && m < x.want * c) x.poor = Math.round(x.want); }
      }
      for (const p of Object.values(S.staff)) if (p.free && p.free.until - p.free.from > 7) { p.free.until = p.free.from + 3; if (p.free.until <= S.day) { delete p.free; this.say(`${p.name} is back from days off.`, 'good'); } }
    },
    sweep() { // what just happened goes to your phone, and the town goes on
      const S = this.S; if (!S.flow) return 0; this.mendMail(); if (!S.events.length) return 0; const L = S.events; S.events = L.filter(e => NOW.includes(e.type)); S.inbox = S.inbox || []; let n = 0;
      for (const e of L) {
        if (NOW.includes(e.type)) continue;
        if (e.type === 'ribbon') { const s = this.shop(e.id); if (s) this.say(`${s.name || D.TYPES[s.type].name} opens its doors today.`, 'good'); continue; }
        if (e.type === 'terms') { const d = S.deals[e.id]; if (d && d.state === 'open') { d.ready = true; d.until = Math.max(d.until, S.day + 9); this.say(`You talked with ${this.who(e.id)}. The offer is on your phone.`, 'good'); } continue; }
        S.inbox = S.inbox.filter(x => !(x.type === e.type && x.type !== 'note' && x.type !== 'story' && x.id === e.id && x.k === e.k)); // the newer one counts
        const w = WAIT[e.type]; e.mn = S.nextId++; e.got = S.day; if (w) e.till = e.type === 'call' ? S.deals[e.id].until : e.type === 'storm' ? e.day - 1 : e.type === 'leave' ? Math.max(S.day + 1, e.from - 1) : S.day + w[0];
        S.inbox.push(e); n++;
      }
      while (S.inbox.length > 40) { const i = S.inbox.findIndex(e => !e.till); if (i < 0) break; S.inbox.splice(i, 1); } return n;
    },
    lapsed() { return (this.S.inbox || []).filter(e => e.till && this.S.day > e.till); }, // you never answered these
    lapse(e) { // [what the card does then, in words]
      const w = WAIT[e.type]; if (e.type === 'story') { const O = this.options(e); let i = O.length - 1; while (i > 0 && O[i].cost && this.S.cash < O[i].cost) i--; return ['o' + i, w[2]]; } return [w[1], w[2]];
    },
    payLapse(e) { // payday and no word from you: pay if the money is there, otherwise ask for three more days, otherwise nobody is paid
      const S = this.S; S.inbox = S.inbox.filter(x => x !== e); if (!this.payees().some(p => p.due)) return; if (S.cash >= this.payroll()) { const n = this.payStaff(1, null, e.late); return this.say(`Payday. You paid your people ₱${Math.round(n).toLocaleString('en-US')}.`, 'good'); }
      S.events = [e]; if (this.putOff(3)) { S.events = []; return this.say('There was not enough money for the salaries. You asked your people to wait three days.', 'bad'); } S.events = []; this.payStaff(0, null, e.late); this.say('Nobody was paid. They will remember it.', 'bad');
    },
    take(n) { const S = this.S, e = (S.inbox || []).find(x => x.mn === n); if (!e) return null; S.inbox = S.inbox.filter(x => x !== e); delete e.till; S.events.unshift(e); return e; }, // open a message
    // ---- what happens by itself ----------------------------------------------------------------
    flowNight() { // after closing, when nobody stops to plan
      const S = this.S, G = S.guide, nx = S.day + 1, L = S.ledger[S.ledger.length - 1];
      S.past = { day: S.day, cash: S.cash, dawn: S.dawn, act: S.act, did: S.did, l: L && L.day === S.day ? JSON.parse(JSON.stringify(L)) : null, jobs: S.jobs };
      if (G && G.fresh && this.few()) S.events.push({ type: 'note', t: 'New: ' + G.fresh[0][0].toLowerCase() + G.fresh[0].slice(1), x: G.fresh[1], go: G.fresh[2], news: 1 });
      const pl = this.planFor(nx), alone = !S.shops.every(x => this.idle(x, nx) || this.staffOn(x, nx).length); if (!S.plan[nx] && pl.k === 'shop' && S.health < (alone ? 22 : 36)) { S.plan[nx] = { k: 'rest' }; this.say('You are worn out, so you stay home tomorrow.'); } // the same rule as in the evening
    },
    pack() { // the whole game in the middle of a day, so that nothing you did today is lost
      const S = this.S, T = this.T; if (!S.flow || S.phase !== 'day') { const x = { ...S }; delete x.mid; return x; } const G = T.guest; return { ...S, mid: { t: S.t, acted: T.acted, shops: T.shops, go: T.walkers.filter(w => w.st === 'go'), guest: G && { ...G, w: undefined }, asks: T.asks, askFrom: T.askFrom } };
    },
    unpack() { // go on where you stopped
      const S = this.S, T = this.T, m = S.mid; delete S.mid; S.t = m.t; T.acted = m.acted; T.shops = m.shops; T.guest = m.guest || undefined; T.asks = m.asks; T.askFrom = m.askFrom; T.walkers = m.go || []; for (const k in T.shops) { const r = T.shops[k]; r.queue = r.queue || []; T.walkers.push(...r.queue, ...(r.serv || []).filter(v => v.cur).map(v => v.cur)); }
    },
    tillDay(day, at = 0) { const S = this.S, now = S.phase === 'day' ? S.t : 60 + Math.min(6, S.t); return Math.max(0, (day - S.day) * CYCLE + at - now); }, // in seconds of the game
    lastNight(f) { // look at the evening that is over, as it was. Nothing changes
      const S = this.S, P = S.past; if (!S.flow || !P || S.evening) return f(); const k = ['day', 'phase', 'evening', 'cash', 'dawn', 'act', 'did', 'seed', 'ledger', 'jobs', 't'], was = k.map(x => S[x]), same = S.day === P.day && S.phase === 'night';
      const i = S.ledger.findIndex(l => l.day > P.day); Object.assign(S, { day: P.day, phase: 'night', evening: true, cash: P.cash, dawn: P.dawn, act: P.act, did: P.did, t: 2.4, ledger: i < 0 ? S.ledger.slice() : S.ledger.slice(0, i), jobs: P.jobs }); const H = same ? [] : S.shops.map(s => { const h = s.hist; s.hist = h.filter(x => x.day <= P.day); return [s, h]; });
      try { return f(); } finally { k.forEach((x, j) => { S[x] = was[j]; }); for (const [s, h] of H) s.hist = h; }
    },
    // ---- a place to let -----------------------------------------------------------------------
    letCost(id) { const t = this.termsOf(id), build = this.buildCost(t), dep = Math.round(this.lotRent(id) * 14 / 100) * 100; return { build, dep, all: build + dep, rent: this.lotRent(id), days: Math.ceil(D.DEALS[id].build * (this.perk('builder') ? .5 : 1)) }; }, // two weeks of rent in advance, because you did not take the time to talk
    letNo(id) { // why you cannot rent it today. '' when you can
      const S = this.S, d = S.deals[id], n = Object.values(S.deals).filter(x => x.state === 'signed' && x.paid).length; if (this.learning()) return 'First learn to run the shop you have.'; if (!this.unlocked('offers') && S.shops.length < 2) return 'First take the first step in the tree of your shop. Nobody rents to a beginner.'; if (!d || !['hidden', 'open'].includes(d.state)) return 'This one is taken.'; if (S.shield) return 'Not while the court protects you.'; if (n > 1) return 'You are building two already. Finish one first.'; return S.cash < this.letCost(id).all ? `You are ₱${Math.round(this.letCost(id).all - S.cash).toLocaleString('en-US')} short.` : '';
    },
    letIt(id) { // rent it today at the asking price, and the builders come tomorrow
      const S = this.S, d = S.deals[id]; if (this.letNo(id)) return false; const c = this.letCost(id), ev = S.events; if (d.state === 'hidden') { this.stranger(id); delete d.sought; d.met = 0; } for (const k in S.plan) if (S.plan[k].k === 'meet' && S.plan[k].id === id) delete S.plan[k]; S.inbox = (S.inbox || []).filter(e => !(['call', 'met'].includes(e.type) && e.id === id));
      S.events = []; this.sign(id, false, true); S.events = ev; d.safe = d.safe === undefined ? true : d.safe; this.book('build', -c.dep); return this.startBuild(id);
    },
  };
  // ---- people who only walk ------------------------------------------------------------------------
  class Crowd {
    constructor() { this.L = []; this.at = {}; this.done = {}; }
    step(sim, dt) {
      const S = sim.S, T = sim.T, day = S.phase === 'day' && S.t < 54, L = this.L; if (L.sim !== sim) { this.L = []; this.L.sim = sim; this.at = {}; this.done = {}; return; }
      for (const s of S.shops) {
        const r = T.shops[s.id], open = day && r && r.open, id = s.id; if (!open) continue; const busy = Math.max(.12, Math.min(.55, (r.arr || []).length / 47 * .45)), here = L.filter(w => w.shop === id).length;
        const G = T.guest, reg = G && G.in && !G.met && G.shop === id && !G.seen; if ((this.at[id] = (this.at[id] === undefined ? Math.random() * 2 : this.at[id]) - dt) <= 0 && here < 16 && L.length < 90 || reg) {
          this.at[id] = (1 / busy) * (.6 + Math.random() * .8); const F = sim.field(id), c = F.starts[Math.floor(Math.random() * F.starts.length)]; if (!c) continue; const ox = (Math.random() - .5) * .5, oy = (Math.random() - .5) * .5, w = { x: c[0] + .5 + ox, y: c[1] + .5 + oy, ox, oy, st: 'go', shop: id, sp: 1.05 + Math.random() * .35, age: 0, look: Math.floor(Math.random() * 12), mood: '', show: 1 }; if (reg) { w.reg = G.id; G.w = w; G.seen = 1; w.sp = 1.5; } L.push(w);
        }
      }
      const Q = {}; for (const w of L) if (w.st === 'q') (Q[w.shop] = Q[w.shop] || []).push(w);
      for (let i = L.length - 1; i >= 0; i--) {
        const w = L[i], s = sim.shop(w.shop); if (!s) { L.splice(i, 1); continue; } w.age += dt; const r = T.shops[w.shop], shut = S.phase !== 'day' || !r || !r.open;
        if (w.st === 'go') { if (shut && w.age > 1 && !w.home) { w.home = 1; w.st = 'out'; w.life = 4; w.tx = undefined; continue; } if (sim.follow(w, sim.field(w.shop), dt) <= 1) { w.st = 'q'; w.wait = 0; w.qn = (this.done.n = (this.done.n || 0) + 1); } }
        else if (w.st === 'out') { w.life -= dt; sim.follow(w, sim.field(w.shop), dt, true); if (w.life <= 0) L.splice(i, 1); }
      }
      for (const k in Q) { // one after the other
        const q = Q[k].sort((a, b) => a.qn - b.qn), r = T.shops[k] || {}, n = Math.max(1, (r.serv || []).length); q.forEach((w, i) => { const p = sim.slot(k, i); sim.move(w, p[0], p[1], dt); w.wait += i < n ? dt : 0; });
        for (const w of q.slice(0, n + 2)) { const shut = S.phase !== 'day' || !r.open, keep = w.reg && !(T.guest && T.guest.met) && !shut; if (keep || w.wait < 2.2 + w.look * .12 && !(shut && w.wait > .5)) continue; w.st = 'out'; w.life = 6 + w.look * .3; w.tx = undefined; const out = r.stock <= 0; w.cup = !out && !shut; w.why = out && !shut ? 'soldout' : ''; w.mood = w.why ? 'bad' : 'good'; }
      }
    }
  }
  const put = Sim => {
    for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } Sim.PACE = PACE; Sim.CYCLE = CYCLE; Sim.Crowd = Crowd; Sim.WAIT = WAIT;
    const P = Sim.prototype, end = P.endDay, here = P.guestHere;
    P.endDay = function () { end.call(this); if (this.S.flow) { this.S.evening = false; this.flowNight(); this.T.ask = null; } };
    P.guestHere = function () { const G = this.T.guest; return this.S.flow ? G && G.in && !G.met && G.w && G.w.age > 1 && this.S.phase === 'day' ? G : null : here.call(this); };
    const free = P.freeSpots; P.freeSpots = function (d) { const L = free.call(this, d), k = this.spotAt; return k && L.includes(k) ? [k, ...L.filter(x => x !== k)] : L; }; // build on the lot you tapped
  };
  if (node) module.exports = put; else put(root.Sim);
})(this);
