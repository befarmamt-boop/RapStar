// The artist's name, opened up: the six meters that move in their own ways
// and the one standing they add up to. Each meter shows where it is today
// and which way it moved since yesterday.

import { PAL } from '../game/palette.js';
import { rankProgress } from '../game/data.js';
import { METERS, fameFrom } from '../game/engine/fame.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { glass } from '../ui/glass.js';

export class FameScene extends BaseScene {
  constructor() {
    super('Fame');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.progressWidth = 0;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'شهرت', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'شش شاخصی که اسمت رو می‌سازن', 10.5, PAL.inkDim).setOrigin(1, 0.5);

    // The six added up: what the rank and the platforms read.
    this.sumGfx = this.add.graphics();
    this.sumCaption = label(this, 0, 0, 'شهرت کلی', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5);
    this.sumValue = label(this, 0, 0, '۰', 28, '#ffc94a', '700').setOrigin(1, 0.5);
    this.rankName = label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(0, 0.5);
    this.rankNext = label(this, 0, 0, '', 9.5, PAL.inkDim).setOrigin(0, 0.5);
    this.rankGfx = this.add.graphics();

    this.cards = METERS.map((meter) => ({
      meter,
      fill: 0,
      gfx: this.add.graphics(),
      icon: this.add.image(0, 0, `icon-${meter.icon}`).setDisplaySize(14, 14),
      name: label(this, 0, 0, meter.name, 10, PAL.inkDim, '600').setOrigin(1, 0.5),
      value: label(this, 0, 0, '۰', 21, PAL.ink, '700').setOrigin(1, 0.5),
      change: label(this, 0, 0, 'ثابت', 10, PAL.inkFaint, '600').setOrigin(0, 0.5),
      barGfx: this.add.graphics()
    }));

    this.input.keyboard.on('keydown-ESC', () => this.backPress());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Home');
  }

  refresh() {
    this.hud.refresh();

    const meters = game.meters;
    const change = game.meterChange ?? {};
    const standing = fameFrom(meters);
    const progress = rankProgress(standing);

    this.sumValue.setText(faShort(standing));
    this.rankName.setText(progress.name);
    this.rankNext.setText(
      progress.next
        ? `تا «${progress.next}»: ${fa(Math.round(progress.progress * 100))}٪`
        : 'به بالاترین درجه رسیدی'
    );
    this.progressWidth = progress.progress;

    // A bar is measured against the biggest of the six, so they can be read
    // against each other at a glance.
    let top = 0;
    for (const meter of METERS) top = Math.max(top, Number(meters[meter.id]) || 0);

    this.cards.forEach((card) => {
      const value = Math.max(0, Number(meters[card.meter.id]) || 0);
      const diff = Number(change[card.meter.id]) || 0;

      card.value.setText(faShort(value));
      card.value.setColor(`#${card.meter.color.toString(16).padStart(6, '0')}`);
      card.icon.setTint(card.meter.color);

      if (diff > 0.5) {
        card.change.setText(`+${faShort(diff)}`);
        card.change.setColor('#4fdc8b');
      } else if (diff < -0.5) {
        card.change.setText(`−${faShort(-diff)}`);
        card.change.setColor('#ff6b7a');
      } else {
        card.change.setText('ثابت');
        card.change.setColor(PAL.inkFaint);
      }

      card.fill = top > 0 ? Math.max(0, Math.min(1, value / top)) : 0;
    });

    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);

    const w = c.right - c.left;
    const sumTop = c.top + 58;
    const sumH = 92;

    this.sumGfx.clear();
    glass(this.sumGfx, c.left, sumTop, w, sumH, 18, {
      tint: PAL.glass,
      alpha: 0.86,
      edge: PAL.gold,
      edgeAlpha: 0.45,
      glow: PAL.violetDeep,
      glowAlpha: 0.2
    });

    this.sumCaption.setPosition(c.right - 16, sumTop + 17);
    this.sumValue.setPosition(c.right - 16, sumTop + 41);
    this.sumValue.setFontSize(view.width < 340 ? 24 : 28);

    this.rankName.setPosition(c.left + 16, sumTop + 30);
    this.rankNext.setPosition(c.left + 16, sumTop + 50);

    const barW = w - 32;
    const barY = sumTop + sumH - 16;
    this.rankGfx.clear();
    this.rankGfx.fillStyle(PAL.panelAlt, 1);
    this.rankGfx.fillRoundedRect(c.left + 16, barY, barW, 6, 3);
    if (this.progressWidth > 0) {
      this.rankGfx.fillStyle(PAL.gold, 1);
      this.rankGfx.fillRoundedRect(c.left + 16, barY, Math.max(6, barW * this.progressWidth), 6, 3);
    }

    // The six meters, two by two, each in its own colour with its move.
    const gap = 8;
    const cols = 2;
    const gridTop = sumTop + sumH + 10;
    const gridBottom = c.top + c.height - 10;
    const rows = Math.ceil(this.cards.length / cols);
    const cardW = (w - gap) / cols;
    const cardH = Math.max(82, Math.min(140, (gridBottom - gridTop - gap * (rows - 1)) / rows));
    const used = cardH * rows + gap * (rows - 1);
    const startY = gridTop + Math.max(0, (gridBottom - gridTop - used) / 2);

    this.cards.forEach((card, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = c.right - cardW - col * (cardW + gap);
      const y = startY + row * (cardH + gap);
      const color = card.meter.color;

      card.gfx.clear();
      glass(card.gfx, x, y, cardW, cardH, 15, {
        tint: PAL.glass,
        alpha: 0.82,
        edge: color,
        edgeAlpha: 0.42,
        glow: color,
        glowAlpha: 0.1
      });

      // The icon in the corner and the meter's name beside it.
      card.gfx.fillStyle(color, 0.16);
      card.gfx.fillRoundedRect(x + cardW - 28, y + 10, 18, 18, 6);
      card.icon.setPosition(x + cardW - 19, y + 19);
      card.name.setPosition(x + cardW - 34, y + 19);
      card.name.setFontSize(cardW < 140 ? 9 : 10);

      // Where the meter stands, and which way it moved since yesterday.
      card.value.setPosition(x + cardW - 12, y + cardH * 0.5);
      card.value.setFontSize(cardW < 140 ? 17 : 21);
      card.change.setPosition(x + 12, y + cardH * 0.5 + 2);

      // The bar underneath, measured against the biggest of the six.
      const barX = x + 12;
      const barW2 = cardW - 24;
      const barY2 = y + cardH - 16;
      card.barGfx.clear();
      card.barGfx.fillStyle(PAL.panelAlt, 1);
      card.barGfx.fillRoundedRect(barX, barY2, barW2, 5, 2.5);
      if (card.fill > 0) {
        card.barGfx.fillStyle(color, 1);
        card.barGfx.fillRoundedRect(barX, barY2, Math.max(5, barW2 * card.fill), 5, 2.5);
      }
    });
  }
}
