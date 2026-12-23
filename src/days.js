// What can happen in the game, as data. One person in the crowd stands for $10 million,
// so each extra person who wants dollars makes $1 cost ₹1 more.
// At most eight words are asked of the player at a time. The tests hold every line to that.

export const PERSON = 10; // $ million
export const NOTE = 100; // dollars bought or sold in one tap

/** News, and how many more (or fewer) people it brings to want dollars, or to sell them. */
export const EVENTS = {
  scare: { art: 'scare', news: 'Scary news. Everyone wants gold.', rumour: 'trouble far away', wanted: 8 },
  oilUp: { art: 'oilUp', news: 'Oil gets dearer. India still needs it.', rumour: 'dearer oil', wanted: 7 },
  oilDown: { art: 'oilDown', news: 'Oil gets cheaper.', rumour: 'cheaper oil', wanted: -5 },
  oilFind: { art: 'oilFind', news: 'India finds its own oil.', rumour: 'oil under our feet', wanted: -5 },
  wedding: { art: 'wedding', news: 'Wedding season. Everyone buys gold.', rumour: 'many weddings', wanted: 6 },
  noRain: { art: 'noRain', news: 'No rain. India buys wheat abroad.', rumour: 'a dry month', wanted: 5 },
  phoneAbroad: { art: 'phoneAbroad', news: 'Everyone wants the new foreign phone.', rumour: 'a new foreign phone', wanted: 5 },
  phoneHome: { art: 'phoneHome', news: 'India now makes its own phones.', rumour: 'a phone factory here', wanted: -5 },
  shirtsLoved: { art: 'shirts', news: 'The world loves Indian shirts.', rumour: 'our shirts in fashion', offered: 7 },
  harvest: { art: 'harvest', news: 'Huge harvest. Rice ships abroad.', rumour: 'a huge harvest', offered: 6 },
  coders: { art: 'coders', news: 'The world hires Indian coders.', rumour: 'jobs for coders', offered: 7 },
  tariff: { art: 'tariff', news: 'America taxes Indian shirts.', rumour: 'a new American tax', offered: -5 },
  recession: { art: 'emptyCart', news: 'America stops shopping.', rumour: 'hard times in America', offered: -5 },
  storm: { art: 'storm', news: 'A storm shuts the export docks.', rumour: 'a storm at sea', offered: -5 },
  cricket: { art: 'cricket', news: 'India wins the cricket!', rumour: 'a big cricket win' },
};

/** How much of a piece of news has reached the counter, by days since it broke. */
export const SPREAD = [0, 0.6, 1, 1, 0.5];

/** How likely tomorrow's rumour is to be about something true. */
export const RUMOUR_TRUE = 0.7;

/* Meera spends rupees on dollars, and dollars on gold for customers who pay in rupees.
   Kabir spends rupees making shirts for buyers who pay in dollars two days later. */
export const ROLES = {
  importer: { name: 'Meera', rupees: 30000, ask: 5 },
  exporter: { name: 'Kabir', rupees: 30000, ask: 5 },
};
export const SHIPPING = 2; // days from making the shirts to the dollars arriving

/* The first try at a story uses this news, so that everyone learns on the same days.
   Later tries deal new news. `goal` is in rupees. */
export const CHAPTERS = {
  meera: {
    title: 'Meera’s gold shop', role: 'importer', days: 10, goal: 45000,
    intro: [
      { line: 'Meera sells gold. It comes from abroad.' },
      { line: 'She needs ₹45,000 by Diwali for her shop.' },
    ],
    news: [null, 'scare', null, 'oilDown', null, 'shirtsLoved', 'oilUp', null, 'coders', null],
    rumours: [null, 'coders', 'oilDown', null, 'shirtsLoved', 'oilUp', null, 'coders', null, null],
    art: 'gold', won: 'Diwali! The shop is hers.', next: 'Meet Kabir', lost: 'Diwali came too soon.',
  },
  kabir: {
    title: 'Kabir’s shirts', role: 'exporter', days: 10, goal: 43000,
    intro: [
      { line: 'Kabir makes shirts. America pays in dollars.' },
      { line: 'He needs ₹43,000 by Diwali for new machines.' },
    ],
    news: [null, 'oilUp', null, 'coders', null, 'tariff', null, 'oilFind', 'scare', null],
    rumours: [null, null, 'coders', 'harvest', 'tariff', null, 'oilFind', null, 'recession', null],
    art: 'paid', won: 'Diwali! The new machines hum.', next: 'Play any day', lost: 'Diwali came too soon.',
  },
  anyday: {
    title: 'Any day', days: 8, goal: 38000, raise: 1500,
    intro: [{ line: 'A new goal every festival. How many?' }],
    art: 'wedding', won: 'Festival! On to the next one.', next: 'Next festival', lost: 'The festival came too soon.',
  },
};

export const CHAPTER_ORDER = ['meera', 'kabir', 'anyday'];
