import { useEffect, useRef, useState } from 'react'
import { createPendingSet } from '../lib/a11y'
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

  // Acciones en curso, para que el doble clic no mande dos veces lo mismo
  // (el segundo "agregar" chocaba con la restricción unique de la base).
  // - `guard` es un registro común que se entera al instante del clic.
  // - `pending` es su copia en estado de React, para que la pantalla
  //   pueda deshabilitar el botón y mostrar que está en curso.
  const guard = useRef(createPendingSet<string>()).current
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set())

  // Corre `action` solo si `key` no estaba ya en curso. Si estaba, no hace
  // nada y devuelve false (el clic repetido se ignora).
  async function once(key: string, action: () => Promise<boolean>) {
    if (!guard.start(key)) return false
    setPending((s) => new Set(s).add(key))
    try {
      return await action()
    } finally {
      guard.finish(key)
      setPending((s) => {
        const next = new Set(s)
        next.delete(key)
        return next
      })
    }
  }

  const addKey = (r: ResultadoBusqueda) => `add:${r.tipo}:${r.spotifyId}`
  const removeKey = (id: number) => `remove:${id}`

  const add = (r: ResultadoBusqueda) =>
    once(addKey(r), () =>
      run(async () => {
        const saved = await addGusto(r)
        setGustos((list) => [...list, saved])
      }, 'No pudimos agregarlo. ¿Ya llegaste a 10, o ya lo tenías?'),
    )

  const remove = (id: number) =>
    once(removeKey(id), () =>
      run(async () => {
        await removeGusto(id)
        setGustos((list) => list.filter((g) => g.id !== id))
      }, 'No pudimos sacarlo. Probá de nuevo.'),
    )

  // Para la pantalla: ¿este resultado se está agregando? ¿este Gusto se
  // está sacando? ¿cuántos se están agregando (cuentan para el tope de 10)?
  const isAdding = (r: ResultadoBusqueda) => pending.has(addKey(r))
  const isRemoving = (id: number) => pending.has(removeKey(id))
  const addingCount = [...pending].filter((k) => k.startsWith('add:')).length

  const setPreferencia = (value: Preferencia | null) =>
    run(async () => {
      await savePreferencia(userId, value)
      setPreferenciaState(value)
    }, 'No pudimos guardar tu preferencia. Probá de nuevo.')

  return {
    gustos,
    preferencia,
    loading,
    error,
    add,
    remove,
    setPreferencia,
    isAdding,
    isRemoving,
    addingCount,
  }
}
