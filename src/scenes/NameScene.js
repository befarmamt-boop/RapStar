// Character setup, step one: the stage name. The field is a real input laid
// over the canvas, because a canvas cannot raise the on-screen keyboard.

import { PAL } from '../game/palette.js';
import { NAME_SUGGESTIONS } from '../game/data.js';
import { game } from '../game/session.js';
import { createBackdrop } from '../ui/backdrop.js';
import { Button, label } from '../ui/Button.js';
import { createNameField } from '../ui/nameField.js';
import { feel } from '../ui/feedback.js';
import { applyView } from '../ui/view.js';

export class NameScene extends Phaser.Scene {
  constructor() {
    super('Name');
  }

  create() {
    this.leaving = false;
    this.backdrop = createBackdrop(this);

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 32,
      radius: 10,
      onPress: () => this.scene.start('Slots')
    });

    this.step = label(this, 0, 0, 'مرحله ۱ از ۳', 10, PAL.inkFaint, '600').setOrigin(0.5);
    this.heading = label(this, 0, 0, 'اسم هنریت چیه؟', 19, PAL.ink, '700').setOrigin(0.5);
    this.sub = label(
      this,
      0,
      0,
      'همین اسم روی همه‌ی ترک‌هات می‌مونه.',
      11,
      PAL.inkDim
    ).setOrigin(0.5);

    this.field = createNameField({
      placeholder: 'اسم هنری',
      onEnter: () => this.next()
    });
    this.field.value = game.name || NAME_SUGGESTIONS[0];

    this.dice = new Button(this, {
      text: 'یه اسم دیگه',
      icon: 'dices',
      style: 'ghost',
      size: 12,
      width: 140,
      height: 40,
      onPress: () => this.suggest()
    });

    this.nextBtn = new Button(this, {
      text: 'ادامه',
      icon: 'arrow-right',
      style: 'primary',
      size: 17,
      width: 200,
      height: 54,
      onPress: () => this.next()
    });

    this.scale.on('resize', this.applyView, this);
    this.events.once('shutdown', () => {
      this.field.destroy();
      this.scale.off('resize', this.applyView, this);
    });

    this.input.keyboard.on('keydown-ENTER', () => this.next());
    this.input.keyboard.on('keydown-SPACE', () => {
      if (document.activeElement !== this.field.el) this.next();
    });

    this.applyView(this.scale.gameSize);
  }

  applyView(gameSize) {
    this.view = applyView(this, gameSize);
    this.layout(this.view);
  }

  suggest() {
    feel('pick');
    const pool = NAME_SUGGESTIONS.filter((n) => n !== this.field.value);
    this.field.value = pool[Math.floor(Math.random() * pool.length)];
    this.tweens.add({
      targets: this.dice.text,
      scale: { from: 0.94, to: 1 },
      duration: 220,
      ease: 'Back.easeOut'
    });
  }

  next() {
    if (this.leaving) return;
    const typed = this.field.value;
    if (!typed) {
      feel('deny');
      this.tweens.add({
        targets: this.heading,
        x: { from: this.heading.x - 6, to: this.heading.x },
        duration: 240,
        ease: 'Elastic.easeOut'
      });
      return;
    }
    this.leaving = true;
    feel('pick');
    game.name = typed;
    this.field.el.blur();
    this.scene.start('Genre');
  }

  layout(view) {
    const { width, height } = view;
    this.width = width;
    this.height = height;
    this.backdrop.layout(width, height);

    const pad = Math.min(22, width * 0.055);
    const col = Math.min(width - pad * 2, 400);
    const cx = width / 2;

    this.back.setPosition(pad + 19, 24);

    const blockH = 30 + 34 + 26 + 46 + 40 + 54;
    const top = Math.max(70, (height - blockH) / 2 - 16);

    this.step.setPosition(cx, top);
    this.heading.setPosition(cx, top + 34);
    this.sub.setPosition(cx, top + 64);

    const fieldY = top + 140;
    this.field.place(cx, fieldY, col, view.zoom);

    this.dice.setPosition(cx, fieldY + 46);
    this.nextBtn.setPosition(cx, fieldY + 108);
  }
}