// The charts and the voices on the evening report. Only returns HTML.
(function (root) {
  root.ReportPages = h => {
    const { sim, num, sgn, pface, esc, tname, dn, dt, PIC, sicon } = h, D = root.DATA, N = 14;
    const nice = v => { const e = 10 ** Math.floor(Math.log10(Math.max(1, v))); return [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10].map(k => k * e).find(k => k >= v); }; // a round number for the top line
    const axis = (R, at, mark) => `<div class="cx" aria-hidden="true">${R.map(r => `<span class="${r.day === at ? 'on' : ''}">${dt(r.day).split(' ')[0]}${mark && mark(r) ? '<i></i>' : ''}</span>`).join('')}</div>`;
    const col = (r, at, lab, body) => `<button type="button" data-cday="${r.day}" aria-pressed="${r.day === at}" aria-label="${lab}">${body}</button>`;
    const newOn = day => sim().allUps().filter(x => x.u.done === day), news = day => { const L = newOn(day); return L.length ? ` <b>New that day: ${esc(L.slice(0, 2).map(x => x.u.n).join(', '))}.</b>` : ''; };
    function kept(R, at) { // up is what you kept, down is what you lost
      const up = nice(Math.max(1, ...R.map(r => r.kept))), dn0 = Math.max(0, ...R.map(r => -r.kept)), down = dn0 ? nice(dn0) : 0, all = up + down, z = down / all * 100, r = R.find(x => x.day === at);
      return `<h3>What you kept each day</h3><p class="read"><b>${dn(r.day)}, ${dt(r.day)}: <span class="${r.kept < 0 ? 'badt' : 'goodt'}">${sgn(r.kept)}</span></b> from sales of ₱${num(r.sales)}, after every cost and your own food.${news(r.day)}</p>
        <div class="cc" role="group" aria-label="What you kept, day by day"><i class="g" style="bottom:100%"><s>₱${num(up)}</s></i><i class="g z" style="bottom:${z}%"></i>${down ? `<i class="g" style="bottom:0">${z > 18 ? `<s>−₱${num(down)}</s>` : ''}</i>` : ''}${R.map(x => col(x, at, `${dn(x.day)} ${dt(x.day)}: ${sgn(x.kept)}`, x.kept < 0 ? `<i class="b neg" style="top:${100 - z}%;height:${Math.max(1, -x.kept / all * 100)}%"></i>` : `<i class="b" style="bottom:${z}%;height:${Math.max(1, x.kept / all * 100)}%"></i>`)).join('')}</div>${axis(R, at, x => newOn(x.day).length)}${R.some(x => newOn(x.day).length) ? '<p class="key"><i class="k3"></i>Something new in a business that day</p>' : ''}`;
    }
    function made(s, R, at) { // too many or too few, on one look
      const t = D.TYPES[s.type], w = t.stock ? 'Made' : 'Served', top = nice(Math.max(1, ...R.map(r => Math.max(r.made, r.want)))), r = R.find(x => x.day === at), d = r.want - r.made;
      return `<h3>${t.stock ? 'Too many or too few?' : 'Did you serve everybody?'}</h3><p class="read">${r.open ? `<b>${dn(r.day)}, ${dt(r.day)}: ${num(r.want)} wanted, ${num(r.made)} ${w.toLowerCase()}.</b> ${Math.abs(d) <= Math.max(3, r.want * .08) ? 'Just right.' : d > 0 ? `${num(d)} too few.` : t.stock ? `${num(-d)} too many.` : ''}` : `<b>${dn(r.day)}, ${dt(r.day)}:</b> ${r.none ? 'not written down' : 'closed'}`}</p>
        <p class="key"><i class="k1"></i>${w}<i class="k2"></i>Wanted</p><div class="cc" role="group" aria-label="${w} and wanted, day by day"><i class="g" style="bottom:100%"><s>${num(top)}</s></i><i class="g z" style="bottom:0"></i>${R.map(x => col(x, at, `${dn(x.day)} ${dt(x.day)}: ${x.open ? `${w} ${x.made}, wanted ${x.want}` : x.none ? 'not written down' : 'closed'}`, x.open ? `<i class="b two" style="bottom:0;height:${Math.max(1, x.made / top * 100)}%"></i><i class="dot" style="bottom:${x.want / top * 100}%"></i>` : '')).join('')}</div>${axis(R, at)}`;
    }
    function each(at) { // which business made the money this week. Tap one to see its days
      const g = sim(), L = g.S.shops.map(s => ({ s, v: g.health7(s).week })).sort((a, b) => b.v - a.v), top = Math.max(1, ...L.map(x => Math.abs(x.v))), show = L.length > 8 ? L.slice(0, 4).concat(L.slice(-4)) : L;
      return `<h3>Each business, seven days</h3><div class="eb" role="group" aria-label="Pick a business">${show.map((x, i) => `${L.length > 8 && i === 4 ? `<p class="dim">${L.length - 8} more in between</p>` : ''}<button type="button" data-cshop="${x.s.id}" aria-pressed="${x.s.id === at}">${PIC(sicon(x.s.type), 30)}<span>${esc(tname(x.s.id))}<i class="${x.v < 0 ? 'neg' : ''}" style="width:${Math.max(1.5, Math.abs(x.v) / top * 100)}%"></i></span><b>${sgn(x.v)}</b></button>`).join('')}</div>`;
    }
    function charts(e) { // e: day, shop
      const g = sim(), S = g.S, R = g.lastDays(N); if (R.length < 2) return '<p class="dim">Charts start after two days.</p>'; const s = g.shop(e.shop) || S.shops[0], at = R.some(r => r.day === e.day) ? e.day : R[R.length - 1].day, Q = g.shopDays(s, N), t = D.TYPES[s.type];
      return `<div class="charts">${S.office.marketing ? `<button type="button" class="hl" data-hub="firm|rep:marketing">${pface(S.office.marketing, 1, 44)}<span><b>The week of every business</b><small>From ${esc(S.office.marketing.name)}, marketing: who bought, and who left</small></span><u aria-hidden="true">›</u></button>` : ''}<section>${kept(R, at)}</section>${S.shops.length > 1 ? `<section>${each(s.id)}</section>` : ''}<section>${S.shops.length > 1 ? `<p class="dim">${esc(tname(s.id))}</p>` : ''}${made(s, Q, at)}</section>${h.ups(3)}</div>
        <details class="more" data-keep="nums"><summary>The same as numbers</summary><table class="nt"><thead><tr><th>Day</th><th>Kept</th><th>${t.stock ? 'Made' : 'Served'}</th><th>Wanted</th></tr></thead><tbody>${R.map((r, i) => `<tr><td>${dn(r.day)} ${dt(r.day)}</td><td>${sgn(r.kept)}</td><td>${Q[i].open ? num(Q[i].made) : '–'}</td><td>${Q[i].open ? num(Q[i].want) : '–'}</td></tr>`).reverse().join('')}</tbody></table></details>`;
    }
    function voices(all) { // what your people say, and one tap to do something about it
      const g = sim(), L = g.allTalk(), many = g.S.shops.length > 1, show = all ? L : L.slice(0, 5); if (!L.length) return '<p class="dim">Nobody worked for you today, so nobody has anything to tell.</p>';
      const btn = x => !x.go ? '' : `<button type="button" class="link in" data-go="${x.go}">${x.k === 'till' ? 'Ask about it' : x.label || { worn: 'See the store', old: 'See the store', price: 'Look at the price', side: 'See the menu' }[x.k] || 'Look'}</button>`;
      return `<div class="vcs">${show.map(x => `<div class="vc">${pface(x.p, x.mood, 48)}<div><b>${esc(x.p.name)}</b>${many ? `<small>${esc(tname(x.s.id))}</small>` : ''}<p>“${esc(x.text)}”</p>${btn(x)}</div></div>`).join('')}</div>${L.length > show.length ? `<button type="button" class="more1" data-voices="1">Hear ${L.length - show.length} more</button>` : ''}<p class="dim">They tell you what they saw. Compare it with the numbers: not everybody says everything.</p>`;
    }
    return { charts, voices };
  };
})(this);
