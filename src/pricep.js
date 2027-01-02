// The price of a shop. First you find out what people would pay, then you choose, then it is used up. Only returns HTML.
(function (root) {
  root.PricePages = h => {
    const { sim, num, esc, low, D, PIC, when, forecast, tried, curve, tname } = h, S = () => sim().S; let draft = null;
    const ago = d => { const n = S().day - d; return n < 1 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`; }, keep = (s, p) => `Of each ₱${num(p)}, you keep <b>₱${num(p - sim().unitCost(s))}</b> before rent and pay.`;
    const at = s => draft && draft.id === s.id && draft.from === s.price ? draft.p : s.price, more = (k, d) => !d ? 'You are not there this week' : `You hear it ${d <= S().day ? 'tonight' : k === 'survey' ? when(d) : d === S().day + 1 ? 'tomorrow evening' : `on ${when(d)}`}`;
    function guessAt(s, p) { const was = s.price; s.price = p; try { const g = sim(), d = S().day + 1, q = g.planFor(d), x = g.unsure(s) >= .2 ? g.expect(s, d, q.k === 'shop' && q.id === s.id) : null; return forecast(s) + (x && x.n && x.want > x.n * 1.12 ? ' More people would come than you can serve.' : ''); } finally { s.price = was; } } // what tomorrow would look like at another price
    function found(s) { // everything you know, in figures
      const K = s.know || {}, L = []; const row = (t, d, v) => `<tr><th>${t}<small>${ago(d)[0].toUpperCase() + ago(d).slice(1)}</small></th><td><b>${v}</b></td></tr>`;
      if (K.survey) L.push(row('Earns the most, says the survey', K.survey.day, `₱${num(K.survey.best)}`)); if (K.ask) L.push(row('What most people call fair', K.ask.day, `about ₱${num(K.ask.about)}`)); if (K.rivals) L.push(row('Other shops ask', K.rivals.day, K.rivals.list.map(x => `₱${num(x[1])}`).join(', ')));
      return L.length ? `<table class="wktb prf"><tbody>${L.join('')}</tbody></table>` : '';
    }
    function ways(s) { // three ways to find out. In the first days only the easy one
      const g = sim(), W = g.priceWait(s), w = k => W.find(x => x.k === k), c = g.surveyCost(s), m = g.managerOf(s.id), one = g.learning(), mk = S().office.marketing;
      const way = (k, pic, name, good, bad, btn) => { const q = w(k); return `<div class="prw ${q ? 'on' : ''}">${PIC(pic, 40)}<div><b>${name}</b><small class="p">${good}</small><small class="c">${bad}</small></div>${q ? `<p class="goodt">${more(k, q.day)}</p>` : `<button type="button" class="btn" data-do="find1:${s.id}:${k}" ${k === 'survey' && S().cash < c ? 'disabled' : ''}>${btn}</button>`}</div>`; };
      return `<div class="prws">${way('ask', 'phone', 'Ask your customers', 'Free. A rough idea', m ? `${esc(m.name.split(' ')[0])} asks them. Takes 3 days` : 'You work there for a day, and the line is a bit slower', m ? 'Let them ask' : 'Ask them')}${one ? '' : way('rivals', 'board', 'Look at other shops', 'Free. Shows what three others ask', 'Takes one of your days', 'Pick a day') + way('survey', 'book2', 'Paid survey', 'The profit at every price', `₱${num(c)}, and ${mk ? 2 : 4} days`, `Order it, ₱${num(c)}`)}</div>`;
    }
    const shy = (s, p) => { const g = sim(), n = g.shyAt && S().flow ? g.shyAt(s, p) : 0; return n ? `<b class="badt">At first even ${Math.round(n * 100)}% fewer.</b> It is a big jump, and they come back little by little, over ${g.constructor.SHY.days} days.` : ''; }; // a big jump hurts more than a small one
    function page(s) {
      const g = sim(), t = D.TYPES[s.type], lock = g.priceLock(s), W = g.priceWait(s), p = at(s), up = g.fairUp(s), st = g.priceStep(s), V = s.know && s.know.survey, head = `<section class="prh"><span>One ${t.item} costs</span><b>₱${num(s.price)}</b><small>${keep(s, s.price)}</small></section>`, past = tried(s), F = found(s);
      const dear = up >= s.price + st * 2 ? `<p class="dim">Supplies cost more than before. At ₱${num(up)} you would keep as much on each one as you did.</p>` : '', hist = past ? `<h3>What you tried</h3>${past}` : '';
      const KP = h.ways ? h.ways().keep(s) : ''; if (lock) { const n = g.newest(s), why = lock === 'none' ? 'You do not know yet what people here would pay.' : lock === 'used' ? `You changed it ${ago(s.prCh)}. People have to get used to it, so ask again before the next change.` : `What you found out is ${S().day - n.day} days old. People and prices have moved.`;
        return `<div class="ms prp">${head}<section class="first"><h3>${W.length ? 'You are finding out' : 'Find out what people would pay'}</h3><p>${W.length ? 'Then you can change the price.' : why}</p></section>${ways(s)}${KP || dear}${F ? `<h3>What you knew before</h3>${F}` : ''}${hist}</div>`; }
      return `<div class="ms prp">${head}<h3>What you found out</h3>${F}
        <section class="setq"><div class="row"><h4>New price</h4><b class="big" id="pr-v">₱${num(p)}</b></div><input id="pr-new" data-shop="${s.id}" type="range" min="${t.min}" max="${g.topPrice(s)}" step="${st}" value="${p}" aria-label="New price for one ${t.item}"><p class="dim" id="pr-k">${keep(s, p)}</p><p class="dim" id="pr-f">${guessAt(s, p)}</p><p id="pr-s">${shy(s, p)}</p></section><p class="dim">Cheaper always brings more people, and dearer fewer. The question is what is left for you.</p>${KP ? '' : dear}
        <button type="button" class="btn go" id="pr-go" data-do="newp:${s.id}" ${p === s.price ? 'disabled' : ''}>${goT(s, p)}</button><p class="dim">${s.prCh === S().day ? 'You changed it today. Until tonight you can still correct it.' : 'You can change it once. After that, you have to ask again.'}</p>${KP}
        ${V ? `<details class="more" data-keep="prv"><summary>The profit at every price</summary>${curve(s)}</details>` : ''}<details class="more" data-keep="prm"><summary>Find out more first</summary>${ways(s)}</details>${hist}</div>`;
    }
    const LENS = '<i class="rsi"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21M8 11.500l2 1.500 3-4"/></svg></i>';
    function best(s) { const g = sim(), k = g.newest(s), K = s.know || {}; if (!k) return ''; return K.survey && S().day - K.survey.day < 15 ? `₱${num(K.survey.best)} earns the most` : K.ask && S().day - K.ask.day < 15 ? `About ₱${num(K.ask.about)} feels fair` : 'You know what others ask'; }
    function say(s) { const g = sim(), W = g.priceWait(s), l = g.priceLock(s); return W.length ? [more(W[0].k, W[0].day), ''] : !l ? [`${best(s)}. You can change the price`, 'goodt'] : l === 'none' ? ['Find out what people would pay', ''] : [l === 'used' ? 'You used it. Ask again for a new price' : 'Too old. Ask again', '']; }
    function strip(s) { // on the page of the shop, and for all of them
      const x = s ? say(s) : ['What people would pay. Choose a shop', '']; return `<button type="button" class="supr rsr" id="ms-find" data-do="find:${s ? s.id : ''}">${LENS}<span><b>Market research</b><small class="${x[1]}">${x[0]}</small></span><u aria-hidden="true">›</u></button>`;
    }
    function research(s) { // everything about finding out, on one page
      const g = sim(), F = found(s), ok = g.priceOk(s), menu = h.menu(s); return `<div class="ms prp">${F ? `<h3>What you know</h3>${F}` : '<p>You do not know yet what people here would pay. Choose a way to find out.</p>'}${ok ? `<button type="button" class="btn go" data-pt="price">Change the price, now ₱${num(s.price)}</button>` : F ? `<p class="dim">${say(s)[0]}.</p>` : ''}<h3>${F ? 'Find out more' : g.learning() ? 'How to find out' : 'Three ways'}</h3>${ways(s)}<p class="dim">What you find out is good for 14 days and for one new price.</p>${menu ? `<div class="msr">${menu}</div>` : ''}</div>`;
    }
    const shops = () => `<div class="msr">${S().shops.map(s => `<button type="button" class="msq" data-do="find:${s.id}"><span>${esc(tname(s.id))}<small class="${say(s)[1]}">${say(s)[0]}</small></span><b>₱${num(s.price)}</b><u aria-hidden="true">›</u></button>`).join('')}</div>`;
    const goT = (s, p) => p === s.price ? 'Move the price first' : `Change it to ₱${num(p)}`;
    function slide(e) { const s = sim().shop(e.dataset.shop), p = +e.value, $ = id => document.getElementById(id); if (!s) return; draft = { id: s.id, from: s.price, p }; $('pr-v').textContent = `₱${num(p)}`; $('pr-k').innerHTML = keep(s, p); $('pr-f').innerHTML = guessAt(s, p); if ($('pr-s')) $('pr-s').innerHTML = shy(s, p); const b = $('pr-go'); b.disabled = p === s.price; b.textContent = goT(s, p); }
    function run(k, a, b) { // the buttons
      const g = sim(), s = g.shop(a); if (!s) return 'no'; if (k === 'newp') { const p = g.newPrice(s.id, at(s)); draft = null; return p ? { t: `New price: ₱${num(p)}.`, ding: 1 } : 'no'; }
      if (b === 'ask') { const d = g.askPrice(s.id); return d ? { t: g.managerOf(s.id) ? `They ask around. You hear it on ${when(d)}.` : `On ${when(d)} you work at the ${low(tname(s.id))} and ask.` } : 'no'; } if (b === 'rivals') { g.spy(s); return { pick: 'rivals-' + s.id }; } return g.survey(s) ? { t: `Ordered. You hear it ${when(s.polling)}.`, ding: 1 } : 'no';
    }
    const tag = s => { const g = sim(), l = g.priceLock(s); return l && g.priceWait(s).length ? 'You hear soon' : l ? 'Ask first' : ''; };
    return { page, slide, run, tag, strip, research, shops };
  };
})(this);
