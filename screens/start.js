// The start screen: the name, the giant with his friends, play, and the list of levels.
import { button } from './icons.js';

const TITLE = ['BIG', 'STOMP'];

export function createStart({ onPlay, onList }) {
  const el = document.createElement('section');
  el.className = 'start';
  el.innerHTML = `<h1 aria-label="Big Stomp">${TITLE.map((word) => `<span>${[...word].map((letter) => `<b>${letter}</b>`).join('')}</span>`).join(' ')}</h1>`;
  const row = document.createElement('div');
  row.className = 'row';
  const list = button('list', 'Levels', onList);
  row.append(button('play', 'Play', onPlay), list);
  el.append(row);
  return el;
}

/** The giant and four friends, drawn on the stage behind the start screen. */
export function drawFriends(c, world, { width, height }, clock) {
  const tall = height > width, u = tall ? Math.min(width / 6.2, height / 10) : height / 5.4;
  const x = tall ? width / 2 : width * 0.27, floor = tall ? height * 0.69 : height * 0.88;
  const one = (color, dx, size, more) => {
    const hop = Math.abs(Math.sin(clock * 3 + dx * 1.7));
    c.save();
    c.translate(x + dx * u, floor - hop * u * 0.14 * (size > 2 ? 0.4 : 1));
    c.scale(u * size, u * size * (0.96 + hop * 0.06));
    world.draw(c, color, { arms: 0.35 + Math.sin(clock * 3 + dx) * 0.25, ...more });
    c.restore();
  };
  one('r', 0, 4.4, { face: 'laugh', arms: 0.8 + Math.sin(clock * 6) * 0.25 });
  ['b', 'y', 'g', 'r'].forEach((color, i) => one(color, (i - 1.5) * 1.35, 1.35, { blink: Math.sin(clock * 0.9 + i * 2) > 0.99 }));
}
