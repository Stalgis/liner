import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Insert } from '@/scene/Insert'
import { ArrowUpRight, Pause, Play, RefreshCw } from 'lucide-react'
import type { DailyPick, Track } from '../types'
import { Button } from '@/components/ui/button'
import { LogoMark } from './Logo'
import { Tracklist } from './Tracklist'
import { DiscoveryScene } from '@/scene/DiscoveryScene'
import type { Net } from '@/scene/phase'
import { useMotionPref } from '@/scene/useMotionPref'
import { WAITING_STEP_MS, waitingPhrase } from '@/lib/espera'
import { untilMidnightText } from '@/lib/date'
import { safeHttpsUrl } from '@/lib/url'

// Lo que se ve del Descubrimiento: el encabezado (día y catálogo) y la escena
// del mostrador con lo impreso en la hoja. No carga nada: recibe el estado
// de red. Así lo usan el Descubrimiento del día real y los datos de prueba.

// Las cinco partes de las Liner notes, en el orden en que se leen. La última
// cierra la nota, destacada.
const NOTES: { key: keyof DailyPick; label: string }[] = [
  { key: 'artistStory', label: 'Sobre el artista' },
  { key: 'albumMoment', label: 'El momento del disco' },
  { key: 'worldContext', label: 'Qué pasaba en el mundo' },
  { key: 'whyYou', label: 'Por qué vos' },
]
const CLOSING: { key: keyof DailyPick; label: string } = {
  key: 'listenFor',
  label: 'Prestá atención a',
}

interface DiscoveryViewProps {
  // Textos de la edición: el día y su número de catálogo.
  heading: string
  catalog: string
  net: Net
  pick: DailyPick | null
  error: string | null
  onRetry: () => void
  // Texto del botón del aviso de error. Por defecto "Reintentar"; cuando la
  // conexión con Spotify venció, "Reconectar Spotify".
  retryLabel?: string
  // Solo para datos de prueba.
  initialTracks?: Track[]
}

export function DiscoveryView({
  heading,
  catalog,
  net,
  pick,
  error,
  onRetry,
  retryLabel = 'Reintentar',
  initialTracks,
}: DiscoveryViewProps) {
  const motionPref = useMotionPref()

  const announce =
    net === 'ready' && pick
      ? `Tu disco: ${pick.album}, de ${pick.artist}.`
      : net === 'error'
        ? 'No pudimos armar tu disco.'
        : 'Buscando tu disco…'

  return (
    <section className="flex flex-col gap-8 lg:gap-12">
      <div className="relative isolate flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 before:pointer-events-none before:absolute before:-inset-x-5 before:-inset-y-2 before:-z-10 before:bg-sombra/75 before:blur-md">
        <p className="text-[15px] text-subdued">{heading}</p>
        <div className="flex items-baseline gap-5">
          {!motionPref.reduced && (
            <button
              type="button"
              onClick={motionPref.togglePaused}
              aria-pressed={motionPref.paused}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-[13px] text-text transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {motionPref.paused ? (
                <Play aria-hidden="true" className="size-3.5" />
              ) : (
                <Pause aria-hidden="true" className="size-3.5" />
              )}
              {motionPref.paused ? 'Reanudar movimiento' : 'Pausar movimiento'}
            </button>
          )}
          <p className="font-mono text-xs text-subdued">{catalog}</p>
        </div>
      </div>

      <DiscoveryScene
        net={net}
        still={motionPref.still}
        announce={announce}
        sleeve={
          pick
            ? {
                // Solo una tapa https: si no, queda la funda tipográfica.
                coverUrl: safeHttpsUrl(pick.coverUrl) ?? '',
                title: pick.album,
                artist: pick.artist,
                alt: `Tapa de ${pick.album}, de ${pick.artist}`,
              }
            : null
        }
        waiting={<Waiting still={motionPref.still} />}
        failure={
          // El aviso va impreso en una hoja: sobre la madera no se lee.
          <motion.div initial={motionPref.still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <Insert className="max-w-md p-6 sm:p-8">
              <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Liner · Una nota para vos</p>
              <h1 className="text-[30px] leading-tight sm:text-[36px]">
                Hoy no pudimos armar tu disco
              </h1>
              <p className="mt-4 text-[17px] leading-[1.55]">{error}</p>
              <Button className="mt-6" variant="outline" size="lg" onClick={onRetry}>
                <RefreshCw />
                {retryLabel}
              </Button>
            </Insert>
          </motion.div>
        }
        insert={
          pick && (
            <InsertContent pick={pick} heading={heading} catalog={catalog} />
          )
        }
        back={
          pick && (
            <Tracklist
              spotifyUrl={pick.spotifyUrl}
              artist={pick.artist}
              initialTracks={initialTracks}
            />
          )
        }
      />
    </section>
  )
}

// Mientras se busca. Sin porcentajes: solo lo que pasa en la disquería, una
// frase cada pocos segundos. Si tarda, se dice.
// El lector de pantalla no escucha cada frase: el anuncio único de la escena
// ya dice "Buscando tu disco…", y este texto no es una región viva.
function Waiting({ still }: { still: boolean }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    // Quieto: no hace falta reloj, la frase queda fija.
    if (still) return
    const start = Date.now()
    const id = window.setInterval(() => setElapsed(Date.now() - start), WAITING_STEP_MS)
    return () => window.clearInterval(id)
  }, [still])

  const phrase = waitingPhrase(elapsed, still)
  // En computadoras bajas (hasta 900 px de alto) la batea ocupa casi toda la
  // altura y el texto, que va debajo, quedaba cortado por el borde. Ahí la
  // frase va más chica y más ancha (entra en un renglón) y sube al hueco que
  // queda entre la batea y el texto (12 % de la funda; sube 10 %).
  return (
    <div className="max-w-md text-center [text-shadow:0_1px_12px_rgb(18_14_11/0.9)] lg:[@media(max-height:900px)]:max-w-xl lg:[@media(max-height:900px)]:-translate-y-[calc(var(--sleeve)*0.1)]">
      <motion.p
        key={phrase}
        initial={still ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="font-serif text-[26px] leading-tight text-text sm:text-[30px] lg:[@media(max-height:900px)]:text-[22px]"
      >
        {phrase}
      </motion.p>
      <SlowNote />
    </div>
  )
}

function SlowNote() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setSlow(true), 8000)
    return () => window.clearTimeout(id)
  }, [])
  return (
    <p
      className={
        'mt-3 text-[17px] leading-[1.55] text-text transition-opacity duration-300 ' +
        (slow ? 'opacity-100' : 'opacity-0')
      }
    >
      Seguimos preparando tus notas.
    </p>
  )
}

// Lo impreso en la hoja: arriba del pliegue, lo que hace falta para decidir
// (álbum, artista, año, género, gancho y la acción); abajo, la nota.
function InsertContent({
  pick,
  heading,
  catalog,
}: {
  pick: DailyPick
  heading: string
  catalog: string
}) {
  // El link sale del backend o de lo guardado en el navegador: si no es
  // https (por ejemplo, un `javascript:`), no se muestra el botón.
  const listenUrl = safeHttpsUrl(pick.spotifyUrl)
  return (
    <article>
      <header className="px-6 pb-8 pt-6 sm:px-10 sm:pb-10 sm:pt-7">
        {/* La edición: la marca de Liner, el catálogo y la fecha */}
        <div className="flex items-center gap-2 border-b border-border pb-3 font-mono text-[11px] text-muted">
          <span className="inline-flex size-7 items-center justify-center rounded-full border border-sello-ink text-sello-ink"><LogoMark size={12} /></span>
          <span>{catalog}</span>
          <span aria-hidden="true">·</span>
          <span>{heading}</span>
        </div>
        <p className="mt-5 font-mono text-xs text-muted">
          {pick.year} · {pick.genre}
        </p>
        <h1 className="mt-3 text-[30px] leading-[1.08] tracking-[-0.01em] [overflow-wrap:anywhere] sm:text-[42px] lg:text-[52px]">
          {pick.album}
        </h1>
        <p className="mt-2 text-lg text-subdued">{pick.artist}</p>

        <p className="mt-6 max-w-[34em] font-serif text-[20px] leading-[1.5] text-text sm:text-[22px]">
          {pick.hook}
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          {listenUrl && (
            <a
              href={listenUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-[background-color,transform] duration-150 ease-out-liner hover:bg-primary/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98]"
            >
              <span aria-hidden="true" className="size-2 rounded-full bg-spotify" />
              Escuchar en Spotify
              <ArrowUpRight aria-hidden="true" className="size-4 opacity-70" />
            </a>
          )}
          {/* Atajos en mobile, donde la página queda larga */}
          <nav aria-label="En esta página" className="flex gap-4 lg:hidden">
            <a href="#notas" className="inline-flex min-h-11 items-center text-[15px] text-subdued underline underline-offset-4">
              Notas
            </a>
            <a href="#canciones" className="inline-flex min-h-11 items-center text-[15px] text-subdued underline underline-offset-4">
              Canciones
            </a>
          </nav>
        </div>
      </header>

      {/* El pliegue de la hoja */}
      <div
        aria-hidden="true"
        className="h-3 bg-[linear-gradient(to_bottom,rgb(40_29_23/0.07),transparent_45%,rgb(255_250_240/0.5)_55%,transparent)]"
      />

      <section
        id="notas"
        aria-labelledby="notas-titulo"
        className="scroll-mt-6 px-6 pb-10 pt-8 sm:px-10 sm:pb-12"
      >
        <h2 id="notas-titulo" className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
          Liner notes
        </h2>
        {NOTES.map(({ key, label }) => (
          <div key={key} className="mt-8">
            <h3 className="text-[22px] leading-tight">{label}</h3>
            <p className="mt-2 max-w-[62ch] font-serif text-[18px] leading-[1.55] text-text">
              {pick[key]}
            </p>
          </div>
        ))}

        {/* El cierre: la marca de impresión de Liner y lo que hay que escuchar */}
        <div className="mt-10 border-t border-border pt-8">
          <div className="flex items-center gap-2.5">
            <LogoMark size={16} />
            <h3 className="text-[22px] leading-tight">{CLOSING.label}</h3>
          </div>
          <p className="mt-3 max-w-[56ch] font-serif text-[21px] leading-[1.5] text-text sm:text-[23px]">
            {pick[CLOSING.key]}
          </p>
        </div>
      </section>

      <Tomorrow />
    </article>
  )
}

// El pie de la hoja: cuándo llega el próximo disco. Se actualiza cada medio
// minuto (muestra minutos, no segundos) y no es región viva: es un dato para
// mirar, no para anunciar.
function Tomorrow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <footer className="border-t border-border px-6 py-5 font-mono text-[11px] text-muted sm:px-10">
      La batea se renueva a medianoche
      <span aria-hidden="true"> · </span>
      <span className="sr-only">, </span>
      {untilMidnightText(now)}
    </footer>
  )
}
