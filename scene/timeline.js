// Movement over time. The game loop calls update; everything that moves waits on the promises given here.

export const straight = (k) => k;
export const smooth = (k) => k * k * (3 - 2 * k);
export const speedUp = (k) => k * k;
export const slowDown = (k) => 1 - (1 - k) ** 2;
/** Goes a little too far and comes back. */
export const springy = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

const LONGEST = 0.05;

export function createTimeline() {
  const jobs = new Set();
  let frozen = 0;

  /** Calls step(k) with k from 0 to 1 over this time. */
  const run = (seconds, step, ease = straight, more = {}) =>
    new Promise((resolve) => jobs.add({ at: 0, seconds, step, ease, resolve, ...more }));

  return {
    speed: 1,
    run,
    wait: (seconds) => run(seconds, () => {}),

    /** Moves the numbers of a thing to these values. A newer movement of the same number takes over. */
    to(target, props, seconds, ease = smooth) {
      const from = {};
      for (const key of Object.keys(props)) from[key] = target[key];
      for (const job of jobs) if (job.target === target) for (const key of Object.keys(props)) delete job.from[key];
      return run(seconds, (k) => {
        for (const key of Object.keys(from)) target[key] = k === 1 ? props[key] : from[key] + (props[key] - from[key]) * k;
      }, ease, { target, from });
    },

    /** Everything stands still for a moment, to give a landing its weight. */
    freeze(seconds) {
      frozen = seconds;
    },

    /** Forgets all movements; what waited for them never goes on. */
    clear() {
      jobs.clear();
      frozen = 0;
    },

    /** A long gap, like a locked phone, counts as one short step. */
    update(dt) {
      let step = Math.min(dt, LONGEST) * this.speed;
      const still = Math.min(frozen, step);
      frozen -= still;
      step -= still;
      if (step <= 1e-9) return;
      for (const job of [...jobs]) {
        if (!jobs.has(job)) continue;
        job.at += step;
        const k = Math.min(1, job.at / job.seconds);
        job.step(k === 1 ? 1 : job.ease(k), k);
        if (k < 1) continue;
        jobs.delete(job);
        job.resolve();
      }
    },
  };
}
