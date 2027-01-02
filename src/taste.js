// What people ask for, and what the whole town talks about for a few weeks. The clues are true, but they are only clues. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, LONG = 24, BIG = { s: .18, m: .15, b: .125 };
  const add = {
    hotAt(type, day) { // the thing of the moment: { k, d: its day, st, up: how many more want it, left: days until it is over }
      const L = D.MENU[type] || []; if (!this.S.flow || L.length < 3) return null; const t = day + Math.floor(this.fate('hoff' + type) * LONG), n = Math.floor(t / LONG), d = t % LONG, at = i => Math.floor(this.fate(`hot${type}${i}`) * L.length); let i = at(n); if (n && i === at(n - 1)) i = (i + 1) % L.length;
      return { k: L[i].k, d, st: d < 5 ? 'new' : d < 15 ? 'now' : d < 20 ? 'old' : 'over', up: d < 5 ? 1.2 + d * .08 : d < 15 ? 1.6 : d < 20 ? 1.6 - (d - 14) * .12 : .85, left: Math.max(0, 20 - d) };
    },
    hotUp(s, k) { const h = this.hotAt(s.type, this.S.day); return h && h.k === k ? h.up : 1; },
    askedFor(s) { // how many asked for what you do not sell, in the last seven open days: { k: n }
      const H = s.hist.filter(h => h.open).slice(-7), R = {}; if (H.length < 2) return null; const n = H.reduce((a, h) => a + (h.units || 0), 0), w = Math.floor(this.S.day / 4);
      for (const x of this.offers(s)) if (!(s.menu || {})[x.k]) R[x.k] = Math.round(n * BIG[x.z] * Math.max(0, this.fits(s, x) - .45) * (.75 + .5 * this.fate(`ask${s.id}${x.k}${w}`)) * .5 * this.hotUp(s, x.k)); return R;
    },
    wxSoon() { const c = { sun: 0, rain: 0 }; for (let i = 1; i < 6; i++) { const f = this.forecast(this.S.day + i); if (f === 'sun') c.sun++; else if (f === 'rain' || f === 'storm') c.rain++; } return c.rain >= 3 ? ['-', c.rain] : c.sun >= 3 ? ['+', c.sun] : null; },
  };
  const use = Sim => { for (const k in add) { if (Sim.prototype[k]) throw new Error('taken: ' + k); Sim.prototype[k] = add[k]; } };
  if (node) module.exports = use; else use(root.Sim);
  // ---- what you see of it -----------------------------------------------------------------------------
  if (!node) root.TastePages = h => {
    const { sim, esc, low, PIC } = h, item = (s, k) => sim().offer1(s, k), ppl = n => `${n} ${n === 1 ? 'person' : 'people'}`;
    const SAY = { new: x => 'It is just starting. Be early and you get the most of it.', now: x => `Everybody wants it now, for about ${x.left} more days.`, old: x => 'It is getting old. Do not start with it now.' };
    const hot = s => { const x = sim().hotAt(s.type, sim().S.day); return x && x.st !== 'over' ? { ...x, x: item(s, x.k), has: !!(s.menu || {})[x.k] } : null; };
    const top = (s, no) => { const R = sim().askedFor(s); if (!R) return null; const k = Object.keys(R).filter(q => q !== no).sort((a, b) => R[b] - R[a])[0]; return k && R[k] > 1 ? { k, n: R[k], x: item(s, k) } : null; };
    function card(s) { // on top of the menu
      if (!sim().S.flow) return ''; const a = hot(s), b = top(s, a && a.k), w = sim().wxSoon(), W = w && sim().offers(s).filter(x => x.wx === w[0]), L = [];
      const line = (pic, c, t, x, k) => `<button type="button" data-clue="${k}">${PIC(pic, 38)}<span><small class="${c}">${t[0]}</small><b>${esc(t[1])}</b><small>${x}</small></span></button>`;
      if (a) L.push(line(a.x.pic, 'hotc', [a.st === 'new' ? 'New trend' : a.st === 'now' ? 'Trending' : 'Going out of fashion', a.x.n], (a.has ? 'You sell it. ' : '') + SAY[a.st](a), a.k)); if (b) L.push(line(b.x.pic, '', ['Asked for the most', b.x.n], `${ppl(b.n)} asked for it in the last days.`, b.k));
      if (W && W.length) L.push(line(w[0] === '-' ? 'umbrella' : 'fan', '', ['The weather', w[0] === '-' ? `${w[1]} wet days are coming` : `${w[1]} hot days are coming`], `Good for: ${W.slice(0, 2).map(x => esc(low(x.n))).join(', ')}.`, W[0].k));
      return `<section class="clue"><h3>What people want</h3>${L.join('') || '<p>Nobody has asked for anything else yet. Wait a few days.</p>'}</section>`;
    }
    function tag(s, k) { // on the line of one thing
      if (!sim().S.flow) return ''; const a = hot(s), R = sim().askedFor(s), n = R && R[k]; return `${a && a.k === k ? `<em class="hot1">${a.st === 'old' ? 'Old trend' : 'Trending'}</em>` : ''}${R && n !== undefined ? n > 1 ? `${ppl(n)} asked for it` : 'Nobody asks for it' : ''}`;
    }
    function bad(s, x) { // what it costs you, before you pay
      if (!sim().S.flow) return ''; const a = hot(s), y = sim().lately1(s), L = ['Slows your line a little, and more in the first 10 days, until you have learned it']; if (y.long > y.u * .08) L.push(`Your line is already long: ${Math.round(y.long)} leave it each day`); if (D.TYPES[s.type].stock) L.push('What you make too much of is thrown away'); if (a && a.k === x.k && a.st !== 'old') L.push(`The trend is over in about ${a.left} days`); return `<ul class="tkc2">${L.map(t => `<li>${t}</li>`).join('')}</ul>`;
    }
    const sort = (s, L) => { if (!sim().S.flow) return L; const R = sim().askedFor(s) || {}, a = hot(s); return L.sort((p, q) => (a && a.st !== 'old' ? (q.k === a.k) - (p.k === a.k) : 0) || (R[q.k] || 0) - (R[p.k] || 0)); };
    const say = s => { const a = hot(s), n = sim().onMenu(s).length; return a && !a.has && a.st !== 'old' ? 'New trend' : n ? `${n} of ${sim().menuMax(s)} added` : 'Only one thing'; };
    return { card, tag, bad, sort, say, hot };
  };
})(this);
