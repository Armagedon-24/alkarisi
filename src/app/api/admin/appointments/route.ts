import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isValidToken } from '@/lib/admin'

/** Randevu durumunu değiştir: yeni ↔ dönüldü */
export async function PATCH(req: NextRequest) {
  if (!isValidToken(req.headers.get('x-admin-token'))) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }
  try {
    const body = await req.json().catch(() => null)
    const id = typeof body?.id === 'string' ? body.id : ''
    const status = body?.status === 'donuldu' ? 'donuldu' : 'yeni'
    if (!id) return NextResponse.json({ error: 'id gerekli.' }, { status: 400 })

    const updated = await db.appointment.update({ where: { id }, data: { status } })
    return NextResponse.json({ ok: true, status: updated.status })
  } catch (e) {
    console.error('appointment patch error', e)
    return NextResponse.json({ error: 'Güncellenemedi.' }, { status: 500 })
  }
}

/** Randevuyu sil (test/spam kayıtları temizlemek için) */
export async function DELETE(req: NextRequest) {
  if (!isValidToken(req.headers.get('x-admin-token'))) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }
  try {
    const id = req.nextUrl.searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'id gerekli.' }, { status: 400 })

    await db.appointment.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('appointment delete error', e)
    return NextResponse.json({ error: 'Silinemedi.' }, { status: 500 })
  }
}
