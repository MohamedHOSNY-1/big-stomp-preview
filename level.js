// One level from start to end: touches go into the rules, and what happens goes to the stage.
import { leavers, shadow, targets } from './rules/board.js';
import { FULL, call, drop, start, tap } from './rules/game.js';
import { hint } from './rules/help.js';
import { cellPosition } from './scene/stage.js';

/** In level 1 the hand leads: so many seconds until it shows the next move. */
const LEADING = 0.25;
/** Milliseconds after a drop in which a tap at the same place is only a double tap. */
const DOUBLE = 300;

/**
 * lead: the hand shows every move up to the first landing. patience: seconds without a touch until the hand helps; without
 * it the hand never comes, because it would give the answer away. onOver is called at once with 'won' or 'lost', onWon and
 * onLost when the stage has shown it.
 */
export function createLevel({ level, places, parts, lead = false, patience = Infinity, onOver, onWon, onLost }) {
  const { stage, crowd, bench, giants, effects, player, timeline, power } = parts;
  let state = start(level, places), phase = 'tapping', kept = null, aimed = null, ended = false, idle = 0, hand = null, leading = lead, dropped = null;

  timeline.clear();
  player.clear();
  effects.clear();
  giants.clear();
  stage.fit(state.w, state.h);
  giants.fit(state.w, state.h);
  bench.show(state.places, state.w, state.h);
  crowd.show(state);
  power.show(state.charge);
  showLeavers();

  function showLeavers() {
    crowd.setLeavers(state.over || state.bench.length >= state.places ? [] : leavers(state));
  }

  /** Phases: tapping, forming (the giant comes), aiming, landing, over. */
  async function follow({ state: next, events }) {
    if (!events.length) return;
    state = next;
    if (state.over) onOver?.(state.over);
    crowd.follow(state);
    const types = events.map((e) => e.type), called = types.includes('called'), lands = types.includes('stomped');
    if (called) phase = 'forming';
    else if (lands) phase = 'landing';
    else if (state.over) phase = 'over';
    if (called || state.over) power.show(null);
    if (!called && !lands) showLeavers();
    await player.play(events, state);
    if (ended) return;
    if (next.over) {
      phase = 'over';
      return (next.over === 'won' ? onWon : onLost)?.();
    }
    if (types.includes('matched') && phase === 'tapping') power.show(next.charge);
    if (called) {
      phase = 'aiming';
      aim(hint(state).cell);
    }
    if (lands) {
      leading = false;
      phase = 'tapping';
      power.show(state.charge);
      showLeavers();
      const cell = kept;
      kept = null;
      if (cell !== null) follow(tap(state, cell));
    }
  }

  const isDouble = (cell) => {
    if (!dropped) return false;
    const { w } = state, far = Math.max(Math.abs((cell % w) - (dropped.cell % w)), Math.abs(Math.floor(cell / w) - Math.floor(dropped.cell / w)));
    return performance.now() - dropped.at < DOUBLE && far <= 1;
  };

  function touched() {
    idle = 0;
    hand = null;
    effects.hand(null);
  }

  function aim(cell) {
    if (phase !== 'aiming') return;
    const { color, cells } = targets(state, cell), under = shadow(state, cell);
    if (aimed?.color === color && aimed.under[4] === under[4]) return;
    aimed = { color, under };
    crowd.setLeavers(cells); // Only those he will take are in full color.
    player.aim(state, under, color);
  }

  return {
    state: () => state,
    phase: () => phase,
    shadow: () => aimed?.under,
    /** What the hand points at: a cell, 'giant' for his button, or null. */
    hand: () => hand,
    aim(cell) {
      touched();
      aim(cell);
    },
    aiming: () => phase === 'aiming',

    tap(cell) {
      touched();
      // A tap during a landing is kept and played right after it.
      if (phase === 'landing' && !isDouble(cell)) kept = cell;
      if (phase === 'tapping') follow(tap(state, cell));
    },

    /** The button of the giant. */
    call() {
      touched();
      if (phase === 'tapping' && state.charge >= FULL) follow(call(state));
    },

    drop(cell) {
      if (phase !== 'aiming') return;
      touched();
      aim(cell);
      aimed = null;
      dropped = { cell, at: performance.now() };
      follow(drop(state, cell));
    },

    update(dt) {
      if (phase !== 'tapping' && phase !== 'aiming') return;
      idle += dt;
      if (hand !== null || idle < (leading ? LEADING : patience)) return;
      const { kind, cell } = hint(state, lead);
      hand = kind === 'call' ? 'giant' : cell;
      effects.hand(kind === 'call' ? stage.fromScreen(power.rim()) : cellPosition(state, cell));
    },

    /** The player left this level: nothing more moves, sounds or is reported. */
    end() {
      ended = true;
      timeline.clear();
    },
  };
}
