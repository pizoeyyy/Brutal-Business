# Brutal Business

A calm business tycoon about a hard thing. Run a palamig stand in a small isometric town, plan your week on the board, and find out whether the business can run without you.

Prototype. Plain JavaScript, no build step.

## Play

Open `index.html` in a browser.

- Tap a day on the week board, then a place, to decide where you will be.
- Drag to look around, scroll or pinch to zoom, tap a shop to open it.
- Pause, Play, Fast (8x), or Skip, which runs until something needs you. Space pauses.
- The game saves every morning in the browser. More has a save code for moving to another device.

## Files

- `src/data.js`: the town, businesses, deals, prices. Most balancing happens here.
- `src/sim.js`: the rules. No drawing, runs in Node.
- `src/view.js`: draws the town on a canvas.
- `src/ui.js`, `src/style.css`: week board, panels, events, saves.
- `src/sound.js`: generated music and coins.

## Tests

- `node test/bot.js 200` plays 200 days with four strategies. Add a name to run one: `node test/bot.js 200 careful`.
- `node test/ui.js` clicks through the real page. Needs Playwright.
