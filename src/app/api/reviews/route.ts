import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * Google yorumları — herkese açık okuma.
 * Sitedeki FISILTILAR bölümü bu uçtan DB'deki Google yorumlarını çeker.
 */
export async function GET() {
  try {
    const reviews = await db.googleReview.findMany({
      where: { visible: true },
      orderBy: [{ sortOrder: 'desc' }, { createdAt: 'desc' }],
      take: 60,
      select: {
        id: true,
        author: true,
        rating: true,
        text: true,
        dateLabel: true,
      },
    })
    return NextResponse.json({ reviews })
  } catch (e) {
    console.error('reviews get error', e)
    return NextResponse.json({ reviews: [] })
  }
}
