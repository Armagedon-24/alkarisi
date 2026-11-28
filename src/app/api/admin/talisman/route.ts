import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isValidToken } from '@/lib/admin'

/** Tılsım kullanıldı / geri al işaretle (admin) */
export async function PATCH(req: NextRequest) {
  const token = req.headers.get('x-admin-token')
  if (!isValidToken(token)) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }
  try {
    const body = await req.json().catch(() => ({}))
    const id = typeof body.id === 'string' ? body.id : ''
    const used = Boolean(body.used)
    if (!id) return NextResponse.json({ error: 'ID gerekli.' }, { status: 400 })

    const talisman = await db.talisman.update({
      where: { id },
      data: { used, usedAt: used ? new Date() : null },
    })
    return NextResponse.json({ talisman })
  } catch (e) {
    console.error('admin talisman patch error', e)
    return NextResponse.json({ error: 'Güncellenemedi.' }, { status: 500 })
  }
}
