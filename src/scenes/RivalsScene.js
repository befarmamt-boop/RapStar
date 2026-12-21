// The rivals: the other artists of the music world, drawn with the faces they
// were given and living by the same rules as the player. Each shows where
// they stand and what they put out last; below them, the news the scene has
// written.

import { PAL } from '../game/palette.js';
import { genreById } from '../game/data.js';
import { labelFor } from '../game/industry.js';
import { game } from '../game/session.js';
import { stageById } from '../game/engine/performance.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { glass } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createHoverLayer, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const NEWS_LINES = 4;

export class RivalsScene extends BaseScene {
  constructor() {
    super('Rivals');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'رقیب‌ها', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(
      this,
      0,
      0,
      'این هنرمندها با همون قانون‌های تو زندگی می‌کنن.',
      10.5,
      PAL.inkDim
    ).setOrigin(1, 0.5);

    this.rows = (game.rivals ?? []).map((rival, i) => {
      const row = {
        rival,
        gfx: this.add.graphics(),
        portrait: createPortrait(this, `rival-face-${i}`, 160, 160),
        photo: this.add.image(0, 0, `rival-face-${i}`),
        name: label(this, 0, 0, '', 14, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5),
        track: label(this, 0, 0, '', 9.5, PAL.inkFaint).setOrigin(1, 0.5),
        labelTag: label(this, 0, 0, '', 8.5, PAL.inkDim, '600').setOrigin(0, 0.5),
        labelFull: '',
        stage: label(this, 0, 0, '', 10.5, '#ffc94a', '700').setOrigin(0, 0.5),
        chart: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
        genreColor: 0xffc94a
      };
      row.portrait.show(rival.gender, rival.look, 'bust');
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.open(row);
      });
      return row;
    });

    this.newsTitle = label(this, 0, 0, 'خبرهای رقبا', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.newsLines = [];
    for (let i = 0; i < NEWS_LINES; i += 1) {
      this.newsLines.push(label(this, 0, 0, '', 9.5, PAL.inkDim).setOrigin(1, 0.5));
    }

    // The artist cards run sideways like a row of covers: a swipe, a
    // sideways wheel or the left and right keys moves between them.
    this.strip = new VirtualList(this, {
      pool: this.rows,
      axis: 'x',
      priority: 2,
      rowH: 260,
      gap: 14,
      chunk: 6,
      key: () => 'Rivals',
      parts: (row) => [
        row.gfx,
        row.photo,
        row.name,
        row.meta,
        row.track,
        row.labelTag,
        row.stage,
        row.chart,
        row.zone
      ],
      bind: (row, rival, index) => this.bindRow(row, rival, index),
      layoutRow: (row, x, y, itemW, span) => this.layoutRow(row, x, y, itemW, span)
    });

    this.emptyState = createEmptyState(this, { icon: 'users' });
    this.emptyState.set('هنوز رقیبی توی دنیای موسیقی نیست.', '«هفته بعد» رو بزن تا هنرمندان تازه بیان.');
    this.hover = createHoverLayer(this);
    this.rows.forEach((row) =>
      this.hover.attach(row.zone, () => row.rect, () => row.genreColor || PAL.violetHi)
    );

    beginLoad(this, {
      kind: 'cards',
      rowH: 232,
      ms: 420,
      reveal: () =>
        fadeIn(
          this,
          [
            this.heading,
            this.sub,
            this.newsTitle,
            ...this.newsLines,
            this.emptyState.container,
            ...revealParts(this.rows, (row) => this.strip.rowParts(row))
          ],
          { duration: 300, gap: 14 }
        )
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Social');
  }

  /// The rival's artist page, the way it is laid out in the music apps.
  open(row) {
    if (this.leaving || !row?.rival) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Artist', { id: row.rival.id, app: 'spotify', from: 'Rivals' });
  }

  bindRow(row, rival, index) {
    const genre = genreById(rival.genre);
    const latest = rival.tracks[0] ?? null;
    row.rival = rival;
    row.genreColor = genre ? genre.color : 0xffc94a;
    row.photo.setTexture(`rival-face-${index}`);

    row.name.setText(rival.name);
    row.name.full = rival.name;
    row.meta.setText(
      `${genre ? genre.name : 'بدون ژانر'} · ${faShort(rival.followers)} طرفدار · شهرت ${faShort(rival.fame)}`
    );
    row.meta.full = row.meta.text;
    row.labelFull = `لیبل «${labelFor(rival).name}»`;
    row.labelTag.setText(row.labelFull);

    if (latest) {
      const stage = stageById(latest.stage);
      row.track.setText(`«${latest.title}» · ${faShort(latest.streams)} استریم`);
      row.track.full = row.track.text;
      row.stage.setText(stage.name);
      row.stage.setColor(`#${stage.color.toString(16).padStart(6, '0')}`);
      row.chart.setText(latest.chart ? `رتبه ${fa(latest.chart)} در چارت` : '');
    } else {
      row.track.setText('هنوز ترکی منتشر نکرده');
      row.track.full = row.track.text;
      row.stage.setText('');
      row.chart.setText('');
    }
  }

  refresh() {
    this.hud.refresh();

    // The latest lines the scene has written.
    const news = [];
    for (const rival of game.rivals ?? []) {
      for (const item of rival.news ?? []) news.push(item);
    }
    news.sort((a, b) => (b.day ?? 0) - (a.day ?? 0));

    this.newsLines.forEach((line, i) => {
      const item = news[i] ?? null;
      line.setVisible(Boolean(item));
      if (!item) return;
      line.setColor(item.color ?? PAL.inkDim);
      this.newsRaw = this.newsRaw ?? [];
      this.newsRaw[i] = item.text;
    });

    this.strip.setItems(game.rivals ?? []);
    this.emptyState.setVisible((game.rivals ?? []).length === 0);
    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const w = c.right - c.left;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);
    this.sub.setFontSize(view.width < 340 ? 9 : 10.5);

    const newsH = 20 + NEWS_LINES * 19;
    const newsTop = c.top + c.height - newsH;
    this.newsTitle.setPosition(c.right, newsTop + 10);
    const maxW = w - 24;
    this.newsLines.forEach((line, i) => {
      line.setPosition(c.right - 12, newsTop + 30 + i * 19);
      line.setFontSize(view.width < 340 ? 8.5 : 9.5);
      if (line.visible) this.fit(line, this.newsRaw?.[i] ?? '', maxW);
    });

    const stripTop = c.top + 62;
    const stripBottom = newsTop - 12;
    const cardW = Math.max(200, Math.min(320, w - 44));
    this.hover.clear();
    if ((game.rivals ?? []).length === 0) {
      this.emptyState.place((c.left + c.right) / 2, (stripTop + stripBottom) / 2 + 14, w - 40);
    }
    if (this.skeleton) {
      this.skeleton.place(
        { left: c.left, right: c.right, top: stripTop, bottom: stripBottom },
        { kind: 'cards', rowH: Math.min(232, stripBottom - stripTop - 8) }
      );
    }
    this.strip.configure({
      top: stripTop,
      bottom: stripBottom,
      left: c.left,
      right: c.right,
      rowH: cardW,
      gap: 14,
      active: true
    });
  }

  layoutRow(row, x, y, itemW, span) {
    const cardW = itemW;
    const cardH = Math.max(220, span - 14);
    const left = x - cardW / 2;
    row.rect = { left, top: y - cardH / 2, width: cardW, height: cardH, radius: 18 };
    const top = y - cardH / 2;
    const cx = x;

    row.gfx.clear();
    glass(row.gfx, left, top, cardW, cardH, 18, {
      tint: PAL.glass,
      alpha: 0.86,
      edge: row.genreColor,
      edgeAlpha: 0.5,
      glow: row.genreColor,
      glowAlpha: 0.12,
      lift: false
    });
    row.gfx.fillStyle(row.genreColor, 0.85);
    row.gfx.fillRoundedRect(left + 12, top + 8, cardW - 24, 3, 1.5);

    const face = Math.min(cardW * 0.46, cardH * 0.36, 120);
    const faceY = top + 18 + face / 2;
    row.photo.setDisplaySize(face, face);
    row.photo.setPosition(cx, faceY);

    const baseY = faceY + face / 2 + 18;
    row.name.setOrigin(0.5, 0.5);
    row.meta.setOrigin(0.5, 0.5);
    row.track.setOrigin(0.5, 0.5);
    row.name.setPosition(cx, baseY);
    row.name.setFontSize(cardW < 260 ? 13 : 15);
    this.fit(row.name, row.name.full ?? row.name.text, cardW - 28);

    row.meta.setPosition(cx, baseY + 20);
    row.meta.setFontSize(cardW < 260 ? 8.5 : 9.5);
    this.fit(row.meta, row.meta.full ?? row.meta.text, cardW - 28);

    row.track.setPosition(cx, baseY + 40);
    row.track.setFontSize(cardW < 260 ? 8.5 : 9.5);
    this.fit(row.track, row.track.full ?? row.track.text, cardW - 28);

    row.labelTag.setOrigin(0.5, 0.5);
    row.labelTag.setPosition(cx, Math.min(top + cardH - 52, baseY + 60));
    row.labelTag.setFontSize(cardW < 260 ? 8 : 8.5);
    this.fit(row.labelTag, row.labelFull, cardW - 28);

    row.stage.setOrigin(1, 0.5);
    row.chart.setOrigin(0, 0.5);
    row.stage.setPosition(left + cardW - 14, top + cardH - 22);
    row.chart.setPosition(left + 14, top + cardH - 22);
    row.stage.setFontSize(cardW < 260 ? 9 : 10.5);
    row.chart.setFontSize(cardW < 260 ? 8.5 : 9.5);
    this.fit(row.chart, row.chart.text, cardW * 0.5);
    fitZone(row.zone, x, top + cardH / 2, cardW, cardH);
  }

  /// Cuts a news line down with an ellipsis so it stays inside the panel.
  fit(textObj, full, maxW) {
    textObj.setText(full);
    if (textObj.width <= maxW) return;
    let short = full;
    while (short.length > 6 && textObj.width > maxW) {
      short = short.slice(0, -2);
      textObj.setText(`${short}…`);
    }
  }
}
