// The character creator: hair, eyes and the rest of the face, with the figure
// itself taking the top half. Every option is a thumbnail of the figure wearing
// it, painted from the same drawing as the preview, so what the player picks is
// what the character is.

import { PAL } from '../game/palette.js';
import { PARTS, optionsFor, randomLook } from '../game/creator.js';
import { game } from '../game/session.js';
import { createBackdrop } from '../ui/backdrop.js';
import { Button, label } from '../ui/Button.js';
import { glass } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { fa } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { applyView } from '../ui/view.js';
import { fitZone } from '../ui/zone.js';

const PER_PAGE = 3;
const TAB_COLS = 5;

export class CreatorScene extends Phaser.Scene {
  constructor() {
    super('Creator');
  }

  create() {
    this.leaving = false;
    this.gender = game.gender === 'f' ? 'f' : 'm';
    this.look = { ...game.look };
    this.partIndex = 0;
    this.page = 0;

    this.backdrop = createBackdrop(this);

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 32,
      radius: 10,
      onPress: () => this.scene.start('Gender')
    });

    this.random = new Button(this, {
      text: 'تصادفی',
      icon: 'dices',
      style: 'ghost',
      size: 11,
      width: 88,
      height: 32,
      radius: 10,
      onPress: () => this.roll()
    });

    this.heading = label(this, 0, 0, 'شخصیت‌ساز', 17, PAL.ink, '700').setOrigin(1, 0.5);

    this.pvGfx = this.add.graphics();
    this.pvFlash = this.add
      .image(0, 0, 'light-soft')
      .setTint(PAL.violet)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0);
    this.portrait = createPortrait(this, 'creator-preview', 360, 720);
    this.photo = this.add.image(0, 0, 'creator-preview');

    this.tabs = PARTS.map((part, i) =>
      new Button(this, {
        text: part.name,
        style: 'ghost',
        size: 10,
        height: 26,
        radius: 9,
        onPress: () => this.selectPart(i)
      })
    );

    this.cells = [0, 1, 2].map((i) => {
      const portrait = createPortrait(this, `creator-cell-${i}`, 220, 220);
      const cell = {
        portrait,
        gfx: this.add.graphics(),
        photo: this.add.image(0, 0, `creator-cell-${i}`),
        check: this.add.image(0, 0, 'icon-check').setDisplaySize(11, 11),
        name: label(this, 0, 0, '', 10.5, PAL.ink, '600').setOrigin(0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      };
      cell.zone.setInteractive({ useHandCursor: true });
      cell.zone.on('pointerup', () => this.pick(i));
      return cell;
    });

    this.prev = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 36,
      height: 28,
      radius: 9,
      onPress: () => this.flip(-1)
    });
    this.next = new Button(this, {
      icon: 'chevron-left',
      style: 'ghost',
      width: 36,
      height: 28,
      radius: 9,
      onPress: () => this.flip(1)
    });
    this.optName = label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(0.5);
    this.pagerText = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);

    this.cont = new Button(this, {
      text: 'ادامه',
      icon: 'arrow-right',
      style: 'primary',
      size: 17,
      height: 50,
      onPress: () => this.finish()
    });

    this.scale.on('resize', this.applyView, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.applyView, this);
    });

    this.input.keyboard.on('keydown-ESC', () => this.scene.start('Gender'));
    this.input.keyboard.on('keydown-ENTER', () => this.finish());
    this.input.keyboard.on('keydown-R', () => this.roll());
    this.input.keyboard.on('keydown-LEFT', () => this.flip(1));
    this.input.keyboard.on('keydown-RIGHT', () => this.flip(-1));
    ['ONE', 'TWO', 'THREE'].forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => this.pick(i));
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  applyView(gameSize) {
    this.view = applyView(this, gameSize);
    this.layout(this.view);
  }

  currentPart() {
    return PARTS[this.partIndex];
  }

  currentOptions() {
    return optionsFor(this.currentPart().key, this.gender);
  }

  pageCount() {
    return Math.max(1, Math.ceil(this.currentOptions().length / PER_PAGE));
  }

  selectPart(index) {
    if (this.leaving || index === this.partIndex) return;
    this.partIndex = index;
    this.page = 0;
    feel('tick');
    click(0.6);
    this.refresh();
    this.flashPreview();
  }

  flip(dir) {
    const max = this.pageCount() - 1;
    const next = Math.max(0, Math.min(max, this.page + dir));
    if (next === this.page) return;
    this.page = next;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  pick(index) {
    if (this.leaving) return;
    const cell = this.cells[index];
    const option = cell?.option;
    if (!option) return;
    this.look[this.currentPart().key] = option.id;
    feel('pick');
    click(0.7);
    this.refresh();
    this.flashPreview();
  }

  roll() {
    this.look = randomLook(this.gender);
    feel('pick');
    click(0.8);
    this.refresh();
    this.flashPreview();
  }

  /// The preview answers a pick with its own light: a soft pulse behind the
  /// figure and a breath in its size, so the change reads in the preview and
  /// not only in the thumbnails.
  flashPreview() {
    if (!this.pvFlash || !this.photo) return;
    this.tweens.killTweensOf(this.pvFlash);
    this.pvFlash.setAlpha(0.24);
    this.tweens.add({
      targets: this.pvFlash,
      alpha: 0,
      duration: 460,
      ease: 'Sine.easeOut'
    });
    const sx = this.figScaleX ?? this.photo.scaleX;
    const sy = this.figScaleY ?? this.photo.scaleY;
    this.tweens.killTweensOf(this.photo);
    this.photo.setScale(sx * 0.97, sy * 0.97);
    this.tweens.add({
      targets: this.photo,
      scaleX: sx,
      scaleY: sy,
      duration: 340,
      ease: 'Back.easeOut'
    });
  }

  finish() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    game.gender = this.gender;
    game.look = { ...this.look };
    game.save();
    this.scene.start('Home');
  }

  refresh() {
    const part = this.currentPart();
    const key = part.key;
    const options = this.currentOptions();
    const current = this.look[key];
    const chosen = options.find((o) => o.id === current) ?? options[0];

    this.page = Math.max(0, Math.min(this.pageCount() - 1, this.page));

    this.tabs.forEach((tab, i) => tab.setStyleKey(i === this.partIndex ? 'primary' : 'ghost'));

    this.portrait.show(this.gender, this.look, 'full');

    this.optName.setText(chosen ? chosen.name : '');
    this.pagerText.setText(`${fa(this.page + 1)} از ${fa(this.pageCount())}`);
    this.prev.setEnabled(this.page > 0);
    this.next.setEnabled(this.page < this.pageCount() - 1);

    const start = this.page * PER_PAGE;
    this.cells.forEach((cell, i) => {
      const option = options[start + i] ?? null;
      cell.option = option;
      const exists = Boolean(option);

      cell.zone.input.enabled = exists;
      cell.gfx.setVisible(exists);
      cell.photo.setVisible(exists);
      cell.name.setVisible(exists);
      cell.check.setVisible(exists && option.id === current);
      if (!option) return;

      cell.name.setText(option.name);

      const candidate = { ...this.look, [key]: option.id };
      cell.portrait.show(this.gender, candidate, part.crop);

      // An eye colour is two pixels wide in a thumbnail of the face, so it also
      // gets its own swatch in the corner.
      if (key === 'eyeColor') {
        const c = cell.portrait.ctx;
        c.beginPath();
        c.arc(40, 182, 28, 0, Math.PI * 2);
        c.fillStyle = option.color;
        c.fill();
        c.lineWidth = 4;
        c.strokeStyle = '#ffffff';
        c.stroke();
        c.beginPath();
        c.arc(40, 182, 11, 0, Math.PI * 2);
        c.fillStyle = '#12101a';
        c.fill();
        cell.portrait.refresh();
      }
    });
  }

  layout(view) {
    const { width, height } = view;
    this.width = width;
    this.height = height;
    this.backdrop.layout(width, height);

    const pad = Math.min(20, width * 0.05);
    const inner = Math.min(width - pad * 2, 560);
    const left = (width - inner) / 2;
    const right = left + inner;
    const cx = width / 2;

    this.back.setPosition(left + 19, 22);
    this.random.setPosition(left + 38 + 8 + 44, 22);
    this.random.setSize(88, 32);
    this.heading.setPosition(right, 22);

    const contH = 50;
    const contY = height - 12 - contH / 2;
    this.cont.setPosition(cx, contY);
    this.cont.setSize(Math.min(inner, 320), contH);

    const pagerY = contY - contH / 2 - 10 - 16;
    this.prev.setPosition(right - 19, pagerY);
    this.next.setPosition(left + 19, pagerY);
    this.optName.setPosition(cx, pagerY - 5);
    this.pagerText.setPosition(cx, pagerY + 10);

    // The categories: five to a row, as many rows as they need.
    const tabsTop = 44;
    const tabGap = 4;
    const tabW = (inner - tabGap * (TAB_COLS - 1)) / TAB_COLS;
    const tabH = 26;
    const rows = Math.ceil(this.tabs.length / TAB_COLS);

    this.tabs.forEach((tab, i) => {
      const col = i % TAB_COLS;
      const row = Math.floor(i / TAB_COLS);
      const x = right - tabW / 2 - col * (tabW + tabGap);
      const y = tabsTop + tabH / 2 + row * (tabH + tabGap);
      tab.setPosition(x, y);
      tab.setSize(tabW, tabH);
    });
    const tabsBottom = tabsTop + rows * tabH + (rows - 1) * tabGap;

    // The option thumbnails and their names, right above the pager.
    const cellGap = 6;
    const cellW = (inner - cellGap * 2) / 3;
    const thumb = Math.min(88, cellW - 10);
    const cellH = thumb + 18;
    const cellsTop = pagerY - 22 - cellH;

    this.cells.forEach((cell, i) => {
      const x = right - cellW - i * (cellW + cellGap);
      const y = cellsTop;

      cell.gfx.clear();
      glass(cell.gfx, x, y, cellW, thumb, 12, {
        tint: PAL.glass,
        alpha: 0.72,
        lift: false
      });

      cell.photo.setPosition(x + cellW / 2, y + thumb / 2);
      cell.photo.setDisplaySize(thumb, thumb);

      const on = Boolean(cell.option && cell.option.id === this.look[this.currentPart().key]);
      cell.gfx.lineStyle(on ? 2 : 1, on ? PAL.gold : PAL.stroke, on ? 1 : 0.85);
      cell.gfx.strokeRoundedRect(x, y, cellW, thumb, 12);
      if (on) {
        const bx = x + cellW - 12;
        const by = y + 12;
        cell.gfx.fillStyle(PAL.gold, 1);
        cell.gfx.fillCircle(bx, by, 8);
        cell.check.setPosition(bx, by);
        cell.check.setTint(PAL.goldInk);
      }

      cell.name.setPosition(x + cellW / 2, y + thumb + 11);

      fitZone(cell.zone, x + cellW / 2, y + thumb / 2, cellW, thumb);
    });

    // The figure itself takes whatever is left between the tabs and the cells.
    const pvTop = tabsBottom + 8;
    const pvBottom = cellsTop - 8;
    const pvH = Math.max(96, pvBottom - pvTop);

    this.pvGfx.clear();
    glass(this.pvGfx, left, pvTop, inner, pvH, 18, {
      tint: PAL.glass,
      alpha: 0.82,
      lift: false
    });

    const glowR = Math.min(pvH * 0.42, inner * 0.42);
    for (let i = 3; i >= 1; i -= 1) {
      this.pvGfx.fillStyle(PAL.violet, 0.05);
      this.pvGfx.fillCircle(cx, pvTop + pvH / 2, (glowR * i) / 3);
    }

    this.pvFlash.setPosition(cx, pvTop + pvH / 2);
    this.pvFlash.setDisplaySize(inner * 0.9, pvH * 1.15);

    const figH = pvH - 12;
    this.photo.setPosition(cx, pvTop + pvH / 2);
    this.photo.setDisplaySize(figH / 2, figH);
    this.figScaleX = this.photo.scaleX;
    this.figScaleY = this.photo.scaleY;
  }
}