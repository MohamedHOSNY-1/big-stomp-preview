// Turns what happened in the rules into movement and sound.
import { COLORS } from '../worlds/shapes.js';
import { cellPosition } from './stage.js';

export function createPlayer({ stage, crowd, bench, giants, effects, timeline, sound }) {
  const arriving = new Map();
  let giant = null, last = null;

  /** Hops along the free cells to the edge, then one big leap to the bench. */
  async function walk({ id, way }, state) {
    const p = crowd.release(id), spots = way.map((cell) => cellPosition(state, cell));
    const between = (from, to, k, up) => Object.assign(p, { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k + up, z: from.z + (to.z - from.z) * k });
    const hop = Math.min(0.06, 0.2 / Math.max(1, spots.length - 1));
    for (let i = 1; i < spots.length; i++) await timeline.run(hop, (k) => between(spots[i - 1], spots[i], k, Math.sin(k * Math.PI) * 0.15));
    const from = spots[spots.length - 1], high = 1.1 + Math.abs(from.z - bench.seatOf(id).z) * 0.12;
    await timeline.run(0.34, (k) => {
      const up = Math.sin(k * Math.PI);
      between(from, bench.seatOf(id), k, up * high);
      p.wide = 1 - up * 0.1;
      p.tall = 1 + up * 0.18;
      p.size = 1 + (bench.step - 1) * k;
    });
    Object.assign(p, { seated: true, air: 0 });
    timeline.run(0.18, (k) => {
      p.wide = 1 + 0.12 * Math.sin(k * Math.PI);
      p.tall = 1 - 0.16 * Math.sin(k * Math.PI);
    });
  }

  /** One place left: the bench wobbles and the tune is in a hurry. */
  function danger(on) {
    bench.wobble(on);
    sound.tune(on ? 'danger' : 'calm');
  }

  const does = {
    left(e, state) {
      bench.arrange(e.bench);
      const { color } = crowd.person(e.id), same = e.bench.filter((id) => crowd.person(id).color === color).length;
      danger(same < 3 && !state.over && e.bench.length === state.places - 1);
      sound.play('tap', same);
      last = walk(e, state);
      arriving.set(e.id, last);
    },

    blocked({ id }) {
      const p = crowd.person(id);
      sound.play('squeak');
      timeline.run(0.4, (k) => (p.turn = k === 1 ? 0 : Math.sin(k * Math.PI * 4) * 0.22 * (1 - k)));
    },

    /** Resolves when the giant hangs and can be aimed. */
    async matched(e) {
      await Promise.all(e.ids.map((id) => arriving.get(id)));
      bench.arrange(e.bench);
      danger(false);
      sound.play('pop');
      giant = await giants.form(e.color, e.ids);
    },

    /** Resolves when the crowd is clear and the next touch may count; the giant leaves by himself. */
    async stomped(e, state) {
      const him = giant, middle = cellPosition(state, e.cells[4]), under = e.ids.map(crowd.person);
      const place = { ...middle, z: middle.z + 0.9 };
      for (const p of under) p.face = 'wide';
      sound.play('whistle');
      await giants.fall(him, place);
      sound.play('boom', under.length);
      if (under.length) sound.play('giggle', under.length);
      effects.shadow(null);
      stage.shake(0.15 + 0.05 * under.length);
      effects.landing(place, COLORS[e.color], under.length);
      navigator.vibrate?.(40);
      under.forEach((p, i) => flyOff(p, middle, i));
      for (const p of crowd.all()) if (p.still && Math.abs(p.x - middle.x) <= 2 && Math.abs(p.z - middle.z) <= 2) timeline.run(0.3, (k) => (p.hop = Math.sin(k * Math.PI) * 0.25));
      if (!state.over) giants.leave(him);
      await timeline.wait(0.15);
    },

    /** The last three of a color: their giant lands in the middle, everybody hops, and he dances off. */
    async finished(e) {
      const him = giant;
      sound.play('whistle');
      await giants.fall(him, { x: 0, z: 0.9 });
      sound.play('boom', 3);
      sound.play('giggle', 3);
      effects.confetti();
      for (const p of crowd.all()) if (p.still) timeline.run(0.7, (k) => (p.hop = Math.abs(Math.sin(k * Math.PI * 2)) * 0.25));
      giants.cheer(him).then(() => giants.leave(him));
      await timeline.wait(0.15);
    },

    async won() {
      await last;
      for (const p of crowd.all()) p.face = 'laugh';
      bench.wobble(false);
      sound.tune(null);
      sound.play('win');
      effects.confetti();
      giants.dance(giant, 'r');
      await timeline.wait(0.5);
    },

    async lost() {
      await last;
      await timeline.wait(0.2);
      sound.tune(null);
      sound.play('lose');
      await bench.tip();
    },
  };

  /** Up in an arc away from the middle, tumbling and laughing, and gone. */
  async function flyOff(p, middle, i) {
    const from = { ...crowd.release(p.id) }, near = (v) => Math.min(1.5, Math.max(-1.5, v));
    const dx = near(from.x - middle.x) || (i % 2 ? 0.4 : -0.4), dz = near(from.z - middle.z);
    p.face = 'laugh';
    await timeline.run(0.8, (k) => {
      p.x = from.x + dx * k * 4;
      p.z = from.z + dz * k * 1.5;
      p.y = 5.5 * k - 9 * k * k;
      p.turn = dx * k * 7;
      p.size = k < 0.75 ? 1 + 0.5 * k : (1 - k) * 5.5;
    });
    crowd.remove(p.id);
  }

  return {
    /** The waiting giant looks at the place under his shadow. */
    aim(state, cells, color) {
      const middle = cellPosition(state, cells[4]);
      effects.shadow(middle, COLORS[color]);
      giants.aim(giant, middle.x);
    },

    /** Plays these events; done when the next touch may count. */
    async play(events, state) {
      for (const e of events) await does[e.type](e, state);
    },
  };
}
