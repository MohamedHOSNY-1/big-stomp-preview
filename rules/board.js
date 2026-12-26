// The grid: who can leave, by which way, and whom a giant sends away.

const atEdge = ({ w, h }, cell) => {
  const x = cell % w, y = Math.floor(cell / w);
  return x === 0 || y === 0 || x === w - 1 || y === h - 1;
};

/** The cells up, down, left and right of a cell. */
export function beside({ w, h }, cell) {
  const x = cell % w, y = Math.floor(cell / w), out = [];
  if (y > 0) out.push(cell - w);
  if (x > 0) out.push(cell - 1);
  if (x < w - 1) out.push(cell + 1);
  if (y < h - 1) out.push(cell + w);
  return out;
}

/** The shortest way over empty cells from a person to an edge cell, both included, or null. */
export function wayOut(state, cell) {
  const from = new Map([[cell, null]]), queue = [cell];
  for (const at of queue) {
    if (atEdge(state, at)) {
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

/** The cells of everyone who can leave now, lowest first. Searches inward from the edge once. */
export function leavers(state) {
  const seen = new Set(), queue = [], out = [];
  const visit = (cell) => {
    if (seen.has(cell)) return;
    seen.add(cell);
    (state.cells[cell] ? out : queue).push(cell);
  };
  for (let cell = 0; cell < state.cells.length; cell++) if (atEdge(state, cell)) visit(cell);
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
 * The cells of everyone the waiting giant sends away when he lands here: all of his color in his shadow, and the
 * nearest others of his color until they are three, six or nine. So the colors of a level always come out even.
 */
export function targets(state, cell) {
  const cells = shadow(state, cell), middle = cells[4], { w } = state;
  const far = (c) => (cells.includes(c) ? 0 : 1000 + Math.hypot((c % w) - (middle % w), Math.floor(c / w) - Math.floor(middle / w)));
  const his = state.cells.flatMap((p, c) => (p?.color === state.giant ? [c] : [])).sort((a, b) => far(a) - far(b) || a - b);
  const under = his.filter((c) => cells.includes(c)).length;
  return his.slice(0, Math.max(3, Math.ceil(under / 3) * 3)).sort((a, b) => a - b);
}
