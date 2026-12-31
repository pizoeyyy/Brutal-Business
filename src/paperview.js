// The Barangay Times: the front page that lands on your table every evening. Only returns HTML.
(function (root) {
  root.PaperPages = h => {
    const { sim, view, num, sgn, esc, low, tname, dn, dt, ic, I, threeS, goalText, goalNow } = h, D = root.DATA, Sim = root.Sim;
    const cap = t => t[0].toUpperCase() + t.slice(1), many = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`;
    const last = s => { const x = s.hist[s.hist.length - 1]; return x && x.day === sim().S.day ? x : null; };
    const starsOf = s => { const x = last(s), L = x && x.open ? sim().lesson(s) : null; return L ? L.stars : 0; };
    function sky(day) { // [icon, word, what it means]
      const g = sim(), wx = g.forecast(day), w = g.word(day); return [I[wx] || I.cloud, { sun: 'Hot', cloud: 'Cloudy', rain: 'Rain', storm: 'Typhoon' }[wx], wx === 'storm' ? 'Everything stays shut.' : w ? `${w[0]} ${w[1] > 1 ? 'More people.' : 'Fewer people.'}` : g.payday(day) ? 'It is payday, so people spend more.' : ''];
    }
    function front() { // the plain fact below the joke, and the story: [fact, story]
      const g = sim(), S = g.S, one = S.shops.length === 1, s = S.shops[0], x = last(s), P = Math.round(g.whyDay().P), was = S.ledger[S.ledger.length - 2], y = was ? Math.round(Sim.profit(was)) : null, L = one && x && x.open ? g.lesson() : null, any = S.shops.some(q => (last(q) || {}).open);
      const mine = one && x && x.open ? Math.round(x.profit) : 0, but = mine > 0 && P < 0 ? `The shop made ₱${num(mine)}, but the owner’s home and other costs were more. ` : ''; // a good shop and a bad day are both true
      const fact = !any ? `${one ? 'The shop' : 'Every shop'} stayed closed. The day still cost ₱${num(Math.abs(P))}.` : P < 0 ? `${but}The owner lost ₱${num(-P)} today${y !== null && y > 0 ? ', after a good day before' : ''}.${S.dawn !== undefined && S.cash - S.dawn > 60 && g.payroll() ? ' The cash still went up, because salaries are paid later.' : ''}` : `The owner kept ₱${num(P)} today${y === null ? '' : P > y ? `, ₱${num(P - y)} more than the day before` : P < y ? `, ₱${num(y - P)} less than the day before` : ''}.`;
      return [fact, L ? L.free || L.text : any ? `${many(S.shops.filter(q => (last(q) || {}).open).length, 'business').replace(/ss(s)$/, 'sses')} opened today and served ${num(S.shops.reduce((n, q) => n + ((last(q) || {}).units || 0), 0))} customers.` : ''];
    }
    function shops() { // many shops: the best and the worst ones, so nothing hides
      const S = sim().S; if (S.shops.length < 2) return ''; const L = S.shops.map(s => ({ s, x: last(s) })).sort((a, b) => ((b.x || {}).profit || 0) - ((a.x || {}).profit || 0)), show = L.length > 4 ? L.slice(0, 2).concat(L.slice(-2)) : L;
      return `<section class="npb"><h3>Your businesses today</h3>${show.map((o, i) => `${L.length > 4 && i === 2 ? `<p class="npm">${L.length - 4} more in between</p>` : ''}<p class="npr"><span>${esc(tname(o.s.id))}</span><b class="${o.x && o.x.profit < 0 ? 'badt' : ''}">${o.x && o.x.open ? sgn(Math.round(o.x.profit)) : 'closed'}</b></p>`).join('')}</section>`;
    }
    function notices() { // what must not be forgotten, the most urgent first
      const g = sim(), S = g.S, L = [], day = d => d === S.day + 1 ? 'tomorrow' : `on ${dn(d)}`, R = g.reports();
      for (const x of g.dues().filter(x => x.left > 0 && x.left < 5 && !x.every).slice(0, 2)) L.push([x.short ? 0 : 3, `<b>${esc(x.name)}</b> ${day(x.day)}: ₱${num(x.amt)}.${x.short ? ' You do not have enough yet.' : ''}`]);
      if (S.health < 40) L.push([1, '<b>You look tired.</b> A day of rest would help.']); if (R.length) L.push([2, `<b>${esc(tname(R[0].s.id))}:</b> ${esc(low(R[0].text))}`]);
      for (const s of S.shops) { if (s.party && s.party.day > S.day) L.push([2, `<b>${esc(tname(s.id))}</b> opens ${s.party.day - S.day < 7 ? day(s.party.day) : `on ${dt(s.party.day)}`}.`]); for (const x of s.way || []) L.push([4, `<b>${esc(tname(s.id))}:</b> ${esc(low(D.GEAR[s.type].find(y => y[0] === x.k)[1]))} ${x.day <= S.day + 1 ? 'comes tomorrow' : `comes ${day(x.day)}`}.`]); if (s.work && s.work.days > 0) L.push([4, `<b>${esc(tname(s.id))}:</b> ${g.works(s, S.day) || s.work.from <= S.day + 1 ? `the builders ${s.work.from + s.work.days - S.day < 2 ? 'are done. It is ready tomorrow' : `need ${many(s.work.from + s.work.days - S.day - 1, g.works(s, S.day) ? 'more day' : 'day')}`}` : `the builders come ${day(s.work.from)}`}.`]); }
      const M = Object.values(S.deals).filter(d => d.state === 'open').length; if (M && !g.learning()) L.push([5, `${M === 1 ? 'Someone wants' : `${M} people want`} to talk business with you.`]); if (S.dare) L.push([5, `<b>${Sim.RIVAL.name}</b> wants to bet against you.`]);
      const n = g.nextSeason(S.day); if (n.in < 8) L.push([6, `${cap(Sim.SEASONS[n.k].t.toLowerCase())} starts in ${many(n.in, 'day')}.`]);
      return L.sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
    }
    function aim() { // the way to the next goal
      const g = sim(), S = g.S, next = h.next().replace(/^(Goal|Next): /, ''), now = `<section class="npb npg"><h3>Your next goal</h3><p class="npr"><span>${esc(cap(next))}</span></p></section>`, c = D.CHAPTERS[S.ch], q = !S.won && c && c.goals.find(x => g.progress(x) < x.n); if (!q || g.learning()) return now; const at = Math.max(0, Math.min(1, g.progress(q) / q.n));
      return `${next.startsWith(goalText(q)) ? '' : now}<section class="npb npg"><h3>The big goal</h3><p class="npr"><span>${q.k === 'shops' ? `Grow to size ${q.n}. Every shop, branch, tree step or extra space counts as one` : goalText(q)}</span><b>${goalNow(q)}</b></p><div class="npw" role="img" aria-label="${Math.round(at * 100)}% of the way"><i style="width:${Math.max(2, at * 100)}%"></i></div></section>`;
    }
    function page() {
      const g = sim(), S = g.S, nx = S.day + 1, [fact, story] = front(), W = sky(nx), one = S.shops.length === 1, s = S.act && S.act.k === 'shop' && g.shop(S.act.id) || S.shops[0], n = notices(), Q = S.shops.filter(q => (last(q) || {}).open), got = Q.reduce((a, q) => a + starsOf(q), 0), x = last(s), P = Math.round(g.whyDay().P), r = (s.reviews || [])[0], stock = D.TYPES[S.shops[0].type].stock;
      return `<div class="npm1"><span>${dn(S.day)}, ${dt(S.day)}</span><span>${Sim.SEASONS[g.season(S.day)].s.replace(/^Rainy$/, 'Rainy season')}</span><span>No. ${S.day}</span></div>
        <p class="npt">The Barangay Times</p>
        <h2 id="mt">${esc(S.paper || 'Nothing happened today. People talk about it')}</h2>
        <div class="npf"><figure><span><img src="${view().portrait(s, s)}" alt=""></span><figcaption>${esc(tname(s.id))}${x && x.open ? '' : ', closed today'}</figcaption></figure><div><p><b>${fact}</b></p>${story ? `<p>${esc(story)}</p>` : ''}</div></div>
        <div class="np3"><div><small>Today</small><b class="${P < 0 ? 'badt' : ''}">${sgn(P)}</b><small>₱${num(S.cash)} in hand</small></div><div><small>${one ? stock ? 'Your guess' : 'Your service' : 'All stars'}</small>${!Q.length ? '<b>Closed</b>' : one ? threeS(got) : `<b>${got} of ${Q.length * 3}</b>`}<small>${!Q.length ? 'no stars today' : one ? ['', 'far off', 'close', 'just right'][got] : many(Q.length, 'shop') + ' open'}</small></div><div><small>Tomorrow</small>${ic(W[0], 30)}<small><b>${W[1]}</b></small></div></div>
        ${W[2] ? `<p class="npt2"><b>${dn(nx)}:</b> ${esc(W[2])}</p>` : ''}
        ${shops()}${S.race ? `<section class="npb"><h3>This week</h3><p class="npr"><span>You sold</span><b>₱${num(S.race.you)}</b></p><p class="npr"><span>${Sim.RIVAL.name} sold</span><b>₱${num(S.race.him)}</b></p></section>` : ''}
        ${n.length ? `<section class="npb"><h3>Do not forget</h3><ul>${n.map(t => `<li>${t}</li>`).join('')}</ul></section>` : ''}
        ${one && r && r.day === S.day ? `<section class="npb"><h3>Letters</h3><p>“${esc(r.text)}” <span class="nb">${many(r.stars, 'star')}</span></p></section>` : ''}
        ${aim()}`;
    }
    return { page };
  };
})(this);
