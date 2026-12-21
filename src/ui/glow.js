// Soft light, painted once on a canvas and reused everywhere: the aurora in
// the room, the dust drifting through it, the halo behind an action and the
// ring a portrait sits in are all the same radial gradient at different sizes.
// A canvas gradient is the only cheap way to get a truly soft edge — a
// Graphics circle shows its stepping at every size.

let made = false;

function radial(size, stops) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/// Makes the two light textures for this game, once. Safe to call from any
/// scene: a texture manager keeps them for the life of the page.
export function ensureLightTextures(scene) {
  if (made && scene.textures.exists('light-soft') && scene.textures.exists('light-dot')) return;
  if (!scene.textures.exists('light-soft')) {
    scene.textures.addCanvas(
      'light-soft',
      radial(256, [
        [0, 'rgba(255,255,255,0.95)'],
        [0.28, 'rgba(255,255,255,0.44)'],
        [0.58, 'rgba(255,255,255,0.13)'],
        [1, 'rgba(255,255,255,0)']
      ])
    );
  }
  if (!scene.textures.exists('light-dot')) {
    scene.textures.addCanvas(
      'light-dot',
      radial(32, [
        [0, 'rgba(255,255,255,1)'],
        [0.42, 'rgba(255,255,255,0.72)'],
        [1, 'rgba(255,255,255,0)']
      ])
    );
  }
  made = true;
}
