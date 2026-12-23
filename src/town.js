// Who lives in the town, what happens to it, and everything anyone says. Data only.
// How to play is always said plainly. Why the price moves is never said: the player finds that out.
// At most eight words are said at a time.

export const NOTE = 100; // dollars in one note
export const DAYS = 10; // from one Diwali to the next
export const CALM = 90; // the price a quiet town settles at in the first year

/* The people. `side` is what they come for: 'wants' dollars, or 'brings' them.
   `usual` is how many come on a quiet day. `eager` is how many rupees further than most they will go.
   `shop` ties them to Meera's or Kabir's shop, which grows or shrinks with the price.
   `says` is how they ask. {n} is the amount. It tells who they are, never why the price moves. */
export const PEOPLE = {
  gold: { side: 'wants', usual: 1.2, eager: 0, shop: 'meera', says: 'I need {n} for gold.' },
  oil: { side: 'wants', usual: 1, eager: 4, says: 'I need {n} for oil.' },
  trip: { side: 'wants', usual: 0.6, eager: 0, says: 'I’m flying to London. {n}, please.' },
  phone: { side: 'wants', usual: 0.4, eager: 0, shop: 'meera', says: 'I need {n} for foreign phones.' },
  shirts: { side: 'brings', usual: 1.2, eager: 0, shop: 'kabir', says: 'I sold shirts abroad. Buy my {n}?' },
  laptop: { side: 'brings', usual: 0.9, eager: 0, says: 'New York pays me to code. Buy {n}?' },
  camera: { side: 'brings', usual: 0.5, eager: 1, says: 'I’m here on holiday. Buy my {n}?' },
  letter: { side: 'brings', usual: 0.5, eager: 4, says: 'My son abroad sent me {n}. Buy it?' },
  rice: { side: 'brings', usual: 0.3, eager: 0, shop: 'kabir', says: 'I sold rice abroad. Buy my {n}?' },
  investor: { side: 'brings', usual: 0, eager: 1, says: 'I’m investing in India. Buy my {n}?' },
  leaving: { side: 'wants', usual: 0, eager: 4, says: 'I’m taking my money home. {n}, please.' },
};

/** News, and how many more of each kind of person it sends over the next days. `line` never says what follows. */
export const EVENTS = {
  scare: { line: 'Scary news from far away.', sends: { gold: 3, leaving: 2 } },
  oilUp: { line: 'Oil gets dearer.', sends: { oil: 4 } },
  oilDown: { line: 'Oil gets cheaper.', sends: { oil: -3 } },
  wedding: { line: 'Wedding season begins.', sends: { gold: 4 } },
  noRain: { line: 'The rains don’t come.', sends: { rice: -2, oil: 1, letter: -1 } },
  phoneAbroad: { line: 'A new foreign phone is out.', sends: { phone: 4 } },
  shirts: { line: 'The world loves Indian shirts.', sends: { shirts: 4 } },
  harvest: { line: 'A huge harvest this year.', sends: { rice: 4 } },
  coders: { line: 'The world hires Indian coders.', sends: { laptop: 4 } },
  tourists: { line: 'A film star visits the hills.', sends: { camera: 4 } },
  shares: { line: 'Indian companies are doing well.', sends: { investor: 4 } },
  tariff: { line: 'America taxes Indian shirts.', sends: { shirts: -3 } },
  emptyCart: { line: 'America stops shopping.', sends: { shirts: -2, laptop: -2 } },
  storm: { line: 'A storm shuts the docks.', sends: { shirts: -2, rice: -2, camera: -1 } },
  cricket: { line: 'India wins the cricket!', sends: {} },
};

/** How much of its crowd a piece of news sends, by days since it broke. */
export const WAVES = [0.25, 1, 1, 0.5];

/** The first year's news is always the same, starting gently. Later years are dealt. */
export const FIRST_YEAR = [null, null, null, 'wedding', null, 'oilUp', null, 'coders', null, null];

/** The first two days are set by hand, while Nani is there to help. `limit` is as far as they will go. */
export const FIRST_LINES = [
  [{ who: 'shirts', limit: 82, name: 'Kabir' }, { who: 'gold', limit: 95, name: 'Meera' }],
  [{ who: 'letter', limit: 77 }, { who: 'trip', limit: 96 }, { who: 'shirts', limit: 83, name: 'Kabir' }, { who: 'gold', limit: 93, name: 'Meera' }],
];
export const FIRST_PRICE = 85; // what Nani pays

/** What each year is spent saving for. The last one repeats. `year` lines are Nani's. */
export const GOALS = [
  { key: 'roof', name: 'the roof', cost: 20000, bought: 'The new roof is paid for!' },
  { key: 'board', name: 'a painted sign', cost: 26000, bought: 'The painted sign is paid for!', ask: 'Now, a painted sign. It costs {n}.' },
  { key: 'scooter', name: 'a scooter', cost: 28000, bought: 'The scooter is paid for!', ask: 'Now, a scooter for me! It costs {n}.' },
  { key: 'lights', name: 'Diwali lights', cost: 30000, bought: 'The Diwali lights are paid for!', ask: 'Now, lights for Diwali. They cost {n}.' },
];

export const SAYS = {
  intro: ['Come, help me at my dollar counter.', 'We need {n} for a roof by Diwali.', 'We buy dollars, then sell them for more.'],
  buy: 'Buy his dollars.',
  sell: 'Now ask for more than you paid.',
  less: 'Try paying a little less this time.',
  bye: 'You’ve got this. I’m off to the hills.',
};

/** How a customer answers a price, by how far off it is, or by how much room was left when they take it. */
export const REPLIES = {
  wants: { little: 'A little too much.', much: 'Too much.', far: 'Far too much!' },
  brings: { little: 'A little too low.', much: 'Too low.', far: 'Far too low!' },
  last: 'Last try.',
  gone: 'No, I’ll go elsewhere.',
  refused: 'Oh. Another day, then.',
  glad: 'Wonderful! Deal!',
  fine: 'Deal.',
  just: 'Hmm. All right, deal.',
};
