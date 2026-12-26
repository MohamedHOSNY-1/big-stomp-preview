// The grid: who can leave, by which way, and whom a giant sends away.

/** People leave only over the front row, the one beside the bench. */
const inFront = ({ w, h }, cell) => cell >= w * (h - 1);

/** The cells up, down, left and right of a cell. */
export function beside({ w, h }, cell) {
  const x = cell % w, y = Math.floor(cell / w), out = [];
  if (y > 0) out.push(cell - w);
  if (x > 0) out.push(cell - 1);
  if (x < w - 1) out.push(cell + 1);
  if (y < h - 1) out.push(cell + w);
  return out;
}

/** The shortest way over empty cells from a person to the front row, both included, or null. */
export function wayOut(state, cell) {
  const from = new Map([[cell, null]]), queue = [cell];
  for (const at of queue) {
    if (inFront(state, at)) {
      const way = [];
      for (let c = at; c !== null; c = from.get(c)) way.unshift(c);
      return way;
    }
    for (const next of beside(state, at)) {
      if (from.has(next) || state.cells[next]) continue;
      from.set(next, at);
      queue.push(next);
    }
  }
  return null;
}

/** The cells of everyone who can leave now, lowest first. Searches inward from the front once. */
export function leavers(state) {
  const seen = new Set(), queue = [], out = [];
  const visit = (cell) => {
    if (seen.has(cell)) return;
    seen.add(cell);
    (state.cells[cell] ? out : queue).push(cell);
  };
  for (let cell = 0; cell < state.cells.length; cell++) if (inFront(state, cell)) visit(cell);
  for (const cell of queue) beside(state, cell).forEach(visit);
  return out.sort((a, b) => a - b);
}

/** The 3 by 3 cells of a giant aimed at this cell, moved so that all of them are on the board. */
export function shadow({ w, h }, cell) {
  const inside = (v, size) => Math.min(size - 2, Math.max(1, v));
  const cx = inside(cell % w, w), cy = inside(Math.floor(cell / w), h), out = [];
  for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) out.push(y * w + x);
  return out;
}

/**
 * Whom the giant takes when he lands here: { color, cells, seats }. His color is that of the person he is aimed at, or
 * the nearest one. All of that color in his shadow and on the bench (seats: their ids) go, and the nearest others of it
 * until they are three, six or nine. So the colors of a level always come out even.
 */
export function targets(state, cell) {
  const { w, cells, bench } = state, away = (a, b) => Math.hypot((a % w) - (b % w), Math.floor(a / w) - Math.floor(b / w));
  let aim = null;
  cells.forEach((p, c) => {
    if (p && (aim === null || away(c, cell) < away(aim, cell))) aim = c;
  });
  const { color } = cells[aim], under = shadow(state, cell), middle = under[4];
  const far = (c) => (under.includes(c) ? 0 : 1000) + away(c, middle);
  const his = cells.flatMap((p, c) => (p?.color === color ? [c] : [])).sort((a, b) => far(a) - far(b) || a - b);
  const seats = bench.filter((p) => p.color === color).map((p) => p.id);
  const sure = seats.length + Math.max(1, his.filter((c) => under.includes(c)).length);
  return { color, cells: his.slice(0, Math.ceil(sure / 3) * 3 - seats.length).sort((a, b) => a - b), seats };
}
