// Sunpetal Valley — entry point. Boots the canvas, wires mouse and keyboard
// to the garden, and runs the frame loop: tick the state, draw the world.
// No network, no storage, no build step: open game/index.html from any
// static server and play.

import { CROPS, cropById } from './crops.js';
import { createHitMap, hitAt, hitClear, keyAction, toLogical } from './input.js';
import { render } from './render.js';
import {
  buySeed,
  clearBed,
  endDay,
  harvestBed,
  newGame,
  plantSeed,
  refillCan,
  sellBasket,
  setMessage,
  tick,
  waterBed,
  bedReady,
} from './state.js';
import { stateFromQuery } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

let state = stateFromQuery();
const hits = createHitMap();
let hover = null;

function announce() {
  status.textContent =
    `Day ${state.day} of 28, ${state.coins} coins. ` +
    `Tool: ${state.tool}. ${state.message}`;
}

function doAction(action) {
  if (action === null) return;
  if (action === 'restart') {
    state = newGame(state.seed || 1);
    setMessage(state, 'A fresh season begins — good luck, gardener!');
    announce();
    return;
  }
  if (state.over && action !== 'restart') return;

  if (action === 'end-day') {
    endDay(state);
  } else if (action === 'sell') {
    sellBasket(state);
  } else if (action === 'refill' || action === 'pond') {
    refillCan(state);
  } else if (action === 'tool-hand' || action === 'tool-can' || action === 'tool-shovel') {
    state.tool = action.slice(5);
    setMessage(state, `Tool: ${state.tool === 'can' ? 'watering can' : state.tool}.`);
  } else if (action.startsWith('seed-')) {
    const crop = CROPS[Number(action.slice(5))];
    if (crop) {
      state.selectedCrop = crop.id;
      state.tool = 'hand';
      setMessage(state, `Selected ${crop.name} seeds — click a bed to plant.`);
    }
  } else if (action.startsWith('shop-')) {
    const cropId = action.slice(5);
    const crop = cropById(cropId);
    if (!crop) return;
    if (state.selectedCrop === cropId && state.seeds[cropId] > 0) {
      // Clicking the already-selected seed buys one more.
      buySeed(state, cropId);
    } else {
      state.selectedCrop = cropId;
      state.tool = 'hand';
      if (state.seeds[cropId] <= 0) buySeed(state, cropId);
      else setMessage(state, `Selected ${crop.name} seeds — click a bed to plant.`);
    }
  } else if (action.startsWith('bed-')) {
    const index = Number(action.slice(4));
    const bed = state.beds[index];
    if (!bed) return;
    if (state.tool === 'can') {
      waterBed(state, index);
    } else if (state.tool === 'shovel') {
      clearBed(state, index);
    } else if (bedReady(bed)) {
      harvestBed(state, index);
    } else if (bed.crop) {
      setMessage(state, bed.wilted
        ? 'That crop wilted. Grab the shovel (X) to clear the bed.'
        : 'Not ready yet — keep it watered and it will grow.');
    } else {
      plantSeed(state, index);
    }
  }
  announce();
}

canvas.addEventListener('pointermove', (event) => {
  hover = toLogical(canvas, event);
});

canvas.addEventListener('pointerdown', (event) => {
  const point = toLogical(canvas, event);
  const action = hitAt(hits, point);
  doAction(action);
});

window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key === 'Enter') event.preventDefault();
  doAction(keyAction(event));
});

function frame(time) {
  tick(state);
  hitClear(hits);
  render(ctx, state, hits, time);
  // Hover cursor: a watering can over beds when the can is the active tool.
  canvas.style.cursor = state.tool === 'can' ? 'crosshair' : 'default';
  requestAnimationFrame(frame);
}

announce();
// A handle for automated play-testing (screenshots, self-tests): the live
// state and the action entry point, read-only from outside the page.
window.__garden = {
  get state() { return state; },
  act: doAction,
};
requestAnimationFrame(frame);
