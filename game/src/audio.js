// Tidepool Dash — all sound is synthesized with WebAudio, no audio files.
// Short blips only: a rising chirp for pearls, a low thud for a hit, a
// little arpeggio when a wave clears. Created lazily on first input, so a
// silent first paint never blocks the game.

let audioContext = null;
let muted = false;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    audioContext = new Ctor();
  } catch {
    audioContext = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function blip(freqStart, freqEnd, seconds, type, gainValue) {
  if (!audioContext || muted) return;
  try {
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch {
    // Sound is garnish: a failure here must never break the game.
  }
}

export function playPearl(multiplier) {
  // Higher chain, higher chirp: the player hears the multiplier climb.
  const base = 620 + Math.min(multiplier, 5) * 90;
  blip(base, base * 1.6, 0.12, 'sine', 0.12);
}

export function playHurt() {
  blip(220, 55, 0.28, 'sawtooth', 0.16);
}

export function playWaveClear() {
  blip(523, 523, 0.09, 'triangle', 0.1);
  setTimeout(() => blip(659, 659, 0.09, 'triangle', 0.1), 90);
  setTimeout(() => blip(784, 784, 0.16, 'triangle', 0.12), 180);
}

export function playTideWarning() {
  blip(330, 260, 0.2, 'square', 0.06);
}

export function playGameOver() {
  blip(392, 392, 0.14, 'triangle', 0.1);
  setTimeout(() => blip(311, 311, 0.14, 'triangle', 0.1), 150);
  setTimeout(() => blip(233, 180, 0.3, 'triangle', 0.1), 300);
}
