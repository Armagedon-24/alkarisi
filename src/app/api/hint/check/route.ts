import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * İpucu kodu durum sorgusu (herkese açık).
 * Kodu tüketmez; yalnızca geçerlilik bilgisini döner.
 */
export async function GET(req: NextRequest) {
  try {
    const raw = req.nextUrl.searchParams.get('code') || ''
    const code = raw.trim().toUpperCase()
    if (!code) {
      return NextResponse.json({ error: 'Kod gerekli.' }, { status: 400 })
    }

    const hint = await db.hintCode.findUnique({ where: { code } })
    if (!hint) {
      return NextResponse.json({ found: false, valid: false })
    }

    return NextResponse.json({
      found: true,
      valid: !hint.used,
      used: hint.used,
      groupName: hint.groupName,
      note: hint.note,
      createdAt: hint.createdAt,
      usedAt: hint.usedAt,
    })
  } catch (e) {
    console.error('hint check error', e)
    return NextResponse.json({ error: 'Sorgu başarısız.' }, { status: 500 })
  }
}
