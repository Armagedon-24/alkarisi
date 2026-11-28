import { NextRequest, NextResponse } from 'next/server'
import { ADMIN_CONFIGURED, ADMIN_PASSWORD, makeToken } from '@/lib/admin'
import { clientIp, rateLimit, tooMany } from '@/lib/rate-limit'

/**
 * Admin girişi.
 * - IP başına 5 dakikada 8 deneme sınırı (brute-force yavaşlatması).
 * - Şifre yalnızca ADMIN_PASSWORD env'sinden gelir; env yoksa giriş kapalıdır.
 *   Yanlış şifre ile aynı mesaj döner (bilgi sızıntısı yok).
 */
export async function POST(req: NextRequest) {
  try {
    const rl = rateLimit(`login:${clientIp(req)}`, 8, 5 * 60_000)
    if (!rl.ok) {
      return NextResponse.json(tooMany(rl.retryAfterSec), { status: 429 })
    }

    const body = await req.json().catch(() => ({}))
    const password = typeof body.password === 'string' ? body.password : ''

    if (!ADMIN_CONFIGURED || !password || password !== ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Hatalı şifre. Gölge ev tanımıyor seni...' }, { status: 401 })
    }

    const today = new Date().toISOString().slice(0, 10)
    return NextResponse.json({ token: makeToken(today) })
  } catch (e) {
    console.error('admin login error', e)
    return NextResponse.json({ error: 'Giriş başarısız.' }, { status: 500 })
  }
}
