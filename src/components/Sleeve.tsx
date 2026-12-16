import { cn } from '@/lib/utils'

// La tapa del disco como objeto: el sobre con el vinilo asomando por la
// derecha. Es el único lugar de la pantalla con color fuerte (lo pone la
// tapa real); todo lo demás es papel y tinta.
//
// El vinilo tiene en el centro la etiqueta de Liner (el mismo círculo rojo
// del logo). Al cargar, sale un poco del sobre: es la única animación de
// entrada de la pantalla (ver .vinyl-out en app.css).
interface SleeveProps {
  coverUrl: string
  alt: string
  className?: string
}

export function Sleeve({ coverUrl, alt, className }: SleeveProps) {
  return (
    <div className={cn('relative w-full', className)}>
      {/* El vinilo, detrás del sobre */}
      <div
        aria-hidden="true"
        className="vinyl vinyl-out absolute right-0 top-[3%] aspect-square w-[80%] rounded-full"
      >
        <div className="absolute inset-[33%] rounded-full bg-sello">
          <div className="absolute inset-[44%] rounded-full bg-base" />
        </div>
      </div>

      {/* El sobre: la tapa real */}
      <img
        src={coverUrl}
        alt={alt}
        className="relative aspect-square w-[86%] rounded-[3px] bg-elevated object-cover shadow-[0_1px_2px_rgb(27_26_23/0.12),0_16px_40px_-12px_rgb(27_26_23/0.35)]"
      />
    </div>
  )
}
