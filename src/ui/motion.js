// The game's motion vocabulary, in one place: things arrive by fading up out
// of the room and leaving by sinking back into it, and anything that changed
// answers with one small kick. Keeping the timings here is what makes the
// screens feel like one product rather than each one doing its own thing.

/// Fades a set of objects up out of the dark, one after another.
/// `stagger` is the gap between neighbours in milliseconds; `from` the alpha it
/// starts at; `rise` a downward offset it starts from (in virtual pixels).
export function fadeIn(scene, targets, opts = {}) {
  const list = (Array.isArray(targets) ? targets : [targets]).filter(Boolean);
  if (!list.length) return;
  const { duration = 300, gap = 16, start = 0, rise = 0 } = opts;

  list.forEach((target, i) => {
    const alpha = target.alpha ?? 1;
    if (rise) {
      const y = target.y;
      target.y = y + rise;
      scene.tweens.add({
        targets: target,
        y,
        duration: duration + 120,
        delay: start + i * gap,
        ease: 'Cubic.easeOut'
      });
    }
    target.alpha = 0;
    scene.tweens.add({
      targets: target,
      alpha,
      duration,
      delay: start + i * gap,
      ease: 'Sine.easeOut'
    });
  });
}

/// One kick, for a figure or a label that has just changed.
export function kick(scene, target, scale = 1.12, duration = 280) {
  if (!target) return;
  scene.tweens.killTweensOf(target);
  target.setScale(scale);
  scene.tweens.add({ targets: target, scale: 1, duration, ease: 'Back.easeOut' });
}

/// A panel's own light, thrown once behind something that just happened: a
/// halo that swells and dies rather than a permanent glow.
export function halo(scene, x, y, w, h, color, alpha = 0.4) {
  const light = scene.add
    .image(x, y, 'light-soft')
    .setTint(color)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(alpha)
    .setDisplaySize(w, h);
  scene.tweens.add({
    targets: light,
    alpha: 0,
    scaleX: light.scaleX * 1.25,
    scaleY: light.scaleY * 1.25,
    duration: 620,
    ease: 'Cubic.easeOut',
    onComplete: () => light.destroy()
  });
  return light;
}
