// Sound: a soft engine hum that follows the throttle plus short chimes for
// rings, drops and landings. Everything is synthesised — no audio files.
'use strict';
SW.audio = (() => {
  let ctx = null, engine = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engine.connect(filter); filter.connect(engineGain); engineGain.connect(ctx.destination);
    engine.start();
  }
  function setThrottle(throttle, flying) {
    if (!ctx || !engine) return;
    const t = ctx.currentTime;
    engine.frequency.setTargetAtTime(52 + throttle * 68, t, 0.08);
    engineGain.gain.setTargetAtTime(muted || !flying ? 0 : 0.028 + throttle * 0.03, t, 0.1);
  }
  function chime(freqs, gap, dur) {
    if (!ctx || muted) return;
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const start = ctx.currentTime + i * gap;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(start); o.stop(start + dur + 0.05);
    });
  }
  function play(event) {
    if (event === 'perfect') chime([880, 1174, 1568], 0.09, 0.5);
    else if (event === 'ring' || event === 'drop') chime([784, 1046], 0.09, 0.4);
    else if (event === 'land') chime([523, 659, 784], 0.11, 0.55);
    else if (event === 'scrape') chime([196, 147], 0.08, 0.35);
    else if (event === 'miss') chime([330, 262], 0.12, 0.4);
  }
  function toggleMute() { muted = !muted; return muted; }
  return { ensure, setThrottle, play, toggleMute };
})();
