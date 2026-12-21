// The game's only sound: a short, dull click made with the WebAudio API so the
// sound settings are something the player can hear. No file is loaded.

import { settings } from './game/settings.js';

let ctx = null;

function context() {
  if (ctx) return ctx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    ctx = new AudioCtx();
  } catch {
    ctx = null;
  }
  return ctx;
}

/// Plays the tap the UI answers with. Strength scales the sound for a heavy
/// action like a release against a light one like a page flip.
export function click(strength = 1) {
  if (!settings.sound) return;
  const audio = context();
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume();

  const now = audio.currentTime;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.08 * strength * (settings.volume / 100), now);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);

  const osc = audio.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(210, now + 0.05);

  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}