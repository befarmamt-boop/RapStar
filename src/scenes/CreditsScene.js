// Making a track, step three: the credits. The artist is always the first
// songwriter; a few songwriters from the industry book can be added beside
// them, a producer and a beat can be picked for the track, and a featured
// rapper or singer can be invited. The lists show each person's profile,
// work style and cost, the expected price of a beat, and the popularity and
// expected cost of a guest. The details page and the collaboration
// negotiation come in the next stage.

import { PAL } from '../game/palette.js';
import { SONGWRITERS, FEATURED } from '../game/industry.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { createNameField } from '../ui/nameField.js';
import { glass } from '../ui/glass.js';
import { onZoneResize } from '../ui/zone.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { fa, faShort } from '../ui/format.js';
import { applyView } from '../ui/view.js';
import { VirtualList } from '../ui/scroll.js';

const SECTIONS = [
  { id: 'songwriters', name: 'ترانه‌سراها' },
  { id: 'producers', name: 'تهیه‌کننده و بیت' },
  { id: 'featured', name: 'همکاری و مهمان' }
];
const MODES = [
  { id: 'lease', name: 'اجاره‌ی بیت' },
  { id: 'exclusive', name: 'خرید اختصاصی' }
];
const TAB_KEYS = ['Q', 'W', 'E'];
const ROW_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR'];
const SONG_ROWS = 10;
const PROD_ROWS = 10;
const FEAT_ROWS = 10;
const GAP = 6;

function hexColor(value, fallback = PAL.gold) {
  if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) {
    return Number.parseInt(value.slice(1), 16);
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export class CreditsScene extends BaseScene {
  constructor() {
    super('Credits');
  }

  create() {
    if (!game.draft || !game.draft.title) {
      this.scene.start('TrackSetup');
      return;
    }
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.hint = null;
    this.hintTimer = null;
    this.tab = 'songwriters';
    this.page = 0;
    this.pages = 1;
    this.query = '';
    this.searchEnteredAt = -1e9;
    this.emptyOn = false;
    this.rowH = 56;
    this.listTop = 0;
    this.listBottom = 0;
    this.perPage = 1;

    const draft = game.draft;
    this.mode = draft.beatKey && draft.exclusive ? 'exclusive' : 'lease';
    this.songwriters = ['self'];
    const savedWriters = Array.isArray(draft.songwriters) ? draft.songwriters : [];
    for (const id of savedWriters) {
      if (id === 'self') continue;
      if (SONGWRITERS.some((writer) => writer.id === id) && !this.songwriters.includes(id)) {
        this.songwriters.push(id);
      }
    }
    this.featuredId = FEATURED.some((artist) => artist.id === draft.featureId)
      ? draft.featureId
      : null;
    this.featureChanged = false;

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });
    this.saveBtn = this.saveButton();

    this.heading = label(this, 0, 0, 'اعتبارها و همکارها', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(
      this,
      0,
      0,
      'ترانه‌سرا، تهیه‌کننده، بیت و مهمان',
      10.5,
      PAL.inkDim
    ).setOrigin(1, 0.5);
    this.moneyText = label(this, 0, 0, '', 10.5, '#ffc94a', '600').setOrigin(0, 0.5);

    this.tabChips = SECTIONS.map(
      (section) =>
        new Button(this, {
          text: section.name,
          style: 'ghost',
          size: 9.5,
          height: 32,
          radius: 10,
          onPress: () => this.pickTab(section.id)
        })
    );

    // Songwriters: the artist is the first writer; the search field finds
    // the others by name, role or style.
    this.selfLabel = label(this, 0, 0, 'ترانه‌سرای اصلی: خودت', 10.5, '#ffc94a', '700').setOrigin(
      1,
      0.5
    );
    this.songCount = label(this, 0, 0, 'همراه: ۰', 10, PAL.inkFaint, '600').setOrigin(0, 0.5);
    this.searchField = createNameField({
      placeholder: 'جست‌وجوی ترانه‌سرا',
      maxLength: 24,
      onEnter: () => {
        this.searchEnteredAt = performance.now();
        this.searchField.el.blur();
        this.query = this.searchField.value;
        this.page = 0;
        this.refresh();
      }
    });
    this.searchField.el.setAttribute('aria-label', 'جست‌وجوی ترانه‌سرا');
    this.searchField.el.addEventListener('input', () => {
      if (this.__dead || !this.mounted) return;
      this.query = this.searchField.el.value.trim();
      this.page = 0;
      this.refresh();
    });

    this.modeChips = MODES.map(
      (mode) =>
        new Button(this, {
          text: mode.name,
          style: 'ghost',
          size: 10,
          height: 30,
          radius: 10,
          onPress: () => this.setMode(mode.id)
        })
    );

    this.songRows = this.makeRows(SONG_ROWS);
    this.prodRows = this.makeRows(PROD_ROWS);
    this.featRows = this.makeRows(FEAT_ROWS);

    this.empty = label(this, 0, 0, '', 11, PAL.inkFaint, '600').setOrigin(0.5).setAlign('center');
    this.empty.setVisible(false);

    // Each tab's list scrolls on its own: only the rows on screen exist, the
    // next batch loads in near the end, and every search or tab keeps its
    // own place.
    this.songList = new VirtualList(this, {
      pool: this.songRows,
      rowH: 64,
      gap: GAP,
      chunk: 10,
      priority: 1,
      key: () => `Credits|songwriters|${this.query.trim().toLowerCase()}`,
      parts: (row) => this.rowParts(row),
      bind: (row, writer) => this.bindSongwriter(row, writer),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });
    this.prodList = new VirtualList(this, {
      pool: this.prodRows,
      rowH: 64,
      gap: GAP,
      chunk: 10,
      priority: 1,
      key: () => `Credits|producers|${this.mode}`,
      parts: (row) => this.rowParts(row),
      bind: (row, offer) => this.bindProducer(row, offer),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });
    this.featList = new VirtualList(this, {
      pool: this.featRows,
      rowH: 64,
      gap: GAP,
      chunk: 10,
      priority: 1,
      key: () => 'Credits|featured',
      parts: (row) => this.rowParts(row),
      bind: (row, artist) => this.bindFeatured(row, artist),
      layoutRow: (row, left, y, w, rowH) => this.layoutRow(row, left, y, w, rowH)
    });

    this.nextBtn = new Button(this, {
      text: 'ادامه · انتخاب بیت',
      style: 'primary',
      size: 15,
      height: 50,
      onPress: () => this.nextPress()
    });
    this.note = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);

    const typing = () => document.activeElement === this.searchField?.el;
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.leaving) return;
      if (typing()) {
        this.searchField.el.blur();
        return;
      }
      this.backPress();
    });
    this.input.keyboard.on('keydown-ENTER', () => {
      if (this.leaving) return;
      if (typing()) return;
      if (performance.now() - this.searchEnteredAt < 80) return;
      this.nextPress();
    });
    TAB_KEYS.forEach((key, i) => {
      if (!SECTIONS[i]) return;
      this.input.keyboard.on(`keydown-${key}`, () => {
        if (typing() || this.leaving) return;
        this.pickTab(SECTIONS[i].id);
      });
    });
    ROW_KEYS.forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => {
        if (typing() || this.leaving) return;
        this.chooseRowAt(i);
      });
    });
    this.input.keyboard.on('keydown-M', () => {
      if (typing() || this.leaving || this.tab !== 'producers') return;
      this.setMode(this.mode === 'lease' ? 'exclusive' : 'lease');
    });
    this.input.keyboard.on('keydown-K', () => {
      if (typing() || this.leaving) return;
      this.savePress();
    });

    this.events.once('shutdown', () => {
      this.mounted = false;
      this.searchField?.destroy();
      this.searchField = null;
    });

    this.applyView(this.scale.gameSize);
  }

  applyView(gameSize) {
    this.view = applyView(this, gameSize);
    this.refresh();
  }

  metrics(view) {
    const c = this.contentSize(view);
    const w = c.right - c.left;
    const cx = view.width / 2;
    const short = view.height < 640;
    const btnH = short ? 44 : 50;
    const btnY = c.top + c.height - 10 - btnH / 2;
    const noteY = btnY - btnH / 2 - 13;
    const contentTop = c.top + 100;
    const contentBottom = btnY - btnH / 2 - 30;
    const listBottom = contentBottom;
    const fieldH = 46 / view.zoom;
    return { c, w, cx, short, btnH, btnY, noteY, contentTop, contentBottom, listBottom, fieldH };
  }

  makeRows(count) {
    const rows = [];
    for (let i = 0; i < count; i += 1) {
      const row = {
        gfx: this.add.graphics(),
        dot: this.add.circle(0, 0, 3.5, PAL.gold),
        check: this.add
          .image(0, 0, 'icon-check')
          .setDisplaySize(14, 14)
          .setTint(0xffc94a)
          .setVisible(false),
        name: label(this, 0, 0, '', 12.5, PAL.ink, '700').setOrigin(1, 0.5),
        meta: label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(1, 0.5),
        profile: label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(1, 0.5),
        sideTop: label(this, 0, 0, '', 10.5, '#ffc94a', '700').setOrigin(0, 0.5),
        sideBottom: label(this, 0, 0, '', 8.2, PAL.inkFaint, '600').setOrigin(0, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5),
        item: null,
        kind: '',
        color: PAL.gold,
        selected: false,
        visible: false,
        nameFull: '',
        metaFull: '',
        profileFull: '',
        sideTopFull: '',
        sideBottomFull: ''
      };
      row.zone.setInteractive({ useHandCursor: true });
      row.zone.on('pointerup', () => this.chooseRow(row));
      rows.push(row);
    }
    return rows;
  }

  pickTab(id) {
    if (this.leaving || this.tab === id) return;
    if (this.searchField && document.activeElement === this.searchField.el) {
      this.searchField.el.blur();
    }
    this.tab = id;
    this.clearHint();
    feel('tick');
    click(0.7);
    this.refresh();
  }

  setMode(id) {
    if (this.leaving || this.mode === id) return;
    this.mode = id;
    this.clearHint();
    feel('tick');
    click(0.6);
    this.refresh();
  }

  chooseRow(row) {
    if (this.leaving || !this.tapOk() || !row || !row.visible || !row.item) return;
    if (row.kind === 'songwriter') this.toggleSongwriter(row.item);
    else if (row.kind === 'producer') this.chooseOffer(row.item);
    else if (row.kind === 'featured') this.toggleFeatured(row.item);
  }

  chooseRowAt(index) {
    if (this.leaving || !this.tapOk()) return;
    const rows =
      this.tab === 'songwriters' ? this.songRows : this.tab === 'producers' ? this.prodRows : this.featRows;
    const visible = rows.filter((row) => row.visible && row.item);
    const row = visible[index];
    if (row) this.chooseRow(row);
  }

  toggleSongwriter(writer) {
    if (this.leaving || !writer) return;
    if (this.songwriters.includes(writer.id)) {
      this.songwriters = this.songwriters.filter((id) => id !== writer.id);
    } else {
      this.songwriters = [...this.songwriters, writer.id];
    }
    const draft = game.setCredits({ songwriters: this.songwriters });
    if (draft && Array.isArray(draft.songwriters)) this.songwriters = draft.songwriters;
    this.clearHint();
    feel('pick');
    click(0.9);
    this.refresh();
  }

  toggleFeatured(artist) {
    if (this.leaving || !artist) return;
    this.featuredId = this.featuredId === artist.id ? null : artist.id;
    this.featureChanged = true;
    game.setCredits({ featureId: this.featuredId });
    this.clearHint();
    feel('pick');
    click(0.9);
    this.refresh();
  }

  chooseOffer(offer) {
    if (this.leaving || !offer) return;
    const exclusive = this.mode === 'exclusive';
    if (exclusive && offer.exclusive <= 0) {
      feel('deny');
      this.showHint('این بیت اختصاصی فروخته نمیشه');
      return;
    }
    const result = game.chooseBeat(offer.key, exclusive);
    if (!result.ok) {
      feel('deny');
      this.showHint(
        result.reason === 'money'
          ? 'پولش رو نداری؛ یه بیت ارزون‌تر یا رایگان بردار'
          : 'این بیت رو نمی‌تونی برداری'
      );
      return;
    }
    this.clearHint();
    feel('pick');
    click(0.9);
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

  clearHint() {
    this.hintTimer?.remove();
    this.hintTimer = null;
    this.hint = null;
  }

  nextPress() {
    if (this.leaving) return;
    if (this.searchField && document.activeElement === this.searchField.el) {
      this.searchField.el.blur();
    }
    const patch = { songwriters: this.songwriters };
    if (this.featureChanged) patch.featureId = this.featuredId;
    game.setCredits(patch);
    this.clearHint();
    feel('pick');
    click(0.9);
    this.leaving = true;
    this.scene.start('BeatPick');
  }

  /// Keeps the track in Songs as a draft with the credits picked so far;
  /// the beat and everything after it are chosen when the track is opened
  /// again from the studio.
  savePress() {
    if (this.leaving) return;
    if (this.searchField && document.activeElement === this.searchField.el) {
      this.searchField.el.blur();
    }
    const patch = { songwriters: this.songwriters };
    if (this.featureChanged) patch.featureId = this.featuredId;
    game.setCredits(patch);
    this.clearHint();
    this.saveTrack('credits');
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    if (this.searchField && document.activeElement === this.searchField.el) {
      this.searchField.el.blur();
    }
    this.clearHint();
    feel('tick');
    this.scene.start('TrackSetup');
  }

  refresh() {
    if (!this.mounted || !this.view) return;
    this.hud.refresh();
    this.moneyText.setText(`پولت: ${faShort(game.money)}`);
    this.tabChips.forEach((chip, i) =>
      chip.setStyleKey(SECTIONS[i].id === this.tab ? 'primary' : 'ghost')
    );
    this.modeChips.forEach((chip, i) =>
      chip.setStyleKey(MODES[i].id === this.mode ? 'primary' : 'ghost')
    );

    this.songCount.setText(`همراه: ${fa(Math.max(0, this.songwriters.length - 1))}`);
    this.emptyOn = false;

    if (this.tab === 'songwriters') {
      const query = this.query.trim().toLowerCase();
      const list = SONGWRITERS.filter((writer) => {
        if (!query) return true;
        return [writer.name, writer.role, writer.style, writer.profile]
          .filter(Boolean)
          .some((text) => String(text).toLowerCase().includes(query));
      });
      this.emptyOn = list.length === 0;
      this.empty.setText('ترانه‌سرایی با این اسم پیدا نشد.');
      this.songList.setItems(list);
    } else if (this.tab === 'producers') {
      const offers = game.beatOffers();
      this.emptyOn = offers.length === 0;
      this.empty.setText('بیتی برای انتخاب نیست.');
      this.prodList.setItems(offers);
    } else {
      const list = FEATURED;
      this.emptyOn = list.length === 0;
      this.empty.setText('هنرمند مهمانی برای انتخاب نیست.');
      this.featList.setItems(list);
    }

    this.note.full = this.hint ?? '';
    this.note.setText(this.note.full);
    this.note.setColor(this.hint ? '#ff9a4d' : PAL.inkFaint);

    this.layout(this.view);
  }

  rowParts(row) {
    return [
      row.gfx,
      row.dot,
      row.check,
      row.name,
      row.meta,
      row.profile,
      row.sideTop,
      row.sideBottom,
      row.zone
    ];
  }

  bindSongwriter(row, writer) {
    row.item = writer;
    row.kind = 'songwriter';
    row.selected = this.songwriters.includes(writer.id);
    row.color = hexColor(writer.color);
    row.nameFull = writer.name;
    row.metaFull = `${writer.role} · ${writer.style}`;
    row.profileFull = writer.profile;
    row.sideTopFull = `هزینه ${fa(writer.cost)}`;
    row.sideTop.setColor('#ffc94a');
    row.sideBottomFull = '';
    row.name.setColor(row.selected ? '#ffc94a' : PAL.ink);
  }

  bindProducer(row, offer) {
    const exclusive = this.mode === 'exclusive';
    const owned = Boolean(offer.owned);
    const selected = game.draft?.beatKey === offer.key && game.draft?.exclusive === exclusive;
    row.item = offer;
    row.kind = 'producer';
    row.selected = selected;
    row.color = hexColor(offer.beat.color ?? offer.producer.color);
    row.nameFull = offer.producer.name;
    row.metaFull = `«${offer.beat.name}» · ${offer.producer.style}`;
    row.profileFull = offer.producer.profile;
    if (exclusive) {
      row.sideTopFull =
        offer.exclusive <= 0 ? 'اختصاصی نیست' : owned ? 'مال خودته' : `${fa(offer.exclusive)} پول`;
      row.sideTop.setColor(offer.exclusive <= 0 ? PAL.inkFaint : owned ? '#4fdc8b' : '#ffc94a');
    } else {
      row.sideTopFull = offer.lease > 0 ? `${fa(offer.lease)} پول` : 'رایگان';
      row.sideTop.setColor(offer.lease > 0 ? '#ffc94a' : '#4fdc8b');
    }
    row.sideBottomFull = `اعتبار ${fa(offer.producer.credibility)} · سابقه ${fa(offer.producer.experience)}`;
    row.sideBottom.setColor(PAL.inkFaint);
    row.name.setColor(selected ? '#ffc94a' : PAL.ink);
  }

  bindFeatured(row, artist) {
    const selected =
      this.featuredId === artist.id || (!this.featureChanged && game.draft?.featureId === artist.id);
    row.item = artist;
    row.kind = 'featured';
    row.selected = selected;
    row.color = hexColor(artist.color);
    row.nameFull = artist.name;
    row.metaFull = `${artist.role} · ${artist.style}`;
    row.profileFull = artist.profile;
    row.sideTopFull = `هزینه احتمالی ${fa(artist.cost)}`;
    row.sideTop.setColor('#ffc94a');
    row.sideBottomFull = `شهرت ${fa(artist.fame)} · محبوبیت ${fa(artist.popularity)}`;
    row.sideBottom.setColor(PAL.inkFaint);
    row.name.setColor(selected ? '#ffc94a' : PAL.ink);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const m = this.metrics(view);
    const { c, w, cx } = m;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.saveBtn.setPosition(c.left + 61, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.moneyText.setPosition(c.left, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);
    this.moneyText.setFontSize(view.width < 340 ? 8.5 : 10.5);
    this.fitLine(
      this.sub,
      'ترانه‌سرا، تهیه‌کننده، بیت و مهمان',
      Math.max(80, w - 64),
      view.width < 340 ? 8.5 : 10.5,
      7.5
    );

    const tabGap = 6;
    const tabW = (w - tabGap * 2) / 3;
    const tabY = c.top + 58 + 16;
    this.tabChips.forEach((chip, i) => {
      chip.setPosition(c.right - tabW / 2 - i * (tabW + tabGap), tabY);
      chip.setSize(tabW, 32);
      this.fitChip(chip, SECTIONS[i].name, tabW - 10, tabW < 90 ? 8 : 9.5);
    });

    this.nextBtn.setPosition(cx, m.btnY);
    this.nextBtn.setSize(w, m.btnH);
    this.nextBtn.text.setFontSize(view.width < 340 ? 13 : 15);

    this.note.setPosition(cx, m.noteY);
    this.note.setFontSize(view.width < 340 ? 8.5 : 9.5);
    this.fit(this.note, this.note.full ?? this.note.text, w);

    const song = this.tab === 'songwriters';
    const prod = this.tab === 'producers';
    this.selfLabel.setVisible(song);
    this.songCount.setVisible(song);
    if (this.searchField) this.searchField.el.style.display = song ? '' : 'none';
    this.modeChips.forEach((chip) => chip.setVisible(prod));

    const songTop = m.contentTop + 18 + m.fieldH + 8;
    if (song) {
      this.selfLabel.setPosition(c.right, m.contentTop + 8);
      this.songCount.setPosition(c.left, m.contentTop + 8);
      this.fitLine(this.selfLabel, 'ترانه‌سرای اصلی: خودت', w, view.width < 340 ? 8.5 : 10.5, 7.5);
      this.songCount.setFontSize(view.width < 340 ? 8.5 : 10);
      const fieldCenterY = m.contentTop + 18 + m.fieldH / 2;
      this.searchField.place(c.left + w / 2, fieldCenterY, w, view.zoom);
    }
    const prodTop = m.contentTop + 38;
    if (prod) {
      const modeGap = 8;
      const modeW = (w - modeGap) / 2;
      this.modeChips.forEach((chip, i) => {
        const x = c.right - modeW / 2 - i * (modeW + modeGap);
        chip.setPosition(x, m.contentTop + 15);
        chip.setSize(modeW, 30);
        this.fitChip(chip, MODES[i].name, modeW - 10, modeW < 100 ? 8.5 : 10);
      });
    }

    const rowH = m.short ? 56 : 68;
    const listBottom = m.listBottom;

    this.songList.configure({
      top: songTop,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH,
      gap: GAP,
      active: song
    });
    this.prodList.configure({
      top: prodTop,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH,
      gap: GAP,
      active: prod
    });
    this.featList.configure({
      top: m.contentTop + 2,
      bottom: listBottom,
      left: c.left,
      right: c.right,
      rowH,
      gap: GAP,
      active: !song && !prod
    });

    const activeTop = song ? songTop : prod ? prodTop : m.contentTop + 2;
    this.empty.setVisible(this.emptyOn);
    if (this.emptyOn) {
      this.empty.setPosition(cx, (activeTop + listBottom) / 2);
      this.empty.setFontSize(view.width < 340 ? 10 : 11);
    }
  }

  layoutRow(row, left, y, w, rowH) {
    const midY = y + rowH / 2;
    row.dot.setVisible(!row.selected);
    row.check.setVisible(row.selected);
    row.sideBottom.setVisible(true);

    row.gfx.clear();
    glass(row.gfx, left, y, w, rowH, 14, {
      tint: PAL.glass,
      alpha: 0.82,
      edge: row.selected ? 0xffc94a : PAL.stroke,
      edgeAlpha: row.selected ? 0.85 : 0.5,
      glow: row.selected ? PAL.gold : 0,
      glowAlpha: 0.12
    });
    row.gfx.fillStyle(row.color, 0.9);
    row.gfx.fillRoundedRect(left + w - 3, y + 10, 3, Math.max(6, rowH - 20), 1.5);

    const leftTopY = y + rowH * 0.28;
    row.dot.setFillStyle(row.color);
    row.dot.setPosition(left + 15, leftTopY);
    row.check.setPosition(left + 15, leftTopY);
    row.sideTop.setPosition(left + 25, leftTopY);
    row.sideBottom.setPosition(left + 12, y + rowH * 0.72);
    const leftW = Math.min(122, Math.max(80, w * 0.32));
    const narrow = this.view.width < 340;
    this.fitLine(row.sideTop, row.sideTopFull, leftW - 8, narrow ? 8.8 : 10, 7.5);
    this.fitLine(row.sideBottom, row.sideBottomFull, leftW, 8.2, 7);

    const textRight = left + w - 16;
    const maxW = Math.max(76, textRight - (left + 124));
    row.name.setPosition(textRight, y + rowH * 0.24);
    row.meta.setPosition(textRight, y + rowH * 0.5);
    row.profile.setPosition(textRight, y + rowH * 0.76);
    this.fitLine(row.name, row.nameFull, maxW, rowH < 54 ? 11.5 : 12.5, 8.5);
    this.fitLine(row.meta, row.metaFull, maxW, rowH < 54 ? 8.8 : 9.5, 7.2);
    this.fitLine(row.profile, row.profileFull, maxW, rowH < 54 ? 7.8 : 8.5, 6.8);

    row.zone.setPosition(left + w / 2, midY);
    onZoneResize(row.zone, w, rowH);
  }

  fitText(textObj, text, maxW, base, min) {
    textObj.setText(text ?? '');
    let size = base;
    textObj.setFontSize(size);
    while (size > min && textObj.width > maxW) {
      size = Math.max(min, size - 0.5);
      textObj.setFontSize(size);
    }
  }

  fitLine(textObj, text, maxW, base, min) {
    const value = text ?? '';
    this.fitText(textObj, value, maxW, base, min);
    if (textObj.width <= maxW) return;
    let short = value;
    while (short.length > 3 && textObj.width > maxW) {
      short = short.slice(0, -1);
      textObj.setText(`${short}…`);
    }
  }

  fitChip(chip, text, maxW, base) {
    const value = text ?? '';
    this.fitText(chip.text, value, maxW, base, 7);
    if (chip.text.width <= maxW) return;
    let short = value;
    while (short.length > 3 && chip.text.width > maxW) {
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
