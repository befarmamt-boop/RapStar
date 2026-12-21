// The tour: the artist takes the stage city by city. Each city is a row of
// glass with its venue and capacity, the tickets and what the night would
// bring, and the meter of how much of the room sells. One pill button at the
// foot plays the city in hand; a city whose door is not open, or a night
// squeezed right after the last one, has its own word on the row.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { CITIES, fatigueFor, tourPlan } from '../game/engine/tour.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { VirtualList } from '../ui/scroll.js';

const ROWS = 10;

export class TourScene extends BaseScene {
  constructor() {
    super('Tour');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.note = null;
    this.noteTimer = null;

    // The city in hand: the first one the artist can play, else the first.
    const firstOpen = CITIES.findIndex((city) => tourPlan(game, city).open);
    this.index = firstOpen >= 0 ? firstOpen : 0;
    this.page = Math.floor(this.index / ROWS);

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'تور کنسرت', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'شهر رو انتخاب کن تا بلیت‌ها فروش برن', 10.5, PAL.inkDim).setOrigin(1, 0.5);

    this.rows = [];
    for (let i = 0; i < ROWS; i += 1) {
      const row = {
        gfx: this.add.graphics(),
        title: label(this, 0, 0, '', 13, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9, PAL.inkDim, '600').setOrigin(1, 0.5),
        note: label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        ticket: label(this, 0, 0, '', 10, '#ffc94a', '700').setOrigin(0, 0.5),
        income: label(this, 0, 0, '', 9.5, PAL.inkDim, '700').setOrigin(0, 0.5),
        meterText: label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0, 0.5),
        meterGfx: this.add.graphics(),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5),
        city: null,
        plan: null,
        on: false,
        visible: false
      };
      row.zone.setInteractive({ useHandCursor: true });
      row.zone.on('pointerup', () => {
        if (this.tapOk()) this.pick(row);
      });
      this.rows.push(row);
    }

    // The cities scroll: only the rows on screen exist, and the next batch
    // loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.rows,
      rowH: 88,
      gap: 6,
      chunk: 8,
      key: () => 'Tour',
      parts: (row) => [
        row.gfx,
        row.title,
        row.meta,
        row.note,
        row.ticket,
        row.income,
        row.meterText,
        row.meterGfx,
        row.zone
      ],
      bind: (row, city, index) => this.bindRow(row, city, index),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.hint = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);

    this.playBtn = new Button(this, {
      text: 'اجرا',
      style: 'primary',
      size: 16,
      height: 50,
      radius: 25,
      onPress: () => this.play()
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => {
        if (!this.tapOk()) return;
        const row = this.rows.filter((item) => item.visible && item.city)[i];
        if (row) this.pick(row);
      });
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Studio');
  }

  pick(row) {
    if (this.leaving) return;
    if (!row || !row.city || row.index === undefined) return;
    if (row.index === this.index) return;
    this.index = row.index;
    this.note = null;
    this.noteTimer?.remove();
    this.noteTimer = null;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  play() {
    if (this.leaving) return;
    const city = CITIES[this.index];
    if (!city) return;

    const result = game.playShow(city.id);
    if (!result.ok) {
      feel('deny');
      this.note = `برای ${city.name} هنوز ${faShort(city.fans)} طرفدار و ${fa(city.fame)} شهرت لازمه`;
      this.showNote('#ff9a4d');
      return;
    }

    feel('publish');
    click(1.1);
    const money = result.money;
    const moneyText =
      money >= 0 ? `+${faShort(money)} پول` : `−${faShort(-money)} پول`;
    this.note = `اجرا انجام شد · ${fa(result.plan.sold)} بلیت · +${faShort(result.followers)} طرفدار · +${fa(result.fame)} شهرت · ${moneyText}`;
    this.showNote('#4fdc8b');
  }

  showNote(color) {
    this.refresh();
    if (this.note && this.hint) this.hint.setColor(color);
  }

  refresh() {
    this.hud.refresh();
    this.index = Math.max(0, Math.min(CITIES.length - 1, this.index));

    this.list.setItems(CITIES);

    const chosen = CITIES[this.index] ?? null;
    const plan = chosen ? tourPlan(game, chosen) : null;

    if (this.note) {
      this.hint.setText(this.note);
      this.noteTimer?.remove();
      this.noteTimer = this.time.delayedCall(5200, () => {
        this.noteTimer = null;
        this.note = null;
        this.refresh();
      });
    } else if (chosen && plan) {
      if (!plan.open) {
        this.hint.setText(
          `برای ${chosen.name} ${faShort(chosen.fans)} طرفدار و ${fa(chosen.fame)} شهرت لازمه`
        );
        this.hint.setColor('#ff9a4d');
      } else if (plan.fatigue > 0) {
        this.hint.setText(
          `خستگی تور: فروش این شب ${fa(Math.round(plan.fatigue * 100))}٪ کم می‌شه`
        );
        this.hint.setColor('#ff9a4d');
      } else {
        this.hint.setText(
          `${faShort(plan.sold)} بلیت · بلیت ${fa(chosen.ticket)} پول · خالص ${faShort(plan.income)} پول`
        );
        this.hint.setColor(PAL.inkFaint);
      }
    }

    if (chosen && plan) {
      this.playBtn.setEnabled(plan.open);
      this.playBtn.setText(
        plan.open ? `اجرا · ${chosen.name} · ${faShort(plan.income)} پول` : `اجرا · ${chosen.name}`
      );
    }

    this.layout(this.view);
  }

  bindRow(row, city, index) {
    const plan = tourPlan(game, city);
    const open = plan.open;
    const fatigue = fatigueFor(game);
    row.city = city;
    row.index = index;
    row.plan = plan;
    row.on = index === this.index;

    row.title.setText(city.name);
    row.meta.setText(`${city.venue} · ${fa(city.capacity)} صندلی`);
    row.note.setText(open ? '' : `طرفدار لازم ${faShort(city.fans)} · شهرت لازم ${fa(city.fame)}`);
    row.note.setColor('#ff9a4d');
    row.ticket.setText(`بلیت ${fa(city.ticket)} پول`);
    row.income.setText(
      plan.income >= 0 ? `درآمد ${faShort(plan.income)} پول` : `ضرر ${faShort(-plan.income)} پول`
    );
    row.income.setColor(plan.income >= 0 ? '#4fdc8b' : '#ff6b7a');

    const pct = Math.round(plan.fill * 100);
    const tired = fatigue > 0 ? ` · خستگی ${fa(Math.round(fatigue * 100))}٪` : '';
    row.meterText.setText(`فروش ${fa(pct)}٪${tired}`);
  }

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
    this.sub.setFontSize(view.width < 340 ? 9 : 10.5);

    const btnH = 50;
    const btnY = c.top + c.height - 12 - btnH / 2;
    this.playBtn.setPosition(cx, btnY);
    this.playBtn.setSize(w, btnH);
    this.playBtn.text.setFontSize(view.width < 340 ? 13 : 16);

    const hintY = btnY - btnH / 2 - 14;
    this.hint.setPosition(cx, hintY);
    let hintSize = view.width < 340 ? 8.5 : 9.5;
    this.hint.setFontSize(hintSize);
    while (this.hint.width > w && hintSize > 7) {
      hintSize -= 0.5;
      this.hint.setFontSize(hintSize);
    }

    const listTop = c.top + 62;
    const listBottom = hintY - 16;
    const short = view.height < 640;
    this.list.configure({
      top: listTop,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH: short ? 80 : 92,
      gap: 6,
      active: true
    });
  }

  layoutRow(row, left, y, w, rowH) {
    const midY = y + rowH / 2;
    const plan = row.plan;
    const on = row.on;
    const open = Boolean(plan && plan.open);

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 14, {
      tint: PAL.glass,
      alpha: on ? 0.86 : 0.72,
      edge: on ? PAL.gold : PAL.glassEdge,
      edgeAlpha: on ? 0.8 : 0.3,
      glow: on ? PAL.gold : 0,
      glowAlpha: 0.12,
      lift: false
    });
    if (on) {
      row.gfx.fillStyle(PAL.gold, 0.85);
      row.gfx.fillRoundedRect(left + w - 3.5, y + 10, 3, rowH - 20, 1.5);
    }

    row.title.setPosition(left + w - 14, y + rowH * 0.18);
    row.title.setFontSize(this.view.width < 340 ? 12 : 13);
    row.title.setColor(open ? PAL.ink : PAL.inkDim);
    row.meta.setPosition(left + w - 14, y + rowH * 0.39);
    row.meta.setFontSize(this.view.width < 340 ? 8.5 : 9);
    row.meta.setColor(open ? PAL.inkDim : PAL.inkFaint);
    row.note.setPosition(left + w - 14, y + rowH * 0.56);
    row.note.setFontSize(this.view.width < 340 ? 8 : 8.5);

    row.ticket.setPosition(left + 14, y + rowH * 0.21);
    row.ticket.setFontSize(this.view.width < 340 ? 9 : 10);
    row.income.setPosition(left + 14, y + rowH * 0.44);
    row.income.setFontSize(this.view.width < 340 ? 8.5 : 9.5);

    // The sold-out meter: its figure on the left and the bar filling from
    // the right, the way a Persian bar reads.
    const meterY = y + rowH - 11;
    row.meterText.setPosition(left + 14, meterY);
    row.meterText.setFontSize(this.view.width < 340 ? 8 : 8.5);
    const barX = left + 14 + row.meterText.width + 8;
    const barW = Math.max(30, left + w - 14 - barX);
    const barH = 5;
    row.meterGfx.clear();
    row.meterGfx.fillStyle(PAL.panelAlt, 0.9);
    row.meterGfx.fillRoundedRect(barX, meterY - barH / 2, barW, barH, barH / 2);
    const fill = plan ? Math.max(0, Math.min(1, plan.fill)) : 0;
    if (fill > 0) {
      const fillW = Math.max(barH, barW * fill);
      row.meterGfx.fillStyle(open ? (on ? PAL.gold : PAL.violetHi) : PAL.glassEdge, 0.95);
      row.meterGfx.fillRoundedRect(barX + barW - fillW, meterY - barH / 2, fillW, barH, barH / 2);
    }

    row.zone.setPosition(left + w / 2, midY);
    row.zone.setSize(w, rowH);
    const hit = row.zone.input?.hitArea;
    if (hit) {
      hit.width = w;
      hit.height = rowH;
    }
  }
}
