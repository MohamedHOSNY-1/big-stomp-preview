// The curtain between two levels. While it is closed or moving, touches do nothing.

const HALF = 500;

export function createCurtain(parent) {
  const el = document.createElement('div');
  el.className = 'curtain';
  parent.append(el);
  let state = 'open';
  const change = (next) => {
    state = next;
    parent.classList.toggle('busy', state !== 'open');
  };

  const move = (from, to, easing) => el.animate({ transform: [`translateY(${from})`, `translateY(${to})`] }, { duration: HALF, easing, fill: 'forwards' }).finished;

  return {
    state: () => state,
    async close() {
      change('moving');
      el.classList.add('on');
      await move('-110%', '0', 'cubic-bezier(.3, 0, .3, 1)');
      change('closed');
    },
    async open() {
      change('moving');
      await move('0', '110%', 'cubic-bezier(.6, 0, .7, 1)');
      el.classList.remove('on');
      change('open');
    },
  };
}
