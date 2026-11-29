// Synthesised sound only: every effect is an oscillator blip or a filtered
// noise burst through WebAudio, and the ambient drone is two quiet sines.
// Nothing here loads a file, and any audio failure is swallowed so the game
// never stops because sound did.

let audioCtx = null;
let muted = false;
let droneStarted = false;

function context() {
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function blip(freqFrom, freqTo, seconds, type, gain) {
  const ctx = context();
  if (!ctx || muted) return;
  try {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), ctx.currentTime + seconds);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound must never break the game.
  }
}

function noiseBurst(seconds, filterFreq, gain) {
  const ctx = context();
  if (!ctx || muted) return;
  try {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start();
  } catch {
    // Sound must never break the game.
  }
}

export const sfx = {
  jab() { blip(220, 90, 0.09, 'square', 0.16); noiseBurst(0.06, 2400, 0.12); },
  heavy() { blip(160, 45, 0.18, 'sawtooth', 0.22); noiseBurst(0.14, 1200, 0.2); },
  block() { blip(520, 380, 0.07, 'triangle', 0.14); },
  jump() { blip(280, 520, 0.12, 'sine', 0.1); },
  dash() { noiseBurst(0.1, 3200, 0.1); },
  special() { blip(700, 180, 0.25, 'sawtooth', 0.16); noiseBurst(0.2, 4200, 0.12); },
  ko() { blip(120, 30, 0.6, 'sawtooth', 0.28); noiseBurst(0.5, 900, 0.25); },
  round() { blip(440, 440, 0.1, 'triangle', 0.14); blip(660, 660, 0.16, 'triangle', 0.14); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

/** Start the quiet two-note drone on the first user gesture. */
export function startDrone() {
  const ctx = context();
  if (!ctx || droneStarted || muted) return;
  droneStarted = true;
  try {
    const amp = ctx.createGain();
    amp.gain.value = 0.035;
    amp.connect(ctx.destination);
    for (const freq of [110, 164.81]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(amp);
      osc.start();
    }
  } catch {
    // Sound must never break the game.
  }
}
