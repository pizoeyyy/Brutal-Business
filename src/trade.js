// Why many businesses are harder than one: every new trade has to be learned, and a shop that nobody looks after gets careless.
// Branches of something you already know skip the first part. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), low = t => t[0].toLowerCase() + t.slice(1);
  const LEARN = { day: .006, you: .035, head: .01, visit: .1 }; // how much of a trade is learned: on any open day, when you work there, with a store head, from the partner who knows it
  const NEW = { cost: .18, slow: .18, bad: 1, near: .5 }; // what it costs to know nothing about it. near: how much a similar trade helps
  const LOOSE = { less: .4, slow: .3, bad: 1.5, theft: .6 };
  const EYES = [[7, .05, .9], [18, .04, .8], [28, .04, .7]]; // [quiet days, how fast it slips after that, how far] with nobody, one or two people in charge
  const SPAN = n => n < 4 ? 1.7 : Math.max(.45, 1 - (n - 4) * .09); // the more shops, the sooner each one notices that you are away
  const add = {
    // ---- knowing the trade ---------------------------------------------------------------------
    crafts() { const S = this.S; if (!S.craft) { S.craft = {}; for (const s of S.shops) { S.craft[s.type] = 1; s.eye = S.day; } } return S.craft; }, // a save from before: you know what you already run
    nearTo(type) { const C = this.crafts(), st = D.TYPES[type].style; return Object.keys(C).filter(k => k !== type && D.TYPES[k].style === st).sort((a, b) => C[b] - C[a])[0] || ''; }, // the most similar trade that you know
    craftOf(type) { const C = this.crafts(); if (C[type] !== undefined) return C[type]; const k = this.nearTo(type); return k ? C[k] * NEW.near : 0; },
    lackOf(s) { return s.known ? 0 : 1 - this.craftOf(s.type); }, // 0: you know all about it, 1: nothing
    trades() { return new Set(this.S.shops.map(s => s.type)).size; }, // different businesses that you run now
    focus() { return 1 / (1 + .14 * Math.max(0, this.trades() - 2)); }, // someone who runs many trades learns the next one more slowly
    mixRate(n) { return Math.min(.18, .02 * Math.max(0, (n || this.trades()) - 2)) * (1 - .35 * Math.min(1, this.power('accountant')) - .12 * this.beyond('accountant')); }, // permits, separate books, a phone call for each of them: a part of all sales
    mixCost() { return Math.round((this.today().sales || 0) * this.mixRate()); },
    study(type, n) { const C = this.crafts(); C[type] = clamp(this.craftOf(type) + n * this.focus(), 0, 1); if (C[type] > .995) C[type] = 1; },
    learnDays(s) { // days until it is learned, with you there and without
      const left = this.lackOf(s) / this.focus(), h = this.managerOf(s.id) ? LEARN.head : 0; return [Math.ceil(left / (LEARN.day + h + LEARN.you)), Math.ceil(left / (LEARN.day + h))];
    },
    // ---- looking after a shop -------------------------------------------------------------------
    unseen(s) { this.crafts(); return Math.max(0, this.S.day - Math.max(s.eye || 0, s.opened || 0)); }, // days since you were there
    minders(s) { const d = this.dist(s.id); return Math.min(2, (this.headOf(s.id) ? 1 : 0) + (this.S.staff[this.S.managers[d]] ? 1 : 0) + (this.S.office.ops ? 1 : 0)); },
    patience(s) { return Math.round(EYES[this.minders(s)][0] * SPAN(this.S.shops.length)); }, // days it stays in order without you
    loose(s) { const n = this.S.shops.length, [, by, top] = EYES[this.minders(s)]; return n < 2 ? 0 : clamp((this.unseen(s) - this.patience(s)) * by, 0, n < 4 ? top * .5 : top); }, // 0: fine, 1: as careless as it gets
    slipsIn(s) { return Math.max(0, this.patience(s) - this.unseen(s)); },
    // ---- what both do ---------------------------------------------------------------------------
    newCost(s) { return 1 + NEW.cost * this.lackOf(s); },
    newSlow(s) { return 1 + NEW.slow * this.lackOf(s) + LOOSE.slow * this.loose(s); },
    newBad(s) { return 1 + NEW.bad * this.lackOf(s) + LOOSE.bad * this.loose(s); },
    fewerCome(s) { return 1 - LOOSE.less * this.loose(s); },
    newLoss(s, h) { const c = this.newCost(s); return (h.sup || 0) * (1 - 1 / c); }, // what you paid too much today
    tradeNight(s, r) {
      this.crafts(); if (!r.open) return; if (r.owner) s.eye = this.S.day; const was = this.craftOf(s.type); if (was >= 1) return;
      this.study(s.type, LEARN.day + (r.owner ? LEARN.you : 0) + (this.managerOf(s.id) ? LEARN.head : 0)); if (this.craftOf(s.type) >= 1) this.say(`You know all about the ${low(D.TYPES[s.type].name)} now. Nothing is wasted any more because you are new.`, 'good');
    },
    tradeMorning() { // tell it once for a new trade, and once when the first shop slips
      const S = this.S; this.crafts(); if (this.learning() || S.events.length > 1) return;
      for (const s of S.shops) if (this.craftOf(s.type) < .7 && !s.toldNew && S.day > s.opened + 1 && !(s.party && s.party.day >= S.day)) {
        s.toldNew = S.day; if ((S.newTold = (S.newTold || 0) + 1) > 2) continue; const k = this.nearTo(s.type), d = this.learnDays(s);
        S.events.push({ type: 'note', t: 'You are new to this business', x: `${k ? `Your ${low(D.TYPES[k].name)} helps, but a ${low(D.TYPES[s.type].name)} is still different.` : `Nothing you know helps with a ${low(D.TYPES[s.type].name)}.`} Supplies cost about ${Math.round((this.newCost(s) - 1) * 100)}% more, and work is slower. You learn it in ${d[0]} days if you are there, or about ${d[1]} if you are not. Visiting your partner helps, too.` }); return;
      }
      if (!S.mixTold && this.mixRate() > 0) { S.mixTold = S.day; S.events.push({ type: 'note', t: `You run ${this.trades()} different businesses`, x: `Each one needs its own permits, suppliers and books. That now takes about ${+(this.mixRate() * 100).toFixed(1)}% of all your sales, every day, and more with each new kind. A branch of something you already run adds nothing. An accountant makes it cheaper.` }); return; }
      if (!S.slipTold) { const s = S.shops.find(s => this.loose(s) > .14); if (s) { S.slipTold = S.day; S.events.push({ type: 'note', t: `The ${this.called(s)} gets careless`, x: `You were not there for ${this.unseen(s)} days, and ${this.minders(s) ? 'even good people need to be seen now and then' : 'nobody is in charge'}. The line is slower, fewer people come, and money is easier to take. One day there puts it right. A store head keeps it in order longer, but not forever. The more shops you have, the sooner each one slips.` }); } }
    },
  };
  const put = Sim => { for (const k in add) if (Sim.prototype[k]) throw new Error('taken: ' + k); Object.assign(Sim.prototype, add); Sim.TRADE = { LEARN, NEW, LOOSE, EYES }; };
  if (node) module.exports = put; else put(root.Sim);
})(this);
