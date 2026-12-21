// The artist page inside a music app: who the artist is — the player or one
// of the rival artists of the industry book — on one platform. It opens
// from the platform's own room and reads the simulation's records: the cover
// banner and the profile picture, the name, the monthly listeners and the
// follow button, play and shuffle, the most streamed tracks and releases,
// the artist's story, the releases of others they appear on, and the charts
// they stand on. Everything picked on the page opens its own screen, and
// coming back lands where the page was left.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import {
  PLAYER_ID,
  artistAbout,
  artistAppearsOn,
  artistCover,
  artistFollowed,
  artistFor,
  artistMonthlyListeners,
  artistRanks,
  artistReleases,
  artistTracks,
  toggleArtistFollow
} from '../game/artistdata.js';
import { stageName } from '../game/appdata.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { createCover } from '../ui/cover.js';
import { createPortrait } from '../ui/character.js';
import { tileArt, makePill } from '../ui/appkit.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import {
  beginLoad,
  createEmptyState,
  createErrorRow,
  createHoverLayer
} from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';

const TOP_TRACKS = 5;
const TOP_RELEASES = 4;
const APPEARS_ROWS = 6;
const RANK_ROWS = 8;
const ABOUT_ROWS = 8;
const ROW_H = 46;
const ROW_GAP = 6;

// The artist tab every app room opens its own artist page from, so the way
// back returns to that app on the tab it was on.
const APP_BACK = {
  AppStreamly: 'profile',
  AppVibetube: 'channel',
  AppCloudview: 'profile',
  AppRoom: 'profile',
  AppAppleMusic: 'artist',
  AppAudiomack: 'profile',
  AppDeezer: 'profile',
  AppBandcamp: 'artist',
  AppTiktok: 'profile',
  AppInstagram: 'profile',
  AppX: 'profile'
};

// What an app's own buttons print in: dark ink on a light fill, white on a
// dark one, so the app's colour stays readable either way.
function inkFor(color) {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#0a0a0c' : '#ffffff';
}

export class ArtistScene extends BaseScene {
  constructor() {
    super('Artist');
  }

  create(data) {
    this.artistId = typeof data?.id === 'string' && data.id ? data.id : PLAYER_ID;
    this.from = typeof data?.from === 'string' ? data.from : 'Social';
    this.tab = typeof data?.tab === 'string' ? data.tab : null;
    this.app = platformById(data?.app) ?? platformById('spotify');

    const artist = artistFor(game, this.artistId);

    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.showAllReleases = false;
    this.missing = false;
    // A scene is started again each time it is visited: what the last visit
    // read is cleared before the first layout of this one.
    this.allTrackItems = [];
    this.trackItems = [];
    this.releaseItems = [];
    this.appearsItems = [];
    this.rankItems = [];
    this.about = { bio: '', lines: [] };

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });
    this.appIcon = this.add.image(0, 0, `icon-${this.app.icon}`).setDisplaySize(18, 18).setTint(this.app.color);
    this.appName = label(this, 0, 0, this.app.name, 16, PAL.ink, '800').setOrigin(1, 0.5);

    // A page opened for an artist who is not there answers with a clear
    // error row and its back button rather than dropping the player out.
    if (!artist) {
      this.missing = true;
      this.errorRow = createErrorRow(this, { action: 'بازگشت', onAction: () => this.backPress() });
      this.errorRow.set('این هنرمند پیدا نشد.', 'ممکن است صفحه عوض شده باشد؛ برگرد و از نو امتحان کن.');
      this.applyView(this.scale.gameSize);
      return;
    }

    // ---- the page: one scrollable column of the artist's own glass.
    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };

    // The banner and cover, with the profile picture over its foot.
    this.bannerGfx = add(this.add.graphics());
    this.bannerCover = createCover(this, 'artist-banner-cover', 240);
    this.bannerArt = add(this.add.image(0, 0, 'artist-banner-cover'));
    this.faceGfx = add(this.add.graphics());
    this.face = createPortrait(this, 'artist-face', 200, 200);
    this.faceImg = add(this.add.image(0, 0, 'artist-face'));

    this.nameLbl = add(label(this, 0, 0, '', 21, PAL.ink, '800').setOrigin(0.5));
    this.listenersLbl = add(label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(0.5));
    this.subLbl = add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0.5));
    this.nameLbl.full = '';
    this.listenersLbl.full = '';
    this.subLbl.full = '';

    this.followBtn = new Button(this, {
      text: 'دنبال کردن',
      icon: 'user-plus',
      style: 'primary',
      size: 12,
      height: 36,
      radius: 18,
      onPress: () => this.followPress()
    });
    [this.followBtn.gfx, this.followBtn.text, this.followBtn.icon, this.followBtn.zone].forEach(add);

    // Play and Shuffle: the app's own pill and the quiet shuffle beside it.
    this.playPill = makePill(this, {
      fill: this.app.color,
      ink: inkFor(this.app.color),
      icon: 'play',
      text: 'پخش',
      size: 12.5,
      onPress: () => this.playPress()
    });
    [this.playPill.gfx, this.playPill.textObj, this.playPill.iconObj, this.playPill.zone].forEach(add);
    this.shuffleBtn = new Button(this, {
      text: 'تصادفی',
      icon: 'shuffle',
      style: 'ghost',
      size: 12,
      height: 46,
      radius: 14,
      onPress: () => this.shufflePress()
    });
    [this.shuffleBtn.gfx, this.shuffleBtn.text, this.shuffleBtn.icon, this.shuffleBtn.zone].forEach(add);

    // The most streamed tracks, each opening its own page.
    this.trackTitle = add(label(this, 0, 0, 'پرشنیده‌ترین ترک‌ها', 12.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.trackEmpty = createEmptyState(this, { icon: 'list-music', compact: true, color: artist.tint });
    add(this.trackEmpty.container);
    this.trackRows = [];

    // The most streamed releases and the button that opens all of them.
    this.releaseTitle = add(label(this, 0, 0, 'پرشنیده‌ترین انتشارها', 12.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.releaseEmpty = createEmptyState(this, { icon: 'library-big', compact: true, color: artist.tint });
    add(this.releaseEmpty.container);
    this.releaseRows = [];
    this.seeAllBtn = new Button(this, {
      text: 'دیدن همه‌ی انتشارها',
      icon: 'library',
      style: 'ghost',
      size: 11,
      height: 36,
      radius: 12,
      onPress: () => this.toggleReleases()
    });
    [this.seeAllBtn.gfx, this.seeAllBtn.text, this.seeAllBtn.icon, this.seeAllBtn.zone].forEach(add);

    // The artist's own story and the facts about them.
    this.aboutGfx = add(this.add.graphics());
    this.aboutTitle = add(label(this, 0, 0, 'اطلاعات هنرمند', 12.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.aboutBio = add(label(this, 0, 0, '', 10, PAL.inkDim, '500').setOrigin(1, 0));
    this.aboutBio.full = '';
    this.aboutRows = [];
    for (let i = 0; i < ABOUT_ROWS; i += 1) {
      this.aboutRows.push({
        name: add(label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        value: add(label(this, 0, 0, '', 10, PAL.ink, '700').setOrigin(0, 0.5))
      });
    }

    // Appears On: the releases of other artists the artist is a guest on.
    this.appearsTitle = add(label(this, 0, 0, 'Appears On', 12.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.appearsSub = add(label(this, 0, 0, 'روی انتشار هنرمندان دیگر', 9, PAL.inkFaint, '600').setOrigin(0, 0.5));
    this.appearsEmpty = createEmptyState(this, { icon: 'sparkles', compact: true, color: artist.tint });
    add(this.appearsEmpty.container);
    this.appearsRows = [];

    // The ranks: every chart the artist or one of their tracks stands on.
    this.rankTitle = add(label(this, 0, 0, 'رتبه‌ها', 12.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.rankEmpty = createEmptyState(this, { icon: 'trending-up', compact: true, color: artist.tint });
    add(this.rankEmpty.container);
    this.rankRows = [];

    this.scrollPage = new ScrollPage(this, {
      key: () => `Artist|${this.artistId}|${this.app.id}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    // The hover light for the rows and the skeleton the page opens on.
    this.hover = createHoverLayer(this);
    beginLoad(this, {
      kind: 'page',
      ms: 420,
      reveal: () => fadeIn(this, [this.content], { duration: 320 })
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-SPACE', () => this.playPress());
    this.input.keyboard.on('keydown-S', () => this.shufflePress());
    this.input.keyboard.on('keydown-F', () => this.followPress());

    // The lists are read before the page is first laid out, so it never
    // measures itself against an empty column.
    this.refresh();
    this.applyView(this.scale.gameSize);
  }

  get artist() {
    return artistFor(game, this.artistId);
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    if (this.from === 'Rivals') {
      this.scene.start('Rivals');
      return;
    }
    if (this.from === 'Discover') {
      this.scene.start('Discover', { app: this.app.id });
      return;
    }
    // Every app room has its own page and its own artist tab: the artist
    // page comes back to the app it was opened from, on that app's tab.
    const tab = APP_BACK[this.from];
    if (tab) {
      const data = { tab: this.tab ?? tab };
      if (this.from === 'AppRoom') data.id = this.app.id;
      this.scene.start(this.from, data);
      return;
    }
    this.scene.start('Social');
  }

  followPress() {
    if (this.leaving) return;
    const next = toggleArtistFollow(game, this.artistId);
    if (next === null) {
      feel('deny');
      return;
    }
    feel('pick');
    click(0.8);
    this.refresh();
  }

  playPress() {
    if (this.leaving) return;
    const top = this.allTrackItems?.[0] ?? null;
    if (!top) {
      feel('deny');
      return;
    }
    this.openTrack(top);
  }

  shufflePress() {
    if (this.leaving) return;
    const list = this.allTrackItems ?? [];
    if (!list.length) {
      feel('deny');
      return;
    }
    const pick = list[Math.floor(Math.random() * list.length)];
    this.openTrack(pick);
  }

  toggleReleases() {
    if (this.leaving) return;
    this.showAllReleases = !this.showAllReleases;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  /// A track row is made as long as the list needs one.
  makeRow() {
    const made = {
      gfx: this.add.graphics(),
      rank: label(this, 0, 0, '', 10, PAL.inkFaint, '700').setOrigin(0.5),
      title: label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(1, 0.5),
      meta: label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5),
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
      kind: null,
      item: null,
      tint: 0x8fc9ff
    };
    made.title.full = '';
    made.meta.full = '';
    made.zone.on('pointerup', () => {
      if (this.tapOk()) this.openRow(made);
    });
    this.hover?.attach(
      made.zone,
      () => (made.rect ? { ...made.rect, top: made.rect.top + this.content.y } : null),
      () => made.item?.tint ?? made.tint ?? PAL.violetHi
    );
    this.content.add([made.gfx, made.rank, made.title, made.meta, made.zone]);
    return made;
  }

  ensureRows(pool, count) {
    while (pool.length < count) pool.push(this.makeRow());
  }

  ensureRankRows(count) {
    while (this.rankRows.length < count) {
      const row = {
        gfx: this.add.graphics(),
        rank: label(this, 0, 0, '', 10, PAL.gold, '800').setOrigin(1, 0.5),
        title: label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(1, 0.5),
        board: label(this, 0, 0, '', 8.8, PAL.inkDim, '600').setOrigin(1, 0.5),
        move: label(this, 0, 0, '', 9, PAL.inkFaint, '700').setOrigin(0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
        kind: 'rank',
        item: null
      };
      row.title.full = '';
      row.board.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.openRow(row);
      });
      this.hover?.attach(
        row.zone,
        () => (row.rect ? { ...row.rect, top: row.rect.top + this.content.y } : null),
        PAL.gold
      );
      this.content.add([row.gfx, row.rank, row.title, row.board, row.move, row.zone]);
      this.rankRows.push(row);
    }
  }

  showRow(row, vis) {
    [row.gfx, row.rank, row.title, row.meta].forEach((part) => part.setVisible(vis));
    row.zone.input.enabled = vis;
  }

  openRow(row) {
    if (this.leaving || !row || !row.item) return;
    if (row.kind === 'track') this.openTrack(row.item);
    else if (row.kind === 'release') this.openRelease(row.item);
    else if (row.kind === 'appears') this.openAppears(row.item);
    else if (row.kind === 'rank') this.openRank(row.item);
  }

  openTrack(item) {
    if (this.leaving || !item?.trackId) return;
    this.leaving = true;
    feel('pick');
    const data = {
      id: item.trackId,
      back: 'Artist',
      artistId: this.artistId,
      app: this.app.id,
      from: this.from,
      tab: this.tab
    };
    if (item.rivalId) data.rivalId = item.rivalId;
    this.scene.start('Track', data);
  }

  openRelease(release) {
    if (this.leaving || !release) return;
    if (release.kind === 'project') {
      this.leaving = true;
      feel('pick');
      this.scene.start('Project', {
        id: release.id,
        back: 'Artist',
        artistId: this.artistId,
        app: this.app.id,
        from: this.from,
        tab: this.tab
      });
      return;
    }
    this.openTrack({ trackId: release.trackId, rivalId: release.rivalId });
  }

  openAppears(item) {
    this.openTrack({ trackId: item.trackId, rivalId: item.rivalId });
  }

  openRank(item) {
    if (this.leaving || !item) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Charts', {
      board: item.board,
      genre: item.genre ?? 'trap',
      back: 'Artist',
      artistId: this.artistId,
      app: this.app.id,
      from: this.from,
      tab: this.tab
    });
  }

  refresh() {
    const artist = this.artist;
    if (!artist) return;
    this.hud.refresh();

    const platform = this.app;
    this.appIcon.setTexture(`icon-${platform.icon}`).setTint(platform.color);
    this.appName.setText(platform.name);

    const cover = artistCover(game, artist);
    this.bannerCover.show(cover.style, cover.name);
    this.face.show(artist.gender, artist.look, 'bust');

    this.nameLbl.full = artist.name;
    this.listenersLbl.full = `شنونده‌ی ماهانه ${faShort(artistMonthlyListeners(game, artist.id))}`;
    const genreName = artist.genre?.name ?? 'بدون ژانر';
    const labelName = !artist.mine && artist.label?.name ? ` · لیبل ${artist.label.name}` : '';
    this.subLbl.full = `${genreName} · ${faShort(artist.followers)} طرفدار · ${artist.rank}${labelName}`;

    const followed = artistFollowed(game, artist.id);
    this.followBtn.setIcon(followed ? 'user-check' : 'user-plus');
    this.followBtn.setText(followed ? 'دنبال می‌کنی' : 'دنبال کردن');
    this.followBtn.setStyleKey(followed ? 'ghost' : 'primary');

    // Every list on the page is read from the simulation's records.
    this.allTrackItems = artistTracks(game, artist.id, platform.id);
    this.trackItems = this.allTrackItems.slice(0, TOP_TRACKS);
    this.releaseItems = artistReleases(game, artist.id, platform.id);
    this.appearsItems = artistAppearsOn(game, artist.id, platform.id).slice(0, APPEARS_ROWS);
    this.rankItems = artistRanks(game, artist.id).slice(0, RANK_ROWS);
    this.about = artistAbout(game, artist);

    this.trackEmpty.set(
      artist.mine
        ? 'هنوز ترکی روی این پلتفرم نداری.'
        : 'این هنرمند هنوز ترکی روی این پلتفرم ندارد.',
      artist.mine
        ? 'اول یه ترک منتشر کن تا اینجا بیاد.'
        : 'وقتی ترک تازه‌ای بده، اینجا میاد.'
    );
    this.releaseEmpty.set(
      artist.mine
        ? 'هنوز انتشاری روی این پلتفرم نداری.'
        : 'این هنرمند هنوز انتشاری روی این پلتفرم ندارد.',
      artist.mine
        ? 'اول یه آلبوم یا سینگل منتشر کن.'
        : 'انتشارهاش بعد از بیرون اومدن اینجا میان.'
    );
    this.appearsEmpty.set(
      artist.mine
        ? 'روی انتشار هنرمند دیگری مهمان نبودی.'
        : 'روی انتشار هنرمند دیگری مهمان نبوده.',
      artist.mine
        ? 'وقتی روی ترک کسی مهمان شی، اینجا میاد.'
        : 'همکاری‌هاش با بقیه اینجا میاد.'
    );
    this.rankEmpty.set('هنوز روی هیچ چارتی نیست.', 'یه هفته جلو برو تا چارت‌های تازه ساخته شن.');

    this.aboutBio.full = this.about.bio ?? '';
    this.aboutBio.setText(this.aboutBio.full);

    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const { width } = view;
    const w = c.right - c.left;
    const cx = (c.left + c.right) / 2;
    const short = view.height < 640;
    const narrow = view.width < 340;

    this.width = view.width;
    this.backdrop.layout(width, view.height);
    this.hud.layout(width);

    // Header: back on the left, the app's own wordmark on the right.
    const headY = c.top + 16;
    this.back.setPosition(c.left + 19, headY);
    this.appName.setFontSize(narrow ? 14 : 16);
    this.appName.setPosition(c.right - 30, headY);
    this.appIcon.setDisplaySize(18, 18);
    this.appIcon.setPosition(c.right - 12, headY);

    // The error state: the page was opened for an artist who is not there.
    if (this.missing) {
      const errorTop = Math.round((c.top + 46 + c.top + c.height - 6) / 2) - 34;
      this.errorRow.place(c.left, errorTop, w, 68);
      return;
    }

    const artist = this.artist;
    if (!artist) return;

    const bottom = c.top + c.height - 6;
    const top = c.top + 46;
    const avail = Math.max(80, bottom - top);
    let y = 0;

    // ---- the banner: the artist's own colour, the cover art on its right.
    const bannerH = short ? 88 : 96;
    this.bannerGfx.clear();
    glass(this.bannerGfx, c.left, y, w, bannerH, 18, {
      tint: PAL.glass,
      alpha: 0.9,
      edge: artist.tint,
      edgeAlpha: 0.45,
      glow: artist.tint,
      glowAlpha: 0.12,
      lift: false
    });
    this.bannerGfx.fillStyle(artist.tint, 0.28);
    this.bannerGfx.fillRoundedRect(c.left + 1, y + 1, w - 2, bannerH * 0.55, 17);
    this.bannerGfx.fillStyle(artist.tint, 0.1);
    this.bannerGfx.fillRoundedRect(c.left + 1, y + 1, w - 2, bannerH - 2, 17);
    for (let i = 0; i < 3; i += 1) {
      this.bannerGfx.fillStyle(artist.tint, 0.1 - i * 0.025);
      this.bannerGfx.fillCircle(c.left + 40 + i * 42, y + bannerH - 16 - i * 9, 28 - i * 5);
    }
    const artS = bannerH - 24;
    this.bannerArt.setPosition(c.right - 12 - artS / 2, y + bannerH / 2);
    this.bannerArt.setDisplaySize(artS, artS);
    y += bannerH;

    // ---- the profile picture over the banner's foot, ringed in the artist's colour.
    const faceS = short ? 68 : 78;
    const faceY = bannerH - 4;
    this.faceImg.setPosition(cx, faceY).setDisplaySize(faceS, faceS);
    this.faceGfx.clear();
    this.faceGfx.fillStyle(0x0b0b0d, 1);
    this.faceGfx.fillRoundedRect(
      cx - faceS / 2 - 3,
      faceY - faceS / 2 - 3,
      faceS + 6,
      faceS + 6,
      faceS / 2 + 3
    );
    this.faceGfx.lineStyle(2.4, artist.tint, 0.95);
    this.faceGfx.strokeRoundedRect(
      cx - faceS / 2 - 3,
      faceY - faceS / 2 - 3,
      faceS + 6,
      faceS + 6,
      faceS / 2 + 3
    );

    let cursor = faceY + faceS / 2 + 14;

    // ---- the artist's name, the monthly listeners and where they stand.
    this.nameLbl.setPosition(cx, cursor);
    this.nameLbl.setFontSize(narrow ? 18 : 21);
    this.fit(this.nameLbl, this.nameLbl.full ?? '', w - 24);
    cursor += narrow ? 19 : 23;

    this.listenersLbl.setColor(artist.hex);
    this.listenersLbl.setPosition(cx, cursor);
    this.listenersLbl.setFontSize(narrow ? 10.5 : 11.5);
    this.fit(this.listenersLbl, this.listenersLbl.full ?? '', w - 24);
    cursor += 18;

    this.subLbl.setPosition(cx, cursor);
    this.subLbl.setFontSize(narrow ? 8.8 : 9.5);
    this.fit(this.subLbl, this.subLbl.full ?? '', w - 24);
    cursor += 20;

    // ---- Follow.
    const followW = Math.min(170, w * 0.6);
    this.followBtn.setPosition(cx, cursor + 18);
    this.followBtn.setSize(followW, 36);
    this.followBtn.text.setFontSize(narrow ? 11 : 12);
    cursor += 36 + 14;

    // ---- Play and Shuffle.
    const shuffleW = Math.min(112, w * 0.36);
    const playW = w - shuffleW - 8;
    const ctrlY = cursor + 23;
    this.playPill.textObj.setFontSize(narrow ? 11 : 12.5);
    this.playPill.place(c.right - playW / 2, ctrlY, playW, 46);
    this.shuffleBtn.setPosition(c.left + shuffleW / 2, ctrlY);
    this.shuffleBtn.setSize(shuffleW, 46);
    this.shuffleBtn.text.setFontSize(narrow ? 11 : 12);
    cursor += 46 + 18;

    // ---- the most streamed tracks.
    this.trackTitle.setPosition(c.right, cursor + 8);
    this.trackTitle.setFontSize(narrow ? 11.5 : 12.5);
    cursor += 22;
    const tracks = this.trackItems ?? [];
    this.trackEmpty.setVisible(tracks.length === 0);
    if (tracks.length === 0) {
      this.trackRows.forEach((row) => this.showRow(row, false));
      this.trackEmpty.place(cx, cursor + 52, w - 40);
      cursor += 100;
    } else {
      this.ensureRows(this.trackRows, tracks.length);
      this.trackRows.forEach((row, i) => {
        const item = tracks[i] ?? null;
        const vis = Boolean(item);
        this.showRow(row, vis);
        if (!vis) return;
        row.kind = 'track';
        row.item = item;
        row.tint = item.tint;
        row.rank.setVisible(true);
        row.rank.setText(fa(i + 1));
        row.title.full = item.title;
        row.meta.full = `${faShort(item.streams)} استریم · ${stageName(item.track)}`;
        this.placeItemRow(row, c.left, cursor, w, ROW_H, true);
        cursor += ROW_H + ROW_GAP;
      });
      cursor += 14 - ROW_GAP;
    }

    // ---- the most streamed releases, and all of them when opened.
    this.releaseTitle.setPosition(c.right, cursor + 8);
    this.releaseTitle.setFontSize(narrow ? 11.5 : 12.5);
    cursor += 22;
    const releases = this.releaseItems ?? [];
    this.releaseEmpty.setVisible(releases.length === 0);
    if (releases.length === 0) {
      this.releaseRows.forEach((row) => this.showRow(row, false));
      this.releaseEmpty.place(cx, cursor + 52, w - 40);
      cursor += 100;
      this.seeAllBtn.setVisible(false);
      this.seeAllBtn.zone.setVisible(false);
      this.seeAllBtn.zone.input.enabled = false;
    } else {
      const shown = this.showAllReleases ? releases.length : Math.min(releases.length, TOP_RELEASES);
      this.ensureRows(this.releaseRows, shown);
      this.releaseRows.forEach((row, i) => {
        const item = i < shown ? releases[i] : null;
        const vis = Boolean(item);
        this.showRow(row, vis);
        if (!vis) return;
        row.kind = 'release';
        row.item = item;
        row.tint = item.color;
        row.rank.setVisible(false);
        row.title.full = item.title;
        row.meta.full = `${item.typeName} · ${faShort(item.streams)} استریم · روز ${fa(item.releasedDay ?? 1)}`;
        this.placeItemRow(row, c.left, cursor, w, ROW_H, false);
        cursor += ROW_H + ROW_GAP;
      });
      if (shown > 0) cursor += 10 - ROW_GAP;

      const more = releases.length > TOP_RELEASES;
      this.seeAllBtn.setVisible(more);
      this.seeAllBtn.zone.setVisible(more);
      this.seeAllBtn.zone.input.enabled = more && this.seeAllBtn.enabled;
      if (more) {
        this.seeAllBtn.setText(this.showAllReleases ? 'بستن انتشارها' : 'دیدن همه‌ی انتشارها');
        const bw = Math.min(220, w * 0.76);
        this.seeAllBtn.setPosition(cx, cursor + 18);
        this.seeAllBtn.setSize(bw, 36);
        this.seeAllBtn.text.setFontSize(narrow ? 10 : 11);
        cursor += 36 + 12;
      }
    }

    // ---- the artist's story and the facts about them.
    const about = this.about ?? { bio: '', lines: [] };
    const hasBio = Boolean(about.bio);
    this.aboutBio.setVisible(hasBio);
    this.aboutBio.setWordWrapWidth(w - 28);
    this.aboutBio.setFontSize(narrow ? 9.5 : 10);
    const bioH = hasBio ? this.aboutBio.height + 8 : 0;
    const aboutCount = Math.min(about.lines.length, this.aboutRows.length);
    const aboutH = 36 + bioH + aboutCount * 22 + 8;
    this.aboutGfx.clear();
    glass(this.aboutGfx, c.left, cursor, w, aboutH, 16, {
      tint: PAL.glass,
      alpha: 0.82,
      edge: PAL.glassEdge,
      edgeAlpha: 0.2,
      lift: false
    });
    this.aboutTitle.setPosition(c.right - 14, cursor + 16);
    this.aboutTitle.setFontSize(narrow ? 11.5 : 12.5);
    if (hasBio) this.aboutBio.setPosition(c.right - 14, cursor + 30);
    let lineY = cursor + 30 + bioH;
    this.aboutRows.forEach((row, i) => {
      const item = i < aboutCount ? about.lines[i] : null;
      row.name.setVisible(Boolean(item));
      row.value.setVisible(Boolean(item));
      if (!item) return;
      row.name.setPosition(c.right - 14, lineY + 11);
      row.value.setOrigin(0, 0.5);
      row.value.setPosition(c.left + 14, lineY + 11);
      row.name.setText(item.name);
      row.value.full = item.value;
      row.value.setText(item.value);
      this.fit(row.value, item.value, Math.max(60, w * 0.56));
      lineY += 22;
    });
    cursor += aboutH + 14;

    // ---- Appears On.
    this.appearsTitle.setPosition(c.right, cursor + 8);
    this.appearsTitle.setFontSize(narrow ? 11.5 : 12.5);
    this.appearsSub.setPosition(c.left + 2, cursor + 8);
    this.appearsSub.setFontSize(narrow ? 8.2 : 9);
    this.fit(this.appearsSub, 'روی انتشار هنرمندان دیگر', Math.max(40, w - 92));
    cursor += 22;
    const appears = this.appearsItems ?? [];
    this.appearsEmpty.setVisible(appears.length === 0);
    if (appears.length === 0) {
      this.appearsRows.forEach((row) => this.showRow(row, false));
      this.appearsEmpty.place(cx, cursor + 52, w - 40);
      cursor += 100;
    } else {
      this.ensureRows(this.appearsRows, appears.length);
      this.appearsRows.forEach((row, i) => {
        const item = appears[i] ?? null;
        const vis = Boolean(item);
        this.showRow(row, vis);
        if (!vis) return;
        row.kind = 'appears';
        row.item = item;
        row.tint = item.tint;
        row.rank.setVisible(false);
        row.title.full = item.title;
        row.meta.full = `«${item.artistName}» · ${faShort(item.streams)} استریم`;
        this.placeItemRow(row, c.left, cursor, w, ROW_H, false);
        cursor += ROW_H + ROW_GAP;
      });
      cursor += 14 - ROW_GAP;
    }

    // ---- the ranks on the charts.
    this.rankTitle.setPosition(c.right, cursor + 8);
    this.rankTitle.setFontSize(narrow ? 11.5 : 12.5);
    cursor += 22;
    const ranks = this.rankItems ?? [];
    this.rankEmpty.setVisible(ranks.length === 0);
    if (ranks.length === 0) {
      this.rankRows.forEach((row) => {
        [row.gfx, row.rank, row.title, row.board, row.move].forEach((part) => part.setVisible(false));
        row.zone.input.enabled = false;
      });
      this.rankEmpty.place(cx, cursor + 52, w - 40);
      cursor += 100;
    } else {
      this.ensureRankRows(ranks.length);
      this.rankRows.forEach((row, i) => {
        const item = ranks[i] ?? null;
        const vis = Boolean(item);
        [row.gfx, row.rank, row.title, row.board, row.move].forEach((part) => part.setVisible(vis));
        row.zone.input.enabled = vis;
        if (!vis) return;
        row.item = item;
        row.rank.setText(`رتبه ${fa(item.rank)}`);
        row.title.full = item.title;
        row.board.full = item.boardName;
        const move = item.move;
        if (move === null || move === undefined) {
          row.move.setText('جدید');
          row.move.setColor('#ffc94a');
        } else if (move > 0) {
          row.move.setText(`▲${fa(move)}`);
          row.move.setColor('#4fdc8b');
        } else if (move < 0) {
          row.move.setText(`▼${fa(-move)}`);
          row.move.setColor('#ff6b7a');
        } else {
          row.move.setText('—');
          row.move.setColor(PAL.inkFaint);
        }
        this.placeRankRow(row, c.left, cursor, w, 42);
        cursor += 42 + ROW_GAP;
      });
      cursor += 14 - ROW_GAP;
    }

    // The page scrolls as one column; when it fits it sits centred.
    const total = cursor;
    this.hover.clear();
    if (this.skeleton) this.skeleton.place({ left: c.left, right: c.right, top, bottom }, { kind: 'page' });
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;
    this.scrollPage.configure({
      top: this.contentTop,
      bottom,
      contentHeight: total,
      active: true
    });
    this.content.y = this.contentTop - this.scrollPage.core.offset;
  }

  placeItemRow(row, left, y, w, rowH, withRank) {
    const cy = y + rowH / 2;
    row.rect = { left, top: y, width: w, height: rowH, radius: 13 };
    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 13, {
      tint: PAL.glass,
      alpha: 0.8,
      edge: PAL.glassEdge,
      edgeAlpha: 0.18,
      lift: false,
      sheen: false
    });
    const tileS = 34;
    const tileX = left + (withRank ? 26 : 12);
    tileArt(row.gfx, tileX, cy - tileS / 2, tileS, row.tint, 9);
    if (withRank) row.rank.setPosition(left + 14, cy);

    const right = left + w - 12;
    row.title.setPosition(right, cy - 8);
    row.meta.setPosition(right, cy + 9);
    row.title.setFontSize(w < 300 ? 11 : 12);
    row.meta.setFontSize(w < 300 ? 8.8 : 9.5);
    const maxW = Math.max(60, right - (tileX + tileS + 12));
    this.fit(row.title, row.title.full ?? '', maxW);
    this.fit(row.meta, row.meta.full ?? '', maxW);
    fitZone(row.zone, left + w / 2, cy, w, rowH);
  }

  placeRankRow(row, left, y, w, rowH) {
    const cy = y + rowH / 2;
    row.rect = { left, top: y, width: w, height: rowH, radius: 13 };
    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 13, {
      tint: PAL.glass,
      alpha: 0.8,
      edge: PAL.glassEdge,
      edgeAlpha: 0.18,
      lift: false,
      sheen: false
    });
    const right = left + w - 12;
    row.rank.setPosition(right, cy);
    row.move.setPosition(left + 16, cy);
    const textRight = right - 64;
    row.title.setPosition(textRight, cy - 8);
    row.board.setPosition(textRight, cy + 9);
    row.title.setFontSize(w < 300 ? 10.5 : 11.5);
    row.board.setFontSize(w < 300 ? 8 : 8.8);
    const maxW = Math.max(60, textRight - (left + 34));
    this.fit(row.title, row.title.full ?? '', maxW);
    this.fit(row.board, row.board.full ?? '', maxW);
    fitZone(row.zone, left + w / 2, cy, w, rowH);
  }

  /// Cuts a long line down with an ellipsis so it fits beside what sits next
  /// to it.
  fit(textObj, full, maxW) {
    const text = full ?? '';
    textObj.setText(text);
    if (textObj.width <= maxW) return;
    let short = text;
    while (short.length > 4 && textObj.width > maxW) {
      short = short.slice(0, -2);
      textObj.setText(`${short}…`);
    }
  }
}
