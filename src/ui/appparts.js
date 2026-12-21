// The pieces the app rooms repeat only as code — the back chevron, a pool of
// notice rows and the quiet empty state — never as a layout: every app lays
// these out in its own shape and its own colours.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { notifications } from '../game/appdata.js';
import { Button, label } from './Button.js';
import { fa } from './format.js';
import { createEmptyState } from './states.js';

/// The way back out of an app room to the social list.
export function backChevron(scene, onPress, opts = {}) {
  return new Button(scene, {
    icon: 'chevron-right',
    style: 'ghost',
    width: opts.width ?? 38,
    height: opts.height ?? 30,
    radius: 10,
    onPress
  });
}

/// A pool of notice rows: an icon in its own light, what happened, its note
/// and the day it came. The pool binds the app's notifications; each app
/// lays the rows out the way that app does.
export function noticePool(scene, add, count = 10) {
  const rows = [];
  for (let i = 0; i < count; i += 1) {
    const row = {
      gfx: add(scene.add.graphics()),
      iconBg: add(scene.add.graphics()),
      icon: add(scene.add.image(0, 0, 'icon-bell').setDisplaySize(12, 12)),
      title: add(label(scene, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(1, 0.5)),
      note: add(label(scene, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5)),
      day: add(label(scene, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0, 0.5)),
      item: null
    };
    row.title.full = '';
    row.note.full = '';
    rows.push(row);
  }
  const bind = (appId) => {
    const items = notifications(game, appId);
    rows.forEach((row, i) => {
      const item = items[i] ?? null;
      row.item = item;
      const vis = Boolean(item);
      [row.gfx, row.iconBg, row.icon, row.title, row.note, row.day].forEach((p) => p.setVisible(vis));
      if (!item) return;
      row.icon.setTexture(`icon-${item.icon}`);
      row.icon.setTint(Number.parseInt(item.color.replace('#', ''), 16));
      row.title.full = item.title;
      row.title.setText(item.title);
      row.note.full = item.note;
      row.note.setText(item.note);
      row.day.setText(`روز ${fa(item.day)}`);
    });
    return rows.filter((row) => row.item).length;
  };
  return { rows, bind };
}

/// The quiet empty state each app shows when the account has nothing on it.
export function roomEmpty(scene, app, icon) {
  return createEmptyState(scene, { icon: icon ?? 'list-music', color: app.color });
}
