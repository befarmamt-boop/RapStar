// One track's own page: what it has done so far, the last week of its days,
// and the stage it stands on in its own life — release, discovery, growth,
// breakout, peak, decline or the long tail. On a released track of the
// artist's own, a rival rapper or a featured artist of the industry book
// can be invited onto it for a remix or a guest version: the collaboration
// is paid for and the new version goes out at once with its own id, its own
// quality, its own first audience, streams and earnings, and it lands on the
// chart and on the playlists on its own. Every version made from a track is
// listed under «نسخه‌های دیگر» on the track's page, and the original keeps
// all of its own numbers.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { STAGES, stageById, trackGenre } from '../game/engine/performance.js';
import { AD_COST } from '../game/engine/ads.js';
import { REMIX_KINDS, remixKind } from '../game/engine/remix.js';
import {
  VIDEO_DIRECTORS,
  VIDEO_STYLES,
  videoDirector,
  videoPlan,
  videoStyle
} from '../game/engine/video.js';
import { genreById } from '../game/data.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort, qualityHex, songStatusWord, songStatusColor, songStatusHex } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { fitZone } from '../ui/zone.js';
import { createHoverLayer, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';

const RECENT_DAYS = 7;
const GUEST_COLS = 2;
const GUEST_SLOTS = 12;
const GUEST_ROW_H = 44;
const VERSION_ROWS = 8;
const VERSION_ROW_H = 46;

export class TrackScene extends BaseScene {
  constructor() {
    super('Track');
  }

  create(data) {
    this.openData = data && typeof data === 'object' ? { ...data } : {};
    this.id = data?.id ?? null;
    // A track opened from another track's versions comes back to it.
    this.backTrack = Number.isInteger(data?.backTrack) ? data.backTrack : null;
    this.backData =
      data?.backData && typeof data.backData === 'object' ? { ...data.backData } : null;
    this.backTo =
      data?.back === 'Project' && Number.isFinite(Number(data?.projectId))
        ? { id: Math.round(Number(data.projectId)), from: data?.from === 'Studio' ? 'Studio' : 'Releases' }
        : null;
    // A track opened from an artist page comes back to that page; a rival's
    // track is read from the rival's own record, and only the player's tracks
    // carry ads, music videos and remixes.
    this.backArtist =
      data?.back === 'Artist'
        ? {
            id: typeof data?.artistId === 'string' ? data.artistId : null,
            app: data?.app ?? null,
            from: data?.from ?? 'Social',
            tab: data?.tab ?? null
          }
        : null;
    // A track opened from a playlist comes back to that playlist, and one
    // opened from the platform's discovery page comes back to discovery.
    this.backPlaylist =
      data?.back === 'Playlist' && typeof data?.playlistId === 'string'
        ? { id: data.playlistId, app: data?.app ?? null }
        : null;
    this.backDiscover = data?.back === 'Discover' ? { app: data?.app ?? null } : null;
    this.rival =
      typeof data?.rivalId === 'string'
        ? (game.rivals ?? []).find((r) => r.id === data.rivalId) ?? null
        : null;
    this.mine = !this.rival;
    this.track = this.rival
      ? (this.rival.tracks ?? []).find((t) => t.id === this.id) ?? null
      : this.id === null
        ? null
        : game.tracks.find((t) => t.id === this.id) ?? null;
    if (!this.track) {
      this.scene.start('Studio');
      return;
    }

    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.ready = this.mine && this.track.state === 'ready';
    this.status = this.ready ? this.track.status ?? 'ready' : 'released';
    this.videoStyle = this.track.video?.style ?? VIDEO_STYLES[0].id;
    this.videoDirector = this.track.video?.director ?? VIDEO_DIRECTORS[0].id;
    this.videoNote = null;
    this.videoTimer = null;
    this.adNote = null;
    this.adTimer = null;
    this.remixKind = REMIX_KINDS[0].id;
    this.guestId = null;
    this.guests = game.remixGuests();
    this.remixNote = null;
    this.remixTimer = null;
    this.versionItems = [];

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, '', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, '', 10.5, PAL.inkDim).setOrigin(1, 0.5);

    // The page scrolls under the header: every panel is a child of the
    // content container.
    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };
    const addButton = (btn) => {
      if (btn.halo) add(btn.halo);
      add(btn.gfx);
      add(btn.text);
      if (btn.icon) add(btn.icon);
      add(btn.zone);
      return btn;
    };

    // The stage panel: where the track stands today, and the seven stages it
    // may stand on.
    this.stageGfx = add(this.add.graphics());
    this.stageCaption = add(label(this, 0, 0, 'مرحله‌ی ترک', 9.5, PAL.inkFaint, '600').setOrigin(0.5));
    this.stageName = add(label(this, 0, 0, '', 24, '#ffc94a', '700').setOrigin(0.5));
    this.chips = STAGES.map((stage) => ({
      stage,
      gfx: add(this.add.graphics()),
      name: add(label(this, 0, 0, stage.name, 9, PAL.inkDim, '600').setOrigin(0.5))
    }));

    this.stats = [
      { key: 'استریم', icon: 'trending-up' },
      { key: 'ذخیره', icon: 'save' },
      { key: 'اشتراک', icon: 'megaphone' },
      { key: 'پلی‌لیست', icon: 'library' }
    ].map((row) => ({
      ...row,
      gfx: add(this.add.graphics()),
      iconImg: add(this.add.image(0, 0, `icon-${row.icon}`).setDisplaySize(12, 12).setAlpha(0.7)),
      caption: add(label(this, 0, 0, row.key, 9, PAL.inkFaint).setOrigin(0.5)),
      value: add(label(this, 0, 0, '۰', 14, PAL.ink, '700').setOrigin(0.5))
    }));

    // The last week, day by day: the shape of the performance itself.
    this.recentGfx = add(this.add.graphics());
    this.recentTitle = add(label(this, 0, 0, 'هفت روز آخر', 10, PAL.inkDim, '600').setOrigin(1, 0.5));
    this.bars = [];
    for (let i = 0; i < RECENT_DAYS; i += 1) {
      this.bars.push(add(label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0.5)));
    }

    // Advertising: what a campaign brought the track, whether the money came
    // back, and the button to buy one.
    this.adGfx = add(this.add.graphics());
    this.adTitle = add(label(this, 0, 0, 'تبلیغات', 10, PAL.inkDim, '600').setOrigin(1, 0.5));
    this.adLine = add(label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5));
    this.adPay = add(label(this, 0, 0, '', 10, PAL.inkFaint, '600').setOrigin(1, 0.5));
    this.adLine.full = '';
    this.adPay.full = '';
    this.adBtn = addButton(
      new Button(this, {
        text: 'تبلیغ',
        icon: 'megaphone',
        style: 'ghost',
        size: 11,
        height: 36,
        onPress: () => this.buyAd()
      })
    );

    // A track saved in Songs is not out yet: it can be opened again for
    // editing and continued where it stopped, or edited once finished,
    // without anything going to a platform or the public stream.
    this.continueBtn = addButton(
      new Button(this, {
        text: 'ادامه‌ی ساخت',
        icon: 'rotate-ccw',
        style: 'primary',
        size: 11,
        height: 36,
        radius: 11,
        onPress: () => this.continuePress()
      })
    );

    // The music video: one style and one director, each with its own price;
    // the budget and the days that follow from them, and the order button.
    this.videoGfx = add(this.add.graphics());
    this.videoTitle = add(label(this, 0, 0, 'موزیک ویدیو', 10, PAL.inkDim, '700').setOrigin(1, 0.5));
    this.videoState = add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5));
    this.styleChips = VIDEO_STYLES.map((style) => ({
      style,
      btn: addButton(
        new Button(this, {
          text: `${style.name} ${faShort(style.cost)}`,
          style: 'ghost',
          size: 8,
          height: 22,
          radius: 8,
          onPress: () => this.selectStyle(style.id)
        })
      )
    }));
    this.directorChips = VIDEO_DIRECTORS.map((director) => ({
      director,
      btn: addButton(
        new Button(this, {
          text: `${director.name} ${faShort(director.fee)}`,
          style: 'ghost',
          size: 8,
          height: 22,
          radius: 8,
          onPress: () => this.selectDirector(director.id)
        })
      )
    }));
    this.videoLine = add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5));
    this.videoLine.full = '';
    this.videoBtn = addButton(
      new Button(this, {
        text: 'سفارش',
        style: 'primary',
        size: 10,
        height: 22,
        radius: 11,
        onPress: () => this.orderVideo()
      })
    );

    // Remix and guest version: the kind of version, the guest invited onto
    // the track — a rival rapper or a featured artist of the industry book —
    // the fee it costs and the button that puts the new version out.
    this.remixGfx = add(this.add.graphics());
    this.remixTitle = add(
      label(this, 0, 0, 'ریمیکس و نسخه‌ی مهمان', 11.5, PAL.ink, '700').setOrigin(1, 0.5)
    );
    this.remixState = add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5));
    this.remixKinds = REMIX_KINDS.map((kind) => {
      const tab = {
        kind,
        gfx: add(this.add.graphics()),
        text: add(label(this, 0, 0, kind.name, 11.5, PAL.ink, '700').setOrigin(0.5)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true }))
      };
      tab.zone.on('pointerup', () => {
        if (this.tapOk()) this.pickKind(kind.id);
      });
      return tab;
    });
    this.guestRows = [];
    for (let i = 0; i < GUEST_SLOTS; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        name: add(label(this, 0, 0, '', 11, PAL.ink, '700').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 8.2, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        fee: add(label(this, 0, 0, '', 9.2, '#ffc94a', '700').setOrigin(0, 0.5)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        guest: null,
        rect: null
      };
      row.name.full = '';
      row.meta.full = '';
      row.fee.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk() && row.guest) this.pickGuest(row.guest);
      });
      this.guestRows.push(row);
    }
    this.remixLine = add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5));
    this.remixLine.full = '';
    this.remixBtn = addButton(
      new Button(this, {
        text: 'دعوت و انتشار',
        icon: 'user-plus',
        style: 'primary',
        size: 11.5,
        height: 36,
        radius: 18,
        onPress: () => this.inviteGuest()
      })
    );

    // Other versions: every remix and guest version made from the track,
    // under the original's page — and, on a version's own page, the original
    // track and the other versions beside it, each opening its own page.
    this.versionsGfx = add(this.add.graphics());
    this.versionsTitle = add(label(this, 0, 0, 'نسخه‌های دیگر', 11.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.versionsNote = add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5));
    this.versionsNote.full = '';
    this.versionRows = [];
    for (let i = 0; i < VERSION_ROWS; i += 1) {
      const row = {
        gfx: add(this.add.graphics()),
        title: add(label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(1, 0.5)),
        meta: add(label(this, 0, 0, '', 9, PAL.inkDim, '600').setOrigin(1, 0.5)),
        tag: add(label(this, 0, 0, '', 8.5, '#ffc94a', '700').setOrigin(0, 0.5)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        track: null,
        original: false,
        rect: null
      };
      row.title.full = '';
      row.meta.full = '';
      row.tag.full = '';
      row.zone.on('pointerup', () => {
        if (this.tapOk() && row.track) this.openVersion(row.track);
      });
      this.versionRows.push(row);
    }

    // The hover light for the guest and version rows, and the page's scroll.
    this.hover = createHoverLayer(this);
    this.guestRows.forEach((row) =>
      this.hover.attach(
        row.zone,
        () => (row.rect ? { ...row.rect, top: row.rect.top + this.content.y } : null),
        () => PAL.gold
      )
    );
    this.versionRows.forEach((row) =>
      this.hover.attach(
        row.zone,
        () => (row.rect ? { ...row.rect, top: row.rect.top + this.content.y } : null),
        () => PAL.violetHi
      )
    );

    this.scrollPage = new ScrollPage(this, {
      key: () => `Track|${this.id ?? 'none'}`,
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-A', () => this.buyAd());
    this.input.keyboard.on('keydown-E', () => {
      if (!this.ready) return;
      this.continuePress();
    });
    this.input.keyboard.on('keydown-K', () => this.cycleKind());
    this.input.keyboard.on('keydown-G', () => this.cycleGuest());
    this.input.keyboard.on('keydown-R', () => this.inviteGuest());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  canRemix() {
    return !this.leaving && this.mine && Boolean(this.track) && this.track.state !== 'ready';
  }

  cycleKind() {
    if (!this.canRemix()) return;
    const at = REMIX_KINDS.findIndex((kind) => kind.id === this.remixKind);
    const next = REMIX_KINDS[(at + 1) % REMIX_KINDS.length];
    this.pickKind(next.id);
  }

  cycleGuest() {
    if (!this.canRemix()) return;
    const guests = this.guests ?? [];
    if (!guests.length) return;
    const at = guests.findIndex((guest) => guest.id === this.guestId);
    const next = guests[(at + 1) % guests.length];
    this.pickGuest(next);
  }

  pickKind(id) {
    if (!this.canRemix()) return;
    if (!REMIX_KINDS.some((kind) => kind.id === id)) return;
    if (this.remixKind === id) return;
    this.remixKind = id;
    this.remixNote = null;
    this.remixTimer?.remove();
    this.remixTimer = null;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  pickGuest(guest) {
    if (!this.canRemix() || !guest) return;
    if (this.guestId === guest.id) return;
    this.guestId = guest.id;
    this.remixNote = null;
    this.remixTimer?.remove();
    this.remixTimer = null;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  inviteGuest() {
    if (!this.canRemix()) return;
    const guest = (this.guests ?? []).find((g) => g.id === this.guestId) ?? null;
    if (!guest) {
      feel('deny');
      return;
    }

    const result = game.makeRemix(this.track.id, guest.id, this.remixKind);
    if (result.ok) {
      feel('publish');
      click(1.1);
      this.remixNote = `${result.kind.name} با «${guest.name}» منتشر شد`;
      this.showRemixNote('#54e8b0');
      return;
    }

    feel('deny');
    if (result.reason === 'money') {
      this.remixNote = `پول کافی نداری · هزینه ${fa(result.price ?? guest.fee)} پول`;
    } else if (result.reason === 'platform') {
      this.remixNote = 'روی هیچ پلتفرمی حساب نداری';
    } else {
      this.remixNote = 'این همکاری راه نیفتاد';
    }
    this.showRemixNote('#ff9a4d');
  }

  showRemixNote(color) {
    this.refresh();
    if (this.remixLine && this.remixNote) this.remixLine.setColor(color);
    this.remixTimer?.remove();
    this.remixTimer = this.time.delayedCall(3200, () => {
      this.remixTimer = null;
      this.remixNote = null;
      this.refresh();
    });
  }

  openVersion(other) {
    if (this.leaving || !other) return;
    this.leaving = true;
    feel('pick');
    // Opening the original track returns to the way it was opened; opening
    // a version keeps the original track behind it as its way back.
    if (other.remixOf === null || other.remixOf === undefined) {
      const back = this.backData ? { ...this.backData } : {};
      back.id = other.id;
      this.scene.start('Track', back);
      return;
    }
    this.scene.start('Track', {
      id: other.id,
      backTrack: other.remixOf,
      backData: this.backData ?? this.openData
    });
  }

  buyAd() {
    if (this.leaving || !this.mine) return;

    if (game.buyTrackAd(this.track.id)) {
      feel('publish');
      click(1.1);
      this.adNote = null;
      this.refresh();
      return;
    }

    feel('deny');
    this.adNote =
      (Number(this.track.adLeft) || 0) > 0
        ? 'این ترک همین حالا تبلیغ فعال داره'
        : 'پول کافی برای تبلیغ نداری';
    this.refresh();

    this.adTimer?.remove();
    this.adTimer = this.time.delayedCall(1900, () => {
      this.adTimer = null;
      this.adNote = null;
      this.refresh();
    });
  }

  selectStyle(id) {
    if (this.leaving || this.track.video) return;
    if (this.videoStyle === id) return;
    this.videoStyle = id;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  selectDirector(id) {
    if (this.leaving || this.track.video) return;
    if (this.videoDirector === id) return;
    this.videoDirector = id;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  orderVideo() {
    if (this.leaving || !this.mine) return;
    const result = game.orderVideo(this.track.id, this.videoStyle, this.videoDirector);

    if (result.ok) {
      feel('publish');
      click(1.1);
      this.videoNote = null;
      this.refresh();
      return;
    }

    feel('deny');
    this.videoNote =
      result.reason === 'money'
        ? 'پول کافی برای این موزیک ویدیو نداری'
        : 'برای این ترک موزیک ویدیو سفارش داده شده';
    this.refresh();

    this.videoTimer?.remove();
    this.videoTimer = this.time.delayedCall(1900, () => {
      this.videoTimer = null;
      this.videoNote = null;
      this.refresh();
    });
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    if (this.backTrack !== null) {
      const previous = game.tracks.find((t) => t.id === this.backTrack);
      if (previous) {
        const back = this.backData ? { ...this.backData } : {};
        back.id = previous.id;
        this.scene.start('Track', back);
        return;
      }
    }
    if (this.backPlaylist) this.scene.start('Playlist', this.backPlaylist);
    else if (this.backDiscover) this.scene.start('Discover', this.backDiscover);
    else if (this.backTo) this.scene.start('Project', { id: this.backTo.id, from: this.backTo.from });
    else if (this.backArtist) this.scene.start('Artist', this.backArtist);
    else this.scene.start('Studio');
  }

  /// Opens the unreleased track back into production at the screen it was
  /// saved from, with everything already done on it kept.
  continuePress() {
    if (this.leaving || !this.ready) return;
    const resumed = game.resumeTrack(this.track.id);
    if (!resumed) {
      feel('deny');
      return;
    }
    feel('pick');
    click(0.9);
    this.leaving = true;
    this.scene.start(resumed.scene);
  }

  refresh() {
    this.hud.refresh();

    const track = this.track;
    const stage = stageById(track.stage);
    const genre = genreById(trackGenre(track));
    const ready = this.mine && track.state === 'ready';
    this.ready = ready;
    const status = ready ? track.status ?? 'ready' : 'released';
    this.status = status;
    const hasBeat = Boolean(track.beatName);
    const managing = this.mine;

    this.heading.setText(track.title);
    this.heading.setColor(qualityHex(track.quality));
    const whoParts = [];
    if (track.beatName) whoParts.push(track.beatName);
    if (track.producerName) whoParts.push(track.producerName);
    const who = whoParts.join(' · ');
    const subParts = [];
    if (ready) {
      // The studio's private preview: what the track has come to so far,
      // before anything goes out to a platform.
      if (!hasBeat && status === 'draft') subParts.push('هنوز بیت و ترانه‌ای انتخاب نشده');
      else {
        if (who) subParts.push(who);
        subParts.push(`کیفیت ${fa(track.quality)}`);
      }
      subParts.push('هنوز منتشر نشده');
    } else {
      if (managing && track.remixOf) {
        const versionKind = remixKind(track.remixKind);
        const guest = track.guestName || track.featureName || 'مهمان';
        subParts.push(`${versionKind.name} با ${guest}`);
      }
      if (who) subParts.push(who);
      if (genre) subParts.push(genre.name);
      subParts.push(`کیفیت ${fa(track.quality)}`);
    }
    this.sub.setText(subParts.join(' · '));

    this.stageCaption.setText(ready ? 'وضعیت تولید' : 'مرحله‌ی ترک');
    this.stageName.setText(ready ? songStatusWord(status) : stage.name);
    this.stageName.setColor(ready ? songStatusHex(status) : `#${stage.color.toString(16).padStart(6, '0')}`);

    const values = [
      faShort(track.streams),
      faShort(track.saves ?? 0),
      faShort(track.shares ?? 0),
      faShort(track.playlists ?? 0)
    ];
    this.stats.forEach((stat, i) => stat.value.setText(values[i]));

    // Advertising: how much of the track came from ads, and whether the
    // money came back. A track still in Songs has its own private preview
    // instead, with nothing on a platform yet.
    const left = Number(track.adLeft) || 0;
    const spend = Number(track.adSpend) || 0;
    const earned = Number(track.adEarned) || 0;

    this.continueBtn.setText(status === 'ready' ? 'ویرایش' : 'ادامه‌ی ساخت');
    this.adTitle.setText(ready ? 'پیش‌نمایش خصوصی' : 'تبلیغات');
    this.recentTitle.setText(ready ? 'هنوز منتشر نشده' : 'هفت روز آخر');

    if (managing) {
      if (ready) {
        this.adLine.full = 'پیش‌نمایش خصوصی استودیو · هنوز منتشر نشده';
        this.adLine.setText(this.adLine.full);
        this.adLine.setColor(PAL.inkDim);
        this.adPay.full = 'هنوز روی هیچ پلتفرمی نیست';
        this.adPay.setText(this.adPay.full);
        this.adPay.setColor(PAL.inkFaint);
        this.adPay.setVisible(true);
      } else {
        this.adPay.setVisible(true);
        this.applyAdState(left, spend, earned);
      }
    }

    // The music video: the style and the director it is being made with, the
    // budget and the days, or what it has done since it came out. A rival's
    // track carries no video of the player's to order.
    const video = track.video ?? null;
    const vStyle = videoStyle(video?.style ?? this.videoStyle);
    const vDirector = videoDirector(video?.director ?? this.videoDirector);
    const plan = videoPlan(vStyle.id, vDirector.id);
    this.videoStyle = vStyle.id;
    this.videoDirector = vDirector.id;

    const showVideo = managing && !ready;
    this.videoGfx.setVisible(showVideo);
    this.videoTitle.setVisible(showVideo);
    this.videoState.setVisible(showVideo);
    this.videoLine.setVisible(showVideo);

    this.styleChips.forEach(({ style, btn }) => {
      btn.setStyleKey(style.id === this.videoStyle ? 'primary' : 'ghost');
      btn.setEnabled(!video);
      btn.setVisible(showVideo);
    });
    this.directorChips.forEach(({ director, btn }) => {
      btn.setStyleKey(director.id === this.videoDirector ? 'primary' : 'ghost');
      btn.setEnabled(!video);
      btn.setVisible(showVideo);
    });

    let canOrderVideo = false;
    if (showVideo) {
      if (!video) {
        this.videoState.setText('انتخاب کن');
        this.videoState.setColor(PAL.inkFaint);
        this.videoLine.full = `بودجه ${fa(plan.budget)} پول · ${fa(plan.days)} روز ساخت`;
        this.videoLine.setText(this.videoLine.full);
        this.videoLine.setColor(PAL.inkDim);
        this.videoBtn.setText('سفارش');
        this.videoBtn.setStyleKey('primary');
        this.videoBtn.setEnabled(game.money >= plan.budget);
        canOrderVideo = true;
      } else if (video.state === 'production') {
        this.videoState.setText('در حال ساخت');
        this.videoState.setColor('#ffc94a');
        this.videoLine.full = `${fa(video.daysLeft ?? 0)} روز مونده · بودجه ${fa(video.budget ?? plan.budget)} پول`;
        this.videoLine.setText(this.videoLine.full);
        this.videoLine.setColor(PAL.inkDim);
        this.videoBtn.setVisible(false);
      } else {
        this.videoState.setText(`منتشر شد · روز ${fa(video.releasedDay ?? game.day)}`);
        this.videoState.setColor('#4fdc8b');
        this.videoLine.full = `بازدید ${faShort(video.views ?? 0)} · اشتراک ${faShort(video.shares ?? 0)}`;
        this.videoLine.setText(this.videoLine.full);
        this.videoLine.setColor(PAL.inkDim);
        this.videoBtn.setVisible(false);
      }

      if (this.videoNote) {
        this.videoLine.full = this.videoNote;
        this.videoLine.setText(this.videoNote);
        this.videoLine.setColor('#ff6b7a');
      }
    }
    this.showVideoBtn = showVideo && canOrderVideo;
    this.videoBtn.setVisible(Boolean(this.showVideoBtn));

    // Remix and guest version: the invited guest, the fee and the button.
    this.remixGfx.setVisible(showVideo);
    this.remixTitle.setVisible(showVideo);
    this.remixState.setVisible(showVideo);
    this.remixLine.setVisible(showVideo);
    if (showVideo) {
      this.remixKind = REMIX_KINDS.some((kind) => kind.id === this.remixKind)
        ? this.remixKind
        : REMIX_KINDS[0].id;
      this.guests = game.remixGuests();
      if (!this.guests.some((guest) => guest.id === this.guestId)) {
        this.guestId = this.guests[0]?.id ?? null;
      }
      const versionKind = remixKind(this.remixKind);
      const guest = this.guests.find((g) => g.id === this.guestId) ?? null;

      this.remixState.setText(versionKind.name);
      this.remixState.setColor(PAL.inkFaint);

      this.remixKinds.forEach((tab) => {
        const on = tab.kind.id === this.remixKind;
        tab.gfx.setVisible(true);
        tab.text.setVisible(true);
        tab.zone.input.enabled = true;
        tab.text.setText(tab.kind.name);
        tab.text.setColor(on ? '#0a0a0c' : PAL.inkDim);
      });

      this.guestRows.forEach((row, i) => {
        const g = this.guests[i] ?? null;
        row.guest = g;
        const on = Boolean(g);
        row.gfx.setVisible(on);
        row.name.setVisible(on);
        row.meta.setVisible(on);
        row.fee.setVisible(on);
        row.zone.input.enabled = on;
        if (!g) {
          row.name.full = '';
          row.meta.full = '';
          row.fee.full = '';
          row.rect = null;
          return;
        }
        row.name.full = g.name;
        row.meta.full = g.kind === 'rival' ? 'رپر رقیب' : 'هنرمند مهمان';
        row.fee.full = `${fa(g.fee)} پول`;
        row.name.setText(row.name.full);
        row.meta.setText(row.meta.full);
        row.fee.setText(row.fee.full);
        row.name.setColor(g.id === this.guestId ? '#ffc94a' : PAL.ink);
      });

      if (guest) {
        const fee = guest.fee;
        this.remixLine.full = this.remixNote ?? `با «${guest.name}» · هزینه ${fa(fee)} پول`;
        this.remixLine.setText(this.remixLine.full);
        this.remixLine.setColor(this.remixNote ? '#ff9a4d' : PAL.inkDim);
        this.remixBtn.setText('دعوت و انتشار');
        this.remixBtn.setEnabled(game.money >= fee);
      } else {
        this.remixLine.full = 'هنرمندی برای دعوت نیست';
        this.remixLine.setText(this.remixLine.full);
        this.remixLine.setColor(PAL.inkFaint);
        this.remixBtn.setText('دعوت و انتشار');
        this.remixBtn.setEnabled(false);
      }
    } else {
      this.remixBtn.setEnabled(false);
      this.remixKinds.forEach((tab) => {
        tab.gfx.setVisible(false);
        tab.text.setVisible(false);
        tab.zone.input.enabled = false;
      });
      this.guestRows.forEach((row) => {
        row.gfx.setVisible(false);
        row.name.setVisible(false);
        row.meta.setVisible(false);
        row.fee.setVisible(false);
        row.zone.input.enabled = false;
        row.rect = null;
      });
    }
    this.remixBtn.setVisible(showVideo);

    // Other versions: on the original's page every remix and guest version
    // made from it; on a version's page the original and its siblings.
    const items = [];
    if (managing && !ready) {
      if (track.remixOf) {
        const original = game.tracks.find((t) => t.id === track.remixOf) ?? null;
        if (original) {
          items.push({ track: original, original: true });
          for (const sibling of game.trackVersions(track.remixOf)) {
            if (sibling.id === track.id) continue;
            items.push({ track: sibling, original: false });
          }
        }
      } else {
        for (const version of game.trackVersions(track.id)) {
          items.push({ track: version, original: false });
        }
      }
    }
    this.versionItems = items.slice(0, VERSION_ROWS);

    const showVersions = this.versionItems.length > 0;
    this.versionsGfx.setVisible(showVersions);
    this.versionsTitle.setVisible(showVersions);
    this.versionsNote.setVisible(showVersions);
    this.versionsNote.full = showVersions ? `${fa(items.length)} نسخه` : '';
    this.versionsNote.setText(this.versionsNote.full);

    this.versionRows.forEach((row, i) => {
      const item = this.versionItems[i] ?? null;
      row.track = item?.track ?? null;
      row.original = Boolean(item?.original);
      const on = showVersions && Boolean(item);
      row.gfx.setVisible(on);
      row.title.setVisible(on);
      row.meta.setVisible(on);
      row.tag.setVisible(on);
      row.zone.input.enabled = on;
      if (!item) {
        row.title.full = '';
        row.meta.full = '';
        row.tag.full = '';
        row.rect = null;
        return;
      }
      const v = item.track;
      row.title.full = v.title;
      if (item.original) {
        row.tag.full = 'اصل';
        row.meta.full = `${faShort(v.streams)} استریم · ترک اصلی`;
        row.tag.setColor('#8fc9ff');
        row.title.setColor(PAL.ink);
      } else {
        const kindDef = remixKind(v.remixKind);
        row.tag.full = kindDef.short;
        row.meta.full = `${kindDef.name} با ${v.guestName || v.featureName || 'مهمان'} · ${faShort(v.streams)} استریم`;
        row.tag.setColor('#ffc94a');
        row.title.setColor('#ffc94a');
      }
      row.title.setText(row.title.full);
      row.meta.setText(row.meta.full);
      row.tag.setText(row.tag.full);
    });

    // The advertising and preview buttons belong to the artist's own track:
    // the ad button on a released track, the studio's button on one in Songs.
    const canOrder = managing && !ready;
    this.adBtn.setVisible(canOrder);
    this.continueBtn.setVisible(ready);

    this.layout(this.view);
  }

  applyAdState(left, spend, earned) {
    if (left > 0) {
      this.adBtn.setText(`فعال · ${fa(left)} روز`);
      this.adBtn.setStyleKey('primary');
      this.adBtn.setEnabled(false);
    } else {
      this.adBtn.setText(`تبلیغ · ${fa(AD_COST)}`);
      this.adBtn.setStyleKey('ghost');
      this.adBtn.setEnabled(game.money >= AD_COST);
    }

    if (this.adNote) {
      this.adLine.full = this.adNote;
      this.adLine.setText(this.adNote);
      this.adLine.setColor('#ff9a4d');
    } else if (spend > 0) {
      this.adLine.full = `از تبلیغات: ${faShort(this.track.adStreams ?? 0)} استریم`;
      this.adLine.setText(this.adLine.full);
      this.adLine.setColor(PAL.inkDim);
    } else {
      this.adLine.full = 'هنوز تبلیغی نکردی';
      this.adLine.setText(this.adLine.full);
      this.adLine.setColor(PAL.inkFaint);
    }

    const net = earned - spend;
    if (spend <= 0) {
      this.adPay.full = '';
      this.adPay.setText('');
    } else if (net >= 0) {
      this.adPay.full = `هزینه برگشت · ${faShort(net)} پول سود`;
      this.adPay.setText(this.adPay.full);
      this.adPay.setColor('#4fdc8b');
    } else {
      this.adPay.full = `هزینه برنگشت · ${faShort(-net)} پول ضرر`;
      this.adPay.setText(this.adPay.full);
      this.adPay.setColor('#ff6b7a');
    }
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    const w = c.right - c.left;
    const narrow = view.width < 340;
    const short = view.height < 640;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    // The header stays fixed above the scrolling page.
    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    let headSize = narrow ? 15 : 17;
    this.heading.setFontSize(headSize);
    const headMax = Math.max(60, w - 58);
    while (this.heading.width > headMax && headSize > 10) {
      headSize -= 0.5;
      this.heading.setFontSize(headSize);
    }
    let subSize = narrow ? 9 : 10.5;
    this.sub.setFontSize(subSize);
    while (this.sub.width > w - 58 && subSize > 7.5) {
      subSize -= 0.5;
      this.sub.setFontSize(subSize);
    }

    const top = c.top + 56;
    const bottom = c.top + c.height - 8;
    const avail = Math.max(80, bottom - top);
    const track = this.track;
    const ready = Boolean(this.ready);
    const managing = this.mine;
    const canOrder = managing && !ready;

    this.hover?.clear?.();
    let cursor = 0;

    // ---- the stage panel --------------------------------------------------
    const stageTop = cursor;
    const stageH = 106;
    const stage = stageById(track.stage);
    const panelColor = ready ? songStatusColor(this.status) : stage.color;

    this.stageGfx.clear();
    glass(this.stageGfx, c.left, stageTop, w, stageH, 18, {
      tint: PAL.glass,
      alpha: 0.84,
      edge: panelColor,
      edgeAlpha: 0.5,
      glow: panelColor,
      glowAlpha: 0.12
    });

    this.stageCaption.setPosition(cx, stageTop + 14);
    this.stageName.setPosition(cx, stageTop + 36);
    let nameSize = narrow ? 18 : 21;
    this.stageName.setFontSize(nameSize);
    while (this.stageName.width > w - 24 && nameSize > 10) {
      nameSize -= 0.5;
      this.stageName.setFontSize(nameSize);
    }

    const chipGap = 5;
    const chipW = (w - 16 - chipGap * 3) / 4;
    const chipH = 20;
    this.chips.forEach((chip, i) => {
      const row = Math.floor(i / 4);
      const col = i % 4;
      const x = c.right - 8 - chipW - col * (chipW + chipGap);
      const y = stageTop + 50 + row * (chipH + chipGap);
      const active = chip.stage.id === stage.id;

      chip.gfx.clear();
      chip.gfx.setVisible(!ready);
      chip.name.setVisible(!ready);
      chip.gfx.fillStyle(active ? chip.stage.color : PAL.panelAlt, 1);
      chip.gfx.fillRoundedRect(x, y, chipW, chipH, 7);
      chip.name.setPosition(x + chipW / 2, y + chipH / 2);
      chip.name.setColor(active ? '#1a1206' : PAL.inkDim);
      chip.name.setFontSize(chipW < 70 ? 7.5 : 8.5);
    });
    cursor += stageH + 8;

    // ---- what the track has done so far ------------------------------------
    const statTop = cursor;
    const statGap = 6;
    const statW = (w - statGap * 3) / 4;
    const statH = 54;
    this.stats.forEach((stat, i) => {
      const x = c.right - statW - i * (statW + statGap);
      stat.gfx.clear();
      glass(stat.gfx, x, statTop, statW, statH, 13, {
        tint: PAL.glass,
        alpha: 0.82,
        lift: false
      });
      stat.iconImg.setPosition(x + statW / 2, statTop + 13);
      stat.caption.setPosition(x + statW / 2, statTop + 27);
      stat.value.setPosition(x + statW / 2, statTop + 42);
      stat.value.setFontSize(statW < 70 ? 11 : 13);
      stat.caption.setFontSize(statW < 70 ? 7.5 : 9);
    });
    cursor += statH + 8;

    // ---- the music video panel (only while a video can be ordered) ---------
    const videoH = 92;
    if (canOrder) {
      const videoTop = cursor;
      const video = track.video ?? null;

      this.videoGfx.clear();
      glass(this.videoGfx, c.left, videoTop, w, videoH, 15, {
        tint: PAL.glass,
        alpha: 0.82
      });

      this.videoTitle.setPosition(c.right - 14, videoTop + 12);
      this.videoState.setPosition(c.left + 14, videoTop + 12);

      const styleGap = 4;
      const styleW = (w - 28 - styleGap * (VIDEO_STYLES.length - 1)) / VIDEO_STYLES.length;
      this.styleChips.forEach(({ btn }, i) => {
        btn.setPosition(c.right - 14 - styleW / 2 - i * (styleW + styleGap), videoTop + 31);
        btn.setSize(styleW, 22);
        btn.text.setFontSize(styleW < 50 ? 7 : 8);
      });

      const dirGap = 5;
      const dirW = (w - 28 - dirGap * (VIDEO_DIRECTORS.length - 1)) / VIDEO_DIRECTORS.length;
      this.directorChips.forEach(({ btn }, i) => {
        btn.setPosition(c.right - 14 - dirW / 2 - i * (dirW + dirGap), videoTop + 55);
        btn.setSize(dirW, 22);
        btn.text.setFontSize(dirW < 58 ? 7 : 8);
      });

      const orderW = 78;
      this.videoBtn.setPosition(c.left + 14 + orderW / 2, videoTop + 79);
      this.videoBtn.setSize(orderW, 22);
      this.videoBtn.text.setFontSize(9);

      this.videoLine.setPosition(c.right - 14, videoTop + 79);
      const lineMax = video ? w - 28 : w - 28 - orderW - 10;
      fitLine(this.videoLine, this.videoLine.full ?? this.videoLine.text, Math.max(40, lineMax));
      cursor += videoH + 8;
    } else {
      this.videoGfx.clear();
    }

    // ---- the advertising panel, or the private preview of a track in Songs -
    const adH = 68;
    if (managing) {
      const adTop = cursor;
      this.adGfx.clear();
      glass(this.adGfx, c.left, adTop, w, adH, 15, { tint: PAL.glass, alpha: 0.82 });

      this.adTitle.setPosition(c.right - 14, adTop + 14);
      this.adLine.setPosition(c.right - 14, adTop + 32);
      this.adPay.setPosition(c.right - 14, adTop + 50);

      const adW = Math.min(108, w * 0.34);
      const adBtnX = c.left + 12 + adW / 2;
      const adBtnY = adTop + adH / 2;
      this.adBtn.setPosition(adBtnX, adBtnY);
      this.adBtn.setSize(adW, 32);
      this.adBtn.text.setFontSize(narrow ? 9.5 : 11);
      this.continueBtn.setPosition(adBtnX, adBtnY);
      this.continueBtn.setSize(adW, 36);
      this.continueBtn.text.setFontSize(adW < 90 ? 9.5 : 11);

      const adLineMax = Math.max(50, ready ? w - 28 - adW - 14 : w - 28);
      fitLine(this.adLine, this.adLine.full ?? this.adLine.text, adLineMax);
      fitLine(this.adPay, this.adPay.full ?? this.adPay.text, w - 28);
      cursor += adH + 8;
    } else {
      [this.adGfx, this.adTitle, this.adLine, this.adPay].forEach((part) => part.setVisible(false));
    }

    // ---- remix and guest version ------------------------------------------
    const showRemix = canOrder;
    const remixTop = cursor;
    if (showRemix) {
      const guests = this.guests ?? [];
      const rowsN = Math.ceil(guests.length / GUEST_COLS);
      const gridTop = 82;
      const rowH = GUEST_ROW_H;
      const rowGap = 6;
      const gridH = rowsN > 0 ? rowsN * (rowH + rowGap) - rowGap : 0;
      const footerY = gridTop + (gridH > 0 ? gridH + 10 : 0);
      const remixH = footerY + 66;

      this.remixGfx.clear();
      glass(this.remixGfx, c.left, remixTop, w, remixH, 18, {
        tint: PAL.glass,
        alpha: 0.84,
        edge: PAL.glassEdge,
        edgeAlpha: 0.34,
        lift: false
      });

      this.remixTitle.setPosition(c.right - 14, remixTop + 22);
      this.remixTitle.setFontSize(narrow ? 10.5 : 11.5);
      fitLine(this.remixTitle, 'ریمیکس و نسخه‌ی مهمان', Math.max(70, w - 28 - 70));

      this.remixState.setPosition(c.left + 14, remixTop + 22);
      this.remixState.setFontSize(narrow ? 8.5 : 9);
      fitLine(this.remixState, this.remixState.text, Math.max(40, w * 0.3));

      const kindGap = 8;
      const kindW = (w - 28 - kindGap * (REMIX_KINDS.length - 1)) / REMIX_KINDS.length;
      const kindH = 32;
      const kindY = remixTop + 56;
      this.remixKinds.forEach((tab, i) => {
        const x = c.right - 14 - kindW / 2 - i * (kindW + kindGap);
        const on = tab.kind.id === this.remixKind;

        tab.gfx.setPosition(x, kindY);
        tab.gfx.clear();
        glass(tab.gfx, -kindW / 2, -kindH / 2, kindW, kindH, 16, {
          tint: on ? PAL.face : PAL.glass,
          alpha: on ? 0.94 : 0.6,
          edge: on ? PAL.glassHi : PAL.glassEdge,
          edgeAlpha: on ? 0.5 : 0.26,
          lift: on,
          sheen: on
        });

        tab.text.setPosition(x, kindY);
        tab.text.setFontSize(narrow ? 10.5 : 11.5);
        fitZone(tab.zone, x, kindY, kindW, kindH);
      });

      const colGap = 8;
      const rowW = (w - 28 - colGap) / GUEST_COLS;
      this.guestRows.forEach((row, i) => {
        const g = row.guest;
        if (!g) {
          row.gfx.clear();
          row.rect = null;
          return;
        }
        const col = i % GUEST_COLS;
        const rowIdx = Math.floor(i / GUEST_COLS);
        const x = c.right - 14 - rowW - col * (rowW + colGap);
        const y = remixTop + gridTop + rowIdx * (rowH + rowGap);
        const sel = g.id === this.guestId;

        row.rect = { left: x, top: y, width: rowW, height: rowH, radius: 13 };
        row.gfx.clear();
        glass(row.gfx, x, y, rowW, rowH, 13, {
          tint: PAL.glass,
          alpha: sel ? 0.92 : 0.62,
          edge: sel ? PAL.gold : PAL.glassEdge,
          edgeAlpha: sel ? 0.85 : 0.22,
          glow: sel ? PAL.gold : 0,
          glowAlpha: 0.14,
          lift: false
        });
        if (sel) {
          row.gfx.fillStyle(PAL.gold, 0.08);
          row.gfx.fillRoundedRect(x, y, rowW, rowH, 13);
        }

        row.name.setPosition(x + rowW - 10, y + 14);
        row.meta.setPosition(x + rowW - 10, y + 30);
        row.fee.setPosition(x + 10, y + rowH / 2);
        row.name.setFontSize(narrow ? 9.8 : 11);
        row.meta.setFontSize(narrow ? 7.5 : 8.2);
        row.fee.setFontSize(narrow ? 8.4 : 9.2);

        fitLine(row.fee, row.fee.full, Math.max(24, rowW * 0.36));
        const textMax = Math.max(30, rowW - 20 - row.fee.width - 6);
        fitLine(row.name, row.name.full, textMax);
        fitLine(row.meta, row.meta.full, textMax);
        fitZone(row.zone, x + rowW / 2, y + rowH / 2, rowW, rowH);
      });

      this.remixLine.setPosition(c.right - 14, remixTop + footerY + 6);
      this.remixLine.setFontSize(narrow ? 8.8 : 9.5);
      fitLine(this.remixLine, this.remixLine.full ?? this.remixLine.text, w - 28);

      this.remixBtn.setPosition(cx, remixTop + footerY + 38);
      this.remixBtn.setSize(w - 28, 36);
      this.remixBtn.text.setFontSize(narrow ? 10.5 : 11.5);
      cursor += remixH + 10;
    } else {
      this.remixGfx.clear();
    }

    // ---- other versions of the same track ---------------------------------
    const items = this.versionItems ?? [];
    const showVersions = items.length > 0;
    const versionsTop = cursor;
    if (showVersions) {
      const shown = Math.min(items.length, VERSION_ROWS);
      const rowH = VERSION_ROW_H;
      const rowGap = 6;
      const versionsH = 42 + shown * (rowH + rowGap) - rowGap + 12;

      this.versionsGfx.clear();
      glass(this.versionsGfx, c.left, versionsTop, w, versionsH, 18, {
        tint: PAL.glass,
        alpha: 0.84,
        edge: PAL.glassEdge,
        edgeAlpha: 0.34,
        lift: false
      });

      this.versionsTitle.setPosition(c.right - 14, versionsTop + 22);
      this.versionsTitle.setFontSize(narrow ? 10.5 : 11.5);
      fitLine(this.versionsTitle, 'نسخه‌های دیگر', Math.max(70, w - 28 - 60));
      this.versionsNote.setPosition(c.left + 14, versionsTop + 22);
      this.versionsNote.setFontSize(narrow ? 8.5 : 9);
      fitLine(this.versionsNote, this.versionsNote.full, Math.max(40, w * 0.3));

      this.versionRows.forEach((row, i) => {
        const item = items[i];
        if (!item || i >= VERSION_ROWS) {
          row.gfx.clear();
          row.rect = null;
          return;
        }
        const x = c.left + 8;
        const rw = w - 16;
        const y = versionsTop + 42 + i * (rowH + rowGap);
        row.rect = { left: x, top: y, width: rw, height: rowH, radius: 13 };
        row.gfx.clear();
        glass(row.gfx, x, y, rw, rowH, 13, {
          tint: PAL.glass,
          alpha: 0.72,
          edge: item.original ? PAL.cyan : PAL.gold,
          edgeAlpha: 0.42,
          glow: item.original ? 0 : PAL.gold,
          glowAlpha: 0.08,
          lift: false
        });

        row.title.setPosition(x + rw - 12, y + 15);
        row.meta.setPosition(x + rw - 12, y + 32);
        row.tag.setPosition(x + 12, y + rowH / 2);
        row.title.setFontSize(narrow ? 10.5 : 11.5);
        row.meta.setFontSize(narrow ? 8.2 : 9);
        row.tag.setFontSize(narrow ? 8 : 8.5);

        fitLine(row.tag, row.tag.full, Math.max(30, rw * 0.24));
        const textMax = Math.max(40, rw - 24 - row.tag.width - 8);
        fitLine(row.title, row.title.full, textMax);
        fitLine(row.meta, row.meta.full, textMax);
        fitZone(row.zone, x + rw / 2, y + rowH / 2, rw, rowH);
      });
      cursor += versionsH + 10;
    } else {
      this.versionsGfx.clear();
    }

    // ---- the last week of the track, day by day ---------------------------
    const recentH = short ? 128 : 148;
    const recentTop = cursor;

    this.recentGfx.clear();
    glass(this.recentGfx, c.left, recentTop, w, recentH, 17, { tint: PAL.glass, alpha: 0.82 });
    this.recentTitle.setPosition(c.right - 14, recentTop + 16);

    const days = (track.days ?? []).slice(-RECENT_DAYS);
    const slots = [];
    for (let i = 0; i < RECENT_DAYS; i += 1) {
      const at = i - (RECENT_DAYS - days.length);
      slots.push(at >= 0 ? days[at] : null);
    }

    let peak = 1;
    for (const day of slots) peak = Math.max(peak, Number(day?.streams) || 0);

    const areaTop = recentTop + 40;
    const areaBottom = recentTop + recentH - 22;
    const span = Math.max(20, areaBottom - areaTop);
    const colGap = 6;
    const barW = (w - 28 - colGap * (RECENT_DAYS - 1)) / RECENT_DAYS;

    slots.forEach((day, i) => {
      const x = c.right - 14 - barW - i * (barW + colGap);
      const value = Math.max(0, Number(day?.streams) || 0);
      const h = value > 0 ? Math.max(3, (span * value) / peak) : 0;

      if (h > 0) {
        this.recentGfx.fillStyle(stage.color, 0.75);
        this.recentGfx.fillRoundedRect(x, areaBottom - h, barW, h, 4);
      } else {
        this.recentGfx.fillStyle(PAL.panelAlt, 1);
        this.recentGfx.fillRoundedRect(x, areaBottom - 3, barW, 3, 1.5);
      }

      this.bars[i].setPosition(x + barW / 2, areaBottom - h - 11);
      this.bars[i].setText(value > 0 ? faShort(value) : '');
    });
    cursor += recentH;

    const total = cursor;
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;
    this.scrollPage.configure({ top: this.contentTop, bottom, contentHeight: total, active: true });
    this.content.y = this.contentTop - this.scrollPage.core.offset;
  }
}
