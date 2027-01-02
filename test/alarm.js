// The questions of a growing company, the dangers on the line on top, and what makes the phone red. node test/alarm.js
const assert = require('assert'), Sim = require('../src/sim.js'), D = require('../src/data.js'), P = Sim.PAPERS, NEW = Object.values(P).filter(d => /^k[a-z]/.test(d.k) && d.see), BADT = /undefined|NaN|[{}]|\bnull\b/;
const mk = (seed, type = 'sarisari') => { const g = new Sim(null, seed), S = g.S; S.flow = true; S.stop = 'day'; S.inbox = []; g.begin(type); g.beginSmall(); S.events = []; g.goOn(); return [g, S.shops[0], S]; };
const until = (g, day, each) => { const S = g.S; let n = 0, last = S.day; while (S.day < day && n++ < 3e5) { g.sweep(); S.events = []; if (S.evening) g.goOn(); g.tick(.1); if (S.cash < 3e4) S.cash = 3e4; if (S.health < 50) S.health = 80; if (S.day !== last) { last = S.day; if (each) each(); } } return g; };
const open = (g, type) => { const S = g.S, id = Object.keys(D.LOTS).find(i => !g.shop(i)) , s = Sim.shop(type, S.day - 60, {}); s.id = id; s.known = true; S.shops.push(s); return s; }, grow = (g, n) => { const T = ['laundry', 'bakery', 'hardware', 'canteen', 'grill', 'pharmacy']; for (let i = 1; i < n; i++) open(g, T[i - 1]); return g; };
const crew = (g, s, n) => { const S = g.S, L = []; for (let i = 0; i < n; i++) { const id = 7000 + S.shops.indexOf(s) * 50 + i, p = { ...Object.values(S.pool)[i % S.pool.length], id, name: 'Jo' + id, wage: 400 + i * 90, trained: .5 + i * .08, days: 60 + i * 20, mood: 70, honest: true }; S.staff[id] = p; s.staff.push(id); L.push(p); } return L; };
const words = (g, s, x = {}) => ({ sev: 500, w: { who: 'Ana', who2: 'Ben', shop: g.called(s), shop2: 'Laundry', pal: 'Cora', sup: 'Mang Ben', n: '100', n2: '50', k: '3', ...x } });
const T = {
  'there are new questions, and each one has two ends that you can tell apart'() {
    assert(NEW.length >= 20, String(NEW.length)); const [g] = mk(1); g.S.idle = 0; let clear = 0;
    for (const d of NEW) { assert(d.why && d.late && d.o.length > 1, d.k); assert(d.st[0] >= 2, d.k + ': not for somebody who has just begun'); for (const o of d.o) { if (o.hint) { assert(o.fx.r, d.k + ': a clue needs something that it is about'); assert.equal(o.hint.length, 2, d.k); } for (const x of [o.fx.r && o.fx.r[2], o.fx.no && o.fx.no[1]]) if (x && x.next) assert(P[x.next[0]], d.k + ' leads to ' + x.next[0]); } const V = d.o.map(o => g.dkGain(o.fx)).sort((a, b) => b - a); if (V[0] - V[1] > .8) clear++; }
    assert(clear < NEW.length / 2, clear + ' have one answer that is far better than the others');
  },
  'every answer can be given, does what it says, and comes back later in full words'() {
    for (const d of NEW) d.o.forEach((o, i) => { const [g, s, S] = mk(3 + i); S.idle = 0; grow(g, 3); const L = crew(g, s, 4); crew(g, S.shops[1], 2); S.cash = 9e5; S.health = 90; const K = g.dk(); K.L = []; K.h = 10; const c = words(g, s, { who: L[0].name, who2: L[3].name }); g.dkPut(d, d.k === 'ksend' ? S.shops[1] : s, { ...c, id: L[0].id }); const p = g.dkMine().find(p => p.k === d.k); assert(p, d.k); for (const t of [d.t, d.x, d.why, o.t, d.late[0], ...(o.hint || []), o.fx.r && o.fx.r[1], o.fx.no && o.fx.no[0]]) if (t) assert(!BADT.test(g.dkText(p, t)) && g.dkText(p, t).length > 2, d.k + ': ' + g.dkText(p, t)); const can = g.dkCan(p, o); if (can.poor || can.weak) return; g.dkChoose(p.n, i); assert(!K.L.includes(p), d.k); if (o.fx.r && o.fx.no) assert(K.later.length, d.k + ': you hear how it ended'); for (const x of K.later) assert(!BADT.test(x.t), x.t); if (o.fx.out) assert(!S.staff[L[0].id] || S.staff[L[0].id].quit, d.k + ': they are gone'); S.events = []; until(g, S.day + 3); assert(Number.isFinite(S.cash) && S.shops.every(x => Number.isFinite(x.rep) && Number.isFinite(x.price)), d.k); });
  },
  'a bigger company has more to decide, and the same question may come from another shop sooner'() {
    const M = [1, 2, 3, 5, 7].map(n => { const [g] = mk(5); grow(g, n); return [g.dkMost(), g.dkGap({ gap: 90 }), g.dkGap({ gap: 90, still: 1 })]; }); for (let i = 1; i < M.length; i++) { assert(M[i][0] >= M[i - 1][0]); assert(M[i][1] < M[i - 1][1]); assert.equal(M[i][2], 90); } assert(M[4][0] >= M[0][0] * 2, JSON.stringify(M));
  },
  'a tax you cannot pay is on top weeks before, and gone when the money is there'() {
    const [g, s, S] = mk(6); until(g, 24); g.dk().L = []; S.health = 90; S.taxDay = S.day + 9; const was = g.next30; let after = -5900; g.next30 = function () { const x = was.call(this); return { ...x, L: [...x.L.filter(y => y.k !== 'tax'), { k: 'tax', after }] }; }; const x = g.dangers().find(x => x.k === 'tax'); assert(x, 'on the line'); assert.match(x.t, /in 9 days.*₱5,900 short/); assert.equal(x.go, 'jar:see:tax'); S.taxDay = S.day + 2; assert(g.dangers().find(y => y.k === 'tax').w > x.w, 'it gets louder'); after = 10; assert(!g.dangers().some(x => x.k === 'tax'));
  },
  'a shop that cannot be saved stays on top until you do something'() {
    const [g, , S] = mk(7); until(g, 12); grow(g, 2); g.dk().L = []; S.health = 90; const q = S.shops[1]; q.doom = { k: 'mall', from: S.day - 20, signs: 2 }; assert(!g.dangers().some(x => x.k === 'doom'), 'nobody has told you yet'); q.doom.known = S.day; const x = g.dangers().find(x => x.k === 'doom'); assert.match(x.t, /cannot be saved.*Sell or close it/); assert.equal(x.go, 'doom:' + q.id); S.shops.pop(); assert(!g.dangers().some(x => x.k === 'doom'));
  },
  'one of several shops that loses money is named, a single shop is not'() {
    const [g, , S] = mk(8); until(g, 12); grow(g, 2); g.dk().L = []; const q = S.shops[1]; q.opened = S.day - 40; q.hist = Array.from({ length: 7 }, (_, i) => ({ day: S.day - 7 + i, open: true, rev: 900, profit: -2400 })); const x = g.dangers().find(x => x.k === 'loss'); assert(x); assert.match(x.t, /loses ₱2,400 a day\. See why/); assert.equal(x.go, 'pick:' + q.id);
  },
  'somebody the camera saw: a red phone, the line on top, and both end when they are gone'() {
    const [g, s, S] = mk(9); until(g, 8); g.dk().L = []; const p = crew(g, s, 2)[0]; p.caught = true; p.took = 1800; S.events = []; g.caughtBy(p, s, 'The camera saw it.'); const e = S.events[0]; assert.equal(e.alarm, 1); assert(g.alarmOf(e)); assert.match(e.x, /₱1,800/); assert.equal(e.go[1], 'quiz:' + p.id); g.sweep(); assert.equal(g.alarms().length, 1); assert(g.dangers().some(x => x.k === 'thief' && x.go === 'quiz:' + p.id)); g.remove(p.id); assert.equal(g.alarms().length, 0); assert(!g.dangers().some(x => x.k === 'thief'));
  },
  'they pay it back: the question is gone too, and a company that earns nothing still has an order of dangers'() {
    const [g, s, S] = mk(19); until(g, 8); grow(g, 2); g.dk().L = []; const p = crew(g, s, 2)[0]; p.caught = true; p.took = 1800; S.events = []; g.caughtBy(p, s, 'The camera saw it.'); g.sweep(); g.repay(p.id); assert.equal(g.alarms().length, 0); assert(!S.inbox.some(e => e.alarm)); S.shops[1].doom = { k: 'mall', from: S.day, signs: 3, known: S.day }; for (const v of [0, -500]) { g.dayProfit = () => v; for (const x of g.dangers()) assert(Number.isFinite(x.w), x.k); }
  },
  'a break-in makes the phone red once: you look, and it is quiet'() {
    const [g, s, S] = mk(10); until(g, 6); S.inbox = []; S.events = [{ type: 'thieves', id: s.id, cash: 900, goods: 400, dmg: 300, paid: 0 }]; g.sweep(); assert.equal(g.alarms().length, 1); assert.match(g.alarmOf(g.alarms()[0]), /broke in/); assert.equal(g.alarmSeen(), 1); assert.equal(g.alarms().length, 0); assert(S.inbox.some(e => e.type === 'thieves'), 'the message is still there'); const again = new Sim(JSON.parse(JSON.stringify(S)), 1); assert.equal(again.alarms().length, 0, 'also after a restart');
  },
  'ordinary news never makes it red'() { const [g] = mk(11); for (const e of [{ type: 'note', t: 'New: adverts' }, { type: 'note', fine: 1, t: 'You paid ₱500' }, { type: 'resign' }, { type: 'check', k: 'ok' }, { type: 'audit', ids: [] }, { type: 'times' }, { type: 'sign', x: { k: 'blank' } }, { type: 'sign' }]) assert.equal(g.alarmOf(e), '', JSON.stringify(e)); },
  'after supplies got dearer a good place is still a good place'() {
    const [g, , S] = mk(12); until(g, 10); const n = () => Object.keys(D.DEALS).filter(id => g.worthIt(id).grade === 'bad').length, early = n(), c = g.creep; g.creep = () => .3; S.day++; const late = n(); g.creep = c; assert(late < Object.keys(D.DEALS).length * .75, `${early} bad at first, ${late} later`);
  },
  'hard times come with a warning, hit harder than before, and not in the first 150 days'() {
    for (const seed of [13, 14, 15]) { const [g, , S] = mk(seed); until(g, 4); assert(S.nextSlump >= 150, String(S.nextSlump)); S.day = S.nextSlump - 16; S.events = []; g.slumpMorning(); assert(S.events.some(e => e.type === 'slump' && e.k === 'talk'), 'you hear it on the radio'); }
    const [g, s, S] = mk(16); S.day = 200; S.slump = { from: 180, until: 260, deep: 1 }; const a = g.mildness(s); S.flow = false; const b = g.mildness(s); assert(a < b && a > .4, a + ' ' + b);
  },
};
let bad = 0; for (const k in T) try { T[k](); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + '\n' + e.stack.split('\n').slice(0, 5).join('\n')); } process.exit(bad ? 1 : 0);
