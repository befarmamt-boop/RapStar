// Making a track, step five and six: the mix and the master. The artist
// picks the mixing engineer, the mastering engineer and the balance the
// mix is built in — a preset that suits the track's genre is the default
// and the genre's own choice, and picking another is allowed. Both
// engineers show their skill, their years and what they charge; doing it
// yourself is free. The report tab reads the whole track from the
// decisions made so far, and the master button finishes the draft.

import { PAL } from '../game/palette.js';
import { game } from '../game/session.js';
import {
  ENGINEERS,
  MASTERING_ENGINEERS,
  MIX_PRESETS,
  engineerById,
  masteringById,
  masteringEngineerSkill,
  mixEngineerSkill,
  mixCoherenceOf,
  mixPresetFit,
  mixPresetFor,
  producerById,
  scoreTrack
} from '../game/engine/production.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa, qualityColor, qualityHex, qualityWord } from '../ui/format.js';
import { feel } from '../ui/feedback.js';
import { click } from '../audio.js';
import { glass } from '../ui/glass.js';

const TABS = [
  { id: 'mix', name: 'میکس' },
  { id: 'master', name: 'مسترینگ' },
  { id: 'report', name: 'گزارش' }
];
const TAB_KEYS = ['Q', 'W', 'E'];
const PRESET_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR'];
const ENGINEER_KEYS = ['A', 'S', 'D'];
const FACTORS = [
  { key: 'production', name: 'بیت و تولید' },
  { key: 'lyrics', name: 'کیفیت ترانه' },
  { key: 'performance', name: 'اجرای خواننده' },
  { key: 'recording', name: 'کیفیت ضبط' },
  { key: 'mix', name: 'کیفیت میکس' },
  { key: 'mastering', name: 'کیفیت مسترینگ' }
];

export class MixScene extends BaseScene {
  constructor() {
    super('Mix');
  }

  create() {
    const draft = game.draft;
    if (!draft || !draft.beatKey || !draft.studioId || !draft.takes?.length) {
      this.scene.start('Record');
      return;
    }
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.hint = null;
    this.hintTimer = null;
    this.tab = 'mix';

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });
    this.saveBtn = this.saveButton();

    this.heading = label(this, 0, 0, 'میکس و مسترینگ', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, '', 10.5, PAL.inkDim).setOrigin(1, 0.5);
    this.moneyText = label(this, 0, 0, '', 10.5, '#ffc94a', '600').setOrigin(0, 0.5);

    // The three tabs: the mix, the master and the whole report.
    this.tabs = TABS.map(
      (tab) =>
        new Button(this, {
          text: tab.name,
          style: 'ghost',
          size: 11.5,
          height: 30,
          radius: 10,
          onPress: () => this.setTab(tab.id)
        })
    );

    // ---- the mix tab: the balance the mix is built in.
    this.presetTitle = label(this, 0, 0, 'پریست میکس', 11, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.presetNote = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0, 0.5);
    this.presets = MIX_PRESETS.map((preset, i) => {
      const cell = {
        preset,
        gfx: this.add.graphics(),
        icon: this.add.image(0, 0, `icon-${preset.icon}`).setDisplaySize(14, 14),
        name: label(this, 0, 0, preset.name, 11.5, PAL.ink, '700').setOrigin(1, 0.5),
        fit: label(this, 0, 0, '', 9, PAL.inkFaint, '600').setOrigin(1, 0.5),
        zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
      };
      cell.zone.setInteractive({ useHandCursor: true });
      cell.zone.on('pointerup', () => this.pickPreset(i));
      return cell;
    });

    // ---- the engineers: skill, years and price, mixed and mastered apart.
    this.mixTitle = label(this, 0, 0, 'مهندس میکس', 11, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.mixRows = ENGINEERS.map((engineer, i) => this.makeEngineerRow(engineer, 'mix', i));
    this.masterTitle = label(this, 0, 0, 'مهندس مسترینگ', 11, PAL.inkDim, '700').setOrigin(1, 0.5);
    this.masterInfo = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0, 0.5);
    this.masterRows = MASTERING_ENGINEERS.map((engineer, i) =>
      this.makeEngineerRow(engineer, 'master', i)
    );

    // The mastering tab's read-out: what the mix came to and what the
    // mastering engineer makes of it.
    this.masterGfx = this.add.graphics();
    this.masterCaption = label(this, 0, 0, 'خروجی مسترینگ', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5);
    this.masterValue = label(this, 0, 0, '—', 28, '#ffc94a', '700').setOrigin(1, 0.5);
    this.masterVerdict = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.masterLines = label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5);

    // ---- the report tab: the whole track read out before it is mastered.
    this.reportGfx = this.add.graphics();
    this.reportCaption = label(this, 0, 0, 'کیفیت تخمینی', 9.5, PAL.inkFaint, '600').setOrigin(1, 0.5);
    this.reportValue = label(this, 0, 0, '—', 28, '#ffc94a', '700').setOrigin(1, 0.5);
    this.reportVerdict = label(this, 0, 0, '', 10, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.reportLines = label(this, 0, 0, '', 9.5, PAL.inkDim, '600').setOrigin(0, 0.5);
    this.factors = FACTORS.map((factor) => ({
      ...factor,
      label: factor.name,
      gfx: this.add.graphics(),
      name: label(this, 0, 0, factor.name, 10, PAL.inkDim, '600').setOrigin(1, 0.5),
      num: label(this, 0, 0, '۰', 11.5, PAL.ink, '700').setOrigin(0, 0.5)
    }));

    // Which parts belong to which tab, so only the open one is on screen.
    this.groups = {
      mix: [
        this.presetTitle,
        this.presetNote,
        this.mixTitle,
        ...this.presets.flatMap((cell) => [cell.gfx, cell.icon, cell.name, cell.fit, cell.zone]),
        ...this.mixRows.flatMap((row) => this.rowParts(row))
      ],
      master: [
        this.masterTitle,
        this.masterInfo,
        this.masterGfx,
        this.masterCaption,
        this.masterValue,
        this.masterVerdict,
        this.masterLines,
        ...this.masterRows.flatMap((row) => this.rowParts(row))
      ],
      report: [
        this.reportGfx,
        this.reportCaption,
        this.reportValue,
        this.reportVerdict,
        this.reportLines,
        ...this.factors.flatMap((cell) => [cell.gfx, cell.name, cell.num])
      ]
    };

    this.note = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);

    this.masterBtn = new Button(this, {
      text: 'مستر کن',
      icon: 'sparkles',
      style: 'ghost',
      size: 16,
      height: 52,
      onPress: () => this.masterPress()
    });

    this.input.keyboard.on('keydown-ESC', () => this.backPress());
    this.input.keyboard.on('keydown-K', () => {
      if (this.leaving) return;
      this.savePress();
    });
    this.input.keyboard.on('keydown-ENTER', () => this.masterPress());
    TAB_KEYS.forEach((key, i) => {
      if (!TABS[i]) return;
      this.input.keyboard.on(`keydown-${key}`, () => this.setTab(TABS[i].id, true));
    });
    PRESET_KEYS.forEach((key, i) => {
      if (!MIX_PRESETS[i]) return;
      this.input.keyboard.on(`keydown-${key}`, () => this.pickPreset(i, true));
    });
    ENGINEER_KEYS.forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => this.pickEngineerByKey(i));
    });

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  makeEngineerRow(engineer, kind, index) {
    const row = {
      engineer,
      kind,
      index,
      gfx: this.add.graphics(),
      name: label(this, 0, 0, engineer.name, 12.5, PAL.ink, '700').setOrigin(1, 0.5),
      tag: label(this, 0, 0, '', 9.5, PAL.inkFaint).setOrigin(1, 0.5),
      price: label(
        this,
        0,
        0,
        engineer.cost > 0 ? `${fa(engineer.cost)} پول` : 'رایگان',
        11,
        engineer.cost > 0 ? '#ffc94a' : '#4fdc8b',
        '700'
      ).setOrigin(0, 0.5),
      pick: label(this, 0, 0, '', 9, '#4fdc8b', '600').setOrigin(0, 0.5),
      zone: this.add.zone(0, 0, 10, 10).setOrigin(0.5)
    };
    row.name.full = engineer.name;
    row.tag.full = '';
    row.zone.setInteractive({ useHandCursor: true });
    row.zone.on('pointerup', () => this.pickEngineer(kind, index));
    return row;
  }

  rowParts(row) {
    return [row.gfx, row.name, row.tag, row.price, row.pick, row.zone];
  }

  setGroupVisible(parts, vis) {
    for (const part of parts) {
      if (!part) continue;
      part.setVisible(vis);
      if (part.input) part.input.enabled = vis;
    }
  }

  setTab(id, viaKey = false) {
    if (this.leaving) return;
    if (this.tab === id) return;
    if (!TABS.some((tab) => tab.id === id)) return;
    this.tab = id;
    this.hint = null;
    feel('tick');
    if (viaKey) click(0.6);
    this.refresh();
  }

  pickPreset(index, viaKey = false) {
    if (this.leaving) return;
    if (viaKey && this.tab !== 'mix') return;
    const preset = MIX_PRESETS[index];
    if (!preset) return;
    const result = game.setMixPreset(preset.id);
    if (!result.ok) {
      feel('deny');
      return;
    }
    feel('pick');
    click(0.8);
    this.hint = null;
    this.refresh();
  }

  pickEngineer(kind, index, viaKey = false) {
    if (this.leaving) return;
    if (viaKey && this.tab !== kind) return;
    const list = kind === 'master' ? MASTERING_ENGINEERS : ENGINEERS;
    const engineer = list[index];
    if (!engineer) return;
    const result =
      kind === 'master' ? game.setMasteringEngineer(engineer.id) : game.setEngineer(engineer.id);
    if (!result.ok) {
      feel('deny');
      this.flashHint(
        kind === 'master' ? 'پول کافی برای این مسترینگ نداری' : 'پول کافی برای این مهندس نداری'
      );
      return;
    }
    feel('pick');
    click(0.8);
    this.hint = null;
    this.refresh();
  }

  pickEngineerByKey(index) {
    if (this.leaving) return;
    if (this.tab === 'master') this.pickEngineer('master', index, true);
    else if (this.tab === 'mix') this.pickEngineer('mix', index, true);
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

  masterPress() {
    if (this.leaving) return;
    const draft = game.draft;
    if (!draft?.engineerId) {
      this.tab = 'mix';
      feel('deny');
      this.flashHint('اول مهندس میکس رو انتخاب کن');
      return;
    }
    if (!draft?.masteringEngineerId) {
      this.tab = 'master';
      feel('deny');
      this.flashHint('حالا مهندس مسترینگ رو انتخاب کن');
      return;
    }
    const result = game.finishDraft();
    if (!result) {
      feel('deny');
      return;
    }
    feel('publish');
    click(1.2);
    this.leaving = true;
    this.scene.start('Result', { result });
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Elements');
  }

  /// Keeps the track in Songs: with the mix and the master both chosen it
  /// is saved completed, and with one still missing it stays in progress.
  /// It can be opened again from the studio to run the master or edit it.
  savePress() {
    if (this.leaving) return;
    this.saveTrack('mix');
  }

  refresh() {
    if (!this.mounted) return;
    this.hud.refresh();
    const draft = game.draft;
    if (!draft) return;
    const beat = game.draftBeat;
    const producer = producerById(draft.producerId);
    const preview = scoreTrack(game, draft);
    const preset = mixPresetFor(draft);
    const presetFit = mixPresetFit(draft);
    const mixCoherence = mixCoherenceOf(draft);
    const chosenMix = Boolean(draft.engineerId);
    const chosenMaster = Boolean(draft.masteringEngineerId);
    const ready = chosenMix && chosenMaster;
    const mixName = chosenMix ? engineerById(draft.engineerId)?.name ?? 'انتخاب نشده' : 'انتخاب نشده';
    const masterName = chosenMaster
      ? masteringById(draft.masteringEngineerId)?.name ?? 'انتخاب نشده'
      : 'انتخاب نشده';

    this.sub.full = `${beat.name} · ${producer.name}`;
    this.moneyText.setText(`پولت: ${fa(game.money)}`);

    this.tabs.forEach((tabBtn, i) => {
      tabBtn.setStyleKey(TABS[i].id === this.tab ? 'primary' : 'ghost');
    });

    // The preset the mix is built in: the selected one's trade-off, or the
    // genre's own recommendation when the artist has not picked one.
    this.presetNote.full = draft.mixPreset
      ? preset.tagline
      : `پیشنهاد ژانر: ${preset.name} · ${preset.tagline}`;

    // Every engineer row reads out their own skill and years.
    for (const row of [...this.mixRows, ...this.masterRows]) {
      const selectedId = row.kind === 'master' ? draft.masteringEngineerId : draft.engineerId;
      const on = selectedId === row.engineer.id;
      const skill =
        row.kind === 'master'
          ? masteringEngineerSkill(game, row.engineer)
          : mixEngineerSkill(game, row.engineer);
      row.name.full = row.engineer.name;
      row.tag.full = row.engineer.self
        ? `مهارت ${fa(skill)}٪ · تجربه‌ی خودت`
        : `مهارت ${fa(skill)}٪ · ${fa(row.engineer.experience)} سال تجربه`;
      row.pick.setText(on ? 'انتخاب شد' : '');
    }

    // The mastering tab reads out the master the mix is fed to.
    this.masterCaption.setText('خروجی مسترینگ');
    this.masterValue.setText(chosenMaster ? fa(preview.mastering) : '—');
    this.masterValue.setColor(chosenMaster ? qualityHex(preview.mastering) : PAL.inkFaint);
    this.masterVerdict.full = chosenMaster
      ? qualityWord(preview.mastering)
      : 'مسترینگ هنوز انتخاب نشده';
    this.masterLines.full =
      `کیفیت میکس: ${chosenMix ? fa(preview.mix) : '—'}\n` +
      `پریست: ${preset.name} · تناسب ${fa(presetFit)}٪ · هماهنگی ${fa(mixCoherence)}٪`;
    this.masterLines.setText(this.masterLines.full);
    this.masterLines.setColor(PAL.inkDim);
    this.masterInfo.full = `کیفیت میکس: ${chosenMix ? fa(preview.mix) : '—'}`;

    // The report tab: the whole track as it stands on these decisions.
    this.reportCaption.setText('کیفیت تخمینی');
    this.reportValue.setText(fa(preview.quality));
    this.reportValue.setColor(qualityHex(preview.quality));
    this.reportVerdict.full = qualityWord(preview.quality);
    this.reportVerdict.setText(this.reportVerdict.full);
    this.reportLines.full =
      `میکس: ${mixName}\n` +
      `مستر: ${masterName}\n` +
      `پریست: ${preset.name} · تناسب ${fa(presetFit)}٪`;
    this.reportLines.setText(this.reportLines.full);
    this.reportLines.setColor(PAL.inkDim);

    this.masterBtn.setText(
      ready ? 'مستر کن' : !chosenMix ? 'اول مهندس میکس رو انتخاب کن' : 'حالا مسترینگ رو انتخاب کن'
    );
    this.masterBtn.setStyleKey(ready ? 'primary' : 'ghost');
    this.masterBtn.setEnabled(true);

    this.note.full = this.hint ?? '';
    this.note.setText(this.note.full);
    this.note.setColor('#ff9a4d');

    this.layout(this.view);
  }

  layout(view) {
    if (!this.mounted || !view) return;
    const draft = game.draft;
    const c = this.contentSize(view);
    const cx = view.width / 2;
    const w = c.right - c.left;
    const short = view.height < 640;
    const narrow = view.width < 340;
    this.width = view.width;
    this.backdrop.layout(view.width, view.height);
    this.hud.layout(view.width);

    this.back.setPosition(c.left + 19, c.top + 18);
    this.saveBtn.setPosition(c.left + 61, c.top + 18);
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.moneyText.setPosition(c.left, c.top + 40);
    this.heading.setFontSize(narrow ? 15 : 17);
    this.moneyText.setFontSize(narrow ? 8.5 : 10.5);
    this.fitText(this.sub, this.sub.full ?? this.sub.text, w * 0.56, narrow ? 8.5 : 10.5, 7.2);

    // The tabs across the top, above everything their tab shows.
    const tabH = short ? 28 : 32;
    const tabY = c.top + (short ? 66 : 72);
    const tabGap = 6;
    const tabW = (w - tabGap * (TABS.length - 1)) / TABS.length;
    this.tabs.forEach((tabBtn, i) => {
      tabBtn.setPosition(c.left + tabW / 2 + i * (tabW + tabGap), tabY);
      tabBtn.setSize(tabW, tabH);
      tabBtn.text.setFontSize(narrow ? 10 : 11.5);
    });

    const btnH = short ? 44 : 52;
    const btnY = c.top + c.height - 10 - btnH / 2;
    this.masterBtn.setPosition(cx, btnY);
    this.masterBtn.setSize(w, btnH);
    this.masterBtn.text.setFontSize(narrow ? 11 : short ? 14 : 16);

    this.note.setPosition(cx, btnY - btnH / 2 - 12);
    this.fitText(this.note, this.note.full ?? '', w, narrow ? 8.5 : 9.5, 7.2);

    const contentTop = tabY + tabH / 2 + (short ? 8 : 12);
    const contentBottom = btnY - btnH / 2 - (short ? 24 : 26);
    const avail = Math.max(0, contentBottom - contentTop);

    const titleH = short ? 16 : 18;
    const engH = short ? 54 : 64;
    const engGap = short ? 5 : 6;
    const blockGap = short ? 10 : 14;

    // Only the open tab's parts are on screen.
    for (const key of Object.keys(this.groups)) {
      this.setGroupVisible(this.groups[key], key === this.tab);
    }

    if (this.tab === 'mix') {
      const presetH = short ? 40 : 46;
      const presetGap = short ? 5 : 6;
      const total =
        titleH + 2 + presetH * 2 + presetGap + blockGap + titleH + 4 + engH * 3 + engGap * 2;
      let y = contentTop + Math.max(0, (avail - total) / 2);
      const preset = mixPresetFor(draft);
      const genre = draft?.genre ?? 'rap';

      this.presetTitle.setPosition(c.right, y + 8);
      this.presetTitle.setFontSize(narrow ? 10 : 11);
      this.presetNote.setPosition(c.left, y + 8);
      this.fitText(this.presetNote, this.presetNote.full ?? '', w * 0.56, narrow ? 8.3 : 9.3, 7);
      y += titleH + 2;

      const presetW = (w - presetGap) / 2;
      this.presets.forEach((cell, i) => {
        const row = Math.floor(i / 2);
        const col = i % 2;
        const x = c.right - presetW - col * (presetW + presetGap);
        const cellY = y + row * (presetH + presetGap);
        const midY = cellY + presetH / 2;
        const on = preset.id === cell.preset.id;
        const fitVal = cell.preset.fit[genre] ?? 55;

        cell.gfx.clear();
        glass(cell.gfx, x, cellY, presetW, presetH, 12, {
          tint: PAL.glass,
          alpha: 0.82,
          edge: on ? PAL.gold : PAL.stroke,
          edgeAlpha: on ? 0.9 : 0.45,
          glow: on ? PAL.gold : 0,
          glowAlpha: 0.14
        });

        cell.icon.setPosition(x + 17, midY);
        cell.icon.setTint(on ? 0xffc94a : PAL.inkFaint);
        cell.icon.setAlpha(on ? 0.95 : 0.6);

        cell.name.setPosition(x + presetW - 10, cellY + presetH * 0.32);
        cell.name.setFontSize(narrow ? 10.5 : 11.5);
        cell.name.setColor(on ? '#ffc94a' : PAL.ink);
        this.fit(cell.name, cell.preset.name, presetW - 36);

        cell.fit.setText(`تناسب ${fa(fitVal)}٪`);
        cell.fit.setPosition(x + presetW - 10, cellY + presetH * 0.7);
        cell.fit.setFontSize(narrow ? 8.3 : 9);
        cell.fit.setColor(fitVal >= 85 ? '#4fdc8b' : fitVal >= 70 ? '#ffc94a' : '#ff6b7a');

        cell.zone.setPosition(x + presetW / 2, midY);
        cell.zone.setSize(presetW, presetH);
        const hit = cell.zone.input?.hitArea;
        if (hit) {
          hit.width = presetW;
          hit.height = presetH;
        }
      });
      y += presetH * 2 + presetGap + blockGap;

      this.mixTitle.setPosition(c.right, y + titleH / 2);
      this.mixTitle.setFontSize(narrow ? 10 : 11);
      y += titleH + 4;
      this.mixRows.forEach((row, i) => {
        this.layoutEngineerRow(row, c, w, y + i * (engH + engGap), engH, narrow);
      });
    } else if (this.tab === 'master') {
      const panelH = short ? 84 : 110;
      const total = titleH + 4 + engH * 3 + engGap * 2 + blockGap + panelH;
      let y = contentTop + Math.max(0, (avail - total) / 2);

      this.masterTitle.setPosition(c.right, y + titleH / 2);
      this.masterTitle.setFontSize(narrow ? 10 : 11);
      this.masterInfo.setPosition(c.left, y + titleH / 2);
      this.fitText(this.masterInfo, this.masterInfo.full ?? '', w * 0.5, narrow ? 8.3 : 9.3, 7);
      y += titleH + 4;
      this.masterRows.forEach((row, i) => {
        this.layoutEngineerRow(row, c, w, y + i * (engH + engGap), engH, narrow);
      });
      y += engH * 3 + engGap * 2 + blockGap;

      this.masterGfx.clear();
      glass(this.masterGfx, c.left, y, w, panelH, 18, {
        tint: PAL.glass,
        alpha: 0.86,
        edge: PAL.gold,
        edgeAlpha: 0.45,
        glow: PAL.violetDeep,
        glowAlpha: 0.2
      });
      this.masterCaption.setPosition(c.right - 16, y + 16);
      this.masterCaption.setFontSize(narrow ? 8.5 : 9.5);
      this.masterValue.setPosition(c.right - 16, y + (short ? 40 : 46));
      this.masterValue.setFontSize(short ? 24 : 30);
      this.masterVerdict.setPosition(c.right - 16, y + panelH - 14);
      this.fitText(
        this.masterVerdict,
        this.masterVerdict.full ?? '',
        w * 0.52,
        narrow ? 8.5 : 10,
        7.2
      );
      this.masterLines.setPosition(c.left + 16, y + panelH / 2);
      this.masterLines.setLineSpacing(short ? 3 : 5);
      this.fitText(this.masterLines, this.masterLines.full ?? '', w - 32 - 92, narrow ? 8.2 : 9.3, 6.8);
    } else {
      const panelH = short ? 96 : 112;
      const cellH = short ? 30 : 36;
      const fGap = short ? 5 : 6;
      const total = panelH + blockGap + cellH * 3 + fGap * 2;
      let y = contentTop + Math.max(0, (avail - total) / 2);
      const preview = draft ? scoreTrack(game, draft) : null;

      this.reportGfx.clear();
      glass(this.reportGfx, c.left, y, w, panelH, 18, {
        tint: PAL.glass,
        alpha: 0.86,
        edge: PAL.gold,
        edgeAlpha: 0.45,
        glow: PAL.violetDeep,
        glowAlpha: 0.2
      });
      this.reportCaption.setPosition(c.right - 16, y + 16);
      this.reportCaption.setFontSize(narrow ? 8.5 : 9.5);
      this.reportValue.setPosition(c.right - 16, y + (short ? 42 : 48));
      this.reportValue.setFontSize(short ? 26 : 32);
      this.reportVerdict.setPosition(c.right - 16, y + panelH - 14);
      this.reportVerdict.setFontSize(narrow ? 8.5 : 10);
      this.reportLines.setPosition(c.left + 16, y + panelH / 2);
      this.reportLines.setLineSpacing(short ? 3 : 5);
      this.fitText(this.reportLines, this.reportLines.full ?? '', w - 32 - 84, narrow ? 8.2 : 9.3, 6.8);
      y += panelH + blockGap;

      const cellW = (w - fGap) / 2;
      this.factors.forEach((cell, i) => {
        const row = Math.floor(i / 2);
        const col = i % 2;
        const x = c.right - cellW - col * (cellW + fGap);
        const cellY = y + row * (cellH + fGap);
        const value = Math.max(0, Math.min(100, Math.round(Number(preview?.[cell.key]) || 0)));
        const pct = value / 100;

        cell.gfx.clear();
        glass(cell.gfx, x, cellY, cellW, cellH, 10, {
          tint: PAL.glass,
          alpha: 0.82,
          lift: false,
          sheen: cellH > 27
        });
        cell.gfx.fillStyle(PAL.panelDeep, 0.9);
        cell.gfx.fillRoundedRect(x + 3, cellY + cellH - 4, cellW - 6, 2.5, 1.25);
        if (pct > 0) {
          cell.gfx.fillStyle(qualityColor(value), 1);
          cell.gfx.fillRoundedRect(
            x + 3,
            cellY + cellH - 4,
            Math.max(2.5, (cellW - 6) * pct),
            2.5,
            1.25
          );
        }

        cell.name.setPosition(x + cellW - 9, cellY + (cellH - 3) / 2);
        cell.name.setFontSize(narrow ? 8.8 : 10);
        this.fit(cell.name, cell.label, cellW - 38);
        cell.num.setPosition(x + 9, cellY + (cellH - 3) / 2);
        cell.num.setFontSize(narrow ? 9.5 : 11.5);
        cell.num.setText(fa(value));
        cell.num.setColor(qualityHex(value));
      });
    }
  }

  layoutEngineerRow(row, c, w, y, rowH, narrow) {
    const draft = game.draft;
    const selectedId = row.kind === 'master' ? draft?.masteringEngineerId : draft?.engineerId;
    const on = selectedId === row.engineer.id;
    const midY = y + rowH / 2;

    row.gfx.clear();
    glass(row.gfx, c.left, y, w, rowH, 14, {
      tint: PAL.glass,
      alpha: 0.82,
      edge: on ? PAL.gold : PAL.stroke,
      edgeAlpha: on ? 0.9 : 0.5,
      glow: on ? PAL.gold : 0,
      glowAlpha: 0.14
    });

    row.name.setPosition(c.right - 13, midY - (narrow ? 7 : 8));
    row.name.setFontSize(narrow ? 11 : 12.5);
    row.name.setColor(on ? '#ffc94a' : PAL.ink);
    this.fit(row.name, row.name.full ?? row.engineer.name, w - 88);

    row.tag.setPosition(c.right - 13, midY + (narrow ? 8 : 10));
    row.tag.setFontSize(narrow ? 8.2 : 9.3);
    this.fit(row.tag, row.tag.full ?? '', w - 88);

    row.price.setPosition(c.left + 13, midY - (narrow ? 7 : 9));
    row.price.setFontSize(narrow ? 9.5 : 10.5);

    row.pick.setPosition(c.left + 13, midY + (narrow ? 8 : 10));
    row.pick.setFontSize(narrow ? 8.2 : 8.8);

    row.zone.setPosition(c.left + w / 2, midY);
    row.zone.setSize(w, rowH);
    const hit = row.zone.input?.hitArea;
    if (hit) {
      hit.width = w;
      hit.height = rowH;
    }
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
