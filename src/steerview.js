// Where a shop is going: the goal card, the list of steps, and the choice between directions. Only returns HTML.
(function (root) {
  const D = root.DATA;
  root.SteerPages = h => {
    const { sim, num, low, PIC, lbar, sicon, a1, short, when, word } = h, T = D.TYPES, ROM = ['I', 'II', 'III', 'IV', 'V'], many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const LINK = { menu: s => `See ${word(s).toLowerCase()}`, gear: () => 'See equipment', run: () => 'How to learn it', people: () => 'See your people', grow: () => 'Make it bigger', study: () => 'Ask them why' };
    const to1 = (s, e) => `data-steer="${s.id}|${e.go}|${e.go === 'gear' ? e.tool || '' : e.item || ''}"`;
    const about = s => s.work ? `<b>The builders are busy</b><small>Ready ${when(s.work.from + s.work.days)}</small>` : '';
    function steps(s, to) { // everything it takes, as a list to tick off. Open lines lead to where you do it
      const x = sim().treeSteps(s, to); if (!x) return ''; const L = x.L.filter(e => e.k !== 'pay' || !x.busy);
      return `<div class="needs stps">${L.map(e => { const b = `<span aria-hidden="true">${e.done ? '✓' : '○'}</span><b>${e.t}</b><small>${e.done && e.k !== 'pay' ? 'Done' : e.s}</small>${!e.done && e.f > 0 ? lbar(e.f) : ''}`; return e.done || !e.go ? `<div class="${e.done ? 'ok' : ''}">${b}</div>` : `<button type="button" ${to1(s, e)}>${b}<u aria-hidden="true">›</u></button>`; }).join('')}</div>`;
    }
    function ifs(s, to) { // what you would keep a day: now, in the first weeks, and later. Nothing folded away
      const g = sim(), f = g.pathIf ? g.pathIf(s, to) : null; if (!f) return ''; const p = v => `<b class="${v < 0 ? 'badt' : ''}">${v < 0 ? '−' : ''}₱${num(Math.abs(v))}</b>`, less = f.first < f.now, x = g.pathPlan(s, to), worse = f.later <= f.now;
      return `<div class="ifs"><div class="kv three3"><div><small>Now</small>${p(f.now)}</div><div class="${less ? 'bad' : ''}"><small>First weeks</small>${p(f.first)}</div><div class="${worse ? 'bad' : 'ok'}"><small>Later</small>${p(f.later)}</div></div><p>${less ? '<b>At first you earn less.</b> ' : ''}${worse ? '<b>And later not more.</b> ' : ''}Later means: everybody has learned it, you have all the equipment (₱${num(f.gear)})${f.more ? `, and ${many(f.more, 'more person').replace('persons', 'people')}` : ''}. A day, before your own costs.</p></div>`;
    }
    function now(s, x) { // the one thing to do, with its button
      const t = T[x.to]; if (x.built) return `<div class="nowb"><small>Now</small><b>The builders are making it ${a1(t.name)}</b><p>Ready ${when(s.work.from + s.work.days)}.</p></div>`;
      if (x.ready) return `<div class="nowb rdy"><small>Now</small><b>You can become ${a1(t.name)}</b><p>It costs ₱${num(x.plan.cost)}, and you are closed for ${many(x.plan.days, 'day')}.</p>${ifs(s, x.to)}<button type="button" class="btn go" data-steer="${s.id}|path|${x.to}">Look, and pick the day</button></div>`;
      if (!x.now) return `<div class="nowb"><small>Now</small>${about(s)}</div>`; const e = x.now;
      return `<div class="nowb"><small>Now</small><b>${e.now || e.t}</b><p>${e.s}.</p>${e.go ? `<button type="button" class="btn ${e.act ? 'go' : 'soft'}" ${to1(s, e)}>${LINK[e.go](s)}</button>` : ''}</div>`;
    }
    function check(s, x) { // everything the next step asks for, all of it in sight: what is done, how far the rest is, and where to start
      const g = sim(), S = g.S, L = x.L, n = L.filter(e => e.done).length, how = e => { const q = (x.plan.needs.find(y => y[3] === e.k) || [])[2] || ''; return e.k === 'pay' ? `₱${short(Math.max(0, S.cash))} of ₱${short(x.plan.cost)}` : e.k === 'know' ? `${Math.round(g.knowOf(s.type) * 100)}% of 80%` : e.k === 'rep' ? `${Math.round(s.rep)} of 55` : q; };
      return `<div class="rqs"><div class="rqh"><h4>What you need for ${a1(low(T[x.to].name))}</h4><b>${n} of ${L.length}</b></div>${L.map(e => e.done ? `<div class="rq ok"><i aria-label="Done">✓</i><b>${e.t}</b><em>Done</em></div>` : `<div class="rq ${e === x.now ? 'now' : ''}"><i aria-hidden="true"></i><b>${e.t}</b><em>${how(e)}</em>${lbar(e.f)}<small>${e === x.now ? '<strong>Do this first.</strong> ' : ''}${e.k === 'sell' && e.now ? 'You do not sell it yet' : e.k === 'pay' ? e.s.replace(/^[^.]*\.?\s*/, '') || 'Keep saving' : e.s.replace(/^[\d,]+ of [\d,]+( can work alone| done)?[.:]? ?/, '')}.</small>${e.go ? `<button type="button" class="btn ${e === x.now ? 'go' : 'soft'}" ${to1(s, e)}>${e.now || LINK[e.go](s)}</button>` : ''}</div>`).join('')}</div>`;
    }
    function later(s, to) { // and what comes after it
      const g = sim(), c = g.tierOf(s), L = g.treeLater(s, to); return L.length ? `<div class="ltr"><h4>After that</h4>${L.map((x, i) => `<div>${PIC(sicon(x.to), 32)}<span><b>${ROM[c + i + 2] || ''}. ${T[x.to].name}</b><small>${x.needs.concat(`About ₱${short(x.cost)}`).map(t => `<i>${t}</i>`).join('')}</small></span></div>`).join('')}</div>` : '';
    }
    const road = (s, L, goal) => { const c = sim().tierOf(s); return `<div class="road" role="img" aria-label="The road: ${[s.type, ...L].map(t => T[t].name).join(', then ')}"><i class="me">${PIC(sicon(s.type), 34)}<small>${ROM[c]}</small></i>${L.map((t, i) => `<u aria-hidden="true"></u><i class="${i ? '' : 'nxt'} ${t === goal ? 'end' : ''}">${PIC(sicon(t), 34)}<small>${ROM[c + i + 1] || ''}</small></i>`).join('')}</div>`; };
    function card(s, o) { // the goal of this shop. o.tree: on the page of the tree, o.small: one line that leads there
      const g = sim(), to = g.treeGoal(s), W = g.treeWays(s), next = g.nextOn(s); if (!to) {
        if (!next.length) return ''; if (o && o.small) return `<button type="button" class="nextr" data-go="shops:${s.id}:tree">${PIC(sicon(next[0]), 38)}<span><b>Choose a goal for this shop</b><small>It can become ${next.length > 1 ? `${next.length} different businesses` : a1(T[next[0]].name)}</small></span><u aria-hidden="true">›</u></button>`;
        return o && o.tree ? '' : `<section class="goalc none"><h3>The next business</h3><p>Save up, and this shop becomes something bigger. Which one do you like?</p>${W.length > 1 ? `<div class="wayt">${W.map(w => `<button type="button" data-go="shops:${s.id}:tree">${PIC(sicon(w.end), 52)}<b>${T[w.end].name}</b></button>`).join('')}</div>` : ''}<button type="button" class="btn go" data-go="shops:${s.id}:tree">Choose a goal</button></section>`; }
      const L = g.treeRoad(s, to), x = g.treeSteps(s, L[0]);
      if (o && o.small) return `<button type="button" class="nextr" data-go="shops:${s.id}:tree">${PIC(sicon(to), 38)}<span><b>Goal: ${low(T[to].name)}</b>${x && !x.built ? lbar(x.f) : ''}<small>${!x ? '' : x.built ? `${T[x.to].name}: ready ${when(s.work.from + s.work.days)}` : x.ready ? `You can become ${a1(T[x.to].name)}` : x.now ? `Now: ${low(x.now.now || x.now.t)}${x.now.now ? '' : `, ${low(x.now.s)}`}` : 'The builders are busy'}</small></span><u aria-hidden="true">›</u></button>`;
      const far = W.length > 1 || L.length > 1, all = g.treeCost(s, to);
      return `<section class="goalc"><div class="row"><h3><small>The next business. Goal</small>${T[to].name}</h3>${far ? `<button type="button" class="btn soft" data-aimx="${s.id}">Change</button>` : ''}</div>${road(s, L, to)}<p class="gstep">${L.length > 1 ? `<b>${many(L.length, 'step')}</b>, about ₱${short(all)} in all. First: ` : 'One step: '}<b>${low(T[L[0]].name)}</b></p>${x ? x.built || x.ready || !x.now ? now(s, x) : check(s, x) : ''}${later(s, to)}</section>`;
    }
    function ways(s, back) { // the directions side by side
      const g = sim(), W = g.treeWays(s), goal = g.treeGoal(s); if (W.length < 2) return '';
      return `<section class="wayl"><h3>Which way do you want to go?</h3><p class="dim">${(H => H.length ? `Now it keeps about ₱${num(Math.max(0, Math.round(H.reduce((a, x) => a + x.profit, 0) / H.length / 10) * 10))} a day. ` : '')(s.hist.filter(x => x.open).slice(-7))}You can change your goal at any time.</p>${W.map(w => { return `<div class="wayc ${w.on ? 'on' : ''}"><div class="wh">${PIC(sicon(w.first), 40)}<span><b>${w.name}</b><small>${T[w.first].name} first. At the end ${a1(T[w.end].name)}</small></span><button type="button" class="btn ${w.on ? 'soft' : ''}" data-aim="${s.id}|${w.end}" aria-label="Choose ${low(w.name)}" ${w.on ? 'disabled' : ''}>${w.on ? 'Chosen' : 'Choose'}</button></div><div class="pros">${w.good.map(t => `<span class="p">${t}</span>`).join('')}${w.bad.map(t => `<span class="c">${t}</span>`).join('')}</div><small class="dim">First step: ₱${num(w.x.cost)}. ${(f => f ? `At first about ₱${num(Math.max(0, f.first))} a day, later ₱${num(Math.max(0, f.later))}` : `Then about ₱${num(Math.max(0, w.x.day))} a day, once you know it`)(g.pathIf && g.pathIf(s, w.first))}</small></div>`; }).join('')}${back && goal ? `<button type="button" class="btn soft" data-aimx="">Keep my goal</button>` : ''}</section>`;
    }
    function line() { // [what to do, which shop]: the goal in one line, for the places that only have room for one
      const g = sim(), n = g.treeNext(); if (!n) return null; const e = n.x.now, t = low(T[n.x.to].name); const f = n.x.ready && g.pathIf ? g.pathIf(n.s, n.x.to) : null; return [n.x.ready ? f && f.first < f.now ? `${T[n.x.to].name}: at first you earn less. Compare` : `You can become ${a1(t)} now` : `For the ${t}: ${low(e.now || e.t).replace('sell: ', 'sell ').replace('buy: ', 'buy the ')}${e.now || e.k !== 'sell' ? '' : `, ${low(e.s.split('.')[0])}`}`, n.s.id, n];
    }
    return { steps, card, ways, line, ifs };
  };
})(this);
