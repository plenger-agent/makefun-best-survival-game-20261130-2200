// Sound, all of it synthesised: no audio files ship with the game.
// A tiny WebAudio kit — a thock for the axe, a chime for a pickup, a
// crackle for the fire — plus a slow ambient pad that never gets loud.

let ctx = null;
let muted = false;
let padNodes = null;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Toggle the mute; returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  if (padNodes) padNodes.gain.gain.value = muted ? 0 : 0.05;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  gain.gain.setValueAtTime(vol, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noiseBurst(dur, vol, filterFreq) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

/** Play one named effect. Unknown names are silent, never an error. */
export function playSound(name) {
  switch (name) {
    case 'chop':
      tone(180, 0.09, 'square', 0.12, 90);
      noiseBurst(0.06, 0.1, 900);
      break;
    case 'pickup':
      tone(660, 0.12, 'sine', 0.14, 990);
      break;
    case 'moth':
      tone(880, 0.16, 'sine', 0.12, 1320);
      tone(1174, 0.2, 'sine', 0.07, 1568);
      break;
    case 'build':
      tone(220, 0.1, 'triangle', 0.16, 160);
      tone(330, 0.14, 'triangle', 0.12, 220);
      break;
    case 'eat':
      tone(520, 0.1, 'sine', 0.12, 700);
      break;
    case 'hurt':
      tone(140, 0.25, 'sawtooth', 0.18, 70);
      break;
    case 'swing':
      noiseBurst(0.18, 0.12, 2400);
      break;
    case 'repel':
      tone(300, 0.2, 'sine', 0.12, 90);
      break;
    case 'howl':
      tone(220, 0.8, 'sawtooth', 0.1, 440);
      break;
    case 'dawn':
      tone(523, 0.5, 'sine', 0.1);
      tone(659, 0.5, 'sine', 0.1);
      tone(784, 0.7, 'sine', 0.12);
      break;
    case 'win':
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.12), i * 160));
      break;
    case 'lose':
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.12), i * 200));
      break;
    default:
      break;
  }
}

/** Start the low ambient pad (two detuned sines, barely there). */
export function startAmbience() {
  if (muted || padNodes) return;
  const ac = audioCtx();
  if (!ac) return;
  const gain = ac.createGain();
  gain.gain.value = 0.05;
  gain.connect(ac.destination);
  const o1 = ac.createOscillator();
  o1.type = 'sine';
  o1.frequency.value = 110;
  const o2 = ac.createOscillator();
  o2.type = 'sine';
  o2.frequency.value = 164.8;
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ac.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(gain.gain);
  o1.connect(gain);
  o2.connect(gain);
  o1.start();
  o2.start();
  lfo.start();
  padNodes = { gain, o1, o2, lfo };
}
