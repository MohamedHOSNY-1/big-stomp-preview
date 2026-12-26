// The sounds of the game, all made in code. Each one: (sound context, where it goes, when, how much).

/** One tone that slides from one pitch to another and fades away. */
export function tone(ctx, out, at, { type = 'sine', from, to = from, length, loud }) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(loud, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + length);
}

/** A soft puff, like dust. */
function puff(ctx, out, at, length, loud) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buffer;
  f.type = 'lowpass';
  f.frequency.value = 700;
  g.gain.value = loud;
  s.connect(f).connect(g).connect(out);
  s.start(at);
}

/** The first, second and third of a color, each higher. */
export function tap(ctx, out, at, amount = 1) {
  const pitch = [523, 659, 784][Math.min(3, Math.max(1, amount)) - 1];
  tone(ctx, out, at, { from: pitch, length: 0.22, loud: 0.28 });
  tone(ctx, out, at, { from: pitch * 2, length: 0.1, loud: 0.08 });
}

/** Somebody who cannot leave. */
export function squeak(ctx, out, at) {
  tone(ctx, out, at, { type: 'triangle', from: 620, to: 980, length: 0.09, loud: 0.18 });
  tone(ctx, out, at + 0.1, { type: 'triangle', from: 880, to: 560, length: 0.12, loud: 0.16 });
}

/** Three jump off together. */
export function pop(ctx, out, at) {
  tone(ctx, out, at, { from: 220, to: 900, length: 0.16, loud: 0.35 });
  tone(ctx, out, at + 0.1, { from: 1047, length: 0.3, loud: 0.12 });
}

/** The giant is ready, and later he comes. */
export function ready(ctx, out, at) {
  [392, 523, 784].forEach((pitch, i) => tone(ctx, out, at + i * 0.09, { type: 'triangle', from: pitch, to: pitch * 1.03, length: 0.3, loud: 0.2 }));
}

/** The giant falls. */
export function whistle(ctx, out, at) {
  tone(ctx, out, at, { from: 1500, to: 420, length: 0.45, loud: 0.16 });
}

/** The giant lands; bigger with more people under him. */
export function boom(ctx, out, at, amount = 1) {
  const people = Math.min(9, amount);
  tone(ctx, out, at, { from: 120, to: 38, length: 0.55, loud: 0.4 + 0.04 * people });
  puff(ctx, out, at, 0.35, 0.1 + 0.015 * people);
}

/** Laughing, with up to four voices. */
export function giggle(ctx, out, at, amount = 1) {
  for (let who = 0; who < Math.min(4, amount); who++) {
    const pitch = 560 + who * 130, first = at + who * 0.07;
    for (let ha = 0; ha < 5; ha++) tone(ctx, out, first + ha * 0.11, { type: 'triangle', from: pitch * (1.25 - ha * 0.05), to: pitch * (0.95 - ha * 0.05), length: 0.09, loud: 0.09 });
  }
}

export function win(ctx, out, at) {
  [523, 659, 784, 1047].forEach((pitch, i) => tone(ctx, out, at + i * 0.12, { type: 'triangle', from: pitch, length: 0.35, loud: 0.2 }));
  for (const pitch of [523, 659, 784, 1047]) tone(ctx, out, at + 0.55, { type: 'triangle', from: pitch, length: 1.1, loud: 0.11 });
}

/** Funny, not sad: three notes that slide down. */
export function lose(ctx, out, at) {
  [494, 440, 392].forEach((pitch, i) => tone(ctx, out, at + i * 0.24, { type: 'triangle', from: pitch, to: pitch * 0.84, length: i === 2 ? 0.6 : 0.24, loud: 0.22 }));
}

/** A button. */
export function tick(ctx, out, at) {
  tone(ctx, out, at, { from: 880, to: 1200, length: 0.07, loud: 0.2 });
}
