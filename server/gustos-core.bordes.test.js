// Casos borde de la búsqueda de Gustos (gustos-core.js) que no cubre
// gustos-core.test.js. Spotify y Supabase son falsos (ver
// test-support/fake-network.js).
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  installFakeNetwork,
  linerTokenFor,
  spotifyAlbum,
  spotifyArtist,
  FAKE_SUPABASE_URL,
} from './test-support/fake-network.js'

process.env.SUPABASE_URL = FAKE_SUPABASE_URL
process.env.SUPABASE_SECRET_KEY = 'sb_secret_test'
process.env.VITE_SPOTIFY_CLIENT_ID = 'liner-client-id'
process.env.SPOTIFY_CLIENT_SECRET = 'liner-client-secret'
const network = installFakeNetwork()
const { searchGustos } = await import('./gustos-core.js')

beforeEach(() => {
  network.spotifyApp.status = 200
  network.spotifyApp.searches = []
  network.spotifyApp.results = { artist: [], album: [] }
  network.supabase.unreachable = false
})

async function search(q, tipo) {
  return searchGustos(
    { q, tipo },
    { linerToken: await linerTokenFor('bordes') },
  )
}

// Va PRIMERO: después de la primera verificación, supabase-js guarda las
// claves públicas y el login ya no depende de la red.
test('si no se puede verificar el login (Supabase caído), es un 503 sin usar la cuota de Spotify', async (t) => {
  t.mock.method(console, 'error', () => {})
  network.supabase.unreachable = true

  const { status, body } = await search('caetano', 'artista')

  assert.equal(status, 503)
  assert.deepEqual(body, {
    error: 'No pudimos buscar ahora. Probá en un rato.',
  })
  assert.equal(network.spotifyApp.searches.length, 0)
})

test('los resultados sin id o sin nombre se descartan', async () => {
  network.spotifyApp.results.artist = [
    spotifyArtist({ id: 'ok', name: 'Gal Costa' }),
    { ...spotifyArtist({ id: 'sin-nombre', name: 'x' }), name: '' },
    { ...spotifyArtist({ id: 'x', name: 'Sin id' }), id: null },
    null,
  ]

  const { status, body } = await search('gal', 'artista')

  assert.equal(status, 200)
  assert.deepEqual(
    body.resultados.map((r) => r.spotifyId),
    ['ok'],
  )
})

test('un artista sin foto llega con imagenUrl null y sin artista', async () => {
  network.spotifyApp.results.artist = [
    spotifyArtist({ id: 'a', name: 'Sin Foto', image: false }),
  ]

  const { body } = await search('sin foto', 'artista')

  assert.deepEqual(body.resultados, [
    {
      tipo: 'artista',
      spotifyId: 'a',
      nombre: 'Sin Foto',
      artista: null,
      imagenUrl: null,
    },
  ])
})

test('un álbum de varios artistas los junta con coma; sin artistas, queda vacío', async () => {
  network.spotifyApp.results.album = [
    spotifyAlbum({
      id: 'duo',
      name: 'Brasil',
      artists: ['João Gilberto', 'Caetano Veloso'],
    }),
    {
      ...spotifyAlbum({ id: 'solo', name: 'Sin artistas', artists: [] }),
      artists: undefined,
    },
  ]

  const { body } = await search('brasil', 'album')

  assert.deepEqual(
    body.resultados.map((r) => [r.spotifyId, r.artista]),
    [
      ['duo', 'João Gilberto, Caetano Veloso'],
      ['solo', ''],
    ],
  )
})

test('el texto se busca recortado y tal cual, aunque tenga & # ? o comillas', async () => {
  for (const q of [
    '  Simon & Garfunkel  ',
    'C# minor?',
    'artist:"x" OR 1=1',
    'año 2000 ñandú',
  ]) {
    network.spotifyApp.searches = []
    const { status } = await search(q, 'artista')
    assert.equal(status, 200, q)
    assert.deepEqual(network.spotifyApp.searches, [
      { q: q.trim(), type: 'artist', limit: 10 },
    ])
  }
})

test('100 caracteres es el máximo (contados después de recortar espacios)', async () => {
  assert.equal((await search('x'.repeat(100), 'artista')).status, 200)
  assert.equal(
    (await search(`   ${'x'.repeat(100)}   `, 'artista')).status,
    200,
  )
  assert.equal((await search('x'.repeat(101), 'artista')).status, 400)
})

test('tipos que existen en cualquier objeto (__proto__, toString) son un 400', async () => {
  for (const tipo of [
    '__proto__',
    'toString',
    'constructor',
    'hasOwnProperty',
    undefined,
  ]) {
    const { status } = await search('caetano', tipo)
    assert.equal(status, 400, String(tipo))
  }
  assert.equal(network.spotifyApp.searches.length, 0)
})

test('sin input (o con uno que no es objeto) es un 400, no una excepción', async () => {
  for (const input of [undefined, null, 'caetano', 42]) {
    const { status } = await searchGustos(input, {
      linerToken: await linerTokenFor('bordes'),
    })
    assert.equal(status, 400, String(input))
  }
  const { status } = await searchGustos({ q: 'caetano', tipo: 'artista' })
  assert.equal(status, 401, 'sin tokens también responde, con 401')
})
