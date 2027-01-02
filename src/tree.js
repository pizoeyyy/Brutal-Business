// The menu of a shop, and the path it takes. Things you add bring people and money, but they slow the line, can be left over and have to be learned.
// Selling enough of the right one opens the next step: the shop becomes another business, in the same place, with the same people. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), low = t => t[0].toLowerCase() + t.slice(1), peso = n => '₱' + Math.round(n).toLocaleString('en-US'), nice = n => { const k = n > 1e6 ? 10000 : n > 1e5 ? 1000 : n > 1e4 ? 500 : 100; return Math.max(k, Math.round(n / k) * k); };
  const SIZE = { s: { also: .15, only: .03, draw: .015 }, m: { also: .09, only: .06, draw: .035 }, b: { also: .045, only: .08, draw: .05 } }; // of all customers: who takes it, too. Who takes it instead. How many more come because of it
  const ASK = { low: [.85, 1.25, 'Cheaper'], mid: [1, 1, 'Normal'], high: [1.2, .72, 'Dearer'] }; // price, how many want it
  const SLOW = .03, NEW = { v: .35, you: .1, day: .06, slow: .05 }, LEFT = .15, WEEK = 7;
  const MOVE = { part: [0, .4, .55, .65, .55], side: 1.25, sell: .4, days: [0, 5, 9, 14, 18], know: .55, side0: .3, team: .6 }; // part of what it costs from nothing, by step. Another path costs more. sell: what the old equipment still brings
  const HELPED = {}; for (const k in D.HELPS) for (const t of D.HELPS[k][0]) (HELPED[t] = HELPED[t] || []).push([k, D.HELPS[k][1]]);
  const add = {
    // ---- what is on the menu -----------------------------------------------------------------------
    offers(s) { return D.MENU[s.type] || []; }, // everything this business could add
    offer1(s, k) { return this.offers(s).find(x => x.k === k); },
    onMenu(s) { return Object.keys(s.menu || {}).map(k => [this.offer1(s, k), s.menu[k]]).filter(x => x[0]); },
    menuMax(s) { return Math.min(6, 2 + this.tierOf(s) + Math.floor(((s.size || 0) + (s.fl || 0)) / 2)); }, // places on the menu
    tryCost(x) { return Math.max(300, Math.round(x.p * 14 / 100) * 100); }, // the first ingredients, and what goes wrong while you practise
    itemPrice(x, m) { const p = x.p * ASK[m.ask || 'mid'][0]; return Math.round(p / (p > 300 ? 10 : p > 40 ? 5 : 1)) * (p > 300 ? 10 : p > 40 ? 5 : 1); },
    fits(s, x) { return .5 + this.fate(`menu${s.id}${s.type}${x.k}`); }, // how much the people here like it. Nobody knows before it is tried
    wants(s, x, m) { const wx = this.weather(this.S.day), w = !x.wx ? 1 : x.wx === '+' ? wx === 'sun' ? 1.35 : wx === 'rain' ? .6 : 1 : wx === 'rain' ? 1.7 : wx === 'sun' ? .75 : 1.1; return this.fits(s, x) * this.hotUp(s, x.k) * ASK[m.ask || 'mid'][1] * w * (.55 + .45 * m.v); },
    mayAdd(s, k) { // empty: yes. Otherwise what is missing
      const x = this.offer1(s, k); if (!x || (s.menu || {})[k]) return 'It is on the menu'; if (x.need && !s.gear[x.need]) return `First buy: ${low(D.GEAR[s.type].find(g => g[0] === x.need)[1])}`; if (this.onMenu(s).length >= this.menuMax(s)) return 'The menu is full. Take something off, or make the shop bigger'; if (this.S.cash < this.tryCost(x)) return `You need ${peso(this.tryCost(x) - this.S.cash)} more`; return '';
    },
    addItem(id, k) { const s = this.shop(id); if (!s || this.mayAdd(s, k)) return false; const x = this.offer1(s, k), was = (s.off || {})[k]; this.book('build', -this.tryCost(x)); (s.menu = s.menu || {})[k] = { v: was ? was.v : NEW.v, ask: 'mid', from: this.S.day + 1, n: 0, rev: 0, got: 0, d: 0 }; return true; },
    askFrom(id, k, a) { const s = this.shop(id), m = s && (s.menu || {})[k]; if (!m || !ASK[a]) return false; if (m.ask !== a) { m.was = this.weekOf(m); m.ask = a; m.from = this.S.day + 1; m.n = m.rev = m.got = m.d = 0; delete m.told; } return true; }, // a new price starts a new week of counting
    dropItem(id, k) { const s = this.shop(id), m = s && (s.menu || {})[k]; if (!m) return false; (s.off = s.off || {})[k] = { v: m.v, w: this.weekOf(m) }; delete s.menu[k]; return true; },
    weekOf(m) { return m && m.d ? { ask: m.ask, n: m.n / m.d, rev: m.rev / m.d, got: m.got / m.d } : m && m.was || null; }, // what one ordinary day brought
    // ---- called while the shop is open ------------------------------------------------------------------
    menuDraw(s) { if (!s.menu) return 1; return this.onMenu(s).reduce((a, [x, m]) => a * (1 + SIZE[x.z].draw * this.fits(s, x) * this.hotUp(s, x.k) * (.3 + .7 * m.v)), 1); }, // more to choose from, more people
    menuSlow(s) { if (!s.menu) return 1; return this.onMenu(s).reduce((a, [, m]) => a + SLOW + NEW.slow * (1 - m.v), 1); },
    menuMain(s) { if (!s.menu) return 1; return Math.max(.4, this.onMenu(s).reduce((a, [x, m]) => a - SIZE[x.z].only * this.fits(s, x) * ASK[m.ask][1] * (.55 + .45 * m.v), 1)); }, // how many still want the usual
    menuSale(s, r, g) { // what one customer (or one small group) takes beside the usual, or in place of it
      let amt = 0, cost = 0, only = false; const L = this.onMenu(s); if (!L.length) return null;
      for (const [x, m] of L) if (m.from <= this.S.day) {
        const w = this.wants(s, x, m), z = SIZE[x.z], q = this.rnd(), just = !only && q < z.only * w, too = !just && q < (z.only + z.also) * w; if (!just && !too) continue; if (just) only = true;
        const p = this.itemPrice(x, m) * g, c = x.c * g * this.menuBuy(s), R = r.menu = r.menu || {}, e = R[x.k] = R[x.k] || { n: 0, rev: 0, cost: 0, only: 0 }; e.n += g; e.rev += p; e.cost += c; if (just) e.only += g; amt += p; cost += c;
      }
      return amt ? { amt, cost, only } : null;
    },
    menuBuy(s) { return this.unitCost(s) / D.TYPES[s.type].cost; }, // when everything gets dearer, this does too
    menuNight(s, r) { // before the profit is counted: what was made and not sold, and what a week of it was worth
      if (!r.open || !s.menu) return 0; const S = this.S, t = D.TYPES[s.type]; let all = 0; r.menu = r.menu || {}; s.made = s.made || {};
      for (const [x, m] of this.onMenu(s)) if (m.from <= S.day) {
        const e = r.menu[x.k] = r.menu[x.k] || { n: 0, rev: 0, cost: 0, only: 0 }; let left = 0; if (t.stock) { left = Math.ceil((e.n * LEFT + 2) * (s.gear.keep ? .4 : 1)); e.left = left; const c = left * x.c * this.menuBuy(s); e.cost += c; all += c; }
        const lost = e.only * Math.max(0, (r.price || s.price) - this.unitCost(s)); e.got = e.rev - e.cost - lost; m.n += e.n; m.rev += e.rev; m.got += e.got; m.d++; m.v = clamp(m.v + (r.owner ? NEW.you : NEW.day), 0, 1); s.made[x.k] = (s.made[x.k] || 0) + e.n;
        if (m.d === WEEK && !m.told) { m.told = S.day; if (S.shops.length < 3 && !this.managerOf(s.id)) S.events.push({ type: 'menuweek', id: s.id, k: x.k }); else this.say(`${x.n} at the ${this.called(s)}: ${Math.round(m.n / m.d)} a day, ${m.got > 0 ? `${peso(m.got / m.d)} a day for you` : 'and it only costs you money'}.`, m.got > 0 ? 'good' : 'bad'); }
      }
      if (all) this.buy(all); return all;
    },
    menuPage(r, h) { if (!r.menu) return; h.menu = {}; for (const k in r.menu) { const e = r.menu[k]; h.menu[k] = [e.n, Math.round(e.rev), Math.round(e.got || 0), e.left || 0, e.only || 0]; } },
    // ---- makers help your other shops ---------------------------------------------------------------------
    ownGoods(s) { const L = HELPED[s.type]; if (!L || this.S.shops.length < 2) return 1; let b = 0; for (const [k, by] of L) if (by > b && this.perk(k)) b = by; return 1 - b; },
    // ---- the tree -----------------------------------------------------------------------------------------
    rootOf(s) { if (s.root && D.TREE[s.root]) return s.root; if (D.TREE[s.type]) return s.type; return Object.keys(D.TREE).find(r => D.TREE[r].p.some(p => p.includes(s.type))) || ''; }, // which first business this shop's tree belongs to
    spotIn(s) { const r = this.rootOf(s); if (!r) return null; if (r === s.type) return { r, row: -1, col: 0 }; const row = D.TREE[r].p.findIndex(p => p.includes(s.type)); return { r, row, col: D.TREE[r].p[row].indexOf(s.type) + 1 }; },
    tierOf(s) { const a = this.spotIn(s); return a ? a.col : 0; },
    startTier(id) { const a = this.spotIn({ type: id }); return a ? [a.col + 1, 1 + Math.max(...(a.row < 0 ? D.TREE[a.r].p : [D.TREE[a.r].p[a.row]]).map(p => p.length))] : [1, 1]; }, // some businesses are big from the first day: [the tier they start on, how far that path goes]
    nextOn(s) { const a = this.spotIn(s); if (!a) return []; const P = D.TREE[a.r].p; return a.row < 0 ? P.map(p => p[0]) : P[a.row][a.col] ? [P[a.row][a.col]] : []; }, // a shop is on tier 1 at the start, and on tier 5 at the end of a path
    otherWays(s) { const a = this.spotIn(s); return !a || a.row < 0 ? [] : D.TREE[a.r].p.flatMap((p, i) => i === a.row ? [] : p.slice(0, a.col)); }, // paths you can still change to
    leadsTo(s, x) { return x.to && (this.nextOn(s).includes(x.to) || this.otherWays(s).includes(x.to)) ? x.to : ''; }, // which step of this shop's own tree a thing on the menu opens
    goal1(s, to) { const x = this.offers(s).find(x => x.to === to); if (!x) return null; const n = Math.max(6, Math.round(D.TYPES[s.type].demand * (SIZE[x.z].also + SIZE[x.z].only) * 11 / 5) * 5 || 6); return { x, n, got: Math.round((s.made || {})[x.k] || 0) }; }, // about two or three weeks of selling it
    pathNeeds(s, to) { // [what, done, how far]
      const S = this.S, side = this.otherWays(s).includes(to), tier = D.TREE[this.rootOf(s)].p.find(p => p.includes(to)).indexOf(to) + 1, L = [], good = ['Customers like it', s.rep >= 55, s.rep >= 55 ? 'They do' : 'Too many bad reviews', 'rep'];
      if (side) { const age = S.day - Math.max(s.opened, s.grown || 0); return [['Three weeks since the last change', age >= 21, `${clamp(age, 0, 21)} of 21 days`, 'age'], good]; }
      const g = this.goal1(s, to); if (g) L.push([`Sell ${g.n} of this: ${low(g.x.n)}`, g.got >= g.n, `${Math.min(g.got, g.n)} of ${g.n}`, 'sell']);
      const know = this.knowOf(s.type), can = s.staff.filter(i => S.staff[i] && S.staff[i].trained >= .85).length, team = [0, 0, 1, 2, 4][tier], grown = (s.size || 0) + (s.fl || 0), size = [0, 0, 1, 2, 3][tier];
      if (tier === 1) L.push([`Know the ${low(D.TYPES[s.type].name)} well`, know >= .8, know >= .8 ? `You know ${Math.round(know * 100)}%` : `You know ${Math.round(know * 100)}%, it takes 80%`, 'know']);
      else { L.push([team > 1 ? `${team} people who can work alone` : 'One person who can work alone', can >= team, `${Math.min(can, team)} of ${team}`, 'team']); L.push([size > 1 ? `More space or a better building, ${size} times` : 'More space or a better building, once', grown >= size, `${Math.min(grown, size)} of ${size}`, 'size']); }
      return L.concat([good]);
    },
    oldTools(s) { return Math.round(Object.keys(s.gear).reduce((a, k) => a + D.gearCost(s.type, k) * MOVE.sell * this.itemAt(s, k) / 100, 0) / 100) * 100; },
    pathPlan(s, to) {
      const a = this.spotIn(s); if (!a || to === s.type) return null; const side = this.otherWays(s).includes(to), next = this.nextOn(s).includes(to); if (!side && !next) return { to, far: true }; const t = D.TYPES[to], tier = D.TREE[a.r].p.find(p => p.includes(to)).indexOf(to) + 1;
      const back = this.oldTools(s), full = nice(D.scratch(to) * MOVE.part[tier] * Math.min(1, Math.sqrt(5e6 / D.scratch(to))) /* the very dearest are not out of reach */ * (side ? MOVE.side : 1) * Math.pow(this.town(to, t.demand * t.price * this.vol(s) * this.fine(s)) / (t.demand * t.price), .8) /* a bigger place costs more, as far as the town needs one */ * (this.perk('builder') ? .85 : 1) * this.S.eco.ix.build), cost = Math.max(500, full - back), needs = this.pathNeeds(s, to), rent = Math.max(s.rent, Math.round(t.rent * (s.br ? this.constructor.ZONE[this.dist(s.id)][1] : 1) / 10) * 10);
      return { to, side, next, full, back, cost, days: MOVE.days[tier], needs, ok: needs.every(x => x[1]), rent, tier, crew: t.slots, day: this.pathDay(s, to) };
    },
    pathDay(s, to) { // an honest guess at a day there, once it is learned and has its people
      const t = D.TYPES[to], v = this.vol(s), w = this.town(to, t.demand * t.price * v * (.55 + s.rep / 200) * this.fine(s) * .9), crew = Math.max(1, t.slots - 1); return Math.round((w * (1 - t.cost / t.price) - Math.max(t.rent, s.rent) * v - crew * 470 * this.wages()) / 100) * 100;
    },
    pathDays(to) { for (const r in D.TREE) for (const p of D.TREE[r].p) if (p.includes(to)) return MOVE.days[p.indexOf(to) + 1]; return 5; },
    mayMove(s, to) { const x = this.pathPlan(s, to); return !!x && !x.far && x.ok && !s.work && !(s.party && this.S.day < s.party.day) && !this.S.shield; },
    startPath(id, to, from) { // the builders come, and it stays closed until they are done
      const S = this.S, s = this.shop(id); if (!s || !this.mayMove(s, to)) return false; const x = this.pathPlan(s, to); if (S.cash < x.cost || from && !this.mayWork(id, 'path:' + to, from)) return false;
      this.upOrder(s, 'path:' + to, x.cost); this.book('build', -x.cost); s.put = (s.put || 0) + x.cost; s.work = { kind: 'path:' + to, days: x.days, shut: true, from: from || S.day + 1 }; return true;
    },
    become(s, to, quiet) { // another business behind the same door. Its place, name, people, size and records stay
      for (const x of s.way || []) this.book('build', x.cost); delete s.way; /* what is not here yet is sent back */ const S = this.S, was = s.type, root1 = this.rootOf(s) || was, side = this.otherWays(s).includes(to), t = D.TYPES[to], n = this.constructor.shop(s.id, s.opened, {}, to), C = this.crafts(), rent = Math.max(s.rent, Math.round(t.rent * (s.br ? this.constructor.ZONE[this.dist(s.id)][1] : 1) / 10) * 10);
      if (s.owed > 0) { S.cash += s.owed; this.note('got', s.owed); this.say(`${D.TYPES[was].payer || 'Your customers'} paid the last ${peso(s.owed)}.`, 'good'); } if (S.first && S.first.type === was) C[was] = Math.max(C[was] || 0, S.first.v);
      for (const k of ['menu', 'off', 'made', 'know', 'polling', 'asking', 'how', 'left', 'use', 'req', 'tried', 'eve', 'way', 'party', 'mk', 'version', 'vers', 'toldNew', 'work', 'ads', 'fest']) delete s[k];
      const keep = {}; for (const k in s) if (!['type', 'price', 'auto', 'batch', 'gear', 'hist', 'creditDays', 'owed', 'payDay', 'cond', 'level', 'missing', 'rent', 'reviews'].includes(k)) keep[k] = s[k];
      for (const k in s) delete s[k]; Object.assign(s, n, keep, { rent, root: root1, mk: this.taste(), eye: S.day, grown: S.day, toldNew: S.day, version: S.day, recDay: S.day, cond: 100 }); s.batch = Math.round(t.demand * this.vol(s) * .9); s.price = Math.min(this.topPrice(s), Math.round(t.price * this.fine(s))); s.payDay = S.day + (t.creditDays || 0);
      if (s.goal === to) { delete s.goal; s.goalAt = to; } C[to] = Math.max(C[to] || 0, this.craftOf(to), side ? MOVE.side0 : MOVE.know); s.knew = this.knowOf(to); s.rep = clamp(50 + (s.rep - 50) * .7, 40, 85); s.up = (s.up || 0) + (side || quiet ? 0 : 1); (S.been = S.been || {})[to] = S.day;
      for (const i of s.staff) { const p = S.staff[i]; if (p) p.trained = Math.max(Math.min(p.trained, .3), p.trained * MOVE.team); }
      if (s.name && s.name.startsWith(D.TYPES[was].name)) s.name = (t.name + s.name.slice(D.TYPES[was].name.length)).slice(0, 22); const old = D.OLD[to]; if (old && old[0] === was && old[1]) s.menu = { [old[1]]: { v: 1, ask: 'mid', from: S.day, n: 0, rev: 0, got: 0, d: 0 } };
      const r = this.T.shops[s.id]; if (r) { r.stock = 0; r.menu = null; } if (!quiet) { this.firstTier(); this.say(`${D.TYPES[was].name}, once. ${t.name} from today.`, 'good'); S.events.push({ type: 'became', id: s.id, was }); }
    },
    treeSeen(r) { const S = this.S, all = [...new Set(D.TREE[r].p.flat())]; return [all.filter(t => (S.been || {})[t] || S.shops.some(s => s.type === t)).length, all.length]; }, // how much of one tree you have tried
    treeMorning() { // tell it once, when the menu can be used, and once when the first step is open
      const S = this.S; if (this.learning() || S.events.length) return; const s = S.shops.find(s => this.offers(s).length); if (!s) return;
      if (!S.toldMenu && S.day > 5 && this.offers(s).some(x => !this.mayAdd(s, x.k)) && S.cash > 2500) { S.toldMenu = S.day; S.events.push({ type: 'menutip', id: s.id }); return; }
      for (const q of S.shops) if (!q.work) for (const to of this.nextOn(q)) if (!(q.open1 || {})[to] && this.pathNeeds(q, to).every(x => x[1])) { (q.open1 = q.open1 || {})[to] = S.day; const aim = this.treeGoal(q); if (aim && this.treeRoad(q, aim)[0] !== to) continue; /* you chose another way */ if (!S.toldPath || S.shops.length < 4) { S.toldPath = S.day; S.events.push({ type: 'pathopen', id: q.id, to }); return; } this.say(`The ${this.called(q)} is ready to become something bigger. Look at its tree.`, 'good'); }
    },
  };
  const put = Sim => { for (const k in add) if (Sim.prototype[k]) throw new Error('taken: ' + k); Object.assign(Sim.prototype, add); Sim.MENU = { SIZE, ASK, NEW }; Sim.MOVE = MOVE; };
  if (node) module.exports = put; else put(root.Sim);
})(this);
