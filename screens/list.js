// The list of levels: those won and the next one can be opened.
import { button } from './icons.js';

export function createList({ total, onOpen, onBack }) {
  const el = document.createElement('section'), grid = document.createElement('div');
  el.className = 'list';
  grid.className = 'grid';
  const numbers = Array.from({ length: total }, (_, i) => button(String(i + 1), `Level ${i + 1}`, () => onOpen(i + 1), String(i + 1)));
  grid.append(...numbers);
  el.append(button('back', 'Back', onBack), grid);
  return {
    el,
    /** won: levels 1 to this one are done. */
    update(won) {
      numbers.forEach((b, i) => {
        b.className = i < won ? 'won' : i === won ? 'now' : 'later';
        b.disabled = i > won;
      });
    },
  };
}
