// What is around a level: back, the number, sound, the button of the giant, and the big button after winning or losing.
import { button, icon } from './icons.js';

/** His face in a ring of three parts; each three of a color fills one. */
const GIANT = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <circle cx="50" cy="50" r="49" class="rim"/>
  ${[0, 1, 2].map((i) => `<circle cx="50" cy="50" r="41" class="part" pathLength="360" stroke-dasharray="96 264" transform="rotate(${i * 120 - 78} 50 50)"/>`).join('')}
  <g class="face"><circle cx="50" cy="50" r="28"/><ellipse cx="41" cy="45" rx="4" ry="5.5" fill="#2B2B3A"/><ellipse cx="59" cy="45" rx="4" ry="5.5" fill="#2B2B3A"/>
  <path d="M39 55h22a11 11 0 0 1-22 0z" fill="#2B2B3A"/></g></svg>`;

export function createPlay({ onBack, onSound, onGiant, onNext, onAgain }) {
  const el = document.createElement('section'), number = document.createElement('span'), end = document.createElement('div');
  el.className = 'play';
  number.className = 'number';
  end.className = 'end';
  const sound = button('sound', 'Sound', onSound), giant = button('giant', 'Big stomp', onGiant, GIANT);
  const next = button('next', 'Next level', onNext, icon('play')), again = button('again', 'Again', onAgain);
  next.hidden = again.hidden = true;
  end.append(giant, next, again);
  el.append(button('back', 'Back', onBack), number, sound, end);
  const box = () => end.getBoundingClientRect();

  return {
    el,
    show(level) {
      number.textContent = level;
      next.hidden = again.hidden = true;
    },
    won: () => (next.hidden = false),
    lost: () => (again.hidden = false),
    sound(on) {
      sound.innerHTML = icon(on ? 'sound' : 'silent');
      sound.setAttribute('aria-pressed', on);
    },

    /** The button of the giant, for the stage. */
    power: {
      /** charge: 0 to 3, or null while he is not to be called. */
      show(charge) {
        giant.style.visibility = charge === null ? 'hidden' : '';
        giant.dataset.charge = charge ?? 0;
        giant.disabled = !(charge >= 3);
      },
      shake: () => giant.animate?.({ transform: ['rotate(0)', 'rotate(-12deg) scale(1.15)', 'rotate(12deg) scale(1.15)', 'rotate(0)'] }, 350),
      /** His middle, and the lower rim where the hand points, in the window. */
      place: () => ({ x: box().x + box().width / 2, y: box().y + box().height / 2 }),
      rim: () => ({ x: box().x + box().width / 2, y: box().bottom - 4 }),
    },
  };
}
