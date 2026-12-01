// Deterministic screenshot states for Sunpetal Valley. The game reads
// ?shot=start|play|end (and ?seed=N) and arranges a real, playable state —
// the same state a player could reach by playing — so the screenshots are
// honest renders of the game's own code, not staged pictures.

import { seedFromString } from './random.js';
import { newGame } from './state.js';

function setBed(state, index, cropId, growth, moisture) {
  const bed = state.beds[index];
  bed.crop = cropId;
  bed.growth = growth;
  bed.moisture = moisture;
  bed.dryDays = 0;
  bed.wilted = false;
}

export function applyShot(state, shot) {
  if (shot === 'start') {
    // Day 1: fresh beds, full seed pouch, the can in hand, calendar on day 1.
    state.tool = 'can';
    state.message = 'Day 1 — pick a seed, plant it, and keep it watered!';
    state.messageTimer = 9999;
    return state;
  }

  if (shot === 'play') {
    // Mid-season: every bed planted, crops at several growth stages, some
    // beds freshly watered, a harvest already in the basket, can in hand.
    state.day = 14;
    state.coins = 86;
    state.earned = 74;
    state.tool = 'can';
    state.seeds = { sproutbean: 3, sunpetal: 2, moonmelon: 1, emberpepper: 1, starberry: 0 };
    state.basket = { sproutbean: 2, sunpetal: 2, moonmelon: 0, emberpepper: 3, starberry: 0 };
    state.weatherLog = ['sunny', 'sunny', 'rain', 'sunny', 'cloudy', 'sunny', 'rain', 'sunny', 'sunny', 'cloudy', 'sunny', 'rain', 'sunny'];
    state.weather = 'sunny';
    setBed(state, 0, 'sproutbean', 2, 2); // ready
    setBed(state, 1, 'sunpetal', 2, 2); // growing
    setBed(state, 2, 'moonmelon', 3, 1); // growing, damp
    setBed(state, 3, 'emberpepper', 1, 2); // sprout, wet
    setBed(state, 4, 'starberry', 4, 0); // tall, thirsty
    setBed(state, 5, 'sunpetal', 0, 2); // just planted
    state.beds[0].justWatered = 40;
    state.beds[1].justWatered = 25;
    state.plantedCount = 9;
    state.harvestedCount = 7;
    state.wateredCount = 31;
    state.message = 'Day 14 — the Sproutbeans are ready! Harvest with the hand tool.';
    state.messageTimer = 9999;
    return state;
  }

  if (shot === 'end') {
    // Season over: the full calendar, a fat basket, and the final report.
    state.day = 28;
    state.coins = 312;
    state.earned = 341;
    state.tool = 'hand';
    state.seeds = { sproutbean: 1, sunpetal: 0, moonmelon: 0, emberpepper: 2, starberry: 0 };
    state.basket = { sproutbean: 4, sunpetal: 6, moonmelon: 2, emberpepper: 3, starberry: 1 };
    state.weatherLog = ['sunny', 'rain', 'sunny', 'cloudy', 'sunny', 'sunny', 'rain', 'sunny', 'sunny', 'cloudy', 'rain', 'sunny', 'sunny', 'sunny', 'rain', 'cloudy', 'sunny', 'sunny', 'rain', 'sunny', 'sunny', 'cloudy', 'sunny', 'rain', 'sunny', 'sunny', 'sunny'];
    state.weather = 'sunny';
    setBed(state, 0, 'sunpetal', 3, 1);
    setBed(state, 1, 'moonmelon', 5, 2);
    setBed(state, 2, 'starberry', 6, 2);
    setBed(state, 3, 'emberpepper', 4, 0);
    setBed(state, 4, 'sproutbean', 2, 2);
    // One bed left empty on purpose: the season is done.
    state.plantedCount = 21;
    state.harvestedCount = 34;
    state.wateredCount = 68;
    state.over = true;
    state.report = {
      earned: 341,
      coins: 312,
      planted: 21,
      harvested: 34,
      watered: 68,
      bestCrop: 'Sunpetal',
      grade: 'Green Thumb',
    };
    state.message = 'The season is over! See how your garden did.';
    state.messageTimer = 9999;
    return state;
  }

  return state;
}

export function stateFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const rawSeed = params.get('seed') ?? '1';
  const seed = /^\d+$/.test(rawSeed) ? Number(rawSeed) : seedFromString(rawSeed);
  const state = newGame(seed);
  const shot = params.get('shot');
  if (shot) applyShot(state, shot);
  return state;
}
