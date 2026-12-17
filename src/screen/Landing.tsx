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
    <Counter lightX="68%" lightY="380px">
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

      {/* ---------- MOSTRADOR ---------- */}
      <section className="mx-auto grid w-full max-w-[1280px] items-center gap-12 px-5 pb-16 pt-10 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:pt-16">
        <div className="rise-in flex flex-col items-start">
          <h1 className="text-balance text-[38px] leading-[1.05] tracking-[-0.015em] sm:text-[52px] lg:text-[60px]">
            Un disco por día, elegido para vos.
          </h1>
          <p className="mt-6 max-w-md text-[19px] leading-[1.55] text-text">
            Antes de darle play, conocé la historia que viene adentro.
          </p>
          <div className="mt-9 flex flex-col items-start gap-3">
            <Button size="lg" onClick={onEnter}>
              Entrar
            </Button>
            <p className="text-[15px] text-subdued">
              Sin contraseñas: te mandamos un link a tu email
            </p>
          </div>
        </div>

        <div className="rise-in" style={{ animationDelay: '120ms' }}>
          <Preview />
        </div>
      </section>

      {/* ---------- QUÉ ES: un volante impreso sobre la misma mesa ---------- */}
      <section className="mx-auto w-full max-w-[1280px] px-5 pb-16 sm:px-8">
        <div className="paper grid gap-10 rounded-[2px] px-6 py-10 shadow-[0_1px_2px_rgb(0_0_0/0.35),18px_28px_48px_-18px_rgb(0_0_0/0.7)] sm:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:px-14 lg:py-14">
          <div>
            <h2 className="text-[30px] leading-tight tracking-[-0.01em] sm:text-[40px]">
              No es otra lista de recomendados
            </h2>
            <p className="mt-4 max-w-sm text-[18px] leading-[1.55]">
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
                  <p className="mt-2 max-w-[34em] text-[17px] leading-[1.55]">
                    {point.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- CIERRE ---------- */}
      <section className="mx-auto w-full max-w-[1280px] px-5 pb-16 sm:px-8">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[30px] leading-tight tracking-[-0.01em] sm:text-[40px]">
              Empezá por el disco de hoy
            </h2>
            <p className="mt-3 max-w-md text-[18px] leading-[1.55] text-text">
              Creá tu cuenta con tu email y escuchá con contexto.
            </p>
          </div>
          <Button size="lg" onClick={onEnter}>
            Entrar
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
