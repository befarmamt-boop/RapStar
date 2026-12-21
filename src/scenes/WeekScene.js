// The week in review: what the week that just passed added up to, set beside
// the week before. A hero row carries the streams and the fans, the income
// and what the platforms settled sit under it, the seven days stand as a
// chart named with their weekdays, and the short list says the best track,
// the biggest day, the chart move and any viral moment. One pill at the foot
// takes the next week.

import { PAL, HEX } from '../game/palette.js';
import { game } from '../game/session.js';
import { dateFor, faDateShort } from '../game/calendar.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { kick } from '../ui/motion.js';

const DAYS = 7;

export class WeekScene extends BaseScene {
  constructor() {
    super('Week');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;

    if (!game.weekSummary) {
      this.scene.start('Home');
      return;
    }

    this.close = new Button(this, {
      icon: 'x',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backHome()
    });

    this.heading = label(this, 0, 0, 'خلاصه‌ی هفته', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, '', 10.5, PAL.inkDim, '600').setOrigin(1, 0.5);

    const cell = (caption, size, color) => ({
      caption: label(this, 0, 0, caption, size, PAL.inkFaint, '600').setOrigin(0.5),
      value: label(this, 0, 0, '۰', size + 12, color, '700').setOrigin(0.5),
      change: label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0.5)
    });

    this.heroGfx = this.add.graphics();
    this.heroCells = [
      cell('مجموع استریم هفته', 9.5, PAL.ink),
      cell('طرفداران تازه', 9.5, PAL.ink)
    ];

    this.row2Gfx = this.add.graphics();
    this.row2Cells = [
      cell('درآمد هفته', 9, HEX.amber),
      cell('تسویه‌ی هفته', 9, PAL.ink)
    ];

    this.chartGfx = this.add.graphics();
    this.chartTitle = label(this, 0, 0, 'هفت روز هفته', 10, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.dayBars = [];
    for (let i = 0; i < DAYS; i += 1) {
      this.dayBars.push({
        value: label(this, 0, 0, '', 7.5, PAL.inkFaint, '600').setOrigin(0.5),
        name: label(this, 0, 0, '', 7.4, PAL.inkFaint, '600').setOrigin(0.5)
      });
    }

    this.listGfx = this.add.graphics();
    this.listTitle = label(this, 0, 0, 'بهترین‌ها و رویدادها', 10, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.listRows = [0, 1, 2, 3].map(() =>
      label(this, 0, 0, '', 9, PAL.ink, '600').setOrigin(1, 0.5)
    );

    this.nextBtn = new Button(this, {
      text: 'هفته بعد',
      icon: 'chevrons-left',
      style: 'primary',
      size: 16,
      height: 48,
      radius: 24,
      onPress: () => this.nextWeek()
    });

    this.input.keyboard.on('keydown-ESC', () => this.backHome());
    this.input.keyboard.on('keydown-ENTER', () => this.nextWeek());
    this.input.keyboard.on('keydown-SPACE', () => this.nextWeek());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backHome() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Home');
  }

  nextWeek() {
    if (this.leaving) return;
    feel('day');
    click(1.3);
    game.nextWeek();
    this.refresh();
    this.flash();
  }

  /// A soft wash over the hero row, so the next week arriving reads on the
  /// screen rather than snapping.
  flash() {
    const light = this.add
      .image(this.lastHeroX ?? this.view.width / 2, this.lastHeroY ?? 176, 'light-soft')
      .setTint(PAL.violet)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.36)
      .setDisplaySize(440, 220);
    this.tweens.add({
      targets: light,
      alpha: 0,
      scaleY: 1.6,
      duration: 640,
      ease: 'Cubic.easeOut',
      onComplete: () => light.destroy()
    });
    this.heroCells.forEach((c) => kick(this, c.value, 1.12, 300));
    this.row2Cells.forEach((c) => kick(this, c.value, 1.08, 280));
  }

  changeText(change) {
    if (!change) return { text: 'هفته‌ی اول', color: PAL.inkFaint };
    const { delta, pct } = change;
    if (!delta) return { text: 'همون هفته‌ی قبل', color: PAL.inkFaint };
    const up = delta > 0;
    const sign = up ? '+' : '−';
    const amount = faShort(Math.abs(delta));
    const pctText =
      pct === null || pct === undefined ? '' : ` · ${sign}${fa(Math.abs(pct))}٪`;
    return {
      text: `${up ? '▲' : '▼'} ${amount}${pctText} از هفته‌ی قبل`,
      color: up ? '#54e8b0' : '#ff6e83'
    };
  }

  refresh() {
    this.hud.refresh();
    const s = game.weekSummary;
    if (!s) {
      this.scene.start('Home');
      return;
    }

    this.sub.setText(
      `هفته‌ی ${fa(s.week)} · ${faDateShort(s.startDay)} تا ${faDateShort(s.endDay)}`
    );

    const totals = s.totals ?? {};
    const changes = s.changes ?? null;

    const heroData = [
      { value: faShort(totals.streams ?? 0), change: changes ? changes.streams : null },
      { value: faShort(totals.followers ?? 0), change: changes ? changes.followers : null }
    ];
    this.heroCells.forEach((cell, i) => {
      cell.value.setText(heroData[i].value);
      const ch = this.changeText(heroData[i].change);
      cell.change.full = ch.text;
      cell.change.setText(ch.text);
      cell.change.setColor(ch.color);
    });

    const rowData = [
      { value: faShort(totals.income ?? 0), change: changes ? changes.income : null },
      { value: faShort(totals.settled ?? 0), change: changes ? changes.settled : null }
    ];
    this.row2Cells.forEach((cell, i) => {
      cell.value.setText(rowData[i].value);
      const ch = this.changeText(rowData[i].change);
      cell.change.full = ch.text;
      cell.change.setText(ch.text);
      cell.change.setColor(ch.color);
    });

    // The seven days, each one standing on its own bar.
    const days = Array.isArray(s.days) ? s.days : [];
    this.dayBars.forEach((bar, i) => {
      const day = days[i] ?? null;
      if (!day) {
        bar.value.setText('');
        bar.name.setText('');
        return;
      }
      const streams = Math.max(0, Number(day.streams) || 0);
      bar.value.setText(streams > 0 ? faShort(streams) : '');
      bar.name.setText(dateFor(day.day).weekdayName);
    });

    // The short list: the best track, the biggest day, the chart move and
    // the viral moments.
    const rows = [
      s.bestTrack
        ? `بهترین ترک: «${s.bestTrack.title}» · ${faShort(s.bestTrack.streams)} استریم`
        : 'بهترین ترک: —'
    ];

    if (s.bestDay) {
      const d = dateFor(s.bestDay.day);
      rows.push(
        `بهترین روز: ${d.weekdayName} ${fa(d.day)} ${d.monthName} · ${faShort(s.bestDay.streams)} استریم`
      );
    } else {
      rows.push('بهترین روز: —');
    }

    const move = s.chartMove;
    if (!move) {
      rows.push('جابه‌جایی چارت: بدون تغییر');
    } else if (move.kind === 'up') {
      rows.push(
        `جابه‌جایی چارت: «${move.title}» از ${fa(move.from)} به ${fa(move.to)} (▲${fa(move.delta)})`
      );
    } else if (move.kind === 'down') {
      rows.push(
        `جابه‌جایی چارت: «${move.title}» از ${fa(move.from)} به ${fa(move.to)} (▼${fa(-move.delta)})`
      );
    } else if (move.kind === 'new') {
      rows.push(`جابه‌جایی چارت: «${move.title}» وارد رتبه ${fa(move.to)} شد`);
    } else {
      rows.push(`جابه‌جایی چارت: «${move.title}» از رتبه ${fa(move.from)} افتاد`);
    }

    const viral = Array.isArray(s.viral) ? s.viral : [];
    if (viral.length) {
      const last = viral[viral.length - 1];
      rows.push(
        `رویداد ویروسی: ${fa(viral.length)} · ${last.name} · روز ${fa(last.day)}`
      );
    } else {
      rows.push('رویداد ویروسی: هیچ');
    }

    this.listRows.forEach((row, i) => {
      row.full = rows[i] ?? '';
      row.setText(row.full);
    });

    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const s = game.weekSummary;
    if (!s) return;

    const c = this.contentSize(view);
    const cx = view.width / 2;
    const w = c.right - c.left;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.close.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);

    let subSize = view.width < 340 ? 9 : 10.5;
    this.sub.setFontSize(subSize);
    while (this.sub.width > w && subSize > 7.5) {
      subSize -= 0.5;
      this.sub.setFontSize(subSize);
    }

    // The hero row: the week's streams and the fans it brought.
    const heroTop = c.top + 58;
    const heroH = 80;
    this.lastHeroX = cx;
    this.lastHeroY = heroTop + heroH / 2;

    this.heroGfx.clear();
    glass(this.heroGfx, c.left, heroTop, w, heroH, 18, {
      tint: PAL.glass,
      alpha: 0.86,
      edge: PAL.gold,
      edgeAlpha: 0.45,
      glow: PAL.violetDeep,
      glowAlpha: 0.2
    });
    this.heroGfx.lineStyle(1, PAL.glassEdge, 0.18);
    this.heroGfx.lineBetween(cx, heroTop + 14, cx, heroTop + heroH - 14);

    const halves = [c.right - w / 4, c.left + w / 4];
    this.heroCells.forEach((cell, i) => {
      const x = halves[i];
      cell.caption.setPosition(x, heroTop + 16);
      cell.caption.setFontSize(view.width < 340 ? 8.5 : 9.5);
      cell.value.setPosition(x, heroTop + 40);
      cell.value.setFontSize(view.width < 340 ? 18 : 21);
      cell.change.setPosition(x, heroTop + 63);
      cell.change.setFontSize(view.width < 340 ? 7.5 : 8.5);
      this.fit(cell.change, w / 2 - 16);
    });

    // The income and what the platforms settled this week.
    const rowTop = heroTop + heroH + 8;
    const rowH = 52;
    this.row2Gfx.clear();
    glass(this.row2Gfx, c.left, rowTop, w, rowH, 15, {
      tint: PAL.glass,
      alpha: 0.82
    });
    this.row2Gfx.lineStyle(1, PAL.glassEdge, 0.16);
    this.row2Gfx.lineBetween(cx, rowTop + 10, cx, rowTop + rowH - 10);

    this.row2Cells.forEach((cell, i) => {
      const x = halves[i];
      cell.caption.setPosition(x, rowTop + 11);
      cell.caption.setFontSize(view.width < 340 ? 8 : 9);
      cell.value.setPosition(x, rowTop + 27);
      cell.value.setFontSize(view.width < 340 ? 12 : 14);
      cell.change.setPosition(x, rowTop + 42);
      cell.change.setFontSize(view.width < 340 ? 7 : 8);
      this.fit(cell.change, w / 2 - 16);
    });

    // The pill at the foot.
    const btnH = 48;
    const btnY = c.top + c.height - 12 - btnH / 2;
    this.nextBtn.setPosition(cx, btnY);
    this.nextBtn.setSize(Math.min(w, 320), btnH);
    this.nextBtn.text.setFontSize(view.width < 340 ? 14 : 16);

    const listH = 104;
    const listBottom = btnY - btnH / 2 - 10;
    const listTop = listBottom - listH;
    const chartTop = rowTop + rowH + 8;
    const chartBottom = listTop - 8;
    const chartH = Math.max(84, chartBottom - chartTop);

    // The seven days, day by day.
    this.chartGfx.clear();
    glass(this.chartGfx, c.left, chartTop, w, chartH, 17, {
      tint: PAL.glass,
      alpha: 0.82
    });
    this.chartTitle.setPosition(c.right - 14, chartTop + 14);

    const areaTop = chartTop + 34;
    const areaBottom = chartTop + chartH - 22;
    const span = Math.max(18, areaBottom - areaTop);
    const barGap = 6;
    const barW = (w - 28 - barGap * (DAYS - 1)) / DAYS;

    const days = Array.isArray(s.days) ? s.days : [];
    let top = 1;
    let bestIndex = -1;
    let bestValue = 0;
    for (let i = 0; i < DAYS; i += 1) {
      const streams = Math.max(0, Number(days[i]?.streams) || 0);
      top = Math.max(top, streams);
      if (streams > bestValue) {
        bestValue = streams;
        bestIndex = i;
      }
    }

    this.dayBars.forEach((bar, i) => {
      const x = c.right - 14 - barW - i * (barW + barGap);
      const value = Math.max(0, Number(days[i]?.streams) || 0);
      const h = value > 0 ? Math.max(3, (span * value) / top) : 0;

      if (h > 0) {
        this.chartGfx.fillStyle(i === bestIndex ? PAL.gold : PAL.violetHi, i === bestIndex ? 0.9 : 0.72);
        this.chartGfx.fillRoundedRect(x, areaBottom - h, barW, h, 4);
      } else {
        this.chartGfx.fillStyle(PAL.panelAlt, 1);
        this.chartGfx.fillRoundedRect(x, areaBottom - 3, barW, 3, 1.5);
      }

      bar.value.setPosition(x + barW / 2, areaBottom - h - 9);
      bar.value.setFontSize(view.width < 340 ? 7.5 : 8);
      bar.name.setPosition(x + barW / 2, areaBottom + 11);
      bar.name.setFontSize(view.width < 340 ? 7.3 : 7.8);
    });

    // The short list: the top track, the biggest day, the chart move and
    // the viral moments.
    this.listGfx.clear();
    glass(this.listGfx, c.left, listTop, w, listH, 17, {
      tint: PAL.glass,
      alpha: 0.82
    });
    this.listTitle.setPosition(c.right - 14, listTop + 14);
    this.listRows.forEach((row, i) => {
      row.setPosition(c.right - 14, listTop + 31 + i * 19);
      row.setFontSize(view.width < 340 ? 8.2 : 9);
      this.fit(row, w - 28);
    });
  }

  /// Cuts a long line down with an ellipsis so it stays inside its panel.
  fit(textObj, maxW) {
    const full = textObj.full ?? textObj.text;
    textObj.setText(full);
    if (textObj.width <= maxW) return;
    let short = full;
    while (short.length > 6 && textObj.width > maxW) {
      short = short.slice(0, -2);
      textObj.setText(`${short}…`);
    }
  }
}
