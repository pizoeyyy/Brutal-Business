// The card where you choose who you buy from, and the line that shows what you sell beside the main thing. Only returns HTML.
(function (root) {
  root.SupplyPages = h => {
    const { sim, num, PIC, face, sgn, low, esc } = h, D = root.DATA;
    const LOOKS = [['#2fa866', '#c98a5e', '#4a2333', 'cap'], ['#f2a01f', '#d99a6c', '#2b1b2e', 'short'], ['#3f7be8', '#e0a878', '#5a3a2a', 'bun']];
    const one = n => n < 100 ? (Math.round(n * 10) / 10).toFixed(1) : num(n);
    const near = n => n < 100 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10; // these are averages, so no false precision
    const LABEL = ['Safe, no surprises', 'Good if money is tight', 'Good for the long run'];
    function choose(k, first) { // tap one, and it is done
      const g = sim(), s = g.buysFor(k)[0], it = s ? D.TYPES[s.type].item : 'piece', L = g.sellers(k), can = first || g.sup(k).found, X = g.sellerSides(k);
      const sides = x => { const y = X[x.i], P = [], C = [], d = near(Math.abs(y.day)), save = near(Math.abs(y.later)); if (!s) return [P, C];
        (y.late ? C : P).push(y.late ? `Late 1 day in ${Math.round(1 / y.late)}, and that costs ₱${num(near(y.lose))}` : 'Always on time'); if (x.i && d) (y.day < 0 ? P : C).push(`₱${num(d)} a day ${y.day < 0 ? 'cheaper' : 'dearer'} now`); if (x.cut) P.unshift(`${Math.round(x.cut * 100)}% off for eight weeks`);
        if (x.tie < 3 && save) (x.i === 1 ? C : P).push(x.i === 1 ? 'Friendship hardly helps' : `₱${num(save)} a day less as friends`); if (x.i === 0 && !x.cheap && !x.best) C.push('Never the cheapest'); return [P, C]; };
      return `<div class="sup3" role="group" aria-label="Who you buy from">${L.filter(x => can || x.mine).map(x => { const [P, C] = sides(x); return `<button type="button" class="sel ${x.mine && !first ? 'on' : ''}" data-seller="${k}:${x.i}" aria-pressed="${x.mine && !first}">${face(LOOKS[x.i], '#dfe6fb', 1, 46)}<span><b>${x.name}</b><small>${x.mine && !first ? 'You buy here' : X[x.i] && X[x.i].late && -X[x.i].day < X[x.i].late * X[x.i].lose ? 'Late days cost more than you save' : LABEL[x.i]}${x.tie ? `. ${D.TIES[x.tie][1]}` : ''}</small></span><em><b class="${x.cheap && can ? 'goodt' : ''}">₱${one(x.now)}</b><small>one ${it}</small></em><span class="gb">${P.map(t => `<i class="p">${t}</i>`).join('')}${C.map(t => `<i class="c">${t}</i>`).join('')}</span></button>`; }).join('')}</div><p class="dim">${can ? `Cheaper and dearer mean next to ${L[0].name}. ` : ''}${first ? 'Not sure? Take the safe one.' : 'Friends need months, and visits.'}</p>`;
    }
    function side(s, nx) { // what else is on the menu, next to the amount of the main thing
      const g = sim(), t = D.TYPES[s.type], L = g.sideDay(s); if (!L.length) return '';
      const just = L.reduce((a, x) => a + x.just, 0);
      return `<div class="side"><h4>Also on the menu</h4>${L.map(({ x, m, day, n, got, left, just: j }) => { const w = g.sideSky(x, nx); return `<button type="button" class="rowb" data-side="${s.id}:${x.k}">${PIC(x.pic, 44)}<span><b>${esc(x.n)}</b><small>${day ? `${n} sold${left ? `, ${left} left over` : ''}` : m.from > g.S.day ? 'From tomorrow' : 'Nothing sold yet'}</small>${w ? `<small class="${w > 0 ? 'goodt' : 'badt'}">${w > 0 ? 'More' : 'Fewer'} people want it tomorrow</small>` : ''}</span><em>₱${num(g.itemPrice(x, m))}${day ? `<small class="${got < 0 ? 'badt' : 'goodt'}">${sgn(got)}</small>` : ''}</em></button>`; }).join('')}<p class="dim">${just ? `<b>${just} ${just === 1 ? 'person' : 'people'}</b> took ${L.length > 1 ? 'one of these' : `the ${low(L[0].x.n)}`} in place of a ${t.item}. ` : ''}You make about as much as people buy. You only choose the price.</p></div>`;
    }
    return { choose, side };
  };
})(this);
