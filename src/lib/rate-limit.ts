/**
 * Basit bellek-içi hız sınırlayıcı (IP + kapsam başına sabit pencere).
 * Serverless'ta örnek (instance) başına çalışır; tam koruma değildir ama
 * brute-force ve spam patlamalarını kesmek için yeterlidir.
 */

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()
let lastSweep = Date.now()

/** İsteğin IP'sini Vercel standart başlıklarından çözer. */
export function clientIp(req: { headers: { get(name: string): string | null } }): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim().slice(0, 60)
  return req.headers.get('x-real-ip')?.slice(0, 60) || 'bilinmeyen'
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: boolean; retryAfterSec: number } {
  const now = Date.now()

  // eski kovaları arada süpür (bellek şişmesin)
  if (now - lastSweep > 5 * 60_000) {
    for (const [k, b] of buckets) if (b.resetAt < now) buckets.delete(k)
    lastSweep = now
  }

  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, retryAfterSec: 0 }
  }

  bucket.count += 1
  if (bucket.count > limit) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) }
  }
  return { ok: true, retryAfterSec: 0 }
}

/** Sınıra takılan istekler için standart 429 cevabı üretir. */
export function tooMany(retryAfterSec: number): { error: string; retryAfter: number } {
  const dk = Math.max(1, Math.ceil(retryAfterSec / 60))
  return {
    error: `Çok fazla deneme yaptın — gölge ev senden nefes tutuyor. ${dk} dk sonra tekrar dene.`,
    retryAfter: retryAfterSec,
  }
}
