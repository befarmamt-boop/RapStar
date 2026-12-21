// The release library: every project the artist has gathered, drafts and
// released alike. A released project stays here for good, with the kind of
// release written on it.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { releaseType } from '../game/releases.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { createCover } from '../ui/cover.js';
import { fa, faShort, faTime } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { fitZone } from '../ui/zone.js';
import { glass } from '../ui/glass.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createHoverLayer, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const ROWS = 12;
const ROW_COVER = 132;

export class ReleasesScene extends BaseScene {
  constructor() {
    super('Releases');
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

    this.heading = label(this, 0, 0, 'انتشارها', 17, PAL.ink, '700').setOrigin(1, 0.5);

    // Release Management: where the tracks saved as ready for release are
    // turned into a single, an EP or an album and sent out.
    this.manage = new Button(this, {
      text: 'مدیریت انتشار',
      icon: 'sparkles',
      style: 'primary',
      size: 13,
      height: 46,
      onPress: () => this.managePress()
    });

    this.newProject = new Button(this, {
      text: 'پروژه جدید',
      icon: 'plus',
      style: 'ghost',
      size: 13,
      height: 46,
      onPress: () => this.newPress()
    });

    this.sectionTitle = label(this, 0, 0, 'کتابخانه انتشارها', 11, PAL.inkDim).setOrigin(1, 0.5);

    this.rows = [];
    for (let i = 0; i < ROWS; i += 1) {
      this.rows.push({
        gfx: this.add.graphics(),
        cover: createCover(this, `release-thumb-${i}`, ROW_COVER),
        photo: this.add.image(0, 0, `release-thumb-${i}`),
        badge: label(this, 0, 0, '', 9, '#130c1c', '700').setOrigin(0.5),
        name: label(this, 0, 0, '', 13, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkDim).setOrigin(1, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      });
      this.rows[i].zone.setInteractive({ useHandCursor: true });
      this.rows[i].zone.on('pointerup', () => {
        if (this.tapOk()) this.open(this.rows[i]);
      });
    }

    // The release library scrolls: only the rows on screen exist, and the
    // next batch loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.rows,
      rowH: 84,
      gap: 8,
      chunk: 8,
      key: () => 'Releases',
      parts: (row) => [row.gfx, row.photo, row.badge, row.name, row.meta, row.zone],
      bind: (row, project) => this.bindRow(row, project),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.empty = createEmptyState(this, { icon: 'library-big' });
    this.empty.set('هنوز پروژه‌ای نساختی.', 'با «مدیریت انتشار» اولین سینگل یا آلبومت رو بساز.');

    // The hover light on every release and the skeleton the library opens on.
    this.hover = createHoverLayer(this);
    this.rows.forEach((row) => this.hover.attach(row.zone, () => row.rect, () => row.kindColor || PAL.violetHi));

    beginLoad(this, {
      kind: 'rows',
      rowH: 88,
      ms: 420,
      reveal: () =>
        fadeIn(
          this,
          [
            this.heading,
            this.sectionTitle,
            this.empty.container,
            ...revealParts(this.rows, (row) => this.list.rowParts(row))
          ],
          { duration: 300, gap: 12 }
        )
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-N', () => this.newPress());
    this.input.keyboard.on('keydown-M', () => this.managePress());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Studio');
  }

  newPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('ReleaseType');
  }

  /// The independent release stage: the ready tracks in Songs become a
  /// single, an EP or an album, pick their platforms and go out through
  /// the release flow.
  managePress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('ReleaseManage', { from: 'Releases' });
  }

  open(row) {
    if (this.leaving) return;
    if (!row || !row.project) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Project', { id: row.project.id });
  }

  refresh() {
    this.hud.refresh();
    const projects = game.albums;

    this.sectionTitle.setText(
      projects.length > 0 ? `کتابخانه انتشارها · ${fa(projects.length)}` : 'کتابخانه انتشارها'
    );

    this.empty.setVisible(projects.length === 0);
    this.list.setItems(projects);
    this.layout(this.view);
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
    this.heading.setFontSize(view.width < 340 ? 15 : 17);

    // The two doors across the top: Release Management on the right, the
    // plain new project beside it.
    const btnGap = 8;
    const btnW = (c.right - c.left - btnGap) / 2;
    const btnY = c.top + 56;
    this.manage.setPosition(c.right - btnW / 2, btnY);
    this.manage.setSize(btnW, 46);
    this.manage.text.setFontSize(view.width < 340 ? 11 : 13);
    this.newProject.setPosition(c.left + btnW / 2, btnY);
    this.newProject.setSize(btnW, 46);
    this.newProject.text.setFontSize(view.width < 340 ? 11 : 13);

    this.sectionTitle.setPosition(c.right, c.top + 100);

    this.rowsTop = c.top + 114;
    this.rowsBottom = c.top + c.height - 10;

    this.empty.place(cx, (this.rowsTop + this.rowsBottom) / 2, c.right - c.left - 44);
    this.hover.clear();

    const short = view.height < 640;
    const rowH = short ? 76 : 88;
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

  bindRow(row, project) {
    row.project = project;
    const kind = releaseType(project.type);
    row.kindColor = kind.color;
    row.cover.show(project.cover, project.name);
    row.badge.setText(kind.name);
    row.name.setText(project.name);
    row.name.full = project.name;
    row.name.setColor(PAL.ink);

    const secs = game.projectSeconds(project);
    if (project.state === 'released') {
      const chart = project.chart ? `رتبه ${fa(project.chart)} در چارت` : 'وارد چارت نشد';
      row.meta.full = `منتشرشده · ${faShort(project.stats.sales)} فروش · ${faTime(secs)} · ${chart}`;
      row.meta.setColor(PAL.inkDim);
    } else {
      row.meta.full = `پیش‌نویس · هایپ ${fa(project.hype)}٪ · ${fa(project.trackIds.length)} ترک · ${faTime(secs)}`;
      row.meta.setColor(PAL.gold);
    }
    row.meta.setText(row.meta.full);
  }

  layoutRow(row, left, y, w, rowH) {
    const project = row.project;
    const midY = y + rowH / 2;
    const kind = releaseType(project.type);
    const cover = Math.min(rowH - 12, 54);
    row.rect = { left, top: y, width: w, height: rowH, radius: 14 };

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 14, {
      tint: PAL.glass,
      alpha: 0.82,
      edge: kind.color,
      edgeAlpha: 0.55,
      glow: kind.color,
      glowAlpha: 0.1
    });

    // The kind of release, in its own colour, so a single and an album are
    // told apart before a word is read.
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
    row.meta.setFontSize(w < 340 ? 8.5 : 9.5);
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