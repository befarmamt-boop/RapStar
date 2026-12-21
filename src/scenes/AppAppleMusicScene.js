// Apple Music-like app — «اپل موزیک». Its own iOS-shaped room: a big bold
// title, a pink-red accent on black, square art with small rounded corners,
// a bottom tab bar with five icons, Listen Now with one big top pick over a
// grid of next covers, a numbered top-songs list on the artist page, a
// library list with the length of every track, and a replay-shaped stats
// card. Nothing here repeats another app's chrome.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { tracksOn, trackColor, stageName, ago, trackSeconds } from '../game/appdata.js';
import { BaseScene } from './BaseScene.js';
import { Button, label, shift } from '../ui/Button.js';
import { fa, faShort, faTime } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass, hairline } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { tileArt, makePill } from '../ui/appkit.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createHoverLayer, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';
import { safeBottom } from '../ui/view.js';
import { backChevron, noticePool, roomEmpty } from '../ui/appparts.js';

const ACCENT = 0xfa5c73;
const ACCENT_HEX = '#fa5c73';
const INK = '#1a0508';
const TABS = [
  { id: 'listen', name: 'گوش بده', icon: 'house', title: 'گوش بده' },
  { id: 'artist', name: 'هنرمند', icon: 'user', title: 'هنرمند' },
  { id: 'library', name: 'کتابخانه', icon: 'library', title: 'کتابخانه' },
  { id: 'stats', name: 'آمار', icon: 'activity', title: 'آمار' },
  { id: 'news', name: 'اعلان', icon: 'bell', title: 'اعلان‌ها' }
];
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'];
const TILES = 4;
const TOP_ROWS = 5;
const LIB_ROWS = 12;
const BAR_H = 54;

export class AppAppleMusicScene extends BaseScene {
  constructor() {
    super('AppAppleMusic');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.tab = TABS.some((t) => t.id === data?.tab) ? data.tab : 'listen';
    this.app = platformById('applemusic');

    this.back = backChevron(this, () => this.backPress());
    this.plusBtn = makePill(this, {
      fill: ACCENT,
      ink: INK,
      icon: 'plus',
      size: 12,
      onPress: () => this.go('Studio')
    });
    this.searchBtn = makePill(this, {
      fill: 0x1c1c21,
      ink: PAL.ink,
      icon: 'search',
      size: 12,
      onPress: () => this.openDiscover()
    });
    this.heading = label(this, 0, 0, 'گوش بده', 23, PAL.ink, '800').setOrigin(1, 0.5);

    // The bottom tab bar: five icons in the iOS shape, the active one in
    // the app's pink-red.
    this.barGfx = this.add.graphics();
    this.tabs = TABS.map((tab) => {
      const zone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => {
        if (this.tapOk()) this.setTab(tab.id);
      });
      return {
        tab,
        zone,
        icon: this.add.image(0, 0, `icon-${tab.icon}`).setDisplaySize(20, 20),
        lbl: label(this, 0, 0, tab.name, 8.5, PAL.inkFaint, '600').setOrigin(0.5, 0.5)
      };
    });

    // The page scrolls as one sheet; each tab fills it in its own shape.
    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };

    // ---- Listen Now: one big top pick over a grid of next covers.
    this.heroGfx = add(this.add.graphics());
    this.heroPlay = add(this.add.image(0, 0, 'icon-play').setDisplaySize(16, 16).setTint(INK));
    this.heroTitle = add(label(this, 0, 0, '', 16, PAL.ink, '700').setOrigin(1, 0.5));
    this.heroMeta = add(label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5));
    this.heroZone = add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.heroZone.on('pointerup', () => {
      if (this.tapOk() && this.heroTrack) this.openTrack(this.heroTrack);
    });
    this.heroTitle.full = '';
    this.heroMeta.full = '';
    this.heroTrack = null;

    this.moreTitle = add(label(this, 0, 0, 'بعدی', 13, PAL.ink, '700').setOrigin(1, 0.5));
    this.tiles = [];
    for (let i = 0; i < TILES; i += 1) {
      const tile = {
        gfx: add(this.add.graphics()),
        title: add(label(this, 0, 0, '', 10.5, PAL.ink, '600').setOrigin(0.5, 0)),
        meta: add(label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0.5, 0)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        rect: null
      };
      tile.title.full = '';
      tile.meta.full = '';
      tile.zone.on('pointerup', () => {
        if (this.tapOk() && tile.track) this.openTrack(tile.track);
      });
      this.tiles.push(tile);
    }

    // ---- the artist page: a portrait, the monthly listeners and a
    // numbered list of the top songs.
    this.face = createPortrait(this, 'applemusic-face', 260, 260);
    this.faceImg = add(this.add.image(0, 0, 'applemusic-face'));
    this.faceGfx = add(this.add.graphics());
    this.proName = add(label(this, 0, 0, '', 22, PAL.ink, '800').setOrigin(0.5, 0.5));
    this.proListeners = add(label(this, 0, 0, '', 12, ACCENT_HEX, '700').setOrigin(0.5, 0.5));
    this.proMeta = add(label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(0.5, 0.5));
    this.artistBtn = makePill(this, {
      fill: ACCENT,
      ink: INK,
      icon: 'user',
      text: 'صفحه‌ی هنرمند',
      size: 11,
      onPress: () => this.openArtist()
    });
    [this.artistBtn.gfx, this.artistBtn.textObj, this.artistBtn.iconObj, this.artistBtn.zone].forEach(add);
    this.proTitle = add(label(this, 0, 0, 'پرشنیده‌ترین ترک‌ها', 13, PAL.ink, '700').setOrigin(1, 0.5));
    this.proRows = [];
    for (let i = 0; i < TOP_ROWS; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        rank: add(label(this, 0, 0, '', 15, ACCENT_HEX, '800').setOrigin(1, 0.5)),
        title: add(label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(1, 0.5)),
        plays: add(label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(0, 0.5)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        rect: null
      };
      row.title.full = '';
      row.plays.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk() && row.track) this.openTrack(row.track);
      });
      this.proRows.push(row);
    }

    // ---- the library: the songs the account carries, with their length.
    this.libCaption = add(label(this, 0, 0, '', 13, PAL.ink, '700').setOrigin(1, 0.5));
    this.libRows = [];
    for (let i = 0; i < LIB_ROWS; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        title: add(label(this, 0, 0, '', 13, PAL.ink, '600').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 10, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        time: add(label(this, 0, 0, '', 10.5, PAL.inkDim, '600').setOrigin(0, 0.5)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        rect: null
      };
      row.title.full = '';
      row.meta.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk() && row.track) this.openTrack(row.track);
      });
      this.libRows.push(row);
    }

    // ---- the stats: a replay-shaped hero figure, four small tiles and the
    // earning state.
    this.statHeroGfx = add(this.add.graphics());
    this.statHeroCap = add(label(this, 0, 0, '', 10, PAL.inkFaint, '600').setOrigin(1, 0.5));
    this.statHeroVal = add(label(this, 0, 0, '۰', 36, ACCENT_HEX, '800').setOrigin(1, 0.5));
    this.statHeroNote = add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5));
    this.statCards = [0, 1, 2, 3].map(() => ({
      gfx: add(this.add.graphics()),
      caption: add(label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5)),
      value: add(label(this, 0, 0, '۰', 20, PAL.ink, '800').setOrigin(1, 0.5))
    }));
    this.moneyGfx = add(this.add.graphics());
    this.moneyCap = add(label(this, 0, 0, '', 10.5, PAL.inkDim, '700').setOrigin(1, 0.5));
    this.moneyNote = add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5));
    this.moneyBarGfx = add(this.add.graphics());

    // ---- the inbox: the app's notifications.
    this.notices = noticePool(this, add, 12);

    this.empty = roomEmpty(this, this.app);
    this.empty.set(`هنوز ترکی روی ${this.app.name} نداری.`, 'با دکمه‌ی + اولین ترکت رو بساز و منتشرش کن.');

    this.hover = createHoverLayer(this);
    this.hover.attach(
      this.heroZone,
      () => (this.heroRect ? { ...this.heroRect, top: this.heroRect.top + this.content.y } : null),
      () => (this.heroTrack ? trackColor(game, this.heroTrack) : ACCENT)
    );
    this.tiles.forEach((tile) =>
      this.hover.attach(
        tile.zone,
        () => (tile.rect ? { ...tile.rect, top: tile.rect.top + this.content.y } : null),
        () => (tile.track ? trackColor(game, tile.track) : ACCENT)
      )
    );
    this.proRows.forEach((row) =>
      this.hover.attach(
        row.zone,
        () => (row.rect ? { ...row.rect, top: row.rect.top + this.content.y } : null),
        () => ACCENT
      )
    );
    this.libRows.forEach((row) =>
      this.hover.attach(
        row.zone,
        () => (row.rect ? { ...row.rect, top: row.rect.top + this.content.y } : null),
        () => (row.track ? trackColor(game, row.track) : ACCENT)
      )
    );

    this.scrollPage = new ScrollPage(this, {
      key: () => `AppleMusic|${this.tab}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'rows',
      rowH: 56,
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

  openTrack(track) {
    if (this.leaving || !track) return;
    feel('pick');
    this.go('Track', { id: track.id });
  }

  openArtist() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Artist', { id: 'p', app: 'applemusic', from: 'AppAppleMusic', tab: 'artist' });
  }

  openDiscover() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Discover', { app: 'applemusic' });
  }

  refresh() {
    this.hud.refresh();
    const tab = TABS.find((t) => t.id === this.tab) ?? TABS[0];
    this.heading.setText(tab.title);
    const mine = tracksOn(game, 'applemusic');
    const stats = game.statsFor('applemusic');

    // Listen Now: the top pick and the next covers.
    this.heroTrack = mine[0] ?? null;
    if (this.heroTrack) {
      this.heroTitle.full = this.heroTrack.title;
      this.heroTitle.setText(this.heroTitle.full);
      this.heroMeta.full = `${faShort(this.heroTrack.streams)} پخش · ${stageName(this.heroTrack)}`;
      this.heroMeta.setText(this.heroMeta.full);
    }
    this.tiles.forEach((tile, i) => {
      const track = mine[i + 1] ?? null;
      tile.track = track;
      if (!track) return;
      tile.title.full = track.title;
      tile.title.setText(track.title);
      tile.meta.full = `${faShort(track.streams)} پخش`;
      tile.meta.setText(tile.meta.full);
    });

    // The artist page.
    this.face.show(game.gender, game.look, 'bust');
    this.proName.setText(game.name || 'بی‌نام');
    this.proListeners.setText(`شنونده‌ی ماهانه ${faShort(stats.listeners)}`);
    this.proMeta.full = `${game.rank} · مدل ${this.app.modelName}`;
    this.proMeta.setText(this.proMeta.full);
    this.proRows.forEach((row, i) => {
      const track = mine[i] ?? null;
      row.track = track;
      if (!track) return;
      row.rank.setText(fa(i + 1));
      row.title.full = track.title;
      row.title.setText(track.title);
      row.plays.full = `${faShort(track.streams)} پخش`;
      row.plays.setText(row.plays.full);
    });

    // The library.
    this.libCaption.full = `آهنگ‌ها · ${fa(mine.length)}`;
    this.libCaption.setText(this.libCaption.full);
    this.libRows.forEach((row, i) => {
      const track = mine[i] ?? null;
      row.track = track;
      if (!track) return;
      row.title.full = track.title;
      row.title.setText(track.title);
      row.meta.full = `${stageName(track)} · ${ago(game, track.releasedDay)}`;
      row.meta.setText(row.meta.full);
      row.time.setText(faTime(trackSeconds(track)));
    });

    // The stats and the earning state.
    const monetized = game.isMonetized('applemusic');
    const joined = game.isJoined('applemusic');
    this.statHeroCap.setText('شنونده‌ی ماهانه');
    this.statHeroVal.setText(faShort(stats.listeners));
    this.statHeroNote.full = `${game.rank} · روز ${fa(game.day)}`;
    this.statHeroNote.setText(this.statHeroNote.full);
    const values = [stats.streams, stats.followers, stats.earnings, stats.pending];
    const names = ['استریم کل', 'دنبال‌کننده', 'درآمد', 'در انتظار تسویه'];
    this.statCards.forEach((card, i) => {
      card.caption.setText(names[i]);
      card.value.setText(faShort(values[i]));
    });
    this.monetized = monetized;
    if (monetized) {
      this.moneyCap.full = 'درآمدزایی فعال · استریم‌شیر';
      this.moneyCap.setColor(ACCENT_HEX);
    } else if (!joined) {
      this.moneyCap.full = 'حسابی نداری · از شبکه‌های اجتماعی بسازش';
      this.moneyCap.setColor('#ffc94a');
    } else {
      this.moneyCap.full = 'درآمدزایی خاموش · شرط: یه ترک منتشرشده';
      this.moneyCap.setColor('#ffc94a');
    }
    this.moneyCap.setText(this.moneyCap.full);
    this.moneyNote.full = monetized
      ? `هر ${fa(this.app.payout.days)} روز تسویه · حداقل ${fa(this.app.payout.min)} پول`
      : 'حساب درآمد ندارد تا شرط کامل شود';
    this.moneyNote.setText(this.moneyNote.full);

    // The inbox.
    this.notices.bind('applemusic');

    this.empty.set(
      `هنوز ترکی روی ${this.app.name} نداری.`,
      'با دکمه‌ی + اولین ترکت رو بساز و منتشرش کن.'
    );
    this.empty.setVisible(mine.length === 0 && this.tab === 'listen');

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
    const inset = safeBottom() / (view.zoom || 1);
    this.width = width;
    this.backdrop.layout(width, view.height);
    this.hud.layout(width);

    // The header: back on the left, the + and the search beside it, and the
    // big bold title on the right.
    const headY = c.top + 20;
    this.back.setPosition(c.left + 19, headY);
    this.plusBtn.place(c.left + 58, headY, 32, 32);
    this.searchBtn.place(c.left + 96, headY, 32, 32);
    this.heading.setPosition(c.right, headY);
    this.heading.setFontSize(narrow ? 19 : 23);

    // The bottom tab bar.
    const barTop = c.top + c.height - BAR_H - inset;
    this.barGfx.clear();
    this.barGfx.fillStyle(0x09090b, 0.97);
    this.barGfx.fillRect(0, barTop, width, BAR_H + inset);
    this.barGfx.lineStyle(1, 0xffffff, 0.08);
    this.barGfx.lineBetween(0, barTop, width, barTop);
    const cellW = width / TABS.length;
    this.tabs.forEach((item, i) => {
      const x = width - (i + 0.5) * cellW;
      const active = item.tab.id === this.tab;
      item.icon.setPosition(x, barTop + 19).setTint(active ? ACCENT : 0x7d7d88);
      item.lbl.setPosition(x, barTop + 38).setColor(active ? ACCENT_HEX : PAL.inkFaint);
      fitZone(item.zone, x, barTop + BAR_H / 2, cellW, BAR_H);
    });

    const top = c.top + 48;
    const bottom = barTop - 6;
    const avail = Math.max(80, bottom - top);
    this.empty.place(cx, (top + bottom) / 2, w - 40);

    this.hover.clear();
    this.hideAll();

    let cursor = 0;
    if (this.tab === 'listen') {
      if (this.heroTrack) {
        const size = Math.min(w, short ? 168 : 204);
        const x = c.right - size;
        const y = cursor;
        const color = trackColor(game, this.heroTrack);
        [this.heroGfx, this.heroPlay, this.heroTitle, this.heroMeta].forEach((p) => p.setVisible(true));
        this.heroZone.input.enabled = true;
        this.heroRect = { left: x, top: y, width: size, height: size, radius: 12 };
        this.heroGfx.clear();
        tileArt(this.heroGfx, x, y, size, color, 12);
        const playX = x + 28;
        const playY = y + size - 28;
        this.heroGfx.fillStyle(ACCENT, 1);
        this.heroGfx.fillCircle(playX, playY, 18);
        this.heroGfx.lineStyle(1, 0xffffff, 0.3);
        this.heroGfx.strokeCircle(playX, playY, 18);
        this.heroPlay.setPosition(playX, playY);
        fitZone(this.heroZone, x + size / 2, y + size / 2, size, size);

        const ty = y + size + (short ? 10 : 13);
        this.heroTitle.setPosition(c.right, ty);
        this.heroTitle.setFontSize(narrow ? 14 : 16);
        fitLine(this.heroTitle, this.heroTitle.full, w);
        this.heroMeta.setPosition(c.right, ty + 20);
        this.heroMeta.setFontSize(narrow ? 9 : 10);
        fitLine(this.heroMeta, this.heroMeta.full, w);
        cursor = ty + 42;
      }

      const extra = this.tiles.filter((t) => t.track).length;
      if (extra > 0) {
        this.moreTitle.setVisible(true);
        this.moreTitle.setPosition(c.right, cursor + 8);
        this.moreTitle.setFontSize(narrow ? 12 : 13);
      }
      cursor += 22;
      const gap = 10;
      const tileS = (w - gap) / 2;
      this.tiles.forEach((tile, i) => {
        if (!tile.track) return;
        const col = i % 2;
        const rowAt = Math.floor(i / 2);
        const x = c.right - tileS - col * (tileS + gap);
        const y = cursor + rowAt * (tileS + 38 + gap);
        [tile.gfx, tile.title, tile.meta].forEach((p) => p.setVisible(true));
        tile.zone.input.enabled = true;
        tile.rect = { left: x, top: y, width: tileS, height: tileS, radius: 10 };
        tile.gfx.clear();
        tileArt(tile.gfx, x, y, tileS, trackColor(game, tile.track), 10);
        tile.title.setPosition(x + tileS / 2, y + tileS + 6);
        tile.title.setFontSize(narrow ? 9.5 : 10.5);
        fitLine(tile.title, tile.title.full, tileS + 6);
        tile.meta.setPosition(x + tileS / 2, y + tileS + 21);
        tile.meta.setFontSize(narrow ? 8 : 8.5);
        fitZone(tile.zone, x + tileS / 2, y + tileS / 2, tileS, tileS);
      });
      cursor += Math.ceil(extra / 2) * (tileS + 38 + gap);
    } else if (this.tab === 'artist') {
      [
        this.faceImg,
        this.faceGfx,
        this.proName,
        this.proListeners,
        this.proMeta,
        this.proTitle
      ].forEach((p) => p.setVisible(true));
      this.artistBtn.setVisible(true);
      const faceS = 112;
      const faceY = cursor + faceS / 2 + 12;
      this.faceImg.setPosition(cx, faceY).setDisplaySize(faceS, faceS);
      this.faceGfx.clear();
      const half = faceS / 2 + 5;
      this.faceGfx.fillStyle(0x0a0a0c, 1);
      this.faceGfx.fillRoundedRect(cx - half, faceY - half, half * 2, half * 2, 30);
      this.faceGfx.lineStyle(2, ACCENT, 0.9);
      this.faceGfx.strokeRoundedRect(cx - half, faceY - half, half * 2, half * 2, 30);
      this.proName.setPosition(cx, faceY + half + 22);
      this.proName.setFontSize(narrow ? 19 : 22);
      fitLine(this.proName, this.proName.text, w - 20);
      this.proListeners.setPosition(cx, faceY + half + 46);
      this.proListeners.setFontSize(narrow ? 10.5 : 12);
      this.proMeta.setPosition(cx, faceY + half + 66);
      this.artistBtn.place(cx, faceY + half + 100, Math.min(190, w * 0.66), 36);
      this.artistBtn.textObj.setFontSize(narrow ? 10.5 : 11);
      cursor = faceY + half + 132;
      this.proTitle.setPosition(c.right, cursor + 8);
      this.proTitle.setFontSize(narrow ? 12 : 13);
      cursor += 22;
      const rowH = 46;
      this.proRows.forEach((row, i) => {
        if (!row.track) return;
        const y = cursor + i * rowH;
        [row.gfx, row.rank, row.title, row.plays].forEach((p) => p.setVisible(true));
        row.zone.input.enabled = true;
        row.rect = { left: c.left, top: y, width: w, height: rowH, radius: 12 };
        row.gfx.clear();
        hairline(row.gfx, c.left, c.right, y + rowH, PAL.glassEdge, 0.14);
        row.rank.setPosition(c.right - 2, y + rowH / 2);
        row.rank.setFontSize(narrow ? 13 : 15);
        row.title.setPosition(c.right - 24, y + rowH / 2);
        row.title.setFontSize(narrow ? 11 : 12);
        row.plays.setPosition(c.left + 2, y + rowH / 2);
        row.plays.setFontSize(narrow ? 9 : 10);
        const maxW = Math.max(60, (c.right - 24) - (c.left + 12 + row.plays.width + 12));
        fitLine(row.title, row.title.full, maxW);
        fitZone(row.zone, cx, y + rowH / 2, w, rowH);
      });
      cursor += TOP_ROWS * rowH;
    } else if (this.tab === 'library') {
      this.libCaption.setVisible(true);
      this.libCaption.setPosition(c.right, cursor + 8);
      this.libCaption.setFontSize(narrow ? 11.5 : 13);
      cursor += 20;
      const rowH = 54;
      this.libRows.forEach((row, i) => {
        if (!row.track) return;
        const y = cursor + i * rowH;
        const cy = y + rowH / 2;
        [row.gfx, row.title, row.meta, row.time].forEach((p) => p.setVisible(true));
        row.zone.input.enabled = true;
        row.rect = { left: c.left, top: y, width: w, height: rowH, radius: 12 };
        row.gfx.clear();
        hairline(row.gfx, c.left, c.right, y + rowH, PAL.glassEdge, 0.14);
        const artS = 40;
        tileArt(row.gfx, c.right - artS, cy - artS / 2, artS, trackColor(game, row.track), 8);
        row.title.setPosition(c.right - artS - 10, cy - 9);
        row.title.setFontSize(narrow ? 12 : 13);
        row.meta.setPosition(c.right - artS - 10, cy + 10);
        row.meta.setFontSize(narrow ? 8.8 : 10);
        row.time.setPosition(c.left + 4, cy);
        row.time.setFontSize(narrow ? 9.5 : 10.5);
        const maxW = Math.max(50, (c.right - artS - 10) - (c.left + 10 + row.time.width + 10));
        fitLine(row.title, row.title.full, maxW);
        fitLine(row.meta, row.meta.full, maxW);
        fitZone(row.zone, cx, cy, w, rowH);
      });
      cursor += LIB_ROWS * rowH;
    } else if (this.tab === 'stats') {
      [
        this.statHeroGfx,
        this.statHeroCap,
        this.statHeroVal,
        this.statHeroNote,
        this.moneyGfx,
        this.moneyCap,
        this.moneyNote,
        this.moneyBarGfx
      ].forEach((p) => p.setVisible(true));
      this.statCards.forEach((card) => [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(true)));
      const heroH = short ? 96 : 108;
      this.statHeroGfx.clear();
      glass(this.statHeroGfx, c.left, cursor, w, heroH, 18, {
        tint: 0x141416,
        alpha: 0.94,
        edge: ACCENT,
        edgeAlpha: 0.35,
        glow: ACCENT,
        glowAlpha: 0.12,
        lift: false
      });
      this.statHeroCap.setPosition(c.right - 16, cursor + 20);
      this.statHeroCap.setFontSize(narrow ? 9 : 10);
      this.statHeroVal.setPosition(c.right - 16, cursor + heroH * 0.58);
      this.statHeroVal.setFontSize(narrow ? 30 : 36);
      fitLine(this.statHeroVal, this.statHeroVal.text, w - 32);
      this.statHeroNote.setPosition(c.left + 16, cursor + heroH - 18);
      this.statHeroNote.setFontSize(narrow ? 8.5 : 9.5);
      fitLine(this.statHeroNote, this.statHeroNote.full, w - 32);
      cursor += heroH + 10;

      const gap = 10;
      const cardW = (w - gap) / 2;
      const cardH = 62;
      this.statCards.forEach((card, i) => {
        const col = i % 2;
        const rowAt = Math.floor(i / 2);
        const x = c.right - cardW - col * (cardW + gap);
        const y = cursor + rowAt * (cardH + gap);
        card.gfx.clear();
        glass(card.gfx, x, y, cardW, cardH, 14, { tint: 0x141416, alpha: 0.9, lift: false, sheen: false });
        card.caption.setPosition(x + cardW - 14, y + 20);
        card.caption.setFontSize(narrow ? 8.8 : 9.5);
        fitLine(card.caption, card.caption.text, cardW - 28);
        card.value.setPosition(x + cardW - 14, y + 43);
        card.value.setFontSize(narrow ? 17 : 20);
      });
      cursor += 2 * cardH + gap + 10;

      const moneyH = 72;
      this.moneyGfx.clear();
      glass(this.moneyGfx, c.left, cursor, w, moneyH, 16, { tint: 0x141416, alpha: 0.9, lift: false });
      this.moneyCap.setPosition(c.right - 16, cursor + 22);
      this.moneyCap.setFontSize(narrow ? 9.5 : 10.5);
      fitLine(this.moneyCap, this.moneyCap.full, w - 32);
      this.moneyNote.setPosition(c.left + 16, cursor + 46);
      this.moneyNote.setFontSize(narrow ? 8.2 : 9);
      fitLine(this.moneyNote, this.moneyNote.full, w - 32);
      this.moneyBarGfx.clear();
      const barW = w - 32;
      this.moneyBarGfx.fillStyle(PAL.panelAlt, 1);
      this.moneyBarGfx.fillRoundedRect(c.left + 16, cursor + 60, barW, 4, 2);
      if (this.monetized) {
        this.moneyBarGfx.fillStyle(ACCENT, 1);
        this.moneyBarGfx.fillRoundedRect(c.left + 16, cursor + 60, barW, 4, 2);
      }
      cursor += moneyH;
    } else {
      const rowH = short ? 62 : 70;
      this.notices.rows.forEach((row, i) => {
        if (!row.item) return;
        [row.gfx, row.iconBg, row.icon, row.title, row.note, row.day].forEach((p) => p.setVisible(true));
        const y = cursor + i * (rowH + 6);
        const cy = y + rowH / 2;
        row.gfx.clear();
        glass(row.gfx, c.left, y, w, rowH, 16, {
          tint: 0x141416,
          alpha: 0.9,
          edge: PAL.glassEdge,
          edgeAlpha: 0.2,
          lift: false,
          sheen: false
        });
        row.iconBg.clear();
        row.iconBg.fillStyle(ACCENT, 0.16);
        row.iconBg.fillCircle(c.right - 26, cy, 16);
        row.iconBg.lineStyle(1.2, ACCENT, 0.5);
        row.iconBg.strokeCircle(c.right - 26, cy, 16);
        row.icon.setDisplaySize(13, 13);
        row.icon.setPosition(c.right - 26, cy);
        row.title.setPosition(c.right - 52, cy - 10);
        row.title.setFontSize(narrow ? 10.5 : 11.5);
        row.note.setPosition(c.right - 52, cy + 10);
        row.note.setFontSize(narrow ? 8.8 : 9.5);
        row.day.setPosition(c.left + 14, cy - 10);
        row.day.setFontSize(narrow ? 8 : 8.5);
        fitLine(row.title, row.title.full, w - 100);
        fitLine(row.note, row.note.full, w - 100);
      });
      cursor += this.notices.rows.filter((row) => row.item).length * (rowH + 6);
    }

    const total = Math.max(0, cursor + 6);
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;
    this.scrollPage.configure({ top: this.contentTop, bottom, contentHeight: total, active: true });
    this.content.y = this.contentTop - this.scrollPage.core.offset;
  }

  hideAll() {
    const hide = (parts) => parts.forEach((p) => p?.setVisible(false));
    hide([
      this.heroGfx,
      this.heroPlay,
      this.heroTitle,
      this.heroMeta,
      this.moreTitle,
      this.faceImg,
      this.faceGfx,
      this.proName,
      this.proListeners,
      this.proMeta,
      this.proTitle,
      this.libCaption,
      this.statHeroGfx,
      this.statHeroCap,
      this.statHeroVal,
      this.statHeroNote,
      this.moneyGfx,
      this.moneyCap,
      this.moneyNote,
      this.moneyBarGfx
    ]);
    this.artistBtn.setVisible(false);
    this.heroZone.input.enabled = false;
    this.tiles.forEach((t) => {
      hide([t.gfx, t.title, t.meta]);
      t.zone.input.enabled = false;
      if (t.rect) t.rect = null;
    });
    this.proRows.forEach((r) => {
      hide([r.gfx, r.rank, r.title, r.plays]);
      r.zone.input.enabled = false;
    });
    this.libRows.forEach((r) => {
      hide([r.gfx, r.title, r.meta, r.time]);
      r.zone.input.enabled = false;
    });
    this.statCards.forEach((c) => hide([c.gfx, c.caption, c.value]));
    this.notices.rows.forEach((r) => hide([r.gfx, r.iconBg, r.icon, r.title, r.note, r.day]));
  }
}
