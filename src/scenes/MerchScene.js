// The merch shop: the artist's own look cut into a hoodie, a t-shirt, a cap
// and a poster, each with its price and the count of what has sold. The
// fans buy by the following and the name the artist carries and by how
// fresh the item is; every sale goes into the wallet and the shop's
// best-selling item brings new fans along. One white pill at the foot
// orders the item in hand, one order a day.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import { MERCH_ITEMS, merchPlan, merchRecord } from '../game/engine/merch.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { outfitColors, merchPreview } from '../ui/merchart.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createHoverLayer, fitLine } from '../ui/states.js';
import { ScrollPage } from '../ui/scroll.js';

const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR'];

export class MerchScene extends BaseScene {
  constructor() {
    super('Merch');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.note = null;
    this.noteTimer = null;
    this.index = 0;
    this.colors = outfitColors(game.look);

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'فروشگاه مرچ', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'هودی، تیشرت، کپ و پوستر با رنگ لباس خودت', 10.5, PAL.inkDim).setOrigin(1, 0.5);

    // The page scrolls under the hint and the order pill.
    this.content = this.add.container(0, 0);
    const add = (obj) => {
      if (obj && obj !== this.content) this.content.add(obj);
      return obj;
    };
    this.caption = add(label(this, 0, 0, 'کالاهای فروشگاه', 11.5, PAL.ink, '700').setOrigin(1, 0.5));
    this.statsCaption = add(label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(0, 0.5));
    this.statsCaption.full = '';

    this.cards = MERCH_ITEMS.map((item, i) => {
      const card = {
        index: i,
        item,
        gfx: add(this.add.graphics()),
        name: add(label(this, 0, 0, item.name, 12.5, PAL.ink, '700').setOrigin(1, 0.5)),
        note: add(label(this, 0, 0, item.note, 8.5, PAL.inkFaint, '600').setOrigin(1, 0.5)),
        price: add(label(this, 0, 0, `${fa(item.price)} پول`, 11, '#ffc94a', '700').setOrigin(0, 0.5)),
        sales: add(label(this, 0, 0, '۰ فروش', 9.5, PAL.inkDim, '700').setOrigin(1, 0.5)),
        fresh: add(label(this, 0, 0, '', 8.5, PAL.inkFaint, '600').setOrigin(0, 0.5)),
        special: add(label(this, 0, 0, '', 8.5, '#ffc94a', '700').setOrigin(1, 0.5)),
        zone: add(this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true })),
        plan: null,
        record: null,
        on: i === 0,
        rect: null
      };
      card.name.full = item.name;
      card.note.full = item.note;
      card.special.full = '';
      card.zone.on('pointerup', () => {
        if (this.tapOk()) this.pick(card);
      });
      return card;
    });

    this.hint = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);
    // The limited edition and the day sale of the item in hand, one on
    // each side over the order pill.
    this.limitBtn = new Button(this, {
      text: 'نسخه‌ی محدود',
      style: 'ghost',
      size: 9.5,
      height: 32,
      radius: 16,
      onPress: () => this.openLimited()
    });
    this.saleBtn = new Button(this, {
      text: 'حراج روز',
      style: 'ghost',
      size: 9.5,
      height: 32,
      radius: 16,
      onPress: () => this.openSale()
    });
    this.orderBtn = new Button(this, {
      text: 'سفارش',
      style: 'primary',
      size: 16,
      height: 50,
      radius: 25,
      onPress: () => this.order()
    });

    this.hover = createHoverLayer(this);
    this.cards.forEach((card) =>
      this.hover.attach(
        card.zone,
        () => (card.rect ? { ...card.rect, top: card.rect.top + this.content.y } : null),
        () => PAL.gold
      )
    );

    this.scrollPage = new ScrollPage(this, {
      key: () => 'Merch',
      place: (offset) => {
        this.content.y = this.contentTop - offset;
        this.hover?.clear?.();
      }
    });
    this.scrollPage.core.excludeParts = () => [this.content];

    beginLoad(this, {
      kind: 'grid',
      ms: 420,
      reveal: () => fadeIn(this, [this.content], { duration: 300 })
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-ENTER', () => this.order());
    this.input.keyboard.on('keydown-SPACE', () => this.order());
    this.input.keyboard.on('keydown-L', () => this.openLimited());
    this.input.keyboard.on('keydown-H', () => this.openSale());
    KEYS.forEach((key, i) => {
      if (MERCH_ITEMS[i]) this.input.keyboard.on(`keydown-${key}`, () => this.pick(this.cards[i]));
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Studio');
  }

  pick(card) {
    if (this.leaving || !card) return;
    if (card.index === this.index) return;
    this.index = card.index;
    this.note = null;
    this.noteTimer?.remove();
    this.noteTimer = null;
    feel('tick');
    click(0.6);
    this.refresh();
  }

  order() {
    if (this.leaving) return;
    const item = MERCH_ITEMS[this.index];
    if (!item) return;

    const result = game.orderMerch(item.id);
    if (!result.ok) {
      feel('deny');
      if (result.reason === 'day') {
        this.note = 'امروز سفارش دادی؛ فردا یکی دیگه';
      } else if (result.reason === 'fans') {
        this.note = 'هنوز طرفدار و شهرتی نداری که کسی ازت بخره';
      } else {
        this.note = 'این سفارش راه نیفتاد';
      }
      this.showNote('#ff9a4d');
      return;
    }

    feel('publish');
    click(1.1);
    const fanText = result.followers > 0 ? ` · +${faShort(result.followers)} طرفدار` : '';
    if (result.limitedSold > 0) {
      const rest = result.normalSold > 0 ? ` · عادی ${fa(result.normalSold)}` : '';
      const out = result.soldOut ? ' · نسخه‌ی محدود تمام شد' : '';
      this.note = `${item.name} · نسخه‌ی محدود ${fa(result.limitedSold)} فروش${rest} · +${faShort(result.money)} پول${fanText}${out}`;
    } else if (result.saleSold > 0) {
      this.note = `${item.name} · حراج ${fa(result.saleSold)} فروش · +${faShort(result.money)} پول${fanText}`;
    } else {
      this.note = `${item.name} سفارش شد · ${fa(result.sold)} فروش · +${faShort(result.money)} پول${fanText}`;
    }
    this.showNote('#4fdc8b');
  }

  /// Opens the limited edition of the item in hand: a set count of pieces
  /// at a higher price for a few days.
  openLimited() {
    if (this.leaving) return;
    const item = MERCH_ITEMS[this.index];
    if (!item) return;
    const result = game.startMerchLimited(item.id);
    if (!result.ok) {
      feel('deny');
      this.note =
        result.reason === 'busy' ? 'این کالا الان یه پیشنهاد ویژه داره' : 'نسخه‌ی محدود راه نیفتاد';
      this.showNote('#ff9a4d');
      return;
    }
    feel('pick');
    click(1.0);
    this.note = `نسخه‌ی محدود «${item.name}» راه افتاد · ${fa(result.limited.stock)} عدد · تا روز ${fa(result.limited.endDay)}`;
    this.showNote('#ffc94a');
  }

  /// Opens the day sale of the item in hand: a cut price for a few days
  /// that sells it faster.
  openSale() {
    if (this.leaving) return;
    const item = MERCH_ITEMS[this.index];
    if (!item) return;
    const result = game.startMerchSale(item.id);
    if (!result.ok) {
      feel('deny');
      this.note =
        result.reason === 'busy' ? 'این کالا الان یه پیشنهاد ویژه داره' : 'حراج روز راه نیفتاد';
      this.showNote('#ff9a4d');
      return;
    }
    feel('pick');
    click(1.0);
    this.note = `حراج «${item.name}» ${fa(result.sale.pct)}٪ تا روز ${fa(result.sale.endDay)}`;
    this.showNote('#54e8b0');
  }

  showNote(color) {
    this.refresh();
    if (this.note && this.hint) this.hint.setColor(color);
  }

  refresh() {
    this.hud.refresh();
    this.colors = outfitColors(game.look);
    this.index = Math.max(0, Math.min(MERCH_ITEMS.length - 1, this.index));
    const day = game.day;

    let totalSales = 0;
    let totalEarned = 0;
    for (const item of MERCH_ITEMS) {
      const record = merchRecord(game, item.id);
      totalSales += record.sales;
      totalEarned += record.earned;
    }
    this.statsCaption.full = `فروش ${fa(totalSales)} · درآمد ${faShort(totalEarned)} پول`;
    this.statsCaption.setText(this.statsCaption.full);

    this.cards.forEach((card) => {
      const item = card.item;
      const plan = merchPlan(game, item);
      const record = merchRecord(game, item.id);
      card.plan = plan;
      card.record = record;
      card.on = card.index === this.index;

      card.name.setText(item.name);
      card.note.setText(item.note);
      // The price on the card is what the item sells for today: the higher
      // price of the limited edition, the cut price of the day sale, or its
      // own price on an ordinary day.
      if (plan.limited) {
        card.price.setText(`${fa(plan.limited.price)} پول`);
        card.price.setColor('#ffc94a');
      } else if (plan.sale) {
        card.price.setText(`${fa(plan.salePrice)} پول`);
        card.price.setColor('#54e8b0');
      } else {
        card.price.setText(`${fa(item.price)} پول`);
        card.price.setColor('#ffc94a');
      }
      card.sales.setText(`${fa(record.sales)} فروش`);
      card.sales.setColor(record.sales > 0 ? PAL.inkDim : PAL.inkFaint);
      const freshPct = Math.round(plan.fresh * 100);
      card.fresh.setText(`تازگی ${fa(freshPct)}٪`);
      card.fresh.setColor(freshPct >= 95 ? '#4fdc8b' : freshPct >= 70 ? '#ffc94a' : PAL.inkFaint);

      // The limited edition or the day sale: its count and its real last
      // day, right on the card.
      if (plan.limited) {
        card.special.full = `محدود · ${fa(plan.limited.stock)} مونده · تا روز ${fa(plan.limited.endDay)}`;
        card.special.setText(card.special.full);
        card.special.setColor('#ffc94a');
        card.special.setVisible(true);
      } else if (plan.sale) {
        const left = Math.max(0, plan.sale.endDay - day + 1);
        card.special.full = `حراج ${fa(plan.sale.pct)}٪ · ${fa(left)} روز · تا روز ${fa(plan.sale.endDay)}`;
        card.special.setText(card.special.full);
        card.special.setColor('#54e8b0');
        card.special.setVisible(true);
      } else {
        card.special.full = '';
        card.special.setText('');
        card.special.setVisible(false);
      }
    });

    const chosen = MERCH_ITEMS[this.index] ?? null;
    const plan = chosen ? merchPlan(game, chosen) : null;

    if (this.note) {
      this.hint.setText(this.note);
      this.noteTimer?.remove();
      this.noteTimer = this.time.delayedCall(5200, () => {
        this.noteTimer = null;
        this.note = null;
        this.refresh();
      });
    } else if (chosen && plan) {
      if (plan.ordered) {
        this.hint.setText(`روز ${fa(day)} · امروز سفارش دادی؛ فردا یکی دیگه`);
        this.hint.setColor('#ff9a4d');
      } else if (plan.sold <= 0) {
        this.hint.setText('هنوز طرفدار و شهرتی نداری که کسی ازت بخره');
        this.hint.setColor('#ff9a4d');
      } else if (plan.limited) {
        const rest = plan.normalSold > 0 ? ` · عادی ${fa(plan.normalSold)} عدد` : '';
        this.hint.setText(
          `${chosen.name} · محدود ${fa(plan.limitedSold)} عدد × ${fa(plan.limited.price)} پول${rest}`
        );
        this.hint.setColor('#ffc94a');
      } else if (plan.sale) {
        this.hint.setText(
          `${chosen.name} · حراج ${fa(plan.saleSold)} فروش × ${fa(plan.salePrice)} پول`
        );
        this.hint.setColor('#54e8b0');
      } else {
        this.hint.setText(
          `${chosen.name} · ${fa(plan.sold)} فروش · تازگی ${fa(Math.round(plan.fresh * 100))}٪ · ${faShort(plan.gross)} پول`
        );
        this.hint.setColor(PAL.inkFaint);
      }
    }

    if (chosen && plan) {
      this.orderBtn.setEnabled(!plan.ordered && plan.sold > 0);
      this.orderBtn.setText(plan.ordered ? 'امروز سفارش دادی' : `سفارش · ${chosen.name}`);

      // The two specials belong to the item in hand: one of them at a time.
      this.limitBtn.setEnabled(!plan.busy);
      if (plan.limited) this.limitBtn.setText(`نسخه‌ی محدود · ${fa(plan.limited.stock)} مونده`);
      else if (plan.sale) this.limitBtn.setText('نسخه‌ی محدود');
      else this.limitBtn.setText(`نسخه‌ی محدود · ${fa(plan.limitedStock)} عدد`);

      this.saleBtn.setEnabled(!plan.busy);
      if (plan.sale) {
        const left = Math.max(0, plan.sale.endDay - day + 1);
        this.saleBtn.setText(`حراج ${fa(plan.sale.pct)}٪ · ${fa(left)} روز مونده`);
      } else if (plan.limited) {
        this.saleBtn.setText('حراج روز');
      } else {
        this.saleBtn.setText(`حراج ${fa(plan.salePct)}٪ · ${fa(plan.saleDays)} روز`);
      }
    }

    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    const w = c.right - c.left;
    const narrow = view.width < 340;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(narrow ? 15 : 17);
    this.sub.setFontSize(narrow ? 8.5 : 10);
    fitLine(this.sub, this.sub.full ?? this.sub.text, w);

    // The order pill at the foot, the two specials over it and the hint
    // above them.
    const btnH = 50;
    const btnY = c.top + c.height - 12 - btnH / 2;
    this.orderBtn.setPosition(cx, btnY);
    this.orderBtn.setSize(w, btnH);
    this.orderBtn.text.setFontSize(narrow ? 13 : 16);

    const spH = 32;
    const spGap = 8;
    const spW = (w - spGap) / 2;
    const spY = btnY - btnH / 2 - 8 - spH / 2;
    this.limitBtn.setPosition(c.right - spW / 2, spY);
    this.limitBtn.setSize(spW, spH);
    this.limitBtn.text.setFontSize(narrow ? 8.3 : 9.5);
    this.saleBtn.setPosition(c.left + spW / 2, spY);
    this.saleBtn.setSize(spW, spH);
    this.saleBtn.text.setFontSize(narrow ? 8.3 : 9.5);

    const hintY = spY - spH / 2 - 12;
    this.hint.setPosition(cx, hintY);
    let hintSize = narrow ? 8.5 : 9.5;
    this.hint.setFontSize(hintSize);
    while (this.hint.width > w && hintSize > 7) {
      hintSize -= 0.5;
      this.hint.setFontSize(hintSize);
    }

    const top = c.top + 56;
    const bottom = hintY - 16;
    const avail = Math.max(80, bottom - top);

    this.hover.clear();

    // The shop grid: a caption over two by two cards, each item in the
    // outfit the artist actually wears.
    this.caption.setPosition(c.right, 8);
    this.caption.setFontSize(narrow ? 10.5 : 11.5);
    this.statsCaption.setPosition(c.left + 2, 8);
    this.statsCaption.setFontSize(narrow ? 8 : 9);
    fitLine(this.statsCaption, this.statsCaption.full ?? this.statsCaption.text, w * 0.5);

    const gap = 10;
    const cols = 2;
    const cardW = (w - gap) / cols;
    const previewH = Math.round(cardW * (narrow ? 0.78 : 0.82));
    const cardH = previewH + (narrow ? 90 : 96);
    const rows = Math.ceil(this.cards.length / cols);
    const cursor = 26;
    this.cards.forEach((card, i) => {
      const col = i % cols;
      const rowAt = Math.floor(i / cols);
      const x = c.right - cardW - col * (cardW + gap);
      const y = cursor + rowAt * (cardH + gap);
      this.placeCard(card, x, y, cardW, cardH, previewH, narrow);
    });
    const total = cursor + rows * (cardH + gap) - gap;

    if (this.skeleton) {
      this.skeleton.place({ left: c.left, right: c.right, top, bottom }, { kind: 'grid' });
    }
    this.contentTop = total <= avail ? top + (avail - total) / 2 : top;
    this.scrollPage.configure({ top: this.contentTop, bottom, contentHeight: total, active: true });
    this.content.y = this.contentTop - this.scrollPage.core.offset;
  }

  placeCard(card, x, y, w, h, previewH, narrow) {
    const on = card.on;
    const item = card.item;
    card.rect = { left: x, top: y, width: w, height: h, radius: 18 };
    const g = card.gfx;
    const colors = this.colors;
    g.clear();
    glass(g, x, y, w, h, 18, {
      tint: PAL.glass,
      alpha: on ? 0.88 : 0.72,
      edge: on ? PAL.gold : PAL.glassEdge,
      edgeAlpha: on ? 0.8 : 0.32,
      glow: on ? PAL.gold : 0,
      glowAlpha: 0.12,
      lift: false
    });
    if (on) {
      g.fillStyle(PAL.gold, 0.85);
      g.fillRoundedRect(x + w - 3.5, y + 10, 3, h - 20, 1.5);
    }

    // The preview stands on its own dark plate, drawn in the outfit the
    // artist wears.
    const px = x + 10;
    const py = y + 10;
    const pw = w - 20;
    const ph = previewH - 20;
    g.fillStyle(0x09090c, 0.72);
    g.fillRoundedRect(px, py, pw, ph, 14);
    g.fillStyle(colors.top, 0.16);
    g.fillRoundedRect(px, py, pw, ph, 14);
    g.lineStyle(1, colors.top, 0.3);
    g.strokeRoundedRect(px + 0.5, py + 0.5, pw - 1, ph - 1, 13.5);
    merchPreview(g, item.id, px, py, pw, ph, colors);

    const lineY = y + 10 + previewH;
    card.name.setPosition(x + w - 14, lineY + 12);
    card.name.setFontSize(narrow ? 11 : 12.5);
    card.price.setPosition(x + 14, lineY + 12);
    card.price.setFontSize(narrow ? 10 : 11);
    card.note.setPosition(x + w - 14, lineY + 31);
    card.note.setFontSize(narrow ? 7.8 : 8.5);
    card.special.setPosition(x + w - 14, lineY + 51);
    card.special.setFontSize(narrow ? 8 : 8.5);
    card.sales.setPosition(x + w - 14, y + h - 15);
    card.sales.setFontSize(narrow ? 8.8 : 9.5);
    card.fresh.setPosition(x + 14, y + h - 15);
    card.fresh.setFontSize(narrow ? 8 : 8.5);

    const maxW = Math.max(40, w - 28);
    fitLine(card.name, card.name.full, maxW * 0.62);
    fitLine(card.note, card.note.full, maxW);
    fitLine(card.special, card.special.full, maxW);
    fitZone(card.zone, x + w / 2, y + h / 2, w, h);
  }
}
