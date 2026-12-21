// One playlist's own page: its cover and its name, what kind of playlist it
// is, how many tracks it holds and what it has pulled, and the tracks it
// gathers — every track opening its own page and coming back here, and the
// back button returning to the platform's discovery page.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { playlistFor } from '../game/discover.js';
import { BaseScene } from './BaseScene.js';
import { Button, label, shift } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { tileArt } from '../ui/appkit.js';
import { playlistCover } from '../ui/discoverart.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import {
  beginLoad,
  createEmptyState,
  createErrorRow,
  createHoverLayer,
  fitLine
} from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';

const ROWS = 12;
const ROW_H = 50;
const ROW_GAP = 6;
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];

export class PlaylistScene extends BaseScene {
  constructor() {
    super('Playlist');
  }

  create(data) {
    this.playlistId = typeof data?.id === 'string' ? data.id : null;
    const wanted = platformById(data?.app);
    this.app = wanted && wanted.kind !== 'social' ? wanted : platformById('spotify');
    this.accent = `#${shift(this.app.color, 0.2).toString(16).padStart(6, '0')}`;
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.missing = false;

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

    // A playlist opened for one that is not there answers with a clear error
    // row and its back button rather than dropping the player out.
    this.info = playlistFor(game, this.app.id, this.playlistId);
    if (!this.info) {
      this.missing = true;
      this.errorRow = createErrorRow(this, { action: 'بازگشت', onAction: () => this.backPress() });
      this.errorRow.set('این پلی‌لیست پیدا نشد.', 'ممکن است عوض شده باشد؛ برگرد و از کشف یکی دیگه انتخاب کن.');
      this.applyView(this.scale.gameSize);
      return;
    }

    // The page: one scrollable column of the playlist's own glass.
    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };

    // The banner: the playlist's cover on one side and what it is on the other.
    this.bannerGfx = add(this.add.graphics());
    this.coverIcon = add(this.add.image(0, 0, 'icon-disc').setTint(0xffffff));
    this.kindLbl = add(label(this, 0, 0, '', 9.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.nameLbl = add(label(this, 0, 0, '', 18, PAL.ink, '800').setOrigin(1, 0.5));
    this.noteLbl = add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5));
    this.statsLbl = add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5));
    this.kindLbl.full = '';
    this.nameLbl.full = '';
    this.noteLbl.full = '';
    this.statsLbl.full = '';

    // The tracks, each one opening its own page.
    this.tracksTitle = add(label(this, 0, 0, 'ترک‌های پلی‌لیست', 12.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.rows = [];
    for (let i = 0; i < ROWS; i += 1) {
      const row = {
        gfx: this.add.graphics(),
        rank: label(this, 0, 0, '', 10.5, PAL.inkFaint, '700').setOrigin(1, 0.5),
        title: label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        stat: label(this, 0, 0, '', 9, PAL.inkDim, '600').setOrigin(0, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }),
        item: null,
        rect: null,
        tint: this.app.color
      };
      row.title.full = '';
      row.meta.full = '';
      row.stat.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.openTrack(row.item);
      });
      this.content.add([row.gfx, row.rank, row.title, row.meta, row.stat, row.zone]);
      row.parts = [row.gfx, row.rank, row.title, row.meta, row.stat];
      this.rows.push(row);
    }

    this.empty = createEmptyState(this, { icon: 'list-music', color: this.app.color });
    this.empty.set('این پلی‌لیست هنوز ترکی نداره.', 'وقتی ترکی که بهش می‌خوره منتشر شه، اینجا میاد.');

    this.hover = createHoverLayer(this);
    this.rows.forEach((row) => {
      this.hover.attach(
        row.zone,
        () => (row.rect ? { ...row.rect, top: row.rect.top + this.content.y } : null),
        () => row.item?.tint ?? this.app.color
      );
    });

    this.scrollPage = new ScrollPage(this, {
      key: () => `Playlist|${this.playlistId}|${this.app.id}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'page',
      ms: 420,
      reveal: () => fadeIn(this, [this.content], { duration: 320 })
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    KEYS.forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => {
        if (!this.tapOk()) return;
        const row = this.rows[i];
        if (row?.item) this.openTrack(row.item);
      });
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Discover', { app: this.app.id });
  }

  openTrack(item) {
    if (this.leaving || !item || item.trackId === null || item.trackId === undefined) return;
    this.leaving = true;
    feel('pick');
    click(0.8);
    const data = {
      id: item.trackId,
      back: 'Playlist',
      playlistId: this.playlistId,
      app: this.app.id
    };
    if (item.rivalId) data.rivalId = item.rivalId;
    this.scene.start('Track', data);
  }

  refresh() {
    this.info = playlistFor(game, this.app.id, this.playlistId) ?? this.info;
    const playlist = this.info;
    if (!playlist) return;
    this.hud.refresh();
    this.appIcon.setTexture(`icon-${this.app.icon}`).setTint(this.app.color);
    this.appName.setText(this.app.name);

    this.kindLbl.full = `پلی‌لیست ${playlist.kindName}`;
    this.kindLbl.setText(this.kindLbl.full);
    this.kindLbl.setColor(this.accent);
    this.nameLbl.full = playlist.name;
    this.nameLbl.setText(playlist.name);
    this.noteLbl.full = playlist.note ?? '';
    this.noteLbl.setText(this.noteLbl.full);
    this.statsLbl.full = `${fa(playlist.count)} ترک · ${faShort(playlist.streams)} ${this.app.unitName}`;
    this.statsLbl.setText(this.statsLbl.full);

    this.rows.forEach((row, i) => {
      const item = playlist.tracks[i] ?? null;
      row.item = item;
      if (!item) return;
      row.tint = item.tint;
      row.rank.setText(fa(i + 1));
      row.title.full = item.title;
      row.title.setText(item.title);
      row.meta.full = item.artistName;
      row.meta.setText(item.artistName);
      row.stat.full = `${faShort(item.streams)} ${this.app.unitName}`;
      row.stat.setText(row.stat.full);
    });
    this.empty.setVisible(playlist.tracks.length === 0);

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

    const headY = c.top + 16;
    this.back.setPosition(c.left + 19, headY);
    this.appName.setFontSize(narrow ? 14 : 16);
    this.appName.setPosition(c.right - 30, headY);
    this.appIcon.setDisplaySize(18, 18).setPosition(c.right - 12, headY);

    if (this.missing) {
      const errorTop = Math.round((c.top + 46 + c.top + c.height - 6) / 2) - 34;
      this.errorRow.place(c.left, errorTop, w, 68);
      return;
    }
    const playlist = this.info;
    if (!playlist) return;

    const top = c.top + 46;
    const bottom = c.top + c.height - 6;
    const avail = Math.max(80, bottom - top);

    let y = 0;

    // ---- the banner: the playlist's colour, the cover on its right.
    const bannerH = short ? 92 : 104;
    const coverS = bannerH - 20;
    const coverX = c.right - 10 - coverS;
    const coverY = y + 10;
    const g = this.bannerGfx;
    g.clear();
    glass(g, c.left, y, w, bannerH, 18, {
      tint: PAL.glass,
      alpha: 0.9,
      edge: playlist.color,
      edgeAlpha: 0.45,
      glow: playlist.color,
      glowAlpha: 0.14,
      lift: false
    });
    g.fillStyle(playlist.color, 0.18);
    g.fillRoundedRect(c.left + 1, y + 1, w - 2, bannerH * 0.55, 17);
    playlistCover(g, coverX, coverY, coverS, playlist.color, playlist.art.style);
    this.coverIcon
      .setTexture(`icon-${playlist.art.icon}`)
      .setPosition(coverX + coverS / 2, coverY + coverS / 2)
      .setDisplaySize(coverS * 0.4, coverS * 0.4);

    const textRight = coverX - 12;
    const maxW = Math.max(60, textRight - (c.left + 14));
    this.kindLbl.setPosition(textRight, y + (short ? 17 : 20));
    this.kindLbl.setFontSize(narrow ? 8.5 : 9.5);
    fitLine(this.kindLbl, this.kindLbl.full, maxW);
    this.nameLbl.setPosition(textRight, y + (short ? 38 : 43));
    this.nameLbl.setFontSize(narrow ? 14 : 18);
    fitLine(this.nameLbl, this.nameLbl.full, maxW);
    this.noteLbl.setPosition(textRight, y + (short ? 58 : 65));
    this.noteLbl.setFontSize(narrow ? 8.5 : 9.5);
    fitLine(this.noteLbl, this.noteLbl.full, maxW);
    this.noteLbl.setVisible(Boolean(this.noteLbl.full));
    this.statsLbl.setColor(this.accent);
    this.statsLbl.setPosition(textRight, y + (short ? 76 : 85));
    this.statsLbl.setFontSize(narrow ? 8.2 : 9);
    fitLine(this.statsLbl, this.statsLbl.full, maxW);
    y += bannerH + 16;

    // ---- the tracks.
    this.tracksTitle.setPosition(c.right, y + 8);
    this.tracksTitle.setFontSize(narrow ? 11.5 : 12.5);
    const listTop = y + 24;
    const count = Math.min(this.rows.length, playlist.tracks.length);
    this.hover.clear();
    this.rows.forEach((row, i) => {
      const item = i < count ? playlist.tracks[i] : null;
      row.item = item;
      const vis = Boolean(item);
      for (const part of row.parts) part?.setVisible(vis);
      row.zone.input.enabled = vis;
      if (!vis) {
        row.rect = null;
        return;
      }
      this.placeRow(row, c.left, listTop + i * (ROW_H + ROW_GAP), w, ROW_H, narrow);
    });
    const total = count > 0 ? listTop + count * (ROW_H + ROW_GAP) - ROW_GAP : listTop + 30;

    if (this.skeleton) this.skeleton.place({ left: c.left, right: c.right, top, bottom }, { kind: 'page' });
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;
    this.scrollPage.configure({ top: this.contentTop, bottom, contentHeight: total, active: true });
    this.content.y = this.contentTop - this.scrollPage.core.offset;

    this.empty.setVisible(count === 0);
    if (count === 0) this.empty.place(cx, Math.min(bottom - 60, this.contentTop + listTop + 70), w - 44);
  }

  placeRow(row, left, y, w, rowH, narrow) {
    const item = row.item;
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
    row.stat.full = `${faShort(item.streams)} ${this.app.unitName}`;
    row.stat.setPosition(left + 12, cy);
    row.stat.setFontSize(narrow ? 8 : 9);
    const maxW = Math.max(50, textRight - (left + 12 + row.stat.width + 10));
    fitLine(row.title, row.title.full, maxW);
    fitLine(row.meta, row.meta.full, maxW);
    fitZone(row.zone, left + w / 2, cy, w, rowH);
  }
}
