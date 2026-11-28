import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateHintCode, isValidToken } from '@/lib/admin'

function auth(req: NextRequest) {
  return isValidToken(req.headers.get('x-admin-token'))
}

/** Manuel ipucu kodu oluştur (admin) */
export async function POST(req: NextRequest) {
  if (!auth(req)) return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  try {
    const body = await req.json().catch(() => ({}))
    const groupName = (typeof body.groupName === 'string' ? body.groupName.trim() : '').slice(0, 60)
    const note = (typeof body.note === 'string' ? body.note.trim() : '').slice(0, 200)

    if (!groupName) {
      return NextResponse.json({ error: 'Grup adı gerekli.' }, { status: 400 })
    }

    let code = generateHintCode()
    for (let i = 0; i < 5; i++) {
      const exists = await db.hintCode.findUnique({ where: { code } })
      if (!exists) break
      code = generateHintCode()
    }

    const hint = await db.hintCode.create({
      data: { code, groupName, source: 'admin', note: note || 'Manuel oluşturuldu' },
    })
    return NextResponse.json({ hint })
  } catch (e) {
    console.error('admin hint create error', e)
    return NextResponse.json({ error: 'Oluşturulamadı.' }, { status: 500 })
  }
}

/** Kullanıldı / geri al işaretle */
export async function PATCH(req: NextRequest) {
  if (!auth(req)) return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  try {
    const body = await req.json().catch(() => ({}))
    const id = typeof body.id === 'string' ? body.id : ''
    const used = Boolean(body.used)
    if (!id) return NextResponse.json({ error: 'ID gerekli.' }, { status: 400 })

    const hint = await db.hintCode.update({
      where: { id },
      data: { used, usedAt: used ? new Date() : null },
    })
    return NextResponse.json({ hint })
  } catch (e) {
    console.error('admin hint patch error', e)
    return NextResponse.json({ error: 'Güncellenemedi.' }, { status: 500 })
  }
}

/** Sil */
export async function DELETE(req: NextRequest) {
  if (!auth(req)) return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  try {
    const id = req.nextUrl.searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'ID gerekli.' }, { status: 400 })
    await db.hintCode.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('admin hint delete error', e)
    return NextResponse.json({ error: 'Silinemedi.' }, { status: 500 })
  }
}
