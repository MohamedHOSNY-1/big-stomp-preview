// Help for the player: more bench places after losses, and the good move the hand shows.
import { leavers } from './board.js';
import { drop, tap } from './game.js';

/** Bench places after this many losses in a row; usual is without any. With 2 per color and one more, a level cannot be lost. */
export function placesFor(colors, lossesInARow, usual = 5) {
  const safe = Math.max(usual, 2 * colors + 1);
  return Math.min(safe, usual + Math.max(0, lossesInARow - 1));
}

const count = (people, color) => people.filter((p) => p.color === color).length;
const canLeave = (state) => leavers(state).map((cell) => state.cells[cell]);

/** The first item with the highest score; scores are lists compared from left to right. */
function best(items, score) {
  let top = null, topScore = null;
  for (const item of items) {
    const s = score(item);
    const i = topScore ? s.findIndex((v, n) => v !== topScore[n]) : 0;
    if (!topScore || (i >= 0 && s[i] > topScore[i])) [top, topScore] = [item, s];
  }
  return top;
}

function goodTap(state) {
  const cells = leavers(state), free = canLeave(state);
  return best(cells, (cell) => {
    const { color } = state.cells[cell];
    return [count(state.bench, color), count(free, color), leavers(tap(state, cell).state).length];
  });
}

function goodDrop(state) {
  const centers = state.cells.map((_, cell) => cell).filter((cell) => {
    const x = cell % state.w, y = Math.floor(cell / state.w);
    return x > 0 && y > 0 && x < state.w - 1 && y < state.h - 1;
  });
  return best(centers, (cell) => {
    const after = drop(state, cell);
    const free = canLeave(after.state);
    const near = ['r', 'b', 'y', 'g'].map((color) => {
      const waiting = count(state.bench, color);
      return waiting + Math.min(3 - waiting, count(free, color));
    });
    return [after.state.over === 'won' ? 1 : 0, after.events[0].ids.length + 3 * Math.max(...near)];
  });
}

/** A good move now, or null when the level is over. */
export function hint(state) {
  if (state.over) return null;
  return state.giant ? { kind: 'drop', cell: goodDrop(state) } : { kind: 'tap', cell: goodTap(state) };
}
