// Deezer-like app — «دیزر». Its own room: purple on black, a bottom dock
// whose middle item is a raised Flow orb, a large Flow card that plays the
// mix, a Flow screen with the queue behind it, a library list with the
// length of every track, a signed-in profile with its account badge and
// purple figure tiles.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { tracksOn, trackColor, trackSeconds } from '../game/appdata.js';
import { BaseScene } from './BaseScene.js';
import { Button, label, shift } from '../ui/Button.js';
import { fa, faShort, faTime } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { tileArt, makePill } from '../ui/appkit.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createHoverLayer, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';
import { safeBottom } from '../ui/view.js';
import { backChevron, noticePool, roomEmpty } from '../ui/appparts.js';

const PURPLE = 0xa238ff;
const PURPLE_HEX = '#a238ff';
const INK = '#ffffff';
const DOCK = [
  { id: 'home', name: 'خانه', icon: 'house' },
  { id: 'flow', name: 'جریان', icon: 'audio-lines' },
  { id: 'library', name: 'کتابخانه', icon: 'library' },
  { id: 'stats', name: 'آمار', icon: 'activity' },
  { id: 'profile', name: 'پروفایل', icon: 'user' }
];
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'];
const QUICK = 3;
const QUEUE = 4;
const LIB_ROWS = 10;
const DOCK_H = 58;

export class AppDeezerScene extends BaseScene {
  constructor() {
    super('AppDeezer');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.tab = DOCK.some((t) => t.id === data?.tab) ? data.tab : 'home';
    this.playing = false;
    this.app = platformById('deezer');
    const deep = shift(PURPLE, -0.64);
    const mid = shift(PURPLE, -0.3);

    this.back = backChevron(this, () => this.backPress());
    this.bellIcon = this.add.image(0, 0, 'icon-bell').setDisplaySize(16, 16).setTint(PAL.ink);
    this.bellZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.bellZone.on('pointerup', () => this.setTab('news'));
    this.bellGfx = this.add.graphics();
    this.bellCount = label(this, 0, 0, '۰', 8, INK, '800').setOrigin(0.5);
    this.plusBtn = makePill(this, {
      fill: PURPLE,
      ink: INK,
      icon: 'plus',
      size: 12,
      onPress: () => this.go('Studio')
    });
    this.searchBtn = makePill(this, {
      fill: 0x17131f,
      ink: PAL.ink,
      icon: 'search',
      size: 12,
      onPress: () => this.openDiscover()
    });
    this.brand = label(this, 0, 0, 'دیزر', 16, PAL.ink, '800').setOrigin(1, 0.5);
    this.brandIcon = this.add.image(0, 0, 'icon-audio-lines').setDisplaySize(17, 17).setTint(PURPLE);

    // The dock at the foot: five items, the Flow orb raised in the middle.
    this.dockGfx = this.add.graphics();
    this.dock = DOCK.map((tab) => {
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

    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };

    // ---- the Flow card that sits at the head of the home page.
    this.flowGfx = add(this.add.graphics());
    this.flowTitle = add(label(this, 0, 0, 'جریان', 24, PAL.ink, '800').setOrigin(1, 0.5));
    this.flowNote = add(label(this, 0, 0, 'میکس بی‌پایان برای تو', 10, '#e6d4ff', '600').setOrigin(1, 0.5));
    this.flowNow = add(label(this, 0, 0, '', 10, '#e6d4ff', '700').setOrigin(0, 0.5));
    this.flowPlayGfx = add(this.add.graphics());
    this.flowPlayIcon = add(this.add.image(0, 0, 'icon-play').setDisplaySize(18, 18).setTint(deep));
    this.flowZone = add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.flowZone.on('pointerup', () => this.togglePlay());
    this.flowNow.full = '';

    // ---- the quick rows under the home card.
    this.quickTitle = add(label(this, 0, 0, 'برای تو', 13, PAL.ink, '700').setOrigin(1, 0.5));
    this.quickRows = [];
    for (let i = 0; i < QUICK; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        title: add(label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        play: add(this.add.image(0, 0, 'icon-play').setDisplaySize(15, 15).setTint(PURPLE)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        rect: null
      };
      row.title.full = '';
      row.meta.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk() && row.track) this.openTrack(row.track);
      });
      this.quickRows.push(row);
    }

    // ---- the Flow screen: the orb, the play button and the queue.
    this.orbGfx = add(this.add.graphics());
    this.orbPlay = add(this.add.image(0, 0, 'icon-play').setDisplaySize(30, 30).setTint(INK));
    this.orbZone = add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.orbZone.on('pointerup', () => this.togglePlay());
    this.nowTitle = add(label(this, 0, 0, '', 16, PAL.ink, '800').setOrigin(0.5, 0.5));
    this.nowMeta = add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0.5, 0.5));
    this.nowTitle.full = '';
    this.nowMeta.full = '';
    this.playBtn = new Button(this, {
      text: 'پخش جریان',
      icon: 'play',
      style: 'primary',
      size: 12,
      height: 38,
      radius: 19,
      onPress: () => this.togglePlay()
    });
    [this.playBtn.gfx, this.playBtn.text, this.playBtn.icon, this.playBtn.zone].forEach(add);
    this.queueTitle = add(label(this, 0, 0, 'بعدی در جریان', 13, PAL.ink, '700').setOrigin(1, 0.5));
    this.queueRows = [];
    for (let i = 0; i < QUEUE; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        title: add(label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        rect: null
      };
      row.title.full = '';
      row.meta.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk() && row.track) this.openTrack(row.track);
      });
      this.queueRows.push(row);
    }

    // ---- the library list.
    this.libCaption = add(label(this, 0, 0, '', 13, PAL.ink, '700').setOrigin(1, 0.5));
    this.libRows = [];
    for (let i = 0; i < LIB_ROWS; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        title: add(label(this, 0, 0, '', 12.5, PAL.ink, '700').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        time: add(label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(0, 0.5)),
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

    // ---- the profile: the avatar, the two-figure strip and the badge.
    this.face = createPortrait(this, 'deezer-face', 240, 240);
    this.faceImg = add(this.add.image(0, 0, 'deezer-face'));
    this.faceGfx = add(this.add.graphics());
    this.proName = add(label(this, 0, 0, '', 21, PAL.ink, '800').setOrigin(0.5, 0.5));
    this.proSub = add(label(this, 0, 0, '', 10.5, PURPLE_HEX, '700').setOrigin(0.5, 0.5));
    this.strip = [0, 1].map(() => ({
      gfx: add(this.add.graphics()),
      caption: add(label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5, 0.5)),
      value: add(label(this, 0, 0, '۰', 19, PURPLE_HEX, '800').setOrigin(0.5, 0.5))
    }));
    this.badge = add(label(this, 0, 0, '', 10.5, PAL.inkDim, '700').setOrigin(0.5, 0.5));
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

    // ---- the stats and the earning state.
    this.statCards = [0, 1, 2, 3].map(() => ({
      gfx: add(this.add.graphics()),
      caption: add(label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5)),
      value: add(label(this, 0, 0, '۰', 19, PURPLE_HEX, '800').setOrigin(1, 0.5))
    }));
    this.moneyGfx = add(this.add.graphics());
    this.moneyCap = add(label(this, 0, 0, '', 10.5, PAL.inkDim, '700').setOrigin(1, 0.5));
    this.moneyNote = add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5));
    this.moneyBar = add(this.add.graphics());

    this.notices = noticePool(this, add, 12);

    this.empty = roomEmpty(this, this.app);
    this.hover = createHoverLayer(this);
    const box = (o) => () => (o.rect ? { ...o.rect, top: o.rect.top + this.content.y } : null);
    this.hover.attach(this.flowZone, box(this.flowZone), () => PURPLE);
    this.orbRect = null;
    this.hover.attach(this.orbZone, () => (this.orbRect ? { ...this.orbRect, top: this.orbRect.top + this.content.y } : null), () => PURPLE);
    this.quickRows.forEach((r) => this.hover.attach(r.zone, box(r), () => PURPLE));
    this.queueRows.forEach((r) =>
      this.hover.attach(r.zone, box(r), () => (r.track ? trackColor(game, r.track) : PURPLE))
    );
    this.libRows.forEach((r) =>
      this.hover.attach(r.zone, box(r), () => (r.track ? trackColor(game, r.track) : PURPLE))
    );

    this.scrollPage = new ScrollPage(this, {
      key: () => `Deezer|${this.tab}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'rows',
      rowH: 54,
      ms: 420,
      reveal: () => fadeIn(this, [this.content], { duration: 300 })
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-K', () => this.openDiscover());
    KEYS.forEach((key, i) => {
      if (DOCK[i]) this.input.keyboard.on(`keydown-${key}`, () => this.setTab(DOCK[i].id));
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

  togglePlay() {
    if (this.leaving) return;
    this.playing = !this.playing;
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
    this.scene.start('Artist', { id: 'p', app: 'deezer', from: 'AppDeezer', tab: 'profile' });
  }

  openDiscover() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Discover', { app: 'deezer' });
  }

  refresh() {
    this.hud.refresh();
    const mine = tracksOn(game, 'deezer');
    const stats = game.statsFor('deezer');
    this.newsCount = this.notices.bind('deezer');
    const top = mine[0] ?? null;

    this.flowNow.full = top ? `حالا: ${top.title}` : 'هنوز ترکی توی جریان نیست';
    this.flowNow.setText(this.flowNow.full);
    this.orbPlay.setTexture(this.playing ? 'icon-pause' : 'icon-play');
    this.orbPlay.setVisible(Boolean(top));
    this.nowTitle.full = top ? top.title : 'جریان خالیه';
    this.nowTitle.setText(this.nowTitle.full);
    this.nowMeta.full = top ? `${faShort(top.streams)} پخش · ${this.app.modelName}` : 'اول یه ترک منتشر کن';
    this.nowMeta.setText(this.nowMeta.full);
    this.playBtn.setText(this.playing ? 'مکث' : 'پخش جریان');
    this.playBtn.setIcon(this.playing ? 'pause' : 'play');
    this.playBtn.setEnabled(Boolean(top));

    this.quickRows.forEach((row, i) => {
      const track = mine[i] ?? null;
      row.track = track;
      if (!track) return;
      row.title.full = track.title;
      row.title.setText(track.title);
      row.meta.full = `جریان · ${faShort(track.streams)} پخش`;
      row.meta.setText(row.meta.full);
    });
    this.queueRows.forEach((row, i) => {
      const track = mine[i + 1] ?? null;
      row.track = track;
      if (!track) return;
      row.title.full = track.title;
      row.title.setText(track.title);
      row.meta.full = `${faShort(track.streams)} پخش`;
      row.meta.setText(row.meta.full);
    });

    this.libCaption.full = `کتابخانه‌ی من · ${fa(mine.length)}`;
    this.libCaption.setText(this.libCaption.full);
    this.libRows.forEach((row, i) => {
      const track = mine[i] ?? null;
      row.track = track;
      if (!track) return;
      row.title.full = track.title;
      row.title.setText(track.title);
      row.meta.full = `${faShort(track.streams)} پخش · ${faTime(trackSeconds(track))}`;
      row.meta.setText(row.meta.full);
      row.time.setText(faTime(trackSeconds(track)));
    });

    this.face.show(game.gender, game.look, 'bust');
    this.proName.setText(game.name || 'بی‌نام');
    this.proSub.setText(`دیزر · ${game.rank}`);
    this.strip[0].caption.setText('طرفدار');
    this.strip[0].value.setText(faShort(stats.followers));
    this.strip[1].caption.setText('ترک');
    this.strip[1].value.setText(fa(mine.length));
    const monetized = game.isMonetized('deezer');
    this.monetized = monetized;
    this.badge.full = monetized ? 'حساب درآمدزا' : 'حساب مستقل';
    this.badge.setText(this.badge.full);
    this.badge.setColor(monetized ? PURPLE_HEX : PAL.inkDim);

    const names = ['استریم کل', 'دنبال‌کننده', 'درآمد', 'در انتظار تسویه'];
    const nums = [stats.streams, stats.followers, stats.earnings, stats.pending];
    this.statCards.forEach((card, i) => {
      card.caption.setText(names[i]);
      card.value.setText(faShort(nums[i]));
    });
    this.moneyCap.full = monetized ? `${this.app.modelName} · درآمدزایی فعال` : `درآمدزایی خاموش · شرط: ${this.app.monetize?.note ?? ''}`;
    this.moneyCap.setColor(monetized ? PURPLE_HEX : '#ffc94a');
    this.moneyCap.setText(this.moneyCap.full);
    this.moneyNote.full = monetized
      ? `${fa(this.app.perStream)} پول هر ${this.app.unitName} · تسویه هر ${fa(this.app.payout.days)} روز`
      : 'حساب درآمد ندارد تا شرط کامل شود';
    this.moneyNote.setText(this.moneyNote.full);

    this.empty.set(`هنوز ترکی روی ${this.app.name} نداری.`, 'با دکمه‌ی + اولین ترکت رو بساز و منتشرش کن.');
    this.empty.setVisible(mine.length === 0 && this.tab === 'home');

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
    const deep = shift(PURPLE, -0.64);
    const mid = shift(PURPLE, -0.3);
    this.width = width;
    this.backdrop.layout(width, view.height);
    this.hud.layout(width);

    const headY = c.top + 18;
    this.back.setPosition(c.left + 19, headY);
    const bellX = c.left + 56;
    this.bellIcon.setPosition(bellX, headY);
    fitZone(this.bellZone, bellX, headY, 32, 32);
    this.bellGfx.clear();
    if (this.newsCount) {
      this.bellGfx.fillStyle(PURPLE, 1);
      this.bellGfx.fillCircle(bellX + 8, headY - 8, 7);
    }
    this.bellCount.setText(fa(Math.min(9, this.newsCount)));
    this.bellCount.setVisible(this.newsCount > 0);
    this.bellCount.setPosition(bellX + 8, headY - 8);
    this.plusBtn.place(c.left + 92, headY, 32, 32);
    this.searchBtn.place(c.left + 128, headY, 32, 32);
    this.brand.setPosition(c.right - 28, headY);
    this.brandIcon.setPosition(c.right - 10, headY);

    // The dock with the raised Flow orb in its middle cell.
    const dockTop = c.top + c.height - DOCK_H - inset;
    this.dockGfx.clear();
    this.dockGfx.fillStyle(0x08070c, 0.97);
    this.dockGfx.fillRect(0, dockTop, width, DOCK_H + inset);
    this.dockGfx.lineStyle(1, 0xffffff, 0.07);
    this.dockGfx.lineBetween(0, dockTop, width, dockTop);
    const cellW = width / DOCK.length;
    this.dock.forEach((item, i) => {
      const x = width - (i + 0.5) * cellW;
      const active = item.tab.id === this.tab || (item.tab.id === 'home' && this.tab === 'news');
      if (item.tab.id === 'flow') {
        this.dockGfx.fillStyle(PURPLE, active ? 1 : 0.85);
        this.dockGfx.fillCircle(x, dockTop - 6, 22);
        this.dockGfx.lineStyle(1, 0xffffff, 0.3);
        this.dockGfx.strokeCircle(x, dockTop - 6, 22);
        item.icon.setPosition(x, dockTop - 6).setTint(INK);
        item.lbl.setPosition(x, dockTop + 32).setColor(active ? PURPLE_HEX : PAL.inkFaint);
        fitZone(item.zone, x, dockTop + 8, cellW, DOCK_H);
      } else {
        item.icon.setPosition(x, dockTop + 20).setTint(active ? PURPLE : 0x7d7d88);
        item.lbl.setPosition(x, dockTop + 40).setColor(active ? PURPLE_HEX : PAL.inkFaint);
        fitZone(item.zone, x, dockTop + DOCK_H / 2, cellW, DOCK_H);
      }
    });

    const top = c.top + 46;
    const bottom = dockTop - 6;
    const avail = Math.max(80, bottom - top);
    this.empty.place(cx, (top + bottom) / 2, w - 40);

    this.hover.clear();
    this.hideAll();

    let cursor = 0;
    if (this.tab === 'home') {
      const cardH = short ? 128 : 148;
      [this.flowGfx, this.flowTitle, this.flowNote, this.flowNow, this.flowPlayGfx, this.flowPlayIcon].forEach((p) =>
        p.setVisible(true)
      );
      this.flowZone.input.enabled = true;
      this.flowZone.rect = { left: c.left, top: cursor, width: w, height: cardH, radius: 22 };
      const g = this.flowGfx;
      g.clear();
      g.fillStyle(deep, 1);
      g.fillRoundedRect(c.left, cursor, w, cardH, 22);
      g.fillStyle(mid, 0.95);
      g.fillRoundedRect(c.left, cursor, w, cardH * 0.7, 22);
      g.fillStyle(shift(PURPLE, 0.2), 0.35);
      g.fillRoundedRect(c.left, cursor, w, cardH * 0.4, 22);
      for (let i = 0; i < 5; i += 1) {
        g.lineStyle(2, 0xffffff, 0.1 - i * 0.015);
        g.beginPath();
        g.arc(c.left + w * 0.2, cursor + cardH + 20, cardH * (0.4 + i * 0.16), Math.PI, Math.PI * 2, false);
        g.strokePath();
      }
      this.flowTitle.setPosition(c.right - 18, cursor + 32);
      this.flowTitle.setFontSize(narrow ? 20 : 24);
      this.flowNote.setPosition(c.right - 18, cursor + 60);
      this.flowNote.setFontSize(narrow ? 9 : 10);
      this.flowNow.setPosition(c.left + 18, cursor + cardH - 20);
      this.flowNow.setFontSize(narrow ? 8.8 : 10);
      fitLine(this.flowNow, this.flowNow.full, w - 96);

      const px = c.left + 32;
      const py = cursor + cardH / 2 + 8;
      this.flowPlayGfx.clear();
      this.flowPlayGfx.fillStyle(0xffffff, 1);
      this.flowPlayGfx.fillCircle(px, py, 20);
      this.flowPlayIcon.setTexture(this.playing ? 'icon-pause' : 'icon-play');
      this.flowPlayIcon.setPosition(px, py);
      fitZone(this.flowZone, c.left + w / 2, cursor + cardH / 2, w, cardH);
      cursor += cardH + 16;

      this.quickTitle.setVisible(true);
      this.quickTitle.setPosition(c.right, cursor + 8);
      this.quickTitle.setFontSize(narrow ? 11.5 : 13);
      cursor += 22;
      const rowH = short ? 46 : 52;
      this.quickRows.forEach((row, i) => {
        if (!row.track) return;
        const y = cursor + i * (rowH + 6);
        const cy = y + rowH / 2;
        [row.gfx, row.title, row.meta, row.play].forEach((p) => p.setVisible(true));
        row.zone.input.enabled = true;
        row.rect = { left: c.left, top: y, width: w, height: rowH, radius: 14 };
        row.gfx.clear();
        glass(row.gfx, c.left, y, w, rowH, 14, {
          tint: 0x120e1a,
          alpha: 0.84,
          edge: PURPLE,
          edgeAlpha: 0.28,
          lift: false,
          sheen: false
        });
        const artS = rowH - 18;
        const artX = c.right - 9 - artS;
        tileArt(row.gfx, artX, y + 9, artS, trackColor(game, row.track), 10);
        row.title.setPosition(artX - 10, cy - 8);
        row.meta.setPosition(artX - 10, cy + 9);
        row.title.setFontSize(narrow ? 10.5 : 12);
        row.meta.setFontSize(narrow ? 8.2 : 9);
        row.play.setPosition(c.left + 20, cy);
        fitLine(row.title, row.title.full, Math.max(60, artX - 10 - (c.left + 42)));
        fitLine(row.meta, row.meta.full, Math.max(60, artX - 10 - (c.left + 42)));
        fitZone(row.zone, cx, cy, w, rowH);
      });
      cursor += QUICK * (rowH + 6);
    } else if (this.tab === 'flow') {
      const orbR = short ? 46 : 54;
      const orbY = cursor + orbR + 12;
      [this.orbGfx, this.orbPlay, this.nowTitle, this.nowMeta].forEach((p) => p.setVisible(true));
      this.orbZone.input.enabled = true;
      this.orbRect = { left: cx - orbR, top: orbY - orbR, width: orbR * 2, height: orbR * 2, radius: orbR };
      const g = this.orbGfx;
      g.clear();
      g.fillStyle(deep, 1);
      g.fillCircle(cx, orbY, orbR);
      g.fillStyle(mid, 0.95);
      g.fillCircle(cx, orbY, orbR * 0.94);
      for (let i = 0; i < 4; i += 1) {
        g.lineStyle(2, 0xffffff, 0.14 - i * 0.025);
        g.strokeCircle(cx, orbY, orbR * (0.82 - i * 0.16));
      }
      g.lineStyle(2, 0xffffff, 0.35);
      g.strokeCircle(cx, orbY, orbR);
      this.orbPlay.setPosition(cx, orbY);
      fitZone(this.orbZone, cx, orbY, orbR * 2, orbR * 2);
      cursor = orbY + orbR + 22;
      this.nowTitle.setPosition(cx, cursor);
      this.nowTitle.setFontSize(narrow ? 14 : 16);
      fitLine(this.nowTitle, this.nowTitle.full, w - 30);
      this.nowMeta.setPosition(cx, cursor + 20);
      fitLine(this.nowMeta, this.nowMeta.full, w - 30);
      cursor += 38;
      this.playBtn.setVisible(true);
      this.playBtn.setPosition(cx, cursor + 19);
      this.playBtn.setSize(Math.min(190, w * 0.62), 38);
      this.playBtn.text.setFontSize(narrow ? 11 : 12);
      cursor += 38 + 18;

      this.queueTitle.setVisible(true);
      this.queueTitle.setPosition(c.right, cursor + 8);
      this.queueTitle.setFontSize(narrow ? 11.5 : 13);
      cursor += 22;
      const rowH = 44;
      this.queueRows.forEach((row, i) => {
        if (!row.track) return;
        const y = cursor + i * (rowH + 4);
        const cy = y + rowH / 2;
        [row.gfx, row.title, row.meta].forEach((p) => p.setVisible(true));
        row.zone.input.enabled = true;
        row.rect = { left: c.left, top: y, width: w, height: rowH, radius: 12 };
        row.gfx.clear();
        glass(row.gfx, c.left, y, w, rowH, 12, {
          tint: 0x120e1a,
          alpha: 0.8,
          edge: PAL.glassEdge,
          edgeAlpha: 0.18,
          lift: false,
          sheen: false
        });
        row.title.setPosition(c.right - 12, cy);
        row.meta.setPosition(c.left + 12, cy);
        row.title.setFontSize(narrow ? 10.5 : 11.5);
        fitLine(row.title, row.title.full, Math.max(60, w - 120));
        fitZone(row.zone, cx, cy, w, rowH);
      });
      cursor += QUEUE * (rowH + 4);
    } else if (this.tab === 'library') {
      this.libCaption.setVisible(true);
      this.libCaption.setPosition(c.right, cursor + 8);
      this.libCaption.setFontSize(narrow ? 11.5 : 13);
      cursor += 22;
      const rowH = 54;
      this.libRows.forEach((row, i) => {
        if (!row.track) return;
        const y = cursor + i * rowH;
        const cy = y + rowH / 2;
        [row.gfx, row.title, row.meta, row.time].forEach((p) => p.setVisible(true));
        row.zone.input.enabled = true;
        row.rect = { left: c.left, top: y, width: w, height: rowH, radius: 12 };
        row.gfx.clear();
        glass(row.gfx, c.left, y, w, rowH, 12, {
          tint: 0x120e1a,
          alpha: 0.82,
          edge: PAL.glassEdge,
          edgeAlpha: 0.18,
          lift: false,
          sheen: false
        });
        const artS = 38;
        tileArt(row.gfx, c.right - 10 - artS, cy - artS / 2, artS, trackColor(game, row.track), 8);
        row.title.setPosition(c.right - artS - 18, cy - 9);
        row.title.setFontSize(narrow ? 11 : 12.5);
        row.meta.setPosition(c.right - artS - 18, cy + 9);
        row.meta.setFontSize(narrow ? 8.2 : 9);
        row.time.setPosition(c.left + 10, cy);
        const maxW = Math.max(50, (c.right - artS - 18) - (c.left + 18 + row.time.width + 8));
        fitLine(row.title, row.title.full, maxW);
        fitLine(row.meta, row.meta.full, maxW);
        fitZone(row.zone, cx, cy, w, rowH);
      });
      cursor += LIB_ROWS * rowH;
    } else if (this.tab === 'stats') {
      [this.moneyGfx, this.moneyCap, this.moneyNote, this.moneyBar].forEach((p) => p.setVisible(true));
      this.statCards.forEach((card) => [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(true)));
      const gap = 10;
      const cardW = (w - gap) / 2;
      const cardH = 62;
      this.statCards.forEach((card, i) => {
        const col = i % 2;
        const rowAt = Math.floor(i / 2);
        const x = c.right - cardW - col * (cardW + gap);
        const y = cursor + rowAt * (cardH + gap);
        card.gfx.clear();
        glass(card.gfx, x, y, cardW, cardH, 14, { tint: 0x120e1a, alpha: 0.86, lift: false, sheen: false });
        card.gfx.fillStyle(PURPLE, 0.9);
        card.gfx.fillRoundedRect(x + cardW - 3, y + 12, 2.5, cardH - 24, 1.25);
        card.caption.setPosition(x + cardW - 14, y + 20);
        card.caption.setFontSize(narrow ? 8.8 : 9.5);
        fitLine(card.caption, card.caption.text, cardW - 26);
        card.value.setPosition(x + cardW - 14, y + 43);
        card.value.setFontSize(narrow ? 16 : 19);
      });
      cursor += 2 * cardH + gap + 12;
      const moneyH = 72;
      this.moneyGfx.clear();
      glass(this.moneyGfx, c.left, cursor, w, moneyH, 16, { tint: 0x120e1a, alpha: 0.86, lift: false });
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
        this.moneyBar.fillStyle(PURPLE, 1);
        this.moneyBar.fillRoundedRect(c.left + 16, cursor + 60, w - 32, 4, 2);
      }
      cursor += moneyH;
    } else if (this.tab === 'profile') {
      [this.faceImg, this.faceGfx, this.proName, this.proSub, this.badge].forEach((p) => p.setVisible(true));
      this.strip.forEach((cell) => {
        cell.caption.setVisible(true);
        cell.value.setVisible(true);
      });
      this.artistBtn.setVisible(true);
      const faceS = 104;
      const faceY = cursor + faceS / 2 + 10;
      this.faceImg.setPosition(cx, faceY).setDisplaySize(faceS, faceS);
      const g = this.faceGfx;
      g.clear();
      g.fillStyle(0x0c0912, 1);
      g.fillCircle(cx, faceY, faceS / 2 + 4);
      g.lineStyle(2.4, PURPLE, 0.9);
      g.strokeCircle(cx, faceY, faceS / 2 + 4);
      this.proName.setPosition(cx, faceY + faceS / 2 + 24);
      this.proName.setFontSize(narrow ? 18 : 21);
      fitLine(this.proName, this.proName.text, w - 20);
      this.proSub.setPosition(cx, faceY + faceS / 2 + 46);
      this.badge.setPosition(cx, faceY + faceS / 2 + 66);
      this.badge.setFontSize(narrow ? 9.5 : 10.5);
      cursor = faceY + faceS / 2 + 84;

      const gap = 8;
      const cellW = (w - gap) / 2;
      const cellH = 58;
      this.strip.forEach((cell, i) => {
        const x = c.right - cellW - i * (cellW + gap);
        cell.gfx.setVisible(true);
        cell.gfx.clear();
        glass(cell.gfx, x, cursor, cellW, cellH, 14, { tint: 0x120e1a, alpha: 0.86, lift: false, sheen: false });
        cell.caption.setPosition(x + cellW / 2, cursor + 19);
        cell.value.setPosition(x + cellW / 2, cursor + 39);
      });
      cursor += cellH + 12;
      this.artistBtn.setPosition(cx, cursor + 17);
      this.artistBtn.setSize(Math.min(190, w * 0.66), 34);
      this.artistBtn.text.setFontSize(narrow ? 9 : 10.5);
      cursor += 34;
    } else {
      const rowH = short ? 60 : 66;
      this.notices.rows.forEach((row, i) => {
        if (!row.item) return;
        [row.gfx, row.iconBg, row.icon, row.title, row.note, row.day].forEach((p) => p.setVisible(true));
        const y = cursor + i * (rowH + 6);
        const cy = y + rowH / 2;
        row.gfx.clear();
        glass(row.gfx, c.left, y, w, rowH, 14, {
          tint: 0x120e1a,
          alpha: 0.84,
          edge: PAL.glassEdge,
          edgeAlpha: 0.2,
          lift: false,
          sheen: false
        });
        row.iconBg.clear();
        row.iconBg.fillStyle(PURPLE, 0.18);
        row.iconBg.fillCircle(c.right - 26, cy, 16);
        row.iconBg.lineStyle(1, PURPLE, 0.5);
        row.iconBg.strokeCircle(c.right - 26, cy, 16);
        row.icon.setDisplaySize(12, 12);
        row.icon.setPosition(c.right - 26, cy);
        row.title.setPosition(c.right - 50, cy - 10);
        row.note.setPosition(c.right - 50, cy + 10);
        row.title.setFontSize(narrow ? 10.5 : 11.5);
        row.note.setFontSize(narrow ? 8.8 : 9.5);
        row.day.setPosition(c.left + 14, cy - 10);
        fitLine(row.title, row.title.full, w - 96);
        fitLine(row.note, row.note.full, w - 96);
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
      this.flowGfx,
      this.flowTitle,
      this.flowNote,
      this.flowNow,
      this.flowPlayGfx,
      this.flowPlayIcon,
      this.quickTitle,
      this.orbGfx,
      this.orbPlay,
      this.nowTitle,
      this.nowMeta,
      this.queueTitle,
      this.libCaption,
      this.faceImg,
      this.faceGfx,
      this.proName,
      this.proSub,
      this.badge,
      this.moneyGfx,
      this.moneyCap,
      this.moneyNote,
      this.moneyBar
    ]);
    this.hidePlay = false;
    this.flowZone.input.enabled = false;
    this.flowZone.rect = null;
    this.orbZone.input.enabled = false;
    this.orbRect = null;
    this.quickRows.forEach((r) => {
      hide([r.gfx, r.title, r.meta, r.play]);
      r.zone.input.enabled = false;
    });
    this.queueRows.forEach((r) => {
      hide([r.gfx, r.title, r.meta]);
      r.zone.input.enabled = false;
    });
    this.libRows.forEach((r) => {
      hide([r.gfx, r.title, r.meta, r.time]);
      r.zone.input.enabled = false;
    });
    this.strip.forEach((cell) => hide([cell.gfx, cell.caption, cell.value]));
    this.statCards.forEach((c) => hide([c.gfx, c.caption, c.value]));
    this.playBtn.setVisible(false);
    this.artistBtn.setVisible(false);
    this.notices.rows.forEach((r) => hide([r.gfx, r.iconBg, r.icon, r.title, r.note, r.day]));
  }
}
