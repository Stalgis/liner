import { useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue } from 'motion/react'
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
  const rotate = useMotionValue(-12)
  const [visible, setVisible] = useState(true)
  const [tabVisible, setTabVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden,
  )

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = typeof IntersectionObserver === 'undefined'
      ? undefined
      : new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer?.observe(el)
    const onVisibility = () => setTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const running = spinning && visible && tabVisible

  useEffect(() => {
    if (!running) return

    const angle = rotate.get() % 360
    const spin = animate(rotate, [angle, angle + 360], {
      duration: 28,
      ease: 'linear',
      repeat: Infinity,
    })
    return () => spin.stop()
  }, [rotate, running])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn('vinyl relative aspect-square rounded-full', className)}
    >
      <motion.div
        className="vinyl-grooves absolute inset-0 rounded-full"
        style={{ rotate }}
      >
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          <circle cx="50" cy="50" r="17.8" fill="#782d20" />
          <circle cx="50" cy="50" r="17.2" fill="var(--color-sello)" />
          <circle cx="50" cy="50" r="15.8" fill="none" stroke="#F2E5CB" strokeOpacity="0.5" strokeWidth="0.3" />
          <circle cx="50" cy="50" r="6.1" fill="none" stroke="#622218" strokeOpacity="0.7" strokeWidth="0.23" />
          <circle cx="50" cy="39.8" r="3.1" fill="none" stroke="#F2E5CB" strokeOpacity="0.95" strokeWidth="0.9" />
          <circle cx="50" cy="39.8" r="1" fill="#F2E5CB" fillOpacity="0.88" />
          <path d="M42.6 55.5h14.8m-12.5 2.4h10.2m-8 2.3h5.8" fill="none" stroke="#F2E5CB" strokeLinecap="round" strokeOpacity="0.73" strokeWidth="0.55" />
          <circle cx="50" cy="50" r="1.5" fill="#21130e" stroke="#55221a" strokeWidth="0.35" />
        </svg>
      </motion.div>
      <div className="vinyl-reflection pointer-events-none absolute inset-0 rounded-full" />
      <div className="vinyl-rim pointer-events-none absolute inset-0 rounded-full" />
    </div>
  )
}
