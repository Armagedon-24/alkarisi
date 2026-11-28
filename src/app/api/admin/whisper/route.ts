import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isValidToken } from '@/lib/admin'

/**
 * Fısıltı Duvarı yönetimi — admin paneli "Fısıltı Duvarı" sekmesi.
 * GET: tümü · PATCH: duvara as/sök (visible) · DELETE: çöpe at
 */

export async function GET(req: NextRequest) {
  if (!isValidToken(req.headers.get('x-admin-token'))) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }
  const whispers = await db.whisper.findMany({ orderBy: { createdAt: 'desc' }, take: 300 })
  return NextResponse.json({ whispers })
}

export async function PATCH(req: NextRequest) {
  if (!isValidToken(req.headers.get('x-admin-token'))) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }
  try {
    const body = await req.json().catch(() => null)
    const id = typeof body?.id === 'string' ? body.id : ''
    if (!id) return NextResponse.json({ error: 'id gerekli.' }, { status: 400 })
    if (typeof body.visible !== 'boolean') {
      return NextResponse.json({ error: 'visible gerekli.' }, { status: 400 })
    }
    const whisper = await db.whisper.update({ where: { id }, data: { visible: body.visible } })
    return NextResponse.json({ ok: true, whisper })
  } catch (e) {
    console.error('whisper patch error', e)
    return NextResponse.json({ error: 'Güncellenemedi.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  if (!isValidToken(req.headers.get('x-admin-token'))) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }
  try {
    const id = req.nextUrl.searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'id gerekli.' }, { status: 400 })
    await db.whisper.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('whisper delete error', e)
    return NextResponse.json({ error: 'Silinemedi.' }, { status: 500 })
  }
}
