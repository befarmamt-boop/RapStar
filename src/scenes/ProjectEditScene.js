// The release builder: the name, the cover, and the tracks on it in the order
// they run. A track's length is shown on its line and the whole release's
// length is added up as tracks go in. Everything is held while the track picker
// is open, so nothing typed before it is lost.

import { PAL } from '../game/palette.js';
import { COVER_STYLES, nextVersion, releaseType, versionChip } from '../game/releases.js';
import { game, work } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { glass } from '../ui/glass.js';
import { createCover } from '../ui/cover.js';
import { createNameField } from '../ui/nameField.js';
import { fa, faTime, songStatusWord } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const ROWS = 10;

export class ProjectEditScene extends BaseScene {
  constructor() {
    super('ProjectEdit');
  }

  create(data) {
    if (data?.id !== undefined && data?.id !== null) {
      const found = game.projectById(data.id);
      if (!found || found.state !== 'draft') {
        this.scene.start('Releases');
        return;
      }
      // Opening an existing draft: its own data is what is edited, not
      // whatever a previous visit left behind.
      work.project = {
        id: found.id,
        type: found.type,
        name: found.name,
        cover: found.cover,
        trackIds: [...found.trackIds],
        versions: { ...found.versions },
        parentId: found.parentId,
        platforms: [...(found.platforms ?? [])]
      };
    }
    if (!work.project) {
      this.scene.start('Releases');
      return;
    }

    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.p = work.project;
    this.kind = releaseType(this.p.type);
    this.page = 0;
    this.hintTimer = null;
    this.infoText = '';
    this.infoColor = PAL.inkDim;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.leave()
    });

    this.heading = label(
      this,
      0,
      0,
      this.p.id === null ? 'پروژه جدید' : 'ویرایش پروژه',
      17,
      PAL.ink,
      '700'
    ).setOrigin(1, 0.5);

    this.field = createNameField({
      placeholder: 'اسم پروژه',
      onEnter: () => this.saveProject()
    });
    this.field.value = this.p.name || `${this.kind.name} ${game.albums.length + 1}`;

    this.coverGfx = this.add.graphics();
    this.cover = createCover(this, 'project-cover', 360);
    this.photo = this.add.image(0, 0, 'project-cover');

    this.info = label(this, 0, 0, '', 10.5, PAL.inkDim, '600').setOrigin(1, 0.5);

    this.styles = COVER_STYLES.map(
      (style) =>
        new Button(this, {
          text: style.name,
          style: 'ghost',
          size: 10,
          height: 32,
          radius: 10,
          onPress: () => this.pickCover(style.id)
        })
    );

    this.tracksTitle = label(this, 0, 0, 'ترک‌ها', 12, PAL.ink, '700').setOrigin(1, 0.5);

    this.addBtn = new Button(this, {
      text: 'افزودن',
      icon: 'plus',
      style: 'ghost',
      size: 11,
      height: 28,
      radius: 9,
      onPress: () => this.addTracks()
    });

    this.rows = [];
    for (let i = 0; i < ROWS; i += 1) {
      const row = {
        gfx: this.add.graphics(),
        number: label(this, 0, 0, '', 10, PAL.ink, '700').setOrigin(0.5),
        title: label(this, 0, 0, '', 11.5, PAL.ink, '600').setOrigin(1, 0.5),
        duration: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        at: -1,
        trackId: null,
        track: null,
        titleText: ''
      };
      row.up = new Button(this, {
        text: '↑',
        style: 'ghost',
        size: 14,
        height: 26,
        radius: 8,
        onPress: () => this.move(row, -1)
      });
      row.down = new Button(this, {
        text: '↓',
        style: 'ghost',
        size: 14,
        height: 26,
        radius: 8,
        onPress: () => this.move(row, 1)
      });
      row.remove = new Button(this, {
        text: '✕',
        style: 'ghost',
        size: 13,
        height: 26,
        radius: 8,
        onPress: () => this.removeRow(row)
      });
      row.version = new Button(this, {
        text: '',
        style: 'ghost',
        size: 9,
        height: 22,
        radius: 8,
        onPress: () => this.cycleVersionRow(row)
      });
      this.rows.push(row);
    }

    // The track list scrolls: only the rows on screen exist, and the next
    // batch loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.rows,
      rowH: 52,
      gap: 6,
      chunk: 10,
      key: () => `ProjectEdit|${this.p?.id ?? 'new'}`,
      parts: (row) => [
        row.gfx,
        row.number,
        ...this.buttonParts(row.up),
        ...this.buttonParts(row.down),
        ...this.buttonParts(row.remove),
        ...this.buttonParts(row.version),
        row.title,
        row.duration
      ],
      bind: (row, trackId, index) => this.bindRow(row, trackId, index),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.empty = createEmptyState(this, { icon: 'list-music' });
    this.empty.set('هنوز ترکی روش نیست.', 'با «افزودن» از ترک‌های آماده یا منتشرشده اضافه کن.');

    this.saveBtn = new Button(this, {
      text: 'ذخیره',
      icon: 'save',
      style: 'primary',
      size: 16,
      height: 50,
      onPress: () => this.saveProject()
    });

    this.onInput = () => this.paintCover();
    this.field.el.addEventListener('input', this.onInput);
    this.events.once('shutdown', () => {
      this.field.el.removeEventListener('input', this.onInput);
      this.field.destroy();
    });

    beginLoad(this, {
      kind: 'rows',
      rowH: 52,
      ms: 420,
      reveal: () =>
        fadeIn(
          this,
          [
            this.heading,
            this.info,
            this.tracksTitle,
            this.empty.container,
            ...revealParts(this.rows, (row) => this.list.rowParts(row))
          ],
          { duration: 300, gap: 12 }
        )
    });

    this.input.keyboard.on('keydown-ESC', () => this.leave());
    this.input.keyboard.on('keydown-ENTER', () => this.saveProject());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  leave() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.field.el.blur();

    const id = this.p.id;
    if (id === null) {
      // A project that was never saved is dropped with its screen.
      work.project = null;
      this.scene.start('Releases');
      return;
    }
    this.scene.start('Project', { id });
  }

  pickCover(id) {
    if (this.p.cover === id) return;
    this.p.cover = id;
    feel('tick');
    click(0.6);
    this.paintCover();
    this.refresh();
  }

  paintCover() {
    this.cover.show(this.p.cover, this.field.value || this.kind.name);
  }

  buttonParts(btn) {
    return [btn?.gfx, btn?.text, btn?.icon, btn?.zone].filter(Boolean);
  }

  addTracks() {
    if (this.leaving) return;
    const room = this.kind.max - this.p.trackIds.length;
    if (room <= 0) {
      feel('deny');
      this.showHint(`${this.kind.name} فقط ${fa(this.kind.max)} ترک داره.`);
      return;
    }
    this.p.name = this.field.value;
    this.leaving = true;
    feel('pick');
    this.scene.start('ProjectPick');
  }

  move(row, dir) {
    if (!row || row.at < 0) return;
    const at = row.at;
    const to = at + dir;
    const ids = this.p.trackIds;
    if (at < 0 || to < 0 || at >= ids.length || to >= ids.length) {
      feel('deny');
      return;
    }
    [ids[at], ids[to]] = [ids[to], ids[at]];
    feel('tick');
    click(0.6);
    this.refresh();
  }

  removeRow(row) {
    if (!row || row.at < 0) return;
    const at = row.at;
    if (at >= this.p.trackIds.length) return;
    this.p.trackIds.splice(at, 1);
    feel('deny');
    this.refresh();
  }

  cycleVersionRow(row) {
    if (!row || !row.trackId) return;
    const trackId = row.trackId;
    const now = this.p.versions[trackId] ?? 'original';
    const next = nextVersion(now);
    if (next === 'original') delete this.p.versions[trackId];
    else this.p.versions[trackId] = next;
    feel('tick');
    click(0.7);
    this.refresh();
  }

  saveProject() {
    if (this.leaving) return;
    this.p.name = this.field.value;

    if (this.p.trackIds.length < this.kind.min) {
      feel('deny');
      const short = this.kind.min - this.p.trackIds.length;
      this.showHint(
        `${this.kind.name} حداقل ${fa(this.kind.min)} ترک لازم داره؛ ${fa(short)} ترک دیگه اضافه کن.`
      );
      return;
    }

    const saved =
      this.p.id === null ? game.createProject(this.p) : game.updateProject(this.p.id, this.p);

    if (!saved) {
      feel('deny');
      this.showHint('این پروژه ذخیره نشد.');
      return;
    }

    this.leaving = true;
    feel('pick');
    click(0.9);
    this.field.el.blur();
    work.project = null;
    this.scene.start('Project', { id: saved.id });
  }

  showHint(text) {
    this.infoText = text;
    this.infoColor = '#ff9a4d';
    this.refresh();
    this.hintTimer?.remove();
    this.hintTimer = this.time.delayedCall(2200, () => {
      this.hintTimer = null;
      this.infoText = '';
      this.infoColor = PAL.inkDim;
      this.refresh();
    });
  }

  infoLine() {
    const parent =
      this.kind.parent && this.p.parentId !== null ? game.projectById(this.p.parentId) : null;
    const parts = [this.kind.name];
    if (parent) parts.push(`از «${parent.name}»`);
    parts.push(`${fa(this.p.trackIds.length)} ترک`);
    parts.push(faTime(this.p.tracksSeconds ?? 0));
    return parts.join(' · ');
  }

  refresh() {
    // The release's own length: every track on it added up.
    this.p.tracksSeconds = this.p.trackIds.reduce((sum, id) => {
      const track = game.tracks.find((t) => t.id === id);
      return track ? sum + game.trackSeconds(track) : sum;
    }, 0);

    this.paintCover();

    if (this.infoText) {
      this.info.setText(this.infoText);
      this.info.setColor(this.infoColor);
    } else {
      this.info.setText(this.infoLine());
      this.info.setColor(PAL.inkDim);
    }

    const full = this.p.trackIds.length >= this.kind.max;
    this.addBtn.setEnabled(!full);
    this.addBtn.setText(full ? 'پر شد' : 'افزودن');

    this.empty.setVisible(this.p.trackIds.length === 0);
    this.hud.refresh();
    this.list.setItems(this.p.trackIds);
    this.layout(this.view);
  }

  bindRow(row, trackId, index) {
    const track = game.tracks.find((t) => t.id === trackId) ?? null;
    row.at = index;
    row.trackId = trackId;
    row.track = track;
    row.visible = Boolean(track);
    if (!track) return;

    const version = this.p.versions[trackId] ?? 'original';
    row.titleText = game.trackNameWithVersion(track, version);
    row.duration.setText(
      track.state === 'ready'
        ? `${songStatusWord(track.status ?? 'ready')} · ${faTime(game.trackSeconds(track))}`
        : faTime(game.trackSeconds(track))
    );
    row.version.setText(versionChip(version));
    row.version.setStyleKey(version === 'original' ? 'ghost' : 'accent');
    row.up.setEnabled(index > 0);
    row.down.setEnabled(index < this.p.trackIds.length - 1);
    row.number.setText(fa(index + 1));
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.heading.setFontSize(view.width < 340 ? 14 : 17);

    // The cover thumb sits beside the name, so the name is typed and the cover
    // is looked at in one place.
    const cover = Math.min(54, c.right - c.left - 150);
    const rowTop = c.top + 38;
    this.coverGfx.clear();
    glass(this.coverGfx, c.left, rowTop, cover, cover, 12, {
      tint: PAL.glass,
      alpha: 0.82,
      edge: this.kind.color,
      edgeAlpha: 0.6,
      lift: false
    });
    this.photo.setPosition(c.left + cover / 2, rowTop + cover / 2);
    this.photo.setDisplaySize(cover - 8, cover - 8);

    const fieldLeft = c.left + cover + 10;
    const fieldW = c.right - fieldLeft;
    this.field.place(fieldLeft + fieldW / 2, rowTop + cover / 2, fieldW, view.zoom);

    this.info.setPosition(c.right, rowTop + cover + 14);
    this.info.setFontSize(view.width < 340 ? 9 : 10.5);

    const styleGap = 5;
    const styleW = (c.right - c.left - styleGap * (this.styles.length - 1)) / this.styles.length;
    const styleY = rowTop + cover + 26 + 16;
    this.styles.forEach((button, i) => {
      const x = c.right - styleW / 2 - i * (styleW + styleGap);
      button.setPosition(x, styleY);
      button.setSize(styleW, 32);
      button.text.setFontSize(view.width < 340 ? 9 : 10);
      button.setStyleKey(this.p.cover === COVER_STYLES[i].id ? 'primary' : 'ghost');
    });

    // The tracks header: the title at the right and the add button at the left.
    const headerY = styleY + 16 + 16;
    this.tracksTitle.setPosition(c.right, headerY);

    const addW = 82;
    this.addBtn.setPosition(c.left + addW / 2, headerY);
    this.addBtn.setSize(addW, 28);
    this.addBtn.text.setFontSize(view.width < 340 ? 10 : 11);

    const saveH = 50;
    const saveY = c.top + c.height - 12 - saveH / 2;
    this.saveBtn.setPosition(cx, saveY);
    this.saveBtn.setSize(c.right - c.left, saveH);
    this.saveBtn.text.setFontSize(view.width < 340 ? 14 : 16);

    const rowsTop = headerY + 18;
    const rowsBottom = saveY - saveH / 2 - 10;

    this.empty.place(cx, (rowsTop + rowsBottom) / 2, c.right - c.left - 44);

    const short = view.height < 640;
    const rowH = short ? 46 : 54;
    if (this.skeleton) {
      this.skeleton.place({ left: c.left, right: c.right, top: rowsTop, bottom: rowsBottom }, { kind: 'rows', rowH });
    }
    this.list.configure({
      top: rowsTop,
      bottom: rowsBottom,
      left: c.left,
      right: c.right,
      rowH,
      gap: 6,
      active: true
    });
  }

  layoutRow(row, left, y, w, rowH) {
    if (!row.track) {
      row.gfx.clear();
      return;
    }
    const midY = y + rowH / 2;

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 12, {
      tint: PAL.glass,
      alpha: 0.82,
      lift: false
    });

    // The order the track runs in, in a small disc at the far left.
    const discX = left + 15;
    row.gfx.fillStyle(PAL.panelAlt, 1);
    row.gfx.fillCircle(discX, midY, 10);
    row.gfx.lineStyle(1, this.kind.color, 0.8);
    row.gfx.strokeCircle(discX, midY, 10);
    row.number.setPosition(discX, midY);

    row.up.setPosition(left + 40, midY);
    row.down.setPosition(left + 66, midY);
    row.remove.setPosition(left + 92, midY);
    row.up.setSize(24, 26);
    row.down.setSize(24, 26);
    row.remove.setSize(24, 26);

    const versionW = Math.min(58, w * 0.2);
    row.version.setPosition(left + 106 + versionW / 2, midY);
    row.version.setSize(versionW, 22);
    row.version.text.setFontSize(this.view.width < 340 ? 8 : 9);

    const labelRight = left + w - 10;
    const labelW = Math.max(60, labelRight - left - 118 - versionW);
    this.fitLabel(row.title, row.titleText ?? '', labelW);
    row.title.setPosition(labelRight, y + rowH * 0.32);
    row.duration.setPosition(labelRight, y + rowH * 0.68);
  }

  /// Cuts a long track name down with an ellipsis so it never runs over the
  /// buttons beside it.
  fitLabel(textObj, text, maxW) {
    textObj.setText(text);
    if (textObj.width <= maxW) return;
    let short = text;
    while (short.length > 4 && textObj.width > maxW) {
      short = short.slice(0, -2);
      textObj.setText(`${short}…`);
    }
  }
}