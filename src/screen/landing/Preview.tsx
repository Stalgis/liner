import { ArrowUpRight } from 'lucide-react'
import { Sleeve } from '@/components/Sleeve'
import { catalogNumber, dayHeading } from '@/lib/date'
import { EXAMPLE_DATE, EXAMPLE_PICK as pick } from './example'

// La vista del producto en la landing: el mismo disco abierto que ve el
// usuario en la app (sobre + dorso), con un Descubrimiento del día real.
// Muestra frente y dorso a la vez: el contexto antes del play, sin hover.
export function Preview() {
  return (
    <figure
      aria-label={`Ejemplo de Descubrimiento del día: ${pick.album}, de ${pick.artist}`}
      className="rounded-2xl border border-border bg-surface p-6 shadow-[0_1px_2px_rgb(27_26_23/0.06),0_24px_64px_-32px_rgb(27_26_23/0.3)] sm:p-8"
    >
      <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
        <span className="text-[13px] text-subdued">
          {dayHeading(EXAMPLE_DATE)}
        </span>
        <span className="font-mono text-[11px] text-muted">
          {catalogNumber(EXAMPLE_DATE)}
        </span>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:items-center sm:gap-8">
        <Sleeve coverUrl={pick.coverUrl} alt={`Tapa de ${pick.album}`} />
        <div>
          <p className="font-mono text-[11px] text-muted">
            {pick.year} · {pick.genre}
          </p>
          <p className="mt-2 font-serif text-3xl font-medium leading-tight text-foreground">
            {pick.album}
          </p>
          <p className="mt-1 text-[15px] text-subdued">{pick.artist}</p>
          <p className="mt-4 font-serif text-[17px] leading-7 text-foreground">
            {pick.hook}
          </p>
          <span className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-spotify" />
            Escuchar en Spotify
            <ArrowUpRight className="size-3.5 opacity-70" />
          </span>
        </div>
      </div>

      <figcaption className="mt-8 grid gap-2 border-t border-border pt-5 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-6">
        <span className="pt-0.5 text-[13px] font-medium text-subdued">
          Por qué vos
        </span>
        <span className="font-serif text-[15px] leading-6 text-foreground">
          {pick.whyYou}
        </span>
      </figcaption>
    </figure>
  )
}
