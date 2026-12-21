// The career stats: how far the name has come — the level it stands on and
// how close the next one is, what the whole career has pulled in streams and
// earnings, and the history of every track and release that went out.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { rankProgress } from '../game/data.js';
import { releaseType } from '../game/releases.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort, qualityColor, qualityHex, songStatusColor, songStatusHex, songStatusWord } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { glass } from '../ui/glass.js';
import { VirtualList } from '../ui/scroll.js';

const TABS = [
  { id: 'tracks', name: 'ترک‌ها', icon: 'headphones' },
  { id: 'albums', name: 'آلبوم‌ها', icon: 'disc' }
];

const ROWS = 12;

export class StatsScene extends BaseScene {
  constructor() {
    super('Stats');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.tab = 'tracks';
    this.page = 0;
    this.levelProgress = 0;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.financeBtn = new Button(this, {
      text: 'دفتر مالی',
      icon: 'receipt',
      style: 'ghost',
      size: 10,
      height: 30,
      radius: 10,
      onPress: () => this.openFinance()
    });

    // The music platforms' own page: a card for each platform, in its own
    // brand, with its plays and what it is doing.
    this.platformBtn = new Button(this, {
      text: 'پلتفرم‌ها',
      icon: 'activity',
      style: 'ghost',
      size: 10,
      height: 30,
      radius: 10,
      onPress: () => this.openPlatforms()
    });

    this.heading = label(this, 0, 0, 'آمار حرفه', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'سطحت، مجموع‌ها و تاریخچه', 10.5, PAL.inkDim).setOrigin(1, 0.5);

    // The level the name stands on today, and how far it is to the next one.
    this.levelGfx = this.add.graphics();
    this.levelCaption = label(this, 0, 0, 'سطح حرفه', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5);
    this.levelIcon = this.add.image(0, 0, 'icon-trophy').setDisplaySize(13, 13);
    this.levelIcon.setTint(PAL.gold);
    this.levelName = label(this, 0, 0, 'تازه‌کار', 26, '#ffc94a', '700').setOrigin(1, 0.5);
    this.levelNext = label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5);

    // The two sums of the whole career.
    this.totals = [
      { key: 'مجموع استریم', icon: 'trending-up', color: PAL.cyan },
      { key: 'مجموع درآمد', icon: 'wallet', color: PAL.gold }
    ].map((row) => ({
      ...row,
      gfx: this.add.graphics(),
      iconImg: this.add.image(0, 0, `icon-${row.icon}`),
      caption: label(this, 0, 0, row.key, 10, PAL.inkFaint).setOrigin(0, 0.5),
      value: label(this, 0, 0, '۰', 17, PAL.ink, '700').setOrigin(0, 0.5)
    }));

    // The history: every track, or every release.
    this.sectionTitle = label(this, 0, 0, 'تاریخچه', 11, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.tabChips = TABS.map(
      (tab) =>
        new Button(this, {
          text: tab.name,
          icon: tab.icon,
          style: 'ghost',
          size: 10,
          height: 30,
          radius: 9,
          onPress: () => this.pickTab(tab.id)
        })
    );

    this.rows = [];
    for (let i = 0; i < ROWS; i += 1) {
      this.rows.push({
        gfx: this.add.graphics(),
        dot: this.add.circle(0, 0, 4, PAL.gold),
        title: label(this, 0, 0, '', 12.5, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkFaint).setOrigin(1, 0.5),
        plays: label(this, 0, 0, '', 11, PAL.inkDim, '600').setOrigin(0, 0.5),
        icon: this.add.image(0, 0, 'icon-headphones').setDisplaySize(15, 15).setAlpha(0.5),
        item: null,
        visible: false
      });
    }

    this.empty = label(this, 0, 0, '', 11, PAL.inkFaint).setOrigin(0.5).setAlign('center');

    // The history scrolls: only the rows on screen exist, and the next
    // batch loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.rows,
      rowH: 66,
      gap: 6,
      chunk: 14,
      key: () => `Stats|${this.tab}`,
      parts: (row) => [row.gfx, row.dot, row.title, row.meta, row.plays, row.icon],
      bind: (row, item) => this.bindRow(row, item),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-ONE', () => this.pickTab('tracks'));
    this.input.keyboard.on('keydown-TWO', () => this.pickTab('albums'));
    this.input.keyboard.on('keydown-F', () => this.openFinance());
    this.input.keyboard.on('keydown-P', () => this.openPlatforms());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Home');
  }

  openFinance() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Finance');
  }

  openPlatforms() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('PlatformStats');
  }

  pickTab(id) {
    if (this.tab === id) return;
    this.tab = id;
    feel('tick');
    this.refresh();
  }

  onResize(gameSize) {
    this.applyView(gameSize);
  }

  /// What the history holds: the tracks or the releases put out so far,
  /// newest first, each one already shaped for its row.
  entries() {
    if (this.tab === 'albums') {
      return (game.albums ?? []).map((project) => {
        const kind = releaseType(project.type);
        const released = project.state === 'released';
        return {
          dot: kind.color,
          title: project.name,
          titleColor: PAL.ink,
          meta: released
            ? `${kind.name} · روز ${fa(project.releasedDay)} · فروش ${faShort(project.stats.sales)}`
            : `${kind.name} · پیش‌نویس · ${fa(project.trackIds.length)} ترک · هایپ ${fa(project.hype)}٪`,
          metaColor: released ? PAL.inkDim : PAL.inkFaint,
          plays: released ? faShort(project.stats.streams) : '',
          showPlays: released
        };
      });
    }

    return (game.tracks ?? []).map((track) => {
      const ready = track.state === 'ready';
      const status = track.status ?? 'ready';
      const who = track.beatName ? `${track.beatName} · ` : '';
      return {
        dot: ready ? songStatusColor(status) : qualityColor(track.quality),
        title: track.title,
        titleColor: ready ? songStatusHex(status) : qualityHex(track.quality),
        meta: ready
          ? `${who}${songStatusWord(status)}${status === 'draft' ? '' : ` · کیفیت ${fa(track.quality)}`}`
          : `${track.beatName} · روز ${fa(Number(track.releasedDay) || game.day)} · کیفیت ${fa(track.quality)}`,
        metaColor: ready ? PAL.inkFaint : PAL.inkDim,
        plays: ready ? '' : faShort(track.streams),
        showPlays: !ready
      };
    });
  }

  refresh() {
    this.hud.refresh();

    const progress = rankProgress(game.fame);
    this.levelName.full = progress.name;
    this.levelName.setText(progress.name);
    this.levelNext.full = progress.next
      ? `تا «${progress.next}»: ${fa(Math.round(progress.progress * 100))}٪`
      : 'به بالاترین درجه رسیدی';
    this.levelNext.setText(this.levelNext.full);
    this.levelProgress = progress.progress;

    const sums = [game.totalStreams, game.totalEarnings];
    this.totals.forEach((row, i) => {
      row.value.setText(faShort(sums[i]));
      row.iconImg.setTint(row.color);
    });

    const counts = [(game.tracks ?? []).length, (game.albums ?? []).length];
    this.tabChips.forEach((chip, i) => {
      chip.setText(`${TABS[i].name} · ${fa(counts[i])}`);
      chip.setStyleKey(TABS[i].id === this.tab ? 'primary' : 'ghost');
    });

    const list = this.entries();

    this.empty.setVisible(list.length === 0);
    this.empty.setText(
      this.tab === 'albums'
        ? 'هنوز آلبومی نساختی.\nاز استودیو «انتشارها» اولین پروژه‌ت رو بساز.'
        : 'هنوز ترکی منتشر نکردی.\nاز استودیو اولین ترکت رو بساز.'
    );

    this.list.setItems(list);
    if (this.view) this.layout(this.view);
  }

  /// Where the history list starts and ends: the level panel, the totals and
  /// the two tabs stay fixed above it while the history scrolls below.
  listRegion(view) {
    const c = this.contentSize(view);
    const short = view.height < 640;
    const levelH = short ? 78 : 94;
    const totalsH = short ? 48 : 58;
    const levelTop = c.top + 56;
    const totalsTop = levelTop + levelH + 8;
    const sectionY = totalsTop + totalsH + 15;
    const chipsY = sectionY + 25;
    const listTop = chipsY + 15 + 8;
    const listBottom = c.top + c.height - 8;
    return {
      c,
      short,
      levelTop,
      levelH,
      totalsTop,
      totalsH,
      sectionY,
      chipsY,
      listTop,
      listBottom
    };
  }

  bindRow(row, item) {
    row.item = item;
    row.title.full = item.title;
    row.meta.full = item.meta;
    row.dot.setFillStyle(item.dot);
    row.title.setColor(item.titleColor);
    row.title.setText(item.title);
    row.meta.setColor(item.metaColor);
    row.meta.setText(item.meta);
    row.plays.setText(item.plays);
    row.icon.setVisible(item.showPlays);
    row.plays.setVisible(item.showPlays);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const region = this.listRegion(view);
    const {
      c,
      short,
      levelTop,
      levelH,
      totalsTop,
      totalsH,
      sectionY,
      chipsY,
      listTop,
      listBottom
    } = region;
    const cx = view.width / 2;
    const w = c.right - c.left;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    // The two doors of the header sit side by side and fit the narrowest panel.
    const headW = view.width < 340 ? 74 : 88;
    const headGap = view.width < 340 ? 6 : 8;
    const headFont = view.width < 340 ? 8.5 : 10;
    this.financeBtn.setPosition(c.left + 46 + headW / 2, c.top + 18);
    this.financeBtn.setSize(headW, 30);
    this.financeBtn.text.setFontSize(headFont);
    this.platformBtn.setPosition(c.left + 46 + headW + headGap + headW / 2, c.top + 18);
    this.platformBtn.setSize(headW, 30);
    this.platformBtn.text.setFontSize(headFont);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);
    this.sub.setFontSize(view.width < 340 ? 9 : 10.5);

    // The level panel.
    this.levelGfx.clear();
    glass(this.levelGfx, c.left, levelTop, w, levelH, 18, {
      tint: PAL.glass,
      alpha: 0.86,
      edge: PAL.gold,
      edgeAlpha: 0.45,
      glow: PAL.violetDeep,
      glowAlpha: 0.2
    });

    const capY = levelTop + (short ? 15 : 18);
    this.levelCaption.setFontSize(short ? 8.5 : 9.5);
    this.levelCaption.setPosition(c.right - 16, capY);
    this.levelIcon.setPosition(c.right - 16 - this.levelCaption.width - 10, capY);

    this.levelName.setPosition(c.right - 16, levelTop + levelH * 0.46);
    this.levelName.setFontSize(short ? 20 : view.width < 340 ? 22 : 26);
    this.fit(this.levelName, this.levelName.full ?? this.levelName.text, w - 32);

    this.levelNext.setPosition(c.left + 16, levelTop + levelH * 0.32);
    this.levelNext.setFontSize(short ? 8.5 : view.width < 340 ? 8.5 : 9.5);
    this.fit(
      this.levelNext,
      this.levelNext.full ?? this.levelNext.text,
      Math.max(50, w - 32 - this.levelName.width - 14)
    );

    const barW = w - 32;
    const barY = levelTop + levelH - 16;
    this.levelGfx.fillStyle(PAL.panelAlt, 1);
    this.levelGfx.fillRoundedRect(c.left + 16, barY, barW, 6, 3);
    if (this.levelProgress > 0) {
      this.levelGfx.fillStyle(PAL.gold, 1);
      this.levelGfx.fillRoundedRect(c.left + 16, barY, Math.max(6, barW * this.levelProgress), 6, 3);
    }

    // The two sums of the whole career.
    const statGap = 8;
    const statW = (w - statGap) / 2;
    this.totals.forEach((row, i) => {
      const x = c.right - statW - i * (statW + statGap);
      const iconY = totalsTop + (short ? 16 : 19);
      const valueY = totalsTop + (short ? 34 : 39);

      row.gfx.clear();
      glass(row.gfx, x, totalsTop, statW, totalsH, 14, { tint: PAL.glass, alpha: 0.82 });

      row.iconImg.setDisplaySize(14, 14);
      row.iconImg.setPosition(x + 18, iconY);
      row.caption.setPosition(x + 33, iconY);
      row.caption.setFontSize(short ? 9 : 10);
      row.value.setPosition(x + 33, valueY);
      row.value.setFontSize(short ? 14 : 17);
    });

    // The history header and its two tabs.
    this.sectionTitle.setPosition(c.right, sectionY);

    const chipGap = 8;
    const chipW = (w - chipGap) / 2;
    this.tabChips.forEach((chip, i) => {
      chip.setPosition(c.right - chipW / 2 - i * (chipW + chipGap), chipsY);
      chip.setSize(chipW, 30);
      chip.text.setFontSize(chipW < 120 ? 9 : 10);
    });

    this.empty.setPosition(cx, (listTop + listBottom) / 2 - 60);
    this.empty.setFontSize(view.width < 340 ? 10 : 11);

    this.list.configure({
      top: listTop,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH: short ? 58 : 70,
      gap: 6,
      active: true
    });
  }

  layoutRow(row, left, y, w, rowH) {
    const midY = y + rowH / 2;

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 14, { tint: PAL.glass, alpha: 0.82 });

    row.dot.setPosition(left + w - 12, midY - 8);
    row.title.setPosition(left + w - 22, midY - 9);
    row.meta.setPosition(left + w - 22, midY + 9);
    row.icon.setPosition(left + 18, midY);
    row.plays.setPosition(left + 32, midY);

    row.title.setFontSize(rowH < 54 ? 11 : 12.5);
    row.meta.setFontSize(this.view.width < 340 ? 8.5 : 9.5);

    if (!row.item) return;
    const playsW = row.item.showPlays ? row.plays.width + 8 : 0;
    const avail = Math.max(70, w - 22 - 40 - playsW);
    this.fit(row.title, row.title.full ?? row.title.text, avail);
    this.fit(row.meta, row.meta.full ?? row.meta.text, avail);
  }

  /// Cuts a long line down with an ellipsis so it stays inside its panel.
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
