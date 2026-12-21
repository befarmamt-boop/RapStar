// One career, shared by every screen. Screens never build a second one.

import { GameState } from './state.js';

export const game = new GameState();

// The release being built, held while moving between its screens: opening the
// track picker starts another scene, and the edits made before it would be
// lost with the first one unless something outlives the scene.
export const work = { project: null };