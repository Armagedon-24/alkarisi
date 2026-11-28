'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { ChevronDown, Ghost, Skull, X } from 'lucide-react'
import { primeAudio, playCrack } from '@/lib/sound'
import { useSiteSettings } from '@/components/site/SiteSettingsProvider'

interface Props {
  onCrack: (x: number, y: number) => void
}

/* ================= CANLI SİTE EFEKTLERİ (birebir kopya) ================= */

/** Sis — yavaşça sürüklenen sisli küreler (density:13, opacity:0.75) */
function Fog({ density = 13, opacity = 0.75 }: { density?: number; opacity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let w = 0
    let h = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    let blobs: {
      x: number; y: number; r: number; vx: number; vy: number; a: number; phase: number
    }[] = []

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      w = rect.width
      h = rect.height
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      blobs = Array.from({ length: density }, (_, i) => ({
        x: Math.random() * w,
        y: 0.35 * h + Math.random() * h * 0.75,
        r: 120 + 220 * Math.random(),
        vx: 0.15 + 0.45 * Math.random(),
        vy: -(0.02 + 0.08 * Math.random()),
        a: 0.05 + 0.09 * Math.random(),
        phase: (i / density) * Math.PI * 2,
      }))
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      for (const b of blobs) {
        b.x += b.vx
        b.y += b.vy + 0.06 * Math.sin(t / 4000 + b.phase)
        if (b.x - b.r > w) {
          b.x = -b.r
          b.y = 0.35 * h + Math.random() * h * 0.75
        }
        if (b.y < -b.r) b.y = h + 0.4 * b.r
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r)
        const n = 0.75 + 0.25 * Math.sin(t / 2500 + b.phase)
        g.addColorStop(0, `rgba(190, 170, 175, ${(b.a * n * opacity).toFixed(4)})`)
        g.addColorStop(0.55, `rgba(140, 120, 130, ${(0.5 * b.a * n * opacity).toFixed(4)})`)
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.beginPath()
        ctx.fillStyle = g
        ctx.arc(b.x, b.y, b.r, 0, 2 * Math.PI)
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }

    resize()
    raf = requestAnimationFrame(draw)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [density, opacity])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
}

/** Korlar — yukarı süzülen kırmızı-turuncu kıvılcımlar (count:36) */
function Embers({ count = 36 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let w = 0
    let h = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)

    const spawn = () => ({
      x: Math.random() * w,
      y: h + Math.random() * h * 0.3,
      r: 0.6 + 2.2 * Math.random(),
      vx: (Math.random() - 0.5) * 0.35,
      vy: -(0.18 + 0.65 * Math.random()),
      life: 0,
      maxLife: 300 + 500 * Math.random(),
      hue: 8 + 26 * Math.random(),
    })
    let parts: ReturnType<typeof spawn>[] = []

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      w = rect.width
      h = rect.height
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      parts = Array.from({ length: count }, spawn)
      for (const p of parts) {
        p.y = Math.random() * h
        p.life = Math.random() * p.maxLife
      }
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i]
        p.life++
        p.x += p.vx + 0.12 * Math.sin(p.life / 60)
        p.y += p.vy
        if (p.life > p.maxLife || p.y < -10) {
          parts[i] = spawn()
          continue
        }
        const a =
          0.85 *
          (p.life < 40 ? p.life / 40 : Math.min(1, (p.maxLife - p.life) / 90))
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 4 * p.r)
        g.addColorStop(0, `hsla(${p.hue}, 92%, 62%, ${a})`)
        g.addColorStop(0.4, `hsla(${p.hue}, 85%, 48%, ${0.5 * a})`)
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.beginPath()
        ctx.fillStyle = g
        ctx.arc(p.x, p.y, 4 * p.r, 0, 2 * Math.PI)
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }

    resize()
    raf = requestAnimationFrame(draw)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [count])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
}

/** Gözler — karanlıkta imleci takip eden, göz kırpan kırmızı ışıl ışıl gözler (6 adet) */
function Eyes({ eyeCount = 6 }: { eyeCount?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let w = 0
    let h = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const mouse = { x: 0.5, y: 0.5 }

    const eyes = Array.from({ length: eyeCount }, () => ({
      x: 0.08 + 0.84 * Math.random(),
      y: 0.06 + 0.5 * Math.random(),
      scale: 0.7 + 0.6 * Math.random(),
      blinkAt: 0,
      blinking: 0,
      nextBlink: 2500 + 9000 * Math.random(),
    }))

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      w = rect.width
      h = rect.height
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      mouse.x = (e.clientX - rect.left) / rect.width
      mouse.y = (e.clientY - rect.top) / rect.height
    }

    const drawEye = (eye: (typeof eyes)[number], t: number) => {
      if (t - eye.blinkAt > eye.nextBlink) {
        eye.blinkAt = t
        eye.blinking = 1
        eye.nextBlink = 2500 + 9000 * Math.random()
      }
      if (eye.blinking > 0) eye.blinking = Math.max(0, eye.blinking - 0.08)

      const ex = eye.x * w
      const ey = eye.y * h
      const l = eye.scale * Math.min(w, h) * 0.016
      const gap = 1.15 * l
      const px = (mouse.x - eye.x) * l * 0.55
      const py = (mouse.y - eye.y) * l * 0.55
      const open = Math.max(0.06, 1 - eye.blinking)

      const glow = ctx.createRadialGradient(ex, ey, 0, ex, ey, 5 * l)
      glow.addColorStop(0, 'rgba(224, 30, 47, 0.14)')
      glow.addColorStop(1, 'rgba(224, 30, 47, 0)')
      ctx.beginPath()
      ctx.fillStyle = glow
      ctx.arc(ex, ey, 5 * l, 0, 2 * Math.PI)
      ctx.fill()

      for (const side of [-1, 1]) {
        const cx = ex + side * gap
        const iris = ctx.createRadialGradient(cx, ey, 0, cx, ey, 2.4 * l)
        iris.addColorStop(0, 'rgba(255, 60, 70, 0.5)')
        iris.addColorStop(0.5, 'rgba(224, 30, 47, 0.22)')
        iris.addColorStop(1, 'rgba(224, 30, 47, 0)')
        ctx.beginPath()
        ctx.fillStyle = iris
        ctx.ellipse(cx, ey, 2.4 * l, 1.9 * l * open, 0, 0, 2 * Math.PI)
        ctx.fill()
        ctx.beginPath()
        ctx.fillStyle = 'rgba(255, 235, 225, 0.92)'
        ctx.ellipse(cx + px, ey + py, 0.62 * l, 0.78 * l * open, 0, 0, 2 * Math.PI)
        ctx.fill()
        ctx.beginPath()
        ctx.fillStyle = 'rgba(5, 3, 3, 0.95)'
        ctx.ellipse(cx + 1.25 * px, ey + 1.25 * py, 0.3 * l, 0.42 * l * open, 0, 0, 2 * Math.PI)
        ctx.fill()
      }
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      for (const eye of eyes) {
        const a = 0.55 + 0.45 * Math.sin(t / 1800 + 40 * eye.x)
        ctx.save()
        ctx.globalAlpha = Math.max(0.15, a)
        drawEye(eye, t)
        ctx.restore()
      }
      raf = requestAnimationFrame(draw)
    }

    resize()
    raf = requestAnimationFrame(draw)
    window.addEventListener('resize', resize)
    window.addEventListener('mousemove', onMove)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMove)
    }
  }, [eyeCount])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
}

/** Cadılar Bayramı örtüsü — 24 Eylül–2 Kasım arası aktif (canlı sitedeki tarih mantığı) */
function HalloweenVeil() {
  const [active, setActive] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const { settings } = useSiteSettings()
  const enabled = settings.fx.halloweenVeil
  const text = settings.hero.halloween

  useEffect(() => {
    if (!enabled) return
    const raf = requestAnimationFrame(() => {
      const now = new Date()
      const isActive =
        (now.getMonth() === 9 && now.getDate() >= 24) ||
        (now.getMonth() === 10 && now.getDate() <= 2)
      setActive(isActive)
      if (isActive) document.documentElement.classList.add('halloween')
    })
    return () => {
      cancelAnimationFrame(raf)
      document.documentElement.classList.remove('halloween')
    }
  }, [enabled])

  return (
    <>
      {active && <div className="halloween-vignette" aria-hidden="true" />}
      <AnimatePresence>
        {active && !dismissed && (
          <motion.div
            initial={{ y: 70, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 70, opacity: 0 }}
            transition={{ delay: 3.4, duration: 0.8, ease: 'easeOut' }}
            className="fixed bottom-5 left-5 z-[84] hidden max-w-sm items-center gap-3 rounded-md border border-blood-bright/50 bg-black/85 px-4 py-3 shadow-[0_0_40px_rgba(224,30,47,0.4)] backdrop-blur-md sm:flex"
          >
            <Skull size={18} className="shrink-0 text-blood-bright flicker-fast" />
            <p className="font-display text-[10px] font-bold leading-relaxed tracking-[0.14em] text-bone">
              {text}
            </p>
            <a
              href="#yuzlesme"
              className="shrink-0 rounded-sm bg-gradient-to-r from-blood to-[#5c0a12] px-3 py-2 font-display text-[10px] font-bold tracking-[0.16em] text-bone transition-all duration-[400ms] hover:shadow-[0_0_20px_rgba(224,30,47,0.5)]"
            >
              YERİNİ AYIRT
            </a>
            <button
              onClick={() => setDismissed(true)}
              aria-label="Kapat"
              className="shrink-0 text-bone/40 transition-colors hover:text-bone"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

/* ============================== HERO ============================== */

export default function Hero({ onCrack }: Props) {
  const ref = useRef<HTMLElement>(null)
  const [imgOk, setImgOk] = useState(true)
  const [typed, setTyped] = useState('')
  const { settings } = useSiteSettings()
  const hero = settings.hero
  const slogan = hero.slogan

  /* scroll paralaksı — canlı sitedeki değerlerle */
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '22%'])
  const textY = useTransform(scrollYProgress, [0, 1], ['0%', '38%'])
  const fade = useTransform(scrollYProgress, [0, 0.75], [1, 0])

  /* daktilo — 1.9 sn bekle, 65 ms/karakter */
  useEffect(() => {
    let i = 0
    setTyped('')
    const start = setTimeout(() => {
      const iv = setInterval(() => {
        i++
        setTyped(slogan.slice(0, i))
        if (i >= slogan.length) clearInterval(iv)
      }, 65)
    }, 1900)
    return () => clearTimeout(start)
  }, [slogan])

  const handleClick = (e: React.MouseEvent) => {
    primeAudio()
    if (!settings.fx.crack) return
    playCrack()
    onCrack(e.clientX, e.clientY)
  }

  return (
    <>
      <HalloweenVeil />
      <section
        ref={ref}
        id="top"
        onClick={handleClick}
        className="scanlines vignette relative flex min-h-[100svh] cursor-crosshair items-center justify-center overflow-hidden"
        aria-label="Alkarısı Korku Evi — ana sayfa"
      >
        {/* paralaks arka plan — kanlı ışıllı malikâne */}
        <motion.div className="absolute inset-0" style={{ y: bgY }}>
          {imgOk ? (
            <motion.img
              src="/images/hero-house.png"
              alt="Alkarısı Korku Evi — sisli gece kanlı ışıklı malikâne"
              className="h-[115%] w-full scale-105 object-cover"
              initial={{ scale: 1.14, opacity: 0 }}
              animate={{ scale: 1.05, opacity: 1 }}
              transition={{ duration: 2.6, ease: 'easeOut' }}
              onError={() => setImgOk(false)}
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(ellipse_at_50%_20%,#1a0d10_0%,#050303_65%)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/72 via-transparent to-[#050303]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(5,3,3,0.72)_100%)]" />
        </motion.div>

        {/* canlı site katmanları: sis + korlar + gözler */}
        <Fog density={13} opacity={0.75} />
        <Embers count={36} />
        <Eyes eyeCount={6} />

        {/* içerik */}
        <motion.div
          className="relative z-10 flex flex-col items-center gap-5 px-5 pb-20 pt-28 text-center"
          style={{ y: textY, opacity: fade }}
        >
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.8 }}
            className="flex items-center gap-3 rounded-full border border-blood/30 bg-black/45 px-5 py-1.5 backdrop-blur-md"
          >
            <Ghost size={13} className="text-blood-bright" />
            <span className="font-display text-[10px] font-semibold tracking-[0.34em] text-bone/80 sm:text-[11px]">
              {hero.badge}
            </span>
            <span className="breathe h-1.5 w-1.5 rounded-full bg-blood-bright shadow-[0_0_8px_rgba(224,30,47,0.9)]" />
          </motion.div>

          <motion.h1
            data-text={hero.title}
            initial={{ opacity: 0, scale: 0.9, filter: 'blur(10px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            transition={{ delay: 1.05, duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            className="glitch font-horror text-[19vw] leading-[0.9] text-bone text-glow-red sm:text-8xl md:text-9xl lg:text-[10rem]"
          >
            {hero.title}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5, duration: 0.9 }}
            className="font-display text-xs font-bold tracking-[0.65em] text-blood-bright/90 sm:text-sm md:text-base"
          >
            {hero.subtitle}
          </motion.p>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.75, duration: 0.8 }}
            aria-label={slogan}
            className="min-h-[2.2em] max-w-xl font-story text-lg italic text-bone/90 sm:text-2xl"
          >
            {typed}
            <span className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.18em] animate-pulse bg-blood-bright" />
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.3, duration: 0.9 }}
            className="max-w-md font-story text-sm text-bone/55 sm:text-base"
          >
            &ldquo;{hero.quote}&rdquo;
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.55, duration: 0.9 }}
            className="mt-2 flex flex-col items-center gap-3.5 sm:flex-row"
          >
            <a
              href="#yuzlesme"
              onClick={(e) => e.stopPropagation()}
              className="group relative overflow-hidden rounded-sm border border-blood-bright/60 bg-gradient-to-r from-blood to-[#5c0a12] px-9 py-4 font-display text-sm font-bold tracking-[0.22em] text-bone shadow-[0_0_34px_rgba(224,30,47,0.35)] transition-all duration-500 hover:shadow-[0_0_60px_rgba(224,30,47,0.65)]"
            >
              <span className="relative z-10">YÜZLEŞMEYE CESARET ET</span>
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            </a>
            <a
              href="#efsane"
              onClick={(e) => e.stopPropagation()}
              className="rounded-sm border border-bone/25 bg-black/35 px-9 py-4 font-display text-sm font-bold tracking-[0.22em] text-bone/85 backdrop-blur-sm transition-all duration-500 hover:border-bone/60 hover:text-bone"
            >
              EFSANEYİ ÖĞREN
            </a>
          </motion.div>
        </motion.div>

        {/* aşağı kaydır */}
        <motion.a
          href="#efsane"
          aria-label="Aşağı kaydır"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 3.2 }}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5 text-bone/50 transition-colors hover:text-blood-bright"
        >
          <span className="font-mono text-[9px] tracking-[0.4em]">AŞAĞI İN</span>
          <motion.span
            animate={{ y: [0, 7, 0] }}
            transition={{ repeat: Infinity, duration: 1.8 }}
          >
            <ChevronDown size={18} />
          </motion.span>
        </motion.a>
      </section>
    </>
  )
}
