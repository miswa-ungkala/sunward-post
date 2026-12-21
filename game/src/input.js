// Keyboard + mouse: arrows/WASD pitch & bank, SPACE drop, SHIFT motor,
// mouse position steers gently, R restarts, P pauses.
export function makeInput(onRestart) {
  const keys = new Set(); let mouse = null, dropQueued = false, paused = false;
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') { dropQueued = true; e.preventDefault(); }
    if (e.code === 'KeyR') onRestart();
    if (e.code === 'KeyP') paused = !paused;
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('mousemove', (e) => { mouse = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; });
  addEventListener('mousedown', () => { dropQueued = true; });
  return {
    get paused() { return paused; },
    read() {
      let pitch = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
      let bank = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
      if (!pitch && !bank && mouse) {
        pitch = Math.max(-1, Math.min(1, (0.45 - mouse.y) * 2.4));
        bank = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.6));
      }
      const drop = dropQueued; dropQueued = false;
      return { pitch, bank, motor: keys.has('ShiftLeft') || keys.has('ShiftRight'), drop };
    },
  };
}
