// The comedic industry world behind the music: the songwriters, producers,
// beatmakers, rappers, featured artists, labels, executives, media outlets,
// magazines, charts and award shows. Every entry carries its own profile, work
// style, credibility, experience, popularity and cost.
//
// The names are the game's own jokes, inspired by the rap world's well-known
// figures and institutions but never their real names, logos or pictures. The
// rivals, the news feed, the labels, the charts and the media all read from
// this one book, so the whole music world speaks the same language.

// A stable hash for picking the same entity for the same seed every time.
export function seedOf(text) {
  const value = String(text ?? '');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const book = (category, rows) => rows.map((row) => ({ category, ...row }));

export const SONGWRITERS = book('songwriters', [
  {
    id: 'ghalam',
    name: 'قلمِ قافیه‌باز',
    role: 'ترانه‌سرای خیابانی',
    profile: 'هر خطش دو قافیه دارد و یکی از آن‌ها را قایم می‌کند.',
    style: 'قافیه‌های پیچیده و استعاره‌های خیابانی',
    credibility: 78,
    experience: 11,
    popularity: 64,
    cost: 120,
    color: '#ffc94a',
    icon: 'mic'
  },
  {
    id: 'kalame',
    name: 'خانمِ کلمه‌بند',
    role: 'ترانه‌سرای پاپ‌رپ',
    profile: 'کلمات را طوری می‌چیند که تا صبح توی گوش بماند.',
    style: 'هوک‌های ساده و پاپ',
    credibility: 70,
    experience: 8,
    popularity: 72,
    cost: 95,
    color: '#ff4d8d',
    icon: 'sparkles'
  },
  {
    id: 'doqafiye',
    name: 'استادِ دو قافیه',
    role: 'ترانه‌سرای کلاسیک',
    profile: 'فقط با وزن درست و قافیه‌ی درست سر و کار دارد.',
    style: 'بوم‌بپ کلاسیک و وزن سفت',
    credibility: 82,
    experience: 20,
    popularity: 52,
    cost: 140,
    color: '#54e8b0',
    icon: 'award'
  },
  {
    id: 'reference',
    name: 'شاعرِ رفرنس',
    role: 'ترانه‌سرای سایه‌نویس',
    profile: 'نسخه‌ی مرجع می‌نویسد و اسمش را پای آن نمی‌گذارد.',
    style: 'سایه‌نویسی و رفرنس ترک',
    credibility: 66,
    experience: 9,
    popularity: 58,
    cost: 110,
    color: '#9b6bff',
    icon: 'message-circle'
  },
  {
    id: 'nime',
    name: 'بیت‌نویسِ نیمه‌شب',
    role: 'ترانه‌سرای شب‌گرد',
    profile: 'نصف‌شب روی گوشی کلمات را توی دفترچه می‌ریزد.',
    style: 'ترانه‌های غمگین و شبانه',
    credibility: 62,
    experience: 6,
    popularity: 50,
    cost: 80,
    color: '#8fc9ff',
    icon: 'moon'
  },
  {
    id: 'melo',
    name: 'مِلوِ مصرع‌ها',
    role: 'ترانه‌سرای ملودیک',
    profile: 'برای هر مصرع یک ملودی زیر لب زمزمه می‌کند.',
    style: 'ترانه‌های ملودیک و آر‌اند‌بی',
    credibility: 68,
    experience: 7,
    popularity: 62,
    cost: 100,
    color: '#ffa25c',
    icon: 'music'
  }
]);

export const PRODUCERS_BOOK = book('producers', [
  {
    id: 'kany',
    name: 'کانِیِ غربی',
    role: 'تهیه‌کننده و مدیر خلاق',
    profile: 'هر ترک را با یک سخنرانی طولانی و یک ایده‌ی بزرگ شروع می‌کند.',
    style: 'بیت‌های جسورانه و تیتراژهای بلند',
    credibility: 86,
    experience: 20,
    popularity: 88,
    cost: 340,
    color: '#ffc94a',
    icon: 'crown'
  },
  {
    id: 'dreh',
    name: 'دکتر دِرَه',
    role: 'تهیه‌کننده و میکس‌کننده',
    profile: 'کیک را سنگین می‌کند و بقیه‌ی صداها را مرتب می‌چیند.',
    style: 'بیس سنگین و میکس تمیز',
    credibility: 91,
    experience: 30,
    popularity: 84,
    cost: 380,
    color: '#8fc9ff',
    icon: 'headphones'
  },
  {
    id: 'hitpesar',
    name: 'هیت‌پسرِ هیت‌ساز',
    role: 'تهیه‌کننده‌ی ترک‌های پرانرژی',
    profile: 'سمپل‌های شیطانی را طوری می‌برد که انگار تازه ساخته شده‌اند.',
    style: 'سمپل‌های پرانرژی و ترپ',
    credibility: 78,
    experience: 13,
    popularity: 72,
    cost: 220,
    color: '#ff9a4d',
    icon: 'sparkles'
  },
  {
    id: 'titr',
    name: 'خانمِ تیتراژ',
    role: 'مدیر تولید و تهیه‌کننده‌ی اجرایی',
    profile: 'بودجه را دو برابر می‌کند و روی تیتراژ بزرگ‌ترش می‌گذارد.',
    style: 'تیتراژهای پرخرج و تبلیغات بزرگ',
    credibility: 74,
    experience: 16,
    popularity: 64,
    cost: 260,
    color: '#ff4d8d',
    icon: 'film'
  },
  {
    id: 'pir',
    name: 'پیرِ میکس',
    role: 'تهیه‌کننده و میکس‌کننده‌ی قدیمی',
    profile: 'فقط با نوار آنالوگ کار می‌کند و هر میکس را سه بار گوش می‌دهد.',
    style: 'آنالوگ، گرم و صبور',
    credibility: 82,
    experience: 34,
    popularity: 56,
    cost: 180,
    color: '#e4dff2',
    icon: 'sliders-horizontal'
  }
]);

// The beat market's sellers. The block's beats are free; a beatmaker with a
// name charges a lease for a beat or a one-time price for an exclusive.
export const BEATMAKERS = book('beatmakers', [
  {
    id: 'block',
    name: 'مِتروی کوچه',
    role: 'بیت‌ساز ترپ محله',
    profile: 'بیت‌های رایگانش را با یک تگ طنز پخش می‌کند تا همه ترک بسازند.',
    style: 'ترپ تاریک و ۸۰۸',
    credibility: 62,
    experience: 6,
    popularity: 55,
    cost: 0,
    skill: 0.38,
    lease: 0,
    exclusive: 0,
    tagline: 'رایگان، ساده',
    color: '#ffc94a',
    icon: 'disc'
  },
  {
    id: 'sina',
    name: 'دیجی خالِدک',
    role: 'بیت‌ساز و گردآورنده‌ی مهمان',
    profile: 'هر بیت را با یک فریاد «یه دونه‌ی دیگه» شروع می‌کند.',
    style: 'ترپ پرصدا با مهمان‌های زیاد',
    credibility: 58,
    experience: 9,
    popularity: 62,
    cost: 24,
    skill: 0.58,
    lease: 24,
    exclusive: 110,
    tagline: 'خیابانی و تمیز',
    color: '#ff9a4d',
    icon: 'mic'
  },
  {
    id: 'nava',
    name: 'فَرِلِ خوشحال',
    role: 'بیت‌ساز و خواننده',
    profile: 'لوپ‌های شاد و کلاه لبه‌دارش از دور معلوم است.',
    style: 'لوپ‌های گرم و فانک',
    credibility: 72,
    experience: 18,
    popularity: 70,
    cost: 52,
    skill: 0.73,
    lease: 52,
    exclusive: 210,
    tagline: 'لوپ‌های گرم',
    color: '#54e8b0',
    icon: 'sparkles'
  },
  {
    id: 'kaset',
    name: 'تیم بالاست',
    role: 'بیت‌ساز و تهیه‌کننده‌ی لیبل',
    profile: 'ریتم‌های عجیب و صدای لیبل؛ انگار تیمش همیشه بالاست.',
    style: 'هیپ‌هاپ تجربی و بیت‌های نامتعارف',
    credibility: 84,
    experience: 24,
    popularity: 76,
    cost: 98,
    skill: 0.88,
    lease: 98,
    exclusive: 380,
    tagline: 'صدای لیبل',
    color: '#9b6bff',
    icon: 'audio-lines'
  },
  {
    id: 'south',
    name: 'ساوث‌سایدِ جنوبی',
    role: 'بیت‌ساز ترپ',
    profile: 'بیت‌های تیره با زنگ‌های فلزی و ریتم‌های کند.',
    style: 'ترپ جنوبی و تیره',
    credibility: 68,
    experience: 11,
    popularity: 60,
    cost: 70,
    skill: 0.8,
    lease: 70,
    exclusive: 260,
    tagline: 'ترپ تیره',
    color: '#ff6e83',
    icon: 'flame'
  },
  {
    id: 'mike',
    name: 'مایک‌ویل ساختش',
    role: 'بیت‌ساز و تهیه‌کننده',
    profile: 'هر بیت را «مایک‌ویل ساختش» امضا می‌کند و تحویل می‌دهد.',
    style: 'ترپ و آر‌اند‌بی',
    credibility: 70,
    experience: 12,
    popularity: 66,
    cost: 64,
    skill: 0.77,
    lease: 64,
    exclusive: 240,
    tagline: 'امضای مایک‌ویل',
    color: '#8fc9ff',
    icon: 'music-2'
  }
]);

export const RAPPERS = book('rappers', [
  {
    id: 'derak',
    name: 'دِراکِ کانادایی',
    role: 'رپر ترپ کانادایی',
    profile: 'بیت‌های آرام را با تیکه‌های دوستانه و پول زیاد قاطی می‌کند.',
    style: 'ترپ و آر‌اند‌بی کانادایی',
    credibility: 84,
    experience: 12,
    popularity: 90,
    cost: 300,
    genre: 'trap',
    gender: 'm',
    followers: 2600,
    skill: 0.72,
    cast: 0,
    labelId: 'noghol',
    color: '#ff4d8d',
    icon: 'crown'
  },
  {
    id: 'minajak',
    name: 'ملکه‌ی میناژک',
    role: 'رپر و خواننده',
    profile: 'هر ورسش با یک تغییر صدا و یک اسم باربی می‌آید.',
    style: 'ترپ و رپ پاپ',
    credibility: 78,
    experience: 14,
    popularity: 86,
    cost: 260,
    genre: 'hiphop',
    gender: 'f',
    followers: 1150,
    skill: 0.6,
    cast: 1,
    labelId: 'noghol',
    color: '#ff5c9a',
    icon: 'sparkles'
  },
  {
    id: 'panjahi',
    name: 'پنجاهیِ سکه',
    role: 'رپر خیابانی',
    profile: 'از هر ترک یک سکه‌ی پنجاهی درمی‌آورد و خرجش می‌کند.',
    style: 'هیپ‌هاپ کلاسیک و دریل',
    credibility: 72,
    experience: 20,
    popularity: 66,
    cost: 180,
    genre: 'drill',
    gender: 'm',
    followers: 420,
    skill: 0.48,
    cast: 2,
    labelId: 'psezar',
    color: '#ffc94a',
    icon: 'banknote'
  },
  {
    id: 'seza',
    name: 'سِزایِ ساکت',
    role: 'خواننده‌ی آر‌اند‌بی',
    profile: 'کم حرف می‌زند ولی هر ترکش توی گوش می‌ماند.',
    style: 'آر‌اند‌بی آرام و شبانه',
    credibility: 70,
    experience: 8,
    popularity: 60,
    cost: 150,
    genre: 'rnb',
    gender: 'f',
    followers: 170,
    skill: 0.42,
    cast: 3,
    labelId: 'sagbala',
    color: '#8fc9ff',
    icon: 'moon'
  },
  {
    id: 'bigsmall',
    name: 'بیگِ کوچولو',
    role: 'رپر کلاسیک',
    profile: 'اسمش بزرگ است ولی خودش کوچک و بی‌ادعاست.',
    style: 'بوم‌بپ شرق آمریکا',
    credibility: 80,
    experience: 24,
    popularity: 60,
    cost: 190,
    genre: 'boombap',
    gender: 'm',
    followers: 55,
    skill: 0.34,
    cast: 4,
    labelId: 'badpesar',
    color: '#ff9a4d',
    icon: 'star'
  },
  {
    id: 'lampar',
    name: 'کِندِریک لامپار',
    role: 'رپر و ترانه‌سرا',
    profile: 'هر آلبومش یک داستان کامل است و لامپش همیشه روشن.',
    style: 'هیپ‌هاپ لیریکال و جازرپ',
    credibility: 90,
    experience: 15,
    popularity: 84,
    cost: 320,
    genre: 'hiphop',
    gender: 'm',
    followers: 5200,
    skill: 0.82,
    cast: null,
    labelId: 'sagbala',
    color: '#ffc94a',
    icon: 'zap'
  },
  {
    id: 'soup',
    name: 'سوپ داگ',
    role: 'رپر قدیمی',
    profile: 'با یک لیوان سوپ و یک لبخند آرام همه را می‌شناسد.',
    style: 'هیپ‌هاپ کلاسیک و جی‌فانک',
    credibility: 82,
    experience: 28,
    popularity: 70,
    cost: 200,
    genre: 'boombap',
    gender: 'm',
    followers: 2400,
    skill: 0.64,
    cast: null,
    labelId: 'naghdi',
    color: '#54e8b0',
    icon: 'heart'
  },
  {
    id: 'karti',
    name: 'کارتیِ بی‌باک',
    role: 'رپر جسور',
    profile: 'هر ترکش یک شرط عجیب با شنونده می‌بندد.',
    style: 'ترپ جسورانه و شوخ',
    credibility: 66,
    experience: 7,
    popularity: 74,
    cost: 170,
    genre: 'trap',
    gender: 'f',
    followers: 2100,
    skill: 0.58,
    cast: null,
    labelId: 'naghdi',
    color: '#9b6bff',
    icon: 'flame'
  },
  {
    id: 'playboi',
    name: 'پلی‌بویِ کارت‌باز',
    role: 'رپر ترپ',
    profile: 'با یک ورق بازی و یک آهنگ کوتاه همه‌جا هست.',
    style: 'ترپ مینیمال و رگه',
    credibility: 64,
    experience: 6,
    popularity: 72,
    cost: 160,
    genre: 'trap',
    gender: 'm',
    followers: 1900,
    skill: 0.56,
    cast: null,
    labelId: 'psezar',
    color: '#e4dff2',
    icon: 'disc'
  }
]);

export const FEATURED = book('featured', [
  {
    id: 'vin',
    name: 'وینِ کوچک',
    role: 'رپر مهمان',
    profile: 'هر ورس مهمانش یک تیکه‌ی فراموش‌نشدنی دارد.',
    style: 'رپ خیابانی و بوم‌بپ',
    credibility: 80,
    experience: 22,
    popularity: 82,
    cost: 260,
    genre: 'boombap',
    gender: 'm',
    followers: 8200,
    fame: 86,
    skill: 0.86,
    color: '#ffc94a',
    icon: 'mic'
  },
  {
    id: 'jcool',
    name: 'جِیِ خنک',
    role: 'رپر مهمان',
    profile: 'ورس‌های آرام و حساب‌شده می‌نویسد و عجله نمی‌کند.',
    style: 'هیپ‌هاپ آرام و لیریکال',
    credibility: 82,
    experience: 16,
    popularity: 76,
    cost: 240,
    genre: 'hiphop',
    gender: 'm',
    followers: 6000,
    fame: 78,
    skill: 0.82,
    color: '#8fc9ff',
    icon: 'headphones'
  },
  {
    id: 'sazande',
    name: 'تایلرِ سازنده',
    role: 'رپر و تهیه‌کننده‌ی مهمان',
    profile: 'هر ورس مهمان را خودش می‌سازد و خودش هم می‌خواند.',
    style: 'هیپ‌هاپ جایگزین و تجربی',
    credibility: 76,
    experience: 12,
    popularity: 74,
    cost: 220,
    genre: 'althiphop',
    gender: 'm',
    followers: 4800,
    fame: 70,
    skill: 0.8,
    color: '#54e8b0',
    icon: 'palette'
  },
  {
    id: 'samer',
    name: 'سامِرِ آخرِ شب',
    role: 'خواننده‌ی مهمان',
    profile: 'ورس آرامش را نصف‌شب می‌خواند و می‌رود.',
    style: 'آر‌اند‌بی و ملودیک',
    credibility: 68,
    experience: 7,
    popularity: 66,
    cost: 140,
    genre: 'rnb',
    gender: 'f',
    followers: 2600,
    fame: 52,
    skill: 0.68,
    color: '#ff5c9a',
    icon: 'moon'
  },
  {
    id: 'ghorbe',
    name: 'خانمِ گربه',
    role: 'رپر مهمان',
    profile: 'با یک ورس کوتاه و یک تکه‌ی طنز ترک را می‌دزدد.',
    style: 'ترپ و پاپ',
    credibility: 64,
    experience: 6,
    popularity: 72,
    cost: 150,
    genre: 'trap',
    gender: 'f',
    followers: 3200,
    fame: 58,
    skill: 0.64,
    color: '#ff9a4d',
    icon: 'sparkles'
  },
  {
    id: 'megan',
    name: 'مِگانیِ اسبِ وحشی',
    role: 'رپر مهمان',
    profile: 'ورس‌های تند و پرانرژی می‌خواند و صحنه را می‌لرزاند.',
    style: 'ترپ و دریل',
    credibility: 66,
    experience: 6,
    popularity: 70,
    cost: 160,
    genre: 'trap',
    gender: 'f',
    followers: 3000,
    fame: 60,
    skill: 0.72,
    color: '#9b6bff',
    icon: 'flame'
  }
]);

export const LABELS = book('labels', [
  {
    id: 'psezar',
    name: 'بعدازظهر رکوردز',
    role: 'لیبل قدیمی و بزرگ',
    profile: 'قراردادهای سفت، مدیرهای عصبانی و کاتالوگی پر از کلاسیک.',
    style: 'هیپ‌هاپ کلاسیک و دریل',
    credibility: 86,
    experience: 24,
    popularity: 82,
    cost: 320,
    color: '#ffc94a',
    icon: 'library'
  },
  {
    id: 'noghol',
    name: 'پولِ نوجوون رکوردز',
    role: 'لیبل پر سروصدا',
    profile: 'پر از رپرهای جوون، ویدیوهای گران و تیم رسانه‌ای پرسروصدا.',
    style: 'ترپ و رپ آزاد',
    credibility: 74,
    experience: 15,
    popularity: 90,
    cost: 220,
    color: '#ff4d8d',
    icon: 'banknote'
  },
  {
    id: 'naghdi',
    name: 'پولِ نقدِ کوچه',
    role: 'لیبل مستقل خیابانی',
    profile: 'پول نقد روی میز و قراردادهای کوتاه؛ نتیجه همان شب معلوم می‌شود.',
    style: 'رپ خیابانی و جنوبی',
    credibility: 68,
    experience: 18,
    popularity: 70,
    cost: 150,
    color: '#4fdc8b',
    icon: 'receipt'
  },
  {
    id: 'khane',
    name: 'خونه‌ی رؤیا',
    role: 'لیبل دوستانه',
    profile: 'همه با هم ترک می‌سازند و هیچ‌کس عصبانی نمی‌شود.',
    style: 'هیپ‌هاپ جایگزین و آرام',
    credibility: 80,
    experience: 9,
    popularity: 66,
    cost: 260,
    color: '#9b6bff',
    icon: 'house'
  },
  {
    id: 'sagbala',
    name: 'سگِ بالای شهر',
    role: 'لیبل باکیفیت',
    profile: 'مدیرش سخت‌گیر است ولی ترک‌ها همیشه تمیز از استودیو بیرون می‌آیند.',
    style: 'دریل و هیپ‌هاپ لیریکال',
    credibility: 82,
    experience: 12,
    popularity: 76,
    cost: 280,
    color: '#8fc9ff',
    icon: 'award'
  },
  {
    id: 'badpesar',
    name: 'پسرِ بدِ رکوردز',
    role: 'لیبل قدیمی و پرسروصدا',
    profile: 'هر ترک یک دعوای تازه دارد و هر دعوا یک تیزر.',
    style: 'هیپ‌هاپ کلاسیک شرق آمریکا',
    credibility: 75,
    experience: 22,
    popularity: 62,
    cost: 170,
    color: '#ff6e83',
    icon: 'crown'
  },
  {
    id: 'khoob',
    name: 'موسیقیِ خیلی خوب',
    role: 'لیبل تجربی و هنری',
    profile: 'آدم‌های باهوش با قراردادهای عجیب و ترک‌های هنری.',
    style: 'هیپ‌هاپ تجربی و هنری',
    credibility: 65,
    experience: 7,
    popularity: 55,
    cost: 120,
    color: '#ffa25c',
    icon: 'sparkles'
  }
]);

export const EXECUTIVES = book('executives', [
  {
    id: 'birdman',
    name: 'پولدارِ پرنده',
    role: 'مدیر لیبل',
    profile: 'قراردادها را با صدای بلند می‌خواند و پول نقد را روی میز می‌خواهد.',
    style: 'قراردادهای پرسروصدا و پول نقد',
    credibility: 72,
    experience: 22,
    popularity: 78,
    cost: 240,
    color: '#ffc94a',
    icon: 'banknote'
  },
  {
    id: 'sugar',
    name: 'شِکَرخانِ شب',
    role: 'مدیر لیبل قدیمی',
    profile: 'مذاکره را تا صبح طول می‌دهد و آخر شب تازه شروع می‌کند.',
    style: 'مذاکره‌ی سخت و قرارداد سنگین',
    credibility: 78,
    experience: 25,
    popularity: 70,
    cost: 260,
    color: '#ff6e83',
    icon: 'moon'
  },
  {
    id: 'headphones',
    name: 'جیمیِ هدفون',
    role: 'سرمایه‌گذار و مدیر',
    profile: 'همه چیز را با هدفون امتحان می‌کند و بعد از آن سرمایه می‌گذارد.',
    style: 'سرمایه‌گذاری روی صدا و تبلیغات',
    credibility: 84,
    experience: 28,
    popularity: 76,
    cost: 300,
    color: '#8fc9ff',
    icon: 'headphones'
  },
  {
    id: 'redbeard',
    name: 'ریشِ سرخِ استودیو',
    role: 'تهیه‌کننده و مدیر',
    profile: 'استودیویش یک اتاق خالی با یک میکروفن است و بقیه‌اش سکوت.',
    style: 'ضبط ساده و مینیمال',
    credibility: 90,
    experience: 30,
    popularity: 68,
    cost: 220,
    color: '#ff9a4d',
    icon: 'sliders-horizontal'
  },
  {
    id: 'paper',
    name: 'خانمِ قرارداد',
    role: 'مدیر قراردادها',
    profile: 'هر صفحه را سه بار می‌خواند و دو بار امضا می‌گیرد.',
    style: 'قراردادهای ریز و سخت',
    credibility: 66,
    experience: 12,
    popularity: 58,
    cost: 180,
    color: '#9b6bff',
    icon: 'receipt'
  },
  {
    id: 'bossradio',
    name: 'رئیسِ رادیو',
    role: 'مدیر رسانه و لیبل',
    profile: 'از هر ترک یک تیتر رادیویی می‌سازد و صبح زود پخش می‌کند.',
    style: 'تبلیغات رادیویی و رسانه‌ای',
    credibility: 70,
    experience: 14,
    popularity: 64,
    cost: 200,
    color: '#54e8b0',
    icon: 'radio'
  }
]);

export const MEDIA = book('media', [
  {
    id: 'rapoir',
    name: 'رَپ‌وایر',
    role: 'خبرگزاری سریع رپ',
    profile: 'خبر را قبل از اینکه ترک منتشر شود روی موج می‌گذارد.',
    style: 'خبرهای داغ و تیزر',
    credibility: 70,
    experience: 10,
    popularity: 88,
    cost: 80,
    color: '#ff4d8d',
    icon: 'zap'
  },
  {
    id: 'beatnews',
    name: 'بیت‌نیوز',
    role: 'پایگاه خبری بیت‌ها',
    profile: 'هر بیت تازه را اول از همه بررسی و امتیازدهی می‌کند.',
    style: 'نقد کوتاه و خبر بیت',
    credibility: 64,
    experience: 8,
    popularity: 70,
    cost: 60,
    color: '#4fe3ff',
    icon: 'newspaper'
  },
  {
    id: 'zamin',
    name: 'زیرزمینی',
    role: 'رسانه‌ی زیرزمینی',
    profile: 'فقط چهره‌های تازه و کنسرت‌های کوچک را پوشش می‌دهد.',
    style: 'خبر زیرزمینی و مستقل',
    credibility: 58,
    experience: 12,
    popularity: 55,
    cost: 40,
    color: '#ffc94a',
    icon: 'radio'
  },
  {
    id: 'hotnew',
    name: 'داغ‌تازه',
    role: 'رسانه‌ی ترک‌های تازه',
    profile: 'هر ترک تازه را با یک برچسب «داغ» و یک شمارش معکوس منتشر می‌کند.',
    style: 'خبر سریع و ترک تازه',
    credibility: 66,
    experience: 9,
    popularity: 78,
    cost: 70,
    color: '#ff9a4d',
    icon: 'flame'
  },
  {
    id: 'village',
    name: 'ستاره‌ی دهکده',
    role: 'شبکه‌ی ویدیویی خیابانی',
    profile: 'ویدیوهای خیابانی را پخش می‌کند و همه را به دهکده می‌آورد.',
    style: 'ویدیوی کوتاه و خیابانی',
    credibility: 55,
    experience: 7,
    popularity: 85,
    cost: 50,
    color: '#ff5c9a',
    icon: 'video'
  },
  {
    id: 'fork',
    name: 'چنگالِ موسیقی',
    role: 'مجله‌ی نقد موسیقی',
    profile: 'به هر ترک از صفر تا ده چنگال می‌دهد و دلیلش را هم می‌نویسد.',
    style: 'نقد دقیق و امتیازدهی',
    credibility: 85,
    experience: 20,
    popularity: 64,
    cost: 120,
    color: '#e4dff2',
    icon: 'message-circle'
  }
]);

export const MAGAZINES = book('magazines', [
  {
    id: 'sarcheshme',
    name: 'سرچشمه‌ی رپ',
    role: 'مجله‌ی قدیمی رپ',
    profile: 'ریشه‌های هر ترک را پیدا می‌کند و در پرونده‌ای بلند می‌نویسد.',
    style: 'پرونده‌ی بلند و مصاحبه',
    credibility: 80,
    experience: 26,
    popularity: 66,
    cost: 90,
    color: '#ffc94a',
    icon: 'newspaper'
  },
  {
    id: 'vibe',
    name: 'ویبِ خیابون',
    role: 'مجله‌ی حال‌وهوای رپ',
    profile: 'هر شماره دنبال حال‌وهوای تازه‌ی خیابان است.',
    style: 'مصاحبه‌ی صمیمی و عکس تمام‌صفحه',
    credibility: 70,
    experience: 18,
    popularity: 68,
    cost: 75,
    color: '#ff4d8d',
    icon: 'camera'
  },
  {
    id: 'doublex',
    name: 'دو برابر',
    role: 'مجله‌ی رپرهای تازه',
    profile: 'هر سال فهرست تازه‌ها را با یک جلد بزرگ و یک عکس سلفی می‌زند.',
    style: 'پرونده‌ی تازه‌کارها و جلد یادگاری',
    credibility: 68,
    experience: 20,
    popularity: 72,
    cost: 85,
    color: '#ff6e83',
    icon: 'star'
  },
  {
    id: 'rolling',
    name: 'سنگِ غلتان',
    role: 'مجله‌ی موسیقی جهان',
    profile: 'از رپ تا راک، همه را روی یک جلد می‌آورد و رتبه‌بندی می‌کند.',
    style: 'گزارش بلند و رتبه‌بندی',
    credibility: 88,
    experience: 35,
    popularity: 74,
    cost: 130,
    color: '#8fc9ff',
    icon: 'library'
  },
  {
    id: 'gent',
    name: 'جنتلمنِ کوچه',
    role: 'مجله‌ی مد و موسیقی',
    profile: 'لباس رپرها را با ترک‌هایشان نقد می‌کند و کفش‌ها را می‌شمارد.',
    style: 'عکس‌های مد و مصاحبه‌ی کوتاه',
    credibility: 64,
    experience: 15,
    popularity: 60,
    cost: 100,
    color: '#e4dff2',
    icon: 'at-sign'
  }
]);

export const CHARTS = book('charts', [
  {
    id: 'hot100',
    board: 'top',
    name: 'چارت ۱۰۰ داغِ رَپ‌وایر',
    role: 'چارت هفتگی ترک‌ها',
    profile: 'فقط استریم هفت روز گذشته را می‌شمارد و به کل استریم کاری ندارد.',
    style: 'شمارش استریم هفته',
    credibility: 88,
    experience: 30,
    popularity: 92,
    cost: 180,
    color: '#ff4d8d',
    icon: 'trending-up'
  },
  {
    id: 'trend',
    board: 'trending',
    name: 'چارت ترندِ بیت‌نیوز',
    role: 'چارت ترک‌های در حال ترند',
    profile: 'هر روز به ترک‌هایی نگاه می‌کند که سریع بالا می‌روند.',
    style: 'رشد سریع سه‌روزه',
    credibility: 76,
    experience: 18,
    popularity: 80,
    cost: 120,
    color: '#4fe3ff',
    icon: 'zap'
  },
  {
    id: 'viral',
    board: 'viral',
    name: 'چارت ویروسیِ ستاره‌ی دهکده',
    role: 'چارت ویروسی',
    profile: 'ترک‌هایی که در شبکه‌های اجتماعی دست‌به‌دست می‌شوند.',
    style: 'اشتراک‌گذاری و ویروسی شدن',
    credibility: 62,
    experience: 9,
    popularity: 86,
    cost: 90,
    color: '#ff5c9a',
    icon: 'flame'
  },
  {
    id: 'genre',
    board: 'genres',
    name: 'چارت ژانرِ سرچشمه',
    role: 'چارت جدا برای هر ژانر',
    profile: 'هر ژانر چارت خودش را دارد و با بقیه قاطی نمی‌شود.',
    style: 'رتبه‌بندی ژانری',
    credibility: 72,
    experience: 22,
    popularity: 68,
    cost: 110,
    color: '#ffc94a',
    icon: 'disc'
  },
  {
    id: 'rising',
    board: 'rising',
    name: 'چارت اوجِ چنگال',
    role: 'چارت هنرمندان در حال اوج',
    profile: 'هنرمندانی که هفته‌ی خوبی دارند و هفته‌ی قبل بهتر از قبل بودند.',
    style: 'رشد هنرمند',
    credibility: 70,
    experience: 16,
    popularity: 65,
    cost: 100,
    color: '#e4dff2',
    icon: 'trending-up'
  },
  {
    id: 'albums',
    board: 'albums',
    name: 'چارت آلبوم‌های سنگِ غلتان',
    role: 'چارت آلبوم‌ها',
    profile: 'فقط آلبوم‌هایی که این هفته شنیده شده‌اند؛ کل استریم قدیمی حساب نیست.',
    style: 'شمارش استریم آلبوم',
    credibility: 80,
    experience: 28,
    popularity: 72,
    cost: 140,
    color: '#8fc9ff',
    icon: 'library'
  }
]);

export const AWARDS = book('awards', [
  {
    id: 'germes',
    name: 'جایزه‌ی گِرِمس',
    role: 'مراسم سالانه‌ی صنعت',
    profile: 'رأی‌گیری صنفی، سخنرانی‌های طولانی و جایزه‌ای که هیچ‌وقت به موقع نمی‌رسد.',
    style: 'رأی صنفی و مراسم تلویزیونی',
    credibility: 90,
    experience: 40,
    popularity: 88,
    cost: 300,
    color: '#ffc94a',
    icon: 'award'
  },
  {
    id: 'betaward',
    name: 'جایزه‌ی بیتاِوارد',
    role: 'مراسم رأی مردمی',
    profile: 'طرفدارها رأی می‌دهند و رپرها روی صحنه می‌رقصند.',
    style: 'رأی مردمی و اجرای زنده',
    credibility: 78,
    experience: 25,
    popularity: 84,
    cost: 220,
    color: '#9b6bff',
    icon: 'trophy'
  },
  {
    id: 'goldenmic',
    name: 'جایزه‌ی میکروفنِ طلایی',
    role: 'مراسم زیرزمینی',
    profile: 'جایزه‌اش یک میکروفن طلایی است که صدا نمی‌دهد ولی خیلی خوب می‌درخشد.',
    style: 'مراسم کوچک و زیرزمینی',
    credibility: 70,
    experience: 15,
    popularity: 72,
    cost: 150,
    color: '#54e8b0',
    icon: 'mic'
  },
  {
    id: 'topchart',
    name: 'مراسمِ بالای چارت',
    role: 'مراسم چارت سال',
    profile: 'جایزه‌ها را از روی جدول هفته می‌بندد و روی صحنه باز می‌کند.',
    style: 'مراسم تلویزیونی و رأی مخاطب',
    credibility: 74,
    experience: 20,
    popularity: 82,
    cost: 240,
    color: '#8fc9ff',
    icon: 'trending-up'
  }
]);

export const INDUSTRY = {
  songwriters: SONGWRITERS,
  producers: PRODUCERS_BOOK,
  beatmakers: BEATMAKERS,
  rappers: RAPPERS,
  featured: FEATURED,
  labels: LABELS,
  executives: EXECUTIVES,
  media: MEDIA,
  magazines: MAGAZINES,
  charts: CHARTS,
  awards: AWARDS
};

export const INDUSTRY_CATEGORIES = [
  { id: 'songwriters', name: 'ترانه‌سراها', icon: 'mic' },
  { id: 'producers', name: 'تهیه‌کننده‌ها', icon: 'sliders-horizontal' },
  { id: 'beatmakers', name: 'بیت‌سازها', icon: 'disc' },
  { id: 'rappers', name: 'رپرها', icon: 'crown' },
  { id: 'featured', name: 'هنرمندان مهمان', icon: 'sparkles' },
  { id: 'labels', name: 'لیبل‌ها', icon: 'library' },
  { id: 'executives', name: 'مدیران صنعت', icon: 'banknote' },
  { id: 'media', name: 'رسانه‌ها', icon: 'newspaper' },
  { id: 'magazines', name: 'مجله‌ها', icon: 'camera' },
  { id: 'charts', name: 'چارت‌ها', icon: 'trending-up' },
  { id: 'awards', name: 'مراسم و جایزه‌ها', icon: 'award' }
];

export function industryByCategory(category) {
  return INDUSTRY[category] ?? [];
}

export function industryById(id) {
  if (typeof id !== 'string') return null;
  for (const list of Object.values(INDUSTRY)) {
    const found = list.find((entry) => entry.id === id);
    if (found) return found;
  }
  return null;
}

/// A deterministic pick from a category, so a day's news or a rival's label
/// is the same on every reload.
export function pickIndustry(category, seed) {
  const list = industryByCategory(category);
  if (!list.length) return null;
  return list[seedOf(seed) % list.length];
}

export function pickFrom(list, seed) {
  if (!Array.isArray(list) || !list.length) return null;
  return list[seedOf(seed) % list.length];
}

export function castRappers() {
  return RAPPERS.filter((rapper) => Number.isInteger(rapper.cast)).sort(
    (a, b) => a.cast - b.cast
  );
}

export function beatmakerById(id) {
  return BEATMAKERS.find((maker) => maker.id === id) ?? BEATMAKERS[0];
}

export function featuredById(id) {
  return FEATURED.find((artist) => artist.id === id) ?? null;
}

/// Every outlet the news feed can speak through: the media and the magazines.
export function outlets() {
  return [...MEDIA, ...MAGAZINES];
}

export function outletFor(seed) {
  return pickFrom(outlets(), seed) ?? MEDIA[0];
}

export function isOutletName(name) {
  return outlets().some((outlet) => outlet.name === name);
}

export function chartForBoard(board) {
  return CHARTS.find((chart) => chart.board === board) ?? CHARTS[0];
}

export function awardFor(seed) {
  return pickFrom(AWARDS, seed) ?? AWARDS[0];
}

/// The label a rival is signed to: the one kept on the rival, or a stable
/// label of the same world for a rival from an older save.
export function labelFor(rival) {
  const id = rival && rival.labelId;
  if (typeof id === 'string') {
    const found = LABELS.find((label) => label.id === id);
    if (found) return found;
  }
  return (
    pickIndustry('labels', `label|${rival?.id ?? 'rival'}|${rival?.genre ?? 'rap'}`) ?? LABELS[0]
  );
}
