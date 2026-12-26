// Fingers on the stage. Every finger can tap people; only one at a time aims the giant.
// A tap counts when the finger comes down. A giant drops when the finger that aimed him is lifted.

export function createTouch(canvas, { cellAt, aiming, onTap, onAim, onDrop }) {
  /** The finger that aims, and whether it was over the crowd yet. A thumb resting beside the crowd gives way to another. */
  let finger = null, over = false;

  canvas.addEventListener('pointerdown', (e) => {
    const cell = cellAt(e.clientX, e.clientY);
    if (!aiming()) {
      if (cell !== null) onTap(cell);
      return;
    }
    if (finger !== null && (over || cell === null)) return;
    finger = e.pointerId;
    over = cell !== null;
    canvas.setPointerCapture?.(finger);
    if (over) onAim(cell);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger || !aiming()) return;
    const cell = cellAt(e.clientX, e.clientY);
    if (cell === null) return;
    over = true;
    onAim(cell);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== finger) return;
    finger = null;
    const cell = cellAt(e.clientX, e.clientY);
    if (aiming() && cell !== null) onDrop(cell);
  });
  const gone = (e) => {
    if (e.pointerId === finger) finger = null;
  };
  canvas.addEventListener('pointercancel', gone);
  canvas.addEventListener('lostpointercapture', gone);
}
