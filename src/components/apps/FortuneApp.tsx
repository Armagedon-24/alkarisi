'use client'

import { useState } from 'react'
import OverlayShell from './OverlayShell'
import OuijaApp from './OuijaApp'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Copy, Sparkles, Shield, Clock3, Coffee, Check, Ghost } from 'lucide-react'
import { toast } from 'sonner'
import { playMystic } from '@/lib/sound'

interface FortuneResponse {
  symbol: { id: string; name: string; emoji: string }
  opening: string
  reading: string
  closing: string
  talisman: { code: string; bonusMin: number }
}

interface Props {
  open: boolean
  onClose: () => void
}

type Phase = 'intro' | 'picking' | 'brewing' | 'reading'

const CUPS = [
  { id: 1, name: 'Kırık Kulplu Fincan', hint: 'Geçmişin ağırlığını taşır' },
  { id: 2, name: 'Sırıtan Fincan', hint: 'Yakın bir geleceği saklar' },
  { id: 3, name: 'Kapalı Fincan', hint: 'Saklanan bir sırrı gizler' },
]

export default function FortuneApp({ open, onClose }: Props) {
  const [tab, setTab] = useState<'kahve' | 'ouija'>('kahve')
  const [phase, setPhase] = useState<Phase>('intro')
  const [groupName, setGroupName] = useState('')
  const [picked, setPicked] = useState<number | null>(null)
  const [result, setResult] = useState<FortuneResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const reset = () => {
    setPhase('intro')
    setResult(null)
    setPicked(null)
    setCopied(false)
  }

  const pickCup = async (cupId: number) => {
    if (loading) return
    setPicked(cupId)
    setPhase('brewing')
    setLoading(true)
    // dramatik bekleme
    await new Promise((r) => setTimeout(r, 2200))
    try {
      const res = await fetch('/api/fortune', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupName }),
      })
      if (!res.ok) throw new Error('fail')
      const data: FortuneResponse = await res.json()
      setResult(data)
      setPhase('reading')
      playMystic()
    } catch {
      toast.error('Fincan kırıldı! Lütfen tekrar deneyin.')
      setPhase('picking')
    } finally {
      setLoading(false)
    }
  }

  const copyCode = async () => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.talisman.code)
      setCopied(true)
      toast.success('Tılsım kodu kopyalandı')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Kopyalanamadı, kodu elle not alabilirsiniz.')
    }
  }

  return (
    <OverlayShell
      open={open}
      onClose={() => {
        onClose()
        setTab('kahve')
        setTimeout(reset, 300)
      }}
      title="FAL SALONU"
      subtitle={tab === 'kahve' ? "Kahve falı — Alkarısı'nın yorumuyla" : 'Ouija Seansı — karanlık tahtanın dili'}
    >
      <div className="mx-auto max-w-2xl px-4 pt-6 sm:px-6">
        {/* sekme seçimi — kahve falı ya da ouija tahtası */}
        <div className="mx-auto grid w-full max-w-sm grid-cols-2 gap-1 rounded-full border border-white/10 bg-white/5 p-1">
          {(
            [
              { id: 'kahve', label: 'KAHVE FALI', icon: <Coffee className="h-3.5 w-3.5" /> },
              { id: 'ouija', label: 'OUİJA SEANSI', icon: <Ghost className="h-3.5 w-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-pressed={tab === t.id}
              className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-2 font-mono text-[11px] font-bold tracking-[0.18em] transition-all ${
                tab === t.id
                  ? 'bg-[#c1121f] text-white shadow-[0_0_20px_rgba(193,18,31,0.35)]'
                  : 'text-white/55 hover:bg-white/5 hover:text-white/80'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'kahve' ? (
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        {phase === 'intro' && (
          <div className="space-y-6 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#c1121f]/40 bg-[#c1121f]/10 shadow-[0_0_40px_rgba(193,18,31,0.25)]">
              <Coffee className="h-10 w-10 text-[#e0a458]" />
            </div>
            <h3 className="font-serif text-2xl font-bold text-[#e8e6e0] sm:text-3xl">
              Fincanını Seç, Kaderini Gör
            </h3>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-white/60">
              Üç fincan, üç farklı hikâye. Fincanı çeviren kim olursa olsun, telve gölge evin dilinden konuşur.
              Falının sonunda <span className="text-[#e0a458]">Koruyucu Tılsım</span> kazanırsın — oyuna geldiğinde sana ekstra süre kazandırır.
            </p>
            <div className="mx-auto max-w-sm space-y-2 text-left">
              <label htmlFor="fal-group" className="text-xs font-medium uppercase tracking-wider text-white/50">
                Grup / Adın (oyunda eşleşmek için)
              </label>
              <Input
                id="fal-group"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="örn. Karanlık Beşli"
                className="border-white/15 bg-white/5 text-white placeholder:text-white/30"
                maxLength={60}
              />
            </div>
            <Button
              size="lg"
              onClick={() => setPhase('picking')}
              className="bg-[#c1121f] text-white hover:bg-[#a00e19] shadow-[0_0_30px_rgba(193,18,31,0.35)]"
            >
              <Sparkles className="mr-2 h-5 w-5" />
              Fala Başla
            </Button>
          </div>
        )}

        {phase === 'picking' && (
          <div className="space-y-6">
            <h3 className="text-center font-serif text-xl font-bold text-[#e8e6e0] sm:text-2xl">
              Bir Fincan Seç
            </h3>
            <div className="grid gap-4 sm:grid-cols-3">
              {CUPS.map((cup) => (
                <button
                  key={cup.id}
                  onClick={() => pickCup(cup.id)}
                  disabled={loading}
                  className={`group relative overflow-hidden rounded-xl border p-6 text-center transition-all duration-300 hover:-translate-y-1 ${
                    picked === cup.id
                      ? 'border-[#e0a458] bg-[#e0a458]/10 shadow-[0_0_30px_rgba(224,164,88,0.25)]'
                      : 'border-white/10 bg-white/[0.03] hover:border-[#c1121f]/50 hover:shadow-[0_0_25px_rgba(193,18,31,0.2)]'
                  }`}
                >
                  <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-b from-[#3a2a20] to-[#171310] text-3xl shadow-inner transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                    ☕
                  </div>
                  <div className="font-semibold text-[#e8e6e0]">{cup.name}</div>
                  <div className="mt-1 text-xs text-white/45">{cup.hint}</div>
                </button>
              ))}
            </div>
            <p className="text-center text-xs text-white/40">
              Kararın geri döndürülemez... telve öyle der.
            </p>
          </div>
        )}

        {phase === 'brewing' && (
          <div className="flex flex-col items-center space-y-6 py-16 text-center">
            <div className="relative h-24 w-24">
              <div className="absolute inset-0 animate-[spin_3s_linear_infinite] rounded-full border-2 border-dashed border-[#e0a458]/40" />
              <div className="absolute inset-3 flex animate-pulse items-center justify-center rounded-full bg-[#c1121f]/15 text-4xl">
                ☕
              </div>
            </div>
            <p className="animate-pulse font-serif text-lg text-[#e0a458]">
              Fincan çevriliyor... telve konuşmaya hazırlanıyor...
            </p>
          </div>
        )}

        {phase === 'reading' && result && (
          <div className="space-y-6">
            {/* Sembol başlığı */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center">
              <div className="mb-2 text-5xl">{result.symbol.emoji}</div>
              <h3 className="font-serif text-2xl font-bold tracking-wide text-[#e0a458]">
                {result.symbol.name}
              </h3>
              <p className="mt-2 text-sm italic text-white/50">{result.opening}</p>
            </div>

            {/* Fal metni */}
            <div className="rounded-xl border border-white/10 bg-black/40 p-6">
              <p className="text-[15px] leading-8 text-white/85">{result.reading}</p>
              <p className="mt-4 text-sm italic text-[#c1121f]/90">{result.closing}</p>
            </div>

            {/* Tılsım kartı — İNDİRİM YERİNE: oyunda +dk ek süre */}
            <div className="relative overflow-hidden rounded-xl border border-[#e0a458]/40 bg-gradient-to-br from-[#e0a458]/12 via-transparent to-[#c1121f]/10 p-6 shadow-[0_0_40px_rgba(224,164,88,0.15)]">
              <div className="absolute -right-6 -top-6 rotate-12 text-8xl opacity-10">🧿</div>
              <div className="flex items-center gap-2 text-[#e0a458]">
                <Shield className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-[0.25em]">Koruyucu Tılsım</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Falın bitti; kader sana bir tılsım verdi. Bu tılsım fincanın altında saklıdır ve{' '}
                <strong className="text-[#e0a458]">gerçek kaçış oyununda</strong> geçerlidir:
              </p>
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-black/40 px-4 py-3">
                <Clock3 className="h-5 w-5 shrink-0 text-[#e0a458]" />
                <p className="text-sm text-white/85">
                  Oyun masterına bu kodu göster → <strong className="text-white">+{result.talisman.bonusMin} dakika ek süre</strong> kazanırsın.
                </p>
              </div>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <code className="flex-1 rounded-lg border border-[#e0a458]/40 bg-black/60 px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.3em] text-[#e0a458]">
                  {result.talisman.code}
                </code>
                <Button
                  variant="outline"
                  onClick={copyCode}
                  className="shrink-0 border-[#e0a458]/50 text-[#e0a458] hover:bg-[#e0a458]/15"
                >
                  {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                  {copied ? 'Kopyalandı' : 'Kodu Kopyala'}
                </Button>
              </div>
              <p className="mt-3 text-xs text-white/45">
                ⚠️ Kodu ekran görüntüsü al ya da not et — tek kullanımlıktır ve oyun gününde doğrulanır.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                variant="outline"
                onClick={reset}
                className="flex-1 border-white/20 text-white hover:bg-white/10"
              >
                Başka Fal Bak
              </Button>
              <Button onClick={onClose} className="flex-1 bg-[#c1121f] hover:bg-[#a00e19]">
                Falcıdan Ayrıl
              </Button>
            </div>
          </div>
        )}
      </div>
      ) : (
        <OuijaApp />
      )}
    </OverlayShell>
  )
}
