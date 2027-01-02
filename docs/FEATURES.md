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
  B --> R[Manager runs one part of town]
  R --> C[Rest while it earns]
  C --> N[Next step of the long goal]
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
| 12 | 37 businesses | Deals | Each has its own busy hours, seasons and customers |
| 13 | Helpers | Ice plant, wholesale, delivery hub | Other shops get cheaper or busier while they are open |

## People

| # | Feature | Where | Works when |
|---|---|---|---|
| 14 | Hire | People | They appear behind the counter next day |
| 15 | Training | Be at the same shop, or have an experienced person there | Alone and new means many mistakes |
| 16 | Judge them | People | Facts only: days, sales, till shortages, reviews. No hidden score is shown |
| 17 | Resign and counteroffer | Card | One second chance, then they leave |
| 18 | Managers | People, with four shops, or shops in two places, after 30 days | They hire, train, keep staff and do one errand every 4 days |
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
| 29 | Going broke | Card | While you are small: keep the first shop. Later, with four businesses or more, you choose: see 67 |

## Long game

| # | Feature | Where | Works when |
|---|---|---|---|
| 30 | Five districts | Buttons, top left | Old Town, The Pier, Uptown, The Coast, The City. All open from the start |
| 31 | Calendar | Board and Your goals | Rain and school in June, typhoons, December rush, hot season from March |
| 32 | Typhoons | Card, three days before | Boarding up the day before cuts damage by 80% |
| 33 | 28 surprises | Cards, about every week | Choices with later consequences |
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

## Added in version 3

| # | Feature | Where | Works when |
|---|---|---|---|
| 48 | Suppliers squeeze small buyers | Card on day 24, then Shops | From day 30 supplies cost up to 20% more with one business, half that with two, nothing with three |
| 49 | Copycats | Card on day 44, then Shops, and carts in town | From day 60 copies take 10% of the first shop's customers a month, up to 50%. A second business or equipment pushes them back |
| 50 | Living costs rise | You and your home | 7% every 8 weeks, and a step each time you get bigger. Falls again if the business shrinks |
| 51 | Two-part tax | Tax card | 3% of sales for everyone, and 20% of profit above 200,000 in 12 weeks |
| 52 | The City | Map | Seven businesses, 5 to 13 million of your own money: restaurant, clinic, call centre, software, shopping app, hotel, data centre |
| 53 | New businesses in the other districts | Deals | Egg farm and trucking (The Pier), gym and garments (Uptown), construction (The Coast) |
| 54 | Eight ways to run a business | Shops, Running | One question with three answers. A second business of the same kind learns faster and starts better known |
| 55 | Technology gets old | Shops, Running | After 56 days customers leave until you pay for a new version |
| 56 | Upkeep | Company, Upkeep, and Shops, Running | Shops wear down. Maintenance costs about 2% of sales. Neglect makes them slow, then something breaks |
| 57 | Deliveries | Company, Upkeep | 4 to 8% extra outside Old Town, and late trucks. Vans serve three shops each. A trucking company serves all |
| 58 | Suppliers and partners | Company, Contacts | Regulars and friends pay less, up to 12% or 20%. Visits take a day, and closeness fades. Partners take up to half less |
| 59 | Land | Company, Land, or tap an empty lot | No rent on land you own. Prices move every week. Sell slowly for the full price, or today for a quarter less |
| 60 | Store managers | People | One of your own people after 20 days. Hires, trains and handles resignations in that shop |
| 61 | Office positions | People, Your team | H.R., bookkeeper, customer care, operations, auditor and lawyer, next to accountant, marketing, buyer and trainer |
| 62 | Corruption | Company, Trust | People with power may take from you. It hides in normal costs. Odd costs, notes, surprise checks, audits and an auditor find it |
| 63 | Court | Card, week board, Company, Trust | Three hearings, each one of your days. A lawyer goes to the second. Going and proof decide it |

## Added in version 4

| # | Feature | Where | Works when |
|---|---|---|---|
| 64 | Danger signs | Company, Risk | Up to seven ways companies die, each with your own number, a colour and what helps. The diary warns you too |
| 65 | Hard times | Cards, Shops | About once a year, for two or three months. Announced on the radio 16 days before, and one time in four it does not come. Food loses about 12%, hotels 40%. Banks lend nothing |
| 66 | Big customers | Card, Company, Risk | They buy every day and pay one to two months later. Late twice is the sign that they are going under |
| 67 | Three doors when you cannot pay | Card | Court protection (12 weeks, then 80% over a year), an investor for 30%, or selling businesses |
| 68 | Company loans | Money | From Uptown on. Only interest for a year, then all at once. The bank renews if your debt is below ten months of profit, and may ask for a third back early |
| 69 | Dollar loan | Money | From The Coast on. Cheaper, and it grows when the peso falls |
| 70 | Sell one business | Company, Owners | About eight weeks of profit, more or less for what the buyer sees. An offer comes in about two weeks |
| 71 | Sell the company | Company, Owners | From eight businesses. Three weeks, then two offers: more money from a rival, or jobs kept by a family. Ends the game |
| 72 | Go public | Company, Owners | Six conditions, six weeks, three days with investors. Sell 15, 25 or 40% as new shares |
| 73 | Shareholders | Card every 12 weeks | They always expect more. Pay out profit, miss the number, or fake it. Below half of the shares, three misses in a row remove you |
| 74 | False numbers | Same card | Helps once. Found out sooner or later: a fine, two thirds of the price, and maybe your job |
| 75 | Your own money | Company, Owners | Dividends and shares you sold. The company cannot lose it |
| 76 | Abroad | Company, Abroad | From The City on. Singapore, Dubai, Osaka. Three days to look first, fixed costs in their money, alone or with a partner |
| 77 | Falling peso | Card | Supplies and dollar loans cost more, foreign income is worth more |
| 78 | What you built before | First screen | The last five companies you sold or lost |

## Added in version 5

| # | Feature | Where | Works when |
|---|---|---|---|
| 79 | Prices that move | Company, Prices | Fuel, flour, meat, power and others go up and down. News says why. You can fix a price for a while |
| 80 | Good and slow years | Company, Prices | Customers spend more or less, and it hits each kind of business differently |
| 81 | Laying people off | People | You pay what the law asks. The others notice |
| 82 | Look for a cheaper supplier | Company, Suppliers | Again and again, and your old one may fight for you |
| 83 | Fixes from a first-time player | Everywhere | Limits shown early, evening cash line, honest guesses for the first morning, later positions folded away |

## Added in version 6

| # | Feature | Where | Works when |
|---|---|---|---|
| 84 | Who is this partner? | Deals, and the terms card | Four checks: people you know, city hall, their last business, a paid check. Each can miss. People who know you well tell you more. Being friendly never makes a cheat honest |
| 85 | Partners who run | Card, Deals | They take part of the building money after you pay. Pay again, stop, or sue. A contract from a lawyer saves most of it |
| 86 | Partners who skim | Company, Trust | They hide it in supplies. Found the same ways as corruption |
| 87 | Break-ins | Card, Company, Security | From the second month. Cameras scare some thieves and help the police, a guard stops most. Three-week waves are announced |
| 88 | Rubbish | Card, Company, Upkeep | From the third shop. City truck, a company, or the river |
| 89 | Five businesses | Deals | Waste company, fast food, security agency, solar farm, electric company. Three of them help your other shops |
| 90 | Things that keep | Shops, Upgrades | The ice box and similar keep two thirds of the leftovers for tomorrow. Before, it wrongly made supplies cheaper |
| 91 | Research tab | Shops, Research | Results come as a card, and stand next to the price |

## Added in version 7

| # | Feature | Where | Works when |
|---|---|---|---|
| 92 | A small start | Evening, the first two or three weeks | One shop, one decision each evening: how many to make. Price, equipment, a helper and a day off appear one at a time. Everything else is hidden until then |
| 93 | News about tomorrow | Evening | A basketball final or a road repair changes how many people come. It is the clue for your guess |
| 94 | Stars and one lesson | Evening | Three stars for a close guess, and one sentence about the biggest thing that went wrong or right. Good days bring more people, bad ones fewer |
| 95 | Something to do during the day | Yellow button | Sold out early: make more at a higher cost. Too much left: sell it cheaper. Long line: calm people down |
| 96 | Interviews | Evening, People | Two questions for each applicant. Answers are a hint, not proof |
| 97 | Six days a week | People | Everyone has a free day. You can agree on another one every two weeks. One person is no longer enough for a shop that should open daily |
| 98 | Leave | Card | With pay, without pay, or no. Saying no to a serious reason is remembered. Managers decide it for their own shops |
| 99 | Opening day | Deals, "Open for business" | You name the shop and choose how to open. Then a ribbon, a crowd, balloons for a week, and an evening that compares it with the week before. In the first week everyone pays on the spot, the school too |
| 100 | Your second shop | Evening | A bar shows how far you are from it |
| 101 | Moments that count | Cards | The first day your shop earned without you, the first late payment, and whether money still disappears after you let someone go |
| 102 | One price a day | Shops, Price | The price tag stays until the evening. Before, you could open cheap and raise the price at noon |
| 103 | Guessing for every shop | Evening | With two to four shops, each has its own stars, sentence and amount for tomorrow. You can let a shop decide by itself |
| 104 | Your shop is ready | Card, Evening | When the building work ends, a card asks you to open it. No new callers while you are building your second shop |
| 105 | Money is hard | Everywhere | Thinner profit, higher rent and living costs. Doing nothing earns almost nothing at the stand and the cart, and several bad days in a row chase customers away |
| 106 | How long your money lasts | Evening | When you are losing money, the evening says how much a day and on which day it is gone |
| 107 | Overcharging does not pay | Shops, Price | Above a fair price people walk away fast. A shop that decides by itself earns less than one you think about |
| 108 | Evening tabs | Evening | Reports, Where I'll be, Business, Contacts. Tomorrow's weather and Start stay in view at the bottom of each one |
| 109 | Less scrolling | All pages | People, Money, Deals, More, Company and Shops have tabs on top, and lists that open one row at a time |
| 110 | Things wear out | Evening Business, Shops Things | Every item has a condition. Worn helps half, broken does nothing, and a mark shows on the map. Buying again costs 30 to 45% of the new price. Regular maintenance makes things last longer |
| 111 | Approve instead of buying | Evening Businesses, Company Upkeep | With a store manager, operations manager or buyer, they ask and you approve or refuse. Some dishonest people ask too much and keep the rest |
| 112 | Meeting someone | Map, cards | The person waits for you in town, then a small scene: you walk up, wave and talk. A signed deal ends with a handshake |
| 113 | Calendar | Contacts, Deals, Where I'll be | Four weeks with weather for seven days, busy and quiet days, your plans, and who can run the shop while you are away. Move or cancel a meeting there |
| 114 | Your tools stay | Going broke | The sign and what keeps your goods are not sold any more, so you can climb back |

## Added in version 10

| # | Feature | Where | What it does |
|---|---|---|---|
| 115 | Choose where you will be | Evening Where I'll be | No day starts before you say where you will be. Reports lead there, and the speed buttons cannot skip it |
| 116 | Why you lost money | Evening Reports, Why | The biggest reasons in pesos, biggest first. Tap one to do something about it. Good days show what held you back |
| 117 | Money and shops in the report | Evening Reports, Money and Shops | A bar for what came in and for each cost, the last seven days, and every number of every shop, worst first |
| 118 | Advertise | Shops, evening Business | Flyers, a loudspeaker, phone ads or someone famous. The page says how many more buyers pay it back, and warns when more people would not help |
| 119 | Events | Shops, evening Business, Calendar | Sale day, free tasting, live music or a raffle, on a day you pick. Can be cancelled for 60% back. Results show what it really brought |
| 120 | Research any time | Shops, Research | Ask, look around or order a survey again whenever you like. Each finding shows its age |
| 121 | Call off a deal | Deals, card after a check | Stop an open or signed deal. With proof against the partner it costs you no name. Paid building money comes back in part |
| 122 | Missing cash | Reports, card | Ask each person what happened. Then a cash count, own drawers, practice, a camera, a warning, or letting go. What people say is never proof |
| 123 | Something to decide in meetings | Meeting cards | One topic per meeting: money, their last business, or the customers there |
| 124 | Two ways for each errand | Card at midday | Busy corner or side street, pay ahead or not, wait in line or pay a man at city hall |
| 125 | Look at the builders | Where I'll be | Work goes faster, and you see whether the money is really being spent on the building |
| 126 | Three ways back | After going broke | Move in with Ate Liza, sell from a cart, or sell meal cards. Each helps for four weeks and costs something |
| 127 | Say hello | Map, during the day | Tap people in your line. They wait more calmly, and now and then one tips. Small money on purpose |
| 128 | Regulars | Map, Goals People | Ten people with three talks each. After three talks they are friends and bring a few customers |
| 129 | Bets with Boy Bigtime | Evening Where I'll be | He bets against tomorrow. The forecast and your plan decide it. Things you win hang in Goals, People |
| 130 | The Barangay Times | Evening Reports | One headline a day, made from what really happened |
| 131 | Organization chart | People, Chart | The whole company or one shop: you, office, area manager, store manager, senior, staff and empty places. Tap a face for their work, promotion, pay and place |
| 132 | Senior | People, Chart, Promote | The first step up, also in a single shop. New people beside them learn a third faster. People who were there longer notice when somebody else is chosen |
| 133 | Raises and bonuses | People, Chart, Pay | What this work usually earns in town, three raises, a day or a week of extra pay, or a day for the whole team. Office people get them too, and now get offers from others. None of it makes a thief honest |
| 134 | Move somebody back | People, Chart, Promote | Takes the job and its extra pay away. They may leave |

## Added in version 11

The evening was too busy. The report is now one page, without the Why, Money and Shops pages from version 9 and 10. Rows above that name those pages mean the places listed here.

| # | Feature | Where | What it does |
|---|---|---|---|
| 135 | Where you were, where you will be | Evening, Reports and Where I'll be | Two boxes at the top. Tap the second one to choose tomorrow |
| 136 | Every business on its own line | Evening Reports | Today's profit, the last seven days, who ran it, and Failing, Bad day, Closed, New or Doing well. The worst comes first. Tap a line for its reasons and every number |
| 137 | Failing | Evening Reports | At least three days on record, a loss over the last seven days and over the last three. One bad day is not failing |
| 138 | Do this first | Evening Reports | One problem and one button, not a list |
| 139 | From the shop to you | Evening Reports | What the shop made, then your own food and home, bets, office and loans, and what you kept |
| 140 | Who is where tomorrow | Where I'll be | After you choose, every shop shows who runs it, or that it is closed |
| 141 | Closed days | Calendar, Closed days | Three weeks ahead for every shop: open, no customers, nobody there, or builders, and why |
| 142 | Choose when the builders come | Shop, Things | Up to three weeks ahead. The calendar shows closed, quiet and busy days for that shop, what a start day costs in sales, and the cheapest one. You can move it for free until they start |

## Added in version 12

| # | Feature | Where | What it does |
|---|---|---|---|
| 143 | Choosing a shop | Shops, People, Advertising | One button with the shop's picture. It opens a list with what each shop is, how it does, its last seven days and the one thing it needs. Also for hiring and moving people |
| 144 | The office as a list | People, Office | Every job with one line that explains it: working for you, worth hiring now, and later. It says what somebody is worth a day, and warns when you would lose money |
| 145 | H.R. finds people | People, Office | They look for somebody when a place is empty. You decide yourself, or let them hire alone |
| 146 | Background checks | People | ₱600 and two days, once you have H.R. They find most thieves, not all, and now and then blame an honest person |
| 147 | Bookkeeper | People, Office | Counts one till a day and works out who is there when money goes missing |
| 148 | Customer care | People, Office | You give back half as much for a wrong order, and shops with a bad name recover |
| 149 | What the office did | People, Office | The last things each of them did for you |
| 150 | Interview for the office | People, Office | Two questions, also for an accountant, auditor or H.R. |
| 151 | Talk with your own people | A person's page | Two questions a week. Asking an honest person about missing money hurts a little |
| 152 | Find a business | Deals, Find | Search all of them by name or kind, in every district, or ask around |
| 153 | Pick the day of a visit | Suppliers, partners, checks, market research | The calendar opens, up to three weeks ahead, and you can move it |

## Added in version 13

| # | Feature | Where | What it does |
|---|---|---|---|
| 154 | One open map | Map | Nothing is locked. Land and roads join Old Town, Uptown, The Coast and The City. Only The Pier is an island, reached over bridges |
| 155 | Any business, any time | Deals, Find | Ask about all of them after the first lessons. What limits you is money, not a lock. It says where the place is and what deliveries cost there |
| 156 | Your shops tomorrow | Evening, before Where I'll be | Every shop on that day: who runs it, how many customers to expect, and which one needs you. From two shops on |
| 157 | Goals without a place | Goals | Five steps: 3, 6, 10, 14 and 18 businesses, wherever you like |
| 158 | New prices | Deals | A well run shop earns its price back in about 1 month in Old Town, 2 at The Pier, 2.5 in Uptown, 3 on The Coast and up to 4 in The City. Equipment there is cheaper in the same measure |

## Added in version 14

| # | Feature | Where | What it does |
|---|---|---|---|
| 159 | Expand | Shops, Upgrade, Grow | Ten steps. Each one lets a quarter more people come and costs extra rent. Every second step makes room for one more helper |
| 160 | Upgrade the building | Shops, Upgrade, Grow | Seven steps, from a cart to a tower. People accept higher prices, rain keeps fewer away. You see it on the map |
| 161 | Open a branch | Shops, Upgrade, Grow | The same business on an empty lot, up to six. Own people, own records. Two in one part of town take customers from each other |
| 162 | Earn the next step | Shops, Upgrade, Grow | Open long enough, enough profit in two weeks, and customers who like it. The page says how long a step needs to pay for itself |
| 163 | One giant shop counts | Goals | Every step of growth counts like one more business, so one company can reach the last goal |
| 164 | Records shop by shop | Records, Better records | Notebook, daily cash count and point of sale are bought for each shop. A bigger shop pays more |
| 165 | Pages like real ones | Records, Every day | A handwritten notebook, a counted drawer, a till slip that adds up. Every level shows something the one before cannot |
| 166 | Four things that do not fit | Morning card, Records | Short cash, goods gone, too many cancelled sales, missing days. A red ring marks them. Honest mistakes make them, too |
| 167 | How to read a page | Morning card, first time | What you see, how it can be honest, how it can be theft, and what to do first |
| 168 | Question everybody | Card "Something does not fit" | Three questions for each person and week. An answer is not proof. Showing the page to somebody honest hurts |
| 169 | Security footage | Card "Something does not fit" | Needs a camera and shows only days after it was put up. You look yourself for some health, or a guard does it in two days, if the shop has one |
| 170 | Who is caught | Question card | Let them go, or let them pay back a part from the salary |
| 171 | Letters without a name | Morning card | Cut-out letters on dark paper, like no other card. Mostly right, never proof |

## Added in version 15

| # | Feature | Where | What it does |
|---|---|---|---|
| 172 | A new business has to be learned | Shops, Running | Supplies cost up to 18% more and work is slower until you know it. Working there teaches fastest. Similar businesses help, branches need nothing |
| 173 | Shops need to be seen | Shops, Running. Evening, before Where I'll be | A shop you do not visit gets careless: fewer customers, slower lines, easier theft. A store head and an area manager give you more time. The more shops, the sooner each one slips |
| 174 | Paperwork for many businesses | Reports, Money | From the third different business on, 2% of all sales for each more, at most 18%. An accountant makes it cheaper |
| 175 | Known before you sign | Deals, Find and terms | Every offer says how new it is to you, and what one more kind of business costs the whole company |

## Added in version 16

| # | Feature | Where | What it does |
|---|---|---|---|
| 176 | One job every evening | Evening: Business with one shop, Shops on ... with more | Three jobs, energy for one. Skipping is allowed and costs nothing |
| 177 | Jobs for every business | Same place | Teach somebody, count the cash, repair a thing, call a customer or supplier, look at other shops, read, eat with the team, sleep early |
| 178 | A job for each first business | Same place | Palamig: a flavour. Fishball: where the cart goes. Sari-sari: who buys on credit. Barber: empty hours. Phone repair: one of three phones |
| 179 | What last night was worth | Reports | The next evening says if it was a good choice, and the shop remembers it |
| 180 | How well you know a business, as a bar | Reports, Shops, on the map | Also for the first business, which starts at 30%. There it only improves the hints. Dark green is what today added |
| 181 | Learning bars for new people | Reports, Chart, and their own page | A line marks 85%, from where somebody can work alone. It shows training only, never honesty or talent |
| 182 | A letter without a name says where | Morning card | The shop is part of the letter, and a button opens that team |
| 183 | A path in the chart | People, Chart | Company, shop, person. Each step can be tapped, and the faces of the team are next to it |

## Added in version 17

| # | Feature | Where | What it does |
|---|---|---|---|
| 184 | A menu, services or products | Shops, Upgrade, Menu | Add things beside the main one. Each brings a few people and some money, but slows the line, leaves leftovers and has to be learned |
| 185 | A week of proof | Morning card, Menu | After seven days you see what it sold and what it was worth, after leftovers and after people who took it instead of the usual. Not everything suits every place |
| 186 | Three prices for each thing | Menu | Cheaper sells more, dearer keeps more. A new price starts a new week of counting |
| 187 | A tree for the five first businesses | Shops, Upgrade, Tree | Three paths each, two or three steps long. 24 new businesses |
| 188 | What a step needs | Tap a step | Sales of the thing that leads there, what you know, people who can work alone, expansions, a good name. Then money and closed days |
| 189 | Becoming another business | Tree, builders calendar | Place, name, people, size and records stay. Equipment is sold, and there is much to learn again |
| 190 | Changing your path | Tree | After three weeks, a quarter dearer, and you know less |
| 191 | A branch can be another small business | Upgrade, Bigger, Open a branch | Any of the five, and it has a tree of its own |
| 192 | Makers help your other shops | Works by itself | A drinks factory makes drinks cheaper for your food places, and so on |

## Added in version 18

| # | Feature | Where | What it does |
|---|---|---|---|
| 193 | Five tiers in every tree | Shops, Upgrade, Tree | The small start is tier 1. All fifteen paths now go to tier 5. 22 new businesses, from a coffee roastery to a university |
| 194 | The tree from top to bottom | Tree | Three paths side by side, tiers down the left. The whole tree fits the width of a phone |
| 195 | What the last tiers need | Tap a step | Tier 4: two people who can work alone and two expansions. Tier 5: four people and three expansions |
| 196 | One decision instead of one job | Evening, Shops | For large companies: save a shop, spend this week’s money, one goal for everybody, an investor, a big order, two managers against each other, a visit nobody expects, a manager somebody wants |
| 197 | Your office knows more | Under each answer | The accountant, marketing, the auditor, H.R. or the manager of the shop says what they think. If nobody can, the page says who could |
| 198 | Answers that come later | Report | After a week or two you read what a decision became, in money |
| 199 | Managers do the small jobs | Evening, Shops | Teaching, repairs, counting or calls: you choose once what matters most |
| 200 | The town has a limit | Upgrade, Bigger | When nearly everybody comes already, more space brings less and less, and the page says so. Before, one shop could grow to millions a day |

## Added in version 19

| # | What | Where | How you know it works |
|---|---|---|---|
| 201 | A sign on the lot | Map | A signed deal stands on its lot with a sign: how many steps, and what is next. Tap it |
| 202 | One page for a place you build | Tap the sign, or Deals, Building | To do, Trust, The deal, Business. After paying, the map goes to the lot |
| 203 | Is it a good deal? | Deals, and the card with the terms | Good, Fair, Slow or Bad, and in how many days your money is back. A range, sharper after each meeting. Measured by playing every business for three months |
| 204 | Fastest first | Deals, Find | Sorts by how soon your money is back. “I can pay now” hides the rest |
| 205 | Four buttons instead of nine | Menu | Business (or My shop), Deals, Money, More |
| 206 | All businesses in one list | Business | The one that needs you is on top. People, health check and records are in the second tab |
| 207 | One page for each business | Tap a business | One thing to do on top, then Sell, People, Grow, Records |
| 208 | Health check | Business, Whole company | Every danger with a word: fine, watch it, danger |
| 209 | Trees for eight more businesses | A business, Grow, Tree | Canteen, bakery, laundry, hardware, fish, eggs, gym, delivery hub. Three paths each, up to tier 5, 71 new businesses |
| 210 | Some businesses start high | Deals, and the tree | A hotel or a clinic shows the tier it starts on, and the tree marks the steps you skipped |
| 211 | More tabs, less scrolling | Deals, meetings, evening, health check, hire, borrow | A meeting or a deal fits on one screen of a phone |
| 212 | When to promote somebody | Morning card, and the page of the business | Once for the first senior and once for the first store manager: when, what it costs, what you get |
| 213 | Three slots | More, Games, and the start screen | Save, load, new game, copy, delete. Deleting and saving over a game ask first |

## Added in version 20

| # | What | Where | How you know it works |
|---|---|---|---|
| 214 | One life | Start screen, a switch, off by default | If you go broke the game ends. No copies, no save code. A big company may still ask the court or an investor first |
| 215 | The end of one life | Card | Days, where the money went, who stole. A reload does not undo it. It stays in the list of what you built before |
| 216 | The tree before you choose | Start screen, What it can become | Tap a step: what it costs, how long it is closed, what it brings a day |
| 217 | The tree of a deal | A call, the terms, Deals, Find, a place you build | Shows the tier it starts on, the steps you skip, and what comes after |

## Added in version 21

| # | What | Where | How you know it works |
|---|---|---|---|
| 218 | The calendar every evening | Where I’ll be | Two weeks, or the whole month. Tap a day and choose where you will be on that day |
| 219 | What you sold, next to the amount | Where I’ll be, How many. Also in Business | Today: made, sold, wanted, price, profit. Five days of what people wanted and what you sold. Red means that people went home with nothing |
| 220 | A clue about the weather | The same page | What this weather does to this shop, and how many people wanted one the last time |
| 221 | Seasons with a name | Top of the screen, the clues, Calendar, Seasons | Summer, rain, cool season, Christmas. They were always in the sales. A card comes a week before a season that changes your sales |
| 222 | Counter offers | The card with the terms | Four things to ask for, the numbers before and after, what is good and bad, and how likely a yes is. You ask once |
| 223 | Only put money in | A deal, after one meeting | They run it, you get a part of the profit every Sunday. Good and bad, and next to running it yourself |
| 224 | Your investments | Deals, Invested | What you paid, what came back, each Sunday. Look at their books, ask for missing money, sell your part |
| 225 | An investment can fail | Cards | They ask for more money, they close, or they disappear. Checks and a contract help |

## Added in version 22

| # | What | Where | How you know it works |
|---|---|---|---|
| 226 | Choose your supplier at the start | A card, right after you pick your first business | Three sellers, one tap. The price now, the price as friends, and who comes late |
| 227 | Choose after looking for others | The same card, when you come back | All three side by side. Contacts, Suppliers, Choose opens it at any time |
| 228 | A late delivery is a reason | Reports | “Mang Kardo came late”, with a button to change the supplier |
| 229 | Make more and Make fewer | Reports | Leads to the amount, already on the screen, before you choose where you will be |
| 230 | The rest of the menu, next to the amount | Where I’ll be, How many | The soup: sold, left over, price, profit, and if tomorrow’s weather helps it. It also stands at your cart |
| 231 | Charts | Reports, Charts | What you kept on each of 14 days, each business, made against wanted. Tap a day. The same as numbers below |
| 232 | Your staff tell you about the day | Reports, Staff | What they saw, with a button to do something about it. They do not say everything |

## Added in version 23

| # | What | Where | How you know it works |
|---|---|---|---|
| 233 | Now and after, before you pay | Equipment, More space, Building, Tree | Two pictures of your shop, what it sells and keeps now, and about what it would then. The guess comes from your own last days, and says so when it would bring little |
| 234 | One week with it | A card, seven open days later. Large companies find it in the charts | Seven days before next to seven days after |
| 235 | An honest answer | The same card, Business, Before and after | Weather, season and events are taken out. It says what else was different, and when nobody can know yet |
| 236 | Every upgrade of a shop | Business, Grow, Before and after | The last six, with the days, the cost and the guess |
| 237 | A mark in the chart | Reports, Charts | A small triangle on the day something new started, and the latest three upgrades below |
| 238 | The evening in five steps | Reports, Calendar, Plan, Tonight, Where I'll be | The green button always leads to the next one. The tabs of the earlier versions (Business, Contacts) are inside Plan and Calendar now |
| 239 | Plan for tomorrow, per business | Plan | One shop: how many, price, hire, improve. More shops: one line each, tap one to change it |
| 240 | Tonight pops up | Before Where I'll be, or before Start | Once each evening. "Nothing tonight" is always possible |
| 241 | Mastery of a person | People, tap someone | A bar with a line at 85%: from there somebody can be left alone. Honesty is still not shown. You only see facts |
| 242 | Your money moves | Top left | Coins fly in when you earn, notes fly out when you spend, with the amount. No flying when the device asks for less motion |
| 243 | Something you built is ready | A card on that morning | Before, then now, with confetti and what it does. Tap the picture to go back and forth. From five shops on, small equipment only gets a line |
| 244 | Everything you built | More, Your goals, Built | Every business on its first day and today, and what was added when |
| 245 | Due dates | Money, Due dates | Salaries, tax, loans, supplier, 13th month pay: the date, the amount, whether your money is enough, what happens if not, and how it is in real life |
| 246 | A warning in time | A card, and a line on the report | A week before tax, three days before the rest. The first time as an explanation, later only when money is missing |
| 247 | The tax, line by line | Money, Due dates, Tax, and on tax day | 3% of sales, 20% of profit above ₱200,000, a quarter more without records |
| 248 | Recorded sounds | Everywhere. More, Settings turns them off | Coins, notes, hammer, stamp, phone, street, rain, evening. Made with ElevenLabs |

## Added in version 24

| # | What | Where | How you know it works |
|---|---|---|---|
| 249 | Day review | The first page of every evening | What each business kept, where you were and will be, what is due, and tonight's job. Nothing to scroll with a few shops. The first lessons keep their one short page |
| 250 | Reports with only the report | Second page | Business, charts and staff. The cards above it moved to the day review |
| 251 | Tonight is no tab any more | Its card on the day review, and the pop-up | Open it early from the card and you come back to the review. Otherwise it asks before Where I'll be |
| 252 | One number for salaries | Top left, and due dates | Both show the whole sum on payday |
| 253 | Suppliers with good and bad sides | When you choose one, at the start and later | Three people, each with plus and minus lines in pesos a day, worked out from your own shop. All three fit on a phone at the start |
| 254 | A reason to look at your supplier | Day review, only when there is one | A late delivery, or a cheaper offer from someone you know. Compare opens the choice |
| 255 | The money you paid to open leaves | Top left, on a new game | It counts down from ₱10,000 |
| 256 | How well each supplier knows you | Choosing a supplier, Suppliers page, evening Calendar | A bar in four steps for each of them. Under yours: what the next step saves a day, and what it takes |
| 257 | What a visit or gift changed | Day review, the same evening | The new part of the bar is green. A gift can be sent from the supplier card |
| 258 | A friendship about to fade | Day review | Shown in the last week before it fades, with Visit |
| 259 | Map button | Left of the goal line, under your money | Opens the five parts of town, with how many businesses you have in each. A tap beside it closes it |
| 260 | Store tab | Your business, between People and Grow | Every piece of equipment with its health in percent, worst first, and the days it still has. Below it the place itself, repairs and maintenance |
| 261 | People report worn equipment | Day review | At 45% (getting old), 30% (worn) and 0% (broken), by the person who worked there. Again after a week if nothing was done. If you were alone, you notice it yourself |
| 262 | The Barangay Times | Every evening, before Day review | A front page spins in: headline, date, today's money, your stars, weather tomorrow, each business, what must not be forgotten, a letter and your next goal. Sundays also compare the week with Boy Bigtime |
| 263 | How often the paper comes | More, Settings | Every evening, only on Sundays, or never. The browser remembers it for every game |
| 264 | Account | More, Account. Also on the first page of a new game | Email and password, with no email check. The three slots are then the same on every device. Only there once src/cloudkey.js is filled in |
| 265 | Two versions of a game | After playing on two devices without a connection | Shows both with day and money. Keep one, or both in two slots. One life games cannot be kept twice |
| 266 | Sign out, delete my account | More, Account | Signing out takes the saved games off this device. Deleting removes the email and the games in the account |
| 267 | Choose who lends you money | Payday, when you are short. Also on the warning before something is due | Every lender side by side: good, bad, how much in all, and when. Marks the cheapest one that is enough, and says why the others cannot help today |
| 268 | Pay on another day | Payday, only when you are short | Choose a date 1 to 7 days later. Each day shows what you owe by then and what you may have. A later date costs more trust, silence costs much more, and a promised day can not be moved again |
| 269 | Record book in the reports | Evening, Reports, Records | The book of each shop, the whole company on one page, and better books to buy |
| 270 | A goal for each shop | My shop, Grow, or the tree | Choose any step of the tree as the goal. The card shows the road, how many steps, about how much, and one thing to do now with a button that leads there |
| 271 | Which way do you want to go? | The tree, before you have a goal, or Change | The directions side by side: first step, last step, good and bad, price, and what to sell to get there |
| 272 | Three ways to grow | My shop, Grow | Equipment, bigger or a branch, and the tree, each with one line that says what it is for. Equipment names the best one to buy now |
| 273 | For your goal | Menu, equipment | What your goal needs is marked and comes first |
| 274 | Advice follows your goal | Newspaper, evening report, map line | The next thing to do for the goal you chose. Urgent problems still come first |
| 275 | Being built | Day review, reports, plan, my shop, newspaper | A shop with the builders in shows the day it opens again. It is never called failing for those days |
| 276 | Messages | Every page on a phone | They appear above the big button, never over a title. The four big buttons on the map keep their places |
| 277 | Sold, but not paid yet | Day review | What customers still owe you, and the day they pay |
| 278 | In your hand | Reports, Today | Below what you kept: every line between the profit of the day and what your money really did. It adds up exactly |
| 279 | Customers who pay later | Tree, and the day you become one | A warning that your money goes down at first, even on good days. Salaries, dues and payday count what is paid to you before |
| 280 | Three people for every office job | People, Office | Somebody with experience, somebody cheap, and one who is hard to judge: pay, what they may bring a day, good and bad, interview |
| 281 | Bought or built | Equipment | Things are paid, brought (tomorrow, or in three days for anything with an engine), and the shop stays open. Only parts of the house need builders |
| 282 | One profit | Newspaper, Day review, Reports | A shop **makes** money, you **keep** what is left after home, office and the rest. The three pages show the same number |
| 283 | One reason | Newspaper, Reports, Plan | Selling out, a slow line or leftovers: the one that cost the most money is named first, on every page. If two of them hurt, the second is named as the second |
| 284 | One goal | Newspaper, map line | Your next goal is the same sentence in both. The big goal comes after the first weeks, under its own title |
| 285 | Put aside for tax | Reports, Today | What today adds to the tax, how much it is so far, and the day you pay. No money moves, and it does not change what you kept. After the first weeks it leads to the tax page |
| 286 | Buy the right records | Money, Due dates, Tax | One button buys the daily cash count for the shops the tax office looks at. It shows the price and what it saves by tax day, and the extra quarter is gone |
| 287 | One new thing at a time | Evening Reports, New | After the first steps, the game opens one part every second evening, with a few words about it: the tree, the day review, adverts, charts with records and tax, the calendar, letters. Old saves keep everything |
| 288 | Offers after the first step in the tree | Tree, Deals | Nobody calls about a new business until one shop has become something bigger. Then the first call comes within days, and Deals, the map and the calendar are open |
| 289 | Put aside for salaries | Reports, Today | What today adds to the salaries, how much it is so far, and the next payday. It is taken off the profit once, on the day it is worked, and leaves your hand once, on payday |
| 290 | Save code | More, Games or Save code | The whole game as text, to copy or to save as a file. It is about a fifth as long as before, shows what is in it before you load it, and says so if a piece is missing. Old codes still work. No code for one life |
| 291 | Closing time | Every evening | Pull the shutter of your shop down on the whole screen, see what you kept, read the newspaper. A day at home that earned money gets its own page, and a large company sees one dark shop. Then the evening pages with their tabs. Skip goes straight to them, Settings turns it off |
| 292 | The garage | My shop, Grow | One page for upgrades. On top your shop with its tier (I to V) and five bars: people who come, how many you can serve, who buys one more, what is saved, the price they accept. Tap a part and the green piece shows what it adds, with its price, what it earns a day and when it is paid back. The best buy is marked. More space, a better building and a second place are parts too |
| 293 | The tree, tier by tier | My shop, Grow, What it can become | The tree is the first thing on its page: what is done, what is open with its price and progress, and what is locked. The road to your goal is gold |
| 294 | Whole-screen pages | Business, Deals, Money, More | Every page fills the screen. On a phone the money is one line on top and the four buttons are at the bottom. On a computer lists stand side by side. The day waits while a page is open |

## Added in version 40

| # | Feature | Where | What it does |
|---|---|---|---|
| 295 | The Upgrades tab | Every evening | What wears out, worst first, with one button each and one for all of them. Then your goal and the upgrade that pays itself back first. "Next" stops here only when something has to be fixed or the goal is ready |
| 296 | What the goal needs, always in sight | Upgrades tab, garage, tree | Every requirement is ticked or has a bar with numbers. "Do this first" shows where to start. Under it, what each later tier asks for |
| 297 | How many branches | Business, Upgrades tab, garage, the shop itself | The same businesses stand together with their number, their week and how many more fit in town. Each shop says which branch it is |

Fixed in version 40: the town stopped drawing while customers walked away from a branch with a cup.

## Added in version 41

| # | Feature | Where | What it does |
|---|---|---|---|
| 298 | Deals and Money without tabs | Deals, Money | Each starts with one page: what waits for you first, then a list. Every page inside has a way back with a name. The same button at the bottom, and Back on a phone, go one step up. Under "Really yours to spend" are four buttons: what you owe, borrow, records, living costs |
| 299 | Deliveries, Office, People, Repairs | Business | Four doors on top of your businesses, each with one line that says if something is wrong |
| 300 | Reports from the office | Business, Office | Each person has one evening a week. They say what they found with real numbers, and one thing you could do |
| 301 | The office in 3D | Business, Office | Everybody at their desk, whoever has a report stands. three.js is loaded only for this page. Without WebGL the picture is left out |
| 302 | Your people ask during the day | Town | More food, a repair, something new. At most two a day, and the day waits. The evening shows only what you put off. An owner without staff still does it in the evening |
| 303 | Why a business fails | Business, Reports | A red card for each. Where the money goes, up to three fixes with what each could bring, then save it or sell it. After 14 days you see then and now |
| 304 | Arrows to the next business | Town | Left and right at the sides, with the name of the business. A tap on the name opens it |
| 305 | Errands for the office | Business, Office | Send somebody to look for land, find people, find a cheaper supplier, get a permit, check a lot or check prices. They are gone for some days, their desk brings nothing meanwhile, and they bring back up to three things to choose from |
| 306 | Liaison | Business, Office, hiring | A new office job. Good at every errand, and no desk waits |
| 307 | Night sky | End of the day | Dark blue with stars and a moon: the end of the day itself, and every page you open from it. So dark always means that you are still there. Business, Deals, Money and More are always white, also in the evening |
| 308 | Back goes where you came from | Every page | Open an upgrade from the evening, and Back says "Evening" and returns to the same tab. The Back button of a phone does the same |
| 309 | Brainstorm | Business, evening job | About a business that loses money. Up to five people bring four to six ideas, you choose up to three, or let the business go. The chosen ideas really happen. After 14 days you see the result next to what was hoped. It can be called at any time |
| 310 | Vote before a new branch | Growing, second place | Everybody says what they know: money, street, people, supplies. You decide, and they mind a little when nobody listens |
| 311 | Two who quarrel | Big decisions | Both sit at the table and speak. How they speak is a hint, not a proof. A fourth answer: shake hands |
| 312 | Celebration | When a business becomes something new | Dinner for everybody, or only a thank you. Once for each step |
| 313 | A decision is felt everywhere | Big decisions | Before you choose, you see what it does to each business, with a bar and money a day. The same order helps one and hurts another. A week later the evening shows what really happened to each |
| 314 | Which business comes first? | Big decisions | One gets your best people for a week, the others get less, and their managers notice |
| 315 | Every evening ends with "Where" | Evening | You always see where you will be tomorrow and confirm it with one tap. Sick or typhoon: the page says why you stay home, which shops close, and when you choose again. An errand or meeting that falls on a typhoon moves to the next free day |
| 316 | Covering a new branch | New branches | You run a new branch yourself only until somebody works there. Then you choose freely again |
| 317 | The town in 3D | Town | The same town, solid, with sun, shadows that move with the day, lit windows and street lamps at night. Turn it with two fingers, the right mouse button, or Q and E. Flying to a shop looks straight again |
| 318 | Never too heavy | Settings, "The town" | The 3D town comes a second after the start and only with a graphics chip. When it runs slowly it uses fewer pixels, then no shadows, then the drawn town comes back. You can also choose it yourself |
| 319 | Traffic is back | Town | Jeepneys, tricycles and cars drive again and stop for people. A mistake had hidden them |
| 320 | Improve: Upgrades, Repairs, Expand | A business, Improve, and every evening | One page with three tabs instead of five places. Each tab says how it is there: how many parts are fitted, how many things to fix, if you can build. The same page by day and in the evening. The old Store tab is now Repairs |
| 321 | Expand in clear boxes | Improve, Expand | More space, a better building, a second place, the next business. Each box shows the price, what it brings a day, when it is paid back, and one button. What you earn less while they build is counted in |
| 322 | When can they build? | Improve, Expand | One box on top says what is missing and the exact date the builders can come. The same date is on every button |
| 323 | One way to order builders | Calendar | First how: close the shop or stay open, with the days and lost sales of both. Then when. Then pay |
| 324 | Buy for all shops | Evening, Improve, All | The best part for each shop, with a Buy button right there. You stay on the page |
| 325 | Move people | People, Move, or a shop's People tab | Tap a person, then the shop. If it is full, two people change places. Before you do it you read what the old shop loses. Ideas on top when one shop has too many people and another too few. A store manager keeps the rank if the new shop has none |
| 326 | The week strip is back in its place | Reports, closed days, upgrades | The row with the seven days of a shop no longer floats over the text. It shared its style name with the arrows at the sides of the town |
| 327 | Call a meeting whenever you want | Business (with one shop: My shop), a shop's People tab, Improve | Day or evening. The clock stands still, it costs nothing, and it does not use up your evening. You never have to: buying and building always work without one, and nobody minds. Topics: earn more, upgrade, expand, new branch, invest. Everybody says what they would do, then you see all choices with price, money a day and payback, and the faces of who wants it. If nobody works for you yet, the button stays and tells you to hire somebody first. Your choice leads straight to buying, the builders' calendar or the new lot |
| 328 | Board of directors | Business, Call a meeting | For a big company: five shops and two store managers, or on the stock market. Four people with experience compare the whole company and say what comes first. Each looks at one thing: safety, the biggest profit, quick money, the name |
| 329 | Ideas for a shop that does well | Call a meeting, Earn more | The brainstorm was only for shops that lose money. Now every shop can have one, once in two weeks. After 14 days you see if the plan worked |
| 330 | They tell you to wait | Meetings | If the next salaries would be in danger, or something takes too long to pay back, they say so |
| 331 | A read report leaves no red dot | Business, Office | When you open a report, the dot goes away and the person walks back to the desk. You can read it again |
| 332 | Already bought | Evening, Improve, Upgrades | A shop with builders booked is not offered a second build. You see what comes and when, and can choose another day. The calendar never opens without a reason |
| 333 | New versions load by themselves | Start, evening | When you open the game and there is a newer version, it loads. If you are playing, a small notice in the evening asks first |
| 334 | Send your liaison for the papers | The page of a new business | Checking the lot, finding a supplier and getting the permit: one tap sends somebody from the office for all of them, one after the other, or for a single one. You see when they are done, and keep your days. Anybody from the office can go, a liaison is quicker. "I go" still picks a day of your own |
| 335 | Send your liaison instead of you | Evening, Where; the calendar | The bank, the papers, bargaining, checks and other errands: "Or send somebody" does them, and your day stays free, also when you had planned it already. A liaison who is out takes more, up to four, one after the other. Court, saying sorry, investors, friends and trips abroad want you |
| 336 | Security is easy to find | The page of a shop, Business | A row "Security" on every shop says if it has cameras or a guard, and you buy them there. Business has a row for all shops together |
| 337 | Act from the evening report | Evening, Reports, tap a shop | "Call a meeting" about this shop, on any evening, also when nothing is wrong, and "Send Ana to check the money". A shop where something is odd (the cash is short, a letter came) says so before you tap it |
| 338 | Have the money checked | The same place, the office, and the card "something is odd" | The auditor finds the most, then the accountant, then the bookkeeper: two days. Nobody in the office: an accountant from outside, for money, three days. You hear who takes money, or the honest reason, or that it is right. Without a record book it is harder. A check can miss something, and never blames an honest person |
| 339 | Departments | Business, Office | Accounting, Marketing, Liaison, Legal, H.R. and Operations. With two people it is a team, from four a department. The office in 3D gets a carpet and desks for each |
| 340 | A team for every job | Business, Office, a department, "Add somebody" | Up to four people for each job. Each new one adds less than the one before, and the page says what they may bring for their salary. Two liaisons do two errands at the same time. When one is out, the desk does not wait |
| 341 | Expand your office | Business, Office, "Your rooms" | One room, two rooms, a whole floor, an office building. The first person of each job always has a desk; teams need more rooms, and rooms cost rent. You can go back to a smaller one |
| 342 | The weekly report of marketing | Every week in the evening; always in Business, Office, Marketing, and in Reports, Charts | A graph for each business: who bought and who left, last week and this week, and what to do about it. Tap a day to see its numbers |
| 343 | Copy a save code from the list | More, Games | Every saved game shows its code right under its name, with a button to copy it. Games with one life have none |

## Added in version 42

Hard for the right reasons: you see what is coming, and then it is your decision.

| # | What | Where | How you know it works |
|---|---|---|---|
| 344 | The line on top says the biggest danger | The town, top left | Money that runs out, salaries you owe, a collapse, a paper with a fine, a price that no longer fits. Only when nothing is wrong it shows your goal. It always opens the page where you can do something about it |
| 345 | What you kept, and what you keep now | The line on top; My shop; what your people say | “You kept ₱95 on each haircut, now ₱58.” You hear it when a fifth is gone, not only in a page you have to find |
| 346 | News on the town | The town, above the speed buttons | Fines, warnings, new parts of the game and good news lie there as a card until you put them away. No timer. The bad news lies on top |
| 347 | The phone stops the clock | Phone | Like the desk and My week. Everything is counted in days, nothing in seconds |
| 348 | Now, first weeks, later | Next step, before you pay | What you would keep a day with the people you have, and later with everything learned and bought. The game tries it on a copy, so it comes near to the truth. When you earn less at first, it says so and does not push you |
| 349 | A big price jump scares people away | My shop, Price | More than 3% at once, and some customers stay away. They come back over ten days. You see how many before you choose. Waiting too long means a bigger jump |
| 350 | You plan your rest yourself | My week | Nobody sends you to bed any more. With no energy left you collapse: three days in bed, and the doctor wants money. The line on top warns you days before |
| 351 | In your hand | My shop, the green card | What your money really did yesterday, and the two biggest reasons why it is not the same as the profit |
| 352 | One number for a fine | My desk | The top of the desk and the paper say the same sum. Too late to be on time: start now, and you pay half. An office that asks for something gives you the days it still needs |
| 353 | Closed tiles say why | My shop | “After your first ₱2,000”, “After your first upgrade”, and so on, instead of “Later” |
| 354 | The phone glows red | Phone button | Somebody broke in, takes your money, or is gone with it. It glows until you look, and the message stands on top, in red. Ordinary news never does this |
| 355 | Caught on camera | Phone, the line on top | You hear who took your money, and one tap leads to the decision: let them go, or let them pay it back |
| 356 | Questions of a growing company | My desk | 20 new ones: your best manager takes a little, two people do the same work for different pay, your cousin needs a job, an old worker opens a shop across the street. What you did comes back weeks later |
| 357 | More shops, more decisions | My desk | About two in a week with one shop, about four with four shops |
| 358 | The line on top knows a big company | The line on top | The tax that you cannot pay, a shop that cannot be saved, somebody who takes your money, and which of your shops loses money |
| 359 | A big company is not safe | All shops | Hard times come sooner and hit harder, always with two weeks of warning. With many shops, one of the places goes bad now and then. You see the signs four weeks before |
| 360 | An honest forecast for a new place | For rent, Deals | When supplies had become dearer, nearly every place was called “maybe never” worth its money. It now counts that a new shop asks today’s prices too |
| 361 | The office comes sooner | The six stages | With a fourth shop, or three people in the office |
| 362 | Your decision of the day | My desk | In a big company, the one big thing you have time for stands on the desk |
| 363 | Your people take things off your desk | Phone, My desk | Sick calls, days off, a broken machine, a sudden order: whoever runs the shop answers, or your office. You read it under “Done for you”. Alone with one shop, everything still comes to you |
| 364 | They may spend so much without you | My desk, Who does what | Four sums to choose from. It grows with your sales until you choose one. Above it they ask you, and say what they would do |
| 365 | Who does what | My desk | Every kind of question has They or Me. What nobody can do yet names the person you would need |
| 366 | Let them do it | On a message | Who could answer it, and what they would say. Hand over this one, or all of them from now on |
| 367 | A desk that grows with you | My desk | First you do everything. Later you see decisions, things to sign, and what was done without you. Then every business in one line, the one that needs you first |
| 368 | Your week on Monday | Phone | From the fourth stage: all businesses together, the best one, and who lost money |
| 369 | Days off the way companies do it | Phone, Who does what | The boss of the shop decides. When too few people would be left, H.R. finds other days. Without H.R. it comes to you |
| 370 | Raises the way companies do it | Phone, Who does what | The boss up to the usual pay, H.R. above it, and you when four weeks of it are more than your limit |
| 371 | Somebody for payday | Phone, Money | A bookkeeper, or the accountant, pays everyone, sees a week before that the money will not be enough, and lends nobody more than they earned already |
| 372 | Working out the salaries | My desk | Without a bookkeeper it is a paper on your desk every two weeks, for everybody whose shop has no boss, from six people. Left alone, people get the wrong pay |
| 373 | New people on one paper | My desk | Several new people are signed up together. With H.R. it happens without you |
| 374 | Music that stays | Everywhere. More, Settings turns it off | It comes back at the first tap in a saved game, and after a call or another app. It is silent while you are away, and your choice to turn it off is kept |
