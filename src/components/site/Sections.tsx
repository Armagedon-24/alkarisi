'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Landmark,
  Users,
  Puzzle,
  AudioLines,
  BookOpen,
  ShieldCheck,
  Coffee,
  Gamepad2,
  Trophy,
  Clock3,
  DoorClosed,
  Sparkles,
  Save,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { primeAudio, playWhoosh } from '@/lib/sound'
import { useSiteSettings } from '@/components/site/SiteSettingsProvider'
import { Rich } from '@/components/site/Rich'

type AppKind = 'fortune' | 'game' | 'admin' | null

/* ============================ BÖLÜM I — EFSANE ============================ */

type ScarePhase = 'idle' | 'charge' | 'lunge' | 'settle'

const SCARE_BADGE: Record<ScarePhase, string> = {
  idle: 'ÜZERİNE GELME',
  charge: 'O SENİ GÖRDÜ...',
  lunge: 'ÇOK GEÇ',
  settle: 'YAKALANDIN.',
}

export function LegendSection() {
  const [phase, setPhase] = useState<ScarePhase>('idle')
  const [scareOk, setScareOk] = useState(true)
  const busyRef = useRef(false)
  const { settings } = useSiteSettings()
  const legend = settings.legend

  // jumpscare görselini önden yükle — lunge anında yükleme gecikmesi olmasın
  useEffect(() => {
    const im = new Image()
    im.src = '/images/alkarisi-jumpscare.png'
  }, [])

  const trigger = () => {
    if (busyRef.current || !settings.fx.jumpscare) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    busyRef.current = true
    setPhase('charge')
    window.setTimeout(() => {
      setPhase('lunge')
      // sessiz korkutma: yalnızca görsel efekt — ses yok
      // aynı esnada: yıldırım ışığı + şimşek efekti (Atmosphere katmanı dinliyor)
      window.dispatchEvent(new CustomEvent('alkarisi:lightning'))
      window.setTimeout(() => {
        setPhase('settle')
        window.setTimeout(() => {
          setPhase('idle')
          busyRef.current = false
        }, reduced ? 300 : 900)
      }, reduced ? 350 : 1000)
    }, reduced ? 150 : 550)
  }

  const lunge = phase === 'lunge'

  return (
    <section id="efsane" className="relative overflow-hidden py-24 sm:py-32" aria-label="Efsane">
      {/* JUMPSCARE — tam ekran katmanı (yalnızca lunge fazında) */}
      <AnimatePresence>
        {lunge && (
          <motion.div
            key="jumpscare"
            className="pointer-events-none fixed inset-0 z-[96] overflow-hidden bg-black"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0.85, 1, 0.9, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1, times: [0, 0.1, 0.3, 0.5, 0.7, 0.85, 1], ease: 'linear' }}
          >
            {scareOk && (
              <>
                {/* üzerine atılan yüz */}
                <motion.img
                  src="/images/alkarisi-jumpscare.png"
                  alt=""
                  aria-hidden
                  className="absolute inset-0 h-full w-full object-cover"
                  initial={{ scale: 0.28, opacity: 0 }}
                  animate={{ scale: [0.28, 0.9, 0.72, 1.9, 2.6, 3], opacity: [0, 1, 0.55, 1, 0.75, 1] }}
                  transition={{ duration: 0.95, times: [0, 0.22, 0.36, 0.62, 0.84, 1], ease: 'easeIn' }}
                  onError={() => setScareOk(false)}
                />
                {/* glitch bantları */}
                <motion.img
                  src="/images/alkarisi-jumpscare.png"
                  alt=""
                  aria-hidden
                  className="absolute inset-0 h-full w-full object-cover mix-blend-screen"
                  style={{ clipPath: 'inset(28% 0 54% 0)' }}
                  initial={{ x: -60, opacity: 0 }}
                  animate={{ x: [-60, 34, -22, 48, 0], opacity: [0, 0.9, 0, 0.8, 0] }}
                  transition={{ duration: 0.55, times: [0, 0.3, 0.55, 0.8, 1] }}
                />
                <motion.img
                  src="/images/alkarisi-jumpscare.png"
                  alt=""
                  aria-hidden
                  className="absolute inset-0 h-full w-full object-cover mix-blend-screen"
                  style={{ clipPath: 'inset(66% 0 16% 0)' }}
                  initial={{ x: 55, opacity: 0 }}
                  animate={{ x: [55, -40, 26, -18, 0], opacity: [0, 0.85, 0, 0.7, 0] }}
                  transition={{ duration: 0.6, times: [0, 0.28, 0.55, 0.8, 1] }}
                />
              </>
            )}
            {/* aynı esnada şimşek ışığı — katman içi stroboskopik çakarma */}
            <motion.div
              className="absolute inset-0 mix-blend-screen"
              style={{
                background:
                  'linear-gradient(180deg, rgba(226,236,255,0.95) 0%, rgba(176,196,255,0.4) 45%, rgba(120,140,220,0.12) 100%)',
              }}
              animate={{ opacity: [0, 1, 0.12, 0.95, 0, 0.75, 0] }}
              transition={{ duration: 0.9, times: [0, 0.08, 0.22, 0.3, 0.46, 0.6, 0.82] }}
            />
            {/* kan kırmızısı vinyet */}
            <motion.div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at center, transparent 30%, rgba(143,15,28,0.55) 78%, rgba(5,3,3,0.95) 100%)',
              }}
              animate={{ opacity: [0, 0.9, 0.4, 1, 0] }}
              transition={{ duration: 0.9, times: [0, 0.25, 0.5, 0.8, 1] }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pointer-events-none absolute -left-40 top-1/3 h-96 w-96 rounded-full bg-blood/10 blur-[120px]" />

      {/* lunge anında ekran sarsıntısı */}
      <motion.div
        animate={lunge ? { x: [0, -14, 12, -9, 8, -5, 3, 0], y: [0, 7, -8, 6, -5, 3, -2, 0] } : { x: 0, y: 0 }}
        transition={lunge ? { duration: 0.7, ease: 'linear' } : { duration: 0.4 }}
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-14 text-center sm:mb-20">
            <p className="mb-3 font-mono text-[10px] tracking-[0.5em] text-blood-bright/80">{legend.kicker}</p>
            <h2 className="font-display text-4xl font-black tracking-[0.08em] text-bone sm:text-5xl md:text-6xl">
              {legend.title.slice(0, Math.max(0, legend.title.length - 2))}
              <span className="text-blood-bright text-glow-red">{legend.title.slice(-2)}</span>
            </h2>
            <p className="mx-auto mt-4 max-w-lg font-story text-sm italic text-bone/55 sm:text-base">
              {legend.sub}
            </p>
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
            {/* Kırmızı Elbiseli Kadın portresi — ÜZERİNE GELME */}
            <div className="relative mx-auto w-full max-w-md">
              <div className="group relative">
                <motion.div
                  animate={
                    phase === 'charge'
                      ? { x: [0, -4, 4, -3, 3, -2, 0], y: [0, 2, -3, 2, -1, 1, 0] }
                      : { x: 0, y: 0 }
                  }
                  transition={phase === 'charge' ? { duration: 0.28, repeat: Infinity } : { duration: 0.3 }}
                  className="relative"
                  onMouseEnter={trigger}
                  onClick={trigger}
                  role="button"
                  tabIndex={0}
                  aria-label="Kırmızı elbiseli kadın — üzerine gelme"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      trigger()
                    }
                  }}
                >
                  <motion.div
                    className="absolute -inset-4 rounded-sm bg-blood/40 blur-2xl"
                    animate={{ opacity: phase === 'charge' ? 1 : phase === 'settle' ? 0.35 : 0.45 }}
                    transition={{ duration: 0.5 }}
                  />
                  <div className="relative cursor-crosshair overflow-hidden rounded-sm border border-blood/30 shadow-[0_30px_80px_rgba(0,0,0,0.8)]">
                    {/* kırmızılı kadın — yayındaki siteyle birebir aynı görsel */}
                    <img
                      src="/images/alkarisi-legend.png"
                      alt="Kırmızı elbiseli Alkarısı — yıkık eşikte ayakta duran kadının korkutucu tasviri"
                      className="aspect-[3/4] w-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050303] via-transparent to-transparent" />
                    <div className="scanlines absolute inset-0 opacity-40" />
                    <motion.div
                      className="absolute inset-x-0 top-4 text-center"
                      animate={{ opacity: phase === 'idle' ? [0.45, 1, 0.45] : 1 }}
                      transition={phase === 'idle' ? { duration: 2.2, repeat: Infinity } : { duration: 0.3 }}
                    >
                      <p
                        className={`inline-block px-4 py-1 font-mono text-[10px] tracking-[0.4em] ${
                          phase === 'idle' ? 'text-blood-bright/80' : 'bg-blood-bright/90 text-white'
                        }`}
                      >
                        {SCARE_BADGE[phase]}
                      </p>
                    </motion.div>
                    <div className="absolute bottom-4 left-0 right-0 text-center">
                      <p className="flicker font-horror text-xl text-bone/85 text-glow-soft">
                        Kırmızı Elbiseli Kadın
                      </p>
                    </div>
                  </div>
                  <motion.div
                    className="pointer-events-none absolute inset-0 bg-blood-bright/25 mix-blend-overlay"
                    animate={{ opacity: phase === 'settle' ? [0.7, 0] : 0 }}
                    transition={{ duration: 0.9 }}
                  />
                </motion.div>
              </div>

            {/* istatistikler */}
            <div className="mt-6 grid grid-cols-3 gap-2.5">
              {[
                { v: '300+', l: 'YILLIK EFSANE' },
                { v: '3:33', l: 'UYANMA SAATİ' },
                { v: '∞', l: 'GERİ DÖNÜŞ' },
              ].map((s) => (
                <div
                  key={s.l}
                  className="card-vein rounded-sm border border-blood/20 px-2 py-3 text-center"
                >
                  <p className="font-display text-xl font-black text-blood-bright text-glow-soft">{s.v}</p>
                  <p className="mt-1 font-mono text-[9px] tracking-[0.2em] text-bone/50">{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          {/* hikâye metni */}
          <div className="space-y-6">
            {legend.paragraphs.map((p, i) =>
              i === 0 ? (
                <p key={i} className="font-story text-base leading-relaxed text-bone/75 first-letter:float-left first-letter:mr-3 first-letter:font-horror first-letter:text-6xl first-letter:leading-[0.85] first-letter:text-blood-bright first-letter:text-glow-red sm:text-lg">
                  {p}
                </p>
              ) : (
                <p key={i} className="font-story text-base leading-relaxed text-bone/75 sm:text-lg">
                  {p}
                </p>
              )
            )}

            <blockquote className="relative mt-8 rounded-r-sm border-l-2 border-blood-bright bg-gradient-to-r from-blood/10 to-transparent px-6 py-5 font-story text-base italic text-bone/85 sm:text-lg">
              &ldquo;{legend.quote}&rdquo;
              <footer className="mt-2 font-mono text-[10px] not-italic tracking-[0.3em] text-blood-bright/70">
                {legend.quoteBy}
              </footer>
            </blockquote>
            <p className="font-mono text-[11px] tracking-[0.25em] text-blood-bright/60">
              {legend.warning}
            </p>
          </div>
        </div>
      </div>
      </motion.div>
    </section>
  )
}

/* ======================= BÖLÜM II — GÜNÜN FISILTI ======================= */

export function WhisperSection() {
  const [now, setNow] = useState<Date | null>(null)
  const { settings } = useSiteSettings()
  const whispers = settings.whisper.items

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    // ilk tick'i bir sonraki kareye bırak — hidrasyon ve cascade render güvenliği
    const first = setTimeout(() => setNow(new Date()), 0)
    return () => {
      clearInterval(t)
      clearTimeout(first)
    }
  }, [])

  const hour = now ? now.getHours() : 0
  const whisper = whispers.length ? whispers[hour % whispers.length] : ''
  // sonraki saat başına kalan süre
  let mm = 59, ss = 59
  if (now) {
    const remain = (59 - now.getMinutes()) * 60 + (59 - now.getSeconds()) + 60
    const total = remain % 3600
    mm = Math.floor(total / 60)
    ss = total % 60
  }
  const clock = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`

  return (
    <section id="fisilti" className="border-y border-[#e01e2f]/10 bg-black/40 py-24" aria-label="Günün fısıltısı">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
        <p className="font-mono text-[10px] tracking-[0.5em] text-[#e01e2f]/80">BÖLÜM II</p>
        <h2 className="mt-3 font-display text-3xl font-black tracking-[0.08em] text-[#e8e0d4] sm:text-4xl">
          GÜNÜN FISILTI
        </h2>

        <div className="mt-10 rounded-2xl border border-[#e01e2f]/25 bg-gradient-to-b from-[#e01e2f]/8 to-transparent p-8 sm:p-10">
          <p className="font-mono text-[10px] tracking-[0.4em] text-[#e01e2f]/70">KAPI ZİLİ</p>
          <p className="animate-flicker mx-auto mt-6 max-w-xl font-story text-lg italic leading-relaxed text-[#e8e0d4] sm:text-xl">
            &ldquo;{whisper}&rdquo;
          </p>
          <p className="mt-8 font-mono text-[9px] tracking-[0.3em] text-[#e8e0d4]/40">
            BU FISILTI HER SAAT BAŞI DEĞİŞİR
          </p>
          <p className="mt-3 font-mono text-sm tracking-[0.2em] text-[#e01e2f]/90">
            SONRAKİ FISILTIYA <span className="font-bold tabular-nums">{clock}</span>
          </p>
        </div>
      </div>
    </section>
  )
}

/* ========================= BÖLÜM III — DENEYİM ========================= */

const FEATURE_ICONS = [Landmark, Users, Puzzle, AudioLines, BookOpen, ShieldCheck]

/* ======================= GALERİ — KARANLIK ARŞİV ======================= */

const GALLERY_SRCS = [
  '/images/gallery/koridor.jpg',
  '/images/gallery/ayna.jpg',
  '/images/gallery/bulmaca.jpg',
  '/images/gallery/aktor.jpg',
  '/images/gallery/kapi.jpg',
  '/images/gallery/grup.jpg',
]

export function GallerySection() {
  const { settings } = useSiteSettings()
  const g = settings.gallery
  // lightbox: dokunmatikte hover olmadığından tıklanabilir tam net görüntü şart
  const [lbIndex, setLbIndex] = useState<number | null>(null)

  // lightbox açıkken body scroll kilidi + ESC / ok tuşları
  useEffect(() => {
    if (lbIndex === null) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLbIndex(null)
      if (e.key === 'ArrowRight') setLbIndex((i) => (i === null ? null : (i + 1) % GALLERY_SRCS.length))
      if (e.key === 'ArrowLeft') setLbIndex((i) => (i === null ? null : (i - 1 + GALLERY_SRCS.length) % GALLERY_SRCS.length))
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [lbIndex])

  return (
    <section id="galeri" className="relative overflow-hidden py-24 sm:py-32" aria-label="Galeri">
      <div className="pointer-events-none absolute left-[-140px] top-1/3 h-96 w-96 rounded-full bg-blood/10 blur-[130px]" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div
          className="mb-14 text-center sm:mb-16"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          <p className="mb-3 font-mono text-[10px] tracking-[0.5em] text-blood-bright/80">{g.kicker}</p>
          <h2 className="font-display text-4xl font-black tracking-[0.08em] text-bone sm:text-5xl">{g.title}</h2>
          <p className="mx-auto mt-4 max-w-xl font-story text-sm italic text-bone/55 sm:text-base">
            {g.sub}
          </p>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GALLERY_SRCS.map((src, i) => {
            const item = g.items[i] ?? { title: `Kare ${i + 1}`, desc: '' }
            return (
            <motion.figure
              key={src}
              className="group relative overflow-hidden rounded-md border border-blood/20 bg-[#0b0707]/85 transition-all duration-500 hover:border-blood-bright/45 hover:shadow-[0_16px_44px_rgba(143,15,28,0.22)]"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: (i % 3) * 0.1, ease: 'easeOut' }}
            >
              <button
                type="button"
                aria-label={`${item.title} — büyüt`}
                onClick={() => setLbIndex(i)}
                className="relative block w-full cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blood-bright/70"
              >
                <img
                  src={src}
                  alt={item.title}
                  loading="lazy"
                  className="h-72 w-full object-cover transition-all duration-700 [@media(hover:hover)]:scale-105 [@media(hover:hover)]:blur-[6px] [@media(hover:hover)]:grayscale-[40%] group-hover:scale-100 group-hover:blur-[0px] group-hover:grayscale-0"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-blood/15 opacity-0 mix-blend-overlay transition-opacity duration-700 group-hover:opacity-100"
                />
                <span className="pointer-events-none absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-bone/25 bg-black/55 text-bone/85 backdrop-blur-sm transition-colors duration-500 group-hover:border-blood-bright/60 group-hover:text-blood-bright">
                  <Maximize2 className="h-3.5 w-3.5" />
                </span>
              </button>
              <figcaption className="p-5 sm:p-6">
                <h3 className="mb-1.5 font-display text-base font-bold tracking-wide text-bone transition-colors duration-500 group-hover:text-blood-bright">
                  {item.title}
                </h3>
                <p className="font-story text-sm leading-relaxed text-bone/55">{item.desc}</p>
              </figcaption>
            </motion.figure>
            )
          })}
        </div>

        <p className="mt-8 text-center font-mono text-[10px] text-bone/35">
          {g.note}
        </p>
      </div>

      {/* LIGHTBOX — tam net görüntü; body'ye portal'lanır çünkü main z-10 stacking
          context'i z-index'i hapseder (navbar/atmosfer üstte kalırdı). Dokunmatikte
          kaydırma + oklar, ESC ile kapanır */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {lbIndex !== null && (
          <motion.div
            key="gallery-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={g.items[lbIndex]?.title || 'Galeri görüntüsü'}
            className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black/95 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setLbIndex(null)}
          >
            <button
              type="button"
              aria-label="Kapat"
              onClick={() => setLbIndex(null)}
              className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-bone/25 bg-black/70 text-bone/85 transition-colors hover:border-blood-bright/70 hover:text-blood-bright sm:right-5 sm:top-5"
            >
              <X className="h-5 w-5" />
            </button>

            {/* sayaç — mobilde de görünür küçük rozet */}
            <p className="pointer-events-none absolute left-3 top-4 font-mono text-[10px] tracking-[0.3em] text-bone/45 sm:left-5 sm:top-6">
              {String(lbIndex + 1).padStart(2, '0')} / {String(GALLERY_SRCS.length).padStart(2, '0')}
            </p>

            <motion.figure
              key={lbIndex}
              className="flex max-h-full w-full max-w-4xl flex-col items-center"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70) setLbIndex((i) => (i === null ? null : (i + 1) % GALLERY_SRCS.length))
                else if (info.offset.x > 70) setLbIndex((i) => (i === null ? null : (i - 1 + GALLERY_SRCS.length) % GALLERY_SRCS.length))
              }}
              onClick={(e) => e.stopPropagation()}
            >
              
              <img
                src={GALLERY_SRCS[lbIndex]}
                alt={g.items[lbIndex]?.title || `Kare ${lbIndex + 1}`}
                className="max-h-[68vh] w-auto max-w-full rounded-lg border border-blood/30 object-contain shadow-[0_24px_80px_rgba(143,15,28,0.35)]"
              />
              <figcaption className="mt-4 max-w-xl text-center">
                <h3 className="font-display text-lg font-bold tracking-wide text-bone sm:text-xl">
                  {g.items[lbIndex]?.title || `Kare ${lbIndex + 1}`}
                </h3>
                {g.items[lbIndex]?.desc && (
                  <p className="mt-1.5 font-story text-sm italic text-bone/60">{g.items[lbIndex].desc}</p>
                )}
              </figcaption>
            </motion.figure>

            {/* oklar — masaüstü ve erişilebilirlik için */}
            <button
              type="button"
              aria-label="Önceki kare"
              onClick={(e) => { e.stopPropagation(); setLbIndex((i) => (i === null ? null : (i - 1 + GALLERY_SRCS.length) % GALLERY_SRCS.length)) }}
              className="absolute left-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-bone/25 bg-black/70 text-bone/85 transition-colors hover:border-blood-bright/70 hover:text-blood-bright sm:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Sonraki kare"
              onClick={(e) => { e.stopPropagation(); setLbIndex((i) => (i === null ? null : (i + 1) % GALLERY_SRCS.length)) }}
              className="absolute right-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-bone/25 bg-black/70 text-bone/85 transition-colors hover:border-blood-bright/70 hover:text-blood-bright sm:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </motion.div>
        )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  )
}

export function ExperienceSection() {
  const { settings } = useSiteSettings()
  const ex = settings.experience
  return (
    <section id="deneyim" className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6" aria-label="Deneyim">
      <div className="mb-12 text-center">
        <p className="font-mono text-[10px] tracking-[0.5em] text-[#e01e2f]/80">{ex.kicker}</p>
        <h2 className="mt-3 font-display text-4xl font-black tracking-[0.08em] text-[#e8e0d4] sm:text-5xl">
          {ex.title}
        </h2>
        <p className="mx-auto mt-4 max-w-xl font-story text-sm italic text-[#e8e0d4]/55 sm:text-base">
          {ex.sub}
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {ex.items.map((f, i) => {
          const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length]
          return (
            <article
              key={f.title}
              className="group relative overflow-hidden rounded-2xl border border-[#e8e0d4]/10 bg-gradient-to-b from-white/[0.04] to-transparent p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#e01e2f]/40 hover:shadow-[0_10px_45px_rgba(224,30,47,0.15)]"
            >
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#e01e2f]/12 text-[#e01e2f] transition-transform duration-300 group-hover:scale-110">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="font-display text-lg font-bold tracking-wide text-[#e8e0d4] transition-colors duration-500 group-hover:text-[#e01e2f]">
                {f.title}
              </h3>
              <p className="mt-3 font-story text-sm leading-relaxed text-[#e8e0d4]/60">{f.desc}</p>
            </article>
          )
        })}
      </div>

    </section>
  )
}

/* ==================== RİTÜELLER — FAL & MİNİ OYUN & SKOR ==================== */

interface ScoreEntry {
  name: string
  minutes: number
  guests: number
}

const LB_KEY = 'alkarisi_leaderboard_v1'
const SEED: ScoreEntry[] = [
  { name: 'Karanlık Beşli', minutes: 31, guests: 5 },
  { name: 'Kutlubey Tayfası', minutes: 38, guests: 6 },
  { name: 'Tüllü Hanımlar', minutes: 44, guests: 3 },
]

function loadScores(): ScoreEntry[] {
  if (typeof window === 'undefined') return SEED
  try {
    const raw = window.localStorage.getItem(LB_KEY)
    if (raw) return JSON.parse(raw) as ScoreEntry[]
  } catch {
    /* yoksay */
  }
  return SEED
}

export function RitualsSection({ onOpenApp }: { onOpenApp: (app: AppKind) => void }) {
  const [scores, setScores] = useState<ScoreEntry[]>(SEED)
  const [form, setForm] = useState({ name: '', minutes: '', guests: '4' })
  const [saved, setSaved] = useState(false)
  const { settings } = useSiteSettings()
  const rit = settings.rituals

  useEffect(() => {
    // localStorage okumasını bir sonraki kareye bırak — cascade render güvenliği
    const first = setTimeout(() => setScores(loadScores()), 0)
    return () => clearTimeout(first)
  }, [])

  const saveScore = (e: React.FormEvent) => {
    e.preventDefault()
    const minutes = parseInt(form.minutes, 10)
    if (!form.name.trim() || !minutes || minutes <= 0) {
      toast.error('Takım adı ve geçerli bir süre gir.')
      return
    }
    const next = [...loadScores(), { name: form.name.trim(), minutes, guests: parseInt(form.guests, 10) || 4 }]
      .sort((a, b) => a.minutes - b.minutes)
      .slice(0, 5)
    window.localStorage.setItem(LB_KEY, JSON.stringify(next))
    setScores(next)
    setSaved(true)
    setForm({ name: '', minutes: '', guests: '4' })
    primeAudio()
    toast.success('Skor kaydedildi. Onur listesi seni hatırlayacak.')
  }

  return (
    <section id="ritueller" className="border-y border-[#e01e2f]/10 bg-black/40 py-24" aria-label="Ritüeller">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-12 text-center">
          <p className="font-mono text-[10px] tracking-[0.5em] text-[#e01e2f]/80">{rit.kicker}</p>
          <h2 className="mt-3 font-display text-3xl font-black tracking-[0.08em] text-[#e8e0d4] sm:text-4xl">
            {rit.title}
          </h2>
          <p className="mx-auto mt-4 max-w-xl font-story text-sm italic text-[#e8e0d4]/55 sm:text-base">
            {rit.sub}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* FAL SALONU */}
          <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#ff7a3c]/25 bg-gradient-to-b from-[#ff7a3c]/8 via-transparent to-[#e01e2f]/8 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#ff7a3c]/50">
            <div className="absolute -right-8 -top-8 rotate-12 text-[130px] opacity-[0.07]" aria-hidden="true">
              ☕
            </div>
            <div className="relative flex h-full flex-col">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#ff7a3c]/12 text-[#ff7a3c]">
                <Coffee className="h-6 w-6" />
              </div>
              <h3 className="font-display text-xl font-black tracking-wide text-[#e8e0d4]">
                {rit.fortuneTitle}
              </h3>
              <p className="mt-3 font-story text-sm leading-relaxed text-[#e8e0d4]/60">
                <Rich text={rit.fortuneDesc} />
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-[#e8e0d4]/15 bg-black/30 px-3 py-1 font-mono text-[9px] tracking-[0.15em] text-[#e8e0d4]/60">
                  TEK KULLANIMLIK KOD
                </span>
                <span className="rounded-full border border-[#e8e0d4]/15 bg-black/30 px-3 py-1 font-mono text-[9px] tracking-[0.15em] text-[#e8e0d4]/60">
                  OYUNDA +3 DK
                </span>
              </div>
              <Button
                onClick={() => {
                  playWhoosh()
                  onOpenApp('fortune')
                }}
                className="mt-auto w-full bg-[#ff7a3c] pt-3 font-bold tracking-wider text-black hover:bg-[#e8652a] shadow-[0_0_30px_rgba(255,122,60,0.25)]"
              >
                <Sparkles className="mr-2 h-4 w-4" />
                FALINI BAKTIR
              </Button>
            </div>
          </article>

          {/* MİNİ KAÇIŞ OYUNU */}
          <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#e01e2f]/30 bg-gradient-to-b from-[#e01e2f]/10 via-transparent to-[#5c0a12]/10 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#e01e2f]/60 hover:shadow-[0_10px_45px_rgba(224,30,47,0.2)]">
            <div className="absolute -right-8 -top-8 rotate-12 text-[130px] opacity-[0.07]" aria-hidden="true">
              🗝️
            </div>
            <span className="absolute right-4 top-4 rounded-full bg-[#e01e2f] px-2.5 py-1 font-mono text-[8px] font-bold tracking-[0.2em] text-white">
              EN ÇOK TERCİH EDİLEN
            </span>
            <div className="relative flex h-full flex-col">
              <div className="mb-4 mt-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#e01e2f]/15 text-[#e01e2f]">
                <Gamepad2 className="h-6 w-6" />
              </div>
              <h3 className="font-display text-xl font-black tracking-wide text-[#e8e0d4]">
                {rit.gameTitle}
              </h3>
              <p className="mt-3 font-story text-sm leading-relaxed text-[#e8e0d4]/60">
                <Rich text={rit.gameDesc} />
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-[#e8e0d4]/15 bg-black/30 px-3 py-1 font-mono text-[9px] tracking-[0.15em] text-[#e8e0d4]/60">
                  3 BÖLÜM
                </span>
                <span className="rounded-full border border-[#e8e0d4]/15 bg-black/30 px-3 py-1 font-mono text-[9px] tracking-[0.15em] text-[#e8e0d4]/60">
                  1 ÜCRETSİZ İPUCU
                </span>
              </div>
              <Button
                onClick={() => {
                  playWhoosh()
                  onOpenApp('game')
                }}
                className="mt-auto w-full bg-[#e01e2f] pt-3 font-bold tracking-wider text-white hover:bg-[#b01426] shadow-[0_0_30px_rgba(224,30,47,0.3)]"
              >
                <Gamepad2 className="mr-2 h-4 w-4" />
                OYUNA BAŞLA
              </Button>
            </div>
          </article>

          {/* EN HIZLI KAÇANLAR */}
          <article className="relative flex flex-col overflow-hidden rounded-2xl border border-[#e8e0d4]/12 bg-gradient-to-b from-white/[0.04] to-transparent p-6">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#e8e0d4]/8 text-[#e8e0d4]/80">
              <Trophy className="h-6 w-6" />
            </div>
            <h3 className="font-display text-xl font-black tracking-wide text-[#e8e0d4]">
              EN HIZLI KAÇANLAR
            </h3>
            <p className="mt-3 font-story text-sm leading-relaxed text-[#e8e0d4]/60">
              Kapıdan çıkmayı başaranların onur listesi. Skorunuz oyun sonunda ekibe söylenebilir.
            </p>

            <ol className="mt-4 space-y-2">
              {scores.map((s, i) => (
                <li
                  key={`${s.name}-${i}`}
                  className="flex items-center justify-between rounded-lg border border-[#e8e0d4]/8 bg-black/30 px-3 py-2"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={`font-mono text-xs font-bold ${
                        i === 0 ? 'text-[#e01e2f]' : 'text-[#e8e0d4]/40'
                      }`}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate font-story text-sm text-[#e8e0d4]/85">{s.name}</span>
                  </span>
                  <span className="ml-2 flex shrink-0 items-center gap-1 font-mono text-[11px] text-[#ff7a3c]">
                    <Clock3 className="h-3 w-3" />
                    {s.minutes} dk
                  </span>
                </li>
              ))}
            </ol>

            {saved ? (
              <div className="mt-auto pt-4 text-center font-mono text-[10px] tracking-[0.2em] text-[#5ee9b5]">
                SKORUN LİSTEDE — KARANLIK SENİ HATIRLIYOR
              </div>
            ) : (
              <form onSubmit={saveScore} className="mt-auto space-y-2 pt-4">
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Takım adı"
                  aria-label="Takım adı"
                  className="h-9 border-[#e8e0d4]/15 bg-black/40 text-sm text-[#e8e0d4] placeholder:text-[#e8e0d4]/30"
                  maxLength={30}
                />
                <div className="flex gap-2">
                  <Input
                    value={form.minutes}
                    onChange={(e) => setForm({ ...form, minutes: e.target.value })}
                    placeholder="Süre (dk)"
                    aria-label="Kaçış süresi (dakika)"
                    type="number"
                    min={1}
                    max={120}
                    className="h-9 border-[#e8e0d4]/15 bg-black/40 text-sm text-[#e8e0d4] placeholder:text-[#e8e0d4]/30"
                  />
                  <Input
                    value={form.guests}
                    onChange={(e) => setForm({ ...form, guests: e.target.value })}
                    placeholder="Kişi"
                    aria-label="Kişi sayısı"
                    type="number"
                    min={1}
                    max={20}
                    className="h-9 w-24 border-[#e8e0d4]/15 bg-black/40 text-sm text-[#e8e0d4] placeholder:text-[#e8e0d4]/30"
                  />
                  <Button type="submit" size="sm" variant="outline" className="h-9 shrink-0 border-[#e8e0d4]/20 px-3 text-[#e8e0d4]/80 hover:bg-[#e01e2f]/15 hover:text-[#e01e2f]">
                    <Save className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </form>
            )}
          </article>
        </div>

        {/* hızlı bilgi şeridi */}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#e8e0d4]/10 bg-white/[0.02] px-6 py-4 text-center sm:flex-row sm:gap-6">
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.15em] text-[#e8e0d4]/55">
            <DoorClosed className="h-4 w-4 text-[#e01e2f]" />
            MİNİ OYUNU ÇÖZ → İPUCU KODUNU OYUN GÜNÜ GETİR
          </p>
          <span className="hidden h-4 w-px bg-[#e8e0d4]/15 sm:block" aria-hidden="true" />
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.15em] text-[#e8e0d4]/55">
            <Coffee className="h-4 w-4 text-[#ff7a3c]" />
            FAL BAK → TILSIM KODUNU SAKLA, +3 DK KAZAN
          </p>
        </div>
      </div>
    </section>
  )
}
