// Accounts and the same slots on every device, against Firebase's own test server. Start it first, in an empty folder with
// firestore.rules and a firebase.json (auth on port 9099, firestore on 8085):
//   npx firebase-tools@14 emulators:start --project demo-brutal --only auth,firestore
const { chromium } = require('playwright'), assert = require('assert');
let path = '';
const HOST = 'http://127.0.0.1:', KEY = { key: 'demo', project: 'demo-brutal', auth: HOST + '9099/identitytoolkit.googleapis.com', token: HOST + '9099/securetoken.googleapis.com', db: HOST + '8085' }, DOCS = HOST + '8085/v1/projects/demo-brutal/databases/(default)/documents/';
let n = Date.now(); const mail = () => `player${n++}@example.com`, PW = 'fishball99';
async function device(b, opt = {}) { // one phone: its own browser storage
  const c = await b.newContext({ viewport: { width: 390, height: 800 } }), p = await c.newPage(); p.er = []; p.setDefaultTimeout(6000); p.on('pageerror', e => p.er.push(e.message));
  await p.addInitScript(k => { if (k) window.CLOUDKEY = k; if (!localStorage.getItem('brutal-business-1-paper')) localStorage.setItem('brutal-business-1-paper', 'none'); }, opt.off ? null : KEY); await p.goto(path); await p.waitForTimeout(200); return p;
}
const begin = async p => { await p.click('[data-pickstart=fishball]'); await p.click('[data-ev=open1]'); await p.click('[data-seller$=":0"]'); };
const until = (p, d) => p.evaluate(d => { const g = BB.sim, S = g.S; S.hints = { off: 1 }; for (let i = 0; i < 9e5 && !(S.evening && S.day >= d); i++) { S.events = []; if (S.evening) g.goOn(); g.tick(.05); } S.events = []; BB.refresh(); }, d);
const page = async p => { if (await p.isVisible('[data-slot="open:0"]')) return p.click('[data-slot="open:0"]'); if (!await p.isVisible('[data-pt=save]')) await p.click('#menu [data-open=more]'); await p.click('[data-pt=save]'); };
const sign = async (p, how, m, pw = PW) => { await p.fill('#f-mail', m); await p.fill('#f-pw', pw); await p.click(how === 'up' ? '[data-acct=up]' : '#acctf [type=submit]'); };
const day = p => p.evaluate(() => BB.sim.S.day), settled = async (p, s = 'ok') => { await p.waitForFunction(s => BB.cloud.state === s, s, { timeout: 8000 }); }, sync = async p => { await p.evaluate(() => BB.cloud.sync()); await settled(p); };
const T = {
  async 'one phone starts, the other one goes on, and back again'(b) {
    const A = await device(b), B = await device(b), m = mail(); await begin(A); await until(A, 3); await page(A); await sign(A, 'up', m); await A.waitForSelector('.acctline'); await settled(A); assert.match(await A.innerText('.acctline'), /Saved to your account/);
    await page(B); await sign(B, 'in', m); await B.waitForFunction(() => BB.sim.S.day === 3); await B.waitForTimeout(300); assert(!await B.isVisible('#modal'), 'it goes straight into the game'); assert.equal(await A.evaluate(() => Math.round(BB.sim.S.cash)), await B.evaluate(() => Math.round(BB.sim.S.cash)));
    await until(B, 5); await sync(B); await sync(A); await A.waitForFunction(() => BB.sim.S.day === 5); assert(!await A.isVisible('#ask')); await until(A, 6); await sync(A); await sync(B); assert.equal(await day(B), 6); const rev = () => B.evaluate(() => localStorage.getItem('brutal-business-1-sync')); const r0 = await rev(); await B.reload(); await B.waitForTimeout(600); await settled(B); assert.equal(await day(B), 6); assert.equal(await rev(), r0, 'looking at the game without playing changes nothing'); return [A, B];
  },
  async 'both played without a connection: the player decides, and can keep both'(b) {
    const A = await device(b), B = await device(b), m = mail(); await begin(A); await until(A, 2); await page(A); await sign(A, 'up', m); await A.waitForSelector('.acctline'); await settled(A); await page(B); await sign(B, 'in', m); await B.waitForFunction(() => BB.sim.S.day === 2); await settled(B);
    await until(A, 4); await until(B, 7); await sync(B); await A.evaluate(() => { BB.cloud.sync(); }); await A.waitForSelector('#ask'); await A.waitForTimeout(200); const t = await A.innerText('#ask'); assert.match(t, /day 4/); assert.match(t, /day 7/); if (process.env.SHOT) await A.screenshot({ path: process.env.SHOT + '-ask.png' });
    const d0 = await A.evaluate(() => BB.sim.S.t); await A.waitForTimeout(400); assert.equal(await A.evaluate(() => BB.sim.S.t), d0, 'the game waits'); await A.click('[data-pick=both]'); await settled(A); assert.equal(await day(A), 4, 'you go on where you were'); await sync(B); assert.deepEqual(await B.evaluate(() => [0, 1, 2].map(i => { const t = localStorage.getItem(i ? `brutal-business-1-s${i + 1}` : 'brutal-business-1'); return t ? JSON.parse(t).day : 0; })), [4, 7, 0]);
    await until(A, 5); await until(B, 6); await sync(B); await A.evaluate(() => { BB.cloud.sync(); }); await A.click('#ask [data-pick=there]'); await settled(A); assert.equal(await day(A), 6); return [A, B];
  },
  async 'the last upload counts, even if its answer got lost'(b) {
    const A = await device(b), m = mail(); await begin(A); await until(A, 2); await page(A); await sign(A, 'up', m); await A.waitForSelector('.acctline'); await settled(A); await until(A, 3);
    await A.route('**/documents:commit', async r => { if (r.request().method() === 'POST') { await r.fetch(); return r.abort(); } return r.continue(); }); await A.evaluate(() => { BB.cloud.sync(); }); await settled(A, 'offline'); await A.unroute('**/documents:commit'); await until(A, 4); await sync(A); assert(!await A.isVisible('#ask'), 'no question about your own save'); await A.reload(); await settled(A); assert.equal(await day(A), 4); return [A];
  },
  async 'a deleted game is gone everywhere, and signing out leaves nothing behind'(b) {
    const A = await device(b), B = await device(b), m = mail(); await begin(A); await until(A, 2); await page(A); await sign(A, 'up', m); await A.waitForSelector('.acctline'); await settled(A); await A.click('[data-pt=games]'); await A.click('[data-slot="copy:1"]'); await sync(A); await page(B); await sign(B, 'in', m); await B.waitForFunction(() => BB.sim.S.day === 2); await settled(B); const has = (p, i) => p.evaluate(i => !!localStorage.getItem(i ? `brutal-business-1-s${i + 1}` : 'brutal-business-1'), i); assert(await has(B, 1)); await page(B); await B.click('[data-pt=games]'); if (await B.isVisible('[data-slot="load:0"]')) await B.click('[data-slot="load:0"]'); await sync(B); await A.click('[data-pt=games]').catch(() => {}); if (!await A.isVisible('[data-slot="del:1"]')) { await page(A); await A.click('[data-pt=games]'); }
    await A.click('[data-slot="del:1"]'); await A.click('[data-slot="del:1"]'); await sync(A); await sync(B); assert(!await has(B, 1)); assert(await has(B, 0));
    await page(B); await B.click('[data-acct=out]'); await B.waitForSelector('[data-pickstart]'); assert(!await has(B, 0), 'the next person finds no game'); await begin(B); await until(B, 1); assert.equal(await day(A), 2); await B.reload(); await B.waitForTimeout(400); assert.equal(await B.evaluate(() => BB.cloud.me), null); return [A, B];
  },
  async 'wrong words get a clear answer'(b) {
    const A = await device(b), m = mail(), say = async re => { await A.waitForFunction(r => new RegExp(r).test(document.getElementById('acctmsg').textContent), re.source); }; await page(A); if (process.env.SHOT) await A.screenshot({ path: process.env.SHOT + '-form.png' });
    await A.click('[data-acct=up]'); await say(/email first/); await sign(A, 'up', 'nonsense'); await say(/not an email/); await sign(A, 'up', m, 'abc'); await say(/at least 6/); await sign(A, 'in', m); await say(/wrong/); await sign(A, 'up', m); await A.waitForSelector('.acctline'); await A.click('[data-acct=out]'); await A.waitForSelector('[data-pickstart]'); await page(A); await sign(A, 'up', m); await say(/already an account/); await A.fill('#f-pw', 'wrongone'); await A.press('#f-pw', 'Enter'); await say(/wrong/); await A.click('[data-acct=forgot]'); await say(/on its way/); return [A];
  },
  async 'nobody else can open your games, and an account can be deleted'(b) {
    const A = await device(b), m = mail(); await begin(A); await until(A, 1); await page(A); await sign(A, 'up', m); await A.waitForSelector('.acctline'); await settled(A); const uid = await A.evaluate(() => BB.cloud.me.uid), url = DOCS + `players/${uid}/slots/0`; const up = async e => (await (await fetch(KEY.auth + '/v1/accounts:signUp?key=demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, password: PW, returnSecureToken: true }) })).json()).idToken;
    const other = { Authorization: 'Bearer ' + await up(mail()) }; assert.equal((await fetch(url)).status, 403); assert.equal((await fetch(url, { headers: other })).status, 403); assert.equal((await fetch(url, { method: 'DELETE', headers: other })).status, 403); assert.equal((await fetch(url, { method: 'PATCH', headers: { ...other, 'Content-Type': 'application/json' }, body: '{"fields":{}}' })).status, 403);
    if (process.env.SHOT) await A.screenshot({ path: process.env.SHOT + '-in.png' }); await A.click('[data-acct=erase]'); await A.click('[data-acct=erase]'); await A.waitForSelector('#acctf'); assert.equal(await day(A), 1, 'the game here stays'); await sign(A, 'in', m); await A.waitForFunction(() => /wrong/.test(document.getElementById('acctmsg').textContent)); const own = { Authorization: 'Bearer owner' }; assert.equal((await fetch(url, { headers: own })).status, 404, 'the game in the account is gone too'); return [A];
  },
  async 'a very big company fits, and one life travels too'(b) {
    const A = await device(b), B = await device(b), m = mail(); await begin(A); await until(A, 2); await A.evaluate(() => { const S = BB.sim.S; S.life = 1; S.pad = Array.from({ length: 60000 }, (_, i) => (i * 7919 % 9973).toString(36)); BB.refresh(); }); await page(A); await sign(A, 'up', m); await A.waitForSelector('.acctline'); await settled(A); await page(B); await sign(B, 'in', m); await B.waitForFunction(() => BB.sim.S.day === 2 && BB.sim.S.life === 1 && BB.sim.S.pad.length === 60000); return [A, B];
  },
  async 'without a key there is no sign-in'(b) {
    const A = await device(b, { off: 1 }); assert.match(await A.innerText('[data-slot="open:0"]'), /another device/); await begin(A); await until(A, 1); await page(A); assert(!await A.isVisible('#acctf')); assert(await A.isVisible('#f-code')); return [A];
  },
};
(async () => {
  try { await fetch(HOST + '9099/'); await fetch(HOST + '8085/'); } catch (e) { console.log('skipped: the Firebase test server is not running'); return; } path = await require('./serve.js')(); const b = await chromium.launch(); let bad = 0; const names = Object.keys(T).filter(n => n.includes(process.argv[2] || ''));
  const next = async () => { const n = names.shift(); if (!n) return; let P = []; try { P = await T[n](b); const er = P.flatMap(p => p.er); if (er.length) throw new Error(er.join('; ')); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + String(e.stack).slice(0, 700)); } for (const p of P) await p.context().close(); return next(); };
  await Promise.all([next(), next(), next()]); await b.close(); process.exit(bad ? 1 : 0);
})();
