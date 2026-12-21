// Making a track, step two: the beat. Every style has a free beat from the
// block and one from a producer with a name; a beat can be leased for this
// track or bought outright so it stays in the artist's own library. What the
// beat is worth and what it costs are both right on the card.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { moodById } from '../game/engine/production.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { VirtualList } from '../ui/scroll.js';

const ROWS = 10;

export class BeatPickScene extends BaseScene {
  constructor() {
    super('BeatPick');
  }

  create() {
    if (!game.draft) game.newDraft();
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.page = 0;
    this.mode = game.draft?.beatKey && game.draft?.exclusive ? 'exclusive' : 'lease';
    const picked = this.offers().findIndex((offer) => offer.key === game.draft?.beatKey);
    if (picked >= 0) this.page = Math.floor(picked / ROWS);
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

    this.heading = label(this, 0, 0, 'انتخاب بیت', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, '', 10.5, PAL.inkDim).setOrigin(1, 0.5);
    this.moneyText = label(this, 0, 0, '', 10.5, '#ffc94a', '600').setOrigin(0, 0.5);

    // Leasing pays for this track; an exclusive stays in the library.
    this.modeChips = ['lease', 'exclusive'].map((id) =>
      new Button(this, {
        text: id === 'lease' ? 'اجاره‌ی بیت' : 'خرید اختصاصی',
        style: 'ghost',
        size: 11,
        height: 32,
        radius: 10,
        onPress: () => this.setMode(id)
      })
    );

    this.rows = [];
    for (let i = 0; i < ROWS; i += 1) {
      this.rows.push({
        gfx: this.add.graphics(),
        dot: this.add.circle(0, 0, 4, PAL.gold),
        name: label(this, 0, 0, '', 13, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5),
        price: label(this, 0, 0, '', 11.5, '#ffc94a', '700').setOrigin(0, 0.5),
        tag: label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5),
        offer: null,
        visible: false
      });
      this.rows[i].zone.setInteractive({ useHandCursor: true });
      this.rows[i].zone.on('pointerup', () => {
        if (this.tapOk()) this.choose(this.rows[i]);
      });
    }

    // The beat market scrolls: only the rows on screen exist, and the next
    // batch loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.rows,
      rowH: 64,
      gap: 6,
      chunk: 10,
      key: () => `BeatPick|${this.mode}`,
      parts: (row) => [row.gfx, row.dot, row.name, row.meta, row.price, row.tag, row.zone],
      bind: (row, offer) => this.bindRow(row, offer),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-ONE', () => this.chooseAt(0));
    this.input.keyboard.on('keydown-TWO', () => this.chooseAt(1));
    this.input.keyboard.on('keydown-THREE', () => this.chooseAt(2));
    this.input.keyboard.on('keydown-FOUR', () => this.chooseAt(3));
    this.input.keyboard.on('keydown-E', () => this.setMode(this.mode === 'lease' ? 'exclusive' : 'lease'));
    this.input.keyboard.on('keydown-K', () => {
      if (this.leaving) return;
      this.savePress();
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Credits');
  }

  /// Keeps the track in Songs as a draft: a beat picked here makes it in
  /// progress, and one not picked yet stays a draft. Nothing is put out.
  savePress() {
    if (this.leaving) return;
    this.saveTrack('beat');
  }

  offers() {
    return game.beatOffers();
  }

  setMode(id) {
    if (this.leaving || this.mode === id) return;
    this.mode = id;
    this.hint = null;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  chooseAt(index) {
    if (this.leaving || !this.tapOk()) return;
    const row = this.rows.filter((item) => item.visible && item.offer)[index];
    if (row) this.choose(row);
  }

  choose(row) {
    if (this.leaving) return;
    if (!row || !row.offer) return;
    const offer = row.offer;
    const exclusive = this.mode === 'exclusive';

    if (exclusive && offer.exclusive <= 0) {
      feel('deny');
      this.showHint('این بیت اختصاصی فروخته نمی‌شه');
      return;
    }

    const result = game.chooseBeat(offer.key, exclusive);
    if (!result.ok) {
      feel('deny');
      this.showHint(
        result.reason === 'money' ? 'پولش رو نداری؛ یه بیت ارزون‌تر یا رایگان بردار' : 'این بیت رو نمی‌تونی برداری'
      );
      this.refresh();
      return;
    }

    feel('pick');
    click(0.9);
    this.leaving = true;
    this.scene.start('Write');
  }

  showHint(text) {
    this.hint = text;
    this.refresh();
    this.hintTimer?.remove();
    this.hintTimer = this.time.delayedCall(1900, () => {
      this.hintTimer = null;
      this.hint = null;
      this.refresh();
    });
  }

  refresh() {
    this.hud.refresh();
    const offers = this.offers();

    const mood = moodById(game.draft?.moodId);
    this.sub.setText(
      mood ? `حال‌وهوای «${mood.name}» · کدوم بیت بهش می‌خوره؟` : 'کدوم بیت رو برمی‌داری؟'
    );
    this.sub.full = this.sub.text;
    this.moneyText.setText(`پولت: ${faShort(game.money)}`);

    this.modeChips.forEach((chip, i) => {
      chip.setStyleKey((i === 0 ? 'lease' : 'exclusive') === this.mode ? 'primary' : 'ghost');
    });

    if (this.hint) {
      this.moneyText.setText(this.hint);
      this.moneyText.setColor('#ff9a4d');
    } else {
      this.moneyText.setColor('#ffc94a');
    }

    this.list.setItems(offers);
    this.layout(this.view);
  }

  bindRow(row, offer) {
    row.offer = offer;
    const exclusive = this.mode === 'exclusive';
    const owned = offer.owned;
    const mine = game.draft?.beatKey === offer.key && game.draft?.exclusive === exclusive;

    row.dot.setFillStyle(offer.beat.color);
    row.name.full = offer.beat.name;
    row.name.setText(offer.beat.name);
    row.name.setColor(mine ? '#ffc94a' : PAL.ink);

    row.meta.full = `${offer.producer.name} · ${offer.producer.tagline} · کیفیت ${fa(offer.quality)}`;
    row.meta.setText(row.meta.full);

    if (exclusive) {
      row.price.setText(
        offer.exclusive <= 0
          ? 'اختصاصی نیست'
          : owned
            ? 'مال خودته'
            : `${fa(offer.exclusive)} پول`
      );
      row.price.setColor(offer.exclusive <= 0 ? PAL.inkFaint : owned ? '#4fdc8b' : '#ffc94a');
    } else {
      row.price.setText(offer.lease > 0 ? `${fa(offer.lease)} پول` : 'رایگان');
      row.price.setColor(offer.lease > 0 ? '#ffc94a' : '#4fdc8b');
    }

    row.tag.full = owned
      ? 'اختصاصی خریدی'
      : `${fa(offer.beat.bpm)} BPM · فلو ${fa(offer.beat.flow)}`;
    row.tag.setText(row.tag.full);
    row.tag.setColor(owned ? '#4fdc8b' : PAL.inkFaint);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    const w = c.right - c.left;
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
    this.fit(this.moneyText, this.moneyText.text, w * 0.55);

    const chipGap = 8;
    const chipW = (w - chipGap) / 2;
    this.modeChips.forEach((chip, i) => {
      chip.setPosition(c.right - chipW / 2 - i * (chipW + chipGap), c.top + 72);
      chip.setSize(chipW, 32);
      chip.text.setFontSize(chipW < 130 ? 9.5 : 11);
    });

    const listTop = c.top + 100;
    const listBottom = c.top + c.height - 8;
    const short = view.height < 640;
    this.list.configure({
      top: listTop,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH: short ? 58 : 68,
      gap: 6,
      active: true
    });
    void cx;
  }

  layoutRow(row, left, y, w, rowH) {
    const midY = y + rowH / 2;

    row.gfx.clear();
    const picked = row.offer?.beat === game.draftBeat;
    glass(row.gfx, left, y, w, rowH, 14, {
      tint: PAL.glass,
      alpha: 0.82,
      edge: picked ? 0xffc94a : PAL.stroke,
      edgeAlpha: picked ? 0.85 : 0.5,
      glow: picked ? PAL.gold : 0,
      glowAlpha: 0.12
    });
    row.gfx.fillStyle(row.offer.beat.color, 0.9);
    row.gfx.fillRoundedRect(left + w - 3, y + 10, 3, rowH - 20, 1.5);

    row.dot.setPosition(left + w - 15, midY - 8);
    row.name.setPosition(left + w - 26, midY - 8);
    row.meta.setPosition(left + w - 26, midY + 9);
    row.meta.setFontSize(this.view.width < 340 ? 8.5 : 10);

    row.price.setPosition(left + 12, midY - 8);
    row.tag.setPosition(left + 12, midY + 9);

    this.fit(row.name, row.name.full ?? row.name.text, w - 120);
    this.fit(row.meta, row.meta.full ?? row.meta.text, w - 116);

    row.zone.setPosition(left + w / 2, midY);
    row.zone.setSize(w, rowH);
    const hit = row.zone.input?.hitArea;
    if (hit) {
      hit.width = w;
      hit.height = rowH;
    }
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
