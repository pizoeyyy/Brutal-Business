// Before and after an upgrade: the picture, the numbers, and an honest answer. Only returns HTML.
(function (root) {
  root.UpPages = h => {
    const { sim, view, num, sgn, esc, low, tname, dn, dt, when, bars } = h, D = root.DATA, up1 = n => n > 9 ? num(Math.round(n)) : num(Math.round(n * 10) / 10), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const pic = (s, q, t) => `<figure><img src="${view().portrait(s, q)}" alt=""><figcaption>${t}</figcaption></figure>`, wasOf = (s, u) => ({ ...s, type: u.was.type, level: u.was.level, gear: Object.fromEntries(u.was.gear.split(' ').filter(Boolean).map(k => [k, 1])), use: {}, fl: u.was.fl, size: u.was.size, menu: undefined, missing: {} });
    const nowOf = (s, u) => { const L = s.ups, i = L.indexOf(u); return i > 0 ? wasOf(s, L[i - 1]) : { ...s, use: {} }; }; // how it looked before the next one
    const row = (t, a, b, c) => `<tr><th scope="row">${t}</th><td>${a}</td><td class="${c || ''}">${b}</td></tr>`, cl = (a, b) => b > a ? 'goodt' : b < a ? 'badt' : '';
    function ahead(s, k) { // before you pay: what it is now, and what to expect
      const g = sim(), t = D.TYPES[s.type], x = g.upGuess(s, k), q = g.upShop(s, k), path = k.startsWith('path:'), c = path ? g.workCost(s, k) : g.fullCost(s, k); if (g.S.day < 1) return ''; /* with the sales you lose while they build */
      const say = !x ? 'After two open days you see here what to expect.' : `${x.why ? `${x.why[0].toUpperCase() + x.why.slice(1)}${/\.$/.test(x.why) ? '' : '.'} ` : ''}${x.gain > 0 && !path && !['size', 'fl'].includes(k) ? `<b>Paid back in about ${many(Math.ceil(c / x.gain), 'day')}.</b>` : x.gain <= 0 && !path ? '<b class="badt">Now it would not earn its money back.</b>' : ''}`;
      return `<div class="upx"><div class="upics">${pic(s, { ...s, use: {} }, 'Now')}<i aria-hidden="true">›</i>${pic(s, q, 'After')}</div>${x ? `<table class="upt"><thead><tr><td></td><th>Now</th><th>After, about</th></tr></thead><tbody>${path ? '' : row(`${(q => q[0].toUpperCase() + q.slice(1))(D.many(t.item))} sold a day`, up1(x.now.people), up1(x.then.people), cl(up1(x.now.people), up1(x.then.people)) && cl(x.now.people, x.then.people))}${row('The shop makes a day', sgn(Math.round(x.now.kept)), sgn(Math.round(x.then.kept / 10) * 10), cl(x.now.kept, x.then.kept))}</tbody></table>` : ''}<p>${say}</p></div>`;
    }
    function verdict(s, u) {
      const y = sim().upSays(s, u); if (!y) return ''; const p = Math.round(y.up * 100), path = u.k.startsWith('path:'), days = u.a.n, wait = days < 7 ? ` ${many(7 - days, 'more open day')} until the week is full.` : '';
      const ppl = path || Math.abs(p) < 5 ? '' : `about ${Math.abs(p)}% ${p > 0 ? 'more' : 'fewer'} people`, cash = y.sure ? `<b class="${y.gain > 0 ? 'goodt' : 'badt'}">₱${num(Math.abs(y.gain))} a day ${y.gain > 0 ? 'more' : 'less'}</b> for you` : '';
      const fair = y.also.some(x => /days$/.test(x[0])) ? 'On days like before, that is' : 'That is';
      return `<p class="upv">${ppl || cash ? `${fair} ${[ppl, cash].filter(Boolean).join(', and ')}.` : days < 7 ? '' : 'No clear difference in the number of people.'}${y.sure ? y.days ? ` At this rate it is paid back in ${many(y.days, 'day')}.` : '' : days < 4 ? '' : ' The money goes up and down more than this by itself, so nobody can say yet if the shop makes more.'}${wait}</p>`;
    }
    function days(u, brief) { // seven days before, seven after, and what an ordinary day before was
      if (!u.b.d || !u.a || !u.a.d) return ''; const L = u.b.d.concat(u.a.d), up = Math.max(1, u.b.kept, ...L.map(x => x[1])), dn0 = Math.max(0, -u.b.kept, ...L.map(x => -x[1])), all = up + dn0, z = dn0 / all * 100, one = (x, c) => `<div title="${dn(x[0])} ${dt(x[0])}: ${sgn(x[1])}"><i class="${c}${x[1] < 0 ? ' neg' : ''}" style="${x[1] < 0 ? `top:${100 - z}%` : `bottom:${z}%`};height:${Math.max(1.5, Math.abs(x[1]) / all * 100)}%"></i></div>`;
      return `<div class="upd" role="img" aria-label="What the shop made. Before: ${u.b.d.map(x => sgn(x[1])).join(', ')}. After: ${u.a.d.map(x => sgn(x[1])).join(', ')}"><u style="bottom:${z}%"></u><s style="bottom:${(u.b.kept + dn0) / all * 100}%"></s><div class="g">${u.b.d.map(x => one(x, 'b')).join('')}</div><div class="g">${u.a.d.map(x => one(x, 'a')).join('')}</div></div><div class="updx" aria-hidden="true"><span>Before</span><span>After</span></div>${brief ? '' : `<p class="dim">What the shop made each day. The dashed line is an ordinary day before: ${sgn(u.b.kept)}.</p>`}`;
    }
    function result(s, u, o) { // what it really brought. o.card: only the main things
      const t = D.TYPES[s.type], a = u.a, b = u.b, y = sim().upSays(s, u), S = sim().S; if (!a) return `<div class="upx"><p>${u.done > S.day ? 'It arrives tomorrow.' : 'No open day since then.'} After that you see here what changed.</p></div>`;
      const path = u.k.startsWith('path:'), what = path ? 'Sold a day' : `${(q => q[0].toUpperCase() + q.slice(1))(D.many(t.item))} sold a day`;
      return `<div class="upx ${o && o.card ? 'brief' : ''}"><div class="upics">${pic(s, wasOf(s, u), 'Before')}<i aria-hidden="true">›</i>${pic(s, nowOf(s, u), 'After')}</div><table class="upt"><thead><tr><td></td><th>${many(b.n, 'day')} before</th><th>${many(a.n, 'day')} after</th></tr></thead><tbody>${row(what, up1(b.people), up1(a.people), path ? '' : cl(b.people, a.people))}${o && o.card ? '' : row('Sales a day', `₱${num(b.sales)}`, `₱${num(a.sales)}`, cl(b.sales, a.sales))}${row('The shop makes a day', sgn(b.kept), sgn(a.kept), cl(b.kept, a.kept))}</tbody></table>${verdict(s, u)}${days(u, o && o.card)}
        ${o && o.card ? '</div>' : `${y.also.length ? `<div class="upa"><b>What else was different</b>${y.also.map(x => `<p><span>${esc(x[0])}</span>${esc(x[1])}</p>`).join('')}</div>` : ''}<p class="dim">${u.cost ? `It cost ₱${num(u.cost)}.` : ''}${u.guess !== null && u.guess > 0 && !path ? ` The guess was ₱${num(u.guess)} a day more.` : ''}</p></div>`}`;
    }
    function short(s, u) { // one line for a list
      const y = sim().upSays(s, u); if (!y) return u.done > sim().S.day ? 'Arrives tomorrow' : `Since ${dt(u.done)}`; const p = Math.round(y.up * 100); return u.a.n < 7 ? `Day ${u.a.n} of 7` : y.sure ? `<span class="${y.gain > 0 ? 'goodt' : 'badt'}">${y.gain > 0 ? '+' : '−'}₱${num(Math.abs(y.gain))} a day</span>` : u.k.startsWith('path:') || Math.abs(p) < 5 ? 'No clear difference' : `<span class="${p > 0 ? 'goodt' : 'badt'}">${p > 0 ? '+' : '−'}${Math.abs(p)}% people</span>`;
    }
    function page(s) { const L = (s.ups || []).filter(u => u.b); return `<div class="sec">${L.length ? h.list('ups', L.map(u => ({ id: `${u.k}.${u.done}`, close: 1, face: h.PIC(face(s, u), 40), t: u.n, s: dt(u.done), r: short(s, u), full: () => `<h3 class="padx">${esc(u.n)}</h3>${result(s, u)}` }))) : `<p>Nothing to compare yet. Buy equipment, make it bigger, or take a step of its tree. Then you see here seven days before next to seven days after.</p>`}</div>`; }
    const face = (s, u) => u.k.startsWith('path:') ? h.sicon(u.k.slice(5)) : u.k === 'size' ? 'table' : u.k === 'fl' ? 'villa' : (D.GEAR[u.was.type].find(x => x[0] === u.k) || [])[2] || 'table';
    function latest(n) { // the newest ones, in the charts
      const g = sim(), L = g.allUps().slice(0, n); return !L.length ? '' : `<section class="upl"><h3>Before and after an upgrade</h3><div class="list">${L.map(({ s, u }) => `<button type="button" class="rowb" data-go="shops:${s.id}:ups:${u.k}.${u.done}">${h.PIC(face(s, u), 40)}<span><b>${esc(u.n)}</b><small>${g.S.shops.length > 1 ? esc(tname(s.id)) + ', ' : ''}${dt(u.done)}</small></span><em>${short(s, u)}</em></button>`).join('')}</div></section>`;
    }
    return { ahead, result, page, latest, short };
  };
})(this);
