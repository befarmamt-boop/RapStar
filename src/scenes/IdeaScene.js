// Making a track, step one: the idea. The genre, the mood the room feels,
// what the song is about and the tempo it runs at. Every one of them pulls
// the finished track's quality one way or the other when it meets the beat.

import { PAL } from '../game/palette.js';
import { GENRES, genreById } from '../game/data.js';
import { MOODS, TEMPOS, TOPICS } from '../game/engine/production.js';
import { game } from '../game/session.js';
import { BaseScene } from './BaseScene.js';
import { Button, label } from '../ui/Button.js';
import { fa } from '../ui/format.js';
import { feel } from '../ui/feedback.js';

export class IdeaScene extends BaseScene {
  constructor() {
    super('Idea');
  }

  create() {
    if (!game.draft) game.newDraft();
    this.mountChrome();
    this.mounted = true;
    this.leaving = false;
    this.hint = null;

    const draft = game.draft;
    this.pick = {
      genre: genreById(draft.genre) ? draft.genre : genreById(game.genre) ? game.genre : 'rap',
      moodId: draft.moodId ?? null,
      topicId: draft.topicId ?? null,
      tempoId: draft.tempoId ?? null
    };

    this.back = new Button(this, {
      icon: 'chevron-right',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.backPress()
    });

    this.heading = label(this, 0, 0, 'ایده‌ی آهنگ', 17, PAL.ink, '700').setOrigin(1, 0.5);
    this.sub = label(this, 0, 0, 'ژانر، حال‌وهوا، موضوع و سرعت رو انتخاب کن.', 10.5, PAL.inkDim).setOrigin(
      1,
      0.5
    );

    this.genreTitle = label(this, 0, 0, 'ژانر', 11, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.genreChips = GENRES.map(
      (genre) =>
        new Button(this, {
          text: genre.tag,
          style: 'ghost',
          size: 10.5,
          height: 34,
          radius: 10,
          onPress: () => this.pickChip('genre', genre.id)
        })
    );

    this.moodTitle = label(this, 0, 0, 'حال‌وهوا', 11, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.moodChips = MOODS.map(
      (mood) =>
        new Button(this, {
          text: mood.name,
          style: 'ghost',
          size: 10.5,
          height: 34,
          radius: 10,
          onPress: () => this.pickChip('moodId', mood.id)
        })
    );

    this.topicTitle = label(this, 0, 0, 'موضوع', 11, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.topicChips = TOPICS.map(
      (topic) =>
        new Button(this, {
          text: topic.name,
          style: 'ghost',
          size: 10.5,
          height: 34,
          radius: 10,
          onPress: () => this.pickChip('topicId', topic.id)
        })
    );

    this.tempoTitle = label(this, 0, 0, 'سرعت و ریتم', 11, PAL.inkDim, '600').setOrigin(1, 0.5);
    this.tempoChips = TEMPOS.map(
      (tempo) =>
        new Button(this, {
          text: `${tempo.name} ${fa(tempo.bpm)}`,
          style: 'ghost',
          size: 10,
          height: 34,
          radius: 10,
          onPress: () => this.pickChip('tempoId', tempo.id)
        })
    );

    this.next = new Button(this, {
      text: 'ادامه · انتخاب بیت',
      icon: 'chevron-left',
      style: 'primary',
      size: 15,
      height: 50,
      onPress: () => this.nextPress()
    });

    this.note = label(this, 0, 0, '', 9.5, PAL.inkFaint, '600').setOrigin(0.5);

    this.input.keyboard.on('keydown-ENTER', () => this.nextPress());
    this.input.keyboard.on('keydown-ESC', () => this.backPress());

    this.applyView(this.scale.gameSize);
    this.refresh();
  }

  backPress() {
    if (this.leaving) return;
    this.leaving = true;
    feel('tick');
    this.scene.start('Studio');
  }

  pickChip(key, id) {
    if (this.leaving) return;
    if (this.pick[key] === id) return;
    this.pick[key] = id;
    this.hint = null;
    feel('tick');
    this.refresh();
  }

  nextPress() {
    if (this.leaving) return;
    const missing = !this.pick.moodId
      ? 'حال‌وهوا'
      : !this.pick.topicId
        ? 'موضوع'
        : !this.pick.tempoId
          ? 'سرعت و ریتم'
          : null;
    if (missing) {
      feel('deny');
      this.hint = `${missing} رو هم انتخاب کن`;
      this.refresh();
      return;
    }
    game.setIdea(this.pick);
    feel('pick');
    this.leaving = true;
    this.scene.start('BeatPick');
  }

  refresh() {
    this.hud.refresh();

    this.genreChips.forEach((chip, i) =>
      chip.setStyleKey(GENRES[i].id === this.pick.genre ? 'primary' : 'ghost')
    );
    this.moodChips.forEach((chip, i) =>
      chip.setStyleKey(MOODS[i].id === this.pick.moodId ? 'primary' : 'ghost')
    );
    this.topicChips.forEach((chip, i) =>
      chip.setStyleKey(TOPICS[i].id === this.pick.topicId ? 'primary' : 'ghost')
    );
    this.tempoChips.forEach((chip, i) =>
      chip.setStyleKey(TEMPOS[i].id === this.pick.tempoId ? 'primary' : 'ghost')
    );

    const ready = this.pick.moodId && this.pick.topicId && this.pick.tempoId;
    this.note.full =
      this.hint ?? (ready ? '' : 'هر چیزی که انتخاب کنی، وقتی به بیت بخوره کیفیت رو بالاتر می‌بره.');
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
    this.heading.setPosition(c.right, c.top + 18);
    this.sub.setPosition(c.right, c.top + 40);
    this.heading.setFontSize(view.width < 340 ? 15 : 17);
    this.sub.setFontSize(view.width < 340 ? 9 : 10.5);

    const btnH = short ? 44 : 50;
    const btnY = c.top + c.height - 10 - btnH / 2;
    this.next.setPosition(cx, btnY);
    this.next.setSize(w, btnH);
    this.next.text.setFontSize(view.width < 340 ? 13 : 15);

    this.note.setPosition(cx, btnY - btnH / 2 - 13);
    this.note.setFontSize(view.width < 340 ? 8.5 : 9.5);
    this.fit(this.note, this.note.full ?? this.note.text, w);

    const chipH = short ? 28 : 34;
    const gap = 6;
    const titleH = short ? 16 : 18;
    const blockGap = short ? 8 : 12;

    const blocks = [
      { title: this.genreTitle, chips: this.genreChips, cols: 4, count: GENRES.length },
      { title: this.moodTitle, chips: this.moodChips, cols: 5, count: MOODS.length },
      { title: this.topicTitle, chips: this.topicChips, cols: 5, count: TOPICS.length },
      { title: this.tempoTitle, chips: this.tempoChips, cols: 4, count: TEMPOS.length }
    ];
    const heightOf = (block) =>
      titleH +
      Math.ceil(block.count / block.cols) * chipH +
      (Math.ceil(block.count / block.cols) - 1) * gap +
      blockGap;
    const total = blocks.reduce((sum, block) => sum + heightOf(block), 0);

    const top = c.top + 52;
    const bottom = btnY - btnH / 2 - 26;
    let y = top + Math.max(0, (bottom - top - total) / 2);

    for (const block of blocks) {
      block.title.setPosition(c.right, y + titleH / 2);
      const chipW = (w - gap * (block.cols - 1)) / block.cols;
      block.chips.forEach((chip, i) => {
        const row = Math.floor(i / block.cols);
        const col = i % block.cols;
        const x = c.right - chipW / 2 - col * (chipW + gap);
        const cy = y + titleH + row * (chipH + gap) + chipH / 2;
        chip.setPosition(x, cy);
        chip.setSize(chipW, chipH);
        chip.text.setFontSize(chipW < 76 ? 9 : 10.5);
        this.fitChip(chip, chip.text.text, chipW - 12);
      });
      y += heightOf(block);
    }
  }

  /// Shrinks a label that does not fit its chip rather than let it spill.
  fitChip(chip, text, maxW) {
    chip.text.setFontSize(text.length > 12 ? 8.5 : 10.5);
    if (chip.text.width <= maxW) return;
    let size = 10.5;
    while (size > 7 && chip.text.width > maxW) {
      size -= 0.5;
      chip.text.setFontSize(size);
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
