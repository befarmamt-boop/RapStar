// وایب‌تیوب — the YouTube-like app. A red header bar with a search pill and a
// bell, filter chips under it, video cards with thumbnails and duration
// badges, a channel page with a banner, and a creator-stats view with the
// watch-hour meter its monetization gate asks for. Its own layout, its own
// look — none of another app's chrome.

import { PAL } from '../game/palette.js';
import { platformById, beatById } from '../game/data.js';
import { game } from '../game/session.js';
import { tracksOn, notifications, trackColor, ago, trackSeconds, watchHours } from '../game/appdata.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faDecimal, faShort, faTime } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { makeTabs, makePill } from '../ui/appkit.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createHoverLayer, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const RED = '#ff4d8d';
const RED_NUM = 0xff4d8d;

const FILTERS = [
  { id: 'all', name: 'همه' },
  { id: 'trend', name: 'ترندها' },
  { id: 'fresh', name: 'تازه‌ها' }
];

export class AppVibetubeScene extends BaseScene {
  constructor() {
    super('AppVibetube');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.tab = ['home', 'channel', 'stats', 'news'].includes(data?.tab) ? data.tab : 'home';
    this.filter = 0;
    this.page = 0;
    this.app = platformById('youtube');

    // The red bar: wordmark, a search pill that cycles the video filter, the
    // upload action and the bell with its count.
    this.barGfx = this.add.graphics();
    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 34,
      height: 28,
      radius: 9,
      onPress: () => this.backPress()
    });
    this.brandIcon = this.add.image(0, 0, 'icon-play').setDisplaySize(15, 15).setTint(RED_NUM);
    this.brand = label(this, 0, 0, 'وایب‌تیوب', 15, PAL.ink, '800').setOrigin(1, 0.5);
    this.searchGfx = this.add.graphics();
    this.searchIcon = this.add.image(0, 0, 'icon-search').setDisplaySize(12, 12).setTint(PAL.inkFaint);
    this.searchLabel = label(this, 0, 0, 'همه', 10, PAL.inkFaint, '600').setOrigin(0, 0.5);
    this.searchZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.searchZone.on('pointerup', () => this.cycleFilter());
    this.upload = makePill(this, {
      fill: RED_NUM,
      ink: '#ffffff',
      icon: 'plus',
      text: 'بارگذاری',
      size: 10,
      onPress: () => this.go('Studio')
    });
    // The door into the platform's discovery page: playlists, channels and
    // the videos trending today, all from what is actually out.
    this.discoverBtn = new Button(this, {
      text: 'کشف',
      icon: 'search',
      style: 'ghost',
      size: 10,
      height: 28,
      radius: 10,
      onPress: () => this.openDiscover()
    });
    this.bellIcon = this.add.image(0, 0, 'icon-bell').setDisplaySize(17, 17).setTint(PAL.ink);
    this.bellZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.bellZone.on('pointerup', () => this.setTab('news'));
    this.bellGfx = this.add.graphics();
    this.bellCount = label(this, 0, 0, '۰', 8, '#ffffff', '800').setOrigin(0.5);

    this.tabs = makeTabs(
      this,
      [
        { id: 'home', name: 'خانه', pick: (id) => this.setTab(id) },
        { id: 'channel', name: 'کانال', pick: (id) => this.setTab(id) },
        { id: 'stats', name: 'آمار', pick: (id) => this.setTab(id) },
        { id: 'news', name: 'اعلان‌ها', pick: (id) => this.setTab(id) }
      ],
      { activeFill: RED_NUM, activeInk: '#ffffff', ink: '#9a9aa4', height: 26 }
    );

    // ---- home: video cards on a two-column grid.
    this.cards = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => ({
      thumbGfx: this.add.graphics(),
      play: this.add.image(0, 0, 'icon-play').setDisplaySize(18, 18).setTint(0xffffff),
      time: label(this, 0, 0, '', 8, '#ffffff', '700').setOrigin(1, 1),
      title: label(this, 0, 0, '', 10.5, PAL.ink, '700').setOrigin(1, 0),
      meta: label(this, 0, 0, '', 9, PAL.inkFaint, '500').setOrigin(1, 0),
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
      track: null
    }));
    this.cards.forEach((card) =>
      card.zone.on('pointerup', () => {
        if (this.tapOk()) this.openTrack(card.track);
      })
    );
    this.gridRows = [0, 1, 2, 3, 4, 5].map((i) => ({
      a: this.cards[i * 2],
      b: this.cards[i * 2 + 1]
    }));
    this.gridList = new VirtualList(this, {
      pool: this.gridRows,
      rowH: 190,
      gap: 8,
      chunk: 6,
      key: () => `Vibetube|home|${this.filter}`,
      parts: (row) => [...this.cardParts(row.a), ...this.cardParts(row.b)],
      bind: (row, pair) => this.bindPair(row, pair),
      layoutRow: (row, left, y, w, rowH) => this.layoutPair(row, left, y, w, rowH)
    });
    this.emptyHome = createEmptyState(this, { icon: 'list-music', color: RED_NUM });
    this.emptyHome.set('هنوز ویدیویی روی کانال نیست.', 'اول یه ترک منتشر کن تا ویدیوش اینجا بیاد.');

    // ---- channel: banner, avatar, the numbers under it, and the video grid.
    this.bannerGfx = this.add.graphics();
    this.face = createPortrait(this, 'vibetube-face', 300, 300);
    this.faceImg = this.add.image(0, 0, 'vibetube-face');
    this.faceRing = this.add.graphics();
    this.chName = label(this, 0, 0, '', 18, PAL.ink, '800').setOrigin(1, 0.5);
    this.chMeta = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.chSub = label(this, 0, 0, '', 10.5, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.chBadge = label(this, 0, 0, 'کانال تو', 9.5, PAL.inkFaint, '700').setOrigin(0.5);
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
    this.vidCaption = label(this, 0, 0, 'ویدیوها', 12, PAL.ink, '700').setOrigin(1, 0.5);
    this.chCards = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => ({
      thumbGfx: this.add.graphics(),
      title: label(this, 0, 0, '', 9.5, PAL.ink, '600').setOrigin(1, 0),
      views: label(this, 0, 0, '', 8.5, PAL.inkFaint, '500').setOrigin(1, 0),
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
      track: null
    }));
    this.chCards.forEach((card) =>
      card.zone.on('pointerup', () => {
        if (this.tapOk()) this.openTrack(card.track);
      })
    );
    this.chGrid = [0, 1, 2, 3, 4, 5].map((i) => ({
      a: this.chCards[i * 2],
      b: this.chCards[i * 2 + 1]
    }));
    this.chList = new VirtualList(this, {
      pool: this.chGrid,
      rowH: 180,
      gap: 8,
      chunk: 6,
      key: () => 'Vibetube|channel',
      parts: (row) => [...this.cardParts(row.a), ...this.cardParts(row.b)],
      bind: (row, pair) => this.bindChannelPair(row, pair),
      layoutRow: (row, left, y, w, rowH) => this.layoutChannelPair(row, left, y, w, rowH)
    });

    // ---- stats: what the channel has earned in watch time and views.
    this.statCards = [
      { key: 'بازدید' },
      { key: 'ساعت تماشا' },
      { key: 'دنبال‌کننده' },
      { key: 'درآمد' }
    ].map((card) => ({
      ...card,
      gfx: this.add.graphics(),
      caption: label(this, 0, 0, card.key, 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
      value: label(this, 0, 0, '۰', 18, RED, '800').setOrigin(1, 0.5)
    }));
    this.hoursCaption = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.hoursBarGfx = this.add.graphics();
    this.hoursNote = label(this, 0, 0, '', 9, PAL.inkFaint, '500').setOrigin(0, 0.5);
    this.rpmNote = label(this, 0, 0, '', 9.5, PAL.inkFaint, '500').setOrigin(0.5, 0);
    this.videoRows = [0, 1, 2, 3].map(() => ({
      title: label(this, 0, 0, '', 11, PAL.ink, '600').setOrigin(1, 0.5),
      views: label(this, 0, 0, '', 9.5, PAL.inkFaint, '500').setOrigin(0, 0.5),
      barGfx: this.add.graphics()
    }));

    // ---- news.
    this.newsCaption = label(this, 0, 0, 'اعلان‌های وایب‌تیوب', 14, PAL.ink, '700').setOrigin(1, 0.5);
    this.newsRows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => ({
      gfx: this.add.graphics(),
      dot: this.add.circle(0, 0, 3.5, RED_NUM),
      icon: this.add.image(0, 0, 'icon-bell').setDisplaySize(12, 12),
      title: label(this, 0, 0, '', 11.5, PAL.ink, '600').setOrigin(1, 0.5),
      note: label(this, 0, 0, '', 9.5, PAL.inkDim, '500').setOrigin(1, 0.5),
      day: label(this, 0, 0, '', 8.5, PAL.inkFaint, '500').setOrigin(0, 0.5)
    }));
    this.newsList = new VirtualList(this, {
      pool: this.newsRows,
      rowH: 72,
      gap: 6,
      chunk: 10,
      key: () => 'Vibetube|news',
      parts: (row) => [row.gfx, row.dot, row.icon, row.title, row.note, row.day],
      bind: (row, item) => this.bindNews(row, item),
      layoutRow: (row, left, y, w, rowH) => this.layoutNews(row, left, y, w, rowH)
    });

    // The hover light on every video card and the loading skeleton the app
    // opens on, in the app's own red over the game's glass.
    this.hover = createHoverLayer(this);
    this.cards.forEach((card) =>
      this.hover.attach(card.zone, () => card.rect, () => card.color || RED_NUM)
    );
    this.chCards.forEach((card) =>
      this.hover.attach(card.zone, () => card.rect, () => card.color || RED_NUM)
    );

    beginLoad(this, {
      kind: 'grid',
      ms: 420,
      reveal: () =>
        fadeIn(
          this,
          [
            this.chName,
            this.chMeta,
            this.chSub,
            this.vidCaption,
            this.emptyHome.container,
            ...revealParts(this.gridRows, (row) => this.gridList.rowParts(row)),
            ...revealParts(this.chGrid, (row) => this.chList.rowParts(row)),
            ...revealParts(this.newsRows, (row) => this.newsList.rowParts(row))
          ],
          { duration: 300, gap: 12 }
        )
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-K', () => this.openDiscover());
    this.input.keyboard.on('keydown-ONE', () => this.setTab('home'));
    this.input.keyboard.on('keydown-TWO', () => this.setTab('channel'));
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

  cycleFilter() {
    this.filter = (this.filter + 1) % FILTERS.length;
    this.page = 0;
    feel('tick');
    click(0.7);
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
    this.scene.start('Artist', { id: 'p', app: 'youtube', from: 'AppVibetube', tab: 'channel' });
  }

  openDiscover() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Discover', { app: 'youtube' });
  }

  /// The videos, in the order the current filter asks for.
  videos() {
    const mine = tracksOn(game, 'youtube');
    const mode = FILTERS[this.filter].id;
    if (mode === 'fresh') return [...mine].sort((a, b) => (b.releasedDay ?? 0) - (a.releasedDay ?? 0));
    if (mode === 'trend') {
      return [...mine].sort((a, b) => this.recent(b) - this.recent(a) || (b.streams ?? 0) - (a.streams ?? 0));
    }
    return mine;
  }

  recent(track) {
    return (track.days ?? []).slice(-1).reduce((sum, d) => sum + (d.streams || 0), 0);
  }

  cardParts(card) {
    return [card.thumbGfx, card.play, card.time, card.title, card.meta, card.zone].filter(Boolean);
  }

  chParts(card) {
    return [card.thumbGfx, card.title, card.views, card.zone].filter(Boolean);
  }

  bindHomeCard(card, track) {
    const vis = Boolean(track);
    card.track = track;
    for (const part of this.cardParts(card)) part.setVisible(vis);
    if (card.zone.input) card.zone.input.enabled = vis;
    if (!vis) return;
    card.color = beatById(track.beatId)?.color ?? RED_NUM;
    card.time.setText(faTime(trackSeconds(track)));
    card.title.setText(track.title);
    card.meta.setText(`${faShort(track.streams)} بازدید · ${ago(game, track.releasedDay)}`);
  }

  bindPair(row, pair) {
    this.bindHomeCard(row.a, pair?.[0] ?? null);
    this.bindHomeCard(row.b, pair?.[1] ?? null);
  }

  layoutPair(row, left, y, w) {
    const colW = (w - 12) / 2;
    const thumbH = colW * 0.52;
    const place = (card, col) => {
      if (!card.track) return;
      const x = left + w - colW / 2 - col * (colW + 12);
      const cy = y + thumbH / 2;
      card.rect = { left: x - colW / 2, top: y, width: colW, height: thumbH + 42, radius: 12 };
      const color = card.color;

      card.thumbGfx.setPosition(x, cy);
      card.thumbGfx.clear();
      card.thumbGfx.fillStyle(0x0c0c0e, 1);
      card.thumbGfx.fillRoundedRect(-colW / 2, -thumbH / 2, colW, thumbH, 12);
      card.thumbGfx.fillStyle(color, 0.5);
      card.thumbGfx.fillRoundedRect(-colW / 2, -thumbH / 2, colW, thumbH * 0.62, 12);
      card.thumbGfx.fillStyle(color, 0.22);
      card.thumbGfx.fillRoundedRect(-colW / 2, -thumbH / 2, colW, thumbH, 12);
      card.thumbGfx.fillStyle(0x000000, 0.45);
      card.thumbGfx.fillCircle(0, 0, 15);
      card.thumbGfx.lineStyle(1, 0xffffff, 0.2);
      card.thumbGfx.strokeCircle(0, 0, 15);
      card.thumbGfx.fillStyle(0x000000, 0.6);
      card.thumbGfx.fillRoundedRect(colW / 2 - 34, thumbH / 2 - 14, 30, 12, 4);

      card.play.setPosition(x, cy);
      card.time.setPosition(x + colW / 2 - 7, cy + thumbH / 2 - 3.5);
      card.title.setPosition(x, cy + thumbH / 2 + 12);
      card.title.setWordWrapWidth(colW);
      card.title.setText(card.track.title);
      card.meta.setPosition(x, cy + thumbH / 2 + 30);
      card.meta.setText(`${faShort(card.track.streams)} بازدید · ${ago(game, card.track.releasedDay)}`);
      fitZone(card.zone, x, cy, colW, thumbH + 40);
    };
    place(row.a, 0);
    place(row.b, 1);
  }

  bindChannelCard(card, track) {
    const vis = Boolean(track);
    card.track = track;
    for (const part of this.chParts(card)) part.setVisible(vis);
    if (card.zone.input) card.zone.input.enabled = vis;
    if (!vis) return;
    card.color = beatById(track.beatId)?.color ?? RED_NUM;
    card.title.setText(track.title);
    card.views.setText(`${faShort(track.streams)} بازدید`);
  }

  bindChannelPair(row, pair) {
    this.bindChannelCard(row.a, pair?.[0] ?? null);
    this.bindChannelCard(row.b, pair?.[1] ?? null);
  }

  layoutChannelPair(row, left, y, w) {
    const colW = (w - 12) / 2;
    const thumbH = colW * 0.5;
    const place = (card, col) => {
      if (!card.track) return;
      const x = left + w - colW / 2 - col * (colW + 12);
      const cy = y + thumbH / 2;
      card.rect = { left: x - colW / 2, top: y, width: colW, height: thumbH + 34, radius: 10 };
      const color = card.color;
      card.thumbGfx.setPosition(x, cy);
      card.thumbGfx.clear();
      card.thumbGfx.fillStyle(0x0c0c0e, 1);
      card.thumbGfx.fillRoundedRect(-colW / 2, -thumbH / 2, colW, thumbH, 10);
      card.thumbGfx.fillStyle(color, 0.45);
      card.thumbGfx.fillRoundedRect(-colW / 2, -thumbH / 2, colW, thumbH, 10);
      card.thumbGfx.fillStyle(0x000000, 0.4);
      card.thumbGfx.fillCircle(0, 0, 11);
      card.thumbGfx.lineStyle(1, 0xffffff, 0.18);
      card.thumbGfx.strokeCircle(0, 0, 11);
      card.title.setPosition(x, cy + thumbH / 2 + 10);
      card.title.setWordWrapWidth(colW);
      card.title.setText(card.track.title);
      card.views.setPosition(x, cy + thumbH / 2 + 26);
      card.views.setText(`${faShort(card.track.streams)} بازدید`);
      fitZone(card.zone, x, cy, colW, thumbH + 28);
    };
    place(row.a, 0);
    place(row.b, 1);
  }

  bindNews(row, item) {
    row.item = item;
    row.icon.setTexture(`icon-${item.icon}`);
    row.icon.setTint(Number.parseInt(item.color.replace('#', ''), 16));
    row.title.setText(item.title);
    row.title.full = item.title;
    row.note.setText(item.note);
    row.note.full = item.note;
    row.day.setText(`روز ${fa(item.day)}`);
  }

  layoutNews(row, left, y, w, rowH) {
    const cy = y + rowH / 2;
    row.dot.setVisible(false);
    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 13, {
      tint: PAL.glass,
      alpha: 0.7,
      edge: PAL.glassEdge,
      edgeAlpha: 0.28,
      lift: false
    });
    row.icon.setPosition(left + w - 24, cy);
    row.title.setPosition(left + w - 46, cy - 10);
    row.note.setPosition(left + w - 46, cy + 10);
    row.day.setPosition(left + 12, cy - 10);
    this.fit(row.title, row.title.full ?? row.title.text, w - 100);
    this.fit(row.note, row.note.full ?? row.note.text, w - 100);
  }

  refresh() {
    this.hud.refresh();
    this.tabs.setActive(this.tab);
    this.brand.setText(this.app.name);
    this.newsCaption.setText(`اعلان‌های ${this.app.name}`);
    this.face.show(game.gender, game.look, 'bust');
    this.chName.setText(game.name || 'بی‌نام');
    this.newsItems = notifications(game, 'youtube');
    this.bellCount.setText(fa(Math.min(9, this.newsItems.length)));

    this.searchLabel.setText(FILTERS[this.filter].name);

    const stats = game.statsFor('youtube');
    const hours = watchHours(game);
    this.statCards.forEach((card, i) => {
      const v = [stats.views, hours, stats.followers, stats.earnings][i];
      card.value.setText(i === 1 ? fa(Math.round(v)) : faShort(v));
    });
    const gate = this.app.monetize?.streams ?? 4000;
    const t = Math.max(0, Math.min(1, hours / gate));
    this.hoursT = t;
    const monetized = game.isMonetized('youtube');
    this.hoursCaption.full = monetized ? 'درآمدزایی فعال' : 'شرط درآمدزایی: ۱۰۰۰ دنبال‌کننده و ۴۰۰۰ ساعت تماشا';
    this.hoursCaption.setColor(monetized ? RED : '#ffc94a');
    this.hoursCaption.setText(this.hoursCaption.full);
    this.hoursNote.full = monetized
      ? `هر ${fa(this.app.payout.days)} روز تسویه · حداقل ${fa(this.app.payout.min)} پول`
      : `ساعت تماشا: ${fa(Math.round(hours))} از ${fa(gate)}`;
    this.hoursNote.setText(this.hoursNote.full);
    this.rpmNote.full = `مدل ${this.app.modelName} · هر استریم ${faDecimal(this.app.perStream, 3)} پول · سهم هنرمند ${fa(Math.round(this.app.share * 100))}٪`;
    this.rpmNote.setText(this.rpmNote.full);

    const mine = tracksOn(game, 'youtube');
    this.videoRows.forEach((row, i) => {
      const track = mine[i] ?? null;
      row.track = track;
      const vis = Boolean(track);
      [row.title, row.views, row.barGfx].forEach((part) => part.setVisible(vis));
      if (!vis) return;
      row.title.full = track.title;
      row.title.setText(row.title.full);
      row.views.setText(`${faShort(track.streams)} بازدید`);
      row.pct = Math.max(0, Math.min(1, this.recent(track) / Math.max(1, track.peakStreams || 1)));
      row.seed = track.id;
    });

    const pairsOf = (list) => {
      const out = [];
      for (let i = 0; i < list.length; i += 2) out.push([list[i], list[i + 1] ?? null]);
      return out;
    };
    this.gridList.setItems(pairsOf(this.videos()));
    this.chList.setItems(pairsOf(tracksOn(game, 'youtube')));
    this.newsList.setItems(this.newsItems);

    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);
    const { width } = view;
    const w = c.right - c.left;

    // The red bar the whole app hangs from.
    this.barGfx.clear();
    this.barGfx.fillStyle(0x1a0a12, 1);
    this.barGfx.fillRect(0, c.top - 2, width, 54);
    this.barGfx.fillStyle(RED_NUM, 0.16);
    this.barGfx.fillRect(0, c.top - 2, width, 54);
    this.barGfx.lineStyle(1, RED_NUM, 0.35);
    this.barGfx.lineBetween(0, c.top + 52, width, c.top + 52);

    const headY = c.top + 24;
    this.back.setPosition(c.left + 17, headY);
    this.brandIcon.setPosition(c.right - 12, headY);
    this.brand.setPosition(c.right - 30 - this.brand.width, headY);
    this.upload.place(c.left + 112, headY, 78, 28);
    const bellX = c.left + 58;
    this.bellIcon.setPosition(bellX, headY);
    fitZone(this.bellZone, bellX, headY, 34, 34);
    this.bellGfx.clear();
    this.bellCount.setVisible(false);
    if (this.newsItems?.length) {
      this.bellGfx.fillStyle(RED_NUM, 1);
      this.bellGfx.fillCircle(bellX + 7, headY - 7, 7);
      this.bellCount.setPosition(bellX + 7, headY - 7);
      this.bellCount.setVisible(true);
    }

    const tabY = c.top + 70;
    const names = this.tabs.items;
    const tw = Math.min(92, (w - 24) / 4);
    names.forEach((tab, i) => {
      this.tabs.place(names.indexOf(tab), c.right - tw / 2 - i * (tw + 6), tabY, tw, 26);
    });

    const top = c.top + 104;
    const listBottom = c.top + c.height - (this.tab === 'news' ? 40 : 24);
    const per = this.tab === 'news' ? 5 : 4;

    // Hide everything, then let each view show its own.
    this.cards.forEach((card) => {
      [card.thumbGfx, card.play, card.time, card.title, card.meta].forEach((p) => p.setVisible(false));
      card.zone.input.enabled = false;
    });
    this.emptyHome.setVisible(false);
    this.hover.clear();
    const placeLoad = (r, kind = 'grid', rowH = 46) => {
      if (this.skeleton) this.skeleton.place(r, { kind, rowH });
    };
    [this.bannerGfx, this.faceImg, this.faceRing, this.chName, this.chMeta, this.chSub, this.chBadge, this.vidCaption].forEach(
      (p) => p.setVisible(false)
    );
    this.artistBtn.setVisible(false);
    this.chCards.forEach((card) => {
      [card.thumbGfx, card.title, card.views].forEach((p) => p.setVisible(false));
      card.zone.input.enabled = false;
    });
    this.statCards.forEach((card) => {
      [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(false));
    });
    [this.hoursCaption, this.hoursNote, this.rpmNote].forEach((p) => p.setVisible(false));
    this.hoursBarGfx.setVisible(false);
    this.videoRows.forEach((row) => {
      [row.title, row.views, row.barGfx].forEach((p) => p.setVisible(false));
    });
    this.newsRows.forEach((row) => {
      [row.gfx, row.dot, row.icon, row.title, row.note, row.day].forEach((p) => p.setVisible(false));
    });
    // The filter pill belongs to the video list.
    [this.searchGfx, this.searchIcon, this.searchLabel].forEach((p) => p.setVisible(false));
    this.discoverBtn.setVisible(false);
    this.gridList.configure({ top: 0, bottom: 0, active: false });
    this.chList.configure({ top: 0, bottom: 0, active: false });
    this.newsList.configure({ top: 0, bottom: 0, active: false });

    if (this.tab === 'home') {
      // The filter pill lives with the videos it filters.
      const pillW = Math.min(170, w * 0.46);
      const pillY = c.top + 100;
      this.searchGfx.clear();
      this.searchGfx.fillStyle(0x000000, 0.5);
      this.searchGfx.fillRoundedRect(c.right - pillW, pillY - 13, pillW, 26, 13);
      this.searchGfx.lineStyle(1, RED_NUM, 0.4);
      this.searchGfx.strokeRoundedRect(c.right - pillW + 0.5, pillY - 12.5, pillW - 1, 25, 12);
      this.searchIcon.setPosition(c.right - 14, pillY);
      this.searchLabel.setPosition(c.right - 24, pillY);
      this.searchLabel.setOrigin(1, 0.5);
      fitZone(this.searchZone, c.right - pillW / 2, pillY, pillW, 26);
      this.searchGfx.setVisible(true);
      this.searchIcon.setVisible(true);
      this.searchLabel.setVisible(true);
      this.discoverBtn.setVisible(true);
      this.discoverBtn.setPosition(c.left + 44, pillY);
      this.discoverBtn.setSize(80, 28);
      this.discoverBtn.text.setFontSize(width < 340 ? 9 : 10);

      const colW = (w - 12) / 2;
      const thumbH = colW * 0.52;
      if (!this.gridList.items.length) {
        this.emptyHome.setVisible(true);
        this.emptyHome.place((c.left + c.right) / 2, c.top + 200, w - 44);
        placeLoad({ left: c.left, right: c.right, top: top + 20, bottom: listBottom });
        return;
      }
      this.gridList.configure({
        top: top + 20,
        bottom: listBottom,
        left: c.left,
        right: c.right,
        rowH: thumbH + 58,
        gap: 8,
        active: true
      });
      placeLoad({ left: c.left, right: c.right, top: top + 20, bottom: listBottom });
      return;
    }

    if (this.tab === 'channel') {
      [this.bannerGfx, this.faceImg, this.faceRing, this.chName, this.chMeta, this.chSub, this.chBadge, this.vidCaption].forEach(
        (p) => p.setVisible(true)
      );
      const bannerH = 64;
      this.bannerGfx.clear();
      this.bannerGfx.fillStyle(0x12060c, 1);
      this.bannerGfx.fillRoundedRect(c.left, top - 4, w, bannerH, 16);
      this.bannerGfx.fillStyle(RED_NUM, 0.5);
      this.bannerGfx.fillRoundedRect(c.left, top - 4, w, bannerH * 0.55, 16);
      this.bannerGfx.fillStyle(RED_NUM, 0.24);
      this.bannerGfx.fillRoundedRect(c.left, top - 4, w, bannerH, 16);
      for (let i = 0; i < 5; i += 1) {
        const bx = c.right - 26 - i * 26;
        this.bannerGfx.fillStyle(0xffffff, 0.07);
        this.bannerGfx.fillCircle(bx, top - 4 + bannerH / 2, 9 - i);
      }
      const cx = (c.left + c.right) / 2;
      const faceS = 84;
      const faceY = top - 4 + bannerH + faceS / 2 - 8;
      this.faceImg.setPosition(cx, faceY).setDisplaySize(faceS, faceS);
      this.faceRing.clear();
      this.faceRing.lineStyle(2.4, RED_NUM, 0.9);
      this.faceRing.strokeRoundedRect(cx - faceS / 2 - 4, faceY - faceS / 2 - 4, faceS + 8, faceS + 8, faceS / 2 + 4);
      this.chName.setPosition(cx, faceY + faceS / 2 + 18);
      this.chMeta.setPosition(cx, faceY + faceS / 2 + 37);
      this.chMeta.full = `${faShort(game.statsFor('youtube').followers)} دنبال‌کننده · روز ${fa(game.day)}`;
      this.chMeta.setText(this.chMeta.full);
      this.chSub.setPosition(cx, faceY + faceS / 2 + 56);
      this.chSub.full = `${fa(game.statsFor('youtube').views)} بازدید روی کانال`;
      this.chSub.setText(this.chSub.full);
      this.chBadge.setPosition(cx, faceY + faceS / 2 + 76);
      this.artistBtn.setVisible(true);
      this.artistBtn.setPosition(cx, faceY + faceS / 2 + 106);
      this.artistBtn.setSize(Math.min(176, w * 0.62), 30);
      this.artistBtn.text.setFontSize(view.width < 340 ? 9 : 10);
      this.vidCaption.setPosition(c.right, faceY + faceS / 2 + 136);
      const colW = (w - 12) / 2;
      const thumbH = colW * 0.5;
      this.chList.configure({
        top: faceY + faceS / 2 + 156,
        bottom: listBottom,
        left: c.left,
        right: c.right,
        rowH: thumbH + 46,
        gap: 8,
        active: true
      });
      if (!this.chList.items.length) {
        this.emptyHome.setVisible(true);
        this.emptyHome.place(cx, (faceY + faceS / 2 + 156 + listBottom) / 2 + 10, w - 44);
      }
      placeLoad({ left: c.left, right: c.right, top: faceY + faceS / 2 + 156, bottom: listBottom });
      return;
    }

    if (this.tab === 'stats') {
      this.statCards.forEach((card) => {
        [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(true));
      });
      const cardW = (w - 10) / 2;
      const cardH = 60;
      this.statCards.forEach((card, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = c.right - cardW / 2 - col * (cardW + 10);
        const y = top + 10 + row * (cardH + 10);
        card.gfx.clear();
        glass(card.gfx, x - cardW / 2, y - cardH / 2, cardW, cardH, 14, {
          tint: 0x14080d,
          alpha: 0.9,
          edge: RED_NUM,
          edgeAlpha: 0.35,
          lift: false
        });
        card.caption.setPosition(x + cardW / 2 - 14, y - 12);
        card.value.setPosition(x + cardW / 2 - 14, y + 10);
      });
      const hoursY = top + 10 + 2 * (cardH + 10) + 10;
      [this.hoursCaption, this.hoursNote].forEach((p) => p.setVisible(true));
      this.hoursCaption.setPosition(c.right, hoursY);
      this.hoursNote.setPosition(c.left, hoursY);
      this.hoursBarGfx.clear();
      this.hoursBarGfx.fillStyle(0xffffff, 0.1);
      this.hoursBarGfx.fillRoundedRect(c.left, hoursY + 16, w, 5, 2.5);
      this.hoursBarGfx.fillStyle(RED_NUM, 1);
      if (this.hoursT > 0) {
        this.hoursBarGfx.fillRoundedRect(c.left, hoursY + 16, Math.max(5, w * this.hoursT), 5, 2.5);
      }
      this.hoursBarGfx.setVisible(true);
      this.rpmNote.setPosition((c.left + c.right) / 2, hoursY + 34);
      this.rpmNote.setWordWrapWidth(w - 20);
      const rowsY = hoursY + 52;
      this.videoRows.forEach((row, i) => {
        if (!row.track) return;
        const y = rowsY + i * 30;
        if (y > listBottom) return;
        [row.title, row.views, row.barGfx].forEach((p) => p.setVisible(true));
        row.title.setPosition(c.right - 4, y);
        row.title.setWordWrapWidth(w * 0.62);
        row.views.setPosition(c.left, y);
        row.barGfx.clear();
        const barW = w * 0.3;
        row.barGfx.fillStyle(0xffffff, 0.1);
        row.barGfx.fillRoundedRect(c.left, y + 9, barW, 3, 1.5);
        row.barGfx.fillStyle(RED_NUM, 0.85);
        row.barGfx.fillRoundedRect(c.left, y + 9, Math.max(2, barW * row.pct), 3, 1.5);
      });
      placeLoad({ left: c.left, right: c.right, top, bottom: c.top + c.height - 24 }, 'page');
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
    placeLoad({ left: c.left, right: c.right, top: top + 34, bottom: c.top + c.height - 8 }, 'rows');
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
