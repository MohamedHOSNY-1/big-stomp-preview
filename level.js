// One level from start to end: touches go into the rules, and what happens goes to the stage.
import { leavers, shadow, targets } from './rules/board.js';
import { drop, start, tap } from './rules/game.js';
import { hint } from './rules/help.js';
import { cellPosition } from './scene/stage.js';

/** Seconds without a touch until the hand shows a good move. In level 1 it leads the first moves. */
const PATIENCE = 6, LEADING = 0.25;
/** Milliseconds after a drop in which a tap at the same place is only a double tap. */
const DOUBLE = 300;

/** guided: the hand shows every move up to the first landing. onOver is called at once with 'won' or 'lost', onWon and onLost when the stage has shown it. */
export function createLevel({ level, places, parts, guided = false, onOver, onWon, onLost }) {
  const { stage, crowd, bench, giants, effects, player, timeline } = parts;
  let state = start(level, places), phase = 'tapping', kept = null, aimed = null, ended = false, idle = 0, hand = null, leading = guided, dropped = null;

  timeline.clear();
  effects.clear();
  giants.clear();
  stage.fit(state.w, state.h);
  giants.fit(state.w, state.h);
  bench.show(state.places, state.w, state.h);
  crowd.show(state);
  crowd.setLeavers(leavers(state));

  /** Phases: tapping, forming, aiming, landing, over. */
  async function follow({ state: next, events }) {
    if (!events.length) return;
    state = next;
    if (state.over) onOver?.(state.over);
    crowd.follow(state);
    const types = events.map((e) => e.type);
    const lands = types.includes('stomped') || types.includes('finished');
    if (lands) phase = 'landing';
    else if (types.includes('matched')) phase = 'forming';
    else if (state.over) phase = 'over';
    if (phase !== 'landing') crowd.setLeavers(state.giant || state.over ? [] : leavers(state), Boolean(state.giant));
    await player.play(events, state);
    if (ended) return;
    if (state.over) {
      phase = 'over';
      return (state.over === 'won' ? onWon : onLost)?.();
    }
    if (state.giant) {
      phase = 'aiming';
      aim(hint(state).cell);
    }
    if (lands) {
      if (types.includes('stomped')) leading = false;
      phase = 'tapping';
      crowd.setLeavers(leavers(state));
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
    const cells = shadow(state, cell);
    if (aimed?.[4] === cells[4]) return;
    aimed = cells;
    crowd.setLeavers(targets(state, cell)); // Only those he will send away are in full color.
    player.aim(state, cells, state.giant);
  }

  return {
    state: () => state,
    phase: () => phase,
    shadow: () => aimed,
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
      if (hand !== null || idle < (leading ? LEADING : PATIENCE)) return;
      hand = hint(state).cell;
      effects.hand(cellPosition(state, hand));
    },

    /** The player left this level: nothing more moves, sounds or is reported. */
    end() {
      ended = true;
      timeline.clear();
    },
  };
}
