// Tests del Descubrimiento del día, de punta a punta a través de
// generateDaily(input, spotifyToken). Claude y Spotify son falsos (ver
// test-support/fake-network.js): no hay red, ni API keys, ni costo.
import { test } from 'node:test'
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
