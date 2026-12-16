import { useEffect, useState } from 'react'
import {
  addGusto,
  loadGustos,
  loadPreferencia,
  removeGusto,
  savePreferencia,
  type Gusto,
  type Preferencia,
  type ResultadoBusqueda,
} from '../lib/gustos'

// Los Gustos y la Preferencia del usuario de Liner `userId`: los carga al
// entrar y expone acciones para cambiarlos. Cada acción guarda en Supabase y,
// si sale bien, actualiza el estado (no hay que recargar nada).
export function useGustos(userId: string) {
  const [gustos, setGustos] = useState<Gusto[]>([])
  const [preferencia, setPreferenciaState] = useState<Preferencia | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([loadGustos(), loadPreferencia()])
      .then(([list, pref]) => {
        if (cancelled) return
        setGustos(list)
        setPreferenciaState(pref)
      })
      .catch((err) => {
        console.error('[useGustos]', err)
        if (!cancelled) setError('No pudimos cargar tus Gustos. Recargá la página.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  // Las acciones devuelven true si salió bien; si no, dejan el error en
  // `error` para que la pantalla lo muestre.
  async function run(action: () => Promise<void>, message: string) {
    setError(null)
    try {
      await action()
      return true
    } catch (err) {
      console.error('[useGustos]', err)
      setError(message)
      return false
    }
  }

  const add = (r: ResultadoBusqueda) =>
    run(async () => {
      const saved = await addGusto(r)
      setGustos((list) => [...list, saved])
    }, 'No pudimos agregarlo. ¿Ya llegaste a 10, o ya lo tenías?')

  const remove = (id: number) =>
    run(async () => {
      await removeGusto(id)
      setGustos((list) => list.filter((g) => g.id !== id))
    }, 'No pudimos sacarlo. Probá de nuevo.')

  const setPreferencia = (value: Preferencia | null) =>
    run(async () => {
      await savePreferencia(userId, value)
      setPreferenciaState(value)
    }, 'No pudimos guardar tu preferencia. Probá de nuevo.')

  return { gustos, preferencia, loading, error, add, remove, setPreferencia }
}
