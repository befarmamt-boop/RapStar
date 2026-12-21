// The Studio tab: the artist's whole recorded work in one dark-glass room.
// Two big sections sit at the top — Releases, every release the artist has
// put out, and Songs, the archive of tracks saved and not out yet. Each is
// a card list of its own, and under both sits Top 10 Tracks: the artist's
// ten most streamed tracks, ranked on what they actually did. A release or
// a track opens when its card is picked.

import { PAL } from '../game/palette.js';
import { genreById } from '../game/data.js';
import { releaseType } from '../game/releases.js';
import { faDateShort } from '../game/calendar.js';
import { stageById, trackGenre } from '../game/engine/performance.js';
import { trackColor } from '../game/appdata.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { createCover } from '../ui/cover.js';
import { tileArt } from '../ui/appkit.js';
import {
  fa,
  faShort,
  qualityHex,
  songStatusColor,
  songStatusHex,
  songStatusWord
} from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { fitZone } from '../ui/zone.js';
import { glass } from '../ui/glass.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createHoverLayer, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const REL_ROWS = 12;
const SONG_ROWS = 12;
const TOP_N = 10;
const TAB_KEYS = ['ONE', 'TWO'];
const TABS = [
  { id: 'releases', name: 'Releases' },
  { id: 'songs', name: 'Songs' }
];

// The section the Studio was last left on, while the game stays open.
let lastTab = null;

export class StudioScene extends BaseScene {
  constructor() {
    super('Studio');
  }

  create(data) {
    this.mountChrome({ nav: 'Studio' });
    this.mounted = true;
    this.leaving = false;

    const releases = this.releases();
    const songs = this.songs();
    const picked = data?.tab === 'songs' || data?.tab === 'releases' ? data.tab : null;
    // The start data steers this open only: once it has been read, it is
    // cleared so a later plain open is not pulled back to the same tab.
    if (this.sys?.settings) this.sys.settings.data = {};
    let tab = picked ?? lastTab;
    if (!tab) tab = releases.length > 0 ? 'releases' : 'songs';
    // An open Studio lands on the section that has something in it; a tab
    // that was asked for by name stays where it was asked to go.
    if (!picked) {
      if (tab === 'releases' && releases.length === 0) tab = 'songs';
      if (tab === 'songs' && songs.length === 0 && releases.length > 0) tab = 'releases';
    }
    this.tab = tab;
    lastTab = tab;
    this.releasesData = [];
    this.songsData = [];
    this.topData = [];

    // The room's own chrome: who the screen belongs to and the three quiet
    // doors to the rest of the studio's tools.
    this.menu = new Button(this, {
      icon: 'house',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backToMenu()
    });
    this.chartsBtn = new Button(this, {
      icon: 'trending-up',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.openCharts()
    });
    this.tourBtn = new Button(this, {
      icon: 'ticket',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.openTour()
    });
    this.merchBtn = new Button(this, {
      icon: 'shirt',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.openMerch()
    });
    this.awardsBtn = new Button(this, {
      icon: 'trophy',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.openAwards()
    });
    // A gold dot on the trophy while a ceremony is waiting to be opened.
    this.awardsDot = this.add.graphics();
    this.heading = label(this, 0, 0, 'استودیو', 20, PAL.ink, '700').setOrigin(1, 0.5);

    // The two big sections at the top: Releases on the right, Songs beside it.
    this.tabs = TABS.map((def) => {
      const tabDef = {
        def,
        gfx: this.add.graphics(),
        text: label(this, 0, 0, def.name, 14, PAL.ink, '700').setOrigin(0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      };
      tabDef.zone.setInteractive({ useHandCursor: true });
      tabDef.zone.on('pointerup', () => {
        if (this.tapOk()) this.setTab(def.id);
      });
      return tabDef;
    });

    this.caption = label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(1, 0.5);

    // The actions of the section that is open: a new release or the release
    // library on Releases, a new track on Songs.
    this.newRelease = new Button(this, {
      text: 'انتشار جدید',
      icon: 'plus',
      style: 'primary',
      size: 10,
      height: 32,
      radius: 16,
      onPress: () => this.openReleaseManage()
    });
    this.libraryBtn = new Button(this, {
      text: 'کتابخانه',
      icon: 'library',
      style: 'ghost',
      size: 10,
      height: 32,
      radius: 16,
      onPress: () => this.openLibrary()
    });
    this.newTrack = new Button(this, {
      text: 'ترک جدید',
      icon: 'mic',
      style: 'primary',
      size: 10.5,
      height: 32,
      radius: 16,
      onPress: () => this.newTrackPress()
    });

    // ---- Releases: one card for every release, oldest first.
    this.relRows = [];
    for (let i = 0; i < REL_ROWS; i += 1) {
      const row = {
        gfx: this.add.graphics(),
        cover: createCover(this, `studio-rel-${i}`, 132),
        photo: this.add.image(0, 0, `studio-rel-${i}`),
        title: label(this, 0, 0, '', 13, PAL.ink, '700').setOrigin(1, 0.5),
        sub: label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5),
        stats: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        state: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5),
        project: null,
        kindTint: PAL.stroke
      };
      row.title.full = '';
      row.sub.full = '';
      row.stats.full = '';
      row.state.full = '';
      row.zone.setInteractive({ useHandCursor: true });
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.openRelease(row);
      });
      this.relRows.push(row);
    }
    this.relList = new VirtualList(this, {
      pool: this.relRows,
      rowH: 80,
      gap: 8,
      chunk: 8,
      key: () => 'Studio|releases',
      parts: (row) => [row.gfx, row.photo, row.title, row.sub, row.stats, row.state, row.zone],
      bind: (row, project) => this.bindRelease(row, project),
      layoutRow: (row, left, y, w, rowH) => this.layoutRelease(row, left, y, w, rowH)
    });

    // ---- Songs: the archive of unreleased tracks, newest first.
    this.songRows = [];
    for (let i = 0; i < SONG_ROWS; i += 1) {
      const row = {
        gfx: this.add.graphics(),
        title: label(this, 0, 0, '', 13, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        status: label(this, 0, 0, '', 9.5, PAL.ink, '700').setOrigin(1, 0.5),
        quality: label(this, 0, 0, '', 9.5, PAL.inkDim, '700').setOrigin(1, 0.5),
        credits: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5),
        track: null,
        color: PAL.violet,
        statusTint: PAL.glassEdge
      };
      row.title.full = '';
      row.meta.full = '';
      row.status.full = '';
      row.quality.full = '';
      row.credits.full = '';
      row.zone.setInteractive({ useHandCursor: true });
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.openTrack(row.track);
      });
      this.songRows.push(row);
    }
    this.songList = new VirtualList(this, {
      pool: this.songRows,
      rowH: 88,
      gap: 8,
      chunk: 8,
      key: () => 'Studio|songs',
      parts: (row) => [row.gfx, row.title, row.meta, row.status, row.quality, row.credits, row.zone],
      bind: (row, track) => this.bindSong(row, track),
      layoutRow: (row, left, y, w, rowH) => this.layoutSong(row, left, y, w, rowH)
    });

    this.relEmpty = createEmptyState(this, { icon: 'library-big' });
    this.relEmpty.set('هنوز انتشار نداری.', 'با «انتشار جدید» از ترک‌های آماده سینگل یا آلبوم بساز.');
    this.songEmpty = createEmptyState(this, { icon: 'folder-open' });
    this.songEmpty.set('هنوز ترکی نساختی.', 'با «ترک جدید» اولین ترکت رو بساز.');

    // ---- Top 10 Tracks: the artist's ten most streamed tracks, at the foot.
    this.topCaption = label(this, 0, 0, 'Top 10 Tracks', 11, PAL.ink, '700').setOrigin(1, 0.5);
    this.topNote = label(this, 0, 0, 'بر اساس عملکرد واقعی', 9, PAL.inkFaint, '600').setOrigin(0, 0.5);

    this.topRows = [];
    for (let i = 0; i < TOP_N; i += 1) {
      const row = {
        gfx: this.add.graphics(),
        rank: label(this, 0, 0, '', 9, PAL.ink, '800').setOrigin(0.5),
        title: label(this, 0, 0, '', 9.5, PAL.ink, '600').setOrigin(0.5, 0),
        streams: label(this, 0, 0, '', 8.5, PAL.inkDim, '600').setOrigin(0.5, 0),
        status: label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0.5, 0),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5),
        track: null,
        color: PAL.violet
      };
      row.title.full = '';
      row.zone.setInteractive({ useHandCursor: true });
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.openTrack(row.track);
      });
      this.topRows.push(row);
    }
    this.topList = new VirtualList(this, {
      pool: this.topRows,
      axis: 'x',
      priority: 2,
      rowH: 70,
      gap: 12,
      chunk: 10,
      key: () => 'Studio|top10',
      parts: (row) => [row.gfx, row.rank, row.title, row.streams, row.status, row.zone],
      bind: (row, track, index) => this.bindTop(row, track, index),
      layoutRow: (row, x, y, itemW, span) => this.layoutTop(row, x, y, itemW, span)
    });
    // The strip is raised with the rest of the chrome, above the card list's
    // own bottom shade; its edge shades sit over it so covers clip at the
    // screen's sides rather than spilling over the header or the bottom bar.
    this.topList.core.excludeParts = () => [];
    this.topList.core.scrim.setDepth(1050);

    this.topEmpty = createEmptyState(this, { icon: 'list-music' });
    this.topEmpty.set('هنوز ترک منتشرشده‌ای نداری.', 'اولین ترکت رو منتشر کن تا اینجا رتبه‌بندی شه.');

    // The hover light for every card and cover on the screen, and the
    // loading skeleton the room opens on.
    this.hover = createHoverLayer(this);
    this.relRows.forEach((row) =>
      this.hover.attach(row.zone, () => row.rect, () => row.kindTint || PAL.violetHi)
    );
    this.songRows.forEach((row) =>
      this.hover.attach(row.zone, () => row.rect, () => row.statusTint || PAL.violetHi)
    );
    this.topRows.forEach((row) =>
      this.hover.attach(row.zone, () => row.rect, () => row.color || PAL.violetHi)
    );

    beginLoad(this, {
      kind: 'rows',
      rowH: 80,
      ms: 420,
      reveal: () => {
        const shown =
          this.tab === 'releases'
            ? revealParts(this.relRows, (row) => this.relList.rowParts(row))
            : revealParts(this.songRows, (row) => this.songList.rowParts(row));
        const btn = (b) => [b.gfx, b.text, b.icon, b.zone].filter(Boolean);
        fadeIn(
          this,
          [
            this.caption,
            ...btn(this.newRelease),
            ...btn(this.libraryBtn),
            ...btn(this.newTrack),
            this.relEmpty.container,
            this.songEmpty.container,
            this.topEmpty.container,
            ...shown,
            ...revealParts(this.topRows, (row) => this.topList.rowParts(row))
          ],
          { duration: 300, gap: 14 }
        );
      }
    });

    this.input.keyboard.on('keydown-ESC', () => this.backToMenu());
    this.input.keyboard.on('keydown-N', () => this.newTrackPress());
    this.input.keyboard.on('keydown-M', () => this.openReleaseManage());
    this.input.keyboard.on('keydown-A', () => this.openLibrary());
    this.input.keyboard.on('keydown-C', () => this.openCharts());
    this.input.keyboard.on('keydown-T', () => this.openTour());
    this.input.keyboard.on('keydown-B', () => this.openMerch());
    this.input.keyboard.on('keydown-G', () => this.openAwards());
    TAB_KEYS.forEach((key, i) => {
      if (!TABS[i]) return;
      this.input.keyboard.on(`keydown-${key}`, () => this.setTab(TABS[i].id));
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
    this.intro();
  }

  /// Every release the artist has put out, from the first to the last.
  releases() {
    return game.albums
      .filter((p) => p.state === 'released')
      .sort((a, b) => (a.releasedDay ?? 0) - (b.releasedDay ?? 0) || a.id - b.id);
  }

  /// The tracks saved in Songs and not out yet, newest on top.
  songs() {
    return game.tracks.filter((t) => t.state === 'ready');
  }

  /// The ten most streamed released tracks: ranked on what they actually
  /// gathered, never on their quality or on when they came out.
  topTracks() {
    return game.tracks
      .filter((t) => t.state !== 'ready')
      .slice()
      .sort((a, b) => (Number(b.streams) || 0) - (Number(a.streams) || 0) || a.id - b.id)
      .slice(0, TOP_N);
  }

  /// How a release is doing: where it stands on the albums chart this week,
  /// where it landed on its release day, or that it never charted. The
  /// number is the real chart's, never a fixed label.
  releaseStatus(project) {
    const charts = game.charts;
    const fresh = charts && charts.day === game.day ? charts : null;
    const entry = (fresh?.albums ?? []).find((e) => e.key === `project:${project.id}`) ?? null;
    if (entry) {
      let move = '';
      if (!fresh.first) {
        if (entry.move === null || entry.move === undefined) move = ' · جدید';
        else if (entry.move > 0) move = ` · ▲${fa(entry.move)}`;
        else if (entry.move < 0) move = ` · ▼${fa(-entry.move)}`;
      }
      return { text: `در چارت · رتبه ${fa(entry.rank)}${move}`, color: '#4fdc8b' };
    }
    if (project.chart && project.releasedDay === game.day) {
      return { text: `رتبه ${fa(project.chart)} در چارت · امروز`, color: '#4fdc8b' };
    }
    if (project.chart) {
      return { text: `خارج از چارت · رتبه ${fa(project.chart)} در روز انتشار`, color: '#ffc94a' };
    }
    return { text: 'وارد چارت نشد', color: PAL.inkFaint };
  }

  intro() {
    fadeIn(this, [this.heading], { duration: 260, rise: 6 });
    fadeIn(this, this.tabs.map((tab) => tab.text), { duration: 280, gap: 40, start: 60, rise: 6 });
  }

  backToMenu() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Title');
  }

  openCharts() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Charts');
  }

  openTour() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Tour');
  }

  openMerch() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Merch');
  }

  openAwards() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Awards');
  }

  openLibrary() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Releases');
  }

  /// Release Management: the independent stage the tracks saved as ready
  /// for release are put together in, back to the Studio afterwards.
  openReleaseManage() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('ReleaseManage', { from: 'Studio' });
  }

  newTrackPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    game.newDraft();
    this.scene.start('TrackSetup');
  }

  openRelease(row) {
    if (this.leaving) return;
    const project = row?.project;
    if (!project) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Project', { id: project.id, from: 'Studio' });
  }

  openTrack(track) {
    if (this.leaving || !track) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Track', { id: track.id });
  }

  setTab(id) {
    if (this.leaving || this.tab === id) return;
    if (id !== 'releases' && id !== 'songs') return;
    this.tab = id;
    lastTab = id;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  refresh() {
    this.hud.refresh();

    const releases = this.releases();
    const songs = this.songs();
    const top = this.topTracks();
    this.releasesData = releases;
    this.songsData = songs;
    this.topData = top;

    this.caption.setText(
      this.tab === 'releases' ? `Releases · ${fa(releases.length)}` : `Songs · ${fa(songs.length)}`
    );

    this.newRelease.setVisible(this.tab === 'releases');
    this.libraryBtn.setVisible(this.tab === 'releases');
    this.newTrack.setVisible(this.tab === 'songs');

    this.relEmpty.setVisible(this.tab === 'releases' && releases.length === 0);
    this.songEmpty.setVisible(this.tab === 'songs' && songs.length === 0);
    this.topEmpty.setVisible(top.length === 0);

    this.relList.setItems(releases);
    this.songList.setItems(songs);
    this.topList.setItems(top);

    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    const w = c.right - c.left;
    const bottom = c.top + c.height;
    const short = view.height < 640;
    const narrow = view.width < 340;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);
    this.nav.layout(view);

    // Header: the menu and the studio's tools on the left, the title on the
    // right.
    const headY = c.top + 17;
    this.menu.setPosition(c.left + 19, headY);
    this.chartsBtn.setPosition(c.left + 63, headY);
    this.tourBtn.setPosition(c.left + 107, headY);
    this.merchBtn.setPosition(c.left + 151, headY);
    this.awardsBtn.setPosition(c.left + 195, headY);
    this.heading.setPosition(c.right, headY);
    this.heading.setFontSize(narrow ? 18 : 20);

    // The gold dot on the trophy while a ceremony is still unopened.
    this.awardsDot.clear();
    if (game.unseenAwards) {
      const dx = c.left + 195 + 13;
      const dy = headY - 11;
      this.awardsDot.fillStyle(PAL.bg, 1);
      this.awardsDot.fillCircle(dx, dy, 5.5);
      this.awardsDot.fillStyle(PAL.gold, 1);
      this.awardsDot.fillCircle(dx, dy, 4);
    }

    // The two big sections at the top.
    const tabGap = 8;
    const tabH = short ? 36 : 42;
    const tabsTop = c.top + 38;
    const tabY = tabsTop + tabH / 2;
    const tabW = (w - tabGap) / 2;
    this.tabs.forEach((tab, i) => {
      const x = c.right - tabW / 2 - i * (tabW + tabGap);
      const active = tab.def.id === this.tab;
      const radius = Math.min(16, tabH / 2);

      tab.x = x;
      tab.y = tabY;
      tab.w = tabW;
      tab.h = tabH;
      tab.gfx.setPosition(x, tabY);
      tab.gfx.clear();
      if (active) {
        glass(tab.gfx, -tabW / 2, -tabH / 2, tabW, tabH, radius, {
          tint: PAL.face,
          alpha: 0.94,
          edge: PAL.glassHi,
          edgeAlpha: 0.5,
          lift: true,
          sheen: true
        });
        tab.text.setColor('#0a0a0c');
      } else {
        glass(tab.gfx, -tabW / 2, -tabH / 2, tabW, tabH, radius, {
          tint: PAL.glass,
          alpha: 0.6,
          edge: PAL.glassEdge,
          edgeAlpha: 0.28,
          lift: false,
          sheen: false
        });
        tab.text.setColor(PAL.inkDim);
      }
      tab.text.setPosition(x, tabY);
      tab.text.setFontSize(tabW < 130 ? 13 : 15);
      fitZone(tab.zone, x, tabY, tabW, tabH);
    });

    // The section row under the tabs: its name on the right, its actions on
    // the left.
    const secY = tabsTop + tabH + (short ? 16 : 20);
    const btnH = 32;
    this.caption.setPosition(c.right, secY);
    this.caption.setFontSize(narrow ? 10.5 : 11.5);

    const libW = Math.min(84, w * 0.29);
    const newRelW = Math.min(106, w * 0.36);
    const newTrackW = Math.min(122, w * 0.42);
    this.libraryBtn.setPosition(c.left + libW / 2, secY);
    this.libraryBtn.setSize(libW, btnH);
    this.libraryBtn.text.setFontSize(narrow ? 9 : 10);
    this.newRelease.setPosition(c.left + libW + 6 + newRelW / 2, secY);
    this.newRelease.setSize(newRelW, btnH);
    this.newRelease.text.setFontSize(narrow ? 9 : 10);
    this.newTrack.setPosition(c.left + newTrackW / 2, secY);
    this.newTrack.setSize(newTrackW, btnH);
    this.newTrack.text.setFontSize(narrow ? 10 : 10.5);

    // The card list fills what is left above the top-ten strip.
    const listTop = secY + (short ? 22 : 24);

    // The top ten strip pinned at the foot, its caption right above it.
    const coverS = short ? 56 : 70;
    const bandH = coverS + 58;
    const stripBottom = bottom - 2;
    const stripTop = stripBottom - bandH;
    const captionY = stripTop - 12;
    const listBottom = captionY - 14;
    this.rowsTop = listTop;
    this.rowsBottom = listBottom;

    this.topCaption.setPosition(c.right, captionY);
    this.topCaption.setFontSize(narrow ? 10 : 11);
    this.topNote.setPosition(c.left, captionY);
    this.topNote.setFontSize(narrow ? 8.5 : 9);
    this.fit(this.topNote, 'بر اساس عملکرد واقعی', Math.max(60, w * 0.5));

    const midY = (listTop + listBottom) / 2;
    this.relEmpty.place(cx, midY, w - 44);
    this.songEmpty.place(cx, midY, w - 44);
    this.topEmpty.place(cx, stripTop + bandH / 2 + 8, w - 44);
    this.hover.clear();

    if (this.skeleton) {
      const rowH = this.tab === 'releases' ? (short ? 68 : 80) : short ? 76 : 88;
      this.skeleton.place({ left: c.left, right: c.right, top: listTop, bottom: listBottom }, { kind: 'rows', rowH });
    }

    const rowRelH = short ? 68 : 80;
    const rowSongH = short ? 76 : 88;
    this.relList.configure({
      top: listTop,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH: rowRelH,
      gap: 8,
      active: this.tab === 'releases'
    });
    this.songList.configure({
      top: listTop,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH: rowSongH,
      gap: 8,
      active: this.tab === 'songs'
    });
    this.topList.configure({
      top: stripTop,
      bottom: stripBottom,
      left: c.left,
      right: c.right,
      rowH: coverS,
      gap: 12,
      active: (this.topData ?? []).length > 0
    });
  }

  bindRelease(row, project) {
    row.project = project;
    const kind = releaseType(project.type);
    const streams = Math.max(0, Number(project.stats?.streams) || 0);
    row.kindTint = kind.color;
    row.cover.show(project.cover, project.name);

    row.title.full = project.name;
    row.title.setText(row.title.full);

    row.sub.full = `${kind.name} · ${faDateShort(project.releasedDay ?? 1)}`;
    row.sub.setText(row.sub.full);
    row.sub.setColor(`#${kind.color.toString(16).padStart(6, '0')}`);

    row.stats.full = `${fa(project.trackIds.length)} ترک · ${faShort(streams)} استریم`;
    row.stats.setText(row.stats.full);

    const perf = this.releaseStatus(project);
    row.state.full = perf.text;
    row.state.setText(perf.text);
    row.state.setColor(perf.color);
  }

  layoutRelease(row, left, y, w, rowH) {
    const project = row.project;
    if (!project) {
      row.gfx.clear();
      row.photo.setVisible(false);
      return;
    }
    row.rect = { left, top: y, width: w, height: rowH, radius: 15 };
    const midY = y + rowH / 2;
    const cover = Math.min(rowH - 12, 56);
    const right = left + w - 12;
    const textMax = Math.max(40, w - cover - 38);

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 15, {
      tint: PAL.glass,
      alpha: 0.78,
      edge: row.kindTint,
      edgeAlpha: 0.3,
      lift: false
    });

    row.photo.setVisible(true);
    row.photo.setDisplaySize(cover, cover);
    row.photo.setPosition(left + 8 + cover / 2, midY);

    row.title.setPosition(right, y + rowH * 0.2);
    row.sub.setPosition(right, y + rowH * 0.42);
    row.stats.setPosition(right, y + rowH * 0.63);
    row.state.setPosition(right, y + rowH * 0.84);
    row.title.setFontSize(rowH < 74 ? 11.5 : 13);
    row.sub.setFontSize(rowH < 74 ? 8.5 : 9.5);
    row.stats.setFontSize(rowH < 74 ? 8.5 : 9.5);
    row.state.setFontSize(rowH < 74 ? 8.5 : 9.5);

    this.fit(row.title, row.title.full ?? row.title.text, textMax);
    this.fit(row.sub, row.sub.full ?? row.sub.text, textMax);
    this.fit(row.stats, row.stats.full ?? row.stats.text, textMax);
    this.fit(row.state, row.state.full ?? row.state.text, textMax);
    fitZone(row.zone, left + w / 2, midY, w, rowH);
  }

  bindSong(row, track) {
    row.track = track;
    row.color = trackColor(game, track);
    const status = track.status ?? 'ready';
    const genre = genreById(track.genre) ?? genreById(trackGenre(track));
    const made = track.createdDay ?? track.savedDay ?? game.day;
    row.statusTint = songStatusColor(status);

    row.title.full = track.title;
    row.title.setText(row.title.full);

    row.meta.full = `${genre?.name ?? 'بدون ژانر'} · ساخت ${faDateShort(made)}`;
    row.meta.setText(row.meta.full);

    row.status.full = songStatusWord(status);
    row.status.setText(row.status.full);
    row.status.setColor(songStatusHex(status));

    row.quality.full = `کیفیت ${fa(track.quality)}`;
    row.quality.setText(row.quality.full);
    row.quality.setColor(qualityHex(track.quality));

    const names = (track.songwriterNames ?? []).filter(Boolean);
    const credits = [];
    if (names.length) credits.push(`ترانه‌سرا ${names.join('، ')}`);
    if (track.producerName) credits.push(`تهیه‌کننده ${track.producerName}`);
    if (track.featureName) credits.push(`با ${track.featureName}`);
    row.credits.full = credits.length ? credits.join(' · ') : 'اعتبارها ثبت نشده';
    row.credits.setText(row.credits.full);
  }

  layoutSong(row, left, y, w, rowH) {
    const track = row.track;
    if (!track) {
      row.gfx.clear();
      return;
    }
    row.rect = { left, top: y, width: w, height: rowH, radius: 15 };
    const midY = y + rowH / 2;
    const cover = rowH - 16;
    const right = left + w - 12;
    const textMax = Math.max(40, w - cover - 38);

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 15, {
      tint: PAL.glass,
      alpha: 0.78,
      edge: row.statusTint,
      edgeAlpha: 0.24,
      lift: false
    });

    // The track's cover tile, its rim in the colour of the production state.
    const coverX = left + 8;
    const coverY = midY - cover / 2;
    tileArt(row.gfx, coverX, coverY, cover, row.color, 14);
    row.gfx.lineStyle(1.5, row.statusTint, 0.8);
    row.gfx.strokeRoundedRect(coverX + 0.75, coverY + 0.75, cover - 1.5, cover - 1.5, 13.5);

    row.title.setPosition(right, y + rowH * 0.2);
    row.meta.setPosition(right, y + rowH * 0.41);
    row.status.setPosition(right, y + rowH * 0.62);
    row.quality.setPosition(right - row.status.width - 10, y + rowH * 0.62);
    row.credits.setPosition(right, y + rowH * 0.83);

    row.title.setFontSize(rowH < 82 ? 12 : 13);
    row.meta.setFontSize(rowH < 82 ? 8.8 : 9.5);
    row.status.setFontSize(rowH < 82 ? 8.8 : 9.5);
    row.quality.setFontSize(rowH < 82 ? 8.8 : 9.5);
    row.credits.setFontSize(rowH < 82 ? 8.3 : 9);

    this.fit(row.title, row.title.full ?? row.title.text, textMax);
    this.fit(row.meta, row.meta.full ?? row.meta.text, textMax);
    this.fit(row.credits, row.credits.full ?? row.credits.text, textMax);
    fitZone(row.zone, left + w / 2, midY, w, rowH);
  }

  bindTop(row, track, index) {
    row.track = track;
    row.color = trackColor(game, track);
    const stage = stageById(track.stage);

    row.rank.setText(fa(index + 1));
    row.title.full = track.title;
    row.title.setText(row.title.full);
    row.streams.setText(`${faShort(track.streams)} استریم`);
    row.status.setText(stage.name);
    row.status.setColor(`#${stage.color.toString(16).padStart(6, '0')}`);
  }

  layoutTop(row, x, y, itemW, span) {
    const track = row.track;
    if (!track) {
      row.gfx.clear();
      return;
    }
    const cover = itemW;
    const top = y - span / 2;
    const left = x - cover / 2;
    const maxW = cover + 12;
    row.rect = { left: left - 2, top: top - 2, width: cover + 4, height: cover + 46, radius: 16 };

    row.gfx.clear();
    tileArt(row.gfx, left, top, cover, row.color, 14);

    // The rank badge on the cover's corner.
    const bx = left + cover - 10;
    const by = top + 10;
    row.gfx.fillStyle(PAL.bg, 0.86);
    row.gfx.fillCircle(bx, by, 9.5);
    row.gfx.lineStyle(1, 0xffffff, 0.24);
    row.gfx.strokeCircle(bx, by, 9.5);
    row.rank.setPosition(bx, by);

    row.title.setPosition(x, top + cover + 5);
    row.streams.setPosition(x, top + cover + 18);
    row.status.setPosition(x, top + cover + 30);

    row.title.setFontSize(cover < 62 ? 9 : 9.5);
    row.streams.setFontSize(cover < 62 ? 8 : 8.5);
    row.status.setFontSize(cover < 62 ? 8 : 8.5);

    this.fit(row.title, row.title.full ?? row.title.text, maxW);
    this.fit(row.streams, row.streams.text, maxW);
    this.fit(row.status, row.status.text, maxW);
    fitZone(row.zone, x, top + (cover + 44) / 2, cover + 8, cover + 44);
  }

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
