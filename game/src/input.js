// Tidepool Dash — keyboard and mouse input in one place.
// Arrows or WASD scuttle the crab; holding the mouse button steers it
// toward the pointer. Enter starts, R restarts after game over, M mutes.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, down: false, inside: false };
  const pressed = new Set(); // edge-triggered keys, consumed once per press

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 960,
      y: ((event.clientY - rect.top) / rect.height) * 600,
    };
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => {
    keys.clear();
    mouse.down = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.inside = true;
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
  });

  return {
    // Held direction from keys, normalized, or {x:0,y:0} when idle.
    keyDirection() {
      let x = 0;
      let y = 0;
      if (keys.has('arrowleft') || keys.has('a')) x -= 1;
      if (keys.has('arrowright') || keys.has('d')) x += 1;
      if (keys.has('arrowup') || keys.has('w')) y -= 1;
      if (keys.has('arrowdown') || keys.has('s')) y += 1;
      if (x !== 0 && y !== 0) {
        const len = Math.hypot(x, y);
        x /= len;
        y /= len;
      }
      return { x, y };
    },
    mouse,
    // True once after a key goes down; callers consume it by reading.
    wasPressed(key) {
      const k = key.toLowerCase();
      if (pressed.has(k)) {
        pressed.delete(k);
        return true;
      }
      return false;
    },
    consumeClick() {
      if (mouse.down) {
        mouse.down = false;
        return true;
      }
      return false;
    },
  };
}
