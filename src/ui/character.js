// Every character in the game is drawn here, on a canvas that is turned into a
// texture. One function paints the whole figure in a fixed 200 x 400 stage
// space, and the creator's preview, the dashboard's portrait and every option
// thumbnail are that same figure seen through a crop window — so no two places
// can show a different character.

import { HATS, OUTFITS, SKIN_TONES } from '../game/creator.js';

const BASE = {
  skin: '#c68b60',
  skinShade: '#a76f48',
  skinLine: '#7a4a2b',
  hair: '#1b1626',
  hairHi: '#4f4170',
  hairMid: '#2a2339',
  hairLine: '#0b0812',
  tee: '#17131d',
  teeShade: '#0e0b14',
  teeHi: '#2b2439',
  pants: '#131019',
  pantsShade: '#0b0910',
  pantsHi: '#231d30',
  shoe: '#f4f0fd',
  shoeShade: '#c5bed7',
  shoeLine: '#8e86a6',
  lip: '#a8594f',
  lipLine: '#7a3a34',
  mouthLine: '#5e2f2a',
  gold: '#ffc94a',
  goldDark: '#b98a20',
  silver: '#dcd7ea',
  silverDark: '#8d86a2',
  white: '#ffffff',
  eyeWhite: '#f7f4ff',
  eyeLine: '#2c2338',
  pupil: '#0c0a12',
  band: '#2a2339',
  skinHi: '#dfa87c',
  hat: '#141019',
  hatShade: '#07050b',
  hatHi: '#3b2f55'
};

// The palette of the figure being drawn: the colours above with the skin tone,
// the outfit and the hat the character has on laid over them, so every part of
// the drawing follows the same look.
let C = BASE;

// The shape of the face and the outfit of the figure being painted.
const FACE = {
  oval: { rx: 27, top: 50.5, ry: 33.5, jaw: 21.5, jawY: 101, chin: 116.8, chinW: 11, ear: 29.5 },
  square: { rx: 27.5, top: 50.5, ry: 32.5, jaw: 25.6, jawY: 102.5, chin: 116.4, chinW: 17.5, ear: 29.5 },
  round: { rx: 28.5, top: 52, ry: 31.5, jaw: 24, jawY: 100, chin: 115.4, chinW: 15, ear: 30.5 },
  diamond: { rx: 25, top: 51.5, ry: 32.5, jaw: 17.5, jawY: 99, chin: 117.2, chinW: 8.5, ear: 27.5 },
  heart: { rx: 29, top: 51, ry: 30, jaw: 19.5, jawY: 100, chin: 116.6, chinW: 9, ear: 30 },
  long: { rx: 24, top: 48, ry: 36, jaw: 19.5, jawY: 104, chin: 120, chinW: 10.5, ear: 26.5 }
};
let SHAPE = 'oval';
let OUT = OUTFITS[0];

function paletteFor(look) {
  const skin = SKIN_TONES.find((s) => s.id === look.skin) ?? SKIN_TONES.find((s) => s.id === 'tan');
  const outfit = OUTFITS.find((o) => o.id === look.outfit) ?? OUTFITS[0];
  const hat = HATS.find((h) => h.id === look.hat) ?? HATS[0];
  return {
    ...BASE,
    skin: skin.color,
    skinShade: skin.shade,
    skinLine: skin.line,
    skinHi: skin.hi,
    tee: outfit.top,
    teeShade: outfit.shade,
    teeHi: outfit.hi,
    pants: outfit.pants ?? BASE.pants,
    pantsShade: outfit.pantsShade ?? BASE.pantsShade,
    pantsHi: outfit.pantsHi ?? BASE.pantsHi,
    hat: hat.color ?? BASE.hat,
    hatShade: hat.shade ?? BASE.hatShade,
    hatHi: hat.hi ?? BASE.hatHi,
    trim: outfit.trim ?? BASE.teeHi
  };
}

// ---- small drawing helpers ------------------------------------------------

function disc(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function oval(ctx, x, y, rx, ry, color, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function box(ctx, x, y, w, h, r, color) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function line(ctx, x0, y0, x1, y1, color, width, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

function curve(ctx, pts, color, width, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 4) {
    ctx.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

// ---- the figure -----------------------------------------------------------

function drawShoes(ctx) {
  for (const left of [true, false]) {
    const x0 = left ? 40 : 100;
    const w = 60;
    const mid = x0 + w / 2;

    // The upper: a chunky sneaker seen from the front, wider at the toe.
    ctx.beginPath();
    ctx.moveTo(x0 + 8, 350);
    ctx.lineTo(x0 + w - 8, 350);
    ctx.quadraticCurveTo(x0 + w, 352, x0 + w, 362);
    ctx.lineTo(x0 + w, 374);
    ctx.quadraticCurveTo(x0 + w, 382, x0 + w - 12, 382);
    ctx.lineTo(x0 + 12, 382);
    ctx.quadraticCurveTo(x0, 382, x0, 374);
    ctx.lineTo(x0, 362);
    ctx.quadraticCurveTo(x0, 352, x0 + 8, 350);
    ctx.closePath();
    ctx.fillStyle = C.shoe;
    ctx.fill();
    ctx.strokeStyle = C.shoeLine;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // The sole, in a darker band along the floor.
    box(ctx, x0 - 1, 379, w + 2, 8, 4, C.shoeShade);

    // The toe cap and the laces.
    curve(ctx, [x0 + 6, 368, mid, 372, x0 + w - 6, 368], C.shoeLine, 1.1, 0.8);
    for (let i = 0; i < 3; i += 1) {
      line(ctx, mid - 8, 356 + i * 4.4, mid + 8, 354 + i * 4.4, C.shoeLine, 1.5, 0.85);
    }
  }
}

function drawPants(ctx) {
  const track = OUT.style === 'track';
  const cargo = OUT.style === 'puffer';
  ctx.beginPath();
  ctx.moveTo(50, 248);
  ctx.lineTo(150, 248);
  ctx.quadraticCurveTo(160, 302, 156, 360);
  ctx.lineTo(108, 360);
  ctx.lineTo(104, 306);
  ctx.lineTo(100, 284);
  ctx.lineTo(96, 306);
  ctx.lineTo(92, 360);
  ctx.lineTo(44, 360);
  ctx.quadraticCurveTo(40, 302, 50, 248);
  ctx.closePath();
  ctx.fillStyle = C.pants;
  ctx.fill();

  // The shadow between the legs and under the waistband.
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = 0.5;
  oval(ctx, 100, 288, 11, 22, C.pantsShade);
  ctx.restore();

  // Waistband, belt and the line of light along it.
  box(ctx, 50, 250, 100, 9, 3, C.pantsShade);
  curve(ctx, [52, 257, 100, 261, 148, 257], C.pantsHi, 1, 0.35);
  // Pockets.
  curve(ctx, [56, 262, 63, 266, 64, 282], C.pantsShade, 1.4, 0.9);
  curve(ctx, [144, 262, 137, 266, 136, 282], C.pantsShade, 1.4, 0.9);
  // The fly and where the legs split.
  line(ctx, 100, 260, 100, 279, C.pantsShade, 1.1, 0.7);
  curve(ctx, [96, 282, 100, 286, 104, 282], C.pantsShade, 1.2, 0.8);
  // Knee folds and the cuffs.
  curve(ctx, [56, 312, 70, 316, 84, 310], C.pantsShade, 1.4, 0.75);
  curve(ctx, [116, 310, 130, 316, 144, 312], C.pantsShade, 1.4, 0.75);
  box(ctx, 46, 352, 44, 8, 3, C.pantsShade);
  box(ctx, 110, 352, 44, 8, 3, C.pantsShade);
  // A fold of light down each leg.
  curve(ctx, [58, 272, 56, 310, 58, 346], C.pantsHi, 1.6, 0.55);
  curve(ctx, [142, 272, 144, 310, 142, 346], C.pantsHi, 1.6, 0.55);
  curve(ctx, [82, 300, 84, 324, 82, 348], C.pantsHi, 1.2, 0.3);
  curve(ctx, [118, 300, 116, 324, 118, 348], C.pantsHi, 1.2, 0.3);

  if (cargo) {
    // Cargo pockets on the thighs, with their flaps.
    box(ctx, 53, 296, 19, 21, 3, C.pantsShade);
    box(ctx, 53, 294, 19, 7, 2, C.pantsHi);
    box(ctx, 128, 296, 19, 21, 3, C.pantsShade);
    box(ctx, 128, 294, 19, 7, 2, C.pantsHi);
  }
  if (track) {
    // The stripe down the outer side of each leg.
    curve(ctx, [47, 258, 45, 304, 49, 358], C.trim, 3, 0.95);
    curve(ctx, [153, 258, 155, 304, 151, 358], C.trim, 3, 0.95);
  }
}

// ---- the clothes -----------------------------------------------------------

// The outline of a tee-shaped torso, which every cut of top is built on.
function torsoPath(ctx, { top = 132, hem = 250, spread = 0 } = {}) {
  ctx.beginPath();
  ctx.moveTo(70 - spread, top);
  ctx.quadraticCurveTo(100, top - 6, 130 + spread, top);
  ctx.quadraticCurveTo(138 + spread, top + 6, 140 + spread, top + 24);
  ctx.lineTo(146 + spread, hem - 4);
  ctx.quadraticCurveTo(100, hem + 6, 54 - spread, hem - 4);
  ctx.lineTo(60 - spread, top + 24);
  ctx.quadraticCurveTo(62 - spread, top + 6, 70 - spread, top);
  ctx.closePath();
}

// The plaid of a flannel, clipped to the body it is printed on.
function plaid(ctx, shape) {
  ctx.save();
  torsoPath(ctx, shape);
  ctx.clip();
  ctx.globalAlpha = 0.26;
  for (let i = 0; i < 6; i += 1) {
    const x = 50 + i * 19;
    ctx.fillStyle = OUT.plaidDark ?? C.teeShade;
    ctx.fillRect(x, 124, 7, 140);
  }
  for (let i = 0; i < 4; i += 1) {
    const y = 146 + i * 28;
    ctx.fillStyle = OUT.plaidDark ?? C.teeShade;
    ctx.fillRect(40, y, 120, 6);
  }
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 6; i += 1) {
    const x = 56 + i * 19;
    ctx.fillStyle = OUT.plaidLight ?? C.teeHi;
    ctx.fillRect(x, 124, 1.4, 140);
  }
  for (let i = 0; i < 4; i += 1) {
    const y = 153 + i * 28;
    ctx.fillStyle = OUT.plaidLight ?? C.teeHi;
    ctx.fillRect(40, y, 120, 1.4);
  }
  ctx.restore();
}

// One short sleeve: it starts at the shoulder of the body and falls a little
// wider than the arm, so the arm comes out from under its hem.
function shortSleeve(ctx, left) {
  const sx = left ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(100 + sx * 24, 132);
  ctx.quadraticCurveTo(100 + sx * 50, 134, 100 + sx * 56, 156);
  ctx.lineTo(100 + sx * 59, 188);
  ctx.quadraticCurveTo(100 + sx * 47, 196, 100 + sx * 35, 192);
  ctx.lineTo(100 + sx * 30, 160);
  ctx.quadraticCurveTo(100 + sx * 28, 142, 100 + sx * 22, 132);
  ctx.closePath();
  ctx.fillStyle = C.tee;
  ctx.fill();
  // The hem of the sleeve and the fold where it meets the body.
  curve(ctx, [100 + sx * 58, 184, 100 + sx * 47, 194, 100 + sx * 36, 190], C.teeShade, 1.7, 0.9);
  curve(ctx, [100 + sx * 31, 162, 100 + sx * 34, 178, 100 + sx * 33, 189], C.teeHi, 1.2, 0.35);
}

// The top the outfit is: its cut, its colours and the seams of its cloth.
function drawTop(ctx) {
  const style = OUT.style;

  if (style === 'tank' || style === 'jersey') {
    // A sleeveless top: wide armholes and its straps resting on the shoulders,
    // drawn over the arms that were painted first.
    const jersey = style === 'jersey';
    ctx.beginPath();
    ctx.moveTo(76, 132);
    ctx.lineTo(90, 132);
    ctx.quadraticCurveTo(jersey ? 89 : 94, 150, 100, 152);
    ctx.quadraticCurveTo(jersey ? 111 : 106, 150, 110, 132);
    ctx.lineTo(124, 132);
    ctx.quadraticCurveTo(124, 146, 130, 156);
    ctx.quadraticCurveTo(140, 160, 142, 172);
    ctx.lineTo(146, 250);
    ctx.quadraticCurveTo(100, 260, 54, 250);
    ctx.lineTo(58, 172);
    ctx.quadraticCurveTo(60, 160, 70, 156);
    ctx.quadraticCurveTo(76, 146, 76, 132);
    ctx.closePath();
    ctx.fillStyle = C.tee;
    ctx.fill();

    // The trim of the neckline and the armholes, in the outfit's own colour.
    ctx.save();
    ctx.strokeStyle = C.trim ?? C.teeHi;
    ctx.lineWidth = jersey ? 2.4 : 1.4;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(76, 132);
    ctx.lineTo(90, 132);
    ctx.quadraticCurveTo(jersey ? 89 : 94, 150, 100, 152);
    ctx.quadraticCurveTo(jersey ? 111 : 106, 150, 110, 132);
    ctx.lineTo(124, 132);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(76, 134);
    ctx.quadraticCurveTo(74, 148, 70, 156);
    ctx.quadraticCurveTo(60, 160, 58, 172);
    ctx.moveTo(124, 134);
    ctx.quadraticCurveTo(126, 148, 130, 156);
    ctx.quadraticCurveTo(140, 160, 142, 172);
    ctx.stroke();
    ctx.restore();

    // The folds and the hem.
    curve(ctx, [70, 170, 68, 210, 66, 246], C.teeShade, 1.4, 0.7);
    curve(ctx, [130, 170, 132, 210, 134, 246], C.teeShade, 1.4, 0.7);
    curve(ctx, [56, 245, 100, 255, 144, 245], C.teeShade, 1.4, 0.8);
    curve(ctx, [82, 206, 100, 214, 118, 202], C.teeHi, 1.2, 0.3);

    if (jersey) {
      // The number on the chest and the wordmark above it.
      ctx.save();
      ctx.fillStyle = C.trim ?? C.teeHi;
      ctx.font = '800 26px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('23', 100, 206);
      ctx.font = '800 9px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif';
      ctx.globalAlpha = 0.8;
      ctx.fillText('RAPSTAR', 100, 174);
      ctx.restore();
    }
    return;
  }

  const shape =
    style === 'puffer'
      ? { top: 130, hem: 254, spread: 3 }
      : style === 'hoodie'
        ? { top: 130, hem: 254, spread: 2 }
        : style === 'track' || style === 'crew' || style === 'leather'
          ? { top: 132, hem: 250, spread: 1 }
          : { top: 132, hem: 250, spread: 0 };

  torsoPath(ctx, shape);
  ctx.fillStyle = C.tee;
  ctx.fill();

  // The cloth under the chest: a shadow at the sides and folds toward the hem.
  ctx.save();
  torsoPath(ctx, shape);
  ctx.clip();
  ctx.globalAlpha = 0.4;
  oval(ctx, 58, 200, 12, 54, C.teeShade);
  oval(ctx, 142, 200, 12, 54, C.teeShade);
  ctx.restore();
  curve(ctx, [66, 158, 70, 196, 64, shape.hem - 10], C.teeShade, 1.3, 0.7);
  curve(ctx, [134, 158, 130, 196, 136, shape.hem - 10], C.teeShade, 1.3, 0.7);
  curve(ctx, [80, 212, 100, 222, 120, 210], C.teeShade, 1.2, 0.55);
  curve(ctx, [58, shape.hem - 8, 100, shape.hem + 2, 142, shape.hem - 8], C.teeShade, 1.4, 0.8);

  if (style === 'flannel') {
    plaid(ctx, shape);
    // The chest pocket and the buttons down the front.
    box(ctx, 104, 164, 22, 22, 3, C.teeShade);
    curve(ctx, [106, 168, 115, 170, 124, 168], C.teeHi, 1.1, 0.6);
    line(ctx, 102, 150, 102, shape.hem - 6, C.teeShade, 1.1, 0.8);
    for (let i = 0; i < 5; i += 1) disc(ctx, 102, 158 + i * 18, 1.5, C.plaidLight ?? C.teeHi);
  }

  if (style === 'leather') {
    // The zip runs a little off the middle, as a biker's jacket's does.
    curve(ctx, [108, 134, 104, 190, 100, shape.hem - 4], C.trim ?? C.teeHi, 1.6, 0.9);
    for (let i = 0; i < 6; i += 1) {
      twill(ctx, 106 - i * 1, 148 + i * 16, 3.2, C.teeHi, 0.5);
    }
    // The lapels of the collar.
    ctx.beginPath();
    ctx.moveTo(84, 132);
    ctx.lineTo(100, 138);
    ctx.lineTo(100, 160);
    ctx.lineTo(86, 148);
    ctx.closePath();
    ctx.fillStyle = C.teeShade;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(116, 132);
    ctx.lineTo(100, 138);
    ctx.lineTo(100, 160);
    ctx.lineTo(114, 148);
    ctx.closePath();
    ctx.fillStyle = C.teeShade;
    ctx.fill();
    // The sheen of the leather across the chest and shoulder.
    curve(ctx, [62, 142, 82, 136, 92, 146], C.teeHi, 2.2, 0.55);
    curve(ctx, [138, 142, 126, 140, 120, 152], C.teeHi, 1.6, 0.35);
    // The band at the hem.
    box(ctx, 54, shape.hem - 10, 92, 10, 4, C.trim ?? C.teeShade);
  }

  if (style === 'hoodie' || style === 'puffer') {
    // A high collar around the neck.
    const collar = style === 'puffer' ? 16 : 12;
    box(ctx, 78, 124, 44, collar + 12, 7, C.tee);
    curve(ctx, [80, 126, 100, 131, 120, 126], C.teeHi, 1.6, 0.55);
    curve(ctx, [80, 124 + collar, 100, 136 + collar, 120, 124 + collar], C.teeShade, 1.3, 0.8);
  }

  if (style === 'hoodie') {
    // The hood bunched behind the neck, and the pocket at the front.
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(100 + sx * 14, 124);
      ctx.quadraticCurveTo(100 + sx * 30, 118, 100 + sx * 30, 138);
      ctx.quadraticCurveTo(100 + sx * 24, 146, 100 + sx * 12, 138);
      ctx.closePath();
      ctx.fillStyle = C.tee;
      ctx.fill();
      curve(ctx, [100 + sx * 28, 126, 100 + sx * 26, 138, 100 + sx * 16, 140], C.teeHi, 1.3, 0.45);
    }
    // The cords.
    for (const sx of [-1, 1]) {
      curve(ctx, [100 + sx * 5, 140, 100 + sx * 6, 160, 100 + sx * 4.6, 180], C.trim ?? C.teeHi, 2, 0.95);
      disc(ctx, 100 + sx * 4.6, 181, 1.8, C.trim ?? C.teeHi);
    }
    // The kangaroo pocket.
    ctx.beginPath();
    ctx.moveTo(72, 208);
    ctx.lineTo(128, 208);
    ctx.quadraticCurveTo(124, 240, 110, 246);
    ctx.quadraticCurveTo(100, 248, 90, 246);
    ctx.quadraticCurveTo(76, 240, 72, 208);
    ctx.closePath();
    ctx.fillStyle = C.teeShade;
    ctx.fill();
    ctx.strokeStyle = C.teeHi;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.globalAlpha = 1;
    curve(ctx, [76, 216, 88, 220, 96, 240], C.teeHi, 1.1, 0.3);
    curve(ctx, [124, 216, 112, 220, 104, 240], C.teeHi, 1.1, 0.3);
  }

  if (style === 'puffer') {
    // The quilting: seams across the body, with a shadow under each.
    for (let i = 0; i < 5; i += 1) {
      const y = 156 + i * 20;
      curve(ctx, [56, y, 100, y + 7, 144, y], C.teeShade, 2, 0.85);
      curve(ctx, [56, y + 2.4, 100, y + 9.4, 144, y + 2.4], C.teeHi, 1.2, 0.3);
    }
    curve(ctx, [70, 140, 66, 190, 68, 240], C.teeHi, 1.6, 0.35);
  }

  if (style === 'track') {
    // The stand collar, the zip, the stripe across the chest and the hem.
    box(ctx, 80, 124, 40, 18, 6, C.tee);
    curve(ctx, [82, 127, 100, 131, 118, 127], C.teeHi, 1.4, 0.5);
    line(ctx, 100, 140, 100, shape.hem - 4, C.trim ?? C.teeHi, 1.3, 0.8);
    disc(ctx, 100, 146, 2, C.trim ?? C.teeHi);
    box(ctx, 60, 162, 80, 9, 4, C.trim ?? C.teeHi);
    box(ctx, 54, shape.hem - 10, 92, 10, 4, C.teeShade);
    curve(ctx, [60, 170, 62, 204, 58, 240], C.teeHi, 1.4, 0.4);
    curve(ctx, [140, 170, 138, 204, 142, 240], C.teeHi, 1.4, 0.4);
  }

  if (style === 'crew') {
    // The ribbed hem and the V-stitch of the neckline.
    box(ctx, 54, shape.hem - 10, 92, 10, 4, C.teeShade);
    curve(ctx, [84, 132, 100, 140, 116, 132], C.teeHi, 2, 0.6);
    curve(ctx, [90, 136, 100, 143, 110, 136], C.teeShade, 1.2, 0.7);
    for (let i = 0; i < 6; i += 1) {
      line(ctx, 64 + i * 14, shape.hem - 8, 64 + i * 14, shape.hem - 1, C.teeHi, 0.9, 0.25);
    }
  }

  if (style === 'varsity') {
    // The ribbed hem, the placket and the snaps, and the letter on the chest.
    box(ctx, 54, shape.hem - 9, 92, 9, 4, C.teeShade);
    line(ctx, 100, 140, 100, shape.hem - 6, C.teeShade, 1.2, 0.8);
    for (let i = 0; i < 4; i += 1) disc(ctx, 100, 154 + i * 24, 1.7, C.trim ?? C.teeHi);
    box(ctx, 112, 150, 20, 18, 4, C.trim ?? C.teeHi);
    ctx.save();
    ctx.fillStyle = C.tee;
    ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('R', 122, 160);
    ctx.restore();
    // The striped collar.
    box(ctx, 80, 128, 40, 8, 4, C.trim ?? C.teeHi);
  }

  if (style === 'tee') {
    // The collar edge around the neck and the chest fold.
    curve(ctx, [84, 130, 100, 142, 116, 130], C.teeHi, 2, 0.85);
    curve(ctx, [56, 242, 100, 252, 144, 242], C.teeShade, 1.4, 0.8);
    curve(ctx, [80, 210, 100, 218, 120, 208], C.teeShade, 1.2, 0.5);
  }
}

// The sleeves of a top, painted over the arms: short ones down to the elbow,
// long ones to the wrist so only the hands below the cuffs stay bare.
function drawSleeves(ctx) {
  const varsity = OUT.style === 'varsity';
  const top = varsity ? OUT.sleeveTop : C.tee;
  const shade = varsity ? OUT.sleeveShade : C.teeShade;
  const hi = varsity ? OUT.sleeveHi : C.teeHi;
  const long = OUT.sleeve === 'long';

  for (const left of [true, false]) {
    const m = (x) => (left ? x : 200 - x);
    ctx.beginPath();
    ctx.moveTo(m(76), 132);
    ctx.quadraticCurveTo(m(50), 134, m(44), 156);
    if (long) {
      ctx.lineTo(m(43), 246);
      ctx.lineTo(m(63), 246);
      ctx.lineTo(m(66), 190);
      ctx.quadraticCurveTo(m(68), 150, m(78), 132);
    } else {
      ctx.lineTo(m(41), 188);
      ctx.quadraticCurveTo(m(53), 196, m(65), 192);
      ctx.lineTo(m(70), 160);
      ctx.quadraticCurveTo(m(72), 142, m(78), 132);
    }
    ctx.closePath();
    ctx.fillStyle = top;
    ctx.fill();

    // The shade on the outer edge and a fold of light down the sleeve.
    if (long) {
      curve(ctx, [m(45), 158, m(45), 200, m(45.5), 243], shade, 1.6, 0.75);
      curve(ctx, [m(58), 140, m(57), 190, m(58), 240], hi, 1.4, 0.5);
      box(ctx, left ? 43 : 137, 240, 20, 7, 2.5, shade);
      if (varsity) {
        box(ctx, left ? 44 : 138, 241.6, 18, 2, 1, C.trim);
        box(ctx, left ? 44 : 138, 245, 18, 1.6, 1, C.trim);
      } else if (OUT.style === 'puffer') {
        for (let i = 0; i < 4; i += 1) {
          const y = 158 + i * 20;
          curve(ctx, [m(44), y, m(54), y + 2.4, m(64), y], shade, 1.3, 0.6);
        }
      } else if (OUT.style === 'hoodie' || OUT.style === 'crew' || OUT.style === 'leather') {
        for (let i = 0; i < 4; i += 1) {
          line(ctx, m(46.5 + i * 4.4), 241, m(46.5 + i * 4.4), 246.4, hi, 0.9, 0.35);
        }
      }
      if (OUT.style === 'leather') {
        curve(ctx, [m(48), 146, m(49), 190, m(49.5), 236], hi, 1.8, 0.5);
      }
    } else {
      curve(ctx, [m(58), 184, m(47), 194, m(36), 190], shade, 1.7, 0.9);
      curve(ctx, [m(42), 150, m(41), 170, m(43), 188], hi, 1.2, 0.35);
    }
  }
}

function twill(ctx, x, y, w, color, alpha) {
  line(ctx, x - w, y + w, x + w, y - w, color, 0.9, alpha);
}

function drawArms(ctx) {
  for (const left of [true, false]) {
    const m = (x) => (left ? x : 200 - x);
    // The shoulder joins the torso, then the arm falls with a taper to the
    // wrist and the hand hangs below it.
    ctx.beginPath();
    ctx.moveTo(m(63), 132);
    ctx.quadraticCurveTo(m(50), 136, m(48), 158);
    ctx.quadraticCurveTo(m(47), 182, m(49), 206);
    ctx.quadraticCurveTo(m(49), 230, m(51), 246);
    ctx.lineTo(m(61), 246);
    ctx.quadraticCurveTo(m(63), 228, m(63), 206);
    ctx.quadraticCurveTo(m(63), 176, m(64), 156);
    ctx.quadraticCurveTo(m(70), 142, m(76), 132);
    ctx.closePath();
    ctx.fillStyle = C.skin;
    ctx.fill();

    // The shade on the inside of the arm and a fold of light outside it.
    curve(ctx, [m(62), 164, m(62), 200, m(60), 242], C.skinShade, 1.4, 0.6);
    curve(ctx, [m(50), 164, m(49.4), 200, m(52), 238], C.skinHi, 1.2, 0.4);
    // The wrist and the hand with its knuckles.
    curve(ctx, [m(52), 243, m(56), 245.4, m(60), 243], C.skinLine, 1, 0.55);
    oval(ctx, m(56), 254, 7.8, 10.5, C.skin);
    curve(ctx, [m(52.2), 249.6, m(56), 251.6, m(59.8), 249.6], C.skinShade, 1.1, 0.55);
    curve(ctx, [m(52.6), 258, m(56), 262, m(59.4), 258], C.skinShade, 1.3, 0.55);
  }
}

function drawNeck(ctx) {
  ctx.beginPath();
  ctx.moveTo(91, 111);
  ctx.lineTo(109, 111);
  ctx.lineTo(110.5, 134);
  ctx.quadraticCurveTo(100, 139, 89.5, 134);
  ctx.closePath();
  ctx.fillStyle = C.skin;
  ctx.fill();
  // The shadow the chin casts on the neck, and the light down the throat.
  box(ctx, 91, 111, 18, 7, 4, C.skinShade);
  curve(ctx, [100.4, 119, 100, 128, 100.4, 136], C.skinHi, 1.2, 0.35);
  curve(ctx, [90.4, 131, 100, 135, 109.6, 131], C.skinLine, 1, 0.4);
}

function drawEars(ctx, earDx, tilt) {
  for (const side of [-1, 1]) {
    const x = 100 + side * earDx;
    ctx.save();
    ctx.translate(x, 94);
    ctx.rotate(side * tilt);
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.8, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = C.skin;
    ctx.fill();
    ctx.strokeStyle = C.skinLine;
    ctx.lineWidth = 1;
    ctx.stroke();
    // The rim, the hollow and the lobe.
    curve(ctx, [-side * 1.2, -4.2, side * 2, -3.4, side * 1.8, 0.4], C.skinShade, 1.1, 0.9);
    curve(ctx, [-side * 1.2, 0.6, side * 1.4, 1.2, side * 0.4, 4.4], C.skinShade, 1.1, 0.8);
    curve(ctx, [side * 2.8, 1.6, side * 2.8, 4, side * 2, 5.6], C.skinHi, 0.9, 0.5);
    ctx.restore();
  }
}

// The outline of the head for one face shape.
function headPath(ctx, shape) {
  const p = FACE[shape] ?? FACE.oval;
  ctx.beginPath();
  ctx.moveTo(100, p.top);
  ctx.bezierCurveTo(100 + p.rx * 0.68, p.top, 100 + p.rx, p.top + p.ry * 0.34, 100 + p.rx, 84);
  ctx.bezierCurveTo(100 + p.rx, p.jawY - 10, 100 + p.jaw + 3, p.jawY - 4, 100 + p.jaw, p.jawY);
  ctx.bezierCurveTo(100 + p.jaw, p.chin - 4, 100 + p.chinW + 4, p.chin, 100 + p.chinW, p.chin);
  ctx.quadraticCurveTo(100, p.chin + 2.6, 100 - p.chinW, p.chin);
  ctx.bezierCurveTo(100 - p.chinW - 4, p.chin, 100 - p.jaw, p.chin - 4, 100 - p.jaw, p.jawY);
  ctx.bezierCurveTo(100 - p.jaw - 3, p.jawY - 4, 100 - p.rx, p.jawY - 10, 100 - p.rx, 84);
  ctx.bezierCurveTo(100 - p.rx, p.top + p.ry * 0.34, 100 - p.rx * 0.68, p.top, 100, p.top);
  ctx.closePath();
}

function drawHead(ctx, shape) {
  const p = FACE[shape] ?? FACE.oval;

  // The skin, lit from above so the face has a top and a jaw.
  headPath(ctx, shape);
  const g = ctx.createLinearGradient(100 - p.rx, p.top, 100 + p.rx, p.chin);
  g.addColorStop(0, C.skinHi);
  g.addColorStop(0.45, C.skin);
  g.addColorStop(1, C.skinShade);
  ctx.fillStyle = g;
  ctx.fill();

  // The temples, the jaw, the cheeks and the light across the forehead: what
  // makes the face read as a face and not as a flat oval.
  ctx.save();
  headPath(ctx, shape);
  ctx.clip();
  ctx.globalAlpha = 0.55;
  oval(ctx, 100, p.chin + 3, p.rx * 0.98, 12, C.skinShade);
  ctx.globalAlpha = 0.22;
  oval(ctx, 100 - p.rx - 2, 83, 8, 20, C.skinShade);
  oval(ctx, 100 + p.rx + 2, 83, 8, 20, C.skinShade);
  ctx.globalAlpha = 0.16;
  oval(ctx, 100 - p.jaw - 1, p.jawY + 2, 7, 13, C.skinShade);
  oval(ctx, 100 + p.jaw + 1, p.jawY + 2, 7, 13, C.skinShade);
  ctx.globalAlpha = 0.34;
  oval(ctx, 86, 99, 6.8, 4.4, C.skinHi);
  oval(ctx, 114, 99, 6.8, 4.4, C.skinHi);
  oval(ctx, 98, 63, 14, 7.5, C.skinHi);
  ctx.restore();

  // The line of the jaw, kept light so it reads as skin and not as ink.
  ctx.save();
  headPath(ctx, shape);
  ctx.strokeStyle = C.skinLine;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();
}

// ---- face features --------------------------------------------------------

function drawEye(ctx, cx, side, shape, color, gender = 'm') {
  const cy = 89;
  const hooded = shape === 'hooded';
  const lashes = gender === 'f';
  ctx.save();
  ctx.beginPath();
  if (shape === 'round') {
    ctx.ellipse(cx, cy, 4.2, 4.2, 0, 0, Math.PI * 2);
  } else if (shape === 'wide') {
    ctx.moveTo(cx - 5.3, cy);
    ctx.quadraticCurveTo(cx, cy - 4.3, cx + 5.3, cy);
    ctx.quadraticCurveTo(cx, cy + 3.5, cx - 5.3, cy);
  } else if (shape === 'narrow') {
    ctx.moveTo(cx - 4.8, cy);
    ctx.quadraticCurveTo(cx, cy - 2.3, cx + 4.8, cy);
    ctx.quadraticCurveTo(cx, cy + 1.9, cx - 4.8, cy);
  } else if (shape === 'sleepy') {
    ctx.moveTo(cx - 4.6, cy + 0.4);
    ctx.quadraticCurveTo(cx, cy - 0.8, cx + 4.6, cy + 0.4);
    ctx.quadraticCurveTo(cx, cy + 3.4, cx - 4.6, cy + 0.4);
  } else if (shape === 'cat') {
    ctx.moveTo(cx - 4.8, cy + 1.2);
    ctx.quadraticCurveTo(cx, cy - 3.8, cx + 5, cy - 1.6);
    ctx.quadraticCurveTo(cx + 0.6, cy + 2.8, cx - 4.8, cy + 1.2);
  } else if (hooded) {
    ctx.moveTo(cx - 4.6, cy + 0.4);
    ctx.quadraticCurveTo(cx, cy - 3.2, cx + 4.6, cy + 0.2);
    ctx.quadraticCurveTo(cx, cy + 2.6, cx - 4.6, cy + 0.4);
  } else {
    // almond
    ctx.moveTo(cx - 4.6, cy);
    ctx.quadraticCurveTo(cx, cy - 3.6, cx + 4.6, cy);
    ctx.quadraticCurveTo(cx, cy + 3, cx - 4.6, cy);
  }
  ctx.closePath();
  const white = ctx.createLinearGradient(0, cy - 4, 0, cy + 4);
  white.addColorStop(0, C.eyeWhite);
  white.addColorStop(1, '#d8d2e4');
  ctx.fillStyle = white;
  ctx.fill();

  ctx.save();
  ctx.clip();
  const irisY = cy + (shape === 'sleepy' || hooded ? 1.1 : 0);
  const irisR = shape === 'narrow' ? 1.9 : shape === 'wide' ? 2.8 : 2.5;
  disc(ctx, cx, irisY, irisR, color);
  ctx.beginPath();
  ctx.arc(cx, irisY, irisR - 0.4, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  disc(ctx, cx, irisY, irisR * 0.46, C.pupil);
  disc(ctx, cx + 0.8, irisY - 0.9, 0.55, 'rgba(255,255,255,0.95)');
  ctx.restore();

  // The lid line: the one line that tells the eye shapes apart at a glance.
  ctx.beginPath();
  if (shape === 'cat') {
    ctx.moveTo(cx - 4.8, cy + 1.2);
    ctx.quadraticCurveTo(cx, cy - 3.8, cx + 5, cy - 1.6);
  } else if (shape === 'sleepy') {
    ctx.moveTo(cx - 4.6, cy + 0.4);
    ctx.quadraticCurveTo(cx, cy - 0.8, cx + 4.6, cy + 0.4);
  } else if (shape === 'round') {
    ctx.ellipse(cx, cy, 4.2, 4.2, 0, Math.PI, Math.PI * 2);
  } else if (shape === 'wide') {
    ctx.moveTo(cx - 5.3, cy);
    ctx.quadraticCurveTo(cx, cy - 4.3, cx + 5.3, cy);
  } else if (shape === 'narrow') {
    ctx.moveTo(cx - 4.8, cy);
    ctx.quadraticCurveTo(cx, cy - 2.3, cx + 4.8, cy);
  } else if (hooded) {
    ctx.moveTo(cx - 4.6, cy + 0.4);
    ctx.quadraticCurveTo(cx, cy - 3.2, cx + 4.6, cy + 0.2);
  } else {
    ctx.moveTo(cx - 4.6, cy);
    ctx.quadraticCurveTo(cx, cy - 3.6, cx + 4.6, cy);
  }
  ctx.strokeStyle = C.eyeLine;
  ctx.lineWidth = lashes ? 1.7 : 1.4;
  ctx.stroke();

  if (hooded) {
    // The fold of a hooded lid, above the eye.
    ctx.beginPath();
    ctx.moveTo(cx - 4.8, cy - 2.6);
    ctx.quadraticCurveTo(cx, cy - 5.2, cx + 4.8, cy - 2.4);
    ctx.strokeStyle = C.skinLine;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (lashes) {
    // A lash at the outer corner.
    ctx.beginPath();
    ctx.moveTo(cx + side * 4.5, cy - 0.6);
    ctx.lineTo(cx + side * 5.9, cy - 2);
    ctx.strokeStyle = C.eyeLine;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
  void shape;
}

function drawBrow(ctx, cx, side, shape) {
  const y = 77;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  let width = 3.2;

  if (shape === 'thick') {
    ctx.moveTo(cx - 7.2, y + 1.6);
    ctx.quadraticCurveTo(cx, y - 0.8, cx + 7.2, y + 1.6);
    width = 5.2;
  } else if (shape === 'arched') {
    ctx.moveTo(cx - 7.4, y + 3);
    ctx.quadraticCurveTo(cx, y - 2.6, cx + 7.4, y + 3);
    width = 3;
  } else if (shape === 'angled') {
    const outer = cx + side * 7.4;
    const inner = cx - side * 7.4;
    ctx.moveTo(outer, y - 2.4);
    ctx.quadraticCurveTo(cx + side * 1.4, y + 0.6, inner, y + 4.4);
    width = 3;
  } else if (shape === 'thin') {
    ctx.moveTo(cx - 7, y + 1.6);
    ctx.quadraticCurveTo(cx, y - 0.4, cx + 7, y + 1.6);
    width = 1.9;
  } else {
    // straight
    ctx.moveTo(cx - 7, y + 1.4);
    ctx.quadraticCurveTo(cx, y, cx + 7, y + 1.4);
    width = 3.4;
  }

  ctx.strokeStyle = C.hair;
  ctx.lineWidth = width;
  ctx.globalAlpha = 0.95;
  ctx.stroke();

  // A few strokes of hair along the brow so it reads as hair, not a print.
  ctx.lineWidth = Math.max(0.7, width * 0.24);
  ctx.strokeStyle = C.hairHi;
  ctx.globalAlpha = 0.4;
  for (let i = -2; i <= 2; i += 1) {
    const t = i / 3;
    const bx = cx + t * 5.2;
    const arc = shape === 'arched' ? 1.8 : shape === 'angled' ? side * t * 1.4 : 0.8;
    const by = y + 0.6 - arc * (1 - Math.abs(t));
    ctx.beginPath();
    ctx.moveTo(bx - 1, by + 0.4);
    ctx.lineTo(bx + 1.1, by - 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNose(ctx, shape) {
  const cx = 100;
  ctx.save();
  ctx.lineCap = 'round';

  // The bridge of the nose: a soft shadow along one side and a light along
  // the other, so it stands out of the face instead of being a line on it.
  curve(ctx, [97.6, 85, 96.8, 92, 96.2, 99], C.skinShade, 1.3, 0.5);
  curve(ctx, [99.4, 86, 99.6, 94, 100.2, 101], C.skinHi, 1.1, 0.45);

  ctx.strokeStyle = C.skinLine;
  ctx.lineWidth = 1.5;

  if (shape === 'round') {
    oval(ctx, cx, 103, 3.8, 3.1, C.skinShade);
    ctx.beginPath();
    ctx.ellipse(cx, 103, 3.8, 3.1, 0, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
  } else if (shape === 'wide') {
    ctx.beginPath();
    ctx.moveTo(94.4, 100.4);
    ctx.quadraticCurveTo(95.6, 104.8, 100, 104.4);
    ctx.quadraticCurveTo(104.4, 104.8, 105.6, 100.4);
    ctx.stroke();
    disc(ctx, 95.2, 103.8, 0.9, C.skinLine);
    disc(ctx, 104.8, 103.8, 0.9, C.skinLine);
  } else if (shape === 'hook') {
    ctx.beginPath();
    ctx.moveTo(100, 91.6);
    ctx.quadraticCurveTo(101.6, 98, 100.4, 102);
    ctx.quadraticCurveTo(99.6, 105.2, 103.2, 105.4);
    ctx.stroke();
  } else if (shape === 'button') {
    // A small, upturned nose with its wings softly drawn.
    ctx.beginPath();
    ctx.moveTo(96.2, 102.8);
    ctx.quadraticCurveTo(96.4, 105.6, 100, 105.8);
    ctx.quadraticCurveTo(103.6, 105.6, 103.8, 102.8);
    ctx.stroke();
    disc(ctx, 95.8, 103.4, 0.8, C.skinLine);
    disc(ctx, 104.2, 103.4, 0.8, C.skinLine);
    curve(ctx, [98.4, 104.6, 100, 103.6, 101.6, 104.6], C.skinShade, 1, 0.6);
  } else {
    // narrow
    ctx.beginPath();
    ctx.moveTo(99.2, 94);
    ctx.lineTo(99.6, 102.4);
    ctx.quadraticCurveTo(100.4, 105, 102.6, 104.7);
    ctx.stroke();
  }

  // The shadow the nose casts on its own cheek, on the shape's far side.
  oval(ctx, 94.5, 104.6, 1.6, 0.9, C.skinShade);
  ctx.restore();
}

function drawLips(ctx, shape) {
  const cx = 100;
  const my = 108;
  const half = shape === 'wide' ? 8 : shape === 'full' ? 6.2 : 5;
  const topFlip = shape === 'thin' ? 1.4 : shape === 'full' ? 3.4 : shape === 'wide' ? 2.2 : 2.6;
  const botFlip = shape === 'thin' ? 1.6 : shape === 'full' ? 4.0 : shape === 'wide' ? 3.0 : 2.8;

  // The lower lip, which catches the light, and the upper lip above it.
  ctx.beginPath();
  ctx.moveTo(cx - half, my);
  ctx.quadraticCurveTo(cx, my + botFlip * 1.3, cx + half, my);
  ctx.quadraticCurveTo(cx, my + 0.6, cx - half, my);
  ctx.closePath();
  ctx.fillStyle = C.lip;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - half, my);
  ctx.quadraticCurveTo(cx, my - topFlip * 1.2, cx + half, my);
  ctx.quadraticCurveTo(cx, my + 0.4, cx - half, my);
  ctx.closePath();
  ctx.fillStyle = C.lipLine;
  ctx.fill();
  ctx.strokeStyle = C.lipLine;
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // The line between the lips and a small shine on the lower one.
  curve(ctx, [cx - half + 0.6, my, cx, my + 0.9, cx + half - 0.6, my], C.mouthLine, 1, 0.9);
  curve(ctx, [cx - half * 0.4, my + botFlip * 0.55, cx, my + botFlip * 0.78, cx + half * 0.3, my + botFlip * 0.45], C.white, 1, 0.55);
  curve(ctx, [cx - half * 0.7, my - topFlip * 0.3, cx, my - topFlip * 0.55, cx + half * 0.6, my - topFlip * 0.3], C.white, 0.8, 0.22);
}

function drawEarrings(ctx, id, earDx, tilt) {
  if (!id || id === 'none' || id === 'chain') return;

  for (const side of [-1, 1]) {
    const x = 100 + side * (earDx + 1.4);
    const y = 100 + Math.abs(tilt) * 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(side * tilt);

    if (id === 'hoop' || id === 'double') {
      const ring = (dy, r) => {
        ctx.beginPath();
        ctx.arc(0, dy, r, 0, Math.PI * 2);
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, dy, r, 0.75 * Math.PI, 1.25 * Math.PI);
        ctx.strokeStyle = C.white;
        ctx.lineWidth = 0.9;
        ctx.globalAlpha = 0.8;
        ctx.stroke();
        ctx.globalAlpha = 1;
      };
      ring(3.2, 3.4);
      if (id === 'double') ring(8.4, 3.8);
    } else if (id === 'stud') {
      disc(ctx, 0, 2.4, 2.2, C.silver);
      disc(ctx, -0.6, 1.8, 0.7, C.white);
    } else {
      // cross
      box(ctx, -1, 1, 2, 9, 1, C.gold);
      box(ctx, -3, 3, 6, 2, 1, C.gold);
    }

    ctx.restore();
  }
}

function frame(ctx, x, y, w, h, r, color, width = 1, alpha = 1) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

function drawChain(ctx, id) {
  if (!id || id === 'none') return;
  const metal = id === 'silver' ? C.silver : C.gold;
  const dark = id === 'silver' ? C.silverDark : C.goldDark;
  const link = id === 'iced' ? 3.1 : id === 'rope' ? 2.1 : 2.4;

  // The chain: links along a curve from one side of the neck to the other.
  const pts = [];
  for (let i = 0; i <= 12; i += 1) {
    const t = i / 12;
    const x = 88 + t * 24;
    const y = 128 + Math.sin(Math.PI * t) * 20;
    pts.push([x, y]);
  }
  for (const [x, y] of pts) {
    if (id === 'rope') {
      // A rope chain: twisted links, each turned a quarter from the last.
      disc(ctx, x - 0.8, y, link, metal);
      disc(ctx, x + 0.8, y, link, metal);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.6);
      ctx.fillStyle = dark;
      ctx.fillRect(-0.5, -1.6, 1, 3.2);
      ctx.restore();
    } else {
      disc(ctx, x, y, link, metal);
      disc(ctx, x, y, link * 0.42, dark);
      if (id === 'iced') {
        // Square stones set in the links, each catching its own bit of light.
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = C.white;
        ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
        ctx.restore();
      }
    }
  }

  // The pendant hanging from the middle, in the chain's own metal.
  if (id === 'rope') {
    disc(ctx, 100, 152, 4.6, metal);
    disc(ctx, 100, 152, 2.4, dark);
    disc(ctx, 100, 152, 0.9, C.white);
  } else if (id === 'iced') {
    box(ctx, 94, 146, 12, 12, 2.5, metal);
    box(ctx, 96.4, 148.4, 7.2, 7.2, 1.6, C.white);
    box(ctx, 98.4, 150.4, 3.2, 3.2, 0.8, '#8fc9ff');
  } else {
    disc(ctx, 100, 152, 4, metal);
    disc(ctx, 100, 152, 1.6, dark);
    if (id === 'silver') disc(ctx, 99.2, 151.2, 0.7, C.white);
  }
}

function drawHat(ctx, id) {
  if (!id || id === 'none') return;
  const p = FACE[SHAPE] ?? FACE.oval;
  const topY = p.top;

  if (id === 'durag') {
    // A durag: a close cap over the hair, its waves across the crown and the
    // tie hanging behind the head.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(100 - p.rx - 1.6, 78);
    ctx.bezierCurveTo(100 - p.rx - 2.4, topY + 2, 100 - p.rx * 0.52, topY - 6.4, 100, topY - 6.8);
    ctx.bezierCurveTo(100 + p.rx * 0.52, topY - 6.4, 100 + p.rx + 2.4, topY + 2, 100 + p.rx + 1.6, 78);
    ctx.bezierCurveTo(100 + p.rx - 4, 86, 100 + 8, 80, 100, 80);
    ctx.bezierCurveTo(100 - 8, 80, 100 - p.rx + 4, 86, 100 - p.rx - 1.6, 78);
    ctx.closePath();
    ctx.fillStyle = C.hat;
    ctx.fill();
    ctx.strokeStyle = C.hatShade;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // The waves of the cloth.
    for (let i = 0; i < 4; i += 1) {
      const y = topY + 0.6 + i * 6.2;
      const w = p.rx * (0.42 + i * 0.14);
      curve(ctx, [100 - w, y + 2.4, 100 - w * 0.5, y - 1.8, 100, y + 1.6], C.hatHi, 1.2, 0.45);
      curve(ctx, [100, y + 1.6, 100 + w * 0.5, y - 1.8, 100 + w, y + 2.4], C.hatHi, 1.2, 0.45);
    }
    // The tails, tied at the back and hanging behind the ear.
    ctx.beginPath();
    ctx.moveTo(100 + p.rx + 0.4, 76);
    ctx.quadraticCurveTo(100 + p.rx + 14, 86, 100 + p.rx + 15, 110);
    ctx.lineTo(100 + p.rx + 9.6, 106);
    ctx.quadraticCurveTo(100 + p.rx + 8, 90, 100 + p.rx - 1.4, 81);
    ctx.closePath();
    ctx.fillStyle = C.hat;
    ctx.fill();
    curve(ctx, [100 + p.rx + 3.4, 79, 100 + p.rx + 10.4, 86, 100 + p.rx + 12.4, 102], C.hatHi, 1.2, 0.5);
    ctx.restore();
    return;
  }

  if (id === 'bandana') {
    ctx.save();
    // The cloth across the crown.
    ctx.beginPath();
    ctx.moveTo(100 - p.rx - 1.4, 76);
    ctx.bezierCurveTo(100 - p.rx - 2, topY + 2, 100 - p.rx * 0.5, topY - 5.4, 100, topY - 5.8);
    ctx.bezierCurveTo(100 + p.rx * 0.5, topY - 5.4, 100 + p.rx + 2, topY + 2, 100 + p.rx + 1.4, 76);
    ctx.closePath();
    ctx.fillStyle = C.hat;
    ctx.fill();
    // The band across the forehead.
    box(ctx, 100 - p.rx - 1, 68, p.rx * 2 + 2, 10, 5, C.hat);
    box(ctx, 100 - p.rx - 1, 68, p.rx * 2 + 2, 2.4, 1.2, C.hatHi);
    for (let i = 0; i < 5; i += 1) {
      disc(ctx, 100 - p.rx + 8 + i * (p.rx / 2.6), 60 + (i % 2) * 4, 1.1, C.hatHi);
    }
    // Knotted at the side, with the two tails.
    disc(ctx, 100 + p.rx + 1, 73, 3.6, C.hat);
    curve(ctx, [100 + p.rx + 3, 74, 100 + p.rx + 10, 84, 100 + p.rx + 8, 96], C.hat, 3.4, 0.95);
    curve(ctx, [100 + p.rx + 2, 74, 100 + p.rx + 14, 80, 100 + p.rx + 16, 92], C.hat, 2.8, 0.95);
    ctx.restore();
    return;
  }

  if (id === 'cap') {
    ctx.save();
    // The crown of the cap.
    ctx.beginPath();
    ctx.moveTo(100 - p.rx - 1.4, 70);
    ctx.bezierCurveTo(100 - p.rx - 1.6, topY - 1, 100 - p.rx * 0.5, topY - 6, 100, topY - 6);
    ctx.bezierCurveTo(100 + p.rx * 0.5, topY - 6, 100 + p.rx + 1.6, topY - 1, 100 + p.rx + 1.4, 70);
    ctx.closePath();
    ctx.fillStyle = C.hat;
    ctx.fill();
    // The seams and the button on top.
    curve(ctx, [100, topY - 6, 100, topY + 8, 100, 72], C.hatHi, 1.2, 0.4);
    curve(ctx, [100 - p.rx * 0.55, topY + 2, 100 - p.rx * 0.62, 64, 100 - p.rx * 0.7, 71], C.hatHi, 1.1, 0.3);
    curve(ctx, [100 + p.rx * 0.55, topY + 2, 100 + p.rx * 0.62, 64, 100 + p.rx * 0.7, 71], C.hatHi, 1.1, 0.3);
    disc(ctx, 100, topY - 6.4, 2, C.hat);
    // The brim across the forehead.
    ctx.beginPath();
    ctx.moveTo(100 - p.rx - 4, 69);
    ctx.quadraticCurveTo(100, 80, 100 + p.rx + 4, 69);
    ctx.quadraticCurveTo(100 + p.rx + 2, 78, 100 + p.rx - 2, 80);
    ctx.quadraticCurveTo(100, 85, 100 - p.rx + 2, 80);
    ctx.quadraticCurveTo(100 - p.rx - 2, 78, 100 - p.rx - 4, 69);
    ctx.closePath();
    ctx.fillStyle = C.hatShade;
    ctx.fill();
    curve(ctx, [100 - p.rx, 76, 100, 86, 100 + p.rx, 76], C.hatHi, 1.4, 0.5);
    ctx.restore();
    return;
  }

  if (id === 'beanie') {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(100 - p.rx - 2.4, 72);
    ctx.bezierCurveTo(100 - p.rx - 3, topY - 2, 100 - p.rx * 0.5, topY - 8, 100, topY - 8);
    ctx.bezierCurveTo(100 + p.rx * 0.5, topY - 8, 100 + p.rx + 3, topY - 2, 100 + p.rx + 2.4, 72);
    ctx.closePath();
    ctx.fillStyle = C.hat;
    ctx.fill();
    // The knit ribs.
    for (let i = -3; i <= 3; i += 1) {
      const x = 100 + i * (p.rx / 3.4);
      const yTop = topY - 4 + Math.abs(i) * 1.8;
      line(ctx, x, yTop + 2, x + i * 0.4, 68, C.hatHi, 1.1, 0.35);
    }
    // The folded cuff.
    box(ctx, 100 - p.rx - 2.8, 66, p.rx * 2 + 5.6, 12, 5, C.hat);
    box(ctx, 100 - p.rx - 2.8, 66, p.rx * 2 + 5.6, 3, 1.5, C.hatHi);
    for (let i = -4; i <= 4; i += 1) {
      const x = 100 + i * (p.rx / 4);
      line(ctx, x, 68.4, x, 76.4, C.hatShade, 1, 0.8);
    }
    ctx.restore();
    return;
  }

  if (id === 'bucket') {
    ctx.save();
    // The crown of the bucket hat.
    ctx.beginPath();
    ctx.moveTo(100 - p.rx + 2, 62);
    ctx.bezierCurveTo(100 - p.rx + 2, topY - 2, 100 - p.rx * 0.4, topY - 6, 100, topY - 6);
    ctx.bezierCurveTo(100 + p.rx * 0.4, topY - 6, 100 + p.rx - 2, topY - 2, 100 + p.rx - 2, 62);
    ctx.closePath();
    ctx.fillStyle = C.hat;
    ctx.fill();
    // The brim, sloping down all around.
    ctx.beginPath();
    ctx.moveTo(100 - p.rx + 1, 60);
    ctx.lineTo(100 + p.rx - 1, 60);
    ctx.quadraticCurveTo(100 + p.rx + 9, 70, 100 + p.rx + 6, 80);
    ctx.quadraticCurveTo(100, 88, 100 - p.rx - 6, 80);
    ctx.quadraticCurveTo(100 - p.rx - 9, 70, 100 - p.rx + 1, 60);
    ctx.closePath();
    ctx.fillStyle = C.hatShade;
    ctx.fill();
    curve(ctx, [100 - p.rx, 62, 100, 68, 100 + p.rx, 62], C.hatHi, 1.3, 0.5);
    curve(ctx, [100 - p.rx - 4, 76, 100, 85, 100 + p.rx + 4, 76], C.hatHi, 1.2, 0.35);
    // The band around the crown.
    box(ctx, 100 - p.rx + 1.6, 61, p.rx * 2 - 3.2, 5, 2.4, C.hatShade);
    ctx.restore();
  }
}

function drawGlasses(ctx, id) {
  if (!id || id === 'none') return;
  ctx.save();
  ctx.lineCap = 'round';
  const cx = 100;
  const cy = 89;

  if (id === 'round') {
    for (const sx of [-1, 1]) {
      const x = cx + sx * 13;
      ctx.beginPath();
      ctx.arc(x, cy, 7.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(190,215,255,0.10)';
      ctx.fill();
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      curve(ctx, [x - 4.4, cy - 2.4, x - 1.4, cy - 4.6, x + 2.2, cy - 4.4], C.white, 0.9, 0.5);
    }
    curve(ctx, [cx - 5.6, cy - 1, cx, cy - 2.4, cx + 5.6, cy - 1], C.gold, 1.3, 0.9);
    line(ctx, cx - 20.4, cy - 1.4, cx - 25, cy - 2.4, C.gold, 1.2, 0.8);
    line(ctx, cx + 20.4, cy - 1.4, cx + 25, cy - 2.4, C.gold, 1.2, 0.8);
  } else if (id === 'square') {
    for (const sx of [-1, 1]) {
      const x = cx + sx * 13;
      box(ctx, x - 8.2, cy - 6, 16.4, 12, 3, 'rgba(190,215,255,0.09)');
      frame(ctx, x - 8.2, cy - 6, 16.4, 12, 3, C.silver, 1.4, 1);
      line(ctx, x - 5.4, cy - 3.6, x - 0.4, cy - 4.2, C.white, 0.9, 0.4);
    }
    line(ctx, cx - 4.8, cy - 2, cx + 4.8, cy - 2, C.silver, 1.3, 0.95);
    line(ctx, cx - 21.2, cy - 2, cx - 25, cy - 2.6, C.silver, 1.2, 0.85);
    line(ctx, cx + 21.2, cy - 2, cx + 25, cy - 2.6, C.silver, 1.2, 0.85);
  } else if (id === 'shades') {
    for (const sx of [-1, 1]) {
      const x = cx + sx * 13.4;
      box(ctx, x - 9.4, cy - 5.6, 18.8, 11.6, 4.6, '#0d0c12');
      box(ctx, x - 8.6, cy - 4.8, 17.2, 4, 2, 'rgba(255,255,255,0.10)');
      frame(ctx, x - 9.4, cy - 5.6, 18.8, 11.6, 4.6, C.silver, 1.2, 0.9);
      line(ctx, x - 5.4, cy - 3.6, x - 0.6, cy - 4.2, C.white, 1, 0.35);
    }
    box(ctx, cx - 5, cy - 4.6, 10, 2.6, 1.2, C.silver);
    line(ctx, cx - 22.4, cy - 2.4, cx - 26, cy - 3.6, C.silver, 1.2, 0.85);
    line(ctx, cx + 22.4, cy - 2.4, cx + 26, cy - 3.6, C.silver, 1.2, 0.85);
  } else if (id === 'slim') {
    for (const sx of [-1, 1]) {
      const x = cx + sx * 13;
      box(ctx, x - 8, cy - 2.6, 16, 5.2, 2.4, 'rgba(200,220,255,0.08)');
      frame(ctx, x - 8, cy - 2.6, 16, 5.2, 2.4, C.silver, 1.1, 0.95);
      line(ctx, x - 5, cy - 1.2, x, cy - 1.6, C.white, 0.8, 0.4);
    }
    line(ctx, cx - 5, cy, cx, cy - 0.6, C.silver, 1.1, 0.9);
    line(ctx, cx + 5, cy, cx + 5.2, cy - 0.6, C.silver, 1.1, 0.9);
    line(ctx, cx - 21, cy - 0.4, cx - 25, cy - 1.6, C.silver, 1.1, 0.85);
    line(ctx, cx + 21, cy - 0.4, cx + 25, cy - 1.6, C.silver, 1.1, 0.85);
  }
  ctx.restore();
}

function drawPiercings(ctx, id) {
  if (!id || id === 'none') return;
  ctx.save();
  ctx.lineCap = 'round';

  if (id === 'lip') {
    ctx.beginPath();
    ctx.arc(92.6, 112.6, 2.6, 0, Math.PI * 2);
    ctx.strokeStyle = C.silver;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (id === 'brow') {
    line(ctx, 80.4, 75.4, 84.6, 80.6, C.silver, 1.5);
    disc(ctx, 80, 75, 1.3, C.white);
    disc(ctx, 85, 81, 1.3, C.white);
  } else if (id === 'nose') {
    ctx.beginPath();
    ctx.arc(95, 104.8, 2.5, 0, Math.PI * 2);
    ctx.strokeStyle = C.silver;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

// ---- hair -----------------------------------------------------------------

function capPath(ctx, { top = 50, side = 82, hair = 62, bulge = 0 } = {}) {
  ctx.beginPath();
  ctx.moveTo(72 - bulge, side);
  ctx.bezierCurveTo(72 - bulge, side - 26, 84 - bulge * 0.5, top, 100, top);
  ctx.bezierCurveTo(116 + bulge * 0.5, top, 128 + bulge, side - 26, 128 + bulge, side);
  ctx.quadraticCurveTo(122, hair + 6, 112, hair + 2);
  ctx.quadraticCurveTo(100, hair - 1.5, 88, hair + 2);
  ctx.quadraticCurveTo(78, hair + 6, 72 - bulge, side);
  ctx.closePath();
}

function cap(ctx, color, opts) {
  capPath(ctx, opts);
  ctx.fillStyle = color;
  ctx.fill();
}

function scalpClip(ctx, opts) {
  capPath(ctx, opts);
  ctx.clip();
}

function hairlineEdge(ctx, { side = 82, hair = 62 } = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(72, side);
  ctx.quadraticCurveTo(78, hair + 6, 88, hair + 2);
  ctx.quadraticCurveTo(100, hair - 1.5, 112, hair + 2);
  ctx.quadraticCurveTo(122, hair + 6, 128, side);
  ctx.strokeStyle = C.hairHi;
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.6;
  ctx.stroke();
  ctx.restore();
}

// A fade: the sides of the head go from hair at y0 to skin at y1.
function fade(ctx, y0, y1) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(100, 84, 28.6, 34.6, 0, 0, Math.PI * 2);
  ctx.clip();
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(27, 22, 38, 0.96)');
  g.addColorStop(1, 'rgba(27, 22, 38, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(66, y0, 20, y1 - y0);
  ctx.fillRect(114, y0, 20, y1 - y0);
  ctx.restore();
}

// A stubbled top: a grid of tiny dots so the hair reads as texture, not paint.
function grit(ctx, opts, alpha = 0.5) {
  ctx.save();
  scalpClip(ctx, opts);
  ctx.fillStyle = C.hairHi;
  ctx.globalAlpha = alpha;
  for (let row = 0; row < 8; row += 1) {
    const y = 46 + row * 4.4;
    for (let i = 0; i < 12; i += 1) {
      const x = 74 + i * 4.6 + (row % 2 ? 2.3 : 0);
      ctx.beginPath();
      ctx.arc(x, y, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// One braid: a curve with a twist across it and a rounded tip.
function braid(ctx, x0, y0, x1, y1, w) {
  const mx = (x0 + x1) / 2 + (x0 - x1) * 0.16;
  const my = (y0 + y1) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(mx, my, x1, y1);
  ctx.strokeStyle = C.hair;
  ctx.lineWidth = w;
  ctx.stroke();

  const steps = Math.max(3, Math.round((y1 - y0) / 8));
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1;
    const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1;
    ctx.beginPath();
    ctx.moveTo(bx - w * 0.3, by - 1.2);
    ctx.lineTo(bx + w * 0.3, by + 1.2);
    ctx.strokeStyle = C.hairHi;
    ctx.lineWidth = Math.max(0.9, w * 0.22);
    ctx.globalAlpha = 0.55;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  disc(ctx, x1, y1, w * 0.44, C.hair);
  ctx.restore();
}

// A lock: a thick strand that ends in a knotted bulb.
function lock(ctx, x, y, len, rot, w = 3.6) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, len);
  ctx.strokeStyle = C.hair;
  ctx.lineWidth = w;
  ctx.stroke();
  oval(ctx, 0, len, w * 0.72, w * 0.95, C.hair);
  ctx.beginPath();
  ctx.moveTo(-0.7, 2);
  ctx.lineTo(-0.7, len - 3);
  ctx.strokeStyle = C.hairHi;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.5;
  ctx.stroke();
  ctx.restore();
}

// A parted scalp: the fine lines between braids or combed sections.
function parted(ctx, opts, rows = 4, count = 5) {
  ctx.save();
  scalpClip(ctx, opts);
  ctx.strokeStyle = C.skin;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.7;
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x0 = 78 + t * 44;
    const x1 = 94 + t * 12;
    ctx.beginPath();
    ctx.moveTo(x0, opts.hair + 8 - Math.abs(x0 - 100) * 0.5);
    ctx.quadraticCurveTo((x0 + x1) / 2, opts.top + 8, x1, opts.top + 1);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r += 1) {
    const y = opts.top + (opts.hair - opts.top) * (r / rows);
    ctx.beginPath();
    ctx.moveTo(76, y + 5);
    ctx.quadraticCurveTo(100, y - 3, 124, y + 5);
    ctx.stroke();
  }
  ctx.restore();
}

// The rows of cornrows running back over the crown.
function cornrows(ctx, opts, count = 5, skew = 0) {
  ctx.save();
  scalpClip(ctx, opts);
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x0 = 79 + t * 42;
    const x1 = 96 + t * 8 + skew * 14;
    ctx.beginPath();
    ctx.moveTo(x0, opts.hair + 6 - Math.abs(x0 - 100) * 0.42);
    ctx.quadraticCurveTo((x0 + x1) / 2, opts.top + 4, x1, opts.top + 1);
    ctx.strokeStyle = C.hairLine;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0, opts.hair + 6 - Math.abs(x0 - 100) * 0.42);
    ctx.quadraticCurveTo((x0 + x1) / 2, opts.top + 4, x1, opts.top + 1);
    ctx.strokeStyle = C.hairHi;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
}

// The mass an afro makes around the crown.
function afroMass(ctx, cy, rx, ry) {
  const blobs = [];
  for (let i = 0; i < 12; i += 1) {
    const a = Math.PI * (i / 11);
    blobs.push([100 - Math.cos(a) * rx * 0.78, cy - Math.sin(a) * ry * 0.86, Math.min(rx, ry) * 0.46]);
  }
  for (const [x, y, r] of blobs) disc(ctx, x, y, r, C.hair);
  oval(ctx, 100, cy, rx * 0.86, ry * 0.88, C.hair);
  // A few short strokes so the mass reads as hair.
  for (let i = 0; i < 10; i += 1) {
    const a = Math.PI * (0.1 + 0.8 * (i / 9));
    const x = 100 - Math.cos(a) * rx * 0.72;
    const y = cy - Math.sin(a) * ry * 0.78;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(a) * 4, y - Math.sin(a) * 4);
    ctx.strokeStyle = C.hairHi;
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.6;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// A row of hanging strands with even spacing, from the sides of the head.
function hanging(ctx, list) {
  for (const [x0, y0, x1, y1, w] of list) braid(ctx, x0, y0, x1, y1, w);
}

// ---- the hair styles ------------------------------------------------------

const MALE_HAIR = {
  buzz: {
    front(ctx) {
      cap(ctx, C.hair, { top: 50, side: 82, hair: 62 });
      hairlineEdge(ctx, { side: 82, hair: 62 });
    }
  },
  lowfade: {
    front(ctx) {
      cap(ctx, C.hair, { top: 48, side: 76, hair: 60 });
      fade(ctx, 66, 92);
      hairlineEdge(ctx, { side: 76, hair: 60 });
    }
  },
  highfade: {
    front(ctx) {
      cap(ctx, C.hair, { top: 43, side: 72, hair: 57 });
      fade(ctx, 60, 88);
      hairlineEdge(ctx, { side: 72, hair: 57 });
    }
  },
  taper: {
    front(ctx) {
      const o = { top: 47, side: 78, hair: 60 };
      cap(ctx, C.hair, o);
      fade(ctx, 72, 92);
      grit(ctx, o, 0.55);
      hairlineEdge(ctx, { side: 78, hair: 60 });
    }
  },
  cornrows: {
    front(ctx) {
      const o = { top: 50, side: 82, hair: 62 };
      cap(ctx, C.hairMid, o);
      cornrows(ctx, o, 5, 0);
    }
  },
  zigzag: {
    front(ctx) {
      const o = { top: 50, side: 82, hair: 62 };
      cap(ctx, C.hairMid, o);
      ctx.save();
      scalpClip(ctx, o);
      for (let k = -1.5; k <= 1.5; k += 1) {
        const x0 = 100 + k * 12;
        const y0 = 63 + Math.abs(k) * 4;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        for (let s = 1; s <= 4; s += 1) {
          const t = s / 4;
          ctx.lineTo(x0 + (100 + k * 5 - x0) * t + (s % 2 ? 3.2 : -3.2), y0 + (50 - y0) * t);
        }
        ctx.strokeStyle = C.hairLine;
        ctx.lineWidth = 2.8;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        for (let s = 1; s <= 4; s += 1) {
          const t = s / 4;
          ctx.lineTo(x0 + (100 + k * 5 - x0) * t + (s % 2 ? 3.2 : -3.2), y0 + (50 - y0) * t);
        }
        ctx.strokeStyle = C.hairHi;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }
  },
  boxbraids: {
    front(ctx) {
      const o = { top: 50, side: 82, hair: 62 };
      cap(ctx, C.hair, o);
      hanging(ctx, [
        [72, 82, 66, 150, 4.4],
        [77, 78, 72, 168, 4.6],
        [82, 74, 80, 140, 4.4],
        [118, 74, 120, 140, 4.4],
        [123, 78, 128, 168, 4.6],
        [128, 82, 134, 150, 4.4]
      ]);
      hairlineEdge(ctx, { side: 82, hair: 62 });
    }
  },
  shortlocks: {
    front(ctx) {
      const o = { top: 50, side: 82, hair: 62 };
      cap(ctx, C.hair, o);
      lock(ctx, 100, 51, 7.5, 0);
      lock(ctx, 93.4, 52.6, 7, -0.26);
      lock(ctx, 106.6, 52.6, 7, 0.26);
      lock(ctx, 86.6, 56.6, 6.6, -0.55);
      lock(ctx, 113.4, 56.6, 6.6, 0.55);
      lock(ctx, 80.6, 62, 6.4, -0.85);
      lock(ctx, 119.4, 62, 6.4, 0.85);
      lock(ctx, 76, 69, 6, -1.1);
      lock(ctx, 124, 69, 6, 1.1);
    }
  },
  longlocks: {
    front(ctx) {
      const o = { top: 50, side: 82, hair: 62 };
      cap(ctx, C.hair, o);
      hanging(ctx, [
        [72, 80, 64, 196, 5],
        [77, 70, 68, 226, 5.2],
        [82, 64, 76, 184, 4.8],
        [118, 64, 124, 184, 4.8],
        [123, 70, 132, 226, 5.2],
        [128, 80, 136, 196, 5]
      ]);
    }
  },
  twists: {
    front(ctx) {
      const o = { top: 49, side: 82, hair: 62 };
      cap(ctx, C.hair, o);
      // the twisted surface: rows of short curls
      ctx.save();
      scalpClip(ctx, o);
      for (let row = 0; row < 5; row += 1) {
        const y = 55 + row * 5.6;
        for (let i = 0; i < 8; i += 1) {
          const x = 80 + i * 5.6 + (row % 2 ? 2.8 : 0);
          ctx.beginPath();
          ctx.arc(x, y, 2.4, 0.15 * Math.PI, 0.95 * Math.PI);
          ctx.strokeStyle = C.hairHi;
          ctx.lineWidth = 1.2;
          ctx.globalAlpha = 0.6;
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  },
  afro: {
    back(ctx) {
      afroMass(ctx, 60, 44, 38);
    },
    front(ctx) {
      const o = { top: 36, side: 70, hair: 62, bulge: 5 };
      cap(ctx, C.hair, o);
      hairlineEdge(ctx, { side: 70, hair: 62 });
    }
  },
  afrofade: {
    back(ctx) {
      afroMass(ctx, 52, 36, 30);
    },
    front(ctx) {
      const o = { top: 39, side: 72, hair: 60, bulge: 3 };
      cap(ctx, C.hair, o);
      fade(ctx, 62, 90);
    }
  },
  waves: {
    front(ctx) {
      const o = { top: 50, side: 82, hair: 62 };
      cap(ctx, C.hair, o);
      ctx.save();
      scalpClip(ctx, o);
      for (let i = 0; i < 4; i += 1) {
        const y = 58 + i * 6;
        ctx.beginPath();
        ctx.moveTo(76, y + 3);
        ctx.bezierCurveTo(84, y - 3.5, 92, y + 5, 100, y);
        ctx.bezierCurveTo(108, y - 5, 116, y + 3.5, 124, y - 2);
        ctx.strokeStyle = C.hairHi;
        ctx.lineWidth = 1.3;
        ctx.globalAlpha = 0.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      hairlineEdge(ctx, { side: 82, hair: 62 });
    }
  },
  freeform: {
    front(ctx) {
      const o = { top: 48, side: 80, hair: 62 };
      cap(ctx, C.hair, o);
      lock(ctx, 100, 52, 9, 0);
      lock(ctx, 91, 54, 8.4, -0.42);
      lock(ctx, 109, 54, 8.4, 0.42);
      lock(ctx, 84, 60, 8, -0.78);
      lock(ctx, 116, 60, 8, 0.78);
      lock(ctx, 78, 68, 7.6, -1.08);
      lock(ctx, 122, 68, 7.6, 1.08);
      lock(ctx, 74, 78, 7, -1.3);
      lock(ctx, 126, 78, 7, 1.3);
      lock(ctx, 96, 46, 8.6, -0.2);
      lock(ctx, 104, 46, 8.6, 0.2);
    }
  }
};

const FEMALE_HAIR = {
  longbraids: {
    front(ctx) {
      const o = { top: 50, side: 86, hair: 62 };
      cap(ctx, C.hair, o);
      parted(ctx, o, 0, 1);
      braid(ctx, 70, 88, 62, 254, 7.4);
      braid(ctx, 130, 88, 138, 254, 7.4);
    }
  },
  bobbraids: {
    front(ctx) {
      const o = { top: 50, side: 86, hair: 62 };
      cap(ctx, C.hair, o);
      parted(ctx, o, 0, 1);
      braid(ctx, 70, 88, 68, 166, 7.4);
      braid(ctx, 130, 88, 132, 166, 7.4);
    }
  },
  boxbraids: {
    front(ctx) {
      const o = { top: 50, side: 86, hair: 62 };
      cap(ctx, C.hair, o);
      parted(ctx, o, 4, 5);
      hanging(ctx, [
        [68, 92, 56, 214, 5],
        [73, 96, 64, 238, 5.2],
        [80, 98, 76, 206, 5],
        [89, 96, 88, 190, 4.8],
        [111, 96, 112, 190, 4.8],
        [120, 98, 124, 206, 5],
        [127, 96, 136, 238, 5.2],
        [132, 92, 144, 214, 5]
      ]);
    }
  },
  cornrows: {
    front(ctx) {
      const o = { top: 50, side: 86, hair: 62 };
      cap(ctx, C.hairMid, o);
      cornrows(ctx, o, 6, 0);
    }
  },
  sidecornrows: {
    front(ctx) {
      const o = { top: 50, side: 86, hair: 62 };
      cap(ctx, C.hairMid, o);
      cornrows(ctx, o, 6, 0.8);
    }
  },
  longlocks: {
    front(ctx) {
      const o = { top: 50, side: 84, hair: 62 };
      cap(ctx, C.hair, o);
      hanging(ctx, [
        [70, 84, 58, 232, 5.4],
        [76, 74, 66, 258, 5.6],
        [82, 68, 78, 210, 5.2],
        [118, 68, 122, 210, 5.2],
        [124, 74, 134, 258, 5.6],
        [130, 84, 142, 232, 5.4]
      ]);
    }
  },
  shortlocks: {
    front(ctx) {
      const o = { top: 50, side: 84, hair: 62 };
      cap(ctx, C.hair, o);
      hanging(ctx, [
        [70, 86, 66, 158, 5.2],
        [78, 78, 74, 172, 5.2],
        [86, 74, 84, 150, 4.8],
        [114, 74, 116, 150, 4.8],
        [122, 78, 126, 172, 5.2],
        [130, 86, 134, 158, 5.2]
      ]);
    }
  },
  twists: {
    front(ctx) {
      const o = { top: 49, side: 84, hair: 62 };
      cap(ctx, C.hair, o);
      parted(ctx, o, 0, 3);
      hanging(ctx, [
        [70, 92, 64, 168, 4.4],
        [78, 86, 74, 184, 4.6],
        [86, 82, 84, 162, 4.2],
        [114, 82, 116, 162, 4.2],
        [122, 86, 126, 184, 4.6],
        [130, 92, 136, 168, 4.4]
      ]);
    }
  },
  afro: {
    back(ctx) {
      afroMass(ctx, 60, 46, 40);
    },
    front(ctx) {
      const o = { top: 36, side: 70, hair: 62, bulge: 5 };
      cap(ctx, C.hair, o);
      hairlineEdge(ctx, { side: 70, hair: 62 });
    }
  },
  puffs: {
    front(ctx) {
      const o = { top: 50, side: 86, hair: 62 };
      cap(ctx, C.hair, o);
      parted(ctx, o, 0, 1);
      for (const sx of [-1, 1]) {
        const x = 100 + sx * 19;
        disc(ctx, x, 42, 13.5, C.hair);
        ctx.beginPath();
        ctx.arc(x, 42, 9, 1.12 * Math.PI, 1.88 * Math.PI);
        ctx.strokeStyle = C.hairHi;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = 0.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
        curve(ctx, [x - 8, 52, x, 56, x + 8, 52], C.hairLine, 3.2);
      }
    }
  },
  ponytail: {
    front(ctx) {
      const o = { top: 50, side: 84, hair: 60 };
      cap(ctx, C.hair, o);
      // the tail: gathered at the crown, falling down one side
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(104, 51);
      ctx.quadraticCurveTo(136, 58, 132, 116);
      ctx.quadraticCurveTo(130, 164, 137, 216);
      ctx.strokeStyle = C.hair;
      ctx.lineWidth = 11;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(106, 54);
      ctx.quadraticCurveTo(134, 60, 131, 116);
      ctx.strokeStyle = C.hairHi;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.55;
      ctx.stroke();
      ctx.globalAlpha = 1;
      // the band
      curve(ctx, [120, 56, 127, 60, 132, 68], C.hairLine, 4);
      ctx.restore();
      hairlineEdge(ctx, { side: 84, hair: 60 });
    }
  },
  undercut: {
    front(ctx) {
      const o = { top: 50, side: 84, hair: 60 };
      cap(ctx, C.hair, o);
      // The shaved side: the skin shows through a short fade, darkest at the
      // crown and gone by the ear.
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(100, 84, 28.6, 34.6, 0, 0, Math.PI * 2);
      ctx.clip();
      const g = ctx.createLinearGradient(0, 50, 0, 94);
      g.addColorStop(0, 'rgba(27, 22, 38, 0.96)');
      g.addColorStop(0.5, 'rgba(27, 22, 38, 0.42)');
      g.addColorStop(1, C.skin);
      ctx.fillStyle = g;
      ctx.fillRect(70, 48, 12.5, 48);
      ctx.restore();
      // The long top swept across and falling down one side.
      ctx.beginPath();
      ctx.moveTo(98, 50);
      ctx.quadraticCurveTo(126, 52, 128, 96);
      ctx.quadraticCurveTo(128, 150, 122, 196);
      ctx.quadraticCurveTo(114, 204, 104, 192);
      ctx.quadraticCurveTo(118, 140, 110, 92);
      ctx.quadraticCurveTo(108, 70, 98, 62);
      ctx.closePath();
      ctx.fillStyle = C.hair;
      ctx.fill();
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(114 + i * 3.4, 78);
        ctx.quadraticCurveTo(120 + i * 1.8, 130, 116 - i * 3, 184);
        ctx.strokeStyle = C.hairHi;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.45;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // The parting where the long side leaves the shaved one.
      curve(ctx, [100, 52, 108, 66, 110, 90], C.skin, 1.4, 0.7);
      hairlineEdge(ctx, { side: 84, hair: 60 });
    }
  },
  sleekbob: {
    front(ctx) {
      const o = { top: 49, side: 90, hair: 58 };
      cap(ctx, C.hair, o);
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(100 + sx * 18, 70);
        ctx.quadraticCurveTo(100 + sx * 35, 110, 100 + sx * 27, 156);
        ctx.quadraticCurveTo(100 + sx * 20, 164, 100 + sx * 13, 152);
        ctx.quadraticCurveTo(100 + sx * 22, 112, 100 + sx * 12, 78);
        ctx.closePath();
        ctx.fillStyle = C.hair;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(100 + sx * 21, 86);
        ctx.quadraticCurveTo(100 + sx * 29, 120, 100 + sx * 24, 152);
        ctx.strokeStyle = C.hairHi;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // the side part
      curve(ctx, [86, 59, 92, 54, 99, 56], C.skin, 1.6);
    }
  },
  bantuknots: {
    front(ctx) {
      const o = { top: 50, side: 86, hair: 62 };
      cap(ctx, C.hair, o);
      parted(ctx, o, 0, 3);
      for (const sx of [-1, 1]) {
        const x = 100 + sx * 16;
        disc(ctx, x, 40, 10, C.hair);
        ctx.beginPath();
        ctx.arc(x, 40, 6.2, 0.18 * Math.PI, 1.6 * Math.PI);
        ctx.strokeStyle = C.hairHi;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
        curve(ctx, [x - 7, 49, x, 53, x + 7, 49], C.hairLine, 3.2);
      }
    }
  }
};

// ---- the whole figure -----------------------------------------------------

function drawFigure(ctx, gender, look) {
  const set = gender === 'f' ? FEMALE_HAIR : MALE_HAIR;
  const style = set[look.hair] ?? (gender === 'f' ? FEMALE_HAIR.longbraids : MALE_HAIR.buzz);

  // The look owns the palette, the face shape and the outfit for as long as
  // the figure is being painted.
  OUT = OUTFITS.find((o) => o.id === look.outfit) ?? OUTFITS[0];
  SHAPE = FACE[look.face] ? look.face : 'oval';
  C = paletteFor(look);

  const shape = FACE[SHAPE];
  const ear = look.ear ?? 'normal';
  const earDx = shape.ear + (ear === 'close' ? -2.8 : ear === 'out' ? 2.4 : 0);
  const tilt = ear === 'out' ? 0.28 : 0;

  oval(ctx, 100, 392, 60, 7, 'rgba(0,0,0,0.42)');

  if (style.back) style.back(ctx);

  drawShoes(ctx);
  drawPants(ctx);
  // The arms first, from the shoulder down; the top goes over them and the
  // sleeves cover as much of them as the outfit has sleeves.
  drawArms(ctx);
  drawTop(ctx);
  if (OUT.sleeve !== 'none') drawSleeves(ctx);
  drawNeck(ctx);
  drawEars(ctx, earDx, tilt);
  drawHead(ctx, SHAPE);
  drawEye(ctx, 100 - 13, -1, look.eye, colorOf(look.eyeColor), gender);
  drawEye(ctx, 100 + 13, 1, look.eye, colorOf(look.eyeColor), gender);
  drawBrow(ctx, 100 - 13, -1, look.brow);
  drawBrow(ctx, 100 + 13, 1, look.brow);
  drawNose(ctx, look.nose);
  drawLips(ctx, look.lips);

  style.front(ctx);
  drawHat(ctx, look.hat);
  drawGlasses(ctx, look.glasses);
  drawChain(ctx, look.chain);
  drawEarrings(ctx, look.earring, earDx, tilt);
  drawPiercings(ctx, look.piercing);

  // The palette goes back to the base one, so nothing painted outside a figure
  // can carry a look with it.
  C = BASE;
  OUT = OUTFITS[0];
  SHAPE = 'oval';
}

function colorOf(id) {
  switch (id) {
    case 'black': return '#16131c';
    case 'hazel': return '#8f6a3c';
    case 'amber': return '#a5762c';
    case 'green': return '#3f7a52';
    case 'blue': return '#3f6fa8';
    case 'grey': return '#8a8f99';
    default: return '#5c3a22';
  }
}

// ---- crops and textures ---------------------------------------------------

// The parts of the stage the game shows: the whole figure, the dashboard's
// portrait, and the window each category's thumbnails are drawn through.
export const CROPS = {
  full: { x: 0, y: 0, w: 200, h: 400 },
  bust: { x: 22, y: 26, w: 156, h: 158 },
  hair: { x: 26, y: 20, w: 148, h: 218 },
  face: { x: 56, y: 54, w: 88, h: 84 },
  ears: { x: 44, y: 60, w: 112, h: 88 },
  outfit: { x: 30, y: 116, w: 140, h: 140 }
};

export function paint(ctx, gender, look, cropKey, w, h, bg) {
  ctx.clearRect(0, 0, w, h);
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }
  const crop = CROPS[cropKey] ?? CROPS.full;
  const k = Math.min(w / crop.w, h / crop.h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(k, k);
  ctx.translate(-(crop.x + crop.w / 2), -(crop.y + crop.h / 2));
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawFigure(ctx, gender, look);
  ctx.restore();
}

/// A canvas texture that can be repainted in place: the creator's preview, the
/// dashboard's portrait and every thumbnail are one of these.
///
/// A scene is started again each time it is visited, so the texture it made last
/// time may still be there; the old one is dropped first, since a manager will
/// not hand back a second texture under a name it already holds.
export function createPortrait(scene, key, w, h) {
  if (scene.textures.exists(key)) scene.textures.remove(key);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = scene.textures.addCanvas(key, canvas);
  return {
    key,
    ctx,
    show(gender, look, crop = 'full') {
      paint(ctx, gender, look, crop, w, h);
      tex.refresh();
    },
    refresh() {
      tex.refresh();
    }
  };
}