// Every card must have at least one answer that works when you have no money, or the game would freeze.
const Sim = require('../src/sim.js'), D = require('../src/data.js'), STORY = require('../src/story.js'), { play, STY } = require('./bot.js'), bad = new Set(), ok = new Set();
let day = 0; play(STY['careful grower'], 42, 300, g => { const S = g.S; if (S.day === day) return false; day = S.day;
  for (const x of STORY) if (x.when && day >= (x.from || 0)) { const c = x.when(g); if (c) (x.opts(c, g).some(o => !o.cost) ? ok : bad).add(x.id); } return false; });
console.log(ok.size + ' cards can be answered with no money' + (bad.size ? '. Stuck: ' + [...bad] : '')); if (bad.size) process.exit(1);
