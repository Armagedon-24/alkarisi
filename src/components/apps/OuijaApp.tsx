'use client'

/**
 * OUIJA SEANSI — FAL SALONU'nun ikinci sekmesi.
 * Karanlık ahşap tahta üzerinde planşet, sorulan sorunun cevabını harf harf
 * gezerek dizar: her harfe varışta hafif ahşap tıkı + harfin kor parlaması.
 * Cevap soruya göre seçilir (src/lib/ouija.ts — konu/tip analizi); kural
 * tutmazsa admin panelindeki genel havuz konuşur (Ayarlar → Listeler).
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { Ghost, Play, RotateCcw } from 'lucide-react'
import { useSiteSettings } from '@/components/site/SiteSettingsProvider'
import { DEFAULT_SETTINGS } from '@/lib/site-settings'
import { playMystic, playOuijaTick, primeAudio } from '@/lib/sound'
import { pickOuijaAnswer } from '@/lib/ouija'

const LETTER_ROWS = ['ABCÇDEFGĞHIİ', 'JKLMNOÖPRSŞTUÜ', 'VYZ']
const NUMBERS = '0123456789'
const YES_NO = ['EVET', 'HAYIR'] as const
const GREETINGS = ['MERHABA', 'GÜLE GÜLE'] as const

type Phase = 'intro' | 'seance' | 'done'

interface Pos {
  x: number
  y: number
  rot: number
}

export default function OuijaApp() {
  const { settings } = useSiteSettings()
  const [phase, setPhase] = useState<Phase>('intro')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [spelled, setSpelled] = useState('')
  const [active, setActive] = useState<string | null>(null)
  const [pos, setPos] = useState<Pos>({ x: 50, y: 62, rot: 0 }) // yüzde — tahtanın ortası
  const boardRef = useRef<HTMLDivElement | null>(null)
  const cellRefs = useRef<Map<string, HTMLElement>>(new Map())
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set())

  const later = useCallback((ms: number, fn: () => void) => {
    const t = setTimeout(() => {
      timers.current.delete(t)
      fn()
    }, ms)
    timers.current.add(t)
  }, [])

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
  }, [])

  // sekme değişimi / kapanma — planlanmış gezinme temizlenir
  useEffect(() => clearTimers, [clearTimers])

  const registerCell = useCallback((key: string, el: HTMLElement | null) => {
    if (el) cellRefs.current.set(key, el)
    else cellRefs.current.delete(key)
  }, [])

  /** planşeti hücrenin üzerine götürür — yüzde cinsinden hedef */
  const glideTo = useCallback((key: string) => {
    const board = boardRef.current
    const cell = cellRefs.current.get(key)
    if (!board || !cell) return
    const bw = board.clientWidth || 1
    const bh = board.clientHeight || 1
    const cr = cell.getBoundingClientRect()
    const br = board.getBoundingClientRect()
    const cx = cr.left + cr.width / 2 - br.left
    const cy = cr.top + cr.height / 2 - br.top
    setPos({
      x: (cx / bw) * 100,
      y: (cy / bh) * 100,
      rot: Math.max(-14, Math.min(14, (cx / bw - 0.5) * 30)),
    })
  }, [])

  const startSeance = () => {
    const q = question.trim()
    if (q.length < 3) {
      toast.error('Tahta boş zihinlere cevap vermez. Bir şey sor.')
      return
    }
    primeAudio()
    // cevap soruya göre seçilir: konu/soru tipi analizi; kural tutmazsa admin
    // havuzu (admin panelinden düzenlenir) konuşur
    const pool = settings.secrets.ouijaAnswers.length
      ? settings.secrets.ouijaAnswers
      : DEFAULT_SETTINGS.secrets.ouijaAnswers
    const pick = pickOuijaAnswer(q, pool)
    setAnswer(pick)
    setSpelled('')
    setActive(null)
    setPhase('seance')

    // gezinti planı: EVET/HAYIR doğrudan köşe hücresine gider; diğer cevaplar
    // harf harf (rakamlar rakam sırasına) dizilir; boşluklar ortada nefes arası
    const seq: string[] = []
    if ((YES_NO as readonly string[]).includes(pick)) {
      seq.push(pick)
    } else {
      for (const ch of pick) {
        if (ch === ' ') seq.push('·')
        else if (NUMBERS.includes(ch)) seq.push(ch)
        else seq.push(ch.toLocaleUpperCase('tr-TR'))
      }
    }

    let t = 900 // mumlar söner, planşet uyanır
    let acc = ''
    seq.forEach((key, i) => {
      later(t, () => glideTo(key === '·' ? '__rest' : key))
      t += 980
      later(t, () => {
        setActive(key === '·' ? null : key)
        if (key !== '·') {
          acc += key
          setSpelled(acc)
          playOuijaTick()
        } else if (acc && !acc.endsWith(' ')) {
          // nefes arası — dökülen yazıda kelime boşluğu korunur
          acc += ' '
          setSpelled(acc)
        }
        later(520, () => setActive(null))
      })
      t += i === seq.length - 1 ? 300 : 420
    })

    // final — cevap tamam, ruh bağlantısı kapanır
    later(t + 700, () => {
      setPhase('done')
      playMystic()
    })
  }

  const reset = () => {
    clearTimers()
    setPhase('intro')
    setAnswer('')
    setSpelled('')
    setActive(null)
    setQuestion('')
    setPos({ x: 50, y: 62, rot: 0 })
  }

  useEffect(() => {
    // tahta ilk ölçüldüğünde planşet merkeze otursun
    const t = setTimeout(() => glideTo('__rest'), 60)
    return () => clearTimeout(t)
  }, [glideTo, phase])

  const cellCls = (key: string) =>
    `ouija-cell relative z-10 flex items-center justify-center rounded-md border border-[#e8e0d4]/10 bg-black/25 font-display text-sm font-bold sm:text-base ${
      active === key ? 'active' : ''
    }`

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      {phase === 'intro' && (
        <div className="space-y-6 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#c1121f]/40 bg-[#c1121f]/10 shadow-[0_0_40px_rgba(193,18,31,0.25)]">
            <Ghost className="h-10 w-10 text-[#e0a458]" />
          </div>
          <h3 className="font-serif text-2xl font-bold text-[#e8e6e0] sm:text-3xl">
            Karanlık Tahta Hazır
          </h3>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-white/60">
            Ouija tahtası gerçek zamanlı çalışır: sorunu yaz, mumlar kısılır, planşet ruhun eli gibi
            kayarak cevabı <span className="text-[#e0a458]">harf harf</span> dizar. Seans sırasında
            bağırmak yok — ruh ürker.
          </p>
          <div className="mx-auto max-w-sm space-y-2 text-left">
            <label htmlFor="ouija-q" className="text-xs font-medium uppercase tracking-wider text-white/50">
              Sorun (ruha fısılda)
            </label>
            <Input
              id="ouija-q"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && startSeance()}
              placeholder="örn. Bu gece yalnız mıyım?"
              maxLength={90}
              className="border-white/15 bg-white/5 text-white placeholder:text-white/30"
            />
          </div>
          <Button
            size="lg"
            onClick={startSeance}
            className="bg-[#c1121f] text-white shadow-[0_0_30px_rgba(193,18,31,0.35)] hover:bg-[#a00e19]"
          >
            <Play className="mr-2 h-5 w-5" />
            Seansı Başlat
          </Button>
          <p className="text-xs text-white/35">Not: Korkma — tahtada yazan her şey mühürlüdür.</p>
        </div>
      )}

      {(phase === 'seance' || phase === 'done') && (
        <div className="space-y-5">
          {/* tahta */}
          <div
            ref={boardRef}
            className={`ouija-board relative overflow-hidden rounded-2xl border border-[#e8e0d4]/15 p-4 sm:p-6 ${
              phase === 'seance' ? 'ouija-live' : ''
            }`}
            aria-label="Ouija tahtası"
          >
            {/* köşe mum ışıkları */}
            <div className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-[#ff7a3c]/12 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 rounded-full bg-[#e01e2f]/12 blur-2xl" />

            {/* EVET / HAYIR */}
            <div className="mb-3 flex justify-between gap-3">
              {YES_NO.map((w) => (
                <div
                  key={w}
                  ref={(el) => registerCell(w, el)}
                  className={`${cellCls(w)} px-4 py-2 font-mono text-xs tracking-[0.3em] sm:text-sm`}
                >
                  {w}
                </div>
              ))}
            </div>

            {/* harf sıraları */}
            <div className="space-y-2">
              {LETTER_ROWS.map((row, ri) => (
                <div key={ri} className={`flex justify-center gap-1.5 ${ri === 1 ? 'px-4' : ''}`}>
                  {[...row].map((ch) => (
                    <div
                      key={ch}
                      ref={(el) => registerCell(ch, el)}
                      className={`${cellCls(ch)} h-9 w-8 sm:h-10 sm:w-9`}
                    >
                      {ch}
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* rakamlar */}
            <div className="mt-2 flex justify-center gap-1.5">
              {[...NUMBERS].map((ch) => (
                <div
                  key={ch}
                  ref={(el) => registerCell(ch, el)}
                  className={`${cellCls(ch)} h-8 w-8 font-mono text-xs sm:w-9`}
                >
                  {ch}
                </div>
              ))}
            </div>

            {/* MERHABA / GÜLE GÜLE */}
            <div className="mt-3 flex justify-between gap-3">
              {GREETINGS.map((w) => (
                <div
                  key={w}
                  ref={(el) => registerCell(w, el)}
                  className="ouija-cell relative z-10 px-3 py-1.5 font-mono text-[10px] tracking-[0.25em] sm:text-xs"
                >
                  {w}
                </div>
              ))}
            </div>

            {/* dinlenme noktası — görünmez merkez */}
            <div ref={(el) => registerCell('__rest', el)} className="absolute left-1/2 top-[62%] h-4 w-4" />

            {/* planşet — konum left/top yüzdesiyle tahtaya oranlı, süzülme CSS geçişi */}
            <div
              className={`ouija-planchette pointer-events-none absolute left-0 top-0 z-20`}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: `translate(-50%, -50%) rotate(${pos.rot}deg)`,
                width: 'clamp(64px, 17%, 96px)',
              }}
              aria-hidden="true"
            >
              <div className="relative aspect-[4/5] w-full">
                <svg viewBox="0 0 100 125" className="h-full w-full drop-shadow-[0_6px_18px_rgba(0,0,0,0.8)]">
                  <defs>
                    <radialGradient id="plg" cx="50%" cy="30%" r="80%">
                      <stop offset="0%" stopColor="#3b2a1c" />
                      <stop offset="100%" stopColor="#191008" />
                    </radialGradient>
                  </defs>
                  <path
                    d="M50,4 C72,10 88,26 88,48 C88,74 70,96 50,121 C30,96 12,74 12,48 C12,26 28,10 50,4 Z"
                    fill="url(#plg)"
                    stroke="rgba(232,224,212,0.3)"
                    strokeWidth="2"
                  />
                  <circle cx="50" cy="46" r="13" fill="#050303" stroke="rgba(255,122,60,0.75)" strokeWidth="2.5" />
                  <circle cx="50" cy="46" r="4.5" fill="rgba(255,122,60,0.5)" />
                  <path d="M32,86 Q50,78 68,86" stroke="rgba(232,224,212,0.2)" strokeWidth="1.5" fill="none" />
                </svg>
              </div>
            </div>
          </div>

          {/* soru + dökülen cevap */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">SORDUN</p>
            <p className="mt-1 font-serif text-sm italic text-white/70">“{question.trim()}”</p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.3em] text-[#e01e2f]/70">
              {phase === 'seance' ? 'PLANŞET GEZİNYOR' : 'RUHUN CEVABI'}
            </p>
            <p className="min-h-[2.5rem] break-words font-display text-xl font-black tracking-[0.2em] text-[#ff7a3c] text-glow-soft sm:text-2xl">
              {spelled || '· · ·'}
            </p>
            {phase === 'done' && (
              <p className="mt-2 font-story text-xs italic text-white/45">
                Planşet «GÜLE GÜLE» köşesine süzüldü — bağlantı kapandı.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {phase === 'done' ? (
              <Button onClick={reset} variant="outline" className="flex-1 border-white/20 text-white hover:bg-white/10">
                <RotateCcw className="mr-2 h-4 w-4" />
                Yeni Soru Sor
              </Button>
            ) : (
              <Button onClick={reset} variant="outline" className="flex-1 border-white/20 text-white hover:bg-white/10">
                Seansı Yarıda Kes
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
