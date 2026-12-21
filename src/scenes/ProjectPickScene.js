// Adding tracks to a release that is still a draft: the tracks ready for
// release and the ones already out that are not already on it are offered,
// each with its length and the version it is in. A single only holds one,
// an EP only six, an album as many as the artist has.

import { PAL } from '../game/palette.js';
import { releaseType } from '../game/releases.js';
import { game, work } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { glass } from '../ui/glass.js';
import { fa, faTime, songStatusHex, songStatusWord } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createHoverLayer, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const ROWS = 10;

export class ProjectPickScene extends BaseScene {
  constructor() {
    super('ProjectPick');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.page = 0;
    this.selected = new Set();
    this.rowsTop = undefined;

    if (!work.project) {
      this.mounted = false;
      this.scene.start('Releases');
      return;
    }
    this.p = work.project;
    this.kind = releaseType(this.p.type);

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'افزودن ترک', 16, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, '', 10, PAL.inkDim).setOrigin(1, 0.5);

    this.rows = [];
    for (let i = 0; i < ROWS; i += 1) {
      const row = {
        gfx: this.add.graphics(),
        check: this.add.image(0, 0, 'icon-check').setDisplaySize(12, 12),
        title: label(this, 0, 0, '', 12, PAL.ink, '600').setOrigin(1, 0.5),
        duration: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      };
      row.zone.setInteractive({ useHandCursor: true });
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.toggle(row);
      });
      this.rows.push(row);
    }

    // The track list scrolls: only the rows on screen exist, and the next
    // batch loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.rows,
      rowH: 62,
      gap: 8,
      chunk: 10,
      key: () => `ProjectPick|${this.p?.id ?? 'new'}`,
      parts: (row) => [row.gfx, row.check, row.title, row.duration, row.zone],
      bind: (row, track) => this.bindRow(row, track),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.empty = createEmptyState(this, { icon: 'list-music' });
    this.empty.set('ترک دیگه‌ای نمونده که به این پروژه اضافه کنی.', 'توی Songs یه ترک تازه بساز یا آماده کن.');

    this.hover = createHoverLayer(this);
    this.rows.forEach((row) => this.hover.attach(row.zone, () => row.rect, PAL.gold));

    beginLoad(this, {
      kind: 'rows',
      rowH: 62,
      ms: 420,
      reveal: () =>
        fadeIn(
          this,
          [
            this.heading,
            this.sub,
            this.empty.container,
            ...revealParts(this.rows, (row) => this.list.rowParts(row))
          ],
          { duration: 300, gap: 12 }
        )
    });

    this.addBtn = new Button(this, {
      text: 'اضافه کن',
      icon: 'plus',
      style: 'primary',
      size: 15,
      height: 50,
      onPress: () => this.confirm()
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-ENTER', () => this.confirm());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  /// Room left on the release. A single holds one track, an EP six, and an
  /// album as many as the artist has.
  room() {
    return this.kind.max - this.p.trackIds.length;
  }

  /// What can still go on the release: every track that is ready for
  /// release or already out and not on it yet. A track still being made is
  /// not offered until it is ready for release.
  availableTracks() {
    const on = new Set(this.p.trackIds);
    return game.tracks.filter(
      (t) => !on.has(t.id) && (t.state !== 'ready' || (t.status ?? 'ready') === 'ready')
    );
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('ProjectEdit');
  }

  toggle(row) {
    if (this.leaving) return;
    if (!row || !row.track) return;
    const track = row.track;

    if (this.selected.has(track.id)) {
      this.selected.delete(track.id);
    } else {
      if (this.selected.size >= this.room()) {
        feel('deny');
        return;
      }
      this.selected.add(track.id);
    }
    feel('tick');
    click(0.6);
    this.refresh();
  }

  confirm() {
    if (this.leaving) return;
    if (this.selected.size === 0) {
      feel('deny');
      return;
    }

    // Picked in the order they were chosen, and never past what the kind of
    // release holds.
    let room = this.room();
    for (const id of this.selected) {
      if (room <= 0 || this.p.trackIds.length >= this.kind.max) break;
      this.p.trackIds.push(id);
      room -= 1;
    }

    this.leaving = true;
    feel('pick');
    click(0.8);
    this.scene.start('ProjectEdit');
  }

  refresh() {
    this.hud.refresh();
    const tracks = this.availableTracks();
    const room = this.room();

    this.sub.setText(
      room <= 0
        ? `${this.kind.name} جا برای ترک دیگه نداره.`
        : room === Infinity
          ? `${this.kind.name} · هر چند تا بخوای می‌تونی انتخاب کنی.`
          : `${this.kind.name} · ${fa(room)} جا برای ترک مونده.`
    );
    this.sub.full = this.sub.text;

    this.empty.set(
      room <= 0
        ? `${this.kind.name} پر شده؛ برای ترک‌های بیشتر یه پروژه‌ی دیگه بساز.`
        : 'ترک دیگه‌ای نمونده که به این پروژه اضافه کنی.',
      room <= 0 ? 'می‌تونی از صفحه‌ی پروژه ترک‌ها رو جابه‌جا کنی.' : 'توی Songs یه ترک تازه بساز یا آماده کن.'
    );
    this.empty.setVisible(tracks.length === 0);

    this.addBtn.setEnabled(this.selected.size > 0 && room > 0);
    this.addBtn.setText(
      this.selected.size > 0 ? `اضافه کن · ${fa(this.selected.size)}` : 'اضافه کن'
    );

    this.list.setItems(tracks);
    this.layout(this.view);
  }

  bindRow(row, track) {
    row.track = track;
    const on = this.selected.has(track.id);
    row.on = on;
    const ready = track.state === 'ready';
    const status = track.status ?? 'ready';
    row.title.full =
      this.p.versions[track.id] ? game.trackNameWithVersion(track, this.p.versions[track.id]) : track.title;
    row.title.setText(row.title.full);
    row.title.setColor(ready ? songStatusHex(status) : PAL.ink);
    row.duration.setText(
      ready
        ? `${songStatusWord(status)} · ${faTime(game.trackSeconds(track))}`
        : faTime(game.trackSeconds(track))
    );
    row.check.setVisible(on);
  }

  layout(view) {
    if (!this.mounted) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 14 : 16);
    this.sub.setFontSize(view.width < 340 ? 9 : 10);

    const addH = 50;
    const addY = c.top + c.height - 12 - addH / 2;
    this.addBtn.setPosition(cx, addY);
    this.addBtn.setSize(c.right - c.left, addH);
    this.addBtn.text.setFontSize(view.width < 340 ? 13 : 15);

    this.rowsTop = c.top + 62;
    this.rowsBottom = addY - addH / 2 - 16;

    this.empty.place(cx, (this.rowsTop + this.rowsBottom) / 2, c.right - c.left - 44);
    this.hover.clear();

    const short = view.height < 640;
    const rowH = short ? 54 : 64;
    if (this.skeleton) {
      this.skeleton.place(
        { left: c.left, right: c.right, top: this.rowsTop, bottom: this.rowsBottom },
        { kind: 'rows', rowH }
      );
    }
    this.list.configure({
      top: this.rowsTop,
      bottom: this.rowsBottom,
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
    row.duration.setPosition(left + w - 14, midY + 9);
    this.fit(row.title, row.title.full ?? row.title.text, w - 60);

    fitZone(row.zone, left + w / 2, midY, w, rowH);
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