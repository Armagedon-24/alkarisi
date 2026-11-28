'use client'

/**
 * Minimal zengin metin: **kalın** işaretlerini <strong>'e çevirir.
 * Admin panelinden girilen metinlerde vurgu için kullanılır.
 */
export function Rich({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g)
  return (
    <span className={className}>
      {parts.map((p, i) => (i % 2 === 1 ? <strong key={i}>{p}</strong> : <span key={i}>{p}</span>))}
    </span>
  )
}
