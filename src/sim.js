// The simulation. Pure logic: no DOM, so it also runs in Node for tests.
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
  const DAY = 60, NIGHT = 6, LAST_ARRIVAL = 47, HOME_COST = 400;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  class Sim {
    constructor(save, seed) {
      this.S = save || Sim.fresh(seed);
      this.T = { walkers: [], shops: {}, fx: [] };
      this.fields = {};
      this.onSave = null;
      if (!save) this.startDay(); else { this.S.phase = 'day'; this.S.t = 0; this.startDay(true); }
    }
    static fresh(seed) {
      const S = { v: 1, seed: seed || (Date.now() % 2147483647) || 7, day: 1, t: 0, phase: 'day', cash: 6000, health: 85, records: 0,
        plan: {}, wx: { 1: 'sun', 2: 'sun' }, fc: { 1: 'sun', 2: 'sun' }, shops: [], staff: {}, pool: [], poolDay: 0, deals: {}, loans: [], tab: null, ledger: [], feed: [], events: [{ type: 'intro' }],
        nextId: 1, sick: 0, free: 0, won: false, broke: 0, act: null, weekStop: true, famLate: false, usedNames: [] };
      for (const k in D.DEALS) S.deals[k] = { state: 'hidden', met: 0, back: D.DEALS[k].from };
      S.shops.push(Sim.shop('stand', 1, {}));
      return S;
    }
    static shop(type, day, missing) {
      const t = D.TYPES[type];
      return { id: type, type, price: t.price, auto: true, batch: Math.round(t.demand * 1.05), rep: 50, level: 0, staff: [], missing, opened: day, closed: 0, owed: 0, payDay: 0, creditDays: t.creditDays || 0, share: 0, rent: t.rent, weekProfit: 0, reviews: [], hist: [] };
    }
    rnd() { // mulberry32, state kept in the save
      let a = (this.S.seed = (this.S.seed + 0x6D2B79F5) | 0);
      a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
      return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
    }
    pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
    say(text, kind) { this.S.feed.unshift({ day: this.S.day, text, kind: kind || 'info', id: this.S.nextId++ }); this.S.feed.length = Math.min(this.S.feed.length, 60); }
    dow(day) { return (day - 1) % 7; }
    weather(day) {
      const S = this.S;
      while (!S.wx[day]) {
        let d = S.day; while (S.wx[d]) d++;
        const wet = 0.2 + 0.18 * Math.sin((d / 180) * Math.PI * 2);
        const roll = () => { const r = this.rnd(); return r < wet ? 'rain' : r < wet + 0.35 ? 'cloud' : 'sun'; };
        S.wx[d] = roll(); S.fc[d] = this.rnd() < 0.8 ? S.wx[d] : roll();
      }
      return S.wx[day];
    }
    forecast(day) { const w = this.weather(day); return day - this.S.day <= 1 ? w : this.S.fc[day]; }
    shop(id) { return this.S.shops.find(s => s.id === id); }
    staffOf(shop) { return shop.staff.map(id => this.S.staff[id]); }
    book(cat, amt) { // positive = money in
      this.S.cash += amt; this.note(cat, amt);
    }
    note(cat, amt) { const L = this.today(); L[cat] = (L[cat] || 0) + amt; }
    today() { const l = this.S.ledger; if (!l.length || l[l.length - 1].day !== this.S.day) { l.push({ day: this.S.day }); if (l.length > 120) l.shift(); } return l[l.length - 1]; }
    static profit(L) { return ['sales', 'supplies', 'wages', 'rent', 'home', 'interest', 'mistakes', 'fines', 'share', 'other'].reduce((a, k) => a + (L[k] || 0), 0); }

    // ---- planning -------------------------------------------------------
    actions(day) { // everything the owner could do on that day
      const S = this.S, out = [];
      for (const s of S.shops) out.push({ k: 'shop', id: s.id, label: 'Run the ' + D.TYPES[s.type].name.toLowerCase(), short: 'Store', lot: s.id });
      for (const id in S.deals) {
        const d = S.deals[id], def = D.DEALS[id];
        if (d.state === 'open' && day >= d.next && day <= d.until && !this.planned('meet', id, day)) out.push({ k: 'meet', id, label: 'Meet ' + def.who, short: def.who.split(' ').pop(), place: def.place });
        if (d.state === 'signed' || d.state === 'running') for (const st in D.STEPS)
          if (!d.steps[st] && !this.planned('step', id, day, st)) out.push({ k: 'step', id, st, label: D.STEPS[st].label + ' for the ' + D.TYPES[id].name.toLowerCase(), short: { lot: 'Lot', supply: 'Supplier', permit: 'Permit' }[st], place: D.STEPS[st].place, lot: D.STEPS[st].place ? null : id });
      }
      if (S.records >= 2 && S.day > 30 && !S.loans.some(l => l.kind === 'bank') && !S.bankOk && !this.planned('bank', 0, day)) out.push({ k: 'bank', label: 'Apply for a bank loan', short: 'Bank', place: 'bank' });
      out.push({ k: 'rest', label: 'Rest at home', short: 'Rest', place: 'home' });
      return out;
    }
    planned(k, id, except, st) { for (const d in this.S.plan) { const p = this.S.plan[d]; if (+d >= this.S.day && +d !== except && p.k === k && (!id || p.id === id) && (!st || p.st === st)) return +d; } return 0; }
    planFor(day) { const h = this.S.habit; return this.S.plan[day] || (h && (h.k === 'rest' || this.shop(h.id)) ? h : { k: 'shop', id: 'stand' }); }
    assign(day, a) {
      if (day <= this.S.day) return false;
      this.S.plan[day] = { k: a.k, id: a.id, st: a.st }; return true;
    }
    nextFree() { for (let d = this.S.day + 1; d < this.S.day + 7; d++) if (!this.S.plan[d]) return d; return 0; }
    valid(a, day) { return this.actions(day).some(b => b.k === a.k && b.id === a.id && b.st === a.st); }

    // ---- a day ----------------------------------------------------------
    startDay(loaded) {
      const S = this.S, T = this.T;
      S.phase = 'day'; S.t = 0; T.walkers = []; T.fx = []; T.acted = false; this.weather(S.day + 7);
      for (const d in S.wx) if (+d < S.day - 1) { delete S.wx[d]; delete S.fc[d]; }
      for (const d in S.plan) if (+d < S.day) delete S.plan[d];
      if (!loaded) { this.morning(); if (this.onSave) this.onSave(); }
      let a = this.planFor(S.day);
      if (!this.valid(a, S.day)) { this.say('That plan was no longer possible, so you ran the stand.'); a = { k: 'shop', id: 'stand' }; }
      if (S.sick > 0) a = { k: 'rest', sick: true };
      S.act = a;
      for (const s of S.shops) this.openShop(s);
    }
    morning() {
      const S = this.S;
      for (const id in S.deals) {
        const d = S.deals[id], def = D.DEALS[id];
        if (d.state === 'hidden' && S.day >= d.back && S.cash >= def.needs && Object.values(S.deals).filter(x => x.state === 'open').length < 2) {
          d.state = 'open'; d.met = 0; d.next = S.day + 1; d.until = S.day + def.window; if (id === 'milktea' && !d.trend) d.trend = S.day;
          S.events.push({ type: 'call', id });
        } else if (d.state === 'open' && S.day > d.until) {
          d.state = 'hidden'; d.back = S.day + 18; d.met = 0; this.say(def.who + ' found someone else. Maybe later.', 'bad');
        }
        if (d.state === 'signed' && d.build > 0 && d.paid) { d.build--; if (!d.build) this.say(D.TYPES[id].name + ' is built and ready to open.', 'good'); }
      }
      if (S.day - S.poolDay >= 7 || !S.pool.length) this.refreshPool();
      if (S.bankOk && S.bankOk === S.day) S.events.push({ type: 'bank' });
      if (S.day === 5) this.say('You are getting tired. Rest closes the stand unless someone else can run it.');
    }
    refreshPool() {
      const S = this.S; S.poolDay = S.day; S.pool = [];
      for (let i = 0; i < 3; i++) S.pool.push(this.applicant());
    }
    applicant() {
      const S = this.S, taken = Object.values(S.staff).map(p => p.name).concat(S.pool.map(p => p.name));
      const free = D.NAMES.filter(n => !taken.includes(n));
      const skill = 0.25 + this.rnd() * 0.7, exp = this.rnd() < 0.35, honest = this.rnd() > 0.24;
      const wage = Math.round((380 + skill * 110 + (exp ? 70 : 0) + this.rnd() * 110) / 10) * 10;
      const notes = exp ? ['Two years behind a counter.', 'Ran a food stall with an aunt.', 'Left a mall job last month.'] : ['First job.', 'A cousin of a regular customer.', 'Lives two streets away.', 'Just finished school.', 'Used to drive a tricycle.'];
      const skin = this.pick(['#d99a6c', '#c98a5e', '#b97a50', '#e0a878']), hair = this.pick(['#2b1b2e', '#4a2333', '#5a3a22']);
      return { id: S.nextId++, name: this.pick(free), skill, honest, learn: 0.6 + this.rnd() * 0.8, ambition: this.rnd(), trained: exp ? 0.4 : 0, wage, note: this.pick(notes),
        look: [this.pick(['#3f7be8', '#1ba39a', '#ff8f3d', '#8c4bb0', '#5aa83c']), skin, hair, this.pick(['short', 'short', 'bun', 'long'])], beside: 0, alone: 0, sales: 0, days: 0, short: 0, hired: 0, asked: 0 };
    }
    demand(s, day, owner) {
      const t = D.TYPES[s.type], S = this.S;
      if (t.weekdays && this.dow(day) > 4) return 0;
      let n = t.demand * t.wx[this.weather(day)] * (0.5 + s.rep / 100) * Math.pow(t.price / s.price, 1.6) * (1 + s.level * 0.18) * (owner ? 1 : 0.94);
      if (s.missing.lot) n *= 0.68;
      if (t.trend) n *= this.trend(day);
      if (this.dow(day) === 5) n *= 1.12;
      return n;
    }
    trend(day) { const a = day - (this.S.deals.milktea.trend || day); return a < 20 ? 1.75 : a < 95 ? lerp(1.75, 0.8, (a - 20) / 75) : 0.8; }
    unitCost(s) { return D.TYPES[s.type].cost * (s.missing.supply ? 1.32 : 1); }
    openShop(s) {
      const S = this.S, t = D.TYPES[s.type], T = this.T, owner = S.act.k === 'shop' && S.act.id === s.id;
      const crew = this.staffOf(s), serv = [];
      if (owner) serv.push({ who: 'owner' });
      crew.forEach(p => serv.push({ who: p.id }));
      const shut = S.day < s.closed, idle = t.weekdays && this.dow(S.day) > 4;
      const r = T.shops[s.id] = { open: serv.length > 0 && !shut && !idle, owner, serv: serv.map(x => ({ ...x, busy: 0, cur: null })), queue: [], arr: [], ai: 0, stock: 0, made: 0, sold: 0, lost: 0, rev: 0, oops: {}, nOops: 0, short: 0, sat: 0, waitSum: 0, soldout: false, why: shut ? 'Shut by city hall' : idle ? 'No classes today' : 'Closed. Nobody to run it.' };
      if (!r.open) return;
      const want = this.demand(s, S.day, owner);
      const n = Math.max(0, Math.round(want * (0.9 + this.rnd() * 0.2)));
      for (let i = 0; i < n; i++) { const u = this.rnd(); r.arr.push(LAST_ARRIVAL * (this.rnd() < 0.45 ? u : 0.5 + (u - 0.5) * 0.62 + 0.12)); }
      r.arr.sort((a, b) => a - b);
      if (t.stock) {
        let b = s.batch;
        if (s.auto) { const err = [0.2, 0.13, 0.1, 0.05][S.records]; b = Math.round(want * (1.06 + (this.rnd() * 2 - 1) * err)); s.batch = b; }
        const c = this.unitCost(s);
        if (S.cash < b * c) b = Math.max(Math.round(t.demand * 0.35), Math.floor(Math.max(0, S.cash) / c));
        if (s.missing.supply && this.rnd() < 0.2) { b = Math.round(b * 0.55); this.say(t.name + ': the delivery came up short.', 'bad'); }
        r.stock = r.made = b; this.buy(b * c); r.costs = b * c;
      } else { r.stock = r.made = 1e9; r.costs = 0; }
      // seconds per customer so one able person can just keep up with an ordinary day
      r.svc = LAST_ARRIVAL / (t.demand * (t.slots > 2 ? 1.05 : 1.85)) * Math.pow(0.86, s.level);
    }
    buy(amt) { if (this.S.tab && !this.S.tab.cut) { this.S.tab.owe += amt; this.note('supplies', -amt); } else this.book('supplies', -amt); }

    // paths: distance from every walkable cell to a goal cell
    goal(id) {
      const L = D.LOTS[id] || D.PLACES[id];
      const cx = L.x + L.w / 2, cy = L.y + L.d / 2;
      if (L.face === 'y') return [Math.floor(cx), Math.round(L.y + L.d)];
      if (L.face === 'x') return [Math.round(L.x + L.w), Math.floor(cy)];
      let best = null, bd = 1e9;
      for (let x = 0; x < D.N; x++) for (let y = 0; y < D.N; y++) if (D.walkable(x, y)) { const d = Math.hypot(x + .5 - cx, y + .5 - cy) - (x + y) * .02; if (d < bd) { bd = d; best = [x, y]; } }
      return best;
    }
    field(id) {
      if (this.fields[id]) return this.fields[id];
      const N = D.N, f = new Int16Array(N * N).fill(-1), g = this.goal(id), q = [g]; f[g[1] * N + g[0]] = 0;
      for (let i = 0; i < q.length; i++) { const [x, y] = q[i], d = f[y * N + x]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (D.walkable(X, Y) && f[Y * N + X] < 0) { f[Y * N + X] = d + 1; q.push([X, Y]); } } }
      const starts = q.filter(([x, y]) => f[y * N + x] >= 7 && f[y * N + x] <= 13);
      return (this.fields[id] = { f, g, starts });
    }
    follow(w, F, dt, back) { // step along the field; returns distance left
      const N = D.N; let cx = Math.floor(w.x), cy = Math.floor(w.y);
      const here = D.inTown(cx, cy) ? F.f[cy * N + cx] : 99;
      if (w.tx === undefined || (Math.abs(w.x - w.tx) < .06 && Math.abs(w.y - w.ty) < .06)) {
        let best = here, bx = cx, by = cy;
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (const [a, b] of dirs) { const X = cx + a, Y = cy + b; if (!D.walkable(X, Y)) continue; const v = F.f[Y * N + X]; if (back ? v > best || (v === best && bx === cx && by === cy) : v < best) { best = v; bx = X; by = Y; } }
        w.tx = bx + .5 + w.ox; w.ty = by + .5 + w.oy;
      }
      this.move(w, w.tx, w.ty, dt); return here;
    }
    move(w, tx, ty, dt) {
      const dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy), s = w.sp * dt;
      w.moving = d > .03; if (d > .01) w.left = dx - dy < 0;
      if (d <= s) { w.x = tx; w.y = ty; } else { w.x += dx / d * s; w.y += dy / d * s; }
    }
    slot(id, i) { const L = D.LOTS[id], k = -.45 + i * .62; return L.face === 'y' ? [L.x + L.w / 2 + k, L.y + L.d + .45] : [L.x + L.w + .45, L.y + L.d / 2 + k]; }

    tick(dt) {
      const S = this.S, T = this.T;
      if (S.events.length) return;
      S.t += dt;
      if (S.phase === 'night') { if (S.t >= NIGHT) { S.day++; this.startDay(); } return; }
      if (!T.acted && S.t > 26) { T.acted = true; this.midday(); }
      for (const s of S.shops) this.runShop(s, dt);
      for (let i = T.walkers.length - 1; i >= 0; i--) {
        const w = T.walkers[i]; w.age += dt;
        if (w.st === 'go') {
          const r = T.shops[w.shop];
          if (this.follow(w, this.field(w.shop), dt) <= 1) { if (r.queue.length > 7) { this.leave(w, 'long'); } else { w.st = 'q'; w.wait = 0; r.queue.push(w); } }
        } else if (w.st === 'out') { w.life -= dt; this.follow(w, this.field(w.shop), dt, true); if (w.life <= 0) T.walkers.splice(i, 1); }
      }
      if (S.t >= DAY) this.endDay();
    }
    leave(w, why) {
      const r = this.T.shops[w.shop], s = this.shop(w.shop); w.st = 'out'; w.life = 4 + w.age % 1; w.tx = undefined; w.mood = why ? 'bad' : 'good';
      if (why) { r.lost++; s.rep = clamp(s.rep - .12, 3, 100); r.oops[why] = (r.oops[why] || 0) + 1; }
    }
    runShop(s, dt) {
      const S = this.S, T = this.T, r = T.shops[s.id]; if (!r || !r.open) return;
      const F = this.field(s.id);
      while (r.ai < r.arr.length && r.arr[r.ai] <= S.t + 1) {
        r.ai++;
        if (r.stock <= 0) { r.lost++; if (this.rnd() < .5) { r.oops.soldout = (r.oops.soldout || 0) + 1; continue; } }
        const c = this.pick(F.starts);
        const ox = (this.rnd() - .5) * .5, oy = (this.rnd() - .5) * .5;
        T.walkers.push({ x: c[0] + .5 + ox, y: c[1] + .5 + oy, ox, oy, st: 'go', shop: s.id, sp: 2.3 + this.rnd() * .7, age: 0, look: Math.floor(this.rnd() * 12), mood: '' });
      }
      const n = r.serv.length;
      r.queue.forEach((w, i) => { const p = this.slot(s.id, i + n - r.serv.filter(v => !v.cur).length); w.wait += dt; w.sp = 3; this.move(w, p[0], p[1], dt); });
      for (let i = r.queue.length - 1; i >= 0; i--) if (r.queue[i].wait > 9.5) this.leave(r.queue.splice(i, 1)[0], 'long');
      r.serv.forEach((v, i) => {
        if (v.cur) {
          const p = this.slot(s.id, i); this.move(v.cur, p[0], p[1], dt); v.busy -= dt;
          if (v.busy <= 0) { this.sell(s, r, v); v.cur = null; }
        } else if (r.queue.length) { v.cur = r.queue.shift(); v.cur.st = 'srv'; v.busy = r.svc * this.pace(v.who); v.len = v.busy; }
      });
    }
    pace(who) { if (who === 'owner') return this.S.health < 35 ? 1.35 : 1; const p = this.S.staff[who]; return lerp(1.85, 1.02, p.trained) * (1.14 - p.skill * .2); }
    mentor(s, r, p) { return r.owner || this.staffOf(s).some(q => q !== p && q.trained > .85 && q.days > 14); }
    sell(s, r, v) {
      const S = this.S, t = D.TYPES[s.type], w = v.cur;
      if (r.stock <= 0) { r.soldout = true; this.leave(w, 'soldout'); return; }
      const own = v.who === 'owner', p = own ? null : S.staff[v.who];
      let amt = Math.round(s.price * (this.rnd() < (own ? .12 : Math.max(0, p.skill - .45) * .32) ? 2 : 1)), sat = 0.8 + (own ? .12 : (p.skill - .5) * .3);
      sat -= clamp((w.wait - 2.5) * .06, 0, .4); sat -= clamp((s.price / t.price - 1.1) * 1.1, 0, .5); if (s.missing.fitout) sat -= .22;
      r.stock -= Math.min(r.stock, Math.round(amt / s.price)); r.sold++;
      let bad = 0;
      if (p) { bad = .004 + .17 * Math.pow(1 - p.trained, 1.3) * (1.25 - p.skill * .5); if (this.mentor(s, r, p)) bad *= .12; } else if (S.health < 25) bad = .02;
      let kind = '';
      if (this.rnd() < bad) {
        kind = this.pick(['change', 'wrong', 'spill']); sat = .05; r.nOops++; r.oops[kind] = (r.oops[kind] || 0) + 1;
        if (kind === 'change') { const x = Math.min(amt, Math.round(this.pick([20, 50, 100]) * Math.max(1, t.price / 90))); r.short += x; if (p) p.short += x; this.book('mistakes', -x); }
        if (kind === 'wrong') { this.book('mistakes', -amt); r.refund = (r.refund || 0) + amt; }
        if (kind === 'spill' && t.stock) { r.stock = Math.max(0, r.stock - 5); r.spilled = S.t; }
      }
      const later = s.creditDays ? (t.creditShare || 1) : 0;
      if (later && this.rnd() < later) { s.owed += amt; this.note('sales', amt); } else this.book('sales', amt);
      r.rev += amt; if (!t.stock) { const c = this.unitCost(s) * amt / s.price; this.buy(c); r.costs += c; }
      if (p) p.sales += amt;
      r.sat += sat; r.waitSum += w.wait; s.rep = clamp(s.rep + (sat * 100 - s.rep) * .0032, 3, 100);
      if (w.wait > 6) r.oops.wait = (r.oops.wait || 0) + 1; if (s.price > t.price * 1.25) r.oops.price = (r.oops.price || 0) + 1;
      if (this.T.fx.length < 40) this.T.fx.push({ x: w.x, y: w.y, t: 0, txt: kind ? { change: 'Wrong change', wrong: 'Wrong order', spill: 'Spill!' }[kind] : '+' + amt, bad: !!kind });
      this.leave(w); w.cup = !kind; if (kind) w.mood = 'bad';
    }
    midday() { // the owner's errand happens
      const S = this.S, a = S.act;
      if (a.k === 'meet') {
        const d = S.deals[a.id], def = D.DEALS[a.id]; if (d.state !== 'open') return;
        d.met++; d.known = d.met;
        if (d.met >= def.meets) S.events.push({ type: 'terms', id: a.id });
        else { d.next = S.day + 2; d.until = S.day + 9; S.events.push({ type: 'met', id: a.id, fact: def.facts[d.met - 1], left: def.meets - d.met }); }
      }
      if (a.k === 'step') {
        const d = S.deals[a.id]; d.steps[a.st] = true; const s = this.shop(a.id); if (s) delete s.missing[a.st];
        this.say({ lot: 'You walked the block and picked the busy corner.', supply: 'You agreed a fair price with a supplier.', permit: 'City hall stamped your permit.' }[a.st], 'good');
      }
      if (a.k === 'bank') { S.bankOk = S.day + 10; this.say('The bank has your records. They will answer in 10 days.', 'good'); }
    }
    endDay() {
      const S = this.S, T = this.T, A = S.act; let calls = 0, worst = null;
      for (const s of S.shops) {
        const r = T.shops[s.id], t = D.TYPES[s.type], crew = this.staffOf(s); let costs = 0;
        r.serv.forEach(v => { if (v.cur) this.leave(v.cur); }); r.queue = [];
        costs += s.rent; this.book('rent', -s.rent);
        if (r.open) {
          let stolen = 0;
          for (const p of crew) {
            this.book('wages', -p.wage); costs += p.wage; p.days++;
            const m = this.mentor(s, r, p);
            if (m) p.beside++; else p.alone++;
            p.trained = clamp(p.trained + p.learn * (m ? .15 : .045), 0, 1);
            if (!p.honest && !r.owner && this.rnd() < [.6, .4, .16, .05][S.records]) stolen += Math.round(r.rev * (.05 + this.rnd() * .1));
          }
          if (stolen) { this.book('mistakes', -stolen); r.short += stolen; S.stolen = (S.stolen || 0) + stolen; crew.forEach(p => { if (!r.owner) p.short += Math.round(stolen / crew.length); if (!p.honest) p.took = (p.took || 0) + stolen; }); }
          if (!r.owner && r.nOops > calls) { calls = r.nOops; worst = crew[0]; }
          this.reviews(s, r);
          if (s.missing.permit && this.rnd() < .13) { s.closed = S.day + 3; this.book('fines', -3000); this.say('City hall shut the ' + t.name.toLowerCase() + ' for 2 days and fined you ₱3,000.', 'bad'); }
        }
        if (s.creditDays && S.day >= s.payDay && s.owed > 0) { S.cash += s.owed; this.say((s.id === 'canteen' ? 'The school' : 'Your builders') + ' finally paid ₱' + Math.round(s.owed).toLocaleString('en-US') + '.', 'good'); s.owed = 0; s.payDay = S.day + s.creditDays; }
        const profit = r.rev - (r.costs || 0) - costs - r.short - (r.refund || 0); s.weekProfit += profit;
        s.hist.push({ day: S.day, rev: r.rev, sold: r.sold, lost: r.lost, made: t.stock ? r.made : 0, short: r.short, oops: r.nOops, owner: r.owner, open: r.open, profit, rep: Math.round(s.rep), who: crew.map(p => p.name) }); if (s.hist.length > 60) s.hist.shift();
        if (this.dow(S.day) === 6) { if (s.share && s.weekProfit > 0) { const c = Math.round(s.weekProfit * s.share); this.book('share', -c); s.lastShare = c; } s.lastWeek = s.weekProfit; s.weekProfit = 0; }
      }
      this.book('home', -HOME_COST);
      this.payLoans();
      // health
      let h = { shop: -4, meet: -7, step: -6, bank: -6, rest: 26 }[A.k];
      if (A.k === 'rest' && calls >= 3 && worst) { h = 11; this.say(worst.name + ' called you ' + Math.min(6, calls) + ' times. You hardly rested.', 'bad'); }
      h -= Math.max(0, S.shops.filter(s => !s.staff.length).length - 1) * 1.5; if (S.cash < 0) h -= 2;
      S.health = clamp(S.health + h, 0, 100);
      if (S.sick > 0) { S.sick--; if (!S.sick) { S.health = Math.max(S.health, 45); this.say('You are back on your feet.', 'good'); } }
      else if (S.health <= 4) { S.sick = 2; S.events.push({ type: 'sick' }); }
      this.people();
      // the real goal: a week off that pays for itself
      const L = this.today(), p = Sim.profit(L);
      if (A.k === 'rest' && !S.sick) { S.free++; S.freeSum = (S.freeSum || 0) + p; } else { S.free = 0; S.freeSum = 0; }
      if (S.free >= 7 && S.freeSum > 0 && !S.won) { S.won = true; S.events.push({ type: 'win' }); }
      S.broke = S.cash < -8000 ? S.broke + 1 : 0; if (S.broke === 1) this.say('You owe everyone. Get back above −₱8,000 within 5 days or you lose the new shops.', 'bad'); if (S.broke >= 5) this.bust();
      if (this.dow(S.day) === 6 && S.weekStop && !S.events.some(e => e.type === 'bust')) S.events.push({ type: 'week' });
      T.walkers = []; S.phase = 'night'; S.t = 0;
    }
    reviews(s, r) {
      const k = Object.entries(r.oops).filter(e => D.REVIEWS[e[0] === 'long' ? 'wait' : e[0]]).sort((a, b) => b[1] - a[1])[0], avg = r.sold ? r.sat / r.sold : .5;
      const add = (stars, key) => { s.reviews.unshift({ day: this.S.day, stars, text: this.pick(D.REVIEWS[key]) }); s.reviews.length = Math.min(12, s.reviews.length); };
      if (k && k[1] >= 2 && this.rnd() < .75) add(k[0] === 'price' ? 3 : k[1] > 5 ? 1 : 2, k[0] === 'long' ? 'wait' : k[0]);
      if (this.rnd() < .5) avg > .78 ? add(5, r.owner && this.rnd() < .5 ? 'owner' : 'good') : add(avg > .6 ? 4 : 3, 'ok');
    }
    people() {
      const S = this.S;
      for (const p of Object.values(S.staff)) {
        if (p.quit) { p.quit--; if (!p.quit) { this.remove(p.id); this.say(p.name + ' worked a last day and left.'); } continue; }
        if (p.days > 18 && S.day - p.asked > 28 && this.rnd() < .025 + p.skill * p.trained * .035 + p.ambition * .02) {
          p.asked = S.day; const top = this.market(p), rival = Math.min(top, Math.round(p.wage * (1.12 + this.rnd() * .28) / 10) * 10);
          if (rival < p.wage * 1.05) continue; // already paid what the town pays
          S.events.push({ type: 'resign', id: p.id, rival, need: rival * (.93 + this.rnd() * .16), round: 0 }); return;
        }
      }
    }
    market(p) { return Math.round((560 + p.skill * 380 + this.S.shops.length * 15) / 10) * 10; }
    where(id) { return this.S.shops.find(s => s.staff.includes(id)); }
    remove(id) {
      const S = this.S;
      for (const s of S.shops) {
        s.staff = s.staff.filter(x => x !== id);
        const r = this.T.shops[s.id], v = r && r.serv.find(q => q.who === id); if (!v) continue;
        r.serv = r.serv.filter(q => q !== v); // the customer they were serving goes back to the front
        if (v.cur) { v.cur.st = 'q'; r.queue.unshift(v.cur); }
        if (S.phase === 'day') this.book('wages', -S.staff[id].wage);
        if (!r.serv.length) { r.arr = r.arr.slice(0, r.ai); while (r.queue.length) this.leave(r.queue.pop(), 'long'); }
      }
      delete S.staff[id];
    }
    hire(id, shopId) {
      const S = this.S, p = S.pool.find(x => x.id === id), s = this.shop(shopId); if (!p || !s || s.staff.length >= D.TYPES[s.type].slots) return false;
      S.pool = S.pool.filter(x => x !== p); p.hired = S.day; S.staff[p.id] = p; s.staff.push(p.id); this.say(p.name + ' starts tomorrow.', 'good'); return true;
    }
    transfer(id, shopId) { const s = this.shop(shopId); if (!s || s.staff.includes(id) || s.staff.length >= D.TYPES[s.type].slots) return false; for (const q of this.S.shops) q.staff = q.staff.filter(x => x !== id); s.staff.push(id); return true; }
    raise(id, wage) { const p = this.S.staff[id]; p.wage = wage; p.asked = this.S.day; }
    offer(ev, wage) { // counteroffer; returns the answer
      const S = this.S, p = S.staff[ev.id];
      if (wage >= ev.need) {
        this.raise(p.id, wage); S.events.shift();
        const others = Object.values(S.staff).filter(q => q !== p && !q.quit && q.wage < wage - 40);
        if (others.length && this.rnd() < .4) { const q = this.pick(others); q.asked = S.day; S.events.push({ type: 'envy', id: q.id, because: p.name, want: Math.round((q.wage + (wage - q.wage) * .6) / 10) * 10 }); }
        return 'stay';
      }
      if (ev.round) { this.letGo(ev); return 'gone'; } ev.round = 1; return 'think';
    }
    letGo(ev) { const p = this.S.staff[ev.id]; p.quit = 3; this.S.events.shift(); }
    envy(ev, yes) { const p = this.S.staff[ev.id]; this.S.events.shift(); if (yes) this.raise(p.id, ev.want); else if (this.rnd() < .35) { p.quit = 3; this.say(p.name + ' gave notice.', 'bad'); } else p.learn *= .8; }

    // ---- deals ----------------------------------------------------------
    termsOf(id, better) { const x = D.DEALS[id]; return { cost: better && x.betterCost || x.cost, fund: x.fund, share: better && x.betterShare !== undefined ? x.betterShare : x.share, credit: id === 'canteen' ? (better ? 7 : 14) : (D.TYPES[id].creditDays || 0), better: !!better }; }
    haggle(id) { const S = this.S, st = this.shop('stand'); return this.rnd() < .2 + st.rep / 220 + S.health / 330; }
    sign(id, better) { const d = this.S.deals[id]; d.state = 'signed'; d.steps = {}; d.terms = this.termsOf(id, better); d.build = D.DEALS[id].build; d.paid = false; this.S.events.shift(); this.say('You shook hands with ' + D.DEALS[id].who + '. Now the real work starts.', 'good'); }
    walkAway(id) { const d = this.S.deals[id]; d.state = 'hidden'; d.met = 0; d.back = this.S.day + 21; this.S.events.shift(); }
    ownCost(id) { const t = this.S.deals[id].terms; return t.cost - t.fund; }
    startBuild(id) { const d = this.S.deals[id], c = this.ownCost(id); if (d.paid || this.S.cash < c) return false; d.paid = true; this.book('build', -c); return true; }
    openNow(id) {
      const S = this.S, d = S.deals[id]; if (d.state !== 'signed' || !d.paid) return false;
      const miss = {}; for (const st in D.STEPS) if (!d.steps[st]) miss[st] = true; if (d.build > 0) miss.fitout = true;
      const s = Sim.shop(id, S.day, miss); s.share = d.terms.share; s.creditDays = d.terms.credit; s.payDay = S.day + s.creditDays; if (miss.fitout) { s.rep = 38; s.fit = d.build; }
      S.shops.push(s); d.state = 'running'; this.openShop(s); this.T.shops[id].open = false; this.T.shops[id].arr = []; this.T.shops[id].why = 'Opens tomorrow'; return true;
    }
    fixFit(id) { const s = this.shop(id), c = Math.round(D.DEALS[id].cost * .12); if (!s.missing.fitout || this.S.cash < c) return false; this.book('build', -c); delete s.missing.fitout; return true; }
    upgrade(id) { const s = this.shop(id), c = D.TYPES[s.type].up[s.level]; if (!c || this.S.cash < c) return false; this.book('build', -c); s.level++; return true; }
    buyRecords() { const r = D.RECORDS[this.S.records + 1]; if (!r || this.S.cash < r.cost) return false; this.book('other', -r.cost); this.S.records++; return true; }

    // ---- loans ----------------------------------------------------------
    borrow(kind, amt) {
      const S = this.S; if (S.loans.some(l => l.kind === kind)) return false;
      if (kind === '56') S.loans.push({ kind, amt, left: amt * 1.2, pay: amt * 1.2 / 30, every: 1, next: S.day + 1 });
      else if (kind === 'family') { if (S.famLate) return false; S.loans.push({ kind, amt, left: amt, pay: amt, every: 0, next: S.day + 42 }); }
      else if (kind === 'bank') { const r = .015, pay = Math.ceil(amt * r / (1 - Math.pow(1 + r, -12))); S.loans.push({ kind, amt, left: pay * 12, pay, every: 28, next: S.day + 28 }); S.bankOk = 0; }
      S.cash += amt; this.note('loanIn', amt); return true;
    }
    openTab() { if (this.S.tab || this.S.day < 15) return false; this.S.tab = { owe: 0, due: this.S.day + 14, cut: false }; return true; }
    payLoans() {
      const S = this.S;
      for (const l of S.loans.slice()) {
        if (S.day < l.next) continue;
        const pay = Math.min(l.pay, l.left), cost = pay * (1 - l.amt / (l.kind === '56' ? l.amt * 1.2 : l.kind === 'bank' ? l.pay * 12 : l.amt));
        if (l.kind === 'family' && S.cash < pay) { l.next = S.day + 7; if (!S.famLate) { S.famLate = true; this.say('Ate Liza needed that money back. She has gone quiet.', 'bad'); } S.health = Math.max(5, S.health - 6); continue; }
        this.S.cash -= pay; this.note('loanOut', -(pay - cost)); this.note('interest', -cost); l.left -= pay; l.next = S.day + (l.every || 1);
        if (S.cash < 0 && l.kind === '56') S.health = Math.max(0, S.health - 3);
        if (l.left < 1) { S.loans = S.loans.filter(x => x !== l); this.say({ '56': 'The 5-6 lender is paid off.', family: 'You paid Ate Liza back.', bank: 'The bank loan is paid off.' }[l.kind], 'good'); }
      }
      if (S.tab && S.day >= S.tab.due) {
        if (S.cash >= S.tab.owe) { S.cash -= S.tab.owe; S.tab.owe = 0; S.tab.due = S.day + 14; S.tab.cut = false; }
        else { if (!S.tab.cut) this.say('You could not pay the supplier. No more credit until you do.', 'bad'); S.tab.cut = true; S.tab.due = S.day + 1; }
      }
    }
    owedTotal() { return this.S.loans.reduce((a, l) => a + l.left, 0) + (this.S.tab ? this.S.tab.owe : 0); }
    bust() { // bankruptcy is a reset, not an ending
      const S = this.S, L = S.ledger.slice(-30), sum = {}; for (const d of L) for (const k in d) if (k !== 'day') sum[k] = (sum[k] || 0) + d[k];
      const names = { supplies: 'Supplies', wages: 'Wages', rent: 'Rent', home: 'Home', interest: 'Loan interest', mistakes: 'Mistakes and missing cash', fines: 'Fines', build: 'Building new shops', share: 'Partners' };
      const why = Object.entries(sum).filter(e => names[e[0]] && e[1] < 0).sort((a, b) => a[1] - b[1]).slice(0, 4).map(e => [names[e[0]], -e[1]]);
      const thieves = Object.values(S.staff).filter(p => p.took).map(p => [p.name, p.took]);
      S.events = [{ type: 'bust', sales: sum.sales || 0, why, thieves }];
      for (const s of S.shops) if (s.id !== 'stand') { S.deals[s.id] = { state: 'hidden', met: 0, back: S.day + 30, trend: S.deals[s.id].trend }; }
      for (const id in S.deals) if (S.deals[id].state === 'signed') S.deals[id] = { state: 'hidden', met: 0, back: S.day + 30, trend: S.deals[id].trend };
      const st = this.shop('stand'); S.shops = [st]; const keep = {}; st.staff.forEach(i => keep[i] = S.staff[i]); S.staff = keep; st.level = 0;
      S.loans = S.loans.filter(l => l.kind === 'family'); S.tab = null; S.cash = 3000; S.broke = 0; S.plan = {}; S.busts = (S.busts || 0) + 1;
      this.T.shops = { stand: this.T.shops.stand };
    }
  }
  Sim.DAY = DAY; Sim.NIGHT = NIGHT; Sim.HOME_COST = HOME_COST;
  if (typeof module !== 'undefined') module.exports = Sim; else root.Sim = Sim;
})(this);
