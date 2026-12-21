// Tests de spotify-app.js: Spotify con las credenciales de la APP (Client
// Credentials). El token se guarda en memoria hasta un minuto antes de
// vencer, y un 401 hace pedir otro y reintentar una vez. Spotify es falso
// (ver test-support/fake-network.js) y el reloj (Date) también.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { installFakeNetwork } from './test-support/fake-network.js'

process.env.VITE_SPOTIFY_CLIENT_ID = 'liner-client-id'
process.env.SPOTIFY_CLIENT_SECRET = 'liner-client-secret'
const network = installFakeNetwork()
const fakeFetch = globalThis.fetch
const { hasAppCredentials, spotifyAppGet } = await import('./spotify-app.js')

// El token guardado vive en el módulo: cada test arranca un día después del
// anterior, así el que quedó guardado ya venció.
let clock = Date.UTC(2026, 11, 19)
function startClock(t) {
  clock += 86_400_000
  t.mock.timers.enable({ apis: ['Date'], now: clock })
  return (ms) => t.mock.timers.tick(ms)
}

beforeEach(() => {
  network.spotifyApp.tokenStatus = 200
  network.spotifyApp.status = 200
  network.spotifyApp.searches = []
  network.spotifyApp.tokenRequests = []
  network.spotifyApp.results = {
    artist: [{ id: 'a1', name: 'Caetano' }],
    album: [],
  }
})

const search = (q = 'caetano') =>
  spotifyAppGet(`/search?q=${q}&type=artist&limit=10`)

test('pide el token con las credenciales de la app y devuelve el JSON de Spotify', async (t) => {
  startClock(t)

  const data = await search()

  assert.deepEqual(data, {
    artists: { items: [{ id: 'a1', name: 'Caetano' }] },
  })
  assert.deepEqual(network.spotifyApp.tokenRequests, [
    { clientId: 'liner-client-id', clientSecret: 'liner-client-secret' },
  ])
})

test('reutiliza el token guardado entre pedidos', async (t) => {
  startClock(t)

  await search('uno')
  await search('dos')
  await search('tres')

  assert.equal(network.spotifyApp.tokenRequests.length, 1)
  assert.equal(network.spotifyApp.searches.length, 3)
})

test('el token se renueva un minuto antes de vencer (expires_in 3600 → 59 minutos)', async (t) => {
  const advance = startClock(t)
  await search()

  advance(3539_000) // 58 min 59 s: sigue guardado
  await search()
  assert.equal(network.spotifyApp.tokenRequests.length, 1)

  advance(2_000) // 59 min 01 s: ya no
  await search()
  assert.equal(network.spotifyApp.tokenRequests.length, 2)
})

test('ante un 401, pide un token nuevo y reintenta una vez', async (t) => {
  startClock(t)
  await search('calentar') // ya hay un token guardado
  let rejected = 0
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url)
    if (url.hostname === 'api.spotify.com' && rejected === 0) {
      rejected += 1
      return new Response('{}', { status: 401 })
    }
    return fakeFetch(input, init)
  })

  const data = await search('reintento')

  assert.deepEqual(data.artists.items, [{ id: 'a1', name: 'Caetano' }])
  assert.equal(
    network.spotifyApp.tokenRequests.length,
    2,
    'uno al calentar y otro por el 401',
  )
})

test('si después del reintento sigue el 401, se rinde con un error (no reintenta para siempre)', async (t) => {
  startClock(t)
  network.spotifyApp.status = 401

  await assert.rejects(search('vencido'), /Spotify respondió 401/)
  assert.equal(network.spotifyApp.searches.length, 2)
  assert.equal(network.spotifyApp.tokenRequests.length, 2)
})

test('otros errores (429, 500) no se reintentan ni piden token nuevo', async (t) => {
  startClock(t)
  await search('calentar')

  for (const status of [429, 500]) {
    network.spotifyApp.status = status
    network.spotifyApp.searches = []
    await assert.rejects(search(), new RegExp(`Spotify respondió ${status}`))
    assert.equal(network.spotifyApp.searches.length, 1)
  }
  assert.equal(network.spotifyApp.tokenRequests.length, 1)
})

test('si Spotify no da token (credenciales mal), tira un error y no guarda nada', async (t) => {
  startClock(t)
  network.spotifyApp.tokenStatus = 400

  await assert.rejects(search(), /Spotify no dio token a la app \(400\)/)
  assert.equal(network.spotifyApp.searches.length, 0)

  network.spotifyApp.tokenStatus = 200
  await search()
  assert.equal(
    network.spotifyApp.tokenRequests.length,
    2,
    'al arreglarse, pide uno nuevo',
  )
})

test('hasAppCredentials lee el entorno en cada llamada', () => {
  assert.equal(hasAppCredentials(), true)

  const secret = process.env.SPOTIFY_CLIENT_SECRET
  delete process.env.SPOTIFY_CLIENT_SECRET
  try {
    assert.equal(hasAppCredentials(), false)
  } finally {
    process.env.SPOTIFY_CLIENT_SECRET = secret
  }

  const clientId = process.env.VITE_SPOTIFY_CLIENT_ID
  process.env.VITE_SPOTIFY_CLIENT_ID = ''
  try {
    assert.equal(hasAppCredentials(), false)
  } finally {
    process.env.VITE_SPOTIFY_CLIENT_ID = clientId
  }
})
