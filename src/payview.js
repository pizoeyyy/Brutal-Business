// Short on payday: the list of lenders, and the dates you can move payday to. Only returns HTML.
(function (root) {
  root.PayPages = h => {
    const { sim, num, peso, dn, dt } = h, plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const WHO = { // name, good, bad
      family: ['Ate Liza, your sister', 'No interest at all.', 'All of it back in six weeks. If you are late, she never lends again.'], 56: ['5-6 lender', 'Money in a minute, no questions.', 'The most expensive. He takes his part every day, busy or not.'],
      firm: ['Company loan', 'Large, and cheaper than 5-6.', 'All of it is due at once in a year.'], dollar: ['Dollar loan', 'The lowest interest.', 'If the peso falls, you owe more.'], bank: ['Bank', 'Cheap, over twelve months.', ''],
    };
    const NO = () => ({ wait: `Your papers are with them until ${dt(sim().S.bankOk)}.`, books: 'Too slow for today, and they want a daily cash count and 30 days of records first.', slow: 'Too slow for today: they need 10 days. For the next time, plan a day at the bank.' });
    const terms = (k, x) => k === 'family' ? `₱${num(x.back)} back by ${dt(x.till)}` : k === '56' ? `₱${num(x.day)} a day for ${x.days} days, ₱${num(x.back)} in all` : `₱${num(x.day)} every four weeks, then all of it on ${dt(x.till)}`;
    function lend(gap) { // every lender, side by side
      const L = sim().lenders(gap), can = L.filter(x => !x.no), not = L.filter(x => x.no);
      return `<p>${gap > 0 ? `You need <b class="badt">₱${num(gap)}</b> more.` : 'You have enough now.'} Borrowed money is not income: all of it goes back.</p><div class="lndl">${can.map(x => { const [t, good, bad] = WHO[x.k]; return `<section class="lnd"><h3>${t}</h3><div class="pros"><span class="p">${good}</span><span class="c">${bad}</span></div>${x.amts.map(q => `<button type="button" data-lend="${x.k}|${q.a}"><b>₱${num(q.a)}</b><span>${terms(x.k, q)}${q.best ? '<em class="goodt">Cheapest that is enough</em>' : gap > 0 && !q.enough ? '<em class="badt">Not enough alone</em>' : ''}</span></button>`).join('')}</section>`; }).join('')}
        ${not.map(x => `<p class="lndn"><b>${WHO[x.k][0]}:</b> ${NO()[x.no] || x.no}</p>`).join('')}${can.length ? '' : '<p class="warnt">Nobody lends to you today.</p>'}</div>`;
    }
    function dates() {
      const g = sim(), L = g.payDates(), again = (g.S.payRow || 0) > 0;
      return `<p>Tell your people a new date. They earn on until then, so it gets more.${again ? ' <b class="badt">You also moved the last payday. This time they mind more.</b>' : ''}</p><div class="dpk">${L.map(x => `<button type="button" data-putoff="${x.n}" class="${x.ok ? 'ok' : ''}"><span><b>${dn(x.day)}, ${dt(x.day)}</b><small>${plural(x.n, 'day')} late</small></span><span class="r"><b>₱${num(x.need)} to pay</b><small class="${x.ok ? 'goodt' : 'badt'}">You may have ${peso(x.have)}</small></span></button>`).join('')}</div>
        ${L.some(x => x.ok) ? '' : '<p class="warnt">On no day does it look like enough. Borrowing is safer than a promise you cannot keep.</p>'}<p class="dim">The guess: business stays as it was in the last week. Every day costs a little trust. Break the date, and it costs much more.</p>`;
    }
    return { lend, dates };
  };
})(this);
