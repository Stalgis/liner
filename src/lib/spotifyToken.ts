// Reglas del token de Spotify, en funciones puras (sin fetch, sin
// localStorage, sin import.meta.env) para poder testearlas con node --test.
// spotify.ts las usa para decidir cuándo renovar el token.
//
// Contexto: el access token de Spotify dura 1 hora. Al conectarse, Spotify
// también manda un refresh_token, que sirve para pedir un access token nuevo
// sin volver a pasar por el login. Antes lo tirábamos, y pasada la hora el
// usuario quedaba con "Tu sesión expiró" sin forma de salir.

// Las claves que usa Spotify en localStorage. Viven acá (y no en spotify.ts)
// para que storage.ts pueda borrarlas al cerrar sesión sin importar
// spotify.ts, que en Node no carga.
export const SPOTIFY_STORAGE_KEYS = {
  verifier: 'spotify_code_verifier',
  accessToken: 'spotify_access_token',
  expiresAt: 'spotify_token_expires_at',
  refreshToken: 'spotify_refresh_token',
  // El state del login a medio terminar (ver redirectStateMatches).
  state: 'spotify_auth_state',
  // El id de la cuenta de Liner dueña de esta conexión (ver spotifyOwner.ts).
  owner: 'spotify_liner_owner',
} as const

// Renovamos un minuto antes de que venza: así no mandamos un token que
// muere en el camino (por ejemplo, durante la Generación, que tarda).
export const REFRESH_MARGIN_MS = 60_000

// Qué hacer con el token guardado:
// - 'valid': usarlo tal cual;
// - 'refresh': venció o está por vencer, pero hay refresh_token → renovarlo;
// - 'reconnect': no hay forma de seguir sin pasar de nuevo por Spotify.
export type TokenDecision = 'valid' | 'refresh' | 'reconnect'

export interface StoredToken {
  accessToken: string | null
  // Momento de vencimiento en milisegundos (Date.now()). 0 si no hay.
  expiresAt: number
  refreshToken: string | null
}

export function decideToken(
  stored: StoredToken,
  now: number,
  marginMs: number = REFRESH_MARGIN_MS,
): TokenDecision {
  const fresh =
    stored.accessToken !== null &&
    Number.isFinite(stored.expiresAt) &&
    now < stored.expiresAt - marginMs
  if (fresh) return 'valid'
  return stored.refreshToken ? 'refresh' : 'reconnect'
}

// Lo que nos quedamos de la respuesta de /api/token (al canjear el code o al
// renovar). Spotify a veces manda un refresh_token nuevo al renovar y a
// veces no: si no lo manda, se sigue usando el anterior.
export interface TokenSet {
  accessToken: string
  expiresAt: number
  refreshToken: string | null
}

export function parseTokenResponse(
  data: unknown,
  now: number,
  previousRefreshToken: string | null = null,
): TokenSet | null {
  if (typeof data !== 'object' || data === null) return null
  const { access_token, expires_in, refresh_token } = data as Record<
    string,
    unknown
  >
  if (typeof access_token !== 'string' || access_token === '') return null
  // Si no viene la duración asumimos la hora que documenta Spotify.
  const seconds =
    typeof expires_in === 'number' && expires_in > 0 ? expires_in : 3600
  return {
    accessToken: access_token,
    expiresAt: now + seconds * 1000,
    refreshToken:
      typeof refresh_token === 'string' && refresh_token !== ''
        ? refresh_token
        : previousRefreshToken,
  }
}

// El cuerpo del pedido para renovar. Con PKCE la app es "pública": no hay
// client secret, alcanza con el client_id.
export function refreshRequestBody(
  clientId: string,
  refreshToken: string,
): URLSearchParams {
  return new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: clientId,
  })
}

// Cuando falla la renovación: ¿el refresh_token ya no sirve (hay que
// reconectar y conviene borrarlo) o fue un problema pasajero (red, Spotify
// caído) y vale la pena guardarlo para probar después?
// Spotify contesta 400 (invalid_grant) o 401 cuando el refresh_token fue
// revocado o ya no existe.
export function refreshFailureIsFinal(status: number): boolean {
  return status === 400 || status === 401
}

// Error de la API de Spotify con su status HTTP, para poder reaccionar a un
// 401 (token vencido o revocado) renovando una sola vez.
export class SpotifyApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'SpotifyApiError'
    this.status = status
  }
}

// ¿Vale la pena renovar el token y repetir el pedido? Solo ante un 401 y solo
// una vez: si el token recién renovado también da 401, repetir no arregla nada.
export function shouldRetryAfterRefresh(
  err: unknown,
  alreadyRetried: boolean,
): boolean {
  return !alreadyRetried && err instanceof SpotifyApiError && err.status === 401
}
