'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useSiteSettings } from '@/components/site/SiteSettingsProvider'
import { DEFAULT_SETTINGS } from '@/lib/site-settings'
import { playCackle, preloadCackle, primeAudio } from '@/lib/sound'

/**
 * Uçuşan Cadı — zaman zaman ekranı süpürgesiyle geçen cadı silüeti.
 * Her uçuş TEK yönlü düz bir geçiştir; turlar sırayla döner:
 * soldan sağa → sağdan sola → çapraz (4 köşegenden rastgele biri).
 * Bir turda asla hem yukarı hem aşağı çıkma yok — yol tek parça düz hat,
 * sürat sabittir (Catmull-Rom + lineer offset altyapısı aynen korunur).
 * Süpürgesinin ardından dalgalanarak onunla süzülen KAN DAMLAYAN fontlu bir
 * slogan taşır; burnu ekran kenarını keser kesmez yankılı kahkahayı koyverir.
 * Yol Catmull-Rom eğrisiyle yoğun örneklenip sabit süratte taranır — cadı
 * ekran ortasında asla duraksamaz.
 * GERÇEKÇİ POZ & HAREKET: cadı süpürgesine yana yaslanmış biner — dizler önde
 * bükülü, çizmeler eteğin altına geriye çekilmiş, gövde rüzgâra karşı öne
 * eğik; sap ucu ele yakın biter. Pelerin, saç, etek, şapka ucu ve salkım
 * kendi eksenlerinde ayrı periyotlarla esner; balans + yalpalama iki farklı
 * katmanda üst üste binerek mekanik olmayan bir süzülüş verir.
 * - fx.witch ayarı ile panelden kapatılabilir (varsayılan: açık)
 * - prefers-reduced-motion'da hiç görünmez
 * - pointer-events-none: tıklamaları engellemez; CrackOverlay/modalların altında kalır
 */

/** Gezinme noktası — vw/vh cinsinden */
type Pt = { x: number; y: number }

interface Flight {
  id: number
  mirrored: boolean // sola doğru mu uçuyor (silüet aynalanır)
  samples: Pt[] // Catmull-Rom ile yoğunlaştırılmış yol — sabit süratte taranır
  rots: number[] // her örnek noktasındaki uçuş başlığı (samples ile aynı uzunlukta)
  offsets: number[] // keyframe offset'leri — yay uzunluğuyla orantılı (sabit sürat)
  durMs: number
  entryMs: number // burnun ekranın içine ilk girdiği an — kahkaha zamanı
  scale: number
  slogan: string
  sloganStyle: CSSProperties
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** Ara noktalardan Catmull-Rom eğrisi örnekler — segment başına perSeg örnek.
 *  Komşu kontrol noktaları uçlarda kenarlanır; sonuç pürüzsüz bir gezinme eğrisi. */
function catmullRom(pts: Pt[], perSeg: number): Pt[] {
  const out: Pt[] = []
  const n = pts.length
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(n - 1, i + 2)]
    for (let s = 0; s < perSeg; s++) {
      const t = s / perSeg
      const t2 = t * t
      const t3 = t2 * t
      out.push({
        x:
          0.5 *
          (2 * p1.x +
            (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y:
          0.5 *
          (2 * p1.y +
            (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      })
    }
  }
  out.push({ ...pts[n - 1] })
  return out
}

/** Sitenin ruhuna uygun slogan havuzu — her uçuşta rastgele biri seçilir */
const SLOGANS = [
  'Korkularınla yüzleş…',
  'Saklanacak yer yok…',
  'Alkarısı izliyor…',
  'Gülme… o duyar!',
  'Bu gece senin sıran…',
  'Kapı arkanda kapandı…',
  'Aynaya bakma…',
  'Lanet bu gece uyanıyor…',
  'Kaçış diye bir şey yok…',
  'Fısıltılar seni çağırıyor…',
]

/** Tur düzeni — her uçuş tek yönlü düz geçiştir, turlar bu sırayla döner */
const TOURS = ['ltr', 'rtl', 'cross'] as const
type TourMode = (typeof TOURS)[number]

/**
 * Uçuşu planlar: verilen tur moduna göre TEK parça düz bir hat üretir
 * (yatay soldan sağa / sağdan sola ya da 4 köşegenden biri), yol boyunca
 * başlığı ve ekran içine ilk giriş anını hesaplar.
 */
function planFlight(mode: TourMode): Flight {
  const W = window.innerWidth
  const H = window.innerHeight
  const id = Date.now() + Math.random()

  // ---- TEK YÖNLÜ ROTA — bir turda asla hem yukarı hem aşağı çıkma yok ----
  // Yatay turlarda y sabittir (düz hat); çapraz turlar 4 köşegenden rastgele
  // biridir ve başlangıçtan bitişe kadar tek parça düz gider.
  let pts: Pt[]
  let mirrored: boolean
  if (mode === 'ltr') {
    mirrored = false
    const y = rand(14, 58)
    pts = [
      { x: rand(-30, -14), y },
      { x: rand(106, 126), y },
    ]
  } else if (mode === 'rtl') {
    mirrored = true
    const y = rand(14, 58)
    pts = [
      { x: rand(106, 126), y },
      { x: rand(-30, -14), y },
    ]
  } else {
    // çapraz — 4 köşegenden rastgele biri: sol-üst→sağ-alt, sol-alt→sağ-üst,
    // sağ-üst→sol-alt, sağ-alt→sol-üst; hepsi düz hat
    const diag = Math.floor(Math.random() * 4)
    mirrored = diag === 2 || diag === 3 // sağdan sola köşegenler
    const sx = mirrored ? rand(106, 126) : rand(-30, -14)
    const ex = mirrored ? rand(-30, -14) : rand(106, 126)
    const startTop = diag === 0 || diag === 2
    const sy = startTop ? rand(-16, -4) : rand(66, 82)
    const ey = startTop ? rand(66, 82) : rand(-16, -4)
    pts = [
      { x: sx, y: sy },
      { x: ex, y: ey },
    ]
  }

  const toPx = (p: Pt) => ({ x: (p.x / 100) * W, y: (p.y / 100) * H })

  // ---- YUMUŞAK EĞRİ + SABİT SÜRAT — duraksamanın panzehiri ----------------
  // Az sayıda anahtar kareyi ease-in-out ile gezdirmek, cadıyı HER ara
  // noktada durdurur (segment aralarında hız sıfıra düşer → ekran ortasında
  // duraksama hissi). Bunun yerine gezinme noktalarını Catmull-Rom eğrisiyle
  // ~50 noktaya örnekleyip yol boyunca LINEER akıtıyoruz; keyframe aralıkları
  // yay uzunluğuyla oranlandığı için sürat baştan sona sabittir.
  const dense = catmullRom(pts, 12)
  const dpx = dense.map(toPx)

  // yay uzunlukları → keyframe offset'leri (eşit mesafe = eşit süre)
  const cum: number[] = [0]
  for (let i = 1; i < dpx.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(dpx[i].x - dpx[i - 1].x, dpx[i].y - dpx[i - 1].y))
  }
  const total = cum[cum.length - 1]
  const offsets = cum.map((c) => c / total)
  offsets[0] = 0
  offsets[offsets.length - 1] = 1

  // başlık — yoğun eğri üzerinde teğet açıları; silüet ~14° burun-yukarı çizildi
  // (stick iç açısı ≈ -22°, gövde duruşu dengeler). base, yatay uçuşta ≈12°'lik
  // doğal hafif tırmanma bırakır; çapraz turlarda burun yolun eğimini izler.
  // (açı sarmalı korunur)
  const base = mirrored ? 178 : 2
  let prev = 0
  const rots = dpx.map((_, i) => {
    const a = dpx[Math.max(0, i - 1)]
    const b = dpx[Math.min(dpx.length - 1, i + 1)]
    let r = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + base
    while (r - prev > 180) r -= 360
    while (r - prev < -180) r += 360
    prev = r
    return r
  })

  // ekran içine ilk giriş mesafesi (kahkaha zamanlaması) — yoğun örnek üzerinden
  const witchR = (clamp(W * 0.118, 96, 184) * 0.75) / 2 + 26
  const inside = (p: { x: number; y: number }) =>
    p.x > -witchR && p.x < W + witchR && p.y > -witchR && p.y < H + witchR
  let entryDist = total * 0.2
  for (let i = 0; i < dpx.length; i++) {
    if (inside(dpx[i])) {
      entryDist = cum[i]
      break
    }
  }

  // sürat: eski düz uçuş hızı civarı (≈16-22 vw/s) — süre eğri uzunluğundan türetilir
  const durMs = clamp(total / (W * rand(0.00016, 0.00022)), 7500, 15000)
  const entryMs = durMs * (entryDist / total)

  // slogan çapası — net uçuş yönünün tersine akar; dik yollarımda altında/üstünde
  const netDx = pts[1].x - pts[0].x
  const netDy = pts[1].y - pts[0].y
  const sloganStyle: CSSProperties =
    Math.abs(netDx) >= 30
      ? netDx > 0
        ? { top: '50%', right: '86%', transform: 'translateY(-50%) rotate(-3deg)', transformOrigin: 'right center' }
        : { top: '50%', left: '86%', transform: 'translateY(-50%) rotate(3deg)', transformOrigin: 'left center' }
      : netDy < 0
        ? { top: '106%', left: '50%', transform: 'translate(-50%, 0) rotate(-2deg)', transformOrigin: 'center top' }
        : { top: 'auto', bottom: '106%', left: '50%', transform: 'translate(-50%, 0) rotate(2deg)', transformOrigin: 'center bottom' }

  return {
    id,
    mirrored,
    samples: dense,
    rots,
    offsets,
    durMs,
    entryMs,
    scale: rand(0.75, 1.1),
    slogan: SLOGANS[Math.floor(Math.random() * SLOGANS.length)],
    sloganStyle,
  }
}

export default function WitchFly() {
  const { settings } = useSiteSettings()
  const enabled = settings.fx?.witch ?? DEFAULT_SETTINGS.fx.witch
  const [flight, setFlight] = useState<Flight | null>(null)
  const pathRef = useRef<HTMLDivElement | null>(null)
  const witchRef = useRef<HTMLDivElement | null>(null)
  const animsRef = useRef<Animation[]>([])
  const tourRef = useRef(0) // tur sayacı: ltr → rtl → cross döngüsü

  useEffect(() => {
    if (!enabled) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // bazı ziyaretçiler hiç dokunmadan izliyor — ilk dokunuşta ses motorunu uyandır,
    // yoksa kahkaha tarayıcı otomatik oynatma kuralına takılır
    const prime = () => primeAudio()
    window.addEventListener('pointerdown', prime, { once: true, passive: true })
    window.addEventListener('keydown', prime, { once: true, passive: true })
    window.addEventListener('touchstart', prime, { once: true, passive: true })

    let alive = true
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const later = (ms: number, fn: () => void) => {
      const t = setTimeout(() => {
        timers.delete(t)
        if (alive) fn()
      }, ms)
      timers.add(t)
    }

    const fly = () => {
      const mode = TOURS[tourRef.current++ % TOURS.length]
      const f = planFlight(mode)
      setFlight(f)
      // kahkaha: burnun ekran kenarını kestiği anda — yol örneklenerek hesaplandı
      later(f.entryMs, () => playCackle())
      // uçuş bitince kaldır; sonraki geçiş için soluklan
      later(f.durMs + 400, () => {
        animsRef.current.forEach((a) => a.cancel())
        animsRef.current = []
        setFlight((cur) => (cur?.id === f.id ? null : cur))
      })
      later(f.durMs + 400 + rand(45000, 110000), fly)
    }

    // ilk uçuş: açılıştan kısa bir süre sonra — ziyaretçi efektin varlığını hissetsin
    later(rand(7000, 13000), fly)

    // kahkaha kaydını arka planda indir; ilk uçuşta ses gecikmesiz çalsın
    preloadCackle()

    // geliştirme ortamı test kancası — uçuşları elle tetikleyip tur düzenini
    // doğrulamak için (üretim derlemesinde yok); bekleyen zamanlayıcıları da
    // temizler, böylece üst üste tetiklemeler birbirini bozmaz
    if (process.env.NODE_ENV !== 'production') {
      ;(window as unknown as { __witchFlyNow?: () => void }).__witchFlyNow = () => {
        timers.forEach(clearTimeout)
        timers.clear()
        animsRef.current.forEach((a) => a.cancel())
        animsRef.current = []
        fly()
      }
    }

    return () => {
      alive = false
      timers.forEach(clearTimeout)
      timers.clear()
      animsRef.current.forEach((a) => a.cancel())
      animsRef.current = []
      window.removeEventListener('pointerdown', prime)
      window.removeEventListener('keydown', prime)
      window.removeEventListener('touchstart', prime)
    }
  }, [enabled])

  // uçuş DOM'a girdiğinde geziyi (yol + başlık) Web Animations API ile başlat
  useEffect(() => {
    if (!flight) return
    const box = pathRef.current
    const witch = witchRef.current
    if (!box || !witch) return
    const ease = { duration: flight.durMs, fill: 'forwards' as FillMode }
    // SABİT SÜRAT: offset'ler yay uzunluğuyla orantılı, easing linear —
    // ara noktalarda hız sıfıra düşmez, cadı ekranı duraksamadan süpürür
    const pathKf = flight.samples.map((p, i) => ({
      transform: `translate3d(${p.x}vw, ${p.y}vh, 0)`,
      offset: flight.offsets[i],
      easing: 'linear',
    }))
    const rotKf = flight.rots.map((r, i) => ({
      transform: `rotate(${r}deg)`,
      offset: flight.offsets[i],
      easing: 'linear',
    }))
    animsRef.current = [box.animate(pathKf, ease), witch.animate(rotKf, ease)]
  }, [flight])

  if (!enabled) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-[46] overflow-hidden" aria-hidden="true">
      {flight && (
        <div
          key={flight.id}
          ref={pathRef}
          data-witch-path
          className="absolute left-0 top-0 will-change-transform"
          style={{ transform: `translate3d(${flight.samples[0].x}vw, ${flight.samples[0].y}vh, 0)` }}
        >
          {/* aktör — slogan da ona bağlı: cadı nereye süzülürse yazı da oraya akar */}
          <div className="relative inline-block">
            {/* hayalet slogan — süpürgenin ardından dalgalanarak cadıyla birlikte akar;
                hep yatay tutulur, harfleri belirir, uçuşun sonunda bulut gibi dağılır */}
            <div
              className="witch-slogan will-change-[opacity,filter]"
              style={{
                ...flight.sloganStyle,
                animation: `witchSloganLife ${flight.durMs / 1000}s ease-in-out forwards`,
              }}
            >
              {[...flight.slogan].map((ch, i) => (
                <span
                  key={i}
                  style={{ animationDelay: `${0.15 + i * 0.045}s, ${-i * 0.09}s` }}
                >
                  {ch === ' ' ? '\u00A0' : ch}
                </span>
              ))}
            </div>
            {/* başlık — cadı yolun eğimine göre yatar/dalış yapar */}
            <div
              ref={witchRef}
              className="will-change-transform"
              style={{ transform: `rotate(${flight.rots[0]}deg)` }}
            >
              <div style={flight.mirrored ? { transform: 'scaleX(-1)' } : undefined}>
                {/* ölçek, balans ve yalpalama ayrı sarmalayıcılarda — animation
                    inline transform'u ezmesin; iki farklı periyot üst üste binince
                    süzülüş mekanikleşmekten kurtulur, faz her uçuşta rastgele */}
                <div
                  style={{ transform: `scale(${flight.scale})`, transformOrigin: 'center' }}
                >
                  <div
                    style={{
                      animation: `witchBob 3.6s ease-in-out ${-rand(0, 3.6).toFixed(2)}s infinite`,
                    }}
                  >
                    <div
                      style={{
                        animation: `witchSway 4.8s ease-in-out ${-rand(0, 4.8).toFixed(2)}s infinite`,
                      }}
                    >
                      <WitchSvg />
                      {/* kor izi — salkımın ardından sönen kıvılcımlar */}
                      <span className="witch-spark" style={{ left: '-3%', top: '66%' }} />
                      <span className="witch-spark" style={{ left: '-12%', top: '78%', animationDelay: '.55s' }} />
                      <span className="witch-spark" style={{ left: '-8%', top: '55%', animationDelay: '1.05s' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Süpürgesinde sağa doğru uçan cadı — gerçekçi biniş pozu:
 * gövde rüzgâra karşı öne yaslanmış, dizler önde bükülü, çizmeler eteğin
 * altına geriye çekilmiş (yana biniş — ata biner gibi bacak açılması yok);
 * ön kol sap ucuna yakın kavramış, arka kol kahkahada pençe gibi kalkık.
 * Süpürge: kavrama yerinde kalınlaşan konik sap, sicim sarımı, saçaklı
 * iki katlı dolgun salkım. Pelerin/saç/etek/salkım/şapka ucu ayrı gruplar
 * halinde rüzgârda esner (bkz. globals.css .witch-* flutter sınıfları).
 * Ay ışığı konturlu; küçük boyutta da okunacak kadar net hatlı.
 */
function WitchSvg() {
  return (
    <svg
      viewBox="0 -4 210 168"
      className="h-auto w-[clamp(96px,11.8vw,184px)] drop-shadow-[0_0_18px_rgba(255,122,60,0.18)]"
      fill="none"
    >
      <g
        fill="#0a0507"
        stroke="rgba(232,224,212,0.38)"
        strokeWidth="1.35"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* ===== PELERİN — omuzdan geriye ipli iki kat; her kat ayrı esner ===== */}
        <g className="witch-flap" style={{ animationDelay: '-1.1s' }}>
          <path d="M150,56 Q132,42 112,35 Q97,30 84,32 Q95,37 90,41 Q103,41 100,46 Q112,45 110,50 Q121,50 120,55 Q130,55 132,59 Q142,59 150,56 Z" />
        </g>
        <g className="witch-flap">
          <path d="M152,60 Q130,48 106,44 Q86,41 70,46 Q83,50 77,54 Q93,54 89,59 Q103,58 100,64 Q113,63 112,69 Q125,68 126,73 Q138,71 142,66 Q148,62 152,60 Z" />
          <path d="M146,58 Q126,50 106,49 M148,62 Q128,58 110,58" strokeWidth="0.9" fill="none" opacity="0.6" />
        </g>
        {/* ===== ARKA KOL — kahkaha için kalkmış, pençe parmaklar ===== */}
        <path d="M148,60 Q138,52 132,44 Q128,36 120,33 Q118,27 125,28 Q129,32 130,38 Q134,46 142,54 Q146,58 151,63 Z" />
        <path d="M120,33 L112,27 M121,36 L111,34 M123,39 L114,40" strokeWidth="1.5" />
        {/* ===== SAÇ — şapkanın altından geriye savrulan tutamlar ===== */}
        <g className="witch-hair">
          <path d="M157,40 Q144,30 128,28 Q136,33 130,36 Q140,36 136,41 Q145,41 143,46 Q150,46 149,50 Q155,48 157,44 Z" />
          <path d="M155,42 Q142,39 131,42 M153,46 Q144,46 137,50" strokeWidth="0.9" fill="none" opacity="0.7" />
        </g>
        {/* ===== SÜPÜRGE — gövdenin altından geçer ===== */}
        <g className="witch-bristles">
          {/* ana salkım — sapadan geriye sivrilen, saçaklı uçlu dolgun tutam */}
          <path d="M56,122 C40,112 24,107 6,108 Q14,114 10,117 Q20,117 12,124 Q22,125 14,130 Q24,131 16,138 Q26,139 20,146 Q30,147 26,154 Q34,153 36,158 Q46,150 52,140 Q57,131 56,122 Z" />
          {/* alt katman — ince sarkan tutamlar */}
          <path d="M50,136 Q38,146 30,158 Q38,152 36,161 Q45,152 44,143 Q47,139 50,136 Z" />
          {/* tutam ayrım çizgileri */}
          <path d="M52,126 Q34,119 14,114 M50,132 Q32,128 10,125 M48,138 Q34,140 20,148" strokeWidth="1" fill="none" opacity="0.75" />
        </g>
        {/* sap — kavrama yerinde kalınlaşan, uca sivren konik hat */}
        <path d="M30,135.8 L60,123 L120,97.7 L150,84.7 L170,76.5 L185,70.3 L204,64.4 L204,67.6 L185,77.5 L170,83.7 L150,91.9 L120,103.7 L60,128.2 L30,140.2 Z" />
        {/* sicim sarımı — salkımı sap uçuna bağlayan iki bant */}
        <path d="M52,120.5 L44,141.5 L48.5,142.5 L56.5,121.5 Z" />
        <path d="M45,118.5 L37,139.5 L41.5,140.5 L49.5,119.5 Z" />
        {/* ===== BACAKLAR — yana biniş: dizler önde bükülü, çizmeler geriye ===== */}
        {/* arka bacak — kontur + dolgu çift geçişli kalın çizgi */}
        <path d="M120,97 Q135,101 141,107 Q139,115 126,119" strokeWidth="9.5" fill="none" />
        <path d="M120,97 Q135,101 141,107 Q139,115 126,119" strokeWidth="6" fill="none" stroke="#0a0507" />
        <path d="M127,116 Q127,121 121,122 L106,123 Q100,124 96,127 L98,130 Q110,130 121,127 Q129,124 131,119 Z" />
        {/* ön bacak — diz önde, baldır geriye katlanmış */}
        <path d="M129,91 Q146,93 152,101 Q150,110 137,113" strokeWidth="9.5" fill="none" />
        <path d="M129,91 Q146,93 152,101 Q150,110 137,113" strokeWidth="6" fill="none" stroke="#0a0507" />
        <path d="M138,110 Q139,116 132,117 L114,118 Q107,119 103,122.5 L105,125.5 Q117,125 128,122 Q138,118 141,113 Z" />
        {/* ===== ETEK — kalçada toplanan kumaş, ucu rüzgârda geriye ===== */}
        <g className="witch-skirt">
          <path d="M126,76 Q116,78 102,80 Q88,82 94,88 Q104,88 100,94 Q112,94 109,100 Q122,100 122,95 Q132,98 138,95 Q143,86 139,80 Q134,74 126,76 Z" />
          <path d="M124,80 Q112,84 102,90" strokeWidth="0.9" fill="none" opacity="0.6" />
        </g>
        {/* ===== GÖVDE — rüzgâra karşı öne yaslanmış ===== */}
        <path d="M123,94 Q121,82 129,72 Q136,62 146,57 Q155,54 160,60 Q164,66 158,72 Q148,80 140,90 Q136,96 133,97 Q127,98 123,94 Z" />
        {/* ===== ÖN KOL — süpürgeyi sap ucuna yakın kavramış ===== */}
        <path d="M150,60 Q160,65 166,72 L174,75 L172,81 L162,78 Q154,74 147,67 Z" />
        <circle cx="175" cy="76.5" r="4.6" />
        {/* ===== KAFA ===== */}
        <circle cx="163" cy="47" r="9.5" />
        {/* kancalı burun */}
        <path d="M169,41 Q181,38 184,46 Q185,50 178,51 Q171,50 167,47 Z" />
        {/* sivri çene */}
        <path d="M169,53 Q174,57 172,63 Q166,61 165,55 Z" />
        {/* ===== ŞAPKA — imbi ucu öne kalkık, konisi rüzgârda geriye eğik ===== */}
        <path d="M140,44 Q154,34 178,34 Q192,34 196,39 Q184,40 172,42 Q154,44 144,48 Q137,48 140,44 Z" />
        <g className="witch-hattip">
          <path d="M163,33 Q156,14 143,6 Q135,0 126,4 Q121,8 129,12 Q139,20 146,32 Q148,37 150,39 Q158,38 163,33 Z" />
        </g>
      </g>
      {/* ===== KOR DETAYLAR — kor göz, kıkırdayan ağız, şapka bandı + tokası ===== */}
      <g>
        <path d="M145,36 Q154,31 164,33 L163,38 Q154,36 146,40 Z" fill="#1a0d10" stroke="rgba(255,122,60,0.55)" strokeWidth="0.8" />
        <path d="M151,33.5 l4.6,0.8 -1,4.8 -4.6,-0.8 Z" fill="#0a0507" stroke="rgba(255,122,60,0.7)" strokeWidth="0.9" />
        <circle cx="166" cy="44" r="3.2" fill="rgba(255,122,60,0.3)" />
        <circle cx="166" cy="44" r="1.6" fill="#ff7a3c" />
        <path d="M169,51 L177,52.5 L171,56 Z" fill="rgba(224,30,47,0.85)" />
      </g>
    </svg>
  )
}
