// The financial ledger: one wallet for the whole career, but every platform
// makes its money its own way and pays it out on its own schedule. Gross is
// not what the artist keeps, and what the artist keeps is not in the wallet
// until the platform settles — all of it read out here, platform by platform
// and day by day.

import { PAL } from '../game/palette.js';
import { PLATFORMS } from '../game/data.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faDecimal, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { glass } from '../ui/glass.js';
import { VirtualList } from '../ui/scroll.js';

export class FinanceScene extends BaseScene {
  constructor() {
    super('Finance');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.page = 0;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'دفتر مالی', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'پول، سهم‌ها و تسویه‌ی پلتفرم‌ها', 10, PAL.inkDim).setOrigin(1, 0.5);

    // The wallet and the whole career's books.
    this.walletGfx = this.add.graphics();
    this.walletCaption = label(this, 0, 0, 'کیف پول', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5);
    this.walletValue = label(this, 0, 0, '۰', 28, '#ffc94a', '700').setOrigin(1, 0.5);
    this.walletPending = label(this, 0, 0, '', 10, '#ff9a4d', '600').setOrigin(0, 0.5);
    this.walletGross = label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5);
    this.walletNet = label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5);

    // Every platform with its own rule, its own cut and its own payout.
    this.platformsTitle = label(this, 0, 0, 'پلتفرم‌ها', 11, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.rows = PLATFORMS.map((platform) => ({
      platform,
      gfx: this.add.graphics(),
      name: label(this, 0, 0, platform.name, 12.5, PAL.ink, '700').setOrigin(1, 0.5),
      state: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5),
      meta: label(this, 0, 0, '', 8.5, PAL.inkDim, '600').setOrigin(1, 0.5),
      line1: label(this, 0, 0, '', 9, PAL.inkDim, '600').setOrigin(1, 0.5),
      line2: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5)
    }));

    // The last days in the books.
    this.daysTitle = label(this, 0, 0, 'دفتر روزها', 11, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.dayRows = [];
    for (let i = 0; i < 10; i += 1) {
      this.dayRows.push({
        gfx: this.add.graphics(),
        day: label(this, 0, 0, '', 11, PAL.ink, '700').setOrigin(1, 0.5),
        top: label(this, 0, 0, '', 9, PAL.inkDim, '600').setOrigin(0, 0.5),
        bottom: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5),
        entry: null,
        visible: false
      });
    }

    // The day book scrolls: only the rows on screen exist, and the next
    // batch loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.dayRows,
      rowH: 62,
      gap: 6,
      chunk: 10,
      key: () => 'Finance',
      parts: (row) => [row.gfx, row.day, row.top, row.bottom],
      bind: (row, entry) => this.bindRow(row, entry),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.empty = label(this, 0, 0, 'هنوز روزی توی دفتر نیست.\n«هفته بعد» رو بزن تا اولین حساب بیاد.', 10, PAL.inkFaint)
      .setOrigin(0.5)
      .setAlign('center');

    this.input.keyboard.on('keydown-ESC', () => this.backPress());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Stats');
  }

  /// The books, newest day first.
  entries() {
    return [...(game.ledger ?? [])].reverse();
  }

  /// Where everything sits: the wallet, the platform cards and then the
  /// day book scrolling to the foot of the screen.
  metrics(view) {
    const c = this.contentSize(view);
    const short = view.height < 640;
    const walletTop = c.top + (short ? 50 : 56);
    const walletH = short ? 80 : 96;
    const platformsTitleY = walletTop + walletH + (short ? 12 : 14);
    const rowsTop = platformsTitleY + (short ? 10 : 12);
    const cols = 2;
    const cellRows = Math.ceil(PLATFORMS.length / cols);
    const rowH = short ? 42 : 48;
    const gap = 5;
    const rowsBottom = rowsTop + cellRows * rowH + (cellRows - 1) * gap;
    const daysTitleY = rowsBottom + (short ? 12 : 16);
    const listTop = daysTitleY + (short ? 10 : 12);
    const listBottom = c.top + c.height - 8;
    return {
      c,
      short,
      cols,
      walletTop,
      walletH,
      platformsTitleY,
      rowsTop,
      rowH,
      gap,
      daysTitleY,
      listTop,
      listBottom
    };
  }

  refresh() {
    this.hud.refresh();
    const fin = game.finance ?? { gross: 0, net: 0, feature: 0, paid: 0 };
    const wallet = game.money;
    const pending = game.pendingTotal;

    this.walletValue.setText(faShort(wallet));
    this.walletPending.full = `در انتظار تسویه: ${faShort(pending)}`;
    this.walletPending.setText(this.walletPending.full);
    this.walletGross.full = `کل ناخالص: ${faShort(fin.gross)} · سهم پلتفرم‌ها و همکارها: ${faShort(fin.gross - fin.net + fin.feature)}`;
    this.walletGross.setText(this.walletGross.full);
    this.walletNet.full = `خالص هنرمند: ${faShort(fin.net - fin.feature)} · تا حالا تسویه شده: ${faShort(fin.paid)}`;
    this.walletNet.setText(this.walletNet.full);

    this.rows.forEach((row) => {
      const platform = row.platform;
      const stats = game.statsFor(platform.id);
      const joined = game.isJoined(platform.id);
      const monetized = game.isMonetized(platform.id);
      const rule = platform.payout ?? { days: 7, min: 0 };

      row.name.setColor(joined ? PAL.ink : PAL.inkDim);
      row.state.setText(!joined ? 'حساب نداری' : monetized ? 'درآمدزایی فعال' : 'درآمدزایی خاموش');
      row.state.setColor(!joined ? PAL.inkFaint : monetized ? '#4fdc8b' : '#ff9a4d');

      const rate =
        platform.kind === 'store'
          ? `${fa(platform.perStream)} پول`
          : `${faDecimal(platform.perStream, 3)} پول`;
      row.meta.full = `${platform.modelName} · هر ${platform.unitName} ${rate} · تسویه هر ${fa(rule.days)} روز`;
      row.meta.setText(row.meta.full);

      row.line1.full = `${platform.unitName} ${faShort(stats.units)} · درآمد ${faShort(stats.earnings)}`;
      row.line1.setText(row.line1.full);
      row.line2.full = `در انتظار ${faShort(stats.pending)} · ${faShort(stats.followers)} دنبال‌کننده`;
      row.line2.setText(row.line2.full);
    });

    const list = this.entries();
    this.empty.setVisible(list.length === 0);
    this.list.setItems(list);

    this.layout(this.view);
  }

  bindRow(row, entry) {
    row.entry = entry;
    row.day.full = `روز ${fa(entry.day)}`;
    row.day.setText(row.day.full);
    row.top.full = `ناخالص ${faShort(entry.gross)} · سهم همکار ${faShort(entry.feature)} · خالص ${faShort(entry.net)}`;
    row.top.setText(row.top.full);

    const parts = [];
    for (const [id, part] of Object.entries(entry.byPlatform ?? {})) {
      const platform = PLATFORMS.find((p) => p.id === id);
      if (platform) parts.push(`${platform.name} ${faShort(part.earnings)}`);
    }
    row.bottom.full = parts.length ? `به تو رسید: ${parts.join(' · ')}` : 'امروز دریافتی نبود';
    row.bottom.setText(row.bottom.full);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const m = this.metrics(view);
    const { c } = m;
    const cx = view.width / 2;
    const w = c.right - c.left;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);
    this.sub.setFontSize(view.width < 340 ? 8.5 : 10);

    // The wallet and the whole career's books.
    this.walletGfx.clear();
    glass(this.walletGfx, c.left, m.walletTop, w, m.walletH, 18, {
      tint: PAL.glass,
      alpha: 0.86,
      edge: PAL.gold,
      edgeAlpha: 0.45,
      glow: PAL.violetDeep,
      glowAlpha: 0.2
    });

    this.walletCaption.setPosition(c.right - 16, m.walletTop + 17);
    this.walletValue.setPosition(c.right - 16, m.walletTop + m.walletH * 0.52);
    this.walletValue.setFontSize(m.short ? 22 : 28);
    this.walletPending.setPosition(c.left + 16, m.walletTop + (m.short ? 20 : 24));
    this.walletGross.setPosition(c.left + 16, m.walletTop + (m.short ? 42 : 50));
    this.walletNet.setPosition(c.left + 16, m.walletTop + (m.short ? 62 : 72));
    this.walletPending.setFontSize(view.width < 340 ? 8.5 : 10);
    this.walletGross.setFontSize(view.width < 340 ? 8 : 9.5);
    this.walletNet.setFontSize(view.width < 340 ? 8 : 9.5);
    this.fit(this.walletPending, this.walletPending.full ?? this.walletPending.text, w * 0.55);
    this.fit(this.walletGross, this.walletGross.full ?? this.walletGross.text, w * 0.55);
    this.fit(this.walletNet, this.walletNet.full ?? this.walletNet.text, w * 0.55);

    // Every platform's own books.
    this.platformsTitle.setPosition(c.right, m.platformsTitleY);
    const cols = m.cols ?? 2;
    const cellW = (w - m.gap * (cols - 1)) / cols;
    this.rows.forEach((row, i) => {
      const col = i % cols;
      const rowAt = Math.floor(i / cols);
      const x = c.right - cellW - col * (cellW + m.gap);
      const y = m.rowsTop + rowAt * (m.rowH + m.gap);
      row.gfx.clear();
      glass(row.gfx, x, y, cellW, m.rowH, 12, {
        tint: PAL.glass,
        alpha: 0.82,
        lift: false,
        sheen: false
      });
      row.gfx.fillStyle(row.platform.color, 0.85);
      row.gfx.fillRoundedRect(x + cellW - 3, y + 8, 2.5, m.rowH - 16, 1.25);

      row.name.setPosition(x + cellW - 10, y + 12);
      row.name.setFontSize(cellW < 160 ? 9.5 : 10.5);
      row.state.setPosition(x + 10, y + 12);
      row.state.setFontSize(7.5);
      row.line1.setPosition(x + cellW - 10, y + 26);
      row.line1.setFontSize(8);
      row.line2.setPosition(x + cellW - 10, y + m.rowH - 13);
      row.line2.setFontSize(7.5);
      row.meta.setVisible(false);

      this.fit(row.line1, row.line1.full ?? row.line1.text, cellW - 18);
      this.fit(row.line2, row.line2.full ?? row.line2.text, cellW - 18);
    });

    // The last days in the books scroll under their title.
    this.daysTitle.setPosition(c.right, m.daysTitleY);
    const listTop = m.listTop;
    const listBottom = m.listBottom;
    this.empty.setPosition(cx, (listTop + listBottom) / 2);
    this.empty.setFontSize(view.width < 340 ? 9 : 10);

    this.list.configure({
      top: listTop,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH: m.short ? 56 : 64,
      gap: 6,
      active: true
    });
  }

  layoutRow(row, left, y, w, rowH) {
    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 13, {
      tint: PAL.glass,
      alpha: 0.82,
      lift: false
    });

    row.day.setPosition(left + w - 12, y + 16);
    row.top.setPosition(left + 12, y + 16);
    row.bottom.setPosition(left + w - 12, y + rowH - 15);
    this.fit(row.top, row.top.full ?? row.top.text, w - 90);
    this.fit(row.bottom, row.bottom.full ?? row.bottom.text, w - 24);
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
