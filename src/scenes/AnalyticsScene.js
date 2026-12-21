// The developer's dashboard, opened from Settings: what actually happened to
// a track — impressions, listeners, completions, skips, saves, shares, which
// source brought the listeners and how the meters moved each day — and the
// scenario runs that put the whole simulation through its paces on careers of
// their own, never touching the player's save.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { METERS } from '../game/engine/fame.js';
import { runScenarios, RUNS } from '../game/engine/scenarios.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { glass } from '../ui/glass.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { VirtualList } from '../ui/scroll.js';

const SOURCE_NAMES = {
  fans: 'طرفدار',
  algorithm: 'الگوریتم',
  playlists: 'پلی‌لیست',
  ads: 'تبلیغات',
  viral: 'شبکه اجتماعی'
};

const SOURCE_ORDER = ['fans', 'algorithm', 'playlists', 'ads', 'viral'];
const ROWS = 10;

export class AnalyticsScene extends BaseScene {
  constructor() {
    super('Analytics');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.mode = 'track';
    this.trackIndex = 0;
    this.page = 0;
    this.results = null;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'تحلیل و دیباگ', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'چرا یه ترک گرفت یا نگرفت', 10.5, PAL.inkDim).setOrigin(1, 0.5);

    this.modeChips = [
      new Button(this, {
        text: 'تحلیل ترک',
        style: 'ghost',
        size: 11,
        height: 30,
        radius: 9,
        onPress: () => this.setMode('track')
      }),
      new Button(this, {
        text: 'سناریوها',
        style: 'ghost',
        size: 11,
        height: 30,
        radius: 9,
        onPress: () => this.setMode('scenario')
      })
    ];

    // ---- the track view ----
    this.trackPrev = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 30,
      height: 28,
      radius: 8,
      onPress: () => this.flipTrack(-1)
    });
    this.trackNext = new Button(this, {
      icon: 'chevron-left',
      style: 'ghost',
      width: 30,
      height: 28,
      radius: 8,
      onPress: () => this.flipTrack(1)
    });
    this.trackLabel = label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(0.5);

    this.sumGfx = this.add.graphics();
    this.sumLines = [];
    for (let i = 0; i < 5; i += 1) {
      this.sumLines.push(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5));
    }

    this.dayRows = [];
    for (let i = 0; i < ROWS; i += 1) {
      this.dayRows.push({
        gfx: this.add.graphics(),
        line1: label(this, 0, 0, '', 10, PAL.ink, '700').setOrigin(1, 0.5),
        line2: label(this, 0, 0, '', 8.5, PAL.inkDim, '600').setOrigin(1, 0.5),
        line3: label(this, 0, 0, '', 8.5, PAL.inkDim, '600').setOrigin(1, 0.5),
        line4: label(this, 0, 0, '', 8.5, PAL.inkDim, '600').setOrigin(1, 0.5),
        line5: label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        visible: false
      });
    }

    // The day-by-day numbers scroll: only the cards on screen exist, and the
    // next batch loads in as the list nears its end.
    this.dayList = new VirtualList(this, {
      pool: this.dayRows,
      rowH: 104,
      gap: 6,
      chunk: 10,
      key: () => `Analytics|${this.currentTrack()?.id ?? 'none'}`,
      parts: (row) => [row.gfx, row.line1, row.line2, row.line3, row.line4, row.line5],
      bind: (row, day, index) => this.bindDay(row, day, index),
      layoutRow: (row, left, y, w, rowH) => this.layoutDay(row, left, y, w, rowH)
    });

    this.empty = label(this, 0, 0, '', 11, PAL.inkFaint, '600').setOrigin(0.5).setAlign('center');

    // ---- the scenario view ----
    this.runBtn = new Button(this, {
      text: 'اجرای سناریوها',
      icon: 'play',
      style: 'primary',
      size: 15,
      height: 48,
      onPress: () => this.runAll()
    });
    this.runNote = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);

    this.resultRows = [];
    for (let i = 0; i < 6; i += 1) {
      this.resultRows.push({
        gfx: this.addGraphicsRow(),
        name: label(this, 0, 0, '', 11, PAL.ink, '700').setOrigin(1, 0.5),
        line1: label(this, 0, 0, '', 9, PAL.inkDim, '600').setOrigin(1, 0.5),
        line2: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5),
        visible: false,
        good: true
      });
    }

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-ONE', () => this.setMode('track'));
    this.input.keyboard.on('keydown-TWO', () => this.setMode('scenario'));
    this.input.keyboard.on('keydown-R', () => this.runAll());
    this.input.keyboard.on('keydown-LEFT', () => this.arrow(1));
    this.input.keyboard.on('keydown-RIGHT', () => this.arrow(-1));

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  addGraphicsRow() {
    return this.add.graphics();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Settings');
  }

  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    feel('tick');
    this.refresh();
  }

  tracks() {
    return (game.tracks ?? []).filter((t) => t.state !== 'ready');
  }

  currentTrack() {
    const list = this.tracks();
    if (!list.length) return null;
    this.trackIndex = Math.max(0, Math.min(list.length - 1, this.trackIndex));
    return list[this.trackIndex];
  }

  flipTrack(dir) {
    const list = this.tracks();
    if (list.length < 2) return;
    this.trackIndex = (this.trackIndex + dir + list.length) % list.length;
    this.page = 0;
    feel('tick');
    this.refresh();
  }

  flip(dir) {
    if (!this.dayList) return;
    this.dayList.core.scrollBy(dir * this.dayList.core.length * 0.8);
  }

  arrow(dir) {
    if (this.mode === 'track') this.flipTrack(dir);
    else this.flip(dir);
  }

  runAll() {
    if (this.mode !== 'scenario') return;
    feel('pick');
    click(1.1);
    this.results = runScenarios(RUNS);
    this.refresh();
  }

  // ---- the numbers --------------------------------------------------------

  trackTotals(track) {
    const totals = {
      listeners: 0,
      plays: 0,
      complete: 0,
      dropped: 0,
      replay: 0,
      streams: 0,
      saves: 0,
      playlists: 0,
      shares: 0,
      follows: 0
    };
    const sources = {};

    for (const day of track.days ?? []) {
      for (const key of Object.keys(totals)) totals[key] += Number(day[key]) || 0;
      for (const [name, part] of Object.entries(day.sources ?? {})) {
        const at = sources[name] ?? (sources[name] = { listeners: 0, streams: 0 });
        at.listeners += Number(part.listeners) || 0;
        at.streams += Number(part.streams) || 0;
      }
    }

    return { totals, sources };
  }

  percent(part, whole) {
    if (!whole) return '۰٪';
    return `${fa(Math.round((part / whole) * 100))}٪`;
  }

  sourceLine(sources) {
    let total = 0;
    for (const part of Object.values(sources)) total += Number(part.streams) || 0;
    if (total <= 0) return 'منبع‌ها: هنوز شنونده‌ای نداشته';

    return SOURCE_ORDER.map(
      (id) =>
        `${SOURCE_NAMES[id]} ${fa(Math.round(((sources[id]?.streams ?? 0) / total) * 100))}٪`
    ).join(' · ');
  }

  /// The same breakdown for one day, read from that day's records.
  daySources(sources) {
    let total = 0;
    for (const part of Object.values(sources ?? {})) total += Number(part.streams) || 0;
    if (total <= 0) return 'منبع: —';

    return SOURCE_ORDER.map(
      (id) =>
        `${SOURCE_NAMES[id]} ${fa(Math.round(((Number(sources[id]?.streams) || 0) / total) * 100))}٪`
    ).join(' · ');
  }

  fameLine(change) {
    const parts = [];
    for (const meter of METERS) {
      const value = Number(change?.[meter.id]) || 0;
      if (Math.abs(value) < 0.5) continue;
      parts.push(`${meter.name} ${value > 0 ? '+' : '−'}${fa(Math.abs(Math.round(value)))}`);
    }
    return parts.length ? parts.join('، ') : 'بدون تغییر';
  }

  // ---- refresh ------------------------------------------------------------

  refresh() {
    this.hud.refresh();

    this.modeChips.forEach((chip, i) => {
      chip.setStyleKey((i === 0 ? 'track' : 'scenario') === this.mode ? 'primary' : 'ghost');
    });

    if (this.mode === 'track') this.refreshTrack();
    else this.refreshScenarios();

    this.layout(this.view);
  }

  refreshTrack() {
    const track = this.currentTrack();
    const list = this.tracks();

    this.trackPrev.setVisible(true);
    this.trackNext.setVisible(true);
    this.trackLabel.setVisible(true);
    this.runBtn.setVisible(false);
    this.runNote.setVisible(false);
    this.resultRows.forEach((row) => {
      row.visible = false;
      [row.gfx, row.name, row.line1, row.line2].forEach((part) => part.setVisible(false));
    });

    this.sumGfx.setVisible(Boolean(track));
    this.sumLines.forEach((line) => line.setVisible(Boolean(track)));

    if (!track) {
      this.trackLabel.setText('هنوز ترکی نداری');
      this.dayItems = [];
      this.dayList.setItems([]);
      this.empty.setVisible(true);
      this.empty.setText('اول یه ترک منتشر کن تا اینجا ببینی\nچرا گرفت یا نگرفت.');
      return;
    }

    this.empty.setVisible(false);
    const heading = `«${track.title}» · ${fa(this.trackIndex + 1)} از ${fa(list.length)}`;
    this.trackLabel.full = heading;
    this.trackLabel.setText(heading);

    const { totals, sources } = this.trackTotals(track);
    const plays = Math.max(1, totals.plays);
    const events = track.viral ?? [];
    const lastEvent = events[events.length - 1];

    const lines = [
      `دیده‌شدن ${faShort(totals.listeners)} · شنونده‌ی یکتا ${faShort(totals.plays)} · استریم ${faShort(totals.streams)}`,
      `تکمیل ${this.percent(totals.complete, plays)} · رد کردن ${this.percent(totals.dropped, plays)} · پخش دوباره ${this.percent(totals.replay, plays)}`,
      `ذخیره ${faShort(totals.saves)} · اشتراک ${faShort(totals.shares)} · پلی‌لیست ${faShort(totals.playlists)} · طرفدار تازه ${faShort(totals.follows)}`,
      this.sourceLine(sources),
      events.length
        ? `رویداد ویروسی: ${fa(events.length)} · آخرین: روز ${fa(lastEvent.day)} (${lastEvent.name})`
        : 'رویداد ویروسی: هیچ'
    ];
    this.sumLines.forEach((line, i) => {
      line.full = lines[i];
      line.setText(lines[i]);
    });

    // The days behind the numbers, the newest first.
    const days = track.days ?? [];
    if (!days.length) {
      this.dayItems = [];
      this.dayList.setItems([]);
      this.empty.setVisible(true);
      this.empty.setText('این ترک هنوز روزی نداشته.\n«هفته بعد» رو بزن تا آمارش بیاد.');
      return;
    }
    this.dayItems = [...days].reverse();
    this.dayList.setItems(this.dayItems);
  }

  bindDay(row, day, index) {
    const list = this.dayList?.items ?? [];
    const prev = list[index + 1] ?? null;
    const growth =
      prev && prev.streams > 0
        ? `${day.streams >= prev.streams ? '+' : '−'}${fa(
            Math.round((Math.abs(day.streams - prev.streams) / prev.streams) * 100)
          )}٪`
        : '—';

    const dayPlays = Math.max(1, Number(day.plays) || 0);
    const log = (game.fameLog ?? []).find((item) => item.day === day.day);
    const fame = log ? this.fameLine(log.change) : '—';

    const texts = [
      `روز ${fa(day.day)} · ${faShort(day.streams)} استریم · ${growth}`,
      `دیده ${faShort(day.listeners)} · تکمیل ${this.percent(day.complete, dayPlays)} · رد ${this.percent(day.dropped, dayPlays)} · پخش دوباره ${this.percent(day.replay, dayPlays)}`,
      `ذخیره ${fa(day.saves)} · اشتراک ${fa(day.shares)} · پلی‌لیست ${fa(day.playlists)} · طرفدار تازه ${fa(day.follows)}`,
      this.daySources(day.sources),
      `تغییر شهرت: ${fame}`
    ];
    row.day = day;
    [row.line1, row.line2, row.line3, row.line4, row.line5].forEach((line, at) => {
      line.full = texts[at];
      line.setText(texts[at]);
    });
  }

  layoutDay(row, left, y, w, rowH) {
    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 12, {
      tint: PAL.glass,
      alpha: 0.82,
      lift: false
    });

    const lineH = Math.min(19, (rowH - 8) / 5);
    [row.line1, row.line2, row.line3, row.line4, row.line5].forEach((line, at) => {
      line.setPosition(left + w - 12, y + 4 + lineH * (at + 0.5));
      line.setFontSize(this.view.width < 340 ? 8 : at === 0 ? 10 : 8.5);
      this.fit(line, line.full ?? line.text, w - 24);
    });
  }

  refreshScenarios() {
    this.trackPrev.setVisible(false);
    this.trackNext.setVisible(false);
    this.trackLabel.setVisible(false);
    this.sumGfx.setVisible(false);
    this.sumLines.forEach((line) => line.setVisible(false));
    this.dayList.setItems([]);
    this.dayList.configure({ top: 0, bottom: 0, active: false });
    this.empty.setVisible(false);

    this.runBtn.setVisible(true);
    this.runBtn.setText(this.results ? 'اجرای دوباره' : 'اجرای سناریوها');
    this.runNote.setVisible(true);

    const note = this.results
      ? 'روی ذخیره‌ی تو اثری نداره؛ هر بار تازه و مستقل اجرا شد.'
      : `هر سناریو ${fa(RUNS)} بار، روی ذخیره‌های جدا — روی ذخیره‌ی تو اثری نداره.`;
    this.runNote.full = note;
    this.runNote.setText(note);

    this.resultRows.forEach((row, i) => {
      const result = this.results ? this.results[i] ?? null : null;
      row.visible = Boolean(result);
      [row.gfx, row.name, row.line1, row.line2].forEach((part) => part.setVisible(row.visible));
      if (!result) return;

      row.good = result.good;
      const texts = [result.name, result.lines[0] ?? '', result.lines[1] ?? ''];
      [row.name, row.line1, row.line2].forEach((line, at) => {
        line.full = texts[at];
        line.setText(texts[at]);
      });
    });
  }

  // ---- layout -------------------------------------------------------------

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
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);

    const chipW = (w - 8) / 2;
    this.modeChips.forEach((chip, i) => {
      const x = c.right - chipW / 2 - i * (chipW + 8);
      chip.setPosition(x, c.top + 68);
      chip.setSize(chipW, 30);
      chip.text.setFontSize(view.width < 340 ? 10 : 11);
    });

    if (this.mode === 'track') this.layoutTrack(c, view);
    else this.layoutScenarios(c, view);
  }

  layoutTrack(c, view) {
    const cx = (c.left + c.right) / 2;
    const w = c.right - c.left;

    this.trackPrev.setPosition(c.left + 17, c.top + 104);
    this.trackNext.setPosition(c.right - 17, c.top + 104);
    this.trackLabel.setPosition(cx, c.top + 104);
    this.trackLabel.setFontSize(view.width < 340 ? 10 : 11.5);
    this.trackLabel.full = this.trackLabel.full ?? this.trackLabel.text;
    this.fit(this.trackLabel, this.trackLabel.full, w - 76);

    const sumTop = c.top + 122;
    const sumH = 104;

    this.sumGfx.clear();
    glass(this.sumGfx, c.left, sumTop, w, sumH, 16, {
      tint: PAL.glass,
      alpha: 0.86,
      edge: PAL.glassEdge,
      edgeAlpha: 0.3,
      lift: false
    });

    this.sumLines.forEach((line, i) => {
      line.setPosition(c.right - 12, sumTop + 14 + i * 19);
      line.setFontSize(view.width < 340 ? 8 : 9.5);
      if (line.visible) this.fit(line, line.full ?? line.text, w - 24);
    });

    const listTop = sumTop + sumH + 8;
    const listBottom = c.top + c.height - 8;
    this.empty.setPosition(cx, (listTop + listBottom) / 2);
    this.empty.setFontSize(view.width < 340 ? 10 : 11);

    if (this.mode === 'track') {
      const short = view.height < 640;
      this.dayList.configure({
        top: listTop,
        bottom: listBottom,
        left: c.left,
        right: c.right,
        rowH: short ? 88 : 108,
        gap: 6,
        active: true
      });
    }
  }

  layoutScenarios(c, view) {
    const cx = (c.left + c.right) / 2;
    const w = c.right - c.left;

    this.runBtn.setPosition(cx, c.top + 112);
    this.runBtn.setSize(w, 48);
    this.runBtn.text.setFontSize(view.width < 340 ? 13 : 15);

    this.runNote.setPosition(cx, c.top + 148);
    this.runNote.setFontSize(view.width < 340 ? 8 : 9.5);
    this.fit(this.runNote, this.runNote.full ?? this.runNote.text, w);

    const top = c.top + 160;
    const bottom = c.top + c.height - 8;
    const gap = 6;
    const rowH = Math.max(52, Math.min(88, (bottom - top - gap * 5) / 6));
    const used = rowH * 6 + gap * 5;
    const start = top + Math.max(0, (bottom - top - used) / 2);

    this.resultRows.forEach((row, i) => {
      const y = start + i * (rowH + gap);
      if (!row.visible) return;

      row.gfx.clear();
      glass(row.gfx, c.left, y, w, rowH, 12, {
        tint: PAL.glass,
        alpha: 0.82,
        edge: row.good ? PAL.mint : PAL.orange,
        edgeAlpha: 0.45,
        lift: false
      });

      row.name.setPosition(c.right - 12, y + rowH * 0.24);
      row.line1.setPosition(c.right - 12, y + rowH * 0.52);
      row.line2.setPosition(c.right - 12, y + rowH * 0.79);
      row.name.setFontSize(view.width < 340 ? 10 : 11);
      row.line1.setFontSize(view.width < 340 ? 8 : 8.5);
      row.line2.setFontSize(view.width < 340 ? 8 : 8.5);

      [row.name, row.line1, row.line2].forEach((line) =>
        this.fit(line, line.full ?? line.text, w - 24)
      );
    });
  }

  /// Cuts a long line down with an ellipsis so it stays inside the panel.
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
