// The feed on the dashboard: what the music world is saying today, mixed with
// what just happened to this artist. Nothing here is a real headline — the
// outlets, the people and the stories are all from the game's comedic
// industry book, so nothing is borrowed and the whole world speaks together.

import { fa } from '../ui/format.js';
import { isOutletName, outlets, pickIndustry, seedOf } from './industry.js';

// Every world story is built from the industry book: the songwriters, labels,
// producers, beatmakers, rappers, featured artists, executives, media,
// magazines, charts and award shows are the same ones the rivals and the
// music services know.
const STORY_TEMPLATES = [
  (seed) => {
    const writer = pickIndustry('songwriters', `${seed}|writer`);
    const label = pickIndustry('labels', `${seed}|label`);
    return `«${writer.name}» می‌گوید برای «${label.name}» ترانه‌ی تازه نوشته و قافیه‌اش را قایم کرده`;
  },
  (seed) => {
    const producer = pickIndustry('producers', `${seed}|producer`);
    const guest = pickIndustry('featured', `${seed}|guest`);
    return `«${producer.name}» دنبال «${guest.name}» است تا یک ورس مهمان برای ترک بعدی بگیرد`;
  },
  (seed) => {
    const maker = pickIndustry('beatmakers', `${seed}|beatmaker`);
    const rapper = pickIndustry('rappers', `${seed}|rapper`);
    return `«${maker.name}» قیمت بیت‌هایش را بالا برد؛ «${rapper.name}» می‌گوید لوپ‌ها هنوز می‌ارزند`;
  },
  (seed) => {
    const executive = pickIndustry('executives', `${seed}|executive`);
    const label = pickIndustry('labels', `${seed}|label`);
    return `«${executive.name}» مدیر تازه‌ی «${label.name}» شد و اول از همه قراردادهای قدیمی را خواند`;
  },
  (seed) => {
    const magazine = pickIndustry('magazines', `${seed}|magazine`);
    const label = pickIndustry('labels', `${seed}|label`);
    return `«${magazine.name}» پرونده‌ی «${label.name}» را روی جلد برد و از مدیرش پرسید چرا این‌قدر عصبانی است`;
  },
  (seed) => {
    const media = pickIndustry('media', `${seed}|media`);
    const chart = pickIndustry('charts', `${seed}|chart`);
    return `«${media.name}» می‌گوید «${chart.name}» باید قانون شمارش استریم را دوباره توضیح بدهد`;
  },
  (seed) => {
    const award = pickIndustry('awards', `${seed}|award`);
    const rapper = pickIndustry('rappers', `${seed}|rapper`);
    return `«${award.name}» بخش تازه‌ای برای «${rapper.name}» باز کرد و همه دنبال بلیت مراسم‌اند`;
  },
  (seed) => {
    const chart = pickIndustry('charts', `${seed}|chart`);
    const guest = pickIndustry('featured', `${seed}|guest`);
    return `«${guest.name}» می‌گوید «${chart.name}» این هفته کارش را سخت‌تر کرده و باید تندتر بدود`;
  },
  (seed) => {
    const media = pickIndustry('media', `${seed}|media`);
    const rapper = pickIndustry('rappers', `${seed}|rapper`);
    return `«${rapper.name}» به «${media.name}» گفت ترک بعدی‌اش را با یک بیت رایگان می‌سازد`;
  },
  (seed) => {
    const label = pickIndustry('labels', `${seed}|label`);
    const rapper = pickIndustry('rappers', `${seed}|rapper`);
    return `«${label.name}» برای «${rapper.name}» قرارداد تازه بست و روی میز پول نقد گذاشت`;
  },
  (seed) => {
    const producer = pickIndustry('producers', `${seed}|producer`);
    const maker = pickIndustry('beatmakers', `${seed}|beatmaker`);
    return `«${producer.name}» و «${maker.name}» استودیوی مشترک باز کردند و فقط لوپ‌های تازه می‌پذیرند`;
  },
  (seed) => {
    const magazine = pickIndustry('magazines', `${seed}|magazine`);
    const guest = pickIndustry('featured', `${seed}|guest`);
    return `«${magazine.name}» با «${guest.name}» عکس تمام‌صفحه گرفت؛ به گفته‌ی خودش فقط برای حال‌وهوا`;
  }
];

/// Picks an outlet that has not spoken yet in this feed, so no screen repeats
/// the same magazine twice on one day.
function outletAt(day, index, used) {
  const list = outlets();
  const start = seedOf(`outlet|${day}|${index}`) % list.length;
  for (let i = 0; i < list.length; i += 1) {
    const outlet = list[(start + i) % list.length];
    if (!used.has(outlet.name)) return outlet;
  }
  return list[start];
}

/// A small feed for today: the artist's own news first when there is any,
/// then the world's. Same day, same stories, so the feed does not flicker.
export function newsFor(state, count = 3) {
  const items = [];
  const day = state.day;

  // A music video that came out this week is the artist's own news, on the
  // feed for a few days.
  for (const item of state.videoNews ?? []) {
    if (items.length >= count) break;
    if (day - (Number(item.day) || 0) > 3) continue;
    items.push({
      outlet: item.outlet ?? 'خبر خودت',
      color: item.color ?? '#54e8b0',
      title: item.text,
      time: `روز ${fa(item.day)}`
    });
  }

  // A win or a loss at the year's awards is the week's news too.
  for (const item of state.awardsNews ?? []) {
    if (items.length >= count) break;
    if (day - (Number(item.day) || 0) > 5) continue;
    items.push({
      outlet: item.outlet ?? 'خبر خودت',
      color: item.color ?? '#ffc94a',
      title: item.text,
      time: `روز ${fa(item.day)}`
    });
  }

  const fresh = state.lastPublish;
  if (fresh && fresh.releasedDay === day - 1) {
    items.push({
      outlet: 'خبر خودت',
      color: '#4fdc8b',
      title: `ترک «${fresh.title}» منتشر شد و روی ${fresh.platforms.length} پلتفرم رفت`,
      time: `روز ${fa(day)}`
    });
  }

  const report = state.lastReport;
  if (report && report.streams > 0) {
    items.push({
      outlet: 'خبر خودت',
      color: '#4fdc8b',
      title: `دیروز ${fa(report.streams)} استریم و ${fa(report.gained)} طرفدار تازه`,
      time: `روز ${fa(day)}`
    });
  }

  const ranking = state.tracks
    .filter((t) => t.state !== 'ready')
    .sort((a, b) => b.streams - a.streams)[0];
  if (ranking && ranking.streams > 0) {
    items.push({
      outlet: 'خبر خودت',
      color: '#4fdc8b',
      title: `«${ranking.title}» پرشنیده‌ترین ترک توست؛ ${fa(ranking.streams)} استریم`,
      time: `روز ${fa(day)}`
    });
  }

  // What the other artists of the world did today: releases, viral moments
  // and the tracks that caught. An older save's line still reads as word of
  // the rivals, while a new one names the outlet that ran it.
  for (const item of state.rivalsNews ?? []) {
    if (items.length >= count) break;
    items.push({
      outlet: isOutletName(item.outlet) ? item.outlet : 'خبر رقبا',
      color: item.color ?? '#ffc94a',
      title: item.text,
      time: `روز ${fa(day)}`
    });
  }

  // The world's own stories, written fresh each day from the industry book.
  const used = new Set(items.map((item) => item.outlet));
  for (let i = 0; items.length < count && i < 24; i += 1) {
    const template = STORY_TEMPLATES[(day * 5 + i * 7) % STORY_TEMPLATES.length];
    const outlet = outletAt(day, i, used);
    used.add(outlet.name);
    items.push({
      outlet: outlet.name,
      color: outlet.color,
      title: template(`world|${day}|${i}`),
      time: `روز ${fa(day)}`
    });
  }

  return items.slice(0, count);
}
