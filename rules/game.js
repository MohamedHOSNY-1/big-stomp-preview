// One level: every move takes a state and gives a new state and the list of what happened.
import { shadow, targets, wayOut } from './board.js';

/** The bench has five places, on hard levels four, and more as help after losses. */
export function start(level, places = level.places ?? 5) {
  const w = level.rows[0].length, h = level.rows.length;
  const cells = [...level.rows.join('')].map((color, id) => (color === '.' ? null : { id, color }));
  return { w, h, cells, bench: [], places, giant: null, over: null };
}

const nothing = (state) => ({ state, events: [] });
const ids = (people) => people.map((p) => p.id);
const without = (cells, gone) => cells.map((p, cell) => (gone.includes(cell) ? null : p));

/**
 * Sends a person to the bench. Three of a color become a giant, who must be dropped before the next tap.
 * If they were the last of their color he has nobody to send away: he only dances, and the game goes on.
 */
export function tap(state, cell) {
  const person = state.cells[cell];
  if (state.over || state.giant || !person) return nothing(state);
  const way = wayOut(state, cell);
  if (!way) return { state, events: [{ type: 'blocked', id: person.id, cell }] };

  const bench = [...state.bench];
  const last = bench.map((p) => p.color).lastIndexOf(person.color);
  bench.splice(last < 0 ? bench.length : last + 1, 0, person);
  const next = { ...state, cells: without(state.cells, [cell]), bench };
  const events = [{ type: 'left', id: person.id, cell, way, bench: ids(bench) }];

  const same = bench.filter((p) => p.color === person.color);
  if (same.length === 3) {
    next.bench = bench.filter((p) => p.color !== person.color);
    next.giant = person.color;
    events.push({ type: 'matched', color: person.color, ids: ids(same), bench: ids(next.bench) });
    const crowd = next.cells.filter(Boolean);
    if (crowd.length && crowd.every((p) => p.color !== person.color)) {
      next.giant = null;
      events.push({ type: 'finished', color: person.color });
    }
  }
  return finish(next, events);
}

/** Lands the waiting giant. He sends away only his own color. */
export function drop(state, cell) {
  if (state.over || !state.giant) return nothing(state);
  const gone = targets(state, cell);
  const next = { ...state, cells: without(state.cells, gone), giant: null };
  return finish(next, [{ type: 'stomped', color: state.giant, cells: shadow(state, cell), ids: ids(gone.map((c) => state.cells[c])) }]);
}

/** Winning comes first: an empty crowd wins even with a full bench. */
function finish(state, events) {
  if (state.cells.every((p) => !p)) {
    events.push({ type: 'won', dance: state.giant });
    return { state: { ...state, giant: null, over: 'won' }, events };
  }
  if (!state.giant && state.bench.length >= state.places) {
    events.push({ type: 'lost' });
    return { state: { ...state, over: 'lost' }, events };
  }
  return { state, events };
}
