/**
 * Google Places API (New) yardımcısı — "Google'dan Yorumları Çek" özelliği.
 *
 * API anahtarı sunucu tarafında saklanır (GOOGLE_PLACES_API_KEY), istemciye asla
 * sızmaz. Anahtar HTTP-referer kısıtlı olduğundan her istek site referer'ıyla
 * gönderilir (sunucudan yapilan isteklerde Referer başlığı serbestçe ayarlanabilir).
 *
 * Alan eşlemesi:
 *  - rating / userRatingCount  → "Place Details Enterprise" SKU (anahtarda açık)
 *  - reviews                   → "Place Details Enterprise + Atmosphere" SKU
 *    SKU kapalıysa Google hata vermez, alanı sessizce boş döndürür; arayüzde bu
 *    duruma özel yönlendirme gösterilir.
 */

const REFERER = 'https://alkarisikorkuevi.com.tr/'
const PLACES_BASE = 'https://places.googleapis.com'

export interface PlaceSummary {
  placeId: string
  name: string
  address: string
  rating: number
  userRatingCount: number
  mapsUri: string
}

export interface PlaceReview {
  author: string
  rating: number
  text: string
  dateLabel: string
  publishTime: string
}

export function placesKey(): string {
  return (process.env.GOOGLE_PLACES_API_KEY || '').trim()
}

interface RawPlace {
  id?: string
  displayName?: { text?: string }
  formattedAddress?: string
  rating?: number
  userRatingCount?: number
  googleMapsUri?: string
  reviews?: RawReview[]
  places?: RawPlace[] // searchText yanıtı: { places: [...] }
}

interface RawReview {
  relativePublishTimeDescription?: string
  rating?: number
  publishTime?: string
  text?: { text?: string }
  originalText?: { text?: string }
  authorAttribution?: { displayName?: string }
}

async function placesJson(url: string, init: RequestInit, fieldMask: string): Promise<RawPlace> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': placesKey(),
      'X-Goog-FieldMask': fieldMask,
      Referer: REFERER,
      ...(init.headers || {}),
    },
    cache: 'no-store',
  })
  const data: unknown = await res.json().catch(() => null)
  if (!res.ok || (data as { error?: { message?: string } })?.error) {
    const msg =
      (data as { error?: { message?: string } })?.error?.message || `Places API hatası (HTTP ${res.status})`
    throw new Error(msg)
  }
  return (data as RawPlace) ?? {}
}

/** Serbest metinle işletmeyi bulur (en iyi eşleşme). */
export async function searchPlace(query: string): Promise<PlaceSummary | null> {
  const raw = await placesJson(
    `${PLACES_BASE}/v1/places:searchText`,
    { method: 'POST', body: JSON.stringify({ textQuery: query, languageCode: 'tr', regionCode: 'tr' }) },
    'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.googleMapsUri',
  )
  const p = raw.places?.[0]
  if (!p?.id) return null
  return toSummary(p)
}

/** Yer kimliğinden detay + yorumları çeker (reviews SKU kapalıysa boş dizi). */
export async function fetchPlaceDetails(placeId: string): Promise<{ place: PlaceSummary; reviews: PlaceReview[] }> {
  const p = await placesJson(
    `${PLACES_BASE}/v1/places/${encodeURIComponent(placeId)}?languageCode=tr`,
    { method: 'GET' },
    'id,displayName,formattedAddress,rating,userRatingCount,googleMapsUri,reviews',
  )
  if (!p?.id) throw new Error('Yer bulunamadı — yer kimliğini kontrol edin.')
  const reviews: PlaceReview[] = (p.reviews || [])
    .map((r) => ({
      author: (r.authorAttribution?.displayName || 'Google kullanıcısı').slice(0, 80),
      rating: Math.min(5, Math.max(1, Math.round(r.rating || 0))),
      text: (r.text?.text || r.originalText?.text || '').trim().slice(0, 1000),
      dateLabel: (r.relativePublishTimeDescription || '').slice(0, 60),
      publishTime: r.publishTime || '',
    }))
    .filter((r) => r.text.length > 1)
  return { place: toSummary(p), reviews }
}

function toSummary(p: RawPlace): PlaceSummary {
  return {
    placeId: p.id || '',
    name: p.displayName?.text || '',
    address: p.formattedAddress || '',
    rating: Number(p.rating || 0),
    userRatingCount: Number(p.userRatingCount || 0),
    mapsUri: p.googleMapsUri || '',
  }
}

/** Yinelenen yorum eşleşmesi için metni normalize eder (büyük/küçük harf + noktalama). */
export function reviewFingerprint(author: string, text: string): string {
  const norm = (s: string) =>
    s
      .toLocaleLowerCase('tr')
      .replace(/[^a-z0-9çğıöşü ]/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
  return `${norm(author).slice(0, 40)}|${norm(text).slice(0, 80)}`
}
