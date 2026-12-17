import { useEffect, useState } from 'react'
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
    <DiscoveryView
      heading={dayHeading(today)}
      catalog={catalogNumber(today)}
      net={loading ? 'pending' : error ? 'error' : pick ? 'ready' : 'pending'}
      pick={pick}
      error={error}
      onRetry={() => setAttempt((a) => a + 1)}
    />
  )
}

export default DailyDiscovery
