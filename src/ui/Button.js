// A pressable surface, built from Graphics rather than Phaser's Shape objects
// so the corner radius, the label and the hit area are all one thing the
// layout can move. Everything on screen that can be tapped is one of these,
// and every one of them also answers a key.
//
// A solid action is a violet pill with its own halo; a quiet one is a sheet of
// light. Both sink under the finger and spring back, and the label and icon
// scale with them so the press reads as one piece of glass.

import { PAL, RADIUS, STYLES } from '../game/palette.js';
import { glass } from './glass.js';
import { onZoneResize } from './zone.js';
import { click } from '../audio.js';

const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif';

export function setFont(size, weight = '') {
  return {
    fontFamily: FONT,
    fontSize: `${size}px`,
    fontStyle: weight
  };
}

export function label(scene, x, y, text, size, color, weight = '') {
  return scene.add.text(x, y, text, { ...setFont(size, weight), color });
}

/// Blends a colour towards white (t > 0) or black (t < 0). Used for the two
/// ends of a gradient fill without carrying a second palette.
export function shift(color, t) {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  const to = t >= 0 ? 255 : 0;
  const k = Math.abs(t);
  const mix = (v) => Math.round(v + (to - v) * k);
  return (mix(r) << 16) | (mix(g) << 8) | mix(b);
}

export class Button {
  constructor(scene, opts) {
    this.scene = scene;
    this.opts = opts;
    this.styleKey = opts.style ?? 'card';
    this.enabled = true;
    this.pressed = false;

    this.gfx = scene.add.graphics();
    this.text = label(
      scene,
      0,
      0,
      opts.text ?? '',
      opts.size ?? 15,
      STYLES[this.styleKey].label,
      opts.weight ?? '600'
    ).setOrigin(0.5, 0.5);

    this.icon = null;
    if (opts.icon) {
      this.icon = scene.add.image(0, 0, `icon-${opts.icon}`).setDisplaySize(18, 18);
      this.icon.setTint(0xffffff);
    }

    // A Zone is the hit area: it does not draw, so the panel's look is entirely
    // the Graphics underneath it.
    this.zone = scene.add.zone(0, 0, 100, 40).setOrigin(0.5, 0.5);
    this.zone.setInteractive({ useHandCursor: true });

    this.zone.on('pointerdown', () => this.pressDown());
    this.zone.on('pointerup', () => this.pressUp());
    this.zone.on('pointerout', () => this.cancel());
    this.zone.on('pointerover', () => {
      if (!this.enabled) return;
      this.hovered = true;
      this.draw();
    });

    this.width = opts.width ?? 160;
    this.height = opts.height ?? 46;
    this.x = 0;
    this.y = 0;
    onZoneResize(this.zone, this.width, this.height);
    this.syncHalo();
    this.draw();
  }

  /// The primary action carries its own breathing light: a soft white halo
  /// behind it that swells and settles, so the one loud thing on a screen is
  /// alive even when nothing has been touched yet.
  syncHalo() {
    const want = this.styleKey === 'primary';
    if (want && !this.halo) {
      this.halo = this.scene.add
        .image(0, 0, 'light-soft')
        .setTint(0xffffff)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.12)
        .setDepth(-1);
      // A button inside a scrolling container keeps its halo in the same
      // container, behind the button's own panel, so the light travels with it.
      const parent = this.gfx.parentContainer;
      if (parent && typeof parent.addAt === 'function') {
        const at = (parent.list ?? []).indexOf(this.gfx);
        if (at >= 0) parent.addAt(this.halo, at);
        else parent.add(this.halo);
      }
      this.scene.tweens.add({
        targets: this.halo,
        alpha: { from: 0.035, to: 0.075 },
        duration: 2600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    } else if (!want && this.halo) {
      this.scene.tweens.killTweensOf(this.halo);
      this.halo.destroy();
      this.halo = null;
    }
    if (this.halo) {
      this.halo.setPosition(this.x, this.y);
      // A round pool of light rather than a squashed one: wide ellipses show
      // their flat top as a band across the button.
      const d = Math.max(this.width * 1.1, this.height * 3.2);
      this.halo.setDisplaySize(d, d);
    }
  }

  setIcon(name) {
    if (!this.icon) return;
    this.icon.setTexture(`icon-${name}`);
    this.icon.setScale(this.iconScale());
  }

  /// The icon's scale for its on-screen size of 18px, against whatever size
  /// the texture was drawn at.
  iconScale() {
    return this.icon.height ? 18 / this.icon.height : 0.2;
  }

  setText(text, size) {
    this.text.setText(text);
    if (size) this.text.setFontSize(size);
    this.layoutChildren();
  }

  setStyleKey(key) {
    this.styleKey = key;
    this.text.setColor(STYLES[key].label);
    this.syncHalo();
    this.draw();
  }

  setEnabled(value) {
    this.enabled = value;
    this.zone.input.enabled = value;
    this.draw();
  }

  setVisible(value) {
    this.visible = value;
    this.gfx.setVisible(value);
    this.text.setVisible(value);
    this.icon?.setVisible(value);
    this.halo?.setVisible(value);
    this.zone.input.enabled = value && this.enabled;
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
    this.gfx.setPosition(x, y);
    this.zone.setPosition(x, y);
    this.halo?.setPosition(x, y);
    this.layoutChildren();
    this.draw();
  }

  setSize(w, h) {
    this.width = w;
    this.height = h;
    onZoneResize(this.zone, w, h);
    this.syncHalo();
    this.layoutChildren();
    this.draw();
  }

  layoutChildren() {
    const hasText = Boolean(this.text.text);
    if (this.icon) {
      const gap = hasText ? 8 : 0;
      const size = this.icon.displayWidth;
      const total = size + gap + this.text.width;
      const startX = this.x - total / 2;
      this.icon.setPosition(startX + size / 2, this.y);
      this.text.setPosition(startX + size + gap + this.text.width / 2, this.y);
    } else {
      this.text.setPosition(this.x, this.y);
    }
    this.text.setVisible(hasText);
  }

  draw() {
    const style = STYLES[this.styleKey] ?? STYLES.card;
    const w = this.width;
    const h = this.height;
    const r = Math.min(this.opts.radius ?? RADIUS.md, h / 2);
    const x = -w / 2;
    const y = -h / 2;
    const g = this.gfx;
    const hot = this.hovered && this.enabled;

    g.clear();
    if (style.glass) {
      // A sheet of light: the rim brightens when the pointer is over it.
      glass(g, x, y, w, h, r, {
        tint: style.fill,
        alpha: this.enabled ? (style.fillAlpha ?? 0.7) : 0.4,
        edge: hot ? PAL.violetHi : style.stroke || PAL.glassEdge,
        edgeAlpha: hot ? 0.5 : 0.22,
        glow: hot ? PAL.glassGlow : 0,
        glowAlpha: 0.16,
        lift: false
      });
      // A hairline of light along the very top, so the sheet catches the room.
      g.lineStyle(1, PAL.glassHi, hot ? 0.3 : 0.14);
      g.lineBetween(x + r, y + 1, x + w - r, y + 1);
    } else {
      // A solid action: the colour carries it, with a shadow under it and one
      // soft band of light across the top so it reads as wet glass rather than
      // a flat rectangle. The band is a single rounded fill, so it can never
      // show a seam across the middle of the capsule.
      const a = this.enabled ? 1 : 0.34;
      const top = shift(style.fill, 0.3);

      g.fillStyle(0x000000, 0.3);
      g.fillRoundedRect(x, y + 4, w, h, r);

      g.fillStyle(style.fill, a);
      g.fillRoundedRect(x, y, w, h, r);
      g.fillStyle(top, 0.3 * a);
      g.fillRoundedRect(x + 1, y + 1, w - 2, h * 0.52, Math.max(0, r - 1));
      g.lineStyle(1, 0xffffff, 0.26 * a);
      g.strokeRoundedRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2, r);
    }

    if (this.pressed && this.enabled) {
      g.fillStyle(0x000000, 0.15);
      g.fillRoundedRect(x, y, w, h, r);
    }
    if (hot && this.enabled) {
      g.lineStyle(1.3, PAL.glassHi, 0.42);
      g.strokeRoundedRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2, r);
    }

    if (this.icon) {
      const base = STYLES[this.styleKey]?.label ?? PAL.ink;
      const tint = Number.parseInt(base.replace('#', ''), 16);
      this.icon.setTint(this.enabled ? tint : 0x5d5d66);
      this.icon.setAlpha(this.enabled ? 0.95 : 0.6);
    }
    this.text.setAlpha(this.enabled ? 1 : 0.45);
  }

  pressDown() {
    if (!this.enabled) return;
    this.pressed = true;
    this.draw();
    this.scene.tweens.killTweensOf(this.pieces());
    this.scene.tweens.add({
      targets: this.pieces(),
      scale: 0.955,
      duration: 110,
      ease: 'Sine.easeOut'
    });
    if (this.icon) {
      this.scene.tweens.killTweensOf(this.icon);
      this.scene.tweens.add({
        targets: this.icon,
        scale: this.iconScale() * 0.94,
        duration: 110,
        ease: 'Sine.easeOut'
      });
    }
  }

  /// The finger lifts inside the button: it springs back and the action runs.
  pressUp() {
    if (!this.enabled || !this.pressed) return;
    this.cancel();
    // A scroll that ended over the button is not a press on it.
    if (this.scene.tapOk && !this.scene.tapOk()) return;
    click(0.7);
    this.opts.onPress?.();
  }

  cancel() {
    if (!this.pressed && !this.hovered) return;
    const wasPressed = this.pressed;
    this.pressed = false;
    this.hovered = false;
    this.draw();
    if (wasPressed) {
      this.scene.tweens.killTweensOf(this.pieces());
      this.scene.tweens.add({
        targets: this.pieces(),
        scale: 1,
        duration: 300,
        ease: 'Back.easeOut'
      });
      if (this.icon) {
        this.scene.tweens.killTweensOf(this.icon);
        this.scene.tweens.add({
          targets: this.icon,
          scale: this.iconScale(),
          duration: 300,
          ease: 'Back.easeOut'
        });
      }
    }
  }

  /// Every part of the button that moves together when it is pressed.
  pieces() {
    return this.icon ? [this.gfx, this.text, this.icon] : [this.gfx, this.text];
  }

  destroy() {
    if (this.halo) {
      this.scene.tweens.killTweensOf(this.halo);
      this.halo.destroy();
      this.halo = null;
    }
    this.gfx.destroy();
    this.text.destroy();
    this.icon?.destroy();
    this.zone.destroy();
  }
}
