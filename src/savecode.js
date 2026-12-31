// A whole game as text: to keep it, to send it, or to play it on another device. Runs in Node too.
// BB2-<how long>-<check>-<the game, made small>. The length and the check tell a code with a missing piece from a wrong one.
// Only letters, digits, + and /, because chat apps change _ and *. Older codes, without BB2, still work.
(function (root) {
  const HEAD = 'BB2', MOST = 3e6, zips = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }, un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const pipe = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
  const check = t => { let a = 0x811c9dc5; for (let i = 0; i < t.length; i++) a = Math.imul(a ^ t.charCodeAt(i), 16777619); return (a >>> 0).toString(36); };
  async function make(text) { // z: made small. p: plain, for old browsers
    const u = new TextEncoder().encode(text), z = zips(), t = (z ? 'z' : 'p') + b64(z ? await pipe(u, new CompressionStream('deflate-raw')) : u).replace(/=+$/, ''); return [HEAD, t.length.toString(36), check(t), t].join('-');
  }
  async function read(code) { // { text }, or { err: empty, cut, bad or browser, has, of }
    const c = String(code || '').replace(/[\s\u200b\u200e\u200f\ufeff]+/g, ''); if (!c) return { err: 'empty' }; if (c.length > MOST) return { err: 'bad' };
    const m = /BB2-([0-9a-z]+)-([0-9a-z]+)-([A-Za-z0-9+/]*)/.exec(c); if (!m) { if (/BB2/.test(c)) return { err: 'cut' }; try { const text = new TextDecoder('utf-8', { fatal: true }).decode(un64(c)); return text[0] === '{' ? { text } : { err: 'bad' }; } catch (e) { return { err: 'bad' }; } }
    const of = parseInt(m[1], 36), t = m[3].slice(0, of); /* words after the code do not matter */ if (t.length < of) return { err: 'cut', has: t.length, of }; if (check(t) !== m[2]) return { err: 'bad' };
    if (t[0] === 'z' && !zips()) return { err: 'browser' }; try { const u = un64(t.slice(1)); return { text: new TextDecoder().decode(t[0] === 'z' ? await pipe(u, new DecompressionStream('deflate-raw')) : u) }; } catch (e) { return { err: 'bad' }; }
  }
  root.SaveCode = { make, read }; if (typeof module !== 'undefined' && module.exports) module.exports = root.SaveCode;
})(typeof window !== 'undefined' ? window : globalThis);
