'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import OverlayShell from './OverlayShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Moon,
  Ghost,
  Flame,
  Bird,
  DoorOpen,
  Clock3,
  Image as ImageIcon,
  Archive,
  BookOpen,
  Key,
  Eye,
  Skull,
  Sun,
  Lightbulb,
  RotateCcw,
  Check,
  ChevronDown,
  Trophy,
  KeyRound,
  Copy,
  Play,
  Search,
  ListOrdered,
  MousePointerClick,
  Award,
  Timer,
  BadgeCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { playChime, playFail } from '@/lib/sound'

interface Props {
  open: boolean
  onClose: () => void
}

type Phase = 'tutorial' | 'playing' | 'won'

/** Yarım görünmeyen alfabe (0/O, 1/I yok) */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const randChar = () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]

/* ---------------------------------- TUTORIAL ---------------------------------- */

function Tutorial({ onStart }: { onStart: () => void }) {
  const [showCheck, setShowCheck] = useState(false)
  const [checkCode, setCheckCode] = useState('')
  const [checkResult, setCheckResult] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  const doCheck = async () => {
    if (!checkCode.trim()) return
    setChecking(true)
    setCheckResult(null)
    try {
      const res = await fetch(`/api/hint/check?code=${encodeURIComponent(checkCode.trim())}`)
      const data = await res.json()
      if (!data.found) {
        setCheckResult('❌ Böyle bir kod bulunamadı. Yazımı kontrol et.')
      } else if (data.used) {
        setCheckResult(`⚠️ Bu kod daha önce KULLANILDI (${new Date(data.usedAt).toLocaleDateString('tr-TR')}).`)
      } else {
        setCheckResult(`✅ Kod geçerli! Grup: ${data.groupName}. Oyunda 1 ipucu hakkın var.`)
      }
    } catch {
      setCheckResult('Sorgu başarısız, tekrar dene.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8 sm:px-6">
      {/* Başlık */}
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-[#c1121f]/40 bg-[#c1121f]/10 shadow-[0_0_40px_rgba(193,18,31,0.3)]">
          <KeyRound className="h-10 w-10 text-[#e0a458]" />
        </div>
        <h3 className="font-serif text-2xl font-bold tracking-wide text-[#e8e6e0] sm:text-3xl">
          MİNİ KAÇIŞ OYUNU
        </h3>
        <p className="mt-2 text-sm text-white/55">
          Evdeki oyunun küçük bir provası — ve büyük bir ödülün anahtarı.
        </p>
      </div>

      {/* Ödül kartı */}
      <div className="rounded-xl border border-[#e0a458]/40 bg-gradient-to-br from-[#e0a458]/10 to-transparent p-5 text-center shadow-[0_0_30px_rgba(224,164,88,0.12)]">
        <div className="flex items-center justify-center gap-2 text-[#e0a458]">
          <Award className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-[0.25em]">Ödül</span>
        </div>
        <p className="mt-2 text-lg font-semibold text-white">
          Oyunu çözen her grup, gerçek kaçış oyununda <span className="text-[#e0a458]">1 ÜCRETSİZ İPUCU HAKKI</span> kazanan bir kod alır.
        </p>
        <p className="mt-1 text-xs text-white/50">Kod tek kullanımlıktır ve oyun masterı tarafından doğrulanır.</p>
      </div>

      {/* Nasıl oynanır — 4 adım */}
      <div className="space-y-3">
        <h4 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-white/70">
          <ListOrdered className="h-4 w-4 text-[#c1121f]" />
          Nasıl Oynanır?
        </h4>
        {[
          {
            icon: <Play className="h-5 w-5" />,
            title: '3 bölüm var',
            desc: 'Mum Sırası → Gizli Rakamlar → Döner Kilit. Her bölümü bitirmeden sonrakine geçemezsin.',
          },
          {
            icon: <MousePointerClick className="h-5 w-5" />,
            title: 'Ekranı oku, öğelere tıkla',
            desc: 'Her bölümün üstünde "GÖREV" yazan bir kutu olur: tam olarak ne yapman gerektiğini orada anlatır. Şüpheli gördüğin her şeye tıklayabilirsin — yanlış tıklamanın cezası yok.',
          },
          {
            icon: <Lightbulb className="h-5 w-5" />,
            title: 'Takıldıysan ipucu aç',
            desc: 'Her bölümde "TAKILDIYSAN" düğmesi var. Açarsan çözümün mantığını söyler. Onu da geçtiysen, bölümde cevaba kadar anlatan bir yardıma kadar gidebilirsin.',
          },
          {
            icon: <Trophy className="h-5 w-5" />,
            title: '3 bölümü bitir → kodu al',
            desc: 'Sonunda grup adını gir, İPUCU KODUNU al ve ekran görüntüsünü kaydet. Oyun gününde masterına göster.',
          },
        ].map((step, i) => (
          <div key={i} className="flex gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#c1121f]/15 text-[#e0a458]">
              {step.icon}
            </div>
            <div>
              <div className="font-semibold text-white">
                {i + 1}. {step.title}
              </div>
              <p className="mt-1 text-sm leading-relaxed text-white/60">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Kurallar */}
      <div className="rounded-xl border border-white/10 bg-black/40 p-4 text-sm text-white/60">
        <p className="mb-1 font-semibold text-white/80">Kurallar</p>
        <ul className="list-inside list-disc space-y-1">
          <li>Süre baskısı yok — ama süreniz kaydedilir, en hızlı grup şeref tahtasında anılır.</li>
          <li>Yanlış ceza vermez; sadece sıfırlanır ve doğru yolu yeniden denersin.</li>
          <li>İpucu açmak ödülünü etkilemez — kod her koşulda senin.</li>
        </ul>
      </div>

      <Button
        size="lg"
        onClick={onStart}
        className="w-full bg-[#c1121f] py-6 text-lg font-bold tracking-wider hover:bg-[#a00e19] shadow-[0_0_35px_rgba(193,18,31,0.4)]"
      >
        <Play className="mr-2 h-5 w-5" />
        OYUNA BAŞLA
      </Button>

      {/* Kod kontrol */}
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <button
          onClick={() => setShowCheck((v) => !v)}
          className="flex w-full items-center justify-between text-sm font-semibold text-white/75"
        >
          <span className="flex items-center gap-2">
            <BadgeCheck className="h-4 w-4 text-[#e0a458]" />
            Elimde zaten bir ipucu kodu var → kontrol et
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${showCheck ? 'rotate-180' : ''}`} />
        </button>
        {showCheck && (
          <div className="mt-3 space-y-2">
            <div className="flex gap-2">
              <Input
                value={checkCode}
                onChange={(e) => setCheckCode(e.target.value.toUpperCase())}
                placeholder="örn. AK-7K3F-9XQD"
                className="border-white/15 bg-white/5 font-mono text-white placeholder:text-white/30"
              />
              <Button onClick={doCheck} disabled={checking} variant="outline" className="shrink-0 border-white/20 text-white hover:bg-white/10">
                <Search className="mr-1 h-4 w-4" />
                Sorgula
              </Button>
            </div>
            {checkResult && <p className="rounded-lg bg-black/40 px-3 py-2 text-sm text-white/80">{checkResult}</p>}
          </div>
        )}
      </div>
    </div>
  )
}

/* ------------------------------- ORTAK BÖLÜM KABUĞU ------------------------------- */

function StageShell({
  stageNo,
  title,
  task,
  hint,
  children,
}: {
  stageNo: number
  title: string
  task: string
  hint: string
  children: React.ReactNode
}) {
  const [hintOpen, setHintOpen] = useState(false)
  return (
    <div className="space-y-5">
      {/* ilerleme */}
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <div className="mb-1 flex justify-between text-xs text-white/50">
            <span>Bölüm {stageNo} / 3</span>
            <span>{title}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#c1121f] to-[#e0a458] transition-all duration-700"
              style={{ width: `${((stageNo - 1) / 3) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* görev kutusu */}
      <div className="rounded-xl border-2 border-[#c1121f]/50 bg-[#c1121f]/8 p-4 shadow-[0_0_20px_rgba(193,18,31,0.15)]">
        <div className="mb-1 text-xs font-bold uppercase tracking-[0.25em] text-[#c1121f]">Görev</div>
        <p className="text-[15px] leading-relaxed text-white/90">{task}</p>
      </div>

      {/* ipucu */}
      <div className="rounded-xl border border-white/10 bg-white/[0.02]">
        <button
          onClick={() => setHintOpen((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-white/70"
        >
          <span className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-[#e0a458]" />
            Takıldıysan — İpucu
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${hintOpen ? 'rotate-180' : ''}`} />
        </button>
        {hintOpen && (
          <p className="border-t border-white/10 px-4 py-3 text-sm leading-relaxed text-[#e0a458]/90">{hint}</p>
        )}
      </div>

      {children}
    </div>
  )
}

/* --------------------------------- BÖLÜM 1: MUM --------------------------------- */

const CANDLE_ORDER = ['alev', 'hayalet', 'karga', 'kapi', 'ay'] as const
const CANDLE_DEFS = [
  { id: 'alev', label: 'ALEV', icon: <Flame className="h-8 w-8" /> },
  { id: 'hayalet', label: 'HAYALET', icon: <Ghost className="h-8 w-8" /> },
  { id: 'karga', label: 'KARGA', icon: <Bird className="h-8 w-8" /> },
  { id: 'kapi', label: 'KAPI', icon: <DoorOpen className="h-8 w-8" /> },
  { id: 'ay', label: 'AY', icon: <Moon className="h-8 w-8" /> },
]

function StageCandles({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState<number>(0) // kaç doğru tıklandı
  const [wrong, setWrong] = useState(false)

  const click = (id: string) => {
    if (id === CANDLE_ORDER[progress]) {
      const next = progress + 1
      setProgress(next)
      if (next === CANDLE_ORDER.length) {
        playChime()
        setTimeout(onDone, 700)
      }
    } else {
      playFail()
      setWrong(true)
      setProgress(0)
      setTimeout(() => setWrong(false), 500)
    }
  }

  return (
    <StageShell
      stageNo={1}
      title="Mum Sırası"
      task="Odada 5 sönmüş mum var. Üstlerindeki kitabe, mumların hangi SIRAYLA yakılacağını anlatıyor. Mumları doğru sıraya göre tıkla — yanlış mumu yakarsan hepsi söner."
      hint="Kitabe satırları sırayı direkt söylüyor: 1-ALEV, 2-HAYALET, 3-KARGA, 4-KAPI, 5-AY. Satır satır oku ve mumları o düzende tıkla."
    >
      {/* Kitabe */}
      <div className="rounded-xl border border-[#e0a458]/30 bg-gradient-to-br from-[#e0a458]/8 to-transparent p-5">
        <div className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#e0a458]">Eski Kitabe</div>
        <div className="space-y-1 font-serif text-[15px] leading-7 text-white/85">
          <p>&quot;Beş mum, beş isim, tek bir sıra:</p>
          <p>Önce <b className="text-[#e0a458]">ALEV</b> uyanır — karanlığın ilk kıvılcımı,</p>
          <p>Sonra <b className="text-[#e0a458]">HAYALET</b> süzülür — alevin peşinden,</p>
          <p>Üçüncü <b className="text-[#e0a458]">KARGA</b> bağırır,</p>
          <p>Dördüncü <b className="text-[#e0a458]">KAPI</b> gıcırdar,</p>
          <p>Ve en son <b className="text-[#e0a458]">AY</b> gökyüzüne yükselir.&quot;</p>
        </div>
      </div>

      {/* Mumlar */}
      <div className={`grid grid-cols-3 gap-3 sm:grid-cols-5 ${wrong ? 'animate-[shake_0.4s_ease-in-out]' : ''}`}>
        {CANDLE_DEFS.map((c) => {
          const litIndex = CANDLE_ORDER.indexOf(c.id as (typeof CANDLE_ORDER)[number])
          const lit = litIndex < progress
          return (
            <button
              key={c.id}
              onClick={() => click(c.id)}
              disabled={lit}
              className={`flex flex-col items-center gap-2 rounded-xl border p-4 transition-all duration-300 ${
                lit
                  ? 'border-[#e0a458] bg-[#e0a458]/15 shadow-[0_0_25px_rgba(224,164,88,0.35)]'
                  : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
              }`}
            >
              <div className="relative">
                <span className={lit ? 'text-[#e0a458]' : 'text-white/35'}>{c.icon}</span>
                {lit && (
                  <span className="absolute -top-3 -right-2 text-xs">🔥</span>
                )}
              </div>
              <span className={`text-[11px] font-bold tracking-wider ${lit ? 'text-[#e0a458]' : 'text-white/45'}`}>
                {c.label}
              </span>
              {lit && <Check className="h-3 w-3 text-[#e0a458]" />}
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-white/40">
        <span>Sıra: {progress} / 5 mum yandı</span>
        <button
          onClick={() => setProgress(0)}
          className="flex items-center gap-1 hover:text-white/70"
        >
          <RotateCcw className="h-3 w-3" /> Baştan
        </button>
      </div>
    </StageShell>
  )
}

/* ------------------------------ BÖLÜM 2: GİZLİ RAKAMLAR ------------------------------ */

const OBJECT_DEFS = [
  { id: 'saat', label: 'Duvar Saati', icon: <Clock3 className="h-8 w-8" /> },
  { id: 'tablo', label: 'Yağlı Boya Tablo', icon: <ImageIcon className="h-8 w-8" /> },
  { id: 'sandik', label: 'Eski Sandık', icon: <Archive className="h-8 w-8" /> },
  { id: 'gunluk', label: 'Yıpranmış Günlük', icon: <BookOpen className="h-8 w-8" /> },
]

function StageDigits({ onDone }: { onDone: () => void }) {
  // rastgele 4 haneli kod + rastgele eşya-sıra eşleşmesi
  const [code] = useState<number[]>(() => Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)))
  const [assignment] = useState<number[]>(() => {
    const arr = [0, 1, 2, 3]
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr // arr[objIndex] = position (0-3)
  })
  const [revealed, setRevealed] = useState<Set<string>>(new Set())
  const [entered, setEntered] = useState(['', '', '', ''])
  const [shake, setShake] = useState(false)

  const reveal = (objId: string) => {
    setRevealed((prev) => new Set(prev).add(objId))
  }

  const submit = () => {
    const guess = entered.join('')
    if (guess === code.join('')) {
      playChime()
      setTimeout(onDone, 600)
    } else {
      playFail()
      setShake(true)
      setTimeout(() => setShake(false), 500)
      toast.error('Kasa açılmadı... rakamları ve sıralarını tekrar kontrol et.')
    }
  }

  const objIndex = (id: string) => OBJECT_DEFS.findIndex((o) => o.id === id)

  return (
    <StageShell
      stageNo={2}
      title="Gizli Rakamlar"
      task="Bu odada 4 eşya saklanıyor ve HER BİRİ kasadaki 4 haneli kodun bir rakamını tutuyor. Eşyalara tıkla: her biri hem rakamı hem o rakamın KAÇINCI sırada olduğunu söyleyecek. 4 rakamı topla, kasaya sırasıyla gir."
      hint="4 eşyanın hepsine tıkla. Açılan kâğıtlarda 'Kodun 2. rakamı = 7' gibi ifadeler var; rakamı o sıraya yaz. Boş kalmadıkça kasa açılır."
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {OBJECT_DEFS.map((o) => {
          const isRevealed = revealed.has(o.id)
          const pos = assignment[objIndex(o.id)]
          return (
            <button
              key={o.id}
              onClick={() => reveal(o.id)}
              disabled={isRevealed}
              className={`flex flex-col items-center gap-2 rounded-xl border p-4 transition-all ${
                isRevealed
                  ? 'border-[#e0a458]/60 bg-[#e0a458]/10'
                  : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
              }`}
            >
              <span className={isRevealed ? 'text-[#e0a458]' : 'text-white/40'}>{o.icon}</span>
              <span className={`text-[11px] font-semibold ${isRevealed ? 'text-[#e0a458]' : 'text-white/50'}`}>
                {o.label}
              </span>
              <span className="text-[10px] text-white/35">{isRevealed ? 'kâğıt açıldı' : 'tıkla'}</span>
            </button>
          )
        })}
      </div>

      {/* açılan kâğıtlar */}
      <div className="grid gap-2 sm:grid-cols-2">
        {OBJECT_DEFS.filter((o) => revealed.has(o.id)).map((o) => {
          const pos = assignment[objIndex(o.id)]
          const ord = ['1.', '2.', '3.', '4.'][pos]
          return (
            <div key={o.id} className="flex items-center gap-3 rounded-lg border border-[#e0a458]/25 bg-black/50 px-4 py-3">
              <span className="text-[#e0a458]">{o.icon}</span>
              <p className="text-sm text-white/85">
                <b>{o.label}:</b> Kodun <b className="text-[#e0a458]">{ord} rakamı = {code[pos]}</b>
              </p>
            </div>
          )
        })}
      </div>

      {/* kasa girişi */}
      <div className={`rounded-xl border border-white/15 bg-black/40 p-4 ${shake ? 'animate-[shake_0.4s_ease-in-out]' : ''}`}>
        <div className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-white/70">
          <Key className="h-4 w-4 text-[#e0a458]" /> Kasanın Kilidi
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[0, 1, 2, 3].map((i) => (
            <input
              key={i}
              inputMode="numeric"
              maxLength={1}
              value={entered[i]}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '').slice(0, 1)
                setEntered((prev) => {
                  const next = [...prev]
                  next[i] = v
                  return next
                })
                if (v && e.target.nextElementSibling instanceof HTMLInputElement) {
                  e.target.nextElementSibling.focus()
                }
              }}
              aria-label={`${i + 1}. rakam`}
              className="h-14 w-12 rounded-lg border border-white/20 bg-white/5 text-center font-mono text-2xl font-bold text-white focus:border-[#e0a458] focus:outline-none"
            />
          ))}
          <Button onClick={submit} className="ml-auto bg-[#c1121f] hover:bg-[#a00e19]">
            Kasayı Aç
          </Button>
        </div>
      </div>
    </StageShell>
  )
}

/* ------------------------------- BÖLÜM 3: KİLİT ------------------------------- */

const DIAL_SYMBOLS = [
  { id: 'ay', label: 'AY', icon: <Moon className="h-7 w-7" /> },
  { id: 'gunes', label: 'GÜNEŞ', icon: <Sun className="h-7 w-7" /> },
  { id: 'kafatasi', label: 'KAFATASI', icon: <Skull className="h-7 w-7" /> },
  { id: 'karga', label: 'KARGA', icon: <Bird className="h-7 w-7" /> },
  { id: 'goz', label: 'GÖZ', icon: <Eye className="h-7 w-7" /> },
  { id: 'anahtar', label: 'ANAHTAR', icon: <Key className="h-7 w-7" /> },
]
const TARGET = ['ay', 'kafatasi', 'goz', 'anahtar']

function StageDial({ onDone }: { onDone: () => void }) {
  const [dials, setDials] = useState<number[]>(() => TARGET.map(() => Math.floor(Math.random() * DIAL_SYMBOLS.length)))
  const [shake, setShake] = useState(false)

  const turn = (i: number) => {
    setDials((prev) => {
      const next = [...prev]
      next[i] = (next[i] + 1) % DIAL_SYMBOLS.length
      return next
    })
  }

  const submit = () => {
    const current = dials.map((d) => DIAL_SYMBOLS[d].id)
    if (current.join(',') === TARGET.join(',')) {
      playChime()
      setTimeout(onDone, 600)
    } else {
      playFail()
      setShake(true)
      setTimeout(() => setShake(false), 500)
      toast.error('Kilit direniyor... sembolleri kitabeye göre tekrar çevir.')
    }
  }

  return (
    <StageShell
      stageNo={3}
      title="Döner Kilit"
      task="Karşımdaki kapıda 4 döner kilit var. Kilitlere tıklayarak sembolleri değiştir ve altındaki kitabenin anlattığı SIRAYA getir. Doğru dizilimde 'Kapıyı Aç'a bas."
      hint="Kitabe 4 satır = 4 kilit. Sıra: 1-AY, 2-KAFATASI, 3-GÖZ, 4-ANAHTAR. Her kilidi o sembole gelene kadar tıkla."
    >
      <div className="rounded-xl border border-[#e0a458]/30 bg-gradient-to-br from-[#e0a458]/8 to-transparent p-5">
        <div className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#e0a458]">Kapı Üstü Kitabe</div>
        <div className="space-y-1 font-serif text-[15px] leading-7 text-white/85">
          <p>&quot;Birinci kilide geceyi yöneteni tak: <b className="text-[#e0a458]">AY</b>,</p>
          <p>İkinciye ölümün hatırlatıcısı: <b className="text-[#e0a458]">KAFATASI</b>,</p>
          <p>Üçüncüye hiç uyumayanı: <b className="text-[#e0a458]">GÖZ</b>,</p>
          <p>Ve dördüncüye her kapıyı açan: <b className="text-[#e0a458]">ANAHTAR</b>.&quot;</p>
        </div>
      </div>

      <div className={`grid grid-cols-4 gap-3 ${shake ? 'animate-[shake_0.4s_ease-in-out]' : ''}`}>
        {dials.map((d, i) => {
          const sym = DIAL_SYMBOLS[d]
          return (
            <button
              key={i}
              onClick={() => turn(i)}
              className="flex flex-col items-center gap-2 rounded-xl border border-white/15 bg-gradient-to-b from-white/[0.06] to-transparent p-4 transition-all hover:border-[#e0a458]/50"
            >
              <span className="text-xs text-white/40">Kilit {i + 1}</span>
              <span className="text-[#e8e6e0]">{sym.icon}</span>
              <span className="text-[10px] font-bold tracking-wider text-white/60">{sym.label}</span>
            </button>
          )
        })}
      </div>

      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setDials(TARGET.map(() => Math.floor(Math.random() * DIAL_SYMBOLS.length)))} className="border-white/20 text-white hover:bg-white/10">
          <RotateCcw className="mr-2 h-4 w-4" /> Karıştır
        </Button>
        <Button onClick={submit} className="flex-1 bg-[#c1121f] hover:bg-[#a00e19]">
          <DoorOpen className="mr-2 h-4 w-4" /> Kapıyı Aç
        </Button>
      </div>
    </StageShell>
  )
}

/* --------------------------------- ZAFER EKRANI --------------------------------- */

function Victory({
  durationSec,
  onClose,
}: {
  durationSec: number
  onClose: () => void
}) {
  const [groupName, setGroupName] = useState('')
  const [loading, setLoading] = useState(false)
  const [hintCode, setHintCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const claim = async () => {
    if (groupName.trim().length < 2) {
      toast.error('Grup adı en az 2 karakter olmalı.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/minigame/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupName: groupName.trim(),
          durationSec,
          stageReached: 3,
          solved: true,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.hintCode) throw new Error(data.error || 'fail')
      setHintCode(data.hintCode)
      playChime()
    } catch (e) {
      toast.error('Kod alınamadı, tekrar dene.')
    } finally {
      setLoading(false)
    }
  }

  const copy = async () => {
    if (!hintCode) return
    try {
      await navigator.clipboard.writeText(hintCode)
      setCopied(true)
      toast.success('İpucu kodu kopyalandı')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Kopyalanamadı — kodu elle not al.')
    }
  }

  const mm = String(Math.floor(durationSec / 60)).padStart(2, '0')
  const ss = String(durationSec % 60).padStart(2, '0')

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6">
      <div className="text-center">
        <Trophy className="mx-auto mb-3 h-14 w-14 text-[#e0a458] drop-shadow-[0_0_18px_rgba(224,164,88,0.6)]" />
        <h3 className="font-serif text-2xl font-bold text-[#e8e6e0] sm:text-3xl">Kaçtın!</h3>
        <p className="mt-2 flex items-center justify-center gap-2 text-sm text-white/60">
          <Timer className="h-4 w-4" /> Süren: <b className="text-white">{mm}:{ss}</b> — kayıtlara geçti.
        </p>
      </div>

      {!hintCode ? (
        <div className="space-y-4 rounded-xl border border-[#e0a458]/40 bg-gradient-to-br from-[#e0a458]/10 to-transparent p-6">
          <p className="text-center text-sm leading-relaxed text-white/75">
            Ödülünü almak için grup adını gir — İPUCU KODUN anında oluşturulacak.
          </p>
          <Input
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Grup adı (örn. Karanlık Beşli)"
            className="border-white/20 bg-white/5 text-center text-white placeholder:text-white/30"
            maxLength={60}
          />
          <Button onClick={claim} disabled={loading} className="w-full bg-[#c1121f] py-5 font-bold tracking-wider hover:bg-[#a00e19]">
            <KeyRound className="mr-2 h-5 w-5" />
            {loading ? 'Kod Damgalanıyor...' : 'İPUCU KODUMU AL'}
          </Button>
        </div>
      ) : (
        <>
          <div className="rounded-xl border-2 border-[#e0a458]/60 bg-gradient-to-br from-[#e0a458]/15 to-[#c1121f]/10 p-6 text-center shadow-[0_0_45px_rgba(224,164,88,0.2)]">
            <div className="text-xs font-bold uppercase tracking-[0.3em] text-[#e0a458]">İpucu Kodun</div>
            <code className="mt-3 block rounded-lg border border-[#e0a458]/40 bg-black/60 px-4 py-4 font-mono text-2xl font-bold tracking-[0.25em] text-[#e0a458] sm:text-3xl">
              {hintCode}
            </code>
            <Button onClick={copy} variant="outline" className="mt-3 border-[#e0a458]/50 text-[#e0a458] hover:bg-[#e0a458]/15">
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Kopyalandı' : 'Kodu Kopyala'}
            </Button>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <p className="mb-3 text-sm font-bold uppercase tracking-widest text-white/70">Bu kodu nasıl kullanacaksın?</p>
            <ol className="space-y-2 text-sm leading-relaxed text-white/75">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#c1121f]/20 text-xs font-bold text-[#e0a458]">1</span>
                Oyun gününde, oyun başlamadan önce bu kodu <b className="text-white">oyun masterına</b> göster.
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#c1121f]/20 text-xs font-bold text-[#e0a458]">2</span>
                Master kodu doğrular; oyun içinde <b className="text-white">1 kez ipucu</b> isteyebilirsin.
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#c1121f]/20 text-xs font-bold text-[#e0a458]">3</span>
                Kod <b className="text-white">tek kullanımlıktır</b> — ekran görüntüsü al, kaybetme!
              </li>
            </ol>
            <p className="mt-3 text-xs text-white/40">
              Kodunu unuttursan endişelenme: oyun masterı grup adından admin panelinden doğrulayabilir.
            </p>
          </div>

          <Button onClick={onClose} className="w-full bg-[#c1121f] hover:bg-[#a00e19]">
            Gölgelere Dön
          </Button>
        </>
      )}
    </div>
  )
}

/* --------------------------------- ANA BİLEŞEN --------------------------------- */

export default function MiniGameApp({ open, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>('tutorial')
  const [stage, setStage] = useState(1)
  const startRef = useRef<number>(0)
  const [durationSec, setDurationSec] = useState(0)

  const startGame = () => {
    startRef.current = Date.now()
    setStage(1)
    setPhase('playing')
  }

  const reset = () => {
    setPhase('tutorial')
    setStage(1)
  }

  return (
    <OverlayShell
      open={open}
      onClose={() => {
        onClose()
        setTimeout(reset, 300)
      }}
      title="MİNİ KAÇIŞ OYUNU"
      subtitle="3 bölümü çöz → gerçek oyunda 1 ücretsiz ipucu hakkı kazan"
    >
      {phase === 'tutorial' && <Tutorial onStart={startGame} />}
      {phase === 'playing' && (
        <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
          {stage === 1 && <StageCandles onDone={() => setStage(2)} />}
          {stage === 2 && <StageDigits onDone={() => setStage(3)} />}
          {stage === 3 && (
            <StageDial
              onDone={() => {
                setDurationSec(Math.max(1, Math.round((Date.now() - startRef.current) / 1000)))
                setPhase('won')
              }}
            />
          )}
        </div>
      )}
      {phase === 'won' && <Victory durationSec={durationSec} onClose={onClose} />}
    </OverlayShell>
  )
}
