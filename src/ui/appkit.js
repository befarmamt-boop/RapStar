// The small drawing pieces the three in-game apps share: a cover tile, a
// waveform, a pill-shaped action and a row of in-app tabs. Each app lays these
// out in its own way — what they share is only the drawing itself, so the
// pieces stay consistent with the rest of the interface while the layouts stay
// unmistakably different.

import { click } from '../audio.js';
import { fitZone } from './zone.js';

const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif';

/// A cover tile for a track: a colour wash over dark, a vinyl ring in the
/// middle. The scene layers its own icon or label on top.
export function tileArt(gfx, x, y, size, color, r = 14) {
  gfx.fillStyle(0x0c0c0e, 1);
  gfx.fillRoundedRect(x, y, size, size, r);
  gfx.fillStyle(color, 0.55);
  gfx.fillRoundedRect(x, y, size, size * 0.64, r);
  gfx.fillStyle(color, 0.2);
  gfx.fillRoundedRect(x, y, size, size, r);
  // A soft band of light across the top, so the cover reads as glass.
  gfx.fillStyle(0xffffff, 0.07);
  gfx.fillRoundedRect(
    x + 1.5,
    y + 1.5,
    size - 3,
    Math.max(2, size * 0.18),
    Math.max(0, Math.min(r - 1.5, size * 0.14))
  );
  gfx.fillStyle(color, 0.5);
  gfx.fillRoundedRect(x + 2, y + 2, size - 4, size * 0.24, Math.max(0, Math.min(r - 2, size * 0.12)));
  gfx.lineStyle(1, 0xffffff, 0.16);
  gfx.strokeCircle(x + size / 2, y + size / 2, size * 0.3);
  gfx.fillStyle(0x000000, 0.4);
  gfx.fillCircle(x + size / 2, y + size / 2, size * 0.09);
  gfx.lineStyle(1, 0xffffff, 0.1);
  gfx.strokeRoundedRect(x + 0.5, y + 0.5, size - 1, size - 1, r);
}

/// A waveform: even bars whose heights come from the track's own seed, lit up
/// to the played point. SoundCloud's signature, drawn rather than loaded.
export function waveBars(gfx, x, y, w, h, seed, played, color, alpha = 1) {
  const n = Math.max(6, Math.floor(w / 4.5));
  const bw = w / n;
  for (let i = 0; i < n; i += 1) {
    const f = Math.abs(Math.sin(seed * 13.7 + i * 37.17) * 43758.5453) % 1;
    const bh = Math.max(2, h * (0.2 + 0.8 * f));
    const bx = x + i * bw;
    const on = (i + 0.5) / n <= played;
    gfx.fillStyle(on ? color : 0xffffff, on ? alpha * 0.95 : alpha * 0.2);
    gfx.fillRoundedRect(bx + bw * 0.22, y + (h - bh) / 2, Math.max(1.4, bw * 0.52), bh, Math.min(bw * 0.26, bh / 2));
  }
}

/// A pill-shaped action in an app's own colour: the buttons inside the apps
/// are not the game's violet or white actions — each app fills them with its
/// own identity.
export function makePill(scene, { fill = 0xffffff, ink = '#0a0a0c', icon = null, text = '', size = 12, weight = '700', onPress }) {
  const gfx = scene.add.graphics();
  const textObj = scene.add
    .text(0, 0, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: weight, color: ink })
    .setOrigin(0.5, 0.5);
  let iconObj = null;
  if (icon) {
    const tint = Number.parseInt(ink.replace('#', ''), 16);
    iconObj = scene.add.image(0, 0, `icon-${icon}`).setDisplaySize(14, 14).setTint(tint);
  }
  const zone = scene.add.zone(0, 0, 10, 10).setOrigin(0.5, 0.5);
  zone.setInteractive({ useHandCursor: true });
  zone.on('pointerup', () => {
    if (scene.tapOk && !scene.tapOk()) return;
    click(0.8);
    onPress?.();
  });

  const state = { x: 0, y: 0, w: 100, h: 36, enabled: true };

  const api = {
    gfx,
    textObj,
    iconObj,
    zone,
    setText(text) {
      textObj.setText(text);
      api.place(state.x, state.y, state.w, state.h);
    },
    setEnabled(value) {
      state.enabled = value;
      zone.input.enabled = value;
      gfx.setAlpha(value ? 1 : 0.4);
      textObj.setAlpha(value ? 1 : 0.55);
      iconObj?.setAlpha(value ? 1 : 0.55);
    },
    setVisible(value) {
      gfx.setVisible(value);
      textObj.setVisible(value);
      iconObj?.setVisible(value);
      zone.input.enabled = value && state.enabled;
    },
    place(x, y, w, h) {
      state.x = x;
      state.y = y;
      state.w = w;
      state.h = h;
      gfx.setPosition(x, y);
      fitZone(zone, x, y, w, h);
      const rr = Math.min(h / 2, 16);
      gfx.clear();
      gfx.fillStyle(fill, 1);
      gfx.fillRoundedRect(-w / 2, -h / 2, w, h, rr);
      if (iconObj) {
        const gap = textObj.text ? 7 : 0;
        const total = 14 + gap + textObj.width;
        const startX = -total / 2;
        iconObj.setPosition(x + startX + 7, y);
        textObj.setPosition(x + startX + 14 + gap + textObj.width / 2, y);
      } else {
        textObj.setPosition(x, y);
      }
      gfx.lineStyle(1, 0xffffff, 0.16);
      gfx.strokeRoundedRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1, rr);
    }
  };
  return api;
}

/// A row of in-app tabs. `style` decides the shape the active tab takes, which
/// is where each app's identity shows: Streamly fills its active tab white,
/// Vibetube fills it with its red, Cloudview runs one continuous segment bar.
export function makeTabs(scene, defs, { activeFill = 0xffffff, activeInk = '#0a0a0c', ink = '#8f8f98', height = 30, pill = true }) {
  const items = defs.map((def) => {
    const gfx = scene.add.graphics();
    const textObj = scene.add
      .text(0, 0, def.name, { fontFamily: FONT, fontSize: '11.5px', fontStyle: '700', color: ink })
      .setOrigin(0.5, 0.5);
    const zone = scene.add.zone(0, 0, 10, 10).setOrigin(0.5, 0.5);
    zone.setInteractive({ useHandCursor: true });
    const tab = { def, gfx, textObj, zone, w: 10, active: false, x: 0, y: 0, h: height };
    zone.on('pointerup', () => {
      if (scene.tapOk && !scene.tapOk()) return;
      def.pick?.(def.id);
    });
    return tab;
  });

  const api = {
    items,
    place(index, x, y, w, h = height) {
      const tab = items[index];
      tab.x = x;
      tab.y = y;
      tab.w = w;
      tab.h = h;
      tab.gfx.setPosition(x, y);
      tab.textObj.setPosition(x, y);
      fitZone(tab.zone, x, y, w, h);
      tab.gfx.clear();
      if (tab.active) {
        tab.gfx.fillStyle(activeFill, 1);
        tab.gfx.fillRoundedRect(-w / 2, -h / 2, w, h, pill ? h / 2 : 8);
        tab.textObj.setColor(activeInk);
      } else {
        tab.gfx.fillStyle(0xffffff, 0.07);
        tab.gfx.fillRoundedRect(-w / 2, -h / 2, w, h, pill ? h / 2 : 8);
        tab.textObj.setColor(ink);
      }
    },
    setActive(id) {
      items.forEach((tab) => {
        tab.active = tab.def.id === id;
      });
    }
  };
  return api;
}
