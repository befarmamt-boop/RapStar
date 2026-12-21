// Step six: the finished track. The dial is the overall track quality and
// the cells underneath show the six things that made it — the vocal
// performance, the lyrics, the beat and its production, the recording,
// the mix and the mastering. Then the choice: save it in Songs (no
// platform and no album asked for), send it to Release Management where
// it goes out on the platforms picked there, or go back and rewrite.

import { PAL } from '../game/palette.js';
import { featureById, moodById, producerById, topicById } from '../game/engine/production.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, qualityColor, qualityHex, qualityWord } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { glass } from '../ui/glass.js';

const FONT = '-apple-system, BlinkMacSystemFont, system-ui, sans-serif';
const FACTORS = [
  { key: 'production', name: 'بیت و تولید' },
  { key: 'lyrics', name: 'کیفیت ترانه' },
  { key: 'performance', name: 'اجرای خواننده' },
  { key: 'recording', name: 'کیفیت ضبط' },
  { key: 'mix', name: 'کیفیت میکس' },
  { key: 'mastering', name: 'کیفیت مسترینگ' }
];

export class ResultScene extends BaseScene {
  constructor() {
    super('Result');
  }

  create() {
    const draft = game.draft;
    if (!draft || !draft.result || !draft.beatKey) {
      this.scene.start('Studio');
      return;
    }

    this.mountChrome();
    this.mounted = true;
    this.leaving = false;

    this.result = draft.result;
    this.beat = game.draftBeat;
    this.bars = (draft.bars ?? []).slice();

    this.heading = label(this, 0, 0, 'ترکت آماده‌ست', 19, PAL.ink, '700').setOrigin(0.5);
    const producer = producerById(draft.producerId);
    const mood = moodById(draft.moodId);
    const topic = topicById(draft.topicId);
    const parts = [this.beat.name, producer.name];
    if (mood) parts.push(mood.name);
    if (topic) parts.push(topic.name);
    const feature = featureById(game, draft.featureId);
    if (feature) parts.push(`با ${feature.name}`);
    this.beatLine = label(this, 0, 0, parts.join(' · '), 10.5, PAL.inkDim).setOrigin(0.5);

    this.dial = this.add.graphics();
    this.scoreText = this.add
      .text(0, 0, fa(this.result.quality), {
        fontFamily: FONT,
        fontSize: '44px',
        fontStyle: '700',
        color: qualityHex(this.result.quality)
      })
      .setOrigin(0.5);

    this.verdictText = `کیفیت کلی · ${qualityWord(this.result.quality)}`;
    this.verdict = label(this, 0, 0, this.verdictText, 12.5, PAL.ink, '600').setOrigin(0.5);

    // The six parts of the report, read out one by one.
    this.factors = FACTORS.map((factor) => ({
      ...factor,
      value: Math.max(0, Math.min(100, Math.round(Number(this.result[factor.key]) || 0))),
      gfx: this.add.graphics(),
      name: label(this, 0, 0, factor.name, 10, PAL.inkDim, '600').setOrigin(1, 0.5),
      num: label(this, 0, 0, fa(this.result[factor.key] ?? 0), 11.5, PAL.ink, '700').setOrigin(0, 0.5)
    }));

    // What was written: the verse, and the hook under it when there is one.
    const lines = this.bars.map((bar) => bar.t);
    if (draft.hook?.t) lines.push(`هوک: ${draft.hook.t}`);
    this.lyricLines = lines.map((text, i) => ({
      text: label(this, 0, 0, text, 10.5, i >= this.bars.length ? '#ffc94a' : PAL.inkDim, i >= this.bars.length ? '600' : '').setOrigin(
        1,
        0.5
      ),
      full: text,
      num: label(this, 0, 0, fa(i + 1), 9, PAL.inkFaint, '700').setOrigin(0.5)
    }));

    // Where it goes out is picked in Release Management: here the release
    // button saves the track as ready for release and opens that stage with
    // the track already picked.
    this.release = new Button(this, {
      text: 'انتشار',
      icon: 'sparkles',
      style: 'ghost',
      size: 13,
      height: 52,
      onPress: () => this.releasePress()
    });

    this.saveBtn = new Button(this, {
      text: 'ذخیره',
      icon: 'save',
      style: 'primary',
      size: 12,
      height: 52,
      radius: 13,
      onPress: () => this.savePress()
    });

    this.rewrite = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 46,
      height: 52,
      radius: 14,
      onPress: () => this.rewritePress()
    });

    this.input.keyboard.on('keydown-ENTER', () => this.releasePress());
    this.input.keyboard.on('keydown-SPACE', () => this.releasePress());
    this.input.keyboard.on('keydown-K', () => this.savePress());
    this.input.keyboard.on('keydown-ESC', () => this.go('Mix'));

    this.applyView(this.scale.gameSize);
    this.animateIn();
  }

  animateIn() {
    this.scoreText.setScale(0.6);
    this.tweens.add({
      targets: this.scoreText,
      scale: 1,
      duration: 420,
      ease: 'Back.easeOut'
    });
    this.tweens.add({
      targets: this.saveBtn.gfx,
      alpha: { from: 0.4, to: 1 },
      duration: 380,
      delay: 120
    });
  }

  /// Saves the track as ready for release and opens Release Management
  /// with it picked, where the release is put together and sent out.
  releasePress() {
    if (this.leaving) return;
    const draft = game.draft;
    if (draft) draft.stage = 'result';
    const track = game.saveDraft('ready');
    if (!track) {
      feel('deny');
      return;
    }
    feel('pick');
    this.leaving = true;
    this.scene.start('ReleaseManage', { from: 'Studio', pick: [track.id] });
  }

  /// Saves the finished track in Songs as ready for release — no platform
  /// is picked and no album is asked for. It goes out when it is released
  /// later from the studio, a day or a year from now.
  savePress() {
    if (this.leaving) return;
    const draft = game.draft;
    if (draft) draft.stage = 'result';
    const track = game.saveDraft('ready');
    if (!track) {
      feel('deny');
      return;
    }
    feel('publish');
    this.leaving = true;
    this.scene.start('Studio', { tab: 'songs' });
  }

  rewritePress() {
    if (this.leaving) return;
    game.writeDraft({});
    this.go('Write');
  }

  layout(gameSize) {
    if (!this.mounted) return;
    this.width = gameSize.width;
    const c = this.contentSize(gameSize);
    const cx = gameSize.width / 2;
    const w = c.right - c.left;
    const short = gameSize.height < 640;
    this.backdrop.layout(gameSize.width, gameSize.height);
    this.hud.layout(gameSize.width);

    const top = c.top + (short ? 2 : 6);
    this.heading.setPosition(cx, top + 10);
    this.heading.setFontSize(gameSize.width < 330 ? 16 : 18);
    this.beatLine.setPosition(cx, top + 29);
    this.beatLine.setFontSize(gameSize.width < 330 ? 8.5 : 10.5);

    const dialR = Math.max(26, Math.min(short ? 30 : 44, w * 0.13));
    this.dialX = cx;
    this.dialY = top + (short ? 28 : 44) + dialR;
    this.dialR = dialR;
    this.drawDial();

    this.scoreText.setPosition(cx, this.dialY - 1);
    this.scoreText.setFontSize(Math.round(dialR * 0.92));

    const verdictY = this.dialY + dialR + (short ? 12 : 16);
    this.verdict.setPosition(cx, verdictY);
    this.verdict.setFontSize(short ? 10.5 : 12.5);
    this.fit(this.verdict, this.verdictText, w);

    // The six parts of the report, two to a row.
    const fTop = verdictY + (short ? 10 : 16);
    const fGap = short ? 4 : 6;
    const cols = 2;
    const cellW = (w - fGap) / cols;
    const cellH = short ? 24 : 30;
    this.factors.forEach((cell, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = c.right - cellW - col * (cellW + fGap);
      const y = fTop + row * (cellH + fGap);
      const pct = cell.value / 100;

      cell.gfx.clear();
      glass(cell.gfx, x, y, cellW, cellH, 10, {
        tint: PAL.glass,
        alpha: 0.82,
        lift: false,
        sheen: cellH > 27
      });
      cell.gfx.fillStyle(PAL.panelDeep, 0.9);
      cell.gfx.fillRoundedRect(x + 3, y + cellH - 4, cellW - 6, 2.5, 1.25);
      if (pct > 0) {
        cell.gfx.fillStyle(qualityColor(cell.value), 1);
        cell.gfx.fillRoundedRect(x + 3, y + cellH - 4, Math.max(2.5, (cellW - 6) * pct), 2.5, 1.25);
      }

      cell.name.setPosition(x + cellW - 9, y + (cellH - 3) / 2);
      cell.num.setPosition(x + 9, y + (cellH - 3) / 2);
      cell.num.setColor(qualityHex(cell.value));
    });
    const fRows = Math.ceil(this.factors.length / cols);
    const fBottom = fTop + fRows * (cellH + fGap);

    // The buttons at the foot, with the track's lines above them.
    const buttonH = short ? 42 : 52;
    const buttonY = c.top + c.height - 10 - buttonH / 2;
    const rewriteW = short ? 42 : 46;
    const keepW = Math.min(118, w * 0.34);
    const releaseW = w - rewriteW - keepW - 16;

    this.rewrite.setPosition(c.left + rewriteW / 2, buttonY);
    this.rewrite.setSize(rewriteW, buttonH);
    this.saveBtn.setPosition(c.left + rewriteW + 8 + keepW / 2, buttonY);
    this.saveBtn.setSize(keepW, buttonH);
    this.saveBtn.text.setFontSize(keepW < 108 ? 10.5 : 12);
    this.release.setPosition(c.right - releaseW / 2, buttonY);
    this.release.setSize(releaseW, buttonH);
    this.release.text.setFontSize(releaseW < 150 ? 11.5 : 13);

    // What is left between the factors and the buttons holds the lines.
    const areaTop = fBottom + 4;
    const areaBottom = buttonY - buttonH / 2 - 10;
    const lineH = Math.min(short ? 15 : 21, Math.max(0, (areaBottom - areaTop) / Math.max(1, this.lyricLines.length)));
    const showLyrics = lineH >= 12;

    this.lyricLines.forEach((line, i) => {
      const y = areaTop + i * lineH + lineH / 2;
      line.text.setVisible(showLyrics);
      line.num.setVisible(showLyrics);
      if (!showLyrics) return;
      line.text.setPosition(c.right - 12, y);
      line.num.setPosition(c.left + 12, y);
      line.text.setFontSize(short ? 9.5 : 10.5);
      this.fit(line.text, line.full, w - 44);
    });
  }

  drawDial() {
    const r = this.dialR;
    const pct = Math.max(0, Math.min(1, this.result.quality / 100));
    this.dial.clear();
    this.dial.lineStyle(Math.max(5, Math.round(r * 0.18)), PAL.panelAlt, 1);
    this.dial.strokeCircle(this.dialX, this.dialY, r);
    this.dial.lineStyle(Math.max(5, Math.round(r * 0.18)), qualityColor(this.result.quality), 1);
    this.dial.beginPath();
    this.dial.arc(this.dialX, this.dialY, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct, false);
    this.dial.strokePath();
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
