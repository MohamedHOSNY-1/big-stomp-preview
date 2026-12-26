// The stage: the canvas, the colored background, and a view that always shows the whole crowd and the bench.
// Places are { x, y, z }: x to the right, y up, z towards the player. 1 unit is 1 cell.

const FEET = 0.43; // feet stand this far below the middle of a cell
const MARGIN = 0.12; // white around the crowd
/** From the last row to the bench. */
export const BENCH_GAP = 1.62;

const THEMES = [
  { top: '#7B5CF5', low: '#C86BFA', slot: '#EDE6FF' },
  { top: '#19B5D8', low: '#8CEBC6', slot: '#DDF6F4' },
  { top: '#FF7A93', low: '#FFC46B', slot: '#FFECE0' },
];
/** The big pale shapes behind everything: shape, place in the window, size. */
const DRIFTING = [['r', 0.1, 0.13, 1.5], ['g', 0.9, 0.2, 1.9], ['b', 0.05, 0.42, 1.2], ['y', 0.95, 0.52, 1.4], ['g', 0.12, 0.8, 1.6], ['r', 0.88, 0.9, 2]];

/** Where the feet of the person on this cell are. The crowd is centered, row 0 is at the back. */
export function cellPosition({ w, h }, cell) {
  return { x: (cell % w) - (w - 1) / 2, y: 0, z: Math.floor(cell / w) - (h - 1) / 2 + FEET };
}

/** The path of a rectangle with round corners. Older phones have no roundRect. */
export function rounded(c, x, y, w, h, r) {
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function createStage(canvas, world) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 1, height = 1, sharp = 1, cell = 50, left = 0, top = 0, box = { w: 5, h: 5 }, tremble = 0, clock = 0, theme = THEMES[0], paint = null;

  const toScreen = ({ x, y, z }) => ({ x: left + x * cell, y: top + (z - y) * cell });
  /** The place on the ground under a point of the window. */
  const fromScreen = ({ x, y }) => ({ x: (x - left) / cell, y: 0, z: (y - top) / cell });

  function place() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    sharp = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * sharp);
    canvas.height = Math.round(height * sharp);
    const tall = height > width;
    // Room at the top is for the buttons and, on phones, for the giant in the sky.
    const above = tall ? height * 0.3 : 62, below = tall ? height * 0.035 : 8;
    const back = -box.h / 2 - MARGIN, front = (box.h - 1) / 2 + BENCH_GAP + 0.65;
    cell = Math.min(110, width / (Math.max(box.w + 2 * MARGIN, 5.12) + 0.3), (height - above - below) / (front - back));
    left = width / 2;
    top = above + (height - above - below - (front - back) * cell) * 0.75 - back * cell;
    colors();
  }

  function colors() {
    paint = ctx.createLinearGradient(0, 0, 0, height);
    paint.addColorStop(0, theme.top);
    paint.addColorStop(1, theme.low);
  }

  function background() {
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, width, height);
    const t = quiet.matches ? 0 : clock, big = Math.min(width, height) * 0.2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
    DRIFTING.forEach(([shape, x, y, size], i) => {
      ctx.save();
      ctx.translate(width * x + Math.sin(t * 0.3 + i) * 14, height * y + Math.cos(t * 0.25 + i * 2) * 18);
      ctx.rotate(Math.sin(t * 0.2 + i) * 0.35);
      ctx.scale(size * big, size * big);
      ctx.beginPath();
      world.outline(ctx, shape);
      ctx.fill();
      ctx.restore();
    });
  }

  addEventListener('resize', place);
  place();

  return {
    ctx,
    toScreen, fromScreen,
    get cell() {
      return cell;
    },
    get size() {
      return { width, height };
    },
    get slot() {
      return theme.slot;
    },
    /** True when the phone asks for little motion. */
    get calm() {
      return quiet.matches;
    },
    get shaking() {
      return tremble;
    },

    /** 0 purple, 1 sea, 2 sunset. */
    theme(number) {
      theme = THEMES[number];
      colors();
    },

    /** Shows a crowd of this size and the bench in front of it. */
    fit(w, h) {
      box = { w, h };
      place();
    },

    shake(strength) {
      if (!quiet.matches) tremble = Math.max(tremble, strength);
    },

    /** Draws one picture: the background, then everything the caller draws. */
    frame(dt, drawAll) {
      clock += dt;
      background();
      ctx.translate(Math.sin(clock * 71) * tremble * cell, Math.sin(clock * 93 + 1) * tremble * cell);
      drawAll(ctx);
      tremble = tremble < 0.004 ? 0 : tremble * Math.exp(-dt * 7);
    },

    /** Moves the pen to a place on the stage, with 1 unit = 1 cell. Call ctx.restore() after drawing. */
    at(place, { turn = 0, wide = 1, tall = 1, size = 1 } = {}) {
      const p = toScreen(place);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(cell * size, cell * size);
      if (turn) {
        ctx.translate(0, -0.45);
        ctx.rotate(turn);
        ctx.translate(0, 0.45);
      }
      ctx.scale(wide, tall);
    },

    /** A white card with round corners and a soft lower edge. In cells, from the middle of the crowd. */
    card(x, z, w, h, round) {
      const p = toScreen({ x, y: 0, z });
      for (const [down, fill] of [[0.08, 'rgba(40, 20, 90, 0.18)'], [0, '#FFFFFF']]) {
        ctx.beginPath();
        rounded(ctx, p.x, p.y + down * cell, w * cell, h * cell, round * cell);
        ctx.fillStyle = fill;
        ctx.fill();
      }
    },

    /** The white card under the crowd. */
    ground() {
      this.card(-box.w / 2 - MARGIN, -box.h / 2 - MARGIN, box.w + 2 * MARGIN, box.h + 2 * MARGIN, 0.4);
    },
  };
}
