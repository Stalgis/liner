// Búsqueda para elegir los Gustos (ver GLOSSARY.md): artistas o álbumes del
// catálogo de Spotify, buscados con las credenciales de la app.
//
// Guardar y borrar Gustos NO pasa por acá: el navegador escribe directo en la
// tabla `gustos` de Supabase, y las políticas de RLS (más el máximo de 10)
// cuidan que cada uno toque solo lo suyo. Este endpoint existe porque buscar
// en Spotify necesita el secreto de la app, que no puede ir al navegador.
//
// Pide login de Liner: si no, cualquiera podría gastar nuestra cuota de
// Spotify.

import { verifyLinerToken } from './liner-auth.js'
import { hasAppCredentials, spotifyAppGet } from './spotify-app.js'

const MAX_QUERY_LENGTH = 100
// Spotify en Development Mode no devuelve más de 10 por búsqueda.
const LIMIT = 10
const TYPES = { artista: 'artist', album: 'album' }

const errors = {
  invalid_login: { status: 401, error: 'Tu sesión de Liner expiró. Volvé a entrar.' },
  login_unavailable: { status: 503, error: 'No pudimos buscar ahora. Probá en un rato.' },
  bad_request: { status: 400, error: 'Escribí qué querés buscar.' },
  not_configured: { status: 503, error: 'La búsqueda no está disponible ahora.' },
  spotify: { status: 502, error: 'No pudimos buscar en Spotify. Probá de nuevo.' },
}

const fail = (kind) => ({ status: errors[kind].status, body: { error: errors[kind].error } })

// input = { q, tipo: 'artista' | 'album' }
// return = { status, body: { resultados: [{ tipo, spotifyId, nombre, artista, imagenUrl }] } }
export async function searchGustos(input, { linerToken } = {}) {
  // 1) Validaciones gratis.
  const q = typeof input?.q === 'string' ? input.q.trim() : ''
  const tipo = input?.tipo
  if (!q || q.length > MAX_QUERY_LENGTH || !Object.hasOwn(TYPES, tipo)) {
    return fail('bad_request')
  }

  // 2) Solo usuarios de Liner.
  const login = await verifyLinerToken(linerToken)
  if (!login.ok) return fail(login.reason === 'invalid' ? 'invalid_login' : 'login_unavailable')

  if (!hasAppCredentials()) {
    console.error('[gustos] Falta SPOTIFY_CLIENT_SECRET (o VITE_SPOTIFY_CLIENT_ID).')
    return fail('not_configured')
  }

  // 3) Spotify.
  const type = TYPES[tipo]
  let data
  try {
    data = await spotifyAppGet(
      `/search?q=${encodeURIComponent(q)}&type=${type}&limit=${LIMIT}`,
    )
  } catch (err) {
    console.error('[gustos] Búsqueda en Spotify:', err.message ?? err)
    return fail('spotify')
  }

  const items = data?.[`${type}s`]?.items ?? []
  const resultados = items
    .filter((item) => item?.id && item?.name)
    // Para Gustos, discos de verdad: sin singles ni compilaciones.
    .filter((item) => tipo !== 'album' || item.album_type === 'album')
    .map((item) => ({
      tipo,
      spotifyId: item.id,
      nombre: item.name,
      artista: tipo === 'album' ? (item.artists ?? []).map((a) => a.name).join(', ') : null,
      imagenUrl: item.images?.[0]?.url ?? null,
    }))

  return { status: 200, body: { resultados } }
}
