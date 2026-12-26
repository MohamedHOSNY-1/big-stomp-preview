// What is on the stage for a moment: the giant's shadow, the ring and the bits of a landing, confetti.
import { rounded } from './stage.js';

const PAPER = ['#F0524A', '#3D8BF2', '#FFC83D', '#43B85C', '#FFFFFF', '#FF8AD0'];

export function createEffects(stage, timeline) {
  let bits = [], rings = [], aim = null, hand = null, clock = 0;

  function burst({ x, y = 0, z }, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8);
      bits.push({
        x, y, z, sideways: Math.cos(a) * v, up: speed * 0.9 + Math.sin(a) * v * 0.7, turn: a, spin: Math.random() * 12 - 6,
        size: 0.1 + Math.random() * 0.12, color: PAPER[i % PAPER.length], at: 0, long: 0.9 + Math.random() * 0.6,
      });
    }
  }

  return {
    clear() {
      bits = [];
      rings = [];
      aim = null;
      hand = null;
    },

    /** A hand that shows where to touch: the feet place of a cell. Null hides it. */
    hand(place) {
      hand = place;
    },

    /** Dark square where the giant will land; middle is the feet place of the cell in its center. Null hides it. */
    shadow(middle, color) {
      if (!middle) aim = null;
      else if (aim) {
        aim.color = color;
        timeline.to(aim, { x: middle.x, z: middle.z }, 0.08);
      }
      else aim = { x: middle.x, z: middle.z, color };
    },

    landing(place, color, people) {
      rings.push({ ...place, at: 0, color });
      burst(place, 10 + people * 4, 5 + people * 0.4);
      if (people >= 9) burst({ ...place, y: 1 }, 40, 9);
    },

    confetti() {
      const { width } = stage.size;
      [0.1, 0.5, 0.9].forEach(async (part, i) => {
        await timeline.wait(0.01 + i * 0.18);
        burst({ x: (part - 0.5) * (width / stage.cell), z: 0 }, 34, 9);
      });
    },

    update(dt) {
      clock += dt;
      for (const b of bits) {
        b.at += dt;
        b.up -= 14 * dt;
        b.x += b.sideways * dt;
        b.y += b.up * dt;
        b.turn += b.spin * dt;
      }
      for (const r of rings) r.at += dt * 2;
      bits = bits.filter((b) => b.at < b.long);
      rings = rings.filter((r) => r.at < 1);
    },

    /** Above the crowd, below the giant. */
    drawLow(c) {
      const u = stage.cell;
      if (aim) {
        const p = stage.toScreen({ ...aim, y: 0.43 });
        c.beginPath();
        rounded(c, p.x - 1.47 * u, p.y - 1.47 * u, 2.94 * u, 3 * u, 0.4 * u);
        c.fillStyle = `${aim.color}2B`; // Very light, so that the shapes in it stay bright.
        c.fill();
        c.lineWidth = 0.07 * u;
        c.strokeStyle = aim.color;
        c.stroke();
      }
      for (const r of rings) {
        const p = stage.toScreen(r);
        c.beginPath();
        c.ellipse(p.x, p.y, u * (1.2 + r.at * 3), u * (0.5 + r.at * 1.3), 0, 0, Math.PI * 2);
        c.globalAlpha = 1 - r.at;
        c.lineWidth = u * 0.16 * (1 - r.at) + 1;
        c.strokeStyle = r.color;
        c.stroke();
        c.globalAlpha = 1;
      }
    },

    drawHigh(c) {
      if (hand) drawHand(c, stage.toScreen({ ...hand, y: 0.35 }), stage.cell, Math.abs(Math.sin(clock * 3.5)));
      for (const b of bits) {
        const p = stage.toScreen(b), s = b.size * stage.cell;
        c.save();
        c.translate(p.x, p.y);
        c.rotate(b.turn);
        c.globalAlpha = Math.min(1, (b.long - b.at) * 4);
        c.fillStyle = b.color;
        c.beginPath();
        rounded(c, -s / 2, -s / 2, s, s * 0.7, s * 0.25);
        c.fill();
        c.restore();
      }
    },
  };
}

/** A white hand with one finger up; it taps up and down. */
function drawHand(c, { x, y }, u, up) {
  c.save();
  c.translate(x + u * 0.05, y + up * u * 0.25);
  c.scale(u, u);
  c.rotate(-0.25);
  c.beginPath();
  c.moveTo(-0.11, 0.5);
  c.lineTo(-0.11, 0.1);
  c.arc(0, 0.1, 0.11, Math.PI, 0);
  c.lineTo(0.11, 0.42);
  c.lineTo(0.4, 0.48);
  c.quadraticCurveTo(0.52, 0.52, 0.5, 0.64);
  c.lineTo(0.44, 0.9);
  c.quadraticCurveTo(0.41, 1.02, 0.28, 1.02);
  c.lineTo(0.02, 1.02);
  c.quadraticCurveTo(-0.1, 1.02, -0.18, 0.9);
  c.lineTo(-0.36, 0.62);
  c.quadraticCurveTo(-0.36, 0.46, -0.22, 0.52);
  c.closePath();
  c.lineJoin = 'round';
  c.lineWidth = 0.075;
  c.strokeStyle = '#2B2B3A';
  c.stroke();
  c.fillStyle = '#FFFFFF';
  c.fill();
  c.restore();
}
