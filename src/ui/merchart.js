// The previews in the merch shop: the hoodie, the t-shirt, the cap and the
// poster, each cut from the outfit the artist actually wears — its top
// colour, its shade and its highlight — so every item in the shop is the
// artist's own, drawn rather than loaded.

import { outfitById } from '../game/creator.js';

function colorOf(hex, fallback) {
  if (typeof hex !== 'string') return fallback;
  const value = Number.parseInt(hex.replace('#', ''), 16);
  return Number.isFinite(value) ? value : fallback;
}

/// The palette of the outfit the artist is wearing: its top, its shade, its
/// light and its trim, with the lighter pieces standing in for a trim a
/// plain top does not have.
export function outfitColors(look) {
  const outfit = outfitById(look?.outfit);
  const top = colorOf(outfit.top, 0x3b2b6b);
  const shade = colorOf(outfit.shade, 0x2a1e4e);
  const hi = colorOf(outfit.hi, 0x58449a);
  const trim = colorOf(outfit.trim ?? outfit.sleeveTop, hi);
  return { top, shade, hi, trim };
}

/// Draws one merch item's preview fitted inside (x, y, w, h): the hoodie,
/// the tee, the cap or the poster, in the outfit's own colours.
export function merchPreview(g, kind, x, y, w, h, c) {
  const cx = x + w / 2;
  const u = Math.min(w, h * 0.8);

  if (kind === 'hoodie') {
    // The sleeves, the body and the hood behind the neck.
    g.fillStyle(c.shade, 1);
    g.fillRoundedRect(cx - u * 0.44, y + h * 0.32, u * 0.18, h * 0.42, u * 0.08);
    g.fillRoundedRect(cx + u * 0.26, y + h * 0.32, u * 0.18, h * 0.42, u * 0.08);
    g.fillStyle(c.top, 1);
    g.fillRoundedRect(cx - u * 0.27, y + h * 0.3, u * 0.54, h * 0.58, u * 0.09);
    g.fillStyle(c.hi, 0.5);
    g.fillRoundedRect(cx - u * 0.25, y + h * 0.32, u * 0.5, h * 0.18, u * 0.08);
    g.fillStyle(c.shade, 1);
    g.fillCircle(cx, y + h * 0.28, u * 0.18);
    g.fillStyle(c.top, 1);
    g.fillCircle(cx, y + h * 0.3, u * 0.13);
    g.fillStyle(c.shade, 1);
    g.fillRoundedRect(cx - u * 0.16, y + h * 0.62, u * 0.32, h * 0.16, u * 0.05);
    g.fillStyle(c.hi, 0.9);
    g.fillRoundedRect(cx - u * 0.05, y + h * 0.42, u * 0.03, h * 0.12, u * 0.015);
    g.fillRoundedRect(cx + u * 0.02, y + h * 0.42, u * 0.03, h * 0.12, u * 0.015);
    g.fillStyle(c.hi, 0.35);
    g.fillRoundedRect(cx - u * 0.24, y + h * 0.85, u * 0.48, h * 0.025, h * 0.012);
    return;
  }

  if (kind === 'tshirt') {
    // Short sleeves cut from the shoulders and the body under them.
    g.fillStyle(c.shade, 1);
    g.fillRoundedRect(cx - u * 0.44, y + h * 0.3, u * 0.24, h * 0.2, u * 0.06);
    g.fillRoundedRect(cx + u * 0.2, y + h * 0.3, u * 0.24, h * 0.2, u * 0.06);
    g.fillStyle(c.top, 1);
    g.fillRoundedRect(cx - u * 0.25, y + h * 0.29, u * 0.5, h * 0.58, u * 0.06);
    g.fillStyle(c.hi, 0.5);
    g.fillRoundedRect(cx - u * 0.23, y + h * 0.31, u * 0.46, h * 0.16, u * 0.05);
    g.fillStyle(c.shade, 1);
    g.fillCircle(cx, y + h * 0.3, u * 0.12);
    g.fillStyle(0x0c0c10, 0.55);
    g.fillCircle(cx, y + h * 0.3, u * 0.085);
    // The print on the chest, in the outfit's trim.
    g.fillStyle(c.trim, 0.95);
    g.fillRoundedRect(cx - u * 0.12, y + h * 0.5, u * 0.24, u * 0.24, u * 0.05);
    g.fillStyle(c.hi, 0.9);
    g.fillCircle(cx, y + h * 0.5 + u * 0.12, u * 0.05);
    g.fillStyle(c.hi, 0.35);
    g.fillRoundedRect(cx - u * 0.22, y + h * 0.86, u * 0.44, h * 0.025, h * 0.012);
    return;
  }

  if (kind === 'cap') {
    // The dome, the brim in front and the button on the crown.
    const by = y + h * 0.58;
    const r = u * 0.24;
    g.fillStyle(c.shade, 1);
    g.beginPath();
    g.arc(cx, by, r, Math.PI, Math.PI * 2, false);
    g.closePath();
    g.fillPath();
    g.fillStyle(c.top, 1);
    g.beginPath();
    g.arc(cx, by, r * 0.86, Math.PI, Math.PI * 2, false);
    g.closePath();
    g.fillPath();
    g.fillStyle(c.hi, 0.45);
    g.fillRoundedRect(cx - u * 0.03, by - r * 0.86, u * 0.06, r * 0.62, u * 0.03);
    g.fillStyle(c.trim, 0.95);
    g.fillCircle(cx, by - r * 0.36, u * 0.065);
    g.fillStyle(c.shade, 1);
    g.fillRoundedRect(cx - u * 0.36, by - h * 0.025, u * 0.44, h * 0.1, h * 0.05);
    g.fillStyle(c.hi, 0.45);
    g.fillRoundedRect(cx - u * 0.34, by - h * 0.012, u * 0.38, h * 0.035, h * 0.017);
    g.fillStyle(c.hi, 1);
    g.fillCircle(cx, by - r, u * 0.035);
    return;
  }

  // The poster: a printed sheet carrying the outfit's colours and the
  // artist's badge.
  g.fillStyle(c.shade, 1);
  g.fillRoundedRect(cx - u * 0.27, y + h * 0.14, u * 0.54, h * 0.72, u * 0.04);
  g.fillStyle(c.top, 0.95);
  g.fillRoundedRect(cx - u * 0.24, y + h * 0.17, u * 0.48, h * 0.42, u * 0.03);
  g.fillStyle(c.hi, 0.55);
  g.fillCircle(cx, y + h * 0.36, u * 0.12);
  g.fillStyle(c.shade, 0.9);
  g.fillCircle(cx, y + h * 0.36, u * 0.07);
  g.fillStyle(c.hi, 0.8);
  g.fillRoundedRect(cx - u * 0.2, y + h * 0.64, u * 0.4, h * 0.045, u * 0.02);
  g.fillStyle(c.trim, 0.95);
  g.fillRoundedRect(cx - u * 0.14, y + h * 0.73, u * 0.28, h * 0.035, u * 0.015);
  g.lineStyle(1, 0xffffff, 0.18);
  g.strokeRoundedRect(cx - u * 0.27 + 0.5, y + h * 0.14 + 0.5, u * 0.54 - 1, h * 0.72 - 1, u * 0.04);
}
