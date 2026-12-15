// Tests del Descubrimiento del día, de punta a punta a través de
// generateDaily(input, spotifyToken). Claude y Spotify son falsos (ver
// test-support/fake-network.js): no hay red, ni API keys, ni costo.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  installFakeNetwork,
  spotifyAlbum,
  LINER_NOTES,
} from './test-support/fake-network.js'

// Antes de importar daily-core.js: el SDK de Anthropic toma `fetch` y la API
// key al crear el cliente, y daily-core.js lo crea al importarse.
process.env.ANTHROPIC_API_KEY = 'test-key'
const network = installFakeNetwork()
const { generateDaily } = await import('./daily-core.js')

// Los logs del flujo ([daily], [claude]) no aportan nada en los tests.
console.log = () => {}

const TOKEN = 'spotify-test-token'

// Cada test arranca con Claude y Spotify funcionando bien; el que quiera una
// falla la configura él mismo.
beforeEach(() => {
  network.claude.refuse = false
  network.spotify.status = 200
  network.spotify.unreachable = false
})

// Pedido base. Cada test usa su propio userId: el cache y el historial del
// módulo viven en memoria y se comparten entre tests.
function dailyRequest(userId, overrides = {}) {
  return {
    userId,
    date: '2026-12-15',
    topArtists: ['Nick Drake'],
    topTracks: ['Pink Moon'],
    genres: ['folk'],
    ...overrides,
  }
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

  const { status, body } = await generateDaily(dailyRequest('happy-path'), TOKEN)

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

  const { status } = await generateDaily(dailyRequest('list-shape'), TOKEN)

  assert.equal(status, 200)
  assert.deepEqual(albumListSentToClaude(), [
    // De las tres ediciones queda la que no tiene sufijo (aunque no sea la primera).
    'diamond · Vashti Bunyan · Just Another Diamond Day · 1970-12-01',
    'lookaftering · Vashti Bunyan · Lookaftering · 2005-10-03',
  ])
})

test('el segundo pedido del mismo día sale del cache, sin llamar a Claude', async () => {
  useVashti()
  const first = await generateDaily(dailyRequest('same-day'), TOKEN)
  const claudeCallsBefore = network.claude.requests.length

  const second = await generateDaily(dailyRequest('same-day'), TOKEN)

  assert.equal(second.status, 200)
  assert.equal(second.body.cached, true)
  assert.deepEqual(second.body.daily, first.body.daily)
  assert.equal(network.claude.requests.length, claudeCallsBefore)
})

test('al día siguiente, el álbum ya propuesto no vuelve a la lista', async () => {
  useVashti('diamond')
  await generateDaily(dailyRequest('next-day', { date: '2026-12-15' }), TOKEN)

  useVashti('lookaftering')
  const { body } = await generateDaily(dailyRequest('next-day', { date: '2026-12-16' }), TOKEN)

  assert.deepEqual(listedIds(), ['lookaftering'])
  assert.equal(body.daily.album, 'Lookaftering')
})

test('el historial del navegador excluye un álbum aunque el server no lo recuerde', async () => {
  useVashti('lookaftering')

  const { status } = await generateDaily(
    dailyRequest('browser-history', {
      history: ['Just Another Diamond Day — Vashti Bunyan'],
    }),
    TOKEN,
  )

  assert.equal(status, 200)
  assert.deepEqual(listedIds(), ['lookaftering'])
})

test('un historial del navegador mal formado se ignora y el pedido sale bien', async () => {
  for (const [userId, history] of [
    ['history-not-array', 'Just Another Diamond Day — Vashti Bunyan'],
    ['history-bad-entries', [42, null, { album: 'x' }, 'x'.repeat(500)]],
  ]) {
    useVashti()

    const { status } = await generateDaily(dailyRequest(userId, { history }), TOKEN)

    assert.equal(status, 200, userId)
    assert.deepEqual(listedIds(), ['diamond', 'lookaftering'], userId)
  }
})

test('remember trae el álbum elegido, también cuando sale del cache', async () => {
  useVashti()

  const fresh = await generateDaily(dailyRequest('remember-200'), TOKEN)
  const cached = await generateDaily(dailyRequest('remember-200'), TOKEN)

  assert.deepEqual(fresh.body.remember, ['Just Another Diamond Day — Vashti Bunyan'])
  assert.equal(cached.body.cached, true)
  assert.deepEqual(cached.body.remember, ['Just Another Diamond Day — Vashti Bunyan'])
})

test('si ningún candidato tiene discos, el 422 trae en remember a esos artistas', async () => {
  network.claude.candidates = ['Artista Fantasma', 'Otro Fantasma']
  network.spotify.catalog = {}

  const { status, body } = await generateDaily(dailyRequest('remember-422'), TOKEN)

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
      generateDaily(dailyRequest('simultaneous'), TOKEN),
      generateDaily(dailyRequest('simultaneous'), TOKEN),
    ]),
  }))

  assert.equal(claudeCalls, 2, 'una generación = candidatos + Liner notes')
  assert.equal(both[0].status, 200)
  assert.deepEqual(both[1].body.daily, both[0].body.daily)
})

test('si Claude elige un álbum que no está en la lista, es un 502 y no se inventa nada', async () => {
  useVashti('un-disco-inventado')

  const { status, body } = await generateDaily(dailyRequest('invented-id'), TOKEN)

  assert.equal(status, 502)
  assert.equal(body.daily, undefined)
})

test('si la sesión de Spotify venció, es un 401 y no se pagan Liner notes', async () => {
  useVashti()
  network.spotify.status = 401

  const { status, body, claudeCalls } = await countClaudeCalls(() =>
    generateDaily(dailyRequest('spotify-401'), TOKEN),
  )

  assert.equal(status, 401)
  assert.equal(body.error, 'Tu sesión expiró, volvé a entrar.')
  assert.equal(claudeCalls, 1, 'solo la de candidatos')
})

test('si Spotify no responde (429 o sin red), es un 502 y no se pagan Liner notes', async () => {
  for (const [userId, breakSpotify] of [
    ['spotify-429', () => { network.spotify.status = 429 }],
    ['spotify-down', () => { network.spotify.unreachable = true }],
  ]) {
    useVashti()
    network.spotify.status = 200
    network.spotify.unreachable = false
    breakSpotify()

    const { status, body, claudeCalls } = await countClaudeCalls(() =>
      generateDaily(dailyRequest(userId), TOKEN),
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
    generateDaily(dailyRequest('no-albums'), TOKEN),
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

  const { status, claudeCalls } = await countClaudeCalls(() =>
    generateDaily(dailyRequest('no-token'), null),
  )

  assert.equal(status, 401)
  assert.equal(claudeCalls, 0)
})

test('si Claude rechaza la solicitud, es un 422', async () => {
  useVashti()
  network.claude.refuse = true

  const { status, body } = await generateDaily(dailyRequest('refusal'), TOKEN)

  assert.equal(status, 422)
  assert.equal(body.error, 'Claude rechazó la solicitud.')
})

test('las dos llamadas a Claude usan Opus 4.8 con effort low', async () => {
  useVashti()

  const { claudeCalls } = await countClaudeCalls(() =>
    generateDaily(dailyRequest('model'), TOKEN),
  )

  assert.equal(claudeCalls, 2)
  for (const request of network.claude.requests.slice(-2)) {
    assert.equal(request.model, 'claude-opus-4-8')
    assert.equal(request.output_config.effort, 'low')
  }
})
