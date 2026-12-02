// Keyboard and pointer input. Held keys give a steering direction; one-shot presses (start,
// restart, pause, fire) are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice. The mouse steers the skiff toward the
// pointer and a click fires the harpoon.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const FIRE = new Set(['Space']);
const PAUSE = new Set(['KeyP', 'Escape']);
const RESTART = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let fireHeld = false;
  let actions = 0;
  let mouseX = null;
  let mouseActive = false;

  function press(event) {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (FIRE.has(event.code)) { fireHeld = true; event.preventDefault(); }
    else if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
    else if (RESTART.has(event.code)) actions |= ACTION_RESTART;
    else if (MUTE.has(event.code)) actions |= ACTION_MUTE;
  }

  function release(event) {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (FIRE.has(event.code)) fireHeld = false;
  }

  function pointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 960;
    mouseActive = true;
  }

  function pointerDown(event) {
    pointerMove(event);
    fireHeld = true;
    actions |= ACTION_CONFIRM;
  }

  function pointerUp() {
    fireHeld = false;
  }

  window.addEventListener('keydown', press);
  window.addEventListener('keyup', release);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** -1, 0 or 1 from the held keys; the mouse steers separately through targetX(). */
    steer() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The pointer's x on the 960-wide playfield, or null when the mouse never moved. */
    targetX() {
      return mouseActive ? mouseX : null;
    },
    fireHeld() {
      return fireHeld;
    },
    /** Take and clear the queued one-shot actions. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
