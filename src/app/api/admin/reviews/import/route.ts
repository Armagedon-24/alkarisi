import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isValidToken } from '@/lib/admin'
import { mergeSettings } from '@/lib/site-settings'
import { fetchPlaceDetails, placesKey, reviewFingerprint, searchPlace } from '@/lib/google-places'

/**
 * "Google'dan Yorumları Çek" — admin Google Yorumları sekmesi.
 *
 * 1) Yer kimliği: gövdede placeId → kayıtlı settings.testimonials.googlePlaceId →
 *    otomatik arama ("Alkarısı Korku Evi Isparta") sırasıyla bulunur ve kaydedilir.
 * 2) Place Details: puan (4.8), toplam yorum sayısı (275) ve harita linki çekilir;
 *    FISILTILAR bölümündeki Google puan rozetine otomatik yazılır.
 * 3) reviews alanı doluysa her yorum googleReview tablosuna eklenir (aynı yazar +
 *    aynı metin tekrar eklenmez). SKU kapalıysa alan boş gelir → puan yine güncellenir
 *    ve arayüze SKU uyarısı döner.
 */

const DEFAULT_QUERY = 'Alkarısı Korku Evi Isparta'

export async function POST(req: NextRequest) {
  if (!isValidToken(req.headers.get('x-admin-token'))) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }
  if (!placesKey()) {
    return NextResponse.json({ error: 'GOOGLE_PLACES_API_KEY sunucuya eklenmemiş.' }, { status: 400 })
  }

  try {
    const body = await req.json().catch(() => null)
    const explicitId = typeof body?.placeId === 'string' ? body.placeId.trim() : ''

    // ---- 1) yer kimliğini çöz ----
    let placeId = explicitId
    if (!placeId) {
      const row = await db.siteSetting.findUnique({ where: { key: 'site' } })
      const stored = row ? mergeSettings(safeParse(row.value)) : null
      placeId = stored?.testimonials.googlePlaceId?.trim() || ''
    }
    let searched = false
    if (!placeId) {
      const found = await searchPlace(DEFAULT_QUERY)
      if (!found) {
        return NextResponse.json(
          { error: "Google'da işletme bulunamadı — arama sorgusunu kontrol edin." },
          { status: 404 },
        )
      }
      placeId = found.placeId
      searched = true
    }

    // ---- 2) detay + yorumlar ----
    let place
    let reviews
    try {
      const det = await fetchPlaceDetails(placeId)
      place = det.place
      reviews = det.reviews
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Google isteği başarısız.'
      // referrer kısıtı / anahtar geçersiz gibi durumlarda anlaşılır mesaj
      if (/PERMISSION_DENIED|referer/i.test(msg)) {
        return NextResponse.json(
          { error: 'Google anahtarı referer kısıtlaması nedeniyle isteği reddetti.' },
          { status: 502 },
        )
      }
      return NextResponse.json({ error: msg }, { status: 502 })
    }

    // ---- 3) ayarlara puan/sayı/yer kimliği yaz ----
    const setRow = await db.siteSetting.findUnique({ where: { key: 'site' } })
    const settings = mergeSettings(safeParse(setRow?.value))
    const ts = settings.testimonials
    ts.googlePlaceId = place.placeId
    if (place.rating > 0) ts.googleRating = String(place.rating).replace('.', ',')
    if (place.userRatingCount > 0) ts.googleCount = String(place.userRatingCount)
    if (place.mapsUri) {
      // googleUrl boşsa ya da eski arama linkiyse gerçek harita linkine yükselt
      if (!ts.googleUrl || /google\.com\/search/.test(ts.googleUrl)) ts.googleUrl = place.mapsUri
    }
    await db.siteSetting.upsert({
      where: { key: 'site' },
      update: { value: JSON.stringify(settings) },
      create: { key: 'site', value: JSON.stringify(settings) },
    })

    // ---- 4) yorumları içe aktar (yinelenenleri atla) ----
    let added = 0
    let skipped = 0
    if (reviews.length > 0) {
      const existing = await db.googleReview.findMany({ select: { author: true, text: true, sortOrder: true } })
      const seen = new Set(existing.map((r) => reviewFingerprint(r.author, r.text)))
      const maxSort = existing.reduce((m, r) => Math.max(m, r.sortOrder ?? 0), 0)
      // Yeni gelen yorumları en üste taşı: Google sırasını koruyarak (ilk gelen en üste)
      let nextOrder = maxSort + reviews.filter((r) => !seen.has(reviewFingerprint(r.author, r.text))).length
      for (const r of reviews) {
        const fp = reviewFingerprint(r.author, r.text)
        if (seen.has(fp)) {
          skipped++
          continue
        }
        await db.googleReview.create({
          data: {
            author: r.author,
            rating: r.rating,
            text: r.text,
            dateLabel: r.dateLabel,
            visible: true,
            sortOrder: nextOrder--,
          },
        })
        seen.add(fp)
        added++
      }
    }

    return NextResponse.json({
      ok: true,
      placeName: place.name,
      placeId: place.placeId,
      searched,
      rating: place.rating,
      userRatingCount: place.userRatingCount,
      reviewsFetched: reviews.length,
      added,
      skipped,
      reviewsUnavailable: reviews.length === 0,
      // Atmosfer SKU'su (yorum metni/fotoğraf alanları) projede kapalıysa Google
      // hata vermeden alanı boş döndürür → arayüz kurulum rehberini gösterir.
      skuBlocked: reviews.length === 0,
    })
  } catch (e) {
    console.error('google import error', e)
    const detail = e instanceof Error ? e.message : String(e)
    const safeDetail = detail.replace(/key=[^&\s]+/gi, 'key=[gizli]').slice(0, 180)
    const missingTable = /no such table|relation .* does not exist|D1_ERROR/i.test(detail)
    const missingBinding = /binding bulunamad|D1 binding/i.test(detail)
    const baseError = missingBinding
      ? 'Veritabanı bağlantısı bulunamadı (Cloudflare D1 binding "DB" eksik).'
      : missingTable
        ? 'Veritabanı tablosu eksik. D1 şemasını uygulayın (db/d1-schema.sql).'
        : `İçe aktarma başarısız oldu. (${safeDetail})`

    return NextResponse.json(
      {
        error: baseError,
        detail: safeDetail,
      },
      { status: 500 }
    )
  }
}

function safeParse(v: string | undefined): unknown {
  if (!v) return null
  try {
    return JSON.parse(v)
  } catch {
    return null
  }
}
