// Making a track: the idea (genre, mood, topic, tempo), the beat bought from
// a producer, the writing (intro, verse, hook, bridge, outro), the studio and
// its takes, and the mix and master. Every choice feeds the final quality —
// the beat, the lyrics, the performance, the recording, the mix, how well the
// pieces fit together and how original it is — while luck only nudges it.

import { BEATS, beatById } from '../data.js';
import { BEATMAKERS, featuredById } from '../industry.js';
import { makeRng } from './chance.js';
import { scoreLyrics } from '../scoring.js';

export const FEATURE_SHARE = 0.2;
export const MAX_TAKES = 5;

// The optional extras a track can carry. None of them is required: a track
// with no extra at all is still a whole track, and a track without Ad-libs
// can be just as great. Each one only helps or hurts as much as it fits the
// genre and stays in tune with the rest of the track.
export const TRACK_EXTRAS = [
  { id: 'adlibs', name: 'Ad-libs', weight: 1.15 },
  { id: 'backing', name: 'Backing Vocals', weight: 1.0 },
  { id: 'layers', name: 'Vocal Layers', weight: 1.1 },
  { id: 'intro', name: 'Intro', weight: 0.85 },
  { id: 'outro', name: 'Outro', weight: 0.85 },
  { id: 'harmonies', name: 'Additional Harmonies', weight: 1.0 }
];

// The space a track sits in: dry is always allowed and costs nothing.
export const REVERBS = [
  { id: 'dry', name: 'بدون' },
  { id: 'room', name: 'اتاق' },
  { id: 'plate', name: 'صفحه‌ای' },
  { id: 'hall', name: 'سالنی' }
];

export const DELAYS = [
  { id: 'dry', name: 'بدون' },
  { id: 'slap', name: 'کوتاه' },
  { id: 'quarter', name: 'ربع' },
  { id: 'long', name: 'بلند' }
];

export function defaultExtras() {
  return {
    adlibs: false,
    backing: false,
    layers: false,
    intro: false,
    outro: false,
    harmonies: false
  };
}

export function defaultFx() {
  return { reverb: 'dry', delay: 'dry' };
}

// What a song can be about, and how the room feels while it plays.
export const MOODS = [
  { id: 'night', name: 'شب‌گرد', icon: 'moon', color: 0x9b6bff, beats: ['trap', 'drill'] },
  { id: 'hype', name: 'هایپ', icon: 'flame', color: 0xff4d8d, beats: ['trap', 'drill', 'street'] },
  { id: 'chill', name: 'آروم', icon: 'cloud', color: 0x4fe3ff, beats: ['lofi', 'street'] },
  { id: 'sad', name: 'دلگیر', icon: 'cloud', color: 0x8fb4ff, beats: ['lofi'] },
  { id: 'flex', name: 'فخر', icon: 'crown', color: 0xffc94a, beats: ['street', 'trap'] }
];

export const TOPICS = [
  { id: 'street', name: 'خیابان', icon: 'house', color: 0xffc94a },
  { id: 'love', name: 'عشق', icon: 'heart', color: 0xff4d8d },
  { id: 'money', name: 'پول', icon: 'banknote', color: 0x4fdc8b },
  { id: 'lonely', name: 'تنهایی', icon: 'cloud', color: 0x8fb4ff },
  { id: 'party', name: 'مهمانی', icon: 'party-popper', color: 0xff9a4d }
];

// The tempo the idea asks for. The closer the beat runs to it, the tighter
// the pieces sit together.
export const TEMPOS = [
  { id: 'slow', name: 'آروم', bpm: 78 },
  { id: 'mid', name: 'متوسط', bpm: 100 },
  { id: 'fast', name: 'تند', bpm: 125 },
  { id: 'hyper', name: 'تیز', bpm: 145 }
];

// The producers whose beats are on the market, straight from the industry's
// beatmakers: the block's beats are free; a beatmaker with a name charges a
// lease for his beat, or a one-time price for an exclusive that stays in the
// artist's own library.
export const PRODUCERS = BEATMAKERS.map((maker) => ({
  id: maker.id,
  name: maker.name,
  skill: maker.skill,
  lease: maker.lease,
  exclusive: maker.exclusive,
  tagline: maker.tagline,
  role: maker.role,
  profile: maker.profile,
  style: maker.style,
  credibility: maker.credibility,
  experience: maker.experience,
  popularity: maker.popularity,
  cost: maker.cost,
  color: maker.color,
  icon: maker.icon
}));

// The studios a take can be recorded in: what the room adds to the sound,
// and what an hour in it costs.
export const STUDIOS = [
  { id: 'room', name: 'اتاق خونه', quality: 42, cost: 0, icon: 'house', tagline: 'رایگان · صدای خش‌دار' },
  { id: 'block', name: 'استودیو محله', quality: 64, cost: 45, icon: 'mic', tagline: 'ضبط تمیز' },
  { id: 'label', name: 'استودیو لیبل', quality: 86, cost: 160, icon: 'sliders-horizontal', tagline: 'استاندارد لیبل' }
];

// The engineers who mix the track, and the ones who master it. Doing
// either yourself is free and only as good as the artist's own ears; an
// engineer with a name brings years on the boards and charges for them.
export const ENGINEERS = [
  {
    id: 'self',
    name: 'خودت',
    self: true,
    quality: 0,
    skill: 0,
    experience: 0,
    cost: 0,
    icon: 'user',
    tagline: 'رایگان · تجربه‌ی خودت'
  },
  {
    id: 'local',
    name: 'مهندس میکس محلی',
    self: false,
    quality: 68,
    skill: 68,
    experience: 4,
    cost: 55,
    icon: 'sliders-horizontal',
    tagline: 'میکس تمیز'
  },
  {
    id: 'pro',
    name: 'مهندس میکس حرفه‌ای',
    self: false,
    quality: 88,
    skill: 88,
    experience: 11,
    cost: 190,
    icon: 'sparkles',
    tagline: 'میکس و مسترینگ لیبل'
  }
];

export const MASTERING_ENGINEERS = [
  {
    id: 'self',
    name: 'خودت',
    self: true,
    quality: 0,
    skill: 0,
    experience: 0,
    cost: 0,
    icon: 'user',
    tagline: 'رایگان · مسترینگ خونگی'
  },
  {
    id: 'local',
    name: 'مسترینگ محلی',
    self: false,
    quality: 66,
    skill: 66,
    experience: 4,
    cost: 60,
    icon: 'sliders-horizontal',
    tagline: 'مستر تمیز'
  },
  {
    id: 'pro',
    name: 'مسترینگ حرفه‌ای',
    self: false,
    quality: 90,
    skill: 90,
    experience: 12,
    cost: 210,
    icon: 'sparkles',
    tagline: 'مسترینگ لیبل'
  }
];

// The balance the mix is built in. Every genre has one it likes to hear —
// rap wants the vocal up front, trap wants the 808 loud, R&B wants the space
// wide open — and the closer the preset sits to the genre, the more the mix
// gives the finished track.
export const MIX_PRESETS = [
  {
    id: 'vocal',
    name: 'وکال جلو',
    icon: 'mic',
    tagline: 'خواننده واضح، ترانه تو گوش',
    fit: { rap: 90, trap: 72, hiphop: 94, drill: 76, rnb: 92, boombap: 92, poprap: 94, althiphop: 88 }
  },
  {
    id: 'bass',
    name: 'بیس سنگین',
    icon: 'volume-2',
    tagline: '۸۰۸ و کیک تو صورت',
    fit: { rap: 76, trap: 96, hiphop: 70, drill: 94, rnb: 74, boombap: 80, poprap: 78, althiphop: 74 }
  },
  {
    id: 'wide',
    name: 'فضای باز',
    icon: 'audio-lines',
    tagline: 'استریو پهن، صدا پر از فضا',
    fit: { rap: 68, trap: 86, hiphop: 80, drill: 90, rnb: 90, boombap: 62, poprap: 84, althiphop: 92 }
  },
  {
    id: 'dry',
    name: 'خشک و کوبنده',
    icon: 'zap',
    tagline: 'تمیز و بی‌رحم، بدون خیس‌شدن',
    fit: { rap: 86, trap: 74, hiphop: 88, drill: 72, rnb: 78, boombap: 92, poprap: 84, althiphop: 76 }
  }
];

// The hooks a beat offers: the line the chorus repeats, how catchy it is,
// and the topic it fits best.
export const HOOKS = {
  street: [
    { t: 'از کوچه اومدم، همین‌جا می‌مونم', c: 82, topic: 'street' },
    { t: 'هرچی داشتم پای این خیابون', c: 74, topic: 'street' },
    { t: 'دل شکسته، ولی سَرَم بالا', c: 78, topic: 'lonely' },
    { t: 'پول تو جیبم نیست، تو سرمه', c: 70, topic: 'money' }
  ],
  trap: [
    { t: 'امشب شهر مالِ ماست', c: 88, topic: 'party' },
    { t: 'تیکت توی جیبمه', c: 80, topic: 'money' },
    { t: 'زیر نور بنفش می‌رقصم', c: 84, topic: 'party' },
    { t: 'چشم‌هام شده فانوس', c: 76, topic: 'lonely' }
  ],
  lofi: [
    { t: 'بارون آروم می‌زنه', c: 84, topic: 'lonely' },
    { t: 'چای سرد و یه پنجره', c: 78, topic: 'lonely' },
    { t: 'می‌نویسم تا صبح', c: 74, topic: 'love' },
    { t: 'حالا خوبم، تقریباً', c: 80, topic: 'love' }
  ],
  drill: [
    { t: 'سنگین‌تر از هر روزم', c: 86, topic: 'street' },
    { t: 'شهر می‌لرزه از صدام', c: 82, topic: 'street' },
    { t: 'کسی جلوم وایمیسه؟', c: 76, topic: 'street' },
    { t: 'همه ساکت، من بلند', c: 80, topic: 'money' }
  ]
};

// Which beats sit in a genre's lane, and what the market thinks a style is
// worth on its own.
const GENRE_BEATS = {
  rap: ['street', 'trap'],
  trap: ['trap'],
  hiphop: ['street', 'lofi'],
  drill: ['drill'],
  rnb: ['lofi'],
  boombap: ['street'],
  poprap: ['trap', 'lofi'],
  althiphop: ['lofi', 'drill']
};
const BEAT_BASE = { street: 52, trap: 58, lofi: 50, drill: 56 };
const STYLE_PRODUCER = { street: 'sina', trap: 'kaset', lofi: 'nava', drill: 'nava' };

export function moodById(id) {
  return MOODS.find((m) => m.id === id) ?? null;
}

export function topicById(id) {
  return TOPICS.find((t) => t.id === id) ?? null;
}

export function tempoById(id) {
  return TEMPOS.find((t) => t.id === id) ?? null;
}

export function producerById(id) {
  return PRODUCERS.find((p) => p.id === id) ?? PRODUCERS[0];
}

export function studioById(id) {
  return STUDIOS.find((s) => s.id === id) ?? null;
}

export function engineerById(id) {
  return ENGINEERS.find((e) => e.id === id) ?? null;
}

export function masteringById(id) {
  return MASTERING_ENGINEERS.find((e) => e.id === id) ?? null;
}

export function hooksFor(beat) {
  return HOOKS[beat?.id] ?? HOOKS.street;
}

/// What a beat is worth: the producer's skill over the style's own shelf.
export function beatQuality(beat, producer) {
  const base = BEAT_BASE[beat.id] ?? 52;
  return Math.max(20, Math.min(97, Math.round(20 + 55 * producer.skill + (base - 50) * 0.6)));
}

/// The beats on the market: every style has a free beat from the block and
/// one from a producer with a name. An exclusive bought once stays in the
/// artist's own library.
export function beatOffers() {
  const list = [];
  for (const beat of BEATS) {
    const named = producerById(STYLE_PRODUCER[beat.id] ?? 'sina');
    for (const producer of [PRODUCERS[0], named]) {
      list.push({
        key: `${beat.id}|${producer.id}`,
        beat,
        producer,
        quality: beatQuality(beat, producer),
        lease: producer.lease,
        exclusive: producer.exclusive
      });
    }
  }
  return list;
}

export function beatOfferById(key) {
  return beatOffers().find((o) => o.key === key) ?? null;
}

/// How much of a performer the artist has become: more tracks out and a
/// bigger name both make a take land better.
export function artistSkill(state) {
  const tracks = (state?.tracks ?? []).filter((t) => t.state !== 'ready').length;
  const fame = Number(state?.fame) || 0;
  return Math.max(0.32, Math.min(0.9, 0.32 + Math.min(0.25, tracks * 0.02) + Math.min(0.28, fame / 900)));
}

/// The artist behind a feature: a rival rapper first, or a featured artist
/// from the industry book who was picked in the credits menu.
export function featureById(state, id) {
  if (!id) return null;
  return (state?.rivals ?? []).find((rival) => rival.id === id) ?? featuredById(id);
}

/// What a featured rapper takes for a verse, and how much of a following
/// their name brings to the release.
export function featureCost(rival) {
  return Math.max(12, Math.round(10 + (Number(rival?.fame) || 0) * 0.6));
}

export function featureBoost(rival, followers) {
  return (
    1 +
    Math.min(0.8, 0.2 + (Number(rival?.followers) || 0) / Math.max(800, (Number(followers) || 0) + 400))
  );
}

/// One take in the studio: the artist's skill, the room's sound and a bit of
/// the day's luck. Every take rolls its own luck from its index, so a new
/// take is never just the last one again and the first one is not forced.
export function rollTake(state, draft, index) {
  const studio = studioById(draft?.studioId);
  const skill = artistSkill(state);
  const rng = makeRng(`take|${state.day}|${draft.serial}|${draft.beatKey}|${index}`);
  const studioQ = studio ? studio.quality : 30;
  const luck = rng() * 16 - 8;
  const score = Math.max(
    10,
    Math.min(100, Math.round(32 + 44 * skill + (studioQ - 50) * 0.35 + luck))
  );
  return { index, score, studioId: draft.studioId };
}

/// The take with the highest score: the natural default until the artist
/// picks one, and the take a draft from before picking is scored on.
export function bestTakeIndex(takes) {
  if (!Array.isArray(takes) || !takes.length) return -1;
  let best = 0;
  for (let i = 1; i < takes.length; i += 1) {
    if ((Number(takes[i]?.score) || 0) > (Number(takes[best]?.score) || 0)) best = i;
  }
  return best;
}

export function pickedTakeIndex(draft) {
  const takes = draft?.takes ?? [];
  if (!takes.length) return -1;
  const at = Number.isInteger(draft?.takePick) ? draft.takePick : -1;
  if (at >= 0 && at < takes.length) return at;
  return bestTakeIndex(takes);
}

export function pickedTake(draft) {
  const at = pickedTakeIndex(draft);
  return at >= 0 ? draft.takes[at] : null;
}

/// How well the idea and the beat sit together: the genre's lane, the tempo
/// the beat actually runs at, and the mood the beat carries.
export function coherenceOf(draft, beat) {
  const lane = GENRE_BEATS[draft?.genre] ?? [];
  const genreFit = !lane.length ? 70 : lane[0] === beat.id ? 100 : lane.includes(beat.id) ? 85 : 45;
  const bpmDiff = Math.abs((Number(draft?.bpm) || beat.bpm) - beat.bpm);
  const bpmFit = Math.max(20, 100 - bpmDiff * 1.6);
  const mood = moodById(draft?.moodId);
  const moodFit = !mood ? 60 : mood.beats.includes(beat.id) ? 100 : 55;
  return Math.max(10, Math.round(genreFit * 0.35 + bpmFit * 0.35 + moodFit * 0.3));
}

/// How fresh the track is next to what the artist just put out: a beat and a
/// producer that were not around lately score higher, and running the same
/// beat back scores lower.
export function originalityOf(state, draft, beat) {
  const recent = (state?.tracks ?? []).filter((t) => t.state !== 'ready').slice(0, 3);
  let score = 62;
  if (!recent.some((t) => t.beatId === beat.id || t.beatName === beat.name)) score += 14;
  if (!recent.some((t) => t.producerId === draft.producerId)) score += 12;
  if (
    recent
      .slice(0, 2)
      .some(
        (t) =>
          (t.beatId === beat.id || t.beatName === beat.name) && t.producerId === draft.producerId
      )
  ) {
    score -= 18;
  }
  if (draft.exclusive) score += 8;
  if (draft.featureId) score += 4;
  return Math.max(15, Math.min(100, score));
}

/// The writing: the verse's rhyme and flow, the hook, and the structure the
/// sections make. A missing section leaves the song a little unfinished.
export function lyricsOf(draft, beat) {
  const bars = draft?.bars ?? [];
  const verse = scoreLyrics(beat, bars);
  const hook = draft?.hook ?? null;
  const hookScore = hook
    ? Math.max(5, Math.min(100, Math.round(hook.c + (hook.topic === draft.topicId ? 8 : 0))))
    : 0;
  const structure =
    55 + (hook ? 12 : 0) + (draft?.intro ? 11 : 0) + (draft?.bridge ? 11 : 0) + (draft?.outro ? 11 : 0);
  const lyrics =
    bars.length === 0
      ? 0
      : Math.max(
          5,
          Math.min(
            100,
            Math.round(verse.quality * 0.55 + hookScore * 0.28 + structure * 0.17)
          )
        );
  return {
    rhyme: verse.rhyme,
    flow: verse.flow,
    verse: verse.quality,
    repeats: verse.repeats,
    hook: hookScore,
    structure,
    lyrics
  };
}

// How each preset hears the space around a track: a vocal-up mix likes it
// dry or a small room, a wide mix wants the plate or the hall.
const PRESET_FX = {
  reverb: {
    vocal: { dry: 88, room: 84, plate: 68, hall: 50 },
    bass: { dry: 94, room: 72, plate: 58, hall: 45 },
    wide: { dry: 45, room: 70, plate: 88, hall: 95 },
    dry: { dry: 96, room: 55, plate: 45, hall: 38 }
  },
  delay: {
    vocal: { dry: 70, slap: 90, quarter: 82, long: 52 },
    bass: { dry: 92, slap: 82, quarter: 62, long: 42 },
    wide: { dry: 46, slap: 66, quarter: 84, long: 94 },
    dry: { dry: 95, slap: 68, quarter: 52, long: 40 }
  }
};

export function mixPresetById(id) {
  return MIX_PRESETS.find((p) => p.id === id) ?? null;
}

/// The preset a genre asks for: the one whose balance sits closest to what
/// the genre is built on. It is the mix a track starts in until the artist
/// picks another, so nothing starts on a mix that fights its genre.
export function recommendedPreset(draft) {
  const genre = draft?.genre ?? 'rap';
  let best = MIX_PRESETS[0];
  let bestFit = -1;
  for (const preset of MIX_PRESETS) {
    const fit = preset.fit[genre] ?? 55;
    if (fit > bestFit) {
      best = preset;
      bestFit = fit;
    }
  }
  return best;
}

export function mixPresetFor(draft) {
  return mixPresetById(draft?.mixPreset) ?? recommendedPreset(draft);
}

export function mixPresetFit(draft) {
  const genre = draft?.genre ?? 'rap';
  const preset = mixPresetFor(draft);
  return Math.max(0, Math.min(100, preset.fit[genre] ?? 55));
}

/// How the preset and the space around the track sit together: a soaked
/// hall on a tight, dry preset fights it, a short delay on a vocal-up mix
/// helps it. It comes from the preset and the Reverb and Delay actually
/// chosen, never from a fixed number.
export function mixCoherenceOf(draft) {
  const genre = draft?.genre ?? 'rap';
  const preset = mixPresetFor(draft);
  const fx = draft?.fx ?? { reverb: 'dry', delay: 'dry' };
  const effectFit = (kind) => {
    const id = fx[kind] ?? 'dry';
    const own = PRESET_FX[kind]?.[preset.id]?.[id] ?? 55;
    if (id === 'dry') return own;
    const genreFit = FX_FIT[kind]?.[id]?.[genre] ?? 55;
    return (own + genreFit) / 2;
  };
  const presetFit = preset.fit[genre] ?? 55;
  return Math.max(
    10,
    Math.min(
      100,
      Math.round(presetFit * 0.45 + effectFit('reverb') * 0.275 + effectFit('delay') * 0.275)
    )
  );
}

export function engineerQuality(state, draft) {
  const engineer = engineerById(draft?.engineerId) ?? ENGINEERS[0];
  return mixEngineerSkill(state, engineer);
}

/// What the mixing engineer's hands are worth: their own skill, or the
/// artist's ears when mixing it alone.
export function mixEngineerSkill(state, engineer) {
  if (!engineer || engineer.self) return Math.round(35 + 35 * artistSkill(state));
  return engineer.quality;
}

/// What the mastering engineer's hands are worth: their own skill, or the
/// artist's ears when mastering it alone.
export function masteringEngineerSkill(state, engineer) {
  if (!engineer || engineer.self) return Math.round(30 + 34 * artistSkill(state));
  return engineer.quality;
}

/// What the mix comes out as: the engineer's hands and the preset the track
/// was built in. The right preset for the genre and a space that agrees
/// with it add to the mix; a preset from another lane or a soaked track
/// takes from it, however good the engineer is.
export function mixEngineerQuality(state, draft) {
  const base = engineerQuality(state, draft);
  const presetFit = mixPresetFit(draft);
  const coherence = mixCoherenceOf(draft);
  const adjust = (presetFit - 60) * 0.22 + (coherence - 60) * 0.18;
  return Math.max(5, Math.min(100, Math.round(base + adjust)));
}

/// What the master comes out as: the mastering engineer's ears, plus what
/// the mix hands them. A master only polishes the mix it is given, so a
/// better mix goes through it better and a rough mix caps it.
export function masteringEngineerQuality(state, draft, mix = null) {
  const engineer = masteringById(draft?.masteringEngineerId) ?? MASTERING_ENGINEERS[0];
  const base = masteringEngineerSkill(state, engineer);
  const mixQ = Number.isFinite(mix) ? mix : mixEngineerQuality(state, draft);
  return Math.max(5, Math.min(100, Math.round(base * 0.8 + mixQ * 0.2)));
}

/// The beat and the production around it: how good the beat is, and whether
/// the producer who made it knows the lane. The block's free beats sit with
/// the street, a beatmaker from the style's own lane gets the most out of
/// the beat, and an exclusive adds a little for a beat no one else has.
function productionOf(draft, beat, beatQ) {
  const producer = producerById(draft?.producerId);
  const lane = STYLE_PRODUCER[beat?.id ?? 'street'];
  let fit = 58;
  if (producer.id === lane) fit = 92;
  else if (producer.id === PRODUCERS[0].id) fit = 70;
  if (draft?.exclusive) fit += 6;
  return Math.max(5, Math.min(100, Math.round(beatQ * 0.8 + fit * 0.2)));
}

// How well each optional element and each space sits with a genre. The tables
// are the genre's own taste, not a checklist of what a track must have.
const EXTRA_FIT = {
  adlibs: { rap: 95, trap: 98, hiphop: 88, drill: 92, rnb: 55, boombap: 75, poprap: 68, althiphop: 60 },
  backing: { rap: 70, trap: 60, hiphop: 80, drill: 50, rnb: 95, boombap: 72, poprap: 90, althiphop: 80 },
  layers: { rap: 65, trap: 75, hiphop: 78, drill: 60, rnb: 90, boombap: 55, poprap: 88, althiphop: 92 },
  intro: { rap: 70, trap: 78, hiphop: 72, drill: 65, rnb: 82, boombap: 80, poprap: 76, althiphop: 90 },
  outro: { rap: 68, trap: 72, hiphop: 70, drill: 60, rnb: 86, boombap: 82, poprap: 80, althiphop: 92 },
  harmonies: { rap: 60, trap: 65, hiphop: 78, drill: 50, rnb: 92, boombap: 72, poprap: 88, althiphop: 86 }
};

const FX_FIT = {
  reverb: {
    room: { rap: 82, trap: 65, hiphop: 88, drill: 60, rnb: 72, boombap: 95, poprap: 78, althiphop: 85 },
    plate: { rap: 68, trap: 82, hiphop: 78, drill: 65, rnb: 90, boombap: 55, poprap: 92, althiphop: 80 },
    hall: { rap: 50, trap: 78, hiphop: 55, drill: 90, rnb: 82, boombap: 45, poprap: 70, althiphop: 86 }
  },
  delay: {
    slap: { rap: 80, trap: 82, hiphop: 75, drill: 90, rnb: 60, boombap: 70, poprap: 65, althiphop: 70 },
    quarter: { rap: 75, trap: 75, hiphop: 82, drill: 55, rnb: 88, boombap: 68, poprap: 88, althiphop: 82 },
    long: { rap: 58, trap: 80, hiphop: 60, drill: 70, rnb: 85, boombap: 45, poprap: 72, althiphop: 92 }
  }
};

const EXTRA_FLOOR = 0.55;
const EXTRA_SCALE = 2.2;

/// How the optional elements and the chosen space fit the track's genre and
/// how well its pieces already sit together. No element is required: with
/// nothing chosen the bonus is zero and the fit is neutral, so a track with
/// no Ad-libs can still be great. A fitting choice adds a little, a misfit
/// takes a little away, and the effect is never fixed for all tracks.
export function extrasOf(draft, beat = null) {
  const target = beat ?? beatById(draft?.beatId);
  const genre = draft?.genre ?? 'rap';
  const coherence = coherenceOf(draft, target);
  const coherenceFit = 0.6 + 0.4 * Math.max(0, Math.min(1, coherence / 100));
  const chosen = draft?.extras ?? {};
  let raw = 0;

  for (const element of TRACK_EXTRAS) {
    if (!chosen[element.id]) continue;
    const genreFit = (EXTRA_FIT[element.id]?.[genre] ?? 55) / 100;
    const fit = genreFit * coherenceFit;
    raw += element.weight * (fit - EXTRA_FLOOR) * EXTRA_SCALE;
  }

  const fx = draft?.fx ?? {};
  for (const kind of ['reverb', 'delay']) {
    const id = fx[kind] ?? 'dry';
    if (id === 'dry') continue;
    const genreFit = (FX_FIT[kind]?.[id]?.[genre] ?? 55) / 100;
    const fit = genreFit * coherenceFit;
    raw += (fit - EXTRA_FLOOR) * EXTRA_SCALE;
  }

  return {
    fit: Math.max(0, Math.min(100, Math.round(60 + raw * 10))),
    bonus: raw > 0.1 ? Math.max(1, Math.round(raw)) : raw < -0.1 ? Math.min(-1, Math.round(raw)) : 0,
    coherence
  };
}

/// The whole track scored: the beat and its production, the lyrics, the
/// vocal performance, the recording, the mix, the master and how well it
/// all fits — each read from the decisions that were actually made — with
/// a few points of luck either way and what the optional extras add.
export function scoreTrack(state, draft) {
  const beat = beatById(draft?.beatId);
  const offer = draft?.beatKey ? beatOfferById(draft.beatKey) : null;
  const lyrics = lyricsOf(draft, beat);
  const take = pickedTake(draft);
  const takeScore = take ? Number(take.score) || 0 : 0;
  const studio = studioById(draft?.studioId);
  const recording = studio ? studio.quality : 30;
  const beatQ = draft?.beatQuality || (offer ? offer.quality : 40);
  const production = productionOf(draft, beat, beatQ);
  const mix = mixEngineerQuality(state, draft);
  const mastering = masteringEngineerQuality(state, draft, mix);
  const coherence = coherenceOf(draft, beat);
  const originality = originalityOf(state, draft, beat);
  const feature = featureById(state, draft?.featureId);

  // The featured rapper brings their own take on the verse.
  let performance = takeScore;
  if (feature) {
    const rng = makeRng(`feature|${state.day}|${draft.serial}|${feature.id}`);
    const theirTake = Math.round(38 + 44 * feature.skill + (recording - 50) * 0.3 + (rng() * 14 - 7));
    performance = Math.round(takeScore * 0.72 + theirTake * 0.28 + 3);
  }

  const extras = extrasOf(draft, beat);
  const rng = makeRng(`quality|${state.day}|${draft?.serial ?? 0}`);
  const luck = Math.round(rng() * 6 - 3);
  const raw =
    production * 0.18 +
    lyrics.lyrics * 0.24 +
    performance * 0.16 +
    recording * 0.1 +
    mix * 0.13 +
    mastering * 0.1 +
    coherence * 0.05 +
    originality * 0.04;
  const quality = Math.max(5, Math.min(100, Math.round(raw + extras.bonus + luck)));

  return {
    beat: beatQ,
    production,
    lyrics: lyrics.lyrics,
    performance,
    recording,
    mix,
    mastering,
    coherence,
    originality,
    quality,
    extras: extras.fit,
    extrasBonus: extras.bonus,
    rhyme: lyrics.rhyme,
    flow: lyrics.flow,
    hook: lyrics.hook,
    structure: lyrics.structure,
    repeats: lyrics.repeats,
    take: takeScore,
    luck,
    mixPreset: mixPresetFor(draft)?.id ?? null,
    featureId: feature ? feature.id : null
  };
}
