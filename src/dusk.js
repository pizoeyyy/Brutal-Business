// Closing time: pull the shutter down and count the money. Then comes the newspaper, and then the evening with its pages.
// Every number comes from the same rules as those pages. Only returns HTML, and never draws luck.
(function (root) {
  root.DuskPages = h => {
    const { sim, num, sgn, esc, low, tname, ic, PIC, sicon, threeS, lbar, plus, tr, pupil, pface, face, goalText, goalNow, own } = h, D = root.DATA;
    const many = (n, a, b) => `${num(n)} ${n === 1 ? a : b || a + 's'}`, first = (t, n) => (String(t).match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) || [t]).slice(0, n).join('').trim();
    const last = s => { const x = s.hist[s.hist.length - 1]; return x && x.day === sim().S.day ? x : null; }, btn = (a, t, c) => `<button type="button" class="btn ${c || 'go'}" data-dusk="${a}">${t}</button>`;
    const CUST = [['#3a7bd5', '#d99a6c', '#2b1b2e', 'short'], ['#e8743f', '#c98a5e', '#2b1b2e', 'long'], ['#8a5bd0', '#e0ac80', '#3a2320', 'bun'], ['#1d8050', '#c98a5e', '#2b1b2e', 'cap']], guest = (m, z) => face(CUST[sim().S.day % CUST.length], '#dfe6fb', m, z);
    const said = (f, t, go) => go ? `<button type="button" class="dsaid" data-go="${go}">${f}<span>${t}</span></button>` : `<div class="dsaid">${f}<span>${t}</span></div>`;
    const crewOf = s => { const x = last(s) || {}; return s.staff.map(i => sim().S.staff[i]).find(p => p && (x.who || []).includes(p.name)); };
    // ---- 1. close
    const opened = () => sim().S.shops.filter(s => (last(s) || {}).open);
    function shut() {
      const S = sim().S, L = opened(), at = S.act && S.act.k === 'shop' ? S.act.id : '', s = L.find(x => x.id === at) || L[0], p = crewOf(s), me = (last(s) || {}).owner;
      return `<div class="shutter"><div class="in"><i class="bulb"></i><i class="bulb b2"></i><div class="who">${!me && p ? face([p.look[0], p.look[1], p.look[2], p.look[3]], 'none', 1, 200) : own(200, 'none')}</div><div class="bar"><h2>Closing time</h2><p>Pull the shutter down</p></div><div class="what">${PIC(sicon(s.type), 200)}</div></div><div class="sl" id="slat"></div><button type="button" class="hd" data-dusk="shut" aria-label="Pull the shutter down"></button><i class="ar">${ic('<path d="M12 3v17M5 13l7 7 7-7"/>', 44)}</i></div>`;
    }
    // ---- 2. count
    function goalCard() { // what you are saving or working for, with a bar
      const g = sim(), S = g.S, box = (pic, t, f, x) => `<div class="dg">${pic}<b>${t}</b>${f === null ? '' : lbar(Math.max(.02, Math.min(1, f)))}<small>${x}</small></div>`;
      if (g.learning()) return box(PIC({ guess: sicon(S.shops[0].type), price: 'board', gear: 'rack', help: 'table', rest: 'hammock' }[g.step().id] || 'board', 52), 'Your goal', null, esc(g.stepGoal()));
      const n = g.treeNext(); if (n) { const e = n.x.now, pay = n.x.L.find(q => q.k === 'pay'); return box(PIC(sicon(n.x.to), 52), `Next: ${low(D.TYPES[n.x.to].name)}`, n.x.f, n.x.ready ? 'It is ready' : e.k === 'pay' ? `₱${num(Math.max(0, S.cash))} of ₱${num(n.x.plan.cost)}` : `${esc(e.now || e.t)}${/^[\d,]+ of [\d,]+/.test(e.s) ? `: ${/^[\d,]+ of [\d,]+/.exec(e.s)[0]}` : pay && pay.done ? '. You have the money' : ''}`); }
      const w = S.shops.find(s => s.work && s.work.days > 0); if (w) return box(PIC('cone' in D ? 'cone' : 'villa', 52), 'The builders are in', 1 - Math.min(1, Math.max(0, w.work.from + w.work.days - S.day - 1) / Math.max(1, w.work.days)), `${esc(tname(w.id))}: ${many(Math.max(1, w.work.from + w.work.days - S.day - 1), 'more day')}`);
      const x = S.guide && S.shops.length === 1 && h.nextShop(); if (x && g.unlocked('offers') && !x.d.paid) return box(PIC(sicon(D.TYPES[x.id] ? x.id : 'stand'), 52), `Next: ${low(tname(x.id))}`, Math.max(0, S.cash) / x.cost, `₱${num(Math.max(0, S.cash))} of ₱${num(x.cost)}`);
      const c = D.CHAPTERS[S.ch], q = !S.won && c && c.goals.find(y => g.progress(y) < y.n); return q ? box(PIC(q.k === 'free' ? 'hammock' : q.k === 'cash' ? 'till' : q.k === 'managers' ? 'table' : 'villa', 52), q.k === 'shops' ? `Grow to size ${q.n}` : goalText(q), g.progress(q) / q.n, goalNow(q)) : '';
    }
    function learnCard() { // who learned something today: one of your people, or you
      const g = sim(), S = g.S, P = Object.values(S.staff).filter(p => pupil(p) && !p.quit || p.tr && p.tr[2] === S.day && p.tr[0] < .85 && p.trained >= .85).sort((a, b) => (b.trained - tr(b)) - (a.trained - tr(a)))[0];
      if (P) { const n = Math.round(P.trained * 100); return `<div class="dg">${pface(P, 1, 52)}<b>${esc(P.name)}: ${n}%${plus(tr(P), P.trained)}</b>${lbar(P.trained, tr(P), .85)}<small>${P.trained >= .85 ? 'Can work alone now' : `At the line, ${esc(P.name)} can work alone`}</small></div>`; }
      const s = S.shops.find(q => { const x = last(q); return x && x.kn && x.kn[1] < 1; }), k = s && last(s).kn; return k ? `<div class="dg">${own(52)}<b>You: ${Math.round(k[1] * 100)}%${plus(k[0], k[1])}</b>${lbar(k[1], k[0])}<small>How well you know your ${esc(low(D.TYPES[s.type].name))}</small></div>` : '';
    }
    function dark() { // of many shops, the one that needs your eyes tonight: { s, text }
      const g = sim(), S = g.S; if (S.shops.length < 2) return null; const L = S.shops.map(s => { const x = last(s), y = g.shopWhy(s)[0], u = g.loose(s), idle = g.idle(s, S.day) || s.work || s.party && s.party.day > S.day; if (!x || idle) return null; const p = Math.round(x.profit), k = !x.open ? 3 : p < 0 ? 2 + Math.min(.9, -p / 1e5) : u > .05 ? 1 + u : 0;
        return k ? { s, k, text: !x.open ? 'Nobody was there, so it stayed closed.' : u > .05 && (p >= 0 || !y) ? `You were not there for ${many(g.unseen(s), 'day')}. It gets careless.` : p < 0 ? `It lost ₱${num(-p)}. ${y ? first(y.text, 1) : ''}` : '' } : null; }).filter(Boolean); return L.sort((a, b) => b.k - a.k)[0] || null;
    }
    function count(paper) {
      const g = sim(), S = g.S, P = Math.round(g.whyDay().P), one = S.shops.length === 1, s = S.shops[0], x = last(s), L = one && x && x.open ? g.lesson(s) : null, G = S.guide || {}, O = opened(), away = S.act && S.act.k === 'rest' && !S.sick && O.some(q => !last(q).owner && last(q).profit > 0) && P > 0, bad = dark();
      const num1 = `<div class="dbig"><b class="cnt ${P < 0 ? 'badt' : 'goodt'}" data-n="${P}">${sgn(P)}</b></div>`;
      const icons = one ? '' : `<div class="dsh">${S.shops.slice(0, 12).map(q => { const y = last(q), off = !y || !y.open; return `<span class="${bad && bad.s === q ? 'dk' : off ? 'of' : ''}" title="${esc(tname(q.id))}">${PIC(sicon(q.type), 38)}</span>`; }).join('')}</div>${S.shops.length > 12 ? `<p class="dim mid">And ${S.shops.length - 12} more</p>` : ''}`;
      const next = btn('paper', paper ? 'Read the paper' : 'Go on to the evening');
      if (away) { // the point of the whole game: it earned money and you were not there
        const best = O.filter(q => !last(q).owner).sort((a, b) => last(b).profit - last(a).profit)[0], y = last(best), p = crewOf(best), oops = y.oops || 0, c = D.CHAPTERS[S.ch], q = !g.learning() && !S.won && c && c.goals.find(z => z.k === 'free' && g.progress(z) < z.n), n = q ? Math.min(q.n, S.free) : 0;
        return `${p ? `<div class="mid">${pface(p, 1, 86)}</div>` : ''}<h2>${one ? 'Your shop ran without you' : `${O.length === 1 ? 'One shop' : `${O.length} shops`} ran without you`}</h2><p class="mid">You stayed home. ${one && p ? `${esc(p.name)} sold ${num(y.units || 0)} ${(y.units || 0) === 1 ? D.TYPES[best.type].item : D.many(D.TYPES[best.type].item)}${oops > 0 ? `, with ${many(oops, 'mistake')}` : ' without a mistake'}.` : `${num(O.reduce((a, z) => a + (last(z).units || 0), 0))} customers were served.`}</p>${num1}${icons}${q ? q.n <= 7 ? `<div class="ddots" role="img" aria-label="${n} of ${q.n} days">${[...Array(q.n)].map((_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</div><p class="dim mid">${n} of ${q.n} days away in a row. That is your big goal.</p>` : `${lbar(n / q.n)}<p class="dim mid">${n} of ${q.n} days away in a row. That is your big goal.</p>` : ''}${bad ? said(PIC(sicon(bad.s.type), 48), `<b>${esc(tname(bad.s.id))}.</b> ${esc(bad.text)}`, `shops:${bad.s.id}:log`) : ''}${next}`;
      }
      const line = !O.length ? said(own(52), 'Nothing was open today. Rent and food still cost money.') : one ? L ? said(guest(L.stars > 2 ? 1 : L.stars > 1 ? 0 : -1, 52), `${G.record ? '<b class="goodt">Your best day so far!</b> ' : ''}${esc(first(L.text, 2))}`) : '' : bad ? said(PIC(sicon(bad.s.type), 48), `<b>${esc(tname(bad.s.id))}.</b> ${esc(bad.text)}`, `shops:${bad.s.id}:log`) : P < 0 ? said(guest(0, 52), 'No shop lost money today, but your other costs were higher than what the shops earned.') : said(guest(1, 52), 'Every shop did well today. Nothing is wrong.');
      const cards = [goalCard(), learnCard()].filter(Boolean);
      return `<p class="dim mid">${one ? 'You kept today' : `Your ${S.shops.length} businesses. You kept today`}</p>${num1}${L ? `<div class="mid dst">${threeS(L.stars)}</div>` : ''}${icons}${line}${cards.length ? `<div class="dgr n${cards.length}">${cards.join('')}</div>` : ''}${next}`;
    }
    return { shut, count, opened };
  };
})(this);
