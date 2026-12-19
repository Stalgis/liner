/// <reference types="node" />
// Tests de los mensajes que ve el usuario cuando no se pudo armar el
// Descubrimiento del día.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DailyLoadError,
  backendErrorOf,
  dailyErrorMessage,
  describeDailyFailure,
  readJsonSafely,
} from './dailyError.ts'
import { SpotifyApiError } from './spotifyToken.ts'

// Ningún mensaje debería mostrar un código pelado o un error técnico.
function assertFriendly(message: string) {
  assert.doesNotMatch(message, /^Error \d+$/)
  assert.doesNotMatch(message, /SyntaxError|Unexpected token|JSON/)
  assert.ok(message.length > 10)
}

test('si el backend explicó el error, se muestra su texto', () => {
  const message = describeDailyFailure({
    kind: 'http',
    status: 429,
    backendError: 'Por hoy ya generaste varios descubrimientos. Volvé mañana.',
  })
  assert.equal(message, 'Por hoy ya generaste varios descubrimientos. Volvé mañana.')
})

for (const status of [401, 429, 500, 502, 503, 504, 418]) {
  test(`un ${status} sin JSON (página de Vercel) da un mensaje amigable`, () => {
    assertFriendly(
      describeDailyFailure({ kind: 'http', status, backendError: null }),
    )
  })
}

test('un 504 dice que tardó demasiado', () => {
  const message = describeDailyFailure({
    kind: 'http',
    status: 504,
    backendError: null,
  })
  assert.match(message, /tardó/)
})

test('un 401 sin JSON pide volver a entrar', () => {
  const message = describeDailyFailure({
    kind: 'http',
    status: 401,
    backendError: null,
  })
  assert.match(message, /entrar/)
})

test('sin red y respuesta inválida tienen mensajes propios', () => {
  assert.match(describeDailyFailure({ kind: 'network' }), /conexión/)
  assertFriendly(describeDailyFailure({ kind: 'invalid-response' }))
})

test('un 429 de Spotify pide esperar; otro fallo de Spotify, reintentar', () => {
  assert.match(describeDailyFailure({ kind: 'spotify', status: 429 }), /esperemos/)
  assert.match(describeDailyFailure({ kind: 'spotify', status: 500 }), /Spotify/)
})

test('backendErrorOf solo acepta un { error } con texto', () => {
  assert.equal(backendErrorOf({ error: 'Algo' }), 'Algo')
  assert.equal(backendErrorOf({ error: '' }), null)
  assert.equal(backendErrorOf({ error: { status: 500 } }), null)
  assert.equal(backendErrorOf(undefined), null)
  assert.equal(backendErrorOf(null), null)
  assert.equal(backendErrorOf('texto'), null)
})

test('readJsonSafely lee JSON y devuelve undefined con HTML', async () => {
  const json = new Response('{"error":"hola"}', { status: 500 })
  assert.deepEqual(await readJsonSafely(json), { error: 'hola' })
  const html = new Response('<html>504 Gateway Timeout</html>', { status: 504 })
  assert.equal(await readJsonSafely(html), undefined)
  const empty = new Response('', { status: 200 })
  assert.equal(await readJsonSafely(empty), undefined)
})

test('dailyErrorMessage traduce errores de red, de Spotify y propios', () => {
  assert.match(dailyErrorMessage(new TypeError('Failed to fetch')), /conexión/)
  assert.match(dailyErrorMessage(new SpotifyApiError('x', 503)), /Spotify/)
  const own = new DailyLoadError({ kind: 'invalid-response' })
  assert.equal(dailyErrorMessage(own), own.message)
  assert.equal(dailyErrorMessage(new Error('Mensaje propio.')), 'Mensaje propio.')
  assertFriendly(dailyErrorMessage('cualquier cosa'))
})
