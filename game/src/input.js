// Keyboard and mouse, read once per frame: which keys are held, where the
// mouse sits in world coordinates, and which clicks happened since the
// last frame. The game never reads the DOM directly for input.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false,
    clickX: 0,
    clickY: 0,
    pressed: new Set(),
  };

  function keyName(event) {
    const k = event.key;
    return k.length === 1 ? k.toLowerCase() : k;
  }

  window.addEventListener('keydown', (event) => {
    const k = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });

  function trackMouse(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', (event) => {
    trackMouse(event);
    input.mouseDown = true;
    input.clicked = true;
    input.clickX = input.mouseX;
    input.clickY = input.mouseY;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });

  return input;
}

/** True while any of `keys` is held. */
export function held(input, ...keys) {
  return keys.some((k) => input.keys.has(k));
}

/** True only on the frame the key went down. */
export function wasPressed(input, key) {
  return input.pressed.has(key);
}

/** Clear the per-frame edges (presses and clicks) after the frame reads them. */
export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
}
