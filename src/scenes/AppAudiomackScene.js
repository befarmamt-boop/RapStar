// Audiomack-like app — «اودیومک». Its own room: amber on black, a wordmark
// in the header with an upload pill, a row of text tabs lit by an amber
// underline, a big number-one trending card over a ranked list, a library
// list that filters by plays or by what is new and saves a track with its
// heart, a banner-shaped profile and amber figure tiles.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { tracksOn, trackColor, ago } from '../game/appdata.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass, hairline } from '../ui/glass.js';
import { tileArt, makePill } from '../ui/appkit.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createHoverLayer, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';
import { backChevron, noticePool, roomEmpty } from '../ui/appparts.js';

const AMBER = 0xffa200;
const AMBER_HEX = '#ffa200';
const INK = '#1a0f00';
const TABS = [
  { id: 'trend', name: 'ترند' },
  { id: 'library', name: 'کتابخانه' },
  { id: 'profile', name: 'پروفایل' },
  { id: 'stats', name: 'آمار' }
];
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR'];
const TREND_ROWS = 5;
const LIB_ROWS = 10;

export class AppAudiomackScene extends BaseScene {
  constructor() {
    super('AppAudiomack');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.tab = TABS.some((t) => t.id === data?.tab) ? data.tab : 'trend';
    this.sort = 'plays';
    this.saved = new Set();
    this.app = platformById('audiomack');

    this.back = backChevron(this, () => this.backPress());
    this.upload = makePill(this, {
      fill: AMBER,
      ink: INK,
      icon: 'upload',
      text: 'آپلود',
      size: 10,
      onPress: () => this.go('Studio')
    });
    this.searchBtn = makePill(this, {
      fill: 0x1c1a14,
      ink: PAL.ink,
      icon: 'search',
      size: 12,
      onPress: () => this.openDiscover()
    });
    this.brand = label(this, 0, 0, 'اودیومک', 17, PAL.ink, '800').setOrigin(1, 0.5);
    this.brandIcon = this.add.image(0, 0, 'icon-headphones').setDisplaySize(17, 17).setTint(AMBER);
    this.bellIcon = this.add.image(0, 0, 'icon-bell').setDisplaySize(16, 16).setTint(PAL.ink);
    this.bellZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.bellZone.on('pointerup', () => this.setTab('news'));
    this.bellCount = label(this, 0, 0, '۰', 8, INK, '800').setOrigin(0.5);

    // The tabs: plain words with an amber underline under the active one.
    this.tabGfx = this.add.graphics();
    this.tabItems = TABS.map((tab) => {
      const btn = { tab, x: 0, w: 0 };
      btn.zone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.zone.on('pointerup', () => {
        if (this.tapOk()) this.setTab(tab.id);
      });
      btn.lbl = label(this, 0, 0, tab.name, 12, PAL.inkFaint, '700').setOrigin(0.5, 0.5);
      return btn;
    });

    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };

    // ---- Trending: the number one card and the ranked list under it.
    this.hotGfx = add(this.add.graphics());
    this.hotRank = add(label(this, 0, 0, '۱', 26, AMBER_HEX, '800').setOrigin(1, 0.5));
    this.hotTag = add(label(this, 0, 0, 'داغ‌ترین', 9, PAL.inkFaint, '700').setOrigin(0, 0.5));
    this.hotTitle = add(label(this, 0, 0, '', 15, PAL.ink, '700').setOrigin(1, 0.5));
    this.hotMeta = add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5));
    this.hotPlay = add(this.add.image(0, 0, 'icon-play').setDisplaySize(15, 15).setTint(AMBER));
    this.hotZone = add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.hotZone.on('pointerup', () => {
      if (this.tapOk() && this.hotTrack) this.openTrack(this.hotTrack);
    });
    this.hotTitle.full = '';
    this.hotMeta.full = '';
    this.hotTrack = null;

    this.rankTitle = add(label(this, 0, 0, 'در حال داغ شدن', 13, PAL.ink, '700').setOrigin(1, 0.5));
    this.trendRows = [];
    for (let i = 0; i < TREND_ROWS; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        rank: add(label(this, 0, 0, '', 16, AMBER_HEX, '800').setOrigin(1, 0.5)),
        title: add(label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        play: add(this.add.image(0, 0, 'icon-circle-play').setDisplaySize(18, 18).setTint(AMBER)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        rect: null
      };
      row.title.full = '';
      row.meta.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk() && row.track) this.openTrack(row.track);
      });
      this.trendRows.push(row);
    }

    // ---- Library: the account's tracks, sorted and saved with a heart.
    this.sortPill = add(this.add.graphics());
    this.sortLbl = add(label(this, 0, 0, 'پربازدید', 10, PAL.inkDim, '700').setOrigin(1, 0.5));
    this.sortIcon = add(this.add.image(0, 0, 'icon-trending-up').setDisplaySize(12, 12).setTint(AMBER));
    this.sortZone = add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.sortZone.on('pointerup', () => this.flipSort());
    this.libRows = [];
    for (let i = 0; i < LIB_ROWS; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        title: add(label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        plays: add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5)),
        heart: add(this.add.image(0, 0, 'icon-heart').setDisplaySize(15, 15).setTint(AMBER)),
        heartZone: add(this.add.zone(0, 0, 34, 40).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        rect: null
      };
      row.title.full = '';
      row.meta.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk() && row.track) this.openTrack(row.track);
      });
      row.heartZone.on('pointerup', () => {
        if (this.tapOk() && row.track) this.toggleSave(row.track.id);
      });
      this.libRows.push(row);
    }

    // ---- Profile: a banner strip, the figure row and the artist page.
    this.proBanner = add(this.add.graphics());
    this.proName = add(label(this, 0, 0, '', 21, PAL.ink, '800').setOrigin(1, 0.5));
    this.proHandle = add(label(this, 0, 0, '', 10, AMBER_HEX, '700').setOrigin(1, 0.5));
    this.stats3 = [0, 1, 2].map(() => ({
      gfx: add(this.add.graphics()),
      caption: add(label(this, 0, 0, '', 9, PAL.inkFaint, '700').setOrigin(0.5, 0.5)),
      value: add(label(this, 0, 0, '۰', 18, AMBER_HEX, '800').setOrigin(0.5, 0.5))
    }));
    this.artistBtn = new Button(this, {
      text: 'صفحه‌ی هنرمند',
      icon: 'user',
      style: 'ghost',
      size: 10.5,
      height: 34,
      radius: 12,
      onPress: () => this.openArtist()
    });
    [this.artistBtn.gfx, this.artistBtn.text, this.artistBtn.icon, this.artistBtn.zone].forEach(add);

    // ---- Stats: four amber tiles and the earning bar.
    this.statCards = [0, 1, 2, 3].map(() => ({
      gfx: add(this.add.graphics()),
      caption: add(label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5)),
      value: add(label(this, 0, 0, '۰', 20, AMBER_HEX, '800').setOrigin(1, 0.5))
    }));
    this.moneyGfx = add(this.add.graphics());
    this.moneyCap = add(label(this, 0, 0, '', 10.5, PAL.inkDim, '700').setOrigin(1, 0.5));
    this.moneyNote = add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5));
    this.moneyBar = add(this.add.graphics());

    this.notices = noticePool(this, add, 12);

    this.empty = roomEmpty(this, this.app);
    this.hover = createHoverLayer(this);
    this.hotHover = { rect: null };
    this.hover.attach(
      this.hotZone,
      () => (this.hotHover.rect ? { ...this.hotHover.rect, top: this.hotHover.rect.top + this.content.y } : null),
      () => AMBER
    );
    this.trendRows.forEach((row) =>
      this.hover.attach(
        row.zone,
        () => (row.rect ? { ...row.rect, top: row.rect.top + this.content.y } : null),
        () => AMBER
      )
    );
    this.libRows.forEach((row) =>
      this.hover.attach(
        row.zone,
        () => (row.rect ? { ...row.rect, top: row.rect.top + this.content.y } : null),
        () => (row.track ? trackColor(game, row.track) : AMBER)
      )
    );

    this.scrollPage = new ScrollPage(this, {
      key: () => `Audiomack|${this.tab}|${this.sort}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'rows',
      rowH: 60,
      ms: 420,
      reveal: () => fadeIn(this, [this.content], { duration: 300 })
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-K', () => this.openDiscover());
    KEYS.forEach((key, i) => {
      if (TABS[i]) this.input.keyboard.on(`keydown-${key}`, () => this.setTab(TABS[i].id));
    });

    this.refresh();
    this.applyView(this.scale.gameSize);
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
    feel('tick');
    click(0.6);
    this.refresh();
  }

  flipSort() {
    if (this.leaving) return;
    this.sort = this.sort === 'plays' ? 'fresh' : 'plays';
    feel('tick');
    click(0.6);
    this.refresh();
  }

  toggleSave(id) {
    if (this.leaving) return;
    if (this.saved.has(id)) this.saved.delete(id);
    else this.saved.add(id);
    feel('pick');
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
    this.scene.start('Artist', { id: 'p', app: 'audiomack', from: 'AppAudiomack', tab: 'profile' });
  }

  openDiscover() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Discover', { app: 'audiomack' });
  }

  /// The tracks of the account in the order the library asks for.
  library() {
    const mine = tracksOn(game, 'audiomack');
    if (this.sort === 'fresh') {
      return [...mine].sort((a, b) => (b.releasedDay ?? 0) - (a.releasedDay ?? 0));
    }
    return mine;
  }

  refresh() {
    this.hud.refresh();
    const mine = tracksOn(game, 'audiomack');
    const stats = game.statsFor('audiomack');
    this.newsCount = this.notices.bind('audiomack');

    this.hotTrack = mine[0] ?? null;
    if (this.hotTrack) {
      this.hotTitle.full = this.hotTrack.title;
      this.hotTitle.setText(this.hotTitle.full);
      this.hotMeta.full = `استریم ${faShort(this.hotTrack.streams)} · روز ${fa(this.hotTrack.releasedDay ?? 1)}`;
      this.hotMeta.setText(this.hotMeta.full);
    }
    this.trendRows.forEach((row, i) => {
      const track = mine[i + 1] ?? null;
      row.track = track;
      if (!track) return;
      row.rank.setText(fa(i + 2));
      row.title.full = track.title;
      row.title.setText(track.title);
      row.meta.full = `${faShort(track.streams)} پخش · ${ago(game, track.releasedDay)}`;
      row.meta.setText(row.meta.full);
    });

    this.sortLbl.setText(this.sort === 'fresh' ? 'تازه‌ها' : 'پربازدید');
    this.sortIcon.setTexture(this.sort === 'fresh' ? 'icon-clock' : 'icon-trending-up');
    const list = this.library();
    this.libRows.forEach((row, i) => {
      const track = list[i] ?? null;
      row.track = track;
      if (!track) return;
      row.title.full = track.title;
      row.title.setText(track.title);
      row.meta.full = ago(game, track.releasedDay);
      row.meta.setText(row.meta.full);
      row.plays.setText(`${faShort(track.streams)} پخش`);
      const held = this.saved.has(track.id);
      row.heart.setTexture(held ? 'icon-heart' : 'icon-heart');
      row.heart.setTint(held ? AMBER : 0x77777f);
      row.heart.setAlpha(held ? 1 : 0.7);
    });

    this.proName.setText(game.name || 'بی‌نام');
    this.proHandle.setText(`@${(game.name || 'artist').replace(/\s+/g, '_')}`);
    const values = [fa(mine.length), faShort(stats.followers), faShort(stats.streams)];
    const captions = ['ترک', 'دنبال‌کننده', 'کل پخش'];
    this.stats3.forEach((cell, i) => {
      cell.caption.setText(captions[i]);
      cell.value.setText(values[i]);
    });

    const names = ['استریم کل', 'دنبال‌کننده', 'درآمد', 'در انتظار تسویه'];
    const nums = [stats.streams, stats.followers, stats.earnings, stats.pending];
    this.statCards.forEach((card, i) => {
      card.caption.setText(names[i]);
      card.value.setText(faShort(nums[i]));
    });
    const monetized = game.isMonetized('audiomack');
    this.monetized = monetized;
    this.moneyCap.full = monetized
      ? `درآمدزایی فعال · ${this.app.modelName}`
      : `درآمدزایی خاموش · شرط: ${this.app.monetize?.note ?? ''}`;
    this.moneyCap.setColor(monetized ? AMBER_HEX : '#ffc94a');
    this.moneyCap.setText(this.moneyCap.full);
    this.moneyNote.full = monetized
      ? `${fa(this.app.perStream)} پول هر ${this.app.unitName} · تسویه هر ${fa(this.app.payout.days)} روز`
      : 'حساب درآمد ندارد تا شرط کامل شود';
    this.moneyNote.setText(this.moneyNote.full);

    this.empty.set(`هنوز ترکی روی ${this.app.name} نداری.`, 'با «آپلود» اولین ترکت رو بساز و منتشرش کن.');
    this.empty.setVisible(mine.length === 0 && this.tab === 'trend');

    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const { width } = view;
    const w = c.right - c.left;
    const cx = (c.left + c.right) / 2;
    const narrow = width < 340;
    const short = view.height < 640;
    this.width = width;
    this.backdrop.layout(width, view.height);
    this.hud.layout(width);

    const headY = c.top + 18;
    this.back.setPosition(c.left + 19, headY);
    this.upload.place(c.left + 66, headY, 76, 30);
    this.upload.textObj.setFontSize(narrow ? 9 : 10);
    this.searchBtn.place(c.left + 122, headY, 32, 30);
    this.brand.setPosition(c.right - 28, headY);
    this.brand.setFontSize(narrow ? 15 : 17);
    this.brandIcon.setPosition(c.right - 10, headY);

    // The tabs with the amber underline under the active word, and the bell
    // on the left end.
    const tabY = c.top + 54;
    const bellX = c.left + 18;
    this.bellIcon.setPosition(bellX, tabY);
    fitZone(this.bellZone, bellX, tabY, 32, 34);
    this.bellCount.setText(fa(Math.min(9, this.newsCount)));
    this.bellCount.setVisible(this.newsCount > 0);
    this.bellCount.setPosition(bellX + 8, tabY - 9);
    const tabGap = 12;
    const tabW = Math.min(74, (w - 60 - tabGap * (TABS.length - 1)) / TABS.length);
    this.tabGfx.clear();
    if (this.newsCount > 0) {
      this.tabGfx.fillStyle(AMBER, 1);
      this.tabGfx.fillCircle(bellX + 8, tabY - 9, 7);
    }
    this.tabItems.forEach((item, i) => {
      const x = c.right - tabW / 2 - i * (tabW + tabGap);
      const active = item.tab.id === this.tab || (item.tab.id === 'trend' && this.tab === 'news');
      item.x = x;
      item.w = tabW;
      item.lbl.setPosition(x, tabY).setColor(active ? AMBER_HEX : PAL.inkFaint);
      item.lbl.setFontSize(narrow ? 10.5 : 12);
      fitZone(item.zone, x, tabY, tabW, 34);
      if (item.tab.id === this.tab) {
        this.tabGfx.fillStyle(AMBER, 1);
        this.tabGfx.fillRoundedRect(x - 18, tabY + 15, 36, 2.5, 1.25);
      }
    });

    const top = c.top + 78;
    const bottom = c.top + c.height - 8;
    const avail = Math.max(80, bottom - top);
    this.empty.place(cx, (top + bottom) / 2, w - 40);

    this.hover.clear();
    this.hideAll();

    let cursor = 0;
    if (this.tab === 'trend') {
      if (this.hotTrack) {
        const cardH = short ? 86 : 96;
        [this.hotGfx, this.hotRank, this.hotTag, this.hotTitle, this.hotMeta, this.hotPlay].forEach((p) =>
          p.setVisible(true)
        );
        this.hotZone.input.enabled = true;
        this.hotHover.rect = { left: c.left, top: cursor, width: w, height: cardH, radius: 18 };
        this.hotGfx.clear();
        glass(this.hotGfx, c.left, cursor, w, cardH, 18, {
          tint: 0x15130e,
          alpha: 0.92,
          edge: AMBER,
          edgeAlpha: 0.5,
          glow: AMBER,
          glowAlpha: 0.14,
          lift: false
        });
        const artS = cardH - 24;
        const artX = c.right - 12 - artS;
        tileArt(this.hotGfx, artX, cursor + 12, artS, trackColor(game, this.hotTrack), 12);
        this.hotRank.setPosition(artX - 12, cursor + cardH / 2);
        this.hotRank.setFontSize(narrow ? 22 : 26);
        const textRight = artX - 46;
        this.hotTag.setPosition(c.left + 14, cursor + 18);
        this.hotTitle.setPosition(textRight, cursor + cardH / 2 - 9);
        this.hotTitle.setFontSize(narrow ? 12.5 : 15);
        this.hotMeta.setPosition(textRight, cursor + cardH / 2 + 10);
        this.hotMeta.setFontSize(narrow ? 8.2 : 9.5);
        this.hotPlay.setPosition(c.left + 26, cursor + cardH - 20);
        const maxW = Math.max(60, textRight - (c.left + 40));
        fitLine(this.hotTitle, this.hotTitle.full, maxW);
        fitLine(this.hotMeta, this.hotMeta.full, maxW);
        fitZone(this.hotZone, c.left + w / 2, cursor + cardH / 2, w, cardH);
        cursor += cardH + 18;
      }

      this.rankTitle.setVisible(true);
      this.rankTitle.setPosition(c.right, cursor + 8);
      this.rankTitle.setFontSize(narrow ? 11.5 : 13);
      cursor += 24;
      const rowH = short ? 50 : 56;
      this.trendRows.forEach((row, i) => {
        if (!row.track) return;
        const y = cursor + i * (rowH + 6);
        const cy = y + rowH / 2;
        [row.gfx, row.rank, row.title, row.meta, row.play].forEach((p) => p.setVisible(true));
        row.zone.input.enabled = true;
        row.rect = { left: c.left, top: y, width: w, height: rowH, radius: 14 };
        row.gfx.clear();
        glass(row.gfx, c.left, y, w, rowH, 14, {
          tint: 0x111015,
          alpha: 0.8,
          edge: PAL.glassEdge,
          edgeAlpha: 0.16,
          lift: false,
          sheen: false
        });
        row.rank.setPosition(c.right - 12, cy);
        row.title.setPosition(c.right - 54, cy - 8);
        row.meta.setPosition(c.right - 54, cy + 9);
        row.title.setFontSize(narrow ? 10.5 : 12);
        row.meta.setFontSize(narrow ? 8.2 : 9);
        row.play.setPosition(c.left + 20, cy);
        const maxW = Math.max(60, (c.right - 54) - (c.left + 48));
        fitLine(row.title, row.title.full, maxW);
        fitLine(row.meta, row.meta.full, maxW);
        fitZone(row.zone, cx, cy, w, rowH);
      });
      cursor += TREND_ROWS * (rowH + 6);
    } else if (this.tab === 'library') {
      const pillW = Math.min(120, w * 0.36);
      this.sortPill.setVisible(true);
      this.sortLbl.setVisible(true);
      this.sortIcon.setVisible(true);
      this.sortPill.clear();
      this.sortPill.fillStyle(0x15130e, 0.9);
      this.sortPill.fillRoundedRect(c.right - pillW, cursor + 2, pillW, 30, 15);
      this.sortPill.lineStyle(1, AMBER, 0.36);
      this.sortPill.strokeRoundedRect(c.right - pillW + 0.5, cursor + 2.5, pillW - 1, 29, 14.5);
      this.sortLbl.setPosition(c.right - 18, cursor + 17);
      this.sortLbl.setFontSize(narrow ? 9 : 10);
      this.sortIcon.setPosition(c.right - pillW + 18, cursor + 17);
      this.sortZone.input.enabled = true;
      fitZone(this.sortZone, c.right - pillW / 2, cursor + 17, pillW, 34);
      cursor += 44;

      const rowH = short ? 52 : 58;
      this.libRows.forEach((row, i) => {
        if (!row.track) return;
        const y = cursor + i * (rowH + 6);
        const cy = y + rowH / 2;
        [row.gfx, row.title, row.meta, row.plays, row.heart].forEach((p) => p.setVisible(true));
        row.zone.input.enabled = true;
        row.heartZone.input.enabled = true;
        row.rect = { left: c.left, top: y, width: w, height: rowH, radius: 14 };
        row.gfx.clear();
        glass(row.gfx, c.left, y, w, rowH, 14, {
          tint: 0x111015,
          alpha: 0.8,
          edge: PAL.glassEdge,
          edgeAlpha: 0.16,
          lift: false,
          sheen: false
        });
        const artS = rowH - 20;
        const artX = c.right - 10 - artS;
        tileArt(row.gfx, artX, y + 10, artS, trackColor(game, row.track), 9);
        row.title.setPosition(artX - 10, cy - 8);
        row.meta.setPosition(artX - 10, cy + 9);
        row.title.setFontSize(narrow ? 10.5 : 12);
        row.meta.setFontSize(narrow ? 8.2 : 9);
        row.plays.setPosition(c.left + 42, cy);
        row.plays.setFontSize(narrow ? 8.2 : 9.5);
        row.heart.setPosition(c.left + 20, cy);
        fitZone(row.heartZone, c.left + 20, cy, 36, rowH);
        const maxW = Math.max(60, (artX - 10) - (c.left + 46 + row.plays.width + 10));
        fitLine(row.title, row.title.full, maxW);
        fitLine(row.meta, row.meta.full, maxW);
        fitZone(row.zone, cx, cy, w, rowH);
      });
      cursor += LIB_ROWS * (rowH + 6);
    } else if (this.tab === 'profile') {
      const bannerH = 86;
      [this.proBanner, this.proName, this.proHandle].forEach((p) => p.setVisible(true));
      this.stats3.forEach((cell) => [cell.gfx, cell.caption, cell.value].forEach((p) => p.setVisible(true)));
      this.artistBtn.setVisible(true);
      const g = this.proBanner;
      g.clear();
      glass(g, c.left, cursor, w, bannerH, 18, {
        tint: 0x15130e,
        alpha: 0.92,
        edge: AMBER,
        edgeAlpha: 0.4,
        lift: false
      });
      g.fillStyle(AMBER, 0.22);
      g.fillRoundedRect(c.left + 1, cursor + 1, w - 2, bannerH * 0.6, 17);
      for (let i = 0; i < 4; i += 1) {
        g.fillStyle(AMBER, 0.1 - i * 0.02);
        g.fillCircle(c.left + 44 + i * 34, cursor + bannerH - 16 - i * 7, 22 - i * 4);
      }
      this.proName.setPosition(c.right - 16, cursor + bannerH - 40);
      this.proName.setFontSize(narrow ? 17 : 21);
      fitLine(this.proName, this.proName.text, w - 32);
      this.proHandle.setPosition(c.right - 16, cursor + bannerH - 18);
      this.proHandle.setFontSize(narrow ? 8.8 : 10);
      fitLine(this.proHandle, this.proHandle.text, w - 32);
      cursor += bannerH + 12;

      const gap = 8;
      const cellW = (w - gap * 2) / 3;
      const cellH = 58;
      this.stats3.forEach((cell, i) => {
        const x = c.right - cellW - i * (cellW + gap);
        cell.gfx.clear();
        glass(cell.gfx, x, cursor, cellW, cellH, 14, { tint: 0x111015, alpha: 0.86, lift: false, sheen: false });
        cell.caption.setPosition(x + cellW / 2, cursor + 20);
        cell.caption.setFontSize(narrow ? 8 : 9);
        cell.value.setPosition(x + cellW / 2, cursor + 40);
        cell.value.setFontSize(narrow ? 15 : 18);
      });
      cursor += cellH + 12;
      this.artistBtn.setPosition(cx, cursor + 17);
      this.artistBtn.setSize(Math.min(190, w * 0.66), 34);
      this.artistBtn.text.setFontSize(narrow ? 9 : 10.5);
      cursor += 34;
    } else if (this.tab === 'stats') {
      [this.moneyGfx, this.moneyCap, this.moneyNote, this.moneyBar].forEach((p) => p.setVisible(true));
      this.statCards.forEach((card) => [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(true)));
      const gap = 8;
      const cardW = (w - gap) / 2;
      const cardH = 64;
      this.statCards.forEach((card, i) => {
        const col = i % 2;
        const rowAt = Math.floor(i / 2);
        const x = c.right - cardW - col * (cardW + gap);
        const y = cursor + rowAt * (cardH + gap);
        card.gfx.clear();
        glass(card.gfx, x, y, cardW, cardH, 14, { tint: 0x111015, alpha: 0.86, lift: false, sheen: false });
        card.gfx.fillStyle(AMBER, 0.9);
        card.gfx.fillRoundedRect(x + cardW - 3, y + 12, 2.5, cardH - 24, 1.25);
        card.caption.setPosition(x + cardW - 14, y + 21);
        card.caption.setFontSize(narrow ? 8.8 : 9.5);
        fitLine(card.caption, card.caption.text, cardW - 26);
        card.value.setPosition(x + cardW - 14, y + 44);
        card.value.setFontSize(narrow ? 17 : 20);
      });
      cursor += 2 * cardH + gap + 12;

      const moneyH = 74;
      this.moneyGfx.clear();
      glass(this.moneyGfx, c.left, cursor, w, moneyH, 16, { tint: 0x111015, alpha: 0.86, lift: false });
      this.moneyCap.setPosition(c.right - 16, cursor + 22);
      this.moneyCap.setFontSize(narrow ? 9.5 : 10.5);
      fitLine(this.moneyCap, this.moneyCap.full, w - 32);
      this.moneyNote.setPosition(c.left + 16, cursor + 46);
      this.moneyNote.setFontSize(narrow ? 8.2 : 9);
      fitLine(this.moneyNote, this.moneyNote.full, w - 32);
      this.moneyBar.clear();
      const barW = w - 32;
      this.moneyBar.fillStyle(PAL.panelAlt, 1);
      this.moneyBar.fillRoundedRect(c.left + 16, cursor + 60, barW, 4, 2);
      if (this.monetized) {
        this.moneyBar.fillStyle(AMBER, 1);
        this.moneyBar.fillRoundedRect(c.left + 16, cursor + 60, barW, 4, 2);
      }
      cursor += moneyH;
    } else {
      const rowH = short ? 62 : 68;
      this.notices.rows.forEach((row, i) => {
        if (!row.item) return;
        [row.gfx, row.iconBg, row.icon, row.title, row.note, row.day].forEach((p) => p.setVisible(true));
        const y = cursor + i * (rowH + 6);
        const cy = y + rowH / 2;
        row.gfx.clear();
        glass(row.gfx, c.left, y, w, rowH, 14, {
          tint: 0x111015,
          alpha: 0.82,
          edge: PAL.glassEdge,
          edgeAlpha: 0.18,
          lift: false,
          sheen: false
        });
        row.iconBg.clear();
        row.iconBg.fillStyle(AMBER, 0.16);
        row.iconBg.fillRoundedRect(c.right - 42, cy - 16, 32, 32, 10);
        row.icon.setDisplaySize(12, 12);
        row.icon.setPosition(c.right - 26, cy);
        row.title.setPosition(c.right - 52, cy - 10);
        row.note.setPosition(c.right - 52, cy + 10);
        row.title.setFontSize(narrow ? 10.5 : 11.5);
        row.note.setFontSize(narrow ? 8.8 : 9.5);
        row.day.setPosition(c.left + 14, cy - 10);
        fitLine(row.title, row.title.full, w - 100);
        fitLine(row.note, row.note.full, w - 100);
      });
      cursor += this.notices.rows.filter((row) => row.item).length * (rowH + 6);
    }

    const total = Math.max(0, cursor + 4);
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;
    this.scrollPage.configure({ top: this.contentTop, bottom, contentHeight: total, active: true });
    this.content.y = this.contentTop - this.scrollPage.core.offset;
  }

  hideAll() {
    const hide = (parts) => parts.forEach((p) => p?.setVisible(false));
    hide([
      this.hotGfx,
      this.hotRank,
      this.hotTag,
      this.hotTitle,
      this.hotMeta,
      this.hotPlay,
      this.rankTitle,
      this.sortPill,
      this.sortLbl,
      this.sortIcon,
      this.proBanner,
      this.proName,
      this.proHandle,
      this.moneyGfx,
      this.moneyCap,
      this.moneyNote,
      this.moneyBar
    ]);
    this.hotZone.input.enabled = false;
    this.hotHover.rect = null;
    this.sortZone.input.enabled = false;
    this.trendRows.forEach((r) => {
      hide([r.gfx, r.rank, r.title, r.meta, r.play]);
      r.zone.input.enabled = false;
    });
    this.libRows.forEach((r) => {
      hide([r.gfx, r.title, r.meta, r.plays, r.heart]);
      r.zone.input.enabled = false;
      r.heartZone.input.enabled = false;
      r.rect = null;
    });
    this.stats3.forEach((c) => hide([c.gfx, c.caption, c.value]));
    this.statCards.forEach((c) => hide([c.gfx, c.caption, c.value]));
    this.artistBtn.setVisible(false);
    this.notices.rows.forEach((r) => hide([r.gfx, r.iconBg, r.icon, r.title, r.note, r.day]));
  }
}
