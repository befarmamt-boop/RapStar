// The dashboard: who the artist is, what the career looks like today, and what
// the music world is saying. This is also the screen the day is moved on from.
//
// It is set as a page rather than a stack of boxes: the artist on a hero panel
// with their own light behind them, two figures under it, the news as a column
// of lines separated by hairlines rather than a pile of cards, and one loud
// action at the foot. The numbers under the hero come in one after another
// when the screen opens, and a day's move sends a wash of violet light up
// through the panel.

import { PAL, HEX } from '../game/palette.js';
import { game } from '../game/session.js';
import { genreById, rankProgress } from '../game/data.js';
import { GENDERS } from '../game/creator.js';
import { newsFor } from '../game/news.js';
import { faDateShort } from '../game/calendar.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { createPortrait } from '../ui/character.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { fitZone } from '../ui/zone.js';
import { glass, bar, hairline } from '../ui/glass.js';
import { fadeIn, kick } from '../ui/motion.js';

const MAX_NEWS = 4;

export class HomeScene extends BaseScene {
  constructor() {
    super('Home');
  }

  create() {
    this.mountChrome({ nav: 'Home' });
    this.mounted = true;
    this.leaving = false;

    this.cardGfx = this.add.graphics();
    this.heroGlow = this.add
      .image(0, 0, 'light-soft')
      .setTint(PAL.violet)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.2);
    this.portrait = createPortrait(this, 'home-portrait', 420, 420);
    this.photo = this.add.image(0, 0, 'home-portrait');
    this.photoRing = this.add.graphics();

    this.nameText = label(this, 0, 0, '', 22, PAL.ink, '700').setOrigin(1, 0.5);
    this.genreText = label(this, 0, 0, '', 10, HEX.violet, '600').setOrigin(1, 0.5);
    this.rankText = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.progressCaption = label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5);
    this.progressGfx = this.add.graphics();

    // The hero panel opens the six meters behind the rank.
    this.fameArrow = this.add
      .image(0, 0, 'icon-chevron-left')
      .setDisplaySize(11, 11)
      .setTint(PAL.violetHi)
      .setAlpha(0.9);
    this.fameHint = label(this, 0, 0, 'شهرت', 9.5, HEX.violet, '700').setOrigin(0, 0.5);
    this.cardZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.cardZone.on('pointerup', () => this.openFame());

    this.statRows = [
      { key: 'درآمد', icon: 'wallet', color: PAL.gold },
      { key: 'استریم', icon: 'trending-up', color: PAL.sky }
    ].map((row) => ({
      ...row,
      gfx: this.add.graphics(),
      iconImg: this.add.image(0, 0, `icon-${row.icon}`).setDisplaySize(14, 14),
      caption: label(this, 0, 0, row.key, 9.5, PAL.inkFaint).setOrigin(0, 0.5),
      value: label(this, 0, 0, '۰', 17, PAL.ink, '700').setOrigin(0, 0.5)
    }));

    this.newsTitle = label(this, 0, 0, 'دنیای موسیقی', 11, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.newsRule = this.add.graphics();
    this.newsCards = [];
    for (let i = 0; i < MAX_NEWS; i += 1) {
      const zone = this.add.zone(0, 0, 10, 10).setOrigin(0.5);
      zone.setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => this.go('Social'));
      this.newsCards.push({
        zone,
        gfx: this.add.graphics(),
        outlet: label(this, 0, 0, '', 9, HEX.violet, '700').setOrigin(1, 0.5),
        headline: label(this, 0, 0, '', 10.5, PAL.ink, '500').setOrigin(1, 0.5),
        time: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5)
      });
    }

    this.nextDay = new Button(this, {
      text: 'هفته بعد',
      icon: 'chevrons-left',
      style: 'primary',
      size: 16,
      height: 50,
      radius: 25,
      onPress: () => this.advanceWeek()
    });

    this.statsBtn = new Button(this, {
      icon: 'trophy',
      style: 'ghost',
      size: 12,
      height: 50,
      radius: 25,
      onPress: () => this.openStats()
    });

    this.input.keyboard.on('keydown-SPACE', () => this.advanceWeek());
    this.input.keyboard.on('keydown-ENTER', () => this.advanceWeek());
    this.input.keyboard.on('keydown-F', () => this.openFame());
    this.input.keyboard.on('keydown-S', () => this.openStats());

    this.applyView(this.scale.gameSize);
    this.intro();
  }

  /// The hero, then the figures, then the news: the screen assembles downward.
  intro() {
    fadeIn(this, [this.nameText, this.genreText, this.rankText, this.progressCaption], {
      duration: 340,
      gap: 42,
      rise: 8
    });
    this.photo.setAlpha(0);
    this.tweens.add({ targets: this.photo, alpha: 1, duration: 620, delay: 120, ease: 'Sine.easeOut' });
    fadeIn(this, [this.photoRing, this.newsTitle], { duration: 400, delay: 220 });
    fadeIn(
      this,
      this.newsCards.flatMap((card) => [card.outlet, card.headline, card.time]),
      { duration: 300, gap: 26, start: 240, rise: 6 }
    );
  }

  openFame() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Fame');
  }

  openStats() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Stats');
  }

  advanceWeek() {
    if (this.leaving) return;
    // The week passes a day at a time, then its summary opens.
    game.nextWeek();
    this.leaving = true;
    feel('day');
    click(1.3);
    this.scene.start('Week');
  }

  refresh() {
    // A resize can arrive while the screen is shutting down, after its
    // children are gone; nothing here may run then.
    if (this.__dead) return;
    this.hud.refresh();
    this.nextDay.setText(`هفته بعد · ${faDateShort(game.day + 7)}`);

    const genre = genreById(game.genre);
    const gender = GENDERS.find((g) => g.id === game.gender) ?? GENDERS[0];

    this.portrait.show(game.gender, game.look, 'bust');

    this.nameText.setText(game.name || 'بی‌نام');
    this.genreText.setText(`${genre ? genre.name : 'بدون ژانر'} · ${gender.name}`);
    this.rankText.setText(game.rank);

    const progress = rankProgress(game.fame);
    this.progressCaption.setText(
      progress.next
        ? `تا «${progress.next}» · ${fa(Math.round(progress.progress * 100))}٪`
        : 'به بالاترین درجه رسیدی'
    );
    this.progressWidth = progress.progress;

    const values = [faShort(game.money), faShort(game.totalStreams)];
    this.statRows.forEach((row, i) => {
      row.value.setText(values[i]);
      row.iconImg.setTint(row.color);
    });

    const items = newsFor(game, Math.max(1, this.newsCount ?? 2));
    this.newsCards.forEach((card, i) => {
      const item = items[i] ?? null;
      card.item = item;
      card.visible = Boolean(item);
      card.gfx.setVisible(card.visible);
      card.outlet.setVisible(card.visible);
      card.headline.setVisible(card.visible);
      card.time.setVisible(card.visible);
      card.zone.input.enabled = card.visible;
      if (!item) return;

      card.outlet.setText(item.outlet);
      card.outlet.setColor(item.color);
      card.headline.setText(item.title);
      card.time.setText(item.time);
    });

    this.paintStatTiles();
    this.paintNews();
  }

  paintStatTiles() {
    this.statRows.forEach((row) => {
      if (!row.gfx || row.w === undefined) return;
      row.gfx.clear();
      glass(row.gfx, row.x, row.y, row.w, row.h, 16, {
        tint: PAL.glass,
        alpha: 0.6,
        edge: PAL.glassEdge,
        edgeAlpha: 0.14,
        lift: false
      });
      row.gfx.fillStyle(row.color, 0.16);
      row.gfx.fillCircle(row.x + row.w - 22, row.y + 18, 9);
      row.iconImg.setPosition(row.x + row.w - 22, row.y + 18);
    });
  }

  paintNews() {
    this.newsCards.forEach((card) => {
      if (!card.gfx || card.w === undefined) return;
      card.gfx.clear();
      if (!card.visible) return;
      // A hairline between items rather than a box around each one.
      card.gfx.fillStyle(card.item?.color ? Number.parseInt(card.item.color.replace('#', ''), 16) : PAL.violet, 0.8);
      card.gfx.fillRoundedRect(card.x, card.y + 6, 2.5, card.h - 12, 1.25);
    });
  }

  layout(view) {
    if (!this.mounted) return;
    const c = this.contentSize(view);
    const { width, height } = view;

    this.width = width;
    this.zoom = view.zoom;
    this.backdrop.layout(width, height);
    this.hud.layout(width);
    this.nav.layout(view);

    const top = c.top;
    const bottom = c.top + c.height;

    // The action at the foot: the day, with the career's record beside it.
    const ndH = 50;
    const ndY = bottom - 8 - ndH / 2;
    const ndGap = 8;
    const statsW = Math.min(60, (c.right - c.left) * 0.18);
    const ndW = c.right - c.left - statsW - ndGap;
    this.nextDay.setPosition(c.right - ndW / 2, ndY);
    this.nextDay.setSize(ndW, ndH);
    this.statsBtn.setPosition(c.left + statsW / 2, ndY);
    this.statsBtn.setSize(statsW, ndH);

    // The hero panel: the figure on the right inside its ring, who they are on
    // the left, the ladder underneath.
    const cardY = top + 2;
    const cardH = Math.max(120, Math.min(196, c.height * 0.29));
    const imgH = cardH - 26;
    const imgX = c.right - 12 - imgH / 2;
    const imgY = cardY + cardH / 2 - 6;
    const imgR = imgH / 2 + 4;

    this.cardGfx.clear();
    glass(this.cardGfx, c.left, cardY, c.right - c.left, cardH, 22, {
      tint: PAL.glass,
      alpha: 0.66,
      edge: PAL.violetHi,
      edgeAlpha: 0.2,
      glow: PAL.violetDeep,
      glowAlpha: 0.16
    });

    this.heroGlow.setPosition(imgX, imgY);
    this.heroGlow.setDisplaySize(imgH * 2.4, imgH * 2.4);

    // The ring the portrait sits in: two hairlines with a lit arc, so the
    // figure stands in something rather than floating.
    this.photoRing.clear();
    this.photoRing.lineStyle(1.4, PAL.violetHi, 0.34);
    this.photoRing.strokeCircle(imgX, imgY, imgR);
    this.photoRing.lineStyle(1, PAL.glassHi, 0.1);
    this.photoRing.strokeCircle(imgX, imgY, imgR + 3);
    this.photoRing.lineStyle(2.4, PAL.violet, 0.7);
    this.photoRing.beginPath();
    this.photoRing.arc(imgX, imgY, imgR, -0.5, 1.05, false);
    this.photoRing.strokePath();

    this.photo.setPosition(imgX, imgY);
    this.photo.setDisplaySize(imgH, imgH);

    const textRight = c.right - imgH - 26;
    this.nameText.setPosition(textRight, cardY + 26);
    this.genreText.setPosition(textRight, cardY + 48);
    this.rankText.setPosition(textRight, cardY + 64);

    // The ladder to the next rank, as a narrow bar under the name.
    const barW = Math.min(150, Math.max(60, textRight - c.left - 18));
    const barX = textRight - barW;
    const barY = cardY + cardH - 30;
    this.progressGfx.clear();
    bar(this.progressGfx, barX, barY, barW, 4, this.progressWidth ?? 0, PAL.violetHi, PAL.panelDeep);
    this.progressCaption.setPosition(textRight, barY + 15);

    fitZone(this.cardZone, (c.left + c.right) / 2, cardY + cardH / 2, c.right - c.left, cardH);
    this.fameArrow.setPosition(c.left + 18, cardY + cardH - 12);
    this.fameHint.setPosition(c.left + 26, cardY + cardH - 12);

    // The two figures.
    const statsTop = cardY + cardH + 9;
    const statGap = 9;
    const statW = (c.right - c.left - statGap) / 2;
    const statH = 48;
    this.stats = this.statRows;
    this.statRows.forEach((row, i) => {
      const x = c.right - statW - i * (statW + statGap);
      row.x = x;
      row.y = statsTop;
      row.w = statW;
      row.h = statH;
      row.iconImg.setPosition(x + statW - 22, statsTop + 18);
      row.caption.setPosition(x + 13, statsTop + 15);
      row.value.setPosition(x + 13, statsTop + 33);
    });
    this.paintStatTiles();

    // The news: a heading with a rule, then items on hairlines.
    const newsTitleY = statsTop + statH + 18;
    this.newsTitle.setPosition(c.right, newsTitleY);

    this.newsRule.clear();
    hairline(this.newsRule, c.left, c.right, newsTitleY + 11, PAL.glassEdge, 0.12);

    const newsTop = newsTitleY + 20;
    const newsBottom = ndY - ndH / 2 - 10;
    const region = Math.max(0, newsBottom - newsTop);
    const itemH = Math.max(38, Math.min(56, (region - 4 * (MAX_NEWS - 1)) / MAX_NEWS));
    const count = Math.max(1, Math.min(MAX_NEWS, Math.floor((region + 4) / (itemH + 4))));
    this.newsCount = count;

    this.newsCards.forEach((card, i) => {
      const h = itemH;
      const y = newsTop + i * (h + 4);
      const x = c.left;
      const w = c.right - c.left;
      card.y = y;
      card.h = h;
      card.w = w;
      card.x = x;

      fitZone(card.zone, x + w / 2, y + h / 2, w, h);
      card.zone.setDepth(1);

      card.outlet.setPosition(c.right - 10, y + 11);
      card.time.setPosition(c.left + 12, y + 11);
      card.headline.setPosition(c.right - 10, y + 28);
      card.headline.setWordWrapWidth(Math.max(80, w - 24));
      card.headline.setFontSize(h >= 50 ? 10.5 : 10);
    });
    this.paintNews();

    this.refresh();
  }
}
