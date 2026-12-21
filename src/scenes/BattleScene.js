// Diss battles: pick one of the rival rappers and go track for track. The
// newest track's quality and the clout each side carries decide who takes
// it; a win lifts the name and the followers, a loss takes some of both.
// One battle a day.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { cloutOf, rivalClout } from '../game/engine/social.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { VirtualList } from '../ui/scroll.js';

export class BattleScene extends BaseScene {
  constructor() {
    super('Battle');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'بتل دیس', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'کیفیت آخرین ترک و کلوتت تعیین می‌کنه کی می‌بره.', 10.5, PAL.inkDim).setOrigin(
      1,
      0.5
    );

    // The artist's own side: the newest track and the clout behind it.
    this.meGfx = this.add.graphics();
    this.meTitle = label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(1, 0.5);
    this.meMeta = label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5);

    this.rows = (game.rivals ?? []).map((rival) => {
      const row = {
        rival,
        gfx: this.add.graphics(),
        name: label(this, 0, 0, '', 12.5, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5),
        action: new Button(this, {
          text: 'دیسش کن',
          style: 'ghost',
          size: 10,
          height: 30,
          radius: 9,
          onPress: () => this.pick(row)
        })
      };
      return row;
    });

    // The rivals scroll: only the rows on screen exist, and the next batch
    // loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.rows,
      rowH: 62,
      gap: 6,
      chunk: 10,
      key: () => 'Battle',
      parts: (row) => [
        row.gfx,
        row.name,
        row.meta,
        row.action.gfx,
        row.action.text,
        row.action.icon,
        row.action.zone
      ],
      bind: (row, rival) => this.bindRow(row, rival),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    // The result of today's battle.
    this.resultGfx = this.add.graphics();
    this.resultTitle = label(this, 0, 0, '', 14, PAL.ink, '700').setOrigin(0.5);
    this.resultLine = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(0.5);
    this.resultEffects = label(this, 0, 0, '', 10, PAL.inkFaint, '600').setOrigin(0.5);
    this.note = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);

    this.input.keyboard.on('keydown-ESC', () => this.backPress());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Social');
  }

  pick(row) {
    if (this.leaving || !row || !row.rival) return;
    const record = game.battle(row.rival.id);
    if (!record) {
      feel('deny');
      return;
    }

    feel(record.won ? 'publish' : 'deny');
    click(record.won ? 1.2 : 0.7);
    this.refresh();
  }

  refresh() {
    this.hud.refresh();

    const track = game.latestTrack ?? null;
    const fought = game.lastBattleDay === game.day;
    const record = game.battles?.find((battle) => battle.day === game.day) ?? null;

    const meTitle = track
      ? `«${track.title}» · کیفیت ${fa(track.quality)}`
      : 'هنوز ترکی منتشر نکردی';
    const meMeta = `کلوت تو: ${fa(cloutOf(game))} · طرفدار: ${faShort(game.followers)}`;

    this.meTitle.full = meTitle;
    this.meMeta.full = meMeta;
    this.meTitle.setText(meTitle);
    this.meMeta.setText(meMeta);

    const show = Boolean(record);
    [this.resultGfx, this.resultTitle, this.resultLine, this.resultEffects].forEach((part) =>
      part.setVisible(show)
    );

    if (record) {
      this.resultTitle.full = record.won
        ? `بردی! «${record.rivalName}» رو خوابوندی`
        : `باختی! «${record.rivalName}» برد`;
      this.resultTitle.setColor(record.won ? '#4fdc8b' : '#ff6b7a');

      this.resultLine.full = `تو ${fa(record.mine)} (${fa(record.mineQuality)}+${fa(record.mineClout)}) · اون ${fa(record.theirs)} (${fa(record.theirQuality)}+${fa(record.theirClout)})`;

      const sign = (value) => `${value >= 0 ? '+' : '−'}${faShort(Math.abs(value))}`;
      this.resultEffects.full = `طرفدار ${sign(record.followers)} · شهرت ${sign(record.fame)} · کلوت ${sign(record.clout)}`;

      this.resultTitle.setText(this.resultTitle.full);
      this.resultLine.setText(this.resultLine.full);
      this.resultEffects.setText(this.resultEffects.full);
    }

    this.note.full = fought
      ? 'امروز دیست رو زدی؛ فردا دوباره می‌تونی وارد بشی.'
      : track
        ? 'یکی رو انتخاب کن؛ امروز یه بتل داری.'
        : 'اول یه ترک منتشر کن تا بتونی وارد بتل بشی.';
    this.note.setText(this.note.full);

    this.list.setItems(game.rivals ?? []);
    this.layout(this.view);
  }

  bindRow(row, rival) {
    const track = game.latestTrack ?? null;
    const fought = game.lastBattleDay === game.day;
    const latest = rival.tracks?.[0] ?? null;

    row.rival = rival;
    row.name.full = rival.name;
    row.meta.full = latest
      ? `آخرین ترک: کیفیت ${fa(latest.quality)} · کلوت ${fa(rivalClout(rival))}`
      : `کلوت ${fa(rivalClout(rival))}`;

    row.name.setText(row.name.full);
    row.meta.setText(row.meta.full);
    row.action.setEnabled(!fought && Boolean(track) && Boolean(latest));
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

    // The artist's own side.
    const meTop = c.top + 56;
    const meH = 58;
    this.meGfx.clear();
    glass(this.meGfx, c.left, meTop, w, meH, 16, {
      tint: PAL.glass,
      alpha: 0.86,
      edge: 0xffc94a,
      edgeAlpha: 0.45,
      glow: PAL.violetDeep,
      glowAlpha: 0.18
    });

    this.meTitle.setPosition(c.right - 14, meTop + 18);
    this.meMeta.setPosition(c.right - 14, meTop + 40);
    this.meTitle.setFontSize(view.width < 340 ? 10 : 11.5);
    this.meMeta.setFontSize(view.width < 340 ? 8.5 : 9.5);
    this.fit(this.meTitle, this.meTitle.full ?? this.meTitle.text, w - 28);
    this.fit(this.meMeta, this.meMeta.full ?? this.meMeta.text, w - 28);

    // The result of the day, pinned at the foot.
    const resultH = 96;
    const resTop = c.top + c.height - resultH - 6;
    this.resultGfx.clear();
    glass(this.resultGfx, c.left, resTop, w, resultH, 16, { tint: PAL.glass, alpha: 0.84 });

    this.resultTitle.setPosition(cx, resTop + 22);
    this.resultLine.setPosition(cx, resTop + 48);
    this.resultEffects.setPosition(cx, resTop + 72);
    this.resultTitle.setFontSize(view.width < 340 ? 12 : 14);
    this.resultLine.setFontSize(view.width < 340 ? 8.5 : 10);
    this.resultEffects.setFontSize(view.width < 340 ? 8.5 : 10);
    this.fit(this.resultTitle, this.resultTitle.full ?? this.resultTitle.text, w - 24);
    this.fit(this.resultLine, this.resultLine.full ?? this.resultLine.text, w - 24);
    this.fit(this.resultEffects, this.resultEffects.full ?? this.resultEffects.text, w - 24);

    this.note.setPosition(cx, resTop - 12);
    this.note.setFontSize(view.width < 340 ? 8.5 : 9.5);
    this.fit(this.note, this.note.full ?? this.note.text, w);

    // The rivals scroll between the artist's card and the result of the day.
    const rowsTop = meTop + meH + 8;
    const rowsBottom = resTop - 30;
    const short = view.height < 640;
    this.list.configure({
      top: rowsTop,
      bottom: rowsBottom,
      left: c.left,
      right: c.right,
      rowH: short ? 54 : 64,
      gap: 6,
      active: true
    });
  }

  layoutRow(row, left, y, w, rowH) {
    const midY = y + rowH / 2;

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 13, { tint: PAL.glass, alpha: 0.82 });

    row.name.setPosition(left + w - 12, midY - 9);
    row.meta.setPosition(left + w - 12, midY + 9);
    row.name.setFontSize(this.view.width < 340 ? 11 : 12.5);
    row.meta.setFontSize(this.view.width < 340 ? 8.5 : 9.5);

    const btnW = Math.min(84, w * 0.27);
    row.action.setPosition(left + 10 + btnW / 2, midY);
    row.action.setSize(btnW, 30);
    row.action.text.setFontSize(btnW < 70 ? 8.5 : 10);

    this.fit(row.name, row.name.full ?? row.name.text, w - btnW - 28);
    this.fit(row.meta, row.meta.full ?? row.meta.text, w - btnW - 28);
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
