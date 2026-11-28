'use client'

import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface OverlayShellProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
}

/** Tam ekran uygulama kabuğu: ESC ile kapanma, body scroll kilidi, üst bar */
export default function OverlayShell({ open, onClose, title, subtitle, children }: OverlayShellProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#050303]/98 backdrop-blur-md" role="dialog" aria-modal="true" aria-label={title}>
      <header className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h2 className="truncate font-serif text-lg font-bold tracking-widest text-[#e8e6e0] sm:text-xl">
            {title}
          </h2>
          {subtitle && (
            <p className="truncate text-xs text-white/50 sm:text-sm">{subtitle}</p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Kapat"
          className="h-10 w-10 shrink-0 rounded-full border border-white/15 text-white/70 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </Button>
      </header>
      <div className="flex-1 overflow-y-auto safe-overflow">{children}</div>
    </div>
  )
}
