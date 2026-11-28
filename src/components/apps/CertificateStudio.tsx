'use client'

/**
 * SERTİFİKA STÜDYOSU — yalnızca admin
 * Oyunu bitiren grupla çekilen fotoğraf yüklenir; sağ alt köşesine isme özel
 * Hayatta Kalma Sertifikası mühürlenir (isim + gece + sıra no + AK mührü + karekod).
 * Çıktı: 1080×1080 PNG — Instagram gönderisinde birebir görünen tek kare.
 * Karekod tarandığında misafir doğrudan alkarisikorkuevi.com.tr'ye gelir.
 */

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollText, Download, ImageIcon, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import QRCode from 'qrcode'

const IG = 1080
const SITE_URL = 'https://alkarisikorkuevi.com.tr'

type LS = CanvasRenderingContext2D & { letterSpacing: string }

function setLS(ctx: CanvasRenderingContext2D, px: number) {
  if ('letterSpacing' in ctx) (ctx as LS).letterSpacing = `${px}px`
}

function strHash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Köşeleri yuvarlak yol — ctx.roundRect her derlemede yok, elle çizilir. */
function rrPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** yyyy-mm-dd → gg.aa.yyyy (saat dilimi tuzağına düşmeden) */
function fmtGece(iso: string): string {
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}.${m}.${y}`
}

function slug(s: string): string {
  return (
    s
      .toLocaleLowerCase('tr-TR')
      .replace(/[^a-z0-9ğüşöçı]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'grup'
  )
}

/** Fotoğrafı kareye sığdırır (cover — merkezi kırpar), üzerine sertifika kartını mühürler. */
async function drawInstagramCert(
  photo: HTMLImageElement,
  rawName: string,
  geceIso: string,
  qrUrl: string
): Promise<string> {
  const name = rawName.trim().toLocaleUpperCase('tr-TR')
  const cv = document.createElement('canvas')
  cv.width = IG
  cv.height = IG
  const ctx = cv.getContext('2d')
  if (!ctx) return ''

  // ---- fotoğraf — kareye cover-fit ----
  const scale = Math.max(IG / photo.width, IG / photo.height)
  const w = photo.width * scale
  const h = photo.height * scale
  ctx.drawImage(photo, (IG - w) / 2, (IG - h) / 2, w, h)

  // ---- alt vinyet — kart okunurluğu + atmosfer ----
  const vg = ctx.createLinearGradient(0, IG * 0.45, 0, IG)
  vg.addColorStop(0, 'rgba(5,3,3,0)')
  vg.addColorStop(1, 'rgba(5,3,3,0.62)')
  ctx.fillStyle = vg
  ctx.fillRect(0, 0, IG, IG)

  ctx.textBaseline = 'alphabetic'

  // ---- sol üst marka bandı ----
  ctx.textAlign = 'left'
  setLS(ctx, 4)
  ctx.font = '600 20px Georgia, serif'
  const brand = 'ALKARISI KORKU EVİ — ISPARTA'
  const bw = ctx.measureText(brand).width
  ctx.fillStyle = 'rgba(5,3,3,0.55)'
  rrPath(ctx, 28, 30, bw + 46, 52, 10)
  ctx.fill()
  ctx.fillStyle = '#e8e0d4'
  ctx.fillText(brand, 51, 64)
  setLS(ctx, 0)

  // ---- sağ alt sertifika kartı ----
  const KW = 500
  const KH = 330
  const kx = IG - 24 - KW
  const ky = IG - 24 - KH
  const kc = kx + KW / 2

  ctx.fillStyle = 'rgba(11,7,6,0.93)'
  rrPath(ctx, kx, ky, KW, KH, 16)
  ctx.fill()
  ctx.strokeStyle = 'rgba(224,30,47,0.95)'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.strokeStyle = 'rgba(232,224,212,0.25)'
  ctx.lineWidth = 1
  rrPath(ctx, kx + 7, ky + 7, KW - 14, KH - 14, 10)
  ctx.stroke()

  // başlık
  ctx.textAlign = 'center'
  setLS(ctx, 3)
  ctx.font = '700 17px Georgia, serif'
  ctx.fillStyle = '#e8e0d4'
  ctx.fillText('HAYATTA KALMA SERTİFİKASI', kc, ky + 44)
  setLS(ctx, 0)
  ctx.fillStyle = 'rgba(224,30,47,0.9)'
  ctx.fillRect(kc - 70, ky + 58, 140, 3)

  // isim — tek satıra sığacak kadar küçülür
  let size = 40
  setLS(ctx, 2)
  for (;;) {
    ctx.font = `700 ${size}px Georgia, serif`
    if (ctx.measureText(name).width <= KW - 80 || size <= 20) break
    size -= 3
  }
  ctx.fillStyle = '#e8e0d4'
  ctx.fillText(name, kc, ky + 110)
  setLS(ctx, 0)

  setLS(ctx, 3)
  ctx.font = '600 11px Georgia, serif'
  ctx.fillStyle = 'rgba(232,224,212,0.5)'
  ctx.fillText('ALKARISI’NIN LANETİNİ YAŞAYIP SAĞ DÖNDÜ', kc, ky + 138)
  setLS(ctx, 0)

  const serial = `AK-${strHash(`${name}|${geceIso}`).toString(36).toUpperCase().padStart(6, '0').slice(0, 6)}`
  ctx.font = '13px Georgia, serif'
  ctx.fillStyle = 'rgba(232,224,212,0.7)'
  ctx.fillText(`GECE: ${fmtGece(geceIso)} · SIRA NO: ${serial}`, kc, ky + 166)

  // mühür (sol)
  const scx = kx + 72
  const scy = ky + 248
  ctx.beginPath()
  ctx.arc(scx, scy, 34, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(224,30,47,0.12)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(224,30,47,0.95)'
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(scx, scy, 27, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(224,30,47,0.6)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.font = '700 22px Georgia, serif'
  ctx.fillStyle = '#e01e2f'
  ctx.fillText('AK', scx, scy + 8)

  // orta marka (merkez)
  ctx.font = '700 13px Georgia, serif'
  ctx.fillStyle = 'rgba(224,30,47,0.9)'
  ctx.fillText('ALKARISI KORKU EVİ', kc, ky + 246)
  ctx.font = '14px Georgia, serif'
  ctx.fillStyle = 'rgba(232,224,212,0.7)'
  ctx.fillText('alkarisikorkuevi.com.tr', kc, ky + 270)

  // karekod (sağ) — Instagram sıkıştırmasına dayanacak H seviyesi;
  // imageSmoothing kapalı: modül kenarları sert kalır, sıkıştırmada bulanmaz
  const qs = 116
  const qx = kx + KW - 24 - qs
  const qy = ky + 190
  const qrImg = await new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = qrUrl
  })
  if (qrImg) {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(qrImg, qx, qy, qs, qs)
    ctx.strokeStyle = 'rgba(224,30,47,0.65)'
    ctx.lineWidth = 2
    ctx.strokeRect(qx - 4, qy - 4, qs + 8, qs + 8)
  }

  return cv.toDataURL('image/png')
}

interface Photo {
  img: HTMLImageElement
  url: string
  label: string
}

export default function CertificateStudio() {
  const [name, setName] = useState('')
  const [gece, setGece] = useState('')
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [result, setResult] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const qrRef = useRef<string | null>(null)

  // gece alanı bugüne kurulur — hidrasyon güvenliği için mount sonrası
  useEffect(() => {
    const first = setTimeout(() => {
      const d = new Date()
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      setGece((g) => g || iso)
    }, 0)
    return () => clearTimeout(first)
  }, [])

  const getQr = async (): Promise<string> => {
    if (qrRef.current) return qrRef.current
    const url = await QRCode.toDataURL(SITE_URL, {
      margin: 1,
      width: 208,
      errorCorrectionLevel: 'H',
      color: { dark: '#160c08', light: '#e8e0d4' },
    })
    qrRef.current = url
    return url
  }

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Bu bir fotoğraf değil. Sadece görsel dosyaları kabul edilir.')
      return
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error('Fotoğraf çok büyük (25 MB üstü). Biraz küçültüp tekrar dene.')
      return
    }
    const url = URL.createObjectURL(file)
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const im = new Image()
        im.onload = () => resolve(im)
        im.onerror = () => reject(new Error('okunamadı'))
        im.src = url
      })
      setPhoto((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { img, url, label: file.name }
      })
      setResult(null)
      toast.success(`Fotoğraf yüklendi: ${img.width}×${img.height}`)
    } catch {
      URL.revokeObjectURL(url)
      toast.error('Fotoğraf okunamadı. Baş bir kare dene.')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const generate = async () => {
    const n = name.trim()
    if (n.length < 2) {
      toast.error('Grup ya da oyuncu adı gerekli. Karanlık, isimsizleri kayıt altına almaz.')
      return
    }
    if (!photo) {
      toast.error('Önce fotoğrafı yükle — mühür boş kareye basılmaz.')
      return
    }
    if (!gece) return
    setGenerating(true)
    try {
      const qrUrl = await getQr()
      const dataUrl = await drawInstagramCert(photo.img, n, gece, qrUrl)
      if (!dataUrl) throw new Error()
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `alkarisi-sertifikali-kare-${slug(n)}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setResult(dataUrl)
      toast.success('Sertifikalı kare indirildi — Instagram’da paylaşılabilir.')
    } catch {
      toast.error('Mühür basılamadı. Fotoğrafı yeniden yükleyip dene.')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#e01e2f]/15 text-[#e01e2f]">
          <ScrollText className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-display text-base font-black tracking-wide text-white">SERTİFİKA STÜDYOSU</h3>
          <p className="mt-1 text-xs leading-relaxed text-white/50">
            Oyunu bitiren grupla çektiğin fotoğrafı yükle; sağ alt köşesine adına özel Hayatta Kalma Sertifikası
            mühürlenir. Çıktı 1080×1080 PNG — Instagram’da doğrudan paylaş. Karekodu tarayan misafir siteye gelir.
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* sol — form */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <div className="space-y-1">
            <label className="block text-xs text-white/50">Grup / oyuncu adı</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={24}
              placeholder="örn. Kâbus Ekibi — Dolunay Gecesi"
              className="border-white/15 bg-white/5 text-white placeholder:text-white/30"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs text-white/50">Gece (sertifikada yazan tarih)</label>
            <Input
              type="date"
              value={gece}
              onChange={(e) => setGece(e.target.value)}
              className="border-white/15 bg-white/5 text-white [color-scheme:dark]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs text-white/50">Grup fotoğrafı</label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void pickPhoto(e.target.files?.[0])}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => fileRef.current?.click()}
                className="h-11 flex-1 border-white/20 text-white hover:bg-white/10"
              >
                <ImageIcon className="mr-2 h-4 w-4" />
                {photo ? 'Başka kare seç' : 'Fotoğraf seç'}
              </Button>
              {photo && (
                <Button
                  variant="outline"
                  onClick={() => {
                    if (photo) URL.revokeObjectURL(photo.url)
                    setPhoto(null)
                    setResult(null)
                  }}
                  className="h-11 w-11 shrink-0 border-white/20 p-0 text-white/60 hover:bg-white/10 hover:text-white"
                  title="Fotoğrafı kaldır"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              )}
            </div>
            {photo && (
              <p className="truncate text-[11px] text-white/40" title={photo.label}>
                {photo.label}
              </p>
            )}
          </div>

          <Button
            onClick={() => void generate()}
            disabled={generating}
            className="h-12 w-full bg-[#c1121f] font-bold tracking-wider text-white hover:bg-[#a00e19] disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            {generating ? 'MÜHÜRLENİYOR...' : 'SERTİFİKALI KAREYİ ÜRET VE İNDİR'}
          </Button>

          <p className="text-[10px] leading-relaxed text-white/35">
            İpucu: fotoğrafın ortası sertifikayla kapanmaz — grubu kadrajın üst-orta bölümüne alın. Karekod
            Instagram sıkıştırmasına dayanıklıdır; yine de indirdikten sonra bir kez telefonla tarayıp kontrol et.
          </p>
        </div>

        {/* sağ — önizleme */}
        <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <p className="text-xs text-white/50">Önizleme</p>
          {result ? (
            <div className="overflow-hidden rounded-xl border border-white/15">
              <img src={result} alt="Sertifikalı kare" className="block h-auto w-full" />
            </div>
          ) : photo ? (
            <div className="relative overflow-hidden rounded-xl border border-white/15">
              <img src={photo.url} alt="Yüklenen fotoğraf" className="block aspect-square h-auto w-full object-cover" />
              <p className="absolute inset-x-0 bottom-0 bg-black/60 px-3 py-2 text-center font-mono text-[10px] tracking-[0.2em] text-white/70">
                SAĞ ALT KÖŞEYE SERTİFİKA MÜHÜRLENECEK
              </p>
            </div>
          ) : (
            <div className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-white/15 bg-black/30 text-center">
              <p className="px-6 text-xs leading-relaxed text-white/35">
                Henüz kare seçilmedi.
                <br />
                <br />
                “Fotoğraf seç” ile grubun karesini yükle — mühür sağ alt köşeye basılacak.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
