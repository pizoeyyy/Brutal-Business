// Everything on top of the town: week board, panels, events, saving.
{
  const D = DATA, $ = id => document.getElementById(id), KEY = 'brutal-business-1';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Math.round(Math.abs(n)).toLocaleString('en-US'), peso = n => (Math.round(n) < 0 ? '−' : '') + '₱' + num(n), sgn = n => (Math.round(n) < 0 ? '−' : '+') + '₱' + num(n);
  const DAYS = D.DOW, dn = d => DAYS[(d - 1) % 7], tname = id => D.TYPES[id].name, low = s => s[0].toLowerCase() + s.slice(1);
  let sim, view, speed = 0, paused = false, sel = 0, open = null, tab = 'stand', lastEvent = null, seenFeed = 0, dayShown = 0, confirmNew = false, offerAt = 0, habit = false;
  const pace = [1, 3, 8, 40];

  // ---- saving ----------------------------------------------------------
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sim.S)); } catch (e) {} };
  const good = s => s && s.v === 1 && Array.isArray(s.shops) && s.shops.length && s.shops.every(x => D.TYPES[x.type] && x.id === x.type) && isFinite(s.cash) && isFinite(s.day) && s.staff && s.deals && Array.isArray(s.events);
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return good(s) ? s : null; } catch (e) { return null; } };
  function boot(state) {
    sim = new Sim(state); sim.onSave = save; sel = 0; lastEvent = null; dayShown = 0; seenFeed = sim.S.feed.length ? sim.S.feed[0].id : 0; $('toasts').textContent = '';
    if (view) { view.sim = sim; view.owner = null; view.cache.clear(); } else view = new View($('town'), sim);
    tab = 'stand'; panel(null); refresh(true);
  }

  // ---- little drawings -------------------------------------------------
  const ic = (p, s = 26) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const I = { shop: '<path d="M3 9l2-5h14l2 5M4 9v11h16V9M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0M9 20v-6h6v6"/>', people: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-5 3-7 7-7s7 2 7 7M16 4.5a4 4 0 010 7M18 14.500c3 .8 4 3 4 6.500"/>', deal: '<path d="M5 3h4l2 5-2.500 2a12 12 0 005.500 5.500l2-2.500 5 2v4a2 2 0 01-2 2A17 17 0 013 5a2 2 0 012-2"/>', money: '<rect x="2" y="6" width="20" height="13" rx="3"/><circle cx="12" cy="12.500" r="3"/>', more: '<path d="M4 6h16M4 12h16M4 18h16"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', sun: '<circle cx="12" cy="12" r="4.500" fill="#f0a500" stroke="#b36b00"/><path stroke="#b36b00" d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M5 19l1.400-1.400M17.600 6.400L19 5"/>', cloud: '<path fill="#fff" stroke="#5b628a" d="M7 18h10a4 4 0 000-8 6 6 0 00-11-1 4.500 4.500 0 001 9z"/>', rain: '<path fill="#fff" stroke="#2c5fb0" d="M7 14h10a4 4 0 000-8 5.500 5.500 0 00-10.500-1A4.500 4.500 0 007 14z"/><path stroke="#2c5fb0" d="M8 18l-1 3M12.500 18l-1 3M17 18l-1 3"/>', done: '<circle cx="12" cy="12" r="10" fill="#1d8050" stroke="none"/><path stroke="#fff" d="M7 12.500l3.500 3.500 6.500-7.500"/>', todo: '<circle cx="12" cy="12" r="9" stroke="#8a90b0"/>', pin: '<path d="M12 22s7-7.500 7-12.500a7 7 0 00-14 0C5 14.500 12 22 12 22z" fill="#d92f3f" stroke="none"/><circle cx="12" cy="9.500" r="2.600" fill="#fff" stroke="none"/>' };
  const MP = 'M30 4a13 13 0 019 22q18 2 19 12 0 7-12 6l10 30q1 6-6 6H38l-8-14-8 14H10q-7 0-6-6l10-30q-12 1-12-6 1-10 19-12a13 13 0 019-22Z';
  const meeple = `<svg class="m" aria-hidden="true" width="34" height="50" viewBox="0 0 62 88"><path d="${MP}" fill="#8e1626" transform="translate(3 4)"/><path d="${MP}" fill="#e8343f"/><path d="M22 14q3-7 9-7" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".6"/></svg>`;
  function face(look, bg, mood = 0, size = 62) { // look: [shirt, skin, hair, style]
    const [shirt, skin, hair, st] = look.map(c => /^#[0-9a-f]{6}$|^(cap|bun|long|short)$/.test(c) ? c : '#888888'), m = mood > 0 ? 'M40 49q10 12 20 0' : mood < 0 ? 'M42 55q8-8 16 0' : 'M42 52h16';
    return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/>${st === 'long' ? `<path d="M22 78Q14 12 50 12t28 66z" fill="${hair}"/>` : ''}<path d="M14 100q2-30 27-33h18q25 3 27 33z" fill="${shirt}"/><rect x="42" y="56" width="16" height="17" fill="${skin}"/><circle cx="50" cy="40" r="25" fill="${skin}"/>${st === 'bun' ? `<circle cx="50" cy="9" r="9" fill="${hair}"/>` : ''}<path d="M24 42Q20 12 50 12t26 30q-4-15-26-16-20 1-26 16z" fill="${st === 'cap' ? '#4a2333' : hair}"/>${st === 'cap' ? `<path d="M25 33q0-23 25-23t25 23zM50 28h38q0 7-8 7H50z" fill="${hair}"/>` : ''}<circle cx="41" cy="42" r="3" fill="#2b1b2e"/><circle cx="59" cy="42" r="3" fill="#2b1b2e"/><path d="${m}" stroke="#2b1b2e" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  }
  const dealFace = (id, mood, size) => { const l = D.DEALS[id].look; return face([l[0], l[1], l[2], l[3]], '#dfe6fb', mood, size); };
  const pface = (p, mood, size) => face([p.look[0], p.look[1], p.look[2], p.look[3]], '#dfe6fb', mood, size);
  const stars = n => `<span class="stars" role="img" aria-label="${n} of 5 stars">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;

  // ---- HUD -------------------------------------------------------------
  function goal() {
    const S = sim.S, n = S.shops.length, t = (a, b) => ({ text: a, tip: b });
    if (S.won) return t('You took the week off', 'The town runs without you. Keep playing as long as you like.');
    if (!S.firstRest && S.day < 9) return t('Next: rest before you burn out', 'Tap a day on the board, then Rest at home. Rainy days sell badly, so they make good rest days.');
    if (!Object.keys(S.staff).length && n === 1) return t('Next: hire someone', 'A hire costs money before it helps. Work beside them for about a week before you leave them alone.');
    if (n === 1) return t('Next: open a second business', 'Wait for a call, then meet the person. Each deal takes several meetings.');
    if (n < 4) return t(`Next: run four businesses (${n} now)`, 'Every new shop needs people you trust. Check who the bad reviews belong to.');
    return t(`Goal: a week off that pays (${S.free} of 7)`, 'Plan a whole week of rest. If the shops make money without you, you have built a real business.');
  }
  const badge = () => ({ people: 0, deals: Object.entries(sim.S.deals).filter(([id, d]) => d.state === 'signed' && (!d.paid ? sim.S.cash >= sim.ownCost(id) : !d.build)).length });
  function hud() {
    const S = sim.S; $('cash').textContent = peso(S.cash); $('cash').className = S.cash < 0 ? 'neg' : ''; $('hp').querySelector('b').style.width = S.health + '%'; $('hp').setAttribute('aria-label', 'Health ' + Math.round(S.health) + ' of 100');
    const g = goal(); if ($('goal').textContent !== g.text) $('goal').textContent = g.text;
    const bar = document.querySelector('.day.now .bar'); if (bar) bar.style.width = (S.phase === 'day' ? S.t / Sim.DAY * 100 : 100) + '%';
    if (dayShown !== S.day + S.phase) { dayShown = S.day + S.phase; if (S.act && S.act.k === 'rest') S.firstRest = true; if (sel && sel <= S.day) sel = 0; board(); if (open) panel(open, true); menu(); }
    live();
  }
  function menu() {
    const b = badge(); $('menu').innerHTML = [['shops', 'Shops', I.shop], ['people', 'People', I.people], ['deals', 'Deals', I.deal], ['money', 'Money', I.money], ['more', 'More', I.more]].map(([k, n, p]) => `<button type="button" data-open="${k}" aria-pressed="${open === k}">${ic(p)}${n}${b[k] ? `<span>${b[k]}</span>` : ''}</button>`).join('');
  }
  function speeds() { $('speed').innerHTML = [['Pause', -1, '<path fill="currentColor" d="M7 5v14M17 5v14" stroke-width="4"/>'], ['Play', 0, '<path fill="currentColor" d="M7 5l12 7-12 7z"/>'], ['Fast', 2, '<path fill="currentColor" d="M3 6l9 6-9 6zM12 6l9 6-9 6z"/>'], ['Skip', 3, '<path fill="currentColor" d="M4 5l11 7-11 7zM19 5v14"/>']].map(([n, i, p]) => `<button type="button" data-speed="${i}" aria-label="${{ Pause: 'Pause', Play: 'Normal speed', Fast: 'Fast forward', Skip: 'Skip ahead until something needs you' }[n]}" aria-pressed="${i < 0 ? paused : !paused && speed === i}"><span style="display:grid;justify-items:center">${ic(p, 20)}${n}</span></button>`).join(''); }
  function board() {
    const S = sim.S; let h = '';
    for (let i = 0; i < 7; i++) {
      const d = S.day + i, now = !i, a = now && S.act ? S.act : sim.planFor(d), set = now || S.plan[d], b = sim.actions(d).find(x => x.k === a.k && x.id === a.id && x.st === a.st), wx = sim.forecast(d);
      const lab = a.k === 'shop' ? (a.id === 'stand' ? 'Stand' : tname(a.id).split(' ')[0]) : a.k === 'rest' ? (a.sick ? 'Sick' : 'Rest') : a.k === 'meet' ? D.DEALS[a.id].who.split(' ').pop() : a.k === 'bank' ? 'Bank' : { lot: 'Lot', supply: 'Supplier', permit: 'Permit' }[a.st];
      h += `<button type="button" class="day ${a.k} ${now ? 'now' : ''} ${set ? '' : 'free'} ${sel === d ? 'sel' : ''}" data-day="${now ? 0 : d}" aria-label="${dn(d)}, ${{ sun: 'hot', cloud: 'cloudy', rain: 'rain' }[wx]}${i > 1 ? ' likely' : ''}: ${esc(b ? b.label : lab)}${now ? ', today' : ''}"><em>${now ? 'Today' : dn(d)}${ic(I[wx], 20)}</em>${meeple}<small>${esc(lab)}</small>${now ? '<span class="bar"></span>' : ''}</button>`;
    }
    $('board').innerHTML = h; chooser(); pins();
  }
  function chooser() {
    const c = $('choose'); if (!sel) { c.hidden = true; return; } c.hidden = false;
    c.innerHTML = `<h3><span>${dn(sel)}: where will you be?</span><button type="button" class="x" data-act="unsel" aria-label="Close">${ic(I.close)}</button></h3><div class="opts">${sim.actions(sel).map((a, i) => `<button type="button" class="opt ${a.k}" data-pick="${i}">${esc(a.label)}</button>`).join('')}</div><label class="chk"><input id="f-habit" type="checkbox" ${habit ? 'checked' : ''}>Keep doing this on every free day (shops and rest)</label>`;
  }
  let pinList = [];
  function pins() { // the same choices, standing in the town
    const day = sel || sim.nextFree(), seen = {}; pinList = !day ? [] : sim.actions(day).filter(a => sel || a.k === 'meet' || a.k === 'step' || a.k === 'bank').map(a => { const L = D.LOTS[a.lot] || D.PLACES[a.place], k = a.lot || a.place; seen[k] = (seen[k] || 0) + 1; return { a, x: L.x + L.w / 2, y: L.y + L.d / 2, up: 120 + (seen[k] - 1) * 34, day }; });
    $('pins').innerHTML = pinList.map((p, i) => `<button type="button" class="pin ${sel ? 'sel' : ''}" data-pin="${i}">${ic(I.pin, 26)}${esc(p.a.k === 'shop' ? tname(p.a.id) : p.a.label.replace(/ for the .*/, ''))}</button>`).join(''); [...$('pins').children].forEach((e, i) => pinList[i].el = e);
  }
  function placePins() { for (const p of pinList) { const s = view.toScreen(p.x, p.y, 0); if (!p.w) p.w = p.el.offsetWidth; const x = Math.round(s[0] - p.w / 2), y = Math.round(s[1] - (p.up * Math.max(.75, view.cam.z)) - 40); p.el.style.transform = `translate(${x}px,${y}px)`; } }
  function plan(day, a) { if (!sim.assign(day, a)) return; const h = habit && (a.k === 'shop' || a.k === 'rest'); if (h) { sim.S.habit = { k: a.k, id: a.id }; for (const d in sim.S.plan) if (+d > day && (sim.S.plan[d].k === 'shop' || sim.S.plan[d].k === 'rest')) delete sim.S.plan[d]; } habit = false; sel = 0; toast(h ? `From ${dn(day)}: ${low(a.label)}` : `${dn(day)}: ${low(a.label)}`, 'info'); Sound.ding(); board(); save2(); }
  const save2 = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.day === sim.S.day) { s.plan = sim.S.plan; s.habit = sim.S.habit; localStorage.setItem(KEY, JSON.stringify(s)); } } catch (e) {} };
  function toast(text, kind) { const e = document.createElement('div'); e.className = 'toast ' + (kind || ''); e.textContent = text; $('toasts').append(e); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => e.remove(), 6000); }

  // ---- panels ----------------------------------------------------------
  function panel(k, keep) {
    const was = $('panel').scrollTop; open = k; $('panel').hidden = !k; menu(); if (!k) return;
    const t = { shops: 'Shops', people: 'People', deals: 'Deals', money: 'Money', more: 'More' }[k];
    $('panel').innerHTML = `<div class="top"><h2>${t}</h2><button type="button" class="x" data-act="close" aria-label="Close panel">${ic(I.close)}</button></div>` + { shops: shopsP, people: peopleP, deals: dealsP, money: moneyP, more: moreP }[k](); $('panel').scrollTop = keep ? was : 0; live();
  }
  function bars(rows) { const top = Math.max(1, ...rows.map(r => Math.abs(r.v))); return `<div class="bars" role="img" aria-label="${esc(rows.map(r => r.l + ' ' + peso(r.v)).join(', '))}">${rows.map(r => `<div class="${r.v < 0 ? 'neg' : ''}" style="height:${Math.max(2, Math.abs(r.v) / top * 100)}%;background:${r.c}"></div>`).join('')}</div>`; }
  function shopsP() {
    const S = sim.S, s = sim.shop(tab) || S.shops[0]; tab = s.id; const t = D.TYPES[s.type], h = s.hist.slice(-7), up = t.up[s.level], miss = Object.keys(s.missing);
    const who = x => !x.open ? 'Shut' : x.owner ? 'You' : x.who[0] || '';
    return (S.shops.length > 1 ? `<div class="tabs">${S.shops.map(x => `<button type="button" data-tab="${x.id}" aria-pressed="${x.id === tab}">${tname(x.type).split(' ')[0]}</button>`).join('')}</div>` : '') +
      `<h3>${t.name}</h3><div class="kv" style="margin-top:8px"><div><b id="lv-sold"></b>served today</div><div><b id="lv-lost"></b>walked away</div><div><b id="lv-left"></b>${t.stock ? t.item + 's left' : 'taken today'}</div></div>
      <div class="sec"><div class="row"><h3>Price per ${t.item}</h3><b class="big" id="lv-price">₱${s.price}</b></div><input id="f-price" type="range" min="${t.min}" max="${t.max}" step="${t.price > 200 ? 10 : 1}" value="${s.price}" aria-label="Price per ${t.item}"><p class="dim">Most places here charge ₱${t.price}. Each one costs you ₱${Math.round(sim.unitCost(s))}.</p></div>
      ${t.stock ? `<div class="sec"><div class="row"><h3>Make each morning</h3><b class="big" id="lv-batch">${s.batch}</b></div><label class="chk"><input id="f-auto" type="checkbox" ${s.auto ? 'checked' : ''}>Guess from weather and past sales</label><input id="f-batch" type="range" min="10" max="${Math.round(t.demand * 3.2)}" value="${s.batch}" ${s.auto ? 'disabled' : ''} aria-label="How many to make"><p class="dim">Leftovers are thrown away at night.</p></div>` : ''}
      ${h.length ? `<div class="sec"><h3>Sales, and who ran it</h3>${bars(h.map(x => ({ v: x.rev, c: x.owner ? '#e8343f' : '#3f7be8', l: dn(x.day) + ' ' + who(x) })))}<div class="axis">${h.map(x => `<span>${dn(x.day)}<br>${esc(who(x))}</span>`).join('')}</div>${s.hist.slice(-1).map(x => `<p class="dim">Yesterday: ${x.sold} served, ${x.lost} walked away, ${sgn(x.profit)} after costs.${S.records && x.short ? ` <span class="badt">Till short by ₱${num(x.short)}.</span>` : ''}</p>`).join('')}</div>` : ''}
      <div class="sec"><h3>What customers say</h3>${s.reviews.slice(0, 4).map(r => `<div class="rev">${stars(r.stars)} <span class="dim">${dn(r.day)}</span><br>${esc(r.text)}</div>`).join('') || '<p class="dim">No reviews yet.</p>'}</div>
      ${s.creditDays ? `<div class="sec"><div class="row"><h3>Owed to you</h3><b>${peso(s.owed)}</b></div><p class="dim">Paid on day ${s.payDay} (${dn(s.payDay)}). You still pay staff and supplies until then.</p></div>` : ''}
      ${miss.length ? `<div class="sec"><h3>Problems from opening early</h3>${miss.filter(m => m !== 'fitout').map(m => `<p class="badt">${D.STEPS[m].bad} <span class="dim">Send yourself on the week board to fix it.</span></p>`).join('')}${s.missing.fitout ? `<p class="badt">The building was never finished. Customers notice.</p><button type="button" class="btn" data-act="fit" ${S.cash < D.DEALS[s.id].cost * .12 ? 'disabled' : ''}>Finish it for ₱${num(D.DEALS[s.id].cost * .12)}</button>` : ''}</div>` : ''}
      ${up ? `<div class="sec"><h3>${['Bigger sign and faster tools', 'Full renovation'][s.level]}</h3><p class="dim">More people notice you, and each order is quicker.</p><button type="button" class="btn" data-act="up" ${S.cash < up ? 'disabled' : ''}>Upgrade for ₱${num(up)}</button></div>` : ''}`;
  }
  function person(p, mine) {
    const S = sim.S, w = sim.where(p.id), al = p.alone + p.beside;
    return `<div class="pc">${pface(p, 1)}<div><h3>${esc(p.name)}</h3><p class="dim">${esc(p.note)}</p></div><p class="dim">₱${p.wage} a day${p.quit ? '. <span class="badt">Leaving soon</span>' : ''}</p><div class="full">${mine ? `<div class="kv"><div><b>${p.beside}</b>days with a guide</div><div><b>${p.alone}</b>days alone</div><div><b>${al ? peso(p.sales / al) : '–'}</b>sales a day</div></div>${S.records ? `<p class="dim">Till short on their shifts: <span class="${p.short ? 'badt' : ''}">₱${num(p.short)}</span></p>` : '<p class="dim">You keep no records, so missing cash goes unnoticed.</p>'}${S.shops.length > 1 ? `<select id="mv-${p.id}" data-move="${p.id}" aria-label="Where ${esc(p.name)} works">${S.shops.map(s => `<option value="${s.id}" ${s === w ? 'selected' : ''} ${s !== w && s.staff.length >= D.TYPES[s.type].slots ? 'disabled' : ''}>${tname(s.type)}${s !== w && s.staff.length >= D.TYPES[s.type].slots ? ' (full)' : ''}</option>`).join('')}</select>` : ''}<div class="btns"><button type="button" class="btn soft" data-raise="${p.id}">Raise to ₱${p.wage + 40}</button><button type="button" class="btn soft" data-fire="${p.id}">Let go</button></div>`
      : `<div class="btns">${S.shops.map(s => { const f = s.staff.length >= D.TYPES[s.type].slots; return `<button type="button" class="btn go" data-hire="${p.id}" data-at="${s.id}" ${f ? 'disabled' : ''}>${S.shops.length > 1 ? tname(s.type).split(' ')[0] + (f ? ' is full' : '') : f ? 'The stand is full' : 'Hire'}</button>`; }).join('')}</div>`}</div></div>`;
  }
  function peopleP() {
    const S = sim.S, mine = Object.values(S.staff); return `${mine.length ? `<div style="display:grid;gap:10px">${mine.map(p => person(p, true)).join('')}</div>` : '<p class="dim">You work alone. When you leave, the stand closes.</p>'}
      <div class="sec"><h3>Looking for work</h3><p class="dim">New people ask every week. You only learn what they are like by working with them.</p>${S.pool.map(p => person(p, false)).join('') || '<p class="dim">Nobody right now.</p>'}</div>`;
  }
  function dealsP() {
    const S = sim.S; let h = '';
    for (const id in D.DEALS) {
      const d = S.deals[id], def = D.DEALS[id]; if (d.state === 'hidden') continue;
      h += `<div class="pc" style="margin-bottom:10px">${dealFace(id, 1)}<div><h3>${tname(id)}</h3><p class="dim">with ${def.who}</p></div><p></p><div class="full">`;
      if (d.state === 'open') h += `<p>Meeting ${d.met + 1} of ${def.meets}. Go between ${dn(Math.max(d.next, S.day + 1))} and ${dn(d.until)} (day ${d.until}).</p>${d.met ? `<div class="slip">${def.facts.slice(0, d.met).map(f => `<span>${f}</span>`).join('')}</div>` : ''}<button type="button" class="btn" data-goto="${def.place}">Show on map</button>`;
      if (d.state === 'signed') {
        const c = sim.ownCost(id), left = 3 - Object.keys(d.steps).length, n = left + (d.build > 0 ? 1 : 0);
        h += `<p class="dim">${d.terms.better ? def.better : def.terms}</p>${Object.keys(D.STEPS).map(st => `<div class="stepl">${ic(d.steps[st] ? I.done : I.todo, 24)}${D.STEPS[st].label}${!d.steps[st] && sim.planned('step', id, 0, st) ? ` <span class="dim">on ${dn(sim.planned('step', id, 0, st))}</span>` : ''}</div>`).join('')}<div class="stepl">${ic(d.paid && !d.build ? I.done : I.todo, 24)}${d.paid ? d.build ? `Building, ${d.build} day${d.build > 1 ? 's' : ''} left` : 'Built' : `Build it (${def.build} days)`}</div>${d.paid && d.build ? `<div class="meter"><i style="width:${100 - d.build / def.build * 100}%"></i></div>` : ''}`;
        if (!d.paid) h += `<button type="button" class="btn" data-build="${id}" ${S.cash < c ? 'disabled' : ''}>Pay ₱${num(c)} and start building</button>${d.terms.credit ? '<p class="dim">Keep extra cash. Customers here pay late, but staff and supplies do not wait.</p>' : ''}`;
        else h += `<button type="button" class="btn ${n ? 'red' : 'go'}" data-openshop="${id}">${n ? `Open now with ${n} thing${n > 1 ? 's' : ''} missing` : 'Open for business'}</button>`;
      }
      if (d.state === 'running') { const s = sim.shop(id); h += `<p>${s.lastWeek !== undefined ? `Last full week: <b>${sgn(s.lastWeek)}</b>` : 'Just opened.'}${s.share ? ` <span class="dim">${def.who} takes ${Math.round(s.share * 100)}% of profit.</span>` : ''}</p>`; }
      h += '</div></div>';
    }
    return h || '<p class="dim">Nobody has called yet. People hear about a stand that is open and well liked.</p>';
  }
  const COST = { supplies: 'Supplies', wages: 'Wages', rent: 'Rent', home: 'Home and food', interest: 'Loan interest', mistakes: 'Mistakes and missing cash', fines: 'Fines', share: 'Partners', other: 'Records' };
  function moneyP() {
    const S = sim.S, all = S.ledger.filter(l => l.day < S.day || S.phase === 'night'), L = all.slice(-14), wk = all.slice(-7), sum = k => wk.reduce((a, l) => a + (l[k] || 0), 0), r = D.RECORDS[S.records + 1], has = k => S.loans.some(l => l.kind === k);
    return (L.length ? `<h3>Profit, last ${L.length} days</h3>${bars(L.map(l => ({ v: Sim.profit(l), c: '#1d8050', l: dn(l.day) })))}<div class="axis">${L.map(l => `<span>${dn(l.day)[0]}</span>`).join('')}</div>` : '<p class="dim">Your first day is not over yet.</p>') + `
      <div class="sec"><div class="row"><span>Sales, last 7 days</span><b>${peso(sum('sales'))}</b></div>${Object.keys(COST).filter(k => sum(k) && (k !== 'mistakes' || S.records)).map(k => `<div class="row dim"><span>${COST[k]}</span><b>${peso(sum(k))}</b></div>`).join('')}<div class="row"><span>Profit</span><b class="${wk.reduce((a, l) => a + Sim.profit(l), 0) < 0 ? 'badt' : 'goodt'}">${sgn(wk.reduce((a, l) => a + Sim.profit(l), 0))}</b></div>${!S.records && sum('mistakes') ? '<p class="dim">Some cash is missing and you cannot say why. A notebook would help.</p>' : ''}</div>
      <div class="sec"><h3>Records: ${low(D.RECORDS[S.records].name)}</h3>${r ? `<p class="dim">${r.name}: ${low(r.info)}</p><button type="button" class="btn" data-act="rec" ${S.cash < r.cost ? 'disabled' : ''}>Buy for ₱${num(r.cost)}</button>` : '<p class="dim">You see everything that can be seen.</p>'}</div>
      <div class="sec"><h3>What you owe</h3>${S.loans.map(l => `<div class="row"><span>${{ '56': '5-6 lender', family: 'Ate Liza', bank: 'Bank' }[l.kind]}<br><span class="dim">${l.kind === '56' ? `₱${num(l.pay)} every day` : l.kind === 'bank' ? `₱${num(l.pay)} on day ${l.next}` : `All of it by day ${l.next}`}</span></span><b>${peso(l.left)}</b></div>`).join('')}${S.tab ? `<div class="row"><span>Supplier<br><span class="dim">${S.tab.cut ? '<span class="badt">Overdue. Credit stopped.</span>' : `All of it on day ${S.tab.due}`}</span></span><b>${peso(S.tab.owe)}</b></div>` : ''}${!S.loans.length && !S.tab ? '<p class="dim">Nothing.</p>' : ''}</div>
      <div class="sec"><h3>Borrow</h3>
      ${has('56') ? '' : `<div class="slip"><b>5-6 lender</b><span>Cash today, no questions. For every ₱5 you pay back ₱6, a little every day for 30 days.${S.records ? ' You pay it down daily, so it really costs about 37% a month.' : ''}</span><div class="btns">${[5000, 10000, 20000].map(a => `<button type="button" class="btn" data-loan="56" data-amt="${a}">₱${num(a)}</button>`).join('')}</div></div>`}
      ${has('family') ? '' : `<div class="slip"><b>Ate Liza, your sister</b><span>${S.famLate ? 'She will not lend again.' : 'No interest. She needs all of it back in 6 weeks, and you will see her at every family dinner.'}</span>${S.famLate ? '' : '<button type="button" class="btn" data-loan="family" data-amt="12000">₱12,000</button>'}</div>`}
      ${S.tab ? '' : `<div class="slip"><b>Supplier credit</b><span>Take supplies now and pay for all of them every 14 days.</span><button type="button" class="btn" data-act="tab" ${S.day < 15 ? 'disabled' : ''}>${S.day < 15 ? 'They must know you first (day 15)' : 'Start a tab'}</button></div>`}
      ${has('bank') ? '' : `<div class="slip"><b>Bank</b><span>The cheapest money, and the slowest. 1.5% a month over 12 payments.</span><span class="dim">${S.bankOk ? 'Your papers are with them until day ' + S.bankOk + '.' : S.records < 2 ? 'They want to see a daily cash count first.' : S.day <= 30 ? 'They want 30 days of records.' : 'Plan a day at the bank on the week board.'}</span></div>`}</div>`;
  }
  function moreP() {
    const S = sim.S; return `<div class="btns"><button type="button" class="btn soft" data-act="music">${Sound.on ? 'Turn music off' : 'Turn music on'}</button><button type="button" class="btn soft" data-act="home">Go to the stand</button></div><label class="chk"><input id="f-week" type="checkbox" ${S.weekStop ? 'checked' : ''}>Pause every Sunday with a summary</label>
      <div class="sec"><h3>Diary</h3>${S.feed.slice(0, 14).map(f => `<div class="rev ${f.kind === 'bad' ? 'badt' : ''}"><span class="dim">Day ${f.day}</span> ${esc(f.text)}</div>`).join('') || '<p class="dim">Nothing yet.</p>'}</div>
      <div class="sec"><h3>Your save</h3><p class="dim">The game saves itself every morning in this browser. To move it to another device, copy the code and paste it there.</p><textarea id="f-code" aria-label="Save code" placeholder="Paste a save code here"></textarea><div class="btns"><button type="button" class="btn" data-act="copy">Copy my code</button><button type="button" class="btn soft" data-act="paste">Load this code</button></div><p id="codemsg" class="dim" role="status"></p></div>
      <div class="sec"><button type="button" class="btn ${confirmNew ? 'red' : 'soft'}" data-act="new">${confirmNew ? 'Yes, erase this town' : 'Start a new game'}</button></div>`;
  }
  function live() { if (open !== 'shops') return; const r = sim.T.shops[tab], t = D.TYPES[tab], a = $('lv-sold'); if (!r || !a) return; a.textContent = r.sold; $('lv-lost').textContent = r.lost; $('lv-left').textContent = t.stock ? r.open ? r.stock : 0 : peso(r.rev); }

  // ---- events ----------------------------------------------------------
  const card = (top, body, btns) => `<div class="card" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="mt">${top}${body}<div class="btns">${btns.map(([t, a, c, dis]) => `<button type="button" class="btn ${c || ''}" data-ev="${a}" ${dis ? 'disabled' : ''}>${t}</button>`).join('')}</div></div>`;
  const head = (f, t, s) => `<div class="who">${f}<div><h2 id="mt">${t}</h2>${s ? `<p class="dim" style="margin-top:4px">${s}</p>` : ''}</div></div>`;
  const EV = {
    intro: () => card(head(face(['#e8343f', '#d99a6c', '#ffd23f', 'cap'], '#ffe1b8', 1, 92), 'Your stand opens today'), `<p>You had ₱6,000. Today’s cups are paid for, and the rest is what you have left. Sales are best when you are there, but nothing grows if you never leave.</p><p>Tap a day on the week board, then choose where you will be. Let time run, or skip ahead.</p>`, [['Start with music', 'music', 'go'], ['Start quietly', 'ok', 'soft']]),
    call: e => card(head(dealFace(e.id, 1, 92), D.DEALS[e.id].who + ' is calling'), `<p>${D.DEALS[e.id].pitch}</p><p class="dim">It takes ${D.DEALS[e.id].meets} meetings. The first must be by ${dn(sim.S.deals[e.id].until)}, day ${sim.S.deals[e.id].until}. Each one is a day away from your shop.</p>`, [['Show me where', 'where', 'go'], ['Later', 'ok', 'soft']]),
    met: e => card(head(dealFace(e.id, 1, 92), 'You met ' + D.DEALS[e.id].who), `<div class="slip"><span>${e.fact}</span></div><p>${e.left > 1 ? e.left + ' more meetings' : 'One more meeting'} before you talk terms. Go by ${dn(sim.S.deals[e.id].until)}, day ${sim.S.deals[e.id].until}.</p>`, [['Back to work', 'ok', 'go']]),
    terms: e => { const def = D.DEALS[e.id], t = sim.termsOf(e.id, e.better), own = t.cost - t.fund; return card(head(dealFace(e.id, e.no ? -1 : 1, 92), def.who + '’s terms', tname(e.id)), `${e.no ? '<p>That is the best I can do.</p>' : e.better ? '<p>All right. For you, I can do that.</p>' : ''}<div class="slip"><span>${e.better ? def.better : def.terms}</span><b>You put in ₱${num(own)}. You have ${peso(sim.S.cash)}.</b><span>Rent is ₱${num(D.TYPES[e.id].rent)} a day once it opens.</span></div><p class="dim">${def.facts[def.facts.length - 1]} You can sign now and pay when you are ready to build.</p>`, [['Shake hands', 'sign', 'go'], ...(e.better || e.no ? [] : [['Ask for better', 'haggle']]), ['Walk away', 'walk', 'soft']]); },
    resign: e => { const p = sim.S.staff[e.id], al = p.alone + p.beside, top = Math.round(e.rival * 1.35 / 10) * 10; offerAt = Math.max(p.wage, Math.min(top, offerAt || p.wage)); return card(head(pface(p, e.round ? -1 : 0, 92), p.name + ' wants to leave'), `<p>${e.round ? 'That is still not enough, Boss. Is that your best?' : `Another shop offered me ₱${num(e.rival)} a day.`}</p><div class="kv"><div><b>₱${p.wage}</b>pay now</div><div><b>${al}</b>days with you</div><div><b>${al ? peso(p.sales / al) : '–'}</b>sales a day</div></div><div><div class="row"><h3>Your offer</h3><b class="big" id="ofv">₱${offerAt}</b></div><input id="f-offer" type="range" min="${p.wage}" max="${top}" step="10" value="${offerAt}" aria-label="Your offer per day"><p class="dim" id="ofc">${offerNote(p)}</p></div>`, [['Make this offer', 'offer', 'go', offerAt === p.wage], ['Let ' + esc(p.name) + ' go', 'letgo', 'soft']]); },
    envy: e => { const p = sim.S.staff[e.id]; return card(head(pface(p, -1, 92), p.name + ' heard about the raise'), `<p>You pay ${esc(e.because)} more now. I work hard too. Can I get ₱${num(e.want)}?</p><p class="dim">${esc(p.name)} earns ₱${p.wage} a day.</p>`, [['Pay ₱' + num(e.want), 'yes', 'go'], ['Not now', 'no', 'soft']]); },
    bank: () => card(head(face(['#24945a', '#d99a6c', '#2b1b2e', 'short'], '#d3eede', 1, 92), 'The bank said yes'), '<p>Pay it back over 12 payments, one every 28 days. Miss nothing and they will remember you.</p>', [['Borrow ₱50,000', 'b50', 'go'], ['Borrow ₱120,000', 'b120', 'go'], ['No, thank you', 'b0', 'soft']]),
    sick: () => card(head(face(['#74d1be', '#d99a6c', '#4a2333', 'short'], '#d7efe9', -1, 92), 'You collapsed'), '<p>The doctor says two days in bed. Whoever you hired is in charge now.</p><p class="dim">Rest before the red bar gets short. A tired owner is slow and bargains badly.</p>', [['Get some sleep', 'ok', 'go']]),
    week: () => { const S = sim.S, wk = S.ledger.slice(-7), p = wk.reduce((a, l) => a + Sim.profit(l), 0), best = S.shops.map(s => `<div class="row"><span>${tname(s.type)}</span><b class="${(s.lastWeek || 0) < 0 ? 'badt' : ''}">${sgn(s.lastWeek || 0)}</b></div>`).join(''), rest = S.health < 45 ? 'You look worn out. Put a rest day on the board.' : S.cash < 0 ? 'You are spending money you do not have.' : p < 0 ? 'You lost money this week. Look at Money to see where it went.' : 'Next week’s weather is on the board. Rainy days cost the least to miss.'; return card(`<h2 id="mt">Week ${Math.ceil(S.day / 7)} is done</h2>`, `${bars(wk.map(l => ({ v: Sim.profit(l), c: '#1d8050', l: dn(l.day) })))}<div class="axis" style="margin-top:-10px">${wk.map(l => `<span>${dn(l.day)}</span>`).join('')}</div><div class="row"><h3>Your profit</h3><b class="big ${p < 0 ? 'badt' : 'goodt'}">${sgn(p)}</b></div><div>${best}<div class="row dim"><span>Home and food</span><b>${sgn(-Sim.HOME_COST * wk.length)}</b></div></div><p>${rest}</p>`, [['Plan next week', 'ok', 'go']]); },
    bust: e => card(head(face(['#e8343f', '#d99a6c', '#ffd23f', 'cap'], '#e3e0ee', -1, 92), 'You lost the new shops', 'The stand is still yours, and so is what you learned.'), `<div class="slip"><b>Where 30 days of money went</b><div class="row"><span>Sales came in</span><b>${peso(e.sales)}</b></div>${e.why.map(w => `<div class="row"><span>${w[0]}</span><b>−₱${num(w[1])}</b></div>`).join('')}</div>${e.thieves.length ? `<p>And you find out too late: ${e.thieves.map(t => `${esc(t[0])} took ₱${num(t[1])}`).join(', ')}.</p>` : '<p>Nobody stole from you. It was simply more going out than coming in.</p>'}<p class="dim">The people who called you may call again in a month. You have ₱3,000.</p>`, [['Start again from the stand', 'ok', 'go']]),
    win: () => card(head(face(['#e8343f', '#d99a6c', '#ffd23f', 'cap'], '#ffe1b8', 1, 92), 'A whole week off'), `<p>Seven days of rest, and the shops earned ₱${num(sim.S.freeSum)} without you. That is the difference between owning a business and being one.</p><p class="dim">It took ${sim.S.day} days. The town keeps going if you want to stay.</p>`, [['Stay a while', 'ok', 'go']]),
  };
  const offerNote = p => offerAt === p.wage ? 'Move the slider to offer more.' : `₱${num((offerAt - p.wage) * 28)} more every 4 weeks, for as long as ${esc(p.name)} stays.`;
  function events() {
    const e = sim.S.events[0] || null; if (e === lastEvent) return; const fresh = !lastEvent; lastEvent = e; if (!e) { $('modal').hidden = true; $('modal').innerHTML = ''; shade(false); refresh(); return; }
    if ((e.type === 'resign' || e.type === 'envy') && !sim.S.staff[e.id]) { sim.S.events.shift(); return events(); }
    offerAt = 0; shade(true); $('modal').hidden = false; $('modal').innerHTML = EV[e.type](e); if (fresh) Sound.ding(); $('modal').querySelector('.card').focus({ preventScroll: true });
  }
  const shade = v => ['dock', 'menu', 'panel', 'pins', 'goal'].forEach(i => $(i).inert = v);
  function redraw(e) { $('modal').innerHTML = EV[e.type](e); }
  function answer(a) {
    const S = sim.S, e = S.events[0]; if (!e) return;
    if (a === 'music') { Sound.set(true); S.events.shift(); } else if (a === 'ok') S.events.shift();
    else if (a === 'where') { S.events.shift(); const L = D.PLACES[D.DEALS[e.id].place]; view.flyTo(L.x + L.w / 2, L.y + L.d / 2); panel(null); }
    else if (a === 'sign') { sim.sign(e.id, e.better); open = 'deals'; } else if (a === 'walk') sim.walkAway(e.id); else if (a === 'haggle') { sim.haggle(e.id) ? e.better = true : e.no = true; return redraw(e); }
    else if (a === 'offer') { const p = S.staff[e.id], r = sim.offer(e, offerAt); if (r === 'think') return redraw(e); toast(r === 'stay' ? `${p.name} stays for ₱${p.wage} a day.` : `${p.name} is leaving in 3 days.`, r === 'stay' ? 'good' : 'bad'); }
    else if (a === 'letgo') { toast(`${S.staff[e.id].name} works 3 more days.`); sim.letGo(e); } else if (a === 'yes') sim.envy(e, true); else if (a === 'no') sim.envy(e, false);
    else if (a === 'b50' || a === 'b120' || a === 'b0') { if (a !== 'b0') sim.borrow('bank', a === 'b50' ? 50000 : 120000); S.bankOk = 0; S.events.shift(); }
    events(); refresh();
  }
  function refresh() { board(); speeds(); if (open) panel(open, true); else menu(); hud(); }

  // ---- input -----------------------------------------------------------
  document.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, S = sim.S;
    if (d.ev) return answer(d.ev);
    if (b.id === 'goal') return toast(goal().tip);
    if (d.day !== undefined) { const n = +d.day; if (!n) return toast('Today is already under way. Plan from tomorrow on.'); sel = sel === n ? 0 : n; if (innerWidth < 761) panel(null); return board(); }
    if (d.pick !== undefined) return plan(sel, sim.actions(sel)[+d.pick]);
    if (d.pin !== undefined) { const p = pinList[+d.pin]; return plan(p.day, p.a); }
    if (d.speed !== undefined) { const i = +d.speed; if (i < 0) paused = !paused; else { paused = false; speed = i; } return speeds(); }
    if (d.open) { confirmNew = false; sel = 0; board(); return panel(open === d.open ? null : d.open); }
    if (d.tab) { tab = d.tab; const L = D.LOTS[tab]; view.flyTo(L.x + L.w / 2, L.y + L.d / 2); return panel('shops'); }
    if (d.hire) { sim.hire(+d.hire, d.at); return refresh(); }
    if (d.raise) { const p = S.staff[d.raise]; sim.raise(p.id, p.wage + 40); toast(`${p.name} now earns ₱${p.wage} a day.`); return refresh(); }
    if (d.fire) { if (b.dataset.sure) { const n = S.staff[d.fire].name; sim.remove(+d.fire); toast(n + ' has left.'); refresh(); } else { b.dataset.sure = 1; b.textContent = 'Sure?'; b.classList.add('red'); b.classList.remove('soft'); } return; }
    if (d.build) { sim.startBuild(d.build); const L = D.LOTS[d.build]; view.flyTo(L.x + L.w / 2, L.y + L.d / 2); return refresh(); }
    if (d.openshop) { if (sim.openNow(d.openshop)) { tab = d.openshop; toast(tname(tab) + ' opens tomorrow. It needs people.', 'good'); const L = D.LOTS[tab]; view.flyTo(L.x + L.w / 2, L.y + L.d / 2); open = 'people'; } return refresh(); }
    if (d.goto) { const L = D.PLACES[d.goto]; view.flyTo(L.x + L.w / 2, L.y + L.d / 2); if (innerWidth < 761) panel(null); return; }
    if (d.loan) { sim.borrow(d.loan, +d.amt); toast('₱' + num(+d.amt) + ' in your hands. It is not income.'); return refresh(); }
    const A = d.act; if (!A) return;
    if (A === 'close') panel(null); if (A === 'unsel') { sel = 0; board(); } if (A === 'up') { sim.upgrade(tab); refresh(); } if (A === 'fit') { sim.fixFit(tab); refresh(); } if (A === 'rec') { sim.buyRecords(); refresh(); } if (A === 'tab') { sim.openTab(); refresh(); }
    if (A === 'music') { Sound.set(!Sound.on); panel('more', true); } if (A === 'home') { view.flyTo(21.6, 25.4); if (innerWidth < 761) panel(null); }
    if (A === 'new') { if (confirmNew) { confirmNew = false; try { localStorage.removeItem(KEY); } catch (e) {} boot(null); events(); } else { confirmNew = true; panel('more', true); } }
    if (A === 'copy') { const c = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); $('f-code').value = c; $('f-code').select(); (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(() => $('codemsg').textContent = 'Copied.', () => $('codemsg').textContent = 'Select the code above and copy it.'); }
    if (A === 'paste') { try { const s = JSON.parse(decodeURIComponent(escape(atob($('f-code').value.trim())))); if (!good(s)) throw 0; boot(s); save(); events(); toast('Loaded day ' + sim.S.day + '.', 'good'); } catch (e) { $('codemsg').textContent = 'That code does not work. Check that you copied all of it.'; } }
  });
  document.addEventListener('input', ev => {
    const e = ev.target, s = sim.shop(tab);
    if (e.id === 'f-price') { s.price = +e.value; $('lv-price').textContent = '₱' + s.price; } if (e.id === 'f-batch') { s.batch = +e.value; $('lv-batch').textContent = s.batch; } if (e.id === 'f-auto') { s.auto = e.checked; $('f-batch').disabled = s.auto; }
    if (e.id === 'f-habit') habit = e.checked; if (e.id === 'f-week') sim.S.weekStop = e.checked; if (e.id === 'f-offer') { offerAt = +e.value; $('ofv').textContent = '₱' + offerAt; const p = sim.S.staff[sim.S.events[0].id]; $('ofc').textContent = offerNote(p); document.querySelector('[data-ev=offer]').disabled = offerAt === p.wage; }
    if (e.dataset.move) { sim.transfer(+e.dataset.move, e.value); toast('They start there tomorrow.'); refresh(); }
  });
  const cv = $('town'), pts = new Map(); let moved = 0, pinch = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; });
  cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (pts.size === 1) { if (moved > 6) view.pan(dx, dy); } else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; } });
  const up = e => { if (e.type === 'pointerup' && pts.size === 1 && moved < 7) tap(e.clientX, e.clientY); pts.delete(e.pointerId); pinch = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); view.zoomAt(Math.exp(-e.deltaY * .0014), e.clientX, e.clientY); }, { passive: false });
  function tap(x, y) {
    const h = view.hit(x, y); if (!h) { if (sel) { sel = 0; board(); } return; }
    if (sel) { const a = sim.actions(sel).find(a => (h.kind === 'lot' ? a.lot : a.place) === h.id); if (a) return plan(sel, a); return toast('Nothing to do there on ' + dn(sel) + '.'); }
    if (h.kind === 'lot') { if (sim.shop(h.id)) { tab = h.id; panel('shops'); } else if (sim.S.deals[h.id] && sim.S.deals[h.id].state === 'signed') panel('deals'); else toast('An empty lot. Someone may have a plan for it.'); } else if (h.id === 'home') toast('Home. Plan a rest day when the red bar gets short.'); else toast(D.PLACES[h.id].name);
  }
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || sim.S.events.length) return; const k = e.key; if (k === ' ' && e.target.tagName !== 'BUTTON') { paused = !paused; speeds(); e.preventDefault(); } if (k === 'Escape') { sel = 0; board(); panel(null); } const a = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[k]; if (a) view.pan(a[0], a[1]); if (k === '+' || k === '=') view.zoomAt(1.2, innerWidth / 2, innerHeight / 2); if (k === '-') view.zoomAt(1 / 1.2, innerWidth / 2, innerHeight / 2); });
  addEventListener('resize', () => { view.resize(); });

  // ---- loop ------------------------------------------------------------
  let last = 0, hudT = 0;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const x = paused || sim.S.events.length ? 0 : pace[speed];
    let left = dt * x; const step = x > 10 ? .1 : .05; while (left > 0 && !sim.S.events.length) { sim.tick(Math.min(step, left)); left -= step; }
    if (speed === 3 && sim.S.events.length) { speed = 0; speeds(); } // skipping ends when something needs you
    const f0 = sim.T.fx.length ? sim.T.fx[sim.T.fx.length - 1] : null; if (f0) f0.bad ? Sound.oops() : Sound.coin();
    view.draw(dt, x); placePins(); events();
    if ((hudT += dt) > .15) { hudT = 0; hud(); const F = sim.S.feed; for (const f of F.filter(f => f.id > seenFeed).reverse()) toast(f.text, f.kind); if (F.length) seenFeed = Math.max(seenFeed, F[0].id); }
  }
  const start = d => { boot(d && good(d.S) ? d.S : load()); events(); requestAnimationFrame(frame); if (document.fonts) document.fonts.ready.then(() => view.cache.clear()); };
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ S: sim.S }));
  if (hot && hot.ready) hot.ready(start); else start();
  window.BB = { get sim() { return sim; }, get view() { return view; }, refresh, setSpeed: i => { speed = i; paused = false; speeds(); } };
}
