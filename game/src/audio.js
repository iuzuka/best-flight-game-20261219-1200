// All sound is synthesised with WebAudio: engine hum that follows the
// throttle, ring chimes, parcel thuds and a soft stall warning. No files.
export function createAudio() {
  let ctx = null, engine = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
    return true;
  }
  function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock() { ensure(); },
    setEngine(throttle, flying) {
      if (!ctx || !engine) return;
      engine.frequency.value = 52 + throttle * 74;
      engineGain.gain.value = muted || !flying ? 0 : 0.018 + throttle * 0.03;
    },
    play(event) {
      if (event === 'ring') { tone(880, 0.18, 'sine', 0.14); tone(1318, 0.26, 'sine', 0.12, null, 0.09); }
      else if (event === 'ringCentre') { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.24, 'triangle', 0.14, null, i * 0.08)); }
      else if (event === 'drop') tone(520, 0.5, 'sine', 0.1, 180);
      else if (event === 'parcel' || event === 'bullseye') { tone(196, 0.16, 'triangle', 0.16); tone(988, 0.3, 'sine', 0.12, null, 0.12); }
      else if (event === 'miss') tone(220, 0.3, 'triangle', 0.09, 150);
      else if (event === 'leg') { tone(659, 0.2, 'triangle', 0.13); tone(880, 0.32, 'triangle', 0.13, null, 0.14); }
      else if (event === 'rough') tone(120, 0.4, 'sawtooth', 0.12, 70);
      else if (event === 'landed') { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42, 'triangle', 0.14, null, i * 0.13)); }
      else if (event === 'crashed') tone(160, 0.8, 'sawtooth', 0.14, 48);
    },
    toggleMute() { muted = !muted; return muted; },
  };
}
