// window.game, only with ?dev in the address: for the checks and for trying things by hand.
import { leavers } from './rules/board.js';
import { hint } from './rules/help.js';
import { cellPosition } from './scene/stage.js';

export function expose({ parts, open, shell, curtain, level, screen, number }) {
  const { stage, crowd, bench, giants, timeline, sound } = parts, state = () => level().state();
  window.game = {
    state, open, screen, number, timeline, stage, shell, sound,
    curtain: curtain.state,
    where: (cell, height = 0.45) => stage.toScreen({ ...cellPosition(state(), cell), y: height }),
    cellAt: crowd.cellAt,
    seat: bench.seat,
    seatAt: (i) => stage.toScreen(bench.seat(i)),
    wobbling: bench.wobbling,
    phase: () => level().phase(),
    shadow: () => level().shadow(),
    hand: () => level().hand(),
    hint: () => hint(state()),
    call: () => level().call(),
    leavers: () => leavers(state()),
    people: crowd.all,
    person: crowd.person,
    giants: () => giants.count,
  };
}
