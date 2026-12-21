// Album covers are drawn here on a canvas, the same way the character is: no
// image files. The album's own name is set on the cover, so the cover picked in
// the editor is exactly the cover the library shows.

import { coverStyle } from '../game/releases.js';

const TITLE_FONT = 'Impact, "Arial Black", "Helvetica Neue", system-ui, sans-serif';

function wrap(ctx, text, maxW) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (!line || ctx.measureText(next).width <= maxW) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawName(ctx, size, name, ink) {
  const text = (name || 'آلبوم').trim();
  const maxW = size * 0.84;
  let px = Math.round(size * 0.17);
  let lines = [];

  // Shrink until the widest line fits, so a long name is never cut off.
  for (;;) {
    ctx.font = `900 ${px}px ${TITLE_FONT}`;
    lines = wrap(ctx, text, maxW);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (widest <= maxW || px <= 12) break;
    px -= 2;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lineH = px * 1.02;
  const by = size * 0.84;
  const y0 = by - ((lines.length - 1) * lineH) / 2;

  lines.forEach((line, i) => {
    const y = y0 + i * lineH;
    ctx.lineWidth = Math.max(2, size * 0.02);
    ctx.strokeStyle = 'rgba(12, 8, 20, 0.92)';
    ctx.strokeText(line, size / 2, y);
    ctx.fillStyle = ink;
    ctx.fillText(line, size / 2, y);
  });
}

export function paintCover(ctx, size, styleId, name) {
  const s = size;
  const style = coverStyle(styleId);
  ctx.clearRect(0, 0, s, s);

  if (style.id === 'night') {
    ctx.fillStyle = '#150e28';
    ctx.fillRect(0, 0, s, s);
    const stars = [
      [0.14, 0.16, 1.5], [0.3, 0.3, 1.1], [0.46, 0.12, 1.7], [0.58, 0.42, 1.1],
      [0.84, 0.14, 1.4], [0.12, 0.4, 1.2], [0.5, 0.36, 1.0], [0.9, 0.36, 1.5]
    ];
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (const [x, y, r] of stars) {
      ctx.beginPath();
      ctx.arc(s * x, s * y, r * (s / 320), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffc94a';
    ctx.beginPath();
    ctx.arc(s * 0.68, s * 0.26, s * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#150e28';
    ctx.beginPath();
    ctx.arc(s * 0.735, s * 0.215, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
    // The skyline along the bottom.
    ctx.fillStyle = '#0b0716';
    const blocks = [[0.02, 0.14, 0.2], [0.18, 0.1, 0.3], [0.3, 0.16, 0.24], [0.48, 0.1, 0.34],
      [0.6, 0.14, 0.22], [0.76, 0.1, 0.3], [0.88, 0.14, 0.18]];
    for (const [x, w, h] of blocks) ctx.fillRect(s * x, s - s * h, s * w, s * h);
  } else if (style.id === 'stripes') {
    ctx.fillStyle = '#120d1c';
    ctx.fillRect(0, 0, s, s);
    const colors = ['#ffc94a', '#ff4d8d', '#9b6bff'];
    ctx.globalAlpha = 0.85;
    for (let i = -2; i < 9; i += 1) {
      ctx.fillStyle = colors[Math.abs(i) % 3];
      ctx.beginPath();
      ctx.moveTo(s * i * 0.16, s);
      ctx.lineTo(s * (i * 0.16 + 0.075), s);
      ctx.lineTo(s * (i * 0.16 + 0.075 + 0.68), 0);
      ctx.lineTo(s * (i * 0.16 + 0.68), 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (style.id === 'wave') {
    ctx.fillStyle = '#0b1a26';
    ctx.fillRect(0, 0, s, s);
    ctx.lineWidth = s * 0.045;
    for (let i = 0; i < 6; i += 1) {
      ctx.strokeStyle = i % 2 ? '#4fe3ff' : '#9b6bff';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(s * 0.2, s * 1.1, s * (0.3 + i * 0.17), Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (style.id === 'grid') {
    ctx.fillStyle = '#170f22';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#ff4d8d';
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        ctx.beginPath();
        ctx.arc(s * (0.1 + c * 0.133), s * (0.1 + r * 0.133), s * 0.022, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#ffc94a';
    ctx.lineWidth = s * 0.035;
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.42, s * 0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(12, 8, 20, 0.7)';
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.42, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // burst
    ctx.fillStyle = '#1a0f22';
    ctx.fillRect(0, 0, s, s);
    const cx = s * 0.5;
    const cy = s * 0.42;
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 12; i += 1) {
      const a0 = (i / 12) * Math.PI * 2;
      const a1 = a0 + Math.PI / 12;
      ctx.fillStyle = i % 2 ? '#ff4d8d' : '#ffc94a';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * s * 0.62, cy + Math.sin(a0) * s * 0.62);
      ctx.lineTo(cx + Math.cos(a1) * s * 0.62, cy + Math.sin(a1) * s * 0.62);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#120a1c';
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  drawName(ctx, s, name, style.ink);
}

/// A cover texture that can be repainted in place: the editor's preview and
/// the thumbnails in the library and the album screen are one of these.
export function createCover(scene, key, size) {
  if (scene.textures.exists(key)) scene.textures.remove(key);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const tex = scene.textures.addCanvas(key, canvas);

  return {
    key,
    show(styleId, name) {
      paintCover(ctx, size, styleId, name);
      tex.refresh();
    }
  };
}