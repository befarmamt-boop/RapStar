// Character setup, step two: the genre. It is not a setting somewhere in a menu
// — it is part of who the artist is, so it is chosen before the look is built.

import { PAL } from '../game/palette.js';
import { GENRES } from '../game/data.js';
import { game } from '../game/session.js';
import { createBackdrop } from '../ui/backdrop.js';
import { Button, label } from '../ui/Button.js';
import { feel } from '../ui/feedback.js';
import { applyView } from '../ui/view.js';
import { fitZone } from '../ui/zone.js';
import { glass } from '../ui/glass.js';

export class GenreScene extends Phaser.Scene {
  constructor() {
    super('Genre');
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
      onPress: () => this.scene.start('Name')
    });

    this.step = label(this, 0, 0, 'مرحله ۲ از ۳', 10, PAL.inkFaint, '600').setOrigin(1, 0.5);
    this.heading = label(this, 0, 0, 'ژانرت چیه؟', 19, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'ژانر بخشی از هویت حرفه‌ات می‌شه.', 11, PAL.inkDim).setOrigin(1, 0.5);

    this.cards = GENRES.map((genre) => {
      const card = {
        genre,
        gfx: this.add.graphics(),
        icon: this.add.image(0, 0, `icon-${genre.icon}`).setDisplaySize(18, 18),
        name: label(this, 0, 0, genre.name, 15, PAL.ink, '700').setOrigin(1, 0.5),
        tag: label(this, 0, 0, genre.tag, 10, PAL.inkDim).setOrigin(1, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      };
      card.zone.setInteractive({ useHandCursor: true });
      card.zone.on('pointerup', () => this.pick(genre));
      return card;
    });

    this.scale.on('resize', this.applyView, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.applyView, this);
    });

    this.input.keyboard.on('keydown-ESC', () => this.scene.start('Name'));

    this.applyView(this.scale.gameSize);
  }

  applyView(gameSize) {
    this.view = applyView(this, gameSize);
    this.layout(this.view);
  }

  pick(genre) {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    game.genre = genre.id;
    this.scene.start('Gender');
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

    this.back.setPosition(left + 19, 24);
    this.step.setPosition(right, 18);
    this.heading.setPosition(right, 42);
    this.sub.setPosition(right, 64);

    const top = 84;
    const bottom = height - 14;
    const colGap = 8;
    const rowGap = 8;
    const rows = Math.ceil(this.cards.length / 2);
    const cardW = (inner - colGap) / 2;
    const cardH = Math.min(84, (bottom - top - rowGap * (rows - 1)) / rows);
    const used = cardH * rows + rowGap * (rows - 1);
    const startY = top + Math.max(0, (bottom - top - used) / 2);

    this.cards.forEach((card, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = right - cardW - col * (cardW + colGap);
      const y = startY + row * (cardH + rowGap);
      const midY = y + cardH / 2;

      card.gfx.clear();
      glass(card.gfx, x, y, cardW, cardH, 15, { tint: PAL.glass, alpha: 0.82 });
      card.gfx.fillStyle(card.genre.color, 0.85);
      card.gfx.fillRoundedRect(x, y + 10, 3, cardH - 20, 1.5);

      card.icon.setPosition(x + 22, midY);
      card.icon.setTint(card.genre.color);

      // A long name like Alternative Hip-Hop shrinks rather than run off the
      // card and over the icon.
      const textW = cardW - 46;
      card.name.setFontSize(15);
      if (card.name.width > textW) {
        card.name.setFontSize(Math.max(9.5, Math.floor((15 * textW) / card.name.width)));
      }
      card.name.setPosition(x + cardW - 14, midY - 9);
      card.tag.setPosition(x + cardW - 14, midY + 11);

      fitZone(card.zone, x + cardW / 2, midY, cardW, cardH);
    });
  }
}