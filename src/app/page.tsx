'use client'

import { useCallback, useRef, useState } from 'react'
import CrackOverlay, { type CrackHandle } from '@/components/horror/CrackOverlay'
import Atmosphere from '@/components/horror/Atmosphere'
import WitchFly from '@/components/horror/WitchFly'
import Navbar from '@/components/site/Navbar'
import Hero from '@/components/site/Hero'
import { LegendSection, WhisperSection, ExperienceSection, GallerySection, RitualsSection } from '@/components/site/Sections'
import { SecretsSection } from '@/components/site/Secrets'
import CursedInvite from '@/components/site/CursedInvite'
import WitchHour from '@/components/site/WitchHour'
import { WhisperWall } from '@/components/site/WhisperWall'
import {
  PriceSection,
  ConfrontationSection,
  WhisperersSection,
  FaqSection,
  ShelterSection,
  Footer,
  FloatingWhatsApp,
} from '@/components/site/Closing'
import FortuneApp from '@/components/apps/FortuneApp'
import MiniGameApp from '@/components/apps/MiniGameApp'
import AdminApp from '@/components/apps/AdminApp'
import { SiteSettingsProvider, useSiteSettings } from '@/components/site/SiteSettingsProvider'

type AppKind = 'fortune' | 'game' | 'admin' | null

function SiteShell() {
  const crackRef = useRef<CrackHandle>(null)
  const [activeApp, setActiveApp] = useState<AppKind>(null)
  const { settings } = useSiteSettings()
  const fx = settings.fx

  const triggerCrack = useCallback(
    (x: number, y: number) => {
      if (!fx.crack) return
      crackRef.current?.crackAt(x, y)
    },
    [fx.crack]
  )

  return (
    <div className="relative flex min-h-screen flex-col bg-[#050303] text-[#e8e0d4]">
      {/* sayfa geneli atmosfer: şimşek + sis + korlar — içerik katmanının üstünde, modalların altında */}
      <Atmosphere
        className="pointer-events-none fixed inset-0 z-[45]"
        ambient={fx.ambientLightning}
        intervalSec={fx.lightningSec}
        power={fx.lightningPower}
        showFog={fx.fogEmbers}
      />

      <Navbar onOpenApp={setActiveApp} />

      {/* zaman zaman ekranı süpürgesiyle geçen cadı — içerik üstünde, modalların altında */}
      <WitchFly />

      <main className="relative z-10 flex flex-1 flex-col">
        <Hero onCrack={triggerCrack} />
        <LegendSection />
        <WhisperSection />
        <ExperienceSection />
        <GallerySection />
        <RitualsSection onOpenApp={setActiveApp} />
        <SecretsSection />
        <PriceSection />
        <ConfrontationSection />
        <WhisperersSection />
        <WhisperWall />
        <FaqSection />
        <ShelterSection />
      </main>

      <Footer onOpenAdmin={() => setActiveApp('admin')} />
      <FloatingWhatsApp />

      {/* tam ekran uygulamalar */}
      <FortuneApp open={activeApp === 'fortune'} onClose={() => setActiveApp(null)} />
      <MiniGameApp open={activeApp === 'game'} onClose={() => setActiveApp(null)} />
      <AdminApp open={activeApp === 'admin'} onClose={() => setActiveApp(null)} />

      {/* ekran çatlaması — en üst katman */}
      <CrackOverlay ref={crackRef} />

      {/* lanetli davetiye perdesi — ?davet= ile açılır */}
      <CursedInvite />

      {/* saat 03:33 olayı — kırpılma + gölge + tek seferlik fısıltı */}
      <WitchHour />
    </div>
  )
}

export default function Home() {
  return (
    <SiteSettingsProvider>
      <SiteShell />
    </SiteSettingsProvider>
  )
}
