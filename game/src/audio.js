// audio.js — WebAudio bleeps only. No audio files, no network: every sound
// is a short oscillator envelope built at play time. One master gain, one
// mute toggle (M), and a small pitch rise per chain link so a long chain
// sounds like it is climbing.

export function createAudio() {
  return {
    ctx: null,
    master: null,
    muted: false,
    ready: false,
  };
}

// AudioContext needs a user gesture, so it is created lazily on the first
// sound after the player starts. Until then every play call is a no-op.
export function ensureAudio(audio) {
  if (audio.ready) return true;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
    audio.ready = true;
    return true;
  } catch (err) {
    return false;
  }
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (!audio.ready || audio.muted || !audio.ctx) return;
  try {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    const t0 = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (err) {
    // Sound is garnish; a failure here must never break the game.
  }
}

// A pickup blips higher with every chain link: the chain sounds like it climbs.
export function playPickupBlip(audio, chain) {
  const step = Math.min(chain, 12);
  tone(audio, 520 + step * 45, 0.12, 'sine', 0.35);
}

// Finishing a chain of five pays a little rising arpeggio.
export function playChainRise(audio, chain) {
  const base = 500 + Math.min(chain, 12) * 40;
  tone(audio, base, 0.1, 'triangle', 0.3);
  window.setTimeout(() => tone(audio, base * 1.25, 0.12, 'triangle', 0.3), 70);
  window.setTimeout(() => tone(audio, base * 1.5, 0.16, 'triangle', 0.3), 140);
}

// A near miss gets a quick bright tick, distinct from a pickup.
export function playNearMissTick(audio) {
  tone(audio, 980, 0.07, 'square', 0.12);
}

// A dash whooshes down in pitch.
export function playDashWhoosh(audio) {
  tone(audio, 700, 0.18, 'sawtooth', 0.14, 180);
}

// Death is a low thud with a falling tone underneath.
export function playDeathThud(audio) {
  tone(audio, 160, 0.35, 'sine', 0.5, 50);
  tone(audio, 90, 0.4, 'triangle', 0.4, 40);
}

// A new tide opens with a short two-note horn.
export function playTideHorn(audio) {
  tone(audio, 392, 0.16, 'triangle', 0.3);
  window.setTimeout(() => tone(audio, 523, 0.24, 'triangle', 0.3), 130);
}

export function playClick(audio) {
  tone(audio, 660, 0.06, 'sine', 0.2);
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}
