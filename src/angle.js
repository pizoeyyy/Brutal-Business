// What a shop is known for: the numbers behind D.ANGLES. Works only while S.flow is on. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./trades.js') : root.DATA, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const put = Sim => {
    const P = Sim.prototype, wrap = (k, f) => { const was = P[k]; if (!was) throw Error('not there: ' + k); P[k] = function (...a) { return this.S.flow && this.S.idle !== undefined ? f.call(this, (...b) => was.apply(this, b.length ? b : a), ...a) : was.apply(this, a); }; };
    Object.assign(P, {
      angOf(s) { return D.ANGLES[s.ang] || {}; },
      kindsN() { return Object.keys(D.TYPES).length * Object.keys(D.ANGLES).length; }, // how many different businesses there are
      setAng(id, k) { // a new name for something takes time: people have to hear about it
        const s = this.shop(id); if (!s || !D.ANGLES[k] || s.ang === k) return false; const c = s.ang ? this.angCost(s) : 0; if (c > Math.max(0, this.S.cash)) return false; if (c) { this.book('other', -c); this.dk().mods.push({ k: 'dem', v: -.12, till: this.S.day + 10, shop: s.id, t: 'A new face for the shop' }); } s.ang = k; s.angDay = this.S.day; return true;
      },
      angCost(s) { return Math.round(this.dayWorth(s) * 1.5 / 50) * 50; },
      angNight() { for (const s of this.S.shops) { const a = this.angOf(s); if (a.rep) s.rep = clamp(s.rep + a.rep, 3, 100); if (a.riv && s.riv) s.riv *= .992; if (a.me && this.S.act && this.S.act.k === 'shop' && this.S.act.id === s.id) this.S.health = clamp(this.S.health + a.me, 1, 100); } },
    });
    wrap('demand', function (f, s, day) { const a = this.angOf(s); let v = f(); if (!s.ang) return v; v *= a.dem || 1; if (a.we) v *= [5, 6].includes(this.dow(day)) ? a.we : a.wd; return v; });
    wrap('dry', function (f, s, x) { const v = f(), a = this.angOf(s); return a.dry && v < 1 ? v + (1 - v) * a.dry : v; });
    wrap('svc', function (f, s) { return f() * (this.angOf(s).svc || 1); }); wrap('unitCost', function (f, s) { return f() * (this.angOf(s).cost || 1); }); wrap('accepts', function (f, s) { return f() * (this.angOf(s).ask || 1); });
    wrap('topPrice', function (f, s) { return Math.round(f() * Math.max(1, this.angOf(s).ask || 1)); }); wrap('itemWear', function (f, s) { return f() * (this.angOf(s).wear || 1); }); wrap('idleNight', function (f, ...a) { const r = f(...a); this.angNight(); return r; });
  };
  if (node) module.exports = put; else put(root.Sim);
})(this);
