'use client'

import { useEffect, useState } from 'react'
import { RefreshCw, X } from 'lucide-react'

/**
 * Stale-cache koruması: telefonda günlerce açık kalan sekme (bfcache/WebView)
 * eski JS'i çalıştırmaya devam edebiliyor; kullanıcı "hâlâ bozuk" görüyor.
 * Bu bileşen, sekme öne geldiğinde canlıdaki build kimliğini kontrol eder.
 * Fark varsa önce bir kez otomatik cache-bust yenileme dener; hâlâ eskiyse
 * nazik bir "Yenile" çubuğu gösterir.
 */
const CURRENT = process.env.NEXT_PUBLIC_BUILD_ID || ''

async function hardReload(targetId?: string) {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations()
      await Promise.all(regs.map((r) => r.unregister()))
    }
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.map((k) => caches.delete(k)))
    }
  } catch {
    // önbellek temizliği başarısız olsa da yenilemeyi dene
  }

  const url = new URL(window.location.href)
  url.searchParams.set('_v', String(Date.now()))
  if (targetId) url.searchParams.set('_b', targetId)
  window.location.replace(url.toString())
}

export default function VersionCheck() {
  const [stale, setStale] = useState(false)
  const [targetId, setTargetId] = useState<string>('')

  useEffect(() => {
    if (!CURRENT) return
    let cancelled = false

    const check = async () => {
      try {
        const res = await fetch(`/build-id.json?nocache=${Date.now()}`, {
          cache: 'no-store',
        })
        if (!res.ok) return
        const data = (await res.json()) as { id?: string }
        if (cancelled || !data.id || data.id === CURRENT) return
        // Kullanıcı bu sürümü zaten kapattıysa tekrar rahatsız etme
        if (sessionStorage.getItem('ver-dismissed') === data.id) return

        // Otomatik kurtarma: bir kez cache-bust ile yenilemeyi dene.
        const autoKey = `ver-auto-${data.id}`
        if (!sessionStorage.getItem(autoKey)) {
          sessionStorage.setItem(autoKey, '1')
          await hardReload(data.id)
          return
        }

        setTargetId(data.id)
        setStale(true)
      } catch {
        // sessiz — çevrimdışı vs.
      }
    }

    void check()
    const onVis = () => {
      if (document.visibilityState === 'visible') void check()
    }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', onVis)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', onVis)
    }
  }, [])

  if (!stale) return null

  return (
    <div className="fixed inset-x-3 bottom-3 z-[100] flex items-center gap-3 rounded-xl border border-[#e0a458]/40 bg-[#141010]/95 px-4 py-3 shadow-[0_8px_30px_rgba(0,0,0,0.6)] backdrop-blur-md sm:inset-x-auto sm:right-4">
      <p className="min-w-0 flex-1 text-xs leading-snug text-white/80">
        <span className="font-semibold text-[#e0a458]">Yeni sürüm yayında.</span>{' '}
        En son düzeltmeleri görmek için sayfayı yenile.
      </p>
      <button
        type="button"
        onClick={() => { void hardReload(targetId) }}
        className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#c1121f] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#a00e19]"
      >
        <RefreshCw className="h-3.5 w-3.5" /> Yenile
      </button>
      <button
        type="button"
        aria-label="Kapat"
        onClick={() => {
          try {
            if (targetId) sessionStorage.setItem('ver-dismissed', targetId)
          } catch {}
          setStale(false)
        }}
        className="shrink-0 rounded-md p-1 text-white/40 transition-colors hover:text-white/80"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
