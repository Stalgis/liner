// Por qué falló la conexión con Spotify. Todo el OAuth corre en el navegador,
// así que si algo sale mal no queda rastro en Vercel: por eso clasificamos el
// error y se lo explicamos al usuario en pantalla.
//
// Funciones puras (sin fetch ni localStorage) para poder testearlas con
// node --test. Vive aparte de spotify.ts porque ese archivo lee
// import.meta.env, que en Node no existe.

export type SpotifyAuthErrorKind =
  // GET /v1/me devolvió 403: la app de Spotify está en Development Mode y la
  // cuenta no está agregada en User Management.
  | 'not-allowlisted'
  // Volvimos con ?code pero no está el code_verifier: casi siempre porque el
  // login terminó en otro navegador (WhatsApp, Instagram, app de Spotify).
  | 'missing-verifier'
  // Spotify no quiso canjear el code por un token.
  | 'token-exchange'
  // El usuario tocó "Cancel" en Spotify (?error=access_denied).
  | 'denied'
  // La conexión con Spotify venció y no se pudo renovar con el
  // refresh_token (revocado, o se conectó antes de que lo guardáramos).
  | 'expired'
  // Volvimos con ?code pero el ?state no es el que guardamos al salir: el
  // login no lo empezó este navegador (o es un link armado por otro).
  | 'state-mismatch'
  | 'unknown'

// Error con un motivo distinguible. Usamos campos comunes (no "parameter
// properties" del constructor) porque el tsconfig pide erasableSyntaxOnly.
export class SpotifyAuthError extends Error {
  kind: SpotifyAuthErrorKind
  status?: number

  constructor(kind: SpotifyAuthErrorKind, message: string, status?: number) {
    super(message)
    this.name = 'SpotifyAuthError'
    this.kind = kind
    this.status = status
  }
}

// En qué paso del flujo estábamos cuando algo devolvió un status HTTP malo.
export type SpotifyAuthStep = 'token' | 'profile'

// Decide el motivo según el paso y el status HTTP.
export function classifyHttpFailure(
  step: SpotifyAuthStep,
  status: number,
): SpotifyAuthErrorKind {
  if (step === 'token') return 'token-exchange'
  // Spotify responde 403 en /v1/me a las cuentas fuera de la beta.
  if (step === 'profile' && status === 403) return 'not-allowlisted'
  return 'unknown'
}

// Lo que Spotify manda en ?error=... al volver del login.
export function classifyRedirectError(error: string): SpotifyAuthErrorKind {
  return error === 'access_denied' ? 'denied' : 'unknown'
}

// Cualquier cosa que haya llegado al catch → un motivo. Si no es nuestro
// error (por ejemplo, se cortó internet y fetch tiró TypeError), es 'unknown'.
export function authErrorKind(err: unknown): SpotifyAuthErrorKind {
  return err instanceof SpotifyAuthError ? err.kind : 'unknown'
}

// ¿El ?state que trajo Spotify es el que guardamos al mandar al usuario al
// login? Sin esto, cualquiera podría armar un link /callback?code=... con un
// code SUYO y conectar su Spotify en la cuenta de otra persona (CSRF del
// login). Vacío o faltante nunca es válido.
export function redirectStateMatches(
  expected: string | null,
  received: string | null,
): boolean {
  return Boolean(expected) && expected === received
}
