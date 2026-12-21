// The first thing a new release asks: what kind it is. A single is one song, an
// EP is 2 to 6, a full album is seven or more with no ceiling — and the rest
// are projects and special versions of their own.

import { PAL } from '../game/palette.js';
import { GROUPS, RELEASE_TYPES, coverStyle } from '../game/releases.js';
import { game, work } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { glass } from '../ui/glass.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createHoverLayer } from '../ui/states.js';

const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT'];

export class ReleaseTypeScene extends BaseScene {
  constructor() {
    super('ReleaseType');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.hintTimer = null;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'نوع انتشار', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'چی می‌خوای منتشر کنی؟', 10.5, PAL.inkDim).setOrigin(1, 0.5);
    this.hint = label(this, 0, 0, '', 10, '#ff9a4d', '600').setOrigin(0.5);

    this.cards = RELEASE_TYPES.map((type) => {
      const card = {
        type,
        gfx: this.add.graphics(),
        icon: this.add.image(0, 0, `icon-${type.icon}`).setDisplaySize(20, 20),
        group: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0.5),
        name: label(this, 0, 0, type.name, 14, PAL.ink, '700').setOrigin(0.5),
        en: label(this, 0, 0, type.en, 9, PAL.inkDim).setOrigin(0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      };
      card.group.setText(`${GROUPS[type.group]} · ${type.range}`);
      card.zone.setInteractive({ useHandCursor: true });
      card.zone.on('pointerup', () => this.pick(type));
      return card;
    });

    // The cards catch the pointer's light in their own colour.
    this.hover = createHoverLayer(this);
    this.cards.forEach((card) =>
      this.hover.attach(card.zone, () => card.rect, () => card.type.color)
    );

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    KEYS.forEach((key, i) => {
      if (RELEASE_TYPES[i]) {
        this.input.keyboard.on(`keydown-${key}`, () => this.pick(RELEASE_TYPES[i]));
      }
    });

    // The kinds open behind a skeleton for a beat, then rise in one by one.
    beginLoad(this, {
      kind: 'grid',
      ms: 380,
      reveal: () => this.intro()
    });
    this.applyView(this.scale.gameSize);
  }

  /// The screen opens quietly: the title first, then the release kinds one
  /// after another, each rising out of the dark rather than snapping in.
  intro() {
    fadeIn(this, [this.heading, this.sub], { duration: 260, gap: 40, rise: 6 });
    this.cards.forEach((card, i) => {
      fadeIn(this, [card.gfx, card.icon, card.group, card.name, card.en], {
        duration: 280,
        gap: 10,
        start: 70 + i * 38,
        rise: 5
      });
    });
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Releases');
  }

  pick(type) {
    if (this.leaving) return;
    this.hintTimer?.remove();

    // A deluxe edition is the special version of a release, so there has to be
    // a released project for it to extend.
    if (type.parent) {
      const released = game.albums.filter((p) => p.state === 'released');
      if (released.length === 0) {
        feel('deny');
        this.hint.setText('اول باید یه انتشار منتشر کنی تا دلاکسش رو بسازی.');
        this.hintTimer = this.time.delayedCall(1900, () => {
          this.hintTimer = null;
          this.hint.setText('');
        });
        return;
      }
      work.project = {
        id: null,
        type: type.id,
        name: '',
        cover: coverStyle(null).id,
        trackIds: [],
        versions: {},
        parentId: null
      };
      this.leaving = true;
      feel('pick');
      click(0.8);
      this.scene.start('ParentPick');
      return;
    }

    work.project = {
      id: null,
      type: type.id,
      name: '',
      cover: coverStyle(null).id,
      trackIds: [],
      versions: {},
      parentId: null
    };
    this.leaving = true;
    feel('pick');
    click(0.8);
    this.scene.start('ProjectEdit');
  }

  layout(view) {
    if (!this.mounted) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);
    this.sub.setPosition(c.right, c.top + 40);
    this.hint.setPosition(cx, c.top + 58);

    const cols = 2;
    const gap = 8;
    const top = c.top + 66;
    const bottom = c.top + c.height - 10;
    const rows = Math.ceil(this.cards.length / cols);
    const cardW = (c.right - c.left - gap) / cols;
    const cardH = Math.min(98, (bottom - top - gap * (rows - 1)) / rows);
    const used = cardH * rows + gap * (rows - 1);
    const start = top + Math.max(0, (bottom - top - used) / 2);
    if (this.skeleton) this.skeleton.place({ left: c.left, right: c.right, top, bottom }, { kind: 'grid' });

    this.cards.forEach((card, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = c.right - cardW - col * (cardW + gap);
      const y = start + row * (cardH + gap);
      const type = card.type;
      card.rect = { left: x, top: y, width: cardW, height: cardH, radius: 15 };
      this.hover.clear();

      card.gfx.clear();
      glass(card.gfx, x, y, cardW, cardH, 15, {
        tint: PAL.glass,
        alpha: 0.82,
        edge: type.color,
        edgeAlpha: 0.5,
        glow: type.color,
        glowAlpha: 0.08,
        lift: false
      });
      card.gfx.fillStyle(type.color, 0.16);
      card.gfx.fillRoundedRect(x, y, cardW, 22, { tl: 15, tr: 15, bl: 0, br: 0 });

      const midX = x + cardW / 2;
      card.icon.setPosition(midX, y + 11);
      card.icon.setTint(type.color);
      card.icon.setDisplaySize(view.width < 340 ? 15 : 18);

      card.group.setPosition(midX, y + 32);
      card.group.setColor(`#${type.color.toString(16).padStart(6, '0')}`);
      card.group.setFontSize(cardW < 130 ? 8 : 9);

      card.name.setPosition(midX, y + 52);
      card.name.setFontSize(cardW < 130 ? 12.5 : 14);

      card.en.setPosition(midX, y + 72);

      fitZone(card.zone, midX, y + cardH / 2, cardW, cardH);
    });
  }
}