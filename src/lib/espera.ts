// Las frases de la disquería mientras se busca el disco. La primera es la
// de siempre: es la que queda fija si el usuario pidió menos movimiento, y
// la que se ve apenas empieza la búsqueda.
export const WAITING_PHRASES: readonly string[] = [
  'Buscando tu disco…',
  'Pasando por la batea de jazz…',
  'El dueño está buscando en el depósito…',
  'Revisando las fundas una por una…',
  'Soplando el polvo de una tapa…',
  'Dando vuelta un disco para leer la contratapa…',
  'Mirando qué quedó de la última tanda…',
  'Probando un surco en la bandeja del mostrador…',
]

// Cada cuánto cambia la frase.
export const WAITING_STEP_MS = 3000

// La frase que corresponde a un momento de la espera. Es pura: depende solo
// del tiempo que pasó, así que se puede probar sin relojes ni React.
// - quieto (movimiento reducido o pausado): siempre la primera;
// - si no, una nueva cada WAITING_STEP_MS, y al terminar vuelve a empezar.
export function waitingPhrase(
  elapsedMs: number,
  still: boolean,
  phrases: readonly string[] = WAITING_PHRASES,
): string {
  if (still || phrases.length === 0 || !(elapsedMs > 0)) return phrases[0] ?? ''
  const step = Math.floor(elapsedMs / WAITING_STEP_MS)
  return phrases[step % phrases.length]
}
