// Spotify con las credenciales de la APP de Liner (Client Credentials), sin
// ningún usuario. Sirve para lo que no depende de la cuenta de nadie: buscar
// artistas y álbumes del catálogo. Así funciona para cualquiera, tenga o no
// Spotify conectado (ver ADR 0001).
//
// Necesita VITE_SPOTIFY_CLIENT_ID (el mismo del login de Spotify) y
// SPOTIFY_CLIENT_SECRET, que vive SOLO en el backend.

let cached = null // { token, expiresAt }

// Tiempo máximo de cada pedido a Spotify. Sin esto, un fetch que nunca
// responde deja la búsqueda de Gustos colgada hasta que Vercel corta la
// función. Es un objeto exportado para que los tests lo puedan achicar.
export const timeouts = { requestMs: 8_000 }

// Se leen en cada pedido (no al importar), así un test puede cambiarlas.
function credentials() {
  const clientId = process.env.VITE_SPOTIFY_CLIENT_ID
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET
  return clientId && clientSecret ? { clientId, clientSecret } : null
}

export function hasAppCredentials() {
  return credentials() !== null
}

// Token de la app, reutilizado hasta un minuto antes de que venza.
async function appToken({ fresh = false } = {}) {
  if (!fresh && cached && cached.expiresAt > Date.now()) return cached.token

  const { clientId, clientSecret } = credentials()
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(timeouts.requestMs),
  })
  if (!res.ok) throw new Error(`Spotify no dio token a la app (${res.status})`)

  const { access_token, expires_in } = await res.json()
  cached = { token: access_token, expiresAt: Date.now() + (expires_in - 60) * 1000 }
  return cached.token
}

// GET a la Web API de Spotify con el token de la app. Si el token venció
// (401), pide otro y reintenta UNA vez. Devuelve el JSON o tira un error.
export async function spotifyAppGet(path) {
  let token = await appToken()
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(`https://api.spotify.com/v1${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(timeouts.requestMs),
    })
    if (res.ok) return res.json()
    if (res.status !== 401 || attempt === 1) {
      throw new Error(`Spotify respondió ${res.status}`)
    }
    token = await appToken({ fresh: true })
  }
}
