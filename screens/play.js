// What is around a level: back, the number, sound, and the big button after winning or losing.
import { button, icon } from './icons.js';

export function createPlay({ onBack, onSound, onNext, onAgain }) {
  const el = document.createElement('section'), number = document.createElement('span'), end = document.createElement('div');
  el.className = 'play';
  number.className = 'number';
  end.className = 'end';
  const sound = button('sound', 'Sound', onSound), next = button('next', 'Next level', onNext, icon('play')), again = button('again', 'Again', onAgain);
  next.hidden = again.hidden = true;
  end.append(next, again);
  el.append(button('back', 'Back', onBack), number, sound, end);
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
  };
}
