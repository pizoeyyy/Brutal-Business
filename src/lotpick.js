// The page of a lot: what kind of place it is, and every business that can go in it. Only returns HTML.
(function (root) {
  root.LotPick = h => {
    const { esc, num, PIC, D, sim, many, sicon, low } = h; const WORD = x => x.flat ? 'The place does not matter' : ({ 2: 'Great place for it', 1: 'Good place for it', 0: 'Fine place for it', '-1': 'Weak place for it', '-2': 'The wrong place' })[x.g]; let at = '', f = '', q = '', open = '', other = false, all = false, memo = '', M = {};
    const KIND = { f: 'Food', g: 'Shops', h: 'Services', o: 'Yours' }, flat = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
    const kindOf = k => { const t = D.TYPES[k]; return t.service || ['hands', 'rooms', 'members', 'wheels', 'clients'].includes(t.style) ? 'h' : t.food || t.style === 'food' ? 'f' : 'g'; };
    const guess = k => { const g = sim(), c = at + g.S.day; if (c !== memo) { memo = c; M = {}; } return M[k] = M[k] || g.lotGuess(k, at); };
    const words = k => `${D.TYPES[k].name} ${D.TYPES[k].tag} ${D.TYPES[k].item}`;
    function list(sure) {
      const g = sim(), S = g.S, mine = new Set(S.shops.map(s => s.type)), w = flat(q), L = g.lotKinds(at).filter(k => !(D.DEALS[at] && k === at)).filter(k => w ? flat(words(k)).includes(w) : !f || (f === 'o' ? mine.has(k) : kindOf(k) === f)), rank = k => guess(k).fit.g; L.sort((a, b) => rank(b) - rank(a) || guess(a).cost - guess(b).cost);
      if (!L.length) return `<p class="dim">Nothing here is called “${esc(q)}”. Try “bike”, “coffee” or “repair”.</p>`; if (open && L.includes(open) && !all && L.indexOf(open) > 7) all = true; const show = all ? L : L.slice(0, 8);
      return show.map(k => one(k, sure)).join('') + (L.length > show.length ? `<button type="button" class="btn soft" data-lp="all">Show all ${L.length}</button>` : '');
    }
    function one(k, sure) {
      const g = sim(), S = g.S, x = guess(k), t = D.TYPES[k], on = open === k, F = x.fit, cls = F.flat || !F.g ? '' : F.g > 0 ? 'goodt' : 'badt', head = `<button type="button" class="lpr" data-lp="o:${k}" aria-expanded="${on}">${PIC(sicon(k), 44)}<span><b>${esc(t.name)}</b><small class="${cls}">${WORD(F)}</small></span><em>₱${num(x.cost)}<small class="${x.day > 0 ? 'goodt' : 'badt'}">${x.day < 0 ? '−' : '+'}₱${num(Math.abs(x.day))} a day</small></em></button>`; if (!on) return `<div class="lp">${head}</div>`;
      const no = g.lotNo(k, at), wait = g.lotWait() || g.lotFree(at), ask = sure === 'br' + at + k, d = x.day;
      return `<div class="lp on">${head}<div class="lpx"><p class="${cls || 'dim'}">${F.x}</p><div class="lpf"><span>Rent a day<b>${x.rent ? `₱${num(x.rent)}` : 'None, your land'}</b></span><span>People you must hire<b>${x.crew}</b></span><span>Customers a day<b>about ${num(x.n)}</b></span><span>You keep a day, first month<b class="${x.first > 0 ? 'goodt' : 'badt'}">${x.first < 0 ? '−' : ''}₱${num(Math.abs(x.first))}</b></span><span>Once you know the trade<b class="${d > 0 ? 'goodt' : 'badt'}">${d < 0 ? '−' : ''}₱${num(Math.abs(d))}</b></span><span>Money back<b>${d > 0 && x.back < 400 ? `${x.back} days` : 'Only if you improve it'}</b></span><span>Time to build<b>${many(x.days, 'day')}</b></span></div>${x.near ? `<p class="badt">You have ${x.near === 1 ? 'one' : x.near} of these here already. They share the customers.</p>` : ''}${wait ? '' : `<button type="button" class="btn ${no ? 'soft' : 'go'} wide" ${no ? 'disabled' : `data-lbuild="${at}|${k}"`}>${no || (ask ? `Sure? Pay ₱${num(x.cost)} today` : `Build it here, ₱${num(x.cost)}`)}</button>`}</div></div>`;
    }
    function html(id, sure) {
      if (id !== at) { at = id; f = q = open = ''; all = other = false; } const g = sim(), no = g.lotFree(id) || g.lotWait();
      return `<section class="phs lps"><h3>What do you put in it?</h3>${no ? `<p class="warnt">${esc(no)}</p>` : ''}<input id="f-lot" type="search" autocomplete="off" aria-label="Search all businesses" placeholder="Search: coffee, bike…" value="${esc(q)}"><div class="tabs bgk">${[['', 'All'], ...Object.entries(KIND)].map(([k, n]) => `<button type="button" data-lp="f:${k}" aria-pressed="${!q && f === k}">${n}</button>`).join('')}</div><p class="dim">Right side: what it costs to open, and about what you keep a day once you know the trade. Improve it and it is more. Leave it alone and it is less.</p><div id="lots">${list(sure)}</div></section>`;
    }
    function street(id) { const g = sim(), w = g.walkBy(id), L = D.DISTRICTS[g.dist(id)]; return `<b>${w > .2 ? 'A busy street' : w < -.2 ? 'A quiet street' : 'An ordinary street'}</b> in ${L.name}.`; }
    const which = id => { if (id !== at) { at = id; f = q = open = ''; all = other = false; } return other; }, tabs = (id, n) => `<div class="seg lpt"><button type="button" data-lp="w:" aria-pressed="${!other}">${n}</button><button type="button" data-lp="w:1" aria-pressed="${other}">Something else</button></div>`;
    const tap = c => { const [a, b] = [c.split(':')[0], c.slice(c.indexOf(':') + 1)]; if (a === 'w') other = !!b; else if (a === 'f') { f = b; q = open = ''; all = false; } else if (a === 'all') all = true; else open = open === b ? '' : b; };
    const nav = id => { const L = sim().lotsFree(), i = L.indexOf(id), to = n => L[(i + n + L.length) % L.length]; return i < 0 || L.length < 2 ? '' : `<div class="lpn"><button type="button" data-lgo="${to(-1)}" aria-label="The place before">‹</button><span>Place ${i + 1} of ${L.length} for rent</span><button type="button" data-lgo="${to(1)}" aria-label="The next place">›</button></div>`; };
    return { html, nav, street, which, tabs, tap, find: v => { q = v; open = ''; all = false; return list(''); } };
  };
})(this);
