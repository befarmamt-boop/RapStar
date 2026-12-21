// The awards page: the year's ceremony in one dark room. A gold trophy
// stands at the top with the show that held the night and the year it
// honoured; under it one card for each category — the track of the year,
// the artist of the year and the collaboration of the year — listing the
// names that were up for it and the one that won, with the artist's own
// rows lit in gold. Before the first year has closed the page shows the
// night that is coming instead, and one white pill at the foot closes it.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { AWARD_CATEGORIES, nextCeremony } from '../game/engine/awards.js';
import { faDateShort } from '../game/calendar.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faDigits, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { glass } from '../ui/glass.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';

// The rows one category card can list: the nominees of a night.
const NOM_SLOTS = 4;

export class AwardsScene extends BaseScene {
  constructor() {
    super('Awards');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;

    // Opening the page opens the ceremony: the gold dot on the Studio's
    // trophy goes quiet until the next year's night.
    this.ceremony = game.openAwards();
    this.next = nextCeremony(game);

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'مراسم جایزه', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, '', 10.5, PAL.inkDim).setOrigin(1, 0.5);
    this.sub.full = '';

    // The page scrolls under the header and the close pill.
    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };

    // The hero: the trophy, the show, the year and what the night meant
    // for the artist.
    this.heroGfx = add(this.add.graphics());
    this.heroIcon = add(this.add.image(0, 0, 'icon-trophy').setDisplaySize(28, 28));
    this.heroIcon.setTint(PAL.gold);
    this.heroShow = add(label(this, 0, 0, '', 16, '#ffc94a', '800').setOrigin(0.5, 0.5));
    this.heroYear = add(label(this, 0, 0, '', 12, PAL.ink, '700').setOrigin(0.5, 0.5));
    this.heroDate = add(label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0.5, 0.5));
    this.heroLine = add(label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(0.5, 0.5));
    [this.heroShow, this.heroYear, this.heroDate, this.heroLine].forEach((t) => {
      t.full = '';
    });

    // The category cards: each lists its nominees, the winner first.
    this.cards = AWARD_CATEGORIES.map((def) => {
      const card = {
        def,
        gfx: add(this.add.graphics()),
        icon: add(this.add.image(0, 0, `icon-${def.icon}`).setDisplaySize(16, 16)),
        name: add(label(this, 0, 0, def.name, 13, PAL.ink, '700').setOrigin(1, 0.5)),
        note: add(label(this, 0, 0, def.note, 9, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        empty: add(
          label(this, 0, 0, 'امسال توی این دسته نامزدی نبود', 10, PAL.inkFaint, '600').setOrigin(1, 0.5)
        ),
        rows: [],
        noms: []
      };
      card.icon.setTint(PAL.gold);
      card.parts = [card.gfx, card.icon, card.name, card.note, card.empty];

      for (let i = 0; i < NOM_SLOTS; i += 1) {
        const row = {
          gfx: add(this.add.graphics()),
          title: add(label(this, 0, 0, '', 11.5, PAL.ink, '700').setOrigin(1, 0.5)),
          sub: add(label(this, 0, 0, '', 9, PAL.inkDim, '600').setOrigin(1, 0.5)),
          meta: add(label(this, 0, 0, '', 9.5, PAL.inkDim, '700').setOrigin(0, 0.5)),
          tag: add(label(this, 0, 0, '', 8.5, '#ffc94a', '700').setOrigin(0, 0.5)),
          nom: null
        };
        row.title.full = '';
        row.sub.full = '';
        row.meta.full = '';
        row.tag.full = '';
        row.parts = [row.gfx, row.title, row.sub, row.meta, row.tag];
        card.rows.push(row);
        for (const part of row.parts) card.parts.push(part);
      }
      return card;
    });

    this.empty = createEmptyState(this, { icon: 'trophy' });
    this.empty.set('هنوز مراسمی برگزار نشده.', 'اولین مراسم جایزه اول ژانویه برگزار میشه.');

    this.closeBtn = new Button(this, {
      text: 'بستن',
      style: 'primary',
      size: 16,
      height: 50,
      radius: 25,
      onPress: () => this.backPress()
    });

    this.scrollPage = new ScrollPage(this, {
      key: () => 'Awards',
      place: (offset) => {
        this.content.y = this.contentTop - offset;
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'cards',
      ms: 420,
      reveal: () => fadeIn(this, [this.content], { duration: 300 })
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-ENTER', () => this.backPress());
    this.input.keyboard.on('keydown-SPACE', () => this.backPress());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Studio');
  }

  refresh() {
    this.hud.refresh();
    const ceremony = this.ceremony;

    // The header's line and the hero's own lines: the ceremony that was
    // held, or the night that is still ahead.
    if (ceremony) {
      this.sub.full = `${ceremony.showName} · سال ${faDigits(ceremony.year)}`;
      this.heroShow.full = `${ceremony.showName} ${faDigits(ceremony.year)}`;
      this.heroYear.full = `مراسم سال ${faDigits(ceremony.year)}`;
      this.heroDate.full = `برگزار شده در ${faDateShort(ceremony.day)}`;

      const won = Math.max(0, ceremony.won);
      const nominated = Math.max(0, ceremony.nominated);
      if (nominated > 0) {
        const rest = [];
        if (ceremony.gainFollowers > 0) rest.push(`+${faShort(ceremony.gainFollowers)} طرفدار`);
        if (ceremony.gainClout > 0) rest.push(`+${fa(ceremony.gainClout)} کلوت`);
        const extra = rest.length ? ` · ${rest.join(' · ')}` : '';
        this.heroLine.full = `${fa(won)} برد از ${fa(nominated)} نامزدی${extra}`;
      } else {
        this.heroLine.full = 'امسال نامزدی نداشتی؛ سال بعد جبران کن';
      }
    } else {
      const next = this.next;
      this.sub.full = 'مراسم سالانه‌ی صنعت';
      this.heroShow.full = `مراسم بعدی · ${next.showName}`;
      this.heroYear.full = `مراسم سال ${faDigits(next.year)}`;
      this.heroDate.full = `${faDateShort(next.day)} · ${fa(next.inDays)} روز دیگه`;
      this.heroLine.full = 'نامزدها از روی عملکرد واقعی همین سال انتخاب میشن';
    }
    this.sub.setText(this.sub.full);
    for (const text of [this.heroShow, this.heroYear, this.heroDate, this.heroLine]) {
      text.setText(text.full);
    }

    // Every card reads its category from the ceremony: the winner sits at
    // the head of its list and the artist's own rows are gold.
    this.cards.forEach((card) => {
      const cat = ceremony ? ceremony.categories.find((c) => c.id === card.def.id) ?? null : null;
      const noms = cat?.nominees ?? [];
      card.noms = noms;

      card.rows.forEach((row, i) => {
        const nom = noms[i] ?? null;
        row.nom = nom;
        if (!nom) {
          row.title.full = '';
          row.sub.full = '';
          row.meta.full = '';
          row.tag.full = '';
          return;
        }

        if (card.def.id === 'artist') {
          row.title.full = nom.ownerName;
          row.sub.full = nom.mine ? 'تو' : `${faShort(nom.followers)} طرفدار`;
        } else if (card.def.id === 'collab') {
          row.title.full = `«${nom.title}»`;
          row.sub.full = nom.mine
            ? `تو و «${nom.partnerName}»`
            : `«${nom.ownerName}» و «${nom.partnerName}»`;
        } else {
          row.title.full = `«${nom.title}»`;
          row.sub.full = nom.mine ? 'تو' : nom.ownerName;
        }
        row.meta.full = `${faShort(nom.streams)} استریم`;
        row.tag.full = nom.winner ? 'برنده' : nom.mine ? 'تو' : '';
        row.title.setColor(nom.winner || nom.mine ? '#ffc94a' : PAL.ink);
      });
    });

    this.layout(this.view);
  }

  setParts(parts, on) {
    for (const part of parts) if (part) part.setVisible(on);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    const w = c.right - c.left;
    const narrow = view.width < 340;
    const short = view.height < 640;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(narrow ? 15 : 17);
    this.sub.setFontSize(narrow ? 8.5 : 10);
    fitLine(this.sub, this.sub.full ?? this.sub.text, w);

    // The close pill pinned at the foot.
    const btnH = 50;
    const btnY = c.top + c.height - 12 - btnH / 2;
    this.closeBtn.setPosition(cx, btnY);
    this.closeBtn.setSize(w, btnH);
    this.closeBtn.text.setFontSize(narrow ? 13 : 16);

    const top = c.top + 56;
    const bottom = btnY - btnH / 2 - 12;
    const avail = Math.max(80, bottom - top);
    const ceremony = this.ceremony;

    // ---- the hero: the trophy at the top of the page
    const heroH = short ? 126 : 144;
    const heroGfx = this.heroGfx;
    heroGfx.clear();
    glass(heroGfx, c.left, 0, w, heroH, 18, {
      tint: PAL.glass,
      alpha: 0.88,
      edge: PAL.gold,
      edgeAlpha: 0.45,
      glow: PAL.gold,
      glowAlpha: 0.14
    });

    const ringR = short ? 22 : 26;
    const ringY = heroH * (short ? 0.3 : 0.32);
    heroGfx.fillStyle(PAL.gold, 0.13);
    heroGfx.fillCircle(cx, ringY, ringR);
    heroGfx.lineStyle(1.4, PAL.gold, 0.6);
    heroGfx.strokeCircle(cx, ringY, ringR);
    heroGfx.fillStyle(0xffffff, 0.04);
    heroGfx.fillCircle(cx, ringY - 5, ringR * 0.72);
    this.heroIcon.setPosition(cx, ringY);
    this.heroIcon.setDisplaySize(short ? 24 : 28, short ? 24 : 28);

    const showY = ringY + ringR + (short ? 14 : 16);
    this.heroShow.setPosition(cx, showY);
    this.heroShow.setFontSize(narrow ? 13 : 16);
    this.heroYear.setPosition(cx, showY + (short ? 19 : 21));
    this.heroYear.setFontSize(narrow ? 10 : 12);
    this.heroDate.setPosition(cx, this.heroYear.y + 18);
    this.heroDate.setFontSize(narrow ? 8.5 : 9.5);
    this.heroLine.setPosition(cx, this.heroDate.y + 20);
    this.heroLine.setFontSize(narrow ? 8.6 : 10);

    fitLine(this.heroShow, this.heroShow.full, w - 28);
    fitLine(this.heroYear, this.heroYear.full, w - 28);
    fitLine(this.heroDate, this.heroDate.full, w - 24);
    fitLine(this.heroLine, this.heroLine.full, w - 22);

    // ---- before the first night: the hero and the quiet empty state
    if (!ceremony) {
      for (const card of this.cards) {
        this.setParts(card.parts, false);
        card.empty.setVisible(false);
      }
      const heroTop = top + 6;
      this.contentTop = heroTop;
      this.empty.setVisible(true);
      const belowTop = heroTop + heroH + 24;
      this.empty.place(cx, Math.min((belowTop + bottom) / 2, bottom - 30), w - 40);
      this.scrollPage.configure({ top: heroTop, bottom, contentHeight: heroH, active: false });
      this.content.y = heroTop;
      if (this.skeleton) this.skeleton.place({ left: c.left, right: c.right, top, bottom }, { kind: 'cards' });
      return;
    }

    this.empty.setVisible(false);

    // ---- the category cards, one under the other
    let cursor = heroH + 10;
    const recH = short ? 42 : 46;
    const catH = 54;
    const rowGap = 6;
    const cardPad = 8;

    for (const card of this.cards) {
      const shown = Math.min(card.noms.length, NOM_SLOTS);
      const rowsH = shown > 0 ? shown * (recH + rowGap) - rowGap : 30;
      const cardH = catH + cardPad + rowsH + 10;
      const x = c.left;
      const y = cursor;

      card.gfx.clear();
      glass(card.gfx, x, y, w, cardH, 18, {
        tint: PAL.glass,
        alpha: 0.82,
        edge: PAL.glassEdge,
        edgeAlpha: 0.34,
        glow: 0,
        glowAlpha: 0,
        lift: false
      });

      // The header: an icon ring on the left, the name and its line on the
      // right.
      const ringX = x + 30;
      const ringY = y + 28;
      card.gfx.fillStyle(PAL.gold, 0.12);
      card.gfx.fillCircle(ringX, ringY, 16);
      card.gfx.lineStyle(1, PAL.gold, 0.42);
      card.gfx.strokeCircle(ringX, ringY, 16);
      card.icon.setPosition(ringX, ringY);
      card.icon.setDisplaySize(narrow ? 14 : 16, narrow ? 14 : 16);
      card.name.setPosition(x + w - 14, y + 21);
      card.name.setFontSize(narrow ? 12 : 13);
      card.note.setPosition(x + w - 14, y + 39);
      card.note.setFontSize(narrow ? 8 : 9);
      fitLine(card.name, card.def.name, Math.max(60, w - 78));
      fitLine(card.note, card.def.note, Math.max(60, w - 78));

      this.setParts([card.gfx, card.icon, card.name, card.note], true);

      const rowTop = y + catH + cardPad;
      if (shown === 0) {
        card.empty.setPosition(x + w - 14, rowTop + 10);
        card.empty.setFontSize(narrow ? 9 : 10);
        fitLine(card.empty, 'امسال توی این دسته نامزدی نبود', w - 28);
        card.empty.setVisible(true);
      } else {
        card.empty.setVisible(false);
      }

      card.rows.forEach((row, i) => {
        const nom = row.nom;
        const on = i < shown && Boolean(nom);
        if (!on) {
          this.setParts(row.parts, false);
          return;
        }
        this.setParts(row.parts, true);

        const ny = rowTop + i * (recH + rowGap);
        const win = nom.winner;
        const mine = nom.mine;

        row.gfx.clear();
        glass(row.gfx, x + 8, ny, w - 16, recH, 13, {
          tint: PAL.glass,
          alpha: win || mine ? 0.9 : 0.58,
          edge: win || mine ? PAL.gold : PAL.glassEdge,
          edgeAlpha: win ? 0.85 : mine ? 0.5 : 0.22,
          glow: win ? PAL.gold : 0,
          glowAlpha: 0.16,
          lift: false
        });
        if (win) {
          row.gfx.fillStyle(PAL.gold, 0.1);
          row.gfx.fillRoundedRect(x + 8, ny, w - 16, recH, 13);
        } else if (mine) {
          row.gfx.fillStyle(PAL.gold, 0.045);
          row.gfx.fillRoundedRect(x + 8, ny, w - 16, recH, 13);
        }
        if (win) {
          row.gfx.fillStyle(PAL.gold, 0.9);
          row.gfx.fillRoundedRect(x + w - 12, ny + 10, 3, recH - 20, 1.5);
        }

        const right = x + w - 20;
        const left = x + 20;
        const titleY = ny + recH * 0.34;
        const subY = ny + recH - 13;
        row.title.setPosition(right, titleY);
        row.sub.setPosition(right, subY);
        row.title.setFontSize(narrow ? 10.3 : 11.5);
        row.sub.setFontSize(narrow ? 8.2 : 9);
        row.meta.setFontSize(narrow ? 8.5 : 9.5);
        row.tag.setFontSize(narrow ? 7.8 : 8.5);

        const hasTag = Boolean(row.tag.full);
        row.tag.setVisible(hasTag);
        const metaW = Math.max(34, w * 0.32);
        if (hasTag) {
          row.tag.setPosition(left, ny + 14);
          row.meta.setPosition(left, ny + recH - 13);
          fitLine(row.tag, row.tag.full, metaW);
        } else {
          row.meta.setPosition(left, ny + recH / 2);
        }
        fitLine(row.meta, row.meta.full, metaW);
        fitLine(row.title, row.title.full, Math.max(60, w - 104));
        fitLine(row.sub, row.sub.full, Math.max(60, w - 104));
      });

      cursor += cardH + 10;
    }

    const total = cursor - 10 + 4;
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;
    this.scrollPage.configure({ top: this.contentTop, bottom, contentHeight: total, active: true });
    this.content.y = this.contentTop - this.scrollPage.core.offset;

    if (this.skeleton) this.skeleton.place({ left: c.left, right: c.right, top, bottom }, { kind: 'cards' });
  }
}
