'use client'

/**
 * LANETLİ DAVETİYE — kişisel korkutma perdesi.
 * Davetiye kartında üretilen lanetli link (?davet=<ad>) bir arkadaş tarafından
 * açıldığında bu perde devreye girer: ekran kararır, mum koru yanar, adın
 * kan damlayan harflerle "SENİ BEKLİYOR" uyarısıyla yazılır, şimşek çakar,
 * kahkaha yankılanır. Sonra kapıyı açıp siteye geçer ya da kendi lanetini
 * üretmek için davetiye kartına atlar.
 * Hidrasyon güvenliği: parametre yalnızca effect içinde okunur — sunucu
 * render'ı her zaman boş sayfa üretir.
 */

import { useEffect, useRef, useState } from 'react'
import { DoorOpen, MailPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { playCackle, playHeartbeat, playWhoosh } from '@/lib/sound'

/** Adı URL-güvenli base64'e gömer (Türkçe karakter güvenli) — davetiye kartıyla ortak */
export function encodeInvite(name: string): string {
  const bytes = new TextEncoder().encode(name)
  let bin = ''
  bytes.forEach((b) => {
    bin += String.fromCharCode(b)
  })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodeInvite(s: string): string | null {
  try {
    let b64 = s.replace(/-/g, '+').replace(/_/g, '/')
    while (b64.length % 4) b64 += '='
    const bin = atob(b64)
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0))
    const name = new TextDecoder().decode(bytes).trim()
    if (name.length < 2 || name.length > 24) return null
    return name
  } catch {
    return null
  }
}

type Stage = 'dark' | 'reveal' | 'flash' | 'door'

export default function CursedInvite() {
  const [name, setName] = useState<string | null>(null)
  const [stage, setStage] = useState<Stage>('dark')
  const [closing, setClosing] = useState(false)
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set())
  const beatRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const prevTitle = useRef<string | null>(null)

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('davet')
    if (!raw) return
    const decoded = decodeInvite(raw)
    if (!decoded) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // setState'i ilk kareye bırak — cascade render güvenliği (hidrasyon da temiz kalır)
    const first = setTimeout(() => setName(decoded), 0)
    timers.current.add(first)
    prevTitle.current = document.title
    document.title = `${decoded.toLocaleUpperCase('tr-TR')}, seni bekliyor… — ALKARISI`

    const later = (ms: number, fn: () => void) => {
      const t = setTimeout(() => {
        timers.current.delete(t)
        fn()
      }, ms)
      timers.current.add(t)
    }

    // kalp atışı — perde kararırken göğüste çift vuruş (hareket azalt açıksa sessiz)
    if (!reduced) {
      beatRef.current = setInterval(() => playHeartbeat(), 1150)
    }

    later(reduced ? 400 : 1500, () => setStage('reveal'))
    if (!reduced) {
      later(3400, () => {
        setStage('flash')
        playWhoosh()
      })
      later(4200, () => playCackle())
      later(4600, () => setStage('reveal'))
    }
    later(reduced ? 1200 : 6200, () => setStage('door'))

    return () => {
      timers.current.forEach(clearTimeout)
      timers.current.clear()
      if (beatRef.current) clearInterval(beatRef.current)
    }
  }, [])

  // kapı aşaması: kalp atışı susturulur — ziyaretçi artık siteye geçiyor
  useEffect(() => {
    if (stage !== 'door') return
    timers.current.forEach(clearTimeout)
    timers.current.clear()
    if (beatRef.current) {
      clearInterval(beatRef.current)
      beatRef.current = null
    }
  }, [stage])

  // Next.js hidrasyon penceresi kendi <title>'ını geri yazabildiği için
  // perde açık kaldığı sürece kişisel lanet başlığı yeniden dayatılır
  useEffect(() => {
    if (!name) return
    const upper = name.toLocaleUpperCase('tr-TR')
    const iv = setInterval(() => {
      document.title = `${upper}, seni bekliyor… — ALKARISI`
    }, 1200)
    document.title = `${upper}, seni bekliyor… — ALKARISI`
    return () => clearInterval(iv)
  }, [name])

  // perde kaldırıldığında sekme başlığı eski hâline döner
  useEffect(
    () => () => {
      if (prevTitle.current !== null) document.title = prevTitle.current
    },
    [],
  )

  const dismiss = (jumpToCard: boolean) => {
    setClosing(true)
    if (beatRef.current) {
      clearInterval(beatRef.current)
      beatRef.current = null
    }
    timers.current.forEach(clearTimeout)
    timers.current.clear()
    if (prevTitle.current !== null) document.title = prevTitle.current
    setTimeout(() => {
      setName(null)
      if (jumpToCard) {
        document.querySelector('#davetiye-karti')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }, 480)
  }

  if (!name) return null

  const upper = name.toLocaleUpperCase('tr-TR')

  return (
    <div
      className={`fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden bg-black transition-opacity duration-500 ${
        closing ? 'opacity-0' : 'opacity-100'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Lanetli davetiye"
    >
      {/* karanlık perde */}
      <div
        className="absolute inset-0 bg-black"
        style={{ animation: 'inviteVeil 1.4s ease-out both' }}
        aria-hidden="true"
      />
      {/* mum koru — nefes alan kızıl ışık */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[42vmin] w-[42vmin] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(224,30,47,0.34), rgba(140,16,28,0.16) 55%, transparent 75%)',
          filter: 'blur(10px)',
          animation: 'inviteEmber 3.1s ease-in-out infinite',
        }}
        aria-hidden="true"
      />
      {/* şimşek çakması */}
      {stage === 'flash' && (
        <div
          className="pointer-events-none absolute inset-0 bg-[#f5ece1]"
          style={{ animation: 'inviteFlash 1.15s linear both' }}
          aria-hidden="true"
        />
      )}

      {/* kişisel lanet — kan damlayan harflerle */}
      <div className="relative z-10 px-6 text-center">
        <p className="mb-4 font-mono text-[10px] tracking-[0.5em] text-[#e8e0d4]/40">
          LANETLİ DAVETİYE
        </p>
        <h1 className="invite-title text-4xl leading-tight sm:text-6xl" aria-label={`${upper}, seni bekliyor`}>
          {stage === 'dark' ? (
            <span className="opacity-0" aria-hidden="true">
              ·
            </span>
          ) : (
            <>
              {[...upper].map((ch, i) => (
                <span
                  key={i}
                  className="invite-letter"
                  style={{ animationDelay: `${i * 0.13}s` }}
                >
                  {ch === ' ' ? '\u00A0' : ch}
                </span>
              ))}
            </>
          )}
        </h1>
        <p className="mt-5 font-story text-lg italic text-[#e8e0d4]/75 sm:text-xl">
          {stage === 'dark' ? (
            <span className="opacity-0" aria-hidden="true">
              ·
            </span>
          ) : (
            'seni bekliyor…'
          )}
        </p>
        <p className="mt-2 font-mono text-[10px] tracking-[0.3em] text-[#e01e2f]/60">
          ALKARISI KORKU EVİ · ISPARTA
        </p>
      </div>

      {/* kapı — son aşamada belirir */}
      {stage === 'door' && (
        <div
          className="absolute bottom-[9vh] left-1/2 z-10 w-[min(92vw,420px)] -translate-x-1/2 text-center"
          style={{ animation: 'inviteRise 0.7s ease-out both' }}
        >
          <p className="mb-4 font-story text-sm italic leading-relaxed text-[#e8e0d4]/65">
            Lanet kabul edildi. Bu gece adın listeye yazıldı — kapıyı açmaya cesaretin var mı?
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              onClick={() => dismiss(false)}
              className="flex-1 bg-[#c1121f] text-white shadow-[0_0_30px_rgba(193,18,31,0.4)] hover:bg-[#a00e19]"
            >
              <DoorOpen className="mr-2 h-4 w-4" />
              KAPIYI AÇ
            </Button>
            <Button
              onClick={() => dismiss(true)}
              variant="outline"
              className="flex-1 border-[#e8e0d4]/25 bg-transparent text-[#e8e0d4] hover:border-[#e01e2f]/60 hover:bg-[#e01e2f]/10 hover:text-[#e01e2f]"
            >
              <MailPlus className="mr-2 h-4 w-4" />
              SEN DE LANET DAĞIT
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
