// La coreografía de la escena, separada del estado de red.
//
// La red dice si el disco está pendiente, listo o falló. La escena decide
// qué se ve: hojear la batea, frenar, sacar la funda, abrirla, reposar.
// Es una función pura (sin timers ni React) para poder testearla; el hook
// useScenePhase le pone los tiempos.

export type Net = 'pending' | 'ready' | 'error'

export type Phase =
  | 'espera' // pendiente, todavía sin batea (por si la respuesta es instantánea)
  | 'buscando' // la batea se hojea
  | 'encontrado' // la funda con la tapa real queda adelante; las vecinas frenan
  | 'extraccion' // la funda sube, libera el borde y se endereza
  | 'apertura' // salen el disco y la hoja
  | 'reposo' // composición final; el disco gira
  | 'error'

export interface SceneState {
  phase: Phase
  // Si la batea llegó a verse: decide si hay extracción o solo apertura.
  crateShown: boolean
}

export type SceneEvent =
  | { type: 'net'; net: Net }
  // Pasó el margen sin respuesta: aparece la batea.
  | { type: 'grace' }
  // Terminó el tiempo de la fase actual.
  | { type: 'tick' }
  // Movimiento reducido o pausado: se saltan los desplazamientos.
  | { type: 'still' }

// Cuánto dura cada fase (ms) antes del siguiente 'tick'. Las fases sin
// entrada esperan a la red. En total, desde que llega el disco hasta que la
// hoja queda lista para leer: 1,8 s. Los movimientos de cada objeto se
// superponen entre fases (ver DiscoveryScene): las fases solo marcan qué
// está en escena, no cortan ningún movimiento.
export const PHASE_MS: Partial<Record<Phase, number>> = {
  encontrado: 500, // frenan las vecinas y se reconoce la tapa
  extraccion: 550, // la funda sube, libera el borde y empieza a viajar
  apertura: 750, // llega a su lugar; salen el disco y la hoja
}

// Antes de mostrar la batea esperamos un instante: si la respuesta llega en
// ese margen, se ahorra la búsqueda y se abre directo.
export const GRACE_MS = 220

// El estado con que arranca la escena según cómo está la red al montar.
// Con el disco ya listo (caché o vuelta al dashboard) no hay coreografía.
export function initialScene(net: Net): SceneState {
  if (net === 'ready') return { phase: 'reposo', crateShown: false }
  if (net === 'error') return { phase: 'error', crateShown: false }
  return { phase: 'espera', crateShown: false }
}

export function nextScene(
  state: SceneState,
  event: SceneEvent,
  still = false,
): SceneState {
  const { phase } = state

  if (event.type === 'net') {
    if (event.net === 'error') return { ...state, phase: 'error' }
    if (event.net === 'pending') {
      // Reintento: vuelve a esperar (sin batea hasta el margen).
      return { phase: 'espera', crateShown: false }
    }
    // ready
    if (still) return { ...state, phase: 'reposo' }
    if (phase === 'espera') return { ...state, phase: 'apertura' }
    if (phase === 'buscando') return { ...state, phase: 'encontrado' }
    return state
  }

  if (event.type === 'still') {
    // Al pausar en medio de la coreografía, se salta al final.
    if (
      phase === 'encontrado' ||
      phase === 'extraccion' ||
      phase === 'apertura'
    ) {
      return { ...state, phase: 'reposo' }
    }
    return state
  }

  if (event.type === 'grace') {
    if (phase === 'espera') return { phase: 'buscando', crateShown: true }
    return state
  }

  // tick
  if (phase === 'encontrado') return { ...state, phase: 'extraccion' }
  if (phase === 'extraccion') return { ...state, phase: 'apertura' }
  if (phase === 'apertura') return { ...state, phase: 'reposo' }
  return state
}
