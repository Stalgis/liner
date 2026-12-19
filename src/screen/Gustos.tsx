import { useEffect, useRef, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { focusAfterRemoval, searchStatus } from '../lib/a11y'
import {
  MAX_GUSTOS,
  MIN_GUSTOS,
  PREFERENCIAS,
  searchCatalog,
  type Gusto,
  type Preferencia,
  type ResultadoBusqueda,
  type TipoGusto,
} from '../lib/gustos'
import type { useGustos } from '../hooks/useGustos'

interface GustosProps {
  // Lo que devuelve useGustos(): la lista, la Preferencia y sus acciones.
  state: ReturnType<typeof useGustos>
  // Se muestra solo con 3 o más Gustos: vuelve a la pantalla principal.
  onDone: () => void
}

// Elegir los Gustos: buscar artistas o álbumes, agregarlos (entre 3 y 10) y,
// si quiere, una Preferencia. Pantalla funcional: el diseño final lo pule la
// rama de identidad visual.
function Gustos({ state, onDone }: GustosProps) {
  const {
    gustos,
    preferencia,
    error,
    add,
    remove,
    setPreferencia,
    isAdding,
    isRemoving,
    addingCount,
  } = state
  const [tipo, setTipo] = useState<TipoGusto>('artista')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ResultadoBusqueda[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  // Foco después de sacar un Gusto: su chip desaparece y, si no hacemos
  // nada, el foco cae al <body>. Guardamos a dónde tiene que ir (el id del
  // chip que queda en su lugar, o 'buscador' si no queda ninguno) y un
  // efecto lo mueve cuando React ya actualizó la lista.
  const [focusTarget, setFocusTarget] = useState<number | 'buscador' | null>(
    null,
  )
  const searchRef = useRef<HTMLInputElement>(null)
  // Los botones "Sacar" de cada chip, por id del Gusto.
  const removeButtons = useRef(new Map<number, HTMLButtonElement>())

  useEffect(() => {
    if (focusTarget === null) return
    const el =
      focusTarget === 'buscador'
        ? searchRef.current
        : (removeButtons.current.get(focusTarget) ?? searchRef.current)
    el?.focus()
    setFocusTarget(null)
  }, [focusTarget])

  async function handleRemove(id: number) {
    // Se calcula antes de sacar, con la lista como la ve el usuario ahora.
    const next = focusAfterRemoval(
      gustos.map((g) => g.id),
      id,
    )
    const ok = await remove(id)
    if (ok) setFocusTarget(next ?? 'buscador')
  }

  // Busca mientras escribe, 300 ms después de la última tecla. Si cambia el
  // texto antes de que llegue la respuesta, la anterior se cancela.
  useEffect(() => {
    const q = query.trim()
    if (!q) {
      setResults([])
      setSearchError(null)
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setSearching(true)
      setSearchError(null)
      try {
        setResults(await searchCatalog(q, tipo, controller.signal))
      } catch (err) {
        if (controller.signal.aborted) return
        setSearchError(err instanceof Error ? err.message : 'No pudimos buscar.')
      } finally {
        if (!controller.signal.aborted) setSearching(false)
      }
    }, 300)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, tipo])

  const status = searchStatus({
    query,
    searching,
    count: results.length,
    error: searchError !== null,
  })
  const chosen = new Set(gustos.map((g) => `${g.tipo}:${g.spotifyId}`))
  const full = gustos.length >= MAX_GUSTOS
  // Para deshabilitar "agregar" cuentan también los que están en camino: si
  // hay 9 y uno se está guardando, no hay lugar para otro.
  const noRoom = gustos.length + addingCount >= MAX_GUSTOS
  const missing = Math.max(0, MIN_GUSTOS - gustos.length)

  return (
    // Una hoja sobre el mostrador: se elige escribiendo, como en una ficha.
    <div className="paper mx-auto flex w-full max-w-2xl flex-col gap-8 rounded-[2px] px-6 py-8 shadow-[0_1px_2px_rgb(0_0_0/0.35),18px_28px_48px_-18px_rgb(0_0_0/0.7)] sm:px-10 sm:py-10">
      <div>
        <h1 className="text-[30px] leading-tight sm:text-[40px]">Tus Gustos</h1>
        <p className="mt-2 text-[17px] leading-[1.55] text-subdued">
          Elegí entre {MIN_GUSTOS} y {MAX_GUSTOS} artistas o álbumes que te
          encanten. De ahí partimos para buscarte algo que no conozcas.
        </p>
      </div>

      {/* Lo elegido */}
      <section aria-labelledby="elegidos" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 id="elegidos" className="font-sans text-[15px] font-medium text-text">
            Elegidos
          </h2>
          <span className="text-sm text-subdued">
            {gustos.length} de {MAX_GUSTOS}
          </span>
        </div>
        {gustos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía nada.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {gustos.map((g) => (
              <GustoChip
                key={g.id}
                gusto={g}
                removing={isRemoving(g.id)}
                onRemove={() => handleRemove(g.id)}
                buttonRef={(el) => {
                  if (el) removeButtons.current.set(g.id, el)
                  else removeButtons.current.delete(g.id)
                }}
              />
            ))}
          </ul>
        )}
      </section>

      {/* Búsqueda */}
      <section aria-labelledby="buscar" className="flex flex-col gap-3">
        <h2 id="buscar" className="sr-only">
          Buscar
        </h2>
        {/* Dos botones de alternar (aria-pressed), como los de idioma más
            abajo. Antes eran role="tab", pero un tab promete un panel asociado
            y navegación con flechas que acá no hay: la lista de resultados es
            una sola y solo cambia qué se busca. */}
        <div role="group" aria-label="Qué buscar" className="flex gap-2">
          {(['artista', 'album'] as const).map((t) => (
            <Button
              key={t}
              aria-pressed={tipo === t}
              variant={tipo === t ? 'default' : 'outline'}
              size="default"
              onClick={() => setTipo(t)}
            >
              {t === 'artista' ? 'Artistas' : 'Álbumes'}
            </Button>
          ))}
        </div>
        <label className="relative">
          <span className="sr-only">
            {tipo === 'artista' ? 'Buscar artistas' : 'Buscar álbumes'}
          </span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tipo === 'artista' ? 'Ej: Caetano Veloso' : 'Ej: Clube da Esquina'}
            maxLength={100}
            className="h-11 w-full rounded-md border border-input bg-base pl-9 pr-3 text-[16px] text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>

        {searchError && (
          <p role="alert" className="text-sm text-destructive">
            {searchError}
          </p>
        )}
        {/* Región que anuncia el estado de la búsqueda al lector de pantalla
            (role="status" = aria-live polite: habla cuando el usuario hace
            una pausa, sin interrumpir). Tiene que existir siempre en el DOM:
            si aparece junto con el texto, muchos lectores no la anuncian.
            "Buscando…" y "No encontramos…" se ven como antes; la cantidad de
            resultados solo se escucha (la lista ya se ve), y sin nada que
            decir queda sr-only para no sumar un hueco al layout. */}
        <p
          role="status"
          aria-live="polite"
          className={cn(
            'text-sm text-subdued',
            (!status || (!searching && results.length > 0)) && 'sr-only',
          )}
        >
          {status}
        </p>

        <ul className="flex flex-col divide-y divide-border">
          {results.map((r) => {
            const already = chosen.has(`${r.tipo}:${r.spotifyId}`)
            const adding = isAdding(r)
            // aria-disabled en vez de disabled: un botón `disabled` pierde el
            // foco, y quien usa teclado quedaría tirado al principio de la
            // página justo después de agregar. El clic se ignora a mano.
            const blocked = already || adding || noRoom
            return (
              <li key={r.spotifyId} className="flex items-center gap-3 py-2">
                <Thumb src={r.imagenUrl} round={r.tipo === 'artista'} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{r.nombre}</p>
                  {r.artista && (
                    <p className="truncate text-sm text-subdued">{r.artista}</p>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="default"
                  aria-disabled={blocked}
                  aria-busy={adding}
                  onClick={() => {
                    if (!blocked) add(r)
                  }}
                  aria-label={
                    already ? `${r.nombre}: elegido` : `Agregar ${r.nombre}`
                  }
                  className="aria-disabled:cursor-default aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-disabled:active:scale-100"
                >
                  {already ? 'Elegido' : <Plus />}
                </Button>
              </li>
            )
          })}
        </ul>
        {full && (
          <p className="text-sm text-subdued">
            Llegaste a {MAX_GUSTOS}. Sacá alguno para sumar otro.
          </p>
        )}
      </section>

      {/* Preferencia */}
      <section aria-labelledby="preferencia" className="flex flex-col gap-3">
        <h2 id="preferencia" className="font-sans text-[15px] font-medium text-text">
          ¿Algún idioma en particular?
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={preferencia === null ? 'default' : 'outline'}
            size="default"
            aria-pressed={preferencia === null}
            onClick={() => setPreferencia(null)}
          >
            Cualquiera
          </Button>
          {(Object.keys(PREFERENCIAS) as Preferencia[]).map((p) => (
            <Button
              key={p}
              variant={preferencia === p ? 'default' : 'outline'}
              size="default"
              aria-pressed={preferencia === p}
              onClick={() => setPreferencia(p)}
            >
              {PREFERENCIAS[p]}
            </Button>
          ))}
        </div>
      </section>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-col items-start gap-2">
        <Button size="lg" disabled={missing > 0} onClick={onDone}>
          Listo
        </Button>
        {missing > 0 && (
          <p className="text-sm text-subdued">
            {missing === 1 ? 'Falta 1 más.' : `Faltan ${missing} más.`}
          </p>
        )}
      </div>
    </div>
  )
}

function GustoChip({
  gusto,
  removing,
  onRemove,
  buttonRef,
}: {
  gusto: Gusto
  // Mientras se está sacando: el botón avisa que está ocupado e ignora clics.
  removing: boolean
  onRemove: () => void
  // Para que la pantalla pueda enfocar este botón (ver handleRemove).
  buttonRef: (el: HTMLButtonElement | null) => void
}) {
  return (
    <li className="flex items-center gap-2 rounded-lg border border-border bg-surface py-1 pl-1 pr-2">
      <Thumb src={gusto.imagenUrl} round={gusto.tipo === 'artista'} small />
      <span className="max-w-48 truncate text-sm">
        {gusto.nombre}
        {gusto.artista && <span className="text-subdued"> · {gusto.artista}</span>}
      </span>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          if (!removing) onRemove()
        }}
        aria-label={`Sacar ${gusto.nombre}`}
        aria-disabled={removing}
        aria-busy={removing}
        className="inline-flex size-8 items-center justify-center rounded-full text-subdued hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-disabled:cursor-default aria-disabled:opacity-50"
      >
        <X className="size-3.5" />
      </button>
    </li>
  )
}

function Thumb({ src, round, small }: { src: string | null; round: boolean; small?: boolean }) {
  const size = small ? 'size-7' : 'size-12'
  const shape = round ? 'rounded-full' : 'rounded-sm'
  return src ? (
    <img src={src} alt="" className={`${size} ${shape} shrink-0 object-cover`} />
  ) : (
    <div className={`${size} ${shape} shrink-0 bg-elevated`} />
  )
}

export default Gustos
