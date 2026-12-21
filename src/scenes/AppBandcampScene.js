// Bandcamp-like app — «بندکمپ». Its own room: deep blue-teal on black, a
// grid of four square navigation tiles under the header, a discography of
// album cards with their price chip, a collection of covers laid out two by
// two, an artist banner, the sales figures and an inbox.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { tracksOn, trackColor } from '../game/appdata.js';
import { BaseScene } from './BaseScene.js';
import { Button, label, shift } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { tileArt, makePill } from '../ui/appkit.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createHoverLayer, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';
import { backChevron, noticePool, roomEmpty } from '../ui/appparts.js';

const TEAL = 0x629aa9;
const TEAL_HEX = '#629aa9';
const INK = '#081418';
const NAV = [
  { id: 'disco', name: 'دیسکوگرافی', icon: 'library-big' },
  { id: 'collection', name: 'کتابخانه', icon: 'list-music' },
  { id: 'artist', name: 'هنرمند', icon: 'user' },
  { id: 'stats', name: 'آمار', icon: 'activity' }
];
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR'];
const DISCO = 5;
const COLLECTION = 6;

export class AppBandcampScene extends BaseScene {
  constructor() {
    super('AppBandcamp');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.tab = NAV.some((t) => t.id === data?.tab) ? data.tab : 'disco';
    this.app = platformById('bandcamp');

    this.back = backChevron(this, () => this.backPress());
    this.searchBtn = makePill(this, {
      fill: 0x111a1f,
      ink: PAL.ink,
      icon: 'search',
      size: 12,
      onPress: () => this.openDiscover()
    });
    this.publish = makePill(this, {
      fill: TEAL,
      ink: INK,
      icon: 'upload',
      text: 'برای فروش',
      size: 9.5,
      onPress: () => this.go('Studio')
    });
    this.bellIcon = this.add.image(0, 0, 'icon-bell').setDisplaySize(16, 16).setTint(PAL.ink);
    this.bellZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.bellZone.on('pointerup', () => this.setTab('news'));
    this.bellCount = label(this, 0, 0, '۰', 8, INK, '800').setOrigin(0.5);
    this.brand = label(this, 0, 0, 'بندکمپ', 16, PAL.ink, '800').setOrigin(1, 0.5);
    this.brandIcon = this.add.image(0, 0, 'icon-disc').setDisplaySize(17, 17).setTint(TEAL);

    // The navigation: four square tiles in a row, the active one filled.
    this.navGfx = this.add.graphics();
    this.nav = NAV.map((tab) => {
      const zone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => {
        if (this.tapOk()) this.setTab(tab.id);
      });
      return {
        tab,
        zone,
        icon: this.add.image(0, 0, `icon-${tab.icon}`).setDisplaySize(18, 18),
        lbl: label(this, 0, 0, tab.name, 8.5, PAL.inkFaint, '700').setOrigin(0.5, 0.5)
      };
    });

    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };

    // ---- the discography: album cards with the price of the digital copy.
    this.discoCaption = add(label(this, 0, 0, '', 12.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.discoRows = [];
    for (let i = 0; i < DISCO; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        title: add(label(this, 0, 0, '', 12.5, PAL.ink, '700').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 9, PAL.inkDim, '600').setOrigin(1, 0.5)),
        price: add(label(this, 0, 0, '', 9.5, TEAL_HEX, '700').setOrigin(0, 0.5)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        rect: null
      };
      row.title.full = '';
      row.meta.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk() && row.track) this.openTrack(row.track);
      });
      this.discoRows.push(row);
    }

    // ---- the collection: covers two by two, under their supporters.
    this.collCaption = add(label(this, 0, 0, '', 12.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.collTiles = [];
    for (let i = 0; i < COLLECTION; i += 1) {
      const tile = {
        gfx: add(this.add.graphics()),
        title: add(label(this, 0, 0, '', 10.5, PAL.ink, '700').setOrigin(0.5, 0)),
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
      this.collTiles.push(tile);
    }

    // ---- the artist page: a banner, the disc and the support line.
    this.artistBanner = add(this.add.graphics());
    this.artistName = add(label(this, 0, 0, '', 19, PAL.ink, '800').setOrigin(1, 0.5));
    this.artistMeta = add(label(this, 0, 0, '', 9.5, '#b8d6de', '600').setOrigin(1, 0.5));
    this.artistFace = createPortrait(this, 'bandcamp-face', 220, 220);
    this.artistFaceImg = add(this.add.image(0, 0, 'bandcamp-face'));
    this.artistFaceGfx = add(this.add.graphics());
    this.artistBio = add(label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(0.5, 0.5));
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
    this.supportBtn = makePill(this, {
      fill: TEAL,
      ink: INK,
      icon: 'heart',
      text: 'حمایت',
      size: 10.5,
      onPress: () => this.toggleSupport()
    });
    [this.supportBtn.gfx, this.supportBtn.textObj, this.supportBtn.iconObj, this.supportBtn.zone].forEach(add);

    // ---- the sales.
    this.salesGfx = add(this.add.graphics());
    this.salesCap = add(label(this, 0, 0, '', 10, PAL.inkFaint, '600').setOrigin(1, 0.5));
    this.salesVal = add(label(this, 0, 0, '۰', 34, TEAL_HEX, '800').setOrigin(1, 0.5));
    this.salesNote = add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5));
    this.statCards = [0, 1, 2].map(() => ({
      gfx: add(this.add.graphics()),
      caption: add(label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5)),
      value: add(label(this, 0, 0, '۰', 18, PAL.ink, '800').setOrigin(1, 0.5))
    }));
    this.moneyGfx = add(this.add.graphics());
    this.moneyCap = add(label(this, 0, 0, '', 10.5, PAL.inkDim, '700').setOrigin(1, 0.5));
    this.moneyNote = add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5));
    this.moneyBar = add(this.add.graphics());

    this.notices = noticePool(this, add, 12);

    this.empty = roomEmpty(this, this.app, 'library-big');
    this.hover = createHoverLayer(this);
    const box = (o) => () => (o.rect ? { ...o.rect, top: o.rect.top + this.content.y } : null);
    this.discoRows.forEach((r) =>
      this.hover.attach(r.zone, box(r), () => (r.track ? trackColor(game, r.track) : TEAL))
    );
    this.collTiles.forEach((t) =>
      this.hover.attach(t.zone, box(t), () => (t.track ? trackColor(game, t.track) : TEAL))
    );

    this.scrollPage = new ScrollPage(this, {
      key: () => `Bandcamp|${this.tab}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'cards',
      rowH: 74,
      ms: 420,
      reveal: () => fadeIn(this, [this.content], { duration: 300 })
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-K', () => this.openDiscover());
    KEYS.forEach((key, i) => {
      if (NAV[i]) this.input.keyboard.on(`keydown-${key}`, () => this.setTab(NAV[i].id));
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

  toggleSupport() {
    if (this.leaving) return;
    this.supported = !this.supported;
    feel('pick');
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
    this.scene.start('Artist', { id: 'p', app: 'bandcamp', from: 'AppBandcamp', tab: 'artist' });
  }

  openDiscover() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Discover', { app: 'bandcamp' });
  }

  refresh() {
    this.hud.refresh();
    const mine = tracksOn(game, 'bandcamp');
    const stats = game.statsFor('bandcamp');
    this.newsCount = this.notices.bind('bandcamp');
    this.price = `${fa(this.app.perStream)} پول`;

    this.discoCaption.full = `دیسکوگرافی · ${fa(mine.length)}`;
    this.discoCaption.setText(this.discoCaption.full);
    this.discoRows.forEach((row, i) => {
      const track = mine[i] ?? null;
      row.track = track;
      if (!track) return;
      row.title.full = track.title;
      row.title.setText(track.title);
      row.meta.full = `دیجیتال · ${faShort(track.streams)} پخش · ${faShort(track.saves ?? 0)} حامی`;
      row.meta.setText(row.meta.full);
      row.price.setText(this.price);
    });

    this.collCaption.full = `کتابخانه‌ی حمایت‌ها · ${fa(mine.length)}`;
    this.collCaption.setText(this.collCaption.full);
    this.collTiles.forEach((tile, i) => {
      const track = mine[i] ?? null;
      tile.track = track;
      if (!track) return;
      tile.title.full = track.title;
      tile.title.setText(tile.title.full);
      tile.meta.full = `${faShort(track.saves ?? 0)} حامی`;
      tile.meta.setText(tile.meta.full);
    });

    this.artistFace.show(game.gender, game.look, 'bust');
    this.artistName.setText(game.name || 'بی‌نام');
    this.artistMeta.full = `تهران · ${fa(mine.length)} ترک برای فروش`;
    this.artistMeta.setText(this.artistMeta.full);
    this.artistBio.full = `${this.app.modelName} · سهم هنرمند ${fa(Math.round((this.app.share ?? 1) * 100))}٪ · تسویه هر ${fa(this.app.payout.days)} روز`;
    this.artistBio.setText(this.artistBio.full);
    this.supported = this.supported ?? false;
    this.supportBtn.setText(this.supported ? 'حمایت کردی' : 'حمایت');
    this.supportBtn.iconObj?.setTexture(this.supported ? 'icon-heart' : 'icon-heart');

    const sales = stats.units;
    this.salesCap.setText('کل فروش');
    this.salesVal.setText(faShort(sales));
    this.salesVal.setColor(TEAL_HEX);
    this.salesNote.full = `${faShort(stats.saves ?? 0)} حامی · ${faShort(stats.streams)} پخش`;
    this.salesNote.setText(this.salesNote.full);
    const names = ['درآمد', 'در انتظار تسویه', 'دنبال‌کننده'];
    const nums = [stats.earnings, stats.pending, stats.followers];
    this.statCards.forEach((card, i) => {
      card.caption.setText(names[i]);
      card.value.setText(faShort(nums[i]));
    });
    const monetized = game.isMonetized('bandcamp');
    this.monetized = monetized;
    this.moneyCap.full = monetized ? 'فروش فعال است' : 'فروش خاموش · شرط: یه ترک برای فروش';
    this.moneyCap.setColor(monetized ? TEAL_HEX : '#ffc94a');
    this.moneyCap.setText(this.moneyCap.full);
    this.moneyNote.full = monetized
      ? `هر فروش ${fa(this.app.perStream)} پول · سهم هنرمند ${fa(Math.round((this.app.share ?? 1) * 100))}٪`
      : 'حساب فروش ندارد تا شرط کامل شود';
    this.moneyNote.setText(this.moneyNote.full);

    this.empty.set(`هنوز چیزی برای فروش روی ${this.app.name} نداری.`, 'با «برای فروش» اولین ترکت رو بذار.');
    this.empty.setVisible(mine.length === 0 && this.tab === 'disco');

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
    this.searchBtn.place(c.left + 56, headY, 32, 30);
    const bellX = c.left + 94;
    this.bellIcon.setPosition(bellX, headY);
    fitZone(this.bellZone, bellX, headY, 30, 30);
    this.bellCount.setText(fa(Math.min(9, this.newsCount)));
    this.bellCount.setVisible(this.newsCount > 0);
    this.bellCount.setPosition(bellX + 7, headY - 8);
    this.publish.place(narrow ? c.left + 150 : c.left + 164, headY, narrow ? 70 : 84, 30);
    this.publish.textObj.setFontSize(narrow ? 8 : 9.5);
    this.brand.setPosition(c.right - 28, headY);
    this.brandIcon.setPosition(c.right - 10, headY);

    // The four square navigation tiles.
    const navTop = c.top + 50;
    const navGap = 8;
    const navW = (w - navGap * (NAV.length - 1)) / NAV.length;
    const navH = short ? 52 : 58;
    this.navGfx.clear();
    if (this.newsCount > 0) {
      this.navGfx.fillStyle(TEAL, 1);
      this.navGfx.fillCircle(bellX + 7, headY - 8, 7);
    }
    this.nav.forEach((item, i) => {
      const x = c.right - navW - i * (navW + navGap);
      const active = item.tab.id === this.tab || (item.tab.id === 'disco' && this.tab === 'news');
      const g = this.navGfx;
      if (active) {
        g.fillStyle(TEAL, 1);
        g.fillRoundedRect(x, navTop, navW, navH, 14);
        g.fillStyle(0xffffff, 0.16);
        g.fillRoundedRect(x + 1, navTop + 1, navW - 2, navH * 0.4, 13);
        item.icon.setTint(INK);
        item.lbl.setColor(INK);
      } else {
        g.fillStyle(0x10171b, 0.9);
        g.fillRoundedRect(x, navTop, navW, navH, 14);
        g.lineStyle(1, TEAL, 0.3);
        g.strokeRoundedRect(x + 0.5, navTop + 0.5, navW - 1, navH - 1, 13.5);
        item.icon.setTint(TEAL);
        item.lbl.setColor(PAL.inkDim);
      }
      item.icon.setPosition(x + navW / 2, navTop + (short ? 20 : 23));
      item.lbl.setPosition(x + navW / 2, navTop + navH - 15);
      item.lbl.setFontSize(narrow ? 7 : 8.5);
      fitZone(item.zone, x + navW / 2, navTop + navH / 2, navW, navH);
    });

    const top = navTop + navH + 14;
    const bottom = c.top + c.height - 8;
    const avail = Math.max(80, bottom - top);
    this.empty.place(cx, (top + bottom) / 2, w - 40);

    this.hover.clear();
    this.hideAll();

    let cursor = 0;
    if (this.tab === 'disco') {
      this.discoCaption.setVisible(true);
      this.discoCaption.setPosition(c.right, cursor + 8);
      this.discoCaption.setFontSize(narrow ? 11 : 12.5);
      cursor += 22;
      const cardH = short ? 68 : 76;
      this.discoRows.forEach((row, i) => {
        if (!row.track) return;
        const y = cursor + i * (cardH + 8);
        const cy = y + cardH / 2;
        [row.gfx, row.title, row.meta, row.price].forEach((p) => p.setVisible(true));
        row.zone.input.enabled = true;
        row.rect = { left: c.left, top: y, width: w, height: cardH, radius: 15 };
        row.gfx.clear();
        glass(row.gfx, c.left, y, w, cardH, 15, {
          tint: 0x0f171b,
          alpha: 0.86,
          edge: PAL.glassEdge,
          edgeAlpha: 0.2,
          lift: false,
          sheen: false
        });
        const artS = cardH - 16;
        const artX = c.right - 8 - artS;
        tileArt(row.gfx, artX, y + 8, artS, trackColor(game, row.track), 10);
        row.title.setPosition(artX - 10, cy - 11);
        row.meta.setPosition(artX - 10, cy + 8);
        row.title.setFontSize(narrow ? 11 : 12.5);
        row.meta.setFontSize(narrow ? 8 : 9);
        row.price.setPosition(c.left + 14, cy);
        row.price.setFontSize(narrow ? 8.5 : 9.5);
        const maxW = Math.max(50, (artX - 10) - (c.left + 16 + row.price.width + 10));
        fitLine(row.title, row.title.full, maxW);
        fitLine(row.meta, row.meta.full, maxW);
        fitZone(row.zone, cx, cy, w, cardH);
      });
      cursor += DISCO * (cardH + 8);
    } else if (this.tab === 'collection') {
      this.collCaption.setVisible(true);
      this.collCaption.setPosition(c.right, cursor + 8);
      this.collCaption.setFontSize(narrow ? 11 : 12.5);
      cursor += 24;
      const gap = 10;
      const tileS = (w - gap) / 2;
      this.collTiles.forEach((tile, i) => {
        if (!tile.track) return;
        const col = i % 2;
        const rowAt = Math.floor(i / 2);
        const x = c.right - tileS - col * (tileS + gap);
        const y = cursor + rowAt * (tileS + 36 + gap);
        [tile.gfx, tile.title, tile.meta].forEach((p) => p.setVisible(true));
        tile.zone.input.enabled = true;
        tile.rect = { left: x, top: y, width: tileS, height: tileS, radius: 10 };
        tile.gfx.clear();
        tileArt(tile.gfx, x, y, tileS, trackColor(game, tile.track), 10);
        tile.title.setPosition(x + tileS / 2, y + tileS + 6);
        tile.title.setFontSize(narrow ? 9.5 : 10.5);
        fitLine(tile.title, tile.title.full, tileS + 4);
        tile.meta.setPosition(x + tileS / 2, y + tileS + 21);
        tile.meta.setFontSize(narrow ? 8 : 8.5);
        fitZone(tile.zone, x + tileS / 2, y + tileS / 2, tileS, tileS);
      });
      cursor += Math.ceil(COLLECTION / 2) * (tileS + 36 + gap);
    } else if (this.tab === 'artist') {
      [
        this.artistBanner,
        this.artistName,
        this.artistMeta,
        this.artistFaceImg,
        this.artistFaceGfx,
        this.artistBio
      ].forEach((p) => p.setVisible(true));
      this.artistBtn.setVisible(true);
      this.supportBtn.setVisible(true);
      const bannerH = 74;
      const g = this.artistBanner;
      g.clear();
      g.fillStyle(0x0b1418, 1);
      g.fillRoundedRect(c.left, cursor, w, bannerH, 16);
      g.fillStyle(TEAL, 0.4);
      g.fillRoundedRect(c.left, cursor, w, bannerH * 0.6, 16);
      g.fillStyle(TEAL, 0.2);
      g.fillRoundedRect(c.left, cursor, w, bannerH, 16);
      for (let i = 0; i < 5; i += 1) {
        g.fillStyle(0xffffff, 0.06);
        g.fillCircle(c.left + w - 26 - i * 24, cursor + bannerH - 18, 12 - i);
      }
      this.artistName.setPosition(c.right - 16, cursor + 26);
      this.artistName.setFontSize(narrow ? 16 : 19);
      fitLine(this.artistName, this.artistName.text, w - 32);
      this.artistMeta.setPosition(c.right - 16, cursor + 50);
      this.artistMeta.setFontSize(narrow ? 8.5 : 9.5);
      fitLine(this.artistMeta, this.artistMeta.full, w - 32);
      cursor += bannerH;

      const faceS = 84;
      const faceY = cursor + faceS / 2 + 4;
      this.artistFaceImg.setPosition(c.left + 16 + faceS / 2, faceY).setDisplaySize(faceS, faceS);
      this.artistFaceGfx.clear();
      const half = faceS / 2 + 3;
      this.artistFaceGfx.fillStyle(0x0a1114, 1);
      this.artistFaceGfx.fillRoundedRect(
        c.left + 16 + faceS / 2 - half,
        faceY - half,
        half * 2,
        half * 2,
        24
      );
      this.artistFaceGfx.lineStyle(1.6, TEAL, 0.8);
      this.artistFaceGfx.strokeRoundedRect(
        c.left + 16 + faceS / 2 - half,
        faceY - half,
        half * 2,
        half * 2,
        24
      );
      cursor = faceY + half + 14;
      this.artistBio.setPosition(cx, cursor);
      this.artistBio.setFontSize(narrow ? 8.5 : 10);
      fitLine(this.artistBio, this.artistBio.full, w - 28);
      cursor += 22;
      this.supportBtn.place(c.right - Math.min(140, w * 0.4) / 2, cursor + 17, Math.min(140, w * 0.4), 34);
      this.artistBtn.setPosition(c.left + Math.min(170, w * 0.5) / 2, cursor + 17);
      this.artistBtn.setSize(Math.min(170, w * 0.5), 34);
      this.artistBtn.text.setFontSize(narrow ? 9 : 10.5);
      cursor += 34;
    } else if (this.tab === 'stats') {
      [this.salesGfx, this.salesCap, this.salesVal, this.salesNote, this.moneyGfx, this.moneyCap, this.moneyNote, this.moneyBar].forEach(
        (p) => p.setVisible(true)
      );
      this.statCards.forEach((card) => [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(true)));
      const salesH = short ? 92 : 104;
      this.salesGfx.clear();
      glass(this.salesGfx, c.left, cursor, w, salesH, 18, {
        tint: 0x0f171b,
        alpha: 0.92,
        edge: TEAL,
        edgeAlpha: 0.4,
        glow: TEAL,
        glowAlpha: 0.12,
        lift: false
      });
      this.salesCap.setPosition(c.right - 16, cursor + 20);
      this.salesVal.setPosition(c.right - 16, cursor + salesH * 0.56);
      this.salesVal.setFontSize(narrow ? 28 : 34);
      this.salesNote.setPosition(c.left + 16, cursor + salesH - 18);
      this.salesNote.setFontSize(narrow ? 8.5 : 9.5);
      fitLine(this.salesNote, this.salesNote.full, w - 32);
      cursor += salesH + 10;

      const gap = 8;
      const cardW = (w - gap * 2) / 3;
      const cardH = 62;
      this.statCards.forEach((card, i) => {
        const x = c.right - cardW - i * (cardW + gap);
        card.gfx.clear();
        glass(card.gfx, x, cursor, cardW, cardH, 14, { tint: 0x0f171b, alpha: 0.86, lift: false, sheen: false });
        card.caption.setPosition(x + cardW - 14, cursor + 20);
        card.caption.setFontSize(narrow ? 8.8 : 9.5);
        fitLine(card.caption, card.caption.text, cardW - 26);
        card.value.setPosition(x + cardW - 14, cursor + 43);
        card.value.setFontSize(narrow ? 16 : 18);
      });
      cursor += cardH + 10;

      const moneyH = 72;
      this.moneyGfx.clear();
      glass(this.moneyGfx, c.left, cursor, w, moneyH, 16, { tint: 0x0f171b, alpha: 0.86, lift: false });
      this.moneyCap.setPosition(c.right - 16, cursor + 22);
      this.moneyCap.setFontSize(narrow ? 9.5 : 10.5);
      fitLine(this.moneyCap, this.moneyCap.full, w - 32);
      this.moneyNote.setPosition(c.left + 16, cursor + 46);
      this.moneyNote.setFontSize(narrow ? 8.2 : 9);
      fitLine(this.moneyNote, this.moneyNote.full, w - 32);
      this.moneyBar.clear();
      this.moneyBar.fillStyle(PAL.panelAlt, 1);
      this.moneyBar.fillRoundedRect(c.left + 16, cursor + 60, w - 32, 4, 2);
      if (this.monetized) {
        this.moneyBar.fillStyle(TEAL, 1);
        this.moneyBar.fillRoundedRect(c.left + 16, cursor + 60, w - 32, 4, 2);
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
          tint: 0x0f171b,
          alpha: 0.84,
          edge: PAL.glassEdge,
          edgeAlpha: 0.18,
          lift: false,
          sheen: false
        });
        row.gfx.fillStyle(TEAL, 0.9);
        row.gfx.fillRoundedRect(c.left + w - 4, y + 12, 3, rowH - 24, 1.5);
        row.iconBg.clear();
        row.iconBg.fillStyle(TEAL, 0.16);
        row.iconBg.fillRoundedRect(c.right - 34, cy - 14, 26, 26, 8);
        row.icon.setDisplaySize(12, 12);
        row.icon.setPosition(c.right - 21, cy);
        row.title.setPosition(c.right - 40, cy - 10);
        row.note.setPosition(c.right - 40, cy + 10);
        row.title.setFontSize(narrow ? 10.5 : 11.5);
        row.note.setFontSize(narrow ? 8.8 : 9.5);
        row.day.setPosition(c.left + 14, cy - 10);
        fitLine(row.title, row.title.full, w - 82);
        fitLine(row.note, row.note.full, w - 82);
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
      this.discoCaption,
      this.collCaption,
      this.artistBanner,
      this.artistName,
      this.artistMeta,
      this.artistFaceImg,
      this.artistFaceGfx,
      this.artistBio,
      this.salesGfx,
      this.salesCap,
      this.salesVal,
      this.salesNote,
      this.moneyGfx,
      this.moneyCap,
      this.moneyNote,
      this.moneyBar
    ]);
    this.discoRows.forEach((r) => {
      hide([r.gfx, r.title, r.meta, r.price]);
      r.zone.input.enabled = false;
    });
    this.collTiles.forEach((t) => {
      hide([t.gfx, t.title, t.meta]);
      t.zone.input.enabled = false;
    });
    this.statCards.forEach((c) => hide([c.gfx, c.caption, c.value]));
    this.artistBtn.setVisible(false);
    this.supportBtn.setVisible(false);
    this.notices.rows.forEach((r) => hide([r.gfx, r.iconBg, r.icon, r.title, r.note, r.day]));
  }
}
