// The surface system the whole interface is built from: a flat sheet of
// near-black with a hairline rim that catches the room's light, one soft
// highlight along its top and a shadow under it. Nothing here blurs — the
// sheet is painted in a few layered fills, kept quiet enough that the text on
// top stays crisp. Depth comes from light and shadow, never from colour.

import { PAL, RADIUS } from '../game/palette.js';

/// Paints a panel whose top-left corner is at (x, y).
/// Options: `tint` the face colour, `alpha` how solid it is, `edge` the rim
/// colour, `glow` an accent colour around it, `lift` the shadow underneath,
/// `sheen` the light across the face, `rim` the hairline border.
export function glass(gfx, x, y, w, h, r = RADIUS.lg, opts = {}) {
  const {
    tint = PAL.glass,
    alpha = 0.82,
    edge = PAL.glassEdge,
    edgeAlpha = 0.3,
    glow = 0,
    glowAlpha = 0.14,
    lift = true,
    sheen = true,
    rim = true
  } = opts;
  const rr = Math.max(0, Math.min(r, Math.min(w, h) / 2));

  if (glow) {
    gfx.fillStyle(glow, glowAlpha * 0.3);
    gfx.fillRoundedRect(x - 4, y - 4, w + 8, h + 8, rr + 4);
    gfx.fillStyle(glow, glowAlpha * 0.5);
    gfx.fillRoundedRect(x - 1.5, y - 1.5, w + 3, h + 3, rr + 1.5);
  }
  if (lift) {
    // The shadow the sheet floats over the room on.
    gfx.fillStyle(0x000000, 0.34);
    gfx.fillRoundedRect(x, y + 5, w, h, rr);
    gfx.fillStyle(0x000000, 0.22);
    gfx.fillRoundedRect(x + 1, y + 2, w - 2, h, rr);
  }
  gfx.fillStyle(tint, alpha);
  gfx.fillRoundedRect(x, y, w, h, rr);

  if (sheen) {
    // One soft light pooling at the top of the face, and nothing more.
    gfx.fillStyle(PAL.glassHi, 0.035);
    gfx.fillRoundedRect(x + 1, y + 1, w - 2, Math.max(2, h * 0.4), Math.max(0, rr - 1));
  }
  if (rim) {
    gfx.lineStyle(1, edge, edgeAlpha);
    gfx.strokeRoundedRect(x + 0.5, y + 0.5, w - 1, h - 1, rr);
    gfx.lineStyle(1, PAL.glassHi, 0.1);
    gfx.lineBetween(x + rr, y + 1.1, x + w - rr, y + 1.1);
  }
}

/// A recessed well inside a panel: the darker track a bar, a meter or a field
/// sits in.
export function well(gfx, x, y, w, h, r = h / 2) {
  const rr = Math.min(r, h / 2);
  gfx.fillStyle(PAL.panelDeep, 0.9);
  gfx.fillRoundedRect(x, y, w, h, rr);
  gfx.lineStyle(1, 0x000000, 0.25);
  gfx.strokeRoundedRect(x, y, w, h, rr);
}

/// Polishes a filled surface — a primary button, a badge — with a light top
/// so it reads as one solid piece rather than a flat rectangle.
export function gloss(gfx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, h / 2));
  gfx.fillStyle(0xffffff, 0.2);
  gfx.fillRoundedRect(x + 1, y + 1, w - 2, h * 0.46, Math.max(0, rr - 1));
  gfx.fillStyle(0x000000, 0.12);
  gfx.fillRoundedRect(x + 1, y + h * 0.56, w - 2, h * 0.44 - 1, Math.max(0, rr - 1));
  gfx.lineStyle(1, 0xffffff, 0.3);
  gfx.lineBetween(x + rr, y + 1.1, x + w - rr, y + 1.1);
}

/// A filled bar: the track, then the part of it that is full.
export function bar(gfx, x, y, w, h, t, color, track = PAL.panelAlt) {
  const rr = h / 2;
  gfx.fillStyle(track, 0.9);
  gfx.fillRoundedRect(x, y, w, h, rr);
  const fill = Math.max(0, Math.min(1, t));
  if (fill <= 0) return;
  gfx.fillStyle(color, 1);
  gfx.fillRoundedRect(x, y, Math.max(h, w * fill), h, rr);
  gfx.fillStyle(0xffffff, 0.16);
  gfx.fillRoundedRect(x + 1, y + 1, Math.max(h, w * fill) - 2, h * 0.42, rr * 0.6);
}

/// A hairline across the screen, used to separate rows without boxing them.
export function hairline(gfx, x0, x1, y, color = PAL.glassEdge, alpha = 0.16) {
  gfx.lineStyle(1, color, alpha);
  gfx.lineBetween(x0, y, x1, y);
}

/// A ring: the outline a portrait, a badge or a progress arc is drawn in.
export function ring(gfx, cx, cy, r, color, alpha = 0.4, width = 1.2) {
  gfx.lineStyle(width, color, alpha);
  gfx.strokeCircle(cx, cy, r);
}
