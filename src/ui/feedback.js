// One place that plays feedback: the haptic, following its setting, so a screen
// never calls the haptics module without the switch being respected.

import { haptic } from '../haptics.js';
import { settings } from '../game/settings.js';

export function feel(name) {
  if (!settings.haptics) return;
  haptic(name);
}