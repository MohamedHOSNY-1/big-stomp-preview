// How one person moves: to the bench, into the button of the giant, or away from a stomp.
import { cellPosition } from './stage.js';
import { speedUp } from './timeline.js';

export function createMoves({ crowd, bench, timeline }) {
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

  /** Jumps up and flies to a place, getting smaller, and is gone. */
  async function flyInto(p, to, late) {
    const from = { ...p };
    await timeline.run(0.2, (k) => (p.y = Math.sin((k * Math.PI) / 2) * 0.7));
    await timeline.wait(late);
    await timeline.run(0.3, (k) => {
      p.x = from.x + (to.x - from.x) * k;
      p.z = from.z + (to.z - from.z) * k;
      p.y = 0.7 * (1 - k);
      p.turn = k * 6;
      p.size = from.size * (1 - 0.6 * k);
    }, speedUp);
    crowd.remove(p.id);
  }

  /** Up in an arc away from the middle, tumbling and laughing, and gone. */
  async function flyOff(p, middle, i) {
    const from = { ...crowd.release(p.id) }, near = (v) => Math.min(1.5, Math.max(-1.5, v));
    const dx = near(from.x - middle.x) || (i % 2 ? 0.4 : -0.4), dz = near(from.z - middle.z);
    Object.assign(p, { face: 'laugh', seated: false });
    await timeline.run(0.8, (k) => {
      p.x = from.x + dx * k * 4;
      p.z = from.z + dz * k * 1.5;
      p.y = 5.5 * k - 9 * k * k;
      p.turn = dx * k * 7;
      p.size = k < 0.75 ? 1 + 0.5 * k : (1 - k) * 5.5;
    });
    crowd.remove(p.id);
  }

  return { walk, flyInto, flyOff };
}
