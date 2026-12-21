// The four slots at the start of the game. An empty slot starts a new career, a
// filled one continues the career it holds — and no slot ever touches another.
//
// A slot is a card of glass with the artist's own light on it: filled slots
// carry a portrait ring and the three numbers that career earned, empty ones
// are quiet outlines with a plus. They come up one after another so the screen
// assembles itself.

import { PAL, HEX } from '../game/palette.js';
import { SLOTS, clearSlot, slotList } from '../game/saves.js';
import { game } from '../game/session.js';
import { genreById } from '../game/data.js';
import { GENDERS } from '../game/creator.js';
import { createBackdrop } from '../ui/backdrop.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { applyView } from '../ui/view.js';
import { fitZone } from '../ui/zone.js';
import { glass } from '../ui/glass.js';
import { fadeIn, halo } from '../ui/motion.js';

export class SlotScene extends Phaser.Scene {
  constructor() {
    super('Slots');
  }

  create() {
    this.leaving = false;
    this.backdrop = createBackdrop(this);

    this.heading = label(this, 0, 0, 'کدام مسیر؟', 22, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'یک اسلات رو انتخاب کن یا از صفر شروع کن.', 10.5, PAL.inkDim).setOrigin(
      1,
      0.5
    );

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 40,
      height: 34,
      radius: 12,
      onPress: () => this.leave('Title')
    });

    this.cards = [];
    for (let i = 0; i < SLOTS; i += 1) {
      const card = {
        index: i,
        gfx: this.add.graphics(),
        glow: this.add
          .image(0, 0, 'light-soft')
          .setTint(PAL.violet)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0),
        badge: label(this, 0, 0, `اسلات ${fa(i + 1)}`, 9, PAL.inkFaint, '700').setOrigin(0, 0.5),
        name: label(this, 0, 0, '', 17, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkDim).setOrigin(1, 0.5),
        stats: label(this, 0, 0, '', 9.5, PAL.inkFaint).setOrigin(1, 0.5),
        plus: this.add.image(0, 0, 'icon-plus').setDisplaySize(17, 17),
        dot: this.add.circle(0, 0, 2.5, PAL.violetHi),
        trashGfx: this.add.graphics(),
        trashIcon: this.add.image(0, 0, 'icon-trash-2').setDisplaySize(13, 13),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5),
        trash: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      };
      card.zone.setInteractive({ useHandCursor: true });
      card.zone.on('pointerup', () => this.pick(i));
      card.trash.setInteractive({ useHandCursor: true });
      card.trash.on('pointerup', () => this.erase(i));
      this.cards.push(card);
    }

    this.scale.on('resize', this.applyView, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.applyView, this);
    });

    this.input.keyboard.on('keydown-ESC', () => this.leave('Title'));
    ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => this.pick(i));
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
    this.cards.forEach((card, i) => {
      this.time.delayedCall(i * 55, () => this.enter(card));
    });
  }

  applyView(gameSize) {
    this.view = applyView(this, gameSize);
    this.layout(this.view);
  }

  leave(key) {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start(key);
  }

  pick(index) {
    if (this.leaving) return;
    const card = this.cards[index];
    if (!card) return;
    this.leaving = true;
    feel('pick');
    halo(this, card.zone.x, card.zone.y, (this.view.width || 390) * 0.9, 240, card.filled ? PAL.violet : PAL.mint, 0.45);

    if (card.filled) {
      game.restore(card.slotData.career, index);
      this.cameras.main.fadeOut(240, 0, 0, 0);
      this.time.delayedCall(200, () => this.scene.start('Home'));
      return;
    }

    game.reset();
    game.slot = index;
    this.scene.start('Name');
  }

  erase(index) {
    if (this.leaving) return;
    const card = this.cards[index];
    if (!card || !card.filled) return;
    clearSlot(index);
    feel('deny');
    this.refresh();
    this.enter(this.cards[index]);
  }

  refresh() {
    const list = slotList();

    this.cards.forEach((card, i) => {
      const slot = list[i];
      const career = slot && slot.career;
      card.filled = Boolean(career);
      card.slotData = slot;

      card.name.setText(career ? career.name || 'بی‌نام' : 'بازی جدید');
      card.name.setColor(career ? PAL.ink : HEX.violet);

      if (!career) {
        card.meta.setText('اسلات خالی · از صفر شروع کن');
        card.stats.setText('');
        return;
      }

      const genre = genreById(career.genre);
      const gender = GENDERS.find((g) => g.id === career.gender) ?? GENDERS[0];
      const streams = (career.tracks ?? []).reduce((sum, t) => sum + (t.streams || 0), 0);

      card.meta.setText(
        `${genre ? genre.name : 'بدون ژانر'} · ${gender.name} · روز ${fa(career.day || 1)}`
      );
      card.stats.setText(
        `${fa((career.tracks ?? []).length)} ترک · ${faShort(streams)} استریم · ${faShort(career.money || 0)} پول`
      );
    });

    this.layout(this.view);
  }

  /// The small upward drift and fade each card makes as the screen opens.
  enter(card) {
    fadeIn(this, [card.gfx, card.name, card.meta, card.badge, card.stats, card.dot].filter(Boolean), {
      duration: 320,
      gap: 40,
      rise: 10
    });
  }

  layout(view) {
    if (!view) return;
    const { width, height } = view;
    this.width = width;
    this.height = height;
    this.backdrop.layout(width, height);

    const pad = Math.min(22, width * 0.055);
    const inner = Math.min(width - pad * 2, 560);
    const left = (width - inner) / 2;
    const right = left + inner;
    const cx = width / 2;

    this.back.setPosition(left + 20, 26);
    this.heading.setPosition(right, 24);
    this.sub.setPosition(right, 46);
    this.heading.setFontSize(width < 340 ? 19 : 22);

    const top = 76;
    const bottom = height - 18;
    const gap = 9;
    const h = Math.min(112, (bottom - top - gap * (SLOTS - 1)) / SLOTS);
    const used = h * SLOTS + gap * (SLOTS - 1);
    const startY = top + Math.max(0, (bottom - top - used) / 2);

    this.cards.forEach((card, i) => {
      const y = startY + i * (h + gap);
      const midY = y + h / 2;
      const filled = card.filled;

      card.gfx.clear();
      glass(card.gfx, left, y, inner, h, 20, {
        tint: PAL.glass,
        alpha: filled ? 0.7 : 0.42,
        edge: filled ? PAL.violetHi : PAL.glassEdge,
        edgeAlpha: filled ? 0.34 : 0.16,
        glow: filled ? PAL.violetDeep : 0,
        glowAlpha: 0.1,
        lift: filled
      });

      // Filled slots carry a violet edge of light down their outer side.
      if (filled) {
        card.gfx.fillStyle(PAL.violetHi, 0.75);
        card.gfx.fillRoundedRect(right - 3.5, y + 16, 2.5, h - 32, 1.25);
      }

      // The light pooled behind the card, only while it is filled.
      card.glow.setPosition(cx, midY);
      card.glow.setDisplaySize(inner * 1.2, h * 2.4);
      card.glow.setAlpha(filled ? 0.12 : 0);

      card.badge.setPosition(filled ? left + 27 : cx - 8, filled ? y + 17 : midY - 20);
      card.name.setPosition(filled ? right - 18 : cx, filled ? y + 32 : midY + 2);
      card.name.setFontSize(filled ? 17 : 15);
      card.meta.setPosition(right - 18, y + 54);
      card.stats.setPosition(right - 18, y + 74);
      card.stats.setVisible(filled);
      card.meta.setVisible(filled);

      card.dot.setPosition(left + 15, y + 17);
      card.dot.setVisible(filled);
      card.dot.setFillStyle(PAL.violetHi);

      card.plus.setPosition(cx, midY - 26);
      card.plus.setVisible(!filled);
      card.plus.setTint(PAL.violetHi);
      card.plus.setAlpha(0.85);

      // The trash sits on the outer edge of a filled card, over its own zone.
      const tx = left + 32;
      card.trashGfx.clear();
      if (filled) {
        card.trashGfx.fillStyle(PAL.glassLo, 0.85);
        card.trashGfx.fillCircle(tx, midY, 16);
        card.trashGfx.lineStyle(1, PAL.glassEdge, 0.22);
        card.trashGfx.strokeCircle(tx, midY, 16);
      }
      card.trashIcon.setPosition(tx, midY);
      card.trashIcon.setTint(PAL.red);
      card.trashIcon.setAlpha(0.9);
      card.trashGfx.setVisible(filled);
      card.trashIcon.setVisible(filled);

      fitZone(card.zone, cx, midY, inner, h);
      fitZone(card.trash, tx, midY, 34, 34);
      card.zone.setDepth(1);
    });
  }
}
