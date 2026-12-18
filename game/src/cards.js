// Ember & Tide — Lantern Duel: card data, seeded RNG, and deck building.
export const SUITS = ['ember', 'tide', 'leaf', 'stone'];

export const CARDS = [
  {
    id: 'spark-in-the-reeds',
    name: 'Spark in the Reeds',
    suit: 'ember',
    cost: 0,
    attack: 1,
    block: 0,
    heal: 0,
    draw: 0,
    text: 'Deal 1 damage.',
    art: '✧',
    flavor: 'A stubborn ember refuses the rising tide.',
  },
  {
    id: 'foamcurl-buckler',
    name: 'Foamcurl Buckler',
    suit: 'tide',
    cost: 0,
    attack: 0,
    block: 2,
    heal: 0,
    draw: 0,
    text: 'Gain 2 block.',
    art: '≈',
    flavor: 'Light as sea spray, steady as the shore.',
  },
  {
    id: 'dewkissed-clover',
    name: 'Dewkissed Clover',
    suit: 'leaf',
    cost: 0,
    attack: 0,
    block: 2,
    heal: 0,
    draw: 0,
    text: 'Gain 2 block.',
    art: '✿',
    flavor: 'Each drop holds a small green promise.',
  },
  {
    id: 'shorestone-sentry',
    name: 'Shorestone Sentry',
    suit: 'stone',
    cost: 0,
    attack: 0,
    block: 2,
    heal: 0,
    draw: 0,
    text: 'Gain 2 block.',
    art: '◆',
    flavor: 'It has outlasted every storm it remembers.',
  },
  {
    id: 'cinder-cutlass',
    name: 'Cinder Cutlass',
    suit: 'ember',
    cost: 1,
    attack: 3,
    block: 0,
    heal: 0,
    draw: 0,
    text: 'Deal 3 damage.',
    art: '☄',
    flavor: 'Forged in a lighthouse flame and quenched in brine.',
  },
  {
    id: 'brineglass-ward',
    name: 'Brineglass Ward',
    suit: 'tide',
    cost: 1,
    attack: 0,
    block: 4,
    heal: 0,
    draw: 0,
    text: 'Gain 4 block.',
    art: '☾',
    flavor: 'A moonlit pane turns every blow to mist.',
  },
  {
    id: 'tea-leaf-remedy',
    name: 'Tea-Leaf Remedy',
    suit: 'leaf',
    cost: 1,
    attack: 0,
    block: 0,
    heal: 2,
    draw: 0,
    text: 'Restore 2 health.',
    art: '⚘',
    flavor: 'Steeped beside a lantern until the ache fades.',
  },
  {
    id: 'wayfinders-charm',
    name: "Wayfinder's Charm",
    suit: 'stone',
    cost: 1,
    attack: 0,
    block: 1,
    heal: 0,
    draw: 1,
    text: 'Gain 1 block. Draw 1 card.',
    art: '⚓',
    flavor: 'Its needle points toward the next safe harbor.',
  },
  {
    id: 'harborfire-lance',
    name: 'Harborfire Lance',
    suit: 'ember',
    cost: 2,
    attack: 5,
    block: 0,
    heal: 0,
    draw: 0,
    text: 'Deal 5 damage.',
    art: '✦',
    flavor: 'The beacon narrows to a spear of white-gold flame.',
  },
  {
    id: 'moonlit-net',
    name: 'Moonlit Net',
    suit: 'tide',
    cost: 2,
    attack: 4,
    block: 0,
    heal: 0,
    draw: 1,
    text: 'Deal 4 damage. Draw 1 card.',
    art: '❖',
    flavor: 'Cast wide enough to catch a falling star.',
  },
  {
    id: 'verdant-cairn',
    name: 'Verdant Cairn',
    suit: 'leaf',
    cost: 2,
    attack: 0,
    block: 5,
    heal: 1,
    draw: 0,
    text: 'Gain 5 block. Restore 1 health.',
    art: '❋',
    flavor: 'Moss stitches the old stones back together.',
  },
  {
    id: 'breakwater-bulwark',
    name: 'Breakwater Bulwark',
    suit: 'stone',
    cost: 2,
    attack: 0,
    block: 6,
    heal: 0,
    draw: 0,
    text: 'Gain 6 block.',
    art: '⌂',
    flavor: 'The harbor sleeps soundly behind its granite ribs.',
  },
  {
    id: 'lantern-tempest',
    name: 'Lantern Tempest',
    suit: 'ember',
    cost: 2,
    attack: 4,
    block: 2,
    heal: 0,
    draw: 0,
    text: 'Deal 4 damage. Gain 2 block.',
    art: '✹',
    flavor: 'Shards of glass and fire dance on the gale.',
  },
  {
    id: 'undertow-sweep',
    name: 'Undertow Sweep',
    suit: 'tide',
    cost: 2,
    attack: 6,
    block: 0,
    heal: 0,
    draw: 0,
    text: 'Deal 6 damage.',
    art: '♆',
    flavor: 'The calm surface hides a hungry pull.',
  },
  {
    id: 'beacon-of-last-light',
    name: 'Beacon of Last Light',
    suit: 'ember',
    cost: 3,
    attack: 8,
    block: 0,
    heal: 0,
    draw: 0,
    text: 'Deal 8 damage.',
    art: '☀',
    flavor: 'When all other lamps fail, this one burns anyway.',
  },
  {
    id: 'maelstrom-crown',
    name: 'Maelstrom Crown',
    suit: 'tide',
    cost: 3,
    attack: 9,
    block: 0,
    heal: 0,
    draw: 0,
    text: 'Deal 9 damage.',
    art: '♒',
    flavor: 'A ring of white water declares the deep its kingdom.',
  },
  {
    id: 'springheart-lantern',
    name: 'Springheart Lantern',
    suit: 'leaf',
    cost: 3,
    attack: 0,
    block: 0,
    heal: 5,
    draw: 1,
    text: 'Restore 5 health. Draw 1 card.',
    art: '☘',
    flavor: 'Warm light gathers in every green and growing thing.',
  },
  {
    id: 'tideglass-monolith',
    name: 'Tideglass Monolith',
    suit: 'stone',
    cost: 3,
    attack: 8,
    block: 0,
    heal: 0,
    draw: 0,
    text: 'Deal 8 damage.',
    art: '⬢',
    flavor: 'Centuries of surf have polished it into a single blade.',
  },
];

export function mulberry32(seed) {
  let state = seed >>> 0;

  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(array, rng = Math.random) {
  const result = array.slice();

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }

  return result;
}

export function buildDeck(rng = Math.random) {
  const extraCards = shuffle(CARDS, rng).slice(0, 24 - CARDS.length);
  const copyCounts = new Map();
  const deck = [];

  for (const card of [...CARDS, ...extraCards]) {
    const copyNumber = (copyCounts.get(card.id) ?? 0) + 1;
    copyCounts.set(card.id, copyNumber);
    deck.push({ ...card, uid: `${card.id}-${copyNumber}` });
  }

  return shuffle(deck, rng);
}
