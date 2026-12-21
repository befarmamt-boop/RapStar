// Making a track, step four: the recording. The room decides how much the
// take keeps, a few takes go down so the best one can be picked, and a
// featured rapper can be brought in on the verse.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import {
  bestTakeIndex,
  featureCost,
  MAX_TAKES,
  pickedTakeIndex,
  producerById,
  STUDIOS,
  studioById
} from '../game/engine/production.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';

const TAKE_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'];

export class RecordScene extends BaseScene {
  constructor() {
    super('Record');
  }

  create() {
    const draft = game.draft;
    if (!draft || !draft.beatKey) {
      this.scene.start('BeatPick');
      return;
    }
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.hint = null;
    this.hintTimer = null;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });
    this.saveBtn = this.saveButton();

    this.heading = label(this, 0, 0, 'ضبط', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, '', 10.5, PAL.inkDim).setOrigin(1, 0.5);
    this.moneyText = label(this, 0, 0, '', 10.5, '#ffc94a', '600').setOrigin(0, 0.5);

    // The room.
    this.studioTitle = label(this, 0, 0, 'استودیو', 11, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.studios = STUDIOS.map((studio, i) => {
      const row = {
        studio,
        gfx: this.add.graphics(),
        name: label(this, 0, 0, studio.name, 12.5, PAL.ink, '700').setOrigin(1, 0.5),
        tag: label(this, 0, 0, studio.tagline, 9.5, PAL.inkFaint).setOrigin(1, 0.5),
        price: label(this, 0, 0, studio.cost > 0 ? `${fa(studio.cost)} پول` : 'رایگان', 11, '#ffc94a', '700').setOrigin(
          0,
          0.5
        ),
        pick: label(this, 0, 0, '', 9, '#4fdc8b', '600').setOrigin(0, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      };
      row.zone.setInteractive({ useHandCursor: true });
      row.zone.on('pointerup', () => this.pickStudio(i));
      return row;
    });

    // The takes.
    this.takesGfx = this.add.graphics();
    this.takesTitle = label(this, 0, 0, 'تیک‌ها', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.bestText = label(this, 0, 0, '', 10, PAL.inkFaint, '600').setOrigin(0, 0.5);
    this.takes = [];
    for (let i = 0; i < MAX_TAKES; i += 1) {
      const take = {
        caption: label(this, 0, 0, `تیک ${fa(i + 1)}`, 9, PAL.inkFaint).setOrigin(0.5),
        value: label(this, 0, 0, '—', 18, PAL.inkFaint, '700').setOrigin(0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      };
      take.zone.setInteractive({ useHandCursor: true });
      take.zone.on('pointerup', () => this.selectTake(i));
      this.takes.push(take);
    }
    this.takeBtn = new Button(this, {
      text: 'ضبط تیک',
      icon: 'mic',
      style: 'primary',
      size: 12,
      height: 36,
      radius: 11,
      onPress: () => this.recordTake()
    });

    // A featured rapper on the verse.
    this.featureTitle = label(
      this,
      0,
      0,
      'همکاری با رپر دیگه (اختیاری)',
      10,
      PAL.inkDim,
      '600'
    ).setOrigin(1, 0.5);
    const picks = [null, ...(game.rivals ?? [])];
    this.featureChips = picks.map((rival) => {
      const chip = new Button(this, {
        text: rival
          ? `${rival.name} · ${fa(featureCost(rival))}`
          : 'بدون همکاری',
        style: 'ghost',
        size: 9.5,
        height: 32,
        radius: 10,
        onPress: () => this.pickFeature(rival ? rival.id : null)
      });
      chip.full = chip.text.text;
      return chip;
    });

    this.note = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);

    this.nextBtn = new Button(this, {
      text: 'ادامه به میکس',
      icon: 'chevron-left',
      style: 'ghost',
      size: 15,
      height: 50,
      onPress: () => this.nextPress()
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-ENTER', () => this.nextPress());
    this.input.keyboard.on('keydown-SPACE', () => this.recordTake());
    this.input.keyboard.on('keydown-K', () => {
      if (this.leaving) return;
      this.savePress();
    });
    TAKE_KEYS.forEach((key, i) => {
      if (i >= MAX_TAKES) return;
      this.input.keyboard.on(`keydown-${key}`, () => this.selectTake(i));
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Write');
  }

  /// Keeps the track in Songs in progress: the room and any takes already
  /// recorded stay with it, and it can be opened again from the studio to
  /// record the rest or go on to the mix.
  savePress() {
    if (this.leaving) return;
    this.saveTrack('record');
  }

  flashHint(text) {
    this.hint = text;
    this.refresh();
    this.hintTimer?.remove();
    this.hintTimer = this.time.delayedCall(1900, () => {
      this.hintTimer = null;
      this.hint = null;
      this.refresh();
    });
  }

  pickStudio(index) {
    if (this.leaving) return;
    const studio = STUDIOS[index];
    if (!studio) return;
    const result = game.setStudio(studio.id);
    if (!result.ok) {
      feel('deny');
      this.flashHint('پول کافی برای این استودیو نداری');
      return;
    }
    feel('pick');
    click(0.8);
    this.hint = null;
    this.refresh();
  }

  recordTake() {
    if (this.leaving) return;
    if (!game.draft?.studioId) {
      feel('deny');
      this.flashHint('اول یه استودیو انتخاب کن');
      return;
    }
    const take = game.recordTake();
    if (!take) {
      feel('deny');
      this.flashHint(`${fa(MAX_TAKES)} تیک ضبط شد؛ از بینشون بهترین رو انتخاب کن`);
      return;
    }
    feel(take.score >= 80 ? 'publish' : 'pick');
    click(1.0);
    this.hint = null;
    this.refresh();
  }

  selectTake(index) {
    if (this.leaving) return;
    const result = game.selectTake(index);
    if (!result.ok) {
      feel('deny');
      this.flashHint('این تیک هنوز ضبط نشده');
      return;
    }
    feel('pick');
    click(0.9);
    this.hint = null;
    this.refresh();
  }

  pickFeature(rivalId) {
    if (this.leaving) return;
    if (rivalId === (game.draft?.featureId ?? null)) return;
    const result = game.setFeature(rivalId);
    if (!result.ok) {
      feel('deny');
      this.flashHint(
        result.reason === 'money' ? 'پول یه ورس از این رپر رو نداری' : 'این همکاری ممکن نیست'
      );
      return;
    }
    feel('pick');
    click(0.8);
    this.hint = null;
    this.refresh();
  }

  nextPress() {
    if (this.leaving) return;
    const draft = game.draft;
    if (!draft.studioId) {
      feel('deny');
      this.flashHint('اول یه استودیو انتخاب کن');
      return;
    }
    if (!draft.takes.length) {
      feel('deny');
      this.flashHint('حداقل یه تیک ضبط کن');
      return;
    }
    feel('pick');
    this.leaving = true;
    this.scene.start('Elements');
  }

  refresh() {
    this.hud.refresh();
    const draft = game.draft;
    const beat = game.draftBeat;
    const producer = producerById(draft.producerId);

    this.sub.setText(`${beat.name} · ${producer.name}`);

    this.studios.forEach((row) => {
      const on = draft.studioId === row.studio.id;
      row.on = on;
      row.pick.setText(on ? 'انتخاب شد' : '');
      row.name.setColor(on ? '#ffc94a' : PAL.ink);
      row.price.setColor(row.studio.cost > 0 ? '#ffc94a' : '#4fdc8b');
    });

    const takes = draft.takes ?? [];
    const bestIndex = bestTakeIndex(takes);
    const pickedIndex = pickedTakeIndex(draft);
    const selected = pickedIndex >= 0 ? takes[pickedIndex] : null;
    this.bestText.full = selected
      ? `انتخاب: تیک ${fa(pickedIndex + 1)} (${fa(selected.score)})${
          bestIndex >= 0 && bestIndex !== pickedIndex ? ` · بهترین: ${fa(takes[bestIndex].score)}` : ''
        }`
      : 'هنوز تیکی ضبط نشده';
    this.bestText.setText(this.bestText.full);
    this.bestText.setColor(selected ? PAL.inkDim : PAL.inkFaint);

    this.takes.forEach((take, i) => {
      const score = takes[i]?.score ?? null;
      const picked = i === pickedIndex;
      take.value.setText(score === null ? '—' : fa(score));
      take.value.setColor(
        score === null ? PAL.inkFaint : picked ? '#ffc94a' : score >= 70 ? '#4fdc8b' : '#ffc94a'
      );
      take.caption.setText(`تیک ${fa(i + 1)}`);
      take.caption.setColor(picked ? '#ffc94a' : score === null ? PAL.inkFaint : PAL.inkDim);
    });

    const studio = studioById(draft.studioId);
    if (!studio) {
      this.takeBtn.setText('اول استودیو رو انتخاب کن');
      this.takeBtn.setStyleKey('ghost');
      this.takeBtn.setEnabled(false);
    } else if (takes.length >= MAX_TAKES) {
      this.takeBtn.setText(`${fa(MAX_TAKES)} تیک ضبط شد`);
      this.takeBtn.setStyleKey('ghost');
      this.takeBtn.setEnabled(false);
    } else {
      this.takeBtn.setText(`ضبط تیک ${fa(takes.length + 1)}`);
      this.takeBtn.setStyleKey('primary');
      this.takeBtn.setEnabled(true);
    }

    const featureId = draft.featureId ?? null;
    this.featureChips.forEach((chip, i) => {
      const rival = i === 0 ? null : game.rivals[i - 1];
      const id = rival ? rival.id : null;
      chip.setStyleKey(id === featureId ? 'primary' : 'ghost');
    });

    const ready = Boolean(draft.studioId) && takes.length > 0;
    this.nextBtn.setText(
      !draft.studioId
        ? 'اول استودیو رو انتخاب کن'
        : !takes.length
          ? 'یه تیک ضبط کن'
          : 'ادامه · عناصر اختیاری'
    );
    this.nextBtn.setStyleKey(ready ? 'primary' : 'ghost');

    this.note.full = this.hint ?? '';
    this.note.setText(this.note.full);
    this.note.setColor('#ff9a4d');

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
    this.moneyText.setPosition(c.left, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);
    this.sub.setFontSize(view.width < 340 ? 8.5 : 10.5);
    this.moneyText.setFontSize(view.width < 340 ? 8.5 : 10.5);

    const btnH = short ? 44 : 50;
    const btnY = c.top + c.height - 10 - btnH / 2;
    this.nextBtn.setPosition(cx, btnY);
    this.nextBtn.setSize(w, btnH);
    this.nextBtn.text.setFontSize(short ? 13 : 15);

    this.note.setPosition(cx, btnY - btnH / 2 - 12);
    this.note.setFontSize(view.width < 340 ? 8.5 : 9.5);
    this.fit(this.note, this.note.full ?? this.note.text, w);

    // The studio rows.
    const studioTitleY = c.top + 60;
    this.studioTitle.setPosition(c.right, studioTitleY);
    const rowH = short ? 44 : 52;
    const gap = 6;
    const rowsTop = studioTitleY + 12;
    this.studios.forEach((row, i) => {
      const y = rowsTop + i * (rowH + gap);
      const midY = y + rowH / 2;
      row.gfx.clear();
      glass(row.gfx, c.left, y, w, rowH, 14, {
        tint: PAL.glass,
        alpha: 0.82,
        edge: row.on ? PAL.gold : PAL.stroke,
        edgeAlpha: row.on ? 0.9 : 0.5,
        glow: row.on ? PAL.gold : 0,
        glowAlpha: 0.14
      });

      row.name.setPosition(c.right - 13, midY - 9);
      row.tag.setPosition(c.right - 13, midY + 9);
      row.price.setPosition(c.left + 13, midY - 9);
      row.price.setFontSize(view.width < 340 ? 10 : 11);
      row.pick.setPosition(c.left + 13, midY + 9);

      row.zone.setPosition(c.left + w / 2, midY);
      row.zone.setSize(w, rowH);
      const hit = row.zone.input?.hitArea;
      if (hit) {
        hit.width = w;
        hit.height = rowH;
      }
    });
    const studioBottom = rowsTop + 3 * rowH + 2 * gap;

    // The takes panel.
    const panelTop = studioBottom + 10;
    const panelH = short ? 102 : 136;
    const takeH = short ? 30 : 36;
    const takes = game.draft?.takes ?? [];
    const bestIndex = bestTakeIndex(takes);
    const pickedIndex = pickedTakeIndex(game.draft);
    this.takesGfx.clear();
    glass(this.takesGfx, c.left, panelTop, w, panelH, 16, { tint: PAL.glass, alpha: 0.84 });

    this.takesTitle.setPosition(c.right - 14, panelTop + 15);
    this.takesTitle.setFontSize(view.width < 340 ? 9 : 10);
    this.bestText.setPosition(c.left + 14, panelTop + 15);
    this.bestText.setFontSize(view.width < 340 ? 8.5 : 10);
    this.fit(this.bestText, this.bestText.full ?? this.bestText.text, Math.max(80, w - 104));

    const cellGap = 6;
    const cellW = (w - 28 - cellGap * (MAX_TAKES - 1)) / MAX_TAKES;
    const cellTop = panelTop + (short ? 20 : 28);
    const btnTop = panelTop + panelH - 10 - takeH;
    const cellH = Math.max(30, btnTop - 8 - cellTop);
    this.takes.forEach((take, i) => {
      const x = c.right - 14 - cellW - i * (cellW + cellGap);
      const has = Boolean(takes[i]);
      const picked = i === pickedIndex;
      const best = i === bestIndex;

      this.takesGfx.fillStyle(PAL.panelAlt, has ? 1 : 0.55);
      this.takesGfx.fillRoundedRect(x, cellTop, cellW, cellH, 10);
      if (has) {
        if (picked) {
          this.takesGfx.fillStyle(0xffc94a, 0.16);
          this.takesGfx.fillRoundedRect(x, cellTop, cellW, cellH, 10);
          this.takesGfx.lineStyle(1.5, 0xffc94a, 0.9);
          this.takesGfx.strokeRoundedRect(x + 0.75, cellTop + 0.75, cellW - 1.5, cellH - 1.5, 9.5);
        } else if (best) {
          this.takesGfx.lineStyle(1, 0xffc94a, 0.42);
          this.takesGfx.strokeRoundedRect(
            x + 0.5,
            cellTop + 0.5,
            cellW - 1,
            cellH - 1,
            9.5
          );
        }
        this.takesGfx.fillStyle(0xffc94a, picked ? 0.95 : 0.5);
        this.takesGfx.fillCircle(x + cellW - 8, cellTop + 8, picked ? 2.4 : 1.8);
      }

      take.caption.setVisible(!short);
      take.caption.setPosition(x + cellW / 2, cellTop + 12);
      take.caption.setFontSize(cellW < 52 ? 8 : 9);
      take.value.setPosition(x + cellW / 2, short ? cellTop + cellH / 2 : cellTop + cellH - 16);
      take.value.setFontSize(short ? (cellW < 52 ? 14 : 16) : cellH < 42 ? 15 : 18);

      take.zone.setPosition(x + cellW / 2, cellTop + cellH / 2);
      take.zone.setSize(cellW, cellH);
      const hit = take.zone.input?.hitArea;
      if (hit) {
        hit.width = cellW;
        hit.height = cellH;
      }
      take.zone.input.enabled = has;
    });

    this.takeBtn.setPosition(cx, btnTop + takeH / 2);
    this.takeBtn.setSize(w - 28, takeH);
    this.takeBtn.text.setFontSize(view.width < 340 ? 10.5 : 12);

    // The feature chips, three to a row.
    const featTitleY = panelTop + panelH + (short ? 10 : 14);
    this.featureTitle.setPosition(c.right, featTitleY);
    this.featureTitle.setFontSize(view.width < 340 ? 9 : 10);
    const chipGap = 6;
    const chipW = (w - chipGap * 2) / 3;
    const chipH = short ? 26 : 32;
    const chipTop = featTitleY + (short ? 8 : 12);
    this.featureChips.forEach((chip, i) => {
      const row = Math.floor(i / 3);
      const col = i % 3;
      const x = c.right - chipW / 2 - col * (chipW + chipGap);
      const y = chipTop + chipH / 2 + row * (chipH + gap);
      chip.setPosition(x, y);
      chip.setSize(chipW, chipH);
      chip.text.setFontSize(chipW < 100 ? 8.5 : 9.5);
      this.fit(chip.text, chip.full ?? chip.text.text, chipW - 12);
    });
  }

  fit(textObj, full, maxW) {
    const text = full ?? '';
    textObj.setText(text);
    if (textObj.width <= maxW) return;
    let short = text;
    while (short.length > 6 && textObj.width > maxW) {
      short = short.slice(0, -2);
      textObj.setText(`${short}…`);
    }
  }
}
