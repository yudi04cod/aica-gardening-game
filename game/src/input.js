// Input for Sunpetal Valley: mouse clicks on beds, tools, shop, pond and
// buttons, plus keyboard shortcuts. This module only translates raw events
// into named actions; main.js decides what each action does.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Convert a pointer event on the canvas to logical 1280x800 coordinates.
export function toLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

export function inside(point, rect) {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.w &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.h
  );
}

// A tiny hit-test registry: render.js registers every clickable rectangle
// with a name each frame, and input resolves a click to the topmost name.
export function createHitMap() {
  return { items: [] };
}

export function hitAdd(map, name, rect) {
  map.items.push({ name, rect });
}

export function hitClear(map) {
  map.items.length = 0;
}

// Last registered wins, so later (foreground) rectangles take precedence.
export function hitAt(map, point) {
  for (let i = map.items.length - 1; i >= 0; i -= 1) {
    const item = map.items[i];
    if (inside(point, item.rect)) return item.name;
  }
  return null;
}

// Keyboard shortcuts, returned as action names or null.
export function keyAction(event) {
  const k = event.key;
  if (k >= '1' && k <= '5') return `seed-${Number(k) - 1}`;
  switch (k.toLowerCase()) {
    case 'h': return 'tool-hand';
    case 'c': return 'tool-can';
    case 'x': return 'tool-shovel';
    case ' ': case 'enter': return 'end-day';
    case 'r': return 'restart';
    case 's': return 'sell';
    case 'p': return 'refill';
    default: return null;
  }
}
