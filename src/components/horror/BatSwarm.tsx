'use client'

import { useEffect, useRef } from 'react'

/**
 * Profesyonel Yarasa Sürüsü
 * - Gerçekçi kanat anatomisi (zar kanat, dirsek, scallop kenarlar)
 * - 3 derinlik katmanı (uzak / orta / yakın) farklı boyut, hız, opaklık
 * - Sürü davranışı: gezinme hedefleri, savrulma, dönüşte yatma (banking)
 * - İmleçten kaçma tepkisi + rastgele "sülüş" dalışları
 * - Parlayan gözler, DPR desteği, reduced-motion desteği
 */

type Layer = 'far' | 'mid' | 'near'

interface Bat {
  x: number
  y: number
  vx: number
  vy: number
  size: number // yarım kanat açıklığı (px)
  layer: Layer
  alpha: number
  phase: number // kanat fazı
  flapSpeed: number
  dir: 1 | -1
  bank: number
  targetX: number
  targetY: number
  retargetIn: number
  bobPhase: number
  swoop: number // 0 = yok, >0 süre sayacı
  eyeGlow: number
}

interface Pointer {
  x: number
  y: number
  active: boolean
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)

function spawnBat(w: number, h: number, layer: Layer): Bat {
  const conf = {
    far: { size: [5, 9], alpha: [0.22, 0.4], speed: [18, 34] },
    mid: { size: [9, 16], alpha: [0.42, 0.62], speed: [30, 55] },
    near: { size: [16, 28], alpha: [0.68, 0.92], speed: [48, 88] },
  }[layer]

  const size = rand(conf.size[0], conf.size[1])
  const speed = rand(conf.speed[0], conf.speed[1])
  const x = rand(0, w)
  const y = rand(h * 0.05, h * 0.72)
  const ang = rand(0, Math.PI * 2)

  return {
    x,
    y,
    vx: Math.cos(ang) * speed,
    vy: Math.sin(ang) * speed * 0.6,
    size,
    layer,
    alpha: rand(conf.alpha[0], conf.alpha[1]),
    phase: rand(0, Math.PI * 2),
    flapSpeed: rand(7.5, 11) + (28 / size) * 1.4, // küçük yarasalar hızlı çırpar
    dir: Math.random() > 0.5 ? 1 : -1,
    bank: 0,
    targetX: rand(w * 0.1, w * 0.9),
    targetY: rand(h * 0.08, h * 0.6),
    retargetIn: rand(1.2, 4),
    bobPhase: rand(0, Math.PI * 2),
    swoop: 0,
    eyeGlow: rand(0.5, 1),
  }
}

/** Tek kanat çizimi — zar zarifliği için quadratic eğriler + scallop alt kenar */
function drawWing(
  ctx: CanvasRenderingContext2D,
  side: 1 | -1,
  flap: number,
  s: number,
  fill: CanvasGradient
) {
  const lift = flap * 0.62 // kanat ucu dikey hareketi
  const shoulderX = side * s * 0.1
  const tipX = side * s * 0.95
  const tipY = -lift * s * 0.95 - s * 0.08
  const elbowX = side * s * 0.5
  const elbowY = tipY * 0.55 - s * 0.12

  ctx.beginPath()
  ctx.moveTo(shoulderX, -s * 0.04)
  // üst (öndeki) kenar: omuz → dirsek → uç
  ctx.quadraticCurveTo(elbowX, elbowY - s * 0.3, tipX, tipY)
  // alt zar kenarı: uçtan geriye iki scallop
  ctx.quadraticCurveTo(
    side * s * 0.78,
    tipY * 0.4 + s * 0.16,
    side * s * 0.58,
    s * 0.3 + lift * s * 0.12
  )
  ctx.quadraticCurveTo(
    side * s * 0.4,
    s * 0.08 + lift * s * 0.06,
    side * s * 0.22,
    s * 0.28 + lift * s * 0.1
  )
  ctx.quadraticCurveTo(side * s * 0.1, s * 0.06, shoulderX, -s * 0.04)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
}

function drawBat(ctx: CanvasRenderingContext2D, b: Bat, time: number) {
  const flap = Math.sin(b.phase)
  const s = b.size

  ctx.save()
  ctx.translate(b.x, b.y + Math.sin(b.bobPhase) * s * 0.12)
  ctx.rotate(b.bank)
  ctx.scale(b.dir, 1)
  ctx.globalAlpha = b.alpha

  // gövde gradyanı — üstte hafif ay ışığı kenarı
  const grad = ctx.createLinearGradient(0, -s, 0, s * 0.5)
  grad.addColorStop(0, '#2a2a36')
  grad.addColorStop(0.45, '#14141c')
  grad.addColorStop(1, '#050508')

  // kanatlar
  drawWing(ctx, -1, flap, s, grad)
  drawWing(ctx, 1, flap, s, grad)

  // gövde
  ctx.beginPath()
  ctx.ellipse(0, 0, s * 0.16, s * 0.3, 0, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()

  // kulaklar
  ctx.beginPath()
  ctx.moveTo(-s * 0.13, -s * 0.22)
  ctx.lineTo(-s * 0.2, -s * 0.48)
  ctx.lineTo(-s * 0.02, -s * 0.3)
  ctx.lineTo(s * 0.02, -s * 0.3)
  ctx.lineTo(s * 0.2, -s * 0.48)
  ctx.lineTo(s * 0.13, -s * 0.22)
  ctx.closePath()
  ctx.fill()

  // gözler — kızıl parıltı
  const glow = 0.55 + 0.45 * Math.sin(time * 2.1 + b.bobPhase)
  const eyeR = Math.max(0.7, s * 0.045)
  ctx.shadowColor = `rgba(255, 60, 40, ${0.9 * b.eyeGlow})`
  ctx.shadowBlur = s * 0.55
  ctx.fillStyle = `rgba(255, ${90 + glow * 60}, 50, ${0.85 + glow * 0.15})`
  ctx.beginPath()
  ctx.arc(-s * 0.055, -s * 0.12, eyeR, 0, Math.PI * 2)
  ctx.arc(s * 0.055, -s * 0.12, eyeR, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0

  ctx.restore()
}

export default function BatSwarm({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let w = 0
    let h = 0
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let raf = 0
    let last = performance.now()
    let running = true
    let swoopCooldown = rand(4, 8)

    const bats: Bat[] = []
    const pointer: Pointer = { x: -9999, y: -9999, active: false }

    const populate = () => {
      bats.length = 0
      const area = w * h
      const density = Math.min(26, Math.max(10, Math.round(area / 55000)))
      // katman dağılımı: %40 uzak, %35 orta, %25 yakın
      for (let i = 0; i < density; i++) {
        const roll = Math.random()
        bats.push(spawnBat(w, h, roll < 0.4 ? 'far' : roll < 0.75 ? 'mid' : 'near'))
      }
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      w = rect.width
      h = rect.height
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      populate()
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
      pointer.active = true
    }
    const onLeave = () => {
      pointer.active = false
      pointer.x = -9999
      pointer.y = -9999
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)

    const update = (dt: number, time: number) => {
      // rastgele dalış tetikleyicisi
      swoopCooldown -= dt
      if (swoopCooldown <= 0) {
        swoopCooldown = rand(6, 12)
        const near = bats.filter((b) => b.layer !== 'far')
        if (near.length) {
          const b = near[Math.floor(Math.random() * near.length)]
          b.swoop = 2.2
          b.vx = (Math.random() > 0.5 ? 1 : -1) * rand(160, 240)
          b.vy = rand(-40, 60)
        }
      }

      for (const b of bats) {
        b.phase += b.flapSpeed * dt * (b.swoop > 0 ? 1.8 : 1)
        b.bobPhase += dt * 2.4

        if (b.swoop > 0) {
          // dalış: düz hızlı uçuş, ekrandan çıkınca karşıdan tekrar gir
          b.swoop -= dt
          b.x += b.vx * dt
          b.y += b.vy * dt
          b.dir = b.vx >= 0 ? 1 : -1
          b.bank = Math.max(-0.35, Math.min(0.35, b.vy * 0.002))
          if (b.x < -60) { b.x = w + 50; b.y = rand(h * 0.1, h * 0.5) }
          if (b.x > w + 60) { b.x = -50; b.y = rand(h * 0.1, h * 0.5) }
          if (b.y < -60) b.y = h + 50
          if (b.y > h + 60) b.y = -50
          continue
        }

        // gezinme hedefi
        b.retargetIn -= dt
        if (b.retargetIn <= 0) {
          b.retargetIn = rand(1.2, 3.8)
          b.targetX = rand(w * 0.05, w * 0.95)
          b.targetY = rand(h * 0.06, h * 0.62)
        }

        // hedefe yönelme (steering)
        const speedConf = { far: 34, mid: 58, near: 92 }[b.layer]
        const dx = b.targetX - b.x
        const dy = b.targetY - b.y
        const dist = Math.hypot(dx, dy) || 1
        const desiredVx = (dx / dist) * speedConf
        const desiredVy = (dy / dist) * speedConf * 0.55
        const steer = 1.6 * dt
        b.vx += (desiredVx - b.vx) * steer
        b.vy += (desiredVy - b.vy) * steer

        // dikey salınım
        b.vy += Math.sin(time * 1.7 + b.bobPhase * 3) * 6 * dt * 10

        // imleçten kaçma
        if (pointer.active) {
          const pdx = b.x - pointer.x
          const pdy = b.y - pointer.y
          const pdist = Math.hypot(pdx, pdy)
          const scareR = 130
          if (pdist < scareR && pdist > 0.1) {
            const force = ((scareR - pdist) / scareR) * 320 * dt
            b.vx += (pdx / pdist) * force
            b.vy += (pdy / pdist) * force
          }
        }

        // sınırlar — yumuşak itme
        if (b.x < -40) { b.vx += 60 * dt * 10 }
        if (b.x > w + 40) { b.vx -= 60 * dt * 10 }
        if (b.y < -30) { b.vy += 40 * dt * 10 }
        if (b.y > h * 0.85) { b.vy -= 40 * dt * 10 }

        // yön ve yatma
        const speed = Math.hypot(b.vx, b.vy)
        if (speed > 4 && Math.abs(b.vx) > 3) {
          const wantDir: 1 | -1 = b.vx >= 0 ? 1 : -1
          if (wantDir !== b.dir) {
            // yön değişiminde titremesin — yavaş çevir
            if (Math.abs(b.vx) > speedConf * 0.25) b.dir = wantDir
          }
        }
        const targetBank = Math.max(-0.45, Math.min(0.45, b.vy * 0.006))
        b.bank += (targetBank - b.bank) * Math.min(1, dt * 5)

        b.x += b.vx * dt
        b.y += b.vy * dt
      }
    }

    const frame = (now: number) => {
      if (!running) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const time = now / 1000

      update(dt, time)

      ctx.clearRect(0, 0, w, h)
      // uzaktan yakına çiz (derinlik hissi)
      const order: Layer[] = ['far', 'mid', 'near']
      for (const layer of order) {
        for (const b of bats) {
          if (b.layer === layer) drawBat(ctx, b, time)
        }
      }

      raf = requestAnimationFrame(frame)
    }

    if (reduced) {
      // hareket azaltılmış: tek kare statik sürü
      for (const b of bats) drawBat(ctx, b, 0)
    } else {
      raf = requestAnimationFrame(frame)
    }

    const onVis = () => {
      if (document.hidden) {
        running = false
        cancelAnimationFrame(raf)
      } else if (!reduced) {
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
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVis)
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
