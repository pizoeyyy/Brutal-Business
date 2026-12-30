// Clicks through the real page. Needs Playwright: node test/ui.js
const { chromium } = require('playwright'), assert = require('assert'), path = 'file://' + require('path').resolve(__dirname, '../index.html');
const start = async (p, k = 'stand') => { await p.click(`[data-pickstart=${k}]`); await p.click('[data-ev=open2]'); };
const T = {
  async 'plan, pause and skip'(p) {
    await start(p); await p.click('[data-day="3"]'); await p.click('.opt.rest');
    assert.equal(await p.evaluate(() => BB.sim.S.plan[3].k), 'rest'); assert(await p.isHidden('#choose'));
    await p.click('[data-day="4"]'); await p.check('#f-habit'); await p.click('.opt.rest'); assert.equal(await p.evaluate(() => BB.sim.planFor(6).k), 'rest');
    await p.click('[data-speed="-1"]'); const a = await p.evaluate(() => BB.sim.S.t); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => BB.sim.S.t), a);
    await p.click('[data-speed="3"]'); await p.waitForSelector('.card, [data-act=start]', { timeout: 20000 }); assert(await p.evaluate(() => BB.sim.S.evening || BB.sim.S.events.length > 0));
  },
  async 'hire, price, borrow and reload'(p) {
    await start(p); await p.click('[data-open=people]'); await p.click('[data-hire]'); assert.equal(await p.evaluate(() => BB.sim.shop('stand').staff.length), 1);
    await p.click('[data-open=shops]'); await p.fill('#f-price', '52'); assert.equal(await p.evaluate(() => BB.sim.shop('stand').price), 52);
    await p.uncheck('#f-auto'); await p.fill('#f-batch', '90'); assert.equal(await p.evaluate(() => BB.sim.shop('stand').batch), 90);
    await p.click('[data-open=money]'); const c = await p.evaluate(() => BB.sim.S.cash); await p.click('[data-loan="56"][data-amt="10000"]'); assert.equal(await p.evaluate(() => BB.sim.S.loans.length), 0, 'asks first'); await p.click('[data-loan="56"][data-amt="10000"]'); assert(await p.evaluate(() => BB.sim.S.cash) > c + 9000);
    await p.evaluate(() => { BB.sim.S.stop = 'none'; BB.setSpeed(3); }); await p.waitForFunction(() => { if (BB.sim.S.evening) BB.sim.goOn(); if (BB.sim.S.day < 3) BB.setSpeed(3); return BB.sim.S.day >= 3; }, null, { timeout: 15000 }); await p.reload(); await p.waitForTimeout(300);
    const s = await p.evaluate(() => ({ d: BB.sim.S.day, l: BB.sim.S.loans.length, p: BB.sim.shop('stand').price })); assert(s.d >= 3 && s.l === 1 && s.p === 52);
  },
  async 'meet, sign, rush open, resign'(p) {
    await start(p); await p.evaluate(() => { const S = BB.sim.S; S.cash = 90000; S.events.push({ type: 'call', id: 'canteen' }); const d = S.deals.canteen; d.state = 'open'; d.next = 2; d.until = 9; BB.refresh(); });
    await p.click('[data-ev=where]'); await p.waitForTimeout(1500); await p.click('.pin'); const day = await p.evaluate(() => +Object.keys(BB.sim.S.plan)[0]); assert.equal(await p.evaluate(d => BB.sim.S.plan[d].k, day), 'meet');
    await p.evaluate(() => { BB.sim.S.stop = 'none'; BB.setSpeed(3); }); await p.waitForSelector('[data-ev=ok]', { timeout: 15000 }); assert.match(await p.textContent('.card'), /You met Kuya Ben/); await p.click('[data-ev=ok]');
    await p.evaluate(() => { BB.sim.S.events.push({ type: 'terms', id: 'canteen' }); }); await p.click('[data-ev=haggle]'); await p.click('[data-ev=sign]');
    await p.click('[data-build=canteen]'); await p.click('[data-openshop=canteen]'); if (await p.locator('text=Yes, open it anyway').count()) await p.click('[data-openshop=canteen]'); await p.click('[data-ev=named]'); assert.equal(await p.evaluate(() => Object.keys(BB.sim.shop('canteen').missing).length), 4);
    await p.click('[data-hire][data-at=canteen]'); await p.evaluate(() => { const id = +Object.keys(BB.sim.S.staff)[0]; BB.sim.S.events.push({ type: 'resign', id, rival: 700, need: 720, round: 0 }); });
    assert(await p.isDisabled('[data-ev=offer]')); await p.fill('#f-offer', '650'); await p.click('[data-ev=offer]'); assert.match(await p.textContent('.card'), /best/); await p.fill('#f-offer', '730'); await p.click('[data-ev=offer]'); assert.equal(await p.evaluate(() => Object.values(BB.sim.S.staff)[0].wage), 730);
  },
  async 'copy, new game, paste, bad code'(p) {
    await start(p); await p.evaluate(() => { BB.sim.S.day = 77; BB.sim.onSave(); }); await p.click('[data-open=more]'); await p.click('[data-act=copy]'); const c = await p.inputValue('#f-code');
    await p.click('[data-act=new]'); await p.click('[data-act=new]'); assert.equal(await p.evaluate(() => BB.sim.S.day), 1); await start(p);
    await p.click('[data-open=more]'); await p.fill('#f-code', 'nonsense'); await p.click('[data-act=paste]'); assert.match(await p.textContent('#codemsg'), /does not work/);
    await p.fill('#f-code', c); await p.click('[data-act=paste]'); assert.equal(await p.evaluate(() => BB.sim.S.day), 77);
  },
  async 'evening: result, plan, upgrade, start'(p) {
    await start(p); await p.click('[data-act=hintoff]'); await p.evaluate(() => { BB.sim.S.cash = 60000; }); await p.click('[data-speed="2"]');
    await p.waitForSelector('[data-act=start]', { timeout: 20000 }); assert.equal(await p.evaluate(() => BB.sim.S.day), 1); assert.match(await p.textContent('#panel'), /Profit today/);
    await p.click('#tomorrow .opt.rest'); assert.equal(await p.evaluate(() => BB.sim.planFor(2).k), 'rest');
    const c = await p.evaluate(() => BB.sim.S.cash); await p.click('[data-buy^=gear]:not(:disabled)'); await p.click('[data-gear]'); assert(await p.evaluate(() => BB.sim.S.cash) < c); assert(await p.evaluate(() => !!BB.sim.shop('stand').work)); await p.click('[data-act=close]'); assert.match(await p.textContent('#panel h2'), /evening/);
    await p.waitForTimeout(500); assert.equal(await p.evaluate(() => BB.sim.S.day), 1, 'waits for the player');
    await p.click('[data-act=start]'); await p.waitForFunction(() => BB.sim.S.day === 2); assert.equal(await p.evaluate(() => BB.sim.S.act.k), 'rest');
    await p.waitForSelector('[data-act=start]', { timeout: 20000 }); await p.selectOption('#f-stop', 'none'); await p.click('[data-act=start]'); await p.waitForFunction(() => BB.sim.S.day >= 4, null, { timeout: 20000 }); // no stop any more
  },
  async 'hints walk through the first day'(p) {
    await start(p); assert.match(await p.textContent('#coach'), /This is you/); await p.click('[data-act=hintok]'); await p.waitForFunction(() => /Tap your shop/.test(document.getElementById('coach').textContent));
    await p.click('[data-open=shops]'); await p.waitForFunction(() => document.getElementById('coach').hidden); await p.click('[data-speed="2"]'); await p.waitForSelector('[data-act=start]', { timeout: 20000 }); await p.waitForFunction(() => /Every evening/.test(document.getElementById('coach').textContent));
    await p.click('[data-act=start]'); await p.waitForFunction(() => /hire someone/.test(document.getElementById('coach').textContent)); await p.click('[data-open=people]'); await p.click('[data-hire]'); assert(await p.isHidden('#coach'));
  },
  async 'every surprise and card opens and closes'(p) {
    await start(p); await p.click('[data-act=hintoff]'); await p.click('[data-speed="-1"]');
    const bad = await p.evaluate(async () => { const S = BB.sim.S, wait = () => new Promise(r => setTimeout(r, 60)), out = []; S.cash = 1e7; BB.sim.hire(S.pool[0].id, 'stand'); const id = +Object.keys(S.staff)[0], n = S.staff[id].name; S.staff[id].head = 'stand';
      const all = STORY.map(x => [x, x.when && x.when(BB.sim)]).filter(x => x[1]).map(([x, c]) => ({ type: 'story', id: x.id, c })).concat([{ type: 'storm', day: S.day + 2 }, { type: 'after', bill: 900, paid: 100, safe: true }, { type: 'bonus', amt: 5000 }, { type: 'tax', amt: 4000, sloppy: true }, { type: 'chapter', ch: 1 }, { type: 'sale', sold: [['Bakery', 20000]] }, { type: 'win' }, { type: 'survey', id: 'stand' }, { type: 'payday' }, { type: 'small', k: 'supply' }, { type: 'small', k: 'copy' }, { type: 'worn', id: 'stand' }, { type: 'market', k: 'fuel', by: .3, why: 'War', first: true }, { type: 'market', k: 'build', by: -.2, why: 'Calm' }, { type: 'slump', k: 'talk' }, { type: 'slump', k: 'start' }, { type: 'clientmore', name: 'Bank', amt: 100, to: 200 }, { type: 'clientdead', name: 'Bank', lost: 9000 }, { type: 'called', kind: 'firm', amt: 9000, day: 40 }, { type: 'plan', owe: 80, cut: 20 }, { type: 'plan', owe: 0, cut: 0 }, { type: 'peso', by: .2 }, { type: 'tip', id }, { type: 'audit', n: 2, ids: [id] }, { type: 'audit', n: 1, ids: [] }, { type: 'verdict', win: true, got: 90000, name: n, look: S.staff[id].look, went: 3 }, { type: 'verdict', win: false, got: -20000, name: n, look: S.staff[id].look, went: 0 }, { type: 'advance', id: Object.keys(S.staff)[0], amt: 1500, serious: 1, why: 'My child needs medicine.' }]); BB.sim.learn(BB.sim.shop('stand'), 'survey'); S.freeSum = 9000;
      all.push({ type: 'rescue', owe: 9000, court: false, again: true, inv: false, brings: 0 }); // last: it really sells everything
      for (const e of all) { S.events = [e]; await wait(); const card = document.querySelector('.card'); if (!card || /undefined|NaN|\[object/.test(card.textContent)) out.push(e.type + ' ' + (e.id || '') + ': ' + (card ? card.textContent.slice(0, 120) : 'no card')); const b = card && card.querySelector('button[data-ev]:not(:disabled):not([data-ev=music])'); if (b) b.click(); await wait(); if (S.events[0] === e) out.push(e.type + ' ' + (e.id || '') + ' did not close'); }
      return out; }); assert.deepEqual(bad, []);
  },
  async 'every first business opens, and closes for works'(p) {
    for (const k of ['fishball', 'sarisari', 'barber', 'phonefix']) {
      await start(p, k); await p.click('[data-act=hintoff]'); assert.equal(await p.evaluate(() => BB.sim.shop('stand').type), k);
      await p.evaluate(() => { BB.sim.S.cash = 50000; }); await p.click('[data-open=shops]'); await p.click('[data-sub=gear]'); await p.click('[data-want=big]'); assert.match(await p.textContent('.gear + .slip'), /lost sales/); await p.click('[data-gear=shut]');
      await p.click('[data-speed="3"]'); await p.waitForSelector('[data-act=start]', { timeout: 20000 }); await p.click('[data-act=start]'); await p.waitForFunction(() => BB.sim.S.day === 2); assert.equal(await p.evaluate(() => BB.sim.T.shops.stand.why), 'Closed for works');
      await p.evaluate(() => { const S = BB.sim.S; while (S.day < 4) { S.events = []; BB.sim.goOn(); BB.sim.tick(.1); } }); assert(await p.evaluate(() => !!BB.sim.shop('stand').gear.big));
      await p.evaluate(() => { BB.sim.S.events = []; }); await p.waitForTimeout(100); await p.click('[data-open=more]'); await p.click('[data-act=new]'); await p.click('[data-act=new]');
    }
  },
  async 'salaries, advances and living expenses'(p) {
    await start(p); await p.click('[data-act=hintoff]'); await p.click('[data-speed="-1"]');
    await p.evaluate(() => { const g = BB.sim, S = g.S; g.hire(S.pool[0].id, 'stand'); const q = Object.values(S.staff)[0]; q.wage = 500; for (let i = 0; i < 10; i++) g.earn(q); S.cash = 9000; S.events.push({ type: 'advance', id: q.id, amt: 2000, serious: 1, why: 'My child needs medicine.' }); });
    await p.click('[data-ev=a1]'); assert.deepEqual(await p.evaluate(() => [BB.sim.S.cash, BB.sim.payroll()]), [7000, 3000]); await p.waitForFunction(() => /Salaries 14 Jun: ₱3,000/.test(document.querySelector('#due').textContent));
    await p.evaluate(() => { const S = BB.sim.S; S.cash = -500; S.events.push({ type: 'advance', id: +Object.keys(S.staff)[0], amt: 2000, serious: 0, why: 'School shoes.' }); }); await p.click('[data-ev=a0]'); await p.waitForFunction(() => !BB.sim.S.events.length); await p.evaluate(() => { BB.sim.S.cash = 7000; });
    await p.click('[data-open=people]'); assert.match(await p.textContent('#pay'), /2,000/); await p.selectOption('#f-lend', 'no'); assert.equal(await p.evaluate(() => BB.sim.S.lendRule), 'no');
    await p.evaluate(() => { BB.sim.S.cash = 1000; BB.sim.payTime(); }); assert.match(await p.textContent('.card'), /short/); await p.click('[data-ev=pl]'); assert.deepEqual(await p.evaluate(() => [BB.sim.S.cash, BB.sim.payroll(), BB.sim.S.loans.length]), [3000, 0, 1]);
    await p.evaluate(() => { const g = BB.sim, q = Object.values(g.S.staff)[0]; q.loyal = 0; q.honest = true; g.rnd = () => .99; g.earn(q); g.S.cash = 9000; g.payTime(); }); await p.click('[data-hold]'); await p.click('[data-hold]'); await p.click('[data-hold]'); assert.equal(await p.locator('[data-ev=p1]').count(), 0); await p.click('[data-ev=p0]');
    assert.deepEqual(await p.evaluate(() => { const g = BB.sim, q = Object.values(g.S.staff)[0]; return [q.loyal, q.due, g.S.cash]; }), [-1, 500, 9000]); assert.match(await p.textContent('#panel'), /Paid late once/); await p.click('[data-act=paynow]'); await p.click('[data-gift]'); assert.equal(await p.evaluate(() => Object.values(BB.sim.S.staff)[0].loyal), -.5);
    await p.click('[data-open=money]'); await p.click('#panel [data-open=home]'); await p.click('[data-living="2"]'); assert.match(await p.textContent('#panel'), /₱790/); await p.click('[data-speed="3"]'); await p.waitForSelector('[data-act=start]', { timeout: 20000 }); assert.equal(await p.evaluate(() => BB.sim.today().home), -790);
  },
  async 'saves cannot be used to make or lose money'(p) {
    const cash = () => p.evaluate(() => Math.round(BB.sim.S.cash)), re = async () => { await p.reload(); await p.waitForFunction(() => window.BB); };
    await start(p, 'fishball'); await p.click('[data-act=hintoff]'); await p.click('[data-speed="-1"]'); const spent = 6500 - await cash(); assert(spent > 500); await re(); assert(Math.abs(6500 - await cash() - spent) < 500, 'supplies bought once');
    await p.evaluate(() => BB.setSpeed(2)); await p.waitForFunction(() => BB.sim.T.shops.stand.sold > 25); await p.click('[data-speed="-1"]'); await p.click('[data-open=more]'); await p.click('[data-act=copy]'); await p.click('[data-act=paste]'); await p.waitForFunction(() => BB.sim.S.t < 1); assert(await cash() < 6500 - spent + 500, 'half a day of sales is not kept'); assert.equal(await p.evaluate(() => BB.sim.S.day), 1);
    await p.keyboard.press('Escape'); await p.click('[data-day="3"]'); await p.click('[data-speed="3"]'); await p.waitForSelector('[data-act=start]', { timeout: 20000 }); assert(await p.isHidden('#choose')); // the evening wins over an open chooser
    const c = await cash(); await p.click('[data-buy="gear:stand:seen"]'); await p.click('[data-gear]'); const d = await cash(); assert(d < c); await re(); await p.waitForSelector('[data-act=start]'); assert.equal(await cash(), d, 'the evening is saved'); assert(await p.evaluate(() => !!BB.sim.shop('stand').work));
    await p.click('[data-act=close]'); await p.waitForFunction(() => /^Plan/.test(document.querySelector('#goal').textContent)); await p.click('[data-speed="3"]'); await p.waitForSelector('[data-act=start]'); assert.equal(await p.evaluate(() => BB.sim.S.day), 1); await p.click('[data-act=start]'); await p.waitForFunction(() => BB.sim.S.day === 2);
  },
  async 'company: contacts, land, upkeep, ways, trust and court'(p) {
    await start(p); await p.click('[data-act=hintoff]'); await p.click('[data-speed="-1"]');
    await p.evaluate(() => { const g = BB.sim, S = g.S; S.cash = 5e6; S.ch = 1; S.records = 3; for (const id of ['canteen', 'milktea']) { S.deals[id] = { state: 'signed', steps: { lot: 1, supply: 1, permit: 1 }, terms: g.termsOf(id), build: 0, paid: true, met: 3 }; g.openNow(id); } g.hire(S.pool[0].id, 'stand'); g.hire(S.pool[0].id, 'canteen'); Object.values(S.staff).forEach(x => x.days = 25); BB.refresh(); });
    await p.click('[data-open=people]'); await p.click('[data-head]'); assert.equal(await p.evaluate(() => BB.sim.bosses().length), 1); assert.match(await p.textContent('#panel'), /Store manager, /);
    await p.click('[data-open=company]'); assert.match(await p.textContent('#panel'), /Running out of cash/); await p.click('[data-part=ties]'); assert.match(await p.textContent('#panel'), /Aling Bebang/); await p.click('[data-visit="sup-food"]'); await p.click('[data-visit="find-food"]'); assert.equal(await p.evaluate(() => Object.values(BB.sim.S.plan).filter(x => /^tie-/.test(x.id)).length), 2); await p.click('[data-present="sup-food"]'); assert(await p.isDisabled('[data-present="sup-food"]')); await p.evaluate(() => { BB.sim.visited('find-food'); BB.refresh(); }); await p.click('[data-swap="food:1"]'); assert.equal(await p.evaluate(() => BB.sim.sup('food').at), 1);
    await p.click('[data-part=land]'); await p.click('[data-lbuy=stand]'); assert(await p.evaluate(() => !!BB.sim.S.land.stand)); await p.click('[data-lsell="stand:1"]'); assert(await p.evaluate(() => !!BB.sim.S.land.stand), 'asks first'); await p.click('[data-lsell="stand:1"]'); assert(await p.evaluate(() => !BB.sim.S.land.stand)); await p.click('[data-lis=up]'); assert.match(await p.textContent('#panel'), /already buy/);
    await p.click('[data-part=care]'); await p.check('[data-care=all]'); assert(await p.evaluate(() => BB.sim.S.shops.every(s => s.care)));
    await p.click('[data-open=shops]'); await p.click('[data-sub=run]'); await p.click('[data-how="2"]'); assert.equal(await p.evaluate(() => BB.sim.S.shops.filter(s => s.how === 2).length), 1);
    await p.click('[data-open=company]'); await p.click('[data-part=trust]'); await p.click('[data-snoop]'); assert(await p.evaluate(() => Object.values(BB.sim.S.plan).some(x => /^snoop/.test(x.id)))); await p.click('[data-act=audit]'); assert(await p.evaluate(() => BB.sim.S.audit > 0));
    await p.evaluate(() => { const b = BB.sim.bosses()[0]; b.p.skim = 1; b.p.grab = 90000; BB.sim.evidence(b, 2, 'You'); }); await p.click('[data-ev=sue]'); assert(await p.evaluate(() => !!BB.sim.S.case && Object.values(BB.sim.S.plan).some(x => x.id === 'hearing'))); assert.match(await p.textContent('#panel'), /In court with/);
  },
  async 'prices: news, the list, a fixed price, and what it does to a shop'(p) {
    await start(p); await p.click('[data-act=hintoff]'); await p.click('[data-speed="-1"]');
    await p.evaluate(() => { const g = BB.sim, S = g.S; S.cash = 1e6; S.ch = 1; S.eco.next = 1e9; S.eco.push.food = .4; for (let i = 0; i < 12; i++) { S.day = 20 + i * 7; S.eco.push.food = .4; g.ecoWeek(); } S.events = [{ type: 'market', k: 'food', by: .3, why: 'A bad harvest', first: true }]; });
    await p.waitForFunction(() => document.getElementById('modal').textContent.includes('Ingredients will cost more')); assert.match(await p.textContent('#modal'), /a day more/); await p.click('[data-ev=market]');
    const t = await p.textContent('#panel'); assert.match(t, /Ingredients\d+% above normal/); assert.match(t, /together cost you about ₱/); assert(!/undefined|NaN/.test(t)); assert.equal(await p.locator('#panel .plot').count(), 5); assert(await p.locator('[data-lock=food]').isDisabled(), 'strangers get no fixed price');
    await p.evaluate(() => { const k = BB.sim.sup('food'); k.warm[k.at] = 90; }); await p.click('[data-part=risk]'); await p.click('[data-part=market]'); await p.click('[data-lock=food]'); assert.match(await p.textContent('#panel'), /Fixed until/); await p.click('[data-open=shops]'); assert.match(await p.textContent('#panel'), /cost \d+% more than normal/);
  },
  async 'bad times: another supplier and laying people off'(p) {
    await start(p); await p.click('[data-act=hintoff]'); await p.click('[data-speed="-1"]');
    await p.evaluate(() => { const g = BB.sim, S = g.S; S.cash = 1e6; S.day = 200; S.eco.next = 1e9; for (let i = 0; i < 3; i++) { S.pool.length || g.refreshPool(); S.shops[0].staff.length < DATA.TYPES[S.shops[0].type].slots && g.hire(S.pool[0].id, 'stand'); } for (const q of Object.values(S.staff)) q.days = 60; g.needed = () => 1; S.slump = { from: 190, until: 260, deep: 1 }; S.events = [{ type: 'market', k: 'food', by: .3, why: 'A bad harvest', first: true }]; });
    await p.waitForFunction(() => document.getElementById('modal').textContent.includes('Look for other suppliers')); await p.click('[data-ev=lookfor]'); assert(await p.evaluate(() => Object.values(BB.sim.S.plan).some(x => x.id === 'tie-find-food')));
    await p.evaluate(() => BB.sim.visited('find-food')); await p.click('[data-open=company]'); await p.click('[data-part=risk]'); const t = await p.textContent('#panel'); assert.match(t, /What you can cut/i); assert.match(t, /offers \d+% off/); await p.click('[data-act=cutopen]');
    const n = await p.locator('.cuts [aria-pressed=true]').count(), all = await p.locator('.cuts button').count(); assert(all > n || all === 1); if (!n) await p.click('.cuts button'); assert.match(await p.textContent('#panel'), /Separation pay on the last day: ₱\d/); await p.click('[data-act=cutgo]'); assert(!await p.evaluate(() => Object.values(BB.sim.S.staff).some(q => q.quit)), 'asks first'); await p.click('[data-act=cutgo]'); assert(await p.evaluate(() => Object.values(BB.sim.S.staff).some(q => q.quit === 7))); assert.match(await p.textContent('#panel'), /working a last week/); await p.click('[data-act=hireagain]'); assert.equal(await p.evaluate(() => BB.sim.S.noHire), 0);
  },
  async 'what confused the first tester'(p) {
    const text = async q => (await p.textContent(q)).replace(/\s+/g, ' ');
    await p.click('[data-pickstart=stand]'); await start(p); await p.click('[data-act=hintoff]');
    await p.click('[data-speed="-1"]'); await p.evaluate(() => { const g = BB.sim, S = g.S; g.hire(S.pool[0].id, 'stand'); const q = Object.values(S.staff)[0]; q.due = 500; q.shifts = 1; S.cash = 9000; S.events = [{ type: 'payday' }]; });
    await p.click('#f-payauto'); assert(await p.evaluate(() => BB.sim.S.payAuto === true), 'the tick box works'); await p.click('[data-ev=p1]'); await p.click('[data-open=people]'); assert.equal(await p.inputValue('#f-payask'), '1'); assert.match(await text('#panel'), /Not ready to be alone: about \d+ more days/);
    await p.evaluate(() => { BB.sim.S.cash = -500; }); await p.waitForFunction(() => /You lose shops below −₱8,000/.test(document.getElementById('due').textContent)); await p.evaluate(() => { BB.sim.S.cash = -9000; BB.sim.S.broke = 2; }); await p.waitForFunction(() => /3 days left to get above −₱8,000/.test(document.getElementById('due').textContent));
    await p.evaluate(() => { const S = BB.sim.S; S.cash = 5000; S.broke = 0; S.shops[0].owed = 2840; S.shops[0].payDay = 9; }); await p.click('[data-open=money]'); assert.match(await text('#panel'), /Who owes you.*2,840/);
  },
  async 'the first evenings: one page, one decision, nothing else'(p) {
    const vis = q => p.evaluate(q => { const e = document.querySelector(q); return !!e && e.getClientRects().length > 0; }, q), S = f => p.evaluate(f), text = async q => (await p.textContent(q)).replace(/\s+/g, ' ');
    const night = async () => { for (let i = 0; i < 80 && !await S(() => BB.sim.S.evening && !BB.sim.S.events.length); i++) { await S(() => { BB.sim.S.events = []; BB.setSpeed(3); }); await p.waitForTimeout(100); } await p.waitForSelector('[data-act=start]'); };
    await p.click('[data-pickstart=stand]'); await p.click('[data-ev=open1]'); await p.waitForSelector('#sm-batch');
    for (const q of ['#board', '#isles', '#hp', '[data-open=deals]', '[data-open=money]', '[data-open=people]', '[data-open=company]', '#sm-price', '[data-sgear]', '[data-talkto]']) assert(!await vis(q), q + ' is not there yet'); assert.match(await text('#goal'), /guess how many cups/);
    await p.fill('#sm-batch', '20'); assert.equal(await S(() => BB.sim.S.shops[0].batch), 20); assert.match(await text('#sm-c'), /₱460/);
    await p.click('[data-act=start]'); await p.waitForFunction(() => BB.sim.T.shops.stand && BB.sim.T.shops.stand.open); assert(Math.abs(await S(() => -BB.sim.today().supplies) - 460) < 10, 'costs what it said'); await p.waitForFunction(() => { const m = BB.sim.moment(); return m && m.k === 'topped'; }, null, { timeout: 25000 }); await p.waitForSelector('#moment:not([hidden])'); const c = await S(() => BB.sim.S.cash), n = await S(() => BB.sim.T.shops.stand.stock); await p.click('#moment'); assert(await S(() => BB.sim.T.shops.stand.stock) > n - 5); assert(await S(() => BB.sim.S.cash) < c + 200);
    await night(); assert.match(await text('#panel'), /star|★/); assert(await vis('.memo'));
    await S(() => { while (BB.sim.S.guide.at < 3) BB.sim.nextStep(); BB.refresh(); }); assert(await vis('#sm-price') && await vis('[data-sgear]') && await vis('[data-talkto]') && await vis('#hp'));
    await p.click('[data-talkto]'); await p.click('[data-ask=till]'); await p.click('[data-ask=busy]'); assert(!await vis('[data-ask]')); await p.click('[data-ev=hire1]'); await p.waitForSelector('[data-open=people]'); assert(await vis('#tomorrow')); assert.equal(await S(() => Object.keys(BB.sim.S.staff).length), 1);
    await S(() => { while (BB.sim.learning()) BB.sim.nextStep(); BB.refresh(); }); assert(await vis('[data-open=deals]')); await p.click('[data-act=start]');
  },
  async 'opening the second shop is a day to remember'(p) {
    const text = async q => (await p.textContent(q)).replace(/\s+/g, ' '), S = f => p.evaluate(f); await start(p); await p.click('[data-act=hintoff]'); await p.click('[data-speed="-1"]');
    await S(() => { const g = BB.sim, S = g.S; S.cash = 50000; S.day = 2; g.hire(S.pool[0].id, 'stand'); S.deals.bakery = { state: 'signed', steps: { lot: 1, supply: 1, permit: 1 }, terms: g.termsOf('bakery'), build: 0, paid: true, met: 3 }; BB.refresh(); });
    await p.click('[data-open=deals]'); await p.click('[data-openshop=bakery]'); await p.waitForSelector('#nm'); await p.click('[data-nm]'); await p.click('[data-way=taste]'); await p.fill('#nm', 'Bread & <i>Co'); await p.click('[data-ev=named]'); assert.equal(await S(() => BB.sim.shop('bakery').name), 'Bread & <i>Co');
    const until = async q => { for (let i = 0; i < 90 && !await p.$(q); i++) { await S(() => { const g = BB.sim; if (g.S.events[0] && !['ribbon', 'opened'].includes(g.S.events[0].type)) g.S.events.shift(); else if (g.S.evening && !g.S.events.length) g.goOn(); else if (!g.S.events.length) BB.setSpeed(3); }); await p.waitForTimeout(80); } await p.waitForSelector(q); };
    await until('[data-ev=cut]'); assert.match(await text('#modal'), /Bread & <i>Co/); await p.click('[data-ev=cut]'); await p.waitForFunction(() => document.getElementById('modal').hidden); await p.waitForFunction(() => /Bread & <i>Co₱\d/.test(document.getElementById('few').textContent.replace(/\s+/g, '')) || /Bread/.test(document.getElementById('few').textContent)); assert(await p.isVisible('#few'));
    await until('.duo .new'); assert.match(await text('#modal'), /Two shops sold ₱/); await p.click('[data-ev=ok]'); await p.waitForSelector('#panel .duo');
  },
  async 'two shops keep the guessing evening'(p) {
    const text = async q => (await p.textContent(q)).replace(/\s+/g, ' '), S = f => p.evaluate(f); await p.click('[data-pickstart=stand]'); await p.click('[data-ev=open1]');
    await S(() => { const g = BB.sim, S = g.S; S.cash = 50000; while (g.learning()) g.nextStep(); S.stop = 'day'; g.hire(S.pool[0].id, 'stand'); S.deals.canteen = { state: 'signed', steps: { lot: 1, supply: 1, permit: 1 }, terms: g.termsOf('canteen'), build: 0, paid: true, met: 3 }; S.events = [{ type: 'ready', id: 'canteen' }]; BB.refresh(); });
    await p.click('[data-ev=openit]'); await p.waitForSelector('#nm-batch'); const n = +await p.inputValue('#nm-batch'); await p.click('[data-way=band]'); assert(+await p.inputValue('#nm-batch') > n, 'the advice follows the crowd');
    await p.fill('#nm', 'Barkada'); await p.click('[data-ev=named]'); assert.equal(await S(() => BB.sim.shop('canteen').auto), false);
    await S(() => { const g = BB.sim, k = g.shop('canteen').party.day; for (let i = 0; i < 9e4 && !(g.S.evening && g.S.day >= k); i++) { if (g.S.events.length) g.S.events.shift(); if (g.S.evening) g.goOn(); g.tick(.05); } g.S.events = []; }); await p.waitForSelector('#panel .each');
    assert.match(await text('#panel'), /from 2 shops.*Barkada.*Tomorrow/); assert.equal(await p.locator('#panel .each .three').count(), 2); assert(await p.isVisible('#sm-batch-canteen'));
    await p.fill('#sm-batch-canteen', '120'); assert.equal(await S(() => BB.sim.shop('canteen').batch), 120); assert.notEqual(await S(() => BB.sim.shop('stand').batch), 120); await p.click('[data-auto="1:canteen"]'); assert.equal(await S(() => BB.sim.shop('canteen').auto), true);
  },
  async 'interviews, free days and leave'(p) {
    const text = async q => (await p.textContent(q)).replace(/\s+/g, ' '), S = f => p.evaluate(f); await start(p); await p.click('[data-act=hintoff]'); await p.click('[data-speed="-1"]'); await p.click('[data-open=people]');
    await p.click('[data-talkto]'); await p.click('[data-ask=learn]'); await p.click('[data-ev=ok]'); await p.waitForFunction(() => /Look at your notes/.test(document.getElementById('panel').textContent)); await p.click('[data-hire]'); assert.match(await text('#panel'), /Free on \w+days/);
    const was = await S(() => Object.values(BB.sim.S.staff)[0].wd); await p.selectOption('[data-wd]', String((was + 2) % 7)); assert.equal(await S(() => Object.values(BB.sim.S.staff)[0].wd), (was + 2) % 7);
    await S(() => { const g = BB.sim, q = Object.values(g.S.staff)[0]; g.S.cash = 9000; g.S.events.push({ type: 'leave', id: q.id, why: 'My mother is sick.', n: 2, from: g.S.day + 2, hard: true }); }); await p.waitForSelector('[data-ev=l2]'); assert.match(await text('#modal'), /asks for 2 days off/); await p.click('[data-ev=l2]'); assert.match(await text('#panel'), /Off from/);
  },
  async 'owners: offers, listing, rescue, abroad and the end'(p) {
    await start(p); await p.click('[data-act=hintoff]'); await p.click('[data-speed="-1"]');
    await p.evaluate(() => { const g = BB.sim, S = g.S; S.cash = 9e7; S.ch = 4; S.records = 3; for (const id of Object.keys(DATA.DEALS).slice(0, 21)) { S.deals[id] = { state: 'signed', steps: { lot: 1, supply: 1, permit: 1 }, terms: g.termsOf(id), build: 0, paid: true, met: 3 }; g.openNow(id); } for (const s of S.shops) s.weeks = [70000, 70000, 80000, 90000]; for (let d = 2; d < 30; d++) S.ledger.push({ day: d, sales: 3e5, wages: -2e4, supplies: -1e5 }); S.day = 30; S.quarters = [4e6, 5e6, 6e6]; S.office = {}; for (const k of ['accountant', 'auditor']) S.office[k] = Object.assign(g.applicant(), { role: k }); S.events = []; BB.refresh(); });
    const ev = e => p.evaluate(e => { BB.sim.S.events.push(e); }, e), card = t => p.waitForFunction(t => !document.getElementById('modal').hidden && document.getElementById('modal').textContent.includes(t), t), S = f => p.evaluate(f);
    await p.click('[data-open=company]'); await p.click('[data-part=own]'); await p.click('[data-shopsale=canteen]'); await p.click('[data-shopsell=canteen]'); assert(await S(() => BB.sim.shop('canteen').sale > 30));
    await p.click('[data-act=list]'); assert.equal(await S(() => BB.sim.S.errands.filter(e => /^road/.test(e.id)).length), 3); await ev({ type: 'ipo' }); await card('go on sale today'); await p.click('[data-ev=ipo2]'); assert.equal(await S(() => Math.round(BB.sim.S.own * 100)), 60); assert.match(await p.textContent('#panel'), /Share price/);
    await ev({ type: 'results', got: 5e6, want: 6e6, beat: false }); await card('Less than they expected'); await p.click('[data-ev=q25]'); assert(await S(() => BB.sim.S.purse > 0 && BB.sim.S.pub.miss === 1));
    await p.click('[data-act=putin]'); await p.click('[data-act=putin]'); await p.click('[data-part=far]'); await p.click('[data-trip=sg]'); assert(await S(() => Object.values(BB.sim.S.plan).filter(x => /^trip/.test(x.id)).length === 3)); await S(() => { BB.sim.landed('sg'); }); await card('Three days in Singapore'); await p.click('[data-ev=far]'); await p.click('[data-far="sg:local"]'); await p.click('[data-far="sg:local"]'); assert(await S(() => !!BB.sim.S.abroad.sg));
    await ev({ type: 'client', id: 'canteen', name: 'Test <b>x</b>', amt: 5000 }); await card('Test <b>x</b>'); await p.click('[data-ev=big1]'); await p.click('[data-part=risk]'); await p.click('[data-act=stopbig]'); assert(await S(() => BB.sim.S.big.stop));
    await p.click('[data-open=money]'); await p.click('[data-loan=firm]'); await p.click('[data-loan=firm]'); assert(await S(() => BB.sim.S.loans.some(l => l.kind === 'firm'))); await ev({ type: 'due', kind: 'firm', likes: true }); await card('The year is over'); await p.click('[data-ev=duerenew]');
    await S(() => { BB.sim.S.cash = -5e6; BB.sim.fall(); }); await card('Three doors'); await p.click('[data-ev=res1]'); assert(await S(() => !!BB.sim.S.shield && BB.sim.S.cash === 0));
    await ev({ type: 'takeover', a: 2e8, b: 1.8e8, found: 1 }); await card('Two offers'); await p.click('[data-ev=exB]'); assert(await S(() => !BB.sim.S.ended), 'asks first'); await p.click('[data-ev=exB]'); await card('You sold it'); await p.click('[data-ev=again]'); await card('What you built before');
  },
  async 'partners: check first, find something, sign, run, sue'(p) {
    await p.evaluate(() => { const g = BB.sim, S = g.S; S.day = 70; S.cash = 90000; S.deals.bakery.state = 'open'; g.stranger('bakery'); S.deals.bakery.nat = 'runs'; S.deals.bakery.met = 2; S.deals.bakery.until = 85; S.deals.bakery.next = 71; S.events = [{ type: 'terms', id: 'bakery' }]; });
    await p.waitForSelector('[data-ev=think]'); assert.equal(await p.evaluate(() => document.getElementById('modal').scrollTop), 0); await p.click('[data-ev=think]'); await p.click('[data-vet="last:bakery"]'); assert(await p.evaluate(() => Object.values(BB.sim.S.plan).some(x => x.id === 'vet-last-bakery')));
    await p.click('[data-talk=bakery]'); assert.equal(await p.locator('#modal .btns .btn:visible').count() <= 3, true, 'three buttons, the rest behind a fold'); await p.click('#modal details:has([data-ev=signs]) summary'); await p.click('[data-ev=signs]'); await p.evaluate(() => { const g = BB.sim; g.startBuild('bakery'); g.S.day += 6; g.S.events = []; g.fleeing(); }); await p.waitForSelector('[data-ev=suew]'); await p.click('[data-ev=suew]'); assert.equal(await p.evaluate(() => BB.sim.S.case.role), 'partner');
    await p.click('[data-open=deals]').catch(() => {}); if (!await p.isVisible('[data-fill=bakery]')) await p.click('[data-open=deals]'); await p.click('[data-fill=bakery]'); assert(!await p.evaluate(() => BB.sim.S.deals.bakery.hole));
  },
  async 'security, rubbish and break-ins'(p) {
    await p.evaluate(() => { const S = BB.sim.S; S.day = 70; S.cash = 90000; S.events = [{ type: 'thieves', id: 'stand', cash: 2000, goods: 0, dmg: 500, paid: 0 }, { type: 'heat', dist: 'old' }, { type: 'rubbish' }, { type: 'river', fine: 5000 }]; S.heat = { dist: 'old', until: 91 }; });
    await p.click('[data-ev=cam1]'); assert(await p.evaluate(() => BB.sim.S.shops[0].cam)); await p.click('[data-ev=ok]'); await p.click('[data-ev=heat1]'); assert.equal(await p.evaluate(() => BB.sim.S.shops[0].watch), 91); await p.click('[data-ev=rub1]'); assert.equal(await p.evaluate(() => BB.sim.S.rub), 1); await p.click('[data-ev=ok]');
    await p.click('[data-open=company]'); await p.click('[data-part=safe]'); await p.click('[data-guard="stand:1"]'); assert(await p.evaluate(() => BB.sim.S.shops[0].guard)); await p.click('[data-guard="stand:0"]'); await p.click('[data-part=care]'); await p.click('[data-rub="0"]'); assert.equal(await p.evaluate(() => BB.sim.S.rub), 0);
  },
  async 'research, team and records'(p) {
    await start(p); await p.click('[data-act=hintoff]'); await p.click('[data-speed="-1"]'); await p.evaluate(() => { BB.sim.S.cash = 90000; }); await p.click('[data-open=shops]'); assert.match(await p.textContent('#fc'), /maybe/);
    await p.click('[data-sub=study]'); await p.click('[data-study=ask]'); await p.click('[data-study=rivals]'); assert.equal(await p.evaluate(() => BB.sim.S.plan[2].k), 'errand'); await p.click('[data-study=survey]'); await p.evaluate(() => { BB.sim.shop('stand').polling = 0; BB.sim.learn(BB.sim.shop('stand'), 'survey'); }); await p.click('[data-sub=log]'); await p.click('[data-sub=price]'); assert.doesNotMatch(await p.textContent('#fc'), /maybe/);
    const best = await p.evaluate(() => BB.sim.shop('stand').know.survey.best); await p.click('.sub [data-sub=study]'); if (await p.isVisible('[data-price]')) await p.click('[data-price]'); assert.equal(await p.evaluate(() => BB.sim.shop('stand').price), best === 45 ? 45 : best);
    await p.click('[data-open=people]'); await p.evaluate(() => document.querySelectorAll('details.more').forEach(d => d.open = true)); await p.click('[data-role=marketing]'); assert.match(await p.textContent('#panel'), /You would lose/); await p.click('[data-offin=marketing]'); assert(await p.evaluate(() => !!BB.sim.S.office.marketing));
    await p.click('[data-open=book]'); await p.click('[data-buy="rec:"]'); await p.click('[data-buy="rec:"]'); await p.click('[data-buy="rec:"]'); assert.equal(await p.evaluate(() => BB.sim.S.records), 3);
    await p.click('[data-open=deals]'); await p.click('[data-seek=laundry]'); assert(await p.evaluate(() => BB.sim.S.deals.laundry.sought));
  },
};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const names = Object.keys(T).filter(n => n.includes(process.argv[2] || '')), next = async () => { const n = names.shift(); if (!n) return; const cx = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await cx.newPage(), er = []; p.setDefaultTimeout(5000); p.on('pageerror', e => er.push(e.message)); try { await p.goto(path); await p.waitForTimeout(300); await T[n](p); if (er.length) throw new Error(er.join('; ')); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + String(e.message).slice(0, 500) + (er.length ? '\n     page: ' + er.join('; ') : '')); } await cx.close(); return next(); }; // two at a time: more than that and the pages starve each other
  await Promise.all([next(), next()]);
  await b.close(); process.exit(bad ? 1 : 0);
})();
