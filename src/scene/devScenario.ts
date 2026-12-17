// Casos de prueba de la escena (solo desarrollo). Ver DevScene.tsx.

export type Scenario =
  | 'lenta'
  | 'instantanea'
  | 'error'
  | 'cache'
  | 'larga'
  | 'clara'
  | 'saturada'

const SCENARIOS: Scenario[] = ['lenta', 'instantanea', 'error', 'cache', 'larga', 'clara', 'saturada']

export function devSceneCase(): Scenario | null {
  const value = new URLSearchParams(window.location.search).get('escena')
  return SCENARIOS.includes(value as Scenario) ? (value as Scenario) : null
}

