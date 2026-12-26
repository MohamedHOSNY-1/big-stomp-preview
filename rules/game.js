// One level: every move takes a state and gives a new state and the list of what happened.
import { shadow, targets, wayOut } from './board.js';

/** So many threes make the giant ready. */
export const FULL = 3;

/** The bench has five places, on hard levels four, and more as help after losses. */
export function start(level, places = level.places ?? 5) {
  const w = level.rows[0].length, h = level.rows.length;
  const cells = [...level.rows.join('')].map((color, id) => (color === '.' ? null : { id, color }));
  return { w, h, cells, bench: [], places, charge: level.charge ?? 0, giant: false, over: null };
}

const nothing = (state) => ({ state, events: [] });
const ids = (people) => people.map((p) => p.id);
const without = (cells, gone) => cells.map((p, cell) => (gone.includes(cell) ? null : p));

/** Sends a person to the bench. Three of a color leave it together and bring the giant one step closer. */
export function tap(state, cell) {
  const person = state.cells[cell];
  if (state.over || state.giant || !person) return nothing(state);
  if (state.bench.length >= state.places) return { state, events: [{ type: 'full' }] };
  const way = wayOut(state, cell);
  if (!way) return { state, events: [{ type: 'blocked', id: person.id, cell }] };

  const bench = [...state.bench], last = bench.map((p) => p.color).lastIndexOf(person.color);
  bench.splice(last < 0 ? bench.length : last + 1, 0, person);
  const next = { ...state, cells: without(state.cells, [cell]), bench };
  const events = [{ type: 'left', id: person.id, cell, way, bench: ids(bench) }];

  const same = bench.filter((p) => p.color === person.color);
  if (same.length === 3) {
    next.bench = bench.filter((p) => p.color !== person.color);
    next.charge = Math.min(FULL, state.charge + 1);
    events.push({ type: 'matched', color: person.color, ids: ids(same), bench: ids(next.bench), charge: next.charge });
  }
  return finish(next, events, person.color);
}

/** Calls the giant when he is ready. He must be dropped before the next tap. */
export function call(state) {
  if (state.over || state.giant || state.charge < FULL) return nothing(state);
  return { state: { ...state, giant: true, charge: 0 }, events: [{ type: 'called' }] };
}

/** Lands the giant. He takes one color, from the crowd and from the bench, always in threes. */
export function drop(state, cell) {
  if (state.over || !state.giant) return nothing(state);
  const { color, cells, seats } = targets(state, cell);
  const next = { ...state, cells: without(state.cells, cells), bench: state.bench.filter((p) => p.color !== color), giant: false };
  const gone = ids(cells.map((c) => state.cells[c]));
  return finish(next, [{ type: 'stomped', color, cells: shadow(state, cell), ids: gone, seats, bench: ids(next.bench) }], color);
}

/** An empty crowd wins. A full bench loses, unless the giant is ready to help. */
function finish(state, events, color) {
  if (state.cells.every((p) => !p)) {
    events.push({ type: 'won', dance: color });
    return { state: { ...state, over: 'won' }, events };
  }
  if (state.bench.length >= state.places) {
    if (state.charge >= FULL) return { state, events: [...events, { type: 'full' }] };
    events.push({ type: 'lost' });
    return { state: { ...state, over: 'lost' }, events };
  }
  return { state, events };
}
