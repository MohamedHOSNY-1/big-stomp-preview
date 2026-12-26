// Starts everything: the stage, the screens, what is saved, and the clock.
import { expose } from './dev.js';
import { createLevel } from './level.js';
import { LEVELS } from './levels/levels.js';
import { placesFor } from './rules/help.js';
import { createBench } from './scene/bench.js';
import { createCrowd } from './scene/crowd.js';
import { createEffects } from './scene/effects.js';
import { createGiants } from './scene/giant.js';
import { createPlayer } from './scene/play.js';
import { createStage } from './scene/stage.js';
import { createTimeline } from './scene/timeline.js';
import { createTouch } from './scene/touch.js';
import { createCurtain } from './screens/curtain.js';
import { createList } from './screens/list.js';
import { createPlay } from './screens/play.js';
import { createStart, drawFriends } from './screens/start.js';
import { createSaved } from './saved.js';
import { shell } from './shell.js';
import { createSound } from './sound/sound.js';
import * as shapes from './worlds/shapes.js';

const LEVELS_PER_THEME = 5;
/** Up to this level the hand helps after a while. Later it would give the answer away, so it waits for the second loss. */
const LEARNING = 3;
const canvas = document.getElementById('stage'), ui = document.getElementById('ui');
const stage = createStage(canvas, shapes), timeline = createTimeline(), crowd = createCrowd(stage, shapes);
const bench = createBench(stage, crowd, timeline), giants = createGiants(stage, crowd, timeline), effects = createEffects(stage, timeline);
const saved = createSaved(), sound = createSound(saved.sound), parts = { stage, crowd, bench, giants, effects, timeline, sound };

let screen = 'start', number = 1, level = null, moving = false, clock = 0, ready = 0;

// ---- screens ----
const start = createStart({ onPlay: () => play(saved.next(LEVELS.length)), onList: () => go('list') });
const list = createList({ total: LEVELS.length, onOpen: (n) => play(n), onBack: () => go('start') });
const around = createPlay({
  onBack: () => moving || go('start'),
  onSound: () => {
    sound.on = saved.sound = !saved.sound;
    around.sound(sound.on);
  },
  onGiant: () => level?.call(),
  onNext: next,
  onAgain: () => play(number),
});
parts.power = around.power;
parts.player = createPlayer(parts);
const screens = { start, list: list.el, level: around.el };
ui.append(...Object.values(screens));
const curtain = createCurtain(ui);

function go(name) {
  screen = name;
  for (const [key, el] of Object.entries(screens)) el.classList.toggle('on', key === name);
  if (name === 'level') return;
  level?.end();
  level = null;
  sound.tune(null);
  stage.theme(0);
  list.update(saved.won);
}

function open(which, places) {
  level?.end();
  const own = typeof which === 'number';
  if (own) number = which;
  stage.theme(own ? Math.floor((which - 1) / LEVELS_PER_THEME) % 3 : 0);
  const chosen = own ? LEVELS[which - 1] : which;
  around.show(number);
  go('level');
  sound.tune('calm');
  level = createLevel({
    level: chosen,
    places: places ?? (own ? placesFor(chosen.colors, saved.losses(which), chosen.places) : chosen.places),
    parts,
    lead: which === 1,
    patience: own ? patienceFor(which) : Infinity,
    onOver: (over) => own && saved.over(which, over),
    onWon() {
      if (which === LEVELS.length) giants.parade();
      around.won();
    },
    onLost: around.lost,
  });
}

const patienceFor = (n) => (n <= LEARNING ? 6 : saved.losses(n) >= 2 ? 10 : Infinity);

/** Opens a level after a button. The second half of a double tap on the button does not reach the crowd. */
function play(n) {
  open(n);
  ready = performance.now() + 300;
}

/** From a won level to the next one: curtain, ad moment, curtain. */
async function next() {
  if (moving) return;
  moving = true;
  await curtain.close();
  try {
    await shell.between(number);
  } catch {
    // No ad: the next level starts at once.
  }
  if (number < LEVELS.length) play(number + 1);
  else go('start');
  await curtain.open();
  moving = false;
}

createTouch(canvas, {
  cellAt: (x, y) => (level ? crowd.cellAt(x, y) : null),
  aiming: () => Boolean(level?.aiming()),
  onTap: (cell) => performance.now() >= ready && level.tap(cell),
  onAim: (cell) => level.aim(cell),
  onDrop: (cell) => level.drop(cell),
});
around.sound(sound.on);
// Phones allow sound only from a finished touch on; after a phone call the next touch wakes it again.
for (const type of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(type, sound.wake, { capture: true, passive: true });
ui.addEventListener('click', (e) => e.target.closest('button') && sound.play('tick'));
document.addEventListener('visibilitychange', () => (document.hidden ? sound.sleep() : sound.back()));
go('start');

// ---- the clock ----
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); // First, so that one fault never stops the clock for good.
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)), step = dt * timeline.speed;
  last = now;
  clock += dt;
  timeline.update(dt);
  if (level) {
    crowd.update(dt);
    bench.update(dt);
    giants.update();
    effects.update(step);
    level.update(step);
  }
  stage.frame(dt, (c) => {
    if (screen === 'start') drawFriends(c, shapes, stage.size, clock);
    if (!level) return;
    stage.ground();
    bench.draw(c);
    crowd.draw(c, false);
    effects.drawLow(c);
    giants.draw(c);
    crowd.draw(c, true);
    effects.drawHigh(c);
  });
}
requestAnimationFrame(frame);

if (new URLSearchParams(location.search).has('dev')) {
  expose({ parts, open, shell, curtain, level: () => level, screen: () => screen, number: () => number });
}
