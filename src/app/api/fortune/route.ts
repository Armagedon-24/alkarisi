import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateTalismanCode } from '@/lib/admin'
import { pickFortune } from '@/lib/fortunes'
import { clientIp, rateLimit, tooMany } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  try {
    // IP başına 5 dk'da 20 fal — tılsım kodu doldurup tabloyu şişirmeyi engeller
    const rl = rateLimit(`fortune:${clientIp(req)}`, 20, 5 * 60_000)
    if (!rl.ok) {
      return NextResponse.json(tooMany(rl.retryAfterSec), { status: 429 })
    }

    const body = await req.json().catch(() => ({}))
    const groupName = (typeof body.groupName === 'string' ? body.groupName.trim() : '').slice(0, 60)

    const { symbol, opening, closing } = pickFortune()

    const talismanCode = generateTalismanCode()
    const bonusMin = 3

    await db.talisman.create({
      data: {
        code: talismanCode,
        groupName: groupName || 'Bilinmeyen Misafir',
        omen: `${symbol.name}: ${symbol.reading.slice(0, 80)}...`,
        bonusMin,
      },
    })

    await db.fortuneLog.create({
      data: {
        groupName: groupName || 'Bilinmeyen Misafir',
        omen: symbol.name,
      },
    })

    return NextResponse.json({
      symbol: { id: symbol.id, name: symbol.name, emoji: symbol.emoji },
      opening,
      reading: symbol.reading,
      closing,
      talisman: { code: talismanCode, bonusMin },
    })
  } catch (e) {
    console.error('fortune error', e)
    return NextResponse.json({ error: 'Fincan kırıldı, tekrar deneyin.' }, { status: 500 })
  }
}
