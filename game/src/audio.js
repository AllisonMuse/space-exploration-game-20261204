// VOIDBOUND — tiny WebAudio synth. One job: bleeps and chimes with no audio
// files. Everything is created lazily on the first user gesture so browsers
// allow it; muted state persists for the run.

export function createAudio() {
  return { ctx: null, muted: false };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
  } catch {
    return null;
  }
  return audio.ctx;
}

function tone(audio, freq, dur, type, gain, slideTo) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Audio is decoration; a failure must never break the game.
  }
}

export function playScan(audio) {
  tone(audio, 880, 0.35, 'sine', 0.06, 1760);
}

export function playDiscovery(audio) {
  tone(audio, 523, 0.18, 'triangle', 0.09);
  setTimeout(() => tone(audio, 659, 0.18, 'triangle', 0.09), 110);
  setTimeout(() => tone(audio, 784, 0.35, 'triangle', 0.1), 220);
}

export function playClick(audio) {
  tone(audio, 1200, 0.06, 'square', 0.03);
}

export function playThrust(audio) {
  tone(audio, 90, 0.12, 'sawtooth', 0.02, 60);
}

export function playAlarm(audio) {
  tone(audio, 220, 0.3, 'square', 0.05, 180);
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
