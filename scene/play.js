// Turns what happened in the rules into movement and sound.
import { COLORS } from '../worlds/shapes.js';
import { cellPosition } from './stage.js';
import { createMoves } from './moves.js';

export function createPlayer({ stage, crowd, bench, giants, effects, timeline, sound, power }) {
  const arriving = new Map(), { walk, flyOff, flyInto } = createMoves({ crowd, bench, timeline });
  let giant = null, last = null;

  /** One place left: the bench wobbles and the tune is in a hurry. */
  function danger(on) {
    bench.wobble(on);
    sound.tune(on ? 'danger' : 'calm');
  }

  const does = {
    left(e, state) {
      bench.arrange(e.bench);
      const { color } = crowd.person(e.id), same = e.bench.filter((id) => crowd.person(id).color === color).length;
      danger(!state.over && state.bench.length >= state.places - 1);
      sound.play('tap', same);
      last = walk(e, state);
      arriving.set(e.id, last);
    },

    blocked({ id }) {
      const p = crowd.person(id);
      sound.play('squeak');
      timeline.run(0.4, (k) => (p.turn = k === 1 ? 0 : Math.sin(k * Math.PI * 4) * 0.22 * (1 - k)));
    },

    /** The three jump up together and fly into the button of the giant. Others can be tapped meanwhile. */
    async matched(e) {
      await Promise.all(e.ids.map((id) => arriving.get(id)));
      sound.play('pop');
      const three = e.ids.map((id) => Object.assign(crowd.release(id), { seated: false, face: 'laugh' }));
      bench.leave(e.ids);
      await Promise.all(three.map((p, i) => flyInto(p, stage.fromScreen(power.place()), i * 0.05)));
    },

    /** The bench is full, but the giant is ready. */
    full() {
      sound.play('squeak');
      power.shake();
    },

    /** Resolves when the giant hangs and can be aimed. */
    async called() {
      const from = stage.fromScreen(power.place());
      sound.play('ready');
      await last;
      giant = await giants.call(from, 'y');
    },

    /** Resolves when the crowd is clear and the next touch may count; the giant leaves by himself. */
    async stomped(e, state) {
      const him = giant, middle = cellPosition(state, e.cells[4]), under = [...e.ids, ...e.seats].map(crowd.person);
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
      bench.arrange(e.bench);
      danger(!state.over && state.bench.length >= state.places - 1);
      if (!state.over) giants.leave(him);
      await timeline.wait(0.15);
    },

    async won(e) {
      await last;
      for (const p of crowd.all()) p.face = 'laugh';
      bench.wobble(false);
      sound.tune(null);
      sound.play('win');
      effects.confetti();
      giants.dance(giant, e.dance);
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

  return {
    /** A new level: walks of the level before never end, so nothing may wait for them. */
    clear() {
      arriving.clear();
      giant = last = null;
    },

    /** The waiting giant looks at the place under his shadow. */
    aim(state, cells, color) {
      const middle = cellPosition(state, cells[4]);
      effects.shadow(middle, COLORS[color]);
      giants.aim(giant, middle.x, color);
    },

    /** Plays these events; done when the next touch may count. */
    async play(events, state) {
      for (const e of events) await does[e.type](e, state);
    },
  };
}
