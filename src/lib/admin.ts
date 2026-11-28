import { createHash, randomInt } from 'crypto'

/**
 * Admin yardımcıları — basit gün bazlı token.
 * Şifre YALNIZCA ortam değişkeninden gelir (Vercel: ADMIN_PASSWORD).
 * Kod içinde yedek şifre BULUNMAZ — env yoksa admin girişi tamamen kapanır.
 */
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || ''
export const ADMIN_CONFIGURED = ADMIN_PASSWORD.length > 0

const SALT = 'alkarisi-korku-evi-2026'

export function makeToken(day: string): string {
  return createHash('sha256').update(`${ADMIN_PASSWORD}|${day}|${SALT}`).digest('hex')
}

export function isValidToken(token?: string | null): boolean {
  if (!token) return false
  const now = new Date()
  const today = now.toISOString().slice(0, 10)
  const yesterday = new Date(now.getTime() - 86400000).toISOString().slice(0, 10)
  return token === makeToken(today) || token === makeToken(yesterday)
}

/** Belirsiz karakter içermeyen alfabe (0/O, 1/I yok) */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function randomChars(n: number): string {
  let out = ''
  for (let i = 0; i < n; i++) {
    out += ALPHABET[randomInt(0, ALPHABET.length)]
  }
  return out
}

/** İpucu kodu üret: AK-XXX-XXXX (Alkarısı Kodu) */
export function generateHintCode(): string {
  return `AK-${randomChars(3)}-${randomChars(4)}`
}

/** Tılsım kodu üret: TL-XXXX-XXX */
export function generateTalismanCode(): string {
  return `TL-${randomChars(3)}-${randomChars(3)}`
}
