import type { SpotifyUser, Track } from '../types'
import {
  SpotifyAuthError,
  classifyHttpFailure,
  redirectStateMatches,
} from './spotifyAuthError'
import { fetchOrNetwork } from './dailyError'
import {
  SPOTIFY_STORAGE_KEYS,
  SpotifyApiError,
  decideToken,
  parseTokenResponse,
  refreshFailureIsFinal,
  refreshRequestBody,
  shouldRetryAfterRefresh,
  type TokenSet,
} from './spotifyToken'

// Así quien importa desde lib también tiene la clase y los clasificadores.
export * from './spotifyAuthError'
export * from './spotifyToken'

// --- Configuración ---
// El Client ID sale de tu app en https://developer.spotify.com/dashboard
// y se lee desde .env.local (variable VITE_SPOTIFY_CLIENT_ID).
const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID

// Debe coincidir EXACTO con una Redirect URI registrada en el dashboard.
// Usamos el origen actual para que funcione en local (127.0.0.1:5173) y en Vercel.
function getRedirectUri(): string {
  return `${window.location.origin}/callback`
}
// Permisos que le pedimos al usuario. user-top-read es nuevo: habilita leer
// sus artistas y canciones más escuchados (sus "gustos previos").
const SCOPES = ['user-read-private', 'user-read-email', 'user-top-read']

const AUTH_ENDPOINT = 'https://accounts.spotify.com/authorize'
const TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token'

const VERIFIER_KEY = SPOTIFY_STORAGE_KEYS.verifier
const STATE_KEY = SPOTIFY_STORAGE_KEYS.state
const TOKEN_KEY = SPOTIFY_STORAGE_KEYS.accessToken
const EXPIRES_KEY = SPOTIFY_STORAGE_KEYS.expiresAt
const REFRESH_KEY = SPOTIFY_STORAGE_KEYS.refreshToken

/* ---------- Helpers PKCE ----------
   PKCE = generamos un "verifier" secreto al azar y enviamos su hash
   ("challenge"). Al canjear el code, Spotify verifica que tengamos el
   verifier original. Reemplaza al client secret, que no se puede ocultar
   en el navegador. */

function randomString(length: number): string {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

async function sha256Base64Url(input: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(input),
  )
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

/* ---------- Manejo del token en localStorage ---------- */

function readStoredToken() {
  return {
    accessToken: localStorage.getItem(TOKEN_KEY),
    expiresAt: Number(localStorage.getItem(EXPIRES_KEY) ?? 0),
    refreshToken: localStorage.getItem(REFRESH_KEY),
  }
}

// Devuelve el access token solo si sigue vigente; si no, null. Es sincrónica
// y no renueva: para pedirle algo a Spotify conviene getValidToken(), que
// renueva sola cuando hace falta.
export function getToken(): string | null {
  const stored = readStoredToken()
  if (decideToken(stored, Date.now(), 0) === 'valid') return stored.accessToken
  // Vencido: borramos solo el access token. El refresh_token se queda, porque
  // con él se puede pedir uno nuevo sin pasar otra vez por el login.
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(EXPIRES_KEY)
  return null
}

function saveToken(set: TokenSet): void {
  localStorage.setItem(TOKEN_KEY, set.accessToken)
  localStorage.setItem(EXPIRES_KEY, String(set.expiresAt))
  if (set.refreshToken) localStorage.setItem(REFRESH_KEY, set.refreshToken)
}

// ¿Quedó algo de una conexión anterior en este navegador? Sirve para
// distinguir "nunca conectó" de "conectó pero venció y no se pudo renovar".
export function hasStoredConnection(): boolean {
  const stored = readStoredToken()
  return stored.accessToken !== null || stored.refreshToken !== null
}

// Desconectar Spotify en este navegador: se va todo, también el refresh_token.
export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(EXPIRES_KEY)
  localStorage.removeItem(REFRESH_KEY)
}

// Si dos partes de la app piden renovar a la vez, comparten el mismo pedido:
// así no gastamos (ni invalidamos) el refresh_token dos veces.
let refreshing: Promise<string | null> | null = null

// Pide un access token nuevo con el refresh_token. Devuelve null si el
// refresh_token ya no sirve (hay que reconectar); si el problema es pasajero
// (sin internet, Spotify caído) tira el error y no borra nada.
async function refreshAccessToken(
  refreshToken: string,
): Promise<string | null> {
  if (!CLIENT_ID) return null
  // Sin red tira NetworkError: es pasajero, no se borra el refresh_token.
  const res = await fetchOrNetwork(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: refreshRequestBody(CLIENT_ID, refreshToken),
  })
  if (!res.ok) {
    if (refreshFailureIsFinal(res.status)) {
      clearToken()
      return null
    }
    throw new SpotifyApiError(
      `No se pudo renovar el token: ${res.status}`,
      res.status,
    )
  }
  const set = parseTokenResponse(await res.json(), Date.now(), refreshToken)
  if (!set) {
    clearToken()
    return null
  }
  saveToken(set)
  return set.accessToken
}

// El token listo para usar: el guardado si sigue vigente, o uno renovado si
// venció o está por vencer. null = no hay forma sin reconectar Spotify.
// force: renovar aunque parezca vigente (por ejemplo, después de un 401).
export async function getValidToken(
  options: { force?: boolean } = {},
): Promise<string | null> {
  const stored = readStoredToken()
  const decision = decideToken(stored, Date.now())
  if (decision === 'valid' && !options.force) return stored.accessToken
  // Sin refresh_token no hay cómo renovar: toca reconectar.
  if (!stored.refreshToken) return null

  if (!refreshing) {
    refreshing = refreshAccessToken(stored.refreshToken).finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

// Corre un pedido a Spotify con un token vigente. Si Spotify contesta 401
// (token vencido o revocado), renueva una sola vez y repite. Si no se puede
// renovar, tira SpotifyAuthError('expired') para que la pantalla ofrezca
// reconectar en vez de un Reintentar que nunca va a funcionar.
export async function withSpotifyToken<T>(
  run: (token: string) => Promise<T>,
): Promise<T> {
  const expired = () =>
    new SpotifyAuthError('expired', 'La conexión con Spotify venció')

  const token = await getValidToken()
  if (!token) throw expired()
  try {
    return await run(token)
  } catch (err) {
    if (!shouldRetryAfterRefresh(err, false)) throw err
    const renewed = await getValidToken({ force: true })
    if (!renewed) throw expired()
    try {
      return await run(renewed)
    } catch (retryErr) {
      // Un 401 con el token recién renovado: la conexión no sirve más.
      if (retryErr instanceof SpotifyApiError && retryErr.status === 401) {
        clearToken()
        throw expired()
      }
      throw retryErr
    }
  }
}

/* ---------- Flujo OAuth ---------- */

// Paso 1: mandar al usuario al login oficial de Spotify.
export async function login(): Promise<void> {
  if (!CLIENT_ID) {
    throw new Error(
      'Falta VITE_SPOTIFY_CLIENT_ID. Creá .env.local y reiniciá el dev server.',
    )
  }

  const verifier = randomString(64)
  const challenge = await sha256Base64Url(verifier)
  // Guardamos el verifier para usarlo cuando Spotify nos devuelva.
  localStorage.setItem(VERIFIER_KEY, verifier)
  // state: un valor al azar que Spotify nos devuelve tal cual. Al volver
  // comprobamos que sea el mismo: así un ?code que no salió de un login
  // empezado acá no se canjea.
  const state = randomString(32)
  localStorage.setItem(STATE_KEY, state)

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: getRedirectUri(),
    scope: SCOPES.join(' '),
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
    // Forzamos el diálogo de Spotify siempre, así se puede elegir/cambiar de
    // cuenta en vez de reusar en silencio la sesión ya abierta.
    show_dialog: 'true',
  })

  window.location.href = `${AUTH_ENDPOINT}?${params}`
}

// Cambiar de cuenta: borramos el token actual y mandamos de nuevo al login
// (que ahora fuerza el diálogo de Spotify con show_dialog).
export async function switchAccount(): Promise<void> {
  clearToken()
  await login()
}

// Paso 2: al volver con ?code=...&state=..., comprobamos el state y
// canjeamos el code por un access token.
export async function handleRedirectCallback(
  code: string,
  state: string | null,
): Promise<void> {
  const verifier = localStorage.getItem(VERIFIER_KEY)
  // El state es de un solo uso: lo leemos y lo borramos, salga bien o mal.
  const expectedState = localStorage.getItem(STATE_KEY)
  localStorage.removeItem(STATE_KEY)
  // Primero el verifier: si falta, casi siempre es que el login terminó en
  // otro navegador, y ese aviso le sirve más al usuario.
  if (!verifier) {
    throw new SpotifyAuthError(
      'missing-verifier',
      'Falta el code_verifier en localStorage',
    )
  }
  if (!redirectStateMatches(expectedState, state)) {
    localStorage.removeItem(VERIFIER_KEY)
    throw new SpotifyAuthError(
      'state-mismatch',
      'El state de Spotify no coincide con el guardado',
    )
  }

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    grant_type: 'authorization_code',
    code,
    redirect_uri: getRedirectUri(),
    code_verifier: verifier,
  })

  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
  })
  if (!res.ok) {
    throw new SpotifyAuthError(
      classifyHttpFailure('token', res.status),
      `Canje de token falló: ${res.status}`,
      res.status,
    )
  }

  // Guardamos también el refresh_token: sin él, a la hora el usuario
  // tendría que volver a conectar Spotify.
  const set = parseTokenResponse(await res.json(), Date.now())
  if (!set) {
    throw new SpotifyAuthError(
      'token-exchange',
      'Spotify respondió el canje sin access_token',
    )
  }
  saveToken(set)
  localStorage.removeItem(VERIFIER_KEY)
}

// Paso 3: con el token, pedimos los datos del usuario.
export async function fetchProfile(token: string): Promise<SpotifyUser> {
  const res = await fetch('https://api.spotify.com/v1/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    throw new SpotifyAuthError(
      classifyHttpFailure('profile', res.status),
      `No se pudo leer el perfil: ${res.status}`,
      res.status,
    )
  }
  return res.json()
}

// Gustos del usuario: artistas y canciones más escuchados + géneros.
// Una sola función que junta todo lo que el motor diario necesita.
export async function fetchTaste(token: string): Promise<{
  topArtists: string[]
  topTracks: string[]
  genres: string[]
}> {
  const headers = { Authorization: `Bearer ${token}` }
  // fetchOrNetwork: sin respuesta → NetworkError (aviso de "sin conexión").
  const [artistsRes, tracksRes] = await Promise.all([
    fetchOrNetwork(
      'https://api.spotify.com/v1/me/top/artists?limit=15&time_range=medium_term',
      { headers },
    ),
    fetchOrNetwork(
      'https://api.spotify.com/v1/me/top/tracks?limit=15&time_range=medium_term',
      { headers },
    ),
  ])
  // Con el status adentro, withSpotifyToken puede renovar ante un 401.
  if (!artistsRes.ok)
    throw new SpotifyApiError(
      `No se pudieron leer tus artistas: ${artistsRes.status}`,
      artistsRes.status,
    )
  if (!tracksRes.ok)
    throw new SpotifyApiError(
      `No se pudieron leer tus canciones: ${tracksRes.status}`,
      tracksRes.status,
    )

  const artists = await artistsRes.json()
  const tracks = await tracksRes.json()

  const topArtists: string[] = artists.items.map(
    (artist: { name: string }) => artist.name,
  )

  // Los géneros vienen dentro de cada artista; los juntamos y deduplicamos.
  const genreSet = new Set<string>()
  for (const artist of artists.items as { genres: string[] }[]) {
    for (const genre of artist.genres) genreSet.add(genre)
  }
  const genres = [...genreSet].slice(0, 10)

  const topTracks: string[] = tracks.items.map(
    (track: { name: string; artists: { name: string }[] }) =>
      `${track.name} - ${track.artists.map((a) => a.name).join(', ')}`,
  )

  return { topArtists, topTracks, genres }
}

// Lista de canciones de un álbum, en orden. Hasta 50 temas alcanza para
// casi cualquier disco; si hay más, mostramos los primeros 50.
export async function fetchAlbumTracks(
  token: string,
  albumId: string,
  signal?: AbortSignal,
): Promise<Track[]> {
  const res = await fetch(
    `https://api.spotify.com/v1/albums/${albumId}/tracks?limit=50`,
    { headers: { Authorization: `Bearer ${token}` }, signal },
  )
  // Con el status adentro, withSpotifyToken puede renovar ante un 401.
  if (!res.ok)
    throw new SpotifyApiError(
      `No se pudo leer la lista de canciones: ${res.status}`,
      res.status,
    )
  const data = await res.json()
  return (data.items ?? []).map(
    (t: {
      id: string
      disc_number: number
      track_number: number
      name: string
      duration_ms: number
    }) => ({
      id: t.id,
      disc: t.disc_number,
      n: t.track_number,
      name: t.name,
      durationMs: t.duration_ms,
    }),
  )
}
