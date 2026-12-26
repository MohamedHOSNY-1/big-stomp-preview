// What is saved on the phone: levels won, losses in a row on one level, and sound on or off.

const KEY = 'big-stomp-1';
const fresh = () => ({ won: 0, sound: true, losses: { level: 0, count: 0 } });
const whole = (n) => Number.isInteger(n) && n >= 0;

/** Reads the saved progress. Anything missing, damaged or forbidden gives a fresh start. */
export function load(storage) {
  try {
    const p = JSON.parse(storage.getItem(KEY));
    if (!whole(p.won) || typeof p.sound !== 'boolean' || !whole(p.losses.level) || !whole(p.losses.count)) return fresh();
    return { won: p.won, sound: p.sound, losses: { level: p.losses.level, count: p.losses.count } };
  } catch {
    return fresh();
  }
}

/** Saves if the phone allows it; without saving the game still plays. */
export function save(storage, progress) {
  try {
    storage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Private windows and full storage end here.
  }
}

export const lossesOn = ({ losses }, level) => (losses.level === level ? losses.count : 0);

export const afterWin = (progress, level) => ({ ...progress, won: Math.max(progress.won, level), losses: fresh().losses });

export const afterLoss = (progress, level) => ({ ...progress, losses: { level, count: lossesOn(progress, level) + 1 } });

/** The first level not won yet, or the last one when all are won. */
export const nextLevel = ({ won }, total) => Math.min(won + 1, total);
