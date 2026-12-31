// The page where you call a meeting: who comes, what it is about, and which shop. Only returns HTML.
(function (root) {
  root.AgendaPages = h => {
    const { sim, esc, low, PIC, pface, tname, sicon, dt } = h, Sim = root.Sim;
    const faces = (L, n) => `<span class="fcs">${L.slice(0, n || 4).map(p => pface(p, 1, 38)).join('')}</span>`;
    function button(at, t, x) { // the way in, wherever it stands. at: topic|shop, or '' for the page
      const g = sim(), L = g.learning() ? [] : g.callers(at.split('|')[1] || ''); return L.length || !at && !g.learning() ? `<button type="button" class="ccall" ${at ? `data-mcall="${at}"` : 'data-hub="firm|meet"'}>${L.length ? faces(L.map(p => p.p)) : PIC('table', 44)}<span><b>${t}</b><small>${L.length ? x : 'First hire somebody who can come'}</small></span></button>` : ''; // it never just disappears
    }
    function page(o) { // o: { who, topic, at }
      const g = sim(), S = g.S, board = g.hasBoard(), who = o.who === 'board' && board ? 'board' : 'team', K = who === 'board' ? ['next', 'up', 'grow', 'br', 'inv'] : ['earn', 'up', 'grow', 'br', 'inv'], topic = K.includes(o.topic) ? o.topic : K[0], L = S.shops.filter(s => !s.sale), pick = ['earn', 'up', 'grow'].includes(topic) && L.length > 1;
      const worst = L.slice().sort((a, b) => g.health7(a).week - g.health7(b).week).find(s => !g.mayCall('team', 'earn', s.id)) || L[0], at = L.find(s => s.id === o.at) ? o.at : topic === 'earn' && worst ? worst.id : '', no = g.mayCall(who, topic, at), s = g.shop(at), C = g.callers(topic === 'earn' || at && pick ? at : '');
      const side = (k, t, x, F, off) => `<button type="button" class="mwho" data-mset="who|${k}" aria-pressed="${who === k}" ${off ? 'disabled' : ''}>${faces(F)}<b>${t}</b><small>${x}</small></button>`;
      return `<section class="hs"><h3>Who comes?</h3><div class="mwhos">${side('team', 'My team', C.length ? `${C.length} ${C.length === 1 ? 'person' : 'people'}. They know their shops` : 'Nobody works for you yet', C.map(p => p.p), !C.length)}${side('board', 'Board of directors', board ? 'They compare the whole company' : 'When you are big: five shops and two store managers', Sim.BOARD, !board)}</div></section>
        <section class="hs"><h3>What is it about?</h3><div class="mtop">${K.map(k => { const T = Sim.TOPIC[k]; return `<button type="button" data-mset="topic|${k}" aria-pressed="${k === topic}">${PIC(T[2], 36)}<b>${T[0]}</b><small>${T[1]}</small></button>`; }).join('')}</div></section>
        ${pick ? `<section class="hs"><h3>Which shop?</h3><div class="mshop">${topic === 'earn' ? '' : `<button type="button" data-mset="at|" aria-pressed="${!at}">All of them</button>`}${L.map(q => `<button type="button" data-mset="at|${q.id}" aria-pressed="${q.id === at}">${PIC(sicon(q.type), 26)}${esc(tname(q.id))}</button>`).join('')}</div></section>` : ''}
        ${no ? `<p class="dim mno">${no}${s && s.save && topic === 'earn' ? `, until ${dt(s.save.until)}. Then you see together what it brought` : ''}.</p>` : ''}${Object.keys(S.staff).length || g.callers('').length ? '' : '<button type="button" class="btn go wide mhire" data-go="people:pool">Find somebody to hire</button>'}<button type="button" class="btn go wide" data-mgo="${who}|${topic}|${at}" ${no ? 'disabled' : ''}>Call them in</button><p class="dim mno">It costs nothing, and the clock stands still. You never have to: buying and building work without a meeting.</p>`;
    }
    return { page, button };
  };
})(this);
