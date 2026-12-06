'use client'

import { useEffect, useRef } from 'react'

/**
 * Atmosfer katmanı:
 * - Rastgele şimşek çakmaları (çoklu flicker — yalnızca görsel)
 * - Alçalan sürükleyen sis katmanları
 * - Yukarı süzülen kor/kül parçacıkları
 * Tam ekran, pointer-events-none, arka planın üstünde.
 */
export default function Atmosphere({
  className = '',
  ambient = true,
  intervalSec = 14,
  power = 1,
  showFog = true,
}: {
  className?: string
  ambient?: boolean
  intervalSec?: number
  power?: number
  showFog?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  /* canlı ayarlar — döngüyü yeniden kurmadan referans üzerinden okunur */
  const ambientRef = useRef(ambient)
  const intervalRef = useRef(intervalSec)
  const powerRef = useRef(power)
  const fogRef = useRef(showFog)
  useEffect(() => {
    ambientRef.current = ambient
    intervalRef.current = intervalSec
    powerRef.current = power
    fogRef.current = showFog
  }, [ambient, intervalSec, power, showFog])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let w = 0
    let h = 0
    let raf = 0
    let last = performance.now()
    let running = true
    let nextBolt = performance.now() / 1000 + 5

    interface Ember {
      x: number
      y: number
      r: number
      vy: number
      vx: number
      flicker: number
      hue: number
      alpha: number
    }
    interface FogBlob {
      x: number
      y: number
      r: number
      vx: number
      alpha: number
    }

    let embers: Ember[] = []
    let fog: FogBlob[] = []

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      w = rect.width
      h = rect.height
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const eCount = Math.min(42, Math.max(16, Math.round(w / 34)))
      embers = Array.from({ length: eCount }, () => ({
        x: Math.random() * w,
        y: h + Math.random() * h * 0.4,
        r: 0.7 + Math.random() * 1.7,
        vy: 8 + Math.random() * 22,
        vx: (Math.random() - 0.5) * 12,
        flicker: Math.random() * Math.PI * 2,
        hue: 14 + Math.random() * 26,
        alpha: 0.25 + Math.random() * 0.5,
      }))
      const fCount = Math.max(4, Math.round(w / 320))
      fog = Array.from({ length: fCount }, (_, i) => ({
        x: Math.random() * w,
        y: h - (i % 2 === 0 ? 40 : 110) - Math.random() * 60,
        r: 180 + Math.random() * 260,
        vx: (i % 2 === 0 ? 1 : -1) * (5 + Math.random() * 10),
        alpha: 0.05 + Math.random() * 0.06,
      }))
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()

    /**
     * Tek bir şimşek çakması: 2-4 flicker dizisi. (Gök gürültüsü sesi kaldırıldı —
     * çakma artık yalnızca görsel; ses paleti cadı kahkahası ve etkileşim seslerine bırakıldı.)
     */
    const flashes: { start: number; dur: number; strength: number }[] = []
    const triggerBolt = (intense = false, silent = false) => {
      const n = intense ? 5 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 3)
      const t = performance.now() / 1000
      for (let i = 0; i < n; i++) {
        flashes.push({
          start: t + i * (intense ? 0.06 + Math.random() * 0.1 : 0.09 + Math.random() * 0.16),
          dur: intense ? 0.14 + Math.random() * 0.24 : 0.1 + Math.random() * 0.22,
          strength: intense ? 0.7 + Math.random() * 0.4 : 0.42 + Math.random() * 0.55,
        })
      }
    }

    /* ---- yıldırım (bolt) — jumpscare anında ekrana düşen çizili şimşek ---- */
    interface BoltShape {
      pts: { x: number; y: number }[]
      branches: { x: number; y: number }[][]
      start: number
      dur: number
    }
    let bolt: BoltShape | null = null

    const makeBolt = (): BoltShape => {
      const x0 = w * (0.22 + Math.random() * 0.56)
      const pts = [{ x: x0, y: -12 }]
      let x = x0
      let y = -12
      const steps = 9 + Math.floor(Math.random() * 6)
      const stepY = (h + 24) / steps
      for (let i = 0; i < steps; i++) {
        y += stepY * (0.55 + Math.random() * 0.55)
        x += (Math.random() - 0.5) * w * 0.075
        pts.push({ x, y: Math.min(y, h + 12) })
        if (y >= h + 12) break
      }
      const branches: { x: number; y: number }[][] = []
      const bn = 1 + Math.floor(Math.random() * 2)
      for (let b = 0; b < bn; b++) {
        const si = 2 + Math.floor(Math.random() * Math.max(1, pts.length - 4))
        const bp = [{ ...pts[si] }]
        let bx = pts[si].x
        let by = pts[si].y
        const dir = Math.random() < 0.5 ? -1 : 1
        for (let k = 0; k < 4; k++) {
          bx += dir * (12 + Math.random() * 36)
          by += 22 + Math.random() * 44
          bp.push({ x: bx, y: by })
        }
        branches.push(bp)
      }
      return { pts, branches, start: performance.now() / 1000, dur: 0.45 + Math.random() * 0.25 }
    }

    const drawBolt = (t: number) => {
      if (!bolt) return
      const p = (t - bolt.start) / bolt.dur
      if (p > 1) {
        bolt = null
        return
      }
      if (p < 0) return
      const flick = 0.72 + 0.28 * Math.sin(t * 62)
      const alpha = (1 - p) * flick * (reduced ? 0.6 : 1)
      const path = (pts: { x: number; y: number }[]) => {
        ctx.beginPath()
        ctx.moveTo(pts[0].x, pts[0].y)
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y)
        ctx.stroke()
      }
      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      // geniş dış halo — daha belirgin
      ctx.strokeStyle = `rgba(190, 210, 255, ${alpha * 0.32})`
      ctx.lineWidth = 16
      ctx.shadowColor = 'rgba(170, 195, 255, 0.95)'
      ctx.shadowBlur = 44
      path(bolt.pts)
      // orta halo
      ctx.strokeStyle = `rgba(200, 216, 255, ${alpha * 0.55})`
      ctx.lineWidth = 7
      ctx.shadowBlur = 30
      path(bolt.pts)
      // çekirdek — kalın ve parlak
      ctx.strokeStyle = `rgba(250, 252, 255, ${alpha})`
      ctx.lineWidth = 3.4
      path(bolt.pts)
      // dallar
      ctx.lineWidth = 2.2
      ctx.strokeStyle = `rgba(228, 238, 255, ${alpha * 0.9})`
      ctx.shadowBlur = 18
      for (const br of bolt.branches) path(br)
      ctx.restore()
    }

    /** Harici tetikleme — LegendSection jumpscare anında bu olayı yayınlıyor (sessiz: ses yok) */
    const onStrike = () => {
      triggerBolt(true, true)
      bolt = makeBolt()
    }
    window.addEventListener('alkarisi:lightning', onStrike)

    const frame = (now: number) => {
      if (!running) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = now / 1000
      const motionScale = reduced ? 0.55 : 1
      const intervalScale = reduced ? 1.8 : 1

      if (ambientRef.current && t > nextBolt) {
        const base = Math.max(4, intervalRef.current) * intervalScale
        nextBolt = t + base * (0.65 + Math.random() * 0.9)
        triggerBolt()
        bolt = makeBolt() // parlaklık şimşekten geliyormuş gibi — çakma her zaman yıldırımla birlikte
      }

      ctx.clearRect(0, 0, w, h)

      // şimşek
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i]
        const p = (t - f.start) / f.dur
        if (p > 1) {
          flashes.splice(i, 1)
          continue
        }
        if (p < 0) continue
        const a = Math.min(1, Math.sin(p * Math.PI) * f.strength * powerRef.current * motionScale)
        const g = ctx.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, `rgba(210, 220, 255, ${a})`)
        g.addColorStop(0.5, `rgba(180, 190, 230, ${a * 0.5})`)
        g.addColorStop(1, `rgba(160, 170, 210, ${a * 0.18})`)
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }

      // yıldırım
      drawBolt(t)

      // sis (isteğe bağlı) + korlar (isteğe bağlı)
      if (fogRef.current) {
        for (const e of embers) {
          e.y -= e.vy * dt
          e.x += e.vx * dt + Math.sin(t * 1.4 + e.flicker) * 14 * dt
          e.flicker += dt * 6
          if (e.y < -12) {
            e.y = h + 10
            e.x = Math.random() * w
          }
          const a = e.alpha * (0.55 + 0.45 * Math.sin(e.flicker))
          ctx.beginPath()
          ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2)
          ctx.fillStyle = `hsla(${e.hue}, 92%, 55%, ${a})`
          ctx.shadowColor = `hsla(${e.hue}, 95%, 50%, ${a})`
          ctx.shadowBlur = 7
          ctx.fill()
          ctx.shadowBlur = 0
        }

        for (const f of fog) {
          f.x += f.vx * dt
          if (f.x - f.r > w) f.x = -f.r
          if (f.x + f.r < 0) f.x = w + f.r
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r)
          g.addColorStop(0, `rgba(148, 152, 172, ${f.alpha})`)
          g.addColorStop(1, 'rgba(148, 152, 172, 0)')
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      raf = requestAnimationFrame(frame)
    }

    // reduced-motion tercihinde bile efekti tamamen kapatma; daha yumuşak çalıştır.
    raf = requestAnimationFrame(frame)

    const onVis = () => {
      if (document.hidden) {
        running = false
        cancelAnimationFrame(raf)
      } else {
        running = true
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    document.addEventListener('visibilitychange', onVis)

    return () => {
      running = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('alkarisi:lightning', onStrike)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none h-full w-full ${className}`}
      aria-hidden="true"
    />
  )
}
