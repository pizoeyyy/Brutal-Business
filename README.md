# Brutal Business

A calm business tycoon about a hard thing. Pick a first business in a small isometric town, plan your week on the board, and find out whether the business can run without you.

Prototype. Plain JavaScript, no build step.

## Play

Open `index.html` in a browser.

- Tap a day on the week board, then a place, to decide where you will be.
- Drag to look around, scroll or pinch to zoom, tap a shop to open it.
- Pause, Play, Fast (8x), or End day. Space pauses. Every evening is closing time: pull the shutter down, count the money, read The Barangay Times. Then come the evening pages with their tabs: Review, Reports, Improve, Calendar, Plan, Where. Skip goes straight to them, and More, Settings turns closing time off.
- Business, Deals, Money and More fill the whole screen. The day waits while one of them is open.
- The game saves every morning and evening in the browser. More, Save code turns the whole game into text or a small file, to keep it or to play on another device. A game with one life has none.

## Files

- `src/data.js`: the town, businesses, deals, prices. Most balancing happens here.
- `src/story.js`: things that happen to you, and what each choice does.
- `src/sim.js`: the rules. No drawing, runs in Node.
- `src/company.js`: the bigger business: rivals and suppliers, relationships, upkeep, deliveries, land, positions, corruption, court. Also runs in Node.
- `src/owner.js`: how companies die and how owners leave: danger signs, hard times, big customers, company loans, court protection, selling, the stock market, other countries. Also runs in Node.
- `src/economy.js`: prices that move, news, good and bad years, layoffs, looking for suppliers. Also runs in Node.
- `src/safety.js`: partners who cheat and how to check them, thieves, cameras and guards, rubbish. Also runs in Node.
- `src/start.js`: the guided first weeks: news about tomorrow, the lesson each evening, what to do during the day. Also runs in Node.
- `src/team.js`: interviews, free days and leave. Also runs in Node.
- `src/open.js`: opening day for a new shop, and other moments that count. Also runs in Node.
- `src/books.js`: records of each shop, theft and how it shows, questions, footage, letters. Also runs in Node.
- `src/grow.js`: expansions, better buildings, branches. Also runs in Node.
- `src/paths.js`: the content of the trees: which business becomes which, the new businesses, and every menu. Only data.
- `src/tiers.js`: tier 4 and tier 5 of every path, with their menus. Only data.
- `src/more.js`: the trees of the eight other small businesses, with their menus. Only data.
- `src/deals.js`: is a deal a good deal, and what is left to do before a place opens. Also runs in Node.
- `src/firm.js`: the pages that hold it together: all businesses, one business, the health check, a deal, a lot you build on. Only returns HTML.
- `src/slots.js`: three places to keep a game.
- `src/savecode.js`: a whole game as text, and back. Also runs in Node.
- `src/boss.js`: the evenings of a large company: the big decisions, and what managers do by themselves. Also runs in Node.
- `src/tree.js`: the rules of the menu and of becoming another business. Also runs in Node.
- `src/clues.js`: clues for tomorrow: the last day, the weather, the seasons.
- `src/stake.js`: counter offers, and money in a business that somebody else runs.
- `src/stakeview.js`: the pages for both. Only returns HTML.
- `src/supply.js`: who you buy from, and what the menu sold beside the main thing. Also runs in Node.
- `src/supplyview.js`: the card and the rows for both. Only returns HTML.
- `src/dusk.js`: closing time, the shutter and the count. Only returns HTML. The steps and the movement of the shutter are in `src/ui.js`.
- `src/upkeep.js`: Repairs, for one shop or all of them, and the Improve tab of the evening for all shops together. Only returns HTML.
- `src/agenda.js`: a meeting whenever you want one: who comes, what can be chosen, and what each person would do. Also runs in Node.
- `src/fresh.js`: looks if the server has a newer version, and loads it. Does nothing when the game is opened as a file.
- `src/agendaview.js`: the page where you call a meeting. Only returns HTML. The table itself is in `src/council.js`.
- `src/moves.js`: moving people between shops: who can go, two who change places, what would help. Also runs in Node.
- `src/moveview.js`: the Move tab of People. Only returns HTML.
- `src/ask.js`: what your people ask you during the day, and what is left for the evening. Also runs in Node.
- `src/desk.js`: the weekly report of each person in the office. Also runs in Node.
- `src/save.js`: a business that loses money: why, what each fix would bring, two weeks to save it. Also runs in Node.
- `src/staffs.js`: a second, third and fourth person for every office job, the six departments, the rooms of the office, and the week of every business as marketing sees it. Also runs in Node.
- `src/check.js`: what makes a shop suspicious, and sending an auditor, accountant or bookkeeper to check its money. Also runs in Node.
- `src/send.js`: sending office people on errands: land, hiring, papers, suppliers. And the liaison. Also runs in Node.
- `src/table.js`: people at one table: the brainstorm about a failing business, the vote before a new branch, the quarrel, the dinner. Only the rules. Also runs in Node.
- `src/ripple.js`: what one decision does to every business, as a guess before and as a result a week later. Also runs in Node.
- `src/council.js`: the pages of these meetings. Without 3D everybody sits side by side in a picture.
- `src/askview.js`: the question card, and the page of a failing business. Only returns HTML.
- `src/hub.js`: the pages behind Business, Deals and Money, and the name of the way back. Only returns HTML.
- `src/scene.js`: the office in 3D. It and `src/three.min.js` (three.js 0.188, MIT licence, its notice is in the file) are only loaded when needed: for the office page, and three.js also for the town.
- `src/room.js`: the meeting room in 3D. Loaded together with `scene.js`, only when somebody sits down.
- `src/report.js`: what your people tell you in the evening, and the days for the charts. Also runs in Node.
- `src/reportview.js`: the charts and the voices. Only returns HTML.
- `src/ups.js`: before and after an upgrade: the guess, the measure, what else changed. Also runs in Node.
- `src/upview.js`: the pictures and tables for it. Only returns HTML.
- `src/treeview.js`: the pages Menu and Tree of a shop. Only returns HTML.
- `src/nights.js`: the one job you do every evening, and how well you know your first business. Also runs in Node.
- `src/trade.js`: why many businesses are harder than one: learning, shops nobody sees, paperwork. Also runs in Node.
- `src/pages.js`: how record pages, footage and letters look.
- `src/growview.js`: the Improve page of a shop, the same by day and in the evening. Upgrades: what the shop can do (`traits()` in `src/steer.js`) and the parts you can fit (`buys()` there gives the order). Repairs. Expand: more space, a better building, one more shop, the next business, and what is missing before the builders come (`growNeeds()` in `src/grow.js`). Only returns HTML.
- `src/gear.js`: pictures of equipment and record books.
- `src/view.js`: draws the town on a canvas. Under the 3D town it only draws names, signs and marks.
- `src/town3.js`: the town in 3D. Its pen takes the drawings of `view.js` and makes solid shapes out of them, so a new building is still drawn only once, in `view.js`. Loaded with `src/three.min.js` a second after the game has started, and only when the device has a graphics chip. Without one, when it runs too slowly, or when the player says so in the settings, the drawn town stays.
- `src/ui.js`, `src/style.css`: week board, panels, events, saves.
- `src/sound.js`: a generated tune, and the recorded sounds in `sounds/` (made with ElevenLabs). A soft tone takes their place if they do not load, for example when you open the file directly. Every tap wakes the sound again if the phone took it away.
- `src/purse.js`: your money on the top left, and what flies in and out of it.
- `src/dues.js`: what has to be paid and when, the tax line by line, and the warnings. It never moves money. Also runs in Node.
- `src/duesview.js`: the pages that explain it. Only returns HTML.
- `src/clash.js`: 20 questions of a growing company, where two good things do not fit together and you hear weeks later what it became. Only content, like `src/papers.js`. How often they come depends on how many shops you have (`src/cause.js`).
- `src/alarm.js`: what makes the phone glow red: a break-in, somebody who takes your money, a partner who is gone. It stops when you look. Also runs in Node.
- `src/lead.js`: the biggest danger for the line on top, what you keep on each sale, how many customers a higher price scares away at first, an honest forecast for the next business (tried on a copy of the game), and why your money moved. Also runs in Node.
- `src/handle.js`: who answers what. The people who run your shops and the people in your office take questions off your desk, up to the sum you allow, and what is too big comes to you with what they would do. Also who pays on payday, and the line for every business. Runs in Node too.
- `src/handleview.js`: the top of the desk, “Who does what”, and what was done without you. Only returns HTML.
- `src/builtview.js`: the moment something is ready, and every business then and now. Only returns HTML.
- `docs/FEATURES.md`: every feature, where it is, and how you know it works.

## Tests

- `node test/bot.js 200` plays 200 days with four strategies. Add a name to run one: `node test/bot.js 200 careful`.
- `node test/ui.js` clicks through the real page. Needs Playwright. Tests whose name begins with `idle:` play the game as it is now, where the days run by themselves. The others use the old way that stops every evening. Add part of a name to run some: `node test/ui.js salaries`. To split them over three windows: `node test/ui.js '' 1/3`, then `2/3` and `3/3`.
- `node test/opens.js` checks what opens after the first steps, and that offers wait for the first step in the tree.
- `node test/staffs.js` checks teams and rooms: who is paid, what each new person adds, and who takes over when somebody leaves.
- `node test/check.js` checks that: thieves are found most of the time, honest people are never blamed.
- `node test/send.js` checks errands for the office people: who goes, what they bring back, and that land never brings free money.
- `node test/table.js` checks the meetings (each chosen idea really happens and costs what it said) and the effects of a decision on every business.
- `node test/savecode.js` checks save codes: old ones, cut ones, wrong ones, and that the same game comes back.
- `node test/agree.js` checks that every page tells the same story: one reason, one profit, one amount for tax.
- Before every push that changes the game, raise the number behind `?v=` in `index.html` (all lines). Phones then load the new files together, not a mix of old and new ones.
- `node test/payday.js` checks who lends you money on payday, and moving payday to a later date.
- `node test/agenda.js` checks the meetings: every topic, with the team and the board, true numbers, and that talking changes nothing.
- `node test/moves.js` checks moving people: full shops, changing places, store managers, what you leave behind.
- `node test/handle.js` checks who answers what: every message with a good and a bad answer, your limit, taking things back, days off, raises, payday, and the line for every business.
- `node test/alarm.js` checks the questions of a growing company (every answer, and what it does), the dangers of a big company on the line on top, hard times, and the red phone.
- `node test/lead.js` checks the line on top, the forecast against what really happens, big price jumps, collapsing, and the way from profit to money.
- `node test/steer.js` checks the goal in the tree, the road to it, and the next thing to do.
- `node test/dues.js` checks due dates, the tax, the warnings, and the moment for new equipment.
- `node test/ups.js` checks before and after an upgrade, also against the same game without it.
- `node test/supply.js` checks who you buy from, the rest of the menu, the charts and what your staff say.
- `node test/company.js` checks the rules in `src/company.js`: land, upkeep, suppliers, corruption, trials, tax, living costs.
- `node test/owner.js` checks the rules in `src/owner.js`.
- `node test/economy.js` checks the rules in `src/economy.js`.
- `node test/safety.js` checks the rules in `src/safety.js`, and that the newest businesses earn money.
- `node test/days.js` checks closed days and choosing the day the builders come.
- `node test/office.js` checks H.R., background checks, the bookkeeper, customer care, talks with staff and the business search.
- `node test/books.js` checks records shop by shop, odd entries, questions, footage and letters.
- `node test/deals.js` checks the plain answer about a deal, the list for a place you build, and the promotion hint.
- `node test/grow.js` checks expansions, better buildings and branches.
- `node test/nights.js` checks the evening jobs, the learning bars and what a letter says.
- `node test/boss.js` checks the big decisions of a large company.
- `node test/tree.js` checks the menu, and walks every path of all five trees to its end.
- `node test/trade.js` checks learning a business, shops nobody sees, and paperwork.
- `node test/fun.js` checks advertising, events, reasons, missing cash, calling deals off, regulars, bets, ranks and pay.
- `node test/start.js` checks the first weeks, interviews, free days, leave and opening day.
- `node test/broke.js` checks that every surprise can be answered with no money.
- `node test/story.js` reads every surprise card and looks for holes in the text.

## Accounts

The game runs without any server. To let players sign in and go on at another device, it can use a Firebase project:

1. Create a project at console.firebase.google.com. The free plan is enough.
2. Build, Authentication, Sign-in method: switch on Email/Password.
3. Build, Firestore Database: create it in production mode, then paste `firestore.rules` under Rules and publish.
4. Project settings, Your apps: add a web app, and copy `apiKey` and `projectId` into `src/cloudkey.js`.

`src/cloud.js` compares the slots, `src/accountview.js` draws the pages, and `test/cloud.js` tests them against Firebase's own test server.
