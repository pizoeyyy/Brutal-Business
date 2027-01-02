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

  // Five districts on one map: four on the mainland, The Pier on an island. Shop and place coordinates are local to their district.
  const DISTRICTS = {
    old:   { name: 'Old Town', ox: 0, oy: 0, ground: '#86d86a', tuft: '#6cc354' },
    pier:  { name: 'The Pier', info: 'Boats, dock workers and nobody to feed them. The only place you reach over a bridge.', ox: 56, oy: 0, ground: '#a9cf8a', tuft: '#86b56c' },
    up:    { name: 'Uptown', info: 'Offices, high rent and customers who will not wait.', ox: 0, oy: -56, ground: '#8fd6a8', tuft: '#6fbf8b' },
    coast: { name: 'The Coast', info: 'Full in summer, empty in August. The rent does not know the difference.', ox: 56, oy: -56, ground: '#f6e2ac', tuft: '#d9c07e' },
    city:  { name: 'The City', info: 'Hotels, software and people in suits. The biggest rents in town.', ox: 56, oy: 56, ground: '#a8d5c0', tuft: '#83b9a2' },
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
    eggs:       { dist: 'pier', x: 21.8, y: 17,   w: 4.2, d: 4,   face: 'x' },
    trucks:     { dist: 'pier', x: 36.4, y: 7.5,  w: 4.8, d: 4.5, face: 'y' },
    waste:      { dist: 'pier', x: 21.5, y: 2,   w: 4.5, d: 5,   face: 'x' },
    fastfood:   { dist: 'up', x: 21.5, y: 1.5,  w: 4.5, d: 4.5, face: 'x' },
    agency:     { dist: 'up', x: 21.5, y: 16.6, w: 4.5, d: 4.5, face: 'x' },
    solar:      { dist: 'coast', x: 35.5, y: 21, w: 6,   d: 5,   face: 'y' },
    power:      { dist: 'city', x: 1.2, y: 21,  w: 5.8, d: 5,   face: 'y' },
    coffee:     { dist: 'up', x: 20.5, y: 22.5, w: 3.5, d: 3.5, face: 'y' },
    salon:      { dist: 'up', x: 8.5,  y: 31,   w: 3.5, d: 3.5, face: 'x' },
    print:      { dist: 'up', x: 31,   y: 8.5,  w: 4,   d: 3.5, face: 'y' },
    pharmacy:   { dist: 'up', x: 32,   y: 22,   w: 4,   d: 4,   face: 'y' },
    hub:        { dist: 'up', x: 21.5, y: 7,    w: 4.5, d: 4.5, face: 'x' },
    gym:        { dist: 'up', x: 21.5, y: 31.5, w: 4.5, d: 4.5, face: 'x' },
    garments:   { dist: 'up', x: 7,    y: 17.5, w: 5,   d: 4.5, face: 'x' },
    gifts:      { dist: 'coast', x: 18,  y: 8.5,  w: 3.5, d: 3.5, face: 'y' },
    seafood:    { dist: 'coast', x: 19,  y: 22,   w: 4,   d: 4,   face: 'y' },
    boats:      { dist: 'coast', x: 31,  y: 22.5, w: 4,   d: 3.5, face: 'y' },
    inn:        { dist: 'coast', x: 8,   y: 17.5, w: 4,   d: 4,   face: 'x' },
    resort:     { dist: 'coast', x: 31,  y: 5,    w: 7,   d: 7,   face: 'y' },
    builder:    { dist: 'coast', x: 21.8, y: 16.8, w: 4.2, d: 4, face: 'x' },
    clinic:     { dist: 'city', x: 21.6, y: 16.8, w: 4.4, d: 4.2, face: 'x' },
    dining:     { dist: 'city', x: 20,   y: 22,   w: 4,   d: 4,   face: 'y' },
    calls:      { dist: 'city', x: 7.5,  y: 17.5, w: 4.5, d: 4.5, face: 'x' },
    studio:     { dist: 'city', x: 31,   y: 8,    w: 4,   d: 4,   face: 'y' },
    app:        { dist: 'city', x: 32,   y: 22,   w: 4,   d: 4,   face: 'y' },
    hotel:      { dist: 'city', x: 21,   y: 31.5, w: 5,   d: 5,   face: 'x' },
    servers:    { dist: 'city', x: 20.5, y: 6,    w: 5.5, d: 5.5, face: 'x' },
  };
  // empty lots, where a branch can go
  Object.assign(LOTS, {
    spot1: { x: 35.25, y: 22, w: 4, d: 4, face: 'y', spot: true },
    spot2: { x: 8, y: 0.5, w: 4, d: 4, face: 'x', spot: true },
    spot3: { x: 22, y: 0.5, w: 4, d: 4, face: 'x', spot: true },
    spot4: { x: 22, y: 16, w: 4, d: 4, face: 'x', spot: true },
    spot5: { x: 22, y: 36.75, w: 4, d: 4, face: 'x', spot: true },
    spot6: { dist: 'pier', x: 35.75, y: 22, w: 4, d: 4, face: 'y', spot: true },
    spot7: { dist: 'pier', x: 8, y: 0.5, w: 4, d: 4, face: 'x', spot: true },
    spot8: { dist: 'pier', x: 8, y: 35.5, w: 4, d: 4, face: 'x', spot: true },
    spot9: { dist: 'pier', x: 22, y: 37.25, w: 4, d: 4, face: 'x', spot: true },
    spot10: { dist: 'up', x: 16, y: 8, w: 4, d: 4, face: 'y', spot: true },
    spot11: { dist: 'up', x: 0.5, y: 22, w: 4, d: 4, face: 'y', spot: true },
    spot12: { dist: 'up', x: 36.75, y: 22, w: 4, d: 4, face: 'y', spot: true },
    spot13: { dist: 'up', x: 8, y: 0.5, w: 4, d: 4, face: 'x', spot: true },
    spot14: { dist: 'up', x: 22, y: 36.75, w: 4, d: 4, face: 'x', spot: true },
    spot15: { dist: 'coast', x: 8, y: 0.5, w: 4, d: 4, face: 'x', spot: true },
    spot16: { dist: 'coast', x: 8, y: 37.25, w: 4, d: 4, face: 'x', spot: true },
    spot17: { dist: 'coast', x: 22, y: 0.5, w: 4, d: 4, face: 'x', spot: true },
    spot18: { dist: 'city', x: 36.75, y: 22, w: 4, d: 4, face: 'y', spot: true },
    spot19: { dist: 'city', x: 8, y: 0.5, w: 4, d: 4, face: 'x', spot: true },
    spot20: { dist: 'city', x: 8, y: 35.5, w: 4, d: 4, face: 'x', spot: true },
    spot21: { dist: 'city', x: 22, y: 0.5, w: 4, d: 4, face: 'x', spot: true },
    spot22: { dist: 'city', x: 22, y: 37.25, w: 4, d: 4, face: 'x', spot: true },
  });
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
    ising:   { dist: 'pier', x: 4, y: 22.6, w: 3.2, d: 3.2, name: 'Aling Ising', wall: '#ffeeb0', roof: '#b0567d' },
    chua:    { dist: 'pier', x: 8, y: 31, w: 3.6, d: 3.6, name: 'Mr. Chua', wall: '#e6dcff', roof: '#4b63b8' },
    vic:     { dist: 'pier', x: 16.5, y: 36, w: 3.4, d: 3.4, name: 'Vic', wall: '#d6f0e2', roof: '#c9793a' },
    rey:     { dist: 'pier', x: 3.6, y: 36, w: 3.6, d: 3.6, name: 'Boss Rey', wall: '#ffe9b0', roof: '#3b4568' },
    nene:    { dist: 'pier', x: 3.2, y: 16.8, w: 3.2, d: 3.2, name: 'Aling Nene', wall: '#fff3d6', roof: '#c9793a' },
    sion:    { dist: 'pier', x: 16.4, y: 2.4, w: 3.4, d: 3.4, name: 'Nanay Sion', wall: '#d6f0e2', roof: '#5b8a3c' },
    bing:    { dist: 'up', x: 16.6, y: 2, w: 3.4, d: 3.4, name: 'Bing', tall: 96, wall: '#ffe9d6', roof: '#e8343f' },
    cruz:    { dist: 'up', x: 3, y: 30.6, w: 3.4, d: 3.4, name: 'Major Cruz', tall: 84, wall: '#e3e8f7', roof: '#3b4568' },
    lani:    { dist: 'coast', x: 36.6, y: 30.4, w: 3.4, d: 3.4, name: 'Engr. Lani', wall: '#fff3d6', roof: '#2f6fd6' },
    cely:    { dist: 'city', x: 37.4, y: 31, w: 3.6, d: 3.6, name: 'Madam Cely', tall: 150, wall: '#fff9ec', roof: '#8c4bb0' },
    marco:   { dist: 'up', x: 4, y: 35.5, w: 3.6, d: 3.6, name: 'Coach Marco', tall: 96, wall: '#ffd9b8', roof: '#2b2440' },
    mila:    { dist: 'up', x: 2.6, y: 16.6, w: 3.2, d: 3.2, name: 'Mila', tall: 88, wall: '#e6dcff', roof: '#8c4bb0' },
    ramon:   { dist: 'coast', x: 3.4, y: 36, w: 3.6, d: 3.6, name: 'Engr. Ramon', wall: '#ffe9b0', roof: '#c98a10' },
    luz:     { dist: 'city', x: 3.4, y: 36, w: 3.6, d: 3.6, name: 'Dr. Luz', tall: 124, wall: '#ffffff', roof: '#24945a' },
    mall:    { dist: 'up', x: 31.5, y: 16, w: 9, d: 4.4, name: 'The mall' },
    iris:    { dist: 'up', x: 16.5, y: 16.6, w: 3.3, d: 3.3, name: 'Iris', tall: 118, wall: '#ffe9d6', roof: '#c44a72' },
    jojo:    { dist: 'up', x: 4, y: 6, w: 3.6, d: 3.6, name: 'Jojo', tall: 104, wall: '#fbe3ff', roof: '#8c4bb0' },
    mel:     { dist: 'up', x: 37.5, y: 6.5, w: 3.4, d: 3.4, name: 'Mel', tall: 90, wall: '#d5e8ff', roof: '#2f6fd6' },
    santos:  { dist: 'up', x: 32, y: 32, w: 3.8, d: 3.8, name: 'Dr. Santos', tall: 126, wall: '#e8f7ee', roof: '#24945a' },
    kim:     { dist: 'up', x: 17, y: 33, w: 3.6, d: 3.6, name: 'Kim', tall: 140, wall: '#e3e8f7', roof: '#3b4568' },
    light:   { dist: 'coast', x: 36.5, y: 36.5, w: 2.6, d: 2.6, name: 'Lighthouse' },
    pilar:   { dist: 'coast', x: 4, y: 6, w: 3.4, d: 3.4, name: 'Lola Pilar', wall: '#fff3d6', roof: '#b0567d' },
    berto:   { dist: 'coast', x: 4, y: 22.2, w: 3.4, d: 3.4, name: 'Chef Berto', wall: '#ffd9b8', roof: '#e8343f' },
    dindo:   { dist: 'coast', x: 33, y: 16.8, w: 3.2, d: 3.2, name: 'Captain Dindo', wall: '#cfe3ff', roof: '#1f8a9a' },
    aida:    { dist: 'coast', x: 8, y: 33, w: 3.4, d: 3.4, name: 'Aida', wall: '#ffe9b0', roof: '#5b8a3c' },
    reyes:   { dist: 'coast', x: 17.5, y: 33, w: 4, d: 4, name: 'Mrs. Reyes', tall: 84, wall: '#ffffff', roof: '#e0a51f' },
    amara:   { dist: 'city', x: 16.5, y: 16.6, w: 3.3, d: 3.3, name: 'Chef Amara', tall: 150, wall: '#fff3e0', roof: '#b0432e' },
    villar:  { dist: 'city', x: 4, y: 6, w: 3.6, d: 3.6, name: 'Ms. Villar', tall: 170, wall: '#e3e8f7', roof: '#4b63b8' },
    enzo:    { dist: 'city', x: 37.5, y: 6.5, w: 3.4, d: 3.4, name: 'Enzo', tall: 120, wall: '#d6f0e2', roof: '#1f8a9a' },
    pia:     { dist: 'city', x: 16.5, y: 37.4, w: 3.4, d: 3.4, name: 'Pia', tall: 132, wall: '#fbe3ff', roof: '#c44a72' },
    julio:   { dist: 'city', x: 32, y: 32, w: 3.8, d: 3.8, name: 'Don Julio', tall: 160, wall: '#fff9ec', roof: '#e0a51f' },
    sy:      { dist: 'city', x: 8, y: 31, w: 3.8, d: 3.8, name: 'Engr. Sy', tall: 144, wall: '#d5e8ff', roof: '#3b4568' },
    stopcity:  { dist: 'city', x: 16.4, y: 23.6, w: 2, d: 2, name: 'Jeepney stop', stop: true },
    stoppier:  { dist: 'pier', x: 9.6, y: 9.7, w: 2, d: 2, name: 'Jeepney stop', stop: true },
    stopup:    { dist: 'up', x: 16.4, y: 23.6, w: 2, d: 2, name: 'Jeepney stop', stop: true },
    stopcoast: { dist: 'coast', x: 9.6, y: 23.8, w: 2, d: 2, name: 'Jeepney stop', stop: true },
  };
  for (const o of [LOTS, PLACES]) for (const k in o) o[k].dist = o[k].dist || 'old';

  // wk: weekend multiplier. peak: when people come. sea: season multipliers (hot Mar-May, wet Jun-Oct, xmas Dec).
  // demand = customers on an ordinary day at reputation 50 and the usual price.
  const TYPES = {
    stand:    { name: 'Palamig stand', tag: 'Stand', item: 'cup', price: 45, min: 25, max: 80, cost: 24, demand: 76, wx: { sun: 1.3, cloud: 1, rain: 0.55 }, rent: 400, slots: 2, stock: true, up: [6000, 20000], sea: { hot: 1.35 }, cool: true, color: '#e8343f' },
    // the other first businesses you can pick
    fishball: { name: 'Fishball cart', tag: 'Cart', item: 'stick', price: 30, min: 18, max: 55, cost: 14, demand: 118, wx: { sun: 1.05, cloud: 1.1, rain: 0.6 }, rent: 500, slots: 2, stock: true, peak: 'late', food: true, sea: { xmas: 1.3 }, up: [6000, 20000], color: '#f2a01f' },
    sarisari: { name: 'Sari-sari store', tag: 'Store', item: 'item', price: 55, min: 44, max: 75, cost: 42, demand: 102, wx: { sun: 1, cloud: 1, rain: 0.95 }, rent: 440, slots: 2, stock: false, creditDays: 7, creditShare: 0.14, payer: 'Your neighbours', sea: { xmas: 1.25 }, up: [6000, 20000], color: '#3f7be8' },
    barber:   { name: 'Barber chair', tag: 'Barber', item: 'haircut', price: 120, min: 70, max: 220, cost: 25, demand: 14, wx: { sun: 1, cloud: 1, rain: 0.85 }, rent: 600, slots: 2, stock: false, service: true, wk: 1.3, loyal: true, sea: { xmas: 1.3 }, up: [6000, 20000], color: '#1ba39a' },
    phonefix: { name: 'Phone repair kiosk', tag: 'Kiosk', item: 'repair', price: 380, min: 240, max: 620, cost: 255, demand: 9, wx: { sun: 1, cloud: 1, rain: 1.05 }, rent: 520, slots: 2, stock: false, service: true, sea: { xmas: 1.2 }, up: [6000, 20000], color: '#8c4bb0' },
    canteen:  { name: 'School canteen', item: 'snack', price: 40, min: 25, max: 65, cost: 18, demand: 92, wx: { sun: 1, cloud: 1, rain: 0.95 }, rent: 200, slots: 2, stock: true, weekdays: true, creditDays: 14, creditShare: 0.6, up: [9000, 26000], payer: 'The school', color: '#2fa866' },
    milktea:  { name: 'Milk tea shop', item: 'milk tea', price: 95, min: 60, max: 150, cost: 40, demand: 58, wx: { sun: 1.2, cloud: 1, rain: 0.7 }, rent: 600, slots: 2, stock: true, trend: true, up: [21000, 56000], sea: { hot: 1.2 }, cool: true, food: true, color: '#f26ca7' },
    bakery:   { name: 'Bakery', item: 'bread', price: 60, min: 35, max: 100, cost: 24, demand: 86, wx: { sun: 0.95, cloud: 1, rain: 1.05 }, rent: 500, slots: 3, stock: true, up: [18000, 48000], sea: { xmas: 1.5 }, food: true, color: '#f08a35' },
    laundry:  { name: 'Laundry shop', service: true, item: 'load', price: 170, min: 110, max: 260, cost: 55, demand: 44, wx: { sun: 0.8, cloud: 1, rain: 1.5 }, rent: 900, slots: 2, stock: false, up: [30000, 75000], sea: { wet: 1.1 }, color: '#3f7be8' },
    hardware: { name: 'Hardware store', item: 'order', price: 420, min: 300, max: 600, cost: 285, demand: 50, wx: { sun: 1.1, cloud: 1, rain: 0.7 }, rent: 1500, slots: 3, stock: false, creditDays: 28, creditShare: 0.4, up: [50000, 130000], sea: { hot: 1.25, wet: 0.88 }, payer: 'Your builders', color: '#e0a51f' },
    grill:      { name: 'Barbecue grill', item: 'plate', price: 120, min: 80, max: 190, cost: 52, demand: 80, wx: { sun: 1.1, cloud: 1, rain: 0.6 }, rent: 900, slots: 3, stock: true, peak: 'late', sea: { xmas: 1.3 }, cool: true, food: true, up: [43000, 100000], color: '#c8452f' },
    fish:       { name: 'Fish stall', item: 'kilo', price: 220, min: 160, max: 320, cost: 148, demand: 84, wx: { sun: 1, cloud: 1, rain: 0.85 }, rent: 1100, slots: 3, stock: true, peak: 'early', sea: { wet: 0.85 }, cool: true, up: [36000, 86000], color: '#2b8fb8' },
    carinderia: { name: 'Carinderia', item: 'meal', price: 85, min: 55, max: 130, cost: 37, demand: 132, wx: { sun: 1, cloud: 1, rain: 0.9 }, rent: 900, slots: 4, stock: true, peak: 'noon', food: true, up: [38000, 90000], color: '#4f9b3c' },
    ice:        { name: 'Ice plant', item: 'block', price: 260, min: 180, max: 380, cost: 108, demand: 50, wx: { sun: 1.35, cloud: 1, rain: 0.65 }, rent: 1700, slots: 2, stock: false, sea: { hot: 1.4 }, up: [75000, 170000], color: '#4fb7d6', perk: 'Your drinks, fish and grill cost 15% less to supply.' },
    wholesale:  { name: 'Wholesale grocery', item: 'box', price: 900, min: 740, max: 1200, cost: 690, demand: 54, wx: { sun: 1, cloud: 1, rain: 0.85 }, rent: 2600, slots: 4, stock: false, sea: { xmas: 1.4 }, creditDays: 28, creditShare: 0.3, payer: 'Your sari-sari stores', up: [69000, 150000], color: '#7a5cc4', perk: 'Supplies cost 8% less in every shop.' },
    eggs:       { name: 'Egg farm', tag: 'Eggs', item: 'tray', price: 240, min: 170, max: 340, cost: 128, demand: 76, wx: { sun: 1, cloud: 1, rain: 0.95 }, rent: 1400, slots: 3, stock: false, peak: 'early', sea: { hot: 0.8, xmas: 1.35 }, up: [54000, 120000], color: '#c9793a', perk: 'Your food shops cost 5% less to supply.' },
    trucks:     { name: 'Trucking company', tag: 'Trucks', service: true, item: 'load', price: 1500, min: 1200, max: 2100, cost: 1060, demand: 40, wx: { sun: 1, cloud: 1, rain: 0.85 }, rent: 2800, slots: 4, stock: false, wk: 0.7, peak: 'early', sea: { xmas: 1.35 }, creditDays: 28, creditShare: 0.4, payer: 'Your cargo clients', up: [110000, 240000], color: '#4b63b8', perk: 'Every delivery to your own shops is free and on time.' },
    waste:      { name: 'Waste company', tag: 'Waste', service: true, item: 'pick-up', price: 650, min: 480, max: 920, cost: 425, demand: 72, wx: { sun: 1, cloud: 1, rain: 0.92 }, rent: 2600, slots: 4, stock: false, peak: 'early', sea: { xmas: 1.2 }, creditDays: 28, creditShare: 0.5, payer: 'Your pick-up clients', up: [110000, 240000], color: '#5b8a3c', perk: 'Rubbish from all your own shops is taken away for free, and nothing smells.' },
    fastfood:   { name: 'Fast-food restaurant', tag: 'Fast food', item: 'meal', price: 165, min: 110, max: 245, cost: 72, demand: 185, wx: { sun: 1, cloud: 1, rain: 0.9 }, rent: 4800, slots: 5, stock: true, wk: 1.25, peak: 'noon', sea: { xmas: 1.25 }, food: true, up: [100000, 220000], color: '#e8343f' },
    agency:     { name: 'Security agency', tag: 'Security', service: true, item: 'guard day', price: 980, min: 760, max: 1400, cost: 690, demand: 68, wx: { sun: 1, cloud: 1, rain: 1 }, rent: 3600, slots: 4, stock: false, sea: { xmas: 1.25 }, creditDays: 28, creditShare: 0.6, payer: 'Your guarded clients', up: [150000, 300000], color: '#2f4f8f', perk: 'Every shop of yours has guards, for free.' },
    solar:      { name: 'Solar farm', tag: 'Solar', service: true, item: 'MWh', price: 5200, min: 4200, max: 6600, cost: 900, demand: 17, wx: { sun: 1.35, cloud: 0.8, rain: 0.35 }, rent: 8000, slots: 2, stock: false, sea: { hot: 1.25, wet: 0.9 }, creditDays: 28, creditShare: 0.8, payer: 'The power company', up: [780000, 1600000], color: '#2f6fd6', perk: 'Your own shops pay 18% less for electricity, and an electric company of yours buys cheaper.' },
    power:      { name: 'Electric company', tag: 'Power', service: true, item: 'street', price: 8800, min: 7800, max: 9900, cost: 5600, demand: 68, wx: { sun: 1.08, cloud: 1, rain: 0.97 }, rent: 60000, slots: 6, stock: false, sea: { hot: 1.2, xmas: 1.1 }, creditDays: 28, creditShare: 0.7, payer: 'Homes and offices', up: [5400000, 10000000], color: '#e0a51f', perk: 'Your own shops pay 30% less for electricity.' },
    coffee:     { name: 'Coffee bar', item: 'coffee', price: 150, min: 100, max: 230, cost: 47, demand: 98, wx: { sun: 1, cloud: 1.05, rain: 0.95 }, rent: 3200, slots: 3, stock: true, wk: 0.45, peak: 'early', sea: { xmas: 1.2 }, food: true, up: [78000, 170000], color: '#8a5a3c' },
    salon:      { name: 'Salon', service: true, item: 'visit', price: 450, min: 300, max: 680, cost: 125, demand: 46, wx: { sun: 1, cloud: 1, rain: 0.85 }, rent: 3000, slots: 4, stock: false, wk: 1.4, sea: { xmas: 1.5 }, loyal: true, up: [180000, 390000], color: '#d65a9b' },
    print:      { name: 'Print shop', service: true, item: 'job', price: 620, min: 450, max: 900, cost: 300, demand: 54, wx: { sun: 1, cloud: 1, rain: 1 }, rent: 3400, slots: 3, stock: false, wk: 0.4, monthEnd: true, creditDays: 28, creditShare: 0.5, payer: 'Your office clients', up: [130000, 270000], color: '#3a62ad' },
    pharmacy:   { name: 'Pharmacy', item: 'order', price: 380, min: 300, max: 520, cost: 236, demand: 108, wx: { sun: 0.95, cloud: 1, rain: 1.25 }, rent: 4500, slots: 4, stock: false, sea: { wet: 1.15 }, up: [130000, 280000], color: '#24945a' },
    hub:        { name: 'Delivery hub', service: true, item: 'delivery', price: 190, min: 130, max: 280, cost: 92, demand: 112, wx: { sun: 0.9, cloud: 1, rain: 1.5 }, rent: 3800, slots: 4, stock: false, peak: 'noon', up: [120000, 240000], color: '#f2a01f', perk: 'All your food shops get 12% more orders, and rain hurts them half as much.' },
    gym:        { name: 'Gym', tag: 'Gym', service: true, item: 'visit', price: 260, min: 180, max: 380, cost: 60, demand: 84, wx: { sun: 1, cloud: 1, rain: 1 }, rent: 4200, slots: 4, stock: false, wk: 0.8, sea: { hot: 1.2, xmas: 0.75 }, up: [130000, 280000], color: '#e8743f' },
    garments:   { name: 'Garment factory', tag: 'Garments', item: 'batch', price: 1900, min: 1450, max: 2600, cost: 1180, demand: 34, wx: { sun: 1, cloud: 1, rain: 1 }, rent: 4200, slots: 5, stock: false, wk: 0.5, sea: { wet: 1.2, xmas: 1.3 }, creditDays: 28, creditShare: 0.5, payer: 'Your uniform clients', up: [200000, 410000], color: '#8c4bb0' },
    gifts:      { name: 'Pasalubong shop', item: 'gift box', price: 320, min: 220, max: 480, cost: 145, demand: 84, wx: { sun: 1.1, cloud: 1, rain: 0.7 }, rent: 4500, slots: 3, stock: true, wk: 1.6, sea: { hot: 1.3, xmas: 1.6 }, up: [140000, 280000], color: '#e0705a' },
    seafood:    { name: 'Seafood restaurant', item: 'table', price: 1400, min: 1000, max: 2000, cost: 740, demand: 50, wx: { sun: 1.1, cloud: 1, rain: 0.7 }, rent: 6500, slots: 4, stock: false, wk: 1.3, peak: 'late', sea: { hot: 1.25 }, food: true, up: [360000, 730000], color: '#d9443a' },
    boats:      { name: 'Island boat trips', service: true, item: 'trip', price: 900, min: 650, max: 1300, cost: 310, demand: 56, wx: { sun: 1.5, cloud: 0.9, rain: 0.1 }, rent: 5000, slots: 4, stock: false, wk: 1.5, peak: 'early', sea: { hot: 1.5, wet: 0.7 }, up: [310000, 620000], color: '#1f8a9a' },
    inn:        { name: 'Beach inn', service: true, item: 'night', price: 2200, min: 1500, max: 3200, cost: 880, demand: 30, wx: { sun: 1.15, cloud: 1, rain: 0.75 }, rent: 9000, slots: 4, stock: false, wk: 1.5, sea: { hot: 1.5, wet: 0.7, xmas: 1.3 }, up: [420000, 830000], color: '#e0a35a' },
    resort:     { name: 'Beach resort', service: true, item: 'stay', price: 4800, min: 3400, max: 7000, cost: 2050, demand: 34, wx: { sun: 1.15, cloud: 1, rain: 0.8 }, rent: 24000, slots: 6, stock: false, wk: 1.4, sea: { hot: 1.5, wet: 0.75, xmas: 1.4 }, up: [1200000, 2300000], color: '#1ba39a' },
    builder:    { name: 'Construction company', tag: 'Building', service: true, item: 'job', price: 9500, min: 7200, max: 13000, cost: 6100, demand: 21, wx: { sun: 1.1, cloud: 1, rain: 0.5 }, rent: 9500, slots: 5, stock: false, wk: 0.4, peak: 'early', sea: { hot: 1.3, wet: 0.75 }, creditDays: 28, creditShare: 0.6, payer: 'Your building clients', up: [410000, 820000], color: '#c98a10', perk: 'New businesses of yours are built in half the time.' },
    // The City. tech: goes out of date unless you pay for a new version. tall: extra height on the map.
    dining:     { name: 'Fine restaurant', tag: 'Dining', service: true, item: 'dinner', price: 3800, min: 2600, max: 5600, cost: 1900, demand: 56, wx: { sun: 1, cloud: 1, rain: 0.9 }, rent: 32000, slots: 6, stock: false, wk: 1.35, peak: 'late', food: true, sea: { xmas: 1.5 }, up: [2000000, 3800000], color: '#b0432e', tall: 20 },
    clinic:     { name: 'Private clinic', tag: 'Clinic', service: true, item: 'patient', price: 1800, min: 1200, max: 2600, cost: 780, demand: 98, wx: { sun: 1, cloud: 1, rain: 1.2 }, rent: 38000, slots: 6, stock: false, wk: 0.6, sea: { wet: 1.25 }, up: [1900000, 3600000], color: '#24945a', tall: 40 },
    calls:      { name: 'Call centre', tag: 'Calls', service: true, item: 'client day', price: 9000, min: 6500, max: 13000, cost: 3900, demand: 23, wx: { sun: 1, cloud: 1, rain: 1 }, rent: 45000, slots: 6, stock: false, creditDays: 28, creditShare: 0.6, payer: 'Your overseas clients', up: [1700000, 3200000], color: '#4b63b8', tall: 90 },
    studio:     { name: 'Software studio', tag: 'Software', service: true, tech: true, item: 'project', price: 16000, min: 11000, max: 24000, cost: 6500, demand: 15, wx: { sun: 1, cloud: 1, rain: 1 }, rent: 38000, slots: 5, stock: false, wk: 0.6, creditDays: 28, creditShare: 0.5, payer: 'Your software clients', up: [1600000, 3100000], color: '#1f8a9a', tall: 60 },
    app:        { name: 'Shopping app', tag: 'App', service: true, tech: true, item: 'seller fee', price: 2600, min: 1700, max: 3900, cost: 900, demand: 82, wx: { sun: 0.95, cloud: 1, rain: 1.2 }, rent: 52000, slots: 6, stock: false, sea: { xmas: 1.5 }, up: [2200000, 4300000], color: '#c44a72', tall: 50, perk: 'Every shop of yours that sells products gets 10% more customers.' },
    hotel:      { name: 'City hotel', tag: 'Hotel', service: true, item: 'room', price: 7200, min: 5000, max: 10500, cost: 2900, demand: 39, wx: { sun: 1, cloud: 1, rain: 1 }, rent: 70000, slots: 6, stock: false, wk: 1.15, sea: { hot: 1.2, wet: 0.85, xmas: 1.4 }, up: [3200000, 5800000], color: '#d99a2b', tall: 130 },
    servers:    { name: 'Data centre', tag: 'Servers', service: true, tech: true, item: 'rack', price: 21000, min: 15000, max: 30000, cost: 8200, demand: 17, wx: { sun: 0.95, cloud: 1, rain: 1 }, rent: 90000, slots: 4, stock: false, up: [5000000, 9000000], color: '#3b4568', tall: 40, perk: 'Your software studio and shopping app cost 25% less to run.' },
  };

  // Nine ways to run a business. Everything else (staff, prices, upkeep, records) works the same everywhere.
  // Each has one decision with three answers. dem: customers, cost: supplies, svc: time per customer, bad: mistakes, sat: how happy people leave, wear: how fast it wears down.
  const STYLES = {
    food:    { name: 'Food', ids: 'stand fishball canteen milktea bakery grill fish carinderia coffee fastfood seafood dining', watch: 'Taste and leftovers', q: 'What do you cook with?', opts: [['The cheapest', 'Cheaper to make. People taste it, and slowly stop coming.', { cost: .88, sat: -.18 }], ['Good enough', 'The usual.', {}], ['The best', 'Costs more. Your name grows.', { cost: 1.1, sat: .1 }]] },
    goods:   { name: 'Shops', ids: 'sarisari hardware wholesale pharmacy gifts', watch: 'Thin profit on every item', q: 'How full are the shelves?', opts: [['Only what sells', 'Little money stands still, but some people leave without buying.', { dem: .9, cost: .95 }], ['Normal', 'The usual.', {}], ['Everything', 'More people find what they want. Some of it gets old on the shelf.', { dem: 1.1, cost: 1.035 }]] },
    hands:   { name: 'Hands-on work', ids: 'barber phonefix laundry salon print', watch: 'How much your people can do in a day', q: 'How fast do they work?', opts: [['With care', 'Fewer mistakes and happy customers, but the line is longer.', { svc: 1.18, bad: .5, sat: .05 }], ['Normal', 'The usual.', {}], ['Fast', 'Short lines. More mistakes, and people feel rushed.', { svc: .82, bad: 1.7, sat: -.06 }]] },
    wheels:  { name: 'Transport', ids: 'trucks waste hub boats', watch: 'Repairs and the weather', q: 'How much do they carry?', opts: [['Light', 'Everything lasts longer, and you earn less.', { dem: .93, wear: .5, sat: .06 }], ['Full', 'The usual.', {}], ['Too much', 'More money per trip. It wears out twice as fast, and there are fines.', { dem: 1.14, wear: 2.2, sat: -.04, risk: 'fine' }]] },
    rooms:   { name: 'Rooms', ids: 'inn resort hotel', watch: 'Seasons and empty rooms', q: 'How many rooms are kept ready?', opts: [['Only booked ones', 'Cheaper. People who walk in are sent away.', { dem: .93, cost: .9 }], ['Most', 'The usual.', {}], ['All of them', 'Nobody is sent away. Clean sheets for empty beds cost money.', { dem: 1.07, cost: 1.12, sat: .04 }]] },
    clients: { name: 'Clients', ids: 'calls studio app servers builder agency', watch: 'Who pays you, and when', q: 'Who do you work for?', opts: [['Many small ones', 'A little less work. Nobody can hurt you by leaving.', { dem: .94, sat: .04 }], ['A mix', 'The usual.', {}], ['A few big ones', 'A lot more work, until one of them leaves.', { dem: 1.18, risk: 'client' }]] },
    members: { name: 'Members', ids: 'gym clinic', watch: 'People who come back, in any weather', q: 'How many do you let in?', opts: [['A small group', 'Fewer people, and every one is known by name.', { dem: .9, sat: .11 }], ['Normal', 'The usual.', {}], ['Everyone', 'Full every day. People notice.', { dem: 1.14, cost: 1.02, sat: -.13 }]] },
    making:  { name: 'Making', ids: 'ice eggs garments', watch: 'Machines, and the people beside them', q: 'How hard do you push?', opts: [['Slow and sure', 'Machines last, mistakes are rare.', { dem: .93, wear: .5, bad: .5, sat: .06 }], ['Normal', 'The usual.', {}], ['Extra shift', 'More every day. Machines wear out, and people get tired of you.', { dem: 1.14, cost: 1.05, wear: 1.8, bad: 1.3, risk: 'tired' }]] },
    energy:  { name: 'Power', ids: 'solar power', watch: 'The weather, and what you may charge', q: 'How hard do the machines work?', opts: [['With spares ready', 'Costs a little more. Less breaks.', { cost: 1.06, wear: .5, sat: .06 }], ['Normal', 'The usual.', {}], ['At the limit', 'You sell more. Things burn out, and lights flicker.', { dem: 1.1, wear: 1.9, sat: -.06 }]] }
  };
  for (const k in STYLES) for (const id of STYLES[k].ids.split(' ')) TYPES[id].style = k;

  // Who you buy from. One group of suppliers for each way of running a business: a fair one, a cheap one and a loyal one.
  const SUPPLIERS = {
    food: ['Aling Bebang', 'Mang Kardo', 'Santa Rosa Farm'], goods: ['Lim Trading', 'Jun’s Warehouse', 'Ong and Sons'], hands: ['Rosal Supply', 'Bodega 88', 'Mrs. Tan'], wheels: ['Petra Fuel', 'Boy Gasolina', 'Delos Santos Motors'],
    rooms: ['Clean Linen Co.', 'Cousin Totoy', 'Casa Lina'], clients: ['Bright Office', 'Parts Direct', 'Villa Systems'], members: ['Mediline', 'Cheap and Good', 'House of Reyes'], making: ['Uno Materials', 'Bagsak Presyo', 'Old Mill'], energy: ['Volt Supply', 'Cable King', 'Solis Works'],
  };
  const SELLER = [{ base: 1, max: .12, late: 0, info: 'Fair prices, always on time.' }, { base: .95, max: .04, late: .05, info: 'Low prices from the first day, but often late, and not much of a friend.' }, { base: 1.04, max: .2, late: 0, info: 'Dear at first. Gives a lot to people they trust.' }];
  const TIES = [[0, 'Strangers'], [20, 'They know you'], [45, 'You are a regular'], [70, 'Friends'], [90, 'Like family']];

  // What you can start with, out of CAPITAL. `cost` opens the doors, the rest is what you live on.
  const CAPITAL = 10000;
  const START = {
    stand: { cost: 4000, pic: 'juice', line: 'Cold drinks by the plaza.', level: 'Easy start', pros: ['Very busy on hot days', 'Cheap to open', 'Good profit on each cup'], cons: ['Rain keeps people away', 'Leftovers are thrown away'] },
    fishball: { cost: 3500, pic: 'grill', line: 'Fishballs on a stick, after school and work.', level: 'Easy start', pros: ['Cheapest to open', 'The most customers', 'Keeps most of each sale'], cons: ['Everyone comes at once, late in the day', 'Rain hurts, and leftovers are thrown away'] },
    sarisari: { cost: 5000, pic: 'rack', line: 'Small goods for the whole street.', level: 'Steady', pros: ['Sells the same in any weather', 'Nothing spoils'], cons: ['Very thin profit on each item', 'Some neighbours pay a week later'] },
    barber: { cost: 5000, pic: 'chair', line: 'One chair, one mirror, your hands.', level: 'Hands on', pros: ['Almost all of each haircut is yours', 'Nothing to throw away', 'Strong weekends'], cons: ['You can only cut so much hair in a day', 'If a barber leaves you, their regulars follow'] },
    phonefix: { cost: 7500, pic: 'phone', line: 'Cracked screens and dead batteries.', level: 'Risky', pros: ['Every repair is worth a lot', 'Rain does not matter', 'Nothing to throw away'], cons: ['Few customers a day', 'One mistake costs a whole repair', 'Little cash left to start with'] },
  };
  function traits(id) { // the good and the bad of any business, from its own numbers
    const t = TYPES[id], keep = 1 - t.cost / t.price, sea = t.sea || {}, p = [], c = [];
    if (START[id]) return [START[id].pros, START[id].cons];
    if (t.perk) p.push(t.perk.replace(/\.$/, '')); if (keep >= .6) p.push('Keeps most of each sale'); if (t.wx.rain >= 1.1) p.push('Busier when it rains'); else if (t.wx.rain >= .9 && !t.weekdays) p.push('Steady in any weather'); if (t.wx.sun >= 1.25) p.push('Very busy on hot days'); if (t.wk > 1.25) p.push('Strong weekends'); if (sea.xmas > 1.25) p.push('Booms in December'); if (!t.stock) p.push('Nothing to throw away'); if (t.creditDays && t.weekdays) p.push('The same students every school day');
    if (t.wx.rain <= .7) c.push('Rain keeps people away'); if (t.trend) c.push('The craze will cool down'); if (t.tech) c.push('Goes out of date unless you pay for new versions'); if (keep <= .35) c.push('Thin profit on each sale'); if (t.creditDays) c.push('Customers pay weeks late'); if (t.weekdays) c.push('Shut on weekends and in April and May'); if (t.wk < .6) c.push('Quiet weekends'); if (t.monthEnd) c.push('Busy only at the end of the month'); if (t.loyal) c.push('If staff leave, their regulars follow'); if (t.slots > 3) c.push('Needs a big team'); if (t.stock) c.push('Leftovers are thrown away'); if (t.rent >= 3000) c.push('High rent, busy or not'); if (!c.length) c.push('Costs a lot to build');
    return [p.slice(0, 3), c.slice(0, 3)];
  }
  const RIVALS = ['Aling Nena', 'Kuya Boy', 'The corner shop', 'Jolly’s', 'Mang Tino', 'The mall branch'];

  // more words people type when they look for a business
  const FIND = { canteen: 'food restaurant lunch students', milktea: 'drinks food tea boba', bakery: 'bread food cake pandesal', laundry: 'washing clothes laundromat', hardware: 'tools building construction store', grill: 'food bbq restaurant', fish: 'food market', carinderia: 'food restaurant eatery', ice: 'factory', wholesale: 'store sari supermarket food', eggs: 'farm chicken poultry food', trucks: 'logistics transport cargo', waste: 'garbage rubbish management trash', fastfood: 'burger chicken food restaurant', agency: 'guards', solar: 'energy electricity power', power: 'energy electricity', coffee: 'cafe drinks food', salon: 'hair beauty barber', print: 'printing paper', pharmacy: 'medicine drugstore health store', hub: 'logistics courier transport parcels', gym: 'fitness sports', garments: 'clothes sewing', gifts: 'souvenirs store', seafood: 'food fish', boats: 'tourism travel tours', inn: 'hotel rooms tourism travel', resort: 'hotel rooms tourism travel', builder: 'building houses', clinic: 'doctor health hospital', dining: 'food', calls: 'bpo center office', studio: 'tech technology it office', app: 'tech technology online software', hotel: 'rooms tourism travel', servers: 'tech technology center computers' };
  const DEALS = {
    canteen: { who: 'Kuya Ben', place: 'school', from: 8, needs: 0, meets: 2, window: 9, build: 4,
      pitch: 'The school wants someone to run a canteen.',
      facts: ['Students buy every weekday. Weekends are empty.', 'The school is slow to pay. The last canteen closed waiting for money.'],
      cost: 16000, fund: 0, share: 0, terms: 'The school pays for most meals, but only every 14 days.', better: 'The school pays for most meals every 7 days.', look: ['#2fa866', '#b97a50', '#ffd23f', 'cap'] },
    milktea: { who: 'Mina', place: 'cafe', from: 22, needs: 9000, meets: 3, window: 8, build: 7,
      pitch: 'Milk tea is everywhere right now. Mina has a recipe.',
      facts: ['Lines are long at every milk tea shop in the city.', 'Mina has started two other trends. Both faded in a few months.', 'She needs an answer soon. Others are asking her.'],
      cost: 48000, fund: 0, share: 0.25, terms: 'Mina takes 25% of profit for the recipe.', better: 'Mina takes 15% of profit for the recipe.', betterShare: 0.15, look: ['#ff6f91', '#d99a6c', '#2b1b2e', 'long'] },
    bakery: { who: 'Tita Baby', place: 'tita', from: 40, needs: 10000, meets: 3, window: 12, build: 9,
      pitch: 'Tita Baby wants to put her savings into a bakery.',
      facts: ['She has the money but wants no part of the daily work.', 'People here buy bread rain or shine.', 'Her last partner left because her share was too big.'],
      cost: 72000, fund: 40000, share: 0.4, terms: 'She pays ₱40,000 and takes 40% of profit.', better: 'She pays ₱40,000 and takes 30% of profit.', betterShare: 0.3, look: ['#8c4bb0', '#c98a5e', '#4a2333', 'bun'] },
    laundry: { who: 'Dennis', place: 'dennis', from: 70, needs: 22000, meets: 3, window: 12, build: 10,
      pitch: 'Your regular customer Dennis has washing machines to sell.',
      facts: ['Boarding houses nearby have no place to wash.', 'Rainy weeks are the busiest.', 'He is moving away and wants to sell quickly.'],
      cost: 95000, fund: 0, share: 0, terms: 'You buy the machines for ₱95,000.', better: 'You buy the machines for ₱80,000.', betterCost: 80000, look: ['#3f7be8', '#d99a6c', '#2b1b2e', 'short'] },
    hardware: { who: 'Engr. Paz', place: 'paz', from: 110, needs: 56000, meets: 3, window: 14, build: 14,
      pitch: 'New houses are coming. Engr. Paz needs a supplier.',
      facts: ['Three building sites start this year.', 'Builders pay late. Four weeks is normal.', 'Paz wants a partner who answers the phone.'],
      cost: 210000, fund: 70000, share: 0.3, terms: 'Paz pays ₱70,000 and takes 30% of profit.', better: 'Paz pays ₱70,000 and takes 22% of profit.', betterShare: 0.22, look: ['#e0a51f', '#a96c45', '#5b5b66', 'short'] },
    grill: { who: 'Manang Cora', place: 'cora', from: 3, needs: 56000, meets: 2, window: 12, build: 8, pitch: 'Cora’s barbecue sells out every night. She is tired and wants a partner.',
      facts: ['Dock workers eat after dark. Mornings are dead.', 'Her marinade is the secret. She will not write it down.'], cost: 180000, fund: 40000, share: 0.2, terms: 'She keeps 20% of profit for the recipe.', better: 'She keeps 12% of profit for the recipe.', betterShare: 0.12, look: ['#e8743f', '#b97a50', '#6b6b74', 'bun'] },
    fish: { who: 'Mang Tonyo', place: 'tonyo', from: 16, needs: 60000, meets: 3, window: 12, build: 8, pitch: 'Tonyo has three boats and nobody to sell for him.',
      facts: ['Everything is sold before ten in the morning, or it rots.', 'Boats stay home in bad weather.', 'He sold to a cousin before. They no longer speak.'], cost: 150000, fund: 0, share: 0, terms: 'You buy the stall and cold boxes for ₱150,000.', better: 'You buy the stall and cold boxes for ₱130,000.', betterCost: 130000, look: ['#2b8fb8', '#a96c45', '#2b1b2e', 'cap'] },
    carinderia: { who: 'Aling Ising', place: 'ising', from: 34, needs: 60000, meets: 2, window: 14, build: 9, pitch: 'Ising cooks for the whole dock. The kitchen is falling apart.',
      facts: ['Two hundred people want lunch in the same hour.', 'With fewer than three people on lunch, the line walks away.'], cost: 180000, fund: 30000, share: 0.15, terms: 'She stays as cook for 15% of profit.', better: 'She stays as cook for 8% of profit.', betterShare: 0.08, look: ['#4f9b3c', '#c98a5e', '#4a2333', 'bun'] },
    ice: { who: 'Mr. Chua', place: 'chua', from: 56, needs: 140000, meets: 3, window: 14, build: 14, pitch: 'Mr. Chua is retiring and selling the only ice plant in town.',
      facts: ['Every fisherman and drinks seller buys from him.', 'The machines are twelve years old.', 'Owning the ice makes your own shops cheaper to run.'], cost: 350000, fund: 0, share: 0, terms: 'You pay ₱350,000 for the plant.', better: 'You pay ₱310,000 for the plant.', betterCost: 310000, look: ['#c9d6f2', '#e0a878', '#6b6b74', 'short'] },
    wholesale: { who: 'Vic', place: 'vic', from: 80, needs: 88000, meets: 3, window: 14, build: 14, pitch: 'Vic supplies half the small stores on the pier and wants to go bigger.',
      facts: ['Small stores buy on credit and pay every four weeks.', 'Margins are thin. Volume is everything.', 'Once you buy by the truck, all your shops pay less.'], cost: 340000, fund: 120000, share: 0.3, terms: 'Vic pays ₱120,000 and takes 30% of profit.', better: 'Vic pays ₱120,000 and takes 22% of profit.', betterShare: 0.22, look: ['#7a5cc4', '#d99a6c', '#2b1b2e', 'short'] },
    eggs: { who: 'Aling Nene', place: 'nene', from: 40, needs: 100000, meets: 2, window: 12, build: 8, pitch: 'Nene has four hundred hens and no one to sell to.',
      facts: ['A hen eats every day, also on the days you sell nothing.', 'In the hot months they lay less.'], cost: 260000, fund: 0, share: 0.12, terms: 'Nene takes 12% of profit.', better: 'Nene takes 7% of profit.', betterShare: 0.07, look: ['#c9793a', '#b97a50', '#c9d0dc', 'bun'] },
    trucks: { who: 'Boss Rey', place: 'rey', from: 66, needs: 230000, meets: 3, window: 14, build: 12, pitch: 'Rey has six trucks, one good mechanic and too many cousins.',
      facts: ['Everything the islands eat comes off a boat and onto a truck.', 'Cargo clients pay four weeks late, and still complain.', 'A truck that stands still costs as much as one that drives.'], cost: 570000, fund: 0, share: 0.15, terms: 'Rey takes 15% of profit.', better: 'Rey takes 9% of profit.', betterShare: 0.09, look: ['#4b63b8', '#a96c45', '#2b1b2e', 'cap'] },
    waste: { who: 'Nanay Sion', place: 'sion', from: 84, needs: 220000, meets: 3, window: 14, build: 11, pitch: 'Nanay Sion has sorted rubbish since she was nine. She knows what every bag is worth.',
      facts: ['The city truck comes twice a week. The flies come every day.', 'Restaurants pay late, but they always pay. The smell sees to that.', 'Half of what people throw away can be sold.'], cost: 550000, fund: 0, share: 0.15, terms: 'She takes 15% of profit.', better: 'She takes 9% of profit.', betterShare: 0.09, look: ['#5b8a3c', '#a96c45', '#c9d0dc', 'bun'] },
    fastfood: { who: 'Bing', place: 'bing', from: 28, needs: 210000, meets: 3, window: 14, build: 13, pitch: 'Bing ran eleven branches for a big chain, and was thanked with a mug.',
      facts: ['Children decide where the family eats.', 'Four minutes is normal. Nine minutes is a complaint.', 'Most new people leave within a year.'], cost: 520000, fund: 0, share: 0.18, terms: 'Bing takes 18% of profit.', better: 'Bing takes 11% of profit.', betterShare: 0.11, look: ['#e8343f', '#c98a5e', '#2b1b2e', 'cap'] },
    agency: { who: 'Major Cruz', place: 'cruz', from: 78, needs: 300000, meets: 3, window: 14, build: 10, pitch: 'The Major left the police with clean hands and a small pension.',
      facts: ['A guard is paid to be bored.', 'In hard times everyone wants one.', 'Banks pay late, and nobody dares to ask them why.'], cost: 760000, fund: 0, share: 0.15, terms: 'The Major takes 15% of profit.', better: 'The Major takes 9% of profit.', betterShare: 0.09, look: ['#2f4f8f', '#a96c45', '#5b5b66', 'short'] },
    solar: { who: 'Engr. Lani', place: 'lani', from: 84, needs: 1900000, meets: 3, window: 18, build: 20, pitch: 'Lani has a field nobody can farm, and a plan nobody at the bank understood.',
      facts: ['The sun sends no bill. The lender does.', 'From June to October you will hate clouds.', 'When electricity gets dear, everyone complains except you.'], cost: 4700000, fund: 0, share: 0.15, terms: 'Lani takes 15% of profit.', better: 'Lani takes 9% of profit.', betterShare: 0.09, look: ['#2f6fd6', '#d99a6c', '#2b1b2e', 'long'] },
    power: { who: 'Madam Cely', place: 'cely', from: 140, needs: 5200000, meets: 4, window: 20, build: 32, pitch: 'Her family has had the right to sell electricity in the City for forty years.',
      facts: ['City hall decides what you may charge. You may only ask.', 'After a typhoon nobody asks when. They ask why not yet.', 'Everyone pays the power bill, a month late.', 'Her brothers want to sell to strangers. She would rather not.'], cost: 19000000, fund: 6000000, share: 0.2, terms: 'She pays ₱6,000,000 and takes 20% of profit.', better: 'She pays ₱6,000,000 and takes 14% of profit.', betterShare: 0.14, look: ['#8c4bb0', '#e0a878', '#c9d0dc', 'bun'] },
    coffee: { who: 'Iris', place: 'iris', from: 3, needs: 100000, meets: 2, window: 14, build: 10, pitch: 'Iris roasts her own beans and knows every office in Uptown.',
      facts: ['Offices are empty on weekends, and so is every café.', 'People want it in two minutes at eight in the morning.'], cost: 310000, fund: 60000, share: 0.2, terms: 'Iris takes 20% of profit.', better: 'Iris takes 12% of profit.', betterShare: 0.12, look: ['#8a5a3c', '#e0a878', '#2b1b2e', 'long'] },
    salon: { who: 'Jojo', place: 'jojo', from: 20, needs: 310000, meets: 3, window: 14, build: 10, pitch: 'Jojo is the best stylist in town and is sick of the boss.',
      facts: ['Customers follow the stylist, not the salon.', 'When someone good leaves, their regulars leave too.', 'December pays for half the year.'], cost: 780000, fund: 0, share: 0.25, terms: 'Jojo takes 25% of profit.', better: 'Jojo takes 18% of profit.', betterShare: 0.18, look: ['#d65a9b', '#c98a5e', '#8c4bb0', 'short'] },
    print: { who: 'Mel', place: 'mel', from: 42, needs: 220000, meets: 3, window: 14, build: 12, pitch: 'Mel has office contracts and one broken printer.',
      facts: ['Month end is chaos. The rest of the month is slow.', 'Offices pay four weeks late, always.', 'One big client is a third of the sales.'], cost: 560000, fund: 0, share: 0, terms: 'You buy the machines for ₱560,000.', better: 'You buy the machines for ₱490,000.', betterCost: 490000, look: ['#3a62ad', '#d99a6c', '#5a3a22', 'long'] },
    pharmacy: { who: 'Dr. Santos', place: 'santos', from: 66, needs: 180000, meets: 3, window: 16, build: 14, pitch: 'The clinic building needs a pharmacy on the ground floor.',
      facts: ['People get sick in every season. Sales barely move.', 'Without a permit you will be shut down fast.', 'The doctor wants someone who counts every box.'], cost: 690000, fund: 250000, share: 0.25, terms: 'Dr. Santos pays ₱250,000 and takes 25% of profit.', better: 'Dr. Santos pays ₱250,000 and takes 18% of profit.', betterShare: 0.18, look: ['#ffffff', '#c98a5e', '#2b1b2e', 'short'] },
    hub: { who: 'Kim', place: 'kim', from: 92, needs: 130000, meets: 3, window: 16, build: 14, pitch: 'Kim has forty riders and no one to deliver for.',
      facts: ['Rain is the best thing that can happen to deliveries.', 'Riders leave for whoever pays this week.', 'Your own kitchens would be on every phone in town.'], cost: 330000, fund: 0, share: 0.15, terms: 'Kim takes 15% of profit.', better: 'Kim takes 8% of profit.', betterShare: 0.08, look: ['#f2a01f', '#b97a50', '#2b1b2e', 'cap'] },
    gym: { who: 'Coach Marco', place: 'marco', from: 34, needs: 270000, meets: 2, window: 13, build: 12, pitch: 'Marco trains half of Uptown in a parking lot.',
      facts: ['People pay in January and stop coming in December.', 'Rain, sun, it is all the same to them.'], cost: 680000, fund: 0, share: 0.15, terms: 'Marco takes 15% of profit.', better: 'Marco takes 9% of profit.', betterShare: 0.09, look: ['#e8743f', '#a96c45', '#2b1b2e', 'short'] },
    garments: { who: 'Mila', place: 'mila', from: 60, needs: 440000, meets: 3, window: 14, build: 14, pitch: 'Mila sewed for a big brand for ten years. She knows who buys, and what they pay.',
      facts: ['Every school in the country buys uniforms in June.', 'Schools pay four weeks later.', 'One tired seamstress ruins a whole batch.'], cost: 1100000, fund: 0, share: 0.15, terms: 'Mila takes 15% of profit.', better: 'Mila takes 9% of profit.', betterShare: 0.09, look: ['#8c4bb0', '#d99a6c', '#2b1b2e', 'bun'] },
    gifts: { who: 'Lola Pilar', place: 'pilar', from: 3, needs: 280000, meets: 2, window: 16, build: 10, pitch: 'Lola Pilar’s dried mangoes are what every tourist takes home.',
      facts: ['Weekends are double. December is a different planet.', 'She only sells to people she has eaten with.'], cost: 700000, fund: 0, share: 0.15, terms: 'She takes 15% of profit.', better: 'She takes 10% of profit.', betterShare: 0.1, look: ['#e0705a', '#b97a50', '#c9d0dc', 'bun'] },
    seafood: { who: 'Chef Berto', place: 'berto', from: 22, needs: 680000, meets: 3, window: 16, build: 14, pitch: 'Berto cooked in Dubai for nine years. He came home for this.',
      facts: ['Dinner is everything. Lunch is for the staff.', 'He walked out of his last kitchen in the middle of service.', 'Fresh fish is half the bill.'], cost: 2100000, fund: 400000, share: 0.25, terms: 'Berto pays ₱400,000 and takes 25% of profit.', better: 'Berto pays ₱400,000 and takes 18% of profit.', betterShare: 0.18, look: ['#ffffff', '#a96c45', '#2b1b2e', 'short'] },
    boats: { who: 'Captain Dindo', place: 'dindo', from: 46, needs: 720000, meets: 3, window: 16, build: 14, pitch: 'Dindo has a permit for the islands. Nobody else does.',
      facts: ['On a hot weekend you cannot get a seat.', 'On a rainy day nobody leaves the shore, and you still pay the crew.', 'The permit is in his name.'], cost: 1800000, fund: 0, share: 0.2, terms: 'Dindo takes 20% of profit.', better: 'Dindo takes 14% of profit.', betterShare: 0.14, look: ['#1f8a9a', '#a96c45', '#6b6b74', 'cap'] },
    inn: { who: 'Aida', place: 'aida', from: 72, needs: 1000000, meets: 3, window: 18, build: 18, pitch: 'Aida’s family house has eight rooms and a view of the sea.',
      facts: ['Summer is full. August is empty.', 'One bad review costs a month of bookings.', 'Her brothers also think they own the house.'], cost: 2500000, fund: 0, share: 0.2, terms: 'The family takes 20% of profit.', better: 'The family takes 14% of profit.', betterShare: 0.14, look: ['#e0a35a', '#d99a6c', '#4a2333', 'long'] },
    resort: { who: 'Mrs. Reyes', place: 'reyes', from: 100, needs: 2300000, meets: 4, window: 20, build: 28, pitch: 'Mrs. Reyes owns the last empty beach. She has said no to everyone.',
      facts: ['She turned down two hotel chains.', 'She asks how long your people have stayed with you.', 'The rent is due whether anyone comes or not.', 'She does not need the money. She wants it done well.'], cost: 7200000, fund: 1500000, share: 0.25, terms: 'She pays ₱1,500,000 and takes 25% of profit.', better: 'She pays ₱1,500,000 and takes 18% of profit.', betterShare: 0.18, look: ['#ffffff', '#e0a878', '#c9d0dc', 'bun'] },
    builder: { who: 'Engr. Ramon', place: 'ramon', from: 50, needs: 1000000, meets: 3, window: 16, build: 14, pitch: 'Ramon builds straight walls. That is rarer than you think.',
      facts: ['Nothing moves in the rain.', 'Building clients pay late. Some of them very late.', 'You will never wait for a builder again.'], cost: 2500000, fund: 0, share: 0.15, terms: 'Ramon takes 15% of profit.', better: 'Ramon takes 9% of profit.', betterShare: 0.09, look: ['#c98a10', '#a96c45', '#2b1b2e', 'cap'] },
    clinic: { who: 'Dr. Luz', place: 'luz', from: 30, needs: 2000000, meets: 3, window: 18, build: 20, pitch: 'Dr. Luz is tired of hospitals where nobody looks up from the paper.',
      facts: ['People get sick in the rain, not on your schedule.', 'One good doctor fills a waiting room. One bad week empties it.', 'She will not see forty people a day. You will want her to.'], cost: 5000000, fund: 0, share: 0.18, terms: 'Dr. Luz takes 18% of profit.', better: 'Dr. Luz takes 11% of profit.', betterShare: 0.11, look: ['#ffffff', '#c98a5e', '#2b1b2e', 'long'] },
    dining: { who: 'Chef Amara', place: 'amara', from: 3, needs: 2800000, meets: 3, window: 18, build: 18, pitch: 'Amara has a star from Singapore, and no kitchen of her own.',
      facts: ['Thirty tables a night, and every one is judged.', 'December is booked out by October.', 'She will not lower the price. Neither should you.'], cost: 8500000, fund: 1500000, share: 0.2, terms: 'Amara pays ₱1,500,000 and takes 20% of profit.', better: 'Amara pays ₱1,500,000 and takes 14% of profit.', betterShare: 0.14, look: ['#ffffff', '#b97a50', '#2b1b2e', 'bun'] },
    calls: { who: 'Ms. Villar', place: 'villar', from: 20, needs: 3200000, meets: 3, window: 18, build: 20, pitch: 'Ms. Villar has three foreign clients and two empty floors.',
      facts: ['It runs all night. Weather does not matter.', 'Clients abroad pay four weeks late, in full.', 'People burn out. The seats never do.'], cost: 7900000, fund: 0, share: 0.12, terms: 'She takes 12% of profit.', better: 'She takes 7% of profit.', betterShare: 0.07, look: ['#4b63b8', '#d99a6c', '#2b1b2e', 'long'] },
    studio: { who: 'Enzo', place: 'enzo', from: 44, needs: 3300000, meets: 3, window: 18, build: 16, pitch: 'Enzo built an app for a bank and hated the bank.',
      facts: ['One good client is worth a hundred shops.', 'What is new today is old in two months.', 'His last company was bought, then closed.'], cost: 8200000, fund: 0, share: 0.18, terms: 'Enzo takes 18% of profit.', better: 'Enzo takes 12% of profit.', betterShare: 0.12, look: ['#2b2440', '#e0a878', '#2b1b2e', 'short'] },
    app: { who: 'Pia', place: 'pia', from: 70, needs: 3400000, meets: 3, window: 18, build: 22, pitch: 'Pia wants every small shop in the country on one app. Yours first.',
      facts: ['Sellers pay a fee each month, whether they sell or not.', 'Rain keeps people home, and home is where they shop.', 'Two foreign apps are losing money to win this market.'], cost: 8400000, fund: 0, share: 0.2, terms: 'Pia takes 20% of profit.', better: 'Pia takes 13% of profit.', betterShare: 0.13, look: ['#c44a72', '#c98a5e', '#8c4bb0', 'long'] },
    hotel: { who: 'Don Julio', place: 'julio', from: 96, needs: 4000000, meets: 4, window: 20, build: 30, pitch: 'Don Julio’s family has owned this corner for ninety years.',
      facts: ['His children want to sell. He does not.', 'Business guests on weekdays, weddings on weekends.', 'An empty room costs the same as a full one.', 'He will check your books, and your shoes.'], cost: 14000000, fund: 4000000, share: 0.25, terms: 'He pays ₱4,000,000 and takes 25% of profit.', better: 'He pays ₱4,000,000 and takes 18% of profit.', betterShare: 0.18, look: ['#3a4468', '#e0a878', '#c9d0dc', 'short'] },
    servers: { who: 'Engr. Sy', place: 'sy', from: 120, needs: 4600000, meets: 4, window: 20, build: 30, pitch: 'Every app in the country runs on machines in another country. Engr. Sy wants them here.',
      facts: ['Clients stay for years, because moving is a nightmare.', 'Power is the biggest bill you will ever see.', 'One hour without power is on the evening news.', 'Machines are old after two years.'], cost: 17000000, fund: 5500000, share: 0.2, terms: 'Sy pays ₱5,500,000 and takes 20% of profit.', better: 'Sy pays ₱5,500,000 and takes 14% of profit.', betterShare: 0.14, look: ['#5b5b66', '#d99a6c', '#6b6b74', 'short'] },
  };
  const STEPS = {
    lot:    { label: 'Check the lot', place: null, bad: 'Wrong corner. Few people walk past.' },
    supply: { label: 'Find a supplier', place: 'supplier', bad: 'No steady supplier. Everything costs more.' },
    permit: { label: 'Get the permit', place: 'hall', bad: 'No permit. City hall can shut you down.' },
  };
  const RECORDS = [
    { name: 'Memory only', cost: 0, info: 'You guess where the money went.' },
    { name: 'Notebook', cost: 500, info: 'Whoever closes writes down the day. Shows when cash is short.' },
    { name: 'Daily cash count', cost: 3000, info: 'Cash and goods are counted every night. Shows what left without being paid for.' },
    { name: 'Point of sale', cost: 15000, info: 'Everybody logs in. Shows sales and cancelled sales of each person, and orders are sharper.' },
  ];
  // Equipment. Six real things per business: [what it fixes, name, picture]. Pictures live in gear.js.
  const GEAR = {
    fishball: [['seen', 'Painted sign', 'board'], ['keep', 'Small freezer', 'chest'], ['fast', 'Second fryer', 'stove'], ['nice', 'Shade and stools', 'umbrella'], ['more', 'Drinks cooler', 'juice'], ['big', 'Bigger cart', 'cart']],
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
    eggs: [['seen', 'Road sign', 'board'], ['keep', 'Feed store', 'tank'], ['fast', 'Egg trolleys', 'trolley'], ['nice', 'Cooling fans', 'fan'], ['more', 'Dressed chicken', 'fridge'], ['big', 'Second hen house', 'hen']],
    trucks: [['seen', 'Painted trucks', 'board'], ['keep', 'Fuel tank', 'tank'], ['fast', 'Loading trolleys', 'trolley'], ['nice', 'Drivers’ beds', 'bed'], ['more', 'Moving crates', 'bags'], ['big', 'Two more trucks', 'truck']],
    waste: [['seen', 'Painted trucks', 'board'], ['keep', 'Sorting tables', 'table'], ['fast', 'Rolling bins', 'trolley'], ['nice', 'Washing area', 'sink'], ['more', 'Scrap press', 'bags'], ['big', 'Second truck', 'truck']],
    fastfood: [['seen', 'Neon burger', 'neon'], ['keep', 'Walk-in fridge', 'fridge'], ['fast', 'Double fryer', 'stove'], ['nice', 'Family tables', 'table'], ['more', 'Ice cream machine', 'dessert'], ['big', 'Second kitchen line', 'grill']],
    agency: [['seen', 'Badge on the door', 'board'], ['keep', 'Uniform lockers', 'locker'], ['fast', 'Radios', 'phone'], ['nice', 'Quiet meeting room', 'sofa'], ['more', 'Camera room', 'cctv'], ['big', 'Training yard', 'weights']],
    solar: [['seen', 'Open day', 'board'], ['keep', 'Panel washing', 'tank'], ['fast', 'New inverters', 'locker'], ['nice', 'Backup battery', 'fridge'], ['more', 'Roof panels for homes', 'solar'], ['big', 'Second field', 'solar']],
    power: [['seen', 'Bill by phone', 'phone'], ['keep', 'Better meters', 'till'], ['fast', 'Repair trucks', 'truck'], ['nice', 'Storm team', 'vest'], ['more', 'Street lights', 'neon'], ['big', 'Second station', 'pylon']],
    coffee: [['seen', 'Neon sign', 'neon'], ['keep', 'Milk fridge', 'fridge'], ['fast', 'Fast grinder', 'grinder'], ['nice', 'Soft sofa', 'sofa'], ['more', 'Pastry display', 'cake'], ['big', 'Espresso machine', 'espresso']],
    salon: [['seen', 'Neon mirror', 'neon'], ['keep', 'Colour shelf', 'jars'], ['fast', 'Hood dryer', 'hood'], ['nice', 'Waiting sofa', 'sofa'], ['more', 'Nail table', 'nails'], ['big', 'Styling chairs', 'chair']],
    print: [['seen', 'Poster stand', 'board'], ['keep', 'Paper store', 'rack'], ['fast', 'Paper cutter', 'saw'], ['nice', 'Waiting bench', 'bench'], ['more', 'Mug press', 'mug'], ['big', 'Large printer', 'printer']],
    pharmacy: [['seen', 'Lit green cross', 'cross'], ['keep', 'Vaccine fridge', 'fridge'], ['fast', 'Second till', 'till'], ['nice', 'Waiting chairs', 'bench'], ['more', 'Blood pressure check', 'bp'], ['big', 'Medicine wall', 'rack']],
    hub: [['seen', 'Bright banner', 'board'], ['keep', 'Sorting shelves', 'rack'], ['fast', 'Scooters', 'scooter'], ['nice', 'Parcel lockers', 'locker'], ['more', 'Order app', 'phone'], ['big', 'Delivery van', 'truck']],
    gym: [['seen', 'Lit sign', 'neon'], ['keep', 'Solar panels', 'solar'], ['fast', 'More weights', 'weights'], ['nice', 'Showers', 'sink'], ['more', 'Protein drinks', 'blender'], ['big', 'Second floor', 'bench']],
    garments: [['seen', 'Sample room', 'shirt'], ['keep', 'Cloth store', 'rack'], ['fast', 'New sewing machines', 'sewing'], ['nice', 'Air and light', 'fan'], ['more', 'Printed logos', 'printer'], ['big', 'Second line', 'sewing']],
    gifts: [['seen', 'Neon ribbon', 'neon'], ['keep', 'Stock room shelves', 'rack'], ['fast', 'Wrapping table', 'wrap'], ['nice', 'Free taste table', 'table'], ['more', 'Printed shirts', 'shirt'], ['big', 'Second counter', 'cart']],
    seafood: [['seen', 'Neon crab', 'neon'], ['keep', 'Live tanks', 'aqua'], ['fast', 'Kitchen line', 'stove'], ['nice', 'Lantern tables', 'umbrella'], ['more', 'Dessert cart', 'dessert'], ['big', 'Charcoal station', 'grill']],
    boats: [['seen', 'Pier sign', 'board'], ['keep', 'Fuel tank', 'tank'], ['fast', 'Ticket booth', 'till'], ['nice', 'New life jackets', 'vest'], ['more', 'Snorkel sets', 'snorkel'], ['big', 'Bigger boat', 'boat']],
    inn: [['seen', 'Neon palm', 'neon'], ['keep', 'Solar panels', 'solar'], ['fast', 'Laundry trolley', 'trolley'], ['nice', 'Hammocks', 'hammock'], ['more', 'Breakfast table', 'cake'], ['big', 'Four more rooms', 'bed']],
    resort: [['seen', 'Lit gate sign', 'neon'], ['keep', 'Solar panels', 'solar'], ['fast', 'Golf carts', 'golf'], ['nice', 'Second pool', 'pool'], ['more', 'Massage hut', 'hammock'], ['big', 'Beach villas', 'villa']],
    builder: [['seen', 'Name on every site', 'board'], ['keep', 'Own materials yard', 'rack'], ['fast', 'Cement mixer', 'cement'], ['nice', 'Safety gear', 'vest'], ['more', 'Painting crew', 'paint'], ['big', 'Dump truck', 'truck']],
    clinic: [['seen', 'Green cross', 'cross'], ['keep', 'Cold medicine store', 'fridge'], ['fast', 'Own laboratory', 'bp'], ['nice', 'Better waiting room', 'sofa'], ['more', 'Pharmacy corner', 'jars'], ['big', 'Ten more beds', 'bed']],
    dining: [['seen', 'Brass sign', 'neon'], ['keep', 'Wine store', 'jars'], ['fast', 'Kitchen line', 'stove'], ['nice', 'Candle tables', 'table'], ['more', 'Dessert cart', 'dessert'], ['big', 'Private rooms', 'sofa']],
    calls: [['seen', 'Lit tower sign', 'neon'], ['keep', 'Generator', 'tank'], ['fast', 'New headsets', 'phone'], ['nice', 'Sleeping room', 'bed'], ['more', 'Second language team', 'book1'], ['big', 'Another floor', 'locker']],
    studio: [['seen', 'Showroom screens', 'phone'], ['keep', 'Own server room', 'locker'], ['fast', 'Faster computers', 'till'], ['nice', 'Quiet corner', 'sofa'], ['more', 'Support contracts', 'book2'], ['big', 'Second team', 'table']],
    app: [['seen', 'Billboards', 'board'], ['keep', 'Fraud filter', 'book3'], ['fast', 'Parcel scooters', 'scooter'], ['nice', 'Live help desk', 'phone'], ['more', 'Paid listings', 'wrap'], ['big', 'Warehouse', 'rack']],
    hotel: [['seen', 'Rooftop sign', 'neon'], ['keep', 'Solar panels', 'solar'], ['fast', 'Key cards', 'locker'], ['nice', 'Rooftop pool', 'pool'], ['more', 'Breakfast hall', 'cake'], ['big', 'Two more floors', 'bed']],
    servers: [['seen', 'Open house', 'board'], ['keep', 'Water cooling', 'tank'], ['fast', 'Control desk', 'till'], ['nice', 'Backup power', 'solar'], ['more', 'Cloud storage', 'locker'], ['big', 'Second hall', 'rack']],
  };
  const FIX = { // what each kind of equipment does, and how big a part of the budget it is
    seen: { does: '10% more customers', days: 0, part: .07, cut: 'More customers' }, keep: { does: 'Supplies cost 8% less', days: 0, part: .11, cut: 'Less waste' }, nice: { does: 'People wait longer and leave happier', days: 2, part: .13, cut: 'Happier customers' },
    fast: { does: 'Every order is a quarter quicker', days: 1, part: .17, cut: 'Shorter lines' }, more: { does: '1 in 7 customers buys something extra', days: 2, part: .21, cut: 'Bigger orders' }, big: { does: '12% more customers, and orders are 14% quicker', days: 4, part: .31, cut: 'Room to grow' },
  };
  // Why storing things better saves money. Shops that make things ahead keep the rest for tomorrow, the others lose less.
  const KEEPS = { sarisari: 'Less gets crushed or out of date', barber: 'Fewer towels and blades are thrown away', phonefix: 'Fewer parts get lost or broken', laundry: 'Rain water does the first wash', hardware: 'Cement stays dry and nothing gets bent', ice: 'Clean water, so fewer blocks crack', wholesale: 'Nothing is crushed at the bottom of the pile', eggs: 'Feed bought in bulk, and no rats in it', trucks: 'Diesel bought by the tank, not at the pump', waste: 'Less goes to the paid dump', salon: 'No half-empty tubes thrown away', print: 'Paper stays dry and flat', pharmacy: 'Medicine does not spoil', hub: 'Fewer parcels go to the wrong door', gym: 'The sun pays part of the power bill', garments: 'Cloth bought by the roll, and kept dry', agency: 'Uniforms and radios do not get lost', seafood: 'Fish stay alive until someone orders', boats: 'Diesel bought by the tank, not at the pump', inn: 'The sun pays part of the power bill', resort: 'The sun pays part of the power bill', builder: 'Cement and steel bought early, and kept dry', solar: 'Clean panels make more from the same sun', clinic: 'Medicine does not spoil', dining: 'Wine bought by the crate, and kept well', calls: 'No work is lost when the power goes', studio: 'No rented computers', app: 'Fewer fake orders to pay back', hotel: 'The sun pays part of the power bill', servers: 'Cooling takes less electricity', power: 'Less power disappears on the way' };
  const does = (type, kind) => kind !== 'keep' ? FIX[kind].does : TYPES[type].stock ? 'Two thirds of what you do not sell is still good tomorrow' : `${KEEPS[type]}. Supplies cost 8% less`;
  // What really needs builders: things that are part of the house. All the rest is bought and brought, and the shop stays open.
  const HOUSE = new Set(['Kitchen line', 'Ticket booth', 'New inverters', 'Own laboratory', 'Key cards', 'Control desk', 'Quiet meeting room', 'Washing sink', 'Washing area', 'Ceiling fans', 'Air and light', 'Loading dock', 'Coffee corner', 'Showers', 'Second pool', 'Rooftop pool', 'Sleeping room', 'Better waiting room', 'Backup power', 'Backup battery', 'Shave and hair wash', 'Topping bar', 'Halo-halo bar', 'Camera room', 'Roof panels for homes', 'Street lights', 'Massage hut', 'Pharmacy corner', 'Breakfast hall',
    'Second counter', 'Deck oven', 'Row of dryers', 'Live tanks', 'Second kitchen', 'Second kitchen line', 'Second hen house', 'Training yard', 'Second field', 'Second station', 'Medicine wall', 'Second floor', 'Charcoal station', 'Four more rooms', 'Beach villas', 'Private rooms', 'Another floor', 'Warehouse', 'Two more floors', 'Second hall']);
  const gearRow = (type, kind) => GEAR[type].find(x => x[0] === kind);
  const built = (type, kind) => FIX[kind].days > 0 && HOUSE.has(gearRow(type, kind)[1]);
  const comes = (type, kind) => ['truck', 'scooter', 'golf', 'boat'].includes(gearRow(type, kind)[2]) ? 3 : 1; // days until it is there. Anything with an engine needs its papers first
  const many = t => t === 'MWh' ? t : t + (/(x|s|ch|sh)$/.test(t) ? 'es' : 's'); // boxes, batches, cups
  const workDays = (type, kind, open) => !built(type, kind) ? 0 : Math.ceil(FIX[kind].days * (START[type] ? .5 : 1)) * (open ? 2 : 1); // staying open takes twice as long
  const STANDCOST = { seen: 900, keep: 1900, nice: 3500, fast: 3200, more: 6000, big: 9000 };
  const gearCost = (type, kind) => START[type] ? STANDCOST[kind] : Math.round((TYPES[type].up[0] + TYPES[type].up[1]) * FIX[kind].part / 100) * 100;
  // People who work for the whole business, not one shop.
  const OFFICE = {
    bookkeeper: { name: 'Bookkeeper', wage: 520, short: 'Checks the tills in your shops', does: 'Pays everyone on payday, and sees a week before that the money will not be enough. Counts one till every day, and works out who is there when money goes missing.', needs: 1, sign: 'Money keeps going missing' },
    accountant: { name: 'Accountant', wage: 900, short: 'Keeps the books and lowers your tax', does: 'Lowers your tax by about a quarter, notices missing money, and buys better records when you can afford them. Also pays everyone on payday, when you have no bookkeeper.', needs: 2, sign: 'You sell more than ₱90,000 a day' },
    marketing: { name: 'Marketing', wage: 850, short: 'Brings more customers', does: 'Brings about 10% more customers to every shop.', needs: 0, sign: 'Your shops have room for more people' },
    buyer: { name: 'Buyer', wage: 800, short: 'Gets supplies cheaper', does: 'Gets about 6% off all your supplies.', needs: 1, sign: 'You spend more than ₱13,000 a day on supplies' },
    trainer: { name: 'Trainer', wage: 750, short: 'Teaches new people faster', does: 'New people learn almost twice as fast and make half the mistakes.', needs: 0, sign: 'You keep hiring' },
    // time: these save your days, not only your money
    hr: { name: 'H.R.', wage: 950, needs: 1, time: true, short: 'Finds people and checks their past', does: 'Finds people for your empty places and checks their past. Decides about days off and raises when the boss of a shop cannot decide alone, and for shops that nobody runs.', sign: 'You have 6 people or more' },
    ops: { name: 'Operations', wage: 1300, needs: 2, time: true, short: 'Buys and repairs within your budget', does: 'Buys equipment, checks prices, does errands for new shops and orders new versions, within the budget you set.', sign: 'You have 5 shops or more' },
    auditor: { name: 'Auditor', wage: 1200, needs: 2, time: true, short: 'Checks managers and the office for corruption', does: 'Looks for corruption every day. Slow, but never stops looking.', sign: 'Several people decide things for you' },
    care: { name: 'Customer care', wage: 700, needs: 0, short: 'Answers complaints', does: 'Calls people who got a wrong order. You give back half as much, and shops with a bad name slowly recover.', sign: 'Many wrong orders, or big shops with a bad name' },
    lawyer: { name: 'Lawyer', wage: 1400, needs: 0, time: true, short: 'Goes to court for you', does: 'Goes to the middle court hearings for you, and makes winning more likely.', sign: 'You are in court' },
    liaison: { name: 'Liaison', wage: 600, needs: 0, time: true, short: 'Runs errands for you', does: 'Goes to city hall, looks for land, finds people and suppliers. Always the quickest one to send, and no other work stays undone meanwhile.', sign: 'You spend your own days on errands' },
  };
  // What people with power can do with it. cut: share of the money that passes them, once they are bold. cat: the cost it hides in.
  const GRAFT = {
    partner: { cat: 'supplies', cut: .09, how: 'buys for your shop from their own family, at a high price', find: 'The supplier on the bills lives at your partner’s address.', job: 'Partner' },
    head: { cat: 'wages', cut: .045, how: 'pays a worker who does not exist', find: 'The pay list has one name more than the shop has people.', job: 'Store manager' },
    area: { cat: 'wages', cut: .028, how: 'pays workers who do not exist', find: 'Two people on the pay list have never been seen by anyone.', job: 'Area manager' },
    buyer: { cat: 'supplies', cut: .07, how: 'takes money from suppliers for paying too much', find: 'The supplier’s own price list is lower than what you pay.', at: 'supplier', job: 'Buyer' },
    accountant: { cat: 'other', cut: .012, how: 'pays bills from a company that does not exist', find: 'Three bills come from a company with no address.', at: 'bank', job: 'Accountant' },
    hr: { cat: 'wages', cut: .009, how: 'takes a part of new people’s pay', find: 'Two new people say they had to pay to get the job.', at: 'hall', job: 'H.R.' },
    ops: { cat: 'other', cut: .012, how: 'buys from a cousin at double the price', find: 'The equipment seller has the same family name.', at: 'hall', job: 'Operations' },
    marketing: { cat: 'other', cut: .01, how: 'charges you for ads nobody ever saw', find: 'The billboard on the receipt does not exist.', at: 'hall', job: 'Marketing' },
  };
  // Getting goods to shops outside Old Town: extra on every supply bill, unless a van of yours or your own trucks do it.
  const HAUL = { old: 0, pier: .04, up: .05, coast: .08, city: .06 }, VAN = { cost: 120000, day: 700, shops: 3 };
  const LAND = 420; // land costs this many days of its rent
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
  const FIESTA = { old: [8, 10], pier: [1, 10], up: [9, 17], coast: [4, 17], city: [10, 3] }; // month, first of three days
  const date = day => { const n = Math.floor((day - 1) / 28); return { m: (5 + n) % 12, d: (day - 1) % 28 + 1, y: 1 + Math.floor((5 + n) / 12) }; };

  // Prices everyone pays. They go up and down by themselves, and 1 is normal.
  const MARKETS = {
    food: { name: 'Ingredients', info: 'Rice, oil, sugar, meat and fish' },
    goods: { name: 'Shop goods', info: 'Everything that comes in a box: soap, noodles, screens, medicine' },
    fuel: { name: 'Gasoline', info: 'Deliveries, vans, boats and trucks. It also pulls the other prices along' },
    power: { name: 'Electricity', info: 'Aircon, freezers, washing machines and computers' },
    build: { name: 'Building materials', info: 'Cement, steel and wood, for every new place you build' },
  };
  // How much of its supplies each kind of business spends on each of them. The rest does not move.
  const USES = {
    food: { food: .75, power: .08, fuel: .05 }, goods: { goods: .85, fuel: .08 }, energy: { goods: .4 }, power: { fuel: .35, power: .2 }, waste: { fuel: .4 }, agency: { goods: .3, fuel: .05 }, hands: { goods: .5, power: .25 }, wheels: { fuel: .65, goods: .15 }, rooms: { power: .35, goods: .25, food: .15 }, clients: { power: .45, goods: .1 }, members: { goods: .4, power: .35 }, making: { goods: .5, power: .25 },
    stand: { food: .6, power: .2 }, laundry: { power: .5, goods: .3, fuel: .1 }, phonefix: { goods: .85 }, ice: { power: .7, fuel: .1 }, eggs: { food: .7, fuel: .1 }, servers: { power: .8 }, builder: { build: .7, fuel: .1 }, hardware: { build: .6, goods: .25, fuel: .08 }, clinic: { goods: .6, power: .2 },
  };
  // What moves a price: which one, by how much, why, and in which months (0 is January).
  const NEWS = [
    { k: 'fuel', by: .36, why: 'War far away, and fewer oil ships' }, { k: 'fuel', by: .24, why: 'Oil producers pump less' }, { k: 'fuel', by: -.27, why: 'Too much oil on the world market' },
    { k: 'food', by: .3, why: 'A bad harvest', months: [5, 6, 7, 8, 9] }, { k: 'food', by: .22, why: 'Pig disease on the farms' }, { k: 'food', by: -.23, why: 'A very good harvest', months: [9, 10, 11, 0, 1, 2] }, { k: 'food', by: -.18, why: 'Cheap rice from abroad' },
    { k: 'goods', by: .22, why: 'Ships are stuck at the port' }, { k: 'goods', by: -.2, why: 'A new factory makes it cheaper' }, { k: 'goods', by: .18, why: 'Factories abroad closed for repairs' },
    { k: 'power', by: .3, why: 'Two power plants are down', months: [1, 2, 3, 4, 5] }, { k: 'power', by: .2, why: 'Coal got dearer' }, { k: 'power', by: -.22, why: 'New solar fields' },
    { k: 'build', by: .26, why: 'The government builds roads everywhere' }, { k: 'build', by: -.2, why: 'Few people are building' },
  ];
  // Hard times: how much of its trade each kind of business keeps. Cheap food and basics suffer least.
  const SLUMP = { food: .88, goods: .93, hands: .84, wheels: .82, rooms: .6, energy: .95, agency: 1.12, waste: .96, fastfood: .95, clients: .66, members: .7, making: .74 };
  // Rubbish: how much each kind of business makes, and how much people mind when it stays.
  const RUBBISH = { food: 1, rooms: .8, making: .7, goods: .5, hands: .35, members: .35, wheels: .4, clients: .1, energy: .15 };
  // Other people for a partnership, when the first one is not right. [name, looks]
  const OTHERS = [['Lorna', ['#e0705a', '#c98a5e', '#2b1b2e', 'long']], ['Mang Isko', ['#4b63b8', '#a96c45', '#6b6b74', 'cap']], ['Divina', ['#1ba39a', '#d99a6c', '#4a2333', 'bun']], ['Rommel', ['#3b4568', '#b97a50', '#2b1b2e', 'short']], ['Ate Fe', ['#d65a9b', '#e0a878', '#5a3a22', 'bun']], ['Mr. Uy', ['#3a4468', '#e0a878', '#c9d0dc', 'short']], ['Sonny', ['#2fa866', '#a96c45', '#2b1b2e', 'cap']], ['Mrs. Abad', ['#ffffff', '#c98a5e', '#c9d0dc', 'bun']], ['Greg', ['#e0a51f', '#d99a6c', '#5a3a22', 'short']], ['Teresa', ['#8c4bb0', '#b97a50', '#2b1b2e', 'long']]];
  // Four ways to find out who somebody is. runs: chance to find someone who disappears with money. skims: someone who takes a little every day.
  const VET = {
    ask:  { name: 'Ring people you know', info: 'Free, right now. It works better the more people know you well.', good: ['Two people you know would lend them money.', 'Someone you trust worked with them for years.'],
      runs: 'Someone you know is still waiting for money from them.', skims: 'A friend says: count everything twice with that one.' },
    hall: { name: 'Read the papers at city hall', info: 'Takes one of your days, or none if you have a lawyer.', runs: .65, skims: .4, good: ['No closed companies, no court cases, nothing unpaid.'], bad: { runs: 'Three companies in their name were closed, each in less than a year.', skims: 'An old partner took them to court, then dropped the case.' } },
    last: { name: 'Visit their last business', info: 'Takes one of your days.', runs: .5, skims: .65, good: ['The old landlord says the rent always came on time.', 'Their last partner would do it again.'], bad: { runs: 'The address they gave you has been an empty shop for two years.', skims: 'Their last partner says the numbers never matched.' } },
    pro:  { name: 'Pay someone to look', info: 'Four days, and it costs money.', runs: .8, skims: .7, good: ['A thick folder, with nothing bad in it.'], bad: { runs: 'They took money for a restaurant that was never built. Nobody went to court.', skims: 'They secretly own the company they used to buy supplies from.' } },
  };
  // Customers who buy a lot, and pay later.
  const BIGS = ['Sampaguita Hotels', 'Bayani Supermarkets', 'Northline Bus', 'Luntian Hospitals', 'Matatag Builders', 'Perlas Airlines', 'Dalisay Schools'];
  // Money of other countries: pesos for one unit when the game starts.
  const MONEY = { us: { name: 'dollar', sign: '$', peso: 56 }, jp: { name: 'yen', sign: '¥', peso: .38 }, sg: { name: 'Singapore dollar', sign: 'S$', peso: 42 }, ae: { name: 'dirham', sign: 'Dh', peso: 15.2 } };
  // Businesses abroad. sales: a normal day there, in their money.
  const ABROAD = {
    sg: { name: 'Singapore', what: 'Food stalls in three malls', cost: 15000000, sales: 11000, info: 'Close, rich and strict. Rent is very high.' },
    ae: { name: 'Dubai', what: 'Shops for Filipinos far from home', cost: 26000000, sales: 52000, info: 'Many customers already know your name.' },
    jp: { name: 'Osaka', what: 'A chain of small cafés', cost: 42000000, sales: 3300000, info: 'The biggest market. People there expect everything to be done their way.' },
  };
  // Five steps to the long goal. Any business in any place counts.
  const CHAPTERS = [
    { name: 'Shop owner', goals: [{ k: 'shops', n: 3 }, { k: 'free', n: 3 }] },
    { name: 'Busy owner', goals: [{ k: 'shops', n: 6 }, { k: 'managers', n: 1 }, { k: 'free', n: 7 }], intro: 'You cannot stand in every shop yourself anymore. Someone else has to run a part of town for you.' },
    { name: 'Boss', goals: [{ k: 'shops', n: 10 }, { k: 'managers', n: 2 }, { k: 'cash', n: 1000000 }], intro: 'Banks return your calls now. So do people who want something. One slow month costs more than your first shop did.' },
    { name: 'Company', goals: [{ k: 'shops', n: 14 }, { k: 'managers', n: 3 }, { k: 'free', n: 14 }], intro: 'You sign for things you never see. The ones who steal from you do it on paper, not from the till.' },
    { name: 'Tycoon', goals: [{ k: 'shops', n: 18 }, { k: 'managers', n: 5 }, { k: 'free', n: 28 }], intro: 'Business in every part of town, and one question left: can you leave for a whole month?' },
  ];
  // What you take from the business to live on, per day. body: health each day.
  const LIVING = [
    { name: 'Tight', body: -1.5, info: 'A shared room, rice and eggs, long walks. It wears you down.', parts: [['Room', 120], ['Food', 160], ['Light and water', 40], ['Getting around', 30], ['Family', 30]] },
    { name: 'Normal', body: 0, info: 'A small house and three meals.', parts: [['House rent', 190], ['Food', 170], ['Light and water', 50], ['Getting around', 50], ['Family', 50]] },
    { name: 'Comfortable', body: 1.2, info: 'Good food, and aircon at night. You last a little longer.', parts: [['House rent', 260], ['Food', 280], ['Light and water', 90], ['Getting around', 80], ['Family', 80]] },
    { name: 'Generous', body: 2.5, info: 'You eat well, sleep well, and send money to your parents.', parts: [['House rent', 450], ['Food', 450], ['Light and water', 200], ['Getting around', 200], ['Family', 300]] },
  ];
  // Why staff ask for money early: [days of pay, serious?, words]
  const ADVANCES = [[3, 1, 'My child needs medicine tonight.'], [6, 1, 'My mother is in the hospital.'], [4, 1, 'The landlord gave us until Friday.'], [2, 0, 'There is nothing left until payday.'], [4, 0, 'School shoes, and two uniforms.'], [3, 0, 'The motorbike broke, and it is how I get here.'], [5, 0, 'It is my son’s baptism, and everyone is coming.'], [5, 0, 'My phone broke. It is not an emergency, but maybe?']];
  const HOME = [ // things for the house. rest: added on rest days. daily: every day
    { id: 'fan', name: 'Electric fan', cost: 3500, rest: 3, info: 'You sleep better. Rest days heal more.' },
    { id: 'dog', name: 'A dog', cost: 6000, daily: 0.5, info: 'Happy to see you every night. A little health each day.' },
    { id: 'phone', name: 'Second phone', cost: 15000, info: 'Work calls stay at work. Trouble no longer ruins a rest day.' },
    { id: 'bed', name: 'A proper bed', cost: 28000, rest: 5, info: 'Rest days heal more.' },
    { id: 'bike', name: 'Motorbike', cost: 85000, info: 'Meetings, errands and trips outside Old Town tire you less.' },
    { id: 'kitchen', name: 'New kitchen', cost: 180000, daily: 1, info: 'Real dinners. More health each day.' },
    { id: 'college', name: 'College for your nephew', cost: 450000, info: 'Ate Liza has not stopped crying. She will always lend to you again.' },
    { id: 'house', name: 'A second floor', cost: 1200000, rest: 6, daily: 1, info: 'Your parents move in. It is loud, and you feel better.' },
  ];
  const isPayday = day => { const d = date(day).d; return d === 14 || d === 28; };
  const D = { FIND, does, KEEPS, RUBBISH, OTHERS, VET, MARKETS, USES, NEWS, SLUMP, BIGS, MONEY, ABROAD, SUPPLIERS, SELLER, TIES, STYLES, GRAFT, LAND, HAUL, VAN, isPayday, DISTRICTS, WATER, MONTHS, WET, FIESTA, date, CHAPTERS, HOME, LIVING, ADVANCES, N, cell, walkable, inTown, LOTS, PLACES, TYPES, DEALS, STEPS, RECORDS, GEAR, FIX, HOUSE, built, comes, many, START, CAPITAL, RIVALS, traits, OFFICE, gearCost, workDays, NAMES, REVIEWS, DOW: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
  if (typeof module !== 'undefined') module.exports = D; else root.DATA = D;
})(this);
