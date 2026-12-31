// A game as text, and back. node test/savecode.js
const assert = require('assert'), C = require('../src/savecode.js'), Sim = require('../src/sim.js');
const old = t => btoa(unescape(encodeURIComponent(t))), game = (seed, days) => { const g = new Sim(null, seed), S = g.S; g.begin('stand'); g.beginSmall(); S.shops[0].name = 'Señor ₱ “Niño” 🍧'; for (let i = 0; i < 9e6 && S.day < days; i++) { S.events = []; if (S.evening) g.goOn(); g.tick(.1); } return JSON.stringify(S); };
const T = {
  async 'the same game comes back, letter for letter'() { for (const d of [0, 3, 30]) { const t = game(d + 1, d); assert.equal((await C.read(await C.make(t))).text, t); } },
  async 'it is much shorter than the old code'() { const t = game(5, 40), n = (await C.make(t)).length; assert(n * 4 < old(t).length, `${n} ${old(t).length}`); },
  async 'old codes still work'() { const t = game(2, 5); assert.equal((await C.read(old(t))).text, t); },
  async 'line breaks, spaces and words around it do no harm'() { const t = game(3, 4), c = await C.make(t); for (const x of [c.replace(/(.{60})/g, '$1\n'), `My game: ${c}`, `${c}\n\nSent from my phone`, `  ${c.slice(0, 40)} \u200b${c.slice(40)} `]) assert.equal((await C.read(x)).text, t); },
  async 'only letters that every chat app leaves alone'() { assert.match(await C.make(game(4, 6)), /^BB2-[0-9a-z]+-[0-9a-z]+-[A-Za-z0-9+/]+$/); },
  async 'a missing piece, a wrong letter and nonsense are told apart'() {
    const c = await C.make(game(6, 6)), n = c.split('-')[3].length; assert.deepEqual(await C.read(c.slice(0, -100)), { err: 'cut', has: n - 100, of: n }); assert.equal((await C.read(c.slice(0, 5))).err, 'cut');
    for (const i of [20, n >> 1, c.length - 2]) assert.equal((await C.read(c.slice(0, i) + (c[i] === 'A' ? 'B' : 'A') + c.slice(i + 1))).err, 'bad'); for (const x of ['nonsense', 'aGVsbG8=', '{"v":2}', '💥', 'x'.repeat(4e6)]) assert.equal((await C.read(x)).err, 'bad'); for (const x of ['', '  \n', null, undefined]) assert.equal((await C.read(x)).err, 'empty');
  },
  async 'a browser that cannot make it small still makes a code that works'() { const K = globalThis.CompressionStream, t = game(7, 3); globalThis.CompressionStream = undefined; const c = await C.make(t), r = await C.read(c); globalThis.CompressionStream = K; const z = await C.make(t); assert.equal(r.text, t); assert.equal((await C.read(c)).text, t); globalThis.CompressionStream = undefined; const e = await C.read(z); globalThis.CompressionStream = K; assert.equal(e.err, 'browser'); },
};
(async () => { let bad = 0; for (const k in T) try { await T[k](); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + '\n     ' + String(e.message).slice(0, 300)); } process.exit(bad ? 1 : 0); })();
