'use client'

import { useEffect, useState } from 'react'
import { Volume2, VolumeX, Menu, X } from 'lucide-react'
import { isMuted, setMuted, primeAudio } from '@/lib/sound'

type AppKind = 'fortune' | 'game' | 'admin' | null

interface Props {
  onOpenApp: (app: AppKind) => void
}

const LINKS = [
  { label: 'EFSANE', href: '#efsane' },
  { label: 'FISILTI', href: '#fisilti' },
  { label: 'DENEYİM', href: '#deneyim' },
  { label: 'SIRLAR', href: '#sirlar' },
  { label: 'BEDEL', href: '#bedel' },
  { label: 'YÜZLEŞME', href: '#yuzlesme' },
  { label: 'SIĞINAK', href: '#siginak' },
]

export default function Navbar({ onOpenApp }: Props) {
  // HİDRASYON GÜVENLİ: başlangıç değeri sunucuyla birebir aynı (false) olmak
  // zorunda. Lazy init'te localStorage okumak ilk istemci render'ını SSR
  // HTML'inden farklı kılıyordu (aria-label "Sesi kapat" ↔ "Sesi aç" +
  // farklı ikon) → React "Hydration failed" hatası fırlatıyordu. Gerçek
  // tercih hidrasyondan SONRA, effect içinde okunur.
  const [muted, setMutedState] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    // sessize alınmışsa ikonu/etiketi saklanan tercihe eşitle (ilk boyamadan sonra;
    // setState ilk kareye bırakılır — cascade render güvenliği)
    const first = setTimeout(() => setMutedState(isMuted()), 0)
    const onScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      clearTimeout(first)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    setMutedState(next)
    if (!next) primeAudio()
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${
        scrolled
          ? 'border-b border-[#e01e2f]/15 bg-[#050303]/90 backdrop-blur-md'
          : 'bg-transparent'
      }`}
    >
      <nav
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6"
        aria-label="Ana menü"
      >
        {/* Marka */}
        <a href="#" className="group flex items-center gap-2.5">
          <span className="font-display text-lg font-black tracking-[0.22em] text-[#e8e0d4] transition-colors group-hover:text-[#e01e2f] sm:text-xl">
            ALKARISI
          </span>
          <span className="hidden font-mono text-[9px] tracking-[0.3em] text-[#e01e2f]/70 sm:inline">
            KORKU EVİ
          </span>
        </a>

        {/* Masaüstü menü */}
        <div className="hidden items-center gap-5 lg:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="font-mono text-[11px] tracking-[0.18em] text-[#e8e0d4]/55 transition-colors hover:text-[#e01e2f]"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleMute}
            aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e8e0d4]/15 text-[#e8e0d4]/60 transition-colors hover:border-[#e01e2f]/50 hover:text-[#e01e2f]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            onClick={() => {
              primeAudio()
              onOpenApp('fortune')
            }}
            className="hidden h-10 items-center rounded-full border border-[#e8e0d4]/20 px-4 font-mono text-[11px] tracking-[0.15em] text-[#e8e0d4]/75 transition-colors hover:border-[#e01e2f]/60 hover:text-[#e01e2f] sm:flex"
          >
            FAL BAK
          </button>

          <button
            onClick={() => {
              primeAudio()
              onOpenApp('game')
            }}
            className="flex h-10 items-center rounded-full bg-[#e01e2f] px-4 font-mono text-[11px] font-bold tracking-[0.15em] text-white shadow-[0_0_24px_rgba(224,30,47,0.35)] transition-colors hover:bg-[#b01426]"
          >
            MİNİ OYUN
          </button>

          {/* Mobil menü düğmesi */}
          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={menuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e8e0d4]/15 text-[#e8e0d4]/70 lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobil açılır menü */}
      {menuOpen && (
        <div className="border-t border-[#e01e2f]/15 bg-[#050303]/95 backdrop-blur-md lg:hidden">
          <div className="mx-auto grid max-w-7xl gap-1 px-4 py-4 sm:px-6">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 font-mono text-xs tracking-[0.2em] text-[#e8e0d4]/70 transition-colors hover:bg-[#e01e2f]/10 hover:text-[#e01e2f]"
              >
                {l.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
