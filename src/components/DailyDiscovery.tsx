import { useEffect, useState } from 'react'
import { ArrowUpRight, RefreshCw } from 'lucide-react'
import {
  addToHistory,
  catalogNumber,
  dayHeading,
  fetchTaste,
  getToken,
  loadDaily,
  loadHistory,
  localDate,
  saveDaily,
} from '../lib'
import { supabase } from '../lib/supabase'
import type { DailyPick } from '../types'
import { Button } from '@/components/ui/button'
import { Sleeve } from './Sleeve'
import { Tracklist } from './Tracklist'

// El Descubrimiento del día, compuesto como un disco abierto:
//   - a la izquierda, el sobre (la tapa real con el vinilo asomando);
//   - a la derecha, el dorso: título, gancho y las Liner notes, como los
//     créditos impresos atrás de un LP (etiqueta a la izquierda, texto a la
//     derecha, separados por líneas finas).
// En mobile se apila: primero el sobre, después el dorso.

// Las cinco partes de las Liner notes, en el orden en que se leen.
const NOTES: { key: keyof DailyPick; label: string }[] = [
  { key: 'artistStory', label: 'Sobre el artista' },
  { key: 'albumMoment', label: 'El momento del disco' },
  { key: 'worldContext', label: 'Qué pasaba en el mundo' },
  { key: 'whyYou', label: 'Por qué vos' },
  { key: 'listenFor', label: 'Prestá atención a' },
]

// Encabezado de la página: el día y su número de catálogo.
function DayHeader({ date }: { date: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
      <p className="text-[15px] text-subdued">{dayHeading(date)}</p>
      <p className="font-mono text-xs text-muted">{catalogNumber(date)}</p>
    </div>
  )
}

// Mientras se arma: la misma composición, en blanco. Sin parpadeo: lo que
// dice que está vivo es el texto, no las cajas.
function DailySkeleton() {
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <div className="aspect-square w-[86%] rounded-[3px] bg-elevated" />
      <div className="flex flex-col gap-4">
        <div className="h-3 w-40 rounded bg-elevated" />
        <div className="h-12 w-3/4 rounded bg-elevated" />
        <div className="h-5 w-1/3 rounded bg-elevated" />
        <p className="mt-6 max-w-md font-serif text-xl leading-8 text-subdued">
          Eligiendo tu disco de hoy y escribiendo sus Liner notes. Tarda unos
          segundos.
        </p>
      </div>
    </div>
  )
}

interface DailyDiscoveryProps {
  userId: string
}

function DailyDiscovery({ userId }: DailyDiscoveryProps) {
  const [pick, setPick] = useState<DailyPick | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Un contador para poder reintentar (cambia → re-corre el efecto).
  const [attempt, setAttempt] = useState(0)
  // La fecha de la página: la misma que usa la carga.
  const today = localDate()

  // Se carga solo al montar (o al reintentar). Primero miramos si ya está
  // guardado en este navegador; si no, lo pide al backend.
  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      const date = localDate()

      // Si hoy ya lo generamos en este navegador, lo mostramos sin llamar al
      // backend: no se paga de nuevo aunque el server se haya reiniciado.
      const saved = loadDaily(userId, date)
      if (saved) {
        setPick(saved)
        setLoading(false)
        return
      }

      try {
        const token = getToken()
        if (!token) throw new Error('Tu sesión expiró, volvé a entrar.')
        // La sesión de Liner: el backend saca de ahí quién sos.
        const { data: auth } = await supabase.auth.getSession()
        if (!auth.session) throw new Error('Tu sesión de Liner expiró. Volvé a entrar.')

        const taste = await fetchTaste(token)
        if (taste.topArtists.length === 0 && taste.topTracks.length === 0) {
          throw new Error(
            'Esta cuenta no tiene suficiente historial de escucha en Spotify. Escuchá algo de música y volvé, o probá con otra cuenta.',
          )
        }

        const res = await fetch('/api/daily', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            // Quién sos: tu sesión de Liner (el backend verifica la firma).
            Authorization: `Bearer ${auth.session.access_token}`,
            // Tu Spotify conectado: con él se buscan los discos reales.
            'X-Spotify-Token': token,
          },
          // history: lo ya propuesto en este navegador, para que el backend
          // no lo repita aunque haya perdido su memoria. El usuario no va en
          // el body: el backend lo saca de la sesión de Liner.
          body: JSON.stringify({
            date,
            history: loadHistory(userId),
            ...taste,
          }),
        })
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          // En un 422 el backend avisa qué artistas no tenían discos, para
          // que al reintentar no los vuelva a proponer.
          addToHistory(userId, data.remember)
          throw new Error(data.error ?? `Error ${res.status}`)
        }
        const data = await res.json()
        saveDaily(userId, date, data.daily)
        addToHistory(userId, data.remember)
        if (!cancelled) setPick(data.daily)
      } catch (err) {
        // Log visible en la consola del navegador para diagnosticar.
        console.error('[DailyDiscovery]', err)
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'Error desconocido')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [userId, attempt])

  return (
    <section className="flex flex-col gap-10 lg:gap-14">
      <DayHeader date={today} />

      {loading && <DailySkeleton />}

      {!loading && error && (
        <div className="flex max-w-lg flex-col items-start gap-4">
          <h1 className="text-3xl leading-tight">
            Hoy no pudimos armar tu disco
          </h1>
          <p className="text-[15px] leading-6">{error}</p>
          <Button variant="outline" onClick={() => setAttempt((a) => a + 1)}>
            <RefreshCw />
            Reintentar
          </Button>
        </div>
      )}

      {!loading && !error && pick && (
        <article className="grid items-start gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          {/* El sobre y su Lista de canciones: quedan juntos a la vista
              mientras se leen las notas. En desktop el bloque es sticky y,
              si no entra en la pantalla, la lista scrollea por dentro.
              En mobile el bloque se disuelve (contents) para que la lista
              vaya al final, después del dorso. */}
          <div className="contents lg:sticky lg:top-10 lg:flex lg:max-h-[calc(100svh-5rem)] lg:flex-col">
            <Sleeve coverUrl={pick.coverUrl} alt={`Tapa de ${pick.album}`} />
            <Tracklist
              spotifyUrl={pick.spotifyUrl}
              artist={pick.artist}
              className="order-3 lg:order-none lg:mt-10 lg:flex lg:min-h-0 lg:w-[86%] lg:flex-col"
            />
          </div>

          {/* El dorso */}
          <div className="order-2 flex flex-col lg:order-none">
            <p className="font-mono text-xs text-muted">
              {pick.year} · {pick.genre}
            </p>
            <h1 className="mt-3 text-4xl leading-[1.05] tracking-[-0.01em] sm:text-5xl">
              {pick.album}
            </h1>
            <p className="mt-2 text-lg text-subdued">{pick.artist}</p>

            <p className="mt-8 max-w-[34em] font-serif text-xl leading-8 text-foreground sm:text-[22px] sm:leading-[34px]">
              {pick.hook}
            </p>

            <div className="mt-8">
              <a
                href={pick.spotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-[background-color,transform] duration-150 ease-out-liner hover:bg-primary/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98]"
              >
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-spotify"
                />
                Escuchar en Spotify
                <ArrowUpRight className="size-4 opacity-70" />
              </a>
            </div>

            {/* Liner notes: los créditos del dorso */}
            <div className="mt-14">
              <h2 className="font-sans text-[13px] font-medium text-muted">
                Liner notes
              </h2>
              <dl className="mt-3 border-t border-border">
                {NOTES.map(({ key, label }) => (
                  <div
                    key={key}
                    className="grid gap-2 border-b border-border py-6 sm:grid-cols-[152px_minmax(0,1fr)] sm:gap-8"
                  >
                    <dt className="pt-1 text-[13px] font-medium text-subdued">
                      {label}
                    </dt>
                    <dd className="max-w-[36em] font-serif text-[17px] leading-7 text-foreground">
                      {pick[key]}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </article>
      )}
    </section>
  )
}

export default DailyDiscovery
