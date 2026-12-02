// input.js — keyboard + mouse, read once per frame and applied the same frame.
// Gameplay never reads keys directly; it reads named actions from here, so a
// binding change is a change in this file only.

// The actions the game understands. Movement is a held axis; everything else
// is an edge: true on the frame it happens, then gone.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, inside: false, movedAt: -1 },
    mouseDown: false,
    mouseClicked: false,
    mouseSteer: false,
    // The most recently used device owns the fish. Touching the mouse after
    // the keyboard hands control to the pointer, and vice versa.
    lastActive: 'keys',
    time: 0,
  };
  bindControls(canvas, input);
  return input;
}

export function bindControls(canvas, input) {
  const KEY_ACTIONS = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const action = KEY_ACTIONS[event.code];
    if (action) {
      input.keys.add(action);
      input.lastActive = 'keys';
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      input.pressed.add('dash');
      input.mouseClicked = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Enter') input.pressed.add('start');
    if (event.code === 'KeyR') input.pressed.add('restart');
    if (event.code === 'KeyP') input.pressed.add('pause');
    if (event.code === 'KeyM') input.pressed.add('mute');
  });

  window.addEventListener('keyup', (event) => {
    const action = KEY_ACTIONS[event.code];
    if (action) input.keys.delete(action);
  });

  // Mouse steer: the fish follows the pointer once the pointer has moved
  // inside the canvas. A click is a dash, exactly like Space.
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    input.mouse.inside = true;
    input.mouse.movedAt = input.time;
    input.mouseSteer = true;
    input.lastActive = 'pointer';
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    input.mouseDown = true;
    input.mouseClicked = true;
    input.pressed.add('dash');
  });
  canvas.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('pointerleave', () => {
    input.mouse.inside = false;
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
}

// Held movement, normalised so diagonals are no faster than straight lines.
// Whichever device was used most recently drives the fish: keys steer by
// direction, the pointer steers toward itself. The other device is ignored
// until it is used again, so a resting hand never fights the active one.
export function readMoveInput(input) {
  if (input.lastActive === 'keys') {
    let x = 0;
    let y = 0;
    if (input.keys.has('left')) x -= 1;
    if (input.keys.has('right')) x += 1;
    if (input.keys.has('up')) y -= 1;
    if (input.keys.has('down')) y += 1;
    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len, kind: 'keys' };
    }
    return { x: 0, y: 0, kind: 'none' };
  }
  if (input.mouseSteer && input.mouse.inside) {
    return { x: input.mouse.x, y: input.mouse.y, kind: 'pointer' };
  }
  return { x: 0, y: 0, kind: 'none' };
}

// One buffered dash per press: the first consumer takes it, so a single
// Space never fires two dashes and a press during a freeze is not lost.
export function queueDash(input) {
  return input.pressed.has('dash');
}

export function consumeDash(input) {
  if (!input.pressed.has('dash')) return false;
  input.pressed.delete('dash');
  return true;
}

export function isStartPressed(input) {
  return input.pressed.has('start') || input.mouseClicked;
}

export function isRestartPressed(input) {
  return input.pressed.has('restart') || input.mouseClicked;
}

export function isPausePressed(input) {
  return input.pressed.has('pause');
}

export function isMutePressed(input) {
  return input.pressed.has('mute');
}

// Called at the end of every frame: edges live for exactly one frame.
export function endFrameInput(input) {
  input.pressed.clear();
  input.mouseClicked = false;
}
