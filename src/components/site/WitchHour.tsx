'use client'

/**
 * SAAT 03:33 OLAYI — gece tam o dakikada sitede olanlar:
 *  1) ışığın kırpılması (tam ekran iki hızlı sönme)
 *  2) gölge geçişi (tüllü uzun silüet ekranı süpürür)
 *  3) o saate özel TEK SEFERLİK fısıltı (havuz admin panelinden düzenlenir;
 *     aynı gün aynı fısıltı seçilir — tarihe göre deterministik)
 * Tek seferlik: localStorage'a günlük damga vurulur, aynı ziyaretçi aynı gece
 * ikinci kez görmez. ?saat=0333 ile (tanıtım/test) baypas edilir.
 * Hidrasyon güvenliği: saat kontrolü yalnızca effect'te çalışır.
 */

import { useEffect, useRef, useState } from 'react'
import { useSiteSettings } from '@/components/site/SiteSettingsProvider'
import { DEFAULT_SETTINGS } from '@/lib/site-settings'
import { playMystic, playSting, playWhoosh } from '@/lib/sound'

type Stage = 'idle' | 'flicker' | 'shadow' | 'whisper'

const FLICKER_MS = 2300
const SHADOW_MS = 4200
const WHISPER_MS = 9000

function strHash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** o geceki tek seferlik fısıltı — aynı gün aynı metin (tarih + havuz uzunluğu) */
function whisperOfDay(pool: string[], dateKey: string): string {
  if (pool.length === 0) return 'Saat 03:33. O uyandı.'
  return pool[strHash(dateKey) % pool.length]
}

export default function WitchHour() {
  const { settings } = useSiteSettings()
  const [stage, setStage] = useState<Stage>('idle')
  const [text, setText] = useState('')
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set())
  const fired = useRef(false)

  useEffect(() => {
    if (stage === 'idle') return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduced && stage === 'flicker') playSting()

    const t = setTimeout(() => {
      if (stage === 'flicker') {
        setStage(reduced ? 'whisper' : 'shadow')
        if (!reduced) playWhoosh()
      } else if (stage === 'shadow') {
        setStage('whisper')
        playMystic()
      } else if (stage === 'whisper') {
        setStage('idle')
      }
    }, stage === 'flicker' ? FLICKER_MS : stage === 'shadow' ? SHADOW_MS : WHISPER_MS)
    timers.current.add(t)
    return () => clearTimeout(t)
  }, [stage])

  useEffect(() => {
    if (!settings.fx.witchHour) return

    const fire = (testMode: boolean) => {
      if (fired.current) return
      fired.current = true
      // o geceki fısıltı — admin havuzu boşsa varsayılanlar konuşur
      const pool = settings.secrets.witchHourWhispers.length
        ? settings.secrets.witchHourWhispers
        : DEFAULT_SETTINGS.secrets.witchHourWhispers
      const d = new Date()
      const dateKey = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
      setText(whisperOfDay(pool, dateKey))
      if (!testMode) {
        try {
          window.localStorage.setItem(`ak:0333:${dateKey}`, '1')
        } catch {
          /* gizli gezinme — kayıt yok, olay yine oynar */
        }
      }
      setStage('flicker')
    }

    const check = () => {
      const d = new Date()
      const dateKey = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
      // pencere: 03:33:00 – 03:35:00 (Kadim Saat kartıyla aynı aralık)
      const awake = d.getHours() === 3 && d.getMinutes() >= 33 && d.getMinutes() < 35
      if (!awake) return
      let seen = false
      try {
        seen = window.localStorage.getItem(`ak:0333:${dateKey}`) === '1'
      } catch {
        seen = false
      }
      if (!seen) fire(false)
    }

    // tanıtım/test baypası: ?saat=0333 — damga vurulmaz, her yüklemede oynar
    const forced = new URLSearchParams(window.location.search).get('saat') === '0333'
    if (forced) {
      const t = setTimeout(() => fire(true), 2500)
      timers.current.add(t)
      return () => clearTimeout(t)
    }

    // sayfa pencere içinde açıldıysa kısa bir süre sonra çal; değilse periyodik bak
    const first = setTimeout(check, 6000)
    const iv = setInterval(check, 15000)
    timers.current.add(first)
    return () => {
      clearTimeout(first)
      clearInterval(iv)
    }
  }, [settings.fx.witchHour])

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      timers.current.clear()
    },
    [],
  )

  if (stage === 'idle') return null

  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  return (
    <div className="pointer-events-none fixed inset-0 z-[47]" aria-hidden={stage !== 'whisper'}>
      {/* 1) ışığın kırpılması — gece lambası sönüp yanıyor */}
      {stage === 'flicker' && !reduced && (
        <div
          className="absolute inset-0 bg-[#050303]"
          style={{ animation: `whFlicker ${FLICKER_MS}ms linear both` }}
        />
      )}

      {/* 2) gölge geçişi — tüllü silüet ekranı süpürür */}
      {stage === 'shadow' && (
        <div
          className="absolute left-0 top-0 h-full w-full"
          style={{ animation: `whShadowPass ${SHADOW_MS}ms cubic-bezier(0.45,0.05,0.55,0.95) both` }}
        >
          <div
            className="absolute top-[16vh] h-[70vh] w-[24vw] min-w-[190px]"
            style={{
              animation: `whShadowSway 2.3s ease-in-out infinite`,
              filter: 'blur(3px)',
              opacity: 0.88,
            }}
          >
            <svg viewBox="0 0 120 320" className="h-full w-full">
              {/* baş + tülden düşen uzun örtü */}
              <ellipse cx="60" cy="34" rx="21" ry="24" fill="#040203" />
              <path d="M39,22 Q60,2 81,22 Q86,30 82,40 L38,40 Q34,30 39,22 Z" fill="#040203" />
              {/* örtü — omuzdan yere dökülen tüldü akış */}
              <path d="M30,52 Q14,120 22,210 Q26,268 36,320 L84,320 Q94,268 98,210 Q106,120 90,52 Q76,38 60,38 Q44,38 30,52 Z" fill="#040203" />
              {/* etek ucu tül saçakları */}
              <path d="M36,320 Q40,304 44,320 M50,320 Q54,300 58,320 M64,320 Q68,304 72,320 M78,320 Q82,300 86,320" stroke="#040203" strokeWidth="3" fill="none" />
              {/* kollar — biri kalkık, işaret ediyor */}
              <path d="M34,66 Q20,96 14,128 L22,132 Q30,102 44,80 Z" fill="#040203" />
              <path d="M88,68 Q98,92 100,120 L92,124 Q88,98 80,78 Z" fill="#040203" />
            </svg>
          </div>
        </div>
      )}

      {/* 3) tek seferlik fısıltı — o saate özel */}
      {stage === 'whisper' && (
        <div className="absolute left-1/2 top-[16vh] w-[min(92vw,560px)] -translate-x-1/2">
          <div
            className="rounded-2xl border border-[#e01e2f]/35 bg-black/85 px-6 py-5 text-center shadow-[0_0_60px_rgba(224,30,47,0.25)] backdrop-blur-md"
            style={{ animation: `whWhisperIn ${WHISPER_MS}ms ease-in-out both` }}
          >
            <p className="font-mono text-[9px] tracking-[0.45em] text-[#e01e2f]/70">SAAT 03:33 — TEK SEFERLİK FISILTI</p>
            <p className="mt-3 break-words font-story text-base italic leading-relaxed text-[#e8e0d4]/90 sm:text-lg">
              “{text}”
            </p>
            <p className="mt-3 font-mono text-[9px] tracking-[0.3em] text-[#e8e0d4]/35">
              BU FISILTI BU GECE BİR DAHA GELMEZ
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
