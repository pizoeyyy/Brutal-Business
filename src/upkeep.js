// The Upgrades tab of the evening: what is wearing out, what your goal still needs, and the best thing to buy. Only returns HTML.
(function (root) {
  root.UpkeepPages = h => {
    const { sim, num, low, esc, PIC, sicon, tname } = h, D = root.DATA, ROM = ['I', 'II', 'III', 'IV', 'V'], many = (n, w, p) => `${n} ${n === 1 ? w : p || w + 's'}`;
    const brs = n => many(n, 'branch', 'branches');
    function thing(x, all) { // one thing that wears down: how it is, how long it lasts, and one button
      const g = sim(), room = x.k === 'place', G = room ? null : D.GEAR[x.s.type].find(q => q[0] === x.k), bad = x.at < (room ? 55 : 30), poor = g.S.cash < x.c, say = room ? x.at < 55 ? 'Something can break any day' : x.at < 70 ? 'Slower work, fewer customers soon' : 'In order' : x.at <= 0 ? 'Broken. It does nothing now' : x.at < 30 ? 'Worn out. It only helps half' : `Worn out in about ${many(x.days, 'day')}`;
      return `<div class="kp ${bad ? 'bad' : x.due ? 'mid' : ''}">${PIC(room ? 'bench' : G[2], 40)}<span><b>${room ? 'Walls, floor and pipes' : esc(G[1])}</b>${all ? `<small class="wh">${esc(tname(x.s.id))}</small>` : ''}<div class="meter ${bad ? 'bad' : x.due ? 'mid' : ''}"><i style="width:${Math.max(3, Math.round(x.at))}%"></i></div><small>${Math.round(x.at)}%. ${say}</small></span>${x.at < (room ? 95 : 80) ? `<button type="button" class="btn ${x.due && !poor ? '' : 'soft'}" ${room ? `data-fix="${x.s.id}"` : `data-again="${x.s.id}:${x.k}"`} ${poor ? 'disabled' : ''}>${room ? 'Repair' : 'Renew'}<small>₱${num(x.c)}</small></button>` : '<em aria-label="Fine">✓</em>'}</div>`;
    }
    function care(L, all) { // maintenance. L: the shops
      const g = sim(), S = g.S, X = L.flatMap(s => g.wearList(s)).sort((a, b) => b.due - a.due || a.at - b.at), due = X.filter(x => x.due), now = due.filter(x => !g.byDay(x.s, x.k)), later = due.filter(x => !now.includes(x)), sum = due.reduce((a, x) => a + x.c, 0), rest = X.filter(x => !x.due), day = L.reduce((a, s) => a + g.careCost(s), 0), on = L.every(s => s.care), top = all ? now.slice(0, 5) : now;
      return `<section class="kpb"><div class="kph"><h3>Maintenance</h3><b class="${now.length ? 'badt' : 'goodt'}">${now.length ? `${many(now.length, 'thing')} to fix` : later.length ? 'Nothing for tonight' : 'Everything works'}</b></div>${top.map(x => thing(x, all)).join('')}${now.length > top.length ? `<p class="dim">And ${now.length - top.length} more.</p>` : ''}${later.length ? `<details class="more" data-keep="later"><summary>Your people ask you about ${many(later.length, 'thing')} during the day</summary>${later.slice(0, 8).map(x => thing(x, all)).join('')}</details>` : ''}${due.length > 1 ? `<button type="button" class="btn ${now.length ? 'go' : 'soft'}" data-fixall="${all ? 'all' : L[0].id}" ${S.cash < sum ? 'disabled' : ''}>Fix all ${due.length}, ₱${num(sum)}</button>` : ''}${rest.length ? `<details class="more" data-keep="fine"><summary>${many(rest.length, 'thing')} still fine</summary>${rest.slice(0, 12).map(x => thing(x, all)).join('')}</details>` : ''}
        ${!all && due.length && h.soon(L[0]) ? `<p class="slip">Soon this shop becomes ${h.soon(L[0])}. Then its equipment is sold for less than half, so fix only what is worn out.</p>` : ''}<label class="chk"><input type="checkbox" data-care="${all ? 'all' : L[0].id}" ${on ? 'checked' : ''} ${S.office.ops ? 'disabled' : ''}><span>Maintain ${all ? 'every shop' : 'it'} every day, ₱${num(day)}<br><small class="dim">Equipment then lasts half as long again.</small></span></label></section>`;
    }
    function best(s) { // the part that pays itself back first
      const g = sim(), x = g.buys(s)[0]; if (!x) return ''; const ok = x.good, poor = g.S.cash < x.cost;
      return `<section class="kpb"><div class="kph"><h3>Best upgrade now</h3><button type="button" class="link in" data-go="shops:${s.id}:gear">See all parts</button></div>${ok ? `<div class="kp good">${PIC(x.pic, 40)}<span><b>${esc(x.n)}</b><small><b class="goodt">+₱${num(Math.max(10, Math.round(x.gain / 10) * 10))} a day.</b> Paid back in ${many(x.days, 'day')}</small></span><button type="button" class="btn ${poor ? 'soft' : 'go'}" data-go="shops:${s.id}:${x.big ? `grow:${x.k}` : 'gear'}">Look<small>₱${num(x.cost)}</small></button></div>` : '<p class="dim">Nothing is worth buying today. Save your money for the goal.</p>'}</section>`;
    }
    function who(s) { // which shop this is, on what tier, and how many of them you have
      const a = sim().spotIn(s); return `<div class="kpw">${PIC(sicon(s.type), 46)}<span><b>${esc(tname(s.id))}</b><small>${a ? `Tier ${ROM[a.col]}. ` : ''}${h.br(s)}</small></span></div>`;
    }
    function page(at) { // at: the shop you look at, or '' for all of them
      const g = sim(), S = g.S, L = S.shops, s = L.length === 1 ? L[0] : L.find(q => String(q.id) === at);
      const pick = L.length === 1 ? '' : `<div class="kpp" role="group" aria-label="Which business"><button type="button" data-upat="" aria-pressed="${!s}"><b>All</b><small>${L.length} shops</small></button>${L.map(q => { const d = g.wearList(q).some(x => x.due); return `<button type="button" data-upat="${q.id}" aria-pressed="${q === s}">${PIC(sicon(q.type), 30)}<b>${esc(tname(q.id))}</b>${d && q !== s ? '<i role="img" aria-label="something to fix"></i>' : ''}</button>`; }).join('')}</div>`;
      if (s) return `${pick}${who(s)}${care([s])}${g.spotIn(s) ? h.goal(s) : ''}${best(s)}${h.extra(s)}`;
      const K = [...new Set(L.map(q => q.type))], goals = L.filter(q => g.treeGoal(q));
      return `${pick}${care(L, true)}<section class="kpb"><div class="kph"><h3>Your branches</h3><b>${L.length}</b></div>${K.map(t => { const M = L.filter(q => q.type === t), b = g.branches(t) - M.length, no = g.mayBranch(M[0]); return `<div class="kp flat">${PIC(sicon(t), 36)}<span><b>${D.TYPES[t].name}</b><small>${[...new Set(M.map(q => D.DISTRICTS[g.dist(q.id)].name))].join(', ')}${b ? `. ${b} being built` : ''}${no ? '' : `. Room for ${6 - M.length - b} more`}</small></span><strong>${M.length}</strong></div>`; }).join('')}</section>
        ${goals.length ? `<section class="kpb"><div class="kph"><h3>Your goals</h3></div>${goals.map(q => h.line(q)).join('')}</section>` : ''}`;
    }
    return { page, brs };
  };
})(this);
