// Tests de la búsqueda de Gustos (#7): artistas y álbumes de Spotify, con las
// credenciales de la APP (no hace falta tener Spotify conectado). Spotify y
// Supabase son falsos (ver test-support/fake-network.js).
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
  network.spotifyApp.tokenStatus = 200
  network.spotifyApp.status = 200
  network.spotifyApp.searches = []
  network.spotifyApp.results = { artist: [], album: [] }
  network.supabase.unreachable = false
})

async function search(q, tipo, user = 'gustos-user') {
  return searchGustos({ q, tipo }, { linerToken: await linerTokenFor(user) })
}

test('busca artistas en Spotify y devuelve lo justo para elegirlos como Gustos', async () => {
  network.spotifyApp.results.artist = [
    spotifyArtist({ id: 'caetano', name: 'Caetano Veloso' }),
    spotifyArtist({ id: 'sin-foto', name: 'Artista Sin Foto', image: false }),
  ]

  const { status, body } = await search('caetano', 'artista')

  assert.equal(status, 200)
  assert.deepEqual(body.resultados, [
    {
      tipo: 'artista',
      spotifyId: 'caetano',
      nombre: 'Caetano Veloso',
      artista: null,
      imagenUrl: 'https://img.example/caetano.jpg',
    },
    {
      tipo: 'artista',
      spotifyId: 'sin-foto',
      nombre: 'Artista Sin Foto',
      artista: null,
      imagenUrl: null,
    },
  ])
  assert.deepEqual(network.spotifyApp.searches, [{ q: 'caetano', type: 'artist', limit: 10 }])
})

test('busca álbumes (sin singles ni compilaciones) con su artista', async () => {
  network.spotifyApp.results.album = [
    spotifyAlbum({ id: 'clube', name: 'Clube da Esquina', artists: ['Milton Nascimento', 'Lô Borges'] }),
    spotifyAlbum({ id: 'single', name: 'Tudo Que Você Podia Ser', artists: ['Milton Nascimento'], type: 'single' }),
    spotifyAlbum({ id: 'grandes', name: 'Grandes Sucessos', artists: ['Milton Nascimento'], type: 'compilation' }),
  ]

  const { status, body } = await search('clube da esquina', 'album')

  assert.equal(status, 200)
  assert.deepEqual(body.resultados, [
    {
      tipo: 'album',
      spotifyId: 'clube',
      nombre: 'Clube da Esquina',
      artista: 'Milton Nascimento, Lô Borges',
      imagenUrl: 'https://img.example/clube.jpg',
    },
  ])
  assert.equal(network.spotifyApp.searches[0].type, 'album')
})

test('usa las credenciales de la app y reutiliza su token entre búsquedas', async () => {
  const before = network.spotifyApp.tokenRequests.length

  await search('a', 'artista')
  await search('b', 'album')

  const requests = network.spotifyApp.tokenRequests.slice(before)
  assert.ok(requests.length <= 1, 'pide token una sola vez (o ninguna si ya lo tenía)')
  assert.ok(
    network.spotifyApp.tokenRequests.every(
      (r) => r.clientId === 'liner-client-id' && r.clientSecret === 'liner-client-secret',
    ),
  )
  assert.equal(network.spotifyApp.searches.length, 2)
})

test('si el token de la app venció, pide otro y reintenta una vez', async () => {
  await search('calentar', 'artista') // ya hay un token guardado
  network.spotifyApp.status = 401
  const before = network.spotifyApp.tokenRequests.length

  const { status } = await search('vencido', 'artista')

  // El Spotify falso sigue respondiendo 401: reintenta UNA vez y se rinde.
  assert.equal(status, 502)
  assert.equal(network.spotifyApp.tokenRequests.length - before, 1)
  assert.equal(network.spotifyApp.searches.filter((s) => s.q === 'vencido').length, 2)
})

test('sin login de Liner es un 401 y no se usa la cuota de Spotify', async () => {
  for (const linerToken of [undefined, await linerTokenFor('x', { forged: true })]) {
    const { status } = await searchGustos({ q: 'caetano', tipo: 'artista' }, { linerToken })
    assert.equal(status, 401)
  }
  assert.equal(network.spotifyApp.searches.length, 0)
})

test('un texto vacío, demasiado largo o un tipo raro es un 400 sin llamar a Spotify', async () => {
  for (const [q, tipo] of [
    ['', 'artista'],
    ['   ', 'album'],
    ['x'.repeat(101), 'artista'],
    ['caetano', 'cancion'],
    [42, 'artista'],
  ]) {
    const { status } = await search(q, tipo)
    assert.equal(status, 400, JSON.stringify([q, tipo]))
  }
  assert.equal(network.spotifyApp.searches.length, 0)
})

test('si Spotify no anda (credenciales mal o error), es un 502 con mensaje claro', async (t) => {
  t.mock.method(console, 'error', () => {})
  network.spotifyApp.status = 500

  const { status, body } = await search('caetano', 'artista')

  assert.equal(status, 502)
  assert.equal(body.error, 'No pudimos buscar en Spotify. Probá de nuevo.')
})

test('sin SPOTIFY_CLIENT_SECRET configurado es un 503', async (t) => {
  t.mock.method(console, 'error', () => {})
  const secret = process.env.SPOTIFY_CLIENT_SECRET
  delete process.env.SPOTIFY_CLIENT_SECRET
  try {
    const { status } = await search('caetano', 'artista', 'sin-secreto')
    assert.equal(status, 503)
  } finally {
    process.env.SPOTIFY_CLIENT_SECRET = secret
  }
})
