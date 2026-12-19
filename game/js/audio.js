// Procedural WebAudio: engine hum pitched with throttle, wind rush with
// speed, a splash on release and a soft two-tone on warning. Created lazily
// on the first input so browsers never block it; silent in screenshots.

export function createAudio() {
  let ctx = null, engine = null, engineGain = null;
  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator();
      engine.type = 'sawtooth';
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      engine.connect(filter); filter.connect(engineGain); engineGain.connect(ctx.destination);
      engine.start();
      return true;
    } catch { return false; }
  }
  return {
    update(plane, flying) {
      if (!flying || !ensure()) return;
      engine.frequency.value = 55 + plane.throttle * 65 + plane.speed * 0.12;
      engineGain.gain.value = 0.028 + plane.throttle * 0.03;
    },
    blip(freq, dur) {
      if (!ensure()) return;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.06, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    },
    drop() { this.blip(320, 0.18); },
    alarm() { this.blip(880, 0.12); },
    stop() { if (engineGain) engineGain.gain.value = 0; },
  };
}
