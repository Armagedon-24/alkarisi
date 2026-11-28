import { NextRequest, NextResponse, after } from 'next/server'
import { db } from '@/lib/db'
import { mergeSettings } from '@/lib/site-settings'
import { buildAppointmentMessage, sendNotification } from '@/lib/notify'
import { clientIp, rateLimit, tooMany } from '@/lib/rate-limit'

/**
 * YÜZLEŞME formundan gelen randevu talebi.
 * Kayıt DB'ye alınır; cevap döndükten SONRA (after) ayarlanan kanala
 * bildirim gider — misafirin beklemez.
 * IP başına 5 dk'da 8 randevu sınırı: bildirim kanalına spam yapılmasını engeller.
 */
export async function POST(req: NextRequest) {
  try {
    const rl = rateLimit(`appt:${clientIp(req)}`, 8, 5 * 60_000)
    if (!rl.ok) {
      return NextResponse.json(tooMany(rl.retryAfterSec), { status: 429 })
    }

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 })
    }

    const groupName = (typeof body.groupName === 'string' ? body.groupName.trim() : '').slice(0, 60)
    const phoneRaw = (typeof body.phone === 'string' ? body.phone.trim() : '').slice(0, 25)
    const phoneDigits = phoneRaw.replace(/\D/g, '')
    const partySize = Math.max(1, Math.min(60, Number(body.partySize) || 4))
    const preferredAt = (typeof body.preferredAt === 'string' ? body.preferredAt.trim() : '').slice(0, 40)
    const note = (typeof body.note === 'string' ? body.note.trim() : '').slice(0, 300) || null

    if (groupName.length < 2) {
      return NextResponse.json({ error: 'Lütfen adını yaz.' }, { status: 400 })
    }
    if (phoneDigits.length < 10) {
      return NextResponse.json({ error: 'Geçerli bir telefon numarası yaz.' }, { status: 400 })
    }
    if (!preferredAt) {
      return NextResponse.json({ error: 'Gece (tarih) seçilmedi.' }, { status: 400 })
    }

    const appt = await db.appointment.create({
      data: { groupName, phone: phoneRaw, partySize, preferredAt, note },
    })

    /* ------------------------------ bildirim ------------------------------ */
    const message = buildAppointmentMessage({
      groupName,
      phone: phoneRaw,
      partySize,
      preferredAt,
      note,
    })

    let cfg: ReturnType<typeof mergeSettings>['notify']
    try {
      const row = await db.siteSetting.findUnique({ where: { key: 'site' } })
      const stored = row ? JSON.parse(row.value) : null
      cfg = mergeSettings(stored).notify
    } catch {
      cfg = mergeSettings(null).notify
    }

    after(async () => {
      const r = await sendNotification(cfg, message)
      if (r.ok) {
        console.info(`[randevu] bildirim gönderildi (${r.channel}): ${groupName}`)
      } else {
        console.warn(`[randevu] bildirim GÖNDERİLEMEDİ (${r.channel}): ${r.detail}`)
      }
    })

    return NextResponse.json({ ok: true, id: appt.id })
  } catch (e) {
    console.error('appointment error', e)
    return NextResponse.json({ error: 'Randevu kaydedilemedi, tekrar dene.' }, { status: 500 })
  }
}
