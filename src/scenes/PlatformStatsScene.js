// The music platforms' stats: one card for every platform the music goes out
// on, each dressed in its own name, its own emblem and the look of the
// platform itself — its colour and its brand drawn into the card — with the
// plays it has pulled and what it is doing, and every card opening the
// platform's own app. The social platforms keep to their own tab.

import { PAL } from '../game/palette.js';
import { PLATFORMS } from '../game/data.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label, shift } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { waveBars } from '../ui/appkit.js';
import { beginLoad, createEmptyState, createHoverLayer, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';

const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT'];

// The ink each band prints its name and emblem in: dark on the light bands
// (Spotify's green, Audiomack's amber) and white on the dark ones.
const BAND_INK = {
  spotify: '#08130c',
  applemusic: '#ffffff',
  deezer: '#ffffff',
  audiomack: '#1a0e00',
  soundcloud: '#ffffff',
  bandcamp: '#ffffff',
  youtube: '#ffffff'
};

// The three big apps have screens of their own; the rest of the set share
// one room that every platform dresses in its own identity and its own
// figures.
const APP_ROOMS = {
  spotify: 'AppStreamly',
  youtube: 'AppVibetube',
  soundcloud: 'AppCloudview',
  applemusic: 'AppAppleMusic',
  deezer: 'AppDeezer',
  audiomack: 'AppAudiomack',
  bandcamp: 'AppBandcamp'
};

function hexOf(color) {
  return `#${color.toString(16).padStart(6, '0')}`;
}

function bandInk(platform) {
  const known = BAND_INK[platform.id];
  if (known) return known;
  const c = platform.color;
  const r = (c >> 16) & 0xff;
  const g = (c >> 8) & 0xff;
  const b = c & 0xff;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#0b0b0d' : '#ffffff';
}

/// The platform's own brand drawn into its band, sized to its half-height
/// `s`: Spotify's disc of sound waves, Apple Music's beamed note, YouTube's
/// play tile, SoundCloud's cloud, Audiomack's headphones, Deezer's
/// equalizer and Bandcamp's record.
function drawBrand(g, id, cx, cy, s, ink, base) {
  if (id === 'spotify') {
    g.fillStyle(ink, 1);
    g.fillCircle(cx, cy, s * 0.94);
    g.lineStyle(Math.max(2, s * 0.16), base, 1);
    for (let i = 0; i < 3; i += 1) {
      g.beginPath();
      g.arc(cx - s * 0.2, cy + s * (0.36 - i * 0.03), s * (0.42 + i * 0.27), -Math.PI * 0.8, -Math.PI * 0.2, false);
      g.strokePath();
    }
    return;
  }
  if (id === 'applemusic') {
    g.fillStyle(ink, 1);
    const rH = s * 0.24;
    const sw = rH * 0.36;
    const h1x = cx - s * 0.46;
    const h1y = cy + s * 0.46;
    const h2x = cx + s * 0.44;
    const h2y = cy + s * 0.24;
    const s1x = h1x + rH * 0.66;
    const s2x = h2x + rH * 0.66;
    const s1Top = cy - s * 0.66;
    const s2Top = cy - s * 0.9;
    g.fillCircle(h1x, h1y, rH);
    g.fillCircle(h2x, h2y, rH);
    g.fillRect(s1x, s1Top, sw, h1y - s1Top);
    g.fillRect(s2x, s2Top, sw, h2y - s2Top);
    const beamH = s * 0.24;
    g.beginPath();
    g.moveTo(s1x, s1Top);
    g.lineTo(s2x + sw, s2Top);
    g.lineTo(s2x + sw, s2Top + beamH);
    g.lineTo(s1x, s1Top + beamH);
    g.closePath();
    g.fillPath();
    return;
  }
  if (id === 'youtube') {
    const w = s * 1.9;
    const h = s * 1.34;
    g.fillStyle(ink, 1);
    g.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, s * 0.42);
    g.fillStyle(base, 1);
    g.fillTriangle(cx - s * 0.26, cy - s * 0.4, cx - s * 0.26, cy + s * 0.4, cx + s * 0.44, cy);
    return;
  }
  if (id === 'soundcloud') {
    g.fillStyle(ink, 1);
    g.fillCircle(cx - s * 0.4, cy + s * 0.14, s * 0.4);
    g.fillCircle(cx - s * 0.02, cy - s * 0.08, s * 0.56);
    g.fillCircle(cx + s * 0.36, cy + s * 0.24, s * 0.34);
    g.fillRoundedRect(cx - s * 0.78, cy + s * 0.14, s * 1.5, s * 0.5, s * 0.25);
    return;
  }
  if (id === 'audiomack') {
    g.lineStyle(Math.max(2.2, s * 0.22), ink, 1);
    g.beginPath();
    g.arc(cx, cy + s * 0.12, s * 0.62, Math.PI, Math.PI * 2, false);
    g.strokePath();
    g.fillStyle(ink, 1);
    g.fillRoundedRect(cx - s * 0.9, cy - s * 0.04, s * 0.44, s * 0.8, s * 0.2);
    g.fillRoundedRect(cx + s * 0.46, cy - s * 0.04, s * 0.44, s * 0.8, s * 0.2);
    return;
  }
  if (id === 'deezer') {
    const heights = [0.52, 1.06, 0.72, 1.32, 0.9, 0.5];
    const bw = s * 0.22;
    const pitch = s * 0.36;
    const total = (heights.length - 1) * pitch + bw;
    const left = cx - total / 2;
    const bottom = cy + s * 0.68;
    g.fillStyle(ink, 1);
    heights.forEach((k, i) => {
      const h = s * k;
      g.fillRoundedRect(left + i * pitch, bottom - h, bw, h, bw / 2);
    });
    return;
  }
  if (id === 'bandcamp') {
    const d = s * 0.8;
    g.fillStyle(ink, 1);
    g.fillCircle(cx, cy, d);
    g.lineStyle(Math.max(1.4, s * 0.07), base, 0.9);
    g.strokeCircle(cx, cy, d * 0.72);
    g.strokeCircle(cx, cy, d * 0.46);
    g.fillStyle(base, 1);
    g.fillCircle(cx, cy, d * 0.2);
    g.fillStyle(ink, 1);
    g.fillCircle(cx, cy, d * 0.09);
    g.lineStyle(Math.max(1.2, s * 0.08), ink, 0.85);
    g.beginPath();
    g.arc(cx, cy, d * 0.86, -Math.PI * 0.72, -Math.PI * 0.42, false);
    g.strokePath();
  }
}

export class PlatformStatsScene extends BaseScene {
  constructor() {
    super('PlatformStats');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    // The music platforms are the ones with their own plays and their own
    // app; the social ones keep to the social tab.
    this.platforms = PLATFORMS.filter((p) => p.kind !== 'social');

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'آمار پلتفرم‌ها', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, '', 10, PAL.inkDim).setOrigin(1, 0.5);
    this.sub.full = 'هر پلتفرم کارت خودش رو داره؛ بزن و برو تو برنامه‌ش.';

    // The page: one scrollable column with a card for every platform, each
    // in its own glass and its own brand.
    this.content = this.add.container(0, 0);
    this.cards = this.platforms.map((platform) => this.makeCard(platform));
    this.cards.forEach((card) => {
      this.content.add([
        card.gfx,
        card.chevron,
        card.emblem,
        card.name,
        card.big,
        card.unit,
        card.state,
        card.line1,
        card.line2,
        card.enter,
        card.foot,
        card.zone
      ]);
    });

    this.empty = createEmptyState(this, { icon: 'activity', color: PAL.glassEdge });
    this.empty.set('پلتفرمی برای نمایش نیست.', 'به‌زودی پلتفرم‌های تازه اضافه می‌شن.');

    this.hover = createHoverLayer(this);
    this.cards.forEach((card) => {
      this.hover.attach(
        card.zone,
        () => (card.rect ? { ...card.rect, top: card.rect.top + this.content.y } : null),
        () => card.platform?.color ?? PAL.violetHi
      );
    });

    this.scrollPage = new ScrollPage(this, {
      key: () => 'PlatformStats',
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'cards',
      rowH: 176,
      ms: 420,
      reveal: () => fadeIn(this, [this.content], { duration: 320 })
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    KEYS.forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => {
        if (!this.tapOk()) return;
        const card = this.cards[i];
        if (card?.platform) this.openApp(card.platform.id);
      });
    });

    // The cards are read before the page is first laid out, so they are
    // already measured when the layout places them.
    this.refresh();
    this.applyView(this.scale.gameSize);
  }

  makeCard(platform) {
    const card = {
      platform,
      gfx: this.add.graphics(),
      chevron: this.add.image(0, 0, 'icon-chevron-left').setDisplaySize(12, 12),
      emblem: this.add.image(0, 0, `icon-${platform.icon}`).setDisplaySize(16, 16),
      name: label(this, 0, 0, platform.name, 18, PAL.ink, '800').setOrigin(1, 0.5),
      big: label(this, 0, 0, '۰', 25, PAL.ink, '800').setOrigin(1, 0.5),
      unit: label(this, 0, 0, platform.unitName, 10.5, PAL.inkDim, '600').setOrigin(1, 0.5),
      state: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0, 0.5),
      line1: label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5),
      line2: label(this, 0, 0, '', 10, PAL.inkFaint, '600').setOrigin(1, 0.5),
      enter: label(this, 0, 0, 'ورود به برنامه', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5),
      foot: label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
      rect: null
    };
    card.name.full = platform.name;
    card.big.full = '';
    card.line1.full = '';
    card.line2.full = '';
    card.foot.full = '';
    card.zone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
    card.zone.on('pointerup', () => {
      if (this.tapOk() && card.platform) this.openApp(card.platform.id);
    });
    return card;
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Stats');
  }

  openApp(id) {
    if (this.leaving || !id) return;
    const room = APP_ROOMS[id] ?? 'AppRoom';
    this.leaving = true;
    feel('pick');
    click(0.8);
    if (room === 'AppRoom') this.scene.start('AppRoom', { id });
    else this.scene.start(room);
  }

  /// What a platform has pulled in the last seven days, summed from the day
  /// book the platforms write their own plays and earnings into.
  weekUnits(id) {
    let units = 0;
    for (const entry of game.ledger ?? []) {
      const age = game.day - (Number(entry.day) || 0);
      if (age < 0 || age >= 7) continue;
      units += Number(entry.byPlatform?.[id]?.units) || 0;
    }
    return units;
  }

  refresh() {
    this.hud.refresh();
    this.empty.setVisible(this.platforms.length === 0);
    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const { width } = view;
    const w = c.right - c.left;
    const cx = (c.left + c.right) / 2;
    const narrow = width < 340;
    const short = view.height < 640;
    const cardH = short ? 166 : 182;
    const gap = 10;

    this.width = width;
    this.backdrop.layout(width, view.height);
    this.hud.layout(width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(narrow ? 15 : 17);
    this.sub.setFontSize(narrow ? 8.5 : 10);
    fitLine(this.sub, this.sub.full ?? this.sub.text, w);

    const top = c.top + 46;
    const bottom = c.top + c.height - 8;
    const avail = Math.max(80, bottom - top);
    this.empty.place(cx, (top + bottom) / 2, w - 40);

    let y = 0;
    this.cards.forEach((card) => {
      this.layoutCard(card, c.left, y, w, cardH, narrow, short);
      y += cardH + gap;
    });
    const total = Math.max(0, y - gap);

    this.hover.clear();
    if (this.skeleton) {
      this.skeleton.place({ left: c.left, right: c.right, top, bottom }, { kind: 'cards', rowH: cardH });
    }
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;
    this.scrollPage.configure({
      top: this.contentTop,
      bottom,
      contentHeight: total,
      active: true
    });
    this.content.y = this.contentTop - this.scrollPage.core.offset;
  }

  layoutCard(card, left, y, w, cardH, narrow, short) {
    const platform = card.platform;
    const id = platform.id;
    const color = platform.color;
    const inkHex = bandInk(platform);
    const ink = Number.parseInt(inkHex.replace('#', ''), 16);
    const right = left + w;
    const stats = game.statsFor(id);
    const joined = game.isJoined(id);
    const monetized = game.isMonetized(id);
    const week = this.weekUnits(id);
    const bright = hexOf(shift(color, 0.16));

    card.rect = { left, top: y, width: w, height: cardH, radius: 20 };

    // ---- the card: a sheet of glass edged in the platform's own colour.
    const g = card.gfx;
    g.clear();
    glass(g, left, y, w, cardH, 20, {
      tint: PAL.glass,
      alpha: 0.86,
      edge: color,
      edgeAlpha: joined ? 0.62 : 0.3,
      glow: color,
      glowAlpha: joined ? 0.16 : 0.08
    });

    // ---- the band: the platform's own colour, its brand drawn into it.
    const bandH = short ? 54 : 62;
    const bandLeft = left + 8;
    const bandTop = y + 8;
    const bandW = w - 16;
    const bandMid = bandTop + bandH / 2;
    const deep = shift(color, -0.34);

    g.fillStyle(deep, 1);
    g.fillRoundedRect(bandLeft, bandTop, bandW, bandH, 15);
    g.fillStyle(color, 0.92);
    g.fillRoundedRect(bandLeft + 1, bandTop + 1, bandW - 2, bandH - 2, 14);
    g.fillStyle(shift(color, 0.3), 0.3);
    g.fillRoundedRect(bandLeft + 1, bandTop + 1, bandW - 2, bandH * 0.52, 14);
    g.fillStyle(0xffffff, 0.08);
    g.fillRoundedRect(bandLeft + 1, bandTop + 1, bandW - 2, Math.max(2, bandH * 0.16), 13);

    // SoundCloud signs its band with its own waveform.
    if (id === 'soundcloud') {
      waveBars(g, bandLeft + bandW * 0.46, bandTop + bandH * 0.24, bandW * 0.5, bandH * 0.52, 4.2, 1, ink, 0.22);
    }

    const gly = short ? 15 : 17;
    const glyphX = bandLeft + 12 + gly + 4;
    drawBrand(g, id, glyphX, bandMid, gly, ink, color);

    // The emblem in its own ring at the band's foot, and the name beside it.
    const chipX = bandLeft + bandW - 26;
    g.fillStyle(ink, 0.16);
    g.fillCircle(chipX, bandMid, 14);
    g.lineStyle(1, ink, 0.45);
    g.strokeCircle(chipX, bandMid, 14);
    card.emblem.setPosition(chipX, bandMid).setDisplaySize(16, 16).setTint(ink);

    card.name.setColor(inkHex);
    card.name.setPosition(bandLeft + bandW - 48, bandMid);
    card.name.setFontSize(short ? 16 : narrow ? 16 : 18);
    fitLine(card.name, platform.name, Math.max(44, bandLeft + bandW - 48 - (glyphX + gly + 8)));

    // ---- the platform's own figure: its plays in its own unit.
    const bigY = y + 8 + bandH + (short ? 26 : 28);
    card.big.full = faShort(stats.units);
    card.big.setText(card.big.full);
    card.big.setFontSize(short ? 21 : narrow ? 24 : 26);
    card.big.setColor(bright);
    card.big.setPosition(right - 16, bigY);

    card.unit.setPosition(right - 16 - card.big.width - 8, bigY + 2);
    card.unit.setFontSize(short ? 9.5 : narrow ? 10 : 10.5);

    // The account and earning state sits on the other side of the figure.
    let stateText = '';
    let stateColor = PAL.inkFaint;
    if (!joined) {
      stateText = 'حسابی نداری';
    } else if (monetized) {
      stateText = 'درآمدزایی روشن';
      stateColor = '#4fdc8b';
    } else if (game.canMonetize(id)) {
      stateText = 'شرط‌های درآمدزایی آماده';
      stateColor = '#ffc94a';
    } else {
      stateText = 'درآمدزایی خاموش';
      stateColor = '#ff9a4d';
    }
    card.state.setText(stateText);
    card.state.setColor(stateColor);
    card.state.setFontSize(narrow ? 8.5 : 9.5);
    card.state.setPosition(left + 16, bigY + (short ? 4 : 6));
    const unitLeft = card.unit.x - card.unit.width;
    fitLine(card.state, stateText, Math.max(40, unitLeft - 10 - (left + 16)));

    // ---- what the platform did this week and what it has brought in.
    const line1Y = bigY + (short ? 25 : 27);
    card.line1.full = `این هفته ${faShort(week)} ${platform.unitName} · درآمد ${faShort(stats.earnings)}`;
    card.line1.setText(card.line1.full);
    card.line1.setFontSize(short ? 9 : narrow ? 9.5 : 10);
    card.line1.setPosition(right - 16, line1Y);
    fitLine(card.line1, card.line1.full, w - 32);

    // ---- the audience figures the platform itself keeps.
    const metrics = platform.metrics ?? ['streams', 'followers', 'earnings'];
    const parts = [];
    if (metrics.includes('listeners')) parts.push(`شنونده ماهانه ${faShort(stats.listeners)}`);
    if (metrics.includes('followers')) parts.push(`دنبال‌کننده ${faShort(stats.followers)}`);
    parts.push(`در انتظار تسویه ${faShort(stats.pending)}`);
    const line2Y = line1Y + (short ? 18 : 19);
    card.line2.full = parts.join(' · ');
    card.line2.setText(card.line2.full);
    card.line2.setFontSize(short ? 9 : narrow ? 9.5 : 10);
    card.line2.setPosition(right - 16, line2Y);
    fitLine(card.line2, card.line2.full, w - 32);

    // ---- the foot of the card: the way into the app, and how it pays out.
    const footY = y + cardH - (short ? 15 : 17);
    card.chevron.setPosition(left + 20, footY).setDisplaySize(12, 12).setTint(joined ? color : PAL.inkFaint);
    card.enter.setColor(joined ? bright : PAL.inkDim);
    card.enter.setFontSize(narrow ? 8.8 : 9.5);
    card.enter.setPosition(left + 30, footY);

    card.foot.full = `${platform.modelName} · تسویه هر ${fa(platform.payout?.days ?? 7)} روز`;
    card.foot.setText(card.foot.full);
    card.foot.setFontSize(narrow ? 8.5 : 9.5);
    card.foot.setPosition(right - 16, footY);
    const enterEdge = left + 30 + card.enter.width + 10;
    fitLine(card.foot, card.foot.full, Math.max(40, right - 16 - enterEdge));

    fitZone(card.zone, left + w / 2, y + cardH / 2, w, cardH);
  }
}
