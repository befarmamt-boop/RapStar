// Making a track, step one: the track's own identity — its name, the cover
// the player uploads, whether it is explicit, and the genre and mood it is
// made in. The genre and the mood sit side by side, and saving the setup
// opens the next stage; the name the player gives it here is the name every
// screen shows it by.

import { PAL } from '../game/palette.js';
import { GENRES, genreById } from '../game/data.js';
import { MOODS } from '../game/engine/production.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { createNameField } from '../ui/nameField.js';
import { createCoverField } from '../ui/coverField.js';
import { Toggle } from '../ui/Toggle.js';
import { glass, well } from '../ui/glass.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';

const GENRE_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT'];
const MOOD_KEYS = ['Q', 'W', 'E', 'R', 'T'];
const COVER = 96;
const TITLE_MAX = 18;
const FIELD_H = 46;

function roundedSquare(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export class TrackSetupScene extends BaseScene {
  constructor() {
    super('TrackSetup');
  }

  create() {
    if (!game.draft) game.newDraft();
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.hint = null;
    this.hintTimer = null;
    this.coverHot = false;

    const draft = game.draft;
    this.pick = {
      genre: genreById(draft.genre) ? draft.genre : genreById(game.genre) ? game.genre : 'rap',
      moodId: MOODS.some((m) => m.id === draft.moodId) ? draft.moodId : null
    };
    this.explicit = Boolean(draft.explicit);
    this.coverArt = typeof draft.coverArt === 'string' ? draft.coverArt : null;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });
    this.saveBtn = this.saveButton();

    this.heading = label(this, 0, 0, 'هویت ترک', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'اسم، کاور، ژانر و حال‌وهوا', 10.5, PAL.inkDim).setOrigin(1, 0.5);

    this.enterAt = -1e9;
    this.field = createNameField({
      placeholder: 'نام آهنگ',
      maxLength: TITLE_MAX,
      onEnter: () => {
        this.enterAt = performance.now();
        this.nextPress();
      }
    });
    this.field.value = typeof draft.title === 'string' ? draft.title : '';
    this.titleCaption = label(this, 0, 0, 'نام آهنگ', 10.5, PAL.inkDim, '600').setOrigin(1, 0.5);

    this.explicitLabel = label(
      this,
      0,
      0,
      'محتوای صریح (Explicit)',
      10.5,
      PAL.inkDim,
      '600'
    ).setOrigin(1, 0.5);
    this.explicitToggle = new Toggle(this, {
      value: this.explicit,
      onChange: (value) => {
        if (this.leaving) return;
        this.explicit = Boolean(value);
      }
    });

    // The cover: the player's own picture, or an empty square waiting for
    // one. The file picker is a real input laid over the square.
    this.coverGfx = this.add.graphics();
    this.makeCoverTexture();
    this.coverPhoto = this.add.image(0, 0, 'setup-cover');
    this.coverRim = this.add.graphics();
    this.coverIcon = this.add.image(0, 0, 'icon-upload').setDisplaySize(20, 20).setAlpha(0.6);
    this.coverCaption = label(this, 0, 0, 'کاور', 10.5, PAL.inkDim, '600').setOrigin(0.5);
    this.coverField = createCoverField({
      onChange: (dataUrl) => this.pickCover(dataUrl),
      onHover: (hot) => {
        if (this.coverHot === hot) return;
        this.coverHot = hot;
        this.drawCover();
      }
    });
    this.loadCover(this.coverArt);

    // Genre and mood, side by side: genre on the right, mood on the left.
    this.genreTitle = label(this, 0, 0, 'ژانر', 11, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.moodTitle = label(this, 0, 0, 'حال‌وهوا', 11, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.genreChips = GENRES.map(
      (genre) =>
        new Button(this, {
          text: genre.tag,
          style: 'ghost',
          size: 9.5,
          height: 32,
          radius: 10,
          onPress: () => this.pickChip('genre', genre.id)
        })
    );
    this.moodChips = MOODS.map(
      (mood) =>
        new Button(this, {
          text: mood.name,
          style: 'ghost',
          size: 9.5,
          height: 32,
          radius: 10,
          onPress: () => this.pickChip('moodId', mood.id)
        })
    );

    this.next = new Button(this, {
      text: 'ادامه · اعتبارها',
      style: 'primary',
      size: 15,
      height: 50,
      onPress: () => this.nextPress()
    });

    this.note = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);

    const typing = () => document.activeElement === this.field.el;
    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-K', () => {
      if (typing() || document.activeElement === this.coverField.el || this.leaving) return;
      this.savePress();
    });
    this.input.keyboard.on('keydown-ENTER', () => {
      // The title field answers Enter itself; the cover input's Enter opens
      // the file picker on a computer.
      if (typing()) return;
      if (document.activeElement === this.coverField.el) return;
      if (performance.now() - this.enterAt < 80) return;
      this.nextPress();
    });
    GENRE_KEYS.forEach((key, i) => {
      if (!GENRES[i]) return;
      this.input.keyboard.on(`keydown-${key}`, () => {
        if (typing() || this.leaving) return;
        this.pickChip('genre', GENRES[i].id, true);
      });
    });
    MOOD_KEYS.forEach((key, i) => {
      if (!MOODS[i]) return;
      this.input.keyboard.on(`keydown-${key}`, () => {
        if (typing() || this.leaving) return;
        this.pickChip('moodId', MOODS[i].id, true);
      });
    });
    this.input.keyboard.on('keydown-X', () => {
      if (typing() || this.leaving) return;
      this.explicitToggle.flip();
    });
    this.input.keyboard.on('keydown-C', () => {
      if (typing() || this.leaving) return;
      this.coverField.el.click();
    });

    this.events.once('shutdown', () => {
      this.field.destroy();
      this.coverField.destroy();
      this.coverCtx = null;
      this.coverTex = null;
      this.coverImage = null;
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    this.field.el.blur();
    this.dropHint();
    feel('tick');
    this.scene.start('Studio');
  }

  nextPress() {
    if (this.leaving) return;
    const title = this.field.value.trim();
    if (!title) {
      feel('deny');
      this.showHint('اسم آهنگ رو بنویس');
      this.field.focus();
      return;
    }
    if (!this.pick.moodId) {
      feel('deny');
      this.showHint('حال‌وهوا رو انتخاب کن');
      return;
    }

    this.field.el.blur();
    this.dropHint();
    game.setTrackSetup({
      title,
      coverArt: this.coverArt,
      explicit: this.explicit,
      genre: this.pick.genre,
      moodId: this.pick.moodId
    });
    feel('pick');
    click(0.9);
    this.leaving = true;
    // The credits menu comes next: songwriters, the producer and beat, and
    // any featured artist.
    this.scene.start('Credits');
  }

  /// Keeps the track in Songs as a draft: a name and whatever else was
  /// picked so far are enough, and the rest is chosen when it is opened
  /// again from the studio.
  savePress() {
    if (this.leaving) return;
    const title = this.field.value.trim();
    if (!title) {
      feel('deny');
      this.showHint('اسم آهنگ رو بنویس');
      this.field.focus();
      return;
    }
    this.field.el.blur();
    this.dropHint();
    game.setTrackSetup({
      title,
      coverArt: this.coverArt,
      explicit: this.explicit,
      genre: this.pick.genre,
      moodId: this.pick.moodId
    });
    this.saveTrack('setup');
  }

  pickChip(key, id, viaKey = false) {
    if (this.leaving) return;
    if (this.pick[key] === id) return;
    this.pick[key] = id;
    this.dropHint();
    feel('tick');
    if (viaKey) click(0.7);
    this.refresh();
  }

  pickCover(dataUrl) {
    if (this.leaving) return;
    if (!dataUrl) {
      feel('deny');
      this.showHint('این فایل عکس نبود');
      return;
    }
    this.coverArt = dataUrl;
    this.dropHint();
    feel('pick');
    click(0.9);
    this.loadCover(dataUrl);
    this.refresh();
  }

  showHint(text) {
    this.hint = text;
    this.refresh();
    this.hintTimer?.remove();
    this.hintTimer = this.time.delayedCall(2100, () => {
      this.hintTimer = null;
      this.hint = null;
      this.refresh();
    });
  }

  dropHint() {
    this.hintTimer?.remove();
    this.hintTimer = null;
    this.hint = null;
  }

  /// The cover texture is painted on a canvas so it can be rounded and
  /// replaced in place; nothing is drawn there until the player picks a file.
  makeCoverTexture() {
    if (this.textures.exists('setup-cover')) this.textures.remove('setup-cover');
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 360;
    this.coverCtx = canvas.getContext('2d');
    this.coverTex = this.textures.addCanvas('setup-cover', canvas);
    this.paintCover();
  }

  loadCover(dataUrl) {
    this.coverImage = null;
    this.paintCover();
    if (!dataUrl) return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (!this.coverCtx) return;
      this.coverImage = img;
      this.paintCover();
    };
    img.onerror = () => {
      if (!this.coverCtx || this.coverArt !== dataUrl) return;
      this.coverArt = null;
      this.refresh();
    };
    img.src = dataUrl;
  }

  paintCover() {
    const ctx = this.coverCtx;
    if (!ctx) return;
    const s = 360;
    ctx.clearRect(0, 0, s, s);
    const img = this.coverImage;
    if (img && img.naturalWidth) {
      ctx.save();
      roundedSquare(ctx, 0, 0, s, s, 34);
      ctx.clip();
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const side = Math.min(w, h);
      ctx.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, s, s);
      ctx.restore();
    }
    this.coverTex?.refresh();
  }

  drawCover() {
    const box = this.coverBox;
    if (!box || this.__dead) return;
    const { x, y, size } = box;
    const has = Boolean(this.coverArt);
    const hot = this.coverHot;
    const g = this.coverGfx;

    g.clear();
    glass(g, x, y, size, size, 20, {
      tint: PAL.glass,
      alpha: 0.6,
      edge: hot ? PAL.violetHi : PAL.glassEdge,
      edgeAlpha: hot ? 0.55 : 0.28,
      lift: false,
      sheen: false
    });
    if (!has) well(g, x + 7, y + 7, size - 14, size - 14, 15);

    const cx = x + size / 2;
    const cy = y + size / 2;
    this.coverPhoto.setPosition(cx, cy).setDisplaySize(size, size);
    this.coverIcon.setPosition(cx, cy - 8).setDisplaySize(20, 20);
    this.coverCaption.setPosition(cx, cy + 13);
    this.coverPhoto.setVisible(has);
    this.coverIcon.setVisible(!has);
    this.coverCaption.setVisible(!has);

    // The rim stays on top of the cover, so it reads as the frame around
    // whatever picture the player picked, and answers under a pointer.
    this.coverRim.clear();
    this.coverRim.lineStyle(
      hot ? 1.5 : 1,
      hot ? PAL.violetHi : has ? PAL.violet : PAL.glassEdge,
      hot ? 0.75 : has ? 0.32 : 0.3
    );
    this.coverRim.strokeRoundedRect(x + 0.75, y + 0.75, size - 1.5, size - 1.5, 19.5);
  }

  refresh() {
    this.hud.refresh();
    this.genreChips.forEach((chip, i) =>
      chip.setStyleKey(GENRES[i].id === this.pick.genre ? 'primary' : 'ghost')
    );
    this.moodChips.forEach((chip, i) =>
      chip.setStyleKey(MOODS[i].id === this.pick.moodId ? 'primary' : 'ghost')
    );

    this.note.full = this.hint ?? '';
    this.note.setText(this.note.full);
    this.note.setColor(this.hint ? '#ff9a4d' : PAL.inkFaint);
    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const w = c.right - c.left;
    const cx = view.width / 2;
    const short = view.height < 640;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.saveBtn.setPosition(c.left + 61, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);
    this.fitText(this.sub, 'اسم، کاور، ژانر و حال‌وهوا', w, view.width < 340 ? 8.5 : 10.5, 7);

    const rowTop = c.top + 64;
    // The title field is real CSS pixels: its height in the virtual space
    // grows as the camera zooms out, so the row takes what it needs.
    const fieldH = FIELD_H / view.zoom;
    const rowH = Math.max(COVER, 48 + fieldH);
    const coverY = rowTop + (rowH - COVER) / 2;
    const coverX = c.left;
    const fieldLeft = coverX + COVER + 10;
    const fieldW = c.right - fieldLeft;
    const fieldCenterY = rowTop + 16 + fieldH / 2;

    this.field.place(fieldLeft + fieldW / 2, fieldCenterY, fieldW, view.zoom);
    this.titleCaption.setPosition(c.right, rowTop + 8);
    this.fitText(this.titleCaption, 'نام آهنگ', fieldW, view.width < 340 ? 9 : 10.5, 7.5);

    const explicitY = rowTop + 16 + fieldH + 4 + 14;
    this.explicitToggle.setPosition(fieldLeft + 26, explicitY);
    this.explicitLabel.setPosition(c.right, explicitY);
    this.fitText(
      this.explicitLabel,
      'محتوای صریح (Explicit)',
      fieldW - 60,
      view.width < 340 ? 9 : 10.5,
      7.5
    );

    this.coverBox = { x: coverX, y: coverY, size: COVER };
    this.drawCover();
    this.coverField.place(coverX, coverY, COVER, COVER, view.zoom);

    const btnH = short ? 44 : 50;
    const btnY = c.top + c.height - 10 - btnH / 2;
    this.next.setPosition(cx, btnY);
    this.next.setSize(w, btnH);
    this.next.text.setFontSize(view.width < 340 ? 13 : 15);

    this.note.setPosition(cx, btnY - btnH / 2 - 13);
    this.note.setFontSize(view.width < 340 ? 8.5 : 9.5);
    this.fit(this.note, this.note.full ?? this.note.text, w);

    // Genre on the right, mood on the left, each two chips across. The block
    // sits right under the setup row, clear of the bottom action.
    const titleH = 18;
    const headGap = 4;
    const colGap = 12;
    const rows = Math.max(Math.ceil(GENRES.length / 2), Math.ceil(MOODS.length / 2));
    const blockTop = rowTop + rowH + (short ? 12 : 20);
    const areaBottom = btnY - btnH / 2 - 26;
    let chipH = short ? 30 : 32;
    let chipGap = 6;
    while (
      chipH > 22 &&
      titleH + headGap + rows * chipH + (rows - 1) * chipGap > areaBottom - blockTop
    ) {
      chipH -= 1;
      if (chipGap > 4) chipGap -= 1;
    }

    const colW = (w - colGap) / 2;
    const chipW = (colW - chipGap) / 2;
    const y0 = blockTop;
    this.genreTitle.setPosition(c.right, y0 + titleH / 2);
    this.moodTitle.setPosition(c.left + colW, y0 + titleH / 2);
    this.fitText(this.genreTitle, 'ژانر', colW, view.width < 340 ? 10 : 11, 8);
    this.fitText(this.moodTitle, 'حال‌وهوا', colW, view.width < 340 ? 10 : 11, 8);

    const chipTop = y0 + titleH + headGap;
    const base = chipW < 68 ? 8.5 : 9.5;
    this.genreChips.forEach((chip, i) => {
      const row = Math.floor(i / 2);
      const sub = i % 2;
      const x = c.right - chipW / 2 - sub * (chipW + chipGap);
      const y = chipTop + row * (chipH + chipGap) + chipH / 2;
      chip.setPosition(x, y);
      chip.setSize(chipW, chipH);
      this.fitChip(chip, GENRES[i].tag, chipW - 12, base);
    });
    this.moodChips.forEach((chip, i) => {
      const row = Math.floor(i / 2);
      const sub = i % 2;
      const colRight = c.left + colW;
      const x = colRight - chipW / 2 - sub * (chipW + chipGap);
      const y = chipTop + row * (chipH + chipGap) + chipH / 2;
      chip.setPosition(x, y);
      chip.setSize(chipW, chipH);
      this.fitChip(chip, MOODS[i].name, chipW - 12, base);
    });
  }

  fitText(textObj, text, maxW, base, min) {
    textObj.setText(text);
    let size = base;
    textObj.setFontSize(size);
    while (size > min && textObj.width > maxW) {
      size = Math.max(min, size - 0.5);
      textObj.setFontSize(size);
    }
  }

  /// Shrinks a chip's label to fit rather than let it spill out of the chip,
  /// and trims it only when even the smallest type would not fit.
  fitChip(chip, text, maxW, base) {
    this.fitText(chip.text, text, maxW, base, 7);
    if (chip.text.width <= maxW) return;
    let short = text;
    while (short.length > 2 && chip.text.width > maxW) {
      short = short.slice(0, -1);
      chip.text.setText(`${short}…`);
    }
  }

  fit(textObj, full, maxW) {
    const text = full ?? '';
    textObj.setText(text);
    if (textObj.width <= maxW) return;
    let short = text;
    while (short.length > 6 && textObj.width > maxW) {
      short = short.slice(0, -2);
      textObj.setText(`${short}…`);
    }
  }
}
