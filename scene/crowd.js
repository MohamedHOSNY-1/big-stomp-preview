// Everybody on the stage: where they are, how they look, and who is under the finger.
import { cellPosition } from './stage.js';

const HALF_BODY = 0.45;

export function createCrowd(stage, world) {
  const people = new Map();
  let state = null, clock = 0;

  function drawOne(c, p) {
    const wave = Math.sin(clock * 14 + p.beat);
    let arms = 0;
    if (p.face === 'laugh') arms = 0.9 + wave * 0.25;
    else if (p.face === 'wide') arms = 1;
    else if (!p.pale) arms = 0.25 + Math.sin(clock * 3 + p.beat) * 0.25;
    stage.at(p, p);
    world.draw(c, p.color, { face: p.face, pale: p.pale, arms, step: p.air ? wave : 0, blink: Math.sin(clock * 0.9 + p.beat * 5) > 0.995 });
    c.restore();
  }

  return {
    drawOne,

    /** Puts a new crowd on the stage. */
    show(next) {
      people.clear();
      state = next;
      state.cells.forEach((person, cell) => {
        if (!person) return;
        people.set(person.id, {
          ...person, ...cellPosition(state, cell), turn: 0, wide: 1, tall: 1, size: 1, face: 'calm', free: false, pale: true, still: true, seated: false, air: 0, hop: 0, beat: (cell * 2.4) % 6.28,
        });
      });
    },

    /** These cells can leave, or will be sent away: full color and bobbing. The others stand still, pale unless a giant is coming. */
    setLeavers(cells, giant = false) {
      const free = new Set(cells.map((cell) => state.cells[cell]?.id));
      for (const p of people.values()) {
        if (!p.still) continue;
        p.free = free.has(p.id);
        p.pale = !p.free && !giant;
      }
    },

    /** The game went on: remember who stands where. */
    follow(next) {
      state = next;
    },

    person: (id) => people.get(id),
    all: () => [...people.values()],

    /** From now on others move this person, not the crowd. */
    release(id) {
      return Object.assign(people.get(id), { still: false, free: true, pale: false, air: 1, y: 0, wide: 1, tall: 1 });
    },

    remove: (id) => people.delete(id),

    /** The cell nearest to a point in the window, empty or not. Null when it is more than a cell away. */
    cellAt(x, y) {
      if (!state) return null;
      let near = null, best = Infinity;
      for (let cell = 0; cell < state.cells.length; cell++) {
        const p = stage.toScreen({ ...cellPosition(state, cell), y: HALF_BODY });
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < best) [near, best] = [cell, d];
      }
      return best <= stage.cell ? near : null;
    },

    update(dt) {
      clock += dt;
      for (const p of people.values()) {
        if (!p.still) continue;
        const up = p.free ? Math.abs(Math.sin(clock * 3 + p.beat)) : 0;
        p.y = up * 0.03 + p.hop;
        p.wide = 1 - up * 0.04;
        p.tall = 1 + up * 0.07;
      }
    },

    /** Those on the ground, back rows first, or those in the air. */
    draw(c, air) {
      const some = [...people.values()].filter((p) => Boolean(p.air) === air).sort((a, b) => a.z - b.z || a.x - b.x);
      for (const p of some) drawOne(c, p);
    },
  };
}
