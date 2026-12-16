import { Button } from '@/components/ui/button'
import { Logo } from '@/components/Logo'
import { Preview } from './landing/Preview'

// Lo que Liner hace, en cuatro puntos. Los textos siguen el glosario: un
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
  {
    title: 'Aprende de vos',
    text: 'Al final dejás tu opinión sobre el disco y se guarda. Así cada día te conoce mejor y afina lo que te propone.',
  },
]

interface LandingProps {
  onEnter: () => void
}

function Landing({ onEnter }: LandingProps) {
  return (
    <div className="min-h-screen">
      {/* ---------- NAV ---------- */}
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 lg:px-8">
        <Logo size={20} />
        <button
          type="button"
          onClick={onEnter}
          className="rounded-md px-2 py-1 text-sm text-subdued transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Entrar
        </button>
      </header>

      {/* ---------- HERO ---------- */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-24 pt-12 lg:min-h-[min(calc(100svh-64px),760px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:px-8 lg:pb-16 lg:pt-8">
        <div className="flex flex-col items-start">
          <h1
            className="rise-in text-balance text-[40px] leading-[1.05] tracking-[-0.015em] sm:text-[56px]"
            style={{ animationDelay: '0ms' }}
          >
            Un álbum por día, con su historia antes del play
          </h1>
          <p
            className="rise-in mt-6 max-w-md text-[17px] leading-7"
            style={{ animationDelay: '80ms' }}
          >
            Liner elige cada día un disco que probablemente no conocés, a
            partir de lo que escuchás, y te cuenta quién lo hizo, en qué
            momento y qué escuchar. Como las viejas liner notes.
          </p>
          <div
            className="rise-in mt-10 flex flex-col items-start gap-3"
            style={{ animationDelay: '160ms' }}
          >
            <Button size="lg" onClick={onEnter}>
              Entrar
            </Button>
            <p className="text-[13px] text-muted">
              Sin contraseñas: te mandamos un link a tu email
            </p>
          </div>
        </div>

        <div className="rise-in" style={{ animationDelay: '240ms' }}>
          <Preview />
        </div>
      </section>

      {/* ---------- QUÉ ES ---------- */}
      <section className="mx-auto max-w-6xl px-6 lg:px-8">
        <div className="grid gap-12 border-t border-border py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div>
            <h2 className="text-4xl leading-tight tracking-[-0.01em]">
              No es otra lista de recomendados
            </h2>
            <p className="mt-4 max-w-sm text-[17px] leading-7">
              Es un viaje guiado por la música: entender de dónde viene un
              disco te hace escucharlo distinto.
            </p>
          </div>

          <ol className="border-t border-border">
            {POINTS.map((point, i) => (
              <li
                key={point.title}
                className="grid grid-cols-[40px_minmax(0,1fr)] gap-4 border-b border-border py-6"
              >
                <span className="pt-1.5 font-mono text-xs text-muted">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="text-2xl leading-tight">{point.title}</h3>
                  <p className="mt-2 max-w-[34em] text-[15px] leading-6">
                    {point.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- CIERRE ---------- */}
      <section className="mx-auto max-w-6xl px-6 lg:px-8">
        <div className="flex flex-col items-start gap-6 border-t border-border py-24 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-4xl leading-tight tracking-[-0.01em]">
              Empezá por el disco de hoy
            </h2>
            <p className="mt-3 max-w-md text-[17px] leading-7">
              Creá tu cuenta con tu email y escuchá con contexto.
            </p>
          </div>
          <Button size="lg" onClick={onEnter}>
            Entrar
          </Button>
        </div>
      </section>

      {/* ---------- PIE ---------- */}
      <footer className="mx-auto max-w-6xl px-6 lg:px-8">
        <div className="flex flex-col gap-2 border-t border-border py-8 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-3">
          <Logo size={15} />
          <span>Escuchá con contexto</span>
        </span>
          <span>Discos, tapas y links de Spotify</span>
        </div>
      </footer>
    </div>
  )
}

export default Landing
