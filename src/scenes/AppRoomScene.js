// The rest of the apps: Apple Music, Audiomack and Deezer are music rooms,
// Bandcamp is a store, and TikTok, Instagram and X are social rooms. Each one
// keeps its own colour, its own shape of header and its own words for its
// numbers — a listening list for the music rooms, clips for the social ones
// and a discography with prices for the store — all reading the figures the
// platform's own account lives on: streams, views, sales, monthly listeners,
// followers and income, each separate and each in its own name.

import { PAL } from '../game/palette.js';
import { platformById, METRIC_NAMES } from '../game/data.js';
import { game } from '../game/session.js';
import { tracksOn, trackColor, notifications } from '../game/appdata.js';
import { isMusicApp } from '../game/artistdata.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { tileArt, makeTabs, makePill } from '../ui/appkit.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createErrorRow, createHoverLayer, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const TAB_NAMES = {
  stream: ['گوش بده', 'هنرمند', 'آمار', 'اعلان‌ها'],
  social: ['خانه', 'پیج', 'آمار', 'اعلان‌ها'],
  store: ['فروشگاه', 'برچسب', 'آمار', 'اعلان‌ها']
};

const LIST_TITLES = {
  stream: 'پرشنیده‌های این حساب',
  social: 'ویدیوها و کلیپ‌ها',
  store: 'دیسکوگرافی'
};

export class AppRoomScene extends BaseScene {
  constructor() {
    super('AppRoom');
  }

  create(data) {
    const app = platformById(data?.id);
    if (!app) {
      // A room opened for an app that is not there answers with a clear error
      // row and its back button rather than dropping the player out.
      this.missing = true;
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
      this.errorRow = createErrorRow(this, { action: 'بازگشت', onAction: () => this.backPress() });
      this.errorRow.set('این برنامه پیدا نشد.', 'برگرد به شبکه‌های اجتماعی و از نو انتخابش کن.');
      this.applyView(this.scale.gameSize);
      return;
    }
    this.missing = false;
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.app = app;
    this.kind = app.kind;
    this.music = isMusicApp(app);
    this.accent = `#${app.color.toString(16).padStart(6, '0')}`;
    this.tab = ['home', 'profile', 'stats', 'news'].includes(data?.tab) ? data.tab : 'home';
    this.page = 0;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });
    this.headGfx = this.add.graphics();
    this.brandIcon = this.add.image(0, 0, `icon-${app.icon}`).setDisplaySize(18, 18).setTint(app.color);
    this.brand = label(this, 0, 0, app.name, 17, PAL.ink, '800').setOrigin(1, 0.5);
    this.publish = makePill(this, {
      fill: app.color,
      ink: '#0a0a0c',
      icon: 'plus',
      text: this.kind === 'social' ? 'پست جدید' : 'ترک جدید',
      size: 10,
      onPress: () => this.publishPress()
    });
    // The door into the platform's discovery page, on the music rooms only.
    this.discoverBtn = new Button(this, {
      text: 'کشف',
      icon: 'search',
      style: 'ghost',
      size: 10,
      height: 28,
      radius: 10,
      onPress: () => this.openDiscover()
    });
    this.bellGfx = this.add.graphics();
    this.bellIcon = this.add.image(0, 0, 'icon-bell').setDisplaySize(17, 17).setTint(PAL.ink);
    this.bellZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.bellZone.on('pointerup', () => this.setTab('news'));
    this.bellCount = label(this, 0, 0, '۰', 8, '#0a0a0c', '800').setOrigin(0.5);

    const names = TAB_NAMES[this.kind] ?? TAB_NAMES.stream;
    this.tabs = makeTabs(
      this,
      ['home', 'profile', 'stats', 'news'].map((id, i) => ({
        id,
        name: names[i],
        pick: (tabId) => this.setTab(tabId)
      })),
      {
        activeFill: app.color,
        activeInk: '#0a0a0c',
        ink: '#9a9aa4',
        height: 28,
        pill: this.kind !== 'social'
      }
    );

    // ---- home: the platform's headline figures and its list.
    this.greet = label(this, 0, 0, '', 19, PAL.ink, '800').setOrigin(1, 0.5);
    this.greetSub = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.cells = [0, 1, 2].map(() => ({
      gfx: this.add.graphics(),
      caption: label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0.5),
      value: label(this, 0, 0, '۰', 17, this.accent, '800').setOrigin(0.5),
      row: null
    }));
    this.listTitle = label(this, 0, 0, LIST_TITLES[this.kind] ?? '', 12, PAL.ink, '700').setOrigin(1, 0.5);
    this.rows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(() => ({
      gfx: this.add.graphics(),
      tile: this.add.graphics(),
      rank: label(this, 0, 0, '', 11, PAL.inkFaint, '700').setOrigin(1, 0.5),
      title: label(this, 0, 0, '', 11.5, PAL.ink, '600').setOrigin(1, 0.5),
      meta: label(this, 0, 0, '', 9, PAL.inkFaint, '500').setOrigin(1, 0.5),
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
      track: null
    }));
    this.rows.forEach((row) =>
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.openTrack(row.track);
      })
    );
    this.empty = createEmptyState(this, {
      icon: app.kind === 'store' ? 'library-big' : app.kind === 'social' ? 'inbox' : 'list-music',
      color: app.color
    });
    this.homeList = new VirtualList(this, {
      pool: this.rows,
      rowH: 46,
      gap: 4,
      chunk: 10,
      key: () => `AppRoom|home|${this.app.id}`,
      parts: (row) => [row.gfx, row.tile, row.rank, row.title, row.meta, row.zone],
      bind: (row, track, index) => this.bindHomeRow(row, track, index),
      layoutRow: (row, left, y, w, rowH) => this.layoutHomeRow(row, left, y, w, rowH)
    });

    // ---- profile: who the account belongs to.
    this.face = createPortrait(this, `${app.id}-face`, 300, 300);
    this.faceImg = this.add.image(0, 0, `${app.id}-face`);
    this.faceRing = this.add.graphics();
    this.proName = label(this, 0, 0, '', 19, PAL.ink, '800').setOrigin(0.5);
    this.proSub = label(this, 0, 0, '', 10.5, this.accent, '700').setOrigin(0.5);
    this.proLines = [0, 1, 2].map(() => label(this, 0, 0, '', 10.5, PAL.inkDim, '600').setOrigin(0.5));
    // The door into the artist's own page in the music rooms.
    this.artistBtn = new Button(this, {
      text: 'صفحه‌ی هنرمند',
      icon: 'user',
      style: 'ghost',
      size: 10,
      height: 30,
      radius: 10,
      onPress: () => this.openArtist()
    });

    // ---- stats: the platform's own figures, each in its own name.
    this.statCards = [0, 1, 2, 3].map(() => ({
      gfx: this.add.graphics(),
      caption: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
      value: label(this, 0, 0, '۰', 18, this.accent, '800').setOrigin(1, 0.5)
    }));
    this.moneyCaption = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.moneyNote = label(this, 0, 0, '', 9, PAL.inkFaint, '500').setOrigin(0, 0.5);

    // ---- news: the inbox.
    this.newsCaption = label(this, 0, 0, '', 14, PAL.ink, '700').setOrigin(1, 0.5);
    this.newsRows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => ({
      gfx: this.add.graphics(),
      icon: this.add.image(0, 0, 'icon-bell').setDisplaySize(11, 11),
      title: label(this, 0, 0, '', 11.5, PAL.ink, '600').setOrigin(1, 0.5),
      note: label(this, 0, 0, '', 9.5, PAL.inkDim, '500').setOrigin(1, 0.5),
      day: label(this, 0, 0, '', 8.5, PAL.inkFaint, '500').setOrigin(0, 0.5)
    }));
    this.newsList = new VirtualList(this, {
      pool: this.newsRows,
      rowH: 72,
      gap: 6,
      chunk: 10,
      key: () => `AppRoom|news|${this.app.id}`,
      parts: (row) => [row.gfx, row.icon, row.title, row.note, row.day],
      bind: (row, item) => this.bindNews(row, item),
      layoutRow: (row, left, y, w, rowH) => this.layoutNews(row, left, y, w, rowH)
    });

    // The hover light on every row and the loading skeleton the room opens
    // on, in the app's own colour over the game's glass.
    this.hover = createHoverLayer(this);
    this.rows.forEach((row) =>
      this.hover.attach(row.zone, () => row.rect, () => (row.track ? trackColor(game, row.track) : this.app.color))
    );

    beginLoad(this, {
      kind: 'rows',
      rowH: 46,
      ms: 420,
      reveal: () =>
        fadeIn(
          this,
          [
            this.greet,
            this.greetSub,
            this.listTitle,
            this.faceImg,
            this.proName,
            this.proSub,
            this.empty.container,
            ...revealParts(this.rows, (row) => this.homeList.rowParts(row)),
            ...revealParts(this.newsRows, (row) => this.newsList.rowParts(row))
          ],
          { duration: 300, gap: 12 }
        )
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-K', () => this.openDiscover());
    this.input.keyboard.on('keydown-ONE', () => this.setTab('home'));
    this.input.keyboard.on('keydown-TWO', () => this.setTab('profile'));
    this.input.keyboard.on('keydown-THREE', () => this.setTab('stats'));
    this.input.keyboard.on('keydown-FOUR', () => this.setTab('news'));

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Social');
  }

  publishPress() {
    if (this.leaving) return;
    this.go(this.kind === 'social' ? 'Feed' : 'Studio');
  }

  setTab(id) {
    if (this.leaving || this.tab === id) return;
    this.tab = id;
    this.page = 0;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  openTrack(track) {
    if (this.leaving || !track) return;
    feel('pick');
    this.go('Track', { id: track.id });
  }

  openArtist() {
    if (this.leaving || !this.music) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Artist', {
      id: 'p',
      app: this.app.id,
      from: 'AppRoom',
      tab: 'profile'
    });
  }

  openDiscover() {
    if (this.leaving || !this.music) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Discover', { app: this.app.id });
  }

  bindHomeRow(row, track, index) {
    row.track = track;
    row.rank.setText(fa(index + 1));
    row.title.full = track.title;
    row.title.setText(row.title.full);
    if (this.kind === 'store') {
      row.meta.full = `${fa(this.app.perStream)} پول · ${faShort(track.saves ?? 0)} حامی`;
    } else if (this.kind === 'social') {
      row.meta.full = `${faShort(track.shares ?? 0)} اشتراک · ${faShort(track.streams)} استریم`;
    } else {
      row.meta.full = `${faShort(track.streams)} استریم · کیفیت ${fa(track.quality)}`;
    }
    row.meta.setText(row.meta.full);
  }

  layoutHomeRow(row, left, y, w, rowH) {
    const midY = y + rowH / 2;
    row.rect = { left, top: y, width: w, height: rowH, radius: 12 };
    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 12, {
      tint: PAL.glass,
      alpha: 0.62,
      edge: PAL.glassEdge,
      edgeAlpha: 0.22,
      lift: false,
      sheen: false
    });
    row.tile.setPosition(left + w - 12 - 16, midY);
    row.tile.clear();
    tileArt(row.tile, -16, -16, 32, trackColor(game, row.track), 8);
    row.rank.setPosition(left + w - 52, midY);
    row.title.setPosition(left + w - 68, midY - 8);
    row.meta.setPosition(left + w - 68, midY + 9);
    this.fit(row.title, row.title.full ?? row.title.text, w - 96);
    this.fit(row.meta, row.meta.full ?? row.meta.text, w - 96);
    fitZone(row.zone, left + w / 2, midY, w, rowH);
  }

  bindNews(row, item) {
    row.item = item;
    row.icon.setTexture(`icon-${item.icon}`);
    row.icon.setTint(Number.parseInt(item.color.replace('#', ''), 16));
    row.title.full = item.title;
    row.title.setText(item.title);
    row.note.full = item.note;
    row.note.setText(item.note);
    row.day.setText(`روز ${fa(item.day)}`);
  }

  layoutNews(row, left, y, w, rowH) {
    const cy = y + rowH / 2;
    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 14, {
      tint: PAL.glass,
      alpha: 0.62,
      edge: PAL.glassEdge,
      edgeAlpha: 0.24,
      lift: false,
      sheen: false
    });
    row.gfx.fillStyle(this.app.color, 0.85);
    row.gfx.fillCircle(left + w - 24, cy, 15);
    row.icon.setPosition(left + w - 24, cy);
    row.icon.setTint(0x0a0a0c);
    row.title.setPosition(left + w - 48, cy - 10);
    row.note.setPosition(left + w - 48, cy + 10);
    row.day.setPosition(left + 12, cy - 10);
    this.fit(row.title, row.title.full ?? row.title.text, w - 100);
    this.fit(row.note, row.note.full ?? row.note.text, w - 100);
  }

  /// The platform's own figures, in its own names.
  metricRows() {
    const stats = game.statsFor(this.app.id);
    const rows = [];
    for (const key of this.app.metrics ?? ['streams', 'followers', 'earnings']) {
      rows.push({ name: METRIC_NAMES[key] ?? key, value: Number(stats[key]) || 0 });
    }
    return rows;
  }

  refresh() {
    this.hud.refresh();
    this.tabs.setActive(this.tab);
    const stats = game.statsFor(this.app.id);
    const mine = tracksOn(game, this.app.id);
    this.newsItems = notifications(game, this.app.id);
    this.bellCount.setText(fa(Math.min(9, this.newsItems.length)));

    // Home: the first three figures in the platform's own words.
    this.cells.forEach((cell, i) => {
      const row = this.metricRows()[i] ?? null;
      cell.row = row;
      const vis = Boolean(row);
      [cell.gfx, cell.caption, cell.value].forEach((p) => p.setVisible(vis));
      if (!row) return;
      cell.caption.full = row.name;
      cell.caption.setText(row.name);
      cell.value.full = faShort(row.value);
      cell.value.setText(cell.value.full);
    });

    // The list under the cells: what the account carries, read its own way.
    this.homeList.setItems(mine);
    if (this.kind === 'store') {
      this.empty.set(
        `هنوز چیزی روی ${this.app.name} برای فروش نذاشتی.`,
        'اول یه ترک منتشر کن تا توی دیسکوگرافی بیاد.'
      );
    } else if (this.kind === 'social') {
      this.empty.set(
        `هنوز چیزی روی ${this.app.name} نذاشتی.`,
        'اول یه ترک منتشر کن تا کلیپ‌هاش اینجا بیاد.'
      );
    } else {
      this.empty.set(`هنوز ترکی روی ${this.app.name} نداری.`, 'اول یه ترک منتشر کن تا اینجا گوشش بدی.');
    }
    this.empty.setVisible(mine.length === 0);

    // Profile.
    this.face.show(game.gender, game.look, 'bust');
    this.proName.setText(game.name || 'بی‌نام');
    this.proSub.setText(`${this.app.name} · ${game.rank}`);
    const lines = this.metricRows().map((m) => `${m.name} ${faShort(m.value)}`);
    lines.push(`درآمد ${faShort(stats.earnings)}`);
    this.proLines.forEach((line, i) => {
      line.full = lines[i] ?? '';
      line.setText(line.full);
    });

    // Stats: the platform's own figures, each separate.
    const metricRows = this.metricRows();
    const cards = [
      metricRows[0] ?? { name: 'درآمد', value: stats.earnings },
      metricRows[1] ?? { name: 'دنبال‌کننده', value: stats.followers },
      { name: 'درآمد', value: stats.earnings },
      { name: 'در انتظار تسویه', value: stats.pending }
    ];
    this.statCards.forEach((card, i) => {
      const item = cards[i];
      card.caption.full = item.name;
      card.caption.setText(item.name);
      card.value.full = faShort(item.value);
      card.value.setText(card.value.full);
    });
    const monetized = game.isMonetized(this.app.id);
    this.moneyCaption.full = monetized
      ? `درآمدزایی فعال · ${this.app.modelName}`
      : `درآمدزایی خاموش · شرط: ${this.app.monetize?.note ?? ''}`;
    this.moneyCaption.setText(this.moneyCaption.full);
    this.moneyCaption.setColor(monetized ? '#4fdc8b' : '#ffc94a');
    this.moneyNote.full = monetized
      ? `${fa(this.app.perStream)} هر ${this.app.unitName} · تسویه هر ${fa(this.app.payout.days)} روز`
      : 'حساب درآمد ندارد تا شرط کامل شود';
    this.moneyNote.setText(this.moneyNote.full);

    // News.
    this.newsCaption.full = `اعلان‌های ${this.app.name}`;
    this.newsCaption.setText(this.newsCaption.full);
    this.newsList.setItems(this.newsItems);

    this.layout(this.view);
  }

  hideAll() {
    const hide = (list) => list.forEach((p) => p.setVisible(false));
    hide([this.greet, this.greetSub, this.listTitle, this.empty, this.headGfx]);
    this.discoverBtn.setVisible(false);
    this.cells.forEach((cell) => hide([cell.gfx, cell.caption, cell.value]));
    this.rows.forEach((row) => {
      hide([row.gfx, row.tile, row.rank, row.title, row.meta]);
      row.zone.input.enabled = false;
    });
    hide([this.faceImg, this.faceRing, this.proName, this.proSub, ...this.proLines]);
    this.artistBtn.setVisible(false);
    this.statCards.forEach((card) => hide([card.gfx, card.caption, card.value]));
    hide([this.moneyCaption, this.moneyNote, this.newsCaption]);
    this.newsRows.forEach((row) => hide([row.gfx, row.icon, row.title, row.note, row.day]));
    [this.bellGfx, this.bellCount].forEach((p) => p.setVisible(false));
    this.homeList.configure({ top: 0, bottom: 0, active: false });
    this.newsList.configure({ top: 0, bottom: 0, active: false });
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const { width } = view;
    const w = c.right - c.left;
    this.backdrop.layout(width, view.height);
    this.hud.layout(width);

    if (this.missing) {
      this.back.setPosition(c.left + 17, c.top + 16);
      const errorTop = Math.round((c.top + 46 + c.top + c.height - 6) / 2) - 34;
      this.errorRow.place(c.left, errorTop, w, 68);
      return;
    }

    this.hideAll();
    this.hover.clear();
    const placeLoad = (r, kind = 'rows', rowH = 46) => {
      if (this.skeleton) this.skeleton.place(r, { kind, rowH });
    };

    // Header: the wordmark dressed the way this kind of app wears it.
    const headY = c.top + 16;
    this.back.setPosition(c.left + 17, headY);
    this.brandIcon.setPosition(c.right - 8, headY);
    this.brand.setPosition(c.right - 26 - this.brand.width, headY);
    this.publish.place(c.left + 86, headY, 88, 32);
    const bellX = c.left + 142;
    this.bellIcon.setPosition(bellX, headY);
    fitZone(this.bellZone, bellX, headY, 34, 34);
    if (this.newsItems?.length) {
      this.bellGfx.setVisible(true);
      this.bellGfx.clear();
      this.bellGfx.fillStyle(this.app.color, 1);
      this.bellGfx.fillCircle(bellX + 7, headY - 7, 7);
      this.bellCount.setPosition(bellX + 7, headY - 7);
      this.bellCount.setVisible(true);
    }
    this.headGfx.setVisible(true);
    this.headGfx.clear();
    const bw = this.brand.width;
    if (this.kind === 'stream') {
      this.headGfx.fillStyle(this.app.color, 0.85);
      this.headGfx.fillRoundedRect(c.right - bw - 28, headY + 13, bw, 2.5, 1.25);
    } else if (this.kind === 'social') {
      this.headGfx.fillStyle(this.app.color, 0.14);
      this.headGfx.fillRoundedRect(c.right - bw - 46, headY - 15, bw + 40, 30, 15);
    } else {
      this.headGfx.lineStyle(1.4, this.app.color, 0.8);
      this.headGfx.lineBetween(c.right - bw - 28, headY + 14, c.right - 4, headY + 14);
      this.headGfx.lineStyle(1, this.app.color, 0.38);
      this.headGfx.lineBetween(c.right - bw - 28, headY + 18, c.right - 4, headY + 18);
    }
    this.brand.setPosition(c.right - 26 - bw, headY);

    // Tabs, the active one in the platform's own colour.
    const tabY = c.top + 52;
    const tw = Math.min(88, (w - 24) / 4);
    this.tabs.items.forEach((tab, i) => {
      this.tabs.place(i, c.right - tw / 2 - i * (tw + 7), tabY, tw, 26);
    });

    const top = c.top + 84;
    const bottom = c.top + c.height - 16;
    const listBottom = bottom - (this.tab === 'home' ? 12 : 34);

    if (this.tab === 'home') {
      [this.greet, this.greetSub, this.listTitle].forEach((p) => p.setVisible(true));
      if (this.music) {
        this.discoverBtn.setVisible(true);
        this.discoverBtn.setPosition(c.left + 44, top + 12);
        this.discoverBtn.setSize(80, 28);
        this.discoverBtn.text.setFontSize(view.width < 340 ? 9 : 10);
      }
      this.greet.full = `${['سلام', 'چه خبر', 'خوش برگشتی'][game.day % 3]}، ${game.name || 'بی‌نام'}`;
      this.greet.setText(this.greet.full);
      this.greetSub.full = `روز ${fa(game.day)} · ${game.rank}`;
      this.greetSub.setText(this.greetSub.full);
      this.greet.setPosition(c.right, top + 12);
      this.greetSub.setPosition(c.right, top + 34);

      const cellGap = 8;
      const cellW = (w - cellGap * 2) / 3;
      const cellH = 56;
      const cellY = top + 64;
      this.cells.forEach((cell, i) => {
        if (!cell.row) return;
        const x = c.right - cellW - i * (cellW + cellGap);
        [cell.gfx, cell.caption, cell.value].forEach((p) => p.setVisible(true));
        cell.gfx.clear();
        if (this.kind === 'social') {
          cell.gfx.lineStyle(1.5, this.app.color, 0.65);
          cell.gfx.lineBetween(x + 12, cellY + cellH - 6, x + cellW - 12, cellY + cellH - 6);
        } else {
          glass(cell.gfx, x, cellY, cellW, cellH, 14, {
            tint: PAL.glass,
            alpha: 0.8,
            edge: this.app.color,
            edgeAlpha: 0.35,
            lift: false,
            sheen: false
          });
          cell.gfx.fillStyle(this.app.color, 0.9);
          cell.gfx.fillRoundedRect(x + cellW - 3, cellY + 10, 2.5, cellH - 20, 1.25);
        }
        cell.caption.setPosition(x + cellW / 2, cellY + 18);
        cell.value.setPosition(x + cellW / 2, cellY + 39);
        this.fit(cell.caption, cell.caption.full ?? cell.caption.text, cellW - 14);
      });

      const listTop = cellY + cellH + 22;
      this.listTitle.setPosition(c.right, listTop);
      this.empty.setVisible(this.homeList.items.length === 0);
      if (this.homeList.items.length === 0) {
        this.empty.place((c.left + c.right) / 2, (listTop + 14 + listBottom) / 2 + 10, w - 44);
      }
      this.homeList.configure({
        top: listTop + 14,
        bottom: listBottom,
        left: c.left,
        right: c.right,
        rowH: 46,
        gap: 4,
        active: true
      });
      placeLoad({ left: c.left, right: c.right, top: listTop + 14, bottom: listBottom });
      return;
    }

    if (this.tab === 'profile') {
      [this.faceImg, this.faceRing, this.proName, this.proSub, ...this.proLines].forEach((p) =>
        p.setVisible(true)
      );
      const cx = (c.left + c.right) / 2;
      const faceS = 108;
      const faceY = top + faceS / 2 + 4;
      this.faceImg.setPosition(cx, faceY).setDisplaySize(faceS, faceS);
      this.faceRing.clear();
      this.faceRing.lineStyle(2, this.app.color, 0.85);
      this.faceRing.strokeRoundedRect(cx - faceS / 2 - 4, faceY - faceS / 2 - 4, faceS + 8, faceS + 8, faceS / 2 + 4);
      this.proName.setPosition(cx, faceY + faceS / 2 + 22);
      this.proSub.setPosition(cx, faceY + faceS / 2 + 42);
      this.proLines.forEach((line, i) => {
        line.setPosition(cx, faceY + faceS / 2 + 68 + i * 22);
        line.setVisible(Boolean(line.full));
        this.fit(line, line.full ?? line.text, w - 24);
      });
      if (this.music) {
        this.artistBtn.setVisible(true);
        this.artistBtn.setPosition(cx, faceY + faceS / 2 + 148);
        this.artistBtn.setSize(Math.min(176, w * 0.62), 30);
        this.artistBtn.text.setFontSize(view.width < 340 ? 9 : 10);
      }
      placeLoad({ left: c.left, right: c.right, top, bottom });
      return;
    }

    if (this.tab === 'stats') {
      const cardW = (w - 10) / 2;
      const cardH = 62;
      const cardY0 = top + 12 + cardH / 2;
      this.statCards.forEach((card, i) => {
        const col = i % 2;
        const rowAt = Math.floor(i / 2);
        const cx2 = c.right - cardW / 2 - col * (cardW + 10);
        const cy2 = cardY0 + rowAt * (cardH + 10);
        [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(true));
        card.gfx.clear();
        glass(card.gfx, cx2 - cardW / 2, cy2 - cardH / 2, cardW, cardH, 14, {
          tint: PAL.glass,
          alpha: 0.8,
          edge: this.app.color,
          edgeAlpha: 0.3,
          lift: false
        });
        card.caption.setPosition(cx2 + cardW / 2 - 14, cy2 - 12);
        card.value.setPosition(cx2 + cardW / 2 - 14, cy2 + 11);
        this.fit(card.caption, card.caption.full ?? card.caption.text, cardW - 24);
      });
      const moneyY = top + 12 + 2 * (cardH + 10) + 12;
      [this.moneyCaption, this.moneyNote].forEach((p) => p.setVisible(true));
      this.moneyCaption.setPosition(c.right, moneyY);
      this.moneyNote.setPosition(c.left, moneyY + 20);
      this.moneyNote.setWordWrapWidth(w);
      this.fit(this.moneyCaption, this.moneyCaption.full ?? this.moneyCaption.text, w);
      this.fit(this.moneyNote, this.moneyNote.full ?? this.moneyNote.text, w);
      placeLoad({ left: c.left, right: c.right, top, bottom }, 'page');
      return;
    }

    // News.
    this.newsCaption.setPosition(c.right, top + 10);
    this.newsCaption.setVisible(true);
    this.newsList.configure({
      top: top + 38,
      bottom: c.top + c.height - 8,
      left: c.left,
      right: c.right,
      rowH: 72,
      gap: 6,
      active: true
    });
    placeLoad({ left: c.left, right: c.right, top: top + 34, bottom: c.top + c.height - 8 }, 'rows', 72);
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
