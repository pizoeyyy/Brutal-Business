# Feature map

What the player can do, where it lives on screen, and how you know it worked. Testers use the last column as a checklist.

```mermaid
flowchart LR
  S[Pick a first business] --> D
  D[A day runs] --> E[Evening stop]
  E --> P[Choose where to be tomorrow]
  E --> U[Upgrade]
  P --> D
  U --> D
  D --> H[Hire and train]
  H --> M[Leave the shop for meetings]
  M --> B[Deal, errands, build, open]
  B --> R[Manager runs the island]
  R --> C[Rest while it earns]
  C --> N[Next island opens]
  N --> D
```

## Every day

| # | Feature | Where | Works when |
|---|---|---|---|
| 1 | Watch the day | Town | Customers walk up, queue, pay (`+45`) or leave with `!` |
| 2 | Speed | Pause, Play, Fast (8x), End day | Space also pauses. End day goes to the next evening. At night it becomes Evening, which opens the evening card again |
| 3 | Evening stop | Opens after closing | Shows profit, where money went, one piece of advice, tomorrow, upgrades |
| 4 | Plan tomorrow | Evening, or tap a day on the week board, or tap a place in town | The red figure on that day changes name and colour |
| 5 | Plan ahead | Week board, 7 days | Weather, payday, fiesta, tax and typhoon show on the day |
| 6 | Upgrade | Evening or Shops | The thing you bought appears in the shop, cash drops |
| 7 | How often to stop | Evening or More | Every evening, Sundays, never |

## Shops

| # | Feature | Where | Works when |
|---|---|---|---|
| 8 | Price | Shops, Price | Higher price, fewer customers. A forecast for tomorrow changes as you move it |
| 9 | How many to make | Shops, Price | Sold out or thrown away. Automatic by default |
| 10 | Who ran it | Shops, Results | Bars are red when you were there, blue when staff were |
| 11 | Reviews | Shops, Results | Bad ones name the cause |
| 12 | 21 businesses | Deals | Each has its own busy hours, seasons and customers |
| 13 | Helpers | Ice plant, wholesale, delivery hub | Other shops get cheaper or busier while they are open |

## People

| # | Feature | Where | Works when |
|---|---|---|---|
| 14 | Hire | People | They appear behind the counter next day |
| 15 | Training | Be at the same shop, or have an experienced person there | Alone and new means many mistakes |
| 16 | Judge them | People | Facts only: days, sales, till shortages, reviews. No hidden score is shown |
| 17 | Resign and counteroffer | Card | One second chance, then they leave |
| 18 | Managers | People, from island two, after 30 days | They hire, train, keep staff and do one errand every 4 days |
| 19 | Theft | Money, People | Seen only with good enough records. A good relationship does not prevent it, records do |

## Deals

| # | Feature | Where | Works when |
|---|---|---|---|
| 20 | Calls | Card | 2 to 4 meetings, each a day away |
| 21 | Terms | Card at the last meeting | Accept, ask once for better, walk away |
| 22 | Three errands | Board | Lot, supplier, permit |
| 23 | Build | Deals or evening | Construction shows in town |
| 24 | Open early | Deals, red button | Smoke, bad reviews, fines, higher costs until fixed |
| 24b | Look for a business | Deals, What you could open next | Shows cost, rent, good and bad. Ask around, and someone calls the next day |

## Money

| # | Feature | Where | Works when |
|---|---|---|---|
| 25 | Where it went | Money | 14 days of profit, one week broken down |
| 26 | Four ways to borrow | Money | 5-6 lender, family, supplier credit, bank. The bank needs records and a visit |
| 27 | Late payers | Shops | School, builders, offices pay weeks later |
| 28 | Tax and 13th month pay | Your goals, Coming up | Every 12 weeks, and every 20 December |
| 29 | Going broke | Card | First island: keep the stand. Later: newest shops are sold |

## Long game

| # | Feature | Where | Works when |
|---|---|---|---|
| 30 | Four islands | Goal pill, top left | Old Town, The Pier, Uptown, The Coast |
| 31 | Calendar | Board and Your goals | Rain and school in June, typhoons, December rush, hot season from March |
| 32 | Typhoons | Card, three days before | Boarding up the day before cuts damage by 80% |
| 33 | 27 surprises | Cards, about every week | Choices with later consequences |
| 34 | Your house | Tap your red-roofed house, or You in People | Better rest, fewer calls, easier travel |
| 35 | Ending | Card | A whole month of rest that still earns |
| 36 | Saves | More | Every morning and evening in the browser, plus a code to copy |

## Added in version 2

| # | Feature | Where | Works when |
|---|---|---|---|
| 37 | Pick a first business | First screen | Five choices, each with cost, good and bad points, and the cash left from ₱10,000 |
| 38 | Equipment | Shops, Equipment | Six pictured things per business. Bought ones are green, and drawn in the shop |
| 39 | Building days | Shops, Equipment | Close (rent and wages go on) or stay open in the dust (twice as long, fewer customers). Both show the lost profit first. Scaffolding in town |
| 40 | Market research | Shops, Price | Ask customers (free, a day there), check other shops (a day of errands), or pay for a survey. The forecast gets narrower, and the survey draws profit at each price |
| 41 | Record book | Records | Memory, notebook, cash count, point of sale. The page looks different and tells you more each time |
| 42 | Team | People, Your team | Empty seats for manager, accountant, marketing, buyer, trainer. Each says what it is worth to you now |
| 43 | Salaries | People, Salaries, and a card on the 14th and 28th | Pay adds up under your cash. Pay everyone, hold a name back, pay part, or pay nobody |
| 44 | Relationship | People, on each person | In words, never a number. Late pay and refusals hurt it, on-time pay, raises and thanks help. It decides who stays, not who steals |
| 45 | Advances | Card | All, half or no. It comes off the next pay. Lost if they leave first. A house rule can answer for you |
| 46 | Living expenses | You in People, or Money | Four ways to live, each with its bill. Cheap living costs health |
| 47 | Hints | First days | A ring around the next thing to tap. More, Show hints again |
