import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Disc3, RefreshCw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Insert } from '@/scene/Insert'
import { useDiscoteca } from '../hooks/useDiscoteca'
import { catalogNumber } from '../lib/date'
import { fechaLarga, type Disco, type NoteField } from '../lib/discoteca'

// La Discoteca: la pared de discos con todos los Descubrimientos del día que
// recibió el usuario, del más nuevo al más viejo y agrupados por mes. Al
// tocar uno se abre su ficha (solo lectura). Lee directo de Supabase con
// useDiscoteca; la lógica (orden, meses, URLs seguras) está en
// src/lib/discoteca.ts, con sus tests.

interface DiscotecaProps {
  userId: string
  // Vuelve al Descubrimiento del día (la ruta "/").
  onBack: () => void
}

function Discoteca({ userId, onBack }: DiscotecaProps) {
  const { meses, loading, error, retry } = useDiscoteca(userId)
  // El disco abierto en la ficha (null = ficha cerrada).
  const [abierto, setAbierto] = useState<Disco | null>(null)

  const total = meses.reduce((n, mes) => n + mes.discos.length, 0)

  return (
    <section aria-labelledby="discoteca-titulo" className="flex flex-col gap-8">
      {/* Encabezado: sobre la foto del local, con un velo para que se lea */}
      <div className="relative isolate flex flex-wrap items-end justify-between gap-x-6 gap-y-3 before:pointer-events-none before:absolute before:-inset-x-5 before:-inset-y-3 before:-z-10 before:bg-sombra/75 before:blur-md">
        <div>
          <h1 id="discoteca-titulo" className="text-[30px] leading-tight sm:text-[40px]">
            Tu Discoteca
          </h1>
          {!loading && !error && total > 0 && (
            <p className="mt-1 font-mono text-xs text-subdued">
              {total} {total === 1 ? 'disco' : 'discos'}
            </p>
          )}
        </div>
        <a
          href="/"
          onClick={(e) => {
            // Navegamos sin recargar la página (ver App.tsx).
            e.preventDefault()
            onBack()
          }}
          className="inline-flex min-h-11 items-center text-[15px] text-subdued underline underline-offset-4 transition-colors duration-150 hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Volver al disco del día
        </a>
      </div>

      {loading ? (
        <p role="status" className="text-[17px] text-subdued">
          Revisando la pared…
        </p>
      ) : error ? (
        <Insert className="max-w-md p-6 sm:p-8">
          <h2 className="text-[26px] leading-tight">{error}</h2>
          <p className="mt-3 text-[17px] leading-[1.55]">
            Tus discos siguen guardados. Probá de nuevo en un rato.
          </p>
          <Button className="mt-6" variant="outline" size="lg" onClick={retry}>
            <RefreshCw />
            Reintentar
          </Button>
        </Insert>
      ) : total === 0 ? (
        <Vacia onBack={onBack} />
      ) : (
        meses.map((mes) => (
          <section key={mes.clave} aria-labelledby={`mes-${mes.clave}`}>
            <h2
              id={`mes-${mes.clave}`}
              className="mb-4 border-b border-line pb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-subdued"
            >
              {mes.titulo}
            </h2>
            {/* La pared: una lista de verdad, para lectores de pantalla */}
            <ol className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
              {mes.discos.map((disco) => (
                <li key={disco.id}>
                  <Tapa disco={disco} onOpen={() => setAbierto(disco)} />
                </li>
              ))}
            </ol>
          </section>
        ))
      )}

      <Ficha disco={abierto} onClose={() => setAbierto(null)} />
    </section>
  )
}

// Una tapa en la pared. Es un botón: se abre con click, Enter o Espacio.
function Tapa({ disco, onOpen }: { disco: Disco; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full flex-col gap-2 rounded-[2px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <Cover
        disco={disco}
        className="transition-transform duration-150 ease-out-liner group-hover:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
      />
      {/* La etiqueta: una placa de sombra casi opaca detrás del texto, para
          que se lea (contraste AA) aunque caiga sobre la madera iluminada
          por la lámpara de la foto. */}
      <span className="flex flex-col gap-1 rounded-[2px] bg-sombra/90 px-2.5 py-2">
        <span className="font-serif text-[17px] leading-tight text-text [overflow-wrap:anywhere]">
          {disco.album}
        </span>
        <span className="text-[14px] text-text">{disco.artista}</span>
        <span className="font-mono text-[11px] text-subdued">
          {disco.anio} · {fechaLarga(disco.fecha)}
        </span>
      </span>
    </button>
  )
}

// La tapa cuadrada, con el acabado de funda. Sin URL (o si no es https)
// queda una funda lisa con un disco dibujado.
function Cover({ disco, className = '' }: { disco: Disco; className?: string }) {
  return (
    <span
      className={
        'relative block aspect-square w-full overflow-hidden rounded-[2px] bg-madera shadow-[0_1px_2px_rgb(0_0_0/0.4),10px_16px_28px_-14px_rgb(0_0_0/0.75)] ' +
        className
      }
    >
      {disco.coverUrl ? (
        <img
          src={disco.coverUrl}
          alt={`Tapa de ${disco.album}, de ${disco.artista}`}
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
        />
      ) : (
        <span className="flex size-full items-center justify-center text-papel/60">
          <Disc3 aria-hidden="true" className="size-1/3" />
          <span className="sr-only">Sin tapa</span>
        </span>
      )}
      <span aria-hidden="true" className="record-sleeve-finish pointer-events-none absolute inset-0 rounded-[2px]" />
    </span>
  )
}

// Las Liner notes de la ficha, en el orden en que se leen. El gancho va
// aparte, debajo del título, como en la nota del día.
const NOTES: { key: NoteField; label: string }[] = [
  { key: 'artistStory', label: 'Sobre el artista' },
  { key: 'albumMoment', label: 'El momento del disco' },
  { key: 'worldContext', label: 'Qué pasaba en el mundo' },
  { key: 'whyYou', label: 'Por qué vos' },
  { key: 'listenFor', label: 'Prestá atención a' },
]

// La ficha de un disco, en un <dialog> nativo: el navegador se ocupa de
// atrapar el foco, cerrar con Escape y devolver el foco a la tapa.
function Ficha({ disco, onClose }: { disco: Disco | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  // Abrimos o cerramos el <dialog> según haya disco elegido.
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (disco && !dialog.open) dialog.showModal()
    if (!disco && dialog.open) dialog.close()
  }, [disco])

  return (
    <dialog
      ref={ref}
      // Escape o el botón cerrar disparan 'close': avisamos al padre.
      onClose={onClose}
      // Un click en el fondo oscuro (fuera de la hoja) también cierra.
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
      aria-labelledby="ficha-titulo"
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(720px,calc(100vw-2rem))] overflow-y-auto bg-transparent p-0 text-text backdrop:bg-sombra/80"
    >
      {disco && (
        <Insert>
          <article className="px-6 pb-10 pt-6 sm:px-10">
            <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
              <p className="font-mono text-[11px] text-muted">
                {catalogNumber(disco.fecha)} · {fechaLarga(disco.fecha)}
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => ref.current?.close()}
                aria-label="Cerrar la ficha"
                className="size-11 p-0"
              >
                <X />
              </Button>
            </div>

            <div className="mt-6 flex flex-col gap-6 sm:flex-row">
              <Cover disco={disco} className="max-w-[220px] shrink-0" />
              <div className="min-w-0">
                <p className="font-mono text-xs text-muted">
                  {disco.anio} · {disco.genero}
                </p>
                <h2
                  id="ficha-titulo"
                  className="mt-2 text-[28px] leading-[1.1] [overflow-wrap:anywhere] sm:text-[36px]"
                >
                  {disco.album}
                </h2>
                <p className="mt-1 text-lg text-subdued">{disco.artista}</p>
                {disco.spotifyUrl && (
                  <a
                    href={disco.spotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-[background-color,transform] duration-150 ease-out-liner hover:bg-primary/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98]"
                  >
                    <span aria-hidden="true" className="size-2 rounded-full bg-spotify" />
                    Escuchar en Spotify
                    <ArrowUpRight aria-hidden="true" className="size-4 opacity-70" />
                  </a>
                )}
              </div>
            </div>

            {disco.notes.hook && (
              <p className="mt-8 max-w-[34em] font-serif text-[20px] leading-[1.5] text-text">
                {disco.notes.hook}
              </p>
            )}

            {NOTES.map(({ key, label }) =>
              disco.notes[key] ? (
                <div key={key} className="mt-8">
                  <h3 className="text-[22px] leading-tight">{label}</h3>
                  <p className="mt-2 max-w-[62ch] font-serif text-[18px] leading-[1.55] text-text">
                    {disco.notes[key]}
                  </p>
                </div>
              ) : null,
            )}
          </article>
        </Insert>
      )}
    </dialog>
  )
}

// La Discoteca vacía: todavía no recibió ningún disco.
function Vacia({ onBack }: { onBack: () => void }) {
  return (
    <Insert className="max-w-md p-6 sm:p-8">
      <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
        Liner · Una nota para vos
      </p>
      <h2 className="text-[26px] leading-tight sm:text-[30px]">Tu Discoteca está vacía.</h2>
      <p className="mt-3 text-[17px] leading-[1.55]">El primer disco te espera en el mostrador.</p>
      <Button className="mt-6" size="lg" onClick={onBack}>
        Ir al mostrador
      </Button>
    </Insert>
  )
}

export default Discoteca
