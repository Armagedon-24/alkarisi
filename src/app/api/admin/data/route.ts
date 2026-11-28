import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isValidToken } from '@/lib/admin'

/** Türkçe uyumlu grup adı normalizasyonu — "Karanlık Beşli" ≈ "karanlık beşli" */
const normGroup = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .replace(/\s+/g, ' ')
    .trim()

/**
 * Tek model sorgusu — tablo eksikse (eski şema) veya hata olursa BOŞ döner.
 * Böylece tek bir sorun tüm admin panelini 500 ile çökertmez.
 */
async function safe<T>(fn: () => Promise<T[]>, label: string): Promise<T[]> {
  try {
    return await fn()
  } catch (e) {
    console.error(`admin data: ${label} okunamadı`, e instanceof Error ? e.message : e)
    return []
  }
}

export async function GET(req: NextRequest) {
  const token = req.headers.get('x-admin-token')
  if (!isValidToken(token)) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }

  try {
    const [hints, talismans, sessions, fortunes, appointments, reviews, whispers] = await Promise.all([
      safe(() => db.hintCode.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }), 'hints'),
      safe(() => db.talisman.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }), 'talismans'),
      safe(() => db.gameSession.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }), 'sessions'),
      safe(() => db.fortuneLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }), 'fortunes'),
      safe(() => db.appointment.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }), 'appointments'),
      safe(
        () =>
          db.googleReview.findMany({
            orderBy: [{ sortOrder: 'desc' }, { createdAt: 'desc' }],
            take: 200,
          }),
        'reviews'
      ),
      safe(() => db.whisper.findMany({ orderBy: { createdAt: 'desc' }, take: 300 }), 'whispers'),
      safe(() => db.whisper.findMany({ orderBy: { createdAt: 'desc' }, take: 300 }), 'whispers'),
    ])

    /* --- randevulara, aynı grup adının kazandığı kodları ekle --- */
    const talByGroup = new Map<string, typeof talismans>()
    const hintByGroup = new Map<string, typeof hints>()
    for (const t of talismans) {
      const k = normGroup(t.groupName)
      const arr = talByGroup.get(k)
      if (arr) arr.push(t)
      else talByGroup.set(k, [t])
    }
    for (const h of hints) {
      const k = normGroup(h.groupName)
      const arr = hintByGroup.get(k)
      if (arr) arr.push(h)
      else hintByGroup.set(k, [h])
    }

    const appointmentView = appointments.map((a) => {
      const k = normGroup(a.groupName)
      return {
        ...a,
        talismans: (talByGroup.get(k) ?? []).map((t) => ({
          id: t.id,
          code: t.code,
          bonusMin: t.bonusMin,
          used: t.used,
        })),
        hints: (hintByGroup.get(k) ?? []).map((h) => ({
          id: h.id,
          code: h.code,
          source: h.source,
          used: h.used,
        })),
      }
    })

    const stats = {
      totalHints: hints.length,
      usedHints: hints.filter((h) => h.used).length,
      totalTalismans: talismans.length,
      usedTalismans: talismans.filter((t) => t.used).length,
      solvedGames: sessions.filter((s) => s.solved).length,
      totalGames: sessions.length,
      bestTimeSec: sessions
        .filter((s) => s.solved && s.durationSec > 0)
        .reduce((m, s) => (m === 0 || s.durationSec < m ? s.durationSec : m), 0),
      newAppointments: appointments.filter((a) => a.status === 'yeni').length,
      totalReviews: reviews.length,
      visibleReviews: reviews.filter((r) => r.visible).length,
    }

    return NextResponse.json({
      hints,
      talismans,
      sessions,
      fortunes,
      appointments: appointmentView,
      reviews,
      whispers,
      stats,
    })
  } catch (e) {
    console.error('admin data error', e)
    return NextResponse.json({ error: 'Veriler alınamadı.' }, { status: 500 })
  }
}
