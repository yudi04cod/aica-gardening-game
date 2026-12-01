// All drawing for Sunpetal Valley on one 1280x800 canvas: the sky and lawn,
// six soil beds with crops at their growth stages, the season calendar, the
// tool belt, the seed shop, the harvest basket and the gardener holding her
// watering can. Pure canvas shapes — no images, no network, no fonts beyond
// the system sans-serif stack.

import { CROPS, cropById, daysRemaining } from './crops.js';
import { SEASON_LENGTH, basketCount, basketValue, bedCrop, bedReady, bedStage } from './state.js';
import { hitAdd } from './input.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Fixed layout, in logical pixels. main.js reuses these rects for hit tests.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 56 },
  calendar: { x: 16, y: 64, w: 1248, h: 36 },
  garden: { x: 16, y: 108, w: 1020, h: 420 },
  pond: { x: 1052, y: 108, w: 212, h: 420 },
  message: { x: 16, y: 534, w: 1248, h: 26 },
  tools: { x: 16, y: 568, w: 260, h: 216 },
  shop: { x: 292, y: 568, w: 600, h: 216 },
  basket: { x: 908, y: 568, w: 356, h: 216 },
};

const BED_W = 316;
const BED_H = 196;
const BED_GAP_X = 36;
const BED_GAP_Y = 28;

export function bedRect(index) {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return {
    x: LAYOUT.garden.x + col * (BED_W + BED_GAP_X),
    y: LAYOUT.garden.y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function soilColor(moisture) {
  if (moisture >= 2) return '#4a2f1d';
  if (moisture === 1) return '#6b4426';
  return '#8a5a33';
}

function drawSkyAndLawn(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, '#aee3ff');
  sky.addColorStop(0.55, '#cfeec9');
  sky.addColorStop(1, '#8fce6e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 560);
  // Rolling lawn stripes.
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.ellipse(180 + i * 260, 540, 260, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills and a sun.
  ctx.fillStyle = '#7cc46a';
  ctx.beginPath();
  ctx.ellipse(150, 150, 420, 90, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1150, 130, 380, 80, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(1180, 66, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,77,0.35)';
  ctx.beginPath();
  ctx.arc(1180, 66, 46, 0, Math.PI * 2);
  ctx.fill();
}

function drawCalendar(ctx, state) {
  const { x, y, w, h } = LAYOUT.calendar;
  const cellW = w / SEASON_LENGTH;
  text(ctx, 'SPRING', x, y + h / 2, 13, '#2c4a22', 'left', true);
  const startX = x + 64;
  const usable = w - 64;
  const cw = usable / SEASON_LENGTH;
  for (let d = 1; d <= SEASON_LENGTH; d += 1) {
    const cx = startX + (d - 1) * cw;
    const past = d < state.day;
    const current = d === state.day;
    const weather = state.weatherLog[d - 1];
    ctx.fillStyle = current ? '#ffe9a8' : past ? '#ffffff' : '#eef3e4';
    ctx.strokeStyle = current ? '#d99a00' : '#9db98a';
    ctx.lineWidth = current ? 2.5 : 1;
    roundRect(ctx, cx + 1, y + 3, cw - 2, h - 6, 5);
    ctx.fill();
    ctx.stroke();
    text(ctx, String(d), cx + cw / 2, y + h / 2 - (weather ? 4 : 0), 11, '#33402a', 'center', current);
    if (weather === 'rain') {
      ctx.fillStyle = '#3a86d8';
      ctx.beginPath();
      ctx.arc(cx + cw / 2, y + h - 9, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (weather === 'cloudy') {
      ctx.fillStyle = '#8a97a3';
      ctx.beginPath();
      ctx.arc(cx + cw / 2, y + h - 9, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTopBar(ctx, state) {
  const { x, y, w, h } = LAYOUT.topBar;
  ctx.fillStyle = '#2c4a22';
  ctx.fillRect(x, y, w, h);
  text(ctx, '☀ Sunpetal Valley', x + 16, y + h / 2, 22, '#ffe9a8', 'left', true);
  text(ctx, `Day ${Math.min(state.day, SEASON_LENGTH)} / ${SEASON_LENGTH}`, x + 300, y + h / 2, 18, '#ffffff');
  text(ctx, `🪙 ${state.coins} coins`, x + 470, y + h / 2, 18, '#ffd94d', 'left', true);
  text(ctx, `Earned ${state.earned}c`, x + 640, y + h / 2, 15, '#cfeec9');
  const weatherIcon = state.weather === 'rain' ? '🌧 Rain' : state.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny';
  text(ctx, weatherIcon, x + 800, y + h / 2, 16, '#ffffff');
  // End Day button.
  ctx.fillStyle = '#e8a13a';
  roundRect(ctx, x + 1060, y + 9, 200, 38, 9);
  ctx.fill();
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, state.over ? 'Season over' : 'End Day  ⏎', x + 1160, y + h / 2, 17, '#241a05', 'center', true);
}

function drawPlant(ctx, cx, baseY, crop, stage, time) {
  // stage: -2 wilted, 0 seed, 1 sprout, 2 growing, 3 ready.
  const sway = Math.sin(time / 500 + cx) * 2;
  if (stage === -2) {
    ctx.strokeStyle = '#7a5a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx - 8, baseY - 14, cx - 16, baseY - 8);
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + 9, baseY - 12, cx + 15, baseY - 4);
    ctx.stroke();
    text(ctx, '🥀 wilted', cx, baseY - 26, 12, '#5a3a1a', 'center', true);
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 2, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 3);
    ctx.quadraticCurveTo(cx - 5, baseY - 12, cx - 9, baseY - 13);
    ctx.moveTo(cx, baseY - 3);
    ctx.quadraticCurveTo(cx + 5, baseY - 12, cx + 9, baseY - 13);
    ctx.stroke();
    return;
  }
  const h = crop.height * (stage === 1 ? 0.45 : stage === 2 ? 0.75 : 1);
  const topY = baseY - h;
  // Stem.
  ctx.strokeStyle = '#2f7d33';
  ctx.lineWidth = stage === 1 ? 3 : 5;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - h * 0.55, cx + sway * 1.4, topY);
  ctx.stroke();
  // Leaves.
  ctx.fillStyle = crop.leaf;
  const leafY = baseY - h * 0.55;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * 13, leafY, 13, 6, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 2) {
    ctx.beginPath();
    ctx.ellipse(cx - sway * 0.5, baseY - h * 0.8, 10, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fruit / flower at stage 3 (a few at stage 2 as buds).
  if (stage >= 2) {
    const fruits = stage === 3 ? 3 : 1;
    for (let i = 0; i < fruits; i += 1) {
      const fx = cx + (i - 1) * 16 + sway;
      const fy = topY + 8 + (i % 2) * 12;
      drawFruit(ctx, crop, fx, fy, stage === 3 ? 1 : 0.6);
    }
  }
}

function drawFruit(ctx, crop, x, y, scale) {
  ctx.fillStyle = crop.fruit;
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  if (crop.fruitShape === 'flower') {
    for (let p = 0; p < 6; p += 1) {
      const a = (p / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 8 * scale, y + Math.sin(a) * 8 * scale, 6 * scale, 6 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e07b1f';
    ctx.beginPath();
    ctx.arc(x, y, 5 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.fruitShape === 'melon') {
    ctx.beginPath();
    ctx.ellipse(x, y, 13 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a7a3a';
    ctx.beginPath();
    ctx.ellipse(x, y, 8 * scale, 6 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (crop.fruitShape === 'pepper') {
    ctx.beginPath();
    ctx.ellipse(x, y, 5 * scale, 10 * scale, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.fruitShape === 'berry') {
    ctx.beginPath();
    ctx.arc(x, y, 7 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8e2a68';
    ctx.beginPath();
    ctx.arc(x - 2 * scale, y - 2 * scale, 2 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // pod
    ctx.beginPath();
    ctx.ellipse(x, y, 4 * scale, 11 * scale, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBed(ctx, state, index, time, hits) {
  const rect = bedRect(index);
  const bed = state.beds[index];
  const crop = bedCrop(bed);
  const stage = bedStage(bed);
  hitAdd(hits, `bed-${index}`, rect);
  // Wooden frame.
  ctx.fillStyle = '#7a5230';
  roundRect(ctx, rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8, 12);
  ctx.fill();
  // Soil.
  ctx.fillStyle = soilColor(bed.moisture);
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
  ctx.fill();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    const fy = rect.y + (rect.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, fy);
    ctx.lineTo(rect.x + rect.w - 10, fy);
    ctx.stroke();
  }
  // Moisture sheen.
  if (bed.moisture >= 2) {
    ctx.fillStyle = 'rgba(120,180,255,0.18)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fill();
  }
  // Plants: one per bed, centred, or a 2x2 cluster for a fuller look.
  if (crop) {
    const spots = crop.id === 'moonmelon' ? [[0.5, 0.62]] : [[0.32, 0.6], [0.68, 0.6], [0.5, 0.34]];
    for (const [fx, fy] of spots) {
      drawPlant(ctx, rect.x + rect.w * fx, rect.y + rect.h * fy + 34, crop, stage, time);
    }
    if (stage === 3) {
      ctx.fillStyle = '#fff3c4';
      ctx.strokeStyle = '#8a5a00';
      ctx.lineWidth = 1.5;
      roundRect(ctx, rect.x + rect.w / 2 - 78, rect.y + 8, 156, 24, 12);
      ctx.fill();
      ctx.stroke();
      text(ctx, `✓ Ready: ${crop.name}`, rect.x + rect.w / 2, rect.y + 20, 12, '#5a3a00', 'center', true);
    } else if (bed.wilted) {
      text(ctx, 'wilted — shovel it out', rect.x + rect.w / 2, rect.y + rect.h - 14, 12, '#ffe0b0', 'center', true);
    } else {
      const left = daysRemaining(crop, bed);
      const pct = Math.round((bed.growth / crop.growDays) * 100);
      text(ctx, `${crop.name} · ${pct}% · ${left}d left · ${bed.moisture === 0 ? 'thirsty!' : 'watered'}`, rect.x + rect.w / 2, rect.y + rect.h - 14, 12, '#ffe9c4', 'center', true);
    }
  } else {
    text(ctx, 'empty bed', rect.x + rect.w / 2, rect.y + rect.h / 2 - 8, 15, 'rgba(255,233,196,0.75)', 'center');
    text(ctx, 'pick a seed, then click to plant', rect.x + rect.w / 2, rect.y + rect.h / 2 + 14, 12, 'rgba(255,233,196,0.6)', 'center');
  }
  // Watering droplets animation.
  if (bed.justWatered > 0) {
    const drops = 5;
    for (let i = 0; i < drops; i += 1) {
      const dx = rect.x + 40 + i * 55 + Math.sin(time / 90 + i) * 6;
      const dy = rect.y + 30 + ((45 - bed.justWatered) * 2.4 + i * 9) % 120;
      ctx.fillStyle = '#7ec8ff';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 3.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Bed number tag.
  text(ctx, `Bed ${index + 1}`, rect.x + 10, rect.y + 16, 11, 'rgba(255,233,196,0.8)');
}

function drawPond(ctx, state, hits) {
  const { x, y, w, h } = LAYOUT.pond;
  hitAdd(hits, 'pond', { x, y, w, h });
  ctx.fillStyle = '#5aa7d6';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = '#7ec8ef';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 70, 70, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a5dcf5';
  ctx.beginPath();
  ctx.ellipse(x + w / 2 - 24, y + 60, 30, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Reeds and stones.
  ctx.strokeStyle = '#2f7d33';
  ctx.lineWidth = 4;
  for (const [rx, ry, lean] of [[x + 20, y + h - 30, -8], [x + 34, y + h - 22, 6], [x + w - 26, y + h - 34, 8]]) {
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + lean, ry - 40, rx + lean * 1.6, ry - 64);
    ctx.stroke();
  }
  ctx.fillStyle = '#9aa0a6';
  ctx.beginPath();
  ctx.arc(x + w - 40, y + h - 24, 12, 0, Math.PI * 2);
  ctx.arc(x + w - 62, y + h - 18, 8, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '💧 The Pond', x + w / 2, y + 150, 20, '#ffffff', 'center', true);
  text(ctx, 'Click to refill', x + w / 2, y + 178, 14, '#eaf6ff', 'center');
  text(ctx, 'your watering can', x + w / 2, y + 200, 14, '#eaf6ff', 'center');
  text(ctx, `Can: ${state.canWater} / ${6} 💧`, x + w / 2, y + 240, 16, '#ffffff', 'center', true);
  // Water level bar.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, x + 36, y + 258, w - 72, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#7ec8ff';
  roundRect(ctx, x + 36, y + 258, (w - 72) * (state.canWater / 6), 14, 7);
  ctx.fill();
  text(ctx, 'Rain also waters', x + w / 2, y + 288, 13, '#dcefff', 'center');
  text(ctx, 'every bed for free.', x + w / 2, y + 308, 13, '#dcefff', 'center');
  // A frog for charm.
  ctx.fillStyle = '#4da34a';
  ctx.beginPath();
  ctx.arc(x + 52, y + h - 64, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 42, y + h - 78, 6, 0, Math.PI * 2);
  ctx.arc(x + 62, y + h - 78, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + 42, y + h - 78, 2.5, 0, Math.PI * 2);
  ctx.arc(x + 62, y + h - 78, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawGardener(ctx, state, time) {
  // The gardener stands at the right of the bottom panel, watering can in hand.
  // Kept inside the 1280-wide canvas: body centre 1175, can reaching to ~1245.
  const gx = 1175;
  const gy = 688;
  const bob = Math.sin(time / 600) * 2;
  // Legs.
  ctx.strokeStyle = '#3a5a8c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(gx - 8, gy + 10);
  ctx.lineTo(gx - 10, gy + 44);
  ctx.moveTo(gx + 8, gy + 10);
  ctx.lineTo(gx + 10, gy + 44);
  ctx.stroke();
  // Body (apron).
  ctx.fillStyle = '#5a8f3e';
  roundRect(ctx, gx - 20, gy - 28 + bob, 40, 42, 10);
  ctx.fill();
  ctx.fillStyle = '#f2e3c6';
  roundRect(ctx, gx - 14, gy - 28 + bob, 28, 30, 6);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(gx, gy - 40 + bob, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(gx, gy - 48 + bob, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(gx, gy - 50 + bob, 12, Math.PI, 0);
  ctx.fill();
  // Arm reaching forward, holding the watering can.
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(gx + 12, gy - 16 + bob);
  ctx.lineTo(gx + 34, gy - 2 + bob);
  ctx.stroke();
  drawWateringCan(ctx, gx + 46, gy - 6 + bob, state.tool === 'can');
  text(ctx, 'Mira the gardener', gx, gy + 62, 12, '#33402a', 'center', true);
  text(ctx, 'can in hand, always', gx, gy + 80, 11, '#6b7a5e', 'center');
}

function drawWateringCan(ctx, x, y, active) {
  // A classic metal can: body, spout tilted down, handle arc.
  ctx.fillStyle = active ? '#7ec8ff' : '#8fa3b0';
  ctx.strokeStyle = '#5a6b78';
  ctx.lineWidth = 2;
  roundRect(ctx, x - 16, y - 14, 30, 26, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 13, y - 6);
  ctx.lineTo(x + 30, y + 6);
  ctx.lineTo(x + 30, y + 10);
  ctx.lineTo(x + 12, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Rose (sprinkler head).
  ctx.fillStyle = '#6b7f8e';
  ctx.beginPath();
  ctx.arc(x + 31, y + 9, 5, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.beginPath();
  ctx.arc(x - 1, y - 14, 11, Math.PI, Math.PI * 2);
  ctx.stroke();
  if (active) {
    ctx.fillStyle = '#7ec8ff';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + 33 + i * 4, y + 20 + i * 9, 2.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBottomPanel(ctx, state, hits) {
  ctx.fillStyle = '#f4ead2';
  ctx.fillRect(0, 560, VIEW_W, 240);
  ctx.fillStyle = '#2c4a22';
  ctx.fillRect(0, 560, VIEW_W, 3);

  // ---- Tools ----
  const tools = LAYOUT.tools;
  text(ctx, 'Tools  (H / C / X)', tools.x, tools.y + 12, 14, '#2c4a22', 'left', true);
  const toolDefs = [
    { id: 'hand', label: '✋ Hand', hint: 'plant · harvest' },
    { id: 'can', label: '🚿 Watering can', hint: `water · ${state.canWater}/6 left` },
    { id: 'shovel', label: '🪓 Shovel', hint: 'clear wilted beds' },
  ];
  toolDefs.forEach((t, i) => {
    const r = { x: tools.x, y: tools.y + 28 + i * 58, w: 240, h: 50 };
    hitAdd(hits, `tool-${t.id}`, r);
    const active = state.tool === t.id;
    ctx.fillStyle = active ? '#ffe9a8' : '#ffffff';
    ctx.strokeStyle = active ? '#d99a00' : '#b9c4a8';
    ctx.lineWidth = active ? 2.5 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.stroke();
    text(ctx, t.label, r.x + 12, r.y + 18, 16, '#2c4a22', 'left', true);
    text(ctx, t.hint, r.x + 12, r.y + 36, 12, '#6b7a5e');
  });

  // ---- Seed shop ----
  const shop = LAYOUT.shop;
  text(ctx, 'Seed Shop — click a seed to select it, then click a bed', shop.x, shop.y + 12, 14, '#2c4a22', 'left', true);
  CROPS.forEach((crop, i) => {
    const r = { x: shop.x + i * 118, y: shop.y + 28, w: 110, h: 172 };
    hitAdd(hits, `shop-${crop.id}`, r);
    const selected = state.selectedCrop === crop.id;
    const owned = state.seeds[crop.id];
    const afford = state.coins >= crop.seedCost;
    ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
    ctx.strokeStyle = selected ? '#d99a00' : '#b9c4a8';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.stroke();
    drawFruit(ctx, crop, r.x + r.w / 2, r.y + 34, 1.6);
    text(ctx, crop.name, r.x + r.w / 2, r.y + 62, 13, '#2c4a22', 'center', true);
    text(ctx, `${crop.seedCost}c / seed`, r.x + r.w / 2, r.y + 82, 12, afford ? '#2c4a22' : '#b03a2a', 'center', true);
    text(ctx, `${crop.growDays}d · ${crop.yield}×${crop.sellPrice}c`, r.x + r.w / 2, r.y + 100, 11, '#6b7a5e', 'center');
    text(ctx, `Owned: ${owned}`, r.x + r.w / 2, r.y + 120, 12, owned > 0 ? '#2c4a22' : '#b03a2a', 'center', true);
    const daysLeft = SEASON_LENGTH - state.day + 1;
    if (crop.growDays > daysLeft) {
      text(ctx, '⚠ too late!', r.x + r.w / 2, r.y + 140, 11, '#b03a2a', 'center', true);
    } else {
      text(ctx, 'Buy: click twice', r.x + r.w / 2, r.y + 140, 11, '#8a97a3', 'center');
    }
    text(ctx, `[${i + 1}]`, r.x + r.w / 2, r.y + 158, 11, '#8a97a3', 'center');
  });
  text(ctx, 'Click once to select · click again to buy one more seed', shop.x, shop.y + 206, 12, '#6b7a5e');

  // ---- Harvest basket ----
  const basket = LAYOUT.basket;
  text(ctx, 'Harvest Basket', basket.x, basket.y + 12, 14, '#2c4a22', 'left', true);
  let bx = basket.x;
  let any = false;
  for (const crop of CROPS) {
    const n = state.basket[crop.id];
    if (n > 0) {
      any = true;
      drawFruit(ctx, crop, bx + 16, basket.y + 46, 1.2);
      text(ctx, `×${n}`, bx + 30, basket.y + 46, 14, '#2c4a22', 'left', true);
      bx += 64;
    }
  }
  if (!any) text(ctx, 'Nothing harvested yet.', basket.x, basket.y + 46, 13, '#8a97a3');
  text(ctx, `${basketCount(state)} crops · worth ${basketValue(state)}c`, basket.x, basket.y + 76, 13, '#2c4a22');
  const sellRect = { x: basket.x, y: basket.y + 92, w: 170, h: 40 };
  hitAdd(hits, 'sell', sellRect);
  ctx.fillStyle = basketValue(state) > 0 ? '#4da34a' : '#b9c4a8';
  roundRect(ctx, sellRect.x, sellRect.y, sellRect.w, sellRect.h, 9);
  ctx.fill();
  text(ctx, `Sell harvest (S)`, sellRect.x + sellRect.w / 2, sellRect.y + 20, 14, '#ffffff', 'center', true);
  // Seed pouch summary (per-crop counts already show on the shop cards).
  const seedsOwned = CROPS.reduce((s, c) => s + state.seeds[c.id], 0);
  text(ctx, `Seed pouch: ${seedsOwned} seeds`, basket.x, basket.y + 156, 13, '#2c4a22');
}

function drawMessage(ctx, state) {
  const { x, y, w, h } = LAYOUT.message;
  ctx.fillStyle = state.messageTimer > 0 ? '#fff3c4' : '#f4ead2';
  ctx.fillRect(x, y, w, h);
  text(ctx, state.over ? 'The season is over — see how your garden did!' : state.message, x + 8, y + h / 2, 14, '#2c4a22');
  const daysLeft = SEASON_LENGTH - state.day + 1;
  text(ctx, state.over ? 'Season complete' : `${daysLeft} days left in the season`, x + w - 8, y + h / 2, 13, '#6b7a5e', 'right');
}

function drawEndDayButton(ctx, state, hits) {
  // Same rectangle the top bar paints: x 1060, y 9, 200 by 38.
  const r = { x: 1060, y: 9, w: 200, h: 38 };
  hitAdd(hits, 'end-day', r);
}

function drawSeasonReport(ctx, state, hits) {
  ctx.fillStyle = 'rgba(20,30,15,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const box = { x: 340, y: 130, w: 600, h: 480 };
  ctx.fillStyle = '#fbf6e8';
  roundRect(ctx, box.x, box.y, box.w, box.h, 18);
  ctx.fill();
  ctx.strokeStyle = '#d99a00';
  ctx.lineWidth = 3;
  ctx.stroke();
  const r = state.report;
  text(ctx, '🌻 Season Complete!', box.x + box.w / 2, box.y + 52, 32, '#2c4a22', 'center', true);
  text(ctx, r.grade, box.x + box.w / 2, box.y + 96, 22, '#b07d00', 'center', true);
  const rows = [
    ['Coins earned', `${r.earned}c`],
    ['Coins in purse', `${r.coins}c`],
    ['Seeds planted', String(r.planted)],
    ['Crops harvested', String(r.harvested)],
    ['Beds watered', String(r.watered)],
    ['Best crop', r.bestCrop],
  ];
  rows.forEach(([label, value], i) => {
    const ry = box.y + 150 + i * 38;
    text(ctx, label, box.x + 60, ry, 17, '#33402a');
    text(ctx, value, box.x + box.w - 60, ry, 17, '#2c4a22', 'right', true);
  });
  text(ctx, 'Thanks for gardening in Sunpetal Valley.', box.x + box.w / 2, box.y + 400, 15, '#6b7a5e', 'center');
  const again = { x: box.x + box.w / 2 - 110, y: box.y + 420, w: 220, h: 44 };
  hitAdd(hits, 'restart', again);
  ctx.fillStyle = '#4da34a';
  roundRect(ctx, again.x, again.y, again.w, again.h, 10);
  ctx.fill();
  text(ctx, 'Play again  (R)', again.x + again.w / 2, again.y + 22, 17, '#ffffff', 'center', true);
}

export function render(ctx, state, hits, time) {
  drawSkyAndLawn(ctx);
  drawTopBar(ctx, state);
  drawEndDayButton(ctx, state, hits);
  drawCalendar(ctx, state);
  for (let i = 0; i < state.beds.length; i += 1) drawBed(ctx, state, i, time, hits);
  drawPond(ctx, state, hits);
  drawBottomPanel(ctx, state, hits);
  drawMessage(ctx, state);
  drawGardener(ctx, state, time);
  if (state.over) drawSeasonReport(ctx, state, hits);
}
