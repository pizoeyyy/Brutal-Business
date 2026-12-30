// Shared data: the town map, businesses, contacts and names. No DOM here.
(function (root) {
  const N = 42;
  const ROAD = [13, 14, 27, 28], WALK = [12, 15, 26, 29];
  const isR = v => ROAD.includes(v), isW = v => WALK.includes(v);
  // 'road' | 'cross' | 'walk' | 'land'
  function cell(x, y) {
    if (isR(x) && isR(y)) return 'road';
    if (isR(x)) return isW(y) ? 'cross' : 'road';
    if (isR(y)) return isW(x) ? 'cross' : 'road';
    return isW(x) || isW(y) ? 'walk' : 'land';
  }
  const inTown = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  const walkable = (x, y) => inTown(x, y) && cell(x, y) !== 'road' && cell(x, y) !== 'land';

  // Four islands on one map, joined by bridges. Shop and place coordinates are local to their island.
  const DISTRICTS = {
    old:   { name: 'Old Town', ox: 0, oy: 0, ground: '#86d86a', tuft: '#6cc354' },
    pier:  { name: 'The Pier', ox: 56, oy: 0, ground: '#a9cf8a', tuft: '#86b56c' },
    up:    { name: 'Uptown', ox: 0, oy: -56, ground: '#8fd6a8', tuft: '#6fbf8b' },
    coast: { name: 'The Coast', ox: 56, oy: -56, ground: '#f6e2ac', tuft: '#d9c07e' },
  };
  const WATER = { pier: { x: 30.6, y: 30.6, w: 12.3, d: 12.3 } }; // the harbour

  // face: the side customers stand on. 'y' faces down-left, 'x' faces down-right.
  const LOTS = {
    stand:    { x: 20.5, y: 23.5, w: 3,   d: 2.5, face: 'y' },
    canteen:  { x: 31,   y: 22.5, w: 3.5, d: 3.5, face: 'y' },
    milktea:  { x: 8.5,  y: 17.5, w: 3.5, d: 3.5, face: 'x' },
    bakery:   { x: 17.5, y: 8,    w: 4,   d: 4,   face: 'y' },
    laundry:  { x: 22,   y: 32,   w: 4,   d: 4,   face: 'x' },
    hardware: { x: 30.5, y: 7,    w: 5,   d: 5,   face: 'y' },
    grill:      { dist: 'pier', x: 17.5, y: 22.5, w: 4,   d: 3.5, face: 'y' },
    fish:       { dist: 'pier', x: 31,   y: 22.5, w: 4,   d: 3.5, face: 'y' },
    ice:        { dist: 'pier', x: 7.5,  y: 17.5, w: 4.5, d: 4.5, face: 'x' },
    carinderia: { dist: 'pier', x: 17.5, y: 8.5,  w: 4,   d: 3.5, face: 'y' },
    wholesale:  { dist: 'pier', x: 21,   y: 31.5, w: 5,   d: 5,   face: 'x' },
    coffee:     { dist: 'up', x: 20.5, y: 22.5, w: 3.5, d: 3.5, face: 'y' },
    salon:      { dist: 'up', x: 8.5,  y: 31,   w: 3.5, d: 3.5, face: 'x' },
    print:      { dist: 'up', x: 31,   y: 8.5,  w: 4,   d: 3.5, face: 'y' },
    pharmacy:   { dist: 'up', x: 32,   y: 22,   w: 4,   d: 4,   face: 'y' },
    hub:        { dist: 'up', x: 21.5, y: 7,    w: 4.5, d: 4.5, face: 'x' },
    gifts:      { dist: 'coast', x: 18,  y: 8.5,  w: 3.5, d: 3.5, face: 'y' },
    seafood:    { dist: 'coast', x: 19,  y: 22,   w: 4,   d: 4,   face: 'y' },
    boats:      { dist: 'coast', x: 31,  y: 22.5, w: 4,   d: 3.5, face: 'y' },
    inn:        { dist: 'coast', x: 8,   y: 17.5, w: 4,   d: 4,   face: 'x' },
    resort:     { dist: 'coast', x: 31,  y: 5,    w: 7,   d: 7,   face: 'y' },
  };
  const PLACES = {
    home:     { x: 16.5, y: 17,   w: 3.2, d: 3.2, name: 'Home' },
    supplier: { x: 3,    y: 6.5,  w: 5.5, d: 5.5, name: 'Supplier' },
    hall:     { x: 33,   y: 32,   w: 6,   d: 6,   name: 'City hall' },
    bank:     { x: 8,    y: 31,   w: 4,   d: 4,   name: 'Bank' },
    school:   { x: 32,   y: 16.5, w: 8,   d: 4,   name: 'School' },
    cafe:     { x: 8.5,  y: 36.5, w: 3.5, d: 3.5, name: 'Café' },
    tita:     { x: 4,    y: 22,   w: 3.6, d: 3.6, name: 'Tita Baby' },
    dennis:   { x: 17,   y: 34.5, w: 3.4, d: 3.4, name: 'Dennis' },
    paz:      { x: 37.4, y: 8.6,  w: 3.4, d: 3.4, name: 'Engr. Paz' },
    market:  { dist: 'pier', x: 32, y: 16.2, w: 8, d: 4, name: 'Public market' },
    cora:    { dist: 'pier', x: 4, y: 6.5, w: 3.4, d: 3.4, name: 'Manang Cora', wall: '#ffd1c2', roof: '#d9583f' },
    tonyo:   { dist: 'pier', x: 32.5, y: 6, w: 3.4, d: 3.4, name: 'Mang Tonyo', wall: '#cfe3ff', roof: '#2f8f83' },
    ising:   { dist: 'pier', x: 4, y: 23, w: 3.2, d: 3.2, name: 'Aling Ising', wall: '#ffeeb0', roof: '#b0567d' },
    chua:    { dist: 'pier', x: 8, y: 31, w: 3.6, d: 3.6, name: 'Mr. Chua', wall: '#e6dcff', roof: '#4b63b8' },
    vic:     { dist: 'pier', x: 16.5, y: 36, w: 3.4, d: 3.4, name: 'Vic', wall: '#d6f0e2', roof: '#c9793a' },
    mall:    { dist: 'up', x: 31.5, y: 15.9, w: 9, d: 4.4, name: 'The mall' },
    iris:    { dist: 'up', x: 16.5, y: 16.6, w: 3.3, d: 3.3, name: 'Iris', tall: 118, wall: '#ffe9d6', roof: '#c44a72' },
    jojo:    { dist: 'up', x: 4, y: 6, w: 3.6, d: 3.6, name: 'Jojo', tall: 104, wall: '#fbe3ff', roof: '#8c4bb0' },
    mel:     { dist: 'up', x: 37.5, y: 6.5, w: 3.4, d: 3.4, name: 'Mel', tall: 90, wall: '#d5e8ff', roof: '#2f6fd6' },
    santos:  { dist: 'up', x: 32, y: 32, w: 3.8, d: 3.8, name: 'Dr. Santos', tall: 126, wall: '#e8f7ee', roof: '#24945a' },
    kim:     { dist: 'up', x: 17, y: 33, w: 3.6, d: 3.6, name: 'Kim', tall: 140, wall: '#e3e8f7', roof: '#3b4568' },
    light:   { dist: 'coast', x: 36.5, y: 36.5, w: 2.6, d: 2.6, name: 'Lighthouse' },
    pilar:   { dist: 'coast', x: 4, y: 6, w: 3.4, d: 3.4, name: 'Lola Pilar', wall: '#fff3d6', roof: '#b0567d' },
    berto:   { dist: 'coast', x: 4, y: 24, w: 3.4, d: 3.4, name: 'Chef Berto', wall: '#ffd9b8', roof: '#e8343f' },
    dindo:   { dist: 'coast', x: 33, y: 16.8, w: 3.2, d: 3.2, name: 'Captain Dindo', wall: '#cfe3ff', roof: '#1f8a9a' },
    aida:    { dist: 'coast', x: 8, y: 33, w: 3.4, d: 3.4, name: 'Aida', wall: '#ffe9b0', roof: '#5b8a3c' },
    reyes:   { dist: 'coast', x: 17.5, y: 33, w: 4, d: 4, name: 'Mrs. Reyes', tall: 84, wall: '#ffffff', roof: '#e0a51f' },
    stoppier:  { dist: 'pier', x: 9.6, y: 9.7, w: 2, d: 2, name: 'Jeepney stop', stop: true },
    stopup:    { dist: 'up', x: 16.4, y: 23.6, w: 2, d: 2, name: 'Jeepney stop', stop: true },
    stopcoast: { dist: 'coast', x: 9.6, y: 23.8, w: 2, d: 2, name: 'Jeepney stop', stop: true },
  };
  for (const o of [LOTS, PLACES]) for (const k in o) o[k].dist = o[k].dist || 'old';

  // wk: weekend multiplier. peak: when people come. sea: season multipliers (hot Mar-May, wet Jun-Oct, xmas Dec).
  // demand = customers on an ordinary day at reputation 50 and the usual price.
  const TYPES = {
    stand:    { name: 'Palamig stand', tag: 'Stand', item: 'cup', price: 45, min: 25, max: 80, cost: 19, demand: 76, wx: { sun: 1.3, cloud: 1, rain: 0.55 }, rent: 150, slots: 2, stock: true, up: [6000, 20000], sea: { hot: 1.35 }, cool: true, color: '#e8343f' },
    // the other first businesses you can pick
    fishball: { name: 'Fishball cart', tag: 'Cart', item: 'stick', price: 30, min: 18, max: 55, cost: 11, demand: 118, wx: { sun: 1.05, cloud: 1.1, rain: 0.6 }, rent: 120, slots: 2, stock: true, peak: 'late', food: true, sea: { xmas: 1.3 }, up: [6000, 20000], color: '#f2a01f' },
    sarisari: { name: 'Sari-sari store', tag: 'Store', item: 'item', price: 55, min: 44, max: 75, cost: 38, demand: 135, wx: { sun: 1, cloud: 1, rain: 0.95 }, rent: 100, slots: 2, stock: false, creditDays: 14, creditShare: 0.25, payer: 'Your neighbours', sea: { xmas: 1.25 }, up: [6000, 20000], color: '#3f7be8' },
    barber:   { name: 'Barber chair', tag: 'Barber', item: 'haircut', price: 120, min: 70, max: 220, cost: 14, demand: 14, wx: { sun: 1, cloud: 1, rain: 0.85 }, rent: 250, slots: 2, stock: false, service: true, wk: 1.3, loyal: true, sea: { xmas: 1.3 }, up: [6000, 20000], color: '#1ba39a' },
    phonefix: { name: 'Phone repair kiosk', tag: 'Kiosk', item: 'repair', price: 380, min: 240, max: 620, cost: 215, demand: 9, wx: { sun: 1, cloud: 1, rain: 1.05 }, rent: 200, slots: 2, stock: false, service: true, sea: { xmas: 1.2 }, up: [6000, 20000], color: '#8c4bb0' },
    canteen:  { name: 'School canteen', item: 'snack', price: 40, min: 25, max: 65, cost: 18, demand: 92, wx: { sun: 1, cloud: 1, rain: 0.95 }, rent: 200, slots: 2, stock: true, weekdays: true, creditDays: 14, creditShare: 0.6, up: [9000, 26000], payer: 'The school', color: '#2fa866' },
    milktea:  { name: 'Milk tea shop', item: 'milk tea', price: 95, min: 60, max: 150, cost: 40, demand: 58, wx: { sun: 1.2, cloud: 1, rain: 0.7 }, rent: 600, slots: 2, stock: true, trend: true, up: [16000, 42000], sea: { hot: 1.2 }, cool: true, food: true, color: '#f26ca7' },
    bakery:   { name: 'Bakery', item: 'bread', price: 60, min: 35, max: 100, cost: 24, demand: 86, wx: { sun: 0.95, cloud: 1, rain: 1.05 }, rent: 500, slots: 3, stock: true, up: [18000, 48000], sea: { xmas: 1.5 }, food: true, color: '#f08a35' },
    laundry:  { name: 'Laundry shop', service: true, item: 'load', price: 170, min: 110, max: 260, cost: 55, demand: 44, wx: { sun: 0.8, cloud: 1, rain: 1.5 }, rent: 900, slots: 2, stock: false, up: [30000, 75000], sea: { wet: 1.1 }, color: '#3f7be8' },
    hardware: { name: 'Hardware store', item: 'order', price: 420, min: 300, max: 600, cost: 285, demand: 50, wx: { sun: 1.1, cloud: 1, rain: 0.7 }, rent: 1500, slots: 3, stock: false, creditDays: 28, creditShare: 0.4, up: [55000, 140000], sea: { hot: 1.25, wet: 0.88 }, payer: 'Your builders', color: '#e0a51f' },
    grill:      { name: 'Barbecue grill', item: 'plate', price: 120, min: 80, max: 190, cost: 52, demand: 80, wx: { sun: 1.1, cloud: 1, rain: 0.6 }, rent: 900, slots: 3, stock: true, peak: 'late', sea: { xmas: 1.3 }, cool: true, food: true, up: [45000, 110000], color: '#c8452f' },
    fish:       { name: 'Fish stall', item: 'kilo', price: 220, min: 160, max: 320, cost: 148, demand: 84, wx: { sun: 1, cloud: 1, rain: 0.85 }, rent: 1100, slots: 3, stock: true, peak: 'early', sea: { wet: 0.85 }, cool: true, up: [50000, 120000], color: '#2b8fb8' },
    carinderia: { name: 'Carinderia', item: 'meal', price: 85, min: 55, max: 130, cost: 37, demand: 132, wx: { sun: 1, cloud: 1, rain: 0.9 }, rent: 900, slots: 4, stock: true, peak: 'noon', food: true, up: [55000, 130000], color: '#4f9b3c' },
    ice:        { name: 'Ice plant', item: 'block', price: 260, min: 180, max: 380, cost: 108, demand: 50, wx: { sun: 1.35, cloud: 1, rain: 0.65 }, rent: 1700, slots: 2, stock: false, sea: { hot: 1.4 }, up: [90000, 200000], color: '#4fb7d6', perk: 'Your drinks, fish and grill cost 15% less to supply.' },
    wholesale:  { name: 'Wholesale grocery', item: 'box', price: 900, min: 740, max: 1200, cost: 690, demand: 54, wx: { sun: 1, cloud: 1, rain: 0.85 }, rent: 2600, slots: 4, stock: false, sea: { xmas: 1.4 }, creditDays: 28, creditShare: 0.3, payer: 'Your sari-sari stores', up: [130000, 280000], color: '#7a5cc4', perk: 'Supplies cost 8% less in every shop.' },
    coffee:     { name: 'Coffee bar', item: 'coffee', price: 150, min: 100, max: 230, cost: 47, demand: 98, wx: { sun: 1, cloud: 1.05, rain: 0.95 }, rent: 3200, slots: 3, stock: true, wk: 0.45, peak: 'early', sea: { xmas: 1.2 }, food: true, up: [140000, 300000], color: '#8a5a3c' },
    salon:      { name: 'Salon', service: true, item: 'visit', price: 450, min: 300, max: 680, cost: 125, demand: 46, wx: { sun: 1, cloud: 1, rain: 0.85 }, rent: 3000, slots: 4, stock: false, wk: 1.4, sea: { xmas: 1.5 }, loyal: true, up: [170000, 360000], color: '#d65a9b' },
    print:      { name: 'Print shop', service: true, item: 'job', price: 620, min: 450, max: 900, cost: 300, demand: 54, wx: { sun: 1, cloud: 1, rain: 1 }, rent: 3400, slots: 3, stock: false, wk: 0.4, monthEnd: true, creditDays: 28, creditShare: 0.5, payer: 'Your office clients', up: [200000, 420000], color: '#3a62ad' },
    pharmacy:   { name: 'Pharmacy', item: 'order', price: 380, min: 300, max: 520, cost: 236, demand: 108, wx: { sun: 0.95, cloud: 1, rain: 1.25 }, rent: 4500, slots: 4, stock: false, sea: { wet: 1.15 }, up: [240000, 500000], color: '#24945a' },
    hub:        { name: 'Delivery hub', service: true, item: 'delivery', price: 190, min: 130, max: 280, cost: 92, demand: 112, wx: { sun: 0.9, cloud: 1, rain: 1.5 }, rent: 3800, slots: 4, stock: false, peak: 'noon', up: [260000, 540000], color: '#f2a01f', perk: 'All your food shops get 12% more orders, and rain hurts them half as much.' },
    gifts:      { name: 'Pasalubong shop', item: 'gift box', price: 320, min: 220, max: 480, cost: 145, demand: 84, wx: { sun: 1.1, cloud: 1, rain: 0.7 }, rent: 4500, slots: 3, stock: true, wk: 1.6, sea: { hot: 1.3, xmas: 1.6 }, up: [300000, 600000], color: '#e0705a' },
    seafood:    { name: 'Seafood restaurant', item: 'table', price: 1400, min: 1000, max: 2000, cost: 740, demand: 50, wx: { sun: 1.1, cloud: 1, rain: 0.7 }, rent: 6500, slots: 4, stock: false, wk: 1.3, peak: 'late', sea: { hot: 1.25 }, food: true, up: [450000, 900000], color: '#d9443a' },
    boats:      { name: 'Island boat trips', service: true, item: 'trip', price: 900, min: 650, max: 1300, cost: 310, demand: 56, wx: { sun: 1.5, cloud: 0.9, rain: 0.1 }, rent: 5000, slots: 4, stock: false, wk: 1.5, peak: 'early', sea: { hot: 1.5, wet: 0.7 }, up: [500000, 1000000], color: '#1f8a9a' },
    inn:        { name: 'Beach inn', service: true, item: 'night', price: 2200, min: 1500, max: 3200, cost: 880, demand: 30, wx: { sun: 1.15, cloud: 1, rain: 0.75 }, rent: 9000, slots: 4, stock: false, wk: 1.5, sea: { hot: 1.5, wet: 0.7, xmas: 1.3 }, up: [700000, 1400000], color: '#e0a35a' },
    resort:     { name: 'Beach resort', service: true, item: 'stay', price: 4800, min: 3400, max: 7000, cost: 2050, demand: 34, wx: { sun: 1.15, cloud: 1, rain: 0.8 }, rent: 24000, slots: 6, stock: false, wk: 1.4, sea: { hot: 1.5, wet: 0.75, xmas: 1.4 }, up: [1800000, 3500000], color: '#1ba39a' },
  };

  // What you can start with, out of CAPITAL. `cost` opens the doors, the rest is what you live on.
  const CAPITAL = 10000;
  const START = {
    stand: { cost: 4000, pic: 'juice', line: 'Cold drinks by the plaza.', level: 'Easy start', pros: ['Very busy on hot days', 'Cheap to open', 'Good profit on each cup'], cons: ['Rain keeps people away', 'Leftovers are thrown away'] },
    fishball: { cost: 3500, pic: 'grill', line: 'Fishballs on a stick, after school and work.', level: 'Easy start', pros: ['Cheapest to open', 'The most customers', 'Keeps most of each sale'], cons: ['Everyone comes at once, late in the day', 'Rain hurts, and leftovers are thrown away'] },
    sarisari: { cost: 6500, pic: 'rack', line: 'Small goods for the whole street.', level: 'Steady', pros: ['Sells the same in any weather', 'Nothing spoils'], cons: ['Very thin profit on each item', 'Neighbours pay for a quarter of it two weeks later'] },
    barber: { cost: 5000, pic: 'chair', line: 'One chair, one mirror, your hands.', level: 'Hands on', pros: ['Almost all of each haircut is yours', 'Nothing to throw away', 'Strong weekends'], cons: ['You can only cut so much hair in a day', 'If a barber leaves you, their regulars follow'] },
    phonefix: { cost: 7500, pic: 'phone', line: 'Cracked screens and dead batteries.', level: 'Risky', pros: ['Every repair is worth a lot', 'Rain does not matter', 'Nothing to throw away'], cons: ['Few customers a day', 'One mistake costs a whole repair', 'Little cash left to start with'] },
  };
  function traits(id) { // the good and the bad of any business, from its own numbers
    const t = TYPES[id], keep = 1 - t.cost / t.price, sea = t.sea || {}, p = [], c = [];
    if (START[id]) return [START[id].pros, START[id].cons];
    if (t.perk) p.push(t.perk.replace(/\.$/, '')); if (keep >= .6) p.push('Keeps most of each sale'); if (t.wx.rain >= 1.1) p.push('Busier when it rains'); else if (t.wx.rain >= .9 && !t.weekdays) p.push('Steady in any weather'); if (t.wx.sun >= 1.25) p.push('Very busy on hot days'); if (t.wk > 1.25) p.push('Strong weekends'); if (sea.xmas > 1.25) p.push('Booms in December'); if (!t.stock) p.push('Nothing to throw away'); if (t.creditDays && t.weekdays) p.push('Hundreds of students every day');
    if (t.wx.rain <= .7) c.push('Rain keeps people away'); if (t.trend) c.push('The craze will cool down'); if (keep <= .35) c.push('Thin profit on each sale'); if (t.creditDays) c.push('Customers pay weeks late'); if (t.weekdays) c.push('Shut on weekends and in April and May'); if (t.wk < .6) c.push('Quiet weekends'); if (t.monthEnd) c.push('Busy only at the end of the month'); if (t.loyal) c.push('If staff leave, their regulars follow'); if (t.slots > 3) c.push('Needs a big team'); if (t.stock) c.push('Leftovers are thrown away'); if (t.rent >= 3000) c.push('High rent, busy or not'); if (!c.length) c.push('Costs a lot to build');
    return [p.slice(0, 3), c.slice(0, 3)];
  }
  const RIVALS = ['Aling Nena', 'Kuya Boy', 'The corner shop', 'Jolly’s', 'Mang Tino', 'The mall branch'];

  const DEALS = {
    canteen: { who: 'Kuya Ben', place: 'school', from: 8, needs: 0, meets: 2, window: 9, build: 4,
      pitch: 'The school wants someone to run a canteen.',
      facts: ['Students buy every weekday. Weekends are empty.', 'The school is slow to pay. The last canteen closed waiting for money.'],
      cost: 16000, fund: 0, share: 0, terms: 'The school pays for most meals, but only every 14 days.', better: 'The school pays for most meals every 7 days.', look: ['#2fa866', '#b97a50', '#ffd23f', 'cap'] },
    milktea: { who: 'Mina', place: 'cafe', from: 22, needs: 7000, meets: 3, window: 8, build: 7,
      pitch: 'Milk tea is everywhere right now. Mina has a recipe.',
      facts: ['Lines are long at every milk tea shop in the city.', 'Mina has started two other trends. Both faded in a few months.', 'She needs an answer soon. Others are asking her.'],
      cost: 36000, fund: 0, share: 0.25, terms: 'Mina takes 25% of profit for the recipe.', better: 'Mina takes 15% of profit for the recipe.', betterShare: 0.15, look: ['#ff6f91', '#d99a6c', '#2b1b2e', 'long'] },
    bakery: { who: 'Tita Baby', place: 'tita', from: 40, needs: 10000, meets: 3, window: 12, build: 9,
      pitch: 'Tita Baby wants to put her savings into a bakery.',
      facts: ['She has the money but wants no part of the daily work.', 'People here buy bread rain or shine.', 'Her last partner left because her share was too big.'],
      cost: 72000, fund: 40000, share: 0.4, terms: 'She pays ₱40,000 and takes 40% of profit.', better: 'She pays ₱40,000 and takes 30% of profit.', betterShare: 0.3, look: ['#8c4bb0', '#c98a5e', '#4a2333', 'bun'] },
    laundry: { who: 'Dennis', place: 'dennis', from: 70, needs: 22000, meets: 3, window: 12, build: 10,
      pitch: 'Your regular customer Dennis has washing machines to sell.',
      facts: ['Boarding houses nearby have no place to wash.', 'Rainy weeks are the busiest.', 'He is moving away and wants to sell quickly.'],
      cost: 95000, fund: 0, share: 0, terms: 'You buy the machines for ₱95,000.', better: 'You buy the machines for ₱80,000.', betterCost: 80000, look: ['#3f7be8', '#d99a6c', '#2b1b2e', 'short'] },
    hardware: { who: 'Engr. Paz', place: 'paz', from: 110, needs: 60000, meets: 3, window: 14, build: 14,
      pitch: 'New houses are coming. Engr. Paz needs a supplier.',
      facts: ['Three building sites start this year.', 'Builders pay late. Four weeks is normal.', 'Paz wants a partner who answers the phone.'],
      cost: 230000, fund: 70000, share: 0.3, terms: 'Paz pays ₱70,000 and takes 30% of profit.', better: 'Paz pays ₱70,000 and takes 22% of profit.', betterShare: 0.22, look: ['#e0a51f', '#a96c45', '#5b5b66', 'short'] },
    grill: { who: 'Manang Cora', place: 'cora', from: 3, needs: 40000, meets: 2, window: 12, build: 8, pitch: 'Cora’s barbecue sells out every night. She is tired and wants a partner.',
      facts: ['Dock workers eat after dark. Mornings are dead.', 'Her marinade is the secret. She will not write it down.'], cost: 190000, fund: 40000, share: 0.2, terms: 'She keeps 20% of profit for the recipe.', better: 'She keeps 12% of profit for the recipe.', betterShare: 0.12, look: ['#e8743f', '#b97a50', '#6b6b74', 'bun'] },
    fish: { who: 'Mang Tonyo', place: 'tonyo', from: 16, needs: 70000, meets: 3, window: 12, build: 8, pitch: 'Tonyo has three boats and nobody to sell for him.',
      facts: ['Everything is sold before ten in the morning, or it rots.', 'Boats stay home in bad weather.', 'He sold to a cousin before. They no longer speak.'], cost: 210000, fund: 0, share: 0, terms: 'You buy the stall and cold boxes for ₱210,000.', better: 'You buy the stall and cold boxes for ₱180,000.', betterCost: 180000, look: ['#2b8fb8', '#a96c45', '#2b1b2e', 'cap'] },
    carinderia: { who: 'Aling Ising', place: 'ising', from: 34, needs: 70000, meets: 2, window: 14, build: 9, pitch: 'Ising cooks for the whole dock. The kitchen is falling apart.',
      facts: ['Two hundred people want lunch in the same hour.', 'With fewer than three people on lunch, the line walks away.'], cost: 260000, fund: 30000, share: 0.15, terms: 'She stays as cook for 15% of profit.', better: 'She stays as cook for 8% of profit.', betterShare: 0.08, look: ['#4f9b3c', '#c98a5e', '#4a2333', 'bun'] },
    ice: { who: 'Mr. Chua', place: 'chua', from: 56, needs: 130000, meets: 3, window: 14, build: 14, pitch: 'Mr. Chua is retiring and selling the only ice plant in town.',
      facts: ['Every fisherman and drinks seller buys from him.', 'The machines are twelve years old.', 'Owning the ice makes your own shops cheaper to run.'], cost: 420000, fund: 0, share: 0, terms: 'You pay ₱420,000 for the plant.', better: 'You pay ₱365,000 for the plant.', betterCost: 365000, look: ['#c9d6f2', '#e0a878', '#6b6b74', 'short'] },
    wholesale: { who: 'Vic', place: 'vic', from: 80, needs: 180000, meets: 3, window: 14, build: 14, pitch: 'Vic supplies half the small stores on the pier and wants to go bigger.',
      facts: ['Small stores buy on credit and pay every four weeks.', 'Margins are thin. Volume is everything.', 'Once you buy by the truck, all your shops pay less.'], cost: 640000, fund: 140000, share: 0.3, terms: 'Vic pays ₱140,000 and takes 30% of profit.', better: 'Vic pays ₱140,000 and takes 22% of profit.', betterShare: 0.22, look: ['#7a5cc4', '#d99a6c', '#2b1b2e', 'short'] },
    coffee: { who: 'Iris', place: 'iris', from: 3, needs: 200000, meets: 2, window: 14, build: 10, pitch: 'Iris roasts her own beans and knows every office in Uptown.',
      facts: ['Offices are empty on weekends, and so is every café.', 'People want it in two minutes at eight in the morning.'], cost: 560000, fund: 60000, share: 0.2, terms: 'Iris takes 20% of profit.', better: 'Iris takes 12% of profit.', betterShare: 0.12, look: ['#8a5a3c', '#e0a878', '#2b1b2e', 'long'] },
    salon: { who: 'Jojo', place: 'jojo', from: 20, needs: 260000, meets: 3, window: 14, build: 10, pitch: 'Jojo is the best stylist in town and is sick of the boss.',
      facts: ['Customers follow the stylist, not the salon.', 'When someone good leaves, their regulars leave too.', 'December pays for half the year.'], cost: 720000, fund: 0, share: 0.25, terms: 'Jojo takes 25% of profit.', better: 'Jojo takes 18% of profit.', betterShare: 0.18, look: ['#d65a9b', '#c98a5e', '#8c4bb0', 'short'] },
    print: { who: 'Mel', place: 'mel', from: 42, needs: 320000, meets: 3, window: 14, build: 12, pitch: 'Mel has office contracts and one broken printer.',
      facts: ['Month end is chaos. The rest of the month is slow.', 'Offices pay four weeks late, always.', 'One big client is a third of the sales.'], cost: 860000, fund: 0, share: 0, terms: 'You buy the machines for ₱860,000.', better: 'You buy the machines for ₱760,000.', betterCost: 760000, look: ['#3a62ad', '#d99a6c', '#5a3a22', 'long'] },
    pharmacy: { who: 'Dr. Santos', place: 'santos', from: 66, needs: 420000, meets: 3, window: 16, build: 14, pitch: 'The clinic building needs a pharmacy on the ground floor.',
      facts: ['People get sick in every season. Sales barely move.', 'Without a permit you will be shut down fast.', 'The doctor wants someone who counts every box.'], cost: 1250000, fund: 250000, share: 0.25, terms: 'Dr. Santos pays ₱250,000 and takes 25% of profit.', better: 'Dr. Santos pays ₱250,000 and takes 18% of profit.', betterShare: 0.18, look: ['#ffffff', '#c98a5e', '#2b1b2e', 'short'] },
    hub: { who: 'Kim', place: 'kim', from: 92, needs: 500000, meets: 3, window: 16, build: 14, pitch: 'Kim has forty riders and no one to deliver for.',
      facts: ['Rain is the best thing that can happen to deliveries.', 'Riders leave for whoever pays this week.', 'Your own kitchens would be on every phone in town.'], cost: 1300000, fund: 0, share: 0.15, terms: 'Kim takes 15% of profit.', better: 'Kim takes 8% of profit.', betterShare: 0.08, look: ['#f2a01f', '#b97a50', '#2b1b2e', 'cap'] },
    gifts: { who: 'Lola Pilar', place: 'pilar', from: 3, needs: 500000, meets: 2, window: 16, build: 10, pitch: 'Lola Pilar’s dried mangoes are what every tourist takes home.',
      facts: ['Weekends are double. December is a different planet.', 'She only sells to people she has eaten with.'], cost: 1500000, fund: 0, share: 0.15, terms: 'She takes 15% of profit.', better: 'She takes 10% of profit.', betterShare: 0.1, look: ['#e0705a', '#b97a50', '#c9d0dc', 'bun'] },
    seafood: { who: 'Chef Berto', place: 'berto', from: 22, needs: 700000, meets: 3, window: 16, build: 14, pitch: 'Berto cooked in Dubai for nine years. He came home for this.',
      facts: ['Dinner is everything. Lunch is for the staff.', 'He walked out of his last kitchen in the middle of service.', 'Fresh fish is half the bill.'], cost: 2600000, fund: 400000, share: 0.25, terms: 'Berto pays ₱400,000 and takes 25% of profit.', better: 'Berto pays ₱400,000 and takes 18% of profit.', betterShare: 0.18, look: ['#ffffff', '#a96c45', '#2b1b2e', 'short'] },
    boats: { who: 'Captain Dindo', place: 'dindo', from: 46, needs: 700000, meets: 3, window: 16, build: 14, pitch: 'Dindo has a permit for the islands. Nobody else does.',
      facts: ['On a hot weekend you cannot get a seat.', 'On a rainy day nobody leaves the shore, and you still pay the crew.', 'The permit is in his name.'], cost: 2900000, fund: 0, share: 0.2, terms: 'Dindo takes 20% of profit.', better: 'Dindo takes 14% of profit.', betterShare: 0.14, look: ['#1f8a9a', '#a96c45', '#6b6b74', 'cap'] },
    inn: { who: 'Aida', place: 'aida', from: 72, needs: 1200000, meets: 3, window: 18, build: 18, pitch: 'Aida’s family house has eight rooms and a view of the sea.',
      facts: ['Summer is full. August is empty.', 'One bad review costs a month of bookings.', 'Her brothers also think they own the house.'], cost: 4200000, fund: 0, share: 0.2, terms: 'The family takes 20% of profit.', better: 'The family takes 14% of profit.', betterShare: 0.14, look: ['#e0a35a', '#d99a6c', '#4a2333', 'long'] },
    resort: { who: 'Mrs. Reyes', place: 'reyes', from: 100, needs: 2500000, meets: 4, window: 20, build: 28, pitch: 'Mrs. Reyes owns the last empty beach. She has said no to everyone.',
      facts: ['She turned down two hotel chains.', 'She asks how long your people have stayed with you.', 'The rent is due whether anyone comes or not.', 'She does not need the money. She wants it done well.'], cost: 11000000, fund: 3000000, share: 0.25, terms: 'She pays ₱3,000,000 and takes 25% of profit.', better: 'She pays ₱3,000,000 and takes 18% of profit.', betterShare: 0.18, look: ['#ffffff', '#e0a878', '#c9d0dc', 'bun'] },
  };
  const STEPS = {
    lot:    { label: 'Check the lot', place: null, bad: 'Wrong corner. Few people walk past.' },
    supply: { label: 'Find a supplier', place: 'supplier', bad: 'No steady supplier. Everything costs more.' },
    permit: { label: 'Get the permit', place: 'hall', bad: 'No permit. City hall can shut you down.' },
  };
  const RECORDS = [
    { name: 'Memory only', cost: 0, info: 'You guess where the money went.' },
    { name: 'Notebook', cost: 800, info: 'Shows when the till is short.' },
    { name: 'Daily cash count', cost: 5000, info: 'Stealing gets harder. The bank will talk to you.' },
    { name: 'Point of sale', cost: 18000, info: 'Stealing is rare and stock orders are sharper.' },
  ];
  // Equipment. Six real things per business: [what it fixes, name, picture]. Pictures live in gear.js.
  const GEAR = {
    fishball: [['seen', 'Painted sign', 'board'], ['keep', 'Small freezer', 'chest'], ['fast', 'Second fryer', 'stove'], ['nice', 'Shade and stools', 'umbrella'], ['more', 'Cold gulaman', 'juice'], ['big', 'Bigger cart', 'cart']],
    sarisari: [['seen', 'Bright sign', 'board'], ['keep', 'Wall shelves', 'rack'], ['fast', 'Coin drawer and till', 'till'], ['nice', 'Bench outside', 'bench'], ['more', 'Cold drinks fridge', 'fridge'], ['big', 'Second counter', 'cart']],
    barber: [['seen', 'Neon sign', 'neon'], ['keep', 'Clean towel shelf', 'rack'], ['fast', 'Electric clippers', 'grinder'], ['nice', 'Waiting sofa', 'sofa'], ['more', 'Shave and hair wash', 'sink'], ['big', 'Second chair', 'chair']],
    phonefix: [['seen', 'Neon sign', 'neon'], ['keep', 'Parts drawers', 'locker'], ['fast', 'Heat station', 'sealer'], ['nice', 'Waiting bench', 'bench'], ['more', 'Cases and chargers', 'phone'], ['big', 'Second work table', 'till']],
    stand: [['seen', 'Painted sign', 'board'], ['keep', 'Big ice box', 'icebox'], ['fast', 'Juice dispenser', 'juice'], ['nice', 'Shade and stools', 'umbrella'], ['more', 'Fruit shake blender', 'blender'], ['big', 'Second counter', 'cart']],
    canteen: [['seen', 'Menu board', 'board'], ['keep', 'Upright fridge', 'fridge'], ['fast', 'Food warmer', 'warmer'], ['nice', 'Lunch tables', 'table'], ['more', 'Juice dispenser', 'juice'], ['big', 'Second stove', 'stove']],
    milktea: [['seen', 'Neon cup sign', 'neon'], ['keep', 'Milk fridge', 'fridge'], ['fast', 'Cup sealer', 'sealer'], ['nice', 'Study tables', 'table'], ['more', 'Topping bar', 'jars'], ['big', 'Tea brewer', 'urn']],
    bakery: [['seen', 'Bread sign', 'board'], ['keep', 'Cooling rack', 'rack'], ['fast', 'Dough mixer', 'mixer'], ['nice', 'Coffee corner', 'table'], ['more', 'Cake display', 'cake'], ['big', 'Deck oven', 'oven']],
    laundry: [['seen', 'Lit sign', 'neon'], ['keep', 'Water tank', 'tank'], ['fast', 'Fast washer', 'washer'], ['nice', 'Waiting bench', 'bench'], ['more', 'Steam press', 'iron'], ['big', 'Row of dryers', 'washer']],
    hardware: [['seen', 'Big arrow sign', 'board'], ['keep', 'Pallet rack', 'rack'], ['fast', 'Metal cutter', 'saw'], ['nice', 'Loading bench', 'bench'], ['more', 'Paint mixer', 'paint'], ['big', 'Delivery truck', 'truck']],
    grill: [['seen', 'Neon flame', 'neon'], ['keep', 'Meat freezer', 'chest'], ['fast', 'Long charcoal grill', 'grill'], ['nice', 'Garden tables', 'umbrella'], ['more', 'Drinks cooler', 'fridge'], ['big', 'Smoker', 'smoker']],
    fish: [['seen', 'Fresh today board', 'board'], ['keep', 'Ice boxes', 'icebox'], ['fast', 'Digital scale', 'scale'], ['nice', 'Washing sink', 'sink'], ['more', 'Cleaning table', 'knife'], ['big', 'Live tanks', 'aqua']],
    carinderia: [['seen', 'Menu board', 'board'], ['keep', 'Upright fridge', 'fridge'], ['fast', 'Buffet warmer', 'warmer'], ['nice', 'Ceiling fans', 'fan'], ['more', 'Halo-halo bar', 'dessert'], ['big', 'Second kitchen', 'stove']],
    ice: [['seen', 'Road sign', 'board'], ['keep', 'Water filter', 'tank'], ['fast', 'Ice saw', 'saw'], ['nice', 'Loading dock', 'bench'], ['more', 'Bagged tube ice', 'bags'], ['big', 'Second freezer', 'chest']],
    wholesale: [['seen', 'Price banner', 'board'], ['keep', 'Pallet rack', 'rack'], ['fast', 'Hand trucks', 'trolley'], ['nice', 'Help desk', 'till'], ['more', 'Repacking scale', 'scale'], ['big', 'Delivery truck', 'truck']],
    coffee: [['seen', 'Neon sign', 'neon'], ['keep', 'Milk fridge', 'fridge'], ['fast', 'Fast grinder', 'grinder'], ['nice', 'Soft sofa', 'sofa'], ['more', 'Pastry display', 'cake'], ['big', 'Espresso machine', 'espresso']],
    salon: [['seen', 'Neon mirror', 'neon'], ['keep', 'Colour shelf', 'jars'], ['fast', 'Hood dryer', 'hood'], ['nice', 'Waiting sofa', 'sofa'], ['more', 'Nail table', 'nails'], ['big', 'Styling chairs', 'chair']],
    print: [['seen', 'Poster stand', 'board'], ['keep', 'Paper store', 'rack'], ['fast', 'Paper cutter', 'saw'], ['nice', 'Waiting bench', 'bench'], ['more', 'Mug press', 'mug'], ['big', 'Large printer', 'printer']],
    pharmacy: [['seen', 'Lit green cross', 'cross'], ['keep', 'Vaccine fridge', 'fridge'], ['fast', 'Second till', 'till'], ['nice', 'Waiting chairs', 'bench'], ['more', 'Blood pressure check', 'bp'], ['big', 'Medicine wall', 'rack']],
    hub: [['seen', 'Bright banner', 'board'], ['keep', 'Sorting shelves', 'rack'], ['fast', 'Scooters', 'scooter'], ['nice', 'Parcel lockers', 'locker'], ['more', 'Order app', 'phone'], ['big', 'Delivery van', 'truck']],
    gifts: [['seen', 'Neon ribbon', 'neon'], ['keep', 'Stock room shelves', 'rack'], ['fast', 'Wrapping table', 'wrap'], ['nice', 'Free taste table', 'table'], ['more', 'Printed shirts', 'shirt'], ['big', 'Second counter', 'cart']],
    seafood: [['seen', 'Neon crab', 'neon'], ['keep', 'Live tanks', 'aqua'], ['fast', 'Kitchen line', 'stove'], ['nice', 'Lantern tables', 'umbrella'], ['more', 'Dessert cart', 'dessert'], ['big', 'Charcoal station', 'grill']],
    boats: [['seen', 'Pier sign', 'board'], ['keep', 'Fuel tank', 'tank'], ['fast', 'Ticket booth', 'till'], ['nice', 'New life jackets', 'vest'], ['more', 'Snorkel sets', 'snorkel'], ['big', 'Bigger boat', 'boat']],
    inn: [['seen', 'Neon palm', 'neon'], ['keep', 'Solar panels', 'solar'], ['fast', 'Laundry trolley', 'trolley'], ['nice', 'Hammocks', 'hammock'], ['more', 'Breakfast table', 'cake'], ['big', 'Four more rooms', 'bed']],
    resort: [['seen', 'Lit gate sign', 'neon'], ['keep', 'Solar panels', 'solar'], ['fast', 'Golf carts', 'golf'], ['nice', 'Second pool', 'pool'], ['more', 'Massage hut', 'hammock'], ['big', 'Beach villas', 'villa']],
  };
  const FIX = { // what each kind of equipment does, and how big a part of the budget it is
    seen: { does: '10% more customers', days: 0, part: .07, cut: 'More customers' }, keep: { does: 'Supplies cost 8% less', days: 0, part: .11, cut: 'Less waste' }, nice: { does: 'People wait longer and leave happier', days: 2, part: .13, cut: 'Happier customers' },
    fast: { does: 'Every order is 14% quicker', days: 1, part: .17, cut: 'Shorter lines' }, more: { does: '1 in 7 customers buys something extra', days: 2, part: .21, cut: 'Bigger orders' }, big: { does: '12% more customers, and orders are 14% quicker', days: 4, part: .31, cut: 'Room to grow' },
  };
  const workDays = (type, kind, open) => Math.ceil(FIX[kind].days * (START[type] ? .5 : 1)) * (open ? 2 : 1); // staying open takes twice as long
  const STANDCOST = { seen: 1200, keep: 2500, nice: 3500, fast: 4500, more: 6000, big: 9000 };
  const gearCost = (type, kind) => START[type] ? STANDCOST[kind] : Math.round((TYPES[type].up[0] + TYPES[type].up[1]) * FIX[kind].part / 100) * 100;
  // People who work for the whole business, not one shop.
  const OFFICE = {
    accountant: { name: 'Accountant', wage: 900, does: 'Lowers your tax from 3% to about 2% of sales, and notices missing money.', needs: 2, sign: 'You sell more than ₱90,000 a day' },
    marketing: { name: 'Marketing', wage: 850, does: 'Brings about 10% more customers to every shop.', needs: 0, sign: 'Your shops have room for more people' },
    buyer: { name: 'Buyer', wage: 800, does: 'Gets about 6% off all your supplies.', needs: 1, sign: 'You spend more than ₱13,000 a day on supplies' },
    trainer: { name: 'Trainer', wage: 750, does: 'New people learn almost twice as fast and make half the mistakes.', needs: 0, sign: 'You keep hiring' },
  };
  const NAMES = ['Jun', 'Ana', 'Rico', 'Liza', 'Paolo', 'Grace', 'Nonoy', 'Carla', 'Dodong', 'Jessa', 'Marvin', 'Tess', 'Arnel', 'Bea', 'Obet', 'Rowena', 'Jepoy', 'Lorna', 'Migs', 'Cherry', 'Totoy', 'Aileen', 'Gab', 'Nene', 'Ding', 'Mylene', 'Randy', 'Joy', 'Efren', 'Vangie', 'Bong', 'Weng', 'Rodel', 'Mimi', 'Alvin', 'Lea', 'Boyet', 'Hazel', 'Noel', 'Rhea', 'Jomar', 'Cathy', 'Edgar', 'Sheila', 'Dante', 'Marites', 'Kiko', 'Donna', 'Ramil', 'Gina', 'Ferdie', 'Tin', 'Ruel', 'Abby', 'Omar', 'Luz', 'Arjay', 'Vilma', 'Nilo', 'Pia', 'Caloy', 'Sol', 'Benjie', 'Rosa'];
  const REVIEWS = {
    good: ['Always remembers my order.', 'Quick and kind. Will be back.', 'Best part of my walk home.', 'Told my whole office about this.'],
    ok: ['It was fine.', 'Good, but the line was long.', 'Decent for the price.'],
    wait: ['Waited so long I almost left.', 'One person serving ten people.', 'The line barely moved.'],
    change: ['Got the wrong change. Count yours.', 'They were confused about the price.'],
    wrong: ['Not what I ordered.', 'Asked for one thing, got another.'],
    spill: ['Sticky floor and a mess on the counter.', 'They dropped my order twice.'],
    price: ['Nice, but too expensive now.', 'When did it get this pricey?'],
    soldout: ['Sold out again when I got there.', 'Came all this way for nothing.'],
    owner: ['The owner makes this place.', 'So glad the owner was in today.'],
  };
  // Months are four weeks long. The game starts in June, when the rain and the school year begin.
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WET = [.1, .06, .04, .05, .15, .22, .28, .32, .32, .28, .2, .15];
  const FIESTA = { old: [8, 10], pier: [1, 10], up: [9, 17], coast: [4, 17] }; // month, first of three days
  const date = day => { const n = Math.floor((day - 1) / 28); return { m: (5 + n) % 12, d: (day - 1) % 28 + 1, y: 1 + Math.floor((5 + n) / 12) }; };

  const CHAPTERS = [
    { dist: 'old', name: 'Old Town', goals: [{ k: 'shops', dist: 'old', n: 3 }, { k: 'free', n: 3 }] },
    { dist: 'pier', name: 'The Pier', goals: [{ k: 'shops', dist: 'pier', n: 3 }, { k: 'managers', n: 1 }, { k: 'free', n: 7 }], intro: 'Boats, dock workers and nobody to feed them. Too far to watch both places yourself, so someone in Old Town has to run it for you.' },
    { dist: 'up', name: 'Uptown', goals: [{ k: 'shops', dist: 'up', n: 4 }, { k: 'managers', n: 2 }, { k: 'cash', n: 1000000 }], intro: 'Offices, high rent and customers who will not wait. One slow month here costs more than your first shop did.' },
    { dist: 'coast', name: 'The Coast', goals: [{ k: 'shops', dist: 'coast', n: 5 }, { k: 'managers', n: 4 }, { k: 'free', n: 28 }], intro: 'Full in summer, empty in August. This is the last island, and the last question: can you leave for a whole month?' },
  ];
  // What you take from the business to live on, per day. body: health each day.
  const LIVING = [
    { name: 'Tight', body: -1.5, info: 'A shared room, rice and eggs, long walks. It wears you down.', parts: [['Room', 90], ['Food', 120], ['Light and water', 30], ['Getting around', 20], ['Family', 20]] },
    { name: 'Normal', body: 0, info: 'A small house and three meals.', parts: [['House rent', 120], ['Food', 170], ['Light and water', 40], ['Getting around', 40], ['Family', 30]] },
    { name: 'Comfortable', body: 1.2, info: 'Good food, and aircon at night. You last a little longer.', parts: [['House rent', 220], ['Food', 280], ['Light and water', 90], ['Getting around', 80], ['Family', 80]] },
    { name: 'Generous', body: 2.5, info: 'You eat well, sleep well, and send money to your parents.', parts: [['House rent', 450], ['Food', 450], ['Light and water', 200], ['Getting around', 200], ['Family', 300]] },
  ];
  // Why staff ask for money early: [days of pay, serious?, words]
  const ADVANCES = [[3, 1, 'My child needs medicine tonight.'], [6, 1, 'My mother is in the hospital.'], [4, 1, 'The landlord gave us until Friday.'], [2, 0, 'There is nothing left until payday.'], [4, 0, 'School shoes, and two uniforms.'], [3, 0, 'The motorbike broke, and it is how I get here.'], [5, 0, 'It is my son’s baptism, and everyone is coming.'], [5, 0, 'My phone broke. It is not an emergency, but maybe?']];
  const HOME = [ // things for the house. rest: added on rest days. daily: every day
    { id: 'fan', name: 'Electric fan', cost: 3500, rest: 3, info: 'You sleep better. Rest days heal more.' },
    { id: 'dog', name: 'A dog', cost: 6000, daily: 0.5, info: 'Happy to see you every night. A little health each day.' },
    { id: 'phone', name: 'Second phone', cost: 15000, info: 'Work calls stay at work. Trouble no longer ruins a rest day.' },
    { id: 'bed', name: 'A proper bed', cost: 28000, rest: 5, info: 'Rest days heal more.' },
    { id: 'bike', name: 'Motorbike', cost: 85000, info: 'Meetings, errands and the other islands tire you less.' },
    { id: 'kitchen', name: 'New kitchen', cost: 180000, daily: 1, info: 'Real dinners. More health each day.' },
    { id: 'college', name: 'College for your nephew', cost: 450000, info: 'Ate Liza has not stopped crying. She will always lend to you again.' },
    { id: 'house', name: 'A second floor', cost: 1200000, rest: 6, daily: 1, info: 'Your parents move in. It is loud, and you feel better.' },
  ];
  const isPayday = day => { const d = date(day).d; return d === 14 || d === 28; };
  const D = { isPayday, DISTRICTS, WATER, MONTHS, WET, FIESTA, date, CHAPTERS, HOME, LIVING, ADVANCES, N, cell, walkable, inTown, LOTS, PLACES, TYPES, DEALS, STEPS, RECORDS, GEAR, FIX, START, CAPITAL, RIVALS, traits, OFFICE, gearCost, workDays, NAMES, REVIEWS, DOW: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
  if (typeof module !== 'undefined') module.exports = D; else root.DATA = D;
})(this);
