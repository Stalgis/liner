import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

// El mostrador: una foto del local (estantes en penumbra, la lámpara arriba
// a la izquierda, el nogal) y, encima, la interfaz. La foto es decorativa,
// fija y del alto del primer encuadre: nunca se estira al largo de la nota.
// Abajo se funde en el nogal en sombra, que sigue como superficie lisa.
//
// Mientras la foto baja (o si falta), queda un fondo café estable: la
// página no salta ni depende de la imagen.
//
// Las fotos viven en public/images/disqueria/ (ver su README).

export type Focus = 'left' | 'center' | 'right'

interface CounterProps {
  children: ReactNode
  // Dónde cae la atención en este encuadre: la foto se corre un poco para
  // que la zona tranquila quede detrás del objeto. La lámpara no se mueve.
  focus?: Focus
  // Encuadre más tranquilo (acceso y formularios): la foto, más apagada.
  calm?: boolean
  className?: string
}

const BASE = '/images/disqueria'

// Encuadre horizontal: la foto se corre según el foco.
const POSITION: Record<Focus, string> = {
  left: 'object-[38%_50%]',
  center: 'object-[50%_50%]',
  right: 'object-[62%_50%]',
}

export function Counter({
  children,
  focus = 'center',
  calm = false,
  className,
}: CounterProps) {
  // Si falla el AVIF (red o navegador), se reintenta solo con WebP; si
  // también falla, queda el café. <picture> no pasa solo a la fuente
  // siguiente cuando la elegida da error.
  const [stage, setStage] = useState<'avif' | 'webp' | 'failed'>('avif')
  const [loaded, setLoaded] = useState(false)
  const failed = stage === 'failed'

  return (
    <div
      className={cn(
        // overflow-x-clip (no hidden): recorta sin crear un contenedor de
        // scroll, así la tapa puede quedar fija (sticky) mientras se lee.
        'relative isolate flex min-h-screen flex-col overflow-x-clip bg-[#1d1410]',
        className,
      )}
    >
      {/* ---- El local ---- */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[max(100svh,640px)] max-h-[1100px]"
      >
        {/* Café estable: el tono de la foto, mientras baja o si falta */}
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#120E0B_0%,#1a120e_24%,#2b1d15_42%,#302018_70%,#1d1410_100%)]" />

        {!failed && (
          <picture key={stage}>
            {stage === 'avif' && (
              <source
                media="(max-width: 767px)"
                type="image/avif"
                srcSet={`${BASE}/movil-720.avif 720w, ${BASE}/movil-1080.avif 1080w`}
                sizes="100vw"
              />
            )}
            <source
              media="(max-width: 767px)"
              type="image/webp"
              srcSet={`${BASE}/movil-720.webp 720w, ${BASE}/movil-1080.webp 1080w`}
              sizes="100vw"
            />
            {stage === 'avif' && (
              <source
                type="image/avif"
                srcSet={`${BASE}/escritorio-1280.avif 1280w, ${BASE}/escritorio-1920.avif 1920w, ${BASE}/escritorio-2560.avif 2560w`}
                sizes="100vw"
              />
            )}
            <source
              type="image/webp"
              srcSet={`${BASE}/escritorio-1280.webp 1280w, ${BASE}/escritorio-1920.webp 1920w, ${BASE}/escritorio-2560.webp 2560w`}
              sizes="100vw"
            />
            <img
              src={`${BASE}/escritorio-1920.webp`}
              alt=""
              width={1920}
              height={1080}
              fetchPriority="high"
              decoding="async"
              onLoad={() => setLoaded(true)}
              onError={() =>
                setStage((st) => (st === 'avif' ? 'webp' : 'failed'))
              }
              data-foto="local"
              className={cn(
                'absolute inset-0 h-full w-full object-cover transition-opacity duration-700',
                POSITION[focus],
                loaded ? 'opacity-100' : 'opacity-0',
                calm && 'brightness-[0.72] saturate-[0.9]',
              )}
            />
          </picture>
        )}

        {/* Arriba, la sala más oscura para que el encabezado se lea */}
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#120E0B]/80 to-transparent" />
        {/* Abajo, la foto se funde en el nogal en sombra */}
        <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-b from-transparent via-[#1d1410]/70 to-[#1d1410]" />
      </div>

      <div className="relative flex flex-1 flex-col">{children}</div>
    </div>
  )
}
