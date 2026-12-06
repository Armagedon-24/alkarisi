'use client'

import { useState, useEffect } from 'react'
import {
  Phone,
  MessageCircle,
  Mail,
  MapPin,
  Ghost,
  Clock3,
  Users,
  Navigation,
  Send,
  Instagram,
  Facebook,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { toast } from 'sonner'
import { primeAudio } from '@/lib/sound'
import { useSiteSettings } from '@/components/site/SiteSettingsProvider'
import { Rich } from '@/components/site/Rich'
import { RewardDialog } from '@/components/site/RewardDialog'

type AppKind = 'fortune' | 'game' | 'admin' | null

/** Ayarlardaki telefonu, bağlantı ve şifreli numaraya çevirir. */
const digits = (phone: string) => phone.replace(/\D/g, '')
/** Yol tarifi bağlantısı — ayarlardaki konum sorgusundan üretir. */
const mapsDir = (q: string) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`

/* =========================== BÖLÜM IV — BEDEL =========================== */

export function PriceSection() {
  const { settings } = useSiteSettings()
  const pr = settings.pricing
  const contact = settings.contact
  const PHONE = contact.phone
  const PHONE_RAW = digits(contact.phone)
  return (
    <section id="bedel" className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6" aria-label="Bedel">
      <div className="mb-12 text-center">
        <p className="font-mono text-[10px] tracking-[0.5em] text-[#e01e2f]/80">{pr.kicker}</p>
        <h2 className="mt-3 font-display text-4xl font-black tracking-[0.08em] text-[#e8e0d4] sm:text-5xl">
          {pr.title}
        </h2>
        <p className="mx-auto mt-4 max-w-xl font-story text-sm italic text-[#e8e0d4]/55 sm:text-base">
          {pr.sub}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {pr.tiers.map((t) => (
          <article
            key={t.name}
            className={`relative flex flex-col rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 ${
              t.popular
                ? 'border-[#e01e2f]/60 bg-gradient-to-b from-[#e01e2f]/10 to-transparent shadow-[0_0_45px_rgba(224,30,47,0.15)]'
                : 'border-[#e8e0d4]/12 bg-white/[0.02] hover:border-[#e01e2f]/40'
            }`}
          >
            {t.popular && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#e01e2f] px-3 py-1 font-mono text-[9px] font-bold tracking-[0.2em] text-white shadow-[0_0_20px_rgba(224,30,47,0.5)]">
                EN ÇOK TERCİH EDİLEN
              </span>
            )}
            <h3 className="font-display text-2xl font-black tracking-wide text-[#e8e0d4]">{t.name}</h3>
            <p className="mt-1 font-mono text-[9px] tracking-[0.3em] text-[#e01e2f]/80">{t.tag}</p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-[#e8e0d4]/10 py-3 font-mono text-[11px] text-[#e8e0d4]/65">
              <span className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#e01e2f]" /> {t.meta[0]}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5 text-[#e01e2f]" /> {t.meta[1]}
              </span>
              <span className="font-mono text-[9px] tracking-[0.2em] text-[#e8e0d4]/40">
                {t.meta[2]}
              </span>
            </div>

            <ul className="mt-4 flex-1 space-y-2.5">
              {t.feats.map((f) => (
                <li key={f} className="flex items-start gap-2.5 font-story text-sm text-[#e8e0d4]/70">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#e01e2f]" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>

            <Button
              asChild
              className={`mt-6 w-full font-bold tracking-wider ${
                t.popular
                  ? 'bg-[#e01e2f] text-white hover:bg-[#b01426]'
                  : 'border border-[#e8e0d4]/20 bg-transparent text-[#e8e0d4]/80 hover:bg-[#e01e2f]/15 hover:text-[#e01e2f]'
              }`}
            >
              <a href={`tel:${PHONE_RAW}`}>BEDELİ ÖĞREN</a>
            </Button>
          </article>
        ))}
      </div>

      {(() => {
        const [noteBefore, ...noteRest] = pr.note.split('{phone}')
        const noteAfter = noteRest.join('{phone}')
        return (
          <p className="mx-auto mt-8 max-w-2xl text-center font-story text-sm italic text-[#e8e0d4]/50">
            {noteBefore}
            <a href={`tel:${PHONE_RAW}`} className="text-[#e01e2f] underline-offset-2 hover:underline">
              {PHONE}
            </a>
            {noteAfter}
          </p>
        )
      })()}
    </section>
  )
}

/* ========================= BÖLÜM V — YÜZLEŞME ========================= */

const HOURS = Array.from({ length: 20 }, (_, i) => {
  const h = (10 + i) % 24
  return `${String(h).padStart(2, '0')}:00`
})

export function ConfrontationSection() {
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', date: '', guests: '4', hour: '20:00', note: '' })
  const { settings } = useSiteSettings()
  const fm = settings.form

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.phone.trim() || !form.date) {
      toast.error('Ad, telefon ve gece alanlarını doldur — Alkarısı eksik bilgiyi sevmez.')
      return
    }
    setSending(true)
    try {
      const res = await fetch('/api/appointment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupName: form.name.trim(),
          phone: form.phone.trim(),
          partySize: Number(form.guests) || 4,
          preferredAt: `${form.date} ${form.hour}`,
          note: form.note.trim(),
        }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Randevu alınamadı')
      setSent(true)
      primeAudio()
      toast.success('Randevun gölgelere bırakıldı. Ekibimiz seni arayacak...')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Randevu alınamadı, tekrar dene.')
    } finally {
      setSending(false)
    }
  }

  const field =
    'h-11 w-full rounded-lg border border-[#e8e0d4]/15 bg-black/40 px-3 text-sm text-[#e8e0d4] placeholder:text-[#e8e0d4]/30 focus-visible:ring-[#e01e2f]/50'
  const label = 'mb-1.5 block font-mono text-[10px] tracking-[0.25em] text-[#e8e0d4]/50'

  return (
    <section id="yuzlesme" className="border-y border-[#e01e2f]/10 bg-black/40 py-24" aria-label="Yüzleşme">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <div className="mb-10 text-center">
          <p className="font-mono text-[10px] tracking-[0.5em] text-[#e01e2f]/80">{fm.kicker}</p>
          <h2 className="mt-3 font-display text-4xl font-black tracking-[0.08em] text-[#e8e0d4] sm:text-5xl">
            {fm.title}
          </h2>
          <p className="mx-auto mt-4 max-w-lg font-story text-sm italic text-[#e8e0d4]/55 sm:text-base">
            {fm.sub}
          </p>
        </div>

        {sent ? (
          <div className="rounded-2xl border border-[#e01e2f]/30 bg-[#e01e2f]/5 p-10 text-center">
            <Ghost className="mx-auto mb-4 h-14 w-14 text-[#e01e2f] animate-floaty" />
            <h3 className="font-display text-2xl font-bold text-[#e8e0d4]">Randevun Alındı</h3>
            <p className="mt-3 font-story text-sm leading-relaxed text-[#e8e0d4]/65">
              {form.name}, {form.date} gecesi saat {form.hour} için {form.guests} kişilik yerin
              gölgelerce not edildi. Telefonun: {form.phone}. Ekibimiz onay için seni arayacak —
              telefonun başında kal. Mini oyun kodunu ve tılsımını o gece getirmeyi unutma.
            </p>
            <Button
              variant="outline"
              onClick={() => setSent(false)}
              className="mt-6 border-[#e8e0d4]/20 text-[#e8e0d4] hover:bg-[#e01e2f]/15 hover:text-[#e01e2f]"
            >
              Yeni Randevu Bırak
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-[#e8e0d4]/12 bg-white/[0.02] p-6 sm:grid-cols-2 sm:p-8">
            <div>
              <label htmlFor="cf-name" className={label}>ADIN</label>
              <Input id="cf-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Adın" className={field} />
            </div>
            <div>
              <label htmlFor="cf-phone" className={label}>TELEFONUN</label>
              <Input id="cf-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="05XX XXX XX XX" className={field} />
            </div>
            <div>
              <label htmlFor="cf-date" className={label}>GECE</label>
              <Input id="cf-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={`${field} [color-scheme:dark]`} />
            </div>
            <div>
              <label htmlFor="cf-guests" className={label}>KİŞİ</label>
              <select id="cf-guests" value={form.guests} onChange={(e) => setForm({ ...form, guests: e.target.value })} className={field}>
                {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cf-hour" className={label}>SAAT</label>
              <select id="cf-hour" value={form.hour} onChange={(e) => setForm({ ...form, hour: e.target.value })} className={field}>
                {HOURS.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cf-note" className={label}>NOT (İSTEĞE BAĞLI)</label>
              <Input id="cf-note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Doğum günü, ilk kez..." className={field} />
            </div>
            <div className="sm:col-span-2">
              <Button
                type="submit"
                disabled={sending}
                className="h-12 w-full bg-[#e01e2f] font-bold tracking-[0.2em] text-white hover:bg-[#b01426] shadow-[0_0_35px_rgba(224,30,47,0.3)] disabled:opacity-60"
              >
                <Ghost className="mr-2 h-4 w-4" />
                {sending ? 'GÖLGELERE GÖNDERİLİYOR...' : 'RANDEVUNU BIRAK'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}

/* ======================== BÖLÜM VI — FISILTCILAR ======================== */

/** Google'ın 4 renkli "G" logosu (inline SVG) */
function GoogleG({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.57 5.57 0 0 1-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.16 7.16 0 0 1 4.89 12c0-.8.14-1.57.38-2.29V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42A11.97 11.97 0 0 0 12 0 11.99 11.99 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  )
}

/** 1-5 yıldız — Google sarısı */
function Stars({ n, className = 'h-4 w-4' }: { n: number; className?: string }) {
  const s = Math.max(1, Math.min(5, Math.round(n || 5)))
  return (
    <span className="flex gap-0.5" aria-label={`${s} yıldız`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className={`${className} ${i <= s ? 'fill-[#fbbc05]' : 'fill-[#e8e0d4]/15'}`}>
          <path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
        </svg>
      ))}
    </span>
  )
}

export function WhisperersSection() {
  const [story, setStory] = useState('')
  const [rewardOpen, setRewardOpen] = useState(false)
  const { settings } = useSiteSettings()
  const ts = settings.testimonials
  const ratingNum = parseFloat(ts.googleRating.replace(',', '.')) || 0
  const hasGoogleBadge = Boolean(ts.googleUrl)
  const directReviewFallback = 'https://g.page/r/CXUF3VwY0kICEBM/review'
  const rawReviewUrl = ts.googleReviewUrl || ts.googleUrl
  const reviewUrl =
    rawReviewUrl && !rawReviewUrl.includes('google.com/search')
      ? rawReviewUrl
      : directReviewFallback

  // admin panelinden eklenen Google yorumları — canlı yüklenir
  const [googleReviews, setGoogleReviews] = useState<
    { id: string; author: string; rating: number; text: string; dateLabel: string }[]
  >([])
  useEffect(() => {
    let alive = true
    fetch('/api/reviews', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { reviews: [] }))
      .then((d) => {
        if (alive && Array.isArray(d.reviews)) setGoogleReviews(d.reviews)
      })
      .catch(() => {
        /* sessizce geç — ayarlardaki sabit yorumlar kalır */
      })
    return () => {
      alive = false
    }
  }, [])

  const send = (e: React.FormEvent) => {
    e.preventDefault()
    if (!story.trim()) {
      toast.error('Hikâyen boş geldi. Karanlık boş mesajları sevmez.')
      return
    }
    setStory('')
    toast.success('Fısıltın alındı. Belki bir gece, birinin kulağına gider...')
  }

  return (
    <section id="fisiltilar" className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6" aria-label="Fısıltılar">
      <div className="mb-12 text-center">
        <p className="font-mono text-[10px] tracking-[0.5em] text-[#e01e2f]/80">{ts.kicker}</p>
        <h2 className="mt-3 font-display text-4xl font-black tracking-[0.08em] text-[#e8e0d4] sm:text-5xl">
          {ts.title}
        </h2>
        <p className="mx-auto mt-4 max-w-xl font-story text-sm italic text-[#e8e0d4]/55 sm:text-base">
          {ts.sub}
        </p>
      </div>

      {/* Google rozeti — puan, yorum sayısı ve bağlantılar */}
      {hasGoogleBadge && (
        <div className="mx-auto mb-10 max-w-2xl rounded-2xl border border-[#e8e0d4]/12 bg-white/[0.03] p-6 text-center sm:p-7">
          <div className="flex items-center justify-center gap-2.5">
            <GoogleG className="h-7 w-7" />
            <span className="font-display text-lg font-bold tracking-wide text-[#e8e0d4]">Google Yorumları</span>
          </div>
          {(ts.googleRating || ts.googleCount) && (
            <div className="mt-4 flex items-center justify-center gap-4">
              {ratingNum > 0 && (
                <span className="font-display text-5xl font-black leading-none text-[#e8e0d4]">
                  {ts.googleRating}
                </span>
              )}
              <div className="text-left">
                <Stars n={ratingNum || 5} />
                {ts.googleCount && (
                  <p className="mt-1 font-mono text-[10px] tracking-[0.25em] text-[#e8e0d4]/50">
                    {ts.googleCount} YORUM
                  </p>
                )}
              </div>
            </div>
          )}
          <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button
              asChild
              variant="outline"
              className="border-[#e8e0d4]/20 bg-transparent text-[#e8e0d4]/85 hover:bg-white/5 hover:text-[#e8e0d4]"
            >
              <a href={ts.googleUrl} target="_blank" rel="noopener noreferrer">
                <GoogleG className="mr-2 h-4 w-4" />
                GOOGLE&apos;DA OKU
              </a>
            </Button>
            <Button
              onClick={() => setRewardOpen(true)}
              className="h-auto bg-[#e01e2f] px-5 py-3 font-bold tracking-wider text-white shadow-[0_0_24px_rgba(224,30,47,0.25)] hover:bg-[#b01426]"
            >
              <Stars n={5} className="mr-2 h-4 w-4 shrink-0" />
              <span className="flex flex-col items-start leading-tight">
                <span className="text-sm sm:text-[15px]">BİZİ PUANLA</span>
                <span className="mt-0.5 text-[11px] font-semibold normal-case tracking-normal text-[#ffd7a0] sm:text-xs">
                  Yorum yap: +3 dk veya 1 ipucu kazan
                </span>
              </span>
            </Button>
          </div>
        </div>
      )}

      <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 [&>*]:mb-5">
        {/* Google yorumları — admin panelinden eklenen canlı kayıtlar */}
        {googleReviews.map((r) => (
          <blockquote
            key={r.id}
            className="break-inside-avoid rounded-2xl border border-[#fbbc05]/25 bg-[#fbbc05]/[0.04] p-6 transition-colors hover:border-[#fbbc05]/50"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <Stars n={r.rating} className="h-3.5 w-3.5" />
              <GoogleG className="h-4 w-4 opacity-80" />
            </div>
            <p className="font-story text-sm leading-relaxed text-[#e8e0d4]/80">&ldquo;{r.text}&rdquo;</p>
            <footer className="mt-4">
              <p className="font-display text-sm font-bold tracking-wide text-[#e8e0d4]">{r.author}</p>
              <p className="mt-0.5 font-mono text-[9px] tracking-[0.3em] text-[#fbbc05]/80">
                GOOGLE YORUMU{r.dateLabel ? ` · ${r.dateLabel.toUpperCase()}` : ''}
              </p>
            </footer>
          </blockquote>
        ))}

        {/* ayarlardaki sabit fısıltılar */}
        {ts.items.map((t) => (
          <blockquote
            key={t.name}
            className="break-inside-avoid rounded-2xl border border-[#e8e0d4]/10 bg-white/[0.02] p-6 transition-colors hover:border-[#e01e2f]/35"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <Stars n={(t as { stars?: number }).stars ?? 5} className="h-3.5 w-3.5" />
              <GoogleG className="h-4 w-4 opacity-70" />
            </div>
            <p className="font-story text-sm leading-relaxed text-[#e8e0d4]/80">
              &ldquo;{t.quote}&rdquo;
            </p>
            <footer className="mt-4">
              <p className="font-display text-sm font-bold tracking-wide text-[#e8e0d4]">{t.name}</p>
              <p className="mt-0.5 font-mono text-[9px] tracking-[0.3em] text-[#e01e2f]/70">
                GOOGLE&apos;DA ANLATTI
              </p>
            </footer>
          </blockquote>
        ))}
      </div>

      {/* deneyimini paylaş */}
      <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-[#e01e2f]/20 bg-gradient-to-b from-[#e01e2f]/6 to-transparent p-6 text-center sm:p-8">
        <h3 className="font-display text-lg font-bold tracking-wide text-[#e8e0d4]">
          {ts.shareTitle}
        </h3>
        <p className="mt-2 font-story text-sm italic text-[#e8e0d4]/55">
          {ts.shareSub}
        </p>
        <form onSubmit={send} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Input
            value={story}
            onChange={(e) => setStory(e.target.value)}
            placeholder="Kapıdan çıkarken ne oldu?"
            aria-label="Deneyimini anlat"
            maxLength={400}
            className="h-11 flex-1 border-[#e8e0d4]/15 bg-black/40 text-sm text-[#e8e0d4] placeholder:text-[#e8e0d4]/30"
          />
          <Button type="submit" className="h-11 bg-[#e01e2f] px-6 font-bold tracking-wider text-white hover:bg-[#b01426]">
            <Send className="mr-2 h-4 w-4" />
            GÖNDER
          </Button>
        </form>
        {hasGoogleBadge && (
          <p className="mt-4 font-mono text-[10px] tracking-[0.2em] text-[#e8e0d4]/40">
            EN GÜZELİ —{' '}
            <a
              href={reviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#e01e2f] underline-offset-2 hover:underline"
            >
              GOOGLE&apos;DA BİZİ PUANLA
            </a>
          </p>
        )}
      </div>

      <RewardDialog
        open={rewardOpen}
        onOpenChange={setRewardOpen}
        googleReviewUrl={reviewUrl}
      />
    </section>
  )
}

/* ========================== SORULAR — SSS ========================== */

export function FaqSection() {
  const { settings } = useSiteSettings()
  const fq = settings.faq
  return (
    <section id="sorular" className="border-y border-[#e01e2f]/10 bg-black/40 py-24" aria-label="Sorular">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="mb-10 text-center">
          <p className="font-mono text-[10px] tracking-[0.5em] text-[#e01e2f]/80">{fq.kicker}</p>
          <h2 className="mt-3 font-display text-4xl font-black tracking-[0.08em] text-[#e8e0d4] sm:text-5xl">
            {fq.title}
          </h2>
          <p className="mx-auto mt-4 max-w-lg font-story text-sm italic text-[#e8e0d4]/55 sm:text-base">
            {fq.sub}
          </p>
        </div>

        <Accordion type="single" collapsible className="space-y-3">
          {fq.items.map((f, i) => (
            <AccordionItem
              key={i}
              value={`faq-${i}`}
              className="rounded-xl border border-[#e8e0d4]/10 bg-white/[0.02] px-5 transition-colors data-[state=open]:border-[#e01e2f]/40"
            >
              <AccordionTrigger className="py-4 text-left hover:no-underline">
                <span className="flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-[#e01e2f]/80">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="font-story text-[15px] font-medium text-[#e8e0d4]">{f.q}</span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-4 pl-8">
                <p className="font-story text-sm leading-relaxed text-[#e8e0d4]/65">{f.a}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}

/* ========================= BÖLÜM VII — SIĞINAK ========================= */

export function ShelterSection() {
  const { settings } = useSiteSettings()
  const sh = settings.shelter
  const contact = settings.contact
  const PHONE = contact.phone
  const PHONE_RAW = digits(contact.phone)
  const WHATSAPP = contact.whatsapp
  const EMAIL = contact.email
  const MAPS = mapsDir(contact.mapsQuery)
  return (
    <section id="siginak" className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6" aria-label="Sığınak">
      <div className="mb-12 text-center">
        <p className="font-mono text-[10px] tracking-[0.5em] text-[#e01e2f]/80">{sh.kicker}</p>
        <h2 className="mt-3 font-display text-4xl font-black tracking-[0.08em] text-[#e8e0d4] sm:text-5xl">
          {sh.title}
        </h2>
        <p className="mx-auto mt-4 max-w-xl font-story text-sm italic text-[#e8e0d4]/55 sm:text-base">
          {sh.sub}
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3 [&>*]:min-w-0">
        {[
          {
            icon: <Phone className="h-6 w-6" />,
            title: 'TELEFON',
            value: PHONE,
            desc: 'Fiyat sor, randevu sor, sadece konuş.',
            href: `tel:${PHONE_RAW}`,
          },
          {
            icon: <MessageCircle className="h-6 w-6" />,
            title: 'WHATSAPP',
            value: 'Fısılda yaz',
            desc: 'Mesajını bırak, hayalet cevaplar.',
            href: WHATSAPP,
          },
          {
            icon: <Mail className="h-6 w-6" />,
            title: 'E-POSTA',
            value: EMAIL,
            desc: 'Uzun mektupları severiz.',
            href: `mailto:${EMAIL}`,
          },
        ].map((c) => (
          <a
            key={c.title}
            href={c.href}
            target={c.href.startsWith('http') ? '_blank' : undefined}
            rel={c.href.startsWith('http') ? 'noopener noreferrer' : undefined}
            className="group min-w-0 rounded-2xl border border-[#e8e0d4]/12 bg-white/[0.02] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#e01e2f]/45"
          >
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#e01e2f]/12 text-[#e01e2f] transition-transform group-hover:scale-110">
              {c.icon}
            </div>
            <p className="font-mono text-[10px] tracking-[0.3em] text-[#e01e2f]/80">{c.title}</p>
            <p className="mt-2 break-words [overflow-wrap:anywhere] font-display text-lg font-bold text-[#e8e0d4]">{c.value}</p>
            <p className="mt-1.5 font-story text-sm italic text-[#e8e0d4]/55">{c.desc}</p>
          </a>
        ))}
      </div>

      {/* adres */}
      <div className="mx-auto mt-6 max-w-2xl rounded-2xl border border-[#e8e0d4]/12 bg-black/30 p-6 text-center">
        <p className="font-mono text-[10px] tracking-[0.35em] text-[#e01e2f]/80">ADRES</p>
        <p className="mt-2 flex items-center justify-center gap-2 font-display text-base font-bold text-[#e8e0d4] sm:text-lg">
          <MapPin className="h-4 w-4 shrink-0 text-[#e01e2f]" />
          {contact.address}
        </p>
        <p className="mt-1.5 font-story text-sm italic text-[#e8e0d4]/55">{contact.hours}</p>
        <Button asChild variant="outline" className="mt-4 border-[#e01e2f]/40 text-[#e01e2f] hover:bg-[#e01e2f]/15">
          <a href={MAPS} target="_blank" rel="noopener noreferrer">
            <Navigation className="mr-2 h-4 w-4" />
            YOL TARİFİ AL
          </a>
        </Button>
      </div>

      {/* harita */}
      <div className="mx-auto mt-6 max-w-2xl overflow-hidden rounded-2xl border border-[#e8e0d4]/12 bg-black/30">
        <div className="flex items-center justify-between border-b border-[#e8e0d4]/10 px-6 py-3">
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.35em] text-[#e01e2f]/80">
            <MapPin className="h-3.5 w-3.5" />
            HARİTA
          </p>
          <a
            href={MAPS}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[10px] tracking-[0.25em] text-[#e8e0d4]/50 transition-colors hover:text-[#e01e2f]"
          >
            BÜYÜK HARİTA →
          </a>
        </div>
        <iframe
          title="Alkarısı Korku Evi konum haritası"
          src={`https://www.google.com/maps?q=${encodeURIComponent(contact.mapsQuery)}&output=embed`}
          className="h-72 w-full sm:h-80"
          style={{ filter: 'invert(0.9) hue-rotate(180deg) grayscale(0.65) contrast(0.92)' }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>

      {/* kapı açık */}
      <div className="mx-auto mt-16 max-w-2xl text-center">
        <h3 className="font-display text-2xl font-black tracking-[0.08em] text-[#e8e0d4] sm:text-3xl">
          {sh.closingTitle}
        </h3>
        <p className="mx-auto mt-4 max-w-xl font-story text-sm leading-relaxed text-[#e8e0d4]/60 sm:text-base">
          {sh.closingText}
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="animate-bloodbreath bg-[#e01e2f] px-8 font-bold tracking-[0.15em] text-white hover:bg-[#b01426]">
            <a href={`tel:${PHONE_RAW}`}>
              <Phone className="mr-2 h-4 w-4" />
              {PHONE}
            </a>
          </Button>
          <p className="font-mono text-[10px] tracking-[0.25em] text-[#e8e0d4]/45">
            {contact.hoursUpper}
          </p>
        </div>
      </div>
    </section>
  )
}

/** Sosyal medya ikonları — ayarlarda adresi girilen platformlar footer'da görünür */
function TikTokIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  )
}

function SocialLinks({ className = '' }: { className?: string }) {
  const { settings } = useSiteSettings()
  const so = settings.social
  const items = [
    { key: 'instagram', href: so.instagram, label: 'Instagram' },
    { key: 'tiktok', href: so.tiktok, label: 'TikTok' },
    { key: 'facebook', href: so.facebook, label: 'Facebook' },
  ].filter((i) => i.href.trim().length > 0)
  if (items.length === 0) return null
  return (
    <div className={`flex items-center justify-center gap-2.5 md:justify-start ${className}`}>
      {items.map((i) => (
        <a
          key={i.key}
          href={i.href.trim()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Alkarısı ${i.label} sayfası`}
          title={i.label}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e8e0d4]/15 text-[#e8e0d4]/60 transition-all duration-300 hover:border-[#e01e2f]/60 hover:text-[#e01e2f] hover:shadow-[0_0_18px_rgba(224,30,47,0.3)]"
        >
          {i.key === 'instagram' && <Instagram className="h-4 w-4" />}
          {i.key === 'tiktok' && <TikTokIcon className="h-4 w-4" />}
          {i.key === 'facebook' && <Facebook className="h-4 w-4" />}
        </a>
      ))}
    </div>
  )
}

/* ================================ FOOTER ================================ */

export function Footer({ onOpenAdmin }: { onOpenAdmin: () => void }) {
  const { settings } = useSiteSettings()
  const ft = settings.footer
  const contact = settings.contact
  const PHONE = contact.phone
  const PHONE_RAW = digits(contact.phone)
  return (
    <footer className="mt-auto border-t border-[#e01e2f]/15 bg-[#020101]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:justify-between">
          {/* marka */}
          <div className="max-w-xs text-center md:text-left">
            <p className="font-display text-2xl font-black tracking-[0.15em] text-[#e8e0d4]">
              {ft.brand}
            </p>
            <p className="mt-2 font-story text-xs italic leading-relaxed text-[#e8e0d4]/50">
              {ft.tagline}
            </p>
            <SocialLinks className="mt-4" />
          </div>

          {/* menü */}
          <nav aria-label="Alt menü" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            {[
              ['EFSANE', '#efsane'],
              ['FISILTI', '#fisilti'],
              ['DENEYIM', '#deneyim'],
              ['BEDEL', '#bedel'],
              ['YÜZLEŞME', '#yuzlesme'],
              ['SIĞINAK', '#siginak'],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="font-mono text-[10px] tracking-[0.25em] text-[#e8e0d4]/45 transition-colors hover:text-[#e01e2f]"
              >
                {label}
              </a>
            ))}
          </nav>

          {/* iletişim */}
          <div className="text-center md:text-right">
            <p className="font-story text-xs text-[#e8e0d4]/50">
              {contact.address} ·{' '}
              <a href={`tel:${PHONE_RAW}`} className="hover:text-[#e01e2f]">
                {PHONE}
              </a>
            </p>
            <p className="mt-1.5 font-mono text-[10px] tracking-[0.2em] text-[#e8e0d4]/35">
              {contact.hours.toUpperCase()}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center gap-3 border-t border-[#e8e0d4]/8 pt-6 text-center">
          <p className="font-mono text-[10px] tracking-[0.18em] text-[#e8e0d4]/35">
            © 2026 ALKARISI KORKU EVİ · TÜM HAKLARI SAKLIDIR
          </p>
          <p className="font-story text-[11px] italic text-[#e01e2f]/60 flicker">
            {ft.warning}
          </p>
          <button
            onClick={onOpenAdmin}
            className="font-mono text-[9px] tracking-[0.3em] text-[#e8e0d4]/15 transition-all duration-500 hover:text-[#e01e2f]/70"
            title="Yalnızca bekçiler bilir"
          >
            GİZLİ GEÇİT
          </button>
        </div>
      </div>
    </footer>
  )
}

/* ==================== SABİT WHATSAPP DÜĞMESİ ==================== */

export function FloatingWhatsApp() {
  const { settings } = useSiteSettings()
  return (
    <a
      href={settings.contact.whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Alkarısı ile konuş (WhatsApp)"
      className="fixed bottom-5 right-5 z-[70] flex h-14 w-14 items-center justify-center rounded-full bg-[#e01e2f] text-white shadow-[0_0_30px_rgba(224,30,47,0.45)] transition-transform hover:scale-110"
    >
      <MessageCircle className="h-6 w-6" />
      <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-[#e01e2f]/30" aria-hidden="true" />
    </a>
  )
}
