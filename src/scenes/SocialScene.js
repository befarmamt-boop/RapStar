// The Social tab: an account on every music and video platform, what each
// one has brought so far, and whether it can earn yet. An account is free to
// open from the first day; earning is what each platform sets its own
// conditions for. The feed, the battles and the rivals sit right above.

import { PAL } from '../game/palette.js';
import { PLATFORMS } from '../game/data.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, faDecimal, faShort } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';
import { fitZone } from '../ui/zone.js';
import { fadeIn } from '../ui/motion.js';
import { beginLoad, createEmptyState, createHoverLayer, revealParts } from '../ui/states.js';
import { VirtualList } from '../ui/scroll.js';

const CARD_POOL = 8;

// Which room each platform opens: the three big apps have screens of their
// own, and the rest of the set shares one room that every platform dresses
// in its own identity and its own figures.
const APP_ROOMS = {
  spotify: 'AppStreamly',
  youtube: 'AppVibetube',
  soundcloud: 'AppCloudview',
  applemusic: 'AppAppleMusic',
  deezer: 'AppDeezer',
  audiomack: 'AppAudiomack',
  bandcamp: 'AppBandcamp',
  tiktok: 'AppTiktok',
  instagram: 'AppInstagram',
  x: 'AppX'
};

export class SocialScene extends BaseScene {
  constructor() {
    super('Social');
  }

  create() {
    this.mountChrome({ nav: 'Social' });
    this.mounted = true;
    this.leaving = false;
    this.hint = null;
    this.hintTimer = null;
    this.page = 0;

    this.heading = label(this, 0, 0, 'شبکه‌های اجتماعی', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'روی هر پلتفرم حسابت رو بساز؛ سرش بزن، آمارش رو ببین.', 10, PAL.inkDim).setOrigin(
      1,
      0.5
    );
    this.note = label(this, 0, 0, '', 9.5, '#ff9a4d', '600').setOrigin(0, 0.5);

    // The other rooms of the social side, in one row at the top.
    this.rivalsBtn = new Button(this, {
      text: 'رقیب‌ها',
      icon: 'users',
      style: 'ghost',
      size: 10,
      height: 34,
      radius: 10,
      onPress: () => this.open('Rivals')
    });
    this.feedBtn = new Button(this, {
      text: 'فید اجتماعی',
      icon: 'message-circle',
      style: 'ghost',
      size: 10,
      height: 34,
      radius: 10,
      onPress: () => this.open('Feed')
    });
    this.battleBtn = new Button(this, {
      text: 'بتل دیس',
      icon: 'zap',
      style: 'ghost',
      size: 10,
      height: 34,
      radius: 10,
      onPress: () => this.open('Battle')
    });

    this.cards = [];
    for (let i = 0; i < CARD_POOL; i += 1) {
      const card = {
        platform: null,
        gfx: this.add.graphics(),
        icon: this.add.image(0, 0, 'icon-disc').setDisplaySize(17, 17),
        name: label(this, 0, 0, '', 15, PAL.ink, '700').setOrigin(1, 0.5),
        badge: label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5),
        meta: label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5),
        status: label(this, 0, 0, '', 10, PAL.inkFaint, '600').setOrigin(1, 0.5),
        stats: label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5),
        stats2: label(this, 0, 0, '', 10, PAL.inkFaint, '600').setOrigin(1, 0.5),
        join: new Button(this, {
          text: 'ساخت حساب',
          style: 'ghost',
          size: 10,
          height: 30,
          radius: 10,
          onPress: () => this.joinPress(card.platform?.id)
        }),
        money: new Button(this, {
          text: 'درآمدزایی',
          style: 'ghost',
          size: 9.5,
          height: 30,
          radius: 10,
          onPress: () => this.moneyPress(card.platform?.id)
        }),
        visible: true
      };
      // Tapping the card's head opens that platform's own app: each one is a
      // room of its own with its home, profile, stats and inbox.
      card.openZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5).setInteractive({ useHandCursor: true });
      card.openZone.on('pointerup', () => {
        if (this.tapOk() && card.platform) this.openApp(card.platform.id);
      });
      card.chevron = this.add
        .image(0, 0, 'icon-chevron-left')
        .setDisplaySize(13, 13)
        .setTint(PAL.inkDim)
        .setAlpha(0.9);
      this.cards.push(card);
    }

    // The platform list scrolls: only the cards on screen exist, and the
    // next batch loads in as the list nears its end.
    this.list = new VirtualList(this, {
      pool: this.cards,
      rowH: 146,
      gap: 8,
      chunk: 6,
      key: () => 'Social',
      parts: (card) => [
        card.gfx,
        card.icon,
        card.name,
        card.badge,
        card.meta,
        card.status,
        card.stats,
        card.stats2,
        ...this.buttonParts(card.join),
        ...this.buttonParts(card.money),
        card.openZone,
        card.chevron
      ],
      bind: (card, platform) => this.bindCard(card, platform),
      layoutRow: (card, left, y, w, rowH) => this.layoutCard(card, left, y, w, rowH)
    });

    this.empty = createEmptyState(this, { icon: 'inbox', color: PAL.glassEdge });
    this.empty.set('پلتفرمی برای نمایش نیست.', 'به‌زودی پلتفرم‌های تازه اضافه می‌شن.');
    this.hover = createHoverLayer(this);
    this.cards.forEach((card) => {
      this.hover.attach(card.openZone, () => card.rect, () => (card.platform ? card.platform.color : PAL.violetHi));
    });

    beginLoad(this, {
      kind: 'cards',
      rowH: 140,
      ms: 420,
      reveal: () =>
        fadeIn(
          this,
          [
            this.heading,
            this.sub,
            ...this.buttonParts(this.rivalsBtn),
            ...this.buttonParts(this.feedBtn),
            ...this.buttonParts(this.battleBtn),
            ...revealParts(this.cards, (card) => this.list.rowParts(card))
          ],
          { duration: 300, gap: 14 }
        )
    });

    this.input.keyboard.on('keydown-ESC', () => this.go('Home'));
    this.input.keyboard.on('keydown-R', () => this.open('Rivals'));
    this.input.keyboard.on('keydown-F', () => this.open('Feed'));
    this.input.keyboard.on('keydown-B', () => this.open('Battle'));
    ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => {
        if (!this.tapOk()) return;
        const card = this.cards.filter((c) => c.visible)[i];
        if (card?.platform) this.openApp(card.platform.id);
      });
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  buttonParts(btn) {
    return [btn?.gfx, btn?.text, btn?.icon, btn?.zone].filter(Boolean);
  }

  flashHint(text) {
    this.hint = text;
    this.refresh();
    this.hintTimer?.remove();
    this.hintTimer = this.time.delayedCall(1900, () => {
      this.hintTimer = null;
      this.hint = null;
      this.refresh();
    });
  }

  open(key) {
    if (this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start(key);
  }

  openApp(id) {
    const room = APP_ROOMS[id];
    if (!room || this.leaving) return;
    this.leaving = true;
    feel('pick');
    this.scene.start(room);
  }

  joinPress(id) {
    if (this.leaving || !id) return;
    if (game.isJoined(id)) {
      if (!game.leavePlatform(id)) {
        feel('deny');
        this.flashHint('حداقل روی یه پلتفرم باید حسابت بمونه');
        return;
      }
      feel('tick');
      click(0.7);
    } else {
      game.joinPlatform(id);
      feel('pick');
      click(0.8);
    }
    this.hint = null;
    this.refresh();
  }

  moneyPress(id) {
    if (this.leaving || !id) return;
    const platform = PLATFORMS.find((p) => p.id === id);
    if (!platform) return;
    if (!game.isJoined(id)) {
      feel('deny');
      this.flashHint('اول روی این پلتفرم حساب بساز');
      return;
    }
    if (!game.isMonetized(id) && !game.canMonetize(id)) {
      feel('deny');
      this.flashHint(`شرط درآمدزایی: ${platform.monetize?.note ?? ''}`);
      return;
    }
    game.toggleMonetize(id);
    feel('pick');
    click(0.8);
    this.hint = null;
    this.refresh();
  }

  /// Where the platform cards sit: under the header and the three doors,
  /// down to the foot of the screen, where the list scrolls.
  region(view) {
    const c = this.contentSize(view);
    const top = c.top + 94;
    const bottom = c.top + c.height - 8;
    const gap = 8;
    const short = view.height < 640;
    const cardH = short ? 136 : 150;
    return { c, top, bottom, gap, cardH };
  }

  refresh() {
    this.hud.refresh();
    this.note.full = this.hint ?? '';
    this.note.setText(this.note.full);
    this.empty.setVisible(PLATFORMS.length === 0);
    this.list.setItems(PLATFORMS);
    this.layout(this.view);
  }

  bindCard(card, platform) {
    card.platform = platform;
    card.compact = true;
    const joined = game.isJoined(platform.id);
    const monetized = game.isMonetized(platform.id);
    const stats = game.statsFor(platform.id);
    const gap = game.monetizeGap(platform);

    card.icon.setTexture(`icon-${platform.icon}`);
    card.icon.setTint(joined ? platform.color : 0x6f6688);
    card.chevron.setTint(platform.color);

    card.badge.setText(joined ? 'حساب داری' : 'حساب نداری');
    card.badge.setColor(joined ? '#4fdc8b' : PAL.inkFaint);
    card.name.setText(platform.name);
    card.name.full = platform.name;
    card.name.setColor(joined ? PAL.ink : PAL.inkDim);

    const rate =
      platform.kind === 'store'
        ? `${fa(platform.perStream)} پول`
        : `${faDecimal(platform.perStream, 3)} پول`;
    card.meta.full = `${platform.modelName} · هر ${platform.unitName} ${rate} · سهم هنرمند ${fa(Math.round((platform.share ?? 1) * 100))}٪`;
    card.meta.setText(card.meta.full);

    // What the account still needs before it can earn, or that it does.
    let status = '';
    let color = PAL.inkFaint;
    if (!joined) {
      status = `شرط درآمدزایی: ${platform.monetize?.note ?? ''}`;
    } else if (monetized) {
      status = 'درآمدزایی فعال';
      color = '#4fdc8b';
    } else if (game.canMonetize(platform.id)) {
      status = 'شرط‌های درآمدزایی کامل شده';
      color = '#ffc94a';
    } else {
      const parts = [];
      if (gap.followers) parts.push(`${faShort(gap.followers)} دنبال‌کننده`);
      if (gap.units) parts.push(`${faShort(gap.units)} ${platform.unitName}`);
      if (gap.tracks) parts.push(`${fa(gap.tracks)} ترک منتشرشده`);
      status = `تا درآمدزایی: ${parts.join(' · ')}`;
      color = '#ffc94a';
    }
    card.status.full = status;
    card.status.setText(status);
    card.status.setColor(color);

    const metrics = platform.metrics ?? ['streams', 'followers', 'earnings'];
    const parts = [`${platform.unitName} ${faShort(stats.units)}`];
    if (metrics.includes('listeners')) parts.push(`شنونده ماهانه ${faShort(stats.listeners)}`);
    if (metrics.includes('followers')) parts.push(`دنبال‌کننده ${faShort(stats.followers)}`);
    parts.push(`درآمد ${faShort(stats.earnings)}`);
    card.stats.full = parts.join(' · ');
    card.stats.setText(card.stats.full);
    card.stats2.full = `درآمد ${faShort(stats.earnings)} · در انتظار تسویه ${faShort(stats.pending)}`;
    card.stats2.setText(card.stats2.full);

    card.join.setText(joined ? 'خروج از حساب' : 'ساخت حساب');
    card.join.setStyleKey(joined ? 'ghost' : 'primary');

    if (!joined) {
      card.money.setText('اول حساب بساز');
      card.money.setStyleKey('ghost');
      card.money.setEnabled(false);
    } else if (monetized) {
      card.money.setText('درآمدزایی فعال');
      card.money.setStyleKey('primary');
      card.money.setEnabled(true);
    } else if (game.canMonetize(platform.id)) {
      card.money.setText('روشن کردن درآمدزایی');
      card.money.setStyleKey('ghost');
      card.money.setEnabled(true);
    } else {
      card.money.setText('شرط‌ها کامل نیست');
      card.money.setStyleKey('ghost');
      card.money.setEnabled(false);
    }
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const region = this.region(view);
    const { c, top, bottom, cardH } = region;
    const cx = view.width / 2;
    const w = c.right - c.left;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);
    this.nav.layout(view);

    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.note.setPosition(c.left, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);
    this.sub.setFontSize(view.width < 340 ? 8.5 : 10);
    this.note.setFontSize(view.width < 340 ? 8 : 9.5);
    this.fit(this.note, this.note.full ?? this.note.text, w * 0.45);

    // The three doors into the rest of the social side.
    const btnGap = 8;
    const btnW = (w - btnGap * 2) / 3;
    const btnY = c.top + 70;
    [this.rivalsBtn, this.feedBtn, this.battleBtn].forEach((btn, i) => {
      btn.setPosition(c.right - btnW / 2 - i * (btnW + btnGap), btnY);
      btn.setSize(btnW, 34);
      btn.text.setFontSize(btnW < 108 ? 8.5 : 10);
    });

    this.empty.place(cx, (top + bottom) / 2, w - 40);
    this.hover.clear();

    if (this.skeleton) {
      this.skeleton.place({ left: c.left, right: c.right, top, bottom }, { kind: 'cards', rowH: cardH });
    }

    this.list.configure({
      top,
      bottom,
      left: c.left,
      right: c.right,
      rowH: cardH,
      gap: region.gap,
      active: true
    });
  }

  layoutCard(card, left, y, w, cardH) {
    const compact = true;
    const joined = game.isJoined(card.platform.id);
    const platform = card.platform;
    card.rect = { left, top: y, width: w, height: cardH, radius: 17 };

    card.gfx.clear();
    glass(card.gfx, left, y, w, cardH, 17, {
      tint: PAL.glass,
      alpha: 0.84,
      edge: joined ? platform.color : PAL.stroke,
      edgeAlpha: joined ? 0.55 : 0.5,
      glow: joined ? platform.color : 0,
      glowAlpha: 0.13
    });
    card.gfx.fillStyle(platform.color, joined ? 0.95 : 0.4);
    card.gfx.fillRoundedRect(left + w - 4, y + 12, 3, cardH - 24, 1.5);

    card.icon.setPosition(left + w - 26, y + 22);
    card.name.setPosition(left + w - 44, y + 22);
    card.name.setFontSize(compact ? 13 : 15);
    card.badge.setPosition(left + 22, y + 22);
    card.chevron.setPosition(left + 8, y + 22);
    // The head of the card opens the app; the buttons below stay separate.
    fitZone(card.openZone, left + w / 2, y + 22, w, 44);

    card.meta.setPosition(left + w - 14, y + 43);
    card.meta.setFontSize(compact ? 8.5 : 10);
    card.status.setPosition(left + w - 14, y + 61);
    card.status.setFontSize(compact ? 8.5 : 10);
    card.stats.setPosition(left + w - 14, y + 79);
    card.stats.setFontSize(compact ? 8.5 : 10);
    card.stats2.setPosition(left + w - 14, y + 97);
    card.stats2.setFontSize(10);
    card.stats2.setVisible(false);

    this.fit(card.name, card.name.full ?? card.name.text, w - 90);
    this.fit(card.meta, card.meta.full ?? card.meta.text, w - 28);
    this.fit(card.status, card.status.full ?? card.status.text, w - 28);
    this.fit(card.stats, card.stats.full ?? card.stats.text, w - 28);

    // The two actions at the foot of the card.
    const actionGap = 8;
    const actionW = (w - 24 - actionGap) / 2;
    const actionY = y + cardH - 25;
    card.join.setPosition(left + w - 12 - actionW / 2, actionY);
    card.join.setSize(actionW, 30);
    card.join.text.setFontSize(actionW < 130 ? 9 : 10.5);
    card.money.setPosition(left + 12 + actionW / 2, actionY);
    card.money.setSize(actionW, 30);
    card.money.text.setFontSize(actionW < 130 ? 8.5 : 9.5);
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
