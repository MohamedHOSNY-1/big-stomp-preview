// The bench under the crowd: its places, who sits where, and how it wobbles and tips over.
import { BENCH_GAP } from './stage.js';

const WIDEST = 7; // more places than this squeeze together

export function createBench(stage, crowd, timeline) {
  const lean = { turn: 0 };
  /** The last place of everybody who was sent here, also of those who are about to leave as a three. */
  const spots = new Map();
  let places = 5, order = [], wobbling = false, clock = 0, middle = 4, step = 1;

  const seat = (index) => ({ x: (index - (places - 1) / 2) * step, y: 0, z: middle + 0.43 * step });

  return {
    seat,
    /** How big somebody is on the bench. */
    get step() {
      return step;
    },

    /** An empty bench with this many places under a crowd of this size. */
    show(count, w, h) {
      places = count;
      order = [];
      spots.clear();
      wobbling = false;
      lean.turn = 0;
      step = Math.min(1, Math.min(WIDEST, Math.max(5, w)) / places);
      middle = (h - 1) / 2 + BENCH_GAP;
    },

    /** The place of a person; it can change while they are still on the way. */
    seatOf: (id) => seat(spots.get(id) ?? 0),

    /** Who sits here now, in order. Those already sitting slide over. */
    arrange(ids) {
      order = ids;
      ids.forEach((id, i) => {
        spots.set(id, i);
        const p = crowd.person(id);
        if (p?.seated) timeline.to(p, seat(i), 0.2);
      });
    },

    /** These have left; the others slide over. */
    leave(ids) {
      this.arrange(order.filter((id) => !ids.includes(id)));
    },

    /** One place left: the bench wobbles and turns red. */
    wobble(on) {
      wobbling = on;
    },
    wobbling: () => wobbling,

    /** The bench tips over and everybody rolls off laughing. */
    tip() {
      wobbling = false;
      order.forEach((id, i) => {
        const p = crowd.person(id), from = { ...p }, away = (i - (order.length - 1) / 2) * 0.3, way = i % 2 ? 1 : -1;
        Object.assign(p, { face: 'laugh', air: 1 });
        timeline.run(0.9, (k) => {
          p.x = from.x + away * k;
          p.y = Math.sin(k * Math.PI) * 1.3;
          p.turn = way * k * (Math.PI * 2 + 1.2);
        });
      });
      return timeline.to(lean, { turn: 0.09 }, 0.4);
    },

    update(dt) {
      clock += dt;
      if (Math.abs(lean.turn) < 0.03) lean.turn = wobbling ? Math.sin(clock * 16) * 0.012 : 0;
    },

    draw(c) {
      const p = stage.toScreen({ x: 0, y: 0, z: middle }), wide = places * step + 0.12, high = step + 0.12;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(lean.turn);
      c.translate(-p.x, -p.y);
      stage.card(-wide / 2, middle - high / 2, wide, high, high / 2);
      c.fillStyle = wobbling ? '#FFC9C4' : stage.slot;
      for (let i = 0; i < places; i++) {
        const s = stage.toScreen({ x: seat(i).x, y: 0, z: middle });
        c.beginPath();
        c.arc(s.x, s.y, stage.cell * 0.44 * step, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    },
  };
}
