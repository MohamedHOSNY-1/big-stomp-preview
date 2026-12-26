// What this phone remembers: levels won, losses in a row, and sound on or off.
import { afterLoss, afterWin, load, lossesOn, nextLevel, save } from './rules/progress.js';

function storage() {
  try {
    return localStorage;
  } catch {
    return null; // Forbidden by the browser; load and save cope with it.
  }
}

export function createSaved() {
  const place = storage();
  let progress = load(place);
  const keep = (next) => save(place, (progress = next));

  return {
    get won() {
      return progress.won;
    },
    get sound() {
      return progress.sound;
    },
    set sound(on) {
      keep({ ...progress, sound: on });
    },
    /** The level the play button opens. */
    next: (total) => nextLevel(progress, total),
    losses: (level) => lossesOn(progress, level),
    /** over: 'won' or 'lost'. */
    over: (level, over) => keep((over === 'won' ? afterWin : afterLoss)(progress, level)),
  };
}
