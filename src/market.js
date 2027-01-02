// A price needs market research first. One finding is good for one change, and it gets old after two weeks. Managers have to ask too. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./more.js') : root.DATA, GOOD = 14, KINDS = ['ask', 'rivals', 'survey'];
  const add = {
    newest(s) { const K = s.know || {}; return KINDS.reduce((a, k) => K[k] && (!a || K[k].day >= a.day) ? { k, day: K[k].day } : a, null); }, // the last thing you found out
    priceLock(s) { // '' : you may change the price. none: never asked. used: you changed it already. old: too long ago
      if (!this.S.flow) return ''; const n = this.newest(s), d = this.S.day; if (s.prCh === d) return ''; /* the same day you can still correct it */ return !n ? 'none' : s.prCh !== undefined ? 'used' : d - n.day > GOOD ? 'old' : '';
    },
    priceOk(s) { return !this.priceLock(s); },
    newPrice(id, p) { const s = this.shop(id), t = s && D.TYPES[s.type]; if (!s || !this.priceOk(s)) return false; p = Math.max(t.min, Math.min(this.topPrice(s), Math.round(p))); if (p === s.price) return false; s.price = p; s.prCh = this.S.day; this.costMark(s); return p; },
    askPrice(id) { // ask your customers: a whole day at the counter, tomorrow at the earliest. A manager does it for you. Returns the day it is done
      const S = this.S, s = this.shop(id); if (!s || s.asking || s.askAt !== undefined || s.askBy !== undefined) return 0; if (this.managerOf(s.id)) return s.askBy = S.day + 3;
      s.askAt = S.day + 1; let d = this.askDay(s); if (!d) for (let i = 1; i < 8 && !d; i++) { const p = this.planFor(S.day + i); if (p.k === 'shop' && this.assign(S.day + i, { k: 'shop', id: s.id })) d = S.day + i; } return d || S.day + 7;
    },
    askDay(s) { // the day you work there and can ask. 0: not in the next week
      const S = this.S; if (s.askBy !== undefined) return s.askBy; for (let d = s.asking ? S.day : Math.max(S.day + 1, s.askAt || 0), e = S.day + 8; d < e; d++) { const p = d === S.day ? S.act || {} : this.planFor(d); if (p.k === 'shop' && p.id === s.id) return d; } return 0;
    },
    priceWait(s) { // what is on its way: [{ k, day }]. day 0: nobody planned it yet
      const L = []; if (s.asking || s.askAt !== undefined || s.askBy !== undefined) L.push({ k: 'ask', day: this.askDay(s) }); const id = 'rivals-' + s.id; if (this.S.errands.some(e => e.id === id)) { const d = this.planned('errand', id); if (d) L.push({ k: 'rivals', day: d }); } if (s.polling) L.push({ k: 'survey', day: s.polling }); return L;
    },
    mgrPrice(s, f) { const st = this.priceStep(s); s.price = Math.max(D.TYPES[s.type].min, Math.min(this.topPrice(s), Math.round(s.price * f / st) * st)); s.prCh = this.S.day; }, // a manager changes it
    ordPrice(s, f) { if (this.priceOk(s)) return this.mgrPrice(s, f); s.ordP = (s.ordP || 1) * f; if (Math.abs(s.ordP - 1) < .001) delete s.ordP; }, // you told a manager to go lower, or to stop it. They ask first
    marketNight() {
      const S = this.S; for (const s of S.shops) {
        if (s.askAt !== undefined && S.day + 1 >= s.askAt) { s.asking = true; delete s.askAt; }
        if (s.askBy !== undefined && S.day >= s.askBy) { delete s.askBy; this.learn(s, 'ask'); S.events.push({ type: 'found', id: s.id, k: 'ask' }); }
        if (s.ordP) { const f = s.ordP; delete s.ordP; this.learn(s, 'ask'); this.mgrPrice(s, f); }
      }
    },
  };
  const put = Sim => {
    const P = Sim.prototype; for (const k in add) { if (P[k]) throw Error('name taken: ' + k); P[k] = add[k]; } Sim.ASKGOOD = GOOD;
    const learn = P.learn; P.learn = function (s, k) { const r = learn.call(this, s, k); delete s.prCh; return r; };
    const raise = P.raisePrice; P.raisePrice = function (id) { const s = this.shop(id); if (!s || !this.priceOk(s)) return false; const p = raise.call(this, id); if (p && this.S.flow) s.prCh = this.S.day; return p; };
    const end = P.endDay; P.endDay = function (...a) { const r = end.apply(this, a); if (this.S.flow) this.marketNight(); return r; };
    const become = P.become; P.become = function (s, ...a) { const r = become.call(this, s, ...a); if (this.S.flow) { delete s.know; delete s.prCh; } return r; }; // another business, other customers
  };
  if (node) module.exports = put; else put(root.Sim);
})(typeof window !== 'undefined' ? window : this);
