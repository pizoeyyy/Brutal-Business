// The page "Next to pay" when the days run by themselves: the next 30 days in figures, the tax jar, and paying in four parts. Only returns HTML.
(function (root) {
  root.JarPages = h => {
    const { sim, num, peso, dn, dt, list, low } = h, when = n => n < 1 ? 'tonight' : n === 1 ? 'tomorrow' : `in ${n} days`, chip = (d, c) => `<span class="dday ${c || ''}"><b>${dt(d).split(' ')[0]}</b>${dt(d).split(' ')[1]}</span>`;
    function top(N) {
      const g = sim(), food = g.foodNeed(g.S.day + 1), n = N.low.n, bad = n < 0, thin = !bad && n < food; const fig = (a, b, c) => `<span>${a}<b class="${c || ''}">${b}</b></span>`;
      return `<section class="hm j30"><small>Your lowest evening in the next 30 days</small><b class="${bad ? 'neg' : ''}">${bad ? '−' : ''}₱${num(Math.abs(n))}</b><p class="j1">${dn(N.low.day)}, ${dt(N.low.day)}. ${bad ? `That much is missing if nothing changes.${N.f + N.lf < 0 ? ` An ordinary day loses about ₱${num(-(N.f + N.lf))}.` : ''}` : thin ? `Too little for a morning of supplies, ₱${num(food)}.` : 'It is enough.'}</p><p>${fig('You have', peso(N.have + N.jar))}${fig(N.earn < 0 ? 'Your days lose, about' : 'Your days bring, about', `₱${num(Math.abs(N.earn))}`)}${fig('You have to pay', `₱${num(N.sum)}`)}</p></section>
        <p class="dim">A guess: every day stays as in the last two weeks, about ${N.f + N.lf < 0 ? '−' : ''}₱${num(Math.abs(N.f + N.lf))} a day before salaries, loans and tax.${N.lf ? ' Customers who pay later are counted on the day they pay.' : ''}</p>`;
    }
    const MODE = { '': ['Off', 'Your hand stays full, but on tax day all of it goes at once'], bit: ['A little every evening', ''], all: ['All of it by tax day', ''] };
    function jar() {
      const g = sim(), S = g.S, J = S.jar || { on: '', n: 0 }, x = g.taxPage(), n = g.jarIn(), E = Math.max(1, x.left + (S.phase === 'day' ? 1 : 0)), bit = g.jarDay('bit'), all = g.jarDay('all'), got = Math.min(x.all, n + bit * E);
      const say = { '': MODE[''][1], bit: `About ₱${num(bit)} an evening. On ${dt(x.day)} about ₱${num(got)} is in it${x.all - got > 50 ? `, and ₱${num(x.all - got)} is still missing` : ', and that is enough'}`, all: all ? `About ₱${num(all)} an evening. On ${dt(x.day)} nothing is missing, but until then you have less in your hand` : `It is full already` };
      const last = J.on && J.last && S.day - J.last[0] < 2 ? J.last[1] < J.last[2] - 1 ? `<p class="slip"><span><b>Last evening: ₱${num(J.last[1])} instead of ₱${num(J.last[2])}.</b> You needed the rest for bills and for the supplies of the next morning.</span></p>` : `<p class="dim">Last evening: ₱${num(J.last[1])}.</p>` : '';
      return `<h3>Tax jar</h3><p><b class="jn">₱${num(n)}</b> of about ₱${num(x.all)} for ${dt(x.day)}</p><p>Money you put aside so that tax day does not hurt. It goes in by itself after closing, but never what you need for supplies. The tax comes out of here first.</p>${last}
        <div class="jpk" role="group" aria-label="Tax jar">${Object.keys(MODE).map(k => `<button type="button" data-do="jar:on:${k}" aria-pressed="${(J.on || '') === k}"><b>${MODE[k][0]}</b><small>${say[k]}</small></button>`).join('')}</div>
        <div class="btns jb">${[500, 2000].map(a => `<button type="button" class="btn soft" data-do="jar:in:${a}" ${S.cash < a ? 'disabled' : ''}>Put in ₱${num(a)}</button>`).join('')}${n ? `<button type="button" class="btn soft" data-do="jar:out">Take all out</button>` : ''}</div>`;
    }
    function parts(k) { // the way out, with what it costs
      const g = sim(), x = g.partsFor(k); if (!x) return ''; const d = x.days.map(dt), who = k === 'tax' ? 'the tax office' : 'Ate Liza';
      const body = `<p>₱${num(x.each)} on ${d[0]}, and the same on ${d[1]}, ${d[2]} and ${d[3]}.</p><ul class="gb"><li class="p">You need ₱${num(x.amt - x.each)} less on ${d[0]}</li><li class="c">It costs about ₱${num(x.more)} more in all</li>${k === 'tax' ? '' : '<li class="c">Miss it twice, and she never lends again</li>'}</ul>`;
      return `<div class="jpt ${x.on ? 'on' : ''}"><h4>${x.on ? 'You pay it in 4 parts' : 'Pay it in 4 parts'}</h4>${body}${x.on ? '<button type="button" class="btn soft wide" data-do="parts:tax:0">Pay all at once instead</button>' : x.ask ? `<button type="button" class="btn go wide" data-do="parts:${k}:1">Ask ${who}</button>` : g.S.famLate && k === 'family' ? '<p class="dim">You paid her late before. She wants all of it at once.</p>' : `<p class="dim">You can ask from ${dt(Math.max(1, x.from))} on.</p>`}</div>`;
    }
    function rows(body) { // the list. body(x): the page of one thing
      const g = sim(), N = g.next30(), J = g.S.jar || {}, D1 = g.dues(), T = g.taxPage(), find = x => D1.find(q => q.k === x.k && (q.kind || '') === (x.kind || '')) || { ...x, left: x.day - g.S.day }, seen = {}, id = x => { const k = x.k + (x.kind || ''); seen[k] = (seen[k] || 0) + 1; return seen[k] > 1 ? k + seen[k] : k; };
      const L = [{ id: 'jar', close: 1, face: `<span class="dday jar"><b>Tax</b>jar</span>`, t: 'Tax jar', s: J.on ? MODE[J.on][0] : g.jarIn() ? 'Nothing goes in now' : 'Put a little aside every evening', r: `₱${num(g.jarIn())}`, full: jar }, ...N.L.map(x => ({ id: id(x), close: 1, face: chip(x.day, x.after < 0 ? 'bad' : ''), t: x.name, s: x.each ? `Every day until ${dt(x.till)}, ₱${num(x.sum)} in all` : `${dn(x.day)}, ${when(x.day - g.S.day)}. Then you have <span class="${x.after < 0 ? 'badt' : ''}">${x.after < 0 ? '−\u2060' : ''}₱${num(Math.abs(x.after))}</span>`, r: `₱${num(x.each || x.amt)}`, full: () => `<h3>${x.name}, ${x.each ? 'every day' : when(x.day - g.S.day)}</h3><p><b>About ₱${num(x.each || x.amt)}</b></p>${x.k === 'tax' ? parts('tax') : x.kind === 'family' ? parts('family') : ''}${body(find(x))}` }))];
      if (!N.L.some(x => x.k === 'tax' || x.k === 'parts')) L.push({ id: 'tax', close: 1, face: chip(T.day), t: 'Tax', s: `${dn(T.day)}, ${when(T.left)}`, r: `₱${num(T.all)}`, full: () => `<h3>Tax, ${when(T.left)}</h3><p><b>About ₱${num(T.all)}</b></p>${body(D1.find(q => q.k === 'tax') || { k: 'tax', left: T.left, day: T.day, amt: T.all })}` });
      return top(N) + list('due', L);
    }
    function line() { // in Money: one line that says whether it is enough
      const g = sim(), N = g.next30(), food = g.foodNeed(g.S.day + 1), n = N.low.n; return `<button type="button" class="hr j30l" data-hub="money|dues"><span><b class="${n < food ? 'badt' : 'goodt'}">${n < 0 ? `₱${num(-n)} missing on ${dt(N.low.day)}` : n < food ? `Only ₱${num(n)} left on ${dt(N.low.day)}` : 'Enough for the next 30 days'}</b><small>${N.sum >= 1 ? `You have to pay ₱${num(N.sum)} until ${dt(N.end)}` : N.f + N.lf < 0 ? `No big bills. But every day costs you about ₱${num(-(N.f + N.lf))} more than it brings` : `No big bills until ${dt(N.end)}`}</small></span><u aria-hidden="true">›</u></button>`;
    }
    function run(code) { // { t, ding } or 'no'
      const g = sim(), [w, a, b] = code.split(':'); if (w === 'parts') { if (!g.askParts(a, b === '1')) return 'no'; return { t: a === 'family' ? 'Ate Liza said yes. “But on the day, please.”' : b === '1' ? 'The tax office agreed: four parts.' : 'You pay the tax all at once.', ding: 1 }; }
      if (a === 'on') return g.jarMode(b) ? { t: b ? 'The jar fills by itself after closing.' : 'Nothing goes into the jar now.', ding: b } : 'no'; const n = g.jarMove(a === 'in' ? +b : -1e12); return n ? { t: n > 0 ? `₱${num(n)} is in the jar.` : `You took ₱${num(-n)} out of the jar.`, ding: 1 } : 'no';
    }
    return { rows, line, run };
  };
})(this);
