// The suppliers of one shop: who brings the things you sell, how well they know you, and who else there is. Only returns HTML.
(function (root) {
  root.SellerPages = h => {
    const { sim, num, esc, low, face, D, when } = h, S = () => sim().S, one = n => n < 100 ? (Math.round(n * 10) / 10).toFixed(1) : num(n), key = s => D.TYPES[s.type].style;
    function row(s) { // on the page of the shop
      const g = sim(), k = key(s), p = g.sup(k), i = p.at, late = (g.T.shops[s.id] || {}).late, t = g.tie(p.warm[i]); return `<button type="button" class="supr" data-pt="sup">${face(h.SU().LOOKS[i], '#dfe6fb', late ? -1 : t > 0 ? 1 : 0, 50)}<span><small>You buy from</small><b>${esc(D.SUPPLIERS[k][i])}</b><small class="${late ? 'badt' : ''}">${late ? 'Came late today' : D.TIES[t][1]}</small></span><em>₱${one(g.unitCost(s))}<small>one ${D.TYPES[s.type].item}</small></em><u aria-hidden="true">›</u></button>`;
    }
    function page(s) {
      const g = sim(), k = key(s), p = g.sup(k), n = D.SUPPLIERS[k][p.at], L = g.buysFor(k), day = Math.round(g.dayFrom(k, p.at)), learn = g.learning(), pl = g.planned('errand', 'tie-sup-' + k), find = g.planned('errand', 'tie-find-' + k), c = g.giftCost('sup-' + k), gave = p.gift !== undefined && S().day - p.gift < 28, b = S().office.buyer;
      return `<div class="ms"><p>${L.length > 1 ? `They bring ${low(D.STYLES[k].name)} to ${L.length} of your shops` : 'They bring what you sell'}, for about <b>₱${num(day)}</b> a day.</p>${h.SU().choose(k, false)}${learn ? '' : b ? `<p class="dim">${esc(b.name)} from your office visits them and looks for better prices.</p>` : `<div class="two"><button type="button" class="btn soft" ${pl ? `data-pickday="tie-sup-${k}"` : `data-visit="sup-${k}"`}>${pl ? `You visit ${when(pl)}` : 'Visit them<br><span class="sub">takes one day, lowers the price</span>'}</button><button type="button" class="btn soft" data-present="sup-${k}" ${gave || S().cash < c ? 'disabled' : ''}>${gave ? 'Gift given' : `Send a gift<br><span class="sub">₱${num(c)}</span>`}</button></div>${p.found ? '<p class="dim">Tap somebody else, and you buy there from tomorrow.</p>' : `<button type="button" class="btn soft" ${find ? `data-pickday="tie-find-${k}"` : `data-visit="find-${k}"`}>${find ? `You look around ${when(find)}` : `Look for somebody else<br><span class="sub">You only know ${esc(n)}. Takes one day</span>`}</button>`}`}</div>`;
    }
    return { row, page };
  };
})(this);
