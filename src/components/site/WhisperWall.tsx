'use client'

/**
 * FISILTI DUVARI — ziyaretçilerin ANONİM bıraktığı fısıltılar duvara asılır.
 * İsim yok, kayıt yok: yalnızca metin + tarih sunucuya gider. Uygunsuz
 * fısıltılar admin panelindeki "Fısıltı Duvarı" sekmesinden sökülür (gizle/sil).
 */

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Pin, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { playMystic } from '@/lib/sound'

interface Whisper {
  id: string
  text: string
  createdAt: string
}

const TILTS = [-1.6, 1.1, -0.7, 1.8, -1.2, 0.9, -1.9, 1.4, -0.5, 1.6]

function relDate(iso: string): string {
  const d = new Date(iso).getTime()
  if (Number.isNaN(d)) return ''
  const days = Math.floor((Date.now() - d) / 86400000)
  if (days <= 0) return 'bugün'
  if (days === 1) return 'dün'
  if (days < 7) return `${days} gün önce`
  if (days < 30) return `${Math.floor(days / 7)} hafta önce`
  if (days < 365) return `${Math.floor(days / 30)} ay önce`
  return `${Math.floor(days / 365)} yıl önce`
}

/** basit spam süzgeci — link ve e-posta duvara asılmaz */
const spammy = (t: string) => /https?:\/\/|www\.|@[a-z0-9]/i.test(t)

export function WhisperWall() {
  const [items, setItems] = useState<Whisper[] | null>(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [mine, setMine] = useState<string[]>([])

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/whisper', { cache: 'no-store' })
      const d = await res.json()
      setItems(Array.isArray(d.whispers) ? d.whispers : [])
    } catch {
      setItems([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const submit = async () => {
    const t = text.trim()
    if (t.length < 3) {
      toast.error('Fısıltı en az 3 harf olmalı — duvar ince şeyleri duymaz.')
      return
    }
    if (t.length > 140) {
      toast.error('Fısıltılar kısa olur — 140 harflik gece.')
      return
    }
    if (spammy(t)) {
      toast.error('Duvara link asılmaz. Sadece kelimeler.')
      return
    }
    setSending(true)
    try {
      const res = await fetch('/api/whisper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: t }),
      })
      const d = await res.json()
      if (!res.ok || !d.whisper) throw new Error(d.error || 'Fısıltı duyulmadı')
      setItems((cur) => [d.whisper, ...(cur ?? [])])
      setMine((cur) => [...cur, d.whisper.id])
      setText('')
      playMystic()
      toast.success('Fısıltın duvara asıldı. O okudu.', {
        description: 'Rüzgâr sökmedikçe yerinde kalır.',
      })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fısıltı duyulmadı, tekrar dene.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section id="duvar" className="relative overflow-hidden border-y border-[#e01e2f]/10 bg-black/40 py-24" aria-label="Fısıltı duvarı">
      <div className="pointer-events-none absolute -left-40 top-32 h-96 w-96 rounded-full bg-[#e01e2f]/5 blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 bottom-32 h-96 w-96 rounded-full bg-[#ff7a3c]/4 blur-[120px]" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-12 text-center">
          <p className="font-mono text-[10px] tracking-[0.5em] text-[#e01e2f]/80">ANONİM İTİRAFLAR</p>
          <h2 className="mt-3 font-display text-3xl font-black tracking-[0.08em] text-[#e8e0d4] sm:text-4xl">
            FISILTI DUVAR<span className="text-[#e01e2f] text-glow-red">I</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl font-story text-sm italic text-[#e8e0d4]/55 sm:text-base">
            Duvara bir fısıltı bırak. İsim yok, kayıt yok — sadece kelimeler kalır.
            Bırakanlar da okuyanlar da hep aynı duvarın önünde buluşur.
          </p>
        </div>

        {/* bırakma formu */}
        <div className="mx-auto mb-12 max-w-xl rounded-2xl border border-[#e8e0d4]/12 bg-gradient-to-b from-white/[0.04] to-transparent p-5 sm:p-6">
          <label htmlFor="whisper-text" className="font-mono text-[10px] tracking-[0.3em] text-[#e8e0d4]/45">
            FISILTIN — ANONİM
          </label>
          <textarea
            id="whisper-text"
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 140))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void submit()
            }}
            rows={3}
            maxLength={140}
            placeholder="O gece gördüğümü kimseye anlatamadım..."
            className="mt-2 w-full resize-none rounded-xl border border-[#e8e0d4]/15 bg-black/45 px-4 py-3 font-story text-[15px] italic leading-relaxed text-[#e8e0d4] placeholder:text-[#e8e0d4]/30 focus:border-[#e01e2f]/50 focus:outline-none"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="font-mono text-[9px] tracking-[0.2em] text-[#e8e0d4]/35">
              {text.length}/140 — CTRL+ENTER GÖNDERİR
            </p>
            <Button
              onClick={submit}
              disabled={sending}
              className="bg-[#c1121f] font-bold tracking-wider text-white shadow-[0_0_24px_rgba(193,18,31,0.3)] hover:bg-[#a00e19]"
            >
              {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              {sending ? 'DUYULUYOR...' : 'DUVARA BIRAK'}
            </Button>
          </div>
        </div>

        {/* duvar — yırtık kâğıtlar */}
        {items === null ? (
          <div className="flex items-center justify-center py-12 text-white/40">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Duvar okunuyor...
          </div>
        ) : items.length === 0 ? (
          <p className="py-12 text-center font-story text-sm italic text-[#e8e0d4]/40">
            Duvar henüz boş — ilk fısıltıyı sen bırak.
          </p>
        ) : (
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
            {items.map((w, i) => (
              <figure
                key={w.id}
                className={`whisper-note relative mb-4 break-inside-avoid rounded-sm border border-[#e8e0d4]/12 bg-gradient-to-br from-[#171310] to-[#0d0908] px-5 pb-4 pt-6 shadow-[0_10px_24px_rgba(0,0,0,0.55)] ${
                  mine.includes(w.id) ? 'mine' : ''
                }`}
                style={{ ['--tilt' as string]: `${TILTS[i % TILTS.length]}deg` }}
              >
                {/* çivinin başı */}
                <span className="absolute left-1/2 top-2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#e01e2f] shadow-[0_0_8px_rgba(224,30,47,0.8)]" aria-hidden="true" />
                <blockquote className="font-story text-[15px] italic leading-relaxed text-[#e8e0d4]/85">
                  “{w.text}”
                </blockquote>
                <figcaption className="mt-3 flex items-center gap-2 font-mono text-[9px] tracking-[0.25em] text-[#e8e0d4]/35">
                  <Pin className="h-3 w-3 text-[#e01e2f]/60" aria-hidden="true" />
                  ANONİM · {relDate(w.createdAt).toLocaleUpperCase('tr-TR')}
                </figcaption>
              </figure>
            ))}
          </div>
        )}

        <p className="mt-10 text-center font-mono text-[9px] tracking-[0.25em] text-[#e8e0d4]/30">
          FISILTLAR ANONİMDİR — UYGUNSUZ OLANLAR GECE YARISI DUVARDAN SÖKÜLÜR
        </p>
      </div>
    </section>
  )
}
