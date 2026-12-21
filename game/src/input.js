// Controls: arrows / WASD fly, SPACE drops, mouse drag steers, wheel works
// the throttle. One place turns devices into the controls object missions.js
// consumes, so keyboard and mouse can never disagree.
'use strict';
SW.input = (() => {
  const keys = new Set();
  let dropQueued = false;
  let drag = null;
  const actions = { restart: false, next: false, pause: false, mute: false, start: false };
  function attach(canvas) {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
      if (k === ' ' && !e.repeat) dropQueued = true;
      if (k === 'r') actions.restart = true;
      if (k === 'n' || k === 'enter') actions.next = true;
      if (k === 'p' || k === 'escape') actions.pause = true;
      if (k === 'm') actions.mute = true;
      keys.add(k);
      SW.audio.ensure();
    });
    window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY };
      actions.start = true;
      SW.audio.ensure();
    });
    window.addEventListener('pointerup', () => { drag = null; });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      drag.dx = (e.clientX - drag.x) / 130;
      drag.dy = (drag.y - e.clientY) / 130;
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      drag = drag || { x: 0, y: 0 };
      drag.wheel = (drag.wheel || 0) + (e.deltaY < 0 ? 1 : -1);
    }, { passive: false });
  }
  function read() {
    let bank = 0, pitch = 0, throttle = 0;
    if (keys.has('arrowleft') || keys.has('a')) bank -= 1;
    if (keys.has('arrowright') || keys.has('d')) bank += 1;
    if (keys.has('arrowup')) pitch += 1;
    if (keys.has('arrowdown')) pitch -= 1;
    if (keys.has('w')) throttle += 1;
    if (keys.has('s')) throttle -= 1;
    if (drag && drag.dx !== undefined) {
      bank += SW.clamp(drag.dx, -1, 1);
      pitch += SW.clamp(drag.dy || 0, -1, 1);
    }
    if (drag && drag.wheel) { throttle += Math.sign(drag.wheel); drag.wheel = 0; }
    const drop = dropQueued;
    dropQueued = false;
    return {
      bank: SW.clamp(bank, -1, 1),
      pitch: SW.clamp(pitch, -1, 1),
      throttle: SW.clamp(throttle, -1, 1),
      drop,
    };
  }
  function takeActions() {
    const taken = { ...actions };
    actions.restart = actions.next = actions.pause = actions.mute = actions.start = false;
    return taken;
  }
  return { attach, read, takeActions };
})();
