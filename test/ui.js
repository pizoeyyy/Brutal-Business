// Clicks through the real page. Needs Playwright: node test/ui.js
const { chromium } = require('playwright'), assert = require('assert'), path = 'file://' + require('path').resolve(__dirname, '../index.html');
const T = {
  async 'plan, pause and skip'(p) {
    await p.click('[data-ev=ok]'); await p.click('[data-day="3"]'); await p.click('.opt.rest');
    assert.equal(await p.evaluate(() => BB.sim.S.plan[3].k), 'rest'); assert(await p.isHidden('#choose'));
    await p.click('[data-day="4"]'); await p.check('#f-habit'); await p.click('.opt.rest'); assert.equal(await p.evaluate(() => BB.sim.planFor(6).k), 'rest');
    await p.click('[data-speed="-1"]'); const a = await p.evaluate(() => BB.sim.S.t); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => BB.sim.S.t), a);
    await p.click('[data-speed="3"]'); await p.waitForSelector('.card', { timeout: 20000 }); assert(await p.evaluate(() => BB.sim.S.day) > 3);
  },
  async 'hire, price, borrow and reload'(p) {
    await p.click('[data-ev=ok]'); await p.click('[data-open=people]'); await p.click('[data-hire]'); assert.equal(await p.evaluate(() => BB.sim.shop('stand').staff.length), 1);
    await p.click('[data-open=shops]'); await p.fill('#f-price', '52'); assert.equal(await p.evaluate(() => BB.sim.shop('stand').price), 52);
    await p.uncheck('#f-auto'); await p.fill('#f-batch', '90'); assert.equal(await p.evaluate(() => BB.sim.shop('stand').batch), 90);
    await p.click('[data-open=money]'); const c = await p.evaluate(() => BB.sim.S.cash); await p.click('[data-loan="56"][data-amt="10000"]'); assert(await p.evaluate(() => BB.sim.S.cash) > c + 9000);
    await p.evaluate(() => BB.setSpeed(3)); await p.waitForFunction(() => BB.sim.S.day >= 3, null, { timeout: 15000 }); await p.reload(); await p.waitForTimeout(300);
    const s = await p.evaluate(() => ({ d: BB.sim.S.day, l: BB.sim.S.loans.length, p: BB.sim.shop('stand').price })); assert(s.d >= 3 && s.l === 1 && s.p === 52);
  },
  async 'meet, sign, rush open, resign'(p) {
    await p.click('[data-ev=ok]'); await p.evaluate(() => { const S = BB.sim.S; S.cash = 90000; S.events.push({ type: 'call', id: 'canteen' }); const d = S.deals.canteen; d.state = 'open'; d.next = 2; d.until = 9; BB.refresh(); });
    await p.click('[data-ev=where]'); await p.waitForTimeout(1500); await p.click('.pin'); const day = await p.evaluate(() => +Object.keys(BB.sim.S.plan)[0]); assert.equal(await p.evaluate(d => BB.sim.S.plan[d].k, day), 'meet');
    await p.evaluate(() => BB.setSpeed(3)); await p.waitForSelector('[data-ev=ok]', { timeout: 15000 }); assert.match(await p.textContent('.card'), /You met Kuya Ben/); await p.click('[data-ev=ok]');
    await p.evaluate(() => { BB.sim.S.events.push({ type: 'terms', id: 'canteen' }); }); await p.click('[data-ev=haggle]'); await p.click('[data-ev=sign]');
    await p.click('[data-build=canteen]'); await p.click('[data-openshop=canteen]'); assert.equal(await p.evaluate(() => Object.keys(BB.sim.shop('canteen').missing).length), 4);
    await p.click('[data-hire][data-at=canteen]'); await p.evaluate(() => { const id = +Object.keys(BB.sim.S.staff)[0]; BB.sim.S.events.push({ type: 'resign', id, rival: 700, need: 720, round: 0 }); });
    assert(await p.isDisabled('[data-ev=offer]')); await p.fill('#f-offer', '650'); await p.click('[data-ev=offer]'); assert.match(await p.textContent('.card'), /best/); await p.fill('#f-offer', '730'); await p.click('[data-ev=offer]'); assert.equal(await p.evaluate(() => Object.values(BB.sim.S.staff)[0].wage), 730);
  },
  async 'copy, new game, paste, bad code'(p) {
    await p.click('[data-ev=ok]'); await p.evaluate(() => { BB.sim.S.day = 77; }); await p.click('[data-open=more]'); await p.click('[data-act=copy]'); const c = await p.inputValue('#f-code');
    await p.click('[data-act=new]'); await p.click('[data-act=new]'); assert.equal(await p.evaluate(() => BB.sim.S.day), 1); await p.click('[data-ev=ok]');
    await p.click('[data-open=more]'); await p.fill('#f-code', 'nonsense'); await p.click('[data-act=paste]'); assert.match(await p.textContent('#codemsg'), /does not work/);
    await p.fill('#f-code', c); await p.click('[data-act=paste]'); assert.equal(await p.evaluate(() => BB.sim.S.day), 77);
  },
};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  await Promise.all(Object.keys(T).map(async n => { const cx = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await cx.newPage(), er = []; p.setDefaultTimeout(5000); p.on('pageerror', e => er.push(e.message)); try { await p.goto(path); await p.waitForTimeout(300); await T[n](p); if (er.length) throw new Error(er.join('; ')); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + String(e.message).slice(0, 500) + (er.length ? '\n     page: ' + er.join('; ') : '')); } }));
  await b.close(); process.exit(bad ? 1 : 0);
})();
