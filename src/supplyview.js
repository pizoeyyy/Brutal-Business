// The card where you choose who you buy from, and the line that shows what you sell beside the main thing. Only returns HTML.
(function (root) {
  root.SupplyPages = h => {
    const { sim, num, PIC, face, sgn, low, esc } = h, D = root.DATA;
    const LOOKS = [['#2fa866', '#c98a5e', '#4a2333', 'cap'], ['#f2a01f', '#d99a6c', '#2b1b2e', 'short'], ['#3f7be8', '#e0a878', '#5a3a2a', 'bun']], SAY = ['Always on time.', 'Cheap, but late about 1 day in 20. Then half the morning is lost.', 'Always on time. Cheapest once you are friends.'];
    const one = n => n < 100 ? (Math.round(n * 10) / 10).toFixed(1) : num(n);
    function choose(k, first) { // tap one, and it is done
      const g = sim(), s = g.buysFor(k)[0], it = s ? D.TYPES[s.type].item : 'piece', L = g.sellers(k), can = first || g.sup(k).found;
      return `<div class="sup3" role="group" aria-label="Who you buy from">${L.filter(x => can || x.mine).map(x => `<button type="button" class="sel ${x.mine && !first ? 'on' : ''}" data-seller="${k}:${x.i}" aria-pressed="${x.mine && !first}">${face(LOOKS[x.i], '#dfe6fb', 1, 46)}<span><b>${x.name}</b><small>${SAY[x.i]}</small>${x.cut ? `<small class="goodt">${Math.round(x.cut * 100)}% off for eight weeks</small>` : ''}</span><em><b class="${x.cheap && can ? 'goodt' : ''}">₱${one(x.now)}</b><small>now</small><b class="${x.best && can ? 'goodt' : ''}">₱${one(x.then)}</b><small>as friends</small></em></button>`).join('')}</div><p class="dim">The price is what one ${it} costs you. Friends need months, and visits.</p>`;
    }
    function side(s, nx) { // what else is on the menu, next to the amount of the main thing
      const g = sim(), t = D.TYPES[s.type], L = g.sideDay(s); if (!L.length) return '';
      const just = L.reduce((a, x) => a + x.just, 0);
      return `<div class="side"><h4>Also on the menu</h4>${L.map(({ x, m, day, n, got, left, just: j }) => { const w = g.sideSky(x, nx); return `<button type="button" class="rowb" data-side="${s.id}:${x.k}">${PIC(x.pic, 44)}<span><b>${esc(x.n)}</b><small>${day ? `${n} sold${left ? `, ${left} left over` : ''}` : m.from > g.S.day ? 'From tomorrow' : 'Nothing sold yet'}</small>${w ? `<small class="${w > 0 ? 'goodt' : 'badt'}">${w > 0 ? 'More' : 'Fewer'} people want it tomorrow</small>` : ''}</span><em>₱${num(g.itemPrice(x, m))}${day ? `<small class="${got < 0 ? 'badt' : 'goodt'}">${sgn(got)}</small>` : ''}</em></button>`; }).join('')}<p class="dim">${just ? `<b>${just} ${just === 1 ? 'person' : 'people'}</b> took ${L.length > 1 ? 'one of these' : `the ${low(L[0].x.n)}`} in place of a ${t.item}. ` : ''}You make about as much as people buy. You only choose the price.</p></div>`;
    }
    return { choose, side };
  };
})(this);
