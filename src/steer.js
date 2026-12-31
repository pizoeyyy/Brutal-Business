// Where a shop is going: the step of its tree that you choose as the goal, the road to it, and the one thing to do next. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA;
  const low = t => t[0].toLowerCase() + t.slice(1), peso = n => '₱' + Math.round(n).toLocaleString('en-US'), avg = (L, f) => L.reduce((a, x) => a + f(x), 0) / Math.max(1, L.length);
  const add = {
    treeRoad(s, to) { // the steps from here to there, without the one you stand on. Empty: it is behind you, or not in this tree
      const a = this.spotIn(s); if (!a || to === s.type) return []; const P = D.TREE[a.r].p; let row = a.row >= 0 && P[a.row].includes(to) ? a.row : P.findIndex(p => p.includes(to)); if (row < 0) return []; const i = P[row].indexOf(to) + 1;
      if (a.row < 0 || row === a.row) return P[row].slice(a.col, i); const j = Math.min(a.col, i); return P[row].slice(j - 1, i); // another path: first change to a step as high as yours, or lower
    },
    treeGoal(s) { const to = s.goal; return to && D.TYPES[to] && this.treeRoad(s, to).length ? to : ''; },
    setTreeGoal(id, to) { const s = this.shop(id); if (!s) return false; if (!to) { delete s.goal; return true; } if (!this.treeRoad(s, to).length) return false; s.goal = to; return true; },
    treeSteps(s, to) { // everything between you and the step `to`, and what to do now. [{ k, t, s, done, f: 0 to 1, act, go, item }]
      const S = this.S, x = this.pathPlan(s, to); if (!x || x.far) return null; const L = [], w = s.work && s.work.kind === 'path:' + to;
      for (const [t, done, how, k] of x.needs) {
        const m = /^([\d,]+) of ([\d,]+)/.exec(how), e = { k, t, s: how, done, f: done ? 1 : m ? +m[1].replace(/,/g, '') / +m[2].replace(/,/g, '') : 0 }; L.push(e);
        if (k === 'sell') { const g = this.goal1(s, to), on = (s.menu || {})[g.x.k], name = low(g.x.n), r = on && this.weekOf(on), tool = g.x.need && !s.gear[g.x.need] ? D.GEAR[s.type].find(q => q[0] === g.x.need) : null; e.item = g.x.k; e.t = `Sell ${g.n} × ${name}`; if (done) continue;
          if (on) { e.s = `${g.got} of ${g.n}.${r && r.n > .2 ? ` About ${Math.ceil((g.n - g.got) / r.n)} more days` : ' It just started'}`; e.go = 'menu'; } else if (tool) { e.act = 1; e.go = 'gear'; e.tool = tool[0]; e.now = `Buy: ${low(tool[1])}`; e.s = `You need it to sell: ${name}`; } else { e.act = 1; e.go = 'menu'; e.now = `Start to sell: ${name}`; e.s = `Then sell ${g.n} of it${g.got ? `. You have ${g.got}` : ''}`; } }
        if (k === 'know') { const v = this.knowOf(s.type); e.f = Math.min(1, v / .8); e.t = 'Learn this business'; e.s = done ? how : `You know ${Math.round(v * 100)}% and need 80%. Be there yourself, that is faster`; e.go = 'run'; }
        if (k === 'team' && !done) { e.act = 1; e.go = 'people'; e.now = s.staff.length ? 'Train your people' : 'Hire someone, and train them'; e.s = `${how} can work alone. ${s.staff.length ? 'Work beside them, or hire someone who knows it' : 'It takes some weeks'}`; }
        if (k === 'size' && !done) { e.act = 1; e.go = 'grow'; e.now = 'Make the place bigger'; e.s = `${how} done: more space or a better building`; }
        if (k === 'rep') { e.f = done ? 1 : Math.max(0, s.rep / 55); if (!done) { e.act = 1; e.go = 'study'; e.now = 'Make your customers happier'; } }
      }
      const paid = Math.min(1, Math.max(0, S.cash) / x.cost), day = this.dayCash(); if (!w) L.push({ k: 'pay', t: `Have ${peso(x.cost)}`, s: paid >= 1 ? 'You have enough' : `${peso(Math.max(0, S.cash))} so far.${day > 50 ? ` About ${Math.ceil((x.cost - S.cash) / day)} more days` : ''}`, done: paid >= 1, f: paid });
      const open = L.filter(e => !e.done), now = open.find(e => e.act) || open[0] || null, sell = L.find(e => e.k === 'sell'), f = sell ? .7 * sell.f + .3 * avg(L.filter(e => e !== sell), e => e.f) : avg(L, e => e.f); /* selling is the long part */ return { to, plan: x, L, now, f, ready: !open.length && !s.work && !w, busy: s.work || null, built: w };
    },
    treeNext() { // of all shops with a goal, the one where something can be done now: { s, goal, x }. Every piece of advice in the game asks here
      const L = this.S.shops.map(s => ({ s, goal: this.treeGoal(s) })).filter(q => q.goal && !q.s.work).map(q => ({ ...q, x: this.treeSteps(q.s, this.treeRoad(q.s, q.goal)[0]) })).filter(q => q.x && (q.x.ready || q.x.now)); const n = q => q.x.ready ? 3 : q.x.now.act ? 2 : q.x.f; return L.sort((a, b) => n(b) - n(a))[0] || null;
    },
    dayCash() { const L = this.S.ledger.slice(-7); return avg(L, l => this.constructor.profit(l) - (l.tax || 0)); }, // what you keep on an ordinary day
    treeCost(s, to) { const L = this.treeRoad(s, to); return L.reduce((a, t, i) => { const q = i ? { ...s, type: L[i - 1], root: this.rootOf(s), gear: {}, work: null, rep: 70 } : s, x = this.pathPlan(q, t); return a + (x && x.cost || 0); }, 0); }, // a guess: all steps to there, at today's prices
    treeLater(s, to) { // the steps after the next one, and what each of them asks for: [{ to, tier, cost, needs }]
      const L = this.treeRoad(s, to); return L.map((t, i) => { if (!i) return null; const x = this.pathPlan({ ...s, type: L[i - 1], root: this.rootOf(s), gear: {}, made: {}, menu: {}, work: null, rep: 70 }, t); return x && !x.far && { to: t, cost: x.cost, needs: x.needs.filter(n => n[3] !== 'rep').map(([t, , how, k]) => { const n = (/of ([\d,]+)/.exec(how) || [])[1]; return k === 'sell' ? t.replace(/^Sell ([\d,]+) of this: /, 'Sell $1 × ') : k === 'team' ? `${n} trained ${n === '1' ? 'person' : 'people'}` : k === 'size' ? `Bigger place${n === '1' ? '' : `, ${n} times`}` : t; }) }; }).filter(Boolean);
    },
    treeWays(s) { // every direction, compared by its first step. good and bad are only what really differs
      const a = this.spotIn(s); if (!a) return []; const P = D.TREE[a.r].p, mine = this.treeGoal(s), W = P.map((p, r) => { const end = p[p.length - 1], road = this.treeRoad(s, end), first = road[0]; if (!first) return null; return { r, name: D.TREE[a.r].t[r], end, road, first, t: D.TYPES[first], x: this.pathPlan(s, first), here: r === a.row, on: !!mine && p.includes(mine), good: [], bad: [] }; }).filter(Boolean);
      if (W.length < 2) return W; const only = (f, dir) => { const L = W.map(f), b = dir * Math.max(...L.map(v => v * dir)); return w => f(w) === b && L.filter(v => v === b).length === 1; }, cheap = only(w => w.x.cost, -1), dear = only(w => w.x.cost, 1), rich = only(w => w.x.day, 1), few = only(w => w.t.slots, -1), many = only(w => w.t.slots, 1), some = f => W.some(f) && !W.every(f), late = w => !!w.t.creditDays, wet = w => w.t.wx.rain < .8, dry = w => w.t.wx.rain >= .98, bin = w => !!w.t.stock;
      for (const w of W) { const g = (v, t) => v && w.good.length < 2 && w.good.push(t), b = (v, t) => v && w.bad.length < 2 && w.bad.push(t), t = w.t;
        g(rich(w) && w.x.day > 0, 'Earns the most at the start'); g(cheap(w), 'The cheapest first step'); g(some(dry) && dry(w), 'Rain does not matter'); g(some(bin) && !bin(w), 'No leftovers to throw away'); g(few(w), `Needs only ${t.slots} people`); g(some(late) && !late(w), 'Customers pay at once');
        b(late(w), `Part of the money comes ${t.creditDays} days later`); b(some(wet) && wet(w), 'Rainy days are bad'); b(dear(w), 'The dearest first step'); b(many(w), `Needs ${t.slots} people`); b((t.wk || 1) < .7, 'Quiet at weekends'); b(some(bin) && bin(w), 'What is left in the evening is lost'); b(w.x.side, 'You change direction, and that costs a quarter more'); }
      return W;
    },
    buildLoss(s, k) { return s.work || this.workTime(s, k, false) <= 0 ? 0 : Math.max(0, Math.min(...[false, true].map(o => this.workLoss(s, k, o, this.bestStart(s, k, o))))) * Math.max(.1, Math.min(1, (s.price - this.unitCost(s)) / s.price)); }, // what the shop does not earn while they build: the lost sales, without the supplies you then do not need
    easyWay(s, k) { const l = [false, true].map(o => this.workLoss(s, k, o, this.bestStart(s, k, o))); return l[1] < l[0] - 60; }, // is it cheaper to stay open while they build?
    fullCost(s, k) { return this.workCost(s, k) + this.buildLoss(s, k); },
    traits(s, q) { // what this shop can do on an ordinary day, from its own last week. q: the same shop with something new. null before two open days
      const H = this.upLately(s); if (H.length < 2) return null; const avg = f => H.reduce((a, h) => a + (f(h) || 0), 0) / H.length, crew = Math.max(1, Math.round(avg(h => (h.who || []).length + (h.owner ? 1 : 0)))), bare = { ...s }; delete bare.work;
      const of = x => { let a = 0, b = 0; if (x !== s) for (let d = this.S.day + 1; d < this.S.day + 8; d++) { a += this.demand(bare, d, true); b += this.demand(x, d, true); } return { come: avg(h => h.want) * (a ? b / a : 1), serve: this.served(x, 1e9, crew), each: 1.13 + .13 * this.works1(x, 'more'), price: this.fine(x), keep: (D.TYPES[s.type].stock ? .66 : .08) * this.works1(x, 'keep') }; };
      let top = s; for (const [k] of D.GEAR[s.type]) top = this.upShop(top, k); for (const k of ['size', 'fl']) if (!this.growPlan(s, k).max) top = this.upShop(top, k); return { now: of(s), then: q ? of(q) : null, top: of(top) };
    },
    buys(s) { // everything you can buy for this shop, what pays itself back first on top: { k, n, pic, cost, gain: a day, days until it is paid back, why, first: what has to happen before }
      const S = this.S, G = this.constructor.GROW, big = !this.learning() && (S.toldGrow || S.day > 20 || this.spotIn(s)), L = D.GEAR[s.type].filter(g => !s.gear[g[0]] && !this.onWay(s, g[0]) && !(s.work && s.work.kind === g[0])).map(([k, n, pic]) => ({ k, n, pic, cost: D.gearCost(s.type, k), first: '' }));
      if (big) for (const k of ['size', 'fl']) { const p = this.growPlan(s, k), no = this.growNeeds(s).find(x => !x[1]); if (!p.max && !(s.work && s.work.kind === k)) L.push({ k, n: k === 'size' ? 'More space' : 'A better building', pic: k === 'size' ? 'table' : 'villa', cost: p.cost, first: p.need || (no ? `${no[0]}: ${low(no[2])}` : ''), big: true }); }
      for (const x of L) { const g = this.upGuess(s, x.k); x.gain = g ? g.gain : null; x.why = g ? g.why : ''; x.hire = !!(g && g.hire); x.days = g && g.gain > 0 ? Math.ceil(this.fullCost(s, x.k) / g.gain) : 0; x.good = x.gain >= 15 && x.days <= 100 && !x.first; x.wait = !!s.work && (!!x.big || D.built(s.type, x.k)); /* one job at a time: other builders are booked, or there already */ }
      return L.sort((a, b) => b.good - a.good || (a.days || 1e6) - (b.days || 1e6) || a.cost - b.cost);
    },
  };
  const put = Sim => { for (const k in add) { if (Sim.prototype[k]) throw Error('name taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = put; else put(root.Sim);
})(this);
