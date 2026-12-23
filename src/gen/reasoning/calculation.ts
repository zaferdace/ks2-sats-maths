// Calculation in context: money, remainders, multi-step problems, inverse operations.
// Each level of each template has several stories, so the wording changes as well as the numbers.
import { retry } from '../build';
import type { Rng } from '../rng';
import type { Block, NumberBox, ReasoningDraft, ReasoningType } from '../types';
import { withArticle } from '../wording';
import { draft, fmt, money, moneyBox, NAMES, number, nums, penceAnswer, steps, text, twoNames } from './helpers';

/** A story with numbers that fit it, or nothing when the numbers picked do not work out. */
type Story = (rng: Rng) => ReasoningDraft | undefined;
const tell = (rng: Rng, stories: Story[]): ReasoningDraft => retry(() => rng.pick(stories)(rng));

const someone = (rng: Rng) => rng.pick(NAMES);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** A money answer box: £12 or £12.50. */
const POUNDS: NumberBox = { prefix: '£', decimal: true };
/** A question with one number box and its worked solution. */
const asked = (question: string, box: NumberBox, answer: number, ...lines: string[]) => draft([text(question)], number(box), nums(answer), steps(...lines));

// ---- Money ----

interface Item {
  one: string;
  many: string;
  lo: number;
  hi: number;
}

/** Small things from a shop, with a price range in pence. */
const ITEMS: Item[] = [
  { one: 'pencil', many: 'pencils', lo: 25, hi: 95 },
  { one: 'notebook', many: 'notebooks', lo: 95, hi: 250 },
  { one: 'ruler', many: 'rulers', lo: 45, hi: 150 },
  { one: 'drink', many: 'drinks', lo: 65, hi: 180 },
  { one: 'sandwich', many: 'sandwiches', lo: 150, hi: 350 },
  { one: 'comic', many: 'comics', lo: 120, hi: 399 },
  { one: 'rubber', many: 'rubbers', lo: 20, hi: 75 },
  { one: 'glue stick', many: 'glue sticks', lo: 85, hi: 195 },
  { one: 'apple', many: 'apples', lo: 30, hi: 60 },
  { one: 'cookie', many: 'cookies', lo: 45, hi: 110 },
  { one: 'birthday card', many: 'birthday cards', lo: 125, hi: 325 },
  { one: 'bag of crisps', many: 'bags of crisps', lo: 55, hi: 120 },
  { one: 'ice cream', many: 'ice creams', lo: 150, hi: 295 },
  { one: 'bottle of water', many: 'bottles of water', lo: 60, hi: 140 },
];

/** Bigger things a child saves up for or pays for with a note. */
const GIFTS: Item[] = [
  { one: 'book', many: 'books', lo: 350, hi: 895 },
  { one: 'magazine', many: 'magazines', lo: 250, hi: 495 },
  { one: 'toy car', many: 'toy cars', lo: 180, hi: 450 },
  { one: 'box of pens', many: 'boxes of pens', lo: 220, hi: 650 },
  { one: 'football', many: 'footballs', lo: 600, hi: 1295 },
  { one: 'kite', many: 'kites', lo: 450, hi: 995 },
  { one: 'jigsaw', many: 'jigsaws', lo: 550, hi: 1450 },
  { one: 'T-shirt', many: 'T-shirts', lo: 700, hi: 1600 },
  { one: 'board game', many: 'board games', lo: 900, hi: 1850 },
];

/** Things bought several at a time. */
const SINGLES: Item[] = [
  { one: 'bus ticket', many: 'bus tickets', lo: 120, hi: 280 },
  { one: 'ice cream', many: 'ice creams', lo: 150, hi: 275 },
  { one: 'stamp', many: 'stamps', lo: 85, hi: 165 },
  { one: 'plant', many: 'plants', lo: 225, hi: 475 },
  { one: 'raffle ticket', many: 'raffle tickets', lo: 50, hi: 150 },
  { one: 'postcard', many: 'postcards', lo: 40, hi: 95 },
  { one: 'cinema ticket', many: 'cinema tickets', lo: 550, hi: 950 },
];

const BAKERY: Item[] = [
  { one: 'cake', many: 'cakes', lo: 60, hi: 135 },
  { one: 'bun', many: 'buns', lo: 35, hi: 85 },
  { one: 'doughnut', many: 'doughnuts', lo: 55, hi: 110 },
  { one: 'bread roll', many: 'bread rolls', lo: 30, hi: 65 },
  { one: 'flapjack', many: 'flapjacks', lo: 70, hi: 145 },
  { one: 'muffin', many: 'muffins', lo: 80, hi: 160 },
];

/** A price in pence that ends in 0 or 5, like real shop prices. */
const price = (rng: Rng, lo: number, hi: number) => rng.int(Math.ceil(lo / 5), Math.floor(hi / 5)) * 5;
const priceOf = (rng: Rng, item: Item) => price(rng, item.lo, item.hi);
/** Money someone has, as a question prints it: £5 for whole pounds, otherwise £12.50 or 85p. */
const tag = (p: number) => (p % 100 === 0 ? `£${fmt(p / 100)}` : money(p));
/** Money in the working: always in pounds, so amounts line up and match the answer box (£0.85 + £2.35). */
const gbp = (p: number) => (p < 100 ? `£0.${String(p).padStart(2, '0')}` : money(p));
/** The smallest note that is more than the cost. */
const noteFor = (cost: number) => [500, 1000, 2000].find((n) => n > cost);

/** A first line of working for prices given in pence: "Write the pence as pounds first: 85p = £0.85." */
function penceFirst(...amounts: number[]): string[] {
  const small = [...new Set(amounts.filter((p) => p < 100))];
  return small.length ? [`Write the pence as pounds first: ${small.map((p) => `${p}p = ${gbp(p)}`).join(' and ')}.`] : [];
}

/** Counting up from a price to the money paid, to find the change. */
function countUp(cost: number, paid: number): string {
  const nextPound = Math.ceil(cost / 100) * 100;
  if (nextPound === cost || nextPound === paid) return `Count up from ${gbp(cost)} to ${gbp(paid)}: that is ${money(paid - cost)}.`;
  return `Count up from ${gbp(cost)}: ${money(nextPound - cost)} more makes ${gbp(nextPound)}, then ${money(paid - nextPound)} more makes ${gbp(paid)}.`;
}

/** A money question, answered in pounds. */
const paid = (question: string | Block[], pence: number, ...lines: string[]) =>
  draft(typeof question === 'string' ? [text(question)] : question, moneyBox(), penceAnswer(pence), steps(...lines));

/** One calculation with money: add, subtract, multiply or share. */
const MONEY_ONE: Story[] = [
  (rng) => {
    const name = someone(rng);
    const [a, b] = rng.shuffle(ITEMS);
    const [pa, pb] = [priceOf(rng, a), priceOf(rng, b)];
    const question = rng.chance(0.5)
      ? `${cap(withArticle(a.one))} costs **${money(pa)}** and ${withArticle(b.one)} costs **${money(pb)}**.\n${name} buys one of each. How much does ${name} spend?`
      : `${name} buys ${withArticle(a.one)} for **${money(pa)}** and ${withArticle(b.one)} for **${money(pb)}**.\nHow much does ${name} spend altogether?`;
    return paid(question, pa + pb, 'To find the total, add the two prices.', ...penceFirst(pa, pb), `${gbp(pa)} + ${gbp(pb)} = **${gbp(pa + pb)}**.`);
  },
  (rng) => {
    const name = someone(rng);
    const thing = rng.pick(GIFTS);
    const cost = priceOf(rng, thing);
    const note = noteFor(cost);
    if (!note) return undefined;
    return paid(
      `${name} buys ${withArticle(thing.one)} for **${money(cost)}** and pays with a **£${note / 100} note**.\nHow much change does ${name} get?`,
      note - cost,
      'Change is the money paid take away the price.',
      countUp(cost, note),
      `${gbp(note)} − ${gbp(cost)} = **${gbp(note - cost)}**.`,
    );
  },
  (rng) => {
    const [a, b] = rng.shuffle(GIFTS);
    const [pa, pb] = [priceOf(rng, a), priceOf(rng, b)];
    if (Math.abs(pa - pb) < 50) return undefined;
    const [dear, cheap, hi, lo] = pa > pb ? [a, b, pa, pb] : [b, a, pb, pa];
    return paid(
      `${cap(withArticle(dear.one))} costs **${money(hi)}**. ${cap(withArticle(cheap.one))} costs **${money(lo)}**.\nHow much more does the ${dear.one} cost than the ${cheap.one}?`,
      hi - lo,
      '"How much more" asks for the difference between the prices, so subtract.',
      `${gbp(hi)} − ${gbp(lo)} = **${gbp(hi - lo)}**.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const have = price(rng, 450, 2400);
    const gift = rng.pick([250, 500, 750, 1000, 1250, 1500]);
    const who = rng.pick(['an aunt', 'an uncle', 'a grandparent', 'a neighbour']);
    return paid(
      `${name} has **${money(have)}** in a money box. Then ${who} gives ${name} **${tag(gift)}**.\nHow much money does ${name} have now?`,
      have + gift,
      'More money goes in, so add.',
      `${gbp(have)} + ${gbp(gift)} = **${gbp(have + gift)}**.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const start = rng.pick([500, 1000, 1500, 2000]);
    const thing = rng.pick(GIFTS);
    const cost = priceOf(rng, thing);
    if (cost > start - 50) return undefined;
    return paid(
      `${name} has **${tag(start)}** and spends **${money(cost)}** on ${withArticle(thing.one)}.\nHow much money does ${name} have left?`,
      start - cost,
      'Spending takes money away, so subtract.',
      countUp(cost, start),
      `${gbp(start)} − ${gbp(cost)} = **${gbp(start - cost)}**.`,
    );
  },
  (rng) => {
    const thing = rng.pick(SINGLES);
    const each = priceOf(rng, thing);
    const n = rng.int(3, 6);
    return paid(
      `${cap(withArticle(thing.one))} costs **${money(each)}**.\nHow much do **${n}** ${thing.many} cost?`,
      each * n,
      each < 100 ? `Multiply the price by ${n}.` : `Multiply the price by ${n}. It is easier in pence: ${money(each)} = ${each}p.`,
      `${each}p × ${n} = ${fmt(each * n)}p.`,
      `100p = £1, so ${fmt(each * n)}p = **${gbp(each * n)}**.`,
    );
  },
  (rng) => {
    const n = rng.int(3, 6);
    const [thing, lo, hi] = rng.pick<[string, number, number]>([
      ['pizza', 180, 420],
      ['taxi ride', 250, 600],
      ['birthday present', 300, 750],
      ['boat trip', 350, 800],
      ['box of fireworks', 400, 900],
    ]);
    const each = price(rng, lo, hi);
    return paid(
      `**${n}** friends share the cost of a ${thing} equally. The ${thing} costs **${money(each * n)}**.\nHow much does each friend pay?`,
      each,
      `Sharing equally between ${n} means dividing by ${n}. It is easier in pence: ${money(each * n)} = ${fmt(each * n)}p.`,
      `${fmt(each * n)}p ÷ ${n} = ${each}p.`,
      `100p = £1, so ${each}p = **${gbp(each)}**.`,
    );
  },
  (rng) => {
    const thing = rng.pick(GIFTS);
    const full = priceOf(rng, thing);
    const off = price(rng, 40, Math.min(350, full / 2));
    return paid(
      `${cap(withArticle(thing.one))} costs **${money(full)}**. In a sale, its price is reduced by **${money(off)}**.\nWhat is the sale price of the ${thing.one}?`,
      full - off,
      '"Reduced by" means the price goes down, so subtract.',
      ...penceFirst(off),
      `${gbp(full)} − ${gbp(off)} = **${gbp(full - off)}**.`,
    );
  },
];

/** Two steps with money. */
const MONEY_TWO: Story[] = [
  (rng) => {
    const name = someone(rng);
    const a = rng.pick(ITEMS);
    const pa = priceOf(rng, a);
    const n = rng.int(2, 5);
    const note = noteFor(n * pa);
    if (!note) return undefined;
    const question = rng.chance(0.5)
      ? `${name} buys **${n}** ${a.many}. Each ${a.one} costs **${money(pa)}**.\n${name} pays with a **£${note / 100} note**. How much change does ${name} get?`
      : `${cap(a.many)} cost **${money(pa)}** each. ${name} buys **${n}** of them and pays with a **£${note / 100} note**.\nHow much change does ${name} get?`;
    return paid(
      question,
      note - n * pa,
      ...penceFirst(pa),
      `First find the cost: ${n} × ${gbp(pa)} = ${gbp(n * pa)}.`,
      `Then take it from the money paid: ${gbp(note)} − ${gbp(n * pa)} = **${gbp(note - n * pa)}**.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [a, b] = rng.shuffle(ITEMS);
    const [pa, pb] = [priceOf(rng, a), priceOf(rng, b)];
    const n = rng.int(2, 4);
    return paid(
      `${name} buys **${n}** ${a.many} at **${money(pa)}** each and ${withArticle(b.one)} for **${money(pb)}**.\nHow much does ${name} spend altogether?`,
      n * pa + pb,
      ...penceFirst(pa, pb),
      `The ${a.many} cost ${n} × ${gbp(pa)} = ${gbp(n * pa)}.`,
      `Add the ${b.one}: ${gbp(n * pa)} + ${gbp(pb)} = **${gbp(n * pa + pb)}**.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [a, b] = rng.shuffle(ITEMS);
    const [pa, pb] = [priceOf(rng, a), priceOf(rng, b)];
    const start = rng.pick([500, 1000, 2000]);
    if (pa + pb > start - 20) return undefined;
    return paid(
      `${name} has **${tag(start)}**. ${name} buys ${withArticle(a.one)} for **${money(pa)}** and ${withArticle(b.one)} for **${money(pb)}**.\nHow much money does ${name} have left?`,
      start - pa - pb,
      ...penceFirst(pa, pb),
      `Add up what was spent: ${gbp(pa)} + ${gbp(pb)} = ${gbp(pa + pb)}.`,
      `Take it from ${gbp(start)}: ${gbp(start)} − ${gbp(pa + pb)} = **${gbp(start - pa - pb)}**.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const weekly = rng.pick([150, 200, 250, 300, 350, 450]);
    const weeks = rng.int(4, 9);
    const thing = rng.pick(GIFTS);
    const cost = priceOf(rng, thing);
    const saved = weekly * weeks;
    if (cost > saved - 20) return undefined;
    return paid(
      `${name} saves **${tag(weekly)}** every week for **${weeks}** weeks and then buys ${withArticle(thing.one)} for **${money(cost)}**.\nHow much money does ${name} have left?`,
      saved - cost,
      `Money saved: ${weeks} × ${gbp(weekly)} = ${gbp(saved)}.`,
      `Take away the price of the ${thing.one}: ${gbp(saved)} − ${gbp(cost)} = **${gbp(saved - cost)}**.`,
    );
  },
  (rng) => {
    const thing = rng.pick(BAKERY);
    const each = priceOf(rng, thing);
    const n = rng.int(3, 6);
    const m = rng.pick([2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== n));
    return paid(
      `**${n}** ${thing.many} cost **${money(n * each)}**.\nHow much do **${m}** ${thing.many} cost?`,
      m * each,
      ...penceFirst(n * each),
      `First find the cost of one ${thing.one}: ${gbp(n * each)} ÷ ${n} = ${gbp(each)}.`,
      `Then multiply by ${m}: ${gbp(each)} × ${m} = **${gbp(m * each)}**.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [ticket, tickets, lo, hi, extra, elo, ehi] = rng.pick<[string, string, number, number, string, number, number]>([
      ['cinema ticket', 'tickets', 550, 950, 'bag of popcorn', 225, 450],
      ['swimming ticket', 'tickets', 320, 580, 'pair of goggles', 450, 850],
      ['train ticket', 'tickets', 480, 1250, 'cup of tea', 150, 260],
      ['ticket for the fair', 'tickets', 400, 750, 'stick of candyfloss', 180, 320],
    ]);
    const [pt, pe] = [price(rng, lo, hi), price(rng, elo, ehi)];
    const n = rng.int(2, 4);
    return paid(
      `A ${ticket} costs **${money(pt)}** and a ${extra} costs **${money(pe)}**.\n${name} buys **${n}** ${tickets} and one ${extra}. How much does ${name} pay?`,
      n * pt + pe,
      `The ${tickets} cost ${n} × ${gbp(pt)} = ${gbp(n * pt)}.`,
      `Add the ${extra}: ${gbp(n * pt)} + ${gbp(pe)} = **${gbp(n * pt + pe)}**.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [thing, lo, hi] = rng.pick<[string, number, number]>([
      ['scooter', 45, 85],
      ['bike', 95, 160],
      ['tent', 60, 110],
      ['pair of football boots', 35, 60],
      ['skateboard', 30, 55],
      ['telescope', 40, 75],
    ]);
    const target = rng.int(lo, hi) * 100;
    const saved = price(rng, 1200, target * 0.5);
    const gift = rng.pick([1000, 1500, 2000, 2500]);
    if (saved + gift > target - 200) return undefined;
    return paid(
      `${name} wants to buy a ${thing} that costs **${tag(target)}**. ${name} has saved **${money(saved)}** and is given **${tag(gift)}** as a present.\nHow much more money does ${name} need?`,
      target - saved - gift,
      `Money so far: ${gbp(saved)} + ${gbp(gift)} = ${gbp(saved + gift)}.`,
      `Still needed: ${gbp(target)} − ${gbp(saved + gift)} = **${gbp(target - saved - gift)}**.`,
    );
  },
  (rng) => {
    const n = rng.int(3, 6);
    const each = price(rng, 250, 650);
    const card = price(rng, 150, 395);
    const present = each * n - card;
    return paid(
      `**${n}** friends buy a present for **${money(present)}** and a card for **${money(card)}**. They share the total cost equally.\nHow much does each friend pay?`,
      each,
      `Total cost: ${gbp(present)} + ${gbp(card)} = ${gbp(each * n)}.`,
      `Share it equally between ${n}: ${gbp(each * n)} ÷ ${n} = **${gbp(each)}**.`,
    );
  },
];

/** Places with adult and child tickets: price ranges in pence. */
const VENUES: { place: string; adult: [number, number]; child: [number, number] }[] = [
  { place: 'a museum', adult: [800, 1500], child: [450, 900] },
  { place: 'a zoo', adult: [1400, 2400], child: [800, 1400] },
  { place: 'a castle', adult: [900, 1650], child: [500, 950] },
  { place: 'a swimming pool', adult: [450, 700], child: [250, 425] },
  { place: 'a theme park', adult: [2500, 4000], child: [1500, 2400] },
  { place: 'an aquarium', adult: [1200, 2000], child: [700, 1200] },
  { place: 'a boat trip', adult: [650, 1200], child: [350, 700] },
];

function tickets(rng: Rng) {
  const venue = rng.pick(VENUES);
  const adult = rng.int(venue.adult[0] / 50, venue.adult[1] / 50) * 50;
  const child = retry(() => {
    const c = rng.int(venue.child[0] / 25, venue.child[1] / 25) * 25;
    return c <= adult - 100 ? c : undefined;
  });
  return { venue, adult, child };
}

const CAFE: [string, string, number, number][] = [
  ['Soup', 'bowls of soup', 250, 450],
  ['Sandwich', 'sandwiches', 280, 450],
  ['Jacket potato', 'jacket potatoes', 350, 550],
  ['Cake', 'cakes', 150, 295],
  ['Juice', 'juices', 120, 220],
  ['Toastie', 'toasties', 300, 475],
  ['Milkshake', 'milkshakes', 220, 350],
  ['Fruit salad', 'fruit salads', 180, 320],
];

/** Three or more steps with money, or working back to a price. */
// Keep the role of each quantity even if a given number equals a subtotal.
function guided(picture: string, method: string, check: string, item: ReasoningDraft): ReasoningDraft {
  return { ...item, plan: { kind: 'story', picture, method, check } };
}

const MONEY_THREE: Story[] = [
  (rng) => {
    const { venue, adult, child } = tickets(rng);
    const na = rng.int(2, 3);
    const nc = rng.int(2, 4);
    return guided(
      `Make a row for each ticket type at ${venue.place}.`,
      `Work out ${na} × ${gbp(adult)} for adults and ${nc} × ${gbp(child)} for children.`,
      `Add the two costs. Check you included every ticket exactly once.`,
      paid(
        [
          text(`Tickets for ${venue.place} cost:`),
          { b: 'table', head: ['Ticket', 'Price'], rows: [['Adult', money(adult)], ['Child', money(child)]] },
          text(`How much do **${na} adult** and **${nc} child** tickets cost altogether?`),
        ],
        na * adult + nc * child,
        `Adults: ${na} × ${gbp(adult)} = ${gbp(na * adult)}.`,
        `Children: ${nc} × ${gbp(child)} = ${gbp(nc * child)}.`,
        `Altogether: ${gbp(na * adult)} + ${gbp(nc * child)} = **${gbp(na * adult + nc * child)}**.`,
      ),
    );
  },
  (rng) => {
    const { venue, adult, child } = tickets(rng);
    const saving = rng.int(2, 12) * 50;
    const separate = 2 * adult + 2 * child;
    const family = separate - saving;
    return guided(
      `Compare buying the same family two different ways.`,
      `Double ${gbp(adult)} and double ${gbp(child)}. Add those separate costs.`,
      `Take the family price of ${gbp(family)} away from the separate total to find the saving.`,
      paid(
        [
          text(`Tickets for ${venue.place} cost:`),
          { b: 'table', head: ['Ticket', 'Price'], rows: [['Adult', money(adult)], ['Child', money(child)], ['Family (2 adults and 2 children)', money(family)]] },
          text('How much cheaper is a family ticket than buying **2 adult** tickets and **2 child** tickets?'),
        ],
        saving,
        `Bought one by one: 2 × ${gbp(adult)} = ${gbp(2 * adult)} for the adults and 2 × ${gbp(child)} = ${gbp(2 * child)} for the children.`,
        `Altogether: ${gbp(2 * adult)} + ${gbp(2 * child)} = ${gbp(separate)}.`,
        `The family ticket saves ${gbp(separate)} − ${gbp(family)} = **${gbp(saving)}**.`,
      ),
    );
  },
  (rng) => {
    const name = someone(rng);
    const menu = rng.shuffle(CAFE).slice(0, 4).map(([label, many, lo, hi]) => ({ label, many, cost: price(rng, lo, hi) }));
    const [a, b] = menu;
    const [x, y] = [rng.int(2, 3), rng.int(2, 3)];
    const total = x * a.cost + y * b.cost;
    const note = [1000, 2000].find((n) => n > total);
    if (!note) return undefined;
    return guided(
      `Mark the rows for ${a.many} and ${b.many}. Ignore the unused prices.`,
      `Work out ${x} × ${gbp(a.cost)} and ${y} × ${gbp(b.cost)}. Add the two bills.`,
      `Subtract the bill from the £${note/100} note. Add your change back as a check.`,
      paid(
        [
          text('Here are some of the prices in a café.'),
          { b: 'table', head: ['Item', 'Price'], rows: rng.shuffle(menu).map((m) => [m.label, money(m.cost)]) },
          text(`${name} buys **${x}** ${a.many} and **${y}** ${b.many} and pays with a **£${note / 100} note**.\nHow much change does ${name} get?`),
        ],
        note - total,
        `${x} ${a.many}: ${x} × ${gbp(a.cost)} = ${gbp(x * a.cost)}.`,
        `${y} ${b.many}: ${y} × ${gbp(b.cost)} = ${gbp(y * b.cost)}.`,
        `Total: ${gbp(x * a.cost)} + ${gbp(y * b.cost)} = ${gbp(total)}.`,
        `Change: ${gbp(note)} − ${gbp(total)} = **${gbp(note - total)}**.`,
      ),
    );
  },
  (rng) => {
    const name = someone(rng);
    const [thing, lo, hi, elo, ehi] = rng.pick<[string, number, number, number, number]>([
      ['bike', 800, 1400, 350, 600],
      ['canoe', 1000, 1600, 450, 750],
      ['pedal boat', 900, 1400, 400, 650],
      ['surfboard', 1200, 1800, 500, 850],
    ]);
    const firstHour = rng.int(lo / 50, hi / 50) * 50;
    const extra = rng.int(elo / 25, ehi / 25) * 25;
    const hours = rng.int(3, 5);
    return guided(
      `Separate the first hour from the extra hours.`,
      `Take one from ${hours}. Multiply only those extra hours by ${gbp(extra)}.`,
      `Add the first charge of ${gbp(firstHour)} once. Check you paid for ${hours} hours altogether.`,
      paid(
        `It costs **${money(firstHour)}** to hire a ${thing} for the first hour and **${money(extra)}** for each extra hour.\n${name} hires a ${thing} for **${hours}** hours. How much does ${name} pay?`,
        firstHour + (hours - 1) * extra,
        `After the first hour there are ${hours} − 1 = ${hours - 1} extra hours.`,
        `Extra hours: ${hours - 1} × ${gbp(extra)} = ${gbp((hours - 1) * extra)}.`,
        `Add the first hour: ${gbp(firstHour)} + ${gbp((hours - 1) * extra)} = **${gbp(firstHour + (hours - 1) * extra)}**.`,
      ),
    );
  },
  (rng) => {
    const name = someone(rng);
    const [a, b] = rng.shuffle(ITEMS);
    const [pa, pb] = [priceOf(rng, a), priceOf(rng, b)];
    const [x, y] = [rng.int(2, 4), rng.int(2, 3)];
    const total = x * pa + y * pb;
    return guided(
      `Which price is known for a single item? Which is the total for everything?`,
      `Find the cost of ${x} ${a.many} at ${gbp(pa)} each. Subtract it from ${gbp(total)}.`,
      `That leaves the cost of ${y} ${b.many}. Divide by ${y} to get one price.`,
      paid(
        `${name} buys **${x}** ${a.many} and **${y}** ${b.many} for **${money(total)}** altogether. Each ${a.one} costs **${money(pa)}**.\nHow much does one ${b.one} cost?`,
        pb,
        ...penceFirst(pa),
        `The ${a.many} cost ${x} × ${gbp(pa)} = ${gbp(x * pa)}.`,
        `That leaves ${gbp(total)} − ${gbp(x * pa)} = ${gbp(y * pb)} for the ${y} ${b.many}.`,
        `One ${b.one}: ${gbp(y * pb)} ÷ ${y} = **${gbp(pb)}**.`,
      ),
    );
  },
  (rng) => {
    const [trip, stayA, stay] = rng.pick([
      ['a school trip', 'a hotel', 'hotel'],
      ['a school camping trip', 'a campsite', 'campsite'],
      ['a school trip to the coast', 'a hostel', 'hostel'],
    ]);
    const pupils = rng.pick([12, 15, 20, 24, 25, 30]);
    const travel = rng.int(8, 30);
    const food = rng.int(6, 20);
    const cost = rng.int(15, 45);
    const each = travel + food + cost;
    return guided(
      `Separate the cost for all ${pupils} pupils from the amounts for one pupil.`,
      `Divide £${fmt(each*pupils)} by ${pupils}. Then combine £${travel} + £${food} for one pupil.`,
      `Subtract the two known costs together from one pupil’s total. Check all three parts add back up.`,
      paid(
        `The total cost of ${trip} for **${pupils}** pupils is **£${fmt(each * pupils)}**. The cost covers travel, food and ${stayA}.\nFor one pupil, travel costs **£${travel}** and food costs **£${food}**. How much does the ${stay} cost for one pupil?`,
        cost * 100,
        `Cost for one pupil: £${fmt(each * pupils)} ÷ ${pupils} = £${each}.`,
        `Travel and food for one pupil: £${travel} + £${food} = £${travel + food}.`,
        `The ${stay}: £${each} − £${travel + food} = **£${cost}**.`,
      ),
    );
  },
  (rng) => {
    const name = someone(rng);
    const stuff = rng.pick(['stickers', 'seeds', 'football cards', 'balloons', 'crayons', 'beads']);
    const n = rng.int(3, 6);
    const each = price(rng, 85, 320);
    const note = noteFor(n * each + 20);
    if (!note) return undefined;
    const change = note - n * each;
    return guided(
      `The note pays for ${n} packets and the change.`,
      `Subtract ${gbp(change)} from £${note/100} to find the amount spent.`,
      `Share that cost across ${n} packets. Multiply back and add the change to check.`,
      paid(
        `${name} buys **${n}** packets of ${stuff} and pays with a **£${note / 100} note**. ${name} gets **${money(change)}** change.\nAll the packets cost the same. How much does one packet cost?`,
        each,
        `Money spent: ${gbp(note)} − ${gbp(change)} = ${gbp(n * each)}.`,
        `One packet: ${gbp(n * each)} ÷ ${n} = **${gbp(each)}**.`,
        `Check: ${n} × ${gbp(each)} = ${gbp(n * each)}, and ${gbp(n * each)} + ${gbp(change)} = ${gbp(note)}.`,
      ),
    );
  },
  (rng) => {
    const [a, b] = rng.shuffle(BAKERY);
    const [pa, pb] = [priceOf(rng, a), priceOf(rng, b)];
    const [na, nb] = [rng.int(12, 30), rng.int(10, 24)];
    const raised = na * pa + nb * pb;
    const target = Math.ceil((raised + 100) / 1000) * 1000;
    return guided(
      `Keep the two sales totals separate from the target of ${tag(target)}.`,
      `Multiply ${na} by ${gbp(pa)} and ${nb} by ${gbp(pb)}. Add both amounts raised.`,
      `Subtract the money raised from the target. Check the gap and the sales together reach the target.`,
      paid(
        `At a school fair, a class sells **${na}** ${a.many} at **${money(pa)}** each and **${nb}** ${b.many} at **${money(pb)}** each. The class wants to raise **${tag(target)}**.\nHow much more money does the class need?`,
        target - raised,
        ...penceFirst(pa, pb),
        `${cap(a.many)}: ${na} × ${gbp(pa)} = ${gbp(na * pa)}.`,
        `${cap(b.many)}: ${nb} × ${gbp(pb)} = ${gbp(nb * pb)}.`,
        `Raised so far: ${gbp(na * pa)} + ${gbp(nb * pb)} = ${gbp(raised)}.`,
        `Still needed: ${gbp(target)} − ${gbp(raised)} = **${gbp(target - raised)}**.`,
      ),
    );
  },
];

export const moneyProblems: ReasoningType = {
  id: 'r-money',
  label: 'Money problems',
  topic: 'add-sub',
  generate: (rng, d) => tell(rng, d === 1 ? MONEY_ONE : d === 2 ? MONEY_TWO : MONEY_THREE),
};

// ---- Division with remainders ----

/** A division story: `total` things in groups of `size`. */
interface Sharing {
  question: string;
  total: number;
  size: number;
  box: NumberBox;
}

const divided = (s: Sharing) => {
  const q = Math.floor(s.total / s.size);
  return { q, r: s.total % s.size, line: `${fmt(s.total)} ÷ ${s.size} = ${q} remainder ${s.total % s.size}, because ${s.size} × ${q} = ${fmt(s.size * q)}.` };
};

/** Level 1: everyone (or everything) must fit, so the answer is rounded up. `short` says what q groups leave out. */
const ROUND_UP: ((rng: Rng) => Sharing & { one: string; short: (q: number, r: number) => string })[] = [
  (rng) => {
    const [total, size] = [rng.int(30, 110), rng.pick([12, 14, 15, 16])];
    return {
      question: `There are **${total}** children going on a trip. Each minibus can take **${size}** children.\nHow many minibuses are needed?`,
      total,
      size,
      box: { suffix: 'minibuses' },
      one: 'minibus',
      short: (q, r) => `${q} minibuses take ${size * q} children, so ${r} would be left behind.`,
    };
  },
  (rng) => {
    const [total, size] = [rng.int(15, 58), rng.pick([4, 6])];
    return {
      question: `**${total}** children are on a camping trip. Each tent sleeps **${size}** children.\nHow many tents are needed?`,
      total,
      size,
      box: { suffix: 'tents' },
      one: 'tent',
      short: (q, r) => `${q} tents sleep ${size * q} children, so ${r} would have no tent.`,
    };
  },
  (rng) => {
    const [total, size] = [rng.int(25, 90), rng.pick([6, 8])];
    return {
      question: `**${total}** children are at a school party. Each table seats **${size}** children.\nHow many tables are needed?`,
      total,
      size,
      box: { suffix: 'tables' },
      one: 'table',
      short: (q, r) => `${q} tables seat ${size * q} children, so ${r} would have no seat.`,
    };
  },
  (rng) => {
    const [total, size] = [rng.int(20, 70), rng.pick([6, 10, 12])];
    return {
      question: `A baker needs **${total}** eggs. Eggs are sold in boxes of **${size}**.\nHow many boxes must the baker buy?`,
      total,
      size,
      box: { suffix: 'boxes' },
      one: 'box',
      short: (q, r) => `${q} boxes hold only ${size * q} eggs, which is ${r} too few.`,
    };
  },
  (rng) => {
    const [total, size] = [rng.int(15, 50), rng.pick([4, 6, 7])];
    return {
      question: `**${total}** people are going to a wedding by taxi. Each taxi can take **${size}** people.\nHow many taxis are needed?`,
      total,
      size,
      box: { suffix: 'taxis' },
      one: 'taxi',
      short: (q, r) => `${q} taxis take ${size * q} people, so ${r} would be left behind.`,
    };
  },
  (rng) => {
    const [total, size] = [rng.int(20, 70), rng.pick([5, 6, 8])];
    return {
      question: `**${total}** people want to cross a lake. Each rowing boat holds **${size}** people.\nHow many boats are needed to take everyone across?`,
      total,
      size,
      box: { suffix: 'boats' },
      one: 'boat',
      short: (q, r) => `${q} boats hold ${size * q} people, so ${r} would be left on the shore.`,
    };
  },
  (rng) => {
    const name = someone(rng);
    const [total, size] = [rng.int(30, 120), rng.pick([4, 6, 8])];
    return {
      question: `${name} has **${total}** photos. Each page of an album holds **${size}** photos.\nHow many pages does ${name} need for all the photos?`,
      total,
      size,
      box: { suffix: 'pages' },
      one: 'page',
      short: (q, r) => `${q} pages hold ${size * q} photos, so ${r} would not fit.`,
    };
  },
  (rng) => {
    const [total, size] = [rng.int(50, 110), rng.pick([8, 9, 12])];
    return {
      question: `A library has **${total}** atlases to put away. Each shelf holds **${size}** atlases.\nHow many shelves are needed?`,
      total,
      size,
      box: { suffix: 'shelves' },
      one: 'shelf',
      short: (q, r) => `${q} shelves hold ${size * q} atlases, so ${r} would not fit.`,
    };
  },
  (rng) => {
    const name = someone(rng);
    const [total, size] = [rng.int(20, 70), rng.pick([6, 8])];
    return {
      question: `${name} needs **${total}** bread rolls for a barbecue. The rolls are sold in packs of **${size}**.\nHow many packs must ${name} buy?`,
      total,
      size,
      box: { suffix: 'packs' },
      one: 'pack',
      short: (q, r) => `${q} packs hold only ${size * q} rolls, which is ${r} too few.`,
    };
  },
  (rng) => {
    const [total, size] = [rng.int(30, 100), rng.pick([8, 9, 12])];
    return {
      question: `**${total}** people are waiting for a lift. The lift can carry **${size}** people at a time.\nHow many trips must the lift make to take everyone?`,
      total,
      size,
      box: { suffix: 'trips' },
      one: 'trip',
      short: (q, r) => `${q} trips carry ${size * q} people, so ${r} would still be waiting.`,
    };
  },
];

/** Level 2: only full groups count, so the answer is rounded down. `spare` says why the remainder does not count. */
const ROUND_DOWN: ((rng: Rng) => Sharing & { spare: (r: number) => string })[] = [
  (rng) => {
    const size = rng.pick([6, 10, 12, 15]); // egg boxes come in these sizes
    const total = rng.int(8, 30) * size + rng.int(1, size - 1);
    return {
      question: `Eggs are packed in boxes of **${size}**. A farmer has **${fmt(total)}** eggs.\nHow many **full** boxes can the farmer fill?`,
      total,
      size,
      box: { suffix: 'boxes' },
      spare: (r) => `The ${r} left over cannot fill another box.`,
    };
  },
  (rng) => {
    const size = rng.int(24, 45);
    const total = rng.int(4, 12) * size + rng.int(1, size - 1);
    return {
      question: `A piece of ribbon is **${total} cm** long. Each bow needs **${size} cm** of ribbon.\nHow many bows can be made?`,
      total,
      size,
      box: { suffix: 'bows' },
      spare: (r) => `The ${r} cm left over is too short for another bow.`,
    };
  },
  (rng) => {
    const size = rng.pick([8, 12, 15, 24]);
    const total = rng.int(12, 40) * size + rng.int(1, size - 1);
    return {
      question: `A factory has **${fmt(total)}** pencils to pack. Each pack holds **${size}** pencils.\nHow many full packs can be made?`,
      total,
      size,
      box: { suffix: 'packs' },
      spare: (r) => `The ${r} left over cannot fill another pack.`,
    };
  },
  (rng) => {
    const name = someone(rng);
    const size = rng.int(6, 14);
    const total = rng.int(5, 12) * size + rng.int(1, size - 1);
    return {
      question: `Tickets for a show cost **£${size}** each. ${name} has **£${total}**.\nWhat is the greatest number of tickets ${name} can buy?`,
      total,
      size,
      box: { suffix: 'tickets' },
      spare: (r) => `The £${r} left over is not enough for another ticket.`,
    };
  },
  (rng) => {
    const size = rng.pick([8, 12, 15]);
    const total = rng.int(8, 22) * size + rng.int(1, size - 1);
    return {
      question: `A florist has **${total}** roses and puts **${size}** roses in every bunch.\nHow many bunches can the florist make?`,
      total,
      size,
      box: { suffix: 'bunches' },
      spare: (r) => `The ${r} left over cannot make another bunch.`,
    };
  },
  (rng) => {
    const size = rng.pick([6, 7, 8, 9, 11]);
    const total = rng.int(10, 24) * size + rng.int(1, size - 1);
    return {
      question: `**${total}** children are put into teams of **${size}** for sports day.\nHow many full teams can be made?`,
      total,
      size,
      box: { suffix: 'teams' },
      spare: (r) => `The ${r} left over cannot make another full team.`,
    };
  },
  (rng) => {
    const total = rng.int(8, 28) * 7 + rng.int(1, 6);
    return {
      question: `How many complete weeks are there in **${total}** days?`,
      total,
      size: 7,
      box: { suffix: 'weeks' },
      spare: (r) => `There are 7 days in a week, so the ${r} left over cannot make another complete week.`,
    };
  },
  (rng) => {
    const name = someone(rng);
    const size = rng.pick([12, 16, 18, 24]);
    const total = rng.int(7, 20) * size + rng.int(1, size - 1);
    return {
      question: `${name} has **${total}** stickers. Each page of a sticker album has spaces for **${size}** stickers.\nHow many pages can ${name} fill completely?`,
      total,
      size,
      box: { suffix: 'pages' },
      spare: (r) => `The ${r} left over cannot fill another page.`,
    };
  },
  (rng) => {
    const name = someone(rng);
    const size = rng.int(6, 9);
    const total = rng.int(12, 30) * size + rng.int(1, size - 1);
    return {
      question: `${name} has **${total}** counters and puts them into groups of **${size}**.\nWhat is the greatest number of groups of ${size} that ${name} can make?`,
      total,
      size,
      box: { suffix: 'groups' },
      spare: (r) => `The ${r} left over cannot make another group of ${size}.`,
    };
  },
];

/** Level 3: the answer is what is left over. `groups` says what the division finds. */
const LEFT_OVER: ((rng: Rng) => Sharing & { groups: string })[] = [
  (rng) => {
    const size = rng.int(12, 35);
    const total = rng.int(5, 16) * size + rng.int(1, size - 1);
    return {
      question: `A ribbon is **${total} cm** long. It is cut into as many pieces **${size} cm** long as possible.\nHow much ribbon is left over?`,
      total,
      size,
      box: { suffix: 'cm' },
      groups: 'how many pieces can be cut',
    };
  },
  (rng) => {
    const size = rng.pick([6, 10, 12, 15]);
    const total = rng.int(9, 30) * size + rng.int(1, size - 1);
    return {
      question: `A farmer has **${fmt(total)}** eggs and packs them in boxes of **${size}**, filling as many boxes as possible.\nHow many eggs are left over?`,
      total,
      size,
      box: { suffix: 'eggs' },
      groups: 'how many boxes can be filled',
    };
  },
  (rng) => {
    const size = rng.pick([6, 7, 8, 9, 11]);
    const total = rng.int(10, 24) * size + rng.int(2, size - 1);
    return {
      question: `**${total}** children get into teams of **${size}**. As many full teams as possible are made.\nHow many children are not in a team?`,
      total,
      size,
      box: { suffix: 'children' },
      groups: 'how many teams can be made',
    };
  },
  (rng) => {
    const name = someone(rng);
    const size = rng.pick([8, 12, 14, 15, 16]);
    const total = rng.int(8, 20) * size + rng.int(1, size - 1);
    return {
      question: `${name} has **${total}** sweets and puts **${size}** sweets into each party bag, filling as many bags as possible.\nHow many sweets are left over?`,
      total,
      size,
      box: { suffix: 'sweets' },
      groups: 'how many party bags can be filled',
    };
  },
  (rng) => {
    const size = rng.pick([16, 18, 24, 25, 32]);
    const total = rng.int(8, 20) * size + rng.int(1, size - 1);
    return {
      question: `A gardener plants **${total}** bulbs in rows of **${size}**, making as many full rows as possible.\nHow many bulbs are left over?`,
      total,
      size,
      box: { suffix: 'bulbs' },
      groups: 'how many rows can be planted',
    };
  },
  (rng) => {
    const name = someone(rng);
    const size = rng.int(6, 14);
    const total = rng.int(5, 12) * size + rng.int(1, size - 1);
    return {
      question: `${name} has **£${total}** and buys as many cinema tickets as possible. Each ticket costs **£${size}**.\nHow much money does ${name} have left?`,
      total,
      size,
      box: POUNDS,
      groups: 'how many tickets can be bought',
    };
  },
  (rng) => {
    const name = someone(rng);
    const total = rng.int(12, 40) * 7 + rng.int(1, 6);
    return {
      question: `There are **${total}** days until ${name}'s birthday. That is some whole weeks and some extra days.\nHow many extra days are there?`,
      total,
      size: 7,
      box: { suffix: 'days' },
      groups: 'how many whole weeks (7 days each) there are',
    };
  },
  (rng) => {
    const name = someone(rng);
    const size = rng.int(6, 9);
    const total = rng.int(12, 30) * size + rng.int(1, size - 1);
    return {
      question: `${name} has **${total}** counters and divides them into groups of **${size}**.\nHow many counters are left over?`,
      total,
      size,
      box: { suffix: 'counters' },
      groups: 'how many groups can be made',
    };
  },
  (rng) => {
    const size = rng.pick([45, 60, 75, 90]);
    const total = rng.int(5, 12) * size + rng.int(2, size / 5 - 1) * 5;
    return {
      question: `A path is **${total} cm** long. Paving slabs **${size} cm** long are laid end to end along it, as many as will fit.\nHow many centimetres of the path are left without a slab?`,
      total,
      size,
      box: { suffix: 'cm' },
      groups: 'how many slabs fit',
    };
  },
];

export const remainders: ReasoningType = {
  id: 'r-remainders',
  label: 'Division with remainders',
  topic: 'mul-div',
  generate(rng, d) {
    return retry(() => {
      if (d === 1) {
        // Groups a school really uses: a minibus seats 12 to 16, a tent sleeps 4 or 6, a table seats 6 or 8.
        const s = rng.pick(ROUND_UP)(rng);
        const { q, r, line } = divided(s);
        if (r === 0 || q < 2) return undefined;
        return { ...asked(s.question, s.box, q + 1, line, s.short(q, r), `One more ${s.one} is needed: ${q} + 1 = **${q + 1}** ${s.box.suffix}.`), plan: { kind: 'groups' as const, total: s.total, size: s.size } };
      }
      if (d === 2) {
        const s = rng.pick(ROUND_DOWN)(rng);
        const { q, line } = divided(s);
        return { ...asked(s.question, s.box, q, line, s.spare(s.total % s.size), `So the answer is **${q}** ${s.box.suffix}.`), plan: { kind: 'groups' as const, total: s.total, size: s.size } };
      }
      const s = rng.pick(LEFT_OVER)(rng);
      const { q, r } = divided(s);
      if (s.total > 500 || r < 2) return undefined;
      return { ...asked(
        s.question,
        s.box,
        r,
        `Divide to see ${s.groups}: ${fmt(s.total)} ÷ ${s.size} = ${q} remainder ${r}.`,
        `Check: ${s.size} × ${q} = ${fmt(s.size * q)}, and ${fmt(s.total)} − ${fmt(s.size * q)} = ${r}.`,
        `The remainder is what is left over: **${s.box.prefix ?? ''}${r}**${s.box.suffix ? ` ${s.box.suffix}` : ''}.`,
      ), plan: { kind: 'groups' as const, total: s.total, size: s.size } };
    });
  },
};

// ---- Multi-step problems ----

/** Level 1: two steps with small numbers. */
const STEPS_ONE: Story[] = [
  (rng) => {
    const [boxes, per] = [rng.int(4, 9), rng.pick([10, 12, 15, 20, 24, 25, 30])];
    const given = rng.int(20, boxes * per - 10);
    return asked(
      `A school buys **${boxes}** boxes of pencils. Each box holds **${per}** pencils.\nThe school gives out **${given}** pencils. How many pencils are left?`,
      { suffix: 'pencils' },
      boxes * per - given,
      `${boxes} × ${per} = ${boxes * per} pencils altogether.`,
      `${boxes * per} − ${given} = **${boxes * per - given}** pencils left.`,
    );
  },
  (rng) => {
    const [trays, per] = [rng.int(5, 9), rng.pick([6, 8, 9, 12])];
    const sold = rng.int(15, trays * per - 5);
    return asked(
      `A baker makes **${trays}** trays of buns with **${per}** buns on each tray. By lunchtime **${sold}** buns have been sold.\nHow many buns are left?`,
      { suffix: 'buns' },
      trays * per - sold,
      `${trays} × ${per} = ${trays * per} buns were made.`,
      `${trays * per} − ${sold} = **${trays * per - sold}** buns left.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [n, blue, red] = [rng.int(4, 9), rng.int(8, 16), rng.int(5, 12)];
    if (blue === red) return undefined;
    return asked(
      `${name} makes **${n}** necklaces. Each necklace has **${blue}** blue beads and **${red}** red beads.\nHow many beads does ${name} use altogether?`,
      { suffix: 'beads' },
      n * (blue + red),
      `One necklace has ${blue} + ${red} = ${blue + red} beads.`,
      `${n} necklaces: ${n} × ${blue + red} = **${n * (blue + red)}** beads.`,
    );
  },
  (rng) => {
    const [boxes, per] = [rng.int(3, 8), rng.pick([12, 24, 36, 48])];
    const extra = rng.int(5, per - 1);
    return asked(
      `Cans of beans are packed in boxes of **${per}**. A shop has **${boxes}** full boxes and **${extra}** more cans on a shelf.\nHow many cans of beans does the shop have?`,
      { suffix: 'cans' },
      boxes * per + extra,
      `In the boxes: ${boxes} × ${per} = ${boxes * per} cans.`,
      `Add the cans on the shelf: ${boxes * per} + ${extra} = **${boxes * per + extra}** cans.`,
    );
  },
  (rng) => {
    const [a, b] = twoNames(rng);
    const [packs, per] = [rng.int(3, 8), rng.pick([12, 15, 16, 18, 20, 25])];
    const other = rng.int(20, packs * per - 6);
    return asked(
      `${a} has **${packs}** packets of stickers with **${per}** stickers in each packet. ${b} has **${other}** stickers.\nHow many more stickers does ${a} have than ${b}?`,
      { suffix: 'stickers' },
      packs * per - other,
      `${a} has ${packs} × ${per} = ${packs * per} stickers.`,
      `The difference: ${packs * per} − ${other} = **${packs * per - other}** stickers.`,
    );
  },
  (rng) => {
    const [coaches, seats] = [rng.int(2, 5), rng.pick([48, 49, 52, 53, 57])];
    const empty = rng.int(3, 20);
    return asked(
      `**${coaches}** coaches take people on a school trip. Each coach has **${seats}** seats. In total **${empty}** seats are empty.\nHow many people are on the coaches?`,
      { suffix: 'people' },
      coaches * seats - empty,
      `${coaches} × ${seats} = ${coaches * seats} seats altogether.`,
      `Take away the empty seats: ${coaches * seats} − ${empty} = **${coaches * seats - empty}** people.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [per, days] = [rng.int(12, 25), rng.int(5, 9)];
    const pages = rng.int(18, 40) * 10;
    if (per * days > pages - 10) return undefined;
    return asked(
      `A book has **${pages}** pages. ${name} reads **${per}** pages every day for **${days}** days.\nHow many pages does ${name} still have to read?`,
      { suffix: 'pages' },
      pages - per * days,
      `Pages read: ${days} × ${per} = ${per * days}.`,
      `Pages left: ${pages} − ${per * days} = **${pages - per * days}**.`,
    );
  },
  (rng) => {
    const [rows, per] = [rng.int(6, 9), rng.int(12, 18)];
    const extra = rng.int(15, 45);
    return asked(
      `There are **${rows}** rows of chairs in a hall with **${per}** chairs in each row. The caretaker brings in **${extra}** more chairs.\nHow many chairs are in the hall now?`,
      { suffix: 'chairs' },
      rows * per + extra,
      `In the rows: ${rows} × ${per} = ${rows * per} chairs.`,
      `Add the extra chairs: ${rows * per} + ${extra} = **${rows * per + extra}** chairs.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [per, weeks] = [rng.int(12, 24), rng.int(4, 9)];
    const given = rng.int(10, per * weeks - 15);
    return asked(
      `${name} collects **${per}** football cards every week for **${weeks}** weeks and then gives **${given}** cards to a friend.\nHow many cards does ${name} have now?`,
      { suffix: 'cards' },
      per * weeks - given,
      `Cards collected: ${weeks} × ${per} = ${per * weeks}.`,
      `Take away the cards given to a friend: ${per * weeks} − ${given} = **${per * weeks - given}** cards.`,
    );
  },
  (rng) => {
    const per = rng.int(18, 45);
    const sold = rng.int(40, per * 7 - 12);
    return asked(
      `A farmer collects **${per}** eggs every day for one week and sells **${sold}** of them.\nHow many of the eggs are left?`,
      { suffix: 'eggs' },
      per * 7 - sold,
      `There are 7 days in a week: 7 × ${per} = ${per * 7} eggs collected.`,
      `${per * 7} − ${sold} = **${per * 7 - sold}** eggs left.`,
    );
  },
];

/** Level 2: two steps with bigger numbers (long multiplication, then another step). */
const STEPS_TWO: Story[] = [
  (rng) => {
    const [rows, seats] = [rng.int(12, 28), rng.int(14, 32)];
    const taken = rng.int(Math.floor(rows * seats * 0.5), rows * seats - 20);
    return asked(
      `A cinema has **${rows}** rows with **${seats}** seats in each row.\n**${fmt(taken)}** seats are taken. How many seats are empty?`,
      { suffix: 'seats' },
      rows * seats - taken,
      `${rows} × ${seats} = ${fmt(rows * seats)} seats altogether.`,
      `${fmt(rows * seats)} − ${fmt(taken)} = **${fmt(rows * seats - taken)}** empty seats.`,
    );
  },
  (rng) => {
    const [boxes, per] = [rng.int(12, 36), rng.pick([25, 40, 45, 50, 60])];
    const given = rng.int(Math.floor(boxes * per * 0.4), boxes * per - 30);
    return asked(
      `A school orders **${boxes}** boxes of exercise books. Each box holds **${per}** books. The teachers give out **${fmt(given)}** books in September.\nHow many books are left?`,
      { suffix: 'books' },
      boxes * per - given,
      `${boxes} × ${per} = ${fmt(boxes * per)} books were ordered.`,
      `${fmt(boxes * per)} − ${fmt(given)} = **${fmt(boxes * per - given)}** books left.`,
    );
  },
  (rng) => {
    const [carriages, seats] = [rng.int(6, 12), rng.int(58, 88)];
    const on = rng.int(Math.floor(carriages * seats * 0.5), carriages * seats - 15);
    return asked(
      `A train has **${carriages}** carriages with **${seats}** seats in each carriage. **${fmt(on)}** passengers are sitting down.\nHow many seats are empty?`,
      { suffix: 'seats' },
      carriages * seats - on,
      `${carriages} × ${seats} = ${fmt(carriages * seats)} seats on the train.`,
      `${fmt(carriages * seats)} − ${fmt(on)} = **${fmt(carriages * seats - on)}** empty seats.`,
    );
  },
  (rng) => {
    const [a, pa, b, pb] = [rng.int(12, 25), rng.pick([24, 36, 48]), rng.int(11, 19), rng.pick([18, 30, 32])];
    return asked(
      `A farmer packs **${a}** crates of apples with **${pa}** apples in each crate, and **${b}** crates of pears with **${pb}** pears in each crate.\nHow many pieces of fruit are packed altogether?`,
      { suffix: 'pieces' },
      a * pa + b * pb,
      `Apples: ${a} × ${pa} = ${fmt(a * pa)}.`,
      `Pears: ${b} × ${pb} = ${fmt(b * pb)}.`,
      `Altogether: ${fmt(a * pa)} + ${fmt(b * pb)} = **${fmt(a * pa + b * pb)}** pieces of fruit.`,
    );
  },
  (rng) => {
    const [children, laps, adults, more] = [rng.int(24, 60), rng.int(12, 18), rng.int(11, 19), rng.int(21, 35)];
    return asked(
      `In a sponsored walk, **${children}** children each walk **${laps}** laps of the field and **${adults}** adults each walk **${more}** laps.\nHow many laps do they walk altogether?`,
      { suffix: 'laps' },
      children * laps + adults * more,
      `Children: ${children} × ${laps} = ${fmt(children * laps)} laps.`,
      `Adults: ${adults} × ${more} = ${fmt(adults * more)} laps.`,
      `Altogether: ${fmt(children * laps)} + ${fmt(adults * more)} = **${fmt(children * laps + adults * more)}** laps.`,
    );
  },
  (rng) => {
    const [speed, hours] = [rng.pick([85, 90, 95, 105, 110]), rng.int(2, 4)];
    const [city, far] = rng.pick<[string, number]>([
      ['Paris', 780],
      ['Lyon', 690],
      ['Bordeaux', 750],
      ['Marseille', 790],
    ]);
    const sign = rng.int(speed * hours + 20, far);
    return asked(
      `A road sign in France says **${city} ${sign} km**. After passing the sign, a family drives **${speed} km** every hour for **${hours}** hours.\nHow far from ${city} is the family now?`,
      { suffix: 'km' },
      sign - speed * hours,
      `Distance driven: ${hours} × ${speed} = ${speed * hours} km.`,
      `Distance still to go: ${sign} − ${speed * hours} = **${sign - speed * hours}** km.`,
    );
  },
  (rng) => {
    const [rate, crate, minutes] = [rng.pick([24, 36, 48, 60, 72]), rng.pick([6, 8, 12]), rng.int(15, 45)];
    if ((rate * minutes) % crate !== 0) return undefined;
    return asked(
      `A machine fills **${rate}** bottles every minute. The bottles are packed in crates of **${crate}**.\nHow many crates are filled in **${minutes}** minutes?`,
      { suffix: 'crates' },
      (rate * minutes) / crate,
      `Bottles filled: ${rate} × ${minutes} = ${fmt(rate * minutes)}.`,
      `Crates: ${fmt(rate * minutes)} ÷ ${crate} = **${fmt((rate * minutes) / crate)}**.`,
    );
  },
  (rng) => {
    const [blocks, per] = [rng.int(18, 36), rng.pick([125, 150, 225, 250])];
    const sold = rng.int(Math.floor(blocks * per * 0.6), blocks * per - 50);
    return asked(
      `A stadium has **${blocks}** blocks of seats with **${per}** seats in each block. **${fmt(sold)}** tickets have been sold for a match.\nHow many tickets are still left?`,
      { suffix: 'tickets' },
      blocks * per - sold,
      `${blocks} × ${per} = ${fmt(blocks * per)} seats, so that many tickets.`,
      `${fmt(blocks * per)} − ${fmt(sold)} = **${fmt(blocks * per - sold)}** tickets left.`,
    );
  },
  (rng) => {
    const [per, weeks] = [rng.int(26, 48), rng.int(3, 8)];
    return asked(
      `A shop delivers **${per}** newspapers every day, seven days a week.\nHow many newspapers does the shop deliver in **${weeks}** weeks?`,
      { suffix: 'newspapers' },
      per * 7 * weeks,
      `In one week: ${per} × 7 = ${per * 7} newspapers.`,
      `In ${weeks} weeks: ${per * 7} × ${weeks} = **${fmt(per * 7 * weeks)}** newspapers.`,
    );
  },
];

/** Level 3: three steps, or two divisions one after the other. */
const STEPS_THREE: Story[] = [
  (rng) => {
    const [perBag, bagsPerBox, boxes] = [rng.pick([4, 5, 6, 8]), rng.pick([6, 8, 10, 12]), rng.int(12, 40)];
    const rolls = perBag * bagsPerBox * boxes;
    return guided(
      `Draw a box containing ${bagsPerBox} bags.`,
      `Each bag has ${perBag} rolls. Multiply to find rolls in one box.`,
      `Divide ${fmt(rolls)} by the rolls per box. Check by multiplying back.`,
      asked(
        `A bakery makes **${fmt(rolls)}** bread rolls. It packs **${perBag}** rolls in a bag and **${bagsPerBox}** bags in a box.\nHow many boxes can it fill?`,
        { suffix: 'boxes' },
        boxes,
        `Bags: ${fmt(rolls)} ÷ ${perBag} = ${fmt(rolls / perBag)}.`,
        `Boxes: ${fmt(rolls / perBag)} ÷ ${bagsPerBox} = **${boxes}**.`,
        `Check: one box holds ${perBag} × ${bagsPerBox} = ${perBag * bagsPerBox} rolls, and ${boxes} × ${perBag * bagsPerBox} = ${fmt(rolls)}.`,
      ),
    );
  },
  (rng) => {
    const [pack, carton, cartons] = [rng.pick([10, 12]), rng.pick([20, 24, 25]), rng.int(8, 30)];
    const pencils = pack * carton * cartons;
    return guided(
      `Draw one carton with ${carton} packs.`,
      `Each pack holds ${pack} pencils. Find the capacity of a full carton.`,
      `Divide ${fmt(pencils)} by that capacity. Check that every pencil is packed.`,
      asked(
        `A factory makes **${fmt(pencils)}** pencils in an hour. The pencils are put in packs of **${pack}** and the packs are put in cartons of **${carton}**.\nHow many cartons are filled in an hour?`,
        { suffix: 'cartons' },
        cartons,
        `Packs: ${fmt(pencils)} ÷ ${pack} = ${fmt(pencils / pack)}.`,
        `Cartons: ${fmt(pencils / pack)} ÷ ${carton} = **${cartons}**.`,
        `Check: one carton holds ${pack} × ${carton} = ${pack * carton} pencils, and ${cartons} × ${pack * carton} = ${fmt(pencils)}.`,
      ),
    );
  },
  (rng) => {
    const name = someone(rng);
    const [n, blue, red] = [rng.int(12, 24), rng.int(8, 15), rng.int(5, 12)];
    const have = rng.int(30, 60) * 10;
    const used = n * (blue + red);
    if (blue === red || used > have - 5) return undefined;
    return guided(
      `Sketch one bracelet with both colours.`,
      `Add ${blue} and ${red}. Multiply that bead count by ${n} bracelets.`,
      `Subtract the beads used from ${have}. Add back to check.`,
      asked(
        `${name} has **${have}** beads. ${name} makes **${n}** bracelets, each with **${blue}** blue beads and **${red}** red beads.\nHow many beads are left over?`,
        { suffix: 'beads' },
        have - used,
        `One bracelet uses ${blue} + ${red} = ${blue + red} beads.`,
        `${n} bracelets use ${n} × ${blue + red} = ${used} beads.`,
        `Left over: ${have} − ${used} = **${have - used}** beads.`,
      ),
    );
  },
  (rng) => {
    const [boxes, per, daily, weeks] = [rng.int(25, 45), rng.pick([24, 36, 48]), rng.int(12, 28), rng.pick([2, 3])];
    const sold = daily * 7 * weeks;
    if (sold > boxes * per - 10) return undefined;
    return guided(
      `Separate the stock at the start from the tins sold.`,
      `Find ${boxes} × ${per} tins. Convert ${weeks} weeks to days, then multiply the days by ${daily}.`,
      `Take total sales from the starting stock. Check that the sales cover every day.`,
      asked(
        `A shop has **${boxes}** boxes of cat food with **${per}** tins in each box. It sells **${daily}** tins every day for **${weeks}** weeks.\nHow many tins are left?`,
        { suffix: 'tins' },
        boxes * per - sold,
        `Tins at the start: ${boxes} × ${per} = ${fmt(boxes * per)}.`,
        `${weeks} weeks is ${weeks} × 7 = ${weeks * 7} days, so ${weeks * 7} × ${daily} = ${sold} tins are sold.`,
        `Tins left: ${fmt(boxes * per)} − ${sold} = **${fmt(boxes * per - sold)}**.`,
      ),
    );
  },
  (rng) => {
    const [a, b] = twoNames(rng);
    const [x, k, albums] = [rng.int(24, 72), rng.pick([2, 3, 4]), rng.pick([4, 6, 8])];
    if ((x * (k + 1)) % albums !== 0) return undefined;
    return guided(
      `Draw one bar for ${a} and ${k} matching bars for ${b}.`,
      `Find ${b}’s share using ${k} × ${x}. Add ${a}’s ${x} stickers as well.`,
      `Divide the combined total by ${albums}. Check that all albums have equal shares.`,
      asked(
        `${a} has **${x}** stickers. ${b} has **${k}** times as many stickers as ${a}. They put all their stickers together and share them equally between **${albums}** albums.\nHow many stickers go in each album?`,
        { suffix: 'stickers' },
        (x * (k + 1)) / albums,
        `${b} has ${k} × ${x} = ${k * x} stickers.`,
        `Together: ${x} + ${k * x} = ${x * (k + 1)} stickers.`,
        `Each album: ${x * (k + 1)} ÷ ${albums} = **${(x * (k + 1)) / albums}** stickers.`,
      ),
    );
  },
  (rng) => {
    const [rows, per, front] = [rng.int(18, 30), rng.int(16, 28), rng.int(2, 5)];
    const others = (rows - front) * per;
    const sold = rng.int(Math.floor(others * 0.5), others - 6);
    return guided(
      `Separate the choir rows from the audience rows.`,
      `Take ${front} away from ${rows}. Multiply the remaining rows by ${per} seats each.`,
      `Subtract the ${sold} sold seats from audience capacity only.`,
      asked(
        `A hall has **${rows}** rows of **${per}** seats. The front **${front}** rows are kept for the choir. **${sold}** tickets are sold for the other seats.\nHow many of the other seats are still empty?`,
        { suffix: 'seats' },
        others - sold,
        `Rows for the audience: ${rows} − ${front} = ${rows - front}.`,
        `Seats in those rows: ${rows - front} × ${per} = ${others}.`,
        `Still empty: ${others} − ${sold} = **${others - sold}** seats.`,
      ),
    );
  },
  (rng) => {
    const name = someone(rng);
    const [laps, days] = [rng.int(6, 12), rng.int(3, 5)];
    const total = laps * 400 * days;
    const target = Math.ceil(total / 5000) * 5000;
    if (target === total) return undefined;
    return guided(
      `Sketch one day with ${laps} laps.`,
      `Multiply ${laps} by 400 metres. Repeat that distance for ${days} days.`,
      `Subtract the distance already run from ${fmt(target)} m. Check your units.`,
      asked(
        `${name} runs **${laps}** laps of a **400 m** track on each of **${days}** days. ${name}'s target is to run **${fmt(target)} m** altogether.\nHow many more metres does ${name} need to run?`,
        { suffix: 'm' },
        target - total,
        `Each day: ${laps} × 400 = ${fmt(laps * 400)} m.`,
        `In ${days} days: ${fmt(laps * 400)} × ${days} = ${fmt(total)} m.`,
        `Still to run: ${fmt(target)} − ${fmt(total)} = **${fmt(target - total)}** m.`,
      ),
    );
  },
  (rng) => {
    const [boxes, per, bathroom] = [rng.int(12, 24), rng.pick([20, 25, 30]), rng.int(45, 95)];
    if (3 * bathroom > boxes * per - 5) return undefined;
    return guided(
      `Sketch the tiles bought and two piles for the rooms.`,
      `Find ${boxes} × ${per} tiles. For the kitchen use 2 × ${bathroom}. Combine both rooms using ${bathroom} + the kitchen count.`,
      `Subtract the combined amount used from the number bought. Remember the bathroom as well as the kitchen.`,
      asked(
        `A builder buys **${boxes}** boxes of tiles with **${per}** tiles in each box. The builder uses **${bathroom}** tiles in a bathroom and twice as many in a kitchen.\nHow many tiles are left?`,
        { suffix: 'tiles' },
        boxes * per - 3 * bathroom,
        `Tiles bought: ${boxes} × ${per} = ${boxes * per}.`,
        `Kitchen: 2 × ${bathroom} = ${2 * bathroom} tiles, so ${bathroom} + ${2 * bathroom} = ${3 * bathroom} tiles are used.`,
        `Tiles left: ${boxes * per} − ${3 * bathroom} = **${boxes * per - 3 * bathroom}**.`,
      ),
    );
  },
];

export const multiStep: ReasoningType = {
  id: 'r-multistep',
  label: 'Multi-step problems',
  topic: 'mul-div',
  generate: (rng, d) => tell(rng, d === 1 ? STEPS_ONE : d === 2 ? STEPS_TWO : STEPS_THREE),
};

// ---- Working backwards ----

type Op = '+' | '−' | '×' | '÷';
type Move = [Op, number];
const INVERSE: Record<Op, Op> = { '+': '−', '−': '+', '×': '÷', '÷': '×' };
const work = (op: Op, v: number, by: number) => (op === '+' ? v + by : op === '−' ? v - by : op === '×' ? v * by : v / by);

/** "multiplying by 4", "halving". */
const doing = ([op, by]: Move) =>
  by === 2 && op === '÷' ? 'halving' : by === 2 && op === '×' ? 'doubling' : `${{ '+': 'adding', '−': 'subtracting', '×': 'multiplying by', '÷': 'dividing by' }[op]} ${by}`;
/** The opposite, as an instruction: "divide by 4", "double". */
const undo = ([op, by]: Move) =>
  by === 2 && op === '÷' ? 'double' : by === 2 && op === '×' ? 'halve' : `${{ '+': 'subtract', '−': 'add', '×': 'divide by', '÷': 'multiply by' }[op]} ${by}`;

/** What happens to a number, as a sentence part: "multiplies it by **4**", then "adds **7**". */
const first = ([op, by]: Move, it = 'it') =>
  by === 2 && op === '÷'
    ? `halves ${it}`
    : by === 2 && op === '×'
      ? `doubles ${it}`
      : { '+': `adds **${by}** to ${it}`, '−': `subtracts **${by}** from ${it}`, '×': `multiplies ${it} by **${by}**`, '÷': `divides ${it} by **${by}**` }[op];
const next = ([op, by]: Move) =>
  by === 2 && op === '÷'
    ? 'halves the result'
    : by === 2 && op === '×'
      ? 'doubles the result'
      : { '+': `adds **${by}**`, '−': `subtracts **${by}**`, '×': `multiplies the result by **${by}**`, '÷': `divides the result by **${by}**` }[op];
/** "multiplies it by 4, adds 7 and then halves the result" */
const sentence = (moves: Move[], it = 'it') => {
  const parts = moves.map((m, i) => (i === 0 ? first(m, it) : next(m)));
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and then ${parts[parts.length - 1]}`;
};

/** The numbers a start number passes through. */
const journey = (start: number, moves: Move[]) => moves.reduce((values, [op, by]) => [...values, work(op, values[values.length - 1], by)], [start]);

/** The worked solution of a "think of a number" chain: each step undone, last one first, then a check. */
function backwards(start: number, moves: Move[]): string[] {
  const values = journey(start, moves);
  const lines = ['Work backwards from the answer, doing the opposite (inverse) of each step.'];
  for (let i = moves.length - 1; i >= 0; i--) {
    const [op, by] = moves[i];
    const lead = moves.length === 1 ? 'The opposite of' : i === moves.length - 1 ? 'The last step was' : 'Before that came';
    const join = moves.length === 1 ? ` is to ${undo(moves[i])}` : `, so ${undo(moves[i])}`;
    const result = i === 0 ? `**${fmt(values[0])}**` : fmt(values[i]);
    lines.push(`${lead} ${doing(moves[i])}${join}: ${fmt(values[i + 1])} ${INVERSE[op]} ${by} = ${result}.`);
  }
  lines.push(`Check: ${moves.map(([op, by], i) => `${fmt(values[i])} ${op} ${by} = ${fmt(values[i + 1])}`).join(', then ')}.`);
  return lines;
}

/** A start number and steps that keep every value a whole number above zero. */
type Chain = (rng: Rng) => { start: number; moves: Move[] } | undefined;

const ONE_MOVE: Chain[] = [
  (rng) => ({ start: rng.int(12, 48), moves: [['×', rng.int(3, 9)]] }),
  (rng) => {
    const k = rng.int(3, 9);
    return { start: rng.int(12, 45) * k, moves: [['÷', k]] };
  },
  (rng) => ({ start: rng.int(25, 90), moves: [['+', rng.int(18, 65)]] }),
  (rng) => {
    const start = rng.int(40, 120);
    return { start, moves: [['−', rng.int(15, start - 10)]] };
  },
];

const TWO_MOVES: Chain[] = [
  (rng) => ({ start: rng.int(6, 25), moves: [['×', rng.int(3, 9)], ['+', rng.int(5, 40)]] }),
  (rng) => {
    const [start, k] = [rng.int(6, 25), rng.int(3, 9)];
    return { start, moves: [['×', k], ['−', rng.int(5, Math.min(40, start * k - 5))]] };
  },
  (rng) => ({ start: rng.int(6, 30), moves: [['+', rng.int(4, 20)], ['×', rng.int(3, 8)]] }),
  (rng) => {
    const start = rng.int(15, 40);
    return { start, moves: [['−', rng.int(4, start - 5)], ['×', rng.int(3, 8)]] };
  },
];

const HARDER_MOVES: Chain[] = [
  (rng) => {
    const [result, s] = [rng.int(6, 40), rng.int(4, 20)];
    return { start: (result + s) * 2, moves: [['÷', 2], ['−', s]] };
  },
  (rng) => {
    const k = rng.int(3, 8);
    return { start: rng.int(6, 20) * k, moves: [['÷', k], ['+', rng.int(8, 40)]] };
  },
  (rng) => {
    const [q, k, s] = [rng.int(6, 20), rng.int(2, 6), rng.int(8, 30)];
    return { start: q * k + s, moves: [['−', s], ['÷', k]] };
  },
  (rng) => {
    const [q, k, a] = [rng.int(8, 20), rng.int(3, 6), rng.int(5, 25)];
    return q * k - a > 5 ? { start: q * k - a, moves: [['+', a], ['÷', k]] } : undefined;
  },
  (rng) => {
    const [start, a, k] = [rng.int(5, 15), rng.int(3, 12), rng.int(3, 6)];
    return { start, moves: [['+', a], ['×', k], ['−', rng.int(5, Math.min(30, (start + a) * k - 5))]] };
  },
  (rng) => {
    const [half, k, a] = [rng.int(12, 40), rng.int(3, 6), rng.int(3, 15)];
    return (2 * half - a) % k === 0 && 2 * half - a > k * 3 ? { start: (2 * half - a) / k, moves: [['×', k], ['+', a], ['÷', 2]] } : undefined;
  },
];

/** "Think of a number" and number-machine stories for any chain of steps. */
function numberStories(chains: Chain[]): Story[] {
  return [
    (rng) => {
      const chain = rng.pick(chains)(rng);
      if (!chain) return undefined;
      const name = someone(rng);
      const out = journey(chain.start, chain.moves).pop()!;
      const question =
        chain.moves.length === 1
          ? `${name} thinks of a number and ${sentence(chain.moves)}. The answer is **${fmt(out)}**.\nWhat number did ${name} think of?`
          : `${name} thinks of a number. ${name} ${sentence(chain.moves)}. The answer is **${fmt(out)}**.\nWhat number did ${name} think of?`;
      return {
        ...asked(question, {}, chain.start, ...backwards(chain.start, chain.moves)),
        plan: { kind: 'chain' as const, output: fmt(out), reverse: [...chain.moves].reverse().map(undo), lastAction: doing(chain.moves.at(-1)!) },
      };
    },
    (rng) => {
      const chain = rng.pick(chains)(rng);
      if (!chain) return undefined;
      const out = journey(chain.start, chain.moves).pop()!;
      const question =
        chain.moves.length === 1
          ? `A number machine ${sentence(chain.moves, 'every number')}. The number **${fmt(out)}** comes out.\nWhat number went in?`
          : `A number goes into a number machine. The machine ${sentence(chain.moves, 'the number')}. The number **${fmt(out)}** comes out.\nWhat number went in?`;
      return {
        ...asked(question, {}, chain.start, ...backwards(chain.start, chain.moves)),
        plan: { kind: 'chain' as const, output: fmt(out), reverse: [...chain.moves].reverse().map(undo), lastAction: doing(chain.moves.at(-1)!) },
      };
    },
  ];
}

const BACK_ONE = 'Work backwards: do the opposite (inverse) of what happened.';
const BACK_MANY = 'Work backwards from the end, undoing one step at a time.';

/** Level 1: one step to undo. */
const INVERSE_ONE: Story[] = [
  ...numberStories(ONE_MOVE),
  (rng) => {
    const name = someone(rng);
    const [given, left] = [rng.int(12, 48), rng.int(15, 70)];
    const thing = rng.pick(['stickers', 'marbles', 'football cards', 'beads']);
    return asked(
      `${name} had some ${thing} and gave **${given}** of them away. Now ${name} has **${left}** ${thing}.\nHow many ${thing} did ${name} have at the start?`,
      { suffix: thing },
      given + left,
      BACK_ONE,
      `Giving away is subtracting, so add them back: ${left} + ${given} = **${given + left}** ${thing}.`,
      `Check: ${given + left} − ${given} = ${left}.`,
    );
  },
  (rng) => {
    const [on, before] = [rng.int(8, 25), rng.int(12, 40)];
    const [where, there, who, came] = rng.pick([
      ['on a bus', 'on the bus', 'people', 'got on'],
      ['on a train', 'on the train', 'passengers', 'got on'],
      ['in a swimming pool', 'in the pool', 'swimmers', 'got in'],
      ['in a playground', 'in the playground', 'children', 'arrived'],
    ]);
    return asked(
      `There were some ${who} ${where}. Then **${on}** more ${who} ${came}. Now there are **${before + on}** ${who} ${there}.\nHow many ${who} were ${there} at the start?`,
      { suffix: who },
      before,
      BACK_ONE,
      `More ${who} arriving is adding, so subtract them: ${before + on} − ${on} = **${before}** ${who}.`,
      `Check: ${before} + ${on} = ${before + on}.`,
    );
  },
  (rng) => {
    const [k, each] = [rng.int(4, 9), rng.int(12, 28)];
    const [thing, places] = rng.pick([
      ['biscuits', 'plates'],
      ['strawberries', 'bowls'],
      ['pencils', 'pots'],
      ['seeds', 'trays'],
    ]);
    return asked(
      `Some ${thing} are shared equally between **${k}** ${places}. Each of the ${places} gets **${each}** ${thing}.\nHow many ${thing} were shared out?`,
      { suffix: thing },
      k * each,
      BACK_ONE,
      `Sharing between ${k} is dividing by ${k}, so multiply: ${each} × ${k} = **${k * each}** ${thing}.`,
      `Check: ${k * each} ÷ ${k} = ${each}.`,
    );
  },
  (rng) => {
    const thing = rng.pick(['coat', 'bike', 'tent', 'guitar', 'scooter', 'suitcase']);
    const [off, sale] = [rng.int(8, 35), rng.int(24, 95)];
    return asked(
      `The price of a ${thing} is reduced by **£${off}** in a sale. The sale price is **£${sale}**.\nWhat was the price of the ${thing} before the sale?`,
      POUNDS,
      sale + off,
      BACK_ONE,
      `The price was reduced by subtracting £${off}, so add it back: £${sale} + £${off} = **£${sale + off}**.`,
      `Check: £${sale + off} − £${off} = £${sale}.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [weeks, each] = [rng.int(4, 9), rng.int(3, 12)];
    return asked(
      `${name} saves the same amount of money every week. After **${weeks}** weeks ${name} has saved **£${weeks * each}**.\nHow much does ${name} save each week?`,
      POUNDS,
      each,
      BACK_ONE,
      `The weekly amount was multiplied by ${weeks} to make £${weeks * each}, so divide: £${weeks * each} ÷ ${weeks} = **£${each}**.`,
      `Check: ${weeks} × £${each} = £${weeks * each}.`,
    );
  },
];

/** Level 2: two steps to undo. */
const INVERSE_TWO: Story[] = [
  ...numberStories(TWO_MOVES),
  (rng) => {
    const name = someone(rng);
    const [things, lo, hi] = rng.pick<[string, number, number]>([
      ['T-shirts', 6, 14],
      ['books', 5, 9],
      ['plants', 4, 8],
      ['mugs', 3, 7],
    ]);
    const [n, each, delivery] = [rng.int(3, 8), rng.int(lo, hi), rng.int(3, 6)];
    const total = n * each + delivery;
    return asked(
      `${name} orders **${n}** ${things} online. Each one costs the same. Delivery costs **£${delivery}** for the whole order. ${name} pays **£${total}** altogether.\nWhat is the price of one of the ${things}?`,
      POUNDS,
      each,
      BACK_MANY,
      `Take off the delivery: £${total} − £${delivery} = £${n * each} for the ${things}.`,
      `Share that between the ${n} ${things}: £${n * each} ÷ ${n} = **£${each}**.`,
      `Check: ${n} × £${each} = £${n * each}, and £${n * each} + £${delivery} = £${total}.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [weekly, weeks, start] = [rng.int(3, 8), rng.int(4, 9), rng.int(6, 35)];
    const total = start + weekly * weeks;
    return asked(
      `${name} had some money in a money box. ${name} then saved **£${weekly}** a week for **${weeks}** weeks. Now there is **£${total}** in the money box.\nHow much was in the money box at the start?`,
      POUNDS,
      start,
      BACK_MANY,
      `Money saved in ${weeks} weeks: ${weeks} × £${weekly} = £${weekly * weeks}.`,
      `Take that away from the total: £${total} − £${weekly * weeks} = **£${start}**.`,
      `Check: £${start} + £${weekly * weeks} = £${total}.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [fixed, per, miles] = [rng.int(2, 5), rng.int(2, 4), rng.int(4, 15)];
    const total = fixed + per * miles;
    return asked(
      `A taxi ride costs **£${fixed}** to start, plus **£${per}** for every mile. ${name} pays **£${total}** for a ride.\nHow many miles was the ride?`,
      { suffix: 'miles' },
      miles,
      BACK_MANY,
      `Take off the £${fixed} paid at the start: £${total} − £${fixed} = £${per * miles} for the miles.`,
      `Each mile costs £${per}: ${per * miles} ÷ ${per} = **${miles}** miles.`,
      `Check: ${miles} × £${per} = £${per * miles}, and £${per * miles} + £${fixed} = £${total}.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [packets, per, extra] = [rng.int(3, 8), rng.int(6, 15), rng.int(5, 25)];
    const total = packets * per + extra;
    return asked(
      `${name} buys **${packets}** packets of football cards and is given **${extra}** more cards by a friend. Now ${name} has **${total}** cards.\nEvery packet has the same number of cards. How many cards are in each packet?`,
      { suffix: 'cards' },
      per,
      BACK_MANY,
      `Take off the cards from the friend: ${total} − ${extra} = ${packets * per} cards came from packets.`,
      `Share them between the ${packets} packets: ${packets * per} ÷ ${packets} = **${per}** cards.`,
      `Check: ${packets} × ${per} = ${packets * per}, and ${packets * per} + ${extra} = ${total}.`,
    );
  },
  (rng) => {
    const [tins, tin, box] = [rng.pick([6, 8, 10, 12]), rng.int(6, 10) * 50, rng.pick([150, 200, 250, 300])];
    const total = tins * tin + box;
    return asked(
      `A box holds **${tins}** tins of soup. Each tin has the same mass. The empty box has a mass of **${box} g** and the full box has a mass of **${fmt(total)} g**.\nWhat is the mass of one tin?`,
      { suffix: 'g' },
      tin,
      BACK_MANY,
      `Take off the mass of the empty box: ${fmt(total)} − ${box} = ${fmt(tins * tin)} g of tins.`,
      `Share that between the ${tins} tins: ${fmt(tins * tin)} ÷ ${tins} = **${tin}** g.`,
      `Check: ${tins} × ${tin} = ${fmt(tins * tin)}, and ${fmt(tins * tin)} + ${box} = ${fmt(total)}.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [thing, lo, hi] = rng.pick<[string, number, number]>([
      ['bike', 120, 260],
      ['tablet', 150, 320],
      ['sofa', 300, 650],
      ['guitar', 90, 220],
    ]);
    const [before, off, delivery] = [rng.int(lo / 5, hi / 5) * 5, rng.int(3, 12) * 5, rng.int(4, 15)];
    const total = before - off + delivery;
    return asked(
      `The price of a ${thing} is reduced by **£${off}** in a sale. Delivery costs **£${delivery}**. ${name} pays **£${total}** altogether for the ${thing} and the delivery.\nWhat was the price of the ${thing} before the sale?`,
      POUNDS,
      before,
      BACK_MANY,
      `Take off the delivery to find the sale price: £${total} − £${delivery} = £${before - off}.`,
      `Add back the £${off} that was taken off in the sale: £${before - off} + £${off} = **£${before}**.`,
      `Check: £${before} − £${off} = £${before - off}, and £${before - off} + £${delivery} = £${total}.`,
    );
  },
  (rng) => {
    const name = someone(rng);
    const [age, k, a] = [rng.int(8, 11), rng.int(5, 7), rng.int(1, 9)];
    const grandad = age * k + a;
    return asked(
      `${name}'s grandad says, "Multiply your age by **${k}** and add **${a}**. That is my age." Grandad is **${grandad}** years old.\nHow old is ${name}?`,
      { suffix: 'years old' },
      age,
      BACK_MANY,
      `The last step was adding ${a}, so subtract ${a}: ${grandad} − ${a} = ${age * k}.`,
      `Before that came multiplying by ${k}, so divide by ${k}: ${age * k} ÷ ${k} = **${age}** years old.`,
      `Check: ${age} × ${k} = ${age * k}, and ${age * k} + ${a} = ${grandad}.`,
    );
  },
];

/** Level 3: halving or dividing to undo, or three steps. */
const INVERSE_THREE: Story[] = [
  ...numberStories(HARDER_MOVES),
  (rng) => {
    const name = someone(rng);
    const thing = rng.pick(['jacket', 'pair of trainers', 'rucksack', 'football shirt', 'pair of jeans']);
    const [voucher, half] = [rng.pick([5, 10]), rng.int(18, 45)];
    return guided(
      `Work backwards from the payment of £${half-voucher}.`,
      `Add back the £${voucher} voucher to recover the sale price.`,
      `The sale price is half the original. Double it and check by applying both discounts again.`,
      asked(
        `A ${thing} is half price in a sale. ${name} also uses a voucher for **£${voucher}** off and pays **£${half - voucher}**.\nWhat was the price of the ${thing} before the sale?`,
        POUNDS,
        half * 2,
        BACK_MANY,
        `The last step was the voucher, so add £${voucher} back: £${half - voucher} + £${voucher} = £${half}. That is the half price.`,
        `Before that the price was halved, so double it: £${half} × 2 = **£${half * 2}**.`,
        `Check: half of £${half * 2} is £${half}, and £${half} − £${voucher} = £${half - voucher}.`,
      ),
    );
  },
  (rng) => {
    const name = someone(rng);
    const [spent, left] = [rng.int(4, 15), rng.int(5, 30)];
    const [big, small] = rng.pick([
      ['game', 'book'],
      ['pair of roller skates', 'helmet'],
      ['kite', 'comic'],
    ]);
    return guided(
      `Work backwards from the £${left} left over.`,
      `Add back £${spent} to recover the amount remaining after the first purchase.`,
      `This was half the birthday money. Double it to recover the whole amount.`,
      asked(
        `${name} spends half of some birthday money on a ${big} and then **£${spent}** on a ${small}. ${name} has **£${left}** left.\nHow much birthday money did ${name} have at the start?`,
        POUNDS,
        (left + spent) * 2,
        BACK_MANY,
        `Put back the £${spent} spent on the ${small}: £${left} + £${spent} = £${left + spent}. That is half of the money.`,
        `The other half went on the ${big}, so double it: £${left + spent} × 2 = **£${(left + spent) * 2}**.`,
        `Check: half of £${(left + spent) * 2} is £${left + spent}, and £${left + spent} − £${spent} = £${left}.`,
      ),
    );
  },
  (rng) => {
    const name = someone(rng);
    const [friends, eaten, left] = [rng.int(4, 8), rng.int(3, 9), rng.int(4, 15)];
    return guided(
      `Start with just one friend’s share.`,
      `Add ${eaten} eaten sweets to the ${left} left over.`,
      `Every friend began with this share. Multiply it by ${friends}.`,
      asked(
        `${name} shares a bag of sweets equally between **${friends}** friends. One of the friends eats **${eaten}** sweets and has **${left}** left.\nHow many sweets were in the bag?`,
        { suffix: 'sweets' },
        (eaten + left) * friends,
        BACK_MANY,
        `That friend was given ${left} + ${eaten} = ${eaten + left} sweets.`,
        `All ${friends} friends were given the same, so multiply: ${eaten + left} × ${friends} = **${(eaten + left) * friends}** sweets.`,
        `Check: ${(eaten + left) * friends} ÷ ${friends} = ${eaten + left}, and ${eaten + left} − ${eaten} = ${left}.`,
      ),
    );
  },
  (rng) => {
    const [on, half] = [rng.int(5, 18), rng.int(9, 30)];
    return guided(
      `Work backwards from the ${half+on} people on the bus.`,
      `Undo the second stop by taking away the ${on} who boarded.`,
      `Half the passengers stayed at the first stop. Double that remaining group.`,
      asked(
        `At the first stop, half of the people on a bus get off. At the second stop **${on}** people get on. Now there are **${half + on}** people on the bus.\nHow many people were on the bus at the start?`,
        { suffix: 'people' },
        half * 2,
        BACK_MANY,
        `Undo the second stop: ${half + on} − ${on} = ${half} people were on the bus after the first stop.`,
        `That was half of the people at the start, so double it: ${half} × 2 = **${half * 2}** people.`,
        `Check: half of ${half * 2} is ${half}, and ${half} + ${on} = ${half + on}.`,
      ),
    );
  },
  (rng) => {
    const name = someone(rng);
    const [pieces, cut, now] = [rng.int(3, 8), rng.int(5, 20), rng.int(15, 45)];
    return guided(
      `Draw the shortened piece of ${now} cm.`,
      `Put back ${cut} cm to find the length of one uncut piece.`,
      `Multiply by ${pieces} equal pieces. Check your final unit is cm.`,
      asked(
        `${name} cuts a ribbon into **${pieces}** equal pieces and then cuts **${cut} cm** off one of the pieces. That piece is now **${now} cm** long.\nHow long was the ribbon at the start?`,
        { suffix: 'cm' },
        (now + cut) * pieces,
        BACK_MANY,
        `Put back the ${cut} cm: ${now} + ${cut} = ${now + cut} cm. That is the length of each equal piece.`,
        `There were ${pieces} equal pieces, so multiply: ${now + cut} × ${pieces} = **${(now + cut) * pieces}** cm.`,
        `Check: ${(now + cut) * pieces} ÷ ${pieces} = ${now + cut}, and ${now + cut} − ${cut} = ${now}.`,
      ),
    );
  },
  (rng) => {
    const name = someone(rng);
    const [per, days, extra] = [rng.int(12, 25), rng.int(5, 9), rng.int(6, 20)];
    const half = per * days + extra;
    return guided(
      `Only half of the ${half*2} pages have been read.`,
      `Halve the page count. Subtract the ${extra} extra pages from the last evening.`,
      `Divide the remaining total by ${days}. Multiply back and include the extra pages to check.`,
      asked(
        `${name} has read exactly half of a book with **${half * 2}** pages. ${name} read the same number of pages on each of **${days}** days, and then **${extra}** more pages on the last evening.\nHow many pages did ${name} read on each of the ${days} days?`,
        { suffix: 'pages' },
        per,
        `Half of the book: ${half * 2} ÷ 2 = ${half} pages read.`,
        `Take off the ${extra} pages from the last evening: ${half} − ${extra} = ${per * days} pages in ${days} days.`,
        `Each day: ${per * days} ÷ ${days} = **${per}** pages.`,
        `Check: ${days} × ${per} = ${per * days}, and ${per * days} + ${extra} = ${half}.`,
      ),
    );
  },
];

export const inverse: ReasoningType = {
  id: 'r-inverse',
  label: 'Working backwards',
  topic: 'mul-div',
  generate: (rng, d) => tell(rng, d === 1 ? INVERSE_ONE : d === 2 ? INVERSE_TWO : INVERSE_THREE),
};
