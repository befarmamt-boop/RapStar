// A switch: a glass pill whose track fills with violet as the knob slides, and
// a Zone as the hit area so tapping it flips it like every other control. The
// knob is white glass with a shadow under it, and it grows a hair under a
// finger so the flip has weight.

import { PAL } from '../game/palette.js';
import { glass } from './glass.js';
import { onZoneResize } from './zone.js';
import { click } from '../audio.js';
import { feel } from './feedback.js';

export class Toggle {
  constructor(scene, { value = false, onChange }) {
    this.scene = scene;
    this.value = value;
    this.onChange = onChange;
    this.width = 52;
    this.height = 28;
    this.x = 0;
    this.y = 0;
    this.t = value ? 1 : 0;

    this.gfx = scene.add.graphics();
    this.zone = scene.add.zone(0, 0, this.width, this.height).setOrigin(0.5, 0.5);
    this.zone.setInteractive({ useHandCursor: true });
    this.zone.on('pointerup', () => this.flip());
    onZoneResize(this.zone, this.width, this.height);
    this.draw();
  }

  flip() {
    this.set(!this.value);
    this.onChange?.(this.value);
  }

  set(value) {
    this.value = Boolean(value);
    this.slide();
    feel('pick');
    click(0.7);
  }

  /// The knob slides across the glass instead of jumping.
  slide() {
    const to = this.value ? 1 : 0;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      t: to,
      duration: 230,
      ease: 'Cubic.easeOut',
      onUpdate: () => this.draw(),
      onComplete: () => {
        this.t = to;
        this.draw();
      }
    });
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
    this.gfx.setPosition(x, y);
    this.zone.setPosition(x, y);
  }

  setSize(w, h) {
    this.width = w;
    this.height = h;
    onZoneResize(this.zone, w, h);
    this.draw();
  }

  draw() {
    const w = this.width;
    const h = this.height;
    const r = h / 2;
    const t = this.t ?? (this.value ? 1 : 0);

    this.gfx.clear();
    glass(this.gfx, -w / 2, -h / 2, w, h, r, {
      tint: PAL.panelDeep,
      alpha: 0.8,
      edge: PAL.stroke,
      edgeAlpha: 0.7,
      lift: false,
      sheen: false
    });
    if (t > 0) {
      // The track fills with white as the knob moves across: on is light.
      this.gfx.fillStyle(0xffffff, 0.92 * t);
      this.gfx.fillRoundedRect(-w / 2, -h / 2, w, h, r);
      this.gfx.fillStyle(0xffffff, 0.3 * t);
      this.gfx.fillRoundedRect(-w / 2, -h / 2, w, h * 0.52, r);
      this.gfx.lineStyle(1, 0xffffff, 0.5 * t);
      this.gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
    }

    // The knob: on the left when off, on the right when on. Off it is white on
    // the dark track; on, the track is lit white, so the knob goes dark to
    // keep its edge.
    const knobR = r - 4;
    const kx = r - w / 2 + t * (w - h);
    const dark = t > 0.5;
    this.gfx.fillStyle(0x000000, 0.38);
    this.gfx.fillCircle(kx, 1.6, knobR);
    this.gfx.fillStyle(dark ? 0x0d0d10 : 0xffffff, 1);
    this.gfx.fillCircle(kx, 0, knobR);
    this.gfx.lineStyle(1, dark ? 0xffffff : 0x000000, dark ? 0.3 : 0.35);
    this.gfx.strokeCircle(kx, 0, knobR);
    this.gfx.fillStyle(0xffffff, dark ? 0.5 : 0.9);
    this.gfx.fillCircle(kx - knobR * 0.24, -knobR * 0.34, knobR * 0.36);
  }
}
