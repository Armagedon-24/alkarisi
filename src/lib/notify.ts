import type { SiteSettings } from '@/lib/site-settings'

/**
 * Randevu bildirim servisi.
 * Yeni randevu geldiğinde ayarlanan kanala mesaj gönderir:
 *  - callmebot : ücretsiz WhatsApp haberi (tek seferlik aktivasyon gerekir)
 *  - ntfy      : telefona anında push bildirimi (ntfy.sh)
 *  - webhook   : genel amaçlı JSON POST (Discord / Slack / n8n vs.)
 */

export type NotifySettings = SiteSettings['notify']

export interface AppointmentPayload {
  groupName: string
  phone: string
  partySize: number
  preferredAt: string
  note?: string | null
}

export interface NotifyResult {
  ok: boolean
  channel: string
  detail: string
}

/** 0551 186 41 25 → 905511864125 */
export function normalizePhone(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('90')) return digits
  if (digits.startsWith('0')) return `90${digits.slice(1)}`
  return digits
}

/** Admin'e gidecek mesaj gövdesi */
export function buildAppointmentMessage(a: AppointmentPayload): string {
  const lines = [
    '🕯️ YENİ RANDEVU — ALKARISI KORKU EVİ',
    `👤 Grup: ${a.groupName}`,
    `👥 Kişi: ${a.partySize}`,
    `🌙 Gece: ${a.preferredAt}`,
    `📞 Telefon: ${a.phone}`,
  ]
  if (a.note) lines.push(`📝 Not: ${a.note}`)
  lines.push('— randevular admin panelinde: Gizli Geçit → Randevular')
  return lines.join('\n')
}

/**
 * Gövdedeki tüm ASCII-dışı karakterleri \uXXXX'e kaçırır.
 * Vercel fetch yığını emoji/UTF-8 gövde baytlarını bozabildiği için
 * ntfy "request body must be valid JSON" hatası veriyordu — saf ASCII
 * JSON her ayrıştırıcıda güvenlidir ve çözüldüğünde aynı metne döner.
 */
function toAsciiJson(payload: unknown): string {
  return JSON.stringify(payload).replace(/[\u0080-\uFFFF]/g, (c) =>
    `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`
  )
}

async function fetchTimeout(url: string, init: RequestInit = {}, ms = 9000): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(ms) })
}

export async function sendNotification(
  cfg: NotifySettings | null | undefined,
  message: string,
  title = '🕯️ YENİ RANDEVU'
): Promise<NotifyResult> {
  if (!cfg || !cfg.enabled) {
    return { ok: false, channel: '-', detail: 'Bildirim kapalı — admin → Site Ayarları → Bildirim' }
  }

  try {
    switch (cfg.provider) {
      /* ------------------------- WhatsApp (CallMeBot) ------------------------- */
      case 'callmebot': {
        const to = normalizePhone(cfg.toPhone)
        const key = (cfg.callmebotKey || '').trim()
        if (!to || !key) {
          return {
            ok: false,
            channel: 'WhatsApp (CallMeBot)',
            detail: 'API anahtarı eksik — admin → Site Ayarları → Bildirim bölümündeki aktivasyon adımlarını uygula.',
          }
        }
        const url =
          `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(`+${to}`)}` +
          `&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(key)}`
        const res = await fetchTimeout(url)
        const body = await res.text()
        if (!res.ok) {
          return { ok: false, channel: 'WhatsApp (CallMeBot)', detail: `HTTP ${res.status} — ${body.slice(0, 140)}` }
        }
        return { ok: true, channel: 'WhatsApp (CallMeBot)', detail: 'Mesaj gönderildi ✓' }
      }

      /* ------------------------------ ntfy (push) ----------------------------- */
      case 'ntfy': {
        const topic = (cfg.ntfyTopic || '').trim()
        if (!topic) {
          return {
            ok: false,
            channel: 'ntfy (push)',
            detail: 'Konu (topic) boş — telefona ntfy app kur, bir konu adı belirle, buraya yaz.',
          }
        }
        // JSON publish — DİKKAT: priority SAYI olmalı (1-5); "high" gibi string
        // verilirse ntfy JSON decode hatası verir. 4 = high.
        const res = await fetchTimeout('https://ntfy.sh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: toAsciiJson({
            topic,
            title,
            message,
            priority: 4,
            tags: ['ghost', 'candle'],
          }),
        })
        if (!res.ok) {
          const body = await res.text()
          return { ok: false, channel: 'ntfy (push)', detail: `HTTP ${res.status} — ${body.slice(0, 140)}` }
        }
        return { ok: true, channel: 'ntfy (push)', detail: 'Push gönderildi ✓' }
      }

      /* --------------------------- genel webhook ------------------------------ */
      case 'webhook': {
        const url = (cfg.webhookUrl || '').trim()
        if (!url) {
          return { ok: false, channel: 'Webhook', detail: 'Webhook URL boş.' }
        }
        const res = await fetchTimeout(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: toAsciiJson({ title, message, at: new Date().toISOString() }),
        })
        if (!res.ok) {
          return { ok: false, channel: 'Webhook', detail: `HTTP ${res.status}` }
        }
        return { ok: true, channel: 'Webhook', detail: 'Gönderildi ✓' }
      }

      default:
        return { ok: false, channel: String(cfg.provider), detail: 'Bilinmeyen bildirim kanalı.' }
    }
  } catch (e) {
    return {
      ok: false,
      channel: String(cfg.provider),
      detail: e instanceof Error ? e.message.slice(0, 160) : 'Bilinmeyen hata',
    }
  }
}
