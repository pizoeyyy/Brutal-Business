// What you built: the moment something is ready, and a page with every business then and now. Only returns HTML.
(function (root) {
  root.BuiltPages = h => {
    const { sim, view, num, esc, low, tname, dt, sicon, PIC } = h, D = root.DATA, many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const wasOf = (s, u) => ({ ...s, type: u.was.type, level: u.was.level, gear: Object.fromEntries(u.was.gear.split(' ').filter(Boolean).map(k => [k, 1])), use: {}, fl: u.was.fl, size: u.was.size, menu: undefined, missing: {} });
    const first = s => ({ ...s, type: s.root || s.type, level: 0, gear: {}, use: {}, fl: 0, size: 0, menu: undefined, missing: {} }); // how it looked on its first day
    // One picture on top of the other. It starts with the old one, and a tap goes back and forth.
    const flip = (s, a, b, ta, tb) => `<button type="button" class="flip" data-flip="1" aria-label="${ta} and ${tb}. Tap to see the other picture"><i class="ray" aria-hidden="true"></i><img class="f0" src="${view().portrait(s, a)}" alt="${ta}"><img class="f1" src="${view().portrait(s, b)}" alt="${tb}"><span class="c0">${ta}</span><span class="c1">${tb}</span></button>`;
    const stage = (s, u) => flip(s, wasOf(s, u), { ...s, use: {} }, 'Before', 'Now');
    const latest = (s, k) => { const u = (s.ups || [])[0]; return u && u.k === k ? stage(s, u) : ''; };
    function log(s) { // [day, what, picture]: everything we still know about this place, the newest first
      const g = sim(), L = [[s.opened, `Opened as ${/^[aeiou]/i.test(D.TYPES[s.root || s.type].name) ? 'an' : 'a'} ${low(D.TYPES[s.root || s.type].name)}`, sicon(s.root || s.type)]], G = D.GEAR[s.type]; for (const k in s.gear) { const x = G.find(y => y[0] === k); if (x) L.push([s.gear[k], x[1], x[2]]); }
      for (const u of s.ups || []) if (!s.gear[u.k]) L.push([u.done, u.n, u.k.startsWith('path:') ? sicon(u.k.slice(5)) : u.k === 'fl' ? 'villa' : (((D.GEAR[u.was.type] || []).find(x => x[0] === u.k) || [])[2] || 'table')]); return L.filter(x => x[0] <= g.S.day).sort((a, b) => b[0] - a[0]);
    }
    function page() {
      const g = sim(), S = g.S, n = S.shops.reduce((a, s) => a + Object.keys(s.gear).length, 0), big = S.shops.reduce((a, s) => a + (s.size || 0) + (s.fl || 0), 0), day0 = Math.max(1, S.day);
      return `<div class="kv three3"><div><b>${S.shops.length}</b>${S.shops.length === 1 ? 'business' : 'businesses'}</div><div><b>${n}</b>${n === 1 ? 'piece' : 'pieces'} of equipment</div><div><b>${big}</b>${big === 1 ? 'time' : 'times'} made bigger</div></div>${S.shops.slice().sort((a, b) => a.opened - b.opened).slice(0, 24).map(s => { const L = log(s), age = Math.max(0, day0 - s.opened); return `<section class="bcard"><h3>${esc(tname(s.id))}</h3><p class="dim">${age ? `${many(age, 'day')} old` : 'Brand new'}${s.work ? '. Builders are at work' : ''}</p>${L.length > 1 ? flip(s, first(s), { ...s, use: {} }, 'First day', 'Today') : `<div class="flip one"><img src="${view().portrait(s, { ...s, use: {} })}" alt=""></div>`}<div class="blog">${L.slice(0, 9).map(x => `<div>${PIC(x[2], 34)}<span>${esc(x[1])}</span><small>${dt(x[0])}</small></div>`).join('')}</div>${L.length < 2 ? `<button type="button" class="btn soft" data-go="shops:${s.id}:gear">Buy the first equipment</button>` : (s.ups || []).some(u => u.b) ? `<button type="button" class="btn soft" data-go="shops:${s.id}:ups">What each one brought</button>` : ''}</section>`; }).join('')}`;
    }
    return { stage, latest, page };
  };
})(this);
