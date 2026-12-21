// After recording, before the final mix: the optional extras a track can
// carry — Ad-libs, backing vocals, vocal layers, an intro, an outro and
// additional harmonies — and the space it sits in, Reverb and Delay. None of
// them is a required checklist: leaving every one empty is a whole track, and
// a track without Ad-libs can still be great. Each choice only helps or hurts
// as much as it fits the genre and stays in tune with the rest of the track.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import {
  DELAYS,
  REVERBS,
  TRACK_EXTRAS,
  defaultExtras,
  defaultFx,
  extrasOf
} from '../game/engine/production.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { glass } from '../ui/glass.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { fa } from '../ui/format.js';

const EXTRA_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'];
const REVERB_KEYS = ['Q', 'W', 'E', 'R'];
const DELAY_KEYS = ['A', 'S', 'D', 'F'];

export class ElementsScene extends BaseScene {
  constructor() {
    super('Elements');
  }

  create() {
    const draft = game.draft;
    if (!draft || !draft.beatKey || !draft.studioId || !draft.takes?.length) {
      this.scene.start('Record');
      return;
    }
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.fitFull = '';
    this.noteFull = '';

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });
    this.saveBtn = this.saveButton();

    this.heading = label(this, 0, 0, 'عناصر اختیاری', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(
      this,
      0,
      0,
      'هر چی به ترک می‌خوره؛ هیچ‌کدام اجباری نیست.',
      10.5,
      PAL.inkDim
    ).setOrigin(1, 0.5);

    this.extraTitle = label(this, 0, 0, 'عناصر ترک', 11, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.extraChips = TRACK_EXTRAS.map(
      (element) =>
        new Button(this, {
          text: element.name,
          style: 'ghost',
          size: 9.5,
          height: 32,
          radius: 10,
          onPress: () => this.toggleExtra(element.id)
        })
    );

    this.reverbTitle = label(this, 0, 0, 'Reverb', 11, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.reverbChips = REVERBS.map(
      (item) =>
        new Button(this, {
          text: item.name,
          style: 'ghost',
          size: 9.5,
          height: 32,
          radius: 10,
          onPress: () => this.pickReverb(item.id)
        })
    );
    this.delayTitle = label(this, 0, 0, 'Delay', 11, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.delayChips = DELAYS.map(
      (item) =>
        new Button(this, {
          text: item.name,
          style: 'ghost',
          size: 9.5,
          height: 32,
          radius: 10,
          onPress: () => this.pickDelay(item.id)
        })
    );

    this.summaryGfx = this.add.graphics();
    this.effectCaption = label(this, 0, 0, 'اثر روی کیفیت', 9.5, PAL.inkFaint, '600').setOrigin(
      1,
      0.5
    );
    this.effectValue = label(this, 0, 0, '۰', 18, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.fitLabel = label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5);
    this.noteText = label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0, 0.5);

    this.nextBtn = new Button(this, {
      text: 'ادامه به میکس',
      icon: 'chevron-left',
      style: 'primary',
      size: 15,
      height: 50,
      onPress: () => this.nextPress()
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-K', () => {
      if (this.leaving) return;
      this.savePress();
    });
    this.input.keyboard.on('keydown-ENTER', () => this.nextPress());
    EXTRA_KEYS.forEach((key, i) => {
      if (!TRACK_EXTRAS[i]) return;
      this.input.keyboard.on(`keydown-${key}`, () => this.toggleExtra(TRACK_EXTRAS[i].id, true));
    });
    REVERB_KEYS.forEach((key, i) => {
      if (!REVERBS[i]) return;
      this.input.keyboard.on(`keydown-${key}`, () => this.pickReverb(REVERBS[i].id, true));
    });
    DELAY_KEYS.forEach((key, i) => {
      if (!DELAYS[i]) return;
      this.input.keyboard.on(`keydown-${key}`, () => this.pickDelay(DELAYS[i].id, true));
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  toggleExtra(id, viaKey = false) {
    if (this.leaving) return;
    const extras = { ...defaultExtras(), ...(game.draft?.extras ?? {}) };
    game.setTrackExtras({ extras: { [id]: !extras[id] } });
    feel('tick');
    if (viaKey) click(0.7);
    this.refresh();
  }

  pickReverb(id, viaKey = false) {
    if (this.leaving) return;
    const fx = { ...defaultFx(), ...(game.draft?.fx ?? {}) };
    if (fx.reverb === id) return;
    game.setTrackExtras({ reverb: id });
    feel('tick');
    if (viaKey) click(0.7);
    this.refresh();
  }

  pickDelay(id, viaKey = false) {
    if (this.leaving) return;
    const fx = { ...defaultFx(), ...(game.draft?.fx ?? {}) };
    if (fx.delay === id) return;
    game.setTrackExtras({ delay: id });
    feel('tick');
    if (viaKey) click(0.7);
    this.refresh();
  }

  nextPress() {
    if (this.leaving) return;
    feel('pick');
    click(0.9);
    this.leaving = true;
    this.scene.start('Mix');
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Record');
  }

  /// Keeps the track in Songs in progress with the elements and effects
  /// picked so far; it can be opened again from the studio to go on to the
  /// mix.
  savePress() {
    if (this.leaving) return;
    this.saveTrack('elements');
  }

  refresh() {
    if (!this.mounted) return;
    this.hud.refresh();
    const draft = game.draft;
    const extras = { ...defaultExtras(), ...(draft?.extras ?? {}) };
    const fx = { ...defaultFx(), ...(draft?.fx ?? {}) };

    this.extraChips.forEach((chip, i) =>
      chip.setStyleKey(extras[TRACK_EXTRAS[i].id] ? 'primary' : 'ghost')
    );
    this.reverbChips.forEach((chip, i) =>
      chip.setStyleKey(fx.reverb === REVERBS[i].id ? 'primary' : 'ghost')
    );
    this.delayChips.forEach((chip, i) =>
      chip.setStyleKey(fx.delay === DELAYS[i].id ? 'primary' : 'ghost')
    );

    const info = extrasOf(draft);
    this.effectValue.setText(
      info.bonus > 0 ? `+${fa(info.bonus)}` : info.bonus < 0 ? `−${fa(-info.bonus)}` : 'بی‌اثر'
    );
    this.effectValue.setColor(
      info.bonus > 0 ? '#4fdc8b' : info.bonus < 0 ? '#ff6b7a' : PAL.inkDim
    );
    this.fitFull = `تناسب با ژانر و هماهنگی: ${fa(info.fit)}٪`;
    this.fitLabel.setText(this.fitFull);
    this.fitLabel.setColor(
      info.fit > 61 ? '#4fdc8b' : info.fit < 60 ? '#ff6b7a' : PAL.inkDim
    );

    const chosen = TRACK_EXTRAS.filter((element) => extras[element.id]).length;
    const wet = (fx.reverb !== 'dry' ? 1 : 0) + (fx.delay !== 'dry' ? 1 : 0);
    if (!chosen && !wet) {
      this.noteFull = 'بدون هیچ عنصر هم ترک می‌تونه عالی باشه.';
    } else if (info.bonus > 0 || info.fit > 61) {
      this.noteFull = 'این ترکیب با ژانر و هماهنگی ترک جور درمی‌آد.';
    } else if (info.bonus < 0 || info.fit < 60) {
      this.noteFull = 'یکی از انتخاب‌ها با این ژانر و ترک جور نیست.';
    } else {
      this.noteFull = 'اثر خاصی روی کیفیت نداره؛ می‌تونی خالی بذاری.';
    }
    this.noteText.setText(this.noteFull);

    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    const w = c.right - c.left;
    const short = view.height < 640;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.saveBtn.setPosition(c.left + 61, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);
    this.sub.setFontSize(view.width < 340 ? 8.5 : 10.5);
    this.fitLine(
      this.sub,
      'هر چی به ترک می‌خوره؛ هیچ‌کدام اجباری نیست.',
      w,
      view.width < 340 ? 8.5 : 10.5,
      7.5
    );

    const btnH = short ? 44 : 50;
    const btnY = c.top + c.height - 10 - btnH / 2;
    this.nextBtn.setPosition(cx, btnY);
    this.nextBtn.setSize(w, btnH);
    this.nextBtn.text.setFontSize(view.width < 340 ? 13 : 15);

    const contentTop = c.top + 58;
    const contentBottom = btnY - btnH / 2 - 16;
    const chipH = short ? 28 : 32;
    const titleH = short ? 16 : 18;
    const headGap = 4;
    const gap = 6;
    const blockGap = short ? 8 : 14;
    const summaryH = short ? 50 : 58;
    const extraRows = Math.ceil(TRACK_EXTRAS.length / 2);
    const extraH = titleH + headGap + extraRows * chipH + (extraRows - 1) * gap;
    const fxH = titleH + headGap + chipH;
    const total = extraH + blockGap + fxH + gap + fxH + blockGap + summaryH;
    let y = contentTop + Math.max(0, (contentBottom - contentTop - total) / 2);

    this.extraTitle.setPosition(c.right, y + titleH / 2);
    this.extraTitle.setFontSize(view.width < 340 ? 10 : 11);
    const colW = (w - gap) / 2;
    const extraBase = colW < 140 ? 8.5 : 9.5;
    this.extraChips.forEach((chip, i) => {
      const row = Math.floor(i / 2);
      const col = i % 2;
      const x = c.right - colW / 2 - col * (colW + gap);
      const cy = y + titleH + headGap + row * (chipH + gap) + chipH / 2;
      chip.setPosition(x, cy);
      chip.setSize(colW, chipH);
      this.fitChip(chip, TRACK_EXTRAS[i].name, colW - 10, extraBase);
    });
    y += extraH + blockGap;

    this.reverbTitle.setPosition(c.right, y + titleH / 2);
    this.reverbTitle.setFontSize(view.width < 340 ? 10 : 11);
    const fxW = (w - gap * 3) / 4;
    const fxBase = fxW < 70 ? 8 : 9.5;
    this.reverbChips.forEach((chip, i) => {
      const x = c.right - fxW / 2 - i * (fxW + gap);
      const cy = y + titleH + headGap + chipH / 2;
      chip.setPosition(x, cy);
      chip.setSize(fxW, chipH);
      this.fitChip(chip, REVERBS[i].name, fxW - 10, fxBase);
    });
    y += fxH + gap;

    this.delayTitle.setPosition(c.right, y + titleH / 2);
    this.delayTitle.setFontSize(view.width < 340 ? 10 : 11);
    this.delayChips.forEach((chip, i) => {
      const x = c.right - fxW / 2 - i * (fxW + gap);
      const cy = y + titleH + headGap + chipH / 2;
      chip.setPosition(x, cy);
      chip.setSize(fxW, chipH);
      this.fitChip(chip, DELAYS[i].name, fxW - 10, fxBase);
    });
    y += fxH + blockGap;

    const sy = y;
    const info = extrasOf(game.draft);
    const sign =
      info.bonus > 0 || info.fit > 61 ? 1 : info.bonus < 0 || info.fit < 60 ? -1 : 0;
    this.summaryGfx.clear();
    glass(this.summaryGfx, c.left, sy, w, summaryH, 16, {
      tint: PAL.glass,
      alpha: 0.84,
      edge: sign > 0 ? 0x54e8b0 : sign < 0 ? 0xff6e83 : PAL.glassEdge,
      edgeAlpha: sign === 0 ? 0.3 : 0.55,
      glow: sign > 0 ? PAL.mint : sign < 0 ? PAL.red : 0,
      glowAlpha: 0.1
    });

    this.effectCaption.setPosition(c.right - 14, sy + summaryH * 0.3);
    this.effectValue.setPosition(c.right - 14, sy + summaryH * 0.68);
    this.effectCaption.setFontSize(view.width < 340 ? 8.5 : 9.5);
    const zero = info.bonus === 0;
    this.effectValue.setFontSize(zero ? (view.width < 340 ? 11 : 13) : short ? 16 : 18);

    this.fitLabel.setPosition(c.left + 14, sy + summaryH * 0.32);
    this.noteText.setPosition(c.left + 14, sy + summaryH * 0.68);
    const leftW = Math.max(80, w - 28 - 64);
    this.fitLine(this.fitLabel, this.fitFull ?? '', leftW, view.width < 340 ? 8.8 : 9.5, 7.2);
    this.fitLine(this.noteText, this.noteFull ?? '', leftW, view.width < 340 ? 8 : 8.5, 7);
  }

  fitText(textObj, text, maxW, base, min) {
    textObj.setText(text ?? '');
    let size = base;
    textObj.setFontSize(size);
    while (size > min && textObj.width > maxW) {
      size = Math.max(min, size - 0.5);
      textObj.setFontSize(size);
    }
  }

  fitLine(textObj, text, maxW, base, min) {
    const value = text ?? '';
    this.fitText(textObj, value, maxW, base, min);
    if (textObj.width <= maxW) return;
    let short = value;
    while (short.length > 3 && textObj.width > maxW) {
      short = short.slice(0, -1);
      textObj.setText(`${short}…`);
    }
  }

  fitChip(chip, text, maxW, base) {
    const value = text ?? '';
    this.fitText(chip.text, value, maxW, base, 7);
    if (chip.text.width <= maxW) return;
    let short = value;
    while (short.length > 3 && chip.text.width > maxW) {
      short = short.slice(0, -1);
      chip.text.setText(`${short}…`);
    }
  }
}
