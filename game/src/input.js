// Keyboard and mouse input: held keys, per-frame pressed edges, and a
// normalised pad read so the fighter step never touches raw events.

const heldKeys = new Set();
const pressedKeys = new Set();
let clickPoint = null;

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
]);

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (PREVENT_DEFAULT_CODES.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    heldKeys.add(event.code);
    pressedKeys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    heldKeys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    heldKeys.clear();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clickPoint = {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  });
}

export function isHeld(code) {
  return heldKeys.has(code);
}

export function wasPressed(code) {
  return pressedKeys.has(code);
}

export function takeClick() {
  const point = clickPoint;
  clickPoint = null;
  return point;
}

/** Read one player's pad from a key map: { move, jump, block, jab, heavy, special, dash }. */
export function readPad(map) {
  const left = heldKeys.has(map.left);
  const right = heldKeys.has(map.right);
  return {
    move: (right ? 1 : 0) - (left ? 1 : 0),
    jump: pressedKeys.has(map.jump),
    block: heldKeys.has(map.block),
    jab: pressedKeys.has(map.jab),
    heavy: pressedKeys.has(map.heavy),
    special: pressedKeys.has(map.special),
    dash: pressedKeys.has(map.dash),
  };
}

/** Call once per simulated frame: pressed edges live for exactly one frame. */
export function endFrameInput() {
  pressedKeys.clear();
}
