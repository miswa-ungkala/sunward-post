// Keyboard + mouse steering. Arrows/WASD fly, R/F work the throttle,
// SPACE drops a mailbag, G toggles gear, P pauses, ENTER starts/restarts.

export function makeInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0.5, y: 0.5, active: false };
  const pressed = new Set();

  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width;
    mouse.y = (e.clientY - r.top) / r.height;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', () => pressed.add('pointer'));
  canvas.addEventListener('pointerleave', () => { mouse.active = false; });

  const held = (...ks) => ks.some((k) => keys.has(k));

  return {
    read() {
      let pitchIn = (held('arrowup', 'w') ? 1 : 0) + (held('arrowdown', 's') ? -1 : 0);
      let bankIn = (held('arrowright', 'd') ? 1 : 0) + (held('arrowleft', 'a') ? -1 : 0);
      if (mouse.active && pitchIn === 0 && bankIn === 0) {
        bankIn = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.6));
        pitchIn = Math.max(-1, Math.min(1, (0.5 - mouse.y) * 2.6));
      }
      const throttleIn = (held('r', 'shift') ? 1 : 0) + (held('f', 'control') ? -1 : 0);
      return { pitchIn, bankIn, throttleIn };
    },
    takePressed() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
  };
}
