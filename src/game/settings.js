// The handful of settings the game actually acts on, kept on the device so they
// outlive a restart the way the save slots do.

const KEY = 'rockstar.settings';

export const DEFAULTS = { haptics: true, effects: true, sound: true, volume: 70 };

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw && typeof raw === 'object') return { ...DEFAULTS, ...raw };
  } catch {
    // Storage refused or held garbage: the defaults still stand.
  }
  return { ...DEFAULTS };
}

export const settings = read();

export function saveSettings() {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private mode: the setting still holds for this run.
  }
}

export function resetSettings() {
  Object.assign(settings, DEFAULTS);
  saveSettings();
}