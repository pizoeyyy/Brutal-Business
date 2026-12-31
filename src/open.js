// Opening day: a new shop gets a name, a ribbon, a crowd, and an evening where you can see what changed.
(function (root) {
  const D = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.DATA;
  const NAMES = ['Sunrise', 'Lucky Seven', 'Golden Star', 'Barkada', 'Little Palm', 'Three Sisters', 'Blue Door', 'Corner'];
  const WAYS = { plain: { t: 'Just open the doors', d: 'Free. Neighbours come to look.', more: 1, k: 0 }, taste: { t: 'A gift for everyone', d: 'More people, and they leave happy.', more: 1.25, k: .12, rep: 5 }, band: { t: 'Drums and a banner', d: 'A huge crowd. If the line is too long, many leave angry.', more: 1.5, k: .2 } };
  const BUZZ = [1.3, 1.25, 1.15, 1.05];
  const add = {
    openers(id) { const br = this.shop(id); if (br && br.br) return [br.name, `${D.DISTRICTS[this.dist(id)].name.replace(/^The /, '')} ${(D.TYPES[br.type].tag || D.TYPES[br.type].name).toLowerCase()}`.slice(0, 22), br.name.replace(/\d+$/, 'Two').slice(0, 22)]; const n = this.S.shops.length + this.S.day, ty = D.TYPES[(this.shop(id) || { type: id }).type], full = ty.name.toLowerCase().replace(/ (shop|store|company|stall)$/, ''), t = full.length > 10 ? (ty.tag || full.split(' ').pop()) : full; return [0, 1, 2].map(i => `${NAMES[(n + i * 3) % NAMES.length]} ${t}`.slice(0, 22)); }, // the name says what it sells
    // called by openNow. Big: the first few shops and the first in every part of town, where you stand at the door yourself
    planOpening(s) {
      const S = this.S, big = S.shops.length < 6 || S.shops.filter(x => this.dist(x.id) === this.dist(s.id)).length === 1; let d = S.day + 1; while (d < S.day + 60 && (this.idle(s, d) || this.weather(d) === 'storm')) d++;
      const L = S.ledger.slice(-7), was = L.reduce((a, l) => a + this.constructor.profit(l), 0) / Math.max(1, L.length); s.party = { day: d, way: 'plain', was: Math.round(was), nth: S.shops.length, big };
      if (big) this.beThere(s); if (this.few() && D.TYPES[s.type].stock) { s.auto = false; s.batch = Math.max(5, Math.round(D.TYPES[s.type].demand * .8 / 5) * 5); }
    },
    openHint(id, way) { const s = this.shop(id), was = s.party.way; s.party.way = way; const n = Math.max(10, Math.round(this.demand(s, s.party.day, true) * 1.1 / 10) * 10); s.party.way = was; return n; },
    beThere(s) { const S = this.S, d = s.party.day, p = S.plan[d]; if (!p || p.k === 'shop' || p.k === 'rest') S.plan[d] = { k: 'shop', id: s.id }; },
    wayCost(s, k) { const t = D.TYPES[s.type]; return Math.ceil(t.demand * t.price * WAYS[k].k / 100) * 100; },
    nameShop(id, name, way) {
      const s = this.shop(id); if (!s || !s.party || s.party.done) return false; if (s.party.big && !s.staff.length && this.S.shops.some(x => x !== s && x.staff.length)) this.S.habit = { k: 'shop', id, till: 'staff' }; /* until somebody works there, you do */ const c = WAYS[way] ? this.wayCost(s, way) : 0; name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 22); if (name) s.name = name;
      if (WAYS[way] && c <= this.S.cash) { if (c) this.book('other', -c); s.party.way = way; s.rep += WAYS[way].rep || 0; } return true;
    },
    ribbonNear() { return this.S.shops.some(s => s.party && s.party.nth < 5 && this.S.day >= s.party.day - 7 && this.S.day < s.party.day + 3); }, // nobody bothers you around an opening
    buzz(s, day) { const p = s.party, n = p ? day - p.day : -1; return n < 0 || n > 3 ? 1 : BUZZ[n] * (n < 3 ? WAYS[p.way].more : 1); },
    inCash(s) { return !!s.party && this.S.day < s.party.day + 7; }, // the opening week is paid on the spot, also by those who pay late
    crowd() { this.pre = true; for (let i = 0; i < 90 && !this.S.events.length; i++) this.tick(.05); this.pre = false; for (const k in this.T.shops) for (const w of this.T.shops[k].queue || []) w.wait = 0; this.S.t = 0; }, // they stand at the door before you cut the ribbon
    ribbon() { // morning, after the doors are ready
      const S = this.S, now = []; for (const s of S.shops) { const p = s.party, r = this.T.shops[s.id]; if (!p || p.done || p.day > S.day || !r) continue;
        if (!r.open) { p.day = S.day + 1; if (p.big) this.beThere(s); continue; } // storm, or nobody came to work: another day
        p.done = true; r.arr.forEach((t, i) => { if (i < 14) r.arr[i] = Math.min(t, .3 + i * .15); }); r.arr.sort((a, b) => a - b); if (p.big) now.push(s.id); }
      if (now.length) { const ev = S.events; S.events = []; this.crowd(); S.events = now.map(id => ({ type: 'ribbon', id })).concat(ev); }
    },
    bigMoments(profit) { // things that must not pass in silence
      const S = this.S, F = S.fired;
      if (S.guide && !S.firstOff && S.act.k !== 'shop' && !S.sick) { const s = S.shops.find(x => { const h = x.hist[x.hist.length - 1]; return h && h.day === S.day && h.open && !h.owner; }), h = s && s.hist[s.hist.length - 1]; if (h && h.profit > 0) { S.firstOff = S.day; S.events.push({ type: 'note', t: 'It ran without you', x: `You were not there today, and ${(h.who || []).join(' and ') || 'your people'} still made ₱${Math.round(h.profit).toLocaleString('en-US')} for you. This is what the whole game is about: first one day, then a week, in the end a month.`, cheer: true }); } }
      if (S.guide) for (const id in S.deals) { const d = S.deals[id]; if (d.state === 'signed' && d.paid && !d.build && !d.hole && !d.told && Object.keys(d.steps).length === 3) { d.told = true; S.events.push({ type: 'ready', id }); } }
      if (F && S.day >= F.at) { delete S.fired; const more = Object.values(S.staff).some(p => p.took); if (more || F.took) S.events.push({ type: 'note', t: more ? 'Money still goes missing' : 'The till is right again', x: more ? `${F.name} has been gone for a while, and it has not stopped. ${F.took ? 'So it was not only them.' : 'It was not them.'}` : `Since ${F.name} left, nothing has gone missing.`, cheer: !more }); }
    },
    openedNight() {
      const S = this.S; for (const s of S.shops) { const p = s.party, h = s.hist[s.hist.length - 1]; if (!p || !p.done || p.day !== S.day || !h || h.day !== S.day) continue;
        if (p.big) S.events.push({ type: 'opened', id: s.id, came: h.sold + h.lost, sold: h.sold, lost: h.lost, dry: (h.why.soldout || 0) > (h.why.long || 0), rev: Math.round(h.rev), was: p.was, nth: p.nth }); else this.say(`${s.name || D.TYPES[s.type].name}: ${h.sold + h.lost} people came on the first day.`, 'good'); }
    },
  };
  const hook = Sim => { for (const k in add) { if (Sim.prototype[k]) throw new Error('taken: ' + k); Sim.prototype[k] = add[k]; } Sim.WAYS = WAYS; };
  if (typeof module !== 'undefined' && module.exports) module.exports = hook; else hook(root.Sim);
})(this);
