// کلاود‌ویو — the SoundCloud-like app. Orange, waveforms, a play button in
// front of every track: the stream is a list of rows you can almost hear, the
// profile sits on a rounded-square avatar, the stats read like the fan-powered
// ledger the platform keeps, and the inbox is a plain list of what happened.
// Its own layout, its own look — none of another app's chrome.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { tracksOn, notifications, ago, stageName } from '../game/appdata.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faDecimal, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { waveBars, makeTabs, makePill } from '../ui/appkit.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createHoverLayer, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const ORANGE = '#ffa25c';
const ORANGE_NUM = 0xffa25c;

export class AppCloudviewScene extends BaseScene {
  constructor() {
    super('AppCloudview');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.tab = ['stream', 'profile', 'stats', 'news'].includes(data?.tab) ? data.tab : 'stream';
    this.sort = 'plays';
    this.page = 0;
    this.app = platformById('soundcloud');

    // The header: back out, the wordmark, a sort pill, the publish action and
    // the bell.
    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 34,
      height: 28,
      radius: 9,
      onPress: () => this.backPress()
    });
    this.brandIcon = this.add.image(0, 0, 'icon-cloud').setDisplaySize(17, 17).setTint(ORANGE_NUM);
    this.brand = label(this, 0, 0, 'کلاود‌ویو', 15, PAL.ink, '800').setOrigin(1, 0.5);
    this.sortGfx = this.add.graphics();
    this.sortIcon = this.add.image(0, 0, 'icon-trending-up').setDisplaySize(12, 12).setTint(ORANGE_NUM);
    this.sortLabel = label(this, 0, 0, 'پربازدید', 10, PAL.inkDim, '600').setOrigin(0, 0.5);
    this.sortZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.sortZone.on('pointerup', () => this.cycleSort());
    this.publish = makePill(this, {
      fill: ORANGE_NUM,
      ink: '#1a0e04',
      icon: 'plus',
      text: 'انتشار',
      size: 10,
      onPress: () => this.go('Studio')
    });
    // The door into the platform's discovery page: playlists, artists and
    // the tracks trending today, all from what is actually out.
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
    this.bellCount = label(this, 0, 0, '۰', 8, '#1a0e04', '800').setOrigin(0.5);

    // SoundCloud runs its tabs as one continuous segmented bar.
    this.tabs = makeTabs(
      this,
      [
        { id: 'stream', name: 'استریم', pick: (id) => this.setTab(id) },
        { id: 'profile', name: 'پروفایل', pick: (id) => this.setTab(id) },
        { id: 'stats', name: 'آمار', pick: (id) => this.setTab(id) },
        { id: 'news', name: 'اعلان‌ها', pick: (id) => this.setTab(id) }
      ],
      { activeFill: ORANGE_NUM, activeInk: '#1a0e04', ink: '#9a9aa4', height: 28, pill: false }
    );

    // ---- stream: rows with a play circle and a waveform each.
    this.rows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => ({
      gfx: this.add.graphics(),
      playGfx: this.add.graphics(),
      playIcon: this.add.image(0, 0, 'icon-play').setDisplaySize(11, 11).setTint(ORANGE_NUM),
      waveGfx: this.add.graphics(),
      title: label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(1, 0.5),
      meta: label(this, 0, 0, '', 9, PAL.inkFaint, '500').setOrigin(1, 0.5),
      heart: this.add.image(0, 0, 'icon-heart').setDisplaySize(10, 10).setTint(ORANGE_NUM),
      saves: label(this, 0, 0, '', 9, PAL.inkDim, '600').setOrigin(0, 0.5),
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
      track: null
    }));
    this.rows.forEach((row) =>
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.openTrack(row.track);
      })
    );
    this.emptyRows = createEmptyState(this, { icon: 'list-music', color: ORANGE_NUM });
    this.emptyRows.set(`هنوز ترکی روی کلاود‌ویو نداری.`, 'اول یه ترک منتشر کن تا اینجا بیاد.');

    this.streamList = new VirtualList(this, {
      pool: this.rows,
      rowH: 72,
      gap: 6,
      chunk: 10,
      key: () => `Cloudview|stream|${this.sort}`,
      parts: (row) => [
        row.gfx,
        row.playGfx,
        row.playIcon,
        row.waveGfx,
        row.title,
        row.meta,
        row.heart,
        row.saves,
        row.zone
      ],
      bind: (row, track) => this.bindStream(row, track),
      layoutRow: (row, left, y, w, rowH) => this.layoutStream(row, left, y, w, rowH)
    });

    // ---- profile.
    this.face = createPortrait(this, 'cloudview-face', 300, 300);
    this.faceImg = this.add.image(0, 0, 'cloudview-face');
    this.faceRing = this.add.graphics();
    this.proName = label(this, 0, 0, '', 19, PAL.ink, '800').setOrigin(1, 0.5);
    this.proRank = label(this, 0, 0, '', 10, '#ffc94a', '700').setOrigin(1, 0.5);
    this.stripGfx = this.add.graphics();
    this.strip = [
      { key: 'طرفدار', get: () => game.statsFor('soundcloud').followers },
      { key: 'ترک', get: () => tracksOn(game, 'soundcloud').length }
    ].map((cell) => ({
      ...cell,
      caption: label(this, 0, 0, cell.key, 9, PAL.inkFaint, '600').setOrigin(0.5),
      value: label(this, 0, 0, '۰', 16, ORANGE, '800').setOrigin(0.5)
    }));
    this.badge = label(this, 0, 0, '', 9.5, ORANGE, '700').setOrigin(0.5);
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
    this.proCaption = label(this, 0, 0, 'ترک‌ها', 12, PAL.ink, '700').setOrigin(1, 0.5);
    this.proRows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => ({
      waveGfx: this.add.graphics(),
      title: label(this, 0, 0, '', 11, PAL.ink, '600').setOrigin(1, 0.5),
      plays: label(this, 0, 0, '', 9, PAL.inkFaint, '500').setOrigin(0, 0.5),
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
      track: null
    }));
    this.proRows.forEach((row) =>
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.openTrack(row.track);
      })
    );
    this.proList = new VirtualList(this, {
      pool: this.proRows,
      rowH: 46,
      gap: 4,
      chunk: 10,
      key: () => 'Cloudview|profile',
      parts: (row) => [row.waveGfx, row.title, row.plays, row.zone],
      bind: (row, track) => this.bindProfileRow(row, track),
      layoutRow: (row, left, y, w, rowH) => this.layoutProfileRow(row, left, y, w, rowH)
    });

    // ---- stats.
    this.statCards = [
      { key: 'پخش' },
      { key: 'طرفدار' },
      { key: 'درآمد' },
      { key: 'در انتظار' }
    ].map((card) => ({
      ...card,
      gfx: this.add.graphics(),
      caption: label(this, 0, 0, card.key, 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
      value: label(this, 0, 0, '۰', 18, ORANGE, '800').setOrigin(1, 0.5)
    }));
    this.fanNote = label(this, 0, 0, '', 9.5, ORANGE, '600').setOrigin(1, 0.5);
    this.fanSub = label(this, 0, 0, '', 9, PAL.inkFaint, '500').setOrigin(1, 0.5);
    this.statsRows = [0, 1, 2, 3].map(() => ({
      waveGfx: this.add.graphics(),
      title: label(this, 0, 0, '', 10.5, PAL.ink, '600').setOrigin(1, 0.5),
      note: label(this, 0, 0, '', 9, PAL.inkFaint, '500').setOrigin(0, 0.5),
      barGfx: this.add.graphics(),
      track: null
    }));

    // ---- news.
    this.newsCaption = label(this, 0, 0, 'اعلان‌های کلاود‌ویو', 14, PAL.ink, '700').setOrigin(1, 0.5);
    this.newsRows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => ({
      gfx: this.add.graphics(),
      dot: this.add.circle(0, 0, 3.5, ORANGE_NUM),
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
      key: () => 'Cloudview|news',
      parts: (row) => [row.gfx, row.dot, row.icon, row.title, row.note, row.day],
      bind: (row, item) => this.bindNews(row, item),
      layoutRow: (row, left, y, w, rowH) => this.layoutNews(row, left, y, w, rowH)
    });

    // The hover light on every row and the loading skeleton the app opens
    // on, in the app's own orange over the game's glass.
    this.hover = createHoverLayer(this);
    this.rows.forEach((row) =>
      this.hover.attach(row.zone, () => row.rect, () => (row.rect ? ORANGE_NUM : PAL.violetHi))
    );
    this.proRows.forEach((row) =>
      this.hover.attach(row.zone, () => row.rect, () => (row.track ? trackColor(game, row.track) : ORANGE_NUM))
    );

    beginLoad(this, {
      kind: 'rows',
      rowH: 72,
      ms: 420,
      reveal: () =>
        fadeIn(
          this,
          [
            this.faceImg,
            this.proName,
            this.proRank,
            this.proCaption,
            this.fanNote,
            this.emptyRows.container,
            ...revealParts(this.rows, (row) => this.streamList.rowParts(row)),
            ...revealParts(this.proRows, (row) => this.proList.rowParts(row)),
            ...revealParts(this.newsRows, (row) => this.newsList.rowParts(row))
          ],
          { duration: 300, gap: 12 }
        )
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-K', () => this.openDiscover());
    this.input.keyboard.on('keydown-ONE', () => this.setTab('stream'));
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

  cycleSort() {
    this.sort = this.sort === 'plays' ? 'fresh' : 'plays';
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
    this.scene.start('Artist', { id: 'p', app: 'soundcloud', from: 'AppCloudview', tab: 'profile' });
  }

  openDiscover() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Discover', { app: 'soundcloud' });
  }

  /// The stream list, in the order the sort pill asks for.
  feed() {
    const mine = tracksOn(game, 'soundcloud');
    if (this.sort === 'fresh') return [...mine].sort((a, b) => (b.releasedDay ?? 0) - (a.releasedDay ?? 0));
    return mine;
  }

  /// What the track pulled the day just gone: the figure the wave's lit part
  /// reads against.
  recent(track) {
    return (track.days ?? []).slice(-1).reduce((sum, d) => sum + (d.streams || 0), 0);
  }

  bindStream(row, track) {
    row.track = track;
    row.title.setText(track.title);
    row.title.full = track.title;
    row.meta.setText(`${faShort(track.streams)} پخش · ${stageName(track)} · ${ago(game, track.releasedDay)}`);
    row.meta.full = row.meta.text;
    row.saves.setText(faShort(track.saves ?? 0));
    row.seed = track.id;
    row.pct = Math.max(0.04, Math.min(1, this.recent(track) / Math.max(1, track.peakStreams || 1)));
  }

  layoutStream(row, left, y, w, rowH) {
    const cy = y + rowH / 2;
    row.rect = { left, top: y, width: w, height: rowH, radius: 14 };
    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 14, {
      tint: PAL.glass,
      alpha: 0.78,
      edge: ORANGE_NUM,
      edgeAlpha: 0.3,
      lift: false
    });
    // The play circle: orange ring, darker core, the triangle on top.
    row.playGfx.clear();
    row.playGfx.fillStyle(ORANGE_NUM, 0.18);
    row.playGfx.fillCircle(left + w - 27, cy, 18);
    row.playGfx.lineStyle(1.6, ORANGE_NUM, 0.9);
    row.playGfx.strokeCircle(left + w - 27, cy, 18);
    row.playIcon.setPosition(left + w - 26, cy);
    row.waveGfx.clear();
    waveBars(row.waveGfx, left + w - 54, cy - 8, w - 132, 22, row.seed, row.pct, ORANGE_NUM, 1);
    row.title.setPosition(left + w - 54, cy + 21);
    row.meta.setPosition(left + w - 54, cy - 19);
    row.heart.setPosition(left + 8, cy + 21);
    row.saves.setPosition(left + 16, cy + 21);
    this.fit(row.title, row.title.full ?? row.title.text, w - 150);
    this.fit(row.meta, row.meta.full ?? row.meta.text, w - 150);
    fitZone(row.zone, left + w / 2, cy, w, rowH);
  }

  bindProfileRow(row, track) {
    row.track = track;
    row.title.setText(track.title);
    row.title.full = track.title;
    row.plays.setText(`${faShort(track.streams)} پخش`);
    row.seed = track.id;
    row.pct = Math.max(0.04, Math.min(1, this.recent(track) / Math.max(1, track.peakStreams || 1)));
  }

  layoutProfileRow(row, left, y, w, rowH) {
    const cy = y + rowH / 2;
    row.rect = { left, top: y, width: w, height: rowH, radius: 12 };
    row.waveGfx.clear();
    waveBars(row.waveGfx, left + w - 64, cy - 9, w - 96, 16, row.seed, row.pct, ORANGE_NUM, 1);
    row.title.setPosition(left + w - 64, cy + 12);
    row.plays.setPosition(left, cy);
    this.fit(row.title, row.title.full ?? row.title.text, w - 110);
    fitZone(row.zone, left + w / 2, cy, w, rowH);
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
    this.emptyRows.set(`هنوز ترکی روی ${this.app.name} نداری.`, 'اول یه ترک منتشر کن تا اینجا بیاد.');
    this.face.show(game.gender, game.look, 'bust');
    this.proName.setText(game.name || 'بی‌نام');
    this.proRank.setText(game.rank);
    this.newsItems = notifications(game, 'soundcloud');
    this.bellCount.setText(fa(Math.min(9, this.newsItems.length)));
    this.sortLabel.setText(this.sort === 'fresh' ? 'تازه‌ها' : 'پربازدید');

    const stats = game.statsFor('soundcloud');
    this.statCards.forEach((card, i) => {
      card.value.setText(faShort([stats.streams, stats.followers, stats.earnings, stats.pending][i]));
    });
    const monetized = game.isMonetized('soundcloud');
    this.fanNote.full = monetized ? 'درآمدزایی فعاله · Fan-powered' : 'درآمدزایی خاموش';
    this.fanNote.setColor(monetized ? ORANGE : '#ffc94a');
    this.fanNote.setText(this.fanNote.full);
    this.fanSub.full = monetized
      ? 'هر ذخیره و اشتراک مستقیم پول می‌شود · سهم هنرمند ۷۰٪'
      : `شرط: ۱۰۰ طرفدار و مالکیت ترک اصلی · سهم هنرمند ${fa(Math.round(this.app.share * 100))}٪`;
    this.fanSub.setText(this.fanSub.full);

    this.badge.full = monetized ? 'حساب درآمدزا' : 'حساب مستقل';
    this.badge.setText(this.badge.full);

    // The stats list: every track's own little ledger row.
    const statsRowList = tracksOn(game, 'soundcloud').slice(0, 4);
    this.statsRows.forEach((row, i) => {
      const track = statsRowList[i] ?? null;
      row.track = track;
      const vis = Boolean(track);
      [row.waveGfx, row.title, row.note, row.barGfx].forEach((part) => part.setVisible(vis));
      if (!vis) return;
      row.title.full = track.title;
      row.title.setText(row.title.full);
      const part = (track.saves ?? 0) + (track.shares ?? 0) + 1;
      const total = stats.streams || 1;
      row.pct = Math.max(0.04, Math.min(1, (Number(track.streams) || 0) / Math.max(1, total)));
      row.note.full = `${faShort(track.streams)} پخش · ${faShort(track.saves ?? 0)} ذخیره · ${stageName(track)}`;
      row.note.setText(row.note.full);
      row.seed = track.id;
    });

    this.streamList.setItems(this.feed());
    this.proList.setItems(tracksOn(game, 'soundcloud'));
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

    const headY = c.top + 16;
    this.back.setPosition(c.left + 17, headY);
    this.brandIcon.setPosition(c.right - 10, headY);
    this.brand.setPosition(c.right - 28 - this.brand.width, headY);
    this.publish.place(c.left + 90, headY, 72, 28);
    const bellX = c.left + 148;
    this.bellIcon.setPosition(bellX, headY);
    fitZone(this.bellZone, bellX, headY, 34, 34);
    this.bellGfx.clear();
    this.bellCount.setVisible(false);
    if (this.newsItems?.length) {
      this.bellGfx.fillStyle(ORANGE_NUM, 1);
      this.bellGfx.fillCircle(bellX + 7, headY - 7, 7);
      this.bellCount.setPosition(bellX + 7, headY - 7);
      this.bellCount.setVisible(true);
    }

    // The segmented bar: one container, the active segment filled orange.
    const tabY = c.top + 50;
    const names = this.tabs.items;
    const tw = Math.min(92, (w - 20) / 4);
    this.tabsBarGfx = this.tabsBarGfx ?? this.add.graphics();
    this.tabsBarGfx.clear();
    this.tabsBarGfx.fillStyle(0x000000, 0.35);
    this.tabsBarGfx.fillRoundedRect(c.right - tw * 4 - 18, tabY - 14, tw * 4 + 18, 28, 9);
    [...names].forEach((tab, i) => {
      this.tabs.place(names.indexOf(tab), c.right - tw / 2 - 4 - i * tw, tabY, tw - 8, 24);
    });

    const top = c.top + 86;
    const listBottom = c.top + c.height - (this.tab === 'news' ? 40 : 20);

    this.rows.forEach((row) => {
      [row.gfx, row.playGfx, row.playIcon, row.waveGfx, row.title, row.meta, row.heart, row.saves].forEach((p) =>
        p.setVisible(false)
      );
      row.zone.input.enabled = false;
    });
    this.emptyRows.setVisible(false);
    this.hover.clear();
    const placeLoad = (r, kind = 'rows', rowH = 72) => {
      if (this.skeleton) this.skeleton.place(r, { kind, rowH });
    };
    const cx = (c.left + c.right) / 2;
    const mineCount = tracksOn(game, 'soundcloud').length;
    [this.faceImg, this.faceRing, this.proName, this.proRank, this.stripGfx, this.badge, this.proCaption].forEach((p) =>
      p.setVisible(false)
    );
    this.artistBtn.setVisible(false);
    this.strip.forEach((cell) => {
      [cell.caption, cell.value].forEach((p) => p.setVisible(false));
    });
    this.proRows.forEach((row) => {
      [row.waveGfx, row.title, row.plays].forEach((p) => p.setVisible(false));
      row.zone.input.enabled = false;
    });
    this.statCards.forEach((card) => {
      [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(false));
    });
    [this.fanNote, this.fanSub].forEach((p) => p.setVisible(false));
    this.statsRows.forEach((row) => {
      [row.waveGfx, row.title, row.note, row.barGfx].forEach((p) => p.setVisible(false));
    });
    this.newsRows.forEach((row) => {
      [row.gfx, row.dot, row.icon, row.title, row.note, row.day].forEach((p) => p.setVisible(false));
    });
    // The sort pill belongs to the stream list.
    [this.sortGfx, this.sortIcon, this.sortLabel].forEach((p) => p.setVisible(false));
    this.discoverBtn.setVisible(false);
    this.streamList.configure({ top: 0, bottom: 0, active: false });
    this.proList.configure({ top: 0, bottom: 0, active: false });
    this.newsList.configure({ top: 0, bottom: 0, active: false });

    const drawWave = (gfx, x, y, waveW, h, track, played) => {
      gfx.clear();
      waveBars(gfx, x, y, waveW, h, track.id, played, ORANGE_NUM, 1);
    };

    if (this.tab === 'stream') {
      // The sort pill lives with the list it sorts.
      const sortW = Math.min(150, w * 0.42);
      const sortY = c.top + 104;
      this.sortGfx.clear();
      this.sortGfx.fillStyle(0x000000, 0.5);
      this.sortGfx.fillRoundedRect(c.right - sortW, sortY - 13, sortW, 26, 13);
      this.sortGfx.lineStyle(1, ORANGE_NUM, 0.4);
      this.sortGfx.strokeRoundedRect(c.right - sortW + 0.5, sortY - 12.5, sortW - 1, 25, 12);
      this.sortIcon.setPosition(c.right - 13, sortY);
      this.sortLabel.setPosition(c.right - 22, sortY);
      this.sortLabel.setOrigin(1, 0.5);
      fitZone(this.sortZone, c.right - sortW / 2, sortY, sortW, 26);
      this.sortGfx.setVisible(true);
      this.sortIcon.setVisible(true);
      this.sortLabel.setVisible(true);
      this.discoverBtn.setVisible(true);
      this.discoverBtn.setPosition(c.left + 44, sortY);
      this.discoverBtn.setSize(80, 28);
      this.discoverBtn.text.setFontSize(width < 340 ? 9 : 10);

      if (!this.streamList.items.length) {
        this.emptyRows.setVisible(true);
        this.emptyRows.place(cx, c.top + 200, w - 44);
        placeLoad({ left: c.left, right: c.right, top: c.top + 126, bottom: listBottom });
        return;
      }
      this.streamList.configure({
        top: c.top + 126,
        bottom: listBottom,
        left: c.left,
        right: c.right,
        rowH: 72,
        gap: 6,
        active: true
      });
      placeLoad({ left: c.left, right: c.right, top: c.top + 126, bottom: listBottom });
      return;
    }

    if (this.tab === 'profile') {
      [this.faceImg, this.faceRing, this.proName, this.proRank, this.stripGfx, this.badge, this.proCaption].forEach((p) =>
        p.setVisible(true)
      );
      const cx = (c.left + c.right) / 2;
      const faceS = 100;
      const faceY = top + faceS / 2 + 4;
      this.faceImg.setPosition(cx, faceY).setDisplaySize(faceS, faceS);
      this.faceRing.clear();
      this.faceRing.lineStyle(2.2, ORANGE_NUM, 0.9);
      this.faceRing.strokeRoundedRect(cx - faceS / 2 - 4, faceY - faceS / 2 - 4, faceS + 8, faceS + 8, 22);
      this.proName.setPosition(cx, faceY + faceS / 2 + 18);
      this.proRank.setPosition(cx, faceY + faceS / 2 + 37);
      this.badge.setPosition(cx, faceY + faceS / 2 + 55);
      const stripY = faceY + faceS / 2 + 82;
      this.stripGfx.clear();
      this.stripGfx.fillStyle(0xffffff, 0.05);
      this.stripGfx.fillRoundedRect(c.left, stripY - 20, w, 44, 12);
      this.strip.forEach((cell, i) => {
        [cell.caption, cell.value].forEach((p) => p.setVisible(true));
        const x = c.right - w / 4 - i * (w / 2);
        cell.value.setText(faShort(cell.get()));
        cell.value.setPosition(x, stripY);
        cell.caption.setPosition(x, stripY + 15);
      });
      this.artistBtn.setVisible(true);
      this.artistBtn.setPosition(cx, stripY + 52);
      this.artistBtn.setSize(Math.min(176, w * 0.62), 30);
      this.artistBtn.text.setFontSize(view.width < 340 ? 9 : 10);
      this.proCaption.setPosition(c.right, stripY + 84);
      this.proList.configure({
        top: stripY + 98,
        bottom: listBottom,
        left: c.left,
        right: c.right,
        rowH: 46,
        gap: 4,
        active: true
      });
      this.emptyRows.setVisible(mineCount === 0);
      if (mineCount === 0) {
        this.emptyRows.place(cx, (stripY + 98 + listBottom) / 2 + 10, w - 44);
      }
      placeLoad({ left: c.left, right: c.right, top: stripY + 98, bottom: listBottom }, 'rows', 46);
      return;
    }

    if (this.tab === 'stats') {
      this.statCards.forEach((card) => {
        [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(true));
      });
      const cardW = (w - 10) / 2;
      const cardH = 58;
      this.statCards.forEach((card, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = c.right - cardW / 2 - col * (cardW + 10);
        const y = top + 10 + row * (cardH + 10);
        card.gfx.clear();
        glass(card.gfx, x - cardW / 2, y - cardH / 2, cardW, cardH, 14, {
          tint: 0x160c05,
          alpha: 0.9,
          edge: ORANGE_NUM,
          edgeAlpha: 0.4,
          lift: false
        });
        card.caption.setPosition(x + cardW / 2 - 14, y - 12);
        card.value.setPosition(x + cardW / 2 - 14, y + 10);
      });
      const noteY = top + 10 + 2 * (cardH + 10) + 10;
      [this.fanNote, this.fanSub].forEach((p) => p.setVisible(true));
      this.fanNote.setPosition(c.right, noteY);
      this.fanSub.setPosition(c.right, noteY + 18);
      this.fanSub.setWordWrapWidth(w);
      const rowsY = noteY + 40;
      const total = Math.max(1, game.statsFor('soundcloud').streams);
      this.statsRows.forEach((row, i) => {
        if (!row.track) return;
        const y = rowsY + i * 42;
        if (y > listBottom) return;
        [row.waveGfx, row.title, row.note, row.barGfx].forEach((p) => p.setVisible(true));
        row.waveGfx.clear();
        waveBars(row.waveGfx, c.right - w * 0.34, y - 8, w * 0.3, 14, row.seed, 1, ORANGE_NUM, 0.8);
        row.title.setPosition(c.right - w * 0.38, y);
        row.title.setWordWrapWidth(w * 0.55);
        row.note.setPosition(c.left, y - 6);
        row.barGfx.clear();
        row.barGfx.fillStyle(0xffffff, 0.1);
        row.barGfx.fillRoundedRect(c.left, y + 8, w * 0.3, 3, 1.5);
        row.barGfx.fillStyle(ORANGE_NUM, 0.85);
        row.barGfx.fillRoundedRect(c.left, y + 8, Math.max(2, w * 0.3 * row.pct), 3, 1.5);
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
