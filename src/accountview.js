// The account page and the question about two versions of a game. Only returns HTML.
(function (root) {
  root.AccountPages = h => {
    const { esc, peso, clock, ofS, cloud, code } = h;
    const LINE = { busy: 'Saving to your account…', ok: '', offline: 'No connection. Your game is safe on this device and goes to your account later.', trouble: 'Your account did not answer. Your game is safe on this device. It tries again at the next save.', newer: 'Your account has a game from a newer version. Refresh this page.', again: 'Please sign in again to keep saving to your account.' };
    const line = () => { const c = cloud(); return !c.me ? '' : LINE[c.state] || (c.last ? `Saved to your account ${clock(c.last)}.` : 'Your games are in your account.'); };
    let mail = '', sure = '';
    const form = again => `<form id="acctf" class="acct" novalidate><label>Email<input id="f-mail" type="email" name="email" autocomplete="username" autocapitalize="off" spellcheck="false" value="${esc(mail || again || '')}"></label><label>Password<input id="f-pw" type="password" name="password" autocomplete="current-password"></label><p id="acctmsg" role="alert"></p>
      <div class="btns"><button type="submit" class="btn go">Sign in</button><button type="button" class="btn" data-acct="up">Create account</button></div><p class="dim">We send no email to check your address. Write it correctly: it is the only way back if you forget your password.</p><button type="button" class="link" data-acct="forgot">I forgot my password</button></form>`;
    function page(all) { // all: with the code, for a game that is being played
      const c = cloud(); if (!c.on) return code(all); const me = c.me;
      const top = !me ? `<h3>Play on every device</h3><p>Sign in here and on your other device. Your three slots are the same on both.</p>${form()}` : `<div class="slip"><b>${esc(me.email)}</b><span class="acctline">${line()}</span></div>${c.state === 'again' ? form(me.email) : `<p class="dim">Your games save themselves here and in your account. On another device, sign in with the same email.</p><p id="acctmsg" role="alert"></p>
        <div class="btns"><button type="button" class="btn soft" data-acct="out">${sure === 'out' ? 'Sign out anyway' : 'Sign out'}</button><button type="button" class="btn ${sure === 'erase' ? 'red' : 'soft'}" data-acct="erase">${sure === 'erase' ? 'Yes, delete it for good' : 'Delete my account'}</button></div>`}`;
      return `${top}<details class="why" data-keep="code"><summary>Use a save code instead</summary>${code(all)}</details>`;
    }
    const side = (t, S, at, id) => `<div class="slot"><b>${t}</b><p>${esc(ofS(S))}, day ${S.day}</p><p>${peso(S.cash)} · ${S.shops.length} business${S.shops.length > 1 ? 'es' : ''}</p>${at ? `<p class="dim">Saved ${clock(at)}</p>` : ''}<div class="btns"><button type="button" class="btn" data-pick="${id}">Keep this one</button></div></div>`;
    const two = (i, a, at, b, bt, both) => `<div class="card" tabindex="-1" role="alertdialog" aria-modal="true" aria-labelledby="twot"><h2 id="twot">Two versions of slot ${i + 1}</h2><p>This device and your account have different games here. ${both ? 'Keep one, or keep both.' : 'The other one will be gone.'}</p><div class="slots">${side('On this device', a, at, 'here')}${side('In your account', b, bt, 'there')}</div>${both ? '<div class="btns"><button type="button" class="btn go" data-pick="both">Keep both, in two slots</button></div>' : ''}</div>`;
    return { page, line, two, get mail() { return mail; }, set mail(v) { mail = v; }, get sure() { return sure; }, set sure(v) { sure = v; } };
  };
})(this);
