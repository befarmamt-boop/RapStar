// TikTok-like app — «تیکتاک». Its own room: black with cyan and pink, a
// vertical clip viewport with the action rail down its side and the caption
// over its foot, the For You and Following switch at the top, a grid of
// clips, a composer that posts a clip for the day, the creator figures in
// the profile and the inbox at the foot.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { tracksOn, trackColor, stageName } from '../game/appdata.js';
import { artistFollowed } from '../game/artistdata.js';
import { BaseScene } from './BaseScene.js';
import { Button, label, shift } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { makePill } from '../ui/appkit.js';
import { createNameField } from '../ui/nameField.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createHoverLayer, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';
import { safeBottom } from '../ui/view.js';
import { backChevron, noticePool, roomEmpty } from '../ui/appparts.js';

const CYAN = 0x25f4ee;
const CYAN_HEX = '#25f4ee';
const PINK = 0xfe2d55;
const PINK_HEX = '#fe2d55';
const INK = '#04181a';
const NAV = [
  { id: 'home', name: 'خانه', icon: 'house' },
  { id: 'clips', name: 'کلیپ‌ها', icon: 'film' },
  { id: 'publish', name: 'کلیپ تازه', icon: 'plus' },
  { id: 'news', name: 'اعلان', icon: 'bell' },
  { id: 'profile', name: 'پروفایل', icon: 'user' }
];
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'];
const CLIP_TILES = 6;
const BAR_H = 56;

export class AppTiktokScene extends BaseScene {
  constructor() {
    super('AppTiktok');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.tab = NAV.some((t) => t.id === data?.tab) ? data.tab : 'home';
    this.mode = 'foryou';
    this.clipIndex = 0;
    this.playing = true;
    this.liked = new Set();
    this.saved = new Set();
    this.app = platformById('tiktok');

    this.back = backChevron(this, () => this.backPress(), { width: 34, height: 28 });
    this.searchBtn = makePill(this, {
      fill: 0x141416,
      ink: PAL.ink,
      icon: 'search',
      size: 12,
      onPress: () => this.openDiscover()
    });
    this.brand = label(this, 0, 0, 'تیک‌تاک', 16, PAL.ink, '800').setOrigin(0.5, 0.5);
    this.modeTabs = [
      { id: 'following', name: 'دنبال‌شده' },
      { id: 'foryou', name: 'برای تو' }
    ].map((m) => ({
      ...m,
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
      lbl: label(this, 0, 0, m.name, 12.5, PAL.inkDim, '700').setOrigin(0.5, 0.5)
    }));
    this.modeTabs.forEach((m) =>
      m.zone.on('pointerup', () => {
        if (this.tapOk()) this.setMode(m.id);
      })
    );
    this.modeGfx = this.add.graphics();

    // The bottom bar: five icons, the middle one the clip composer.
    this.navGfx = this.add.graphics();
    this.nav = NAV.map((tab) => {
      const zone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => {
        if (this.tapOk()) this.setTab(tab.id);
      });
      return {
        tab,
        zone,
        icon: this.add.image(0, 0, `icon-${tab.icon}`).setDisplaySize(20, 20),
        lbl: label(this, 0, 0, tab.name, 8, PAL.inkFaint, '600').setOrigin(0.5, 0.5)
      };
    });

    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };

    // ---- the clip viewport: the picture, the action rail and the caption.
    this.clipGfx = add(this.add.graphics());
    this.clipPlay = add(this.add.image(0, 0, 'icon-pause').setDisplaySize(34, 34).setTint(0xffffff));
    this.clipZone = add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.clipZone.on('pointerup', () => {
      if (this.tapOk()) this.togglePlay();
    });
    this.clipAvatarGfx = add(this.add.graphics());
    this.clipAvatar = add(this.add.image(0, 0, 'icon-user').setDisplaySize(14, 14).setTint(0xffffff));
    this.clipHeartGfx = add(this.add.graphics());
    this.clipHeart = add(this.add.image(0, 0, 'icon-heart').setDisplaySize(22, 22).setTint(0xffffff));
    this.clipLikes = add(label(this, 0, 0, '۰', 9.5, '#ffffff', '700').setOrigin(0.5, 0.5));
    this.clipComment = add(this.add.image(0, 0, 'icon-message-circle').setDisplaySize(20, 20).setTint(0xffffff));
    this.clipComments = add(label(this, 0, 0, '۰', 9.5, '#ffffff', '700').setOrigin(0.5, 0.5));
    this.clipBookmark = add(this.add.image(0, 0, 'icon-save').setDisplaySize(20, 20).setTint(0xffffff));
    this.clipSaves = add(label(this, 0, 0, '۰', 9.5, '#ffffff', '700').setOrigin(0.5, 0.5));
    this.clipShare = add(this.add.image(0, 0, 'icon-megaphone').setDisplaySize(20, 20).setTint(0xffffff));
    this.clipShares = add(label(this, 0, 0, '۰', 9.5, '#ffffff', '700').setOrigin(0.5, 0.5));
    this.heartZone = add(this.add.zone(0, 0, 40, 56).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.heartZone.on('pointerup', () => {
      if (this.tapOk() && this.clipTrack) this.toggleLike(this.clipTrack.id);
    });
    this.saveZone = add(this.add.zone(0, 0, 40, 56).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.saveZone.on('pointerup', () => {
      if (this.tapOk() && this.clipTrack) this.toggleSaveClip(this.clipTrack.id);
    });
    this.clipAuthor = add(label(this, 0, 0, '', 13, '#ffffff', '800').setOrigin(0, 0.5));
    this.clipCaption = add(label(this, 0, 0, '', 11, '#ffffff', '600').setOrigin(0, 0.5));
    this.clipMusic = add(label(this, 0, 0, '', 9.5, '#d8fbfc', '600').setOrigin(0, 0.5));
    this.clipPrev = add(this.add.image(0, 0, 'icon-chevrons-right').setDisplaySize(16, 16).setTint(0xffffff));
    this.clipPrevZone = add(this.add.zone(0, 0, 40, 36).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.clipPrevZone.on('pointerup', () => {
      if (this.tapOk()) this.stepClip(1);
    });
    this.clipNext = add(this.add.image(0, 0, 'icon-chevrons-left').setDisplaySize(16, 16).setTint(0xffffff));
    this.clipNextZone = add(this.add.zone(0, 0, 40, 36).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.clipNextZone.on('pointerup', () => {
      if (this.tapOk()) this.stepClip(-1);
    });
    this.clipTrack = null;

    // ---- the grid of clips in the library tab.
    this.clipsCaption = add(label(this, 0, 0, '', 13, PAL.ink, '700').setOrigin(1, 0.5));
    this.clipTiles = [];
    for (let i = 0; i < CLIP_TILES; i += 1) {
      const tile = {
        gfx: add(this.add.graphics()),
        views: add(label(this, 0, 0, '', 8.5, '#ffffff', '700').setOrigin(0, 1)),
        title: add(label(this, 0, 0, '', 9, PAL.ink, '700').setOrigin(0.5, 0)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        rect: null
      };
      tile.title.full = '';
      tile.zone.on('pointerup', () => {
        if (this.tapOk() && tile.track) this.openTrack(tile.track);
      });
      this.clipTiles.push(tile);
    }

    // ---- the composer for a clip.
    this.compGfx = add(this.add.graphics());
    this.compTitle = add(label(this, 0, 0, 'کلیپ تازه', 15, PAL.ink, '800').setOrigin(1, 0.5));
    this.compNote = add(label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5, 0.5));
    this.field = createNameField({ placeholder: 'کپشن کلیپت رو بنویس', onEnter: () => this.sendClip(), maxLength: 120 });
    this.sendBtn = makePill(this, {
      fill: CYAN,
      ink: INK,
      icon: 'message-circle',
      text: 'انتشار کلیپ',
      size: 11.5,
      onPress: () => this.sendClip()
    });
    [this.sendBtn.gfx, this.sendBtn.textObj, this.sendBtn.iconObj, this.sendBtn.zone].forEach(add);

    // ---- the inbox.
    this.notices = noticePool(this, add, 12);

    // ---- the profile: the face, the counts and the creator figures.
    this.face = createPortrait(this, 'tiktok-face', 240, 240);
    this.faceImg = add(this.add.image(0, 0, 'tiktok-face'));
    this.faceGfx = add(this.add.graphics());
    this.proName = add(label(this, 0, 0, '', 19, PAL.ink, '800').setOrigin(0.5, 0.5));
    this.proHandle = add(label(this, 0, 0, '', 10, CYAN_HEX, '700').setOrigin(0.5, 0.5));
    this.proCounts = [0, 1, 2].map(() => ({
      caption: add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0.5, 0.5)),
      value: add(label(this, 0, 0, '۰', 18, PAL.ink, '800').setOrigin(0.5, 0.5))
    }));
    this.creatorGfx = add(this.add.graphics());
    this.creatorCap = add(label(this, 0, 0, '', 10, PAL.inkDim, '700').setOrigin(1, 0.5));
    this.creatorNote = add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5));
    this.creatorVals = [0, 1].map(() => add(label(this, 0, 0, '۰', 15, CYAN_HEX, '800').setOrigin(0, 0.5)));
    this.creatorCaps = [0, 1].map(() => add(label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0, 0.5)));
    this.artistBtn = new Button(this, {
      text: 'صفحه‌ی هنرمند',
      icon: 'user',
      style: 'ghost',
      size: 10.5,
      height: 34,
      radius: 17,
      onPress: () => this.openArtist()
    });
    [this.artistBtn.gfx, this.artistBtn.text, this.artistBtn.icon, this.artistBtn.zone].forEach(add);

    this.empty = roomEmpty(this, this.app, 'film');
    this.empty.set('هنوز کلیپی نداری.', 'با «کلیپ تازه» اولین کلیپت رو بذار.');

    this.hover = createHoverLayer(this);
    const box = (o) => () => (o.rect ? { ...o.rect, top: o.rect.top + this.content.y } : null);
    this.clipTiles.forEach((t) => this.hover.attach(t.zone, box(t), () => CYAN));

    this.scrollPage = new ScrollPage(this, {
      key: () => `Tiktok|${this.tab}|${this.mode}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'grid',
      ms: 420,
      reveal: () => fadeIn(this, [this.content], { duration: 300 })
    });

    this.input.keyboard.on('keydown-ESC', () => {
      if (document.activeElement === this.field.el) {
        this.field.el.blur();
        return;
      }
      this.backPress();
    });
    this.input.keyboard.on('keydown-K', () => this.openDiscover());
    KEYS.forEach((key, i) => {
      if (NAV[i]) this.input.keyboard.on(`keydown-${key}`, () => this.setTab(NAV[i].id));
    });

    this.events.once('shutdown', () => this.field.destroy());
    this.field.el.style.display = this.tab === 'publish' ? '' : 'none';

    this.refresh();
    this.applyView(this.scale.gameSize);
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.field.el.blur();
    this.scene.start('Social');
  }

  setTab(id) {
    if (this.leaving || this.tab === id) return;
    this.tab = id;
    if (id !== 'publish') this.field.el.blur();
    feel('tick');
    click(0.6);
    this.refresh();
  }

  setMode(id) {
    if (this.leaving || this.mode === id) return;
    this.mode = id;
    this.clipIndex = 0;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  togglePlay() {
    if (this.leaving) return;
    this.playing = !this.playing;
    feel('pick');
    this.refresh();
  }

  toggleLike(id) {
    if (this.leaving) return;
    if (this.liked.has(id)) this.liked.delete(id);
    else this.liked.add(id);
    feel('pick');
    click(0.6);
    this.refresh();
  }

  toggleSaveClip(id) {
    if (this.leaving) return;
    if (this.saved.has(id)) this.saved.delete(id);
    else this.saved.add(id);
    feel('tick');
    click(0.6);
    this.refresh();
  }

  stepClip(delta) {
    const count = this.clips().length;
    if (!count) return;
    this.clipIndex = (this.clipIndex + delta + count) % count;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  sendClip() {
    if (this.leaving) return;
    const post = game.post(this.field.value || 'کلیپ تازه‌ام اومد');
    if (!post) {
      feel('deny');
      this.refresh();
      return;
    }
    feel('publish');
    click(1.1);
    this.field.value = '';
    this.tab = 'home';
    this.refresh();
  }

  openTrack(track) {
    if (this.leaving || !track) return;
    feel('pick');
    this.field.el.blur();
    this.go('Track', { id: track.id });
  }

  openArtist() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Artist', { id: 'p', app: 'tiktok', from: 'AppTiktok', tab: 'profile' });
  }

  openDiscover() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Discover', { app: 'tiktok' });
  }

  /// The clips the feed plays: every track on the platform, or only the
  /// ones the artist's followed names put out.
  clips() {
    const mine = tracksOn(game, 'tiktok');
    if (this.mode !== 'following') return mine;
    const follows = game.follows ?? {};
    return mine.filter((track) => {
      const owner = Object.keys(follows).find((id) => follows[id] && track.featureId === id);
      return Boolean(owner);
    });
  }

  refresh() {
    this.hud.refresh();
    this.newsCount = this.notices.bind('tiktok');
    const mine = tracksOn(game, 'tiktok');
    const stats = game.statsFor('tiktok');
    const list = this.clips();
    if (this.clipIndex >= list.length) this.clipIndex = 0;
    this.clipTrack = list[this.clipIndex] ?? null;

    if (this.clipTrack) {
      const track = this.clipTrack;
      const likes = Math.round((track.streams ?? 0) * 0.08) + (this.liked.has(track.id) ? 1 : 0);
      this.clipAuthor.setText(`@${(game.name || 'artist').replace(/\s+/g, '_')}`);
      this.clipCaption.full = track.title;
      this.clipCaption.setText(track.title);
      this.clipMusic.full = `♫ ${stageName(track)} · صدا اصلی`;
      this.clipMusic.setText(this.clipMusic.full);
      this.clipLikes.setText(faShort(likes));
      this.clipComments.setText(faShort(track.shares ?? 0));
      this.clipSaves.setText(faShort(track.saves ?? 0));
      this.clipShares.setText(faShort(track.shares ?? 0));
      this.clipHeart.setTint(this.liked.has(track.id) ? PINK : 0xffffff);
      this.clipBookmark.setTint(this.saved.has(track.id) ? CYAN : 0xffffff);
    }

    this.clipTiles.forEach((tile, i) => {
      const track = mine[i] ?? null;
      tile.track = track;
      if (!track) return;
      tile.title.full = track.title;
      tile.title.setText(track.title);
      tile.views.setText(faShort(track.streams));
    });

    const posted = game.lastPostDay === game.day;
    this.sendBtn.setText(posted ? 'امروز کلیپ گذاشتی' : 'انتشار کلیپ');
    this.sendBtn.setEnabled(!posted);
    this.compNote.full = posted
      ? `روز ${fa(game.day)} · فردا دوباره می‌تونی کلیپ بذاری`
      : `روز ${fa(game.day)} · کلیپ روی فید و طرفدارها اثر داره`;
    this.compNote.setText(this.compNote.full);

    this.face.show(game.gender, game.look, 'bust');
    this.proName.setText(game.name || 'بی‌نام');
    this.proHandle.setText(`@${(game.name || 'artist').replace(/\s+/g, '_')}`);
    const values = [faShort(stats.followers), faShort(mine.reduce((s, t) => s + (t.streams ?? 0), 0)), fa(mine.length)];
    const captions = ['دنبال‌کننده', 'پسند', 'کلیپ'];
    this.proCounts.forEach((cell, i) => {
      cell.caption.setText(captions[i]);
      cell.value.setText(values[i]);
    });
    this.creatorCap.setText('آمار سازنده');
    const monetized = game.isMonetized('tiktok');
    this.monetized = monetized;
    this.creatorNote.full = monetized ? 'درآمدزایی فعال · RPM' : 'درآمدزایی خاموش';
    this.creatorNote.setText(this.creatorNote.full);
    this.creatorNote.setColor(monetized ? CYAN_HEX : '#ffc94a');
    this.creatorCaps[0].setText('بازدید');
    this.creatorVals[0].setText(faShort(stats.units));
    this.creatorCaps[1].setText('درآمد');
    this.creatorVals[1].setText(faShort(stats.earnings));

    this.empty.set(
      this.mode === 'following' ? 'از این هنرمندها کلیپی نیست.' : 'هنوز کلیپی نداری.',
      this.mode === 'following' ? 'از هنرمندهای صفحه‌ی رقبا دنبالشون کن.' : 'با «کلیپ تازه» اولین کلیپت رو بذار.'
    );
    this.empty.setVisible(list.length === 0);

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

    // The top: back on the left, the two feeds in the middle, search right.
    const headY = c.top + 20;
    this.back.setPosition(c.left + 17, headY);
    this.searchBtn.place(c.right - 16, headY, 30, 30);
    this.brand.setVisible(false);
    this.modeGfx.clear();
    this.modeTabs.forEach((m, i) => {
      const x = cx + (i === 0 ? -34 : 34);
      const active = m.id === this.mode;
      m.lbl.setPosition(x, headY).setColor(active ? '#ffffff' : 'rgba(255,255,255,0.55)');
      m.lbl.setFontSize(narrow ? 11 : 12.5);
      fitZone(m.zone, x, headY, 68, 34);
      if (active) {
        this.modeGfx.fillStyle(0xffffff, 1);
        this.modeGfx.fillRoundedRect(x - 16, headY + 13, 32, 2.5, 1.25);
      }
    });

    // The bottom bar with the raised composer button in the middle.
    const barTop = c.top + c.height - BAR_H - inset;
    this.navGfx.clear();
    this.navGfx.fillStyle(0x050506, 0.97);
    this.navGfx.fillRect(0, barTop, width, BAR_H + inset);
    this.navGfx.lineStyle(1, 0xffffff, 0.08);
    this.navGfx.lineBetween(0, barTop, width, barTop);
    const cellW = width / NAV.length;
    this.nav.forEach((item, i) => {
      const x = width - (i + 0.5) * cellW;
      const active = item.tab.id === this.tab;
      if (item.tab.id === 'publish') {
        this.navGfx.fillStyle(CYAN, 1);
        this.navGfx.fillRoundedRect(x - 20, barTop - 6, 40, 28, 9);
        this.navGfx.fillStyle(PINK, 1);
        this.navGfx.fillRoundedRect(x - 17, barTop - 6, 4, 28, 2);
        item.icon.setPosition(x, barTop + 8).setTint(INK);
        item.lbl.setPosition(x, barTop + 34).setColor(active ? CYAN_HEX : PAL.inkFaint);
      } else {
        item.icon.setPosition(x, barTop + 19).setTint(active ? 0xffffff : 0x7d7d88);
        item.lbl.setPosition(x, barTop + 38).setColor(active ? '#ffffff' : PAL.inkFaint);
      }
      fitZone(item.zone, x, barTop + BAR_H / 2, cellW, BAR_H);
    });

    const top = c.top + 44;
    const bottom = barTop - 6;
    const avail = Math.max(80, bottom - top);
    this.empty.place(cx, (top + bottom) / 2, w - 40);

    this.hover.clear();
    this.hideAll();

    let cursor = 0;
    if (this.tab === 'home') {
      if (this.clipTrack) {
        const track = this.clipTrack;
        const clipH = Math.min(avail - 4, Math.max(short ? 280 : 360, avail * 0.72));
        const clipW = w;
        const x = c.left;
        const y = cursor;
        const color = trackColor(game, track);
        const deep = shift(color, -0.66);
        const mid = shift(color, -0.25);
        this.clipRect = { left: x, top: y, width: clipW, height: clipH, radius: 18 };
        [
          this.clipGfx,
          this.clipPlay,
          this.clipAvatarGfx,
          this.clipAvatar,
          this.clipHeartGfx,
          this.clipHeart,
          this.clipLikes,
          this.clipComment,
          this.clipComments,
          this.clipBookmark,
          this.clipSaves,
          this.clipShare,
          this.clipShares,
          this.clipAuthor,
          this.clipCaption,
          this.clipMusic,
          this.clipPrev,
          this.clipNext
        ].forEach((p) => p.setVisible(true));
        this.clipZone.input.enabled = true;
        this.heartZone.input.enabled = true;
        this.saveZone.input.enabled = true;
        this.clipPrevZone.input.enabled = true;
        this.clipNextZone.input.enabled = true;

        const g = this.clipGfx;
        g.clear();
        g.fillStyle(deep, 1);
        g.fillRoundedRect(x, y, clipW, clipH, 18);
        g.fillStyle(mid, 0.95);
        g.fillRoundedRect(x, y, clipW, clipH * 0.62, 18);
        g.fillStyle(shift(color, 0.22), 0.3);
        g.fillRoundedRect(x, y, clipW, clipH * 0.34, 18);
        for (let i = 0; i < 3; i += 1) {
          g.fillStyle(0xffffff, 0.06);
          g.fillCircle(x + clipW * 0.28 + i * 30, y + clipH * 0.38 + i * 16, 46 - i * 10);
        }
        // The cyan and pink bars along the top: the clip's own frame.
        g.fillStyle(CYAN, 0.85);
        g.fillRoundedRect(x + 14, y + 12, 26, 3, 1.5);
        g.fillStyle(PINK, 0.85);
        g.fillRoundedRect(x + 44, y + 12, 14, 3, 1.5);
        g.lineStyle(1, 0xffffff, 0.14);
        g.strokeRoundedRect(x + 0.5, y + 0.5, clipW - 1, clipH - 1, 17.5);

        this.clipPlay.setTexture(this.playing ? 'icon-pause' : 'icon-play');
        this.clipPlay.setPosition(x + clipW / 2, y + clipH * 0.42);
        this.clipPlay.setAlpha(this.playing ? 0.9 : 0.75);
        fitZone(this.clipZone, x + clipW / 2, y + clipH * 0.42, clipW, clipH * 0.7);

        // The action rail down the right side of the clip.
        const rx = x + clipW - 26;
        let ry = y + clipH * 0.42;
        this.clipAvatarGroup = true;
        this.clipAvatar.setDisplaySize(16, 16);
        this.clipAvatar.setPosition(rx, ry);
        this.clipAvatarGfx.clear();
        this.clipAvatarGfx.fillStyle(0xffffff, 0.16);
        this.clipAvatarGfx.fillCircle(rx, ry, 15);
        this.clipAvatarGfx.lineStyle(1.4, 0xffffff, 0.85);
        this.clipAvatarGfx.strokeCircle(rx, ry, 15);
        ry += 50;
        this.clipHeart.setPosition(rx, ry);
        this.clipLikes.setPosition(rx, ry + 20);
        this.heartZone.setPosition(rx, ry + 20);
        fitZone(this.heartZone, rx, ry + 10, 40, 56);
        ry += 46;
        this.clipComment.setPosition(rx, ry);
        this.clipComments.setPosition(rx, ry + 19);
        ry += 44;
        this.clipBookmark.setPosition(rx, ry);
        this.clipSaves.setPosition(rx, ry + 19);
        this.saveZone.setPosition(rx, ry + 10);
        fitZone(this.saveZone, rx, ry + 10, 40, 56);
        ry += 44;
        this.clipShare.setPosition(rx, ry);
        this.clipShares.setPosition(rx, ry + 19);

        // The caption over the foot of the clip.
        const textX = x + 16;
        const textY = y + clipH - 26;
        this.clipMusic.setPosition(textX, textY);
        this.clipMusic.setFontSize(narrow ? 8.2 : 9.5);
        this.clipCaption.setPosition(textX, textY - 20);
        this.clipCaption.setFontSize(narrow ? 9.5 : 11);
        this.clipAuthor.setPosition(textX, textY - 40);
        this.clipAuthor.setFontSize(narrow ? 11.5 : 13);
        const maxW = clipW - 94;
        fitLine(this.clipAuthor, this.clipAuthor.text, maxW);
        fitLine(this.clipCaption, this.clipCaption.full, maxW);
        fitLine(this.clipMusic, this.clipMusic.full, maxW);

        // The two arrows that step between clips, at the foot on the left.
        this.clipPrev.setPosition(x + 22, y + clipH - 82);
        fitZone(this.clipPrevZone, x + 22, y + clipH - 82, 40, 36);
        this.clipNext.setPosition(x + 22, y + clipH - 44);
        fitZone(this.clipNextZone, x + 22, y + clipH - 44, 40, 36);
        this.clipGfx.fillStyle(0x000000, 0.3);
        this.clipGfx.fillCircle(x + 22, y + clipH - 82, 15);
        this.clipGfx.fillCircle(x + 22, y + clipH - 44, 15);

        cursor += clipH + 8;
      }
    } else if (this.tab === 'clips') {
      this.clipsCaption.setVisible(true);
      this.clipsCaption.setPosition(c.right, cursor + 8);
      this.clipsCaption.setFontSize(narrow ? 11.5 : 13);
      cursor += 24;
      const gap = 8;
      const thumbW = (w - gap * 2) / 3;
      const thumbH = thumbW * 1.45;
      this.clipTiles.forEach((tile, i) => {
        if (!tile.track) return;
        const col = i % 3;
        const rowAt = Math.floor(i / 3);
        const x = c.right - thumbW - col * (thumbW + gap);
        const y = cursor + rowAt * (thumbH + 30 + gap);
        [tile.gfx, tile.views, tile.title].forEach((p) => p.setVisible(true));
        tile.zone.input.enabled = true;
        tile.rect = { left: x, top: y, width: thumbW, height: thumbH, radius: 10 };
        const color = trackColor(game, tile.track);
        tile.gfx.clear();
        tile.gfx.fillStyle(shift(color, -0.62), 1);
        tile.gfx.fillRoundedRect(x, y, thumbW, thumbH, 10);
        tile.gfx.fillStyle(shift(color, -0.24), 0.95);
        tile.gfx.fillRoundedRect(x, y, thumbW, thumbH * 0.62, 10);
        tile.gfx.fillStyle(0xffffff, 0.16);
        tile.gfx.fillCircle(x + thumbW / 2, y + thumbH * 0.42, 15);
        tile.gfx.fillStyle(0x000000, 0.4);
        tile.gfx.fillTriangle(
          x + thumbW / 2 - 5,
          y + thumbH * 0.42 - 7,
          x + thumbW / 2 - 5,
          y + thumbH * 0.42 + 7,
          x + thumbW / 2 + 8,
          y + thumbH * 0.42
        );
        tile.views.setPosition(x + thumbW - 6, y + thumbH - 6);
        tile.views.setFontSize(narrow ? 7.8 : 8.5);
        tile.title.setPosition(x + thumbW / 2, y + thumbH + 5);
        tile.title.setFontSize(narrow ? 8.5 : 9);
        fitLine(tile.title, tile.title.full, thumbW + 4);
        fitZone(tile.zone, x + thumbW / 2, y + thumbH / 2, thumbW, thumbH);
      });
      cursor += Math.ceil(CLIP_TILES / 3) * (thumbH + 30 + gap);
    } else if (this.tab === 'publish') {
      [this.compGfx, this.compTitle, this.compNote].forEach((p) => p.setVisible(true));
      this.sendBtn.setVisible(true);
      const cardH = 90;
      this.compGfx.clear();
      glass(this.compGfx, c.left, cursor, w, cardH, 18, {
        tint: 0x101012,
        alpha: 0.92,
        edge: CYAN,
        edgeAlpha: 0.36,
        lift: false
      });
      this.compGfx.fillStyle(CYAN, 0.16);
      this.compGfx.fillRoundedRect(c.right - 76, cursor + 12, 64, 66, 12);
      this.compGfx.fillStyle(PINK, 0.35);
      this.compGfx.fillRoundedRect(c.right - 72, cursor + 16, 56, 22, 9);
      this.compTitle.setPosition(c.right - 92, cursor + 24);
      this.compTitle.setFontSize(narrow ? 13 : 15);
      fitLine(this.compTitle, this.compTitle.text, w - 110);
      this.compNote.setPosition(c.right - 92, cursor + 46);
      this.compNote.setFontSize(narrow ? 8.2 : 9.5);
      fitLine(this.compNote, this.compNote.full, w - 110);
      cursor += cardH + 12;
      this.field.place(cx, cursor + 22, w - 20, view.zoom || 1);
      cursor += 54;
      this.sendBtn.place(cx, cursor + 22, w - 20, 40);
      this.sendBtn.textObj.setFontSize(narrow ? 10.5 : 11.5);
      cursor += 40;
    } else if (this.tab === 'profile') {
      [
        this.faceImg,
        this.faceGfx,
        this.proName,
        this.proHandle,
        this.creatorGfx,
        this.creatorCap,
        this.creatorNote,
        ...this.creatorVals,
        ...this.creatorCaps
      ].forEach((p) => p.setVisible(true));
      this.proCounts.forEach((cell) => {
        cell.caption.setVisible(true);
        cell.value.setVisible(true);
      });
      this.artistBtn.setVisible(true);
      const faceS = 96;
      const faceY = cursor + faceS / 2 + 12;
      this.faceImg.setPosition(cx, faceY).setDisplaySize(faceS, faceS);
      this.faceGfx.clear();
      this.faceGfx.fillStyle(0x0a0a0c, 1);
      this.faceGfx.fillCircle(cx, faceY, faceS / 2 + 4);
      this.faceGfx.lineStyle(2.4, CYAN, 0.9);
      this.faceGfx.strokeCircle(cx, faceY, faceS / 2 + 4);
      this.proName.setPosition(cx, faceY + faceS / 2 + 22);
      this.proName.setFontSize(narrow ? 16 : 19);
      fitLine(this.proName, this.proName.text, w - 20);
      this.proHandle.setPosition(cx, faceY + faceS / 2 + 42);
      cursor = faceY + faceS / 2 + 62;

      const gap = 8;
      const cellW = (w - gap * 2) / 3;
      const cellH = 50;
      this.proCounts.forEach((cell, i) => {
        const x = c.right - cellW - i * (cellW + gap);
        cell.caption.setPosition(x + cellW / 2, cursor + 16);
        cell.caption.setFontSize(narrow ? 8 : 9);
        cell.value.setPosition(x + cellW / 2, cursor + 34);
        cell.value.setFontSize(narrow ? 15 : 18);
      });
      cursor += cellH + 12;

      const creatorH = 76;
      this.creatorGfx.clear();
      glass(this.creatorGfx, c.left, cursor, w, creatorH, 16, {
        tint: 0x101012,
        alpha: 0.9,
        edge: CYAN,
        edgeAlpha: 0.32,
        lift: false
      });
      this.creatorCap.setPosition(c.right - 16, cursor + 20);
      this.creatorCap.setFontSize(narrow ? 9.5 : 10);
      this.creatorNote.setPosition(c.right - 16, cursor + 38);
      this.creatorNote.setFontSize(narrow ? 8.5 : 9);
      fitLine(this.creatorNote, this.creatorNote.full, w - 32);
      this.creatorCaps.forEach((cap, i) => {
        cap.setPosition(c.left + 16, cursor + 26 + i * 26);
        cap.setFontSize(narrow ? 8 : 8.5);
      });
      this.creatorVals.forEach((val, i) => {
        val.setPosition(c.left + 58, cursor + 26 + i * 26);
        val.setFontSize(narrow ? 12 : 15);
      });
      cursor += creatorH + 14;
      this.artistBtn.setPosition(cx, cursor + 17);
      this.artistBtn.setSize(Math.min(190, w * 0.66), 34);
      this.artistBtn.text.setFontSize(narrow ? 9 : 10.5);
      cursor += 34;
    } else {
      const rowH = 64;
      this.notices.rows.forEach((row, i) => {
        if (!row.item) return;
        [row.gfx, row.iconBg, row.icon, row.title, row.note, row.day].forEach((p) => p.setVisible(true));
        const y = cursor + i * (rowH + 2);
        const cy = y + rowH / 2;
        row.gfx.clear();
        row.gfx.fillStyle(0xffffff, 0.06);
        row.gfx.fillRoundedRect(c.left, y + rowH - 1, w, 1, 0.5);
        row.iconBg.clear();
        row.iconBg.fillStyle(CYAN, 0.16);
        row.iconBg.fillCircle(c.right - 24, cy, 17);
        row.iconBg.lineStyle(1, CYAN, 0.4);
        row.iconBg.strokeCircle(c.right - 24, cy, 17);
        row.icon.setDisplaySize(12, 12);
        row.icon.setPosition(c.right - 24, cy);
        row.title.setPosition(c.right - 48, cy - 10);
        row.note.setPosition(c.right - 48, cy + 10);
        row.title.setFontSize(narrow ? 10.5 : 11.5);
        row.note.setFontSize(narrow ? 8.8 : 9.5);
        row.day.setPosition(c.left + 12, cy - 10);
        fitLine(row.title, row.title.full, w - 88);
        fitLine(row.note, row.note.full, w - 88);
      });
      cursor += this.notices.rows.filter((row) => row.item).length * (rowH + 2);
    }

    const total = Math.max(0, cursor + 4);
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;
    this.scrollPage.configure({ top: this.contentTop, bottom, contentHeight: total, active: true });
    this.content.y = this.contentTop - this.scrollPage.core.offset;
  }

  hideAll() {
    const hide = (parts) => parts.forEach((p) => p?.setVisible(false));
    hide([
      this.clipGfx,
      this.clipPlay,
      this.clipAvatarGfx,
      this.clipAvatar,
      this.clipHeartGfx,
      this.clipHeart,
      this.clipLikes,
      this.clipComment,
      this.clipComments,
      this.clipBookmark,
      this.clipSaves,
      this.clipShare,
      this.clipShares,
      this.clipAuthor,
      this.clipCaption,
      this.clipMusic,
      this.clipPrev,
      this.clipNext,
      this.clipsCaption,
      this.compGfx,
      this.compTitle,
      this.compNote,
      this.faceImg,
      this.faceGfx,
      this.proName,
      this.proHandle,
      this.creatorGfx,
      this.creatorCap,
      this.creatorNote,
      ...this.creatorVals,
      ...this.creatorCaps
    ]);
    this.clipZone.input.enabled = false;
    this.heartZone.input.enabled = false;
    this.saveZone.input.enabled = false;
    this.clipPrevZone.input.enabled = false;
    this.clipNextZone.input.enabled = false;
    this.clipRect = null;
    this.clipTiles.forEach((t) => {
      hide([t.gfx, t.views, t.title]);
      t.zone.input.enabled = false;
      t.rect = null;
    });
    this.proCounts.forEach((cell) => hide([cell.caption, cell.value]));
    this.sendBtn.setVisible(false);
    this.artistBtn.setVisible(false);
    if (this.field?.el) {
      this.field.el.style.display = this.tab === 'publish' ? '' : 'none';
    }
    this.notices.rows.forEach((r) => hide([r.gfx, r.iconBg, r.icon, r.title, r.note, r.day]));
  }
}
