// Where a shop is going: the goal card, the list of steps, and the choice between directions. Only returns HTML.
(function (root) {
  const D = root.DATA;
  root.SteerPages = h => {
    const { sim, num, low, PIC, lbar, sicon, a1, short, when, word } = h, T = D.TYPES, many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const LINK = { menu: s => `See ${word(s).toLowerCase()}`, gear: () => 'See equipment', run: () => 'How to learn it', people: () => 'See your people', grow: () => 'Make it bigger', study: () => 'Ask them why' };
    const to1 = (s, e) => `data-steer="${s.id}|${e.go}|${e.go === 'gear' ? e.tool || '' : e.item || ''}"`;
    const about = s => s.work ? `<b>The builders are busy</b><small>Ready ${when(s.work.from + s.work.days)}</small>` : '';
    function steps(s, to) { // everything it takes, as a list to tick off. Open lines lead to where you do it
      const x = sim().treeSteps(s, to); if (!x) return ''; const L = x.L.filter(e => e.k !== 'pay' || !x.busy);
      return `<div class="needs stps">${L.map(e => { const b = `<span aria-hidden="true">${e.done ? '✓' : '○'}</span><b>${e.t}</b><small>${e.done && e.k !== 'pay' ? 'Done' : e.s}</small>${!e.done && e.f > 0 ? lbar(e.f) : ''}`; return e.done || !e.go ? `<div class="${e.done ? 'ok' : ''}">${b}</div>` : `<button type="button" ${to1(s, e)}>${b}<u aria-hidden="true">›</u></button>`; }).join('')}</div>`;
    }
    function now(s, x) { // the one thing to do, with its button
      const t = T[x.to]; if (x.built) return `<div class="nowb"><small>Now</small><b>The builders are making it ${a1(t.name)}</b><p>Ready ${when(s.work.from + s.work.days)}.</p></div>`;
      if (x.ready) return `<div class="nowb rdy"><small>Now</small><b>You can become ${a1(t.name)}</b><p>Everything is ready. It costs ₱${num(x.plan.cost)}, and you are closed for ${many(x.plan.days, 'day')}.</p><button type="button" class="btn go" data-steer="${s.id}|path|${x.to}">Look, and pick the day</button></div>`;
      if (!x.now) return `<div class="nowb"><small>Now</small>${about(s)}</div>`; const e = x.now;
      return `<div class="nowb"><small>Now</small><b>${e.now || e.t}</b><p>${e.s}.</p>${e.go ? `<button type="button" class="btn ${e.act ? 'go' : 'soft'}" ${to1(s, e)}>${LINK[e.go](s)}</button>` : ''}</div>`;
    }
    const road = (s, L, goal) => `<div class="road" role="img" aria-label="The road: ${[s.type, ...L].map(t => T[t].name).join(', then ')}"><i class="me">${PIC(sicon(s.type), 30)}</i>${L.map((t, i) => `<u aria-hidden="true">›</u><i class="${i ? '' : 'nxt'} ${t === goal ? 'end' : ''}">${PIC(sicon(t), 30)}</i>`).join('')}</div>`;
    function card(s, o) { // the goal of this shop. o.tree: on the page of the tree, o.small: one line that leads there
      const g = sim(), to = g.treeGoal(s), W = g.treeWays(s), next = g.nextOn(s); if (!to) {
        if (!next.length) return ''; if (o && o.small) return `<button type="button" class="nextr" data-go="shops:${s.id}:tree">${PIC(sicon(next[0]), 38)}<span><b>Choose a goal for this shop</b><small>It can become ${next.length > 1 ? `${next.length} different businesses` : a1(T[next[0]].name)}</small></span><u aria-hidden="true">›</u></button>`;
        return o && o.tree ? '' : `<section class="goalc none"><h3>Where should it go?</h3><p>It does not have to stay ${a1(T[s.type].name)}. Choose a goal, and you always see the next step here.</p><button type="button" class="btn go" data-go="shops:${s.id}:tree">Choose a goal</button></section>`; }
      const L = g.treeRoad(s, to), x = g.treeSteps(s, L[0]), done = x ? x.L.filter(e => e.done).length : 0;
      if (o && o.small) return `<button type="button" class="nextr" data-go="shops:${s.id}:tree">${PIC(sicon(to), 38)}<span><b>Goal: ${low(T[to].name)}</b>${x && !x.built ? lbar(x.f) : ''}<small>${!x ? '' : x.built ? `${T[x.to].name}: ready ${when(s.work.from + s.work.days)}` : x.ready ? `You can become ${a1(T[x.to].name)}` : x.now ? `Now: ${low(x.now.now || x.now.t)}${x.now.now ? '' : `, ${low(x.now.s)}`}` : 'The builders are busy'}</small></span><u aria-hidden="true">›</u></button>`;
      const far = W.length > 1 || L.length > 1, all = g.treeCost(s, to);
      return `<section class="goalc"><div class="row"><h3><small>Goal</small>${T[to].name}</h3>${far ? `<button type="button" class="btn soft" data-aimx="${s.id}">Change</button>` : ''}</div>${road(s, L, to)}<p class="gstep">${L.length > 1 ? `<b>${many(L.length, 'step')}</b>, about ₱${short(all)} in all. First: ` : 'One step: '}<b>${low(T[L[0]].name)}</b></p>${x ? `${now(s, x)}${x.built || x.ready ? '' : `<details class="more" data-keep="steps"><summary>${done} of ${x.L.length} done for ${a1(T[x.to].name)}</summary>${steps(s, x.to)}</details>`}` : ''}</section>`;
    }
    function ways(s, back) { // the directions side by side
      const g = sim(), W = g.treeWays(s), goal = g.treeGoal(s); if (W.length < 2) return '';
      return `<section class="wayl"><h3>Which way do you want to go?</h3><p class="dim">${(H => H.length ? `Now it keeps about ₱${num(Math.max(0, Math.round(H.reduce((a, x) => a + x.profit, 0) / H.length / 10) * 10))} a day. ` : '')(s.hist.filter(x => x.open).slice(-7))}You can change your goal at any time.</p>${W.map(w => { const it = !w.x.side && g.goal1(s, w.first); return `<div class="wayc ${w.on ? 'on' : ''}"><div class="wh">${PIC(sicon(w.first), 40)}<span><b>${w.name}</b><small>${T[w.first].name} first. At the end ${a1(T[w.end].name)}</small></span><button type="button" class="btn ${w.on ? 'soft' : ''}" data-aim="${s.id}|${w.end}" aria-label="Choose ${low(w.name)}" ${w.on ? 'disabled' : ''}>${w.on ? 'Chosen' : 'Choose'}</button></div><div class="pros">${w.good.map(t => `<span class="p">${t}</span>`).join('')}${w.bad.map(t => `<span class="c">${t}</span>`).join('')}</div><small class="dim">First step: ₱${num(w.x.cost)}, about ₱${num(Math.max(0, w.x.day))} a day once you know it${w.good.concat(w.bad).some(t => /people/.test(t)) ? '' : `, ${w.t.slots} people at work`}${it ? `. You get there by selling: ${low(it.x.n)}` : ''}</small></div>`; }).join('')}${back && goal ? `<button type="button" class="btn soft" data-aimx="">Keep my goal</button>` : ''}</section>`;
    }
    function three(s, o) { // the three ways to grow, in words that say what each one is for
      const g = sim(), b = g.bestBuy(s), own = Object.keys(s.gear).length, a = g.spotIn(s), aim = g.treeGoal(s), x = aim && g.treeSteps(s, g.treeRoad(s, aim)[0]), need = x && x.L.find(e => e.tool), tool = need && D.GEAR[s.type].find(q => q[0] === need.tool), row = (go, pic, t, x, r, c) => `<button type="button" class="rowb" data-go="shops:${s.id}:${go}">${PIC(pic, 38)}<span><b>${t}</b><small class="${c || ''}">${x}</small></span>${r || ''}</button>`;
      return `<div class="list">${row('gear', D.GEAR[s.type][2][2], 'Equipment', own > 5 ? 'You have all of it. Everything works faster and better' : tool ? `For your goal: ${low(tool[1])}` : b ? `Best now: ${low(b.n)}, paid back in ${many(b.days, 'day')}` : `${own} of 6. Serve faster, sell more`)}${row('grow', 'villa', 'Bigger, or a branch', g.mayGrow(s) ? 'The same business with more room. It is ready' : 'The same business with more room, or a second place', '', g.mayGrow(s) ? 'goodt' : '')}${a ? row('tree', sicon(g.nextOn(s)[0] || s.type), 'Tree', g.nextOn(s).length ? `Become another business. This is tier ${a.col + 1} of 5` : 'You are at the top of this path', h.ready(s) ? '<span class="tag ok">open</span>' : '') : ''}</div>`;
    }
    function line() { // [what to do, which shop]: the goal in one line, for the places that only have room for one
      const g = sim(), n = g.treeNext(); if (!n) return null; const e = n.x.now, t = low(T[n.x.to].name); return [n.x.ready ? `You can become ${a1(t)} now` : `For the ${t}: ${low(e.now || e.t).replace('sell: ', 'sell ').replace('buy: ', 'buy the ')}${e.now || e.k !== 'sell' ? '' : `, ${low(e.s.split('.')[0])}`}`, n.s.id, n];
    }
    return { steps, card, ways, three, line };
  };
})(this);
