// The card where you choose who you buy from, and the line that shows what you sell beside the main thing. Only returns HTML.
(function (root) {
  root.SupplyPages = h => {
    const { sim, num, PIC, face, sgn, low, esc } = h, D = root.DATA;
    const LOOKS = [['#2fa866', '#c98a5e', '#4a2333', 'cap'], ['#f2a01f', '#d99a6c', '#2b1b2e', 'short'], ['#3f7be8', '#e0a878', '#5a3a2a', 'bun']];
    const one = n => n < 100 ? (Math.round(n * 10) / 10).toFixed(1) : num(n);
    const near = n => n < 100 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10; // these are averages, so no false precision
    const LABEL = ['Safe, no surprises', 'Good if money is tight', 'Good for the long run'];
    function bar(w, was) { // the friendship in four steps. was: where it stood before, so the new part shows in green
      const T = D.TIES, a = was === undefined ? w : was, at = (v, i) => Math.round(Math.max(0, Math.min(1, (v - T[i][0]) / ((T[i + 1] || [100])[0] - T[i][0]))) * 100), n = T.length - 1;
      return `<span class="ties" role="img" aria-label="${T[sim().tie(w)][1]}, ${Math.round(w)} of 100">${T.slice(0, n).map((t, i) => `<i style="--a:${at(a, i)}%;--b:${at(w, i)}%"></i>`).join('')}</span>`;
    }
    const weeks = d => d < 11 ? `${d} days` : `${Math.round(d / 7)} weeks`;
    function step(k, i) { // under the bar of the one you buy from: what comes next, and what it takes
      const b = sim().knowsYou(k, i), v = b.visits === 1 ? '1 visit' : `${b.visits} visits`, next = b.next ? `Next: “${b.next}”${near(b.save) ? `, ₱${num(near(b.save))} a day less` : ''}. Takes ${v}${b.days ? ` or ${weeks(b.days)}` : ''}.` : 'You cannot be closer.';
      return `${next}${b.left === null ? '' : b.left >= 0 ? ` Visit again within ${weeks(Math.max(1, b.left)).replace(/^1 days/, '1 day')}, or it fades.` : ' <b class="badt">It is fading. Visit them.</b>'}`;
    }
    function met(x) { const el = x.go ? 'button' : 'div'; return `<${el} class="duer met" ${x.go ? `type="button" data-go="${x.go}"` : ''}><small>${esc(x.name)} was happy with you</small>${bar(x.w, x.a)}<b>${D.TIES[sim().tie(x.w)][1]}${sim().tie(x.w) > sim().tie(x.a) ? '. New!' : ''}</b>${x.go ? '<u aria-hidden="true">›</u>' : ''}</${el}>`; }
    function choose(k, first) { // tap one, and it is done
      const g = sim(), s = g.buysFor(k)[0], it = s ? D.TYPES[s.type].item : 'piece', L = g.sellers(k), can = first || g.sup(k).found, X = g.sellerSides(k);
      const save = x => X[x.i] ? near(Math.abs(X[x.i].later)) : 0;
      const sides = x => { const y = X[x.i], P = [], C = [], d = near(Math.abs(y.day)), sv = save(x); if (!s) return [P, C];
        (y.late ? C : P).push(y.late ? `Late 1 day in ${Math.round(1 / y.late)}, and that costs ₱${num(near(y.lose))}` : 'Always on time'); if (!x.mine && d) (y.day < 0 ? P : C).push(`₱${num(d)} a day ${y.day < 0 ? 'cheaper' : 'dearer'} now`); if (x.cut) P.unshift(`${Math.round(x.cut * 100)}% off for eight weeks`);
        if (x.i === 1 || !x.mine || first ? x.tie < 3 && sv : 0) (x.i === 1 ? C : P).push(x.i === 1 ? 'Friendship hardly helps' : `₱${num(sv)} a day less as friends`); if (x.i === 0 && !x.cheap && !x.best) C.push('Never the cheapest'); return [P, C]; };
      return `<div class="sup3" role="group" aria-label="Who you buy from">${L.filter(x => can || x.mine).map(x => { const [P, C] = sides(x); return `<button type="button" class="sel ${x.mine && !first ? 'on' : ''}" data-seller="${k}:${x.i}" aria-pressed="${x.mine && !first}">${face(LOOKS[x.i], '#dfe6fb', first || x.tie > 0 ? 1 : 0, 46)}<span><b>${x.name}</b><small>${x.mine && !first ? 'You buy here' : X[x.i] && X[x.i].late && -X[x.i].day < X[x.i].late * X[x.i].lose ? X[x.i].day < 0 ? 'Late days cost more' : 'Late, and not cheap' : LABEL[x.i]}</small></span><em><b class="${x.cheap && can ? 'goodt' : ''}">₱${one(x.now)}</b><small>one ${it}</small></em>${first ? '' : `<span class="bo">${bar(g.knowsYou(k, x.i).w)}<b>${D.TIES[x.tie][1]}</b>${x.mine ? `<small>${step(k, x.i)}</small>` : ''}</span>`}<span class="gb">${P.map(t => `<i class="p">${t}</i>`).join('')}${C.map(t => `<i class="c">${t}</i>`).join('')}</span></button>`; }).join('')}</div><p class="dim">${can ? `Compared with ${L.find(x => x.mine).name}. ` : ''}${first ? 'All strangers now. Not sure? Take the safe one.' : ''}</p>`;
    }
    function side(s, nx) { // what else is on the menu, next to the amount of the main thing
      const g = sim(), t = D.TYPES[s.type], L = g.sideDay(s); if (!L.length) return '';
      const just = L.reduce((a, x) => a + x.just, 0);
      return `<div class="side"><h4>Also on the menu</h4>${L.map(({ x, m, day, n, got, left, just: j }) => { const w = g.sideSky(x, nx); return `<button type="button" class="rowb" data-side="${s.id}:${x.k}">${PIC(x.pic, 44)}<span><b>${esc(x.n)}</b><small>${day ? `${n} sold${left ? `, ${left} left over` : ''}` : m.from > g.S.day ? 'From tomorrow' : 'Nothing sold yet'}</small>${w ? `<small class="${w > 0 ? 'goodt' : 'badt'}">${w > 0 ? 'More' : 'Fewer'} people want it tomorrow</small>` : ''}</span><em>₱${num(g.itemPrice(x, m))}${day ? `<small class="${got < 0 ? 'badt' : 'goodt'}">${sgn(got)}</small>` : ''}</em></button>`; }).join('')}<p class="dim">${just ? `<b>${just} ${just === 1 ? 'person' : 'people'}</b> took ${L.length > 1 ? 'one of these' : `the ${low(L[0].x.n)}`} in place of a ${t.item}. ` : ''}You make about as much as people buy. You only choose the price.</p></div>`;
    }
    return { LOOKS, choose, side, bar, met, step };
  };
})(this);
