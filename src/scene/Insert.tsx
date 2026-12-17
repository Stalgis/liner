import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

// La hoja que viene adentro de la funda: papel mate, impreso con tinta.
// Sin textura sobre el texto; solo una luz muy suave desde la lámpara
// (arriba a la izquierda) y la sombra de contacto sobre la mesa.
export function Insert({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'paper relative rounded-[2px] shadow-[0_1px_2px_rgb(0_0_0/0.35),18px_28px_48px_-18px_rgb(0_0_0/0.7)]',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[2px] bg-[linear-gradient(135deg,rgb(255_250_240/0.35),transparent_40%,rgb(40_29_23/0.06))]"
      />
      <div className="relative">{children}</div>
    </div>
  )
}
