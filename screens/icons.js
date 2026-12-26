// The pictures on the buttons, and how a button is made.

const ICONS = {
  play: '<path d="M8 5.5v13a1.6 1.6 0 0 0 2.4 1.4l10.6-6.5a1.6 1.6 0 0 0 0-2.8L10.4 4.1A1.6 1.6 0 0 0 8 5.5z"/>',
  back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>',
  again: '<path d="M19 12a7 7 0 1 1-2.2-5.1" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M20.5 3.2v5.6h-5.6z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
  list: '<rect x="4" y="4" width="7" height="7" rx="2"/><circle cx="16.5" cy="7.5" r="3.7"/><path d="M7.5 13.6l4 6.6h-8z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  sound: '<path d="M4 9.5v5h3.2L12 18.8V5.2L7.2 9.5z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M15.2 9a4.2 4.2 0 0 1 0 6M17.8 6.4a7.9 7.9 0 0 1 0 11.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  silent: '<path d="M4 9.5v5h3.2L12 18.8V5.2L7.2 9.5z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M15.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
};

export const icon = (name) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[name]}</svg>`;

/** A button with a picture or a number on it. label is read out loud, never shown. */
export function button(name, label, onPress, content = icon(name)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.name = name;
  b.setAttribute('aria-label', label);
  b.innerHTML = content;
  b.addEventListener('click', onPress);
  return b;
}
