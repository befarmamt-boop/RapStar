// Character setup, step three: who the character is before any of the look is
// chosen. Each card shows the figure it would start, so the choice is seen, not
// just read.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { defaultLook } from '../game/creator.js';
import { createBackdrop } from '../ui/backdrop.js';
import { Button, label } from '../ui/Button.js';
import { createPortrait } from '../ui/character.js';
import { feel } from '../ui/feedback.js';
import { applyView } from '../ui/view.js';
import { fitZone } from '../ui/zone.js';
import { glass } from '../ui/glass.js';

const CHOICES = [
  { id: 'm', name: 'پسر', tag: 'MALE' },
  { id: 'f', name: 'دختر', tag: 'FEMALE' }
];

export class GenderScene extends Phaser.Scene {
  constructor() {
    super('Gender');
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
      onPress: () => this.scene.start('Genre')
    });

    this.step = label(this, 0, 0, 'مرحله ۳ از ۳', 10, PAL.inkFaint, '600').setOrigin(1, 0.5);
    this.heading = label(this, 0, 0, 'جنسیت شخصیتت؟', 19, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'بعد از این می‌ری سراغ ظاهرش.', 11, PAL.inkDim).setOrigin(1, 0.5);

    this.cards = CHOICES.map((choice, i) => {
      const portrait = createPortrait(this, `gender-${choice.id}`, 320, 320);
      portrait.show(choice.id, defaultLook(choice.id), 'bust');

      const card = {
        choice,
        gfx: this.add.graphics(),
        photo: this.add.image(0, 0, `gender-${choice.id}`),
        name: label(this, 0, 0, choice.name, 17, PAL.ink, '700').setOrigin(0.5),
        tag: label(this, 0, 0, choice.tag, 9.5, PAL.inkFaint, '600').setOrigin(0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      };
      card.zone.setInteractive({ useHandCursor: true });
      card.zone.on('pointerup', () => this.pick(choice));

      this.tweens.add({
        targets: card.photo,
        alpha: { from: 0, to: 1 },
        delay: 120 + i * 120,
        duration: 360
      });

      return card;
    });

    this.scale.on('resize', this.applyView, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.applyView, this);
    });

    this.input.keyboard.on('keydown-ESC', () => this.scene.start('Genre'));
    this.input.keyboard.on('keydown-ONE', () => this.pick(CHOICES[0]));
    this.input.keyboard.on('keydown-TWO', () => this.pick(CHOICES[1]));

    this.applyView(this.scale.gameSize);
  }

  applyView(gameSize) {
    this.view = applyView(this, gameSize);
    this.layout(this.view);
  }

  pick(choice) {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    game.gender = choice.id;
    game.look = defaultLook(choice.id);
    this.scene.start('Creator');
  }

  layout(view) {
    const { width, height } = view;
    this.width = width;
    this.height = height;
    this.backdrop.layout(width, height);

    const pad = Math.min(22, width * 0.055);
    const inner = Math.min(width - pad * 2, 560);
    const left = (width - inner) / 2;
    const right = left + inner;
    const cx = width / 2;

    this.back.setPosition(left + 19, 24);
    this.step.setPosition(right, 18);
    this.heading.setPosition(right, 42);
    this.sub.setPosition(right, 64);

    const gap = 10;
    const cardW = Math.min((inner - gap) / 2, 220);
    const img = Math.min(cardW - 26, 170);
    const cardH = img + 62;

    const top = 88;
    const bottom = height - 14;
    const startY = top + Math.max(0, (bottom - top - cardH) / 2);
    const gridW = cardW * 2 + gap;
    const gridLeft = cx - gridW / 2;

    this.cards.forEach((card, i) => {
      const x = gridLeft + (1 - i) * (cardW + gap);
      const y = startY;

      card.gfx.clear();
      glass(card.gfx, x, y, cardW, cardH, 20, {
        tint: PAL.glass,
        alpha: 0.84,
        edge: PAL.gold,
        edgeAlpha: 0.45,
        glow: PAL.violetDeep,
        glowAlpha: 0.2
      });
      card.gfx.fillStyle(PAL.gold, 0.1);
      card.gfx.fillCircle(x + cardW / 2, y + 14 + img / 2, img * 0.44);

      card.photo.setPosition(x + cardW / 2, y + 14 + img / 2);
      card.photo.setDisplaySize(img, img);

      card.name.setPosition(x + cardW / 2, y + 14 + img + 20);
      card.tag.setPosition(x + cardW / 2, y + 14 + img + 40);

      fitZone(card.zone, x + cardW / 2, y + cardH / 2, cardW, cardH);
    });
  }
}