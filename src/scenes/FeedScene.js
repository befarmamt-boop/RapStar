// The social feed: where the artist posts and the fans answer — likes,
// comments and the clout that comes with being seen — with what the rest of
// the music world is saying in between. One post a day.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { cloutOf } from '../game/engine/social.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { createNameField } from '../ui/nameField.js';
import { glass } from '../ui/glass.js';
import { VirtualList } from '../ui/scroll.js';

const ROWS = 12;

export class FeedScene extends BaseScene {
  constructor() {
    super('Feed');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.page = 0;
    this.hint = null;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'فید اجتماعی', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'پست بگذار؛ ببین طرفدارها چی می‌گن.', 10.5, PAL.inkDim).setOrigin(
      1,
      0.5
    );

    // Who is talking, and how much clout the name carries.
    this.cloutGfx = this.add.graphics();
    this.cloutCaption = label(this, 0, 0, 'کلوت', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5);
    this.cloutValue = label(this, 0, 0, '۰', 24, '#ffc94a', '700').setOrigin(1, 0.5);
    this.cloutNote = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0, 0.5);

    // The composer: one post a day, typed in the same field the name uses.
    this.compGfx = this.add.graphics();
    this.field = createNameField({ placeholder: 'چی تو ذهنته؟', onEnter: () => this.send() });
    this.sendBtn = new Button(this, {
      text: 'پست بگذار',
      icon: 'message-circle',
      style: 'primary',
      size: 13,
      height: 38,
      onPress: () => this.send()
    });
    this.note = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);

    this.rows = [];
    for (let i = 0; i < ROWS; i += 1) {
      this.rows.push({
        gfx: this.add.graphics(),
        head: label(this, 0, 0, '', 10, PAL.inkDim, '700').setOrigin(1, 0.5),
        time: label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0, 0.5),
        text: label(this, 0, 0, '', 11.5, PAL.ink, '600').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5),
        item: null,
        visible: false
      });
    }

    this.empty = label(this, 0, 0, 'هنوز فیدی نیست؛ اولین پست رو بذار.', 11, PAL.inkFaint, '600').setOrigin(
      0.5
    );

    // The feed scrolls: only the posts on screen exist, and the next batch
    // loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.rows,
      rowH: 74,
      gap: 6,
      chunk: 12,
      key: () => 'Feed',
      parts: (row) => [row.gfx, row.head, row.time, row.text, row.meta],
      bind: (row, item) => this.bindRow(row, item),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.events.once('shutdown', () => this.field.destroy());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.field.el.blur();
    this.scene.start('Social');
  }

  send() {
    if (this.leaving) return;
    const post = game.post(this.field.value);

    if (!post) {
      feel('deny');
      this.hint = 'امروز پست گذاشتی؛ فردا یکی دیگه';
      this.refresh();
      this.hintTimer?.remove();
      this.hintTimer = this.time.delayedCall(1900, () => {
        this.hintTimer = null;
        this.hint = null;
        this.refresh();
      });
      return;
    }

    feel('publish');
    click(1.1);
    this.field.value = '';
    this.hint = null;
    this.list.core.scrollTo(0, true);
    this.refresh();
  }

  /// Everything in the feed: the artist's own posts and what the rivals
  /// have been up to, newest first.
  items() {
    const list = [];

    for (const post of game.posts ?? []) {
      list.push({
        day: post.day,
        mine: true,
        head: game.name || 'تو',
        text: post.text,
        meta: `پسند ${faShort(post.likes)} · نظر ${faShort(post.comments)} · کلوت +${fa(post.clout)}`,
        color: '#ffc94a'
      });
    }

    // The artist's own music video news goes on the feed beside the posts.
    for (const item of game.videoNews ?? []) {
      list.push({
        day: item.day,
        mine: true,
        head: item.outlet ?? 'خبر خودت',
        text: item.text,
        meta: 'موزیک ویدیو',
        color: item.color ?? '#54e8b0'
      });
    }

    // What a year's awards ceremony decided goes on the feed as news: the
    // artist's own wins under their own name, the rivals' under the show's.
    for (const item of game.awardsNews ?? []) {
      list.push({
        day: item.day,
        mine: Boolean(item.mine),
        head: item.mine ? 'خبر خودت' : item.outlet ?? 'مراسم جایزه',
        text: item.text,
        meta: 'مراسم جایزه',
        color: item.color ?? '#ffc94a'
      });
    }

    for (const rival of game.rivals ?? []) {
      for (const item of rival.news ?? []) {
        list.push({
          day: item.day,
          mine: false,
          head: item.outlet ?? rival.name,
          text: item.text,
          meta: 'خبر دنیای موسیقی',
          color: item.color ?? '#ffc94a'
        });
      }
    }

    list.sort((a, b) => b.day - a.day || Number(b.mine) - Number(a.mine));
    return list;
  }

  refresh() {
    this.hud.refresh();

    const posted = game.lastPostDay === game.day;
    this.cloutValue.setText(faShort(cloutOf(game)));

    const note = posted
      ? `امروز پست گذاشتی · روز ${fa(game.day)}`
      : `روز ${fa(game.day)} · امروز هنوز پست نذاشتی`;
    this.cloutNote.full = note;
    this.cloutNote.setText(note);

    this.sendBtn.setEnabled(!posted);
    this.sendBtn.setText(posted ? 'امروز پست گذاشتی' : 'پست بگذار');

    if (this.hint) {
      this.note.setText(this.hint);
      this.note.setColor('#ff9a4d');
    } else {
      const line = posted
        ? 'فردا دوباره می‌تونی پست بذاری'
        : 'پست‌ها روی طرفدارها و کلوتت اثر دارن';
      this.note.full = line;
      this.note.setText(line);
      this.note.setColor(PAL.inkFaint);
    }

    const list = this.items();

    this.empty.setVisible(list.length === 0);
    this.list.setItems(list);
    this.layout(this.view);
  }

  bindRow(row, item) {
    row.item = item;
    row.head.full = item.head;
    row.time.full = `روز ${fa(item.day)}`;
    row.text.full = item.text;
    row.meta.full = item.meta;

    row.head.setText(item.head);
    row.head.setColor(item.color);
    row.time.setText(row.time.full);
    row.text.setText(item.text);
    row.meta.setText(item.meta);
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

    // The clout panel.
    const cloutTop = c.top + 56;
    const cloutH = 54;
    this.cloutGfx.clear();
    glass(this.cloutGfx, c.left, cloutTop, w, cloutH, 16, {
      tint: PAL.glass,
      alpha: 0.86,
      edge: 0xffc94a,
      edgeAlpha: 0.45,
      glow: PAL.violetDeep,
      glowAlpha: 0.18
    });

    this.cloutCaption.setPosition(c.right - 14, cloutTop + 15);
    this.cloutValue.setPosition(c.right - 14, cloutTop + 37);
    this.cloutValue.setFontSize(view.width < 340 ? 20 : 24);
    this.cloutNote.setPosition(c.left + 14, cloutTop + cloutH / 2);
    this.cloutNote.setFontSize(view.width < 340 ? 8.5 : 9.5);
    this.fit(this.cloutNote, this.cloutNote.full ?? this.cloutNote.text, Math.max(60, w - 96));

    // The composer: the field and the button under it.
    const compTop = cloutTop + cloutH + 8;
    const compH = 100;
    this.compGfx.clear();
    glass(this.compGfx, c.left, compTop, w, compH, 16, { tint: PAL.glass, alpha: 0.82 });

    this.field.place(cx, compTop + 28, w - 24, view.zoom);
    this.sendBtn.setPosition(cx, compTop + 72);
    this.sendBtn.setSize(w - 24, 36);
    this.sendBtn.text.setFontSize(view.width < 340 ? 11 : 13);

    this.note.setPosition(cx, compTop + compH + 13);
    this.note.setFontSize(view.width < 340 ? 8.5 : 9.5);
    this.fit(this.note, this.note.full ?? this.note.text, w);

    // The feed itself scrolls under the composer to the foot of the screen.
    const listTop = compTop + compH + 24;
    const listBottom = c.top + c.height - 8;
    this.empty.setPosition(cx, (listTop + listBottom) / 2);
    this.empty.setFontSize(view.width < 340 ? 10 : 11);

    const short = view.height < 640;
    this.list.configure({
      top: listTop,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH: short ? 64 : 80,
      gap: 6,
      active: true
    });
  }

  layoutRow(row, left, y, w, rowH) {
    const compact = rowH < 76;

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 14, {
      tint: PAL.glass,
      alpha: 0.82,
      edge: row.item?.mine ? 0xffc94a : PAL.stroke,
      edgeAlpha: row.item?.mine ? 0.8 : 0.5,
      glow: row.item?.mine ? PAL.gold : 0,
      glowAlpha: 0.14
    });
    if (row.item?.mine) {
      row.gfx.fillStyle(0xffc94a, 0.06);
      row.gfx.fillRoundedRect(left, y, w, rowH, 14);
    }

    row.head.setPosition(left + w - 12, y + (compact ? 13 : 16));
    row.time.setPosition(left + 12, y + (compact ? 13 : 16));
    row.text.setPosition(left + w - 12, y + rowH * 0.52);
    row.meta.setPosition(left + w - 12, y + rowH - (compact ? 12.5 : 16));

    row.head.setFontSize(this.view.width < 340 ? 9 : 10);
    row.text.setFontSize(compact || this.view.width < 340 ? 10.5 : 11.5);
    row.meta.setFontSize(this.view.width < 340 ? 8.5 : 9.5);

    this.fit(row.head, row.head.full ?? row.head.text, w * 0.55);
    this.fit(row.text, row.text.full ?? row.text.text, w - 24);
    this.fit(row.meta, row.meta.full ?? row.meta.text, w - 24);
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
