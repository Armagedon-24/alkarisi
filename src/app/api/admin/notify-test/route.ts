import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isValidToken } from '@/lib/admin'
import { mergeSettings } from '@/lib/site-settings'
import { sendNotification } from '@/lib/notify'

/** Admin — bildirim kanalını test eder ("Test mesajı gönder" butonu). */
export async function POST(req: NextRequest) {
  if (!isValidToken(req.headers.get('x-admin-token'))) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }
  try {
    const row = await db.siteSetting.findUnique({ where: { key: 'site' } })
    const stored = row ? JSON.parse(row.value) : null
    const cfg = mergeSettings(stored).notify

    const result = await sendNotification(
      cfg,
      'Bu bir test mesajıdır 🕯️ Yeni randevular bu kanaldan sana haber verecek.',
      'ALKARISI — BİLDİRİM TESTİ'
    )
    return NextResponse.json(result, { status: result.ok ? 200 : 400 })
  } catch (e) {
    console.error('notify test error', e)
    return NextResponse.json({ ok: false, channel: '-', detail: 'Test başarısız.' }, { status: 500 })
  }
}
