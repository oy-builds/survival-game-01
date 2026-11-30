// Sound, synthesized live with WebAudio — no audio files, no network. A chop is a short
// filtered thud, a pickup is a bright blip, a wolf's howl is a sliding sine, and the night
// gets a low wind bed. Everything is quiet by default until the first click unlocks audio.

let audioCtx = null;
let muted = false;
let windNodes = null;

export function unlockAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
  } catch {
    audioCtx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopWind();
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!audioCtx || muted) return;
  try {
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
    amp.gain.setValueAtTime(gain, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(amp);
    amp.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch {
    // Audio is decoration; a failure here must never break the game.
  }
}

function noiseBurst(dur, gain, lowFreq) {
  if (!audioCtx || muted) return;
  try {
    const len = Math.floor(audioCtx.sampleRate * dur);
    const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const amp = audioCtx.createGain();
    amp.gain.value = gain;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(audioCtx.destination);
    src.start();
  } catch {
    // Audio is decoration; a failure here must never break the game.
  }
}

export function playSound(name) {
  switch (name) {
    case 'chop':
      noiseBurst(0.09, 0.5, 900);
      tone(180, 0.08, 'triangle', 0.25, 90);
      break;
    case 'mine':
      noiseBurst(0.07, 0.5, 2400);
      tone(320, 0.06, 'square', 0.12, 200);
      break;
    case 'pick':
      tone(660, 0.09, 'sine', 0.3, 990);
      break;
    case 'hit':
      noiseBurst(0.08, 0.5, 1600);
      tone(140, 0.12, 'sawtooth', 0.2, 70);
      break;
    case 'hurt':
      tone(220, 0.25, 'sawtooth', 0.3, 110);
      break;
    case 'build':
      tone(392, 0.12, 'triangle', 0.3);
      setTimeout(() => tone(523, 0.16, 'triangle', 0.3), 110);
      break;
    case 'cook':
      tone(523, 0.1, 'sine', 0.3);
      setTimeout(() => tone(784, 0.18, 'sine', 0.3), 100);
      break;
    case 'eat':
      tone(440, 0.07, 'sine', 0.25, 620);
      break;
    case 'howl':
      tone(520, 0.9, 'sine', 0.16, 780);
      setTimeout(() => tone(780, 0.7, 'sine', 0.1, 620), 350);
      break;
    case 'win':
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.3), i * 140));
      break;
    case 'lose':
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.25), i * 170));
      break;
    case 'dawn':
      tone(523, 0.25, 'sine', 0.22);
      setTimeout(() => tone(659, 0.3, 'sine', 0.22), 160);
      setTimeout(() => tone(784, 0.4, 'sine', 0.22), 320);
      break;
    default:
      tone(440, 0.08, 'sine', 0.2);
      break;
  }
}

export function startWind() {
  if (!audioCtx || muted || windNodes) return;
  try {
    const len = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const amp = audioCtx.createGain();
    amp.gain.value = 0.05;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(audioCtx.destination);
    src.start();
    windNodes = { src, amp };
  } catch {
    windNodes = null;
  }
}

export function stopWind() {
  if (!windNodes) return;
  try {
    windNodes.src.stop();
  } catch {
    // Already stopped.
  }
  windNodes = null;
}
