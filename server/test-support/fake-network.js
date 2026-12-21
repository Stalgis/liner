// Red falsa para los tests del Descubrimiento del día: un único `fetch` que
// responde según la URL, haciendo de Claude (api.anthropic.com) y de Spotify
// (api.spotify.com). Así los tests no usan red, ni API keys, ni gastan plata.
//
// IMPORTANTE: el SDK de Anthropic guarda la referencia a `fetch` al crear el
// cliente, y daily-core.js lo crea al importarse. Por eso hay que llamar a
// installFakeNetwork() ANTES de importar daily-core.js (con import()
// dinámico, no con un import estático arriba del archivo).

// Arma un álbum con la forma que devuelve la búsqueda de Spotify.
export function spotifyAlbum({
  id,
  name,
  artists,
  releaseDate = '2000',
  type = 'album',
  // Las tapas en sus tamaños, como las manda Spotify. Por defecto, una sola.
  images = [{ url: `https://img.example/${id}.jpg` }],
}) {
  return {
    id,
    name,
    album_type: type,
    release_date: releaseDate,
    artists: artists.map((artistName) => ({ name: artistName })),
    images,
    external_urls: { spotify: `https://open.spotify.com/album/${id}` },
  }
}

// URL de la Supabase falsa: los tests la ponen en SUPABASE_URL.
export const FAKE_SUPABASE_URL = 'https://liner.supabase.test'

// Token falso de Spotify para un usuario: /v1/me responde ese id. Cualquier
// otro token es inválido (401), como uno inventado por un atacante.
export const tokenFor = (userId) => `token:${userId}`

// Liner notes de prueba: lo que Claude devuelve en el paso 2 (sin albumId).
export const LINER_NOTES = {
  year: '1972',
  genre: 'folk',
  hook: 'Un disco para escuchar de noche.',
  artistStory: 'Historia del artista.',
  albumMoment: 'El momento del disco.',
  worldContext: 'Qué pasaba en el mundo.',
  whyYou: 'Por qué a vos.',
  listenFor: 'Qué escuchar.',
}

// --- Login de Liner (Supabase Auth) ----------------------------------------
// Como el proyecto real: tokens firmados con ES256 y la clave pública
// publicada en /auth/v1/.well-known/jwks.json. Los tests firman sus propios
// tokens con esta clave; un token firmado con OTRA clave es como uno de otro
// proyecto o inventado.
const ES256 = { name: 'ECDSA', namedCurve: 'P-256' }
const LINER_KID = 'liner-test-key'
const linerKeys = await crypto.subtle.generateKey(ES256, true, ['sign', 'verify'])
const strangerKeys = await crypto.subtle.generateKey(ES256, true, ['sign', 'verify'])
const linerJwk = {
  ...(await crypto.subtle.exportKey('jwk', linerKeys.publicKey)),
  kid: LINER_KID,
  alg: 'ES256',
  use: 'sig',
}

const base64url = (data) =>
  Buffer.from(typeof data === 'string' ? data : new Uint8Array(data)).toString('base64url')

// Token de sesión de Liner para `userId` (el `sub`, como el id de auth.users).
// options.expired: vencido hace una hora. options.forged: firmado con otra
// clave (de otro proyecto, o inventado). options.claims: reemplaza claims del
// payload (un valor undefined la saca). options.kid: otro id de clave en el
// header (null = sin kid).
export async function linerTokenFor(
  userId,
  { expired = false, forged = false, claims = {}, kid = LINER_KID } = {},
) {
  const now = Math.floor(Date.now() / 1000)
  const header = base64url(
    JSON.stringify({ alg: 'ES256', typ: 'JWT', ...(kid === null ? {} : { kid }) }),
  )
  const payload = base64url(
    JSON.stringify({
      sub: userId,
      aud: 'authenticated',
      role: 'authenticated',
      iss: `${FAKE_SUPABASE_URL}/auth/v1`,
      iat: now - 60,
      exp: expired ? now - 3600 : now + 3600,
      ...claims,
    }),
  )
  const key = (forged ? strangerKeys : linerKeys).privateKey
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    new TextEncoder().encode(`${header}.${payload}`),
  )
  return `${header}.${payload}.${base64url(signature)}`
}

// El token que entrega el Spotify falso a la app (Client Credentials).
const APP_TOKEN = 'app-token'

// Un artista con la forma que devuelve la búsqueda de Spotify.
export function spotifyArtist({ id, name, image = true }) {
  return {
    id,
    name,
    images: image ? [{ url: `https://img.example/${id}.jpg` }] : [],
    external_urls: { spotify: `https://open.spotify.com/artist/${id}` },
  }
}

// Un pedido que nunca responde (servidor colgado). Solo termina si quien lo
// hizo lo cancela con su AbortSignal: así probamos que el código pone
// timeouts. Sin signal, la promesa queda pendiente para siempre (el bug).
function hangUntilAborted(init) {
  return new Promise((_, reject) => {
    const signal = init.signal
    if (!signal) return
    if (signal.aborted) return reject(signal.reason)
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })
}

// `retryAfter` (opcional): el header Retry-After, como lo manda Spotify en
// un 429 (segundos, como string).
const json = (body, status = 200, retryAfter = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json',
      ...(retryAfter === null ? {} : { 'retry-after': retryAfter }),
    },
  })

// ¿Este pedido tiene que fallar? `failTimes` es cuántos pedidos fallan con
// el `status` configurado antes de responder bien (Infinity = siempre). Así
// se prueba "falla una vez y el reintento sale bien".
function shouldFail(config, status) {
  if (status === 200 || config.failTimes <= 0) return false
  config.failTimes -= 1
  return true
}

// Instala el fetch falso y devuelve un controlador para configurarlo e
// inspeccionar lo que se le pidió. Cada test puede cambiar sus campos.
export function installFakeNetwork() {
  const network = {
    claude: {
      // Artistas que Claude propone en el paso 1.
      candidates: [],
      // id del álbum que Claude elige en el paso 2.
      pick: null,
      // Liner notes que devuelve en el paso 2 (null = LINER_NOTES). Sirve
      // para probar respuestas incompletas o con campos de más.
      notes: null,
      // Si es true, Claude rechaza la solicitud (stop_reason "refusal").
      refuse: false,
      // Si es un número, la API de Anthropic responde con ese error HTTP
      // (usar códigos que el SDK no reintenta, como 400).
      httpError: null,
      // Si es true, la API de Anthropic nunca responde (ver hangUntilAborted).
      hang: false,
      // Cuerpos de los pedidos a /v1/messages, en orden.
      requests: [],
    },
    spotify: {
      // Álbumes por nombre de artista, tal como se buscan.
      catalog: {},
      // Código de estado de las búsquedas de álbumes (200 = normal).
      status: 200,
      // Si es true, las búsquedas fallan como si no hubiera red.
      unreachable: false,
      // Si es true, las búsquedas nunca responden (ver hangUntilAborted).
      hang: false,
      // Código de estado para la búsqueda de UN artista (pisa a `status`).
      // Ej.: { 'Vashti Bunyan': 500 }.
      statusByArtist: {},
      // Header Retry-After de las respuestas con error (null = sin header).
      retryAfter: null,
      // Cuántas búsquedas fallan con `status` antes de responder bien.
      failTimes: Infinity,
      // Lo mismo para GET /v1/me (quién es el dueño del token).
      meStatus: 200,
      meRetryAfter: null,
      meFailTimes: Infinity,
      meUnreachable: false,
      meHang: false,
      // Artistas buscados, en orden.
      searches: [],
    },
    // Spotify con las credenciales de la APP (Client Credentials), sin
    // ningún usuario: lo usa la búsqueda de Gustos.
    spotifyApp: {
      // Pedidos de token: { clientId, clientSecret }, en orden.
      tokenRequests: [],
      // Código de estado del pedido de token (200 = credenciales válidas).
      tokenStatus: 200,
      // Resultados de la búsqueda por tipo, tal como los devuelve Spotify.
      results: { artist: [], album: [] },
      // Búsquedas recibidas: { q, type, limit }, en orden.
      searches: [],
      // Código de estado de las búsquedas (200 = normal).
      status: 200,
      // Si es true, Spotify nunca responde, ni al token ni a las búsquedas.
      hang: false,
      // Header Retry-After de las búsquedas con error (null = sin header).
      retryAfter: null,
      // Cuántas búsquedas fallan con `status` antes de responder bien.
      failTimes: Infinity,
    },
    supabase: {
      // La tabla `generaciones`: { id, usuario, resultado }. Todas cuentan
      // como "de hoy" (el corte por día UTC lo prueba la migración en SQL).
      rows: [],
      // Si es true, Supabase no responde.
      unreachable: false,
      // Parámetros de cada llamada a empezar_generacion, en orden.
      rpcCalls: [],
      // La tabla `descubrimientos` (la Discoteca), con sus columnas reales.
      discoteca: [],
      // Si es true, Supabase responde a todo menos a las claves públicas
      // (JWKS): el login se puede verificar pero la base no anda.
      dbUnreachable: false,
      // Pedidos a GET /auth/v1/user (verificación del token en el server).
      userChecks: 0,
    },
  }

  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url)

    if (url.hostname === 'api.anthropic.com') {
      const body = JSON.parse(init.body)
      network.claude.requests.push(body)
      if (network.claude.hang) return hangUntilAborted(init)
      if (network.claude.httpError) {
        return json(
          {
            type: 'error',
            error: { type: 'invalid_request_error', message: 'detalle interno de Anthropic' },
          },
          network.claude.httpError,
        )
      }
      // El paso 1 (candidatos) es el que pide un JSON con "artists". El system
      // puede venir como string o como lista de bloques de texto.
      const system =
        typeof body.system === 'string'
          ? body.system
          : (body.system ?? []).map((block) => block.text).join('\n')
      const isCandidates = system.includes('"artists"')
      const answer = isCandidates
        ? { artists: network.claude.candidates }
        : { albumId: network.claude.pick, ...(network.claude.notes ?? LINER_NOTES) }
      return json({
        id: `msg_${network.claude.requests.length}`,
        type: 'message',
        role: 'assistant',
        model: body.model,
        content: network.claude.refuse
          ? []
          : [{ type: 'text', text: JSON.stringify(answer) }],
        stop_reason: network.claude.refuse ? 'refusal' : 'end_turn',
        stop_sequence: null,
        usage: { input_tokens: 100, output_tokens: 50 },
      })
    }

    if (url.hostname === 'api.spotify.com' && url.pathname === '/v1/me') {
      if (network.spotify.meUnreachable) throw new TypeError('fetch failed')
      if (network.spotify.meHang) return hangUntilAborted(init)
      const me = { failTimes: network.spotify.meFailTimes }
      const meFails = shouldFail(me, network.spotify.meStatus)
      network.spotify.meFailTimes = me.failTimes
      if (meFails) {
        return json(
          { error: { status: network.spotify.meStatus } },
          network.spotify.meStatus,
          network.spotify.meRetryAfter,
        )
      }
      const token = new Headers(init.headers).get('authorization') ?? ''
      const userId = /^Bearer token:(.+)$/.exec(token)?.[1]
      return userId
        ? json({ id: userId })
        : json({ error: { status: 401, message: 'Invalid access token' } }, 401)
    }

    // Token de la app: POST /api/token con grant_type=client_credentials y
    // las credenciales en Basic auth.
    if (url.hostname === 'accounts.spotify.com' && url.pathname === '/api/token') {
      const basic = new Headers(init.headers).get('authorization') ?? ''
      const [clientId, clientSecret] = Buffer.from(basic.replace(/^Basic /, ''), 'base64')
        .toString()
        .split(':')
      network.spotifyApp.tokenRequests.push({ clientId, clientSecret })
      if (network.spotifyApp.hang) return hangUntilAborted(init)
      const grant = new URLSearchParams(String(init.body)).get('grant_type')
      if (network.spotifyApp.tokenStatus !== 200 || grant !== 'client_credentials') {
        return json({ error: 'invalid_client' }, network.spotifyApp.tokenStatus)
      }
      return json({ access_token: APP_TOKEN, token_type: 'Bearer', expires_in: 3600 })
    }

    // Búsqueda con el token de la APP (Gustos): artistas o álbumes por texto.
    const auth = new Headers(init.headers).get('authorization')
    if (url.hostname === 'api.spotify.com' && auth === `Bearer ${APP_TOKEN}`) {
      const type = url.searchParams.get('type')
      network.spotifyApp.searches.push({
        q: url.searchParams.get('q'),
        type,
        limit: Number(url.searchParams.get('limit')),
      })
      if (network.spotifyApp.hang) return hangUntilAborted(init)
      if (shouldFail(network.spotifyApp, network.spotifyApp.status)) {
        return json(
          { error: { status: network.spotifyApp.status } },
          network.spotifyApp.status,
          network.spotifyApp.retryAfter,
        )
      }
      return json({ [`${type}s`]: { items: network.spotifyApp.results[type] ?? [] } })
    }

    if (url.hostname === 'api.spotify.com') {
      if (network.spotify.unreachable) throw new TypeError('fetch failed')
      const artist = /artist:"(.*)"/.exec(url.searchParams.get('q'))?.[1]
      network.spotify.searches.push(artist)
      if (network.spotify.hang) return hangUntilAborted(init)
      const artistStatus = network.spotify.statusByArtist[artist]
      if (artistStatus) return json({ error: { status: artistStatus } }, artistStatus)
      if (shouldFail(network.spotify, network.spotify.status)) {
        return json(
          { error: { status: network.spotify.status } },
          network.spotify.status,
          network.spotify.retryAfter,
        )
      }
      return json({ albums: { items: network.spotify.catalog[artist] ?? [] } })
    }

    if (url.origin === FAKE_SUPABASE_URL) {
      if (network.supabase.unreachable) throw new TypeError('fetch failed')

      if (url.pathname === '/auth/v1/.well-known/jwks.json') {
        return json({ keys: [linerJwk] })
      }

      // GET /auth/v1/user: supabase-js lo usa si no puede verificar la firma
      // con las claves públicas (token sin kid o con una clave desconocida).
      // El Supabase falso no reconoce ninguno de esos tokens.
      if (url.pathname === '/auth/v1/user') {
        network.supabase.userChecks += 1
        return json({ code: 403, error_code: 'bad_jwt', msg: 'invalid JWT' }, 403)
      }

      if (network.supabase.dbUnreachable) throw new TypeError('fetch failed')
      const { rows, discoteca } = network.supabase

      // SELECT … FROM descubrimientos WHERE usuario = … [AND fecha = …]
      if (url.pathname === '/rest/v1/descubrimientos' && (init.method ?? 'GET') === 'GET') {
        const eq = (name) => url.searchParams.get(name)?.replace(/^eq\./, '')
        const usuario = eq('usuario')
        const fecha = eq('fecha')
        const found = discoteca
          .filter((r) => r.usuario === usuario && (!fecha || r.fecha === fecha))
          .sort((a, b) => b.fecha.localeCompare(a.fecha))
        return json(found)
      }

      // INSERT INTO descubrimientos … ON CONFLICT (usuario, fecha) DO NOTHING
      if (url.pathname === '/rest/v1/descubrimientos' && init.method === 'POST') {
        const body = JSON.parse(init.body)
        for (const row of Array.isArray(body) ? body : [body]) {
          const taken = discoteca.some((r) => r.usuario === row.usuario && r.fecha === row.fecha)
          if (!taken) discoteca.push(row)
        }
        return new Response(null, { status: 201 })
      }

      // Misma lógica que la función SQL empezar_generacion (ver la migración).
      if (url.pathname === '/rest/v1/rpc/empezar_generacion') {
        const params = JSON.parse(init.body)
        network.supabase.rpcCalls.push(params)
        if (rows.length >= params.p_tope_global) {
          return json({ permitida: false, motivo: 'global' })
        }
        const fromUser = rows.filter((r) => r.usuario === params.p_usuario)
        if (fromUser.length >= params.p_tope_usuario) {
          return json({ permitida: false, motivo: 'usuario' })
        }
        const row = { id: rows.length + 1, usuario: params.p_usuario, resultado: 'en_curso' }
        rows.push(row)
        return json({ permitida: true, id: row.id })
      }

      // UPDATE generaciones SET resultado = … WHERE id = …
      if (url.pathname === '/rest/v1/generaciones' && init.method === 'PATCH') {
        const id = Number(url.searchParams.get('id')?.replace('eq.', ''))
        const row = rows.find((r) => r.id === id)
        if (row) Object.assign(row, JSON.parse(init.body))
        return new Response(null, { status: 204 })
      }
    }

    throw new Error(`Pedido inesperado en un test: ${url}`)
  }

  return network
}
