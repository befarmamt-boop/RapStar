// The moment after the release: the art, the numbers it starts with, and the
// way back to the studio. Nothing here changes the career — the track is
// already in it.

import { PAL } from '../game/palette.js';
import { platformById } from '../game/data.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { glass } from '../ui/glass.js';
import { fa, qualityWord, qualityColor, qualityHex } from '../ui/format.js';

const FONT = '-apple-system, BlinkMacSystemFont, system-ui, sans-serif';

export class ReleasedScene extends BaseScene {
  constructor() {
    super('Released');
  }

  create() {
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;

    this.track = game.lastPublish ?? game.latestTrack ?? null;
    const color = this.track ? qualityColor(this.track.quality) : PAL.gold;

    this.kicker = this.add
      .text(0, 0, 'روی هواست', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: '600',
        color: '#ffc94a'
      })
      .setOrigin(0.5);

    this.title = this.add
      .text(0, 0, this.track ? this.track.title : '', {
        fontFamily: FONT,
        fontSize: '26px',
        fontStyle: '700',
        color: this.track ? qualityHex(this.track.quality) : PAL.ink,
        align: 'center'
      })
      .setOrigin(0.5);

    const credit = this.track
      ? [
          this.track.beatName,
          this.track.producerName ? `از ${this.track.producerName}` : '',
          this.track.featureName ? `همکاری با ${this.track.featureName}` : ''
        ]
          .filter(Boolean)
          .join(' · ')
      : '';
    this.beatLine = label(this, 0, 0, credit, 11, PAL.inkDim).setOrigin(
      0.5
    );

    // Where the track actually went out: the platforms picked at release.
    const wentTo = ((this.track && this.track.platforms) || [])
      .map((id) => platformById(id))
      .filter(Boolean);
    this.platformLine = label(
      this,
      0,
      0,
      wentTo.length ? `روی ${wentTo.map((p) => p.name).join('، ')}` : '',
      10,
      PAL.inkDim,
      '600'
    ).setOrigin(0.5);
    this.wentTo = wentTo;

    this.cover = this.add.graphics();
    this.coverColor = color;

    this.stats = [
      { key: 'کیفیت', value: this.track ? fa(this.track.quality) : '۰' },
      { key: 'قافیه', value: this.track ? fa(this.track.rhyme) : '۰' },
      { key: 'فلو', value: this.track ? fa(this.track.flow) : '۰' }
    ].map((row) => ({
      ...row,
      gfx: this.add.graphics(),
      num: label(this, 0, 0, row.value, 19, PAL.ink, '700').setOrigin(0.5),
      cap: label(this, 0, 0, row.key, 10, PAL.inkFaint).setOrigin(0.5)
    }));

    this.verdict = label(
      this,
      0,
      0,
      this.track ? qualityWord(this.track.quality) : '',
      12,
      PAL.inkDim,
      '600'
    ).setOrigin(0.5);

    this.note = this.add
      .text(0, 0, 'از فردا استریم‌ها شروع می‌شن.\nتوی استودیو «هفته بعد» رو بزن.', {
        fontFamily: FONT,
        fontSize: '11px',
        color: PAL.inkFaint,
        align: 'center',
        lineSpacing: 6
      })
      .setOrigin(0.5);

    this.done = new Button(this, {
      text: 'برگرد به استودیو',
      icon: 'arrow-right',
      style: 'primary',
      size: 16,
      height: 54,
      onPress: () => this.go('Studio')
    });

    this.input.keyboard.on('keydown-ENTER', () => this.go('Studio'));
    this.input.keyboard.on('keydown-SPACE', () => this.go('Studio'));

    this.applyView(this.scale.gameSize);
    this.animateIn();
  }

  animateIn() {
    this.title.setAlpha(0);
    this.tweens.add({
      targets: this.title,
      alpha: 1,
      duration: 420,
      ease: 'Cubic.easeOut'
    });
    this.stats.forEach((stat, i) => {
      stat.num.setAlpha(0);
      stat.cap.setAlpha(0);
      this.tweens.add({
        targets: [stat.num, stat.cap],
        alpha: { from: 0, to: 1 },
        delay: 160 + i * 90,
        duration: 320
      });
    });
  }

  layout(gameSize) {
    if (!this.mounted) return;
    this.width = gameSize.width;
    const c = this.contentSize(gameSize);
    const cx = gameSize.width / 2;
    this.backdrop.layout(gameSize.width, gameSize.height);
    this.hud.layout(gameSize.width);

    const barTop = c.top + c.height - 80;
    const top = c.top + 10;

    // The record shrinks so the whole column still fits when the panel is
    // short, and the block below it is centred in what is left.
    const need = 30 + 60 + 78 + 56 + 74 + 44 + 16;
    const cover = Math.max(56, Math.min(150, barTop - top - need));
    const slack = Math.max(0, barTop - top - need - cover);
    this.coverX = cx - cover / 2;
    this.coverY = top + 30 + Math.min(slack * 0.5, 26);
    this.drawCover(cover);

    this.kicker.setPosition(cx, top + 10);

    this.title.setPosition(cx, this.coverY + cover + 28);
    this.title.setWordWrapWidth(c.right - c.left);
    this.title.setFontSize(gameSize.width < 330 ? 21 : 26);

    this.beatLine.setPosition(cx, this.coverY + cover + 58);

    this.platformLine.setPosition(cx, this.coverY + cover + 76);
    this.platformLine.setVisible(this.wentTo.length > 0);

    const statTop = this.coverY + cover + 90;
    const gap = 7;
    const w = (c.right - c.left - gap * 2) / 3;
    this.stats.forEach((stat, i) => {
      const x = c.right - w - i * (w + gap);
      stat.gfx.clear();
      glass(stat.gfx, x, statTop, w, 56, 13, {
        tint: PAL.glass,
        alpha: 0.82,
        lift: false
      });
      stat.num.setPosition(x + w / 2, statTop + 22);
      stat.cap.setPosition(x + w / 2, statTop + 42);
    });

    this.verdict.setPosition(cx, statTop + 74);
    this.note.setPosition(cx, Math.min(barTop - 34, statTop + 112));

    this.done.setPosition(cx, barTop + 28);
    this.done.setSize(c.right - c.left, 54);
  }

  drawCover(cover) {
    const x = this.coverX;
    const y = this.coverY;
    const cx = x + cover / 2;
    const cy = y + cover / 2;
    const color = this.coverColor;

    this.cover.clear();
    this.cover.fillStyle(PAL.panelAlt, 1);
    this.cover.fillRoundedRect(x, y, cover, cover, 18);
    this.cover.fillStyle(color, 0.14);
    this.cover.fillRoundedRect(x, y, cover, cover, 18);

    // A record: grooves, a label and the spindle hole.
    this.cover.lineStyle(1, color, 0.18);
    for (let i = 1; i <= 4; i += 1) {
      this.cover.strokeCircle(cx, cy, cover * (0.16 + i * 0.075));
    }
    this.cover.fillStyle(color, 0.9);
    this.cover.fillCircle(cx, cy, cover * 0.13);
    this.cover.fillStyle(PAL.bg, 1);
    this.cover.fillCircle(cx, cy, cover * 0.035);

    this.cover.lineStyle(2, color, 0.8);
    this.cover.strokeRoundedRect(x, y, cover, cover, 18);
  }
}