// The room every screen stands in: pure black, with three almost-invisible
// washes of light breathing in it and a few pale motes drifting up. A thin
// floor hairline carries a quiet equaliser — the game's own pulse, always
// moving at the edge of noticing so a still screen never reads as a
// screenshot. No colour: the room is black and the light is white, with one
// whisper of lilac in the corner wash.
//
// A Graphics object paints what never moves. Everything that breathes or
// drifts is a tinted sprite whose size and opacity are driven by a tween on a
// small state object, so a resize can re-place it without fighting the tween.

import { PAL } from '../game/palette.js';
import { settings } from '../game/settings.js';
import { ensureLightTextures } from './glow.js';

const EQ_HEIGHTS = [
  0.26, 0.5, 0.36, 0.72, 0.44, 0.22, 0.58, 0.82, 0.32, 0.54, 0.26, 0.64,
  0.4, 0.76, 0.3, 0.48, 0.68, 0.24, 0.6, 0.38, 0.74, 0.3, 0.46, 0.56
];

const DUST = 12;

export function createBackdrop(scene) {
  ensureLightTextures(scene);

  const gfx = scene.add.graphics();
  gfx.setDepth(-20);

  const layer = (texture, tint, alpha) => {
    const img = scene.add.image(0, 0, texture);
    img.setTint(tint);
    img.setAlpha(alpha);
    img.setBlendMode(Phaser.BlendModes.ADD);
    img.setDepth(-19);
    return {
      img,
      alpha,
      x: 0,
      y: 0,
      w: 256,
      h: 256,
      pulse: 1,
      lift: 0,
      place(x, y, w, h) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.apply();
      },
      apply() {
        this.img.setPosition(this.x, this.y + this.lift);
        this.img.setDisplaySize(Math.max(1, this.w * this.pulse), Math.max(1, this.h * this.pulse));
        // A breathing wash also brightens a little as it swells.
        this.img.setAlpha(this.alpha * (1 + (this.pulse - 1) * 2.4));
      }
    };
  };

  // Three washes: a wide one at the top, a low one in a corner, and the one
  // lilac whisper at the side.
  const top = layer('light-soft', 0xffffff, 0.055);
  const low = layer('light-soft', 0xffffff, 0.035);
  const side = layer('light-soft', 0xd9d3f0, 0.045);

  const dust = [];
  for (let i = 0; i < DUST; i += 1) {
    const node = layer('light-dot', 0xffffff, 0.06 + (i % 5) * 0.03);
    node.drift = i;
    dust.push(node);
  }

  let lit = false;

  const startLight = () => {
    if (lit) return;
    lit = true;

    const pulse = (node, to, duration, delay) => {
      scene.tweens.add({
        targets: node,
        pulse: to,
        duration,
        delay,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        onUpdate: () => node.apply()
      });
    };
    pulse(top, 1.12, 9000, 0);
    pulse(low, 1.08, 12000, 1200);
    pulse(side, 1.1, 14000, 500);

    dust.forEach((node) => {
      scene.tweens.add({
        targets: node,
        lift: -14 - (node.drift % 5) * 7,
        duration: 5200 + (node.drift % 6) * 900,
        delay: node.drift * 380,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        onUpdate: () => node.apply()
      });
    });
  };

  return {
    gfx,
    /// Paints the room for a panel of this size.
    layout(width, height) {
      const on = settings.effects;
      [top, low, side, ...dust].forEach((node) => node.img.setVisible(on));

      gfx.clear();
      gfx.fillStyle(PAL.bg, 1);
      gfx.fillRect(0, 0, width, height);
      if (!on) return;

      // The floor: a hairline with the equaliser standing on it, short of the
      // very bottom edge where the device keeps its own gesture.
      const band = Math.max(34, height * 0.055);
      const floor = height - 10;
      gfx.lineStyle(1, PAL.glassEdge, 0.12);
      gfx.lineBetween(0, floor - band, width, floor - band);

      const n = EQ_HEIGHTS.length;
      const gap = width / n;
      const barW = Math.max(2.5, gap * 0.4);
      for (let i = 0; i < n; i += 1) {
        const h = band * EQ_HEIGHTS[i];
        const x = i * gap + (gap - barW) / 2;
        const marker = i % 5 === 0;
        gfx.fillStyle(marker ? 0xffffff : PAL.glassEdge, marker ? 0.2 : 0.1);
        gfx.fillRoundedRect(x, floor - h, barW, h, barW / 2);
      }

      // The light: three soft washes, each a tinted radial gradient.
      const cx = width / 2;
      const big = Math.max(width, height);
      top.place(cx, -height * 0.14, big * 1.55, big * 0.95);
      low.place(width * 0.88, height * 1.04, big * 1.1, big * 0.8);
      side.place(-width * 0.05, height * 0.46, big * 0.85, big * 0.85);

      dust.forEach((node, i) => {
        const fx = Math.abs(Math.sin(i * 12.9898 + 1.3) * 43758.5453) % 1;
        const fy = Math.abs(Math.sin(i * 78.233 + 0.7) * 12543.123) % 1;
        const size = 5 + (i % 3) * 4;
        node.place(fx * width, fy * height * 0.86, size, size);
      });

      startLight();
    }
  };
}
