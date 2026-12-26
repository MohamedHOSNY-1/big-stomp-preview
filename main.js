// Starts everything: the stage, the screens, what is saved, and the clock.
import { createLevel } from './level.js';
import { LEVELS } from './levels/levels.js';
import { leavers } from './rules/board.js';
import { hint, placesFor } from './rules/help.js';
import { afterLoss, afterWin, load, lossesOn, nextLevel, save } from './rules/progress.js';
import { createBench } from './scene/bench.js';
import { createCrowd } from './scene/crowd.js';
import { createEffects } from './scene/effects.js';
import { createGiants } from './scene/giant.js';
import { createPlayer } from './scene/play.js';
import { cellPosition, createStage } from './scene/stage.js';
import { createTimeline } from './scene/timeline.js';
import { createTouch } from './scene/touch.js';
import { createCurtain } from './screens/curtain.js';
import { createList } from './screens/list.js';
import { createPlay } from './screens/play.js';
import { createStart, drawFriends } from './screens/start.js';
import { shell } from './shell.js';
import { createSound } from './sound/sound.js';
import * as shapes from './worlds/shapes.js';

const LEVELS_PER_THEME = 5;
const canvas = document.getElementById('stage'), ui = document.getElementById('ui');
const storage = (() => {
  try {
    return localStorage;
  } catch {
    return null; // Forbidden by the browser; load and save cope with it.
  }
})();

const stage = createStage(canvas, shapes), timeline = createTimeline(), crowd = createCrowd(stage, shapes);
const bench = createBench(stage, crowd, timeline), giants = createGiants(stage, crowd, timeline), effects = createEffects(stage, timeline);
let progress = load(storage);
const sound = createSound(progress.sound), parts = { stage, crowd, bench, giants, effects, timeline, sound };
parts.player = createPlayer(parts);

let screen = 'start', number = 1, level = null, moving = false, clock = 0, ready = 0;
const keep = (next) => save(storage, (progress = next));

// ---- screens ----
const start = createStart({ onPlay: () => play(nextLevel(progress, LEVELS.length)), onList: () => go('list') });
const list = createList({ total: LEVELS.length, onOpen: (n) => play(n), onBack: () => go('start') });
const around = createPlay({
  onBack: () => moving || go('start'),
  onSound: () => {
    keep({ ...progress, sound: !progress.sound });
    sound.on = progress.sound;
    around.sound(sound.on);
  },
  onNext: next,
  onAgain: () => play(number),
});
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
  list.update(progress.won);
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
    places: places ?? (own ? placesFor(chosen.colors, lossesOn(progress, which), chosen.places) : chosen.places),
    parts,
    guided: which === 1,
    onOver(over) {
      if (own) keep((over === 'won' ? afterWin : afterLoss)(progress, which));
    },
    onWon() {
      if (which === LEVELS.length) giants.parade();
      around.won();
    },
    onLost: around.lost,
  });
}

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

// For the checks and for trying things by hand.
if (new URLSearchParams(location.search).has('dev')) {
  const state = () => level.state();
  window.game = {
    state, open, timeline, stage, shell, sound,
    screen: () => screen,
    number: () => number,
    curtain: curtain.state,
    where: (cell, height = 0.45) => stage.toScreen({ ...cellPosition(state(), cell), y: height }),
    cellAt: crowd.cellAt,
    seat: bench.seat,
    seatAt: (i) => stage.toScreen(bench.seat(i)),
    wobbling: bench.wobbling,
    phase: () => level.phase(),
    shadow: () => level.shadow(),
    hand: () => level.hand(),
    hint: () => hint(state()),
    leavers: () => leavers(state()),
    people: crowd.all,
    person: crowd.person,
    giants: () => giants.count,
  };
}
