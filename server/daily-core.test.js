// Tests del Descubrimiento del día, de punta a punta a través de
// generateDaily(input, { linerToken, spotifyToken }). Claude y Spotify son falsos (ver
// test-support/fake-network.js): no hay red, ni API keys, ni costo.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  installFakeNetwork,
  spotifyAlbum,
  tokenFor,
  linerTokenFor,
  FAKE_SUPABASE_URL,
  LINER_NOTES,
} from './test-support/fake-network.js'

// Antes de importar daily-core.js: el SDK de Anthropic toma `fetch` y la API
// key al crear el cliente, y daily-core.js lo crea al importarse.
process.env.ANTHROPIC_API_KEY = 'test-key'
// Los límites diarios se cuentan en la Supabase falsa (como en producción).
process.env.SUPABASE_URL = FAKE_SUPABASE_URL
process.env.SUPABASE_SECRET_KEY = 'sb_secret_test'
const network = installFakeNetwork()
const { generateDaily, timeouts } = await import('./daily-core.js')
// Los tiempos de verdad, para restaurarlos después de cada test.
const REAL_TIMEOUTS = { ...timeouts }

// Los logs del flujo ([daily], [claude]) no aportan nada en los tests.
console.log = () => {}

// Fechas relativas a hoy: el backend solo acepta pedidos de hoy ± 1 día.
const dayFromToday = (offset) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)
const TODAY = dayFromToday(0)
const TOMORROW = dayFromToday(1)

// Cada test arranca con Claude y Spotify funcionando bien; el que quiera una
// falla la configura él mismo.
beforeEach(() => {
  network.claude.refuse = false
  network.claude.httpError = null
  network.claude.hang = false
  network.claude.notes = null
  network.spotify.status = 200
  network.spotify.unreachable = false
  network.spotify.hang = false
  network.spotify.retryAfter = null
  network.spotify.failTimes = Infinity
  network.spotify.statusByArtist = {}
  network.spotify.meRetryAfter = null
  network.spotify.meFailTimes = Infinity
  network.spotify.meStatus = 200
  network.spotify.meUnreachable = false
  network.spotify.meHang = false
  Object.assign(timeouts, REAL_TIMEOUTS)
  // Cada test arranca con el contador de Generaciones del día en cero.
  network.supabase.rows = []
  network.supabase.rpcCalls = []
  network.supabase.unreachable = false
  network.supabase.dbUnreachable = false
  network.supabase.discoteca = []
})

// Pedido base (lo que manda el navegador; el usuario NO va en el body).
function dailyRequest(overrides = {}) {
  return {
    date: TODAY,
    topArtists: ['Nick Drake'],
    topTracks: ['Pink Moon'],
    genres: ['folk'],
    ...overrides,
  }
}

// Pide el Descubrimiento del día como el usuario de Liner `userId` (sale del
// token de Liner). Por defecto su Spotify conectado tiene el mismo id;
// `spotifyUser` lo cambia. Cada test usa su propio userId: el cache y el
// historial del módulo viven en memoria y se comparten entre tests.
async function askDaily(userId, overrides = {}, { spotifyUser = userId } = {}) {
  return generateDaily(dailyRequest(overrides), {
    linerToken: await linerTokenFor(userId),
    spotifyToken: tokenFor(spotifyUser),
  })
}

test('el Descubrimiento del día es un Álbum disponible: datos de Spotify, Liner notes de Claude', async () => {
  network.claude.candidates = ['Vashti Bunyan']
  network.claude.pick = 'just-another-diamond-day'
  network.spotify.catalog = {
    'Vashti Bunyan': [
      spotifyAlbum({
        id: 'just-another-diamond-day',
        name: 'Just Another Diamond Day',
        artists: ['Vashti Bunyan'],
        // Fecha de una reedición: el año que se muestra tiene que ser el de Claude.
        releaseDate: '2000-07-25',
      }),
    ],
  }

  const { status, body } = await askDaily('happy-path')

  assert.equal(status, 200)
  assert.equal(body.cached, false)
  assert.deepEqual(body.daily, {
    ...LINER_NOTES,
    album: 'Just Another Diamond Day',
    artist: 'Vashti Bunyan',
    coverUrl: 'https://img.example/just-another-diamond-day.jpg',
    spotifyUrl: 'https://open.spotify.com/album/just-another-diamond-day',
  })
  assert.ok(!('albumId' in body.daily), 'albumId no debe llegar al usuario')
})

// --- El Descubrimiento del día es un Álbum disponible y no se repite (#3) ---

// La discografía de prueba de Vashti Bunyan, con todo lo que NO debería llegar
// a Claude: ediciones repetidas, un single, una compilación y un artista
// de nombre parecido.
const VASHTI = {
  'Vashti Bunyan': [
    spotifyAlbum({ id: 'diamond-remaster', name: 'Just Another Diamond Day (Remastered 2000)', artists: ['Vashti Bunyan'], releaseDate: '2000-07-25' }),
    spotifyAlbum({ id: 'diamond', name: 'Just Another Diamond Day', artists: ['Vashti Bunyan'], releaseDate: '1970-12-01' }),
    spotifyAlbum({ id: 'diamond-deluxe', name: 'Just Another Diamond Day (Deluxe Edition)', artists: ['Vashti Bunyan'], releaseDate: '2010-01-01' }),
    spotifyAlbum({ id: 'lookaftering', name: 'Lookaftering', artists: ['Vashti Bunyan'], releaseDate: '2005-10-03' }),
    spotifyAlbum({ id: 'single', name: 'Some Things Just Stick in Your Mind', artists: ['Vashti Bunyan'], type: 'single' }),
    spotifyAlbum({ id: 'compilation', name: 'Some Things Just Stick in Your Mind: Singles and Demos', artists: ['Vashti Bunyan'], type: 'compilation' }),
    spotifyAlbum({ id: 'tribute', name: 'Diamond Days', artists: ['Vashti Bunyan Tribute Band'] }),
  ],
}

// Configura a Claude y a Spotify con la discografía de Vashti Bunyan.
function useVashti(pick = 'diamond') {
  network.claude.candidates = ['Vashti Bunyan']
  network.claude.pick = pick
  network.spotify.catalog = VASHTI
}

// La lista de discos que recibió Claude en el último paso de Liner notes,
// como líneas "id · artista · título · fecha".
function albumListSentToClaude() {
  const lastRequest = network.claude.requests.at(-1)
  const [, list] = lastRequest.messages[0].content.split('Discos disponibles:\n')
  return list.split('\n')
}

const listedIds = () => albumListSentToClaude().map((line) => line.split(' · ')[0])

test('Claude elige de una lista con una edición por disco, sin singles, compilaciones ni artistas parecidos', async () => {
  useVashti()

  const { status } = await askDaily('list-shape')

  assert.equal(status, 200)
  assert.deepEqual(albumListSentToClaude(), [
    // De las tres ediciones queda la que no tiene sufijo (aunque no sea la primera).
    'diamond · Vashti Bunyan · Just Another Diamond Day · 1970-12-01',
    'lookaftering · Vashti Bunyan · Lookaftering · 2005-10-03',
  ])
})

test('el segundo pedido del mismo día sale del cache, sin llamar a Claude', async () => {
  useVashti()
  const first = await askDaily('same-day')
  const claudeCallsBefore = network.claude.requests.length

  const second = await askDaily('same-day')

  assert.equal(second.status, 200)
  assert.equal(second.body.cached, true)
  assert.deepEqual(second.body.daily, first.body.daily)
  assert.equal(network.claude.requests.length, claudeCallsBefore)
})

test('al día siguiente, el álbum ya propuesto no vuelve a la lista', async () => {
  useVashti('diamond')
  await askDaily('next-day', { date: TODAY })

  useVashti('lookaftering')
  const { body } = await askDaily('next-day', { date: TOMORROW })

  assert.deepEqual(listedIds(), ['lookaftering'])
  assert.equal(body.daily.album, 'Lookaftering')
})

test('el historial del navegador excluye un álbum aunque el server no lo recuerde', async () => {
  useVashti('lookaftering')

  const { status } = await askDaily('browser-history', {
    history: ['Just Another Diamond Day — Vashti Bunyan'],
  })

  assert.equal(status, 200)
  assert.deepEqual(listedIds(), ['lookaftering'])
})

test('un historial del navegador mal formado se ignora y el pedido sale bien', async () => {
  for (const [userId, history] of [
    ['history-not-array', 'Just Another Diamond Day — Vashti Bunyan'],
    ['history-bad-entries', [42, null, { album: 'x' }, 'x'.repeat(500)]],
  ]) {
    useVashti()

    const { status } = await askDaily(userId, { history })

    assert.equal(status, 200, userId)
    assert.deepEqual(listedIds(), ['diamond', 'lookaftering'], userId)
  }
})

test('remember trae el álbum elegido, también cuando sale del cache', async () => {
  useVashti()

  const fresh = await askDaily('remember-200')
  const cached = await askDaily('remember-200')

  assert.deepEqual(fresh.body.remember, ['Just Another Diamond Day — Vashti Bunyan'])
  assert.equal(cached.body.cached, true)
  assert.deepEqual(cached.body.remember, ['Just Another Diamond Day — Vashti Bunyan'])
})

test('si ningún candidato tiene discos, el 422 trae en remember a esos artistas', async () => {
  network.claude.candidates = ['Artista Fantasma', 'Otro Fantasma']
  network.spotify.catalog = {}

  const { status, body } = await askDaily('remember-422')

  assert.equal(status, 422)
  assert.deepEqual(body.remember, ['Artista Fantasma', 'Otro Fantasma'])
})

// --- Errores claros y protecciones de costo (#4) ---

// Cuántas llamadas a Claude hace `run()`.
async function countClaudeCalls(run) {
  const before = network.claude.requests.length
  const result = await run()
  return { ...result, claudeCalls: network.claude.requests.length - before }
}

test('dos pedidos simultáneos del mismo usuario y día generan un solo Descubrimiento del día', async () => {
  useVashti()

  const { claudeCalls, both } = await countClaudeCalls(async () => ({
    both: await Promise.all([
      askDaily('simultaneous'),
      askDaily('simultaneous'),
    ]),
  }))

  assert.equal(claudeCalls, 2, 'una generación = candidatos + Liner notes')
  assert.equal(both[0].status, 200)
  assert.deepEqual(both[1].body.daily, both[0].body.daily)
})

test('si Claude elige un álbum que no está en la lista, es un 502 y no se inventa nada', async () => {
  useVashti('un-disco-inventado')

  const { status, body } = await askDaily('invented-id')

  assert.equal(status, 502)
  assert.equal(body.daily, undefined)
})

test('si la sesión de Spotify venció, es un 401 y no se pagan Liner notes', async () => {
  useVashti()
  network.spotify.status = 401

  const { status, body, claudeCalls } = await countClaudeCalls(() =>
    askDaily('spotify-401'),
  )

  assert.equal(status, 401)
  assert.equal(body.error, 'Tu sesión expiró, volvé a entrar.')
  assert.equal(claudeCalls, 1, 'solo la de candidatos')
})

test('si Spotify no responde (500 o sin red), es un 502 y no se pagan Liner notes', async () => {
  for (const [userId, breakSpotify] of [
    ['spotify-500', () => { network.spotify.status = 500 }],
    ['spotify-down', () => { network.spotify.unreachable = true }],
  ]) {
    useVashti()
    network.spotify.status = 200
    network.spotify.unreachable = false
    breakSpotify()

    const { status, body, claudeCalls } = await countClaudeCalls(() =>
      askDaily(userId),
    )

    assert.equal(status, 502, userId)
    assert.equal(body.error, 'No pudimos consultar Spotify, probá de nuevo.', userId)
    assert.equal(claudeCalls, 1, `${userId}: solo la de candidatos`)
  }
})

test('si ningún candidato tiene discos en Spotify, es un 422 y no se pagan Liner notes', async () => {
  network.claude.candidates = ['Artista Fantasma']
  network.spotify.catalog = {}

  const { status, body, claudeCalls } = await countClaudeCalls(() =>
    askDaily('no-albums'),
  )

  assert.equal(status, 422)
  assert.equal(
    body.error,
    'Hoy no encontramos en Spotify los discos que te íbamos a proponer. Tocá Reintentar y buscamos otros.',
  )
  assert.equal(claudeCalls, 1)
})

test('sin token de Spotify es un 401 antes de llamar a Claude', async () => {
  useVashti()

  const { status, claudeCalls } = await countClaudeCalls(async () =>
    generateDaily(dailyRequest(), { linerToken: await linerTokenFor('no-spotify') }),
  )

  assert.equal(status, 401)
  assert.equal(claudeCalls, 0)
})

test('si Claude rechaza la solicitud, es un 422 con un mensaje de producto', async (t) => {
  useVashti()
  network.claude.refuse = true
  t.mock.method(console, 'error', () => {})

  const { status, body } = await askDaily('refusal')

  assert.equal(status, 422)
  assert.equal(
    body.error,
    'Hoy no pudimos armar tu descubrimiento con estos gustos. Probá de nuevo o sumá otros.',
  )
})

test('las dos llamadas a Claude usan Opus 4.8 con effort low', async () => {
  useVashti()

  const { claudeCalls } = await countClaudeCalls(() =>
    askDaily('model'),
  )

  assert.equal(claudeCalls, 2)
  for (const request of network.claude.requests.slice(-2)) {
    assert.equal(request.model, 'claude-opus-4-8')
    assert.equal(request.output_config.effort, 'low')
  }
})

// --- Seguridad: nadie gasta créditos ni toca el Descubrimiento del día ajeno ---

test('un token de Spotify inventado es un 401 sin llamar a Claude', async () => {
  useVashti()

  const { status, claudeCalls } = await countClaudeCalls(async () =>
    generateDaily(dailyRequest(), {
      linerToken: await linerTokenFor('fake-spotify'),
      spotifyToken: 'x',
    }),
  )

  assert.equal(status, 401)
  assert.equal(claudeCalls, 0)
})

test('si no se puede confirmar el token con Spotify (500 o sin red), es un 502 sin llamar a Claude', async () => {
  for (const [userId, breakMe] of [
    ['me-500', () => { network.spotify.meStatus = 500 }],
    ['me-down', () => { network.spotify.meUnreachable = true }],
  ]) {
    useVashti()
    network.spotify.meStatus = 200
    network.spotify.meUnreachable = false
    breakMe()

    const { status, claudeCalls } = await countClaudeCalls(() => askDaily(userId))

    assert.equal(status, 502, userId)
    assert.equal(claudeCalls, 0, userId)
  }
})

test('el userId del body se ignora: no se puede leer ni escribir el Descubrimiento del día de otra persona', async () => {
  useVashti('diamond')
  // El atacante, con su propio token, se hace pasar por la víctima.
  const attack = await askDaily('attacker', { userId: 'victim' })
  assert.equal(attack.status, 200)

  // Sin token, pedir "como la víctima" no devuelve nada del cache.
  const peek = await generateDaily(dailyRequest({ userId: 'victim' }), {})
  assert.equal(peek.status, 401)
  assert.equal(peek.body.daily, undefined)

  // La víctima no recibe lo que generó el atacante: se le genera el suyo.
  // (Manda su propio id en el body, como hacía la versión anterior del
  // frontend: si el server confiara en el body, acá vería lo del atacante.)
  useVashti('lookaftering')
  const { body, claudeCalls } = await countClaudeCalls(() =>
    askDaily('victim', { userId: 'victim' }),
  )
  assert.equal(body.cached, false)
  assert.equal(body.daily.album, 'Lookaftering')
  assert.equal(claudeCalls, 2)
})

test('una fecha mal formada o lejana de hoy es un 400 sin llamar a Claude', async () => {
  for (const date of ['ayer', '2026-13-45', dayFromToday(3), dayFromToday(-3), 20261215]) {
    useVashti()

    const { status, claudeCalls } = await countClaudeCalls(() =>
      askDaily(`bad-date-${date}`, { date }),
    )

    assert.equal(status, 400, String(date))
    assert.equal(claudeCalls, 0, String(date))
  }
})

test('los gustos que manda el navegador llegan a Claude acotados: 20 por lista, 200 caracteres cada uno', async () => {
  useVashti()
  const huge = Array.from({ length: 1000 }, (_, i) => `${i}`.padEnd(10_000, 'x'))

  const { status } = await askDaily('huge-input', {
    topArtists: huge,
    topTracks: huge,
    genres: huge,
  })

  assert.equal(status, 200)
  const prompt = network.claude.requests.at(-2).messages[0].content
  for (const label of ['Artistas favoritos', 'Canciones favoritas', 'Géneros que escucha']) {
    const line = prompt.split('\n').find((l) => l.startsWith(label))
    const items = line.slice(label.length + 2).split(', ')
    assert.equal(items.length, 20, label)
    assert.ok(items.every((item) => item.length <= 200), label)
  }
})

test('datos con tipos raros no rompen el server: se descartan', async () => {
  useVashti()

  const { status } = await askDaily('weird-types', {
    topArtists: 'abc',
    topTracks: ['Pink Moon', 42, null, { x: 1 }],
    genres: null,
  })

  assert.equal(status, 200)
})

test('un error interno no le muestra detalles al usuario', async (t) => {
  useVashti()
  network.claude.httpError = 400
  // El detalle va al log del server (console.error); acá no lo mostramos.
  t.mock.method(console, 'error', () => {})

  const { status, body } = await askDaily('internal-error')

  assert.equal(status, 500)
  assert.equal(body.error, 'Algo salió mal armando tu descubrimiento. Probá de nuevo.')
})

// --- Límites diarios de Generaciones ---

// Una Generación que termina en error (ningún candidato con discos): no
// queda en el cache, así que cada pedido es una Generación nueva.
function useNoAlbums() {
  network.claude.candidates = ['Artista Fantasma']
  network.spotify.catalog = {}
}

test('un usuario tiene 5 Generaciones por día: la 6.ª es un 429 sin llamar a Claude', async () => {
  useNoAlbums()
  for (let i = 1; i <= 5; i++) {
    const { status } = await askDaily('five-per-day')
    assert.equal(status, 422, `Generación ${i}`)
  }

  const { status, body, claudeCalls } = await countClaudeCalls(() => askDaily('five-per-day'))

  assert.equal(status, 429)
  assert.equal(body.error, 'Por hoy ya generaste varios descubrimientos. Volvé mañana.')
  assert.equal(claudeCalls, 0)
})

test('el tope de un usuario no afecta a los demás', async () => {
  useNoAlbums()
  for (let i = 0; i < 5; i++) await askDaily('heavy-user')

  useVashti()
  const { status } = await askDaily('other-user')

  assert.equal(status, 200)
})

test('con 100 Generaciones en el día de todo Liner, nadie más genera', async () => {
  network.supabase.rows = Array.from({ length: 100 }, (_, i) => ({
    id: i + 1,
    usuario: `someone-${i}`,
    resultado: 'ok',
  }))
  useVashti()

  const { status, body, claudeCalls } = await countClaudeCalls(() => askDaily('late-user'))

  assert.equal(status, 429)
  assert.equal(body.error, 'Liner está con mucha demanda hoy. Probá de nuevo mañana.')
  assert.equal(claudeCalls, 0)
})

test('mostrar el Descubrimiento del día ya armado no es una Generación', async () => {
  useVashti()

  await askDaily('cached-user')
  await askDaily('cached-user')
  await askDaily('cached-user')

  assert.equal(network.supabase.rows.length, 1)
})

test('dos pedidos simultáneos cuentan una sola Generación', async () => {
  useVashti()

  await Promise.all([askDaily('simultaneous-count'), askDaily('simultaneous-count')])

  assert.equal(network.supabase.rows.length, 1)
})

test('cada Generación queda anotada con cómo terminó y a nombre del usuario del token', async () => {
  useVashti()
  await askDaily('outcome-user', { userId: 'otra-persona' })
  useNoAlbums()
  await askDaily('outcome-user-2')

  assert.deepEqual(
    network.supabase.rows.map(({ usuario, resultado }) => ({ usuario, resultado })),
    [
      { usuario: 'outcome-user', resultado: 'ok' },
      { usuario: 'outcome-user-2', resultado: 'error' },
    ],
  )
  assert.deepEqual(network.supabase.rpcCalls[0], {
    p_usuario: 'outcome-user',
    p_tope_usuario: 5,
    p_tope_global: 100,
  })
})

test('si Supabase no responde, es un 503 sin llamar a Claude', async (t) => {
  useVashti()
  network.supabase.unreachable = true
  t.mock.method(console, 'error', () => {})

  const { status, body, claudeCalls } = await countClaudeCalls(() => askDaily('supabase-down'))

  assert.equal(status, 503)
  assert.equal(body.error, 'No pudimos generar tu descubrimiento ahora. Probá en un rato.')
  assert.equal(claudeCalls, 0)
})

// --- Login de Liner (#7): el usuario sale del token de Liner ---------------

test('sin token de Liner es un 401 sin llamar a Claude', async () => {
  useVashti()

  const { status, body, claudeCalls } = await countClaudeCalls(() =>
    generateDaily(dailyRequest(), { spotifyToken: tokenFor('no-liner') }),
  )

  assert.equal(status, 401)
  assert.equal(body.error, 'Tu sesión de Liner expiró. Volvé a entrar.')
  assert.equal(claudeCalls, 0)
})

test('un token de Liner vencido, inventado o de otro proyecto es un 401 sin llamar a Claude', async () => {
  useVashti()
  for (const linerToken of [
    await linerTokenFor('expired', { expired: true }),
    await linerTokenFor('forged', { forged: true }),
    'no.es.un-jwt',
  ]) {
    const { status, claudeCalls } = await countClaudeCalls(() =>
      generateDaily(dailyRequest(), { linerToken, spotifyToken: tokenFor('forged') }),
    )
    assert.equal(status, 401)
    assert.equal(claudeCalls, 0)
  }
})

test('si no se puede verificar el login (Supabase no responde), es un 503 sin llamar a Claude', async (t) => {
  useVashti()
  network.supabase.unreachable = true
  t.mock.method(console, 'error', () => {})

  const { status, claudeCalls } = await countClaudeCalls(() => askDaily('jwks-down'))

  assert.equal(status, 503)
  assert.equal(claudeCalls, 0)
})

test('las Generaciones se anotan a nombre del usuario de Liner, no de su cuenta de Spotify', async () => {
  useVashti()

  await askDaily('liner-user', {}, { spotifyUser: 'spotify-user' })

  assert.deepEqual(
    network.supabase.rows.map((r) => r.usuario),
    ['liner-user'],
  )
})

test('dos usuarios de Liner con la misma cuenta de Spotify tienen cada uno su Descubrimiento del día', async () => {
  useVashti('diamond')
  await askDaily('shared-a', {}, { spotifyUser: 'shared-spotify' })

  useVashti('lookaftering')
  const { body } = await askDaily('shared-b', {}, { spotifyUser: 'shared-spotify' })

  assert.equal(body.cached, false)
  assert.equal(body.daily.album, 'Lookaftering')
})

// --- La Discoteca (#7): cada Descubrimiento del día queda guardado ----------

test('un Descubrimiento del día nuevo queda guardado en la Discoteca del usuario', async () => {
  useVashti()

  await askDaily('saves')

  assert.deepEqual(network.supabase.discoteca, [
    {
      usuario: 'saves',
      fecha: TODAY,
      album: 'Just Another Diamond Day',
      artista: 'Vashti Bunyan',
      anio: LINER_NOTES.year,
      genero: LINER_NOTES.genre,
      spotify_album_id: 'diamond',
      cover_url: 'https://img.example/diamond.jpg',
      spotify_url: 'https://open.spotify.com/album/diamond',
      liner_notes: {
        hook: LINER_NOTES.hook,
        artistStory: LINER_NOTES.artistStory,
        albumMoment: LINER_NOTES.albumMoment,
        worldContext: LINER_NOTES.worldContext,
        whyYou: LINER_NOTES.whyYou,
        listenFor: LINER_NOTES.listenFor,
      },
    },
  ])
})

test('si el de hoy ya está en la Discoteca, se devuelve sin llamar a Claude ni contar una Generación', async () => {
  // Lo generó otra instancia del server (o antes de un reinicio): este
  // proceso no lo tiene en memoria, pero está guardado.
  network.supabase.discoteca.push({
    usuario: 'stored',
    fecha: TODAY,
    album: 'Pink Moon',
    artista: 'Nick Drake',
    anio: '1972',
    genero: 'folk',
    spotify_album_id: 'pink-moon',
    cover_url: 'https://img.example/pink-moon.jpg',
    spotify_url: 'https://open.spotify.com/album/pink-moon',
    liner_notes: { ...LINER_NOTES, year: undefined, genre: undefined },
  })
  useVashti()

  const { status, body, claudeCalls } = await countClaudeCalls(() => askDaily('stored'))

  assert.equal(status, 200)
  assert.equal(claudeCalls, 0)
  assert.equal(network.supabase.rows.length, 0)
  assert.equal(body.cached, true)
  assert.deepEqual(body.daily, {
    album: 'Pink Moon',
    artist: 'Nick Drake',
    year: '1972',
    genre: 'folk',
    hook: LINER_NOTES.hook,
    artistStory: LINER_NOTES.artistStory,
    albumMoment: LINER_NOTES.albumMoment,
    worldContext: LINER_NOTES.worldContext,
    whyYou: LINER_NOTES.whyYou,
    listenFor: LINER_NOTES.listenFor,
    coverUrl: 'https://img.example/pink-moon.jpg',
    spotifyUrl: 'https://open.spotify.com/album/pink-moon',
  })
})

test('lo que ya está en la Discoteca no se vuelve a proponer, aunque el server no lo recuerde', async () => {
  network.supabase.discoteca.push({
    usuario: 'discoteca-history',
    fecha: dayFromToday(-1),
    album: 'Just Another Diamond Day',
    artista: 'Vashti Bunyan',
    anio: '1970',
    genero: 'folk',
    spotify_album_id: 'diamond',
    cover_url: 'c',
    spotify_url: 's',
    liner_notes: {},
  })
  useVashti('lookaftering')

  const { body } = await askDaily('discoteca-history')

  assert.equal(body.daily.album, 'Lookaftering')
  assert.ok(!albumListSentToClaude().some((line) => line.includes('Just Another Diamond Day')))
})

test('si la Discoteca no responde, es un 503 sin llamar a Claude', async (t) => {
  useVashti()
  network.supabase.dbUnreachable = true
  t.mock.method(console, 'error', () => {})

  const { status, claudeCalls } = await countClaudeCalls(() => askDaily('db-down'))

  assert.equal(status, 503)
  assert.equal(claudeCalls, 0)
})

// --- Generación robusta: nada queda colgado hasta que Vercel corte ---------
// Vercel corta la función a los 60 s y, si corta él, la Generación queda
// "en_curso" para siempre (y le gasta el cupo al usuario). Estos tests
// achican los tiempos para no esperar de verdad.

test('si Claude no responde, la Generación se corta sola: 504 y queda anotada como error', { timeout: 5_000 }, async (t) => {
  useVashti()
  network.claude.hang = true
  timeouts.generationMs = 100
  t.mock.method(console, 'error', () => {})

  const { status, body } = await askDaily('claude-hangs')

  assert.equal(status, 504)
  assert.equal(body.error, 'Tardamos demasiado en armar tu descubrimiento. Probá de nuevo.')
  assert.deepEqual(
    network.supabase.rows.map(({ usuario, resultado }) => ({ usuario, resultado })),
    [{ usuario: 'claude-hangs', resultado: 'error' }],
  )
})

test('si una búsqueda en Spotify no responde, se corta a los pocos segundos y no se pagan Liner notes', { timeout: 5_000 }, async (t) => {
  useVashti()
  network.spotify.hang = true
  timeouts.spotifyMs = 50
  t.mock.method(console, 'error', () => {})

  const { status, body, claudeCalls } = await countClaudeCalls(() => askDaily('spotify-hangs'))

  assert.equal(status, 502)
  assert.equal(body.error, 'No pudimos consultar Spotify, probá de nuevo.')
  assert.equal(claudeCalls, 1, 'solo la de candidatos')
  assert.equal(network.supabase.rows[0].resultado, 'error')
})

test('si Spotify no responde al confirmar el token, es un 502 sin llamar a Claude', { timeout: 5_000 }, async (t) => {
  useVashti()
  network.spotify.meHang = true
  timeouts.spotifyMs = 50
  t.mock.method(console, 'error', () => {})

  const { status, claudeCalls } = await countClaudeCalls(() => askDaily('me-hangs'))

  assert.equal(status, 502)
  assert.equal(claudeCalls, 0)
})

test('un error pasajero de Claude (529) se reintenta UNA sola vez', { timeout: 10_000 }, async (t) => {
  useVashti()
  network.claude.httpError = 529
  t.mock.method(console, 'error', () => {})

  const { status, claudeCalls } = await countClaudeCalls(() => askDaily('claude-529'))

  assert.equal(status, 500)
  assert.equal(claudeCalls, 2, 'el pedido original y un reintento')
  assert.equal(network.supabase.rows[0].resultado, 'error')
})

// --- 429 de Spotify: Retry-After ---------------------------------------------

const RATE_LIMITED = 'Spotify nos pidió que esperemos un poco. Probá de nuevo en unos minutos.'

test('un 429 de Spotify con Retry-After corto se espera y se reintenta una vez', async (t) => {
  useVashti()
  network.spotify.status = 429
  network.spotify.retryAfter = '0'
  network.spotify.failTimes = 1
  t.mock.method(console, 'warn', () => {})
  const searchesBefore = network.spotify.searches.length

  const { status } = await askDaily('spotify-429-retry')

  assert.equal(status, 200)
  assert.equal(network.spotify.searches.length - searchesBefore, 2, 'la búsqueda y su reintento')
})

test('un 429 de Spotify con Retry-After largo no se espera: 503 con un mensaje claro', async (t) => {
  useVashti()
  network.spotify.status = 429
  network.spotify.retryAfter = '30'
  t.mock.method(console, 'error', () => {})
  const searchesBefore = network.spotify.searches.length

  const { status, body, claudeCalls } = await countClaudeCalls(() => askDaily('spotify-429-long'))

  assert.equal(status, 503)
  assert.equal(body.error, RATE_LIMITED)
  assert.equal(network.spotify.searches.length - searchesBefore, 1, 'sin reintento')
  assert.equal(claudeCalls, 1, 'solo la de candidatos')
})

test('si el reintento también da 429, se rinde con el mensaje de Spotify saturado', async (t) => {
  useVashti()
  network.spotify.status = 429
  network.spotify.retryAfter = '0'
  t.mock.method(console, 'warn', () => {})
  const searchesBefore = network.spotify.searches.length

  const { status, body } = await askDaily('spotify-429-twice')

  assert.equal(status, 503)
  assert.equal(body.error, RATE_LIMITED)
  assert.equal(network.spotify.searches.length - searchesBefore, 2)
})

test('un 429 al confirmar el token con Spotify da el mensaje de Spotify saturado, sin llamar a Claude', async (t) => {
  useVashti()
  network.spotify.meStatus = 429
  network.spotify.meRetryAfter = '30'
  t.mock.method(console, 'error', () => {})

  const { status, body, claudeCalls } = await countClaudeCalls(() => askDaily('me-429'))

  assert.equal(status, 503)
  assert.equal(body.error, RATE_LIMITED)
  assert.equal(claudeCalls, 0)
})

test('un 429 al confirmar el token con Retry-After corto se reintenta y sigue', async (t) => {
  useVashti()
  network.spotify.meStatus = 429
  network.spotify.meRetryAfter = '0'
  network.spotify.meFailTimes = 1
  t.mock.method(console, 'warn', () => {})

  const { status } = await askDaily('me-429-retry')

  assert.equal(status, 200)
})

// --- Candidatos de Claude: validados y acotados -----------------------------

// Lookaftering de Vashti y un disco de Linda Perhacs, cada uno de un candidato.
function useTwoCandidates() {
  network.claude.candidates = ['Vashti Bunyan', 'Linda Perhacs']
  network.claude.pick = 'parallelograms'
  network.spotify.catalog = {
    ...VASHTI,
    'Linda Perhacs': [
      spotifyAlbum({ id: 'parallelograms', name: 'Parallelograms', artists: ['Linda Perhacs'] }),
    ],
  }
}

test('los candidatos raros de Claude se limpian: solo textos, sin repetir y a lo sumo 4', async () => {
  network.claude.candidates = [
    42, null, { name: 'x' }, '   ', 'Vashti Bunyan', 'Vashti Bunyan', 'B', 'C', 'D', 'E', 'F',
  ]
  network.claude.pick = 'diamond'
  network.spotify.catalog = VASHTI
  const searchesBefore = network.spotify.searches.length

  const { status } = await askDaily('weird-candidates')

  assert.equal(status, 200)
  assert.deepEqual(network.spotify.searches.slice(searchesBefore), ['Vashti Bunyan', 'B', 'C', 'D'])
})

test('si Claude no devuelve ningún candidato que sea texto, es un 502 sin buscar en Spotify', async () => {
  network.claude.candidates = [42, null, ['Vashti Bunyan']]
  const searchesBefore = network.spotify.searches.length

  const { status, claudeCalls } = await countClaudeCalls(() => askDaily('no-string-candidates'))

  assert.equal(status, 502)
  assert.equal(claudeCalls, 1)
  assert.equal(network.spotify.searches.length, searchesBefore)
})

test('si la búsqueda de un candidato falla, se sigue con los que respondieron', async (t) => {
  useTwoCandidates()
  network.spotify.statusByArtist = { 'Vashti Bunyan': 500 }
  t.mock.method(console, 'error', () => {})
  t.mock.method(console, 'warn', () => {})

  const { status, body } = await askDaily('one-candidate-fails')

  assert.equal(status, 200)
  assert.equal(body.daily.album, 'Parallelograms')
  assert.deepEqual(listedIds(), ['parallelograms'])
})

test('si un candidato falla y el otro no tiene discos, remember trae solo al que se revisó', async (t) => {
  network.claude.candidates = ['Vashti Bunyan', 'Artista Fantasma']
  network.spotify.catalog = VASHTI
  network.spotify.statusByArtist = { 'Vashti Bunyan': 500 }
  t.mock.method(console, 'error', () => {})
  t.mock.method(console, 'warn', () => {})

  const { status, body } = await askDaily('one-fails-other-empty')

  assert.equal(status, 422)
  assert.deepEqual(body.remember, ['Artista Fantasma'])
})

// --- Liner notes de Claude: validadas antes de guardar y mostrar ------------

test('Liner notes sin año, con año null o con un campo que no es texto: 502 y no se guarda nada', async (t) => {
  t.mock.method(console, 'error', () => {})
  const { year: _year, ...withoutYear } = LINER_NOTES
  for (const [userId, notes] of [
    ['notes-no-year', withoutYear],
    ['notes-null-genre', { ...LINER_NOTES, genre: null }],
    ['notes-empty-hook', { ...LINER_NOTES, hook: '   ' }],
    ['notes-object-story', { ...LINER_NOTES, artistStory: { texto: 'x' } }],
  ]) {
    useVashti()
    network.claude.notes = notes
    network.supabase.discoteca = []

    const { status, body } = await askDaily(userId)

    assert.equal(status, 502, userId)
    assert.equal(body.error, 'No pudimos escribir las Liner notes de tu disco. Probá de nuevo.', userId)
    assert.equal(body.daily, undefined, userId)
    assert.deepEqual(network.supabase.discoteca, [], userId)
  }
  // Cada una cuenta como Generación que terminó en error.
  assert.ok(network.supabase.rows.every((r) => r.resultado === 'error'))
})

test('un año que llega como número se guarda y se muestra como texto', async () => {
  useVashti()
  network.claude.notes = { ...LINER_NOTES, year: 1970 }

  const { status, body } = await askDaily('notes-numeric-year')

  assert.equal(status, 200)
  assert.equal(body.daily.year, '1970')
  assert.equal(network.supabase.discoteca[0].anio, '1970')
})

test('las claves de más que mande Claude no llegan al navegador ni pisan los datos de Spotify', async () => {
  useVashti()
  network.claude.notes = {
    ...LINER_NOTES,
    coverUrl: 'https://malicioso.example/tapa.jpg',
    album: 'Un título inventado',
    script: '<script>alert(1)</script>',
  }

  const { status, body } = await askDaily('notes-extra-keys')

  assert.equal(status, 200)
  assert.deepEqual(Object.keys(body.daily).sort(), [
    'album', 'albumMoment', 'artist', 'artistStory', 'coverUrl', 'genre',
    'hook', 'listenFor', 'spotifyUrl', 'whyYou', 'worldContext', 'year',
  ])
  assert.equal(body.daily.coverUrl, 'https://img.example/diamond.jpg')
  assert.equal(body.daily.album, 'Just Another Diamond Day')
})

// --- Mensajes de producto: nada interno llega al usuario --------------------

test('cuando Claude falla, el usuario no ve palabras internas (Claude, JSON, lista)', async (t) => {
  const errorLog = t.mock.method(console, 'error', () => {})
  for (const [userId, breakClaude] of [
    ['msg-refusal', () => { network.claude.refuse = true }],
    ['msg-no-candidates', () => { network.claude.candidates = [] }],
    ['msg-invented-album', () => { network.claude.pick = 'un-disco-inventado' }],
  ]) {
    useVashti()
    network.claude.refuse = false
    breakClaude()

    const { status, body } = await askDaily(userId)

    assert.ok(status >= 400, userId)
    assert.doesNotMatch(body.error, /claude|json|lista|api/i, userId)
  }
  // El detalle técnico sí queda en el log del server.
  assert.ok(errorLog.mock.calls.some((call) => /Claude/.test(String(call.arguments[0]))))
})

// --- La tapa: la imagen más grande, elegida por ancho -----------------------

test('la tapa es la imagen más grande que tiene Spotify, aunque no venga primera', async () => {
  network.claude.candidates = ['Linda Perhacs']
  network.claude.pick = 'parallelograms'
  network.spotify.catalog = {
    'Linda Perhacs': [
      spotifyAlbum({
        id: 'parallelograms',
        name: 'Parallelograms',
        artists: ['Linda Perhacs'],
        images: [
          { url: 'https://img.example/64.jpg', width: 64, height: 64 },
          { url: 'https://img.example/640.jpg', width: 640, height: 640 },
          { url: 'https://img.example/300.jpg', width: 300, height: 300 },
        ],
      }),
    ],
  }

  const { status, body } = await askDaily('largest-cover')

  assert.equal(status, 200)
  assert.equal(body.daily.coverUrl, 'https://img.example/640.jpg')
})

test('un álbum sin ninguna tapa usable no se propone', async () => {
  network.claude.candidates = ['Vashti Bunyan']
  network.claude.pick = 'lookaftering'
  network.spotify.catalog = {
    'Vashti Bunyan': [
      spotifyAlbum({ id: 'diamond', name: 'Just Another Diamond Day', artists: ['Vashti Bunyan'], images: [{ url: null }] }),
      spotifyAlbum({ id: 'lookaftering', name: 'Lookaftering', artists: ['Vashti Bunyan'] }),
    ],
  }

  const { status } = await askDaily('no-usable-cover')

  assert.equal(status, 200)
  assert.deepEqual(listedIds(), ['lookaftering'])
})
