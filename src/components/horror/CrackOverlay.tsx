'use client'

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react'
import { playCrack } from '@/lib/sound'

/**
 * Profesyonel Ekran Çatlama Efekti
 * - Prosedürel cam kırığı: radyal çatlaklar + dallanma + konsantrik halkalar
 * - Cam parçaları (shard) yarı saydam gradyan dolgular
 * - Animasyon fazları: parlama → çatlak yayılımı → ışıltı gezinmesi → fısıltı → iyileşme
 * - Kamera sarsıntısı, DPR desteği, ses
 */

export interface CrackHandle {
  crackAt: (x: number, y: number) => void
}

interface Pt {
  x: number
  y: number
  d: number // başlangıç noktasından kümülatif mesafe
}

interface CrackLine {
  pts: Pt[]
  len: number
  width: number
  branches: { at: number; line: CrackLine }[]
}

interface Shard {
  poly: Pt[]
  alpha: number
  glint: number // 0-1 ışıltı yoğunluğu
}

interface Ring {
  pts: Pt[]
  width: number
}

interface CrackField {
  ix: number
  iy: number
  lines: CrackLine[]
  rings: Ring[]
  shards: Shard[]
  maxLen: number
  born: number // performance.now()
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)
const TAU = Math.PI * 2

function buildLine(
  ix: number,
  iy: number,
  angle: number,
  targetLen: number,
  width: number,
  depth: number
): CrackLine {
  const pts: Pt[] = [{ x: ix, y: iy, d: 0 }]
  let x = ix
  let y = iy
  let d = 0
  let a = angle
  const branches: { at: number; line: CrackLine }[] = []

  while (d < targetLen) {
    const step = rand(9, 22) * (depth === 0 ? 1 : 0.7)
    a += rand(-0.16, 0.16)
    // uçlara doğru hafif düzleşme, ortada savrulma
    if (Math.random() < 0.12) a += rand(-0.3, 0.3)
    x += Math.cos(a) * step
    y += Math.sin(a) * step
    d += step
    pts.push({ x, y, d })

    // dallanma
    if (depth < 2 && d < targetLen * 0.8 && Math.random() < 0.22) {
      const bl = targetLen * rand(0.2, 0.45) * (depth === 0 ? 1 : 0.6)
      branches.push({
        at: d,
        line: buildLine(x, y, a + rand(0.45, 1.15) * (Math.random() > 0.5 ? 1 : -1), bl, width * 0.55, depth + 1),
      })
    }
    // cam dışına çıkarsa erken bitir
    if (x < -80 || x > (typeof window !== 'undefined' ? window.innerWidth : 2000) + 80) break
  }
  return { pts, len: d, width, branches }
}

function generateField(ix: number, iy: number): CrackField {
  const w = window.innerWidth
  const h = window.innerHeight
  const R = Math.min(w, h) * rand(0.5, 0.68)

  const lines: CrackLine[] = []
  const primaryCount = 9 + Math.floor(rand(0, 4))
  const baseAngle = rand(0, TAU)
  for (let i = 0; i < primaryCount; i++) {
    const angle = baseAngle + (i / primaryCount) * TAU + rand(-0.22, 0.22)
    const len = R * rand(0.45, 1.0)
    lines.push(buildLine(ix, iy, angle, len, rand(1.6, 2.6), 0))
  }

  // konsantrik düzensiz halkalar (temperli cam kırığı hissi)
  const rings: Ring[] = []
  const ringCount = 2 + Math.floor(rand(0, 2))
  for (let r = 0; r < ringCount; r++) {
    const radius = R * (0.07 + r * 0.075) * rand(0.85, 1.15)
    const pts: Pt[] = []
    const segs = 22 + Math.floor(rand(0, 10))
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * TAU
      const rr = radius * rand(0.82, 1.18)
      pts.push({ x: ix + Math.cos(a) * rr, y: iy + Math.sin(a) * rr, d: (i / segs) * radius * TAU })
    }
    rings.push({ pts, width: rand(0.7, 1.3) })
  }

  // cam parçaları — iki halka arası ve radyal çatlaklar arası dörtgenler
  const shards: Shard[] = []
  const ringRadii = rings.map((_, i) => R * (0.07 + i * 0.075))
  ringRadii.unshift(R * 0.035)
  for (let ri = 0; ri < ringRadii.length - 1; ri++) {
    const r1 = ringRadii[ri]
    const r2 = ringRadii[ri + 1]
    for (let i = 0; i < primaryCount; i++) {
      if (Math.random() < 0.25) continue
      const a1 = baseAngle + (i / primaryCount) * TAU
      const a2 = a1 + TAU / primaryCount
      const poly: Pt[] = [
        { x: ix + Math.cos(a1 + 0.05) * r1 * rand(0.8, 1.2), y: iy + Math.sin(a1 + 0.05) * r1 * rand(0.8, 1.2), d: 0 },
        { x: ix + Math.cos(a2 - 0.05) * r1 * rand(0.8, 1.2), y: iy + Math.sin(a2 - 0.05) * r1 * rand(0.8, 1.2), d: 0 },
        { x: ix + Math.cos(a2) * r2 * rand(0.85, 1.15), y: iy + Math.sin(a2) * r2 * rand(0.85, 1.15), d: 0 },
        { x: ix + Math.cos(a1) * r2 * rand(0.85, 1.15), y: iy + Math.sin(a1) * r2 * rand(0.85, 1.15), d: 0 },
      ]
      shards.push({ poly, alpha: rand(0.05, 0.16), glint: Math.random() })
    }
  }

  const maxLen = Math.max(...lines.map((l) => l.len))
  return { ix, iy, lines, rings, shards, maxLen, born: 0 }
}

/** Çatlakları progress (0-1) oranında kısmi çiz */
function drawLinePartial(
  ctx: CanvasRenderingContext2D,
  line: CrackLine,
  progress: number,
  widthScale: number
) {
  const drawUpTo = line.len * progress
  const drawPoints = (pts: Pt[], width: number) => {
    if (pts.length < 2) return
    ctx.lineWidth = Math.max(0.35, width * widthScale)
    ctx.beginPath()
    ctx.moveTo(pts[0].x, pts[0].y)
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].d > drawUpTo) {
        // aradaki noktayı interpole et
        const p0 = pts[i - 1]
        const t = (drawUpTo - p0.d) / (pts[i].d - p0.d || 1)
        ctx.lineTo(p0.x + (pts[i].x - p0.x) * t, p0.y + (pts[i].y - p0.y) * t)
        break
      }
      ctx.lineTo(pts[i].x, pts[i].y)
    }
    ctx.stroke()
  }

  const strokePath = (pts: Pt[], width: number) => {
    // koyu alt gölge (derinlik)
    ctx.strokeStyle = 'rgba(5, 5, 12, 0.6)'
    drawPoints(pts, width * 2.1)
    // beyaz çekirdek
    ctx.strokeStyle = 'rgba(232, 238, 252, 0.95)'
    drawPoints(pts, width)
    // hafif mavi iç parıltı
    ctx.strokeStyle = 'rgba(150, 180, 235, 0.35)'
    drawPoints(pts, width * 0.45)
  }

  strokePath(line.pts, line.width)

  // dallar — yalnızca ana çatlak o noktaya ulaştıysa
  for (const br of line.branches) {
    if (drawUpTo > br.at) {
      const bp = Math.min(1, (drawUpTo - br.at) / (br.line.len || 1) * 1.4)
      drawLinePartial(ctx, br.line, bp, widthScale * 0.8)
    }
  }
}

const CrackOverlay = forwardRef<CrackHandle>(function CrackOverlay(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fieldsRef = useRef<CrackField[]>([])
  const rafRef = useRef(0)
  const runningRef = useRef(false)
  const audioPlayedRef = useRef(0)

  /** Ana render döngüsü — self-reference function declaration olduğu için güvenli */
  const loop = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const w = window.innerWidth
    const h = window.innerHeight

    const now = performance.now()
    ctx.clearRect(0, 0, w, h)

    fieldsRef.current = fieldsRef.current.filter((f) => now - f.born < 6200)

    for (const f of fieldsRef.current) {
      const t = (now - f.born) / 1000 // saniye

      // faz 1: yayılım (0-0.45s)
      const grow = Math.min(1, t / 0.45)
      const eased = 1 - Math.pow(1 - grow, 3)

      // kamera sarsıntısı (ilk 0.35s)
      let sx = 0
      let sy = 0
      if (t < 0.35) {
        const k = (1 - t / 0.35) * 7
        sx = rand(-k, k)
        sy = rand(-k, k)
      }
      ctx.save()
      ctx.translate(sx, sy)

      // arkadaki kızıl parıltı — camın ardında bir şey var
      const glowR = f.maxLen * 0.55 * eased
      const behind = Math.min(1, Math.max(0, (t - 0.4) / 0.8))
      const fadeOut = t > 4.6 ? Math.max(0, 1 - (t - 4.6) / 1.2) : 1
      const g = ctx.createRadialGradient(f.ix, f.iy, 0, f.ix, f.iy, glowR)
      g.addColorStop(0, `rgba(140, 10, 18, ${0.34 * behind * fadeOut})`)
      g.addColorStop(0.55, `rgba(90, 8, 14, ${0.2 * behind * fadeOut})`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)

      // darbe flaşı (ilk 0.13s)
      if (t < 0.13) {
        const fl = 1 - t / 0.13
        const fg = ctx.createRadialGradient(f.ix, f.iy, 0, f.ix, f.iy, 160)
        fg.addColorStop(0, `rgba(255,255,255,${0.75 * fl})`)
        fg.addColorStop(0.4, `rgba(200,215,245,${0.3 * fl})`)
        fg.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = fg
        ctx.fillRect(0, 0, w, h)
      }

      // cam parçaları
      for (const s of f.shards) {
        const glintPulse = 0.5 + 0.5 * Math.sin(now / 300 + s.glint * TAU)
        ctx.beginPath()
        ctx.moveTo(s.poly[0].x, s.poly[0].y)
        for (let i = 1; i < s.poly.length; i++) ctx.lineTo(s.poly[i].x, s.poly[i].y)
        ctx.closePath()
        ctx.fillStyle = `rgba(185, 205, 235, ${s.alpha * eased * fadeOut})`
        ctx.fill()
        // ışıltılı parça
        if (s.glint > 0.72) {
          ctx.fillStyle = `rgba(240, 248, 255, ${0.09 * glintPulse * eased * fadeOut})`
          ctx.fill()
        }
      }

      // halkalar
      const ringProg = Math.min(1, Math.max(0, (t - 0.08) / 0.3))
      for (const r of f.rings) {
        ctx.strokeStyle = 'rgba(5,5,12,0.5)'
        ctx.lineWidth = r.width * 2
        ctx.beginPath()
        const upto = r.pts.length * ringProg
        for (let i = 0; i < upto; i++) {
          const p = r.pts[i]
          if (i === 0) {
            ctx.moveTo(p.x, p.y)
          } else {
            ctx.lineTo(p.x, p.y)
          }
        }
        ctx.stroke()
        ctx.strokeStyle = 'rgba(225, 232, 250, 0.7)'
        ctx.lineWidth = r.width
        ctx.stroke()
      }

      // çatlaklar
      for (const line of f.lines) {
        drawLinePartial(ctx, line, eased, fadeOut)
      }

      // gezinen ışıltılar
      if (t > 0.5 && t < 4.2) {
        for (let gi = 0; gi < 5; gi++) {
          const line = f.lines[(gi * 2 + 1) % f.lines.length]
          if (!line || line.len < 40) continue
          const p = ((now / 1400 + gi * 0.37) % 1)
          const dd = p * line.len
          const idx = line.pts.findIndex((pt) => pt.d >= dd)
          if (idx > 0) {
            const pt = line.pts[idx]
            ctx.shadowColor = 'rgba(255,255,255,0.9)'
            ctx.shadowBlur = 6
            ctx.fillStyle = `rgba(255,255,255,${0.65 * fadeOut})`
            ctx.beginPath()
            ctx.arc(pt.x, pt.y, 1.4, 0, TAU)
            ctx.fill()
            ctx.shadowBlur = 0
          }
        }
      }

      // fısıltı yazısı
      if (t > 1.1) {
        const wa = Math.min(1, (t - 1.1) / 0.9) * fadeOut
        ctx.font = '600 15px Georgia, serif'
        ctx.textAlign = 'center'
        ctx.shadowColor = 'rgba(180, 20, 30, 0.9)'
        ctx.shadowBlur = 14
        ctx.fillStyle = `rgba(210, 40, 50, ${wa * 0.9})`
        const wob = t < 2 ? Math.sin(t * 30) * 1.5 * (1 - (t - 1.1)) : 0
        ctx.fillText('K A Ç A M A Z S I N . . .', f.ix + wob, Math.min(f.iy + 34, h - 30))
        ctx.shadowBlur = 0
      }

      ctx.restore()
    }

    if (fieldsRef.current.length > 0) {
      rafRef.current = requestAnimationFrame(loop)
    } else {
      runningRef.current = false
      ctx.clearRect(0, 0, w, h)
    }
  }

  const crackAt = (x: number, y: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
      // DPR uyumu
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      const ctx = canvas.getContext('2d')
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)

      fieldsRef.current.push(generateField(x, y))
      const now = performance.now()
      fieldsRef.current[fieldsRef.current.length - 1].born = now

      // ses — art arda tetiklemede kısalt
      if (now - audioPlayedRef.current > 400) {
        playCrack()
        audioPlayedRef.current = now
      }

      if (!runningRef.current) {
        runningRef.current = true
        rafRef.current = requestAnimationFrame(loop)
      }
  }

  useImperativeHandle(ref, () => ({ crackAt }))

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current)
      runningRef.current = false
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[80] h-full w-full"
      aria-hidden="true"
    />
  )
})

export default CrackOverlay
