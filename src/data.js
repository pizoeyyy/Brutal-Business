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

  // face: the side customers stand on. 'y' faces down-left, 'x' faces down-right.
  const LOTS = {
    stand:    { x: 20.5, y: 23.5, w: 3,   d: 2.5, face: 'y' },
    canteen:  { x: 31,   y: 22.5, w: 3.5, d: 3.5, face: 'y' },
    milktea:  { x: 8.5,  y: 17.5, w: 3.5, d: 3.5, face: 'x' },
    bakery:   { x: 17.5, y: 8,    w: 4,   d: 4,   face: 'y' },
    laundry:  { x: 22,   y: 32,   w: 4,   d: 4,   face: 'x' },
    hardware: { x: 30.5, y: 7,    w: 5,   d: 5,   face: 'y' },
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
  };

  // demand = customers on an ordinary day at reputation 50 and the usual price.
  const TYPES = {
    stand:    { name: 'Palamig stand', item: 'cup', price: 45, min: 25, max: 80, cost: 19, demand: 72, wx: { sun: 1.3, cloud: 1, rain: 0.45 }, rent: 150, slots: 2, stock: true, up: [6000, 20000], color: '#e8343f' },
    canteen:  { name: 'School canteen', item: 'snack', price: 40, min: 25, max: 65, cost: 18, demand: 92, wx: { sun: 1, cloud: 1, rain: 0.95 }, rent: 200, slots: 2, stock: true, weekdays: true, creditDays: 14, creditShare: 0.6, up: [9000, 26000], color: '#2fa866' },
    milktea:  { name: 'Milk tea shop', item: 'milk tea', price: 95, min: 60, max: 150, cost: 40, demand: 58, wx: { sun: 1.2, cloud: 1, rain: 0.7 }, rent: 600, slots: 2, stock: true, trend: true, up: [16000, 42000], color: '#f26ca7' },
    bakery:   { name: 'Bakery', item: 'bread', price: 60, min: 35, max: 100, cost: 24, demand: 86, wx: { sun: 0.95, cloud: 1, rain: 1.05 }, rent: 500, slots: 3, stock: true, up: [18000, 48000], color: '#f08a35' },
    laundry:  { name: 'Laundry shop', item: 'load', price: 170, min: 110, max: 260, cost: 55, demand: 44, wx: { sun: 0.8, cloud: 1, rain: 1.5 }, rent: 900, slots: 2, stock: false, up: [30000, 75000], color: '#3f7be8' },
    hardware: { name: 'Hardware store', item: 'order', price: 420, min: 300, max: 600, cost: 285, demand: 50, wx: { sun: 1.1, cloud: 1, rain: 0.7 }, rent: 1500, slots: 3, stock: false, creditDays: 28, creditShare: 0.4, up: [55000, 140000], color: '#e0a51f' },
  };

  const DEALS = {
    canteen: { who: 'Kuya Ben', place: 'school', from: 8, needs: 0, meets: 2, window: 9, build: 4,
      pitch: 'The school wants someone to run a canteen.',
      facts: ['Students buy every weekday. Weekends are empty.', 'The school is slow to pay. The last canteen closed waiting for money.'],
      cost: 26000, fund: 0, share: 0, terms: 'The school pays for most meals, but only every 14 days.', better: 'The school pays for most meals every 7 days.', look: ['#2fa866', '#b97a50', '#ffd23f', 'cap'] },
    milktea: { who: 'Mina', place: 'cafe', from: 22, needs: 9000, meets: 3, window: 8, build: 7,
      pitch: 'Milk tea is everywhere right now. Mina has a recipe.',
      facts: ['Lines are long at every milk tea shop in the city.', 'Mina has started two other trends. Both faded in a few months.', 'She needs an answer soon. Others are asking her.'],
      cost: 48000, fund: 0, share: 0.25, terms: 'Mina takes 25% of profit for the recipe.', better: 'Mina takes 15% of profit for the recipe.', betterShare: 0.15, look: ['#ff6f91', '#d99a6c', '#2b1b2e', 'long'] },
    bakery: { who: 'Tita Baby', place: 'tita', from: 40, needs: 14000, meets: 3, window: 12, build: 9,
      pitch: 'Tita Baby wants to put her savings into a bakery.',
      facts: ['She has the money but wants no part of the daily work.', 'People here buy bread rain or shine.', 'Her last partner left because her share was too big.'],
      cost: 80000, fund: 45000, share: 0.4, terms: 'She pays ₱45,000 and takes 40% of profit.', better: 'She pays ₱45,000 and takes 30% of profit.', betterShare: 0.3, look: ['#8c4bb0', '#c98a5e', '#4a2333', 'bun'] },
    laundry: { who: 'Dennis', place: 'dennis', from: 70, needs: 30000, meets: 3, window: 12, build: 10,
      pitch: 'Your regular customer Dennis has washing machines to sell.',
      facts: ['Boarding houses nearby have no place to wash.', 'Rainy weeks are the busiest.', 'He is moving away and wants to sell quickly.'],
      cost: 115000, fund: 0, share: 0, terms: 'You buy the machines for ₱115,000.', better: 'You buy the machines for ₱98,000.', betterCost: 98000, look: ['#3f7be8', '#d99a6c', '#2b1b2e', 'short'] },
    hardware: { who: 'Engr. Paz', place: 'paz', from: 110, needs: 60000, meets: 3, window: 14, build: 14,
      pitch: 'New houses are coming. Engr. Paz needs a supplier.',
      facts: ['Three building sites start this year.', 'Builders pay late. Four weeks is normal.', 'Paz wants a partner who answers the phone.'],
      cost: 230000, fund: 70000, share: 0.3, terms: 'Paz pays ₱70,000 and takes 30% of profit.', better: 'Paz pays ₱70,000 and takes 22% of profit.', betterShare: 0.22, look: ['#e0a51f', '#a96c45', '#5b5b66', 'short'] },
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
  const NAMES = ['Jun', 'Ana', 'Rico', 'Liza', 'Paolo', 'Grace', 'Nonoy', 'Carla', 'Dodong', 'Jessa', 'Marvin', 'Tess', 'Arnel', 'Bea', 'Obet', 'Rowena', 'Jepoy', 'Lorna', 'Migs', 'Cherry', 'Totoy', 'Aileen', 'Gab', 'Nene'];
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
  const D = { N, cell, walkable, inTown, LOTS, PLACES, TYPES, DEALS, STEPS, RECORDS, NAMES, REVIEWS, DOW: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
  if (typeof module !== 'undefined') module.exports = D; else root.DATA = D;
})(this);
