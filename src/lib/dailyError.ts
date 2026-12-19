// Qué le decimos al usuario cuando no se pudo armar el Descubrimiento del
// día. Funciones puras (sin fetch ni import.meta.env) para testearlas con
// node --test.
//
// Por qué existe: si Vercel corta la función por tiempo, responde un 504 en
// HTML (no JSON) y la pantalla mostraba "Error 504" pelado; y si llegaba un
// 200 con algo que no era JSON, se veía el SyntaxError crudo del navegador.

import { SpotifyApiError } from './spotifyToken.ts'

// Las formas en que puede fallar el pedido a /api/daily (o leer los gustos).
export type DailyFailure =
  // El backend contestó con un status malo. backendError es el texto que
  // manda nuestro backend en { error } (ya está pensado para el usuario);
  // null si la respuesta no era JSON (por ejemplo, la página de Vercel).
  | { kind: 'http'; status: number; backendError: string | null }
  // No llegó respuesta: sin internet, DNS, el navegador cortó el pedido.
  | { kind: 'network' }
  // Llegó un 200 pero el cuerpo no es lo que esperamos.
  | { kind: 'invalid-response' }
  // Spotify no nos dejó leer los gustos (que no sea un 401, que se renueva).
  | { kind: 'spotify'; status: number }

const TRY_LATER = 'Probá de nuevo en un rato.'

export function describeDailyFailure(failure: DailyFailure): string {
  switch (failure.kind) {
    case 'network':
      return 'No pudimos conectarnos con Liner. Revisá tu conexión a internet y probá de nuevo.'
    case 'invalid-response':
      return `Liner respondió algo que no entendimos. ${TRY_LATER}`
    case 'spotify':
      if (failure.status === 429)
        return `Spotify nos pidió que esperemos un poco. ${TRY_LATER}`
      return `No pudimos leer tus gustos en Spotify. ${TRY_LATER}`
    case 'http':
      // Si el backend explicó qué pasó, ese texto manda: ya está en criollo.
      if (failure.backendError) return failure.backendError
      return describeStatus(failure.status)
  }
}

function describeStatus(status: number): string {
  if (status === 401) return 'Tu sesión expiró. Volvé a entrar.'
  if (status === 429)
    return 'Liner está con mucha demanda en este momento. Probá de nuevo más tarde.'
  if (status === 504)
    return `Armar tu disco tardó más de la cuenta. ${TRY_LATER}`
  if (status === 502 || status === 503)
    return `Liner no está respondiendo ahora. ${TRY_LATER}`
  return `Algo salió mal al armar tu disco. ${TRY_LATER}`
}

// Saca el { error } de un cuerpo JSON ya leído, si es texto.
export function backendErrorOf(body: unknown): string | null {
  if (typeof body !== 'object' || body === null) return null
  const { error } = body as Record<string, unknown>
  return typeof error === 'string' && error.trim() !== '' ? error : null
}

// Lee el cuerpo como JSON sin romper si no lo es (la página HTML de un 504,
// una respuesta cortada). undefined = no era JSON.
export async function readJsonSafely(res: Response): Promise<unknown> {
  try {
    return await res.json()
  } catch {
    return undefined
  }
}

// Un error cuyo mensaje ya es para el usuario: la pantalla lo muestra tal cual.
export class DailyLoadError extends Error {
  constructor(failure: DailyFailure) {
    super(describeDailyFailure(failure))
    this.name = 'DailyLoadError'
  }
}

// Cualquier cosa que llegue al catch → un texto para la pantalla.
export function dailyErrorMessage(err: unknown): string {
  if (err instanceof SpotifyApiError)
    return describeDailyFailure({ kind: 'spotify', status: err.status })
  // fetch tira TypeError cuando no hay respuesta (sin internet, CORS, etc.).
  if (err instanceof TypeError) return describeDailyFailure({ kind: 'network' })
  // Nuestros propios errores ya traen un mensaje pensado para el usuario.
  if (err instanceof Error && err.message) return err.message
  return `Algo salió mal al armar tu disco. ${TRY_LATER}`
}
