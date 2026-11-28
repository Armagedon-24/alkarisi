/**
 * OUIJA CEVAP ZEKÂSI — planşet sorulan soruyu "okur" ve ona göre cevaplar.
 *
 * Rastgele genel havuz yerine soru analizi yapılır:
 *  1) Soru tipi: selamlama / soru eki (mi-mı) / ne zaman / kim / nerede / neden /
 *     kaç / isim sorumu ...
 *  2) Konu: aşk, para-iş, sağlık, ölüm-korku, ruhlar, yalnızlık ...
 *  Her eşleşme kendi havuzundan cevap seçer; hiçbir kural tutmazsa admin
 *  panelindeki genel cevap havuzu (settings.secrets.ouijaAnswers) konuşur.
 *  Aynı cevap üst üste iki kez çıkmaz — ruh sıkıcı değildir.
 *
 * İki normalleştirme kullanılır: q (aksansız — eşleşmenin çoğu) ve qa (aksanlı —
 * "ölüm/olmak", "işim/isim", "cadı" gibi aksanın anlamı değiştirdiği yerler).
 */

/* ------------------------------ normalleştirme ------------------------------ */

/** Noktalama temizler, boşlukları teke indirir. */
function base(q: string): string {
  return q
    .toLocaleLowerCase('tr-TR')
    .replace(/[?!.,;:'"()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Aksanları da sadeleştirir (genel eşleştirme için). */
function deaccent(s: string): string {
  return s
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ç/g, 'c')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
}

const has = (s: string, re: RegExp) => re.test(s)

/* --------------------------------- havuzlar --------------------------------- */

const GREETING = ['MERHABA', 'HOŞ GELDİN', 'GÜLE GÜLE', 'BERABERİZ']
const WHEN = ['YAKINDA', 'ÇOK YAKINDA', 'ÜÇ GECE İÇİNDE', 'GECE YARISI', 'DOLUNAYDA', 'ARTIK BEKLEME']
const WHO = ['ARKANDAKİ', 'BİR TANIIDIĞIN', 'İSMİ SÖYLENMEZ', 'GÖLGELER İÇİNDE BİRİ', 'SEN BİLİRSİN']
const WHERE = ['ARKANDA', 'AYNANIN ARKASINDA', 'KAPININ ARKASINDA', 'ÇOK YAKININDA', 'SENİNLE GELDİ']
const WHY = ['KADER BÖYLE İSTEDİ', 'SEN ÇAĞIRDIN', 'BİLME DAHA İYİ', 'ÇÜNKÜ KAPIN AÇIK', 'SEBEBİ SEN']
const COUNT = ['3', '7', '13', '9', '21', 'ÜÇ', 'YEDİ', 'ON ÜÇ']
const NAME = ['GİZLİ KALIR', 'TAHTADA YAZILI', 'SEN BİLİYORSUN', 'İSMİN SANA SORULUR']
const ALONE = ['ASLA YALNIZ DEĞİLSİN', 'ARKANDA BİRİ VAR', 'BİZ BURADAYIZ', 'HİÇBİR ZAMAN TEK DEĞİLSİN']
const LOVE = ['O SENİ DÜŞÜNÜYOR', 'KALBİN BİLİYOR', 'EVET AMA GEÇ', 'BİR BAŞKASI VAR', 'HENÜZ DEĞİL', 'GÖNLÜNÜ DİNLE']
const WORK = ['PARA YOLDA', 'İŞ DEĞİŞECEK', 'RIZIK YAKIN', 'BORÇUN KAPANIR', 'SABIR ET', 'KAPI AÇILACAK']
const HEALTH = ['GEÇECEK', 'RAHATLAYACAKSIN', 'VÜCUDUN BİLİR', 'GEÇ OLSUN GÜÇ OLUR']
const DEATH = ['KORKMA', 'HENÜZ DEĞİL', 'SANA DOKUNAMAM', 'BİLME DAHA İYİ', 'GÜVENDE OL']
const SPIRIT = ['BURADAYIZ', 'SENİ DUYUYORUZ', 'SENİ İZLİYORUZ', 'ALKARISI BİLİR', 'ÇAĞIRMA BİZİ', 'KAPI ARALIK']
const YES_RICH = ['KESİNLİKLE EVET', 'ASLA', 'BELKİ', 'YAKINDA BİLİRSİN', 'SORMA', 'ÜÇ KERE DÜŞÜN']
const YES_NO = ['EVET', 'HAYIR'] as const

/* ------------------------------ soru tipi testi ------------------------------ */

/** Soru eki: "mi / mı / mu / mü" ayrı ya da bitişik ("geliyormu", "yalnizmiyim"). */
const Q_PARTICLE =
  /(^|\s)(mi|mı|mu|mü)(y(im|ım|im|üm|sin|sın|sun|sün|z|ız|le|la|m[ıiuü]s[ıiuü]n))?(?=(\s|$))|(\w+m[ıiuü])(y[ıiuü]m|s[ıiuü]n|z|lar|ler|m[ıiuü]s[ıiuü]n)?(?=(\s|$))/

/** q = aksansız, qa = aksanlı — aksanı anlam taşıyan kalıplar qa'da aranır. */
const RULES: { pool: string[]; test: (q: string, qa: string) => boolean }[] = [
  { pool: GREETING, test: (q) => has(q, /\b(merhaba|selam|selamlar|gunaydin|iyi geceler|hos geldin|hey)\b/) },
  {
    pool: WHEN,
    test: (q) => has(q, /\b(ne zaman|kacta|kac ta|hangi gun|hangi ay|saat kac|kac yilda|kac gune|kac yasta)\b/),
  },
  { pool: WHO, test: (q) => has(q, /\b(kim|kimdir|kimin|kiminle|kimle|kimdi|kimi)\b/) },
  { pool: WHERE, test: (q) => has(q, /\b(nerede|nereye|nerden|nereden|hangi yer|hangi taraf|yanimda mi)\b/) },
  { pool: WHY, test: (q) => has(q, /\b(neden|nicin|niye|sebebi ne|hangi sebep)\b/) },
  {
    pool: COUNT,
    test: (q) => has(q, /\b(kac tane|kac kisi|kac yas|kac para|kac km|kac saat|kac kilo|sayi)\b/) || has(q, /(^|\s)kac\b/),
  },
  { pool: NAME, test: (_q, qa) => has(qa, /\b(isim ne|isimim|ismim|ismi ne|adim ne|adimi|ben kimim|kimim)\b/) },
  {
    pool: ALONE,
    test: (q) => has(q, /\b(yalniz|yalniz miyim|tek basima|tekbabama|kimse yok|biri var mi|biri mi var)\b/),
  },
  {
    pool: LOVE,
    test: (q) => has(q, /\b(ask\w*|sev\w*|evlen\w*|nisan\w*|kalp\w*|kalb\w*|gonl\w*|gonul\w*|ayrilik|doner mi)\b/),
  },
  {
    pool: WORK,
    test: (q, qa) =>
      has(q, /\b(para\w*|zengin|borc\w*|maas|kariyer|ticaret|satis|patron|is bul\w*|isten cikar\w*)\b/) ||
      has(qa, /\biş(im|in|te|ten|ler|imi)?(?=(\s|$))/),
  },
  {
    pool: HEALTH,
    test: (q) => has(q, /\b(hasta\w*|saglik\w*|iyiles\w*|ameliyat|agri\w*|tedavi|hastalik|iyi hiss)\b/),
  },
  {
    pool: DEATH,
    test: (q, qa) =>
      // \b ASCII köklüdür — "öl" öneki için harf-olmayan sınır elle kurulur
      has(qa, /(^|[^\p{L}])öl(mek|üm|ür|ecek|ecekm|üyorum|düm|m)?(?![\p{L}])/u) ||
      has(q, /\b(kork\w*|lanet\w*|katil|zarar\w*|acitir mi|acir mi)\b/),
  },
  {
    pool: SPIRIT,
    test: (q, qa) =>
      has(q, /\b(ruh\w*|hayalet\w*|cin\w*|peri\w*|iblis|seytan|medyum|buyu\w*)\b/) ||
      has(qa, /(^|[^\p{L}])(cadı\w*|alkarısı|korku evi)(?![\p{L}])/u),
  },
]

/* -------------------------------- ana seçici -------------------------------- */

let lastPick = ''

function pickFrom(pool: string[]): string {
  if (pool.length === 0) return 'SESSİZ OL'
  if (pool.length === 1) return pool[0]
  let pick = pool[Math.floor(Math.random() * pool.length)]
  let guard = 0
  while (pick === lastPick && guard++ < 6) {
    pick = pool[Math.floor(Math.random() * pool.length)]
  }
  lastPick = pick
  return pick
}

/** Tahtada olmayan karakterleri temizler (sadece harf, rakam ve boşluk kalır). */
function sanitize(ans: string): string {
  return ans
    .toLocaleUpperCase('tr-TR')
    .replace(/[^A-ZÇĞİÖŞÜ0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Soruya göre planşet cevabı üretir.
 * @param question ziyaretçinin yazdığı soru
 * @param fallbackPool admin panelindeki genel cevap havuzu — kural tutmazsa konuşur
 */
export function pickOuijaAnswer(question: string, fallbackPool: string[]): string {
  const qa = base(question)
  const q = deaccent(qa)

  // konu kuralı — ilk tutan kazanır (evet/hayır sorularına da daha "ruhlu" cevap)
  for (const rule of RULES) {
    if (rule.test(q, qa)) return sanitize(pickFrom(rule.pool))
  }

  // soru eki taşıyan kapalı (evet/hayır) soruları — net cevap + bazen zengin varyant
  if (has(q, Q_PARTICLE)) {
    const coin = Math.random()
    if (coin < 0.34) return pickFrom([...YES_NO])
    if (coin < 0.62) return sanitize(pickFrom(YES_RICH))
    return pickFrom([...YES_NO])
  }

  // hiçbir kural tutmadı — admin havuzu (varsayılanlar dahil)
  return sanitize(pickFrom(fallbackPool.length ? fallbackPool : ['SESSİZ OL', 'SONRA TEKRAR SOR']))
}
