// Your money on the top left: it counts up and down, coins fly in when you earn, and notes fly out when you spend.
(function (root) {
  root.Purse = h => { // h: { el: the number, text(n), from(): where money comes from on the screen, sound(kind) }
    let who = null, from0, goal = 0, show = 0, wait = 0, lastFly = -9e3, lastCoin = -9e3, tap = { x: 0, y: 0, t: -9e3 }; const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
    document.addEventListener('pointerdown', e => { tap = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
    const layer = () => { let l = document.getElementById('fly'); if (!l) { l = document.createElement('div'); l.id = 'fly'; l.setAttribute('aria-hidden', 'true'); document.body.append(l); } return l; };
    function one(kind, a, b, delay, big) { // one coin or note on a small arc
      const e = document.createElement('i'), mx = (a[0] + b[0]) / 2 + (Math.random() - .5) * 90, my = Math.min(a[1], b[1]) - 20 - Math.random() * 60, at = (x, y, s, r) => `translate(${Math.round(x)}px,${Math.round(y)}px) scale(${s}) rotate(${r}deg)`, r = Math.round(Math.random() * 60 - 30);
      e.className = kind; layer().append(e); const f = e.animate([{ transform: at(a[0], a[1], .5, 0), opacity: 0 }, { opacity: 1, offset: .15 }, { transform: at(mx, my < 6 ? 6 : my, big ? 1.15 : 1, r), offset: .5 }, { transform: at(b[0], b[1], .55, r * 2), opacity: .9 }], { duration: 760, delay, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' }); f.onfinish = () => e.remove();
    }
    function tag(n) { // the amount, next to the number
      const r = h.el.getBoundingClientRect(); if (!r.width) return; const e = document.createElement('b'); e.className = n > 0 ? 'in' : 'out'; e.textContent = (n > 0 ? '+' : '−') + h.text(Math.abs(n)); layer().querySelectorAll('b').forEach(x => x.remove()); layer().append(e); e.style.left = Math.round(r.left) + 'px'; const c = document.querySelector('#modal .card'), over = c && c.offsetHeight && c.getBoundingClientRect().top < r.bottom + 34; e.style.top = over ? '4px' : Math.round(r.bottom + 2) + 'px'; if (!over && document.body.matches('.bar1')) { e.style.left = Math.round(r.right + 8) + 'px'; e.style.top = Math.round(r.top + r.height / 2 - 15) + 'px'; } /* never over a title */
      const f = e.animate(still() ? [{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 }] : [{ opacity: 0, transform: 'translateY(-8px) scale(.8)' }, { opacity: 1, transform: 'none', offset: .15 }, { opacity: 1, transform: 'none', offset: .75 }, { opacity: 0, transform: `translateY(${n > 0 ? -10 : 14}px)` }], { duration: 1900, fill: 'both' }); f.onfinish = () => e.remove();
    }
    function fly(n) {
      const r = h.el.getBoundingClientRect(); if (!r.width) return; const box = [r.left + Math.min(60, r.width / 2) - 12, r.top + 2], near = performance.now() - tap.t < 1600 ? [tap.x - 12, tap.y - 12] : h.from(), k = Math.min(9, 2 + Math.floor(Math.log10(Math.max(10, Math.abs(n))) * 1.4)); tag(n); h.sound(n > 0 ? 'cash' : 'pay'); if (still()) return;
      for (let i = 0; i < k; i++) n > 0 ? one(i % 3 ? 'coin' : 'bill', near, box, i * 60, true) : one(i % 3 === 2 ? 'coin' : 'bill', box, near, i * 60, true); h.el.animate([{ transform: 'none' }, { transform: `scale(${n > 0 ? 1.12 : .93})`, offset: .4 }, { transform: 'none' }], { duration: 420, delay: n > 0 ? 620 : 0 });
    }
    let calm = null, at = '', tapC = null, simC = null; // calm: what the number says while a page is open. at: which page
    addEventListener('click', () => { tapC = simC ? simC.S.cash : null; }, true); addEventListener('click', () => { if (calm !== null && tapC !== null && simC) { const n = simC.S.cash - tapC; if (Math.abs(n) >= 1) { calm += n; tag(n); h.sound(n > 0 ? 'cash' : 'pay'); } } tapC = null; }); // your own decision
    return {
      calm(sim, on) { // on: the page you look at, or nothing. true: nothing moves now
        simC = sim; if (!on || who !== sim) { if (calm !== null) { calm = null; goal = show = sim.S.cash; wait = 0; h.el.textContent = h.text(goal); } return false; }
        if (calm === null) { calm = sim.S.cash; at = on; layer().textContent = ''; } else if (at !== on) { at = on; calm = sim.S.cash; } const t = h.text(calm); if (h.el.textContent !== t) h.el.textContent = t; h.el.className = calm < 0 ? 'neg' : ''; return true;
      },
      step(sim, selling) { // on every frame. selling: a day is running, so single sales only send one small coin
        const c = sim.S.cash, now = performance.now(); if (who !== sim) { who = sim; goal = show = from0 === undefined ? c : from0; from0 = undefined; wait = 0; h.el.textContent = h.text(goal); return; }
        if (c !== goal) { const n = c - goal; goal = c; if (selling && n > 0) { if (now - lastCoin > (selling > 1 ? 1700 : 420) && !still()) { lastCoin = now; const r = h.el.getBoundingClientRect(), f = h.from(); if (r.width && f[1] > 0) one('coin', f, [r.left + 20, r.top + 4], 0); } } else wait += n; }
        if (Math.abs(wait) >= 1 && now - lastFly > 500) { lastFly = now; if (selling === 3) tag(wait); else fly(wait); wait = 0; }
        if (show !== goal) { const d = goal - show; show = Math.abs(d) < 1 || still() ? goal : show + d * .14; const t = h.text(show); if (h.el.textContent !== t) h.el.textContent = t; }
      },
      reset(v) { who = null; from0 = v; }, // v: count from this amount, so what you paid to open is seen leaving
    };
  };
})(this);
