// Tests de Spotify con las credenciales de la app (spotify-app.js), contra la
// red falsa: sin red real ni credenciales de verdad.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { installFakeNetwork } from './test-support/fake-network.js'

process.env.VITE_SPOTIFY_CLIENT_ID = 'client-id'
process.env.SPOTIFY_CLIENT_SECRET = 'client-secret'
const network = installFakeNetwork()
const { spotifyAppGet, timeouts } = await import('./spotify-app.js')

const REAL_TIMEOUTS = { ...timeouts }

beforeEach(() => {
  network.spotifyApp.hang = false
  network.spotifyApp.status = 200
  Object.assign(timeouts, REAL_TIMEOUTS)
})

test('una búsqueda normal devuelve el JSON de Spotify', async () => {
  network.spotifyApp.results.artist = [{ id: 'a', name: 'Caetano Veloso' }]

  const data = await spotifyAppGet('/search?q=caetano&type=artist&limit=10')

  assert.deepEqual(data, { artists: { items: [{ id: 'a', name: 'Caetano Veloso' }] } })
})

test('si Spotify no responde, la búsqueda se corta sola en vez de quedar colgada', { timeout: 5_000 }, async () => {
  network.spotifyApp.hang = true
  timeouts.requestMs = 50

  await assert.rejects(spotifyAppGet('/search?q=x&type=artist&limit=10'))
})
