// Instagram-like app — «اینستاگرام». Its own room: black with a pink ring
// around every face, a feed of square posts with the like, comment and share
// row under each one, a three-by-three explore grid, a square composer
// that shares a post for the day, the inbox and a profile whose figures and
// grid sit under the ringed portrait.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { tracksOn, trackColor, stageName } from '../game/appdata.js';
import { BaseScene } from './BaseScene.js';
import { Button, label, shift } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { tileArt, makePill } from '../ui/appkit.js';
import { createNameField } from '../ui/nameField.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createHoverLayer, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';
import { safeBottom } from '../ui/view.js';
import { backChevron, noticePool, roomEmpty } from '../ui/appparts.js';

const ROSE = 0xe1306c;
const ROSE_HEX = '#e1306c';
const AMBER = 0xffb24d;
const INK = '#ffffff';
const NAV = [
  { id: 'home', name: 'خانه', icon: 'house' },
  { id: 'explore', name: 'کاوش', icon: 'search' },
  { id: 'publish', name: 'پست تازه', icon: 'plus' },
  { id: 'news', name: 'اعلان', icon: 'heart' },
  { id: 'profile', name: 'پروفایل', icon: 'user' }
];
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'];
const POSTS = 3;
const GRID = 9;
const BAR_H = 56;

export class AppInstagramScene extends BaseScene {
  constructor() {
    super('AppInstagram');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.tab = NAV.some((t) => t.id === data?.tab) ? data.tab : 'home';
    this.liked = new Set();
    this.saved = new Set();
    this.app = platformById('instagram');

    this.back = backChevron(this, () => this.backPress(), { width: 34, height: 28 });
    this.searchBtn = makePill(this, {
      fill: 0x141416,
      ink: PAL.ink,
      icon: 'search',
      size: 12,
      onPress: () => this.openDiscover()
    });
    this.brand = label(this, 0, 0, 'اینستاگرام', 18, PAL.ink, '800').setOrigin(1, 0.5);
    this.brandIcon = this.add.image(0, 0, 'icon-camera').setDisplaySize(17, 17).setTint(ROSE);

    // The bottom bar: five icons, the middle one the post composer.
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

    // ---- the feed: square posts with their like, comment and share row.
    this.posts = [];
    for (let i = 0; i < POSTS; i += 1) {
      const post = {
        gfx: add(this.add.graphics()),
        headGfx: add(this.add.graphics()),
        user: add(label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(0, 0.5)),
        day: add(label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        imgGfx: add(this.add.graphics()),
        heart: add(this.add.image(0, 0, 'icon-heart').setDisplaySize(18, 18)),
        likes: add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5)),
        comment: add(this.add.image(0, 0, 'icon-message-circle').setDisplaySize(17, 17).setTint(PAL.ink)),
        comments: add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5)),
        share: add(this.add.image(0, 0, 'icon-megaphone').setDisplaySize(17, 17).setTint(PAL.ink)),
        shares: add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5)),
        caption: add(label(this, 0, 0, '', 10.5, PAL.ink, '700').setOrigin(1, 0.5)),
        heartZone: add(this.add.zone(0, 0, 38, 34).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        rect: null
      };
      post.user.full = '';
      post.caption.full = '';
      post.heartZone.on('pointerup', () => {
        if (this.tapOk() && post.track) this.toggleLike(post.track.id);
      });
      post.zone.on('pointerup', () => {
        if (this.tapOk() && post.track) this.openTrack(post.track);
      });
      this.posts.push(post);
    }

    // ---- the explore grid: square tiles three across.
    this.exploreCaption = add(label(this, 0, 0, '', 13, PAL.ink, '700').setOrigin(1, 0.5));
    this.gridTiles = [];
    for (let i = 0; i < GRID; i += 1) {
      const tile = {
        gfx: add(this.add.graphics()),
        views: add(label(this, 0, 0, '', 8, '#ffffff', '700').setOrigin(0, 1)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        rect: null
      };
      tile.zone.on('pointerup', () => {
        if (this.tapOk() && tile.track) this.openTrack(tile.track);
      });
      this.gridTiles.push(tile);
    }

    // ---- the composer.
    this.compGfx = add(this.add.graphics());
    this.compTitle = add(label(this, 0, 0, 'پست تازه', 15, PAL.ink, '800').setOrigin(1, 0.5));
    this.compNote = add(label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5, 0.5));
    this.field = createNameField({ placeholder: 'کپشن پست رو بنویس', onEnter: () => this.sendPost(), maxLength: 140 });
    this.sendBtn = makePill(this, {
      fill: ROSE,
      ink: INK,
      icon: 'message-circle',
      text: 'هم‌رسانی',
      size: 11.5,
      onPress: () => this.sendPost()
    });
    [this.sendBtn.gfx, this.sendBtn.textObj, this.sendBtn.iconObj, this.sendBtn.zone].forEach(add);

    // ---- the inbox.
    this.notices = noticePool(this, add, 12);

    // ---- the profile: the ringed face, the counts and the stats.
    this.face = createPortrait(this, 'instagram-face', 240, 240);
    this.faceImg = add(this.add.image(0, 0, 'instagram-face'));
    this.faceGfx = add(this.add.graphics());
    this.proName = add(label(this, 0, 0, '', 16, PAL.ink, '800').setOrigin(1, 0.5));
    this.proBio = add(label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5));
    this.proCounts = [0, 1, 2].map(() => ({
      caption: add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0.5, 0.5)),
      value: add(label(this, 0, 0, '۰', 17, PAL.ink, '800').setOrigin(0.5, 0.5))
    }));
    this.artistBtn = new Button(this, {
      text: 'صفحه‌ی هنرمند',
      icon: 'user',
      style: 'ghost',
      size: 10.5,
      height: 32,
      radius: 10,
      onPress: () => this.openArtist()
    });
    [this.artistBtn.gfx, this.artistBtn.text, this.artistBtn.icon, this.artistBtn.zone].forEach(add);
    this.statGfx = add(this.add.graphics());
    this.statCap = add(label(this, 0, 0, '', 10.5, PAL.inkDim, '700').setOrigin(1, 0.5));
    this.statNote = add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5));
    this.statVals = [0, 1, 2].map(() => add(label(this, 0, 0, '۰', 16, ROSE_HEX, '800').setOrigin(0, 0.5)));
    this.statCaps = [0, 1, 2].map(() => add(label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0, 0.5)));
    this.barGfx = add(this.add.graphics());

    this.empty = roomEmpty(this, this.app, 'camera');
    this.empty.set('هنوز پستی نداری.', 'با «پست تازه» اولین پستت رو هم‌رسانی کن.');

    this.hover = createHoverLayer(this);
    const box = (o) => () => (o.rect ? { ...o.rect, top: o.rect.top + this.content.y } : null);
    this.posts.forEach((p) => this.hover.attach(p.zone, box(p), () => ROSE));
    this.gridTiles.forEach((t) => this.hover.attach(t.zone, box(t), () => ROSE));

    this.scrollPage = new ScrollPage(this, {
      key: () => `Instagram|${this.tab}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'cards',
      rowH: 280,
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

  toggleLike(id) {
    if (this.leaving) return;
    if (this.liked.has(id)) this.liked.delete(id);
    else this.liked.add(id);
    feel('pick');
    click(0.6);
    this.refresh();
  }

  sendPost() {
    if (this.leaving) return;
    const post = game.post(this.field.value || 'پست تازه‌ام');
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
    this.scene.start('Artist', { id: 'p', app: 'instagram', from: 'AppInstagram', tab: 'profile' });
  }

  openDiscover() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Discover', { app: 'instagram' });
  }

  refresh() {
    this.hud.refresh();
    const mine = tracksOn(game, 'instagram');
    const stats = game.statsFor('instagram');
    this.newsCount = this.notices.bind('instagram');

    this.posts.forEach((post, i) => {
      const track = mine[i] ?? null;
      post.track = track;
      if (!track) return;
      post.user.full = `@${(game.name || 'artist').replace(/\s+/g, '_')}`;
      post.user.setText(post.user.full);
      post.day.setText(`روز ${fa(track.releasedDay ?? 1)}`);
      post.caption.full = track.title;
      post.caption.setText(track.title);
      const likes = Math.round((track.streams ?? 0) * 0.06) + (this.liked.has(track.id) ? 1 : 0);
      post.likes.setText(`${faShort(likes)} پسند`);
      post.comments.setText(faShort(track.shares ?? 0));
      post.shares.setText(faShort(track.saves ?? 0));
      post.heart.setTint(this.liked.has(track.id) ? ROSE : PAL.ink);
    });

    this.exploreCaption.full = `کاوش · ${fa(mine.length)}`;
    this.exploreCaption.setText(this.exploreCaption.full);
    this.gridTiles.forEach((tile, i) => {
      const track = mine[i] ?? null;
      tile.track = track;
      if (!track) return;
      tile.views.setText(faShort(track.streams));
    });

    const posted = game.lastPostDay === game.day;
    this.sendBtn.setText(posted ? 'امروز پست گذاشتی' : 'هم‌رسانی');
    this.sendBtn.setEnabled(!posted);
    this.compNote.full = posted
      ? `روز ${fa(game.day)} · فردا دوباره می‌تونی پست بذاری`
      : `روز ${fa(game.day)} · پست روی طرفدارها و کلوتت اثر داره`;
    this.compNote.setText(this.compNote.full);

    this.face.show(game.gender, game.look, 'bust');
    this.proName.setText(game.name || 'بی‌نام');
    this.proBio.full = `«${game.name || 'بی‌نام'}» · ${game.rank}`;
    this.proBio.setText(this.proBio.full);
    const values = [fa(mine.length), faShort(stats.followers), faShort(stats.following ?? 0)];
    const captions = ['پست', 'دنبال‌کننده', 'دنبال‌شونده'];
    this.proCounts.forEach((cell, i) => {
      cell.caption.setText(captions[i]);
      cell.value.setText(values[i]);
    });

    const monetized = game.isMonetized('instagram');
    this.monetized = monetized;
    this.statCap.setText('آمار حساب');
    this.statNote.full = monetized ? 'درآمدزایی فعال · RPM' : 'درآمدزایی خاموش';
    this.statNote.setText(this.statNote.full);
    this.statNote.setColor(monetized ? ROSE_HEX : '#ffc94a');
    const names = ['بازدید', 'پسند', 'درآمد'];
    const nums = [stats.units, mine.reduce((s, t) => s + (t.saves ?? 0), 0), stats.earnings];
    this.statCaps.forEach((cap, i) => cap.setText(names[i]));
    this.statVals.forEach((val, i) => val.setText(faShort(nums[i])));

    this.empty.set('هنوز پستی نداری.', 'با «پست تازه» اولین پستت رو هم‌رسانی کن.');
    this.empty.setVisible(mine.length === 0 && (this.tab === 'home' || this.tab === 'explore'));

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

    const headY = c.top + 20;
    this.back.setPosition(c.left + 17, headY);
    this.brand.setPosition(c.right - 28, headY);
    this.brand.setFontSize(narrow ? 16 : 18);
    this.brandIcon.setPosition(c.right - 10, headY);
    this.searchBtn.place(c.left + 56, headY, 30, 30);

    // The bottom bar.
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
        this.navGfx.fillStyle(ROSE, 1);
        this.navGfx.fillRoundedRect(x - 17, barTop + 7, 34, 26, 8);
        item.icon.setPosition(x, barTop + 20).setTint(INK);
        item.lbl.setPosition(x, barTop + 40).setColor(active ? ROSE_HEX : PAL.inkFaint);
      } else {
        item.icon.setPosition(x, barTop + 20).setTint(active ? 0xffffff : 0x7d7d88);
        item.lbl.setPosition(x, barTop + 39).setColor(active ? ROSE_HEX : PAL.inkFaint);
      }
      fitZone(item.zone, x, barTop + BAR_H / 2, cellW, BAR_H);
    });

    const top = c.top + 46;
    const bottom = barTop - 6;
    const avail = Math.max(80, bottom - top);
    this.empty.place(cx, (top + bottom) / 2, w - 40);

    this.hover.clear();
    this.hideAll();

    let cursor = 0;
    if (this.tab === 'home') {
      const gap = 18;
      this.posts.forEach((post) => {
        if (!post.track) return;
        [post.gfx, post.headGfx, post.user, post.day, post.imgGfx, post.heart, post.likes, post.comment, post.comments, post.share, post.shares, post.caption].forEach(
          (p) => p.setVisible(true)
        );
        post.zone.input.enabled = true;
        post.heartZone.input.enabled = true;
        const headH = 36;
        const imgH = Math.min(w, short ? 240 : 320);
        const footH = 78;
        const totalH = headH + imgH + footH;
        post.rect = { left: c.left, top: cursor, width: w, height: totalH, radius: 14 };
        const g = post.gfx;
        g.clear();
        const y = cursor;

        // The head of the post: a ring around the face, the name and the day.
        const hg = post.headGfx;
        hg.clear();
        const ax = c.right - 18;
        const ay = y + 18;
        hg.lineStyle(2, ROSE, 0.95);
        hg.beginPath();
        hg.arc(ax, ay, 15, Math.PI * 0.75, Math.PI * 1.9, false);
        hg.strokePath();
        hg.lineStyle(2, AMBER, 0.9);
        hg.beginPath();
        hg.arc(ax, ay, 15, Math.PI * 0.45, Math.PI * 0.72, false);
        hg.strokePath();
        hg.fillStyle(0x0d0d10, 1);
        hg.fillCircle(ax, ay, 12);
        post.user.setPosition(ax - 22, ay);
        post.user.setFontSize(narrow ? 10 : 11.5);
        post.day.setPosition(c.left + 14, ay);
        post.day.setFontSize(narrow ? 8 : 8.5);
        fitLine(post.user, post.user.full, w - 120);

        // The picture: the track's own art in a square.
        const iy = y + headH;
        const ig = post.imgGfx;
        ig.clear();
        const color = trackColor(game, post.track);
        ig.fillStyle(shift(color, -0.64), 1);
        ig.fillRect(c.left, iy, w, imgH);
        ig.fillStyle(shift(color, -0.26), 0.96);
        ig.fillRect(c.left, iy, w, imgH * 0.62);
        ig.fillStyle(shift(color, 0.2), 0.28);
        ig.fillRect(c.left, iy, w, imgH * 0.32);
        for (let i = 0; i < 3; i += 1) {
          ig.fillStyle(0xffffff, 0.07);
          ig.fillCircle(c.left + w * 0.3 + i * 34, iy + imgH * 0.42 + i * 12, 52 - i * 12);
        }
        ig.lineStyle(1, 0xffffff, 0.1);
        ig.lineBetween(c.left, iy, c.right, iy);
        fitZone(post.zone, c.left + w / 2, iy + imgH / 2, w, imgH + 20);

        // The foot: the like, the comment and the share under the picture.
        const fy = iy + imgH;
        const rowY = fy + 18;
        post.heart.setPosition(c.right - 18, rowY);
        post.likes.setPosition(c.right - 34, rowY);
        fitZone(post.heartZone, c.right - 22, rowY, 38, 34);
        post.comment.setPosition(c.right - 104, rowY);
        post.comments.setPosition(c.right - 120, rowY);
        post.share.setPosition(c.right - 164, rowY);
        post.shares.setPosition(c.right - 180, rowY);
        // The caption line carries the track's title, under the actions.
        g.fillStyle(0x0d0d10, 0.9);
        g.fillRoundedRect(c.left, fy, w, footH, 12);
        post.caption.setPosition(c.right - 14, fy + footH - 16);
        post.caption.setFontSize(narrow ? 9.5 : 10.5);
        fitLine(post.caption, post.caption.full, w - 28);

        cursor += totalH + gap;
      });
    } else if (this.tab === 'explore') {
      this.exploreCaption.setVisible(true);
      this.exploreCaption.setPosition(c.right, cursor + 8);
      this.exploreCaption.setFontSize(narrow ? 11.5 : 13);
      cursor += 24;
      const gap = 3;
      const tileS = (w - gap * 2) / 3;
      this.gridTiles.forEach((tile, i) => {
        if (!tile.track) return;
        const col = i % 3;
        const rowAt = Math.floor(i / 3);
        const x = c.right - tileS - col * (tileS + gap);
        const y = cursor + rowAt * (tileS + gap);
        [tile.gfx, tile.views].forEach((p) => p.setVisible(true));
        tile.zone.input.enabled = true;
        tile.rect = { left: x, top: y, width: tileS, height: tileS, radius: 6 };
        const color = trackColor(game, tile.track);
        tile.gfx.clear();
        tile.gfx.fillStyle(shift(color, -0.64), 1);
        tile.gfx.fillRoundedRect(x, y, tileS, tileS, 6);
        tile.gfx.fillStyle(shift(color, -0.24), 0.95);
        tile.gfx.fillRoundedRect(x, y, tileS, tileS * 0.62, 6);
        for (let k = 0; k < 2; k += 1) {
          tile.gfx.fillStyle(0xffffff, 0.07);
          tile.gfx.fillCircle(x + tileS * 0.36 + k * 22, y + tileS * 0.4 + k * 10, 26 - k * 8);
        }
        tile.views.setPosition(x + tileS - 6, y + tileS - 6);
        tile.views.setFontSize(narrow ? 7.5 : 8);
        fitZone(tile.zone, x + tileS / 2, y + tileS / 2, tileS, tileS);
      });
      cursor += Math.ceil(GRID / 3) * (tileS + gap);
    } else if (this.tab === 'publish') {
      [this.compGfx, this.compTitle, this.compNote].forEach((p) => p.setVisible(true));
      this.sendBtn.setVisible(true);
      const cardH = 86;
      this.compGfx.clear();
      glass(this.compGfx, c.left, cursor, w, cardH, 18, {
        tint: 0x101012,
        alpha: 0.92,
        edge: ROSE,
        edgeAlpha: 0.36,
        lift: false
      });
      this.compGfx.fillStyle(ROSE, 0.16);
      this.compGfx.fillRoundedRect(c.right - 76, cursor + 10, 64, 66, 12);
      this.compGfx.fillStyle(AMBER, 0.3);
      this.compGfx.fillRoundedRect(c.right - 72, cursor + 14, 56, 22, 9);
      this.compTitle.setPosition(c.right - 92, cursor + 24);
      this.compTitle.setFontSize(narrow ? 13 : 15);
      fitLine(this.compTitle, this.compTitle.text, w - 110);
      this.compNote.setPosition(c.right - 92, cursor + 46);
      this.compNote.setFontSize(narrow ? 8.2 : 9.5);
      fitLine(this.compNote, this.compNote.full, w - 110);
      cursor += cardH + 12;
      this.field.el.style.display = '';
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
        this.proBio,
        this.statGfx,
        this.statCap,
        this.statNote,
        this.barGfx,
        ...this.statVals,
        ...this.statCaps
      ].forEach((p) => p.setVisible(true));
      this.proCounts.forEach((cell) => {
        cell.caption.setVisible(true);
        cell.value.setVisible(true);
      });
      this.artistBtn.setVisible(true);
      const faceS = 88;
      const faceX = c.right - 14 - faceS / 2;
      const faceY = cursor + faceS / 2 + 10;
      this.faceImg.setPosition(faceX, faceY).setDisplaySize(faceS, faceS);
      const fg = this.faceGfx;
      fg.clear();
      fg.fillStyle(0x0d0d10, 1);
      fg.fillCircle(faceX, faceY, faceS / 2 + 2);
      fg.lineStyle(2.6, ROSE, 0.95);
      fg.beginPath();
      fg.arc(faceX, faceY, faceS / 2 + 5, -Math.PI * 0.85, Math.PI * 0.5, false);
      fg.strokePath();
      fg.lineStyle(2.6, AMBER, 0.9);
      fg.beginPath();
      fg.arc(faceX, faceY, faceS / 2 + 5, Math.PI * 0.5, Math.PI * 0.7, false);
      fg.strokePath();

      const counterRight = faceX - faceS / 2 - 14;
      const gap = 6;
      const cellW = (counterRight - c.left - gap * 2) / 3;
      this.proCounts.forEach((cell, i) => {
        const x = counterRight - cellW / 2 - i * (cellW + gap);
        cell.caption.setPosition(x, faceY - 10);
        cell.caption.setFontSize(narrow ? 7.8 : 9);
        cell.value.setPosition(x, faceY + 10);
        cell.value.setFontSize(narrow ? 14 : 17);
      });

      this.proName.setPosition(c.right - 14, faceY + faceS / 2 + 28);
      this.proName.setFontSize(narrow ? 14 : 16);
      fitLine(this.proName, this.proName.text, w - 28);
      this.proBio.setPosition(c.right - 14, faceY + faceS / 2 + 46);
      this.proBio.setFontSize(narrow ? 8.5 : 10);
      fitLine(this.proBio, this.proBio.full, w - 28);
      cursor = faceY + faceS / 2 + 62;

      const btnW = Math.min(170, w * 0.56);
      this.artistBtn.setPosition(c.right - 14 - btnW / 2, cursor + 17);
      this.artistBtn.setSize(btnW, 32);
      this.artistBtn.text.setFontSize(narrow ? 9 : 10.5);
      cursor += 32 + 12;

      const statH = 78;
      this.statGfx.clear();
      glass(this.statGfx, c.left, cursor, w, statH, 16, {
        tint: 0x101012,
        alpha: 0.9,
        edge: ROSE,
        edgeAlpha: 0.32,
        lift: false
      });
      this.statCap.setPosition(c.right - 16, cursor + 20);
      this.statCap.setFontSize(narrow ? 9.5 : 10.5);
      this.statNote.setPosition(c.right - 16, cursor + 38);
      this.statNote.setFontSize(narrow ? 8.2 : 9);
      fitLine(this.statNote, this.statNote.full, w - 32);
      this.statCaps.forEach((cap, i) => {
        cap.setPosition(c.left + 16, cursor + 26 + i * 18);
        cap.setFontSize(narrow ? 7.8 : 8.5);
      });
      this.statVals.forEach((val, i) => {
        val.setPosition(c.left + 62, cursor + 26 + i * 18);
        val.setFontSize(narrow ? 11 : 14);
      });
      cursor += statH + 12;

      this.barGfx.clear();
      this.barGfx.fillStyle(PAL.panelAlt, 1);
      this.barGfx.fillRoundedRect(c.left, cursor + 4, w, 4, 2);
      if (this.monetized) {
        this.barGfx.fillStyle(ROSE, 1);
        this.barGfx.fillRoundedRect(c.left, cursor + 4, w, 4, 2);
      }
      cursor += 14;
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
        row.iconBg.fillStyle(ROSE, 0.16);
        row.iconBg.fillCircle(c.right - 24, cy, 17);
        row.iconBg.lineStyle(1.4, ROSE, 0.7);
        row.iconBg.beginPath();
        row.iconBg.arc(c.right - 24, cy, 17, -Math.PI * 0.7, Math.PI * 0.6, false);
        row.iconBg.strokePath();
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
      this.exploreCaption,
      this.compGfx,
      this.compTitle,
      this.compNote,
      this.faceImg,
      this.faceGfx,
      this.proName,
      this.proBio,
      this.statGfx,
      this.statCap,
      this.statNote,
      this.barGfx,
      ...this.statVals,
      ...this.statCaps
    ]);
    this.posts.forEach((p) => {
      hide([p.gfx, p.headGfx, p.user, p.day, p.imgGfx, p.heart, p.likes, p.comment, p.comments, p.share, p.shares, p.caption]);
      p.zone.input.enabled = false;
      p.heartZone.input.enabled = false;
      p.rect = null;
    });
    this.gridTiles.forEach((t) => {
      hide([t.gfx, t.views]);
      t.zone.input.enabled = false;
      t.rect = null;
    });
    this.proCounts.forEach((cell) => hide([cell.caption, cell.value]));
    this.sendBtn.setVisible(false);
    this.artistBtn.setVisible(false);
    if (this.field?.el) this.field.el.style.display = this.tab === 'publish' ? '' : 'none';
    this.notices.rows.forEach((r) => hide([r.gfx, r.iconBg, r.icon, r.title, r.note, r.day]));
  }
}
