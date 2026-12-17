import { useState } from 'react'
import { cn } from '@/lib/utils'

// La funda: la tapa real del disco, como objeto de cartón mate. Si la imagen
// tarda o falla, debajo queda una funda tipográfica con el título y el
// artista, con las mismas medidas: el enlace y la página no esperan a la
// imagen.

interface RecordSleeveProps {
  coverUrl: string
  title: string
  artist: string
  alt: string
  className?: string
}

export function RecordSleeve({
  coverUrl,
  title,
  artist,
  alt,
  className,
}: RecordSleeveProps) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  return (
    <div
      className={cn(
        'relative aspect-square overflow-hidden rounded-[2px] bg-[#e4d3b2] [container-type:inline-size]',
        className,
      )}
    >
      {/* La funda tipográfica, siempre debajo */}
      <div className="absolute inset-0 flex flex-col justify-between p-[8%] text-tinta">
        <span aria-hidden="true" className="size-[9%] rounded-full bg-sello" />
        <div>
          <p className="font-serif text-[clamp(18px,7cqw,34px)] leading-tight text-tinta [overflow-wrap:anywhere]">
            {title}
          </p>
          <p className="mt-1 text-[13px] text-[#5A4636]">{artist}</p>
        </div>
      </div>

      {!failed && (
        <img
          src={coverUrl}
          alt={alt}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            'absolute inset-0 h-full w-full object-cover transition-opacity duration-300',
            loaded ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}
      {failed && <span className="sr-only">{alt}</span>}

      {/* Cartón: un filo apenas más claro y el desgaste de los cantos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[2px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),inset_0_0_14px_rgb(40_29_23/0.25)]"
      />
    </div>
  )
}
