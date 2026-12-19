import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  armarDiscoteca,
  DISCOTECA_COLUMNS,
  type DescubrimientoRow,
  type MesDiscoteca,
} from '../lib/discoteca'

// Lee la Discoteca del usuario `userId` directo de Supabase. No hace falta
// filtrar por usuario: la política de RLS de `descubrimientos` solo deja ver
// las filas propias. El orden lo pedimos a la base y lo volvemos a asegurar
// en armarDiscoteca (que además agrupa por mes).
//
// Devuelve:
//   - meses: la pared, agrupada por mes ([] = Discoteca vacía);
//   - loading / error: para los estados de la pantalla;
//   - retry: vuelve a pedir (el botón "Reintentar").
export function useDiscoteca(userId: string) {
  const [meses, setMeses] = useState<MesDiscoteca[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Cambiarlo vuelve a correr el efecto de abajo: así funciona "Reintentar".
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // Si el componente se desmonta (o cambia el usuario) antes de que llegue
    // la respuesta, la ignoramos: no hay que pisar el estado nuevo.
    let cancelled = false
    setLoading(true)
    setError(null)

    supabase
      .from('descubrimientos')
      .select(DISCOTECA_COLUMNS)
      .order('fecha', { ascending: false })
      .then(({ data, error: dbError }) => {
        if (cancelled) return
        if (dbError) {
          console.error('[useDiscoteca]', dbError)
          setError('No pudimos traer tu Discoteca.')
        } else {
          setMeses(armarDiscoteca((data ?? []) as DescubrimientoRow[]))
        }
        setLoading(false)
      }, (err: unknown) => {
        // Por si algo falla antes de llegar a la base (supabase-js casi
        // siempre devuelve el error en `error`, pero por las dudas).
        if (cancelled) return
        console.error('[useDiscoteca]', err)
        setError('No pudimos traer tu Discoteca.')
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [userId, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  return { meses, loading, error, retry }
}
