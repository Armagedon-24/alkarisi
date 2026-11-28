import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { clientIp, rateLimit, tooMany } from '@/lib/rate-limit'

/**
 * Fısıltı Duvarı — herkese açık uç.
 * GET : duvarda asılı fısıltılar (yalnızca görünürler, en yeni üstte)
 * POST: anonim fısıltı bırak — metin + tarih dışında hiçbir şey kaydedilmez
 */

export async function GET() {
  try {
    const whispers = await db.whisper.findMany({
      where: { visible: true },
      orderBy: { createdAt: 'desc' },
      take: 48,
      select: { id: true, text: true, createdAt: true },
    })
    return NextResponse.json({ whispers })
  } catch (e) {
    console.error('whisper get error', e)
    return NextResponse.json({ whispers: [] })
  }
}

export async function POST(req: NextRequest) {
  // spam süzgeci — IP başına 10 dakikada 5 fısıltı
  const rl = rateLimit(`whisper:${clientIp(req)}`, 5, 10 * 60_000)
  if (!rl.ok) return NextResponse.json({ error: tooMany(rl.retryAfterSec).error }, { status: 429 })

  try {
    const body = await req.json().catch(() => null)
    const text = String(body?.text ?? '').trim()
    if (text.length < 3 || text.length > 140) {
      return NextResponse.json({ error: 'Fısıltı 3–140 harf arasında olmalı.' }, { status: 400 })
    }
    if (/https?:\/\/|www\.|@[a-z0-9]/i.test(text)) {
      return NextResponse.json({ error: 'Duvara link asılmaz. Sadece kelimeler.' }, { status: 400 })
    }
    const whisper = await db.whisper.create({
      data: { text },
      select: { id: true, text: true, createdAt: true },
    })
    return NextResponse.json({ ok: true, whisper })
  } catch (e) {
    console.error('whisper post error', e)
    return NextResponse.json({ error: 'Fısıltı duyulmadı, tekrar dene.' }, { status: 500 })
  }
}
