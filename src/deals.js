// Is a deal a good deal? A plain answer: what you pay, what stays with you, and how long until your money is back.
// EARNS was measured by playing every business for three months, with trained people and no equipment. What you see is a range around it.
// The range gets smaller when you meet, and when you know the trade. It is never far off, but it is never exact either. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const EARNS = { canteen: 315, milktea: 3099, bakery: 1551, laundry: 6153, hardware: 4545, grill: 3028, fish: 288, carinderia: 2323, ice: 6854, wholesale: 4674, eggs: 5923, trucks: 16317, waste: 13240, fastfood: 6504, agency: 16262, solar: 73074, power: 166234, coffee: 4436, salon: 16976, print: 11947, pharmacy: 10300, hub: 5596, gym: 14823, garments: 24827, gifts: 7919, seafood: 27377, boats: 18718, inn: 30742, resort: 71173, builder: 25204, dining: 83639, clinic: 88729, calls: 108786, studio: 116240, app: 124838, hotel: 125295, servers: 192585 }; // a day, before your partner takes a part
  const RANGE = { all: .42, met: .07, know: .14, min: .1 }, GOOD = 60, FAIR = 110, SLOW = 250, WAGE = 540;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), step = n => n < 20 ? 1 : n < 100 ? 5 : n < 200 ? 10 : 50, to = n => Math.round(n / step(n)) * step(n), k3 = n => n > 20000 ? 1000 : 100;
  const add = {
    dealDay(id) { // what it really leaves on an ordinary day now: the measured day, and what prices do to it
      const t = D.TYPES[id], s = this.constructor.shop(id, this.S.day, {}), n = t.demand * .85; s.known = true; /* the first weeks of learning are already in the measured day */ const was = EARNS[id] - n * (this.unitCost(s) - t.cost) - (this.S.slump ? n * (t.price - t.cost) * .15 : 0) - (this.S.land[id] ? -t.rent : 0);
      const up = this.S.flow && this.creep ? Math.min(1, this.creep() / .25) : 0; if (!up || !D.LOTS[id]) return was; const key = `${this.S.day}|${id}|${this.S.land[id] ? 1 : 0}|${this.S.slump ? 1 : 0}`, C = this.dayC = this.dayC || {}; if (C[key] === undefined) { for (const k in C) if (!k.startsWith(`${this.S.day}|`)) delete C[k]; C[key] = this.lotGuess(id, id).day; } // later everything costs more, and a new shop asks more as well. The guess of the page For rent knows both
      return was * (1 - up) + C[key] * up;
    },
    worthIt(id, better) { // better: the terms after you asked for more. Before you signed: the terms on the table
      const S = this.S, d = S.deals[id], x = d.terms || this.termsOf(id, better || d.better), t = D.TYPES[id], pay = this.buildCost(x), day = this.dealDay(id), mine = day * (1 - (x.share || 0));
      const met = Math.min(3, d.state === 'hidden' ? 0 : d.met || 0), w = Math.max(RANGE.min, RANGE.all - RANGE.met * met - RANGE.know * this.craftOf(id)), off = 1 + (this.fate('deal' + id) - .5) * w, real = mine > 0 ? pay / mine : 1e9, lo = to(real * off * (1 - w * .75)), hi = to(real * off * (1 + w)), mid = (lo + hi) / 2;
      const grade = mine <= 0 || mid > SLOW ? 'bad' : mid > FAIR ? 'slow' : mid > GOOD ? 'fair' : 'good', guess = mine / off, r = k3(Math.abs(guess)), crew = Math.max(1, this.needed(this.constructor.shop(id, S.day, { }))), late = x.credit || 0;
      const n = t.demand * .85, out = n * t.cost + t.rent + crew * WAGE * this.wages(), wait = Math.ceil((late ? Math.max(out * 7, (out - n * t.price * (1 - (t.creditShare || 1))) * late) : (crew * WAGE + t.rent) * 7) / 1000) * 1000; // what you should keep back: salaries, rent and supplies until the first customers pay
      return { grade, pay, share: x.share || 0, day: Math.round(guess / r) * r, lo, hi, mid, w, late, keep: Math.max(1000, wait), short: Math.max(0, pay - S.cash), thin: S.cash >= pay && S.cash - pay < wait, met, crew };
    },
    backIn(x) { return x.grade === 'bad' ? 'maybe never' : x.lo === x.hi ? `in about ${x.lo} days` : `in ${x.lo} to ${x.hi} days`; },
    fasterThan(id) { // businesses that you could also pay for, and that give your money back sooner
      const S = this.S, a = this.worthIt(id), most = Math.max(S.cash, a.pay); return Object.keys(D.DEALS).filter(k => k !== id && ['hidden', 'open'].includes(S.deals[k].state) && S.day >= (S.deals[k].no || 0)).map(k => ({ id: k, x: this.worthIt(k) })).filter(q => q.x.pay <= most && q.x.grade !== 'bad' && q.x.mid < a.mid * .8).sort((p, q) => p.x.mid - q.x.mid).slice(0, 2);
    },
    siteOf(id) { // everything that has to be done before it can open: [key, words, done, day it is planned for]
      const d = this.S.deals[id]; if (!d || d.state !== 'signed') return null; const L = [{ k: 'pay', t: 'Pay the builders', done: !!d.paid }].concat(Object.keys(D.STEPS).map(k => ({ k, t: D.STEPS[k].label, done: !!d.steps[k], on: d.steps[k] ? 0 : this.planned('step', id, 0, k) || 0 }))); for (const q of L) { const w = !q.done && !q.on && this.sentFor(`step:${id}:${q.k}`); if (w) { q.on = w.day; q.by = w.p.name; q.who = w.role; } } // somebody from the office does it
      const n = L.filter(x => x.done).length, next = d.hole ? { k: 'hole', t: 'Decide what to do' } : L.find(x => !x.done && !x.on) || null, all = D.DEALS[id].build, wait = Math.max(d.paid ? d.build : d.build || all, L.filter(x => !x.done && !x.on && x.k !== 'pay').length + 1, ...L.map(x => x.on ? x.on - this.S.day + 1 : 0)); // the last thing on the list decides
      return { L, n, of: L.length, next, paid: !!d.paid, hole: d.hole || 0, left: d.build, all, wait, ready: !!d.paid && !d.build && L.every(x => x.done), built: !!d.paid && !d.build };
    },
    siteWord(id) { // the second line on the sign at the lot
      const x = this.siteOf(id); if (!x) { const b = (this.S.sites || {})[id]; return b ? b.days > 0 ? `Opens in ${b.days} day${b.days > 1 ? 's' : ''}` : 'Ready to open' : ''; }
      return x.hole ? 'The builders stopped' : x.ready ? 'Ready to open' : !x.paid ? 'Yours. Not paid yet' : x.built ? 'Built. Papers missing' : `Yours. Opens in ${x.wait} day${x.wait > 1 ? 's' : ''}`;
    },
  };
  const put = Sim => { for (const k in add) if (Sim.prototype[k]) throw new Error('taken: ' + k); Object.assign(Sim.prototype, add); Sim.WORTH = { EARNS, GOOD, FAIR, SLOW, RANGE }; };
  if (node) module.exports = put; else put(root.Sim);
})(this);
