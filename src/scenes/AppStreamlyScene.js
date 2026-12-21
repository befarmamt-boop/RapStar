// استریم‌لی — the Spotify-like app. Green, cover-tile shelves and a mini
// player pinned to the foot: the home screen greets you by name, the profile
// is the artist page with monthly listeners, the stats are the listening
// figures, and the notifications ride in their own inbox. Its layout and look
// are its own — nothing here repeats another app's chrome.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { tracksOn, notifications, trackColor, stageName, ago } from '../game/appdata.js';
import { stageById } from '../game/engine/performance.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort, faDecimal } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass, bar, well } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { tileArt, makeTabs } from '../ui/appkit.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createHoverLayer, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const GREEN = '#4fdc8b';
const GREEN_NUM = 0x4fdc8b;

export class AppStreamlyScene extends BaseScene {
  constructor() {
    super('AppStreamly');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.tab = ['home', 'profile', 'stats', 'news'].includes(data?.tab) ? data.tab : 'home';
    this.app = platformById('spotify');

    // The app's own header: back out to Social, the wordmark, the one loud
    // action and the notification bell with a count on it.
    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });
    this.brandIcon = this.add.image(0, 0, 'icon-radio').setDisplaySize(18, 18).setTint(GREEN_NUM);
    this.brand = label(this, 0, 0, 'استریم‌لی', 16, PAL.ink, '800').setOrigin(1, 0.5);
    this.publish = new Button(this, {
      text: 'ترک جدید',
      icon: 'plus',
      style: 'accent',
      size: 10.5,
      height: 32,
      radius: 16,
      onPress: () => this.go('Studio')
    });
    // The door into the platform's discovery page: playlists, top artists
    // and the tracks trending today, all from what is actually out.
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

    this.tabs = makeTabs(
      this,
      [
        { id: 'home', name: 'خانه', pick: (id) => this.setTab(id) },
        { id: 'profile', name: 'هنرمند', pick: (id) => this.setTab(id) },
        { id: 'stats', name: 'آمار', pick: (id) => this.setTab(id) },
        { id: 'news', name: 'اعلان‌ها', pick: (id) => this.setTab(id) }
      ],
      { activeFill: 0xffffff, activeInk: '#0a0a0c', ink: '#9a9aa4', height: 28 }
    );

    // ---- home: greeting, a shelf of covers, a listen-again list and a mini
    // player pinned above the device's own gestures.
    this.greet = label(this, 0, 0, '', 20, PAL.ink, '800').setOrigin(1, 0.5);
    this.greetSub = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.shelfCaption = label(this, 0, 0, 'پرشنیده‌های اخیر', 12, PAL.ink, '700').setOrigin(1, 0.5);
    this.tiles = [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({
      gfx: this.add.graphics(),
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
      title: label(this, 0, 0, '', 9.5, PAL.ink, '600').setOrigin(0.5, 0),
      meta: label(this, 0, 0, '', 8.5, PAL.inkFaint, '500').setOrigin(0.5, 0),
      track: null
    }));
    this.tiles.forEach((tile) =>
      tile.zone.on('pointerup', () => {
        if (this.tapOk()) this.openTile(tile);
      })
    );
    this.againCaption = label(this, 0, 0, 'دوباره بشنو', 12, PAL.ink, '700').setOrigin(1, 0.5);
    this.rows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => ({
      rank: label(this, 0, 0, '', 12, GREEN, '800').setOrigin(1, 0.5),
      title: label(this, 0, 0, '', 12, PAL.ink, '600').setOrigin(1, 0.5),
      meta: label(this, 0, 0, '', 9, PAL.inkFaint, '500').setOrigin(1, 0.5),
      play: this.add.image(0, 0, 'icon-play').setDisplaySize(15, 15).setTint(GREEN_NUM),
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
      track: null
    }));
    this.rows.forEach((row) =>
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.openTrack(row.track);
      })
    );

    // The shelf runs sideways like a row of covers: a swipe, a sideways
    // wheel or the left and right keys moves through the recently played.
    this.shelfList = new VirtualList(this, {
      pool: this.tiles,
      axis: 'x',
      priority: 2,
      rowH: 74,
      gap: 10,
      chunk: 8,
      key: () => 'Streamly|shelf',
      parts: (tile) => [tile.gfx, tile.title, tile.meta, tile.zone],
      bind: (tile, track) => this.bindTile(tile, track),
      layoutRow: (tile, x, y, itemW, span) => this.layoutTile(tile, x, y, itemW, span)
    });
    this.againList = new VirtualList(this, {
      pool: this.rows,
      rowH: 42,
      gap: 4,
      chunk: 10,
      key: () => 'Streamly|again',
      parts: (row) => [row.rank, row.title, row.meta, row.play, row.zone],
      bind: (row, track, index) => this.bindRow(row, track, index),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });
    this.miniGfx = this.add.graphics();
    this.miniTile = this.add.graphics();
    this.miniTitle = label(this, 0, 0, '', 10.5, PAL.ink, '600').setOrigin(1, 0.5);
    this.miniMeta = label(this, 0, 0, '', 8.5, PAL.inkFaint, '500').setOrigin(1, 0.5);
    this.miniIcon = this.add.image(0, 0, 'icon-circle-play').setDisplaySize(18, 18).setTint(GREEN_NUM);
    this.miniZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.miniZone.on('pointerup', () => this.openTrack(this.miniTrack));

    // ---- profile: the artist page, Spotify style.
    this.face = createPortrait(this, 'streamly-face', 300, 300);
    this.faceImg = this.add.image(0, 0, 'streamly-face');
    this.faceRing = this.add.graphics();
    this.proName = label(this, 0, 0, '', 20, PAL.ink, '800').setOrigin(0.5, 0.5);
    this.proListeners = label(this, 0, 0, '', 11.5, GREEN, '700').setOrigin(0.5, 0.5);
    this.proRank = label(this, 0, 0, '', 10, '#ffc94a', '700').setOrigin(0.5, 0.5);
    this.popCaption = label(this, 0, 0, 'محبوب‌ترین‌ها', 12, PAL.ink, '700').setOrigin(1, 0.5);
    this.popRows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => ({
      rank: label(this, 0, 0, '', 11, PAL.inkFaint, '700').setOrigin(1, 0.5),
      title: label(this, 0, 0, '', 11.5, PAL.ink, '600').setOrigin(1, 0.5),
      plays: label(this, 0, 0, '', 9.5, PAL.inkFaint, '500').setOrigin(0, 0.5),
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
      track: null
    }));
    this.popRows.forEach((row) =>
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.openTrack(row.track);
      })
    );
    this.proList = new VirtualList(this, {
      pool: this.popRows,
      rowH: 34,
      gap: 2,
      chunk: 10,
      key: () => 'Streamly|profile',
      parts: (row) => [row.rank, row.title, row.plays, row.zone],
      bind: (row, track, index) => this.bindPopRow(row, track, index),
      layoutRow: (row, left, y, w, rowH) => this.layoutPopRow(row, left, y, w, rowH)
    });
    this.proMeta = label(this, 0, 0, '', 9.5, PAL.inkFaint, '500').setOrigin(0.5, 0);
    // The door into the artist's own page, the way it is laid out in music apps.
    this.artistBtn = new Button(this, {
      text: 'صفحه‌ی هنرمند',
      icon: 'user',
      style: 'ghost',
      size: 10,
      height: 30,
      radius: 10,
      onPress: () => this.openArtist()
    });

    // ---- stats: the listening figures this account lives on.
    this.statCards = [
      { key: 'شنونده ماهانه' },
      { key: 'استریم کل' },
      { key: 'درآمد' },
      { key: 'در انتظار تسویه' }
    ].map((card) => ({
      ...card,
      gfx: this.add.graphics(),
      caption: label(this, 0, 0, card.key, 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
      value: label(this, 0, 0, '۰', 19, GREEN, '800').setOrigin(1, 0.5)
    }));
    this.moneyCaption = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.moneyBarGfx = this.add.graphics();
    this.moneyNote = label(this, 0, 0, '', 9, PAL.inkFaint, '500').setOrigin(0, 0.5);
    this.weekCaption = label(this, 0, 0, 'استریم این هفته', 12, PAL.ink, '700').setOrigin(1, 0.5);
    this.weekGfx = this.add.graphics();
    this.weekNote = label(this, 0, 0, '', 9, PAL.inkFaint, '500').setOrigin(0, 0.5);

    // ---- news: the inbox.
    this.newsCaption = label(this, 0, 0, 'اعلان‌های استریم‌لی', 14, PAL.ink, '700').setOrigin(1, 0.5);
    this.newsRows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => ({
      dotGfx: this.add.graphics(),
      icon: this.add.image(0, 0, 'icon-bell').setDisplaySize(11, 11),
      title: label(this, 0, 0, '', 11.5, PAL.ink, '600').setOrigin(1, 0.5),
      note: label(this, 0, 0, '', 9.5, PAL.inkDim, '500').setOrigin(1, 0.5),
      day: label(this, 0, 0, '', 8.5, PAL.inkFaint, '500').setOrigin(0, 0.5),
      gfx: this.add.graphics()
    }));
    this.newsList = new VirtualList(this, {
      pool: this.newsRows,
      rowH: 72,
      gap: 6,
      chunk: 10,
      key: () => 'Streamly|news',
      parts: (row) => [row.gfx, row.dotGfx, row.icon, row.title, row.note, row.day],
      bind: (row, item) => this.bindNews(row, item),
      layoutRow: (row, left, y, w, rowH) => this.layoutNews(row, left, y, w, rowH)
    });

    // The quiet empty state, the hover light on every tappable row and cover
    // and the loading skeleton the app opens on: the app's own colour, the
    // game's glass underneath.
    this.emptyState = createEmptyState(this, { icon: 'list-music', color: GREEN_NUM });
    this.emptyState.set('هنوز ترکی روی استریم‌لی نداری.', 'با «ترک جدید» اولین ترکت رو بساز و منتشرش کن.');
    this.hover = createHoverLayer(this);
    this.tiles.forEach((tile) =>
      this.hover.attach(tile.zone, () => tile.rect, () => tile.color || GREEN_NUM)
    );
    this.rows.forEach((row) =>
      this.hover.attach(row.zone, () => row.rect, () => (row.track ? trackColor(game, row.track) : GREEN_NUM))
    );
    this.popRows.forEach((row) =>
      this.hover.attach(row.zone, () => row.rect, () => (row.track ? trackColor(game, row.track) : GREEN_NUM))
    );

    beginLoad(this, {
      kind: 'rows',
      rowH: 58,
      ms: 420,
      reveal: () =>
        fadeIn(
          this,
          [
            this.greet,
            this.greetSub,
            this.shelfCaption,
            this.againCaption,
            this.faceImg,
            this.proName,
            this.proListeners,
            this.popCaption,
            ...revealParts(this.tiles, (tile) => this.shelfList.rowParts(tile)),
            ...revealParts(this.rows, (row) => this.againList.rowParts(row)),
            ...revealParts(this.popRows, (row) => this.proList.rowParts(row)),
            ...revealParts(this.newsRows, (row) => this.newsList.rowParts(row)),
            this.emptyState.container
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
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Artist', { id: 'p', app: 'spotify', from: 'AppStreamly', tab: 'profile' });
  }

  openDiscover() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Discover', { app: 'spotify' });
  }

  openTile(tile) {
    this.openTrack(tile?.track);
  }

  bindTile(tile, track) {
    tile.track = track;
    tile.color = trackColor(game, track);
    tile.title.full = track.title.length > 14 ? `${track.title.slice(0, 13)}…` : track.title;
    tile.title.setText(tile.title.full);
    tile.meta.full = `${faShort(track.streams)} پخش`;
    tile.meta.setText(tile.meta.full);
  }

  layoutTile(tile, x, y, itemW, span) {
    const tileS = itemW;
    const top = y - span / 2;
    tile.rect = { left: x - tileS / 2, top, width: tileS, height: tileS + 36, radius: 14 };
    tile.gfx.clear();
    tileArt(tile.gfx, x - tileS / 2, top, tileS, tile.color, 14);
    fitZone(tile.zone, x, top + tileS / 2, tileS, tileS);
    tile.title.setPosition(x, top + tileS + 5);
    tile.meta.setPosition(x, top + tileS + 19);
    this.fit(tile.title, tile.title.full ?? tile.title.text, tileS + 8);
  }

  bindRow(row, track, index) {
    row.track = track;
    row.rank.setText(fa(index + 1));
    row.title.full = track.title;
    row.title.setText(row.title.full);
    row.meta.full = `${stageName(track)} · ${faShort(track.streams)} استریم`;
    row.meta.setText(row.meta.full);
  }

  layoutRow(row, left, y, w, rowH) {
    const midY = y + rowH / 2;
    row.rect = { left, top: y, width: w, height: rowH, radius: 12 };
    row.rank.setPosition(left + w - 12, midY);
    row.title.setPosition(left + w - 34, midY - 8);
    row.meta.setPosition(left + w - 34, midY + 9);
    row.play.setPosition(left + 16, midY);
    fitZone(row.zone, left + w / 2, midY, w, rowH);
    this.fit(row.title, row.title.full ?? row.title.text, w - 120);
    this.fit(row.meta, row.meta.full ?? row.meta.text, w - 120);
  }

  bindPopRow(row, track, index) {
    row.track = track;
    row.rank.setText(fa(index + 1));
    row.title.full = track.title;
    row.title.setText(row.title.full);
    row.plays.setText(`${faShort(track.streams)} پخش`);
  }

  layoutPopRow(row, left, y, w, rowH) {
    const midY = y + rowH / 2;
    row.rect = { left, top: y, width: w, height: rowH, radius: 10 };
    row.rank.setPosition(left + w - 12, midY);
    row.title.setPosition(left + w - 34, midY);
    row.plays.setPosition(left, midY);
    fitZone(row.zone, left + w / 2, midY, w, rowH);
    this.fit(row.title, row.title.full ?? row.title.text, w * 0.62);
  }

  bindNews(row, item) {
    row.item = item;
    row.icon.setTexture(`icon-${item.icon}`);
    row.icon.setTint(Number.parseInt(item.color.replace('#', ''), 16));
    row.title.full = item.title;
    row.title.setText(item.title);
    row.title.setWordWrapWidth(null);
    row.note.full = item.note;
    row.note.setText(item.note);
    row.note.setWordWrapWidth(null);
    row.day.setText(`روز ${fa(item.day)}`);
  }

  layoutNews(row, left, y, w, rowH) {
    const cy = y + rowH / 2;
    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 14, {
      tint: PAL.glass,
      alpha: 0.7,
      edge: PAL.glassEdge,
      edgeAlpha: 0.28,
      lift: false
    });
    row.dotGfx.clear();
    row.dotGfx.fillStyle(Number.parseInt(row.item.color.replace('#', ''), 16), 0.18);
    row.dotGfx.fillCircle(left + w - 26, cy, 16);
    row.icon.setPosition(left + w - 26, cy);
    row.title.setPosition(left + w - 50, cy - 10);
    row.note.setPosition(left + w - 50, cy + 10);
    row.day.setPosition(left + 12, cy - 10);
    this.fit(row.title, row.title.full ?? row.title.text, w - 110);
    this.fit(row.note, row.note.full ?? row.note.text, w - 110);
  }

  refresh() {
    this.hud.refresh();
    this.tabs.setActive(this.tab);
    this.brand.setText(this.app.name);
    this.newsCaption.setText(`اعلان‌های ${this.app.name}`);

    const stats = game.statsFor('spotify');
    const mine = tracksOn(game, 'spotify');
    this.newsItems = notifications(game, 'spotify');
    this.bellCount.setText(fa(Math.min(9, this.newsItems.length)));
    this.bellGfx.setVisible(this.newsItems.length > 0);

    this.shelfList.setItems(mine);
    this.againList.setItems(mine);

    this.miniTrack = mine[0] ?? null;
    this.miniGfx.setVisible(Boolean(this.miniTrack));
    this.miniTile.setVisible(Boolean(this.miniTrack));
    [this.miniTitle, this.miniMeta, this.miniIcon].forEach((part) => part.setVisible(Boolean(this.miniTrack)));
    this.miniZone.input.enabled = Boolean(this.miniTrack);
    if (this.miniTrack) {
      this.miniColor = trackColor(game, this.miniTrack);
      this.miniTitle.full = this.miniTrack.title;
      this.miniTitle.setText(this.miniTitle.full);
      const last = (this.miniTrack.days ?? []).slice(-1)[0];
      this.miniMeta.full = `${stageName(this.miniTrack)} · ${faShort(last?.streams ?? 0)} استریم امروز`;
      this.miniMeta.setText(this.miniMeta.full);
    }

    // Profile.
    this.face.show(game.gender, game.look, 'bust');
    this.proName.setText(game.name || 'بی‌نام');
    this.proListeners.setText(`شنونده ماهانه ${faShort(stats.listeners)}`);
    this.proRank.setText(game.rank);
    this.proMeta.full = `مدل ${this.app.modelName} · هر استریم ${faDecimal(this.app.perStream, 3)} پول · سهم هنرمند ${fa(Math.round(this.app.share * 100))}٪`;
    this.proMeta.setText(this.proMeta.full);
    this.proList.setItems(mine);

    // Stats.
    const values = [stats.listeners, stats.streams, stats.earnings, stats.pending];
    this.statCards.forEach((card, i) => {
      card.value.setText(faShort(values[i]));
    });
    const monetized = game.isMonetized('spotify');
    if (monetized) {
      this.moneyCaption.full = 'درآمدزایی فعال · استریم‌شیر';
      this.moneyCaption.setColor(GREEN);
    } else {
      this.moneyCaption.full = 'درآمدزایی خاموش · شرط: یه ترک منتشرشده';
      this.moneyCaption.setColor('#ffc94a');
    }
    this.moneyCaption.setText(this.moneyCaption.full);
    this.moneyNote.full = monetized
      ? `هر ${fa(this.app.payout.days)} روز تسویه · حداقل ${fa(this.app.payout.min)} پول`
      : 'حساب درآمد ندارد تا شرط کامل شود';
    this.moneyNote.setText(this.moneyNote.full);
    this.moneyT = monetized ? 1 : 0;

    // The week: what every track on this account pulled each day.
    this.week = [];
    for (let age = 6; age >= 0; age -= 1) {
      const day = game.day - age;
      const streams = mine.reduce(
        (sum, t) => sum + (t.days ?? []).filter((d) => d.day === day).reduce((s, d) => s + (d.streams || 0), 0),
        0
      );
      this.week.push(streams);
    }
    const peak = Math.max(1, ...this.week);
    this.weekNote.full = `بهترین روز: ${faShort(peak)} · هفته: ${faShort(this.week.reduce((a, b) => a + b, 0))}`;
    this.weekNote.setText(this.weekNote.full);
    this.weekPeak = peak;

    this.newsList.setItems(this.newsItems);

    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);
    const { width } = view;

    // Header.
    const headY = c.top + 16;
    this.back.setPosition(c.left + 17, headY);
    this.brandIcon.setPosition(c.right - 8, headY);
    this.brand.setPosition(c.right - 26 - this.brand.width, headY);
    this.publish.setPosition(c.left + 104, headY);
    this.publish.setSize(92, 32);
    const bellX = c.left + 166;
    this.bellIcon.setPosition(bellX, headY);
    fitZone(this.bellZone, bellX, headY, 34, 34);
    this.bellGfx.clear();
    if (this.newsItems?.length) {
      this.bellGfx.fillStyle(GREEN_NUM, 1);
      this.bellGfx.fillCircle(bellX + 7, headY - 7, 7);
      this.bellCount.setPosition(bellX + 7, headY - 7);
      this.bellCount.setVisible(true);
    } else {
      this.bellCount.setVisible(false);
    }

    // Tabs: white pill on the active one, Spotify's filter chips. RTL: the
    // first tab sits at the right.
    const tabY = c.top + 52;
    const names = this.tabs.items;
    const tw = Math.min(86, (c.right - c.left - 24) / 4);
    names.forEach((tab, i) => {
      this.tabs.place(names.indexOf(tab), c.right - tw / 2 - i * (tw + 7), tabY, tw, 26);
    });

    const top = c.top + 84;
    const bottom = c.top + c.height - 16;
    const listBottom = bottom - (this.tab === 'home' ? 58 : 34);
    const w = c.right - c.left;
    this.hover.clear();
    this.emptyState.setVisible(false);
    const placeLoad = (r) => {
      if (this.skeleton) this.skeleton.place(r, { kind: 'rows', rowH: 58 });
    };
    const mineCount = tracksOn(game, 'spotify').length;

    this.tiles.forEach((t) => {
      t.gfx.setVisible(false);
      t.title.setVisible(false);
      t.meta.setVisible(false);
      t.zone.input.enabled = false;
    });
    this.rows.forEach((r) => {
      [r.rank, r.title, r.meta, r.play].forEach((p) => p.setVisible(false));
      r.zone.input.enabled = false;
    });
    [this.greet, this.greetSub, this.shelfCaption, this.againCaption].forEach((p) => p.setVisible(false));    [this.faceImg, this.faceRing, this.proName, this.proListeners, this.proRank, this.popCaption, this.proMeta].forEach((p) =>
      p.setVisible(false)
    );
    this.popRows.forEach((r) => {
      [r.rank, r.title, r.plays].forEach((p) => p.setVisible(false));
      r.zone.input.enabled = false;
    });
    this.statCards.forEach((card) => {
      [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(false));
    });
    [this.moneyCaption, this.moneyNote, this.weekCaption, this.weekNote, this.moneyBarGfx, this.weekGfx].forEach((p) =>
      p.setVisible(false)
    );
    this.newsRows.forEach((row) => {
      [row.gfx, row.dotGfx, row.icon, row.title, row.note, row.day].forEach((p) => p.setVisible(false));
    });
    // The mini player belongs to the home tab alone.
    [this.miniGfx, this.miniTile, this.miniTitle, this.miniMeta, this.miniIcon].forEach((p) => p.setVisible(false));
    this.miniZone.input.enabled = false;
    this.artistBtn.setVisible(false);
    this.discoverBtn.setVisible(false);
    this.shelfList.configure({ top: 0, bottom: 0, active: false });
    this.againList.configure({ top: 0, bottom: 0, active: false });
    this.proList.configure({ top: 0, bottom: 0, active: false });
    this.newsList.configure({ top: 0, bottom: 0, active: false });

    if (this.tab === 'home') {
      [this.greet, this.greetSub, this.shelfCaption, this.againCaption].forEach((p) => p.setVisible(true));
      this.discoverBtn.setVisible(true);
      this.discoverBtn.setPosition(c.left + 44, top + 12);
      this.discoverBtn.setSize(80, 28);
      this.discoverBtn.text.setFontSize(view.width < 340 ? 9 : 10);
      const day = game.day % 3;
      this.greet.full = `${['سلام', 'چه خبر', 'خوش برگشتی'][day]}، ${game.name || 'بی‌نام'}`;
      this.greet.setText(this.greet.full);
      this.greetSub.full = `روز ${fa(game.day)} · ${game.rank}`;
      this.greetSub.setText(this.greetSub.full);
      this.greet.setPosition(c.right, top + 12);
      this.greetSub.setPosition(c.right, top + 34);

      this.shelfCaption.setPosition(c.right, top + 56);
      const tileS = Math.max(66, Math.min(84, w * 0.24));
      const shelfTop = top + 70;
      const shelfBottom = shelfTop + tileS + 42;
      this.shelfList.configure({
        top: shelfTop,
        bottom: shelfBottom,
        left: c.left,
        right: c.right,
        rowH: tileS,
        gap: 10,
        active: true
      });

      const againY = shelfBottom + 20;
      this.againCaption.setVisible(mineCount > 0);
      this.againCaption.setPosition(c.right, againY);
      this.againList.configure({
        top: againY + 24,
        bottom: listBottom,
        left: c.left,
        right: c.right,
        rowH: 42,
        gap: 4,
        active: true
      });

      this.emptyState.setVisible(mineCount === 0);
      if (mineCount === 0) {
        this.emptyState.place((c.left + c.right) / 2, (againY + 24 + listBottom) / 2 + 10, w - 44);
      }

      // The mini player pinned above the device's own gesture area.
      if (this.miniTrack) {
        const my = view.height - 40;
        [this.miniGfx, this.miniTile, this.miniTitle, this.miniMeta, this.miniIcon].forEach((p) => p.setVisible(true));
        this.miniZone.input.enabled = true;
        this.miniGfx.clear();
        glass(this.miniGfx, c.left, my - 22, w, 44, 14, {
          tint: 0x101013,
          alpha: 0.92,
          edge: PAL.glassEdge,
          edgeAlpha: 0.4,
          lift: true,
          sheen: true
        });
        this.miniTile.clear();
        tileArt(this.miniTile, c.left + 6, my - 16, 32, this.miniColor, 8);
        this.miniTitle.setPosition(c.right - 52, my - 7);
        this.miniTitle.setWordWrapWidth(w - 130);
        this.miniMeta.setPosition(c.right - 52, my + 9);
        this.miniMeta.setWordWrapWidth(w - 130);
        this.miniIcon.setPosition(c.left + 58, my);
        fitZone(this.miniZone, (c.left + c.right) / 2, my, w, 44);
      }
      placeLoad({ left: c.left, right: c.right, top: top + 48, bottom: listBottom });
      return;
    }

    if (this.tab === 'profile') {
      [this.faceImg, this.faceRing, this.proName, this.proListeners, this.proRank, this.popCaption, this.proMeta].forEach(
        (p) => p.setVisible(true)
      );
      const cx = (c.left + c.right) / 2;
      const faceS = 116;
      const faceY = top + faceS / 2 + 6;
      this.faceImg.setPosition(cx, faceY).setDisplaySize(faceS, faceS);
      this.faceRing.clear();
      this.faceRing.lineStyle(2, GREEN_NUM, 0.9);
      this.faceRing.strokeRoundedRect(cx - faceS / 2 - 4, faceY - faceS / 2 - 4, faceS + 8, faceS + 8, faceS / 2 + 4);
      this.proName.setPosition(cx, faceY + faceS / 2 + 20);
      this.proListeners.setPosition(cx, faceY + faceS / 2 + 40);
      this.proRank.setPosition(cx, faceY + faceS / 2 + 58);
      this.proMeta.setPosition(cx, faceY + faceS / 2 + 76);
      this.proMeta.setWordWrapWidth(w - 30);
      this.artistBtn.setVisible(true);
      this.artistBtn.setPosition(cx, faceY + faceS / 2 + 122);
      this.artistBtn.setSize(Math.min(176, w * 0.62), 30);
      this.artistBtn.text.setFontSize(view.width < 340 ? 9 : 10);
      const popY = faceY + faceS / 2 + 156;
      this.popCaption.setPosition(c.right, popY);
      this.proList.configure({
        top: popY + 14,
        bottom: listBottom,
        left: c.left,
        right: c.right,
        rowH: 34,
        gap: 2,
        active: true
      });
      this.emptyState.setVisible(mineCount === 0);
      if (mineCount === 0) {
        this.emptyState.place((c.left + c.right) / 2, (popY + 14 + listBottom) / 2 + 10, w - 44);
      }
      placeLoad({ left: c.left, right: c.right, top: popY + 14, bottom: listBottom });
      return;
    }

    if (this.tab === 'stats') {
      this.statCards.forEach((card) => {
        [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(true));
      });
      const cardW = (w - 10) / 2;
      const cardH = 62;
      this.statCards.forEach((card, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = c.right - cardW / 2 - col * (cardW + 10);
        const y = top + 12 + row * (cardH + 10);
        card.gfx.clear();
        glass(card.gfx, x - cardW / 2, y - cardH / 2, cardW, cardH, 16, {
          tint: PAL.glass,
          alpha: 0.8,
          edge: PAL.glassEdge,
          edgeAlpha: 0.35,
          lift: false
        });
        card.caption.setPosition(x + cardW / 2 - 14, y - 12);
        card.value.setPosition(x + cardW / 2 - 14, y + 10);
      });
      const moneyY = top + 12 + 2 * (cardH + 10) + 14;
      [this.moneyCaption, this.moneyNote].forEach((p) => p.setVisible(true));
      this.moneyCaption.setPosition(c.right, moneyY);
      this.moneyNote.setPosition(c.left, moneyY);
      this.moneyBarGfx.clear();
      if (this.moneyT > 0) {
        bar(this.moneyBarGfx, c.left, moneyY + 14, w, 4, 1, GREEN_NUM, PAL.panelDeep);
      } else {
        well(this.moneyBarGfx, c.left, moneyY + 14, w, 4, 2);
      }
      this.moneyBarGfx.setVisible(true);

      this.weekCaption.setPosition(c.right, moneyY + 44);
      this.weekGfx.clear();
      const gapN = this.week.length;
      const gapW = w / gapN;
      this.week.forEach((v, i) => {
        const bh = Math.max(3, 44 * (v / this.weekPeak));
        const x = c.right - (i + 1) * gapW + (gapW - Math.min(18, gapW * 0.5)) / 2;
        const bw = Math.min(18, gapW * 0.5);
        this.weekGfx.fillStyle(i === gapN - 1 ? GREEN_NUM : PAL.glassEdge, i === gapN - 1 ? 1 : 0.5);
        this.weekGfx.fillRoundedRect(x, moneyY + 100 - bh, bw, bh, bw / 2);
      });
      this.weekGfx.setVisible(true);
      this.weekNote.setPosition(c.left, moneyY + 112);
      placeLoad({ left: c.left, right: c.right, top, bottom });
      return;
    }

    // News.
    this.newsCaption.setPosition(c.right, top + 10);
    this.newsList.configure({
      top: top + 38,
      bottom: c.top + c.height - 8,
      left: c.left,
      right: c.right,
      rowH: 72,
      gap: 6,
      active: true
    });
    placeLoad({ left: c.left, right: c.right, top: top + 34, bottom: c.top + c.height - 8 });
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
