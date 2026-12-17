import { ArrowUpRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/Logo'
import { Preview } from './landing/Preview'
import { Counter } from '@/scene/Counter'

// Lo que Liner hace, en tres puntos. Los textos siguen el glosario: un
// álbum por día, con sus Liner notes.
const POINTS = [
  {
    title: 'Un álbum por día',
    text: 'Uno solo, elegido a partir de lo que escuchás, que probablemente no conocés. Mañana, otro.',
  },
  {
    title: 'La historia antes del play',
    text: 'Sus Liner notes te cuentan quién es el artista, en qué momento sacó el disco, qué pasaba en el mundo, por qué te lo proponemos y qué escuchar.',
  },
  {
    title: 'Toda la historia de la música',
    text: 'Un día algo recién salido, al otro un clásico o una joya olvidada, siempre cerca de los estilos que ya escuchás.',
  },
]

interface LandingProps {
  onEnter: () => void
}

function Landing({ onEnter }: LandingProps) {
  return (
    <Counter focus="right">
      {/* ---------- FRANJA ---------- */}
      <header className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between px-5 sm:px-8">
        <Logo size={20} />
        <button
          type="button"
          onClick={onEnter}
          className="inline-flex min-h-11 items-center rounded-md px-2 text-sm text-subdued transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Entrar
        </button>
      </header>

      {/* ---------- MOSTRADOR: el primer encuadre ---------- */}
      {/* El texto va en la zona tranquila de la izquierda; la tapa de
          ejemplo, a la derecha, cerca del borde entre la mesa y los
          estantes. Las piezas se pisan a propósito: no son dos columnas. */}
      <section className="relative mx-auto grid w-full max-w-[1280px] items-center gap-10 px-5 pb-12 pt-6 sm:px-8 lg:min-h-[min(calc(92svh-64px),820px)] lg:grid-cols-12 lg:gap-0 lg:pb-10 lg:pt-0">
        <div className="rise-in relative z-10 flex flex-col items-start lg:col-span-5 lg:col-start-1 lg:row-start-1 [text-shadow:0_1px_18px_rgb(18_14_11/0.85)]">
          {/* Una sombra local detrás del texto, no una capa sobre todo el
              local: la foto se sigue viendo alrededor */}
          <div
            aria-hidden="true"
            className="absolute -inset-x-20 -bottom-24 -top-16 -z-10 bg-[radial-gradient(closest-side,rgb(18_14_11/0.72),rgb(18_14_11/0.45)_55%,transparent)]"
          />
          <h1 className="text-balance text-[36px] leading-[1.05] tracking-[-0.015em] sm:text-[50px] lg:text-[60px]">
            Hoy tenemos un disco para vos.
          </h1>
          <p className="mt-6 max-w-[30em] text-[18px] leading-[1.55] text-text">
            Una recomendación por día, elegida a partir de lo que escuchás.
            Con toda la historia que viene adentro.
          </p>
          <div className="mt-9 flex flex-col items-start gap-3 [text-shadow:none]">
            <Button size="lg" onClick={onEnter}>
              Descubrir mi disco
              <ArrowUpRight aria-hidden="true" />
            </Button>
            <p className="relative isolate text-[15px] text-text before:absolute before:-inset-1 before:-z-10 before:bg-sombra/65 before:blur-md [text-shadow:0_0_10px_rgb(18_14_11/0.95),0_0_22px_rgb(18_14_11/0.9)]">
              Te mandamos un enlace a tu email para entrar.
            </p>
          </div>
        </div>

        <div
          className="rise-in relative lg:col-span-7 lg:col-start-6 lg:row-start-1"
          style={{ animationDelay: '120ms' }}
        >
          <Preview />
        </div>
      </section>

      {/* ---------- QUÉ ES: sigue la página, en la sombra de la mesa ---------- */}
      <section className="mx-auto w-full max-w-[1280px] px-5 pb-16 pt-8 sm:px-8 lg:pt-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <h2 className="text-[30px] leading-tight tracking-[-0.01em] sm:text-[40px]">
              No es otra lista de recomendados
            </h2>
            <p className="mt-4 max-w-sm text-[18px] leading-[1.55]">
              Es un viaje guiado por la música: entender de dónde viene un
              disco te hace escucharlo distinto.
            </p>
          </div>

          <ol className="grid gap-8 sm:grid-cols-3 lg:col-span-8">
            {POINTS.map((point, i) => (
              <li key={point.title} className="border-t border-border pt-5">
                <span className="font-mono text-xs text-muted">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-3 text-[22px] leading-tight">{point.title}</h3>
                <p className="mt-2 text-[17px] leading-[1.55]">{point.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- CIERRE ---------- */}
      <section className="mx-auto w-full max-w-[1280px] px-5 pb-16 sm:px-8">
        <div className="flex flex-col items-start gap-6 border-t border-border pt-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[30px] leading-tight tracking-[-0.01em] sm:text-[40px]">
              Empezá por el disco de hoy
            </h2>
            <p className="mt-3 max-w-md text-[18px] leading-[1.55] text-text">
              Creá tu cuenta con tu email y escuchá con contexto.
            </p>
          </div>
          <Button size="lg" onClick={onEnter}>
            Descubrir mi disco
            <ArrowUpRight aria-hidden="true" />
          </Button>
        </div>
      </section>

      {/* ---------- PIE ---------- */}
      <footer className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
        <div className="flex flex-col gap-2 border-t border-border py-6 text-[13px] text-subdued sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-3">
            <Logo size={15} />
            <span>Escuchá con contexto</span>
          </span>
          <span>Discos, tapas y links de Spotify</span>
        </div>
      </footer>
    </Counter>
  )
}

export default Landing
