// The crop catalogue: every crop Sunpetal Valley sells seeds for. Each crop is
// a small bet on the season — fast crops pay little but turn over quickly,
// slow crops pay big but only if planted early enough to ripen before day 28.
// Days are watered days of growth, not calendar days: a thirsty crop stalls.

export const CROPS = [
  {
    id: 'sproutbean',
    name: 'Sproutbean',
    blurb: 'Quick and thrifty. Ready in 2 watered days.',
    seedCost: 4,
    growDays: 2,
    yield: 2,
    sellPrice: 6,
    // Drawing: leaf colour, fruit colour, fruit shape, mature height.
    leaf: '#4da34a',
    fruit: '#8fce5a',
    fruitShape: 'pod',
    height: 46,
  },
  {
    id: 'sunpetal',
    name: 'Sunpetal',
    blurb: 'A cheerful flower. Ready in 3 watered days.',
    seedCost: 8,
    growDays: 3,
    yield: 2,
    sellPrice: 14,
    leaf: '#3f8f3e',
    fruit: '#ffc93c',
    fruitShape: 'flower',
    height: 62,
  },
  {
    id: 'emberpepper',
    name: 'Ember Pepper',
    blurb: 'Spicy and generous. Ready in 4 watered days.',
    seedCost: 12,
    growDays: 4,
    yield: 3,
    sellPrice: 18,
    leaf: '#2f7d33',
    fruit: '#e2483a',
    fruitShape: 'pepper',
    height: 58,
  },
  {
    id: 'moonmelon',
    name: 'Moonmelon',
    blurb: 'Slow, heavy, sweet. Ready in 5 watered days.',
    seedCost: 15,
    growDays: 5,
    yield: 1,
    sellPrice: 45,
    leaf: '#357a38',
    fruit: '#7bc96f',
    fruitShape: 'melon',
    height: 40,
  },
  {
    id: 'starberry',
    name: 'Starberry',
    blurb: 'The season prize. 6 watered days — plant early!',
    seedCost: 25,
    growDays: 6,
    yield: 1,
    sellPrice: 80,
    leaf: '#2c6e35',
    fruit: '#d94f9e',
    fruitShape: 'berry',
    height: 52,
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

// How many coins one planted seed is worth once harvested and sold.
export function cropValue(crop) {
  return crop.yield * crop.sellPrice;
}

// Net profit of one seed, seed cost included.
export function cropProfit(crop) {
  return cropValue(crop) - crop.seedCost;
}

// Days left in the season after today (day is 1-based, season is 28 days).
export function daysLeft(day, seasonLength) {
  return seasonLength - day;
}

// True when a crop planted today can still ripen before the season ends:
// it needs growDays watered days, and there are daysLeft watered days left
// only if the gardener waters every single remaining day.
export function canRipen(crop, day, seasonLength) {
  return crop.growDays <= daysLeft(day, seasonLength) + 1;
}

// Watered days of growth still needed before this planted bed is ready.
export function daysRemaining(crop, bed) {
  if (!crop || !bed.crop) return 0;
  return Math.max(0, crop.growDays - bed.growth);
}
