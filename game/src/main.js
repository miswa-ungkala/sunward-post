// SUNWARD POST — Thermal Post. Fixed-step loop, deterministic shot presets
// for screenshots (?shot=cover|thermal|drop|landing), live play otherwise.
import { VIEW } from './config.js';
import { newFlight, step } from './sim.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { makeInput } from './input.js';
import { unlockAudio, varioBeep, dropSound, goalSound } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w; canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
let state = newFlight();
const input = makeInput(() => { state = newFlight(); });
addEventListener('keydown', unlockAudio, { once: true });

const SHOTS = {
  // Cover: mid-route in the sunbeam, 3 goals done, village + storm ahead.
  cover: { x: 5450, alt: 2180, spd: 71, lat: -170, bank: 0.35, pitch: 0.3, vario: 640,
    battery: 76, solar: 1480, lift: 520, wind: 11, parcels: 2, score: 8640, chain: 3,
    hull: 100, goal: 3, done: ['thermal', 'gate', 'drop1'], msg: 'CHARGING IN THE SUNBEAM ☀' },
  thermal: { x: 760, alt: 1980, spd: 58, lat: -50, bank: -0.55, pitch: 0.5, vario: 890,
    battery: 63, solar: 210, lift: 760, wind: 8, parcels: 3, score: 420, chain: 0,
    hull: 100, goal: 0, done: [], msg: 'RIDING THE THERMAL — FREE LIFT!' },
  drop: { x: 4080, alt: 1560, spd: 66, lat: -80, bank: 0.15, pitch: -0.1, vario: -240,
    battery: 71, solar: 210, lift: 0, wind: 12, parcels: 3, score: 4710, chain: 2,
    hull: 100, goal: 2, done: ['thermal', 'gate'], msg: 'KESTREL BELOW — SPACE TO DROP ✉' },
  landing: { x: 10550, alt: 310, spd: 64, lat: -15, bank: 0.05, pitch: -0.25, vario: -380,
    battery: 88, solar: 210, lift: 0, wind: 7, parcels: 0, score: 13980, chain: 7,
    hull: 96, goal: 7, done: ['thermal', 'gate', 'drop1', 'charge', 'drop2', 'storm', 'drop3'],
    msg: 'FINAL APPROACH — STRIP 09 AHEAD' },
};
const shot = new URLSearchParams(location.search).get('shot');
if (shot && SHOTS[shot]) {
  Object.assign(state, SHOTS[shot]);
  drawWorld(ctx, state, 3.2); drawHud(ctx, state);
  status.textContent = `SUNWARD POST Thermal Post screenshot ${shot}`;
} else {
  let last = performance.now(), acc = 0, lastGoal = 0;
  const frame = (now) => {
    acc += Math.min(0.1, (now - last) / 1000); last = now;
    while (acc >= 1 / 60) {
      if (!input.paused) {
        const inp = input.read();
        if (inp.drop) dropSound();
        step(state, inp, 1 / 60);
        if (state.goal !== lastGoal) { lastGoal = state.goal; goalSound(); }
        varioBeep(state.lift, now / 1000);
      }
      acc -= 1 / 60;
    }
    drawWorld(ctx, state, now / 1000); drawHud(ctx, state);
    status.textContent = `${state.msg} Altitude ${Math.round(state.alt)} feet, score ${state.score}`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
