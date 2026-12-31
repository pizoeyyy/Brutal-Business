// Checks the plain answer to "is it a good deal", the list of what is left to do, and the promotion hint: node test/deals.js
const assert = require('assert'), Sim = require('../src/sim.js'), D = require('../src/data.js');
const game = seed => { const g = new Sim(null, seed); g.begin('stand'); g.beginSmall(); g.skipGuide(); g.S.cash = 5e6; g.S.events = []; return g; };
const T = {
  'every deal has an answer, with a range that holds the middle'() { for (let sd = 1; sd < 12; sd++) { const g = game(sd); for (const id in D.DEALS) { const x = g.worthIt(id); assert(['good', 'fair', 'slow', 'bad'].includes(x.grade), id); assert(x.lo <= x.hi && x.pay > 0 && x.keep >= 1000 && x.crew > 0, id); assert(!/NaN|undefined/.test(JSON.stringify(x) + g.backIn(x)), id); } } },
  'meeting people makes the guess sharper, and never perfect'() { const g = game(3); for (const id of ['hardware', 'coffee', 'hotel', 'gym'].filter(k => D.DEALS[k])) { const d = g.S.deals[id]; d.state = 'open'; d.met = 0; const a = g.worthIt(id).w; d.met = 3; const b = g.worthIt(id).w; assert(b < a, id); assert(b >= .1, id); } },
  'the same question has the same answer'() { const g = game(4), a = JSON.stringify(g.worthIt('hardware')); assert.equal(JSON.stringify(g.worthIt('hardware')), a); const h = new Sim(JSON.parse(JSON.stringify(g.S))); assert.equal(JSON.stringify(h.worthIt('hardware')), a); },
  'better terms are never a worse deal'() { const g = game(5); for (const id in D.DEALS) assert(g.worthIt(id, true).mid <= g.worthIt(id, false).mid * 1.05, id); },
  'asking changes nothing in the game'() { const g = game(6); g.fate('x'); const a = JSON.stringify(g.S); for (const id in D.DEALS) { g.worthIt(id); g.fasterThan(id); g.siteWord(id); } assert.equal(JSON.stringify(g.S), a); },
  'faster ones really are faster, and you can pay for them'() { const g = game(7); g.S.cash = 3e5; for (const id in D.DEALS) for (const q of g.fasterThan(id)) { assert(q.x.mid < g.worthIt(id).mid); assert(q.x.pay <= Math.max(g.S.cash, g.worthIt(id).pay)); } },
  'a signed place says what is left, and ends ready'() {
    const g = game(8), S = g.S, id = 'hardware', d = S.deals[id]; assert.equal(g.siteOf(id), null); Object.assign(d, { state: 'signed', steps: {}, terms: g.termsOf(id), build: 0, met: 3 }); let x = g.siteOf(id); assert.equal(x.n, 0); assert.equal(x.next.k, 'pay'); assert(g.startBuild(id)); x = g.siteOf(id); assert(x.paid && x.n === 1 && x.wait > 0 && !x.ready); for (const k of Object.keys(D.STEPS)) d.steps[k] = 1; d.build = 0; d.hole = 0; x = g.siteOf(id); assert(x.ready, JSON.stringify(x)); assert(g.siteWord(id));
  },
  'the first promotion is announced once, and only when somebody is ready'() {
    const g = game(9), S = g.S, s = S.shops[0], p = Object.assign(g.applicant(), { days: 3, trained: .5 }); S.staff[p.id] = p; s.staff.push(p.id); g.riseHint(); assert.equal(S.events.length, 0, 'too early'); p.days = 12; p.trained = .95; g.riseHint(); assert.equal(S.events.length, 1); assert.equal(S.events[0].type, 'rise'); assert.equal(S.events[0].to, 'senior'); S.events = []; g.riseHint(); assert.equal(S.events.length, 0, 'once'); assert(g.moveUp(p.id, 'senior'));
    p.days = 40; g.riseHint(); assert.equal(S.events.length, 0, 'one shop needs no store manager'); S.deals.canteen = { state: 'signed', steps: { lot: 1, supply: 1, permit: 1 }, terms: g.termsOf('canteen'), build: 0, paid: true, met: 3 }; g.openNow('canteen'); S.events = []; g.riseHint(); assert(S.events.some(e => e.type === 'rise' && e.to === 'head'));
  },
};
let bad = 0; for (const n in T) try { T[n](); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + (e.stack || e).split('\n').slice(0, 4).join('\n     ')); }
if (bad) process.exit(1);
