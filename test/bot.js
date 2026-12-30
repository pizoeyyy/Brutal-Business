// Plays the game headless with simple strategies, to check balance and catch crashes.
const Sim = require('../src/sim.js'), D = require('../src/data.js');
function play(style, seed, days, watch, first) {
  const g = new Sim(null, seed), S = g.S; g.begin(first || 'stand'); const log = { opened: {}, busts: 0 };
  let guard = 0;
  while (S.day <= days) {
    if (++guard > 4e6) throw new Error('stuck');
    while (g.S.events.length) {
      const e = g.S.events[0];
      if (e.type === 'terms') { style.sign(g, e.id) ? g.sign(e.id, g.haggle(e.id)) : g.walkAway(e.id); }
      else if (e.type === 'resign') { const p = S.staff[e.id]; if (style.match && p.trained > .8) { if (g.offer(e, Math.round(e.rival * 1.05)) === 'think') g.offer(e, Math.round(e.rival * 1.1)); } else g.letGo(e); }
      else if (e.type === 'payday') { S.events.shift(); const n = g.payroll(); if (S.cash < n) { const a = [5000, 10000, 20000].find(a => S.cash + a >= n); if (a) g.borrow('56', a); log.late = (log.late || 0) + (S.cash < n ? 1 : 0); } g.payStaff(S.cash >= n ? 1 : Math.max(0, Math.min(.5, S.cash / n))); }
      else if (e.type === 'advance') { log.asks = (log.asks || 0) + 1; if (!g.replyAdvance(e, style.lend === undefined ? .5 : style.lend)) g.replyAdvance(e, 0); }
      else if (e.type === 'envy') g.envy(e, true);
      else if (e.type === 'story') { const o = g.options(e); let i = style.choose ? style.choose(g, e, o) : 0; if (!g.answer(e, i)) { i = o.findIndex(x => !x.cost || x.cost <= S.cash); g.answer(e, i); } log.story = (log.story || 0) + 1; }
      else if (e.type === 'storm') { S.events.shift(); if (style.board) g.assign(e.day - 1, { k: 'errand', id: 'storm' }); log.storms = (log.storms || 0) + 1; }
      else { if (e.type === 'chapter') (log.ch = log.ch || []).push(S.day); if (e.type === 'bust' || e.type === 'sale') log.busts++; if (e.type === 'win') log.win = S.day; if (e.type === 'sick') log.sick = (log.sick || 0) + 1; g.S.events.shift(); }
    }
    if (S.t === 0 && S.phase === 'night') { g.goOn(); style.plan(g); for (const s of S.shops) if (!log.opened[s.id]) log.opened[s.id] = S.day; }
    g.tick(.1);
    if (watch && watch(g)) return g;
  }
  const last = S.ledger.slice(-28).reduce((a, l) => a + Sim.profit(l), 0) / 28;
  return { cash: Math.round(S.cash), perDay: Math.round(last), health: Math.round(S.health), rep: Math.round(S.shops[0].rep), staff: Object.keys(S.staff).length, office: Object.keys(S.office).join('+'), gear: S.shops.reduce((a, s) => a + Object.keys(s.gear).length, 0), busts: log.busts, late: log.late || 0, asks: log.asks || 0, sick: log.sick || 0, stolen: S.stolen || 0, win: log.win || '-', ch: log.ch || [], cards: log.story || 0, storms: log.storms || 0, opened: JSON.stringify(log.opened).replace(/"/g, '') };
}
const best = (g, n) => g.S.pool.slice().sort((a, b) => b.trained - a.trained)[n || 0];
const fill = (g, reserve) => { for (const s of g.S.shops) { const max = D.TYPES[s.type].slots, want = Math.min(max, s.id === 'stand' ? 1 : max > 2 ? 3 : 2); while (s.staff.length < want && g.S.pool.length && g.S.cash > reserve) g.hire(best(g).id, s.id); } };
const STY = {
  'solo, rests Sunday': { sign: () => false, plan(g) { const d = g.S.day + 1; if (g.dow(d) === 6 || g.S.health < 25) g.assign(d, { k: 'rest' }); } },
  'solo, never rests': { sign: () => false, plan() {} },
  'careful grower': { match: true, board: true, sign: () => true, choose: (g, e) => ({ scheme: 1, landlord: 0, inspect: 0, buyer: 1, friend: 1, whisper: 0 }[e.id] || 0), plan(g) {
    const S = g.S, d = S.day + 1, daily = S.ledger.slice(-14).reduce((a, l) => a + Math.max(0, -(l.wages || 0) - (l.rent || 0)), 0) / 14, keep = 3000 + daily * 4 + g.payroll(); if (S.day > 6) fill(g, 7000);
    while (S.records < 3 && S.cash > D.RECORDS[S.records + 1].cost * 2.5 + 2000) g.buyRecords();
    for (const p of Object.values(S.staff)) if (p.caught) g.remove(p.id);
    if (S.cash < 0) { const s = S.shops.find(s => s.id !== 'stand' && s.staff.length > 1 && s.lastWeek < 0); if (s) g.remove(s.staff.map(i => S.staff[i]).sort((a, b) => b.wage - a.wage)[0].id); }
    if (S.ch) for (const s of S.shops) { const ds = g.dist(s.id); if (!S.managers[ds]) { const c = S.shops.filter(q => g.dist(q.id) === ds).flatMap(q => q.staff).map(i => S.staff[i]).filter(p => p.days > 45 && !p.quit && S.shops.filter(q => g.dist(q.id) === ds).length > 2).sort((a, b) => a.short / a.days - b.short / b.days)[0]; if (c) g.promote(c.id); } }
    if (S.ch === D.CHAPTERS.length - 1) for (const ds in D.DISTRICTS) if (!S.managers[ds]) { const c = S.shops.filter(q => g.dist(q.id) === ds).flatMap(q => q.staff).map(i => S.staff[i]).find(p => p.days >= 30 && !p.quit); if (c) g.promote(c.id); }
    for (const id in S.deals) { const x = S.deals[id]; if (x.state === 'signed') { if (!x.paid && S.cash > g.ownCost(id) * 1.12 + keep) g.startBuild(id); if (x.paid && !x.build && Object.keys(x.steps).length === 3) { g.openNow(id); fill(g, 0); } } }
    const waiting = Object.values(S.deals).some(x => x.state === 'signed' && !x.paid);
    for (const s of S.shops) for (const k of ['seen', 'fast', 'keep', 'big', 'more', 'nice']) if (!s.gear[k] && !s.work && S.cash > D.gearCost(s.type, k) * (waiting ? 6 : 3) + keep) g.upgrade(s.id, k, g.workLoss(s, k, true) < g.workLoss(s, k, false));
    for (const s of S.shops) { if (!s.know && !s.polling && S.cash > g.surveyCost(s) * 4 + keep) g.survey(s); if (s.know && s.know.survey) s.price = s.know.survey.best; }
    for (const k in D.OFFICE) if (!S.office[k] && S.cands[k] && S.shops.length > 2 && g.worth(k) > S.cands[k].wage * 1.2) g.hireOffice(k);
    for (const h of D.HOME) if (!S.home[h.id] && S.cash > h.cost * 6 + keep) g.buyHome(h.id);
    if (S.plan[d]) return;
    if (S.health < 38) return g.assign(d, { k: 'rest' });
    const green = S.shops.find(s => !g.managerOf(s.id) && s.staff.length && s.staff.every(i => S.staff[i].trained < .7));
    const a = g.actions(d), err = a.find(x => x.k === 'errand' && x.id !== 'storm'), m = a.find(x => x.k === 'meet'), st = a.find(x => x.k === 'step');
    if (err) return g.assign(d, err);
    if (green && !(m && S.deals[m.id].until <= d + 1)) return g.assign(d, { k: 'shop', id: green.id });
    if (m || st) return g.assign(d, m || st);
    const free = D.CHAPTERS[S.ch].goals.find(x => x.k === 'free'), rest = D.CHAPTERS[S.ch].goals.filter(x => x.k !== 'free').every(x => g.progress(x) >= x.n);
    if (free && rest && S.shops.every(s => s.staff.length)) return g.assign(d, { k: 'rest' });
    const none = S.shops.find(s => !s.staff.length); if (none) g.assign(d, { k: 'shop', id: none.id }); else if (S.health < 80) g.assign(d, { k: 'rest' });
  } },
  'impulsive': { lend: 1, sign: () => true, plan(g) {
    const S = g.S, d = S.day + 1; fill(g, 500); if (!S.loans.length && S.day > 5) g.borrow('56', 20000);
    for (const id in S.deals) { const x = S.deals[id]; if (x.state === 'signed') { g.startBuild(id); if (x.paid) { g.openNow(id); fill(g, -1e9); } } }
    const m = g.actions(d).find(x => x.k === 'meet'); if (m) g.assign(d, m);
  } },
};
module.exports = { play, STY };
if (require.main !== module) return;
// usage: node test/bot.js [days] [strategy name filter] [seed]
const days = +process.argv[2] || 200, only = process.argv[3] || '';
let fail = false;
for (const n in STY) if (n.includes(only)) for (const seed of process.argv[4] ? [+process.argv[4]] : [11, 42, 99]) { const r = play(STY[n], seed, days); if (!isFinite(r.cash)) fail = true; console.log(n.padEnd(20), JSON.stringify(r)); }
if (fail) process.exit(1);
