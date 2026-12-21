// Spotify con las credenciales de la APP de Liner (Client Credentials), sin
// ningún usuario. Sirve para lo que no depende de la cuenta de nadie: buscar
// artistas y álbumes del catálogo. Así funciona para cualquiera, tenga o no
// Spotify conectado (ver ADR 0001).
//
// Necesita VITE_SPOTIFY_CLIENT_ID (el mismo del login de Spotify) y
// SPOTIFY_CLIENT_SECRET, que vive SOLO en el backend.

import { setTimeout as sleep } from 'node:timers/promises'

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

// Ante un 429 ("demasiados pedidos"), si el Retry-After pide esperar menos
// que esto, esperamos y reintentamos UNA vez (mismo criterio que daily-core).
const MAX_RETRY_AFTER_MS = 2_000

// Retry-After en milisegundos, o null si no vino o no es un número de segundos.
function retryAfterMs(res) {
  const header = res.headers.get('retry-after')?.trim()
  return header && /^\d+$/.test(header) ? Number(header) * 1000 : null
}

// GET a la Web API de Spotify con el token de la app. Devuelve el JSON o
// tira un error. Dos reintentos posibles, cada uno UNA sola vez:
//   - 401: el token de la app venció; pide otro y reintenta.
//   - 429 con Retry-After corto: espera lo que pide Spotify y reintenta.
export async function spotifyAppGet(path) {
  let token = await appToken()
  let renewed = false
  let waited = false
  for (;;) {
    const res = await fetch(`https://api.spotify.com/v1${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(timeouts.requestMs),
    })
    if (res.ok) return res.json()

    if (res.status === 401 && !renewed) {
      renewed = true
      token = await appToken({ fresh: true })
      continue
    }
    const wait = res.status === 429 && !waited ? retryAfterMs(res) : null
    if (wait !== null && wait < MAX_RETRY_AFTER_MS) {
      waited = true
      await sleep(wait)
      continue
    }
    throw new Error(`Spotify respondió ${res.status}`)
  }
}
