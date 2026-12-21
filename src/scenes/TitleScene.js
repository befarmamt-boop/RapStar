// The first thing the game shows. Minimal on purpose: one wordmark that comes
// up out of the dark letter by letter, a violet light behind it that never
// stops breathing, and one way in.
//
// The wordmark is drawn as a faded outline copy behind a bright copy, so it
// reads as glass lit from behind; a slow scan of light crosses it every few
// seconds so a still screen is never quite still.

import { PAL, HEX } from '../game/palette.js';
import { createBackdrop } from '../ui/backdrop.js';
import { Button, label } from '../ui/Button.js';
import { halo } from '../ui/motion.js';
import { feel } from '../ui/feedback.js';
import { applyView } from '../ui/view.js';
import { ensureLightTextures } from '../ui/glow.js';

const DISPLAY = '"SF Pro Display", -apple-system, "Segoe UI", "Helvetica Neue", system-ui, sans-serif';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    this.leaving = false;
    ensureLightTextures(this);
    this.backdrop = createBackdrop(this);

    this.beam = this.add.graphics();

    // The glow the wordmark sits inside.
    this.aura = this.add
      .image(0, 0, 'light-soft')
      .setTint(PAL.violet)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.5);

    this.ghost = this.add
      .text(0, 0, 'ROCKSTAR', {
        fontFamily: DISPLAY,
        fontSize: '84px',
        fontStyle: '900',
        color: '#ffffff'
      })
      .setOrigin(0.5)
      .setAlpha(0.1);

    this.title = this.add
      .text(0, 0, 'ROCKSTAR', {
        fontFamily: DISPLAY,
        fontSize: '84px',
        fontStyle: '900',
        color: PAL.ink
      })
      .setOrigin(0.5);

    this.kicker = label(this, 0, 0, 'از یک اتاق تا استیج اصلی', 11, PAL.inkDim, '600').setOrigin(0.5);

    this.rule = this.add.graphics();

    this.menu = new Button(this, {
      text: 'شروع',
      icon: 'play',
      style: 'primary',
      size: 18,
      width: 220,
      height: 56,
      radius: 28,
      onPress: () => this.begin()
    });

    this.footNote = label(this, 0, 0, 'نسخه بتا', 9.5, PAL.inkFaint, '500').setOrigin(0.5);

    this.scale.on('resize', this.applyView, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.applyView, this);
    });

    this.input.keyboard.on('keydown-ENTER', () => this.begin());
    this.input.keyboard.on('keydown-SPACE', () => this.begin());
    this.input.on('pointerdown', (pointer, over) => {
      // A tap anywhere that is not on the button still starts the game.
      if (over.length === 0) this.begin();
    });

    this.applyView(this.scale.gameSize);
    this.intro();
  }

  /// Everything comes up out of the dark in its own time: the light first, then
  /// the wordmark, then the way in.
  intro() {
    this.title.setAlpha(0);
    this.ghost.setAlpha(0);
    this.kicker.setAlpha(0);
    this.menu.gfx.setAlpha(0);
    this.menu.text.setAlpha(0);
    this.menu.icon?.setAlpha(0);
    this.footNote.setAlpha(0);

    this.tweens.add({ targets: this.aura, alpha: { from: 0, to: 0.3 }, duration: 1200, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: this.title, alpha: 1, duration: 900, delay: 260, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: this.ghost, alpha: 0.1, duration: 1100, delay: 380, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: this.kicker, alpha: 1, duration: 700, delay: 620 });
    this.tweens.add({ targets: this.footNote, alpha: 1, duration: 700, delay: 900 });

    this.title.setScale((this.fitScale ?? 1) * 1.06);
    this.tweens.add({
      targets: this.title,
      scale: this.fitScale ?? 1,
      duration: 1100,
      delay: 260,
      ease: 'Cubic.easeOut'
    });

    const parts = [this.menu.gfx, this.menu.text, this.menu.icon].filter(Boolean);
    this.tweens.add({ targets: parts, alpha: 1, duration: 520, delay: 760, ease: 'Sine.easeOut' });
    this.menu.gfx.setScale(0.92);
    this.tweens.add({ targets: this.menu.gfx, scale: 1, duration: 620, delay: 760, ease: 'Back.easeOut' });

    // The light behind the wordmark breathes for as long as the screen is up.
    this.tweens.add({
      targets: this.aura,
      scale: { from: 1, to: 1.14 },
      duration: 5200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // And a slow scan of light crosses the wordmark, then waits.
    this.time.addEvent({
      delay: 4200,
      loop: true,
      callback: () => this.scan()
    });
  }

  /// A wash of light travelling across the title, drawn as a soft image that
  /// sweeps from one edge to the other and then fades.
  scan() {
    if (this.leaving || !this.title) return;
    const w = this.title.displayWidth * 0.5;
    const light = this.add
      .image(this.title.x - w, this.title.y, 'light-soft')
      .setTint(PAL.violetHi)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.3)
      .setDisplaySize(this.title.displayHeight * 0.7, this.title.displayHeight * 1.5);
    // It sweeps behind the letters, so the wordmark is lit rather than washed.
    light.setDepth(this.title.depth - 1);
    this.tweens.add({
      targets: light,
      x: this.title.x + w,
      alpha: { from: 0.34, to: 0 },
      duration: 1500,
      ease: 'Sine.easeInOut',
      onComplete: () => light.destroy()
    });
  }

  begin() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    halo(this, this.menu.x, this.menu.y, 360, 200, PAL.violet, 0.5);
    this.cameras.main.fadeOut(240, 0, 0, 0);
    this.time.delayedCall(220, () => this.scene.start('Slots'));
  }

  applyView(gameSize) {
    this.view = applyView(this, gameSize);
    this.layout(this.view);
  }

  layout(view) {
    const { width, height } = view;
    this.width = width;
    this.height = height;
    this.backdrop.layout(width, height);

    const pad = Math.min(24, width * 0.06);
    const col = Math.min(width - pad * 2, 560);
    const cx = width / 2;

    const titleY = height * 0.34;
    // The wordmark is set once, then scaled to whatever width it is given, so
    // the ghost and the bright copy always sit on top of each other. It never
    // runs off the panel.
    const k = Math.min(1, (col * 0.96) / this.title.width, (height * 0.19) / this.title.height);
    const fit = Math.max(0.24, k);
    this.fitScale = fit;
    this.title.setScale(fit).setPosition(cx, titleY);
    this.ghost.setScale(fit * 1.012).setPosition(cx, titleY + 1);
    this.aura.setPosition(cx, titleY);
    this.aura.setDisplaySize(this.title.displayWidth * 1.6, this.title.displayHeight * 3.2);

    const half = this.title.displayHeight / 2;
    this.kicker.setPosition(cx, titleY + half + 22);

    this.drawRule(cx, titleY + half + 42, Math.min(col * 0.34, 120));

    const buttonY = Math.max(height * 0.68, titleY + half + 96);
    this.menu.setPosition(cx, buttonY);
    this.menu.setSize(Math.min(col, 220), 56);
    this.footNote.setPosition(cx, Math.min(height - 24, buttonY + 62));
  }

  /// A hairline with a violet bead in its middle: the only ornament on screen.
  drawRule(cx, y, half) {
    const g = this.rule;
    g.clear();
    g.lineStyle(1, PAL.glassEdge, 0.22);
    g.lineBetween(cx - half, y, cx - 8, y);
    g.lineBetween(cx + 8, y, cx + half, y);
    g.fillStyle(PAL.violetHi, 0.9);
    g.fillCircle(cx, y, 2);
    g.fillStyle(PAL.violet, 0.28);
    g.fillCircle(cx, y, 5);
  }
}
