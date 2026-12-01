// Game state for Sunpetal Valley: one 28-day spring season, six beds, a
// watering can with a limited tank, a seed pouch, a harvest basket and a coin
// purse. All rules live here; rendering and input only read and call it.

import { CROPS, cropById, daysLeft } from './crops.js';
import { chance, makeRng } from './random.js';

export const SEASON_LENGTH = 28;
export const BED_COUNT = 6;
export const CAN_CAPACITY = 6;
export const RAIN_CHANCE = 0.25;

export function newGame(seed) {
  const rng = makeRng(seed ?? ((Date.now() ^ 0x9e3779b9) >>> 0));
  return {
    rng,
    seed: seed ?? 0,
    day: 1,
    coins: 40,
    earned: 0,
    harvestedCount: 0,
    plantedCount: 0,
    wateredCount: 0,
    canWater: CAN_CAPACITY,
    weather: 'sunny', // today's weather: 'sunny' | 'rain' | 'cloudy'
    weatherLog: [], // one entry per finished day: 'sunny' | 'rain' | 'cloudy'
    tool: 'hand', // 'hand' | 'can' | 'shovel'
    selectedCrop: 'sproutbean',
    beds: Array.from({ length: BED_COUNT }, () => emptyBed()),
    seeds: { sproutbean: 2, sunpetal: 1, moonmelon: 1, emberpepper: 0, starberry: 0 },
    basket: { sproutbean: 0, sunpetal: 0, moonmelon: 0, emberpepper: 0, starberry: 0 },
    message: 'Welcome to Sunpetal Valley! Pick a seed, click a bed to plant it.',
    messageTimer: 0,
    over: false,
    // Season report, filled when the season ends.
    report: null,
  };
}

export function emptyBed() {
  return {
    crop: null, // crop id or null
    growth: 0, // watered days of growth so far
    moisture: 0, // 0 dry, 1 damp, 2 wet
    dryDays: 0, // consecutive days without water while planted
    wilted: false,
    justWatered: 0, // animation timer for droplets
    justPlanted: 0,
  };
}

export function bedCrop(bed) {
  return bed.crop ? cropById(bed.crop) : null;
}

export function bedReady(bed) {
  const crop = bedCrop(bed);
  return crop !== null && !bed.wilted && bed.growth >= crop.growDays;
}

// Growth stage 0..3 for drawing: 0 seed, 1 sprout, 2 growing, 3 ready.
export function bedStage(bed) {
  const crop = bedCrop(bed);
  if (!crop) return -1;
  if (bed.wilted) return -2;
  if (bed.growth >= crop.growDays) return 3;
  if (bed.growth === 0) return 0;
  return bed.growth * 2 >= crop.growDays ? 2 : 1;
}

export function setMessage(state, text) {
  state.message = text;
  state.messageTimer = 240; // frames the message stays highlighted
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seedCost) {
    setMessage(state, `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`);
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  state.selectedCrop = cropId;
  setMessage(state, `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`);
  return true;
}

export function plantSeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.crop) return false;
  const crop = cropById(state.selectedCrop);
  if (!crop) return false;
  if (state.seeds[crop.id] <= 0) {
    setMessage(state, `No ${crop.name} seeds left — buy more in the shop.`);
    return false;
  }
  state.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.growth = 0;
  bed.moisture = 0;
  bed.dryDays = 0;
  bed.wilted = false;
  bed.justPlanted = 30;
  state.plantedCount += 1;
  const left = daysLeft(state.day, SEASON_LENGTH);
  if (crop.growDays > left + 1) {
    setMessage(state, `Planted ${crop.name} — but it needs ${crop.growDays} watered days and only ${left + 1} days remain!`);
  } else {
    setMessage(state, `Planted ${crop.name}. Water it every day so it grows.`);
  }
  return true;
}

export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return false;
  if (state.canWater <= 0) {
    setMessage(state, 'The can is empty! Click the pond to refill it.');
    return false;
  }
  if (bed.moisture >= 2) {
    setMessage(state, 'That bed is already soaking wet.');
    return false;
  }
  state.canWater -= 1;
  bed.moisture = 2;
  bed.dryDays = 0;
  bed.justWatered = 45;
  state.wateredCount += 1;
  setMessage(state, bed.crop ? `Watered the ${bedCrop(bed).name}.` : 'Watered an empty bed — the soil is ready for seeds.');
  return true;
}

export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bedReady(bed)) return false;
  const crop = bedCrop(bed);
  state.basket[crop.id] += crop.yield;
  state.harvestedCount += crop.yield;
  state.beds[bedIndex] = emptyBed();
  setMessage(state, `Harvested ${crop.yield} ${crop.name}! Sell them in the basket.`);
  return true;
}

export function clearBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || (!bed.wilted && !bed.crop)) return false;
  const what = bed.wilted ? `Cleared the wilted ${bedCrop(bed).name}.` : 'Cleared the bed.';
  state.beds[bedIndex] = emptyBed();
  setMessage(state, what);
  return true;
}

export function refillCan(state) {
  if (state.canWater >= CAN_CAPACITY) {
    setMessage(state, 'The can is already full.');
    return false;
  }
  state.canWater = CAN_CAPACITY;
  setMessage(state, 'Refilled the watering can at the pond.');
  return true;
}

export function basketValue(state) {
  return CROPS.reduce((sum, c) => sum + state.basket[c.id] * c.sellPrice, 0);
}

export function basketCount(state) {
  return CROPS.reduce((sum, c) => sum + state.basket[c.id], 0);
}

export function sellBasket(state) {
  const value = basketValue(state);
  if (value <= 0) {
    setMessage(state, 'The basket is empty — harvest something first.');
    return false;
  }
  state.coins += value;
  state.earned += value;
  for (const c of CROPS) state.basket[c.id] = 0;
  setMessage(state, `Sold the harvest for ${value} coins!`);
  return true;
}

// Roll tonight's weather, then apply it when the day ends.
export function rollWeather(state) {
  const r = state.rng();
  if (r < RAIN_CHANCE) return 'rain';
  if (r < RAIN_CHANCE + 0.2) return 'cloudy';
  return 'sunny';
}

export function endDay(state) {
  if (state.over) return false;
  const tonight = rollWeather(state);
  state.weatherLog.push(tonight);
  const rained = tonight === 'rain';
  for (const bed of state.beds) {
    if (!bed.crop) {
      bed.moisture = rained ? 2 : Math.max(0, bed.moisture - 1);
      continue;
    }
    if (bed.wilted) continue;
    if (rained) bed.moisture = 2;
    if (bed.moisture > 0) {
      bed.growth += 1;
      bed.moisture -= 1;
      bed.dryDays = 0;
    } else {
      bed.dryDays += 1;
      if (bed.dryDays >= 2) bed.wilted = true;
    }
  }
  state.day += 1;
  // Tonight's roll becomes tomorrow's weather: a rainy night is followed by
  // a rainy-looking morning in the calendar, and the message says why.
  state.weather = tonight;
  if (state.day > SEASON_LENGTH) {
    state.over = true;
    state.report = buildReport(state);
    setMessage(state, 'The season is over! See how your garden did.');
  } else if (rained) {
    setMessage(state, `Day ${state.day}: rain fell overnight — every bed is watered!`);
  } else {
    setMessage(state, `Day ${state.day} of ${SEASON_LENGTH}. Water anything thirsty.`);
  }
  return true;
}

export function buildReport(state) {
  const best = CROPS.map((c) => ({ crop: c, count: state.basket[c.id] }))
    .sort((a, b) => b.count - a.count)[0];
  const grade =
    state.earned >= 400 ? 'Master Gardener' :
    state.earned >= 250 ? 'Green Thumb' :
    state.earned >= 120 ? 'Keen Grower' :
    state.earned >= 40 ? 'Sprouting Gardener' : 'Seedling';
  return {
    earned: state.earned,
    coins: state.coins,
    planted: state.plantedCount,
    harvested: state.harvestedCount,
    watered: state.wateredCount,
    bestCrop: best && best.count > 0 ? best.crop.name : '—',
    grade,
  };
}

// Advance per-frame timers (droplet and sprout animations, message fade).
export function tick(state) {
  if (state.messageTimer > 0) state.messageTimer -= 1;
  for (const bed of state.beds) {
    if (bed.justWatered > 0) bed.justWatered -= 1;
    if (bed.justPlanted > 0) bed.justPlanted -= 1;
  }
}
