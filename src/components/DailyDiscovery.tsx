import { useEffect, useState } from 'react'
import {
  addToHistory,
  authErrorKind,
  catalogNumber,
  dayHeading,
  fetchTaste,
  loadDaily,
  loadHistory,
  localDate,
  login,
  saveDaily,
  withSpotifyToken,
} from '../lib'
import { supabase } from '../lib/supabase'
import {
  DailyLoadError,
  backendErrorOf,
  dailyErrorMessage,
  fetchOrNetwork,
  readJsonSafely,
} from '../lib/dailyError'
import type { DailyPick } from '../types'
import { DiscoveryView } from './DiscoveryView'

// El Descubrimiento del día: carga el disco (de este navegador si ya se
// armó hoy, si no del backend) y se lo pasa a la escena del mostrador.
// La carga no sabe nada de la animación: solo dice pendiente, listo o error.

interface DailyDiscoveryProps {
  userId: string
}

function DailyDiscovery({ userId }: DailyDiscoveryProps) {
  // Si hoy ya se armó en este navegador, se muestra de una, sin búsqueda
  // ni coreografía (también al volver de Spotify).
  const [pick, setPick] = useState<DailyPick | null>(() =>
    loadDaily(userId, localDate()),
  )
  const [loading, setLoading] = useState(() => pick === null)
  const [error, setError] = useState<string | null>(null)
  // true cuando la conexión con Spotify venció y no se pudo renovar: ahí
  // Reintentar no sirve, hay que pasar de nuevo por Spotify.
  const [needsReconnect, setNeedsReconnect] = useState(false)
  // Un contador para poder reintentar (cambia → re-corre el efecto).
  const [attempt, setAttempt] = useState(0)
  // La fecha de la página: la misma que usa la carga.
  const today = localDate()

  // Se carga solo al montar (o al reintentar). Primero miramos si ya está
  // guardado en este navegador; si no, lo pide al backend.
  useEffect(() => {
    let cancelled = false

    async function load() {
      const date = localDate()

      // Si hoy ya lo generamos en este navegador, lo mostramos sin llamar al
      // backend: no se paga de nuevo aunque el server se haya reiniciado.
      const saved = loadDaily(userId, date)
      if (saved) {
        setPick(saved)
        setLoading(false)
        return
      }

      setPick(null)
      setLoading(true)
      setError(null)
      setNeedsReconnect(false)

      try {
        // La sesión de Liner: el backend saca de ahí quién sos.
        const { data: auth } = await supabase.auth.getSession()
        if (!auth.session) throw new Error('Tu sesión de Liner expiró. Volvé a entrar.')

        // withSpotifyToken nos da un token vigente (renovándolo si pasó la
        // hora) y, si Spotify igual dice 401, renueva una vez y repite.
        // Nos quedamos con el token que funcionó para mandárselo al backend.
        const { token, taste } = await withSpotifyToken(async (token) => ({
          token,
          taste: await fetchTaste(token),
        }))
        if (taste.topArtists.length === 0 && taste.topTracks.length === 0) {
          throw new Error(
            'Esta cuenta no tiene suficiente historial de escucha en Spotify. Escuchá algo de música y volvé, o probá con otra cuenta.',
          )
        }

        // fetchOrNetwork: si no llega respuesta, tira NetworkError y el aviso
        // dice "revisá tu conexión" (un bug nuestro no se confunde con eso).
        const res = await fetchOrNetwork('/api/daily', {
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
        // readJsonSafely no rompe si el cuerpo no es JSON (por ejemplo, la
        // página HTML que devuelve Vercel en un 504): devuelve undefined.
        const data = (await readJsonSafely(res)) as
          | { daily?: DailyPick; remember?: unknown; error?: unknown }
          | undefined
        if (!res.ok) {
          // En un 422 el backend avisa qué artistas no tenían discos, para
          // que al reintentar no los vuelva a proponer.
          addToHistory(userId, data?.remember)
          throw new DailyLoadError({
            kind: 'http',
            status: res.status,
            backendError: backendErrorOf(data),
          })
        }
        // Un 200 sin disco adentro tampoco sirve: no lo guardamos.
        if (!data?.daily) throw new DailyLoadError({ kind: 'invalid-response' })
        saveDaily(userId, date, data.daily)
        addToHistory(userId, data.remember)
        if (!cancelled) setPick(data.daily)
      } catch (err) {
        // Log visible en la consola del navegador para diagnosticar.
        console.error('[DailyDiscovery]', err)
        if (cancelled) return
        if (authErrorKind(err) === 'expired') {
          setNeedsReconnect(true)
          setError(
            'Tu conexión con Spotify venció. Volvé a conectarla para seguir.',
          )
        } else {
          // Nunca un "Error 504" pelado ni un SyntaxError: siempre un texto
          // pensado para el usuario (ver dailyError.ts).
          setError(dailyErrorMessage(err))
        }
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
    <DiscoveryView
      heading={dayHeading(today)}
      catalog={catalogNumber(today)}
      net={loading ? 'pending' : error ? 'error' : pick ? 'ready' : 'pending'}
      pick={pick}
      error={error}
      retryLabel={needsReconnect ? 'Reconectar Spotify' : undefined}
      // Si la conexión venció, el botón lleva a Spotify (login) en vez de
      // repetir un pedido que va a fallar igual.
      onRetry={
        needsReconnect
          ? () => {
              login().catch((err) => {
                console.error('[DailyDiscovery] login', err)
                setError(
                  'No pudimos abrir Spotify. Revisá tu conexión y probá de nuevo.',
                )
              })
            }
          : () => setAttempt((a) => a + 1)
      }
    />
  )
}

export default DailyDiscovery
