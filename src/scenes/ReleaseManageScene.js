// Release Management: the stage a track goes through to come out. The
// tracks saved as ready for release in Songs are gathered here, one of them
// is turned into a single, an EP or an album, the platforms the release
// goes out on are picked, and the release then goes through the same
// builder and release day as every other project. Nothing on this screen
// saves or releases anything by itself — saving in Songs never forces a
// release, and no album has to be picked for a track to be kept.

import { PAL } from '../game/palette.js';
import { PLATFORMS } from '../game/data.js';
import { coverStyle, releaseType } from '../game/releases.js';
import { crowdFor } from '../game/engine/market.js';
import { trackGenre } from '../game/engine/performance.js';
import { game, work } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { glass } from '../ui/glass.js';
import { fa, faTime } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createHoverLayer, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const FORMATS = ['single', 'ep', 'album'];
const TYPE_KEYS = ['ONE', 'TWO', 'THREE'];
const PLATFORM_KEYS = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
const ROWS = 12;
const PLATFORM_COLS = 5;

export class ReleaseManageScene extends BaseScene {
  constructor() {
    super('ReleaseManage');
  }

  create(data) {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.from = data?.from === 'Studio' ? 'Studio' : 'Releases';
    this.type = 'single';
    this.ready = game.readyTracks;
    this.selected = new Set();
    for (const id of Array.isArray(data?.pick) ? data.pick : []) {
      if (this.ready.some((t) => t.id === id)) this.selected.add(id);
    }
    // Every platform the artist is on starts picked; tapping a chip takes
    // it off and at least one has to stay on to release.
    this.selectedPlatforms = new Set(game.joinedPlatforms().map((p) => p.id));
    this.noteText = null;
    this.noteTimer = null;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'مدیریت انتشار', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(
      this,
      0,
      0,
      'از ترک‌های Ready for Release سینگل، EP یا آلبوم بساز.',
      10.5,
      PAL.inkDim
    ).setOrigin(1, 0.5);

    // The format the ready tracks are gathered into.
    this.typeChips = FORMATS.map(
      (id) =>
        new Button(this, {
          text: releaseType(id).name,
          style: 'ghost',
          size: 11.5,
          height: 30,
          radius: 10,
          onPress: () => this.pickType(id)
        })
    );

    this.tracksTitle = label(this, 0, 0, 'ترک‌های آماده', 11.5, PAL.ink, '700').setOrigin(1, 0.5);
    this.trackCount = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0, 0.5);

    this.rows = [];
    for (let i = 0; i < ROWS; i += 1) {
      const row = {
        gfx: this.add.graphics(),
        check: this.add.image(0, 0, 'icon-check').setDisplaySize(12, 12),
        title: label(this, 0, 0, '', 12, PAL.ink, '600').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5),
        track: null,
        on: false
      };
      row.title.full = '';
      row.meta.full = '';
      row.zone.setInteractive({ useHandCursor: true });
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.toggle(row);
      });
      this.rows.push(row);
    }

    // The ready tracks scroll: only the rows on screen exist, and the next
    // batch loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.rows,
      rowH: 58,
      gap: 8,
      chunk: 10,
      key: () => 'ReleaseManage|ready',
      parts: (row) => [row.gfx, row.check, row.title, row.meta, row.zone],
      bind: (row, track) => this.bindRow(row, track),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.empty = createEmptyState(this, { icon: 'list-music' });
    this.empty.set('هنوز ترک آماده‌ی انتشار نداری.', 'توی Songs یه ترک رو تا Ready for Release ببر.');

    // The platforms the release goes out on: only the ones the artist has
    // an account on are offered.
    this.platformTitle = label(this, 0, 0, 'پلتفرم‌های انتشار', 11.5, PAL.ink, '700').setOrigin(1, 0.5);
    this.platformCount = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0, 0.5);
    this.joined = game.joinedPlatforms();
    this.platforms = this.joined;
    this.platformChips = this.platforms.map(
      (platform) =>
        new Button(this, {
          text: platform.name,
          style: 'ghost',
          size: 8.5,
          height: 25,
          radius: 8,
          onPress: () => this.togglePlatform(platform.id)
        })
    );

    this.note = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);
    this.note.full = '';

    this.continueBtn = new Button(this, {
      text: 'ادامه',
      icon: 'arrow-right',
      style: 'primary',
      size: 15,
      height: 50,
      onPress: () => this.continuePress()
    });

    // The hover light on every ready track and the loading skeleton the
    // screen opens on.
    this.hover = createHoverLayer(this);
    this.rows.forEach((row) => this.hover.attach(row.zone, () => row.rect, PAL.gold));

    beginLoad(this, {
      kind: 'rows',
      rowH: 58,
      ms: 420,
      reveal: () =>
        fadeIn(
          this,
          [
            this.tracksTitle,
            this.trackCount,
            this.platformTitle,
            this.platformCount,
            this.note,
            this.empty.container,
            ...revealParts(this.rows, (row) => this.list.rowParts(row))
          ],
          { duration: 300, gap: 12 }
        )
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-ENTER', () => this.continuePress());
    TYPE_KEYS.forEach((key, i) => {
      if (!FORMATS[i]) return;
      this.input.keyboard.on(`keydown-${key}`, () => this.pickType(FORMATS[i]));
    });
    this.platforms.forEach((platform, i) => {
      const key = PLATFORM_KEYS[i];
      if (!key) return;
      this.input.keyboard.on(`keydown-${key}`, () => this.togglePlatform(platform.id));
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start(this.from === 'Studio' ? 'Studio' : 'Releases');
  }

  pickType(id) {
    if (this.leaving || this.type === id) return;
    if (!FORMATS.includes(id)) return;
    this.type = id;
    const kind = releaseType(id);
    const ids = [...this.selected].filter((tid) => this.ready.some((t) => t.id === tid));
    this.selected = new Set(kind.max === Infinity ? ids : ids.slice(0, kind.max));
    this.noteText = null;
    this.noteTimer?.remove();
    this.noteTimer = null;
    feel('tick');
    click(0.7);
    this.refresh();
  }

  toggle(row) {
    if (this.leaving) return;
    if (!row || !row.track) return;
    const track = row.track;
    const kind = releaseType(this.type);

    if (this.selected.has(track.id)) {
      this.selected.delete(track.id);
      this.noteText = null;
      feel('tick');
      click(0.6);
      this.refresh();
      return;
    }

    if (this.selected.size >= kind.max) {
      if (kind.max === 1) {
        // A single holds one track, so picking another swaps it in.
        this.selected.clear();
      } else {
        feel('deny');
        this.showNote(`${kind.name} بیشتر از ${fa(kind.max)} ترک نداره.`);
        return;
      }
    }
    this.selected.add(track.id);
    this.noteText = null;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  togglePlatform(id) {
    if (this.leaving || !game.isJoined(id)) return;
    if (this.selectedPlatforms.has(id)) this.selectedPlatforms.delete(id);
    else this.selectedPlatforms.add(id);
    this.noteText = null;
    this.noteTimer?.remove();
    this.noteTimer = null;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  showNote(text) {
    this.noteText = text;
    this.refresh();
    this.noteTimer?.remove();
    this.noteTimer = this.time.delayedCall(2000, () => {
      this.noteTimer = null;
      this.noteText = null;
      this.refresh();
    });
  }

  /// Takes the picked ready tracks, the format and the platforms into the
  /// release builder, where the release is named, given its cover and then
  /// released through the same release day as every project.
  continuePress() {
    if (this.leaving) return;
    const kind = releaseType(this.type);
    const ids = [...this.selected].filter((id) => this.ready.some((t) => t.id === id));

    if (ids.length < kind.min) {
      feel('deny');
      this.showNote(
        ids.length === 0
          ? `برای ${kind.name} یه ترک آماده انتخاب کن.`
          : `${kind.name} حداقل ${fa(kind.min)} ترک لازم داره؛ ${fa(kind.min - ids.length)} ترک دیگه انتخاب کن.`
      );
      return;
    }

    const on = PLATFORMS.filter(
      (p) => game.isJoined(p.id) && this.selectedPlatforms.has(p.id)
    ).map((p) => p.id);
    if (on.length === 0) {
      feel('deny');
      this.showNote('حداقل یه پلتفرم برای انتشار انتخاب کن.');
      return;
    }

    work.project = {
      id: null,
      type: kind.id,
      name: '',
      cover: coverStyle(null).id,
      trackIds: ids,
      versions: {},
      parentId: null,
      platforms: on
    };
    this.leaving = true;
    feel('pick');
    click(0.9);
    this.scene.start('ProjectEdit');
  }

  refresh() {
    if (!this.mounted) return;
    this.hud.refresh();
    const ready = game.readyTracks;
    this.ready = ready;
    const kind = releaseType(this.type);

    // Only tracks still ready and still in the archive count as picked.
    this.selected = new Set([...this.selected].filter((id) => ready.some((t) => t.id === id)));
    const count = this.selected.size;
    const onPlatforms = this.platforms.filter(
      (p) => game.isJoined(p.id) && this.selectedPlatforms.has(p.id)
    );

    this.typeChips.forEach((chip, i) =>
      chip.setStyleKey(FORMATS[i] === this.type ? 'primary' : 'ghost')
    );
    this.trackCount.setText(ready.length ? `${fa(count)} از ${fa(ready.length)} ترک` : '');

    this.platformChips.forEach((chip, i) => {
      const platform = this.platforms[i];
      chip.setEnabled(game.isJoined(platform.id));
      chip.setStyleKey(onPlatforms.includes(platform) ? 'primary' : 'ghost');
      chip.text.setAlpha(game.isJoined(platform.id) ? 1 : 0.4);
    });
    this.platformCount.setText(`${fa(onPlatforms.length)} از ${fa(this.platforms.length)} پلتفرم`);

    this.empty.setVisible(ready.length === 0);
    this.continueBtn.setText(`ادامه · ساخت ${kind.name}`);
    this.continueBtn.setEnabled(ready.length > 0);

    // The line above the button: a hint when something is missing, and the
    // market of the genre otherwise, so the release day is read as it is.
    let text = this.noteText;
    let color = '#ff9a4d';
    if (!text) {
      if (count > 0 && count < kind.min) {
        text = `${kind.name} حداقل ${fa(kind.min)} ترک لازم داره؛ ${fa(kind.min - count)} ترک دیگه انتخاب کن.`;
        color = '#ffc94a';
      } else {
        const first = ready.find((t) => this.selected.has(t.id)) ?? null;
        const genre = first ? trackGenre(first) : game.genre ?? 'rap';
        const crowd = crowdFor(game, genre, game.day);
        if (crowd >= 0.5) {
          text = 'بازار این ژانر امروز شلوغه';
          color = '#ff9a4d';
        } else if (crowd >= 0.2) {
          text = 'امروز یه انتشار بزرگ هست';
          color = '#ffc94a';
        } else {
          text = 'بازار امروز خالیه';
          color = '#4fdc8b';
        }
      }
    }
    this.note.full = text;
    this.note.setText(text);
    this.note.setColor(color);

    this.list.setItems(ready);
    this.layout(this.view);
  }

  bindRow(row, track) {
    row.track = track;
    const on = this.selected.has(track.id);
    row.on = on;
    row.title.full = track.title;
    row.title.setText(track.title);
    row.title.setColor(on ? '#ffc94a' : PAL.ink);
    row.meta.full = `کیفیت ${fa(track.quality)} · ${faTime(game.trackSeconds(track))}`;
    row.meta.setText(row.meta.full);
    row.check.setVisible(on);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    const w = c.right - c.left;
    const short = view.height < 640;
    const narrow = view.width < 340;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(narrow ? 15 : 17);
    this.sub.setFontSize(narrow ? 8.5 : 10.5);
    this.fit(this.sub, this.sub.text, w);

    // The format chips: single, EP and album across the top.
    const typeGap = 6;
    const typeH = short ? 28 : 32;
    const typeY = c.top + (short ? 64 : 68);
    const typeW = (w - typeGap * (FORMATS.length - 1)) / FORMATS.length;
    this.typeChips.forEach((chip, i) => {
      chip.setPosition(c.right - typeW / 2 - i * (typeW + typeGap), typeY);
      chip.setSize(typeW, typeH);
      chip.text.setFontSize(typeW < 100 ? 10.5 : 11.5);
    });

    // The ready tracks list, between the formats and the platforms.
    const tracksHeaderY = typeY + typeH / 2 + (short ? 14 : 18);
    this.tracksTitle.setPosition(c.right, tracksHeaderY);
    this.trackCount.setPosition(c.left, tracksHeaderY);
    this.tracksTitle.setFontSize(narrow ? 10.5 : 11.5);
    this.trackCount.setFontSize(narrow ? 8.5 : 9.5);

    // The foot: the button to the builder, the note over it, the platform
    // chips over that.
    const btnH = short ? 44 : 50;
    const btnY = c.top + c.height - 10 - btnH / 2;
    this.continueBtn.setPosition(cx, btnY);
    this.continueBtn.setSize(w, btnH);
    this.continueBtn.text.setFontSize(narrow ? 12 : short ? 13 : 15);

    const noteY = btnY - btnH / 2 - 12;
    this.note.setPosition(cx, noteY);
    let noteSize = narrow ? 8.5 : 9.5;
    this.note.setFontSize(noteSize);
    while (this.note.width > w && noteSize > 7) {
      noteSize -= 0.5;
      this.note.setFontSize(noteSize);
    }

    const chipGap = 5;
    const chipH = 25;
    const rowsOfChips = Math.max(1, Math.ceil(this.platformChips.length / PLATFORM_COLS));
    const gridBottom = noteY - 14;
    const gridTop = gridBottom - rowsOfChips * chipH - (rowsOfChips - 1) * chipGap;
    const platformTitleY = gridTop - 12;

    this.platformTitle.setPosition(c.right, platformTitleY);
    this.platformCount.setPosition(c.left, platformTitleY);
    this.platformTitle.setFontSize(narrow ? 10.5 : 11.5);
    this.platformCount.setFontSize(narrow ? 8.5 : 9.5);

    const chipW = (w - chipGap * (PLATFORM_COLS - 1)) / PLATFORM_COLS;
    this.platformChips.forEach((chip, i) => {
      const col = i % PLATFORM_COLS;
      const row = Math.floor(i / PLATFORM_COLS);
      const x = c.right - chipW / 2 - col * (chipW + chipGap);
      const y = gridTop + row * (chipH + chipGap) + chipH / 2;
      chip.setPosition(x, y);
      chip.setSize(chipW, chipH);
      this.fitChip(chip, chip.text.text, chipW - 8, narrow ? 7.2 : 8.2);
    });

    // The list fills what is left between the format chips and the
    // platforms, and sits still when no ready track is in the archive.
    const listTop = tracksHeaderY + 14;
    const listBottom = platformTitleY - 16;
    this.empty.place(cx, (listTop + listBottom) / 2, w - 44);
    this.hover.clear();
    const rowH = short ? 50 : 58;
    if (this.skeleton) {
      this.skeleton.place({ left: c.left, right: c.right, top: listTop, bottom: listBottom }, { kind: 'rows', rowH });
    }
    this.list.configure({
      top: listTop,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH,
      gap: 8,
      active: true
    });
  }

  layoutRow(row, left, y, w, rowH) {
    const midY = y + rowH / 2;
    const on = row.on;
    row.rect = { left, top: y, width: w, height: rowH, radius: 13 };

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 13, {
      tint: PAL.glass,
      alpha: on ? 0.86 : 0.72,
      edge: on ? PAL.gold : PAL.glassEdge,
      edgeAlpha: on ? 0.8 : 0.3,
      glow: on ? PAL.gold : 0,
      glowAlpha: 0.12,
      lift: false
    });

    const bx = left + 20;
    row.gfx.fillStyle(on ? PAL.gold : PAL.panelAlt, 1);
    row.gfx.fillRoundedRect(bx - 10, midY - 10, 20, 20, 6);
    row.gfx.lineStyle(1.6, on ? PAL.gold : PAL.stroke, 1);
    row.gfx.strokeRoundedRect(bx - 10, midY - 10, 20, 20, 6);

    row.check.setPosition(bx, midY);
    if (on) row.check.setTint(PAL.goldInk);

    row.title.setPosition(left + w - 14, midY - 8);
    row.meta.setPosition(left + w - 14, midY + 9);
    this.fit(row.title, row.title.full ?? row.title.text, w - 60);
    this.fit(row.meta, row.meta.full ?? row.meta.text, w - 60);

    fitZone(row.zone, left + w / 2, midY, w, rowH);
  }

  /// Shrinks a chip's label to fit rather than let it spill out of the
  /// chip, and trims it only when even the smallest type would not fit.
  fitChip(chip, text, maxW, base) {
    let size = base;
    chip.text.setText(text);
    chip.text.setFontSize(size);
    while (size > 6.5 && chip.text.width > maxW) {
      size = Math.max(6.5, size - 0.4);
      chip.text.setFontSize(size);
    }
    if (chip.text.width <= maxW) return;
    let short = text;
    while (short.length > 2 && chip.text.width > maxW) {
      short = short.slice(0, -1);
      chip.text.setText(`${short}…`);
    }
  }

  fit(textObj, full, maxW) {
    const text = full ?? '';
    textObj.setText(text);
    if (textObj.width <= maxW) return;
    let short = text;
    while (short.length > 6 && textObj.width > maxW) {
      short = short.slice(0, -2);
      textObj.setText(`${short}…`);
    }
  }
}
