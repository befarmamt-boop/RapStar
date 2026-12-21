// The band across the top of the career screens: who you are, what day it is,
// and the three numbers the whole game moves. It is not a slab — it is the
// room with three chips of glass floating in it, so the art behind stays
// visible and the screen starts higher.
//
// A figure that just changed does not only pop: it counts from its old value
// to its new one, so a day's work reads as a number moving.

import { PAL } from '../game/palette.js';
import { label } from './Button.js';
import { glass, hairline } from './glass.js';
import { fa } from './format.js';
import { faDate } from '../game/calendar.js';

const CHIP_ICONS = ['wallet', 'users', 'star'];
const CHIP_LABELS = ['پول', 'طرفدار', 'شهرت'];
const CHIP_COLORS = [PAL.gold, PAL.sky, PAL.violetHi];
const HEIGHT = 78;

export class Hud {
  constructor(scene, gameState) {
    this.scene = scene;
    this.state = gameState;
    this.height = HEIGHT;
    this.lastValues = null;
    this.shown = [0, 0, 0];

    this.band = scene.add.graphics();
    this.dayGfx = scene.add.graphics();

    this.nameText = label(scene, 0, 0, '', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.rankText = label(scene, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5);

    this.dayText = label(scene, 0, 0, '', 9.5, PAL.ink, '700').setOrigin(0, 0.5);
    this.dayIcon = scene.add.image(0, 0, 'icon-calendar').setDisplaySize(11, 11);
    this.dayIcon.setAlpha(0.75);
    this.dayIcon.setTint(PAL.violetHi);

    this.chips = [0, 1, 2].map((i) => ({
      gfx: scene.add.graphics(),
      icon: scene.add.image(0, 0, `icon-${CHIP_ICONS[i]}`).setDisplaySize(10, 10),
      caption: label(scene, 0, 0, CHIP_LABELS[i], 9, PAL.inkFaint).setOrigin(0, 0.5),
      value: label(scene, 0, 0, '۰', 14, PAL.ink, '700').setOrigin(0, 0.5)
    }));
    this.chips.forEach((chip, i) => chip.icon.setTint(CHIP_COLORS[i]));

    this.layout(390);
  }

  layout(width) {
    this.width = width;
    const inner = Math.min(width, 560);
    const offX = (width - inner) / 2;
    const pad = Math.min(18, inner * 0.045);
    this.inner = inner;
    this.pad = pad;

    this.band.clear();

    // A wash of shade at the very top, fading out: the screen starts in the
    // room rather than on a bar.
    const wash = 74;
    for (let i = 0; i < 6; i += 1) {
      this.band.fillStyle(PAL.bgDeep, 0.11);
      this.band.fillRect(0, (wash / 6) * i, width, wash / 6);
    }
    hairline(this.band, 0, width, HEIGHT - 1, PAL.glassEdge, 0.1);

    this.nameText.setPosition(offX + inner - pad, 16);
    this.rankText.setPosition(offX + inner - pad, 33);

    // The date sits in its own small pill of glass; it is drawn in the pill's
    // own graphics so its width can follow the date as the days pass.
    this.pill = { x: offX + pad, y: 7, h: 22 };

    const gap = 7;
    const col = inner - pad * 2;
    const chipW = (col - gap * 2) / 3;
    const chipY = 40;
    this.chips.forEach((chip, i) => {
      const x = offX + inner - pad - chipW - i * (chipW + gap);
      chip.w = chipW;
      chip.x = x;
      chip.y = chipY;
      chip.icon.setPosition(x + chip.w - 12, chipY + 11);
      chip.caption.setPosition(x + 9, chipY + 11);
      chip.value.setPosition(x + 9, chipY + 25);
      chip.value.setFontSize(chipW < 96 ? 12 : 14);
    });

    this.refresh();
  }

  /// The day's pill: as wide as the full Gregorian date it carries, and no
  /// wider than the room left beside the artist's name.
  drawDayPill() {
    if (!this.pill) return;
    const { x, y, h } = this.pill;
    const maxW = Math.max(74, this.inner - this.pad * 2 - this.nameText.width - 14);

    // A narrow panel keeps the date whole by letting the type give way.
    let size = 9.5;
    this.dayText.setFontSize(size);
    while (this.dayText.width > maxW - 36 && size > 7) {
      size -= 0.5;
      this.dayText.setFontSize(size);
    }
    const w = Math.min(maxW, Math.max(74, Math.ceil(this.dayText.width) + 34));

    this.dayGfx.clear();
    glass(this.dayGfx, x, y, w, h, 11, {
      tint: PAL.glass,
      alpha: 0.6,
      edge: PAL.glassEdge,
      edgeAlpha: 0.2,
      lift: false,
      sheen: false,
      rim: true
    });
    this.dayIcon.setPosition(x + 13, y + 11);
    this.dayText.setPosition(x + 22, y + 11);
  }

  refresh() {
    const { state } = this;
    this.nameText.setText(state.name || 'بی‌نام');
    this.rankText.setText(state.rank);
    this.dayText.setText(faDate(state.day));
    this.drawDayPill();

    const values = [state.money, state.followers, state.fame];
    this.chips.forEach((chip, i) => {
      const next = values[i];
      const before = this.lastValues ? this.lastValues[i] : next;
      if (this.lastValues && before !== next) this.count(chip, before, next);
      else {
        this.shown[i] = next;
        chip.value.setText(fa(next));
      }

      chip.gfx.clear();
      glass(chip.gfx, chip.x, chip.y, chip.w, 34, 11, {
        tint: PAL.glass,
        alpha: 0.58,
        edge: CHIP_COLORS[i],
        edgeAlpha: 0.16,
        lift: false
      });
      // A dot of the chip's own colour, so the three read apart at a glance.
      chip.gfx.fillStyle(CHIP_COLORS[i], 0.9);
      chip.gfx.fillCircle(chip.x + chip.w - 5, chip.y + 5, 1.8);
    });
    this.lastValues = values.map((v) => Math.round(Number(v) || 0));
  }

  /// A figure rolls to its new value rather than snapping, and the label gives
  /// a small kick so the eye goes to the number that moved.
  count(chip, from, to) {
    const index = this.chips.indexOf(chip);
    const tween = { v: from };
    this.scene.tweens.add({
      targets: tween,
      v: to,
      duration: 520,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        chip.value.setText(fa(tween.v));
      },
      onComplete: () => {
        chip.value.setText(fa(to));
        if (index >= 0) this.shown[index] = to;
      }
    });
    this.scene.tweens.add({
      targets: chip.value,
      scale: { from: 1.14, to: 1 },
      duration: 340,
      ease: 'Back.easeOut'
    });
  }
}
