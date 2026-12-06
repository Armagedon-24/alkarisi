import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateHintCode, generateTalismanCode } from '@/lib/admin'
import { clientIp, rateLimit, tooMany } from '@/lib/rate-limit'

const REWARDS = {
  dakika: { label: '+3 Dakika Ek Süre', bonusMin: 3 },
  ipucu: { label: '1 İpucu Hakkı', bonusMin: 0 },
} as const

type RewardKey = keyof typeof REWARDS

export async function POST(req: NextRequest) {
  try {
    const rl = rateLimit(`reward:${clientIp(req)}`, 10, 10 * 60_000)
    if (!rl.ok) {
      return NextResponse.json(tooMany(rl.retryAfterSec), { status: 429 })
    }

    const body = await req.json().catch(() => ({}))
    const name = (typeof body.name === 'string' ? body.name.trim() : '').slice(0, 60)
    const rewardRaw = typeof body.reward === 'string' ? body.reward : ''
    const reviewerName = (typeof body.reviewerName === 'string' ? body.reviewerName.trim() : '').slice(0, 60)

    if (name.length < 2) {
      return NextResponse.json({ error: 'Ad soyad gerekli.' }, { status: 400 })
    }
    if (rewardRaw !== 'dakika' && rewardRaw !== 'ipucu') {
      return NextResponse.json({ error: 'Geçersiz ödül seçimi.' }, { status: 400 })
    }
    const reward = rewardRaw as RewardKey
    const meta = REWARDS[reward]
    const note = reviewerName
      ? `Google yorumu ödülü (${reviewerName})`
      : 'Google yorumu ödülü'

    if (reward === 'ipucu') {
      let code = generateHintCode()
      for (let i = 0; i < 5; i++) {
        const exists = await db.hintCode.findUnique({ where: { code } })
        if (!exists) break
        code = generateHintCode()
      }

      const hint = await db.hintCode.create({
        data: {
          code,
          groupName: name,
          source: 'yorum',
          note,
        },
      })

      return NextResponse.json({
        ok: true,
        kind: 'hint',
        code: hint.code,
        reward,
        label: meta.label,
        name,
      })
    }

    // dakika = talisman
    let code = generateTalismanCode()
    for (let i = 0; i < 5; i++) {
      const exists = await db.talisman.findUnique({ where: { code } })
      if (!exists) break
      code = generateTalismanCode()
    }

    const talisman = await db.talisman.create({
      data: {
        code,
        groupName: name,
        omen: `Google Yorumu Ödülü: ${meta.label}`,
        bonusMin: meta.bonusMin,
      },
    })

    return NextResponse.json({
      ok: true,
      kind: 'talisman',
      code: talisman.code,
      reward,
      label: meta.label,
      name,
    })
  } catch (e) {
    console.error('reward create error', e)
    const detail = e instanceof Error ? e.message : String(e)
    // Tablo eksikse (D1'de şema uygulanmamış) kullanıcıya anlaşılır mesaj ver
    const missingTable = /no such table|relation .* does not exist|D1_ERROR/i.test(detail)
    return NextResponse.json(
      {
        error: missingTable
          ? 'Ödül sistemi henüz hazır değil (veritabanı tablosu eksik). Lütfen yöneticiyle iletin.'
          : 'Ödül kodu oluşturulamadı. Lütfen biraz sonra tekrar deneyin.',
        // Tanılama için (kullanıcıya zarar vermez, destek için faydalı)
        detail: detail.slice(0, 180),
      },
      { status: 500 }
    )
  }
}
