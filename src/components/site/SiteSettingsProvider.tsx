'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { DEFAULT_SETTINGS, mergeSettings, type SiteSettings } from '@/lib/site-settings'

interface Ctx {
  settings: SiteSettings
  ready: boolean
}

const SettingsCtx = createContext<Ctx>({ settings: DEFAULT_SETTINGS, ready: false })

/** Site ayarlarını yükleyen ve canlı tutan sağlayıcı — admin kaydında anında yenilenir. */
export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS)
  const [ready, setReady] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/settings', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        setSettings(mergeSettings(data.settings))
      }
    } catch {
      /* ağ hatası — varsayılanlarla devam */
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => {
    void load()
    // admin panel kaydettiğinde site anında güncellenir
    const onUpdate = () => void load()
    window.addEventListener('alkarisi:settings-updated', onUpdate)
    return () => window.removeEventListener('alkarisi:settings-updated', onUpdate)
  }, [load])

  return <SettingsCtx.Provider value={{ settings, ready }}>{children}</SettingsCtx.Provider>
}

/** Mevcut site ayarları — hiçbir yerde çalışır, varsayılanlara düşer. */
export function useSiteSettings(): Ctx {
  return useContext(SettingsCtx)
}
