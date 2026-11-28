import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isValidToken } from '@/lib/admin'

/**
 * Google yorumları yönetimi — admin paneli "Google Yorumları" sekmesi.
 * GET: tümü · POST: ekle · PATCH: düzenle/gizle · DELETE: sil
 * Google İşletme sayfasından kopyalanan yorumlar buraya işlenir.
 */

export async function GET(req: NextRequest) {
  if (!isValidToken(req.headers.get('x-admin-token'))) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }
  const reviews = await db.googleReview.findMany({
    orderBy: [{ sortOrder: 'desc' }, { createdAt: 'desc' }],
    take: 200,
  })
  return NextResponse.json({ reviews })
}

export async function POST(req: NextRequest) {
  if (!isValidToken(req.headers.get('x-admin-token'))) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }
  try {
    const body = await req.json().catch(() => null)
    const author = String(body?.author ?? '').trim()
    const text = String(body?.text ?? '').trim()
    const rating = Math.min(5, Math.max(1, Number(body?.rating) || 5))
    const dateLabel = String(body?.dateLabel ?? '').trim().slice(0, 60)
    if (author.length < 2 || text.length < 2) {
      return NextResponse.json({ error: 'İsim ve yorum metni gerekli.' }, { status: 400 })
    }
    const review = await db.googleReview.create({
      data: {
        author: author.slice(0, 80),
        text: text.slice(0, 1000),
        rating,
        dateLabel,
        visible: body?.visible === false ? false : true,
      },
    })
    return NextResponse.json({ ok: true, review })
  } catch (e) {
    console.error('review post error', e)
    return NextResponse.json({ error: 'Eklenemedi.' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  if (!isValidToken(req.headers.get('x-admin-token'))) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
  }
  try {
    const body = await req.json().catch(() => null)
    const id = typeof body?.id === 'string' ? body.id : ''
    if (!id) return NextResponse.json({ error: 'id gerekli.' }, { status: 400 })

    const data: Record<string, unknown> = {}
    if (typeof body.visible === 'boolean') data.visible = body.visible
    if (typeof body.author === 'string' && body.author.trim()) data.author = body.author.trim().slice(0, 80)
    if (typeof body.text === 'string' && body.text.trim()) data.text = body.text.trim().slice(0, 1000)
    if (typeof body.dateLabel === 'string') data.dateLabel = body.dateLabel.trim().slice(0, 60)
    if (body.rating !== undefined) data.rating = Math.min(5, Math.max(1, Number(body.rating) || 5))
    if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder) || 0

    const review = await db.googleReview.update({ where: { id }, data })
    return NextResponse.json({ ok: true, review })
  } catch (e) {
    console.error('review patch error', e)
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
    await db.googleReview.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('review delete error', e)
    return NextResponse.json({ error: 'Silinemedi.' }, { status: 500 })
  }
}
