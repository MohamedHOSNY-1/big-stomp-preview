// When which sound plays: starts with the first touch, sleeps while the game is hidden, and keeps the tune going.
import * as voices from './voices.js';

const DANGER = 1.35, AHEAD = 0.3;
// Half beats of the tune and of its bass, in Hz; 0 is a rest.
const TUNE = [523, 0, 659, 0, 784, 659, 587, 0, 523, 0, 587, 659, 587, 0, 440, 0, 523, 0, 659, 0, 880, 784, 659, 0, 587, 0, 659, 587, 523, 0, 0, 0];
const BASS = [131, 0, 0, 0, 196, 0, 0, 0, 110, 0, 0, 0, 165, 0, 0, 0, 175, 0, 0, 0, 131, 0, 0, 0, 196, 0, 0, 0, 131, 0, 196, 0];

/** Seconds of one half beat. */
export const beat = (mode) => 0.25 / (mode === 'danger' ? DANGER : 1);

export function createSound(on) {
  let ctx = null, out = null, mode = null, step = 0, next = 0;

  /** Notes are handed over a little early, so that a slow frame never makes the tune stumble. */
  function compose() {
    if (!mode || ctx.state !== 'running') return;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    for (; next < ctx.currentTime + AHEAD; next += beat(mode), step = (step + 1) % TUNE.length) {
      if (TUNE[step]) voices.tone(ctx, out, next, { type: 'triangle', from: TUNE[step], length: 0.3, loud: 0.05 });
      if (BASS[step]) voices.tone(ctx, out, next, { from: BASS[step], length: 0.45, loud: 0.09 });
    }
  }

  const sound = {
    /** To be called inside a touch: phones allow sound only from there on. */
    wake() {
      if (!on || document.hidden) return;
      if (!ctx) {
        try {
          ctx = new AudioContext();
        } catch {
          return; // No sound on this device; the game plays without it.
        }
        out = ctx.createDynamicsCompressor(); // Many giggles at once never crackle.
        out.connect(ctx.destination);
        setInterval(compose, 100);
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    },

    sleep() {
      ctx?.suspend().catch(() => {});
    },

    /** Coming back to the game: goes on only if it was playing before. */
    back() {
      if (ctx) sound.wake();
    },

    play(name, amount) {
      if (on && ctx?.state === 'running') voices[name](ctx, out, ctx.currentTime, amount);
    },

    /** 'calm', 'danger' (the same tune, faster) or null for silence. */
    tune(wanted) {
      if (!mode) step = 0;
      mode = wanted;
    },
    now: () => mode,

    get on() {
      return on;
    },
    set on(wanted) {
      on = wanted;
      if (on) sound.wake();
      else sound.sleep();
    },
  };
  return sound;
}
