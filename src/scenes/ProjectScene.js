// One release. While it is a draft this is the release builder: its cover,
// the kind it is, the platforms it was given in Release Management, the
// hype it builds with a teaser and a promotion, and the button that puts it
// out. Once it is out the page is the release's own detail page: a cover
// banner, its overall numbers — lifetime streams, this week and last week,
// the last seven days day by day, and the income — the platforms it went
// out on with each one's own figures, and the tracks it carries, each one
// opening its own page. Every number is read from the days the stream
// simulation recorded, never from a fixed label.

import { PAL } from '../game/palette.js';
import { PLATFORMS, platformById } from '../game/data.js';
import { releaseType } from '../game/releases.js';
import { faDateShort, dateFor } from '../game/calendar.js';
import { AD_COST } from '../game/engine/ads.js';
import { earningsFrom, splitStreams } from '../game/engine/revenue.js';
import { trackColor } from '../game/appdata.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { glass } from '../ui/glass.js';
import { createCover } from '../ui/cover.js';
import { tileArt } from '../ui/appkit.js';
import { fa, faShort, faTime } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import {
  beginLoad,
  createEmptyState,
  createErrorRow,
  createHoverLayer
} from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';

const DAYS = 7;
const PLAT_ROWS = 10;
const STAT_KEYS = ['کل استریم‌ها', 'این هفته', 'هفته‌ی قبل', 'درآمد'];

// ---- what the simulation recorded, added back up for the release ----

function dayRecord(track, day) {
  for (const entry of track.days ?? []) {
    if ((Number(entry?.day) || 0) === day) return entry;
  }
  return null;
}

/// One track's streams over a window of days: `age` counts back from today.
function windowStreams(track, day, from, to) {
  let streams = 0;
  for (const entry of track.days ?? []) {
    const age = day - (Number(entry?.day) || 0);
    if (age < from || age >= to) continue;
    streams += Math.max(0, Number(entry?.streams) || 0);
  }
  return streams;
}

function releaseWindowStreams(tracks, day, from, to) {
  return tracks.reduce((sum, track) => sum + windowStreams(track, day, from, to), 0);
}

function releaseDayStreams(tracks, day) {
  let streams = 0;
  for (const track of tracks) {
    const entry = dayRecord(track, day);
    if (entry) streams += Math.max(0, Number(entry.streams) || 0);
  }
  return streams;
}

// A day from before platforms were kept with the record: what it did on
// each platform is read back with the same split the day itself runs, from
// the record it kept.
function legacyPlatforms(state, track, entry) {
  const out = {};
  const on = (track.platforms ?? []).map(platformById).filter(Boolean);
  if (!on.length) return out;
  const day = Math.max(0, Math.round(Number(entry?.day) || 0));
  const streams = Math.max(0, Number(entry?.streams) || 0);
  const saves = Math.max(0, Number(entry?.saves) || 0);
  const shares = Math.max(0, Number(entry?.shares) || 0);
  const complete = Math.max(0, Number(entry?.complete) || 0);

  const playsOn = on.filter((p) => p.kind === 'stream' || p.kind === 'video');
  const units = splitStreams(streams, playsOn);
  for (const platform of on) {
    if (platform.kind === 'social') {
      units[platform.id] = Math.max(
        0,
        Math.round(
          shares * platform.reach +
            saves * platform.reach * 0.5 +
            streams * platform.reach * 0.03
        )
      );
    } else if (platform.kind === 'store') {
      units[platform.id] = Math.max(
        0,
        Math.round(streams * 0.004 + saves * 0.12 + complete * 0.006)
      );
    }
  }

  const monetized = new Set(on.filter((p) => state.isMonetized?.(p.id)).map((p) => p.id));
  const engagement = Math.max(
    0,
    Math.min(
      1.4,
      ((saves + shares + (Number(entry?.follows) || 0) * 2) / Math.max(1, streams)) * 4
    )
  );
  const { byPlatform } = earningsFrom(units, {
    day,
    monetized,
    featureId: track.featureId,
    engagement
  });
  for (const platform of on) {
    out[platform.id] = {
      units: Math.max(0, Math.round(Number(units[platform.id]) || 0)),
      earnings: Math.max(0, Math.round(Number(byPlatform[platform.id]?.earnings) || 0))
    };
  }
  return out;
}

/// What the release did on each platform it went out on: every track's days
/// are added up, each platform keeping its own units and its own earnings.
function platformBreakdown(state, tracks) {
  const totals = new Map();
  const active = new Set();
  for (const track of tracks) {
    for (const id of track.platforms ?? []) {
      if (platformById(id)) active.add(id);
    }
    for (const entry of track.days ?? []) {
      const stored =
        entry?.platforms && typeof entry.platforms === 'object' ? entry.platforms : null;
      const parts = stored && Object.keys(stored).length ? stored : legacyPlatforms(state, track, entry);
      for (const [id, part] of Object.entries(parts)) {
        if (!platformById(id) || !part) continue;
        const row = totals.get(id) ?? { id, units: 0, earnings: 0 };
        row.units += Math.max(0, Number(part.units) || 0);
        row.earnings += Math.max(0, Number(part.earnings) || 0);
        totals.set(id, row);
      }
    }
  }

  // The platforms the release actually went out on; a save from before
  // tracks kept their platforms falls back to what the days kept.
  const ids = active.size ? active : new Set(totals.keys());
  return PLATFORMS.filter((p) => ids.has(p.id)).map((platform) => ({
    platform,
    units: totals.get(platform.id)?.units ?? 0,
    earnings: totals.get(platform.id)?.earnings ?? 0
  }));
}

export class ProjectScene extends BaseScene {
  constructor() {
    super('Project');
  }

  create(data) {
    this.id = data?.id ?? null;
    this.from = data?.from === 'Studio' ? 'Studio' : 'Releases';
    // A release opened from an artist page comes back to that page.
    this.backArtist =
      data?.back === 'Artist'
        ? {
            id: typeof data?.artistId === 'string' ? data.artistId : null,
            app: data?.app ?? null,
            from: data?.from ?? 'Social',
            tab: data?.tab ?? null
          }
        : null;
    const project = this.id === null ? null : game.projectById(this.id);
    if (!project) {
      // A page opened for a release that is not there answers with a clear
      // error row and its back button rather than dropping the player out.
      this.missing = true;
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
      this.heading = label(this, 0, 0, 'انتشار', 15, PAL.ink, '700').setOrigin(1, 0.5);
      this.errorRow = createErrorRow(this, { action: 'بازگشت', onAction: () => this.backPress() });
      this.errorRow.set('این انتشار پیدا نشد.', 'ممکن است از کتابخانه حذف شده باشد؛ برگرد و از نو امتحان کن.');
      this.applyView(this.scale.gameSize);
      return;
    }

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

    this.heading = label(this, 0, 0, '', 15, PAL.ink, '700').setOrigin(1, 0.5);

    // ---- the draft's own page: the cover, the hype and the release.
    this.coverGfx = this.add.graphics();
    this.cover = createCover(this, 'project-cover-view', 480);
    this.photo = this.add.image(0, 0, 'project-cover-view');

    this.status = label(this, 0, 0, '', 12, PAL.gold, '700').setOrigin(0.5);
    this.info = label(this, 0, 0, '', 10.5, PAL.inkDim, '600').setOrigin(0.5);
    this.tracksLine = label(this, 0, 0, '', 9.5, PAL.inkFaint).setOrigin(0.5);

    this.hypeCaption = label(this, 0, 0, 'هایپ', 10, PAL.inkFaint, '600').setOrigin(1, 0.5);
    this.hypeValue = label(this, 0, 0, '۰٪', 11, PAL.gold, '700').setOrigin(0, 0.5);
    this.hypeGfx = this.add.graphics();

    this.tease = new Button(this, {
      text: 'تیزر',
      icon: 'film',
      style: 'ghost',
      size: 12,
      height: 40,
      onPress: () => this.push('teaser')
    });
    this.promo = new Button(this, {
      text: 'تبلیغ',
      icon: 'megaphone',
      style: 'ghost',
      size: 12,
      height: 40,
      onPress: () => this.push('promo')
    });

    this.edit = new Button(this, {
      text: 'ویرایش',
      icon: 'pencil',
      style: 'ghost',
      size: 13,
      height: 50,
      onPress: () => this.editNow()
    });
    this.release = new Button(this, {
      text: 'انتشار',
      icon: 'sparkles',
      style: 'primary',
      size: 16,
      height: 50,
      onPress: () => this.releaseNow()
    });

    // ---- the released page: one scrollable column of dark glass.
    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };

    // The cover banner: the art, the release's name and what it is, and the
    // ad campaign the release can buy.
    this.bannerGfx = add(this.add.graphics());
    this.bannerCover = createCover(this, 'project-cover-banner', 240);
    this.bannerPhoto = add(this.add.image(0, 0, 'project-cover-banner'));
    this.bannerTitle = add(label(this, 0, 0, '', 15, PAL.ink, '700').setOrigin(1, 0.5));
    this.bannerKind = add(label(this, 0, 0, '', 10.5, PAL.inkDim, '600').setOrigin(1, 0.5));
    this.bannerMeta = add(label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5));
    this.bannerTitle.full = '';
    this.bannerKind.full = '';
    this.bannerMeta.full = '';

    this.adBtn = new Button(this, {
      text: 'تبلیغ',
      icon: 'megaphone',
      style: 'ghost',
      size: 10,
      height: 30,
      radius: 15,
      onPress: () => this.adPress()
    });
    [this.adBtn.gfx, this.adBtn.text, this.adBtn.icon, this.adBtn.zone].forEach(add);

    // The stat cards: lifetime streams, this week, last week and income.
    this.statCards = STAT_KEYS.map((key) => ({
      key,
      gfx: add(this.add.graphics()),
      caption: add(label(this, 0, 0, key, 9.5, PAL.inkFaint, '600').setOrigin(0.5)),
      value: add(label(this, 0, 0, '۰', 17, PAL.ink, '700').setOrigin(0.5))
    }));

    // The daily performance: the last seven days on their own bars.
    this.dailyGfx = add(this.add.graphics());
    this.dailyTitle = add(label(this, 0, 0, 'عملکرد روزانه', 10.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.dailyNote = add(label(this, 0, 0, '۷ روز آخر', 9, PAL.inkFaint, '600').setOrigin(0, 0.5));
    this.dayBars = [];
    for (let i = 0; i < DAYS; i += 1) {
      this.dayBars.push({
        value: add(label(this, 0, 0, '', 8, PAL.inkDim, '600').setOrigin(0.5)),
        name: add(label(this, 0, 0, '', 7.5, PAL.inkFaint, '600').setOrigin(0.5))
      });
    }

    // The platforms the release went out on, each with its own figures.
    this.platTitle = add(label(this, 0, 0, 'پلتفرم‌ها', 11, PAL.ink, '700').setOrigin(1, 0.5));
    this.platRows = [];
    for (let i = 0; i < PLAT_ROWS; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        icon: add(this.add.image(0, 0, 'icon-radio').setDisplaySize(16, 16)),
        name: add(label(this, 0, 0, '', 12.5, PAL.ink, '700').setOrigin(1, 0.5)),
        figures: add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5)),
        platform: null
      };
      row.figures.full = '';
      this.platRows.push(row);
    }
    this.platEmpty = createEmptyState(this, { icon: 'radio', compact: true });
    this.platEmpty.set('این انتشار روی هیچ پلتفرمی ثبت نشده.', 'وقتی انتشار روی پلتفرمی بره، آمارش اینجا میاد.');
    add(this.platEmpty.container);

    // The tracks the release carries, each opening its own page.
    this.trackTitle = add(label(this, 0, 0, 'ترک‌ها', 11, PAL.ink, '700').setOrigin(1, 0.5));
    this.trackEmpty = createEmptyState(this, { icon: 'list-music', compact: true });
    this.trackEmpty.set('ترکی روی این انتشار نیست.', 'از «ویرایش» ترک‌های آماده رو به انتشار اضافه کن.');
    add(this.trackEmpty.container);
    this.trackRows = [];
    this.trackRowsTop = 0;

    this.scrollPage = new ScrollPage(this, {
      key: () => `Project|${this.id ?? 'new'}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    // The hover light for the tracks and the skeleton the page opens on.
    this.hover = createHoverLayer(this);
    beginLoad(this, {
      kind: 'page',
      ms: 420,
      reveal: () => {
        const live = this.project;
        if (live && live.state === 'released') {
          fadeIn(this, [this.content], { duration: 320 });
        } else {
          fadeIn(
            this,
            [
              this.coverGfx,
              this.photo,
              this.status,
              this.info,
              this.tracksLine,
              this.hypeCaption,
              this.hypeValue,
              this.hypeGfx
            ],
            { duration: 300, gap: 14 }
          );
        }
      }
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-SPACE', () => this.mainPress());
    this.input.keyboard.on('keydown-R', () => this.mainPress());
    this.input.keyboard.on('keydown-E', () => {
      const project = this.project;
      if (project && project.state === 'draft') this.editNow();
    });
    this.input.keyboard.on('keydown-A', () => {
      const project = this.project;
      if (project && project.state === 'released') this.adPress();
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  get project() {
    return this.id === null ? null : game.projectById(this.id);
  }

  mainPress() {
    const project = this.project;
    if (project && project.state === 'draft') this.releaseNow();
    else this.backPress();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    if (this.backArtist) {
      this.scene.start('Artist', this.backArtist);
      return;
    }
    this.scene.start(this.from === 'Studio' ? 'Studio' : 'Releases');
  }

  editNow() {
    if (this.leaving) return;
    const project = this.project;
    if (!project || project.state !== 'draft') return;
    this.leaving = true;
    feel('pick');
    this.scene.start('ProjectEdit', { id: project.id });
  }

  /// Buys an ad campaign for the release: its reach is shared out over the
  /// tracks on it.
  adPress() {
    if (this.leaving) return;
    const project = this.project;
    if (!project || project.state !== 'released') return;

    if (game.buyProjectAd(this.id)) {
      feel('publish');
      click(1.1);
      this.refresh();
      return;
    }
    feel('deny');
  }

  push(kind) {
    if (this.leaving) return;
    const gain = game.promoteProject(this.id, kind);
    if (!gain) {
      feel('deny');
      return;
    }
    feel(kind === 'promo' ? 'publish' : 'pick');
    click(kind === 'promo' ? 1.1 : 0.8);
    this.refresh();

    this.tweens.add({
      targets: this.hypeValue,
      scale: { from: 1.25, to: 1 },
      duration: 260,
      ease: 'Back.easeOut'
    });
  }

  releaseNow() {
    if (this.leaving) return;
    const released = game.releaseProject(this.id);
    if (!released) {
      feel('deny');
      return;
    }
    feel('publish');
    click(1.4);
    this.refresh();

    this.tweens.add({
      targets: this.heading,
      scale: { from: 1.08, to: 1 },
      duration: 320,
      ease: 'Back.easeOut'
    });
  }

  /// A track row is made as long as the release needs one: an album can
  /// hold any number of tracks, and each one is tappable on its own.
  ensureTrackRows(count) {
    while (this.trackRows.length < count) {
      const gfx = this.add.graphics();
      const title = label(this, 0, 0, '', 12.5, PAL.ink, '700').setOrigin(1, 0.5);
      const meta = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5);
      const zone = this.add.zone(0, 0, 10, 10).setOrigin(0.5);
      const row = { gfx, title, meta, zone, track: null, color: PAL.violet, name: '', stats: '' };
      zone.setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => {
        if (this.tapOk()) this.openTrack(row);
      });
      this.hover?.attach(
        zone,
        () => (row.rect ? { ...row.rect, top: row.rect.top + this.content.y } : null),
        () => row.color || PAL.violetHi
      );
      this.content.add([gfx, title, meta, zone]);
      this.trackRows.push(row);
    }
  }

  openTrack(row) {
    if (this.leaving || !row?.track) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Track', {
      id: row.track.id,
      back: 'Project',
      projectId: this.id,
      from: this.from
    });
  }

  refresh() {
    const project = this.project;
    if (!project) return;

    this.hud.refresh();
    const released = project.state === 'released';
    const tracks = game.projectTracks(project);
    const kind = releaseType(project.type);
    const secs = game.projectSeconds(project);
    const parent =
      kind.parent && project.parentId !== null ? game.projectById(project.parentId) : null;

    this.heading.setText(project.name);
    this.cover.show(project.cover, project.name);
    this.bannerCover.show(project.cover, project.name);

    this.tracksText = tracks
      .map((t) => game.trackNameWithVersion(t, project.versions[t.id] ?? 'original'))
      .join(' · ');

    // The draft's pieces step away once the release is out.
    const draftParts = [
      this.coverGfx,
      this.photo,
      this.status,
      this.info,
      this.tracksLine,
      this.hypeCaption,
      this.hypeValue,
      this.hypeGfx,
      this.tease,
      this.promo,
      this.release,
      this.edit
    ];
    if (released) {
      draftParts.forEach((part) => part.setVisible(false));
    } else {
      this.coverGfx.setVisible(true);
      this.photo.setVisible(true);
      this.status.setVisible(true);
      this.info.setVisible(true);
      this.tracksLine.setVisible(true);
      this.hypeCaption.setVisible(true);
      this.hypeValue.setVisible(true);
      this.hypeGfx.setVisible(true);
      this.tease.setVisible(true);
      this.promo.setVisible(true);
      this.release.setVisible(true);
      this.edit.setVisible(true);

      this.status.setText('پیش‌نویس');
      this.status.setColor('#ffc94a');

      const info = [kind.name];
      if (parent) info.push(`از «${parent.name}»`);
      info.push(`${fa(tracks.length)} ترک`);
      info.push(faTime(secs));
      const on = (project.platforms ?? []).map((id) => platformById(id)).filter(Boolean);
      if (on.length) info.push(`روی ${on.map((p) => p.name).join('، ')}`);
      this.info.setText(info.join(' · '));

      const teased = project.teaseDay === game.day;
      const promoted = project.promoDay === game.day;
      this.tease.setEnabled(!teased);
      this.promo.setEnabled(!promoted);
      this.tease.setText(teased ? 'تیزر · امروز' : 'تیزر');
      this.promo.setText(promoted ? 'تبلیغ · امروز' : 'تبلیغ');
      this.hypeValue.setText(`${fa(project.hype)}٪`);
    }

    if (released) {
      const bannerKind = `${kind.name} · ${faDateShort(project.releasedDay ?? 1)}`;
      this.bannerTitle.full = project.name;
      this.bannerTitle.setText(project.name);
      this.bannerKind.full = bannerKind;
      this.bannerKind.setText(bannerKind);
      this.bannerKind.setColor(`#${kind.color.toString(16).padStart(6, '0')}`);
      this.bannerMeta.full = `${fa(tracks.length)} ترک · ${faTime(secs)}`;
      this.bannerMeta.setText(this.bannerMeta.full);

      const running = tracks.some((track) => (Number(track.adLeft) || 0) > 0);
      this.adBtn.setText(running ? 'تبلیغ فعال' : `تبلیغ · ${fa(AD_COST)}`);
      this.adBtn.setEnabled(!running && game.money >= AD_COST);
    }

    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    const w = c.right - c.left;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);

    if (this.missing) {
      const errorTop = Math.round((c.top + 46 + c.top + c.height - 6) / 2) - 34;
      this.errorRow.place(c.left, errorTop, w, 68);
      return;
    }

    const project = this.project;
    if (!project) return;

    // A long name shrinks rather than run into the back button.
    const room = w - 62;
    this.heading.setFontSize(15);
    const nameW = this.heading.width;
    if (nameW > room) {
      this.heading.setFontSize(Math.max(10, Math.floor((15 * room) / nameW)));
    }

    if (project.state === 'released') this.layoutDetail(view, c, w);
    else this.layoutDraft(view, c, cx, w);
  }

  // ---- the draft: cover, hype, teaser, promotion and the release button.
  layoutDraft(view, c, cx, w) {
    const project = this.project;
    if (!project) return;
    const bottom = c.top + c.height - 12;
    const btnH = 50;
    const btnY = bottom - btnH / 2;
    const editW = Math.min(96, w * 0.32);
    this.edit.setPosition(c.left + editW / 2, btnY);
    this.edit.setSize(editW, btnH);
    this.edit.text.setFontSize(view.width < 340 ? 11 : 13);

    const relW = w - editW - 8;
    this.release.setPosition(c.left + editW + 8 + relW / 2, btnY);
    this.release.setSize(relW, btnH);
    this.release.text.setFontSize(view.width < 340 ? 14 : 16);

    const pairH = 40;
    const pairY = btnY - btnH / 2 - 12 - pairH / 2;
    const pairW = (w - 10) / 2;
    this.tease.setPosition(c.right - pairW / 2, pairY);
    this.tease.setSize(pairW, pairH);
    this.promo.setPosition(c.left + pairW / 2, pairY);
    this.promo.setSize(pairW, pairH);
    this.tease.text.setFontSize(view.width < 340 ? 10.5 : 12);
    this.promo.text.setFontSize(view.width < 340 ? 10.5 : 12);

    const barW = w - 28;
    const barY = pairY - pairH / 2 - 18;
    const pct = Math.max(0, Math.min(1, project.hype / 100));
    this.hypeGfx.clear();
    this.hypeGfx.fillStyle(PAL.panelAlt, 1);
    this.hypeGfx.fillRoundedRect(c.left + 14, barY, barW, 6, 3);
    if (pct > 0) {
      this.hypeGfx.fillStyle(PAL.gold, 1);
      this.hypeGfx.fillRoundedRect(c.left + 14, barY, Math.max(6, barW * pct), 6, 3);
    }
    this.hypeCaption.setPosition(c.right - 14, barY - 12);
    this.hypeValue.setPosition(c.left + 14, barY - 12);

    this.tracksLine.setPosition(cx, barY - 34);
    this.tracksLine.setText(this.tracksText ?? '');
    this.fitLine(this.tracksLine, w - 28);
    this.info.setPosition(cx, barY - 56);
    this.fitLine(this.info, w - 28);
    this.status.setPosition(cx, barY - 78);

    const coverTop = c.top + 42;
    const coverBottom = barY - 90;
    this.drawCover(c, cx, coverTop, coverBottom);

    // The released detail page stays away while the draft is being built.
    this.content.setVisible(false);
    this.content.y = 0;
    this.adBtn.setVisible(false);
    for (const row of this.trackRows) {
      row.gfx.setVisible(false);
      row.title.setVisible(false);
      row.meta.setVisible(false);
      row.zone.input.enabled = false;
    }
    this.scrollPage.configure({ top: 0, bottom: 0, contentHeight: 0, active: false });
  }

  // ---- the released page: banner, stats, daily chart, platforms, tracks.
  layoutDetail(view, c, w) {
    const project = this.project;
    if (!project) return;
    const tracks = game.projectTracks(project);
    const kind = releaseType(project.type);
    const short = view.height < 640;
    const narrow = view.width < 340;

    this.content.setVisible(true);
    this.adBtn.setVisible(true);

    const bottom = c.top + c.height - 6;
    const top = c.top + 46;
    const avail = Math.max(80, bottom - top);
    let y = 0;

    // The banner: the cover, the name, the kind and the day it came out,
    // and the ad campaign button under them.
    const bannerH = short ? 112 : 124;
    const cover = Math.min(bannerH - 28, 88);
    this.bannerGfx.clear();
    glass(this.bannerGfx, c.left, y, w, bannerH, 18, {
      tint: PAL.glass,
      alpha: 0.86,
      edge: kind.color,
      edgeAlpha: 0.45,
      glow: kind.color,
      glowAlpha: 0.12
    });
    this.bannerPhoto.setPosition(c.left + 12 + cover / 2, y + bannerH / 2);
    this.bannerPhoto.setDisplaySize(cover, cover);

    const textRight = c.right - 12;
    const textMax = Math.max(60, w - cover - 34);
    this.bannerTitle.setPosition(textRight, y + 22);
    this.bannerKind.setPosition(textRight, y + 40);
    this.bannerMeta.setPosition(textRight, y + 56);
    this.bannerTitle.setFontSize(narrow ? 13.5 : 15);
    this.bannerKind.setFontSize(narrow ? 9 : 10.5);
    this.bannerMeta.setFontSize(narrow ? 8.5 : 9.5);
    this.fit(this.bannerTitle, this.bannerTitle.full ?? this.bannerTitle.text, textMax);
    this.fit(this.bannerKind, this.bannerKind.full ?? this.bannerKind.text, textMax);
    this.fit(this.bannerMeta, this.bannerMeta.full ?? this.bannerMeta.text, textMax);

    const adW = Math.min(112, w * 0.4);
    const adH = 30;
    this.adBtn.setPosition(textRight - adW / 2, y + bannerH - 12 - adH / 2);
    this.adBtn.setSize(adW, adH);
    this.adBtn.text.setFontSize(narrow ? 9 : 10);
    y += bannerH + 10;

    // The overall numbers, read from the days the simulation kept. Lifetime
    // streams are the tracks' own totals, which outlive the last sixty days
    // a track's day records keep; the two weeks come from the day records.
    const values = [
      faShort(tracks.reduce((sum, t) => sum + Math.max(0, Number(t.streams) || 0), 0)),
      faShort(releaseWindowStreams(tracks, game.day, 0, 7)),
      faShort(releaseWindowStreams(tracks, game.day, 7, 14)),
      `${faShort(tracks.reduce((sum, t) => sum + Math.max(0, Number(t.earnings) || 0), 0))} پول`
    ];
    const cardGap = 8;
    const cardH = short ? 50 : 58;
    const cardW = (w - cardGap) / 2;
    this.statCards.forEach((card, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = c.right - cardW - col * (cardW + cardGap);
      const cy = y + row * (cardH + cardGap);
      card.gfx.clear();
      glass(card.gfx, x, cy, cardW, cardH, 14, {
        tint: PAL.glass,
        alpha: 0.82,
        edge: i === 3 ? PAL.gold : PAL.glassEdge,
        edgeAlpha: i === 3 ? 0.35 : 0.2,
        lift: false
      });
      card.caption.setPosition(x + cardW / 2, cy + (short ? 14 : 16));
      card.value.setPosition(x + cardW / 2, cy + (short ? 33 : 38));
      card.caption.setFontSize(narrow ? 8.5 : 9.5);
      card.value.setFontSize(narrow ? 15 : 18);
      card.value.setText(values[i]);
      card.value.setColor(i === 3 ? PAL.gold : PAL.ink);
      this.fit(card.caption, card.key, cardW - 14);
      this.fit(card.value, values[i], cardW - 14);
    });
    y += cardH * 2 + cardGap + 10;

    // The daily performance: the last seven days, day by day.
    const panelH = short ? 86 : 96;
    this.dailyGfx.clear();
    glass(this.dailyGfx, c.left, y, w, panelH, 16, { tint: PAL.glass, alpha: 0.82 });
    this.dailyTitle.setPosition(c.right - 14, y + 15);
    this.dailyNote.setPosition(c.left + 14, y + 15);
    this.dailyTitle.setFontSize(narrow ? 9.5 : 10.5);
    this.dailyNote.setFontSize(narrow ? 8.5 : 9);

    // The bars start lower than the header so the tallest day's figure
    // sits under it rather than over the note beside it.
    const areaTop = y + 36;
    const areaBottom = y + panelH - 18;
    const span = Math.max(16, areaBottom - areaTop);
    const barGap = 5;
    const barW = (w - 28 - barGap * (DAYS - 1)) / DAYS;

    let peak = 1;
    let bestIndex = -1;
    let bestValue = 0;
    const dayValues = [];
    for (let i = 0; i < DAYS; i += 1) {
      const value = releaseDayStreams(tracks, game.day - (DAYS - 1) + i);
      dayValues.push(value);
      peak = Math.max(peak, value);
      if (value > bestValue) {
        bestValue = value;
        bestIndex = i;
      }
    }

    this.dayBars.forEach((bar, i) => {
      const x = c.right - 14 - barW - i * (barW + barGap);
      const value = dayValues[i];
      const h = value > 0 ? Math.max(3, (span * value) / peak) : 0;

      if (h > 0) {
        this.dailyGfx.fillStyle(i === bestIndex ? PAL.gold : PAL.violetHi, i === bestIndex ? 0.9 : 0.72);
        this.dailyGfx.fillRoundedRect(x, areaBottom - h, barW, h, 4);
      } else {
        this.dailyGfx.fillStyle(PAL.panelAlt, 1);
        this.dailyGfx.fillRoundedRect(x, areaBottom - 3, barW, 3, 1.5);
      }

      bar.value.setText(value > 0 ? faShort(value) : '');
      bar.value.setPosition(x + barW / 2, areaBottom - h - 8);
      bar.value.setFontSize(narrow ? 7.3 : 8);
      bar.name.setText(dateFor(game.day - (DAYS - 1) + i).weekdayName);
      bar.name.setPosition(x + barW / 2, areaBottom + 11);
      bar.name.setFontSize(narrow ? 7 : 7.5);
    });
    y += panelH + 10;

    // The platforms the release went out on, each with its own units and
    // its own earnings.
    const platforms = platformBreakdown(game, tracks);
    this.platTitle.setPosition(c.right, y + 8);
    this.platTitle.setFontSize(narrow ? 10.5 : 11.5);
    y += 20;

    const platH = short ? 46 : 52;
    const shownPlatforms = platforms.slice(0, PLAT_ROWS);
    this.platRows.forEach((row, i) => {
      const item = shownPlatforms[i] ?? null;
      row.platform = item?.platform ?? null;
      const vis = Boolean(item);
      row.gfx.setVisible(vis);
      row.icon.setVisible(vis);
      row.name.setVisible(vis);
      row.figures.setVisible(vis);
      row.gfx.clear();
      if (!item) return;

      const cy = y + i * (platH + 6);
      glass(row.gfx, c.left, cy, w, platH, 14, {
        tint: PAL.glass,
        alpha: 0.78,
        edge: item.platform.color,
        edgeAlpha: 0.3,
        lift: false
      });
      row.icon.setTexture(`icon-${item.platform.icon}`);
      row.icon.setTint(item.platform.color);
      row.icon.setDisplaySize(16, 16);
      row.icon.setPosition(c.left + 22, cy + platH / 2);

      const right = c.right - 12;
      const textMax = Math.max(80, w - 58);
      row.name.setText(item.platform.name);
      row.name.setPosition(right, cy + platH * 0.32);
      row.name.setFontSize(narrow ? 11 : 12.5);
      row.figures.full = `${faShort(item.units)} ${item.platform.unitName} · ${faShort(item.earnings)} پول`;
      row.figures.setText(row.figures.full);
      row.figures.setPosition(right, cy + platH * 0.68);
      row.figures.setFontSize(narrow ? 8.8 : 9.5);
      this.fit(row.name, item.platform.name, textMax);
      this.fit(row.figures, row.figures.full, textMax);
    });
    if (shownPlatforms.length === 0) {
      this.platRows.forEach((row) => {
        [row.gfx, row.icon, row.name, row.figures].forEach((part) => part.setVisible(false));
      });
      this.platEmpty.setVisible(true);
      this.platEmpty.place(cx, y + 48, w - 40);
      y += 96;
    } else {
      this.platEmpty.setVisible(false);
      y += shownPlatforms.length * (platH + 6) - 6 + 12;
    }

    // The track list: every track on the release, each with its own numbers,
    // opening its own page when it is picked.
    this.ensureTrackRows(tracks.length);
    this.trackTitle.setText(`ترک‌ها · ${fa(tracks.length)}`);
    this.trackTitle.setPosition(c.right, y + 8);
    this.trackTitle.setFontSize(narrow ? 10.5 : 11.5);
    y += 20;

    const trackH = short ? 52 : 58;
    const tile = trackH - 12;
    this.trackRowsTop = y;
    for (let i = 0; i < this.trackRows.length; i += 1) {
      const row = this.trackRows[i];
      const track = tracks[i] ?? null;
      row.track = track;
      const vis = Boolean(track);
      row.gfx.setVisible(vis);
      row.title.setVisible(vis);
      row.meta.setVisible(vis);
      row.zone.input.enabled = vis;
      row.gfx.clear();
      if (!track) continue;

      const cy = y + i * (trackH + 8);
      row.rect = { left: c.left, top: cy, width: w, height: trackH, radius: 14 };
      const version = project.versions[track.id] ?? 'original';
      const name = game.trackNameWithVersion(track, version);
      const total = Math.max(0, Number(track.streams) || 0);
      const week = windowStreams(track, game.day, 0, 7);
      const earned = Math.max(0, Number(track.earnings) || 0);
      row.color = trackColor(game, track);
      row.name = name;
      row.stats = `${faShort(total)} استریم · این هفته ${faShort(week)} · ${faShort(earned)} پول`;

      glass(row.gfx, c.left, cy, w, trackH, 14, {
        tint: PAL.glass,
        alpha: 0.78,
        edge: PAL.glassEdge,
        edgeAlpha: 0.18,
        lift: false
      });
      tileArt(row.gfx, c.left + 8, cy + (trackH - tile) / 2, tile, row.color, 12);

      const right = c.right - 12;
      const textMax = Math.max(60, w - tile - 36);
      row.title.full = name;
      row.title.setText(name);
      row.title.setPosition(right, cy + trackH * 0.32);
      row.title.setFontSize(narrow ? 11.5 : 12.5);
      row.meta.full = row.stats;
      row.meta.setText(row.stats);
      row.meta.setPosition(right, cy + trackH * 0.68);
      row.meta.setFontSize(narrow ? 8.5 : 9.5);
      this.fit(row.title, name, textMax);
      this.fit(row.meta, row.stats, textMax);
      fitZone(row.zone, c.left + w / 2, cy + trackH / 2, w, trackH);
    }

    if (tracks.length === 0) {
      this.trackEmpty.setVisible(true);
      this.trackEmpty.place(cx, y + 48, w - 40);
      y += 96;
    } else {
      this.trackEmpty.setVisible(false);
      y += tracks.length * (trackH + 8) - 8;
    }
    y += 16;

    // The page scrolls as one column; when it fits it sits centred.
    const total = y;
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

  drawCover(c, cx, top, bottom) {
    const areaH = Math.max(80, bottom - top);
    const side = Math.min(c.right - c.left - 40, areaH - 16, 330);
    // The panel is only as tall as the cover it holds, so the cover is not
    // floating in a frame twice its size.
    const panelH = side + 16;
    const panelTop = top + (areaH - panelH) / 2;

    this.coverGfx.clear();
    glass(this.coverGfx, c.left, panelTop, c.right - c.left, panelH, 18, {
      tint: PAL.glass,
      alpha: 0.86,
      lift: false
    });

    this.photo.setPosition(cx, panelTop + panelH / 2);
    this.photo.setDisplaySize(side, side);
  }

  /// Cuts a long line down with an ellipsis so it never runs off the screen.
  fitLine(textObj, maxW) {
    const full = textObj.text;
    if (textObj.width <= maxW) return;
    let short = full;
    while (short.length > 4 && textObj.width > maxW) {
      short = short.slice(0, -2);
      textObj.setText(`${short}…`);
    }
  }

  /// Cuts a long piece of text down with an ellipsis so it fits its panel.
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
