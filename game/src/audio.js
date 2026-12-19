// Tiny WebAudio synth: engine hum, ring chime, radio blip, pod thump.
// Starts only after a user gesture and never throws if audio is blocked.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, noiseGain = null;
  const audio = { ready: false };

  audio.unlock = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 62;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0.0;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      // Rain/wind noise bed.
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer; noise.loop = true;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass'; nFilter.frequency.value = 900;
      noiseGain = ctx.createGain(); noiseGain.gain.value = 0.0;
      noise.connect(nFilter).connect(noiseGain).connect(ctx.destination);
      noise.start();
      audio.ready = true;
    } catch (err) { /* audio is decoration; silence is fine */ }
  };

  audio.engine = (throttle, storminess, flying) => {
    if (!ctx || !engineOsc) return;
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(48 + throttle * 74, t, 0.1);
    engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.03 : 0.0, t, 0.2);
    noiseGain.gain.setTargetAtTime(flying ? storminess * 0.05 : 0.0, t, 0.3);
  };

  const tone = (freq, dur, type = 'sine', vol = 0.08, slideTo = null) => {
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type; osc.frequency.value = freq;
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + dur + 0.02);
    } catch (err) { /* ignore */ }
  };

  audio.ring = (combo) => { tone(660 + combo * 90, 0.28, 'sine', 0.09); tone(990 + combo * 90, 0.34, 'sine', 0.05); };
  audio.radio = () => tone(1240, 0.07, 'square', 0.025);
  audio.pod = () => tone(180, 0.4, 'sine', 0.12, 60);
  audio.flare = () => tone(880, 0.5, 'triangle', 0.06, 1500);
  audio.alarm = () => tone(520, 0.16, 'square', 0.04);
  audio.stamp = () => { tone(240, 0.18, 'triangle', 0.12, 90); tone(1180, 0.2, 'sine', 0.05); };
  return audio;
}
