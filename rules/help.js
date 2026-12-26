// Help for the player: more bench places after losses, and the good move the hand shows.
import { leavers, targets } from './board.js';
import { FULL, tap } from './game.js';

/** Bench places after this many losses in a row; usual is without any. With 2 per color and one more, a level cannot be lost. */
export function placesFor(colors, lossesInARow, usual = 5) {
  const safe = Math.max(usual, 2 * colors + 1);
  return Math.min(safe, usual + Math.max(0, lossesInARow - 1));
}

const count = (people, color) => people.filter((p) => p.color === color).length;

/** Who can leave now, the most promising first: a color that can be finished, then one that waits on the bench. */
export function promising(state) {
  const cells = leavers(state), free = cells.map((cell) => state.cells[cell]);
  const worth = (cell) => {
    const { color } = state.cells[cell], waiting = count(state.bench, color), open = count(free, color);
    return (waiting + open >= 3 ? 100 : 0) + waiting * 20 + open;
  };
  return cells.map((cell) => [cell, worth(cell)]).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
}

/** An order of taps that wins without the giant, or null when none is found within so many tries. */
export function solve(state, tries = 4000) {
  const seen = new Set();
  let left = tries;
  function go(s) {
    if (s.over) return s.over === 'won' ? [] : null;
    const key = s.cells.map((p) => (p ? 1 : 0)).join('') + s.bench.map((p) => p.color).sort().join('');
    if (seen.has(key) || left-- <= 0) return null;
    seen.add(key);
    for (const [cell] of promising(s)) {
      const rest = go(tap(s, cell).state);
      if (rest) return [cell, ...rest];
    }
    return null;
  }
  return go({ ...state, charge: -1000 }); // Never ready, so a full bench counts as lost.
}

/** Where the giant frees most of the bench, and then takes most of the crowd. */
function goodSpot(state) {
  let top = null, most = -1;
  state.cells.forEach((p, cell) => {
    if (!p) return;
    const { cells, seats } = targets(state, cell), worth = seats.length * 10 + cells.length;
    if (worth > most) [top, most] = [cell, worth];
  });
  return top;
}

/** A good move now, or null when the level is over. teach: a first level, so finish one color after the other and show the giant soon. */
export function hint(state, teach = false) {
  if (state.over) return null;
  if (state.giant) return { kind: 'drop', cell: goodSpot(state) };
  const ready = state.charge >= FULL, him = { kind: 'call', cell: null };
  if (ready && (teach || state.bench.length >= state.places)) return him;
  const order = teach ? null : solve(state);
  if (order) return { kind: 'tap', cell: order[0] };
  return ready ? him : { kind: 'tap', cell: promising(state)[0][0] };
}
