import { useEffect, useReducer, useRef } from 'react'
import {
  GRACE_MS,
  PHASE_MS,
  initialScene,
  nextScene,
  type Net,
  type SceneEvent,
  type SceneState,
} from './phase'

// Le pone tiempos a la coreografía de phase.ts. Cada fase programa su
// propio timer y lo limpia al cambiar, al reintentar o al desmontar, así no
// quedan efectos viejos (también bajo StrictMode).
export function useScenePhase(net: Net, still: boolean): SceneState {
  const [state, dispatch] = useReducer(
    (s: SceneState, e: SceneEvent) => nextScene(s, e, still),
    net,
    initialScene,
  )

  // La red cambió: avisarle a la escena (no al montar: eso ya lo resolvió
  // initialScene).
  const lastNet = useRef(net)
  useEffect(() => {
    if (lastNet.current === net) return
    lastNet.current = net
    dispatch({ type: 'net', net })
  }, [net])

  // Pausar o reducir en medio de la coreografía salta al final.
  useEffect(() => {
    if (still) dispatch({ type: 'still' })
  }, [still])

  useEffect(() => {
    if (state.phase === 'espera') {
      const id = window.setTimeout(() => dispatch({ type: 'grace' }), GRACE_MS)
      return () => window.clearTimeout(id)
    }
    const ms = PHASE_MS[state.phase]
    if (ms === undefined) return
    const id = window.setTimeout(() => dispatch({ type: 'tick' }), ms)
    return () => window.clearTimeout(id)
  }, [state.phase])

  return state
}
