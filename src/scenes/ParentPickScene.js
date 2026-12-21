// A deluxe edition is the special version of a release, not a format of its
// own. This is where the artist names the release it extends: its tracks come
// along as the first ones on the deluxe, and its sales carry the new edition.

import { PAL } from '../game/palette.js';
import { game, work } from '../game/session.js';
import { releaseType } from '../game/releases.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { glass } from '../ui/glass.js';
import { createCover } from '../ui/cover.js';
import { fa, faShort, faTime } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createHoverLayer, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const ROWS = 12;
const ROW_COVER = 132;

export class ParentPickScene extends BaseScene {
  constructor() {
    super('ParentPick');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.page = 0;
    this.rowsTop = undefined;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'ادامه‌ی کدوم انتشار؟', 16, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(
      this,
      0,
      0,
      'دلاکس، نسخه‌ی ویژه‌ی یه انتشار منتشرشده‌ست.',
      10,
      PAL.inkDim
    ).setOrigin(1, 0.5);

    this.rows = [];
    for (let i = 0; i < ROWS; i += 1) {
      this.rows.push({
        gfx: this.add.graphics(),
        cover: createCover(this, `parent-thumb-${i}`, ROW_COVER),
        photo: this.add.image(0, 0, `parent-thumb-${i}`),
        badge: label(this, 0, 0, '', 9, '#130c1c', '700').setOrigin(0.5),
        name: label(this, 0, 0, '', 13, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkDim).setOrigin(1, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      });
      this.rows[i].zone.setInteractive({ useHandCursor: true });
      this.rows[i].zone.on('pointerup', () => {
        if (this.tapOk()) this.pick(this.rows[i]);
      });
    }

    // The releases scroll: only the rows on screen exist, and the next
    // batch loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.rows,
      rowH: 64,
      gap: 8,
      chunk: 8,
      key: () => 'ParentPick',
      parts: (row) => [row.gfx, row.photo, row.badge, row.name, row.meta, row.zone],
      bind: (row, project) => this.bindRow(row, project),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.empty = createEmptyState(this, { icon: 'library-big' });
    this.empty.set('هنوز انتشار منتشرشده‌ای نداری.', 'اول یه انتشار رو کامل کن تا دلاکسش رو بسازی.');
    this.hover = createHoverLayer(this);
    this.rows.forEach((row) => this.hover.attach(row.zone, () => row.rect, PAL.violetHi));

    beginLoad(this, {
      kind: 'rows',
      rowH: 64,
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

    this.input.keyboard.on('keydown-ESC', () => this.backPress());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  get parents() {
    return game.albums.filter((p) => p.state === 'released');
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('ReleaseType');
  }

  pick(row) {
    if (this.leaving) return;
    if (!row || !row.project) return;

    // The parent's tracks and their versions come first on the deluxe; the
    // player can still add or drop some before saving.
    work.project = {
      id: null,
      type: 'deluxe',
      name: '',
      cover: row.project.cover,
      trackIds: [...row.project.trackIds],
      versions: { ...row.project.versions },
      parentId: row.project.id
    };
    this.leaving = true;
    feel('pick');
    click(0.8);
    this.scene.start('ProjectEdit');
  }

  refresh() {
    this.hud.refresh();
    const parents = this.parents;

    this.empty.setVisible(parents.length === 0);
    this.list.setItems(parents);
    this.layout(this.view);
  }

  bindRow(row, project) {
    row.project = project;
    const kind = releaseType(project.type);
    row.cover.show(project.cover, project.name);
    row.badge.setText(kind.name);
    row.name.setText(project.name);
    row.name.full = project.name;
    row.meta.setText(
      `${fa(project.trackIds.length)} ترک · ${faTime(game.projectSeconds(project))} · ${faShort(project.stats.sales)} فروش`
    );
    row.meta.full = row.meta.text;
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

    this.rowsTop = c.top + 62;
    this.rowsBottom = c.top + c.height - 8;
    this.empty.place(cx, (this.rowsTop + this.rowsBottom) / 2, c.right - c.left - 44);
    this.hover.clear();

    const short = view.height < 640;
    const rowH = short ? 56 : 66;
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
    row.rect = { left, top: y, width: w, height: rowH, radius: 13 };
    const kind = releaseType(row.project.type);
    const cover = Math.min(rowH - 12, 48);

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 13, {
      tint: PAL.glass,
      alpha: 0.82,
      edge: kind.color,
      edgeAlpha: 0.45,
      glow: kind.color,
      glowAlpha: 0.08,
      lift: false
    });

    const badgeW = Math.min(64, Math.max(46, w * 0.22));
    const badgeX = left + 8 + cover + 8;
    row.gfx.fillStyle(kind.color, 0.95);
    row.gfx.fillRoundedRect(badgeX, y + 12, badgeW, 18, 9);
    row.badge.setPosition(badgeX + badgeW / 2, y + 21);
    row.badge.setText(kind.name);
    row.badge.setFontSize(w < 290 ? 8 : 9);

    row.photo.setDisplaySize(cover, cover);
    row.photo.setPosition(left + 8 + cover / 2, midY);

    row.name.setPosition(left + w - 12, midY - 9);
    row.meta.setPosition(left + w - 12, midY + 10);
    row.meta.setFontSize(this.view.width < 340 ? 8.5 : 9.5);
    this.fit(row.name, row.name.full ?? row.name.text, w - 94);
    this.fit(row.meta, row.meta.full ?? row.meta.text, w - 94);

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