// The game owns its art direction: a pure black room, quiet near-black
// surfaces with hairline rims, white type, and a single white-lilac accent
// used so sparingly it reads as light rather than colour. Mint and coral
// report gains and losses; amber is kept for money and quality, and nothing
// else. Colour is the exception on these screens — that is the point.
//
// The names below are the contract every screen is written against, so the
// look can be re-cut here and nowhere else.

export const PAL = {
  // The room: black, with the faintest neutral light living in it.
  bg: 0x030304,
  bgDeep: 0x000000,
  bgGlow: 0x1c1c22,
  bgWash: 0x15151a,

  // The flat surfaces a screen paints itself, and the tones the shared panel
  // helper builds its sheets from.
  panel: 0x0b0b0d,
  panelAlt: 0x141418,
  panelDeep: 0x070708,
  stroke: 0x232329,

  // Sheets: a near-black panel, a white highlight along its top, a neutral
  // hairline rim.
  glass: 0x0f0f12,
  glassLo: 0x09090b,
  glassHi: 0xffffff,
  glassEdge: 0x83838c,
  glassGlow: 0x24242c,
  face: 0xffffff,

  // Type.
  ink: '#f4f4f6',
  inkDim: '#9a9aa4',
  inkFaint: '#7d7d88',

  // Accents. White is the action colour; mint and coral report gains and
  // losses; amber is kept for money and quality, and nothing else. The violet
  // keys survive from the old theme as a whisper of lilac light — used in
  // dots, hairlines and glows, never as a fill.
  gold: 0xffc94a,
  goldInk: '#1a1206',
  magenta: 0xff5c9a,
  violet: 0xe4dff2,
  violetDeep: 0xf2f0f8,
  violetHi: 0xffffff,
  cyan: 0x8fc9ff,
  sky: 0x8fc9ff,
  mint: 0x54e8b0,
  green: 0x54e8b0,
  red: 0xff6e83,
  orange: 0xffa25c
};

// The same accents as text colours, so a label never has to build a hex
// string by hand.
export const HEX = {
  violet: '#d9d4e8',
  violetDeep: '#f2f0f8',
  mint: '#54e8b0',
  coral: '#ff6e83',
  sky: '#8fc9ff',
  amber: '#ffc94a',
  ink: PAL.ink,
  dim: PAL.inkDim,
  faint: PAL.inkFaint
};

// The type, radius and spacing scales the shared interface is built on, so
// every screen sits on the same rhythm.
export const TYPE = { hero: 30, title: 21, heading: 17, body: 13, label: 11, caption: 9.5 };
export const RADIUS = { sm: 12, md: 16, lg: 22, xl: 28, pill: 999 };
export const SPACE = { xs: 4, sm: 6, md: 8, lg: 12, xl: 16, xxl: 22 };

export const STYLES = {
  // The one loud thing on a screen: a solid white action.
  primary: { fill: 0xffffff, fillAlpha: 1, stroke: 0, label: '#0a0a0c', glass: false },
  // A second action that reports a gain.
  accent: { fill: PAL.mint, fillAlpha: 1, stroke: 0, label: '#04291a', glass: false },
  // Everything else: a near-black sheet with a hairline rim.
  ghost: { fill: PAL.glass, fillAlpha: 0.6, stroke: PAL.glassEdge, label: PAL.ink, glass: true },
  card: { fill: PAL.glass, fillAlpha: 0.74, stroke: PAL.glassEdge, label: PAL.ink, glass: true },
  deep: { fill: PAL.glassLo, fillAlpha: 0.85, stroke: PAL.stroke, label: PAL.ink, glass: true },
  blank: { fill: 0x000000, fillAlpha: 0, stroke: 0, label: PAL.ink, glass: false }
};
