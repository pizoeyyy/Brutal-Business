// Plays the game headless with simple strategies, to check balance and catch crashes.
const Sim = require('../src/sim.js'), D = require('../src/data.js');
function play(style, seed, days, watch, first) {
  const g = new Sim(null, seed), S = g.S; g.begin(first || 'stand'); const log = { opened: {}, busts: 0 };
  let guard = 0;
  while (S.day <= days) {
    if (++guard > 4e6) throw new Error('stuck');
    while (g.S.events.length) {
      const e = g.S.events[0];
      if (e.type === 'terms') {
        const d = S.deals[e.id]; if (!style.sign(g, e.id)) { g.walkAway(e.id); continue; } if (style.trusting) { g.sign(e.id, g.haggle(e.id)); continue; }
        if (d.nat && !d.ready && !g.clues(e.id).bad) { g.vet(e.id, 'ask'); if (g.vetCost(e.id) * 8 < S.cash) g.vet(e.id, 'pro'); g.later(e.id); d.talkOn = S.day + 5; continue; }
        if (g.clues(e.id).bad && (d.swaps || 0) < 4) { d.swaps = (d.swaps || 0) + 1; g.other(e.id); continue; }
        d.swaps = 0; const b = g.haggle(e.id); if (!g.signSafe(e.id, b)) g.sign(e.id, b);
      }
      else if (e.type === 'gone') { S.events.shift(); log.gone = (log.gone || 0) + 1; }
      else if (e.type === 'thieves') { S.events.shift(); log.thieves = (log.thieves || 0) + 1; if (S.cash > g.camCost(g.shop(e.id)) * 5) g.addCams(e.id); }
      else if (e.type === 'leave') { g.giveLeave(e, e.hard ? 2 : 1); log.leave = (log.leave || 0) + 1; }
      else if (e.type === 'rubbish') { S.events.shift(); S.rub = 1; }
      else if (e.type === 'resign') { const p = S.staff[e.id]; if (style.match && p.trained > .8) { if (g.offer(e, Math.round(e.rival * 1.05)) === 'think') g.offer(e, Math.round(e.rival * 1.1)); } else g.letGo(e); }
      else if (e.type === 'payday') { S.events.shift(); const n = g.payroll(); if (S.cash < n) { const a = [5000, 10000, 20000].find(a => S.cash + a >= n); if (a) g.borrow('56', a); log.late = (log.late || 0) + (S.cash < n ? 1 : 0); } g.payStaff(S.cash >= n ? 1 : Math.max(0, Math.min(.5, S.cash / n))); }
      else if (e.type === 'advance') { log.asks = (log.asks || 0) + 1; if (!g.replyAdvance(e, style.lend === undefined ? .5 : style.lend)) g.replyAdvance(e, 0); }
      else if (e.type === 'envy') g.envy(e, true);
      else if (e.type === 'graft') { S.events.shift(); const b = g.boss(e.id); if (b) { log.caught = (log.caught || 0) + 1; if (style.court !== false && b.p.grab > 30000 && g.sue(e.id)) log.sued = (log.sued || 0) + 1; else g.outWith(e.id); } }
      else if (e.type === 'tip') { S.events.shift(); if (!style.blind) g.snoop(e.id); }
      else if (e.type === 'sign') { S.events.shift(); log.signs = (log.signs || 0) + 1; const s = g.shop(e.id); if (s && !style.blind) s.staff.slice().forEach(i => { g.quiz(i, 'show'); if (S.staff[i].caught) { log.admit = (log.admit || 0) + 1; g.remove(i); } }); }
      else if (e.type === 'branch') { S.events.shift(); if (g.openBranch(e.id)) log.branches = (log.branches || 0) + 1; }
      else if (e.type === 'verdict') { S.events.shift(); log.won = (log.won || 0) + (e.win ? 1 : 0); }
      else if (e.type === 'story') { const o = g.options(e); let i = style.choose ? style.choose(g, e, o) : 0; if (!g.answer(e, i)) { i = o.findIndex(x => !x.cost || x.cost <= S.cash); g.answer(e, i); } log.story = (log.story || 0) + 1; }
      else if (e.type === 'storm') { S.events.shift(); if (style.board) g.assign(e.day - 1, { k: 'errand', id: 'storm' }); log.storms = (log.storms || 0) + 1; }
      else if (e.type === 'rescue') { S.events.shift(); log.falls = (log.falls || 0) + 1; if (e.court && style.door !== 'sell') g.protect(); else if (e.inv && style.door !== 'sell') { g.investor(); log.sold1 = 1; } else g.bust(); }
      else if (e.type === 'client') { S.events.shift(); if (style.client !== false && S.cash > e.amt * 40) { g.takeBig(e); log.clients = (log.clients || 0) + 1; } }
      else if (e.type === 'clientmore') { S.events.shift(); if (S.cash > e.to * 60) S.big.amt = e.to; }
      else if (e.type === 'clientdead') { S.events.shift(); log.lostClient = (log.lostClient || 0) + Math.round(e.lost); }
      else if (e.type === 'due') { S.events.shift(); const l = S.loans.find(x => x.kind === e.kind); g.answerDue(e, l && S.cash > l.left * 1.3 ? 'pay' : e.likes ? 'renew' : 'wait'); }
      else if (e.type === 'bid') { S.events.shift(); if (style.sell) g.sellShop(e.id, e.amt); }
      else if (e.type === 'takeover') { S.events.shift(); (log.bids = log.bids || []).push([S.day, e.a, e.b]); if (style.exit) g.finish('sold', e.a); }
      else if (e.type === 'ipo') { S.events.shift(); log.ipo = [S.day, Math.round(g.list(style.list))]; }
      else if (e.type === 'results') { S.events.shift(); g.results(e, style.fake && !e.beat ? 'fake' : .25); (log.q = log.q || []).push(Math.round(S.pub.price)); }
      else if (e.type === 'fraud') { S.events.shift(); log.fraud = S.day; if (e.out) g.finish('fired', S.pub.price * S.pub.units); }
      else if (e.type === 'ended') { log.ended = S.ended; return { ...log, S, day: S.day }; }
      else { if (e.type === 'chapter') (log.ch = log.ch || []).push(S.day); if (e.type === 'bust' || e.type === 'sale') log.busts++; if (e.type === 'win') log.win = S.day; if (e.type === 'sick') log.sick = (log.sick || 0) + 1; g.S.events.shift(); }
    }
    if (S.t === 0 && S.phase === 'night') { g.goOn(); style.plan(g); for (const s of S.shops) if (!log.opened[s.id]) log.opened[s.id] = S.day; }
    g.tick(.1);
    if (watch && watch(g)) return g;
  }
  const last = S.ledger.slice(-28).reduce((a, l) => a + Sim.profit(l), 0) / 28;
  return { cash: Math.round(S.cash), perDay: Math.round(last), health: Math.round(S.health), rep: Math.round(S.shops[0].rep), staff: Object.keys(S.staff).length, office: Object.keys(S.office).join('+'), gear: S.shops.reduce((a, s) => a + Object.keys(s.gear).length, 0), busts: log.busts, late: log.late || 0, asks: log.asks || 0, sick: log.sick || 0, stolen: S.stolen || 0, grafted: Math.round(S.grafted || 0), caught: log.caught || 0, sued: log.sued || 0, won: log.won || 0, land: Object.keys(S.land).length, win: log.win || '-', ch: log.ch || [], cards: log.story || 0, storms: log.storms || 0, opened: JSON.stringify(log.opened).replace(/"/g, '') };
}
const log1 = { grow: 0, branch: 0, path: [] }; const best = (g, n) => g.S.pool.slice().sort((a, b) => b.trained - a.trained)[n || 0];
const fill = (g, reserve) => { for (const s of g.S.shops) { const max = g.slotsOf(s), want = Math.min(max, Math.max(g.S.shops.length > 1 ? 2 : 1, g.needed(s))); while (s.staff.length < want && g.S.pool.length && g.S.cash > reserve) g.hire(best(g).id, s.id); } };
let style0; const STY = {
  'solo, rests Sunday': { sign: () => false, plan(g) { const d = g.S.day + 1; if (g.dow(d) === 6 || g.S.health < 25) g.assign(d, { k: 'rest' }); } },
  'solo, never rests': { sign: () => false, plan() {} },
  'careful grower': style0 = { match: true, board: true, sign: () => true, choose: (g, e) => ({ scheme: 1, landlord: 0, inspect: 0, buyer: 1, friend: 1, whisper: 0 }[e.id] || 0), plan(g) {
    const S = g.S, d = S.day + 1, daily = S.ledger.slice(-14).reduce((a, l) => a + Math.max(0, -(l.wages || 0) - (l.rent || 0)), 0) / 14, keep = 3000 + daily * 4 + g.payroll(); if (S.day > 6) fill(g, 7000);
    for (;;) { const s = S.shops.filter(s => (s.rec || 0) < 3).sort((a, b) => (a.rec || 0) - (b.rec || 0) || g.recCost(a) - g.recCost(b))[0]; if (!s || S.cash < g.recCost(s) * 2.5 + 2000 || !g.buyRecords(s.id)) break; }
    for (const p of Object.values(S.staff)) if (p.caught) g.remove(p.id);
    if (S.cash < 0) { const s = S.shops.find(s => s.id !== 'stand' && s.staff.length > 1 && s.lastWeek < 0); if (s) g.dismiss(s.staff.map(i => S.staff[i]).sort((a, b) => b.wage - a.wage)[0].id); }
    for (const s of S.shops) if (S.shops.length > 1 && !g.managerOf(s.id)) { const c = s.staff.map(i => S.staff[i]).filter(p => p.days > 25 && !p.quit).sort((a, b) => a.short / a.days - b.short / b.days)[0]; if (c) g.makeHead(c.id); }
    for (const s of S.shops) if (g.stale(s) > .02 && S.cash > g.versionCost(s) * 2 + keep) g.release(s.id);
    if (g.odd().length && !S.audit && !style0.blind && S.cash > g.auditCost() * 6 + keep && S.day - (S.lastAudit || 0) > 40) { S.lastAudit = S.day; g.orderAudit(); }
    if (S.big && !S.big.stop && S.big.late > 1) g.stopBig();
    if (style0.list && g.listNeeds().every(x => x[1])) g.prepare(); if (style0.exit && S.day >= style0.exit) g.seekBuyer();
    if (style0.debt) { const o = g.firmOffer('firm'); if (o) g.borrowFirm('firm', o[1]); }
    for (const x of g.tired(25)) if (S.cash > x.c * 2 + 1500 && (x.at > 0 || S.cash > x.c * 3)) g.again(x.s.id, x.k); for (const q of (S.req || []).slice()) if (q.kind === 'again' ? S.cash > q.cost * 2 + 1500 : S.cash > q.cost * 4 + keep) g.approve(q.n);
    if (S.day > 12 && !S.careAll) g.setCare('all', true); if (g.vanSaves() * 120 > D.VAN.cost && S.cash > D.VAN.cost * 3 + keep) g.buyVan();
    if (S.cash < 0) g.dumpLand();
    if (g.reach()) for (const s of S.shops) { const ds = g.dist(s.id); if (!S.managers[ds]) { const c = S.shops.filter(q => g.dist(q.id) === ds).flatMap(q => q.staff).map(i => S.staff[i]).filter(p => p.days > 45 && !p.quit  && S.shops.filter(q => g.dist(q.id) === ds).length > 2).sort((a, b) => a.short / a.days - b.short / b.days)[0]; if (c) g.promote(c.id); } }
    if (S.ch === D.CHAPTERS.length - 1) for (const ds in D.DISTRICTS) if (!S.managers[ds]) { const c = S.shops.filter(q => g.dist(q.id) === ds).flatMap(q => q.staff).map(i => S.staff[i]).find(p => p.days >= 30 && !p.quit); if (c) g.promote(c.id); }
    for (const id in S.deals) { const x = S.deals[id]; if (x.ready && x.state === 'open' && S.day >= x.talkOn) g.talk(id); if (x.hole && S.cash > x.hole * 1.1) g.fillHole(id); }
    for (const s of S.shops) { if (!s.cam && S.cash > g.camCost(s) * 12 + keep) g.addCams(s.id); s.guard = g.guardCost(s) * 60 < S.cash && g.takings(s) > g.guardCost(s) * 40; }
    for (const id in S.deals) { const x = S.deals[id]; if (x.state === 'signed') { if (!x.paid && S.cash > g.ownCost(id) * 1.12 + keep) g.startBuild(id); if (x.paid && !x.build && Object.keys(x.steps).length === 3) { g.openNow(id); fill(g, 0); } } }
    const waiting = Object.values(S.deals).some(x => x.state === 'signed' && !x.paid);
    for (const s of S.shops) for (const k of ['seen', 'fast', 'keep', 'big', 'more', 'nice']) if (!s.gear[k] && !s.work && S.cash > D.gearCost(s.type, k) * (waiting ? 6 : 3) + keep) g.upgrade(s.id, k, g.workLoss(s, k, true) < g.workLoss(s, k, false));
    for (const s of S.shops) { if (!s.know && !s.polling && S.cash > g.surveyCost(s) * 4 + keep) g.survey(s); if (s.know && s.know.survey) s.price = s.know.survey.best; }
    if (style0.tree) for (const s of S.shops) { // the menu, and the next step of the tree
      for (const [x, m] of g.onMenu(s)) if (m.d > 6 && !x.to) { if (m.got <= 0) g.dropItem(s.id, x.k); }
      const L = g.offers(s).filter(x => !g.mayAdd(s, x.k) && !(s.off || {})[x.k]).sort((a, b) => (b.to ? 1 : 0) - (a.to ? 1 : 0)); if (L[0] && g.onMenu(s).filter(x => x[1].d < 7).length < 1 && S.cash > g.tryCost(L[0]) * 3 + 1500) g.addItem(s.id, L[0].k);
      const to = g.nextOn(s).filter(k => g.mayMove(s, k)).sort((a, b) => g.pathPlan(s, b).day - g.pathPlan(s, a).day)[0]; if (to && !waiting && S.cash > g.pathPlan(s, to).cost * 1.1 + keep && g.startPath(s.id, to)) log1.path.push([S.day, to]);
    }
    if (style0.grow !== 'no') for (const s of S.shops) if (!waiting && g.mayGrow(s)) { const x = ['size', 'fl'].map(k => g.growPlan(s, k)).filter(x => !x.max && !x.need).sort((a, b) => a.cost / Math.max(1, a.brings) - b.cost / Math.max(1, b.brings))[0]; if (x && S.cash > x.cost * (style0.only ? 1.3 : 2) + keep) { g.growNow(s.id, x.k, g.workLoss(s, x.k, true) < g.workLoss(s, x.k, false)); log1.grow++; } }
    for (const s of S.shops) if (style0.branch && !waiting && !g.mayBranch(s)) { const x = Object.keys(D.DISTRICTS).map(d => g.branchPlan(s, d)).filter(x => x.spot && x.near < 1).sort((a, b) => a.cost / a.more - b.cost / b.more)[0]; if (x && S.cash > x.cost * 2 + keep && g.branch(s.id, x.d)) log1.branch++; }
    for (const k in D.OFFICE) if (!S.office[k] && S.cands[k] && (S.shops.length > 2 || g.firmSize() > 4) && (D.OFFICE[k].time ? g.wanted(k) && S.ledger.slice(-14).reduce((a, l) => a + Sim.profit(l), 0) / 14 > S.cands[k].wage * 6 : g.worth(k) > S.cands[k].wage * 1.2)) g.hireOffice(k);
    for (const s of S.shops) if (!waiting && !S.land[s.id] && S.cash > g.landPrice(s.id) * 3 + keep) { g.buyLand(s.id); break; }
    for (const h of D.HOME) if (!S.home[h.id] && S.cash > h.cost * 6 + keep) g.buyHome(h.id);
    if (S.plan[d]) return;
    if (S.health < 38) return g.assign(d, { k: 'rest' });
    const green = S.shops.find(s => !g.managerOf(s.id) && s.staff.length && s.staff.every(i => S.staff[i].trained < .7));
    const a = g.actions(d), err = a.find(x => x.k === 'errand' && x.id !== 'storm'), m = a.find(x => x.k === 'meet'), st = a.find(x => x.k === 'step');
    if (err) return g.assign(d, err);
    const care = S.shops.map(s => [s, g.loose(s) * 2 + (g.craftOf(s.type) < .9 && S.shops.length > 1 ? 1 - g.craftOf(s.type) : 0)]).filter(x => x[1] > .12).sort((a, b) => b[1] * g.big(b[0]) - a[1] * g.big(a[0]))[0]; if (care && !(m && S.deals[m.id].until <= d + 1) && !(st && g.rnd() < .5)) return g.assign(d, { k: 'shop', id: care[0].id });
    if (green && !(m && S.deals[m.id].until <= d + 1)) return g.assign(d, { k: 'shop', id: green.id });
    if (m || st) return g.assign(d, m || st);
    const free = D.CHAPTERS[S.ch].goals.find(x => x.k === 'free'), rest = D.CHAPTERS[S.ch].goals.filter(x => x.k !== 'free').every(x => g.progress(x) >= x.n);
    if (free && rest && S.shops.every(s => s.staff.length)) return g.assign(d, { k: 'rest' });
    if (S.day > 20 && S.health > 60 && S.shops.every(s => s.staff.length)) { const k = Object.keys(D.STYLES).filter(k => g.supSpend(k)).map(k => ['sup-' + k, g.sup(k), g.supSpend(k)]).filter(x => x[1].warm[x[1].at] < 88 || S.day - x[1].seen > 26).filter(x => S.day - x[1].seen > 8).sort((a, b) => b[2] - a[2])[0]; if (k) { g.present(k[0]); g.visit(k[0]); return g.assign(d, { k: 'errand', id: 'tie-' + k[0] }); } }
    const none = S.shops.find(s => !s.staff.length); if (none) g.assign(d, { k: 'shop', id: none.id }); else if (S.health < 80) g.assign(d, { k: 'rest' });
  } },
  'impulsive': { lend: 1, sign: () => true, plan(g) {
    const S = g.S, d = S.day + 1; fill(g, 500); if (!S.loans.length && S.day > 5) g.borrow('56', 20000);
    for (const id in S.deals) { const x = S.deals[id]; if (x.state === 'signed') { g.startBuild(id); if (x.paid) { g.openNow(id); fill(g, -1e9); } } }
    const m = g.actions(d).find(x => x.k === 'meet'); if (m) g.assign(d, m);
  } },
};
for (const [n, x] of [['one shop, up the tree', { only: true, tree: true }], ['one shop, bigger and bigger', { only: true }], ['one trade, many branches', { only: true, branch: true }]]) STY[n] = Object.assign({}, style0, { sign: () => false, plan(g) { const was = [style0.only, style0.branch, style0.tree]; Object.assign(style0, x); style0.plan(g); [style0.only, style0.branch, style0.tree] = was; } });
module.exports = { play, STY, log1 };
if (require.main !== module) return;
// usage: node test/bot.js [days] [strategy name filter] [seed]
const days = +process.argv[2] || 200, only = process.argv[3] || '';
let fail = false;
for (const n in STY) if (n.includes(only)) for (const seed of process.argv[4] ? [+process.argv[4]] : [11, 42, 99]) { const r = play(STY[n], seed, days); if (!isFinite(r.cash)) fail = true; console.log(n.padEnd(20), JSON.stringify(r)); }
if (fail) process.exit(1);
