// Tiny WebAudio cues: variometer beeps that rise with lift, drop thunk,
// goal chime. Starts on first key press; silent in screenshot mode.
let ctx = null, lastBeep = 0;
export function unlockAudio() {
  if (!ctx && typeof AudioContext !== 'undefined') ctx = new AudioContext();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, type = 'sine', gain = 0.05) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}
export function varioBeep(lift, now) {
  if (!ctx || lift < 120 || now - lastBeep < Math.max(0.14, 0.55 - lift / 1600)) return;
  lastBeep = now; tone(620 + lift * 0.55, 0.09);
}
export const dropSound = () => { tone(180, 0.18, 'triangle', 0.09); tone(90, 0.24, 'sine', 0.07); };
export const goalSound = () => { tone(880, 0.14); setTimeout(() => tone(1320, 0.2), 110); };
export const warnSound = () => tone(220, 0.3, 'sawtooth', 0.04);
