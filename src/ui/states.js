// The states every screen of the redesign shares: a loading skeleton that
// holds the glass while the screen's figures are read, a quiet empty state
// for a list that has nothing in it yet, a clear error row for something the
// screen was opened for and cannot find, and the lit edge a card answers a
// pointer with. One implementation keeps every screen speaking the same
// language of light and glass.

import { PAL } from '../game/palette.js';
import { glass } from './glass.js';
import { Button } from './Button.js';

const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif';
const SKELETON_DEPTH = 1050;
const SHIMMER_DEPTH = 1051;
const HOVER_DEPTH = 800;

function text(size, color, weight, origin) {
  return { fontFamily: FONT, fontSize: `${size}px`, fontStyle: weight, color, align: 'center' };
}

/// Cuts a single line down with an ellipsis so it fits its row.
export function fitLine(textObj, full, maxW) {
  const text = full ?? '';
  textObj.setText(text);
  if (textObj.width <= maxW) return;
  let short = text;
  while (short.length > 4 && textObj.width > maxW) {
    short = short.slice(0, -2);
    textObj.setText(`${short}…`);
  }
}

// ---- the loading skeleton -------------------------------------------------

/// A glass skeleton that stands in for a screen's content while its figures
/// are read: placeholder cards with soft bars, a light that sweeps across
/// them so the screen never looks frozen. It draws above the content and
/// below the header, HUD and bottom bar, and takes the shape the screen
/// asks it to: list rows, cards, a grid of covers or a whole detail page.
export function createSkeleton(scene) {
  const gfx = scene.add.graphics().setDepth(SKELETON_DEPTH).setVisible(false);
  const shimmer = scene.add
    .image(0, 0, 'light-soft')
    .setDepth(SHIMMER_DEPTH)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setTint(0xffffff)
    .setAlpha(0.05)
    .setVisible(false);

  let on = false;
  let kind = 'rows';
  let rowH = 46;
  let rect = null;

  const sweep = { t: 0 };
  const placeShimmer = () => {
    if (!rect) return;
    const w = rect.right - rect.left;
    const h = rect.bottom - rect.top;
    shimmer.setPosition(rect.left - w * 0.35 + sweep.t * w * 1.7, (rect.top + rect.bottom) / 2);
    shimmer.setDisplaySize(Math.max(80, w * 0.7), h);
  };
  const tween = scene.tweens.add({
    targets: sweep,
    t: { from: 0, to: 1 },
    duration: 1500,
    repeat: -1,
    repeatDelay: 160,
    ease: 'Sine.easeInOut',
    paused: true,
    onUpdate: () => placeShimmer()
  });

  const bar = (x, y, w, h, a = 0.13) => {
    if (w <= 1) return;
    gfx.fillStyle(PAL.glassEdge, a);
    gfx.fillRoundedRect(x, y, w, h, h / 2);
  };

  const card = (left, y, w, h, r = 13) => {
    gfx.fillStyle(PAL.panelAlt, 0.6);
    gfx.fillRoundedRect(left, y, w, h, Math.min(r, h / 2));
    gfx.lineStyle(1, PAL.glassEdge, 0.09);
    gfx.strokeRoundedRect(left + 0.5, y + 0.5, w - 1, h - 1, Math.min(r, h / 2));
  };

  const drawRows = (left, right, top, bottom, h, big) => {
    const w = right - left;
    const gap = big ? 8 : 6;
    let y = top;
    while (y + 18 <= bottom) {
      const rowHh = Math.min(h, bottom - y);
      if (rowHh < 20) break;
      const cy = y + rowHh / 2;
      card(left, y, w, rowHh, big ? 16 : 13);
      const r = big ? 22 : Math.min(16, rowHh * 0.34);
      gfx.fillStyle(PAL.glassEdge, 0.14);
      gfx.fillCircle(right - 12 - r, cy, r);
      const textRight = right - 24 - r * 2;
      const barW = Math.max(40, (textRight - left - 24) * (big ? 0.62 : 0.72));
      bar(textRight - barW, cy - (big ? 16 : 10), barW, big ? 10 : 8, 0.16);
      bar(textRight - barW * 0.7, cy + (big ? 2 : 4), barW * 0.7, big ? 8 : 6, 0.1);
      if (big) bar(textRight - barW * 0.46, cy + 18, barW * 0.46, 7, 0.07);
      else bar(left + 14, cy - 4, Math.min(40, w * 0.14), 8, 0.08);
      y += rowHh + gap;
    }
  };

  const drawGrid = (left, right, top, bottom) => {
    const w = right - left;
    const colW = (w - 10) / 2;
    const thumbH = colW * 0.52;
    const step = thumbH + 46;
    let y = top;
    while (y + thumbH + 20 <= bottom) {
      for (let col = 0; col < 2; col += 1) {
        const x = left + w - colW - col * (colW + 10);
        card(x, y, colW, thumbH, 12);
        gfx.fillStyle(PAL.glassEdge, 0.14);
        gfx.fillCircle(x + colW / 2, y + thumbH / 2, Math.min(15, thumbH * 0.24));
        bar(x + colW - 12 - colW * 0.72, y + thumbH + 10, colW * 0.72, 8, 0.15);
        bar(x + colW - 12 - colW * 0.48, y + thumbH + 24, colW * 0.48, 6, 0.09);
      }
      y += step + 8;
    }
  };

  const drawPage = (left, right, top, bottom) => {
    const w = right - left;
    let y = top;
    const bannerH = 96;
    if (y + bannerH > bottom) {
      drawRows(left, right, top, bottom, rowH, false);
      return;
    }
    card(left, y, w, bannerH, 18);
    gfx.fillStyle(PAL.glassEdge, 0.1);
    gfx.fillRoundedRect(left + 8, y + 8, w - 16, bannerH - 16, 14);
    gfx.fillStyle(PAL.glassEdge, 0.16);
    gfx.fillCircle(right - 24 - 20, y + bannerH / 2, 20);
    bar(right - 78, y + bannerH / 2 - 10, Math.max(50, w * 0.36), 9, 0.18);
    bar(right - 78, y + bannerH / 2 + 6, Math.max(36, w * 0.24), 7, 0.11);
    y += bannerH + 10;
    const cardW = (w - 8) / 2;
    const cardH = 52;
    for (let row = 0; row < 2; row += 1) {
      if (y + cardH > bottom) break;
      for (let col = 0; col < 2; col += 1) {
        const x = right - cardW - col * (cardW + 8);
        card(x, y, cardW, cardH, 14);
        bar(x + cardW - 14 - cardW * 0.46, y + cardH * 0.32, cardW * 0.46, 7, 0.12);
        bar(x + cardW - 14 - cardW * 0.34, y + cardH * 0.64, cardW * 0.34, 10, 0.16);
      }
      y += cardH + 8;
    }
    y += 4;
    drawRows(left, right, y, bottom, Math.min(46, rowH), false);
  };

  const draw = () => {
    gfx.clear();
    if (!rect) return;
    const { left, right, top, bottom } = rect;
    const w = right - left;
    const h = bottom - top;
    if (w < 20 || h < 20) return;
    gfx.fillStyle(PAL.bg, 0.94);
    gfx.fillRoundedRect(left - 8, top - 8, w + 16, h + 16, 18);
    if (kind === 'cards') drawRows(left, right, top, bottom, rowH, true);
    else if (kind === 'grid') drawGrid(left, right, top, bottom);
    else if (kind === 'page') drawPage(left, right, top, bottom);
    else drawRows(left, right, top, bottom, rowH, false);
  };

  const api = {
    get visible() {
      return on;
    },
    get kind() {
      return kind;
    },
    /// Starts holding the screen: the first layout pass draws the placeholders.
    start(newKind = 'rows', opts = {}) {
      on = true;
      kind = newKind;
      if (opts.rowH !== undefined) rowH = opts.rowH;
      rect = null;
    },
    /// Places and draws the skeleton in the content region of the screen.
    place(r, opts = {}) {
      if (r) rect = r;
      if (opts.kind) kind = opts.kind;
      if (opts.rowH !== undefined) rowH = opts.rowH;
      if (!on || !rect) return;
      draw();
      gfx.setVisible(true);
      shimmer.setVisible(true);
      placeShimmer();
      tween.resume();
    },
    hide() {
      if (!on) return;
      on = false;
      tween.pause();
      gfx.clear();
      gfx.setVisible(false);
      shimmer.setVisible(false);
    },
    destroy() {
      tween.remove();
      gfx.destroy();
      shimmer.destroy();
    }
  };
  return api;
}

/// Opens a screen on its skeleton for a beat, then lifts it and hands the
/// screen its content, which fades in rather than snapping into place.
export function beginLoad(scene, opts = {}) {
  const { kind = 'rows', ms = 420, rowH, reveal = null } = opts;
  scene.skeleton?.destroy?.();
  const skeleton = createSkeleton(scene);
  scene.skeleton = skeleton;
  scene.loading = true;
  skeleton.start(kind, { rowH });
  scene.loadTimer?.remove?.();
  scene.loadTimer = scene.time.delayedCall(ms, () => {
    scene.loadTimer = null;
    if (scene.__dead) return;
    scene.loading = false;
    scene.skeleton?.hide?.();
    if (typeof reveal === 'function') reveal();
  });
  return skeleton;
}

// ---- the quiet empty state ------------------------------------------------

/// A quiet empty state: a soft ring of glass with the screen's icon in it,
/// one line saying what is not here yet and a smaller line saying what to do
/// about it. It sits centred in the list it belongs to and fades in the
/// first time it is shown. `compact` draws a smaller one for a section of a
/// page rather than for a whole screen.
export function createEmptyState(scene, opts = {}) {
  const { icon = 'inbox', color = PAL.glassEdge, tint = 0xffffff, compact = false } = opts;
  const discY = compact ? -28 : -46;
  const discR = compact ? 20 : 30;
  const iconS = compact ? 15 : 22;
  const titleY = compact ? 2 : -2;
  const hintY = compact ? 20 : 20;
  const container = scene.add.container(0, 0);
  const halo = scene.add
    .image(0, discY, 'light-soft')
    .setBlendMode(Phaser.BlendModes.ADD)
    .setTint(tint)
    .setAlpha(0.05)
    .setDisplaySize(compact ? 84 : 120, compact ? 84 : 120);
  const disc = scene.add.graphics();
  const iconImg = scene.add.image(0, discY, `icon-${icon}`).setDisplaySize(iconS, iconS).setTint(color);
  iconImg.setAlpha(0.85);
  const title = scene.add
    .text(0, 0, '', text(compact ? 11.5 : 13, PAL.inkDim, '700', 0.5))
    .setOrigin(0.5, 0.5);
  const hint = scene.add
    .text(0, 0, '', text(compact ? 9.5 : 10, PAL.inkFaint, '600', 0.5))
    .setOrigin(0.5, 0);
  hint.setAlign('center');
  hint.setLineSpacing(5);
  container.add([halo, disc, iconImg, title, hint]);
  container.setVisible(false);

  let shown = false;
  const paint = () => {
    disc.clear();
    disc.fillStyle(PAL.panelAlt, 0.75);
    disc.fillCircle(0, discY, discR);
    disc.lineStyle(1, PAL.glassEdge, 0.24);
    disc.strokeCircle(0, discY, discR);
    disc.fillStyle(0xffffff, 0.05);
    disc.fillCircle(0, discY - 4, discR * 0.73);
  };

  return {
    container,
    iconImg,
    title,
    hint,
    get visible() {
      return shown;
    },
    set(titleText, hintText) {
      title.setText(titleText ?? '');
      hint.setText(hintText ?? '');
    },
    place(cx, cy, maxW = 280) {
      container.setPosition(cx, cy);
      title.setPosition(0, titleY);
      hint.setPosition(0, hintY);
      hint.setWordWrapWidth(Math.max(140, Math.min(maxW, 320)));
    },
    setVisible(v) {
      const on = Boolean(v);
      if (on === shown) return;
      shown = on;
      if (!on) {
        scene.tweens.killTweensOf(container);
        container.setVisible(false);
        return;
      }
      paint();
      container.setVisible(true);
      container.setAlpha(0);
      scene.tweens.killTweensOf(container);
      scene.tweens.add({ targets: container, alpha: 1, duration: 280, ease: 'Sine.easeOut' });
    },
    destroy() {
      scene.tweens.killTweensOf(container);
      container.destroy();
    }
  };
}

// ---- the clear error row --------------------------------------------------

/// A clear error row in the game's glass palette: an amber warning in its
/// own ring on the right, what went wrong and what to do beside it, and a
/// quiet action on the left — the retry or the way back.
export function createErrorRow(scene, opts = {}) {
  const { icon = 'triangle-alert', color = PAL.gold, action = null, onAction = null } = opts;
  const gfx = scene.add.graphics();
  const ring = scene.add.graphics();
  const iconImg = scene.add.image(0, 0, `icon-${icon}`).setDisplaySize(15, 15).setTint(color);
  const title = scene.add.text(0, 0, '', text(13, PAL.ink, '700', 1)).setOrigin(1, 0.5);
  const note = scene.add.text(0, 0, '', text(10, PAL.inkDim, '600', 1)).setOrigin(1, 0.5);
  title.full = '';
  note.full = '';
  let btn = null;
  if (action) {
    btn = new Button(scene, {
      text: action,
      icon: 'refresh-cw',
      style: 'ghost',
      size: 10.5,
      height: 34,
      radius: 12,
      onPress: () => onAction?.()
    });
  }
  const parts = [gfx, ring, iconImg, title, note];
  if (btn) parts.push(btn.gfx, btn.text, btn.icon, btn.zone);
  const api = {
    gfx,
    title,
    note,
    action: btn,
    shown: true,
    set(titleText, noteText) {
      title.full = titleText ?? '';
      note.full = noteText ?? '';
    },
    place(left, y, w, h = 68) {
      const cy = y + h / 2;
      gfx.clear();
      glass(gfx, left, y, w, h, 15, {
        tint: PAL.glass,
        alpha: 0.86,
        edge: color,
        edgeAlpha: 0.42,
        glow: color,
        glowAlpha: 0.12,
        lift: false
      });
      const ringX = left + w - 30;
      ring.clear();
      ring.fillStyle(color, 0.16);
      ring.fillCircle(ringX, cy, 17);
      ring.lineStyle(1.2, color, 0.55);
      ring.strokeCircle(ringX, cy, 17);
      iconImg.setPosition(ringX, cy);

      const btnW = btn ? Math.min(112, w * 0.32) : 0;
      const textRight = left + w - 56;
      const textLeft = left + (btn ? btnW + 26 : 14);
      const maxW = Math.max(60, textRight - textLeft);
      title.setPosition(textRight, cy - 10);
      note.setPosition(textRight, cy + 10);
      title.setFontSize(w < 320 ? 12 : 13);
      note.setFontSize(w < 320 ? 9 : 10);
      fitLine(title, title.full, maxW);
      fitLine(note, note.full, maxW);

      if (btn) {
        btn.setPosition(textLeft + btnW / 2, cy);
        btn.setSize(btnW, 34);
        btn.text.setFontSize(btnW < 96 ? 9.5 : 10.5);
      }
    },
    setVisible(v) {
      api.shown = Boolean(v);
      parts.forEach((part) => part?.setVisible(api.shown));
      if (btn) btn.zone.input.enabled = api.shown && btn.enabled;
    },
    destroy() {
      parts.forEach((part) => part?.destroy?.());
    }
  };
  return api;
}

// ---- the hover layer -------------------------------------------------------

/// One highlight shared by every card and row on a screen: the card the
/// pointer rests on catches a lit edge in the screen's own colour and fades
/// it away again when the pointer leaves. The highlight is drawn above the
/// content and below the scrims, so a list scrolling under the header hides
/// it the same way the rows are hidden.
export function createHoverLayer(scene) {
  const gfx = scene.add.graphics().setDepth(HOVER_DEPTH).setAlpha(0);
  let hot = null;

  const draw = () => {
    gfx.clear();
    if (!hot) return;
    const b = typeof hot.box === 'function' ? hot.box() : hot.box;
    if (!b) return;
    const l = b.left;
    const t = b.top;
    const w = b.width;
    const h = b.height;
    if (!(w > 2 && h > 2)) return;
    const r = Math.min(b.radius ?? 14, h / 2, w / 2);
    gfx.fillStyle(hot.color, 0.07);
    gfx.fillRoundedRect(l, t, w, h, r);
    gfx.lineStyle(1.3, hot.color, 0.62);
    gfx.strokeRoundedRect(l + 0.65, t + 0.65, w - 1.3, h - 1.3, r);
    gfx.fillStyle(0xffffff, 0.035);
    gfx.fillRoundedRect(l + 1, t + 1, w - 2, Math.max(2, h * 0.42), Math.max(0, r - 1));
  };

  return {
    attach(zone, box, color = PAL.violetHi) {
      if (!zone?.on) return;
      zone.on('pointerover', () => {
        if (zone.input && zone.input.enabled === false) return;
        const tone = typeof color === 'function' ? color() ?? PAL.violetHi : color;
        if (hot && hot.zone === zone) {
          hot.box = box;
          hot.color = tone;
          draw();
          return;
        }
        hot = { zone, box, color: tone };
        draw();
        scene.tweens.killTweensOf(gfx);
        gfx.setAlpha(0);
        scene.tweens.add({ targets: gfx, alpha: 1, duration: 140, ease: 'Sine.easeOut' });
      });
      zone.on('pointerout', () => {
        if (!hot || hot.zone !== zone) return;
        hot = null;
        scene.tweens.killTweensOf(gfx);
        scene.tweens.add({
          targets: gfx,
          alpha: 0,
          duration: 170,
          ease: 'Sine.easeOut',
          onComplete: () => {
            if (!hot) gfx.clear();
          }
        });
      });
    },
    /// Clears the highlight at once: called when a list is laid out again,
    /// scrolls or changes tab, so no stale outline is left behind.
    clear() {
      if (!hot && gfx.alpha === 0) {
        gfx.clear();
        return;
      }
      hot = null;
      scene.tweens.killTweensOf(gfx);
      gfx.setAlpha(0);
      gfx.clear();
    },
    destroy() {
      hot = null;
      scene.tweens.killTweensOf(gfx);
      gfx.destroy();
    }
  };
}

/// The parts of the rows on screen, ready to be faded in: a list's pools
/// hold the rows that are actually showing, each with its own parts.
export function revealParts(pool, partsOf) {
  const out = [];
  for (const row of pool ?? []) {
    if (!row || row.visible === false) continue;
    for (const part of partsOf(row)) if (part) out.push(part);
  }
  return out;
}
