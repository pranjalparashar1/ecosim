// Who lives in the town, what happens to it, and the few lines of story. Data only.
// None of this is ever explained to the player. They see who walks up, what is in their hands,
// and whose faces fall when the price moves. At most eight words are shown at a time.

export const NOTE = 100; // dollars in one note
export const DAYS = 10; // from one Diwali to the next
export const CALM = 90; // the price a quiet town settles at in the first year

/* The people. `side` is what they come for: 'wants' dollars, or 'brings' them.
   `usual` is how many come on a quiet day. `from` and `to` are the prices, in rupees over a calm one,
   between which their patience runs out: someone who wants dollars leaves above theirs,
   and someone who brings dollars leaves below theirs.
   `shop` ties them to Meera's or Kabir's shop, which grows or shrinks with the price. */
export const PEOPLE = {
  gold: { side: 'wants', usual: 1.4, from: -4, to: 11, shop: 'meera' },
  oil: { side: 'wants', usual: 1.2, from: 3, to: 23 },
  trip: { side: 'wants', usual: 0.8, from: -4, to: 12 },
  phone: { side: 'wants', usual: 0.6, from: -5, to: 7, shop: 'meera' },
  shirts: { side: 'brings', usual: 1.4, from: -9, to: 5, shop: 'kabir' },
  laptop: { side: 'brings', usual: 1, from: -13, to: 4 },
  camera: { side: 'brings', usual: 0.6, from: -9, to: 5 },
  letter: { side: 'brings', usual: 0.6, from: -19, to: -3 },
  rice: { side: 'brings', usual: 0.4, from: -9, to: 5, shop: 'kabir' },
  investor: { side: 'brings', usual: 0, from: -7, to: 6 },
  leaving: { side: 'wants', usual: 0, from: 3, to: 19 },
  hat: { side: 'either', usual: 0, from: 0, to: 0 },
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
export const FIRST_YEAR = [null, null, 'wedding', 'oilUp', null, 'coders', 'shirts', null, 'scare', null];

/** The first two mornings are set by hand: Meera and Kabir come first, and they pull the price opposite ways. */
export const FIRST_LINES = [
  [{ who: 'shirts', limit: 84, name: 'Kabir' }, { who: 'gold', limit: 94, name: 'Meera' }],
  [{ who: 'gold', limit: 95, name: 'Meera' }, { who: 'letter', limit: 80 }, { who: 'trip', limit: 93 }, { who: 'shirts', limit: 86, name: 'Kabir' }],
];
export const FIRST_PRICE = 97;

export const STORY = {
  intro: ['Nani is off to the hills.', 'Her counter is yours. Keep the lamp lit.'],
  diwali: 'Diwali! The lamp still burns.',
  out: 'The lamp went out.',
};
