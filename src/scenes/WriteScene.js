// Making a track, step three: the writing. A song is more than a verse: the
// intro sets the room, four lines make the verse, the hook is the line the
// chorus repeats, and a bridge and an outro close it. The beat's cards and
// its hooks are the words; the structure chips switch between sections, and
// the meters show what the writing reads like as it goes in.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { hooksFor, lyricsOf } from '../game/engine/production.js';
import { BARS_PER_TRACK } from '../game/scoring.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, qualityHex, qualityColor, rhymeColor } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { glass } from '../ui/glass.js';

const PAGE = 4;
const SECTIONS = [
  { id: 'intro', name: 'اینترو' },
  { id: 'verse', name: 'ورس' },
  { id: 'chorus', name: 'هوک' },
  { id: 'bridge', name: 'بریج' },
  { id: 'outro', name: 'اوترو' }
];
const SECTION_KEYS = ['Q', 'W', 'E', 'R', 'T'];

export class WriteScene extends BaseScene {
  constructor() {
    super('Write');
  }

  create() {
    const draft = game.draft;
    const beat = game.draftBeat;
    if (!draft || !draft.beatKey || !beat) {
      this.scene.start('BeatPick');
      return;
    }

    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.beat = beat;
    this.section = 'verse';
    this.page = 0;

    this.bars = (draft.bars ?? []).slice(0, BARS_PER_TRACK);
    this.hook = draft.hook ?? null;
    this.intro = draft.intro ?? null;
    this.bridge = draft.bridge ?? null;
    this.outro = draft.outro ?? null;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.go('BeatPick')
    });
    this.saveBtn = this.saveButton();

    this.beatTitle = label(this, 0, 0, beat.name, 15, PAL.ink, '700').setOrigin(1, 0.5);
    this.beatMeta = label(this, 0, 0, '', 10.5, PAL.inkDim, '600').setOrigin(1, 0.5);

    // The structure: five sections, the active one picked up.
    this.structChips = SECTIONS.map(
      (section) =>
        new Button(this, {
          text: section.name,
          style: 'ghost',
          size: 9.5,
          height: 30,
          radius: 9,
          onPress: () => this.pickSection(section.id)
        })
    );

    this.slots = [];
    for (let i = 0; i < BARS_PER_TRACK; i += 1) {
      this.slots.push({
        gfx: this.add.graphics(),
        num: label(this, 0, 0, fa(i + 1), 10, PAL.inkFaint, '700').setOrigin(0.5),
        text: label(this, 0, 0, '', 12, PAL.ink, '600').setOrigin(1, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5, 0.5),
        hasBar: false,
        visible: true
      });
      this.slots[i].zone.setInteractive({ useHandCursor: true });
      this.slots[i].zone.on('pointerdown', () => this.removeAt(i));
    }

    this.rhymeBar = this.add.graphics();
    this.flowBar = this.add.graphics();
    this.rhymeLabel = label(this, 0, 0, 'قافیه', 10, PAL.inkFaint).setOrigin(0, 0.5);
    this.flowLabel = label(this, 0, 0, 'فلو', 10, PAL.inkFaint).setOrigin(0, 0.5);
    this.partsText = label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5);
    this.scoreText = label(this, 0, 0, '۰', 24, PAL.inkFaint, '700').setOrigin(1, 0.5);
    this.scoreCaption = label(this, 0, 0, 'ترانه', 9, PAL.inkFaint).setOrigin(1, 0.5);

    this.cardsTitle = label(this, 0, 0, '', 11, PAL.inkDim, '600').setOrigin(1, 0.5);

    this.cards = [];
    for (let i = 0; i < PAGE; i += 1) {
      this.cards.push({
        gfx: this.add.graphics(),
        text: this.add
          .text(0, 0, '', {
            fontFamily: '-apple-system, BlinkMacSystemFont, system-ui, sans-serif',
            fontSize: '12px',
            fontStyle: '600',
            color: PAL.ink,
            align: 'right'
          })
          .setOrigin(1, 0),
        flow: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5),
        dot: this.add.circle(0, 0, 3.5, PAL.ink),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5, 0.5)
      });
    }

    this.pageText = label(this, 0, 0, '', 11, PAL.inkDim, '600').setOrigin(0.5);
    this.prev = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 36,
      height: 30,
      radius: 10,
      onPress: () => this.flip(-1)
    });
    this.next = new Button(this, {
      icon: 'chevron-left',
      style: 'ghost',
      width: 36,
      height: 30,
      radius: 10,
      onPress: () => this.flip(1)
    });

    this.clear = new Button(this, {
      icon: 'trash-2',
      style: 'ghost',
      width: 46,
      height: 46,
      radius: 13,
      onPress: () => this.clearSection()
    });

    this.nextBtn = new Button(this, {
      text: 'ادامه به ضبط',
      icon: 'chevron-left',
      style: 'primary',
      size: 16,
      height: 54,
      onPress: () => this.nextPress()
    });

    for (let i = 0; i < PAGE; i += 1) {
      const row = this.cards[i];
      row.zone.setInteractive({ useHandCursor: true });
      row.zone.on('pointerdown', () => this.pick(i));
    }

    this.input.keyboard.on('keydown-ENTER', () => this.nextPress());
    this.input.keyboard.on('keydown-BACKSPACE', () => this.dropLast());
    this.input.keyboard.on('keydown-ESC', () => this.go('BeatPick'));
    this.input.keyboard.on('keydown-LEFT', () => this.flip(1));
    this.input.keyboard.on('keydown-RIGHT', () => this.flip(-1));
    this.input.keyboard.on('keydown-K', () => {
      if (this.leaving) return;
      this.savePress();
    });
    for (let i = 1; i <= PAGE; i += 1) {
      this.input.keyboard.on(`keydown-${['ONE', 'TWO', 'THREE', 'FOUR'][i - 1]}`, () => this.pick(i - 1));
    }
    SECTION_KEYS.forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => this.pickSection(SECTIONS[i].id));
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  snap() {
    return {
      bars: this.bars,
      hook: this.hook,
      intro: this.intro,
      bridge: this.bridge,
      outro: this.outro,
      genre: game.draft?.genre,
      moodId: game.draft?.moodId,
      topicId: game.draft?.topicId
    };
  }

  sync() {
    game.writeDraft({
      bars: this.bars,
      hook: this.hook,
      intro: this.intro,
      bridge: this.bridge,
      outro: this.outro
    });
  }

  hooks() {
    return hooksFor(this.beat);
  }

  deck() {
    if (this.section === 'chorus') return this.hooks();
    return this.beat.cards;
  }

  pageCount() {
    return Math.max(1, Math.ceil(this.deck().length / PAGE));
  }

  pickSection(id) {
    if (this.leaving || this.section === id) return;
    this.section = id;
    this.page = 0;
    feel('tick');
    this.refresh();
  }

  flip(dir) {
    const next = Math.max(0, Math.min(this.pageCount() - 1, this.page + dir));
    if (next === this.page) return;
    this.page = next;
    feel('tick');
    this.refresh();
  }

  pick(index) {
    if (this.leaving) return;
    const item = this.deck()[this.page * PAGE + index];
    if (!item) return;

    if (this.section === 'chorus') {
      this.hook = item;
      feel('pick');
      this.sync();
      this.popCard(index);
      this.refresh();
      return;
    }

    if (this.section === 'verse') {
      if (this.bars.length >= BARS_PER_TRACK) {
        feel('deny');
        return;
      }
      this.bars.push(item);
    } else {
      this[this.section] = item;
    }

    feel('pick');
    this.sync();
    this.popCard(index);
    this.refresh();
  }

  popCard(index) {
    const row = this.cards[index];
    if (!row) return;
    this.tweens.add({
      targets: row.gfx,
      alpha: { from: 0.25, to: 1 },
      duration: 200,
      ease: 'Cubic.easeOut'
    });
  }

  removeAt(index) {
    if (this.section === 'verse') {
      if (index >= this.bars.length) return;
      this.bars.splice(index, 1);
    } else if (index > 0) {
      return;
    } else if (this.section === 'chorus') {
      if (!this.hook) return;
      this.hook = null;
    } else {
      if (!this[this.section]) return;
      this[this.section] = null;
    }
    feel('tick');
    this.sync();
    this.refresh();
  }

  dropLast() {
    if (this.section === 'verse') {
      if (!this.bars.length) return;
      this.bars.pop();
    } else if (this.section === 'chorus') {
      if (!this.hook) return;
      this.hook = null;
    } else {
      if (!this[this.section]) return;
      this[this.section] = null;
    }
    feel('tick');
    this.sync();
    this.refresh();
  }

  clearSection() {
    if (this.section === 'verse') {
      if (!this.bars.length) return;
      this.bars = [];
    } else if (this.section === 'chorus') {
      if (!this.hook) return;
      this.hook = null;
    } else {
      if (!this[this.section]) return;
      this[this.section] = null;
    }
    feel('tick');
    this.sync();
    this.refresh();
  }

  nextPress() {
    if (this.leaving) return;
    const left = BARS_PER_TRACK - this.bars.length;
    if (left > 0 || !this.hook) {
      feel('deny');
      this.tweens.add({
        targets: this.nextBtn.text,
        x: { from: this.nextBtn.x - 5, to: this.nextBtn.x },
        duration: 220,
        ease: 'Elastic.easeOut'
      });
      return;
    }
    this.sync();
    feel('publish');
    this.leaving = true;
    this.scene.start('Record');
  }

  /// Keeps the track in Songs while it is still being written: whatever
  /// lines and sections are in go with it, and it can be opened again from
  /// the studio to pick up where this left it.
  savePress() {
    if (this.leaving) return;
    this.sync();
    this.saveTrack('write');
  }

  refresh() {
    this.hud.refresh();
    const beat = this.beat;
    const draft = game.draft;

    this.page = Math.max(0, Math.min(this.pageCount() - 1, this.page));

    this.beatMeta.setText(
      `${beat.tag} · ${fa(beat.bpm)} BPM · ${fa(draft.beatQuality ?? 0)} کیفیت بیت`
    );

    // The structure chips: what is filled, and where the writing is now.
    const filled = {
      intro: Boolean(this.intro),
      verse: this.bars.length >= BARS_PER_TRACK,
      chorus: Boolean(this.hook),
      bridge: Boolean(this.bridge),
      outro: Boolean(this.outro)
    };
    this.structChips.forEach((chip, i) => {
      const section = SECTIONS[i];
      const on = section.id === this.section;
      chip.setText(`${section.name}${filled[section.id] ? ' ✓' : ''}`);
      chip.setStyleKey(on ? 'primary' : 'ghost');
    });

    // The section's lines.
    const single = this.section === 'chorus' || this.section === 'intro' || this.section === 'bridge' || this.section === 'outro';
    const singleItem =
      this.section === 'chorus'
        ? this.hook
        : this.section === 'intro'
          ? this.intro
          : this.section === 'bridge'
            ? this.bridge
            : this.outro;

    this.slots.forEach((slot, i) => {
      const visible = !single || i === 0;
      slot.visible = visible;
      const bar = single ? (i === 0 ? singleItem : null) : this.bars[i] ?? null;
      slot.hasBar = Boolean(bar);
      slot.full = bar ? bar.t : 'خالی';
      slot.num.setText(fa(i + 1));
      slot.text.setColor(bar ? PAL.ink : PAL.inkFaint);
      [slot.gfx, slot.num, slot.text, slot.zone].forEach((part) => part.setVisible(visible));
      slot.zone.input.enabled = visible;
    });

    // What the writing reads like so far.
    const preview = lyricsOf(this.snap(), beat);
    this.preview = preview;
    this.rhymeValue = preview.rhyme;
    this.flowValue = preview.flow;
    this.scoreText.setText(fa(preview.lyrics));
    this.scoreText.setColor(this.bars.length ? qualityHex(preview.lyrics) : PAL.inkFaint);
    this.partsText.setText(`هوک ${fa(preview.hook)} · ساختار ${fa(preview.structure)}`);

    // The deck: cards for the verse and the small sections, hooks for the
    // chorus.
    const titles = {
      intro: 'اینترو رو انتخاب کن',
      verse: 'یه خط انتخاب کن',
      chorus: 'هوک رو انتخاب کن',
      bridge: 'بریج رو انتخاب کن',
      outro: 'اوترو رو انتخاب کن'
    };
    this.cardsTitle.setText(titles[this.section]);

    const deck = this.deck();
    this.cards.forEach((row, i) => {
      const card = deck[this.page * PAGE + i] ?? null;
      row.card = card;
      const exists = Boolean(card);
      row.gfx.setVisible(exists);
      row.text.setVisible(exists);
      row.flow.setVisible(exists);
      row.dot.setVisible(exists);
      row.zone.input.enabled = exists;
      if (!card) return;

      if (this.section === 'chorus') {
        row.text.setText(card.t);
        row.flow.setText(
          card.topic === draft.topicId ? `کشش ${fa(card.c)} · به موضوع می‌خوره` : `کشش ${fa(card.c)}`
        );
        row.dot.setFillStyle(card.topic === draft.topicId ? 0x4fdc8b : 0x7d739c);
      } else {
        row.text.setText(card.t);
        row.flow.setText(`فلو ${fa(card.f)}`);
        row.dot.setFillStyle(rhymeColor(card.r));
        row.topicNote = '';
      }
    });

    this.pageText.setText(`${fa(this.page + 1)} / ${fa(this.pageCount())}`);
    this.prev.setEnabled(this.page > 0);
    this.next.setEnabled(this.page < this.pageCount() - 1);

    const left = BARS_PER_TRACK - this.bars.length;
    // Kept pressable while something is missing: pressing it then says what
    // is still needed, which a dead button could not.
    this.nextBtn.setEnabled(true);
    this.nextBtn.setText(
      left > 0 ? `${fa(left)} خط دیگه` : !this.hook ? 'هوک رو انتخاب کن' : 'ادامه به ضبط'
    );
    this.nextBtn.setStyleKey(left === 0 && this.hook ? 'primary' : 'ghost');

    this.layout(this.view ?? this.scale.gameSize);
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

    const y0 = c.top + 6;
    this.back.setPosition(c.left + 19, y0 + 15);
    this.saveBtn.setPosition(c.left + 61, y0 + 15);
    this.beatTitle.setPosition(c.right, y0 + 8);
    this.beatMeta.setPosition(c.right, y0 + 26);
    this.beatTitle.setFontSize(view.width < 340 ? 13 : 15);
    this.beatMeta.setFontSize(view.width < 340 ? 9 : 10.5);

    // The structure: five chips across the top of the body.
    const structTop = y0 + 40;
    const structH = short ? 26 : 30;
    const chipGap = 5;
    const chipW = (w - chipGap * 4) / 5;
    this.structChips.forEach((chip, i) => {
      chip.setPosition(c.right - chipW / 2 - i * (chipW + chipGap), structTop + structH / 2);
      chip.setSize(chipW, structH);
      chip.text.setFontSize(chipW < 62 ? 8 : 9.5);
    });

    const publishH = short ? 46 : 54;
    const publishY = c.top + c.height - publishH / 2 - 8;
    const pagerY = c.top + c.height - publishH - 40;

    this.prev.setPosition(c.left + 19, pagerY);
    this.next.setPosition(c.left + 61, pagerY);
    this.pageText.setPosition(c.left + 104, pagerY);

    this.clear.setPosition(c.right - 23, publishY);
    this.clear.setSize(46, Math.min(46, publishH));
    this.nextBtn.setPosition(c.left + (w - 54) / 2, publishY);
    this.nextBtn.setSize(Math.max(120, w - 54), publishH);
    this.nextBtn.text.setFontSize(short ? 14 : 16);

    const bodyTop = structTop + structH + 8;
    const bodyBottom = pagerY - 18;
    const metersH = short ? 40 : 50;
    const titleH = short ? 15 : 18;
    const avail = Math.max(100, bodyBottom - bodyTop - metersH - titleH - 26);
    const slotH = Math.max(22, Math.min(38, (avail * 0.55 - 15) / 4));
    const cardH = Math.max(34, Math.min(66, (avail * 0.45 - 6) / 2));
    const need = 4 * (slotH + 5) + 8 + metersH + 6 + titleH + 2 + 2 * cardH + 6;
    const start = bodyTop + Math.max(0, (bodyBottom - bodyTop - need) / 2);

    // The section's lines.
    this.slots.forEach((slot, i) => {
      if (!slot.visible) return;
      const y = start + i * (slotH + 5);
      slot.gfx.clear();
      glass(slot.gfx, c.left, y, w, slotH, 11, {
        tint: slot.hasBar ? PAL.glass : PAL.glassLo,
        alpha: slot.hasBar ? 0.86 : 0.7,
        edge: slot.hasBar ? PAL.violet : PAL.stroke,
        edgeAlpha: slot.hasBar ? 0.7 : 0.4,
        lift: false
      });
      if (slot.hasBar) {
        const color =
          this.section === 'chorus'
            ? PAL.gold
            : this.section === 'verse'
              ? rhymeColor(this.bars[i].r)
              : PAL.cyan;
        slot.gfx.fillStyle(color, 0.95);
        slot.gfx.fillRoundedRect(c.left, y + 7, 3, slotH - 14, 1.5);
      }
      slot.num.setPosition(c.left + 15, y + slotH / 2);
      slot.text.setPosition(c.right - 13, y + slotH / 2);
      slot.text.setFontSize(slotH < 26 ? 10.5 : 12);
      this.fit(slot.text, slot.full, w - 44);
      slot.zone.setPosition(c.left + w / 2, y + slotH / 2);
      slot.zone.setSize(w, slotH);
      const hit = slot.zone.input?.hitArea;
      if (hit) {
        hit.width = w;
        hit.height = slotH;
      }
    });

    // The meters: rhyme, flow and what the whole writing reads like.
    const meterY = start + 4 * (slotH + 5) + 8;
    const barW = w * 0.45;
    this.scoreText.setPosition(c.right, meterY + 10);
    this.scoreText.setFontSize(short ? 20 : 24);
    this.scoreCaption.setPosition(c.right - 2, meterY + (short ? 27 : 31));

    this.rhymeLabel.setPosition(c.left, meterY);
    this.rhymeBar.setPosition(c.left, meterY + 8);
    this.flowLabel.setPosition(c.left, meterY + 16);
    this.flowBar.setPosition(c.left, meterY + 24);
    this.partsText.setPosition(c.left, meterY + (short ? 34 : 38));
    this.drawMeters(barW);

    const cardsTop = meterY + metersH;
    this.cardsTitle.setPosition(c.right, cardsTop + titleH / 2);
    const cardsY = cardsTop + titleH + 2;

    const colGap = 8;
    const colW = (w - colGap) / 2;
    this.cards.forEach((row, i) => {
      const col = i % 2;
      const line = Math.floor(i / 2);
      const x = c.right - colW - col * (colW + colGap);
      const y = cardsY + line * (cardH + 6);
      const exists = Boolean(row.card);

      row.gfx.clear();
      if (exists) {
        glass(row.gfx, x, y, colW, cardH, 13, { tint: PAL.glass, alpha: 0.82, lift: false });
        row.gfx.fillStyle(this.beat.color, 0.85);
        row.gfx.fillRoundedRect(x + colW - 3, y + 10, 3, cardH - 20, 1.5);
      }

      row.text.setWordWrapWidth(colW - 26);
      row.text.setFontSize(colW < 150 ? 11 : 12);
      row.text.setPosition(x + colW - 14, y + 8);
      row.flow.setPosition(x + 20, y + cardH - 12);
      row.dot.setPosition(x + 12, y + cardH - 12);
      row.zone.setPosition(x + colW / 2, y + cardH / 2);
      row.zone.setSize(colW, cardH);
      const hit = row.zone.input?.hitArea;
      if (hit) {
        hit.width = colW;
        hit.height = cardH;
      }
    });
  }

  drawMeters(barW) {
    const rows = [
      { gfx: this.rhymeBar, pct: (this.rhymeValue ?? 0) / 100, value: this.rhymeValue ?? 0 },
      { gfx: this.flowBar, pct: (this.flowValue ?? 0) / 100, value: this.flowValue ?? 0 }
    ];
    const h = 4;
    for (const row of rows) {
      row.gfx.clear();
      row.gfx.fillStyle(PAL.panelAlt, 1);
      row.gfx.fillRoundedRect(0, 0, barW, h, h / 2);
      if (row.pct > 0) {
        row.gfx.fillStyle(qualityColor(row.value), 1);
        row.gfx.fillRoundedRect(0, 0, Math.max(h, barW * row.pct), h, h / 2);
      }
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
