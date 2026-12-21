// X-like app — «ایکس». Its own room: pure black with white type and
// hairline rows, no cards at all; the timeline carries the posts of the
// artist and the music world, a repost and a like on each one, a flat list
// of the track posts, an inbox, a profile with a banner and its figures,
// and a floating white compose button that opens a composer with a counter.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { tracksOn, ago } from '../game/appdata.js';
import { artistFor } from '../game/artistdata.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { hairline } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { makePill } from '../ui/appkit.js';
import { createNameField } from '../ui/nameField.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createHoverLayer, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';
import { safeBottom } from '../ui/view.js';
import { backChevron, noticePool, roomEmpty } from '../ui/appparts.js';

const LIGHT = 0xd8dde6;
const LIGHT_HEX = '#d8dde6';
const LIKE = 0xf91880;
const LIKE_HEX = '#f91880';
const INK = '#0a0a0c';
const NAV = [
  { id: 'home', name: 'خانه', icon: 'house' },
  { id: 'posts', name: 'ترک‌ها', icon: 'library' },
  { id: 'news', name: 'اعلان', icon: 'bell' },
  { id: 'profile', name: 'پروفایل', icon: 'user' }
];
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR'];
const FEED = 10;
const POSTS_ROWS = 10;
const BAR_H = 52;

export class AppXScene extends BaseScene {
  constructor() {
    super('AppX');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.tab = NAV.some((t) => t.id === data?.tab) ? data.tab : 'home';
    this.mode = 'foryou';
    this.liked = new Set();
    this.reposted = new Set();
    this.app = platformById('x');

    this.back = backChevron(this, () => this.backPress(), { width: 34, height: 28 });
    this.searchBtn = makePill(this, {
      fill: 0x141416,
      ink: PAL.ink,
      icon: 'search',
      size: 12,
      onPress: () => this.openDiscover()
    });
    this.brand = label(this, 0, 0, 'ایکس', 17, PAL.ink, '800').setOrigin(0.5, 0.5);
    this.modeTabs = [
      { id: 'following', name: 'دنبال‌شده' },
      { id: 'foryou', name: 'برای تو' }
    ].map((m) => ({
      ...m,
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
      lbl: label(this, 0, 0, m.name, 12, PAL.inkDim, '700').setOrigin(0.5, 0.5)
    }));
    this.modeTabs.forEach((m) =>
      m.zone.on('pointerup', () => {
        if (this.tapOk()) this.setMode(m.id);
      })
    );
    this.modeGfx = this.add.graphics();
    this.headRule = this.add.graphics();

    // The timeline.
    this.feedRows = [];
    for (let i = 0; i < FEED; i += 1) {
      const row = {
        gfx: this.add.graphics(),
        avGfx: this.add.graphics(),
        avIcon: this.add.image(0, 0, 'icon-user').setDisplaySize(14, 14).setTint(0xffffff),
        name: label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(1, 0.5),
        handle: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        day: label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0, 0.5),
        text: label(this, 0, 0, '', 11, PAL.ink, '500').setOrigin(1, 0.5),
        likeIcon: this.add.image(0, 0, 'icon-heart').setDisplaySize(14, 14).setTint(PAL.inkFaint),
        likeCount: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5),
        repostIcon: this.add.image(0, 0, 'icon-refresh-cw').setDisplaySize(14, 14).setTint(PAL.inkFaint),
        repostCount: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5),
        replyIcon: this.add.image(0, 0, 'icon-message-circle').setDisplaySize(14, 14).setTint(PAL.inkFaint),
        replyCount: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5),
        viewCount: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5),
        likeZone: this.add.zone(0, 0, 54, 34).setOrigin(0.5).setInteractive({ useHandCursor: true }),
        repostZone: this.add.zone(0, 0, 54, 34).setOrigin(0.5).setInteractive({ useHandCursor: true }),
        item: null,
        top: 0
      };
      row.name.full = '';
      row.text.full = '';
      row.likeZone.on('pointerup', () => {
        if (this.tapOk() && row.item) this.toggleLike(row.item.key);
      });
      row.repostZone.on('pointerup', () => {
        if (this.tapOk() && row.item) this.toggleRepost(row.item.key);
      });
      this.feedRows.push(row);
    }

    // The track posts list.
    this.postsCaption = label(this, 0, 0, '', 12.5, PAL.ink, '700').setOrigin(1, 0.5);
    this.postRows = [];
    for (let i = 0; i < POSTS_ROWS; i += 1) {
      const row = {
        gfx: this.add.graphics(),
        title: label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        views: label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
        track: null
      };
      row.title.full = '';
      row.meta.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk() && row.track) this.openTrack(row.track);
      });
      this.postRows.push(row);
    }

    // The inbox.
    this.noticePool = null;

    // The composer.
    this.compTitle = label(this, 0, 0, 'پست تازه', 15, PAL.ink, '800').setOrigin(1, 0.5);
    this.compNote = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5, 0.5);
    this.compCount = label(this, 0, 0, '۲۸۰', 10, PAL.inkDim, '700').setOrigin(0, 0.5);
    this.field = createNameField({ placeholder: 'چی تو ذهنته؟', onEnter: () => this.sendPost(), maxLength: 280 });
    this.field.el.addEventListener('input', () => this.updateCount());
    this.sendBtn = makePill(this, {
      fill: LIGHT,
      ink: INK,
      icon: 'message-circle',
      text: 'ارسال',
      size: 11.5,
      onPress: () => this.sendPost()
    });

    // The profile.
    this.bannerGfx = this.add.graphics();
    this.face = createPortrait(this, 'x-face', 220, 220);
    this.faceImg = this.add.image(0, 0, 'x-face');
    this.faceGfx = this.add.graphics();
    this.proName = label(this, 0, 0, '', 18, PAL.ink, '800').setOrigin(1, 0.5);
    this.proHandle = label(this, 0, 0, '', 10, PAL.inkFaint, '600').setOrigin(1, 0.5);
    this.proBio = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.proCounts = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.artistBtn = makePill(this, {
      fill: LIGHT,
      ink: INK,
      icon: 'user',
      text: 'صفحه‌ی هنرمند',
      size: 10.5,
      onPress: () => this.openArtist()
    });
    this.statRule = this.add.graphics();
    this.statTitle = label(this, 0, 0, 'آمار', 12, PAL.ink, '700').setOrigin(1, 0.5);
    this.statCards = [0, 1, 2, 3].map(() => ({
      gfx: this.add.graphics(),
      caption: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5),
      value: label(this, 0, 0, '۰', 18, PAL.ink, '800').setOrigin(1, 0.5)
    }));
    this.moneyNote = label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5);

    this.empty = roomEmpty(this, this.app, 'message-circle');

    // The compose button floats above the bottom bar.
    this.composeGfx = this.add.graphics();
    this.composeIcon = this.add.image(0, 0, 'icon-plus').setDisplaySize(20, 20).setTint(INK);
    this.composeZone = this.add.zone(0, 0, 46, 46).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.composeZone.on('pointerup', () => {
      if (this.tapOk()) this.openCompose();
    });

    // The bottom bar.
    this.navGfx = this.add.graphics();
    this.nav = NAV.map((tab) => {
      const zone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => {
        if (this.tapOk()) this.setTab(tab.id);
      });
      return {
        tab,
        zone,
        icon: this.add.image(0, 0, `icon-${tab.icon}`).setDisplaySize(19, 19),
        lbl: label(this, 0, 0, tab.name, 8, PAL.inkFaint, '600').setOrigin(0.5, 0.5)
      };
    });

    // Every scrolling part sits in the page's own content container.
    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };
    this.notices = noticePool(this, add, 12);
    this.feedRows.forEach((row) =>
      [row.gfx, row.avGfx, row.avIcon, row.name, row.handle, row.day, row.text, row.likeIcon, row.likeCount, row.repostIcon, row.repostCount, row.replyIcon, row.replyCount, row.viewCount, row.likeZone, row.repostZone].forEach(add)
    );
    this.postRows.forEach((row) => [row.gfx, row.title, row.meta, row.views, row.zone].forEach(add));
    this.notices.rows.forEach((row) => [row.gfx, row.iconBg, row.icon, row.title, row.note, row.day].forEach(add));
    [this.postsCaption, this.compTitle, this.compNote, this.compCount].forEach(add);
    [this.sendBtn.gfx, this.sendBtn.textObj, this.sendBtn.iconObj, this.sendBtn.zone].forEach(add);
    [this.bannerGfx, this.faceImg, this.faceGfx, this.proName, this.proHandle, this.proBio, this.proCounts].forEach(add);
    [this.artistBtn.gfx, this.artistBtn.textObj, this.artistBtn.iconObj, this.artistBtn.zone].forEach(add);
    [this.statRule, this.statTitle, this.moneyNote].forEach(add);
    this.statCards.forEach((card) => [card.gfx, card.caption, card.value].forEach(add));

    this.hover = createHoverLayer(this);
    this.feedRows.forEach((row) => {
      this.hover.attach(
        row.likeZone,
        () =>
          row.item && row.top !== undefined
            ? {
                left: row.likeZone.x - 27,
                top: row.top + (row.h ?? 100) - 37 + this.content.y,
                width: 54,
                height: 34,
                radius: 12
              }
            : null,
        () => LIKE
      );
    });

    this.scrollPage = new ScrollPage(this, {
      key: () => `X|${this.tab}|${this.mode}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'rows',
      rowH: 96,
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
    this.field.el.style.display = 'none';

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
    if (id !== 'compose') this.field.el.blur();
    feel('tick');
    click(0.6);
    this.refresh();
  }

  setMode(id) {
    if (this.leaving || this.mode === id) return;
    this.mode = id;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  openCompose() {
    if (this.leaving) return;
    this.tab = 'compose';
    feel('pick');
    this.refresh();
  }

  toggleLike(key) {
    if (this.leaving || !key) return;
    if (this.liked.has(key)) this.liked.delete(key);
    else this.liked.add(key);
    feel('pick');
    click(0.6);
    this.refresh();
  }

  toggleRepost(key) {
    if (this.leaving || !key) return;
    if (this.reposted.has(key)) this.reposted.delete(key);
    else this.reposted.add(key);
    feel('tick');
    click(0.6);
    this.refresh();
  }

  updateCount() {
    if (!this.compCount?.active) return;
    const left = Math.max(0, 280 - (this.field.value?.length ?? 0));
    this.compCount.setText(fa(left));
    this.compCount.setColor(left < 20 ? LIKE_HEX : PAL.inkDim);
  }

  sendPost() {
    if (this.leaving) return;
    const post = game.post(this.field.value || 'امروز تو استودیوم');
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
    this.scene.start('Artist', { id: 'p', app: 'x', from: 'AppX', tab: 'profile' });
  }

  openDiscover() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Discover', { app: 'x' });
  }

  /// The timeline: the artist's own posts, the music video news and what
  /// the rivals are saying — newest first, one row each.
  timeline() {
    const list = [];
    for (const post of game.posts ?? []) {
      list.push({
        key: `post:${post.day}:${post.text}`,
        mine: true,
        name: game.name || 'تو',
        handle: `@${(game.name || 'artist').replace(/\s+/g, '_')}`,
        day: post.day,
        text: post.text,
        likes: post.likes,
        comments: post.comments,
        reposts: Math.round((post.likes ?? 0) * 0.3),
        views: (post.likes ?? 0) * 8 + 12,
        tint: 0x3b3b44
      });
    }
    for (const item of game.videoNews ?? []) {
      list.push({
        key: `video:${item.day}:${item.text}`,
        mine: true,
        name: item.outlet ?? 'خبر خودت',
        handle: '@videonews',
        day: item.day,
        text: item.text,
        likes: 24,
        comments: 4,
        reposts: 6,
        views: 240,
        tint: 0x3b3b44
      });
    }
    if (this.mode === 'foryou') {
      for (const rival of game.rivals ?? []) {
        for (const item of rival.news ?? []) {
          const artist = artistFor(game, rival.id);
          list.push({
            key: `rival:${rival.id}:${item.day}:${item.text}`,
            mine: false,
            name: item.outlet ?? rival.name,
            handle: `@${rival.id}`,
            day: item.day,
            text: item.text,
            likes: Math.round((rival.followers ?? 0) * 0.01) + 3,
            comments: 2,
            reposts: 1,
            views: Math.round((rival.followers ?? 0) * 0.05) + 10,
            tint: artist?.tint ?? 0x3b3b44
          });
        }
      }
    }
    list.sort((a, b) => (Number(b.day) || 0) - (Number(a.day) || 0));
    return list.slice(0, FEED);
  }

  refresh() {
    this.hud.refresh();
    const mine = tracksOn(game, 'x');
    const stats = game.statsFor('x');
    this.newsCount = this.notices.bind('x');

    const feed = this.timeline();
    this.feedItems = feed;
    this.feedRows.forEach((row, i) => {
      const item = feed[i] ?? null;
      row.item = item;
      if (!item) return;
      const liked = this.liked.has(item.key);
      const reposted = this.reposted.has(item.key);
      row.name.full = item.name;
      row.name.setText(item.name);
      row.handle.full = item.handle;
      row.handle.setText(item.handle);
      row.day.setText(`روز ${fa(item.day)}`);
      row.text.full = item.text;
      row.text.setText(item.text);
      row.likeCount.setText(faShort((item.likes ?? 0) + (liked ? 1 : 0)));
      row.likeIcon.setTint(liked ? LIKE : 0x7d7d88);
      row.likeCount.setColor(liked ? LIKE_HEX : PAL.inkFaint);
      row.repostCount.setText(faShort((item.reposts ?? 0) + (reposted ? 1 : 0)));
      row.repostIcon.setTint(reposted ? 0x54e8b0 : 0x7d7d88);
      row.repostCount.setColor(reposted ? '#54e8b0' : PAL.inkFaint);
      row.replyCount.setText(faShort(item.comments ?? 0));
      row.viewCount.setText(faShort(item.views ?? 0));
      row.tint = item.tint;
    });

    this.postsCaption.full = `ترک‌ها · ${fa(mine.length)}`;
    this.postsCaption.setText(this.postsCaption.full);
    this.postRows.forEach((row, i) => {
      const track = mine[i] ?? null;
      row.track = track;
      if (!track) return;
      row.title.full = track.title;
      row.title.setText(track.title);
      row.meta.full = `${faShort(track.streams)} بازدید · ${ago(game, track.releasedDay)}`;
      row.meta.setText(row.meta.full);
      row.views.setText(`${faShort(track.saves ?? 0)} ذخیره`);
    });

    const posted = game.lastPostDay === game.day;
    this.sendBtn.setText(posted ? 'امروز پست گذاشتی' : 'ارسال');
    this.sendBtn.setEnabled(!posted);
    this.compNote.full = posted
      ? `روز ${fa(game.day)} · فردا دوباره می‌تونی پست بذاری`
      : `روز ${fa(game.day)} · هر پست روی کلوتت اثر داره`;
    this.compNote.setText(this.compNote.full);
    this.updateCount();

    this.face.show(game.gender, game.look, 'bust');
    this.proName.setText(game.name || 'بی‌نام');
    this.proHandle.setText(`@${(game.name || 'artist').replace(/\s+/g, '_')}`);
    this.proBio.full = `«${game.name || 'بی‌نام'}» · ${game.rank}`;
    this.proBio.setText(this.proBio.full);
    this.proCounts.full = `${fa(game.day)} روز در ایکس · ${faShort(stats.followers)} دنبال‌کننده`;
    this.proCounts.setText(this.proCounts.full);

    const names = ['بازدید', 'دنبال‌کننده', 'درآمد', 'در انتظار تسویه'];
    const nums = [stats.units, stats.followers, stats.earnings, stats.pending];
    this.statCards.forEach((card, i) => {
      card.caption.setText(names[i]);
      card.value.setText(faShort(nums[i]));
    });
    const monetized = game.isMonetized('x');
    this.monetized = monetized;
    this.moneyNote.full = monetized ? 'درآمدزایی فعال · RPM' : `درآمدزایی خاموش · شرط: ${this.app.monetize?.note ?? ''}`;
    this.moneyNote.setText(this.moneyNote.full);
    this.moneyNote.setColor(monetized ? '#54e8b0' : '#ffc94a');

    this.empty.set(
      this.tab === 'posts' ? 'هنوز ترکی روی ایکس نداری.' : 'هنوز پستی توی تایم‌لاینت نیست.',
      this.tab === 'posts' ? 'اول یه ترک منتشر کن تا اینجا بیاد.' : 'با دکمه‌ی + یه پست بذار.'
    );
    this.empty.setVisible(this.tab === 'home' ? feed.length === 0 : mine.length === 0 && this.tab === 'posts');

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
    this.brand.setPosition(cx, headY);
    this.brand.setFontSize(narrow ? 15 : 17);
    this.searchBtn.place(c.right - 16, headY, 30, 30);

    // The feed switch: two words over a white underline and a hairline.
    const tabY = c.top + 50;
    this.modeGfx.clear();
    this.headRule.clear();
    hairline(this.headRule, 0, width, tabY + 16, 0xffffff, 0.12);
    this.modeTabs.forEach((m, i) => {
      const x = cx + (i === 0 ? -40 : 40);
      const active = m.id === this.mode && this.tab === 'home';
      m.lbl.setPosition(x, tabY).setColor(active ? PAL.ink : PAL.inkFaint);
      m.lbl.setFontSize(narrow ? 10.5 : 12);
      fitZone(m.zone, x, tabY, 76, 34);
      if (active) {
        this.modeGfx.fillStyle(LIGHT, 1);
        this.modeGfx.fillRoundedRect(x - 18, tabY + 14, 36, 2.5, 1.25);
      }
    });

    // The bottom bar and the floating compose button.
    const barTop = c.top + c.height - BAR_H - inset;
    this.navGfx.clear();
    this.navGfx.fillStyle(0x050506, 0.98);
    this.navGfx.fillRect(0, barTop, width, BAR_H + inset);
    hairline(this.navGfx, 0, width, barTop, 0xffffff, 0.1);
    const cellW = width / NAV.length;
    this.nav.forEach((item, i) => {
      const x = width - (i + 0.5) * cellW;
      const active = item.tab.id === this.tab;
      item.icon.setPosition(x, barTop + 18).setTint(active ? 0xffffff : 0x7d7d88);
      item.lbl.setPosition(x, barTop + 36).setColor(active ? PAL.ink : PAL.inkFaint);
      fitZone(item.zone, x, barTop + BAR_H / 2, cellW, BAR_H);
    });

    const compX = c.left + 30;
    const compY = barTop - 30;
    this.composeGfx.clear();
    this.composeGfx.fillStyle(LIGHT, 1);
    this.composeGfx.fillCircle(compX, compY, 23);
    this.composeGfx.fillStyle(0xffffff, 0.3);
    this.composeGfx.fillCircle(compX, compY - 4, 17);
    this.composeIcon.setPosition(compX, compY);
    fitZone(this.composeZone, compX, compY, 46, 46);
    const showCompose = this.tab !== 'compose';
    this.composeGfx.setVisible(showCompose);
    this.composeIcon.setVisible(showCompose);
    this.composeZone.input.enabled = showCompose;

    const top = c.top + 74;
    const bottom = barTop - 8;
    const avail = Math.max(80, bottom - top);
    this.empty.place(cx, (top + bottom) / 2, w - 40);

    this.hover.clear();
    this.hideAll();

    let cursor = 0;
    if (this.tab === 'home') {
      const rowH = short ? 92 : 100;
      this.feedRows.forEach((row, i) => {
        if (!row.item) return;
        const y = cursor + i * rowH;
        row.top = y;
        row.h = rowH;
        [row.gfx, row.avGfx, row.avIcon, row.name, row.handle, row.day, row.text, row.likeIcon, row.likeCount, row.repostIcon, row.repostCount, row.replyIcon, row.replyCount, row.viewCount].forEach(
          (p) => p.setVisible(true)
        );
        row.likeZone.input.enabled = true;
        row.repostZone.input.enabled = true;
        row.gfx.clear();
        hairline(row.gfx, c.left, c.right, y + rowH - 1, 0xffffff, 0.1);
        // The avatar disc in the row's own colour.
        const ax = c.right - 22;
        const ay = y + 20;
        row.avGfx.clear();
        row.avGfx.fillStyle(row.tint, 0.9);
        row.avGfx.fillCircle(ax, ay, 16);
        row.avGfx.lineStyle(1, 0xffffff, 0.2);
        row.avGfx.strokeCircle(ax, ay, 16);
        row.avIcon.setPosition(ax, ay);
        row.name.setPosition(ax - 24, ay - 5);
        row.name.setFontSize(narrow ? 10.5 : 11.5);
        const handleX = row.name.x - Math.min(row.name.width, w * 0.34) - 8;
        row.handle.setPosition(handleX, ay - 4);
        row.handle.setFontSize(narrow ? 8.5 : 9.5);
        row.day.setPosition(c.left + 12, ay - 4);
        row.day.setFontSize(narrow ? 8 : 8.5);
        fitLine(row.name, row.name.full, w * 0.34);
        fitLine(row.handle, row.handle.full, w * 0.24);

        row.text.setPosition(c.right - 22, y + 48);
        row.text.setFontSize(narrow ? 10 : 11);
        fitLine(row.text, row.text.full, w - 46);

        // The action row along the foot: reply, repost, like and views.
        const actionY = y + rowH - 20;
        row.likeIcon.setPosition(c.right - 26, actionY);
        row.likeCount.setPosition(c.right - 36, actionY);
        fitZone(row.likeZone, c.right - 22, actionY, 54, 34);
        row.repostIcon.setPosition(c.right - 96, actionY);
        row.repostCount.setPosition(c.right - 106, actionY);
        fitZone(row.repostZone, c.right - 90, actionY, 54, 34);
        row.replyIcon.setPosition(c.right - 164, actionY);
        row.replyCount.setPosition(c.right - 174, actionY);
        row.viewCount.setPosition(c.left + 14, actionY);
      });
      cursor += feedCount(this) * rowH;
    } else if (this.tab === 'posts') {
      this.postsCaption.setVisible(true);
      this.postsCaption.setPosition(c.right, cursor + 8);
      this.postsCaption.setFontSize(narrow ? 11.5 : 12.5);
      cursor += 24;
      const rowH = 58;
      this.postRows.forEach((row, i) => {
        if (!row.track) return;
        const y = cursor + i * rowH;
        const cy = y + rowH / 2;
        [row.gfx, row.title, row.meta, row.views].forEach((p) => p.setVisible(true));
        row.zone.input.enabled = true;
        row.gfx.clear();
        hairline(row.gfx, c.left, c.right, y + rowH - 1, 0xffffff, 0.1);
        row.title.setPosition(c.right - 2, cy - 9);
        row.title.setFontSize(narrow ? 11 : 12);
        row.meta.setPosition(c.right - 2, cy + 9);
        row.meta.setFontSize(narrow ? 8.5 : 9.5);
        row.views.setPosition(c.left + 2, cy);
        row.views.setFontSize(narrow ? 8.5 : 9.5);
        const maxW = Math.max(60, (c.right - 2) - (c.left + 8 + row.views.width + 10));
        fitLine(row.title, row.title.full, maxW);
        fitLine(row.meta, row.meta.full, maxW);
        fitZone(row.zone, cx, cy, w, rowH);
      });
      cursor += POSTS_ROWS * rowH;
    } else if (this.tab === 'profile') {
      [
        this.bannerGfx,
        this.faceImg,
        this.faceGfx,
        this.proName,
        this.proHandle,
        this.proBio,
        this.proCounts,
        this.statRule,
        this.statTitle,
        this.moneyNote
      ].forEach((p) => p.setVisible(true));
      this.artistBtn.setVisible(true);
      this.statCards.forEach((card) => [card.gfx, card.caption, card.value].forEach((p) => p.setVisible(true)));

      const bannerH = 76;
      const g = this.bannerGfx;
      g.clear();
      g.fillStyle(0x16161a, 1);
      g.fillRect(c.left, cursor, w, bannerH);
      g.fillStyle(0xffffff, 0.05);
      for (let i = 0; i < 6; i += 1) g.fillRect(c.left, cursor + i * 13, w, 1);
      hairline(g, c.left, c.right, cursor + bannerH, 0xffffff, 0.14);
      const faceS = 66;
      const faceX = c.right - 14 - faceS / 2;
      const faceY = cursor + bannerH + 2;
      this.faceImg.setPosition(faceX, faceY).setDisplaySize(faceS, faceS);
      const fg = this.faceGfx;
      fg.clear();
      fg.fillStyle(0x08080a, 1);
      fg.fillCircle(faceX, faceY, faceS / 2 + 4);
      fg.lineStyle(2, 0xffffff, 0.85);
      fg.strokeCircle(faceX, faceY, faceS / 2 + 4);
      cursor = faceY + faceS / 2 + 14;

      this.proName.setPosition(c.right - 2, cursor + 4);
      this.proName.setFontSize(narrow ? 15 : 18);
      fitLine(this.proName, this.proName.text, w - 8);
      this.proHandle.setPosition(c.right - 2, cursor + 24);
      this.proBio.setPosition(c.right - 2, cursor + 42);
      fitLine(this.proBio, this.proBio.full, w - 8);
      this.proCounts.setPosition(c.right - 2, cursor + 60);
      this.proCounts.setFontSize(narrow ? 8.5 : 10);
      fitLine(this.proCounts, this.proCounts.full, w - 8);
      cursor += 72;
      this.artistBtn.place(c.right - 16 - 106, cursor + 16, 106, 32);
      this.artistBtn.textObj.setFontSize(narrow ? 9 : 10.5);
      cursor += 32 + 12;

      hairline(this.statRule, c.left, c.right, cursor, 0xffffff, 0.14);
      this.statTitle.setPosition(c.right - 2, cursor + 16);
      this.statTitle.setFontSize(narrow ? 10.5 : 12);
      cursor += 30;
      const gap = 8;
      const cardW = (w - gap) / 2;
      const cardH = 56;
      this.statCards.forEach((card, i) => {
        const col = i % 2;
        const rowAt = Math.floor(i / 2);
        const x = c.right - cardW - col * (cardW + gap);
        const y = cursor + rowAt * (cardH + gap);
        card.gfx.clear();
        card.gfx.fillStyle(0x101013, 0.9);
        card.gfx.fillRoundedRect(x, y, cardW, cardH, 0);
        card.gfx.lineStyle(1, 0xffffff, 0.12);
        card.gfx.strokeRect(x + 0.5, y + 0.5, cardW - 1, cardH - 1);
        card.caption.setPosition(x + cardW - 12, y + 18);
        card.caption.setFontSize(narrow ? 8.5 : 9);
        fitLine(card.caption, card.caption.text, cardW - 24);
        card.value.setPosition(x + cardW - 12, y + 39);
        card.value.setFontSize(narrow ? 15 : 18);
      });
      cursor += 2 * cardH + gap + 10;
      this.moneyNote.setPosition(c.right - 2, cursor + 8);
      this.moneyNote.setFontSize(narrow ? 8.5 : 9);
      fitLine(this.moneyNote, this.moneyNote.full, w - 4);
      cursor += 22;
    } else if (this.tab === 'news') {
      const rowH = 64;
      this.notices.rows.forEach((row, i) => {
        if (!row.item) return;
        [row.gfx, row.iconBg, row.icon, row.title, row.note, row.day].forEach((p) => p.setVisible(true));
        const y = cursor + i * rowH;
        const cy = y + rowH / 2;
        row.gfx.clear();
        hairline(row.gfx, c.left, c.right, y + rowH - 1, 0xffffff, 0.1);
        row.iconBg.clear();
        row.iconBg.fillStyle(0xffffff, 0.08);
        row.iconBg.fillCircle(c.right - 22, cy, 16);
        row.icon.setDisplaySize(12, 12);
        row.icon.setPosition(c.right - 22, cy);
        row.title.setPosition(c.right - 46, cy - 10);
        row.note.setPosition(c.right - 46, cy + 10);
        row.title.setFontSize(narrow ? 10.5 : 11.5);
        row.note.setFontSize(narrow ? 8.8 : 9.5);
        row.day.setPosition(c.left + 12, cy - 10);
        fitLine(row.title, row.title.full, w - 86);
        fitLine(row.note, row.note.full, w - 86);
      });
      cursor += this.notices.rows.filter((row) => row.item).length * rowH;
    } else {
      // The composer: the field, the counter, the send button and the note.
      [this.compTitle, this.compNote, this.compCount].forEach((p) => p.setVisible(true));
      this.sendBtn.setVisible(true);
      this.compTitle.setPosition(c.right, cursor + 8);
      this.compTitle.setFontSize(narrow ? 13 : 15);
      cursor += 28;
      this.compCount.setPosition(c.left + 2, cursor);
      this.compCount.setFontSize(narrow ? 9 : 10);
      cursor += 14;
      this.field.el.style.display = '';
      this.field.place(cx, cursor + 30, w - 14, view.zoom || 1);
      cursor += 64;
      this.sendBtn.place(cx, cursor + 22, w - 14, 40);
      this.sendBtn.textObj.setFontSize(narrow ? 10.5 : 11.5);
      cursor += 44;
      this.compNote.setPosition(cx, cursor + 14);
      this.compNote.setFontSize(narrow ? 8.5 : 9.5);
      fitLine(this.compNote, this.compNote.full, w - 20);
      cursor += 32;
    }

    const total = Math.max(0, cursor + 4);
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;
    this.scrollPage.configure({ top: this.contentTop, bottom, contentHeight: total, active: true });
    this.content.y = this.contentTop - this.scrollPage.core.offset;
  }

  hideAll() {
    const hide = (parts) => parts.forEach((p) => p?.setVisible(false));
    hide([
      this.postsCaption,
      this.compTitle,
      this.compNote,
      this.compCount,
      this.bannerGfx,
      this.faceImg,
      this.faceGfx,
      this.proName,
      this.proHandle,
      this.proBio,
      this.proCounts,
      this.statRule,
      this.statTitle,
      this.moneyNote
    ]);
    this.feedRows.forEach((row) => {
      hide([
        row.gfx,
        row.avGfx,
        row.avIcon,
        row.name,
        row.handle,
        row.day,
        row.text,
        row.likeIcon,
        row.likeCount,
        row.repostIcon,
        row.repostCount,
        row.replyIcon,
        row.replyCount,
        row.viewCount
      ]);
      row.likeZone.input.enabled = false;
      row.repostZone.input.enabled = false;
    });
    this.postRows.forEach((row) => {
      hide([row.gfx, row.title, row.meta, row.views]);
      row.zone.input.enabled = false;
    });
    this.notices.rows.forEach((r) => hide([r.gfx, r.iconBg, r.icon, r.title, r.note, r.day]));
    this.statCards.forEach((c) => hide([c.gfx, c.caption, c.value]));
    this.sendBtn.setVisible(false);
    this.artistBtn.setVisible(false);
    if (this.field?.el) this.field.el.style.display = this.tab === 'compose' ? '' : 'none';
  }
}

function feedCount(scene) {
  return scene.feedRows.filter((row) => row.item).length;
}
