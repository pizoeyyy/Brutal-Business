// An account, and the same three slots on every device. No drawing here: the pages are in accountview.js.
// The game always saves in the browser first, so it also works without a connection. This file then compares each slot
// with the account. Every upload names the version it replaces, so two devices can never overwrite each other unseen.
(function (root) {
  const KEY = 'brutal-business-1', ACC = KEY + '-acct', SYN = KEY + '-sync', GAP = 45000, SLOTS = [0, 1, 2];
  const SAY = {
    EMAIL_EXISTS: 'There is already an account with this email. Tap “Sign in”.', EMAIL_NOT_FOUND: 'Email or password is wrong.', INVALID_PASSWORD: 'Email or password is wrong.', INVALID_LOGIN_CREDENTIALS: 'Email or password is wrong.',
    INVALID_EMAIL: 'That is not an email address.', MISSING_EMAIL: 'Write your email first.', MISSING_PASSWORD: 'Write your password too.', WEAK_PASSWORD: 'The password needs at least 6 letters or numbers.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes.',
    USER_DISABLED: 'This account is closed.', OPERATION_NOT_ALLOWED: 'Sign-in with email is not switched on in Firebase yet.', CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'To delete it, sign out, sign in again, and then delete it.', offline: 'No connection. Try again in a moment.',
  };
  const hash = t0 => { const t = t0.replace(/,"t":[-+.\de]+,"phase"/, ',"phase"'); /* the clock of the evening goes on while nobody plays */ let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length.toString(36); };
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }, un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const pipe = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
  const pack = async t => typeof CompressionStream === 'undefined' ? { data: t, zip: false } : { data: b64(await pipe(new TextEncoder().encode(t), new CompressionStream('gzip'))), zip: true };
  const unpack = async (data, zip) => zip ? new TextDecoder().decode(await pipe(un64(data), new DecompressionStream('gzip'))) : data;

  // h: slots, good(state), playing(): the slot being played or -1, took(i): a slot was filled from the account,
  // gone(i): a slot was deleted on another device, ask(i, here, there): returns 'here', 'there' or 'both', note(): something to show changed
  root.Cloud = h => {
    const K = root.CLOUDKEY || {}, on = !!(K.key && K.project && !root.claude), slots = h.slots;
    const AUTH = K.auth || 'https://identitytoolkit.googleapis.com', TOKEN = K.token || 'https://securetoken.googleapis.com', DB = `${K.db || 'https://firestore.googleapis.com'}/v1/projects/${K.project}/databases/(default)/documents/players/`, DOC = `projects/${K.project}/databases/(default)/documents`;
    const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
    let me = on ? get(ACC) : null, id = '', until = 0, state = '', last = 0, timer = 0, line = Promise.resolve(), epoch = 0;
    const base = () => { const x = get(SYN); return x && me && x.uid === me.uid && x.s ? x.s : {}; }; // slot: what it was when both sides were the same. rev: the version there, h: its hash, sent: a hash on its way
    const mark = (i, v) => { const s = base(); if (v) s[i] = v; else delete s[i]; if (me) put(SYN, { uid: me.uid, s }); };
    const show = s => { state = s; h.note(); }, bad = (code, x) => Object.assign(new Error(code), { code, ...x });
    async function call(url, o = {}) {
      let r, j; try { r = await fetch(url, o); } catch (e) { throw bad('offline'); } try { j = await r.json(); } catch (e) { j = {}; } if (r.ok) return j;
      const m = j && j.error && (j.error.message || j.error.status) || ''; throw bad(String(m).split(' ')[0].replace(/:$/, '') || 'HTTP' + r.status, { status: r.status, kind: j && j.error && j.error.status });
    }
    const post = (path, body) => call(`${AUTH}/v1/accounts:${path}?key=${encodeURIComponent(K.key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    async function token() {
      if (id && Date.now() < until) return id; const who = me; if (!who || !who.rt) throw bad('again');
      try { const r = await call(`${TOKEN}/v1/token?key=${encodeURIComponent(K.key)}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(who.rt) }); if (me !== who) throw bad('again'); id = r.id_token; until = Date.now() + (+r.expires_in - 120) * 1000; if (r.refresh_token && r.refresh_token !== me.rt) { me.rt = r.refresh_token; put(ACC, me); } return id; }
      catch (e) { if (e.status === 400) throw bad('again'); throw e; }
    }
    const db = (path, o) => db0(DB + me.uid + path, o), db0 = async (url, o = {}) => call(url, { ...o, headers: { Authorization: 'Bearer ' + await token(), ...(o.body ? { 'Content-Type': 'application/json' } : {}) } });
    const write = (w, quick) => { const body = JSON.stringify({ writes: [w] }); return db0(`${K.db || 'https://firestore.googleapis.com'}/v1/${DOC}:commit`, { method: 'POST', body, keepalive: !!quick && body.length < 60000 }); }, nameOf = i => `${DOC}/players/${me.uid}/slots/${i}`; // all or nothing: with currentDocument it only works on the version we name
    const stale = e => e.kind === 'FAILED_PRECONDITION' || e.kind === 'ALREADY_EXISTS' || e.kind === 'ABORTED' || e.status === 409 || e.status === 404;
    const row = d => { const f = d.fields || {}, s = k => f[k] && f[k].stringValue || ''; return { rev: d.updateTime, hash: s('hash'), data: s('data'), zip: !!(f.zip && f.zip.booleanValue), at: +(f.at && f.at.integerValue || 0) }; };

    async function push(i, rev, quick) { // rev: the version this replaces, nothing if there is none. Returns false if somebody was faster
      const t = slots.raw(i), hs = hash(t), b = base()[i], p = await pack(t), S = JSON.parse(t), fields = { data: { stringValue: p.data }, zip: { booleanValue: p.zip }, hash: { stringValue: hs }, day: { integerValue: String(Math.round(S.day) || 0) }, at: { integerValue: String(slots.when(i)) } };
      mark(i, { ...(b || {}), sent: hs }); // if the page closes before the answer comes, we still know that version is ours
      try { const r = await write({ update: { name: nameOf(i), fields }, currentDocument: rev ? { updateTime: rev } : { exists: false } }, quick); mark(i, { rev: r.writeResults[0].updateTime, h: hs }); last = Date.now(); return true; } catch (e) { if (stale(e)) return false; throw e; }
    }
    async function take(i, r, chosen) { // the version from the account replaces the one here
      const x = r.data ? r : row(await db('/slots/' + i)), t = await unpack(x.data, x.zip); let S; try { S = JSON.parse(t); } catch (e) { S = null; } if (!h.good(S)) throw bad('newer'); if (!chosen && slots.raw(i) && dirty(i)) return void sync(); /* you played on while it was loading */
      slots.take(i, t, x.at); mark(i, { rev: x.rev, h: hash(t) }); h.took(i);
    }
    const dirty = i => { const t = slots.raw(i), b = base()[i]; return !!t && (!b || !b.rev || hash(t) !== b.h); };
    async function look(n = 0) { // compare all three slots with the account. If another device was faster, look again
      const put1 = async (i, rev) => { if (!await push(i, rev)) throw bad('raced'); };
      try { await compare(put1); } catch (e) { if (!(e.code === 'raced' || stale(e)) || n > 2) throw e; return look(n + 1); }
    }
    async function compare(send) {
      const L = await db('/slots?pageSize=3&mask.fieldPaths=at&mask.fieldPaths=hash'), there = {}; for (const d of L.documents || []) there[d.name.split('/').pop()] = row(d);
      for (const i of SLOTS) {
        const r = there[i]; let b = base()[i]; if (r && b && b.sent && b.sent === r.hash) { b = { rev: r.rev, h: b.sent }; mark(i, b); } const t = slots.raw(i);
        if (!t) { if (!r) mark(i, null); else if (b && b.rev === r.rev) { await write({ delete: nameOf(i), currentDocument: { updateTime: r.rev } }); mark(i, null); } else await take(i, r); continue; }
        if (!r) { if (b && b.rev && !dirty(i) && h.playing() !== i) { slots.drop(i); mark(i, null); h.gone(i); } else await send(i); continue; }
        if (b && b.rev === r.rev) { if (dirty(i)) await send(i, r.rev); continue; } if (hash(t) === r.hash) { mark(i, { rev: r.rev, h: r.hash }); continue; } if (b && b.rev && !dirty(i)) { await take(i, r); continue; }
        const x = row(await db('/slots/' + i)), S = JSON.parse(await unpack(x.data, x.zip)); if (!h.good(S)) throw bad('newer'); const free = SLOTS.find(k => !slots.raw(k) && !there[k]); // both were played: only the player can say which one counts
        const a = await h.ask(i, slots.read(i), S, x.at, free !== undefined && !S.life); if (!me) return; if (a === 'there') await take(i, x, true); else { if (a === 'both') { slots.take(free, JSON.stringify(S), x.at); await send(free); } await send(i, x.rev); }
      }
    }
    const queue = fn => { const n = epoch; return line = line.then(async () => { if (!me || n !== epoch) return; try { show('busy'); await fn(); show('ok'); } catch (e) { if (n === epoch) show(e.code === 'again' || e.status === 401 ? 'again' : e.code === 'newer' ? 'newer' : e.code === 'offline' ? 'offline' : 'trouble'); } }); };
    const sync = () => queue(look);
    const some = quick => queue(async () => { const b = base(); for (const i of SLOTS) { if (!dirty(i)) continue; if (!await push(i, b[i] && b[i].rev, quick)) return look(); } if (SLOTS.some(i => !slots.raw(i) && b[i] && b[i].rev)) await look(); });
    function touch() { if (!me || timer) return; timer = setTimeout(() => { timer = 0; some(); }, Math.max(1500, GAP - (Date.now() - last))); }
    async function enter(kind, email, pw) { // returns '' or what went wrong
      email = email.trim(); if (!email) return SAY.MISSING_EMAIL; if (!pw) return SAY.MISSING_PASSWORD;
      try { const r = await post(kind === 'up' ? 'signUp' : 'signInWithPassword', { email, password: pw, returnSecureToken: true }); epoch++; line = Promise.resolve(); me = { uid: r.localId, email: r.email || email, rt: r.refreshToken }; id = r.idToken; until = Date.now() + (+r.expiresIn - 120) * 1000; put(ACC, me); const x = get(SYN); if (!x || x.uid !== me.uid) put(SYN, { uid: me.uid, s: {} }); sync(); return ''; } catch (e) { return word(e); }
    }
    const word = e => SAY[e.code] || 'That did not work. Try again in a moment.';
    const forget = () => { epoch++; line = Promise.resolve(); clearTimeout(timer); timer = 0; me = null; id = ''; put(ACC, null); put(SYN, null); state = ''; };
    async function out(sure) { // games that are safe in the account leave this device, so the next person here does not find them
      await some(); const open = SLOTS.filter(dirty); if (open.length && !sure) return open.length; for (const i of SLOTS) if (slots.raw(i) && !dirty(i)) slots.drop(i); forget(); return 0;
    }
    async function erase() { try { const t = await token(); await line; await post('delete', { idToken: t }); /* asks for a fresh sign-in. The token still opens the slots for a moment */ for (const i of SLOTS) await db('/slots/' + i, { method: 'DELETE' }); forget(); return ''; } catch (e) { return word(e); } }
    if (on) { addEventListener('online', () => me && sync()); document.addEventListener('visibilitychange', () => { if (!me) return; if (document.hidden) some(true); else sync(); }); }
    return { on, get me() { return me; }, get state() { return state; }, get last() { return last; }, start: () => me && sync(), touch, sync, enter, out, erase, forgot: async email => { if (!email.trim()) return SAY.MISSING_EMAIL; try { await post('sendOobCode', { requestType: 'PASSWORD_RESET', email: email.trim() }); return ''; } catch (e) { return e.code === 'EMAIL_NOT_FOUND' ? '' : word(e); } } };
  };
})(this);
