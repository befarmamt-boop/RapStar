// The charts: where tracks stand this week — the top hundred, what is
// trending, what caught fire, the genre boards, the artists on the way up
// and the albums people kept coming back to. Every board is ranked on what
// was actually played in the last few days, not on the pile of streams a
// track gathered in its whole life.

import { PAL } from '../game/palette.js';
import { GENRES, genreById } from '../game/data.js';
import { chartForBoard } from '../game/industry.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { glass } from '../ui/glass.js';
import { VirtualList } from '../ui/scroll.js';

const BOARDS = [
  { id: 'top', name: 'Top ۱۰۰ ترک' },
  { id: 'trending', name: 'ترک‌های ترند' },
  { id: 'viral', name: 'چارت ویروسی' },
  { id: 'genres', name: 'چارت ژانرها' },
  { id: 'rising', name: 'هنرمندان در حال اوج' },
  { id: 'albums', name: 'پرشنیده‌ترین آلبوم‌ها' }
];

const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'];
const ROWS = 12;

export class ChartsScene extends BaseScene {
  constructor() {
    super('Charts');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.board = BOARDS.some((b) => b.id === data?.board) ? data.board : 'top';
    this.genre = GENRES.some((g) => g.id === data?.genre) ? data.genre : 'trap';
    // A chart opened from an artist page comes back to that page.
    this.backArtist =
      data?.back === 'Artist'
        ? {
            id: typeof data?.artistId === 'string' ? data.artistId : null,
            app: data?.app ?? null,
            from: data?.from ?? 'Social',
            tab: data?.tab ?? null
          }
        : null;
    this.page = 0;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'چارت‌های موسیقی', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'بر اساس همین هفته، نه مجموع کل استریم', 10.5, PAL.inkDim).setOrigin(
      1,
      0.5
    );
    this.brand = label(this, 0, 0, '', 9, PAL.inkDim, '600').setOrigin(0, 0.5);
    this.brandFull = '';

    this.boardChips = BOARDS.map(
      (board) =>
        new Button(this, {
          text: board.name,
          style: 'ghost',
          size: 10,
          height: 30,
          radius: 9,
          onPress: () => this.pickBoard(board.id)
        })
    );

    this.genreChips = GENRES.map(
      (genre) =>
        new Button(this, {
          text: genre.name,
          style: 'ghost',
          size: 10,
          height: 26,
          radius: 8,
          onPress: () => this.pickGenre(genre.id)
        })
    );

    this.rows = [];
    for (let i = 0; i < ROWS; i += 1) {
      this.rows.push({
        gfx: this.add.graphics(),
        rank: label(this, 0, 0, '', 13, PAL.ink, '700').setOrigin(1, 0.5),
        move: label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        title: label(this, 0, 0, '', 12.5, PAL.ink, '700').setOrigin(1, 0.5),
        sub: label(this, 0, 0, '', 9.5, PAL.inkDim).setOrigin(1, 0.5),
        week: label(this, 0, 0, '', 11, PAL.inkDim, '700').setOrigin(0, 0.5),
        caption: label(this, 0, 0, 'این هفته', 8.5, PAL.inkFaint, '600').setOrigin(0, 0.5),
        mine: false,
        visible: false
      });
    }

    this.empty = label(this, 0, 0, '', 11, PAL.inkFaint).setOrigin(0.5).setAlign('center');

    // The board scrolls: only the rows on screen exist, and the next batch
    // loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.rows,
      rowH: 70,
      gap: 6,
      chunk: 14,
      key: () => `Charts|${this.board}|${this.board === 'genres' ? this.genre : ''}`,
      parts: (row) => [row.gfx, row.rank, row.move, row.title, row.sub, row.week, row.caption],
      bind: (row, entry) => this.bindRow(row, entry),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    KEYS.forEach((key, i) => {
      if (BOARDS[i]) this.input.keyboard.on(`keydown-${key}`, () => this.pickBoard(BOARDS[i].id));
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    if (this.backArtist) this.scene.start('Artist', this.backArtist);
    else this.scene.start('Studio');
  }

  pickBoard(id) {
    if (this.board === id) return;
    this.board = id;
    feel('tick');
    this.refresh();
  }

  pickGenre(id) {
    if (this.genre === id) return;
    this.genre = id;
    feel('tick');
    this.refresh();
  }

  entries() {
    const charts = game.charts;
    if (!charts) return [];
    if (this.board === 'genres') return charts.genres?.[this.genre] ?? [];
    return charts[this.board] ?? [];
  }

  refresh() {
    this.hud.refresh();

    const charts = game.charts;
    const entries = this.entries();

    this.boardChips.forEach((chip, i) => {
      chip.setStyleKey(BOARDS[i].id === this.board ? 'primary' : 'ghost');
    });

    const brand = chartForBoard(this.board);
    this.brandFull = brand ? `«${brand.name}»` : '';
    this.brand.setText(this.brandFull);
    this.brand.setColor(brand ? brand.color : PAL.inkDim);

    const genresOn = this.board === 'genres';
    this.genreChips.forEach((chip, i) => {
      chip.setVisible(genresOn);
      if (genresOn) chip.setStyleKey(GENRES[i].id === this.genre ? 'primary' : 'ghost');
    });

    this.empty.setVisible(entries.length === 0);
    this.empty.setText(
      !charts
        ? 'هنوز چارتی ساخته نشده.\n«هفته بعد» رو بزن تا اولین چارت بیاد.'
        : this.board === 'genres'
          ? `توی ژانر ${genreById(this.genre)?.name ?? ''} این هفته ترک داغی نبوده.`
          : 'این چارت این هفته خالیه.'
    );

    this.list.setItems(entries);
    this.layout(this.view);
  }

  bindRow(row, entry) {
    const charts = game.charts;
    row.entry = entry;
    row.mine = Boolean(entry?.mine);
    row.rank.setText(fa(entry.rank));
    row.title.setText(entry.title);
    row.title.full = entry.title;
    row.sub.setText(entry.sub ?? '');
    row.week.setText(faShort(entry.week));

    // The move since yesterday: new, up, down or the same.
    if (!charts || charts.first) {
      row.move.setText('—');
      row.move.setColor(PAL.inkFaint);
    } else if (entry.move === null || entry.move === undefined) {
      row.move.setText('جدید');
      row.move.setColor('#ffc94a');
    } else if (entry.move > 0) {
      row.move.setText(`▲${fa(entry.move)}`);
      row.move.setColor('#4fdc8b');
    } else if (entry.move < 0) {
      row.move.setText(`▼${fa(-entry.move)}`);
      row.move.setColor('#ff6b7a');
    } else {
      row.move.setText('—');
      row.move.setColor(PAL.inkFaint);
    }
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
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);
    this.sub.setFontSize(view.width < 340 ? 9 : 10.5);
    this.brand.setPosition(c.left, c.top + 40);
    this.brand.setFontSize(view.width < 340 ? 8 : 9);
    this.fit(this.brand, this.brandFull ?? '', Math.max(50, w * 0.4));

    // The six boards, three to a row.
    const gap = 6;
    const chipW = (w - gap * 2) / 3;
    const chipH = 30;
    const boardTop = c.top + 58;

    this.boardChips.forEach((chip, i) => {
      const row = Math.floor(i / 3);
      const col = i % 3;
      const x = c.right - chipW / 2 - col * (chipW + gap);
      const y = boardTop + row * (chipH + gap) + chipH / 2;
      chip.setPosition(x, y);
      chip.setSize(chipW, chipH);
      chip.text.setFontSize(chipW < 96 ? 8 : 9.5);
    });

    const boardsBottom = boardTop + chipH * 2 + gap;

    // The genre picker shows only for the genre boards.
    let listTop = boardsBottom + 8;
    if (this.board === 'genres') {
      const genreGap = 5;
      const genreW = (w - genreGap * 3) / 4;
      const genreH = 26;

      this.genreChips.forEach((chip, i) => {
        const row = Math.floor(i / 4);
        const col = i % 4;
        const x = c.right - genreW / 2 - col * (genreW + genreGap);
        const y = boardsBottom + 6 + row * (genreH + genreGap) + genreH / 2;
        chip.setPosition(x, y);
        chip.setSize(genreW, genreH);
        chip.text.setFontSize(genreW < 76 ? 8 : 9);
      });

      listTop = boardsBottom + 6 + genreH * 2 + genreGap + 8;
    }

    const listBottom = c.top + c.height - 8;
    this.empty.setPosition(cx, (listTop + listBottom) / 2);
    this.empty.setFontSize(view.width < 340 ? 10 : 11);

    const short = view.height < 640;
    this.list.configure({
      top: listTop,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH: short ? 62 : 76,
      gap: 6,
      active: true
    });
  }

  layoutRow(row, left, y, w, rowH) {
    const midY = y + rowH / 2;

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 14, {
      tint: PAL.glass,
      alpha: 0.82,
      edge: row.mine ? 0xffc94a : PAL.stroke,
      edgeAlpha: row.mine ? 0.85 : 0.5,
      glow: row.mine ? PAL.gold : 0,
      glowAlpha: 0.14
    });
    if (row.mine) {
      row.gfx.fillStyle(0xffc94a, 0.06);
      row.gfx.fillRoundedRect(left, y, w, rowH, 14);
    }

    const rankX = left + w - 16;
    row.rank.setPosition(rankX, midY - 10);
    row.move.setPosition(rankX, midY + 10);

    const textRight = left + w - 54;
    row.title.setPosition(textRight, midY - 9);
    row.sub.setPosition(textRight, midY + 9);
    row.title.setFontSize(rowH < 54 ? 11.5 : 12.5);
    this.fit(row.title, row.title.full ?? row.title.text, Math.max(60, textRight - left - 86));
    this.fit(row.sub, row.sub.text, Math.max(60, textRight - left - 86));

    row.week.setPosition(left + 12, midY - 9);
    row.caption.setPosition(left + 12, midY + 9);
  }

  /// Cuts a long title down with an ellipsis so it never runs into the week
  /// count on the other side.
  fit(textObj, full, maxW) {
    textObj.setText(full);
    if (textObj.width <= maxW) return;
    let short = full;
    while (short.length > 4 && textObj.width > maxW) {
      short = short.slice(0, -2);
      textObj.setText(`${short}…`);
    }
  }
}
