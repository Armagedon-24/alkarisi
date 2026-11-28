'use client'

/**
 * BÖLÜM — KADİM SIRLAR (id: sirlar)
 * Gerçek zamanlı çalışan 6 ritüel kartı:
 *  01 Ay Gözlemi    — gerçek astronomik ay fazı + Alkarısı güç göstergesi
 *  02 Kadim Saat    — sonraki 03:33'e canlı geri sayım (03:33-03:35 arası "O uyandı")
 *  03 Ruh Aynası    — soruya gün boyu sabit kehanet, harf harf çözülen yazı
 *  04 Lanet Testi   — 3 soruluk takke testi, lanet yüzdesi
 *  05 Atmosfer      — WebAudio drone ambiyansı + rastgele fısıltılar
 *  06 Lanetli Davetiye — isimle lanetli link üretimi
 * Hayatta Kalma Sertifikası admin paneline taşındı (Sertifika Stüdyosu):
 * oyun sonrası grup fotoğrafına köşeden mühürlenip Instagram'da paylaşılıyor.
 * Tümü istemci tarafında çalışır; sunucuya bağımlılığı yoktur.
 */

import { useEffect, useRef, useState } from 'react'
import {
  Moon,
  Hourglass,
  Eye,
  Skull,
  Instagram,
  AudioLines,
  RotateCcw,
  Ear,
  Mail,
  Send,
  Copy,
  Check,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import {
  primeAudio,
  playWhoosh,
  playMystic,
  isMuted,
  onMuteChange,
  isDroneOn,
  toggleDrone,
} from '@/lib/sound'
import { useSiteSettings } from '@/components/site/SiteSettingsProvider'
import { DEFAULT_SETTINGS } from '@/lib/site-settings'
import { encodeInvite } from '@/components/site/CursedInvite'

/* ------------------------------- YARDIMCILAR ------------------------------- */

function strHash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/* ------------------------------ 01 · AY GÖZLEMİ ------------------------------ */

const SYNODIC = 29.530588853
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) // 2000-01-06 18:14 UTC — bilinen yeni ay

interface MoonInfo {
  idx: number // 0..8 — 0 yeni ay, 4 dolunay
  illum: number // 0..100 aydınlatma yüzdesi
  power: number // 0..100 Alkarısı gücü
  name: string
  msg: string
}

const MOON_PHASES: { name: string; power: number; msg: string }[] = [
  { name: 'YENİ AY', power: 25, msg: 'En karanlık gece. Alkarısı saklanır — kapılar bugün nispeten sakin.' },
  { name: 'BÜYÜYEN HİLAL', power: 45, msg: 'Ay büyüyor, gölgeler de. O uyanmaya başladı.' },
  { name: 'İLK DÖRDÜN', power: 60, msg: 'Yarı ay. Duvarlardaki silüetler belirginleşiyor.' },
  { name: 'BÜYÜYEN ŞİŞKİN AY', power: 78, msg: 'Ay şişiyor. Bu gece aynalara uzun uzun bakma.' },
  { name: 'DOLUNAY', power: 100, msg: 'DOLUNAY. Alkarısı zirvede. Gelmeye cesaretin var mı?' },
  { name: 'KÜÇÜLEN ŞİŞKİN AY', power: 82, msg: 'Ay küçülüyor ama hâlâ aç. Bedelini toplamaya devam ediyor.' },
  { name: 'SON DÖRDÜN', power: 55, msg: 'Güç azalıyor, yarasalar sarılıyor. Kısa bir nefes payı.' },
  { name: 'KÜÇÜLEN HİLAL', power: 35, msg: 'Ay tükenmek üzere. Fısıltılar kısılıyor — şimdilik.' },
]

function computeMoon(d: Date): MoonInfo {
  const days = (d.getTime() - REF_NEW_MOON) / 86400000
  const age = ((days % SYNODIC) + SYNODIC) % SYNODIC
  const idx = Math.round((age / SYNODIC) * 8) % 8
  const illum = Math.round(((1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2) * 100)
  const p = MOON_PHASES[idx]
  return { idx, illum, power: p.power, name: p.name, msg: p.msg }
}

// faz 4 (dolunay) tam aydınlık; diğerlerinde karanlık disk kaydırılarak faz çizilir
const MOON_OFFSETS: Record<number, number | null> = { 0: 0, 1: -25, 2: -50, 3: -75, 4: null, 5: 75, 6: 50, 7: 25 }

function MoonCard({ now }: { now: Date | null }) {
  const [moon, setMoon] = useState<MoonInfo | null>(null)

  useEffect(() => {
    // hesabı bir sonraki kareye bırak — hidrasyon ve cascade render güvenliği
    const first = setTimeout(() => setMoon(computeMoon(new Date())), 0)
    return () => clearTimeout(first)
  }, [now])

  const off = moon ? MOON_OFFSETS[moon.idx] : 0
  const isFull = moon?.idx === 4

  return (
    <article
      aria-label="Ay gözlemi"
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#e8e0d4]/12 bg-gradient-to-b from-white/[0.04] to-transparent p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#e8e0d4]/35"
    >
      <p className="font-mono text-[9px] tracking-[0.3em] text-[#e8e0d4]/40">RİTÜEL 01</p>
      <div className="mt-3 flex items-center gap-3">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#e8e0d4]/8 text-[#e8e0d4]/85">
          <Moon className="h-6 w-6" />
        </div>
        <h3 className="font-display text-xl font-black tracking-wide text-[#e8e0d4]">AY GÖZLEMİ</h3>
      </div>

      {/* ay diski */}
      <div className="relative mx-auto mt-6 h-28 w-28">
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_38%_35%,#efe7d8,#c9bda6_58%,#8a8170)] shadow-[0_0_45px_rgba(232,224,212,0.28)]" />
        {off !== null && (
          <div
            className="absolute inset-0 rounded-full bg-[#0a0605]"
            style={{ transform: `translateX(${moon ? off : 0}%)` }}
            aria-hidden="true"
          />
        )}
        {isFull && (
          <div
            className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e01e2f] shadow-[0_0_14px_#e01e2f]"
            aria-hidden="true"
          />
        )}
      </div>

      {moon ? (
        <>
          <p className="mt-5 text-center font-mono text-[11px] tracking-[0.3em] text-[#e8e0d4]/75">{moon.name}</p>
          <p className="mt-2 text-center font-story text-sm italic leading-relaxed text-[#e8e0d4]/60">{moon.msg}</p>

          <div className="mt-auto pt-5">
            <div className="mb-2 flex items-center justify-between font-mono text-[9px] tracking-[0.2em] text-[#e8e0d4]/45">
              <span>ALKARISI&apos;NIN GÜCÜ</span>
              <span className="font-bold text-[#e01e2f]">%{moon.power}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-black/50">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#5c0a12] via-[#e01e2f] to-[#ff7a3c] transition-all duration-1000"
                style={{ width: `${moon.power}%` }}
              />
            </div>
            <p className="mt-2 text-center font-mono text-[9px] tracking-[0.2em] text-[#e8e0d4]/35">
              AY AYDINLATMASI %{moon.illum} — GERÇEK ZAMANLI
            </p>
          </div>
        </>
      ) : (
        <div className="mt-auto pt-5 text-center font-mono text-[10px] tracking-[0.25em] text-[#e8e0d4]/35">
          AYA BAKILIYOR...
        </div>
      )}
    </article>
  )
}

/* ------------------------------ 02 · KADİM SAAT ------------------------------ */

function next0333(now: Date) {
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 3, 33, 0)
  if (now.getTime() >= target.getTime() + 2 * 60000) target.setDate(target.getDate() + 1)
  return target
}

function ClockCard({ now }: { now: Date | null }) {
  let diff = 0
  let awakened = false
  if (now) {
    const t = now.getTime()
    const target = next0333(now).getTime()
    awakened = now.getHours() === 3 && now.getMinutes() >= 33 && now.getMinutes() < 35
    diff = awakened ? 0 : Math.max(0, target - t)
  }
  const hh = Math.floor(diff / 3600000)
  const mm = Math.floor((diff % 3600000) / 60000)
  const ss = Math.floor((diff % 60000) / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <article
      aria-label="Kadim saat — 03:33 geri sayımı"
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#e01e2f]/25 bg-gradient-to-b from-[#e01e2f]/8 via-transparent to-[#5c0a12]/10 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#e01e2f]/55 hover:shadow-[0_10px_45px_rgba(224,30,47,0.15)]"
    >
      <p className="font-mono text-[9px] tracking-[0.3em] text-[#e8e0d4]/40">RİTÜEL 02</p>
      <div className="mt-3 flex items-center gap-3">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#e01e2f]/15 text-[#e01e2f]">
          <Hourglass className="h-6 w-6" />
        </div>
        <h3 className="font-display text-xl font-black tracking-wide text-[#e8e0d4]">KADİM SAAT</h3>
      </div>

      {awakened ? (
        <div className="mt-8 flex flex-1 flex-col items-center justify-center text-center">
          <p className="flicker-fast font-display text-3xl font-black tracking-[0.15em] text-[#e01e2f] text-glow-red">
            O UYANDI
          </p>
          <p className="mt-3 font-story text-sm italic text-[#e8e0d4]/65">
            Saat tam 03:33. Kapılar aralandı — ikinci kez çalana kadar konuşma.
          </p>
        </div>
      ) : (
        <div className="mt-8 flex flex-1 flex-col items-center justify-center text-center">
          <p className="font-mono text-[10px] tracking-[0.35em] text-[#e01e2f]/70">SONRAKİ 03:33&apos;E KALAN</p>
          <p className="mt-3 font-display text-4xl font-black tabular-nums tracking-[0.12em] text-[#e8e0d4] sm:text-5xl">
            {now ? `${pad(hh)}:${pad(mm)}:${pad(ss)}` : '--:--:--'}
          </p>
          <p className="mt-4 max-w-[26ch] font-story text-sm italic leading-relaxed text-[#e8e0d4]/55">
            Uyanma saati yaklaştıkça duvarlar incelir. O saatte uyuyanlar rüyasında burayı görür.
          </p>
        </div>
      )}

      <div className="mt-auto pt-5 text-center font-mono text-[9px] tracking-[0.25em] text-[#e8e0d4]/35">
        KAYIT: 03:33 — 03:35 ARASI KAPILAR ARALANIR
      </div>
    </article>
  )
}

/* ------------------------------ 03 · RUH AYNASI ------------------------------ */

const GLYPHS = '░▒▓#%&*XZKQJW'

function MirrorCard() {
  const { settings } = useSiteSettings()
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)
  const [display, setDisplay] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!answer) return
    let revealed = 0
    const iv = setInterval(() => {
      revealed++
      let out = ''
      for (let i = 0; i < answer.length; i++) {
        if (i < revealed) out += answer[i]
        else if (answer[i] === ' ') out += ' '
        else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
      }
      setDisplay(out)
      if (revealed >= answer.length) clearInterval(iv)
    }, 75)
    return () => clearInterval(iv)
  }, [answer])

  const ask = () => {
    const q = question.trim()
    if (q.length < 3) {
      toast.error('Ayna boş sorulara cevap vermez. Bir şey sor.')
      return
    }
    primeAudio()
    playMystic()
    // havuz admin panelinden düzenlenir; boş bırakılırsa varsayılan kehanetler kullanılır
    const pool = settings.secrets.mirrorAnswers.length
      ? settings.secrets.mirrorAnswers
      : DEFAULT_SETTINGS.secrets.mirrorAnswers
    const dayNum = Math.floor(Date.now() / 86400000)
    const pick = pool[(strHash(q.toLocaleLowerCase('tr-TR')) + dayNum) % pool.length]
    setAnswer(pick)
  }

  const reset = () => {
    setAnswer(null)
    setDisplay('')
    setQuestion('')
    inputRef.current?.focus()
  }

  return (
    <article
      aria-label="Ruh aynası"
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#ff7a3c]/25 bg-gradient-to-b from-[#ff7a3c]/8 via-transparent to-[#e01e2f]/8 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#ff7a3c]/50"
    >
      <p className="font-mono text-[9px] tracking-[0.3em] text-[#e8e0d4]/40">RİTÜEL 03</p>
      <div className="mt-3 flex items-center gap-3">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#ff7a3c]/12 text-[#ff7a3c]">
          <Eye className="h-6 w-6" />
        </div>
        <h3 className="font-display text-xl font-black tracking-wide text-[#e8e0d4]">RUH AYNASI</h3>
      </div>

      <p className="mt-4 font-story text-sm leading-relaxed text-[#e8e0d4]/60">
        Aynaya tek bir soru sor. Cevap gün batımına kadar sabittir — gece yarısında ayna silinir.
      </p>

      {answer ? (
        <div className="mt-5 flex flex-1 flex-col">
          <div className="relative flex-1 rounded-xl border border-[#ff7a3c]/25 bg-black/50 p-5">
            <div className="scanlines absolute inset-0 rounded-xl opacity-30" aria-hidden="true" />
            <p className="min-h-[3.5rem] break-words text-center font-story text-base italic leading-relaxed text-[#ff7a3c]">
              “{display}”
            </p>
          </div>
          <p className="mt-2 break-words text-center font-mono text-[9px] tracking-[0.15em] text-[#e8e0d4]/35">
            SORDUN: “{question.trim()}”
          </p>
          <Button
            onClick={reset}
            variant="outline"
            className="mt-4 w-full border-[#e8e0d4]/20 bg-transparent font-mono text-[11px] tracking-[0.15em] text-[#e8e0d4]/75 hover:border-[#ff7a3c]/60 hover:bg-[#ff7a3c]/10 hover:text-[#ff7a3c]"
          >
            <RotateCcw className="mr-2 h-3.5 w-3.5" />
            AYNAYI SİL, YENİ SOR
          </Button>
        </div>
      ) : (
        <div className="mt-5 flex flex-1 flex-col">
          <div className="relative flex-1 rounded-xl border border-[#ff7a3c]/25 bg-black/50 p-5">
            <div className="scanlines absolute inset-0 rounded-xl opacity-30" aria-hidden="true" />
            <p className="flex min-h-[3.5rem] items-center justify-center text-center font-story text-sm italic leading-relaxed text-[#e8e0d4]/40">
              Ayna bulanık... sorunu yansıt.
            </p>
          </div>
          <div className="mt-4 flex gap-2">
            <Input
              ref={inputRef}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') ask()
              }}
              placeholder="Sorunuzu yazın..."
              aria-label="Aynaya sorulacak soru"
              maxLength={80}
              className="h-11 flex-1 border-[#e8e0d4]/15 bg-black/40 text-sm text-[#e8e0d4] placeholder:text-[#e8e0d4]/30"
            />
            <Button
              onClick={ask}
              className="h-11 shrink-0 bg-[#ff7a3c] px-4 font-bold tracking-wider text-black hover:bg-[#e8652a] shadow-[0_0_24px_rgba(255,122,60,0.25)]"
            >
              SOR
            </Button>
          </div>
        </div>
      )}
    </article>
  )
}

/* ------------------------------ 04 · LANET TESTİ ------------------------------ */

const CURSE_QUESTIONS: { q: string; opts: [string, string, string] }[] = [
  {
    q: 'Gecenin 03:03’ünde gözlerin kendiliğinden açılıyor mu?',
    opts: ['HAYIR', 'BAZEN', 'HER GECE'],
  },
  {
    q: 'Aynada arkanda bir silüet görüp döndüğünde yok oluyor mu?',
    opts: ['HAYIR', 'BİR KEZ OLDU', 'HÂLÂ OLUYOR'],
  },
  {
    q: 'Boş bir evde ya da koridorda adının seslendirildiğini duydun mu?',
    opts: ['HAYIR', 'BİR KEZ', 'SIK SIK'],
  },
]

function curseVerdict(total: number) {
  const pct = Math.round((total / 6) * 100)
  if (total <= 1)
    return { pct, label: 'TEMİZ RUH', desc: 'Alkarısı seni henüz fark etmedi. Böyle kalması iyi... ama kalacağı garanti değil.' }
  if (total <= 3)
    return { pct, label: 'FISILTI', desc: 'Kokunu almış. Uykularında kapı sesleri duyabilirsin. Tesadüf değil.' }
  if (total <= 5)
    return { pct, label: 'İŞARETLİ', desc: 'Kapın zaten aralanmış. Bu gece lambayı açık bırak.' }
  return { pct, label: 'ÇAĞRILI', desc: 'Sen zaten bize aitsin. Randevunu al, kaderini erken öğren.' }
}

function CurseCard() {
  const [step, setStep] = useState(0) // 0..2 soru, 3 sonuç
  const [total, setTotal] = useState(0)
  const done = step >= CURSE_QUESTIONS.length
  const v = curseVerdict(total)

  const pick = (pts: number) => {
    primeAudio()
    if (pts >= 2) playWhoosh()
    const next = total + pts
    setTotal(next)
    setStep(step + 1)
  }

  const reset = () => {
    setStep(0)
    setTotal(0)
  }

  return (
    <article
      aria-label="Lanet testi"
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#e01e2f]/25 bg-gradient-to-b from-[#e01e2f]/10 via-transparent to-[#5c0a12]/10 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#e01e2f]/55"
    >
      <p className="font-mono text-[9px] tracking-[0.3em] text-[#e8e0d4]/40">RİTÜEL 04</p>
      <div className="mt-3 flex items-center gap-3">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#e01e2f]/15 text-[#e01e2f]">
          <Skull className="h-6 w-6" />
        </div>
        <h3 className="font-display text-xl font-black tracking-wide text-[#e8e0d4]">LANET TESTİ</h3>
      </div>

      {!done ? (
        <div className="mt-5 flex flex-1 flex-col">
          <p className="font-mono text-[10px] tracking-[0.3em] text-[#e01e2f]/70">
            SORU {step + 1}/{CURSE_QUESTIONS.length}
          </p>
          <p className="mt-3 font-story text-base leading-relaxed text-[#e8e0d4]/85">
            {CURSE_QUESTIONS[step].q}
          </p>
          <div className="mt-auto grid gap-2 pt-5">
            {CURSE_QUESTIONS[step].opts.map((o, i) => (
              <Button
                key={o}
                variant="outline"
                onClick={() => pick(i)}
                className="h-11 w-full justify-center border-[#e8e0d4]/15 bg-black/30 font-mono text-[11px] tracking-[0.2em] text-[#e8e0d4]/75 hover:border-[#e01e2f]/60 hover:bg-[#e01e2f]/15 hover:text-[#e01e2f]"
              >
                {o}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-5 flex flex-1 flex-col">
          <div className="flex items-end justify-between">
            <p className="font-mono text-[10px] tracking-[0.3em] text-[#e01e2f]/70">LANET SEVİYEN</p>
            <p className="font-display text-4xl font-black text-[#e01e2f] text-glow-soft">%{v.pct}</p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#5c0a12] via-[#e01e2f] to-[#ff7a3c] transition-all duration-700"
              style={{ width: `${v.pct}%` }}
            />
          </div>
          <p className="mt-4 font-mono text-sm font-bold tracking-[0.3em] text-[#e8e0d4]">{v.label}</p>
          <p className="mt-2 font-story text-sm italic leading-relaxed text-[#e8e0d4]/60">{v.desc}</p>
          <Button
            onClick={reset}
            variant="outline"
            className="mt-auto w-full border-[#e8e0d4]/20 bg-transparent font-mono text-[11px] tracking-[0.15em] text-[#e8e0d4]/75 hover:border-[#e01e2f]/60 hover:bg-[#e01e2f]/10 hover:text-[#e01e2f]"
          >
            <RotateCcw className="mr-2 h-3.5 w-3.5" />
            TESTİ TEMİZLE
          </Button>
        </div>
      )}
    </article>
  )
}

/* --------------------------- 06 · KARANLIK ATMOSFER --------------------------- */

function AtmosphereCard() {
  const { settings } = useSiteSettings()
  const [drone, setDrone] = useState(false)
  const lastWhisper = useRef(-1)

  useEffect(() => {
    const first = setTimeout(() => setDrone(isDroneOn()), 0)
    // site sessiz moduna alınırsa drone da kapanır
    const off = onMuteChange((m) => {
      if (m && isDroneOn()) toggleDrone()
      setDrone(isDroneOn())
    })
    return () => {
      clearTimeout(first)
      off()
    }
  }, [])

  const flipDrone = () => {
    primeAudio()
    if (!drone && isMuted()) {
      toast.error('Ses tamamen kapalı. Önce sağ üstteki sessizlik düğmesini aç.')
      return
    }
    const next = toggleDrone()
    setDrone(next)
    if (next) toast('Karanlık atmosfer açıldı.', { description: 'Duvardan gelen uğultu artık seninle.' })
  }

  const whisper = () => {
    primeAudio()
    playWhoosh()
    // havuz admin panelinden düzenlenir; boş bırakılırsa varsayılan fısıltılar kullanılır
    const pool = settings.secrets.whispers.length
      ? settings.secrets.whispers
      : DEFAULT_SETTINGS.secrets.whispers
    let i = Math.floor(Math.random() * pool.length)
    if (i === lastWhisper.current) i = (i + 1) % pool.length
    lastWhisper.current = i
    toast(pool[i], {
      description: '— Karanlığın içinden bir fısıltı',
      duration: 6500,
    })
  }

  return (
    <article
      aria-label="Karanlık atmosfer"
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#e8e0d4]/12 bg-gradient-to-b from-white/[0.04] to-transparent p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#e01e2f]/40"
    >
      <p className="font-mono text-[9px] tracking-[0.3em] text-[#e8e0d4]/40">RİTÜEL 05</p>
      <div className="mt-3 flex items-center gap-3">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#e8e0d4]/8 text-[#e8e0d4]/85">
          <AudioLines className="h-6 w-6" />
        </div>
        <h3 className="font-display text-xl font-black tracking-wide text-[#e8e0d4]">KARANLIK ATMOSFER</h3>
      </div>

      <p className="mt-4 font-story text-sm leading-relaxed text-[#e8e0d4]/60">
        Duvardan süzülen düşük uğultuyu aç — evin derinliklerinden gelen nefes, sayfada kaldığın sürece devam eder.
        Kulak verdiğinde karanlık da sana fısıldar.
      </p>

      <div className="mt-auto grid gap-2 pt-5">
        <Button
          onClick={flipDrone}
          aria-pressed={drone}
          className={`h-11 w-full font-bold tracking-wider ${
            drone
              ? 'bg-[#e01e2f] text-white shadow-[0_0_30px_rgba(224,30,47,0.35)] hover:bg-[#b01426]'
              : 'bg-black/40 text-[#e8e0d4]/80 border border-[#e8e0d4]/20 hover:border-[#e01e2f]/60 hover:bg-[#e01e2f]/15 hover:text-[#e01e2f]'
          }`}
        >
          <AudioLines className="mr-2 h-4 w-4" />
          {drone ? 'UĞULTUYU KES' : 'UĞULTUYU AÇ'}
        </Button>
        <Button
          onClick={whisper}
          variant="outline"
          className="h-11 w-full border-[#e8e0d4]/20 bg-transparent font-mono text-[11px] tracking-[0.2em] text-[#e8e0d4]/75 hover:border-[#ff7a3c]/60 hover:bg-[#ff7a3c]/10 hover:text-[#ff7a3c]"
        >
          <Ear className="mr-2 h-4 w-4" />
          KULAK VER
        </Button>
      </div>

      {drone && (
        <p className="mt-3 text-center font-mono text-[9px] tracking-[0.25em] text-[#e01e2f]/70">
          UĞULTU AKTİF — SEKMEDEN AYRILMA, O AYRILMAZ
        </p>
      )}
    </article>
  )
}


/* --------------------------- 06 · LANETLİ DAVETİYE --------------------------- */

/**
 * İsim yazılır, lanetli link üretilir. Linki açan arkadaşın ekranı kararır ve
 * "AD, SENİ BEKLİYOR..." kişisel korkutması oynar (CursedInvite perdesi).
 * Ad yalnızca linkin İÇİNDE kodlanır — sunucuya hiçbir şey gitmez.
 */
function InviteCard() {
  const [name, setName] = useState('')
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)

  const generate = () => {
    const n = name.trim().replace(/\s+/g, ' ')
    if (n.length < 2) {
      toast.error('Bir isim yaz — lanet isimsiz tutulmaz.')
      return
    }
    primeAudio()
    playMystic()
    const url = `${window.location.origin}/?davet=${encodeInvite(n)}`
    setLink(url)
  }

  const copy = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      toast.success('Lanetli link kopyalandı')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Kopyalanamadı — linki elle seç.')
    }
  }

  const upper = name.trim().toLocaleUpperCase('tr-TR')

  return (
    <article
      id="davetiye-karti"
      aria-label="Lanetli davetiye ritüeli"
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#e01e2f]/25 bg-gradient-to-b from-[#e01e2f]/8 via-transparent to-[#ff7a3c]/8 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#e01e2f]/55 hover:shadow-[0_10px_45px_rgba(224,30,47,0.15)]"
    >
      <p className="font-mono text-[9px] tracking-[0.3em] text-[#e8e0d4]/40">RİTÜEL 06</p>
      <div className="mt-3 flex items-center gap-3">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#e01e2f]/15 text-[#e01e2f]">
          <Mail className="h-6 w-6" />
        </div>
        <h3 className="font-display text-xl font-black tracking-wide text-[#e8e0d4]">LANETLİ DAVETİYE</h3>
      </div>

      <p className="mt-4 font-story text-sm leading-relaxed text-[#e8e0d4]/60">
        Birinin adını yaz, lanetli linki üret. Linki açan kişinin ekranı kararır ve kendi adıyla
        korkutulur: <span className="font-story italic text-[#ff7a3c]">“{upper || 'ELİF'}, seni bekliyor...”</span>
      </p>

      {!link ? (
        <div className="mt-auto grid gap-2 pt-5">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 24))}
            onKeyDown={(e) => e.key === 'Enter' && generate()}
            placeholder="Kurbanın adı..."
            aria-label="Davet edilecek kişinin adı"
            maxLength={24}
            className="h-11 border-[#e8e0d4]/15 bg-black/40 text-sm text-[#e8e0d4] placeholder:text-[#e8e0d4]/30"
          />
          <Button
            onClick={generate}
            className="h-11 w-full bg-[#c1121f] font-bold tracking-wider text-white shadow-[0_0_24px_rgba(193,18,31,0.3)] hover:bg-[#a00e19]"
          >
            <Send className="mr-2 h-4 w-4" />
            LANETLİ LİNK ÜRET
          </Button>
        </div>
      ) : (
        <div className="mt-auto grid gap-2 pt-5">
          <div className="flex gap-2">
            <Input
              readOnly
              value={link}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Üretilen lanetli link"
              className="h-11 flex-1 border-[#e01e2f]/35 bg-black/60 font-mono text-[11px] text-[#ff7a3c]"
            />
            <Button
              onClick={copy}
              variant="outline"
              className="h-11 shrink-0 border-[#e01e2f]/50 px-3 text-[#e01e2f] hover:bg-[#e01e2f]/15"
              aria-label="Linki kopyala"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Sana bir lanet bıraktım... ${upper} seni bekliyor. Açarsan senin de sıran gelir: ${link}`,
            )}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 w-full items-center justify-center rounded-md border border-[#e8e0d4]/20 bg-transparent font-mono text-[11px] tracking-[0.2em] text-[#e8e0d4]/75 transition-colors hover:border-[#e01e2f]/60 hover:bg-[#e01e2f]/10 hover:text-[#e01e2f]"
          >
            WHATSAPP'TEN DUYUR
          </a>
          <Button
            onClick={() => {
              setLink('')
              setName('')
            }}
            variant="ghost"
            className="h-9 w-full font-mono text-[10px] tracking-[0.2em] text-[#e8e0d4]/40 hover:bg-transparent hover:text-[#e8e0d4]/70"
          >
            <RotateCcw className="mr-1.5 h-3 w-3" />
            BAŞKA BİRİNİ LANETLE
          </Button>
        </div>
      )}

      <p className="mt-3 text-center font-mono text-[9px] tracking-[0.2em] text-[#e8e0d4]/35">
        AD YALNIZCA LİNKİN İÇİNDE TAŞINIR — KAYIT YOK, İZ YOK
      </p>
    </article>
  )
}

/* ------------------------------ BÖLÜM KABUĞU ------------------------------ */

export function SecretsSection() {
  // canlı saat — hidrasyon güvenliği için mount sonrası başlar
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0)
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => {
      clearInterval(t)
      clearTimeout(first)
    }
  }, [])

  return (
    <section id="sirlar" className="relative overflow-hidden py-24" aria-label="Kadim sırlar">
      <div className="pointer-events-none absolute -right-40 top-24 h-96 w-96 rounded-full bg-[#e01e2f]/5 blur-[120px]" />
      <div className="pointer-events-none absolute -left-40 bottom-24 h-96 w-96 rounded-full bg-[#ff7a3c]/4 blur-[120px]" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-12 text-center">
          <p className="font-mono text-[10px] tracking-[0.5em] text-[#e01e2f]/80">YALNIZCA GECE YARISI AÇILIR</p>
          <h2 className="mt-3 font-display text-3xl font-black tracking-[0.08em] text-[#e8e0d4] sm:text-4xl">
            KADİM SIR<span className="text-[#e01e2f] text-glow-red">LAR</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl font-story text-sm italic text-[#e8e0d4]/55 sm:text-base">
            Fal baktırdın, oyunu oynadın. Şimdi daha derine in: bu ritüeller gerçek zamanlı çalışır ve her
            ziyaretçide farklı sonuç verir.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
          <MoonCard now={now} />
          <ClockCard now={now} />
          <MirrorCard />
          <CurseCard />
          <AtmosphereCard />
          <InviteCard />
        </div>

        {/* hızlı bilgi şeridi */}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#e8e0d4]/10 bg-white/[0.02] px-6 py-4 text-center sm:flex-row sm:gap-6">
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.15em] text-[#e8e0d4]/55">
            <Moon className="h-4 w-4 text-[#e8e0d4]/70" />
            DOLUNAY&apos;DA GÜÇ ZİRVEDE
          </p>
          <span className="hidden h-4 w-px bg-[#e8e0d4]/15 sm:block" aria-hidden="true" />
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.15em] text-[#e8e0d4]/55">
            <Hourglass className="h-4 w-4 text-[#e01e2f]" />
            03:33&apos;TE KAPILAR ARALANIR
          </p>
          <span className="hidden h-4 w-px bg-[#e8e0d4]/15 sm:block" aria-hidden="true" />
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.15em] text-[#e8e0d4]/55">
            <Instagram className="h-4 w-4 text-[#ff7a3c]" />
            SAĞ DÖNENLERİN KARESİ SERTİFİKALI — INSTAGRAM&apos;DA PAYLAŞILIR
          </p>
        </div>
      </div>
    </section>
  )
}
