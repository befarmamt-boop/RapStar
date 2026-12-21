// The music platform's discovery page: playlist collections, featured
// playlists, genre playlists, the artists on top, the tracks trending today
// and the artists the platform suggests — every cover drawn in the game's
// own glass, everything closed into its own page: a playlist opens its
// playlist, an artist opens the platform's artist page, a track opens its
// track page, and the back button returns to the app it was opened from.

import { PAL } from '../game/palette.js';
import { GENRES, platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { discoverFor } from '../game/discover.js';
import { BaseScene } from './BaseScene.js';
import { Button, label, shift } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { createPortrait } from '../ui/character.js';
import { tileArt } from '../ui/appkit.js';
import { playlistCover } from '../ui/discoverart.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createHoverLayer, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';

const COLLECTIONS = 4;
const FEATURED = 6;
const TOP_ARTISTS = 4;
const TRENDING = 5;
const SUGGESTED = 4;
const COLLECTION_COLS = 2;
const COVER_COLS = 3;
const ARTIST_COLS = 2;
const TREND_H = 50;
const TREND_GAP = 6;
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR'];

// The app room every platform's discovery page belongs to, and the tab that
// room is on when the page comes back to it.
const APP_BACK = {
  spotify: 'AppStreamly',
  youtube: 'AppVibetube',
  soundcloud: 'AppCloudview',
  applemusic: 'AppAppleMusic',
  audiomack: 'AppAudiomack',
  deezer: 'AppDeezer',
  bandcamp: 'AppBandcamp'
};
const APP_TAB = {
  spotify: 'home',
  youtube: 'home',
  soundcloud: 'stream',
  applemusic: 'listen',
  audiomack: 'trend',
  deezer: 'home',
  bandcamp: 'disco'
};

const SECTIONS = {
  collections: { title: 'مجموعه‌پلی‌لیست‌ها', note: 'شروع سریع' },
  featured: { title: 'پلی‌لیست‌های ویژه', note: 'دست‌چین پلتفرم' },
  genres: { title: 'پلی‌لیست‌های ژانری', note: 'بر اساس ژانر' },
  top: { title: 'هنرمندان برتر', note: 'پرشنیده‌های این هفته' },
  trending: { title: 'ترک‌های ترند', note: 'همین حالا داغ' },
  suggested: { title: 'هنرمندان پیشنهادی', note: 'شاید خوشت بیاد' }
};

function hexOf(color) {
  return `#${Number(color).toString(16).padStart(6, '0')}`;
}

export class DiscoverScene extends BaseScene {
  constructor() {
    super('Discover');
  }

  create(data) {
    const wanted = platformById(data?.app);
    this.app = wanted && wanted.kind !== 'social' ? wanted : platformById('spotify');
    this.accent = hexOf(shift(this.app.color, 0.2));
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });
    this.heading = label(this, 0, 0, 'کشف موسیقی', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.sub.full = `${this.app.name} · پلی‌لیست‌ها و هنرمندان تازه`;
    this.sub.setText(this.sub.full);
    this.appIcon = this.add.image(0, 0, `icon-${this.app.icon}`).setDisplaySize(14, 14).setTint(this.app.color);

    // The page scrolls as one column of shelves, every shelf built from the
    // platform's own tracks and the artist book the world keeps.
    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };

    this.titles = {};
    this.notes = {};
    for (const key of Object.keys(SECTIONS)) {
      this.titles[key] = add(label(this, 0, 0, SECTIONS[key].title, 13, PAL.ink, '700').setOrigin(1, 0.5));
      this.notes[key] = add(label(this, 0, 0, SECTIONS[key].note, 9, PAL.inkFaint, '600').setOrigin(0, 0.5));
    }

    // ---- the playlist collections: quick cards into the platform's own sets.
    this.colTiles = [];
    for (let i = 0; i < COLLECTIONS; i += 1) {
      const tile = {
        gfx: add(this.add.graphics()),
        icon: add(this.add.image(0, 0, 'icon-heart').setDisplaySize(20, 20).setTint(0xffffff)),
        name: add(label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(1, 0.5)),
        note: add(label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 8.5, PAL.inkDim, '600').setOrigin(1, 0.5)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        item: null,
        rect: null
      };
      tile.name.full = '';
      tile.note.full = '';
      tile.meta.full = '';
      tile.zone.on('pointerup', () => {
        if (this.tapOk() && tile.item) this.openPlaylist(tile.item.id);
      });
      tile.parts = [tile.gfx, tile.icon, tile.name, tile.note, tile.meta];
      this.colTiles.push(tile);
    }

    // ---- the featured and genre playlists: square covers under their names.
    const makeCoverCard = () => {
      const card = {
        gfx: add(this.add.graphics()),
        icon: add(this.add.image(0, 0, 'icon-disc').setDisplaySize(30, 30).setTint(0xffffff)),
        name: add(label(this, 0, 0, '', 10.5, PAL.ink, '700').setOrigin(0.5, 0)),
        meta: add(label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0.5, 0)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        item: null,
        rect: null
      };
      card.name.full = '';
      card.meta.full = '';
      card.zone.on('pointerup', () => {
        if (this.tapOk() && card.item) this.openPlaylist(card.item.id);
      });
      card.parts = [card.gfx, card.icon, card.name, card.meta];
      return card;
    };
    this.featureCards = [];
    for (let i = 0; i < FEATURED; i += 1) this.featureCards.push(makeCoverCard());
    this.genreCards = [];
    for (let i = 0; i < GENRES.length; i += 1) this.genreCards.push(makeCoverCard());

    // ---- the artist cards: the top artists and the ones suggested, each
    // with their own drawn face from the artist book.
    const makeArtistCard = (key) => {
      const face = createPortrait(this, key, 144, 144);
      const card = {
        gfx: add(this.add.graphics()),
        face,
        faceImg: add(this.add.image(0, 0, key)),
        name: add(label(this, 0, 0, '', 11, PAL.ink, '700').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        item: null,
        rect: null
      };
      card.name.full = '';
      card.meta.full = '';
      card.zone.on('pointerup', () => {
        if (this.tapOk() && card.item) this.openArtist(card.item.id);
      });
      card.parts = [card.gfx, card.faceImg, card.name, card.meta];
      return card;
    };
    this.topCards = [];
    for (let i = 0; i < TOP_ARTISTS; i += 1) this.topCards.push(makeArtistCard(`discover-top-${i}`));
    this.suggestCards = [];
    for (let i = 0; i < SUGGESTED; i += 1) this.suggestCards.push(makeArtistCard(`discover-sug-${i}`));

    // ---- the tracks trending today: rows that open each track's page.
    this.trendRows = [];
    for (let i = 0; i < TRENDING; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        rank: add(label(this, 0, 0, '', 10.5, PAL.inkFaint, '700').setOrigin(1, 0.5)),
        title: add(label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        stat: add(label(this, 0, 0, '', 9, PAL.inkDim, '600').setOrigin(0, 0.5)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        item: null,
        rect: null
      };
      row.title.full = '';
      row.meta.full = '';
      row.stat.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk() && row.item) this.openTrack(row.item);
      });
      row.parts = [row.gfx, row.rank, row.title, row.meta, row.stat];
      this.trendRows.push(row);
    }

    this.trendEmpty = add(
      label(this, 0, 0, 'هنوز ترکی ترند نشده.', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5)
    );
    this.suggestEmpty = add(
      label(this, 0, 0, 'همه‌ی هنرمندها رو دنبال می‌کنی.', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5)
    );

    this.empty = createEmptyState(this, { icon: 'list-music', color: this.app.color });
    this.empty.set(`هنوز موسیقی‌ای روی ${this.app.name} نیست.`, 'از استودیو یه ترک منتشر کن تا کشف راه بیفته.');

    // The hover light on every cover, card and row, in the colour of the
    // playlist or the artist it leads to.
    this.hover = createHoverLayer(this);
    const attach = (card, color) =>
      this.hover.attach(
        card.zone,
        () => (card.rect ? { ...card.rect, top: card.rect.top + this.content.y } : null),
        () => color(card)
      );
    this.colTiles.forEach((tile) => attach(tile, (x) => x.item?.color ?? this.app.color));
    this.featureCards.forEach((card) => attach(card, (x) => x.item?.color ?? this.app.color));
    this.genreCards.forEach((card) => attach(card, (x) => x.item?.color ?? this.app.color));
    this.topCards.forEach((card) => attach(card, (x) => x.item?.tint ?? this.app.color));
    this.suggestCards.forEach((card) => attach(card, (x) => x.item?.tint ?? this.app.color));
    this.trendRows.forEach((row) => attach(row, (x) => x.item?.tint ?? this.app.color));

    this.scrollPage = new ScrollPage(this, {
      key: () => `Discover|${this.app.id}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'grid',
      ms: 420,
      reveal: () => fadeIn(this, [this.content], { duration: 320 })
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    KEYS.forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => {
        if (!this.tapOk()) return;
        const tile = this.colTiles[i];
        if (tile?.item) this.openPlaylist(tile.item.id);
      });
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  /// The back button returns to the app the discovery page belongs to: the
  /// platform's own room, never a screen the player did not come from.
  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    const sceneKey = APP_BACK[this.app.id];
    if (sceneKey) {
      this.scene.start(sceneKey, { tab: APP_TAB[this.app.id] ?? 'home' });
      return;
    }
    this.scene.start('AppRoom', { id: this.app.id, tab: 'home' });
  }

  openPlaylist(id) {
    if (this.leaving || !id) return;
    this.leaving = true;
    feel('pick');
    click(0.8);
    this.scene.start('Playlist', { id, app: this.app.id });
  }

  openArtist(id) {
    if (this.leaving || !id) return;
    this.leaving = true;
    feel('pick');
    click(0.8);
    this.scene.start('Artist', { id, app: this.app.id, from: 'Discover' });
  }

  openTrack(item) {
    if (this.leaving || !item || item.trackId === null || item.trackId === undefined) return;
    this.leaving = true;
    feel('pick');
    click(0.8);
    const data = { id: item.trackId, back: 'Discover', app: this.app.id };
    if (item.rivalId) data.rivalId = item.rivalId;
    this.scene.start('Track', data);
  }

  refresh() {
    this.hud.refresh();
    this.info = discoverFor(game, this.app.id);
    this.bindTiles();
    this.bindCovers();
    this.bindArtists();
    this.bindTrending();
    this.empty.setVisible(this.info.empty);
    this.layout(this.view);
  }

  bindTiles() {
    this.colTiles.forEach((tile, i) => {
      const item = this.info.collections[i] ?? null;
      tile.item = item;
      if (!item) return;
      tile.icon.setTexture(`icon-${item.art.icon}`);
      tile.name.full = item.name;
      tile.name.setText(item.name);
      tile.note.full = item.note;
      tile.note.setText(item.note);
      tile.meta.full =
        item.count > 0
          ? `${fa(item.count)} ترک · ${faShort(item.streams)} ${this.app.unitName}`
          : 'هنوز ترکی نداره';
      tile.meta.setText(tile.meta.full);
    });
  }

  bindCover(card, item) {
    card.item = item;
    if (!item) return;
    card.icon.setTexture(`icon-${item.art.icon}`);
    card.name.full = item.name;
    card.name.setText(item.name);
    card.meta.full = item.count > 0 ? `${fa(item.count)} ترک` : 'خالی';
    card.meta.setText(card.meta.full);
  }

  bindCovers() {
    this.featureCards.forEach((card, i) => this.bindCover(card, this.info.featured[i] ?? null));
    this.genreCards.forEach((card, i) => this.bindCover(card, this.info.genres[i] ?? null));
  }

  bindArtist(card, item) {
    card.item = item;
    if (!item) return;
    card.face.show(item.gender, item.look, 'bust');
    card.name.full = item.name;
    card.name.setText(item.name);
    card.name.setColor(item.mine ? '#ffc94a' : PAL.ink);
    card.meta.full = `${faShort(item.followers)} طرفدار · ${item.genreName}`;
    card.meta.setText(card.meta.full);
  }

  bindArtists() {
    this.topCards.forEach((card, i) => this.bindArtist(card, this.info.topArtists[i] ?? null));
    this.suggestCards.forEach((card, i) => this.bindArtist(card, this.info.suggested[i] ?? null));
  }

  bindTrending() {
    this.trendRows.forEach((row, i) => {
      const item = this.info.trending[i] ?? null;
      row.item = item;
      if (!item) return;
      row.rank.setText(fa(i + 1));
      row.title.full = item.title;
      row.title.setText(item.title);
      row.meta.full = item.artistName;
      row.meta.setText(item.artistName);
      const amount = item.week > 0 ? item.week : item.streams;
      row.stat.full = `${faShort(amount)} ${this.app.unitName}`;
      row.stat.setText(row.stat.full);
      row.stat.setColor(this.accent);
    });
  }

  show(parts, vis) {
    for (const part of parts) part?.setVisible(vis);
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

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(narrow ? 15 : 17);
    this.sub.setFontSize(narrow ? 8.5 : 10);
    fitLine(this.sub, this.sub.full ?? this.sub.text, w - 26);
    this.appIcon.setPosition(this.sub.x - this.sub.width - 12, c.top + 40);

    const top = c.top + 54;
    const bottom = c.top + c.height - 8;
    const avail = Math.max(80, bottom - top);
    const info = this.info;
    this.empty.place(cx, (top + bottom) / 2, w - 40);

    this.hover.clear();
    if (this.skeleton) this.skeleton.place({ left: c.left, right: c.right, top, bottom }, { kind: 'grid' });

    if (!info || info.empty) {
      this.content.setVisible(false);
      this.contentTop = top;
      this.scrollPage.configure({ top, bottom, contentHeight: 0, active: true });
      this.content.y = top;
      return;
    }
    this.content.setVisible(true);

    const gap = 8;
    let cursor = 0;
    const head = (key, y) => {
      this.titles[key].setPosition(c.right, y + 10);
      this.titles[key].setFontSize(narrow ? 12 : 13);
      this.notes[key].setPosition(c.left + 2, y + 10);
      this.notes[key].setFontSize(narrow ? 8 : 9);
      return y + 24;
    };

    // ---- the playlist collections.
    cursor = head('collections', cursor);
    const tileW = (w - gap) / COLLECTION_COLS;
    const tileH = short ? 66 : 72;
    this.colTiles.forEach((tile, i) => {
      const col = i % COLLECTION_COLS;
      const rowAt = Math.floor(i / COLLECTION_COLS);
      const x = c.right - tileW - col * (tileW + gap);
      const y = cursor + rowAt * (tileH + gap);
      this.placeTile(tile, x, y, tileW, tileH, narrow);
    });
    cursor += Math.ceil(COLLECTIONS / COLLECTION_COLS) * (tileH + gap) + 6;

    // ---- the featured playlists and the genre playlists, cover by cover.
    const coverW = (w - gap * (COVER_COLS - 1)) / COVER_COLS;
    const coverLabelH = 34;
    const coverRowH = coverW + coverLabelH;

    cursor = head('featured', cursor);
    this.featureCards.forEach((card, i) => {
      const col = i % COVER_COLS;
      const rowAt = Math.floor(i / COVER_COLS);
      const x = c.right - coverW - col * (coverW + gap);
      const y = cursor + rowAt * (coverRowH + gap);
      this.placeCover(card, x, y, coverW, narrow);
    });
    cursor += Math.ceil(FEATURED / COVER_COLS) * (coverRowH + gap) + 6;

    cursor = head('genres', cursor);
    this.genreCards.forEach((card, i) => {
      const col = i % COVER_COLS;
      const rowAt = Math.floor(i / COVER_COLS);
      const x = c.right - coverW - col * (coverW + gap);
      const y = cursor + rowAt * (coverRowH + gap);
      this.placeCover(card, x, y, coverW, narrow);
    });
    cursor += Math.ceil(this.info.genres.length / COVER_COLS) * (coverRowH + gap) + 6;

    // ---- the artists on top and the artists suggested.
    const artistW = (w - gap) / ARTIST_COLS;
    const artistH = short ? 62 : 68;

    cursor = head('top', cursor);
    let placedTop = 0;
    this.topCards.forEach((card) => {
      if (!card.item) {
        this.placeArtist(card, 0, 0, artistW, artistH, narrow);
        return;
      }
      const col = placedTop % ARTIST_COLS;
      const rowAt = Math.floor(placedTop / ARTIST_COLS);
      const x = c.right - artistW - col * (artistW + gap);
      const y = cursor + rowAt * (artistH + gap);
      this.placeArtist(card, x, y, artistW, artistH, narrow);
      placedTop += 1;
    });
    cursor += Math.ceil(placedTop / ARTIST_COLS) * (artistH + gap) + 8;

    // ---- the tracks trending today.
    cursor = head('trending', cursor);
    let placedTrend = 0;
    this.trendRows.forEach((row) => {
      if (!row.item) {
        this.show(row.parts, false);
        row.zone.input.enabled = false;
        row.rect = null;
        return;
      }
      this.placeTrend(row, c.left, cursor + placedTrend * (TREND_H + TREND_GAP), w, narrow);
      placedTrend += 1;
    });
    this.trendEmpty.setVisible(placedTrend === 0);
    if (placedTrend === 0) {
      this.trendEmpty.setPosition(c.right, cursor + 14);
      cursor += 38;
    } else {
      cursor += placedTrend * (TREND_H + TREND_GAP) + 10;
    }

    // ---- the artists the platform suggests.
    cursor = head('suggested', cursor);
    let placedSug = 0;
    this.suggestCards.forEach((card) => {
      if (!card.item) {
        this.placeArtist(card, 0, 0, artistW, artistH, narrow);
        return;
      }
      const col = placedSug % ARTIST_COLS;
      const rowAt = Math.floor(placedSug / ARTIST_COLS);
      const x = c.right - artistW - col * (artistW + gap);
      const y = cursor + rowAt * (artistH + gap);
      this.placeArtist(card, x, y, artistW, artistH, narrow);
      placedSug += 1;
    });
    this.suggestEmpty.setVisible(placedSug === 0);
    if (placedSug === 0) {
      this.suggestEmpty.setPosition(c.right, cursor + 14);
      cursor += 34;
    } else {
      cursor += Math.ceil(placedSug / ARTIST_COLS) * (artistH + gap);
    }

    const total = Math.max(0, cursor - gap);
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;
    this.scrollPage.configure({ top: this.contentTop, bottom, contentHeight: total, active: true });
    this.content.y = this.contentTop - this.scrollPage.core.offset;
  }

  placeTile(tile, x, y, w, h, narrow) {
    const item = tile.item;
    const vis = Boolean(item);
    this.show(tile.parts, vis);
    tile.zone.input.enabled = vis;
    if (!vis) {
      tile.rect = null;
      return;
    }
    tile.rect = { left: x, top: y, width: w, height: h, radius: 16 };
    const g = tile.gfx;
    g.clear();
    glass(g, x, y, w, h, 16, {
      tint: PAL.glass,
      alpha: 0.78,
      edge: item.color,
      edgeAlpha: 0.45,
      glow: item.color,
      glowAlpha: 0.12,
      lift: false
    });
    const coverS = h - 12;
    const coverX = x + w - 6 - coverS;
    const coverY = y + 6;
    playlistCover(g, coverX, coverY, coverS, item.color, item.art.style);
    const iconS = Math.max(14, coverS * 0.44);
    tile.icon.setPosition(coverX + coverS / 2, coverY + coverS / 2).setDisplaySize(iconS, iconS);
    tile.icon.setTint(0xffffff).setAlpha(0.95);

    const textRight = coverX - 9;
    tile.name.full = item.name;
    tile.name.setPosition(textRight, y + 18);
    tile.name.setFontSize(narrow ? 9.8 : 11.5);
    tile.note.full = item.note;
    tile.note.setPosition(textRight, y + 35);
    tile.note.setFontSize(narrow ? 7.8 : 8.5);
    tile.meta.full = item.count > 0 ? `${fa(item.count)} ترک · ${faShort(item.streams)} ${this.app.unitName}` : 'هنوز ترکی نداره';
    tile.meta.setPosition(textRight, y + h - 15);
    tile.meta.setFontSize(narrow ? 7.8 : 8.5);
    const maxW = Math.max(40, textRight - (x + 10));
    fitLine(tile.name, tile.name.full, maxW);
    fitLine(tile.note, tile.note.full, maxW);
    fitLine(tile.meta, tile.meta.full, maxW);
    fitZone(tile.zone, x + w / 2, y + h / 2, w, h);
  }

  placeCover(card, x, y, size, narrow) {
    const item = card.item;
    const vis = Boolean(item);
    this.show(card.parts, vis);
    card.zone.input.enabled = vis;
    if (!vis) {
      card.rect = null;
      return;
    }
    const labelH = 34;
    card.rect = { left: x, top: y, width: size, height: size + labelH, radius: 14 };
    const g = card.gfx;
    g.clear();
    playlistCover(g, x, y, size, item.color, item.art.style);
    const iconS = Math.max(18, size * 0.4);
    card.icon.setTexture(`icon-${item.art.icon}`);
    card.icon.setPosition(x + size / 2, y + size / 2).setDisplaySize(iconS, iconS);
    card.icon.setTint(0xffffff).setAlpha(0.95);

    card.name.full = item.name;
    card.name.setPosition(x + size / 2, y + size + 5);
    card.name.setFontSize(narrow ? 9.5 : 10.5);
    fitLine(card.name, item.name, size + 6);
    card.meta.full = item.count > 0 ? `${fa(item.count)} ترک` : 'خالی';
    card.meta.setPosition(x + size / 2, y + size + 19);
    card.meta.setFontSize(narrow ? 8 : 8.5);
    fitLine(card.meta, card.meta.full, size + 6);
    fitZone(card.zone, x + size / 2, y + (size + labelH) / 2, size, size + labelH);
  }

  placeArtist(card, x, y, w, h, narrow) {
    const item = card.item;
    const vis = Boolean(item);
    this.show(card.parts, vis);
    card.zone.input.enabled = vis;
    if (!vis) {
      card.rect = null;
      return;
    }
    card.rect = { left: x, top: y, width: w, height: h, radius: 15 };
    const g = card.gfx;
    g.clear();
    glass(g, x, y, w, h, 15, {
      tint: PAL.glass,
      alpha: 0.78,
      edge: item.tint,
      edgeAlpha: 0.42,
      glow: item.tint,
      glowAlpha: 0.1,
      lift: false,
      sheen: false
    });

    const faceS = h - 14;
    const faceX = x + w - 7 - faceS / 2;
    const faceY = y + h / 2;
    const half = faceS / 2 + 2;
    g.fillStyle(0x0a0a0e, 1);
    g.fillRoundedRect(faceX - half, faceY - half, half * 2, half * 2, faceS * 0.32);
    g.lineStyle(1.6, item.tint, 0.9);
    g.strokeRoundedRect(faceX - half, faceY - half, half * 2, half * 2, faceS * 0.32);
    card.faceImg.setPosition(faceX, faceY).setDisplaySize(faceS, faceS);

    const textRight = faceX - half - 8;
    card.name.full = item.name;
    card.name.setPosition(textRight, y + h / 2 - 9);
    card.name.setFontSize(narrow ? 9.8 : 11);
    card.meta.full = `${faShort(item.followers)} طرفدار · ${item.genreName}`;
    card.meta.setPosition(textRight, y + h / 2 + 9);
    card.meta.setFontSize(narrow ? 7.8 : 8.5);
    const maxW = Math.max(36, textRight - (x + 9));
    fitLine(card.name, card.name.full, maxW);
    fitLine(card.meta, card.meta.full, maxW);
    fitZone(card.zone, x + w / 2, y + h / 2, w, h);
  }

  placeTrend(row, left, y, w, narrow) {
    const item = row.item;
    const vis = Boolean(item);
    this.show(row.parts, vis);
    row.zone.input.enabled = vis;
    if (!vis) {
      row.rect = null;
      return;
    }
    const rowH = TREND_H;
    const cy = y + rowH / 2;
    row.rect = { left, top: y, width: w, height: rowH, radius: 13 };
    const g = row.gfx;
    g.clear();
    glass(g, left, y, w, rowH, 13, {
      tint: PAL.glass,
      alpha: 0.78,
      edge: PAL.glassEdge,
      edgeAlpha: 0.2,
      lift: false,
      sheen: false
    });

    const right = left + w - 10;
    row.rank.setPosition(right, cy);
    const tileS = 34;
    const tileX = right - 16 - tileS;
    tileArt(g, tileX, cy - tileS / 2, tileS, item.tint, 9);

    const textRight = tileX - 9;
    row.title.full = item.title;
    row.title.setPosition(textRight, cy - 8);
    row.title.setFontSize(narrow ? 10.5 : 11.5);
    row.meta.full = item.artistName;
    row.meta.setPosition(textRight, cy + 9);
    row.meta.setFontSize(narrow ? 8.2 : 9);
    const amount = item.week > 0 ? item.week : item.streams;
    row.stat.full = `${faShort(amount)} ${this.app.unitName}`;
    row.stat.setPosition(left + 12, cy);
    row.stat.setFontSize(narrow ? 8 : 9);
    const maxW = Math.max(50, textRight - (left + 12 + row.stat.width + 10));
    fitLine(row.title, row.title.full, maxW);
    fitLine(row.meta, row.meta.full, maxW);
    fitZone(row.zone, left + w / 2, cy, w, rowH);
  }
}
