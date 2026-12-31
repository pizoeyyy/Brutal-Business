// Is there a newer version on the server? The browser may keep an old page for some minutes, and a tab can stay open for days.
(function (root) {
  const me = document.currentScript, mine = +(/[?]v=(\d+)/.exec(me ? me.src : '') || [])[1] || 0; let found = 0, touched = false, last = 0;
  addEventListener('pointerdown', () => { touched = true; }, { once: true, capture: true });
  const go = n => { const q = new URLSearchParams(location.search); if (+q.get('v') >= n) return false; q.set('v', n); location.replace(`${location.pathname}?${q}${location.hash}`); return true; }; // another address, so nothing old is used. Only once for each version
  async function look() {
    if (!mine || !/^http/.test(location.protocol) || found || Date.now() - last < 6e4) return found; last = Date.now();
    try { const r = await fetch(`${location.pathname}?look=${last}`, { cache: 'no-store' }), n = r.ok ? +(/fresh[.]js[?]v=(\d+)/.exec(await r.text()) || [])[1] || 0 : 0; if (n > mine && !(+new URLSearchParams(location.search).get('v') >= n)) { found = n; if (!touched) go(n); } } catch { /* no internet: play on */ }
    return found;
  }
  addEventListener('visibilitychange', () => { if (!document.hidden) look(); }); addEventListener('load', look);
  root.Fresh = { look, go: () => go(found), get ready() { return found; } };
})(this);
