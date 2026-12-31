// The people around the business: customers who come back, a rival who bets against you, and the town paper.
// It changes little money on purpose. The numbers of the business stay the same. Runs in Node too.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./data.js') : root.DATA;
  const peso = n => '₱' + Math.round(Math.abs(n)).toLocaleString('en-US'), low = t => t[0].toLowerCase() + t.slice(1);
  // Three talks each. A reply: [what you say, what they say, what it does]. give: one for free. tip: they pay a little more. rep: they tell others
  const REGULARS = {
    tonyo: { name: 'Mang Tonyo', look: ['#5aa83c', '#b97a50', '#d8d8d8', 'short'], who: 'drives a tricycle, slowly', end: 'He parks in front of your shop now. Everybody has to look at it.', talks: [
      ['“One, please. I have been in this street for thirty years. I have never been on time.”', ['Then sit down first', '“See, that is why I am late.”', 'rep'], ['Here, quick', '“Quick? What for?”', 'tip']],
      ['“My passenger is still in the tricycle. She said ten minutes. That was before lunch.”', ['Take her one too', '“She says thank you. She is asleep, but I can tell.”', 'give'], ['Should you not go?', '“You are right.” He orders another one.', 'tip']],
      ['“I told my passengers this street is the only way to the market. It is not.”', ['You are a genius', '“I know. My wife does not.”', 'rep'], ['That is a lie, Mang Tonyo', '“It is a tour.”', 'rep']] ] },
    cora: { name: 'Aling Cora', look: ['#f26ca7', '#d99a6c', '#5b5b66', 'bun'], who: 'knows everything, and says it', end: 'If something happens in town, you hear it second. She hears it first.', talks: [
      ['“I am not saying anything. But the barber and the baker? I am not saying anything.”', ['Tell me everything', 'It takes eleven minutes. It is about a ladder.', 'rep'], ['I did not hear that', '“Good. Now listen carefully.”', 'tip']],
      ['“Your competition uses old oil. I know, because I asked. He said no. That is how I know.”', ['Mine is fresh, look', 'She looks. She looks very long.', 'rep'], ['Have one for free', '“I cannot be bought. Two, please.”', 'give']],
      ['“People ask me where to eat. I say: go there, but tell them Cora sent you. So nobody came yet?”', ['Forty people came', '“Forty-three.”', 'rep'], ['Who are you again?', 'She laughs so loud that people stop on the street.', 'rep']] ] },
    jepoy: { name: 'Jepoy', look: ['#3f7be8', '#c98a5e', '#2b1b2e', 'short'], who: 'is nine, and in business too', end: 'He sells your empty bags as “collector’s items”. You get nothing. He offered you two percent.', talks: [
      ['“I have four pesos and a very good frog.”', ['Four pesos is fine', 'You keep the pesos. The frog stays too, somehow.', 'give'], ['Keep the frog', '“Good choice. He is my best worker.”', 'rep']],
      ['“I sell water next to your line now. Hot people, cold water. You understand?”', ['That is smart', '“I know. Want to buy a part?”', 'rep'], ['You need a permit', '“You are the first who asked. Here is one peso.”', 'tip']],
      ['“My teacher asked what I want to be. I said: his boss.”', ['I will hire you in ten years', '“We will see who hires who.”', 'rep'], ['Finish school first', '“You sound like my mother. She is also poor.”', 'rep']] ] },
    father: { name: 'Father Miguel', look: ['#2b1b2e', '#e0a878', '#5b5b66', 'short'], who: 'has a very small budget and a very large roof', end: 'He mentions you on Sunday, between two saints.', talks: [
      ['“God bless your shop. Is there a discount for God?”', ['For you, always', '“I will tell Him.”', 'give'], ['He can pay cash', '“He usually pays later.”', 'rep']],
      ['“The church roof has a hole. I tell people it is a window to heaven. It rained.”', ['Something for the roof', 'He writes your name in a very big book.', 'give'], ['Try a bucket', '“We have nine. They make music.”', 'rep']],
      ['“I will talk about greed this Sunday. May I use you as an example?”', ['As a good one?', '“That depends on Sunday.”', 'rep'], ['Please do not', '“That is what the last one said.”', 'tip']] ] },
    nurse: { name: 'Nurse Joy', look: ['#e3f1f5', '#d99a6c', '#2b1b2e', 'bun'], who: 'has worked for 26 hours', end: 'She checks your pulse whenever she pays. You did not ask for that.', talks: [
      ['“What day is it? No, do not tell me. One, please.”', ['It is on me', 'She cries a little. It is a good cry.', 'give'], ['It is Tuesday', '“Which one?”', 'rep']],
      ['“You look tired. That is my professional opinion. Also my personal opinion.”', ['I will rest soon', '“That is what they all say in bed four.”', 'rep'], ['You look worse', '“Thank you. Finally somebody honest.”', 'tip']],
      ['“I slept eight hours. Eight! I did not recognise my own kitchen.”', ['Sit, tell me more', 'She tells you about the kitchen. It has a window!', 'rep'], ['Then you are ready to work here', '“How much do you pay?” She is not joking.', 'rep']] ] },
    lolo: { name: 'Lolo Ambo', look: ['#8c4bb0', '#b97a50', '#e6e6e6', 'cap'], who: 'was a champion of something', end: 'He tells everyone he taught you all of this. Maybe he did.', talks: [
      ['“In 1974 this cost ten centavos. And it was bigger. And I was taller.”', ['Ten centavos, for you', 'He actually has ten centavos. From 1974.', 'give'], ['Everything was bigger', '“Not the prices.”', 'rep']],
      ['“I will play chess against you. If I win, I eat for free.”', ['Fine, sit down', 'You lose in six moves. He brought his own salt.', 'give'], ['I know who you are', '“Then you know I also cheat.”', 'rep']],
      ['“You know your mistake? You stand too close to your shop. From there you cannot see it.”', ['What do you see?', '“A business. Yesterday I only saw a person.”', 'rep'], ['Is that wisdom?', '“It is my eyes. I left my glasses at home.”', 'rep']] ] },
    bing: { name: 'Bing', look: ['#ffd23f', '#e0a878', '#8c2f39', 'long'], who: 'films everything she eats', end: 'You are in 214 of her videos. In most of them you are blinking.', talks: [
      ['“Hi guys! Say something nice into the phone!”', ['Something nice', 'It gets eleven thousand views. Nobody knows why.', 'rep'], ['You are blocking the line', 'That one gets forty thousand.', 'rep']],
      ['“Can you make it look more expensive? But not cost more?”', ['Put a leaf on it', '“A LEAF. You are an artist.”', 'tip'], ['It looks like food', '“That is so brave of you.”', 'rep']],
      ['“They offered me money to say the other place is better. I said I have principles. Then I asked how much.”', ['And how much?', '“Forty pesos! For my principles!”', 'rep'], ['You came here', '“Yours tastes better. Do not tell the others I ate off camera.”', 'tip']] ] },
    chief: { name: 'Officer Reyes', look: ['#3a4468', '#c98a5e', '#2b1b2e', 'cap'], who: 'guards the street, mostly the shade', end: 'He stands near your shop at night. It is not for you, it is for the smell.', talks: [
      ['“Everything in order here? Good. One of those, please. For the investigation.”', ['Here, no charge', '“That would be a bribe.” He takes two.', 'give'], ['That will be the full price', 'He salutes. Nobody ever said that to him.', 'rep']],
      ['“Somebody stole a chicken. Did you see a chicken?”', ['What did it look like?', '“Like a chicken. You ask good questions.”', 'rep'], ['Try the other shop', 'He tries the other shop. It takes the whole afternoon.', 'rep']],
      ['“We found the chicken. It works at the bank now. That was a joke. I practised it.”', ['Good one', 'He tells it again. And again.', 'rep'], ['Is the chicken all right?', '“You are the only one who asked.”', 'tip']] ] },
    liza: { name: 'Teacher Liza', look: ['#1ba39a', '#d99a6c', '#4a2333', 'long'], who: 'corrects your price board', end: 'Her class visits you once a year. They ask what profit is. You still think about it.', talks: [
      ['“Your sign says ‘frech’. I brought a marker.”', ['Please fix it', 'She also fixes the sign next door. They did not ask.', 'rep'], ['It is French', '“It is not even that.”', 'tip']],
      ['“If one costs five to make, and you sell it for four, but you sell many. What are you?”', ['Popular', '“And?” … “And broke.” “Very good.”', 'rep'], ['A bank', 'She gives you a star. A real one, with glue.', 'rep']],
      ['“My students want to be rich. I told them about you. Now they want to be teachers.”', ['Ouch', '“They saw you carry the bags in the rain.”', 'rep'], ['One day they will understand', '“That is also what I say about commas.”', 'tip']] ] },
    dodong: { name: 'Dodong', look: ['#ff8f3d', '#b97a50', '#2b1b2e', 'cap'], who: 'has a new plan every week', end: 'He is still not rich. But he always knows where you are, and he always pays now.', talks: [
      ['“I pay tomorrow. I have something big coming. It is about ducks.”', ['Tomorrow is fine', 'He really comes back. He pays with a duck egg.', 'give'], ['Cash now', '“You will regret this when you see the ducks.”', 'rep']],
      ['“The ducks left. All of them. Now it is about phone covers. For people with no phone.”', ['Is that a market?', '“It is a gap in the market!”', 'rep'], ['Tell me about the ducks', 'It is a sad story, and it has a part two.', 'rep']],
      ['“I got a job. With hours! Somebody tells me when to eat! It is wonderful.”', ['I am proud of you', 'He looks away. “It is the onions.” You do not sell onions.', 'rep'], ['No more plans?', '“One small one. It is about goats.”', 'tip']] ] },
  };
  const RIVAL = { name: 'Boy Bigtime', look: ['#c21f3a', '#c98a5e', '#2b1b2e', 'short'] };
  const TROPHY = [[1, 'His left slipper', 'He walked home in the right one.'], [3, 'His sunglasses', 'He wore them at night. He said it was for business.'], [6, 'A gold chain', 'It is green now. It was never gold.'], [10, 'His karaoke microphone', 'The street is quiet. People brought you flowers.'], [15, 'The big sign above his shop', 'Now it says “igtime”. The B is at your house.'], [21, 'His mother’s recipe', 'She gave it to you herself. She said: finally somebody who works.']];
  const TAUNT = {
    offer: ['He leans on your counter with his elbows.', 'He brought a folding chair, to enjoy this.', 'He says it so loud that the whole street knows.', 'He is already smiling. That is never good.'],
    won: ['He counts the money three times, hoping it gets less.', '“That was practice,” he says. He says that a lot.', 'He pays in coins. All of them are sticky.', '“The wind was with you.” You were inside.'],
    lost: ['He dances. It is not a good dance, but it is a long one.', 'He puts your money in a picture frame.', '“No hard feelings,” he says, with hard feelings.', 'He buys something from you, with your money.'],
  };
  const add = {
    // ---- a customer you know -----------------------------------------------------------------
    friendsOf() { return Object.keys(REGULARS).filter(k => (this.S.reg || {})[k] > 2); },
    liked() { return 1 + this.friendsOf().length * .008; }, // each good friend brings a few people
    guestToday() { // who comes by today, if you are in a shop yourself. No dice from the game are used, so nothing else changes
      const S = this.S, a = S.act; delete this.T.guest; if (!S.guide && S.day < 3 || S.day < 2 || !a || a.k !== 'shop' || S.day < (S.nextReg || 0)) return; const R = S.reg = S.reg || {}, open = Object.keys(REGULARS).filter(k => (R[k] || 0) < 3); if (!open.length) return;
      const near = open.filter(k => R[k]), L = near.length > 3 || near.length && this.dice('who', S.day) < .55 ? near : open, k = L[Math.floor(this.dice('reg', S.day) * L.length) % L.length]; this.T.guest = { id: k, shop: a.id, at: 9 + this.dice('when', S.day) * 14 };
    },
    sendGuest(s, r, w) { const G = this.T.guest; if (G && !G.in && G.shop === s.id && r.owner && this.S.t >= G.at) { G.in = true; w.reg = G.id; G.w = w; } },
    guestHere() { const G = this.T.guest; return G && G.in && !G.met && this.T.walkers.includes(G.w) && G.w.age > 1 ? G : null; },
    meetGuest() { const G = this.guestHere(); if (!G) return false; G.met = true; this.S.events.push({ type: 'reg', id: G.id, n: (this.S.reg || {})[G.id] || 0, shop: G.shop }); return true; },
    reply(e, i) { // returns what they say
      const S = this.S, x = REGULARS[e.id].talks[e.n], a = x && x[i + 1], s = this.shop(e.shop) || S.shops[0]; if (!a || e.said) return ''; e.said = a[1]; S.reg = S.reg || {}; S.reg[e.id] = e.n + 1; S.nextReg = S.day + (Object.keys(S.reg).length < 3 ? 2 : 3);
      if (a[2] === 'give') { this.book('other', -Math.round(this.unitCost(s))); s.rep = Math.min(100, s.rep + 1.2); } else if (a[2] === 'tip') this.book('sales', Math.max(5, Math.round(s.price * .6 / 5) * 5)); else s.rep = Math.min(100, s.rep + .7); e.did = a[2]; e.done = S.reg[e.id] > 2; return a[1];
    },
    // ---- saying hello to people in the line -----------------------------------------------------
    greet(w) { // false: nothing to do there. Otherwise { n, tip }
      const r = this.T.shops[w.shop], s = this.shop(w.shop); if (!r || !r.owner || w.st !== 'q' || w.hi) return false; w.hi = 1; w.wait = Math.max(0, w.wait - 3); r.hi = (r.hi || 0) + 1; let tip = 0;
      if (r.hi % 6 === 0 && r.hi <= 24) { tip = Math.max(5, Math.round(s.price * .5 / 5) * 5); this.book('sales', tip); } this.T.fx.push({ d: D.LOTS[s.id].dist, x: w.x, y: w.y, t: 0, txt: tip ? `Tip +${tip}` : 'Hello!', bad: false }); return { n: r.hi, tip };
    },
    // ---- the rival ------------------------------------------------------------------------------
    daySum() { const S = this.S, H = S.shops.map(s => s.hist[s.hist.length - 1]).filter(h => h && h.day === S.day), f = k => H.reduce((a, h) => a + (h[k] || 0), 0); return { units: f('units'), rev: f('rev'), lost: f('lost'), hi: f('hi'), open: H.some(h => h.open), H }; },
    dareNow() { // a bet about tomorrow. He only looks at the last days, and you know what comes tomorrow
      const S = this.S, s = S.shops[0], H = s.hist.filter(h => h.open).slice(-5); if (H.length < 3) return null; const pick = (a, k) => a[Math.floor(this.dice(k, S.day) * a.length) % a.length], days = [...new Set(S.shops.flatMap(x => x.hist.slice(-5).map(h => h.day)))].slice(-5);
      const mean = f => days.reduce((a, d) => a + S.shops.reduce((n, x) => { const h = x.hist.find(q => q.day === d); return n + (h ? f(h) : 0); }, 0), 0) / days.length, units = mean(h => h.units || 0), rev = mean(h => h.rev), lost = mean(h => h.lost), sum = S.shops.reduce((a, x) => a + this.dayOf(x), 0);
      const stake = Math.min(20000, Math.max(50, Math.round(sum * .07 / 50) * 50)), r5 = n => Math.max(5, Math.round(n / 5) * 5), K = [['units', r5(units * 1.12), n => `You will not sell to ${n} people tomorrow.`], ['rev', Math.round(rev * 1.1 / 50) * 50, n => `Tomorrow you do not even reach ₱${n.toLocaleString('en-US')} in sales.`]];
      if (lost > 8) K.push(['lost', r5(lost * .85), n => `Tomorrow more than ${n} people walk away from you.`]); if (S.shops.length === 1 && D.TYPES[s.type].stock && !s.auto) K.push(['exact', 3, () => 'You will not guess right tomorrow. Not three stars.']); if (this.staffOn(s, S.day + 1).some(p => p.trained > .7)) K.push(['away', 1, () => 'You cannot stay away tomorrow and still make money.']);
      const L = K.filter(k => k[0] !== S.lastDare), [k, n, f] = pick(L, 'dare'); return { day: S.day + 1, k, n, stake, text: f(n), pose: pick(TAUNT.offer, 'pose') };
    },
    takeDare() { const S = this.S, x = S.dare; if (!x || S.bet || S.cash < x.stake) return false; S.bet = x; S.dare = null; return true; },
    betNow() { // during the day: how the bet stands. [now, goal]
      const S = this.S, b = S.bet; if (!b || b.day !== S.day) return null; const R = S.shops.map(s => this.T.shops[s.id]).filter(Boolean), f = g => R.reduce((a, r) => a + (g(r) || 0), 0);
      return b.k === 'units' ? [f(r => r.units), b.n] : b.k === 'rev' ? [f(r => r.rev), b.n] : b.k === 'lost' ? [f(r => r.lost), b.n] : null;
    },
    funNight() {
      const S = this.S, x = this.daySum(), pick = (a, k) => a[Math.floor(this.dice(k, S.day) * a.length) % a.length], P = this.constructor.profit(this.today()); S.betEnd = null;
      if (S.bet && S.day >= S.bet.day) { const b = S.bet, won = b.k === 'units' ? x.units >= b.n : b.k === 'rev' ? x.rev >= b.n : b.k === 'lost' ? x.open && x.lost <= b.n : b.k === 'exact' ? !!x.H.length && x.H[0].open && (S.guide ? S.guide.stars >= 3 : (this.lesson() || {}).stars === 3) : S.act.k !== 'shop' && x.H.reduce((a, h) => a + h.profit, 0) > 0;
        const U = S.duel = S.duel || { w: 0, l: 0, run: 0 }; S.bet = null; this.book('bets', won ? b.stake : -b.stake); won ? U.w++ : U.l++; U.run = won ? Math.max(1, U.run + 1) : Math.min(-1, U.run - 1); S.betEnd = { won, stake: b.stake, text: b.text, say: pick(won ? TAUNT.won : TAUNT.lost, 'say'), prize: won ? (TROPHY.find(t => t[0] === U.w) || null) : null }; }
      S.dare = null; if (!S.bet && this.can('help') && S.cash > 1500 && S.day >= (S.nextDare || 0) && this.forecast(S.day + 1) !== 'storm') { S.dare = this.dareNow(); if (S.dare) { S.lastDare = S.dare.k; S.nextDare = S.day + 2; } }
      S.race = null; if (this.dow(S.day) === 6 && S.ledger.length > 6) { const you = S.ledger.slice(-7).reduce((a, l) => a + (l.sales || 0), 0), him = Math.round(you * (.78 + .4 * this.dice('race', S.day)) / 10) * 10, U = S.duel = S.duel || { w: 0, l: 0, run: 0 }; S.race = { you: Math.round(you), him, won: you > him }; U.weeks = (U.weeks || 0) + (you > him ? 1 : 0); }
      S.paper = this.headline(x, P);
    },
    // ---- the town paper -----------------------------------------------------------------------------
    headline(x, P) {
      const S = this.S, s = S.shops[0], h = s.hist[s.hist.length - 1] || {}, t = D.TYPES[s.type], y = h.why || {}, item = t.item, shop = low(t.name), wx = this.weather(S.day), pick = a => a[Math.floor(this.dice('paper', S.day) * a.length) % a.length], L = [];
      if (S.betEnd) return S.betEnd.won ? pick([`${RIVAL.name} loses bet, blames the moon`, `Local man loses ${peso(S.betEnd.stake)}, says it was never his`, `${RIVAL.name} pays up. Slowly. In coins`, 'Rival seen kicking own signboard']) : pick([`${RIVAL.name} wins bet, tells everyone twice`, `Bet lost at the ${shop}. Street enjoys free show`, `${RIVAL.name} buys drinks for himself`, 'Victory dance blocks traffic for an hour']);
      if (wx === 'storm') return pick(['Typhoon visits town, does not buy anything', 'Everybody at home. Families meet each other']);
      if (!h.open) return pick([`The ${shop} is closed. Three people knock anyway`, 'Man waits at closed shop for two hours, “for the principle”']);
      if (h.owner === false && P > 0) L.push('Shop runs without its owner. Owner a little hurt', 'Owner stays home. Nobody asks where');
      if ((y.soldout || 0) > 12) L.push(`No ${D.many(item)} left! Woman hugs the last one`, `${Math.max(y.soldout, h.lost || 0)} people go home empty. One writes a poem`); if ((h.left || 0) > 20) L.push(`${h.left} ${D.many(item)} left over. Street dogs hold a meeting`, `Too many ${D.many(item)}. Dogs call it “the good day”`);
      if ((y.long || 0) > 12) L.push('Couple meets in the line, is now engaged', 'The line is so long that it has its own mayor'); if ((h.oops || 0) > 4) L.push('Customer gets the wrong order, says it is better', 'Everyone gets something. Nobody gets what they asked for');
      if (h.party || s.lastFest === S.day) L.push('Loud music until evening. Grandmother dances best', 'Event on our street. Officer Reyes checks the food six times'); if (S.guide && S.guide.stars === 3) L.push(`The ${shop} gets it exactly right. Experts are worried`, 'Perfect day. Nobody has anything to say'); if (P < -500) L.push(`${peso(P)} gone in one day. “An investment,” says owner`, 'Owner seen counting the same coins again');
      if (P > 3000) L.push('Good business on our street. Cousins begin to call', 'Owner smiles. People ask if everything is all right'); if (wx === 'rain') L.push('Rain. Umbrella seller seen laughing', 'It rains. Man says he knew it'); if (wx === 'sun') L.push('So hot that the ice asked for a day off', 'Dog finds shade, charges entry');
      if (!L.length || this.dice('odd', S.day) < .2) L.push('Rooster crows at noon, refuses to explain', 'Town hall clock is right again, twice', 'Lost slipper found. Nobody claims it', 'Aling Cora “did not say anything”, talks for an hour', 'Goat enters bank, leaves without a loan'); return pick(L);
    },
  };
  const put = Sim => { Sim.REGULARS = REGULARS; Sim.RIVAL = RIVAL; Sim.TROPHY = TROPHY; Object.assign(Sim.prototype, add); };
  if (node) module.exports = put; else put(root.Sim);
})(this);
