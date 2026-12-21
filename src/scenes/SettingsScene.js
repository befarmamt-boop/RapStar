// Settings: the handful of switches the game actually acts on. Each one changes
// something at once — the haptics, the room's light, the click — and is kept on
// the device so it is still where the player left it.

import { PAL } from '../game/palette.js';
import { settings, saveSettings } from '../game/settings.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { Toggle } from '../ui/Toggle.js';
import { fa } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { ScrollPage } from '../ui/scroll.js';

const VOLUME_STEP = 10;

export class SettingsScene extends BaseScene {
  constructor() {
    super('Settings');
  }

  create() {
    this.mountChrome({ nav: 'Settings' });
    this.mounted = true;
    this.leaving = false;

    this.heading = label(this, 0, 0, 'تنظیمات', 17, PAL.ink, '700').setOrigin(1, 0.5);

    this.items = [
      { type: 'title', text: 'عمومی' },
      { type: 'toggle', key: 'haptics', name: 'لرزش', note: 'بازخورد لمسی' },
      { type: 'title', text: 'گرافیک' },
      { type: 'toggle', key: 'effects', name: 'افکت‌های صحنه', note: 'نور صحنه و نوار پایین' },
      { type: 'title', text: 'صدا' },
      { type: 'toggle', key: 'sound', name: 'صدای بازی', note: 'کلیک رابط' },
      { type: 'volume', name: 'میزان صدا' }
    ].map((item) => {
      if (item.type === 'title') {
        return { ...item, label: label(this, 0, 0, item.text, 11, PAL.inkDim, '700').setOrigin(1, 0.5) };
      }

      // The row's panel is built first so the control on it — a switch or the
      // two volume buttons — is drawn on top of it, not behind.
      const gfx = this.add.graphics();

      if (item.type === 'toggle') {
        const toggle = new Toggle(this, {
          value: settings[item.key],
          onChange: (value) => this.flip(item.key, value)
        });
        return {
          ...item,
          gfx,
          toggle,
          name: label(this, 0, 0, item.name, 13, PAL.ink, '600').setOrigin(1, 0.5),
          note: label(this, 0, 0, item.note, 9.5, PAL.inkFaint).setOrigin(1, 0.5)
        };
      }

      const minus = new Button(this, {
        text: '−',
        style: 'ghost',
        size: 16,
        width: 34,
        height: 30,
        radius: 9,
        onPress: () => this.nudge(-VOLUME_STEP)
      });
      const plus = new Button(this, {
        text: '+',
        style: 'ghost',
        size: 16,
        width: 34,
        height: 30,
        radius: 9,
        onPress: () => this.nudge(VOLUME_STEP)
      });
      return {
        ...item,
        gfx,
        minus,
        plus,
        name: label(this, 0, 0, item.name, 13, PAL.ink, '600').setOrigin(1, 0.5),
        value: label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(0.5)
      };
    });

    this.footNote = label(
      this,
      0,
      0,
      'تنظیمات خودشون ذخیره می‌شن.',
      9.5,
      PAL.inkFaint,
      '500'
    ).setOrigin(0.5);

    this.debugBtn = new Button(this, {
      text: 'تحلیل و دیباگ',
      icon: 'sliders-horizontal',
      style: 'ghost',
      size: 12,
      height: 44,
      radius: 12,
      onPress: () => this.openDebug()
    });

    // Everything under the heading sits in one scroll layer, so the whole
    // page scrolls together when it is taller than the screen.
    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
    };
    for (const item of this.items) {
      if (item.type === 'title') {
        add(item.label);
        continue;
      }
      add(item.gfx);
      add(item.name);
      if (item.type === 'toggle') {
        add(item.note);
        add(item.toggle.gfx);
        add(item.toggle.zone);
      } else {
        add(item.minus.gfx);
        add(item.minus.text);
        add(item.minus.icon);
        add(item.minus.zone);
        add(item.plus.gfx);
        add(item.plus.text);
        add(item.plus.icon);
        add(item.plus.zone);
        add(item.value);
      }
    }
    add(this.debugBtn.gfx);
    add(this.debugBtn.text);
    add(this.debugBtn.icon);
    add(this.debugBtn.zone);
    add(this.footNote);
    this.contentTop = 0;

    this.scrollPage = new ScrollPage(this, {
      key: () => 'Settings',
      place: (offset) => {
        this.content.y = this.contentTop - offset;
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    this.input.keyboard.on('keydown-ESC', () => this.go('Home'));
    this.input.keyboard.on('keydown-D', () => this.openDebug());

    this.applyView(this.scale.gameSize);
  }

  openDebug() {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start('Analytics');
  }

  flip(key, value) {
    settings[key] = value;
    saveSettings();

    if (key === 'effects') {
      this.backdrop.layout(this.view.width, this.view.height);
    }
    if (key === 'sound' && value) click(0.8);
  }

  nudge(step) {
    const next = Math.max(0, Math.min(100, settings.volume + step));
    if (next === settings.volume) return;
    settings.volume = next;
    saveSettings();
    click(0.9);
    this.refresh();
  }

  refresh() {
    this.hud.refresh();

    this.items.forEach((item) => {
      if (item.type === 'volume') {
        item.value.setText(`${fa(settings.volume)}٪`);
        item.minus.setEnabled(settings.volume > 0);
        item.plus.setEnabled(settings.volume < 100);
      }
    });
  }

  layout(view) {
    if (!this.mounted) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    const w = c.right - c.left;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);
    this.nav.layout(view);

    this.heading.setPosition(c.right, c.top + 18);

    const titleH = 24;
    const rowH = 44;
    const gap = 6;
    const blocks = this.items.map((item) => (item.type === 'title' ? titleH : rowH));
    const blockH = blocks.reduce((sum, h) => sum + h, 0) + gap * (this.items.length - 1);
    const total = blockH + 12 + rowH + gap + 34;

    const top = c.top + 46;
    const bottom = c.top + c.height - 6;
    const avail = Math.max(80, bottom - top);
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;

    let y = 0;
    this.items.forEach((item) => {
      if (item.type === 'title') {
        item.label.setPosition(c.right, y + titleH / 2);
        y += titleH + gap;
        return;
      }

      const midY = y + rowH / 2;
      item.gfx.clear();
      glass(item.gfx, c.left, y, w, rowH, 14, { tint: PAL.glass, alpha: 0.82 });

      item.name.setPosition(c.right - 13, item.type === 'toggle' ? midY - 8 : midY);

      if (item.type === 'toggle') {
        item.note.setPosition(c.right - 13, midY + 9);
        item.toggle.setPosition(c.left + 16 + 27, midY);
        item.toggle.setSize(54, 28);
      } else {
        // −, the value and + sit at the left of the row.
        const baseX = c.left + 14;
        item.minus.setPosition(baseX + 17, midY);
        item.value.setPosition(baseX + 34 + 33, midY);
        item.plus.setPosition(baseX + 34 + 66 + 17, midY);
        item.minus.setSize(34, 30);
        item.plus.setSize(34, 30);
      }

      y += rowH + gap;
    });

    this.debugBtn.setPosition(cx, y + rowH / 2);
    this.debugBtn.setSize(w, rowH);
    this.debugBtn.text.setFontSize(12);
    y += rowH + gap;

    this.footNote.setPosition(cx, y + 10);
    y += 24;

    this.contentHeight = y + 10;
    this.scrollPage.configure({
      top: this.contentTop,
      bottom,
      contentHeight: this.contentHeight,
      active: true
    });
    this.content.y = this.contentTop - this.scrollPage.core.offset;
    this.refresh();
  }
}