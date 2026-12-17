import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

// El disco que sale de la funda. Gira lento como ambiente (nunca indica
// reproducción) y se detiene fuera de vista, con la pestaña oculta o si el
// usuario pausó el movimiento. Tres planos:
//   - los surcos y la etiqueta, que giran;
//   - el reflejo de la lámpara, quieto (la luz no gira con el disco);
//   - la sombra, quieta.
// La etiqueta es asimétrica a propósito: el círculo rojo de Liner con una
// marca impresa corrida del centro, así se nota el giro.

interface VinylProps {
  spinning: boolean
  className?: string
}

export function Vinyl({ spinning, className }: VinylProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const [tabVisible, setTabVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden,
  )

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    )
    observer.observe(el)
    const onVisibility = () => setTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const running = spinning && visible && tabVisible

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        'relative aspect-square rounded-full shadow-[0_2px_4px_rgb(0_0_0/0.4),14px_22px_40px_-12px_rgb(0_0_0/0.65)]',
        className,
      )}
    >
      <div
        className="grooves spin-slow absolute inset-0 rounded-full"
        style={{ animationPlayState: running ? 'running' : 'paused' }}
      >
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          <circle cx="50" cy="50" r="16.5" fill="var(--color-sello)" />
          <circle cx="50" cy="50" r="15.6" fill="none" stroke="#F2E5CB" strokeOpacity="0.22" strokeWidth="0.3" />
          {/* La marca impresa, corrida del centro */}
          <circle cx="50" cy="40.5" r="3.2" fill="none" stroke="#F2E5CB" strokeOpacity="0.85" strokeWidth="1.1" />
          <rect x="43" y="56" width="14" height="0.9" rx="0.45" fill="#F2E5CB" fillOpacity="0.7" />
          <rect x="45.5" y="58.6" width="9" height="0.9" rx="0.45" fill="#F2E5CB" fillOpacity="0.45" />
          {/* El agujero central */}
          <circle cx="50" cy="50" r="1.4" fill="#0e0a08" />
        </svg>
      </div>
      {/* El reflejo de la lámpara (arriba a la izquierda), fijo: un brillo
          especular en abanico y el canto iluminado de ese lado */}
      <div className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_270deg,transparent_0deg,rgb(242_229_203/0.12)_30deg,transparent_62deg,transparent_180deg,rgb(242_229_203/0.05)_210deg,transparent_242deg)]" />
      <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_1.5px_1.5px_0_rgb(255_236_210/0.35),inset_-1px_-1px_0_rgb(0_0_0/0.6)]" />
    </div>
  )
}
