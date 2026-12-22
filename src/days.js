// What happens in the game, as data. One person in the crowd stands for $10 million,
// so each extra person who wants dollars makes $1 cost ₹1 more.
// At most eight words are asked of the player at a time. The tests hold every line to that.

export const PERSON = 10; // $ million

export const NORMAL = { wanted: 100, offered: 100 };

/** News, and the crowd it brings to the counter. */
export const EVENTS = {
  goldOrder: { art: 'gold', news: 'A customer wants gold.', crowd: NORMAL },
  shirtsPaid: { art: 'paid', news: 'America paid you for shirts.', crowd: NORMAL },

  scare: { art: 'scare', news: 'Scary news. Everyone wants gold.', crowd: { wanted: 150, offered: 100 } },
  calm: { art: 'calm', news: 'The scare is over.', crowd: NORMAL },
  goldDear: { art: 'goldDear', news: 'Gold gets dearer. Families buy less.', crowd: NORMAL, goldPrice: 110 },
  oilUp: { art: 'oilUp', news: 'Oil gets dearer. India still needs it.', crowd: { wanted: 140, offered: 100 } },
  shirtsLoved: { art: 'shirts', news: 'The world loves Indian shirts.', crowd: { wanted: 100, offered: 150 } },
  tariff: { art: 'tariff', news: 'America adds 20% tax on Indian shirts.', crowd: { wanted: 100, offered: 60 } },
  oilFind: { art: 'oilFind', news: 'India finds its own oil.', crowd: { wanted: 60, offered: 100 } },

  wedding: { art: 'wedding', news: 'Wedding season. Everyone buys gold.', crowd: { wanted: 140, offered: 100 } },
  oilDown: { art: 'oilDown', news: 'Oil gets cheaper.', crowd: { wanted: 70, offered: 100 } },
  noRain: { art: 'noRain', news: 'No rain. India buys wheat abroad.', crowd: { wanted: 130, offered: 100 } },
  harvest: { art: 'harvest', news: 'Huge harvest. Rice ships abroad.', crowd: { wanted: 100, offered: 130 } },
  recession: { art: 'emptyCart', news: 'America stops shopping.', crowd: { wanted: 100, offered: 70 } },
  phoneAbroad: { art: 'phoneAbroad', news: 'Everyone wants the new foreign phone.', crowd: { wanted: 130, offered: 100 } },
  phoneHome: { art: 'phoneHome', news: 'India now makes its own phones.', crowd: { wanted: 80, offered: 100 } },
  storm: { art: 'storm', news: 'A storm shuts the export docks.', crowd: { wanted: 100, offered: 60 } },
  coders: { art: 'coders', news: 'The world hires Indian coders.', crowd: { wanted: 100, offered: 140 } },
  cricket: { art: 'cricket', news: 'India wins the cricket!', crowd: NORMAL },
};

/** The two people at the counter. */
export const ROLES = {
  importer: { name: 'Meera', goldPrice: 100, sellPrice: 10800 },
  exporter: { name: 'Kabir', shirts: 100, price: 10, cost: 800 },
};

/* Each day is one of:
   first: one button, to learn the swap by doing it.
   time:  swap today, or wait for tomorrow's crowd.
   deal:  choose a price or an order. The swap happens at the new rate.
   `after` starts the day from another event's crowd. Without it, a day starts calm. */
export const CHAPTERS = {
  meera: {
    title: 'Meera’s gold shop', role: 'importer',
    days: [
      { kind: 'first', event: 'goldOrder' },
      { kind: 'time', event: 'scare' },
      { kind: 'time', event: 'calm', after: 'scare' },
      { kind: 'time', event: 'oilUp' },
      { kind: 'time', event: 'goldDear' },
      { kind: 'time', event: 'shirtsLoved' },
    ],
    end: { line: 'But who stands across the counter?', next: 'Cross over' },
  },
  kabir: {
    title: 'Kabir’s shirts', role: 'exporter',
    days: [
      { kind: 'first', event: 'shirtsPaid' },
      { kind: 'time', event: 'scare' },
      {
        kind: 'deal', event: 'scare', after: 'scare', art: 'call', news: '“Rupee’s weak. Shirts for $9.50?”',
        deals: [
          { id: 'keep', label: 'Keep $10', shirts: 100, price: 10, says: 'Same order, same price.' },
          { id: 'cut', label: 'Say yes', shirts: 160, price: 9.5, says: 'Cheaper shirts. A bigger order!' },
        ],
      },
      { kind: 'time', event: 'calm', after: 'scare' },
      {
        kind: 'deal', event: 'tariff',
        deals: [
          { id: 'keep', label: 'Keep $10', shirts: 60, price: 10, says: 'Weak rupee, but only 60 shirts sold.' },
          { id: 'cut', label: 'Cut to $9', shirts: 100, price: 9, says: 'All 100 sold, for very little.' },
        ],
      },
      {
        kind: 'deal', event: 'tariff', after: 'tariff', art: 'tea', news: 'A British shop wants 20 for $9.',
        deals: [
          { id: 'yes', label: 'Say yes', shirts: 60, price: 10, extra: { shirts: 20, price: 9 }, says: 'A new buyer helps.' },
          { id: 'no', label: 'No thanks', shirts: 60, price: 10, says: 'Only the American order today.' },
        ],
      },
      { kind: 'time', event: 'oilFind' },
    ],
    end: { line: 'One rupee. Two very different days.', next: 'Keep going' },
  },
  anyday: { title: 'Any day', role: null },
};

export const CHAPTER_ORDER = ['meera', 'kabir', 'anyday'];

/** News for the days that never run out. */
export const DECK = [
  'wedding', 'oilUp', 'oilDown', 'noRain', 'harvest', 'recession', 'phoneAbroad', 'phoneHome',
  'storm', 'coders', 'cricket', 'goldDear', 'scare', 'shirtsLoved', 'tariff', 'oilFind',
];
