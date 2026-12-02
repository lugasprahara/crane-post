// input.js — keyboard and mouse, read as one control: a held direction (up/down), the pointer's
// height when the mouse is in charge, and a one-shot "action" for starting and restarting.
// Arrow keys and W/S steer; the mouse steers by height while it moves; Space/Enter/click act.

const STEER_KEYS = new Set(['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS']);
const ACTION_KEYS = new Set(['Space', 'Enter']);

/** Attach listeners to the canvas and window; returns the live control object. */
export function createInput(canvas, toViewY) {
  const held = new Set();
  const input = {
    pointerY: null, // view-space height the mouse last asked for, or null for keyboard only
    actionQueued: false,
    get direction() {
      if (held.has('ArrowUp') || held.has('KeyW')) return -1;
      if (held.has('ArrowDown') || held.has('KeyS')) return 1;
      return 0;
    },
    /** Read and clear the one-shot action (start / restart). */
    consumeAction() {
      const was = this.actionQueued;
      this.actionQueued = false;
      return was;
    },
  };

  window.addEventListener('keydown', (event) => {
    if (STEER_KEYS.has(event.code)) {
      held.add(event.code);
      input.pointerY = null; // touching the keys hands steering back to them
      event.preventDefault();
    } else if (ACTION_KEYS.has(event.code)) {
      input.actionQueued = true;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  canvas.addEventListener('pointermove', (event) => {
    input.pointerY = toViewY(event.clientY);
  });
  canvas.addEventListener('pointerdown', (event) => {
    input.pointerY = toViewY(event.clientY);
    input.actionQueued = true;
  });
  return input;
}
