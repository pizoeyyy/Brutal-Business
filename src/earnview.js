// An upgrade explained before you pay, the bar that fills while it earns its price back, and what you see in the town: the truck, the first days, the day it is paid. Only returns HTML, but the town part draws by itself.
(function (root) {
  const cap = t => t[0].toUpperCase() + t.slice(1), sv = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = { run: '<path d="M13 3 6 13.500h5L10.500 21 18 10h-5.500z"/>', space: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', prep: '<circle cx="12" cy="12.500" r="8"/><path d="M12 8v5l3 2"/>', learn: '<path d="M12 6C9 4 6 4 3 5v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v13"/>', bad: '<path d="M12 4 3 20h18zM12 10v4.500M12 17.300v.2"/>', shut: '<path d="M4 9h16v11H4zM4 9l2-5h12l2 5M9 14l6 4M15 14l-6 4"/>', pay: '<rect x="3" y="6" width="18" height="12" rx="2.500"/><circle cx="12" cy="12" r="2.500"/>' };
  root.EarnPages = h => {
    const { sim, num, esc, low, tname, PIC, D } = h, S = () => sim().S, D7 = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], m2 = (s, n) => num(n * sim().m2(s)), pct = v => Math.round(v * 100), days = n => `${n} day${n === 1 ? '' : 's'}`;
    function now(s, x) { // what changes, in numbers
      const L = sim().nowThen(s, x.k); return L.length ? `<div class="pnt"><div class="pnh"><span></span><small>Now</small><small>With it</small></div>${L.map(r => `<div><span>${esc(r[0])}</span><b>${typeof r[1] === 'number' ? num(r[1]) : r[1]}</b><b class="goodt">${typeof r[2] === 'number' ? num(r[2]) : r[2]}</b></div>`).join('')}</div>` : '';
    }
    function asks(s, x, own) { // what it asks from you. own: you have it already, so only what stays
      const g = sim(), p = g.prepOf(s, x.k), two = s.staff.length > 1, shut = !own && x.gear && D.built(s.type, x.k) ? D.FIX[x.k].days : 0, d = g.nextPay() - S().day, bill = !own && d <= 3 ? Math.round(g.payroll()) : 0, after = S().cash - x.cost;
      const R = [x.run > 0 && ['run', x.of ? cap(x.of) : 'Every day', `₱${num(x.run)} a day`], x.space > 0 && ['space', 'Space', own ? `${m2(s, x.space)} m²` : `${m2(s, x.space)} m². You have ${m2(s, Math.max(0, x.free))} free`], p.min > 0 && ['prep', 'Preparation', `${p.min} minutes every morning, ${p.t}${two ? '. Your people share it' : ''}`], !own && x.learn.one > 0 && ['learn', 'Learning', `${days(x.learn.days)}, ${pct(x.learn.one)}% fewer sales ${esc(x.learn.slow)}`],
        shut > 0 && ['shut', 'Building', `Closed for about ${days(shut)}`], x.bad && ['bad', 'Also', esc(x.bad)], x.k === 'bulk' && !own && ['bad', 'Your money', 'It sits in the store room and cannot pay salaries'], bill > 0 && after < bill && ['pay', 'Salaries', `₱${num(bill)} on ${D7[g.dow(g.nextPay())]}. ${after > 0 ? `After this you have only ₱${num(after)}` : 'After this you have nothing left'}`]].filter(Boolean);
      return R.length ? `<div class="pas"><h4>${own ? 'What it costs you' : 'What it asks from you'}</h4>${R.map(r => `<div>${sv(IC[r[0]])}<b>${r[1]}</b><span>${r[2]}</span></div>`).join('')}</div>` : '';
    }
    const fill = r => Math.max(0, Math.min(100, r.n / Math.max(1, r.c) * 100));
    function bar(r) { return `<i class="pbar ${r.n >= r.c ? 'full' : ''}"><u style="width:${Math.max(r.n > 0 ? 3 : 0, fill(r))}%"></u></i>`; }
    function back(s, k) { // how far it has earned its price back
      const r = sim().payOf(s, k); if (!r) return ''; if (s.try && s.try.k === k) return `<p class="pbk">So far it brought <b class="${r.n < 0 ? 'badt' : 'goodt'}">${r.n < 0 ? '−' : ''}₱${num(Math.abs(Math.round(r.n)))}</b>. Trying it cost ₱${num(r.c)}.</p>`; if (r.old) return r.d ? `<p class="pbk">It brings about <b class="${r.n < 0 ? 'badt' : 'goodt'}">${r.n < 0 ? '−' : '+'}₱${num(Math.abs(Math.round(r.n / r.d)))}</b> a day, after what it costs.</p>` : ''; if (r.done) return `<div class="pbk">${bar(r)}<p><b class="goodt">Paid back.</b> Since then it earned you <b>₱${num(Math.max(0, r.n - r.c))}</b>.</p></div>`;
      return `<div class="pbk">${bar(r)}<p><b>₱${num(Math.max(0, Math.round(r.n)))}</b> of ₱${num(r.c)} earned back${r.n < 0 ? `. So far it cost you ₱${num(-r.n)} more` : ''}</p></div>`;
    }
    function said(s, k) { const g = sim(), r = g.payOf(s, k); if (!r || r.old || !(r.w >= 7 || s.try && s.try.k === k && r.w)) return ''; const q = g.paySays(s, k), p = g.staffOn(s, S().day)[0] || S().staff[s.staff[0]]; return q ? `<div class="psd">${p ? h.pface(p, q.good ? 1 : -1, 46) : h.own(46)}<p>${p ? '“' : ''}${esc(q.t)}${p ? '”' : ''}</p></div>` : ''; }
    function strip(s) { // on the page of the shop: the newest one
      const g = sim(), t = s.try, x = t ? { k: t.k, r: t.r || { c: t.cost, n: 0 } } : g.payNew(s), way = !x && ((s.way || [])[0] || null); if (way) return `<button type="button" class="pstrip" data-do="part:${s.id}:${way.k}:go">${PIC(g.partPic(s, way.k), 40)}<span><b>${esc(g.partName(s, way.k))}</b><small>${way.day <= S().day + 1 ? 'Comes tomorrow morning' : `Comes on ${D7[g.dow(way.day)]}`}</small></span><u aria-hidden="true">›</u></button>`; if (!x) return '';
      const r = x.r, L = s.learn && s.learn.k === x.k && g.learnNow(s, S().day + 1); return `<button type="button" class="pstrip" data-do="part:${s.id}:${x.k}:go">${PIC(g.partPic(s, x.k), 40)}<span><b>${esc(g.partName(s, x.k))}</b>${t ? `<small>${t.on ? `On trial until ${D7[g.dow(t.till + 1)]}` : 'Comes tomorrow morning, on trial'}</small>` : `${bar(r)}<small>${r.done ? 'Paid back. Now it earns for you' : `₱${num(Math.max(0, Math.round(r.n)))} of ₱${num(r.c)} earned back${L ? `. Learning until ${D7[g.dow(s.learn.till)]}` : ''}`}</small>`}</span><u aria-hidden="true">›</u></button>`;
    }
    function totals(s) { // what all of it costs together
      const g = sim(), run = g.runAll(s), min = g.prepAll(s), free = Math.max(0, g.spaceMax(s) - g.spaceUsed(s)); return `<div class="ptt"><div><b>₱${num(run)}</b><small>all of it costs a day</small></div><div><b>${m2(s, free)} m²</b><small>free space</small></div><div><b>${min} min</b><small>to prepare, each morning</small></div></div>`;
    }
    return { now, asks, bar, back, said, strip, totals };
  };
  // ---- in the town -------------------------------------------------------------------------------------------------
  root.PayTown = h => {
    const { sim, view, esc, PIC, D, num } = h, L = []; let box = null; const QUIP = { fast: 'Where do I press?', auto: 'Which button is it?', more: 'How do I make this one?', hand: 'Like this?', big: 'Where does this go?', loud: 'Who is calling now?', drill: 'I write it down.' };
    const LONG = { van: 3000, new: 4200, knows: 4500, paid: 6000, day: 2600, back: 3200 };
    function add(x, at) { // at: where it stands, when a truck brought it
      const g = sim(), s = g.shop(x.id); if (!s) return; const n = esc(D.TYPES[s.type] && g.partName(s, x.k)), pic = PIC(g.partPic(s, x.k), 46), e = document.createElement('button'), q = QUIP[x.k] && s.staff.length && (x.kind === 'van' && !x.rent || x.kind === 'new') ? `<q>${QUIP[x.k]}</q>` : ''; e.type = 'button'; e.className = 'pev ' + x.kind; e.dataset.do = `part:${x.id}:${x.k}:go`;
      if (at) { const sx = a => view().toScreen(a[0], a[1], 0)[0]; for (let i = L.length - 1; i >= 0; i--) if (L[i].id === x.id && L[i].at && Math.abs(sx(L[i].at) - sx(at)) < 160) { L[i].e.remove(); L.splice(i, 1); } } e.innerHTML = x.kind === 'day' ? `${PIC(g.partPic(s, x.k), 30)}<b>+₱${num(x.n)}</b>` : x.kind === 'van' ? `${q}<span class="plb"><b>${n}</b>${x.rent ? 'Here for three days' : 'In its place'}</span>` : x.kind === 'back' ? `<span class="plb"><b>${n}</b>goes back to the seller</span>` : x.kind === 'knows' ? `<q>${s.staff.length ? 'Now we are really fast.'.replace('really fast', ['fast', 'auto', 'hand', 'big', 'drill'].includes(x.k) ? 'really fast' : 'good at it') : 'Now you know how it works.'}</q><span class="plb"><b>${n}</b>No more slow days</span>` : `<span class="pit">${pic}</span><span class="plb"><b>${n}</b>${x.kind === 'paid' ? 'Paid back! Now it earns for you' : 'From today'}</span>${q}`;
      box.append(e); const c = at || view().world(D.LOTS[x.id]); L.push({ e, x: c[0], y: c[1], at, id: x.id, kind: x.kind, t: performance.now() }); if (x.kind === 'paid') h.cheer(); else if (x.kind !== 'day') h.ding();
    }
    const seen = id => { const c = view().world(D.LOTS[id]), p = view().toScreen(c[0], c[1], 0); return p[0] > -20 && p[0] < innerWidth + 20 && p[1] > 60 && p[1] < innerHeight + 60; };
    const by = x => !view().trucks.off() && (x.kind === 'back' || view().trucks.queued(x)) && x.day === sim().S.day && sim().S.phase === 'day' && sim().stands(sim().shop(x.id), x.k); // does a truck bring or fetch it? It waits until you look, but only today
    function trucks(Q) {
      const T = view().trucks; for (const id of new Set(Q.filter(by).map(x => x.id))) { if (T.at(id) || !seen(id)) continue; const s = sim().shop(id), M = Q.filter(x => x.id === id && by(x)); for (const x of M) Q.splice(Q.indexOf(x), 1); T.send(id, M.map(x => ({ k: x.k, pic: ['auto', 'bulk'].includes(x.k) ? sim().standPic(s, x.k) : sim().partPic(s, x.k), back: x.kind === 'back', x })), o => { if (!h.busy()) add(o.x.kind === 'back' ? o.x : { ...o.x, kind: 'van' }, [...T.xy(T.at(id) || { f: D.LOTS[id].face === 'y' }, o.a, o.b), o.z]); }); }
    }
    function tick() {
      const Q = sim().came, now = performance.now(); if (!box) { box = document.createElement('div'); box.id = 'pevs'; document.getElementById('pins').after(box); }
      for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; if (now - o.t > LONG[o.kind]) { o.e.remove(); L.splice(i, 1); continue; } const p = view().toScreen(o.x, o.y, 0); const hw = o.at ? (o.hw = o.hw || o.e.offsetWidth / 2 + 6) : 0; if (hw) p[0] = Math.max(hw, Math.min(innerWidth - hw, p[0])); o.e.style.transform = `translate(${Math.round(p[0])}px,${Math.round(p[1] - (o.at ? 20 + 40 * view().cam.z + o.at[2] * view().cam.z : 96 * Math.max(.7, view().cam.z)))}px) translate(-50%,-100%)`; }
      if (!Q.length || h.busy()) { while (Q.length > 8) Q.shift(); return; } // it waits while a page covers the town
      Q.sort((a, b) => (a.kind === 'day') - (b.kind === 'day')); trucks(Q); for (let i = 0; i < Q.length; i++) { const x = Q[i]; if (by(x)) continue; if (!sim().shop(x.id) || !seen(x.id)) { Q.splice(i--, 1); if (x.kind === 'paid') h.say(x); continue; } if (L.some(o => o.id === x.id)) { if (x.kind === 'day') Q.splice(i--, 1); continue; } Q.splice(i--, 1); add(x); }
    }
    return { tick, clear: () => { for (const o of L) o.e.remove(); L.length = 0; } };
  };
})(this);
