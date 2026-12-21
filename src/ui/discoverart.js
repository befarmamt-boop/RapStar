// The covers the discovery page and its playlists are dressed in: a square
// tile in the playlist's own colour, a pattern drawn into it, a soft dark
// disc in the middle for the emblem and a glass band across the top — so
// every shelf of the platform reads as covers rather than plain blocks.
// The emblem itself is a Lucide icon the screen lays over the middle.

import { shift } from './Button.js';

/// Draws a playlist's cover at (x, y) with its size, its colour and its own
/// pattern. `style` is one of `stack`, `rings`, `waves`, `burst`, `grid` or
/// `disc`.
export function playlistCover(g, x, y, size, color, style = 'disc') {
  const r = Math.min(16, size * 0.17);
  const deep = shift(color, -0.68);
  const mid = shift(color, -0.3);
  const soft = shift(color, 0.32);
  const cx = x + size / 2;
  const cy = y + size / 2;

  // The tile: a deep base, the playlist's colour over it and a band of light.
  g.fillStyle(0x0a0a0e, 1);
  g.fillRoundedRect(x, y, size, size, r);
  g.fillStyle(deep, 1);
  g.fillRoundedRect(x, y, size, size, r);
  g.fillStyle(mid, 0.95);
  g.fillRoundedRect(x, y, size, size * 0.66, r);
  g.fillStyle(soft, 0.22);
  g.fillRoundedRect(x, y, size, size * 0.34, r);

  if (style === 'stack') {
    // Covers laid behind each other, the front one for the emblem.
    for (let i = 3; i >= 1; i -= 1) {
      const k = (i * size) / 14;
      g.fillStyle(0xffffff, 0.05 + i * 0.03);
      g.fillRoundedRect(x + k, y + k, size - k * 1.5, size - k * 1.5, r);
    }
  } else if (style === 'rings') {
    // A record's rings spreading out from the middle.
    for (let i = 0; i < 4; i += 1) {
      g.lineStyle(Math.max(1.2, size * 0.022), 0xffffff, 0.1 + i * 0.05);
      g.strokeCircle(cx, cy, size * (0.46 - i * 0.08));
    }
  } else if (style === 'waves') {
    // Bars of sound along the foot of the cover.
    const n = 7;
    const bw = size * 0.06;
    const gap = (size * 0.72 - n * bw) / (n - 1);
    const baseY = y + size * 0.86;
    const heights = [0.12, 0.24, 0.16, 0.3, 0.2, 0.26, 0.14];
    for (let i = 0; i < n; i += 1) {
      const bh = size * heights[i];
      g.fillStyle(i % 2 ? 0xffffff : soft, i % 2 ? 0.18 : 0.4);
      g.fillRoundedRect(x + size * 0.14 + i * (bw + gap), baseY - bh, bw, bh, bw / 2);
    }
  } else if (style === 'burst') {
    // Rays behind the emblem.
    for (let i = 0; i < 10; i += 2) {
      const a0 = (i / 10) * Math.PI * 2;
      const a1 = a0 + Math.PI / 10;
      g.fillStyle(0xffffff, 0.1);
      g.fillTriangle(
        cx,
        cy,
        cx + Math.cos(a0) * size * 0.68,
        cy + Math.sin(a0) * size * 0.68,
        cx + Math.cos(a1) * size * 0.68,
        cy + Math.sin(a1) * size * 0.68
      );
    }
  } else if (style === 'grid') {
    // A tidy grid of lights.
    const n = 5;
    const step = (size * 0.64) / (n - 1);
    for (let row = 0; row < n; row += 1) {
      for (let col = 0; col < n; col += 1) {
        g.fillStyle(0xffffff, 0.09 + ((row + col) % 2) * 0.07);
        g.fillCircle(x + size * 0.18 + col * step, y + size * 0.18 + row * step, Math.max(1.2, size * 0.024));
      }
    }
  } else {
    // A record: one dark disc with a groove ring.
    g.fillStyle(0x0a0a0e, 0.36);
    g.fillCircle(cx, cy, size * 0.44);
    g.lineStyle(Math.max(1.2, size * 0.02), 0xffffff, 0.18);
    g.strokeCircle(cx, cy, size * 0.44);
  }

  // The emblem stands on a soft dark disc, so its icon reads on every colour.
  g.fillStyle(0x0d0916, 0.36);
  g.fillCircle(cx, cy, size * 0.27);
  g.lineStyle(1, 0xffffff, 0.18);
  g.strokeCircle(cx, cy, size * 0.27);

  // The glass: a band of light along the top and a rim in the playlist colour.
  g.fillStyle(0xffffff, 0.08);
  g.fillRoundedRect(x + 1, y + 1, size - 2, Math.max(2, size * 0.16), Math.max(0, r - 1));
  g.lineStyle(1, soft, 0.45);
  g.strokeRoundedRect(x + 0.5, y + 0.5, size - 1, size - 1, r);
}
