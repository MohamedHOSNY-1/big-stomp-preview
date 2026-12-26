// The giants: one forms from three, hangs in the sky, falls on the crowd, and jumps away.
import { springy, speedUp } from './timeline.js';

const LANDED = 3.6, TOP = 16; // he hangs between the buttons, which are at the sides

export function createGiants(stage, crowd, timeline) {
  const giants = new Set();
  let size = { w: 5, h: 5 };

  /** Where he hangs: in the free sky above the crowd. */
  function sky() {
    const back = -size.h / 2 - 0.12, room = (stage.toScreen({ x: 0, y: 0, z: back }).y - TOP) / stage.cell;
    const big = Math.min(3.2, Math.max(1.8, room * 0.86));
    return { y: 0, z: back - Math.max(0, room - big) / 2 - (room < big ? room - big : 0) * 0.3, size: big };
  }

  return {
    get count() {
      return giants.size;
    },
    clear: () => giants.clear(),
    fit: (w, h) => (size = { w, h }),

    /** The three jump together, spin, and pop into the giant. Takes 0.5 s. */
    async form(color, ids) {
      const three = ids.map((id) => Object.assign(crowd.person(id), { air: 1, seated: false }));
      const middle = { x: three[1].x, y: 0.9, z: three[1].z };
      await Promise.all(three.map((p, i) => timeline.to(p, { ...middle, turn: 4 + i, size: 0.7 }, 0.2)));
      ids.forEach(crowd.remove);
      const giant = { color, ...middle, size: 0.8, turn: 0, wide: 1, tall: 1, face: 'laugh', air: 1, pale: false, beat: 0, hanging: false };
      giants.add(giant);
      await timeline.to(giant, { x: 0, ...sky() }, 0.3, springy);
      giant.hanging = true;
      giant.face = 'calm';
      return giant;
    },

    /** He leans towards the place he looks at. */
    aim(giant, x) {
      timeline.to(giant, { x: x * 0.5 }, 0.15);
    },

    /** Winds up for 0.25 s and falls, growing as he comes. */
    async fall(giant, { x, z }) {
      giant.hanging = false;
      await timeline.to(giant, { y: 0.5, tall: 1.12, wide: 0.93 }, 0.25);
      await timeline.to(giant, { x, y: 0, z, size: LANDED }, 0.2, speedUp);
      Object.assign(giant, { wide: 1.35, tall: 0.6, face: 'laugh', air: 0 });
      if (!stage.calm) timeline.freeze(0.06);
      timeline.to(giant, { wide: 1, tall: 1 }, 0.3, springy);
    },

    /** Two happy hops on the spot. */
    cheer(giant) {
      return timeline.run(0.7, (k) => {
        giant.y = Math.abs(Math.sin(k * Math.PI * 2)) * 0.6;
        giant.turn = Math.sin(k * Math.PI * 2) * 0.2;
      });
    },

    /** Waves and jumps off the screen. */
    async leave(giant) {
      giant.leaving = true;
      await timeline.wait(0.3);
      giant.air = 1;
      await timeline.to(giant, { y: giant.z + stage.toScreen({ x: 0, y: 0, z: 0 }).y / stage.cell + 1, tall: 1.15, wide: 0.9 }, 0.4, speedUp);
      giants.delete(giant);
    },

    /** The crowd is gone: he dances in the middle. Without a giant on the stage, one of this color comes down to dance. */
    async dance(giant, color) {
      if (!giants.has(giant) || giant.leaving) {
        giant = { color, x: 0, ...sky(), size: 0.8, turn: 0, wide: 1, tall: 1, face: 'laugh', air: 1, pale: false, beat: 0, hanging: false };
        giants.add(giant);
      }
      giant.hanging = false;
      await timeline.to(giant, { x: 0, y: 0, z: 1.2, size: LANDED }, 0.3);
      timeline.run(600, (k) => {
        giant.y = Math.abs(Math.sin(k * 3000)) * 0.5;
        giant.turn = Math.sin(k * 3000) * 0.2;
        giant.face = 'laugh';
      });
    },

    /** All four dance in a row, after the last level of a chapter. */
    parade() {
      giants.clear();
      ['r', 'b', 'y', 'g'].forEach((color, i) => {
        const wide = Math.max(5, size.w) / 4, giant = { color, x: (i - 1.5) * wide, y: 0, z: 0.8, size: wide * 1.15, turn: 0, wide: 1, tall: 1, face: 'laugh', air: 1, pale: false, beat: i, hanging: false };
        giants.add(giant);
        timeline.run(600, (k) => {
          giant.y = Math.abs(Math.sin(k * 3000 + i * 0.8)) * 0.6;
          giant.turn = Math.sin(k * 3000 + i * 0.8) * 0.15;
        });
      });
    },

    update() {
      // When the window turns, a hanging giant moves with the sky.
      for (const giant of giants) if (giant.hanging) Object.assign(giant, sky());
    },

    draw(c) {
      for (const giant of giants) crowd.drawOne(c, giant);
    },
  };
}
