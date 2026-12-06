'use client'

import { useState } from 'react'
import { Gift, Copy, Check, MessageCircle, ExternalLink, Star, Clock3, KeyRound } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'

type RewardKind = 'dakika' | 'ipucu'

const WHATSAPP_PHONE = '905511864125'
const DEFAULT_GOOGLE_URL = 'https://g.page/r/CXUF3VwY0kICEBM/review'

export function RewardDialog({
  open,
  onOpenChange,
  googleReviewUrl,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  googleReviewUrl?: string
}) {
  const [name, setName] = useState('')
  const [reviewerName, setReviewerName] = useState('')
  const [reward, setReward] = useState<RewardKind>('dakika')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ code: string; label: string; name: string } | null>(null)
  const [copied, setCopied] = useState(false)

  // Ayarlardan gelen URL boşsa veya eski arama linkiyse doğrudan yorum linkini kullan
  const googleUrl =
    googleReviewUrl && !googleReviewUrl.includes('google.com/search')
      ? googleReviewUrl
      : DEFAULT_GOOGLE_URL

  const submit = async () => {
    const trimmed = name.trim()
    if (trimmed.length < 2) {
      toast.error('Lütfen rezervasyon adınızı yazın.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/reward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed, reward, reviewerName: reviewerName.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const base = data.error || `Kod oluşturulamadı (HTTP ${res.status}). Lütfen sayfayı yenileyip tekrar deneyin.`
        const detail = typeof data.detail === 'string' && data.detail ? ` (${data.detail})` : ''
        throw new Error(base + detail)
      }
      setResult({ code: data.code, label: data.label, name: trimmed })
      toast.success('Ödül kodunuz oluşturuldu!')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Bir şeyler ters gitti.')
    } finally {
      setLoading(false)
    }
  }

  const copyCode = async () => {
    if (!result?.code) return
    try {
      await navigator.clipboard.writeText(result.code)
      setCopied(true)
      toast.success('Kod kopyalandı.')
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error('Kod kopyalanamadı, manuel kopyalayın.')
    }
  }

  const waText = result
    ? `Merhaba, Alkarısı Korku Evi için Google yorumu bıraktım.\nAd Soyad: ${result.name}\nGoogle'daki adım: ${reviewerName.trim() || '-'}\nSeçtiğim ödül: ${result.label}\nKodum: ${result.code}\n\nKodu doğrulayabilir misiniz?`
    : ''
  const waHref = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(waText)}`

  const reset = () => {
    setResult(null)
    setCopied(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-[#7a2a2a]/40 bg-[#121214] p-0 text-[#f2efea] sm:max-w-[760px]">
        <div className="border-b border-white/10 bg-[radial-gradient(700px_220px_at_10%_-10%,rgba(184,58,47,.28),transparent_60%)] px-6 py-6">
          <DialogHeader className="text-left">
            <p className="font-mono text-[10px] tracking-[0.35em] text-[#f0a8a0]/80">GOOGLE YORUMU ÖDÜLÜ</p>
            <DialogTitle className="mt-2 font-display text-2xl font-black tracking-wide text-[#f2efea] sm:text-3xl">
              Yorum Yap, <span className="text-[#e06a5f]">Ödül Kazan</span>
            </DialogTitle>
            <DialogDescription className="mt-2 max-w-xl text-sm leading-relaxed text-[#d8d2ca]/75">
              Google&apos;da Alkarısı Korku Evi&apos;ni değerlendir, oyun gününde kullanabileceğin
              <span className="font-semibold text-[#ffd7a0]"> +3 dakika ekstra süre</span> veya
              <span className="font-semibold text-[#ffd7a0]"> 1 ipucu hakkı</span> kazan.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="grid gap-0 md:grid-cols-2">
          {/* Sol: adımlar */}
          <div className="border-b border-white/10 p-6 md:border-b-0 md:border-r">
            <h3 className="font-display text-base font-bold tracking-wide text-[#f2efea]">Nasıl çalışır?</h3>
            <div className="mt-4 space-y-4">
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#7a3a35] bg-[#b83a2f]/15 font-mono text-xs font-bold text-[#f0b0a8]">1</div>
                <p className="pt-1 text-sm leading-relaxed text-[#ddd6cd]">
                  <span className="font-semibold text-[#f2efea]">Google&apos;da yorumunu yaz.</span> Deneyimini birkaç cümleyle paylaşman yeterli.
                </p>
              </div>
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#7a3a35] bg-[#b83a2f]/15 font-mono text-xs font-bold text-[#f0b0a8]">2</div>
                <p className="pt-1 text-sm leading-relaxed text-[#ddd6cd]">
                  <span className="font-semibold text-[#f2efea]">Ödülünü seç ve kodunu al.</span> +3 dakika ekstra süre veya 1 ipucu hakkı.
                </p>
              </div>
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#7a3a35] bg-[#b83a2f]/15 font-mono text-xs font-bold text-[#f0b0a8]">3</div>
                <p className="pt-1 text-sm leading-relaxed text-[#ddd6cd]">
                  <span className="font-semibold text-[#f2efea]">Kodu WhatsApp&apos;tan doğrulat.</span> Oyun gününde ekibe göster, ödülünü kullan.
                </p>
              </div>
            </div>

            <a
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#b83a2f] px-4 py-3 text-sm font-bold tracking-wide text-white transition-colors hover:bg-[#d44a3d]"
            >
              <Star className="h-4 w-4 fill-white/20" />
              Google&apos;da Yorum Yap
              <ExternalLink className="h-4 w-4 opacity-80" />
            </a>

            <div className="mt-5 rounded-xl border border-[#d4a85a]/25 bg-[#d4a85a]/[0.06] p-4">
              <p className="text-xs leading-relaxed text-[#efe3c8]">
                <span className="font-semibold text-[#f3d28a]">Önemli:</span> Ödül kodu oyun gününde rezervasyon adına göre tek seferlik kullanılır. Kodu ekibe göstermeniz yeterli.
              </p>
            </div>
          </div>

          {/* Sağ: form */}
          <div className="p-6">
            <h3 className="font-display text-base font-bold tracking-wide text-[#f2efea]">Ödül Kodunu Al</h3>
            <p className="mt-1 text-xs text-[#a8a29a]">Yorum yaptıktan sonra formu doldur.</p>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="reward-name" className="mb-1.5 block text-xs font-semibold text-[#d8d2ca]">Ad Soyad</label>
                <Input
                  id="reward-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rezervasyon adınız"
                  maxLength={60}
                  className="h-11 border-white/15 bg-black/30 text-[#f2efea] placeholder:text-white/30 focus-visible:ring-[#b85a52]"
                />
              </div>

              <div>
                <p className="mb-2 block text-xs font-semibold text-[#d8d2ca]">Ödül Seçimi</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setReward('dakika')}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      reward === 'dakika'
                        ? 'border-[#d4a85a]/70 bg-[#d4a85a]/10 ring-1 ring-[#d4a85a]/30'
                        : 'border-white/10 bg-black/20 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Clock3 className={`h-4 w-4 ${reward === 'dakika' ? 'text-[#f3d28a]' : 'text-white/45'}`} />
                      <span className="text-sm font-bold text-[#f2efea]">+3 Dakika</span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#cfc7bc]">Oyuna ekstra süre ekler</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReward('ipucu')}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      reward === 'ipucu'
                        ? 'border-[#d4a85a]/70 bg-[#d4a85a]/10 ring-1 ring-[#d4a85a]/30'
                        : 'border-white/10 bg-black/20 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <KeyRound className={`h-4 w-4 ${reward === 'ipucu' ? 'text-[#f3d28a]' : 'text-white/45'}`} />
                      <span className="text-sm font-bold text-[#f2efea]">1 İpucu Hakkı</span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#cfc7bc]">Takıldığında 1 ipucu alırsın</p>
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reward-reviewer" className="mb-1.5 block text-xs font-semibold text-[#d8d2ca]">
                  Google&apos;da kullandığınız ad <span className="font-normal text-white/35">(opsiyonel)</span>
                </label>
                <Input
                  id="reward-reviewer"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="Yorumu hangi isimle yazdınız?"
                  maxLength={60}
                  className="h-11 border-white/15 bg-black/30 text-[#f2efea] placeholder:text-white/30 focus-visible:ring-[#b85a52]"
                />
              </div>

              <Button
                onClick={submit}
                disabled={loading}
                className="h-11 w-full bg-[#b83a2f] text-sm font-bold tracking-wide text-white hover:bg-[#d44a3d]"
              >
                <Gift className="mr-2 h-4 w-4" />
                {loading ? 'Kod oluşturuluyor...' : 'Ödül Kodumu Oluştur'}
              </Button>

              {result && (
                <div className="rounded-xl border border-[#d4a85a]/40 bg-[#171614] p-4">
                  <p className="text-center font-mono text-[10px] tracking-[0.3em] text-[#d4a85a]/80">ÖDÜL KODUNUZ</p>
                  <p className="mt-2 text-center font-mono text-3xl font-black tracking-[0.18em] text-[#f3d28a]">
                    {result.code}
                  </p>
                  <p className="mt-2 text-center text-xs leading-relaxed text-[#d8d2ca]">
                    <span className="font-semibold text-[#f2efea]">{result.name}</span> için {result.label} ödülü oluşturuldu.
                  </p>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={copyCode}
                      className="flex-1 border-white/15 bg-white/5 text-[#f2efea] hover:bg-white/10 hover:text-white"
                    >
                      {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                      {copied ? 'Kopyalandı' : 'Kodu Kopyala'}
                    </Button>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#1f6a46] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#288a5a]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp ile Doğrulat
                    </a>
                  </div>
                  <p className="mt-3 text-center text-[11px] leading-relaxed text-[#a8a29a]">
                    Kodu ekran görüntüsü alıp saklayın. Oyun günü ekibe gösterin.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
