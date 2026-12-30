// Plays the game headless with simple strategies, to check balance and catch crashes.
const Sim = require('../src/sim.js'), D = require('../src/data.js');
function play(style, seed, days, watch) {
  const g = new Sim(null, seed), S = g.S, log = { opened: {}, busts: 0 };
  let guard = 0;
  while (S.day <= days) {
    if (++guard > 4e6) throw new Error('stuck');
    while (g.S.events.length) {
      const e = g.S.events[0];
      if (e.type === 'terms') { style.sign(g, e.id) ? g.sign(e.id, g.haggle(e.id)) : g.walkAway(e.id); }
      else if (e.type === 'resign') { const p = S.staff[e.id]; if (style.match && p.trained > .8) { if (g.offer(e, Math.round(e.rival * 1.05)) === 'think') g.offer(e, Math.round(e.rival * 1.1)); } else g.letGo(e); }
      else if (e.type === 'envy') g.envy(e, true);
      else { if (e.type === 'bust') log.busts++; if (e.type === 'win') log.win = S.day; if (e.type === 'sick') log.sick = (log.sick || 0) + 1; g.S.events.shift(); }
    }
    if (S.t === 0 && S.phase === 'night') { style.plan(g); for (const s of S.shops) if (!log.opened[s.id]) log.opened[s.id] = S.day; }
    g.tick(.1);
    if (watch && watch(g)) return g;
  }
  const last = S.ledger.slice(-28).reduce((a, l) => a + Sim.profit(l), 0) / 28;
  return { cash: Math.round(S.cash), perDay: Math.round(last), health: Math.round(S.health), rep: Math.round(S.shops[0].rep), staff: Object.keys(S.staff).length, busts: log.busts, sick: log.sick || 0, stolen: S.stolen || 0, win: log.win || '-', opened: JSON.stringify(log.opened) };
}
const fill = (g, reserve) => { for (const s of g.S.shops) while (s.staff.length < Math.min(D.TYPES[s.type].slots, s.id === 'stand' ? 1 : 2) && g.S.pool.length && g.S.cash > reserve) g.hire(g.S.pool.slice().sort((a, b) => b.trained - a.trained)[0].id, s.id); };
const STY = {
  'solo, rests Sunday': { sign: () => false, plan(g) { const d = g.S.day + 1; if (g.dow(d) === 6 || g.S.health < 25) g.assign(d, { k: 'rest' }); } },
  'solo, never rests': { sign: () => false, plan() {} },
  'careful grower': { match: true, sign: () => true, plan(g) {
    const S = g.S, d = S.day + 1; if (S.day > 6) fill(g, 7000);
    while (S.records < 3 && S.cash > D.RECORDS[S.records + 1].cost * 2.5 + 2000) g.buyRecords();
    for (const id in S.deals) { const x = S.deals[id]; if (x.state === 'signed') { if (!x.paid && S.cash > g.ownCost(id) * 1.2 + 14000) g.startBuild(id); if (x.paid && !x.build && Object.keys(x.steps).length === 3) { g.openNow(id); fill(g, 0); } } }
    for (const s of S.shops) if (s.level < 2 && S.cash > D.TYPES[s.type].up[s.level] * 3) g.upgrade(s.id);
    if (S.health < 38) return g.assign(d, { k: 'rest' });
    const green = S.shops.find(s => s.staff.length && s.staff.every(i => S.staff[i].trained < .7));
    const a = g.actions(d), m = a.find(x => x.k === 'meet'), st = a.find(x => x.k === 'step');
    if (green && !(m && S.deals[m.id].until <= d + 1)) return g.assign(d, { k: 'shop', id: green.id });
    if (m || st) return g.assign(d, m || st);
    if (S.shops.length === 6 && S.shops.every(s => s.staff.length)) return g.assign(d, { k: 'rest' });
    const none = S.shops.find(s => !s.staff.length); if (none) g.assign(d, { k: 'shop', id: none.id }); else if (S.health < 80) g.assign(d, { k: 'rest' });
  } },
  'impulsive': { sign: () => true, plan(g) {
    const S = g.S, d = S.day + 1; fill(g, 500); if (!S.loans.length && S.day > 5) g.borrow('56', 20000);
    for (const id in S.deals) { const x = S.deals[id]; if (x.state === 'signed') { g.startBuild(id); if (x.paid) { g.openNow(id); fill(g, -1e9); } } }
    const m = g.actions(d).find(x => x.k === 'meet'); if (m) g.assign(d, m);
  } },
};
module.exports = { play, STY };
if (require.main !== module) return;
// usage: node test/bot.js [days] [strategy name filter]
const days = +process.argv[2] || 200, only = process.argv[3] || '';
let fail = false;
for (const n in STY) if (n.includes(only)) for (const seed of [11, 42, 99]) { const r = play(STY[n], seed, days); if (!isFinite(r.cash)) fail = true; console.log(n.padEnd(20), JSON.stringify(r)); }
if (fail) process.exit(1);
