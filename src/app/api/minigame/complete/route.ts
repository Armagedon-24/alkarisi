import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateHintCode } from '@/lib/admin'
import { clientIp, rateLimit, tooMany } from '@/lib/rate-limit'

/**
 * Mini oyun tamamlandığında çağrılır.
 * Gruba TEK kullanımlık 1 ipucu hakkı kodu oluşturur.
 * IP başına 5 dk'da 20 istek sınırı — kod üretimi istismara karşı korunur.
 */
export async function POST(req: NextRequest) {
  try {
    const rl = rateLimit(`game:${clientIp(req)}`, 20, 5 * 60_000)
    if (!rl.ok) {
      return NextResponse.json(tooMany(rl.retryAfterSec), { status: 429 })
    }

    const body = await req.json().catch(() => ({}))
    const groupName = (typeof body.groupName === 'string' ? body.groupName.trim() : '').slice(0, 60)
    const durationSec = Math.max(0, Math.min(7200, Number(body.durationSec) || 0))
    const stageReached = Math.max(1, Math.min(3, Number(body.stageReached) || 3))
    const solved = Boolean(body.solved)

    if (!groupName || groupName.length < 2) {
      return NextResponse.json(
        { error: 'Lütfen 2 karakterden uzun bir grup adı girin.' },
        { status: 400 }
      )
    }

    // oyunu kaydet
    await db.gameSession.create({
      data: {
        groupName,
        durationSec,
        stageReached,
        solved,
        solvedAt: solved ? new Date() : null,
      },
    })

    if (!solved) {
      return NextResponse.json({ hintCode: null, message: 'Oyun kaydedildi ama çözülemedi.' })
    }

    // ipucu kodu oluştur
    let code = generateHintCode()
    // ultra düşük çakışma ihtimaline karşı birkaç deneme
    for (let i = 0; i < 5; i++) {
      const exists = await db.hintCode.findUnique({ where: { code } })
      if (!exists) break
      code = generateHintCode()
    }

    const hint = await db.hintCode.create({
      data: {
        code,
        groupName,
        source: 'minigame',
        note: 'Mini kaçış oyunu ödülü — 1 ipucu hakkı',
      },
    })

    return NextResponse.json({
      hintCode: hint.code,
      groupName: hint.groupName,
      createdAt: hint.createdAt,
      message: 'İpucu kodu oluşturuldu.',
    })
  } catch (e) {
    console.error('minigame complete error', e)
    return NextResponse.json({ error: 'Kod oluşturulamadı, tekrar deneyin.' }, { status: 500 })
  }
}
