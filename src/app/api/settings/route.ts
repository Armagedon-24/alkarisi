import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isValidToken } from '@/lib/admin'
import { mergeSettings } from '@/lib/site-settings'

const KEY = 'site'

function publicSettings(s: ReturnType<typeof mergeSettings>) {
  const { notify: _gizli, ...safe } = s
  return safe
}

export async function GET(req: NextRequest) {
  try {
    const isAdmin = isValidToken(req.headers.get('x-admin-token'))
    const row = await db.siteSetting.findUnique({ where: { key: KEY } })
    let stored: unknown = null
    if (row && typeof row.value === 'string') {
      try {
        stored = JSON.parse(row.value)
      } catch {
        stored = null
      }
    }
    const settings = mergeSettings(stored)
    return NextResponse.json({ settings: isAdmin ? settings : publicSettings(settings) })
  } catch (e) {
    console.error('settings GET error', e)
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ error: 'Ayarlar okunamadı.', detail: msg }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    if (!isValidToken(req.headers.get('x-admin-token'))) {
      return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401 })
    }
    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Geçersiz gövde.' }, { status: 400 })
    }
    const merged = mergeSettings((body as { settings?: unknown }).settings ?? body)
    const value = JSON.stringify(merged)
    await db.siteSetting.upsert({
      where: { key: KEY },
      update: { value },
      create: { key: KEY, value },
    })
    return NextResponse.json({ ok: true, settings: merged })
  } catch (e) {
    console.error('settings PUT error', e)
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ error: 'Ayarlar kaydedilemedi.', detail: msg }, { status: 500 })
  }
}
