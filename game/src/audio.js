// All sound is synthesised: engine hum tied to throttle, wind rush tied
// to airspeed, and little chimes for rings, drops and the landing bell.

export function makeAudio() {
  let ctx = null, engine = null, engineGain = null, windGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { return false; }
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
    // Wind: filtered noise.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf; noise.loop = true;
    const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(nf).connect(windGain).connect(ctx.destination);
    noise.start();
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.16, when = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    update(plane, flying) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      engine.frequency.setTargetAtTime(52 + plane.throttle * 96 + plane.speedKt * 0.12, t, 0.08);
      engineGain.gain.setTargetAtTime(flying ? 0.028 + plane.throttle * 0.05 : 0, t, 0.1);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.09, plane.speedKt / 2600) : 0, t, 0.15);
    },
    ring(centred) { tone(880, 0.18); tone(centred ? 1568 : 1175, 0.3, 'sine', 0.16, 0.09); },
    drop() { tone(392, 0.22, 'triangle', 0.14); },
    splash(good) { tone(good ? 1047 : 262, 0.35, 'triangle', 0.16); if (good) tone(1568, 0.4, 'sine', 0.13, 0.12); },
    stall() { tone(1180, 0.14, 'square', 0.05); tone(1180, 0.14, 'square', 0.05, 0.2); },
    bell() { tone(1319, 0.7, 'sine', 0.18); tone(1760, 0.9, 'sine', 0.12, 0.16); },
    thud() { tone(74, 0.4, 'sine', 0.3); },
  };
}
