// The page where you move people between your shops. Tap a person, then the shop. Only returns HTML.
(function (root) {
  root.MovePages = h => {
    const { sim, esc, tname, pface, PIC, sicon, low } = h;
    const count = s => { const g = sim(), n = g.crewGap(s), k = s.staff.length; return `<small class="${n > 0 ? 'badt' : n < 0 ? 'goodt' : ''}">${k === 1 ? '1 person' : `${k} people`}, needs ${g.needed(s)}</small>`; };
    const says = L => L.map(x => `<small class="${x[1] === 'bad' ? 'badt' : x[1] === 'good' ? 'goodt' : ''}">${x[0]}.</small>`).join('');
    function page(who, full) { // who: the person you picked. full: the full shop where you choose somebody to change places with
      const g = sim(), S = g.S, p = S.staff[who], a = p && g.where(p.id), me = a ? p : null, first = me ? esc(p.name) : '';
      const state = q => q.quit ? 'Leaving soon' : q.head ? 'Store manager' : q.senior ? 'Senior' : q.away > S.day ? 'Sick' : q.trained < .85 ? 'Learning' : 'Can be alone';
      const chip = (q, s) => `<button type="button" class="seat" data-mvp="${me === q ? '' : q.id}" aria-pressed="${me === q}">${pface(q, 1, 50)}<b>${esc(q.name)}</b><span>${state(q)}</span></button>`;
      const box = s => {
        const here = a === s, room = g.slotsOf(s) - s.staff.length, C = g.crewOf(s), sw = me && !here && full === s.id;
        const act = !me || here ? '' : room > 0 ? `<div class="mvd">${says(g.moveTells(me.id, s.id))}<button type="button" class="btn ${g.moveTells(me.id, s.id).some(x => x[1] === 'bad') ? '' : 'go'}" data-mvto="${s.id}">Move ${first} here</button></div>` : !sw ? `<div class="mvd"><small>It is full: ${s.staff.length} of ${s.staff.length} places.</small><button type="button" class="btn soft" data-mvfull="${s.id}">Change places with somebody</button></div>`
          : `<div class="mvd"><b>Who goes to ${esc(tname(a.id))} instead?</b>${C.map(q => `<button type="button" class="btn soft left" data-mvto="${s.id}|${q.id}">${esc(q.name)}<br><span class="sub">${state(q)}</span></button>`).join('')}</div>`;
        return `<section class="mvs ${here ? 'home1' : ''}"><div class="mvh">${PIC(sicon(s.type), 38)}<span><b>${esc(tname(s.id))}</b>${count(s)}</span></div>${me && !here ? '' : C.length ? `<div class="seats">${C.map(q => chip(q, s)).join('')}</div>` : '<p class="dim">Nobody works here.</p>'}${act}</section>`;
      };
      const I = me ? [] : g.moveIdeas(), L = S.shops.slice().sort((x, y) => (y === a) - (x === a) || (me ? (g.slotsOf(y) > y.staff.length) - (g.slotsOf(x) > x.staff.length) : 0) || g.crewGap(y) - g.crewGap(x));
      return `<div class="mv">${I.length ? `<section class="kpb"><div class="kph"><h3>This would help</h3></div>${I.map(x => `<div class="kp good">${pface(x.p, 1, 40)}<span><b>${esc(x.p.name)} to ${esc(tname(x.to.id))}</b><small>It needs somebody. ${esc(tname(x.from.id))} has enough people</small></span><button type="button" class="btn go" data-mvnow="${x.p.id}|${x.to.id}">Move</button></div>`).join('')}</section>` : ''}
        <p class="lead1">${me ? `<b>Where should ${first} work?</b> <button type="button" class="link in" data-mvp="">Pick somebody else</button>` : '<b>Tap a person to move them.</b>'}</p><div class="mvg">${L.map(box).join('')}</div></div>`;
    }
    return { page };
  };
})(this);
