// Three places to keep a game. The game you play saves itself into its own place, and never into another one.
(function (root) {
  const KEY = 'brutal-business-1', N = 3, NOW = KEY + '-slot', AT = KEY + '-at', key = i => i ? `${KEY}-s${i + 1}` : KEY; // the first place is where older versions kept their only game
  root.Slots = good => { // good(state): can this version read it
    const mem = {}; let works = true;
    const get = k => { try { const t = localStorage.getItem(k); return t === null && !works ? mem[k] || null : t; } catch (e) { works = false; return mem[k] || null; } };
    const put = (k, t) => { mem[k] = t; try { localStorage.setItem(k, t); works = true; return true; } catch (e) { works = false; return false; } };
    const cut = k => { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { works = false; } };
    const times = () => { try { const x = JSON.parse(get(AT)); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } };
    const raw = i => get(key(i)), used = i => !!raw(i);
    const read = i => { try { const s = JSON.parse(raw(i)); return good(s) ? s : null; } catch (e) { return null; } };
    let cur = +get(NOW); if (!(cur >= 0 && cur < N && used(cur))) { const T = times(); cur = [0, 1, 2].filter(used).sort((a, b) => (T[b] || 0) - (T[a] || 0))[0] || 0; }
    const api = {
      N, used, read, get at() { return cur; }, get works() { return works; }, any: () => [0, 1, 2].some(used),
      // a new game only counts as the last one played once it is saved
      go(i, played) { cur = i; if (played) put(NOW, String(i)); }, free: () => used(cur) ? [0, 1, 2].find(i => !used(i)) : cur, // where a new game can go, or undefined
      keep(t, i = cur) { const ok = put(key(i), t), T = times(); T[i] = Date.now(); put(AT, JSON.stringify(T)); if (i === cur) put(NOW, String(cur)); return ok; },
      raw, when: i => times()[i] || 0, take(i, t, at) { const ok = put(key(i), t), T = times(); T[i] = at || Date.now(); put(AT, JSON.stringify(T)); return ok; }, // a game that comes from the account
      drop(i) { cut(key(i)); const T = times(); delete T[i]; put(AT, JSON.stringify(T)); },
      list: () => [0, 1, 2].map(i => ({ i, now: i === cur, used: used(i), S: read(i), at: times()[i] || 0 })),
    };
    return api;
  };
})(this);
