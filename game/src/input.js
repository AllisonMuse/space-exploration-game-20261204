// VOIDBOUND — keyboard and mouse state. One job: turn raw DOM events into
// a small, testable input snapshot the game loop reads each tick.

export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    // Edge-triggered actions, consumed by the loop once set.
    scanPressed: false,
    pausePressed: false,
    mutePressed: false,
    confirmPressed: false,
    refuelPressed: false,
    rescuePressed: false,
    // Mouse: last click in canvas pixels (converted to world by main.js).
    click: null, // { x, y }
    mouse: { x: 0, y: 0 },
  };
}

const KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    const dir = KEYS[e.code];
    if (dir) {
      input[dir] = true;
      e.preventDefault();
    } else if (e.code === 'Space') {
      input.scanPressed = true;
      e.preventDefault();
    } else if (e.code === 'Escape') {
      input.pausePressed = true;
    } else if (e.code === 'KeyM') {
      input.mutePressed = true;
    } else if (e.code === 'Enter') {
      input.confirmPressed = true;
    } else if (e.code === 'KeyF') {
      input.refuelPressed = true;
    } else if (e.code === 'KeyR') {
      input.rescuePressed = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    const dir = KEYS[e.code];
    if (dir) input[dir] = false;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.click = { x, y };
    input.mouse = { x, y };
  });
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse = {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  });
  // Losing focus must not leave a thruster stuck on.
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
  });
}

export function consume(input, name) {
  const v = input[name];
  input[name] = false;
  return v;
}
