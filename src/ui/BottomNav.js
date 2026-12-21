// The bar fixed at the foot of the four main screens: Home, Studio, Social and
// Settings. It is part of the chrome, not a control inside a screen, so the
// same four places are always exactly where the thumb left them.
//
// It is a floating capsule of glass rather than a slab welded across the foot:
// the room shows around and under it, the active tab is a lit capsule of its
// own that pops into place when a screen opens, and the icons are the only
// thing on it.

import { PAL } from '../game/palette.js';
import { label } from './Button.js';
import { glass } from './glass.js';
import { fitZone } from './zone.js';
import { feel } from './feedback.js';
import { click } from '../audio.js';
import { safeBottom } from './view.js';

export const TABS = [
  { key: 'Home', icon: 'house', name: 'خانه' },
  { key: 'Studio', icon: 'mic', name: 'استودیو' },
  { key: 'Social', icon: 'users', name: 'سوشال' },
  { key: 'Settings', icon: 'settings', name: 'تنظیمات' }
];

const HEIGHT = 60;
const SIDE = 14;
const INSET = 10;

export class BottomNav {
  constructor(scene, activeKey) {
    this.scene = scene;
    this.activeKey = activeKey;
    this.height = HEIGHT + INSET;

    this.band = scene.add.graphics();

    this.tabs = TABS.map((tab) => {
      const item = {
        tab,
        gfx: scene.add.graphics(),
        icon: scene.add.image(0, 0, `icon-${tab.icon}`).setDisplaySize(20, 20),
        text: label(scene, 0, 0, tab.name, 9, PAL.inkDim, '600').setOrigin(0.5),
        zone: scene.add.zone(0, 0, 10, 10).setOrigin(0.5)
      };
      item.zone.setInteractive({ useHandCursor: true });
      item.zone.on('pointerup', () => this.tap(item));
      return item;
    });
  }

  tap(item) {
    if (this.scene.tapOk && !this.scene.tapOk()) return;
    feel('tick');
    if (item.tab.key === this.activeKey) {
      click(0.5);
      return;
    }
    click(0.8);
    this.scene.scene.start(item.tab.key);
  }

  layout(view) {
    const { width, height } = view;
    const zoom = view.zoom || 1;
    const inset = safeBottom() / zoom;
    const bottom = height - INSET - inset;
    const top = bottom - HEIGHT;

    const pad = Math.min(SIDE, width * 0.04);
    const inner = Math.min(width - pad * 2, 520);
    const offX = (width - inner) / 2;

    // The capsule: one sheet of dark glass floating over the room.
    this.band.clear();
    glass(this.band, offX, top, inner, HEIGHT, HEIGHT / 2, {
      tint: PAL.bgDeep,
      alpha: 0.82,
      edge: PAL.glassEdge,
      edgeAlpha: 0.35,
      glow: 0,
      sheen: false
    });

    const w = inner / TABS.length;

    this.tabs.forEach((item, i) => {
      const x = offX + inner - w / 2 - i * w;
      const active = item.tab.key === this.activeKey;

      fitZone(item.zone, x, top + HEIGHT / 2, w, HEIGHT);

      item.gfx.clear();
      if (active) {
        // The active tab is its own capsule: a soft sheet of white light.
        glass(item.gfx, x - w / 2 + 7, top + 6, w - 14, HEIGHT - 12, 16, {
          tint: PAL.face,
          alpha: 0.12,
          edge: PAL.glassHi,
          edgeAlpha: 0.3,
          glow: 0,
          lift: false
        });
        item.gfx.fillStyle(0xffffff, 0.9);
        item.gfx.fillCircle(x, top + HEIGHT - 9, 2);
      }

      item.icon.setPosition(x, top + HEIGHT / 2 - 7);
      item.icon.setTint(active ? PAL.ink : 0x73737c);
      item.icon.setAlpha(active ? 1 : 0.8);
      // The active tab's icon sits a hair larger, scaled against the texture's
      // own size so a bigger source stays the same size on screen.
      const base = item.icon.height ? 20 / item.icon.height : 0.2;
      item.icon.setScale(active ? base : base * 0.94);

      item.text.setPosition(x, top + HEIGHT / 2 + 14);
      item.text.setColor(active ? PAL.ink : PAL.inkDim);
      item.text.setAlpha(active ? 1 : 0.78);
    });

    // The lit capsule arrives with the screen rather than being there already.
    const lit = this.tabs.find((item) => item.tab.key === this.activeKey);
    if (lit && !this.__popped) {
      this.__popped = true;
      const x = lit.icon.x;
      const y = top + HEIGHT / 2;
      const mark = this.scene.add
        .image(x, y, 'light-soft')
        .setTint(PAL.violet)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDisplaySize(w * 1.4, HEIGHT * 1.6);
      this.scene.tweens.add({
        targets: mark,
        alpha: { from: 0.45, to: 0 },
        scaleX: { from: mark.scaleX * 0.8, to: mark.scaleX },
        duration: 620,
        ease: 'Cubic.easeOut',
        onComplete: () => mark.destroy()
      });
    }
  }
}
